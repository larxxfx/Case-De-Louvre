// Kumaş videoları için Range (206) karşılığı: src/worker/index.js
import test from "node:test";
import assert from "node:assert/strict";
import worker, { parca } from "../src/worker/index.js";

const veri = new Uint8Array(1000).map((_, i) => i % 256);
const VAR = ["/assets/kumas/kumas-dongu-1600.mp4", "/assets/kumas/giris-kar-1600.mp4", "/assets/kumas/giris-kar-900.webm"];
const env = { ASSETS: { fetch: async (r) => (VAR.includes(new URL(r.url).pathname) ? new Response(veri, { status: 200, headers: { etag: '"x"' } }) : new Response("yok", { status: 404 })) } };
const iste = (yol, range) => worker.fetch(new Request("https://site.test" + yol, { headers: range ? { range } : {} }), env);

test("parça hesabı", () => {
  assert.deepEqual(parca("bytes=0-1", 1000), [0, 1]);
  assert.deepEqual(parca("bytes=900-", 1000), [900, 999]);
  assert.deepEqual(parca("bytes=-100", 1000), [900, 999]);
  assert.deepEqual(parca("bytes=0-5000", 1000), [0, 999]);
  assert.equal(parca("bytes=2000-", 1000), "gecersiz");
  assert.equal(parca(null, 1000), null);
});

test("Safari'nin ilk isteği (bytes=0-1) 206 döner", async () => {
  const r = await iste("/assets/kumas/kumas-dongu-1600.mp4", "bytes=0-1");
  assert.equal(r.status, 206);
  assert.equal(r.headers.get("content-range"), "bytes 0-1/1000");
  assert.equal(r.headers.get("content-type"), "video/mp4");
  assert.equal((await r.arrayBuffer()).byteLength, 2);
});

test("Range yoksa dosyanın tamamı ve Accept-Ranges", async () => {
  const r = await iste("/assets/kumas/kumas-dongu-1600.mp4");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("accept-ranges"), "bytes");
  assert.equal((await r.arrayBuffer()).byteLength, 1000);
});

test("aralık dışı 416, bulunmayan dosya olduğu gibi", async () => {
  assert.equal((await iste("/assets/kumas/kumas-dongu-1600.mp4", "bytes=5000-")).status, 416);
  assert.equal((await iste("/assets/kumas/kumas-dongu-yok.webm")).status, 404);
});

test("giriş karı videoları da parça parça gelir, içerik türü uzantıdan", async () => {
  const r = await iste("/assets/kumas/giris-kar-1600.mp4?v=abc", "bytes=0-1");
  assert.equal(r.status, 206);
  assert.equal(r.headers.get("content-type"), "video/mp4");
  const w = await iste("/assets/kumas/giris-kar-900.webm", "bytes=10-19");
  assert.equal(w.status, 206);
  assert.equal(w.headers.get("content-type"), "video/webm");
  assert.equal((await w.arrayBuffer()).byteLength, 10);
});

test("wrangler deseni kumaş klasöründeki bütün mp4 ve webm dosyalarını Worker'a yollar", async () => {
  const { readFile } = await import("node:fs/promises");
  const metin = (await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8")).replace(/^\s*\/\/.*$/gm, "");
  const desen = JSON.parse(metin).assets.run_worker_first;
  const uyar = (yol) => desen.some((d) => new RegExp("^" + d.replace(/[.]/g, "\\.").replace(/\*/g, ".*") + "$").test(yol));
  for (const yol of ["/assets/kumas/kumas-dongu-960.webm", "/assets/kumas/giris-kar-1600.mp4", "/assets/kumas/giris-kar-900.webm"]) assert.ok(uyar(yol), yol);
  assert.ok(!uyar("/assets/kumas/kadife-1200.jpg"), "görseller statik sunucuda kalır");
});
