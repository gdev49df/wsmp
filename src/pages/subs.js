// Подписки в магазине: три уровня, срок выбирается один на все карточки. Цены приходят с воркера.
import { post, mine } from "../api.js";
import { t, locale } from "../i18n.js";
import { $, esc, toast } from "../ui.js";

const PLANS = [["plus", "Plus", ["sb.p1", "sb.p2", "sb.p3"]],
  ["premium", "Premium", ["sb.r1", "sb.r2", "sb.r3", "sb.r4"]],
  ["elite", "Elite", ["sb.e1", "sb.e2", "sb.e3", "sb.e4", "sb.e5"]]];
const usd = (n) => n.toFixed(2) + " $";
const iso = (n) => `<bdi dir="ltr">${usd(n)}</bdi>`;
let months = 1;

// пока воркер не знает подписок, каталог виден с этими ценами, но купить нельзя
const SOON = { terms: [1, 3, 6, 12, 0], subs: { plus: [1.99, 4.99, 8.99, 14.99, 24.99], premium: [3.99, 9.99, 17.99, 29.99, 49.99], elite: [6.99, 17.99, 31.99, 54.99, 89.99] } };
const ready = (p) => !!p.subs && Array.isArray(p.terms) && PLANS.every(([k]) => Array.isArray(p.subs[k]));

export function subsBlock(prices, gate) {
  if (!ready(prices)) { prices = SOON; gate = `<button type="button" class="ip" disabled>${t("sb.soon")}</button>`; }
  if (!prices.terms.includes(months)) months = prices.terms[0];
  return `<section class="subs" id="subs"><div class="sbh"><div><h2>${t("sb.title")}</h2><p class="muted">${t("sb.sub")}</p></div>
      <div class="sbt" role="group" aria-label="${esc(t("sb.term"))}">${prices.terms.map(m => `<button type="button" data-m="${Number(m)}"><span>${t("sb.m" + m)}</span><em class="num" dir="ltr"></em></button>`).join("")}</div></div>
    <div class="sbg">${PLANS.map(([k, name, perks]) => `<article class="sbc s-${k}" data-k="${k}">
        <img src="/img/subs/${k}.webp?v=1" alt="${esc(t("sb.alt", { n: name }))}" width="960" height="720">
        <div class="sbb"><h3>${name}</h3><p class="sbp"><b class="num"></b><span class="num"></span></p>
          <ul>${perks.map(p => `<li>${t(p)}</li>`).join("")}</ul>
          <p class="sbs muted" hidden></p>${gate || `<button type="button" class="ip sbbuy"></button>`}</div></article>`).join("")}</div>
    <p class="muted sbn">${t("sb.note")}</p></section>`;
}

export async function bindSubs(prices, linked) {
  const box = $("#subs"); if (!box) return;
  if (!ready(prices)) { prices = SOON; linked = false; }
  let have = {};
  const save = (k, m) => m > 1 ? Math.round((1 - prices.subs[k][prices.terms.indexOf(m)] / (prices.subs[k][prices.terms.indexOf(1)] * m)) * 100) : 0;
  const draw = () => {
    box.querySelectorAll(".sbt button").forEach(b => {
      const m = Number(b.dataset.m), on = m === months, pct = prices.terms.includes(1) ? Math.min(...PLANS.map(([k]) => save(k, m))) : 0;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      b.querySelector("em").textContent = pct > 0 ? `−${pct}%` : "";
    });
    box.querySelectorAll(".sbc").forEach(c => {
      const k = c.dataset.k, price = Number(prices.subs[k][prices.terms.indexOf(months)]), buy = c.querySelector(".sbbuy"), st = c.querySelector(".sbs");
      // крупно самая низкая цена, строкой ниже точная за выбранный срок
      c.querySelector(".sbp b").innerHTML = t("sb.from", { p: iso(Math.min(...prices.subs[k].map(Number))) });
      c.querySelector(".sbp span").innerHTML = `${t("sb.m" + months)}: ${iso(price)}` + (months === 1 ? "" : `, ${months === 0 ? t("sb.once") : t("sb.perM", { p: iso(price / months) })}`);
      const own = k in have, ever = have[k] === 0;
      st.hidden = !own;
      if (own) st.textContent = ever ? t("sb.ever") : t("sb.till", { d: new Date(have[k]).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }) });
      if (!buy) return;
      buy.hidden = ever;
      buy.textContent = `${own ? t("sb.more") : t("sh.buy")} · ${usd(price)}`;
    });
  };
  box.querySelectorAll(".sbt button").forEach(b => { b.onclick = () => { months = Number(b.dataset.m); draw(); }; });
  box.querySelectorAll(".sbbuy").forEach(b => { b.onclick = async () => {
    b.disabled = true;
    try { const r = await post("/shop/buy", { item: "sub", plan: b.closest(".sbc").dataset.k, months }, true); location.href = r.pay_url; }
    catch (err) { b.disabled = false; toast(err.code === "payments_off" ? t("sh.e.off") : err.code === "already forever" ? t("sb.ever") : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw")); }
  }; });
  draw();
  if (linked) { have = await mine("/shop/subs"); if (box.isConnected) draw(); }
}
