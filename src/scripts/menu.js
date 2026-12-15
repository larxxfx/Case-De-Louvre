// Mobil menü aç/kapa. JS yoksa menü bağlantıları görünür kalır (CSS: .no-js yok, varsayılan açık).
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  var btn = document.querySelector(".site-header__menu-btn");
  var nav = document.getElementById("site-nav");
  if (!btn || !nav) return;
  function set(open) {
    btn.setAttribute("aria-expanded", String(open));
    d.classList.toggle("menu-open", open);
  }
  btn.addEventListener("click", function () {
    set(btn.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) set(false);
  });
  // Menü açıkken odak menüden ve düğmeden çıkarsa (Tab ile arkadaki sayfaya) menü kapanır: odak görünmeyen öğelere gitmez
  document.addEventListener("focusin", function (e) {
    if (d.classList.contains("menu-open") && !nav.contains(e.target) && e.target !== btn) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && d.classList.contains("menu-open")) { set(false); btn.focus(); }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", function (m) { if (m.matches) set(false); });
})();
