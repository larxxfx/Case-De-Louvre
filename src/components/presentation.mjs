import { icon } from "./icons.mjs";

// "Her Sipariş, Özel Bir Sunum" (referans: incoming/sunum/referans.png). Sol: gerçek ambalaj fotoğrafı (kutular,
// sertifika, kadife yuva; tools/prepare_sunum.py). Sağ: başlık, açıklama ve üç özellik. İkonlar aynı ölçü ve
// aynı çizgi kalınlığında ince şampanya altını çizgi ikonlar; daire, çerçeve ya da rozet zemini yok.
const IMG = "assets/img";
const set = (n, ws, ext) => ws.map((w) => `${IMG}/${n}-${w}.${ext} ${w}w`).join(", ");
const DAR = "(max-width: 900px), (orientation: portrait) and (max-width: 1100px)";

const SVG = (body) => `<svg class="sunum__ikon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
// mühür: 16 dilimli tırtıklı kenar, iç halka, iki kurdele ucu
const rozet = (() => {
  const cx = 24, cy = 19, n = 16, ro = 12.5, ri = 11;
  let d = "";
  for (let i = 0; i <= n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? ri : ro;
    d += `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
})();
const IKON = {
  kutu: SVG('<path d="M9 21h30v19H9z"/><path d="M7 15h34v6H7z"/><path d="M24 15v25"/><path d="M24 15c-2.6-4.8-9.5-6.1-9.8-2.3-.2 2.9 5.6 2.6 9.8 2.3"/><path d="M24 15c2.6-4.8 9.5-6.1 9.8-2.3.2 2.9-5.6 2.6-9.8 2.3"/>'),
  sertifika: SVG(`<path d="${rozet}"/><circle cx="24" cy="19" r="7.5"/><path d="M18.6 29.4 15 41l4.6-2.4L22.4 43l2.4-11.2"/><path d="M29.4 29.4 33 41l-4.6-2.4L25.6 43l-2.4-11.2"/>`),
  kadife: SVG('<path d="M24 8 41 16.5 24 25 7 16.5z"/><path d="M7 23l17 8.5L41 23"/><path d="M7 29.5 24 38l17-8.5"/>'),
};
const OZELLIK = [
  ["kutu", "Özel", "Kutu Tasarımı"],
  ["sertifika", "Ürün", "Sertifikası"],
  ["kadife", "Kadife", "İç Tasarım"],
];

export function presentationSection() {
  const genis = [1774, 1400, 1000], kutu = [1135, 800, 560];
  return `<section class="sunum" id="sunum" aria-labelledby="sunum-title">
  <picture class="sunum__foto">
    <source media="${DAR}" type="image/avif" srcset="${set("sunum-kutu", kutu, "avif")}" sizes="100vw">
    <source media="${DAR}" type="image/webp" srcset="${set("sunum-kutu", kutu, "webp")}" sizes="100vw">
    <source media="${DAR}" srcset="${set("sunum-kutu", kutu, "jpg")}" sizes="100vw" width="1135" height="723">
    <source type="image/avif" srcset="${set("sunum-genis", genis, "avif")}" sizes="100vw">
    <source type="image/webp" srcset="${set("sunum-genis", genis, "webp")}" sizes="100vw">
    <img src="${IMG}/sunum-genis-1400.jpg" srcset="${set("sunum-genis", genis, "jpg")}" sizes="100vw" width="1774" height="723" alt="CASE DE LUEVRA ambalajı: CL monogramlı bordo kadife kutu, CASE DE LUEVRA yazılı krem iç kapak, bordo kadife ürün yuvası ve mühürlü ürün sertifikası" loading="lazy" decoding="async">
  </picture>
  <div class="sunum__icerik">
    <h2 class="sunum__baslik" id="sunum-title">Her Sipariş,<br>Özel Bir Sunum</h2>
    <span class="sunum__ayrac" aria-hidden="true">${icon("fleur")}</span>
    <p class="sunum__metin">Her CASE DE LUEVRA siparişi, detaylara gösterilen özenle hazırlanır. Ürününüz, markamıza özel tasarlanmış kutusunda ve özenli sunumuyla size ulaşır.</p>
    <ul class="sunum__ozellikler">${OZELLIK.map(([k, a, b]) => `<li>${IKON[k]}<span>${a}<br>${b}</span></li>`).join("")}</ul>
  </div>
</section>`;
}
