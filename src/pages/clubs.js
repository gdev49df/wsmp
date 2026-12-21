import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, lvl, LVC, loading, failDefault, setMeta, countUp, dropdown, clubTile, fmt } from "../ui.js";

const hintHtml = () => { const h = t("cl.how"), i = h.indexOf("/club"); return i < 0 ? esc(h) : esc(h.slice(0, i)) + `<code>${esc(h.slice(i))}</code>`; };
const st = { q: "", sort: "rating", open: false };

function card(c) {
  const lv = Math.max(1, c.avgLevel || 1);
  return `<a class="club" href="/club/${enc(c.tag)}" data-link style="--cc:${/^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#ff4b00"}">
    <div class="ch">${clubTile(c, 56)}<div class="cn"><h3>${esc(c.name)}</h3><p class="muted">${t("cl.owner")}: <b>${esc(c.owner)}</b></p></div><span class="crank${c.rank <= 3 ? " top" : ""} num">#${c.rank}</span></div>
    <p class="cdesc muted">${esc(c.description || "")}</p>
    <div class="cst"><div><b class="num" data-n="${c.rating}">${c.rating}</b><span>${t("cl.rating")}</span></div>
      <div><b class="num">${c.memberCount}<small> / ${c.maxMembers}</small></b><span>${t("cl.members")}</span></div>
      <div>${lvl(lv, LVC[lv - 1], 34)}<span>${t("cl.avg")}</span></div></div>
    <div class="cf"><span class="cstate ${c.open ? "on" : ""}"><i></i>${c.open ? t("cl.open") : t("cl.closed")}</span></div></a>`;
}

export default async function clubs() {
  setMeta(t("cl.title"));
  $("#view").innerHTML = loading();
  let all;
  try { all = await get("/api/clubs"); } catch { $("#view").innerHTML = failDefault(); return; }
  $("#view").innerHTML = `<div class="title"><h1>${t("cl.title")}</h1><p>${t("cl.sub")}</p></div>
    <div class="hint">${hintHtml()}</div>
    <div class="cbar"><label class="csearch"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"/></svg>
      <input id="cq" maxlength="24" placeholder="${esc(t("cl.search"))}" value="${esc(st.q)}"></label>
      <div id="cs"></div>
      <label class="chk"><input type="checkbox" id="co" ${st.open ? "checked" : ""}><span>${t("cl.onlyOpen")}</span></label></div>
    <div class="cgrid" id="cg"></div>`;
  const grid = () => {
    let list = all.filter(c => (!st.open || c.open) && (!st.q || c.name.toLowerCase().includes(st.q) || c.tag.toLowerCase().includes(st.q)));
    if (st.sort === "members") list = [...list].sort((a, b) => b.memberCount - a.memberCount || b.rating - a.rating);
    $("#cg").innerHTML = list.length ? list.map(card).join("") : `<div class="panel cempty"><div class="empty">${all.length ? t("cl.noneF") : t("cl.none")}</div></div>`;
    countUp($("#cg"));
  };
  dropdown($("#cs"), [{ v: "rating", label: t("cl.byRating") }, { v: "members", label: t("cl.byMembers") }], st.sort, (v) => { st.sort = v; grid(); });
  $("#cq").oninput = (e) => { st.q = e.target.value.trim().toLowerCase(); grid(); };
  $("#co").onchange = (e) => { st.open = e.target.checked; grid(); };
  grid();
}
