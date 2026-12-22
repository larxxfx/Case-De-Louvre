// Mobil menü aç/kapa ve kaydırınca beliren cam şerit. JS yoksa menü bağlantıları görünür kalır, cam şerit hiç görünmez (inert).
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  var nav = document.getElementById("site-nav");
  var btns = Array.prototype.slice.call(document.querySelectorAll(".site-header__menu-btn,.cam__menu"));
  var cam = document.querySelector("[data-cam]");
  var head = document.querySelector(".site-header__inner");
  // Cam şerit: üst bölüm ekrandan çıkınca belirir, geri gelince kaybolur. Gizliyken odak ve dokunuş almaz.
  if (cam && head && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var acik = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
      cam.classList.toggle("is-acik", acik);
      cam.toggleAttribute("inert", !acik);
    }).observe(head);
  }
  if (!btns.length || !nav) return;
  function set(open) {
    btns.forEach(function (b) { b.setAttribute("aria-expanded", String(open)); });
    d.classList.toggle("menu-open", open);
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) set(false);
  });
  // Menü açıkken odak menüden ve düğmelerden çıkarsa (Tab ile arkadaki sayfaya) menü kapanır: odak görünmeyen öğelere gitmez
  document.addEventListener("focusin", function (e) {
    if (d.classList.contains("menu-open") && !nav.contains(e.target) && btns.indexOf(e.target) < 0) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && d.classList.contains("menu-open")) {
      set(false);
      var b = cam && cam.classList.contains("is-acik") ? btns[btns.length - 1] : btns[0];
      b.focus();
    }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", function (m) { if (m.matches) set(false); });
})();
