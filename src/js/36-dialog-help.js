var WEB_VERSION = "1.6.7 (2026-12-28)";
var GUIDE = [
  [
    "Playing",
    [
      "A hero at the top level of its tier loses no experience when it dies (as in the original).",
      "There is no offline limit: the whole time away is simulated when you come back (it can take a few seconds per day away).",
      "Raids: one free attempt per day; extra attempts cost gems (15 for Kaunis, Sleeping Planet and The Tower, 30 for the others).",
      "Unique items come only from their Epic Raid, once each time it is cleared.",
      "Sprites: put PNGs named as in res/drawable into the img folder to show them; otherwise a letter is shown.",
    ],
  ],
  [
    "Progression (web changes)",
    [
      "Stat growth: a new class starts from the previous class maximum, then +0.5 Con, Int and Dex per level.",
      "Ascension needs x1.5 experience per level (original x2).",
      "Quest LP is shared by doctrine: every adventurer of a doctrine gets the same LP. Each adventurer still takes quests one at a time.",
      "Intercession ascends without resetting the level.",
      "Evo Vials: Evo01 sets the main trait, Evo12 upgrades it to +, Evo23 changes the rare trait.",
    ],
  ],
  [
    "Classes (web changes)",
    [
      "Elementalist (from Adept): Elementalist, Elemental Adept and Elemental Magus cast Elemental Bolt (20% chance to Freeze, Stun or set Ablaze). At tier 6 the Magus becomes a Frost, Storm or Earth caster.",
      "Frost: Frost Nova, then Blizzard; Shatter makes frozen enemies take more damage. Storm: Chain Lightning I and II; Static makes basic attacks jump to a second enemy. Earth: Tremor, then Earthquake (Petrify); Stoneskin shields itself and allies; more HP and armor.",
      "Arcane Mastery: fire, summoning and elemental casters deal +25% damage at tier 8 and +50% at tier 9.",
      "Fire line: Meteor III at tier 8, Meteor IV at tier 9. Summoners: Curse V hits 2 enemies; summoned minions are stronger; each summoner keeps its own minion (at most 2 in a dungeon, 3 in a raid).",
      "Bard line: skills change every two tiers (Feint I, Feint II, Petrifying Melody I, Petrifying Melody II); Exalting shields and buffs 2 allies.",
      "Bleed line: Thousand Cuts I (tiers 5-6), II (tiers 7-8), III (tier 9).",
      "Eldritch Alchemist last cast x3 (original x10). Balrog unchanged.",
    ],
  ],
  [
    "Combat (web changes)",
    [
      "Frozen or stunned flying enemies fall and can be hit in melee.",
      "Crowd control (Stun, Freeze, Petrify, Silence, Terrify) received in the same turn runs at the same time, and all of it counts down by 1 each turn. If 3 of them land before the unit acts again, they all end after that turn.",
      "Claws bleed also applies on melee counterattacks; effects from counterattacks show in the log.",
    ],
  ],
  [
    "Economy (web changes)",
    [
      "30 gems a day. Geode: 1 to 100 gems (mean about 4), no daily limit.",
      "Gem stock (weekly, fixed prices): Evo01 and Evo23 Vials 500, Dreamcatcher 750, Evo12 Vial and Intercession 2,500, one Scarlet, Crimson and Verdant Strand 650 each. Vials and Intercession cannot be sold.",
      "More encounters in The Golden City, Hidden City of Larox and Barren Wastelands (x1.25).",
    ],
  ],
  [
    "New gear",
    [
      "Scarlet Bulwark (heavy, 4 Azure Strands) and Scarlet Vestment (light, 4 Verdant Strands); Scarlet Veil (medium) still needs 4 Scarlet Strands. Scarlet Citadel and Scarlet Regalia are their Shroud versions (+ 5 Mysterious Cogs).",
      "Reach and thrown weapons that can hit flying enemies: Sha'huri Spear and Boomerang (The Desert), War Javelin (The Southern Grove), Infernal Glaive (Lost Lands).",
    ],
  ],
  ["Codes", ["Redeem Code (menu) accepts speed30, GEM2K, GOLD1, UPGHER and Mango7d."]],
];
var HELP_DLG = {
  help() {
    let sec = ([h, items]) => `<h3>${esc(h)}</h3><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    return {
      title: "Help",
      body: `<div class="help"><p class="dim">Web version ${esc(WEB_VERSION)}</p>
      ${GUIDE.map(sec).join("")}
      <p class="dim">All web balance settings are in src/js/03-balance.js.</p></div>`,
    };
  },
};
