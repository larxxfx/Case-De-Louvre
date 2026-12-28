# cl.json -> src/components/monogram-yollar.mjs
import json, sys
cl = json.load(open("cl.json")); W, H = cl["vb"][2], cl["vb"][3]
yuz = lambda h: "\n".join(f'export const CL_{h}_{k.upper()} = "{cl[h + "_" + k]}";' for k in ("acik", "koyu", "acik2", "koyu2"))
s = f'''// Emir'in seçtiği CL logosunun (28 Aralık 2026, logo-yeni/emir-secimi.jpeg) vektör yolları. Elle düzenlenmez:
// görselden izlendi (doygunluk maskesi, marching squares, Schneider Bezier uydurma), pah yüzleri kenar uzaklığı
// alanının ışık yönüyle çarpımından çıkarıldı. Üretim betikleri ve sırası: tools/logo/README.md.
// C, L'nin önündedir: L önce, C sonra çizilir. Her harfin beş tonu: taban, açık/koyu yüz, en parlak/en koyu yüz.
export const CL_VIEWBOX = "0 0 {W} {H}";
export const CL_ORAN = "{W}/{H}";
export const CL_C = "{cl['C']}";
{yuz("C")}
export const CL_L = "{cl['L']}";
{yuz("L")}
// Cormorant Garamond 700 (SIL OFL), düz rakamlar; büyük harf yüksekliği 55 ve 30 birim, taban çizgisi y=0.
export const AD_YOLU = {{ d: "{cl['ad']['d']}", w: {cl['ad']['w']}, cap: 55 }};
export const EST_YOLU = {{ d: "{cl['est']['d']}", w: {cl['est']['w']}, cap: 30 }};
// Yazıdaki harf aralığı (em): HTML metinde de aynısı kullanılır.
export const AD_ARALIK = {cl['ls_em'][0]};
export const EST_ARALIK = {cl['ls_em'][1]};
'''
open(sys.argv[1], "w").write(s); print(len(s))
