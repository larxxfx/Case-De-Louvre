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
