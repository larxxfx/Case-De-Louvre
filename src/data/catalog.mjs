// Ürün kataloğu. Ürün adları ve koleksiyonları marka sahibinin listesinden alındı.
//
// Fiyat, stok, açıklama, malzeme ve Shopier ürün bağlantısı yalnızca Shopier'de
// doğrulandıktan sonra doldurulur. Bilinmeyen alan null kalır ve sitede
// "yakında" ya da "Shopier'de" olarak gösterilir; tahmin yazılmaz.
//
// Alanlar:
//   price       Sayı, TL (ör. 1450). Bilinmiyorsa null.
//   oldPrice    İndirim öncesi fiyat, TL. Yoksa null.
//   stock       "in" (stokta) | "out" (tükendi) | null (doğrulanmadı)
//   shopierUrl  Ürünün kendi Shopier sayfası (https://www.shopier.com/...). Bilinmiyorsa null.
//   description Shopier'deki ürün açıklaması. Bilinmiyorsa null.
//   materials   Doğrulanmış malzeme/kumaş bilgisi. Bilinmiyorsa null.
//
// Fotoğraflar ve 360° kareler alan olarak yazılmaz; derleme sırasında klasörden okunur:
//   src/assets/products/<slug>/photos/   (tools/prepare_products.py üretir)
//   src/assets/products/<slug>/360/frame-001.webp ... (36 veya 72 kare)

export const collections = [
  { id: "iluma-i-prime", label: "ILUMA i PRIME", device: "IQOS ILUMA i PRIME" },
  { id: "iluma-i-one", label: "ILUMA i ONE", device: "IQOS ILUMA i ONE" },
  { id: "iluma-i", label: "ILUMA i", device: "IQOS ILUMA i" },
  // 1. nesil ILUMA adlı tedarikçi ürünleri (IQASE): i modellerine uyumlu diye gösterilmez
  { id: "iluma-prime", label: "ILUMA PRIME", device: "IQOS ILUMA PRIME" },
  { id: "iluma-one", label: "ILUMA ONE", device: "IQOS ILUMA ONE" },
  { id: "iluma", label: "ILUMA", device: "IQOS ILUMA" },
  { id: "aksesuar", label: "Aksesuarlar", device: "IQOS aksesuarı (kutu, çanta)" },
];

const UNVERIFIED = { price: null, oldPrice: null, stock: null, shopierUrl: null, description: null, materials: null };

const list = {
  "iluma-i-prime": ["Midnight Black Case", "Tan Leather Case", "Taupe Leather Case", "Baby Blue Case"],
  "iluma-i-one": [
    "Cognac Brown Leather Pouch",
    "Soft Purple Case",
    "Dusty Rose Tweed Case",
    "Pink Python Print Case",
    "Safari Elegance Case",
    "Silver Quilted Case",
    "Wild Zebra Case",
    "Taupe Leather Case",
    "Tan Leather Case",
    "Merdin Elegance Case",
    "Black Signature Case",
    "Urban Texture Case",
    "Black & White Python Leather Pouch",
    "Wild Elegance Case",
  ],
  "iluma-i": ["Silver Glitter Case", "Orange Tiger Case", "Diamond Glitter Case", "Pink Crystal Case"],
};

// Doğrulanan bilgiler buraya, ürün adresine (slug) göre yazılır. Örnek:
// "cognac-brown-leather-pouch": { price: 1450, stock: "in", shopierUrl: "https://www.shopier.com/...", description: "..." },
//
// Shopier ürün bağlantıları marka sahibinin verdiği listeden (8 Aralık 2026).
// Fiyat ve stok henüz verilmedi; Shopier'de görüldükçe eklenecek.
export const verified = {
  "cognac-brown-leather-pouch": { shopierUrl: "https://www.shopier.com/casedelouvre/53208449" },
  "soft-purple-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208432" },
  "dusty-rose-tweed-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208430" },
  "pink-python-print-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208417" },
  "safari-elegance-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208412" },
  "silver-quilted-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208407" },
  "wild-zebra-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208400" },
  "taupe-leather-case-iluma-i-one": { shopierUrl: "https://www.shopier.com/casedelouvre/53208392" },
  "tan-leather-case-iluma-i-one": { shopierUrl: "https://www.shopier.com/casedelouvre/53208390" },
  "merdin-elegance-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208389" },
  "black-signature-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208365" },
  "urban-texture-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208342" },
  "silver-glitter-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208238" },
  "orange-tiger-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208090" },
  "diamond-glitter-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208061" },
  "midnight-black-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208050" },
  "tan-leather-case-iluma-i-prime": { shopierUrl: "https://www.shopier.com/casedelouvre/53208040" },
  "taupe-leather-case-iluma-i-prime": { shopierUrl: "https://www.shopier.com/casedelouvre/53208023" },
  "baby-blue-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208018" },
  "black-white-python-leather-pouch": { shopierUrl: "https://www.shopier.com/casedelouvre/53208453" },
  "wild-elegance-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208439" },
  "pink-crystal-case": { shopierUrl: "https://www.shopier.com/casedelouvre/53208152" },
};

// Yalnızca testler: CDL_VERIFIED_FILE ile örnek veriler (stok yok, fiyat vb.) denenir.
if (process.env.CDL_VERIFIED_FILE) {
  const { readFileSync } = await import("node:fs");
  Object.assign(verified, JSON.parse(readFileSync(process.env.CDL_VERIFIED_FILE, "utf8")));
}

const TR = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", "’": "" };
const slugify = (s) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü’]/g, (ch) => TR[ch])
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// IQASE tedarikçi kataloğundan eklenen ürünler (tools/iqase_catalog.py üretir). Sahip seçimi değildir:
// ana sayfa vitrininde yer almaz; fiyat ve Shopier bağlantısı yoktur ("Shopier'e henüz eklenmedi").
import iqase from "./iqase.json" with { type: "json" };
// Sahibin onayladığı yeni ürün fotoğrafları (kod, orijinal dosya, SHA-256): bunlar saten stüdyo görseli değildir
import gorselKaynaklari from "./gorsel-kaynaklari.json" with { type: "json" };

function build() {
  const all = [];
  for (const c of collections) for (const name of list[c.id] || []) all.push({ name, collection: c.id, base: slugify(name) });
  // Aynı ad iki koleksiyonda varsa (ör. Tan Leather Case) adrese koleksiyon eklenir.
  const count = all.reduce((m, p) => m.set(p.base, (m.get(p.base) || 0) + 1), new Map());
  const own = all.map(({ name, collection, base }) => {
    const slug = count.get(base) > 1 ? `${base}-${collection}` : base;
    return { slug, name, collection, source: "owner", ...UNVERIFIED, ...(verified[slug] || {}) };
  });
  const supplier = iqase.map((q) => {
    const slug = q.slug || slugify(q.name);
    // Müşteriye görünen ad kodsuzdur ("ILUMA ONE Kılıf C-52" → "ILUMA ONE Kılıf"). Kod, özgün ad ve adres (slug)
    // iç veride kalır: eşleştirme, görsel klasörü ve sayfa adresi değişmez.
    const name = q.name.endsWith(` ${q.code}`) ? q.name.slice(0, -q.code.length - 1) : q.name;
    return { slug, name, fullName: q.name, collection: q.collection, source: "iqase", code: q.code, ...(gorselKaynaklari[slug] ? { yeniFoto: true } : {}), ...(q.device ? { device: q.device } : {}), ...UNVERIFIED, ...(verified[slug] || {}) };
  });
  const seen = new Set();
  for (const p of [...own, ...supplier]) {
    if (seen.has(p.slug)) throw new Error(`Aynı ürün adresi iki kez: ${p.slug}`);
    seen.add(p.slug);
  }
  return [...own, ...supplier];
}

const all = build();

// ── Shopier kataloğu (21 Aralık 2026, marka sahibinin kararı: "Shopier'e göre kur") ───────────────────────────────────
// Sitede yalnızca Shopier mağazasındaki (shopier.com/casedeluevra) ürünler gösterilir: ad, fiyat, ürün bağlantısı ve
// fotoğraf Shopier'deki ürün sayfasından alındı (src/data/shopier-urunler.json; 102 ürün: 96 kılıf, 5 Terea kutusu ve 1 aparat, 21 Aralık 2026).
// Fotoğraflar Shopier'in görsel sunucusundan gösterilir (cdn.shopier.app; _headers img-src). Ürün adındaki model öneki
// ("I PRIME - ", "ILUMA I - ", "I ONE - ") koleksiyonu belirler ve sitede ayrıca gösterildiği için addan çıkarılır.
// Eski tedarikçi kataloğu (IQASE) yalnızca CDL_KATALOG=eski ile derlenir (eski testler); yayında eski ürün adresleri
// katalog sayfasına yönlendirilir (_redirects).
import shopierUrunler from "./shopier-urunler.json" with { type: "json" };
export const SHOPIER_GORSEL = "https://cdn.shopier.app/pictures_large/casedeluevra_";
const ONEK = [
  [/^I PRIME\s*-\s*/i, "iluma-i-prime"],
  [/^ILUMA\s*[Iİ]\s*-\s*/i, "iluma-i"],
  [/^I ONE\s*-\s*/i, "iluma-i-one"],
  // 21 Aralık 2026: Shopier'deki BOX (Terea kutusu) ve PRATİK APARAT ürünleri; adları olduğu gibi kalır
  [/\bBOX$|^TEREA\b/i, "aksesuar", false],
];
function shopierKatalog() {
  const seen = new Set();
  return shopierUrunler.map((u) => {
    const eslesme = ONEK.find(([r]) => r.test(u.ad));
    if (!eslesme) throw new Error(`Shopier ürününün modeli anlaşılamadı: ${u.ad}`);
    const [r, collection, onekVar = true] = eslesme;
    let slug = slugify(u.ad.replace("İ", "I"));
    if (seen.has(slug)) slug = `${slug}-${u.id}`;
    seen.add(slug);
    return {
      slug, name: onekVar ? u.ad.replace(r, "") : u.ad, fullName: u.ad, collection, source: "shopier", shopierId: u.id,
      price: u.fiyat, oldPrice: null, stock: "in", shopierUrl: `https://www.shopier.com/casedeluevra/${u.id}`,
      description: null, materials: null, gorsel: `${SHOPIER_GORSEL}${u.gorsel}.webp`,
    };
  });
}
const ESKI = process.env.CDL_KATALOG === "eski";
// Gri/krem kumaşlı eski fotoğrafı olan ve yeni (onaylı) fotoğrafı gelmemiş ürünler sitede gösterilmez
// (16 Aralık 2026 kararı). CDL_TUM_URUNLER=1 yalnızca örnek görsellerle derleyen testler içindir (tests/catalog.e2e.cjs).
const gosterilir = (p) => process.env.CDL_TUM_URUNLER === "1" || p.source !== "owner" || Boolean(gorselKaynaklari[p.slug]);
export const products = ESKI ? all.filter(gosterilir) : shopierKatalog();
/** Modeli görsele göre düzeltilince adresi değişen ürünler: eski adres → yeni adres (kalıcı yönlendirme) */
export const tasinan = ESKI ? { "iluma-prime-kilif-c-7": "iluma-one-kilif-c-7" } : {};
/** Sitede gösterilmeyen ürünler (adresleri katalog sayfasına yönlendirilir). Shopier kataloğunda: eski tedarikçi ürünleri. */
export const gizli = ESKI ? all.filter((p) => !gosterilir(p)) : [...all, { slug: "iluma-prime-kilif-c-7" }].filter((p) => !products.some((x) => x.slug === p.slug));
/** Sahibin seçtiği ürünler (butik/deneyim prototipleri). Shopier kataloğunda bütün ürünler. */
export const curated = ESKI ? all.filter((p) => p.source === "owner" && gosterilir(p)) : products;
export const collectionOf = (p) => collections.find((c) => c.id === p.collection);
