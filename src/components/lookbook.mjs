import { picture } from "./util.mjs";
import { icon } from "./icons.mjs";

// Lookbook (22 Aralık 2026, sahibin isteği): dergi sayfası gibi tek büyük fotoğraf ve altında iki satırlık kısa hikâye.
// Görsel iki ürünün kendi stüdyo çekimi (siyah deri çanta, kırmızı deri kılıf); sahibin isteğiyle 22 Aralık 2026. Metin ürün hakkında doğrulanmamış bir iddia içermez: malzeme,
// üretim yeri ya da adet söylemez; yalnızca markanın bakışını anlatır.
export function lookbookSection() {
  return `<section class="lookbook" id="lookbook" aria-labelledby="lookbook-title">
  <div class="container lookbook__ic">
    <p class="lookbook__ust"><span>LOOKBOOK</span><span class="lookbook__sayi">N° 01 · KIŞ</span></p>
    <figure class="lookbook__kare">
      ${picture({ name: "lookbook-urun", widths: [664, 1100, 1633], size: [1633, 600], alt: "Traverten taş üzerinde siyah deri çanta ve kırmızı deri kılıf; arkada bordo kadife, kurumuş yapraklar ve mermer sütun", sizes: "(min-width:1200px) 1140px, 94vw", cls: "lookbook__foto", media: [{ media: "(max-width:700px)", name: "lookbook-urun-sag", widths: [560, 815], size: [815, 600], sizes: "94vw" }] })}
    </figure>
    <div class="lookbook__hikaye">
      <span class="lookbook__fleur" aria-hidden="true">${icon("fleur")}</span>
      <h2 class="lookbook__baslik" id="lookbook-title">Sessiz Bir Zarafet</h2>
      <p>Kadifenin sıcaklığı, altının yumuşak ışığı ve iyi bir dikişin sakinliği.</p>
      <p>CASE DE LUEVRA, her gün elinizde taşıdığınız küçük bir şeyi kendi tarzınızın bir parçasına dönüştürmek için var.</p>
    </div>
  </div>
</section>`;
}
