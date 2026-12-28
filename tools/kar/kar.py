"""Giriş ekranı karı (Blender, Cycles/CPU): üç derinlikte yağan kar, siyah zemin üzerinde. Sayfada fotoğrafın üstüne
mix-blend-mode:screen ile biner (Safari saydam VP9 oynatmadığı için saydam video değil; siyahın üstüne "screen" hiçbir şey eklemez).

Kesintisiz döngü: her tanenin yeri zamanın periyodik işlevidir. Tane kendi dikey dolanım boyunda (H) aşağı düşer ve sarar;
hızı v = k·H / SURE (k tam sayı), yana salınım ve rüzgâr da SURE içinde tam devir yapar. Böylece SURE saniyedeki kare
ilk kareyle birebir aynıdır. Hareket bulanıklığı "velocity" özniteliğinden gelir (analitik hız): sarma anında tanenin
yeri sıçrasa da hızı sıçramaz, ekranı boydan boya kesen iz çıkmaz.

Tek "ana" kadraj (1600×1480) render edilir; yatay video (1600×1000) ve dikey video (900×1600) ondan kesilir. Ön katmandaki
birkaç büyük tane alan derinliğiyle zaten bulanık olduğu için yarım çözünürlükte ve gürültü gidermeyle ayrı çizilir,
kodlarken arka katmana eklenir (ışık yayan tanelerde toplama doğrudur).

Kullanım:
  ~/bpy-ortam/bin/python -I tools/kar/kar.py render <kare-klasörü> [ilk] [son]
  python3 tools/kar/kar.py kodla <kare-klasörü> <çıktı-klasörü>      (ffmpeg: mp4 + webm, yatay ve dikey)
  python3 tools/kar/kar.py onizle <kare-klasörü> <foto.jpg> <kare> <yatay|dikey> <çıktı.png>
"""
import math, os, subprocess, sys

FPS, SURE = 24, 12                 # 12 sn, 288 kare
N = FPS * SURE
EN, BOY = 1600, 1480               # ana kadraj; yatay ve dikey ondan kesilir
TW = 0.5                           # yatay yarı görüş açısının tanjantı (36 mm sensör, 36 mm mercek)
TH = TW * BOY / EN
ODAK, FSTOP = 15.0, 1.2            # odak uzakta: arkadaki küçük taneler keskin, öndekiler iri ve bulanık
RENK = (1.0, 0.975, 0.94)          # beyazdan bir tık sıcak: fotoğrafın altın ışığıyla çatışmasın
ORNEK_ARKA, ORNEK_ON = 14, 40


def dunya():
    """Tanelerin değişmeyen değişkenleri (sabit tohum: her çalıştırmada aynı kar)."""
    import numpy as np
    r = np.random.default_rng(2026)
    katmanlar = [  # ad, sayı, derinlik aralığı, yarıçap (m), parlaklık, hız çarpanı, salınım genliği (m)
        ("uzak", 1100, (14.0, 30.0), (0.011, 0.019), (0.45, 0.80), 1.00, (0.04, 0.10)),
        ("orta", 300, (4.0, 9.0), (0.007, 0.012), (0.70, 1.00), 0.95, (0.03, 0.08)),
        ("yakin", 11, (0.75, 1.7), (0.005, 0.008), (2.2, 3.2), 0.85, (0.015, 0.04)),
    ]
    out = {}
    for ad, n, (d0, d1), (r0, r1), (e0, e1), hc, (a0, a1) in katmanlar:
        d = np.sqrt(r.uniform(d0 * d0, d1 * d1, n))           # derinlikte hacme göre dağılım (uzakta daha çok)
        kenar = 1.18                                           # kadraj dışında pay: sarma ekranda görünmez
        W = 2 * TW * d * kenar
        Hmin = 2 * TH * d * kenar + 0.4 * (1 if ad == "yakin" else 0)
        hedef = r.uniform(0.75, 1.25, n) * hc                 # ~1 m/s: gerçek kar düşüş hızı
        k = np.maximum(1, np.floor(hedef * SURE / Hmin))
        H = hedef * SURE / k
        H = np.maximum(H, Hmin); v = k * H / SURE
        x0 = r.uniform(-0.5, 0.5, n) * W
        z0 = r.uniform(0, 1, n) * H
        m = r.integers(3, 9, n)                                # salınım frekansı: SURE içinde m tam devir (0,25–0,7 Hz)
        out[ad] = dict(d=d, H=H, v=v, x0=x0, z0=z0, alt=-TH * d * kenar - 0.2 * (ad == "yakin"),
                       rad=r.uniform(r0, r1, n), e=r.uniform(e0, e1, n),
                       A=r.uniform(a0, a1, n), m=m, faz=r.uniform(0, 2 * math.pi, n),
                       B=r.uniform(0.2, 0.5, n), faz2=r.uniform(0, 2 * math.pi, n))
    return out


def ruzgar(t):
    """Ortak rüzgâr (m ve m/s): sıfır ortalamalı birkaç tam devirli dalga, ara sıra hafif bir esinti."""
    w = 2 * math.pi / SURE
    x = 0.22 * math.sin(w * t + 0.4) + 0.10 * math.sin(2 * w * t + 2.1) + 0.05 * math.sin(5 * w * t + 0.7)
    vx = 0.22 * w * math.cos(w * t + 0.4) + 0.10 * 2 * w * math.cos(2 * w * t + 2.1) + 0.05 * 5 * w * math.cos(5 * w * t + 0.7)
    return x, vx


def konum(p, t):
    """Kare zamanı t'de konum ve hız. Kamera +Y'ye bakar; X yatay, Z dikey."""
    import numpy as np
    w = 2 * math.pi / SURE
    rx, rvx = ruzgar(t)
    ac = w * p["m"] * t + p["faz"]
    x = p["x0"] + p["A"] * np.sin(ac) + rx
    vx = p["A"] * w * p["m"] * np.cos(ac) + rvx
    # dikey: dolanım boyunda düşüş + salınımın yarı genliğinde iki kat hızlı çırpınma
    z = p["alt"] + np.mod(p["z0"] - p["v"] * t, p["H"]) + p["B"] * p["A"] * np.sin(2 * ac + p["faz2"])
    vz = -p["v"] + p["B"] * p["A"] * 2 * w * p["m"] * np.cos(2 * ac + p["faz2"])
    pos = np.stack([x, p["d"], z], 1).astype(np.float32)
    vel = np.stack([vx, np.zeros_like(vx), vz], 1).astype(np.float32)
    return pos, vel


def render(klasor, ilk, son):
    import bpy, numpy as np, time
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"
    sc.cycles.use_animated_seed = False                     # aynı gürültü deseni her karede: titreme yok, video küçük
    sc.cycles.max_bounces = 0
    sc.render.threads_mode = "FIXED"; sc.render.threads = os.cpu_count()
    sc.render.use_persistent_data = True
    sc.render.fps = FPS; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5   # 180° perde
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_depth = "16"
    sc.render.image_settings.color_mode = "RGB"
    sc.world = bpy.data.worlds.new("Siyah")
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    cam = bpy.data.cameras.new("Kamera"); cam.sensor_width = 36; cam.sensor_fit = "HORIZONTAL"; cam.lens = 18 / TW
    cam.dof.use_dof = True; cam.dof.focus_distance = ODAK; cam.dof.aperture_fstop = FSTOP; cam.dof.aperture_blades = 0
    co = bpy.data.objects.new("Kamera", cam); sc.collection.objects.link(co)
    co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co

    mat = bpy.data.materials.new("Kar"); nt = mat.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "parlak"; at.attribute_type = "GEOMETRY"
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*RENK, 1)
    nt.links.new(at.outputs["Fac"], em.inputs["Strength"])
    cik = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], cik.inputs["Surface"])

    D = dunya()
    gruplar = {"arka": [D["uzak"], D["orta"]], "on": [D["yakin"]]}
    birlesik = {}
    obje = {}
    for g, ps in gruplar.items():
        birlesik[g] = {k: np.concatenate([np.broadcast_to(p[k], p["d"].shape) for p in ps]) for k in ps[0]}
        n = len(birlesik[g]["d"])
        pc = bpy.data.pointclouds.new(g); pc.resize(n)
        rad = pc.attributes.get("radius") or pc.attributes.new("radius", "FLOAT", "POINT")
        rad.data.foreach_set("value", birlesik[g]["rad"].astype(np.float32))
        pc.attributes.new("parlak", "FLOAT", "POINT").data.foreach_set("value", birlesik[g]["e"].astype(np.float32))
        pc.attributes.new("velocity", "FLOAT_VECTOR", "POINT")
        pc.materials.append(mat)
        ob = bpy.data.objects.new(g, pc); sc.collection.objects.link(ob); obje[g] = ob

    gecis = {"arka": (100, ORNEK_ARKA, False), "on": (50, ORNEK_ON, True)}
    os.makedirs(klasor, exist_ok=True)
    for f in range(ilk, son + 1):
        t0 = time.time(); t = f / FPS
        for g, ob in obje.items():
            pos, vel = konum(birlesik[g], t)
            ob.data.attributes["position"].data.foreach_set("vector", pos.ravel())
            ob.data.attributes["velocity"].data.foreach_set("vector", vel.ravel())
            ob.data.update_tag()
        for g, (yuzde, ornek, temizle) in gecis.items():
            for h, ob in obje.items(): ob.hide_render = h != g
            sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = EN, BOY, yuzde
            sc.cycles.samples = ornek; sc.cycles.use_denoising = temizle
            sc.render.filepath = os.path.join(klasor, g, f"{f:04d}.png")
            t1 = time.time(); bpy.ops.render.render(write_still=True); print(g, f"{time.time() - t1:.1f}", flush=True)
        print(f"kare {f}: {time.time() - t0:.1f} sn", flush=True)


# Kesimler (ana kadraj 1600×1480 içinde): yatay ortadan 1600×1000; dikey ortadan 832×1480 → 900×1600
KESIM = {"1600": ("crop=1600:1000:0:240", "1600:1000"), "900": ("crop=832:1480:384:0,scale=900:1600:flags=lanczos", "900:1600")}
# Siyahın üstündeki çok sönük gürültüyü sıfıra indir (screen'de pus gibi görünmesin, video küçülsün)
SIYAH = "lutrgb=r='clip((val-3)*255/252,0,255)':g='clip((val-3)*255/252,0,255)':b='clip((val-3)*255/252,0,255)'"


def suzgec(ad):
    kes, _ = KESIM[ad]
    return (f"[0:v]format=gbrp[a];[1:v]scale={EN}:{BOY}:flags=bicubic,format=gbrp[b];"
            f"[a][b]blend=all_mode=addition,{SIYAH},{kes},format=yuv420p[v]")


def kodla(klasor, cikti):
    os.makedirs(cikti, exist_ok=True)
    girdi = ["-framerate", str(FPS), "-i", os.path.join(klasor, "arka", "%04d.png"),
             "-framerate", str(FPS), "-i", os.path.join(klasor, "on", "%04d.png")]
    # Boy hedefi: her dosya 1,2 MB altı. "-tune grain" boyu ikiye katlıyordu; zayıf blok giderme küçük taneleri koruyor.
    crf = {"1600": (32, 49), "900": (32, 47)}
    for ad in KESIM:
        x264, vp9 = crf[ad]
        ortak = ["ffmpeg", "-y", "-loglevel", "error", *girdi, "-filter_complex", suzgec(ad), "-map", "[v]", "-frames:v", str(N), "-an"]
        subprocess.run([*ortak, "-c:v", "libx264", "-preset", "veryslow", "-crf", str(x264), "-x264-params", "deblock=-1,-1",
                        "-profile:v", "high", "-g", str(N), "-movflags", "+faststart", "-color_range", "tv",
                        os.path.join(cikti, f"giris-kar-{ad}.mp4")], check=True)
        subprocess.run([*ortak, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", str(vp9), "-row-mt", "1", "-deadline", "good",
                        "-cpu-used", "1", "-g", str(N), os.path.join(cikti, f"giris-kar-{ad}.webm")], check=True)
        for uz in ("mp4", "webm"):
            yol = os.path.join(cikti, f"giris-kar-{ad}.{uz}"); print(yol, round(os.path.getsize(yol) / 1024), "KB")


def onizle(klasor, foto, kare, yon, cikti):
    """Bir kareyi fotoğrafın üstüne screen ile bindirir (sayfadaki görünümün aynısı): 1 - (1-a)(1-b)."""
    ad = "1600" if yon == "yatay" else "900"
    _, boy = KESIM[ad]
    kar = f"/tmp/kar-onizle-{os.getpid()}.png"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-start_number", str(kare), "-i", os.path.join(klasor, "arka", "%04d.png"),
                    "-start_number", str(kare), "-i", os.path.join(klasor, "on", "%04d.png"), "-filter_complex",
                    suzgec(ad).replace(",format=yuv420p", ",format=rgb24"), "-map", "[v]", "-frames:v", "1", kar], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", foto, "-i", kar, "-filter_complex",
                    f"[0:v]scale={boy}:force_original_aspect_ratio=increase,crop={boy},format=gbrp[f];[1:v]format=gbrp[k];"
                    "[f][k]blend=all_mode=screen,format=rgb24", "-frames:v", "1", cikti], check=True)
    os.remove(kar)


if __name__ == "__main__":
    a = sys.argv[sys.argv.index(__file__) + 1:] if __file__ in sys.argv else sys.argv[1:]
    if a[0] == "render":
        render(a[1], int(a[2]) if len(a) > 2 else 0, int(a[3]) if len(a) > 3 else N - 1)
    elif a[0] == "kodla":
        kodla(a[1], a[2])
    elif a[0] == "onizle":
        onizle(a[1], a[2], int(a[3]), a[4], a[5])
