defineMethods(Game, {
  addGuest(cls, traitCommon, traitRare = null) {
    let def = D.advs[cls],
      g = makeAdv(cls, {
        id: -1,
        traitCommon,
        traitRare,
        weapon: DEFAULT_WEAPON[def.weaponType],
      });
    for (
      this.tavern.guests.unshift(g),
        this.tavern.fresh = Math.min(this.tavern.guests.length, (this.tavern.fresh ?? 0) + 1);
      this.tavern.guests.length > cap.tavern(this);
    ) {
      this.tavern.guests.pop();
    }
    this.tavern.fresh = Math.min(this.tavern.fresh, this.tavern.guests.length);
    return g;
  },
  newVisitor() {
    if (this.tutorial <= 1) {
      return this.addGuest("Footman", null);
    }
    if (this.tutorial === 6) {
      return this.addGuest("LightDisciple", "BOOKWORM");
    }
    if (this.tutorial === 7) {
      this.tutorial = 8;
      this.world().ach("GUILD_MANAGEMENT_101");
      return this.addGuest("Archer", "FERAL");
    }
    let r = Math.random(),
      cls = r < 0.25 ? "Footman" : r < 0.5 ? "Rogue" : r < 0.75 ? "Archer" : "Apprentice",
      rc = Math.random(),
      MAINS = ["BOOKWORM", "BRUTE", "FERAL"],
      common =
        rc < 6 / 15
          ? MAINS[Math.floor(rc * 7.5)]
          : rc < 6 / 15 + 6 / 45
            ? MAINS[Math.floor((rc - 6 / 15) * 22.5)] + "_PLUS"
            : null,
      u = Math.floor(Math.random() * 210),
      rare2 = u < 42 ? RARE_TRAITS[Math.floor(u / 3)] : u < 56 ? RARE_TRAITS[u - 42] : null;
    return this.addGuest(cls, common, rare2);
  },
  progressTavern(sec) {
    if (this.tavern.locked) {
      return;
    }
    let interval = tavernIntervalSec(this),
      n = Math.min(this.tavern.nextVisit, interval),
      visits = 0,
      next = n - sec;
    if (sec > n) {
      visits = Math.floor((sec - n - 1) / interval) + 1;
      next = n + visits * interval - sec;
    }
    this.tavern.nextVisit = next;
    for (let i = 0, k = Math.min(visits, cap.tavern(this)); i < k; i++) {
      this.newVisitor();
    }
  },
  hire(idx) {
    let g = this.tavern.guests[idx];
    return g
      ? this.advs.length >= cap.quarters(this)
        ? fail("Quarters are full. Upgrade the Quarters.")
        : (idx < (this.tavern.fresh ?? 0) && this.tavern.fresh--,
          this.tavern.guests.splice(idx, 1),
          (g.id = this.nextAdvId++),
          (g.hp = maxHp(g)),
          g.weapon,
          this.advs.push(g),
          (this.tutorial === 1 || this.tutorial === 6) &&
            (this.tutorial++, this.tutorial === 7 && this.progressTavern(28800)),
          ok({
            adv: g,
          }))
      : fail("No such guest.");
  },
  busyIds() {
    return new Set(Object.values(this.areas).flatMap((a) => a.exploringIds));
  },
  dismiss(id) {
    let a = this.advs.find((x) => x.id === id);
    if (!a) {
      return fail("Not found.");
    }
    let gear = SLOTS.map((sl) => a[sl]).filter((it) => it && it.id !== DEFAULT_WEAPON[a.def.weaponType]),
      need = new Set(gear.map((it) => it.id).filter((i) => !(i in this.items))).size,
      over = need - this.spaceLeft();
    if (over > 0) {
      return fail(`Full Storage! You need to free ${over} storage space before you can dismiss this adventurer.`);
    }
    let busy = Object.values(this.areas).find((z) => z.exploringIds.includes(id));
    if (busy && (this.recall(busy.id), this.busyIds().has(id))) {
      return fail("The adventurer is still returning from the dungeon.");
    }
    for (let it of gear) {
      this.addItem(it.id, 1);
    }
    this.pruneDismissed();
    this.dismissed.unshift({
      ...this.serializeAdv(a),
      t: Date.now(),
    });
    this.dismissed.length = Math.min(this.dismissed.length, 50);
    this.advs = this.advs.filter((x) => x !== a);
    return ok();
  },
  pruneDismissed(now = Date.now()) {
    if (this.dismissed.some((o) => now - (o.t ?? 0) > DISMISS_MS)) {
      this.dismissed = this.dismissed.filter((o) => now - (o.t ?? 0) <= DISMISS_MS);
    }
  },
  recallAdv(idx) {
    this.pruneDismissed();
    let o = this.dismissed[idx];
    if (!o) {
      return fail("Not found.");
    }
    if (this.advs.length >= cap.quarters(this)) {
      return fail("Quarters are full.");
    }
    let a = makeAdv(o.cls, {
      ...o,
      id: this.nextAdvId++,
      ...bySlot(() => null),
    });
    a.weapon = D.items[DEFAULT_WEAPON[a.def.weaponType]] ?? null;
    a.hp = maxHp(a);
    this.advs.push(a);
    this.dismissed.splice(idx, 1);
    return ok();
  },
  canEquip(adv, item, slot) {
    return item
      ? slot === "weapon"
        ? item.type === "weapon" && (item.weaponKind === WEAPON_KIND[adv.def.weaponType] || dv(adv, "canUseAllWeapons"))
        : slot === "armor"
          ? item.type === "armor" && item.armorKind === ARMOR_KIND[adv.def.armorType]
          : item.type === slot
      : true;
  },
  equip(advId, slot, itemId) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Adventurer not found.");
    }
    let item = itemId ? D.items[itemId] : null;
    if (item && !this.canEquip(a, item, slot)) {
      return fail("This adventurer cannot use that item.");
    }
    if (item && (this.items[itemId] ?? 0) < 1) {
      return fail("You do not have this item.");
    }
    let old = a[slot],
      keep = old && !(slot === "weapon" && old.id === DEFAULT_WEAPON[a.def.weaponType]);
    if (item) {
      this.removeItem(itemId, 1);
    }
    if (keep) {
      let r = this.addItem(old.id, 1);
      if (!r.ok) return (item && this.addItem(itemId, 1), r);
    }
    a[slot] = item;
    a.hp = Math.min(a.hp, maxHp(a));
    if (this.tutorial === 5 && itemId === "CopperArmor") {
      this.tutorial = 6;
      this.progressTavern(28800);
    }
    return ok();
  },
  equipBest(advId) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Adventurer not found.");
    }
    let n = 0;
    for (let round = 0; round < 2; round++) {
      for (let slot of SLOTS) {
        let old = a[slot],
          best = old,
          top = gearScore(a);
        for (let id of Object.keys(this.items)) {
          let it = D.items[id];
          if (it.type !== slot || !this.canEquip(a, it, slot)) {
            continue;
          }
          a[slot] = it;
          let v = gearScore(a);
          if (v > top + 1e-9) {
            top = v;
            best = it;
          }
        }
        a[slot] = old;
        if (best !== old) {
          let r = this.equip(advId, slot, best.id);
          if (!r.ok) {
            return r;
          }
          n++;
        }
      }
    }
    return ok({ n });
  },
  unequip(advId, slot) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a || !a[slot]) {
      return fail("Nothing to unequip.");
    }
    let def = slot === "weapon" ? D.items[DEFAULT_WEAPON[a.def.weaponType]] : null;
    if (def && a[slot].id === def.id) {
      return fail("Nothing to unequip.");
    }
    let r = this.addItem(a[slot].id, 1);
    if (r.ok) {
      a[slot] = def ?? null;
      a.hp = Math.min(a.hp, maxHp(a));
      return ok();
    }
    return r;
  },
  moveAdv(id, d) {
    let i = this.advs.findIndex((x) => x.id === id),
      j = i + d;
    if (i < 0 || j < 0 || j >= this.advs.length) {
      return fail("Cannot move.");
    }
    [this.advs[i], this.advs[j]] = [this.advs[j], this.advs[i]];
    return ok();
  },
  drinkPotion(advId, itemId) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Adventurer not found.");
    }
    if ((this.items[itemId] ?? 0) < 1) {
      return fail("You do not have this potion.");
    }
    if (itemId === "PotionOfClumsiness") {
      if (a.potions[10]) {
        a.potions[10] = 0;
        this.removeItem(itemId, 1);
        return ok();
      }
      return fail("No Potion of Agility has been drunk.");
    }
    if (itemId === "PotionOfRejuvenation") {
      let root = a.cls;
      for (let c; (c = Object.values(D.advs).find((d) => d.nextClasses.includes(root)));) {
        root = c.id;
      }
      a.cls = root;
      a.def = D.advs[root];
      a.level = 1;
      a.exp = 0;
      if (!a.weapon) {
        a.weapon = D.items[DEFAULT_WEAPON[a.def.weaponType]] ?? null;
      }
      a.hp = maxHp(a);
      this.removeItem(itemId, 1);
      return ok();
    }
    let i = POTION_ITEMS.indexOf(itemId);
    return i < 0
      ? fail("Not a potion.")
      : (a.potions[i] ?? 0) >= potionMax(a, i)
        ? fail("The limit for this potion type has been reached.")
        : (a.potions[i]++, this.removeItem(itemId, 1), (a.hp = Math.min(a.hp + (i === 3 ? 5 : 0), maxHp(a))), ok());
  },
  interruptExploration(advId) {
    let z = Object.values(this.areas).find((x) => x.exploringIds.includes(advId));
    if (z) {
      if (z.isDungeon) {
        z.restartRequested = true;
      } else {
        this.recall(z.id);
      }
    }
  },
  promote(advId, toCls) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Not found.");
    }
    if (a.level < a.def.maxLevel) {
      return fail("The class max level has not been reached.");
    }
    if (!a.def.nextClasses.includes(toCls)) {
      return fail("Invalid class.");
    }
    this.interruptExploration(a.id);
    let nd = D.advs[toCls];
    a.cls = toCls;
    a.def = nd;
    a.level = 1;
    a.exp = 0;
    for (let s of SLOTS) {
      if (a[s] && !this.canEquip(a, a[s], s)) {
        this.addItem(a[s].id, 1);
        a[s] = null;
      }
    }
    if (!a.weapon) {
      a.weapon = D.items[DEFAULT_WEAPON[nd.weaponType]] ?? null;
    }
    a.hp = maxHp(a);
    return ok();
  },
  ascendTarget(a) {
    return BASE_CLASS[a.def.weaponType] ?? "Footman";
  },
  canAscend(a) {
    return !!a && a.def.maxLevel >= 45 && a.level >= a.def.maxLevel && !a.ascended;
  },
  ascend(advId) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Adventurer not found.");
    }
    if (!this.canAscend(a)) {
      return fail(
        a.ascended
          ? "This adventurer has already ascended."
          : "Only a level 45 adventurer of a final class can ascend.",
      );
    }
    this.interruptExploration(a.id);
    let to = this.ascendTarget(a);
    a.cls = to;
    a.def = D.advs[to];
    a.level = 1;
    a.exp = 0;
    a.ascended = true;
    for (let s of SLOTS) {
      if (a[s] && !this.canEquip(a, a[s], s)) {
        this.addItem(a[s].id, 1);
        a[s] = null;
      }
    }
    if (!a.weapon) {
      a.weapon = D.items[DEFAULT_WEAPON[a.def.weaponType]] ?? null;
    }
    a.hp = maxHp(a);
    if (!this.quests.seen) {
      this.extractQuests();
    }
    this.world().ach("ASCENDED");
    return ok();
  },
  useIntercession(advId) {
    let a = this.advs.find((x) => x.id === advId);
    return a
      ? this.items.Intercession > 0
        ? a.ascended
          ? fail("This adventurer has already ascended.")
          : ((a.ascended = true),
            (a.hp = maxHp(a)),
            this.removeItem("Intercession", 1),
            this.quests.seen || this.extractQuests(),
            ok())
        : fail("You do not have a Letter of Honor.")
      : fail("Adventurer not found.");
  },
  useEvo(advId, itemId, choice) {
    let a = this.advs.find((x) => x.id === advId);
    if (!a) {
      return fail("Adventurer not found.");
    }
    if (!(this.items[itemId] > 0)) {
      return fail("You do not have this vial.");
    }
    let MAIN = ["BOOKWORM", "BRUTE", "FERAL"],
      base = String(a.traitCommon ?? "").replace("_PLUS", "");
    if (itemId === "Evo01Vial") {
      if (!MAIN.includes(choice) || choice === a.traitCommon) {
        return fail("Choose a different main trait.");
      }
      if (a.traitRare === choice + "_PLUS") {
        return fail('The rare trait is already its "+" version.');
      }
      a.traitCommon = choice;
    } else if (itemId === "Evo12Vial") {
      if (!MAIN.includes(a.traitCommon)) {
        return fail(
          a.traitCommon?.endsWith("_PLUS")
            ? 'The main trait is already "+".'
            : "The adventurer has no main trait yet (use a Habit Potion first).",
        );
      }
      if (a.traitRare === base + "_PLUS") {
        return fail('The rare trait is already that "+" trait.');
      }
      a.traitCommon = base + "_PLUS";
    } else if (itemId === "Evo23Vial" || itemId === "Evo23Vial2") {
      if (!EVO_TRAITS.includes(choice) || choice === a.traitRare) {
        return fail("Choose a different rare trait.");
      }
      a.traitRare = choice;
    } else {
      return fail("Not a vial.");
    }
    a.hp = Math.min(a.hp, maxHp(a));
    this.removeItem(itemId, 1);
    return ok();
  },
});
