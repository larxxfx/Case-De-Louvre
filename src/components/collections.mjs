import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";
import { productImage } from "./catalog.mjs";

// Üç cihaz ailesi ve aksesuarlar (16 / 21 Aralık 2026): ILUMA PRIME (geniş dikdörtgen tutucu), ILUMA (oval kapaklı tutucu), ILUMA ONE (tek
// parça çubuk). Her kartın görseli o aileden gerçek bir ürün çekimi (kırpılmaz, oranı 3:2); kart katalogda ilgili modeli açar.
// Sayılar katalogdan hesaplanır (i serisi kendi ailesine dahil).
const AILELER = [
  { id: "iluma-prime", label: "ILUMA PRIME", uyeler: ["iluma-prime", "iluma-i-prime"], foto: "iluma-prime-kilif-a-17" },
  { id: "iluma", label: "ILUMA", uyeler: ["iluma", "iluma-i"], foto: "iluma-yilan-desenli-deri-kilif-b-4" },
  { id: "iluma-one", label: "ILUMA ONE", uyeler: ["iluma-one", "iluma-i-one"], foto: "iluma-one-cizgili-kumas-kilif-c-34" },
  // 21 Aralık 2026: aksesuarlar da kart oldu; kart sayılarının toplamı sayfadaki ürün sayısına eşittir.
  { id: "aksesuar", label: "AKSESUARLAR", uyeler: ["aksesuar"], foto: "iqos-deri-kutu-d-7" },
];

export function collectionsSection({ products, media }) {
  const cards = AILELER.map((a) => {
    const aile = products.filter((x) => a.uyeler.includes(x.collection));
    // seçilen çekim yoksa ailenin fotoğraflı ilk ürünü (başka ailenin görseli asla kullanılmaz)
    const p = [aile.find((x) => x.slug === a.foto), ...aile].find((x) => x && media[x.slug]?.photos[0]);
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
