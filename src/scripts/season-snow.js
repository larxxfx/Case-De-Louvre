// Kış teması: tüm sayfada üstten yağan kar (yalnızca season.aktif iken sayfaya eklenir).
// Tek, sabit konumlu, tıklamayı geçiren bir canvas; içerik üstünde ama çok seyrek, küçük ve yarı saydam taneler.
// Mobilde daha az tane, çözünürlük sınırlı; sekme gizliyken durur; "hareketi azalt" tercihinde hiç çalışmaz.
(function () {
  if (window.__karAktif) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var cv = document.createElement("canvas");
  cv.className = "season-snow-canvas";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:30";
  var ctx = cv.getContext("2d");
  if (!ctx) return;
  window.__karAktif = true;
  document.body.appendChild(cv);
  var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, running = false;
  var small = matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  // katman: [oran, yarıçap aralığı (px), hız (px/sn), saydamlık]  arka → ön
  var LAYERS = [
    [0.55, [0.6, 1.2], [14, 24], 0.35],
    [0.35, [1.1, 1.9], [26, 40], 0.5],
    [0.08, [2.0, 3.0], [42, 60], 0.6],
    [0.02, [4.5, 7.0], [70, 95], 0.28], // en öndeki, kameraya yakın, yumuşak (odak dışı) taneler
  ];
  // Rüzgâr: yavaş değişen, hafif yan esinti; ön katmanlar daha çok etkilenir.
  var windT = Math.random() * 100;
  function wind(t) { return Math.sin(t * 0.11) * 10 + Math.sin(t * 0.37 + 1.3) * 6 + 8; }
  function count() { var area = (W * H) / (1440 * 900); return Math.round((small ? 34 : 70) * Math.min(1.4, Math.max(0.5, area))); }
  function make(fromTop) {
    var r = Math.random(), acc = 0, L = LAYERS[0];
    for (var i = 0; i < LAYERS.length; i++) { acc += LAYERS[i][0]; if (r <= acc) { L = LAYERS[i]; break; } }
    return {
      x: Math.random() * W, y: fromTop ? -10 - Math.random() * 40 : Math.random() * H,
      r: L[1][0] + Math.random() * (L[1][1] - L[1][0]),
      v: L[2][0] + Math.random() * (L[2][1] - L[2][0]),
      a: L[3] * (0.75 + Math.random() * 0.25),
      ph: Math.random() * Math.PI * 2, sw: 0.4 + Math.random() * 0.8, amp: 6 + Math.random() * 14,
      d: L[1][0] / 3, soft: L[1][0] >= 4,
    };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = count();
    while (flakes.length < n) flakes.push(make(false));
    flakes.length = n;
  }
  // Kar, ürün görsellerinin ve vitrinin üstüne düşmez: bu alanlar çizimden çıkarılır (kesme yolu).
  // Menü ya da büyütülmüş görsel açıkken hiç çizilmez.
  var HOLES = ".pcard__media,.c3d__media,.gallery__frame,.pdp__media,.showcase,.kis-vitrin,.spin";
  var holes = [], holesAt = -1;
  function measure(t) {
    holesAt = t; holes = [];
    var els = document.querySelectorAll(HOLES);
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && r.width > 0) holes.push(r);
    }
  }
  var dirty = true;
  addEventListener("scroll", function () { dirty = true; }, { passive: true });
  function hidden() { var c = document.documentElement.classList; return c.contains("menu-open") || c.contains("lb-open"); }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    ctx.clearRect(0, 0, W, H);
    if (hidden()) { stop(); waitShown(); return; }
    if (dirty || t - holesAt > 400) { measure(t); dirty = false; }
    ctx.save();
    if (holes.length) {
      ctx.beginPath(); ctx.rect(0, 0, W, H);
      for (var h = 0; h < holes.length; h++) { var o = holes[h]; ctx.rect(o.left, o.top, o.width, o.height); }
      ctx.clip("evenodd");
    }
    windT += dt;
    var w = wind(windT);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt; f.ph += f.sw * dt;
      f.x += w * (0.4 + f.d) * dt;
      if (f.x > W + 20) f.x -= W + 40; else if (f.x < -20) f.x += W + 40;
      var x = f.x + Math.sin(f.ph) * f.amp;
      if (f.y - f.r > H) { flakes[i] = make(true); continue; }
      ctx.globalAlpha = f.a;
      if (f.soft) {
        var g = ctx.createRadialGradient(x, f.y, 0, x, f.y, f.r);
        g.addColorStop(0, "rgba(255,250,240,1)"); g.addColorStop(1, "rgba(255,250,240,0)");
        ctx.fillStyle = g;
      } else ctx.fillStyle = "#fffaf0";
      ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  // Menü/büyütme açıkken döngü durur; sınıf kalkınca yeniden başlar.
  var mo = null;
  function waitShown() {
    if (mo) return;
    mo = new MutationObserver(function () { if (!hidden()) { mo.disconnect(); mo = null; if (!document.hidden) start(); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  resize(); start();
})();
