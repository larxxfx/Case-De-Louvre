# Metal logo (Blender), emir2 — 28 Aralık 2026 akşam

Sahibin son logosu (`logo-yeni/emir-secimi-2.png`) mat şampanya altını, yumuşak pahlı metal olarak, saydam zeminde. Geometri
`tools/logo2/geometri.json` (izleme: `tools/logo2/OKU.md`). Sitedeki her logo görünümü bu render'dan gelir (`<picture>`: AVIF,
WebP, PNG yedeği). Ek paket yok: sistem python3 (numpy, scipy, Pillow, librsvg) ve `~/bpy-ortam` (bpy 5.3, Cycles CPU).

## Neden SVG değil

Önceki sürüm işareti dış dosyadan çağırıyordu: `<svg><use href="assets/logo-cl.svg?v=..#cl-mono"/></svg>`; sembolün içindeki
her dolgu aynı dosyadaki degradelere (`fill="url(#cl2-taban)"`), kırpma ve filtrelere bağlıydı. WebKit (iPad/iPhone Safari), dış
dosyadan gelen `<use>` içindeki bu `url(#..)` başvurularını çözmüyor: dolgular boş kalıyor, yalnızca düz renkli ince dış hat
(`stroke="#4a2a0c"`, `stroke-opacity=".55"`) çiziliyordu. Sahibin ekran notundaki "soluk dış hat" tam olarak bu. Chromium ve
Firefox dış belgedeki kimlikleri çözdüğü için orada görünüyordu. `tools/check.mjs` artık dış SVG `<use>`'u reddeder.

## Yöntem

- **Katman** (`katman.py`): her öğe için alfa, normal ve yükseklik haritası. Kenar uzaklığı doğrudan vektör konturdan (KD-ağacı);
  üst üste binen konturların (yazı tipinde E'nin orta kolu) birleşik şeklin içinde kalan parçaları atılır, bağlantıda düğüm
  olmaz. Profil: kenarda dar dik pah (`KENAR`, `DUDAK`), üstünde kesme sırt (`EGIM`); sırt yuvarlatılmış (`SIRT`) ve geniş
  gövdede yatıklaşır (`RREF`): özgündeki L gövdesi neredeyse tek ton mat yüz, ince kol ve kama seriflerde yüzler okunur.
- **Sahne** (`sahne.py`): her katman düz bir levha (alfa ile kesik, normal haritalı metal). C levhası L'nin 2,5 birim önünde:
  kol gövdenin önünden geçer. Işık numpy ile üretilen equirect stüdyo ortamı: sol üst geniş ana alan, önden yumuşak dolgu (düz
  yüzler), zayıf sağ kenar ve alt dönüş. Malzeme: metal, pürüz 0,32 (mat, yansıma yayvan), soluk şampanya rengi.
  Not: ortamın yatay ekseni ters çıkıyordu (yalnızca ana ışıkla deneme render'ında "sol üst" ışık sağa bakan yüzleri
  aydınlattı); `az = atan2(dy, -dx)` ile düzeltildi. Önceki turun render'ları bu yüzden sağdan aydınlanmıştı.
- **Dönüştür** (`donustur.py`): `cl-isaret-{96,160,240,320,480}`, `logo-tam-{600,1200,1800}`, `logo-alt-{300,600,900}` (tam
  logonun alt satırı, üst menüde HTML yazının altında); her biri AVIF + WebP, birer PNG yedek.
- **Paylaşım** (`og_logo.py`) ve **simgeler** (`simge.py`): eski altın renkle maskelenir, zemin çevresinden doldurulur
  (`dolgu.py`: push-pull + yakın bölgeden doku), render hafif gölgeyle konur. Eskiler `src/assets/img/_eski/`.

## Sıra

```bash
cd /tmp/metal   # ara dosyalar depo dışında
python3 -I <depo>/tools/metal/katman.py isaret isaret.npz 4      # 1288 x 1366
python3 -I <depo>/tools/metal/katman.py tam tam.npz 2.4          # 2239 x 1322
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py isaret.npz son-isaret.png 128 100   # ~55 sn (4 çekirdek)
~/bpy-ortam/bin/python -I <depo>/tools/metal/sahne.py tam.npz son-tam.png 96 100          # ~100 sn
python3 -I <depo>/tools/metal/donustur.py son-isaret.png son-tam.png
python3 -I <depo>/tools/metal/og_logo.py son-isaret.png son-tam.png    # kapak-og, kapak, giris-cephe-og
python3 -I <depo>/tools/metal/simge.py son-isaret.png                  # apple-touch-icon, uygulama-simge-192/512, favicon-32
python3 -I <depo>/tools/kaide/kakma.py son-isaret.png                  # showroom kaidesindeki kakma CL
python3 -I <depo>/tools/giris/temizle.py && python3 -I <depo>/tools/prepare_giris_gorsel.py   # tente ve giris-son-og
```

Hızlı deneme: `katman.py isaret i.npz 1.5` ve `sahne.py i.npz t.png 24` (~3 sn); parametreler ortam değişkeni (katman) ya da
`ad=değer` (sahne: `puruz`, `g`, `b`, `ana`, `kenar`, `alt`, `on`, `on_yon`, ...).

## Sitede

`monogram.mjs`: `monogramResim()` (işaret), `monogram()` (küçük süs yerleri, dekoratif), `logoTam()` (giriş), `logoAltResim()`
(üst menü alt satırı), `monogramFavicon()` (bağımsız SVG), `logoTamSvg()` (tek renk, dış başvurusuz yedek).
`LOGO_SURUM = "eski"` eski Cormorant CL ve PARIS'i getirir. Yatık L'li ara sürüm: `src/components/_eski/monogram-emir.mjs`,
görselleri `src/assets/img/_eski/logo-emir/`, betik verisi `tools/metal/_eski/`, `tools/logo/_eski/`.
