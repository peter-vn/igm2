var svgI = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="var(--k9)" aria-hidden="true">${d}</svg>`;
var MENU_ICON = {
  settings: svgI(
    '<path d="M10 2h4l.6 2.6 2.2.9 2.3-1.4 2.8 2.8-1.4 2.3.9 2.2L24 12v0l-2.6.6-.9 2.2 1.4 2.3-2.8 2.8-2.3-1.4-2.2.9L14 22h-4l-.6-2.6-2.2-.9-2.3 1.4-2.8-2.8 1.4-2.3-.9-2.2L0 12l2.6-.6.9-2.2-1.4-2.3 2.8-2.8 2.3 1.4 2.2-.9z"/><circle cx="12" cy="12" r="4" fill="var(--k1)"/>',
  ),
  help: svgI(
    '<path d="M4 3h7a3 3 0 0 1 1 .2V21a3 3 0 0 0-1-.2H4zM20 3h-7a3 3 0 0 0-1 .2V21a3 3 0 0 1 1-.2h7z"/><path d="M6 7h4M6 10h4M14 7h4M14 10h4" stroke="var(--k1)" stroke-width="1.5"/>',
  ),
  redeem: svgI(
    '<rect x="2" y="9" width="20" height="13" rx="1"/><rect x="1" y="6" width="22" height="4" rx="1"/><rect x="11" y="6" width="2" height="16" fill="var(--k1)"/><path d="M12 6c-2-4-6-4-6-1.5S9 6 12 6zm0 0c2-4 6-4 6-1.5S15 6 12 6z"/>',
  ),
  data: svgI(
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 7v4c0 1.7 3.6 3 8 3s8-1.3 8-3V7c0 1.7-3.6 3-8 3S4 8.7 4 7zm0 6v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4c0 1.7-3.6 3-8 3s-8-1.3-8-3z"/>',
  ),
  save: svgI(
    '<path d="M3 3h15l3 3v15H3z"/><rect x="6" y="3" width="10" height="6" fill="var(--k1)"/><rect x="12" y="4" width="3" height="4"/><rect x="6" y="13" width="12" height="7" fill="var(--k1)"/>',
  ),
};
var MENU_DLG = {
  menu() {
    let it = (ic, label, attr) =>
        `<button class="dri" ${attr}><span class="dic">${ic}</span><span>${esc(label)}</span></button>`,
      im = (n, fb) => pic(n) || fb;
    return {
      title: "",
      drawer: true,
      body: `<div class="drawer">
      ${it(vec("drawer_icon_settings") || MENU_ICON.settings, S2("drawer_settings_title"), 'data-open="settings"')}
      ${it(im("drawer_icon_recall_adventurers", ""), S2("drawer_recall_adventurers_title"), 'data-open="recall"')}
      ${it(im("drawer_icon_king_message", ""), S2("drawer_messages_received_title"), 'data-open="messages"')}
      ${it(im("drawer_icon_faq", "?"), S2("drawer_faq_title"), 'data-open="faq"')}${it(MENU_ICON.help, "Help", 'data-open="help"')}
      ${it(im("drawer_icon_bestiary", ""), S2("drawer_bestiary_title"), 'data-open="bestiary"')}
      ${it(im("drawer_icon_achievements", ""), S2("drawer_achievements_title"), 'data-open="achievements"')}
      ${it(vec("drawer_icon_redeem_code") || MENU_ICON.redeem, S2("drawer_redeem_code_title"), 'data-open="redeem"')}
      ${
        ctx.game.speedLimit() > 1
          ? `<div class="dri spd"><span class="lbl">Speed</span>${[1, 5, 30]
              .filter((v) => v <= ctx.game.speedLimit())
              .map(
                (v) =>
                  `<button class="${ctx.game.speed === v ? "on" : ""}" data-act="speed" data-v="${v}">x${v}</button>`,
              )
              .join("")}</div>`
          : ""
      }
      ${ctx.game.speedLimit() >= 30 ? `<div class="dri skp"><span class="lbl">Skip</span><input id="skiph" type="number" inputmode="decimal" min="0.02" max="168" step="any" value="${ui.skipH ?? 1}" aria-label="Hours to skip"><span class="u">h</span><button data-act="skip">Go</button></div>` : ""}</div>`,
    };
  },
  messages() {
    let g = ctx.game,
      list = g.msgs.gotten
        .map(
          (n) =>
            `<button class="msgb" data-open="message" data-id="${n}">${esc(String(D.strings["lore_" + n + "_title"] ?? "").replace(/^"|"$/g, ""))}</button>`,
        )
        .join("");
    return {
      title: S2("drawer_messages_received_title"),
      body: `<div class="msglist">${list}</div>`,
    };
  },
  message() {
    let n = Number(ui.oid),
      t = String(D.strings["lore_" + n + "_title"] ?? "").replace(/^"|"$/g, ""),
      b = String(D.strings["lore_" + n + "_body"] ?? "").replace(/^"|"$/g, "");
    return {
      title: t,
      foot: '<button class="tx lft" data-open="messages">BACK</button>',
      body: `<div class="lore">${b
        .split(/<br\/>\s*<br\/>/)
        .map(
          (para) =>
            `<p>${esc(para)
              .replace(/&lt;br\/&gt;/g, "<br>")
              .replace(/&lt;i&gt;/g, "<i>")
              .replace(/&lt;\/i&gt;/g, "</i>")}</p>`,
        )
        .join("")}</div>`,
    };
  },
  faq() {
    let body = ["idle_progression", "death", "dismiss_reorder", "raids", "epic_raids"]
      .map(
        (t) =>
          `<div class="faq"><h3>${esc(
            String(
              D.strings["drawer_faq_" + t + "_title"] ??
                {
                  raids: "Raids",
                }[t] ??
                t,
            ).replace(/^"|"$/g, ""),
          )}</h3><p>${esc(String(D.strings["drawer_faq_" + t + "_body"]).replace(/^"|"$/g, "")).replace(/\n/g, "<br>")}</p></div>`,
      )
      .join("");
    return {
      title: S2("drawer_faq_title"),
      body,
    };
  },
  recall() {
    let g = ctx.game,
      rows = g.dismissed
        .map((o, i) =>
          Date.now() - (o.t ?? 0) > 864e5
            ? ""
            : `<button class="grow" data-act="recallAdv" data-i="${i}"><span class="gp">${sprite(D.advs[o.cls]?.image, o.cls)}<i>${o.level}</i></span><span class="gnm"><b>${esc(o.nick ?? o.cls)}</b><small>${esc(D.advs[o.cls]?.name ?? o.cls)}</small><small class="orange">${esc([o.traitCommon, o.traitRare].filter(Boolean).map(traitName).join(", "))}</small></span></button>`,
        )
        .join("");
    return {
      title: S2("drawer_recall_adventurers_title"),
      body: `<p>${esc(String(S2("drawer_recall_adventurers_info")).replace(/^"|"$/g, ""))}</p>${rows ? `<div class="glist">${rows}</div>` : `<p class="recempty"><i>${esc(S2("drawer_recall_adventurers_empty_list"))}</i></p>`}`,
    };
  },
  achievements() {
    let list = ctx.game.achievementList(),
      n = list.filter((x) => x.done).length;
    return {
      title: S2("drawer_achievements_title"),
      body: `<p class="dim">${n} of ${list.length} unlocked. The original keeps achievements on Google Play Games; names and descriptions here follow its unlock conditions.</p>
      <div class="achl">${list.map((x) => `<div class="ach ${x.done ? "done" : ""}"><b>${esc(x.name)}</b><small>${esc(x.desc)}</small><span>${x.done ? "Unlocked" : "Locked"}</span></div>`).join("")}</div>`,
    };
  },
  redeem() {
    return {
      title: S2("drawer_redeem_code_title"),
      foot: `<button class="tx orange rgt" data-act="redeem">${S2("drawer_redeem_code_ok")}</button>`,
      body: '<input id="giftcode" class="gift" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Code">',
    };
  },
  data() {
    return {
      title: "Data",
      body: viewData(),
    };
  },
  settings() {
    let row = (label, key, opts) =>
      `<div class="srow"><span>${esc(label)}</span><button class="sbtn" data-act="setopt" data-k="${key}">${esc(opts ? set[key] : set[key] ? "YES" : "NO")}</button></div>`;
    return {
      title: S2("drawer_settings_title"),
      body: `<div class="srow"><span>${esc(S2("drawer_settings_language"))}</span><button class="sbtn" data-act="noop">English</button></div>
      ${row(S2("drawer_settings_confirm_upgrade"), "confirmUpgrade")}${row(S2("drawer_settings_sell_amount"), "sellAmt", 1)}${row(S2("drawer_settings_craft_amount"), "craftAmt", 1)}
      ${row(S2("drawer_settings_confirm_retreat"), "confirmRetreat")}${row(S2("drawer_settings_confirm_swap_equipment"), "confirmSwap")}${row(S2("drawer_settings_auto_open_dungeon"), "openDungeon")}
      ${row("Show verbose logs:", "verbose")}${row(S2("drawer_settings_colorblind_mode"), "colorblind")}${row("Effects:", "fx")}
      <div class="srow end"><button class="sbtn wide2" data-open="backup">Backup &amp; tools</button></div>`,
    };
  },
  backup() {
    return {
      title: "Backup & tools",
      foot: '<button class="tx lft" data-open="settings">BACK</button>',
      body: viewSettings(),
    };
  },
};
