#!/usr/bin/env node
// Ücretsiz kargo hesabı (src/data/kargo.mjs): eşik senaryoları ve kuruş hassasiyeti. Kullanım: node tests/kargo.test.mjs
import { kargoDurumu, kurus, tlYaz, urunKargoDurumu, UCRETSIZ_KARGO_ESIK_KURUS } from "../src/data/kargo.mjs";
let f = 0;
const ok = (c, m) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) f++; };
ok(UCRETSIZ_KARGO_ESIK_KURUS === 200000, "eşik 2.000 TL");
ok(kargoDurumu(kurus(1550)).mesaj === "Ücretsiz kargo için 450 TL daha ekleyin.", "1.550 TL → 450 TL daha");
ok(kargoDurumu(kurus(1999)).mesaj === "Ücretsiz kargo için 1 TL daha ekleyin.", "1.999 TL → 1 TL daha");
ok(kargoDurumu(kurus(2000)).ucretsiz && kargoDurumu(kurus(2000)).mesaj === "Tebrikler! Kargonuz ücretsiz.", "2.000 TL → ücretsiz");
ok(kargoDurumu(kurus(2500)).ucretsiz, "2.500 TL → ücretsiz");
ok(kargoDurumu(kurus(1999.99)).mesaj === "Ücretsiz kargo için 0,01 TL daha ekleyin.", "1.999,99 TL → 0,01 TL daha (kuruş)");
// kayan nokta: 0,1 + 0,2 gibi toplamlar kuruşta tam
const sepet = [kurus(0.1), kurus(0.2), kurus(1999.7)].reduce((a, b) => a + b, 0);
ok(sepet === 200000 && kargoDurumu(sepet).ucretsiz, "0,10 + 0,20 + 1.999,70 = 2.000,00 (kuruşta tam)");
ok(kurus("1.550,50") === 155050 && tlYaz(155050) === "1.550,50 TL", "metin/biçim dönüşümü");
// adet değişimi ve silme: toplam yeniden hesaplanır
const kalem = [{ f: kurus(775), adet: 2 }];
ok(kargoDurumu(kalem.reduce((a, k) => a + k.f * k.adet, 0)).mesaj.includes("450 TL"), "2 × 775 TL → 450 TL daha");
kalem[0].adet = 3; ok(kargoDurumu(kalem.reduce((a, k) => a + k.f * k.adet, 0)).ucretsiz, "adet 3 → ücretsiz");
kalem.length = 0; ok(kargoDurumu(0).kalanKurus === 200000, "sepet boşalınca 2.000 TL daha");
// ürün sayfası notu
ok(urunKargoDurumu(null).metin === "2.000 TL ve üzeri siparişlerde ücretsiz kargo.", "fiyatsız ürün → genel not");
ok(urunKargoDurumu(1450).metin === "Bu ürüne 550 TL daha eklerseniz kargonuz ücretsiz.", "1.450 TL → 550 TL daha");
ok(urunKargoDurumu(2000).ucretsiz && urunKargoDurumu(2400).metin === "Bu ürünle kargonuz ücretsiz.", "2.000 TL ve üzeri → ücretsiz");
console.log(f ? `${f} test başarısız.` : "Tüm testler geçti."); process.exit(f ? 1 : 0);
