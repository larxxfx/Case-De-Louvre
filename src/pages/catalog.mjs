import { fabricBg } from "../components/fabric.mjs";
import { layout } from "../layout.mjs";
import { catalogBlock } from "../components/catalog.mjs";
import { modelCarousel } from "../components/carousel.mjs";
import { collections } from "../data/catalog.mjs";
import { season } from "../data/season.mjs";
import { kupDeko, kupCarousel } from "../components/season-deco.mjs";

// /urunler/ — tüm koleksiyon. JS yokken bütün kartlar koleksiyonlara göre gruplu görünür.
export function catalogPage({ css, js, products, media, butik = false }) {
  return layout({
    root: "../",
    path: "urunler/",
    current: "urunler",
    title: "Our Collection | CASE DE LUEVRA Premium IQOS Kılıfları",
    description: `CASE DE LUEVRA koleksiyonu: IQOS ILUMA cihazları için ${products.length} kılıf ve aksesuar, ${collections.filter((c) => products.some((p) => p.collection === c.id)).length} model grubunda. Modelinizi seçin, ürünleri inceleyin.`,
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Our Collection",
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: products.length,
        itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${p.slug}/` })),
      },
    },
    main: `<div class="${season.aktif ? "kup-alan kup-alan--sayfa kup-alan--ust" : ""}">
${kupDeko({ ilk: true })}<section class="page-hero page-hero--kumas" aria-labelledby="page-title">
  ${fabricBg("katalog", { eager: true })}
  <p class="eyebrow page-hero__eyebrow">CASE DE LUEVRA</p>
  <h1 class="page-hero__title" id="page-title">OUR COLLECTION</h1>
  <p class="page-hero__sub">Her detayda zarafet.</p>
</section>
<div class="catalog container">
  ${season.aktif ? `<div class="kup kup--sayfa">${kupCarousel(modelCarousel(products.filter((p) => p.source === "owner"), media, { boutiqueHref: butik ? "../butik/" : "" }))}</div>` : modelCarousel(products.filter((p) => p.source === "owner"), media, { boutiqueHref: butik ? "../butik/" : "" })}
  ${catalogBlock(products, media)}
</div>
</div>`,
  });
}
