import { LANGS, detect, setLang, applyStatic, t } from "./i18n.js";
import { route, setNotFound, onRoute, match, start, go } from "./router.js";
import { $, copy, dropdown } from "./ui.js";
import { initMotion } from "./motion.js";
const SUN = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
const MOON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`;
import home from "./pages/home.js";
import rating from "./pages/rating.js";
import player from "./pages/player.js";
import season from "./pages/season.js";
import matchPage from "./pages/match.js";
import login, { refreshAccount } from "./pages/login.js";
import profile from "./pages/profile.js";
import clubs from "./pages/clubs.js";
import club from "./pages/club.js";
import compare from "./pages/compare.js";
import tournament from "./pages/tournament.js";
import cosmetics from "./pages/cosmetics.js";
import { auth, regs, shop, career, payOk, payFail } from "./pages/info.js";
import { howto, status, rules, privacy, notFound } from "./pages/static.js";

route("/", home);
route("/rating", rating);
route("/player/:name", player);
route("/season", season);
route("/how-to-play", howto);
route("/match/:id", matchPage);
route("/status", status);
route("/rules", regs);
route("/clubs", clubs);
route("/compare", compare);
route("/tournament", tournament);
route("/compare/:a/:b", compare);
route("/club/:tag", club);
route("/auth", auth);
route("/regulations", regs);
route("/shop", shop);
route("/cosmetics", cosmetics);
route("/career", career);
route("/login", login);
route("/profile", profile);
route("/payments/success", payOk);
route("/payments/fail", payFail);
route("/privacy", privacy);
setNotFound(notFound);

function highlight() {
  document.querySelectorAll("#nav a").forEach(a => {
    const h = a.getAttribute("href");
    const on = h === "/" ? location.pathname === "/" : location.pathname.startsWith(h);
    a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
}

// у каких страниц в шапке своя сцена: /img/scene/<имя>.webp
const SCENES = { rating: "rating", season: "season", tournament: "season", clubs: "clubs", shop: "shop", cosmetics: "cosmetics", "how-to-play": "how", auth: "how", login: "how",
  compare: "duel", match: "duel", status: "island", rules: "island", regulations: "island", privacy: "island", profile: "island" };

async function render() {
  const { handler, params } = match(location.pathname);
  const page = location.pathname.split("/")[1];
  document.body.dataset.scene = page ? SCENES[page] || "" : "home";
  highlight();
  window.scrollTo(0, 0);
  try { await handler(params); } catch (e) { console.error(e); }
  const v = $("#view"); v.focus({ preventScroll: true });
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Смена темы: круг цвета новой темы расходится от кнопки, на финише тема включается и круг растворяется.
function swapTheme(next, origin) {
  const root = document.documentElement;
  if (calm() || !Element.prototype.animate) { theme(next); return; }
  const prev = root.dataset.theme;
  root.dataset.theme = next;
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim() || (next === "dark" ? "#0d0a11" : "#f3efed");
  root.dataset.theme = prev;
  const { x, y } = origin, w = innerWidth, h = innerHeight;
  const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4;
  const ov = document.createElement("div");
  ov.setAttribute("aria-hidden", "true");
  ov.style.cssText = `position:fixed;inset:0;z-index:99999;pointer-events:none;background:${bg};clip-path:circle(0px at ${x}px ${y}px)`;
  document.body.appendChild(ov);
  const grow = ov.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
  grow.onfinish = () => {
    theme(next);
    const fade = ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" });
    fade.onfinish = () => ov.remove();
  };
}

// Смена языка: страница плавно гаснет, обновляется и проявляется.
async function swapLang(update) {
  if (calm() || !Element.prototype.animate) { await update(); return; }
  const out = document.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" });
  await out.finished;
  await update();
  const back = document.body.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "ease-out" });
  out.cancel();
  await back.finished.catch(() => {});
}

// Вопросы и ответы: плавное раскрытие и сворачивание
document.addEventListener("click", (e) => {
  const sm = e.target.closest(".faq summary");
  if (!sm || calm() || !Element.prototype.animate) return;
  e.preventDefault();
  const d = sm.parentElement;
  if (d._busy) return;
  d._busy = true;
  const opening = !d.open;
  d.style.overflow = "hidden"; d.style.boxSizing = "border-box";
  let from, to;
  if (opening) { from = d.offsetHeight; d.open = true; to = d.offsetHeight; }
  else { from = d.offsetHeight; d.open = false; to = d.offsetHeight; d.open = true; }
  const a = d.animate({ height: [from + "px", to + "px"] }, { duration: 280, easing: "cubic-bezier(.3,.7,.2,1)" });
  d.classList.toggle("closing", !opening);
  a.onfinish = a.oncancel = () => { d.open = opening; d.classList.remove("closing"); d.style.overflow = d.style.boxSizing = ""; d._busy = false; };
});

function theme(set) {
  const cur = set || document.documentElement.dataset.theme || "dark";
  document.documentElement.dataset.theme = cur;
  document.querySelector('meta[name="theme-color"]').content = cur === "dark" ? "#0d0a11" : "#f3efed";
  try { localStorage.setItem("theme", cur); } catch {}
  $("#theme").innerHTML = cur === "dark" ? SUN : MOON;
}

(async function boot() {
  let saved = "dark";
  try { saved = localStorage.getItem("theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); } catch {}
  await setLang(detect());
  const mkLang = () => dropdown($("#lang"), Object.entries(LANGS).map(([v, label]) => ({ v, label })), detect(), async (v) => { swapLang(async () => { await setLang(v); applyStatic(); refreshAccount(); mkLang(); await render(); }); }, true);
  mkLang();
  $("#theme").onclick = (e) => {
    const b = e.currentTarget, r = b.getBoundingClientRect();
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    b.classList.remove("spin"); void b.offsetWidth; b.classList.add("spin");
    swapTheme(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  $("#hs").onsubmit = (e) => { e.preventDefault(); const v = $("#hq").value.trim(); if (v) { go("/player/" + encodeURIComponent(v)); $("#hq").value = ""; } };
  $("#fip").onclick = () => copy("w-smp.in");
  theme(saved);
  applyStatic();
  refreshAccount();
  initMotion();
  onRoute(render);
  start();
})();
