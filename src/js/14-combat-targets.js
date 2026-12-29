defineMethods(Area, {
  selectTargets(ent, mode, buff) {
    let adv = ent.kind === "adv",
      allies = () => (adv ? this.party : this.enemies),
      foes = () => (adv ? this.enemies : this.party),
      one = (x) => (x ? [x] : null);
    if (mode && typeof mode == "object") {
      let pick = (list, n) => {
          for (let i = list.length - 1; i > 0; i--) {
            let j = Math.floor(rnd() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
          }
          return list.slice(0, n);
        },
        others = () => {
          let l = allies().filter((e) => e.hp > 0),
            o = l.filter((e) => e !== ent);
          return o.length ? o : l;
        };
      if (mode.cleave) {
        let m = this.selectEnemyTarget(ent);
        return m
          ? [
              m,
              ...pick(
                foes().filter((e) => e.hp > 0 && e !== m),
                mode.cleave,
              ),
            ]
          : null;
      }
      if (mode.buff_allies) {
        let rank = buff === "SHELTER" ? (e) => e.hp / maxHp(e) : (e) => -stat(e, "atk");
        return allies()
          .filter((e) => e.hp > 0)
          .sort((a, b) => hasFx(a.pos, buff) - hasFx(b.pos, buff) || rank(a) - rank(b))
          .slice(0, mode.buff_allies);
      }
      if (mode.random_allies) {
        return pick(others(), mode.random_allies);
      }
      if (mode.weakest_allies) {
        return others()
          .sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b))
          .slice(0, mode.weakest_allies);
      }
      let out = [];
      for (let i = 0; i < mode.random_distinct_enemies; i++) {
        let t = this.selectEnemyTarget(ent);
        if (!t) {
          return null;
        }
        out.push(t);
      }
      return out;
    }
    switch (mode) {
      case "lowest_shield_ally":
        return one(this.lowestShieldAlly(ent));
      case "most_negative_conditions_or_lowest_relative_ally": {
        let l = allies();
        if (!l.length) {
          return null;
        }
        let best = null;
        for (let e of l) {
          if (e.hp > 0 && (!best || e.neg.length > best.neg.length)) {
            best = e;
          }
        }
        return best ? (best.neg.length === 0 ? this.selectTargets(ent, "lowest_relative_ally") : [best]) : null;
      }
      case "lowest_absolute_ally":
        return one(this.lowestHp(ent, false, true));
      case "lowest_relative_ally":
        return one(this.lowestHp(ent, false, false));
      case "lowest_absolute_enemy":
        return one(this.lowestHp(ent, true, true));
      case "highest_absolute_enemy":
        return one(this.lowestHp(ent, true, true, -1));
      case "lowest_relative_enemy":
        return one(this.lowestHp(ent, true, false));
      case "random":
        return one(this.randomTarget(ent, false));
      case "random_except_self":
        return one(this.randomTarget(ent, true));
      case "random_enemy":
        return one(this.selectEnemyTarget(ent));
      case "random_ally": {
        let l = allies();
        return l.length ? [l[Math.floor(rnd() * l.length)]] : null;
      }
      case "random_ally_except_self": {
        let l = allies().filter((e) => e !== ent && e.hp > 0);
        return l.length ? [l[Math.floor(rnd() * l.length)]] : null;
      }
      case "all": {
        let l = [...this.party, ...this.enemies];
        return l.length ? l : null;
      }
      case "all_enemies": {
        let l = [...foes()];
        return l.length ? l : null;
      }
      case "all_allies": {
        let l = [...allies()];
        return l.length ? l : null;
      }
      case "all_except_self": {
        let l = [...this.party, ...this.enemies].filter((e) => e !== ent);
        return l.length ? l : null;
      }
      default:
        return null;
    }
  },
  tauntedBy(ent, list) {
    let t = ent.neg.find((e) => e.type === "TAUNT");
    return t ? (list.includes(t.cause) ? t.cause : (removeFx(ent, t), null)) : null;
  },
  weighted(list) {
    let out = [];
    for (let e of list) {
      if (e.hp > 0) {
        for (let i = 0; i < threat(e); i++) {
          out.push(e);
        }
      }
    }
    return out;
  },
  selectEnemyTarget(ent) {
    let adv = ent.kind === "adv",
      list = [...(adv ? this.enemies : this.party)];
    if (ent.team !== 0) {
      for (let e of this.enemies) {
        if (e.team !== ent.team) {
          list.push(e);
        }
      }
    }
    if (!list.length) {
      return null;
    }
    let tb = this.tauntedBy(ent, list);
    if (tb) {
      return tb;
    }
    let w = this.weighted(list);
    if (!adv && this.ps && this.ps.decoy > 0 && rnd() < this.ps.decoy / (w.length + this.ps.decoy)) {
      this.fl("log_pet_decoy", [this.petName(), this.acting ? nameOf(this.acting) : ""]);
      return null;
    }
    return w.length ? w[Math.floor(rnd() * w.length)] : null;
  },
  randomTarget(ent, exceptSelf) {
    let list = [...this.enemies, ...this.party].filter((e) => !(exceptSelf && e === ent));
    if (!list.length) {
      return null;
    }
    let tb = this.tauntedBy(ent, list);
    if (tb) {
      return tb;
    }
    let w = this.weighted(list);
    return w.length ? w[Math.floor(rnd() * w.length)] : null;
  },
  lowestHp(ent, enemySide, absolute, sign = 1) {
    let adv = ent.kind === "adv",
      list = enemySide ? (adv ? this.enemies : this.party) : adv ? this.party : this.enemies;
    list = [...list];
    if (!enemySide) {
      list.sort((a, b) => b.neg.length - a.neg.length);
    }
    let tb = this.tauntedBy(ent, list);
    if (tb) {
      return tb;
    }
    let best = null;
    for (let e of list) {
      if (!(e.hp <= 0)) {
        if (!best || (!absolute && best.hp / maxHp(best) > e.hp / maxHp(e)) || (absolute && best.hp * sign > e.hp * sign)) {
          best = e;
        }
      }
    }
    return best;
  },
  lowestShieldAlly(ent, skip) {
    let list = [...(ent.kind === "adv" ? this.party : this.enemies)].filter((e) => !skip?.has(e));
    for (let i = list.length - 1; i > 0; i--) {
      let j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    let best = null;
    for (let e of list) {
      if (e.hp <= 0) {
        continue;
      }
      let m = maxHp(e);
      if (!best || (e.shield < Math.trunc(0.2 * m) && e.shield / m < best.shield / maxHp(best))) {
        best = e;
      }
    }
    return best;
  },
});
