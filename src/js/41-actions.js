var VIEW_ACTIONS = {
  stToggle: (b, id, g, advId, e, act) => {
    ui.stOpen = !(ui.stOpen ?? false);
    render();
  },
  rcToggle: (b, id, g, advId, e, act) => {
    ui.rcOpen = !(ui.rcOpen ?? false);
    render();
  },
  moon: (b, id, g, advId, e, act) => {
    let a = g.areas[id];
    if (!a || !(a.darkness?.() > 0)) {
      return;
    }
    let d = Math.max(0, Math.trunc(a.localDarkness ?? 0));
    info(
      S2(
        d === 0
          ? "log_darkness_0"
          : d <= 25
            ? "log_darkness_1_25"
            : d <= 50
              ? "log_darkness_26_50"
              : d <= 75
                ? "log_darkness_51_75"
                : "log_darkness_76_100",
        d,
      ),
      S2("darkness_dialog_title"),
    );
  },
  help: (b, id, g, advId, e, act) => {
    info(b.dataset.help ?? "", b.dataset.ttl ?? "");
  },
  hpage: (b, id, g, advId, e, act) => {
    ui.hpage = Math.max(0, Math.min(2, (ui.hpage ?? 0) + Number(b.dataset.d)));
    render();
  },
  hh: (b, id, g, advId, e, act) => {
    ui.hh = ui.hh === b.dataset.k ? null : b.dataset.k;
    render();
  },
  hpick: (b, id, g, advId, e, act) => {
    ui.hpick = b.dataset.slot || null;
    render();
  },
  eh: (b, id, g, advId, e, act) => {
    ui.eh = ui.eh === b.dataset.k ? null : b.dataset.k;
    render();
  },
  skip: (b, id, g, advId, e, act) => {
    let h = Number(String(document.querySelector("#skiph")?.value ?? "").replace(",", "."));
    if (!(h >= 0.02)) {
      toast("Type the hours to skip (at least 0.02).");
      return;
    }
    ui.skipH = Math.min(168, h);
    g.lastAccess -= ui.skipH * 36e5;
    render();
  },
  speed: (b, id, g, advId, e, act) => {
    g.speed = Math.min(Number(b.dataset.v), g.speedLimit());
    render();
  },
  save: (b, id, g, advId, e, act) => {
    g.save();
    toast("Saved.");
  },
  kingmsg: (b, id, g, advId, e, act) => {
    let n = g.msgs.toShow.shift();
    ui.dlg = "message";
    ui.oid = n;
    ui.helpOn = false;
    render();
  },
  setopt: (b, id, g, advId, e, act) => {
    let k = b.dataset.k;
    set[k] = k === "sellAmt" || k === "craftAmt" ? (set[k] === "MAX" ? "1" : "MAX") : !set[k];
    saveSet();
    render();
  },
  noop: (b, id, g, advId, e, act) => {},
  bset: (b, id, g, advId, e, act) => {
    ui.bRaid = b.dataset.v === "1";
    render();
  },
  sort: (b, id, g, advId, e, act) => {
    let i = Number(b.dataset.i);
    ui.sortDir = ui.sort === i ? -ui.sortDir : 1;
    ui.sort = i;
    render();
  },
};
var HERO_ACTIONS = {
  equipItem: (b, id, g, advId, e, act) => {
    let ad = g.advs.find((x) => x.id === Number(ui.oid)),
      slot = ui.hpick,
      cur = ad?.[slot],
      to = id === "__none" ? null : D.items[id],
      go = () => {
        res(to ? g.equip(ad.id, slot, id) : g.unequip(ad.id, slot));
        ui.hpick = null;
        render();
      };
    if (to && cur && set.confirmSwap && cur.id !== id) {
      ask(S2("change_equipment_body", to.name, cur.name), go, S2("yes"), S2("change_equipment_title"));
    } else {
      go();
    }
  },
  equipBest: (b, id, g, advId, e, act) => {
    let r = g.equipBest(advId);
    res(r, r.n ? S2("equip_best_done", r.n) : S2("equip_best_none"));
    render();
  },
  hire: (b, id, g, advId, e, act) => {
    res(g.hire(Number(b.dataset.i)), "Hired!");
    render();
  },
  dismiss: (b, id, g, advId, e, act) => {
    let ad = g.advs.find((x) => x.id === advId);
    if (!ad) {
      return;
    }
    let area = Object.values(g.areas).find((z) => z.exploringIds.includes(advId));
    ask(
      S2("dismiss_dialog_body", ad.def.name + " " + ad.nick) +
        (area
          ? `

` + S2("dismiss_dialog_dungeon", area.def.name)
          : ""),
      () => {
        res(g.dismiss(advId));
        if (ui.dlg === "hero") {
          ui.dlg = null;
        }
        render();
      },
      S2("yes"),
      S2("dismiss_dialog_title"),
    );
  },
  hmenu: (b, id, g, advId, e, act) => {
    ui.hmenu = ui.hmenu !== true;
    render();
  },
  hmode: (b, id, g, advId, e, act) => {
    ui.hmode = Number(b.dataset.m);
    render();
  },
  hmove: (b, id, g, advId, e, act) => {
    res(g.moveAdv(advId, Number(b.dataset.d)));
    render();
  },
  drink: (b, id, g, advId, e, act) => {
    if (ui.oid === "PotionOfClumsiness") {
      let adv = Number(b.dataset.adv),
        ad = g.advs.find((x) => x.id === adv);
      ask(
        S2("dialog_clumsiness_confirm", ad?.def.name ?? ""),
        () => {
          res(g.drinkPotion(adv, "PotionOfClumsiness"));
          if (!(g.items.PotionOfClumsiness > 0)) {
            ui.dlg = "storage";
          }
          render();
        },
        S2("yes"),
        S2("confirm"),
      );
      return;
    }
    if (ui.oid === "PotionOfRejuvenation") {
      let adv = Number(b.dataset.adv),
        ad = g.advs.find((x) => x.id === adv),
        it = ui.oid;
      ask(
        `Reset ${ad?.nick ?? ""} to their first class at level 1?`,
        () => {
          res(g.drinkPotion(adv, it));
          if (!(g.items[it] > 0)) {
            ui.dlg = "storage";
          }
          render();
        },
        S2("yes"),
      );
      return;
    }
    if (ui.oid === "Intercession") {
      let adv = Number(b.dataset.adv),
        ad = g.advs.find((x) => x.id === adv);
      ask(
        `Ascend ${ad?.nick ?? ""} without resetting the level?`,
        () => {
          res(g.useIntercession(adv), "Ascended!");
          if (!(g.items[ui.oid] > 0)) {
            ui.dlg = "storage";
          }
          render();
        },
        S2("yes"),
      );
      return;
    }
    if (["Evo01Vial", "Evo23Vial", "Evo23Vial2"].includes(ui.oid)) {
      ui.evoAdv = Number(b.dataset.adv);
      ui.dlg = "evo";
      render();
      return;
    }
    if (ui.oid === "Evo12Vial") {
      let adv = Number(b.dataset.adv),
        ad = g.advs.find((x) => x.id === adv),
        it = ui.oid;
      ask(
        `Upgrade the main trait of ${ad?.nick ?? ""} to its "+" version?`,
        () => {
          res(g.useEvo(adv, it), "Trait upgraded.");
          if (!(g.items[it] > 0)) {
            ui.dlg = "storage";
          }
          render();
        },
        S2("yes"),
      );
      return;
    }
    let r = g.drinkPotion(Number(b.dataset.adv), ui.oid);
    res(r);
    if (!(g.items[ui.oid] > 0)) {
      ui.dlg = "storage";
    }
    render();
  },
  recallAdv: (b, id, g, advId, e, act) => {
    res(g.recallAdv(Number(b.dataset.i)), "Recalled.");
    render();
  },
  openDoc: (b, id, g, advId, e, act) => {
    ui.dlg = "doctrine";
    ui.oid = id;
    ui.back = null;
    ui.rfrom = null;
    ui.helpOn = false;
    render();
  },
  ascend: (b, id, g, advId, e, act) => {
    let ad = g.advs.find((x) => x.id === advId);
    if (!ad) {
      return;
    }
    let msg = S2("adventurers_dialog_confirm_ascension_message", ad.def.name, D.advs[g.ascendTarget(ad)].name).replace(
      /%%/g,
      "%",
    );
    ask(
      msg,
      () => {
        if (res(g.ascend(advId), "Ascended!") && ui.dlg === "promo") {
          ui.dlg = "hero";
        }
        render();
      },
      S2("adventurers_dialog_confirm_ascension_ok"),
    );
  },
  evoPick: (b, id, g, advId, e, act) => {
    res(g.useEvo(Number(ui.evoAdv), ui.oid, b.dataset.t), "Trait changed.");
    ui.dlg = g.items[ui.oid] > 0 ? "item" : "storage";
    render();
  },
  setDoctrine: (b, id, g, advId, e, act) => {
    res(g.setDoctrine(advId, $(`#doc-${id}`).value), "Doctrine chosen.");
    render();
  },
  unabil: (b, id, g, advId, e, act) => {
    res(g.unlevelAbility(advId, Number(b.dataset.i)));
    render();
  },
  abil: (b, id, g, advId, e, act) => {
    res(g.levelAbility(advId, Number(b.dataset.i)));
    render();
  },
  resetDoc: (b, id, g, advId, e, act) => {
    let ad = g.advs.find((x) => x.id === advId);
    gemAsk(S2("reset"), S2("dialog_doctrine_confirm_reset", ad?.nick ?? ""), 50, () => {
      res(g.resetDoctrine(advId));
      render();
    });
  },
  promote: (b, id, g, advId, e, act) => {
    let to = b.dataset.to ?? $(`#promo-${id}`)?.value,
      area = Object.values(g.areas).find((z) => z.exploringIds.includes(advId)),
      go = () => {
        if (res(g.promote(advId, to), "Promoted!") && ui.dlg === "promo") {
          ui.dlg = "hero";
        }
        render();
      };
    if (area) {
      ask(
        S2("adventurers_dialog_confirm_promotion_message_extra", area.def.name),
        go,
        S2("adventurers_dialog_confirm_promotion_ok"),
        S2("adventurers_dialog_confirm_promotion_title"),
      );
    } else {
      go();
    }
  },
};
var BUILDING_ACTIONS = {
  cancelSale: (b, id, g, advId, e, act) => {
    let q = g.market[Number(b.dataset.i)];
    if (q) {
      g.market.splice(Number(b.dataset.i), 1);
      res(g.addItem(q.item, q.n));
    }
    render();
  },
  tavernLock: (b, id, g, advId, e, act) => {
    g.tavern.locked = !g.tavern.locked;
    render();
  },
  upgrade: (b, id, g, advId, e, act) => {
    let go = () => {
      res(g.upgrade(b.dataset.k), "Upgraded.");
      render();
    };
    if (set.confirmUpgrade) {
      ask("Upgrade this building?", go, S2("yes"));
    } else {
      go();
    }
  },
  buyOffer: (b, id, g, advId, e, act) => {
    if (res(g.buyOffer(b.dataset.k, Number(b.dataset.i)), "Purchased.")) {
      ui.dlg = "merchant";
    }
    render();
  },
  openGeode: (b, id, g, advId, e, act) => {
    let r = g.openGeode(g.items.Geode ?? 0);
    ui.keepItem = "Geode";
    if (r.gems > 0) {
      info(S2("consume_geode_body", r.gems), S2("consume_geode_title"));
    }
    render();
  },
  qsd: (b, id, g, advId, e, act) => {
    let n = g.items[id] ?? 1;
    ui.sellQty[id] = Math.max(
      1,
      Math.min(n, (ui.sellQty[id] ?? (set.sellAmt === "MAX" ? n : 1)) + Number(b.dataset.d)),
    );
    qsFill(id);
  },
  stSelect: () => {
    ui.stSel = ui.stSel ? null : new Set();
    render();
  },
  stPick: (b, id, g) => {
    let x = ui.stSel;
    if (x) {
      if (!x.delete(id)) {
        if (x.size < marketFree(g)) {
          x.add(id);
        } else {
          0;
        }
      }
      render();
    }
  },
  stSell: (b, id, g) => {
    let list = [...(ui.stSel ?? [])]
      .filter((i) => g.items[i] > 0)
      .slice(0, marketFree(g))
      .map((i) => [i, set.sellAmt === "MAX" ? g.items[i] : 1]);
    if (list.length) {
      ask(
        `Sell for ${fmt(list.reduce((t, [i, n]) => t + sellPrice(D.items[i]) * n, 0))} gold?

${list.map(([i, n]) => `${D.items[i].name} x${n}`).join("\n")}`,
        () => {
          let k = 0;
          for (let [i, n] of list) {
            if (g.sell(i, Math.min(n, g.items[i] ?? 0)).ok) {
              k++;
            }
          }
          ui.stSel = null;
          toast(`${k} listed on the market.`);
          render();
        },
        S2("sell"),
      );
    }
  },
  qsell: (b, id, g, advId, e, act) => {
    let n = Math.max(1, Math.min(g.items[id] ?? 0, ui.sellQty[id] ?? (set.sellAmt === "MAX" ? (g.items[id] ?? 1) : 1)));
    if (res(g.sell(id, n), "Listed on the market.")) {
      closeDlg();
    }
    render();
  },
  sell: (b, id, g, advId, e, act) => {
    ui.back = {
      dlg: "item",
      oid: id,
    };
    ui.dlg = "qsell";
    ui.oid = id;
    render();
  },
  craftopen: (b, id, g, advId, e, act) => {
    var _a;
    let r0 = D.recipes[id];
    if (r0) {
      (_a = ui).craftQty ?? (_a.craftQty = {});
      ui.craftQty[id] = set.craftAmt === "MAX" ? Math.max(1, g.maxCraftable(r0)) : 1;
      ui.back = {
        dlg: ui.dlg,
        oid: ui.oid,
      };
      ui.dlg = "qcraft";
      ui.oid = id;
    }
    render();
  },
  qcd: (b, id, g, advId, e, act) => {
    let r0 = D.recipes[id],
      mx = Math.max(1, g.maxCraftable(r0));
    ui.craftQty[id] = Math.max(1, Math.min(mx, (ui.craftQty[id] ?? 1) + Number(b.dataset.d)));
    qcFill(id);
  },
  qcraft: (b, id, g, advId, e, act) => {
    let r0 = D.recipes[id],
      q = Math.max(1, Math.min(g.maxCraftable(r0), ui.craftQty?.[id] ?? 1));
    if (res(g.craft(id, q), "Queued in the workshop.")) {
      closeDlg();
    }
    render();
  },
  collectOneCraft: (b, id, g, advId, e, act) => {
    res(g.collectCraftedAt(Number(b.dataset.i)));
    render();
  },
  collectOneSale: (b, id, g, advId, e, act) => {
    toast(`+${fmt(g.collectSoldAt(Number(b.dataset.i)))} gold`);
    render();
  },
  cancelCraft: (b, id, g, advId, e, act) => {
    res(g.cancelCraft(Number(b.dataset.i)));
    render();
  },
};
var PET_ACTIONS = {
  hatch: (b, id, g, advId, e, act) => {
    var _a;
    if (g.pets.length >= cap.shelter(g)) {
      info(S2("consume_egg_no_spaces_body"), S2("consume_egg_no_spaces_title"));
      return;
    }
    let r = g.hatchEgg(id);
    if (res(r)) {
      ui.keepItem = id;
      (_a = ui).stack ?? (_a.stack = []);
      if (ui.dlg) {
        ui.stack.push({
          dlg: ui.dlg,
          oid: ui.oid,
          okind: ui.okind,
        });
      }
      ui.dlg = "pet";
      ui.oid = r.pet.id;
    }
    render();
  },
  petMergeTo: (b, id, g, advId, e, act) => {
    let src = g.pets.find((x) => x.id === advId),
      dst = g.pets.find((x) => x.id === Number(b.dataset.to));
    if (!src || !dst) {
      return;
    }
    let pa = Object.values(g.areas).find((x) => x.petId === src.id && x.exploringIds.length);
    ask(
      S2("pet_merge_body", D.strings[D.pets[src.cls].nameKey], D.strings[D.pets[dst.cls].nameKey]) +
        (pa
          ? `

` + S2("dismiss_dialog_dungeon_pet", pa.def.name)
          : ""),
      () => {
        if (res(g.mergePet(src.id, dst.id))) {
          petGone();
        }
        render();
      },
      S2("yes"),
      S2("pet_merge"),
    );
  },
  petFeedTo: (b, id, g, advId, e, act) => {
    res(g.feedPetItem(Number(b.dataset.adv), id, ui.feedAll !== false));
    render();
  },
  feedAll: (b, id, g, advId, e, act) => {
    ui.feedAll = ui.feedAll === false;
    render();
  },
  petFree: (b, id, g, advId, e, act) => {
    let pa = Object.values(g.areas).find((x) => x.petId === advId && x.exploringIds.length);
    ask(
      S2("pet_set_free_body", D.strings[D.pets[g.pets.find((x) => x.id === advId)?.cls]?.nameKey] ?? "") +
        (pa
          ? `

` + S2("dismiss_dialog_dungeon_pet", pa.def.name)
          : ""),
      () => {
        res(g.freePet(advId));
        petGone();
        render();
      },
      S2("yes"),
    );
  },
  petFav: (b, id, g, advId, e, act) => {
    res(g.toggleFavourite(advId));
    render();
  },
  autofeed: (b, id, g, advId, e, act) => {
    res(g.buyAutofeed());
    render();
  },
  petSet: (b, id, g, advId, e, act) => {
    ui.pet[b.dataset.area] = ui.pet[b.dataset.area] === Number(id) ? null : Number(id);
    ui.back = null;
    ui.dlg = "area";
    ui.oid = b.dataset.area;
    render();
  },
};
var EXPEDITION_ACTIONS = {
  send: (b, id, g, advId, e, act) => {
    let sel = ui.sel[id] ?? new Set(),
      pet = ui.pet?.[id] ?? null;
    if (res(g.sendTeam(id, [...sel], pet))) {
      ui.sel[id] = new Set();
      ui.pet[id] = null;
      ui.lastEx = true;
      if (!set.openDungeon) {
        ui.dlg = null;
      }
      render();
    }
  },
  rowSet: (b, id, g) => {
    let a = g.advs.find((x) => x.id === Number(id));
    if (a) {
      a.row = b.dataset.row;
      g.save();
      render();
    }
  },
  slotDel: (b, id, g, advId, e, act) => {
    ui.sel[b.dataset.area]?.delete(Number(id));
    render();
  },
  pickAdv: (b, id, g, advId, e, act) => {
    let ar = g.areas[b.dataset.area],
      s = ui.sel[b.dataset.area] ?? (ui.sel[b.dataset.area] = new Set());
    if (s.size < (ar.def.adventurersNumber ?? 4)) {
      s.add(Number(id));
    }
    ui.back = null;
    ui.dlg = "area";
    ui.oid = b.dataset.area;
    render();
  },
  teamClear: (b, id, g, advId, e, act) => {
    ui.sel[id] = new Set();
    ui.pet[id] = null;
    render();
  },
  teamSave: (b, id, g, advId, e, act) => {
    let s = ui.sel[id] ?? new Set();
    set.teams = {
      ...(set.teams ?? {}),
      [id]: {
        ids: [...s],
        pet: ui.pet[id] ?? null,
      },
    };
    saveSet();
    toast("Team saved.");
  },
  teamLoad: (b, id, g, advId, e, act) => {
    let t = set.teams?.[id];
    if (!t) {
      toast("No saved team.", true);
      return;
    }
    let ar = g.areas[id],
      busy = g.busyIds();
    ui.sel[id] = new Set(
      t.ids.filter((x) => g.advs.some((y) => y.id === x) && !busy.has(x)).slice(0, ar.def.adventurersNumber ?? 4),
    );
    ui.pet[id] = t.pet != null && g.pets.some((p) => p.id === t.pet) && !g.petBusy(t.pet) ? t.pet : null;
    render();
  },
  recall: (b, id, g, advId, e, act) => {
    let go = () => {
      res(g.recall(id), "Team recalled.");
      ui.dlg = null;
      render();
    };
    if (set.confirmRetreat) {
      ask(S2("retreat_confirmation"), go, S2("yes"));
    } else {
      go();
    }
  },
  collect: (b, id, g, advId, e, act) => {
    let r = g.collectDrops(id);
    if (res(r)) {
      ui.loot = r.loot;
      ui.back = null;
      ui.dlg = "loot";
      let ar = g.areas[id];
      if (ar?.def.areaType === 2 && r.got && ar.completed()) {
        info(S2("epic_raid_completed_body", ar.def.name), S2("epic_raid_completed_title"));
      }
    }
    render();
  },
};
var ACCOUNT_ACTIONS = {
  claimQ: (b, id, g, advId, e, act) => {
    let r = g.claimQuest(id);
    if (res(r)) {
      toast(r.gems ? `+${r.gems} gems` : `+${r.stars} stars ${r.doctrine}`);
    }
    render();
  },
  refreshQ: (b, id, g, advId, e, act) => {
    gemAsk(
      S2("dialog_quests_refresh_title"),
      S2("dialog_quests_refresh_description"),
      g.questRefreshCost?.() ?? 0,
      () => {
        res(g.refreshQuests(), "Quests refreshed.");
        render();
      },
    );
  },
  redeem: (b, id, g, advId, e, act) => {
    let r = g.redeem($("#giftcode")?.value);
    if (res(r, r.ok ? r.msg : "")) {
      ui.dlg = null;
    }
    render();
  },
  export: (b, id, g, advId, e, act) => {
    g.exportCode().then((c) => {
      $("#savebox").value = c;
    });
  },
  import: (b, id, g, advId, e, act) => {
    g.importCode($("#savebox").value).then((okk) => {
      if (okk) {
        toast("Imported.");
        g.save();
        render();
      } else {
        toast("Invalid save code.", true);
      }
    });
  },
  wipe: (b, id, g, advId, e, act) => {
    ask(
      "Erase all progress and start again from the beginning? Hero, items, redeemed codes and settings are all deleted.",
      () => {
        g.noSave = true;
        try {
          g.storage.removeItem(SAVE_KEY);
          localStorage.removeItem("blank_map_settings");
        } catch {}
        location.reload();
      },
      S2("yes"),
    );
  },
};
