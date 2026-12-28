var DUN_ACH = [
  ["THE_DESERT", "TheDesert"],
  ["ETERNAL_BATTLEFIELD", "EternalBattlefield"],
  ["THE_GOLDEN_CITY", "TheGoldenCity"],
  ["BLACKWATER_PORT", "BlackwaterPort"],
  ["FROSTBITE_PEAKS", "FrostbitePeaks"],
  ["OBSIDIAN_MINES", "ObsidianMines"],
  ["THE_SOUTHERN_GROVE", "TheSouthernGrove"],
  ["THE_BARREN_WASTELANDS", "BarrenWastelands"],
  ["THE_HIDDEN_CITY", "HiddenCityOfLarox"],
  ["THE_LOST_LANDS", "LostLands"],
];
var seenAny = (g, ids) => ids.some((x) => g.seen.includes(x));
var tierMax = (g) => Math.max(1, ...g.advs.map((a) => a.def.tier));
var ACHIEVEMENTS = [
  ["GUILD_MANAGEMENT_101", "First Day at the Harbor", "Complete the tutorial.", (g) => g.tutorial >= 8],
  ["SMALL_GUILD", "Small Guild", "Own 5 adventurers.", (g) => g.advs.length >= 5],
  ["RESPECTABLE_GUILD", "Respectable Guild", "Own 12 adventurers.", (g) => g.advs.length >= 12],
  ["VERSATILE_ARMY", "Full House", "Own 20 adventurers.", (g) => g.advs.length >= 20],
  ["WEALTHY", "Wealthy", "Hold more than 10,000 gold.", (g) => g.money > 1e4],
  ["FILTHY_RICH", "Richer Than the King", "Hold more than 1,000,000 gold.", (g) => g.money > 1e6],
  ["APPRENTICE_MERCHANT", "Apprentice Merchant", "Sell 100 items.", (g) => g.counts.sold >= 100],
  ["SEASONED_MERCHANT", "Seasoned Merchant", "Sell 1,000 items.", (g) => g.counts.sold >= 1e3],
  ["LEGENDARY_MERCHANT", "Legendary Merchant", "Sell 10,000 items.", (g) => g.counts.sold >= 1e4],
  ["APPRENTICE_BLACKSMITH", "Apprentice Blacksmith", "Craft 100 items.", (g) => g.counts.crafted >= 100],
  ["SEASONED_BLACKSMITH", "Seasoned Blacksmith", "Craft 1,000 items.", (g) => g.counts.crafted >= 1e3],
  ["LEGENDARY_BLACKSMITH", "Legendary Blacksmith", "Craft 10,000 items.", (g) => g.counts.crafted >= 1e4],
  ["BUSY", "Busy", "Complete 25 quests.", (g) => g.counts.quests >= 25],
  ["WORKAHOLIC", "Never Sits Down", "Complete 150 quests.", (g) => g.counts.quests >= 150],
  ["NOVICE", "First Class", "Choose a line for a Novice.", (g) => tierMax(g) > 1],
  ["SKILLED", "Skilled", "Bring an adventurer to a level 20 class.", (g) => tierMax(g) > 2],
  ["EXPERT", "Expert", "Bring an adventurer to a final class.", (g) => tierMax(g) > 3],
  ["VETERAN", "Veteran", "Reach level 40 with an adventurer.", (g) => g.advs.some((a) => a.level >= 40)],
  ["DIVINE", "Top of the World", "Reach level 50 with an adventurer.", (g) => g.advs.some((a) => a.level >= MAX_LEVEL)],
  [
    "HEAVY_DRINKER",
    "Heavy Drinker",
    "Drink every potion to its limit on one adventurer.",
    (g) =>
      g.advs.some(
        (a) => a.def.tier > 1 && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((i) => (a.potions[i] ?? 0) >= potionMax(a, i)),
      ),
  ],
  [
    "JACK_OF_ONE_TRADE",
    "Jack of One Trade",
    "Max every ability of a Way on one adventurer.",
    (g) =>
      g.advs.some(
        (a) =>
          a.doctrine?.cls &&
          D.doc.doctrines[a.doctrine.cls]?.abilities.every(
            (k, i) => (a.doctrine.levels[i] || 0) >= D.doc.abilities[k].max,
          ),
      ),
  ],
  [
    "RARE_SPECIMEN",
    "Rare Specimen",
    "Own a pet with 4 abilities.",
    (g) => g.pets.some((p) => (D.pets[p.cls]?.abilities ?? 0) >= 4),
  ],
  ...DUN_ACH.map(([k, id]) => [
    k,
    () => D.areas[id]?.name ?? id,
    () => `Unlock ${D.areas[id]?.name ?? id}.`,
    (g) => !!g.areas[id]?.unlocked,
  ]),
  [
    "ROYAL_PUDDING",
    "Clean Brushes",
    "Defeat the Blot King in the Paint Pond.",
    (g) => (g.areas.TheSlimePond?.maxProgress ?? 0) > 6,
  ],
  ["DEICIDE", "Close the Eye", "Complete the Pyramid of Hours.", (g) => g.raidCompleted("DivineArcheology")],
  [
    "THE_NECROMANCER",
    "Good Night, Oskar",
    "Reach the end of the Bone Keeper's Crypt.",
    (g) => (g.areas.AncientGraveDigging?.maxProgress ?? 0) > 11,
  ],
  ["RESCUE_TEAM", "Under the Gold", "Complete the Gold Leaf Palace.", (g) => g.raidCompleted("ImperialRescue")],
  [
    "THE_CULTISTS",
    "No More Tests",
    "Defeat Clara and Torben in the Frozen Workshop.",
    (g) => seenAny(g, ["ElixirOfLearning", "EternalHunger"]),
  ],
  ["THE_SEER", "The Mapmaker", "Complete the Paper Mountain.", (g) => g.raidCompleted("TheDreadfulAscent")],
  ["INFILTRATOR", "Look Up", "Complete the Brass Observatory.", (g) => g.raidCompleted("CelestialMothership")],
  ["THE_CORE", "A Place to Live", "Complete The First Page.", (g) => g.raidCompleted("TheDireDescent")],
  [
    "AGONIZING_TITAN",
    "The Unfinished Giant",
    "Defeat the Unfinished Giant in the Frozen Workshop.",
    (g) => seenAny(g, ["ExaltedPowder", "ColossalSword"]),
  ],
  ["COSMIC_HORROR", "A Hole in the Roof", "Obtain a Star Piece.", (g) => seenAny(g, ["StarFragment"])],
  [
    "THE_APOSTLE",
    "The Shapeless",
    "Obtain Deep Slime or the Star Violin Case.",
    (g) => seenAny(g, ["AstralGoo", "CosmicViolin"]),
  ],
  ["UNITY", "Sleep Well", "Pass room 14 of The Dream Page.", (g) => (g.areas.SleepingPlanet?.maxProgress ?? 0) > 14],
  [
    "THE_COUNCIL",
    "Sweet Dreams",
    "Pass room 16 of The Dream Page.",
    (g) => (g.areas.SleepingPlanet?.maxProgress ?? 0) > 16,
  ],
  ["THE_TOWER", "Honored Guest", "Complete The Long Gallery.", (g) => g.raidCompleted("TheTower")],
];
