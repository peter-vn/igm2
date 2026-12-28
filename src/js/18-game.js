var Game = class {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.onEvent = () => {};
    this.areas = {};
    setNameSource(() => new Set([...this.advs, ...this.tavern.guests, ...this.dismissed].map((x) => x.nick)));
    this.reset();
  }
  reset() {
    this.money = 0;
    this.items = {};
    this.advs = [];
    this.nextAdvId = 0;
    this.tavern = {
      guests: [],
      nextVisit: 0,
      fresh: 0,
      locked: false,
    };
    this.tutorial = 1;
    this.levels = {
      quarters: 0,
      tavernCapacity: 0,
      tavernTime: 0,
      storage: 0,
      marketListings: 0,
      marketTime: 0,
      workshopQueue: 0,
      workshopTime: 0,
      shelter: 0,
      shelterAutofeed: 0,
    };
    this.pets = [];
    this.market = [];
    this.sold = [];
    this.workshop = [];
    this.crafted = [];
    this.counts = {
      sold: 0,
      crafted: 0,
      quests: 0,
    };
    this.seen = [];
    this.seenEnemies = [];
    this.seenDrops = [];
    this.achievements = [];
    this.msgs = {
      gotten: [1],
      toShow: [1],
    };
    this.dismissed = [];
    this.lastDay = new Date().toDateString();
    this.lastAccess = Date.now();
    this.speed = 1;
    this.speedMax = 0;
    this.gems = 0;
    this.redeemed = [];
    this.expCut = false;
    this.upgrades = {
      quarters: 0,
      tavernCapacity: 0,
      tavernTime: 0,
      storage: 0,
      marketQueue: 0,
      marketTime: 0,
      workshopQueue: 0,
      workshopTime: 0,
      shelter: 0,
    };
    this.merchant = {
      regular: [],
      special: [],
    };
    this.shopBought = {};
    this.quests = new Quests(D.quests ?? []);
    this.lastWeek = weekStart(Date.now());
    this.areas = {};
    for (let def of Object.values(D.areas)) {
      let a = new Area(def, this.world());
      a.unlocked = def.id === "EnchantedForest";
      a.tries = true;
      this.areas[def.id] = a;
    }
    this.tavern.nextVisit = tavernIntervalSec(this);
    this.addGuest("Footman", null);
    this.merchant = rollMerchant(this);
  }
  world() {
    return {
      advs: () => this.advs,
      petFor: (id) => this.pets.find((p) => p.id === this.areas[id]?.petId) ?? null,
      quarters: () => cap.quarters(this),
      seen: () => this.seen,
      seeEnemy: (c) => {
        if (!this.seenEnemies.includes(c)) {
          this.seenEnemies.push(c);
        }
      },
      seeDrop: (id) => {
        if (!this.seenDrops.includes(id)) {
          this.seenDrops.push(id);
        }
      },
      quest: (n, k) => this.quests?.add(n, k),
      questTo: (n, v) => this.quests?.to(n, v),
      ach: (n) => {
        if (!this.achievements.includes(n)) {
          this.achievements.push(n);
          this.onEvent({
            type: "ach",
            name: n,
          });
        }
      },
      tutorialStep: () => this.tutorial,
      setTutorialStep: (n) => {
        this.tutorial = n;
      },
      isUnlocked: (id) => !!this.areas[id]?.unlocked,
      unlockArea: (id) => {
        let a = this.areas[id];
        if (a && !a.unlocked) {
          a.unlocked = true;
          this.onEvent({
            type: "unlock",
            area: id,
          });
          for (let m of AREA_MSGS[id] ?? []) {
            if (!this.msgs.gotten.includes(m)) {
              this.msgs.gotten.push(m);
              this.msgs.toShow.push(m);
            }
          }
        }
      },
    };
  }
  speedLimit() {
    return this.speedTools ? 30 : this.speedMax || 1;
  }
  static progressQueue(queue, sec, durOf) {
    let done = [];
    for (let q of queue) {
      let dur2 = durOf(q);
      q.passed += Math.min(sec, 1 + dur2 - q.passed);
      if (q.passed > dur2) {
        done.push(q);
      }
    }
    return done;
  }
  tickOnce() {
    this.lastAccess = Date.now();
    this.pruneDismissed(this.lastAccess);
    this.dailyReset();
    if (!this.quests.seen && this.advs.length) {
      this.extractQuests();
    }
    this.progressTavern(1);
    if ((this._qsync = ((this._qsync ?? 0) + 1) % 60) === 0) {
      this.syncQuests();
    }
    this.reopenEpics(this.lastAccess);
    this.progressMarket(1);
    this.progressWorkshop(1);
    for (let a of Object.values(this.areas)) {
      if (a.exploringIds.length) {
        a.tick();
      }
    }
  }
  reopenEpics(now) {
    for (let a of Object.values(this.areas)) {
      if (a.epicCleared && !a.exploringIds.length && now - (a.clearedAt ?? 0) >= EPIC_RESET_MS) {
        Object.assign(a, {
          cleared: true,
          clearedAt: null,
          progress: 0,
          maxProgress: 0,
          event: null,
          got: [],
          tries: true,
        });
      }
    }
  }
  dailyReset() {
    let d = new Date().toDateString();
    if (d === this.lastDay) {
      return;
    }
    let prev = Date.parse(this.lastDay),
      days = Number.isFinite(prev) ? Math.max(1, Math.round((Date.parse(d) - prev) / 864e5)) : 1;
    this.gems += DAILY_GEMS * days;
    this.lastDay = d;
    let w = weekStart(Date.now()),
      m = rollMerchant(this);
    this.merchant.regular = m.regular;
    if (w !== this.lastWeek) {
      this.lastWeek = w;
      this.quests.refreshed = false;
      this.extractQuests();
      this.merchant.special = m.special;
    }
    for (let a of Object.values(this.areas)) {
      if (a.def.kind === "raid") {
        a.tries = true;
      }
    }
    this.onEvent({
      type: "daily",
      gems: DAILY_GEMS * days,
    });
  }
  tick(n = 1) {
    for (let i = 0; i < n; i++) {
      this.tickOnce();
    }
  }
  async offline(now = Date.now(), onProgress = () => {}) {
    let sec = this.lastAccess ? Math.max(1, Math.min(MAX_OFFLINE_SEC, Math.round((now - this.lastAccess) / 1e3))) : 1;
    this.progressTavern(sec);
    this.progressMarket(sec);
    this.progressWorkshop(sec);
    let active = Object.values(this.areas).filter((a) => a.exploringIds.length);
    if (sec > 60 && active.length) {
      for (let a of active) {
        a.logging = false;
      }
      let chunk = 1500;
      for (let done = 0; done < sec; done += chunk) {
        let n = Math.min(chunk, sec - done);
        for (let a of active) {
          a.logging = false;
          for (let i = 0; i < n; i++) {
            a.tick();
          }
        }
        onProgress(Math.min(1, (done + n) / sec));
        await new Promise((r) => setTimeout(r, 0));
      }
      for (let a of active) {
        a.logging = true;
      }
    } else {
      for (let a of active) {
        for (let i = 0; i < sec; i++) {
          a.tick();
        }
      }
    }
    this.lastAccess = now;
    return sec;
  }
  serializeAdv(a) {
    return {
      id: a.id,
      cls: a.cls,
      nick: a.nick,
      level: a.level,
      exp: a.exp,
      ascended: a.ascended,
      weapon: a.weapon?.id ?? null,
      armor: a.armor?.id ?? null,
      accessory: a.accessory?.id ?? null,
      traitCommon: a.traitCommon,
      traitRare: a.traitRare,
      potions: a.potions,
      hp: a.hp,
      mana: a.mana,
      doctrine: a.doctrine,
      row: a.row,
    };
  }
  serialize() {
    let areas = {};
    for (let [id, a] of Object.entries(this.areas)) {
      areas[id] = {
        tries: a.tries,
        event: a.event,
        unlocked: a.unlocked,
        progress: a.progress,
        maxProgress: a.maxProgress,
        cleared: a.cleared || undefined,
        clearedAt: a.clearedAt ?? undefined,
        got: a.got?.length ? a.got : undefined,
        exploringIds: a.exploringIds,
        petId: a.petId ?? null,
        drops: a.drops,
      };
    }
    return {
      version: 1,
      lastAccess: this.lastAccess,
      money: this.money,
      items: this.items,
      nextAdvId: this.nextAdvId,
      advs: this.advs.map((a) => this.serializeAdv(a)),
      tavern: {
        guests: this.tavern.guests.map((a) => this.serializeAdv(a)),
        nextVisit: this.tavern.nextVisit,
        fresh: this.tavern.fresh ?? 0,
        locked: !!this.tavern.locked,
      },
      tutorial: this.tutorial,
      levels: this.levels,
      market: this.market,
      sold: this.sold,
      workshop: this.workshop,
      crafted: this.crafted,
      counts: this.counts,
      speedTools: !!this.speedTools,
      speedMax: this.speedMax ?? 0,
      seen: this.seen,
      seenEnemies: this.seenEnemies,
      seenDrops: this.seenDrops,
      achievements: this.achievements,
      nameSeq: getNameSeq(),
      msgs: this.msgs,
      dismissed: this.dismissed,
      lastDay: this.lastDay,
      speed: this.speed,
      pets: this.pets,
      gems: this.gems,
      redeemed: this.redeemed,
      expCut: this.expCut,
      upgrades: this.upgrades,
      merchant: this.merchant,
      shopBought: this.shopBought,
      geodeDay: this.geodeDay ?? null,
      quests: this.quests.serialize(),
      lastWeek: this.lastWeek,
      areas,
    };
  }
  load(s) {
    if (!s || s.version !== 1) {
      return false;
    }
    this.reset();
    let mk = (o) => makeAdv(o.cls, o);
    this.money = s.money;
    this.items = s.items;
    this.nextAdvId = s.nextAdvId;
    this.expCut = !!s.expCut;
    this.advs = s.advs.map(mk);
    for (let a of this.advs) {
      a.hp = Math.min(a.hp, maxHp(a));
      if (a.level < a.def.maxLevel && a.exp >= expToNext(a.level, a.ascended)) {
        let x = a.exp;
        a.exp = 0;
        addExperience(a, x);
      }
    }
    for (let id of MINION_GEAR) {
      delete this.items[id];
    }
    for (let a of this.advs) {
      for (let sl of SLOTS) {
        if (a[sl] && MINION_GEAR.has(a[sl].id)) {
          a[sl] = sl === "weapon" ? (D.items[DEFAULT_WEAPON[a.def.weaponType]] ?? null) : null;
        }
      }
    }
    this.tavern = {
      guests: s.tavern.guests.map(mk),
      nextVisit: s.tavern.nextVisit,
      fresh: Math.min(s.tavern.fresh ?? 0, s.tavern.guests.length),
      locked: !!s.tavern.locked,
    };
    for (let g of [...this.advs, ...this.tavern.guests]) {
      if (/^(BOOKWORM|BRUTE|FERAL)(_PLUS)?$/.test(g.traitRare ?? "")) {
        g.traitRare = null;
      }
    }
    this.tutorial = s.tutorial ?? 8;
    this.levels = {
      ...this.levels,
      ...s.levels,
    };
    this.market = s.market;
    this.sold = s.sold;
    this.workshop = s.workshop;
    this.crafted = s.crafted;
    setNameSeq(s.nameSeq ?? 0);
    this.msgs = s.msgs ?? {
      gotten: [1],
      toShow: [],
    };
    this.dismissed = s.dismissed ?? [];
    this.seen = s.seen;
    this.seenEnemies = s.seenEnemies ?? [];
    this.seenDrops = s.seenDrops ?? [];
    this.achievements = s.achievements ?? [];
    this.lastDay = s.lastDay ?? new Date().toDateString();
    this.speed = s.speed ?? 1;
    this.lastAccess = s.lastAccess;
    this.pets = s.pets ?? [];
    this.gems = s.gems ?? 0;
    this.redeemed = s.redeemed ?? [];
    this.upgrades = {
      ...this.upgrades,
      ...(s.upgrades ?? {}),
    };
    this.merchant = s.merchant ?? this.merchant;
    this.merchant.special = this.merchant.special.filter((o) => !UNIQUES.includes(o.item) && o.item !== "Evo34Vial");
    this.speedTools = !!s.speedTools;
    this.speedMax = s.speedMax ?? 0;
    this.speed = Math.min(this.speed, this.speedLimit());
    this.counts = {
      sold: 0,
      crafted: 0,
      quests: 0,
      ...(s.counts ?? {}),
    };
    this.shopBought = s.shopBought ?? {};
    if (this.items.ParagonScroll) {
      this.items.Intercession = (this.items.Intercession ?? 0) + this.items.ParagonScroll;
      delete this.items.ParagonScroll;
    }
    if (this.items.Evo23Vial2) {
      this.items.Evo23Vial = (this.items.Evo23Vial ?? 0) + this.items.Evo23Vial2;
      delete this.items.Evo23Vial2;
    }
    delete this.items.Evo34Vial;
    this.geodeDay = s.geodeDay ?? undefined;
    this.quests.load(s.quests);
    this.lastWeek = s.lastWeek ?? weekStart(Date.now());
    for (let [id, st] of Object.entries(s.areas)) {
      let a = this.areas[id];
      if (a) {
        Object.assign(a, {
          tries: st.tries ?? true,
          event: st.event ?? null,
          unlocked: st.unlocked,
          progress: st.progress,
          maxProgress: st.maxProgress,
          exploringIds: st.exploringIds,
          petId: st.petId ?? null,
          drops: st.drops,
          cleared: !!st.cleared,
          clearedAt: st.clearedAt ?? null,
          got: st.got ?? (a.type === 2 && !st.cleared ? UNIQUES.filter((x) => s.seen.includes(x)) : []),
        });
        a.resumeAt = a.exploringIds?.length ? (st.progress ?? 0) : null;
      }
    }
    for (let [from, to] of [
      ["BarrenWastelands", "SleepingPlanet"],
      ["HiddenCityOfLarox", "Kaunis"],
    ]) {
      let need = this.areas[from].def.unlocks.find((u) => u.area === to).progress;
      if (this.areas[from].maxProgress >= need) {
        this.areas[to].unlocked = true;
      }
    }
    this.syncQuests();
    return true;
  }
  save() {
    if (this.noSave) {
      return false;
    }
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify(this.serialize()));
      return true;
    } catch {
      return false;
    }
  }
  loadFromStorage() {
    try {
      let raw = this.storage?.getItem(SAVE_KEY);
      return raw ? this.load(JSON.parse(raw)) : false;
    } catch {
      return false;
    }
  }
  exportSave() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.serialize()))));
  }
  importSave(str) {
    try {
      return this.load(JSON.parse(decodeURIComponent(escape(atob(str.trim())))));
    } catch {
      return false;
    }
  }
  async exportCode() {
    if (typeof CompressionStream > "u") {
      return this.exportSave();
    }
    let d = saveDiff(this.serialize(), baseSave()) ?? {};
    delete d.merchant;
    d = tplArrays(d, baseSave(), true);
    return await deflateB64(JSON.stringify(setsCode(tokIds(d, true), true)));
  }
  async importCode(str) {
    str = (str ?? "").replace(/\s+/g, "").replace(/^IGM3\./, "");
    try {
      let o = JSON.parse(await inflateB64(str));
      o = tplArrays(tokIds(setsCode(o, false), false), baseSave(), false);
      o = saveMerge(baseSave(), o);
      delete o.merchant;
      if (!o.lastWeek) {
        o.lastWeek = weekStart(Date.now());
      }
      if (this.load(o)) {
        this.merchant = rollMerchant(this);
        return true;
      }
      return false;
    } catch {
      return this.importSave(str);
    }
  }
};
