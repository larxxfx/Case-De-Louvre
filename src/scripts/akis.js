// Ana sayfa bölüm girişleri: içerik ekrana yaklaşınca bir kez belirir. Azaltılmış hareket ya da IntersectionObserver yoksa hiç gizlenmez.
(function () {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = Array.prototype.slice.call(document.querySelectorAll("main > section:not(.hv) > .container, .sunum__icerik"));
  if (!els.length) return;
  var vh = innerHeight;
  // ilk ekranda zaten görünenler gizlenmez (titreme olmasın)
  els = els.filter(function (e) { return e.getBoundingClientRect().top > vh * 0.92; });
  els.forEach(function (e) { e.classList.add("akis-gir"); });
  document.documentElement.classList.add("akis-hazir");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("is-gorunur"); io.unobserve(x.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(function (e) { io.observe(e); });
})();

// Kadife perde (22 Aralık 2026, sahibin isteği): ilk ekranın altındaki her bölüm, ekrana girerken ortadan iki yana aralanan
// bir kadife perdenin ardından açılır. Perde yalnızca transform ile kayar, açıldıktan sonra sayfadan kaldırılır; tıklamayı
// ve dokunmayı hiç engellemez. Showroom (ilk bölüm) ve azaltılmış hareket tercihinde perde yok.
(function () {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var vh = innerHeight;
  var secs = Array.prototype.slice.call(document.querySelectorAll("main > section")).filter(function (s, i) {
    return i > 0 && s.getBoundingClientRect().top > vh * 0.92;
  });
  if (!secs.length) return;
  secs.forEach(function (s) {
    if (getComputedStyle(s).position === "static") s.style.position = "relative";
    var p = document.createElement("div");
    p.className = "perde"; p.setAttribute("aria-hidden", "true");
    p.innerHTML = "<i class=\"perde__ust\"></i><i class=\"perde__kanat perde__kanat--sol\"></i><i class=\"perde__kanat perde__kanat--sag\"></i>";
    s.appendChild(p);
    s._perde = p;
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) {
      if (!x.isIntersecting) return;
      var p = x.target._perde; io.unobserve(x.target);
      if (!p) return;
      requestAnimationFrame(function () { p.classList.add("perde--acik"); });
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1900);
    });
  }, { rootMargin: "0px 0px -14% 0px" });
  secs.forEach(function (s) { io.observe(s); });
})();
