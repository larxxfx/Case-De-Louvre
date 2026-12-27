"""Atölye vitrini (Blender, bpy 5.3, Cycles/CPU).

Ürünün gerçek kesimi (Shopier fotoğrafından ayrılmış, pikselleri değişmemiş) travertin bir rafa konur:
- Kesimin siluetinden, kameradan bakınca siluetle birebir örtüşen bir "gölge gövdesi" kurulur: her sütunun alt
  ucu rafta, üst ucu siluetin üstünde. Gövde kameraya görünmez; yalnızca rafa gölge düşürür ve parlak rafta yansır
  (yansımada ürünün kendi pikselleri kullanılır).
- Render'ın üstüne kesim birebir yapıştırılır (birlestir.py). Ürün yeniden çizilmez, rengi ve dokusu değişmez.
Kullanım: ~/bpy-ortam/bin/python -I vitrin.py <kesim.png> <çıktı-taban> [boy] [örnek]
"""
import json, math, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".claude", "skills", "blender-studyo", "scripts"))
import studyo as s

kesim, cikti = sys.argv[1], sys.argv[2]
BOY = int(sys.argv[3]) if len(sys.argv) > 3 else 600
ORNEK = int(sys.argv[4]) if len(sys.argv) > 4 else 48
ELEV, LENS, MESAFE = math.radians(26), 70, 0.62
HEDEF_G, HEDEF_Y = 0.60, 0.72
ZEMIN = sys.argv[5] if len(sys.argv) > 5 else "#BFB2A0"            # ürün kadrajın %64'ü genişlikte, alt ucu yüksekliğin %70'inde

s.temiz_sahne()
s.render_ayar(BOY, BOY, ORNEK, gorunum="AgX - Medium Contrast")
sc = bpy.context.scene
sc.cycles.max_bounces = 6

# --- kamera (sabit): hedef nokta rafta, orijinde
cd = bpy.data.cameras.new("Kamera"); cd.lens = LENS
cam = bpy.data.objects.new("Kamera", cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = Vector((0, -math.cos(ELEV), math.sin(ELEV))) * MESAFE + Vector((0, 0.06, 0.06))
s._bak(cam, (0, 0.06, 0.06))
cd.dof.use_dof = True; cd.dof.focus_distance = MESAFE; cd.dof.aperture_fstop = 2.8
bpy.context.view_layer.update()

# --- kesimin render karesindeki yeri
img = bpy.data.images.load(kesim)
iw, ih = img.size
a = np.array(img.pixels[:], dtype=np.float32).reshape(ih, iw, 4)[::-1, :, 3]   # üst satır 0
gx = HEDEF_G * BOY / iw
kh = ih * gx
if kh > 0.58 * BOY:
    gx *= 0.58 * BOY / kh; kh = ih * gx
kw = iw * gx
x0 = (BOY - kw) / 2
y1 = HEDEF_Y * BOY + (kh * 0.08)           # kesimin alt kenarı
y0 = y1 - kh

def isin(px, py):
    """Render pikseli (px, py; üst-sol 0) için kamera ışını: (başlangıç, yön)."""
    fr = cd.view_frame(scene=sc)                 # kamera uzayında 4 köşe
    xs = [v.x for v in fr]; ys = [v.y for v in fr]; z = fr[0].z
    u, v = px / BOY, 1 - py / BOY
    p = Vector((min(xs) + u * (max(xs) - min(xs)), min(ys) + v * (max(ys) - min(ys)), z))
    w = cam.matrix_world
    o = w.translation.copy()
    return o, (w @ p - o).normalized()

def rafta(px, py):
    o, d = isin(px, py)
    t = -o.z / d.z
    return o + d * t

# --- gölge gövdesi: siluetin her sütunu için alt ucu rafta duran dikey şerit + derinlik
SUT = 140
on, arka, uv_on = [], [], []
DERIN = 0.028
for i in range(SUT + 1):
    cx = min(iw - 1, int(i / SUT * (iw - 1)))
    col = np.where(a[:, max(0, cx - 1):cx + 2].max(axis=1) > 0.5)[0]
    if len(col) == 0:
        continue
    t, b = col.min(), col.max()
    px = x0 + (cx + .5) * gx
    B = rafta(px, y0 + (b + .5) * gx)
    # üst nokta: B'nin üstündeki dikey çizgi ile üst piksel ışınının en yakın noktası
    o, d = isin(px, y0 + (t + .5) * gx)
    up = Vector((0, 0, 1)); w0 = o - B
    aa, bb, cc, dd, ee = d.dot(d), d.dot(up), up.dot(up), d.dot(w0), up.dot(w0)
    den = aa * cc - bb * bb
    sz = (aa * ee - bb * dd) / den if abs(den) > 1e-9 else 0
    T = B + up * max(sz, 0.002)
    on.append((B, T)); uv_on.append((cx / (iw - 1), b / (ih - 1), t / (ih - 1)))
me = bpy.data.meshes.new("Govde"); bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
geri = Vector((0, 1, 0)) * max(DERIN, 0.012)
vb = [(bm.verts.new(B), bm.verts.new(T), bm.verts.new(B + geri), bm.verts.new(T + geri)) for B, T in on]
for k in range(len(vb) - 1):
    for (i0, i1) in ((0, 1), (2, 3), (1, 3)):
        f = bm.faces.new((vb[k][i0], vb[k + 1][i0], vb[k + 1][i1], vb[k][i1]))
        u0, u1 = uv_on[k][0], uv_on[k + 1][0]
        for lp, (uu, vv) in zip(f.loops, ((u0, 1 - uv_on[k][1]), (u1, 1 - uv_on[k + 1][1]), (u1, 1 - uv_on[k + 1][2]), (u0, 1 - uv_on[k][2]))):
            lp[uvl].uv = (uu, vv)
bm.to_mesh(me); bm.free()
govde = bpy.data.objects.new("Govde", me); sc.collection.objects.link(govde)
gm = bpy.data.materials.new("Govde"); nt = gm.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
out = nt.nodes.new("ShaderNodeOutputMaterial")
tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = img; tx.extension = "EXTEND"
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = 1.0
nt.links.new(tx.outputs["Color"], em.inputs["Color"])
dif = nt.nodes.new("ShaderNodeBsdfDiffuse"); dif.inputs["Color"].default_value = (0.03, 0.02, 0.02, 1)
lp = nt.nodes.new("ShaderNodeLightPath"); mx = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(lp.outputs["Is Glossy Ray"], mx.inputs["Fac"]); nt.links.new(dif.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
trn = nt.nodes.new("ShaderNodeBsdfTransparent"); mxa = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(tx.outputs["Alpha"], mxa.inputs["Fac"]); nt.links.new(trn.outputs[0], mxa.inputs[1]); nt.links.new(mx.outputs[0], mxa.inputs[2])
nt.links.new(mxa.outputs[0], out.inputs["Surface"])
govde.data.materials.append(gm)
govde.visible_camera = False

# --- travertin raf (ince gözenek, yumuşak bulut; çizgili desen yok)
def travertin():
    m = bpy.data.materials.new("Travertin"); nt = m.node_tree; b = s._bsdf(m)
    co = nt.nodes.new("ShaderNodeTexCoord")
    bulut = nt.nodes.new("ShaderNodeTexNoise"); bulut.inputs["Scale"].default_value = 6.0; bulut.inputs["Detail"].default_value = 6
    bulut.inputs["Roughness"].default_value = .55
    goz = nt.nodes.new("ShaderNodeTexVoronoi"); goz.inputs["Scale"].default_value = 180; goz.feature = "SMOOTH_F1"
    nt.links.new(co.outputs["Object"], bulut.inputs["Vector"]); nt.links.new(co.outputs["Object"], goz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = s.renk("#B39B76"); ramp.color_ramp.elements[0].position = .38
    ramp.color_ramp.elements[1].color = s.renk("#E2D3B8"); ramp.color_ramp.elements[1].position = .66
    nt.links.new(bulut.outputs["Fac"], ramp.inputs["Fac"])
    pr = nt.nodes.new("ShaderNodeMapRange"); pr.inputs["From Min"].default_value = 0; pr.inputs["From Max"].default_value = .06
    nt.links.new(goz.outputs["Distance"], pr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = .5
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"]); nt.links.new(pr.outputs["Result"], mix.inputs["B"])
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1
    nt.links.new(pr.outputs["Result"], inv.inputs[1])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .25; bu.inputs["Distance"].default_value = .0004
    nt.links.new(inv.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = .38
    b.inputs["Coat Weight"].default_value = .35; b.inputs["Coat Roughness"].default_value = .18
    return m
# köşesiz stüdyo fonu (ufuk çizgisi yok): önde düz zemin, arkada yumuşak kavisle yükselen duvar
yol = [(-1.2, 0.0), (0.20, 0.0)] + [(0.20 + 0.25 * math.sin(a), 0.25 - 0.25 * math.cos(a)) for a in (math.pi / 2 * k / 24 for k in range(1, 25))] + [(0.45, 1.2)]
vv = [(sx * 1.5, py, pz) for py, pz in yol for sx in (-1, 1)]
ff = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(yol) - 1)]
me2 = bpy.data.meshes.new("Fon"); me2.from_pydata(vv, [], ff); me2.update()
fon = bpy.data.objects.new("Fon", me2); sc.collection.objects.link(fon)
for pg in me2.polygons: pg.use_smooth = True
s.ata(fon, s.malzeme("Fon", ZEMIN, puruz=.55, puruz_oynama=.06, kabartma=.03, olcek=400, **{"Coat Weight": .45, "Coat Roughness": .10}))

# --- ışık: soldan büyük softbox, tepeden yumuşak dolgu, arkadan ince altın kenar, rafta ışık havuzu
w = sc.world; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = s.renk("#2A120F"); bg.inputs["Strength"].default_value = .03
def alan(ad, konum, boy, guc, renk_hex, hedef=(0, 0.02, 0.02), en=None):
    d = bpy.data.lights.new(ad, "AREA"); d.shape = "RECTANGLE"; d.size = boy; d.size_y = en or boy
    d.energy = guc; d.color = s.renk(renk_hex)[:3]
    o = bpy.data.objects.new(ad, d); o.location = konum; sc.collection.objects.link(o); s._bak(o, hedef); return o
alan("Ana", (-0.22, -0.26, 0.46), .22, 1.3, "#FFF1E0")
alan("Tepe", (0.02, 0.02, 0.36), .16, 0.6, "#FFF4EA")
alan("Kenar", (0.34, 0.32, 0.20), .08, 0.7, "#FFCF8A", en=.40)
sp = bpy.data.lights.new("Havuz", "SPOT"); sp.energy = 34; sp.spot_size = math.radians(30); sp.spot_blend = 1.0
sp.color = s.renk("#FFD8A8")[:3]; sp.shadow_soft_size = .10
so = bpy.data.objects.new("Havuz", sp); so.location = (-0.18, -0.20, 0.70); sc.collection.objects.link(so); s._bak(so, (0.02, 0.06, 0.03))

r = s.render(cikti + ".png")
json.dump({"kutu": [x0 / BOY, y0 / BOY, (x0 + kw) / BOY, (y0 + kh) / BOY], **{k: r[k] for k in ("parlaklik", "kontrast", "uyari")}},
          open(cikti + ".json", "w"))
print({k: r[k] for k in ("parlaklik", "kontrast", "uyari")})
