import { site } from "../data/site.mjs";
import { layout } from "../layout.mjs";
import { logoTam } from "../components/monogram.mjs";

// Mağaza giriş ekranı (/), 21 Aralık 2026, marka sahibinin son kararı: iki giriş görseli (tools/prepare_giris_gorsel.py)
//   dikey (1024×1536): telefon ve dikey tablet · yatay (1505×1045): yatay tablet, dizüstü, masaüstü (en/boy ≥ 4/5).
// 28 Aralık 2026: sahip yeni logoyu seçti; son hâli (emir2) CL, CASE DE LUEVRA ve altında çizgi-zambak-çizgi. Tentedeki
// PARIS satırı görselde aynı düzene (çizgi-zambak-çizgi) çevrildi (tools/giris/temizle.py); kapının önündeki
// marka adı, slogan ve gömülü düğme görselden silindi (tools/giris/temizle.py). Yerlerinde artık HTML var: tam logo
// (monogram.mjs logoTam(): logo değişirse burası kendiliğinden güncellenir), slogan ve gerçek bir MAĞAZAYA GİR düğmesi.
// Hepsi sahnenin içinde, görselin piksel ölçüsüyle yerleşir (entrance.css --s): her ekranda kapının önünde aynı yerde.
// Sahnenin ışığı canlıdır: fenerler, kapı camının ardı ve ıslak taştaki yansıma fotoğrafın kendi ışığından titreşir
// (tools/giris/isik.py), kapının ışığında Blender'da render edilmiş sıcak toz asılı durur (tools/giris/toz.py), üstünde kar
// yağar (tools/kar/kar.py). Hepsi giris-kar.js ile sayfa yüklendikten sonra gelir; hareket azaltılmışsa sahne durağandır.
// Menü, arama, sepet yok.
const IMG = "assets/img";
const set = (ad, w, e) => w.map((x) => `${IMG}/${ad}-${x}.${e} ${x}w`).join(", ");
const DIKEY = { ad: "giris-son-dikey", w: [1024, 768, 560] };
const YATAY = { ad: "giris-son-yatay", w: [1505, 1100, 800] };
const YATAY_MEDIA = "(min-aspect-ratio: 4/5)";
// Görselin ekrandaki genişliği (entrance.css: görsel ekranı tam kapak doldurur)
const DIKEY_SIZES = "max(100vw, 66.7vh)";
const YATAY_SIZES = "max(100vw, 144.1vh)";
// Kapının önündeki logonun ekrandaki genişliği: --s * --logo (entrance.css; dikey 460, yatay 390 görsel pikseli)
const LOGO_SIZES = "(min-aspect-ratio: 4/5) max(25.9vw, 37.3vh), max(44.9vw, 29.9vh)";

export function entrancePage({ css, js }) {
  return layout({
    path: "",
    bare: true,
    title: "CASE DE LUEVRA | Lüks Aksesuarların Yeni Adresi",
    description: "CASE DE LUEVRA: lüks aksesuarların yeni adresi. IQOS ILUMA cihazlarınız için premium kılıflar. Mağazaya girin.",
    ogImage: `${IMG}/kapak-og-1200.jpg`, // paylaşım kapağı: kadife üstünde CL logosu (Emir, 21 Aralık 2026)
    ogSize: [1200, 630],
    preloadItalic: true, // slogan italik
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
    <div class="cephe__canli" aria-hidden="true"><i class="cephe__isik cephe__isik--kapi"></i><i class="cephe__isik cephe__isik--fener-sol"></i><i class="cephe__isik cephe__isik--fener-sag"></i><i class="cephe__isik cephe__isik--tas"></i></div>
    <div class="cephe__toz" aria-hidden="true"></div>
    <div class="cephe__metin">
      <h1 id="cephe-title" class="cephe__logo">${logoTam("cephe__logo-cizim", { sizes: LOGO_SIZES })}</h1>
      <p class="cephe__slogan">Lüks Aksesuarların Yeni Adresi</p>
      <a class="cephe__btn" href="magaza/"><span>MAĞAZAYA GİR</span><svg class="cephe__ok" viewBox="0 0 26 12" aria-hidden="true" focusable="false"><path d="M0 6h24M19 1l5 5-5 5"/></svg></a>
    </div>
  </div>
  <div class="cephe__kar cephe__kar--uzak" aria-hidden="true"></div>
  <div class="cephe__kar cephe__kar--orta" aria-hidden="true"></div>
  <div class="cephe__kar cephe__kar--yakin" aria-hidden="true"></div>
</section>
<link rel="prefetch" href="magaza/">`,
  });
}
