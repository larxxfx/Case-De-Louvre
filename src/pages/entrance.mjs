import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";

// Mağaza giriş ekranı (/), 21 Aralık 2026: marka sahibinin iki giriş görseli (tools/prepare_giris_gorsel.py):
//   dikey (1086×1448): telefon ve dikey tablet · yatay (1448×1086): yatay tablet, dizüstü, masaüstü.
// Görseller yeniden çizilmez. "CASE DE LUEVRA / Lüks Aksesuarların Yeni Adresi / KOLEKSİYONU KEŞFET" yazıları görselin
// kendisindedir; aynı metin ekran okuyucular için HTML'de de vardır ve görseldeki düğmenin tam üstünde gerçek bir bağlantı
// (→ /magaza/) durur. Yerleşim (entrance.css): görsel ekranı doldurur; yalnızca kenarlardan kırpılır ve tente, marka adı,
// slogan ve düğmenin bulunduğu güvenli alan her ekranda tamamen görünür. Ekran çok genişse ya da çok uzunsa görsel bu alanı
// korumak için küçülür; kalan kenarlar görselin bulanık hâliyle dolar (bozulma, esneme, boş şerit yok). Menü, arama, sepet yok.
const IMG = "assets/img";
const set = (ad, w, e) => w.map((x) => `${IMG}/${ad}-${x}.${e} ${x}w`).join(", ");
const DIKEY = { ad: "giris-kapi-dikey", w: [1086, 820, 600] };
const YATAY = { ad: "giris-kapi-yatay", w: [1448, 1100, 800] };
// Görselin ekrandaki genişliği (entrance.css'teki ölçek formülüyle aynı sınırlar): dikeyde en çok 1448/860 ekran yüksekliği
const DIKEY_SIZES = "max(100vw, 75.0vh)";
const YATAY_SIZES = "max(100vw, 133.4vh)";

export function entrancePage({ css, js }) {
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Lüks Aksesuarların Yeni Adresi",
    description: "CASE DE LUEVRA: lüks aksesuarların yeni adresi. IQOS ILUMA cihazlarınız için premium kılıflar. Koleksiyonu keşfedin.",
    ogImage: `${IMG}/giris-kapi-og-1200.jpg`,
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
  <div class="cephe__zemin" aria-hidden="true"></div>
  <div class="cephe__sahne">
    <picture class="cephe__foto">
      <source media="(min-aspect-ratio: 1/1)" type="image/avif" srcset="${set(YATAY.ad, YATAY.w, "avif")}" sizes="${YATAY_SIZES}">
      <source media="(min-aspect-ratio: 1/1)" type="image/webp" srcset="${set(YATAY.ad, YATAY.w, "webp")}" sizes="${YATAY_SIZES}">
      <source media="(min-aspect-ratio: 1/1)" srcset="${set(YATAY.ad, YATAY.w, "jpg")}" sizes="${YATAY_SIZES}" width="1448" height="1086">
      <source type="image/avif" srcset="${set(DIKEY.ad, DIKEY.w, "avif")}" sizes="${DIKEY_SIZES}">
      <source type="image/webp" srcset="${set(DIKEY.ad, DIKEY.w, "webp")}" sizes="${DIKEY_SIZES}">
      <img src="${IMG}/${DIKEY.ad}-820.jpg" srcset="${set(DIKEY.ad, DIKEY.w, "jpg")}" sizes="${DIKEY_SIZES}" width="1086" height="1448" alt="" fetchpriority="high" decoding="async">
    </picture>
    <div class="cephe__metin">
      <h1 id="cephe-title" class="sr-only">CASE DE LUEVRA</h1>
      <p class="sr-only">Lüks Aksesuarların Yeni Adresi</p>
      <a class="cephe__btn" href="magaza/"><span class="sr-only">KOLEKSİYONU KEŞFET</span></a>
    </div>
  </div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
