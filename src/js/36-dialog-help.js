var WEB_VERSION = "2.3.0 (2026-12-29)";
var GUIDE = [
  [
    "Playing",
    [
      "A fallen hero loses 20% of the experience collected toward the next level. Novices and level 50 heroes lose nothing.",
      "There is no offline limit: the whole time away is played out when you come back (it can take a few seconds per day away).",
      "Raids: one free attempt per day. Extra attempts cost gems (15 for The Torn Kingdom, The Dream Page and The Long Gallery, 30 for the others).",
      "An Epic Raid opens again 7 days after you clear it. Unique items come only from Epic Raids."
    ]
  ],
  [
    "Gear",
    [
      "Every hero has six slots: Weapon, Helmet, Armor, Gloves, Boots and Accessory (shields, books, rings, charms).",
      "Each slot gives one stat: Weapon Attack, Helmet HP, Armor both Defenses, Gloves critical chance, Boots Speed, Accessory Strength, Dexterity or Intelligence. Some rare items add a special effect.",
      "Guards wear heavy armor, Weather Mages and Support classes wear light armor, all the others wear medium armor. A Novice can wear any armor.",
      "Heavy armor is best against physical hits, light armor is best against magic, medium armor is in the middle.",
      "Equip Best picks the strongest gear for fighting from your Storage. It never takes gear from another hero, and it ignores bonus experience.",
      "Dune Spear, Boomerang, Thorn Javelin and Volcano Glaive can hit flying enemies.",
      "Four Red, Blue or Green Threads make a Thread armor. Five Strange Cogs turn it into its Master version."
    ]
  ],
  [
    "Growing",
    [
      "Every hero starts as a Novice. Level 10 opens a line (Guard, Melee, Ranged, Support), level 20 a branch, level 30 a final class. There are 16 final classes, 4 in each line.",
      "A class change keeps the level and every attribute. Only the skills change.",
      "Experience to the next level is 100 x 1.15 for each level. The top level is 50.",
      "A Way opens at level 30. Quest points of a Way are shared by every hero on that Way.",
      "A Potion of Starting Over turns a hero back into a Novice of the same level, so you can choose again."
    ]
  ],
  [
    "Fighting",
    [
      "Strength gives 10 HP and 0.5 Physical Defense. Dexterity gives 0.2 Speed and 0.2% critical chance. Intelligence makes the Active Skill 1% stronger and gives 0.5 Magic Defense.",
      "Attack = (main attribute + half of the second) x class factor + weapon.",
      "Damage = Attack x Attack / (Attack + Defense), 10% up or down. A critical hit deals 50% more.",
      "Magic attacks are stopped by Magic Defense, all other attacks by Physical Defense.",
      "Dodge chance = 5% + Speed of the target - Speed of the attacker, from 0% to 30%. The fastest unit acts first.",
      "Active Skills need no mana. Each one comes back after a number of turns.",
      "Flying enemies that are frozen or stunned fall down and can be hit in melee.",
      "Stun, Freeze, Petrify, Silence and Terrify from the same turn run at the same time. If 3 of them land before the unit acts again, they all end after that turn.",
      "Healers attack when the whole team is healthy.",
      "The songs of a Bard do not add up, so one Bard in a team is enough."
    ]
  ],
  [
    "The Island",
    [
      "The map shows how far each region is explored (depth 250 is the end) and how much of its color is back.",
      "Ink Shadows steal colors. They appear at random in a region that is explored to depth 25, and each one you beat leaves a bottle of that region's color.",
      "Each region has 5 color steps. They cost 1, 2, 3, 4 and 5 bottles, and each step needs another 50 of depth.",
      "Every color step makes the whole guild a little stronger, forever."
    ]
  ],
  [
    "Trade",
    [
      "You get 30 gems a day. A Geode holds 1 to 100 gems, about 4 on average.",
      "The Market and the Workshop work at the same time."
    ]
  ],
  [
    "Codes",
    [
      "Redeem Code (menu) accepts speed30, GEM2K, GOLD1, UPGHER and Mango7d."
    ]
  ]
];
var HELP_DLG = {
  help() {
    let sec = ([h, items]) => `<h3>${esc(h)}</h3><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    return {
      title: "Help",
      body: `<div class="help"><p class="dim">Version ${esc(WEB_VERSION)}</p>
      ${GUIDE.map(sec).join("")}</div>`,
    };
  },
};
