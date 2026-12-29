var MAX_LEVEL = 50;
var WAY_LEVEL = 30;
var START_STAT = 10;
var HEAL_FACTOR = 1.2;
var SHADOW_CHANCE = 0.02;
var SHADOW_FROM = 25;
var COLOR_STEPS = 5;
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
};
var STORE_RISING = {};
var storePrice = (g, id) =>
  Math.round((STORE_EXTRA[id] * (STORE_RISING[id] ? Math.pow(1.5, g.shopBought?.[id] ?? 0) : 1)) / 10) * 10;
