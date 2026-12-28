# Metal logo (Blender) — 28 Aralık 2026

Emir'in seçtiği logonun (`/mnt/project-files/case-de-luevra/logo-yeni/emir-secimi.jpeg`) büyük boyutları için yumuşak
geçişli, kesme/pahlı altın render'ı. Küçük boyutlar (favicon, alt bilgi, yer tutucular) SVG'de kalır; SVG tonları da
bu render'dan çıkar. Ek paket yok: sistem python3 (numpy, scipy, Pillow, librsvg) ve `~/bpy-ortam` (bpy 5.3, Cycles CPU).

## Yöntem

- **Kontur** (`kontur.py` -> `kontur.json`): tools/logo'nun izlediği C ve L köşeleri sabit tutularak noktadan noktaya
  değişen güçte yumuşatılır ve az sayıda kübik Bezier'le yeniden uydurulur (C'nin üst kenarındaki dalga, kesişimdeki kırık gitti).
- **Zambak** (`zambak.py`): özgündeki biçim (üç yaprak, ortası yüksek, bağ bandı, alt uçlar) 8 kat büyütülmüş kesit üstünde elle çizildi.
- **Katman** (`katman.py`): her öğe için alfa ve normal haritası. Kenar uzaklığı doğrudan vektör konturdan (KD-ağacı) ölçülür;
  raster EDT eğik kenarda basamak bırakır ve yansımada şerit olur. Profil: sırtta en yüksek kesme pah, yüzler hafif bombeli
  (ışık yüz boyunca yumuşak geçer), kenarda dar dik dudak.
- **Sahne** (`sahne.py`): her katman düz bir levha (alfa ile kesik, normal haritalı altın). C levhası L'nin 2,5 birim önünde:
  C'nin alt kolu L gövdesinin önünden geçer, L'ye yumuşak gölge düşer, ek çizgisi yok. Işık: numpy ile üretilen equirect stüdyo
  ortamı; ışık bölgeleri pah yüzlerinin yansıttığı açılara (düzlemden 15-45°) konur. Önden ortografik kamera, saydam zemin, Standard görünüm.
- **SVG tonları** (`svg_ton.py`): harfin tek başına render'ı parlaklık kademelerine bölünüp konturlanır; `monogram.mjs` bunları
  bulanıklaştırıp harfin içine kırpar.

## Sıra

```bash
cd /tmp/metal   # ara dosyalar depo dışında
python3 -I <depo>/tools/metal/kontur.py <depo>/tools/metal/kontur.json
python3 -I <depo>/tools/metal/katman.py isaret isaret.npz 4      # 1652 x 1472
python3 -I <depo>/tools/metal/katman.py tam tam.npz 2.6          # 2431 x 1768
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py isaret.npz son-isaret.png 128 100   # ~80 sn
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py tam.npz son-tam.png 80 100          # ~140 sn
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py isaret.npz tek-C.png 48 50 yalniz=C
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py isaret.npz tek-L.png 48 50 yalniz=L
python3 -I <depo>/tools/metal/svg_ton.py tek-C.png tek-L.png <depo>/tools/metal/ton.json
python3 -I <depo>/tools/metal/yaz.py <depo>/tools/metal/ton.json            # monogram-yollar.mjs
python3 -I <depo>/tools/metal/donustur.py son-isaret.png son-tam.png        # src/assets/img/cl-isaret-*, logo-tam-*
python3 -I <depo>/tools/metal/og_logo.py son-isaret.png son-tam.png         # paylaşım görsellerinde logo bölgesi
```

Kaide (`tools/kaide`) kakma CL'yi `monogram-yollar.mjs`'ten okur; logo değişince kaide de yeniden render edilir.

## Sitede

`monogram.mjs`: `monogramResim()` büyük yerlerde (üst menü, Shopier afişi, showroom diski) `<picture>` (AVIF, WebP) verir;
`monogram()` SVG'si küçük yerlerde kalır. `LOGO_SURUM = "eski"` ile ikisi de eski logoya döner.
Eski paylaşım görselleri `src/assets/img/_eski/*-eski-logo.jpg`.
