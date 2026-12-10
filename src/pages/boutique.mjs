// Dijital butik (/butik/): tek, sürekli bir WebGL (three.js) mekân. Yerleşim ve kamera rotası
// kullanıcının ChatGPT kurgu görsellerine göre: dış cephe → koridor → rotunda → ILUMA i / ONE / PRIME salonları.
// Mimari geometriyle kurulur; görsel olarak yalnızca ChatGPT kumaş görseli ve gerçek ürün fotoğrafları kullanılır.
// Fiyat/stok gösterilmez (doğrulanmadı); satın alma her ürünün kendi Shopier sayfasına gider.
import { boutique, hero, SHOPIER_STORE } from "../data/site.mjs";
import { collections, collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";

export function boutiquePage({ css, js, products, media }) {
  const items = products.map((p) => {
    const ph = media[p.slug].photos[0];
    const w = ph ? ph.widths[ph.widths.length - 1] : null;
    return {
      slug: p.slug,
      name: p.name,
      collection: p.collection,
      device: collectionOf(p).device,
      href: `../urunler/${p.slug}/`,
      shopier: p.shopierUrl,
      photo: ph ? `products/${p.slug}/photos/${ph.name}-${w}.jpg` : null,
    };
  });
  const data = {
    brand: boutique.brandName,
    city: "PARIS",
    collections: collections.map((c) => ({ id: c.id, label: c.label, device: c.device })),
    products: items,
    // Ana showroom'daki teşhir ürünü (ana sayfa vitrinindeki gerçek ekose kılıf, arka planı ayrılmış gerçek fotoğraf).
    feature: { name: hero.showcase.name, photo: `products/${hero.showcase.slug}/aci/frame-001.webp`, shopier: SHOPIER_STORE, href: "../" },
    velvet: "img/art-galeri-900.jpg",
    three: "vendor/three.module.min.js",
  };
  const stops = [
    ["giris", boutique.entranceLabel],
    ["koridor", "Koridor"],
    ["rotunda", "Showroom"],
    ...["iluma-i", "iluma-i-one", "iluma-i-prime"].map((id) => [id, collections.find((c) => c.id === id).label]),
  ];

  return layout({
    root: "../",
    path: "butik/",
    title: `Dijital Butik | ${boutique.brandName}`,
    description: "IQOS ILUMA kılıf koleksiyonlarını 3D dijital butikte gezin: ILUMA i, ILUMA i ONE ve ILUMA i PRIME salonları.",
    css,
    js,
    preloadItalic: false,
    main: `<section class="bq" data-bq data-src="assets/" aria-label="${esc(boutique.brandName)} dijital butik">
  <script type="application/json" data-bq-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  <div class="bq-canvas" data-bq-canvas tabindex="0" role="application" aria-roledescription="3D butik" aria-label="Dijital butik. Yukarı ve aşağı ok tuşlarıyla ilerleyin, sağ ve sol ok tuşlarıyla dönün, Enter ile karşınızdaki ürüne yaklaşın."></div>
  <div class="bq-top">
    <a class="bq-top__back" href="../">‹ Siteye dön</a>
    <p class="bq-top__brand">${esc(boutique.brandName)}<span>PARIS</span></p>
    <a class="bq-top__all" href="../urunler/">Tüm ürünler</a>
  </div>
  <div class="bq-loading" data-bq-loading><span>Butik hazırlanıyor…</span></div>
  <div class="bq-enter" data-bq-enter hidden>
    <p class="bq-enter__brand">${esc(boutique.brandName)}<span>PARIS</span></p>
    <button type="button" class="btn btn--cream bq-enter__btn" data-bq-go>Mağazaya Gir →</button>
  </div>
  <p class="bq-hint" data-bq-hint hidden>Yukarı kaydır: ilerle · Aşağı: geri · Sağa / sola: dön · Ürüne dokun: incele</p>
  <nav class="bq-nav" aria-label="Butik bölümleri" data-bq-nav hidden>${stops.map(([id, l]) => `<button type="button" class="bq-stop" data-bq-stop="${id}">${esc(l)}</button>`).join("")}</nav>
  <div class="bq-panel" data-bq-panel hidden role="dialog" aria-labelledby="bq-panel-name">
    <div class="bq-panel__photo" data-bq-zoom><img alt="" data-bq-img draggable="false"></div>
    <p class="bq-panel__device" data-bq-device></p>
    <h1 class="bq-panel__name" id="bq-panel-name" data-bq-name></h1>
    <p class="bq-panel__note">Gerçek ürün fotoğrafı · iki parmakla yakınlaştırın. 360° çekim henüz yok.</p>
    <div class="bq-panel__actions">
      <a class="btn btn--gold" data-bq-buy href="#" target="_blank" rel="noopener">Shopier’de Satın Al<span class="sr-only"> (yeni sekmede açılır)</span></a>
      <a class="btn btn--outline" data-bq-open href="#">Ürün sayfası</a>
    </div>
    <button type="button" class="bq-panel__back" data-bq-back>Mağazaya dön</button>
  </div>
  <div class="bq-fail" data-bq-fail hidden><p>Bu cihazda 3D butik açılamadı.</p><a class="btn btn--outline" href="../urunler/">Tüm ürünleri görün</a></div>
  <noscript><div class="bq-fail"><p>Butik için JavaScript gerekir.</p><a class="btn btn--outline" href="../urunler/">Tüm ürünler</a></div></noscript>
</section>`,
  });
}
