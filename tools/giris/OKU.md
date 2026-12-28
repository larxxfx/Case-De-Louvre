# Giriş ekranı görselleri ve canlı katmanlar (28 Aralık 2026)

Sahip yeni logoyu seçti (altında PARIS yerine EST. 2026). Giriş görselinden yazılar temizlendi, logo, slogan ve düğme HTML'e
taşındı; sahneye fotoğrafın kendi ışığından titreşen katmanlar ve Blender'da render edilmiş toz eklendi. Yapay zekâyla
görsel üretilmedi: her piksel fotoğrafın kendisinden (Poisson doldurma, klon dokusu) ya da depodaki Cormorant Garamond'dan.

| Adım | Betik | Çıktı |
|---|---|---|
| Yazı temizliği, tentede EST. 2026 | `python3 tools/giris/temizle.py` | `design/giris/temiz-{yatay,dikey}.png`, `temiz-yatay-est.png` (paylaşım) |
| Boyutlandırma | `python3 tools/prepare_giris_gorsel.py` | `src/assets/img/giris-son-*` (avif/webp/jpg, zemin, og) |
| Işık katmanları | `python3 tools/giris/isik.py` | `src/assets/img/giris-isik-*.webp` (konumlar entrance.css'te) |
| Toz (Blender) | `~/bpy-ortam/bin/python -I tools/giris/toz.py render /tmp/toz` sonra `python3 tools/giris/toz.py kodla /tmp/toz src/assets/kumas` | `src/assets/kumas/giris-toz-600.{mp4,webm}` |
| Önizleme (tarayıcı yoksa) | `python3 tools/giris/onizle.py 390 844 cikti.png --dpr 2 [--once]` | PNG (yaklaşık; gerçek tarayıcı değildir) |

- Özgün görseller değişmedi: `design/reference/referans-13/14-*.png`; önceki yayın dosyaları `design/yedek/giris-son-ozgun/` (build kopyalamaz).
- Toz: 288 kare, 600×600, Cycles 160 örnek + gürültü giderme, kare başına 2,5–5 sn (paylaşılan makinede toplam ~17 dk).
- Logo sayfada `monogram.mjs` `logoTam()` ile çizilir; logo değişirse giriş kendiliğinden güncellenir.
