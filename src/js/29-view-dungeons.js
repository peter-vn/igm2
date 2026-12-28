var STATUS = [
  "Entering dungeon\u2026",
  "Entering new area\u2026",
  "Fighting\u2026",
  "Looting items\u2026",
  "Searching\u2026",
  "Respawning\u2026",
  "Fleeing\u2026",
];
var chestTotal = (a) => a.drops.reduce((s, d) => s + d.n, 0);
var raidMode = false;
var epicLeft = (a) => {
  let h = Math.max(1, Math.ceil(((a.clearedAt ?? 0) + EPIC_RESET_MS - Date.now()) / 36e5));
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h`;
};
var RAID_ORDER = [
  "TheSlimePond",
  "DivineArcheology",
  "AncientGraveDigging",
  "ImperialRescue",
  "TheCultistRebels",
  "TheDreadfulAscent",
  "TheLostExpedition",
  "CelestialMothership",
  "TheDireDescent",
  "SleepingPlanet",
  "Kaunis",
  "TheTower",
];
var isRaidTab = () => raidMode;
function viewDungeons(raid2 = ctx.tab === "raids") {
  raidMode = raid2;
  let order = raid2 ? RAID_ORDER : (ctx.game.dungeonOrder?.() ?? []),
    cards = Object.values(ctx.game.areas)
      .filter((a) => a.unlocked && (a.def.kind === "raid") === isRaidTab())
      .sort((x, y) => (order.indexOf(x.id) + 1 || 99) - (order.indexOf(y.id) + 1 || 99))
      .map((a) => {
        let exp = a.exploringIds.length > 0,
          tot = chestTotal(a),
          party = a.exploringIds.map((id) => ctx.game.advs.find((x) => x.id === id)).filter(Boolean),
          pet = exp && a.petId != null ? ctx.game.pets.find((p) => p.id === a.petId) : null;
        return `<div class="dcard ${pet ? "haspet" : ""}" data-open="area" data-id="${a.id}" style="--h:${hueOf(a.id)};${IMGS()["summary_" + snake(a.id)] ? `--bn:url(${IMGS()["summary_" + snake(a.id)]})` : ""}"><b class="dn">${esc(a.def.name)}</b>${a.def.kind === "raid" && !exp ? `<span class="rtry ${a.tries && !a.epicCleared ? "free" : ""}">${a.epicCleared ? `Opens in ${epicLeft(a)}` : a.tries ? "Free try" : `Try: ${raidRefillCost(a.id)} gems`}</span>` : ""}
      ${
        exp
          ? `<div class="party">${party
              .map(
                (x) =>
                  `<span class="pm ${x.def.tier === 4 ? "asc" : ""}">${sprite(x.def.image, x.def.name)}<i class="php"><b style="transform:scaleX(${(() => {
                    let u = a.party.find((q) => q.id === x.id && !q.isMinion) ?? x;
                    return Math.max(0, Math.min(1, u.hp / maxHp(u)));
                  })()})"></b></i></span>`,
              )
              .join(
                "",
              )}</div><div class="st">${a.action ? STATUS[a.action.type] : "\u2026"}</div><div class="bar act"><i data-aid="${a.id}" style="transform:scaleX(${areaPct(a) / 100})"></i></div>`
          : ""
      }
      ${exp && pet ? `<span class="petf">${sprite(D.pets[pet.cls].image, "")}</span>` : ""}<button class="chest ${tot >= 2e3 ? "full" : ""}" data-act="collect" data-id="${a.id}">${pic(tot >= 2e3 ? "loot_chest_full" : "loot_chest") || ""}<small>${tot}/2k</small></button></div>`;
      })
      .join("");
  if (raid2) {
    let n = new Date(),
      left = Math.max(0, Math.trunc((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 1e3));
    return `<div>${cards || '<p class="dim" style="text-align:center">No raid unlocked yet.</p>'}</div><div class="o-raidpad"></div><div class="o-raidbar"><div><span>${esc(S2("raid_time_description"))}</span><span>${hms(left)}</span></div></div>`;
  }
  return `<div>${cards || '<p class="dim" style="text-align:center">No area unlocked yet.</p>'}</div>`;
}
var fields = new Map();
function liveDungeons() {
  let a = ctx.game.areas[ui.oid];
  if (!a || !a.exploringIds.length) {
    return;
  }
  let box = $("#modal .live");
  if (!box) {
    return;
  }
  let f = fields.get(a.id);
  if (!f || !f.root.isConnected) {
    box.innerHTML = areaLive(a);
    f = {
      root: $(".bf", box),
      L: [],
      R: [],
      acting: null,
      turn: -1,
    };
    fields.set(a.id, f);
  }
  setPct($(".bar.act i", box), areaPct(a));
  f.root.classList.toggle("march", !(a.action && a.action.type === 2));
  fieldUpdate(a, f);
  let log = $(`#log-${a.id}`, box),
    txt = a.logs.slice(-40).join(`
`);
  if (log.dataset.t !== txt) {
    let st = log.scrollTop;
    log.innerHTML = logHtml(a);
    log.dataset.t = txt;
    log.scrollTop = st;
  }
}
