var HOOK = {
  dmg: null,
  hit: null,
  miss: null,
  gain: null,
};
var CC_TYPES = ["STUN", "FROZEN", "PETRIFY", "SILENCE", "TERRIFY"];
var newRecap = () => ({
  rooms: 0,
  kills: 0,
  wipes: 0,
  exp: 0,
  expLost: 0,
  seconds: 0,
  slain: {},
});
var EVENT_KEY = {
  shahuri_army_charging: 1,
  primeval_wurm_cooldown: 2,
  unspeakable_horror: 1,
  pyramid_door_open: 1,
  will_o_wisp_hunt: 1,
  the_kraken_fight: 2,
  blizzard: 1,
  halls_skeleton_door: 2,
  angry_eye: 1,
  lost_expedition_trapdoor: 1,
  magic_amplification: 1,
  tutorial: 2,
  halls_exploration: 1,
  enraged_spirit: 1,
  the_kraken: 1,
  shahuri_army_ready: 2,
  unspeakable_horror_cooldown: 2,
  summon_smoldering_titan: 1,
  primeval_wurm_progress: 1,
};
var S = (k) => D.strings?.[k] ?? k;
var rep = (c, n) => Array(n).fill(c);
var FLAVOR_KEYS = new Map();
function flavor(a, kind) {
  let pre = `log_${snake(a.id)}_${kind}_`,
    keys = FLAVOR_KEYS.get(pre);
  if (!keys) {
    keys = Object.keys(D.strings ?? {}).filter((k) => k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length)));
    FLAVOR_KEYS.set(pre, keys);
  }
  if (keys.length) {
    a.say(S(keys[Math.floor(a.rnd() * keys.length)]));
  }
}
var say = (a, suffix, sig = false) => {
  let t = S(`log_${snake(a.id)}_${suffix}`);
  if (sig) {
    a.sig(t);
  } else {
    a.say(t);
  }
};
var plain = (extra = {}) => ({
  trigger(a, k) {
    if (k === "enter_room") {
      flavor(a, "room");
    } else if (k === "fight_start") {
      flavor(a, "encounter");
    } else if (k === "enter_dungeon") {
      say(a, "enter");
    }
    extra.trigger?.(a, k);
  },
  ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== "trigger")),
});
var SCRIPTS = {
  BarrenWastelands: plain({
    trigger(a, k) {
      if (k === "kill_Banshee") {
        a.quest("clashOfTitans", 1);
      }
    },
  }),
  BlackwaterPort: {
    roll(a, r) {
      if (r >= 385) {
        if (!a.event) {
          a.ev("the_kraken");
        }
        a.event.progress++;
        if (a.event.progress === 10) {
          say(a, "event_1a", true);
        }
        return [];
      }
      if (a.event && a.event.progress >= 10) {
        a.ev("the_kraken_fight");
        return rep("MysteriousTentacle", 5);
      }
      a.event = null;
    },
    search(a) {
      if (a.event?.key === 2) {
        a.quest("thalassophobia", 1);
        say(a, "event_1d", true);
        a.collectFromGround("EyeOfTheAbyss", 1);
        a.event = null;
        return true;
      }
      return false;
    },
    trigger(a, k) {
      if (k === "kill_Mimic") {
        a.quest("niceTry", 1);
      } else if (k === "enter_room") {
        flavor(a, "room");
      } else if (k === "flee" || k === "respawn") {
        a.event = null;
      } else if (k === "fight_start") {
        if (a.event?.key === 2) {
          say(a, "event_1b", true);
        } else {
          flavor(a, "encounter");
        }
      } else if (k === "victory") {
        if (a.event?.key === 2) {
          say(a, "event_1c", true);
        }
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  EnchantedForest: {
    roll(a) {
      let key = a.event?.key ?? 0;
      if (key === 1) {
        return ["ForestSpirit"];
      }
      if (key === 2) {
        return ["TutorialWolf"];
      }
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
      } else if (k === "kill_GoldenRabbit") {
        a.quest("softAndFluffy", 1);
        a.ev("enraged_spirit");
        say(a, "event_1a", true);
      } else if (k === "fight_start") {
        if (a.event?.key === 1) {
          a.event = null;
          say(a, "event_1b", true);
        } else {
          flavor(a, "encounter");
        }
      } else if (k === "enter_dungeon") {
        say(a, "enter");
        if (a.world.tutorialStep?.() === 2) {
          a.ev("tutorial");
        }
      }
    },
  },
  EternalBattlefield: {
    roll(a) {},
    search(a) {
      if ((a.event?.key ?? 0) === 1 && a.event.progress >= 200) {
        a.event = null;
        say(a, "event_1b", true);
        a.collectFromGround("OrbOfEctoplasm", 1, true);
        return true;
      }
      return false;
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
      } else if (k === "kill_WillOWisp") {
        if (!a.event || a.event.key === 0) {
          a.ev("will_o_wisp_hunt");
        }
        a.event.progress++;
        a.sig(S("log_eternal_battlefield_event_1a").replace("%d", a.event.progress));
        a.quest("exorcism", 1);
      } else if (k === "fight_start") {
        flavor(a, "encounter");
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  FrostbitePeaks: {
    darkness(a) {
      return a.event?.key === 1 ? 40 + Math.floor(a.rnd() * 20) : 0;
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
        if (a.event) {
          if (a.event.key === 1) {
            a.event.progress++;
            if (a.event.progress > 5) {
              a.event = null;
              say(a, "event_1b", true);
            }
          }
        } else if (a.rnd() < 0.01) {
          a.ev("blizzard");
          say(a, "event_1a", true);
        }
        let blizzard = a.event?.key === 1;
        for (let p of a.party) {
          if (a.rnd() < (blizzard ? 0.15 : 0.05)) {
            a.applyStatus(p, newFx("FROZEN", null, 3, 100), 0);
          }
        }
      } else if (k === "fight_start") {
        flavor(a, "encounter");
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      } else if (k === "kill_IceElemental") {
        a.quest("iceBreaker", 1);
      }
    },
  },
  HiddenCityOfLarox: {
    magicAmp(a) {
      let p = a.event?.progress ?? 0;
      return p <= 45 ? (p * 10) / 900 + 0.5 : p < 55 ? 1 : ((p - 54) * 15) / 900 + 1;
    },
    search(a) {
      let r = a.rnd() * 1e3;
      if (!a.event || r < 200) {
        a.ev("magic_amplification");
        a.event.progress = Math.floor(a.rnd() * 100);
        let pct = Math.trunc(SCRIPTS.HiddenCityOfLarox.magicAmp(a) * 100 - 100);
        a.sig(S("log_hidden_city_of_larox_event_magic_amplification").replace("%d", pct));
        return true;
      }
      if (r < 230) {
        a.trapEncounter("log_hidden_city_of_larox_finding_1", "intelligence", 50, 100, true);
        return true;
      }
      if (r < 260) {
        a.bad(S("log_hidden_city_of_larox_finding_2"));
        for (let p of a.party) {
          if (p.hp > 0) {
            for (let t of ["ABLAZE", "FROZEN", "SILENCE"]) {
              a.applyStatus(p, newFx(t, null, 5, 0.85), 0);
            }
          }
        }
        return true;
      }
      if (r < 280) {
        for (let p of a.party) {
          p.hp = maxHp(p);
          p.neg = [];
        }
        a.good(S("log_hidden_city_of_larox_finding_3"));
        return true;
      }
      a.say(S("log_search_no_item"));
      return true;
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
      } else if (k === "fight_start") {
        flavor(a, "encounter");
      } else if (k === "kill_ArchmageOfLarox") {
        a.quest("coupDEtat", 1);
      } else if (k === "kill_WickedTribute") {
        a.quest("fromHell", 1);
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  LostLands: {
    roll(a) {
      if (a.event?.key === 1 && a.event.progress >= 100) {
        a.event = null;
        return ["SmolderingTitan"];
      }
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
      } else if (k === "fight_start") {
        if (a.enemies.length === 1 && a.enemies[0].cls === "SmolderingTitan") {
          a.sig(S("log_lost_lands_event_summon"));
        } else {
          flavor(a, "encounter");
        }
      } else if (k === "respawn") {
        a.event = null;
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      } else if (k === "kill_SmolderingTitan") {
        a.quest("ragingVolcano", 1);
      }
    },
  },
  ObsidianMines: {
    darkness(a) {
      return a.event?.key === 1 ? 10 + Math.min(70, a.event.progress) : 10;
    },
    roll(a) {
      if (a.event?.key === 1 && a.event.progress >= 70) {
        a.ev("unspeakable_horror_cooldown");
        return ["PaleHermit"];
      }
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
        if (!a.event) a.ev("unspeakable_horror");
        else if (a.event.key === 2) {
          let p = a.event.progress + 1;
          p < 10 ? (a.event.progress = p) : a.ev("unspeakable_horror");
        } else if (a.event.key === 1) {
          let z = a.event.progress >= 50;
          ((a.event.progress += z ? 5 : 1), z && say(a, "event_1a", !0));
        }
      } else if (k === "fight_start") {
        flavor(a, "encounter");
      } else if (k === "kill_PaleHermit") {
        a.quest("darknessWithin", 1);
      } else if (k === "kill_Beholder") {
        a.quest("myopia", 1);
      } else if (k === "respawn") {
        a.ev("unspeakable_horror_cooldown");
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  TheDesert: {
    roll(a, r) {
      let key = a.event?.key ?? 0;
      if (key === 2) {
        return rep("SandStatue", 5);
      }
      if (!(key === 0 || key === 1)) {
        return [];
      }
    },
    search(a) {
      let key = a.event?.key ?? 0;
      if (key !== 0 && key !== 1) {
        if (key === 2) {
          a.say(S("log_search_no_item"));
        }
        return true;
      }
      return false;
    },
    trigger(a, k) {
      let key = a.event?.key ?? 0;
      if (k === "kill_SandStatue") {
        a.quest("godFeared", 1);
      } else if (k === "kill_ShahuriWarrior" || k === "kill_ShahuriMage" || k === "kill_ShahuriArcher") {
        if (key === 0) {
          a.ev("shahuri_army_charging");
          a.event.progress = 1;
          a.sig(S("log_the_desert_event_1a").replace("%d", 1));
        } else if (key === 1) {
          let p = a.event.progress + 1;
          a.event.progress = p;
          a.sig(S("log_the_desert_event_1a").replace("%d", p));
          if (p >= 100) {
            a.ev("shahuri_army_ready");
            say(a, "event_1b", true);
          }
        }
        a.quest("conqueror", 1);
      } else if (k === "enter_room") {
        if (key === 0 || key === 1) {
          flavor(a, "room");
        } else if (key === 2) {
          if (a.event.progress < 10) {
            say(a, "event_1c");
          } else {
            a.event = null;
            say(a, "event_1e", true);
          }
        }
      } else if (k === "fight_start") {
        if (key === 0 || key === 1) {
          flavor(a, "encounter");
        } else if (key === 2) {
          say(a, "event_1d", true);
          a.event.progress++;
        }
      } else if (k === "respawn") {
        a.event = null;
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  TheGoldenCity: {
    roll(a) {
      a.event?.key;
    },
    trigger(a, k) {
      if (k === "enter_room") {
        flavor(a, "room");
        if (!a.event && a.rnd() < 0.003) {
          a.ev("angry_eye");
          a.event.progress = 5;
          say(a, "event_1a", true);
        }
      } else if (k === "fight_start") {
        flavor(a, "encounter");
        if (a.event?.key === 1)
          if (a.rnd() < 0.25) ((a.event = null), say(a, "event_1b", !0));
          else for (let e of a.enemies) a.applyStatus(e, newFx("DELIRIUM", e, 999, 1), 0);
      } else if (k === "victory") {
        if (a.event?.key === 1) {
          a.quest("delirious", a.corpses.length);
        }
      } else if (k === "kill_InsaneCitizen") {
        a.quest("psychiatrist", 1);
      } else if (k === "respawn") {
        a.event = null;
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
  TheSouthernGrove: {
    WURM: 14e3,
    roll(a) {
      if (a.event?.key === 1 && a.event.progress >= SCRIPTS.TheSouthernGrove.WURM) {
        a.ev("primeval_wurm_cooldown");
        return ["PrimevalWurm"];
      }
    },
    search(a) {
      if (!a.event) {
        a.ev("primeval_wurm_progress");
      }
      if (a.event.key === 1) {
        let dex = 0,
          n = 0;
        for (let p of a.party) p.hp > 0 && !p.isMinion && ((dex += stat(p, "dex")), n++);
        let avg = uround(dex / Math.max(1, n)),
          step = Math.max(14, 300 - avg);
        a.event.progress += step;
        let left = Math.trunc((SCRIPTS.TheSouthernGrove.WURM - a.event.progress) / step) + 1;
        return a.event.progress >= SCRIPTS.TheSouthernGrove.WURM
          ? (a.trapEncounter("log_the_southern_grove_wurm_trap", "dexterity", 80, 1e3, !1), !0)
          : (a.sig(S("log_the_southern_grove_wurm_chase").replace("%d", avg).replace("%d", left)), !1);
      }
      if (a.event.key === 2) {
        a.event.progress++;
        if (a.event.progress > 40) {
          a.ev("primeval_wurm_progress");
        }
      }
      return false;
    },
    trigger(a, k) {
      if (k === "kill_Dryad") {
        a.quest("innocence", 1);
      } else if (k === "enter_room") {
        if (a.event?.key === 1) {
          a.questTo("marathon", a.progress);
        }
        flavor(a, "room");
      } else if (k === "kill_GiantTortoise") {
        a.quest("speedyHare", 1);
      } else if (k === "fight_start") {
        if (a.event?.key === 2 && a.event.progress === 0) {
          say(a, "wurm_spawn", true);
        } else {
          flavor(a, "encounter");
        }
      } else if (k === "respawn") {
        a.ev("primeval_wurm_progress");
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      }
    },
  },
};
function raid(spec) {
  return {
    spec,
    completeAt: spec.completeAt,
    roll(a) {
      if (spec.skipCleared && a.progress < a.maxProgress) {
        return [];
      }
      let p = a.progress,
        u = spec.unique?.[p];
      if (u && a.gotUnique(u)) {
        return [];
      }
      let r = spec.roll[p];
      return typeof r == "function" ? r(a) : r ? [...r] : [];
    },
    darkness: spec.darkness,
    search() {
      return true;
    },
    trigger(a, k) {
      let id = snake(a.id);
      if (k === "enter_room") {
        spec.enter?.(a);
        if (!spec.skipRoomLog?.(a)) {
          let key = `log_${id}_room_${a.progress}`,
            t = D.strings[key];
          t && (a.progress === spec.last && spec.sigLast ? a.sig(t) : a.say(t));
        }
        if (a.progress === spec.last) {
          a.terminationRequested = true;
        }
      } else if (k === "fight_start") {
        let n = spec.enc?.[a.progress];
        if (n) {
          a.say(S(`log_${id}_encounter_${n}`));
        }
        spec.fightStart?.(a);
      } else if (k === "enter_dungeon") {
        say(a, "enter");
      } else {
        spec.trigger?.(a, k);
      }
    },
  };
}
var killAll = (a, cls, msgKey) => {
  for (let e of [...a.enemies]) {
    if (e.cls === cls) {
      e.hp = 0;
      a.checkDeath(e);
      a.sig(S(msgKey));
    }
  }
};
SCRIPTS.AncientGraveDigging = raid({
  last: 12,
  darkness: (a) => a.progress + 25,
  roll: {
    3: ["Undead", "Undead", "UndeadWarlord", "Undead", "Undead"],
    4: ["Undead", "UndeadWarlord", "Abomination", "UndeadWarlord", "Undead"],
    6: ["UndeadArcher", "UndeadWarlord", "UndeadGeneral", "UndeadWarlord", "UndeadArcher"],
    8: ["DeathHound", "UndeadWarlord", "UndeadWarlord", "UndeadWarlord", "DeathHound"],
    9: ["UndeadWarlord", "UndeadWarlord", "UndeadGeneral", "UndeadWarlord", "UndeadWarlord"],
    11: ["Necrolith", "KabarTheRotten", "Necrolith"],
  },
  enc: {
    3: 1,
    4: 2,
    6: 3,
    8: 4,
    9: 5,
    11: 6,
  },
  trigger(a, k) {
    if (k === "kill_KabarTheRotten") {
      killAll(a, "Necrolith", "log_ancient_grave_digging_event_1");
      a.quest("andStayDead", 1);
      a.ach("THE_NECROMANCER");
    }
  },
});
SCRIPTS.CelestialMothership = raid({
  last: 19,
  skipCleared: true,
  completeAt: 18,
  sigLast: true,
  roll: {
    2: ["Oculus"],
    3: ["Oculus", "CelestialLancer", "CelestialLancer", "CelestialLancer", "Oculus"],
    4: rep("CelestialLancer", 5),
    5: rep("CelestialLancer", 5),
    6: rep("CelestialLancer", 5),
    8: ["CelestialLancer", "CelestialLancer", "CelestialDestroyer", "CelestialLancer", "CelestialLancer"],
    9: ["CelestialDestroyer", "CelestialLancer", "CelestialLancer", "CelestialLancer", "CelestialDestroyer"],
    12: ["Gcss", "ReinforcedDoor", "Gcss"],
    15: ["Gcss", "ReinforcedDoor", "Gcss"],
    17: ["LegateHadrian"],
  },
  enc: {
    2: 1,
    3: 2,
    4: 3,
    5: 4,
    6: 5,
    8: 6,
    9: 7,
    12: 8,
    15: 9,
    17: 10,
  },
  trigger(a, k) {
    if (k === "kill_ReinforcedDoor") {
      killAll(a, "Gcss", "log_celestial_mothership_event_1");
    } else if (k === "kill_LegateHadrian") {
      a.seeEnemy("Gcss");
      a.seeEnemy("ReinforcedDoor");
      a.ach("INFILTRATOR");
    }
  },
});
SCRIPTS.DivineArcheology = {
  completeAt: 13,
  roll(a) {
    if (a.progress < a.maxProgress) {
      return [];
    }
    let p = a.progress;
    return p === 2
      ? ["ShahuriWarrior", "ShahuriArcher", "ShahuriMage", "ShahuriArcher", "ShahuriWarrior"]
      : p === 9
        ? a.gotUnique("EyesOfTheSwordsman")
          ? []
          : ["ShaKireFirstSwordsman"]
        : p === 12
          ? !a.event || a.event.key !== 1
            ? []
            : a.gotUnique("DivineZygote")
              ? []
              : ["ShaTheHiddenGod"]
          : p === 4 || p === 5 || p === 6
            ? rep("SandDemon", 5)
            : [];
  },
  search() {
    return true;
  },
  trigger(a, k) {
    let room = (n, sig) => {
      let t = S(`log_divine_archeology_room_${n}`);
      if (sig) {
        a.sig(t);
      } else {
        a.say(t);
      }
    };
    if (k === "enter_room") {
      switch (a.progress) {
        case 1:
          room(1);
          break;
        case 2:
          room(2);
          break;
        case 3:
          room(3);
          break;
        case 4:
        case 5:
        case 6:
          room(4, true);
          break;
        case 7:
          room(5, true);
          break;
        case 8:
          room(6);
          break;
        case 9:
          room(7);
          break;
        case 10:
          room(8);
          break;
        case 11:
          room(9);
          break;
        case 12: {
          let con = 0;
          for (let p of a.party) {
            if (p.hp > 0) {
              con += stat(p, "con");
            }
          }
          if (con >= 200) {
            room("10b", true);
            a.ev("pyramid_door_open");
          } else {
            room("10a", true);
            a.terminationRequested = true;
            a.event = null;
          }
          break;
        }
        case 13:
          room(11, true);
          a.terminationRequested = true;
          break;
      }
    } else if (k === "fight_start") {
      let m = {
        2: 1,
        9: 5,
        12: 6,
        4: 2,
        5: 3,
        6: 4,
      }[a.progress];
      if (m) {
        a.say(S(`log_divine_archeology_encounter_${m}`));
      }
    } else if (k === "kill_ShaTheHiddenGod") {
      a.ach("DEICIDE");
    } else if (k === "enter_dungeon") {
      say(a, "enter");
    }
  },
};
SCRIPTS.ImperialRescue = raid({
  last: 15,
  skipCleared: true,
  completeAt: 15,
  sigLast: true,
  roll: {
    1: ["InsaneCitizen", "InsaneCitizen", "CityWarden", "InsaneCitizen", "InsaneCitizen"],
    2: ["InsaneCitizen", "CityWarden", "InsaneMerchant", "CityWarden", "InsaneCitizen"],
    3: ["CityWarden", "InsaneCitizen", "ImperialGuard", "InsaneCitizen", "CityWarden"],
    6: rep("ImperialGuard", 5),
    7: ["ImperialGuard", "ImperialGuard", "ImperialMage", "ImperialGuard", "ImperialGuard"],
    9: ["InsaneCitizen", "InsaneMerchant", "InsaneCitizen", "InsaneMerchant", "InsaneCitizen"],
    11: ["ImperialGuard", "ImperialMage", "ImperialGuard", "ImperialMage", "ImperialGuard"],
    14: ["EmperorClovisXXVIII"],
  },
  unique: {
    14: "SkeletonKey",
  },
  enc: {
    1: 1,
    2: 2,
    3: 3,
    6: 4,
    7: 5,
    9: 6,
    11: 7,
    14: 8,
  },
  fightStart(a) {
    for (let e of a.enemies) {
      a.applyStatus(e, newFx("DELIRIUM", e, 999, 1), 0);
    }
  },
  trigger(a, k) {
    if (k === "kill_EmperorClovisXXVIII") {
      a.ach("RESCUE_TEAM");
    }
  },
});
SCRIPTS.Kaunis = raid({
  last: 17,
  roll: {
    1: ["Necrobot", "Necrobot", "Necrobot"],
    6: ["Necrobot", "Necrobot", "Enforcer", "Necrobot", "Necrobot"],
    9: ["Phantasm"],
    10: ["Necrobot", "Enforcer", "Enforcer", "Necrobot"],
    11: ["Necrobot", "Necrobot", "Cerebrum", "Necrobot", "Necrobot"],
    12: ["Necrobot", "Phantasm", "Necrobot"],
    16: ["ChiefScientistAva", "KingAino", "FirstMinisterAtos"],
  },
  enc: {
    1: 1,
    6: 2,
    9: 3,
    10: 4,
    11: 5,
    12: 6,
    16: 7,
  },
  darkness: () => 18,
  trigger(a, k) {
    if (k === "kill_KingAino" || k === "kill_ChiefScientistAva" || k === "kill_FirstMinisterAtos") {
      a.ach("THE_COUNCIL");
    }
  },
});
SCRIPTS.SleepingPlanet = raid({
  last: 15,
  roll: {
    5: rep("DreamwroughtBeast", 3),
    8: ["DreamwroughtBeast", "DreamwroughtDragon", "DreamwroughtBeast"],
    10: ["DreamwroughtBeast", "DreamwroughtSwarm", "DreamwroughtBeast"],
    12: ["DreamwroughtBeast", "DreamwroughtForge", "DreamwroughtBeast"],
    14: ["Singularity"],
  },
  enc: {
    5: 1,
    8: 2,
    10: 3,
    12: 4,
    14: 5,
  },
  trigger(a, k) {
    if (k === "kill_Singularity") {
      a.ach("UNITY");
    }
  },
});
SCRIPTS.TheSlimePond = raid({
  last: 7,
  roll: {
    2: (a) => slimes(a),
    3: (a) => slimes(a),
    4: (a) => slimes(a),
    6: ["SlimeKing"],
  },
  enc: {
    2: 1,
    3: 2,
    4: 3,
    6: 4,
  },
  trigger(a, k) {
    if (k === "kill_SlimeKing") {
      a.quest("regicide", 1);
      a.ach("ROYAL_PUDDING");
    }
  },
});
function slimes(a) {
  let out = [];
  for (let i = 0; i < a.progress + 1; i++) {
    let r = a.rnd();
    out.push(
      r < 0.695
        ? "Slime"
        : r < 0.795
          ? "FireSlime"
          : r < 0.895
            ? "ElectricSlime"
            : r < 0.995
              ? "FrozenSlime"
              : "VoidSlime",
    );
  }
  return out;
}
SCRIPTS.TheDreadfulAscent = raid({
  last: 13,
  skipCleared: true,
  completeAt: 13,
  sigLast: true,
  roll: {
    2: rep("EtherealSoul", 3),
    3: rep("EtherealSoul", 4),
    4: rep("EtherealSoul", 5),
    5: rep("EtherealSoul", 5),
    8: rep("EtherealSoul", 5),
    10: ["KasimirTheSeer"],
    11: ["HeraldKali"],
  },
  unique: {
    11: "SerpentStaff",
  },
  enc: {
    2: 1,
    3: 2,
    4: 3,
    5: 4,
    8: 5,
    10: 6,
  },
  trigger(a, k) {
    if (k === "kill_HeraldKali") {
      a.ach("THE_SEER");
    }
  },
});
SCRIPTS.TheDireDescent = raid({
  last: 8,
  skipCleared: true,
  completeAt: 7,
  roll: {
    5: ["HeraldXavi", "HeraldMaya", "HeraldShoran"],
  },
  unique: {
    5: "SerpentLunge",
  },
  enc: {
    5: 1,
  },
  enter(a) {
    if (a.progress === 6) {
      a.ach("THE_CORE");
    }
  },
});
SCRIPTS.TheTower = raid({
  last: 39,
  darkness: (a) => (a.progress === 31 ? 50 : 0),
  roll: {
    8: ["Lazarus"],
    12: ["Phoenix"],
    16: ["HeadlessKnight"],
    22: ["Ultraslime"],
    26: ["TheExiled"],
    31: ["TheAncient"],
    35: ["TheMachine"],
  },
  enc: {
    8: 1,
    12: 2,
    16: 3,
    22: 4,
    26: 5,
    31: 6,
    35: 7,
  },
  skipRoomLog: (a) => {
    if ([10, 14, 18, 24, 28, 33].includes(a.progress)) {
      let dead = null;
      for (let p of a.party) {
        if (p.hp <= 0 && !dead) {
          dead = p;
        }
        if (p.hp > 0) {
          p.hp = maxHp(p);
        }
      }
      if (dead) {
        dead.hp = maxHp(dead);
        a.good(S("log_the_tower_event_resurrect"));
      }
      a.good(S("log_the_tower_event_heal"));
      return true;
    }
    return false;
  },
  trigger(a, k) {
    if (k === "kill_TheMachine") {
      a.ach("THE_TOWER");
    }
  },
});
SCRIPTS.TheCultistRebels = {
  roll(a) {
    let e = a.event;
    if (!e) {
      return [];
    }
    if (e.key === 1 && [1, 2, 3, 6, 7, 8, 11, 12, 13].includes(e.progress)) {
      let r = a.rnd();
      return r < 0.4 ? [] : r < 0.75 ? ["LesserTitan"] : rep("Crusader", 5);
    }
    return e.key === 1 && e.progress === 14
      ? ["Claris", "Thorvus"]
      : e.key === 2 && e.progress === 2
        ? ["PrimordialTitan"]
        : [];
  },
  search() {
    return true;
  },
  trigger(a, k) {
    let R = (n, sig) => {
      let t = S(`log_the_cultist_rebels_room_${n}`);
      if (sig) {
        a.sig(t);
      } else {
        a.say(t);
      }
    };
    if (k === "kill_Thorvus" || k === "kill_Claris") {
      if (a.enemies.length === 0) {
        a.quest("botchedRitual", 1);
        a.ach("THE_CULTISTS");
      }
    } else if (k === "enter_room") {
      let p = a.progress;
      if (p >= 1 && p <= 4) {
        R(p);
      } else if (p === 5) {
        R(5);
        a.ev("halls_exploration");
      } else if (!a.event) {
        a.terminationRequested = true;
      } else if (a.event.key === 1) {
        let q = a.event.progress;
        if (q === 3) {
          R(7);
          a.event.progress++;
        } else if (q === 4) {
          let r = a.rnd();
          R(r <= 0.2 ? "7a" : r <= 0.4 ? "7b" : r <= 0.6 ? "7c" : r <= 0.8 ? "7d" : "7e");
          a.event.progress++;
        } else if (q === 8) {
          R(8);
          a.event.progress++;
          if (a.party.some((x) => x.accessory?.id === "SkeletonKey")) {
            a.ev("halls_skeleton_door");
          }
        } else if (q === 9) {
          R(9, true);
          a.event.progress++;
        } else if (q === 13) {
          R(10);
          a.event.progress++;
        } else if (q === 14) {
          R(11);
          a.event.progress++;
          a.terminationRequested = true;
        } else {
          let r = a.rnd();
          R(r <= 0.333 ? "6a" : r <= 0.666 ? "6b" : "6c");
          if (a.rnd() < 0.5) {
            a.event.progress++;
          }
        }
      } else if (a.event.key === 2) {
        let q = a.event.progress;
        if (q === 0) {
          R("9a", true);
          a.event.progress++;
        } else if (q === 1) {
          R("10a");
          a.event.progress++;
        } else if (q === 2) {
          R(11);
          a.event.progress++;
          a.terminationRequested = true;
        }
      }
    } else if (k === "fight_start") {
      let e = a.event,
        n = (i) => a.say(S(`log_the_cultist_rebels_encounter_${i}`));
      if (e) {
        if (e.key === 1 && e.progress === 14) {
          n(3);
        } else if (e.key === 2 && e.progress === 2) {
          n(4);
        } else if (a.enemies.length !== 1) {
          n(2);
        } else {
          n(1);
        }
      }
    } else if (k === "kill_PrimordialTitan") {
      a.quest("endlessAgony", 1);
      a.ach("AGONIZING_TITAN");
    } else if (k === "enter_dungeon") {
      say(a, "enter");
    }
  },
};
SCRIPTS.TheLostExpedition = {
  roll(a) {
    if (!a.event) {
      let p = a.progress;
      return p === 2
        ? ["LostMiner"]
        : p === 4
          ? rep("LostMiner", 5)
          : p === 8
            ? ["BleakDisciple", "EldritchHound", "BleakDisciple"]
            : p === 9
              ? ["EldritchHound", "EldritchHound", "BleakDisciple", "EldritchHound", "EldritchHound"]
              : p === 10
                ? ["EldritchHound", "BleakDisciple", "BleakDeacon", "BleakDisciple", "EldritchHound"]
                : p === 14
                  ? ["BleakDisciple", "AvatarOfTheAncient", "BleakDisciple"]
                  : [];
    }
    let q = a.event.progress;
    return q === 5
      ? ["LostMiner", "LostMiner"]
      : q === 7
        ? ["LostMiner", "LostMiner", "TekeliLiFirstApostle", "LostMiner", "LostMiner"]
        : [];
  },
  search() {
    return true;
  },
  trigger(a, k) {
    let R = (n, sig) => {
      let t = S(`log_the_lost_expedition_room_${n}`);
      if (sig) {
        a.sig(t);
      } else {
        a.say(t);
      }
    };
    if (k === "enter_room") {
      if (a.event) {
        let q = a.event.progress;
        if (q === 1) {
          R("12a", true);
          let barrier = a.pet?.barrier ?? 0;
          for (let p of a.party) {
            if (p.hp > 0) {
              let d = a.hit(p, 40, false, barrier);
              a.bad(
                S("log_the_lost_expedition_fall_damage")
                  .replace("%s", p.def?.name ?? "")
                  .replace("%d", d),
              );
              a.checkDeath(p);
            }
          }
        } else if (q >= 2 && q <= 7) {
          R(`${10 + q}a`);
        } else if (q === 8) {
          R("19a");
          a.terminationRequested = true;
        }
        a.event.progress = Math.min(8, a.event.progress + 1);
      } else {
        let p = a.progress;
        if (p >= 1 && p <= 15) {
          R(p);
        }
        if (p === 11 && a.rnd() < 0.2) {
          a.ev("lost_expedition_trapdoor");
        }
        if (p === 15) {
          a.terminationRequested = true;
        }
      }
    } else if (k === "kill_AvatarOfTheAncient") {
      a.quest("eldritchHorror", 1);
      a.ach("COSMIC_HORROR");
    } else if (k === "fight_start") {
      let E = (n) => a.say(S(`log_the_lost_expedition_encounter_${n}`));
      if (a.event) {
        if (a.event.progress === 5) {
          E("6a");
        } else if (a.event.progress === 7) {
          E("7a");
        }
      } else {
        let m = {
          2: 1,
          4: 2,
          8: 3,
          9: 4,
          10: 5,
          14: 6,
        }[a.progress];
        if (m) {
          E(m);
        }
      }
    } else if (k === "kill_TekeliLiFirstApostle") {
      a.ach("THE_APOSTLE");
    } else if (k === "enter_dungeon") {
      say(a, "enter");
    }
  },
};
