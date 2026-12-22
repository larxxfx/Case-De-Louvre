"""Kadife sahne perdesi dokusu (22 Aralık 2026). Bordo kadife renginde, dikey kıvrımlı, kıvrım sırtlarında kadife parlaklığı,
vadilerde derin gölge, ince hav dokusu. Yatayda kendini tekrar eder (perde kanadı boyunca döşenir). Çıktı:
src/assets/img/perde-kadife.{webp,jpg}"""
import numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(7)
W, H = 960, 1280
x = np.arange(W)[None, :] / W
y = np.arange(H)[:, None] / H
# kıvrımlar: farklı genişliklerde sinüslerin toplamı (yatayda periyodik: tam sayı frekanslar)
faz = 0
sway = 0.012 * np.sin(2 * np.pi * (y * 0.9 + 3 * x))   # kıvrımlar aşağıda hafifçe dalgalanır
k = (0.50 * np.sin(2 * np.pi * (6 * (x + sway) + 0.05 * np.sin(2 * np.pi * y * 1.1))) +
     0.28 * np.sin(2 * np.pi * (11 * (x + sway) + 0.3) + 0.9 * y) +
     0.14 * np.sin(2 * np.pi * (19 * x + 0.7) - 0.5 * y) +
     0.08 * np.sin(2 * np.pi * (31 * x + 0.2)))
k = (k - k.min()) / (k.max() - k.min())           # 0 vadi .. 1 sırt
ridge = k ** 2.2                                   # sırtta parlaklık
shade = 0.18 + 0.82 * k ** 0.9
# kadife parlaklığı: aşağıda biraz daha fazla ışık, yukarıda gölge
light = 0.78 + 0.32 * y
base = np.array([88, 12, 28], float) / 255         # bordo
sheen = np.array([210, 92, 104], float) / 255       # kadife parıltısı
img = (base[None, None, :] * shade[..., None] * light[..., None] +
       sheen[None, None, :] * (ridge[..., None] * 0.42) * (0.6 + 0.5 * y[..., None]))
# hav dokusu
noise = rng.normal(0, 0.035, (H, W))
noise = np.asarray(Image.fromarray(((noise + 0.5) * 255).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))) / 255 - 0.5
img = img * (1 + noise[..., None] * 0.9)
# sitenin kendi kadife fotoğrafının dokusu (dikey çevrilmiş) yumuşak ışık katmanı olarak eklenir: "bizim kumaştan"
v = Image.open("src/assets/img/velvet-a-1150.jpg").convert("L").rotate(90, expand=True).resize((W, H))
vd = np.asarray(v, float) / 255
vd = vd - np.asarray(Image.fromarray((vd * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18)), float) / 255
img = img * (1 + vd[..., None] * 1.6)
img = (img.clip(0, 1) * 255).astype(np.uint8)
im = Image.fromarray(img).filter(ImageFilter.GaussianBlur(0.4))
im.save("src/assets/img/perde-kadife.webp", quality=78)
im.save("src/assets/img/perde-kadife.jpg", quality=80, optimize=True, progressive=True)
print(im.size)
