"""Burger, gaufre, manakish, glace et leurs emballages. Chaque ingrédient est une image transparente que le site empile ; chaque boîte est une courte suite d'images en deux couches, derrière et devant le produit.
blender -b -P scene.py -- <sortie absolue> <largeur> <échantillons> <famille[:nom,nom]> ...
familles : burger | gaufre | manakish | glace (ingrédients)   boite-pizza | boite-burger | boite-gaufre (images 0 à 11, ou boite-pizza:0,11)
Caméra sans perspective : monter un objet de h dans la scène revient à décaler son image de h*sin(inclinaison)."""
import sys, os
ICI_A = os.path.dirname(os.path.abspath(__file__)); AR = sys.argv[sys.argv.index('--')+1:]; CR = os.path.join(ICI_A, '..', 'crepe')
# matières, bruit, garnitures et carton viennent de la crêpe, qui les tient elle-même de la pizza
sys.argv = sys.argv[:sys.argv.index('--')+1]+[AR[0], AR[1], AR[2], 'crepe']; __file__ = CR+'/scene.py'; src_c = open(__file__, encoding='utf8').read()
exec(compile(src_c[:src_c.index('# ---------- lumière, caméra')], 'crepe.py', 'exec'))
SORTIE, LARG, SPP = AR[0], int(AR[1]), int(AR[2]); IMAGES_B = 12
#           inclinaison, largeur de scène couverte par l'image, hauteur gardée libre au-dessus (couvercle ouvert) ; mêmes valeurs dans src/constants/emballages.ts
VUES = {'burger': (64, 3.0), 'gaufre': (40, 3.0), 'manakish': (0, 3.36), 'glace': (66, 3.4), 'boite-pizza': (38, 6.0, 1.4), 'boite-burger': (64, 5.3, 1.75), 'boite-gaufre': (40, 5.2, 1.25)}

# ---------- outils ----------
def ech(L, s, x=0, y=0, z=0, rz=0, rx=0, ry=0):
    M_ = Matrix.Translation((x, y, z))@Matrix.Rotation(rz, 4, 'Z')@Matrix.Rotation(rx, 4, 'X')@Matrix.Rotation(ry, 4, 'Y')@Matrix.Scale(s, 4)
    for o in L: o.matrix_world = M_
    return L
def tour_(nom, m, r, z, coul, rough=.5, bruit=(0, 1), bord=(0, 1), k=0, na=420):
    "surface de révolution le long du profil (r, z), au contour et au relief irréguliers"
    a = np.linspace(0, TAU, na); Rr, A_ = np.meshgrid(np.asarray(r, float), a, indexing='ij'); Z = np.broadcast_to(np.asarray(z, float)[:, None], Rr.shape); ca, sa = np.cos(A_), np.sin(A_); rr = Rr*(1+bord[0]*vn(ca, sa, k+3, bord[1])); x, y = rr*ca, rr*sa
    d = bruit[0]*fbm(x, y, Z+k, bruit[1], 5); dr = np.gradient(np.asarray(r, float)); dz = np.gradient(np.asarray(z, float)); l_ = np.hypot(dr, dz)+1e-9; nr, nz = (dz/l_)[:, None], (-dr/l_)[:, None]
    x, y, Z = x+nr*d*ca, y+nr*d*sa, Z+nz*d; c, ro = coul(x, y, Z, d/max(bruit[0], 1e-6)); return obj(nom, np.stack([x, y, Z], -1), faces(*x.shape)[:, ::-1], m.m, dict(col=np.clip(c, .003, 1)**1.3, rough=np.clip(ro+0*x, .05, .95)))
def coussin(R_, h, e=.45, n=150, bas=0):
    "profil d'un palet aux bords arrondis, du dessous vers le dessus"
    p = np.linspace(-PI/2, PI/2, n); s_ = np.sign(np.sin(p))*np.abs(np.sin(p))**e; return R_*np.maximum(np.cos(p), 0)**e, bas+h/2*(1+s_)
def col_(x, c): return np.zeros(x.shape+(3,), np.float32)+np.array(c, np.float32)
def peau(nom, coat=.2, sss=.15, r=(1, .5, .25), bump=((40, .3, .012), (120, .25, .005)), **k): m = Mat(nom, Coat_Weight=coat, Coat_Roughness=.15, **k).sss(sss, r, .05); m.attr('col', 'Base Color', 'Color'); m.attr('rough', 'Roughness'); return m.bump(list(bump))

# ---------- burger ----------
mPain = peau('pain', .22, .12, bump=((22, .12, .012), (90, .12, .004))); mGras = peau('grille', .25, .06, bump=((30, .6, .03), (90, .5, .012))); mFro = peau('cheddar', .2, .3, (1, .5, .15), ((9, .08, .02),)); mFeu = peau('feuille', .3, .25, (.5, 1, .2), ((25, .4, .02), (70, .25, .006))); mSau = peau('sauce', .8, .1, bump=((12, .1, .01),)); mOeuf = peau('oeuf', .5, .3, (1, .8, .5), ((18, .15, .012),)); mSes = Mat('sesame', (.80, .60, .33), Roughness=.45).sss(.2, (1, .7, .4), .02)
def mie(x, y, z, n): c = col_(x, (.80, .57, .28)); return mixc(c, .5+.6*fbm(x, y, z, 14, 4), (.88, .70, .42))
def pain_bas():
    r, z = coussin(1.0, .32, .5)
    def c(x, y, z, n): q_ = np.hypot(x, y); k = mixc(mie(x, y, z, n), ss(.30, .20, z), (.52, .21, .045)); k = mixc(k, ss(.12, .0, z)*.6, (.36, .12, .022)); return mixc(k, ss(.5, .9, fbm(x, y, z+5, 7, 4)+.3)*ss(.29, .31, z)*.8, (.48, .19, .05)), .5
    return [tour_('pain', mPain, r, z, c, bruit=(.012, 6), bord=(.012, 2))]
def pain_haut():
    p = np.linspace(0, PI/2, 170); r = np.concatenate([np.linspace(.001, .93, 40), .93+.07*np.sin(np.linspace(0, PI/2, 14)), 1.0*np.cos(p[1:])**.72]); z = np.concatenate([0*np.linspace(0, 1, 40), .09*(1-np.cos(np.linspace(0, PI/2, 14))), .09+.60*np.sin(p[1:])**.95]); r[-1] = .001
    def c(x, y, z, n): k = col_(x, (.60, .26, .055)); k = mixc(k, ss(.12, .55, z), (.46, .155, .026)); k = mixc(k, ss(.0, .8, fbm(x, y, z, 2.6, 4))*.55, (.34, .095, .015)); k = mixc(k, ss(.16, .03, z)*.9, (.80, .55, .25)); return k, .27+.07*n
    L = [tour_('dome', mPain, r, z, c, bruit=(.014, 2.6), bord=(.012, 2))]; g = np.random.default_rng(6)
    for k in range(170):
        t = math.acos(1-.80*g.random()); a = g.uniform(0, TAU); rr = math.sin(t)**.72; h = .09+.60*max(0, math.cos(t))**.95; x, y = rr*math.cos(a), rr*math.sin(a)
        if any(math.hypot(x-o.location.x, y-o.location.y)+abs(h-o.location.z) < .085 for o in L[1:]): continue
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1, location=(x, y, h+.012)); o = bpy.context.object; o.scale = (.036, .021, .013); n_ = Vector((x*.75, y*.75, max(.12, math.cos(t)))).normalized(); o.rotation_euler = (n_.to_track_quat('Z', 'Y')@Matrix.Rotation(g.uniform(0, PI), 3, 'Z').to_quaternion()).to_euler(); o.data.materials.append(mSes.m); bpy.ops.object.shade_smooth(); L.append(o)
    return L
def steak():
    r, z = coussin(1.03, .27, .55)
    def c(x, y, z, n): f = fbm(x, y, z, 17, 4); k = mixc(col_(x, (.135, .048, .020)), .5+.7*f, (.24, .10, .046)); return mixc(k, ss(.1, .8, -n+.3*f)*.8, (.038, .013, .007)), .40+.13*f
    return [tour_('steak', mGras, r, z, c, bruit=(.050, 7), bord=(.03, 3), k=4)]
def pane(R_, h, k, base, cuit, carre=False):
    r, z = coussin(R_, h, .6)
    def c(x, y, z, n): f = fbm(x, y, z+k, 20, 4); q_ = mixc(col_(x, base), .45+.6*f, cuit); q_ = mixc(q_, ss(.2, .9, n)*.45, (.74, .44, .15)); return mixc(q_, ss(.1, .9, -n)*.75, (.24, .075, .014)), .50+.12*f
    return [tour_('pane', mGras, r, z, c, bruit=(.062, 6.5), bord=(.07, 2.2), k=k)]
def poisson():
    L = pane(1.0, .26, 31, (.60, .29, .07), (.70, .38, .11)); me = L[0].data; V = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); a = np.arctan2(V[:, 1], V[:, 0]); f = rectR(a+.5, .98, .80, 3.6); V[:, :2] *= f[:, None]; me.vertices.foreach_set('co', V.ravel()); return L
def cheddar():
    u = np.linspace(-1, 1, 260); X, Y = np.meshgrid(u*.93, u*.93, indexing='ij'); rot = .62; x, y = X*math.cos(rot)-Y*math.sin(rot), X*math.sin(rot)+Y*math.cos(rot); q_ = np.hypot(x, y); lib = np.maximum(q_-.93, 0); z = -.95*lib**1.15+.010*vn(x, y, 5, 2.4); t = np.where(q_ > .96, (.96+.42*lib)/np.maximum(q_, .01), 1); x, y = x*t, y*t
    c = mixc(col_(x, (.88, .42, .035)), .5+.4*vn(x, y, 2, 3), (.93, .50, .06)); o = obj('cheddar', np.stack([x, y, z+.02], -1), faces(260, 260), mFro.m, dict(col=c, rough=.27+0*x)); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .034; s_.offset = 0; return [o]
def tranche_tomate(x, y, g):
    def co(u, v, r, a, k):
        no = fbm(u, v, k, 18, 4); lo = np.abs(((a*3/PI+.15*no) % 1)-.5); c = aplat(u.shape, (.62, .050, .020)); c = mixc(c, .5+.6*no, (.74, .11, .045)); ge = ss(.10, .22, lo)*ss(.28, .40, r)*ss(.82, .72, r); c = mixc(c, ge*.85, (.70, .17, .035)); gr = ge*ss(.50, .66, vn(u, v, k+9, 60)); c = mixc(c, gr*.9, (.86, .62, .24)); return mixc(c, ss(.93, .985, r), (.46, .012, .008)), .16+.12*no
    return [galette('tomate', mFra, x, y, g.uniform(0, TAU), lambda a: .165*(1+.03*np.cos(5*a)), .026, co, g, enf=0, exp=16)]
def tomates():
    g = np.random.default_rng(3); L = []
    for k, (x, y) in enumerate(((-.50, -.22), (.46, -.30), (.02, .46))): L += ech(tranche_tomate(0, 0, g), 3.35, x, y, .02+.03*(k % 2), 0, .05*(k-1), .06*(1-k))
    return L
def laitue():
    a = np.linspace(0, TAU, 1100); u = np.linspace(.02, 1, 120); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); R_ = 1.16*(1+.07*vn(ca, sa, 3, 2.6)+.025*vn(ca, sa, 9, 14)); am = ss(.50, 1, U)
    z = am*(.085*np.sin(A_*17+3*vn(ca, sa, 4, 2))+.05*np.sin(A_*37+4*vn(ca, sa, 8, 3))+.05*vn(ca, sa, 6, 9))-.13*am**2+.03*vn(U*ca, U*sa, 2, 5); rr = U*R_*(1+.03*am*np.sin(A_*17+1.6)); x, y = rr*ca, rr*sa
    ne = np.exp(-(((A_*9/TAU+.2*U) % 1-.5)/.06)**2)*ss(1, .4, U); c = mixc(col_(x, (.30, .46, .075)), ss(.45, .95, U+.1*fbm(x, y, 3, 8, 3)), (.105, .27, .022)); c = mixc(c, ne*.6, (.62, .70, .34)); c = mixc(c, ss(.93, 1, U)*.5, (.20, .40, .05)); o = obj('laitue', np.stack([x, y, z+.10], -1), faces(*x.shape), mFeu.m, dict(col=c, rough=.34+.06*fbm(x, y, 1, 20, 3))); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .012; return [o]
def oignons():
    g = np.random.default_rng(11); L = []
    for x, y in ((-.42, -.36), (.40, -.40), (.03, .30), (-.55, .28), (.58, .22)): L += ech(oignon(0, 0, g), 2.5, x, y, .0, g.uniform(0, 6), g.uniform(-.08, .08), g.uniform(-.08, .08))
    return L
def cornichon(x, y, g):
    def co(u, v, r, a, k): no = fbm(u, v, k, 20, 4); c = mixc(aplat(u.shape, (.36, .40, .070)), .5+.6*no, (.48, .50, .13)); c = mixc(c, np.exp(-((r-.50)/.07)**2)*.5, (.60, .60, .24)); c = mixc(c, ss(.45, .6, np.cos(a*3+k))*np.exp(-((r-.3)/.1)**2)*.7, (.64, .62, .30)); return mixc(c, ss(.88, .96, r), (.085, .15, .016)), .2+.1*no
    return [galette('cornichon', mCle, x, y, g.uniform(0, TAU), lambda a: .15*(1+.04*np.cos(9*a)), .032, co, g, enf=0, exp=14, onde=.008)]
def cornichons(): g = np.random.default_rng(4); return [o for k, (x, y) in enumerate(((-.62, -.42), (0, -.66), (.62, -.38), (.34, .42), (-.40, .40), (0, -.02))) for o in ech(cornichon(0, 0, g), 1.95, x, y, .01, 0, g.uniform(-.1, .1), g.uniform(-.1, .1))]
def oeuf():
    a = np.linspace(0, TAU, 700); u = np.linspace(.001, 1, 200); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); R_ = 1.02*(1+.09*vn(ca, sa, 3, 1.8)+.03*vn(ca, sa, 7, 6)); x, y = U*R_*ca, U*R_*sa; ja = np.hypot(x-.06, y+.10)/.40; z = .045*(1-U**8)+.02*fbm(x, y, 4, 5, 3)*(1-U**4)+.045*ss(1.9, 1, ja)-.10*ss(.86, 1.0, U)**2; jz = np.sqrt(np.clip(1-ja**2.3, 0, 1)); z = z+.20*jz; k = ss(.96, 1.03, ja)
    c = mixc(col_(x, (.93, .40, .025)), k, (.90, .87, .80)); c = mixc(c, ss(.86, .99, U+.05*fbm(x, y, 2, 12, 3))*.85, (.58, .30, .09)); return [obj('oeuf', np.stack([x, y, z+.03], -1), faces(*x.shape), mOeuf.m, dict(col=c, rough=.17+.18*k))]
def grains_mais(): g = np.random.default_rng(8); return [o for k in range(17) for o in ech(mais(0, 0, g), 1.75, .80*math.sqrt((k+.4)/17)*math.cos(k*2.4), .80*math.sqrt((k+.4)/17)*math.sin(k*2.4), .0)]
def nappage(c1, c2, k, R_=.93, h=.055, rough=.16):
    "une sauce posée à la cuillère, avec quelques coulures sur le côté"
    a = np.linspace(0, TAU, 900); u = np.linspace(.001, 1, 150); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); co = ss(.25, .75, vn(ca, sa, k+5, 3.4)); R2 = R_*(1+.10*vn(ca, sa, k, 2.4)+.14*co); rr = U*R2; x, y = rr*ca, rr*sa; dehors = np.maximum(rr-.97, 0); n = fbm(x, y, k, 4, 3); z = h*(1-U**10)*(1+.35*n)-dehors*2.6; rr = np.where(rr > .99, .99+.25*(rr-.99)+.035*np.sqrt(np.clip(1-U**10, 0, 1)), rr)
    c = mixc(col_(x, c1), .5+.5*n, c2); return [obj('sauce', np.stack([rr*ca, rr*sa, z+.01], -1), faces(*x.shape), mSau.m, dict(col=c, rough=rough+.05*n))]
BURGER = {'pain-bas': pain_bas, 'pain-haut': pain_haut, 'steak': steak, 'poulet': lambda: pane(1.05, .32, 12, (.47, .165, .030), (.60, .26, .055)), 'poisson': poisson, 'fromage': cheddar, 'tomate': tomates, 'laitue': laitue, 'oignon': oignons, 'cornichon': cornichons, 'oeuf': oeuf, 'mais': grains_mais,
  'ketchup': lambda: nappage((.46, .016, .008), (.56, .030, .012), 3), 'mayonnaise': lambda: nappage((.86, .76, .50), (.91, .84, .63), 9), 'barbecue': lambda: nappage((.105, .022, .008), (.17, .040, .013), 17), 'maison': lambda: nappage((.82, .50, .17), (.88, .60, .27), 25)}

# ---------- gaufre ----------
mGau = peau('gaufre', .1, .12, bump=((26, .3, .016), (85, .3, .006))); COTE, HG, NG = 1.12, .27, 5
def relief(x, y):
    "dessus de la gaufre : alvéoles carrées aux parois inclinées"
    m = np.maximum(np.abs(x), np.abs(y)); u = np.abs(((x/COTE*.5+.5)*NG*1.04-.02*NG) % 1-.5)*2; v = np.abs(((y/COTE*.5+.5)*NG*1.04-.02*NG) % 1-.5)*2; creux = ss(.80, .52, u)*ss(.80, .52, v)*(m < COTE*.965); return HG-.165*creux, creux
def bordg(x, y): a = np.arctan2(y, x); return np.hypot(x, y)/(rectR(a, COTE, COTE, 9)*(1+.015*vn(np.cos(a), np.sin(a), 4, 3)))
def grille(n=760, e=1.2): u = np.linspace(-e, e, n); return np.meshgrid(u, u, indexing='ij')
def gaufre():
    X, Y = grille(); h, cr = relief(X, Y); b = bordg(X, Y); z = h*np.clip(1-ss(.955, 1.0, b)**1.5, 0, 1)+.010*fbm(X, Y, 3, 9, 4); f = np.maximum(1, b); x, y = X/f, Y/f; n = fbm(x, y, 8, 5, 4); n2 = fbm(x, y, 12, 24, 3)
    c = mixc(col_(x, (.70, .37, .085)), cr*.8, (.80, .50, .16)); c = mixc(c, ss(.0, .75, n+.35*(1-cr))*.8, (.50, .20, .035)); c = mixc(c, ss(.45, 1, n2+.6*n)*(1-cr)*.7, (.28, .085, .014)); c = mixc(c, ss(.93, 1, b)*.6, (.52, .22, .045)); return [obj('gaufre', np.stack([x, y, np.maximum(z, 0)], -1), faces(*x.shape), mGau.m, dict(col=np.clip(c, .003, 1)**1.2, rough=np.clip(.5+.1*n2, .2, .9)))]
def decoupe(garde): F_ = faces(*garde.shape); return F_[garde.ravel()[F_].all(1)]
def coulis(c1, c2, k, rough=.13, coat=.9):
    "nappe qui remplit les alvéoles et passe par-dessus les arêtes"
    X, Y = grille(); h, cr = relief(X, Y); a = np.arctan2(Y, X); ca, sa = np.cos(a), np.sin(a); b = np.hypot(X, Y)/(.86*rectR(a, 1, 1, 3.4)*(1+.13*vn(ca, sa, k, 2.2)+.05*vn(ca, sa, k+5, 6))); n = fbm(X, Y, k, 4, 3); e = np.clip(1-b**9, 0, 1)**.5; z = np.maximum(h+.026*e*(1+.4*n), HG-.055+.02*n); z = np.where(b < 1, z*1+0, h-.06); z = np.where((b < 1.0) & (b > .97), h+.026*e, z)
    m = Mat('coulis', Coat_Weight=coat, Coat_Roughness=.05); m.attr('col', 'Base Color', 'Color'); m.attr('rough', 'Roughness'); m.bump([(10, .10, .01)]); return [obj('coulis', np.stack([X, Y, z], -1), decoupe(b < 1), m.m, dict(col=mixc(col_(X, c1), .5+.5*n, c2), rough=rough+.04*n))]
def sucre_glace():
    X, Y = grille(900); h, cr = relief(X, Y); b = bordg(X, Y); d = ss(-.55, .35, fbm(X, Y, 3, 3.2, 3)-1.3*ss(.6, 1.0, b)+.35); gr = vn(X, Y, 5, 85)*.5+.5; po = (gr < d*.98) & (b < .95); m = Mat('glace', (.95, .94, .92), Roughness=.95).bump([(160, .5, .01)]); z = np.where(po, h+.010+.010*gr, h-.05); return [obj('sucre', np.stack([X, Y, z], -1), decoupe(b < .96), m.m, {})]
def sur_gaufre(f, n, ecart, graine, s): g = np.random.default_rng(graine); return [o for x, y in places(n, ecart, graine, rmax=.78) for o in ech(f(0, 0, g), s, x, y, HG-.005, 0, g.uniform(-.22, .22), g.uniform(-.22, .22))]
def chantilly():
    "une rosace de crème, tirée à la poche"
    t = np.linspace(0, 1, 90); a = np.linspace(0, TAU, 420); T_, A_ = np.meshgrid(t, a, indexing='ij'); R_ = .50*(1-T_)**.72*(1+.13*np.sin(T_*PI*3.6)); f = 1+.17*np.abs(np.cos((A_+T_*3.4)*4))**.7*1.2-.12; x, y = R_*f*np.cos(A_), R_*f*np.sin(A_); z = HG+.62*T_**.92; m = Mat('creme', (.86, .80, .69), Roughness=.42, Coat_Weight=.15).sss(.3, (1, .85, .65), .06).bump([(40, .1, .006)]); return [obj('creme', np.stack([x, y, z], -1), faces(*x.shape), m.m)]
def boule_sur_gaufre(): return ech(boule('vanille'), .78, .0, .05, HG-.02)
GAUFRE = {'gaufre': gaufre, 'nutella': lambda: coulis((.050, .0125, .0036), (.105, .029, .0085), 5, .3, .15), 'lotus': lambda: coulis((.36, .135, .035), (.47, .20, .058), 9, .22, .5), 'confiture': lambda: coulis((.20, .005, .010), (.32, .012, .016), 14, .10), 'sucre': sucre_glace, 'banane': lambda: sur_gaufre(banane, 8, .52, 7, 1.45), 'fraise': lambda: sur_gaufre(fraise, 9, .48, 16, 1.4), 'chantilly': chantilly, 'vanille': boule_sur_gaufre}

# ---------- glace ----------
def boule(p):
    c1, c2, pep, pc = PARFUMS[p]; k = list(PARFUMS).index(p)*7.3; t, a = np.meshgrid(np.linspace(0, PI, 260), np.linspace(0, TAU, 520), indexing='ij'); ca, sa = np.cos(a), np.sin(a); nx, ny, nz = np.sin(t)*ca, np.sin(t)*sa, np.cos(t)
    st = fbm(nx*.55+.25*nz, ny*.55, nz*2.6+k, 5, 5); f = fbm(nx, ny, nz+k, 15, 4); cr = np.clip(vn(nx*.7, ny*.7, nz*1.8+k, 8)-.25, 0, 1); d = .036*st+.017*f-.075*cr; jupe = np.exp(-((nz+.50)/.13)**2)*(.10+.07*vn(ca, sa, k, 7)+.03*vn(ca, sa, k+4, 19)); r = .62*(1+d+jupe); x, y, z = r*nx, r*ny, .62*(1+d)*np.maximum(nz, -.62)+.38
    m = Mat('boule', Roughness=.45, Coat_Weight=.18, Coat_Roughness=.25).sss(.25, (1, .7, .5), .05); m.attr('col', 'Base Color', 'Color'); m.bump([(42, .3, .012), (120, .3, .005)]); c = mixc(col_(x, c1), .5+.55*st+.2*f, c2); L = [obj('boule', np.stack([x, y, z], -1), faces(*x.shape), m.m, dict(col=np.clip(c, .003, 1)))]
    if pep:
        g = np.random.default_rng(int(k*10)+3); q_ = lambda u, v, w, kk: (mixc(aplat(u.shape, pc), .5+.5*vn(u, v, w+kk, 40), tuple(v_*1.35 for v_ in pc)), .4)
        for _ in range(pep):
            tt = math.acos(1-1.35*g.random()); aa = g.uniform(0, TAU); v = Vector((math.sin(tt)*math.cos(aa), math.sin(tt)*math.sin(aa), math.cos(tt)))*.625
            L += ech([bloc('pepite', mCle, 0, 0, tuple(g.uniform(.6, 1.2, 3)*(.052 if pep < 60 else .009)), 0, q_, g, .2, 2, .3, z=0, n=14)], 1, v.x, v.y, v.z+.38, g.uniform(0, 6), g.uniform(0, 3))
    return L
#           deux teintes, nombre d'éclats, leur couleur
PARFUMS = {'vanille': ((.88, .72, .40), (.93, .82, .56), 90, (.09, .05, .025)), 'chocolat': ((.135, .050, .020), (.21, .085, .038), 0, 0), 'fraise': ((.80, .27, .27), (.88, .42, .40), 16, (.52, .03, .035)), 'cafe': ((.47, .27, .125), (.60, .38, .20), 80, (.10, .045, .02)), 'americain': ((.86, .72, .50), (.92, .82, .64), 24, (.10, .036, .014)), 'caramel': ((.66, .32, .075), (.78, .46, .15), 14, (.42, .14, .02)), 'mangue': ((.90, .46, .035), (.94, .58, .10), 0, 0), 'menthe': ((.42, .70, .48), (.56, .80, .62), 24, (.055, .022, .010)), 'citron': ((.90, .80, .30), (.94, .88, .50), 40, (.62, .60, .10)), 'malaga': ((.84, .72, .50), (.90, .80, .62), 18, (.12, .030, .030))}
RB, RH, HP = .70, .98, .98
mPot = Mat('pot', CER, Roughness=.42, Coat_Weight=.25); mPotI = Mat('interieur', (.86, .80, .70), Roughness=.6); mCr = Mat('impression', (.93, .86, .75), Roughness=.5)
def coque(nom, m, r, z, demi=False, na=240): a = np.linspace(PI, TAU, na) if demi else np.linspace(0, TAU, na); R_, A_ = np.meshgrid(r, a, indexing='ij'); Z = np.broadcast_to(np.asarray(z, float)[:, None], R_.shape); return obj(nom, np.stack([R_*np.cos(A_), R_*np.sin(A_), Z], -1), faces(*R_.shape)[:, ::-1], m.m)
def pot(demi):
    zz = np.linspace(-HP, 0, 40); rr = RB+(RH-RB)*(zz+HP)/HP; L = [coque('ext', mPot, rr, zz, demi)]; p = np.linspace(0, TAU, 20); o = coque('ourlet', mPotI, RH+.035*np.cos(p), .0+.035*np.sin(p), demi); L.append(o)
    if not demi: L += [coque('int', mPotI, rr-.02, zz), coque('fond', mPotI, np.array([.001, RB]), np.array([-HP+.05]*2))]
    c_ = bpy.data.curves.new('t', 'FONT'); c_.body = 'Miel & Zaatar'; c_.font = bpy.data.fonts.load(os.path.join(CR, '..', 'caprasimo.ttf'), check_existing=True); c_.size = .27; c_.align_x = 'CENTER'; c_.align_y = 'CENTER'; o = bpy.data.objects.new('t', c_); COL.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm_ = __import__('bmesh').new(); bm_.from_mesh(me); __import__('bmesh').ops.triangulate(bm_, faces=bm_.faces); __import__('bmesh').ops.subdivide_edges(bm_, edges=bm_.edges, cuts=3); bm_.to_mesh(me)
    for v in me.vertices: z = v.co.y-.46; r_ = RB+(RH-RB)*(z+HP)/HP+.004; a = v.co.x/r_; v.co = (r_*math.sin(a), -r_*math.cos(a), z)
    me.materials.clear(); me.materials.append(mCr.m); o = bpy.data.objects.new('nom', me); COL.objects.link(o); L.append(o)
    for z in (-.17, -.80): r_ = RB+(RH-RB)*(z+HP)/HP+.003; L.append(coque('filet', mCr, np.array([r_-.0035, r_+.0035]), np.array([z-.012, z+.012]), demi))
    return L
def dome():
    m = bpy.data.materials.new('plastique'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); s_ = t.nodes.new('ShaderNodeOutputMaterial'); mx = t.nodes.new('ShaderNodeMixShader'); tr = t.nodes.new('ShaderNodeBsdfTransparent'); gl = t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .06; lw = t.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .22; ma = t.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .75; ma.inputs[2].default_value = .07
    t.links.new(lw.outputs['Facing'], ma.inputs[0]); t.links.new(ma.outputs[0], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], s_.inputs[0]); M_ = type('M', (), {'m': m}); p = np.linspace(0, PI/2, 60); r = np.concatenate([[1.07, 1.07, 1.0], 1.0*np.cos(p)**.62]); z = np.concatenate([[-.09, .03, .05], .05+1.42*np.sin(p)**.85]); r[-1] = .001; return [coque('dome', M_, r, z)]
GLACE = {**{p: (lambda p=p: boule(p)) for p in PARFUMS}, 'pot': lambda: pot(False), 'pot-devant': lambda: pot(True), 'dome': dome}

# ---------- manakish (vu de dessus, sur la pâte de l'atelier pizza) ----------
def zaatar():
    def c(x, y, sp, n): k = uni((.070, .066, .014), (.125, .105, .024))(x, y, sp, n); k = mixc(k, ss(.1, .6, fbm(x, y, 61, 40, 3))*.8, (.045, .050, .010)); return mixc(k, ss(.45, .8, vn(x, y, 66, 55))*.6, (.26, .13, .045))
    L = [obj('zaatar', P, F_, m, at) for P, F_, m, at in etale(c, .42, .35, .016, [(70, .8, .02), (170, .6, .008)], rayon_=.94)]; g = np.random.default_rng(2); se = lambda u, v, w, k: (aplat(u.shape, (.80, .60, .32)), .45)
    for k in range(420): r_ = 1.08*math.sqrt(g.random()); t = g.uniform(0, TAU); L.append(bloc('sesame', mCle, r_*math.cos(t), r_*math.sin(t), (.0165, .0105, .006), g.uniform(0, TAU), se, g, .05, 1, .2, z=.045, n=9))
    return L
def nappe_fromage(): return [obj('fromage', P, F_, m, at) for P, F_, m, at in ETALES['mozzarella']()]
def semer(L_): g = np.random.default_rng(23); return [o for f, n, e, gr, s in L_ for x, y in places(n, e, gr, rmax=1.0) for o in ech(f(0, 0, g), s, x, y, .035)]
def de_tomate(x, y, g):
    def co(u, v, w, k): no = fbm(u, v, w+k, 16, 3); return mixc(aplat(u.shape, (.62, .040, .018)), .5+.6*no, (.76, .15, .06)), .2
    return [bloc('de', mCle, x, y, (.075, .062, .045), g.uniform(0, TAU), co, g, .16, 2, .3)]
MANAKISH = {'zaatar': zaatar, 'fromage': nappe_fromage, 'viande': lambda: semer([(viande, 46, .30, 5, 1.0), (viande, 40, .30, 9, .8)]), 'legumes': lambda: semer([(de_tomate, 17, .36, 3, 1.1), (oignon, 8, .55, 6, .9), (f_olive, 12, .42, 14, 1.0), (de_tomate, 9, .5, 21, .8)]), 'jambon': lambda: semer([(jambon, 12, .44, 12, 1.15)]), 'merguez': lambda: semer([(merguez, 17, .36, 8, 1.1)])}

# ---------- emballages ----------
def plaque(nom, parent, dim, loc, m=None): bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = nom; o.data.transform(Matrix.Translation(loc)@Matrix.Diagonal((*dim, 1))); o.parent = parent; b = o.modifiers.new('b', 'BEVEL'); b.width = .006; b.segments = 2; o.data.materials.append((m or mKr).m); return o
def logo(parent, z, t, y0=0, rx=0, y_nom=-.62):
    bpy.ops.mesh.primitive_cylinder_add(radius=.52*t, depth=.002, vertices=128); e = bpy.context.object; e.data.materials.append(mEnc.m); e.parent = parent; e.location = (0, y0+.18*t, z); texte('M&Z', .40*t, parent, (0, y0+.18*t, z+.0025), mPap); texte('Miel & Zaatar', .30*t, parent, (0, y0+y_nom*t, z+.001), mEnc)
def boite_plate(L_, P_, H_, t):
    e = .03; r_ = vide('boite'); plaque('fond', r_, (L_, P_, e), (0, 0, e/2)); plaque('avant', r_, (L_, e, H_), (0, -P_/2, H_/2)); plaque('arriere', r_, (L_, e, H_), (0, P_/2, H_/2)); [plaque('cote', r_, (e, P_, H_), (s_*L_/2, 0, H_/2)) for s_ in (-1, 1)]
    c_ = vide('cv', r_, (0, P_/2+e, H_+e/2)); plaque('dessus', c_, (L_+3*e, P_+3*e, e), (0, -P_/2-e, 0)); plaque('rabat', c_, (L_+3*e, e, H_*.72), (0, -P_-2.4*e, -H_*.36)); [plaque('rc', c_, (e, P_, H_*.72), (s_*(L_/2+1.4*e), -P_/2-e, -H_*.36)) for s_ in (-1, 1)]; logo(c_, e/2+.001, t, -P_/2-e); return c_, -112
def boite_burger():
    r_ = vide('boite'); HB_, a0, a1 = .72, 1.10, 1.30
    def bac(par, h, m, sens, z0, y0):
        s_ = np.concatenate([np.linspace(.001, a0-.06, 30), a0-.06+.06*np.sin(np.linspace(0, PI/2, 10)), np.linspace(a0, a1, 40)[1:], [a1+.05, a1+.07]]); z = np.concatenate([np.zeros(30), .06*(1-np.cos(np.linspace(0, PI/2, 10))), np.linspace(.06, h, 40)[1:], [h, h-.012]]); a = np.linspace(0, TAU, 480); R_, A_ = np.meshgrid(s_, a, indexing='ij'); f = rectR(A_, 1, 1, 9); Z = z[:, None]+0*R_; o = obj('bac', np.stack([R_*f*np.cos(A_), R_*f*np.sin(A_)+y0, z0+sens*Z], -1), faces(*R_.shape), m.m); q_ = o.modifiers.new('s', 'SOLIDIFY'); q_.thickness = .022; q_.offset = 0; o.parent = par
    bac(r_, HB_, mKr, 1, .012, 0); c_ = vide('cv', r_, (0, a1+.05, HB_+.02)); bac(c_, 1.02, mKr, -1, 1.02, -a1-.05); logo(c_, 1.036, .86, -a1-.05); d_ = math.atan((a1-a0)/HB_); texte('Miel & Zaatar', .30, r_, (0, -(a0+a1)/2-.028, HB_/2+.01), mEnc, (PI/2+d_, 0, 0)); return c_, -118
def produit(q_):
    "la place du produit : ce qui passe devant lui part dans la couche du dessus"
    m = Mat('trou'); L = {'pizza': lambda: tour_('p', m, *coussin(1.55, .24, .3, bas=.03), lambda x, y, z, n: (col_(x, (0, 0, 0)), 1)), 'burger': lambda: tour_('p', m, *coussin(1.14, 1.58, .42, bas=.03), lambda x, y, z, n: (col_(x, (0, 0, 0)), 1)), 'gaufre': lambda: plaque('p', None, (2.2, 2.2, .34), (0, 0, .2), m)}[q_](); L.is_holdout = True; return L
BOITES = {'pizza': lambda: boite_plate(3.24, 3.24, .36, 1.5), 'burger': boite_burger, 'gaufre': lambda: boite_plate(2.5, 2.5, .62, 1.2)}

# ---------- lumière, caméra, rendu ----------
lampe((-2.8, 3.4, 4.4), (0, 0, 0), 2.4, 470, (1, .91, .78), 1.8); lampe((4.4, .6, 3.6), (0, 0, 0), 2, 130, (1, .87, .72)); lampe((-1, -4.8, 4.0), (0, 0, .3), 3.4, 230, (1, .96, .90))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr')); b = next(x for x in t.nodes if x.type == 'BACKGROUND'); t.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .65
c = bpy.data.cameras.new('cam'); CAM = bpy.data.objects.new('cam', c); COL.objects.link(CAM); S.camera = CAM; c.type = 'ORTHO'
r = S.render; r.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .05; y.adaptive_min_samples = 6; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 5; y.diffuse_bounces = 2; y.glossy_bounces = 2; y.transmission_bounces = 3; y.transparent_max_bounces = 8; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 6
r.resolution_x = r.resolution_y = LARG; r.film_transparent = True; r.use_persistent_data = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = -.42
def cadrer(f): inc, ech_, haut = (*VUES[f], 0)[:3]; a = math.radians(inc); CAM.location = (0, -20*math.sin(a), 20*math.cos(a)); CAM.rotation_euler = (a, 0, 0); c.ortho_scale = ech_; c.shift_y = haut/ech_
def rendre(f): t0 = time.time(); r.filepath = f; bpy.ops.render.render(write_still=True); print('IMG', os.path.basename(f), round(time.time()-t0, 1), flush=True)
def nettoyer():
    for o in [o for o in S.objects if o.type in ('MESH', 'FONT', 'EMPTY')]: bpy.data.objects.remove(o)
FAMILLES = {'burger': BURGER, 'gaufre': GAUFRE, 'manakish': MANAKISH, 'glace': GLACE}
for quoi in AR[3:]:
    fam, _, noms = quoi.partition(':'); noms = noms.split(',') if noms else None; cadrer(fam)
    if fam in FAMILLES:
        for n, faire in FAMILLES[fam].items():
            f = f'{SORTIE}/{fam}-{n}.png'
            if (noms and n not in noms) or os.path.exists(f): continue
            nettoyer(); faire()
            if fam == 'gaufre' and n != 'gaufre':
                for o in gaufre(): o.is_holdout = True
            y.samples, y.use_adaptive_sampling = (90, False) if n == 'dome' else (SPP, True); rendre(f)
        continue
    nettoyer(); q_ = fam[6:]; cv, ouvert = BOITES[q_](); P_ = produit(q_); bpy.ops.mesh.primitive_plane_add(size=60); SOL = bpy.context.object; SOL.is_shadow_catcher = True
    for k in ([int(n) for n in noms] if noms else range(IMAGES_B)):
        cv.rotation_euler = (math.radians(ouvert)*(1-float(ss(0, 1, k/(IMAGES_B-1)))), 0, 0)
        for couche in ('dos', 'devant'):
            f = f'{SORTIE}/{fam}-{couche}-{k:02d}.png'
            if os.path.exists(f) or (couche == 'devant' and k == IMAGES_B-1): continue
            P_.hide_render = couche == 'dos'; SOL.visible_camera = couche == 'dos'; rendre(f)
