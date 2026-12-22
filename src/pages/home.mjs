import { lookbookSection } from "../components/lookbook.mjs";
import { site, products as homeCards } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { heroVitrin } from "../components/hero.mjs";
import { showroomHero } from "../components/showroom-hero.mjs";
// Giriş vitrinindeki ürünler (21 Aralık 2026, sırayla sol · orta · sağ): Shopier kataloğundan üç modelden birer ürün.
// Eski katalogla derlenirse (CDL_KATALOG=eski) eski seçki kullanılır.
const HERO_URUNLER = ["iluma-i-koyu-kahve-gravur-ayicik-kilif-ve-kutu-seti", "i-prime-bordo-kapitone-deri-kilif", "i-one-bej-ekose-desenli-kilif"];
const HERO_ESKI = ["iluma-yilan-desenli-deri-kilif-b-4", "iluma-prime-kilif-a-13", "iluma-one-parlak-kilif-c-51"];
import { season } from "../data/season.mjs";
import { seasonCampaignSection } from "../components/season-campaign.mjs";
import { presentationSection } from "../components/presentation.mjs";
import { kupDeko, kupCarousel } from "../components/season-deco.mjs";
import { collectionsSection } from "../components/collections.mjs";
import { orderStepsSection } from "../components/order-steps.mjs";
import { shopierBannerSection } from "../components/shopier-banner.mjs";
import { modelCarousel } from "../components/carousel.mjs";
import { icon } from "../components/icons.mjs";
import { fabricBg } from "../components/fabric.mjs";

// Sıra (12 Aralık 2026 talimatı): hero → ürünler → Yılbaşı'na Özel → koleksiyonlar ve Hakkımızda → nasıl sipariş → Shopier → alt bilgi.
// Ana sayfa (onaylı tasarım; yapısı değiştirilmez). Ürünler bölümü: model bazlı 3D vitrin (9 Aralık 2026 talimatı).
export function homePage({ css, js, products, media, butik = false }) {
  const heroUrunler = (products.some((p) => p.source === "shopier") ? HERO_URUNLER : HERO_ESKI).map((s) => products.find((p) => p.slug === s)).filter(Boolean);
  // Mağaza ana sayfası /magaza/ adresinde (kök adres: mağaza giriş ekranı, src/pages/entrance.mjs).
  const html = layout({
    root: "../",
    path: "magaza/",
    title: site.title,
    description: site.description,
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          name: "CASE DE LUEVRA",
          slogan: site.slogan,
          sameAs: [site.instagram?.url, site.shopier.url].filter(Boolean),
          ...(site.url ? { url: site.url, logo: new URL("assets/favicon.svg", site.url).href } : {}),
        },
        {
          "@type": "ItemList",
          name: "CASE DE LUEVRA kılıf koleksiyonları",
          itemListElement: homeCards.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: `${p.name} – ${p.series}`, url: p.shopierUrl })),
        },
      ],
    },
    main: `${(products.some((p) => p.source === "shopier") && showroomHero({ products })) || heroVitrin({ urunler: heroUrunler, media })}
<section class="home-products${season.aktif ? " kup" : ""}" id="tum-urunler" aria-labelledby="home-products-title">
  ${fabricBg("katalog", { fps: 30 })}
  <div class="kup__sahne" aria-hidden="true"><i class="kup__huzme kup__huzme--1"></i><i class="kup__huzme kup__huzme--2"></i><i class="kup__huzme kup__huzme--3"></i><i class="kup__toz"></i><i class="kup__toz kup__toz--2"></i><i class="kup__zemin-isik"></i></div>
${season.aktif ? kupDeko() : ""}  <div class="container">
    ${season.aktif ? `<span class="kup__fleur" aria-hidden="true">${icon("fleur")}</span>` : ""}<h2 class="section-rule" id="home-products-title"><span>ÜRÜNLER</span></h2>
    <p class="home-products__sub">Koleksiyonumuz: ${products.length} ürün. Modelinizi seçin, ürünleri çevirerek gezin; öndeki ürüne dokununca Shopier’deki sayfası açılır.</p>
    ${kupCarousel(modelCarousel(products, media, { base: "urunler/", boutiqueHref: butik ? "butik/" : "", aksesuarMagaza: site.shopier.url }).replace('<h2 class="section-rule c3d__title" id="c3d-title"><span>Modeline Göre Keşfet</span></h2>', "").replace('aria-labelledby="c3d-title"', 'aria-labelledby="home-products-title"'))}
    <p class="home-products__all"><a class="btn btn--outline" href="urunler/">Tüm koleksiyon sayfası ${icon("arrowRight")}</a></p>
  </div>
</section>
${seasonCampaignSection()}
${lookbookSection()}
${collectionsSection({ products, media })}
${presentationSection()}
${orderStepsSection()}
${shopierBannerSection({ products, media })}
<button class="muzik" type="button" data-muzik aria-pressed="false" aria-label="Piyano müziği">${icon("music")}<span class="muzik__dalga" aria-hidden="true"></span></button>`,
  });
  // Sayfa /magaza/ altında: ürün ve butik bağlantıları köke göre (../urunler/...)
  return html.replace(/href="(urunler\/|butik\/)/g, 'href="../$1');
}
