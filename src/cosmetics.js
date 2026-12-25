// Карточки косметики: одинаковые в профиле, в коллекции и на странице всей косметики.
// Список вещей приходит с сервера, поэтому новое из игры появляется само; без картинки рисуется запасная из цветов вещи.
import { t } from "./i18n.js";
import { esc, enc, fmt } from "./ui.js";

const COLOR = /^#[0-9a-f]{6}$/i;
const BOW = ["#ff3b30", "#ff9500", "#ffd60a", "#34c759", "#32ade6", "#5e7bff", "#af52de"];
// последние четыре - прежние разделы: их ещё присылает сервер со старой версией W-Cosmetics
export const CATS = ["title", "shot", "kill", "hat", "join", "win", "trail", "aura", "color"], RARE = ["common", "rare", "epic", "legendary"];

/** Название раздела. «cs.title» занято заголовком страницы, поэтому у титула свой ключ. */
export const catName = (c) => t(c === "title" ? "cs.tag" : "cs." + c);

const list = (colors) => {
  const c = colors?.[0] === "rainbow" ? BOW : (colors || []).filter(x => COLOR.test(x));
  return c.length > 1 ? c : [c[0] || "#ff7a00", c[0] || "#ff7a00"];
};
const paint = (colors) => `linear-gradient(90deg,${list(colors).join(",")})`;

/** o: nick - чей ник показать для цвета ника, small - без подписи о цене, worn - надето сейчас. */
export function card(c, o = {}) {
  const r = RARE.includes(c.rarity) ? c.rarity : "common", g = paint(c.colors), two = list(c.colors);
  const art = c.cat === "color" || c.cat === "join" ? `<div class="cz-nick"><span class="cz-paint" style="background-image:${g}">${esc(c.cat === "color" ? o.nick || "Nickname" : c.name)}</span></div>`
    : `<img src="/img/cosmetics/${enc(c.cat)}-${enc(c.id)}.webp?v=3" alt="" width="480" height="360" loading="lazy" ${c.cat === "kill" ? `data-live="/img/cosmetics/live/${enc(c.cat)}-${enc(c.id)}.mp4?v=4"` : ""} onerror="this.parentNode.classList.add('noimg');this.remove()">`;
  return `<article class="cz r-${r}"><div class="cz-art" style="--c1:${two[0]};--c2:${two[two.length - 1]}">${art}<span class="cz-r">${t("cs.r." + r)}</span>${o.worn ? `<span class="cz-w">${t("cs.worn")}</span>` : ""}</div>
    <div class="cz-b"><small>${catName(c.cat)}</small><b class="cz-paint" style="background-image:${g}">${esc(c.name)}</b>${o.price && c.quest ? `<span class="cz-q">${esc(c.quest)}</span>` : o.price ? `<span class="cz-p num">${fmt(c.price)} ${t("sh.coinsW")}</span>` : ""}</div></article>`;
}

let seen;
/** Поверх картинки включается короткое видео, когда карточка на экране, и убирается за его пределами. Если движение отключено в системе, остаются картинки. */
export function live(root) {
  if (!root || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  seen ||= new IntersectionObserver((list) => list.forEach(({ target: i, isIntersecting: on }) => {
    const old = i.parentNode?.querySelector("video");
    if (!on) { if (old) { old.pause(); old.removeAttribute("src"); old.load(); old.remove(); } return; }
    if (old || !i.parentNode) return;
    const v = document.createElement("video");
    v.muted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.disablePictureInPicture = true;
    v.onplaying = () => v.classList.add("on");
    v.onerror = () => v.remove();                 // нет видео - остаётся обычная картинка
    v.src = i.dataset.live; i.after(v); v.play().catch(() => v.remove());
  }), { rootMargin: "60px" });
  root.querySelectorAll("img[data-live]").forEach(i => seen.observe(i));
}

/** Самое редкое вперёд. */
export const byRarity = (a, b) => RARE.indexOf(b.rarity) - RARE.indexOf(a.rarity) || (b.price || 0) - (a.price || 0);
