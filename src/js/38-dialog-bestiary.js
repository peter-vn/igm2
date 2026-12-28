var ehb = (k, inner, cls = "") =>
  `<span class="hh ${cls} ${ui.eh === k ? "sel" : ""}" data-act="eh" data-k="${k}">${inner}</span>`;
var HELP_KEY = {
  HP: "help_hp",
  "Mana gain": "help_mana",
  Constitution: "help_constitution",
  Defense: "help_defense",
  Dexterity: "help_dexterity",
  "Magic Defense": "help_magic_defense",
  Intelligence: "help_intelligence",
  Threat: "help_threat",
  "Attack dmg": "help_attack_enemy",
  Decay: "help_decay",
};
var statHelp = (k) =>
  k === "Experience"
    ? "Experience shared by the team when this enemy is slain."
    : HELP_KEY[k] && D.strings[HELP_KEY[k]]
      ? S2(HELP_KEY[k], 100)
      : "";
var skillName = (k) =>
  k && k !== "ACTIVE_NONE" && k !== "PASSIVE_NONE"
    ? (D.skills[k]?.name ?? D.strings[String(k).toLowerCase() + "_name"] ?? k)
    : "\u2014";
var skillDesc = (k) =>
  k && k !== "ACTIVE_NONE" && k !== "PASSIVE_NONE"
    ? (D.skills[k]?.desc ?? D.strings[String(k).toLowerCase() + "_description"] ?? "")
    : "No skill.";
function sheet(title2, img, top, active, passive, stats, base, mid = "") {
  let tip = ui.eh
    ? ui.eh === "active"
      ? skillDesc(active)
      : ui.eh === "passive"
        ? skillDesc(passive)
        : ui.eh.startsWith("loot:")
          ? lootHelp(ui.eh.slice(5))
          : ui.eh.startsWith("gear:")
            ? gearHelp(ui.eh.slice(5))
            : ui.eh === "type"
              ? S2("attack_type_description", "", "") || base
              : statHelp(ui.eh.slice(5)) || base
    : base;
  return `<div class="edet"><div class="hport">${img}</div>${top}</div>${mid}
    <div class="row skr"><div class="skb hh ${ui.eh === "active" ? "sel" : ""}" data-act="eh" data-k="active">Active Skill<small>${esc(skillName(active))}</small></div><div class="skb hh ${ui.eh === "passive" ? "sel" : ""}" data-act="eh" data-k="passive">Passive Skill<small>${esc(skillName(passive))}</small></div></div>
    <div class="sgrid">${stats.map(([k, v]) => (k ? ehb("stat:" + k, `${k}: ${v}`) : `<span>${v}</span>`)).join("")}</div><div class="desc">${esc(String(tip)).replace(/\n/g, "<br>")}</div>`;
}
function gearHelp(id) {
  let it = D.items[id];
  return it
    ? [it.name, statStr(it), it.desc || D.strings[it.descKey] || ""].filter(Boolean).join(`

`)
    : "";
}
var known = (id) => ctx.game.seen.includes(id) || (ctx.game.seenDrops ?? []).includes(id);
function lootHelp(id) {
  let it = D.items[id];
  return !it || !known(id)
    ? "Not found yet. Defeat this enemy until it drops this item."
    : `${it.name}

${it.desc || D.strings[it.descKey] || ""}`;
}
var BESTIARY_DLG = {
  bestiary() {
    let g = ctx.game,
      raids = ui.bRaid,
      areas = (raids ? RAID_ORDER : g.dungeonOrder())
        .map((id) => g.areas[id])
        .filter((a) => a && a.unlocked && (a.def.kind === "raid") == !!raids),
      tile = (e) =>
        g.seenEnemies.includes(e)
          ? `<button class="etile" data-open="enemy" data-id="${e}">${sprite(D.enemies[e].image, D.enemies[e].name)}</button>`
          : `<span class="etile unk">${pic("unknown") || "?"}</span>`,
      body = areas
        .map(
          (a) =>
            `<div class="bar2">${esc(a.def.name)}</div><div class="egrid">${[...new Set(D.areas[a.id].enemyPool ?? [])]
              .filter((e) => D.enemies[e])
              .map(tile)
              .join("")}</div>`,
        )
        .join("");
    return {
      title: S2("drawer_bestiary_title"),
      body: `<div class="row bsw"><label><input type="radio" name="bs" data-act="bset" data-v="0" ${raids ? "" : "checked"}> Dungeons</label><label><input type="radio" name="bs" data-act="bset" data-v="1" ${raids ? "checked" : ""}> Raids</label></div>${body || '<p class="dim">No area unlocked yet.</p>'}`,
    };
  },
  enemy() {
    let e = D.enemies[ui.oid];
    if (!e) {
      ui.dlg = "bestiary";
      return {
        title: "",
        body: "",
      };
    }
    let loot = [...new Set((Array.isArray(e.drops) ? e.drops : []).map((d) => d.item))]
        .filter((id) => D.items[id])
        .map((id) =>
          ehb(
            "loot:" + id,
            known(id) ? sprite(D.items[id].image, D.items[id].name) : pic("unknown") || "?",
            "lt" + (known(id) ? "" : " unk"),
          ),
        )
        .join(""),
      mana = typeof e.manaRegen == "number" ? e.manaRegen : Math.floor(e.int / 10) + 10,
      st = [
        ["HP", e.hp],
        ["Mana gain", mana],
        ["Constitution", e.con],
        ["Defense", e.def],
        ["Dexterity", e.dex],
        ["Magic Defense", e.mdef],
        ["Intelligence", e.int],
        ["Experience", e.exp],
        ["Attack dmg", `${e.minDamage} - ${e.maxDamage}`],
        ["", `${e.ranged ? "Ranged" : "Melee"}, ${e.magic ? "Magical" : "Physical"}`],
      ],
      top = `<div class="eloot"><b>Loot:</b><div>${loot || '<span class="dim">None</span>'}</div></div>`;
    return {
      title: e.name,
      foot: ui.back?.dlg === "area" ? "" : '<button class="tx lft" data-open="bestiary">BACK</button>',
      body: sheet(e.name, sprite(e.image, e.name), top, e.active, e.passive, st, D.strings[e.descKey] ?? e.desc ?? ""),
    };
  },
  minion() {
    let g = ctx.game,
      id = Number(ui.oid),
      m = Object.values(g.areas)
        .flatMap((a) => a.party ?? [])
        .find((u) => u.isMinion && u.id === id);
    if (!m) {
      ui.dlg = ui.back?.dlg ?? null;
      ui.oid = ui.back?.oid ?? ui.oid;
      ui.back = null;
      return {
        title: "",
        body: "",
      };
    }
    let d = m.def,
      [mn, mx] = attackRange(m),
      st = [
        ["HP", `${m.hp}/${maxHp(m)}`],
        ["Decay", `${decay(m)} per turn`],
        ["Constitution", stat(m, "con")],
        ["Defense", stat(m, "def")],
        ["Dexterity", stat(m, "dex")],
        ["Magic Defense", stat(m, "mdef")],
        ["Intelligence", stat(m, "int")],
        ["Threat", threat(m)],
        ["Attack dmg", `${mn} - ${mx}`],
        ["", `${isRanged(m) ? "Ranged" : "Melee"}, ${isMagic(m) ? "Magical" : "Physical"}`],
      ],
      gear = [m.weapon, m.armor, m.accessory]
        .filter(Boolean)
        .map((it) => ehb("gear:" + it.id, sprite(it.image, it.name), "lt"))
        .join(""),
      who = m.summoner ? nameOf(m.summoner) : "a Necromancer",
      top = `<div class="eloot msum"><div class="msl"><small>Summoned by</small><b>${esc(who)}</b></div><div class="msl"><small>Gear</small><div class="mgr">${gear || '<span class="dim">None</span>'}</div></div></div>`;
    return {
      title: d.name,
      body: sheet(
        d.name,
        sprite(d.image, d.name),
        top,
        d.active,
        d.passive,
        st,
        `It loses 25% of its max HP every turn and is three times as likely to be targeted.

${d.desc ?? ""}`,
      ),
    };
  },
};
