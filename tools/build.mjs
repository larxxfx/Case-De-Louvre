#!/usr/bin/env node
// Siteyi derler: src/ -> dist/. Bağımlılık yok (Node 20+).
// Sayfalar: / (ana sayfa), /urunler/ (katalog), /urunler/<slug>/ (ürün detayı)
// Kullanım: node tools/build.mjs   (yayın adresi için: SITE_URL=https://... node tools/build.mjs)
import { createHash } from "node:crypto";
import { season } from "../src/data/season.mjs";
import { readFile, writeFile, mkdir, cp, rm } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { homePage } from "../src/pages/home.mjs";
import { catalogPage } from "../src/pages/catalog.mjs";
import { productPage } from "../src/pages/product.mjs";
import { boutiquePage } from "../src/pages/boutique.mjs";
import { showroomPage, showroomData, showroomPages } from "../src/pages/showroom.mjs";
import { kumasPage } from "../src/pages/kumas.mjs";
import { entrancePage } from "../src/pages/entrance.mjs";
import { boutiqueProtoPage } from "../src/pages/boutique-proto.mjs";
import { notFoundPage } from "../src/pages/notfound.mjs";
import { yasalDizinPage, yasalPage } from "../src/pages/yasal.mjs";
import { YASAL, SATICI_EKSIK } from "../src/data/yasal.mjs";
import { experiencePage, EXPERIENCE_SLUG } from "../src/pages/experience.mjs";
import { products, curated, gizli, tasinan } from "../src/data/catalog.mjs";
import { site, hero } from "../src/data/site.mjs";
import { productMedia } from "../src/lib/media.mjs";
import { monogramFavicon } from "../src/components/monogram.mjs";
import { lookbookVeri } from "../src/components/lookbook.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
// Testler farklı klasör kullanabilir: CDL_DIST, CDL_PRODUCTS_DIR (bkz. tests/catalog.e2e.cjs).
const DIST = process.env.CDL_DIST || join(ROOT, "dist");
const PRODUCTS_DIR = process.env.CDL_PRODUCTS_DIR || join(SRC, "assets", "products");

const read = (p) => readFile(join(SRC, p), "utf8");
const minifyCss = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .replace(/\band\(/g, "and (")
    .trim();
const minifyJs = (s) => s.replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, "\n").trim();
const css = async (names) => minifyCss((await Promise.all(names.map((n) => read(`styles/${n}.css`)))).join("\n"));
// Kış teması açıkken (butik sayfaları hariç) her sayfaya kar betiği eklenir; kapalıyken hiç eklenmez.
const withSeason = (names) => (season.aktif && !names.some((n) => n.startsWith("boutique") || n === "showroom") ? [...names, "season-snow"] : names);
// Sepet (21 Aralık 2026): menüsü olan her sayfada üst şerit ve sepet paneli çalışır (src/scripts/sepet.js).
const sepetli = (names) => (names.includes("menu") && !names.includes("sepet") ? [...names, "sepet"] : names);
const js = async (names) => (await Promise.all(withSeason(sepetli(names.filter((n) => n !== "kargo"))).map((n) => read(`scripts/${n}.js`)))).map(minifyJs).join("\n");

const BASE = ["tokens", "base", "header", "footer", "kumas-gl", "kumas-zemin", "sepet", "premium", "butunluk", "dokunus"];
// Kış teması stilleri tek harici dosyada (assets/kis.css?v=<özet>): sayfalar arasında önbellekten gelir, sayfa boyutunu büyütmez.
const SEASON_CSS = [];
const HOME_CSS = await css([...BASE, "hero", "hero-vitrin", "sr", "akis", "collections", "catalog", "carousel", "home-products", "presentation", "order-steps", "shopier-banner", "lookbook", "dokunus-ana", "butunluk-ana", "parilti", ...SEASON_CSS, "ritim", "kart", "yazi"]);
const CATALOG_CSS = await css([...BASE, "collections", "catalog", "carousel", "parilti", ...SEASON_CSS, "ritim", "kart", "yazi"]);
const BOUTIQUE_CSS = await css([...BASE, "boutique", "yazi"]);
const PRODUCT_CSS = await css([...BASE, "collections", "catalog", "product", ...SEASON_CSS, "ritim", "yazi"]);

// Ürün medyası (fotoğraflar, 360° kareler) klasörlerden okunur.
// Shopier ürünleri: tek fotoğraf, Shopier'in görsel sunucusundan (remote). Boyut bilinmez; kadrajlar CSS ile kare tutulur.
// Atölye vitrini (27 Aralık 2026) geri alındı (28 Aralık 2026, sahibin isteği: "düz tasarımı kaldır"): kartlarda yeniden
// Shopier'deki orijinal fotoğraf. Stüdyo fonlu görseller design/atolye-vitrin/<slug>/photos altında yedekte, yayına girmez.
const shopierMedia = (p) => ({ photos: [{ name: "01", remote: p.gorsel, widths: [1000], size: [1000, 1000] }], spin: null, problems: [] });
const media = Object.fromEntries(products.map((p) => [p.slug, p.source === "shopier" ? shopierMedia(p) : productMedia(PRODUCTS_DIR, p.slug)]));
const problems = Object.values(media).flatMap((m) => m.problems);

await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, "assets"), { recursive: true });
await cp(join(SRC, "assets", "fonts"), join(DIST, "assets", "fonts"), { recursive: true });
await cp(join(SRC, "assets", "img"), join(DIST, "assets", "img"), { recursive: true, filter: (f) => !/[\\/]_eski([\\/]|$)/.test(f) && (season.aktif || !/[\\/](kis-|kup-|art-kaide-kis-)[^\\/]+$/.test(f)) }); // sezon kapalıyken kış görselleri yayına girmez; _eski/ geri alma yedeğidir, yayına girmez
if (existsSync(PRODUCTS_DIR)) await cp(PRODUCTS_DIR, join(DIST, "assets", "products"), { recursive: true });
await cp(join(SRC, "assets", "apple-touch-icon.png"), join(DIST, "assets", "apple-touch-icon.png"));
await writeFile(join(DIST, "assets", "favicon.svg"), monogramFavicon());
// Safari sekme simgesinde SVG kullanmaz: PNG sekme simgesi (tools/metal/simge.py). Logo sembol dosyası (logo-cl.svg) artık yok:
// logo her yerde render görseli (<picture>), dış SVG <use> Safari'de degradeleri çizmiyordu.
await cp(join(SRC, "assets", "favicon-32.png"), join(DIST, "assets", "favicon-32.png"));
await cp(join(SRC, "static"), DIST, { recursive: true });
// Önbellek: /assets/* 7 gün önbellekte kalır. Görsel aynı adla güncellenince tarayıcı eskisini göstermesin diye
// her görsel adresine içeriğinin özeti eklenir (?v=...): içerik değişince adres de değişir.
const surumOnbellek = new Map();
const surum = (rel) => {
  if (!surumOnbellek.has(rel)) {
    const f = join(DIST, "assets", rel);
    surumOnbellek.set(rel, existsSync(f) ? createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 8) : null);
  }
  return surumOnbellek.get(rel);
};
const surumle = (text) =>
  text.replace(/assets\/((?:img|products)\/[^\s"'(),?]+\.(?:avif|webp|jpg|png|svg))(?![?\w])/g, (m, rel) => (surum(rel) ? `${m}?v=${surum(rel)}` : m));

if (season.aktif) {
  const kis = surumle((await css([`season-${season.id}`, "home-products-kis"])).replace(/url\(assets\//g, "url(assets/")).replace(/url\(assets\//g, "url(");
  await writeFile(join(DIST, "assets", "kis.css"), kis);
  process.env.CDL_KIS_CSS = `assets/kis.css?v=${createHash("sha1").update(kis).digest("hex").slice(0, 10)}`;
}

// 3D dijital butik kullanıcı kararıyla şimdilik yayında değil: yalnızca BUTIK=1 ile üretilir (testler ve önizleme için).
// Butik yalnızca sahibin seçkisini sunar; seçkideki ürünler fotoğraf beklerken (curated boş) butik üretilmez.
const BUTIK = process.env.BUTIK === "1" && curated.length > 0;
// Kart teslimi prototipi (/deneyim/): yalnızca DENEYIM=1 ile üretilir; yayına ve site haritasına girmez.
const DENEYIM = process.env.DENEYIM === "1";

const pages = [];
// Yaşayan kumaş tek harici dosyada (assets/kumas-video.js?v=<özet>): kumaşlı her sayfa ondan yararlanır,
// sayfalar arasında önbellekten gelir, sayfa boyutunu büyütmez. Yalnızca data-kumas içeren sayfalara eklenir.
// Videoların sürümü dosyaların özetinden: video değişince tarayıcı eski döngüyü önbellekten göstermez.
const KUMAS_KV = createHash("sha1").update(await readFile(join(SRC, "assets", "kumas", "kumas-dongu-1600.mp4"))).update(await readFile(join(SRC, "assets", "kumas", "kumas-dongu-960.mp4"))).digest("hex").slice(0, 10);
const KUMAS_JS = minifyJs(await read("scripts/kumas-video.js")).replace(/__KV__/g, KUMAS_KV);
const KUMAS_SRC = `assets/kumas-video.js?v=${createHash("sha1").update(KUMAS_JS).digest("hex").slice(0, 10)}`;
// Sepeti parmakla çekip kapatma da ayrı dosyada (assets/sepet-cek.js?v=<özet>); yalnızca sepet paneli olan sayfalara eklenir.
const CEK_JS = minifyJs(await read("scripts/sepet-cek.js"));
const CEK_SRC = `assets/sepet-cek.js?v=${createHash("sha1").update(CEK_JS).digest("hex").slice(0, 10)}`;
// Lookbook dergisinin sayfa çevirme betiği (assets/lookbook-dergi.js?v=<özet>): yalnızca data-dergi olan sayfaya eklenir.
const DERGI_JS = minifyJs(await read("scripts/lookbook-dergi.js"));
const DERGI_SRC = `assets/lookbook-dergi.js?v=${createHash("sha1").update(DERGI_JS).digest("hex").slice(0, 10)}`;
// 360° görüntüleyici ayrı dosyada (assets/viewer360.js?v=<özet>): yalnızca 360° karesi olan ürün sayfasına eklenir.
const V360_JS = minifyJs(await read("scripts/viewer360.js"));
const V360_SRC = `assets/viewer360.js?v=${createHash("sha1").update(V360_JS).digest("hex").slice(0, 10)}`;
// Cam şerit ve cam menü stili ayrı dosyada (assets/cam.css?v=<özet>): her sayfada aynı, önbellekten gelir, sayfa boyutunu büyütmez.
const CAM_CSS = minifyCss(await read("styles/cam.css"));
const CAM_SRC = `assets/cam.css?v=${createHash("sha1").update(CAM_CSS).digest("hex").slice(0, 10)}`;
// Lookbook dergisinin ürün listesi (assets/lookbook-urunler.json?v=<özet>): sayfaya gömülmez, dergi açılınca okunur.
const LB_JSON = JSON.stringify(lookbookVeri(products, media));
const LB_SRC = `assets/lookbook-urunler.json?v=${createHash("sha1").update(LB_JSON).digest("hex").slice(0, 10)}`;
const out = async (path, html) => {
  await mkdir(join(DIST, path), { recursive: true });
  const kok = "../".repeat(path.split("/").filter(Boolean).length);
  if (html.includes("data-kumas=")) html = html.replace("</body>", `<script src="${kok}${KUMAS_SRC}" defer></script>\n</body>`);
  if (/data-sepet[\s>]/.test(html)) html = html.replace("</body>", `<script src="${kok}${CEK_SRC}" defer></script>\n</body>`);
  if (html.includes("data-spin ")) html = html.replace("</body>", `<script src="${kok}${V360_SRC}" defer></script>\n</body>`);
  if (html.includes("data-cam")) html = html.replace("</head>", `<link rel="stylesheet" href="${kok}${CAM_SRC}">\n</head>`);
  html = html.replace("{{LOOKBOOK_VERI}}", kok + LB_SRC);
  if (html.includes("data-dergi ")) html = html.replace("</body>", `<script src="${kok}${DERGI_SRC}" defer></script>\n</body>`);
  html = surumle(html);
  await writeFile(join(DIST, path, "index.html"), html);
  pages.push({ path, kb: Buffer.byteLength(html) / 1024 });
};

// Vitrin ürünü katalogda değildir; kareleri aynı ürün klasör düzeninden okunur.
// Giriş karı videoları (tools/kar/kar.py): adres ?v=<dört dosyanın özeti> ile sürümlenir, dosya değişince önbellek tazelenir.
// Betik doğrudan okunur (js() kış betiğini de eklerdi; giriş ekranının kendi karı var).
const GKV = createHash("sha1");
for (const ad of ["kar-1600.mp4", "kar-1600.webm", "kar-900.mp4", "kar-900.webm", "toz-600.mp4", "toz-600.webm"]) GKV.update(await readFile(join(SRC, "assets", "kumas", `giris-${ad}`)));
const GIRIS_JS = minifyJs(await read("scripts/giris-kar.js")).replace(/__GKV__/g, GKV.digest("hex").slice(0, 10));
// Giriş ekranı 28 Aralık 2026 sahibin isteğiyle ("Eski giriş dönsün") f075f51 hâline döndü: görseldeki yazılar, kendi CSS karı, betik yok.
await out("", entrancePage({ css: await css(["tokens", "base", "entrance"]), js: "" }));
await out("magaza", homePage({ css: HOME_CSS, js: await js(["menu", "sr-sahne", "sepet-cekil", "carousel", "derinlik", "isik", "altin-iz", "kargo"]), products, media, butik: BUTIK }));
await out("urunler", catalogPage({ css: CATALOG_CSS, js: await js(["menu", "catalog", "carousel", "isik", "kargo"]), products, media, butik: BUTIK }));
if (BUTIK) {
  await cp(join(SRC, "assets", "vendor"), join(DIST, "assets", "vendor"), { recursive: true });
  await out("butik/prototip", boutiqueProtoPage({ css: BOUTIQUE_CSS, js: await js(["boutique-proto"]) }));
  await out("butik", boutiquePage({ css: BOUTIQUE_CSS, js: await js(["menu", "boutique"]), products: curated, media }));
}
// Showroom (/showroom/): 16 Aralık 2026 kararıyla sitede yok; yalnızca SHOWROOM=1 ile (test/önizleme) üretilir.
// Yokken /showroom/ adresleri mağazaya gider (_redirects).
const SHOWROOM = process.env.SHOWROOM === "1";
if (SHOWROOM) await cp(join(SRC, "assets", "showroom"), join(DIST, "assets", "showroom"), { recursive: true });
await cp(join(SRC, "assets", "kumas"), join(DIST, "assets", "kumas"), { recursive: true });
await writeFile(join(DIST, "assets", "kumas-video.js"), KUMAS_JS);
await writeFile(join(DIST, "assets", "sepet-cek.js"), CEK_JS);
await writeFile(join(DIST, "assets", "lookbook-dergi.js"), DERGI_JS);
await writeFile(join(DIST, "assets", "lookbook-urunler.json"), LB_JSON);
await writeFile(join(DIST, "assets", "cam.css"), CAM_CSS);
await writeFile(join(DIST, "assets", "viewer360.js"), V360_JS);
// Kumaş sahneleri önizlemesi (/kumas/): önizleme derlemesinde (Workers Builds, main dışı dal) ya da KUMAS=1 ile; canlıya girmez.
const ONIZLEME = process.env.WORKERS_CI === "1" && !!process.env.WORKERS_CI_BRANCH && process.env.WORKERS_CI_BRANCH !== "main";
if (process.env.KUMAS === "1" || ONIZLEME) await out("kumas", kumasPage({ css: await css(["tokens", "base", "kumas-gl", "kumas-zemin", "kumas-sahne"]), js: "" }));
// Showroom: bütün katalog; "Tümü" ve her koleksiyon için ayrı sayfa. Yeni ürün katalogda olduğu anda girer.
const SR = showroomData(products, media);
const SR_PAGES = showroomPages(SR.items);
const SR_CSS = await css([...BASE, "showroom", "yazi"]), SR_JS = await js(["showroom"]);
if (SHOWROOM) for (const pg of SR_PAGES) await out(pg.path.replace(/\/$/, ""), showroomPage({ css: SR_CSS, js: SR_JS, page: pg, pages: SR_PAGES }));
if (SHOWROOM && SR.rapor.yok.length) problems.push(`Showroom: ${SR.rapor.yok.length} ürünün fotoğrafı yok (yer tutucu): ${SR.rapor.yok.join(", ")}`);
// Deneyim prototipi sahibin ürününe (EXPERIENCE_SLUG) göre kurulu; ürün fotoğraf beklerken üretilmez
if (DENEYIM && curated.some((p) => p.slug === EXPERIENCE_SLUG)) await out("deneyim", experiencePage({ css: await css([...BASE, "collections", "catalog", "deneyim", "yazi"]), js: await js(["menu", "deneyim"]), products: curated, media }));
const productJs = await js(["menu", "gallery", "product-motion", "kargo"]);
for (const p of products) await out(`urunler/${p.slug}`, productPage({ css: PRODUCT_CSS, js: productJs, product: p, products, media }));

// Şartlar ve koşullar (/bilgi/): satıcı bilgileri tamamlanana kadar noindex ve site haritası dışında.
const YASAL_CSS = await css([...BASE, "catalog", "yasal", "ritim", "yazi"]), YASAL_JS = await js(["menu", "kargo"]);
await out("bilgi", yasalDizinPage({ css: YASAL_CSS, js: YASAL_JS }));
for (const sayfa of YASAL) await out(`bilgi/${sayfa.slug}`, yasalPage({ css: YASAL_CSS, js: YASAL_JS, sayfa }));
if (SATICI_EKSIK.length) problems.push(`Şartlar ve koşullar: satıcı bilgisi eksik (${SATICI_EKSIK.join(", ")}); sayfalar noindex`);

// Cloudflare Pages: 404.html varsa bilinmeyen adresler 404 döner (yoksa ana sayfa 200 ile sunulur).
{
  let h404 = notFoundPage({ css: CATALOG_CSS, js: await js(["menu"]) });
  if (h404.includes("data-cam")) h404 = h404.replace("</head>", `<link rel="stylesheet" href="/${CAM_SRC}">\n</head>`);
  await writeFile(join(DIST, "404.html"), h404);
}
// Fotoğrafı beklenen (şimdilik gösterilmeyen) ürünlerin eski adresleri 404 yerine katalog sayfasına gider.
// Geçici (302): ürün yeni fotoğrafıyla döndüğünde adres yeniden kendi sayfasını açar.
await writeFile(join(DIST, "_redirects"), [...new Set([
  ...Object.entries(tasinan).flatMap(([eski, yeni]) => [`/urunler/${eski}/ /urunler/${yeni}/ 301`, `/urunler/${eski} /urunler/${yeni}/ 301`]),
  ...gizli.flatMap((p) => [`/urunler/${p.slug}/ /urunler/ 302`, `/urunler/${p.slug} /urunler/ 302`]),
  ...(SHOWROOM ? [] : ["/showroom /magaza/ 302", "/showroom/* /magaza/ 302"]),
])].join("\n") + "\n"); // aynı kaynak iki kez yazılmaz (Cloudflare yinelenen kuralı reddedebilir)

if (site.url) {
  await writeFile(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap.xml", site.url).href}\n`);
  const urls = ["", "magaza/", ...(BUTIK ? ["butik/"] : []), "urunler/", ...(SHOWROOM ? SR_PAGES.map((pg) => pg.path) : []), ...products.map((p) => `urunler/${p.slug}/`), ...(SATICI_EKSIK.length ? [] : ["bilgi/", ...YASAL.map((y) => `bilgi/${y.slug}/`)])].map((u) => `<url><loc>${new URL(u, site.url).href}</loc></url>`);
  await writeFile(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`);
}

const withPhotos = Object.values(media).filter((m) => m.photos.length).length;
const withSpin = Object.values(media).filter((m) => m.spin).length;
console.log(`Showroom: ${SR.items.length} ürün, ${SR_PAGES.length} sayfa · ${SR.rapor.kesim} kesim (${SR.rapor.cokAci} çok açılı), ${SR.rapor.foto} çerçeveli fotoğraf, ${SR.rapor.yok.length} fotoğrafsız`);
console.log(`${pages.length} sayfa üretildi (en büyük ${Math.max(...pages.map((p) => p.kb)).toFixed(1)} KB). Fotoğraflı ürün: ${withPhotos}/${products.length}, 360°: ${withSpin}.`);
for (const p of problems) console.warn(`UYARI: ${p}`);
