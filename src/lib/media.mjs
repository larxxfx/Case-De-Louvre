// Derleme sırasında ürün klasörlerini okur: fotoğraflar ve 360° kareler.
// Klasörde dosya yoksa ürün fotoğrafsız / 360°'sız kabul edilir; hiçbir şey uydurulmaz.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const SPIN_FRAME_COUNTS = [36, 72];
export const frameName = (i) => `frame-${String(i).padStart(3, "0")}.webp`;

/** WebP dosyasının genişlik/yüksekliği (VP8, VP8L, VP8X başlıkları). */
export function webpSize(file) {
  const b = readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") {
    const v = b.readUInt32LE(21);
    return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)];
  }
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return null;
}

/**
 * Ürün medyası.
 * photos: [{ name, widths, size }]  (tools/prepare_products.py yazar: photos/manifest.json)
 * spin:   { frames, size, small } | null  — yalnızca 36 veya 72 kare eksiksizse etkin.
 */
export function productMedia(productsDir, slug) {
  const dir = join(productsDir, slug);
  const out = { photos: [], spin: null, problems: [] };
  if (!existsSync(dir)) return out;

  const manifest = join(dir, "photos", "manifest.json");
  if (existsSync(manifest)) out.photos = JSON.parse(readFileSync(manifest, "utf8"));

  const spinDir = join(dir, "360");
  if (existsSync(spinDir)) {
    const frames = readdirSync(spinDir).filter((f) => /^frame-\d{3}\.webp$/.test(f)).sort();
    if (frames.length) {
      const n = frames.length;
      const contiguous = frames.every((f, i) => f === frameName(i + 1));
      if (!SPIN_FRAME_COUNTS.includes(n)) out.problems.push(`${slug}: 360° kare sayısı ${n} (36 veya 72 olmalı)`);
      else if (!contiguous) out.problems.push(`${slug}: 360° kareleri sıralı değil (frame-001…frame-${String(n).padStart(3, "0")})`);
      else {
        const small = existsSync(join(spinDir, "sm")) && readdirSync(join(spinDir, "sm")).filter((f) => /^frame-\d{3}\.webp$/.test(f)).length === n;
        out.spin = { frames: n, size: webpSize(join(spinDir, frames[0])) || [1200, 1200], small };
      }
    }
  }
  // Vitrin ürün görseli (tek kare yeterli). 360° değildir; yalnızca vitrin için.
  const aciDir = join(dir, "aci");
  if (existsSync(aciDir)) {
    const frames = readdirSync(aciDir).filter((f) => /^frame-\d{3}\.webp$/.test(f)).sort();
    if (frames.length >= 1 && frames.every((f, i) => f === frameName(i + 1))) {
      const small = existsSync(join(aciDir, "sm")) && readdirSync(join(aciDir, "sm")).filter((f) => /^frame-\d{3}\.webp$/.test(f)).length === frames.length;
      out.angles = { frames: frames.length, size: webpSize(join(aciDir, frames[0])) || [900, 1300], small, smallSize: small ? webpSize(join(aciDir, "sm", frames[0])) : null };
    }
  }
  return out;
}
