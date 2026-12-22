// Sepet paneli: parmakla sağa çekip kapatma (22 Aralık 2026, Apple Design ilkeleri). Ayrı dosyadır
// (assets/sepet-cek.js?v=<özet>): sayfalar arasında önbellekten gelir, sayfa boyutunu büyütmez.
// Panel parmağa 1:1 eşlik eder, sola kenarda direnir; bırakınca hız ileri taşınır ve panel tahmin edilen yere göre
// kapanır ya da o anki konumdan yerine döner. Dönüş sürerken yeniden tutulursa olduğu yerden yakalanır.
(function () {
  var kok = document.querySelector("[data-sepet]");
  if (!kok) return;
  var panel = kok.querySelector(".sepet__panel"), kb = kok.querySelector("[data-sepet-kapat]"), o = kok.querySelector(".sepet__ortu");
  if (!panel || !kb || !o || !window.PointerEvent || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var id = null, x0, y0, dx, bas, yon, g, zaman;
  function anlik() { var m = getComputedStyle(panel).transform; return m && m !== "none" ? new DOMMatrix(m).m41 : 0; }
  panel.addEventListener("pointerdown", function (e) {
    if (id !== null || !e.isPrimary || e.pointerType == "mouse" || e.clientX < 24 || !kok.classList.contains("is-acik")) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; yon = 0; g = [e];
  });
  panel.addEventListener("pointermove", function (e) {
    if (e.pointerId !== id) return;
    var m = e.clientX - x0, w = panel.offsetWidth;
    if (!yon) {
      if (Math.abs(m) < 10 && Math.abs(e.clientY - y0) < 10) return;
      if (Math.abs(m) < Math.abs(e.clientY - y0) * 1.2) { id = null; return; }
      yon = 1; clearTimeout(zaman);
      bas = anlik();
      panel.style.transition = o.style.transition = "none";
      try { panel.setPointerCapture(id); } catch (_) {}
      kok.classList.add("is-cekiliyor"); x0 = e.clientX; m = 0;
    }
    var h = bas + m;
    dx = h > 0 ? h : (h * w * 0.55) / (w + 0.55 * -h);
    panel.style.transform = "translate3d(" + dx + "px,0,0)";
    o.style.opacity = 1 - Math.max(0, dx) / w;
    g.push(e); if (g.length > 6) g.shift();
  });
  function birak(e) {
    if (e.pointerId !== id) return;
    id = null;
    if (!yon) return;
    var a = g[0], b = g[g.length - 1], v = b.timeStamp > a.timeStamp ? (b.clientX - a.clientX) / (b.timeStamp - a.timeStamp) * 1000 : 0,
      w = panel.offsetWidth, k = dx + v * 0.499 > w * 0.4,
      t = Math.max(0.18, Math.min(0.5, (k ? w - dx : Math.abs(dx)) / Math.max(400, Math.abs(v)))) + "s";
    kok.classList.remove("is-cekiliyor");
    panel.style.transition = o.style.transition = "transform " + t + " cubic-bezier(.2,.7,.25,1),opacity " + t;
    requestAnimationFrame(function () {
      panel.style.transform = o.style.opacity = "";
      if (k) kb.click();
      zaman = setTimeout(function () { panel.style.transition = o.style.transition = ""; }, 560);
    });
  }
  panel.addEventListener("pointerup", birak);
  panel.addEventListener("pointercancel", birak);
})();
