import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, loading, failDefault, setMeta } from "../ui.js";

const player = (name, g) => name
  ? `<a class="tp${g.winner ? (g.winner === name ? " won" : " out") : ""}" href="/player/${enc(name)}" data-link><img src="${head(name, 40)}" alt="" width="20" height="20"><span>${esc(name)}</span></a>`
  : `<span class="tp empty-slot"><span>${g.bye ? "—" : "?"}</span></span>`;

function roundName(i, total) {
  const left = total - i;
  return left === 1 ? t("trn.final") : left === 2 ? t("trn.semi") : t("trn.round", { n: i + 1 });
}

export default async function tournament() {
  setMeta(t("trn.title"));
  $("#view").innerHTML = loading();
  let d;
  try { d = await get("/api/tournament", { fresh: true }); } catch { $("#view").innerHTML = failDefault(); return; }
  const title = `<div class="title"><h1>${t("trn.title")}</h1><p>${t("trn.sub")}</p></div>`;
  if (!d.state || d.state === "none" || d.state === "cancelled") {
    $("#view").innerHTML = title + `<div class="panel"><div class="empty">${t("trn.none")}</div></div>`;
    return;
  }
  const info = `<div class="hint">${t("trn." + d.state)} · ${t("trn.players")}: <b>${d.players.length}</b>${d.kit ? ` · ${esc(d.kit)}` : ""}${d.champion ? ` · 🏆 <b>${esc(d.champion)}</b>` : ""}</div>`;
  if (d.state === "registration") {
    $("#view").innerHTML = title + info + `<div class="panel"><h2>${t("trn.players")}</h2><div class="pad tlist">${d.players.map(n => player(n, {})).join("") || "—"}</div></div>`;
    return;
  }
  $("#view").innerHTML = title + info + `<div class="bracket">${d.rounds.map((round, i) => `<div class="bround"><h3>${roundName(i, d.rounds.length)}</h3><div class="bgames">${round.map(g => `<div class="bgame${g.live ? " live" : ""}">${player(g.a, g)}${player(g.b, g)}${g.live ? `<em>${t("trn.live")}</em>` : ""}</div>`).join("")}</div></div>`).join("")}</div>`;
}
