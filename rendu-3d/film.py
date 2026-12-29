# convertit les PNG rendus en webp ordinateur (720) et mobile (460)
from PIL import Image;import glob,os,sys
import numpy as np
def ombre(im,bord=.2,force=.62):
    a=np.asarray(im).astype(np.float32).copy();h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];d=np.minimum(np.minimum(x,w-1-x)/w,(h-1-y)/h);k=np.clip(d/bord,0,1);k=k*k*(3-2*k)
    f=(a[...,:3].max(-1)<40)&(a[...,3]<247);a[...,3]*=np.where(f,force*k,1);return Image.fromarray(a.astype(np.uint8))
from concurrent.futures import ThreadPoolExecutor as T
B=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1]
def f(x):
    n=os.path.basename(x);k={'g':'gateau','p':'pizza','t':'table','c':'capacite'}[n[0]];i=round(float(n[2:-4])*192)
    im=None
    for suf,c,q in(('',720,72),('-m',460,66)):
        o=f'{D}/{k}{suf}/{i:03d}.webp'
        if os.path.exists(o) or (suf and i%(4 if n[0] in 'tc' else 2)): continue
        os.makedirs(os.path.dirname(o),exist_ok=True)
        try: im=im or ombre(Image.open(x).convert('RGBA'))
        except Exception: return
        im.resize((c,c),Image.LANCZOS).save(o,quality=q,alpha_quality=96,method=3)
with T(3) as t: list(t.map(f,glob.glob(B+'/film/*.png')))
for k in('gateau','gateau-m','pizza','pizza-m','table','table-m','capacite','capacite-m'):
    l=glob.glob(f'{D}/{k}/*');print(k,len(l),sum(map(os.path.getsize,l))//1024,'Ko')
