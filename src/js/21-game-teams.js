defineMethods(Game, {
  sendTeam(areaId, ids, petId = null) {
    let a = this.areas[areaId];
    if (!a?.unlocked) {
      return fail("Area is not unlocked.");
    }
    if (a.epicCleared) {
      return fail("This Epic Raid is cleared. It opens again in " + epicLeft(a) + ".");
    }
    if (a.def.kind === "raid" && !a.tries) {
      return fail(
        `No free attempt left today. Buy an extra attempt for ${raidRefillCost(a.id)} gems, or wait for midnight.`,
      );
    }
    if (a.exploringIds.length) {
      return fail("A team is already in this area.");
    }
    if (!ids.length) {
      return fail("No adventurer selected.");
    }
    let max = a.def.adventurersNumber ?? 4;
    if (ids.length > max) {
      return fail(`Max ${max} adventurers.`);
    }
    let busy = this.busyIds();
    return ids.some((i) => busy.has(i))
      ? fail("An adventurer is in another area.")
      : petId != null && !this.pets.some((p) => p.id === petId)
        ? fail("Pet not found.")
        : petId != null && Object.values(this.areas).some((x) => x.exploringIds.length && x.petId === petId)
          ? fail("The pet is in another area.")
          : ((a.exploringIds = [...ids]),
            (a.petId = petId),
            a.def.kind === "raid" && (a.tries = false),
            (a.party = []),
            (a.action = null),
            (a.logs = []),
            (a.recap = newRecap()),
            ok());
  },
  refillRaid(areaId) {
    let a = this.areas[areaId];
    if (!a || a.def.kind !== "raid") {
      return fail("Not a raid.");
    }
    if (a.epicCleared) {
      return fail("This Epic Raid is cleared; it opens again by itself.");
    }
    if (a.tries) {
      return fail("You still have an attempt.");
    }
    let c = raidRefillCost(a.id);
    if (this.gems < c) {
      return fail(`An extra attempt costs ${c} gems.`);
    }
    this.gems -= c;
    a.tries = true;
    return ok();
  },
  recall(areaId) {
    let a = this.areas[areaId];
    if (!a || !a.exploringIds.length) {
      return fail("No team.");
    }
    a.terminationRequested = true;
    a.tick();
    return ok();
  },
  collectDrops(areaId) {
    let a = this.areas[areaId],
      newTypes = a.drops.filter((d) => !(d.id in this.items)).length;
    if (newTypes > this.spaceLeft()) {
      return fail(`Storage is missing ${newTypes - this.spaceLeft()} slots.`);
    }
    let favs = this.pets.filter((p) => p.favourite),
      feedPower = 0;
    for (let d of a.drops) {
      if (favs.length && (D.items[d.id]?.type === "food" || (D.items[d.id]?.feedPower > 0 && !D.items[d.id].hatch))) {
        feedPower += (D.items[d.id].feedPower ?? 0) * d.n;
      } else {
        this.addItem(d.id, d.n);
      }
    }
    if (favs.length) {
      for (let p of favs) {
        feed(p, Math.trunc(feedPower / favs.length));
      }
    }
    let got = a.drops.length,
      loot = {
        area: a.id,
        items: a.drops.map((d) => ({
          id: d.id,
          n: d.n,
        })),
        report: a.recap,
      };
    a.drops = [];
    a.recap = newRecap();
    return ok({
      got,
      loot,
    });
  },
  raidCompleted(id) {
    let a = this.areas[id],
      last = a?.script?.completeAt ?? a?.script?.spec?.last;
    return !!a && last != null && (a.cleared || a.maxProgress >= last);
  },
  dungeonOrder() {
    return [
      "EnchantedForest",
      "TheDesert",
      "EternalBattlefield",
      "TheGoldenCity",
      "BlackwaterPort",
      "FrostbitePeaks",
      "ObsidianMines",
      "TheSouthernGrove",
      "BarrenWastelands",
      "HiddenCityOfLarox",
      "LostLands",
    ];
  },
  difficulty() {
    let n = 0;
    for (let id of this.dungeonOrder()) {
      if (!this.areas[id].unlocked) {
        break;
      }
      n++;
    }
    return n;
  },
});
