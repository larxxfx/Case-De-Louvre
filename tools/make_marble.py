"""Krem mermer dokusu (showroom zemini ve kaideleri için), tamamen kodla üretilir: gürültü + alan bükmeli damarlar.
Ürün görseli değildir; yalnızca sahne malzemesi. Gerçek mermer fotoğrafı gelirse bu dosya yerine o kullanılmalı.
Kullanım: python3 tools/make_marble.py <çıktı.jpg> [boyut] [tohum]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

out = sys.argv[1]
K1 = float(sys.argv[4]) if len(sys.argv) > 4 else 2.2
K2 = float(sys.argv[5]) if len(sys.argv) > 5 else 3.0
N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
rng = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 7)


def noise(res):
    g = rng.random((res + 1, res + 1))
    return ndimage.zoom(g, N / res, order=3)[:N, :N]


def fbm(base, octaves=6):
    v = np.zeros((N, N)); a = 1.0; t = 0
    for o in range(octaves):
        v += a * noise(base * 2 ** o); t += a; a *= 0.5
    return v / t


y, x = np.mgrid[0:N, 0:N] / N


def turb(base, octaves=4):
    v = np.zeros((N, N)); a = 1.0; t = 0
    for o in range(octaves):
        v += a * np.abs(noise(base * 2 ** o) - 0.5) * 2; t += a; a *= 0.5
    return v / t


cloud = fbm(2, 5)


def veins(angle, stripes, k, power, t):
    d = x * np.cos(angle) + y * np.sin(angle)
    return (1 - np.abs(np.sin(d * stripes * np.pi + k * t))) ** power


t1, t2 = turb(2), turb(3)
v_main = veins(0.7, 1.3, K1, 30, t1) * (0.6 + 0.4 * fbm(4, 4))
v_fine = veins(0.5, 2.8, K2, 70, t2) * 0.55 * fbm(3, 4)
v_hair = veins(-0.6, 5.0, K2, 120, turb(4)) * 0.25

base = np.array([239, 231, 219], float) / 255  # sıcak krem
mid = np.array([222, 210, 193], float) / 255
vein = np.array([164, 136, 102], float) / 255  # gri-bej damar (hafif sıcak)
img = base[None, None] * (1 - cloud[..., None] * 0.55) + mid[None, None] * (cloud[..., None] * 0.55)
for v in (v_main, v_fine, v_hair):
    img = img * (1 - v[..., None] * 0.85) + vein[None, None] * v[..., None] * 0.85
img += (rng.random((N, N, 1)) - 0.5) * 0.012  # taş taneciği
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
im.save(out, quality=86)
print(out, im.size)
