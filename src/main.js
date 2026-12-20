import { LANGS, detect, setLang, applyStatic, t } from "./i18n.js";
import { route, setNotFound, onRoute, match, start, go } from "./router.js";
import { $, copy } from "./ui.js";
import home from "./pages/home.js";
import rating from "./pages/rating.js";
import player from "./pages/player.js";
import season from "./pages/season.js";
import matchPage from "./pages/match.js";
import { howto, status, rules, privacy, notFound } from "./pages/static.js";

route("/", home);
route("/rating", rating);
route("/player/:name", player);
route("/season", season);
route("/how-to-play", howto);
route("/match/:id", matchPage);
route("/status", status);
route("/rules", rules);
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

function theme(set) {
  const cur = set || document.documentElement.dataset.theme || "dark";
  document.documentElement.dataset.theme = cur;
  document.querySelector('meta[name="theme-color"]').content = cur === "dark" ? "#1f1f1f" : "#ffffff";
  try { localStorage.setItem("theme", cur); } catch {}
  $("#theme").textContent = cur === "dark" ? "☀" : "☾";
}

(async function boot() {
  let saved = "dark";
  try { saved = localStorage.getItem("theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); } catch {}
  await setLang(detect());
  const sel = $("#lang");
  sel.innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
  sel.value = detect();
  sel.onchange = async () => { await setLang(sel.value); applyStatic(); render(); };
  $("#theme").onclick = () => theme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("#hs").onsubmit = (e) => { e.preventDefault(); const v = $("#hq").value.trim(); if (v) { go("/player/" + encodeURIComponent(v)); $("#hq").value = ""; } };
  $("#fip").onclick = () => copy("w-smp.in");
  theme(saved);
  applyStatic();
  onRoute(render);
  start();
})();
