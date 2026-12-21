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
route("/club/:tag", club);
route("/auth", auth);
route("/regulations", regs);
route("/shop", shop);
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

async function render() {
  const { handler, params } = match(location.pathname);
  highlight();
  window.scrollTo(0, 0);
  try { await handler(params); } catch (e) { console.error(e); }
  const v = $("#view"); v.focus({ preventScroll: true });
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// плавная смена: View Transitions, если браузер умеет, иначе мягкое проявление
function swap(update, origin) {
  const root = document.documentElement;
  // «уменьшить движение»: без полёта и круга, только мягкая смена цвета
  if (!calm() && document.startViewTransition) {
    if (origin) { root.style.setProperty("--tx", origin.x + "px"); root.style.setProperty("--ty", origin.y + "px"); }
    root.classList.add(origin ? "vt-theme" : "vt-lang");
    const vt = document.startViewTransition(update);
    vt.finished.finally(() => root.classList.remove("vt-theme", "vt-lang"));
  } else {
    root.classList.add("tt");
    update();
    setTimeout(() => root.classList.remove("tt"), 500);
  }
}

function theme(set) {
  const cur = set || document.documentElement.dataset.theme || "dark";
  document.documentElement.dataset.theme = cur;
  document.querySelector('meta[name="theme-color"]').content = cur === "dark" ? "#1f1f1f" : "#ffffff";
  try { localStorage.setItem("theme", cur); } catch {}
  $("#theme").innerHTML = cur === "dark" ? SUN : MOON;
}

(async function boot() {
  let saved = "dark";
  try { saved = localStorage.getItem("theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); } catch {}
  await setLang(detect());
  const mkLang = () => dropdown($("#lang"), Object.entries(LANGS).map(([v, label]) => ({ v, label })), detect(), async (v) => { swap(async () => { await setLang(v); applyStatic(); refreshAccount(); mkLang(); await render(); }); }, true);
  mkLang();
  $("#theme").onclick = (e) => {
    const b = e.currentTarget, r = b.getBoundingClientRect();
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    b.classList.remove("spin"); void b.offsetWidth; b.classList.add("spin");
    swap(() => theme(next), { x: r.left + r.width / 2, y: r.top + r.height / 2 });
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
