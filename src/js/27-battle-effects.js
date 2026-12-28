/* Battle effects (pictures only: nothing here changes a rule or a number). Drawing code is in fx-f15ff713.js. */
var SFX = (() => {
  const live = new Set(),
    U2O = new WeakMap(),
    actors = new Map();
  let raf = 0,
    last = 0,
    turn = 0;
  const on = () => !!globalThis.PFX && fxOK();
  const PAL = {
    fire: ["#2a0602", "#6e1408", "#b8300c", "#ee6a12", "#ffb43a", "#ffe58a", "#fffbe0"],
    earth: ["#24160c", "#4a3018", "#7a5228", "#a8783e", "#d0a462", "#ecd09a", "#fff4dc"],
    dark: ["#0c0414", "#2a0a3e", "#4e1a72", "#7a34a8", "#a868d8", "#d4a8f4", "#f8ecff"],
    gold: ["#2a1604", "#6a3a08", "#a86a10", "#e0a428", "#f8d050", "#fff0a0", "#ffffff"],
    crit: ["#2a1604", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"],
  };
  const HIT = {
    fire: [
      "blunt",
      "feet",
      PAL.fire,
      {
        warm: "#ffb060",
        dust: "#7a3418",
        clod: "#ff7a20",
      },
    ],
    ice: ["ice", "feet"],
    thunder: ["zap", "chest"],
    earth: [
      "blunt",
      "feet",
      PAL.earth,
      {
        dust: "#8a7050",
        clod: "#5a4028",
      },
    ],
    holy: ["pop", "feet", PAL.gold],
    dark: ["pop", "feet", PAL.dark],
  };
  /* The game has no elements, so the look is picked from the skill, or for magic from the class. */
  const BY_SKILL = [
    ["fire", /INCINERAT|FIRE|METEOR|SUBLIMATE/],
    ["ice", /FROST|BLIZZARD|ICE_|FROZEN/],
    ["thunder", /LIGHTNING|STATIC/],
    ["earth", /TREMOR|QUAKE|STOMP|SAND/],
    ["holy", /HEAL|RESTORATION|CONDEMN|JUDGEMENT/],
    ["dark", /CURSE|ECLIPSE|UMBRAL|DISEMBODY|DEVOUR|HELLS|PANDEMONIUM|SACRIFICE|TERROR/],
  ];
  const BY_CLASS = [
    ["fire", /Fire|^Red(Mage|Archmage|Elder)|Scorching|Melting|Inferno|Phoenix|Balrog/],
    ["ice", /Cryo|Frost|Glacial|Frozen|^Ice|^Snow/],
    ["thunder", /Storm|Thunder|^Tempest|Electric/],
    ["earth", /^Geo|Stone|Mountain|Earth|Shahuri/],
    ["holy", /White|Cleric|Light|Angel|Radiant/],
    ["dark", /Dark|Lich|Necro|BlackIdol|Demon|Infernal|Void|Wraith|Decay/],
  ];
  function elemOf(att, skill, magic) {
    let k = skill?.key ?? "";
    if (/ELEMENTAL_(BOLT|BLAST)/.test(k)) {
      return ["fire", "ice", "thunder"][turn++ % 3];
    }
    return (
      BY_SKILL.find((x) => x[1].test(k))?.[0] ??
      (magic ? BY_CLASS.find((x) => x[1].test(att.cls ?? ""))?.[0] : undefined)
    );
  }
  /* Body colour statuses, then one mark (stun, fear, bleed), then the Exalt bubble. Inspire and Frenzy show their icon only. */
  const TINT = [
    ["PETRIFY", "petrified"],
    ["FROZEN", "frozen"],
    ["ABLAZE", "burning"],
    ["POISON", "poisoned"],
    ["CURSE", "cursed"],
  ];
  const MARK = [
    ["STUN", "stunned"],
    ["TERRIFY", "confused"],
    ["BLEED", "bleeding"],
  ];
  function actorOf(img, flip) {
    let key = img.currentSrc + (flip ? "|f" : ""),
      a = actors.get(key);
    if (a !== undefined) {
      return a;
    }
    a = null;
    try {
      if (img.naturalWidth) {
        let c = document.createElement("canvas");
        c.width = c.height = 34;
        let g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(img, 0, 0, 34, 34);
        let d = g.getImageData(0, 0, 34, 34).data,
          x0 = 34,
          x1 = -1,
          y0 = 34,
          y1 = -1;
        for (let y = 0; y < 34; y++) {
          for (let x = 0; x < 34; x++) {
            if (d[(y * 34 + x) * 4 + 3] > 160) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y);
            }
          }
        }
        if (x1 >= 0) {
          let w = x1 - x0 + 1,
            h = y1 - y0 + 1,
            mask = new Uint8Array(w * h),
            px = new Uint32Array(w * h);
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              let sx = flip ? x1 - x : x0 + x,
                i = ((y0 + y) * 34 + sx) * 4;
              if (d[i + 3] > 160) {
                mask[y * w + x] = 1;
                px[y * w + x] = (0xff000000 | (d[i + 2] << 16) | (d[i + 1] << 8) | d[i]) >>> 0;
              }
            }
          }
          let cx = (x0 + x1 + 1) / 2;
          a = {
            mask: {
              w,
              h,
              data: mask,
            },
            pixels: px,
            x: -Math.floor(w / 2),
            y: -h,
            w,
            h,
            k: 2,
            head: [0, -h],
            chest: [0, -Math.round(h * 0.55)],
            at: [flip ? 34 - cx : cx, y1 + 1],
          };
        }
      }
    } catch {
      a = null;
    }
    actors.set(key, a);
    return a;
  }
  /* melee arcs and claw marks are drawn smaller: [scale, centre of the drawing from its origin], placed just in front of the attacker at chest height */
  const SMALL = {
    slash: [0.8, 23, -32],
    claw: [0.8, 25, -20],
  };
  function onUnit(o, key, opt = {}) {
    if (!on() || !o?.root?.isConnected || live.size > 40) {
      return null;
    }
    let mod = PFX.FX[key],
      img = o.spr.querySelector("img");
    if (!mod || !img) {
      return null;
    }
    let act = actorOf(img, false);
    if (!act) {
      return null;
    }
    let meta = mod.meta,
      [W, H] = meta.size,
      [OX, OY] = meta.origin,
      chest = Math.round(act.h * 0.55),
      x0 = opt.flip ? W - OX : OX,
      o2 = {
        x: x0,
        y: OY,
        flip: !!opt.flip,
        seed: (Math.random() * 1e6) | 0,
      },
      sized = meta.options && "height" in meta.options;
    if (opt.palette) {
      o2.palette = opt.palette;
    }
    if (opt.o) {
      Object.assign(o2, opt.o);
    }
    if (meta.actor) {
      o2.actor = opt.flip ? actorOf(img, true) : act;
    }
    if (sized) {
      o2.height = chest;
    }
    let ax = act.at[0],
      ay = act.at[1] - (opt.anchor === "chest" && !sized && !meta.actor ? chest : 0),
      cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    cv.className = "pfx";
    let [s, cx, cy] = SMALL[key] ?? [1],
      f = opt.flip ? -1 : 1,
      l = s < 1 ? ax + f * 17 - s * (x0 + f * cx) : ax - x0,
      tp = s < 1 ? act.at[1] - 17 - s * (OY + cy) : ay - OY;
    Object.assign(cv.style, {
      left: (l / 34) * 100 + "%",
      top: (tp / 34) * 100 + "%",
      width: ((W * s) / 34) * 100 + "%",
      height: ((H * s) / 34) * 100 + "%",
    });
    o.spr.appendChild(cv);
    let inst = {
      fx: PFX.createFx(mod, o2),
      cv,
      g: cv.getContext("2d"),
      frame: PFX.createFrame(W, H),
      img: new ImageData(W, H),
      hold: opt.hold,
      life: opt.life,
    };
    live.add(inst);
    if (!raf) {
      raf = requestAnimationFrame(tick);
    }
    return inst;
  }
  function stop(i) {
    if (i) {
      i.life = Math.min(i.life ?? 1e9, i.fx.t);
    }
  }
  function tick(now) {
    raf = 0;
    let dt = Math.min(0.1, last ? (now - last) / 1e3 : 1 / 30);
    if (dt < 0.03125 && live.size) {
      return void (raf = requestAnimationFrame(tick));
    }
    last = now;
    for (let s of live) {
      if (!s.cv.isConnected) {
        live.delete(s);
        continue;
      }
      if (s.life != null && s.fx.t >= s.life) {
        s.fx.stop();
      }
      if (!(s.hold != null && s.fx.t >= s.hold)) {
        s.fx.update(dt);
      }
      if (s.fx.done()) {
        s.cv.remove();
        live.delete(s);
        continue;
      }
      PFX.clearFrame(s.frame);
      s.fx.draw(s.frame);
      PFX.composite(s.frame, s.img.data, null);
      s.g.putImageData(s.img, 0, 0);
    }
    if (live.size) {
      raf = requestAnimationFrame(tick);
    } else {
      last = 0;
    }
  }
  const leftOf = (a, b) => {
      let r = a.root.getBoundingClientRect(),
        q = b.root.getBoundingClientRect();
      return q.left + q.width / 2 < r.left + r.width / 2;
    },
    recent = (o, k, ms) => {
      let t = performance.now(),
        m = o.fxAt ?? (o.fxAt = {});
      if (m[k] && t - m[k] < ms) {
        return true;
      }
      m[k] = t;
      return false;
    };
  function hit(att, tgt, crit, ranged, magic, skill) {
    if (!on()) {
      return;
    }
    let t = U2O.get(tgt),
      a = U2O.get(att);
    if (!t || !t.root.isConnected) {
      return;
    }
    let here = a && a.root.isConnected,
      left = here ? leftOf(t, a) : !t.root.classList.contains("hero");
    if (crit) {
      t.critAt = performance.now();
    }
    if (here && !ranged && !magic && !recent(a, "swing", 350)) {
      onUnit(a, a.root.classList.contains("hero") ? "slash" : "claw", {
        flip: !left,
      });
    }
    if (recent(t, "hit", 140)) {
      return;
    }
    let h = crit
      ? ["crit", "feet", PAL.crit]
      : (HIT[elemOf(att, skill, magic)] ?? (magic ? ["pop", "feet"] : skill ? ["blunt", "feet"] : ["hit", "feet"]));
    onUnit(t, h[0], {
      anchor: h[1],
      palette: h[2],
      o: h[3],
      flip: !left,
    });
  }
  /* a miss: the word, and the target sways away from the attacker and back */
  function miss(att, tgt) {
    let t = U2O.get(tgt);
    if (!on() || !t?.root.isConnected || recent(t, "miss", 300)) {
      return;
    }
    floatNum(t, 0, "Miss");
    let a = U2O.get(att),
      d = (a?.root.isConnected ? leftOf(t, a) : t.root.classList.contains("hero")) ? 1 : -1;
    t.spr.animate(
      [
        {
          translate: "0 0",
          rotate: "0deg",
        },
        {
          translate: `${d * 32}% -5%`,
          rotate: `${d * 13}deg`,
          offset: 0.3,
        },
        {
          translate: `${d * 24}% 0`,
          rotate: `${d * 9}deg`,
          offset: 0.55,
        },
        {
          translate: `${-d * 6}% 0`,
          rotate: `${-d * 3}deg`,
          offset: 0.8,
        },
        {
          translate: "0 0",
          rotate: "0deg",
        },
      ],
      {
        duration: 460,
        easing: "ease-out",
      },
    );
  }
  /* the words are wide: at the edge of the field the picture slides inwards so they are not cut off */
  function inField(o, i) {
    let f = o.root.closest(".bf");
    if (!i || !f) {
      return;
    }
    let B = f.getBoundingClientRect(),
      r = o.spr.getBoundingClientRect(),
      x = r.left + r.width / 2,
      half = B.width * 0.23;
    i.cv.style.marginLeft = Math.min(B.right - half, Math.max(B.left + half, x)) - x + "px";
  }
  /* health gained: lifesteal = red drops fly from the victim, regeneration = small green crosses, any other healing = the ring of light */
  function gain(u, kind, n, from) {
    let o = U2O.get(u);
    if (!(n > 0) || !on() || !o?.root.isConnected) {
      return;
    }
    o.known = (o.known ?? 0) + n;
    if (kind === "heal") {
      if (!recent(o, "heal", 1500)) {
        onUnit(o, "heal");
      }
    } else if (kind === "regen") {
      if (!recent(o, "regen", 1200)) {
        for (let k = 0; k < 4; k++) {
          let e = document.createElement("i");
          e.className = "regen";
          e.style.cssText = `left:${[8, 64, 30, 82][k]}%;top:${[62, 48, 30, 72][k]}%;animation-delay:${k * 110}ms`;
          o.spr.appendChild(e);
          e.addEventListener("animationend", () => e.remove());
        }
      }
    } else {
      drain(o, U2O.get(from));
    }
  }
  function drain(o, v) {
    let f = o.root.closest(".bf");
    if (!f || !v?.root.isConnected || recent(o, "steal", 300)) {
      return;
    }
    let B = f.getBoundingClientRect(),
      mid = (x) => {
        let r = x.spr.getBoundingClientRect();
        return [r.left + r.width / 2 - B.left - f.clientLeft, r.top + r.height * 0.55 - B.top - f.clientTop, r.width];
      },
      [x0, y0, w] = mid(v),
      [x1, y1, w1] = mid(o);
    for (let k = 0; k < 7; k++) {
      let e = document.createElement("i"),
        sp = (((k * 0.618) % 1) - 0.5) * w * 0.6,
        up = w * (0.35 + (k % 3) * 0.25);
      e.className = "drain";
      e.style.cssText = `left:${x0}px;top:${y0 + (((k * 0.382) % 1) - 0.5) * w * 0.5}px;width:${w * (k % 2 ? 0.09 : 0.13)}px`;
      f.appendChild(e);
      e.animate(
        [
          {
            transform: `translate(${sp}px,0) scale(.4)`,
            opacity: 0,
          },
          {
            transform: `translate(${sp}px,${-w * 0.12}px) scale(1)`,
            opacity: 1,
            offset: 0.2,
          },
          {
            transform: `translate(${(x1 - x0) * 0.55}px,${(y1 - y0) * 0.5 - up}px) scale(1)`,
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(.5)`,
            opacity: 0.9,
          },
        ],
        {
          duration: 560,
          delay: k * 45,
          easing: "ease-in",
          fill: "backwards",
        },
      ).onfinish = () => e.remove();
    }
    o.spr.animate(
      [
        {
          filter: "none",
        },
        {
          filter: "drop-shadow(0 0 5px #ff2a3c) brightness(1.25)",
        },
        {
          filter: "none",
        },
      ],
      {
        duration: 420,
        delay: 520,
      },
    );
  }
  function unit(o, u, d) {
    let known = o.known ?? 0;
    o.known = 0;
    if (!on() || u.hp <= 0) {
      for (let k in o.sl) {
        stop(o.sl[k]);
      }
      return void ((o.sl = {}), (o.blk = 0));
    }
    if (d - known > 0 && o.last > 0 && !recent(o, "heal", 1500)) {
      onUnit(o, "heal");
    }
    if (o.lv != null && u.level > o.lv) {
      inField(o, onUnit(o, "levelUp"));
    }
    o.lv = u.level;
    let types = [...u.neg, ...u.pos].map((e) => e.type),
      has = (k) => types.some((t) => t.includes(k)),
      want = [TINT.find((x) => has(x[0]))?.[1], MARK.find((x) => has(x[0]))?.[1], has("EXALT") && "shield"].filter(
        Boolean,
      ),
      sl = o.sl ?? (o.sl = {});
    for (let k in sl) {
      if (!want.includes(k)) {
        stop(sl[k]);
        delete sl[k];
      }
    }
    for (let k of want) {
      if (!(sl[k] && live.has(sl[k]))) {
        sl[k] = onUnit(
          o,
          k,
          k === "petrified"
            ? {
                hold: 2.9,
              }
            : {},
        );
      }
    }
    if (has("DEFENSIVE_STANCE")) {
      if (!o.blk) {
        o.blk = 1;
        onUnit(o, "block", {
          flip: o.root.classList.contains("hero"),
        });
      }
    } else {
      o.blk = 0;
    }
  }
  /* a foe that falls: small lights rise from where its body was */
  function soul(o) {
    let img = o.spr.querySelector("img"),
      act = on() && img && actorOf(img, false);
    if (!act) {
      return;
    }
    let { w, h, data } = act.mask,
      px = [];
    data.forEach((v, i) => v && px.push(i));
    for (let k = 0; k < 18; k++) {
      let i = px[Math.floor(((k + 0.5) * px.length) / 18)],
        r = (k * 0.618) % 1,
        e = document.createElement("i");
      e.className = "soul" + (r > 0.5 ? " big" : "");
      e.style.cssText = `left:${((act.at[0] - w / 2 + (i % w)) / 34) * 100}%;top:${((act.at[1] - h + Math.floor(i / w)) / 34) * 100}%;animation-delay:${Math.round(r * 320)}ms;--sw:${k % 2 ? 90 : -90}%`;
      o.spr.appendChild(e);
      e.addEventListener("animationend", () => e.remove());
    }
  }
  const death = (o) =>
    o.root.classList.contains("foe")
      ? soul(o)
      : onUnit(o, "poof", {
          anchor: "feet",
        });
  function cast(o) {
    if (!on()) {
      return;
    }
    let e = document.createElement("i");
    e.className = "pillar";
    o.spr.appendChild(e);
    e.addEventListener("animationend", () => e.remove());
  }
  /* A unit that left the field dead (a foe, a minion) stays where it stood for a moment, so its hit and smoke are seen. */
  function leave(field, gone) {
    let box = field.getBoundingClientRect(),
      dead = gone.map(
        (o) =>
          on() &&
          o.last > 0 &&
          o.u.hp <= 0 &&
          o.root.isConnected && {
            o,
            r: o.root.getBoundingClientRect(),
            us: getComputedStyle(o.root).getPropertyValue("--us"),
          },
      );
    for (let o of gone) {
      o.root.remove();
    }
    for (let g of dead) {
      if (!g) {
        continue;
      }
      let { o, r, us } = g,
        el = o.root;
      el.classList.add("fall");
      Object.assign(el.style, {
        bottom: "auto",
        zIndex: "",
        left: r.left - box.left - field.clientLeft + "px",
        top: r.top - box.top - field.clientTop + "px",
        width: r.width + "px",
      });
      el.style.setProperty("--us", us || "1");
      delete el.dataset.open;
      field.appendChild(el);
      unit(o, o.u, 0);
      floatNum(o, -o.last);
      death(o);
      o.spr.querySelector("img")?.animate(
        el.classList.contains("foe")
          ? [
              {
                opacity: 1,
                translate: "0 0",
              },
              {
                opacity: 0,
                translate: "0 -5%",
              },
            ]
          : [
              {
                opacity: 1,
              },
              {
                opacity: 1,
                offset: 0.25,
              },
              {
                opacity: 0,
              },
            ],
        {
          duration: el.classList.contains("foe") ? 550 : 800,
          fill: "forwards",
        },
      );
      setTimeout(() => el.remove(), 1500);
    }
  }
  /* the new lines: a companion lunges with its bite; a mirage is a pale copy that steps forward */
  function bite(u) {
    let o = U2O.get(u),
      p = on() && o?.root.isConnected && o.spr.querySelector(".pal");
    if (p) {
      p.animate(
        [
          {
            translate: "0 0",
          },
          {
            translate: "-40% -8%",
            offset: 0.4,
          },
          {
            translate: "0 0",
          },
        ],
        {
          duration: 380,
          easing: "ease-out",
        },
      );
    }
  }
  function mirage(u) {
    let o = U2O.get(u),
      img = on() && o?.root.isConnected && o.spr.querySelector("img");
    if (!img || recent(o, "mirage", 300)) {
      return;
    }
    let g = img.cloneNode();
    g.className = "ghost";
    o.spr.appendChild(g);
    g.animate(
      [
        {
          translate: "0 0",
          opacity: 0.75,
        },
        {
          translate: "-45% 0",
          opacity: 0,
        },
      ],
      {
        duration: 420,
        delay: 140,
        easing: "ease-out",
        fill: "backwards",
      },
    ).onfinish = () => g.remove();
  }
  return {
    U2O,
    bite,
    mirage,
    on,
    hit,
    miss,
    gain,
    unit,
    cast,
    leave,
    death,
  };
})();
HOOK.hit = SFX.hit;
HOOK.miss = SFX.miss;
HOOK.gain = SFX.gain;
HOOK.bite = SFX.bite;
HOOK.mirage = SFX.mirage;
