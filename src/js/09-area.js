var ACTION = {
  ENTER_DUNGEON: 0,
  ENTER_ROOM: 1,
  FIGHT: 2,
  LOOT: 3,
  SEARCH: 4,
  RESPAWN: 5,
  FLEE: 6,
};
var ACTION_TURNS = {
  0: 5,
  1: 5,
  2: 2,
  3: 5,
  4: 5,
  5: 18,
  6: 12,
};
var MAX_PROGRESS = 250;
var Area = class {
  constructor(def, world) {
    this.def = def;
    this.id = def.id;
    this.world = world;
    this.unlocked = false;
    this.progress = 0;
    this.maxProgress = 0;
    this.exploringIds = [];
    this.drops = [];
    this.action = null;
    this.party = [];
    this.enemies = [];
    this.corpses = [];
    this.fighting = [];
    this.acting = null;
    this.turnsFighting = 0;
    this.localDarkness = 0;
    this.turnEndRequested = false;
    this.terminationRequested = false;
    this.restartRequested = false;
    this.recap = newRecap();
    this.logs = [];
    this.logging = true;
    this.event = null;
    this.pet = null;
    this.ps = null;
    this.script = SCRIPTS[def.id] ?? null;
  }
  rnd() {
    return rnd();
  }
  ev(name) {
    this.event = {
      name,
      key: EVENT_KEY[name] ?? 0,
      progress: 0,
    };
    return this.event;
  }
  say(t) {
    this.log(t);
  }
  fl(key, args, flags = "") {
    this.log(F(key, ...args), flags);
  }
  sig(t) {
    this.log(t, "y");
  }
  good(t) {
    this.log(t, "g");
  }
  bad(t) {
    this.log(t, "r");
  }
  quest(name, n) {
    this.world.quest?.(name, n);
  }
  questTo(name, v) {
    this.world.questTo?.(name, v);
  }
  ach(name) {
    this.world.ach?.(name);
  }
  seeEnemy(cls) {
    this.world.seeEnemy?.(cls);
  }
  gotUnique(id) {
    return !!this.got?.includes(id);
  }
  hit(u, dmg, magic, flat) {
    return applyDamage(u, dmg, magic, flat, 0);
  }
  trigger(key) {
    this.script?.trigger?.(this, key);
  }
  darkness() {
    return this.script?.darkness ? this.script.darkness(this) : (this.def.darkness ?? 0);
  }
  get type() {
    return this.def.areaType ?? 0;
  }
  get isDungeon() {
    return this.type === 0;
  }
  get epicCleared() {
    let c = this.script?.completeAt;
    return this.type === 2 && !!c && this.maxProgress >= c;
  }
  completed() {
    let c = this.script?.completeAt;
    return !!c && this.maxProgress >= c && this.drops.length === 0;
  }
  magicAmp() {
    return this.script?.magicAmp ? this.script.magicAmp(this) : (this.def.magicAmp ?? 1);
  }
  log(msg, kind = "") {
    if (this.logging) {
      msg = norm(msg);
      if (!kind) {
        kind = LOG_KIND.get(msg) ?? "";
      }
      this.logs.push(kind ? "" + kind + "" + msg : msg);
      if (this.logs.length > 120) {
        this.logs.shift();
      }
    }
  }
  tick() {
    if (this.exploringIds.length) {
      setQuestArea(this);
      if (this.terminationRequested) return this.terminate();
      if (!this.party.length || this.restartRequested) {
        this.setup();
      }
      if (this.action) {
        this.action.passed++;
        this.recap.seconds++;
      } else {
        this.resetParty(true);
        this.action = {
          type: ACTION.ENTER_DUNGEON,
          passed: 0,
        };
        this.initDarkness();
      }
      if (this.action.passed >= ACTION_TURNS[this.action.type]) {
        this.performAction();
      }
    }
  }
  setAction(t) {
    this.action = {
      type: t,
      passed: 0,
    };
  }
  terminate() {
    this.exploringIds = [];
    this.petId = null;
    this.ps = null;
    this.pet = null;
    for (let a of this.party) {
      if (!a.isMinion) {
        a.minion = null;
      }
    }
    this.party = [];
    this.enemies = [];
    this.corpses = [];
    this.fighting = [];
    this.acting = null;
    this.action = null;
    this.turnsFighting = 0;
    this.terminationRequested = false;
    this.event = null;
    if (this.progress < MAX_PROGRESS) {
      this.progress = 0;
    }
  }
  setup() {
    this.restartRequested = false;
    this.enemies = [];
    this.corpses = [];
    this.fighting = [];
    this.acting = null;
    this.action = null;
    this.turnsFighting = 0;
    this.event = this.resumeAt != null && this.event?.name === "will_o_wisp_hunt" ? this.event : null;
    if (this.resumeAt != null) {
      this.progress = this.resumeAt;
    } else if (this.progress < MAX_PROGRESS || !this.isDungeon) {
      this.progress = 0;
    }
    this.resumeAt = null;
    this.refreshPet();
    for (let a of this.party) {
      if (!a.isMinion) {
        a.minion = null;
      }
    }
    let all = this.world.advs();
    this.party = this.exploringIds.map((id) => all.find((a) => a.id === id)).filter(Boolean);
  }
  initDarkness() {
    let bright = 0;
    bright += this.ps?.bright ?? 0;
    for (let a of this.party) {
      if (a.hp > 0) {
        bright += darknessReduction(a);
      }
    }
    this.localDarkness = Math.max(0, this.darkness() - bright);
  }
  resetParty(clearMana) {
    for (let a of this.party) {
      a.hp = maxHp(a);
      a.shield = 0;
      a.pos = [];
      a.neg = [];
      if (clearMana) {
        a.mana = 0;
      }
    }
  }
  alive() {
    return this.party.filter((a) => a.hp > 0 && !a.isMinion).length;
  }
  performAction() {
    let raid2 = !this.isDungeon,
      wipe = () => {
        if (raid2) {
          this.terminationRequested = true;
        }
        this.fl("log_defeat", [], "r");
        this.setAction(ACTION.RESPAWN);
      };
    switch (this.action.type) {
      case ACTION.ENTER_DUNGEON:
        this.trigger("enter_dungeon");
        this.setAction(ACTION.ENTER_ROOM);
        break;
      case ACTION.ENTER_ROOM: {
        this.refreshPet();
        if (raid2) {
          this.incrementProgress();
        }
        this.enterRoom();
        if (this.alive() === 0) return wipe();
        this.enemies = this.rollEnemies();
        if (!this.enemies.length) {
          this.setAction(raid2 ? ACTION.ENTER_ROOM : ACTION.SEARCH);
          break;
        }
        this.trigger("fight_start");
        this.turnsFighting = -1;
        this.acting = null;
        this.corpses = [];
        this.fighting = [];
        this.setAction(ACTION.FIGHT);
        break;
      }
      case ACTION.FIGHT:
        if (this.alive() === 0) {
          wipe();
        } else if (!this.enemies.length) {
          this.fl("log_victory", [], "g");
          this.trigger("victory");
          this.collectExperience();
          this.setAction(ACTION.LOOT);
        } else if (this.turnsFighting >= 400 && this.isDungeon) {
          this.setAction(ACTION.FLEE);
        } else {
          let nc = this.corpses.length;
          this.fightTurn();
          this.petAttack();
          this.petHeal();
          this.petExecution();
          this.petCast();
          if (this.corpses.length - nc >= 4) {
            this.quest("tabulaRasa", 1);
          }
          this.setAction(ACTION.FIGHT);
        }
        break;
      case ACTION.LOOT:
        this.loot();
        this.setAction(raid2 ? ACTION.ENTER_ROOM : ACTION.SEARCH);
        break;
      case ACTION.SEARCH:
        this.searchRoom();
        if (this.alive() === 0) return wipe();
        if (this.isDungeon) {
          this.incrementProgress();
        }
        this.setAction(ACTION.ENTER_ROOM);
        break;
      case ACTION.RESPAWN:
        this.recap.wipes++;
        this.resetParty(false);
        this.enemies = [];
        this.corpses = [];
        if (this.progress < MAX_PROGRESS) {
          this.progress = 0;
        }
        this.trigger("respawn");
        this.setAction(ACTION.ENTER_ROOM);
        break;
      case ACTION.FLEE:
        this.fl("log_flee", []);
        this.trigger("flee");
        this.enemies = [];
        this.corpses = [];
        this.setAction(ACTION.ENTER_ROOM);
        break;
    }
  }
  incrementProgress() {
    this.quest("longMarch", 1);
    this.recap.rooms++;
    if (!(this.progress >= MAX_PROGRESS)) {
      (this.progress++,
        this.maxProgress < this.progress &&
          ((this.maxProgress = this.progress),
          this.type === 2 && this.progress === this.script?.completeAt && (this.clearedAt = Date.now())));
      for (let u of this.def.unlocks ?? []) {
        let name = D.areas[u.area]?.name ?? u.area;
        this.world.isUnlocked?.(u.area) ||
          (this.log(
            String(T("log_progress")).replace("%s", name).replace("%d", this.progress).replace("%d", u.progress),
          ),
          this.progress >= u.progress &&
            (this.world.unlockArea(u.area), this.log(String(T("log_dungeon_unlocked")).replace("%s", name))));
      }
    }
  }
};
