import { icon } from "./icons.mjs";

// Lookbook dergisi (22 Aralık 2026, sahibin isteği: gönderdiği videodaki gibi masada açık duran, sayfaları çevrilen bir
// katalog; "ürün olsun"). Her yayında solda ürünün kendi stüdyo çekimi, sağda kısa bir başlık. Sayfalar parmakla ya da
// fareyle çevrilir (assets/lookbook-dergi.js); betik yoksa ya da azaltılmış harekette düğmelerle anında değişir.
// Metinler ürün hakkında doğrulanmamış bir iddia içermez (malzeme, üretim yeri, adet söylemez); markanın bakışını anlatır.
const IMG = "../assets/img";
const foto = (n, alt) =>
  `<picture class="dergi__foto"><source type="image/avif" srcset="${IMG}/lookbook-sayfa-${n}-420.avif 420w, ${IMG}/lookbook-sayfa-${n}-840.avif 840w" sizes="(min-width:1200px) 540px, 46vw"><source type="image/webp" srcset="${IMG}/lookbook-sayfa-${n}-420.webp 420w, ${IMG}/lookbook-sayfa-${n}-840.webp 840w" sizes="(min-width:1200px) 540px, 46vw"><img src="${IMG}/lookbook-sayfa-${n}-840.jpg" width="840" height="1120" alt="${alt}" loading="lazy" decoding="async" draggable="false"></picture>`;
const yazi = (no, baslik, metin, son = "", id = "") =>
  `<div class="dergi__yazi"><p class="dergi__no">N° 0${no} · KIŞ</p><span class="dergi__fleur" aria-hidden="true">${icon("fleur")}</span>` +
  `<h${id ? 2 : 3} class="dergi__baslik"${id ? ` id="${id}"` : ""}>${baslik}</h${id ? 2 : 3}><p class="dergi__metin">${metin}</p>${son}` +
  `<p class="dergi__marka">CASE DE LUEVRA</p></div>`;

export function lookbookSection() {
  const f1 = foto(1, "Traverten taş üzerinde siyah deri çanta; arkada kurumuş kırmızı yapraklar ve bordo kadife");
  const f2 = foto(2, "Traverten taş üzerinde dik duran kırmızı deri kılıf; arkada bordo kadife ve mermer sütun");
  const f3 = foto(3, "Traverten zemin üzerinde pembe kılıf ve kapak; yanda bordo kadife");
  const y1 = yazi(1, "Sessiz Bir Zarafet", "Kadifenin sıcaklığı, altının yumuşak ışığı ve iyi bir dikişin sakinliği.", "", "lookbook-title");
  const y2 = yazi(2, "Bir Parça Sanat", "Her gün elinizde taşıdığınız küçük bir şey, kendi tarzınızın bir parçası olsun.");
  const y3 = yazi(3, "Size Yakışanı Seçin", "Koleksiyonun tamamını gezin, beğendiğinize dokunun; Shopier’de açılsın.",
    `<a class="dergi__cta" href="../urunler/" data-perde-gecis><span>Koleksiyonu Keşfet</span>${icon("arrowRight")}</a>`);
  return `<section class="lookbook dergi" id="lookbook" aria-labelledby="lookbook-title">
  <div class="container lookbook__ic">
    <p class="lookbook__ust"><span>LOOKBOOK</span><span class="lookbook__sayi">N° 01 · KIŞ</span></p>
    <div class="dergi__sahne" data-dergi tabindex="0" role="group" aria-roledescription="katalog" aria-label="Lookbook kataloğu. Sayfaları çevirmek için sürükleyin ya da sağ ve sol ok tuşlarını kullanın.">
      <div class="dergi__kitap">
        <div class="dergi__sayfa dergi__sayfa--sol">${f1}</div>
        <div class="dergi__sayfa dergi__sayfa--sag">${y3}</div>
        <div class="dergi__yaprak" data-yaprak><div class="dergi__yuz dergi__yuz--on">${y1}</div><div class="dergi__yuz dergi__yuz--arka">${f2}</div></div>
        <div class="dergi__yaprak" data-yaprak><div class="dergi__yuz dergi__yuz--on">${y2}</div><div class="dergi__yuz dergi__yuz--arka">${f3}</div></div>
      </div>
    </div>
    <div class="dergi__kontrol">
      <button type="button" class="dergi__ok" data-dergi-geri aria-label="Önceki sayfa">${icon("arrowLeft")}</button>
      <span class="dergi__sayac" data-dergi-sayac aria-live="polite">1 / 3</span>
      <button type="button" class="dergi__ok" data-dergi-ileri aria-label="Sonraki sayfa">${icon("arrowRight")}</button>
    </div>
  </div>
</section>`;
}
