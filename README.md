# The Blank Map (web)

An idle guild game about drawing an island that someone erased. It uses the game systems of the `igm` repository (1.6.7) with a new story, new names and six gear slots per hero.

Everything is static files, no server and no account:

| File | Purpose |
|---|---|
| `index.html` | the game code (small, changes with every update) |
| `data-xxxxxxxx.json` | game data (the name changes only when the data changes) |
| `img/sprites-xxxxxxxx.wasm` + `img/sprites-xxxxxxxx.json` | all pictures in one pack + its index |
| `fx-xxxxxxxx.js` | battle effect drawing code (pixelfx, MIT: see `LICENSE-pixelfx.txt`) |
| `sw.js` | offline cache: the data and pictures are kept by the browser, the page is refreshed from the network |
| `manifest.webmanifest`, `icon-*.png` | name and icon for "Add to Home Screen" |
| `_headers` | cache rules for Cloudflare |
| `src/` | the source: edit here, never in `index.html`, `sw.js` or `data-*.json` |

## Change the game
1. Edit the files in `src/`: `js/` (code), `css/` (styles), `data/` (heroes, items, enemies, texts), `page.html` and `sw.js` (templates). Files in `js/` and `css/` are joined in the order of their numbers and share one scope.
2. Run `node src/build.mjs` (needs Node.js 18 or newer and internet the first time). It writes `index.html`, `sw.js` and `data-*.json`.
3. Commit `src/` together with the built files.

## Upload to the repository (Cloudflare or GitHub Pages)
1. Unzip, then upload EVERYTHING to the root of the `main` branch, including the `img` folder (drag the whole folder content into "Add file > Upload files").
2. Files with a new name (`data-….json`, `img/sprites-…`) are added next to the old ones. The old ones are no longer used: you can delete the older `data-*.json` and `img/sprites-*` files that are not in this zip (optional, they only take space).
3. Check the version in Help.
