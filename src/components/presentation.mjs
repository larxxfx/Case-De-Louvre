import { about } from "../data/site.mjs";
import { esc } from "./util.mjs";

// Hakkımızda + "Her Sipariş, Özel Bir Sunum" (16 Aralık 2026): marka sahibinin verdiği TEK görsel, bütün cihazlarda
// aynı ve eksiksiz (kırpma yok, oran korunur: width 100%, height auto, object-fit contain). Görselin üstüne hiçbir şey
// eklenmez. Görseldeki metinler ekran okuyucular ve arama motorları için görünmez HTML olarak da yazılır.
// Görsele dokunmak tam çözünürlüklü dosyayı açar (telefonda iki parmakla büyütülebilir).
const IMG = "assets/img";
const W = [2172, 1600, 1100, 760];
const set = (e) => W.map((w) => `${IMG}/ambalaj-sunum-${w}.${e} ${w}w`).join(", ");
const SIZES = "(max-width: 1600px) 100vw, 1600px";

export function presentationSection() {
  return `<section class="ambalaj" id="hakkimizda" aria-labelledby="about-title">
  <h2 class="sr-only" id="about-title">${esc(about.title)}</h2>
  <p class="sr-only">${esc(about.text)}</p>
  <h2 class="sr-only" id="sunum-title">Her Sipariş, Özel Bir Sunum</h2>
  <p class="sr-only">Her CASE DE LUEVRA siparişi, detaylara gösterilen özenle hazırlanır. Ürününüz, markamıza özel tasarlanmış kutusunda ve ürün sertifikası ile birlikte sunulur.</p>
  <figure class="ambalaj__gorsel">
    <a href="${IMG}/ambalaj-sunum-2172.jpg" aria-label="Ambalaj görselini tam boyutta aç">
      <picture>
        <source type="image/avif" srcset="${set("avif")}" sizes="${SIZES}">
        <source type="image/webp" srcset="${set("webp")}" sizes="${SIZES}">
        <img src="${IMG}/ambalaj-sunum-1600.jpg" srcset="${set("jpg")}" sizes="${SIZES}" width="2172" height="724" alt="CASE DE LUEVRA ambalajı: kapalı bordo kutu, CL monogramlı krem iç kapaklı açık kutu ve mühürlü ürün sertifikası; yanında Hakkımızda ve Her Sipariş, Özel Bir Sunum yazıları" loading="lazy" decoding="async">
      </picture>
    </a>
  </figure>
</section>`;
}
