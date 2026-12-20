import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, mark, lvl, countUp, loading, failDefault, setMeta } from "../ui.js";
import { podium } from "./home.js";

const PAGE = 20;
const state = { mode: "1v1", level: 0, page: 1 };

export default async function rating() {
  setMeta(t("rating.title"));
  $("#view").innerHTML = loading();
  try {
    const d = await get("/api/top?limit=100&mode=" + state.mode);
    draw(d.players);
  } catch { $("#view").innerHTML = failDefault(); }
}

function draw(all) {
  const list = state.level ? all.filter(p => p.level === state.level) : all;
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  state.page = Math.min(state.page, pages);
  const slice = list.slice((state.page - 1) * PAGE, state.page * PAGE);
  const rows = slice.map(p => `<tr class="row ${p.rank <= 3 ? "t" + p.rank : ""}" data-href="/player/${enc(p.name)}">
    <td class="rk num ${p.rank <= 3 ? "top" : ""}">${p.rank}</td>
    <td><a class="who" href="/player/${enc(p.name)}" data-link><img src="${head(p.name, 32)}" alt="" width="32" height="32" loading="lazy">${mark(p)}<span>${esc(p.name)}</span></a></td>
    <td>${lvl(p.level, p.levelColor, 30)}</td><td class="num eloc">${p.elo}</td>
    <td class="num hide-m"><span class="win">${p.wins}</span> / <span class="loss">${p.losses}</span></td>
    <td class="num"><span class="bar2 hide-m"><i style="width:${p.winRate}%"></i></span>${p.winRate}%</td></tr>`).join("");
  const seg = ["1v1", "2v2", "3v3"].map(m => `<a role="button" tabindex="0" data-m="${m}" class="${m === state.mode ? "on" : ""}">${m}</a>`).join("");
  const opts = [`<option value="0">${t("rating.all")}</option>`].concat([...Array(10)].map((_, i) => `<option value="${i + 1}" ${state.level === i + 1 ? "selected" : ""}>${t("rating.level")} ${i + 1}</option>`)).join("");
  $("#view").innerHTML = `<div class="title"><h1>${t("rating.title")}</h1><p>${t("rating.sub")}</p><div class="seg" id="modes">${seg}</div></div>
    ${!state.level && state.page === 1 && list.length >= 3 ? podium(list) : ""}
    <div class="panel"><div class="toolbar"><label class="muted" for="lf">${t("rating.level")}</label><select id="lf">${opts}</select></div>
    ${slice.length ? `<table><thead><tr><th>#</th><th>${t("th.player")}</th><th>${t("th.level")}</th><th>${t("th.elo")}</th><th class="hide-m">${t("th.wl")}</th><th>${t("th.wr")}</th></tr></thead><tbody>${rows}</tbody></table>`
      : `<div class="empty">${t("rating.none")}</div>`}
    ${pages > 1 ? `<div class="pager"><button class="btn2" id="pp" ${state.page === 1 ? "disabled" : ""}>← ${t("ui.prev")}</button><span class="muted">${t("ui.page", { n: state.page, m: pages })}</span><button class="btn2" id="pn" ${state.page === pages ? "disabled" : ""}>${t("ui.next")} →</button></div>` : ""}</div>`;
  $("#modes").querySelectorAll("a").forEach(a => { const go = () => { state.mode = a.dataset.m; state.page = 1; rating(); }; a.onclick = go; a.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go()); });
  $("#lf").onchange = (e) => { state.level = +e.target.value; state.page = 1; draw(all); };
  if ($("#pp")) { $("#pp").onclick = () => { state.page--; draw(all); window.scrollTo(0, 0); }; $("#pn").onclick = () => { state.page++; draw(all); window.scrollTo(0, 0); }; }
  $("#view").querySelectorAll("tr.row").forEach(r => r.onclick = (e) => { if (!e.target.closest("a")) document.querySelector(`a[href="${r.dataset.href}"]`)?.click(); });
  countUp($("#view"));
}
