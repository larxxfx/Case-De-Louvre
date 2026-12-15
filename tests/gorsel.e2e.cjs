#!/usr/bin/env node
// Ürün görseli denetimi (yeni görseller geldiğinde de çalışır): katalog, ana sayfa vitrini ve her ürün sayfasında,
// telefon / iPad / masaüstünde her ürün görseli için:
//   - yüklendi mi (kırık görsel yok)
//   - doğru ürüne mi bağlı (görsel yolu ürünün kendi klasörü: assets/products/<slug>/)
//   - kırpılıyor mu (object-fit: cover ile görselin %15'ten fazlası kesiliyorsa HATA, %3–15 zemin kenarı UYARI)
//   - bulanık mı (ekrandaki boyut × piksel yoğunluğu, gelen görselin 1,6 katından büyükse = büyütülmüş → UYARI)
// Önce: node tools/build.mjs. Seçenek: GORSEL_HEPSI=1 ile tüm ürün sayfaları (varsayılan: her koleksiyondan örnekler).
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const slugs = fs.readdirSync(path.join(DIST, "urunler")).filter((d) => fs.existsSync(path.join(DIST, "urunler", d, "index.html")));
const ornek = process.env.GORSEL_HEPSI ? slugs : slugs.filter((s, i) => i % 9 === 0);
const PAGES = ["magaza/", "urunler/", ...ornek.map((s) => `urunler/${s}/`)];
const VIEWS = [["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]];
let hata = 0, uyari = 0;
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();
  for (const [vn, opts] of VIEWS) {
    const ctx = await b.newContext(opts);
    const page = await ctx.newPage();
    let n = 0;
    for (const u of PAGES) {
      await page.goto(base + u, { waitUntil: "networkidle" });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
      await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.complete && i.naturalWidth ? null : i.decode().catch(() => null); })));
      await page.waitForLoadState("networkidle");
      const sonuc = await page.evaluate((u) => {
        const out = [];
        const sayfaSlug = /^urunler\/([^/]+)\/$/.exec(u)?.[1];
        for (const img of document.querySelectorAll("img")) {
          const src = img.currentSrc || img.src;
          const m = /\/assets\/products\/([^/]+)\/photos\//.exec(src);
          if (!m) continue;
          const kutu = img.getBoundingClientRect();
          if (!kutu.width || getComputedStyle(img).visibility === "hidden") continue;
          const r = { src: src.replace(location.origin, ""), slug: m[1] };
          if (!img.complete || !img.naturalWidth) { out.push({ ...r, hata: "yüklenmedi" }); continue; }
          // Doğru ürün: bağlantılı kartta görsel, bağlandığı ürünün klasöründen gelmeli; ürün sayfasının galerisinde o ürünün
          const link = img.closest("a[href*='urunler/']");
          const hedef = link && /urunler\/([^/?#]+)\/?/.exec(link.getAttribute("href"))?.[1];
          if (hedef && hedef !== m[1]) out.push({ ...r, hata: `başka ürünün görseli (bağlantı: ${hedef})` });
          if (img.closest(".gallery") && sayfaSlug && m[1] !== sayfaSlug) out.push({ ...r, hata: `galeride başka ürünün görseli (${sayfaSlug})` });
          const fit = getComputedStyle(img).objectFit;
          const io = img.naturalWidth / img.naturalHeight, ko = kutu.width / kutu.height;
          // cover'da görselin kırpılan oranı: %3'e kadar fark yok, %15'e kadar zemin kenarı (uyarı), fazlası ürüne değebilir (hata)
          const kirp = fit === "cover" ? 1 - Math.min(io / ko, ko / io) : 0;
          if (kirp > 0.15 && !img.closest(".gallery__thumbs")) out.push({ ...r, hata: `kırpılıyor (%${Math.round(kirp * 100)}: görsel ${io.toFixed(2)}, kutu ${ko.toFixed(2)})` });
          else if (kirp > 0.03 && !img.closest(".gallery__thumbs")) out.push({ ...r, uyari: `kenarı kırpılıyor (%${Math.round(kirp * 100)})` });
          const ekran = Math.max(kutu.width, kutu.height) * devicePixelRatio, gelen = Math.max(img.naturalWidth, img.naturalHeight);
          if (ekran > gelen * 1.6) out.push({ ...r, uyari: `büyütülmüş (${gelen} px görsel ${Math.round(ekran)} px'te)` });
        }
        return out;
      }, u);
      for (const s of sonuc) {
        n++;
        if (s.hata) { hata++; console.log(`  ✗ ${vn} ${u} ${s.src}: ${s.hata}`); }
        else if (s.uyari) { uyari++; if (uyari <= 40) console.log(`  ! ${vn} ${u} ${s.src}: ${s.uyari}`); }
      }
    }
    console.log(`${vn}: ${PAGES.length} sayfa denetlendi`);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(hata ? `${hata} görsel hatası, ${uyari} uyarı.` : `Görsel denetimi geçti (${uyari} uyarı: bulanıklık riski, yayını engellemez).`);
  process.exit(hata ? 1 : 0);
})();
