// Sepet paneli: parmakla sağa çekip kapatma (22 Aralık 2026, Apple Design ilkeleri). Ayrı dosyadır
// (assets/sepet-cek.js?v=<özet>): sayfalar arasında önbellekten gelir, sayfa boyutunu büyütmez.
(function () {
  var kok = document.querySelector("[data-sepet]");
  if (!kok) return;
  var panel = kok.querySelector(".sepet__panel"), kb = kok.querySelector("[data-sepet-kapat]");
  if (!panel || !kb) return;
  function kapat() { kb.click(); }
  // Parmakla sağa çekip kapatma: panel parmağa 1:1 eşlik eder, sola kenarda direnir, bırakınca hız ileri taşınıp
  // tahmin edilen yere göre kapanır ya da o anki konumdan yerine döner.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.PointerEvent) return;
    var o = kok.querySelector(".sepet__ortu"), id = null, x0, y0, dx, yon, g;
    panel.addEventListener("pointerdown", function (e) {
      if (e.pointerType == "mouse" || !kok.classList.contains("is-acik")) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = yon = 0; g = [e];
    });
    panel.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      var m = e.clientX - x0, w = panel.offsetWidth;
      if (!yon) {
        if (Math.abs(m) < 10 && Math.abs(e.clientY - y0) < 10) return;
        if (Math.abs(m) < Math.abs(e.clientY - y0) * 1.2) { id = null; return; }
        yon = 1; try { panel.setPointerCapture(id); } catch (_) {}
        kok.classList.add("is-cekiliyor"); x0 = e.clientX; m = 0;
      }
      dx = m > 0 ? m : (m * w * 0.55) / (w + 0.55 * -m);
      panel.style.transform = "translate3d(" + dx + "px,0,0)";
      o.style.opacity = 1 - Math.max(0, dx) / w;
      g.push(e); if (g.length > 6) g.shift();
    });
    function birak(e) {
      if (e.pointerId !== id) return; id = null;
      if (!yon) return;
      var a = g[0], b = g[g.length - 1], v = b.timeStamp > a.timeStamp ? (b.clientX - a.clientX) / (b.timeStamp - a.timeStamp) * 1000 : 0,
        w = panel.offsetWidth, k = dx + v * 0.499 > w * 0.4,
        t = Math.max(0.18, Math.min(0.5, (k ? w - dx : Math.abs(dx)) / Math.max(400, Math.abs(v)))) + "s";
      kok.classList.remove("is-cekiliyor");
      panel.style.transition = o.style.transition = "transform " + t + " cubic-bezier(.2,.7,.25,1),opacity " + t;
      requestAnimationFrame(function () {
        panel.style.transform = o.style.opacity = "";
        if (k) kapat();
        setTimeout(function () { panel.style.transition = o.style.transition = ""; }, 560);
      });
    }
    panel.addEventListener("pointerup", birak);
    panel.addEventListener("pointercancel", birak);
})();
