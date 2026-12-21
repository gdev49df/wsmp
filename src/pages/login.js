import { post, me, token, setToken, forgetMe, get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, setMeta, copy, enc } from "../ui.js";

let timer;

export default async function login() {
  setMeta(t("lg.title"));
  clearInterval(timer);
  const u = await me(true);
  if (u) {
    $("#view").innerHTML = `<div class="title"><h1>${t("lg.title")}</h1></div>
      <div class="panel"><div class="pad"><p>${t("lg.hi")} <b>${esc(u.display || u.nick)}</b></p>
      <div class="acts"><a class="ip" href="/player/${enc(u.display || u.nick)}" data-link style="text-decoration:none">${t("lg.profile")}</a><button class="btn2" id="lo">${t("lg.out")}</button></div></div></div>`;
    $("#lo").onclick = async () => { try { await post("/logout", {}, true); } catch {} setToken(""); forgetMe(); await refreshAccount(); login(); };
    return;
  }
  $("#view").innerHTML = `<div class="title"><h1>${t("lg.title")}</h1><p>${t("lg.sub")}</p></div>
    <div class="panel"><div class="pad"><form id="lf" class="lform" autocomplete="off"><label class="csearch"><input id="ln" maxlength="16" placeholder="${esc(t("lg.nick"))}" autocapitalize="off" spellcheck="false"></label>
    <button class="ip" type="submit" style="border:0;cursor:pointer">${t("lg.get")}</button></form><p class="muted" id="lm"></p><div id="lc"></div></div></div>`;
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const nick = $("#ln").value.trim(), msg = $("#lm");
    msg.textContent = "";
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) { msg.textContent = t("lg.err.nick"); return; }
    try {
      const r = await post("/login/start", { nick });
      $("#lc").innerHTML = `<p>${t("lg.step")}</p><div class="codebox"><code class="big" id="lcc">/site ${r.code}</code><button class="btn2" id="lcp" type="button">${t("cl.copyJoin")}</button></div><p class="muted" id="ls">${t("lg.wait")}</p>`;
      $("#lcp").onclick = () => copy(`/site ${r.code}`);
      const t0 = Date.now();
      clearInterval(timer);
      timer = setInterval(async () => {
        if (!document.body.contains($("#ls"))) { clearInterval(timer); return; }
        try {
          const p = await get("/login/poll?id=" + r.id, { fresh: true });
          if (p.status === "ok") { clearInterval(timer); setToken(p.token); forgetMe(); await refreshAccount(); login(); }
          else if (p.status === "expired" || Date.now() - t0 > 305000) { clearInterval(timer); $("#ls").textContent = t("lg.expired"); }
        } catch {}
      }, 2500);
    } catch (e2) { msg.textContent = e2.status === 429 ? t("lg.err.many") : e2.code === "bad nick" ? t("lg.err.nick") : t("lg.err.net"); }
  };
}

export async function refreshAccount() {
  const a = $("#acc"); if (!a) return;
  const u = await me();
  a.textContent = u ? (u.display || u.nick) : t("lg.login");
  a.classList.toggle("on", !!u);
}
