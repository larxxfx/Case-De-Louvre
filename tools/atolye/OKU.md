# Atölye vitrini

Ürün kartlarındaki fotoğrafları tek bir stüdyo ışığında toplar. Ürünün kendisi değişmez: Shopier'deki
fotoğrafından zemini ayrılmış kesim (`design/kesim/<slug>.png`) olduğu gibi kullanılır; Blender yalnızca fonu,
ışığı, ürünün rafa düşen gölgesini ve parlak zemindeki yansımasını hesaplar.

- `vitrin.py`: Blender (bpy 5.3, Cycles, işlemci) sahnesi. Kameradan bakınca kesimin siluetiyle birebir örtüşen,
  kameraya görünmeyen bir gölge gövdesi kurar; gövde rafa gölge düşürür ve yansır. Kesimin karedeki yeri `.json` dosyasına yazılır.
- `birlestir.py`: render'ın üstüne kesimi aynı yere birebir yapıştırır (yalnızca ölçek).

```bash
python3 -m venv ~/bpy-ortam && ~/bpy-ortam/bin/pip install bpy numpy pillow
~/bpy-ortam/bin/python -I tools/atolye/vitrin.py design/kesim/<slug>.png /tmp/atolye/<slug> 1000 48
python3 -I tools/atolye/birlestir.py design/kesim/<slug>.png /tmp/atolye/<slug> incoming/atolye/<slug>/01.jpg
python3 tools/prepare_products.py --src incoming/atolye --widths 1000,600 <slug>
```

28 Aralık 2026: sahip düz stüdyo fonunu istemedi; site yeniden Shopier'deki orijinal fotoğrafları kullanır
(tools/build.mjs: shopierMedia). Hazırlanan 20 görsel `design/atolye-vitrin/<slug>/photos` altında yedekte durur ve
yayına girmez. Geri açmak için klasörleri `src/assets/products/` altına taşıyıp shopierMedia'yı yerel görseli tercih
edecek hâle getirmek gerekir (git: 66dd189). Ürün başına yaklaşık 90 saniye sürer (1000 px, 48 örnek).
