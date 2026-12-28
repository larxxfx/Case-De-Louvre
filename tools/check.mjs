#!/usr/bin/env node
// Derlenmiş siteyi denetler (ağ kullanmaz). Önce: node tools/build.mjs
// Hata -> çıkış kodu 1. Uyarılar çıkışı bozmaz.
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, dirname, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { season } from "../src/data/season.mjs";
import { products as homeCards, about, order, banner, hero, site, SHOPIER_STORE } from "../src/data/site.mjs";
import { products, curated, gizli, collections as allCollections } from "../src/data/catalog.mjs";
import { logoAltYazi } from "../src/components/monogram.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = process.env.CDL_DIST || join(ROOT, "dist");
const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html yok. Önce: node tools/build.mjs");
  process.exit(1);
}
const load = (path) => {
  const file = join(DIST, path, "index.html");
  if (!existsSync(file)) return fail(`Sayfa yok: /${path}`), null;
  return readFileSync(file, "utf8");
};
const textOf = (html) =>
  html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ");

// Her sayfada ortak denetimler: dosya yolları, erişilebilirlik, ödeme yok, SEO, ağırlık.
let refCount = 0;
function common(path, html) {
  // 28 Aralık 2026: logo artık EST. 2026 taşımıyor; dış SVG dosyasından <use> (Safari içindeki degrade/kırpmayı çizmiyordu) yok
  if (/EST\.?\s*2026/i.test(html)) fail(`${path || "/"}: "EST. 2026" kalmış`);
  if (/<use\b[^>]*href="[^"#]+\.svg[^"]*#/.test(html)) fail(`${path || "/"}: dış SVG dosyasından <use> var (Safari'de degrade/kırpma çizilmez)`);
  const where = `/${path}`;
  // Doğrulanmamış kampanya iddiaları (sezon metinleri dahil) yazılmaz.
  // Marka: CASE DE LUEVRA. Eski ad görünür metinde, başlıkta, açıklamada, alt metinde ve JSON-LD'de yer almaz.
  // İstisna: gerçek dış hesap adresleri (alan adı, Instagram, e-posta, Shopier mağaza adresi) değişmeden kalır.
  const eski = html.replace(/(https?:\/\/)?(www\.)?casedelouvre\.com|instagram\.com\/casedelouvre|shopier\.com\/casedelouvre|casedelouvre@gmail\.com|>casedelouvre</g, "").match(/.{0,30}louvre.{0,20}/i);
  if (eski) fail(`${where}: eski marka adı geçiyor: "${eski[0]}"`);
  const claim = textOf(html).match(/sınırlı (üretim|sayıda|stok)|son \d+ ürün|%\s?\d+ indirim|\d+\s?% indirim|indirimli|kampanyalı fiyat/i);
  if (claim) fail(`${where}: doğrulanmamış iddia: "${claim[0]}"`);
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href|srcset|data-base)="([^"]+)"/g))
    for (const part of m[1].split(",")) {
      const u = part.trim().split(/\s+/)[0];
      if (u && !/^(https?:|#|mailto:|data:)/.test(u)) refs.add(u.split(/[?#]/)[0]);
    }
  for (const m of html.matchAll(/url\(((?:\.\.\/)*assets\/[^)]+)\)/g)) refs.add(m[1].split(/[?#]/)[0]);
  for (const r of refs) {
    const target = posix.normalize(posix.join(path, r));
    if (target.startsWith("..") || !existsSync(join(DIST, target))) fail(`${where}: dosya yok: ${r}`);
  }
  refCount += refs.size;
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="[^"]*"/.test(m[0])) fail(`${where}: alt eksik: ${m[0].slice(0, 80)}`);
    if (!/\bsrc="/.test(m[0])) continue; // betikle doldurulan görsel (ör. büyütme penceresi)
    if (!/\bwidth="\d+"/.test(m[0]) || !/\bheight="\d+"/.test(m[0])) fail(`${where}: img boyutu eksik: ${m[0].slice(0, 80)}`);
  }
  if ((html.match(/<h1\b/g) || []).length !== 1) fail(`${where}: tam bir h1 olmalı`);
  if (!/<html lang="tr">/.test(html)) fail(`${where}: html lang="tr" değil`);
  for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))
    if (!/rel="noopener noreferrer"/.test(m[0])) fail(`${where}: target=_blank rel eksik`);
  // 21 Aralık 2026: sitede ödeme yok. "Sepete Ekle" yalnızca bu sitedeki sepet listesine ekler (components/sepet.mjs);
  // satın alma her ürünün Shopier sayfasında yapılır. Form, ödeme ve kart alanı yasak kalır.
  if (/<form\b|checkout|add to cart|kart numarası|type="password"/i.test(html)) fail(`${where}: ödeme öğesi bulundu`);
  for (const t of ["<title>", 'name="description"', 'property="og:image"', "application/ld+json"])
    if (!html.includes(t)) fail(`${where}: SEO öğesi eksik: ${t}`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { fail(`${where}: JSON-LD geçersiz`); }
  }
  const kb = Buffer.byteLength(html) / 1024; // sıkıştırılmamış; sunucu gzip/brotli ile ~1/5 gönderir
  if (["urunler", "magaza"].includes(where.replace(/^\//, ""))) {
    // Tüm katalog tek sayfada (urunler: ızgara; magaza: 7 modelin bütün ürünleriyle model vitrini):
    // sınır aktarılan (gzip) boyuta göre
    const gz = gzipSync(html).length / 1024;
    if (gz > 60) fail(`${where}: sayfa çok büyük: ${gz.toFixed(1)} KB gzip (${kb.toFixed(1)} KB)`);
  } else if (kb > 130) fail(`${where}: sayfa çok büyük: ${kb.toFixed(1)} KB`);
}

// 1) Ana sayfa: brief'teki metinler aynen, koleksiyon kartları, Ürünler bağlantısı
// Giriş ekranı (/): marka, slogan ve mağazaya geçiş
const giris = load("");
common("", giris);
// logo görsel (<picture>): marka adı görselin alt metninde (28 Aralık 2026)
const altlar = (html) => [...html.matchAll(/<img\b[^>]*\balt="([^"]*)"/g)].map((m) => m[1]).join(" ");
for (const t of ["CASE DE LUEVRA", "Lüks Aksesuarların Yeni Adresi", "MAĞAZAYA GİR"]) if (!(textOf(giris) + " " + altlar(giris)).includes(t)) fail(`Giriş ekranı metni eksik: "${t}"`);
if (!/<h1 id="cephe-title" class="cephe__logo"><picture class="logo-tam[^"]*"[^>]*>[\s\S]*?<img [^>]*alt="CASE DE LUEVRA"/.test(giris)) fail("Giriş ekranında logo <picture> ve alt=\"CASE DE LUEVRA\" değil");
if (!/class="cephe__btn" href="magaza\/"/.test(giris)) fail("Giriş ekranında MAĞAZAYA GİR → magaza/ bağlantısı yok");
const home = load("magaza");
common("magaza", home);
const homeText = textOf(home);
const required = [
  site.brand, ...(logoAltYazi() ? [logoAltYazi()] : []), hero.note, // logonun yazılı alt satırı yalnızca eski sürümde (PARIS)
  // Shopier kataloğunda giriş Koleksiyon Showroom'u (components/showroom-hero.mjs, 21 Aralık 2026); eski katalogda sezon/hero metni
  ...(home.includes(`class="hv sr"`) ? ["Koleksiyon", "Showroom’u", "Tüm kılıfları gör", "Koleksiyonu döndürerek inceleyin"] : season.aktif ? [...season.titleLines, season.sub, season.cta.label] : [site.slogan, ...hero.titleLines, hero.cta.label]),
  about.text,
  // Koleksiyonlar: üç cihaz ailesi kartı (components/collections.mjs), katalogda ilgili modeli açar
  "ILUMA i PRIME", "ILUMA i ONE", "Her Sipariş,", "Özel Bir Sunum",
  order.title, order.text, ...order.steps.flatMap((s) => [s.no, s.text]),
  banner.title, banner.text, banner.cta.label, "Koleksiyonlar",
];
for (const t of required) if (!homeText.includes(t)) fail(`Ana sayfa metni eksik: "${t}"`);
const SHOPIER_KATALOG = products.some((p) => p.source === "shopier");
for (const id of ["iluma-i-prime", "iluma-i", "iluma-i-one"]) if (!home.includes(`href="../urunler/#${id}"`)) fail(`Koleksiyon kartı bağlantısı yok: ${id}`);
// Sertifika gösterilmez (16 Aralık 2026 kararı); eski gri kumaşlı kart görselleri ve mermer kaideli vitrin kullanılmaz
if (/card-iluma|art-kaide|class="showcase/.test(home)) fail("Ana sayfada eski gri kumaş kartı ya da mermer kaide vitrini var");
for (const p of homeCards) if (!p.shopierUrl?.startsWith("https://www.shopier.com/")) fail(`${p.name}: Shopier adresi geçersiz`);
if (!home.includes('href="../urunler/"')) fail("Ana sayfada Ürünler bağlantısı yok");

// 2) Katalog: ürünler, başlıklar, filtreler
// Sahibin 22 ürünü (yeni fotoğrafı gelmeyenler gizli); tedarikçi (IQASE) ürünleri src/data/iqase.json'daki kadar ve hepsinin model kodu var
const collections = allCollections.filter((c) => products.some((p) => p.collection === c.id));
const iqaseList = JSON.parse(readFileSync(join(ROOT, "src", "data", "iqase.json"), "utf8"));
// Sahibin 22 ürünü: gösterilen (yeni fotoğraflı) + fotoğrafı beklenen (gizli) toplamı hep 22; hiçbiri kaybolmaz
if (SHOPIER_KATALOG) {
  // Shopier kataloğu (21 Aralık 2026): src/data/shopier-urunler.json'daki her ürün, hepsinin fiyatı ve kendi Shopier sayfası var
  const shopierList = JSON.parse(readFileSync(join(ROOT, "src", "data", "shopier-urunler.json"), "utf8"));
  if (products.length !== shopierList.length) fail(`Ürün sayısı ${shopierList.length} değil: ${products.length}`);
  for (const p of products) {
    if (!/^https:\/\/www\.shopier\.com\/casedeluevra\/\d+$/.test(p.shopierUrl || "")) fail(`${p.name}: Shopier ürün adresi geçersiz`);
    if (!(p.price > 0)) fail(`${p.name}: fiyat yok`);
    if (!/^https:\/\/cdn\.shopier\.app\/pictures_large\/casedeluevra_[0-9a-f]{32}\.webp$/.test(p.gorsel || "")) fail(`${p.name}: Shopier fotoğraf adresi geçersiz`);
  }
  if (new Set(products.map((p) => p.shopierUrl)).size !== products.length) fail("Aynı Shopier adresi iki üründe var");
} else {
  if (curated.length + gizli.length !== 22) fail(`Sahibin ürünleri 22 değil: ${curated.length} gösterilen + ${gizli.length} gizli`);
  if (products.length !== curated.length + iqaseList.length) fail(`Ürün sayısı ${curated.length + iqaseList.length} değil: ${products.length}`);
}
// Gizli ürünler hiçbir sayfada listelenmez, adresleri yönlendirilir
for (const p of gizli) if (existsSync(join(DIST, "urunler", p.slug))) fail(`${p.slug}: fotoğrafı beklenen ürünün sayfası üretilmiş`);
for (const p of products) if (p.source === "iqase" && (!p.code || p.price != null || p.shopierUrl)) fail(`${p.name}: tedarikçi ürününde kod yok ya da doğrulanmamış fiyat/bağlantı var`);
if (new Set(products.map((p) => p.slug)).size !== products.length) fail("Aynı adres (slug) iki üründe var");
const cat = load("urunler");
if (cat) {
  common("urunler", cat);
  const t = textOf(cat);
  for (const s of ["OUR COLLECTION", "Her detayda zarafet."]) if (!t.includes(s)) fail(`Katalog metni eksik: ${s}`);
  const cards = [...cat.matchAll(/<li class="pcard[" ][^>]*>/g)];
  if (cards.length !== products.length) fail(`Katalogda ${cards.length} kart var, ${products.length} olmalı`);
  // Shopier kataloğunda kart doğrudan ürünün Shopier sayfasını açar (21 Aralık 2026); eski katalogda site içi sayfa.
  for (const p of products) {
    const hedef = p.source === "shopier" ? p.shopierUrl : `${p.slug}/`;
    if (!cat.includes(`href="${hedef}"`)) fail(`Katalog: ${p.name} bağlantısı yok (${hedef})`);
  }
  for (const c of collections) {
    if (!cat.includes(`data-filter="${c.id}"`)) fail(`Katalog: ${c.label} filtresi yok`);
    if (!cat.includes(`data-group="${c.id}"`)) fail(`Katalog: ${c.label} grubu yok`);
  }
}

// 3) Ürün detayları: başlık, sipariş düğmesi, stok, 360° alanı
let noUrl = 0, noPrice = 0, noStock = 0;
for (const p of products) {
  const path = `urunler/${p.slug}`;
  const html = load(path);
  if (!html) continue;
  common(path, html);
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
  if (h1 !== p.name) fail(`/${path}: h1 "${h1}" ≠ "${p.name}"`);
  if (!/data-spin=|spin-soon/.test(html)) fail(`/${path}: 360° alanı yok`);
  const btn = html.match(/<(a|button)\b[^>]*order-btn[^>]*>/)?.[0] || "";
  if (!btn) fail(`/${path}: sipariş düğmesi yok`);
  if (p.stock === "out") {
    if (!/<button\b[^>]*disabled/.test(btn)) fail(`/${path}: tükenen ürünün düğmesi devre dışı değil`);
  } else if (p.shopierUrl) {
    if (!p.shopierUrl.startsWith("https://www.shopier.com/")) fail(`${p.name}: Shopier adresi geçersiz`);
    if (!btn.includes(`href="${p.shopierUrl}"`)) fail(`/${path}: düğme ürünün Shopier sayfasına gitmiyor`);
  } else if (p.source === "iqase") {
    // Shopier'de olmayan tedarikçi ürünü: mağazaya yönlendirilmez (orada yok); bilgi için Instagram + açık not
    if (!btn.includes(`href="${site.instagram.url}"`)) fail(`/${path}: Shopier'de olmayan ürünün düğmesi Instagram'a gitmiyor`);
    if (!/henüz Shopier mağazamıza eklenmedi/.test(html)) fail(`/${path}: "Shopier'e henüz eklenmedi" notu yok`);
    if (/Shopier’de Sipariş Ver/.test(html)) fail(`/${path}: Shopier'de olmayan ürün "Sipariş Ver" gösteriyor`);
  } else if (!btn.includes(`href="${SHOPIER_STORE}"`)) fail(`/${path}: düğme mağazaya gitmiyor`);
  const info = html.slice(html.indexOf('class="pdp__info"'), html.indexOf('class="pdp__back"'));
  if (p.stock !== "in" && /\bStokta\b/.test(textOf(info))) fail(`/${path}: doğrulanmamış "Stokta" yazısı`);
  if (p.price == null && /"price"/.test(html)) fail(`/${path}: bilinmeyen fiyat JSON-LD'de`);
  if (!p.shopierUrl) noUrl++;
  if (p.price == null) noPrice++;
  if (p.stock == null) noStock++;
}
if (noUrl) warnings.push(`${noUrl} ürünün Shopier bağlantısı yok (mağazaya gidiyor). src/data/catalog.mjs → verified`);
if (noPrice) warnings.push(`${noPrice} ürünün fiyatı doğrulanmadı ("Fiyat Shopier’de" gösteriliyor)`);
if (noStock) warnings.push(`${noStock} ürünün stoku doğrulanmadı`);
if (!site.url) warnings.push("SITE_URL verilmedi: canonical, og:url ve sitemap eklenmedi");

for (const w of warnings) console.warn(`UYARI: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`HATA: ${e}`);
  process.exit(1);
}
console.log(`Kontroller geçti: ${2 + products.length} sayfa, ${required.length} ana sayfa metni, ${refCount} dosya yolu.`);
