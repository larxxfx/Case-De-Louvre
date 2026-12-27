# VİTRUDİO tasarım paketi

10 beceri ve 2 ajan. Hepsi ücretsiz.

## Kurulum

Zip'i Claude Code'a ver ve şunu yaz:

> Bu zip'i aç, OKU.md dosyasını oku. İçindeki .claude/skills ve .claude/agents klasörlerini projemin .claude klasörüne kopyala. Aynı adlı dosya varsa üzerine yazma, bana sor.

Elle kurmak için `.claude` klasörünü projenin ana klasörüne kopyala. `.claude` gizli klasördür; Mac'te görmek için Cmd + Shift + . tuşlarına bas. Sonra Claude Code'u yeniden aç.

## Beceriler

| Ad | İşi | Kimin |
|---|---|---|
| vitrudio-tasarim | Web işinde yön ve kurallar; önce bu okunur | VİTRUDİO |
| vitrudio-grafik | Gönderi, afiş, kartvizit, menü | VİTRUDİO |
| logo-design | Logo ve marka işareti | kaankiziltug, MIT |
| printdesign | Baskı ve matbaa hazırlığı | Samuel Kümmel, MIT |
| better-typography, better-colors, better-layout, better-ui | Yazı, renk, yerleşim, ince ayar | Jakub Krehel, MIT |
| emil-design-eng, choreograph | Animasyonun hızı ve sırası | Emil Kowalski, MIT |

## Ajanlar

| Ad | İşi |
|---|---|
| grafik-tasarimci | Grafik işi baştan sona yapar |
| tasarim-denetci | Biten işe dışarıdan bakar, dosya değiştirmez |

## Bilmen gerekenler

- Başkalarının yazdığı becerilerde lisans (LICENSE) ve kaynak (KAYNAK.md) dosyaları duruyor; silme.
- logo-design'ın yardımcı betikleri ve logo arşivi pakette yok. Metinde adları geçerse atla.
- Paketteki tek betik vitrudio-grafik/scripts/cek.mjs. Tasarımın görüntüsünü alır, VİTRUDİO için yazıldı. Çalışmak için playwright-core ve @sparticuz/chromium ister, ikisi de ücretsiz.
- grafik-tasarimci henüz gerçek bir işte denenmedi.
