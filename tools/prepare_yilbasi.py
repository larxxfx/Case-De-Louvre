#!/usr/bin/env python3
"""Yılbaşı bandı, hediye paketi bölümü ve uygulama kapağı görselleri (21 Aralık 2026, Emir'in görselleri).
Kaynaklar design/reference altında: 16 pencere ve mermer kaide, 17 pencere önünde CL kutusu, 18 kadife üstünde CL logosu.
Kullanım: python3 tools/prepare_yilbasi.py"""
from pathlib import Path
from PIL import Image
KOK = Path(__file__).resolve().parent.parent
R = KOK / "design/reference"; O = KOK / "src/assets/img"; A = KOK / "src/assets"

def kaydet(im, ad, genislikler, avif=True):
    for w in genislikler:
        h = round(im.height * w / im.width); r = im.resize((w, h), Image.LANCZOS)
        r.save(O / f"{ad}-{w}.webp", quality=80, method=6)
        r.save(O / f"{ad}-{w}.jpg", quality=82, optimize=True, progressive=True)
        if avif:
            try: r.save(O / f"{ad}-{w}.avif", quality=58)
            except Exception: pass
    print(ad, im.size)

# Yılbaşı bandı: pencere, kar, fener ve boş mermer kaide (alt kadifeden biraz kırpılır)
bant = Image.open(R / "referans-16-yilbasi-pencere-kaide.png").convert("RGB")
kaydet(bant.crop((0, 0, 1536, 940)), "yilbasi-bant", [1600, 1100, 760], avif=False)
# telefon: pencerenin ortası ve fener (dikey)
kaydet(bant.crop((150, 0, 1150, 1024)), "yilbasi-bant-dikey", [900, 600], avif=False)
# Hediye paketi: fener, CL monogramlı bordo kutu ve karlı pencere
hed = Image.open(R / "referans-17-hediye-kutusu-pencere.png").convert("RGB")
kaydet(hed.crop((200, 240, 1060, 860)), "hediye-kutu", [860, 560])
# Uygulama kapağı: ana ekran simgesi, PWA simgeleri ve paylaşım görseli
kap = Image.open(R / "referans-18-kapak-logo.png").convert("RGB")
kap.resize((180, 180), Image.LANCZOS).save(A / "apple-touch-icon.png", optimize=True)
for s in (192, 512): kap.resize((s, s), Image.LANCZOS).save(O / f"uygulama-simge-{s}.png", optimize=True)
kap.resize((1200, 1200), Image.LANCZOS).save(O / "kapak-1200.jpg", quality=86, optimize=True, progressive=True)
og = kap.crop((0, 300, 1254, 959)).resize((1200, 630), Image.LANCZOS); og.save(O / "kapak-og-1200.jpg", quality=86, optimize=True, progressive=True)
print("tamam")
