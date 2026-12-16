import { icon } from "./icons.mjs";

// "Her Sipariş, Özel Bir Sunum": gerçek ambalaj fotoğrafından kapalı kutu, açık kutu ve ürün sertifikası kartı
// (tools/prepare_sunum_set.py; görsel yeniden çizilmez, yalnızca kırpılır. 16 Aralık 2026 kararı: sertifika ayrı öğe
// olarak gösterilir). Yanında başlık, açıklama ve sunumun üç parçası. İkonlar ince şampanya altını çizgi ikonlar; daire, çerçeve ya da rozet zemini yok.
const IMG = "assets/img";
const set = (n, ws, ext) => ws.map((w) => `${IMG}/${n}-${w}.${ext} ${w}w`).join(", ");

const SVG = (body) => `<svg class="sunum__ikon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const IKON = {
  kutu: SVG('<path d="M9 21h30v19H9z"/><path d="M7 15h34v6H7z"/><path d="M24 15v25"/><path d="M24 15c-2.6-4.8-9.5-6.1-9.8-2.3-.2 2.9 5.6 2.6 9.8 2.3"/><path d="M24 15c2.6-4.8 9.5-6.1 9.8-2.3.2 2.9-5.6 2.6-9.8 2.3"/>'),
  kadife: SVG('<path d="M24 8 41 16.5 24 25 7 16.5z"/><path d="M7 23l17 8.5L41 23"/><path d="M7 29.5 24 38l17-8.5"/>'),
};
IKON.sertifika = SVG('<path d="M12 7h24v30H12z"/><path d="M17 14h14M17 19h14M17 24h9"/><circle cx="31" cy="35" r="5"/><path d="m28.5 39.5-1.5 5 4-2 4 2-1.5-5"/>');
const OZELLIK = [
  ["kutu", "Özel", "Kutu Tasarımı"],
  ["kadife", "Kadife", "İç Tasarım"],
  ["sertifika", "Ürün", "Sertifikası"],
];

export function presentationSection() {
  const w = [1010, 720, 460];
  const S = "(max-width: 900px) min(92vw, 640px), 52vw";
  return `<section class="sunum" id="sunum" aria-labelledby="sunum-title">
  <div class="container sunum__duzen">
    <picture class="sunum__foto">
      <source type="image/avif" srcset="${set("sunum-set", w, "avif")}" sizes="${S}">
      <source type="image/webp" srcset="${set("sunum-set", w, "webp")}" sizes="${S}">
      <img src="${IMG}/sunum-set-720.jpg" srcset="${set("sunum-set", w, "jpg")}" sizes="${S}" width="1010" height="701" alt="CASE DE LUEVRA sunumu: kapalı bordo kutu, CL monogramlı krem iç kapaklı açık kutu ve mühürlü ürün sertifikası" loading="lazy" decoding="async">
    </picture>
    <div class="sunum__icerik">
      <h2 class="sunum__baslik" id="sunum-title">Her Sipariş,<br>Özel Bir Sunum</h2>
      <span class="sunum__ayrac" aria-hidden="true">${icon("fleur")}</span>
      <p class="sunum__metin">Her CASE DE LUEVRA siparişi, detaylara gösterilen özenle hazırlanır. Ürününüz, markamıza özel tasarlanmış kutusunda, ürün sertifikası ile birlikte özenle size ulaşır.</p>
      <ul class="sunum__ozellikler">${OZELLIK.map(([k, a, b]) => `<li>${IKON[k]}<span>${a}<br>${b}</span></li>`).join("")}</ul>
    </div>
  </div>
</section>`;
}
