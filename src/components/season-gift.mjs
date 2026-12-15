import { season } from "../data/season.mjs";
import { esc, picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Yılbaşı "Hediye Seçkisi" bandı: fildişi krem saten (sahibin kumaş fotoğrafı, tools/prepare_gift_fabric.py) üzerinde sahibin üç ürünü, orijinal gri kumaşlı
// fotoğraflarıyla çerçeve içinde. Yalnızca season.aktif iken. Ürünler kendi sayfalarına bağlanır.
export function seasonGiftSection(products) {
  const h = season.aktif && season.hediye;
  if (!h) return "";
  const list = h.urunler.map((slug) => products.find((p) => p.slug === slug)).filter(Boolean);
  if (list.length !== h.urunler.length) throw new Error("hediye seçkisi: ürün bulunamadı");
  const cards = list
    .map(
      (p, i) => `<li class="hediye__urun hediye__urun--${i + 1}">
        <a href="urunler/${p.slug}/" class="hediye__link">
          <picture class="hediye__foto"><source type="image/avif" srcset="assets/products/${p.slug}/photos/01-458.avif"><source type="image/webp" srcset="assets/products/${p.slug}/photos/01-458.webp"><img src="assets/products/${p.slug}/photos/01-458.jpg" width="458" height="458" alt="${esc(p.name)}" loading="lazy" decoding="async"></picture>
          <span class="hediye__ad">${esc(p.name)}</span>
        </a>
      </li>`,
    )
    .join("\n      ");
  return `<section class="hediye" id="hediye-seckisi" aria-labelledby="hediye-title">
  <div class="container">
    <div class="hediye__bant">
      ${picture({ name: "kis-hediye-krem", widths: [1536, 900], size: [1536, 1024], alt: "", sizes: "(max-width: 900px) 100vw, 1256px", cls: "hediye__zemin" })}
      <div class="hediye__metin">
        <p class="eyebrow hediye__eyebrow">${esc(h.eyebrow)}</p>
        <h2 class="hediye__title" id="hediye-title">${esc(h.title)}</h2>
        <p class="hediye__text">${esc(h.text)}</p>
        <a class="btn hediye__cta" href="${h.cta.href}"><span>${esc(h.cta.label)}</span>${icon("arrowRight")}</a>
      </div>
      <ul class="hediye__urunler" aria-label="Hediye seçkisindeki ürünler" tabindex="0">
      ${cards}
      </ul>
    </div>
  </div>
</section>`;
}
