var GROWTH = {
  mode: "contmax",
  rate: {
    con: 0.5,
    int: 0.5,
    dex: 0.5,
  },
};
var ASC_EXP = 1.5;
var EXP_RATE = 0.7;
var HOUSE_RATE = 0.7;
var EPIC_RESET_MS = 7 * 864e5;
var ENCOUNTER_SCALE = {
  TheGoldenCity: 1.25,
  HiddenCityOfLarox: 1.25,
  BarrenWastelands: 1.25,
};
var BALANCE = {
  rangedRet: 0,
  flyMiss: 1,
  ccChain: 3,
  counterPoke: 1,
};
var DAILY_GEMS = 30;
var GEODE_EXP = 1.8547;
var raidRefillCost = (id) => (["TheTower", "SleepingPlanet", "Kaunis"].includes(id) ? 15 : 30);
var STORE_EXTRA = {
  Evo01Vial: 500,
  Evo23Vial: 500,
  Dreamcatcher: 750,
  Evo12Vial: 2500,
  Intercession: 2500,
};
var STORE_RISING = {};
var storePrice = (g, id) =>
  Math.round((STORE_EXTRA[id] * (STORE_RISING[id] ? Math.pow(1.5, g.shopBought?.[id] ?? 0) : 1)) / 10) * 10;
var MINION_CAP = {
  dungeon: 2,
  raid: 3,
};
var MINION_GEAR = new Set(["DecomposedLimb", "SerpentJaws", "SpikedSkeleton", "EyeOfUr", "AncientEye"]);
