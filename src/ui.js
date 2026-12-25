import { t, locale } from "./i18n.js";

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const enc = encodeURIComponent;
export const head = (n, px = 64) => `https://minotar.net/helm/${enc(n)}/${px}.png`;
export const body = (n, px = 160) => `https://minotar.net/armor/body/${enc(n)}/${px}.png`;
export const mark = (p) => p.icon ? `<span style="color:${esc(p.titleColor || p.color || "#fff")}">${esc(p.icon)}</span>` : "";
export const LEVELS = [0, 300, 500, 700, 900, 1100, 1300, 1500, 1700, 2000];
export const PODIUM = ["#ff4b00", "#bdbdbd", "#9a6a3c"];
export const LVC = ["#bfbfbf", "#8fe02b", "#8fe02b", "#d6d12a", "#ffc21a", "#ffa31a", "#ff8a1a", "#ff6a1a", "#ff4b00", "#ff2a1f"];

/** «5 минут назад» на языке сайта. */
export function ago(ts) {
  const min = Math.max(0, Math.round((Date.now() - ts) / 60000)), f = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  return min < 1 ? f.format(0, "second") : min < 60 ? f.format(-min, "minute") : min < 1440 ? f.format(-Math.round(min / 60), "hour") : f.format(-Math.round(min / 1440), "day");
}
export const fmtDate = (ts) => new Date(ts).toLocaleDateString(locale(), { day: "2-digit", month: "short", year: "numeric" });
export const fmtTime = (ts) => new Date(ts).toLocaleString(locale(), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const fmtDur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function lvl(n, color, size = 34) {
  const r = 15, c = 2 * Math.PI * r, f = (n / 10 || 0) * c;
  return `<span class="lvi" style="--s:${size}px"><svg viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="${r}" fill="none" style="stroke:var(--track)" stroke-width="3"/>
    <circle cx="18" cy="18" r="${r}" fill="none" stroke="${esc(color)}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${f} ${c}"/>
  </svg><b style="color:${esc(color)}">${n}</b></span>`;
}

export function countUp(root = document) {
  root.querySelectorAll("[data-n]").forEach(el => {
    const to = +el.dataset.n, t0 = performance.now(), d = 700;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to; return; }
    const step = (now) => { const k = Math.min(1, (now - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

export function toast(text) {
  const e = document.createElement("div");
  e.className = "toast"; e.setAttribute("role", "status"); e.textContent = text;
  document.body.appendChild(e); setTimeout(() => { e.style.transition = "opacity .3s"; e.style.opacity = "0"; setTimeout(() => e.remove(), 300); }, 4000);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(t("ui.copied")); } catch { toast(text); }
}

// пустая шапка со сценой держит место, пока грузятся данные: страница не прыгает
export const loading = () => `<div class="title ph" aria-hidden="true"></div><div class="panel"><div class="skel" role="status">${t("ui.loading")}</div></div>`;
export const fail = (title, text) => `<div class="panel"><div class="err"><b>${title}</b><span class="muted">${text}</span></div></div>`;
export const failDefault = () => fail(t("ui.err.title"), t("ui.err.text"));

export function donut(w, l, d) {
  const r = 50, c = 2 * Math.PI * r, tot = Math.max(1, w + l + d);
  const seg = (v, col, off) => `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-dasharray="${v / tot * c} ${c}" stroke-dashoffset="${-off / tot * c}"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="none" style="stroke:var(--track)" stroke-width="12"/>${seg(w, "#3ddc84", 0)}${seg(l, "#ff5d5d", w)}${seg(d, "#777", w + l)}</svg>`;
}

// график Elo: линия, заливка и точки с подсказками
export function eloChart(hist) {
  if (!hist || hist.length < 2) return `<div class="empty">${t("p.chart.empty")}</div>`;
  const W = 800, H = 200, px = 36, py = 18;
  const vals = hist.map(h => h.elo);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 20) { hi += 10; lo -= 10; }
  const x = (i) => px + (W - 2 * px) * i / (hist.length - 1);
  const y = (v) => H - py - (H - 2 * py) * (v - lo) / (hi - lo);
  const pts = hist.map((h, i) => `${x(i).toFixed(1)},${y(h.elo).toFixed(1)}`);
  const area = `M${x(0)},${H - py} L${pts.join(" L")} L${x(hist.length - 1)},${H - py} Z`;
  const dots = hist.map((h, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(h.elo).toFixed(1)}" r="4" class="cd"><title>${h.elo} · ${fmtDate(h.t)}</title></circle>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("p.chart")}">
    <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5500" stop-opacity=".35"/><stop offset="1" stop-color="#ff5500" stop-opacity="0"/></linearGradient></defs>
    <line x1="${px}" x2="${W - px}" y1="${y(hi)}" y2="${y(hi)}" class="cl"/><line x1="${px}" x2="${W - px}" y1="${y(lo)}" y2="${y(lo)}" class="cl"/>
    <text x="4" y="${y(hi) + 4}" class="ct">${hi}</text><text x="4" y="${y(lo) + 4}" class="ct">${lo}</text>
    <path class="carea" d="${area}" fill="url(#cg)"/><polyline class="cline" pathLength="1" points="${pts.join(" ")}" fill="none" stroke="#ff5500" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

export function setMeta(title, desc) {
  document.title = title ? `${title} · W-SMP` : "W-SMP";
  const d = desc || t("meta.desc");
  for (const [sel, attr, val] of [['meta[name="description"]', "content", d], ['meta[property="og:title"]', "content", document.title], ['meta[property="og:description"]', "content", d], ['link[rel="canonical"]', "href", location.origin + location.pathname]]) {
    const el = document.querySelector(sel); if (el) el.setAttribute(attr, val);
  }
}

export function resultTag(r) { return `<span class="tag ${r}">${t("r." + r)}</span>`; }

// оборачивает команды вида /queue в <code>, чтобы в RTL-языках они не «переворачивались»
export const fmt = (text) => esc(text).replace(/(^|[\s(,])(\/[a-z0-9]+(?: (?:\dv\d|bot))?)/gi, '$1<code>$2</code>');

// выпадающий список вместо системного select
export function dropdown(root, items, value, onPick, up = false) {
  const cur = items.find(i => String(i.v) === String(value)) || items[0];
  root.classList.add("dd"); root.classList.toggle("up", up);
  root.innerHTML = `<button type="button" class="ddb" aria-haspopup="listbox" aria-expanded="false"><span>${esc(cur.label)}</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <ul class="ddl" role="listbox" hidden>${items.map(i => `<li role="option" tabindex="-1" data-v="${esc(i.v)}" aria-selected="${String(i.v) === String(cur.v)}"><span>${esc(i.label)}</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="m2.5 6.3 2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></li>`).join("")}</ul>`;
  const btn = root.querySelector(".ddb"), list = root.querySelector(".ddl");
  const out = (e) => { if (!root.contains(e.target)) close(); };
  function close() { list.hidden = true; btn.setAttribute("aria-expanded", "false"); document.removeEventListener("click", out); }
  function open() { list.hidden = false; btn.setAttribute("aria-expanded", "true"); setTimeout(() => document.addEventListener("click", out)); (list.querySelector('[aria-selected="true"]') || list.firstElementChild).focus(); }
  const pick = (li) => { close(); btn.focus(); onPick(li.dataset.v); };
  btn.onclick = () => (list.hidden ? open() : close());
  list.onclick = (e) => { const li = e.target.closest("li"); if (li) pick(li); };
  root.onkeydown = (e) => {
    const lis = [...list.children], i = lis.indexOf(document.activeElement);
    if (e.key === "Escape" && !list.hidden) { e.preventDefault(); close(); btn.focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); list.hidden ? open() : lis[Math.min(lis.length - 1, i + 1)].focus(); }
    else if (e.key === "ArrowUp" && !list.hidden) { e.preventDefault(); lis[Math.max(0, i - 1)].focus(); }
    else if ((e.key === "Enter" || e.key === " ") && i >= 0) { e.preventDefault(); pick(lis[i]); }
  };
}

// плитка клуба: тег цветом клуба
export function clubTile(c, size = 56) {
  const col = /^#[0-9a-fA-F]{6}$/.test(c.color || "") ? c.color : "#ff4b00";
  return `<span class="ctile" style="--cc:${col};--s:${size}px">${esc(c.tag)}</span>`;
}
