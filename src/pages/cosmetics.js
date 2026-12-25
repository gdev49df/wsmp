import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, setMeta, loading, fail } from "../ui.js";
import { card, live, catName, CATS, RARE, byRarity } from "../cosmetics.js";

let cat = "all";

export default async function cosmetics() {
  setMeta(t("cs.title"));
  $("#view").innerHTML = loading();
  let all;
  try { all = await get("/api/cosmetics"); } catch { $("#view").innerHTML = fail(t("ui.err.title"), t("ui.err.text")); return; }
  all = (Array.isArray(all) ? all : []).filter(c => CATS.includes(c.cat));
  if (!all.length) { $("#view").innerHTML = `<div class="title"><h1>${t("cs.title")}</h1></div><div class="panel"><div class="empty">${t("cs.none")}</div></div>`; return; }
  $("#view").innerHTML = `<div class="title"><h1>${t("cs.title")}</h1><p>${t("cs.pageD")}</p></div>
    <div class="chips" id="cc" role="group">${["all", ...CATS.filter(k => all.some(c => c.cat === k)), ...(all.some(c => c.quest) ? ["quest"] : [])].map(c => `<button type="button" class="chip kc" data-c="${c}">${c === "all" ? t("cs.all") : c === "quest" ? t("cs.quests") : catName(c)}</button>`).join("")}</div><div id="cl"></div>`;
  const draw = () => {
    document.querySelectorAll("#cc .chip").forEach(b => { const on = b.dataset.c === cat; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const list = all.filter(c => cat === "all" || (cat === "quest" ? c.quest : c.cat === cat));
    $("#cl").innerHTML = RARE.map(r => {
      const some = list.filter(c => c.rarity === r).sort((a, b) => byRarity(b, a));
      return some.length ? `<div class="panel"><h2>${t("cs.r." + r)} <span class="muted num">${some.length}</span></h2><div class="pad czs">${some.map(c => card(c, { price: true })).join("")}</div></div>` : "";
    }).join("");
    live($("#cl"));
  };
  document.querySelectorAll("#cc .chip").forEach(b => { b.onclick = () => { cat = b.dataset.c; draw(); }; });
  draw();
}
