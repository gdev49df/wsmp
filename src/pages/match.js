import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, loading, fail, setMeta, fmtTime, fmtDur, copy } from "../ui.js";

export default async function match({ id }) {
  setMeta(t("m.title", { id }));
  $("#view").innerHTML = loading();
  let m;
  try { m = await get("/api/match/" + enc(id)); }
  catch (e) { $("#view").innerHTML = fail(e.status === 404 ? t("m.nf") : t("ui.err.title"), e.status === 404 ? "" : t("ui.err.text")); return; }
  const team = (n) => {
    const names = m["team" + n], win = m.winner === n, delta = m["delta" + n];
    return `<div class="panel tm ${win ? "winner" : ""}"><h2>${t("m.team", { n })} ${win ? `<span class="tag win">${t("m.winner")}</span>` : m.winner === 0 ? `<span class="tag draw">${t("r.draw")}</span>` : ""}</h2>
      <div class="pad">${names.map(x => `<a class="who tp" href="/player/${enc(x)}" data-link><img src="${head(x, 32)}" alt="" width="32" height="32" loading="lazy"><span>${esc(x)}</span></a>`).join("")}
      <div class="dl ${delta >= 0 ? "win" : "loss"}">${delta >= 0 ? "+" : ""}${delta} Elo</div></div></div>`;
  };
  $("#view").innerHTML = `<div class="title"><h1>${t("m.title", { id: m.id })}</h1><p>${fmtTime(m.time)}</p><button class="btn2" id="sh" style="margin-inline-start:auto">${t("m.share")}</button></div>
    <div class="two">${team(1)}${team(2)}</div>
    <div class="cards"><div class="sc"><small>${t("m.mode")}</small><b>${esc(m.mode)}</b></div><div class="sc"><small>${t("m.kit")}</small><b>${esc(m.kit)}</b></div>
    <div class="sc"><small>${t("m.duration")}</small><b>${fmtDur(m.duration)}</b></div>${m.forfeit ? `<div class="sc r"><small>${t("m.forfeit")}</small><b>!</b></div>` : ""}</div>`;
  $("#sh").onclick = () => copy(location.href);
}
