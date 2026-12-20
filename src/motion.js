// Анимации: появление страницы по очереди, появление блоков при прокрутке, тень шапки
export function initMotion() {
  const view = document.getElementById("view");
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }) : null;
  let queued = false;
  const run = () => {
    queued = false;
    const vh = innerHeight; let n = 0;
    [...view.children].forEach(el => {
      if (el.dataset.m) return;
      el.dataset.m = "1";
      if (!io || el.getBoundingClientRect().top < vh * 0.9) { el.classList.add("enter"); el.style.setProperty("--d", (n++ * 70) + "ms"); }
      else { el.classList.add("rv"); io.observe(el); }
    });
  };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } }).observe(view, { childList: true });
  run();
  const hd = document.querySelector("header");
  const sc = () => hd.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", sc, { passive: true }); sc();
}
