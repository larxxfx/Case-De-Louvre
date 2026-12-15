#!/usr/bin/env python3
"""Toplu ürün görseli içe aktarma: marka sahibinin hazırladığı yeni ürün görsellerini katalogdaki ürünlerle eşleştirir,
denetler ve rapor verir. Varsayılan olarak HİÇBİR dosyaya dokunmaz (yalnızca rapor).

Eşleştirme (dosya ya da klasör adından, büyük/küçük harf ve Türkçe karakter fark etmez):
  1. Ürün adresi (slug):        tan-leather-case-iluma-i-one.jpg, wild-elegance-case/01.jpg
  2. Tedarikçi kodu:            C-52.jpg, c52_2.png, "D-16 arka.jpg"
  3. Ürün adı:                  "Pink Crystal Case.jpg", "Pink Crystal Case (2).jpg"
  Bir klasörün adı bir ürünle eşleşiyorsa içindeki bütün dosyalar o ürüne aittir (ad sırasıyla: 01, 02 ...).

Denetimler (her görsel):
  - çözünürlük: uzun kenar < 800 px HATA, < 1200 px UYARI (site 1600 px'e kadar kullanır, küçük görsel büyütülmez)
  - oran: 0.5–2.0 dışı UYARI (kart ve galeri ürünü kırpmadan sığdırır; aşırı oran ürünü küçültür)
  - netlik: Laplace varyansı (aynı partideki görsellere göre düşük kalanlar UYARI: bulanık olabilir)
  - yinelenen: aynı içerik (SHA-256) birden çok dosyada
  - neredeyse aynı: farklı dosyalarda aynı görüntü (algısal özet, dHash), ör. aynı fotoğrafın yeniden kaydedilmişi
  - doğru ürün mü: --karsilastirma ile her ürünün sitedeki mevcut görseli ve yeni görselleri yan yana tek bir JPEG'de
    (otomatik renk karşılaştırması güvenilir değil: yeni çekimler farklı zeminde olacak; eşleşme gözle onaylanır)
  - ilk 22 ürün (kaynak: sahip): onaylı görseller korunur; yeni görseli yalnızca --sahip ile alınır
Uygula (--uygula): orijinaller DEĞİŞTİRİLMEDEN incoming/yeni/<slug>/NN-<özgün ad> olarak kopyalanır, kaynak, boyut ve SHA-256
docs/gorsel-kaynaklari.json dosyasına yazılır. Siteye almak için sonra:
  python3 tools/prepare_products.py --src incoming/yeni <slug> ...
Kullanım:
  python3 tools/import_gorseller.py <klasör>                    # yalnızca rapor
  python3 tools/import_gorseller.py <klasör> --uygula           # eşleşen ve hatasız görselleri hazırlık klasörüne kopyala
  python3 tools/import_gorseller.py <klasör> --rapor r.md --json r.json
Gerekli: Pillow, numpy, opencv-python-headless; node (envanter için).
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import date
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".heic"}
MIN_ERR, MIN_WARN = 800, 1200
TR = str.maketrans({"ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "’": "", "'": ""})


def norm(s):
    s = unicodedata.normalize("NFC", s).lower().translate(TR)
    s = s.replace("i̇", "i").replace("&", " ")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def strip_suffix(stem):
    """'pink-crystal-case-2', 'c-52-arka', 'x-01' → ürün kısmı (sıra/açı ekleri atılır)."""
    s = re.sub(r"-(\(?\d{1,2}\)?)$", "", stem)
    s = re.sub(r"-(on|arka|yan|ust|alt|detay|front|back|side|top|detail)(-\d+)?$", "", s)
    return s


def envanter():
    out = subprocess.run(["node", str(ROOT / "tools" / "katalog_envanter.mjs")], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def eslestir(key, urunler):
    """Bir ad parçasını ürüne eşler: (urun | None, aday listesi)."""
    k = norm(key)
    if not k:
        return None, []
    by_slug = {u["slug"]: u for u in urunler}
    for cand in (k, strip_suffix(k), strip_suffix(strip_suffix(k))):
        if cand in by_slug:
            return by_slug[cand], [by_slug[cand]]
    kodlu = [u for u in urunler if u["code"]]
    m = re.search(r"(?:^|-)([a-z])-?(\d{1,3})(?:-|$)", k)
    if m:
        kod = f"{m.group(1)}-{int(m.group(2))}".upper()
        hits = [u for u in kodlu if u["code"].upper() == kod]
        if len(hits) == 1:
            return hits[0], hits
    names = {}
    for u in urunler:
        names.setdefault(norm(u["name"]), []).append(u)
    for cand in (k, strip_suffix(k)):
        if cand in names:
            hits = names[cand]
            return (hits[0] if len(hits) == 1 else None), hits
    return None, []


def oku(path):
    im = ImageOps.exif_transpose(Image.open(path))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


def netlik(im):
    g = np.asarray(im.convert("L").resize((512, round(512 * im.height / im.width)) if im.width > 512 else im.size))
    return float(cv2.Laplacian(g, cv2.CV_64F).var())


def dhash(im):
    g = np.asarray(im.convert("L").resize((17, 16), Image.LANCZOS), dtype=np.int16)
    return int("".join("1" if b else "0" for b in (g[:, 1:] > g[:, :-1]).flatten()), 2)


def karsilastirma(kayit, by_slug, src, out):
    """Her ürün için bir satır: solda sitedeki mevcut ana görsel, sağda yeni görseller (240 px kare, ad altında)."""
    from PIL import ImageDraw, ImageFont
    T, P = 240, 12
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    satirlar = {}
    for r in kayit:
        satirlar.setdefault(r["slug"], []).append(r)
    rows = []
    for slug, rs in satirlar.items():
        u = by_slug[slug]
        cells = []
        if u["photos"]:
            cells.append(("MEVCUT", oku(ROOT / u["photoDir"] / u["photos"][0]["file"])))
        for r in rs:
            try:
                cells.append((("HATA · " if r["hata"] else "") + r["dosya"][-30:], oku(src / r["dosya"])))
            except Exception:  # noqa: BLE001
                pass
        row = Image.new("RGB", (P + len(cells) * (T + P), T + 58), (250, 247, 242))
        d = ImageDraw.Draw(row)
        d.text((P, 5), f"{u['name']}  ({slug})", fill=(60, 15, 22), font=font)
        for i, (lab, im) in enumerate(cells):
            im = ImageOps.contain(im, (T, T))
            x = P + i * (T + P)
            row.paste(im, (x + (T - im.width) // 2, 24 + (T - im.height) // 2))
            d.text((x, T + 30), lab, fill=(150, 20, 30) if lab.startswith("HATA") else (70, 60, 60), font=font)
        rows.append(row)
    if not rows:
        return
    W = max(r.width for r in rows)
    sheet = Image.new("RGB", (W, sum(r.height for r in rows)), (250, 247, 242))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    sheet.save(out, quality=82)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("klasor")
    ap.add_argument("--uygula", action="store_true", help="eşleşen, hatasız görselleri incoming/yeni/<slug>/ altına kopyala")
    ap.add_argument("--sahip", action="store_true", help="ilk 22 ürünün (sahip) görsellerini de al")
    ap.add_argument("--rapor", help="Markdown rapor dosyası")
    ap.add_argument("--json", help="JSON rapor dosyası")
    ap.add_argument("--hedef", default=str(ROOT / "incoming" / "yeni"))
    ap.add_argument("--karsilastirma", help="mevcut ↔ yeni görseller yan yana JPEG (gözle eşleşme kontrolü)")
    a = ap.parse_args()
    src = Path(a.klasor)
    if not src.is_dir():
        raise SystemExit(f"Klasör yok: {src}")
    urunler = envanter()
    files = sorted(p for p in src.rglob("*") if p.is_file() and p.suffix.lower() in IMG_EXT and not p.name.startswith("."))

    eslesen, eslesmeyen, belirsiz = {}, [], []
    for f in files:
        rel = f.relative_to(src)
        urun, adaylar = None, []
        for parca in [f.stem] + [p for p in reversed(rel.parts[:-1])]:
            urun, adaylar = eslestir(parca, urunler)
            if urun or len(adaylar) > 1:
                break
        if urun:
            eslesen.setdefault(urun["slug"], []).append(f)
        elif len(adaylar) > 1:
            belirsiz.append((rel, [u["slug"] for u in adaylar]))
        else:
            eslesmeyen.append(rel)

    by_slug = {u["slug"]: u for u in urunler}
    kayit, hashes, netlikler, dh = [], {}, [], []
    for slug, fs in sorted(eslesen.items()):
        u = by_slug[slug]
        for f in sorted(fs, key=lambda p: str(p).lower()):
            r = {"dosya": str(f.relative_to(src)), "slug": slug, "ad": u["name"], "kaynak": u["source"], "hata": [], "uyari": []}
            try:
                im = oku(f)
            except Exception as e:  # noqa: BLE001
                r["hata"].append(f"açılamadı: {e}")
                kayit.append(r)
                continue
            w, h = im.size
            r["boyut"] = [w, h]
            if max(w, h) < MIN_ERR:
                r["hata"].append(f"çözünürlük düşük ({w}×{h}; en az {MIN_ERR} px)")
            elif max(w, h) < MIN_WARN:
                r["uyari"].append(f"çözünürlük sınırda ({w}×{h}; önerilen ≥{MIN_WARN} px)")
            oran = w / h
            if not 0.5 <= oran <= 2.0:
                r["uyari"].append(f"oran aşırı ({oran:.2f}); kartta ürün küçük görünür")
            r["netlik"] = round(netlik(im), 1)
            netlikler.append(r["netlik"])
            dg = hashlib.sha256(f.read_bytes()).hexdigest()
            r["sha256"] = dg
            hashes.setdefault(dg, []).append(r["dosya"])
            dh.append((dhash(im), r))
            if u["source"] == "owner" and not a.sahip:
                r["uyari"].append("ilk 22 üründen (onaylı görsel korunur); almak için --sahip")
            kayit.append(r)
    if netlikler:
        esik = float(np.percentile(netlikler, 10)) if len(netlikler) >= 10 else min(netlikler) - 1
        med = float(np.median(netlikler))
        for r in kayit:
            if r.get("netlik") is not None and r["netlik"] < min(esik, med * 0.35):
                r["uyari"].append(f"netlik düşük (Laplace {r['netlik']}, parti ortancası {med:.0f}): bulanık olabilir")
    for dg, ds in hashes.items():   # birebir aynı dosya: ilki kalır, diğerleri hata
        for r in kayit:
            if r.get("sha256") == dg and len(ds) > 1 and r["dosya"] != ds[0]:
                r["hata"].append(f"yinelenen dosya (birebir aynı: {ds[0]})")
    isaretli = set()
    for i, (h1, r1) in enumerate(dh):   # neredeyse aynı görüntü (yeniden kaydedilmiş, yeniden adlandırılmış)
        for h2, r2 in dh[i + 1:]:
            if id(r2) not in isaretli and r1["sha256"] != r2["sha256"] and bin(h1 ^ h2).count("1") <= 6:
                isaretli.add(id(r2))
                if r1["slug"] != r2["slug"]:
                    r2["hata"].append(f"{r1['dosya']} ile neredeyse aynı görüntü ama farklı ürüne eşleşti: yanlış ad olabilir")
                else:
                    r2["uyari"].append(f"neredeyse aynı görüntü: {r1['dosya']}")
    eksik = [u for u in urunler if u["slug"] not in eslesen]

    alinacak = [r for r in kayit if not r["hata"] and (r["kaynak"] != "owner" or a.sahip)]
    if a.uygula:
        hedef = Path(a.hedef)
        kaynak_log = ROOT / "docs" / "gorsel-kaynaklari.json"
        log = json.loads(kaynak_log.read_text()) if kaynak_log.exists() else []
        sayac = {}
        for r in alinacak:
            d = hedef / r["slug"]
            if r["slug"] not in sayac:
                if d.exists() and any(d.iterdir()):
                    raise SystemExit(f"{d} dolu: önceki içe aktarmayı tamamlayın ya da klasörü kaldırın (üzerine yazılmaz).")
                d.mkdir(parents=True, exist_ok=True)
                sayac[r["slug"]] = 0
            sayac[r["slug"]] += 1
            f = src / r["dosya"]
            ad = f"{sayac[r['slug']]:02d}-{norm(f.stem)}{f.suffix.lower()}"
            shutil.copy2(f, d / ad)
            log.append({"tarih": date.today().isoformat(), "slug": r["slug"], "ozgun": r["dosya"], "hazirlik": str((d / ad).relative_to(ROOT)) if (d / ad).is_relative_to(ROOT) else str(d / ad), "boyut": r["boyut"], "sha256": r["sha256"]})
        kaynak_log.parent.mkdir(exist_ok=True)
        kaynak_log.write_text(json.dumps(log, ensure_ascii=False, indent=1) + "\n")

    sat = [f"# Görsel içe aktarma raporu ({date.today().isoformat()})", "",
           f"Kaynak: `{src}` · {len(files)} görsel · {len(eslesen)} ürün eşleşti · {len(eslesmeyen)} eşleşmeyen · {len(belirsiz)} belirsiz · "
           f"{sum(1 for r in kayit if r['hata'])} hatalı · {len(eksik)} üründe yeni görsel yok", ""]
    if a.uygula:
        sat += [f"**Uygulandı:** {len(alinacak)} görsel `incoming/yeni/` altına kopyalandı (orijinaller değiştirilmedi).", ""]
    else:
        sat += ["Yalnızca rapor: hiçbir dosya kopyalanmadı ya da değiştirilmedi.", ""]
    if eslesmeyen:
        sat += ["## Eşleşmeyen dosyalar", ""] + [f"- `{x}`" for x in eslesmeyen] + [""]
    if belirsiz:
        sat += ["## Belirsiz (birden çok ürüne uyuyor)", ""] + [f"- `{x}` → {', '.join(c)}" for x, c in belirsiz] + [""]
    sorunlu = [r for r in kayit if r["hata"] or r["uyari"]]
    if sorunlu:
        sat += ["## Hata ve uyarılar", "", "| Dosya | Ürün | Durum |", "|---|---|---|"]
        for r in sorunlu:
            sat.append(f"| `{r['dosya']}` | {r['ad']} | " + "; ".join([f"HATA: {x}" for x in r["hata"]] + r["uyari"]) + " |")
        sat.append("")
    sat += ["## Eşleşen ürünler", "", "| Ürün | Görsel | Boyut |", "|---|---|---|"]
    for r in kayit:
        if not r["hata"]:
            sat.append(f"| {r['ad']} (`{r['slug']}`) | `{r['dosya']}` | {'×'.join(map(str, r.get('boyut', [])))} |")
    sat += ["", f"## Yeni görseli olmayan ürünler ({len(eksik)})", ""] + [f"- {u['name']} (`{u['slug']}`)" for u in eksik]
    text = "\n".join(sat) + "\n"
    if a.rapor:
        Path(a.rapor).write_text(text)
    if a.karsilastirma:
        karsilastirma(kayit, by_slug, src, a.karsilastirma)
    if a.json:
        Path(a.json).write_text(json.dumps({"kayit": kayit, "eslesmeyen": [str(x) for x in eslesmeyen], "belirsiz": [[str(x), c] for x, c in belirsiz], "eksik": [u["slug"] for u in eksik]}, ensure_ascii=False, indent=1))
    print(text if not a.rapor else text.split("\n")[2])
    sys.exit(1 if any(r["hata"] for r in kayit) else 0)


if __name__ == "__main__":
    main()
