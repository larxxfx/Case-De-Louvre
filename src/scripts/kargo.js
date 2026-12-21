// Ücretsiz kargo çubuğu (src/components/kargo-bar.mjs): seçimler localStorage'da ("cdl-secimler"), tutarlar kuruş (tamsayı).
// Eşik sayfadaki data-esik'ten okunur (src/data/kargo.mjs ile aynı tek ayar). Sipariş ya da ödeme yoktur.
(function () {
  var bar = document.querySelector("[data-kargo-bar]");
  if (!bar) return;
  var ESIK = parseInt(bar.dataset.esik, 10) || 200000, ANAHTAR = "cdl-secimler";
  var $ = function (s) { return bar.querySelector(s); };
  var oku = function () { try { var x = JSON.parse(localStorage.getItem(ANAHTAR) || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  var yaz = function (l) { try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); } catch (e) {} };
  var tl = function (k) { var t = Math.floor(k / 100), kr = k % 100; return String(t).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (kr ? "," + (kr < 10 ? "0" : "") + kr : "") + " TL"; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function ciz() {
    var l = oku(), toplam = 0, adet = 0;
    l.forEach(function (k) { toplam += k.kurus * k.adet; adet += k.adet; });
    bar.hidden = !l.length;
    document.documentElement.classList.toggle("kargo-acik", !!l.length);
    if (!l.length) return;
    var kalan = Math.max(0, ESIK - toplam), yuzde = Math.min(100, Math.round((toplam / ESIK) * 100));
    $("[data-kargo-mesaj]").innerHTML = kalan ? "Seçimleriniz <b>" + tl(toplam) + "</b> · Ücretsiz kargo için <b>" + tl(kalan) + "</b> daha ekleyin." : "Seçimleriniz <b>" + tl(toplam) + "</b> · Tebrikler! Kargonuz ücretsiz.";
    bar.classList.toggle("is-ucretsiz", !kalan);
    var il = $("[data-kargo-ilerleme]"); il.setAttribute("aria-valuenow", yuzde); il.firstElementChild.style.transform = "scaleX(" + yuzde / 100 + ")";
    $("[data-kargo-adet]").textContent = adet;
    $("[data-kargo-kalemler]").innerHTML = l.map(function (k, i) {
      return '<li><span class="kargo-bar__ad">' + (k.url ? '<a data-u="' + i + '" target="_blank" rel="noopener noreferrer">' + esc(k.ad) + '<span class="sr-only"> (yeni sekmede açılır)</span></a>' : esc(k.ad)) + "</span>" +
        '<span class="kargo-bar__adet"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + esc(k.ad) + ' adedini azalt">−</button><span>' + k.adet + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="' + esc(k.ad) + ' adedini artır">+</button></span>' +
        '<span class="kargo-bar__tutar">' + tl(k.kurus * k.adet) + "</span></li>";
    }).join("");
    // bağlantı adresi DOM ile verilir (yalnızca https://www.shopier.com/ adresleri)
    Array.prototype.forEach.call(bar.querySelectorAll("a[data-u]"), function (a) { var u = l[+a.dataset.u].url; if (/^https:\/\/www\.shopier\.com\//.test(u)) a.href = u; else a.replaceWith(document.createTextNode(l[+a.dataset.u].ad)); });
  }
  $("[data-kargo-ac]").addEventListener("click", function () {
    var ac = this.getAttribute("aria-expanded") !== "true";
    this.setAttribute("aria-expanded", String(ac)); $("[data-kargo-liste]").hidden = !ac;
  });
  $("[data-kargo-kalemler]").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-i]"); if (!b) return;
    var l = oku(), k = l[+b.dataset.i]; if (!k) return;
    k.adet += +b.dataset.d; if (k.adet < 1) l.splice(+b.dataset.i, 1);
    yaz(l); ciz();
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-kargo-ekle]"), function (b) {
    b.addEventListener("click", function () {
      var l = oku(), k = l.filter(function (x) { return x.slug === b.dataset.slug; })[0];
      if (k) k.adet++; else l.push({ slug: b.dataset.slug, ad: b.dataset.ad, kurus: parseInt(b.dataset.kurus, 10), adet: 1, url: b.dataset.url || "" });
      yaz(l); ciz(); b.textContent = "Seçimlerinize eklendi";
    });
  });
  addEventListener("storage", function (e) { if (e.key === ANAHTAR) ciz(); });
  ciz();
})();
