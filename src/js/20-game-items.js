defineMethods(Game, {
  distinct() {
    return Object.keys(this.items).length;
  },
  spaceLeft() {
    return cap.storage(this) - this.distinct();
  },
  addItem(id, n = 1) {
    if (id === "Evo23Vial2") {
      id = "Evo23Vial";
    }
    if (id === "ParagonScroll") {
      id = "Intercession";
    }
    return D.items[id]
      ? !(id in this.items) && this.spaceLeft() <= 0
        ? fail("Storage is full.")
        : ((this.items[id] = Math.min(99999, (this.items[id] ?? 0) + n)),
          this.seen.includes(id) || this.seen.push(id),
          ok())
      : fail("Item does not exist: " + id);
  },
  removeItem(id, n = 1) {
    if ((this.items[id] ?? 0) < n) {
      return false;
    }
    this.items[id] -= n;
    if (this.items[id] <= 0) {
      delete this.items[id];
    }
    return true;
  },
  upgradePrice(key) {
    return this.levels[key] >= (UPGRADE_MAX_LEVEL[key] ?? 1 / 0) ? HIGH : UPGRADES[key].price(this.levels[key]);
  },
  upgrade(key) {
    let p = this.upgradePrice(key);
    return p >= HIGH
      ? fail("Already at the maximum.")
      : this.money < p
        ? fail("Not enough gold.")
        : ((this.money -= p),
          this.levels[key]++,
          key === "tavernTime" && (this.tavern.nextVisit = Math.trunc(this.tavern.nextVisit * 0.9)),
          ok());
  },
  sell(itemId, n) {
    let item = D.items[itemId];
    return !item || item.notSellable
      ? fail("This item cannot be sold.")
      : this.marketFull()
        ? fail("The market has no free listing slot.")
        : this.removeItem(itemId, n)
          ? ((this.counts.sold += n),
            this.market.push({
              item: itemId,
              n,
              passed: 0,
            }),
            ok())
          : fail("Not enough quantity.");
  },
  marketFull() {
    return this.market.length + this.sold.length >= cap.market(this);
  },
  workshopFull() {
    return this.workshop.length + this.crafted.length >= cap.workshop(this);
  },
  progressMarket(sec) {
    let done = Game.progressQueue(this.market, sec, (q) => secondsToSell(D.items[q.item], q.n, this));
    for (let q of done) {
      this.market.splice(this.market.indexOf(q), 1);
      this.sold.push(q);
    }
  },
  recipeKnown(r) {
    return (
      this.seen.includes(r.result) ||
      r.ingredients.some((i) => this.seen.includes(i.item) || (this.items[i.item] ?? 0) > 0)
    );
  },
  maxCraftable(r) {
    let m = 99999;
    for (let i of r.ingredients) {
      m = Math.min(m, Math.floor((this.items[i.item] ?? 0) / i.n));
    }
    return m;
  },
  craft(result, n = 1) {
    let r = D.recipes[result];
    if (!r) {
      return fail("No such recipe.");
    }
    if (this.workshopFull()) {
      return fail("The workshop queue is full.");
    }
    if (this.maxCraftable(r) < n) {
      return fail("Not enough ingredients.");
    }
    for (let i of r.ingredients) {
      this.removeItem(i.item, i.n * n);
    }
    this.workshop.push({
      item: result,
      n,
      passed: 0,
    });
    return ok();
  },
  progressWorkshop(sec) {
    let done = Game.progressQueue(this.workshop, sec, (q) => secondsToCraft(D.items[q.item], q.n, this));
    for (let q of done) {
      this.workshop.splice(this.workshop.indexOf(q), 1);
      this.crafted.push(q);
    }
  },
  tutorialCraft(id) {
    if (this.tutorial === 3 && id === "Leather") {
      this.tutorial = 4;
      this.addItem("CopperIngot", 2);
    } else if (this.tutorial === 4 && id === "CopperArmor") {
      this.tutorial = 5;
    }
  },
  collectCraftedAt(i) {
    let q = this.crafted[i];
    if (!q) {
      return fail("Nothing to collect.");
    }
    let r = this.addItem(q.item, q.n);
    if (r.ok) {
      this.crafted.splice(i, 1);
      this.counts.crafted += q.n;
      this.quests.to("masterCrafter", Math.trunc((D.items[q.item]?.price ?? 0) * 0.01));
      this.tutorialCraft(q.item);
      return ok();
    }
    return r;
  },
  collectSoldAt(i) {
    let q = this.sold[i];
    if (!q) {
      return 0;
    }
    this.sold.splice(i, 1);
    let gold = sellPrice(D.items[q.item]) * q.n;
    this.money += gold;
    return gold;
  },
  cancelCraft(i) {
    let q = this.workshop[i],
      r = q && D.recipes[q.item];
    if (!r) {
      return fail("Nothing to cancel.");
    }
    for (let g of r.ingredients) {
      let x = this.addItem(g.item, g.n * q.n);
      if (!x.ok) {
        return x;
      }
    }
    this.workshop.splice(i, 1);
    return ok();
  },
  buyOffer(kind, idx) {
    let list = this.merchant[kind],
      o = list?.[idx];
    if (!o) {
      return fail("This offer is no longer available.");
    }
    let isUp = !!D.items[o.item]?.upgrade;
    return !isUp && !(o.item in this.items) && this.spaceLeft() <= 0
      ? fail("Storage is full.")
      : (o.gems ? this.gems < o.price : this.money < o.price)
        ? fail(o.gems ? "Not enough gems." : "Not enough gold.")
        : (o.gems ? (this.gems -= o.price) : (this.money -= o.price),
          list.splice(idx, 1),
          isUp
            ? (this.upgrades[UPGRADE_FIELD[o.item]]++,
              UPGRADE_FIELD[o.item] === "tavernTime" &&
                (this.tavern.nextVisit = Math.trunc(this.tavern.nextVisit * 0.9)))
            : this.addItem(o.item, o.n),
          o.gems && STORE_EXTRA[o.item] && (this.shopBought[o.item] = (this.shopBought[o.item] ?? 0) + 1),
          ok());
  },
  openGeode(n = 1) {
    n = Math.min(n, this.items.Geode ?? 0);
    if (n <= 0)
      return {
        gems: 0,
      };
    let gems = 0;
    for (let i = 0; i < n; i++) {
      gems += rollGeode();
    }
    this.removeItem("Geode", n);
    this.gems += gems;
    this.quests.add("paleontologist", n);
    return {
      gems,
    };
  },
});
