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

const slugify = (s) =>
  s
    .toLocaleLowerCase("en")
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function build() {
  const all = [];
  for (const c of collections) for (const name of list[c.id]) all.push({ name, collection: c.id, base: slugify(name) });
  // Aynı ad iki koleksiyonda varsa (ör. Tan Leather Case) adrese koleksiyon eklenir.
  const count = all.reduce((m, p) => m.set(p.base, (m.get(p.base) || 0) + 1), new Map());
  return all.map(({ name, collection, base }) => {
    const slug = count.get(base) > 1 ? `${base}-${collection}` : base;
    return { slug, name, collection, ...UNVERIFIED, ...(verified[slug] || {}) };
  });
}

export const products = build();
export const collectionOf = (p) => collections.find((c) => c.id === p.collection);
