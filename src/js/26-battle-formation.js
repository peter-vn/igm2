var fxOK = () => ctx.game.speed <= 5 && set.fx !== false;
function unitNode(u, hero) {
  let root = document.createElement("div");
  if (hero) {
    root.dataset.open = "hero";
    root.dataset.id = u.id;
  } else if (D.enemies[u.cls]) {
    root.dataset.open = "enemy";
    root.dataset.id = u.cls;
  }
  root.className = "bu " + (hero ? "hero" : "foe") + (u.def.boss || (u.def.maxHp ?? 0) > 5e3 ? " big" : "");
  root.innerHTML = `<div class="fx"></div><div class="bbars"><div class="bhp"><i></i><b class="bsh"></b></div><div class="bmp"><i></i></div></div><div class="spr">${IMGS()[u.def.image] ? `<img src="${(hero && IMGS()[u.def.image + "_l"]) || IMGS()[u.def.image]}" alt="">` : `<b class="ltr">${esc(nameOf(u).slice(0, 1))}</b>`}${u.def.companion && IMGS()[u.def.companion + "_l"] ? `<img class="pal" src="${IMGS()[u.def.companion + "_l"]}" alt="">` : ""}</div><div class="sub"></div>`;
  let o = {
    u,
    root,
    hp: $(".bhp i", root),
    sh: $(".bhp .bsh", root),
    mp: $(".bmp i", root),
    fx: $(".fx", root),
    spr: $(".spr", root),
    sub: $(".sub", root),
    skey: "",
    last: u.hp,
    cast: u.lastCast,
  };
  SFX.U2O.set(u, o);
  o.hasMp = !!(u.def.active && u.def.active !== "ACTIVE_NONE");
  if (!o.hasMp) {
    $(".bmp", root).style.visibility = "hidden";
  }
  return o;
}
function shake(el, ms) {
  el.animate(
    [
      {
        transform: "translateX(0)",
      },
      {
        transform: "translateX(-5px)",
      },
      {
        transform: "translateX(5px)",
      },
      {
        transform: "translateX(-3px)",
      },
      {
        transform: "translateX(3px)",
      },
      {
        transform: "translateX(0)",
      },
    ],
    {
      duration: ms,
    },
  );
} /* Side view: foes on the left, party on the right (left-facing pictures). Positions only: no rule or number depends on them.
    Feet stay between floor and bottom, the strip that is ground in every battle picture. A row is a slanted column on it, the far
    end nearer to the middle; the fuller the row, the stronger the slant. A crowded side shrinks and splits into more columns. */
var rowOf = (u) => u.row ?? (isRanged(u) || isMagic(u) ? "back" : "front"); /* chosen in Team Composition; looks only */
var UNIT = 1.1;
var FIELD_RATIO = 1.6; /* width / height of the battle picture; places are counted on the old square, from the bottom up */
var FORM = {
  floor: 74,
  mid: 84,
  bottom: 96,
  width: 46,
  foeX: 25,
  heroX: 75,
  lean: 0.2,
  squeeze: 0.6,
  foeFront: 3,
};
/* the ways to split a group of n into c columns at scale s; pitch is the step down the floor from one unit to the next */
function formGroup(n, big, s) {
  let uw = (big ? 28 : 13) * UNIT * s,
    full = uw + 2.4 * s,
    gap = 1.5 * s,
    fits = [];
  for (let c = 1; c <= Math.max(1, Math.min(6, n)); c++) {
    let steps = n ? Math.ceil(n / c) - 1 + (c > 1 && n % c !== 1 ? 0.5 : 0) : 0,
      pitch = Math.min(full, (FORM.bottom - FORM.floor) / (steps || 1));
    if (pitch >= FORM.squeeze * uw) {
      fits.push({
        c,
        pitch,
        depth: steps * pitch,
        w: c * uw + (c - 1) * gap,
        slope: FORM.lean + ((full - pitch) * 0.8) / pitch,
      });
    }
  }
  return {
    uw,
    gap,
    fits,
  };
}
/* dir 1: party (right half), -1: foes (left half). Groups are listed from the outer edge towards the middle. */
function formation(groups, dir) {
  let out = [];
  groups = groups.filter((g) => g.ids.length || g.keep);
  for (let s = 1; ; s -= 0.02) {
    let gs = groups.map((g) => ({
        ids: g.ids,
        ...formGroup(g.ids.length, g.big, s),
      })),
      sep = 4 * s,
      best = null;
    if (gs.some((g) => !g.fits.length)) {
      continue;
    }
    let add = (k, pick) => {
      if (k < gs.length) {
        return gs[k].fits.forEach((f) => add(k + 1, [...pick, f]));
      }
      let y0 = pick.map((f) => Math.max(FORM.floor, Math.min(FORM.bottom - f.depth, FORM.mid - f.depth / 2))),
        low = Math.max(...pick.map((f, i) => y0[i] + f.depth)),
        slope = Math.max(...pick.map((f) => f.slope)),
        total = pick.reduce((t, f) => t + f.w, 0) + (pick.length - 1) * sep + slope * (low - Math.min(...y0));
      if (!best || total < best.total) {
        best = {
          pick,
          y0,
          low,
          slope,
          total,
        };
      }
    };
    add(0, []);
    if (best.total > FORM.width && s > 0.3) {
      continue;
    }
    let edge = (dir > 0 ? FORM.heroX : FORM.foeX) + (dir * best.total) / 2;
    gs.forEach((g, k) => {
      let f = best.pick[k];
      g.ids.forEach((id, j) => {
        let col = j % f.c,
          y = best.y0[k] + (Math.trunc(j / f.c) + (col % 2) * 0.5) * f.pitch;
        out[id] = {
          x: edge - dir * (g.uw / 2 + col * (g.uw + g.gap) + best.slope * (best.low - y)),
          y,
          w: g.uw,
          s,
        };
      });
      edge -= dir * (f.w + sep);
    });
    return out;
  }
}
/* A unit keeps its place while others fall; a side is laid out again when somebody new shows up (the party also between fights). */
function layoutSide(f, key, dir) {
  let us = f[key],
    slots = f.slots ?? (f.slots = {}),
    old = slots[key];
  if (!old || !us.length || us.some((o) => !old.has(o.u)) || (key === "L" && !f.R.length)) {
    old = slots[key] = new Map();
    let by = (t) => us.map((o, i) => (t(o) ? i : -1)).filter((i) => i >= 0),
      big = (o) => o.root.classList.contains("big"),
      far = (o) => isRanged(o.u) || isMagic(o.u),
      groups;
    if (dir > 0) {
      let back = (o) => rowOf(o.u) === "back";
      groups = [
        {
          ids: by(back),
          keep: true,
        },
        {
          ids: by((o) => !back(o)),
          keep: true,
        },
      ];
    } else {
      /* up to 3 foes stand in front: bosses first, then melee, then ranged and magic */
      let front = new Set(
        [...us].sort((a, b) => (big(a) ? 0 : far(a) ? 2 : 1) - (big(b) ? 0 : far(b) ? 2 : 1)).slice(0, FORM.foeFront),
      );
      /* like the party, both columns keep their place when one is empty, so the two sides mirror each other; a boss stays in the middle of its half */
      let keep = !us.some(big);
      groups = [
        {
          ids: by((o) => !big(o) && !front.has(o)),
          keep,
        },
        {
          ids: by((o) => !big(o) && front.has(o)),
          keep,
        },
        {
          ids: by(big),
          big: true,
        },
      ];
    }
    formation(groups, dir).forEach((p, i) => old.set(us[i].u, p));
  }
  for (let o of us) {
    let p = old.get(o.u),
      st = o.root.style;
    st.left = (p.x - p.w / 2).toFixed(2) + "%";
    st.bottom = ((100 - p.y) * FIELD_RATIO).toFixed(2) + "%";
    st.zIndex = Math.round(p.y);
    st.setProperty("--us", p.s.toFixed(2));
  }
}
function layoutField(f) {
  layoutSide(f, "L", 1);
  layoutSide(f, "R", -1);
}
