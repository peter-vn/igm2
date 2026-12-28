function floatNum(o, n, word) {
  let e = document.createElement("b");
  e.className =
    "dn2" + (word ? " dodge" : n > 0 ? " heal" : o.critAt && performance.now() - o.critAt < 700 ? " crit" : "");
  e.textContent = word ?? Math.abs(n);
  e.style.marginLeft = Math.round(Math.random() * 16 - 8) + "px";
  o.root.appendChild(e);
  e.animate(
    [
      {
        transform: "translate(-50%,0)",
        opacity: 1,
      },
      {
        transform: "translate(-50%,-1.6em)",
        opacity: 1,
        offset: 0.6,
      },
      {
        transform: "translate(-50%,-2.1em)",
        opacity: 0,
      },
    ],
    {
      duration: 1100,
      easing: "ease-out",
    },
  ).onfinish = () => e.remove();
}
function fieldUpdate(a, f) {
  let party = a.party,
    foes = a.enemies,
    want = party;
  if (f.L.length !== want.length || f.L.some((o, i) => o.u !== want[i])) {
    let h = $(".bl", f.root),
      had = new Map(f.L.map((o) => [o.u, o])),
      next = want.map((u) => had.get(u) ?? unitNode(u, true));
    SFX.leave(
      f.root,
      f.L.filter((o) => !want.includes(o.u)),
    );
    next.forEach((o, i) => {
      if (h.children[i] !== o.root) {
        h.insertBefore(o.root, h.children[i] ?? null);
      }
    });
    f.L = next;
  }
  if (f.R.length !== foes.length || f.R.some((o, i) => o.u !== foes[i])) {
    let h = $(".br", f.root),
      had = new Map(f.R.map((o) => [o.u, o])),
      next = foes.map((u) => had.get(u) ?? unitNode(u, false));
    SFX.leave(
      f.root,
      f.R.filter((o) => !foes.includes(o.u)),
    );
    next.forEach((o, i) => {
      if (h.children[i] !== o.root) {
        h.insertBefore(o.root, h.children[i] ?? null);
      }
    });
    f.R = next;
  }
  layoutField(f);
  {
    let d = Math.max(0, Math.trunc(a.localDarkness ?? 0)),
      lv = d < 17 ? 0 : d < 34 ? 1 : d < 50 ? 2 : d < 67 ? 3 : d < 84 ? 4 : 5,
      base = a.darkness ? a.darkness() : 0,
      key = d + ":" + (base > 0 ? 1 : 0) + ":" + (a.petId ?? "");
    if (f.hud !== key) {
      f.hud = key;
      let m = $(".bmoon", f.root),
        pe = $(".bpet", f.root),
        mi = IMGS()["darkness_" + lv];
      if (m) {
        m.innerHTML = mi && base > 0 ? `<img src="${mi}" alt="">` : "";
        m.title = "Darkness " + d + "%";
        if (base > 0) {
          m.dataset.act = "moon";
          m.dataset.id = a.id;
        } else {
          delete m.dataset.act;
          delete m.dataset.id;
        }
      }
      let pet = a.petId != null ? ctx.game.pets.find((x) => x.id === a.petId) : null,
        pi = pet && IMGS()[D.pets[pet.cls]?.image];
      if (pe) {
        pe.innerHTML = pi ? `<img src="${pi}" alt="">` : "";
        pe.title = pi ? (D.strings[D.pets[pet.cls].nameKey] ?? "Pet") : "";
        if (pi) {
          pe.dataset.open = "pet";
          pe.dataset.id = pet.id;
        } else {
          delete pe.dataset.open;
          delete pe.dataset.id;
        }
      }
    }
  }
  let fx = fxOK(),
    fight = a.action?.type === 2;
  for (let o of [...f.L, ...f.R]) {
    let u = o.u,
      mh = maxHp(u),
      d = u.hp - o.last,
      hpw = Math.max(0, (u.hp / mh) * 100);
    o.hp.style.transform = `scaleX(${hpw / 100})`;
    {
      let sw = u.hp > 0 ? Math.min(100, ((u.shield ?? 0) / mh) * 100) : 0;
      o.sh.style.transform = `scaleX(${sw / 100})`;
    }
    if (o.hasMp) {
      o.mp.style.transform = `scaleX(${1 - Math.min(1, u.cd / Math.max(1, skillCooldown(u) - 1))})`;
    }
    o.root.classList.toggle("dead", u.hp <= 0);
    if (d < 0 && o.last > 0 && fx) {
      shake(o.spr, 260);
    }
    if (d && o.last > 0 && fight && SFX.on()) {
      floatNum(o, d);
    }
    if (d < 0 && o.last > 0 && u.hp <= 0) {
      SFX.death(o);
    }
    if (o.hasMp) {
      o.mp.parentNode.classList.toggle("full", u.cd <= 0);
    }
    SFX.unit(o, u, d);
    o.last = u.hp;
    let fxl = [...u.neg, ...u.pos].filter((e) => D.status[e.type]),
      key = u.hp > 0 ? fxl.map((e) => e.type + e.turnsLeft).join() : "";
    if (key !== o.skey) {
      o.skey = key;
      o.sub.innerHTML =
        fxl
          .slice(0, 6)
          .map((e) => {
            let st = D.status[e.type],
              ic = IMGS()[st.icon] ?? IMGS()[st.icon?.replace("frozen", "freeze")];
            return `<span class="se ${e.negative ? "neg" : "pos"}" title="${esc(st.name)}">${ic ? `<img src="${ic}" alt="${esc(st.name)}">` : `<b>${esc(st.name.slice(0, 2))}</b>`}${e.turnsLeft < 99 ? `<i>${e.turnsLeft}</i>` : ""}</span>`;
          })
          .join("") + (fxl.length > 6 ? `<span class="se more">+${fxl.length - 6}</span>` : "");
    }
    if (u.lastCast !== o.cast) {
      o.cast = u.lastCast;
      if (fx && u.lastCast !== undefined) {
        o.spr.classList.remove("glow");
        o.spr.offsetWidth;
        o.spr.classList.add("glow");
        SFX.cast(o);
      }
    }
  }
  let act = a.acting;
  f.acting = act;
  f.turn = a.turnsFighting;
}
var ACT_LEN = [5, 5, 2, 5, 5, 18, 12];
function areaPct(a) {
  if (!a.action) {
    return 0;
  }
  let frac = ctx.game.speed === 1 ? Math.min(1.3, Math.max(0, (performance.now() - (ui.tickAt ?? 0)) / 1e3)) : 0,
    v = a.action.passed + frac,
    m = a.barMem;
  if (m && m.act === a.action && m.passed <= a.action.passed) {
    v = Math.max(v, m.v);
  } else {
    a.barMem = null;
  }
  a.barMem = {
    act: a.action,
    passed: a.action.passed,
    v,
  };
  return Math.min(100, (v / ACT_LEN[a.action.type]) * 100);
}
function setPct(el, pct) {
  el.style.transform = `scaleX(${pct / 100})`;
}
function liveBars() {
  let a = ctx.game.areas[ui.oid];
  if (ui.dlg === "area" && a?.exploringIds.length) {
    let i = $("#modal .live .bar.act i");
    if (i) {
      setPct(i, areaPct(a));
    }
  }
  for (let i of document.querySelectorAll(".dcard .bar.act i[data-aid]")) {
    let x = ctx.game.areas[i.dataset.aid];
    if (x?.action) {
      setPct(i, areaPct(x));
    }
  }
}
function areaLive(a) {
  let h = hueOf(a.id);
  return `<div class="bf ${a.action && a.action.type === 2 ? "" : "march"}" style="${IMGS()["area_" + snake(a.id)] ? `--bg:url(${IMGS()["area_" + snake(a.id)]});` : ""}--s1:hsl(${h} 34% 24%);--s2:hsl(${h} 34% 11%);--g:hsl(${h} 30% 16%)"><div class="br"></div><div class="bl"></div><div class="bmoon"></div><div class="bpet"></div></div>
    ${bar("act", areaPct(a))}
    <div class="log" id="log-${a.id}">${logHtml(a)}</div>`;
}
var ENEMY_NAMES = null;
function logHtml(a) {
  ENEMY_NAMES ??
    (ENEMY_NAMES = [
      ...new Set(
        Object.values(D.enemies)
          .map((e) => e.name)
          .filter(Boolean),
      ),
    ]);
  let heroes = new Set(
      a.exploringIds
        .map((id) => ctx.game.advs.find((x) => x.id === id))
        .filter(Boolean)
        .map((x) => x.def.name),
    ),
    names = [...heroes, ...ENEMY_NAMES].sort((x, y) => y.length - x.length),
    re = new RegExp(`\\b(?:${names.map(reEsc).join("|")})\\b|\\d+`, "g"),
    rich = (s, numCls) => {
      let o = "",
        i = 0,
        m;
      for (re.lastIndex = 0; (m = re.exec(s));) {
        o += esc(s.slice(i, m.index));
        let t = m[0];
        o += `<b class="${/^\d/.test(t) ? numCls : heroes.has(t) ? "grn" : "red"}">${esc(t)}</b>`;
        i = m.index + t.length;
      }
      return o + esc(s.slice(i));
    };
  return a.logs
    .map((raw) =>
      (raw.startsWith("") ? [raw.slice(1, raw.indexOf("")), raw.slice(raw.indexOf("") + 1)] : ["", raw]).map((x) =>
        x.replace(/\s*\n\s*/g, " "),
      ),
    )
    .filter(([k]) => (set.verbose ? !k.includes("n") : !k.includes("v")))
    .slice(-40)
    .reverse()
    .map(([k, l]) => {
      let whole = ["g", "r", "y", "o"].find((c) => k.includes(c));
      if (whole) {
        return `<div class="ll ev-${whole}">${esc(l)}</div>`;
      }
      if (/^Progress towards | unlocked!$/.test(l)) {
        return `<div class="ll yel">${esc(l)}</div>`;
      }
      let it = /^(.+? dropped )(\d+)( .+)\.$/.exec(l),
        fd = /^(Looking around the place, you found )(\d+)( .+)\.$/.exec(l);
      return it
        ? `<div class="ll">${rich(it[1], "red")}<b class="itm">${esc(it[2])}${esc(it[3])}</b>.</div>`
        : fd
          ? `<div class="ll">${esc(fd[1])}<b class="itm">${esc(fd[2])}${esc(fd[3])}</b>.</div>`
          : `<div class="ll">${rich(l, k.includes("h") ? "grn" : k.includes("x") ? "itm" : "red")}</div>`;
    })
    .join("");
}
