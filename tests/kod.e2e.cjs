#!/usr/bin/env node
// Tedarikçi ürün kodları (C-52, D-16, A3 …) müşteriye hiçbir yerde gösterilmez. Kodlar iç veride (catalog: code, slug)
// kalır; yalnızca arayüzden gizlenir. İki katman:
//  1. Derlenen bütün sayfalar: görünen metin + müşteriye görünen öznitelikler (alt, title, aria-label, placeholder,
//     sayfa başlığı, meta açıklama / paylaşım başlığı, yapılandırılmış verideki ad ve açıklama). Adresler (href, src,
//     slug) taranmaz: sayfa adresleri değişmez.
//  2. Tarayıcıda telefon / iPad / masaüstü: katalog, mağaza, showroom (her ürüne geçilerek) ve örnek ürün sayfalarında
//     ekranda görünen metin.
// Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const KODLAR = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "data", "iqase.json"), "utf8")).map((q) => q.code);
const kodRe = new RegExp(`(^|[^A-Za-z0-9-])(${KODLAR.map((k) => k.replace(/-/g, "[-‑]?")).join("|")})(?![A-Za-z0-9])`);
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };

// 1. Statik tarama
const sayfalar = [];
const gez = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== "assets") gez(p); } else if (f.name.endsWith(".html")) sayfalar.push(p); } };
gez(DIST);
const bulgular = [];
for (const f of sayfalar) {
  const html = fs.readFileSync(f, "utf8");
  const parcalar = [];
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const j of ld) { try { const o = JSON.parse(j); const ad = (x) => { if (!x || typeof x !== "object") return; for (const [k, v] of Object.entries(x)) { if (["name", "description", "alternateName", "headline"].includes(k) && typeof v === "string") parcalar.push(["json-ld " + k, v]); else ad(v); } }; ad(o); } catch {} }
  const govde = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ");
  for (const m of govde.matchAll(/\s(alt|title|aria-label|placeholder)="([^"]*)"/g)) parcalar.push([m[1], m[2]]);
  for (const m of html.matchAll(/<meta (?:name|property)="(description|og:title|og:description|twitter:title|twitter:description)" content="([^"]*)"/g)) parcalar.push([m[1], m[2]]);
  const t = /<title>([^<]*)<\/title>/.exec(html); if (t) parcalar.push(["title", t[1]]);
  parcalar.push(["metin", govde.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ")]);
  // Sayfaya gömülü veri (showroom ürün listesi gibi): yalnızca ad alanları
  for (const m of html.matchAll(/"name":"([^"]*)"/g)) parcalar.push(["veri name", m[1]]);
  for (const [nerede, v] of parcalar) { const k = kodRe.exec(v); if (k) bulgular.push(`${path.relative(DIST, f)} · ${nerede}: …${v.slice(Math.max(0, k.index - 30), k.index + 30).replace(/\s+/g, " ")}…`); }
}
console.log(`statik tarama: ${sayfalar.length} sayfa, ${KODLAR.length} kod`);
ok(!bulgular.length, `hiçbir sayfada kod görünmüyor${bulgular.length ? "\n    " + bulgular.slice(0, 12).join("\n    ") : ""}`);

// 2. Tarayıcı
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const urunler = fs.readdirSync(path.join(DIST, "urunler")).filter((d) => fs.existsSync(path.join(DIST, "urunler", d, "index.html")) && /-[a-d]-?\d+$/.test(d));
  const ornek = urunler.filter((_, i) => i % 15 === 0);
  const b = await chromium.launch();
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]]) {
    const p = await b.newPage(opts);
    const hatalar = [];
    for (const u of ["magaza/", "urunler/", ...ornek.map((s) => `urunler/${s}/`)]) {
      await p.goto(base + u, { waitUntil: "networkidle" });
      const metin = await p.evaluate(() => document.body.innerText + " " + document.title);
      const k = kodRe.exec(metin); if (k) hatalar.push(`${u}: …${metin.slice(Math.max(0, k.index - 25), k.index + 25).replace(/\s+/g, " ")}…`);
    }
    // showroom: her ürüne geçip ad alanını oku
    // showroom: 16 Aralık 2026'dan beri yalnızca SHOWROOM=1 derlemesinde var; yoksa atlanır
    await p.goto(base + "showroom/", { waitUntil: "networkidle" });
    const n = await p.evaluate(() => document.querySelector("[data-sx]")?._sx.items.length || 0);
    for (let i = 0; i < n; i++) {
      await p.evaluate((i) => document.querySelector("[data-sx]")._sx.go(i, true), i); await p.waitForTimeout(60);
      const metin = await p.evaluate(() => document.body.innerText);
      const k = kodRe.exec(metin); if (k) hatalar.push(`showroom #${i}: …${metin.slice(Math.max(0, k.index - 25), k.index + 25).replace(/\s+/g, " ")}…`);
    }
    ok(!hatalar.length, `${name}: ekranda kod yok (${2 + ornek.length} sayfa + showroom ${n} ürün)${hatalar.length ? "\n    " + hatalar.slice(0, 8).join("\n    ") : ""}`);
    await p.close();
  }
  // İç veri korunuyor: kodlu adresler ve katalog kayıtları yerinde
  ok(urunler.length === KODLAR.length && fs.existsSync(path.join(DIST, "urunler", "iluma-one-kilif-c-52", "index.html")), `ürün adresleri (slug) değişmedi (${urunler.length} kodlu adres)`);
  await b.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
