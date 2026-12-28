var QA = null;
var setQuestArea = (a) => {
  QA = a;
};
var Q = (n, k) => {
  if (QA && k > 0) {
    QA.quest(n, k);
  }
};
function rollAttackDamage(u) {
  let spread = u.kind === "enemy" ? (u.def.spread ?? 0.1) : (u.weapon?.weapon?.delta ?? 0.1),
    r = rnd();
  if (dv(u, "rollDamageThreeTimes")) {
    r = Math.max(r, rnd(), rnd());
  }
  if (u.kind === "adv" && r > 0.95) {
    Q("luckyRoll", 1);
  }
  let k = 1 + (r * 2 - 1) * spread,
    poison = u.neg.find((e) => e.type === "POISON");
  if (poison) {
    k *= 0.8 - (poison.cause ? bonus(poison.cause, "poisonBonus") * 0.01 : 0);
  }
  return k;
}
function expToNext(level, cut = ctx.game?.expCut ? 0.1 : 1) {
  return Math.round(100 * Math.pow(1.15, level - 1) * cut);
}
function addExperience(u, xp) {
  let start = u.level;
  for (; u.level < MAX_LEVEL && xp > 0;) {
    let need = expToNext(u.level),
      take = Math.min(need - u.exp, xp);
    xp -= take;
    u.exp += take;
    if (u.exp >= need - 1e-6) {
      u.level++;
      u.exp = 0;
      u.hp = maxHp(u);
    }
  }
  return u.level - start;
}
var afterDefense = (atk, def) => (atk > 0 ? (atk * atk) / (atk + def) : 0);
function damageCut(u) {
  let k = 1 - dnum(u, "damageCut");
  if (hasFx(u.pos, "EXALT")) {
    k *= 0.9;
  }
  if (rare(u, "DRAGON_BLOOD")) {
    k *= 0.92;
  }
  return k * (1 - dv(u, "bonusDamageCut") * 0.01);
}
function applyDamage(u, atk, mult = 1, ignoreDef = 0) {
  let final = 1;
  if (!u.def.oneDamage) {
    let dmg = afterDefense(atk, stat(u, "def") * (1 - ignoreDef)) * mult * damageCut(u);
    if (u.kind === "adv" && QA?.ps) {
      dmg -= QA.ps.barrier;
    }
    final = uround(Math.max(1, dmg));
  }
  if (u.kind === "adv") {
    Q("heavyArmor", Math.max(0, Math.trunc(atk * mult - final)));
    Q("protector", final);
  }
  if (u.shield >= final) {
    u.shield -= final;
  } else {
    u.hp = Math.max(0, u.hp - final + u.shield);
    u.shield = 0;
  }
  return final;
}
function addStatusEffect(u, fx, ignoreChance) {
  let bypass = rnd() < ignoreChance;
  if ((!bypass && u.def.statusImmunities?.includes(fx.type)) || rnd() > fx.prob) {
    return 0;
  }
  let imm = D.status[fx.type]?.negative ? immunity(u) : 0;
  if (!bypass && rnd() < imm) {
    if (u.kind === "adv") {
      Q("crystalClear", 1);
    }
    return 0;
  }
  let n = newFx(fx.type, fx.cause, fx.turnsLeft, 1),
    list = n.negative ? u.neg : u.pos,
    ex = list.find((e) => e.type === n.type);
  if (n.type === "BLEED") {
    if (ex) {
      ex.turnsLeft += n.turnsLeft;
      return ex.turnsLeft;
    }
    list.push(n);
    return n.turnsLeft;
  }
  if (ex) {
    if (ex.turnsLeft >= n.turnsLeft) {
      return 0;
    }
    list.splice(list.indexOf(ex), 1);
  }
  list.push(n);
  return n.turnsLeft;
}
function onTargetHitEffects(u) {
  let out = [],
    mk = (s) => newFx(s.type, u, s.turns, s.prob);
  if (u.def.randomOnHit) {
    let r = rnd();
    out.push(newFx(r > 2 / 3 ? "FROZEN" : r > 1 / 3 ? "STUN" : "ABLAZE", u, u.def.randomOnHit, 1));
  }
  if (u.def.onTargetHit) {
    out.push(mk(u.def.onTargetHit));
  }
  for (let s of u.def.onTargetHitList ?? []) {
    out.push(mk(s));
  }
  for (let e of equip(u)) {
    if (e.stats?.onTargetHit) {
      out.push(mk(e.stats.onTargetHit));
    }
  }
  if (dv(u, "freezeOnHit") > 0) {
    out.push(newFx("FROZEN", u, 1, dv(u, "freezeOnHit") * 0.01));
  }
  if (dv(u, "petrifyOnHit") > 0) {
    out.push(newFx("PETRIFY", u, 1, dv(u, "petrifyOnHit") * 0.01));
  }
  return out;
}
function onSelfHitEffects(u) {
  let out = [],
    mk = (s) => newFx(s.type, u, s.turns, s.prob);
  if (u.def.onSelfHit) {
    out.push(mk(u.def.onSelfHit));
  }
  for (let e of equip(u)) {
    if (e.stats?.onSelfHit) {
      out.push(mk(e.stats.onSelfHit));
    }
  }
  return out;
}
function endOfTurnActions(u) {
  let keys = [];
  if (u.def.endOfTurnAction) {
    keys.push(u.def.endOfTurnAction);
  }
  for (let k of u.def.endOfTurnActions ?? []) {
    keys.push(k);
  }
  for (let e of equip(u)) {
    if (e.stats?.endOfTurnAction) {
      keys.push(e.stats.endOfTurnAction);
    }
  }
  if (u.def.eotDyn === "berserker" && u.hp <= u.def.hp * 0.5) {
    keys.push("EXTRA_ATTACK");
  }
  if (u.def.eotDyn === "swarm") for (let i = 0; i < u.hp - 1; i++) keys.push("EXTRA_ATTACK_90");
  let xa = dv(u, "extraAttackChance") + dnum(u, "extraAttack");
  if (xa > 0 && rnd() < xa * 0.01) {
    keys.push("EXTRA_ATTACK");
  }
  if (dv(u, "falseLifeChance") > 0) {
    keys.push("FALSE_LIFE");
  }
  return keys.map((k) => D.eot[k]).filter(Boolean);
}
var EQ_KEY = {
  str: "strength",
  int: "intelligence",
  dex: "dexterity",
};
var TRAIT_MULT = {
  BOOKWORM: {
    int: 1.1,
    str: 0.95,
    dex: 0.95,
  },
  FERAL: {
    dex: 1.1,
    str: 0.95,
    int: 0.95,
  },
  BRUTE: {
    str: 1.1,
    int: 0.95,
    dex: 0.95,
  },
  BOOKWORM_PLUS: {
    int: 1.15,
  },
  FERAL_PLUS: {
    dex: 1.15,
  },
  BRUTE_PLUS: {
    str: 1.15,
  },
};
var equip = (u) => (u.kind === "adv" ? SLOTS.map((s) => u[s]).filter(Boolean) : []);
var esum = (u, k) => equip(u).reduce((s, e) => s + (typeof e.stats?.[k] == "number" ? e.stats[k] : 0), 0);
var eany = (u, k) => equip(u).some((e) => e.stats?.[k] === true);
var dnum = (u, k, d = 0) => (typeof u.def[k] == "number" ? u.def[k] : d);
var rare = (u, t) => u.kind === "adv" && u.traitRare === t;
function dv(u, m) {
  if (u.kind !== "adv" || !u.doctrine) {
    return 0;
  }
  let d = D.doc.doctrines[u.doctrine.cls],
    b = d?.bonuses?.[m];
  if (!b) {
    return 0;
  }
  if (!b.ability) {
    return b.type === "boolean" ? false : 0;
  }
  let val = (u.doctrine.levels[d.abilities.indexOf(b.ability)] || 0) * (D.doc.abilities[b.ability]?.inc ?? 0);
  return b.type === "boolean" ? val > 0 : val;
}
var DOC_STAT = {
  str: "bonusConstitution",
  int: "bonusIntelligence",
  dex: "bonusDexterity",
};
var STAT_IDX = { str: 0, dex: 1, int: 2 };
var PATHS = null;
function classPath(cls) {
  if (!PATHS) {
    PATHS = {};
    for (let root of Object.values(D.advs).filter((c) => c.level === 1)) {
      let walk = (c, path) => {
        PATHS[c.id] = [...path, c];
        for (let n of c.nextClasses) {
          walk(D.advs[n], PATHS[c.id]);
        }
      };
      walk(root, []);
    }
  }
  return PATHS[cls];
}
// Attributes add up along the class line, so a class change never lowers them.
function classStat(u, s) {
  let i = STAT_IDX[s],
    path = classPath(u.cls),
    v = START_STAT;
  path.forEach((c, k) => {
    let end = Math.min(u.level, path[k + 1]?.level ?? u.level);
    v += c.join[i] + c.grow[i] * Math.max(0, end - c.level);
  });
  return v;
}
function attribute(u, s) {
  let gear = esum(u, EQ_KEY[s]);
  if (dv(u, "doubleAccessoryStats")) {
    gear += u.accessory?.stats?.[EQ_KEY[s]] ?? 0;
  }
  let m = (TRAIT_MULT[u.traitCommon]?.[s] ?? 1) * (TRAIT_MULT[u.traitRare]?.[s] ?? 1);
  return uround((classStat(u, s) + u.potions[STAT_IDX[s]] + dv(u, DOC_STAT[s]) + gear) * m);
}
function stat(u, s) {
  if (u.kind === "enemy") {
    return u.def[s] ?? 0;
  }
  switch (s) {
    case "hp":
      return attribute(u, "str") * 10 + esum(u, "maxHp") + u.potions[3] * 5 + dv(u, "bonusHp");
    case "def":
      return uround(attribute(u, "str") * 0.5 + esum(u, "defense") + u.potions[4] + dv(u, "bonusDefense"));
    case "spd":
      return 5 + attribute(u, "dex") * 0.2 + esum(u, "speed") + u.potions[5] * 0.5;
    case "atk":
      return attackPower(u);
    default:
      return attribute(u, s);
  }
}
function attackPower(u) {
  let d = u.def,
    v = (attribute(u, d.main) + (d.second ? attribute(u, d.second) * 0.5 : 0)) * d.factor + esum(u, "attack"),
    o = u.weapon?.weapon?.damageModifier;
  if (o?.kind === "str_threshold" && attribute(u, "str") < o.min) {
    v *= 0.5;
  } else if (o?.kind === "multiply") {
    v *= o.factor;
  }
  if (u.weapon?.id === "SerpentBite") {
    v *= threat(u);
  }
  return uround(v);
}
var skillPower = (u) => (u.kind === "adv" ? 1 + attribute(u, "int") * 0.01 + dnum(u, "skillPower") + esum(u, "skillPower") : 1);
var hasWay = (u) => u.level >= WAY_LEVEL;
var maxHp = (u) => stat(u, "hp");
var isRanged = (u) => (u.kind === "adv" ? (u.weapon ? weaponProp(u.weapon, "ranged") : false) : !!u.def.ranged);
var isMagic = (u) => (u.kind === "adv" ? (u.weapon ? weaponProp(u.weapon, "magic") : false) : !!u.def.magic);
var weaponProp = (w, k) => w.weapon?.[k] ?? false;
function threat(u) {
  return u.kind === "enemy"
    ? dnum(u, "threat", 1)
    : Math.max(1, dnum(u, "threat", 1) + esum(u, "threat") + (rare(u, "INTIMIDATING") ? 1 : 0) + dv(u, "bonusThreat"));
}
var isFlying = (u) => !!u.def.flying;
var isHealer = (u) => !!u.def.healer;
var isCleanser = (u) => !!u.def.cleanser;
var isInitiative = (u) => !!u.def.initiative || rare(u, "ALERT") || eany(u, "initiative");
var alwaysHits = (u) => !!u.def.alwaysHits || eany(u, "alwaysHits");
var isSaboteur = (u) => !!u.def.saboteur;
var hasNightVision = (u) => !!u.def.nightVision;
var skillCooldown = (u) => (u.kind === "enemy" ? u.def.cooldown : D.skills[u.def.active]?.cooldown) ?? 1;
var skillHaste = (u) => (rare(u, "GIFTED") ? 0.2 : 0) + dv(u, "bonusHaste") * 0.01;
function counterChance(u) {
  return u.kind === "enemy"
    ? dnum(u, "counterattack")
    : dnum(u, "counterattack") +
        esum(u, "counterattack") +
        (rare(u, "REACTIVE") ? 0.1 : 0) +
        dv(u, "bonusCounterattack") * 0.01;
}
var CRIT_MAX = 0.5;
function critChance(u) {
  if (u.kind === "enemy") {
    return u.def.crit ?? 0.05;
  }
  let c =
    5 +
    attribute(u, "dex") * 0.2 +
    esum(u, "crit") +
    dnum(u, "critBonus") +
    u.potions[6] +
    esum(u, "criticalChance") * 100 +
    dv(u, "bonusCritChance");
  return Math.min(CRIT_MAX, c * 0.01);
}
function critDamage(u) {
  if (u.kind === "enemy") {
    return dnum(u, "criticalDamage", 1.5);
  }
  let v =
    dnum(u, "criticalDamage", 1.5) + u.potions[7] * 0.02 + esum(u, "criticalDamage") + dv(u, "bonusCritDamage") * 0.01;
  return rare(u, "RUTHLESS") ? v * 1.2 : v;
}
function flatDodge(u) {
  return u.kind === "enemy"
    ? dnum(u, "flatDodgeChance")
    : dnum(u, "flatDodgeChance") +
        u.potions[10] * 0.01 +
        esum(u, "flatDodgeChance") +
        (rare(u, "NIMBLE") ? 0.08 : 0) +
        dv(u, "bonusDodgeChance") * 0.01;
}
function immunity(u) {
  return u.kind === "enemy"
    ? dnum(u, "immunityToStatus")
    : dnum(u, "immunityToStatus") +
        u.potions[9] * 0.01 +
        esum(u, "immunityToStatus") +
        (rare(u, "MINDFUL") ? 0.1 : 0) +
        dv(u, "bonusStatusImmunity") * 0.01;
}
function healingMod(u) {
  if (u.kind === "enemy") {
    return dnum(u, "healingModifier", 1);
  }
  let v = dnum(u, "healingModifier", 1) + esum(u, "healingModifier") + dv(u, "bonusHealingModifier") * 0.01;
  return rare(u, "EMPATHETIC") ? v * 1.2 : v;
}
function lifesteal(u) {
  if (u.kind === "enemy") {
    return dnum(u, "baseLifesteal");
  }
  let withMinion = u.minion ? esum(u, "lifestealWithMinion") : 0;
  return (
    dnum(u, "baseLifesteal") +
    esum(u, "lifesteal") +
    withMinion +
    (rare(u, "CURSED") ? 15 : 0) +
    dv(u, "bonusLifesteal")
  );
}
function regeneration(u) {
  if (u.kind === "enemy") {
    return dnum(u, "regeneration");
  }
  let r = dnum(u, "regeneration") + esum(u, "regeneration");
  if (rare(u, "TROLL_BLOOD")) {
    r += uround(maxHp(u) * 0.02);
  }
  return r;
}
function darknessAmp(u) {
  return u.kind === "enemy"
    ? dnum(u, "darknessDamageAmplification")
    : dnum(u, "darknessDamageAmplification") +
        u.potions[8] * 0.001 +
        esum(u, "darknessDamageAmplification") +
        (rare(u, "NOCTURNAL") ? 0.005 : 0) +
        dv(u, "darknessDamageIncrease") * 0.001;
}
function darknessReduction(u) {
  return dnum(u, "darknessReduction") + esum(u, "darknessReduction") + (rare(u, "BLESSED") ? 8 : 0);
}
var retaliation = (u) =>
  dnum(u, "retaliationPhysicalDamage") +
  esum(u, "retaliationPhysicalDamage") +
  (dv(u, "addsDefensesToRetaliate") ? uround(stat(u, "def") * 0.5) : 0);
var retMag = (u) => dnum(u, "retaliationMagicalDamage") + esum(u, "retaliationMagicalDamage");
var bonus = (u, k) => dnum(u, k) + esum(u, k);
var expMultiplier = (u) => esum(u, "bonusExperience") / 100 + 1;
function decay(u) {
  let mh = maxHp(u),
    d = esum(u, "decay");
  if (u.isMinion) {
    d = Math.max(1, d + mh * 0.25);
  }
  if (rare(u, "CURSED")) {
    d = Math.max(1, d + mh * 0.04);
  }
  return uround(d);
}
function potionMax(a, i) {
  let t = D.potion.types[a.def.potionDrinker] ?? D.potion.types.NONE;
  return Math.trunc((t[D.potion.potionIndex[i]] ?? 0) * a.level * D.potion.STANDARD_STEP + 1e-9);
}
// Fighting power used by Equip Best: damage x toughness, with rough weights for special effects.
function gearScore(u) {
  let atk = stat(u, "atk"),
    tank = u.def.armorType === "type_armor_heavy",
    extra = equip(u).filter((e) => e.stats?.endOfTurnAction).length,
    dmg =
      atk *
      (1 + critChance(u) * (critDamage(u) - 1)) *
      (0.5 + 0.5 * skillPower(u)) *
      (1 + counterChance(u) * 0.5 + extra * 0.4 + onTargetHitEffects(u).length * 0.1) *
      (alwaysHits(u) && !isHealer(u) ? 1.1 : 1) *
      (isHealer(u) ? Math.max(0.1, healingMod(u)) : 1),
    hp =
      ((maxHp(u) * (atk + stat(u, "def"))) / atk) *
      (1 + Math.min(1, immunity(u)) * 0.2) *
      (1 + lifesteal(u) / 100 + regeneration(u) / 100) *
      (1 + stat(u, "spd") * 0.01 + flatDodge(u) * 0.8);
  return Math.log(Math.max(1, dmg)) * (tank ? 0.4 : 0.7) + Math.log(Math.max(1, hp)) * (tank ? 0.6 : 0.3);
}
function newFx(type, cause, turns, prob = 1) {
  return {
    type,
    cause: cause || null,
    turnsLeft: turns,
    prob,
    negative: !!D.status[type]?.negative,
  };
}
var hasFx = (list, type) => list.some((e) => e.type === type);
var removeFx = (u, fx) => {
  let l = fx.negative ? u.neg : u.pos,
    i = l.indexOf(fx);
  if (i >= 0) {
    l.splice(i, 1);
  }
};
function makeAdv(cls, o = {}) {
  let def = D.advs[cls];
  if (!def) {
    throw new Error("No such adventurer class " + cls);
  }
  let u = {
    kind: "adv",
    id: o.id ?? -1,
    cls,
    def,
    nick: o.nick ?? randomName(),
    level: o.level ?? 1,
    exp: o.exp ?? 0,
    doctrine: o.doctrine ?? {
      cls: "EmptyDoctrine",
      levels: [0, 0, 0, 0, 0, 0],
    },
    ...bySlot((s) => D.items[o[s]] ?? null),
    traitCommon: o.traitCommon ?? null,
    traitRare: o.traitRare ?? null,
    row: o.row,
    potions: o.potions ?? new Array(11).fill(0),
    hp: 0,
    cd: o.cd ?? 0,
    shield: 0,
    pos: [],
    neg: [],
    minion: null,
    team: 0,
    isMinion: !!def.summonedMinion,
  };
  u.hp = o.hp ?? maxHp(u);
  return u;
}
function makeEnemy(cls) {
  let def = D.enemies[cls];
  if (!def) {
    throw new Error("No enemies " + cls);
  }
  let u = {
    kind: "enemy",
    cls,
    def,
    hp: 0,
    cd: def.firstCast ?? 0,
    shield: 0,
    pos: [],
    neg: [],
    team: def.team ?? 0,
    isMinion: false,
  };
  u.hp = maxHp(u);
  return u;
}
