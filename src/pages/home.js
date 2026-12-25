import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, fmt, body, mark, lvl, countUp, copy, setMeta, fmtTime, PODIUM, LEVELS, LVC } from "../ui.js";

export function podium(list) {
  return `<div class="podium">${list.slice(0, 3).map((p, i) => `<a class="pod" style="--c:${PODIUM[i]}" href="/player/${enc(p.name)}" data-link>
    <img class="pb" src="${body(p.name, 160)}" alt="" width="80" height="160" loading="lazy">
    <div class="ped"><span class="place">${p.rank}</span><div class="pn">${mark(p)} <span>${esc(p.name)}</span></div>
    <div class="pe"><span data-n="${p.elo}">${p.elo}</span>${lvl(p.level, p.levelColor, 34)}</div>
    <div class="ps"><span class="win">${p.wins}</span> / <span class="loss">${p.losses}</span> · ${p.winRate}%</div></div></a>`).join("")}</div>`;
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
  copy: `<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
};
const svg = (k, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

function ladder() {
  const cols = LEVELS.map((e, i) => `<div class="lc" style="--h:${28 + i * 8}%;--c:${LVC[i]};--k:${i}">${lvl(i + 1, LVC[i], 34)}<i><small>${e}${i === 9 ? "+" : ""}</small></i></div>`).join("");
  return `<figure class="ladder"><div class="lcols">${cols}</div><figcaption>${t("lp.ladder")}</figcaption></figure>`;
}

export default async function home() {
  setMeta("");
  $("#view").innerHTML = `<div class="hero ph" aria-hidden="true"></div>`;
  const [o, ms, tp] = await Promise.allSettled([get("/api/overview"), get("/api/matches"), get("/api/top?limit=3")]);
  const ov = o.value, season = ov?.season, ip = ov?.server?.ip || "w-smp.in";
  const live = ov ? `<div class="band" id="live">${[["stat.online", ov.online, 1], ["stat.queue", ov.inQueue], ["stat.live", ov.activeMatches], ["stat.players", ov.players]]
    .map(([k, v, dot]) => `<div class="lv"><b>${dot ? `<i class="dot"></i>` : ""}<span data-n="${v}">${v}</span></b><span class="lb">${t(k)}</span></div>`).join("")}</div>` : "";
  const hero = `<section class="hero"><picture class="hbg"><source media="(max-width:1000px)" srcset="/img/scene/hero-m.webp?v=1"><img src="/img/scene/hero.webp?v=1" alt="" width="2400" height="1200" fetchpriority="high"></picture>
    <div class="hl">${season ? `<span class="chip"><i class="dot"></i>${t("home.chip", { n: season.current, d: season.daysLeft })}</span>` : ""}
      <h1>${t("lp.title")}</h1><p class="lead">${t("lp.sub")}</p>
      <div class="acts"><button class="ip" id="ipbtn" type="button"><span class="ipt">${esc(ip)}</span>${svg("copy", 18)}</button><a class="ghost" href="/rating" data-link>${t("nav.rating")}</a></div><p class="ver">Minecraft Java 1.21.11</p></div>${live}</section>`;
  const about = `<section class="about"><div class="ah"><h2>${t("lp.about")}</h2><p class="muted">${t("lp.aboutSub")}</p></div>
    <div class="al">${[["swords", 1], ["stairs", 2], ["cup", 3]].map(([im, i]) => `<article class="ai"><img src="/img/scene/a-${im}.webp?v=1" alt="" width="960" height="720" loading="lazy"><div><h3>${t(`lp.a${i}t`)}</h3><p>${t(`lp.a${i}d`)}</p></div></article>`).join("")}</div></section>`;
  const top = tp.value?.players?.length >= 3 ? `<section class="hall"><div class="title"><h2>${t("home.top3")}</h2><a class="more" href="/rating" data-link>${t("home.all")}</a></div>${podium(tp.value.players)}</section>` : "";
  const doors = `<section class="doors">${[["cosmetics", "/cosmetics", "cs.title", "cs.pageD"], ["clubs", "/clubs", "cl.title", "cl.sub"]].map(([im, to, a, b]) => `<a class="door" href="${to}" data-link><img src="/img/scene/${im}.webp?v=1" alt="" width="2200" height="720" loading="lazy"><div><h2>${t(a)}</h2><p>${t(b)}</p></div></a>`).join("")}</section>`;
  const steps = `<div class="title"><h2>${t("home.how")}</h2><a class="more" href="/how-to-play" data-link>${t("nav.how")}</a></div>
    <div class="steps">${[1, 2, 3].map(i => `<div class="step"><b>${i}</b><div><h3>${t(`home.s${i}.t`)}</h3><p class="muted">${fmt(t(`home.s${i}.d`))}</p></div></div>`).join("")}</div>`;
  const recent = ms.value?.length ? `<div class="title"><h2>${t("home.recent")}</h2></div><div class="panel">${ms.value.slice(0, 8).map(matchRow).join("")}</div>` : "";
  const cta = `<section class="cta"><img src="/img/scene/island.webp?v=1" alt="" width="2200" height="900" loading="lazy"><div><h2>${t("lp.ctaT")}</h2><p>${t("lp.ctaD")}</p><button class="ip" id="ipbtn2" type="button"><span class="ipt">${esc(ip)}</span>${svg("copy", 18)}</button></div></section>`;
  $("#view").innerHTML = hero + about + ladder() + top + doors + steps + recent + cta;
  $("#ipbtn").onclick = () => copy(ip);
  $("#ipbtn2").onclick = () => copy(ip);
  countUp($("#view"));
}
