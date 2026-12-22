import { get } from "../api.js";
import { t } from "../i18n.js";
import { go } from "../router.js";
import { $, esc, enc, head, lvl, loading, fail, setMeta, fmtDate, resultTag } from "../ui.js";

const form = (a, b) => `<form class="cmpf" id="cmpf">
  <input id="ca" value="${esc(a)}" placeholder="${t("cmp.a")}" aria-label="${t("cmp.a")}" maxlength="16" autocomplete="off">
  <input id="cb" value="${esc(b)}" placeholder="${t("cmp.b")}" aria-label="${t("cmp.b")}" maxlength="16" autocomplete="off">
  <button class="btn2" type="submit">${t("cmp.go")}</button></form><p class="muted" id="cmpe" role="status"></p>`;

function bind() {
  $("#cmpf").onsubmit = (e) => {
    e.preventDefault();
    const a = $("#ca").value.trim(), b = $("#cb").value.trim();
    if (!a || !b || a.toLowerCase() === b.toLowerCase()) { $("#cmpe").textContent = t("cmp.same"); return; }
    go(`/compare/${enc(a)}/${enc(b)}`);
  };
}

// две линии Elo на одной временной шкале
function chart(a, b) {
  const all = [...(a.history || []), ...(b.history || [])];
  if (all.length < 2) return `<div class="empty">${t("p.chart.empty")}</div>`;
  const W = 800, H = 220, px = 36, py = 18;
  let lo = Math.min(...all.map((h) => h.elo)), hi = Math.max(...all.map((h) => h.elo));
  if (hi - lo < 20) { hi += 10; lo -= 10; }
  const t0 = Math.min(...all.map((h) => h.t)), t1 = Math.max(...all.map((h) => h.t));
  const x = (v) => px + (W - 2 * px) * (t1 === t0 ? 0.5 : (v - t0) / (t1 - t0));
  const y = (v) => H - py - (H - 2 * py) * (v - lo) / (hi - lo);
  const line = (p, cls) => `<polyline class="${cls}" points="${(p.history || []).map((h) => `${x(h.t).toFixed(1)},${y(h.elo).toFixed(1)}`).join(" ")}" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` +
    (p.history || []).map((h) => `<circle class="${cls}d" cx="${x(h.t).toFixed(1)}" cy="${y(h.elo).toFixed(1)}" r="3.5"><title>${esc(p.name)}: ${h.elo} · ${fmtDate(h.t)}</title></circle>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("p.chart")}">
    <line x1="${px}" x2="${W - px}" y1="${y(hi)}" y2="${y(hi)}" class="cl"/><line x1="${px}" x2="${W - px}" y1="${y(lo)}" y2="${y(lo)}" class="cl"/>
    <text x="4" y="${y(hi) + 4}" class="ct">${hi}</text><text x="4" y="${y(lo) + 4}" class="ct">${lo}</text>
    ${line(a, "cmpa")}${line(b, "cmpb")}</svg>
    <div class="cmpleg"><span><i class="a"></i>${esc(a.name)}</span><span><i class="b"></i>${esc(b.name)}</span></div>`;
}

export default async function compare({ a = "", b = "" } = {}) {
  setMeta(t("cmp.title"));
  const top = `<div class="title"><h1>${t("cmp.title")}</h1><p>${t("cmp.sub")}</p></div>`;
  const q = new URLSearchParams(location.search).get("a") || "";
  if (!a || !b) { $("#view").innerHTML = top + form(a || q, b); bind(); return; }
  $("#view").innerHTML = top + loading();
  const res = await Promise.allSettled([get("/api/player/" + enc(a)), get("/api/player/" + enc(b))]);
  if (location.pathname !== `/compare/${enc(a)}/${enc(b)}`) return;
  const bad = res.findIndex((r) => r.status === "rejected");
  if (bad >= 0) {
    const miss = res[bad].reason?.status === 404;
    $("#view").innerHTML = top + form(a, b) + (miss ? fail(t("cmp.nf", { n: esc(bad ? b : a) }), "") : fail(t("ui.err.title"), t("ui.err.text")));
    bind(); return;
  }
  const [p, o] = res.map((r) => r.value);
  setMeta(`${p.name} vs ${o.name}`);
  const who = (x) => `<a class="cmpp" href="/player/${enc(x.name)}" data-link><img src="${head(x.name, 96)}" alt="" width="72" height="72"><b>${esc(x.name)}</b>${x.calibration ? lvl("?", "#8a8a8a", 44) : lvl(x.level, x.levelColor, 44)}</a>`;
  const kd = (x) => (x.deaths ? x.kills / x.deaths : x.kills);
  // [подпись, значение 1, значение 2, меньше = лучше, как показать]
  const hid = p.calibration || o.calibration;
  const rows = [...(hid ? [] : [["Elo", p.elo, o.elo], [t("p.place"), p.rank, o.rank, true, (v) => "#" + v]]), [t("p.games"), p.games, o.games],
    [t("p.winrate"), p.winRate, o.winRate, false, (v) => v + "%"], [t("p.wins"), p.wins, o.wins], [t("p.losses"), p.losses, o.losses, true],
    [t("p.streak"), p.streak, o.streak], [t("p.kd"), kd(p), kd(o), false, (v) => v.toFixed(2)]];
  const table = rows.map(([label, v1, v2, low, f]) => {
    const show = f || ((v) => v), best = v1 === v2 ? 0 : (v1 > v2) !== !!low ? 1 : 2;
    return `<tr><td class="num ${best === 1 ? "cmpw" : ""}">${show(v1)}</td><th>${label}</th><td class="num ${best === 2 ? "cmpw" : ""}">${show(v2)}</td></tr>`;
  }).join("");
  const opp = (o.mcName || o.name).toLowerCase();
  const h2h = (p.recent || []).filter((r) => r.mode === "1v1" && r.opponents.some((n) => n.toLowerCase() === opp));
  const count = (k) => h2h.filter((r) => r.result === k).length;
  const meet = h2h.length
    ? `<div class="cmpscore num"><b>${count("win")}</b><span>:</span><b>${count("loss")}</b></div><table><tbody>${h2h.map((r) => `<tr><td>${resultTag(r.result)}</td><td class="muted">${esc(r.kit)}</td><td class="muted">${fmtDate(r.time)}</td><td><a href="/match/${r.id}" data-link class="muted">#${r.id}</a></td></tr>`).join("")}</tbody></table>`
    : `<div class="empty">${t("cmp.h2hNone")}</div>`;
  $("#view").innerHTML = `${top}${form(a, b)}
    <div class="panel"><div class="pad"><div class="cmphead">${who(p)}<span class="muted">vs</span>${who(o)}</div><table class="cmpt"><tbody>${table}</tbody></table></div></div>
    ${hid ? "" : `<div class="panel"><h2>${t("p.chart")}</h2><div class="pad">${chart(p, o)}</div></div>`}
    <div class="panel"><h2>${t("cmp.h2h")}</h2>${meet}<div class="pad muted">${t("cmp.h2hNote")}</div></div>`;
  bind();
}
