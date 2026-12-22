// Menü bağlantıları site köküne göredir; derleme her sayfanın derinliğine göre önek ekler.
// Sitenin tüm içeriği tek yerde. Metinler tasarım brief'indeki gibidir.

// 21 Aralık 2026: Shopier mağazası casedeluevra adresine taşındı (eski casedelouvre adresi "Dükkan sayfası aktif değil").
export const SHOPIER_STORE = "https://www.shopier.com/casedeluevra";

export const site = {
  lang: "tr",
  // Yayın adresi: www.casedelouvre.com (canonical, og:url, sitemap); www'siz adres şu an yanıt vermiyor (12 Aralık 2026). SITE_URL ile değiştirilebilir;
  // SITE_URL="" verilirse mutlak adresler üretilmez (önizleme).
  url: process.env.SITE_URL ?? "https://www.casedelouvre.com/",
  title: "CASE DE LUEVRA | Premium IQOS Kılıfları",
  description:
    "CASE DE LUEVRA: IQOS ILUMA cihazları için premium kılıf ve aksesuar koleksiyonları. Modelinize uygun kılıfı seçin, siparişinizi Shopier üzerinden verin.",
  brand: "CASE DE LUEVRA",
  established: "PARIS",
  slogan: "Elegance is not just a style, it’s a statement.",
  tagline: "IQOS ILUMA için kılıf ve aksesuar",
  // Marka sahibi 9 Aralık 2026'da doğruladı (paylaşım bağlantısındaki izleme parametresi atıldı).
  instagram: { handle: "casedeluevra", url: "https://www.instagram.com/casedeluevra/" },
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
  eyebrow: "CASE DE LUEVRA",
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
  title: "Hakkımızda",
  text: "CASE DE LUEVRA, günlük aksesuarlarınıza zarafet katan özgün tasarımları ve seçkin koleksiyonları bir araya getirir. İnce işçilik ve zamansız stil anlayışıyla hazırlanan ürünlerimiz, kişisel tarzınıza eşlik eder.",
};

// Her ürünün kendi Shopier sayfası olmalı. Ürün sayfası adresleri henüz
// verilmediği için şimdilik mağaza adresi kullanılıyor (tools/check.mjs uyarır).
export const products = [
  {
    slug: "iluma-i-prime",
    name: "İluma i Prime",
    series: "Premium Seri",
    shopierUrl: SHOPIER_STORE,
  },
  {
    slug: "iluma-i-one",
    name: "İluma i One",
    series: "Günlük Seri",
    shopierUrl: SHOPIER_STORE,
  },
  {
    slug: "iluma-i",
    name: "İluma i",
    series: "Klasik Seri",
    shopierUrl: SHOPIER_STORE,
  },
];

export const order = {
  title: "Nasıl sipariş verilir?",
  text: "Üç adımda: sitede seçin, Shopier’de ödeyin, kutusunda teslim alın.",
  steps: [
    { no: "01", icon: "cursor", title: "Seçin", text: "Modelinize uygun kılıfı bulun; ürüne dokununca Shopier sayfası açılır." },
    { no: "02", icon: "bag", title: "Shopier’de ödeyin", text: "Siparişinizi Shopier’in güvenli ödeme sayfasında tamamlayın." },
    { no: "03", icon: "box", title: "Kutusunda teslim alın", text: "Siparişiniz markamıza özel kutusunda hazırlanıp kargoya verilir." },
  ],
};

export const banner = {
  title: "Siparişler Shopier’de",
  text: "Ödeme ve kargo Shopier üzerinden yapılır. Koleksiyonun tamamı mağazamızda.",
  cta: { label: "Shopier mağazasını aç", href: SHOPIER_STORE },
  alt: "Bordo kadife fon önünde, taş kaide üzerinde dik duran bordo kapitone deri kılıf; yanda kuru çiçek ve altın kapaklı cam kutu",
};

// Dijital butik (/butik/). Marka adı hukuki inceleme bitene kadar geçicidir: yalnızca buradan değişir.
export const boutique = {
  brandName: site.brand,
  headline: "Discover Your Signature.",
  intro: "Kaydırarak butiğe girin. Sağa ve sola bakarak vitrinleri gezin, bir ürüne dokunarak yaklaşın.",
  entranceLabel: "Giriş",
};
