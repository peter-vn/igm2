var docAbilityText = (k, lv, pm = 1) => {
  let ab = D.doc.abilities[k],
    n = Math.round(Math.max(1, lv) * ab.inc * (ab.fmt === 0 ? 1 : pm) * 10) / 10,
    v = ab.fmt === 1 ? String(n) : ab.fmt === 0 ? "" : n + "%";
  return (ab.desc || "").replace(/^"|"$/g, "").replace("%s", v).replace(/%%/g, "%");
};
function doctrineSlot(a) {
  if (!a.ascended) {
    return "";
  }
  let hasDoc = a.doctrine.cls !== "EmptyDoctrine",
    pts = hasDoc ? Math.max(0, ctx.game.doctrinePoints(a)) : 0;
  return `<button class="docslot" data-open="doctrine" data-id="${a.id}" aria-label="Doctrine">${hasDoc ? pic(docIcon(a.doctrine.cls), "docic") : '<span class="docq">?</span>'}${pts > 0 ? '<i class="notice"></i>' : ""}</button>`;
}
function doctrineView(a) {
  let g = ctx.game;
  if (a.doctrine.cls === "EmptyDoctrine") {
    let opts = Object.entries(D.doc.doctrines)
      .filter(([k]) => k !== "EmptyDoctrine")
      .map(([k, d2]) => `<option value="${k}">${esc(d2.name)} - ${esc(d2.short)}</option>`)
      .join("");
    return {
      title: "Doctrine",
      body: `<div class="row"><select id="doc-${a.id}">${opts}</select></div><div class="row" style="margin-top:12px"><button class="primary" data-act="setDoctrine" data-id="${a.id}">Choose doctrine</button></div>`,
    };
  }
  let d = D.doc.doctrines[a.doctrine.cls],
    pts = Math.max(0, g.doctrinePoints(a)),
    rows = d.abilities
      .map((k, i) => {
        let ab = D.doc.abilities[k],
          lv = a.doctrine.levels[i] || 0;
        return `<div class="q"><span><b>${esc(ab.name)}</b> <small class="dim">${lv}/${ab.max} - ${ab.cost} pts</small><br><small class="dim">${esc(docAbilityText(k, lv))}</small></span>
      <span class="dbtns"><button class="mini" data-act="unabil" data-id="${a.id}" data-i="${i}" ${lv > 0 ? "" : "disabled"}>-</button><button class="mini" data-act="abil" data-id="${a.id}" data-i="${i}" ${lv >= ab.max || pts < ab.cost ? "disabled" : ""}>+</button></span></div>`;
      })
      .join("");
  return {
    title: d.name,
    foot: `<button class="tx lft" data-act="resetDoc" data-id="${a.id}">${esc(S2("reset"))}</button>`,
    body: `<p class="dim">${pts} Loyalty Points available</p><div class="docbody">${rows}</div>`,
  };
}
function promoHtml(a) {
  let g = ctx.game,
    can = (a.level >= a.def.maxLevel && a.def.nextClasses.length) || g.canAscend(a);
  return can
    ? `<button class="o-lvlup o-box o-brass" data-open="promo" data-id="${a.id}" aria-label="Promote">${pic("arrow_up_brass_multiple")}</button>`
    : "";
}
var DOC_ICON = {
  DoctrineOfKnowledge: "doctrine_of_knowlegde",
};
var docIcon = (cls) => DOC_ICON[cls] ?? snake(cls);
function heroRow(a, attrs = "", gear = false, mode = 0, pos = 0, total = 0) {
  let hasDoc = a.ascended && a.doctrine.cls !== "EmptyDoctrine",
    pts = hasDoc ? Math.max(0, ctx.game.doctrinePoints(a)) : 0,
    chev = (d, up) =>
      `<span class="rmv" ${(d < 0 ? pos === 0 : pos === total - 1) ? "hidden" : ""} data-act="hmove" data-id="${a.id}" data-d="${d}" role="button"><svg viewBox="0 0 24 24"><path d="${up ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"}" fill="none" stroke="#eee" stroke-width="3"/></svg></span>`,
    ctl =
      mode === 1
        ? `<span class="rctl">${chev(-1, true)}${chev(1, false)}</span>`
        : mode === 2
          ? `<span class="rctl"><span class="rmv no" data-act="dismiss" data-id="${a.id}" role="button"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#e03a3a" stroke-width="3"/></svg></span></span>`
          : "",
    icon = mode ? ctl : "",
    dbw = hasDoc
      ? `<span class="dbw" ${attrs.includes('data-open="hero"') ? `data-act="openDoc" data-id="${a.id}"` : ""} role="button">${pic(docIcon(a.doctrine.cls), "docic")}</span>${pts > 0 ? '<span class="notice dn"></span>' : ""}`
      : "",
    traits = heroTraits(a).join(", "),
    gb = (s) => `<span class="gb">${a[s] ? sprite(a[s].image, a[s].name) : pic("empty_equipment")}</span>`;
  return `<button class="hrow ${a.ascended ? "asc" : ""}" ${attrs}><span class="hpt">${sprite(a.def.image, a.def.name)}<i${a.level >= a.def.maxLevel ? ' class="mx"' : ""}>${a.level}</i>${dbw}</span>
    <span class="hmid"><b class="cn"><span class="cnm">${esc(a.def.name)}</span></b><span class="hn">${esc(a.nick)}</span>${traits ? `<em>${esc(traits)}</em>` : ""}</span>${icon}${gear ? `<span class="hgear">${SLOTS.map(gb).join("")}</span>` : ""}</button>`;
}
var CHEV = (up) =>
  `<svg viewBox="0 0 24 24" width="30" height="30"><path d="${up ? "M5 12l7-7 7 7M5 20l7-7 7 7" : "M5 4l7 7 7-7M5 12l7 7 7-7"}" fill="none" stroke="#e6e6e6" stroke-width="2.5"/></svg>`;
function viewHeroes() {
  let g = ctx.game,
    mode = ui.hmode ?? 0,
    open = ui.hmenu === true;
  if (!g.advs.length) {
    return '<p class="dim" style="text-align:center">No adventurers yet. Recruit one at the Tavern (Headquarters).</p>';
  }
  let list = g.advs
      .map((a, i) => heroRow(a, `data-open="hero" data-id="${a.id}"`, !mode, mode, i, g.advs.length))
      .join(""),
    cmds = mode
      ? `<button class="wide" data-act="hmode" data-m="0">${esc(S2("done"))}</button>`
      : `<button class="wide" data-act="hmode" data-m="1">${esc(S2("order_adventurers"))}</button><button class="wide" data-act="hmode" data-m="2">${esc(S2("dismiss_adventurer"))}</button>`;
  return `<div class="hlist">${list}</div><div class="hbar"><button class="hmenu" data-act="hmenu" aria-label="Menu">${CHEV(!open)}</button>${open || mode ? `<div class="hcmd">${cmds}</div>` : ""}</div>`;
}
var GAIN_STATS = [
  ["maxHp", "HP"],
  ["constitution", "Con"],
  ["intelligence", "Int"],
  ["dexterity", "Dex"],
  ["defense", "Def"],
  ["magicDefense", "MDef"],
];
function equipPicker(a, slot) {
  let g = ctx.game,
    cur = a[slot],
    isDef = slot === "weapon" && cur && cur.id === DEFAULT_WEAPON[a.def.weaponType],
    diff = (it) => {
      let up = "",
        dn = "";
      for (let [k, l] of GAIN_STATS) {
        let d = (it.stats?.[k] ?? 0) - (cur?.stats?.[k] ?? 0);
        if (d > 0) {
          up += l + "+" + d + " ";
        } else if (d < 0) {
          dn += l + d + " ";
        }
      }
      return `<span class="gn">${up.trim()}</span> <span class="ls">${dn.trim()}</span>`;
    },
    own = (it) =>
      GAIN_STATS.map(([k, l]) => {
        let v = it.stats?.[k] ?? 0;
        return v ? l + (v > 0 ? "+" : "") + v : "";
      })
        .filter(Boolean)
        .join(" "),
    eff = (it) => esc(it.idEffect ? S2(it.idEffect) : ""),
    title2 =
      slot !== "weapon" && slot !== "armor"
        ? S2("select_" + slot + "_title")
        : S2(
            "select_equipment_variable_title",
            S2(slot === "weapon" ? (dv(a, "canUseAllWeapons") ? "type_generic" : a.def.weaponType) : a.def.armorType),
          ),
    rows = Object.keys(g.items)
      .filter((id) => g.canEquip(a, D.items[id], slot))
      .sort((x, y) => D.items[y].price - D.items[x].price)
      .map((id) => {
        let it = D.items[id];
        return `<button class="eqrow" data-act="equipItem" data-id="${id}"><span class="qi">${sprite(it.image, it.name)}<i>${g.items[id]}</i></span><span class="eqm"><b>${esc(it.name)}</b>${diff(it)}<small>${eff(it)}</small></span></button>`;
      })
      .join(""),
    top = cur
      ? `<div class="eqrow cur"><span class="qi">${sprite(cur.image, cur.name)}</span><span class="eqm"><b>${esc(cur.name)}</b><span>${esc(own(cur))}</span><small>${eff(cur)}</small></span></div>`
      : "";
  return {
    title: title2,
    foot: `<button class="tx lft" data-act="equipItem" data-id="__none" ${cur && !isDef ? "" : "disabled"}>UNEQUIP</button>`,
    body: `${top}<div class="glist eqlist">${rows || `<span class="dim">${esc(S2("no_equipments"))}</span>`}</div>`,
  };
}
var POT_HELP = {
  0: "constitution",
  1: "dexterity",
  2: "intelligence",
  3: "health",
  4: "defense",
  5: "magic_defense",
  6: "precision",
  7: "viciousness",
  8: "darkness",
  9: "immunity",
  10: "agility",
};
var WEAPON_HELP = {
  sword: "help_attack_swords",
  bow: "help_attack_bows",
  dagger: "help_attack_daggers",
  staff: "help_attack_staffs",
};
var EQ_DIFF = [
  ["hp_difference", "maxHp"],
  ["constitution_difference", "constitution"],
  ["intelligence_difference", "intelligence"],
  ["dexterity_difference", "dexterity"],
  ["defense_difference", "defense"],
  ["magic_defence_difference", "magicDefense"],
];
var eqHelp = (it) => {
  if (!it) {
    return "";
  }
  let st = EQ_DIFF.map(([k, f]) => {
    let v = it.stats?.[f] ?? 0;
    return v ? S2(k, v > 0 ? "+" : "", v) + " " : "";
  }).join("");
  return (
    it.name +
    `
` +
    st +
    (st && it.idEffect
      ? `
`
      : "") +
    (it.idEffect ? S2(it.idEffect) : "")
  );
};
function heroHelp(a, k) {
  let sk = (x) =>
    x && x !== "ACTIVE_NONE" && x !== "PASSIVE_NONE" ? S2(String(x).toLowerCase() + "_description") : "";
  switch (k) {
    case "img":
      return a.def.desc || "";
    case "traits": {
      let t = [a.traitCommon, a.traitRare]
        .filter(Boolean)
        .map((x) => [traitName(x), S2("trait_" + String(x).toLowerCase() + "_description")]);
      return t.length === 2
        ? S2("traits_formatted_2", ...t[0], ...t[1])
        : t.length
          ? S2("traits_formatted_1", ...t[0])
          : "";
    }
    case "active":
      return sk(a.def.active);
    case "passive": {
      let am = a.def.spellAmp ? `Arcane Mastery: deals +${Math.round((a.def.spellAmp - 1) * 100)}% damage.` : "",
        p = sk(a.def.passive);
      return p && am
        ? p +
            `

` +
            am
        : p || am;
    }
    case "level":
      return S2("help_level");
    case "exp":
      return S2("help_experience");
    case "type":
      return S2(
        "attack_type_description",
        S2(isRanged(a) ? "ranged_description" : "melee_description"),
        S2(isMagic(a) ? "magic_description" : "physical_description"),
      );
    case "mana":
      return S2("help_mana", 100);
    case "attack":
      return S2("help_attack", S2(WEAPON_HELP[a.weapon?.weaponKind] ?? "help_attack_swords"));
    default:
      if (SLOTS.includes(k)) {
        return eqHelp(a[k]);
      }
      return k.startsWith("pot") ? S2("help_potion_" + POT_HELP[Number(k.slice(3))]) : S2("help_" + k);
  }
}
var hhb = (k, cls, inner) =>
  `<span class="hh ${cls ?? ""} ${ui.hh === k ? "sel" : ""}" data-act="hh" data-k="${k}">${inner}</span>`;
var HERO_DLG = {
  doctrine() {
    let a = ctx.game.advs.find((x) => x.id === Number(ui.oid));
    if (!a || !a.ascended) {
      ui.dlg = null;
      return {
        title: "",
        body: "",
      };
    }
    return doctrineView(a);
  },
  hero() {
    let g = ctx.game,
      isG = ui.oid === "guest",
      a = isG ? (g.tavern.guests.includes(ui.guest) ? ui.guest : null) : g.advs.find((x) => x.id === Number(ui.oid));
    if (!a) {
      if (isG) {
        ui.dlg = "tavern";
        ui.oid = null;
        ui.stack?.pop();
      } else {
        ui.dlg = null;
      }
      return {
        title: "",
        body: "",
      };
    }
    let need = expToNext(a.level, a.ascended);
    if (ui.hpick && !isG) {
      return equipPicker(a, ui.hpick);
    }
    let [mn, mx] = attackRange(a),
      pg = ui.hpage ?? 0,
      slot = (s) =>
        `<span class="slotc"><button class="slotb" ${isG ? "disabled" : `data-act="hpick" data-slot="${s}"`} aria-label="${esc(S2("type_" + s))}">${a[s] ? sprite(a[s].image, a[s].name) : pic("empty_equipment")}</button><small>${esc(S2("slot_" + s))}</small></span>`,
      c = (k, t) => hhb(k, "", t),
      P1 = [
        ["hp", `HP: ${maxHp(a)}`],
        ["mana", `Mana gain: ${manaRegen(a)}`],
        ["constitution", `Constitution: ${stat(a, "con")}`],
        ["defense", `Defense: ${stat(a, "def")}`],
        ["dexterity", `Dexterity: ${stat(a, "dex")}`],
        ["magic_defense", `Magic Defense: ${stat(a, "mdef")}`],
        ["intelligence", `Intelligence: ${stat(a, "int")}`],
        ["heal_modifier", `Healing: ${Math.round(healingMod(a) * 100)}%`],
        ["attack", `Attack dmg: ${mn} - ${mx}`],
        ["type", `${isRanged(a) ? "Ranged" : "Melee"}, ${isMagic(a) ? "Magical" : "Physical"}`],
        ["threat", `Threat: ${threat(a)}`],
        ["exp_bonus", `Experience: ${Math.round(expMultiplier(a) * 100)}%`],
      ],
      P2 = [
        ["counterattack", `Counterattack: ${Math.round(counterChance(a) * 100)}%`],
        ["dodge", `Bonus dodge: ${Math.round(flatDodge(a) * 100)}%`],
        ["lifesteal", `Lifesteal: ${Math.round(lifesteal(a))}%`],
        ["crit_chance", `Crit chance: ${Math.round(critChance(a) * 100)}%`],
        ["retaliation", `Retaliation: ${retPhys(a)}/${retMag(a)}`],
        ["crit_damage", `Crit damage: ${Math.round(critDamage(a) * 100)}%`],
        ["regeneration", `Regeneration: ${regeneration(a)}`],
        ["status_immunity", `Status immunity: ${Math.round(immunity(a) * 100)}%`],
        ["darkness_damage", `Dark. dmg: ${(darknessAmp(a) * 100).toFixed(1)}%`],
        ["darkness_reduction", `Dark. reduction: ${darknessReduction(a)}`],
        ["decay", `Decay: ${decay(a)}`],
      ];
    let pages = [
        `<div class="sgrid">${P1.map(([k, t]) => c(k, t)).join("")}</div>`,
        `<div class="sgrid">${P2.map(([k, t]) => c(k, t)).join("")}</div>`,
        `<div class="pgrid">${POTION_CELLS.map(([i, col]) => {
          let mxp = potionMax(a, i),
            cur = a.potions[i] ?? 0,
            im = IMGS()[D.items[POTION_ITEMS[i]]?.image];
          return hhb(
            "pot" + i,
            "pc",
            `${im ? `<img class="pimg" src="${im}" alt="">` : ""}<b class="orange">${cur}/${mxp}</b>`,
          );
        }).join("")}</div>`,
      ],
      hk = ui.hh ?? "img",
      ht = heroHelp(a, hk);
    return {
      title: a.nick,
      foot: "",
      body: `<div class="hp"><div class="hport hh ${a.ascended ? "asc" : ""} ${ui.hh === "img" ? "sel" : ""}" data-act="hh" data-k="img">${sprite(a.def.image, a.def.name)}</div>${promoHtml(a)}<div class="hinfo">
        <div>${esc(a.def.name)}</div><div>${hhb("level", "", `Level: ${a.level}/${a.def.maxLevel}`)}</div><div>${hhb("exp", "", a.level >= a.def.maxLevel ? "Exp: MAX" : `Exp: ${a.exp}/${kf(need)}`)}</div>
        <div class="orange" style="margin-top:6px">${hhb("traits", "", esc(heroTraits(a).join(", ")))}</div></div>${doctrineSlot(a)}</div>
      <div class="slots">${SLOTS.map(slot).join("")}</div>${isG ? "" : `<button class="wide eqbest" data-act="equipBest" data-id="${a.id}">${esc(S2("equip_best"))}</button>`}
      <div class="row skr"><div class="skb hh ${ui.hh === "active" ? "sel" : ""}" data-act="hh" data-k="active">Active Skill<small>${esc(nm(String(a.def.active || "").toLowerCase() + "_name"))}</small></div><div class="skb hh ${ui.hh === "passive" ? "sel" : ""}" data-act="hh" data-k="passive">Passive Skill<small>${esc(nm(String(a.def.passive || "").toLowerCase() + "_name"))}</small></div></div>
      <div class="hpage">${pages[pg]}</div>
      <div class="pnav">${pg > 0 ? '<button class="tri" data-act="hpage" data-d="-1"><svg viewBox="0 0 16 16"><path d="M11 2L4 8l7 6z" fill="#ddd"/></svg></button>' : '<i style="width:60px"></i>'}<span>${pg + 1}/3</span>${pg < 2 ? '<button class="tri" data-act="hpage" data-d="1"><svg viewBox="0 0 16 16"><path d="M5 2l7 6-7 6z" fill="#ddd"/></svg></button>' : '<i style="width:60px"></i>'}</div>
      <div class="desc">${esc(ht).replace(/\n/g, "<br>")}</div>
      `,
    };
  },
  promo() {
    let g = ctx.game,
      a = g.advs.find((x) => x.id === Number(ui.oid));
    if (!a) {
      ui.dlg = null;
      return {
        title: "",
        body: "",
      };
    }
    let tr = esc(heroTraits(a).join(", ")),
      row = (img, name, act, asc) =>
        `<div class="o-prow o-box ${asc ? "o-asc" : ""}"><span class="o-pimg">${pic(img)}</span><span class="o-amid"><b class="${asc ? "o-ascn" : ""}">${esc(name)}</b><span>${tr}</span></span><button class="o-pchk ${asc ? "o-ascb" : ""}" ${act}>${vec("check_brass")}</button></div>`,
      rows =
        (a.level >= a.def.maxLevel ? a.def.nextClasses : [])
          .map((c) =>
            row(D.advs[c]?.image, D.advs[c]?.name ?? c, `data-act="promote" data-id="${a.id}" data-to="${c}"`, false),
          )
          .join("") +
        (!a.ascended && g.canAscend(a)
          ? row(
              D.advs[g.ascendTarget(a)]?.image,
              D.advs[g.ascendTarget(a)]?.name ?? "",
              `data-act="ascend" data-id="${a.id}"`,
              true,
            )
          : "");
    return {
      title: S2("adventurers_dialog_promote_title"),
      body: `<div class="o-plist">${rows}</div>`,
    };
  },
  teampick() {
    let g = ctx.game,
      a = g.areas[ui.oid],
      sel = ui.sel[ui.oid] ?? new Set();
    if (a) {
      return {
        title: "SELECT ADVENTURER",
        body: `<div class="hlist">${
          g.advs
            .filter((x) => !g.busyIds().has(x.id) && !sel.has(x.id))
            .map((x) => heroRow(x, `data-act="pickAdv" data-area="${a.id}" data-id="${x.id}"`))
            .join("") || '<p class="dim emp">No idle adventurers.</p>'
        }</div>`,
      };
    }
    ui.dlg = null;
    return {
      title: "",
      body: "",
    };
  },
  petpick() {
    let g = ctx.game;
    return {
      title: "SELECT PET",
      body: `<div class="itiles">${
        g.pets
          .filter((p) => !g.petBusy(p.id))
          .map(
            (p) =>
              `<button class="itile" data-act="petSet" data-area="${ui.oid}" data-id="${p.id}">${sprite(D.pets[p.cls].image, "")}<i>${p.level}</i>${p.favourite ? '<b class="star"></b>' : ""}</button>`,
          )
          .join("") || '<p class="dim emp">No idle pets.</p>'
      }</div>`,
    };
  },
};
