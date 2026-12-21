import { icon } from "./icons.mjs";
import { tlYaz, UCRETSIZ_KARGO_ESIK_KURUS } from "../data/kargo.mjs";

// Ayrıcalıklar şeridi (21 Aralık 2026, premium tur): girişin hemen altında, markanın sunduğu üç somut güvence.
// Metinler sitede zaten yazan gerçeklere dayanır (Hakkımızda: özel kutu ve sertifika; ödeme Shopier'de; kargo eşiği).
const MADDELER = [
  { ikon: "box", baslik: "Özel kutusunda, sertifikasıyla", metin: "Her sipariş markamıza özel kutusunda ve ürün sertifikasıyla hazırlanır." },
  { ikon: "bag", baslik: "Shopier güvencesiyle ödeme", metin: "Ödemenizi Shopier’in güvenli sayfasında, kartınızla tek çekim ya da taksitle yaparsınız." },
  { ikon: "truck", baslik: `${tlYaz(UCRETSIZ_KARGO_ESIK_KURUS)} üzeri ücretsiz kargo`, metin: "Siparişiniz özenle paketlenip kargoya verilir." },
];

export function ayricalikSection() {
  return `<section class="ayricalik" aria-label="Ayrıcalıklarımız">
  <ul class="ayricalik__liste container">
    ${MADDELER.map((m) => `<li class="ayricalik__madde">${icon(m.ikon, "ayricalik__ikon")}<span class="ayricalik__metin"><span class="ayricalik__baslik">${m.baslik}</span><span class="ayricalik__alt">${m.metin}</span></span></li>`).join("\n    ")}
  </ul>
</section>`;
}
