#!/usr/bin/env python3
"""IQASE tedarikçi kataloğundan siteye girecek ürün listesini üretir: src/data/iqase.json

Kaynak: docs/katalog/iqase-urunler.json (sahibin yüklediği IQASE PDF'lerinden çıkarım).
Kurallar (sahip kararı, 14 Aralık 2026):
  * Model grubu yalnızca tedarikçinin ürün adından gelir ("i One" → ILUMA i ONE, "One" → ILUMA ONE ...).
    1. nesil adlı ürünler i modellerine uyumlu diye gösterilmez.
  * Marka/telif riski taşıyanlar (ad ya da görsel) siteye girmez: EXCLUDE_RISK.
  * Katalogda "doğrulama bekliyor" / 0 varyant olanlar, mevcut 22 ürünle olası aynı ürünler ve
    cihaz adı yazmayanlar bekletilir: HOLD.
  * Tedarikçi USD fiyatı kullanılmaz; Shopier bağlantısı uydurulmaz.
  * Ad: tedarikçi adının Türkçe karşılığı + katalog kodu (sahip yeniden adlandırabilir).
Kullanım: python3 tools/iqase_catalog.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Adında marka geçen ürünler + görselde tescilli desen/karakter/başka marka yazısı ya da tütün paketi görünenler
EXCLUDE_RISK = {
    # ad: Gucci, Etro, LV, Burberry, Goyard
    "C-5", "C-13", "C-15", "C-17", "C-54", "D-6", "D-12", "D-13", "D-18", "A-9", "A-14", "A-20", "A-23", "B-8", "B-13",
    # görsel: LV/YSL benzeri monogram, Burberry ekosesi, Snoopy, Mona Lisa
    "A-1", "A-2", "C-14", "C-19", "D-20", "C-4", "B-12", "C-57", "D-1", "B-32",
    # görsel: Bored Ape (NFT) çizimleri, "DIAN MOND BEAR" baskısı, "MORE POP studio", "SB" kaykay logosu
    "C-30", "B-22", "C-38", "A-12", "B-29", "B-14", "A-24", "D-5", "D-8",
    # görsel: başka marka/sanatçı yazısı ("COUTURE X ARMOR", "MOE" afişi, pop-art kolaj)
    "A-6", "A-7", "A-8", "A-15", "A-16", "A-22", "A-25",
    # görsel: TEREA / Çince etiketli tütün paketi görünüyor
    "C-28", "C-29", "B-18", "D-17",
}
HOLD = {
    "30", "36", "59", "70", "75", "76", "82",  # katalogda "Doğrulama bekliyor"
    "29", "68",  # katalogda 0 varyant
    "D-16", "C-36",  # mevcut ürünlerle olası aynı ürün (Cognac Brown Leather Pouch, Wild Elegance Case)
    "C-12",  # adında cihaz modeli yok ("IQOS kılıf")
    "C-23", "D-11",  # fotoğrafta ürünü tutan el ürünle iç içe: kumaş sunumu için ürün kesilmeden ayrılamıyor
}
MODEL = {
    "iluma-i-prime": "ILUMA i PRIME", "iluma-i-one": "ILUMA i ONE", "iluma-i": "ILUMA i",
    "iluma-prime": "ILUMA PRIME", "iluma-one": "ILUMA ONE", "iluma": "ILUMA", "aksesuar": "",
}
# Tedarikçi adındaki niteleyicinin Türkçe karşılığı (yalnızca çeviri; yeni bilgi eklenmez)
DESC = {
    "C-2": "Kılıf", "C-3": "Silikon Kılıf", "C-6": "Şeffaf Esnek Kılıf", "C-7": "Kılıf", "C-8": "Kılıf", "C-9": "Kılıf",
    "C-10": "Kılıf", "C-11": "Kot Kumaş Kılıf", "C-16": "Kılıf", "C-18": "Dalmaçyalı Desenli Kılıf", "C-20": "Kılıf",
    "C-21": "Kılıf", "C-22": "Kılıf", "C-23": "Tam Set", "C-24": "Desenli Deri Çantalı Set", "C-25": "Kılıf",
    "C-26": "Baskılı Kılıf", "C-31": "Yılan Desenli Kılıf", "C-32": "Modelli Kılıf", "C-33": "Kılıf",
    "C-34": "Çizgili Kumaş Kılıf", "C-35": "Baskılı Kılıf", "C-37": "Baskılı Kılıf", "C-39": "Şeffaf Sert Kılıf",
    "C-40": "Gökkuşağı Kılıf", "C-41": "Parlak Kılıf", "C-42": "Parlak Çizgili Kılıf", "C-43": "Çizgili Kılıf",
    "C-44": "Kot Kumaş Kılıf", "C-45": "Desenli Kumaş Kılıf", "C-46": "Renkli Kılıf", "C-47": "Desenli Deri Kılıf",
    "C-48": "Güderi Kılıf", "C-49": "Parlak Kılıf", "C-50": "Parlak Kılıf", "C-51": "Parlak Kılıf", "C-52": "Kılıf",
    "C-53": "Kılıf", "C-55": "Kılıf", "C-56": "Kılıf", "C-58": "Kılıf", "C-59": "Kılıf", "C-60": "Deri Kılıf",
    "C-61": "Renkli Deri Kılıf", "C-62": "Modelli Deri Kılıf", "C-63": "Kılıf", "C-64": "Parlak Desenli Kılıf",
    "C-65": "Ayıcık Baskılı Kılıf", "C-66": "Askeri Desenli Kılıf",
    "D-2": "IQOS TEREA Kutusu", "D-3": "Leopar Desenli TEREA Kutusu", "D-4": "IQOS Kutu", "D-7": "IQOS Deri Kutu",
    "D-9": "IQOS Deri Kutu", "D-10": "IQOS Çizgili Kutu", "D-11": "TEREA Kutusu", "D-14": "IQOS Çanta",
    "D-15": "ILUMA Deri Çanta", "D-19": "ILUMA Çanta",
    "A3": "Çiçek Desenli Kılıf", "A4": "Askeri Desenli Kılıf", "A-5": "Renkli Desenli Kılıf", "A-10": "Deri Kılıf",
    "A-11": "Kılıf", "A-13": "Kılıf", "A-17": "Kılıf", "A-18": "Leopar Desenli Kılıf", "A-19": "Dikişli Kılıf",
    "A-21": "Kılıf", "A-26": "Zebra Desenli Kılıf",
    "B-1": "Kılıf", "B-2": "Kılıf", "B-3": "Deri Kılıf ve Kapak", "B-4": "Yılan Desenli Deri Kılıf",
    "B-5": "Leopar Desenli Kılıf", "B-6": "Deri Kılıf Seti", "B-7": "Ayıcık Baskılı Kılıf", "B-9": "Kılıf",
    "B-10": "Renkli Kılıf", "B-11": "Kedi Baskılı Kılıf", "B-15": "Dikişli Deri Kılıf", "B-16": "Renkli Kılıf",
    "B-17": "Renkli Deri Kılıf", "B-19": "Çantalı Deri Kılıf", "B-20": "3’lü Silikon Set", "B-21": "Kaykay Baskılı Kılıf",
    "B-23": "Köpek Baskılı Kılıf", "B-24": "Askeri Desenli Kılıf", "B-25": "Zebra Desenli Kılıf", "B-27": "Renkli Kılıf",
    "B-28": "Kılıf", "B-30": "Tokyo Baskılı Kılıf", "B-31": "Kedi Baskılı Kılıf",
}
# Adı hem 1. nesli hem i modelini anan ürünler: cihaz satırı ikisini de söyler
BOTH = {"A4": "IQOS ILUMA PRIME ve ILUMA i PRIME", "B-19": "IQOS ILUMA ve ILUMA i"}


def group(p):
    n, g = p["name"].lower(), p["device_groups"]
    if p["compat_status"] == "aksesuar":
        return "aksesuar"
    if g:
        return g[0]
    if "prime" in n:
        return "iluma-prime"
    if "one" in n:
        return "iluma-one"
    if "iluma" in n:
        return "iluma"
    return None


# Görsele göre model düzeltmesi: tedarikçi adı yanlış modeli söylüyor, ürün fotoğrafındaki biçim belirleyicidir
# (PRIME: geniş dikdörtgen tutucu; ILUMA: oval kapaklı tutucu; ONE: tek parça çubuk). 16 Aralık 2026.
GORSEL_MODEL = {
    "C-7": ("iluma-one", "Tedarikçi adı PRIME diyor; görseldeki ürün ILUMA ONE biçiminde (tek çubuk, orta düğme). 16 Aralık 2026."),
}


# Kullanıcı kararı (16 Aralık 2026): tek ürünlü model kartları ayrı durmasın. Ürün adresi (slug) korunur.
KOLEKSIYON_TASIMA = {
    "B-19": ("aksesuar", "iluma-i-cantali-deri-kilif-b-19"),
    "A4": ("iluma-prime", "iluma-i-prime-askeri-desenli-kilif-a4"),
}


def main():
    src = json.loads((ROOT / "docs" / "katalog" / "iqase-urunler.json").read_text())["products"]
    out = []
    for p in src:
        code = p["code"]
        if code in EXCLUDE_RISK or code in HOLD:
            continue
        g = group(p)
        duzeltme = GORSEL_MODEL.get(code)
        if duzeltme:
            g = duzeltme[0]
        tasima = KOLEKSIYON_TASIMA.get(code)
        if tasima:
            g = tasima[0]
        if g is None:
            raise SystemExit(f"{code}: model grubu bulunamadı; HOLD'a ekleyin")
        if code not in DESC:
            raise SystemExit(f"{code}: DESC çevirisi yok")
        model = MODEL[g]
        name = f"{model} {DESC[code]} {code}".strip()
        out.append({"code": code, "collection": g, "name": name, "supplierName": p["name"], "type": p["product_type"],
                    "variants": p["variant_count"], **({"device": BOTH[code]} if code in BOTH else {}),
                    **({"gorselDuzeltme": duzeltme[1]} if duzeltme else {}),
                    **({"slug": tasima[1]} if tasima else {})})
    (ROOT / "src" / "data" / "iqase.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(out)} ürün → src/data/iqase.json (dışarıda: {len(EXCLUDE_RISK)} riskli, {len(HOLD)} bekletilen)")


if __name__ == "__main__":
    main()
