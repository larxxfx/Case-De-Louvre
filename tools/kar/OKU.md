# Giriş karı (Blender)

Giriş ekranının (/) üstünde yağan kar. `kar.py` Blender'da (bpy 5.3, Cycles, işlemci) siyah zemin üzerinde beyaz kar render eder;
sayfa bu videoyu fotoğrafın üstüne `mix-blend-mode: screen` ile bindirir (siyah fotoğrafa hiçbir şey eklemez). Safari saydam
VP9 oynatmadığı için saydam video kullanılmaz. Giriş fotoğrafı bu işte değişmez.

## Ne var

| Katman | Sayı | Uzaklık | Görünüş |
|---|---|---|---|
| Uzak | 1100 | 14–30 m | çok sayıda küçük, keskin tane (odak 15 m) |
| Orta | 300 | 4–9 m | orta boy, hafif yumuşak, hareket izi belirgin |
| Yakın | 11 | 0,75–1,7 m | birkaç iri, alan derinliğiyle bulanık, yarı saydam tane |

- Hareket bulanıklığı: 180° perde, tanelerin `velocity` özniteliğinden (analitik hız).
- Rüzgâr: sıfır ortalamalı üç dalganın toplamı; her tane ayrıca kendi frekansında yana salınır ve hafifçe çırpınır.
- Renk beyazdan bir tık sıcak (1, 0,975, 0,94).

## Döngü neden kesintisiz

Her tanenin yeri zamanın periyodik işlevidir. Tane kendi dikey dolanım boyunda (H) düşer ve sarar; hızı `v = k·H / 12 sn`
(k tam sayı), salınım ve rüzgâr da 12 saniyede tam devir yapar. Kare 288, kare 0 ile birebir aynıdır. Sarma kadrajın
dışında olur; hareket bulanıklığı konumdan değil hızdan geldiği için sarma anında ekranı kesen iz çıkmaz.
Cycles'ın gürültü tohumu her karede aynıdır: tane kenarları titremez, video küçük kalır.

## Çalıştırma

```bash
# 288 kare (iki süreçle yaklaşık 1 saat; paylaşılan makinede kare başına 12–25 sn)
~/bpy-ortam/bin/python -I tools/kar/kar.py render /tmp/kar/kare 0 143 &
~/bpy-ortam/bin/python -I tools/kar/kar.py render /tmp/kar/kare 144 287 &
wait
# kodla: src/assets/kumas/giris-kar-1600.{mp4,webm} (1600×1000) ve giris-kar-900.{mp4,webm} (900×1600)
python3 tools/kar/kar.py kodla /tmp/kar/kare src/assets/kumas
# önizleme: bir kareyi fotoğrafın üstüne screen ile bindir
python3 tools/kar/kar.py onizle /tmp/kar/kare src/assets/img/giris-son-yatay-1505.jpg 120 yatay /tmp/onizle.png
```

Tek bir "ana" kadraj (1600×1480) render edilir; yatay video ortadan 1600×1000, dikey video ortadan 832×1480 kesilip
900×1600'e büyütülür. Böylece iki videoda aynı kar yağar ve iki ayrı render'dan daha az sürer. Yakın katman yarım
çözünürlükte, gürültü gidermeyle ayrı render edilir ve kodlarken arka katmana eklenir (ışık yayan tanelerde toplama doğrudur).
Siyahın üstündeki çok sönük gürültü kodlamada sıfıra indirilir (screen'de pus gibi görünmesin).

## Sayfada

- `src/scripts/giris-kar.js`: sayfa yüklendikten sonra videoyu kurar; yatay ekranda (en/boy ≥ 4/5) 1600, dikeyde 900.
  Video oynamaya başlayınca CSS karı (entrance.css, yedek) 1,2 sn sonra gizlenir. Hareket azaltılmışsa ya da veri tasarrufu
  açıksa video indirilmez. Video gelmezse ya da otomatik oynatma reddedilirse CSS karı kalır.
- Safari videoyu parça parça (Range, 206) ister: `wrangler.jsonc` `run_worker_first` deseni `/assets/kumas/*.mp4` ve
  `*.webm` dosyalarını `src/worker/index.js`'e yollar (`tests/worker-range.test.mjs`).
- Dosyalar değişince `tools/build.mjs` adresin `?v=` özetini kendiliğinden yeniler.
