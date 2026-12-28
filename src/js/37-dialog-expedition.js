var EXPEDITION_DLG = {
  area() {
    let g = ctx.game,
      a = g.areas[ui.oid];
    if (!a) {
      ui.dlg = null;
      return {
        title: "",
        body: "",
      };
    }
    let name = a.def.name;
    if (a.exploringIds.length) {
      return {
        title: name,
        foot: `<button class="tx" data-act="recall" data-id="${a.id}">RETREAT</button>`,
        body: `<div id="area-${a.id}"><div class="live">${areaLive(a)}</div></div>`,
      };
    }
    let max = a.def.adventurersNumber ?? 4,
      raid2 = a.def.kind === "raid",
      sel = ui.sel[a.id] ?? (ui.sel[a.id] = new Set());
    for (let id of [...sel]) {
      if (!g.advs.some((x) => x.id === id) || g.busyIds().has(id)) {
        sel.delete(id);
      }
    }
    let pet = g.pets.find((p) => p.id === ui.pet?.[a.id] && !g.petBusy(p.id)),
      ids = [...sel],
      slots = Array.from(
        {
          length: max,
        },
        (_, k) => {
          let m = g.advs.find((x) => x.id === ids[k]);
          return m
            ? heroRow(m, `data-act="slotDel" data-area="${a.id}" data-id="${m.id}"`, true).replace(
                `</span><span class="hgear">`,
                () => {
                  let back = rowOf(m) === "back";
                  return `<span class="rowb ${back ? "r-1" : "r0"}" role="button" data-act="rowSet" data-id="${m.id}" data-row="${back ? "front" : "back"}" aria-label="${back ? "Back" : "Front"} row, tap to switch">${back ? "BACK" : "FRONT"}</span></span><span class="hgear">`;
                },
              )
            : `<button class="slotadd" data-open="teampick" data-id="${a.id}" aria-label="Add adventurer"><span class="plus"></span></button>`;
        },
      ).join(""),
      petBtn = `<div class="petslot"><button class="slotadd sq" data-open="petpick" data-id="${a.id}" aria-label="Pet">${pet ? sprite(D.pets[pet.cls].image, "") : '<span class="plus"></span>'}</button></div>`;
    return {
      title: "TEAM COMPOSITION",
      foot: `<button class="tx" data-act="teamClear" data-id="${a.id}">CLEAR</button><button class="tx orange rgt" data-act="send" data-id="${a.id}" ${ids.length && (!raid2 || a.tries) && !a.epicCleared ? "" : "disabled"}>SEND!</button>`,
      body: `<div class="team">${slots}</div>${petBtn}
        <div class="row tbtn"><button class="wide" data-act="teamLoad" data-id="${a.id}">LOAD TEAM</button><button class="wide" data-act="teamSave" data-id="${a.id}">SAVE TEAM</button></div>
        ${raid2 ? `<p class="dim rnote">${a.epicCleared ? `Epic Raid cleared. It opens again in ${epicLeft(a)}.` : `One free attempt per day (refreshes at midnight).${a.tries ? "" : " No attempt left today."}`}</p>` : ""}`,
    };
  },
  loot() {
    let L = ui.loot;
    if (!L) {
      ui.dlg = null;
      return {
        title: "",
        body: "",
      };
    }
    let name = D.areas[L.area]?.name ?? L.area,
      tiles = L.items
        .map((x) => {
          let it = D.items[x.id];
          return `<button class="itile" data-open="recipe" data-id="${x.id}" title="${esc(it?.name ?? x.id)}">${sprite(it?.image, it?.name ?? x.id)}<i>${x.n}</i></button>`;
        })
        .join("");
    return {
      title: `${S2("loot_title").replace(/:$/, "")} - ${name}`,
      foot: `<button class="tx lft orange" data-open="report">${S2("report")}</button>`,
      body: `<div class="itiles loot">${tiles || '<p class="emp dim">Nothing was found.</p>'}</div>`,
    };
  },
  report() {
    let L = ui.loot;
    if (!L) {
      ui.dlg = null;
      return {
        title: "",
        body: "",
      };
    }
    let r = L.report,
      hrs = r.seconds / 3600,
      row = (k, v) => `<div class="rrow">${esc(S2(k))} <b class="orange">${v}</b></div>`,
      slain = Object.entries(r.slain ?? {})
        .sort((x, y) => y[1] - x[1])
        .map(([cls, n]) => {
          let e = D.enemies[cls];
          return `<div class="itile" title="${esc(e?.name ?? cls)}">${sprite(e?.image, e?.name ?? cls)}<i>${n}</i></div>`;
        })
        .join("");
    return {
      title: S2("report_area", D.areas[L.area]?.name ?? L.area),
      foot: "",
      body: `<p class="rdesc">${esc(S2("report_description"))}</p>${row("report_duration", clock(r.seconds))}${row("report_areas_cleared", r.rooms)}${row("report_team_wiped", r.wipes)}
        ${row("report_exp_earned", Math.trunc(r.exp))}${row("report_exp_lost", Math.trunc(r.expLost))}${row("report_exp_per_hour", hrs > 0 ? (r.exp / hrs).toFixed(2) : "0.00")}
        <div class="rrow">${esc(S2("report_enemies_slain"))}</div><div class="itiles slain">${slain}</div>`,
    };
  },
};
