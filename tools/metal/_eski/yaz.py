# kontur.json (yumuşatılmış C, L), ton.json (küçük SVG tonları) ve zambak.py'yi src/components/monogram-yollar.mjs'ye yazar.
# Yazı yolları (AD_YOLU, EST_YOLU) ve harf aralıkları olduğu gibi kalır.
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import YOLLAR
import zambak

kon = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "kontur.json")))
ton = json.load(open(sys.argv[1]))
s = open(YOLLAR).read()


def koy(ad, deger):
    global s
    yeni = f'export const {ad} = "{deger}";'
    if re.search(rf"^export const {ad} = ", s, re.M):
        s = re.sub(rf'^export const {ad} = "[^"]*";', lambda m: yeni, s, flags=re.M)
    else:
        s = s.rstrip("\n") + "\n" + yeni + "\n"


s = re.sub(r"^// Emir'in seçtiği CL logosunun.*?(?=^export const CL_VIEWBOX)", lambda m: (
    "// Emir'in seçtiği CL logosunun (28 Aralık 2026, logo-yeni/emir-secimi.jpeg) vektör yolları. Elle düzenlenmez.\n"
    "// CL_C / CL_L: görselden izlendi (tools/logo), sonra köşeler korunarak yumuşatılıp yeniden Bezier'e oturtuldu\n"
    "// (tools/metal/kontur.py; C'nin üst kenarındaki dalga ve kesişimdeki kırık gitti). Ton katmanları (_ACIK, _KOYU, ...)\n"
    "// harfin Blender render'ından parlaklık kademeleriyle çıkarıldı (tools/metal/svg_ton.py); SVG'de bulanıklaştırılıp\n"
    "// harfin içine kırpılır. C, L'nin önündedir: L önce, C sonra çizilir. Sıra ve betikler: tools/metal/OKU.md.\n"), s, count=1, flags=re.S | re.M)
koy("CL_C", kon["C"]); koy("CL_L", kon["L"])
for h in "CL":
    for k in ("acik", "koyu", "acik2", "koyu2"):
        koy(f"CL_{h}_{k.upper()}", ton[f"{h}_{k}"])
renk = {h: ton[f"{h}_renk"] for h in "CL"}
s = re.sub(r"^export const CL_TON_RENK = .*$\n?", "", s, flags=re.M)
s = re.sub(r"^// Ton renkleri.*$\n?", "", s, flags=re.M)
s = re.sub(r"^// Zambak.*$\n?", "", s, flags=re.M)
s = s.rstrip("\n") + "\n// Ton renkleri: her kademenin render'daki ortalama rengi.\n" + f"export const CL_TON_RENK = {json.dumps(renk)};\n"
s += "// Zambak: özgün logodaki biçim (tools/metal/zambak.py), 640 x 760 ızgarada; özgün görselde translate(590 830) scale(.125).\n"
koy("ZAMBAK_GOVDE", zambak.GOVDE); koy("ZAMBAK_BANT", zambak.BANT)
open(YOLLAR, "w").write(s)
print(len(s))
