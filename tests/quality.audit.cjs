#!/usr/bin/env node
// Yayın kalite kapısı (sıfır bilinen kusur standardı): tüm sayfalar × iPhone SE / iPhone 15 / iPad dikey / iPad yatay / masaüstü.
// Her sayfa sonuna kadar kaydırılır (tembel görseller yüklenir), sonra şunlar denetlenir:
//   yatay taşma · kırık görsel · gerilmiş/ezilmiş görsel (object-fit olmadan oranı bozulan) · sayfa hatası / konsol hatası ·
//   4xx/5xx istek · düzen kayması (CLS > 0,1) · telefon/tablette başlığın içine giren köşe dekoru ·
//   başlıktaki marka yazısının düğmelere değmesi · 24 px'ten küçük dokunma hedefi.
// Azaltılmış hareket (prefers-reduced-motion) ile ana sayfalar bir kez daha denetlenir.
// Not: Chromium emülasyonudur; gerçek iPhone/iPad Safari testi yerine geçmez. Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const VIEWS = [["iphone-se", devices["iPhone SE"]], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]];
const slugs = fs.readdirSync(path.join(DIST, "urunler")).filter((d) => fs.existsSync(path.join(DIST, "urunler", d, "index.html")));
const MAIN = ["", "magaza/", "urunler/", "404.html"];
const PAGES = [...MAIN, ...slugs.map((s) => `urunler/${s}/`)];

let fails = 0;
const fail = (m) => { console.log(`  ✗ ${m}`); fails++; };

async function audit(ctx, base, url) {
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(`sayfa hatası: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errs.push(`konsol: ${m.text().slice(0, 160)}`));
  p.on("response", (r) => r.status() >= 400 && !(url === "404.html" && r.url().endsWith("/404.html")) && errs.push(`${r.status()} ${r.url()}`));
  await p.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await p.goto(base + url, { waitUntil: "networkidle" });
  await p.evaluate(async () => {
    const H = document.documentElement.scrollHeight;
    for (let y = 0; y < H; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
  });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.evaluate(() => Promise.all([...document.images].filter((i) => i.loading !== "lazy" || i.getBoundingClientRect().height).map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); })))));
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const shown = (el) => { const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length; };
    const name = (i) => (i.currentSrc || i.src).split("/").pop().split("?")[0];
    const broken = [], distorted = [];
    for (const img of document.images) {
      if (!shown(img)) continue;
      const b = img.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
      if (img.complete && img.naturalWidth === 0) broken.push(name(img));
      if (img.naturalWidth && getComputedStyle(img).objectFit === "fill") {
        // Düzen kutusu (offsetWidth/Height) dönüşümden etkilenmez: perspektifle dönen görsel (hv__dondur) yanlışlıkla
        // "oranı bozuk" sayılmaz; gerçek esneme (CSS genişlik/yükseklik) yine yakalanır.
        const k = (img.offsetWidth || b.width) / (img.offsetHeight || b.height) / (img.naturalWidth / img.naturalHeight);
        if (Math.abs(k - 1) > 0.03) distorted.push(`${name(img)} (oran ×${k.toFixed(2)})`);
      }
    }
    // Telefon/tablette başlık tam genişliktir: köşe dekoru başlığın içinden başlamamalı (kesik üst kenar görünür).
    const header = document.querySelector(".site-header");
    const headerCross = W < 1024 && header
      ? [...document.querySelectorAll(".kup-alan--sayfa .kup__deko--cam-sol, .kup-alan--sayfa .kup__deko--cam-sag")].filter((d) => shown(d) && d.getBoundingClientRect().top < header.getBoundingClientRect().bottom - 1 && d.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom).length
      : 0;
    // Başlıktaki marka yazısı, başlıktaki düğme ve bağlantılara değmemeli (en az 4 px boşluk)
    const bn = document.querySelector(".site-header .brand__name");
    let brandHit = [];
    if (bn) {
      const rg = document.createRange(); rg.selectNodeContents(bn); const t = rg.getBoundingClientRect();
      // Yalnızca ekranda gerçekten görünen çakışma sayılır: marka yazısı kaydırılıp ekrandan çıktıysa ya da cam şerit kapalıysa
      // (kapanırken yarım saniye görünür kalır) üst üste binme göze görünmez.
      const ekranda = t.bottom > 0 && t.top < innerHeight;
      brandHit = !ekranda ? [] : [...document.querySelectorAll(".site-header a, .site-header button")].filter((e) => !e.closest(".brand") && !e.closest(".cam:not(.is-acik)") && shown(e)).filter((e) => {
        const q = e.getBoundingClientRect(); return q.width > 0 && q.left < t.right + 4 && q.right > t.left - 4 && q.top < t.bottom && q.bottom > t.top;
      }).map((e) => (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24));
    }
    // Dokunma hedefi: metin paragrafı içinde olmayan bağlantı ve düğmeler en az 24×24 px (WCAG 2.2, 2.5.8)
    const smallTap = [...document.querySelectorAll("a[href], button, [role=button]")].filter((e) => shown(e) && !e.closest("p, li.footer-legal, .sr-only, [aria-hidden=true]")).filter((e) => {
      const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && (q.height < 24 || q.width < 24);
    }).map((e) => `${(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
    return { overflow: document.documentElement.scrollWidth - W, broken, distorted, headerCross, brandHit, smallTap, cls: window.__cls };
  });
  await p.close();
  const problems = [];
  if (r.overflow > 0) problems.push(`yatay taşma ${r.overflow}px`);
  if (r.broken.length) problems.push(`kırık görsel: ${r.broken.join(", ")}`);
  if (r.distorted.length) problems.push(`oranı bozuk görsel: ${r.distorted.join(", ")}`);
  if (r.headerCross) problems.push(`başlığın içine giren köşe dekoru: ${r.headerCross}`);
  if (r.smallTap.length) problems.push(`24 px'ten küçük dokunma hedefi: ${[...new Set(r.smallTap)].slice(0, 4).join(", ")}`);
  if (r.brandHit.length) problems.push(`marka yazısı başlık düğmesine değiyor: ${r.brandHit.join(", ")}`);
  if (r.cls > 0.1) problems.push(`düzen kayması CLS ${r.cls.toFixed(3)}`);
  problems.push(...new Set(errs));
  return problems;
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch();
  for (const [reduced, pages] of [[false, PAGES], [true, MAIN]]) {
    for (const [view, opts] of VIEWS) {
      const ctx = await b.newContext({ ...opts, reducedMotion: reduced ? "reduce" : "no-preference" });
      let checked = 0;
      for (const url of pages) {
        const problems = await audit(ctx, base, url);
        checked++;
        for (const m of problems) fail(`${view}${reduced ? " (azaltılmış hareket)" : ""} /${url}: ${m}`);
      }
      console.log(`${view}${reduced ? " · azaltılmış hareket" : ""}: ${checked} sayfa denetlendi`);
      await ctx.close();
    }
  }
  await b.close(); server.close();
  console.log(fails ? `${fails} sorun bulundu.` : "Kalite kapısı geçti.");
  process.exit(fails ? 1 : 0);
})();
