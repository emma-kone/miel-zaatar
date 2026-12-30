"""Images calculées -> site. python exporter.py <dossier des rendus> (à lancer depuis la racine du site ; peut être relancé pendant le calcul)"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; FILM = 'public/film/crepe'; PORT = 'src/assets/crepe/portions'; os.makedirs(PORT, exist_ok=True)
ETALES = ('nutella', 'lotus', 'confiture', 'beurre', 'fromage', 'mozzarella', 'cheddar', 'chevre'); POSES = ('banane', 'fraise', 'miel', 'jambon', 'champignon', 'poulet')
def lire(c, k): f = f'{D}/{c}-{k:03d}.png'; return Image.open(f).convert('RGBA') if os.path.exists(f) else None
def bords(im, force=.62):
    "ombre au sol allégée, éteinte avant les bords du cadre"
    a = np.asarray(im).astype(np.float32).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y))/w; k = np.clip(d/.09, 0, 1); k = k*k*(3-2*k)
    a[..., 3] *= np.where((a[..., :3].max(-1) < 40) & (a[..., 3] < 247), force*k, 1); return Image.fromarray(a.astype(np.uint8))
def ombre(im, zone):
    "ombre portée des morceaux, seulement là où la crêpe est encore à plat"
    al = im.getchannel('A'); o = Image.new('L', im.size); o.paste(al, (4, 5)); o = np.asarray(o.filter(ImageFilter.GaussianBlur(4))).astype(np.float32)*.5
    if zone: o *= np.asarray(zone.getchannel('A').filter(ImageFilter.MaxFilter(5)))/255
    f = Image.new('RGBA', im.size, (38, 14, 6, 0)); f.putalpha(Image.fromarray(o.astype(np.uint8))); return Image.alpha_composite(f, im)
def coefficients(vers, depuis):
    "projection qui ramène chaque pixel de l'image k à sa place dans l'image 0"
    M, V = [], []
    for (x, y), (u, v) in zip(vers, depuis): M += [[x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]]; V += [u, v]
    return np.linalg.solve(np.array(M), np.array(V))
REP = json.load(open(f'{D}/reperes.json')); G = REP.pop('_glisse'); json.dump(REP, open('src/constants/crepe-reperes.json', 'w')); n = 0
def ecrire(im, c, k): global n; os.makedirs(f'{FILM}/{c}', exist_ok=True); im.save(f'{FILM}/{c}/{k:03d}.webp', quality=82 if k == 0 else 74, method=4); n += 1
def fait(c, k, *src):
    "déjà exporté, et rien de plus récent à la source"
    f = f'{FILM}/{c}/{k:03d}.webp'; return os.path.exists(f) and all(not os.path.exists(x) or os.path.getmtime(x) < os.path.getmtime(f) for x in (f'{D}/{x}.png' for x in src))
for k in range(56):
    if fait('crepe', k, f'crepe-{k:03d}'): continue
    im = lire('crepe', k)
    if im: ecrire(bords(im), 'crepe', k)
for c in (*ETALES, *POSES):
    reste = [k for k in range(1, 25) if not fait(c, k, f'{c}-000', f'masque-{k:03d}')]; im = lire(c, 0)
    if not im or not reste: continue
    im = ombre(im, lire('masque', 0)) if c in (*POSES, 'chevre') else im; ecrire(im, c, 0)
    a = np.asarray(im).astype(np.float32); al = a[..., 3:]/255; pre = [Image.fromarray(x) for x in np.concatenate([a[..., :3]*al, a[..., 3:]], -1).transpose(2, 0, 1)]
    for k in reste:
        m = lire('masque', k)
        if not m: continue
        t = np.stack([np.asarray(x.transform(im.size, Image.PERSPECTIVE, coefficients(G[k], G[0]), Image.BICUBIC)) for x in pre], -1); q = np.clip(t[..., 3:], 0, 255); rgb = t[..., :3]/np.maximum(q/255, 1e-3)
        q = q*np.asarray(m.getchannel('A'))[..., None]/255; ecrire(Image.fromarray(np.clip(np.concatenate([rgb, q], -1), 0, 255).astype(np.uint8)), c, k)
def fondu(im):
    "l'ombre s'éteint en ovale autour du tas"
    a = np.asarray(im).astype(np.float32).copy(); b = im.getchannel('A').point(lambda v: 255*(v > 200)).getbbox(); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; r = np.hypot((x-(b[0]+b[2])/2)/(b[2]-b[0]), (y-(b[1]+b[3])/2)/(b[3]-b[1])); k = np.clip((.62-r)/.2, 0, 1)
    a[..., 3] *= np.where((a[..., :3].max(-1) < 40) & (a[..., 3] < 247), .6*k, 1); return Image.fromarray(a.astype(np.uint8))
def vignette(im, nom):
    b = im.getchannel('A').point(lambda v: 255*(v > 200)).getbbox(); cx, cy = (b[0]+b[2])/2, (b[1]+b[3])/2; w = max(b[2]-b[0], (b[3]-b[1])*1.25)*1.12; im.crop((int(cx-w/2), int(cy-w*.4), int(cx+w/2), int(cy+w*.4))).resize((250, 200), 3).save(f'{PORT}/{nom}.webp', quality=84)
for c in ('banane', 'fraise'):
    if os.path.exists(f'{D}/portion-{c}.png'): vignette(fondu(Image.open(f'{D}/portion-{c}.png').convert('RGBA')), c)
base = lire('crepe', 0)
for c in (*ETALES, 'miel'):
    e = lire(c, 0)
    if base and e: vignette(Image.alpha_composite(bords(base, 0), e), c)
print(n, 'images,', sum(os.path.getsize(f) for f in glob.glob(FILM+'/*/*.webp'))//1024, 'Ko')
