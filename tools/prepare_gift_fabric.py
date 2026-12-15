"""Hediye Seçkisi zemini: marka sahibinin gönderdiği krem saten fotoğrafı (design/kumas/krem-saten-kaynak.png).
Yalnızca ışık ve renk ayarı yapılır (kumaşın kıvrımları ve dokusu fotoğraftaki gibi kalır): LAB uzayında parlaklık
fildişine yükseltilir, sarı/turuncu doygunluk yarıya indirilir. Sarı filtre, metalik parlama ya da üretilmiş doku yok.
Çıktı: src/assets/img/kis-hediye-krem-{1536,900}.{avif,webp,jpg} (kış teması kapalıyken yayına girmez)."""
from pathlib import Path
import numpy as np, cv2
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
src = np.asarray(Image.open(ROOT / "design/kumas/krem-saten-kaynak.png").convert("RGB"))
lab = cv2.cvtColor(src, cv2.COLOR_RGB2LAB).astype(np.float32)
L = np.clip(lab[..., 0] * 0.6 + 108, 0, 255)
a = 128 + (lab[..., 1] - 128) * 0.5
b = 128 + (lab[..., 2] - 128) * 0.5
img = Image.fromarray(cv2.cvtColor(np.dstack([L, a, b]).astype(np.uint8), cv2.COLOR_LAB2RGB))
for w in (1536, 900):
    r = img.resize((w, round(img.height * w / img.width)), Image.LANCZOS)
    base = ROOT / f"src/assets/img/kis-hediye-krem-{w}"
    r.save(f"{base}.avif", quality=60)
    r.save(f"{base}.webp", quality=80, method=6)
    r.save(f"{base}.jpg", quality=82, optimize=True, progressive=True)
print("ortalama renk:", [round(x) for x in np.asarray(img).reshape(-1, 3).mean(0)])
