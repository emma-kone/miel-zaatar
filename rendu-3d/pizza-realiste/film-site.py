"""Convertit film/p_*.png en WebP transparents pour rendu-3d/video.sh du site (720 px), avec les deux images fixes mobiles (460 px). Reprend où il s'est arrêté."""
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import glob, os
import numpy as np
D = 'pour-le-site/film'; os.makedirs(D+'/pizza', exist_ok=True); os.makedirs(D+'/pizza-m', exist_ok=True)
def ombre(im, bord=.2, force=.62):
    """Mêmes réglages que rendu-3d/film.py : l'ombre s'éteint avant les bords de l'image."""
    a = np.asarray(im).astype(np.float32).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w-1-x)/w, (h-1-y)/h); k = np.clip(d/bord, 0, 1); k = k*k*(3-2*k)
    a[..., 3] *= np.where((a[..., :3].max(-1) < 40) & (a[..., 3] < 247), force*k, 1); return Image.fromarray(a.astype(np.uint8))
def f(x):
    i = round(float(os.path.basename(x)[2:-4])*192); o = f'{D}/pizza/{i:03d}.webp'
    if os.path.exists(o): return
    try: im = ombre(Image.open(x).convert('RGBA'))
    except OSError: return  # image en cours d'écriture
    im.save(o, quality=92, alpha_quality=100, method=3)
    if i in (0, 192): im.resize((460, 460), 3).save(f'{D}/pizza-m/{i:03d}.webp', quality=80, method=4)
with ThreadPoolExecutor(3) as t: list(t.map(f, glob.glob('film/p_*.png')))
print(len(os.listdir(D+'/pizza')), 'images')
