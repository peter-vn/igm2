var res = (r, okMsg) => {
  if (r.ok) {
    if (okMsg) {
      toast(okMsg);
    }
  } else {
    toast(r.msg, true);
  }
  return r.ok;
};
var EXTRA = {
  criticalChance: ["Crit", "frac"],
  criticalDamage: ["Crit damage", "frac"],
  flatDodgeChance: ["Dodge", "frac"],
  immunityToStatus: ["Status immunity", "frac"],
  healingModifier: ["Healing", "frac"],
  counterattack: ["Counterattack", "frac"],
  lifesteal: ["Lifesteal", "pct"],
  bonusExperience: ["EXP", "pct"],
  skillPower: ["Skill power", "frac"],
  regeneration: ["Regen", "num"],
  regenerationBonus: ["Regen bonus", "num"],
  threat: ["Threat", "num"],
  darknessReduction: ["Darkness", "neg"],
  retaliationPhysicalDamage: ["Thorns", "num"],
  retaliationMagicalDamage: ["Magic thorns", "num"],
  livingCompanionBonusDamage: ["Companion damage", "pct"],
  decay: ["Decay", "num"],
  onFireBonusDamage: ["Ablaze damage", "num"],
};
var sgn = (v) => (v > 0 ? "+" : "");
var BASIC_ORDER = [
  ["attack", "attack_difference"],
  ["maxHp", "hp_difference"],
  ["defense", "defense_difference"],
  ["magicDefense", "magic_defence_difference"],
  ["crit", "crit_difference"],
  ["speed", "speed_difference"],
  ["strength", "constitution_difference"],
  ["dexterity", "dexterity_difference"],
  ["intelligence", "intelligence_difference"],
];
var statBasic = (it) =>
  BASIC_ORDER.filter(([k]) => typeof it.stats?.[k] == "number" && it.stats[k])
    .map(([k, key]) => S2(key, it.stats[k] > 0 ? "+" : "-", Math.abs(it.stats[k])))
    .join("  ");
var statEffect = (it) => {
  let t = it.idEffect && D.strings[it.idEffect];
  return t
    ? String(t).replace(/^"|"$/g, "")
    : Object.entries(it.stats ?? {})
        .filter(([k, v]) => EXTRA[k] && typeof v == "number" && v)
        .map(([k, v]) => {
          let [n, f] = EXTRA[k];
          return f === "frac"
            ? `${n} ${sgn(v)}${Math.round(v * 100)}%`
            : f === "pct"
              ? `${n} ${sgn(v)}${v}%`
              : f === "neg"
                ? `${n} -${v}`
                : `${n} ${sgn(v)}${v}`;
        })
        .join(", ");
};
var statStr = (it) => [statBasic(it), statEffect(it)].filter(Boolean).join(" | ");
var S2 = (k, ...a) => {
  let i = 0,
    t = String(D.strings[k] ?? k).replace(/^"|"$/g, "");
  return a.length ? t.replace(/%(?:(\d+)\$)?([ds%])/g, (m, n, c) => (c === "%" ? "%" : a[n ? Number(n) - 1 : i++])) : t;
};
var MAXP = 99999999999999;
var COIN = [
  ["p", 1e6],
  ["g", 1e4],
  ["s", 100],
  ["c", 1],
];
var coins = (n, all = false) => {
  n = Math.max(0, Math.trunc(n));
  let o = "";
  for (let [k, v] of COIN) {
    let q = Math.trunc(n / v);
    n -= q * v;
    if (q || all || (k === "c" && !o)) {
      o += `<span class="cn">${pic(
        {
          p: "coin_platinum",
          g: "coin_gold",
          s: "coin_silver",
          c: "coin_copper",
        }[k],
        "coin",
      )}${q}</span>`;
    }
  }
  return o;
};
var kf = (n) => (n >= 1e4 ? Math.round(n / 1e3) + "k" : String(Math.trunc(n)));
var nm = (k) => (D.strings[k] ? S2(k) : "\u2014");
var heroTraits = (a) => [a.traitCommon, a.traitRare].filter(Boolean).map((t, i, arr) => traitName(t));
var traitName = (t) =>
  t
    ? D.strings["trait_" + String(t).toLowerCase() + "_name"]
      ? S2("trait_" + String(t).toLowerCase() + "_name")
      : title(t)
    : "";
var hms = (s) => {
  s = Math.max(0, Math.trunc(s));
  let h = Math.trunc(s / 3600),
    m = Math.trunc((s % 3600) / 60),
    x = s % 60;
  return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(x).padStart(2, "0");
};
var UPG_LBL = {
  tavernCapacity: "headquarters_tavern_upgrade_capacity",
  tavernTime: "headquarters_tavern_upgrade_time",
  marketListings: "headquarters_market_upgrade_queue",
  marketTime: "headquarters_market_upgrade_time",
  workshopQueue: "headquarters_workshop_upgrade_queue",
  workshopTime: "headquarters_workshop_upgrade_time",
  storage: "headquarters_storage_upgrade_capacity",
  quarters: "headquarters_quarters_upgrade",
  shelter: "headquarters_shelter_upgrade_space",
};
var upgBox = (keys, extra = "", left = false) =>
  `<div class="upg${left ? " left" : keys.length === 1 && !extra ? " one" : ""}">${keys
    .map((k) => {
      let p = ctx.game.upgradePrice(k),
        mx = p >= MAXP;
      return `<button class="ubtn" data-act="upgrade" data-k="${k}" ${mx || ctx.game.money < p ? "disabled" : ""}><b>${esc(S2(UPG_LBL[k]))}</b><span>${mx ? "MAX" : coins(p)}</span></button>`;
    })
    .join("")}${extra}</div>`;
var spdMod = (lv) => (1 / Math.pow(0.9, lv)).toFixed(2);
var hueOf = (id) => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 11);
var reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var typing = () => /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName);
var mmss = (s) => {
  s = Math.max(0, Math.trunc(s));
  let h = Math.trunc(s / 3600),
    m = Math.trunc((s % 3600) / 60),
    x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
var vec = (name, cls = "") => {
  let v = D.vec?.[name];
  return v ? v.svg.replace("<svg ", `<svg class="vec ${cls}" width="${v.w}" height="${v.h}" `) : "";
};
