> 28 Aralık 2026 akşam: bu klasördeki izleme yatık L'li ara logo içindi (betikleri `_eski/`). Geçerli logo (emir2) için
> `tools/logo2/OKU.md`. `yol.py` (kontur, Bezier uydurma) ve `svg2png.py` (librsvg) ortak araç olarak burada kalır.

# Logo izleme (28 Aralık 2026)

Emir'in seçtiği logo görselinden (`/mnt/project-files/case-de-luevra/logo-yeni/emir-secimi.jpeg`, JPEG, kareli zemin
piksellere gömülü) `src/components/monogram-yollar.mjs` üretilir. Ek paket yok: numpy, scipy, Pillow, fontTools ve
sistemdeki librsvg (ctypes, `svg2png.py`).

Boş bir çalışma klasöründe, bu betiklerin kopyasıyla, sırayla:

1. `python3 -I izle.py` — altın pikseller doygunlukla ayrılır (zemin doygunluğu ~0), 4 kat büyütülür; C ile L,
   L gövdesinin C kolunun altında kaldığı bantta ayrılır (gövde kenarları doğrusal, kol kenarları eğriyle uzatılır).
   Soluk vurguların açtığı birkaç çentik için kutulu yerel onarımlar betikte açıklamalı.
2. `python3 -I yol.py` — marching squares, köşe algılama, Schneider kübik Bezier uydurma -> `yollar.json`.
3. `python3 -I pah.py .18 .5 .45` — kesme taş pahı: kenar uzaklığı alanının eğimi yüz normali, ışık sol üstten;
   beş ton (taban, açık, koyu, en açık, en koyu) -> `pah.json`.
4. `python3 -I uret.py` — sınır kutusu, kaydırma, yazının yolu (Cormorant Garamond 700, düz rakamlar) -> `cl.json`.
5. `python3 -I yaz_modul.py ../../src/components/monogram-yollar.mjs` (yol depoya göre).

Logo sürümü `src/components/monogram.mjs` içindeki `LOGO_SURUM` ile seçilir ("emir" | "eski").

28 Aralık 2026 (metal turu): CL_C/CL_L bu izlemenin yumuşatılmış hâlidir ve ton katmanları Blender render'ından gelir;
yeniden üretmek için `tools/metal/OKU.md` (bu klasördeki `yaz_modul.py` artık son adım değildir).
