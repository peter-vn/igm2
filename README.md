# Idle Lanternkeep (web)

A small idle RPG that runs in the browser: hire adventurers, send them into dungeons and raids, craft, trade, promote. Everything is static files, no server and no account.

| File | Purpose |
|---|---|
| `index.html` | the game code (changes with every update) |
| `data-xxxxxxxx.json` | game data: classes, skills, enemies, items, areas, texts (the name changes only when the data changes) |
| `img/sprites-xxxxxxxx.wasm` + `img/sprites-xxxxxxxx.json` | all pictures in one pack + its index (temporary sprites, to be replaced) |
| `sw.js` | offline cache |
| `manifest.webmanifest`, `icon-*.png` | name and icon for "Add to Home Screen" |

Version 2.0.0 is a new game on the same engine: new world, classes, skills, monsters, items, formulas and economy. It uses its own save, so a save of version 1.x is not read and not deleted. Version 1.5.9 is kept on the branch `v1.5.9-backup`.

To publish, put all files at the root of the `main` branch (GitHub Pages or Cloudflare Pages). The version number is in Help.
