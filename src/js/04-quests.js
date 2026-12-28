var DOCTRINES = ["Affliction", "Control", "Fortitude", "Grace", "Illusion", "Knowledge", "Ruin", "War"];
var KING_REWARD = {
  1: 10,
  2: 20,
  3: 40,
  4: 100,
};
var STAR_REWARD = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
};
var starsToNext = (lv) => lv * 3 + 4;
var MAX_LP = 10;
var POOLS = {
  Affliction: ["vampiricThirst", "fallingApart", "theEnd", "innocence", "softAndFluffy", "tormentor", "delirious"],
  Control: ["smokingHot", "shocking", "slowBurn", "iceBreaker", "regicide", "crystalClear", "laroxianPower"],
  Fortitude: ["heavyArmor", "spiky", "protector", "speedyHare", "clashOfTitans", "unscathed", "godFeared"],
  Grace: ["medic", "lightBringer", "soothingRemedy", "psychiatrist", "andStayDead", "miracle", "darknessWithin"],
  Illusion: ["hitOrMiss", "luckyRoll", "itsATrap", "niceTry", "eldritchHorror", "activeDeterrent", "marathon"],
  Knowledge: ["student", "myopia", "paleontologist", "masterCrafter", "fromHell", "fastLearner", "exorcism"],
  Ruin: ["annihilator", "smartFighter", "criticalHit", "coupDEtat", "botchedRitual", "pulverization", "thalassophobia"],
  War: ["expertDuelist", "warrior", "longMarch", "conqueror", "endlessAgony", "tabulaRasa", "ragingVolcano"],
};
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function rollRarity() {
  let r = rnd();
  return r < 0.7 ? 1 : r < 0.9 ? 2 : r < 0.97 ? 3 : 4;
}
var Quests = class {
  constructor(defs) {
    this.defs = {};
    for (let q of defs) {
      this.defs[q.key] = q;
    }
    this.kings = [];
    this.lp = Object.fromEntries(
      DOCTRINES.map((d) => [
        d,
        {
          level: 0,
          progress: 0,
        },
      ]),
    );
    this.hero = {};
    this.refreshed = false;
    this.seen = false;
    this.lastWeek = 0;
  }
  find(key) {
    return this.kings.find((q) => q.key === key);
  }
  matching(key) {
    return [
      ...this.kings,
      ...Object.values(this.hero)
        .map((h) => h.q)
        .filter(Boolean),
    ].filter((q) => q.key === key);
  }
  add(key, n) {
    if (n > 0) {
      for (let q of this.matching(key)) {
        q.progress += n;
      }
    }
  }
  to(key, v) {
    for (let q of this.matching(key)) {
      if (v > q.progress) {
        q.progress = v;
      }
    }
  }
  target(def, diff) {
    try {
      return Math.max(1, new Function("i", `return Math.trunc(${def.target});`)(diff));
    } catch {
      return 1;
    }
  }
  extract(advs, diff) {
    let pool = shuffle(Object.keys(this.defs).filter((k) => this.defs[k].minDiff <= diff)),
      remove = (k) => {
        let i = pool.indexOf(k);
        if (i >= 0) {
          pool.splice(i, 1);
        }
      };
    this.kings = [];
    for (let i = 0; i < 5 && pool.length; i++) {
      let rarity = rollRarity(),
        key = pool.find((k) => this.defs[k].rarity === rarity) ?? pool[0],
        def = this.defs[key];
      remove(key);
      if (def.cannot) {
        remove(lcFirst(def.cannot));
      }
      this.kings.push({
        key,
        rarity,
        progress: 0,
        target: this.target(def, diff),
      });
    }
    this.kings.sort((a, b) => b.rarity - a.rarity);
    if (advs.length) {
      this.seen = true;
    }
  }
  claim(key) {
    let q = this.find(key);
    if (!q || q.progress < q.target) {
      return null;
    }
    this.kings.splice(this.kings.indexOf(q), 1);
    return {
      gems: KING_REWARD[q.rarity],
    };
  }
  syncHeroes(advs, diff) {
    let ids = new Set(advs.map((a) => String(a.id)));
    for (let k of Object.keys(this.hero)) {
      if (!ids.has(k)) {
        delete this.hero[k];
      }
    }
    for (let a of advs) {
      let d = (a.doctrine?.cls || "").replace("DoctrineOf", "");
      if (!a.ascended || !POOLS[d]) {
        continue;
      }
      let h = (this.hero[a.id] ??= {
        idx: 0,
        doc: d,
        q: null,
      });
      if (h.doc !== d) {
        h.doc = d;
        h.q = null;
      }
      if (this.lp[d].level >= MAX_LP) {
        h.q = null;
        continue;
      }
      if (h.q) {
        continue;
      }
      let pool = POOLS[d];
      for (let t = 0; t < pool.length; t++) {
        let i = (h.idx + t) % pool.length,
          def = this.defs[pool[i]];
        if (!(!def || def.minDiff > diff)) {
          h.idx = i;
          h.q = {
            key: pool[i],
            rarity: def.rarity ?? 1,
            progress: 0,
            target: this.target(def, diff),
          };
          break;
        }
      }
    }
  }
  claimHero(id) {
    let h = this.hero[id];
    if (!h?.q || h.q.progress < h.q.target) {
      return null;
    }
    let s = STAR_REWARD[h.q.rarity] ?? 1,
      stars2 = s,
      l = this.lp[h.doc];
    for (; s > 0 && l.level < MAX_LP;) {
      let need = starsToNext(l.level) - l.progress;
      if (s >= need) {
        s -= need;
        l.level++;
        l.progress = 0;
      } else {
        l.progress += s;
        s = 0;
      }
    }
    h.idx = (h.idx + 1) % POOLS[h.doc].length;
    h.q = null;
    return {
      stars: stars2,
      doctrine: h.doc,
      hero: Number(id),
    };
  }
  serialize() {
    return {
      kings: this.kings,
      lp: this.lp,
      hero: this.hero,
      refreshed: this.refreshed,
      seen: this.seen,
      lastWeek: this.lastWeek,
    };
  }
  load(s) {
    if (s) {
      this.kings = s.kings || [];
      this.lp = {
        ...this.lp,
        ...(s.lp || {}),
      };
      this.hero = s.hero || {};
      Object.values(this.hero).forEach((h) => {
        let l = this.lp[h.doc];
        if (l && h.level != null && (h.level > l.level || (h.level === l.level && h.progress > l.progress))) {
          this.lp[h.doc] = {
            level: h.level,
            progress: h.progress,
          };
        }
        delete h.level;
        delete h.progress;
      });
      this.refreshed = !!s.refreshed;
      this.seen = !!s.seen;
      this.lastWeek = s.lastWeek || 0;
    }
  }
};
var lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
var DUNGEON_ORDER = [
  "EnchantedForest",
  "TheDesert",
  "EternalBattlefield",
  "TheGoldenCity",
  "BlackwaterPort",
  "FrostbitePeaks",
  "ObsidianMines",
  "TheSouthernGrove",
  "BarrenWastelands",
  "HiddenCityOfLarox",
  "LostLands",
];
