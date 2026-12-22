"""Lookbook dergisinin kapak görseli (22 Aralık 2026): bir ürünün stüdyo çekiminden 3:4 sayfa.

Diğer sayfalar Shopier'deki bütün ürünlerin kendi fotoğraflarıdır (assets/lookbook-urunler.json, tools/build.mjs).
Sahne perdesi 22 Aralık 2026'da sahibin isteğiyle kaldırıldı.
"""
from pathlib import Path
from PIL import Image

KOK = Path(__file__).resolve().parent.parent
IMG = KOK / "src/assets/img"


def kaydet(im, ad):
    im.save(IMG / f"{ad}.jpg", quality=84, optimize=True, progressive=True)
    im.save(IMG / f"{ad}.webp", quality=80, method=6)
    im.save(IMG / f"{ad}.avif", quality=58)


# Lookbook dergisi (sahibin isteği: "ürün olsun", sayfaları çevrilen katalog): her sayfa bir ürünün kendi stüdyo
# çekiminden 3:4 kesim; kesim burada yapılır, CSS'te kırpılmaz.
def sayfa(yol, fx):
    im = Image.open(KOK / yol).convert("RGB")
    W, H = im.size
    th, tw = H, round(H * 3 / 4)
    if tw > W:
        tw, th = W, round(W * 4 / 3)
    x, y = round((W - tw) * fx), (H - th) // 2
    return im.crop((x, y, x + tw, y + th))


SAYFALAR = [
    ("src/assets/products/iluma-canta-d-19/photos/01-1402.jpg", 0.42),
]
for n, (yol, fx) in enumerate(SAYFALAR, 1):
    im = sayfa(yol, fx)
    for w in (420, 840):
        kaydet(im.resize((w, round(w * 4 / 3)), Image.LANCZOS), f"lookbook-sayfa-{n}-{w}")
