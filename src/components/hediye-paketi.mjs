import { site } from "../data/site.mjs";
import { esc } from "./util.mjs";
import { icon } from "./icons.mjs";

// Hediye paketi (21 Aralık 2026, Emir: "hepsini ekle"): CL monogramlı bordo kutu ve not kartı.
// Fiyat ya da ücret yazılmaz, Shopier'de olmayan bir seçenek vaat edilmez: not kartı isteği Instagram'dan alınır.
// Görsel: Emir'in pencere önünde CL kutusu sahnesi (tools/prepare_yilbasi.py), kırpılmadan kendi oranında.
const G = "assets/img/hediye-kutu";
export function hediyePaketiSection() {
  const ig = site.instagram?.url;
  return `<section class="hp" id="hediye-paketi" aria-labelledby="hp-title">
  <div class="container hp__ic">
    <figure class="hp__gorsel">
      <picture>
        <source type="image/avif" srcset="${G}-860.avif 860w, ${G}-560.avif 560w" sizes="(max-width: 860px) 92vw, 520px">
        <source type="image/webp" srcset="${G}-860.webp 860w, ${G}-560.webp 560w" sizes="(max-width: 860px) 92vw, 520px">
        <img src="${G}-560.jpg" srcset="${G}-860.jpg 860w, ${G}-560.jpg 560w" sizes="(max-width: 860px) 92vw, 520px" width="860" height="620" alt="Karlı pencere önünde, fener ışığında kurdeleli bordo CASE DE LUEVRA kutusu" loading="lazy" decoding="async">
      </picture>
    </figure>
    <div class="hp__metin">
      <p class="eyebrow hp__ust">HEDİYE PAKETİ</p>
      <h2 class="hp__baslik" id="hp-title">Sevdiklerinize Özenle Hazırlanmış Bir Hediye</h2>
      <p class="hp__yazi">Her CASE DE LUEVRA siparişi, CL monogramlı bordo kutusunda gönderilir.</p>
      <p class="hp__yazi">Siparişiniz bir hediyeyse, kutuya eklemek istediğiniz notu Instagram’dan bize yazın; mesajınızı not kartına yazıp kutuya ekleyelim.</p>
      <div class="hp__dugmeler">
        ${ig ? `<a class="btn btn--altin hp__cta" href="${esc(ig)}" target="_blank" rel="noopener noreferrer"><span>Instagram’dan Yazın</span>${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>` : ""}
        <a class="btn btn--outline hp__cta" href="urunler/"><span>Ürünleri İnceleyin</span>${icon("arrowRight")}</a>
      </div>
    </div>
  </div>
</section>`;
}
