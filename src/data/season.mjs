// Sezon teması: geçici katman. Normal tasarıma dönmek için `aktif: false` yapın (ya da derlemede SEZON=kapali).
// Kapalıyken hero metni, düğmesi ve görünümü tamamen eski hâline döner; sezon CSS'i sayfaya hiç eklenmez.
export const season = {
  aktif: process.env.SEZON ? process.env.SEZON !== "kapali" : true,
  id: "kis",
  // Marka sahibinin verdiği metinler (11 Aralık 2026)
  eyebrow: "", // 13 Aralık: kaidenin altında yazı yok
  titleLines: ["Kış", "Koleksiyonu"],
  sub: "Yılın en özel dönemine eşlik eden seçkin tasarımlar.",
  cta: { label: "Koleksiyonu Keşfet", href: "urunler/" },
  // Kış kampanyası bölümü (hero'nun hemen altı): üçlü görsel + kısa metin. Görseller marka sahibinin verdiği
  // kampanya fotoğraflarıdır (tools/prepare_season.py). İndirim, stok ya da "sınırlı üretim" iddiası yazılmaz.
  // Hediye seçkisi (ürünler bölümünün altı): krem saten fotoğrafı (marka sahibinin verdiği gerçek kumaş) üzerinde
  // sahibin ilk 22 ürününden üçü, kendi gri kumaşlı orijinal fotoğraflarıyla (kesilmez, değiştirilmez).
  // Metin, sunum bölümündeki doğrulanmış bilgiye dayanır (özel kutu ve özenli sunum); fiyat/indirim yazılmaz.
  hediye: {
    eyebrow: "HEDİYE SEÇKİSİ",
    title: "Sevdiklerinize zarif bir hediye",
    text: "Her sipariş, markamıza özel tasarlanmış kutusunda ve özenli sunumuyla ulaşır.",
    cta: { label: "Hediye seçkisini keşfet", href: "urunler/" },
    urunler: ["cognac-brown-leather-pouch", "wild-elegance-case", "pink-crystal-case"],
  },
  kampanya: {
    eyebrow: "KIŞ KOLEKSİYONU",
    title: "Yılbaşı’na Özel",
    text: "Zamansız detaylar, kışın zarafetiyle buluşuyor.",
    cta: { label: "Koleksiyonu Keşfet", href: "urunler/" },
    panels: [
      { name: "kis-doku", widths: [840, 560], size: [840, 1050], caption: "Doku", alt: "Ekose desenli kılıfın dokusu, karlı taş basamak üzerinde yakın çekim" },
      { name: "kis-elde", widths: [446], size: [446, 557], caption: "Günlük", alt: "Bordo paltolu bir el, ekose desenli kılıfı tutarken" },
      { name: "kis-sahne", widths: [1122, 800, 560], size: [1122, 1402], caption: "Vitrin", alt: "Ekose desenli kılıf, kar yağarken bordo kadife üzerinde, fener ışığında" },
    ],
  },
};
