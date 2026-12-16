import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";

// Mağaza giriş ekranı (/), 16 Aralık 2026: marka sahibinin yılbaşı mağaza cephesi görseli (taş kemer, bordo kadife tente,
// CL sancakları, fenerler, karlı çam ağaçları). Görsel yeniden çizilmez (tools/prepare_giris_cephe.py). Üzerindeki
// "CASE DE LUEVRA / PARIS / Lüks Aksesuarların Yeni Adresi / MAĞAZAYA GİR" yazıları görselin kendisindedir; aynı metin
// ekran okuyucular için HTML'de de vardır ve görseldeki düğmenin tam üstünde gerçek bir bağlantı (→ /magaza/) durur.
// Yerleşim: görsel her ekranda tam yükseklikte; dikey telefonda yanlardan kırpılır (kapı, yazılar ve düğme hep görünür),
// yatay ekranlarda ortada durur ve iki yanı bordo kadifeyle dolar. Menü, arama, sepet yok.
const IMG = "assets/img";
const set = (e) => [1086, 820, 600].map((w) => `${IMG}/giris-cephe-${w}.${e} ${w}w`).join(", ");
const SIZES = "(max-aspect-ratio: 3/4) 133.4vh, 75vh";

export function entrancePage({ css, js }) {
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Lüks Aksesuarların Yeni Adresi",
    description: "CASE DE LUEVRA, Paris. Lüks aksesuarların yeni adresi: IQOS ILUMA cihazlarınız için premium kılıflar. Mağazaya girin.",
    ogImage: "assets/img/giris-cephe-og-1200.jpg",
    ogSize: [1200, 630],
    preloadItalic: false,
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "CASE DE LUEVRA",
      slogan: "Lüks Aksesuarların Yeni Adresi",
      sameAs: [site.instagram?.url, site.shopier.url].filter(Boolean),
      ...(site.url ? { url: site.url, logo: new URL("assets/favicon.svg", site.url).href } : {}),
    },
    main: `<section class="cephe" aria-labelledby="cephe-title">
  <div class="cephe__sahne">
    <picture class="cephe__foto">
      <source type="image/avif" srcset="${set("avif")}" sizes="${SIZES}">
      <source type="image/webp" srcset="${set("webp")}" sizes="${SIZES}">
      <img src="${IMG}/giris-cephe-820.jpg" srcset="${set("jpg")}" sizes="${SIZES}" width="1086" height="1448" alt="" fetchpriority="high" decoding="async">
    </picture>
    <div class="cephe__metin">
      <h1 id="cephe-title" class="sr-only">CASE DE LUEVRA, PARIS</h1>
      <p class="sr-only">Lüks Aksesuarların Yeni Adresi</p>
      <a class="cephe__btn" href="magaza/"><span class="sr-only">MAĞAZAYA GİR</span></a>
    </div>
  </div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
