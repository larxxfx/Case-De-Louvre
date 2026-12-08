import { collections } from "../data/catalog.mjs";
import { layout } from "../layout.mjs";
import { esc } from "../components/util.mjs";
import { catalogToolbar, productCard } from "../components/catalog.mjs";

// /urunler/ — tüm koleksiyon. JS yokken bütün kartlar koleksiyonlara göre gruplu görünür.
export function catalogPage({ css, js, products, media }) {
  const groups = collections
    .map((c) => {
      const items = products.filter((p) => p.collection === c.id);
      return `<section class="cgroup" data-group="${c.id}" aria-labelledby="g-${c.id}">
  <h2 class="section-rule cgroup__title" id="g-${c.id}"><span>${esc(c.label)}</span></h2>
  <ul class="pgrid">${items.map((p) => productCard(p, media[p.slug])).join("")}</ul>
</section>`;
    })
    .join("\n");
  return layout({
    root: "../",
    path: "urunler/",
    current: "urunler",
    title: "Our Collection | Case De Louvre IQOS İluma Kılıfları",
    description: `Case De Louvre koleksiyonu: ILUMA i PRIME, ILUMA i ONE ve ILUMA i için ${products.length} premium kılıf. Ürünleri inceleyin, siparişinizi Shopier üzerinden verin.`,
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
    main: `<section class="page-hero" aria-labelledby="page-title">
  <p class="eyebrow page-hero__eyebrow">CASE DE LOUVRE</p>
  <h1 class="page-hero__title" id="page-title">OUR COLLECTION</h1>
  <p class="page-hero__sub">Her detayda zarafet.</p>
</section>
<div class="catalog container">
  ${catalogToolbar(products)}
  <div class="catalog__groups" data-groups>
${groups}
  </div>
  <p class="catalog__empty" data-empty hidden>Aramanızla eşleşen ürün bulunamadı.</p>
</div>`,
  });
}
