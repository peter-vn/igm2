var itemTypeLabel = (it) => {
  let k =
    it.type === "weapon"
      ? it.weaponKind && "type_" + it.weaponKind
      : it.type === "armor"
        ? it.armorKind && "type_armor_" + it.armorKind
        : "";
  return (k && D.strings[k]) || String(it.type).toUpperCase();
};
var POTION_CELLS = [
  [3, "#f77"],
  [4, "#bbb"],
  [10, "#ee3"],
  [0, "#d22"],
  [5, "#3cd"],
  [9, "#fff"],
  [1, "#3c3"],
  [6, "#f90"],
  [8, "#555"],
  [2, "#36e"],
  [7, "#e3c"],
];
var clock = (s) => {
  s = Math.trunc(s);
  let p = (x) => String(x).padStart(2, "0");
  return `${Math.trunc(s / 3600)}:${p(Math.trunc(s / 60) % 60)}:${p(s % 60)}`;
};
var petRow = (p, act) => {
  let need = foodToNextLevel(p.level);
  return `<div class="o-prow o-box o-petrow"><span class="o-pimg">${pic(D.pets[p.cls].image)}<i class="o-lvl">${p.level}</i></span><span class="o-amid"><b>${esc(D.strings[D.pets[p.cls].nameKey])}</b><span class="o-pfood"><i class="o-fbar"><i style="width:${Math.min(100, (p.food / need) * 100)}%"></i></i><small>${p.food}/${need}</small></span></span><button class="o-pchk" ${act}>${vec("check_brass")}</button></div>`;
};
var hiNum = (t) => esc(t).replace(/(\d+(?:[.,]\d+)?%?)/g, '<b class="orange">$1</b>');
function itemBody(id, n, o = {}) {
  let g = ctx.game,
    it = D.items[id],
    row = (ings, plus = false) =>
      ings
        .map(
          (x) =>
            `<button class="ing" data-open="recipe" data-id="${x.item}"><span class="itile sm">${sprite(D.items[x.item]?.image, D.items[x.item]?.name)}<i>${x.n}</i></span></button>`,
        )
        .join(plus ? '<span class="pl">+</span>' : ""),
    from = Object.values(D.recipes).filter((r) => r.result === id),
    into = Object.values(D.recipes).filter((r) => r.ingredients.some((x) => x.item === id)),
    canCraft = from.some((r) => g.recipeKnown(r) && g.maxCraftable(r) > 0),
    priceBox =
      o.offer || o.gone
        ? ""
        : o.preview
          ? `<div class="pbox"><span class="cns">${coins(sellPrice(it))}</span></div>`
          : `<button class="pbox" data-act="sell" data-id="${id}" ${it.notSellable ? "disabled" : ""}><span class="cns">${coins(sellPrice(it))}</span></button>`,
    craft =
      o.offer || o.gone || !from.length
        ? ""
        : `<button class="pbox hm" data-act="craftopen" data-id="${id}" ${canCraft && !g.workshopFull() ? "" : "disabled"}>${pic("hammer") || "Craft"}</button>`,
    isPot =
      !o.offer &&
      ((it.type === "potion" && POTION_ITEMS.includes(id)) ||
        id === "PotionOfClumsiness" ||
        id === "PotionOfRejuvenation"),
    isUse = !o.offer && ["Intercession", "Evo01Vial", "Evo12Vial", "Evo23Vial", "Evo23Vial2"].includes(id),
    drink = o.gone
      ? ""
      : isPot
        ? `<button class="pbox hm" data-open="drink" data-id="${id}">${pic("consume_potion") || "Drink"}</button>`
        : isUse
          ? `<button class="pbox hm" data-open="drink" data-id="${id}">${pic("consume_potion") || "Use"}</button>`
          : "",
    act =
      o.offer || o.preview || o.gone
        ? ""
        : id === "Geode"
          ? `<button class="pbox hm" data-act="openGeode">${pic("consume_geode")}</button>`
          : EGG_TABLE[id]
            ? `<button class="pbox hm" data-act="hatch" data-id="${id}">${pic("consume_egg")}</button>`
            : it.type === "food" || (it.feedPower > 0 && !EGG_TABLE[id])
              ? `<button class="pbox hm" data-open="feedpick" data-id="${id}">${pic("apple")}</button>`
              : "";
  return `<div class="idet"><div class="idet-top"><div class="hport">${sprite(it.image, it.name)}${o.offer ? `<i class="qty">${g.items[id] ?? 0}</i>` : n > 1 || o.preview ? `<i class="qty">${n}</i>` : ""}</div><div class="grow-1 istat">${
    statBasic(it)
      ? `<div class="ibase">${statBasic(it)
          .split("  ")
          .map((x) => `<span>${esc(x)}</span>`)
          .join("")}</div>`
      : ""
  }${statEffect(it) ? `<div class="ieff">${esc(statEffect(it))}</div>` : ""}${it.type === "food" ? `<div class="ibase"><span>${esc(S2("food_feed_power", it.feedPower ?? 0))}</span></div>` : ""}</div><div class="itype">${esc(itemTypeLabel(it))}</div></div>
    <p class="idesc"><i>${esc(it.desc || D.strings[it.descKey] || "")}</i></p>
    ${priceBox || craft || drink || act ? `<div class="pbar">${priceBox}${craft}${drink}${act}</div>` : ""}
    ${(it.sources ?? []).length && !o.offer ? `<h4>Source:</h4>${it.sources.map((k) => `<div>- ${esc(D.strings[k] ?? D.strings["dungeon_name_" + k] ?? k)}</div>`).join("")}` : ""}
    ${
      from.length
        ? `<h4>${esc(S2("builds_from"))}</h4>${from
            .map(
              (r) =>
                `<div class="rrow">${row(r.ingredients, true)}<span class="ar"></span>${row([
                  {
                    item: id,
                    n: 1,
                  },
                ])}</div>`,
            )
            .join("")}`
        : ""
    }
    ${
      into.length
        ? `<h4>${esc(S2("builds_into"))}</h4>${into
            .filter((r) => g.recipeKnown(r))
            .map(
              (r) =>
                `<div class="rrow">${row(r.ingredients, true)}<span class="ar"></span>${row([
                  {
                    item: r.result,
                    n: 1,
                  },
                ])}</div>`,
            )
            .join(
              "",
            )}${into.some((r) => !g.recipeKnown(r)) ? `<div class="hid">${esc(S2("builds_into_hidden"))}</div>` : ""}`
        : ""
    }</div>`;
}
var LOCK =
  '<svg class="lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.2 0h5.6V7a2.8 2.8 0 0 0-5.6 0z" fill="#ddd" stroke="#111" stroke-width="1.2"/></svg>';
function petCard(p) {
  let g = ctx.game,
    def = D.pets[p.cls],
    need = foodToNextLevel(p.level),
    busy = g.petBusy(p.id),
    abs = p.abilities
      .map((a, k) => {
        if (a === "EMPTY") {
          return "";
        }
        let nm2 = D.strings["pet_ability_" + a.toLowerCase() + "_name"],
          unlock = 20 * k + 1,
          lv = Math.max(0, p.level - 20 * k),
          ps = petStats(
            lv > 0
              ? p
              : {
                  ...p,
                  level: 0,
                },
          ),
          title2 = lv > 0 ? S2("pet_ability_name_unlocked", nm2, lv) : S2("pet_ability_name_locked", nm2, unlock);
        return `<div class="abox ${lv > 0 ? "" : "locked"}"><b>${esc(title2)}</b><div class="ab-d">${hiNum(
          abilityText(
            a,
            lv > 0
              ? ps
              : petStats({
                  ...p,
                  level: 0,
                }),
          ),
        )}</div>${lv > 0 ? "" : LOCK}</div>`;
      })
      .join("");
  return `<div class="pdet"><div class="idet-top"><div class="hport big">${sprite(def.image, "")}</div><div class="grow-1 pinfo"><div>${esc(S2("pet_level_formatted", p.level))}</div><div>${esc(S2("pet_food_formatted", p.food, need))}</div><div class="pthin"><i style="width:${Math.min(100, (p.food / need) * 100)}%"></i></div></div><div class="itype">${esc(D.strings["pet_type_" + def.type] ?? def.type)}</div></div>
    <p class="idesc"><i>${esc(D.strings[def.descKey] ?? "")}</i></p>${abs}
    ${busy ? '<p class="dim">Exploring.</p>' : ""}
    ${g.levels.shelterAutofeed ? `<div class="row" style="margin-top:8px"><button class="mini" data-act="petFav" data-id="${p.id}">${p.favourite ? "Auto feed: ON" : "Auto feed: OFF"}</button></div>` : ""}</div>`;
}
var ITEM_DLG = {
  recipe() {
    let g = ctx.game,
      it = D.items[ui.oid];
    if (it) {
      return {
        title: it.name,
        body: itemBody(ui.oid, g.items[ui.oid] ?? 0, {
          preview: true,
        }),
      };
    }
    ui.dlg = "storage";
    return {
      title: "",
      body: "",
    };
  },
  item() {
    let g = ctx.game,
      id = ui.oid,
      it = D.items[id],
      n = g.items[id] ?? 0,
      gone = it && !n && ui.keepItem === id;
    if (!it || (!n && !gone)) {
      ui.dlg = "storage";
      return {
        title: "",
        body: "",
      };
    }
    let q = Math.min(n, ui.sellQty[id] ?? (set.sellAmt === "MAX" ? n : 1));
    return {
      title: it.name,
      foot: "",
      body: itemBody(id, n, {
        sell: q,
        gone,
      }),
    };
  },
  offer() {
    let g = ctx.game,
      o = g.merchant[ui.okind]?.[Number(ui.oid)];
    if (!o) {
      ui.dlg = "merchant";
      return {
        title: "",
        body: "",
      };
    }
    let it = D.items[o.item],
      can = (o.gems ? g.gems : g.money) >= o.price,
      txt =
        o.n > 1
          ? S2("merchant_dialog_confirm_buy_multiple_body", o.n, it.name)
          : S2("merchant_dialog_confirm_buy_single_body", it.name),
      box = o.gems
        ? `<button class="o-box o-brass o-gemconf" data-act="buyOffer" data-k="${ui.okind}" data-i="${ui.oid}"><b>${fmt(o.price)}</b>${pic("gem")}</button>`
        : `<button class="o-box o-buymoney" data-act="buyOffer" data-k="${ui.okind}" data-i="${ui.oid}">${coins(o.price)}</button>`;
    return {
      title: S2("merchant_dialog_confirm_buy_title"),
      foot: `<button class="tx lft" data-open="merchant">${esc(S2("cancel"))}</button>`,
      body: `<p>${esc(txt)}</p><div class="o-buy">${box}</div>${can ? "" : `<p class="o-fail"><b>${esc(S2(o.gems ? "error_not_enough_gems" : "error_not_enough_money"))}</b></p>`}`,
    };
  },
  feedpick() {
    let g = ctx.game,
      id = ui.oid,
      it = D.items[id],
      n = g.items[id] ?? 0;
    if (!it || !n) {
      ui.dlg = "shelter";
      return {
        title: "",
        body: "",
      };
    }
    let rows = g.pets.map((p) => petRow(p, `data-act="petFeedTo" data-adv="${p.id}" data-id="${id}"`)).join("");
    return {
      title: it.name,
      foot: "",
      body: `<div class="drk-top"><div class="hport">${sprite(it.image, it.name)}<i class="qty">${n}</i></div><p><b>${esc(S2("food_feed_power", it.feedPower ?? 0))}</b></p></div><label class="o-fall"><input type="checkbox" data-act="feedAll" ${ui.feedAll !== false ? "checked" : ""}> ${esc(S2("drawer_consume_food_feed_all"))}</label>${rows ? `<div class="glist">${rows}</div>` : `<p class="o-empty">${esc(S2("drawer_consume_food_empty_list"))}</p>`}`,
    };
  },
  merge() {
    let g = ctx.game,
      p = g.pets.find((x) => x.id === Number(ui.oid));
    if (!p) {
      ui.dlg = "shelter";
      return {
        title: "",
        body: "",
      };
    }
    let name = D.strings[D.pets[p.cls].nameKey],
      rows = g.pets
        .filter((x) => x.id !== p.id)
        .map((x) => petRow(x, `data-act="petMergeTo" data-id="${p.id}" data-to="${x.id}"`))
        .join("");
    return {
      title: S2("pet_merge_title", name),
      foot: "",
      body: `<div class="o-mrg"><span class="itile">${pic(D.pets[p.cls].image)}<i>${p.level}</i></span><p>${esc(S2("pet_merge_description", Math.floor(foodTotal(p) * 0.8 + 0.5)))}</p></div><div class="glist">${rows}</div>`,
    };
  },
  drink() {
    let g = ctx.game,
      id = ui.oid,
      it = D.items[id],
      n = g.items[id] ?? 0,
      pi = POTION_ITEMS.indexOf(id);
    if (!it) {
      ui.dlg = "storage";
      return {
        title: "",
        body: "",
      };
    }
    let rows = (id === "PotionOfClumsiness" ? g.advs.filter((a) => (a.potions[10] ?? 0) !== 0) : g.advs)
      .map((a) => {
        if (id === "Intercession" && a.ascended) {
          return "";
        }
        let val =
            pi >= 0
              ? `${a.potions[pi] ?? 0}/${potionMax(a, pi)}`
              : id === "PotionOfClumsiness"
                ? `${a.potions[10] ?? 0}`
                : `L${a.level}`,
          full = pi >= 0 && (a.potions[pi] ?? 0) >= potionMax(a, pi),
          ex = false;
        return `<button class="grow ${a.ascended ? "asc" : ""} ${full || ex ? "dis" : ""}" data-act="drink" data-adv="${a.id}"><span class="gp">${sprite(a.def.image, a.def.name)}<i>${a.level}</i></span>
      <span class="gnm"><b>${esc(a.nick)}</b><small>${esc(a.def.name)}</small><small class="orange">${esc(heroTraits(a).join(", "))}</small></span><span class="gct ${full ? "orange" : ""}">${val}${ex ? "<small>Exploring</small>" : ""}</span></button>`;
      })
      .join("");
    return {
      title: it.name,
      foot: "",
      body: `<div class="drk-top"><div class="hport">${sprite(it.image, it.name)}<i class="qty">${n}</i></div><p class="idesc"><i>${esc(it.desc || D.strings[it.descKey] || "")}</i></p></div><div class="glist">${rows || '<span class="dim">No adventurers.</span>'}</div>`,
    };
  },
  evo() {
    let g = ctx.game,
      id = ui.oid,
      a = g.advs.find((x) => x.id === Number(ui.evoAdv));
    if (!a || !(g.items[id] > 0)) {
      ui.dlg = "storage";
      return {
        title: "",
        body: "",
      };
    }
    let main = id === "Evo01Vial",
      cur = main
        ? a.traitCommon
          ? traitName(a.traitCommon)
          : S2("trait_null_name")
        : a.traitRare
          ? traitName(a.traitRare)
          : S2("trait_null_name"),
      rows = (main ? ["BOOKWORM", "BRUTE", "FERAL"] : EVO_TRAITS)
        .filter((t) => t !== (main ? a.traitCommon : a.traitRare))
        .map(
          (t) =>
            `<button class="grow trow" data-act="evoPick" data-t="${t}"><span class="gnm"><b>${esc(traitName(t))}</b><small>${esc(S2("trait_" + t.toLowerCase() + "_description"))}</small></span></button>`,
        )
        .join("");
    return {
      title: main ? "Change main trait" : "Change rare trait",
      foot: "",
      body: `<div class="evo-hero"><div class="hport">${sprite(a.def.image, a.def.name)}<i class="qty">${a.level}</i></div><div class="grow-1"><b>${esc(a.nick)}</b><div class="dim">${esc(a.def.name)}</div><div class="evo-cur">${main ? "Main" : "Rare"} trait: <b class="orange">${esc(cur)}</b></div></div></div>
      <h4 class="evo-h">Choose the new trait</h4><div class="glist">${rows}</div>`,
    };
  },
  pet() {
    let p = ctx.game.pets.find((x) => x.id === Number(ui.oid));
    if (!p) {
      ui.dlg = "shelter";
      return {
        title: "",
        body: "",
      };
    }
    let canMerge = (p.level > 1 || p.food > 0) && ctx.game.pets.length > 1;
    return {
      title: D.strings[D.pets[p.cls].nameKey],
      foot: canMerge
        ? `<button class="tx lft" data-open="merge" data-id="${p.id}">${esc(S2("pet_merge"))}</button>`
        : `<button class="tx lft" data-act="petFree" data-id="${p.id}">${esc(S2("pet_set_free"))}</button>`,
      body: petCard(p),
    };
  },
};
