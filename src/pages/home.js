import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, fmt, head, mark, lvl, countUp, copy, loading, setMeta, fmtTime, PODIUM } from "../ui.js";

export function podium(list) {
  return `<div class="podium">${list.slice(0, 3).map((p, i) => `<a class="pod" style="--c:${PODIUM[i]}" href="/player/${enc(p.name)}" data-link>
    ${i === 0 ? `<span class="crown" aria-hidden="true">👑</span>` : ""}<span class="place">#${p.rank}</span><span class="lvlw">${lvl(p.level, p.levelColor, 30)}</span>
    <img class="av" src="${head(p.name, 96)}" alt="" width="84" height="84" loading="lazy">
    <div class="pn">${mark(p)} ${esc(p.name)}</div><div class="pe" data-n="${p.elo}">${p.elo}</div>
    <div class="ps"><span class="win">${p.wins}</span> / <span class="loss">${p.losses}</span> · ${p.winRate}%</div></a>`).join("")}</div>`;
}

export function matchRow(m) {
  const a = m.team1.map(esc).join(", "), b = m.team2.map(esc).join(", ");
  const w1 = m.winner === 1, w2 = m.winner === 2;
  return `<a class="mrow" href="/match/${m.id}" data-link>
    <span class="tag mode">${esc(m.mode)}</span>
    <span class="mt ${w1 ? "w" : ""}">${a}</span><span class="muted vs">vs</span><span class="mt ${w2 ? "w" : ""}">${b}</span>
    <span class="muted mtime">${fmtTime(m.time)}</span></a>`;
}

export default async function home() {
  setMeta("");
  $("#view").innerHTML = loading();
  const [o, ms, tp] = await Promise.allSettled([get("/api/overview"), get("/api/matches"), get("/api/top?limit=3")]);
  const ov = o.value, season = ov?.season;
  const hero = `<section class="hero"><span class="chip">${season ? t("home.chip", { n: season.current, d: season.daysLeft }) : "W-SMP"}</span>
    <h1>World Skill <em>Matchmaking</em><br>Platform</h1><p>${t("home.text")}</p>
    <div class="acts"><button class="ip" id="ipbtn">⧉ ${esc(ov?.server?.ip || "w-smp.in")}</button><a class="ghost" href="/season" data-link>${t("home.rewards")}</a></div></section>`;
  const live = ov ? `<div id="live">${[["stat.online", ov.online, 1], ["stat.queue", ov.inQueue], ["stat.live", ov.activeMatches], ["stat.players", ov.players]]
    .map(([k, v, dot]) => `<div class="lv"><b>${dot ? `<i class="dot"></i>` : ""}<span data-n="${v}">${v}</span></b><span>${t(k)}</span></div>`).join("")}</div>` : "";
  const top = tp.value?.players?.length >= 3 ? `<div class="title"><h2>${t("home.top3")}</h2><a class="more" href="/rating" data-link>${t("home.all")} →</a></div>${podium(tp.value.players)}` : "";
  const steps = `<div class="title"><h2>${t("home.how")}</h2><a class="more" href="/how-to-play" data-link>${t("nav.how")} →</a></div>
    <div class="steps">${[1, 2, 3].map(i => `<div class="step"><b>${i}</b><h3>${t(`home.s${i}.t`)}</h3><p class="muted">${fmt(t(`home.s${i}.d`))}</p></div>`).join("")}</div>`;
  const recent = ms.value?.length ? `<div class="title"><h2>${t("home.recent")}</h2></div><div class="panel">${ms.value.slice(0, 8).map(matchRow).join("")}</div>` : "";
  $("#view").innerHTML = hero + live + top + steps + recent;
  $("#ipbtn").onclick = () => copy(ov?.server?.ip || "w-smp.in");
  countUp($("#view"));
}
