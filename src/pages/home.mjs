import { site, products as homeCards } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { heroSection } from "../components/hero.mjs";
import { featuresSection } from "../components/features.mjs";
import { collectionsSection } from "../components/collections.mjs";
import { orderStepsSection } from "../components/order-steps.mjs";
import { shopierBannerSection } from "../components/shopier-banner.mjs";

// Ana sayfa (onaylı tasarım; yapısı değiştirilmez).
export function homePage({ css, js }) {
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
          sameAs: [site.instagram.url, site.shopier.url],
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
${heroSection()}
${featuresSection()}
</div>
${collectionsSection()}
${orderStepsSection()}
${shopierBannerSection()}`,
  });
}
