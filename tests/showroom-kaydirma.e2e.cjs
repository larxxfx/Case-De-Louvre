#!/usr/bin/env node
// Showroom kaydırma senkronu: sayfanın doğal kaydırması ürünleri yay boyunca taşır (kaydırma ele geçirilmez),
// ara konumda ürünler arada durur, durunca en yakın ürün merkeze oturur; oklar kaydırmayı da taşır; detay açıkken
// sayfa kaymaz; telefon dokunmatik kaydırmasıyla da çalışır. Önce: node tools/build.mjs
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
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };
(async () => {
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/showroom/iluma-one/`; // bir koleksiyon sayfası
  const b = await chromium.launch();
  const st = (p) => p.evaluate(() => { const x = document.querySelector("[data-sx]")._sx; return { cur: x.S.cur, target: x.S.target, c: x.center(), n: x.items.length, y: scrollY, step: Math.round(Math.max(260, innerHeight * 0.6)), name: document.querySelector("[data-sx-name]").textContent, dT: x.S.dT }; });
  // Dokunmatik kaydırma: CDP ham dokunma olayları (parmak aşağıdan yukarı)
  const swipe = async (p, x, y0, dy) => {
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 + (dy * i) / 12 }] }); await p.waitForTimeout(16); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const settle = (p) => p.waitForFunction(() => { const S = document.querySelector("[data-sx]")._sx.S; return Math.abs(S.cur - S.target) < 0.005; }, null, { timeout: 10000 }).catch(() => {});
  for (const [name, opts] of [["masaustu", { viewport: { width: 1440, height: 900 } }], ["iphone-15", devices["iPhone 15"]], ["ipad-dikey", devices["iPad (gen 7)"]]]) {
    console.log(name);
    const p = await b.newPage(opts);
    const errors = []; p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url, { waitUntil: "networkidle" });
    await p.waitForFunction(() => document.querySelector("[data-sx]")?.dataset.ready === "1");
    await p.waitForTimeout(700); // ilk konumun oturması
    let s = await st(p);
    const start = await p.evaluate(() => +document.querySelector("[data-sx]").dataset.start);
    ok(s.c === start && Math.abs(s.y - start * s.step) <= 2, `başlangıç: ortadaki ürün, kaydırma konumu onunla eşleşik (${s.c}, ${s.y})`);
    ok(await p.evaluate(() => document.documentElement.scrollHeight > innerHeight * 2), "kaydırma izi var (sayfa kaydırılabilir)");
    // doğal kaydırma: ara konum → ürünler arada (oturtma kapalıyken ölçülür); tam adım → o ürün merkezde
    await p.evaluate((y) => { document.documentElement.style.scrollSnapType = "none"; document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, y); }, Math.round(s.step * 2.5)); await p.waitForTimeout(150);
    s = await st(p);
    ok(s.target > 2.3 && s.target < 2.7, `ara konumda ürünler arada (hedef ${s.target.toFixed(2)})`);
    await p.evaluate((y) => { scrollTo(0, y); document.documentElement.style.scrollSnapType = ""; document.documentElement.style.scrollBehavior = ""; }, s.step * 3); await settle(p);
    s = await st(p);
    ok(s.c === 3 && Math.abs(s.cur - 3) < 0.01, `kaydırma → 4. ürün merkezde (${s.cur.toFixed(2)})`);
    if (name === "masaustu") {
      const y0 = (await st(p)).y;
      await p.mouse.move(720, 450); await p.mouse.wheel(0, 300); await p.waitForTimeout(400);
      const y1 = (await st(p)).y;
      ok(y1 > y0, `tekerlek sayfayı doğal kaydırıyor, ele geçirilmiyor (${y0} → ${y1})`);
    } else {
      // dokunmatik kaydırma: adımın %80'i kadar parmak hareketi sonraki ürünü merkeze getirmeli
      const y0 = (await st(p)).y;
      await swipe(p, 200, 500, -Math.round((await st(p)).step * 0.8));
      await p.waitForTimeout(900);
      await settle(p);
      const s1 = await st(p);
      ok(s1.y > y0 && s1.c === 4, `dokunmatik kaydırma sonraki ürünü merkeze getiriyor (${y0} → ${s1.y}, ürün ${s1.c})`);
    }
    // oklar kaydırma konumunu da taşır
    await p.evaluate(() => document.querySelector("[data-sx]")._sx.go(1, true)); await settle(p);
    await p.click("[data-sx-next]"); await p.waitForTimeout(1300); await settle(p);
    s = await st(p);
    ok(s.c === 2 && Math.abs(s.y - 2 * s.step) <= 2, `› sonraki ürün ve kaydırma konumu eşleşiyor (${s.c}, ${s.y})`);
    // detay açıkken sayfa kaymaz
    await p.click("[data-sx-open]"); await p.waitForTimeout(400);
    const yd = (await st(p)).y;
    if (name === "masaustu") { await p.mouse.move(300, 300); await p.mouse.wheel(0, 400); }
    else await swipe(p, 200, 400, -300);
    await p.waitForTimeout(300);
    ok((await st(p)).y === yd && (await st(p)).c === 2, `detay açıkken sayfa kaymıyor, ürün değişmiyor (${yd} → ${(await st(p)).y})`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(1000);
    ok(!(await p.evaluate(() => document.documentElement.classList.contains("sx-kilit"))), "detay kapanınca kaydırma serbest");
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "yatay taşma yok");
    ok(errors.length === 0, `sayfa hatası yok ${errors.join(" | ")}`);
    await p.close();
  }
  console.log("azaltilmis-hareket");
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await p.goto(url, { waitUntil: "networkidle" });
  await p.evaluate(() => scrollTo(0, Math.round(Math.max(260, innerHeight * 0.6)) * 2)); await p.waitForTimeout(100);
  const r = await p.evaluate(() => { const x = document.querySelector("[data-sx]")._sx; return { c: x.center(), cur: x.S.cur }; });
  ok(r.c === 2, `azaltılmış harekette kaydırma ürünü değiştiriyor (${r.c})`);
  await b.close(); server.close();
  console.log(fails ? `${fails} kontrol başarısız.` : "Tüm testler geçti.");
  process.exit(fails ? 1 : 0);
})();
