#!/usr/bin/env node
// Katalog, ürün detayı, galeri ve 360° görüntüleyici tarayıcı testi.
// Sentetik test görselleri (tests/make_fixtures.py) ve örnek veriler geçici klasörde
// derlenir; gerçek site ve src/assets bu testten etkilenmez.
// Chromium emülasyonudur; gerçek iPhone/iPad Safari testi değildir.
// Kullanım: node tests/catalog.e2e.cjs
const { execFileSync } = require("node:child_process");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const ROOT = path.join(__dirname, "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "cdl-e2e-"));
const DIST = path.join(TMP, "dist");
const VERIFIED = {
  "cognac-brown-leather-pouch": { price: 1450, stock: "in", shopierUrl: "https://www.shopier.com/test-urun-1", materials: "Test malzemesi" },
  "soft-purple-case": { price: 990, stock: "out", shopierUrl: "https://www.shopier.com/test-urun-2" },
  "midnight-black-case": { price: 2100, oldPrice: 2400, stock: "in" },
  "urban-texture-case": { shopierUrl: null },
};
const env = { ...process.env, CDL_TUM_URUNLER: "1", CDL_DIST: DIST, CDL_PRODUCTS_DIR: path.join(TMP, "products"), CDL_VERIFIED_FILE: path.join(TMP, "verified.json") };
fs.writeFileSync(env.CDL_VERIFIED_FILE, JSON.stringify(VERIFIED));
const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, env, stdio: ["ignore", "pipe", "inherit"] }).toString();
run("python3", ["tests/make_fixtures.py", path.join(TMP, "in")]);
run("python3", ["tools/prepare_products.py", "--src", path.join(TMP, "in"), "--out", env.CDL_PRODUCTS_DIR]);
process.stdout.write(run("node", ["tools/build.mjs"]));
run("node", ["tools/check.mjs"]);
console.log("✓ örnek verilerle derleme ve kontroller");

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2" };
const frameRequests = [];
const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (url.endsWith("/")) url += "index.html";
  if (/\/360\/.*frame-\d+\.webp$/.test(url)) frameRequests.push(url);
  const file = path.join(DIST, url);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

// Tedarikçi (IQASE) ürünleri src/data/iqase.json'dan; sahibin seçkisi: i PRIME 4, i ONE 14, i 4
const IQASE = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "iqase.json"), "utf8"));
const OWN = { "iluma-i-prime": 4, "iluma-i-one": 14, "iluma-i": 4 };
const N = (id) => (OWN[id] || 0) + IQASE.filter((q) => q.collection === id).length;
const TOTAL = 22 + IQASE.length;
const GROUPS = new Set([...Object.keys(OWN), ...IQASE.map((q) => q.collection)]).size;

let failures = 0;
const ok = (cond, msg) => { if (cond) console.log(`  ✓ ${msg}`); else { failures++; console.error(`  ✗ ${msg}`); } };

async function catalogTests(page, base) {
  await page.goto(`${base}urunler/`);
  const visible = () => page.locator(".pcard:visible").count();
  ok((await visible()) === TOTAL, `${TOTAL} ürün kartı görünüyor`);
  ok(await page.locator("[data-toolbar]").isVisible(), "araç çubuğu açık");
  await page.click('[data-filter="iluma-i-prime"]');
  ok((await visible()) === N("iluma-i-prime") && page.url().endsWith("#iluma-i-prime"), `ILUMA i PRIME filtresi: ${N("iluma-i-prime")} ürün, adres #iluma-i-prime`);
  await page.click('[data-filter="iluma-i-one"]');
  ok((await visible()) === N("iluma-i-one"), `ILUMA i ONE filtresi: ${N("iluma-i-one")} ürün`);
  await page.click('[data-filter="iluma-i"]');
  ok((await visible()) === N("iluma-i"), `ILUMA i filtresi: ${N("iluma-i")} ürün`);
  await page.click('[data-filter="all"]');
  await page.fill('input[name="q"]', "python");
  ok((await visible()) === 2, "arama 'python': 2 ürün");
  await page.fill('input[name="q"]', "TAUPE");
  ok((await visible()) === 2, "arama büyük harf duyarsız: 'TAUPE' 2 ürün");
  await page.fill('input[name="q"]', "c-32");
  ok((await visible()) === 1, "arama katalog koduyla: 'c-32' 1 ürün");
  await page.fill('input[name="q"]', "iluma one kılıf c-33");
  ok((await visible()) === 1, "Türkçe büyük İ/ı farkı aramayı bozmuyor ('iluma one kılıf c-33')");
  await page.fill('input[name="q"]', "zzzz");
  ok((await visible()) === 0 && (await page.locator("[data-empty]").isVisible()), "sonuçsuz aramada boş mesajı");
  await page.fill('input[name="q"]', "");
  await page.selectOption('select[name="sort"]', "price-asc");
  let names = await page.locator(".pcard:visible .pcard__name").allTextContents();
  ok(names[0] === "Soft Purple Case" && names[1] === "Cognac Brown Leather Pouch" && names[2] === "Midnight Black Case" && names.length === TOTAL, "fiyat artan: 990, 1450, 2100, fiyatsızlar sonda");
  await page.selectOption('select[name="sort"]', "price-desc");
  names = await page.locator(".pcard:visible .pcard__name").allTextContents();
  ok(names[0] === "Midnight Black Case" && names[2] === "Soft Purple Case", "fiyat azalan");
  await page.selectOption('select[name="sort"]', "default");
  ok((await page.locator("[data-group]:visible").count()) === GROUPS, `varsayılan sırada ${GROUPS} model grubu`);
  await page.goto(`${base}urunler/#iluma-i`);
  ok((await visible()) === N("iluma-i"), "adresle (#iluma-i) açılan filtre");
  // Cihaz-önce akışı: üstteki model vitrini ile alttaki ızgara aynı cihaz seçimini paylaşır
  await page.waitForTimeout(100);
  ok((await page.getAttribute('[data-c3d-tab="iluma-i"]', "aria-selected")) === "true", "adresle açılınca vitrin de ILUMA i sekmesinde");
  await page.click('[data-c3d-tab="iluma-i-prime"]');
  ok((await visible()) === N("iluma-i-prime") && page.url().endsWith("#iluma-i-prime") && (await page.getAttribute('[data-filter="iluma-i-prime"]', "aria-pressed")) === "true", "vitrin sekmesi ızgarayı süzüyor ve adrese yazıyor (#iluma-i-prime)");
  await page.click('[data-filter="iluma-i-one"]');
  ok((await page.getAttribute('[data-c3d-tab="iluma-i-one"]', "aria-selected")) === "true", "ızgara çipi vitrin sekmesini değiştiriyor");
  await page.click('[data-filter="all"]');
  ok((await visible()) === TOTAL && (await page.getAttribute('[data-c3d-tab="iluma-i-one"]', "aria-selected")) === "true", "'Tümü' ızgarayı açar, vitrin son sekmede kalır");
  const out = page.locator('.pcard:has-text("Soft Purple Case")');
  ok((await out.locator(".stock--out").count()) === 1, "tükenen ürün katalogda görünüyor ve 'Tükendi' rozetli");
}

// Mobil menü (≤900 px): klavyeyle açılır, odak menüden çıkınca kapanır, Escape kapatıp odağı düğmeye döndürür
async function menuTests(page, base) {
  await page.goto(base + "magaza/", { waitUntil: "networkidle" });
  const btn = page.locator(".site-header__menu-btn");
  if (!(await btn.isVisible())) return; // masaüstünde menü düğmesi yok
  const st = () => page.evaluate(() => ({ open: document.documentElement.classList.contains("menu-open"), exp: document.querySelector(".site-header__menu-btn").getAttribute("aria-expanded"), inNav: document.getElementById("site-nav").contains(document.activeElement), onBtn: document.activeElement.classList.contains("site-header__menu-btn") }));
  await btn.focus();
  await page.keyboard.press("Enter");
  let s = await st();
  ok(s.open && s.exp === "true", "menü klavyeyle açılıyor (aria-expanded=true)");
  const n = await page.locator("#site-nav a").count();
  for (let i = 0; i < n; i++) await page.keyboard.press("Tab");
  s = await st();
  ok(s.open && s.inNav, "açık menüde Tab menü bağlantılarında dolaşıyor");
  await page.keyboard.press("Tab");
  s = await st();
  ok(!s.open && s.exp === "false", "odak menüden çıkınca menü kapanıyor (arkadaki görünmeyen öğelere gidilmiyor)");
  await btn.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  s = await st();
  ok(!s.open && s.onBtn, "Escape menüyü kapatıp odağı menü düğmesine döndürüyor");
}

// Tedarikçi ürünü (Shopier'de değil): fiyat/sipariş uydurulmaz, Instagram'a yönlenir, fotoğraf kırpılmaz
async function supplierTests(page, base) {
  await page.goto(`${base}urunler/iluma-one-yilan-desenli-kilif-c-31/`);
  const btn = page.locator(".order-btn");
  ok((await btn.getAttribute("href")) === "https://www.instagram.com/casedeluevra/" && !(await page.locator("text=Shopier’de Sipariş Ver").count()), "Shopier'de olmayan ürün: düğme Instagram'a, 'Sipariş Ver' yok");
  ok(await page.locator(".pdp__price", { hasText: "Shopier’e yakında" }).isVisible(), "fiyat uydurulmuyor ('Shopier’e yakında')");
  ok(!(await page.locator("main", { hasText: "C-31" }).count()) && !(await page.title()).includes("C-31"), "tedarikçi kodu (C-31) müşteriye gösterilmiyor");
  // Örnek derlemede bu ürünün fotoğrafı yok (yer tutucu); gerçek fotoğraflı derlemede galeri "studio" ve contain olur
  const g = await page.$eval("[data-gallery], .gallery--empty", (el) => ({ cls: el.className, fit: el.querySelector(".gallery__zoom img") ? getComputedStyle(el.querySelector(".gallery__zoom img")).objectFit : null }));
  ok(/gallery--empty/.test(g.cls) || (/gallery--studio/.test(g.cls) && g.fit === "contain"), "ürün fotoğrafı kırpılmadan sığdırılıyor (ya da yer tutucu)");
}

async function productTests(page, base, mobile) {
  // Fotoğraflı + 36 kare 360°
  frameRequests.length = 0;
  await page.goto(`${base}urunler/cognac-brown-leather-pouch/`);
  await page.waitForLoadState("networkidle");
  if (mobile) ok(frameRequests.length <= 1, `360° kareleri sayfa açılışında yüklenmiyor (${frameRequests.length} istek)`);
  const order = page.locator(".order-btn");
  ok((await order.getAttribute("href")) === VERIFIED["cognac-brown-leather-pouch"].shopierUrl, "sipariş düğmesi ürünün Shopier sayfasına gidiyor");
  ok((await page.locator(".pdp").textContent()).includes("1.450"), "fiyat TL biçiminde");
  ok((await page.locator(".gallery__slide").count()) === 3, "galeride 3 fotoğraf");
  await page.locator('.gallery [data-step="1"]').click();
  await page.waitForTimeout(700);
  ok((await page.locator('.gallery__thumbs [aria-current="true"]').getAttribute("data-go")) === "1", "galeri ileri düğmesi");
  if (mobile) {
    const track = page.locator(".gallery__track");
    await track.evaluate((t) => t.scrollTo({ left: t.clientWidth * 2, behavior: "instant" }));
    await page.waitForTimeout(400);
    ok((await page.locator('.gallery__thumbs [aria-current="true"]').getAttribute("data-go")) === "2", "mobilde kaydırarak galeri");
  }
  await page.locator(".gallery__zoom").first().click();
  ok(await page.locator("[data-lightbox]").evaluate((d) => d.open), "fotoğraf büyütme penceresi açılıyor");
  await page.keyboard.press("Escape");
  // Kapanış, fotoğrafın geldiği yere dönen kısa bir animasyonla biter (en çok ~0,5 sn)
  await page.waitForFunction(() => !document.querySelector("[data-lightbox]").open, null, { timeout: 2000 }).catch(() => {});
  ok(!(await page.locator("[data-lightbox]").evaluate((d) => d.open)), "Escape ile kapanıyor");

  const spin = page.locator("[data-spin]");
  ok((await spin.getAttribute("data-frames")) === "36", "360°: 36 kare etkin");
  await spin.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector("[data-spin]").classList.contains("is-loaded"), null, { timeout: 15000 });
  ok(frameRequests.length >= 36, `360° kareleri görünür olunca yüklendi (${frameRequests.length} istek)`);
  ok(frameRequests.filter((u) => !u.endsWith("/sm/frame-001.webp")).every((u) => mobile ? u.includes("/360/sm/") : !u.includes("/sm/")), mobile ? "telefonda küçük kareler (sm/)" : "masaüstünde büyük kareler");
  const stage = page.locator(".spin__stage");
  const box = await stage.boundingBox();
  const f0 = await spin.getAttribute("data-frame");
  if (mobile) {
    // Dokunmatik sürükleme: pointer olaylarıyla
    const cdp = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width * 0.7, y }] });
    for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * (0.7 - i * 0.05), y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + box.width * (0.7 - i * 0.05), box.y + box.height / 2);
    await page.mouse.up();
  }
  await page.waitForTimeout(300);
  const f1 = await spin.getAttribute("data-frame");
  ok(f1 !== f0, `sürükleyince kare değişiyor (${f0} → ${f1})`);
  await page.locator('[data-act="zoom-in"]').click();
  ok((await spin.getAttribute("data-zoom")) === "1.50", "yakınlaştır düğmesi (1.5x)");
  await page.locator('[data-act="zoom-out"]').click();
  ok((await spin.getAttribute("data-zoom")) === "1.00", "uzaklaştır düğmesi");
  await stage.focus();
  const k0 = +(await spin.getAttribute("data-frame"));
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
  ok(+(await spin.getAttribute("data-frame")) !== k0, "klavye ok tuşlarıyla döndürme");
  const blank = await page.locator(".spin__canvas").evaluate((c) => {
    const d = c.getContext("2d").getImageData(c.width / 2 - 40, c.height / 2 - 40, 80, 80).data;
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 0) return false;
    return true;
  });
  ok(!blank, "360° tuvaline kare çiziliyor");

  // 72 kare, fotoğrafsız
  await page.goto(`${base}urunler/wild-zebra-case/`);
  ok((await page.locator("[data-spin]").getAttribute("data-frames")) === "72", "360°: 72 kare destekleniyor");
  ok((await page.locator(".gallery .ph").count()) === 1, "fotoğrafsız üründe 'Fotoğraf yakında'");

  // Tükenen ürün
  await page.goto(`${base}urunler/soft-purple-case/`);
  const btn = page.locator(".order-btn");
  ok((await btn.evaluate((b) => b.tagName)) === "BUTTON" && (await btn.isDisabled()), "tükenen üründe sipariş düğmesi devre dışı");
  ok((await page.locator("[data-spin]").count()) === 0 && (await page.locator(".spin-soon").isVisible()), "360° çekimi yoksa 'yakında' (tek foto döndürülmüyor)");

  // Doğrulanmamış ürün
  await page.goto(`${base}urunler/urban-texture-case/`);
  const t = await page.locator(".pdp").textContent();
  ok(t.includes("Fiyat Shopier") && !/\bStokta\b/.test(await page.locator(".pdp__info").textContent()), "doğrulanmamış üründe fiyat/stok uydurulmuyor");
  ok((await page.locator(".order-btn").getAttribute("href")) === "https://www.shopier.com/casedeluevra", "bağlantısı olmayan ürün mağazaya yönleniyor");
}

const VIEWS = [
  { name: "masaustu", viewport: { width: 1440, height: 900 } },
  { name: "ipad", ...devices["iPad (gen 7)"] },
  { name: "iphone-15", ...devices["iPhone 15"] },
];

server.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    for (const v of VIEWS) {
      const { name, ...opts } = v;
      console.log(name);
      const ctx = await browser.newContext({ ...opts, deviceScaleFactor: opts.deviceScaleFactor || 1 });
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", (e) => errs.push(e.message));
      page.on("response", (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
      await catalogTests(page, base);
      await productTests(page, base, !!opts.hasTouch && opts.viewport.width < 600);
      await menuTests(page, base);
      await supplierTests(page, base);
      ok(errs.length === 0, `sayfa hatası ve 404 yok${errs.length ? ": " + errs.join("; ") : ""}`);
      await ctx.close();
    }
  } catch (e) {
    failures++;
    console.error(e);
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(TMP, { recursive: true, force: true });
  }
  console.log(failures ? `${failures} test başarısız` : "Tüm testler geçti.");
  process.exit(failures ? 1 : 0);
});
