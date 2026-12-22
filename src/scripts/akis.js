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
