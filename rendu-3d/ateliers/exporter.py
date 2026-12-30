"""Images calculées -> site. python exporter.py <dossier des rendus> (depuis la racine du site ; peut être relancé pendant le calcul)"""
import glob, os, re, sys
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; n = 0; PLAQUE = (0.2143, 0.7875, 0.3750, 0.5500) # plaque de `levant.py`, en part de l'image : gauche, droite, haut, bas
def ecrire(im, f, q): global n; os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=q, method=4); n += 1
def a_jour(src, f): return os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(src)
def sol(im, force=.62):
    "ombre au sol allégée, adoucie (le calcul lui laisse des bords francs), éteinte avant les bords du cadre"
    a = np.asarray(im).astype(np.float32).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y))/w; k = np.clip(d/.12, 0, 1); k = k*k*(3-2*k)
    m = (a[..., :3].max(-1) < 40) & (a[..., 3] < 247); flou = lambda v: np.asarray(Image.fromarray(v.astype(np.uint8)).filter(ImageFilter.GaussianBlur(w*.03))).astype(np.float32)
    doux = flou(np.where(m, a[..., 3], 0))/np.maximum(flou(m*255)/255, .05); a[..., 3] = np.where(m, np.clip(doux, 0, 255)*force*k, a[..., 3]); return Image.fromarray(a.astype(np.uint8))
def lisser(im):
    "contour nettoyé : en calcul léger, le bord de l'objet est moucheté"
    v = np.asarray(im).astype(np.float32); p = np.dstack([v[..., :3]*v[..., 3:]/255, v[..., 3]]).astype(np.uint8); filtre = lambda c, F, n: Image.fromarray(c).filter(F(n))
    plein = np.where((v[..., 3] > 247) & (v[..., :3].max(-1) > 40), 255, 0).astype(np.uint8); bord = np.asarray(filtre(plein, ImageFilter.MaxFilter, 5)) != np.asarray(filtre(plein, ImageFilter.MinFilter, 5))
    m = np.dstack([np.asarray(filtre(p[..., i].copy(), ImageFilter.MedianFilter, 5).filter(ImageFilter.GaussianBlur(.7))) for i in range(4)]); q = np.where(bord[..., None], m, p).astype(np.float32)
    return Image.fromarray(np.clip(np.dstack([q[..., :3]*255/np.maximum(q[..., 3:], 1), q[..., 3]]), 0, 255).astype(np.uint8))
def ouvrir(im, dos, k):
    "chawarma : le calcul réserve la garniture par une plaque aux bords droits ; on élargit cette ouverture là où aucun pain n'est rabattu dessus, et on la ferme sous le papier"
    a = np.asarray(im).copy(); w = a.shape[1]; g, d, h, b = [int(round(v*w)) for v in PLAQUE]; vide = a[..., 3] < 60; ouvert = vide[h+2:b-2, g+2:d-2]; m, v = int(w*.075), int(w*.03)
    if k >= 34: # le papier se referme : plus rien ne dépasse à gauche
        z = (slice(h-3, b+3), slice(g-3, int(w*.5))); a[z] = np.asarray(Image.alpha_composite(dos, im))[z]
    trou = np.zeros_like(vide); lignes = slice(h+2, b-2); colonnes = slice(g+2, d-2)
    if k < 34: trou[lignes, g-m:g+3] = ouvert[:, :1]
    trou[lignes, d-3:d+m] = ouvert[:, -1:]
    if k < 13: trou[h-v:h+3, colonnes] = ouvert[:1]; trou[h-v:h+3, g-m:g+3] = ouvert[0, 0]; trou[h-v:h+3, d-3:d+m] = ouvert[0, -1]
    if k < 3: trou[b-3:b+v, g-m:d+m] = True
    a[..., 3] = np.minimum(a[..., 3], 255-np.asarray(Image.fromarray((trou*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)))); return Image.fromarray(a)
def vignette(im):
    b = im.getchannel('A').point(lambda v: 255*(v > 120)).getbbox(); cx, cy = (b[0]+b[2])/2, (b[1]+b[3])/2; w = max(b[2]-b[0], (b[3]-b[1])*1.25)*1.14; return im.crop((int(cx-w/2), int(cy-w*.4), int(cx+w/2), int(cy+w*.4))).resize((250, 200), 3)
for src in sorted(glob.glob(D+'/*.png')):
    nom = os.path.basename(src)[:-4]; b = re.match(r'(?:boite|film)-(\w+)-(dos|devant)-(\d+)', nom)
    if b:
        f = f'public/film/boites/{b[1]}/{b[2]}-{b[3]}.webp'
        if not a_jour(src, f): im = Image.open(src).convert('RGBA'); im = lisser(im) if im.width < 900 else im; im = ouvrir(im, lisser(Image.open(src.replace('-devant-', '-dos-')).convert('RGBA')), int(b[3])) if nom.startswith('film') and b[2] == 'devant' else im; ecrire(sol(im) if b[2] == 'dos' else im, f, 78)
        continue
    if nom.endswith('-lots'): # les poignées : trois couleurs franches, sans perte
        fam, piece = nom[:-5].split('-', 1); f = f'src/assets/ateliers/{fam}/lots/{piece}.webp'
        if not a_jour(src, f): os.makedirs(os.path.dirname(f), exist_ok=True); Image.open(src).convert('RGB').resize((240, 240), 3).save(f, lossless=True, method=6); n += 1
        continue
    fam, piece = nom.split('-', 1); f = f'src/assets/ateliers/{fam}/{piece}.webp'
    if not a_jour(src, f): im = Image.open(src).convert('RGBA'); ecrire(im, f, 82); ecrire(vignette(im), f'src/assets/ateliers/{fam}/portions/{piece}.webp', 84)
print(n, 'images écrites')
