# Idle Sunstone (web)

A small idle RPG that runs in the browser: hire heroes, send them into dungeons and raids, craft, trade, promote. Everything is static files, no server and no account.

| File | Purpose |
|---|---|
| `index.html` | the game code (changes with every update) |
| `data-xxxxxxxx.json` | game data: classes, skills, enemies, items, areas, texts (the name changes only when the data changes) |
| `img/sprites-xxxxxxxx.wasm` + `img/sprites-xxxxxxxx.json` | all pictures in one pack + its index (temporary sprites, to be replaced) |
| `fx-xxxxxxxx.js` | battle effects (pixelfx, MIT, see `LICENSE-pixelfx.txt`); the game runs without it |
| `sw.js` | offline cache |
| `manifest.webmanifest`, `icon-*.png` | name and icon for "Add to Home Screen" |

Version 3.2.1 removes the weather and the screen effects (coins, confetti, quest ribbon) and stores the heroes' pictures already turned to face left, so they no longer turn around when an effect plays on them.

Version 3.2.0 is renamed Idle Sunstone and adds effects: hits, critical hits, spells by element, heals, deaths and level ups in battle; burn, poison, freeze, stone, stun, fear, bleed, slow, curse and holy shield on the units. A Sun Stone bar on the Dungeons tab shows the 11 pieces (one for each dungeon guard). New pictures: the Black Dragon, the 11 pieces and 8 status icons. Effects can be turned off in Settings. Game rules and numbers are the same as 3.1.1, and saves still load (the old code `lanternkeep` and the new code `sunstone` are the same gift).

Version 3.1.1 lowers the Old Harbor guard's healing from 2.4% to 0.8% of max HP per turn, so early teams with crafted gear can beat it.

Version 3.1.0 rewrites all game text in basic English with a new story: the Black Dragon broke the Sun Stone into 11 pieces, and your guild gets them back. Only text and the last boss picture changed; ids and numbers are the same, so 3.0.x saves still load.

Version 3.0.1 fixes a progress lock: losing to a dungeon guard no longer costs XP and sends the team back to room 0.

Version 3.0.0 has new places: 11 dungeons with a law of their own, a safe and a perilous road and three light settings, and 8 raids of four kinds (siege, giant hunt, two roads, elemental lock). A save of version 2.x is read: heroes, gold, items and pets stay, dungeon and raid progress starts over. A save of version 1.x is neither read nor deleted.

Older versions are kept on branches: `v3.2.0-backup`, `v3.1.1-backup`, `v3.0.0-backup`, `v2.0.1-backup` and `v1.5.9-backup`.

To publish, put all files at the root of the `main` branch (GitHub Pages or Cloudflare Pages). The version number is in Help.
