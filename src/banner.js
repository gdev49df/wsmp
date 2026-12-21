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
      const W = 1500, H = 300, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const k = Math.max(W / bmp.width, H / bmp.height), w = bmp.width * k, h = bmp.height * k;
      cv.getContext("2d").drawImage(bmp, (W - w) / 2, (H - h) / 2, w, h);
      let blob, q = 0.88;
      do { blob = await new Promise(r => cv.toBlob(r, "image/jpeg", q)); q -= 0.1; } while (blob && blob.size > 380 * 1024 && q > 0.3);
      const r = await fetch(apiBase + "/banner", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + token() }, body: blob });
      if (!r.ok) throw new Error(String(r.status));
      show();
      toast(t("pf.bn.ok"));
    } catch { toast(t("pf.bn.err")); }
    $("#bnset").disabled = false;
  };
  $("#bnrm").onclick = async () => {
    try { await post("/banner/remove", {}, true); const i = $("#bnimg"); if (i) i.remove(); bg.classList.remove("has-bn"); toast(t("pf.bn.rmok")); }
    catch { toast(t("pf.bn.err")); }
  };
}
