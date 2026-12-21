// Giriş: "MAĞAZAYA GİR"e basınca kapılar açılır (21 Aralık 2026, Emir: "kapıların açılacağı şekilde bir giriş").
// Giriş görseli ortadan ikiye ayrılır; iki kanat menteşeleri ekranın kenarında olacak şekilde içeri doğru açılır,
// arkadan mağazanın sıcak ışığı yayılır, sonra mağaza sayfası açılır. Yalnızca transform ve opacity canlandırılır
// (telefonda ve iPad'de akıcı). "Hareketi azalt" tercihinde ya da yeni sekmede açılışta doğrudan geçilir.
(function () {
  var btn = document.querySelector(".cephe__btn"), img = document.querySelector(".cephe__foto img");
  if (!btn || !img) return;
  var gidiyor = false;
  btn.addEventListener("click", function (e) {
    if (gidiyor || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var src = img.currentSrc || img.src, r = img.getBoundingClientRect();
    if (!src || !r.width) return;
    e.preventDefault(); gidiyor = true;
    var hedef = btn.href, W = innerWidth, H = innerHeight;
    var kat = document.createElement("div");
    kat.className = "kapi"; kat.setAttribute("aria-hidden", "true");
    kat.innerHTML = '<div class="kapi__isik"></div><div class="kapi__kanat kapi__kanat--sol"><img alt=""></div><div class="kapi__kanat kapi__kanat--sag"><img alt=""></div>';
    var kanatlar = kat.querySelectorAll(".kapi__kanat");
    for (var i = 0; i < 2; i++) {
      var k = kanatlar[i], im = k.querySelector("img");
      im.src = src;
      // her kanatta görsel ekrandaki yerinde durur; sağ kanat kendi kutusunun yarısı kadar sola kaydırılır
      im.style.cssText = "position:absolute;top:" + r.top + "px;left:" + (r.left - (i ? W / 2 : 0)) + "px;width:" + r.width + "px;height:" + r.height + "px;max-width:none";
    }
    document.body.appendChild(kat);
    var bitti = false;
    function git() { if (bitti) return; bitti = true; location.href = hedef; }
    // görsel önbellekte olduğundan hemen çizilir; iki kare bekleyip asıl görseli gizle ve kanatları aç
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.documentElement.classList.add("kapi-acik");
        setTimeout(git, 1150);
      });
    });
    setTimeout(git, 2200); // her ihtimale karşı
  });
  // geri tuşuyla dönülünce (sayfa önbellekten gelir) giriş kapalı haline döner
  addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    gidiyor = false;
    document.documentElement.classList.remove("kapi-acik");
    var k = document.querySelector(".kapi"); if (k) k.remove();
  });
})();
