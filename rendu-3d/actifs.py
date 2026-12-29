from PIL import Image;import glob,os,sys,numpy as np
B=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1]
def ombre(im,bord,force):
    "adoucit l'ombre portée et l'éteint avant le bord de l'image"
    a=np.asarray(im.convert('RGBA')).astype(np.float32).copy();h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];d=np.minimum(np.minimum(x,w-1-x)/w,np.minimum(y,h-1-y)/h);k=np.clip(d/bord,0,1);k=k*k*(3-2*k)
    al=a[...,3]/255;sombre=a[...,:3].max(-1)<40;f=np.where(sombre&(al<.97),force*k,np.where(al<.97,1,1));a[...,3]*=f;return Image.fromarray(a.astype(np.uint8))
for f in glob.glob(B+'/d/base*.png'): ombre(Image.open(f),.05,.55).resize((820,820),3).save(f'{D}/bases/{os.path.basename(f)[:-4]}.webp',quality=80,method=3)
for f in glob.glob(B+'/d/*-tas.png'):
    n=os.path.basename(f)[:-8]
    if n in('basilic','tomate','creme'): continue
    a=Image.new('RGBA',(630,210))
    for i in range(3): a.paste(ombre(Image.open(f'{B}/d/{n}-{i}.png'),.14,.7).resize((210,210),3),(i*210,0))
    a.save(f'{D}/morceaux/{n}.webp',quality=80,method=3)
    t=Image.open(f).convert('RGBA');b=t.getchannel('A').point(lambda v:255*(v>200)).getbbox();cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2;w=max(b[2]-b[0],(b[3]-b[1])*1.25)*1.4;ombre(t.crop((int(cx-w/2),int(cy-w*.4),int(cx+w/2),int(cy+w*.4))),.2,.7).resize((250,200),3).save(f'{D}/portions/{n}.webp',quality=82,method=3)
