import { post, me, setToken, forgetMe } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, setMeta } from "../ui.js";
import { go } from "../router.js";

let mode = "in";

export default async function login() {
  setMeta(t("lg.title"));
  if (await me(true)) { go("/profile", true); return; }
  const up = mode === "up";
  $("#view").innerHTML = `<div class="title"><h1>${t("lg.title")}</h1><div class="seg" id="lm"><a data-m="in" class="${up ? "" : "on"}">${t("lg.tab.in")}</a><a data-m="up" class="${up ? "on" : ""}">${t("lg.tab.up")}</a></div></div>
    <div class="panel"><div class="pad"><p class="muted">${t(up ? "lg.sub.up" : "lg.sub.in")}</p>
    <form id="lf" class="aform" autocomplete="on">
      <label class="csearch"><input id="lu" name="username" maxlength="20" placeholder="${esc(t("lg.user"))}" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
      <label class="csearch"><input id="lp" name="password" type="password" maxlength="72" placeholder="${esc(t("lg.pass"))}" autocomplete="${up ? "new-password" : "current-password"}"></label>
      <button class="ip" type="submit" style="border:0;cursor:pointer">${t(up ? "lg.reg" : "lg.login")}</button>
    </form><p class="muted" id="lmsg" role="alert"></p></div></div>`;
  document.querySelectorAll("#lm a").forEach(a => { a.onclick = () => { mode = a.dataset.m; login(); }; });
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const msg = $("#lmsg"), user = $("#lu").value.trim(), pass = $("#lp").value;
    msg.textContent = "";
    if (!/^[A-Za-z0-9_]{3,20}$/.test(user)) { msg.textContent = t("lg.err.login"); return; }
    if (up && pass.length < 8) { msg.textContent = t("lg.err.pass"); return; }
    if (!pass) { msg.textContent = t("lg.err.bad"); return; }
    const btn = $("#lf button"); btn.disabled = true;
    try {
      const r = await post(up ? "/auth/register" : "/auth/login", { login: user, password: pass });
      setToken(r.token); forgetMe(); await refreshAccount(); go("/profile");
    } catch (err) {
      btn.disabled = false;
      msg.textContent = err.code === "login taken" ? t("lg.err.taken") : err.code === "bad credentials" ? t("lg.err.bad")
        : err.code === "bad login" ? t("lg.err.login") : err.code === "bad password" ? t("lg.err.pass")
        : err.status === 429 ? t("lg.err.many") : t("lg.err.net");
    }
  };
}

export async function refreshAccount() {
  const a = $("#acc"); if (!a) return;
  const u = await me();
  a.textContent = u ? (u.display || u.login) : t("lg.login");
  a.classList.toggle("on", !!u);
  a.setAttribute("href", u ? "/profile" : "/login");
}
