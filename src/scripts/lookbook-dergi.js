// Lookbook dergisi: sayfa çevirme (22 Aralık 2026, Apple Design ilkeleri). Ayrı dosyadır (assets/lookbook-dergi.js).
// Yaprak parmağa/fareye 1:1 eşlik eder; bırakınca hız ileri taşınır ve yaprak tahmin edilen yere göre ya çevrilir ya
// geri döner. Dönüş yaya bağlı ve yarıda tutulabilir: hareket her zaman o anki açıdan ve o anki hızla başlar.
// Düğmeler ve ← → tuşları da çevirir. Azaltılmış hareket tercihinde yaprak anında yerine geçer.
(function () {
  var sahne = document.querySelector("[data-dergi]");
  if (!sahne) return;
  var kitap = sahne.querySelector(".dergi__kitap"), yap = [].slice.call(sahne.querySelectorAll("[data-yaprak]"));
  var bolum = sahne.closest("section"), geri = bolum.querySelector("[data-dergi-geri]"), ileri = bolum.querySelector("[data-dergi-ileri]"), sayac = bolum.querySelector("[data-dergi-sayac]");
  var n = yap.length, az = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var A = yap.map(function () { return 0; }), V = yap.map(function () { return 0; }), H = yap.map(function () { return 0; }), raf = yap.map(function () { return 0; });
  function ciz(i) {
    var a = A[i], y = yap[i];
    y.style.setProperty("--a", a.toFixed(2));
    y.style.setProperty("--g", (Math.sin(Math.min(1, Math.abs(a) / 180) * Math.PI) * 0.9).toFixed(3));
  }
  function sirala() {
    var cevrili = 0;
    for (var i = 0; i < n; i++) if (H[i] === -180) cevrili++;
    for (i = 0; i < n; i++) yap[i].style.setProperty("--z", raf[i] || A[i] !== H[i] ? 4 : (H[i] === -180 ? i + 1 : n - i) * 0.5);
    if (sayac) sayac.textContent = cevrili + 1 + " / " + (n + 1);
    if (geri) geri.disabled = cevrili === 0;
    if (ileri) ileri.disabled = cevrili === n;
    return cevrili;
  }
  // Kritik sönümlü yay (geri sekme yok); yanıt ~0,45 sn. Başlangıç hızı derece/sn.
  function git(i, hedef, hiz) {
    H[i] = hedef; V[i] = hiz || 0;
    cancelAnimationFrame(raf[i]); raf[i] = 0;
    if (az) { A[i] = hedef; V[i] = 0; ciz(i); sirala(); return; }
    var w = 2 * Math.PI / 0.45, son = performance.now();
    (function adim(t) {
      var dt = Math.min(0.032, (t - son) / 1000); son = t;
      var acc = -w * w * (A[i] - hedef) - 2 * w * V[i];
      V[i] += acc * dt; A[i] += V[i] * dt;
      if (Math.abs(A[i] - hedef) < 0.15 && Math.abs(V[i]) < 4) { A[i] = hedef; V[i] = 0; raf[i] = 0; ciz(i); sirala(); return; }
      ciz(i); raf[i] = requestAnimationFrame(adim);
    })(son);
    sirala();
  }
  function sonraki() { var c = sirala(); if (c < n) git(c, -180, 0); }
  function onceki() { var c = sirala(); if (c > 0) git(c - 1, 0, 0); }
  if (ileri) ileri.addEventListener("click", sonraki);
  if (geri) geri.addEventListener("click", onceki);
  sahne.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); sonraki(); } else if (e.key === "ArrowLeft") { e.preventDefault(); onceki(); }
  });
  // Sürükleme
  var id = null, x0, y0, yon, i0, a0, g, w;
  kitap.addEventListener("pointerdown", function (e) {
    if (id !== null || !e.isPrimary || e.button > 0 || e.target.closest("a,button")) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; yon = 0; i0 = -1; g = [e]; w = kitap.offsetWidth / 2;
  });
  kitap.addEventListener("pointermove", function (e) {
    if (e.pointerId !== id) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    if (!yon) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (e.pointerType !== "mouse" && Math.abs(dx) < Math.abs(dy) * 1.1) { id = null; return; }
      yon = 1;
      // Hareket hâlindeki yaprak varsa onu yakala; yoksa yöne göre sıradaki yaprak
      for (var k = 0; k < n; k++) if (raf[k]) { i0 = k; break; }
      if (i0 < 0) { var c = sirala(); i0 = dx < 0 ? (c < n ? c : -1) : (c > 0 ? c - 1 : -1); }
      if (i0 < 0) { id = null; return; }
      cancelAnimationFrame(raf[i0]); raf[i0] = 0; a0 = A[i0]; x0 = e.clientX; dx = 0;
      try { kitap.setPointerCapture(id); } catch (_) {}
      yap[i0].style.setProperty("--z", 4);
    }
    var a = a0 + (dx / w) * 180;
    A[i0] = a > 0 ? a * 0.25 : a < -180 ? -180 + (a + 180) * 0.25 : a;
    ciz(i0);
    g.push(e); if (g.length > 6) g.shift();
  });
  function birak(e) {
    if (e.pointerId !== id) return;
    id = null;
    if (!yon || i0 < 0) return;
    var a = g[0], b = g[g.length - 1], dt = (b.timeStamp - a.timeStamp) / 1000;
    var v = dt > 0 ? ((b.clientX - a.clientX) / w) * 180 / dt : 0; // derece/sn
    var tahmin = A[i0] + v * 0.2;
    git(i0, tahmin < -90 ? -180 : 0, v);
  }
  kitap.addEventListener("pointerup", birak);
  kitap.addEventListener("pointercancel", birak);
  kitap.addEventListener("dragstart", function (e) { e.preventDefault(); });
  yap.forEach(function (_, i) { ciz(i); });
  sirala();
})();
