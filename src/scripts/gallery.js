// Ürün galerisi: kaydırarak geçiş (scroll-snap), küçük resimler, oklar ve büyütme penceresi.
(function () {
  var g = document.querySelector("[data-gallery]");
  if (!g) return;
  var track = g.querySelector(".gallery__track");
  var slides = track.children;
  var thumbs = g.querySelectorAll("[data-go]");
  var indexEl = g.querySelector("[data-index]");
  var current = 0;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  }
  function mark(i) {
    current = i;
    if (indexEl) indexEl.textContent = i + 1;
    thumbs.forEach(function (t, k) { if (k === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
  }
  var ticking = false;
  track.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      mark(Math.round(track.scrollLeft / track.clientWidth));
    });
  }, { passive: true });
  thumbs.forEach(function (t) { t.addEventListener("click", function () { go(+t.dataset.go); }); });
  g.querySelectorAll("[data-step]").forEach(function (b) { b.addEventListener("click", function () { go(current + +b.dataset.step); }); });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
  });

  // Büyütme: dokununca fotoğraf tıklanan yerden büyüyerek tam ekrana gelir, kapanınca aynı yere döner (Apple Design: aynı yol).
  // İçinde dokunma/tıklama ile 2,5x yakınlaştırma ve sürükleyerek gezinme; yakın değilken aşağı çekince parmağı izler,
  // bırakınca hızına göre kapanır ya da yerine döner. Azaltılmış harekette yalnızca kısa bir solma.
  var box = document.querySelector("[data-lightbox]");
  if (!box || typeof box.showModal !== "function") return;
  var frame = box.querySelector("[data-pan]");
  var big = frame.querySelector("img");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EGRI = "cubic-bezier(.32,.72,0,1)";
  var zoomed = false, sx = 0, sy = 0, ox = 0, oy = 0, tx = 0, ty = 0, moved = false, kaynak = null, cekY = 0, son = [], kapaniyor = false;
  function setT() { big.style.transform = zoomed ? "translate(" + tx + "px," + ty + "px) scale(2.5)" : ""; }
  // Kaynak küçük fotoğrafın konumundan büyük fotoğrafın konumuna giden dönüşüm
  function fark() {
    if (!kaynak || !kaynak.isConnected) return null;
    var a = kaynak.getBoundingClientRect(), b = big.getBoundingClientRect();
    if (!a.width || !b.width) return null;
    return "translate(" + (a.left + a.width / 2 - (b.left + b.width / 2)) + "px," + (a.top + a.height / 2 - (b.top + b.height / 2)) + "px) scale(" + a.width / b.width + ")";
  }
  function kapat() {
    if (kapaniyor || !box.open) return;
    kapaniyor = true;
    var t = !reduce && !zoomed && fark();
    var bitir = function () { kapaniyor = false; cekY = 0; big.style.transform = ""; box.style.backgroundColor = ""; box.close(); };
    if (!t) { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease" }).onfinish = bitir; return; }
    box.animate([{ backgroundColor: getComputedStyle(box).backgroundColor }, { backgroundColor: "rgba(12,3,5,0)" }], { duration: 420, easing: EGRI, fill: "forwards" });
    big.animate([{ transform: big.style.transform || "none" }, { transform: t }], { duration: 420, easing: EGRI, fill: "forwards" }).onfinish = function () {
      big.getAnimations().forEach(function (x) { x.cancel(); });
      box.getAnimations().forEach(function (x) { x.cancel(); });
      bitir();
    };
  }
  g.querySelectorAll("[data-zoom]").forEach(function (b) {
    b.addEventListener("click", function () {
      var img = b.querySelector("img");
      kaynak = img;
      // Önce önbellekteki kaynak (anında yerleşir), sonra en büyük kaynak yüklenince ona geçilir
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      var set = (img.getAttribute("srcset") || "").split(",").map(function (s) { return s.trim().split(/\s+/)[0]; }).filter(Boolean);
      if (set.length) { var on = new Image(); on.onload = function () { if (box.open) big.src = on.src; }; on.src = set[set.length - 1]; }
      zoomed = false; tx = ty = 0; setT(); frame.classList.remove("is-zoomed");
      box.showModal();
      document.documentElement.classList.add("lb-open");
      if (reduce) { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease" }); return; }
      requestAnimationFrame(function () {
        var t = fark();
        box.animate([{ backgroundColor: "rgba(12,3,5,0)" }, { backgroundColor: getComputedStyle(box).backgroundColor }], { duration: 480, easing: EGRI });
        if (t) big.animate([{ transform: t }, { transform: "none" }], { duration: 520, easing: EGRI });
      });
    });
  });
  box.addEventListener("close", function () { document.documentElement.classList.remove("lb-open"); });
  box.addEventListener("cancel", function (e) { e.preventDefault(); kapat(); });
  box.querySelector("[data-close]").addEventListener("click", kapat);
  box.addEventListener("click", function (e) { if (e.target === box) kapat(); });
  frame.addEventListener("pointerdown", function (e) {
    moved = false; sx = e.clientX; sy = e.clientY; ox = tx; oy = ty; son = [[e.clientY, e.timeStamp]];
    big.getAnimations().forEach(function (x) { x.cancel(); });
    frame.setPointerCapture(e.pointerId); frame.classList.add("is-surukle");
  });
  frame.addEventListener("pointermove", function (e) {
    if (!frame.hasPointerCapture(e.pointerId) || kapaniyor) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    son.push([e.clientY, e.timeStamp]); if (son.length > 5) son.shift();
    if (zoomed) { tx = ox + dx; ty = oy + dy; setT(); return; }
    if (!moved || reduce) return;
    // Aşağı çekince parmağa 1:1 eşlik eder, yukarı çekmeye direnç gösterir; arka plan çekildikçe açılır
    cekY = dy > 0 ? dy : dy * 0.25;
    big.style.transform = "translate(" + dx * 0.4 + "px," + cekY + "px) scale(" + Math.max(0.82, 1 - Math.abs(cekY) / 1400) + ")";
    box.style.backgroundColor = "rgba(12,3,5," + Math.max(0.25, 0.88 - Math.abs(cekY) / 600).toFixed(3) + ")";
  });
  function birak(e) {
    frame.classList.remove("is-surukle");
    if (!moved) {
      var r = frame.getBoundingClientRect();
      zoomed = !zoomed;
      tx = zoomed ? (r.left + r.width / 2 - e.clientX) * 1.5 : 0;
      ty = zoomed ? (r.top + r.height / 2 - e.clientY) * 1.5 : 0;
      frame.classList.toggle("is-zoomed", zoomed);
      setT();
      return;
    }
    if (zoomed || reduce || !cekY) return;
    // Bırakış hızıyla gidilecek yer tahmin edilir; yeterince aşağıdaysa kapanır, değilse yerine döner
    var a = son[0], b = son[son.length - 1], v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) * 1000 : 0;
    var hedef = cekY + (v / 1000) * 0.998 / (1 - 0.998);
    if (hedef > 160) { kapat(); return; }
    var simdi = big.style.transform;
    big.style.transform = ""; box.style.backgroundColor = ""; cekY = 0;
    big.animate([{ transform: simdi }, { transform: "none" }], { duration: 420, easing: EGRI });
  }
  frame.addEventListener("pointerup", birak);
  frame.addEventListener("pointercancel", function (e) { moved = true; birak(e); });
})();
