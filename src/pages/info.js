import { get, post, me } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, fmt, setMeta, copy, dropdown, toast } from "../ui.js";
import { subsBlock, bindSubs } from "./subs.js";

export async function auth() {
  setMeta(t("au.title"));
  let ip = "w-smp.in";
  try { ip = (await get("/api/overview")).server?.ip || ip; } catch {}
  const cmds = [["/register <пароль> <пароль>", "au.c.register"], ["/login <пароль>", "au.c.login"], ["/changepassword <старый> <новый>", "au.c.cp"], ["/logout", "au.c.logout"]];
  const steps = [1, 2, 3].map(i => `<div class="step"><b>${i}</b><h3>${t(`au.s${i}t`)}</h3><p class="muted">${t(`au.s${i}d`, { ip: "\u0001" }).replace("\u0001", `<code>${esc(ip)}</code>`)}</p></div>`).join("");
  $("#view").innerHTML = `<div class="title"><h1>${t("au.title")}</h1><p>${t("au.sub")}</p></div>
    <div class="steps">${steps}</div>
    <div class="panel"><h2>${t("au.cmd")}</h2><table><tbody>${cmds.map(([c, k]) => `<tr><td><code>${esc(c)}</code></td><td class="muted">${t(k)}</td></tr>`).join("")}</tbody></table></div>
    <div class="panel"><h2>${t("au.tipT")}</h2><div class="pad"><ul class="prose"><li>${t("au.tip1")}</li><li>${t("au.tip2")}</li></ul></div></div>`;
}

export function regs() {
  setMeta(t("rg.title"));
  const grp = [1, 2, 3, 4].map(g => `<div class="panel"><h2>${t("rg.g" + g)}</h2><div class="pad"><ol class="prose rl">${[1, 2, 3].map(i => `<li>${t(`rg.${g}.${i}`)}</li>`).join("")}</ol></div></div>`).join("");
  $("#view").innerHTML = `<div class="title"><h1>${t("rg.title")}</h1><p>${t("rg.sub")}</p></div>${grp}`;
}

const NICKS = ["Nexus", "Mira_X", "Frost", "xShadow", "Kaito", "Zorro", "Nova_77", "Blaze", "Viper", "Luna", "Ghost", "Rex_PvP", "Storm", "Aiko", "Dark_Wolf", "Mystic"];
export async function shop() {
  setMeta(t("sh.title"));
  const a = Math.floor(Math.random() * NICKS.length);
  const [n1, n2] = [NICKS[a], NICKS[(a + 1 + Math.floor(Math.random() * (NICKS.length - 1))) % NICKS.length]];
  const u = await me();
  const gate = (!u ? `<a class="ip" href="/login" data-link style="text-decoration:none">${t("sh.needLogin")}</a>`
    : !u.linked ? `<a class="ip" href="/profile" data-link style="text-decoration:none">${t("sh.needLink")}</a>` : "");
  const buyBlock = u && u.linked
    ? `<form id="bf" class="lform" autocomplete="off"><label class="csearch"><input id="bn" maxlength="16" placeholder="${esc(t("sh.newNick"))}" autocapitalize="off" spellcheck="false"></label><button class="ip" type="submit" style="border:0;cursor:pointer">${t("sh.buy")}</button></form><p class="muted" id="bm"></p>`
    : gate;
  const [prices, info] = await Promise.all([get("/shop/prices").catch(() => ({})), get("/api/cases").catch(() => ({}))]);
  // старый воркер наборов не знает: пока он не обновлён, остаётся прежняя карточка
  const PRE = [1, 5, 10, 25];
  const coinBlock = u && u.linked
    ? `<div class="chips">${PRE.map(v => `<button type="button" class="chip" data-v="${v}">${v}</button>`).join("")}</div><form id="cf" class="lform" autocomplete="off"><label class="csearch"><input id="ca" inputmode="numeric" maxlength="6" placeholder="${esc(t("sh.coinsAmt"))}"></label><button class="ip" type="submit" style="border:0;cursor:pointer">${t("sh.coinsBuy")}</button></form><p class="muted" id="cm"></p>`
    : gate;
  const oldCard = `<article class="item"><div class="art coin" aria-hidden="true"><div class="coinc"><span>S</span></div></div>
      <div class="ib"><h3>Coins</h3><p class="muted">${t("sh.coinsD")} 1 = 1 $</p><div class="buy">${coinBlock}</div></div></article>`;
  const packs = prices.packs || [], linked = !!(u && u.linked);
  const rate = Number(prices.coinUsd) / Number(prices.coinPer);
  const coinCards = !packs.length ? oldCard : `<article class="item"><div class="art coin" aria-hidden="true"><div class="coinc"><span>S</span></div></div>
      <div class="ib"><h3>${t("sh.coinsT")}</h3><p class="muted">${t("sh.coinsD")}</p>
        <div class="slide"><div class="price"><b class="num" id="sn"></b><span>${t("sh.coinsW")}</span></div>
          <input type="range" id="sr" min="${Number(prices.coinMin)}" max="${Number(prices.coinMax)}" step="${Number(prices.coinStep)}" value="500" aria-label="${esc(t("sh.coinsAmt"))}">
          <div class="ends num"><span>${fmt(prices.coinMin)}</span><span>${fmt(prices.coinMax)}</span></div></div>
        <div class="buy">${linked ? `<button class="ip" id="sb" type="button" style="border:0;cursor:pointer"></button>` : `<div class="price"><b class="num" id="sp" dir="ltr"></b></div>${gate}`}</div></div></article>
    <article class="item"><div class="art coin stack" aria-hidden="true"><div class="coinc"><span>S</span></div><div class="coinc"><span>S</span></div><div class="coinc"><span>S</span></div></div>
      <div class="ib"><h3>${t("sh.packsT")}</h3><p class="muted">${t("sh.packsD")}</p>
        <div class="packs">${packs.map(x => { const plus = Math.round((x.coins * rate / x.price - 1) * 100); return `<button type="button" class="pk" data-v="${Number(x.coins)}"${linked ? "" : " disabled"}><b class="num">${fmt(x.coins)}</b><span>${t("sh.coinsW")}</span>${plus > 0 ? `<em class="num" dir="ltr">+${plus}%</em>` : ""}<i class="num" dir="ltr">${Number(x.price).toFixed(2)} $</i></button>`; }).join("")}</div>
        ${linked ? "" : `<div class="buy">${gate}</div>`}</div></article>`;
  const one = Number(prices.caseCost) || 0.99, most = Number(prices.caseMax) || 10;
  const caseBlock = u && u.linked
    ? `<div class="chips">${[1, 3, 5, 10].filter(v => v <= most).map((v, i) => `<button type="button" class="chip kc${i ? "" : " on"}" data-v="${v}">${v}</button>`).join("")}</div><button class="ip" id="kb" type="button" style="border:0;cursor:pointer"></button>`
    : gate;
  const odds = (info.chances || []).filter(c => c.percent > 0);
  const caseCard = `<article class="item case"><div class="art caseart"><img src="/img/cosmetics/case.webp?v=3" alt="" width="1200" height="1080"></div>
      <div class="ib"><h3>${t("cs.case")}</h3><p class="muted">${t("cs.caseD")} <a href="/cosmetics" data-link>${t("cs.allLink")}</a></p>
        ${odds.length ? `<div class="odds" aria-label="${esc(t("cs.odds"))}"><small>${t("cs.odds")}</small>${odds.map(c => `<div class="r-${esc(c.rarity)}"><span>${t("cs.r." + c.rarity)}</span><i><u style="width:${Math.max(2, Number(c.percent))}%"></u></i><b class="num">${Number(c.percent)}%</b></div>`).join("")}<p class="muted">${t("cs.refund", { n: Number(info.refund) || 0 })}${Number(info.guarantee) > 0 ? " " + t("cs.guar", { n: Number(info.guarantee) }) : ""}</p></div>` : ""}
        <div class="price"><b class="num" dir="ltr">${one.toFixed(2)} $</b></div><div class="buy">${caseBlock}</div></div></article>`;
  $("#view").innerHTML = `<div class="title"><h1>${t("sh.title")}</h1><p>${t("sh.sub")}</p></div>
    ${subsBlock(prices, linked ? "" : gate)}<div class="shop">${prices.caseCost && odds.length ? caseCard : ""}${coinCards}<article class="item"><div class="art nick" aria-hidden="true"><div class="np old"><span>${n1}</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h8a5 5 0 0 1 5 5v8"/><path d="m13 14 5 5 5-5" transform="translate(-4 0)"/></svg></div>
        <div class="np new"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v6a4 4 0 0 0 4 4h10"/><path d="m15 10 5 5-5 5"/></svg><span>${n2}</span></div></div>
      <div class="ib"><h3>${t("sh.nickT")}</h3><p class="muted">${t("sh.itemD")}</p>
        <div class="price"><b class="num" dir="ltr">${(Number(prices.nickCost) || 2.99).toFixed(2)} $</b></div>
        <div class="buy">${buyBlock}</div></div></article></div>
    <p class="muted">${t("sh.after")}</p>`;
  bindBuy(u);
  bindSubs(prices, linked);
  if (packs.length) bindPacks(rate); else bindCoins();
  bindCase(one);
}

const JOBS = [["cr.d1", ["cr.j7", "cr.j1", "cr.j2", "cr.j3", "cr.j8", "cr.j9"]], ["cr.d2", ["cr.j4", "cr.j5"]], ["cr.d3", ["cr.j11", "cr.j10", "cr.j6", "cr.j12"]]];
const cst = { q: "", d: "" };

export function career() {
  setMeta(t("cr.title"));
  const all = JOBS.flatMap(([d, js]) => js.map(j => ({ d, j })));
  const stack = all.slice(0, 3).map((x, i) => `<div class="cw-s s${i}"><i>${esc(t(x.j + ".t").charAt(0))}</i><div><b>${t(x.j + ".t")}</b><small>${t(x.d)}</small></div><span class="cw-dot"></span></div>`).join("");
  $("#view").innerHTML = `<section class="cw-hero"><div class="cw-ht">
      <span class="cw-pill"><i></i>${t("cr.status")} <b class="num">${all.length}</b></span>
      <h1>${t("cr.title")}</h1><p class="lead">${t("cr.p1")}</p><p class="muted">${t("cr.p2")}</p>
      <div class="cw-cta"><a class="ip" href="#cw-list" id="cw-go" style="text-decoration:none">${t("cr.cta1")}</a><a class="btn2" href="#cw-how" id="cw-how-go" style="text-decoration:none">${t("cr.cta2")}</a></div></div>
    <div class="cw-hv" aria-hidden="true"><div class="cw-grid"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="cw-stack">${stack}</div></div></section>
    <section id="cw-list"><div class="cw-top"><h2>${t("cr.open")}</h2><div class="crn num" id="crn"></div></div>
    <div class="cw-bar"><label class="csearch"><input id="crq" maxlength="30" placeholder="${esc(t("cr.find"))}" aria-label="${esc(t("cr.search"))}" value="${esc(cst.q)}"></label><div class="cw-chips" id="cw-chips"></div></div>
    <div id="crl"></div></section>
    <section class="cw-how" id="cw-how"><div><h2>${t("cr.apply.t")}</h2><p>${t("cr.apply.b")}</p></div></section>`;
  const scroll = (id) => (e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" }); };
  $("#cw-go").onclick = scroll("cw-list"); $("#cw-how-go").onclick = scroll("cw-how");
  const draw = () => {
    const rows = all.filter(x => (!cst.d || x.d === cst.d) && (!cst.q || (t(x.j + ".t") + " " + t(x.j + ".d")).toLowerCase().includes(cst.q)));
    $("#crl").innerHTML = rows.length ? `<div class="cw-rows">${rows.map(x => `<article class="cw-row"><i class="cw-ic" aria-hidden="true">${esc(t(x.j + ".t").charAt(0))}</i><div class="cw-rt"><div class="cw-rh"><b>${t(x.j + ".t")}</b><span class="cw-tag">${t(x.d)}</span></div><p>${t(x.j + ".d")}</p></div><a class="btn2 cw-ap" href="#cw-how" style="text-decoration:none">${t("cr.cta3")}</a></article>`).join("")}</div>` : `<div class="empty">${t("cr.none")}</div>`;
    $("#crl").querySelectorAll(".cw-ap").forEach(a => a.onclick = scroll("cw-how"));
    $("#crn").textContent = t("cr.count", { n: rows.length });
  };
  const chips = () => {
    const opts = [["", t("cr.all")], ...JOBS.map(([d]) => [d, t(d)])];
    $("#cw-chips").innerHTML = opts.map(([v, l]) => `<button type="button" class="cw-chip${cst.d === v ? " on" : ""}" data-v="${v}">${l}</button>`).join("");
    $("#cw-chips").querySelectorAll("button").forEach(b => b.onclick = () => { cst.d = b.dataset.v; chips(); draw(); });
  };
  $("#crq").oninput = (e) => { cst.q = e.target.value.trim().toLowerCase(); draw(); };
  chips(); draw();
}

export const payOk = () => payPage("ok");
export const payFail = () => payPage("fail");
function payPage(k) {
  setMeta(t(`pay.${k}.t`));
  $("#view").innerHTML = `<section class="nf"><div class="nft"><h1>${t(`pay.${k}.t`)}</h1><p class="muted">${k === "ok" ? t("pay.ok.coins") + "<br>" + t("sh.after") : t("pay.fail.s")}</p>
    <div class="acts"><a class="ip" href="/shop" data-link style="text-decoration:none">${t("pay.toShop")}</a></div></div></section>`;
}

function bindBuy(u) {
  const f = $("#bf"); if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const nick = $("#bn").value.trim(), msg = $("#bm"); msg.textContent = "";
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) { toast(t("lg.err.nick")); return; }
    try { const r = await post("/shop/buy", { item: "nick", newNick: nick }, true); location.href = r.pay_url; }
    catch (err) { toast(err.code === "payments_off" ? t("sh.e.off") : err.code === "nick taken" ? t("sh.e.taken") : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw")); }
  };
}

function bindCase(one) {
  const b = $("#kb"); if (!b) return;
  let n = 1;
  const label = () => { b.textContent = `${t("sh.buy")} · ${(n * one).toFixed(2)} $`; };
  const chips = document.querySelectorAll(".kc");
  chips.forEach(c => { c.onclick = () => { n = Number(c.dataset.v); chips.forEach(x => x.classList.toggle("on", x === c)); label(); }; });
  label();
  b.onclick = async () => {
    b.disabled = true;
    try { const r = await post("/shop/buy", { item: "case", amount: n }, true); location.href = r.pay_url; }
    catch (err) { b.disabled = false; toast(err.code === "payments_off" ? t("sh.e.off") : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw")); }
  };
}

function bindPacks(rate) {
  const s = $("#sr"), btn = $("#sb");
  const show = () => {
    const usd = (Math.round(s.value * rate * 100) / 100).toFixed(2);
    $("#sn").textContent = fmt(Number(s.value));
    s.style.setProperty("--p", ((s.value - s.min) / (s.max - s.min)) * 100 + "%");
    if (btn) btn.textContent = `${t("sh.buy")} · ${usd} $`; else $("#sp").textContent = `${usd} $`;
  };
  s.oninput = show; show();
  const pay = async (el, item, amount) => {
    el.disabled = true;
    try { const r = await post("/shop/buy", { item, amount }, true); location.href = r.pay_url; }
    catch (err) { el.disabled = false; toast(err.code === "payments_off" ? t("sh.e.off") : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw")); }
  };
  if (!btn) return;
  btn.onclick = () => pay(btn, "coins", Number(s.value));
  document.querySelectorAll(".pk").forEach(x => { x.onclick = () => pay(x, "pack", Number(x.dataset.v)); });
}

function bindCoins() {
  const f = $("#cf"); if (!f) return;
  document.querySelectorAll(".chip:not(.kc)").forEach(c => { c.onclick = () => { $("#ca").value = c.dataset.v; }; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const n = parseInt($("#ca").value.replace(/\D/g, ""), 10), msg = $("#cm"); msg.textContent = "";
    if (!n) { toast(t("sh.e.amount", { min: 1, max: 1000 })); return; }
    try { const r = await post("/shop/buy", { item: "coins", amount: n }, true); location.href = r.pay_url; }
    catch (err) { toast(err.code === "payments_off" ? t("sh.e.off") : err.code === "bad amount" ? t("sh.e.amount", { min: 1, max: 1000 }) : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw")); }
  };
}
