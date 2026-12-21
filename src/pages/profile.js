import { me, token, setToken, post, forgetMe } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, enc, head, setMeta } from "../ui.js";
import { refreshAccount } from "./login.js";
import { go } from "../router.js";

export default async function profile() {
  setMeta(t("pf.title"));
  const u = await me(true);
  if (!u) { go("/login", true); return; }
  const p = u.player, name = u.display || u.nick;
  const stats = p
    ? `<div class="cards"><div class="sc o"><small>Elo</small><b class="num">${p.elo}</b></div><div class="sc"><small>${t("pf.rank")}</small><b class="num">#${p.rank}</b></div><div class="sc"><small>${t("pf.level")}</small><b class="num">${p.level}</b></div><div class="sc"><small>${t("p.winrate")}</small><b class="num">${p.winRate}%</b></div></div>`
    : `<p class="muted">${t("pf.none")}</p>`;
  $("#view").innerHTML = `<div class="title"><h1>${t("pf.title")}</h1></div>
    <div class="panel"><div class="pad"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><img src="${head(u.nick, 64)}" width="64" height="64" alt="" style="border-radius:12px;image-rendering:pixelated">
      <div><b style="font-size:22px">${esc(name)}</b><div class="muted">${t("pf.mc")}: ${esc(u.nick)}${u.display && u.display !== u.nick ? ` · ${t("pf.site")}: ${esc(u.display)}` : ""}</div></div></div>
      <div style="margin-top:20px">${stats}</div>
      <div class="acts" style="margin-top:20px">${p ? `<a class="ip" href="/player/${enc(name)}" data-link style="text-decoration:none">${t("pf.public")}</a>` : ""}<a class="${p ? "btn2" : "ip"}" href="/shop" data-link style="text-decoration:none">${t("nav.shop")}</a><button class="btn2" id="lo">${t("lg.out")}</button></div></div></div>`;
  $("#lo").onclick = async () => { try { await post("/logout", {}, true); } catch {} setToken(""); forgetMe(); await refreshAccount(); go("/login"); };
}
