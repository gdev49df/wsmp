import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, loading, failDefault, setMeta, fmtDate } from "../ui.js";

export default async function season() {
  setMeta(t("nav.season"));
  $("#view").innerHTML = loading();
  try {
    const s = await get("/api/season");
    const total = Math.max(1, Math.round((s.endsAt - s.startsAt) / 86400000));
    const done = Math.max(0, Math.min(100, (1 - s.daysLeft / total) * 100));
    const rew = [["#1", "#ff4b00", "s.champ"], ["#2–3", "#bdbdbd", "s.top3"], ["#4–10", "#9a6a3c", "s.top10"]]
      .map(([i, c, k]) => `<div class="rw"><span class="ri" style="color:${c}">${i}</span><b>${t(k)}</b></div>`).join("");
    let html = `<div class="title"><h1>${t("s.title", { n: s.current })}</h1><p>${t("s.until", { d: fmtDate(s.endsAt) })}</p></div>
      <div class="panel"><div class="pad"><div class="prog" style="padding:0"><div class="row2"><span>${t("s.passed", { n: Math.round(done) })}</span><span>${t("s.left", { n: s.daysLeft })}</span></div>
      <div class="track"><i style="width:${done}%"></i></div></div><p class="muted" style="margin:14px 0 0">${t("s.desc")}</p></div></div>
      <div class="panel"><h2>${t("s.rewards")}</h2><div class="rws">${rew}</div></div>`;
    let any = false;
    for (let n = s.current - 1; n >= Math.max(1, s.current - 5); n--) {
      let tp; try { tp = await get("/api/season/" + n); } catch { continue; }
      if (!tp.top.length) continue;
      any = true;
      html += `<div class="panel"><h2>${t("s.results", { n })}</h2><table><tbody>${tp.top.map(b => `<tr class="row" data-href="/player/${enc(b.name)}"><td class="rk num ${b.place <= 3 ? "top" : ""}">${b.place}</td>
        <td><a class="who" href="/player/${enc(b.name)}" data-link><img src="${head(b.name, 32)}" alt="" width="32" height="32" loading="lazy">${b.icon ? `<span style="color:${esc(b.color)}">${esc(b.icon)}</span>` : ""}<span>${esc(b.name)}</span></a></td>
        <td class="num eloc">${b.elo}</td><td class="muted hide-m">${esc(b.title || "")}</td></tr>`).join("")}</tbody></table></div>`;
    }
    if (!any) html += `<div class="panel"><div class="empty">${t("s.none")}</div></div>`;
    $("#view").innerHTML = html;
    $("#view").querySelectorAll("tr.row").forEach(r => r.onclick = (e) => { if (!e.target.closest("a")) document.querySelector(`a[href="${r.dataset.href}"]`)?.click(); });
  } catch { $("#view").innerHTML = failDefault(); }
}
