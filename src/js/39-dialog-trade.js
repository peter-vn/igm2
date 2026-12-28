var TRADE_DLG = {
  qsell() {
    let g = ctx.game,
      id = ui.oid,
      it = D.items[id],
      n = g.items[id] ?? 0;
    if (!it || !n) {
      ui.back = null;
      ui.dlg = "storage";
      return {
        title: "",
        body: "",
      };
    }
    let q = Math.max(1, Math.min(n, ui.sellQty[id] ?? (set.sellAmt === "MAX" ? n : 1)));
    return g.marketFull()
      ? {
          title: S2("sell_dialog_title", it.name),
          foot: `<button class="tx orange rgt" disabled>${S2("sell")}</button>`,
          body: `<div class="qs"><div class="qrow"><div class="itile sm">${sprite(it.image, it.name)}<i>${n}</i></div></div><p class="dim" style="text-align:center;font-weight:700">${esc(S2("sell_no_listings").replace(/^- /, ""))}</p></div>`,
        }
      : {
          title: S2("sell_dialog_title", it.name),
          foot: `<button class="tx orange rgt" data-act="qsell" data-id="${id}" ${it.notSellable ? "disabled" : ""}>${S2("sell")}</button>`,
          body: `<div class="qs"><div class="qrow"><div class="itile sm">${sprite(it.image, it.name)}<i id="qs-n">${n}</i></div><span class="qarrow"></span><div class="qbox" id="qs-price">${coins(sellPrice(it) * q)}</div></div>
        <div class="qbox qtime" id="qs-time">${mmss(secondsToSell(it, q, g))}</div>
        <div class="qrow"><button class="qb" data-act="qsd" data-d="-1" data-id="${id}" aria-label="Less">${vec("sign_minus")}</button><div class="qbox qnum" id="qs-q">${q}</div><button class="qb" data-act="qsd" data-d="1" data-id="${id}" aria-label="More">${vec("sign_plus")}</button></div>
        <input class="qrange" type="range" min="1" max="${n}" value="${q}" data-act="qsr" data-id="${id}" ${n < 2 ? "disabled" : ""}></div>`,
        };
  },
  qcraft() {
    let g = ctx.game,
      id = ui.oid,
      r = D.recipes[id],
      it = D.items[id];
    if (!r || !it) {
      ui.back = null;
      ui.dlg = "workshop";
      return {
        title: "",
        body: "",
      };
    }
    let mx = Math.max(1, g.maxCraftable(r)),
      q = Math.max(1, Math.min(mx, ui.craftQty?.[id] ?? 1)),
      full = g.workshopFull(),
      tile = (d, label, cid) => `<div class="itile sm">${sprite(d?.image, d?.name)}<i id="${cid}">${label}</i></div>`;
    return full
      ? {
          title: `Craft: ${it.name}`,
          foot: '<button class="tx orange rgt" disabled>CRAFT</button>',
          body: `<div class="qs"><div class="qrow">${tile(it, "", "qc-res")}</div><p class="dim" style="text-align:center;font-weight:700">${esc(S2("crafting_no_slots").replace(/^- /, ""))}</p></div>`,
        }
      : {
          title: `Craft: ${it.name}`,
          foot: `<button class="tx orange rgt" data-act="qcraft" data-id="${id}" ${g.maxCraftable(r) < 1 || full ? "disabled" : ""}>CRAFT</button>`,
          body: `<div class="qs"><div class="qrow">${r.ingredients.map((x, k) => (k ? '<span class="pl">+</span>' : "") + tile(D.items[x.item], x.n * q, "qc-i" + k)).join("")}<span class="qarrow"></span>${tile(it, q, "qc-res")}</div>
        <div class="qbox qtime" id="qc-time">${mmss(secondsToCraft(it, q, g))}</div>
        <div class="qrow"><button class="qb" data-act="qcd" data-d="-1" data-id="${id}" aria-label="Less">${vec("sign_minus")}</button><div class="qbox qnum" id="qc-q">${q}</div><button class="qb" data-act="qcd" data-d="1" data-id="${id}" aria-label="More">${vec("sign_plus")}</button></div>
        <input class="qrange" type="range" min="1" max="${mx}" value="${q}" data-act="qcr" data-id="${id}" ${mx < 2 ? "disabled" : ""}></div>`,
        };
  },
};
