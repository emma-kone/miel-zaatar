# fabrique fromage.png, fromage-relief.png et croute.png depuis des photos CC0 : grandes pièces irrégulières, tournées, fondues
from PIL import Image;import numpy as np,os,sys
B=os.path.dirname(os.path.abspath(__file__));P=sys.argv[1]
def lin(a): a=a/255.;return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def flou(a,r):
    if a.ndim==3: return np.stack([flou(a[...,i],r) for i in range(a.shape[2])],-1)
    p=int(r*3);b=np.pad(a,p,mode='reflect') if p<min(a.shape) else np.pad(a,p,mode='symmetric');fy,fx=np.fft.fftfreq(b.shape[0])[:,None],np.fft.rfftfreq(b.shape[1]);return np.fft.irfft2(np.fft.rfft2(b)*np.exp(-2*(np.pi*r)**2*(fx**2+fy**2)),b.shape)[p:-p,p:-p]
def pieces(src,H,W,pas,seed,fondu):
    q=np.random.default_rng(seed);out=np.zeros((H,W,3));pl=[(y,x) for y in range(0,H+pas,pas) for x in range(0,W+pas,pas)];pl=pl+[pl[i] for i in q.permutation(len(pl))[:len(pl)//2]]
    for k in q.permutation(len(pl)) if 0 else range(len(pl)):
        cy,cx=np.array(pl[k])+q.uniform(-.3,.3,2)*pas;s=src[k%len(src)];h,w=s.shape[:2];r=pas*.95
        if cy-r>=H-1 or cx-r>=W-1 or cy+r<1 or cx+r<1: continue
        y,x=np.mgrid[max(0,int(cy-r)):min(H,int(cy+r)),max(0,int(cx-r)):min(W,int(cx+r))]
        if not y.size: continue
        dy,dx=y-cy,x-cx;a=np.arctan2(dy,dx);ph=q.uniform(0,6.3,5);b=r*(.82+sum(.045*np.sin((i+2)*a+ph[i]) for i in range(4)));m=np.clip((b-np.hypot(dx,dy))/fondu,0,1);m=m*m*(3-2*m)
        t=q.uniform(0,6.3);ct,st=np.cos(t),np.sin(t);oy,ox=h/2+q.uniform(-.5,.5)*max(0,h-2*r),w/2+q.uniform(-.5,.5)*max(0,w-2*r)
        def refl(u,n): u=np.abs(u)%(2*n-2);return np.where(u>n-1,2*n-2-u,u)
        u=refl(oy+ct*dy-st*dx,h);v=refl(ox+st*dy+ct*dx,w);i,j=np.minimum(u.astype(int),h-2),np.minimum(v.astype(int),w-2);f,g=(u-i)[...,None],(v-j)[...,None]
        c=(s[i,j]*(1-g)+s[i,j+1]*g)*(1-f)+(s[i+1,j]*(1-g)+s[i+1,j+1]*g)*f;z=out[y.min():y.max()+1,x.min():x.max()+1]
        z[:]=np.where(z.sum(-1,keepdims=True)==0,c,z*(1-m[...,None])+c*m[...,None])
    return out
def zone(f,b,cible):
    a=np.asarray(Image.open(f'{P}/{f}.jpg').crop(b),float);n=np.percentile(a,62,axis=(0,1));bas=flou(a,55);a=a*(1+.6*(bas.mean((0,1))/bas-1));return np.clip(a*(np.array(cible)/n),0,255)
C=(246,220,155)
s=[zone('p69',b,C) for b in((1035,410,1395,633),(1316,840,1646,1090),(605,1165,870,1486),(1250,1200,1450,1360),(1316,826,1600,1101))]
f=pieces(s,1400,1400,150,8,34);Image.fromarray(f.clip(0,255).astype(np.uint8)).save(B+'/fromage.png')
L=f.mean(-1);h=np.clip(.45+(flou(L,40)-flou(L,7))/150*.8+(flou(L,1.2)-flou(L,5))/90*.35,0,1);Image.fromarray((h*255).astype(np.uint8)).save(B+'/fromage-relief.png')
a=lin(np.asarray(Image.open(P+'/p81.jpg').crop((1000,1752,1400,1862)),float));d=(a/flou(a,20)).clip(.45,1.7);g=d.mean(-1,keepdims=True);d=g+(d-g)*.5
c=pieces([d],900,1400,58,5,16);Image.fromarray((c/c.mean((0,1))*127).clip(0,255).astype(np.uint8)).save(B+'/croute.png')
