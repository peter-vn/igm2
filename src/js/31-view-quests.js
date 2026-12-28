function questCard(q, reward, claimId, gem) {
  let def = D.quests.find((x) => x.key === q.key),
    done = q.progress >= q.target,
    pct = Math.min(100, (q.progress / q.target) * 100),
    name = String(def?.name ?? q.key).replace(/^"|"$/g, ""),
    desc = String(def?.desc ?? "")
      .replace(/^"|"$/g, "")
      .replace("%d", fmt(q.target));
  return `<div class="o-quest"><div class="o-qmain"><div class="o-qtop"><b>${esc(name)}</b>${done ? "" : `<span class="o-qrew">${reward}${gem ? pic("gem") : ""}</span>`}</div>
    <div class="o-qbar"><i style="width:${pct}%"></i></div><div class="o-qdesc">${esc(desc)}</div></div>${done ? `<button class="o-qclaim o-box o-brass" data-act="claimQ" data-id="${claimId ?? q.key}"><span>${reward}</span>${gem ? pic("gem") : ""}</button>` : ""}</div>`;
}
var stars = (n) => "\u2605".repeat(n);
function viewQuests() {
  let g = ctx.game,
    Q2 = g.quests,
    n = new Date(),
    ms = new Date(n.getFullYear(), n.getMonth(), n.getDate() + (7 - n.getDay())) - n,
    left = S2(
      "time_days_hours_minutes",
      Math.trunc(ms / 864e5),
      Math.trunc((ms % 864e5) / 36e5),
      Math.trunc((ms % 36e5) / 6e4),
    ),
    foot = Q2.refreshed ? "" : `<button class="tx lft orange" data-act="refreshQ">${esc(S2("refresh"))}</button>`,
    head = `<div class="o-mhead"><b>${esc(S2("dialog_quests_new"))}</b><b>${esc(left)}</b></div>`;
  if (!Q2.seen) {
    return {
      title: S2("dialog_quests_title"),
      foot,
      body: head,
    };
  }
  g.syncQuests();
  let kings = Q2.kings.length
      ? `<div class="o-qgrp"><div class="o-qhead"><b>${esc(String(S2("quest_group_name_kings_quests")).replace(/^"|"$/g, ""))}</b></div>${Q2.kings
          .map((q) =>
            questCard(
              q,
              S2(
                "dialog_quests_gems_formatted",
                {
                  1: 10,
                  2: 20,
                  3: 40,
                  4: 100,
                }[q.rarity],
              ),
              null,
              true,
            ),
          )
          .join("")}</div>`
      : "",
    colleges = DOCTRINES.map((d) => {
      let heroes = g.advs.filter((a) => Q2.hero[a.id] && Q2.hero[a.id].doc === d);
      if (!heroes.length) {
        return "";
      }
      let l = Q2.lp[d],
        max = l.level >= MAX_LP,
        rows = heroes
          .map((a) => {
            let h = Q2.hero[a.id];
            return `<div class="o-qhero"><span class="o-qhn">${esc(a.nick)} <small>(${esc(a.def.name)})</small></span></div>
        ${
          h.q
            ? questCard(
                {
                  ...h.q,
                  key: h.q.key,
                },
                stars(
                  {
                    1: 1,
                    2: 2,
                    3: 3,
                    4: 5,
                  }[h.q.rarity],
                ),
                "h:" + a.id,
                false,
              )
            : ""
        }`;
          })
          .join("");
      return `<div class="o-qgrp"><div class="o-qhead"><b>${esc(S2("quest_group_name_college_of_" + d.toLowerCase()))}</b></div><div class="o-qhero"><span class="o-qprog ${max ? "o-ascn" : ""}">${esc(max ? S2("max") : S2("dialog_quests_progress_formatted", starsToNext(l.level) - l.progress))}</span><b class="o-qlp ${max ? "o-ascn" : "brass"}">${l.level ? esc(S2("dialog_quests_lp_formatted", l.level)) : ""}</b></div>${rows}</div>`;
    }).join("");
  return {
    title: S2("dialog_quests_title"),
    foot,
    body: `${head}<div class="o-quests">${kings}${colleges}</div>`,
  };
}
