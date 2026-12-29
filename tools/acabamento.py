# Textura de tinta, fatiado, fita e corte final dos adesivos da SUB 018
import sys,glob,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,map_coordinates,distance_transform_edt as edt
src,dst=sys.argv[1:3];rng=np.random.default_rng(18)
def noise(h,w,s):
    n=G(rng.standard_normal((h,w)),s);return n/n.std()
def ink(a):
    h,w=a.shape[:2];al=a[...,3].astype(float)
    d=edt(al>128);edge=np.clip((d-5+noise(h,w,3)*3)/2,0,1)                  # borda irregular
    m=np.clip((noise(h,w,2.2)+.9*noise(h,w,55)+2.75)*4,0,1)                  # respingos agrupados
    X,Y=np.meshgrid(np.arange(w)/w-.72,np.arange(h)/h-.27);u=(X+Y)/2**.5;v=(X-Y)/2**.5
    patch=np.exp(-(v/.13)**2-(u/.045)**2);s=np.clip((noise(h,w,3.2)+3.0-4.3*patch)*3,0,1)  # pincelada seca
    a[...,3]=np.minimum(al,255*edge*m*s);return a
def slices(a):
    h,w=a.shape[:2];ys=np.where(a[...,3].any(1))[0];o=a.astype(float);Y,X=np.mgrid[:h,:w].astype(float)
    dx=np.zeros(h);y=np.arange(h)
    for c in (.25,.74):
        t=(y-(ys[0]+c*(ys[-1]-ys[0])))/(h*.032);dx+=np.exp(-t**2)*np.sin(t*2.6+.5)*62
    f=o[...,3];f=map_coordinates(f,[Y,X+dx[:,None]],order=1);a[...,:3]=255;a[...,3]=f;return a
def tape():
    w,h=1500,430;Y,X=np.mgrid[:h,:w].astype(float);cy=h/2;L,R=70,w-70
    zig=lambda s:18*np.abs(((np.arange(h)+s)/27)%2-1)+noise(1,h,6)[0]*4
    m=(np.abs(Y-cy)<150)&(X>L+zig(0)[:,None])&(X<R-zig(9)[:,None])
    H=np.zeros((h,w))
    for _ in range(26):
        x0,y0=rng.uniform(120,w-120),rng.uniform(70,h-70);an=rng.uniform(-1.15,-.35);l=rng.uniform(60,230);u=(X-x0)*np.cos(an)+(Y-y0)*np.sin(an);v=-(X-x0)*np.sin(an)+(Y-y0)*np.cos(an)+.0011*u*u
        H+=rng.uniform(.5,1.2)*np.exp(-(v/rng.uniform(4,9))**2-(u/l)**4)
    H=G(H,1.2)*7+noise(h,w,30)*3;gy,gx=np.gradient(H);s=np.clip(1-.42*(gx+gy),.62,1.5)
    c=np.array([214,250,0.]);rgb=np.where(s[...,None]<=1,c*s[...,None],c+(255-c)*np.clip(s-1,0,.55)[...,None]*1.3)
    a=np.dstack([np.clip(rgb,0,255),G(m.astype(float),.8)*255]).astype(np.uint8)
    return np.asarray(Image.fromarray(a).rotate(14,Image.BICUBIC,expand=True)).copy()
for f in sorted(glob.glob(src+'/sub018-*.png')):
    n=os.path.basename(f)[7:-4];a=np.asarray(Image.open(f).convert('RGBA')).copy()
    if n.startswith('asterisco'):a=ink(a)
    if n=='ate-de-manha':a=slices(a)
    if n=='fita':a=tape()
    if n=='logo-preto':                                                       # contorno branco para aparecer em foto escura
        o=np.clip(22.5-edt(a[...,3]<128),0,1);b=np.full_like(a,255);b[...,3]=(o*255).astype(np.uint8);a=np.asarray(Image.alpha_composite(Image.fromarray(b),Image.fromarray(a))).copy()
    a[a[...,3]<3]=0;im=Image.fromarray(a);x0,y0,x1,y1=im.getbbox()
    im=im.crop((x0,y0,x1,y1));q=Image.new('RGBA',(im.width+12,im.height+12));q.paste(im,(6,6));q.save(os.path.join(dst,os.path.basename(f)),optimize=True)
