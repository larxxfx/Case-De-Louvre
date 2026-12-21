// 21 Aralık 2026, sahibin kararı: sitede sepet ya da seçim listesi yok; ürün kartı doğrudan Shopier'e gider.
// Seçim listesi kodu duruyor ama kapalı: açmak için SECIM_LISTESI = true.
export const SECIM_LISTESI = false;
import { UCRETSIZ_KARGO_ESIK_KURUS, tlYaz } from "../data/kargo.mjs";
import { esc } from "./util.mjs";

// Ücretsiz kargo çubuğu (21 Aralık 2026). Bu site sipariş almaz; ödeme ve kargo ücreti Shopier'dedir. Ziyaretçi fiyatı
// doğrulanmış ürünleri "Seçimlerim"e ekler; çubuk seçimlerin toplamını ve 2.000 TL eşiğine kalan tutarı gösterir
// (src/scripts/kargo.js; seçimler yalnızca bu tarayıcıda, localStorage'da). Liste boşken çubuk hiç görünmez.
export function kargoBar() {
  return `<aside class="kargo-bar" data-kargo-bar data-esik="${UCRETSIZ_KARGO_ESIK_KURUS}" aria-label="Ücretsiz kargo durumu" hidden>
  <div class="kargo-bar__ic">
    <div class="kargo-bar__durum">
      <p class="kargo-bar__mesaj" data-kargo-mesaj aria-live="polite"></p>
      <div class="kargo-bar__ilerleme" role="progressbar" aria-label="Ücretsiz kargo eşiğine ilerleme (${esc(tlYaz(UCRETSIZ_KARGO_ESIK_KURUS))})" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-kargo-ilerleme><span></span></div>
    </div>
    <button class="kargo-bar__ac" type="button" aria-expanded="false" aria-controls="kargo-liste" data-kargo-ac>Seçimlerim <span data-kargo-adet>0</span></button>
  </div>
  <div class="kargo-bar__liste" id="kargo-liste" data-kargo-liste hidden>
    <ul data-kargo-kalemler></ul>
    <p class="kargo-bar__not">Seçimleriniz yalnızca bu cihazda saklanır. Siparişi her ürünün Shopier sayfasından verirsiniz; kargo ücreti Shopier ödemesinde hesaplanır.</p>
  </div>
</aside>`;
}

/** Ürün sayfası: fiyatı doğrulanmış ürün için "Seçimlerime ekle" düğmesi. Fiyat yoksa hiçbir şey. */
export function secimDugmesi(p) {
  if (p.price == null || p.stock === "out") return "";
  return `<button class="btn btn--outline pdp__secim" type="button" data-kargo-ekle data-slug="${esc(p.slug)}" data-ad="${esc(p.name)}" data-kurus="${Math.round(p.price * 100)}"${p.shopierUrl ? ` data-url="${esc(p.shopierUrl)}"` : ""}>Seçimlerime ekle</button>`;
}
