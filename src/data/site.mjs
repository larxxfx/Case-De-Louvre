// Menü bağlantıları site köküne göredir; derleme her sayfanın derinliğine göre önek ekler.
// Sitenin tüm içeriği tek yerde. Metinler tasarım brief'indeki gibidir.

export const SHOPIER_STORE = "https://www.shopier.com/casedelouvre";

export const site = {
  lang: "tr",
  // Yayın adresi: www.casedelouvre.com (canonical, og:url, sitemap); www'siz adres şu an yanıt vermiyor (12 Aralık 2026). SITE_URL ile değiştirilebilir;
  // SITE_URL="" verilirse mutlak adresler üretilmez (önizleme).
  url: process.env.SITE_URL ?? "https://www.casedelouvre.com/",
  title: "Case De Louvre | Premium IQOS Kılıfları",
  description:
    "Case De Louvre: IQOS cihazları için premium kılıf koleksiyonları; ILUMA i PRIME, ILUMA i ONE ve ILUMA i modelleriyle uyumlu. Tüm siparişler Shopier üzerinden güvenle alınır.",
  brand: "CASE DE LOUVRE",
  established: "EST. 2026",
  slogan: "Elegance is not just a style, it’s a statement.",
  tagline: "PREMIUM KILIF KOLEKSİYONU",
  // Marka sahibi 9 Aralık 2026'da doğruladı (paylaşım bağlantısındaki izleme parametresi atıldı).
  instagram: { handle: "casedelouvre", url: "https://www.instagram.com/casedelouvre/" },
  // İletişim e-postası (marka sahibi verdi, 10 Aralık 2026).
  email: "casedelouvre@gmail.com",
  shopier: { label: "shopier.com", url: SHOPIER_STORE },
  themeColor: "#190307",
};

export const nav = [
  { label: "Ana Sayfa", href: "magaza/" },
  { label: "Ürünler", href: "urunler/", id: "urunler" },
  { label: "Koleksiyonlar", href: "magaza/#koleksiyonlar" },
  { label: "Hakkımızda", href: "magaza/#hakkimizda" },
  { label: "İletişim", href: "magaza/#iletisim" },
];

export const hero = {
  eyebrow: "CASE DE LOUVRE",
  titleLines: ["Zarafetin", "Günlük Formu"],
  cta: { label: "Shopier’de Sipariş Ver", href: SHOPIER_STORE },
  note: "Tüm siparişler Shopier üzerinden güvenle alınmaktadır.",
  image: {
    alt: "Bordo kadife önünde boş krem mermer kaide",
  },
  // Vitrindeki ürün. Kareler src/assets/products/<slug>/ altında:
  //   360/frame-001…036|072.webp  → gerçek 360° (varsa bu kullanılır)
  //   aci/frame-001….webp         → elde çekilmiş gerçek açılar (geçici; ara açı üretilmez)
  // Ürün değişince slug değişir; başka ürünün kareleri asla gösterilmez.
  showcase: {
    slug: "teshir-ekose",
    name: "Ekose desenli IQOS kılıfı",
    angleLabels: ["Ön", "Yan"],
  },
};

// Hakkımızda: marka sahibinin verdiği metin (11 Aralık 2026). Üretim/malzeme iddiası eklenmez.
// (Hero altındaki dört özellik şeridi aynı talimatla kaldırıldı.)
export const about = {
  title: "HAKKIMIZDA",
  text: "CASE DE LOUVRE, günlük aksesuarlarınıza zarafet katan özgün tasarımları ve seçkin koleksiyonları bir araya getirir. İnce işçilik ve zamansız stil anlayışıyla hazırlanan ürünlerimiz, kişisel tarzınıza eşlik eder.",
};

// Her ürünün kendi Shopier sayfası olmalı. Ürün sayfası adresleri henüz
// verilmediği için şimdilik mağaza adresi kullanılıyor (tools/check.mjs uyarır).
export const products = [
  {
    slug: "iluma-i-prime",
    name: "IQOS Prime",
    series: "Premium Seri",
    image: "card-iluma-i-prime",
    alt: "Bordo kadife üzerinde siyah, mat yüzeyli Midnight Black kılıf (IQOS ILUMA i PRIME uyumlu)",
    shopierUrl: SHOPIER_STORE,
  },
  {
    slug: "iluma-i-one",
    name: "İluma i One",
    series: "Günlük Seri",
    image: "card-iluma-i-one",
    alt: "Bordo kadife üzerinde turuncu metalik ve taba deri İluma i One kılıfları",
    shopierUrl: SHOPIER_STORE,
  },
  {
    slug: "iluma-i",
    name: "İluma i",
    series: "Klasik Seri",
    image: "card-iluma-i",
    alt: "Bordo kadife üzerinde koyu kahve ve taşlı İluma i kılıfları",
    shopierUrl: SHOPIER_STORE,
  },
];

export const order = {
  title: "NASIL SİPARİŞ VERİRİM?",
  text: "Siparişlerinizi güvenle Shopier üzerinden oluşturabilirsiniz.",
  steps: [
    { no: "01", icon: "cursor", text: "Web sitemizden beğendiğiniz kılıfı inceleyin." },
    { no: "02", icon: "bag", text: "Shopier sayfamıza yönlenerek siparişinizi oluşturun." },
    { no: "03", icon: "box", text: "Siparişiniz özenle hazırlanarak kargoya verilir." },
  ],
};

export const banner = {
  title: "SHOPIER’DA SATIŞ",
  text: "Tüm ürünlerimizi Shopier mağazamız üzerinden inceleyebilir ve sipariş verebilirsiniz.",
  cta: { label: "SHOPIER MAĞAZAMIZA GİT", href: SHOPIER_STORE },
  alt: "Mermer ve bordo kadife üzerinde leopar desenli ve kahverengi deri kılıflar",
};

// Dijital butik (/butik/). Marka adı hukuki inceleme bitene kadar geçicidir: yalnızca buradan değişir.
export const boutique = {
  brandName: site.brand,
  headline: "Discover Your Signature.",
  intro: "Kaydırarak butiğe girin. Sağa ve sola bakarak vitrinleri gezin, bir ürüne dokunarak yaklaşın.",
  entranceLabel: "Giriş",
};
