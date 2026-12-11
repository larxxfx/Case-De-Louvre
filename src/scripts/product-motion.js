// Ürün detay sayfası: erişilebilir, hafif ve hareket azaltma tercihine saygılı görünme animasyonları.
(function () {
  var root = document.querySelector(".pdp");
  if (!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = Array.prototype.slice.call(root.querySelectorAll(".pdp__media, .pdp__info, .spin-section, .related"));
  if (reduce || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("product-motion-ready");
  items.forEach(function (el, i) {
    el.classList.add("product-reveal");
    el.style.setProperty("--reveal-delay", Math.min(i * 90, 270) + "ms");
  });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -48px 0px" });
  items.forEach(function (el) { observer.observe(el); });
})();
