var F = (k, ...a) => {
  let i = 0;
  return String(T(k))
    .replace(/^"|"$/g, "")
    .replace(/%[sd]/g, () => String(a[i++] ?? ""));
};
var norm = (m) =>
  String(m)
    .replace(/^"([\s\S]*)"$/, "$1")
    .replace(/%%/g, "%");
var LOG_KIND = new Map();
var fxDesc = (fx) => D.status?.[fx.type]?.desc ?? fx.type;
var T = (k) => String(D.strings?.[k] ?? k);
var rnd = Math.random;
var uround = (d) => Math.trunc(d + 1e-4);
var snake = (id) =>
  String(id)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase();
var TRAP_TEXT = {
  BlackwaterPort: [
    "log_blackwater_port_finding_2",
    "log_blackwater_port_finding_3",
    "log_blackwater_port_finding_4",
    "log_blackwater_port_finding_5",
  ],
  EnchantedForest: ["log_enchanted_forest_finding_3"],
  EternalBattlefield: ["log_eternal_battlefield_finding_1", "log_eternal_battlefield_finding_2"],
  FrostbitePeaks: ["log_frostbite_peaks_finding_2"],
  TheGoldenCity: ["log_the_golden_city_finding_3"],
  TheSouthernGrove: ["log_the_southern_grove_finding_1", "log_the_southern_grove_finding_2"],
};
var nameOf = (u) => u.def.name;
