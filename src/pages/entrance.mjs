import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";

// Mağaza giriş ekranı (/), 21 Aralık 2026, marka sahibinin son kararı: iki giriş görseli (tools/prepare_giris_gorsel.py)
//   dikey (1024×1536): telefon ve dikey tablet · yatay (1505×1045): yatay tablet, dizüstü, masaüstü (en/boy ≥ 4/5).
// Görseller yeniden çizilmez. "CASE DE LUEVRA / Lüks Aksesuarların Yeni Adresi / MAĞAZAYA GİR" yazıları görselin kendisindedir;
// aynı metin ekran okuyucular için HTML'de de vardır ve görseldeki düğmenin tam üstünde gerçek bir bağlantı (→ /magaza/) durur.
// Görsel ekranı kenardan kenara doldurur. Üstünde Blender'da render edilmiş yağan kar videosu "screen" ile biner (giris-kar.js,
// tools/kar/kar.py); video gelmezse ya da hareket azaltılmışsa aşağıdaki CSS karı yedek olarak kalır. Menü, arama, sepet yok.
const IMG = "assets/img";
const set = (ad, w, e) => w.map((x) => `${IMG}/${ad}-${x}.${e} ${x}w`).join(", ");
const DIKEY = { ad: "giris-son-dikey", w: [1024, 768, 560] };
const YATAY = { ad: "giris-son-yatay", w: [1505, 1100, 800] };
const YATAY_MEDIA = "(min-aspect-ratio: 4/5)";
// Görselin ekrandaki genişliği (entrance.css: görsel ekranı tam kapak doldurur)
const DIKEY_SIZES = "max(100vw, 66.7vh)";
const YATAY_SIZES = "max(100vw, 144.1vh)";

export function entrancePage({ css, js }) {
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Lüks Aksesuarların Yeni Adresi",
    description: "CASE DE LUEVRA: lüks aksesuarların yeni adresi. IQOS ILUMA cihazlarınız için premium kılıflar. Mağazaya girin.",
    ogImage: `${IMG}/kapak-og-1200.jpg`, // paylaşım kapağı: kadife üstünde CL logosu (Emir, 21 Aralık 2026)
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
      <source media="${YATAY_MEDIA}" type="image/avif" srcset="${set(YATAY.ad, YATAY.w, "avif")}" sizes="${YATAY_SIZES}">
      <source media="${YATAY_MEDIA}" type="image/webp" srcset="${set(YATAY.ad, YATAY.w, "webp")}" sizes="${YATAY_SIZES}">
      <source media="${YATAY_MEDIA}" srcset="${set(YATAY.ad, YATAY.w, "jpg")}" sizes="${YATAY_SIZES}" width="1505" height="1045">
      <source type="image/avif" srcset="${set(DIKEY.ad, DIKEY.w, "avif")}" sizes="${DIKEY_SIZES}">
      <source type="image/webp" srcset="${set(DIKEY.ad, DIKEY.w, "webp")}" sizes="${DIKEY_SIZES}">
      <img src="${IMG}/${DIKEY.ad}-768.jpg" srcset="${set(DIKEY.ad, DIKEY.w, "jpg")}" sizes="${DIKEY_SIZES}" width="1024" height="1536" alt="" fetchpriority="high" decoding="async">
    </picture>
    <div class="cephe__canli" aria-hidden="true"><i class="cephe__kapi-isik"></i><i class="cephe__fener cephe__fener--sol"></i><i class="cephe__fener cephe__fener--sag"></i></div>
    <div class="cephe__metin">
      <h1 id="cephe-title" class="sr-only">CASE DE LUEVRA</h1>
      <p class="sr-only">Lüks Aksesuarların Yeni Adresi</p>
      <a class="cephe__btn" href="magaza/"><span class="cephe__btn-parilti" aria-hidden="true"></span><span class="sr-only">MAĞAZAYA GİR</span></a>
    </div>
  </div>
  <div class="cephe__kar cephe__kar--uzak" aria-hidden="true"></div>
  <div class="cephe__kar cephe__kar--orta" aria-hidden="true"></div>
  <div class="cephe__kar cephe__kar--yakin" aria-hidden="true"></div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
