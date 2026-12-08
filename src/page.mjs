import { site, products } from "./data/site.mjs";
import { esc } from "./components/util.mjs";
import { monogramSymbol } from "./components/monogram.mjs";
import { header } from "./components/header.mjs";
import { heroSection } from "./components/hero.mjs";
import { featuresSection } from "./components/features.mjs";
import { collectionsSection } from "./components/collections.mjs";
import { orderStepsSection } from "./components/order-steps.mjs";
import { shopierBannerSection } from "./components/shopier-banner.mjs";
import { footer } from "./components/footer.mjs";

function jsonLd() {
  const data = {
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
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${p.name} – ${p.series}`,
          url: p.shopierUrl,
        })),
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function page({ css, js }) {
  const abs = (p) => (site.url ? new URL(p, site.url).href : p);
  return `<!DOCTYPE html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}">
<meta name="theme-color" content="${site.themeColor}">
<meta name="color-scheme" content="dark">
${site.url ? `<link rel="canonical" href="${esc(site.url)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="Case De Louvre">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(site.description)}">
<meta property="og:image" content="${abs("assets/img/hero-1200.jpg")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="514">
${site.url ? `<meta property="og:url" content="${esc(site.url)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/newsreader-italic-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/cormorant-latin.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
<script type="application/ld+json">${jsonLd()}</script>
</head>
<body>
${monogramSymbol()}
<a class="skip-link" href="#main">İçeriğe geç</a>
${header()}
<main id="main">
<div class="stage">
${heroSection()}
${featuresSection()}
</div>
${collectionsSection()}
${orderStepsSection()}
${shopierBannerSection()}
</main>
${footer()}
<script>${js}</script>
</body>
</html>
`;
}
