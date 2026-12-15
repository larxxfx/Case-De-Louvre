#!/usr/bin/env python3
"""Yaşayan kumaş (WebGL) varlıkları.
- Kadife dokusu: sahibin bordo kadife fotoğrafı (design/kumas/bordo-kadife-kaynak.png, 1774×887) → src/assets/kumas/
  kadife-{1774,1200,800}.{avif,webp,jpg}. Aynı görsel WebGL olmayan cihazlarda durağan arka plandır.
- Giriş perdeleri maskesi: giriş sahnesindeki bordo kadife perdeler (renk tonu + doygunluk) → src/assets/kumas/
  giris-{yatay,dikey}-perde.png (gri tonlu, yumuşak kenarlı). Kumaş hareketi yalnızca bu maskenin içinde olur;
  kemer, kapı, butik ve yazılar kıpırdamaz.
Kullanım: python3 tools/prepare_kumas_gl.py
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "assets" / "kumas"
OUT.mkdir(parents=True, exist_ok=True)

src = Image.open(ROOT / "design" / "kumas" / "bordo-kadife-kaynak.png").convert("RGB")
for w in (1774, 1200, 800):  # 1774: kaynağın kendisi (büyütülmez)
    r = src if w == src.width else src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
    r.save(OUT / f"kadife-{w}.avif", quality=64)
    r.save(OUT / f"kadife-{w}.webp", quality=84, method=6)
    r.save(OUT / f"kadife-{w}.jpg", quality=86, optimize=True, progressive=True)
    print(f"kadife-{w}", r.size)

# Perde sınırları elle çizilmiş çokgenler (plaka koordinatı: yatay 772×566, dikey 608×760). Renk tabanlı ayırma
# taş duvarın sıcak gölgelerini ve zemini de alıyordu; çokgen kemeri, kapıyı ve butiği kesin dışarıda bırakır.
PERDE = {
    "yatay": ((772, 566), [
        [(133, 0), (357, 0), (332, 62), (288, 140), (252, 200), (226, 262), (252, 330), (252, 430), (210, 464), (133, 464)],
        [(468, 0), (692, 0), (692, 466), (612, 466), (604, 430), (598, 330), (566, 252), (520, 192), (494, 118)],
    ]),
    "dikey": ((608, 760), [
        [(58, 0), (298, 0), (272, 70), (228, 196), (188, 290), (176, 400), (162, 545), (124, 576), (58, 578)],
        [(392, 0), (580, 0), (580, 578), (472, 578), (490, 522), (482, 350), (442, 250), (408, 120)],
    ]),
}
for ad, ((w, h), polys) in PERDE.items():
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.array(p, np.int32) for p in polys], 255)
    m = cv2.erode(m, np.ones((5, 5), np.uint8))
    m = cv2.GaussianBlur(m, (0, 0), 8)
    Image.fromarray(m).save(OUT / f"giris-{ad}-perde.png", optimize=True)
    print(f"giris-{ad}-perde", (w, h), f"perde payı %{100 * (m > 128).mean():.0f}")
