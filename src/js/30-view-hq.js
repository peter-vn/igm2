var noDash = (t) => String(t).replace(/^\s*-\s*/, "");
var SIGN = {
  quarters: "Q",
  tavern: "T",
  storage: "S",
  market: "M",
  workshop: "W",
  shelter: "P",
};
function buildings() {
  let g = ctx.game;
  return [
    ["quarters", S2("headquarters_quarters_description_short", g.advs.length, cap.quarters(g))],
    [
      "tavern",
      S2("headquarters_tavern_description_short", g.tavern.guests.length, cap.tavern(g)),
      g.tavern.fresh > 0,
      g.tavern.locked,
    ],
    ["storage", S2("headquarters_storage_description_short", g.distinct(), cap.storage(g))],
    [
      "market",
      g.market.length || g.sold.length
        ? S2("headquarters_market_description_short", g.sold.length, g.market.length + g.sold.length)
        : "",
    ],
    [
      "workshop",
      g.workshop.length || g.crafted.length
        ? S2("headquarters_workshop_description_short", g.crafted.length, g.workshop.length + g.crafted.length)
        : "",
    ],
    ["shelter", g.pets.length ? S2("headquarters_shelter_description_short", g.pets.length, cap.shelter(g)) : ""],
  ];
}
function viewHQ() {
  return `<div class="hq">${buildings()
    .map(
      ([
        id,
        sub,
        isNew,
        locked,
      ]) => `<button class="bld" data-open="${id}"><span class="sign">${pic("sign_" + id) || `<i>${SIGN[id]}</i>`}</span>
    <b>${esc(S2("headquarters_" + id + "_name"))}</b><span class="sub${locked ? " lockd" : ""}">${esc(sub)}${isNew ? `<span class="isnew"> ${esc(S2("dot"))} ${esc(S2("is_new"))}</span>` : ""}</span></button>`,
    )
    .join("")}</div>`;
}
var ICO_OK =
  '<svg viewBox="0 0 40 40"><path d="M6 21l10 10L34 9" fill="none" stroke="var(--org)" stroke-width="4"/></svg>';
var ICO_LOCK = (on) =>
  `<svg viewBox="0 0 24 24"><path fill="${on ? "var(--neg)" : "var(--k10)"}" d="${on ? "M18,8h-1L17,6c0,-2.76 -2.24,-5 -5,-5S7,3.24 7,6v2L6,8c-1.1,0 -2,0.9 -2,2v10c0,1.1 0.9,2 2,2h12c1.1,0 2,-0.9 2,-2L20,10c0,-1.1 -0.9,-2 -2,-2zM12,17c-1.1,0 -2,-0.9 -2,-2s0.9,-2 2,-2 2,0.9 2,2 -0.9,2 -2,2zM15.1,8L8.9,8L8.9,6c0,-1.71 1.39,-3.1 3.1,-3.1 1.71,0 3.1,1.39 3.1,3.1v2z" : "M12,17c1.1,0 2,-0.9 2,-2s-0.9,-2 -2,-2 -2,0.9 -2,2 0.9,2 2,2zM18,8h-1L17,6c0,-2.76 -2.24,-5 -5,-5S7,3.24 7,6h1.9c0,-1.71 1.39,-3.1 3.1,-3.1 1.71,0 3.1,1.39 3.1,3.1v2L6,8c-1.1,0 -2,0.9 -2,2v10c0,1.1 0.9,2 2,2h12c1.1,0 2,-0.9 2,-2L20,10c0,-1.1 -0.9,-2 -2,-2zM18,20L6,20L6,10h12v10z"}"/></svg>`;
var ICO_NO =
  '<svg viewBox="0 0 40 40"><path d="M8 8l24 24M32 8L8 32" fill="none" stroke="var(--neg)" stroke-width="4"/></svg>';
var queueRow = (it, n, mid, act, extra = "") =>
  `<div class="wq"><span class="qi">${sprite(it.image, it.name)}<i>${n}</i></span><div class="wqm"><b class="wqn">${esc(it.name)}</b>${mid}</div>${act}</div>`;
var runMid = (left, tot, passed, price = "") =>
  `<div class="wqbar bar act"><i style="width:${Math.max(0, Math.min(100, (passed / tot) * 100))}%"></i></div><div class="wqfoot"><span class="wqp">${price}</span><span class="tm">${hms(left)}</span></div>`;
var doneMid = `<span class="orange wqdone">${esc(S2("complete"))}</span>`;
var actBtn = (cls, act, i, ico, label) =>
  `<button class="wqa ${cls}" data-act="${act}" data-i="${i}" aria-label="${label}">${ico}</button>`;
var HQ_DLG = {
  tavern() {
    let g = ctx.game,
      ty = g.tavern,
      iv = tavernIntervalSec(g),
      nv = Math.min(ty.nextVisit, iv),
      guests = ty.guests
        .map(
          (
            a,
            i,
          ) => `<div class="hrow guest" data-open="hero" data-id="guest" data-guest="${i}"><span class="hpt">${sprite(a.def.image, a.def.name)}<i>${a.level}</i></span>
      <span class="hmid"><b>${esc(a.def.name)}${i < ty.fresh ? ` <span class="isnew">${esc(S2("is_new"))}</span>` : ""}</b><span class="hn">${esc(a.nick)}</span>${a.traitCommon || a.traitRare ? `<em>${esc(heroTraits(a).join(", "))}</em>` : ""}</span>
      <button class="rec" data-act="hire" data-i="${i}">${esc(S2("recruit"))}</button></div>`,
        )
        .join("");
    return {
      title: S2("headquarters_tavern_name"),
      help: S2("headquarters_tavern_help"),
      body: `<p>${esc(S2("headquarters_tavern_description_help"))}</p>
      <p>${esc(S2("headquarters_tavern_description_long_1", ty.guests.length, cap.tavern(g)))}</p><p>${esc(S2("headquarters_tavern_description_long_2", hms(iv)))}</p>
      <div class="row nx"><span>Next visitor in <span class="tm">${hms(nv)}</span></span><div class="bar act" style="flex:1"><i style="width:${Math.max(0, Math.min(100, (1 - nv / iv) * 100))}%"></i></div><button class="tlock${ty.locked ? " on" : ""}" data-act="tavernLock" aria-label="Lock the Tavern list" aria-pressed="${!!ty.locked}">${ICO_LOCK(ty.locked)}</button></div>
      ${upgBox(["tavernCapacity", "tavernTime"])}
      <div class="glist">${guests || `<span class="dim">${esc(S2("headquarters_tavern_empty_list"))}</span>`}</div>`,
    };
  },
  market() {
    let g = ctx.game,
      done = g.sold
        .map((q, i) =>
          queueRow(
            D.items[q.item],
            q.n,
            `<div class="wqfoot"><span class="wqp">${coins(sellPrice(D.items[q.item]) * q.n)}</span></div>`,
            actBtn("ok", "collectOneSale", i, ICO_OK, "Collect"),
          ),
        )
        .join(""),
      rows = g.market
        .map((q, i) => {
          let it = D.items[q.item],
            tot = secondsToSell(it, q.n, g);
          return queueRow(
            it,
            q.n,
            runMid(tot - q.passed, tot, q.passed, coins(sellPrice(it) * q.n)),
            actBtn("no", "cancelSale", i, ICO_NO, "Cancel"),
          );
        })
        .join("");
    return {
      title: S2("headquarters_market_name"),
      body: `<p>${esc(S2("headquarters_market_help"))}</p>
      <p>${esc(S2("headquarters_market_description_long_1", cap.market(g)))}</p><p>${esc(S2("headquarters_market_description_long_2", spdMod(g.levels.marketTime + (g.upgrades?.marketTime ?? 0))))}</p>
      ${upgBox(["marketListings", "marketTime"])}
      ${done || rows ? `<div class="glist">${done}${rows}</div>` : `<p class="empty">${esc(noDash(S2("headquarters_market_no_items")))}</p>`}`,
    };
  },
  workshop() {
    let g = ctx.game,
      done = g.crafted
        .map((q, i) => queueRow(D.items[q.item], q.n, doneMid, actBtn("ok", "collectOneCraft", i, ICO_OK, "Collect")))
        .join(""),
      rows = g.workshop
        .map((q, i) => {
          let it = D.items[q.item],
            tot = secondsToCraft(it, q.n, g);
          return queueRow(
            it,
            q.n,
            runMid(tot - q.passed, tot, q.passed),
            actBtn("no", "cancelCraft", i, ICO_NO, "Cancel"),
          );
        })
        .join("");
    return {
      title: S2("headquarters_workshop_name"),
      foot: `<button class="tx lft" data-open="recipes">${esc(S2("headquarters_workshop_recipes_title"))}</button>`,
      body: `<p>${esc(S2("headquarters_workshop_help"))}</p><p>${esc(S2("headquarters_workshop_description_long_1", cap.workshop(g)))}</p>
      <p>${esc(S2("headquarters_workshop_description_long_2", spdMod(g.levels.workshopTime + (g.upgrades?.workshopTime ?? 0))))}</p>${upgBox(["workshopQueue", "workshopTime"])}
      ${done || rows ? `<div class="glist">${done}${rows}</div>` : `<p class="empty">${esc(noDash(S2("headquarters_workshop_no_items")))}</p>`}`,
    };
  },
  recipes() {
    let g = ctx.game,
      vis = ui.rcVis ?? "all",
      ord = ui.rcOrd ?? "type",
      only = ui.rcOnly ?? true,
      TY = {
        weapons: ["weapon"],
        armors: ["armor", "helmet", "gloves", "boots"],
        accessories: ["accessory"],
        materials: ["material"],
      },
      rs = Object.values(D.recipes).filter(
        (r) =>
          g.recipeKnown(r) && (vis === "all" || TY[vis].includes(D.items[r.result].type)) && (!only || g.maxCraftable(r) > 0),
      );
    rs.sort((x, y) =>
      ord === "alphabetical"
        ? D.items[x.result].name.localeCompare(D.items[y.result].name)
        : ord === "type"
          ? (D.items[x.result].type > D.items[y.result].type ? 1 : -1) ||
            D.items[y.result].price - D.items[x.result].price
          : g.maxCraftable(y) - g.maxCraftable(x) || D.items[y.result].price - D.items[x.result].price,
    );
    let tile = (id, n) => `<span class="itile sm">${sprite(D.items[id]?.image, D.items[id]?.name)}<i>${n}</i></span>`,
      recipes = rs
        .map((r) => {
          let it = D.items[r.result];
          return `<button class="rcp" data-open="recipe" data-id="${r.result}"><b>${esc(it.name)}</b><span class="rcp-t">${r.ingredients.map((x) => tile(x.item, x.n)).join('<span class="pl">+</span>')}<span class="ar"></span>${tile(r.result, 1)}</span></button>`;
        })
        .join(""),
      VIS = [
        ["all", "headquarters_workshop_recipes_visibility_all"],
        ["materials", "headquarters_workshop_recipes_visibility_materials"],
        ["weapons", "headquarters_workshop_recipes_visibility_weapons"],
        ["armors", "headquarters_workshop_recipes_visibility_armors"],
        ["accessories", "headquarters_workshop_recipes_visibility_accessories"],
      ],
      ORD = [
        ["type", "headquarters_workshop_recipes_order_type"],
        ["amount", "headquarters_workshop_recipes_order_amount"],
        ["alphabetical", "headquarters_workshop_recipes_order_alphabetical"],
      ],
      open = ui.rcOpen ?? false,
      lab1 = (cur, list) =>
        `<label class="rad"><i class="on"></i>${esc(S2(list.find(([v]) => v === cur)?.[1] ?? list[0][1]))}</label>`,
      radios = (name, cur, list) =>
        list
          .map(
            ([v, k]) =>
              `<label class="rad"><input type="radio" name="${name}" data-act="${name}" value="${v}" ${v === cur ? "checked" : ""}><i></i>${esc(S2(k))}</label>`,
          )
          .join("");
    return {
      title: S2("headquarters_workshop_recipes_title"),
      foot: '<button class="tx lft" data-open="workshop">BACK</button>',
      body: `<div class="fgrid"><div><b class="fl">Show:</b>${open ? radios("rcVis", vis, VIS) : lab1(vis, VIS)}</div>
        <div><b class="fl">Order by:</b>${open ? radios("rcOrd", ord, ORD) : lab1(ord, ORD)}${open ? `<label class="chk"><input type="checkbox" data-act="rcOnly" ${only ? "checked" : ""}><i></i><span>${esc(S2("headquarters_workshop_recipes_hide_insufficient_ingredients"))}</span></label>` : ""}</div></div>
      <button class="fbar" data-act="rcToggle"><svg class="chev ${open ? "up" : ""}" viewBox="0 0 24 16"><path d="M3 4l9 8 9-8M3 9l9 8 9-8" fill="none" stroke="var(--k9)" stroke-width="2.4"/></svg></button>
      <div class="glist rlist">${recipes || `<span class="dim">${esc(S2("headquarters_workshop_recipes_no_recipes"))}</span>`}</div>`,
    };
  },
  storage() {
    let g = ctx.game,
      vis = ui.stVis ?? "all",
      ord = ui.stOrd ?? "type",
      TY = {
        weapons: ["weapon"],
        armors: ["armor", "helmet", "gloves", "boots"],
        accessories: ["accessory"],
        consumables: ["food", "potion", "color", "consumable", "egg", "upgrade"],
        materials: ["material"],
      },
      P = (id) => D.items[id].price,
      ids = Object.keys(g.items)
        .filter((id) => vis === "all" || TY[vis].includes(D.items[id].type))
        .sort((x, y) =>
          ord === "alphabetical"
            ? D.items[x].name.localeCompare(D.items[y].name)
            : ord === "price_total"
              ? P(y) * g.items[y] - P(x) * g.items[x]
              : ord === "price_unit"
                ? P(y) - P(x)
                : ord === "quantity"
                  ? g.items[y] - g.items[x]
                  : (D.items[x].type > D.items[y].type ? 1 : -1) || P(y) - P(x),
        ),
      VIS = [
        ["all", "headquarters_storage_visibility_all"],
        ["weapons", "headquarters_storage_visibility_weapons"],
        ["armors", "headquarters_storage_visibility_armors"],
        ["accessories", "headquarters_storage_visibility_accessories"],
        ["consumables", "headquarters_storage_visibility_consumables"],
        ["materials", "headquarters_storage_visibility_materials"],
      ],
      ORD = [
        ["type", "headquarters_storage_order_type"],
        ["alphabetical", "headquarters_storage_order_alphabetical"],
        ["price_total", "headquarters_storage_order_price_total"],
        ["price_unit", "headquarters_storage_order_price_unit"],
        ["quantity", "headquarters_storage_order_quantity"],
      ],
      radios = (name, cur, list) =>
        list
          .map(
            ([v, k]) =>
              `<label class="rad"><input type="radio" name="${name}" data-act="${name}" value="${v}" ${v === cur ? "checked" : ""}><i></i>${esc(S2(k))}</label>`,
          )
          .join(""),
      lab = (cur, list) => esc(S2(list.find(([v]) => v === cur)[1])),
      sel = ui.stSel,
      free = marketFree(g),
      tiles = ids
        .map((id) => {
          let it = D.items[id];
          if (sel) {
            let on = sel.has(id);
            return `<button class="itile pick ${on ? "on" : ""}" data-act="stPick" data-id="${id}" aria-pressed="${on}" ${it.notSellable ? "disabled" : ""}>${sprite(it.image, it.name)}<i>${g.items[id]}</i></button>`;
          }
          return `<button class="itile" data-open="item" data-id="${id}">${sprite(it.image, it.name)}<i>${g.items[id]}</i></button>`;
        })
        .join("");
    for (let id of sel ?? []) {
      if (!g.items[id]) {
        sel.delete(id);
      }
    }
    return {
      title: S2("headquarters_storage_name"),
      foot: sel
        ? `<button class="tx lft" data-act="stSelect">CANCEL</button><button class="tx orange" data-act="stSell" ${sel.size ? "" : "disabled"}>SELL ${sel.size || ""}</button>`
        : '<button class="tx lft" data-act="stSelect">SELECT</button>',
      body: `<div class="fgrid"><div><b class="fl">${esc(S2("headquarters_storage_description_visibility"))}</b>${(ui.stOpen ?? false) ? radios("stVis", vis, VIS) : `<label class="rad"><i class="on"></i>${lab(vis, VIS)}</label>`}</div>
      <div><b class="fl">${esc(S2("headquarters_storage_description_order_by"))}</b>${(ui.stOpen ?? false) ? radios("stOrd", ord, ORD) : `<label class="rad"><i class="on"></i>${lab(ord, ORD)}</label>`}</div></div>
      <button class="fbar" data-act="stToggle"><svg class="chev ${(ui.stOpen ?? false) ? "up" : ""}" viewBox="0 0 24 16"><path d="M3 4l9 8 9-8M3 9l9 8 9-8" fill="none" stroke="var(--k9)" stroke-width="2.4"/></svg></button>
      ${upgBox(["storage"])}<p>${esc(S2("headquarters_storage_description_long", g.distinct(), cap.storage(g)))}</p>${sel ? `<p class="orange">${sel.size >= free ? "No more free Market listings" : "Tap the items to sell"}: ${sel.size} of ${free}</p>` : `<p><i>${esc(S2("headquarters_storage_description_1"))}</i></p>`}
      <div class="glist"><div class="igrid">${tiles || `<span class="dim">${esc(S2("headquarters_storage_no_items"))}</span>`}</div></div>`,
    };
  },
  quarters() {
    let g = ctx.game;
    return {
      title: S2("headquarters_quarters_name"),
      body: `<p>${esc(S2("headquarters_quarters_description_help"))}</p><p>${esc(S2("headquarters_quarters_description_long", g.advs.length, cap.quarters(g)))}</p>${upgBox(["quarters"])}`,
    };
  },
  shelter() {
    let g = ctx.game,
      tiles = g.pets
        .map(
          (p) =>
            `<button class="itile" data-open="pet" data-id="${p.id}">${sprite(D.pets[p.cls].image, "")}<i>${p.level}</i>${p.favourite ? '<b class="star"></b>' : ""}</button>`,
        )
        .join("");
    return {
      title: S2("headquarters_shelter_name"),
      help: S2("headquarters_shelter_help"),
      body: `<p>${esc(S2("headquarters_shelter_description"))}</p>
      <p>${esc(S2("headquarters_shelter_description_long", g.pets.length, cap.shelter(g)))}</p>${upgBox(["shelter"], g.levels.shelterAutofeed ? "" : `<button class="ubtn" data-act="autofeed" ${g.money < AUTOFEED_PRICE ? "disabled" : ""}><b>${esc(S2("headquarters_shelter_upgrade_autofeed"))}</b><span>${coins(AUTOFEED_PRICE)}</span></button>`, true)}
      <div class="glist shl">${tiles ? `<div class="igrid">${tiles}</div>` : `<span class="shl-empty">${esc(noDash(S2("headquarters_shelter_empty_list")))}</span>`}</div>
      <p class="dim" style="margin-top:8px">Eggs hatch from the item "Egg" in Storage (tap the egg, then HATCH).</p>`,
    };
  },
  merchant() {
    let g = ctx.game,
      n = new Date(),
      mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n,
      wk = new Date(n.getFullYear(), n.getMonth(), n.getDate() + (7 - n.getDay())) - n,
      d = (ms) => Math.trunc(ms / 864e5),
      h = (ms) => Math.trunc((ms % 864e5) / 36e5),
      m = (ms) => Math.trunc((ms % 36e5) / 6e4),
      grid = (kind) =>
        g.merchant[kind].length
          ? `<div class="igrid o-mgrid">${g.merchant[kind].map((o, i) => `<button class="itile" data-open="offer" data-kind="${kind}" data-id="${i}">${sprite(D.items[o.item].image, D.items[o.item].name)}${o.n > 1 ? `<i>${o.n}</i>` : ""}</button>`).join("")}</div>`
          : `<p class="o-empty o-mempty">${esc(S2("merchant_dialog_empty_stock"))}</p>`;
    return {
      title: S2("merchant_dialog_title"),
      body: `<p class="o-mhelp"><i>${esc(S2("merchant_dialog_help"))}</i></p>
      <div class="o-mhead"><b>${esc(S2("merchant_dialog_regular_items_header"))}</b><b>${esc(S2("time_hours_minutes", d(mid) * 24 + h(mid), m(mid)))}</b></div>${grid("regular")}
      <div class="o-mhead o-mspec"><b>${esc(S2("merchant_dialog_special_items_header"))}</b><b>${esc(S2("time_days_hours_minutes", d(wk), h(wk), m(wk)))}</b></div>${grid("special")}`,
    };
  },
  quests() {
    return viewQuests();
  },
};
