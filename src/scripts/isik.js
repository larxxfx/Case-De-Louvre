// Kartlarda geçen ışık (21 Aralık 2026, sahibin ekran kaydı: Shopier bölümündeki ışık geçişi tüm ürün kartlarında).
// Işık yalnızca ekrandaki kartlarda canlanır (iPad'de yüzlerce katman oluşmasın); hareket azaltma tercihinde hiç çalışmaz.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = document.querySelectorAll(".isik");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("is-on"); }); return; }
  var io = new IntersectionObserver(function (g) {
    g.forEach(function (x) { x.target.classList.toggle("is-on", x.isIntersecting); });
  }, { rootMargin: "60px" });
  els.forEach(function (e) { io.observe(e); });
})();
