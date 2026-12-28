var TABLES = {};
var setMerchantTables = (t) => {
  TABLES = t ?? {};
};
var UPGRADE_LIMIT = {
  UpgradeMarketQueue: ["marketQueue", 1],
  UpgradeMarketTime: ["marketTime", 2],
  UpgradeQuarters: ["quarters", 1],
  UpgradeShelter: ["shelter", 1],
  UpgradeStorage: ["storage", 10],
  UpgradeTavernCapacity: ["tavernCapacity", 1],
  UpgradeTavernTime: ["tavernTime", 2],
  UpgradeWorkshopQueue: ["workshopQueue", 1],
  UpgradeWorkshopTime: ["workshopTime", 2],
};
var UPGRADE_FIELD = Object.fromEntries(Object.entries(UPGRADE_LIMIT).map(([k, v]) => [k, v[0]]));
var UNIQUES = [
  "DivineZygote",
  "DivineEmbryo",
  "DivineLarvae",
  "Sha",
  "EyesOfTheSwordsman",
  "AmuletOfTheSwordsman",
  "SkeletonKey",
  "SerpentStaff",
  "SerpentLunge",
  "SerpentBite",
  "SerpentSting",
];
function weighted(rows) {
  let r = rnd() * 1e3,
    acc = 0;
  for (let [id, n, w] of rows) {
    acc += w;
    if (r < acc)
      return {
        id,
        n,
      };
  }
  return null;
}
var offer = (id, n, price, gems) => ({
  item: id,
  n,
  price,
  gems,
});
function rollPotion() {
  let P = [
      ["PotionOfConstitution", 80],
      ["PotionOfDexterity", 80],
      ["PotionOfIntelligence", 80],
      ["PotionOfHealth", 80],
      ["PotionOfDefense", 110],
      ["PotionOfMagicDefense", 100],
      ["PotionOfPrecision", 80],
      ["PotionOfViciousness", 80],
      ["PotionOfDarkness", 80],
      ["PotionOfImmunity", 70],
      ["PotionOfAgility", 80],
    ],
    [id, price] = P[Math.min(P.length - 1, Math.floor(rnd() * P.length))];
  return offer(id, 1, price, true);
}
function rollFoods() {
  let F2 = [
      ["GlazedDonut", 50],
      ["GourmetIcecream", 100],
      ["Maxxiburger", 200],
      ["Cheesecake", 400],
      ["Ambrosia", 800],
      ["CeremonialCake", 1500],
    ],
    out = [];
  for (let i = 0; i < 3; i++) {
    let o;
    do {
      let [id, price] = F2[Math.min(5, Math.floor(rnd() * 6))];
      o = offer(id, 1, price, true);
    } while (out.some((x) => x.item === o.item));
    out.push(o);
  }
  return out.sort((a, b) => (D.items[a.item].feedPower ?? 0) - (D.items[b.item].feedPower ?? 0));
}
function rollUpgrades(g) {
  let pool = Object.keys(UPGRADE_LIMIT).filter((id) => (g.upgrades[UPGRADE_LIMIT[id][0]] ?? 0) < UPGRADE_LIMIT[id][1]),
    out = [],
    mk = (id) => offer(id, 1, D.items[id].gemPrice, true);
  for (
    (g.upgrades.storage ?? 0) < 6 && (out.push(mk("UpgradeStorage")), pool.splice(pool.indexOf("UpgradeStorage"), 1));
    pool.length && out.length < 3;
  ) {
    out.push(mk(pool.splice(Math.floor(rnd() * pool.length), 1)[0]));
  }
  return out;
}
function rollMerchant(g) {
  let unlocked = DUNGEON_ORDER.filter((id) => g.areas[id]?.unlocked),
    regular = [];
  for (let id of unlocked.slice(-4)) {
    let r = weighted(TABLES[id]?.regular ?? []);
    if (r && D.items[r.id]) {
      regular.push(offer(r.id, r.n, D.items[r.id].price * r.n * 10, false));
    }
  }
  let special = [],
    price = 50;
  for (let _ of unlocked) {
    price += 5;
  }
  let last = unlocked[unlocked.length - 1] ?? "EnchantedForest",
    s = weighted(TABLES[last]?.special ?? []);
  if (s && D.items[s.id]) {
    special.push(offer(s.id, s.n, price, true));
  }
  if (rnd() < 0.55) {
    special.push(offer("Aegis", 1, 1e3, true));
  }
  for (let id of ["ScarletStrand", "CrimsonStrand", "EmberStrand"]) {
    if (D.items[id]) {
      special.push(offer(id, 1, 650, true));
    }
  }
  for (let id of Object.keys(STORE_EXTRA)) {
    if (D.items[id]) {
      special.push(offer(id, 1, storePrice(g, id), true));
    }
  }
  for (let i = 0; i < 3; i++) {
    special.push(rollPotion());
  }
  special.push(...rollFoods(), ...rollUpgrades(g));
  return {
    regular,
    special,
  };
}
