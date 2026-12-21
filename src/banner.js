import { post, token, apiBase } from "./api.js";
import { t } from "./i18n.js";
import { $, enc, toast } from "./ui.js";

// ---- свой баннер: картинка ужимается в браузере до JPEG 1500x300 и уходит на сервер ----
export function bannerTools(u) {
  const bg = $("#bnbg");
  if (!bg) return;
  const key = u.nick.toLowerCase();
  const ic = {
    cam: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };
  bg.insertAdjacentHTML("beforeend", `<div class="bnact"><button type="button" class="bnb" id="bnset" title="${t("pf.bn.set")}" aria-label="${t("pf.bn.set")}">${ic.cam}</button><button type="button" class="bnb" id="bnrm" title="${t("pf.bn.rm")}" aria-label="${t("pf.bn.rm")}" hidden>${ic.x}</button><input type="file" id="bnfile" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>`);
  const sync = () => { $("#bnrm").hidden = !bg.classList.contains("has-bn"); };
  sync();
  new MutationObserver(sync).observe(bg, { attributes: true, attributeFilter: ["class"] });
  const show = () => {
    let img = $("#bnimg");
    if (!img) { img = document.createElement("img"); img.className = "bnimg"; img.id = "bnimg"; img.alt = ""; img.onload = () => bg.classList.add("has-bn"); bg.prepend(img); }
    img.src = `${apiBase}/banner/${enc(key)}.jpg?v=${Date.now()}`;
  };
  $("#bnset").onclick = () => $("#bnfile").click();
  $("#bnfile").onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    $("#bnset").disabled = true;
    try {
      const bmp = await createImageBitmap(f);
      const cv = await editor(bmp);
      if (cv) {
        let blob, q = 0.88;
        do { blob = await new Promise(r => cv.toBlob(r, "image/jpeg", q)); q -= 0.1; } while (blob && blob.size > 380 * 1024 && q > 0.3);
        const r = await fetch(apiBase + "/banner", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + token() }, body: blob });
        if (!r.ok) throw new Error(String(r.status));
        show();
        toast(t("pf.bn.ok"));
      }
    } catch { toast(t("pf.bn.err")); }
    $("#bnset").disabled = false;
  };
  $("#bnrm").onclick = async () => {
    try { await post("/banner/remove", {}, true); const i = $("#bnimg"); if (i) i.remove(); bg.classList.remove("has-bn"); toast(t("pf.bn.rmok")); }
    catch { toast(t("pf.bn.err")); }
  };
}

// ---- редактор: двигать и приближать картинку в рамке 5:1, на выходе готовый холст 1500x300 ----
function editor(bmp) {
  return new Promise((resolve) => {
    const ov = document.createElement("div");
    ov.className = "bned-ov";
    ov.innerHTML = `<div class="bned" role="dialog" aria-modal="true"><div class="bned-h">${t("pf.bn.set")}</div>
      <canvas class="bned-cv"></canvas><p class="muted bned-hint">${t("pf.bn.hint")}</p>
      <label class="bned-z"><span>${t("pf.bn.zoom")}</span><input type="range" min="1" max="3" step="0.01" value="1"></label>
      <div class="bned-b"><button type="button" class="btn2" data-x>${t("pf.bn.cancel")}</button><button type="button" class="ip" data-ok style="border:0;cursor:pointer">${t("pf.bn.save")}</button></div></div>`;
    document.body.appendChild(ov);
    const cv = ov.querySelector("canvas"), rng = ov.querySelector("input");
    const FW = Math.min(560, window.innerWidth - 48), FH = FW / 5, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = FW + "px"; cv.style.height = FH + "px"; cv.width = FW * dpr; cv.height = FH * dpr;
    const base = Math.max(FW / bmp.width, FH / bmp.height);
    let zoom = 1, ox = (FW - bmp.width * base) / 2, oy = (FH - bmp.height * base) / 2;
    const clamp = () => {
      const w = bmp.width * base * zoom, h = bmp.height * base * zoom;
      ox = Math.min(0, Math.max(FW - w, ox)); oy = Math.min(0, Math.max(FH - h, oy));
    };
    const draw = (ctx, k) => { const sc = base * zoom * k; ctx.drawImage(bmp, ox * k, oy * k, bmp.width * sc, bmp.height * sc); };
    const paint = () => {
      clamp();
      const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      draw(c, dpr);
    };
    const setZoom = (z) => {
      z = Math.min(3, Math.max(1, z));
      const cx = (FW / 2 - ox) / (base * zoom), cy = (FH / 2 - oy) / (base * zoom);
      zoom = z; ox = FW / 2 - cx * base * zoom; oy = FH / 2 - cy * base * zoom; rng.value = z; paint();
    };
    let drag = null;
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, ox, oy }; cv.classList.add("grab"); };
    cv.onpointermove = (e) => { if (!drag) return; ox = drag.ox + e.clientX - drag.x; oy = drag.oy + e.clientY - drag.y; paint(); };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; cv.classList.remove("grab"); };
    cv.onwheel = (e) => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 0.92)); };
    rng.oninput = () => setZoom(parseFloat(rng.value));
    const close = (v) => { document.removeEventListener("keydown", key); ov.remove(); resolve(v); };
    const key = (e) => { if (e.key === "Escape") close(null); };
    document.addEventListener("keydown", key);
    ov.onclick = (e) => { if (e.target === ov) close(null); };
    ov.querySelector("[data-x]").onclick = () => close(null);
    ov.querySelector("[data-ok]").onclick = () => {
      const out = document.createElement("canvas"); out.width = 1500; out.height = 300;
      clamp(); draw(out.getContext("2d"), 1500 / FW);
      close(out);
    };
    paint();
  });
}
