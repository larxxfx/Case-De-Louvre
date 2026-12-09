import { site, products as homeCards } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { heroSection } from "../components/hero.mjs";
import { featuresSection } from "../components/features.mjs";
import { collectionsSection } from "../components/collections.mjs";
import { orderStepsSection } from "../components/order-steps.mjs";
import { shopierBannerSection } from "../components/shopier-banner.mjs";
import { catalogBlock } from "../components/catalog.mjs";
import { icon } from "../components/icons.mjs";

// Ana sayfa (onaylı tasarım; yapısı değiştirilmez).
export function homePage({ css, js, products, media, showcase }) {
  return layout({
    path: "",
    title: site.title,
    description: site.description,
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          name: "Case De Louvre",
          slogan: site.slogan,
          sameAs: [site.instagram?.url, site.shopier.url].filter(Boolean),
          ...(site.url ? { url: site.url, logo: new URL("assets/favicon.svg", site.url).href } : {}),
        },
        {
          "@type": "ItemList",
          name: "IQOS İluma kılıf koleksiyonları",
          itemListElement: homeCards.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: `${p.name} – ${p.series}`, url: p.shopierUrl })),
        },
      ],
    },
    main: `<div class="stage">
${heroSection({ showcase })}
${featuresSection()}
</div>
${collectionsSection()}
<section class="home-products" id="tum-urunler" aria-labelledby="home-products-title">
  <div class="container">
    <h2 class="section-rule" id="home-products-title"><span>ÜRÜNLER</span></h2>
    <p class="home-products__sub">Koleksiyonun tamamı: ${products.length} kılıf. Ürüne dokunun, detayları ve Shopier bağlantısını görün.</p>
    <div class="catalog">
    ${catalogBlock(products, media, { base: "urunler/", headingLevel: 3 })}
    </div>
    <p class="home-products__all"><a class="btn btn--outline" href="urunler/">Tüm koleksiyon sayfası ${icon("arrowRight")}</a></p>
  </div>
</section>
${orderStepsSection()}
${shopierBannerSection()}`,
  });
}
