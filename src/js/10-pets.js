var ABILITIES = [
  "FIGHTER",
  "HEALER",
  "DECOY",
  "OPPORTUNIST",
  "MAGIC",
  "SAVAGE",
  "BRIGHT",
  "EXPERIENCE",
  "DROPS",
  "COUNTERATTACK",
  "LIFESTEAL",
  "REGENERATION",
  "BARRIER",
];
var FIRST = {
  avian: ["DECOY"],
  construct: ["MAGIC", "BRIGHT"],
  esoteric: ["EXPERIENCE", "DROPS"],
  insect: ["FIGHTER", "BARRIER"],
  reptile: ["SAVAGE", "OPPORTUNIST"],
  wild: ["LIFESTEAL", "COUNTERATTACK"],
  wooden: ["REGENERATION", "HEALER"],
};
var EGG_TABLE = {
  AvianEgg: ["Dove", "Owl", "Eagle"],
  ConstructEgg: ["Rockling", "Golem", "Tesseract"],
  EsotericEgg: ["FloatingEye", "TentacleTangle", "ThingFromTheAbyss"],
  InsectEgg: ["Mosquito", "Beetle", "Tarantula"],
  ReptileEgg: ["Lizard", "TreeFrog", "Crocodile"],
  WildEgg: ["Rat", "Squirrel", "RedWolf"],
  WoodenEgg: ["FloatingSeed", "WalkingBush", "HolyTree"],
};
var foodToNextLevel = (lv) => Math.trunc(Math.pow(1.085, lv) * 30);
function rollAbility(taken) {
  let a;
  do {
    a = ABILITIES[Math.min(12, Math.floor(rnd() * 13))];
  } while (taken.includes(a));
  return a;
}
function newPet(cls, id) {
  let def = D.pets[cls],
    first = FIRST[def.type],
    ab = [first[Math.floor(rnd() * first.length)]];
  ab.push(rollAbility(ab));
  ab.push(def.abilities > 2 ? rollAbility(ab) : "EMPTY");
  ab.push(def.abilities > 3 ? rollAbility(ab) : "EMPTY");
  return {
    id,
    cls,
    level: 1,
    food: 0,
    abilities: ab,
    favourite: false,
  };
}
function hatch(eggId, id) {
  let t = EGG_TABLE[eggId];
  if (!t) {
    return null;
  }
  let r = rnd();
  return newPet(r < 0.75 ? t[0] : r < 0.95 ? t[1] : t[2], id);
}
var foodTotal = (p) => {
  let s = 0;
  for (let i = 1; i < p.level; i++) {
    s += foodToNextLevel(i);
  }
  return s + p.food;
};
function feed(p, n) {
  let lv = p.level;
  for (; n > 0;) {
    let m = Math.min(foodToNextLevel(p.level) - p.food, n);
    n -= m;
    p.food += m;
    if (p.food >= foodToNextLevel(p.level)) {
      p.level++;
      p.food = 0;
    }
  }
  return p.level - lv;
}
function petStats(p) {
  let s = {
    fighter: 0,
    healer: 0,
    decoy: 0,
    opportunist: 0,
    statusChance: 0,
    statusTurns: 0,
    savage: 0,
    bright: 0,
    experience: 0,
    drops: 0,
    counter: 0,
    lifesteal: 0,
    regen: 0,
    barrier: 0,
  };
  p.abilities.forEach((a, k) => {
    let i = p.level - 20 * k;
    if (!(i <= 0 || a === "EMPTY")) {
      switch (a) {
        case "FIGHTER":
          s.fighter = i * 0.5 + 1;
          break;
        case "HEALER":
          s.healer = i * 0.2 + 1;
          break;
        case "DECOY":
          s.decoy = i * 0.01;
          break;
        case "OPPORTUNIST":
          s.opportunist = i * 0.2;
          break;
        case "MAGIC":
          s.statusChance = 0.3 * i;
          s.statusTurns = uround(i * 0.028 + 1);
          break;
        case "SAVAGE":
          s.savage = i * 0.3;
          break;
        case "BRIGHT":
          s.bright = uround(i * 0.5 + 1);
          break;
        case "EXPERIENCE":
          s.experience = i * 0.4;
          break;
        case "DROPS":
          s.drops = i * 0.3;
          break;
        case "COUNTERATTACK":
          s.counter = i * 0.35;
          break;
        case "LIFESTEAL":
          s.lifesteal = i * 0.15;
          break;
        case "REGENERATION":
          s.regen = uround(i * 0.3 + 1);
          break;
        case "BARRIER":
          s.barrier = uround(i * 0.1 + 1);
          break;
      }
    }
  });
  return s;
}
function abilityText(a, s) {
  let str = D.strings["pet_ability_" + a.toLowerCase() + "_description"] ?? "",
    f = (x) => (Math.round(x * 100) / 100).toFixed(2),
    v =
      {
        FIGHTER: [uround(0.9 * s.fighter), uround(1.1 * s.fighter)],
        HEALER: [uround(0.9 * s.healer), uround(1.1 * s.healer)],
        DECOY: [f(s.decoy)],
        OPPORTUNIST: [f(s.opportunist)],
        MAGIC: [f(s.statusChance), s.statusTurns],
        SAVAGE: [f(s.savage)],
        BRIGHT: [s.bright],
        EXPERIENCE: [f(s.experience)],
        DROPS: [f(s.drops)],
        COUNTERATTACK: [f(s.counter)],
        LIFESTEAL: [f(s.lifesteal)],
        REGENERATION: [s.regen],
        BARRIER: [s.barrier],
      }[a] ?? [],
    i = 0;
  return str
    .replace(/^"|"$/g, "")
    .replace(/%s/g, () => v[i++] ?? "")
    .replace(/%%/g, "%");
}
