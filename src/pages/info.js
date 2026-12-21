import { get, post, me } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, fmt, setMeta, copy, dropdown } from "../ui.js";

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
  const PRE = [1, 5, 10, 25];
  const coinBlock = u && u.linked
    ? `<div class="chips">${PRE.map(v => `<button type="button" class="chip" data-v="${v}">${v}</button>`).join("")}</div><form id="cf" class="lform" autocomplete="off"><label class="csearch"><input id="ca" inputmode="numeric" maxlength="6" placeholder="${esc(t("sh.coinsAmt"))}"></label><button class="ip" type="submit" style="border:0;cursor:pointer">${t("sh.coinsBuy")}</button></form><p class="muted" id="cm"></p>`
    : gate;
  const coinCard = `<article class="item"><div class="art coin" aria-hidden="true"><div class="coinc"><span>S</span></div></div>
      <div class="ib"><h3>S coins</h3><p class="muted">${t("sh.coinsD")}</p><div class="buy">${coinBlock}</div></div></article>`;
  $("#view").innerHTML = `<div class="title"><h1>${t("sh.title")}</h1><p>${t("sh.sub")}</p></div>
    <div class="shop">${coinCard}<article class="item"><div class="art nick" aria-hidden="true"><div class="np old"><span>${n1}</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h8a5 5 0 0 1 5 5v8"/><path d="m13 14 5 5 5-5" transform="translate(-4 0)"/></svg></div>
        <div class="np new"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v6a4 4 0 0 0 4 4h10"/><path d="m15 10 5 5-5 5"/></svg><span>${n2}</span></div></div>
      <div class="ib"><h3>Site Nickname</h3><p class="muted">${t("sh.itemD")}</p>
        <div class="price"><b class="num" dir="ltr">2.99</b><span>S coins</span><em class="muted num" dir="ltr">${t("sh.price", { n: "2.99" })}</em></div>
        <div class="buy">${buyBlock}</div></div></article></div>
    <p class="muted">${t("sh.after")}</p>`;
  bindBuy(u);
  bindCoins(u);
}

const JOBS = [["cr.d1", ["cr.j1", "cr.j2", "cr.j3"]]];
const cst = { q: "", d: "" };

export function career() {
  setMeta(t("cr.title"));
  $("#view").innerHTML = `<section class="crhero"><h1>${t("cr.title")}</h1><p class="lead">${t("cr.p1")}</p><p class="muted">${t("cr.p2")}</p></section>
    <div class="crbanner"><div class="cbt"><b>${t("cr.banner")}</b></div><div class="cbm" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
    <h2 class="crh">${t("cr.open")}</h2>
    <div class="crbar"><label class="csearch"><span class="lab">${t("cr.search")}</span><input id="crq" maxlength="30" placeholder="${esc(t("cr.find"))}" value="${esc(cst.q)}"></label>
      <div class="crdd"><span class="lab">${t("cr.dept")}</span><div id="crd"></div></div></div>
    <div class="crn num" id="crn"></div><div id="crl"></div>
    <p class="muted crap">${t("cr.apply")}</p>`;
  const draw = () => {
    let n = 0;
    const html = JOBS.filter(([d]) => !cst.d || d === cst.d).map(([d, js]) => {
      const rows = js.filter(j => !cst.q || (t(j + ".t") + " " + t(j + ".d")).toLowerCase().includes(cst.q)).map(j => { n++; return `<div class="job"><i class="jic" aria-hidden="true">${esc(t(j + ".t").charAt(0))}</i><div class="jt"><b>${t(j + ".t")}</b><span class="muted">${t(j + ".d")}</span></div><span class="cstate on"><i></i>${t("cr.open2")}</span></div>`; }).join("");
      return rows ? `<section class="dept"><h3>${t(d)}</h3><div class="jobs">${rows}</div></section>` : "";
    }).join("");
    $("#crl").innerHTML = html || `<div class="empty">${t("cr.none")}</div>`;
    $("#crn").textContent = t("cr.count", { n });
  };
  dropdown($("#crd"), [{ v: "", label: t("cr.all") }, ...JOBS.map(([d]) => ({ v: d, label: t(d) }))], cst.d, (v) => { cst.d = v; draw(); });
  $("#crq").oninput = (e) => { cst.q = e.target.value.trim().toLowerCase(); draw(); };
  draw();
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
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) { msg.textContent = t("lg.err.nick"); return; }
    try { const r = await post("/shop/buy", { item: "nick", newNick: nick }, true); location.href = r.pay_url; }
    catch (err) { msg.textContent = err.code === "payments_off" ? t("sh.e.off") : err.code === "nick taken" ? t("sh.e.taken") : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw"); }
  };
}

function bindCoins() {
  const f = $("#cf"); if (!f) return;
  document.querySelectorAll(".chip").forEach(c => { c.onclick = () => { $("#ca").value = c.dataset.v; }; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const n = parseInt($("#ca").value.replace(/\D/g, ""), 10), msg = $("#cm"); msg.textContent = "";
    if (!n) { msg.textContent = t("sh.e.amount", { min: 1, max: 1000 }); return; }
    try { const r = await post("/shop/buy", { item: "coins", amount: n }, true); location.href = r.pay_url; }
    catch (err) { msg.textContent = err.code === "payments_off" ? t("sh.e.off") : err.code === "bad amount" ? t("sh.e.amount", { min: 1, max: 1000 }) : err.code === "not_linked" ? t("sh.needLink") : err.status === 401 ? t("lg.err.net") : t("sh.e.gw"); }
  };
}
