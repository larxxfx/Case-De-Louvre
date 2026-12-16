import { productImage } from "./catalog.mjs";
import { monogram } from "./monogram.mjs";
import { icon } from "./icons.mjs";
import { esc } from "./util.mjs";

// Ana sayfadan showroom'a giriş (16 Aralık 2026): solda başlık ve "SHOWROOM'A GİR", sağda mermer CL platformu üzerinde
// katalogdan üç gerçek ürün fotoğrafı (yay biçiminde). Platform yavaş döner; azaltılmış harekette durur.
export function showroomGirisSection({ products, media, href = "showroom/" }) {
  const secim = ["iluma-i-one", "iluma-prime", "iluma-one"]
    .map((c) => products.find((p) => p.collection === c && media[p.slug]?.photos[0]))
    .filter(Boolean);
  const kart = (p, i) => `<li class="srg__urun srg__urun--${i}">${productImage({ ...p, name: "" }, { ...media[p.slug].photos[0], alt: "" }, { sizes: "(max-width: 900px) 30vw, 180px" })}</li>`;
  return `<section class="srg" aria-labelledby="srg-title">
  <div class="container srg__duzen">
    <div class="srg__metin">
      <p class="srg__kicker">SHOWROOM</p>
      <h2 class="srg__baslik" id="srg-title">Koleksiyon Showroom’u</h2>
      <p class="srg__aciklama">Tüm koleksiyonu keşfedin ve ürün detaylarını yakından inceleyin.</p>
      <a class="btn btn--outline srg__btn" href="${esc(href)}">SHOWROOM’A GİR ${icon("arrowRight")}</a>
    </div>
    <div class="srg__sahne" aria-hidden="true">
      <ul class="srg__urunler">${secim.map(kart).join("")}</ul>
      <div class="srg__pod">
        <div class="srg__yan"><span>360° · Koleksiyonu döndürerek inceleyin</span></div>
        <div class="srg__ust"><div class="srg__disk">${monogram("srg__mono")}<span class="srg__ad">CASE DE LUEVRA</span></div></div>
      </div>
    </div>
  </div>
</section>`;
}
