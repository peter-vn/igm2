var D = {
  doc: {
    abilities: {},
    doctrines: {},
  },
  strings: {},
  skills: {},
  enemies: {},
  advs: {},
  items: {},
  recipes: {},
  areas: {},
  status: {},
  eot: {},
  traits: {},
  potion: null,
};
function setData(raw) {
  let by = (arr, k = "id") => Object.fromEntries(arr.map((x) => [x[k], x]));
  D.skills = by(raw.skills, "key");
  D.enemies = by(raw.enemies);
  D.advs = by(raw.adventurers);
  D.items = by(raw.items);
  D.areas = by(raw.areas);
  D.status = by(raw.status_effects, "key");
  D.eot = by(raw.end_of_turn_actions, "key");
  D.recipes = by(raw.recipes, "result");
  D.potion = raw.potion_drinkers;
  D.strings = raw.strings ?? {};
  LOG_KIND.clear();
  for (let [k, kind] of Object.entries(LOG_TYPES)) {
    if (D.strings[k]) {
      LOG_KIND.set(norm(D.strings[k]), kind);
    }
  }
  D.quests = raw.quests ?? [];
  D.pets = raw.pets ?? {};
  setMerchantTables(raw.merchant_tables);
  D.doc = raw.doctrines ?? {
    abilities: {},
    doctrines: {},
  };
  D.vec = raw.vectors ?? {};
  return D;
}
var FIRST_NAMES = [
  "Abel",
  "Bram",
  "Cora",
  "Dara",
  "Edda",
  "Finn",
  "Greta",
  "Hob",
  "Ines",
  "Jory",
  "Kit",
  "Lena",
  "Milo",
  "Nell",
  "Otis",
  "Petra",
  "Quill",
  "Rosa",
  "Sten",
  "Tilda",
];
var LAST_NAMES = [
  "Ashby",
  "Barley",
  "Coble",
  "Drift",
  "Ember",
  "Fallow",
  "Garrow",
  "Hollis",
  "Inkwell",
  "Juniper",
  "Kettle",
  "Larch",
  "Marlow",
  "Nettle",
  "Oakes",
  "Penn",
  "Quarry",
  "Reed",
  "Saltmarsh",
  "Thorne",
];
var nameSeq = 0;
var takenNames = () => new Set();
var setNameSource = (fn) => {
  takenNames = fn;
};
var getNameSeq = () => nameSeq;
var setNameSeq = (n) => {
  nameSeq = Number.isFinite(n) ? n : 0;
};
function randomName() {
  let taken = takenNames(),
    name = "";
  for (let i = 0; i < 200; i++) {
    name = `${FIRST_NAMES[Math.floor(Math.random() * 20)]} ${LAST_NAMES[Math.floor(Math.random() * 20)]}`;
    if (!taken.has(name)) return name;
  }
  let n = nameSeq++;
  for (
    let i = 0;
    i < 400 &&
    ((name = `${FIRST_NAMES[(n + i) % 20]} ${LAST_NAMES[(Math.floor((n + i) / 20) + (n + i)) % 20]}`),
    !!taken.has(name));
    i++, nameSeq++
  ) {}
  return name;
}
