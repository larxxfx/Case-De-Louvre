import { icon } from "./icons.mjs";
import { esikMetni } from "../data/kargo.mjs";

// Üst duyuru bandı (16 Aralık 2026): ücretsiz kargo eşiği tek ayardan (src/data/kargo.mjs). Başlığın üstünde, akışta;
// başlık bandın yüksekliği kadar aşağı kayar (header.css), sayfa ölçüleri değişmez.
export function duyuruBandi() {
  return `<p class="duyuru">${icon("truck", "duyuru__ikon")}<span>${esikMetni()}</span></p>`;
}
