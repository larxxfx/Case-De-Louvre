import { icon } from "./icons.mjs";

// "Her Sipariş, Özel Bir Sunum": özel CASE DE LUEVRA kutusu (gerçek ambalaj fotoğrafından yalnızca açık kutu kesiti,
// tools/prepare_sunum_acik.py; sertifika gösterilmez, 16 Aralık 2026). Yanında başlık, açıklama ve gerçekte sunulan
// iki özellik. İkonlar ince şampanya altını çizgi ikonlar; daire, çerçeve ya da rozet zemini yok.
const IMG = "assets/img";
const set = (n, ws, ext) => ws.map((w) => `${IMG}/${n}-${w}.${ext} ${w}w`).join(", ");

const SVG = (body) => `<svg class="sunum__ikon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const IKON = {
  kutu: SVG('<path d="M9 21h30v19H9z"/><path d="M7 15h34v6H7z"/><path d="M24 15v25"/><path d="M24 15c-2.6-4.8-9.5-6.1-9.8-2.3-.2 2.9 5.6 2.6 9.8 2.3"/><path d="M24 15c2.6-4.8 9.5-6.1 9.8-2.3.2 2.9-5.6 2.6-9.8 2.3"/>'),
  kadife: SVG('<path d="M24 8 41 16.5 24 25 7 16.5z"/><path d="M7 23l17 8.5L41 23"/><path d="M7 29.5 24 38l17-8.5"/>'),
};
const OZELLIK = [
  ["kutu", "Özel", "Kutu Tasarımı"],
  ["kadife", "Kadife", "İç Tasarım"],
];

export function presentationSection() {
  const w = [595, 400];
  return `<section class="sunum" id="sunum" aria-labelledby="sunum-title">
  <div class="container sunum__duzen">
    <picture class="sunum__foto">
      <source type="image/avif" srcset="${set("sunum-acik", w, "avif")}" sizes="(max-width: 900px) min(86vw, 520px), 40vw">
      <source type="image/webp" srcset="${set("sunum-acik", w, "webp")}" sizes="(max-width: 900px) min(86vw, 520px), 40vw">
      <img src="${IMG}/sunum-acik-595.jpg" srcset="${set("sunum-acik", w, "jpg")}" sizes="(max-width: 900px) min(86vw, 520px), 40vw" width="595" height="670" alt="Açık CASE DE LUEVRA kutusu: CL monogramlı krem iç kapak ve bordo kadife ürün yuvası" loading="lazy" decoding="async">
    </picture>
    <div class="sunum__icerik">
      <h2 class="sunum__baslik" id="sunum-title">Her Sipariş,<br>Özel Bir Sunum</h2>
      <span class="sunum__ayrac" aria-hidden="true">${icon("fleur")}</span>
      <p class="sunum__metin">Her CASE DE LUEVRA siparişi, detaylara gösterilen özenle hazırlanır. Ürününüz, markamıza özel tasarlanmış kutusunda ve özenli sunumuyla size ulaşır.</p>
      <ul class="sunum__ozellikler">${OZELLIK.map(([k, a, b]) => `<li>${IKON[k]}<span>${a}<br>${b}</span></li>`).join("")}</ul>
    </div>
  </div>
</section>`;
}
