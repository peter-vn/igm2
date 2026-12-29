var MAP_INK = "#4b3d2e";
var GLYPHS = {
  tree: '<path d="M0 0v-6" class="gs"/><path d="M-6-5q-3-4 1-6 0-5 5-5t5 5q4 2 1 6-6 2-12 0z" class="gf"/>',
  palm: '<path d="M0 0q-2-6 1-12" class="gs"/><path d="M1-12q-6-4-8 2 4-2 8-2 5-5 8 1-4-2-8-1 0 4-3 6 0-4 3-6z" class="gf"/><path d="M-8 1q8-4 16 0" class="gs"/>',
  ruin: '<path d="M-7 0v-10l3 2 2-4 2 3v9zM3 0v-6l4-1v7z" class="gf"/><path d="M-7-5h7M-4-8v3M-3 0v-5" class="gs"/>',
  dome: '<path d="M-7 0v-7h14v7z" class="gp"/><path d="M-7-7q1-7 7-8 6 1 7 8z" class="gf"/><path d="M0-15v-3M-2 0v-4h4v4" class="gs"/>',
  boat: '<path d="M-8-4h16l-3 5H-5z" class="gp"/><path d="M0-5v-12l7 9H1z" class="gf"/><path d="M-1-6v-8l-5 7z" class="gf"/>',
  peak: '<path d="M-10 0L-2-15 2-8 5-12 11 0z" class="gf"/><path d="M-5-9l2 2 2-2 2 3" class="gs"/>',
  mine: '<path d="M-9 0q0-12 9-13 9 1 9 13z" class="gf"/><path d="M-4 0v-6h8v6z" class="gk"/><path d="M-5-6h10" class="gs"/>',
  flower: '<path d="M0 0v-6M0-2l-4-2M0-3l4-2" class="gs"/><path d="M0-7q-5 1-5-3 0-3 3-3 0-4 3-3 3-1 2 3 4 0 3 3-1 3-6 3z" class="gf"/><circle cy="-10" r="1.4" class="gk"/>',
  volcano: '<path d="M-10 0l6-11h7l7 11z" class="gf"/><path d="M-4-11l2 3 2-2 2 3 1-4" class="gs"/><path d="M0-13q-3-2 0-4t0-4" class="gs"/>',
  tower: '<path d="M-4 0v-11h8v11z" class="gp"/><path d="M-6-11l6-8 6 8z" class="gf"/><path d="M-1.500 0v-4h3v4M0-9v2" class="gs"/>',
  crayon: '<path d="M-3 0v-12l3-6 3 6v12z" class="gf"/><path d="M-3-12h6M-3-3h6" class="gs"/>',
};
var RAID_SPOT = {
  TheSlimePond: ["EnchantedForest", -34, 14],
  DivineArcheology: ["TheDesert", -26, -14],
  ImperialRescue: ["TheGoldenCity", 26, 18],
  AncientGraveDigging: ["EternalBattlefield", 22, 20],
  TheCultistRebels: ["FrostbitePeaks", 24, 24],
  TheDreadfulAscent: ["ObsidianMines", 38, 14],
  TheLostExpedition: ["TheSouthernGrove", -26, 20],
  CelestialMothership: ["BarrenWastelands", 36, 14],
  SleepingPlanet: ["BarrenWastelands", -34, 12],
  Kaunis: ["HiddenCityOfLarox", -30, 22],
  TheDireDescent: ["HiddenCityOfLarox", 34, 24],
  TheTower: ["LostLands", 26, 22],
};
var explored = (a) => (a.unlocked ? Math.min(1, a.maxProgress / MAX_PROGRESS) : 0);
var bonusText = (r, n) => `+${Math.round(r.step * n * 10) / 10}${r.unit}`;
function islandSvg(g) {
  let R = D.island.regions,
    open = R.filter((r) => g.areas[r.id].unlocked),
    regions = R.map((r) => {
      let a = g.areas[r.id],
        step = g.colorStep(r.id),
        n = Math.round(explored(a) * r.glyphs.length),
        lit = Math.round((step / COLOR_STEPS) * r.glyphs.length);
      return `<g class="rg ${a.unlocked ? "" : "blank"}" data-open="region" data-id="${r.id}" style="--c:${r.hex}"><path d="${r.path}" fill="${a.unlocked ? "#fbf3dd" : "#fffdf6"}"/>${step ? `<path d="${r.path}" fill="${r.hex}" opacity="${0.18 + step * 0.13}"/>` : ""}<path d="${r.path}" class="edge"/>${r.glyphs
        .map(([x, y], i) => [x, y, i, (i * 7) % 10])
        .filter(([, , , k]) => k < n)
        .map(([x, y, i, k]) => `<use href="#gl-${r.glyph}" x="${x}" y="${y}" class="${k < lit ? "lit" : ""}"/>`)
        .join("")}</g>`;
    }).join(""),
    labels = R.map((r) => {
      let a = g.areas[r.id];
      if (!a.unlocked) {
        return `<text x="${r.x}" y="${r.y + 6}" class="q">?</text>`;
      }
      let w = r.name.split(" ");
      return `<text x="${r.x}" y="${r.y - 4}" class="nm">${w.length > 1 ? `<tspan x="${r.x}">${esc(w.slice(0, -1).join(" "))}</tspan><tspan x="${r.x}" dy="11">${esc(w.at(-1))}</tspan>` : esc(r.name)}</text>`;
    }).join(""),
    raids = Object.entries(RAID_SPOT)
      .filter(([id]) => g.areas[id]?.unlocked)
      .map(([id, [rid, dx, dy]]) => {
        let r = R.find((x) => x.id === rid),
          a = g.areas[id];
        return `<g class="rd ${a.cleared || a.epicCleared ? "done" : ""}" data-open="area" data-id="${id}" transform="translate(${r.x + dx} ${r.y + dy})"><title>${esc(a.def.name)}</title><circle r="8"/><path d="M-3 5V-5l7 3-7 3"/></g>`;
      })
      .join(""),
    teams = open
      .map((r) => {
        let a = g.areas[r.id],
          h = a.exploringIds.length ? g.advs.find((x) => x.id === a.exploringIds[0]) : null,
          im = h && IMGS()[h.def.image];
        return im ? `<g class="tm"><ellipse cx="${r.x}" cy="${r.y + 31}" rx="11" ry="3.500"/><image href="${im}" x="${r.x - 14}" y="${r.y + 3}" width="28" height="28"/></g>` : "";
      })
      .join("");
  return `<svg class="isle" viewBox="0 0 400 500" role="img" aria-label="Map of the island"><defs>${Object.entries(GLYPHS)
    .map(([k, v]) => `<g id="gl-${k}" transform="scale(1.15)">${v}</g>`)
    .join("")}<pattern id="wv" width="46" height="30" patternUnits="userSpaceOnUse"><path d="M4 9q4-4 8 0t8 0M27 24q4-4 8 0t8 0" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/></pattern></defs>
    <rect width="400" height="500" fill="#7fb4c9"/><rect width="400" height="500" fill="url(#wv)"/>
    <path d="${D.island.coast}" fill="none" stroke="#a9d3de" stroke-width="26" stroke-linejoin="round" opacity=".55"/><path d="${D.island.coast}" fill="none" stroke="#d3ebec" stroke-width="12" stroke-linejoin="round" opacity=".8"/>
    ${regions}<path d="${D.island.coast}" fill="none" stroke="${MAP_INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <g class="hb" data-tab="hq" transform="translate(205 456)"><circle r="13"/><path d="M0-7v13M-4-4h8M-7 1q1 6 7 6t7-6"/></g>
    ${raids}${labels}${teams}
    <g class="rose" transform="translate(358 448)"><circle r="21"/><path d="M0-25L5 0 0 25-5 0z" class="n"/><path d="M-25 0L0-5 25 0 0 5z"/><text y="-28">N</text></g></svg>`;
}
function viewIsland() {
  let g = ctx.game,
    R = D.island.regions,
    seen = R.reduce((t, r) => t + explored(g.areas[r.id]), 0) / R.length,
    color = R.reduce((t, r) => t + g.colorStep(r.id), 0) / (R.length * COLOR_STEPS),
    meter = (name, v, c) =>
      `<div class="im"><span>${name}</span><b>${Math.floor(v * 100)}%</b><i><u style="width:${v * 100}%;background:${c}"></u></i></div>`,
    list = R.filter((r) => g.areas[r.id].unlocked)
      .sort((a, b) => g.dungeonOrder().indexOf(a.id) - g.dungeonOrder().indexOf(b.id))
      .map((r) => {
        let n = g.colorStep(r.id);
        return `<button class="ib" data-open="region" data-id="${r.id}">${sprite(D.items[r.color].image, r.colorName)}<span><b>${esc(r.name)}</b><small>${n ? bonusText(r, n) : "No color yet"}</small></span><em>${pips(n, r.hex)}</em></button>`;
      })
      .join("");
  return `<div class="island"><div class="ims">${meter("Explored", seen, "#d9b36a")}${meter("Colored", color, "#7cc46a")}</div>${islandSvg(g)}<div class="ibs">${list}</div></div>`;
}
var pips = (n, hex) =>
  Array.from({ length: COLOR_STEPS }, (_, i) => `<i style="${i < n ? `background:${hex}` : ""}"></i>`).join("");
var ISLAND_DLG = {
  region() {
    let g = ctx.game,
      r = D.island.regions.find((x) => x.id === ui.oid),
      a = g.areas[r.id],
      n = g.colorStep(r.id);
    if (!a.unlocked) {
      return { title: "?", body: '<p class="idesc">Nobody has drawn this part of the island yet. Explore the regions next to it.</p>' };
    }
    let have = g.items[r.color] ?? 0,
      cost = g.colorCost(r.id),
      deep = g.colorDepth(r.id),
      done = n >= COLOR_STEPS,
      ready = !done && have >= cost && a.maxProgress >= deep,
      shadows = a.def.enemyPool.filter((e) => D.enemies[e]?.shadow),
      raids = Object.entries(RAID_SPOT).filter(([id, s]) => s[0] === r.id && g.areas[id]?.unlocked);
    return {
      title: r.name,
      foot: `<button class="tx lft" data-open="area" data-id="${r.id}">DUNGEON</button>`,
      body: `<div class="rgn"><div class="rgt">${sprite(D.items[r.color].image, r.colorName)}<div><b>${esc(r.colorName)}</b><span class="pp">${pips(n, r.hex)}</span><small>${n ? `The whole guild has ${bonusText(r, n)}.` : "This region has lost its color."}</small></div></div>
        <div class="rgr"><span>Explored</span><b>${Math.min(MAX_PROGRESS, a.maxProgress)}/${MAX_PROGRESS}</b></div>
        ${
          done
            ? '<div class="rgr"><span>Color</span><b>Complete</b></div>'
            : `<div class="rgr"><span>Next step</span><b>${bonusText(r, 1)}</b></div><div class="rgr ${have >= cost ? "ok" : "no"}"><span>${esc(r.colorName)}</span><b>${have}/${cost}</b></div><div class="rgr ${a.maxProgress >= deep ? "ok" : "no"}"><span>Depth needed</span><b>${deep}</b></div><button class="wide eqbest" data-act="colorRegion" data-id="${r.id}" ${ready ? "" : "disabled"}>Color this region</button>`
        }
        ${raids.length ? `<div class="rgr"><span>Raids here</span><b>${raids.map(([id]) => esc(g.areas[id].def.name)).join(", ")}</b></div>` : ""}
        <p class="idesc">Bottles come from Ink Shadows. They steal colors, and they appear at random once the region is explored to depth ${SHADOW_FROM}.</p>
        <div class="egrid">${shadows.map((e) => (g.seenEnemies.includes(e) ? `<button class="etile" data-open="enemy" data-id="${e}">${sprite(D.enemies[e].image, D.enemies[e].name)}</button>` : `<span class="etile unk">${pic("unknown") || "?"}</span>`)).join("")}</div></div>`,
    };
  },
};
