var DEL = "\0";
var isObj = (v) => v && typeof v == "object" && !Array.isArray(v);
function saveDiff(a, b) {
  if (!isObj(a) || !isObj(b)) {
    return JSON.stringify(a) === JSON.stringify(b) ? undefined : a;
  }
  let o = {};
  for (let k of Object.keys(a)) {
    let d = saveDiff(a[k], b[k]);
    if (d !== undefined) {
      o[k] = d;
    }
  }
  for (let k of Object.keys(b)) {
    if (!(k in a)) {
      o[k] = DEL;
    }
  }
  return Object.keys(o).length ? o : undefined;
}
function saveMerge(b, d) {
  if (!isObj(d) || !isObj(b)) {
    return d;
  }
  let o = {
    ...b,
  };
  for (let k of Object.keys(d)) {
    if (d[k] === DEL) {
      delete o[k];
    } else {
      o[k] = saveMerge(b[k], d[k]);
    }
  }
  return o;
}
var TPL_PATHS = [["advs"], ["tavern", "guests"]];
function tplArrays(d, base, enc) {
  let tpl = heroTpl(),
    o = {
      ...d,
    };
  for (let path of TPL_PATHS) {
    let parent =
        path.length === 1
          ? o
          : (o[path[0]] = isObj(o[path[0]])
              ? {
                  ...o[path[0]],
                }
              : o[path[0]]),
      k = path[path.length - 1];
    if (isObj(parent) && Array.isArray(parent[k])) {
      parent[k] = parent[k].map((e) =>
        enc ? nickCode(saveDiff(e, tpl) ?? {}, true) : saveMerge(tpl, nickCode(e, false)),
      );
    }
  }
  return o;
}
var SET_KEYS = ["seen", "seenEnemies", "seenDrops"];
function setsCode(o, enc) {
  let r = {
      ...o,
    },
    { list, idx } = idTable();
  for (let k of SET_KEYS) {
    let v = r[k];
    if (
      enc &&
      Array.isArray(v) &&
      v.length &&
      v.every((w) => typeof w == "string" && w.startsWith("~") && idx.has(list[parseInt(w.slice(1), 36)]))
    ) {
      let n = v.map((w) => parseInt(w.slice(1), 36)).sort((a, b) => a - b);
      r[k] = {
        _d: n.map((x, i) => (i ? x - n[i - 1] : x)),
      };
    } else if (!enc && isObj(v) && Array.isArray(v._d)) {
      let t = 0;
      r[k] = v._d.map((x) => "~" + (t += x).toString(36));
    }
  }
  return r;
}
function nickCode(e, enc) {
  if (!isObj(e)) {
    return e;
  }
  if (enc && typeof e.nick == "string") {
    let [f, l, ...rest] = e.nick.split(" "),
      i = FIRST_NAMES.indexOf(f),
      j = LAST_NAMES.indexOf(l);
    if (!rest.length && i >= 0 && j >= 0) {
      return {
        ...e,
        nick: i * 20 + j,
      };
    }
  } else if (!enc && typeof e.nick == "number") {
    return {
      ...e,
      nick: `${FIRST_NAMES[Math.floor(e.nick / 20)]} ${LAST_NAMES[e.nick % 20]}`,
    };
  }
  return e;
}
var _ids = null;
function idTable() {
  if (_ids) {
    return _ids;
  }
  let list = [];
  for (let t of ["items", "advs", "areas", "enemies", "pets"]) {
    if (D[t]) {
      list.push(...Object.keys(D[t]));
    }
  }
  return (_ids = {
    list,
    idx: new Map(list.map((w, i) => [w, i])),
  });
}
function tokIds(x, enc) {
  let { list, idx } = idTable(),
    tok = (w) =>
      enc
        ? idx.has(w)
          ? "~" + idx.get(w).toString(36)
          : w.startsWith("~")
            ? "~" + w
            : w
        : w.startsWith("~~")
          ? w.slice(1)
          : w.startsWith("~")
            ? list[parseInt(w.slice(1), 36)]
            : w,
    walk = (v) => {
      if (typeof v == "string") {
        return tok(v);
      }
      if (Array.isArray(v)) {
        return v.map(walk);
      }
      if (isObj(v)) {
        let r = {};
        for (let [k, val] of Object.entries(v)) {
          r[tok(k)] = walk(val);
        }
        return r;
      }
      return v;
    };
  return walk(x);
}
var _tpl = null;
function heroTpl() {
  if (!_tpl) {
    let g = new Game(null),
      a = makeAdv("Footman", {
        id: 0,
        level: 1,
        weapon: "Spade",
      });
    a.nick = "";
    a.hp = maxHp(a);
    _tpl = JSON.stringify(g.serializeAdv(a));
  }
  return JSON.parse(_tpl);
}
var _base = null;
function baseSave() {
  if (_base) {
    return JSON.parse(_base);
  }
  let R = Math.random,
    s = 1;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    let o = new Game(null).serialize();
    o.lastAccess = 0;
    o.lastDay = "";
    o.lastWeek = 0;
    _base = JSON.stringify(o);
  } finally {
    Math.random = R;
  }
  return JSON.parse(_base);
}
async function deflateB64(text) {
  let buf = await new Response(
      new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw")),
    ).arrayBuffer(),
    bin = "";
  for (let b of new Uint8Array(buf)) {
    bin += String.fromCharCode(b);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function inflateB64(t) {
  let b64 = t.replace(/-/g, "+").replace(/_/g, "/"),
    bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new Response(
    new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw")),
  ).text();
}
