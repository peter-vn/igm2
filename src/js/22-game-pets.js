defineMethods(Game, {
  hatchEgg(eggId) {
    if (!(this.items[eggId] > 0)) {
      return fail("No egg.");
    }
    if (this.pets.length >= cap.shelter(this)) {
      return fail("Shelter is full.");
    }
    let id = this.pets.reduce((m, p) => Math.max(m, p.id), -1) + 1,
      pet = hatch(eggId, id);
    if (pet) {
      this.removeItem(eggId, 1);
      this.pets.push(pet);
      return ok({
        pet,
      });
    }
    return fail("Not an egg.");
  },
  petBusy(id) {
    return Object.values(this.areas).some((a) => a.exploringIds.length && a.petId === id);
  },
  feedPetItem(petId, foodId, all) {
    let p = this.pets.find((x) => x.id === petId),
      it = D.items[foodId];
    if (!p || !(it?.type === "food" || (it?.feedPower > 0 && !it.hatch)) || !(this.items[foodId] > 0)) {
      return fail("Cannot be fed.");
    }
    let n = all ? this.items[foodId] : 1;
    this.removeItem(foodId, n);
    feed(p, (it.feedPower ?? 0) * n);
    return ok();
  },
  releasePet(id) {
    for (let [k, a] of Object.entries(this.areas)) {
      if (a.petId === id) {
        if (a.exploringIds.length) {
          this.recall(k);
        }
        a.petId = null;
      }
    }
    this.pets = this.pets.filter((p) => p.id !== id);
  },
  mergePet(srcId, dstId) {
    let s = this.pets.find((x) => x.id === srcId),
      d = this.pets.find((x) => x.id === dstId);
    if (!s || !d || s === d) {
      return fail("Choose 2 different pets.");
    }
    feed(d, Math.floor(foodTotal(s) * 0.8 + 0.5));
    this.releasePet(srcId);
    return ok();
  },
  freePet(id) {
    this.releasePet(id);
    return ok();
  },
  toggleFavourite(id) {
    if (!this.levels.shelterAutofeed) {
      return fail("Auto Feed must be upgraded first.");
    }
    let p = this.pets.find((x) => x.id === id);
    if (p) {
      p.favourite = !p.favourite;
    }
    return ok();
  },
  buyAutofeed() {
    return this.levels.shelterAutofeed
      ? fail("Already have it.")
      : this.money < AUTOFEED_PRICE
        ? fail("Not enough gold.")
        : ((this.money -= AUTOFEED_PRICE), (this.levels.shelterAutofeed = 1), ok());
  },
});
