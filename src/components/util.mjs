// Ortak yardımcılar.
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Dış bağlantı (Shopier, Instagram): yeni sekmede, güvenli.
export const ext = (href) => `href="${esc(href)}" target="_blank" rel="noopener noreferrer"`;
// Ürün kartı bağlantısı (21 Aralık 2026, sahibin kararı): Shopier kataloğundaki ürüne tıklayınca doğrudan
// o ürünün Shopier sayfası yeni sekmede açılır; sitede ara bir satın alma adımı yoktur. Eski katalogda site içi sayfa.
export const urunLink = (p, base = "") => (p.shopierUrl && p.source === "shopier" ? ext(p.shopierUrl) : `href="${esc(base + p.slug + "/")}"`);
export const urunLinkNot = (p) => (p.shopierUrl && p.source === "shopier" ? '<span class="sr-only"> (Shopier’de yeni sekmede açılır)</span>' : "");

const IMG = "assets/img";

/**
 * Duyarlı <picture>: AVIF -> WebP -> JPEG.
 * name: src/assets/img içindeki temel ad, widths: üretilmiş genişlikler, size: [genişlik, yükseklik] (en büyük)
 */
export function picture({ name, widths, size, alt, sizes, cls = "", eager = false, media = [] }) {
  const set = (ext) => widths.map((w) => `${IMG}/${name}-${w}.${ext} ${w}w`).join(", ");
  const largest = Math.max(...widths);
  const fallback = widths.includes(1200) ? 1200 : largest;
  const art = media
    .map(
      (m) =>
        `<source media="${m.media}" type="image/avif" srcset="${m.widths.map((w) => `${IMG}/${m.name}-${w}.avif ${w}w`).join(", ")}" sizes="${m.sizes}">` +
        `<source media="${m.media}" type="image/webp" srcset="${m.widths.map((w) => `${IMG}/${m.name}-${w}.webp ${w}w`).join(", ")}" sizes="${m.sizes}">` +
        `<source media="${m.media}" srcset="${m.widths.map((w) => `${IMG}/${m.name}-${w}.jpg ${w}w`).join(", ")}" sizes="${m.sizes}" width="${m.size[0]}" height="${m.size[1]}">`,
    )
    .join("");
  return `<picture class="${cls}">${art}<source type="image/avif" srcset="${set("avif")}" sizes="${sizes}"><source type="image/webp" srcset="${set("webp")}" sizes="${sizes}"><img src="${IMG}/${name}-${fallback}.jpg" srcset="${set("jpg")}" sizes="${sizes}" width="${size[0]}" height="${size[1]}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
