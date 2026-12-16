#!/usr/bin/env node
// Kart teslimi prototipi (/deneyim/): aynı <img> kaydırma başında hero çerçevesinde, sonunda kendi kartında;
// azaltılmış harekette dönüşüm yok; taşma ve hata yok; sipariş bağlantısı ürünün Shopier sayfası.
// Önce: DENEYIM=1 node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const SHOTS = process.env.DENEYIM_SHOTS;
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
const near = (a, b, tol) => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol && Math.abs(a.w - b.w) <= tol;
(async () => {
  const { curated } = await import(path.join(__dirname, "..", "src", "data", "catalog.mjs"));
  if (!curated.some((p) => p.slug === "cognac-brown-leather-pouch")) {
    // Prototipin ürünü (sahibin Cognac Pouch'u) fotoğraf beklerken gizli: sayfa üretilmemeli
    const yok = !fs.existsSync(path.join(DIST, "deneyim"));
    console.log(`  ${yok ? "✓" : "✗"} ürünü fotoğraf beklerken deneyim sayfası üretilmiyor`);
    process.exit(yok ? 0 : 1);
  }
  if (!fs.existsSync(path.join(DIST, "deneyim", "index.html"))) { console.error("dist/deneyim yok: DENEYIM=1 node tools/build.mjs"); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/deneyim/`;
  const b = await chromium.launch();
  const catalog = await import(path.join(__dirname, "..", "src", "data", "catalog.mjs"));
  const hero = catalog.products.find((p) => p.slug === "cognac-brown-leather-pouch");
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["iphone-se", devices["iPhone SE"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["ipad-yatay", devices["iPad (gen 7) landscape"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]]) {
    console.log(name);
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
    await p.goto(base, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const rect = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; }, sel);
    const IMG = "[data-teslim-hedef] .pcard__media img", START = "[data-teslim-baslangic] .teslim__sabit", SLOT = "[data-teslim-hedef] .pcard__media";
    ok(await p.evaluate(() => document.querySelector("[data-teslim]").dataset.teslim === "acik"), "hareket açık (data-teslim=acik)");
    { const [a, b2] = await p.evaluate(([i, s]) => [i, s].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; }), [IMG, START]);
      ok(near(a, b2, 3), "başta kartın görseli hero çerçevesinde"); }
    const seen = () => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); const pts = [[.5,.5],[.2,.2],[.8,.8],[.2,.8],[.8,.2]].map(([a,c]) => [r.left + r.width*a, r.top + r.height*c]).filter(([x,y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight); return pts.length >= 2 && pts.every(([x,y]) => { const e = document.elementFromPoint(x, y); return e && e.closest("[data-teslim-hedef] .pcard__media"); }); }, IMG);
    ok(await seen(), "başta görsel çerçevede gerçekten görünüyor (kırpılmıyor, üstü kapalı değil)");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-0.png` });
    // yolculuk boyunca görsel hiçbir metinle kesişmemeli
    const hits = await p.evaluate(async () => {
      const img = document.querySelector("[data-teslim-hedef] .pcard__media img");
      const texts = [...document.querySelectorAll(".teslim__metin *, .teslim__baslik, .teslim__ara, .teslim__kartlar .pcard:not([data-teslim-hedef]) .pcard__body")];
      const found = new Set(); const H = document.documentElement.scrollHeight;
      for (let y = 0; y <= H; y += innerHeight / 8) {
        scrollTo(0, y); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const a = img.getBoundingClientRect();
        for (const t of texts) { const range = document.createRange(); range.selectNodeContents(t); for (const b of range.getClientRects()) {
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) found.add((t.className || t.tagName) + ":" + t.textContent.trim().slice(0, 24)); } }
      }
      scrollTo(0, 0); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [...found];
    });
    ok(!hits.length, `yolculukta görsel metinlerin üstünden geçmiyor ${hits.slice(0, 3).join(" | ")}`);
    // ortaya kaydır
    await p.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.35)); await p.waitForTimeout(200);
    const mid = await p.evaluate(() => +document.querySelector("[data-teslim]").dataset.teslimIlerleme);
    ok(await seen(), "yolculuk ortasında görsel görünüyor");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-orta.png` });
    ok(mid > 0 && mid <= 1, `kaydırınca ilerleme artıyor (${mid})`);
    await p.evaluate(() => document.querySelector("[data-teslim-hedef]").scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
    const prog = await p.evaluate(() => +document.querySelector("[data-teslim]").dataset.teslimIlerleme);
    ok(prog === 1, `kart görününce ilerleme 1 (${prog})`);
    await p.waitForLoadState("networkidle");
    // iki konum aynı karede ölçülür (ayrı ölçümler arasında tembel görseller ve kaydırma sabitlemesi sayfayı kaydırabilir)
    { const [a, b2, tf] = await p.evaluate(([i, s]) => { const f = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; }; return [f(i), f(s), document.querySelector(i).style.transform]; }, [IMG, SLOT]);
      ok(near(a, b2, 2), `sonda görsel kendi kart yuvasında (${name}: img ${JSON.stringify(a)} yuva ${JSON.stringify(b2)} ${tf})`); }
    ok(await seen(), "sonda görsel kartta görünüyor");
    ok(await p.evaluate(() => getComputedStyle(document.querySelector("[data-teslim-hedef] .pcard__body")).opacity === "1"), "kart metni görünür");
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}-son.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "yatay taşma yok");
    const order = await p.evaluate(() => document.querySelector(".teslim__eylem a").href);
    ok(order === hero.shopierUrl, `sipariş bağlantısı ürünün Shopier sayfası (${order})`);
    ok(await p.evaluate(() => [...document.querySelectorAll(".teslim__kartlar a.pcard__link")].every((a) => /\/urunler\/[a-z0-9-]+\/$/.test(a.href))), "kart bağlantıları ürün sayfalarına");
    ok(!errs.length, `sayfa/konsol hatası yok ${errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  }
  console.log("azaltilmis-hareket");
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }); const p = await ctx.newPage();
  await p.goto(base, { waitUntil: "networkidle" });
  ok(await p.evaluate(() => !document.querySelector("[data-teslim]").dataset.teslim), "hareket kapalı");
  ok(await p.evaluate(() => getComputedStyle(document.querySelector("[data-teslim-hedef] .pcard__media img")).transform === "none"), "kart görseline dönüşüm yok");
  ok(await p.evaluate(() => getComputedStyle(document.querySelector(".teslim__sabit")).visibility === "visible"), "hero görseli durağan olarak görünüyor");
  await b.close(); server.close();
  console.log(fails ? `${fails} test başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
