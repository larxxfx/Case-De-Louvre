// Kumaş videoları için Range (206) karşılığı: src/worker/index.js
import test from "node:test";
import assert from "node:assert/strict";
import worker, { parca } from "../src/worker/index.js";

const veri = new Uint8Array(1000).map((_, i) => i % 256);
const env = { ASSETS: { fetch: async (r) => (new URL(r.url).pathname.endsWith(".mp4") ? new Response(veri, { status: 200, headers: { etag: '"x"' } }) : new Response("yok", { status: 404 })) } };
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
