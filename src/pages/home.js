import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, fmt, head, mark, lvl, countUp, copy, loading, setMeta, fmtTime, PODIUM, LEVELS, LVC } from "../ui.js";

export function podium(list) {
  return `<div class="podium">${list.slice(0, 3).map((p, i) => `<a class="pod" style="--c:${PODIUM[i]}" href="/player/${enc(p.name)}" data-link>
    <span class="place">#${p.rank}</span><span class="lvlw">${lvl(p.level, p.levelColor, 30)}</span>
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

const IC = {
  swords: `<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>`,
  up: `<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>`,
  cup: `<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>`,
  copy: `<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
};
const svg = (k, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

function ladder() {
  const cols = LEVELS.map((e, i) => `<div class="lc" style="--h:${28 + i * 8}%;--c:${LVC[i]};--k:${i}">${lvl(i + 1, LVC[i], 34)}<i><small>${e}${i === 9 ? "+" : ""}</small></i></div>`).join("");
  return `<figure class="ladder"><div class="lcols">${cols}</div><figcaption>${t("lp.ladder")}</figcaption></figure>`;
}

export default async function home() {
  setMeta("");
  $("#view").innerHTML = loading();
  const [o, ms, tp] = await Promise.allSettled([get("/api/overview"), get("/api/matches"), get("/api/top?limit=3")]);
  const ov = o.value, season = ov?.season, ip = ov?.server?.ip || "w-smp.in";
  const hero = `<section class="hero"><div class="hl">
      ${season ? `<span class="chip"><i class="dot"></i>${t("home.chip", { n: season.current, d: season.daysLeft })}</span>` : ""}
      <h1>${t("lp.title")}</h1><p class="lead">${t("lp.sub")}</p>
      <div class="acts"><button class="ip" id="ipbtn" type="button"><span class="ipt">${esc(ip)}</span>${svg("copy", 18)}</button><a class="ghost" href="/rating" data-link>${t("nav.rating")}</a></div><p class="ver">Minecraft Java 1.21.11</p></div>
    ${ladder()}</section>`;
  const live = ov ? `<section class="band" id="live">${[["stat.online", ov.online, 1], ["stat.queue", ov.inQueue], ["stat.live", ov.activeMatches], ["stat.players", ov.players]]
    .map(([k, v, dot]) => `<div class="lv"><b>${dot ? `<i class="dot"></i>` : ""}<span data-n="${v}">${v}</span></b><span class="lb">${t(k)}</span></div>`).join("")}</section>` : "";
  const about = `<section class="about"><div class="ah"><h2>${t("lp.about")}</h2><p class="muted">${t("lp.aboutSub")}</p></div>
    <div class="al">${[["swords", 1], ["up", 2], ["cup", 3]].map(([ic, i]) => `<div class="ai"><span class="aic">${svg(ic, 22)}</span><div><h3>${t(`lp.a${i}t`)}</h3><p class="muted">${t(`lp.a${i}d`)}</p></div></div>`).join("")}</div></section>`;
  const top = tp.value?.players?.length >= 3 ? `<div class="title"><h2>${t("home.top3")}</h2><a class="more" href="/rating" data-link>${t("home.all")}</a></div>${podium(tp.value.players)}` : "";
  const steps = `<div class="title"><h2>${t("home.how")}</h2><a class="more" href="/how-to-play" data-link>${t("nav.how")}</a></div>
    <div class="steps">${[1, 2, 3].map(i => `<div class="step"><b>${i}</b><h3>${t(`home.s${i}.t`)}</h3><p class="muted">${fmt(t(`home.s${i}.d`))}</p></div>`).join("")}</div>`;
  const recent = ms.value?.length ? `<div class="title"><h2>${t("home.recent")}</h2></div><div class="panel">${ms.value.slice(0, 8).map(matchRow).join("")}</div>` : "";
  const cta = `<section class="cta cut"><div><h2>${t("lp.ctaT")}</h2><p>${t("lp.ctaD")}</p></div><button class="ip dark" id="ipbtn2" type="button"><span class="ipt">${esc(ip)}</span>${svg("copy", 18)}</button></section>`;
  $("#view").innerHTML = hero + live + about + top + steps + recent + cta;
  $("#ipbtn").onclick = () => copy(ip);
  $("#ipbtn2").onclick = () => copy(ip);
  countUp($("#view"));
}
