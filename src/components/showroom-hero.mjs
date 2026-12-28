import { readFileSync } from "node:fs";
import { esc, urunLink } from "./util.mjs";
import { icon } from "./icons.mjs";
import { fabricBg } from "./fabric.mjs";
import { site } from "../data/site.mjs";
import { season } from "../data/season.mjs";

// Koleksiyon Showroom'u (21 Aralık 2026, sahibin örnek görseline göre): sitenin ilk bölümü.
// Solda başlık ve düğme, ortada mermer kaide ve üstünde, mermerin üzerinde duran ve yavaşça dönen o modelin gerçek ürünleri, sağda (telefonda
// kaidenin altında) model seçici. Seçilen model kaidedeki ürünleri değiştirir; ürüne dokununca Shopier'deki sayfası açılır.
// Ürün görselleri ürünlerin Shopier fotoğraflarıdır; yalnızca keten zemin kesilmiştir (tools/prepare_havada.py).
// Dönen şey halkadır: her ürün tek bir fotoğraftır ve hep izleyiciye bakar, ürünün kendisi 360° çevrilmez (arka yüz uydurulmaz).
// Ürün adları görselde yazmaz (sahibin isteği); ekran okuyucu ve bağlantı başlığı için ad korunur.
// Zemin: bütün sayfalarda aynı ritimle kıvrılan canlı kadife (fabric.mjs, anagiris).
const HAVADA = JSON.parse(readFileSync(new URL("../data/havada.json", import.meta.url), "utf8"));

const MODELLER = [
  { id: "iluma-i-one", label: "ILUMA i ONE", urunler: ["i-one-bej-ekose-desenli-kilif", "i-one-taba-kroko-deri-kilif", "i-one-kirmizi-siyah-gecisli-parlak-kilif", "i-one-lacivert-balik-pulu-desenli-kilif", "i-one-gumus-tasli-kilif"] },
  { id: "iluma-i-prime", label: "ILUMA i PRIME", urunler: ["i-prime-bordo-kapitone-deri-kilif", "i-prime-saks-mavisi-kapitone-deri-kilif", "i-prime-turuncu-kaplan-desenli-kilif", "i-prime-siyah-isiltili-kilif", "i-prime-krem-kapitone-deri-kilif"] },
  { id: "iluma-i", label: "ILUMA i", urunler: ["iluma-i-koyu-kahve-gravur-ayicik-kilif-ve-kutu-seti", "iluma-i-kirmizi-leopar-desenli-kilif", "iluma-i-pop-art-portre-desenli-kilif", "iluma-i-krem-gravur-ayicik-desenli-kilif", "iluma-i-kirmizi-noktali-desen-kilif"] },
  // 21 Aralık 2026: Shopier'e eklenen Terea kutuları (BOX)
  { id: "aksesuar", label: "AKSESUAR", urunler: ["siyah-karbon-box", "gumus-desenli-box", "yesil-noktali-box", "pembe-leopar-box", "sari-leopar-box"] },
];
const ILK = "iluma-i-prime";

// Kış dekorları (21 Aralık 2026, Emir: "bu sayfaya kış teması, kış ağaç, kar detayları", "showroom asla bozma"):
// köşelerde karlı çam dalları, kaidenin iki yanında fener ve hediye kümeleri (tools/prepare_showroom_kis.py).
// Yalnızca süs: ekran okuyuculardan gizli, tıklamayı geçirir, Showroom'un düzenine ve çalışmasına dokunmaz.
const kisImg = (ad, w, h, lazy) => `<img class="sr__kis sr__kis--${ad}" src="assets/img/kis-sr-${ad}.webp" width="${w}" height="${h}" alt=""${lazy ? ' loading="lazy"' : ""} decoding="async" draggable="false">`;
const kisKose = () => (season.aktif ? `<div class="sr__kis-kose" aria-hidden="true">${kisImg("sol-ust", 430, 400)}${kisImg("sag-ust", 442, 250)}</div>` : "");
const kisKaide = () => (season.aktif ? `<div class="sr__kis-kaide" aria-hidden="true">${kisImg("sol-alt", 520, 521)}<span class="sr__kis-isik"></span>${kisImg("sag-alt", 492, 381)}</div>` : "");

const gorsel = (slug, sizes, lazy) => {
  const [w, h] = HAVADA[slug];
  const b = `assets/img/havada-${slug}`;
  return `<picture><source type="image/webp" srcset="${b}-420.webp 420w, ${b}-640.webp 640w" sizes="${sizes}"><img src="${b}-420.png" width="${w}" height="${h}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ""} draggable="false"></picture>`;
};

// Model adı iki kırılmaz parça: "ILUMA" ve "i PRIME". Kart genişse tek satır; dar kalırsa yalnızca bu bilinçli yerden
// ikiye ayrılır ("ILUMA i / ONE" gibi yarım bir kırılma olmaz). Tek kelimelik ad (AKSESUAR) olduğu gibi.
const modelAdi = (label) => {
  const [ilk, ...kalan] = label.split(" ");
  return kalan.length ? `<span>${esc(ilk)}</span> <span>${esc(kalan.join(" "))}</span>` : esc(label);
};

/** Showroom'da gösterilebilecek modeller: ürünleri katalogda olan ve kesim görseli bulunanlar. */
export function showroomModelleri(products) {
  return MODELLER.map((m) => ({ ...m, urunler: m.urunler.map((s) => products.find((p) => p.slug === s)).filter((p) => p && HAVADA[p.slug]) })).filter((m) => m.urunler.length >= 3);
}

export function showroomHero({ products }) {
  const modeller = showroomModelleri(products);
  if (!modeller.length) return "";
  const aktif = modeller.find((m) => m.id === ILK) || modeller[0];
  // Aksesuar ürünleri (Terea kutuları) varsa kaidede kendi halkasıyla döner; yoksa seçici "çok yakında" kutusunu gösterir.
  const aksesuarVar = modeller.some((m) => m.id === "aksesuar");
  const halka = (m) => `<ul class="sr__halka" data-sr-halka="${m.id}" aria-label="${esc(m.label)} ürünleri"${m === aktif ? "" : " hidden"}>
          ${m.urunler.map((p, i) => `<li class="sr__urun" data-sr-urun style="--i:${i};--n:${m.urunler.length}"><a class="sr__urun-link" ${urunLink(p, "urunler/")} aria-label="${esc(p.name)} (Shopier’de açılır)" title="${esc(p.name)}">${gorsel(p.slug, "(max-width: 700px) 46vw, (max-width: 1100px) 30vw, 300px", m !== aktif)}<span class="sr__golge" aria-hidden="true"></span></a></li>`).join("\n          ")}
        </ul>`;
  const secici = modeller
    .map((m) => `<button type="button" class="sr__model" data-sr-model="${m.id}" data-sr-label="${esc(m.label)}" aria-pressed="${m === aktif}">
          <span class="sr__model-foto" aria-hidden="true">${gorsel(m.urunler[0].slug, "64px", true)}</span>
          <span class="sr__model-ad" lang="en">${modelAdi(m.label)}</span><span class="isik" aria-hidden="true"></span>
        </button>`)
    .join("\n        ");
  return `<section class="hv sr" aria-labelledby="hero-title" data-sr>
  ${fabricBg("anagiris", { eager: true })}
  ${kisKose()}
  <div class="sr__icerik">
    <div class="sr__metin hv__metin hero__content">
      <h1 class="hero__title sr__baslik" id="hero-title"><span>Koleksiyon</span> <span>Showroom’u</span></h1>
      <p class="sr__alt">Modelinizi seçin, kaideyi çevirerek <span data-sr-adi>${esc(aktif.label)}</span> koleksiyonunu yakından inceleyin. Beğendiğiniz ürüne dokunun, Shopier’de açılsın.</p>
      <a class="btn btn--altin hero__cta sr__cta" href="urunler/#${aktif.id}" data-sr-cta><span>Tüm kılıfları gör</span></a>
      <p class="hero__note">Tüm siparişler Shopier üzerinden güvenle alınmaktadır.</p>
    </div>
    <div class="sr__sahne" data-sr-sahne>
      <div class="sr__dunya">
        ${modeller.map(halka).join("\n        ")}
${aksesuarVar ? "" : `        <div class="sr__bos" data-sr-halka="aksesuar" hidden>
          <span class="sr__bos-fleur" aria-hidden="true">${icon("fleur")}</span>
          <p>Terea kutuları çok yakında bu kaidede.</p>
          <a class="btn btn--outline" href="${esc(site.shopier.url)}" target="_blank" rel="noopener noreferrer">Shopier mağazamız ${icon("arrowUpRight")}<span class="sr-only"> (yeni sekmede açılır)</span></a>
        </div>`}
        <picture class="sr__kaide"><source type="image/webp" srcset="assets/img/sr-kaide-800.webp 800w, assets/img/sr-kaide-1400.webp 1400w" sizes="(max-width: 700px) 92vw, 620px"><img src="assets/img/sr-kaide-800.png" width="1400" height="564" alt="" fetchpriority="high"></picture>
        ${kisKaide()}
      </div>
      <p class="sr__ipucu">${icon("rotateRight")}<span>Koleksiyonu döndürerek inceleyin</span></p>
    </div>
    <div class="sr__modeller" role="group" aria-label="Model seçin">
        ${secici}
${aksesuarVar ? "" : `        <button type="button" class="sr__model sr__model--aks" data-sr-model="aksesuar" data-sr-label="AKSESUAR" aria-pressed="false">
          <span class="sr__model-foto sr__model-foto--ikon" aria-hidden="true">${icon("fleur")}</span>
          <span class="sr__model-ad">AKSESUAR</span>
        </button>`}
    </div>
  </div>
</section>`;
}
