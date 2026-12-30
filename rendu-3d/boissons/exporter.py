"""Images calculées -> site. python exporter.py <dossier des rendus> (depuis la racine du site)"""
import glob, os, sys
from PIL import Image
import numpy as np
D, S = sys.argv[1], 'src/assets/boissons'; os.makedirs(S, exist_ok=True)
for src in sorted(glob.glob(D+'/*.png')):
    nom = os.path.basename(src)[:-4]; im = Image.open(src).convert('RGBA')
    if nom.endswith('-corps') or nom in ('surface-lisse', 'surface-mousse', 'filets', 'filets-gobelet'): a = im.getchannel('A'); g = im.convert('L'); im = Image.merge('RGBA', (g, g, g, a)) # le site y met la couleur
    elif nom in ('verre', 'verre-the', 'verre-shake', 'bol', 'gobelet', 'bouteille', 'couvercle-plat', 'couvercle-dome'): # le verre réfracte un studio noir : sur un fond clair, ses bords doivent laisser passer un peu de lumière
        t = np.asarray(im).astype(float); k = np.clip(t[..., :3].mean(-1)/95, 0, 1); t[..., 3] *= .58+.42*k*k*(3-2*k); im = Image.fromarray(t.round().astype('uint8'))
    if im.width > 640 and not nom.startswith(('tasse', 'verre', 'bol', 'gobelet', 'bouteille')): im = im.resize((640, 640), Image.LANCZOS)
    im.save(f'{S}/{nom}.webp', quality=82, method=5)
