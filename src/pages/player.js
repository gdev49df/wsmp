import { get, me, post, setToken, forgetMe, apiBase } from "../api.js";
import { refreshAccount } from "./login.js";
import { go } from "../router.js";
import { bannerTools } from "../banner.js";
import { friendsPanel, friendButton } from "../friends.js";
import { t, locale } from "../i18n.js";
import { card, live, CATS, byRarity } from "../cosmetics.js";
import { $, esc, enc, head, mark, lvl, LEVELS, donut, eloChart, loading, fail, setMeta, fmtDate, ago, copy, resultTag } from "../ui.js";

/** Надетая косметика. */
function cosmetics(p) {
  const list = (p.cosmetics || []).filter(c => CATS.includes(c.cat));
  return list.length ? `<div class="panel"><h2>${t("cs.wornT")}</h2><div class="pad czs">${list.map(c => card(c, { nick: p.mcName || p.name })).join("")}</div></div>` : "";
}

/** Вся коллекция игрока. Вещи берутся из общего списка сервера, у игрока хранятся только их номера. */
async function collection(p) {
  const box = $("#coll");
  if (!box || !p.collection?.length) return;
  let all;
  try { all = await get("/api/cosmetics"); } catch { return; }
  if (!Array.isArray(all) || !box.isConnected) return;
  const mine = new Set(p.collection), worn = new Set((p.cosmetics || []).map(c => c.cat + "." + c.id));
  const own = all.filter(c => CATS.includes(c.cat) && mine.has(c.cat + "." + c.id)).sort(byRarity);
  if (!own.length) return;
  const draw = (n) => {
    box.innerHTML = `<div class="panel"><h2>${t("cs.coll")} <span class="muted num">${t("cs.got", { n: own.length, m: all.length })}</span></h2><div class="pad"><div class="bar"><i style="width:${own.length / all.length * 100}%"></i></div>
      <div class="czs sm">${own.slice(0, n).map(c => card(c, { nick: p.mcName || p.name, worn: worn.has(c.cat + "." + c.id) })).join("")}</div>
      ${own.length > n ? `<button class="btn2" id="cmore" type="button">${t("cs.more", { n: own.length - n })}</button>` : ""}</div></div>`;
    live(box);
    const more = $("#cmore"); if (more) more.onclick = () => draw(own.length);
  };
  draw(8);
}

export default async function player({ name }) {
  setMeta(name);
  $("#view").innerHTML = loading();
  let p;
  try { p = await get("/api/player/" + enc(name)); }
  catch (e) {
    $("#view").innerHTML = e.status === 404 ? fail(t("p.nf.t", { n: esc(name) }), t("p.nf.s")) : fail(t("ui.err.title"), t("ui.err.text"));
    return;
  }
  const cal = p.calibration;
  const calText = cal ? t("p.calib", { n: cal }) : "";
  setMeta(p.name, cal ? `${p.name} — ${calText}` : `${p.name} — Elo ${p.elo}, ${t("p.level", { n: p.level })}, #${p.rank}`);
  const lo = LEVELS[p.level - 1], hi = LEVELS[p.level];
  const prog = hi ? Math.max(0, Math.min(100, (p.elo - lo) / (hi - lo) * 100)) : 100;
  const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : p.kills;
  const badges = p.badges.filter(b => b.icon).map(b => `<span class="badge" style="color:${esc(b.color)}">${esc(b.icon)} ${esc(b.title)} ${b.tournament ? "" : `<span class="muted">${t("s.title", { n: b.season })}</span>`}</span>`).join("") || `<span class="muted">${t("p.nobadges")}</span>`;
  const form = p.recent.slice(0, 5).map(r => `<span class="${r.result === "win" ? "w" : r.result === "loss" ? "l" : "d"}" title="${t("r." + r.result)}">${r.result === "win" ? "W" : r.result === "loss" ? "L" : "D"}</span>`).join("");
  const recent = p.recent.map(r => `<tr class="row" data-href="/match/${r.id}"><td>${resultTag(r.result)}</td>
    <td>${r.opponents.map(esc).join(", ")}</td><td class="num ${r.delta >= 0 ? "win" : "loss"}"><b>${r.delta >= 0 ? "+" : ""}${r.delta}</b></td>
    <td class="muted hide-m">${esc(r.mode)} · ${esc(r.kit)}</td><td class="muted hide-m">${fmtDate(r.time)}</td><td><a href="/match/${r.id}" data-link class="muted">#${r.id}</a></td></tr>`).join("");
  const teams = Object.entries(p.teams || {}).map(([m, tt]) => `<div class="sc"><small>${t("p.team", { m })}</small><b>${tt.elo}</b><em>${tt.wins} / ${tt.losses}</em></div>`).join("");
  const cardUrl = `${apiBase}/card/${enc(p.name)}.svg`, pageUrl = location.origin + "/player/" + enc(p.name);
  $("#view").innerHTML = `<div class="cover"><div class="bg" id="bnbg"><img class="bnimg" id="bnimg" alt="" src="${apiBase}/banner/${enc(p.name.toLowerCase())}.jpg" onload="this.parentNode.classList.add('has-bn')" onerror="this.remove()"></div>
    <div class="in"><img class="big" style="--lc:${esc(p.levelColor)}" src="${head(p.name, 128)}" alt="" width="112" height="112">
      <div class="nm"><h1>${mark(p)} ${esc(p.name)}</h1><div class="sub">${cal ? calText : `${t("p.place")}: <b>#${p.rank}</b>`}</div>${p.updated ? `<div class="upd${Date.now() - p.updated > 30 * 60000 ? " old" : ""}" title="${esc(new Date(p.updated).toLocaleString(locale()))}">${t("p.upd", { t: ago(p.updated) })}</div>` : ""}</div>
      <div class="right">${cal ? lvl("?", "#8a8a8a", 64) : lvl(p.level, p.levelColor, 64)}<div class="eloBox"><div class="e">${cal ? "—" : p.elo}</div><div class="l">Elo</div></div></div></div>
    ${cal ? "" : `<div class="prog"><div class="row2"><span>${t("p.level", { n: p.level })}</span><span>${hi ? t("p.toNext", { n: hi - p.elo, l: p.level + 1 }) : t("p.max")}</span></div><div class="track"><i style="width:${prog}%"></i></div></div>`}</div>
    <div class="cards">
      <div class="sc"><small>${t("p.games")}</small><b>${p.games}</b></div><div class="sc o"><small>${t("p.winrate")}</small><b>${p.winRate}%</b></div>
      <div class="sc g"><small>${t("p.wins")}</small><b class="win">${p.wins}</b></div><div class="sc r"><small>${t("p.losses")}</small><b class="loss">${p.losses}</b></div>
      <div class="sc"><small>${t("p.streak")}</small><b>${p.streak}</b><em>${t("p.best", { n: p.bestStreak })}</em></div>
      <div class="sc"><small>${t("p.kd")}</small><b>${kd}</b><em>${p.kills} / ${p.deaths}</em></div>${teams}</div>
    ${cosmetics(p)}<div id="coll"></div>
    ${cal ? "" : `<div class="panel"><h2>${t("p.chart")}</h2><div class="pad">${eloChart(p.history)}</div></div>`}
    <div class="two"><div class="panel"><h2>${t("p.wl")}</h2><div class="donutw"><div class="dn">${donut(p.wins, p.losses, p.draws)}<b>${p.winRate}%</b></div>
      <div class="lg"><div><i style="background:#3ddc84"></i>${t("p.wins")}: ${p.wins}</div><div><i style="background:#ff5d5d"></i>${t("p.losses")}: ${p.losses}</div><div><i style="background:#777"></i>${t("p.draws")}: ${p.draws}</div></div></div></div>
      <div class="panel"><h2>${t("p.form")}</h2>${form ? `<div class="form">${form}</div>` : `<div class="empty">${t("p.nomatches")}</div>`}<h2 class="sub2">${t("p.badges")}</h2><div class="pad">${badges}</div></div></div>
    <div class="panel"><h2>${t("p.history")}</h2>${recent ? `<table><tbody>${recent}</tbody></table>` : `<div class="empty">${t("p.nomatches")}</div>`}</div>
    <div class="panel"><h2>${t("p.card")}</h2><div class="pad cardbox"><img src="${cardUrl}" alt="${esc(p.name)}" width="300" height="110" loading="lazy"><div><p class="muted">${t("p.cardText")}</p>
      <div class="acts"><button class="btn2" id="cl">${t("p.copyLink")}</button><button class="btn2" id="cm">${t("p.copyMd")}</button><a class="btn2" href="/compare?a=${enc(p.name)}" data-link style="text-decoration:none">${t("cmp.btn")}</a></div></div></div></div>`;
  live($("#view"));
  collection(p);
  try {
    const u = await me();
    if (u && u.linked && u.nick && u.nick.toLowerCase() === p.name.toLowerCase()) {
      bannerTools(u);
      $("#view").insertAdjacentHTML("afterbegin", `<div class="acctbar"><span class="muted">${t("pf.login")}: <b>${esc(u.login)}</b> · ${t("pf.mc")}: <b>${esc(u.nick)}</b></span><div class="acts"><a class="btn2" href="/shop" data-link style="text-decoration:none">${t("nav.shop")}</a><button class="btn2" id="lo">${t("lg.out")}</button></div></div>`);
      $("#lo").onclick = async () => { try { await post("/logout", {}, true); } catch {} setToken(""); forgetMe(); await refreshAccount(); go("/login"); };      friendsPanel(u);
    } else if (u && u.linked && u.nick) {
      friendButton(u, p);
    }
  } catch {}
  $("#cl").onclick = () => copy(pageUrl);
  $("#cm").onclick = () => copy(`[![${p.name}](${cardUrl})](${pageUrl})`);
  $("#view").querySelectorAll("tr.row").forEach(r => r.onclick = (e) => { if (!e.target.closest("a")) document.querySelector(`a[href="${r.dataset.href}"]`)?.click(); });
}
