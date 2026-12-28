// Kumaş videoları için parça parça indirme (27 Aralık 2026). Cloudflare'in statik dosya sunucusu "Range" isteğini
// karşılamıyor; iPhone ve iPad'deki Safari ise videoyu yalnızca parça parça (206) alabildiğinde oynatıyor. Bu küçük
// Worker yalnızca /assets/kumas/ altındaki .mp4 ve .webm dosyaları (kumaş döngüsü, 28 Aralık'tan beri giriş karı da) için
// çalışır (wrangler.jsonc run_worker_first); öbür bütün
// dosyalar eskisi gibi doğrudan statik sunucudan gelir. Dosyalar küçük (1 MB altı): tamamı okunur, istenen parça verilir.
const TIP = { mp4: "video/mp4", webm: "video/webm" };

export function parca(range, boy) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((range || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let a, b;
  if (m[1] === "") { const n = +m[2]; if (!n) return "gecersiz"; a = Math.max(0, boy - n); b = boy - 1; }
  else { a = +m[1]; b = m[2] === "" ? boy - 1 : Math.min(+m[2], boy - 1); }
  if (a >= boy || a > b) return "gecersiz";
  return [a, b];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const uz = url.pathname.split(".").pop();
    const ust = new Headers(); const inm = req.headers.get("if-none-match"); if (inm) ust.set("if-none-match", inm);
    const r = await env.ASSETS.fetch(new Request(url.toString(), { method: "GET", headers: ust }));
    if (r.status !== 200 || !TIP[uz]) return r;
    const govde = new Uint8Array(await r.arrayBuffer()), boy = govde.byteLength;
    const h = new Headers({ "content-type": TIP[uz], "accept-ranges": "bytes", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff" });
    const et = r.headers.get("etag"); if (et) h.set("etag", et);
    const p = parca(req.headers.get("range"), boy);
    if (p === "gecersiz") { h.set("content-range", `bytes */${boy}`); return new Response(null, { status: 416, headers: h }); }
    if (!p) { h.set("content-length", String(boy)); return new Response(req.method === "HEAD" ? null : govde, { status: 200, headers: h }); }
    const [a, b] = p;
    h.set("content-range", `bytes ${a}-${b}/${boy}`); h.set("content-length", String(b - a + 1));
    return new Response(req.method === "HEAD" ? null : govde.slice(a, b + 1), { status: 206, headers: h });
  },
};
