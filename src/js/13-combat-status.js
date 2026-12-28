defineMethods(Area, {
  applyStatus(u, fx, ignore) {
    if (!fx || !u) {
      return;
    }
    if (u.def.passive === "PASSIVE_BEND_REALITY") {
      if (["TAUNT", "CURSE"].includes(fx.type)) {
        return;
      }
      if (fx.cause) {
        this.applyStatus(fx.cause, fx, ignore);
      }
      return;
    }
    let turns = addStatusEffect(u, fx, (ignore || 0) + (fx.cause ? dv(fx.cause, "ignoreEnemyImmunities") * 0.01 : 0));
    if (turns > 0 && u.kind === "enemy") {
      if (fx.type === "STUN") {
        this.quest("shocking", 1);
      }
      if (fx.type === "ABLAZE") {
        this.quest("smokingHot", 1);
      }
    }
    if (turns > 0) {
      this.statusLog(u, fx, turns);
    }
    if (
      turns > 0 &&
      BALANCE.ccChain > 0 &&
      CC_TYPES.includes(fx.type) &&
      (u._ccN = (u._ccN ?? 0) + 1) >= BALANCE.ccChain
    ) {
      u._ccBreak = true;
    }
  },
  resolveStatus(e) {
    let maxH = maxHp(e),
      regen = regeneration(e) + (e.kind === "adv" ? (this.ps?.regen ?? 0) : 0),
      result = 0,
      hurt = false,
      dpps = 0;
    for (let fx of [...e.pos, ...e.neg]) {
      if (fx.turnsLeft <= 0 || (fx.type === "TAUNT" && fx.cause && fx.cause.hp <= 0)) {
        this.fl("status_effect_log_end", [nameOf(e), fxDesc(fx)], "v");
        removeFx(e, fx);
        continue;
      }
      switch ((fx.turnsLeft--, fx.type)) {
        case "TAUNT":
          this.fl(
            "status_effect_log_cause",
            [nameOf(e), fxDesc(fx), fx.cause ? nameOf(fx.cause) : "", fx.turnsLeft],
            "v",
          );
          break;
        case "DEFENSIVE_STANCE":
          this.fxTurn(e, fx);
          break;
        case "FROZEN": {
          let x = applyDamage(e, (fx.cause ? bonus(fx.cause, "freezeBonusDamage") : 0) + 10, 1, 1);
          if (e.kind !== "adv") {
            this.quest("slowBurn", x);
          }
          this.fxDmg(e, fx, x);
          hurt = true;
          break;
        }
        case "STUN":
        case "STUN_NOT_CLEANSABLE":
        case "PETRIFY":
          this.fxTurn(e, fx);
          result = 2;
          break;
        case "SILENCE":
          this.fxTurn(e, fx);
          if (result !== 2) {
            result = 1;
          }
          break;
        case "ABLAZE":
          {
            let x = applyDamage(
              e,
              ((fx.cause ? bonus(fx.cause, "onFireBonusDamage") : 0) * 0.01 + 0.05) * maxH,
              this.magicAmp(),
              1,
            );
            if (e.kind !== "adv") {
              this.quest("slowBurn", x);
            }
            this.fxDmg(e, fx, x);
          }
          hurt = true;
          break;
        case "TERRIFY": {
          let x = applyDamage(e, maxH * 0.2, this.magicAmp(), 1);
          this.fxDmg(e, fx, x);
          hurt = true;
          result = 2;
          break;
        }
        case "REGENERATION":
          regen += uround((0.06 + (fx.cause ? bonus(fx.cause, "regenerationBonus") * 0.01 : 0)) * maxH);
          this.fxTurn(e, fx);
          break;
        case "BLEED":
          this.fxDmg(e, fx, fx.turnsLeft + 1);
          e.hp = Math.max(0, e.hp - (fx.turnsLeft + 1));
          if (e.kind !== "adv") {
            this.quest("slowBurn", fx.turnsLeft + 1);
          }
          hurt = true;
          break;
        default:
          break;
      }
      if (
        fx.cause &&
        fx.negative &&
        dnum(fx.cause, "damagePerTurnPerStatus") + dv(fx.cause, "damagePerTurnPerStatus") > 0
      ) {
        dpps += dnum(fx.cause, "damagePerTurnPerStatus") + dv(fx.cause, "damagePerTurnPerStatus");
      }
    }
    if (e.kind === "adv") {
      let d = decay(e);
      if (d >= 1) {
        e.hp = Math.max(0, e.hp - d);
        this.fl("log_decay", [nameOf(e), d], "v");
        this.quest("fallingApart", d);
        hurt = true;
      }
    }
    if (dpps > 0) {
      let x = applyDamage(e, dpps, this.magicAmp());
      this.fl("log_arcane_suppression", [nameOf(e), x, T("doctrine_ability_arcane_suppression_name")]);
      hurt = true;
    }
    if (regen > 0 && e.hp > 0 && e.hp < maxH) {
      let b = e.hp;
      e.hp = Math.min(maxH, e.hp + regen);
      HOOK.gain?.(e, "regen", e.hp - b);
      this.fl("log_regeneration", [nameOf(e), regen], "vh");
      if (e.kind === "adv") {
        this.quest("soothingRemedy", e.hp - b);
      }
    }
    if (hurt) {
      this.checkDeath(e);
    }
    return e.hp <= 0 ? 2 : result;
  },
  statusLog(u, fx, turns) {
    let lv = this.counterLog ? "n" : "v";
    if (turns < 999) {
      this.fl("log_effect", [nameOf(u), fxDesc(fx), turns], lv);
    } else {
      this.fl("status_effect_log_simple_omit_turns", [nameOf(u), fxDesc(fx)], lv);
    }
  },
  fxTurn(u, fx) {
    this.fl("status_effect_log_simple", [nameOf(u), fxDesc(fx), fx.turnsLeft], "n");
  },
  fxDmg(u, fx, x) {
    HOOK.dmg?.(fx.cause, u, x);
    this.fl("status_effect_log_damage", [nameOf(u), fxDesc(fx), x, fx.turnsLeft], "v");
  },
  checkDeath(u) {
    if (u.hp !== 0) {
      return;
    }
    if (u.kind === "enemy") {
      if (u.def.passive === "PASSIVE_ABSURD_GENEALOGY" && rnd() < 0.65) {
        u.hp = maxHp(u);
        u.cd = 0;
        u.neg = [];
        return;
      }
      this.enemies = this.enemies.filter((e) => e !== u);
      if (u === this.acting) {
        let i = this.fighting.indexOf(u);
        ((this.acting = this.fighting[(i === 0 ? this.fighting.length : i) - 1]), (this.turnEndRequested = !0));
      }
      this.fighting = this.fighting.filter((e) => e !== u);
      this.corpses.push(u);
      this.recap.kills++;
      this.seeEnemy(u.cls);
      this.recap.slain[u.cls] = (this.recap.slain[u.cls] ?? 0) + 1;
      this.fl("log_enemy_death", [u.def.name]);
      this.trigger("kill_" + u.cls);
      this.healingNova();
      this.reanimate(u);
    } else if (u.isMinion) {
      this.party = this.party.filter((e) => e !== u);
      if (u === this.acting) {
        let i = this.fighting.indexOf(u);
        ((this.acting = this.fighting[(i === 0 ? this.fighting.length : i) - 1]), (this.turnEndRequested = !0));
      }
      this.fighting = this.fighting.filter((e) => e !== u);
      for (let a of this.party) {
        if (a.minion === u) {
          a.minion = this.party.find((x) => x.isMinion && x.summoner === a) ?? null;
          break;
        }
      }
    } else {
      if (u.accessory?.id === "AmuletOfResurrection" && rnd() < 0.4) {
        u.hp = maxHp(u);
        u.neg = [];
        this.fl("log_amulet_of_resurrection", [nameOf(u)], "g");
        return;
      }
      let lost = u.def.tier === 1 || u.level >= MAX_LEVEL ? 0 : Math.trunc(u.exp / 5);
      this.quest("theEnd", 1);
      if (this.isDungeon) {
        this.fl("log_adventurer_death", [nameOf(u), lost], "x");
      } else {
        this.fl("log_adventurer_death_preserve_exp", [nameOf(u)]);
      }
      if (this.isDungeon) {
        u.exp -= lost;
        this.recap.expLost += lost;
      }
      if (u.minion) {
        u.minion.hp = 0;
        this.checkDeath(u.minion);
      }
      u.pos = [];
      u.neg = [];
    }
  },
  healingNova() {
    let sum = 0;
    for (let a of this.party) {
      if (a.hp > 0) {
        sum += dv(a, "healingNova") * healingMod(a);
      }
    }
    if (sum !== 0) {
      for (let a of this.party) {
        if (a.hp > 0) {
          let mh = maxHp(a);
          a.hp = Math.min(mh, a.hp + uround(0.01 * sum * (mh - a.hp)));
        }
      }
      this.log(
        String(T("log_healing_nova"))
          .replace("%s", Math.trunc(sum))
          .replace("%s", T("doctrine_ability_healing_nova_name"))
          .replace("%%", "%"),
        "h",
      );
    }
  },
  reanimate(enemy) {
    let owner = enemy.neg.find((e) => e.type === "CURSE")?.cause;
    if (!owner || owner.hp <= 0) {
      return;
    }
    let drop = (x) => {
        this.party = this.party.filter((a) => a !== x);
        this.fighting = this.fighting.filter((a) => a !== x);
        if (x.summoner?.minion === x) {
          x.summoner.minion = this.party.find((a) => a.isMinion && a.summoner === x.summoner) ?? null;
        }
      },
      own = this.party.find((a) => a.isMinion && a.summoner === owner);
    if (own) {
      drop(own);
    }
    let cap2 = this.isDungeon ? MINION_CAP.dungeon : MINION_CAP.raid;
    for (
      let mins = this.party.filter((a) => a.isMinion);
      mins.length >= cap2;
      mins = this.party.filter((a) => a.isMinion)
    ) {
      drop(mins[0]);
    }
    this.minionSeq = (this.minionSeq ?? 0) + 1;
    let m = makeAdv("Skeleton", {
      id: -100 - this.minionSeq,
      nick: D.advs.Skeleton.name,
      level: owner.level,
    });
    owner.minion = m;
    m.summoner = owner;
    let i = this.fighting.indexOf(owner);
    this.fighting.splice(i + 1, 0, m);
    this.party.push(m);
    this.fl("log_reanimate_corpse", [m.nick, nameOf(owner)]);
  },
});
