# Özgün logodaki zambak (fleur-de-lis), 8 kat büyütülmüş kesitin piksel ızgarasında (640 x 760) elle çizildi;
# ekseni x = 330. Sağ yarı tanımlanır, sol yarı aynalanır. Özgün koordinat: x = 590 + px/8, y = 830 + py/8.
# Parçalar ayrı yollar: gövde (orta yaprak + yan yapraklar + alt uçlar) ve bağ bandı; 3B'de bant gövdenin üstünde durur.
EKSEN = 330


def ayna(pts):
    return [(2 * EKSEN - x, y) for x, y in pts]


def yol(seg_list):
    # seg_list: [(x,y) başlangıç, [(c1,c2,p), ...]] -> "M..C..Z"
    p0, cs = seg_list
    s = f"M{p0[0]:g} {p0[1]:g}"
    for c1, c2, p in cs:
        s += f"C{c1[0]:g} {c1[1]:g} {c2[0]:g} {c2[1]:g} {p[0]:g} {p[1]:g}"
    return s + "Z"


def yansit(seg_list):
    p0, cs = seg_list
    m = lambda q: (2 * EKSEN - q[0], q[1])
    return (m(p0), [(m(a), m(b), m(c)) for a, b, c in cs])


# Orta yaprak: sivri tepe, ortası şişkin, banda doğru incelir
ORTA = ((330, 46), [((352, 80), (412, 150), (411, 232)), ((410, 318), (372, 410), (362, 480)),
                    ((340, 484), (320, 484), (298, 480)), ((288, 410), (250, 318), (249, 232)), ((248, 150), (308, 80), (330, 46))])
# Sağ yan yaprak: kökten yukarı ve dışa kıvrılır, ucu içe ve aşağı döner (kıvrımın içinde boşluk)
YAN = ((362, 470), [((372, 392), (420, 318), (488, 304)), ((556, 292), (604, 334), (602, 392)),
                    ((600, 444), (566, 476), (524, 484)), ((520, 470), (548, 452), (556, 424)),
                    ((562, 396), (538, 376), (506, 382)), ((464, 390), (430, 430), (420, 484))])
# Alt orta uç: bandın altından aşağı sivrilen küçük yaprak
ALT = ((304, 500), [((298, 560), (312, 640), (330, 704)), ((348, 640), (362, 560), (356, 500))])
# Sağ alt kıvrım: bandın altından dışa ve yukarı kıvrılan küçük kanca
ALT_YAN = ((356, 500), [((364, 556), (402, 600), (446, 596)), ((476, 594), (488, 566), (470, 546)),
                         ((462, 562), (442, 572), (420, 562)), ((398, 552), (390, 524), (392, 500))])
BANT = "M262 476H398Q408 476 408 491Q408 506 398 506H262Q252 506 252 491Q252 476 262 476Z"

GOVDE = "".join(yol(s) for s in (ORTA, YAN, yansit(YAN), ALT, ALT_YAN, yansit(ALT_YAN)))
# özgün görsel koordinatına dönüşüm (SVG transform)
OZGUN = "translate(590 830) scale(.125)"

if __name__ == "__main__":
    print(GOVDE); print(BANT)
