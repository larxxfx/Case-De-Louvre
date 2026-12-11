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
    [0.10, [2.0, 3.0], [42, 60], 0.6],
  ];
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
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fffaf0";
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt; f.ph += f.sw * dt;
      var x = f.x + Math.sin(f.ph) * f.amp;
      if (f.y - f.r > H) { flakes[i] = make(true); continue; }
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  resize(); start();
})();
