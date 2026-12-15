import { site, nav } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { icon } from "../components/icons.mjs";
import { esc, ext } from "../components/util.mjs";

// Mağaza giriş ekranı (/): traverten kemer, püsküllü bordo kadife perdeler, içeride butik (referans: marka sahibinin cihaz
// maketi, 15 Aralık 2026). Sahne cihaza göre ayrı kadrajdır (art direction): yatay ekranlar yatay sahneyi, dikey ekranlar
// dikey sahneyi alır; ikisi de kapıyı ortada tutar. Üstte menü, arama (ürün kataloğu) ve Shopier; ortada zambak,
// CASE DE LUEVRA, İSTANBUL; altta ZAMANSIZ AKSESUARLAR, KOLEKSİYONU KEŞFET (→ /magaza/) ve mağazaya geçiş işareti.
// Görseller: tools/prepare_giris_sahne.py. Yerleşim: src/styles/entrance.css. Menü: src/scripts/giris.js.
// Yaşayan kumaş: perdeler (yalnızca perde maskesi içinde) yavaşça dalgalanır, üzerlerinde ışık gezer (src/scripts/kumas-gl.js).
const IMG = "assets/img";
const set = (n, ws, e) => ws.map((w) => `${IMG}/${n}-${w}.${e} ${w}w`).join(", ");
const YATAY = [1544, 1100, 772], DIKEY = [1216, 860, 608];
const YATAY_MQ = "(min-aspect-ratio: 1/1)";

export function entrancePage({ css, js }) {
  const src = (e, type) => `<source media="${YATAY_MQ}" type="${type}" srcset="${set("giris-yatay", YATAY, e)}" sizes="100vw">
      <source type="${type}" srcset="${set("giris-dikey", DIKEY, e)}" sizes="(max-aspect-ratio: 1/1) 140vw, 100vw">`;
  const links = nav.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join("");
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Zamansız tasarım, seçkin dokunuş",
    description: "CASE DE LUEVRA dijital butiğine hoş geldiniz. Zamansız tasarım, seçkin dokunuş: IQOS ILUMA cihazlarınız için premium kılıflar.",
    ogImage: "assets/img/giris-og-1200.jpg",
    ogSize: [1200, 630],
    preloadItalic: false,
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
    main: `<section class="giris" aria-labelledby="giris-title" data-kumas="giris" data-kumas-maske="assets/kumas/giris-{kadraj}-perde.png">
  <picture class="giris__foto">
      ${src("avif", "image/avif")}
      ${src("webp", "image/webp")}
    <img src="${IMG}/giris-dikey-860.jpg" srcset="${set("giris-dikey", DIKEY, "jpg")}" sizes="(max-aspect-ratio: 1/1) 140vw, 100vw" width="1216" height="1520" alt="CASE DE LUEVRA mağaza girişi: traverten taş kemer, altın püsküllü bağlarla açılmış bordo kadife perdeler, içeride traverten masa ve aydınlatılmış raflar" fetchpriority="high">
  </picture>
  <div class="giris__ust">
    <button class="giris__ikon giris__menu-btn" type="button" aria-expanded="false" aria-controls="giris-menu">
      <span class="i-open">${icon("menu")}</span><span class="i-close">${icon("close")}</span><span class="sr-only">Menü</span>
    </button>
    <div class="giris__ust-sag">
      <a class="giris__ikon" href="urunler/">${icon("search")}<span class="sr-only">Ürünlerde ara</span></a>
      <a class="giris__ikon" ${ext(site.shopier.url)}>${icon("bag")}<span class="sr-only">Shopier mağazası (yeni sekmede açılır)</span></a>
    </div>
  </div>
  <nav class="giris__menu" id="giris-menu" aria-label="Ana menü"><ul>${links}</ul></nav>
  <div class="giris__icerik">
    <div class="giris__marka-blok">
      <span class="giris__fleur" aria-hidden="true">${icon("fleur")}</span>
      <h1 class="giris__marka" id="giris-title">CASE DE LUEVRA <span class="giris__sehir">İSTANBUL</span></h1>
    </div>
    <div class="giris__alt-blok">
      <p class="giris__slogan">ZAMANSIZ AKSESUARLAR</p>
      <a class="giris__btn" href="magaza/"><span>KOLEKSİYONU KEŞFET</span>${icon("arrowRight")}</a>
      <a class="giris__ipucu" href="magaza/" tabindex="-1" aria-hidden="true"><span class="giris__fare"></span>${icon("chevronDown")}</a>
    </div>
  </div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
