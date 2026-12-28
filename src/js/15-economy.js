var SAVE_KEY = "blank_map_save_v1";
var weekStart = (t) => {
  let d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.getTime();
};
var BASE_CLASS = {
  type_bow: "Archer",
  type_dagger: "Rogue",
  type_staff: "Apprentice",
};
var EVO_TRAITS = [
  "EMPATHETIC",
  "GIFTED",
  "INTIMIDATING",
  "FOCUSED",
  "DRAGON_BLOOD",
  "CURSED",
  "REACTIVE",
  "NOCTURNAL",
  "MINDFUL",
  "TROLL_BLOOD",
  "NIMBLE",
  "RUTHLESS",
  "BLESSED",
  "ALERT",
];
var MAX_OFFLINE_SEC = 365 * 24 * 3600;
var POTION_ITEMS = [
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
var AREA_MSGS = {
  TheDesert: [2],
  EternalBattlefield: [3],
  TheGoldenCity: [4],
  BlackwaterPort: [5],
  FrostbitePeaks: [6],
  ObsidianMines: [7],
  TheDreadfulAscent: [8],
  TheSouthernGrove: [9, 10, 11],
  BarrenWastelands: [12],
  HiddenCityOfLarox: [13],
  LostLands: [14],
  TheDireDescent: [15],
  TheTower: [16, 17],
};
var RARE_TRAITS = [
  "EMPATHETIC",
  "GIFTED",
  "INTIMIDATING",
  "FOCUSED",
  "DRAGON_BLOOD",
  "CURSED",
  "REACTIVE",
  "NOCTURNAL",
  "MINDFUL",
  "TROLL_BLOOD",
  "RUTHLESS",
  "BLESSED",
  "ALERT",
  "NIMBLE",
];
var DISMISS_MS = 24 * 3600 * 1e3;
var DEFAULT_WEAPON = {
  type_sword: "Spade",
  type_staff: "Cane",
  type_dagger: "Sickle",
  type_bow: "TrainingBow",
};
var WEAPON_KIND = {
  type_sword: "sword",
  type_staff: "staff",
  type_dagger: "dagger",
  type_bow: "bow",
};
var ARMOR_KIND = {
  type_armor_heavy: "heavy",
  type_armor_medium: "medium",
  type_armor_light: "light",
};
var SLOTS = ["weapon", "helmet", "armor", "gloves", "boots", "accessory"];
var bySlot = (fn) => Object.fromEntries(SLOTS.map((s) => [s, fn(s)]));
var fail = (msg) => ({
  ok: false,
  msg,
});
var ok = (extra = {}) => ({
  ok: true,
  ...extra,
});
var GEODE_CDF = (() => {
  let w = Array.from(
      {
        length: 100,
      },
      (_, i) => Math.pow(i + 1, -GEODE_EXP),
    ),
    t = w.reduce((a, b) => a + b, 0),
    c = 0;
  return w.map((x) => (c += x / t));
})();
var rollGeode = (r = Math.random()) => {
  let i = GEODE_CDF.findIndex((c) => r < c);
  return (i < 0 ? 99 : i) + 1;
};
var HIGH = 99999999999999;
var truncatePrice = (p) => (p <= 1e4 ? p : p - (p <= 1e6 ? p % 100 : p % 1e4));
var QUARTERS = [
  5, 275, 2e3, 1e4, 4e4, 1e5, 2e5, 3e5, 4e5, 5e5, 7e5, 1e6, 14e5, 185e4, 24e5, 3e6, 4e6, 5e6, 6e6, 7e6, 8e6, 9e6, 1e7,
];
var expo = (b, m) => (lv) => truncatePrice(Math.trunc(Math.pow(b, lv) * m));
function storagePrice(lv) {
  let i = lv + 1;
  if (i > 80) {
    return HIGH;
  }
  let p = 0;
  if (i > 60) {
    p += Math.min(lv - 59, 20) * 3e4;
  }
  if (i > 50) {
    p += Math.min(lv - 49, 10) * 22e3;
  }
  if (i > 40) {
    p += Math.min(lv - 39, 10) * 12e3;
  }
  if (i > 30) {
    p += Math.min(lv - 29, 10) * 4e3;
  }
  if (i > 20) {
    p += Math.min(lv - 19, 10) * 800;
  }
  if (i > 10) {
    p += Math.min(lv - 9, 10) * 150;
  }
  return p + Math.min(i, 10) * 50;
}
var cheaper = (f) => (lv) => {
  let p = f(lv);
  return p >= HIGH ? HIGH : truncatePrice(Math.trunc(p * HOUSE_RATE));
};
var AUTOFEED_PRICE = 1e4;
var sellPrice = (it) => truncatePrice(it.price);
var UPGRADES = {
  quarters: {
    name: "Quarters",
    desc: "+1 housing space",
    price: cheaper((lv) => QUARTERS[lv] ?? HIGH),
  },
  tavernCapacity: {
    name: "Tavern: capacity",
    desc: "+1 waiting guest",
    price: cheaper(expo(3, 5e3)),
  },
  tavernTime: {
    name: "Tavern: speed",
    desc: "Guests arrive 10% faster",
    price: cheaper(expo(1.7, 200)),
  },
  storage: {
    name: "Kho",
    desc: "+1 storage slot",
    price: cheaper(storagePrice),
  },
  marketListings: {
    name: "Market: listings",
    desc: "+1 simultaneous sale",
    price: expo(4.5, 20),
  },
  marketTime: {
    name: "Market: speed",
    desc: "Sells 10% faster",
    price: expo(1.7, 10),
  },
  workshopQueue: {
    name: "Workshop: queue",
    desc: "+1 simultaneous craft",
    price: expo(4.5, 20),
  },
  shelter: {
    name: "Shelter: pet capacity",
    desc: "+1 pet space",
    price: (lv) => truncatePrice([500, 2e3, 8e3, 32e3, 64e3, 128e3, 256e3, 512e3, 1e6, 2e6, 4e6][lv] ?? HIGH),
  },
  workshopTime: {
    name: "Workshop: speed",
    desc: "Crafts 10% faster",
    price: expo(1.7, 10),
  },
};
var UPGRADE_MAX_LEVEL = {
  quarters: 23,
  tavernCapacity: 7,
  tavernTime: 20,
  storage: 80,
  marketListings: 10,
  marketTime: 25,
  workshopQueue: 10,
  workshopTime: 25,
  shelter: 11,
};
var cap = {
  quarters: (g) => g.levels.quarters + 2 + g.upgrades.quarters,
  tavern: (g) => g.levels.tavernCapacity + 1 + g.upgrades.tavernCapacity,
  storage: (g) => g.levels.storage + 35 + g.upgrades.storage,
  market: (g) => g.levels.marketListings + 1 + g.upgrades.marketQueue,
  workshop: (g) => g.levels.workshopQueue + 1 + g.upgrades.workshopQueue,
  shelter: (g) => g.levels.shelter + g.upgrades.shelter + 2,
};
var tavernIntervalSec = (g) => Math.trunc(Math.pow(0.9, g.levels.tavernTime + g.upgrades.tavernTime) * 28800);
var secondsToSell = (item, n, g) =>
  Math.trunc(Math.pow(0.9, g.levels.marketTime + g.upgrades.marketTime - 1) * item.price * 4 * n);
var secondsToCraft = (item, n, g) =>
  g.tutorial === 3 && item.id === "Leather"
    ? 10 * n
    : g.tutorial === 4 && item.id === "CopperArmor"
      ? 20 * n
      : Math.trunc(
          Math.pow(0.9, g.levels.workshopTime + g.upgrades.workshopTime - 1) * Math.max(item.price - 1, 1) * 6 * n,
        );
