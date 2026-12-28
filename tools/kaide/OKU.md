# Showroom mermer kaidesi (Blender)

Ana sayfanın ilk bölümündeki (Koleksiyon Showroom'u) kaide görseli bu klasördeki betikle Blender'da üretilir.
Önceki görsel yapay zekâ üretimiydi; sahibin isteğiyle (28 Aralık 2026, "Tasarımı Blender ile ele al") gerçek 3B render'a geçildi.

## Ne var

- Basamaklı yuvarlak kaide: alt basamak, monogramlı gövde, üst tabla. Hepsi tek mermer malzemesi; damar dünya
  koordinatında aktığı için parçalar arasında kesilmez.
- Mermer prosedüreldir: krem-bej iki ton, gürültünün eş-değer çizgisinden kalın haleli ana damar ve yer yer ince gri damar,
  cila katmanı ve hafif ışık geçirgenliği.
- Gövdenin üst ve alt kenarında ince, çevre boyunca fırçalanmış şampanya altını bilezik.
- Önde altın kakma CL monogramı: yollar `LOGO_SURUM`'a göre okunur ("emir": `src/components/monogram-yollar.mjs`'teki CL_C/CL_L,
  "eski": `monogram.mjs`'teki MONO_C/MONO_L; logo değişirse kaide de onu izler). C, L'nin 0,18 mm önünde (logodaki gibi),
  SVG olarak içe aktarılır, kalınlık ve pah verilip silindire bükülür; yüzeye ~4 mm gömülü, önü mermerle neredeyse aynı hizada.
  Başka süs (defne, zambak vb.) yok.
- Işık: sıcak ana, dolgu ve arka ışık, üstte geniş yumuşak alan ışığı. Altın karanlıkta siyah görünmesin diye ortam yalnızca
  parlak yansımalarda önde sıcak bir şerit gösterir; geri kalan ortam sayfanın koyu bordosudur.
- Arka plan saydam (film_transparent); temas gölgesi shadow catcher zeminden gelir.

## Kadraj neden böyle

Ürün halkası CSS ve betikle kaidenin üstüne konur (`src/styles/sr.css`, `src/scripts/sr-sahne.js`): kaide sahne genişliğinin
%86'sı, ürün tabanı sahne yüksekliğinin %41,5'i, halka elipsi rx = 0,25w, ry = 0,036w. Bu, görselde üst yüzey merkezinin
üstten 105/564'te olması ve kameranın yaklaşık 8,3° yukarıdan bakması demek. `kalibre()` merceği ve kamera kaymasını bu
değerleri tutturana dek ayarlar; böylece CSS'e dokunmadan ürünler mermerin üstünde döner.

## Yeniden üretmek

```bash
# 1400×564, 160 örnek, gürültü giderme açık (4 çekirdekli bulut bilgisayarında 8–11 dk)
~/bpy-ortam/bin/python -I tools/kaide/kaide.py --cikti /tmp/kaide/son.png --genislik 1400 --ornek 160
# hızlı deneme: --genislik 700 --ornek 32 (~20 sn)

# sayfanın kullandığı üç dosya (aynı adlarla, eskilerin üzerine)
python3 tools/kaide/donustur.py /tmp/kaide/son.png
```

`donustur.py` gölgeyi kadraj kenarına yaklaştıkça yumuşatır (kesik çizgi kalmasın), 1400 ve 800 genişlikte WebP ile
800 genişlikte PNG yedeği yazar. Ara render ve `.blend` dosyaları depoya girmez.

## Geri almak

Eski (yapay zekâ üretimi) görseller `src/assets/img/_eski/` altında; eski CL'li Blender kaidesi `_eski/sr-kaide-blender-eski-logo-*`
(28 Aralık 2026). Temas gölgesi render'a gömülü olduğu için `sr.css`'teki CSS drop-shadow kaldırıldı (çift gölge yapıyordu). Geri dönmek için üç dosyayı bir üst klasöre kopyalayın.
`_eski/` build'de dist'e kopyalanmaz (`tools/build.mjs`, görsel kopyalama süzgeci).

## 28 Aralık 2026 akşam: canlıdaki kaide, yeni kakma CL

Sahibin notuyla ("eskisi olsun") sitedeki kaide canlıdaki mermer görsele döndü; bu klasördeki Blender kaidesi kullanılmıyor.
O görseldeki kakma CL `kakma.py` ile yeni logoya çevrilir: yalnızca CL bölgesi değişir (defne, zambak, mermer, ışık, kadraj
aynı). Eski kakma doygunlukla maskelenir (altın ~0,70, mermer ~0,40-0,45; parlak vurgular ve oyuk gölgesi de), mermer
çevresinden doldurulur, dokusu yakın bölgeden taşınır (defne ve zambak kaynak olmaz); yeni CL render'ı eski kakmanın renk
dağılımına uyarlanır, çevresine ince oyuk gölgesi düşer. Her dosya kendi çözünürlüğünde işlenir; eskiler
`src/assets/img/_eski/sr-kaide-*-eski-cl.*`.
