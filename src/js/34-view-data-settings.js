var DATASETS = {
  enemies: {
    label: "Enemies",
    rows: () => Object.values(D.enemies),
    cols: [
      ["Name", (x) => x.name],
      ["HP", (x) => x.hp],
      ["ATK", (x) => x.atk],
      ["PDEF", (x) => x.def],
      ["MDEF", (x) => x.mdef],
      ["SPD", (x) => x.spd],
      ["Crit", (x) => `${Math.round(x.crit * 100)}%`, (x) => x.crit],
      ["EXP", (x) => x.exp],
      ["Active", (x) => title((x.active || "").replace("ACTIVE_", ""))],
      ["Drops", (x) => (x.drops || []).map((d) => `${d.item}(${d.weight / 10}%)`).join(", ")],
    ],
  },
  adventurers: {
    label: "Adventurer class",
    rows: () => Object.values(D.advs),
    cols: [
      ["Class", (x) => x.name],
      ["Tier", (x) => x.tier ?? ""],
      ["Level", (x) => x.level],
      ["Main", (x) => [x.main, x.second].filter(Boolean).join(" + ").toUpperCase()],
      ["Class factor", (x) => x.factor],
      ["STR", (x) => "+" + x.grow[0]],
      ["DEX", (x) => "+" + x.grow[1]],
      ["INT", (x) => "+" + x.grow[2]],
      ["Weapon", (x) => title((x.weaponType || "").replace("type_", ""))],
      ["Armor", (x) => title((x.armorType || "").replace("type_armor_", ""))],
      ["Active", (x) => title((x.active || "").replace("ACTIVE_", ""))],
      ["Promote", (x) => (x.nextClasses || []).join(", ")],
    ],
  },
  items: {
    label: "Items",
    rows: () => Object.values(D.items),
    cols: [
      ["Name", (x) => x.name],
      ["Type", (x) => x.type + (x.weaponKind ? "/" + x.weaponKind : x.armorKind ? "/" + x.armorKind : "")],
      ["Price", (x) => x.price],
      ["Stats", (x) => statStr(x)],
    ],
  },
  skills: {
    label: "Skill",
    rows: () => Object.values(D.skills).filter((s) => s.kind === "active"),
    cols: [
      ["Skill", (x) => x.name],
      [
        "Step",
        (x) =>
          (x.steps || [])
            .map(
              (s) =>
                `${typeof s.target == "object" ? s.target.random_distinct_enemies + " targets" : s.target} \xD7${typeof s.damageAmp == "number" ? s.damageAmp : "?"}${s.status ? " +" + s.status.type : ""}${s.healing ? " (heal)" : ""}`,
            )
            .join(" then "),
      ],
    ],
  },
  areas: {
    label: "Area",
    rows: () => Object.values(D.areas),
    cols: [
      ["Khu", (x) => x.name],
      ["Type", (x) => x.kind],
      ["Darkness", (x) => x.darkness ?? 0],
      ["Encounter gate", (x) => x.encounterGate ?? ""],
      ["Unlock", (x) => (x.unlocks || []).map((u) => `${u.area}@${u.progress}`).join(", ")],
      [
        "Enemies",
        (x) => [...new Set((x.enemyTables || []).flatMap((t) => (t.rows || []).flatMap((r) => r.enemies)))].join(", "),
      ],
    ],
  },
};
function viewData() {
  let ds = DATASETS[ui.ds],
    rows = ds.rows(),
    q = ui.q.trim().toLowerCase();
  if (q) {
    rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }
  if (ui.sort != null) {
    let c = ds.cols[ui.sort],
      f = c[2] ?? c[1];
    rows = [...rows].sort((a, b) => {
      let x = f(a),
        y = f(b);
      return (typeof x == "number" && typeof y == "number" ? x - y : String(x).localeCompare(String(y))) * ui.sortDir;
    });
  }
  let head = ds.cols
      .map(
        (c, i) =>
          `<th data-act="sort" data-i="${i}">${c[0]}${ui.sort === i ? (ui.sortDir > 0 ? " (up)" : " (down)") : ""}</th>`,
      )
      .join(""),
    body = rows
      .slice(0, 400)
      .map((r) => `<tr>${ds.cols.map((c) => `<td>${esc(c[1](r))}</td>`).join("")}</tr>`)
      .join("");
  return `<div class="stack"><div class="row">
      <select data-act="ds">${Object.entries(DATASETS)
        .map(([k, v]) => `<option value="${k}" ${k === ui.ds ? "selected" : ""}>${v.label}</option>`)
        .join("")}</select>
      <input data-act="q" placeholder="Search\u2026" value="${esc(ui.q)}" style="flex:1"><small class="dim">${rows.length} rows</small></div>
    <div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    <small class="dim">Data extracted automatically from the original code; display names are derived from class names.</small></div>`;
}
function viewSettings() {
  return `<div class="stack"><div class="card"><h2>Save game</h2>
      <p class="dim">Autosaves every 10 seconds (browser storage, or a file in the app data folder in the desktop app). Export a code to back up.</p>
      <div class="row"><button data-act="export">Export save code</button><button data-act="import">Import save code</button><button class="danger" data-act="wipe">Wipe &amp; restart</button></div>
      <textarea id="savebox" placeholder="Save code appears here / paste a code to import"></textarea></div>
    <div class="card"><h2>Help</h2><p class="dim">Web changes and codes are in Help (menu).</p><button data-open="help">Open Help</button></div></div>`;
}
