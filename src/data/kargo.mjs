// Ücretsiz kargo eşiği: TEK merkezi ayar (16 Aralık 2026). Tutarlar kuruş cinsinden tamsayıdır (kayan nokta hatası olmaz).
// Not: bu site yalnızca bilgilendirir; kargo ücretinin gerçekten sıfırlanması Shopier mağaza ayarında tanımlanmalıdır.
export const UCRETSIZ_KARGO_ESIK_KURUS = 200000; // 2.000,00 TL

/** 1550 → 155000 kuruş; "1.550,50" gibi metinler de kabul edilir. */
export const kurus = (tl) => (typeof tl === "number" ? Math.round(tl * 100) : Math.round(Number(String(tl).replace(/\./g, "").replace(",", ".")) * 100));

/** 155000 → "1.550 TL"; kuruş varsa "1.550,50 TL" */
export const tlYaz = (k) => {
  const tam = Math.floor(k / 100), kr = k % 100;
  return `${String(tam).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${kr ? "," + String(kr).padStart(2, "0") : ""} TL`;
};

export const esikMetni = () => `${tlYaz(UCRETSIZ_KARGO_ESIK_KURUS)} ve Üzeri Siparişlerde Ücretsiz Kargo`;
export const urunNotu = () => `${tlYaz(UCRETSIZ_KARGO_ESIK_KURUS)} ve üzeri siparişlerde ücretsiz kargo.`;

/** Seçim listesi toplamına (kuruş) göre durum. Aynı hesap tarayıcıda src/scripts/kargo.js içinde de yapılır (eşik sayfadan okunur). */
export function kargoDurumu(toplamKurus, esik = UCRETSIZ_KARGO_ESIK_KURUS) {
  const t = Math.max(0, Math.round(toplamKurus));
  if (t >= esik) return { ucretsiz: true, kalanKurus: 0, mesaj: "Tebrikler! Kargonuz ücretsiz." };
  const kalan = esik - t;
  return { ucretsiz: false, kalanKurus: kalan, mesaj: `Ücretsiz kargo için ${tlYaz(kalan)} daha ekleyin.` };
}

/** Tek ürünün fiyatına (TL) göre ürün sayfası notu (21 Aralık 2026). Fiyat doğrulanmadıysa genel eşik notu. */
export function urunKargoDurumu(fiyatTl) {
  if (fiyatTl == null) return { metin: urunNotu(), ucretsiz: false };
  const d = kargoDurumu(kurus(fiyatTl));
  return d.ucretsiz ? { metin: "Bu ürünle kargonuz ücretsiz.", ucretsiz: true } : { metin: `Bu ürüne ${tlYaz(d.kalanKurus)} daha eklerseniz kargonuz ücretsiz.`, ucretsiz: false };
}
