import { me, setToken, post, get, forgetMe, token, apiBase } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, setMeta, copy, toast } from "../ui.js";
import { refreshAccount } from "./login.js";
import { go } from "../router.js";
import player from "./player.js";

let timer;

export default async function profile() {
  setMeta(t("pf.title"));
  clearInterval(timer);
  const u = await me(true);
  if (!u) { go("/login", true); return; }
  // привязан Minecraft и есть статистика: сразу показываем публичный профиль, сверху панель аккаунта
  if (u.linked && u.player) {
    await player({ name: u.nick });
    const view = $("#view");
    if (view.querySelector(".cover")) {
      setMeta(t("pf.title"));
      view.insertAdjacentHTML("afterbegin", `<div class="acctbar"><span class="muted">${t("pf.login")}: <b>${esc(u.login)}</b> · ${t("pf.mc")}: <b>${esc(u.nick)}</b></span><div class="acts"><a class="btn2" href="/shop" data-link style="text-decoration:none">${t("nav.shop")}</a><button class="btn2" id="lo">${t("lg.out")}</button></div></div>`);
      bannerTools(u);
      $("#lo").onclick = async () => { try { await post("/logout", {}, true); } catch {} setToken(""); forgetMe(); await refreshAccount(); go("/login"); };
      return;
    }
  }
  const p = u.player, name = u.display || u.login;
  const avatar = u.linked
    ? `<img src="${head(u.nick, 64)}" width="64" height="64" alt="" style="border-radius:12px;image-rendering:pixelated">`
    : `<span class="ctile" style="--s:64px;--cc:var(--orange)">${esc(name.charAt(0).toUpperCase())}</span>`;
  const sub = `${t("pf.login")}: ${esc(u.login)}${u.linked ? ` · ${t("pf.mc")}: ${esc(u.nick)}` : ""}`;
  let body;
  if (!u.linked) {
    body = `<h2 style="font:700 20px var(--body);margin:0 0 6px">${t("pf.link.t")}</h2><p class="muted">${t("pf.link.s")}</p>
      <div id="lk"><button class="ip" id="lkb" style="border:0;cursor:pointer">${t("pf.link.get")}</button></div><p class="muted" id="lkm"></p>`;
  } else if (p) {
    body = `<div class="cards"><div class="sc o"><small>Elo</small><b class="num">${p.elo}</b></div><div class="sc"><small>${t("pf.rank")}</small><b class="num">#${p.rank}</b></div><div class="sc"><small>${t("pf.level")}</small><b class="num">${p.level}</b></div><div class="sc"><small>${t("p.winrate")}</small><b class="num">${p.winRate}%</b></div></div>`;
  } else body = `<p class="muted">${t("pf.none")}</p>`;
  $("#view").innerHTML = `<div class="title"><h1>${t("pf.title")}</h1></div>
    <div class="panel"><div class="pad"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${avatar}
      <div><b style="font-size:22px">${esc(name)}</b><div class="muted">${sub}</div></div></div>
      <div style="margin-top:20px">${body}</div>
      <div class="acts" style="margin-top:20px">${p ? `<a class="ip" href="/player/${enc(name)}" data-link style="text-decoration:none">${t("pf.public")}</a>` : ""}<a class="${p ? "btn2" : "btn2"}" href="/shop" data-link style="text-decoration:none">${t("nav.shop")}</a><button class="btn2" id="lo">${t("lg.out")}</button></div></div></div>`;
  $("#lo").onclick = async () => { try { await post("/logout", {}, true); } catch {} setToken(""); forgetMe(); await refreshAccount(); go("/login"); };
  const b = $("#lkb");
  if (b) b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await post("/link/start", {}, true);
      $("#lk").innerHTML = `<p>${t("pf.link.step")}</p><div class="codebox"><code class="big">/site ${r.code}</code><button class="btn2" id="lkc" type="button">${t("cl.copyJoin")}</button></div><p class="muted" id="lks">${t("lg.wait")}</p>`;
      $("#lkc").onclick = () => copy(`/site ${r.code}`);
      const t0 = Date.now();
      timer = setInterval(async () => {
        if (!$("#lks")) { clearInterval(timer); return; }
        const m = await me(true);
        if (m && m.linked) { clearInterval(timer); await refreshAccount(); profile(); }
        else if (Date.now() - t0 > 305000) { clearInterval(timer); $("#lks").textContent = t("lg.expired"); }
      }, 3000);
    } catch (err) { b.disabled = false; $("#lkm").textContent = err.status === 429 ? t("lg.err.many") : t("lg.err.net"); }
  };
}


// ---- свой баннер: картинка ужимается в браузере до JPEG 1500x300 и уходит на сервер ----
function bannerTools(u) {
  const bg = $("#bnbg");
  if (!bg) return;
  const key = u.nick.toLowerCase();
  const ic = {
    cam: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };
  bg.insertAdjacentHTML("beforeend", `<div class="bnact"><button type="button" class="bnb" id="bnset" title="${t("pf.bn.set")}" aria-label="${t("pf.bn.set")}">${ic.cam}</button><button type="button" class="bnb" id="bnrm" title="${t("pf.bn.rm")}" aria-label="${t("pf.bn.rm")}" hidden>${ic.x}</button><input type="file" id="bnfile" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>`);
  const sync = () => { $("#bnrm").hidden = !bg.classList.contains("has-bn"); };
  sync();
  new MutationObserver(sync).observe(bg, { attributes: true, attributeFilter: ["class"] });
  const show = () => {
    let img = $("#bnimg");
    if (!img) { img = document.createElement("img"); img.className = "bnimg"; img.id = "bnimg"; img.alt = ""; img.onload = () => bg.classList.add("has-bn"); bg.prepend(img); }
    img.src = `${apiBase}/banner/${enc(key)}.jpg?v=${Date.now()}`;
  };
  $("#bnset").onclick = () => $("#bnfile").click();
  $("#bnfile").onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    $("#bnset").disabled = true;
    try {
      const bmp = await createImageBitmap(f);
      const W = 1500, H = 300, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const k = Math.max(W / bmp.width, H / bmp.height), w = bmp.width * k, h = bmp.height * k;
      cv.getContext("2d").drawImage(bmp, (W - w) / 2, (H - h) / 2, w, h);
      let blob, q = 0.88;
      do { blob = await new Promise(r => cv.toBlob(r, "image/jpeg", q)); q -= 0.1; } while (blob && blob.size > 380 * 1024 && q > 0.3);
      const r = await fetch(apiBase + "/banner", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + token() }, body: blob });
      if (!r.ok) throw new Error(String(r.status));
      show();
      toast(t("pf.bn.ok"));
    } catch { toast(t("pf.bn.err")); }
    $("#bnset").disabled = false;
  };
  $("#bnrm").onclick = async () => {
    try { await post("/banner/remove", {}, true); const i = $("#bnimg"); if (i) i.remove(); bg.classList.remove("has-bn"); toast(t("pf.bn.rmok")); }
    catch { toast(t("pf.bn.err")); }
  };
}
