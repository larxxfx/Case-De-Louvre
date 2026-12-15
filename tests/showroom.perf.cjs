#!/usr/bin/env node
// Showroom performans ölçümü: geçişler sırasında kare süreleri (CPU 4 kat yavaşlatılmış: orta seviye telefon benzetimi)
// ve aktarılan bayt. Gerçek cihaz ölçümü değildir. Önce: SHOWROOM=1 node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; const f = path.join(DIST, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch();
  for (const [name, opts] of [["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]], ["masaustu", { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); let bytes = 0;
    p.on("response", async (r) => { try { bytes += (await r.body()).length; } catch {} });
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.goto(`http://localhost:${server.address().port}/showroom/`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const res = await p.evaluate(async () => {
      const x = document.querySelector("[data-sx]")._sx; x.setTour(false);
      const d = []; let last = performance.now(), run = true;
      const f = (t) => { d.push(t - last); last = t; if (run) requestAnimationFrame(f); }; requestAnimationFrame(f);
      const w = (ms) => new Promise((r) => setTimeout(r, ms));
      x.go(1); await w(900); x.go(4); await w(900); x.open(); await w(1500); x.turnTo(1); await w(900); x.close(); await w(1500);
      run = false; d.sort((a, b) => a - b);
      return { n: d.length, avg: d.reduce((a, b) => a + b, 0) / d.length, p95: d[Math.floor(d.length * 0.95)], max: d[d.length - 1], slow: d.filter((v) => v > 50).length };
    });
    console.log(`${name}: ${res.n} kare, ortalama ${res.avg.toFixed(1)} ms (~${Math.round(1000 / res.avg)} fps), p95 ${res.p95.toFixed(1)} ms, en uzun ${res.max.toFixed(0)} ms, 50 ms'yi aşan ${res.slow} · aktarılan ${(bytes / 1024).toFixed(0)} KB (detay açıldıktan sonra)`);
    await ctx.close();
  }
  await b.close(); server.close();
})();
