"""Giriş ekranı: kapının ışığında havada asılı duran sıcak toz (Blender, Cycles/CPU), siyah zemin üzerinde kare döngü.
Sayfada kapının önüne, sahnenin içinde (görselle birlikte ölçeklenir) mix-blend-mode:screen ile biner; siyah hiçbir şey eklemez.

Neden böyle: kar ekranın tamamında yağar, toz yalnızca kapının ışık konisinde görünür. Kapıdan uzaklaştıkça ışık azaldığı için
kodlarken her kare yumuşak bir ışık haritasıyla çarpılır (kenarda sıfır): videonun kare sınırı sayfada hiç görünmez.
Taneler gerçek toz gibi neredeyse yerinde, yavaşça dolanır (net yükselme yok) ve ışığı yakaladıkça kısa parlar.
Her şey 12 saniyenin tam devirleriyle çalışır: kare 288, kare 0 ile birebir aynı, döngü kesintisiz.
Odak 2,8 m'de, f/0.45: öndeki ve arkadaki taneler yumuşak benek, birkaçı keskin.

Kullanım:
  ~/bpy-ortam/bin/python -I tools/giris/toz.py render <kare-klasörü> [ilk] [son]
  python3 tools/giris/toz.py kodla <kare-klasörü> <çıktı-klasörü>     (mp4 + webm, 600×600)
"""
import math, os, subprocess, sys

FPS, SURE = 24, 12
N = FPS * SURE
EN = BOY = 600
TW = 0.5
ODAK, FSTOP = 2.8, 0.45
RENK = (1.0, 0.74, 0.44)  # kapı içindeki avize ışığının rengi (fotoğraftaki camdan ölçülen sıcaklık)


def dunya():
    import numpy as np
    r = np.random.default_rng(1128)
    n = 90
    d = r.uniform(0.9, 6.0, n)
    W = 2 * TW * d
    x0 = r.uniform(-0.48, 0.48, n) * W
    z0 = r.uniform(-0.48, 0.48, n) * W
    return dict(d=d, x0=x0, z0=z0,
                rad=r.uniform(0.0016, 0.0042, n) * (d / ODAK) ** 0.5,
                e=r.uniform(0.6, 1.6, n),
                Ax=r.uniform(0.03, 0.12, n) * d / ODAK, Az=r.uniform(0.02, 0.08, n) * d / ODAK,
                mx=r.integers(1, 3, n), mz=r.integers(1, 3, n),
                fx=r.uniform(0, 2 * math.pi, n), fz=r.uniform(0, 2 * math.pi, n),
                # parıltı: tane döndükçe ışığı yakalar; m tam devir, keskin tepe (kuvvet), her tanede farklı
                mg=r.integers(1, 4, n), fg=r.uniform(0, 2 * math.pi, n), kg=r.uniform(3, 9, n))


def durum(p, t):
    import numpy as np
    w = 2 * math.pi / SURE
    x = p["x0"] + p["Ax"] * np.sin(w * p["mx"] * t + p["fx"]) + 0.4 * p["Ax"] * np.sin(w * 3 * t + p["fz"])
    z = p["z0"] + p["Az"] * np.sin(w * p["mz"] * t + p["fz"]) + 0.02 * np.sin(w * t)
    g = 0.5 + 0.5 * np.sin(w * p["mg"] * t + p["fg"])
    parlak = p["e"] * (0.25 + 1.6 * g ** p["kg"])
    pos = np.stack([x, p["d"], z], 1).astype(np.float32)
    return pos, parlak.astype(np.float32)


def render(klasor, ilk, son):
    import bpy, numpy as np, time
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
    sc.cycles.use_animated_seed = False
    sc.cycles.max_bounces = 0; sc.cycles.samples = 160; sc.cycles.use_denoising = True  # benekler pürüzsüz olsun
    sc.render.threads_mode = "FIXED"; sc.render.threads = os.cpu_count()
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = EN, BOY, 100
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_depth = "16"
    sc.render.image_settings.color_mode = "RGB"
    sc.world = bpy.data.worlds.new("Siyah")
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    cam = bpy.data.cameras.new("Kamera"); cam.sensor_width = 36; cam.sensor_fit = "HORIZONTAL"; cam.lens = 18 / TW
    cam.dof.use_dof = True; cam.dof.focus_distance = ODAK; cam.dof.aperture_fstop = FSTOP; cam.dof.aperture_blades = 0
    co = bpy.data.objects.new("Kamera", cam); sc.collection.objects.link(co)
    co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    mat = bpy.data.materials.new("Toz"); nt = mat.node_tree
    for nd in list(nt.nodes): nt.nodes.remove(nd)
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "parlak"; at.attribute_type = "GEOMETRY"
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*RENK, 1)
    nt.links.new(at.outputs["Fac"], em.inputs["Strength"])
    cik = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], cik.inputs["Surface"])
    p = dunya(); n = len(p["d"])
    pc = bpy.data.pointclouds.new("toz"); pc.resize(n)
    rad = pc.attributes.get("radius") or pc.attributes.new("radius", "FLOAT", "POINT")
    rad.data.foreach_set("value", p["rad"].astype(np.float32))
    pc.attributes.new("parlak", "FLOAT", "POINT")
    pc.materials.append(mat)
    ob = bpy.data.objects.new("toz", pc); sc.collection.objects.link(ob)
    os.makedirs(klasor, exist_ok=True)
    for f in range(ilk, son + 1):
        t0 = time.time()
        pos, parlak = durum(p, f / FPS)
        pc.attributes["position"].data.foreach_set("vector", pos.ravel())
        pc.attributes["parlak"].data.foreach_set("value", parlak)
        pc.update_tag()
        sc.render.filepath = os.path.join(klasor, f"{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"kare {f}: {time.time() - t0:.1f} sn", flush=True)


def isik_haritasi():
    """Kapının ışık konisi: altta (eşik ve basamaklar) ve ortada güçlü, kenarlara doğru yumuşakça sıfır."""
    import numpy as np
    y, x = np.mgrid[0:BOY, 0:EN] / np.array([BOY, EN])[:, None, None]
    dx = (x - 0.5) / 0.42; dy = (y - 0.58) / 0.46
    r = np.sqrt(dx * dx + dy * dy)
    m = np.clip(1 - r, 0, 1) ** 1.6
    return m


def kodla(klasor, cikti):
    import numpy as np
    from PIL import Image
    os.makedirs(cikti, exist_ok=True)
    m = isik_haritasi()[..., None]
    gecici = os.path.join(klasor, "kod"); os.makedirs(gecici, exist_ok=True)
    for f in range(N):
        a = np.asarray(Image.open(os.path.join(klasor, f"{f:04d}.png"))).astype(np.float32)
        a = a / (65535.0 if a.max() > 255 else 255.0)
        a = np.clip(a * m * 2.4 - 0.006, 0, 1)  # siyahın üstündeki sönük gürültü sıfıra (screen'de pus olmasın)
        Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(os.path.join(gecici, f"{f:04d}.png"))
    girdi = ["-framerate", str(FPS), "-i", os.path.join(gecici, "%04d.png")]
    ortak = ["ffmpeg", "-y", "-loglevel", "error", *girdi, "-vf", "format=yuv420p", "-frames:v", str(N), "-an"]
    mp4 = os.path.join(cikti, "giris-toz-600.mp4"); webm = os.path.join(cikti, "giris-toz-600.webm")
    subprocess.run([*ortak, "-c:v", "libx264", "-preset", "veryslow", "-crf", "19", "-profile:v", "high", "-g", str(N),
                    "-movflags", "+faststart", "-color_range", "tv", mp4], check=True)
    subprocess.run([*ortak, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-row-mt", "1", "-deadline", "good",
                    "-cpu-used", "1", "-g", str(N), webm], check=True)
    for yol in (mp4, webm): print(yol, round(os.path.getsize(yol) / 1024), "KB")


if __name__ == "__main__":
    a = sys.argv[sys.argv.index(__file__) + 1:] if __file__ in sys.argv else sys.argv[1:]
    if a[0] == "render":
        render(a[1], int(a[2]) if len(a) > 2 else 0, int(a[3]) if len(a) > 3 else N - 1)
    elif a[0] == "kodla":
        kodla(a[1], a[2])
