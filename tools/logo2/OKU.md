# Logo izleme, emir2 (28 Aralık 2026 akşam)

Sahibin son seçtiği logo: `/mnt/project-files/case-de-luevra/logo-yeni/emir-secimi-2.png` (1254 × 1254, bordo kadife üstünde).
İnce uçlu C, dik L (gövdesi C'nin alt kolunun arkasından geçer, ayak sağa sivri uzar), altında CASE DE LUEVRA ve iki ince
çizginin ortasında zambak. EST. 2026 ve PARIS yok. Ek paket yok: numpy, scipy, Pillow, fontTools, librsvg (ctypes).

Koordinatlar her yerde özgün görselin pikselidir. Altın, kadifeden renk oranıyla ayrılır (`ortak.py`): kadifede yeşil kanal
neredeyse sıfır (g/r 0,02-0,1), altında 0,6-0,8; kadifenin kıvrım vurguları parlaklıkta altına yaklaştığı için yalnızca
parlaklık yetmez.

```bash
cd /tmp/logo2 && D=<depo>/tools/logo2
python3 -I $D/izle.py cl.json ayrim.png   # C ve L: 4 kat büyütülmüş alandan maske, kesişimde ayrım, Bezier
python3 -I $D/yazi.py yazi.json           # CASE DE LUEVRA: Cormorant Garamond 700, her harf görseldeki kutusuna
python3 -I $D/zambak.py zambak.json       # zambak (8 kat büyütülmüş alandan) ve iki çizgi (ölçüden)
python3 -I $D/topla.py cl.json yazi.json zambak.json   # -> tools/logo2/geometri.json, src/components/monogram-yollar.mjs
```

- **Kesişim**: C'nin kılcal alt kolu L gövdesinin önünden geçer. L maskesi gövdeyi bant boyunca sürdürür (gövde kenarları dik,
  üst/alt satırlardan doğru uydurulur); C maskesi kolu gövdenin üstünden geçirir (kol kenarları iki yandaki sütunlardan ikinci
  derece eğriyle). Kesişimde ek çizgisi yok; render'da C, L'nin önündeki levhadır.
- **Bezier**: köşeler (serif uçları, kama uçları) sabit; aradaki parçalar yumuşatılıp Schneider yöntemiyle uydurulur
  (`tools/logo/yol.py`). Dalgalı kenar kalmaz.
- **Yazı**: harf aralığı ve kerning görselden (her harfin mürekkep kutusunun ortası). Görseldeki harfler Cormorant'tan ~%6 geniş:
  genişlik harf başına en çok %10 açılır; dolgunluk render'da 1,2 birim kalınlaştırmayla. Logodaki aralık ~0,17 em; sitedeki
  HTML marka yazısı 0,19 em (harfler dar kaldığı için).
- **Zambak**: orta yaprak, iki kıvrık yan yaprak, bağ bandı, altta üç uç; bant ayrı yol (render'da gövdenin üstünde).
- **Çizgiler**: sivrilen şerit (dış uç ~2 px, zambağa bakan uç ~4,5 px), üst/alt kenar sütun sütun ölçülüp doğruya oturtulur.

Render ve site görselleri: `tools/metal/OKU.md`.
