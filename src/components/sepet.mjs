import { UCRETSIZ_KARGO_ESIK_KURUS, tlYaz, esikMetni } from "../data/kargo.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";

// Sepet (21 Aralık 2026, sahibin isteği: "ücretsiz kargo şeridi sepet sistemi olsun").
// Shopier dışarıdan sepet kurmaya izin vermez (başka siteden ürün eklenecek bir sepet bağlantısı ya da arayüzü yok).
// Bu yüzden sepet bu sitede tutulur: ziyaretçi ürünleri ekler, toplamı ve 2.000 TL ücretsiz kargo eşiğine kalan tutarı
// görür, her ürünü tek dokunuşla kendi Shopier sayfasında açıp orada sepete ekler. Ödeme ve gerçek kargo ücreti Shopier'dedir.
// Sepet yalnızca bu tarayıcıda (localStorage "cdl-sepet") saklanır. Betik: src/scripts/sepet.js

/** Üst şerit: ücretsiz kargo duyurusu + eşiğe ilerleme çizgisi; dokununca sepet açılır. Sepet düğmesi sağ altta (sahibin notu "sepet burda olsun"). */
export function sepetSeridi() {
  return `<button class="duyuru" type="button" data-sepet-ac aria-controls="sepet" aria-haspopup="dialog" data-esik="${UCRETSIZ_KARGO_ESIK_KURUS}">
  ${icon("truck", "duyuru__ikon")}<span class="duyuru__mesaj" data-sepet-mesaj>${esikMetni()}</span>
  <span class="sr-only">, sepet: <span data-sepet-adet>0</span> ürün, sepeti aç</span>
  <span class="duyuru__parilti" aria-hidden="true"></span>
  <span class="duyuru__ilerleme" aria-hidden="true"><i data-sepet-cizgi></i></span>
</button>`;
}

/** Sağdan açılan sepet paneli. */
export function sepetPaneli({ root = "" } = {}) {
  return `<button class="sepet-yuzen" type="button" data-sepet-yuzen aria-controls="sepet" aria-haspopup="dialog" hidden>${icon("bag")}<span class="sepet-yuzen__adet" data-sepet-adet2>0</span><span class="sr-only"> ürün, sepeti aç</span></button>
<div class="sepet" id="sepet" data-sepet hidden>
  <div class="sepet__ortu" data-sepet-kapat></div>
  <section class="sepet__panel" role="dialog" aria-modal="true" aria-labelledby="sepet-baslik" tabindex="-1">
    <header class="sepet__ust">
      <p class="sepet__marka" aria-hidden="true">${icon("fleur")}</p>
      <h2 class="sepet__baslik" id="sepet-baslik">Sepetim</h2>
      <button class="sepet__kapat" type="button" data-sepet-kapat aria-label="Sepeti kapat">${icon("close")}</button>
    </header>
    <div class="sepet__kargo">
      <p class="sepet__kargo-metin" data-sepet-kargo aria-live="polite">${esikMetni()}</p>
      <div class="sepet__ilerleme" role="progressbar" aria-label="Ücretsiz kargo eşiğine ilerleme (${esc(tlYaz(UCRETSIZ_KARGO_ESIK_KURUS))})" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-sepet-ilerleme><span></span></div>
    </div>
    <div class="sepet__bos" data-sepet-bos>
      <p class="sepet__bos-baslik">Sepetiniz şimdilik boş.</p>
      <p>Beğendiğiniz kılıf ve kutuları “Sepete Ekle” ile buraya alın; toplamı ve ücretsiz kargoya kalan tutarı burada görün.</p>
      <a class="btn btn--outline" href="${root}urunler/" data-sepet-urunler>Ürünlere göz atın</a>
    </div>
    <ul class="sepet__liste" data-sepet-liste></ul>
    <footer class="sepet__alt" data-sepet-alt hidden>
      <p class="sepet__toplam"><span>Ara toplam</span><b data-sepet-toplam>0 TL</b></p>
      <p class="sepet__not">${icon("lock", "sepet__not-ikon")}<span>Ödeme Shopier’de güvenle yapılır. Shopier başka bir siteden sepet oluşturmaya izin vermediği için her ürünü “Shopier’de Al” ile kendi sayfasında açıp orada sepetinize eklersiniz. Kargo ücreti Shopier ödemesinde hesaplanır.</span></p>
    </footer>
  </section>
</div>`;
}

/** Ürünü sepete ekleme verisi (fiyatı ve Shopier sayfası olan ürünler). Yoksa boş. */
export function sepetVerisi(p) {
  if (p.price == null || !p.shopierUrl || p.stock === "out") return "";
  return ` data-sepet-urun data-slug="${esc(p.slug)}" data-ad="${esc(p.name)}" data-kurus="${Math.round(p.price * 100)}" data-url="${esc(p.shopierUrl)}"${p.gorsel ? ` data-gorsel="${esc(p.gorsel)}"` : ""}`;
}

/** "Sepete Ekle" düğmesi (ürün kartı, ürün sayfası). */
export function sepeteEkle(p, cls = "", { ikon = true } = {}) {
  const v = sepetVerisi(p);
  if (!v) return "";
  return `<button type="button" class="sepete-ekle${cls ? ` ${cls}` : ""}" data-sepet-ekle${v}>${ikon ? icon("bag") : ""}<span data-sepet-etiket>Sepete Ekle</span><span class="sr-only">: ${esc(p.name)}</span></button>`;
}
