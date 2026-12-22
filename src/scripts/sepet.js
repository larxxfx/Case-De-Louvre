// Sepet (src/components/sepet.mjs): ürünler localStorage'da ("cdl-sepet"), tutarlar kuruş (tamsayı). Ödeme yoktur;
// her ürün kendi Shopier sayfasında açılır. Yalnızca https://www.shopier.com/ ve https://cdn.shopier.app/ adresleri kullanılır.
(function () {
  var kok = document.querySelector("[data-sepet]"), serit = document.querySelector("[data-sepet-ac]");
  if (!kok || !serit) return;
  var ESIK = parseInt(serit.dataset.esik, 10) || 200000, ANAHTAR = "cdl-sepet";
  var panel = kok.querySelector(".sepet__panel"), $ = function (s) { return kok.querySelector(s); };
  var VARSAYILAN = serit.querySelector("[data-sepet-mesaj]").textContent;
  var oku = function () { try { var x = JSON.parse(localStorage.getItem(ANAHTAR) || "[]"); return Array.isArray(x) ? x.filter(function (k) { return k && k.slug && k.kurus > 0 && k.adet > 0; }) : []; } catch (e) { return []; } };
  var yaz = function (l) { try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); } catch (e) {} };
  var tl = function (k) { var t = Math.floor(k / 100), kr = k % 100; return String(t).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (kr ? "," + (kr < 10 ? "0" : "") + kr : "") + " TL"; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var guvenli = function (u, kok) { return typeof u === "string" && u.indexOf(kok) === 0 ? u : ""; };
  var IKON = { plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>' };

  function ciz() {
    var l = oku(), toplam = 0, adet = 0;
    l.forEach(function (k) { toplam += k.kurus * k.adet; adet += k.adet; });
    var kalan = Math.max(0, ESIK - toplam), yuzde = Math.min(100, Math.round((toplam / ESIK) * 100));
    var mesaj = !l.length ? VARSAYILAN : kalan ? "Ücretsiz kargoya " + tl(kalan) + " kaldı" : "Tebrikler, kargonuz ücretsiz";
    serit.querySelector("[data-sepet-mesaj]").textContent = mesaj;
    serit.querySelector("[data-sepet-adet]").textContent = adet;
    serit.querySelector("[data-sepet-cizgi]").style.transform = "scaleX(" + yuzde / 100 + ")";
    serit.classList.toggle("is-dolu", !!l.length);
    if (yuzen) { yuzen.querySelector("[data-sepet-adet2]").textContent = adet; yuzen.classList.toggle("is-dolu", !!l.length); konum(); }
    serit.classList.toggle("is-ucretsiz", !!l.length && !kalan);
    $("[data-sepet-kargo]").innerHTML = !l.length ? esc(VARSAYILAN) : kalan ? "Ücretsiz kargo için <b>" + tl(kalan) + "</b> daha ekleyin." : "<b>Tebrikler!</b> Siparişiniz ücretsiz kargo tutarına ulaştı.";
    var il = $("[data-sepet-ilerleme]"); il.setAttribute("aria-valuenow", yuzde); il.firstElementChild.style.transform = "scaleX(" + yuzde / 100 + ")";
    kok.classList.toggle("is-ucretsiz", !!l.length && !kalan);
    $("[data-sepet-bos]").hidden = !!l.length;
    $("[data-sepet-alt]").hidden = !l.length;
    $("[data-sepet-toplam]").textContent = tl(toplam);
    $("[data-sepet-liste]").innerHTML = l.map(function (k, i) {
      var g = guvenli(k.gorsel, "https://cdn.shopier.app/");
      return '<li class="sepet__kalem' + (k.acildi ? " is-acildi" : "") + '">' +
        '<span class="sepet__foto">' + (g ? '<img data-g="' + i + '" alt="" width="72" height="72" loading="lazy" referrerpolicy="no-referrer">' : "") + "</span>" +
        '<span class="sepet__bilgi"><span class="sepet__ad">' + esc(k.ad) + '</span><span class="sepet__fiyat">' + tl(k.kurus) + "</span>" +
        '<span class="sepet__adet"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + esc(k.ad) + (k.adet > 1 ? ' adedini azalt' : ' ürününü sepetten çıkar') + '">' + IKON.minus + '</button><span aria-live="polite">' + k.adet + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="' + esc(k.ad) + ' adedini artır">' + IKON.plus + "</button></span></span>" +
        '<span class="sepet__sag"><b class="sepet__tutar">' + tl(k.kurus * k.adet) + '</b>' +
        (guvenli(k.url, "https://www.shopier.com/") ? '<a class="sepet__al" data-u="' + i + '" target="_blank" rel="noopener noreferrer">' + (k.acildi ? "Açıldı" : "Shopier’de Al") + IKON.ok + '<span class="sr-only"> (yeni sekmede açılır)</span></a>' : "") +
        '<button type="button" class="sepet__sil" data-sil="' + i + '">Kaldır<span class="sr-only">: ' + esc(k.ad) + "</span></button></span></li>";
    }).join("");
    Array.prototype.forEach.call(kok.querySelectorAll("a[data-u]"), function (a) { a.href = l[+a.dataset.u].url; });
    Array.prototype.forEach.call(kok.querySelectorAll("img[data-g]"), function (im) { im.src = l[+im.dataset.g].gorsel; });
  }

  // Sepet düğmesi (sahibin isteği): her sayfada sağ altta sabit durur, içindeki sayı sepetteki ürün adedidir
  var yuzen = document.querySelector("[data-sepet-yuzen]"), dolu = false;
  function konum() { if (yuzen && yuzen.hidden) yuzen.hidden = false; }
  if (yuzen) { yuzen.addEventListener("click", function () { ac(); }); }
  var onceki = null;
  function ac() {
    onceki = document.activeElement; ciz(); kok.hidden = false;
    document.documentElement.classList.add("sepet-acik");
    requestAnimationFrame(function () { kok.classList.add("is-acik"); panel.focus(); });
    serit.setAttribute("aria-expanded", "true");
  }
  function kapat() {
    kok.classList.remove("is-acik"); serit.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("sepet-acik");
    setTimeout(function () { if (!kok.classList.contains("is-acik")) kok.hidden = true; }, 520);
    if (onceki && onceki.focus) onceki.focus();
  }
  serit.setAttribute("aria-expanded", "false");
  serit.addEventListener("click", ac);
  Array.prototype.forEach.call(kok.querySelectorAll("[data-sepet-kapat]"), function (b) { b.addEventListener("click", kapat); });
  var urunlerLink = $("[data-sepet-urunler]");
  urunlerLink.addEventListener("click", function (e) {
    var hedef = document.getElementById("urunler") || document.getElementById("katalog");
    if (hedef) { e.preventDefault(); kapat(); hedef.scrollIntoView({ behavior: "smooth" }); }
  });
  kok.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { kapat(); return; }
    if (e.key !== "Tab") return;
    var f = Array.prototype.filter.call(panel.querySelectorAll("a[href],button:not([disabled])"), function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  $("[data-sepet-liste]").addEventListener("click", function (e) {
    var l = oku(), b = e.target.closest("button[data-i]"), s = e.target.closest("button[data-sil]"), a = e.target.closest("a[data-u]");
    if (b) { var k = l[+b.dataset.i]; if (!k) return; k.adet += +b.dataset.d; if (k.adet < 1) l.splice(+b.dataset.i, 1); }
    else if (s) l.splice(+s.dataset.sil, 1);
    else if (a) { if (l[+a.dataset.u]) l[+a.dataset.u].acildi = true; }
    else return;
    yaz(l); setTimeout(ciz, a ? 50 : 0);
  });

  function ekle(v) {
    var l = oku(), k = l.filter(function (x) { return x.slug === v.slug; })[0];
    if (k) k.adet++; else l.push({ slug: v.slug, ad: v.ad, kurus: parseInt(v.kurus, 10), adet: 1, url: guvenli(v.url, "https://www.shopier.com/"), gorsel: guvenli(v.gorsel || "", "https://cdn.shopier.app/") });
    yaz(l); ciz();
    serit.classList.remove("is-zipla"); void serit.offsetWidth; serit.classList.add("is-zipla");
    // Görsel tepkiyle aynı karede kısa bir titreşim (destekleyen telefonlarda)
    if (navigator.vibrate && !matchMedia("(prefers-reduced-motion: reduce)").matches) try { navigator.vibrate(8); } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-sepet-ekle]");
    if (!b) return;
    var kaynak = b.hasAttribute("data-sepet-urun") ? b : null;
    // Vitrin şeridi: düğme etkin kartın ürününü ekler
    if (!kaynak) { var p = b.closest("[data-c3d-panel]") || b.closest(".c3d"); kaynak = p && p.querySelector(".c3d__card.is-active[data-sepet-urun]"); }
    if (!kaynak) return;
    e.preventDefault();
    ekle(kaynak.dataset);
    var et = b.querySelector("[data-sepet-etiket]");
    if (et) { et.textContent = "Sepete eklendi"; b.classList.add("is-eklendi"); clearTimeout(b._t); b._t = setTimeout(function () { et.textContent = "Sepete Ekle"; b.classList.remove("is-eklendi"); }, 1800); }
  });
  addEventListener("storage", function (e) { if (e.key === ANAHTAR) ciz(); });
  ciz();
})();
