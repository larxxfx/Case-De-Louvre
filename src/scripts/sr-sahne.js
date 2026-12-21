// Koleksiyon Showroom'u (giriş bölümü): kaidenin üstündeki ürün halkası yavaşça döner; sürükleyerek çevrilir,
// model düğmesi halkadaki ürünleri değiştirir. Yalnızca transform ve opacity değişir (iPad'de akıcı).
// Her ürün tek fotoğraftır ve hep izleyiciye bakar: dönen halkadır, ürün 360° çevrilmez.
// Azaltılmış harekette halka kendiliğinden dönmez; sürükleme ve düğmeler çalışır.
(function () {
  var kok = document.querySelector("[data-sr]");
  if (!kok) return;
  var sahne = kok.querySelector("[data-sr-sahne]");
  var dunya = kok.querySelector(".sr__dunya");
  var azHareket = matchMedia("(prefers-reduced-motion: reduce)");
  var TUR = 46000; // bir tam tur (ms)
  var aci = 0, hedefHiz = (Math.PI * 2) / TUR, hiz = hedefHiz;
  var halka = null, ogeler = [], gorunur = true, son = 0, bekle = 0, raf = 0;
  var surukle = null;

  function sec(id) {
    var yeni = kok.querySelector('[data-sr-halka="' + id + '"]');
    if (!yeni) return;
    kok.querySelectorAll("[data-sr-model]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.srModel === id)); });
    var eski = halka;
    if (eski && eski !== yeni) {
      eski.classList.add("sr-cikis");
      setTimeout(function () { eski.hidden = true; eski.classList.remove("sr-cikis"); }, 260);
    }
    yeni.hidden = false;
    yeni.querySelectorAll("img[loading]").forEach(function (i) { i.removeAttribute("loading"); });
    yeni.classList.add("sr-giris");
    requestAnimationFrame(function () { requestAnimationFrame(function () { yeni.classList.remove("sr-giris"); }); });
    halka = yeni;
    ogeler = [].slice.call(yeni.querySelectorAll("[data-sr-urun]"));
    aci = 0;
    kok.classList.toggle("sr--bos", !ogeler.length);
    var b = kok.querySelector('[data-sr-model="' + id + '"]');
    var ad = kok.querySelector("[data-sr-adi]");
    if (ad && b && ogeler.length) ad.textContent = b.dataset.srLabel;
    var cta = kok.querySelector("[data-sr-cta]");
    if (cta) cta.setAttribute("href", (cta.getAttribute("href") || "").replace(/#.*$/, "") + "#" + (ogeler.length ? id : "aksesuar"));
    ciz();
  }

  function ciz() {
    var n = ogeler.length;
    if (!n) return;
    var w = dunya.clientWidth;
    var rx = w * 0.25, ry = w * 0.036; // mermerin üst yüzeyi (kaide görselinin elipsi)
    for (var i = 0; i < n; i++) {
      var a = aci + (i * Math.PI * 2) / n;
      var z = Math.cos(a); // 1 önde, -1 arkada
      var t = (z + 1) / 2;
      var x = Math.sin(a) * rx;
      var y = z * ry;
      var s = 0.66 + 0.34 * t;
      var el = ogeler[i];
      el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")";
      el.style.zIndex = String(Math.round(t * 100));
      el.style.opacity = (0.62 + 0.38 * t).toFixed(3);
      el.classList.toggle("sr-on", t > 0.92);
    }
  }

  function kare(zaman) {
    raf = 0;
    var dt = son ? Math.min(64, zaman - son) : 16;
    son = zaman;
    // Aşağıdaki ürün vitrini sürüklenirken (html.c3d-hareket) halka kare çizmez: parmak altındaki vitrin akıcı kalsın.
    if (document.documentElement.classList.contains("c3d-hareket")) { son = 0; }
    else if (!surukle && zaman > bekle && !azHareket.matches) {
      hiz += (hedefHiz - hiz) * 0.04;
      aci -= hiz * dt;
      ciz();
    } else if (!surukle && Math.abs(hiz) > 1e-6 && !azHareket.matches && zaman <= bekle) {
      // bırakılınca kısa süre ivmesiyle döner
      aci -= hiz * dt;
      hiz *= 0.94;
      ciz();
    }
    if (gorunur && !document.hidden) raf = requestAnimationFrame(kare);
  }
  function baslat() { if (!raf && gorunur && !document.hidden) { son = 0; raf = requestAnimationFrame(kare); } }

  // Sürükleme: yatay hareket halkayı çevirir. 6 px'ten fazla kayan dokunuş bağlantıyı açmaz.
  var kaydi = false;
  sahne.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 || !ogeler.length) return;
    surukle = { x: e.clientX, y: e.clientY, aci: aci, t: performance.now(), id: e.pointerId, son: e.clientX };
    kaydi = false;
  });
  sahne.addEventListener("pointermove", function (e) {
    if (!surukle || e.pointerId !== surukle.id) return;
    var dx = e.clientX - surukle.x;
    if (!kaydi && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - surukle.y)) {
      kaydi = true;
      try { sahne.setPointerCapture(e.pointerId); } catch (_) {}
      kok.classList.add("sr--surukle");
    }
    if (!kaydi) return;
    var rx = dunya.clientWidth * 0.25;
    var simdi = performance.now();
    var adim = (e.clientX - surukle.son) / rx;
    hiz = -adim / Math.max(8, simdi - surukle.t);
    surukle.son = e.clientX; surukle.t = simdi;
    aci = surukle.aci + dx / rx;
    ciz();
  });
  function birak(e) {
    if (!surukle || (e && e.pointerId !== surukle.id)) return;
    surukle = null;
    kok.classList.remove("sr--surukle");
    bekle = performance.now() + 2600;
    if (!isFinite(hiz) || Math.abs(hiz) > 0.01) hiz = 0;
  }
  sahne.addEventListener("pointerup", birak);
  sahne.addEventListener("pointercancel", birak);
  sahne.addEventListener("click", function (e) { if (kaydi) { e.preventDefault(); e.stopPropagation(); kaydi = false; } }, true);
  sahne.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // Klavye: odaklanan ürün öne gelir
  kok.addEventListener("focusin", function (e) {
    var li = e.target.closest && e.target.closest("[data-sr-urun]");
    if (!li) return;
    var i = ogeler.indexOf(li);
    if (i < 0) return;
    aci = -(i * Math.PI * 2) / ogeler.length;
    bekle = performance.now() + 4000;
    ciz();
  });
  sahne.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") bekle = Infinity; });
  sahne.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") bekle = performance.now() + 600; });

  kok.querySelectorAll("[data-sr-model]").forEach(function (b) {
    b.addEventListener("click", function () { sec(b.dataset.srModel); bekle = performance.now() + 900; });
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting; if (gorunur) baslat(); }, { rootMargin: "0px" }).observe(sahne);
  }
  document.addEventListener("visibilitychange", baslat);
  addEventListener("resize", ciz, { passive: true });

  var ilk = kok.querySelector('[data-sr-model][aria-pressed="true"]');
  sec(ilk ? ilk.dataset.srModel : "");
  kok.classList.add("sr--hazir");
  baslat();
})();
