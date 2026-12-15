// Katalog envanteri: her ürünün kimliği (slug), adı, tedarikçi kodu, koleksiyonu, kaynağı, fiyat/stok durumu ve
// sitedeki mevcut görsel(ler)i. Görsel içe aktarma (tools/import_gorseller.py) ürün listesini buradan okur.
// Kullanım: node tools/katalog_envanter.mjs            → JSON (stdout)
//           node tools/katalog_envanter.mjs --csv      → CSV (stdout), ör. docs/katalog-envanter.csv
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { products, collectionOf } from "../src/data/catalog.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const rows = products.map((p) => {
  const dir = join("src", "assets", "products", p.slug, "photos");
  const mf = join(ROOT, dir, "manifest.json");
  const photos = existsSync(mf) ? JSON.parse(readFileSync(mf, "utf8")) : [];
  return {
    slug: p.slug,
    name: p.name,
    code: p.code || null,
    collection: p.collection,
    collectionLabel: collectionOf(p)?.label || p.collection,
    source: p.source, // owner = sahibin ilk 22 ürünü, iqase = tedarikçi kataloğu
    price: p.price,
    stock: p.stock,
    shopierUrl: p.shopierUrl,
    photoDir: dir,
    photos: photos.map((f) => ({ file: `${f.name}-${Math.max(...f.widths)}.jpg`, size: f.size })),
  };
});

if (process.argv.includes("--csv")) {
  const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const head = ["slug", "ad", "kod", "koleksiyon", "kaynak", "fiyat", "stok", "shopier", "gorsel_klasoru", "gorsel_sayisi", "ana_gorsel", "ana_gorsel_boyut"];
  console.log(head.join(","));
  for (const r of rows) {
    const f = r.photos[0];
    console.log([r.slug, r.name, r.code, r.collectionLabel, r.source === "owner" ? "sahip" : "tedarikci", r.price, r.stock, r.shopierUrl, r.photoDir, r.photos.length, f?.file, f ? f.size.join("x") : ""].map(q).join(","));
  }
} else {
  console.log(JSON.stringify(rows, null, 1));
}
