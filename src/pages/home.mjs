import { site, products as homeCards } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { heroVitrin } from "../components/hero.mjs";
// Giriş vitrinindeki gerçek ürün çekimi: ILUMA PRIME kırmızı deri kılıf (A-13), bordo kadife önünde taş zemin
const HERO_URUN = "iluma-prime-kilif-a-13";
import { aboutSection } from "../components/about.mjs";
import { season } from "../data/season.mjs";
import { seasonCampaignSection } from "../components/season-campaign.mjs";
import { presentationSection } from "../components/presentation.mjs";
import { kupDeko, kupCarousel } from "../components/season-deco.mjs";
import { collectionsSection } from "../components/collections.mjs";
import { orderStepsSection } from "../components/order-steps.mjs";
import { shopierBannerSection } from "../components/shopier-banner.mjs";
import { modelCarousel } from "../components/carousel.mjs";
import { icon } from "../components/icons.mjs";
import { showroomGirisSection } from "../components/showroom-giris.mjs";

// Sıra (12 Aralık 2026 talimatı): hero → ürünler → Yılbaşı'na Özel → koleksiyonlar ve Hakkımızda → nasıl sipariş → Shopier → alt bilgi.
// Ana sayfa (onaylı tasarım; yapısı değiştirilmez). Ürünler bölümü: model bazlı 3D vitrin (9 Aralık 2026 talimatı).
export function homePage({ css, js, products, media, butik = false }) {
  const heroProduct = products.find((p) => p.slug === HERO_URUN);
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
    main: `${heroVitrin({ product: heroProduct, media: heroProduct ? media[heroProduct.slug] : null })}
<section class="home-products${season.aktif ? " kup" : ""}" id="tum-urunler" aria-labelledby="home-products-title">
${season.aktif ? kupDeko() : ""}  <div class="container">
    ${season.aktif ? `<span class="kup__fleur" aria-hidden="true">${icon("fleur")}</span>` : ""}<h2 class="section-rule" id="home-products-title"><span>ÜRÜNLER</span></h2>
    <p class="home-products__sub">Koleksiyonumuz: ${products.length} ürün. Modelinizi seçin, ürünleri çevirerek gezin, öndeki ürüne dokunup detayları ve Shopier bağlantısını görün.</p>
    ${kupCarousel(modelCarousel(products, media, { base: "urunler/", boutiqueHref: butik ? "butik/" : "" }).replace('<h2 class="section-rule c3d__title" id="c3d-title"><span>Modeline Göre Keşfet</span></h2>', "").replace('aria-labelledby="c3d-title"', 'aria-labelledby="home-products-title"'))}
    <p class="home-products__all"><a class="btn btn--outline" href="urunler/">Tüm koleksiyon sayfası ${icon("arrowRight")}</a></p>
  </div>
</section>
${seasonCampaignSection()}
${collectionsSection({ products, media })}
${showroomGirisSection({ products, media })}
${aboutSection()}
${presentationSection()}
${orderStepsSection()}
${shopierBannerSection()}`,
  });
  // Sayfa /magaza/ altında: ürün ve butik bağlantıları köke göre (../urunler/...)
  return html.replace(/href="(urunler\/|butik\/|showroom\/)/g, 'href="../$1');
}
