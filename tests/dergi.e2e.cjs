#!/usr/bin/env node
// Lookbook dergisi (ana sayfa, #lookbook): sayfa çevirme, sürükleme, yarıda yakalama, klavye, koleksiyon sekmeleri,
// içindekiler, ürün/Shopier bağlantıları, telefonda tek sayfa düzeni ve azaltılmış harekette çapraz solma.
// Önce: node tools/build.mjs. Shopier CDN görselleri test ağında düz bir kareyle değiştirilir (düzen ölçülür, görsel değil).
// Seçenek: CHROME=/yol/chromium (Playwright'ın kendi tarayıcısı yoksa).
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const { chromium, devices } = require("playwright");
const DIST = path.join(__dirname, "..", "dist");
const T = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const f = path.join(DIST, u);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const veri = JSON.parse(fs.readFileSync(path.join(DIST, "assets", "lookbook-urunler.json"), "utf8"));
const N = veri.length;
let hata = 0;
const ok = (k, m) => { if (k) console.log("  ✓ " + m); else { hata++; console.log("  ✗ " + m); } };
const KARE = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#cbbfae"/></svg>';

async function ac(b, opts) {
  const ctx = await b.newContext(opts);
  await ctx.route(/cdn\.shopier\.app/, (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: KARE }));
  const page = await ctx.newPage();
  const hatalar = []; page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto(base + "magaza/", { waitUntil: "networkidle" });
  await page.locator("#lookbook .dergi__sahne").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !document.querySelector("[data-dergi-ileri]").disabled, null, { timeout: 8000 });
  return { ctx, page, hatalar };
}
const sayac = (p) => p.locator("[data-dergi-sayac]").textContent();
const bekleSayac = (p, t) => p.waitForFunction((t) => document.querySelector("[data-dergi-sayac]").textContent === t && document.querySelector("[data-yaprak]").hidden && !document.querySelector(".dergi__solma"), t, { timeout: 10000 }).then(() => true, () => false);
let base;

(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

  console.log("Masaüstü (1440×900), iki sayfa:");
  {
    const { ctx, page, hatalar } = await ac(b, { viewport: { width: 1440, height: 900 } });
    ok((await sayac(page)) === "Kapak", "açılışta kapak");
    ok(await page.locator("[data-dergi-sag] .dergi__masthead").isVisible(), "kapakta marka başlığı");
    ok(await page.locator("[data-dergi-sag] h2#lookbook-title").textContent() === "Sessiz Bir Zarafet", "kapak başlığı");
    ok(await page.locator("[data-dergi-sol] .dergi__satir").count() >= 2, "içindekilerde koleksiyon satırları");
    await page.click("[data-dergi-ileri]");
    ok(await bekleSayac(page, `1 / ${N}`), "sonraki düğmesi 1. yayına çevirir");
    const ad1 = await page.locator(".dergi__kitap h3.dergi__baslik").first().textContent();
    ok(ad1 === veri[0][0], "1. yayında 1. ürünün adı");
    const link1 = await page.locator(".dergi__kitap .dergi__bag").first().getAttribute("href");
    ok(link1 === veri[0][3] || link1.endsWith(veri[0][3]), "1. yayının bağlantısı veriyle aynı");
    ok(await page.locator(".dergi__kitap .dergi__folyo").first().textContent() === `1 / ${N}`, "sayfa numarası köşede");
    ok(await page.locator("[data-dergi-sol] .dergi__kare").count() === 1 && await page.locator("[data-dergi-sag] .dergi__ys").count() === 1, "1. yayın: fotoğraf solda, yazı sağda");
    await page.focus("[data-dergi]"); await page.keyboard.press("ArrowRight");
    ok(await bekleSayac(page, `2 / ${N}`), "sağ ok tuşu");
    ok(await page.locator("[data-dergi-sag] .dergi__kare").count() === 1 && await page.locator("[data-dergi-sol] .dergi__ys--alt").count() === 1, "2. yayın: fotoğraf sağda, başlık altta");
    await page.keyboard.press("ArrowLeft");
    ok(await bekleSayac(page, `1 / ${N}`), "sol ok tuşu");
    // Sürükleme: sağ sayfadan sola çek, yarıda yaprak açısı parmağı izlesin, bırakınca çevrilsin
    await page.locator(".dergi__sahne").scrollIntoViewIfNeeded();
    const kutu = await page.locator(".dergi__kitap").boundingBox();
    const y = kutu.y + kutu.height * 0.5, x = kutu.x + kutu.width * 0.9;
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(x - i * kutu.width * 0.04, y);
    // Yüklü makinede kareler gecikebilir: açı değişene kadar bekle (en çok 3 sn)
    await page.waitForFunction(() => +getComputedStyle(document.querySelector("[data-yaprak]")).getPropertyValue("--a") < -40, null, { timeout: 3000 }).catch(() => {});
    const ara = await page.evaluate(() => +getComputedStyle(document.querySelector("[data-yaprak]")).getPropertyValue("--a"));
    ok(ara < -40 && ara > -140, `sürüklerken yaprak parmağı izliyor (${ara.toFixed(0)}°)`);
    await page.screenshot({ path: path.join(process.env.CIKTI || "/tmp", "dergi-surukleme.png") }).catch(() => {});
    await page.mouse.up();
    ok(await bekleSayac(page, `2 / ${N}`), "bırakınca yaprak çevrildi");
    // Yarıda yakalama: düğmeyle başlat, hareket sürerken tersine çevir
    await page.click("[data-dergi-ileri]");
    await page.waitForFunction(() => { const y = document.querySelector("[data-yaprak]"); return !y.hidden && +y.style.getPropertyValue("--a") < -5; }, null, { timeout: 3000 }).catch(() => {});
    const kalkti = await page.evaluate(() => !document.querySelector("[data-yaprak]").hidden);
    await page.click("[data-dergi-geri]");
    ok(kalkti && await bekleSayac(page, `2 / ${N}`), "hareket hâlindeki yaprak tersine çevrilebiliyor");
    // Koleksiyon sekmesi ve içindekiler
    const sekmeler = page.locator(".dergi__bolum");
    const son = sekmeler.nth((await sekmeler.count()) - 1);
    const hedef = +(await son.getAttribute("data-dergi-git"));
    await son.click();
    ok(await bekleSayac(page, `${hedef} / ${N}`), `son sekme ${hedef}. yayına götürür`);
    ok(await son.getAttribute("aria-pressed") === "true", "sekme seçili görünüyor");
    for (let i = 0; i < 3; i++) await page.click("[data-dergi-ileri]");
    ok(await bekleSayac(page, `${Math.min(N, hedef + 3)} / ${N}`), "arka arkaya üç basış sıraya alınır");
    await sekmeler.first().click(); await bekleSayac(page, `1 / ${N}`);
    await page.click("[data-dergi-geri]"); await bekleSayac(page, "Kapak");
    await page.locator("[data-dergi-sol] .dergi__satir").nth(1).click();
    const s2 = +(await page.locator(".dergi__bolum").nth(1).getAttribute("data-dergi-git"));
    ok(await bekleSayac(page, `${s2} / ${N}`), "içindekiler satırı o koleksiyona götürür");
    // Son sayfa: ileri kapalı
    await page.evaluate((n) => { const b = document.querySelector(".dergi__bolum"); b.setAttribute("data-dergi-git", n); b.click(); }, N);
    ok(await bekleSayac(page, `${N} / ${N}`) && await page.locator("[data-dergi-ileri]").isDisabled(), "son yayında ileri düğmesi kapalı");
    // Bütün yayınlar veriyle aynı ad ve bağlantı (çizim işlevi doğrudan)
    const yanlis = await page.evaluate(async (veri) => {
      const out = [];
      const b = document.querySelector(".dergi__bolum");
      for (let k = 1; k <= veri.length; k += 17) {
        b.setAttribute("data-dergi-git", k); b.click(); await new Promise((r) => setTimeout(r, 30));
        const h = document.querySelector(".dergi__kitap [data-dergi-sol] h3, .dergi__kitap [data-dergi-sag] h3");
        const a = document.querySelector(".dergi__kitap [data-dergi-sol] .dergi__bag, .dergi__kitap [data-dergi-sag] .dergi__bag");
        if (!h || h.textContent !== veri[k - 1][0] || !a.getAttribute("href").endsWith(veri[k - 1][3])) out.push(k);
      }
      return out;
    }, veri);
    ok(!yanlis.length, "örnek yayınlarda ad ve bağlantı doğru" + (yanlis.length ? ` (yanlış: ${yanlis})` : ""));
    ok(!hatalar.length, "betik hatası yok" + (hatalar.length ? `: ${hatalar[0]}` : ""));
    await ctx.close();
  }

  console.log("iPad dikey: iki sayfa, yazılar sığıyor:");
  {
    const { ctx, page } = await ac(b, devices["iPad (gen 7)"]);
    ok(await page.locator("[data-dergi-sol]").isVisible() && await page.locator("[data-dergi-sag]").isVisible(), "iki sayfa görünür");
    await page.click("[data-dergi-ileri]"); await bekleSayac(page, `1 / ${N}`);
    const tasma = await page.evaluate(() => [...document.querySelectorAll(".dergi__kitap .dergi__ys, .dergi__kitap .dergi__fs")].some((e) => e.scrollHeight > e.clientHeight + 1));
    ok(!tasma, "sayfa içeriği taşmıyor");
    await ctx.close();
  }

  console.log("iPhone: tek sayfa:");
  {
    const { ctx, page, hatalar } = await ac(b, devices["iPhone 13"]);
    ok(!(await page.locator("[data-dergi-sol]").isVisible()), "sol sayfa gizli");
    ok(await page.locator("[data-dergi-sag] .dergi__kapak").isVisible(), "kapak tek sayfada");
    const k = await page.locator(".dergi__kitap").boundingBox();
    ok(k.width > 300 && k.height > k.width * 1.4, `kitap telefon sayfası oranında (${Math.round(k.width)}×${Math.round(k.height)})`);
    await page.click("[data-dergi-ileri]");
    ok(await bekleSayac(page, `1 / ${N}`), "sonraki düğmesi");
    ok(await page.locator("[data-dergi-sag] .dergi__tek .dergi__kare").count() === 1, "ürün sayfası: fotoğraf + yazı tek sayfada");
    const boy = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("[data-dergi-sag] .dergi__baslik")).fontSize));
    ok(boy >= 20, `başlık okunur boyda (${boy}px)`);
    const bag = await page.locator("[data-dergi-sag] .dergi__bag").boundingBox();
    ok(bag.height >= 44, "bağlantı dokunma hedefi ≥ 44 px");
    const tasma = await page.evaluate(() => { const e = document.querySelector("[data-dergi-sag] .dergi__tek"); return e.scrollHeight > e.clientHeight + 1; });
    ok(!tasma, "sayfa içeriği taşmıyor");
    // Parmakla kaydırma (dokunma olayları yerine işaretçi): sola çek
    const kk = await page.locator(".dergi__kitap").boundingBox();
    await page.mouse.move(kk.x + kk.width * 0.85, kk.y + kk.height * 0.4); await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(kk.x + kk.width * (0.85 - i * 0.08), kk.y + kk.height * 0.4);
    await page.mouse.up();
    ok(await bekleSayac(page, `2 / ${N}`), "sürükleyerek çevrildi");
    ok(!hatalar.length, "betik hatası yok");
    await ctx.close();
  }

  console.log("Azaltılmış hareket: çapraz solma, yaprak yok:");
  {
    const { ctx, page } = await ac(b, { viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });
    await page.click("[data-dergi-ileri]");
    const solma = await page.evaluate(() => !!document.querySelector(".dergi__solma") && document.querySelector("[data-yaprak]").hidden);
    ok(solma, "geçişte solma katmanı var, yaprak açılmıyor");
    ok(await bekleSayac(page, `1 / ${N}`), "solma bitince 1. yayın");
    await ctx.close();
  }

  await b.close(); server.close();
  console.log(hata ? `${hata} hata.` : "Dergi testi geçti.");
  process.exit(hata ? 1 : 0);
})();
