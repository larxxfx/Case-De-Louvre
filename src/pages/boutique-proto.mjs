// Butik prototipi (/butik/prototip/): yalnızca giriş kapısı + mermer koridor + tek ürün sergileme alanı.
// Kalite onaylanmadan diğer salonlara geçilmez (kullanıcı kararı). Mevcut /butik/ sayfası olduğu gibi kalır.
// Görseller: ChatGPT mağaza görselleri (koridor görseli + malzeme paleti) ve gerçek ürün fotoğrafı; mimari geometriyle kurulur.
import { boutique, hero, SHOPIER_STORE } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";

export function boutiqueProtoPage({ css, js }) {
  const data = {
    brand: boutique.brandName,
    city: "PARIS",
    product: {
      name: hero.showcase.name,
      device: "Teşhir ürünü",
      // Gerçek ürün fotoğrafı, yalnızca arka planı ayrılmış (ana sayfa vitrinindeki onaylı dosya). Desen, renk ve form değişmedi.
      photo: `products/${hero.showcase.slug}/aci/frame-001.webp`,
      aspect: 900 / 1300,
      shopier: SHOPIER_STORE,
      href: "../../",
    },
    // ChatGPT'nin malzeme paletinden (görsel 02: Mermer Doku, Kadife Kumaş, Altın Detay) kesilen dokular; içerik değiştirilmedi.
    marble: "img/mat-mermer.jpg",
    velvet: "img/mat-kadife.jpg",
    gold: "img/mat-altin.jpg",
    // ChatGPT'nin yazısız koridor görseli (görsel 05): koridorun ilk görünümü birebir bu görseldir.
    plate: "img/magaza-koridor-1536.jpg",
    plateSmall: "img/magaza-koridor-1024.jpg",
    plateAspect: 1536 / 1024,
    three: "vendor/three.module.min.js",
  };
  return layout({
    root: "../../",
    path: "butik/prototip/",
    title: `Butik prototipi | ${boutique.brandName}`,
    description: "Dijital butik prototipi: giriş, mermer koridor ve ürün sergileme alanı.",
    css,
    js,
    preloadItalic: false,
    main: `<section class="bq" data-bp data-src="assets/" aria-label="${esc(boutique.brandName)} butik prototipi">
  <script type="application/json" data-bq-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  <div class="bq-canvas" data-bq-canvas tabindex="0" role="application" aria-roledescription="3D butik" aria-label="Butik koridoru. Yukarı ve aşağı ok tuşlarıyla ilerleyin, sağ ve sol ok tuşlarıyla yana geçin, Enter ile ürüne yaklaşın."></div>
  <div class="bq-top">
    <a class="bq-top__back" href="../../">‹ Siteye dön</a>
    <p class="bq-top__brand">${esc(boutique.brandName)}<span>PARIS</span></p>
    <a class="bq-top__all" href="../../urunler/">Tüm ürünler</a>
  </div>
  <div class="bq-loading" data-bq-loading><span>Butik hazırlanıyor…</span></div>
  <div class="bq-enter" data-bq-enter hidden>
    <button type="button" class="btn btn--cream bq-enter__btn" data-bq-go>Mağazaya Gir →</button>
  </div>
  <p class="bq-hint" data-bq-hint hidden>Yukarı kaydır: ilerle · Aşağı: geri · Sağa / sola: yana geç · Ürüne dokun: yaklaş</p>
  <div class="bq-panel" data-bq-panel hidden role="dialog" aria-labelledby="bq-panel-name">
    <div class="bq-panel__photo bq-panel__photo--cut"><img alt="" data-bq-img draggable="false"></div>
    <p class="bq-panel__device" data-bq-device></p>
    <h1 class="bq-panel__name" id="bq-panel-name" data-bq-name></h1>
    <p class="bq-panel__note">Gerçek ürün fotoğrafı. 360° çekim henüz yok.</p>
    <div class="bq-panel__actions">
      <a class="btn btn--gold" data-bq-buy href="#" target="_blank" rel="noopener">Shopier’de Satın Al<span class="sr-only"> (yeni sekmede açılır)</span></a>
    </div>
    <button type="button" class="bq-panel__back" data-bq-back>Koridora dön</button>
  </div>
  <div class="bq-fail" data-bq-fail hidden><p>Bu cihazda 3D butik açılamadı.</p><a class="btn btn--outline" href="../../urunler/">Tüm ürünleri görün</a></div>
  <noscript><div class="bq-fail"><p>Butik için JavaScript gerekir.</p><a class="btn btn--outline" href="../../urunler/">Tüm ürünler</a></div></noscript>
</section>`,
  });
}
