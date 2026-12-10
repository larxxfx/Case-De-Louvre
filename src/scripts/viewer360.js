// 360° ürün görüntüleyici. Sayfadaki her [data-spin] öğesinde çalışır.
// - Sürükleyerek (fare / parmak) döndürme, bırakınca hafif süzülme
// - Yakınlaştırma: düğmeler, iki parmak, çift dokunma, trackpad ile ctrl+tekerlek; yakındayken sürükleyince gezinme
// - Kareler görüntüleyici ekrana yaklaşınca yüklenir; önce seyrek kareler, sonra aradakiler
// - Klavye: ← → döndür, + − yakınlaştır, 0 sıfırla
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pad = function (i) { return ("00" + i).slice(-3); };

  function Spin(el) {
    var n = +el.dataset.frames;
    var stage = el.querySelector(".spin__stage");
    var canvas = el.querySelector(".spin__canvas");
    var poster = el.querySelector(".spin__poster");
    var bar = el.querySelector(".spin__progress span");
    var ctx = canvas.getContext("2d");
    // Kare boyutu: görüntülenen genişliğin ~2 katını karşılayan en küçük varyant (sm/ yoksa ana kareler).
    // Açılmış kare w × h × 4 bayt bellek tutar; iPhone/iPad Safari sekmeyi bellek aşımında kapatır.
    var coarse = window.matchMedia("(pointer: coarse)").matches;
    var dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    var bigW = +el.dataset.w || 1200, bigH = +el.dataset.h || 1200;
    var smW = +el.dataset.smallW || 640, smH = Math.round((smW * bigH) / bigW);
    var fits = el.dataset.smallW ? el.clientWidth * dpr0 <= smW * 1.15 : el.clientWidth <= 560;
    var pxEach = bigW * bigH * 4;
    var budget = coarse ? 160e6 : 600e6;
    var useSmall = !!el.dataset.small && (fits || n * pxEach > budget);
    if (useSmall) pxEach = smW * smH * 4;
    // Bellek yine sığmazsa (ör. telefonda 72 kare) gerçek karelerin yalnızca her ikincisi kullanılır:
    // ara kare uydurulmaz, dönüş biraz daha kaba olur.
    var few = n < 12; // birkaç gerçek açı: süzülme yok, her adım bir açı
    var stride = !few && n * pxEach > budget ? 2 : 1;
    var labels = el.dataset.labels ? el.dataset.labels.split("|") : null; // gerçek açı adları (360° değil)
    var status = el.querySelector("[data-spin-status]"), say = 0;
    var base = el.dataset.base + (useSmall ? el.dataset.small : "");
    var imgs = new Array(n), ready = new Array(n), failed = 0, loaded = 0, need = Math.ceil(n / stride), started = false;
    var frame = 0, pos = 0, zoom = 1, panX = 0, panY = 0, shown = -1, dir = 1;
    var W = 0, H = 0, dpr = 1;
    var vel = 0, glide = 0;
    var t0 = performance.now(), asked = {}; // ölçüm: kare istendiği an → çizildiği an
    var metrics = (el.spinMetrics = { interactiveMs: 0, completeMs: 0, latencies: [], held: 0, stride: stride, small: useSmall, failed: 0 });
    el.dataset.stride = stride;

    // ---- Yükleme ----
    // Sıra kuyruğu: önce ilk kare ve komşuları (sürükleme başlayınca hemen hazır olsun),
    // sonra seyrek kareler, sonra aradakiler. Sürüklerken gidilen yöndeki kareler öne alınır.
    var queue = [], inQ = {}, active = 0, tries = {};
    function real(i) { return (((Math.round(i / stride) * stride) % n) + n) % n; }
    function order() {
      var seen = {}, out = [], k = Math.min(3, Math.floor(n / stride / 2));
      function add(i) { i = real(((i % n) + n) % n); if (!seen[i]) { seen[i] = 1; out.push(i); } }
      add(0);
      for (var d = 1; d <= k; d++) { add(d * stride); add(-d * stride); }
      [8, 4, 2, 1].forEach(function (step) { for (var i = 0; i < n; i += step * stride) add(i); });
      return out;
    }
    function bump(center, ahead) {
      // Hedef kare ve hareket yönündeki birkaç kare kuyruğun başına
      for (var d = ahead; d >= 0; d--) {
        var i = real(center + d * dir * stride);
        if (ready[i] || imgs[i]) continue;
        var at = queue.indexOf(i);
        if (at > 0) { queue.splice(at, 1); queue.unshift(i); }
      }
    }
    function load(i) {
      active++;
      var im = new Image();
      im.decoding = "async";
      im.onload = function () {
        var done = function () {
          ready[i] = true; loaded++; active--; progress();
          if (i === frame || shown < 0) draw();
          next();
        };
        // decode(): kare çizilmeden önce çözülsün; sürükleme sırasında çözme takılması olmasın
        if (im.decode) im.decode().then(done, done); else done();
      };
      im.onerror = function () {
        active--; imgs[i] = null;
        tries[i] = (tries[i] || 0) + 1;
        if (tries[i] < 2) { setTimeout(function () { queue.unshift(i); next(); }, 800); }
        else { failed++; metrics.failed = failed; el.classList.add("is-incomplete"); el.dataset.failed = failed; progress(); }
        next();
      };
      im.src = base + "frame-" + pad(i + 1) + ".webp";
      imgs[i] = im;
    }
    function next() {
      while (active < 6 && queue.length) {
        var i = queue.shift();
        if (!ready[i] && !imgs[i]) load(i);
      }
    }
    function start() {
      if (started) return;
      started = true;
      queue = order();
      next();
    }
    function progress() {
      bar.style.width = (loaded / need) * 100 + "%";
      if (!metrics.interactiveMs && ready[0] && ready[real(stride)] && ready[real(-stride)]) metrics.interactiveMs = Math.round(performance.now() - t0);
      if (loaded >= need) { el.classList.add("is-loaded"); metrics.completeMs = Math.round(performance.now() - t0); }
    }

    // ---- Çizim ----
    function nearestReady(i) {
      for (var d = 0; d < n; d++) {
        if (ready[(i + d) % n]) return (i + d) % n;
        if (ready[(i - d + n) % n]) return (i - d + n) % n;
      }
      return -1;
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = stage.clientWidth; H = stage.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      clampPan(); paint();
    }
    var raf = 0;
    function draw() {
      if (!ready[frame]) bump(frame, 2);
      el.dataset.frame = frame + 1;
      el.dataset.zoom = zoom.toFixed(2);
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; paint(); });
    }
    function paint() {
      if (!W) return;
      var k = ready[frame] ? frame : shown >= 0 ? shown : nearestReady(frame);
      if (k < 0) return;
      if (k !== frame) metrics.held++;
      else if (asked[frame]) { metrics.latencies.push(performance.now() - asked[frame]); delete asked[frame]; }
      shown = k; el.dataset.shown = k + 1;
      var im = imgs[k];
      var s = Math.min(W / im.naturalWidth, H / im.naturalHeight);
      var w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.translate(W / 2 + panX, H / 2 + panY);
      ctx.scale(zoom, zoom);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
      if (!el.classList.contains("is-ready")) { el.classList.add("is-ready"); poster.hidden = true; }
    }
    // Ekran okuyucuya klavye/düğme ile yapılan değişikliği kısa gecikmeyle bildir (sürüklemede değil).
    function announce() {
      if (!status) return;
      clearTimeout(say);
      say = setTimeout(function () {
        status.textContent = (labels ? labels[frame] || frame + 1 + ". açı" : Math.round((frame / n) * 360) + " derece") + (zoom > 1 ? ", yakınlaştırma " + zoom.toFixed(1) + " kat" : "");
      }, 400);
    }
    function setFrame(p) {
      if (p !== pos) dir = p > pos ? 1 : -1;
      pos = ((p % n) + n) % n;
      var f = real(Math.round(pos) % n);
      if (f !== frame) { frame = f; if (!asked[f]) asked[f] = performance.now(); draw(); }
    }
    function clampPan() {
      var mx = (W * (zoom - 1)) / 2, my = (H * (zoom - 1)) / 2;
      panX = Math.max(-mx, Math.min(mx, panX));
      panY = Math.max(-my, Math.min(my, panY));
    }
    function setZoom(z, cx, cy) {
      var nz = Math.max(1, Math.min(3, z));
      // Yakınlaştırma noktası sabit kalsın
      if (cx != null) {
        var r = stage.getBoundingClientRect();
        var px = cx - r.left - W / 2, py = cy - r.top - H / 2;
        panX = px - ((px - panX) * nz) / zoom;
        panY = py - ((py - panY) * nz) / zoom;
      }
      zoom = nz;
      if (zoom === 1) { panX = panY = 0; }
      clampPan();
      el.classList.toggle("is-zoomed", zoom > 1);
      draw();
    }

    // ---- Etkileşim ----
    var pointers = {}, startDist = 0, startZoom = 1, lastX = 0, lastY = 0, lastT = 0, lastTap = 0, dragged = false;
    function count() { return Object.keys(pointers).length; }
    function dist() {
      var p = Object.keys(pointers).map(function (k) { return pointers[k]; });
      return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }
    function mid() {
      var p = Object.keys(pointers).map(function (k) { return pointers[k]; });
      return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
    }
    function stopGlide() { cancelAnimationFrame(glide); glide = 0; }

    stage.addEventListener("pointerdown", function (e) {
      start(); stopGlide();
      stage.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() === 2) { startDist = dist(); startZoom = zoom; }
      lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); vel = 0; dragged = false;
      el.classList.add("is-dragging");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() === 2) {
        var m = mid();
        setZoom((startZoom * dist()) / startDist, m.x, m.y);
        return;
      }
      var dx = e.clientX - lastX, dy = e.clientY - lastY, now = performance.now();
      if (Math.abs(dx) + Math.abs(dy) > 3) dragged = true;
      if (zoom > 1) { panX += dx; panY += dy; clampPan(); draw(); }
      else {
        // Görüntüleyicinin genişliği kadar sürükleme ≈ bir tam tur
        var df = (-dx / Math.max(W, 1)) * n;
        setFrame(pos + df);
        vel = df / Math.max(now - lastT, 1);
      }
      lastX = e.clientX; lastY = e.clientY; lastT = now;
    });
    function up(e) {
      if (!pointers[e.pointerId]) return;
      delete pointers[e.pointerId];
      if (count() > 0) return;
      el.classList.remove("is-dragging");
      var now = performance.now();
      if (!dragged && e.pointerType !== "mouse") {
        if (now - lastTap < 300) { setZoom(zoom > 1 ? 1 : 2, e.clientX, e.clientY); lastTap = 0; return; }
        lastTap = now;
      }
      if (few) setFrame(Math.round(pos));
      if (zoom === 1 && !reduce && !few && Math.abs(vel) > 0.004 && now - lastT < 80) {
        var t0 = now;
        (function step(t) {
          var dt = t - t0; t0 = t;
          vel *= Math.pow(0.94, dt / 16);
          setFrame(pos + vel * dt);
          if (Math.abs(vel) > 0.002) glide = requestAnimationFrame(step); else glide = 0;
        })(now);
      }
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("dblclick", function (e) { setZoom(zoom > 1 ? 1 : 2, e.clientX, e.clientY); });
    stage.addEventListener("wheel", function (e) {
      if (!e.ctrlKey) return; // normal kaydırma sayfayı kaydırsın
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    }, { passive: false });
    // iOS Safari'nin sayfa yakınlaştırma hareketini görüntüleyicide engelle
    ["gesturestart", "gesturechange"].forEach(function (t) { stage.addEventListener(t, function (e) { e.preventDefault(); }); });

    stage.addEventListener("keydown", function (e) {
      var step = few ? 1 : n / 36;
      if (e.key === "ArrowRight") { start(); setFrame(pos + step); }
      else if (e.key === "ArrowLeft") { start(); setFrame(pos - step); }
      else if (e.key === "+" || e.key === "=") setZoom(zoom + 0.5);
      else if (e.key === "-") setZoom(zoom - 0.5);
      else if (e.key === "0") setZoom(1);
      else return;
      e.preventDefault();
      announce();
    });
    el.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        start(); stopGlide();
        var a = b.dataset.act;
        if (a === "prev") setFrame(pos - (few ? 1 : n / 12));
        if (a === "next") setFrame(pos + (few ? 1 : n / 12));
        if (a === "zoom-in") setZoom(zoom + 0.5);
        if (a === "zoom-out") setZoom(zoom - 0.5);
        announce();
      });
    });

    if ("ResizeObserver" in window) new ResizeObserver(size).observe(stage);
    else window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { start(); io.disconnect(); } }, { rootMargin: "300px" });
      io.observe(el);
    } else start();
    size();
    el.classList.add("is-live");
  }

  document.querySelectorAll("[data-spin]").forEach(function (el) { Spin(el); });
})();
