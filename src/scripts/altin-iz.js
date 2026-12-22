// Altın parıltı izi (22 Aralık 2026, sahibin isteği): fare gezerken ya da parmak ekranda kayarken arkasında ince altın toz
// kalır ve birkaç yüz milisaniyede söner. Tek bir tuval, sayfanın üstünde, tıklamaları engellemez. Çizim yalnızca toz
// varken sürer; en çok 70 tane, piksel yoğunluğu en çok 1,5. Hareket azaltma tercihinde hiç çalışmaz.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var cv = document.createElement("canvas");
  cv.className = "altin-iz"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var cx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = 0, H = 0;
  function boy() { W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  boy(); addEventListener("resize", boy);
  // önceden çizilmiş yumuşak altın tane
  var sp = document.createElement("canvas"); sp.width = sp.height = 24;
  var sx = sp.getContext("2d"), g = sx.createRadialGradient(12, 12, 0, 12, 12, 12);
  g.addColorStop(0, "rgba(255,246,220,1)"); g.addColorStop(0.35, "rgba(240,208,150,.85)"); g.addColorStop(1, "rgba(200,150,80,0)");
  sx.fillStyle = g; sx.fillRect(0, 0, 24, 24);
  var tozlar = [], calisiyor = false, son = 0, lx = -1, ly = -1;
  function ekle(x, y) {
    var t = performance.now();
    if (t - son < 16) return; son = t;
    var dx = lx < 0 ? 0 : x - lx, dy = ly < 0 ? 0 : y - ly; lx = x; ly = y;
    if (dx * dx + dy * dy < 9) return;
    for (var i = 0; i < 2 && tozlar.length < 70; i++) {
      tozlar.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 0.35, vy: 0.15 + Math.random() * 0.45,
        r: 2.5 + Math.random() * 4.5, d: 650 + Math.random() * 450, b: t });
    }
    if (!calisiyor) { calisiyor = true; requestAnimationFrame(ciz); }
  }
  function ciz(t) {
    cx.clearRect(0, 0, W, H);
    for (var i = tozlar.length - 1; i >= 0; i--) {
      var p = tozlar[i], k = (t - p.b) / p.d;
      if (k >= 1) { tozlar.splice(i, 1); continue; }
      p.x += p.vx; p.y += p.vy;
      var a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85, r = p.r * (1 - k * 0.4);
      cx.globalAlpha = a * 0.9;
      cx.drawImage(sp, p.x - r, p.y - r, r * 2, r * 2);
    }
    cx.globalAlpha = 1;
    if (tozlar.length) requestAnimationFrame(ciz); else { calisiyor = false; cx.clearRect(0, 0, W, H); }
  }
  addEventListener("pointermove", function (e) { ekle(e.clientX, e.clientY); }, { passive: true });
  // dokunuşta küçük bir parıltı patlaması
  addEventListener("pointerdown", function (e) {
    var t = performance.now(); lx = e.clientX; ly = e.clientY;
    for (var i = 0; i < 8 && tozlar.length < 70; i++) {
      var a = Math.random() * 6.283, h = 0.4 + Math.random() * 0.9;
      tozlar.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * h, vy: Math.sin(a) * h + 0.1, r: 2 + Math.random() * 4, d: 600 + Math.random() * 400, b: t });
    }
    if (!calisiyor) { calisiyor = true; requestAnimationFrame(ciz); }
  }, { passive: true });
})();
