// Heroes and items that left the game in 2.1.0, and what they became.
var MOVED = {
  Assassin: "Trickster",
  BlackRegent: "RoyalCaptain",
  NightLament: "EternalEcho",
  SpiritEngraver: "Blastmaster",
  PoisonBow: "Marksman",
  EldritchAlchemist: "Starpiercer",
  CorrosiveWraith: "CelestialRain",
};
var POTION_ORDER = [
  "PotionOfConstitution",
  "PotionOfDexterity",
  "PotionOfIntelligence",
  "PotionOfHealth",
  "PotionOfDefense",
  "PotionOfMagicDefense",
  "PotionOfPrecision",
  "PotionOfViciousness",
  "PotionOfDarkness",
  "PotionOfImmunity",
  "PotionOfAgility",
];
function migrateSave(s) {
  if (s.colors) {
    return s;
  }
  let to = { ...MOVED };
  for (let r of D.island.regions) {
    to[r.bottle] = r.color;
  }
  s = JSON.parse(
    JSON.stringify(s).replace(new RegExp(`"(${Object.keys(to).join("|")})"`, "g"), (_, id) => `"${to[id]}"`),
  );
  delete s.items.PotionOfClumsiness;
  for (let a of s.advs) {
    (a.potions ?? []).forEach((n, i) => {
      if (n > 0) {
        let id = to[POTION_ORDER[i]];
        s.items[id] = (s.items[id] ?? 0) + n;
      }
    });
  }
  return s;
}
var coloredRegions = (g) => D.island.regions.filter((r) => g.colorStep(r.id) >= COLOR_STEPS).length;
defineMethods(Game, {
  colorStep(id) {
    return this.colors[id] ?? 0;
  },
  // Each step costs one bottle more than the last and needs one more fifth of the region explored.
  colorCost(id) {
    return this.colorStep(id) + 1;
  },
  colorDepth(id) {
    return ((this.colorStep(id) + 1) * MAX_PROGRESS) / COLOR_STEPS;
  },
  countColors() {
    this.colorBonus = {};
    for (let r of D.island.regions) {
      this.colorBonus[r.stat] = (this.colorBonus[r.stat] ?? 0) + r.step * this.colorStep(r.id);
    }
  },
  colorRegion(id) {
    let r = D.island.regions.find((x) => x.id === id),
      n = this.colorCost(id);
    if (!r || this.colorStep(id) >= COLOR_STEPS) {
      return fail("This region has all its color back.");
    }
    if (this.areas[id].maxProgress < this.colorDepth(id)) {
      return fail(`Explore to depth ${this.colorDepth(id)} first.`);
    }
    if ((this.items[r.color] ?? 0) < n) {
      return fail(`You need ${n} ${r.colorName}.`);
    }
    this.removeItem(r.color, n);
    this.colors[id] = this.colorStep(id) + 1;
    this.countColors();
    return ok();
  },
});
