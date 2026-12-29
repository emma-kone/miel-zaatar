"""Convertit les rendus au format du site, dans pour-le-site/ (mêmes noms et tailles que les fichiers remplacés)."""
from PIL import Image
import glob, os, sys
import numpy as np
B = os.path.dirname(os.path.abspath(__file__)); D = B+'/pour-le-site'; n = os.path.basename
def ombre(im, bord, force):
    a = np.asarray(im.convert('RGBA')).astype(np.float32).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w-1-x)/w, np.minimum(y, h-1-y)/h); k = np.clip(d/bord, 0, 1); k = k*k*(3-2*k)
    al = a[..., 3]/255; f = np.where((a[..., :3].max(-1) < 40) & (al < .97), force*k, 1); a[..., 3] *= f; return Image.fromarray(a.astype(np.uint8))
def ronde(im):
    """Ombre qui s'éteint en cercle : aucun bord carré ne se voit sur un fond coloré."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; r = np.hypot(x/w-.5, y/h-.5); k = np.clip((.5-r)/.045, 0, 1); k = k*k*(3-2*k)
    a[..., 3] *= np.where((a[..., :3].max(-1) < 40) & (a[..., 3] < 247), .55*k, 1); return Image.fromarray(a.astype(np.uint8))
def ecrire(im, chemin, q=80): os.makedirs(os.path.dirname(chemin), exist_ok=True); im.save(chemin, quality=q, method=4)
A = D+'/src/assets'
for f in glob.glob(B+'/dessus/bases/*.png'): ecrire(ronde(Image.open(f)), f'{A}/pizza/bases/{n(f)[:-4]}.webp')
for f in glob.glob(B+'/dessus/portions/*.png'):
    t = Image.open(f).convert('RGBA'); b = t.getchannel('A').point(lambda v: 255*(v > 200)).getbbox(); cx, cy = (b[0]+b[2])/2, (b[1]+b[3])/2; w = max(b[2]-b[0], (b[3]-b[1])*1.25)*1.4
    ecrire(ombre(t.crop((int(cx-w/2), int(cy-w*.4), int(cx+w/2), int(cy+w*.4))), .2, .6).resize((250, 200), 3), f'{A}/pizza/portions/{n(f)[:-8]}.webp', 82)
for g in {n(f)[:-6] for f in glob.glob(B+'/dessus/morceaux/*.png')}:
    a = Image.new('RGBA', (630, 210))
    for i in range(3): a.paste(ombre(Image.open(f'{B}/dessus/morceaux/{g}-{i}.png'), .14, .6).resize((210, 210), 3), (i*210, 0))
    ecrire(a, f'{A}/pizza/morceaux/{g}.webp')
for f in glob.glob(B+'/dessus/pizzas/*.png'):
    r = f'{B}/retouche/{n(f)}'; p = ronde(Image.open(r if os.path.exists(r) else f)); ecrire(p.resize((640, 640), 3), f'{A}/pizza/entieres/{n(f)[:-4]}.webp')
    fond = Image.new('RGB', p.size, (243, 227, 214)); fond.paste(p, (0, 0), p); ecrire(fond.resize((320, 320), 3), f'{A}/vignettes/{n(f)[:-4]}.webp', 78)
for r, _, l in os.walk(D):
    if l: print(os.path.relpath(r, D), len(l), sum(os.path.getsize(r+'/'+x) for x in l)//1024, 'Ko')
