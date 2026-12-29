defineMethods(Area, {
  decideOrder() {
    this.fighting = [...this.party, ...this.enemies].filter(Boolean);
    this.fighting.sort((a, b) =>
      isInitiative(a) !== isInitiative(b) ? (isInitiative(a) ? -1 : 1) : stat(b, "spd") - stat(a, "spd"),
    );
  },
  selectNextActing() {
    if (!this.fighting.length) {
      this.decideOrder();
    }
    if (!this.acting) {
      this.acting = this.fighting[this.fighting.length - 1];
    }
    for (let i = 1; i < this.fighting.length; i++) {
      let idx = (this.fighting.indexOf(this.acting) + i) % this.fighting.length,
        e = this.fighting[idx];
      if (e.hp > 0) {
        this.acting = e;
        return;
      }
    }
  },
  attackStrategy(u) {
    let p = u.def.passive;
    return p === "PASSIVE_CHAOTIC" || p === "PASSIVE_PRIMORDIAL_HUNGER"
      ? "random_except_self"
      : p === "PASSIVE_DESPISE_WEAKNESS" || p === "PASSIVE_WICKED_APPETITE"
        ? "lowest_relative_enemy"
        : "random_enemy";
  },
  skillReady(u) {
    let sk = u.def.active;
    if (sk && sk !== "ACTIVE_NONE") {
      if (u.cd <= 0 || u.def.everyTurn) {
        u.cd = skillCooldown(u) - 1;
        u.lastCast = this.castSeq = (this.castSeq ?? 0) + 1;
        return true;
      }
      this.coolDown(u);
    }
    return false;
  },
  coolDown(u) {
    u.cd = Math.max(0, u.cd - 1 - (rnd() < skillHaste(u) ? 1 : 0));
  },
  needsHeal(a) {
    return this.party.some((u) => u.hp > 0 && (u.hp < maxHp(u) || (isCleanser(a) && u.neg.length > 0)));
  },
  holdHeal(a) {
    let steps = D.skills[a.def.active]?.steps ?? [],
      revive = dv(a, "bonusResurrectionChance") > 0 && this.party.some((u) => u.hp <= 0);
    if (!steps.length || revive || !steps.every((s) => s.healing && !s.status && !s.reviveProbability)) {
      return false;
    }
    this.coolDown(a);
    return true;
  },
  fightTurn() {
    this.turnEndRequested = false;
    this.turnsFighting++;
    this.selectNextActing();
    let a = this.acting,
      st = this.resolveStatus(a);
    if (a._ccBreak) {
      for (let fx of [...a.neg]) {
        if (CC_TYPES.includes(fx.type)) {
          removeFx(a, fx);
        }
      }
      a._ccBreak = false;
      this.fl("status_effect_log_end", [nameOf(a), "crowd control"], "v");
    }
    a._ccN = 0;
    if (a.hp <= 0 || st === 2) return;
    let targets,
      idle = a.kind === "adv" && isHealer(a) && !this.needsHeal(a);
    if (st !== 1 && !(idle && this.holdHeal(a)) && this.skillReady(a)) {
      targets = this.cast(a);
    } else if (isHealer(a) && !idle) {
      targets = this.selectTargets(a, "lowest_relative_ally");
      if (!targets) return;
      this.heal(a, targets[0], null);
    } else {
      targets = this.selectTargets(a, this.attackStrategy(a));
      if (!targets) return;
      this.dealDamage(a, targets[0], null, null);
      if (a.def.staticChain) {
        let foes = (a.kind === "adv" ? this.enemies : this.party).filter((e) => e.hp > 0 && e !== targets[0]);
        foes.length &&
          this.dealDamage(
            a,
            foes[Math.floor(rnd() * foes.length)],
            {
              key: a.def.chainKey ?? "STATIC",
              damageAmp: a.def.staticChain,
              critAmp: 1,
              forceRanged: !0,
              executionThreshold: 0,
              fx: null,
              noLog: !0,
            },
            null,
          );
      }
    }
    if (!(!targets || !targets.length || this.turnEndRequested)) {
      for (let eot of endOfTurnActions(a)) {
        if (eot.key === "STUN_SELF_NOT_CLEANSABLE") {
          this.applyStatus(a, newFx("STUN_NOT_CLEANSABLE", a, 1, 1), 0);
        } else if (eot.key === "FALSE_LIFE") {
          this.applyStatus(a, newFx("FALSE_LIFE", a, 999, dv(a, "falseLifeChance") * 0.01), 0);
        } else if (eot.shields) {
          let done = new Set();
          for (let n = 0; n < (eot.count ?? 1); n++) {
            let e = n === 0 && eot.selfFirst ? a : this.lowestShieldAlly(a, done);
            if (!e) {
              break;
            }
            done.add(e);
            let before = e.shield,
              amt = maxHp(a) * eot.pctMaxHp;
            e.shield = Math.min(uround(amt * healingMod(a)) + before, Math.trunc(maxHp(e) * 0.2));
            if (e.shield - before > 0) {
              this.fl("log_shielding", [nameOf(a), nameOf(e), e.shield - before]);
            }
          }
        } else if (eot.procsOnMelee == null || eot.procsOnMelee !== isRanged(a)) {
          let t = this.selectTargets(a, this.attackStrategy(a));
          if (t && t[0].hp > 0) {
            this.dealDamage(a, t[0], null, eot);
          }
        }
      }
    }
  },
  cast(caster) {
    let sk = D.skills[caster.def.active];
    if (!sk) {
      return null;
    }
    for (let pre of sk.pre ?? []) {
      switch (pre.op) {
        case "heal_self":
          caster.hp = Math.min(maxHp(caster), caster.hp + pre.amount);
          if (pre.log) {
            this.log(
              String(T("log_healing"))
                .replace("%s", nameOf(caster))
                .replace("%s", pre.amount)
                .replace("%s", nameOf(caster)),
              "h",
            );
          }
          break;
        case "log_bad":
          this.log(T(pre.key), "r");
          break;
        case "log_botched":
          this.fl("log_the_dire_descent_event_1", [nameOf(caster), sk.name], "r");
          return null;
        case "ritual_summon_smoldering_titan":
          this.fl("log_skill", [nameOf(caster), sk.name], caster.kind === "enemy" ? "r" : "g");
          if (!this.event) {
            this.ev("summon_smoldering_titan");
          }
          this.event.progress = Math.min(100, this.event.progress + 1 + Math.floor(rnd() * 5));
          this.applyStatus(caster, newFx("ABLAZE", caster, 3, 1), 0);
          this.log(String(T("log_lost_lands_event_increase")).replace("%d", this.event.progress), "y");
          return null;
        case "damage_self":
          caster.hp = Math.max(pre.min_hp ?? 0, caster.hp - pre.amount);
          break;
        case "apply_status_self":
          this.applyStatus(caster, newFx(pre.type, caster, pre.turns, pre.prob), 0);
          break;
        case "remove_self_from_fight":
          this.removeFromFight(caster);
          this.fl("log_escape", [nameOf(caster)]);
          return null;
        case "need_enemy":
          if (!this.enemies.some((e) => e.cls === pre.class && e.hp > 0)) {
            return null;
          }
          break;
        case "damage_enemy_class": {
          let e = this.enemies.find((x) => x.cls === pre.class && x.hp > 0);
          if (e) {
            e.hp = Math.max(pre.min_hp ?? 0, e.hp - pre.amount);
          }
          break;
        }
        default:
          break;
      }
    }
    let last = null;
    for (let step of sk.steps ?? []) {
      last = this.executeStep(caster, sk, step);
    }
    return last;
  },
  removeFromFight(u) {
    let i = this.fighting.indexOf(u);
    this.enemies = this.enemies.filter((e) => e !== u);
    this.party = this.party.filter((e) => e !== u);
    if (u === this.acting && i >= 0) {
      this.acting = this.fighting[(i === 0 ? this.fighting.length : i) - 1];
      this.turnEndRequested = true;
    }
    this.fighting = this.fighting.filter((e) => e !== u);
  },
  executeStep(caster, sk, step) {
    let dark = this.localDarkness,
      ampOf = (a) => (typeof a == "number" ? a : a?.dark_mult ? (1 + dark * 0.01) * a.dark_mult : 1),
      status = step.status
        ? {
            ...step.status,
          }
        : null,
      power = step.statusOnly ? 1 : skillPower(caster);
    if (status && ["INSPIRE", "EXALT", "SHELTER"].includes(status.type)) {
      status.turns += esum(caster, "exaltInspireBonusTurns");
    }
    if (status && typeof status.prob == "object") {
      status.prob = (status.prob.dark_prob ?? 0) * dark;
    }
    let skill = {
      key: sk.key,
      healing: step.healing,
      status,
      applyEffectOnDodge: step.applyEffectOnDodge,
      damageAmp: ampOf(step.damageAmp) * power,
      critAmp: ampOf(step.critAmp) || 1,
      forceRanged: step.forceRanged,
      executionThreshold: step.executionThreshold ?? 0,
      recastOnKill: step.recastOnKill,
      reviveProbability: step.reviveProbability ?? 0,
      noLog: step.noLog,
    };
    let targets = this.selectTargets(caster, step.target, status?.type);
    if (!targets) {
      return null;
    }
    if (!skill.noLog) {
      this.fl("log_skill", [nameOf(caster), sk.name], caster.kind === "enemy" ? "r" : "g");
      if (caster.kind === "adv" && !skill.healing) {
        this.quest("tormentor", 1);
      }
    }
    if (caster.kind === "adv" && this.magicAmp() >= 1.6) {
      this.quest("laroxianPower", 1);
    }
    for (let [ti, t] of targets.entries()) {
      if (step.sideAmp != null) {
        skill.damageAmp = (ti ? step.sideAmp : step.damageAmp) * power;
      }
      let revive = skill.reviveProbability + dv(caster, "bonusResurrectionChance") * 0.01;
      if (skill.healing && !step.statusOnly && t.hp <= 0 && rnd() < revive) {
        t.hp = 1;
        if (caster.kind === "adv") {
          this.quest("miracle", 1);
        }
        this.fl("log_revive", [nameOf(t), nameOf(caster)]);
      }
      if (step.quicken && t !== caster) {
        this.coolDown(t);
      }
      if (t.hp > 0) {
        let fx = skill.status
          ? newFx(
              skill.status.type === "RANDOM_ELEMENT"
                ? ["FROZEN", "STUN", "ABLAZE"][Math.floor(rnd() * 3)]
                : skill.status.type,
              caster,
              skill.status.turns,
              skill.status.prob,
            )
          : null;
        ((skill.fx = fx),
          skill.applyEffectOnDodge && fx && this.applyStatus(t, fx, 0),
          step.statusOnly
            ? fx && this.applyStatus(t, fx, 0)
            : skill.healing
              ? this.heal(caster, t, skill)
              : this.dealDamage(caster, t, skill, null),
          skill.recastOnKill && t.hp <= 0 && caster.hp > 0 && this.cast(caster));
      }
    }
    return targets;
  },
  dodge(att, tgt, basic, ranged) {
    if (
      !ranged &&
      !isFlying(att) &&
      isFlying(tgt) &&
      !hasFx(tgt.neg, "FROZEN") &&
      !hasFx(tgt.neg, "STUN") &&
      (BALANCE.flyMiss >= 1 || rnd() < BALANCE.flyMiss)
    ) {
      this.fl("log_dodge_flying", [nameOf(att), nameOf(tgt)]);
      return true;
    }
    let hit;
    if (alwaysHits(att) || hasFx(tgt.neg, "FROZEN")) {
      hit = 1;
    } else {
      hit = 1 - Math.min(30, Math.max(0, 5 + stat(tgt, "spd") - stat(att, "spd") + flatDodge(tgt) * 100)) * 0.01;
      let attEnemy = att.kind === "enemy";
      if (this.localDarkness > 0 && !(attEnemy && tgt.kind === "enemy")) {
        let night = attEnemy ? (hasNightVision(tgt) ? 0 : 1) : hasNightVision(att) ? 1 : 0;
        hit -= this.localDarkness * 0.01 * (hit - night);
      }
      if (att.kind === "adv" && att.traitRare === "FOCUSED") {
        hit += 0.15;
      }
      hit = Math.max(0.1, hit);
    }
    let miss = rnd() > hit;
    if (miss && tgt.kind === "adv") {
      this.quest("hitOrMiss", 1);
    }
    if (miss) {
      HOOK.miss?.(att, tgt);
      let pc = 100 - Math.round(hit * 100);
      basic
        ? this.fl("log_dodge_attack", [nameOf(att), nameOf(tgt), pc])
        : this.fl("log_dodge_skill", [nameOf(tgt), pc]);
    }
    return miss;
  },
  critMultiplier(e, skill, reduction) {
    if (rnd() >= critChance(e)) {
      return 1;
    }
    let c = critDamage(e) * (skill?.critAmp ?? 1);
    if (reduction > 0) {
      c -= (c - 1) * reduction;
    }
    if (e.kind === "adv" && c > 1 && QA?.ps && QA.ps.savage > 0 && rnd() < QA.ps.savage / 100) {
      c *= c;
      QA.devastating = true;
    }
    if (e.kind === "adv") {
      Q("criticalHit", 1);
      if (c >= 2.5) {
        Q("pulverization", 1);
      }
    }
    return c;
  },
  dealDamage(att, tgt, skill, eot) {
    let ranged = skill?.forceRanged ?? eot?.forceRanged ?? isRanged(att),
      basic = !skill && (!eot || eot.replicatesBasicAttack);
    if (this.dodge(att, tgt, basic, ranged)) {
      return;
    }
    let dmg = 0,
      guard = tgt.pos.find((e) => e.type === "DEFENSIVE_STANCE" || e.type === "FALSE_LIFE");
    if (guard) {
      removeFx(tgt, guard);
      if (basic) {
        this.fl("log_parry_attack", [nameOf(att), nameOf(tgt)]);
      } else {
        this.fl("log_parry_skill", [nameOf(tgt)]);
      }
      this.fl("status_effect_log_end", [nameOf(tgt), fxDesc(guard)], "v");
      if (guard.type === "FALSE_LIFE" && tgt.kind === "adv") {
        let back = dv(tgt, "damageOnFalseLifeRemoval");
        if (back > 0 && att.hp > 0 && !ranged) {
          this.quest("activeDeterrent", 1);
          let d = applyDamage(att, back, this.magicAmp(), dv(tgt, "ignoreArmorPercentage") * 0.01, true);
          (this.fl("log_damage_received_retaliation", [nameOf(att), d], "v"), this.checkDeath(att));
        }
      }
    } else {
      let flat = !!eot?.flatDamage,
        amp = (skill ? skill.damageAmp : 1) * dnum(att, "ownDamage", 1);
      if (eot?.fromLivingCompanion) {
        amp = 1 + bonus(att, "livingCompanionBonusDamage") * 0.01;
      }
      this.devastating = false;
      let crit = flat ? 1 : this.critMultiplier(att, skill, dv(tgt, "reduceCriticalBonusDamage") * 0.01),
        dark = flat ? 1 : darknessAmp(att) * this.localDarkness + 1,
        st = 1;
      for (let e of att.pos) {
        if (e.type === "DELIRIUM") {
          st *= 2;
        } else if (e.type === "FRENZY") {
          st *= 1.3;
        } else if (e.type === "ANOINTED") {
          st *= 1.25;
        }
      }
      if (hasFx(att.pos, "INSPIRE") || hasFx(att.pos, "EXALT")) {
        st *= 1.4;
      }
      if (hasFx(tgt.neg, "PETRIFY")) {
        st = 1.1;
      }
      if (dv(att, "moreDamageWhenHalfLife") && att.hp <= maxHp(att) * 0.5) {
        st *= 1.5;
      }
      {
        let fz = tgt.neg.find((e) => e.type === "FROZEN");
        if (fz?.cause?.def?.shatter) {
          st *= 1 + fz.cause.def.shatter;
        }
      }
      if (dv(att, "moreDamageDealtAndTaken")) {
        st *= 1.35;
      }
      if (dv(tgt, "moreDamageDealtAndTaken")) {
        st *= 1.35;
      }
      let magic = eot?.forceMagic ?? isMagic(att),
        atk = flat ? (att.def.eotDamage ?? eot.damage) : stat(att, "atk"),
        roll = flat ? 1 : rollAttackDamage(att);
      if (eot?.key === "EXTRA_ATTACK_HP_TO_DAMAGE") {
        atk = att.hp;
      }
      dmg = applyDamage(
        tgt,
        atk,
        roll * crit * amp * dark * st * (magic ? this.magicAmp() : 1),
        dv(att, "ignoreArmorPercentage") * 0.01,
        magic,
      );
      HOOK.dmg?.(att, tgt, dmg);
      HOOK.hit?.(att, tgt, crit > 1, ranged, magic, skill);
      if (att.kind === "adv") {
        if (crit > 1) {
          this.quest("smartFighter", dmg);
        }
        this.questTo("annihilator", dmg);
        if (tgt.kind !== "adv") {
          this.quest("warrior", 1);
        }
      }
      if (tgt.kind === "adv" && dmg < maxHp(tgt) * 0.03) {
        this.quest("unscathed", 1);
      }
      this.log(
        F(eot?.log ?? "log_damage_dealt", nameOf(att), dmg, nameOf(tgt)) +
          (this.devastating ? " " + T("log_devastating_hit") : crit > 1 ? " " + T("log_critical_hit") : ""),
      );
    }
    if (skill) {
      if (tgt.hp / maxHp(tgt) < skill.executionThreshold) {
        tgt.hp = 0;
        this.fl("log_execution", [nameOf(tgt), nameOf(att)]);
      }
      if (skill.fx) {
        let bp = D.skills[skill.key]?.bleedPer;
        (bp && (skill.fx.turnsLeft = uround(dmg / bp)), skill.applyEffectOnDodge || this.applyStatus(tgt, skill.fx, 0));
      }
    } else if (eot?.effect) {
      this.applyStatus(tgt, newFx(eot.effect.type, att, eot.effect.turns, eot.effect.prob), 0);
    }
    let ls = uround((lifesteal(att) + (att.kind === "adv" ? (this.ps?.lifesteal ?? 0) : 0)) * 0.01 * dmg);
    if (skill && att.def.active === "ACTIVE_FRAGMENTATION") {
      ls = 1e3;
    }
    if (ls > 0) {
      let mhA = maxHp(att),
        over = att.hp + ls - mhA,
        ov = dv(att, "maxLifestealOverheal");
      ov > 0 && over > 0 && (att.shield = Math.max(att.shield, Math.min(att.shield + over, uround(mhA * 0.01 * ov))));
      let hb = att.hp;
      att.hp = Math.min(maxHp(att), att.hp + ls);
      HOOK.gain?.(att, "steal", att.hp - hb, tgt);
      this.log(String(T("log_lifesteal")).replace("%s", nameOf(att)).replace("%s", ls), "h");
      if (att.kind === "adv") {
        this.quest("vampiricThirst", att.hp - hb);
      }
    }
    if (!eot || eot.replicatesBasicAttack) {
      for (let fx of onTargetHitEffects(att)) {
        this.applyStatus(tgt, fx, 0);
      }
    }
    this.checkDeath(tgt);
    if (!eot || eot.triggersRetaliation) {
      this.retaliate(att, tgt, ranged);
    }
  },
  retaliate(att, def, ranged) {
    if (def.hp > 0 && (!ranged || BALANCE.rangedRet > 0)) {
      let rk2 = ranged ? BALANCE.rangedRet : 1,
        phys = uround(retaliation(def) * rk2),
        mag = uround(retMag(def) * rk2);
      if (phys > 0) {
        let x = applyDamage(att, phys, 1, dv(def, "ignoreArmorPercentage") * 0.01);
        HOOK.dmg?.(def, att, x);
        if (def.kind === "adv") {
          this.quest("spiky", x);
        }
        this.fl("log_damage_received_retaliation", [nameOf(att), x], "v");
      }
      if (mag > 0) {
        let x = applyDamage(att, mag, this.magicAmp(), dv(def, "ignoreArmorPercentage") * 0.01, true);
        if (def.kind === "adv") {
          this.quest("spiky", x);
          this.quest("activeDeterrent", 1);
        }
        this.fl("log_damage_received_retaliation", [nameOf(att), x], "v");
      }
      if (phys > 0 || mag > 0) {
        this.checkDeath(att);
      }
      if (!ranged) for (let e of onSelfHitEffects(def)) e.negative && this.applyStatus(att, e, 0);
      if (
        dv(att, "forcesCounterattack") ||
        rnd() < rk2 * counterChance(def) + (def.kind === "adv" && this.ps ? this.ps.counter / 100 : 0)
      ) {
        if (def.kind === "adv") {
          this.quest("expertDuelist", 1);
        }
        this.counterLog = true;
        this.dealDamage(def, att, null, null);
        if (BALANCE.counterPoke && att.hp > 0 && !isRanged(def))
          for (let e of endOfTurnActions(def))
            e.effect?.type === "BLEED" &&
              e.procsOnMelee &&
              this.applyStatus(att, newFx("BLEED", def, e.effect.turns, e.effect.prob), 0);
        this.counterLog = false;
      }
    }
    for (let e of onSelfHitEffects(def)) {
      if (!e.negative) {
        this.applyStatus(def, e, 0);
      }
    }
  },
  heal(caster, target, skill) {
    let mod = healingMod(caster) * (skill ? skill.damageAmp : 1);
    this.devastating = false;
    let crit = this.critMultiplier(caster, skill, 0),
      iha = caster.def.increaseHealingAgainst;
    if (iha && target.cls === iha.target) {
      mod *= iha.multiplier;
    }
    let amount = Math.max(
        1,
        uround(stat(caster, "atk") * rollAttackDamage(caster) * crit * mod * (caster.kind === "adv" ? HEAL_FACTOR : 0.5)),
      ),
      before = target.hp,
      max = maxHp(target);
    target.hp = Math.min(max, before + amount);
    HOOK.gain?.(target, "heal", target.hp - before);
    let ovh = dv(caster, "maxOverheal");
    if (ovh > 0) {
      target.shield = Math.max(
        target.shield,
        Math.min(target.shield + Math.max(0, before + amount - max), uround(max * 0.01 * ovh)),
      );
    }
    if (caster.kind === "adv") {
      this.quest("medic", target.hp - before);
    }
    this.log(
      String(T("log_healing")).replace("%s", nameOf(caster)).replace("%s", amount).replace("%s", nameOf(target)) +
        (this.devastating ? " " + T("log_devastating_hit") : crit > 1 ? " " + T("log_critical_hit") : ""),
      "h",
    );
    if (isCleanser(caster))
      if (caster.cls === "ChiefScientistAva") target.neg = [];
      else {
        let best = null;
        for (let e of target.neg) (!best || best.turnsLeft < e.turnsLeft) && (best = e);
        best && removeFx(target, best);
      }
    for (let fx of onTargetHitEffects(caster)) {
      this.applyStatus(target, fx, 0);
    }
    if (skill && skill.fx && !skill.applyEffectOnDodge) {
      this.applyStatus(target, skill.fx, 0);
    }
  },
});
