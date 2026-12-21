import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";
import { productImage } from "./catalog.mjs";

// Üç cihaz ailesi ve aksesuarlar (16 / 21 Aralık 2026): ILUMA PRIME (geniş dikdörtgen tutucu), ILUMA (oval kapaklı tutucu), ILUMA ONE (tek
// parça çubuk). Her kartın görseli o aileden gerçek bir ürün çekimi (kırpılmaz, oranı 3:2); kart katalogda ilgili modeli açar.
// Sayılar katalogdan hesaplanır (i serisi kendi ailesine dahil).
const AILELER = [
  // 21 Aralık 2026: katalog Shopier mağazasıyla aynı (i serisi). Kart görseli o modelin Shopier'deki bir ürünü.
  { id: "iluma-i-prime", label: "ILUMA i PRIME", uyeler: ["iluma-i-prime", "iluma-prime"], foto: ["i-prime-bordo-kapitone-deri-kilif", "iluma-prime-kilif-a-17"] },
  { id: "iluma-i", label: "ILUMA i", uyeler: ["iluma-i", "iluma"], foto: ["iluma-i-koyu-kahve-gravur-ayicik-kilif-ve-kutu-seti", "iluma-yilan-desenli-deri-kilif-b-4"] },
  { id: "iluma-i-one", label: "ILUMA i ONE", uyeler: ["iluma-i-one", "iluma-one"], foto: ["i-one-bej-ekose-desenli-kilif", "iluma-one-cizgili-kumas-kilif-c-34"] },
  // foto: önce Shopier kataloğundaki, sonra eski katalogdaki (CDL_KATALOG=eski) seçili çekim.
  // Aksesuarlar yalnızca eski katalogda vardır; ürünü olmayan kart çizilmez.
  { id: "aksesuar", label: "AKSESUARLAR", uyeler: ["aksesuar"], foto: ["iqos-deri-kutu-d-7"] },
];

export function collectionsSection({ products, media }) {
  const cards = AILELER.map((a) => {
    const aile = products.filter((x) => a.uyeler.includes(x.collection));
    // seçilen çekim yoksa ailenin fotoğraflı ilk ürünü (başka ailenin görseli asla kullanılmaz)
    const p = [...a.foto.map((f) => aile.find((x) => x.slug === f)), ...aile].find((x) => x && media[x.slug]?.photos[0]);
    const ph = p && media[p.slug].photos[0];
    const n = aile.length;
    if (!n) return "";
    return `<li class="card">
      <a class="card__link" href="urunler/#${a.id}">
        <span class="card__media">${productImage(p || aile[0], ph ? { ...ph, alt: "" } : null, { sizes: "(max-width: 700px) calc(100vw - 40px), 33vw" })}</span>
        <span class="card__body">
          <span class="card__title" lang="en">${esc(a.label)}</span>
          <span class="card__series">${n} ürün</span>
        </span>
        ${icon("arrowRight", "card__arrow")}
      </a>
    </li>`;
  }).join("\n    ");
  return `<section class="collections" id="koleksiyonlar" aria-labelledby="collections-title">
  <div class="container">
    <h2 class="section-rule" id="collections-title"><span>KOLEKSİYONLAR</span></h2>
    <ul class="collections__grid" id="urunler">
    ${cards}
    </ul>
  </div>
</section>`;
}
