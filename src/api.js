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
