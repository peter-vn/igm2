// Builds the game from src/ into the repository root. Usage: node src/build.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";

const SRC = new URL("./", import.meta.url);
const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, SRC), "utf8");
const list = (dir) => readdirSync(new URL(dir, SRC)).filter((f) => !f.startsWith(".")).sort();
const join = (dir) => list(dir).map((f) => read(dir + f)).join("");
const hash = (text) => createHash("md5").update(text).digest("hex").slice(0, 8);
const only = (dir, pattern) => {
  const found = readdirSync(new URL(dir, ROOT)).filter((f) => pattern.test(f));
  if (found.length !== 1) throw new Error(`Expected one file for ${pattern} in ${dir}, found ${found.length}`);
  return found[0];
};
const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);

const DATA_KEYS = ["skills", "enemies", "adventurers", "items", "areas", "status_effects", "end_of_turn_actions", "recipes", "potion_drinkers", "strings", "doctrines", "quests", "merchant_tables", "pets", "vectors"];
const dataText = JSON.stringify(Object.fromEntries(DATA_KEYS.map((key) => [key, JSON.parse(read(`data/${key}.json`))])));
const data = `data-${hash(dataText)}.json`;

const atlas = "img/" + only("img/", /^sprites-\w{8}\.json$/);
const pack = JSON.parse(readFileSync(new URL(atlas, ROOT), "utf8")).pack;
const fx = only("./", /^fx-\w{8}\.js$/);

const js = execFileSync("npx", ["-y", "esbuild@0.25.12", "--minify-whitespace", "--minify-syntax", "--charset=utf8", "--target=es2020", "--line-limit=150000"], {
  input: `(() => {\n${join("js/")}})();\n`,
  encoding: "utf8",
  maxBuffer: 1 << 26,
});

const page = fill(read("page.html"), { css: join("css/"), js: "\n" + js, data, atlas, pack, fx });
const sw = fill(read("sw.js"), { page: hash(page), data, atlas, pack, fx });

for (const old of readdirSync(ROOT)) {
  if (/^data-\w{8}\.json$/.test(old) && old !== data) unlinkSync(new URL(old, ROOT));
}
writeFileSync(new URL(data, ROOT), dataText);
writeFileSync(new URL("index.html", ROOT), page);
writeFileSync(new URL("sw.js", ROOT), sw);
console.log(`built index.html (${page.length} characters), ${data}`);
