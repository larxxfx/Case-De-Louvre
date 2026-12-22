// Lookbook dergisi: bütün ürünler, sayfa çevirme (22 Aralık 2026, Apple Design ilkeleri). Ayrı dosyadır (assets/lookbook-dergi.js).
// Yayın 0 kapaktır; yayın k (1…n) k. ürünün yayınıdır: solda fotoğrafı, sağda adı, fiyatı ve Shopier bağlantısı.
// Sayfada yalnızca görünen yayın ve çevrilen tek yaprak vardır. Yaprak s ile s+1 yayınları arasındadır:
//   açı 0 → s yayını görünür, açı -180 → s+1 yayını görünür.
// Yaprak parmağa/fareye 1:1 eşlik eder; bırakınca hız ileri taşınır, tahmin edilen yere göre çevrilir ya da geri döner.
// Hareket kritik sönümlü bir yaydır, her zaman o anki açı ve hızdan başlar; yarıda tutulabilir ve tersine çevrilebilir.
// Arka arkaya basılan "sonraki" sayfaları sıraya alır. Azaltılmış hareket tercihinde sayfalar anında değişir.
(function () {
  var sahne = document.querySelector("[data-dergi]");
  if (!sahne) return;
  var bolum = sahne.closest("section");
  var kitap = sahne.querySelector(".dergi__kitap"), sol = sahne.querySelector("[data-dergi-sol]"), sag = sahne.querySelector("[data-dergi-sag]");
  var yap = sahne.querySelector("[data-yaprak]"), on = yap.children[0], arka = yap.children[1];
  var geri = bolum.querySelector("[data-dergi-geri]"), ileri = bolum.querySelector("[data-dergi-ileri]"), sayac = bolum.querySelector("[data-dergi-sayac]");
  var git = [].slice.call(bolum.querySelectorAll("[data-dergi-git]"));
  var az = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ikon = sahne.querySelector("[data-dergi-ikon]");
  var FLEUR = ikon ? ikon.content.children[0].outerHTML : "", OK = ikon ? ikon.content.children[1].outerHTML : "";
  var KAPAK_SOL = sol.innerHTML, KAPAK_SAG = sag.innerHTML;
  var U = [], n = +sahne.getAttribute("data-dergi-adet") || 0, kok = "";
  var cur = 0;            // görünen yayın (yaprak yokken)
  var s = -1;             // yaprağın bağladığı ilk yayın (yaprak yokken -1)
  var A = 0, V = 0, H = 0, raf = 0, sira = 0;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function adres(u) { return /^https?:/.test(u) ? u : kok + u; }
  function no(k) { var t = String(k); return (t.length < 3 ? "00".slice(t.length - 1) : "") + t; }
  function solHtml(k) {
    if (k === 0 || !U[k - 1]) return KAPAK_SOL;
    var u = U[k - 1];
    return '<div class="dergi__vitrin"><p class="dergi__no">N° ' + no(k) + " · " + esc(u[1]) + '</p><figure class="dergi__cerceve"><img src="' + esc(adres(u[4])) +
      '" width="1000" height="1000" alt="' + esc(u[1] + " " + u[0]) + '" decoding="async" draggable="false"></figure></div>';
  }
  function sagHtml(k) {
    if (k === 0 || !U[k - 1]) return KAPAK_SAG;
    var u = U[k - 1], dis = /^https?:/.test(u[3]);
    return '<div class="dergi__yazi"><p class="dergi__no">' + esc(u[1]) + "</p>" + FLEUR + '<h3 class="dergi__baslik">' + esc(u[0]) + "</h3>" +
      (u[2] ? '<p class="dergi__fiyat">' + esc(u[2]) + "</p>" : "") +
      '<a class="dergi__cta" href="' + esc(adres(u[3])) + '"' + (dis ? ' target="_blank" rel="noopener"' : "") + "><span>" + (dis ? "Shopier’de İncele" : "Ürünü İncele") + "</span>" + OK +
      (dis ? '<span class="sr-only"> (Shopier’de yeni sekmede açılır)</span>' : "") + '</a><p class="dergi__marka">CASE DE LUEVRA</p></div>';
  }
  function onYukle(k) { // komşu yayınların fotoğrafını önceden indir
    for (var d = -1; d <= 2; d++) { var u = U[k + d - 1]; if (u && !u.y) { u.y = 1; new Image().src = adres(u[4]); } }
  }
  function gorunen() { return s < 0 ? cur : (H === -180 ? s + 1 : s); }
  function yazSayac() {
    var k = gorunen();
    if (sayac) sayac.textContent = k === 0 ? "Kapak" : k + " / " + n;
    if (geri) geri.disabled = k === 0;
    if (ileri) ileri.disabled = k >= n || !U.length;
    git.forEach(function (b, i) {
      var bas = +b.getAttribute("data-dergi-git"), bit = git[i + 1] ? +git[i + 1].getAttribute("data-dergi-git") : n + 1;
      b.setAttribute("aria-pressed", k >= bas && k < bit ? "true" : "false");
    });
  }
  function ciz() {
    var t = Math.min(1, Math.max(0, -A / 180)), g = Math.sin(t * Math.PI);
    yap.style.setProperty("--a", A.toFixed(2));
    yap.style.setProperty("--g", g.toFixed(3));
    // Alttaki sayfaya düşen gölge: yaprak sağdayken sağ, soldayken sol sayfa kararır
    kitap.style.setProperty("--gs", (t < 0.5 ? g : 0).toFixed(3));
    kitap.style.setProperty("--gl", (t >= 0.5 ? g : 0).toFixed(3));
  }
  // Yaprağı s ile s+1 yayınları arasına kur
  function kur(k) {
    s = k;
    sol.innerHTML = solHtml(s); sag.innerHTML = sagHtml(s + 1);
    on.innerHTML = sagHtml(s); arka.innerHTML = solHtml(s + 1);
    yap.hidden = false; kitap.classList.add("is-cevriliyor");
  }
  function birak() { // yaprak yerine oturdu: yayını tek sayfa çiftine indir
    cur = A <= -90 ? s + 1 : s; s = -1;
    sol.innerHTML = solHtml(cur); sag.innerHTML = sagHtml(cur);
    yap.hidden = true; kitap.classList.remove("is-cevriliyor");
    kitap.style.setProperty("--gs", 0); kitap.style.setProperty("--gl", 0);
    onYukle(cur); yazSayac();
    if (sira > 0) { sira--; sonraki(Math.min(0, V)); } else if (sira < 0) { sira++; onceki(Math.max(0, V)); }
  }
  // Kritik sönümlü yay (geri sekme yok); yanıt ~0,5 sn. Başlangıç hızı derece/sn.
  function hedefle(h, hiz) {
    H = h; if (hiz !== undefined) V = hiz;
    cancelAnimationFrame(raf); raf = 0;
    yazSayac();
    if (az) { A = h; V = 0; ciz(); birak(); return; }
    var w = 2 * Math.PI / 0.5, son = performance.now();
    (function adim(t) {
      var dt = Math.min(0.032, Math.max(0, (t - son) / 1000)); son = t;
      V += (-w * w * (A - H) - 2 * w * V) * dt; A += V * dt;
      // Sırada bekleyen sayfa varsa yaprak oturmayı beklemeden bırakılır; hız bir sonrakine geçer
      var erken = (sira > 0 && H === -180 && A < -168) || (sira < 0 && H === 0 && A > -12);
      if (erken || (Math.abs(A - H) < 0.2 && Math.abs(V) < 6)) { A = H; raf = 0; ciz(); birak(); return; }
      ciz(); raf = requestAnimationFrame(adim);
    })(son);
  }
  function sonraki(hiz) {
    if (s >= 0) { // yaprak hareket hâlinde
      if (H === 0) { sira = 0; hedefle(-180, V); return; } // geri gidiyordu: yönü çevir
      if (s + 1 + sira < n) sira++;
      return;
    }
    if (cur >= n) return;
    kur(cur); A = 0; ciz(); hedefle(-180, hiz || 0);
  }
  function onceki(hiz) {
    if (s >= 0) {
      if (H === -180) { sira = 0; hedefle(0, V); return; }
      if (s + sira > 0) sira--;
      return;
    }
    if (cur <= 0) return;
    kur(cur - 1); A = -180; ciz(); hedefle(0, hiz || 0);
  }
  function atla(k) { // koleksiyona git: kısa bir solma ile yayın değişir
    k = Math.max(0, Math.min(n, k));
    cancelAnimationFrame(raf); raf = 0; sira = 0; s = -1; yap.hidden = true; kitap.classList.remove("is-cevriliyor");
    var degis = function () { cur = k; sol.innerHTML = solHtml(k); sag.innerHTML = sagHtml(k); onYukle(k); yazSayac(); };
    if (az || !kitap.animate) { degis(); return; }
    var a = kitap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" });
    a.onfinish = function () { degis(); a.cancel(); kitap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" }); };
  }

  // Ürün listesi ayrı dosyadan gelir; gelene kadar yalnızca kapak vardır
  // Dergi ekrana yaklaşınca okunur; sayfanın açılışında ve başka bölümler kaydırılırken iş yapılmaz
  var veri = sahne.getAttribute("data-dergi-veri");
  function oku() {
    if (!veri || !n) return;
    var url = new URL(veri, location.href); veri = null;
    kok = new URL("../", url).href;
    fetch(url.href).then(function (r) { return r.json(); }).then(function (d) {
      U = d; n = d.length; yazSayac();
      (window.requestIdleCallback || setTimeout)(function () { onYukle(cur); });
    }).catch(function () { n = 0; yazSayac(); });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); oku(); } }, { rootMargin: "0px 0px 120px 0px" });
    io.observe(sahne);
  } else oku();

  if (ileri) ileri.addEventListener("click", function () { if (U.length) sonraki(0); });
  if (geri) geri.addEventListener("click", function () { onceki(0); });
  git.forEach(function (b) { b.addEventListener("click", function () { if (U.length) atla(+b.getAttribute("data-dergi-git")); }); });
  sahne.addEventListener("keydown", function (e) {
    if (e.target !== sahne) return;
    if (e.key === "ArrowRight") { e.preventDefault(); if (U.length) sonraki(0); } else if (e.key === "ArrowLeft") { e.preventDefault(); onceki(0); }
  });

  // Sürükleme
  var id = null, x0, y0, yon, a0, g, w;
  kitap.addEventListener("pointerdown", function (e) {
    if (id !== null || !e.isPrimary || e.button > 0 || e.target.closest("a,button") || !U.length) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; yon = 0; g = [e]; w = kitap.offsetWidth / 2;
  });
  kitap.addEventListener("pointermove", function (e) {
    if (e.pointerId !== id) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    if (!yon) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (e.pointerType !== "mouse" && Math.abs(dx) < Math.abs(dy) * 1.1) { id = null; return; }
      sira = 0;
      if (s >= 0) { cancelAnimationFrame(raf); raf = 0; } // hareket hâlindeki yaprağı yakala
      else if (dx < 0 && cur < n) { kur(cur); A = 0; }
      else if (dx > 0 && cur > 0) { kur(cur - 1); A = -180; }
      else { id = null; return; }
      yon = 1; a0 = A; x0 = e.clientX; dx = 0; V = 0;
      try { kitap.setPointerCapture(id); } catch (_) {}
    }
    var a = a0 + (dx / w) * 180;
    A = a > 0 ? a * 0.25 : a < -180 ? -180 + (a + 180) * 0.25 : a; // kenarda yumuşak direnç
    ciz();
    g.push(e); if (g.length > 6) g.shift();
  });
  function surukBitti(e) {
    if (e.pointerId !== id) return;
    id = null;
    if (!yon || s < 0) return;
    var a = g[0], b = g[g.length - 1], dt = (b.timeStamp - a.timeStamp) / 1000;
    var v = dt > 0 ? ((b.clientX - a.clientX) / w) * 180 / dt : 0; // derece/sn
    hedefle(A + v * 0.2 < -90 ? -180 : 0, v);
  }
  kitap.addEventListener("pointerup", surukBitti);
  kitap.addEventListener("pointercancel", surukBitti);
  kitap.addEventListener("dragstart", function (e) { e.preventDefault(); });
  yazSayac();
})();
