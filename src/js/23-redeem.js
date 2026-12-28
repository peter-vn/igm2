var REDEEM = {
  mango7d: (g) => {
    let get = [
        ["Intercession", 9],
        ["ScarletVeil", 3],
        ["ScarletBulwark", 3],
        ["ScarletVestment", 3],
        ["Mottiphobia", 1],
      ],
      need = get.filter(([id]) => !(id in g.items)).length - g.spaceLeft();
    if (need > 0) {
      return fail("Free " + need + " more Storage slot" + (need > 1 ? "s" : "") + " first.");
    }
    for (let [id, n] of get) {
      g.addItem(id, n);
    }
    g.expCut = true;
    g.redeemed.push("motti");
    for (let a of g.advs) {
      if (a.level < a.def.maxLevel && a.exp >= expToNext(a.level, a.ascended)) {
        let x = a.exp;
        a.exp = 0;
        addExperience(a, x);
      }
    }
    return ok({
      msg: "+9 Intercession, +3 of each Scarlet armor, +1 Mottiphobia. Heroes now need 90% less experience.",
    });
  },
  gem2k: (g) => {
    g.gems += 2e3;
    return ok({
      msg: "+2,000 gems",
    });
  },
  gold1: (g) => {
    g.money += 1e4;
    return ok({
      msg: "+1 gold",
    });
  },
  upgher: (g) => {
    let a = makeAdv("DivineChampion", {
      id: g.nextAdvId++,
      level: 45,
      traitCommon: "BRUTE",
      traitRare: "FOCUSED",
      weapon: "Spade",
    });
    a.hp = maxHp(a);
    g.advs.push(a);
    for (let [id, n] of [
      ["ChampionArmor", 1],
      ["SpikedPrimevalShield", 1],
      ["EternalHunger", 2],
      ["SeekingGlass", 1],
      ["ScarletVeil", 1],
      ["ReassemblingJacket", 1],
    ]) {
      let r = g.addItem(id, n);
      if (!r.ok) {
        return r;
      }
    }
    return ok({
      msg: "A level 45 Divine Champion and high-end items.",
    });
  },
};
defineMethods(Game, {
  redeem(code) {
    let lc = String(code ?? "")
      .trim()
      .toLowerCase();
    if (lc === "speed30") {
      return ok({
        msg: this.speedTools
          ? "Speed buttons are already unlocked."
          : ((this.speedMax = 30), "Speed x1, x5 and x30 unlocked: the buttons are at the bottom of the menu."),
      });
    }
    if (!Object.prototype.hasOwnProperty.call(REDEEM, lc)) {
      return fail("Invalid code.");
    }
    if (lc === "mango7d" && this.redeemed.includes(lc) && !this.redeemed.includes("motti")) {
      let r = this.addItem("Mottiphobia", 1);
      if (r.ok) {
        this.redeemed.push("motti");
        return ok({
          msg: "+1 Mottiphobia.",
        });
      }
      return r;
    }
    if (this.redeemed.includes(lc)) {
      return fail("Code already redeemed");
    }
    let r = REDEEM[lc](this);
    if (r.ok) {
      this.redeemed.push(lc);
    }
    return r;
  },
  achievementList() {
    return ACHIEVEMENTS.map(([k, name, desc, f]) => ({
      k,
      name: typeof name == "function" ? name() : name,
      desc: typeof desc == "function" ? desc() : desc,
      done: this.achievements.includes(k) || !!f(this),
    }));
  },
  extractQuests() {
    this.quests.extract(this.advs, this.difficulty());
  },
  questRefreshCost() {
    let docs = this.advs.filter((a) => a.doctrine && a.doctrine.cls !== "EmptyDoctrine");
    return docs.some((a) => this.heroLP(a) < 10) ||
      new Set(docs.map((a) => D.doc.doctrines[a.doctrine.cls]?.lp).filter(Boolean)).size < 8
      ? Math.min(250, docs.length * 10 + 100)
      : 100;
  },
  refreshQuests() {
    if (this.quests.refreshed) {
      return fail("Already refreshed this week.");
    }
    let c = this.questRefreshCost();
    if (this.gems < c) {
      return fail("Not enough gems");
    }
    this.gems -= c;
    this.extractQuests();
    this.quests.refreshed = true;
    return ok();
  },
  claimQuest(key) {
    if (String(key).startsWith("h:")) {
      let r2 = this.quests.claimHero(String(key).slice(2));
      if (r2) {
        this.syncQuests();
        return ok(r2);
      }
      return fail("Not completed yet.");
    }
    let r = this.quests.claim(key);
    if (r) {
      if (r.gems) {
        this.gems += r.gems;
      }
      this.counts.quests++;
      return ok(r);
    }
    return fail("Not completed yet.");
  },
  heroLP(a) {
    return this.quests.lp[(a.doctrine?.cls || "").replace("DoctrineOf", "")]?.level ?? 0;
  },
  syncQuests() {
    this.quests.syncHeroes(this.advs, this.difficulty());
  },
  doctrinePoints(a) {
    if (!a.ascended || a.doctrine.cls === "EmptyDoctrine") {
      return 0;
    }
    let ml = a.def.maxLevel,
      p = Math.trunc((Math.trunc((ml - 5) * 0.5 * Math.trunc(ml / 5)) + a.level) / 15) + 3 + this.heroLP(a);
    D.doc.doctrines[a.doctrine.cls].abilities.forEach((k, i) => {
      p -= (a.doctrine.levels[i] || 0) * D.doc.abilities[k].cost;
    });
    return p;
  },
  setDoctrine(advId, cls) {
    let a = this.advs.find((x) => x.id === advId);
    return !a || !a.ascended
      ? fail("Only ascended adventurers can choose a doctrine.")
      : !D.doc.doctrines[cls] || cls === "EmptyDoctrine"
        ? fail("Invalid doctrine.")
        : a.doctrine.cls !== "EmptyDoctrine"
          ? fail("A doctrine is already set; reset it first.")
          : ((a.doctrine = {
              cls,
              levels: [0, 0, 0, 0, 0, 0],
            }),
            this.syncQuests(),
            ok());
  },
  levelAbility(advId, idx) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a || a.doctrine.cls === "EmptyDoctrine") {
      return fail("No doctrine yet.");
    }
    let k = D.doc.doctrines[a.doctrine.cls].abilities[idx],
      ab = D.doc.abilities[k];
    return (a.doctrine.levels[idx] || 0) >= ab.max
      ? fail("Already at the maximum.")
      : this.doctrinePoints(a) < ab.cost
        ? fail("Not enough Loyalty Points.")
        : ((a.doctrine.levels[idx] = (a.doctrine.levels[idx] || 0) + 1),
          a.hp > 0 && (a.hp = Math.min(maxHp(a), a.hp + 0)),
          ok());
  },
  resetDoctrine(advId) {
    let a = this.advs.find((x) => x.id === advId);
    return !a || a.doctrine.cls === "EmptyDoctrine"
      ? fail("No doctrine yet.")
      : this.gems < 50
        ? fail("Resetting needs 50 gems.")
        : ((this.gems -= 50),
          (a.doctrine = {
            cls: "EmptyDoctrine",
            levels: [0, 0, 0, 0, 0, 0],
          }),
          ok());
  },
  unlevelAbility(advId, idx) {
    let a = this.advs.find((x) => x.id === advId);
    return !a || a.doctrine.cls === "EmptyDoctrine"
      ? fail("No doctrine yet.")
      : a.doctrine.levels[idx] > 0
        ? (a.doctrine.levels[idx]--, (a.hp = Math.min(a.hp, maxHp(a))), ok())
        : fail("No points to remove.");
  },
});
