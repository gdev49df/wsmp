import en from "./i18n/en.js";

export const LANGS = {
  ru: "Русский", en: "English", fr: "Français", de: "Deutsch", es: "Español", bg: "Български", zh: "中文", ar: "العربية",
};
const RTL = new Set(["ar"]);
let dict = en, fallback = en, current = "en";

export const lang = () => current;
export const locale = () => ({ ru: "ru-RU", en: "en-GB", fr: "fr-FR", de: "de-DE", es: "es-ES", bg: "bg-BG", zh: "zh-CN", ar: "ar" }[current] || "en-GB");

export function detect() {
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch {}
  if (saved && LANGS[saved]) return saved;
  const nav = (navigator.language || "ru").slice(0, 2).toLowerCase();
  return LANGS[nav] ? nav : "ru";
}

export async function setLang(l) {
  if (!LANGS[l]) l = "ru";
  dict = l === "en" ? en : (await import(`./i18n/${l}.js`)).default;
  current = l;
  document.documentElement.lang = l;
  document.documentElement.dir = RTL.has(l) ? "rtl" : "ltr";
  try { localStorage.setItem("lang", l); } catch {}
}

export function t(key, params) {
  let s = dict[key] ?? fallback[key] ?? key;
  if (params) for (const k in params) s = s.replaceAll(`{${k}}`, params[k]);
  return s;
}

// переводит статические элементы index.html
export function applyStatic() {
  document.querySelectorAll("[data-i]").forEach(e => { e.textContent = t(e.dataset.i); });
  document.querySelectorAll("[data-i-ph]").forEach(e => { e.placeholder = t(e.dataset.iPh); });
  document.querySelectorAll("[data-i-label]").forEach(e => { e.setAttribute("aria-label", t(e.dataset.iLabel)); e.title = t(e.dataset.iLabel); });
}
