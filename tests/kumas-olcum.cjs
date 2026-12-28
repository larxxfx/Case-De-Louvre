#!/usr/bin/env node
// Kumaş zemininin akıcılık ölçümü (27 Aralık 2026): /magaza/ sayfası baştan sona tekerlekle kaydırılırken kare aralıkları
// (requestAnimationFrame) ve uzun görevler (50 ms üstü ana iş parçacığı işi) sayılır. Yazılım GPU'su: sayılar gerçek iPad
// değildir, ama aynı makinede önce/sonra karşılaştırması için yeterlidir. Yalnızca raporlar; ölçütler kumas.e2e.cjs'te.
// Önce: node tools/build.mjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png", ".mp4": "video/mp4", ".webm": "video/webm" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const st = fs.statSync(f), tip = T[path.extname(f)] || "application/octet-stream", rg = q.headers.range && /bytes=(\d+)-(\d*)/.exec(q.headers.range);
  if (rg) { const a = +rg[1], b = rg[2] ? +rg[2] : st.size - 1; r.writeHead(206, { "content-type": tip, "content-range": `bytes ${a}-${b}/${st.size}`, "accept-ranges": "bytes", "content-length": b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
  r.writeHead(200, { "content-type": tip, "accept-ranges": "bytes", "content-length": st.size }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  const sonuc = {};
  for (const [ad, vp] of [["masaustu", { width: 1440, height: 900 }], ["ipad-yatay", { width: 1180, height: 820 }]]) {
    const p = await b.newPage({ viewport: vp });
    await p.addInitScript(() => {
      window.__uzun = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__uzun.push(e.duration))).observe({ type: "longtask", buffered: true });
    });
    await p.goto(base + "magaza/", { waitUntil: "networkidle" });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { window.__uzun.length = 0; window.__kare = []; let son = 0; const f = (t) => { if (son) window.__kare.push(t - son); son = t; window.__raf = requestAnimationFrame(f); }; window.__raf = requestAnimationFrame(f); });
    await p.mouse.move(vp.width / 2, vp.height / 2);
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const adim = 160, n = Math.min(80, Math.ceil(H / adim));
    for (let i = 0; i < n; i++) { await p.mouse.wheel(0, adim); await p.waitForTimeout(50); }
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      cancelAnimationFrame(window.__raf);
      const k = window.__kare.slice().sort((a, b) => a - b), q = (x) => k[Math.min(k.length - 1, Math.floor(k.length * x))] || 0;
      return { kare: k.length, medyan_ms: +q(0.5).toFixed(1), p95_ms: +q(0.95).toFixed(1), takilma_orani: +(k.filter((x) => x > 33.4).length / Math.max(1, k.length)).toFixed(3),
        uzun_gorev: window.__uzun.length, uzun_gorev_ms: Math.round(window.__uzun.reduce((a, b) => a + b, 0)),
        tuval: document.querySelectorAll("canvas.kumas-gl").length, video: document.querySelectorAll("video.kumas-video").length };
    });
    sonuc[ad] = r; console.log(ad, JSON.stringify(r));
    await p.close();
  }
  fs.writeFileSync(path.join(__dirname, "..", "kumas-olcum.json"), JSON.stringify(sonuc, null, 2));
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
