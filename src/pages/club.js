import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, lvl, LVC, loading, fail, setMeta, copy, clubTile } from "../ui.js";

export default async function club({ tag }) {
  setMeta(tag);
  $("#view").innerHTML = loading();
  let c;
  try { c = await get("/api/club/" + enc(tag)); }
  catch (e) { $("#view").innerHTML = fail(e.status === 404 ? t("cl.nf.t", { n: esc(tag) }) : t("ui.err.title"), e.status === 404 ? t("cl.nf.s") : t("ui.err.text")); return; }
  setMeta(`[${c.tag}] ${c.name}`, `${c.name} — ${t("cl.rating")} ${c.rating}, ${t("cl.members")} ${c.memberCount}`);
  const lv = Math.max(1, c.avgLevel || 1);
  const col = /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#ff4b00";
  const rows = c.members.map((m, i) => `<tr class="row" data-href="/player/${enc(m.name)}"><td class="rk num">${i + 1}</td>
    <td><a class="who" href="/player/${enc(m.name)}" data-link><img src="${head(m.name, 32)}" alt="" width="32" height="32" loading="lazy"><span>${esc(m.name)}</span></a></td>
    <td class="hide-m"><span class="tag mode">${t("cl.r." + m.role)}</span></td>
    <td>${m.calibration ? lvl("?", "#8a8a8a", 30) : lvl(m.level, m.levelColor, 30)}</td><td class="num eloc">${m.calibration ? "—" : m.elo}</td>
    <td class="num hide-m"><span class="win">${m.wins}</span> / <span class="loss">${m.losses}</span></td><td class="num">${m.winRate}%</td></tr>`).join("");
  const cmd = `/club join ${c.tag}`;
  const join = c.open
    ? `<p>${t("cl.joinOpen")} <code>${esc(cmd)}</code></p><div class="acts"><button class="btn2" id="cj">${t("cl.copyJoin")}</button></div>`
    : `<p class="muted">${t("cl.joinClosed")}</p>`;
  $("#view").innerHTML = `<div class="cover" style="--cc:${col}"><div class="bg"></div>
    <div class="in">${clubTile(c, 112)}
      <div class="nm"><h1>${esc(c.name)}</h1><div class="sub">${t("cl.owner")}: <b>${esc(c.owner)}</b> · ${t("cl.rank", { n: c.rank })}</div>${c.description ? `<p class="cdesc2">${esc(c.description)}</p>` : ""}</div>
      <div class="right">${lvl(lv, LVC[lv - 1], 64)}<div class="eloBox"><div class="e">${c.rating}</div><div class="l">${t("cl.rating")}</div></div></div></div></div>
    <div class="cards">
      <div class="sc"><small>${t("cl.members")}</small><b>${c.memberCount}</b><em>/ ${c.maxMembers}</em></div>
      <div class="sc o"><small>${t("p.winrate")}</small><b>${c.winRate}%</b></div>
      <div class="sc g"><small>${t("p.wins")}</small><b class="win">${c.wins}</b></div>
      <div class="sc r"><small>${t("p.losses")}</small><b class="loss">${c.losses}</b></div></div>
    <div class="panel"><h2>${t("cl.roster")}</h2>${rows ? `<table><thead><tr><th>#</th><th>${t("th.player")}</th><th class="hide-m"></th><th>${t("th.level")}</th><th>${t("th.elo")}</th><th class="hide-m">${t("th.wl")}</th><th>${t("th.wr")}</th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty">${t("ui.empty")}</div>`}</div>
    <div class="panel"><h2>${t("cl.joinT")}</h2><div class="pad">${join}</div></div>
    <p><a class="more2" href="/clubs" data-link>← ${t("cl.all")}</a></p>`;
  if (c.open) $("#cj").onclick = () => copy(cmd);
  $("#view").querySelectorAll("tr.row").forEach(r => r.onclick = (e) => { if (!e.target.closest("a")) document.querySelector(`a[href="${r.dataset.href}"]`)?.click(); });
}
