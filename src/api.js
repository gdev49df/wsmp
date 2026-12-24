// Единая точка работы с API: таймаут, повтор, кэш, «устаревшие» данные при сбое.
const API = (window.WSMP_API || "https://api.w-smp.in").replace(/\/$/, "");
const cache = new Map();
const TTL = 15000;

export const apiBase = API;

async function fetchJson(path, tries = 2) {
  let err;
  for (let i = 0; i < tries; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(API + path, { signal: ctl.signal });
      if (r.status === 404) { const e = new Error("404"); e.status = 404; throw e; }
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } catch (e) {
      err = e;
      if (e.status === 404) break;
    } finally { clearTimeout(timer); }
  }
  throw err;
}

export async function get(path, { fresh = false } = {}) {
  const hit = cache.get(path);
  if (hit && !fresh && Date.now() - hit.t < TTL) return hit.v;
  try {
    const v = await fetchJson(path);
    cache.set(path, { t: Date.now(), v });
    return v;
  } catch (e) {
    if (hit && e.status !== 404) return hit.v; // сервер недоступен: показываем последние известные данные
    throw e;
  }
}

// ---- сессия: вход без пароля через код, подтверждаемый в игре ----
const TK = "wsmp.token";
export const token = () => { try { return localStorage.getItem(TK) || ""; } catch { return ""; } };
export const setToken = (v) => { try { v ? localStorage.setItem(TK, v) : localStorage.removeItem(TK); } catch {} };

export async function post(path, body, auth = false) {
  const h = { "Content-Type": "application/json" };
  if (auth && token()) h.Authorization = "Bearer " + token();
  const r = await fetch(API + path, { method: "POST", headers: h, body: JSON.stringify(body || {}) });
  let d = {}; try { d = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(d.error || String(r.status)); e.status = r.status; e.code = d.error; throw e; }
  return d;
}

let meCache;
export async function me(force = false) {
  if (!token()) return null;
  if (meCache && !force) return meCache;
  try {
    const r = await fetch(API + "/api/me", { headers: { Authorization: "Bearer " + token() } });
    if (r.status === 401) { setToken(""); return null; }
    if (!r.ok) return null;
    return (meCache = await r.json());
  } catch { return null; }
}
/** Личные данные по токену; при сбое пусто: страница обойдётся без них. */
export async function mine(path) {
  try {
    const r = await fetch(API + path, { headers: { Authorization: "Bearer " + token() }, cache: "no-store" });
    return r.ok ? await r.json() : {};
  } catch { return {}; }
}
export function forgetMe() { meCache = undefined; }
