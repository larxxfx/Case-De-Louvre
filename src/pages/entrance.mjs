import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { icon } from "../components/icons.mjs";
import { MONO_VIEWBOX } from "../components/monogram.mjs";

// Mağaza giriş ekranı (/): CASE DE LUEVRA mağaza girişi (kadife perdeli kemer, kırmızı halı), marka, slogan ve
// "Mağazaya Git" (→ /magaza/). Görsel: tools/prepare_entrance.py (referans tasarımdan yazılar temizlenmiş sahne).
// Logo, marka, PARIS, zambak, slogan ve düğme gerçek HTML'dir ve sahnenin üstünde referanstaki oranlarla aynı yerde durur
// (konum ve boyutlar sahnenin genişliğine bağlı: src/styles/entrance.css). Dikey ekranlarda sahne ekranı doldurur;
// yatay ekranlarda sahne tam yükseklikte ortada, iki yanda bordo kadife.
const IMG = "assets/img";
const set = (n, ws, ext) => ws.map((w) => `${IMG}/${n}-${w}.${ext} ${w}w`).join(", ");
const SIZES = "(max-aspect-ratio: 1/1) 100vw, 75vh";

export function entrancePage({ css, js }) {
  const w = [1086, 800, 560];
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Zamansız tasarım, seçkin dokunuş",
    description: "CASE DE LUEVRA dijital butiğine hoş geldiniz. Zamansız tasarım, seçkin dokunuş: IQOS ILUMA cihazlarınız için premium kılıflar.",
    ogImage: "assets/img/giris-og-1200.jpg",
    ogSize: [1200, 630],
    css,
    js,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "CASE DE LUEVRA",
      slogan: site.slogan,
      sameAs: [site.instagram?.url, site.shopier.url].filter(Boolean),
      ...(site.url ? { url: site.url, logo: new URL("assets/favicon.svg", site.url).href } : {}),
    },
    main: `<section class="giris" aria-labelledby="giris-title">
  <div class="giris__sahne">
    <picture class="giris__foto">
      <source type="image/avif" srcset="${set("giris-kapi", w, "avif")}" sizes="${SIZES}">
      <source type="image/webp" srcset="${set("giris-kapi", w, "webp")}" sizes="${SIZES}">
      <img src="${IMG}/giris-kapi-800.jpg" srcset="${set("giris-kapi", w, "jpg")}" sizes="${SIZES}" width="1086" height="1448" alt="CASE DE LUEVRA mağaza girişi: bordo kadife perdeli taş kemer, iki yanda fenerler, karlı çam ağaçları ve hediye kutuları, içeride mermer tezgâhlı butik, karlı basamaklarda kırmızı halı" fetchpriority="high" decoding="async">
    </picture>
    <div class="giris__icerik">
      <svg class="giris__logo" viewBox="${MONO_VIEWBOX}" aria-hidden="true" focusable="false"><use href="#cl-mono"/></svg>
      <h1 class="giris__marka" id="giris-title">CASE DE LUEVRA <span class="giris__paris">PARIS</span></h1>
      <span class="giris__fleur" aria-hidden="true">${icon("fleur")}</span>
      <p class="giris__slogan"><span>Zamansız tasarım,</span> <span>seçkin dokunuş.</span></p>
      <a class="giris__btn" href="magaza/"><span>MAĞAZAYA GİT</span>${icon("arrowRight")}</a>
    </div>
  </div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
