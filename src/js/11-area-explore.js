function defineMethods(cls, methods) {
  for (let [key, desc] of Object.entries(Object.getOwnPropertyDescriptors(methods))) {
    Object.defineProperty(cls.prototype, key, {
      ...desc,
      enumerable: false,
    });
  }
}
defineMethods(Area, {
  refreshPet() {
    this.pet = this.world.petFor?.(this.def.id) ?? null;
    this.ps = this.pet ? petStats(this.pet) : null;
  },
  petName() {
    return D.strings[D.pets[this.pet?.cls]?.nameKey] ?? "Pet";
  },
  petAttack() {
    let ps = this.ps;
    if (
      !ps ||
      !this.enemies.length ||
      !this.acting ||
      this.acting.kind !== "adv" ||
      ps.fighter <= 0 ||
      this.turnEndRequested
    ) {
      return;
    }
    let f = ps.fighter * (1 + dv(this.acting, "livingCompanionBonusDamage") * 0.01),
      w = this.weighted([...this.enemies]),
      t = w[Math.floor(rnd() * w.length)];
    if (!t) {
      return;
    }
    let d = applyDamage(t, uround(Math.max(1, 0.9 * f + rnd() * f * 0.2)), false, 0, 0);
    this.fl("log_damage_dealt", [this.petName(), d, nameOf(t)], "v");
    this.checkDeath(t);
    this.retaliate(null, t, true);
  },
  petHeal() {
    let ps = this.ps;
    if (!ps || !this.acting || this.acting.kind !== "adv" || ps.healer <= 0 || this.turnEndRequested) {
      return;
    }
    let list = [...this.party].sort((a, b) => b.neg.length - a.neg.length),
      t = null;
    for (let e of list) {
      if (e.hp > 0 && (!t || t.hp / maxHp(t) > e.hp / maxHp(e))) {
        t = e;
      }
    }
    if (!t || t.hp >= maxHp(t)) {
      return;
    }
    let h = uround(Math.max(1, 0.9 * ps.healer + rnd() * ps.healer * 0.2)),
      before = t.hp;
    t.hp = Math.min(maxHp(t), t.hp + h);
    this.quest("medic", t.hp - before);
    this.fl("log_healing", [this.petName(), h, nameOf(t)], "vh");
  },
  petExecution() {
    let ps = this.ps;
    if (!(!ps || ps.opportunist <= 0 || !this.enemies.length)) {
      for (let e of [...this.enemies]) {
        if (e.hp > 0 && e.hp / maxHp(e) < ps.opportunist / 100) {
          e.hp = 0;
          this.fl("log_pet_execution", [nameOf(e), this.petName()]);
          this.checkDeath(e);
        }
      }
    }
  },
  petCast() {
    let ps = this.ps;
    if (!ps || !this.acting || this.acting.kind !== "adv" || ps.statusChance <= 0 || this.turnEndRequested) {
      return;
    }
    let r = rnd(),
      type,
      cause = null;
    if (r < 0.1) {
      type = "TAUNT";
      for (let a of this.party) {
        if (a.hp > 0 && (!cause || threat(a) > threat(cause))) {
          cause = a;
        }
      }
    } else if (r < 0.2) {
      type = "DEFENSIVE_STANCE";
    } else if (r < 0.3) {
      type = "STUN";
    } else if (r < 0.4) {
      type = "SILENCE";
    } else if (r < 0.5) {
      type = "ABLAZE";
    } else if (r < 0.6) {
      type = "POISON";
    } else if (r < 0.7) {
      type = "REGENERATION";
    } else if (r < 0.8) {
      type = "BLEED";
    } else if (r < 0.9) {
      type = "FROZEN";
    } else {
      type = ps.statusChance < 15 ? "LESSER_CURSE" : ps.statusChance < 30 ? "CURSE" : "GREATER_CURSE";
      for (let a of this.party) {
        if (a.hp > 0 && (!cause || stat(a, "int") > stat(cause, "int"))) {
          cause = a;
        }
      }
    }
    let fx = newFx(type, cause, ps.statusTurns, ps.statusChance / 100),
      tgt;
    if (fx.negative) {
      if (!this.enemies.length) {
        return;
      }
      tgt = this.enemies[Math.floor(rnd() * this.enemies.length)];
    } else {
      let l = this.party.filter((a) => !a.isMinion && a.hp > 0);
      if (!l.length) {
        return;
      }
      tgt = l[Math.floor(rnd() * l.length)];
    }
    let n = addStatusEffect(tgt, fx, 0);
    if (n > 0) {
      this.statusLog(tgt, fx, n);
    }
  },
});
defineMethods(Area, {
  enterRoom() {
    this.trigger("enter_room");
    let bright = this.ps?.bright ?? 0;
    for (let a of this.party) {
      if (!(a.hp <= 0) && (this.resolveStatus(a), a.hp > 0)) {
        bright += darknessReduction(a);
        if (isHealer(a)) {
          let t = this.selectTargets(a, "lowest_relative_ally");
          t && (t[0].hp < maxHp(t[0]) || (isCleanser(a) && t[0].neg.length > 0)) && this.heal(a, t[0], null);
        }
        this.petHeal();
      }
    }
    this.localDarkness = Math.max(0, this.darkness() - bright);
    this.questTo("lightBringer", bright);
    if (this.localDarkness !== 0) {
      let d = this.localDarkness,
        k = d <= 25 ? "1_25" : d <= 50 ? "26_50" : d <= 75 ? "51_75" : "76_100";
      this.fl(`log_darkness_${k}`, [d], "v");
    }
  },
  rollEnemies() {
    let r = rnd() * 1e3,
      es = ENCOUNTER_SCALE[this.id];
    if (es) {
      r = r / es;
    }
    let sc = this.script;
    if (sc?.roll) {
      let x = sc.roll(this, r);
      if (x !== undefined) {
        return x.map(makeEnemy);
      }
    }
    if (!this.isDungeon) {
      return [];
    }
    let gate = this.def.encounterGate;
    if (gate != null && r >= gate) {
      return [];
    }
    let tables = this.def.enemyTables.filter((t) => t.rows);
    if (!tables.length) {
      return [];
    }
    let table = tables[0];
    if (this.id === "EnchantedForest" && tables.length > 1) {
      table = this.world.quarters() > 2 ? tables[1] : tables[0];
    }
    for (let row of table.rows) {
      if (r < row.upTo) {
        return row.enemies.map(makeEnemy);
      }
    }
    return [];
  },
  searchRoom() {
    if (this.script?.search?.(this)) {
      return;
    }
    let nothing = () => this.log(T("log_search_no_item").replace(/^"|"$/g, "")),
      id = this.id,
      r = rnd() * 1e3;
    if (id === "BarrenWastelands") {
      if (r < 20) {
        this.trapEncounter("log_barren_wastelands_finding_1", "dexterity", 30, 70, false);
      } else {
        nothing();
      }
      return;
    }
    if (id === "FrostbitePeaks" && r < 10) {
      let best = null;
      for (let p of this.party) {
        if (p.hp > 0 && (!best || stat(p, "dex") > stat(best, "dex"))) {
          best = p;
        }
      }
      if (!best) {
        return nothing();
      }
      let dex = stat(best, "dex"),
        pc = Math.trunc(dex / 2);
      this.fl("log_frostbite_peaks_finding_1a", [dex, nameOf(best), pc]);
      if (rnd() * 100 < pc) {
        this.fl("log_frostbite_peaks_finding_1c", [nameOf(best)]);
        this.collectFromGround("Winterwood", 3);
        this.collectFromGround("FrostmetalOre", 3);
        this.collectFromGround("IceFiber", 3);
        if (rnd() < 0.25) {
          this.collectFromGround("FrostCrystal", 1);
        }
      } else {
        this.fl("log_frostbite_peaks_finding_1b", [nameOf(best)]);
      }
      return;
    }
    if (id === "ObsidianMines") {
      if (r < 10) {
        this.collectFromGround("ObsidianChunk", 1);
      } else {
        nothing();
      }
      return;
    }
    if (id === "LostLands") {
      if (r < 1 && rnd() < 0.1) {
        this.good(T("log_lost_lands_finding_1"));
        this.collectFromGround("Diamond", 1);
      } else {
        nothing();
      }
      return;
    }
    let tbl = this.def.searchTable ?? [],
      idx = tbl.findIndex((x) => r < x.upTo),
      row = tbl[idx < 0 ? tbl.length - 1 : idx];
    if (!row) {
      return nothing();
    }
    let a = row.action;
    switch (a.op) {
      case "ground_item":
        this.collectFromGround(a.item, a.n);
        break;
      case "heal_full_party": {
        if (id === "TheDesert") {
          for (let p of this.party) {
            if (p.hp > 0) {
              p.hp = Math.min(maxHp(p), p.hp + 10);
              p.mana = Math.min(100, p.mana + 10);
            }
          }
          this.good(T("log_the_desert_finding_2"));
        } else {
          for (let p of this.party) {
            p.hp = maxHp(p);
          }
          this.good(T(`log_${snake(id)}_finding_1`).replace(/^"|"$/g, ""));
        }
        break;
      }
      case "mana_full_party":
        for (let p of this.party) {
          if (p.hp > 0) {
            p.mana = 100;
          }
        }
        this.good(T("log_enchanted_forest_finding_2").replace(/^"|"$/g, ""));
        break;
      case "status_party":
        this.bad(T("log_the_desert_finding_1"));
        for (let p of this.party) {
          if (p.hp > 0) {
            this.applyStatus(p, newFx(a.type, null, a.turns, a.prob), 0);
          }
        }
        break;
      case "trap": {
        let nth = tbl.slice(0, idx).filter((x) => x.action.op === "trap").length,
          key = (TRAP_TEXT[id] ?? [])[nth];
        if (key) {
          this.trapEncounter(key, a.stat, a.difficulty, a.damage, a.magic);
        } else {
          this.trap(a);
        }
        break;
      }
      case "special":
        if (id === "BlackwaterPort" && idx === 0) {
          this.good(T("log_blackwater_port_finding_1"));
          this.collectFromGround("Pearl", 1);
        } else if (id === "TheGoldenCity" && idx === 1) {
          this.bad(T("log_the_golden_city_finding_2"));
          for (let p of this.party) {
            if (p.hp > 0) {
              let d = Math.max(1, 40 - stat(p, "con")),
                x = applyDamage(p, d, true, 0, 0);
              this.log(String(T("log_the_golden_city_finding_2a")).replace("%s", x).replace("%s", nameOf(p)));
              this.checkDeath(p);
            }
          }
        } else {
          nothing();
        }
        break;
      default:
        nothing();
    }
  },
  trap(a) {
    let order = [...this.party].sort((x, y) => (isSaboteur(y) ? 1 : 0) - (isSaboteur(x) ? 1 : 0)),
      key = {
        constitution: "con",
        dexterity: "dex",
        intelligence: "int",
      }[a.stat];
    for (let p of order) {
      if (p.hp <= 0) {
        continue;
      }
      let s = isSaboteur(p) ? stat(p, "dex") : key ? stat(p, key) : 0,
        chance = a.difficulty / (s + a.difficulty);
      if (this.localDarkness > 0 && !hasNightVision(p)) {
        chance -= this.localDarkness * 0.01 * (chance - 1);
      }
      if (rnd() > chance) {
        if (
          (this.log(
            String(T("log_trap_avoided"))
              .replace("%s", nameOf(p))
              .replace("%s", 100 - Math.round(chance * 100)),
          ),
          this.quest("itsATrap", 1),
          isSaboteur(p))
        ) {
          this.log(String(T("log_trap_disarmed")).replace("%s", nameOf(p)));
          return;
        }
      } else {
        let d = applyDamage(p, uround((a.magic ? this.magicAmp() : 1) * a.damage), a.magic, 0, 0);
        (this.log(
          String(T("log_trap_not_avoided"))
            .replace(/^"|"$/g, "")
            .replace("%s", nameOf(p))
            .replace("%s", d)
            .replace("%s", 100 - Math.trunc(chance * 100)),
        ),
          this.checkDeath(p));
      }
    }
  },
  trapEncounter(textKey, statName, difficulty, damage, magic) {
    this.bad(D.strings[textKey] ?? "A trap!");
    let sn =
      {
        constitution: "Constitution",
        dexterity: "Dexterity",
        intelligence: "Intelligence",
      }[statName] ?? statName;
    this.log(String(T("log_trap_roll_description")).replace("%s", sn).replace("%s", difficulty));
    this.trap({
      stat: {
        constitution: "constitution",
        dexterity: "dexterity",
        intelligence: "intelligence",
      }[statName],
      difficulty,
      damage,
      magic,
    });
  },
  collectFromGround(id, n, keep) {
    if (!keep && this.chestFull()) {
      this.log(T("log_full_drops"));
      return;
    }
    this.addDrop(id, n);
    this.log(
      String(T("log_search_item_found"))
        .replace("%s", n)
        .replace("%s", D.items[id]?.name ?? id),
    );
  },
  addDrop(id, n) {
    this.world.seeDrop?.(id);
    if (this.type === 2 && UNIQUES.includes(id) && !this.gotUnique(id)) {
      (this.got ??= []).push(id);
    }
    let e = this.drops.find((d) => d.id === id);
    if (e) {
      e.n = Math.min(99999, e.n + n);
    } else {
      this.drops.push({
        id,
        n: Math.min(99999, n),
      });
    }
  },
  chestFull() {
    return this.drops.reduce((s, d) => s + d.n, 0) >= 2e3;
  },
  collectExperience() {
    let total = this.corpses.reduce((s, c) => s + (c.def.exp ?? 0), 0),
      alive = Math.max(1, this.alive()),
      each = total / alive;
    for (let a of this.party) {
      if (a.hp > 0 && !a.isMinion) {
        let xp = uround(each * expMultiplier(a) * (this.ps ? 1 + this.ps.experience / 100 : 1));
        if (expMultiplier(a) >= 1.5) {
          this.quest("fastLearner", 1);
        }
        this.quest("student", xp);
        this.recap.exp += xp;
        this.fl("log_exp_gain", [nameOf(a), xp], "x");
        let lv = addExperience(a, xp);
        for (let i = 0; i < lv; i++) {
          this.fl("log_level_gain", [nameOf(a)], "o");
        }
      }
    }
  },
  loot() {
    if (this.chestFull()) {
      this.log(T("log_full_drops"));
      this.corpses = [];
      return;
    }
    let anyDrop = false,
      itemName = (id) => D.items[id]?.name ?? id,
      logDrop = (c, id, n) =>
        this.log(String(T("log_loot_item")).replace("%s", c.def.name).replace("%s", n).replace("%s", itemName(id))),
      evKey = this.event?.key ?? 0;
    for (let c of this.corpses) {
      let table = [...(c.def.drops ?? []), ...(c.def.eventDrops?.[evKey] ?? [])].map((d) =>
          this.cleared && c.cls === "LegateHadrian"
            ? {
                ...d,
                stack: 1,
              }
            : d,
        ),
        roll = () => {
          let r = rnd() * 1e3,
            acc = 0;
          for (let d of table) {
            acc += d.weight;
            if (r < acc) return d;
          }
          return null;
        },
        got = roll(),
        extra = null;
      if (this.ps && !(got && D.items[got.item]?.notSellable) && rnd() < this.ps.drops / 100) {
        extra = roll();
      }
      if (got) {
        anyDrop = true;
        this.addDrop(got.item, got.stack);
        logDrop(c, got.item, got.stack);
        if (this.world.tutorialStep?.() === 2) {
          this.world.setTutorialStep?.(3);
          this.event = null;
        }
      }
      if (extra) {
        anyDrop = true;
        this.addDrop(extra.item, extra.stack);
        logDrop(c, extra.item, extra.stack);
      }
      if (rnd() < 5e-4 && D.items.Geode) {
        anyDrop = true;
        this.addDrop("Geode", 1);
        logDrop(c, "Geode", 1);
      }
    }
    if (!anyDrop) {
      this.log(T("log_no_drops"));
    }
    this.corpses = [];
  },
});
