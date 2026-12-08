#!/usr/bin/env node
// Derlenmiş siteyi denetler (ağ kullanmaz). Önce: node tools/build.mjs
// Hata -> çıkış kodu 1. Uyarılar çıkışı bozmaz.
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { products, features, order, banner, hero, site, SHOPIER_STORE } from "../src/data/site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html yok. Önce: node tools/build.mjs");
  process.exit(1);
}
const html = readFileSync(join(DIST, "index.html"), "utf8");
const text = html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

// 1) Brief'teki metinler aynen sayfada olmalı
const required = [
  site.brand, site.established, site.slogan, ...hero.titleLines, hero.cta.label, hero.note,
  ...features.flatMap((f) => [f.title, f.text]),
  ...products.flatMap((p) => [p.name, p.series]),
  order.title, order.text, ...order.steps.flatMap((s) => [s.no, s.text]),
  banner.title, banner.text, banner.cta.label, "KOLEKSİYONLAR",
];
for (const t of required) if (!text.includes(t)) fail(`Metin eksik: "${t}"`);

// 2) Görsel ve dosya yolları mevcut olmalı
const refs = new Set();
for (const m of html.matchAll(/(?:src|href|srcset)="([^"]+)"/g))
  for (const part of m[1].split(",")) {
    const u = part.trim().split(/\s+/)[0];
    if (u && !/^(https?:|#|mailto:|data:)/.test(u)) refs.add(u);
  }
for (const m of html.matchAll(/url\((assets\/[^)]+)\)/g)) refs.add(m[1]);
for (const r of refs) if (!existsSync(join(DIST, r))) fail(`Dosya yok: ${r}`);

// 3) Erişilebilirlik temelleri
for (const m of html.matchAll(/<img\b[^>]*>/g)) {
  if (!/\balt="[^"]+"/.test(m[0])) fail(`alt metni eksik: ${m[0].slice(0, 80)}`);
  if (!/\bwidth="\d+"/.test(m[0]) || !/\bheight="\d+"/.test(m[0])) fail(`img boyutu eksik: ${m[0].slice(0, 80)}`);
}
if ((html.match(/<h1\b/g) || []).length !== 1) fail("Sayfada tam bir h1 olmalı");
if (!/<html lang="tr">/.test(html)) fail('html lang="tr" değil');
for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))
  if (!/rel="noopener noreferrer"/.test(m[0])) fail(`target=_blank rel eksik: ${m[0].slice(0, 80)}`);

// 4) Shopier: ödeme/sepet yok, her ürünün Shopier bağlantısı var
if (/<form\b|checkout|sepete ekle|add to cart|kart numarası/i.test(html)) fail("Sayfada ödeme/sepet öğesi bulundu");
for (const p of products) {
  if (!p.shopierUrl?.startsWith("https://www.shopier.com/")) fail(`${p.name}: Shopier adresi geçersiz`);
  else if (p.shopierUrl === SHOPIER_STORE) warnings.push(`${p.name}: ürün sayfası adresi yok, mağaza adresine gidiyor (src/data/site.mjs)`);
  if (!html.includes(`href="${p.shopierUrl}"`)) fail(`${p.name}: kart bağlantısı sayfada yok`);
}

// 5) SEO
for (const t of ["<title>", 'name="description"', 'property="og:image"', 'application/ld+json'])
  if (!html.includes(t)) fail(`SEO öğesi eksik: ${t}`);
if (!site.url) warnings.push("SITE_URL verilmedi: canonical ve og:url eklenmedi");

// 6) Sayfa ağırlığı (ilk yük: HTML + hero görseli)
const kb = Buffer.byteLength(html) / 1024;
if (kb > 80) fail(`index.html çok büyük: ${kb.toFixed(1)} KB`);

for (const w of warnings) console.warn(`UYARI: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`HATA: ${e}`);
  process.exit(1);
}
console.log(`Kontroller geçti (${required.length} metin, ${refs.size} dosya yolu).`);
