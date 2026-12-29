# Aplica o contorno branco de adesivo recortado, apara as bordas e salva PNG RGBA
import sys,glob,os
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
src,dst=sys.argv[1:3];R=27
for f in sorted(glob.glob(src+'/*.png')):
    im=Image.open(f).convert('RGBA');a=np.asarray(im)[...,3]
    d=edt(a<128);o=np.clip(R+.5-d,0,1)
    base=np.full(a.shape+(4,),255,np.uint8);base[...,3]=(o*255).astype(np.uint8)
    r=Image.alpha_composite(Image.fromarray(base),im)
    x0,y0,x1,y1=r.getbbox();r=r.crop((max(0,x0-6),max(0,y0-6),x1+6,y1+6))
    r.save(os.path.join(dst,os.path.basename(f)),optimize=True)
