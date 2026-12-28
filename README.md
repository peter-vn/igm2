# Idle Guild Master (web) — multi-file build

Since 1.1.0 the game is split so that an update only downloads the small page:

| File | Purpose |
|---|---|
| `index.html` | the game code (small, changes with every update) |
| `data-xxxxxxxx.json` | game data (the name changes only when the data changes) |
| `img/sprites-xxxxxxxx.wasm` + `img/sprites-xxxxxxxx.json` | all original pictures in one pack + its index |
| `fx-xxxxxxxx.js` | battle effect drawing code (pixelfx, MIT: see `LICENSE-pixelfx.txt`) |
| `sw.js` | offline cache: the data and pictures are kept by the browser, the page is refreshed from the network |
| `manifest.webmanifest`, `icon-*.png` | name and icon for "Add to Home Screen" |
| `.nojekyll` | GitHub Pages only |
| `src/` | the source: edit here, never in `index.html`, `sw.js` or `data-*.json` |

## Change the game
1. Edit the files in `src/`: `js/` (code), `css/` (styles), `data/` (heroes, items, enemies, texts), `page.html` and `sw.js` (templates). Files in `js/` and `css/` are joined in the order of their numbers and share one scope.
2. Run `node src/build.mjs` (needs Node.js 18 or newer and internet the first time). It writes `index.html`, `sw.js` and `data-*.json`.
3. Commit `src/` together with the built files.

## Upload to the repository (Cloudflare or GitHub Pages)
1. Unzip, then upload EVERYTHING to the root of the `main` branch, including the `img` folder (drag the whole folder content into "Add file > Upload files").
2. Files with a new name (`data-….json`, `img/sprites-…`) are added next to the old ones. The old ones are no longer used: you can delete the older `data-*.json` and `img/sprites-*` files that are not in this zip (optional, they only take space).
3. Check the version in Help.
