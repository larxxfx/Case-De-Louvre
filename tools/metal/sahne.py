# Blender (bpy 5.3, Cycles CPU) ile altın logo render'ı. katman.py'nin ürettiği katmanlar düz levhalara konur:
# her levha kendi alfasıyla kesilir, yüzey normali katmanın pah normal haritasından gelir. C levhası L'nin önünde
# (biraz yukarıda) durur: kesişimde C L'nin üstünden geçer ve L'ye yumuşak bir gölge düşer, ek çizgisi oluşmaz.
# Önden ortografik kamera, saydam arka plan. Işık: sol üst ana softbox, sağda dar kenar ışığı, önden zayıf dolgu
# ve hafif sıcak bir ortam; metal bu yüzeyleri yansıtarak açık/koyu yüzleri verir.
# Kullanım: ~/bpy-ortam/bin/python -I sahne.py <katman.npz> <cikti.png> [ornek=128] [yuzde=100]
import math, sys
import numpy as np
import bpy

NPZ, OUT = sys.argv[1], sys.argv[2]
ORNEK = int(sys.argv[3]) if len(sys.argv) > 3 else 128
YUZDE = int(sys.argv[4]) if len(sys.argv) > 4 else 100
# Varsayılanlar 28 Aralık 2026 turunda özgünle yan yana karşılaştırılarak seçildi (Standard görünüm, şampanya altın)
# 28 Aralık 2026 (emir2): özgün mat şampanya altını; pürüz yüksek (yansıma yayvan), renk soluk sarı, ışık az sıcak
ORT = {"ana": 2.2, "kenar": .3, "ust": .5, "alt": .35, "arka": .05, "taban": .04, "ana_pg": 9, "gorunum": 1, "pozlama": .4, "g": .66, "b": .36, "puruz": .32, "sicak": .5, "on": .45}
for a in sys.argv[5:]:
    k, v = a.split("=")
    if k != "yalniz": ORT[k] = float(v)
z = np.load(NPZ)
VB = z["vb"]; S = float(z["S"])
K = .01                                  # 1 logo birimi (özgün piksel) = 1 cm
katmanlar = [k for k in ("L", "C", "Y") if f"{k}_a" in z]
for a in sys.argv[5:]:
    if a.startswith("yalniz="): katmanlar = [k for k in katmanlar if k in a[7:]]   # tek harfin kendi gölgesiz tonları (SVG için)
DERIN = {"L": 0.0, "C": 0.025, "Y": -0.01}  # C, L'nin 2,5 birim önünde; yazı levhası aynı derinlikte olmasın (Cycles birini atlar)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = bool(ORT.get("gurultu_sil", 1))
sc.cycles.max_bounces = 6; sc.cycles.glossy_bounces = 4; sc.cycles.transparent_max_bounces = 8
sc.render.film_transparent = True
H, W = z["L_a"].shape
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.resolution_percentage = YUZDE
if "kx0" in ORT:   # yalnızca bir bölgeyi render et (deneme için); oranlar, y aşağıdan
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = ORT["kx0"], ORT["kx1"]
    sc.render.border_min_y, sc.render.border_max_y = ORT["ky0"], ORT["ky1"]
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.image_settings.color_depth = "16"
# görünüm 0: AgX (vurgular yumuşak kıvrılır), 1: Standard (altın daha doygun)


if ORT["gorunum"] == 1:
    sc.view_settings.view_transform = "Standard"
else:
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = ORT["pozlama"]
ww, hh = VB[2] * K, VB[3] * K            # levha boyu (m)
cx, cy = 0.0, 0.0


def levha(ad, a, n):
    img = bpy.data.images.new(ad, W, H, alpha=True, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    img.alpha_mode = "CHANNEL_PACKED"
    px = np.dstack([(n + 1) / 2, a])[::-1].astype(np.float32)   # Blender pikselleri alttan başlar
    img.pixels.foreach_set(px.ravel())
    me = bpy.data.meshes.new(ad)
    me.from_pydata([(-ww / 2, -hh / 2, 0), (ww / 2, -hh / 2, 0), (ww / 2, hh / 2, 0), (-ww / 2, hh / 2, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); 
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    ob = bpy.data.objects.new(ad, me); sc.collection.objects.link(ob)
    ob.location.z = DERIN[ad]
    m = bpy.data.materials.new(ad + "-altin")
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    bs = N["Principled BSDF"]
    tx = N.new("ShaderNodeTexImage"); tx.image = img; tx.interpolation = "Cubic"; tx.extension = "CLIP"
    nm = N.new("ShaderNodeNormalMap"); nm.space = "OBJECT"; nm.inputs["Strength"].default_value = 1.0
    Lk.new(tx.outputs["Color"], nm.inputs["Color"]); Lk.new(nm.outputs["Normal"], bs.inputs["Normal"])
    Lk.new(tx.outputs["Alpha"], bs.inputs["Alpha"])
    bs.inputs["Base Color"].default_value = (1.0, ORT.get("g", .66), ORT.get("b", .26), 1)       # sarı altın (doğrusal)
    bs.inputs["Metallic"].default_value = 1.0
    bs.inputs["Specular Tint"].default_value = (1.0, 0.86, 0.62, 1)
    # pürüz: çok hafif oynayan (fırça izi gibi yatay uzamış) gürültü; düz metal plastik görünmesin
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 4.0; nz.inputs["Detail"].default_value = 2.0
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 1.0, 1.0)
    tc = N.new("ShaderNodeTexCoord")
    Lk.new(tc.outputs["Object"], mp.inputs["Vector"]); Lk.new(mp.outputs["Vector"], nz.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = ORT["puruz"] - .03; mr.inputs["To Max"].default_value = ORT["puruz"] + .03
    Lk.new(nz.outputs["Fac"], mr.inputs["Value"]); Lk.new(mr.outputs["Result"], bs.inputs["Roughness"])
    ob.data.materials.append(m)
    return ob


for k in katmanlar:
    levha(k, z[f"{k}_a"], z[f"{k}_n"])


# Stüdyo ortamı (equirect, numpy ile): metal yüzeyler ortamı yansıtır. Pah yüzleri kamera eksenine 25-40° eğik olduğu için
# yansıyan yönler düzlemden 15-45° yüksekte bir halkaya düşer: ışık bölgeleri o halkaya konur. Sol üstte geniş ana
# softbox (açık yüzler), sağda dar kenar ışığı, üstte ince şerit; sol alt ve alt koyu (kesme altının derin yüzleri);
# kameranın arkası (sırtın üstü) orta parlaklıkta. Yön: x sağ, y yukarı (görüntüde), z kameraya doğru.
EW, EH = 2048, 1024
uu, vv = np.meshgrid((np.arange(EW) + .5) / EW, (np.arange(EH) + .5) / EH)
fi = (uu - .5) * 2 * np.pi; te = (vv - .5) * np.pi        # Blender equirect: u -> atan2(y, -x), v -> yükseklik
dx = -np.cos(te) * np.cos(fi); dy = np.cos(te) * np.sin(fi); dz = np.sin(te)
# Blender dünya ekseni: z yukarı. Bizim sahnede kamera +z'de; ortam yönünü (x, y, z) olduğu gibi kullanıyoruz.
polar = np.degrees(np.arccos(np.clip(dz, -1, 1)))         # kamera ekseninden açı
# 28 Aralık 2026: yatay eksen ters çıkıyordu (yalnızca ana ışıkla deneme: "sol üst" ışık sağa bakan yüzleri aydınlattı);
# görüntüde sağ = -dx. Böylece az 0 görüntüde sağ, 180 sol.
az = np.degrees(np.arctan2(dy, -dx))                       # 0 sağ, 90 yukarı, 180 sol

def bolge(az0, az_gen, p0, p_gen, guc):
    da = (az - az0 + 180) % 360 - 180
    return guc * np.exp(-.5 * (da / az_gen) ** 4) * np.exp(-.5 * ((polar - p0) / p_gen) ** 4)

env = (ORT["taban"] + .05 * np.clip(dy, 0, 1)) * np.ones_like(dz)            # koyu sıcak taban, yukarısı biraz açık
env = env + bolge(0, 180, 0, 26, ORT["arka"])                                   # kameranın arkası: sırt üstü orta altın
# düz yüzlerin yansıttığı bölge (kamera eksenine 0-35°): orta parlak, sol üste doğru açılır, sağ alta doğru kararır;
# mat geniş yüzler tek tonda kalmaz ama ikiye de bölünmez (özgündeki L gövdesi)
env = env + ORT.get("on", .55) * (1 + ORT.get("on_yon", .45) * np.cos(np.radians(az - 140)) * np.clip(polar / 25, 0, 1)) * np.exp(-.5 * (polar / ORT.get("on_p", 24)) ** 4)
env = env + bolge(ORT.get("ana_az", 140), ORT.get("ana_gen", 40), ORT.get("ana_p", 60), ORT.get("ana_pg", 10), ORT["ana"])                          # sol üst ana softbox
env = env + bolge(8, 10, ORT.get("kenar_p", 62), ORT.get("kenar_pg", 12), ORT["kenar"])                          # sağ dar kenar ışığı
env = env + bolge(88, 22, 70, 9, ORT["ust"])                            # üst ince şerit
env = env + bolge(-60, 30, 55, 14, ORT["alt"])                          # sağ alt yumuşak geri dönüş
env = env * (dz > -.2)                                                  # levhanın arkası karanlık
renk = np.dstack([env * 1.0, env * (1 - .07 * ORT["sicak"] / .5), env * (1 - .18 * ORT["sicak"] / .5), np.ones_like(env)])  # hafif sıcak ışık
eimg = bpy.data.images.new("ortam", EW, EH, alpha=True, float_buffer=True)
eimg.pixels.foreach_set(renk.astype(np.float32).ravel())  # satır 0 = v 0 (Blender alttan başlar)
wd = bpy.data.worlds.new("ortam"); sc.world = wd
nt = wd.node_tree
for nd in list(nt.nodes): nt.nodes.remove(nd)
et = nt.nodes.new("ShaderNodeTexEnvironment"); et.image = eimg; et.interpolation = "Cubic"
bg = nt.nodes.new("ShaderNodeBackground"); bg.inputs["Strength"].default_value = 1.0
out = nt.nodes.new("ShaderNodeOutputWorld")
nt.links.new(et.outputs["Color"], bg.inputs["Color"]); nt.links.new(bg.outputs[0], out.inputs[0])

cam_d = bpy.data.cameras.new("kamera"); cam_d.type = "ORTHO"; cam_d.ortho_scale = max(ww, hh)
cam_d.sensor_fit = "AUTO"; cam_d.clip_end = 100
cam = bpy.data.objects.new("kamera", cam_d); sc.collection.objects.link(cam)
cam.location = (cx, cy, 10); sc.camera = cam

import time
t0 = time.time()
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("render", OUT, W * YUZDE // 100, H * YUZDE // 100, f"{time.time() - t0:.1f}s")
