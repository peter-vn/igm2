var WEB_VERSION = "1.0.0 (2026-12-28)";
var GUIDE = [
  [
    "Playing",
    [
      "A hero at the top level of its class loses no experience when it falls.",
      "There is no offline limit: the whole time away is played out when you come back (it can take a few seconds per day away).",
      "Raids: one free attempt per day. Extra attempts cost gems (15 for The Torn Kingdom, The Dream Page and The Long Gallery, 30 for the others).",
      "An Epic Raid opens again 7 days after you clear it. Unique items come only from Epic Raids."
    ]
  ],
  [
    "Gear",
    [
      "Every hero has six slots: Weapon, Helmet, Armor, Gloves, Boots and Accessory (shields, books, rings, charms).",
      "Armor has three kinds: heavy, medium and light. Helmets, gloves, boots and accessories fit everyone. Wraps and shoes give Intelligence.",
      "Equip Best picks the strongest gear for fighting from your Storage. It never takes gear from another hero, and it ignores bonus experience.",
      "Dune Spear, Boomerang, Thorn Javelin and Volcano Glaive can hit flying enemies.",
      "Four Red, Blue or Green Threads make a Thread armor. Five Strange Cogs turn it into its Master version."
    ]
  ],
  [
    "Growing",
    [
      "A new class starts from the best stats of the class before it, then gains +0.5 Con, Int and Dex per level.",
      "Ascending makes each level cost x1.5 experience, and opens the Ways.",
      "Quest points of a Way are shared by every hero on that Way.",
      "A Letter of Honor lets a hero ascend without losing levels."
    ]
  ],
  [
    "Fighting",
    [
      "Flying enemies that are frozen or stunned fall down and can be hit in melee.",
      "Stun, Freeze, Petrify, Silence and Terrify from the same turn run at the same time. If 3 of them land before the unit acts again, they all end after that turn.",
      "Healers attack when the whole team is healthy."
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
