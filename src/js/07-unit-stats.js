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
  let [min, max] = attackRange(u),
    r = rnd();
  if (u.kind === "adv" && (u.def.rollsThree || dv(u, "rollDamageThreeTimes"))) {
    r = Math.max(r, rnd(), rnd());
  }
  let d = r * (max - min) + min;
  if (u.kind === "adv" && d > max - 1) {
    Q("luckyRoll", 1);
  }
  let poison = u.neg.find((e) => e.type === "POISON");
  if (!poison) {
    return d;
  }
  let pb = 0.2 + (poison.cause ? bonus(poison.cause, "poisonBonus") * 0.01 : 0);
  return d * (1 - pb);
}
function expToNext(level, ascended, cut = ctx.game?.expCut ? 0.1 : 1) {
  let dPow = Math.pow(level, 1.4),
    x = Math.trunc((3 + dPow) * 10 * dPow * EXP_RATE * cut);
  if (ascended) {
    x = Math.trunc(x * ASC_EXP);
  }
  return x >= 1e4
    ? Math.trunc(x / 1e3) * 1e3
    : x >= 1e3
      ? Math.trunc(x / 100) * 100
      : x >= 100
        ? Math.trunc(x / 10) * 10
        : x;
}
function addExperience(u, xp) {
  let start = u.level;
  for (; u.level < u.def.maxLevel && xp > 0;) {
    let need = expToNext(u.level, u.ascended),
      take = Math.min(need - u.exp, xp);
    xp -= take;
    u.exp += take;
    if (u.exp >= need) {
      u.level++;
      u.exp = 0;
      u.hp = maxHp(u);
    }
  }
  return u.level - start;
}
function applyDamage(u, dmg, magic, extraFlat, armorIgnored) {
  if (u.kind === "enemy" && u.def.oneDamage) {
    dmg = 1;
    armorIgnored = 0;
  }
  if (u.kind === "enemy") {
    extraFlat = 0;
  }
  if (QA?.ps) {
    extraFlat += QA.ps.barrier;
  }
  let def = magic ? stat(u, "mdef") : stat(u, "def"),
    reduced = (1 - Math.min(1, (1 - armorIgnored) * 0.01 * def)) * dmg - flatReduction(u) - extraFlat,
    final = uround(Math.max(1, reduced));
  if (u.kind === "adv") {
    Q("heavyArmor", Math.trunc(dmg - final));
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
  let xa = dv(u, "extraAttackChance");
  if (xa > 0 && rnd() < xa * 0.01) {
    keys.push("EXTRA_ATTACK");
  }
  if (dv(u, "falseLifeChance") > 0) {
    keys.push("FALSE_LIFE");
  }
  return keys.map((k) => D.eot[k]).filter(Boolean);
}
var EQ_KEY = {
  con: "constitution",
  int: "intelligence",
  dex: "dexterity",
  hp: "maxHp",
  def: "defense",
  mdef: "magicDefense",
};
var TRAIT_MULT = {
  BOOKWORM: {
    int: 1.1,
    con: 0.95,
    dex: 0.95,
  },
  FERAL: {
    dex: 1.1,
    con: 0.95,
    int: 0.95,
  },
  BRUTE: {
    con: 1.1,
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
    con: 1.15,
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
  con: "bonusConstitution",
  int: "bonusIntelligence",
  dex: "bonusDexterity",
  hp: "bonusHp",
  def: "bonusDefense",
  mdef: "bonusMagicDefense",
};
var ascMul = (u) => (u.ascended ? 1.5 : 1);
var PARENT = null;
function levelUps(u) {
  if (GROWTH.mode === "reset") {
    return u.level - 1;
  }
  if (!PARENT) {
    PARENT = {};
    for (let c2 of Object.values(D.advs)) {
      for (let n of c2.nextClasses ?? []) {
        PARENT[n] ?? (PARENT[n] = c2.id);
      }
    }
  }
  let t = u.level - 1,
    c = PARENT[u.cls];
  for (; c;) {
    t += D.advs[c].maxLevel - 1;
    c = PARENT[c];
  }
  return t;
}
var growthBonus = (u, s) => {
  if (GROWTH.mode === "off") {
    return 0;
  }
  if (GROWTH.mode === "cont" || GROWTH.mode === "contmax") {
    if (!PARENT) {
      PARENT = {};
      for (let c of Object.values(D.advs)) {
        for (let n of c.nextClasses ?? []) {
          PARENT[n] ?? (PARENT[n] = c.id);
        }
      }
    }
    let asc = ascMul(u),
      r = GROWTH.rate[s] ?? 0,
      ups = (cls, lv) => {
        let p = PARENT[cls],
          g = p ? D.advs[p].maxLevel : 1;
        return Math.max(0, lv - g);
      },
      grow = (cls, lv) => Math.floor(ups(cls, lv) * r + 1e-9),
      bs = (cls) => Math.trunc((D.advs[cls][s] ?? 0) * asc),
      start = (cls) => {
        let p = PARENT[cls];
        if (!p) {
          return bs(cls);
        }
        let pm = start(p) + grow(p, D.advs[p].maxLevel);
        return GROWTH.mode === "cont" ? pm : Math.max(bs(cls), pm);
      };
    return start(u.cls) + grow(u.cls, u.level) - bs(u.cls);
  }
  if (GROWTH.mode === "gc") {
    if (!PARENT) {
      PARENT = {};
      for (let c2 of Object.values(D.advs)) {
        for (let n of c2.nextClasses ?? []) {
          PARENT[n] ?? (PARENT[n] = c2.id);
        }
      }
    }
    let ups = (cls, lv) => {
        let p = PARENT[cls],
          g = p ? D.advs[p].maxLevel : 1;
        return Math.max(0, lv - g);
      },
      t = ups(u.cls, u.level),
      c = PARENT[u.cls];
    for (; c;) {
      t += ups(c, D.advs[c].maxLevel);
      c = PARENT[c];
    }
    return GROWTH.rate[s] ? Math.floor(t * GROWTH.rate[s] + 1e-9) : 0;
  }
  if (GROWTH.mode === "grace") {
    if (!PARENT) {
      PARENT = {};
      for (let c of Object.values(D.advs)) {
        for (let n of c.nextClasses ?? []) {
          PARENT[n] ?? (PARENT[n] = c.id);
        }
      }
    }
    let p = PARENT[u.cls],
      g = p ? D.advs[p].maxLevel : 0;
    return GROWTH.rate[s] ? Math.floor(Math.max(0, u.level - g) * GROWTH.rate[s] + 1e-9) : 0;
  }
  if (GROWTH.mode === "neutral") {
    let m = u.def.maxLevel,
      b = u.def[s] ?? 0;
    if (m < 2 || b <= 0) {
      return 0;
    }
    let r = Math.min(GROWTH.maxRate ?? 0.5, b / (m - 1)),
      w = 0,
      wb = 0;
    for (let l = 1; l <= m; l++) {
      let x = expToNext(l, false, 1);
      w += x;
      wb += x * r * (l - 1);
    }
    return r * (u.level - 1) - wb / w + 0.5;
  }
  return GROWTH.rate[s] ? Math.floor(levelUps(u) * GROWTH.rate[s] + 1e-9) : 0;
};
function stat(u, s) {
  if (u.kind === "enemy") {
    return u.def[s] ?? 0;
  }
  let d = u.def,
    p = u.potions,
    asc = ascMul(u),
    base = 0;
  if (s === "con") {
    base = Math.trunc(d.con * asc) + p[0] + growthBonus(u, s);
  } else if (s === "int") {
    base = Math.trunc(d.int * asc) + p[2] + growthBonus(u, s);
  } else if (s === "dex") {
    base = Math.trunc(d.dex * asc) + p[1] + growthBonus(u, s);
  } else if (s === "hp") {
    base = Math.trunc((d.hp + u.level - 1) * asc) + p[3] * 5;
  } else if (s === "def") {
    base = d.def + p[4];
  } else if (s === "mdef") {
    base = d.mdef + p[5];
  }
  let eq = esum(u, EQ_KEY[s]);
  if (u.accessory && dv(u, "doubleAccessoryStats") && ["con", "int", "dex", "hp"].includes(s)) {
    let v = u.accessory.stats?.[EQ_KEY[s]];
    if (typeof v == "number") {
      eq += v;
    }
  }
  let rm = TRAIT_MULT[u.traitRare]?.[s] ?? 1,
    tm = (TRAIT_MULT[u.traitCommon]?.[s] ?? 1) * rm;
  return uround((base + dv(u, DOC_STAT[s]) + eq) * tm);
}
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
function manaRegen(u) {
  if (u.kind === "enemy" && typeof u.def.manaRegen == "number") {
    return u.def.manaRegen;
  }
  let base = Math.floor(stat(u, "int") / 10) + 10;
  return (
    (u.kind === "adv" && u.traitRare === "GIFTED" ? base + 2 : base) + dv(u, "bonusManaRegen") + (u.def.manaBonus ?? 0)
  );
}
function counterChance(u) {
  return u.kind === "enemy"
    ? dnum(u, "counterattack")
    : dnum(u, "counterattack") +
        esum(u, "counterattack") +
        (rare(u, "REACTIVE") ? 0.1 : 0) +
        dv(u, "bonusCounterattack") * 0.01;
}
function critChance(u) {
  if (u.kind === "enemy" && u.def.fixedCrit != null) {
    return u.def.fixedCrit;
  }
  let main = isMagic(u) ? stat(u, "int") : stat(u, "dex"),
    c = Math.min(0.4, main * 0.004);
  if (u.kind === "adv") {
    c += u.potions[6] * 0.01 + esum(u, "criticalChance") + dv(u, "bonusCritChance") * 0.01;
  }
  return c;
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
    r += Math.floor(u.def.maxLevel / 5) + (u.ascended ? 9 : 0);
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
var retPhys = (u) =>
  dnum(u, "retaliationPhysicalDamage") +
  esum(u, "retaliationPhysicalDamage") +
  (dv(u, "addsDefensesToRetaliate") ? stat(u, "def") : 0);
var retMag = (u) =>
  dnum(u, "retaliationMagicalDamage") +
  esum(u, "retaliationMagicalDamage") +
  (dv(u, "addsDefensesToRetaliate") ? stat(u, "mdef") : 0);
var bonus = (u, k) => dnum(u, k) + esum(u, k);
var expMultiplier = (u) => esum(u, "bonusExperience") / 100 + 1;
function flatReduction(u) {
  let r =
    (u.kind === "enemy" ? (u.def.flatRed ?? 0) : 0) +
    u.pos.filter((e) => e.type === "EXALT").length * 5 +
    Math.floor(stat(u, "con") / 8);
  if (rare(u, "DRAGON_BLOOD")) {
    r += Math.floor(u.def.maxLevel / 5) + (u.ascended ? 9 : 0);
  }
  return r;
}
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
function attackRange(u) {
  if (u.kind === "enemy") {
    return [u.def.minDamage ?? 1, u.def.maxDamage ?? 1];
  }
  let w = u.weapon;
  if (!w) {
    return [1, 1];
  }
  let con = stat(u, "con"),
    int = stat(u, "int"),
    dex = stat(u, "dex"),
    kind = w.weaponKind,
    mod = kind === "sword" ? con : kind === "bow" ? dex : kind === "dagger" ? con + dex : int,
    o = w.weapon?.damageModifier;
  if (o) {
    if (o.kind === "con_threshold") {
      mod = con >= o.min ? con : Math.trunc(con / o.belowDivisor);
    } else if (o.kind === "multiply") {
      mod *= o.factor;
    } else if (o.kind === "multiply_floor") {
      mod = Math.trunc(mod * o.factor);
    }
  }
  if (w.id === "SerpentBite") {
    mod *= threat(u);
  }
  let delta = w.weapon?.delta ?? 0.1;
  return [uround(mod * (1 - delta)), uround(mod * (delta + 1))];
}
function potionMax(a, i) {
  let t = D.potion.types[a.def.potionDrinker] ?? D.potion.types.NONE,
    k = D.potion.potionIndex[i],
    st = D.potion.STANDARD_STEP,
    pre = (t[k] ?? 0) * a.def.maxLevel * st;
  if (!a.ascended) {
    return Math.trunc(pre + 1e-9);
  }
  let half = i >= 6 ? 0.5 : 1,
    post = i === 4 || i === 5 ? 1 : pre * half;
  return Math.trunc(pre + post + 1e-9);
}
// Fighting power used by Equip Best: damage x toughness, with rough weights for special effects.
function gearScore(u) {
  let [mn, mx] = attackRange(u),
    tank = u.def.armorType === "type_armor_heavy",
    crit = Math.min(1, critChance(u)),
    extra = endOfTurnActions(u).length,
    dmg =
      ((mn + mx) / 2) *
      (1 + crit * (critDamage(u) - 1)) *
      (1 + counterChance(u) * 0.5 + extra * 0.4 + onTargetHitEffects(u).length * 0.1) *
      (alwaysHits(u) && !isHealer(u) ? 1.1 : 1) *
      (isHealer(u) ? Math.max(0.1, healingMod(u)) : 1),
    guard = 1 + (stat(u, "def") + stat(u, "mdef")) / 200 + flatReduction(u) / 60,
    hp =
      (maxHp(u) * guard * (1 + Math.min(1, immunity(u)) * 0.2) * (1 + lifesteal(u) / 100 + regeneration(u) / 100)) /
      (1 - Math.min(0.7, flatDodge(u) * 0.8));
  return Math.log(Math.max(1, dmg)) * (tank ? 0.4 : 0.6) + Math.log(Math.max(1, hp)) * (tank ? 0.6 : 0.4);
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
    ascended: !!o.ascended,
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
    mana: o.mana ?? 0,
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
    mana: def.currentMana ?? 0,
    shield: 0,
    pos: [],
    neg: [],
    team: def.team ?? 0,
    isMinion: false,
  };
  u.hp = maxHp(u);
  return u;
}
