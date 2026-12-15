// Kart teslimi: kartın kendi ürün görseli, kaydırma ilerlemesine göre hero çerçevesinden kart yuvasına taşınır (FLIP).
// Tek öğe, yalnızca transform; kaydırma kesilmez. Azaltılmış harekette veya eksik öğede hiçbir şey yapılmaz.
(() => {
  const root = document.querySelector("[data-teslim]");
  if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = root.querySelector("[data-teslim-baslangic] .teslim__sabit");
  const card = root.querySelector("[data-teslim-hedef]");
  const img = card && card.querySelector(".pcard__media img");
  if (!start || !img) return;
  root.dataset.teslim = "acik";
  let g = null, raf = 0;
  const doc = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const olc = () => {
    img.style.transform = "none";
    const a = doc(start), b = doc(img);
    g = { dx: a.x - b.x, dy: a.y - b.y, k: a.w / b.w, s0: Math.max(0, a.y - innerHeight * 0.25), s1: Math.max(1, b.y - innerHeight * 0.55) };
    ciz();
  };
  const ciz = () => {
    raf = 0;
    if (!g) return;
    const t = Math.min(1, Math.max(0, (scrollY - g.s0) / Math.max(1, g.s1 - g.s0)));
    const p = t * t * (3 - 2 * t); // smoothstep
    const q = 1 - p;
    img.style.transform = `translate3d(${g.dx * q}px,${g.dy * q}px,0) scale(${1 + (g.k - 1) * q})`;
    root.style.setProperty("--teslim-govde", Math.max(0, (p - 0.8) / 0.2).toFixed(3));
    root.dataset.teslimIlerleme = p.toFixed(3);
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(ciz); }, { passive: true });
  addEventListener("resize", () => requestAnimationFrame(olc));
  if (img.complete) olc(); else img.addEventListener("load", olc, { once: true });
  document.fonts && document.fonts.ready.then(olc);
})();
