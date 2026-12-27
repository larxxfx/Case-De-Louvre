// Ortak kumaş arka planı (Fabric Background): sahibin bordo kadife fotoğrafı, sayfaya göre kesit, odak noktası, ölçek ve
// hareket ayarıyla (preset). Fotoğraf her zaman yerinde durur (WebGL yoksa, azaltılmış harekette, yüklenirken);
// src/scripts/kumas-video.js ekrana yaklaşınca üstüne aynı kadrajda Blender döngüsünü (video) koyar. İçerik (başlık, kart, düğme)
// bu katmanın üstündeki ayrı DOM katmanıdır. Odak noktaları ve okunabilirlik örtüsü: src/styles/kumas-zemin.css.
// Kullanım: bölümün ilk çocuğu olarak ${fabricBg("katalog")}; bölüm position:relative + isolation:isolate olmalı.
const W = [1774, 1200, 800];
const set = (e) => W.map((w) => `assets/kumas/kadife-${w}.${e} ${w}w`).join(", ");
// Dikey ekranda kumaş, yüksekliğin iki katı genişlikte bir kesitten gelir (görsel 2:1)
const SIZES = "(max-aspect-ratio: 1/1) 200vh, 100vw";

export function fabricBg(preset, { eager = false, cls = "", fps = 0, sabit = false } = {}) {
  // sabit: true → yalnızca durağan kadife fotoğrafı; kumas-video.js bu katmana hareket çizmez (data-kumas yok)
  return `<div class="kz kz--${preset}${sabit ? " kz--sabit" : ""}${cls ? " " + cls : ""}"${sabit ? "" : ` data-kumas="${preset}"`}${fps ? ` data-kumas-fps="${fps}"` : ""} aria-hidden="true"><picture><source type="image/avif" srcset="${set("avif")}" sizes="${SIZES}"><source type="image/webp" srcset="${set("webp")}" sizes="${SIZES}"><img src="assets/kumas/kadife-1200.jpg" srcset="${set("jpg")}" sizes="${SIZES}" alt="" width="1774" height="887" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture></div>`;
}
