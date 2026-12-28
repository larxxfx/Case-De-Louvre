"""Koleksiyon Showroom'u mermer kaidesi (Blender bpy 5.3, Cycles CPU).

Çalıştırma (depo kökünden):
    ~/bpy-ortam/bin/python -I tools/kaide/kaide.py --cikti /tmp/kaide/kaide.png --genislik 1400 --ornek 192

Çıktı saydam PNG'dir (film_transparent + shadow catcher): sayfadaki bordo kadife arkadan görünür.
Web dosyalarını tools/kaide/donustur.py üretir. Ayrıntı: tools/kaide/OKU.md.

Kadraj sayfadaki ürün halkasına göre kurulur (src/styles/sr.css ve src/scripts/sr-sahne.js):
.sr__kaide genişliği sahnenin %86'sı, ürün tabanı sahne yüksekliğinin %41,5'i, halka elipsi rx=0,25w, ry=0,036w.
Bu, görselde üst yüzey merkezinin üstten ~%18,6'da ve kameranın ~8,3° yukarıdan baktığı anlamına gelir.
Kamera bu iki değeri tutturana dek kendini ayarlar, böylece ürünler mermerin üstünde durur.
"""
import argparse
import math
import os
import re
import sys
import tempfile

import bpy  # önce bpy: addon_utils onunla gelir
import addon_utils
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# --- ölçüler (metre). R_UST üst yüzeyin yarıçapı; görselde ürün halkası bunun ~%60'ında döner.
R_KAIDE = 0.530   # alt basamak (en geniş: kadrajın enini bu doldurur)
R_GOVDE = 0.500   # monogramın oturduğu silindir gövde
R_UST = 0.520     # üst mermer tabla
Z_KAIDE = 0.036   # alt basamağın üstü
Z_BILEZIK_ALT = 0.056
Z_BILEZIK_UST0 = 0.168
Z_TABLA = 0.186   # tabla altı
Z_UST = 0.222     # üst yüzey (ürünler burada)
YUKSEKLIK_ACI = 8.3   # derece; sr-sahne.js'deki ry/rx oranından
UST_MERKEZ_Y = 105 / 564  # görsel yüksekliğine oranla, üstten
KENAR_PAY = 8 / 1400      # iki yanda bırakılan boşluk (genişliğe oranla)


def arg():
    p = argparse.ArgumentParser()
    p.add_argument("--cikti", default="/tmp/kaide/kaide.png")
    p.add_argument("--genislik", type=int, default=1400)
    p.add_argument("--ornek", type=int, default=192)
    p.add_argument("--blend", default="")
    a = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    return a


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ---------------------------------------------------------------- geometri
def donel(ad, profil, dilim=288):
    """Profili [(r, z), ...] Z çevresinde döndürür. Eksendeki noktalar tek tepe noktasına iner."""
    v, f, n = [], [], len(profil)
    for i in range(dilim):
        a = 2 * math.pi * i / dilim
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in profil]
    for i in range(dilim):
        j = (i + 1) % dilim
        for k in range(n - 1):
            q = [i * n + k, j * n + k, j * n + k + 1, i * n + k + 1]
            if profil[k][0] < 1e-7:
                q = [q[0], q[2], q[3]]
            elif profil[k + 1][0] < 1e-7:
                q = [q[0], q[1], q[2]]
            f.append(q)
    me = bpy.data.meshes.new(ad)
    me.from_pydata(v, [], f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    ob = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def yay(merkez, r, a0, a1, adim=8):
    return [(merkez[0] + r * math.cos(a), merkez[1] + r * math.sin(a))
            for a in (a0 + (a1 - a0) * i / adim for i in range(adim + 1))]


def halka_profili(r, z0, z1, pah_alt, pah_ust):
    """Kenarları yuvarlatılmış dolu disk: keskin kenar taş ve metalde ucuz görünür."""
    p = [(0.0, z0)]
    p += yay((r - pah_alt, z0 + pah_alt), pah_alt, -math.pi / 2, 0)
    p += yay((r - pah_ust, z1 - pah_ust), pah_ust, 0, math.pi / 2)
    p.append((0.0, z1))
    return p


# ---------------------------------------------------------------- malzemeler
def renk_ucu(n, ad, cikis=False):
    """Mix düğümünde aynı adlı Float/Vector/Color uçları var; renk olanı seç."""
    return next(x for x in (n.outputs if cikis else n.inputs) if x.name == ad and x.type == "RGBA")


def karistir(nt, a, b, fac):
    """İki rengi fac oranında karıştırır; a ve b ya renk demeti ya da çıkış ucu."""
    n = nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"
    for ad, d in (("A", a), ("B", b)):
        if isinstance(d, tuple):
            renk_ucu(n, ad).default_value = d
        else:
            nt.links.new(d, renk_ucu(n, ad))
    nt.links.new(fac, n.inputs["Factor"])
    return renk_ucu(n, "Result", True)


def dugum(nt, tur, **girdi):
    n = nt.nodes.new(tur)
    for k, d in girdi.items():
        n.inputs[k].default_value = d
    return n


def mermer():
    """Krem-bej damarlı mermer. Damarlar Object koordinatında: bütün mermer parçaları dünya merkezinde,
    böylece damar basamaktan gövdeye ve tablaya kesintisiz akar."""
    m = bpy.data.materials.new("Mermer")
    nt = m.node_tree
    L = nt.links
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    koor = nt.nodes.new("ShaderNodeTexCoord")
    harita = nt.nodes.new("ShaderNodeMapping")
    harita.inputs["Rotation"].default_value = (math.radians(18), math.radians(-34), math.radians(27))
    harita.inputs["Scale"].default_value = (1.35, 1.35, 1.35)
    L.new(koor.outputs["Object"], harita.inputs["Vector"])
    V = harita.outputs["Vector"]

    # büyük ölçekli bulutlanma: taşın kendi tonu tek düze olmasın
    bulut = dugum(nt, "ShaderNodeTexNoise", Scale=1.6, Detail=5.0, Roughness=0.55)
    L.new(V, bulut.inputs["Vector"])
    # damar yolunu kıvıran gürültü
    kivir = dugum(nt, "ShaderNodeTexNoise", Scale=2.4, Detail=9.0, Roughness=0.62)
    L.new(V, kivir.inputs["Vector"])
    kv = nt.nodes.new("ShaderNodeVectorMath"); kv.operation = "SUBTRACT"
    kv.inputs[1].default_value = (0.5, 0.5, 0.5)
    L.new(kivir.outputs["Color"], kv.inputs[0])
    kv2 = nt.nodes.new("ShaderNodeVectorMath"); kv2.operation = "MULTIPLY_ADD"
    kv2.inputs[1].default_value = (0.55, 0.55, 0.55)
    L.new(kv.outputs[0], kv2.inputs[0]); L.new(V, kv2.inputs[2])
    V2 = kv2.outputs[0]

    def aralik(giris, a0, a1, b0, b1):
        m = nt.nodes.new("ShaderNodeMapRange")
        m.inputs["From Min"].default_value, m.inputs["From Max"].default_value = a0, a1
        m.inputs["To Min"].default_value, m.inputs["To Max"].default_value = b0, b1
        L.new(giris, m.inputs["Value"])
        return m.outputs[0]

    def islem(tur, x, y=None, deger=None):
        m = nt.nodes.new("ShaderNodeMath"); m.operation = tur
        L.new(x, m.inputs[0])
        if y is not None:
            L.new(y, m.inputs[1])
        elif deger is not None:
            m.inputs[1].default_value = deger
        return m.outputs[0]

    def damar(olcek, ayrinti):
        """Gürültünün 0,5 eş-değer çizgisi: kesintisiz, kıvrılan ve dallanan ince çizgi (gerçek damara en yakın)."""
        g = dugum(nt, "ShaderNodeTexNoise", Scale=olcek, Detail=ayrinti, Roughness=0.55)
        L.new(V2, g.inputs["Vector"])
        return islem("ABSOLUTE", islem("SUBTRACT", g.outputs["Fac"], deger=0.5))

    # ana damar: ince koyu çekirdek ve çevresinde taşa karışan yumuşak hale
    d1 = damar(1.15, 4.0)
    cekirdek = aralik(d1, 0.0, 0.011, 1.0, 0.0)
    hale = aralik(d1, 0.0, 0.06, 0.42, 0.0)
    # ikincil ince damarlar yalnızca yer yer (maske), daha açık ve gri
    d2 = damar(2.6, 3.0)
    ince = aralik(d2, 0.0, 0.005, 0.7, 0.0)
    maske_g = dugum(nt, "ShaderNodeTexNoise", Scale=0.9, Detail=2.0)
    L.new(V, maske_g.inputs["Vector"])
    ince = islem("MULTIPLY", ince, aralik(maske_g.outputs["Fac"], 0.42, 0.56, 0.0, 1.0))

    bulut_f = aralik(bulut.outputs["Fac"], 0.35, 0.68, 0.0, 1.0)
    zemin = karistir(nt, lin("#E4D5BC"), lin("#CCB390"), bulut_f)
    r0 = karistir(nt, zemin, lin("#BBA284"), hale)
    r1 = karistir(nt, r0, lin("#9C8D7E"), ince)
    r2 = karistir(nt, r1, lin("#7A5B42"), cekirdek)
    L.new(r2, b.inputs["Base Color"])
    damar_izi = islem("MAXIMUM", cekirdek, ince)

    # cilalı taş: düşük pürüz, ince cila katmanı, hafif ışık geçirgenliği (mermerin sütlü derinliği)
    L.new(aralik(bulut.outputs["Fac"], 0.0, 1.0, 0.11, 0.2), b.inputs["Roughness"])
    b.inputs["Coat Weight"].default_value = 0.35
    b.inputs["Coat Roughness"].default_value = 0.04
    b.inputs["Subsurface Weight"].default_value = 0.18
    b.inputs["Subsurface Radius"].default_value = (1.0, 0.72, 0.5)
    b.inputs["Subsurface Scale"].default_value = 0.012
    # damarlar cilada belli belirsiz bir iz bırakır, kabartma olmaz
    kab = nt.nodes.new("ShaderNodeBump")
    kab.inputs["Strength"].default_value = 0.04
    kab.inputs["Distance"].default_value = 0.0005
    L.new(damar_izi, kab.inputs["Height"])
    L.new(kab.outputs["Normal"], b.inputs["Normal"])
    return m


def altin(ad, firca=True, puruz=(0.17, 0.27), ton=(0.92, 0.68, 0.38, 1)):
    """Şampanya altını. firca=True: çevre boyunca ince fırça izi (anizotropi + uzatılmış gürültü)."""
    m = bpy.data.materials.new(ad)
    nt = m.node_tree
    L = nt.links
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = ton
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Specular Tint"].default_value = (1.0, 0.86, 0.62, 1)
    if firca:
        koor = nt.nodes.new("ShaderNodeTexCoord")
        h = nt.nodes.new("ShaderNodeMapping")
        h.inputs["Scale"].default_value = (2.0, 2.0, 1400.0)  # Z'de sık: yatay fırça çizgileri
        L.new(koor.outputs["Object"], h.inputs["Vector"])
        g = dugum(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=3.0)
        L.new(h.outputs["Vector"], g.inputs["Vector"])
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = puruz
        L.new(g.outputs["Fac"], mr.inputs["Value"]); L.new(mr.outputs[0], b.inputs["Roughness"])
        t = nt.nodes.new("ShaderNodeTangent"); t.direction_type = "RADIAL"; t.axis = "Z"
        L.new(t.outputs["Tangent"], b.inputs["Tangent"])
        b.inputs["Anisotropic"].default_value = 0.65
    else:
        b.inputs["Roughness"].default_value = puruz[0]
    return m


# ---------------------------------------------------------------- monogram
def monogram_yollari():
    """Sitenin logosu: src/components/monogram.mjs içindeki C ve L yolları (aynı kaynaktan, uydurma yok)."""
    # 28 Aralık 2026: LOGO_SURUM "emir2" ise yeni CL (monogram-yollar.mjs, tools/logo2 izlemesi), "eski" ise eski Cormorant CL.
    # Not: sitedeki kaide şu an canlıdaki görseldir; kakma CL'si tools/kaide/kakma.py ile değiştirilir (bu betik çalıştırılmadı).
    kaynak = open(os.path.join(KOK, "src/components/monogram.mjs"), encoding="utf-8").read()
    if re.search(r'LOGO_SURUM = "emir2"', kaynak):
        kaynak = open(os.path.join(KOK, "src/components/monogram-yollar.mjs"), encoding="utf-8").read()
        on = "CL2_"
        vb = re.search(r'CL2_VIEWBOX = "([^"]+)"', kaynak).group(1)
    else:
        on = "MONO_"
        vb = re.search(r'MONO_VIEWBOX = "([^"]+)"', kaynak).group(1)
    c = re.search(on + r'C = "([^"]+)"', kaynak).group(1)
    l = re.search(on + r'L = "([^"]+)"', kaynak).group(1)
    return vb, c, l


def monogram(yukseklik, z_merkez, malz):
    vb, c, l = monogram_yollari()
    klasor = tempfile.mkdtemp(prefix="cl-mono-")
    nesneler = []
    # C ve L ayrı dosyalar: tek eğride üst üste binen alan çift-tek kuralıyla delik olurdu
    for ad, d in (("C", c), ("L", l)):
        yol = os.path.join(klasor, f"{ad}.svg")
        with open(yol, "w") as f:
            _, _, vw, vh = vb.split()
            f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{vw}" height="{vh}"><path d="{d}" fill="#000"/></svg>')
        once = set(bpy.data.objects)
        bpy.ops.import_curve.svg(filepath=yol)
        yeni = [o for o in bpy.data.objects if o not in once and o.type == "CURVE"]
        for o in yeni:
            o["harf"] = ad
        nesneler += yeni

    # ortak ölçek: iki harf aynı yerleşimi korusun (viewBox ortak)
    dg = bpy.context.evaluated_depsgraph_get()
    tum = []
    for o in nesneler:
        for s in o.data.splines:
            for p in s.bezier_points:
                tum.append(o.matrix_world @ p.co)
    xs, ys = [p.x for p in tum], [p.y for p in tum]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    olcek = yukseklik / (y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2

    parcalar = []
    for i, o in enumerate(nesneler):
        cu = o.data
        cu.dimensions = "2D"
        cu.fill_mode = "BOTH"
        cu.resolution_u = 24
        # eğri birimi: dünya ölçeğine göre; derinlik ve pah sonra metreye çevrilir
        dunya_olcek = o.matrix_world.to_scale().x
        cu.extrude = 0.0045 / olcek / dunya_olcek
        cu.bevel_depth = 0.0014 / olcek / dunya_olcek
        cu.bevel_resolution = 3
        cu.offset = -cu.bevel_depth  # pah harfi şişirmesin: dış hat logodaki gibi kalsın
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(me)
        for v in bm.verts:
            v.co = Vector(((v.co.x - cx) * olcek, (v.co.y - cy) * olcek, v.co.z * olcek))
        # silindire bükmek için yatayda sık dilimle (büyük üçgen mermerin içine gömülmesin)
        xmin = min(v.co.x for v in bm.verts); xmax = max(v.co.x for v in bm.verts)
        x = xmin + 0.002
        while x < xmax:
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
            x += 0.002
        zmin = min(v.co.z for v in bm.verts); zmax = max(v.co.z for v in bm.verts)
        # C, L'nin önünde (logodaki gibi C'nin alt kolu L gövdesinin önünden geçer); fark üst üste binen yüzler titreşmesin diye
        on = 0.0007 + (0.00018 if o["harf"] == "C" else 0.0)
        arka = -0.004
        for v in bm.verts:
            u, w, z = v.co.x, v.co.y, v.co.z
            r = R_GOVDE + arka + (z - zmin) / (zmax - zmin) * (on - arka)
            t = u / R_GOVDE
            v.co = Vector((r * math.sin(t), -r * math.cos(t), z_merkez + w))
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(35))
        ob = bpy.data.objects.new(f"Monogram {o['harf']}", me)
        bpy.context.scene.collection.objects.link(ob)
        ob.data.materials.clear()  # içe aktarıcının siyah SVG malzemesi kalmasın
        ob.data.materials.append(malz)
        parcalar.append(ob)
        bpy.data.objects.remove(o)
    return parcalar


# ---------------------------------------------------------------- sahne
def isik(ad, konum, hedef, boy, guc, renk_, sekil="RECTANGLE", boy_y=None, kamera_gorur=False):
    d = bpy.data.lights.new(ad, "AREA")
    d.shape = sekil
    d.size = boy
    if boy_y:
        d.size_y = boy_y
    d.energy = guc
    d.color = renk_
    o = bpy.data.objects.new(ad, d)
    o.location = konum
    o.rotation_euler = (Vector(hedef) - Vector(konum)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = kamera_gorur
    bpy.context.scene.collection.objects.link(o)
    return o


def parlak_ortam(w, bg):
    """Yalnızca parlak yansımalarda görünen sıcak stüdyo şeridi: önde, ufkun biraz üstünde geniş bir softbox gibi.
    Cilalı altın karanlık ortamı yansıtınca siyah görünür; mermerin dağınık ışığını ise bu şerit değiştirmesin."""
    nt, L = w.node_tree, w.node_tree.links
    cikis = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
    koor = nt.nodes.new("ShaderNodeTexCoord")
    xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    L.new(koor.outputs["Generated"], xyz.inputs[0])
    def aralik(giris, a0, a1, b0, b1):
        m = nt.nodes.new("ShaderNodeMapRange")
        m.inputs["From Min"].default_value, m.inputs["From Max"].default_value = a0, a1
        m.inputs["To Min"].default_value, m.inputs["To Max"].default_value = b0, b1
        L.new(giris, m.inputs["Value"])
        return m.outputs[0]
    def carp(x, y):
        m = nt.nodes.new("ShaderNodeMath"); m.operation = "MULTIPLY"
        L.new(x, m.inputs[0]); L.new(y, m.inputs[1]); return m.outputs[0]
    z = xyz.outputs["Z"]
    serit = carp(aralik(z, -0.5, -0.2, 0, 1), aralik(z, 0.05, 0.35, 1, 0))
    ters_y = nt.nodes.new("ShaderNodeMath"); ters_y.operation = "MULTIPLY"; ters_y.inputs[1].default_value = -1
    L.new(xyz.outputs["Y"], ters_y.inputs[0])
    on = aralik(ters_y.outputs[0], -0.3, 0.7, 0.12, 1.0)
    guc = carp(serit, on)
    parlak = nt.nodes.new("ShaderNodeBackground")
    parlak.inputs["Color"].default_value = (1.0, 0.86, 0.66, 1)
    g2 = nt.nodes.new("ShaderNodeMath"); g2.operation = "MULTIPLY"; g2.inputs[1].default_value = 1.25
    L.new(guc, g2.inputs[0]); L.new(g2.outputs[0], parlak.inputs["Strength"])
    ekle = nt.nodes.new("ShaderNodeAddShader")
    L.new(bg.outputs[0], ekle.inputs[0]); L.new(parlak.outputs[0], ekle.inputs[1])
    yol = nt.nodes.new("ShaderNodeLightPath")
    sec = nt.nodes.new("ShaderNodeMixShader")
    L.new(yol.outputs["Is Glossy Ray"], sec.inputs["Fac"])
    L.new(bg.outputs[0], sec.inputs[1]); L.new(ekle.outputs[0], sec.inputs[2])
    L.new(sec.outputs[0], cikis.inputs["Surface"])


def kur(a):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("io_curve_svg", default_set=False)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("Dunya")
    bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
    # Ortam: sayfanın koyu bordosu; altın ve cilada yansıyan çevre kadifeyle aynı aileden olsun
    bg.inputs["Color"].default_value = (0.045, 0.010, 0.012, 1)
    bg.inputs["Strength"].default_value = 1.0
    parlak_ortam(sc.world, bg)

    tas, alt_firca, alt_cila = mermer(), altin("Altin firca"), altin("Altin cila", firca=False, puruz=(0.24, 0.24), ton=(0.86, 0.56, 0.25, 1))

    p = halka_profili(R_KAIDE, 0.0, Z_KAIDE, 0.004, 0.006)
    donel("Basamak", p).data.materials.append(tas)
    donel("Govde", halka_profili(R_GOVDE, Z_KAIDE - 0.002, Z_TABLA + 0.002, 0.001, 0.001)).data.materials.append(tas)
    donel("Bilezik alt", halka_profili(R_GOVDE + 0.007, Z_KAIDE - 0.001, Z_BILEZIK_ALT, 0.0008, 0.0025)).data.materials.append(alt_firca)
    donel("Bilezik ust", halka_profili(R_GOVDE + 0.007, Z_BILEZIK_UST0, Z_TABLA + 0.0005, 0.0025, 0.0008)).data.materials.append(alt_firca)
    donel("Tabla", halka_profili(R_UST, Z_TABLA, Z_UST, 0.005, 0.009)).data.materials.append(tas)

    mono_h = (Z_BILEZIK_UST0 - Z_BILEZIK_ALT) * 0.84
    monogram(mono_h, (Z_BILEZIK_ALT + Z_BILEZIK_UST0) / 2, alt_cila)

    # yumuşak temas gölgesi: yalnızca gölgeyi saydam katmana yazan zemin
    zm = bpy.data.meshes.new("Zemin")
    g = 4.0
    zm.from_pydata([(-g, -g, 0), (g, -g, 0), (g, g, 0), (-g, g, 0)], [], [(0, 1, 2, 3)])
    zo = bpy.data.objects.new("Zemin", zm)
    sc.collection.objects.link(zo)
    zo.is_shadow_catcher = True
    zo.visible_glossy = False  # yansımada zemin değil stüdyo şeridi görünsün

    # ışık: sıcak üç nokta + üstte geniş yumuşak alan; önde alçak şerit altın bileziklere yatay parıltı verir
    sicak, ilik, krem = (1.0, 0.76, 0.52), (1.0, 0.85, 0.68), (1.0, 0.9, 0.78)
    merkez = (0, 0, 0.13)
    isik("Ana", (-1.7, -2.1, 1.65), merkez, 1.3, 300, sicak, boy_y=0.9)
    isik("Dolgu", (2.3, -1.7, 0.55), merkez, 1.8, 70, ilik, boy_y=1.2)
    isik("Arka", (0.6, 2.2, 1.25), (0, 0, Z_UST), 1.2, 260, sicak, boy_y=0.5)
    isik("Tepe", (0.0, -0.3, 2.4), merkez, 2.4, 110, krem, sekil="DISK")

    # kamera: 8,3° yukarıdan, uzun mercek (perspektif bozulmasın)
    cd = bpy.data.cameras.new("Kamera")
    cd.lens = 135
    cd.sensor_fit = "HORIZONTAL"
    co = bpy.data.objects.new("Kamera", cd)
    sc.collection.objects.link(co)
    sc.camera = co
    e = math.radians(YUKSEKLIK_ACI)
    hedef = Vector((0, 0, Z_UST * 0.55))
    uzak = 6.5
    co.location = hedef + Vector((0, -math.cos(e), math.sin(e))) * uzak
    co.rotation_euler = (hedef - co.location).to_track_quat("-Z", "Y").to_euler()
    cd.clip_start, cd.clip_end = 0.1, 50

    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x = a.genislik
    r.resolution_y = round(a.genislik * 564 / 1400)
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "16"
    sc.cycles.device = "CPU"
    sc.cycles.samples = a.ornek
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.cycles.glossy_bounces = 6
    sc.cycles.transparent_max_bounces = 4
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    sc.view_settings.exposure = -0.7

    kalibre(sc, co, cd)
    return sc


def kalibre(sc, co, cd):
    """Kadrajı sayfadaki halka geometrisine oturt: basamak eni kadrajı doldursun, üst yüzey merkezi hedefte dursun."""
    W, H = sc.render.resolution_x, sc.render.resolution_y
    for _ in range(4):
        bpy.context.view_layer.update()
        sol = world_to_camera_view(sc, co, Vector((-R_KAIDE, 0, 0.0)))
        sag = world_to_camera_view(sc, co, Vector((R_KAIDE, 0, 0.0)))
        en = sag.x - sol.x
        cd.lens *= (1 - 2 * KENAR_PAY) / en
        bpy.context.view_layer.update()
        ust = world_to_camera_view(sc, co, Vector((0, 0, Z_UST)))
        hedef_y = 1 - UST_MERKEZ_Y
        cd.shift_y += (ust.y - hedef_y) * H / W
    bpy.context.view_layer.update()
    ust = world_to_camera_view(sc, co, Vector((0, 0, Z_UST)))
    on = world_to_camera_view(sc, co, Vector((0, -R_KAIDE, 0)))
    print(f"kalibre: mercek {cd.lens:.1f} mm, üst merkez y={(1 - ust.y) * H:.1f}px, basamak ön alt y={(1 - on.y) * H:.1f}px / {H}")


def main():
    a = arg()
    sc = kur(a)
    os.makedirs(os.path.dirname(os.path.abspath(a.cikti)), exist_ok=True)
    sc.render.filepath = a.cikti
    import time
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"render: {time.time() - t:.0f} sn -> {a.cikti}")
    if a.blend:
        bpy.ops.wm.save_as_mainfile(filepath=a.blend)


if __name__ == "__main__":
    main()
