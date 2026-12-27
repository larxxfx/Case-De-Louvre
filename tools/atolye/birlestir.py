"""Blender render'ının üstüne ürünün gerçek kesimini birebir yapıştırır (yalnızca ölçek)."""
import json, sys
from PIL import Image, ImageFilter
kesim, taban, cikti = sys.argv[1:4]
bg = Image.open(taban + ".png").convert("RGBA"); b = json.load(open(taban + ".json"))["kutu"]
W, H = bg.size
x0, y0, x1, y1 = b[0] * W, b[1] * H, b[2] * W, b[3] * H
k = Image.open(kesim).convert("RGBA").resize((round(x1 - x0), round(y1 - y0)), Image.LANCZOS)
a = k.getchannel("A").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # kesim kenarı 1 px içeri, yumuşak
k.putalpha(a)
bg.alpha_composite(k, (round(x0), round(y0)))
bg.convert("RGB").save(cikti, quality=92)
