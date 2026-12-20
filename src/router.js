// Роутер по путям (History API). На GitHub Pages 404.html — копия index.html.
const routes = [];
let notFound = null;

export const route = (pattern, handler) => routes.push([pattern, handler]);
export const setNotFound = (h) => { notFound = h; };

export function match(path) {
  for (const [pattern, handler] of routes) {
    const names = [];
    const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, n) => { names.push(n); return "([^/]+)"; }) + "/?$");
    const m = path.match(re);
    if (m) {
      const params = {};
      names.forEach((n, i) => { params[n] = decodeURIComponent(m[i + 1]); });
      return { handler, params };
    }
  }
  return { handler: notFound, params: {} };
}

let onChange = () => {};
export const onRoute = (fn) => { onChange = fn; };

export function go(url, replace = false) {
  if (url === location.pathname + location.search) { onChange(); return; }
  history[replace ? "replaceState" : "pushState"]({}, "", url);
  onChange();
}

export function start() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[data-link]");
    if (!a || a.target === "_blank") return;
    e.preventDefault();
    go(a.getAttribute("href"));
  });
  window.addEventListener("popstate", () => onChange());
  // старые ссылки вида /#/player/Ник
  if (location.hash.startsWith("#/")) history.replaceState({}, "", location.hash.slice(1));
  onChange();
}
