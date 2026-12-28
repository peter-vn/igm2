async function catchUp(minGap) {
  let away = (Date.now() - ctx.game.lastAccess) / 1e3;
  if (!(ui.catching || away <= minGap)) {
    ui.catching = true;
    $("#overlay").hidden = false;
    try {
      let sec = await ctx.game.offline(Date.now(), (p) => ($("#overlay-bar").style.width = Math.round(p * 100) + "%"));
      toast(`Away for ${dur(away)} \u2014 simulated ${dur(sec)}.`);
    } finally {
      $("#overlay").hidden = true;
      ui.catching = false;
    }
    render();
  }
}
function loop() {
  if (ui.catching) {
    return;
  }
  if (ui.pressing) {
    ctx.game.tick(ctx.game.speed);
    return;
  }
  if ((Date.now() - ctx.game.lastAccess) / 1e3 > 30) {
    catchUp(30);
    return;
  }
  ctx.game.tick(ctx.game.speed);
  ui.tickAt = performance.now();
  $("#money").innerHTML = coins(ctx.game.money, true);
  $("#gems").textContent = fmt(ctx.game.gems);
  if (ui.dlg === "area") {
    let ex = ctx.game.areas[ui.oid]?.exploringIds.length > 0;
    ex !== ui.lastEx ? ((ui.lastEx = ex), render()) : ex && liveDungeons();
  } else
    !typing() && !(ui.dlg === "data" || ui.dlg === "settings" || ui.dlg === "qsell" || ui.dlg === "redeem") && render();
}
function nativeStorage() {
  let n = globalThis.igmNative;
  return {
    getItem: (k) => {
      let v = null;
      try {
        v = localStorage.getItem(k);
      } catch {}
      if (v == null) {
        try {
          v = n.read(k);
        } catch {}
      }
      return v;
    },
    setItem: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {}
      try {
        n.write(k, v);
      } catch {}
    },
    removeItem: (k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
      try {
        n.remove(k);
      } catch {}
    },
  };
}
async function boot() {
  let names = [
      "skills",
      "enemies",
      "adventurers",
      "items",
      "areas",
      "status_effects",
      "end_of_turn_actions",
      "recipes",
      "potion_drinkers",
      "strings",
      "doctrines",
      "quests",
      "merchant_tables",
      "pets",
    ],
    raw = globalThis.__DATA__,
    AS = globalThis.__ASSETS;
  if (!raw && AS) {
    try {
      let get = (u, t) =>
          fetch(u).then((r) => {
            if (!r.ok) {
              throw new Error(u);
            }
            return r[t]();
          }),
        [d, at] = await Promise.all([get(AS.data, "json"), get(AS.atlas, "json")]);
      globalThis.__PACK = {
        idx: at.idx,
        buf: await get(at.pack, "arrayBuffer"),
      };
      raw = d;
    } catch (err) {
      let f = $("#fatal");
      f.hidden = false;
      f.innerHTML = `<h2>Could not load the game files</h2><p>Check the connection and reload.</p><small>${esc(err.message)}</small>`;
      return;
    }
  }
  if (!raw) {
    try {
      let arr = await Promise.all(
        names.map((n) =>
          fetch(`data/${n}.json`).then((r) => {
            if (!r.ok) {
              throw new Error(n);
            }
            return r.json();
          }),
        ),
      );
      raw = Object.fromEntries(names.map((n, i) => [n, arr[i]]));
    } catch (err) {
      let f = $("#fatal");
      f.hidden = false;
      f.innerHTML = `<h2>Could not load the JSON data</h2><p>The browser blocks <code>fetch</code> when opening the file directly (<code>file://</code>).</p>
      <p>Run a local server in this folder, then open <code>http://localhost:8000</code>:</p><pre>python3 -m http.server 8000</pre><small>${esc(err.message)}</small>`;
      return;
    }
  }
  setData(raw);
  saveSet();
  let drawStatic = () => {
    $$("[data-img]").forEach((e) => {
      let h = pic(e.dataset.img);
      if (h) {
        e.innerHTML = h;
      }
    });
    $$("[data-vec]").forEach((e) => {
      e.innerHTML = vec(e.dataset.vec);
    });
  };
  drawStatic();
  checkBlobImages(() => {
    drawStatic();
    ui.lastView = null;
    ui.paneHtml = null;
    ui.lastModal = "";
    let b = $("#panes");
    if (b) {
      b.innerHTML = "";
    }
    if (ctx.game) {
      render();
    }
  });
  ctx.game = new Game(globalThis.igmNative ? nativeStorage() : undefined);
  ctx.game.onEvent = (ev) => {
    if (ev.type === "unlock") {
      toast("Unlocked: " + (D.areas[ev.area]?.name ?? ev.area));
    } else if (ev.type === "daily" && ev.gems) {
      toast(`Daily reward: +${ev.gems} gems`);
    }
  };
  if (ctx.game.loadFromStorage()) {
    let away = (Date.now() - ctx.game.lastAccess) / 1e3;
    if (away > 2) {
      $("#overlay").hidden = !1;
      let sec = await ctx.game.offline(Date.now(), (p) => ($("#overlay-bar").style.width = Math.round(p * 100) + "%"));
      (($("#overlay").hidden = !0), toast(`Away for ${dur(away)} \u2014 simulated ${dur(sec)}.`));
    }
  }
  ctx.game.lastAccess = Date.now();
  render();
  ui.tickAt = performance.now();
  setInterval(loop, 1e3);
  let barOn = false,
    barsShown = () =>
      !!document.querySelector("#modal .live .bar.act i, .dcard .bar.act i[data-aid], .o-dun .bar.act i[data-aid]"),
    barLoop = (t) => {
      if (!barsShown()) {
        barOn = false;
        return;
      }
      try {
        liveBars();
      } catch {}
      requestAnimationFrame(barLoop);
    };
  setInterval(() => {
    if (!barOn && barsShown()) {
      barOn = true;
      requestAnimationFrame(barLoop);
    }
  }, 250);
  setInterval(() => ctx.game.save(), 1e4);
  addEventListener("beforeunload", () => ctx.game.save());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      ctx.game.save();
      clearTimeout(toast.h);
      $("#toast").className = "toast";
    } else {
      catchUp(2);
    }
  });
  addEventListener("focus", () => catchUp(2));
  globalThis.__game = ctx.game;
  globalThis.__D = D;
  globalThis.__ui = ui;
  globalThis.__render = render;
  globalThis.__live = liveDungeons;
}
boot();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
