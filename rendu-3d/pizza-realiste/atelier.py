"""Pizzas vues de dessus. blender -b -P atelier.py -- <dossier absolu> <taille> <échantillons> <pizzas|bases|morceaux|portions> [noms séparés par des virgules]"""
import sys, os, json
ICI = os.path.dirname(os.path.abspath(__file__)); src = open(ICI+'/scene.py', encoding='utf8').read()
AA = sys.argv[sys.argv.index('--')+1:]; sys.argv = sys.argv[:sys.argv.index('--')+1]+[AA[0], AA[1], AA[2], '1']
i = src.index("N = 1700"); src = src.replace("N = 1700", "N = 1300").replace("t0 = time.time(); T = dessus(); print('cartes', round(time.time()-t0, 1), flush=True)", "t0 = time.time(); T = {}")
src = src.replace("POIV = pose(13, .24, 1.02, [], .2); OLIV = pose(19, .13, 1.1, POIV); BASI = pose(7, .17, .95, POIV+OLIV)", "POIV = []; OLIV = []; BASI = []")
for a_, b_ in (('(.27, .36, .055)', '(.21, .27, .05)'), ('(.045, .15, .012)', '(.028, .105, .012)'), ('+.05*np.sin(a*7+k)', '+.02*np.sin(a*5+k)')): assert a_ in src; src = src.replace(a_, b_)
exec(compile(src[:src.index("c = bpy.data.cameras.new('cam')")], 'scene.py', 'exec'))
QUOI = AA[3]; NOMS = AA[4].split(',') if len(AA) > 4 else None; PLAT = False
_ztop = ztop
def ztop(x, y): return (np.zeros(np.broadcast(x, y).shape)+.012) if PLAT else _ztop(x, y)
d0 = src.index("def dessus():"); dsrc = src[d0:src.index("t0 = time.time(); T = {}")]
TEINTES = {'tomate': {}, 'bolognaise': {'[.33, .028, .008]': '[.22, .045, .014]', '(.5, .06, .012)': '(.36, .10, .028)', '(.17, .012, .005)': '(.11, .025, .010)'},
  'creme': {'[.33, .028, .008]': '[.84, .74, .55]', '(.5, .06, .012)': '(.90, .82, .65)', '(.17, .012, .005)': '(.76, .62, .40)', '(.62, .22, .05)': '(.80, .66, .42)', '(.66, .2, .03)': '(.84, .62, .30)', '(.76, .33, .06)': '(.80, .52, .19)', '(.62, .2, .02)': '(.78, .55, .16)'}}
CARTES = {}
def cartes(s):
    if s not in CARTES:
        t = dsrc
        for a, b in TEINTES[s].items(): assert a in t, a; t = t.replace(a, b)
        e = globals(); exec(compile(t, 'dessus', 'exec'), e); CARTES[s] = e['dessus']()
    return CARTES[s]
# ---------- garnitures ----------
mVia = Mat('viandes', Coat_Weight=.18, Coat_Roughness=.2).sss(.12, (1, .4, .25), .03); mVia.attr('col', 'Base Color', 'Color'); mVia.attr('rough', 'Roughness'); mVia.bump([(45, .35, .012), (130, .3, .005)])
mCle = Mat('claires', Coat_Weight=.25, Coat_Roughness=.14).sss(.2, (1, .55, .3), .04); mCle.attr('col', 'Base Color', 'Color'); mCle.attr('rough', 'Roughness'); mCle.bump([(40, .25, .010), (120, .2, .004)])
def lisse(x, y, r=.05): return sum(ztop(x+r*math.cos(k*TAU/6), y+r*math.sin(k*TAU/6)) for k in range(6))/6
def galette(nom, m, x, y, rot, Rf, ep, coul, g, onde=.0, enf=.35, nr=46, na=200, exp=6, rough=.4):
    "tranche plate au contour libre, qui épouse le fromage"
    k = g.uniform(0, 50); rho = np.concatenate([np.linspace(0, .9, nr-12)**.8, np.linspace(.91, 1, 12)]); R_, A_ = np.meshgrid(rho, np.linspace(0, TAU, na), indexing='ij'); rr = Rf(A_)*(1+.05*vn(np.cos(A_), np.sin(A_), k, 2.5)+.02*vn(np.cos(A_), np.sin(A_), k+3, 8)); u, v = R_*rr*np.cos(A_), R_*rr*np.sin(A_)
    X = x+u*math.cos(rot)-v*math.sin(rot); Y = y+u*math.sin(rot)+v*math.cos(rot); pr = np.sqrt(np.clip(1-R_**exp, 0, 1)); z0 = float(np.mean(lisse(X[20], Y[20]))); on = onde*vn(u, v, k+9, 11); Z = .45*z0+.55*lisse(X, Y)+ep*(pr-enf)+on+.0045*fbm(u, v, k, 26, 3)*pr
    c, ro = coul(u, v, R_, A_, k); return obj(nom, np.stack([X, Y, Z], -1), faces(*X.shape), m.m, dict(col=np.clip(c, .003, 1)**1.32, rough=np.clip(np.zeros(X.shape)+ro, .08, .95)))
def bloc(nom, m, x, y, dim, rot, coul, g, rug=.22, f=2.2, enf=.35, z=None, n=64):
    "morceau bosselé"
    k = g.uniform(0, 50); t, a = np.meshgrid(np.linspace(0, PI, n), np.linspace(0, TAU, n*2), indexing='ij'); p = np.stack([np.sin(t)*np.cos(a), np.sin(t)*np.sin(a), np.cos(t)], -1); b = 1+rug*fbm(p[..., 0], p[..., 1], p[..., 2]+k, f, 4)+rug*.45*vn(p[..., 0], p[..., 1], p[..., 2]+k+9, f*3); q_ = np.sign(p)*np.abs(p)**.82*b[..., None]*np.array(dim); u, v, w = q_[..., 0], q_[..., 1], q_[..., 2]
    ti = g.uniform(-.3, .3); w2 = w*math.cos(ti)+u*math.sin(ti); u2 = u*math.cos(ti)-w*math.sin(ti); X = x+u2*math.cos(rot)-v*math.sin(rot); Y = y+u2*math.sin(rot)+v*math.cos(rot); z0 = float(lisse(x, y, dim[1])) if z is None else z; c, ro = coul(u, v, w, k); return obj(nom, np.stack([X, Y, z0+dim[2]*(1-2*enf)+w2], -1), faces(*X.shape), m.m, dict(col=np.clip(c, .003, 1)**1.32, rough=np.clip(np.zeros(X.shape)+ro, .08, .95)))
def aplat(s, c): return np.zeros(s+(3,), np.float32)+np.array(c, np.float32)
def champignon(x, y, g):
    K = np.array([(-.055, -.5), (.055, -.5), (.075, -.42), (.06, -.1), (.1, -.02), (.42, -.06), (.5, .03), (.46, .2), (.3, .37), (.1, .44), (-.1, .44), (-.3, .37), (-.46, .2), (-.5, .03), (-.42, -.06), (-.1, -.02), (-.06, -.1), (-.075, -.42)]); n = len(K); d = np.linspace(0, n, 720, endpoint=False); i = d.astype(int); t = (d-i)[:, None]; P = [K[(i+j) % n] for j in (-1, 0, 1, 2)]; C = .5*((2*P[1])+(-P[0]+P[2])*t+(2*P[0]-5*P[1]+4*P[2]-P[3])*t*t+(-P[0]+3*P[1]-3*P[2]+P[3])*t**3)-[0, .1]
    an = np.unwrap(np.arctan2(C[:, 1], C[:, 0])); o = np.argsort(an % TAU); e = g.uniform(.27, .32); la = g.uniform(.85, 1.1); Rf = lambda a: e*np.interp(a % TAU, (an % TAU)[o], np.hypot(C[:, 0], C[:, 1])[o], period=TAU)
    def co(u, v, r, a, k):
        U, V = u/e, v/e+.1; no = fbm(u, v, k, 16, 4); c = aplat(u.shape, (.76, .60, .42)); c = mixc(c, .5+.6*no, (.64, .45, .27)); la = ss(.06, .11, np.abs(U))*ss(.44, .36, np.abs(U))*np.exp(-((V-.13+.45*U*U)/.042)**2); c = mixc(c, la*(.8+.12*np.sin(U*95)), (.20, .10, .05)); c = mixc(c, ss(.86, .95, r)*ss(-.06, .03, V), (.24, .13, .055)); c = mixc(c, ss(.2, .8, no+.7*r-.25)*.55, (.40, .19, .07)); return c, .42+.12*no
    return [galette('champ', mCle, x, y, g.uniform(0, TAU), lambda a: Rf(a)*1, .036, co, g, onde=.013, enf=-.15, na=300)]
def rectR(a, l, h, p=5): return (np.abs(np.cos(a)/l)**p+np.abs(np.sin(a)/h)**p)**(-1/p)
def jambon(x, y, g):
    l, h = g.uniform(.135, .175), g.uniform(.10, .125)
    def co(u, v, r, a, k): no = fbm(u, v, k, 10, 4); fi = vn(u*.5, v*3, k+4, 16); c = aplat(u.shape, (.52, .115, .075)); c = mixc(c, .5+.6*no, (.66, .22, .15)); c = mixc(c, ss(.35, .75, fi+.3*no)*.5, (.80, .50, .36)); c = mixc(c, ss(.8, 1.02, r+.10*no)*.8, (.24, .055, .025)); return c, .33+.1*no
    return [galette('jambon', mVia, x, y, g.uniform(0, TAU), lambda a: rectR(a, l, h), .016, co, g, onde=.038, enf=-1.3, exp=14)]
def saumon(x, y, g):
    l, h = g.uniform(.17, .21), g.uniform(.078, .098)
    def co(u, v, r, a, k): no = fbm(u, v, k, 12, 4); f = np.abs(((u*13+np.abs(v)*9+.35*vn(u, v, k, 9)) % 1)-.5); c = aplat(u.shape, (.80, .235, .075)); c = mixc(c, .5+.6*no, (.86, .33, .14)); c = mixc(c, np.exp(-(f/.075)**2)*.8, (.92, .66, .46)); c = mixc(c, ss(.82, 1.02, r+.1*no)*.6, (.55, .20, .06)); return c, .3+.1*no
    return [galette('saumon', mCle, x, y, g.uniform(0, TAU), lambda a: rectR(a, l, h, 3.2), .034, co, g, onde=.022, enf=.1, exp=5)]
def merguez(x, y, g):
    def co(u, v, r, a, k): no = fbm(u, v, k, 24, 4); gr = ss(.42, .56, vn(u, v, k+7, 34)+.25*vn(u, v, k+2, 70)); c = aplat(u.shape, (.30, .058, .020)); c = mixc(c, .5+.6*no, (.44, .11, .035)); c = mixc(c, gr*.8, (.62, .33, .16)); c = mixc(c, ss(.15, .8, vn(u, v, k+20, 13)+.3*no)*.7, (.085, .025, .012)); c = mixc(c, ss(.86, .95, r), (.13, .024, .010)); return c, .3+.14*no
    R = g.uniform(.076, .094); return [galette('merguez', mVia, x, y, g.uniform(0, TAU), lambda a: 0*a+R, .058, co, g, onde=.010, enf=.35, exp=9)]
def crevette(x, y, g):
    n = 130; t = np.linspace(0, 1, n); a = t*4.1+g.uniform(0, TAU); s = g.choice([-1, 1]); R = .098*(1-.22*t)*g.uniform(.95, 1.12); r = .046*(1-t**2.2*.70)*np.clip((t+.012)*16, 0, 1)**.5*(1+.075*np.abs(np.sin(t*PI*6))**.6); an = np.linspace(0, TAU, 40); k = g.uniform(0, 50); cx, cy = R*np.cos(a), s*R*np.sin(a); ux, uy = np.cos(a), s*np.sin(a)
    q1 = r[:, None]*np.cos(an)*1.05; q2 = r[:, None]*np.sin(an)*.9; X = x+cx[:, None]+ux[:, None]*q1; Y = y+cy[:, None]+uy[:, None]*q1; Z = float(lisse(x, y, .09))+.024+q2+.003*vn(X, Y, q2+k, 40); no = fbm(X, Y, q2+k, 16, 3); ba = np.abs(np.sin(t*PI*6))[:, None]; dos = ss(-.5, .8, np.cos(an))[None]
    c = aplat(X.shape, (.90, .52, .28)); c = mixc(c, (.38+.75*ss(.75, .2, ba))*(.35+.65*dos)*(.8+.3*no), (.84, .22, .055)); c = mixc(c, ss(.3, .85, no)*.45*ss(0, .03, q2), (.52, .16, .035)); L = [obj('crevette', np.stack([X, Y, Z], -1), faces(*X.shape), mCle.m, dict(col=np.clip(c, .003, 1)**1.3, rough=.28+.1*no))]
    for w in (-.45, 0, .45):
        d = np.array([-math.sin(a[-1]), s*math.cos(a[-1])]); d = np.array([d[0]*math.cos(w)-d[1]*math.sin(w), d[0]*math.sin(w)+d[1]*math.cos(w)]); u, v = np.meshgrid(np.linspace(0, 1, 24), np.linspace(-1, 1, 11), indexing='ij'); la = .017*np.sin(PI*u**.7)**.7+.002; e = np.array([cx[-1], cy[-1]]); X = x+e[0]+d[0]*u*.06-d[1]*v*la; Y = y+e[1]+d[1]*u*.06+d[0]*v*la; Z = float(lisse(x, y, .09))+.022+.006*(1-v*v)+.012*u; L.append(obj('queue', np.stack([X, Y, Z], -1), faces(*X.shape), mCle.m, dict(col=mixc(aplat(X.shape, (.80, .16, .035)), ss(.4, 1, u)*.6, (.45, .06, .02)), rough=.3+0*X)))
    return L
def oignon(x, y, g):
    L = []; rot = g.uniform(0, TAU)
    for j, R in enumerate((g.uniform(.125, .155), g.uniform(.085, .10))[:1+int(g.random() < .7)]):
        n = 220; ouv = g.uniform(.55, 1); t = np.linspace(0, 1, n); a = rot+j*1.3+t*TAU*(1 if ouv > .85 else ouv); k = g.uniform(0, 50); ca, sa = np.cos(a), np.sin(a); rr = R*(1+.12*vn(ca, sa, k, 1.4)+.03*vn(ca, sa, k+4, 5)); px, py = x+.02*j+rr*ca, y+rr*sa; bo = 1 if ouv > .85 else np.clip(np.minimum(t, 1-t)*40, .05, 1)**.5; p = np.linspace(0, TAU, 28); se = lambda q_, e: np.sign(q_)*np.abs(q_)**e; u = se(np.cos(p), .6)[None]*(.0145*bo+0*a)[:, None]; v = se(np.sin(p), .6)[None]*(.022*bo+0*a)[:, None]
        X = px[:, None]+ca[:, None]*u; Y = py[:, None]+sa[:, None]*u; zb = lisse(px, py, .02)+.010+.010*vn(ca, sa, k+8, 2.6); Z = zb[:, None]+v; no = fbm(X, Y, Z+k, 15, 3); c = aplat(X.shape, (.78, .60, .50)); c = mixc(c, ss(-.45, .5, np.cos(p))[None]*(.8+.3*no), (.46, .06, .20)); c = mixc(c, ss(.3, .9, no+.5*vn(ca, sa, k+30, 3)[:, None])*.6*ss(-.005, .012, v), (.42, .20, .06)); L.append(obj('oignon', np.stack([X, Y, Z], -1), faces(*X.shape), mCle.m, dict(col=np.clip(c, .003, 1)**1.3, rough=.28+.1*no)))
    return L
def paquet(x, y, g, n, ray, f): return [o for i in range(n) for o in [f(x+ray*math.sqrt((i+.3)/n)*math.cos(i*2.4+g.uniform(-.4, .4)), y+ray*math.sqrt((i+.3)/n)*math.sin(i*2.4+g.uniform(-.4, .4)))]]
def mais(x, y, g):
    def co(u, v, w, k): no = vn(u, v, w+k, 40); c = aplat(u.shape, (.86, .47, .035)); c = mixc(c, .5+.5*no, (.92, .60, .09)); c = mixc(c, ss(.018, .032, u)*.8, (.88, .72, .36)); c = mixc(c, ss(.45, .8, vn(u, v, k, 18))*.5*(w > 0), (.45, .17, .02)); return c, .24
    return paquet(x, y, g, 5, .10, lambda a, b: bloc('mais', mCle, a, b, (.036*g.uniform(.85, 1.1), .028, .021), g.uniform(0, TAU), co, g, .07, 1.4, .3, n=26))
def poulet(x, y, g):
    def co(u, v, w, k): no = fbm(u, v, w+k, 12, 4); fi = vn(u*1.5, v*9, w*9+k, 9); c = aplat(u.shape, (.74, .46, .20)); c = mixc(c, .5+.6*fi, (.62, .33, .11)); c = mixc(c, ss(-.3, .5, no+.4*w/.03)*.85, (.46, .17, .04)); c = mixc(c, ss(.3, .8, no+.3*fi+.2)*.8, (.17, .055, .015)); return c, .4+.12*no
    return paquet(x, y, g, 2, .075, lambda a, b: bloc('poulet', mVia, a, b, (.10*g.uniform(.8, 1.2), .062*g.uniform(.8, 1.2), .044), g.uniform(0, TAU), co, g, .30, 2.0, .33))
def viande(x, y, g, n=8, t=1):
    def co(u, v, w, k): no = fbm(u, v, w+k, 40, 4); c = aplat(u.shape, (.20, .078, .032)); c = mixc(c, .5+.7*no, (.34, .15, .065)); c = mixc(c, ss(.2, .8, -no)*.7, (.075, .025, .012)); return c, .42+.15*no
    return paquet(x, y, g, n, .13*t, lambda a, b: bloc('viande', mVia, a, b, tuple(t*g.uniform(.020, .040, 3)*[1.15, 1, .8]), g.uniform(0, TAU), co, g, .46, 2.6, .3, n=40))
def thon(x, y, g):
    def co(u, v, w, k): fi = vn(u*1.2, v*11, w*7+k, 11); no = fbm(u, v, w+k, 14, 3); c = aplat(u.shape, (.70, .47, .30)); c = mixc(c, .5+.7*fi, (.52, .29, .16)); c = mixc(c, ss(.2, .8, no)*.5, (.36, .16, .06)); return c, .5+.1*no
    return paquet(x, y, g, 5, .10, lambda a, b: bloc('thon', mVia, a, b, (.062*g.uniform(.7, 1.25), .032*g.uniform(.8, 1.2), .022), g.uniform(0, TAU), co, g, .34, 2.4, .3, n=48))
def poivre(x, y, g):
    co = lambda u, v, w, k: (mixc(aplat(u.shape, (.03, .02, .013)), .5+.6*vn(u, v, w+k, 90), (.11, .07, .04)), .65); L = []
    for i in range(22): r = .30*math.sqrt(g.random()); t = g.uniform(0, TAU); L.append(bloc('poivre', mVia, x+r*math.cos(t), y+r*math.sin(t), tuple(g.uniform(.005, .011, 3)), 0, co, g, .35, 2, .2, n=12))
    return L
PAIR = 0
def f_poivron(x, y, g):
    global ARCS, POIV, PAIR; k = int(g.integers(0, 4999))*2+(PAIR % 2); PAIR += 1; q0 = np.random.default_rng(100+k); POIV = {k: (x, y, 0)}; X, Y = arc(k); return [poivron(k, X, Y)]
def f_olive(x, y, g): return [olive(int(g.integers(0, 9999)), x, y)]
F = dict(champignon=champignon, olive=f_olive, poivron=f_poivron, oignon=oignon, mais=mais, poivre=poivre, poulet=poulet, viande=viande, jambon=jambon, merguez=merguez, thon=thon, crevette=crevette, saumon=saumon)
#        nombre, écart, rayon du creux dans le fromage
P = dict(champignon=(15, .145, .13), olive=(22, .08, .088), poivron=(10, .19, 0), oignon=(11, .15, 0), mais=(18, .10, 0), poivre=(11, .0, 0), poulet=(14, .14, .10), viande=(17, .13, 0), jambon=(12, .155, .13), merguez=(18, .10, .088), thon=(15, .125, 0), crevette=(13, .13, .12), saumon=(12, .15, .11))
# ---------- pizza entière ----------
AVANT = None
def vider():
    for o in [o for o in S.objects if o.type == 'MESH' and not o.is_shadow_catcher]: me = o.data; bpy.data.objects.remove(o); me.users == 0 and bpy.data.meshes.remove(me)
def pizza(sauce, fromage, garn, graine=1, zaatar=False):
    global T, q, PLAT
    PLAT = False; base = cartes(sauce or 'tomate'); g = np.random.default_rng(graine); q = np.random.default_rng(graine+50); T = dict(base); ro_ = 0 if graine == 5 else g.uniform(0, TAU); ca_, sa_ = math.cos(ro_), math.sin(ro_)
    if ro_: base = T = {k: lire(k, GX*ca_-GY*sa_, GX*sa_+GY*ca_).astype(np.float32) for k in base}; T = dict(base)
    if not fromage: T.update(h=base['hs']+.018, c=base['cs'], r=base['rs'], hu=base['hu']*.25, m=base['m']*0)
    if not sauce: T.update(h=.006*fbm(GX, GY, 4, 14, 4)+.004, c=np.clip(aplat(GX.shape, (.80, .58, .32))*(1+.08*fbm(GX, GY, 8, 9, 4))[..., None], 0, 1), r=0*GX+.7, hu=0*GX, m=0*GX)
    pos = []; occupe = []; red = {1: 1.15, 2: 1.0, 3: .82, 4: .68, 5: .62}.get(len(garn), 1)
    for nom in sorted(garn, key=lambda n: -P[n][1]):
        n, e, cr = P[nom]; n = max(4, round(n*red)); ec = e; L = []
        while len(L) < n and ec > .02:
            for _ in range(500):
                if len(L) >= n: break
                r = .04+1.0*math.sqrt(g.random()); a = g.uniform(0, TAU); p = (r*math.cos(a), r*math.sin(a))
                if nom == 'poivre' or (all(math.dist(p, b[:2]) > (ec+b[2])*.98 for b in occupe) and all(math.dist(p, b) > 2*ec for b in L)): L.append(p); nom != 'poivre' and occupe.append((*p, ec*.85))
            ec *= .9
        pos += [(nom, *p, cr) for p in L]
    if fromage:
        men = np.zeros_like(GX); PP = [p for p in pos if p[3]]
        def bo(i, s, dx, dy): t = np.hypot(dx, dy); men[s] = np.maximum(men[s], .026*np.exp(-((t-PP[i][3])/.036)**2))
        taches(GX, GY, [(p[1], p[2], p[3]+.1) for p in PP], bo); T['h'] = T['h']+men*(.35+.65*T['m'])
    an = np.linspace(0, TAU, 1500); rr = np.linspace(.0005, 1.215, 420)[:, None]; al = an[None]+0*rr; X, Y = rr*np.cos(al), rr*np.sin(al); obj('dessus', np.stack([X, Y, _ztop(X, Y)], -1), faces(*X.shape)[:, ::-1], mTop.m, dict(col=lire('c', X, Y), rough=lire('r', X, Y), huile=lire('hu', X, Y)*.8))
    s, al = np.meshgrid(np.linspace(0, 1, 230), an, indexing='ij'); V, c, ro, _ = croute(al+ro_, s); V = np.stack([V[..., 0]*ca_+V[..., 1]*sa_, -V[..., 0]*sa_+V[..., 1]*ca_, V[..., 2]], -1); c = c if sauce == 'tomate' or sauce is None else mixc(c, ss(.14, .02, s), (.80, .62, .36) if sauce == 'creme' else (.32, .08, .02)); c = c if sauce else mixc(c, ss(.2, .02, s), (.80, .58, .32)); obj('croute', V, faces(*s.shape)[:, ::-1], mCro.m, dict(col=c, rough=ro))
    if sauce == 'bolognaise':
        for i in range(46): r = 1.1*math.sqrt(g.random()); a = g.uniform(0, TAU); viande(r*math.cos(a), r*math.sin(a), g, 3, .72)
    for nom, x, y, _ in pos: F[nom](x, y, g)
    if zaatar:
        V = []; Fa = []
        for k in range(900):
            r = 1.1*math.sqrt(g.random()); t = g.uniform(0, TAU); x, y = r*math.cos(t), r*math.sin(t); l, la, o = g.uniform(.008, .022), g.uniform(.004, .010), g.uniform(0, TAU); u = np.array([math.cos(o), math.sin(o), g.uniform(-.2, .3)]); w = np.array([-math.sin(o), math.cos(o), g.uniform(-.4, .4)]); p = np.array([x, y, float(_ztop(x, y))+.004]); n0 = len(V); V += [p-u*l, p-w*la+[0, 0, .003], p+u*l, p+w*la+[0, 0, .003]]; Fa.append([n0, n0+1, n0+2, n0+3])
        obj('zaatar', V, Fa, mHer.m, lisse=False)
        se = lambda u, v, w, k: (aplat(u.shape, (.80, .60, .32)), .45)
        for k in range(170): r = 1.1*math.sqrt(g.random()); t = g.uniform(0, TAU); bloc('sesame', mCle, r*math.cos(t), r*math.sin(t), (.0135, .0085, .005), g.uniform(0, TAU), se, g, .05, 1, .2, n=10)
RECETTES = json.load(open(ICI+'/recettes.json', encoding='utf8'))
# ---------- vue ----------
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
lampe((-2.6, 3.6, 4.6), (0, 0, 0), 2.6, 470, (1, .90, .76), 1.8); lampe((4.2, 1.2, 4.2), (0, 0, 0), 2, 130, (1, .86, .70)); lampe((-1, -4.6, 5), (0, 0, 0), 3.6, 130, (1, .96, .90))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr')); b = next(x for x in t.nodes if x.type == 'BACKGROUND'); t.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .6
c = bpy.data.cameras.new('cam'); CAM = bpy.data.objects.new('cam', c); COL.objects.link(CAM); S.camera = CAM; c.type = 'ORTHO'; CAM.location = (0, 0, 9)
r = S.render; r.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 6; y.diffuse_bounces = 3; y.glossy_bounces = 2; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 6
r.resolution_x = r.resolution_y = W; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = -.42
def rendre(n): t = time.time(); r.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('IMG', n, round(time.time()-t, 1), flush=True)
def fait(n): return os.path.exists(f'{OUT}/{n}.png')
if QUOI == 'pizzas':
    c.ortho_scale = 3.36
    for i, (n, re) in enumerate(RECETTES.items()):
        if (NOMS and n not in NOMS) or fait(n): continue
        vider(); pizza(re['sauce'], True, re['garnitures'], 11+i, re.get('zaatar')); rendre(n)
elif QUOI == 'bases':
    c.ortho_scale = 3.36
    for s in ('tomate', 'bolognaise', 'creme', None):
        for f in ((False, True) if s else (False,)):
            n = f"base-{s or 'nue'}{'-fromage' if f else ''}"
            if (NOMS and n not in NOMS) or fait(n): continue
            vider(); pizza(s, f, [], 5); rendre(n)
else:
    PLAT = True
    for i, n in enumerate(F):
        if NOMS and n not in NOMS: continue
        if QUOI == 'morceaux':
            c.ortho_scale = .69
            for k in range(3):
                if not fait(f'{n}-{k}'): vider(); F[n](0, 0, np.random.default_rng(700+i*10+k)); rendre(f'{n}-{k}')
        elif not fait(f'{n}-tas'):
            vider(); g = np.random.default_rng(900+i); nb = dict(olive=16, mais=11, poivre=9, champignon=8, oignon=7, viande=6, thon=6, poulet=6).get(n, 8); el = .30 if n != 'poivre' else .16
            for j in range(nb):
                rr = el*math.sqrt((j+.4)/nb); a = j*2.4; L = F[n](0, 0, g); M_ = Matrix.Translation((rr*math.cos(a), rr*math.sin(a), .15*(1-rr/el)+.02*(j % 3)+.03))@Matrix.Rotation(g.uniform(-.4, .4), 4, 'X')@Matrix.Rotation(g.uniform(-.4, .4), 4, 'Y')
                for o in L: o.matrix_world = M_
            c.type = 'PERSP'; c.lens = 92; CAM.location = (0, -3.42, 3.54); CAM.rotation_euler = (Vector((0, 0, .08))-CAM.location).to_track_quat('-Z', 'Y').to_euler(); rendre(f'{n}-tas')
