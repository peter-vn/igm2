function qsFill(id) {
  let g = ctx.game,
    it = D.items[id],
    n = g.items[id] ?? 1,
    q = Math.max(1, Math.min(n, ui.sellQty[id] ?? n)),
    set_ = (sel, html) => {
      let e = $(sel);
      if (e) {
        e.innerHTML = html;
      }
    };
  set_("#qs-q", q);
  set_("#qs-price", coins(sellPrice(it) * q));
  set_("#qs-time", mmss(secondsToSell(it, q, g)));
  let r = $(".qrange");
  if (r) {
    r.value = q;
  }
}
function qcFill(id) {
  let g = ctx.game,
    r = D.recipes[id],
    it = D.items[id],
    mx = Math.max(1, g.maxCraftable(r)),
    q = Math.max(1, Math.min(mx, ui.craftQty?.[id] ?? 1)),
    set_ = (sel, html) => {
      let e = $(sel);
      if (e) {
        e.innerHTML = html;
      }
    };
  set_("#qc-q", q);
  set_("#qc-time", mmss(secondsToCraft(it, q, g)));
  set_("#qc-res", q);
  r.ingredients.forEach((x, k) => set_("#qc-i" + k, x.n * q));
  let rg = $(".qrange");
  if (rg) {
    rg.value = q;
  }
}
var lp = null;
var lpStop = () => {
  clearTimeout(lp?.t);
  lp = null;
};
var closeDown = false;
var closeRect = null;
document.addEventListener("pointerdown", (e) => {
  ui.swallow = false;
  ui.pressing = true;
  let cb = e.target.closest?.("[data-close]");
  closeDown = !!cb;
  closeRect = cb ? cb.getBoundingClientRect() : null;
  let m = e.target.closest(".itile[data-open=offer]");
  if (m && ui.dlg === "merchant") {
    let o = ctx.game.merchant[m.dataset.kind]?.[Number(m.dataset.id)];
    if (o) {
      lp = {
        x: e.clientX,
        y: e.clientY,
        t: setTimeout(() => {
          ui.lpDone = true;
          setTimeout(() => {
            ui.lpDone = false;
          }, 800);
          ui.stack.push({
            dlg: "merchant",
          });
          ui.dlg = "recipe";
          ui.oid = o.item;
          lp = null;
          render();
        }, 450),
      };
    }
    return;
  }
  let t = e.target.closest(".itile[data-open=item]");
  if (!(!t || ui.dlg !== "storage")) {
    lp = {
      x: e.clientX,
      y: e.clientY,
      t: setTimeout(() => {
        ui.lpDone = true;
        setTimeout(() => {
          ui.lpDone = false;
        }, 800);
        ui.back = {
          dlg: "storage",
        };
        ui.dlg = "qsell";
        ui.oid = t.dataset.id;
        lp = null;
        render();
      }, 450),
    };
  }
});
document.addEventListener("pointermove", (e) => {
  if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) {
    lpStop();
  }
});
for (let ev of ["pointerup", "pointercancel"]) {
  document.addEventListener(ev, (e) => {
    lpStop();
    setTimeout(() => {
      ui.pressing = false;
    }, 0);
    if (
      ev === "pointerup" &&
      closeDown &&
      ctx.game &&
      (document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-close]") ||
        (closeRect &&
          e.clientX >= closeRect.left - 14 &&
          e.clientX <= closeRect.right + 14 &&
          e.clientY >= closeRect.top - 14 &&
          e.clientY <= closeRect.bottom + 14))
    ) {
      ui.swallow = true;
      if (ui.dlg === "hero" && ui.hpick) {
        ui.hpick = null;
      } else {
        closeDlg();
      }
      render();
    }
    closeDown = false;
  });
}
document.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".itile[data-open=item], .itile[data-open=offer]")) {
    e.preventDefault();
  }
});
var marketFree = (g) => Math.max(0, cap.market(g) - g.market.length - g.sold.length);
function closeDlg() {
  if (ui.dlg === "storage") {
    ui.stSel = null;
  }
  let bk = ui.back;
  ui.back = null;
  if (bk) {
    ((ui.dlg = bk.dlg), (ui.oid = bk.oid));
    let st = ui.stack,
      top = st?.[st.length - 1];
    top && top.dlg === bk.dlg && String(top.oid) === String(bk.oid) && st.pop();
    return;
  }
  let prev = (ui.stack ?? []).pop();
  if (prev) {
    ui.dlg = prev.dlg;
    ui.oid = prev.oid;
    ui.okind = prev.okind;
  } else {
    ui.dlg = null;
  }
}
function petGone() {
  let top = ui.stack?.[ui.stack.length - 1];
  if (top?.dlg === "item" && ui.keepItem === top.oid) {
    ui.stack.pop();
    ui.dlg = "item";
    ui.oid = top.oid;
    ui.okind = top.okind;
  } else {
    ui.dlg = "shelter";
    ui.stack = [];
  }
  ui.back = null;
}
var ACTIONS = {
  ...VIEW_ACTIONS,
  ...HERO_ACTIONS,
  ...BUILDING_ACTIONS,
  ...PET_ACTIONS,
  ...EXPEDITION_ACTIONS,
  ...ACCOUNT_ACTIONS,
};
document.addEventListener("click", (e) => {
  var _a;
  if (ui.lpDone) {
    ui.lpDone = false;
    e.preventDefault();
    return;
  }
  if (ui.swallow) {
    ui.swallow = false;
    return;
  }
  if (e.target.id === "modal" && ctx.game) {
    closeDlg();
    render();
    return;
  }
  let b = e.target.closest("[data-act],[data-tab],[data-open],[data-close]");
  if (!b || !ctx.game) {
    return;
  }
  if (b.dataset.tab) {
    ctx.tab = b.dataset.tab;
    ui.dlg = null;
    ui.back = null;
    ui.stack = [];
    render();
    return;
  }
  if (b.dataset.open === "area" && !ui.dlg) {
    let ar = ctx.game.areas[b.dataset.id];
    if (ar && ar.def.kind === "raid" && !ar.exploringIds.length && !ar.tries && !ar.epicCleared) {
      let c = raidRefillCost(ar.id);
      gemAsk(S2("gems_replenish_raid_tries_title"), S2("gems_replenish_raid_tries_body", c), c, () => {
        if (res(ctx.game.refillRaid(ar.id))) {
          ui.dlg = "area";
          ui.oid = ar.id;
        }
        render();
      });
      return;
    }
  }
  if (b.dataset.open) {
    (_a = ui).stack ?? (_a.stack = []);
    let to = b.dataset.open,
      same = ui.dlg === to && b.dataset.id != null && String(ui.oid) !== b.dataset.id,
      back = same ? -1 : ui.stack.map((x) => x.dlg).lastIndexOf(to);
    if (same) {
      ui.stack.push({
        dlg: ui.dlg,
        oid: ui.oid,
        okind: ui.okind,
      });
    } else if (back >= 0) {
      ui.stack.length = back;
    } else if (ui.dlg && ui.dlg !== to) {
      ui.stack.push({
        dlg: ui.dlg,
        oid: ui.oid,
        okind: ui.okind,
      });
    }
    if (b.dataset.guest != null) {
      ui.guest = ctx.game.tavern.guests[Number(b.dataset.guest)];
    }
    if (b.dataset.open === "item") {
      ui.keepItem = null;
    }
    if (b.dataset.open === "feedpick") {
      ui.feedAll = true;
    }
    if (["enemy", "minion"].includes(b.dataset.open)) {
      ui.eh = null;
    }
    ui.back =
      ui.dlg === "area" && ["hero", "minion", "enemy", "teampick", "petpick", "pet"].includes(b.dataset.open)
        ? {
            dlg: "area",
            oid: ui.oid,
          }
        : ui.dlg === "hero" && b.dataset.open === "doctrine"
          ? {
              dlg: "hero",
              oid: ui.oid,
            }
          : null;
    ui.rfrom = b.dataset.open === "recipe" && ui.dlg === "item" ? ui.oid : null;
    ui.dlg = b.dataset.open;
    ui.hh = null;
    ui.oid = b.dataset.id;
    ui.okind = b.dataset.kind;
    ui.helpOn = false;
    ui.hpage = 0;
    ui.hpick = null;
    if (ui.dlg === "area") {
      ui.lastEx = ctx.game.areas[ui.oid]?.exploringIds.length > 0;
    }
    render();
    return;
  }
  if (b.dataset.close) {
    if (ui.dlg === "hero" && ui.hpick) {
      ui.hpick = null;
    } else {
      closeDlg();
    }
    render();
    return;
  }
  let act = b.dataset.act,
    id = b.dataset.id,
    g = ctx.game,
    advId = Number(id),
    run = Object.hasOwn(ACTIONS, act) ? ACTIONS[act] : null;
  if (run) {
    run(b, id, g, advId, e, act);
  }
});
document.addEventListener("change", (e) => {
  let t = e.target,
    act = t.dataset?.act;
  if (t.dataset?.pane !== undefined && ctx.game) {
    setPane(Number(t.dataset.pane), t.value);
    t.blur();
    render();
    return;
  }
  if (!(!act || !ctx.game)) {
    if (act === "equip") {
      let v = t.value;
      if (v !== "") {
        res(ctx.game.equip(Number(t.dataset.id), t.dataset.slot, v === "__none" ? null : v));
      }
      render();
    } else if (act === "stVis" || act === "stOrd" || act === "rcVis" || act === "rcOrd") {
      ui[act] = t.value;
      render();
    } else if (act === "rcOnly") {
      ui.rcOnly = t.checked;
      render();
    } else if (act === "ds") {
      ui.ds = t.value;
      ui.sort = null;
      render();
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset?.act === "qcr") {
    ui.craftQty[e.target.dataset.id] = Number(e.target.value);
    qcFill(e.target.dataset.id);
    return;
  }
  if (e.target.dataset?.act === "qsr") {
    ui.sellQty[e.target.dataset.id] = Number(e.target.value);
    qsFill(e.target.dataset.id);
    return;
  }
  if (e.target.dataset?.act === "q") {
    ui.q = e.target.value;
    let pos = e.target.selectionStart;
    render();
    let el = $('input[data-act="q"]');
    el.focus();
    el.setSelectionRange(pos, pos);
  }
});
