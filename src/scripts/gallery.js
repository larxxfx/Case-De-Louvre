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

  // Büyütme: dokununca tam ekran; içinde dokunma/tıklama ile 2,5x yakınlaştırma ve sürükleyerek gezinme.
  var box = document.querySelector("[data-lightbox]");
  if (!box || typeof box.showModal !== "function") return;
  var frame = box.querySelector("[data-pan]");
  var big = frame.querySelector("img");
  var zoomed = false, sx = 0, sy = 0, ox = 0, oy = 0, tx = 0, ty = 0, moved = false;
  function setT() { big.style.transform = zoomed ? "translate(" + tx + "px," + ty + "px) scale(2.5)" : ""; }
  g.querySelectorAll("[data-zoom]").forEach(function (b) {
    b.addEventListener("click", function () {
      var img = b.querySelector("img");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      // En büyük kaynağı seç
      var set = (img.getAttribute("srcset") || "").split(",").map(function (s) { return s.trim().split(/\s+/)[0]; }).filter(Boolean);
      if (set.length) big.src = set[set.length - 1];
      zoomed = false; tx = ty = 0; setT();
      box.showModal();
      document.documentElement.classList.add("lb-open");
    });
  });
  box.addEventListener("close", function () { document.documentElement.classList.remove("lb-open"); });
  box.querySelector("[data-close]").addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  frame.addEventListener("pointerdown", function (e) { moved = false; sx = e.clientX; sy = e.clientY; ox = tx; oy = ty; frame.setPointerCapture(e.pointerId); });
  frame.addEventListener("pointermove", function (e) {
    if (!frame.hasPointerCapture(e.pointerId)) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    if (zoomed) { tx = ox + dx; ty = oy + dy; setT(); }
  });
  frame.addEventListener("pointerup", function (e) {
    if (moved) return;
    var r = frame.getBoundingClientRect();
    zoomed = !zoomed;
    tx = zoomed ? (r.left + r.width / 2 - e.clientX) * 1.5 : 0;
    ty = zoomed ? (r.top + r.height / 2 - e.clientY) * 1.5 : 0;
    frame.classList.toggle("is-zoomed", zoomed);
    setT();
  });
})();
