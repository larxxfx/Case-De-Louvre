# Showroom kış dekorları (21 Aralık 2026, Emir'in notu: "bu sayfaya kış teması, kış ağaç, kar detayları").
# Kaynak: Emir'in gönderdiği kadife Noel fonu (design/reference/referans-15-kis-kadife-noel.png). Köşelerdeki çam dalları,
# fener ve hediye kümeleri kesilir: koyu kadife saydamlaşır (renk/parlaklık anahtarı), kenarlar yumuşak erir.
# Çıktı: src/assets/img/kis-sr-{sol-ust,sag-ust,sol-alt,sag-alt}.webp
import numpy as np
from PIL import Image, ImageFilter
import os
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(KOK,'design/reference/referans-15-kis-kadife-noel.png')
im=np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def kes(box, fade):
    x0,y0,x1,y1=box; c=im[y0:y1,x0:x1]; R,G,B=c[...,0],c[...,1],c[...,2]
    gr=(G+3)/(R+10); V=c.max(-1)/255
    a=np.maximum(ss(.30,.52,gr), ss(.50,.80,V))
    a=np.maximum(a, ss(.62,.9,V)*1.0)
    A=Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    a=np.asarray(A).astype(np.float32)/255
    h,w=a.shape; yy,xx=np.mgrid[0:h,0:w]; f=np.ones_like(a)
    for side,frac in fade.items():
        if side=='r': f*=ss(0,1,(w-1-xx)/(w*frac))
        if side=='l': f*=ss(0,1,xx/(w*frac))
        if side=='b': f*=ss(0,1,(h-1-yy)/(h*frac))
        if side=='t': f*=ss(0,1,yy/(h*frac))
    a=a*f
    rgba=np.dstack([c, a*255]).astype(np.uint8)
    return Image.fromarray(rgba,'RGBA')
parcalar={
 'sol-ust':((0,0,430,400),{'r':.45,'b':.45}),
 'sag-ust':((1230,0,1672,250),{'l':.45,'b':.5}),
 'sol-alt':((0,420,520,941),{'r':.30,'t':.30,'l':.14,'b':.12}),
 'sag-alt':((1180,560,1672,941),{'l':.30,'t':.30,'r':.16,'b':.12}),
}
out=os.path.join(KOK,'src/assets/img')
for n,(b,f) in parcalar.items():
    p=kes(b,f); p.save(f'{out}/kis-sr-{n}.webp', quality=80, method=6)
    print(n,p.size)
