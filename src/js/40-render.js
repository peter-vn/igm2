var SYS_DLG = {
  ...ISLAND_DLG,
  ...MENU_DLG,
  ...HELP_DLG,
  ...BESTIARY_DLG,
  ...EXPEDITION_DLG,
  ...TRADE_DLG,
};
var DLG = {
  ...HQ_DLG,
  ...ITEM_DLG,
  ...HERO_DLG,
  ...SYS_DLG,
};
var PANE_DLG = ["workshop", "market", "tavern", "storage", "quarters", "shelter", "quests", "merchant"];
var paneDlg = (k) => {
  let d = DLG[k]();
  return `<h1 class="dt">${esc(d.title)}</h1>${d.body}${d.foot ? `<div class="dlg-foot">${d.foot}</div>` : ""}`;
};
function renderModal() {
  let m = $("#modal");
  if (!ui.dlg || !DLG[ui.dlg]) {
    m.hidden = true;
    if (m.innerHTML) {
      m.innerHTML = "";
    }
    ui.lastModal = "";
    ui.dkey = null;
    document.body.classList.remove("mo");
    return;
  }
  let key = ui.dlg + "|" + ui.oid + "|" + (ui.hpage ?? 0) + "|" + (ui.hpick ?? ""),
    same = ui.dkey === key,
    prevDlg = ui.dkey?.split("|")[0],
    d0 = ui.dlg,
    d = DLG[ui.dlg]();
  if (ui.dlg && ui.dlg !== d0) {
    return renderModal();
  }
  if (!ui.dlg) {
    m.hidden = true;
    m.innerHTML = "";
    ui.lastModal = "";
    document.body.classList.remove("mo");
    return;
  }
  m.hidden = false;
  document.body.classList.add("mo");
  let bodyHtml = `${d.drawer ? "" : `<h1 class="dt">${esc(d.title)}</h1>`}${d.body}`,
    footHtml = `${d.foot ?? ""}${d.help ? `<button class="tx" data-act="help" data-ttl="${esc(d.title)}" data-help="${esc(d.help)}">HELP</button>` : ""}<button class="tx" data-close="1">CLOSE</button>`,
    html = `<div class="dlg ${d.drawer ? "drawerdlg" : ""} d-${ui.dlg}"><div class="dlg-body">${bodyHtml}</div>
    <div class="dlg-foot">${footHtml}</div></div>`;
  if (html !== ui.lastModal) {
    let bodyEl = m.querySelector(".dlg-body"),
      footEl = m.querySelector(".dlg-foot");
    if (prevDlg === ui.dlg && ui.dlg === "area" && bodyEl && footEl && m.querySelector(".dlg")) {
      let st = bodyEl.scrollTop;
      bodyEl.innerHTML = bodyHtml;
      bodyEl.scrollTop = st;
      if (footEl.dataset.h !== footHtml) {
        footEl.innerHTML = footHtml;
        footEl.dataset.h = footHtml;
      }
    } else if (prevDlg === ui.dlg && ui.dlg !== "area" && m.firstChild) {
      morph(m, html);
    } else {
      m.innerHTML = html;
      let f = m.querySelector(".dlg-foot");
      if (f) {
        f.dataset.h = footHtml;
      }
    }
    ui.lastModal = html;
    if (!same) {
      $(".dlg-body", m).scrollTop = 0;
    }
  }
  ui.dkey = key;
}
var VIEWS = {
  hq: viewHQ,
  heroes: viewHeroes,
  dungeons: () => viewDungeons(false),
  raids: () => viewDungeons(true),
  island: viewIsland,
};
var TITLES = {
  hq: "Harbor",
  heroes: "Adventurers",
  dungeons: "Dungeons",
  raids: "Raids",
  island: "Island",
  workshop: "Workshop",
  market: "Market",
  tavern: "Tavern",
  storage: "Storage",
  quarters: "Quarters",
  shelter: "Shelter",
  quests: "Quests",
  merchant: "Merchant",
};
for (let k of PANE_DLG) {
  VIEWS[k] = () => paneDlg(k);
}
var PANE_DEF = ["hq", "heroes", "dungeons"];
var wideMq = matchMedia("(min-width: 1000px)");
function paneKeys() {
  return Array.isArray(set.panes) && set.panes.length === 3 && set.panes.every((k) => VIEWS[k]) ? set.panes : PANE_DEF;
}
function setPane(i, key) {
  let p = [...paneKeys()];
  if (VIEWS[key]) {
    p[i] = key;
    set.panes = p;
    saveSet();
    ui.paneHtml = null;
  }
}
function renderPanes() {
  let box = $("#panes"),
    keys = paneKeys();
  if (!box.firstChild) {
    box.innerHTML = [0, 1, 2]
      .map(
        (i) =>
          `<section class="pane"><header class="pane-h"><select class="pane-sel" data-pane="${i}">${Object.keys(TITLES)
            .map((k) => `<option value="${k}">${TITLES[k]}</option>`)
            .join("")}</select></header><div class="pane-b" data-pb="${i}"></div></section>`,
      )
      .join("");
  }
  ui.paneHtml = ui.paneHtml ?? [];
  let covered = !!ui.dlg && ui.paneHtml.length === 3;
  keys.forEach((k, i) => {
    if (covered && ui.paneHtml[i] != null && k !== ui.dlg) {
      return;
    }
    let sel = $(`.pane-sel[data-pane="${i}"]`, box);
    if (sel.value !== k) {
      sel.value = k;
    }
    let html = VIEWS[k]();
    if (html !== ui.paneHtml[i]) {
      morph($(`.pane-b[data-pb="${i}"]`, box), html);
      ui.paneHtml[i] = html;
    }
  });
  if (PANE_DLG.includes(ui.dlg) && keys.includes(ui.dlg)) {
    ui.dlg = null;
    ui.back = null;
  }
}
function render() {
  let inTav = ui.dlg === "tavern" || (ui.dlg === "hero" && ui.oid === "guest");
  if (ui.inTavern && !inTav && ctx.game) {
    ctx.game.tavern.fresh = 0;
  }
  ui.inTavern = inTav;
  if (!ui.dlg) {
    ui.stack = [];
  }
  let wide = wideMq.matches;
  document.body.classList.toggle("desk", wide);
  $("#panes").hidden = !wide;
  $("#view").hidden = wide;
  if (wide) (renderPanes(), ($("#ttl").textContent = "The Blank Map"));
  else {
    let vh = !!ui.dlg && ui.lastView != null ? ui.lastView : VIEWS[ctx.tab]();
    if (vh !== ui.lastView) {
      let sc = $("#scroll"),
        y = sc.scrollTop;
      (morph($("#view"), vh), (ui.lastView = vh), sc.scrollTop !== y && (sc.scrollTop = y));
    }
    $("#ttl").textContent = TITLES[ctx.tab];
  }
  if (!(["area", "teampick", "petpick"].includes(ui.dlg) || (ui.dlg === "hero" && ui.back?.dlg === "area"))) {
    ui.sel = {};
    ui.pet = {};
  }
  let cur = ui.dlg === "area" ? ui.oid : null;
  if (cur !== ui.logArea) {
    for (let k of [ui.logArea, cur]) {
      if (k && ctx.game.areas[k]) {
        ctx.game.areas[k].logs.length = 0;
      }
    }
    ui.logArea = cur;
  }
  let tu = $("#tutorial"),
    ts = ctx.game.tutorial;
  if (tu && ((tu.hidden = ts >= 7), !tu.hidden)) {
    let key = "tutorial_" + (ts <= 1 ? 2 : ts + 1),
      h = `<b>${S2("tutorial_title")}</b> <span class="tn">${S2("tutorial_step", ts)}</span><p>${S2(key)}</p>`;
    if (tu.innerHTML !== h) {
      tu.innerHTML = h;
    }
  }
  let km = $("#kingmsg");
  if (km) {
    km.hidden = !ctx.game.msgs.toShow.length;
  }
  renderModal();
  if (ui.dlg && ui.stack?.length) {
    let plain2 = [
        "storage",
        "merchant",
        "workshop",
        "market",
        "tavern",
        "shelter",
        "bestiary",
        "quarters",
        "quests",
        "achievements",
        "settings",
        "help",
        "recall",
        "drawer",
      ],
      k = ui.stack
        .map((x) => x.dlg === ui.dlg && (plain2.includes(x.dlg) || String(x.oid ?? "") === String(ui.oid ?? "")))
        .lastIndexOf(!0);
    k >= 0 && (ui.stack.length = k);
  }
  $("#money").innerHTML = coins(ctx.game.money, true);
  $("#gems").textContent = fmt(ctx.game.gems);
  $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === ctx.tab));
  $$(".speed button").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === ctx.game.speed));
  if (ui.dlg === "area") {
    let l = $(`#log-${ui.oid}`);
    l && (l.scrollTop = 0);
  }
}
wideMq.addEventListener("change", () => {
  ui.lastView = null;
  ui.paneHtml = null;
  let b = $("#panes");
  if (b) {
    b.innerHTML = "";
  }
  if (ctx.game) {
    render();
  }
});
