import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { icon } from "../components/icons.mjs";

// Mağaza giriş ekranı (/): Paris mağaza cephesi, marka, slogan ve "Mağazaya Gir" (→ /magaza/).
// Görseller: tools/prepare_entrance.py. Telefon ve dikey tablette dikey kompozisyon (görsel üstte, yazılar altta);
// yatay ekranlarda geniş kompozisyon (yazılar kapının önünde ortada, referanstaki gibi).
const IMG = "assets/img";
const set = (n, ws, ext) => ws.map((w) => `${IMG}/${n}-${w}.${ext} ${w}w`).join(", ");
const DIKEY = "(orientation: portrait), (max-aspect-ratio: 1/1)";

export function entrancePage({ css, js }) {
  const dikey = [1024, 768, 560], yatay = [1672, 1200, 800];
  return layout({
    path: "",
    bare: true,
    title: "Case De Louvre Paris | Lüks Aksesuarların Yeni Adresi",
    description: site.description,
    ogImage: "assets/img/giris-yatay-1200.jpg",
    ogSize: [1200, 675],
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Case De Louvre",
      slogan: site.slogan,
      sameAs: [site.instagram?.url, site.shopier.url].filter(Boolean),
      ...(site.url ? { url: site.url, logo: new URL("assets/favicon.svg", site.url).href } : {}),
    },
    main: `<section class="giris" aria-labelledby="giris-title">
  <picture class="giris__foto">
    <source media="${DIKEY}" type="image/avif" srcset="${set("giris-dikey", dikey, "avif")}" sizes="100vw">
    <source media="${DIKEY}" type="image/webp" srcset="${set("giris-dikey", dikey, "webp")}" sizes="100vw">
    <source media="${DIKEY}" srcset="${set("giris-dikey", dikey, "jpg")}" sizes="100vw" width="1024" height="1020">
    <source type="image/avif" srcset="${set("giris-yatay", yatay, "avif")}" sizes="100vw">
    <source type="image/webp" srcset="${set("giris-yatay", yatay, "webp")}" sizes="100vw">
    <img src="${IMG}/giris-yatay-1200.jpg" srcset="${set("giris-yatay", yatay, "jpg")}" sizes="100vw" width="1672" height="941" alt="Case De Louvre Paris mağaza girişi: taş kemer, bordo tente, kadife perdeler, karlı çam ağaçları, fenerler ve karlı mermer basamaklar" fetchpriority="high" decoding="async">
  </picture>
  <div class="giris__icerik">
    <span class="giris__fleur" aria-hidden="true">${icon("fleur")}</span>
    <h1 class="giris__marka" id="giris-title">CASE DE LOUVRE <span class="giris__paris">PARIS</span></h1>
    <p class="giris__slogan">Lüks Aksesuarların Yeni Adresi</p>
    <a class="giris__btn" href="magaza/"><span>MAĞAZAYA GİR</span>${icon("arrowRight")}</a>
  </div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
