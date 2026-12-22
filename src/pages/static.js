import { get } from "../api.js";
import { t } from "../i18n.js";
import { $, esc, fmt, loading, setMeta } from "../ui.js";

const guide = (title, pre, n) => `<div class="panel"><h2>${t(title)}</h2><div class="pad"><ul class="prose">${[...Array(n)].map((_, i) => `<li>${fmt(t(pre + (i + 1)))}</li>`).join("")}</ul></div></div>`;

export async function howto() {
  setMeta(t("h.title"));
  let ip = "w-smp.in";
  try { ip = (await get("/api/overview")).server?.ip || ip; } catch {}
  const cmds = ["queue", "duel", "party", "spectate", "season", "top"];
  $("#view").innerHTML = `<div class="title"><h1>${t("h.title")}</h1><p>${t("h.sub")}</p></div>
    <div class="steps">${[1, 2, 3].map(i => `<div class="step"><b>${i}</b><p>${fmt(t("h.c" + i, { ip: "\u0001" })).replace("\u0001", `<code>${esc(ip)}</code>`)}</p></div>`).join("")}</div>
    <div class="panel"><h2>${t("h.cmd")}</h2><table><tbody>${cmds.map(c => `<tr><td><code>/${c}</code></td><td class="muted">${fmt(t("cmd." + c))}</td></tr>`).join("")}</tbody></table></div>
    ${guide("gd.queue", "gd.q", 5)}${guide("gd.elo", "gd.e", 6)}${guide("gd.match", "gd.m", 5)}
    <div class="acts" style="margin:0 0 20px"><a class="btn2" href="/regulations" data-link style="text-decoration:none">${t("gd.rules")}</a></div>
    <div class="panel"><h2>${t("h.faq")}</h2><div class="faq">${[1, 2, 3].map(i => `<details><summary>${t("q" + i)}</summary><p class="muted">${t("a" + i)}</p></details>`).join("")}</div></div>`;
}

export async function status() {
  setMeta(t("st.title"));
  $("#view").innerHTML = loading();
  let o = null;
  try { o = await get("/api/overview", { fresh: true }); } catch {}
  const max = o?.server?.max || 0, on = o?.online ?? 0;
  const pct = max ? Math.min(100, Math.round(on / max * 100)) : 0;
  const tps = Number(o?.server?.tps);
  const tcls = !isFinite(tps) ? "" : tps >= 19 ? "ok" : tps >= 15 ? "mid" : "bad";
  const small = ([["st.version", o?.server?.version || "—"], ["st.queue", o?.inQueue ?? "—"], ["st.live", o?.activeMatches ?? "—"]])
    .map(([k, v]) => `<div class="sc"><small>${t(k)}</small><b>${esc(v)}</b></div>`).join("");
  $("#view").innerHTML = `<div class="title"><h1>${t("st.title")}</h1><p>${t("st.sub")}</p>
    <span class="pill ${o ? "up" : "down"}" style="margin-inline-start:auto"><i class="dot"></i>${o ? t("st.ok") : t("st.down")}</span></div>
    ${o ? `<div class="stg"><div class="sc stip"><small>${t("st.address")}</small><b dir="ltr">${esc(o.server?.ip || "w-smp.in")}</b></div>
      <div class="sc stbig"><small>${t("st.online")}</small><b class="num">${on}${max ? `<em> / ${max}</em>` : ""}</b>${max ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ""}</div>
      <div class="sc"><small>${t("st.tps")}</small><b class="num tps ${tcls}">${isFinite(tps) ? tps : "—"}</b></div>${small}</div>`
    : `<div class="panel"><div class="empty">${t("ui.err.text")}</div></div>`}`;
}

const list = (pre, n) => `<div class="panel"><div class="pad"><ul class="prose">${[...Array(n)].map((_, i) => `<li>${t(`${pre}.${i + 1}`)}</li>`).join("")}</ul></div></div>`;
export function rules() { setMeta(t("ru.title")); $("#view").innerHTML = `<div class="title"><h1>${t("ru.title")}</h1></div>${list("ru", 5)}`; }
export function privacy() { setMeta(t("pr.title")); $("#view").innerHTML = `<div class="title"><h1>${t("pr.title")}</h1></div>${list("pr", 4)}`; }
export function notFound() {
  setMeta(t("nf.title"));
  $("#view").innerHTML = `<section class="nf"><div class="nfn" aria-hidden="true">404</div>
    <div class="nft"><h1>${t("nf.title")}</h1><p class="muted">${t("nf.text")}</p>
    <div class="acts"><a class="ip" href="/" data-link style="text-decoration:none">${t("nf.home")}</a><a class="btn2" href="/rating" data-link style="text-decoration:none">${t("nav.rating")}</a></div></div></section>`;
}
