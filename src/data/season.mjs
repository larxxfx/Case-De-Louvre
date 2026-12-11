// Sezon teması: geçici katman. Normal tasarıma dönmek için `aktif: false` yapın (ya da derlemede SEZON=kapali).
// Kapalıyken hero metni, düğmesi ve görünümü tamamen eski hâline döner; sezon CSS'i sayfaya hiç eklenmez.
export const season = {
  aktif: process.env.SEZON ? process.env.SEZON !== "kapali" : true,
  id: "kis",
  // Marka sahibinin verdiği metinler (11 Aralık 2026)
  eyebrow: "CASE DE LOUVRE",
  titleLines: ["Kış", "Koleksiyonu"],
  sub: "Yılın en özel dönemine eşlik eden seçkin tasarımlar.",
  cta: { label: "Koleksiyonu Keşfet", href: "urunler/" },
};
