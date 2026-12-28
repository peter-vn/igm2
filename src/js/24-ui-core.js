var $ = (s, r = document) => r.querySelector(s);
var $$ = (s, r = document) => [...r.querySelectorAll(s)];
var esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
      })[c],
  );
var fmt = (n) =>
  n >= 1e9
    ? (n / 1e9).toFixed(1) + "B"
    : n >= 1e6
      ? (n / 1e6).toFixed(1) + "M"
      : n >= 1e4
        ? (n / 1e3).toFixed(1) + "k"
        : String(Math.trunc(n));
var dur = (s) => {
  s = Math.max(0, Math.trunc(s));
  let h = Math.trunc(s / 3600),
    m = Math.trunc((s % 3600) / 60),
    x = s % 60;
  return h ? `${h}g${String(m).padStart(2, "0")}p` : m ? `${m}p${String(x).padStart(2, "0")}s` : `${x}s`;
};
var title = (k) =>
  String(k)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
var ctx = {
  game: null,
  tab: "hq",
};
var SET_DEF = {
  confirmUpgrade: true,
  sellAmt: "MAX",
  craftAmt: "MAX",
  confirmRetreat: true,
  confirmSwap: true,
  openDungeon: true,
  verbose: true,
  colorblind: false,
  fx: true,
};
var loadSet = () => {
  try {
    return {
      ...SET_DEF,
      ...JSON.parse(localStorage.getItem("blank_map_settings") ?? "{}"),
    };
  } catch {
    return {
      ...SET_DEF,
    };
  }
};
var set = loadSet();
var saveSet = () => {
  try {
    localStorage.setItem("blank_map_settings", JSON.stringify(set));
  } catch {}
  document.body.classList.toggle("cb", set.colorblind);
};
var ui = {
  sel: {},
  pet: {},
  ds: "enemies",
  q: "",
  sort: null,
  sortDir: 1,
  sellQty: {},
};
var blobOk =
  typeof URL < "u" && typeof URL.createObjectURL == "function" && typeof Blob < "u" && typeof atob == "function";
var blobCache = {};
function toBlob(src) {
  let m = /^data:([^;,]+);base64,(.*)$/s.exec(src);
  if (!m) {
    return src;
  }
  try {
    let bin = atob(m[2]),
      u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      u8[i] = bin.charCodeAt(i);
    }
    return URL.createObjectURL(
      new Blob([u8], {
        type: m[1],
      }),
    );
  } catch {
    return src;
  }
}
function fromPack(k) {
  let P = globalThis.__PACK,
    e = P?.idx[k];
  if (e) {
    return URL.createObjectURL(
      new Blob([new Uint8Array(P.buf, e[0], e[1])], {
        type: e[2],
      }),
    );
  }
}
var hasImg = (k) => typeof k == "string" && !!(globalThis.__IMG?.[k] ?? globalThis.__PACK?.idx[k]);
var IMG_PROXY = new Proxy(
  {},
  {
    get(_, k) {
      if (!hasImg(k)) {
        return;
      }
      if (blobCache[k]) {
        return blobCache[k];
      }
      if (globalThis.__PACK) {
        return (blobCache[k] = fromPack(k));
      }
      let src = globalThis.__IMG[k];
      return (blobCache[k] = blobOk ? toBlob(src) : src);
    },
  },
);
var IMGS = () => IMG_PROXY;
function checkBlobImages(onFail) {
  if (!blobOk || typeof Image > "u" || globalThis.__PACK) {
    return;
  }
  let k = Object.keys(globalThis.__IMG ?? {})[0];
  if (!k) {
    return;
  }
  let im = new Image();
  im.onerror = () => {
    blobOk = false;
    for (let x of Object.keys(blobCache)) {
      try {
        URL.revokeObjectURL(blobCache[x]);
      } catch {}
      delete blobCache[x];
    }
    onFail?.();
  };
  im.src = IMG_PROXY[k];
}
var pic = (name, cls = "") => (IMGS()[name] ? `<img class="${cls}" src="${IMGS()[name]}" alt="">` : "");
function sprite(image, label) {
  let hue = [...String(image ?? label)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7),
    letter = esc((label ?? "?").slice(0, 1).toUpperCase()),
    src = IMGS()[image];
  return src
    ? `<span class="sp-img"><img src="${src}" alt=""></span>`
    : `<span class="sp-img" style="background:hsl(${hue} 40% 32%)">${letter}</span>`;
}
var bar = (kind, pct) =>
  `<div class="bar ${kind}${kind === "hp" && pct < 30 ? " low" : ""}"><i style="${kind === "act" ? `transform:scaleX(${Math.max(0, Math.min(100, pct)) / 100})` : `width:${Math.max(0, Math.min(100, pct))}%`}"></i></div>`;
function toast(msg, err = false) {
  let t = $("#toast");
  t.textContent = msg;
  t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.className = "toast"), Math.min(7e3, 2200 + msg.length * 45));
}
function ask(msg, yes, ok2 = "YES", title2 = "CONFIRM") {
  let o = document.createElement("div");
  o.className = "cfm";
  o.innerHTML = `<div class="cfm-box"><h2>${esc(title2)}</h2><p>${esc(msg)}</p><div class="cfm-act"><button class="tx" data-no="1">NO</button><button class="tx orange" data-yes="1">${esc(ok2)}</button></div></div>`;
  o.addEventListener("click", (e) => {
    let t = e.target;
    if (t.closest("[data-yes]")) {
      o.remove();
      yes();
    } else if (t === o || t.closest("[data-no]")) {
      o.remove();
    }
  });
  document.body.appendChild(o);
}
function info(msg, title2 = "") {
  let o = document.createElement("div");
  o.className = "cfm";
  o.innerHTML = `<div class="cfm-box">${title2 ? `<h2>${esc(title2)}</h2>` : ""}<p>${esc(msg)}</p><div class="cfm-act"><button class="tx" data-no="1">${esc(S2("close") || "CLOSE")}</button></div></div>`;
  o.addEventListener("click", (e) => {
    if (e.target === o || e.target.closest("[data-no]")) {
      o.remove();
    }
  });
  document.body.appendChild(o);
}
function gemAsk(title2, msg, cost, yes) {
  let o = document.createElement("div");
  o.className = "cfm";
  let poor = (ctx.game?.gems ?? 0) < cost;
  o.innerHTML = `<div class="cfm-box o-gemask"><h2>${esc(title2)}</h2><p>${esc(msg)}</p><button class="o-box o-brass o-gemconf" data-yes="1"><b>${cost}</b>${pic("gem")}</button>${poor ? `<p class="o-fail"><b>${esc(S2("error_not_enough_gems"))}</b></p>` : ""}<div class="cfm-act"><button class="tx" data-no="1">${esc(S2("cancel"))}</button></div></div>`;
  o.addEventListener("click", (e) => {
    let t = e.target;
    if (t.closest("[data-yes]")) {
      if (poor) {
        return;
      }
      o.remove();
      yes();
    } else if (t === o || t.closest("[data-no]")) {
      o.remove();
    }
  });
  document.body.appendChild(o);
}
function morph(el, html) {
  let t = document.createElement("div");
  t.innerHTML = html;
  patchKids(el, t);
}
var keyOf = (n) => {
  if (n.nodeType !== 1) {
    return null;
  }
  let d = n.dataset,
    id = d.id ?? d.adv ?? d.i ?? d.idx ?? d.key;
  return id == null ? null : n.nodeName + "|" + (d.open ?? d.act ?? "") + "|" + (d.kind ?? "") + "|" + id;
};
function keyedKids(a, b) {
  let an = [...a.childNodes],
    bn = [...b.childNodes];
  if (an.length < 2 && bn.length < 2) {
    return false;
  }
  let ak = an.map(keyOf),
    bk = bn.map(keyOf);
  if (
    ak.some((k) => k == null) ||
    bk.some((k) => k == null) ||
    new Set(ak).size !== ak.length ||
    new Set(bk).size !== bk.length
  ) {
    return false;
  }
  let old = new Map(ak.map((k, i) => [k, an[i]])),
    ref = a.firstChild;
  bn.forEach((y, i) => {
    let x = old.get(bk[i]);
    if (x) {
      old.delete(bk[i]);
      patchAttrs(x, y);
      patchKids(x, y);
      if (x !== ref) {
        a.insertBefore(x, ref);
      } else {
        ref = ref.nextSibling;
      }
    } else {
      a.insertBefore(y, ref);
    }
  });
  for (let x of old.values()) {
    if (x.parentNode === a) {
      a.removeChild(x);
    }
  }
  return true;
}
function patchKids(a, b) {
  if (keyedKids(a, b)) {
    return;
  }
  let an = [...a.childNodes],
    bn = [...b.childNodes];
  for (let i = 0, n = Math.max(an.length, bn.length); i < n; i++) {
    let x = an[i],
      y = bn[i];
    if (y) {
      if (x) {
        if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) {
          a.replaceChild(y, x);
        } else if (x.nodeType !== 1) {
          if (x.nodeValue !== y.nodeValue) {
            x.nodeValue = y.nodeValue;
          }
        } else {
          patchAttrs(x, y);
          patchKids(x, y);
        }
      } else {
        a.appendChild(y);
      }
    } else {
      a.removeChild(x);
    }
  }
}
var pctOf = (st) => {
  let m = /width:\s*([\d.]+)%/.exec(st ?? "");
  return m ? Number(m[1]) : null;
};
function patchAttrs(x, y) {
  for (let { name } of [...x.attributes]) {
    if (!y.hasAttribute(name)) {
      x.removeAttribute(name);
    }
  }
  for (let { name, value } of [...y.attributes]) {
    let old = x.getAttribute(name);
    if (old !== value) {
      if (name === "style" && x.parentNode?.classList?.contains("bar")) {
        let o = pctOf(old),
          n = pctOf(value);
        if (o != null && n != null && n < o) {
          x.classList.add("nt");
          x.setAttribute(name, value);
          x.offsetWidth;
          x.classList.remove("nt");
          continue;
        }
      }
      x.setAttribute(name, value);
    }
  }
  if (x.nodeName === "INPUT") {
    if (x.checked !== y.hasAttribute("checked")) {
      x.checked = y.hasAttribute("checked");
    }
    if (document.activeElement !== x && x.value !== (y.getAttribute("value") ?? "")) {
      x.value = y.getAttribute("value") ?? "";
    }
  } else if (x.nodeName === "OPTION") {
    x.selected = y.hasAttribute("selected");
  }
}
