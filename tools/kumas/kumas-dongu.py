"""Yaşayan kumaş döngüsü (Blender, Cycles/CPU): sahibin bordo kadife fotoğrafı, ince bölünmüş bir örtüye
UV ile serilir; iki katman gürültü, bir çember üzerinde dolaşan boş nesnelerle örtüyü kıvırır. Çember tam
bir tur attığında döngü başa döner: dikiş görünmez. Kamera dik ve ortografik: kadraj fotoğrafla aynıdır.
Kullanım: ~/bpy-ortam/bin/python -I kumas.py <kadife.jpg> <çıktı-klasörü> <en> <kare-sayısı> [ilk] [son] [örnek]
"""
import math, os, sys
import bpy
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".claude", "skills", "blender-studyo", "scripts"))
sys.path.insert(0, "/home/claude/case-de-louvre/.claude/skills/blender-studyo/scripts")
import studyo as s

foto, cikti, EN, N = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ILK = int(sys.argv[5]) if len(sys.argv) > 5 else 0
SON = int(sys.argv[6]) if len(sys.argv) > 6 else N - 1
ORNEK = int(sys.argv[7]) if len(sys.argv) > 7 else 1
KAZANC, PARLA, KAYMA = 3.0, 1.1, 0.35

s.temiz_sahne()
s.render_ayar(EN, EN // 2, ORNEK, gorunum="AgX - Base Contrast")
sc = bpy.context.scene
sc.cycles.max_bounces = 3
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"

bpy.ops.mesh.primitive_grid_add(x_subdivisions=360, y_subdivisions=180, size=1)
ortu = bpy.context.object; ortu.scale = (2.12, 1.06, 1)
bpy.ops.object.transform_apply(scale=True)
for p in ortu.data.polygons: p.use_smooth = True

YORUNGE = []
def katman(ad, boy, guc, yaricap, faz):
    t = bpy.data.textures.new(ad, "CLOUDS"); t.noise_scale = boy; t.noise_depth = 0; t.noise_basis = "BLENDER_ORIGINAL"
    e = bpy.data.objects.new(ad, None); sc.collection.objects.link(e)
    YORUNGE.append((e, yaricap, faz))
    for yon, kat in (("NORMAL", 1.0), ("X", KAYMA), ("Y", KAYMA * .6)):   # yükseklik + fotoğrafı hafifçe akıtan yana kayma
        m = ortu.modifiers.new(ad + yon, "DISPLACE"); m.texture = t; m.strength = guc * kat; m.mid_level = .5
        m.direction = yon; m.texture_coords = "OBJECT"; m.texture_coords_object = e
    return e
# döngü: dairesel yörünge, kare k'de açı 2πk/N → k = N ile k = 0 aynı
katman("Buyuk", 0.80, 0.090, 0.30, 0.0)
katman("Orta", 0.38, 0.020, 0.14, 1.7)

# Gölgelendirme (ışık hesabı olmadan, gürültüsüz): fotoğraf × eğik ışık çarpanı + kıvrım sırtlarında sıcak parlama.
# Düz yüzeyde çarpan 1'dir: kumaşın rengi ve parlaklığı fotoğrafla aynı kalır, yalnızca kıvrımlar ışık alıp gölgelenir.
mat = bpy.data.materials.new("Kadife"); nt = mat.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
out = nt.nodes.new("ShaderNodeOutputMaterial")
tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(foto); tx.extension = "EXTEND"
geo = nt.nodes.new("ShaderNodeNewGeometry")
L = (-0.42, 0.36, 0.83); n0 = sum(x * x for x in L) ** .5; L = tuple(x / n0 for x in L)
dot = nt.nodes.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; dot.inputs[1].default_value = L
nt.links.new(geo.outputs["Normal"], dot.inputs[0])
# düz yüzeyde dot = L.z; çarpan = 1 + KAZANC * (dot - L.z)
fark = nt.nodes.new("ShaderNodeMath"); fark.operation = "SUBTRACT"; fark.inputs[1].default_value = L[2]
nt.links.new(dot.outputs["Value"], fark.inputs[0])
kaz = nt.nodes.new("ShaderNodeMath"); kaz.operation = "MULTIPLY_ADD"; kaz.inputs[1].default_value = KAZANC; kaz.inputs[2].default_value = 1.0
nt.links.new(fark.outputs[0], kaz.inputs[0])
kis = nt.nodes.new("ShaderNodeMath"); kis.operation = "MAXIMUM"; kis.inputs[1].default_value = .35
nt.links.new(kaz.outputs[0], kis.inputs[0])
carp = nt.nodes.new("ShaderNodeMix"); carp.data_type = "RGBA"; carp.blend_type = "MULTIPLY"; carp.inputs["Factor"].default_value = 1
nt.links.new(tx.outputs["Color"], carp.inputs["A"])
cev = nt.nodes.new("ShaderNodeCombineColor"); [nt.links.new(kis.outputs[0], cev.inputs[k]) for k in range(3)]
nt.links.new(cev.outputs[0], carp.inputs["B"])
# sırt parlaması: ışığa bakan kıvrım sırtı (dot büyük) + fotoğrafın parlak yerleri, sıcak altın
srt = nt.nodes.new("ShaderNodeMapRange"); srt.inputs["From Min"].default_value = L[2] + .02; srt.inputs["From Max"].default_value = L[2] + .16
nt.links.new(dot.outputs["Value"], srt.inputs["Value"])
alt = nt.nodes.new("ShaderNodeMix"); alt.data_type = "RGBA"; alt.blend_type = "ADD"
nt.links.new(srt.outputs["Result"], alt.inputs["Factor"])
nt.links.new(carp.outputs["Result"], alt.inputs["A"])
pf = nt.nodes.new("ShaderNodeMix"); pf.data_type = "RGBA"; pf.blend_type = "MULTIPLY"; pf.inputs["Factor"].default_value = 1
nt.links.new(tx.outputs["Color"], pf.inputs["A"]); pf.inputs["B"].default_value = (PARLA * 1.0, PARLA * .78, PARLA * .55, 1)
nt.links.new(pf.outputs["Result"], alt.inputs["B"])
em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(alt.outputs["Result"], em.inputs["Color"])
nt.links.new(em.outputs[0], out.inputs["Surface"])
s.ata(ortu, mat)
w = sc.world; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs["Strength"].default_value = 0
sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False
sc.cycles.pixel_filter_type = "BLACKMAN_HARRIS"; sc.render.filter_size = 1.5

cd = bpy.data.cameras.new("Kamera"); cd.type = "ORTHO"; cd.ortho_scale = 2.0
cam = bpy.data.objects.new("Kamera", cd); cam.location = (0, 0, 3); sc.collection.objects.link(cam); sc.camera = cam
sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
os.makedirs(cikti, exist_ok=True)
for k in range(ILK, SON + 1):
    for e, r, f in YORUNGE:                      # kare k: çember üzerinde 2πk/N açısı; k = N, k = 0 ile aynı yer
        a = 2 * math.pi * k / N + f
        e.location = (r * math.cos(a), r * math.sin(a), 0)
    bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(cikti, f"{k:04d}.jpg")
    bpy.ops.render.render(write_still=True)
print("bitti", ILK, SON)
