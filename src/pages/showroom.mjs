// 3D showroom prototipi (/showroom/): yalnızca SHOWROOM=1 ile derlenir; yayına ve site haritasına girmez (noindex).
// Ürünler gerçek katalog fotoğraflarıdır (tools/prepare_showroom.py): her açı ayrı bir fotoğraf katmanı. Açılar arasında
// kare üretilmez; bu bir 2.5D sunumdur, 360° çekim değildir. Fiyat ve stok verisi doğrulanmadığı için gösterilmez.
import fs from "node:fs";
import { site } from "../data/site.mjs";
import { collectionOf } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";

// Açılar, fotoğrafta görünenle adlandırılır (cihazın ön/arka tanımı tedarikçiden doğrulanmadı).
const VIEW_LABELS = ["Ek yeri tarafı", "Pencere tarafı", "Geniş yüz"];

export function showroomPage({ css, js, products }) {
  const manifest = JSON.parse(fs.readFileSync(new URL("../assets/showroom/manifest.json", import.meta.url)));
  const items = Object.keys(manifest).map((slug) => {
    const p = products.find((x) => x.slug === slug);
    if (!p) throw new Error(`showroom: ${slug} katalogda yok`);
    return {
      slug,
      name: p.name,
      code: p.code || null,
      device: collectionOf(p).device,
      href: `../urunler/${slug}/`,
      shopier: p.shopierUrl,
      price: p.price,
      views: manifest[slug].map((v, i) => ({ src: `showroom/${slug}/aci-${v.n}`, aspect: v.w / v.h, label: VIEW_LABELS[i] || `Görünüm ${i + 1}` })),
      main: manifest[slug].length - 1,
    };
  });
  const data = { three: "vendor/three.module.min.js", products: items, instagram: site.instagram.url };
  const first = items[Math.floor(items.length / 2)];

  return layout({
    root: "../",
    path: "showroom/",
    title: `Showroom | ${site.brand}`,
    description: "CASE DE LUEVRA IQOS ILUMA kılıflarını havada süzülen bir 3D showroom'da inceleyin.",
    css,
    js,
    bare: true,
    noindex: true,
    preloadItalic: false,
    main: `<section class="sr" data-sr data-src="assets/" aria-label="${esc(site.brand)} showroom">
  <script type="application/json" data-sr-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  <div class="sr-canvas" data-sr-canvas></div>
  <header class="sr-top">
    <a class="sr-top__back" href="../magaza/">‹ Mağaza</a>
    <p class="sr-top__brand">${esc(site.brand)}<span>PARIS</span></p>
    <a class="sr-top__all" href="../urunler/">Tüm ürünler</a>
  </header>
  <div class="sr-loading" data-sr-loading><span>Showroom hazırlanıyor…</span></div>

  <div class="sr-rail" data-sr-rail>
    <button type="button" class="sr-arrow" data-sr-prev aria-label="Önceki ürün">‹</button>
    <div class="sr-current" aria-live="polite">
      <p class="sr-current__device" data-sr-device>${esc(first.device)}</p>
      <h1 class="sr-current__name" data-sr-name>${esc(first.name.replace(/([A-Z])-(\d+)$/, "$1\u2011$2"))}</h1>
      <button type="button" class="btn btn--outline sr-current__open" data-sr-open>İncele</button>
    </div>
    <button type="button" class="sr-arrow" data-sr-next aria-label="Sonraki ürün">›</button>
  </div>
  <ol class="sr-list" data-sr-list aria-label="Showroomdaki ürünler">${items.map((p, i) => `<li><button type="button" data-sr-pick="${i}" aria-label="${esc(p.name)}"><span></span></button></li>`).join("")}</ol>

  <aside class="sr-detail" data-sr-detail hidden role="dialog" aria-modal="false" aria-labelledby="sr-d-name">
    <p class="sr-detail__device" data-sr-d-device></p>
    <h2 class="sr-detail__name" id="sr-d-name" data-sr-d-name tabindex="-1"></h2>
    <p class="sr-detail__price">Shopier’e yakında</p>
    <div class="sr-views" role="group" aria-label="Gerçek açı fotoğrafları" data-sr-views></div>
    <p class="sr-detail__note">Katalogdaki gerçek açı fotoğrafları. Sürükleyerek açı değiştirin, iki parmakla ya da tekerlekle yakınlaştırın. Açılar arasında kare üretilmez; 360° çekim henüz yok.</p>
    <div class="sr-detail__actions">
      <a class="btn btn--cream" data-sr-d-page href="#">Ürün sayfası</a>
      <a class="btn btn--outline" href="${esc(site.instagram.url)}" target="_blank" rel="noopener">Instagram’dan Bilgi Al<span class="sr-only"> (yeni sekmede açılır)</span></a>
    </div>
    <div class="sr-zoom" role="group" aria-label="Yakınlaştırma">
      <button type="button" data-sr-zoom="-1" aria-label="Uzaklaştır">−</button>
      <button type="button" data-sr-zoom="1" aria-label="Yakınlaştır">+</button>
    </div>
    <button type="button" class="sr-detail__back" data-sr-back>‹ Koleksiyona dön</button>
  </aside>

  <div class="sr-fail" data-sr-fail hidden>
    <p>Bu cihazda 3D showroom açılamadı. Ürünler:</p>
    <ul>${items.map((p) => `<li><a href="${p.href}"><img src="../assets/${p.views[p.main].src}-560.webp" alt="" width="${Math.round(560 * p.views[p.main].aspect)}" height="560" loading="lazy">${esc(p.name)}</a></li>`).join("")}</ul>
  </div>
  <noscript><div class="sr-fail"><p>Showroom için JavaScript gerekir.</p><a class="btn btn--outline" href="../urunler/">Tüm ürünler</a></div></noscript>
</section>`,
  });
}
