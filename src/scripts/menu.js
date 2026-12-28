// Mobil menü aç/kapa ve kaydırınca beliren cam şerit. JS yoksa menü bağlantıları görünür kalır, cam şerit hiç görünmez (inert).
(function () {
  var d = document.documentElement;
  d.classList.add("js");
  var nav = document.getElementById("site-nav");
  var btns = Array.prototype.slice.call(document.querySelectorAll(".site-header__menu-btn,.cam__menu"));
  var cam = document.querySelector("[data-cam]");
  var head = document.querySelector(".site-header__inner");
  // Cam şerit: üst bölüm ekrandan çıkınca belirir, geri gelince kaybolur. Gizliyken odak ve dokunuş almaz.
  // Büyük logo, başlık satırının altına taşabilir: şerit ancak hem satır hem marka yazısı ekrandan çıkınca belirir,
  // yoksa ince cam şerit, hâlâ görünen marka yazısının üstüne biner.
  if (cam && head && "IntersectionObserver" in window) {
    var izle = [head], durum = new Map();
    var marka = document.querySelector(".site-header .brand");
    if (marka) izle.push(marka);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { durum.set(e.target, !e.isIntersecting && e.boundingClientRect.top < 0); });
      var acik = izle.every(function (el) { return durum.get(el) === true; });
      cam.classList.toggle("is-acik", acik);
      cam.toggleAttribute("inert", !acik);
    });
    izle.forEach(function (el) { io.observe(el); });
  }
  // Henüz yüklenmemiş fotoğraflar yüklenince yumuşakça belirir. Showroom ve döner vitrin hariç: orada kartlar sürüklenirken
  // aynı anda birçok fotoğrafın saydamlık geçişi tableti yavaşlatıyordu. Yüklenemezse görünür kalır.
  // Döner vitrinli sayfalarda hiç uygulanmaz: vitrin sürüklenirken alttaki ızgaranın fotoğrafları yüklenip aynı anda solarsa
  // tablette kare kaybı oluyordu.
  if (!document.querySelector("[data-c3d]")) Array.prototype.forEach.call(document.querySelectorAll('main img[loading="lazy"]'), function (img) {
    if (img.complete || img.closest(".sr, .c3d, [data-c3d], [data-dergi]")) return;
    img.classList.add("yuk");
    function bitti() {
      img.classList.add("yuk-bitti"); img.classList.remove("yuk");
      setTimeout(function () { img.classList.remove("yuk-bitti"); }, 700);
    }
    img.addEventListener("load", bitti, { once: true });
    img.addEventListener("error", bitti, { once: true });
  });
  // Ücretsiz kargo notu (telefon/tablet): belirdikten sonra ilk kaydırmada kaybolur, okunan içeriğin önünde durmaz.
  setTimeout(function () {
    addEventListener("scroll", function () { d.classList.add("kargo-not-kapali"); }, { once: true, passive: true });
  }, 1600);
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

// Yüzen sepet düğmesi Showroom'un model kartlarının üstüne denk gelirse (telefonda ve dikey iPad'de ilk ekranın
// altı) kartların görünüşüne dokunmadan düğme o an saydamlaşıp dokunmayı kartlara bırakır; kartlar düğmenin
// hizasından çıkınca hemen geri gelir. Sepet her zaman üst bölümdeki kargo notundan ve ürünlerden de açılır.
(function () {
  var b = document.querySelector("[data-sepet-yuzen]"), m = document.querySelector(".sr__modeller");
  if (!b || !m || !("IntersectionObserver" in window)) return;
  var bekle = 0;
  function bak() {
    bekle = 0;
    var r = m.getBoundingClientRect(), d = b.getBoundingClientRect();
    var ust = d.top, alt = d.bottom, sol = d.left, sag = d.right;
    var carp = r.top < alt && r.bottom > ust && r.left < sag && r.right > sol;
    b.classList.toggle("is-cekil", carp);
  }
  function iste() { if (!bekle) bekle = requestAnimationFrame(bak); }
  new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { addEventListener("scroll", iste, { passive: true }); addEventListener("resize", iste); iste(); }
    else { removeEventListener("scroll", iste); removeEventListener("resize", iste); b.classList.remove("is-cekil"); }
  }).observe(m);
})();
