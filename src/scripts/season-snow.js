// Kış teması: tüm sayfada üstten yağan kar (yalnızca season.aktif iken sayfaya eklenir). 21 Aralık 2026, sahibin notu:
// "sona kadar kış teması, yağan kar": kar daha sık ve daha belirgin.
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
  // 21 Aralık 2026 (Emir: "yağan kar daha gerçekçi olsun"): taneler önceden çizilmiş yumuşak sprite'lardır (her karede
  // degrade kurulmaz, iPad'de hafif). Dört derinlik katmanı: uzakta küçük, soluk ve yavaş; yakında büyük, odak dışı ve hızlı.
  // Her tane kendi ritminde salınır, döner gibi parlaklığı hafifçe değişir; rüzgâr ara sıra esintiyle artar.
  // katman: [oran, yarıçap aralığı (px), hız (px/sn), saydamlık, bulanıklık (yarıçapa oran), salınım genliği]  arka → ön
  var LAYERS = [
    [0.46, [0.6, 1.1], [12, 20], 0.42, 0.7, [3, 8]],
    [0.32, [1.1, 1.9], [22, 34], 0.62, 0.6, [6, 14]],
    [0.16, [1.9, 3.0], [36, 54], 0.74, 0.75, [10, 22]],
    [0.06, [4.0, 8.0], [60, 92], 0.3, 1.6, [16, 34]], // kameraya yakın, odak dışı iri taneler
  ];
  // Yumuşak tane sprite'ı: ortası parlak çekirdek, kenarı sise dağılan halka (gerçek karın ışığı yansıtan görünümü)
  var SPR = {};
  function sprite(r, blur) {
    var key = Math.round(r * 4) + ":" + Math.round(blur * 4);
    if (SPR[key]) return SPR[key];
    var R = r * (1 + blur), S = Math.ceil(R * 2 * 2) + 2, c = document.createElement("canvas");
    c.width = c.height = S;
    var g = c.getContext("2d"), m = S / 2, k = 2, gr = g.createRadialGradient(m, m, 0, m, m, R * k);
    var core = r / R;
    gr.addColorStop(0, "rgba(255,253,248,1)");
    gr.addColorStop(core * 0.55, "rgba(255,252,246,.95)");
    gr.addColorStop(core, "rgba(250,246,240,.55)");
    gr.addColorStop(Math.min(1, core + (1 - core) * 0.5), "rgba(240,236,232,.14)");
    gr.addColorStop(1, "rgba(240,236,232,0)");
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    return (SPR[key] = { c: c, s: S / k });
  }
  // Rüzgâr: yavaş değişen yan esinti + ara sıra gelen kısa esinti dalgası; ön katmanlar daha çok etkilenir.
  var windT = Math.random() * 100;
  function wind(t) {
    var g = Math.max(0, Math.sin(t * 0.07 + 0.6)); g = g * g * g * g;
    return Math.sin(t * 0.11) * 9 + Math.sin(t * 0.37 + 1.3) * 5 + 7 + g * 26;
  }
  // Giriş ekranında kar daha belirgin
  var boost = document.querySelector(".giris") ? 1.9 : 1;
  function count() { var area = (W * H) / (1440 * 900); return Math.round((small ? 60 : 125) * boost * Math.min(1.4, Math.max(0.5, area))); }
  function make(fromTop) {
    var r = Math.random(), acc = 0, L = LAYERS[0], li = 0;
    for (var i = 0; i < LAYERS.length; i++) { acc += LAYERS[i][0]; if (r <= acc) { L = LAYERS[i]; li = i; break; } }
    var rad = L[1][0] + Math.random() * (L[1][1] - L[1][0]);
    return {
      x: Math.random() * W, y: fromTop ? -12 - Math.random() * 50 : Math.random() * H,
      r: rad, sp: li === 3 ? sprite(Math.round(rad * 2) / 2, L[4]) : null, // yalnız öndeki iri taneler yumuşak sprite

      v: L[2][0] + Math.random() * (L[2][1] - L[2][0]),
      a: L[3] * (0.72 + Math.random() * 0.28),
      ph: Math.random() * Math.PI * 2, sw: 0.35 + Math.random() * 0.9, amp: L[5][0] + Math.random() * (L[5][1] - L[5][0]),
      ph2: Math.random() * Math.PI * 2, sw2: 1.1 + Math.random() * 1.8, // ikinci, hızlı ve küçük salınım (tane yalpalar)
      tw: Math.random() * Math.PI * 2, tws: 1.5 + Math.random() * 2.5, // parlaklık kıpırtısı (tane dönerken)
      d: li * 0.35,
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
  // Kar, hero sahnesinin (orada pencere dışında ayrı katman yağar), ürün görsellerinin ve vitrinin üstüne düşmez: bu alanlar çizimden çıkarılır (kesme yolu).
  // Menü ya da büyütülmüş görsel açıkken hiç çizilmez.
  var HOLES = ".giris__icerik,.stage,.btn,.c3d__btn,.c3d__tab,.c3d__status,.section-rule,.home-products__sub,.kis-kampanya__copy,.about__text,.site-header,.pcard__media,.c3d__media,.gallery__frame,.pdp__media,.showcase,.kis-vitrin,.spin";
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
    // Ürün vitrini sürüklenirken kar çizilmez: parmak altındaki vitrin akıcı kalsın (iPad)
    if (document.documentElement.classList.contains("c3d-hareket")) return;
    ctx.clearRect(0, 0, W, H);
    if (hidden()) { stop(); waitShown(); return; }
    if (dirty || t - holesAt > 400) { measure(t); dirty = false; }
    ctx.save();
    ctx.fillStyle = "#fffaf0";
    windT += dt;
    var w = wind(windT);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.v * dt; f.ph += f.sw * dt; f.ph2 += f.sw2 * dt; f.tw += f.tws * dt;
      f.x += w * (0.35 + f.d) * dt;
      if (f.x > W + 30) f.x -= W + 60; else if (f.x < -30) f.x += W + 60;
      var x = f.x + Math.sin(f.ph) * f.amp + Math.sin(f.ph2) * f.r * 0.9;
      if (f.y - f.r * 3 > H) { flakes[i] = make(true); continue; }
      ctx.globalAlpha = f.a * (0.82 + 0.18 * Math.sin(f.tw));
      var sp = f.sp;
      if (sp) ctx.drawImage(sp.c, x - sp.s / 2, f.y - sp.s / 2, sp.s, sp.s);
      else { ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // korunan alanlar çizimden sonra silinir: iç içe ya da çakışan alanlar birbirini iptal etmez
    for (var h = 0; h < holes.length; h++) { var o = holes[h]; ctx.clearRect(o.left, o.top, o.width, o.height); }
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

// Hero: kar yalnızca pencere camlarının içinde, dışarıda yağar (ürünün ve kaidenin arkasında).
// Cam alanları kaynak görsel koordinatlarıyla verilir; görselin ekrandaki yerleşimine (object-fit: cover) göre hesaplanır.
(function () {
  var cv = document.querySelector(".stage__kar");
  if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var stage = cv.parentElement, img = stage.querySelector(".stage__photo img");
  var ctx = cv.getContext("2d");
  if (!ctx || !img) return;
  var P = JSON.parse(cv.dataset.panes);
  var W = 0, H = 0, rects = [], flakes = [], raf = 0, last = 0, on = false, t0 = Math.random() * 50;
  function layout() {
    var dpr = Math.min(devicePixelRatio || 1, 2), sr = stage.getBoundingClientRect(), ir = img.getBoundingClientRect();
    W = sr.width; H = sr.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var m = /mobil/.test(img.currentSrc || img.src) ? P.mobile : P.desktop, panes = m.panes, ox = 0;
    var nw = img.naturalWidth || m.w, nh = img.naturalHeight || m.h, k = nw / m.w;
    var s = Math.max(ir.width / nw, ir.height / nh);
    var pos = getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    var dx = (ir.width - nw * s) * (isNaN(pos[0]) ? 0.5 : pos[0] / 100), dy = (ir.height - nh * s) * (isNaN(pos[1]) ? 0.5 : pos[1] / 100);
    var bx = ir.left - sr.left + dx, by = ir.top - sr.top + dy, f = k * s;
    rects = panes.map(function (p) {
      var x0 = bx + (p[0] - ox) * f, y0 = by + p[1] * f, x1 = bx + (p[2] - ox) * f, y1 = by + p[3] * f;
      x0 = Math.max(x0, ir.left - sr.left); y0 = Math.max(y0, ir.top - sr.top); x1 = Math.min(x1, ir.right - sr.left); y1 = Math.min(y1, ir.bottom - sr.top);
      return [x0, y0, x1 - x0, y1 - y0];
    }).filter(function (r) { return r[2] > 4 && r[3] > 4; });
    var area = rects.reduce(function (a, r) { return a + r[2] * r[3]; }, 0);
    var n = Math.min(160, Math.round(area / 2600));
    while (flakes.length < n) flakes.push(make(false));
    flakes.length = n;
  }
  function make(top) {
    var r = Math.random(), z = r < 0.6 ? 0 : r < 0.9 ? 1 : 2; // uzak, orta, yakın (cama yakın)
    return { x: Math.random() * W, y: top ? -6 : Math.random() * H, z: z, r: [0.6, 1.2, 2][z] + Math.random() * [0.6, 0.8, 1.2][z],
      v: [18, 32, 52][z] + Math.random() * 14, a: [0.45, 0.65, 0.8][z], ph: Math.random() * 6.3, amp: 4 + Math.random() * 10 };
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; t0 += dt;
    var wind = Math.sin(t0 * 0.13) * 8 + Math.sin(t0 * 0.41) * 4 + 6;
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath();
    for (var i = 0; i < rects.length; i++) ctx.rect(rects[i][0], rects[i][1], rects[i][2], rects[i][3]);
    ctx.clip(); ctx.fillStyle = "#f4f7fa";
    for (var j = 0; j < flakes.length; j++) {
      var f = flakes[j];
      f.y += f.v * dt; f.x += wind * (0.5 + f.z * 0.4) * dt; f.ph += dt;
      if (f.y > H) { flakes[j] = make(true); continue; }
      if (f.x > W) f.x -= W;
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x + Math.sin(f.ph) * f.amp, f.y, f.r, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }
  function start() { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { on = false; cancelAnimationFrame(raf); }
  var gorunur = false; // sahne ekranda mı: sekmeye dönünce yalnızca görünürse yeniden başlar
  var io = new IntersectionObserver(function (e) { gorunur = e[e.length - 1].isIntersecting; gorunur && !document.hidden ? start() : stop(); });
  function go() { layout(); io.observe(stage); }
  img.complete && img.naturalWidth ? go() : img.addEventListener("load", go, { once: true });
  addEventListener("resize", function () { layout(); });
  document.addEventListener("visibilitychange", function () { document.hidden || !gorunur ? stop() : start(); });
})();
