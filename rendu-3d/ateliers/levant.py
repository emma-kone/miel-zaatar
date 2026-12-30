"""Chawarma, salade, accompagnements du burger et leurs emballages, avec les outils de scene.py.
blender -b -P levant.py -- <sortie absolue> <largeur> <échantillons> <famille[:nom,nom]> ...
familles : chawarma | salade | burger (ingrédients)   film-pita | film-tortilla (images 0 à 39 : le pain se replie, le papier l'emballe)   boite-barquette
Chaque ingrédient en morceaux a une seconde image, <nom>-lots.png : une couleur par poignée, pour les faire tomber l'une après l'autre."""
import sys, os, bmesh
ICI_L = os.path.dirname(os.path.abspath(__file__)); __file__ = ICI_L+'/scene.py'; src_s = open(__file__, encoding='utf8').read()
exec(compile(src_s[:src_s.index('FAMILLES = {')], 'scene.py', 'exec'))
NB_FILM, ROULE = 40, 17
VUES.update({'chawarma': (42, 3.4), 'salade': (48, 3.4), 'film-pita': (42, 3.9), 'film-tortilla': (42, 3.9), 'boite-barquette': (42, 5.2, .85)})

# ---------- morceaux ----------
def lot(L, k):
    for o in L: o['lot'] = k % 3
    return L
def semis(f, P, graine, s=1, z=lambda x, y: 0, pente=.12):
    "pose un morceau à chaque place ; trois poignées"
    g = np.random.default_rng(graine); return [o for k, (x, y) in enumerate(P) for o in lot(ech(f(0, 0, g), s, x, y, z(x, y), g.uniform(0, TAU), g.uniform(-pente, pente), g.uniform(-pente, pente)), k)]
def brin(g, l, la, ep, courbe=.5, n=14, m=6):
    "ruban courbe : un filament de chou, de carotte ou de persil"
    t = np.linspace(-.5, .5, n); a = np.linspace(0, TAU, m); c1, c2 = g.normal(0, courbe, 2); x = t*l; y = c1*l*t*t+.15*c2*l*np.sin(t*5); z = .3*c2*l*t*t; e = np.clip(1-(2*np.abs(t))**6, .05, 1); P = np.stack([x[:, None]+0*a, y[:, None]+la*e[:, None]*np.cos(a), z[:, None]+ep*e[:, None]*np.sin(a)], -1); return P.reshape(-1, 3), faces(n, m)
def nuee(nom, m, n, place, forme, teinte_, graine):
    "des centaines de brins fondus en trois maillages, un par poignée"
    g = np.random.default_rng(graine); L = []
    for k in range(3):
        V, F_, C, t = [], [], [], 0
        for _ in range(n//3):
            P, f = forme(g); x, y, z = place(g); M = np.array((Matrix.Rotation(g.uniform(0, TAU), 3, 'Z')@Matrix.Rotation(g.normal(0, .35), 3, 'X')@Matrix.Rotation(g.normal(0, .35), 3, 'Y'))); V.append(P@M.T+[x, y, z]); F_.append(f+t); t += len(P); C.append(np.broadcast_to(np.array(teinte_(g)), (len(P), 3)))
        V, C = np.concatenate(V).astype(np.float32), np.concatenate(C).astype(np.float32); me = bpy.data.meshes.new(nom); F_ = np.concatenate(F_); me.from_pydata(V.tolist(), [], F_.tolist()); a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel()); b = me.attributes.new('rough', 'FLOAT', 'POINT'); b.data.foreach_set('value', np.full(len(C), .42, np.float32)); me.shade_smooth(); me.materials.append(m.m); o = bpy.data.objects.new(nom, me); COL.objects.link(o); L += lot([o], k)
    return L
def baton(x, y, g, dim=(.27, .036, .036), c1=(.80, .45, .10), c2=(.88, .58, .19), brun=(.50, .19, .035), p=.30):
    "une frite : section carrée, arêtes adoucies, bouts dorés"
    k = g.uniform(0, 50); t, a = np.meshgrid(np.linspace(0, PI, 60), np.linspace(0, TAU, 60), indexing='ij'); q_ = np.stack([np.cos(t), np.sin(t)*np.cos(a), np.sin(t)*np.sin(a)], -1); d = np.array(dim)*[g.uniform(.7, 1.15), g.uniform(.85, 1.15), g.uniform(.85, 1.15)]; q_ = np.sign(q_)*np.abs(q_)**np.array([p, p, p])*d; u, v, w = q_[..., 0], q_[..., 1], q_[..., 2]; v = v+g.normal(0, .25)*u*u+.004*vn(u, v, w+k, 14); no = fbm(u, v, w+k, 13, 4)
    c = mixc(col_(u, c1), .5+.6*no, c2); c = mixc(c, ss(.72, 1, np.abs(u)/d[0]+.2*no)*.7, brun); return [obj('frite', np.stack([x+u, y+v, w+d[2]], -1), faces(*u.shape), mCle.m, dict(col=np.clip(c, .003, 1)**1.25, rough=.44+.1*no))]
def laniere(a, b, brule, l=.17):
    "copeau de viande taillé à la broche"
    def f(x, y, g):
        def co(u, v, w, k): no = fbm(u, v, w+k, 12, 4); fi = vn(u*1.6, v*12, w*12+k, 9); c = mixc(aplat(u.shape, a), .5+.7*fi, b); return mixc(c, ss(.05, .75, no+.25*fi)*.85, brule), .36+.12*no
        return [bloc('laniere', mVia, x, y, (l*g.uniform(.65, 1.2), .052*g.uniform(.7, 1.3), .026*g.uniform(.8, 1.3)), 0, co, g, .36, 2.3, .33, z=.0, n=54)]
    return f
POUL = laniere((.76, .47, .20), (.62, .32, .10), (.26, .085, .020)); BOEUF = laniere((.25, .095, .042), (.38, .17, .080), (.075, .024, .012))
def feuilles(P, graine, s, z=lambda x, y: 0, pente=.45, tons=((1, 1, 1),)):
    "des feuilles de laitue, toutes tirées du même maillage"
    m0 = laitue()[0]; g = np.random.default_rng(graine); L = []
    for k, (x, y) in enumerate(P): o = m0.copy(); COL.objects.link(o); L += lot(ech([o], s*g.uniform(.8, 1.15), x, y, z(x, y), g.uniform(0, TAU), g.uniform(-pente, pente), g.uniform(-pente, pente)), k)
    bpy.data.objects.remove(m0); return L
def rondelle(R_, ep, chair, coeur, peau_, n_grain, mat=None):
    def f(x, y, g):
        def co(u, v, r, a, k): no = fbm(u, v, k, 18, 4); c = mixc(aplat(u.shape, chair), .5+.6*no, tuple(v_*1.12 for v_ in chair)); c = mixc(c, ss(.62, .40, r)*.8, coeur); gr = np.exp(-((r-.36)/.12)**2)*ss(.35, .8, np.cos(a*n_grain+k)); c = mixc(c, gr*.8, (.86, .84, .60)); return mixc(c, ss(.915, .955, r), peau_), .17+.1*no
        return [galette('rondelle', mat or mCle, x, y, 0, lambda a: R_*(1+.03*np.cos(3*a)), ep, co, g, enf=0, exp=14)]
    return f
CONCOMBRE = rondelle(.17, .034, (.62, .72, .36), (.70, .78, .46), (.045, .13, .025), 13)
def oeuf_dur(x, y, g):
    def co(u, v, r, a, k): d = np.hypot(u-.012, v)/.105; c = mixc(aplat(u.shape, (.90, .88, .83)), ss(1.06, .98, d), (.90, .47, .05)); return mixc(c, ss(.8, .2, d)*.5, (.93, .58, .12)), .3+.1*ss(1.0, .9, d)
    return [galette('oeuf', mOeuf, x, y, 0, lambda a: .205*(1+.14*np.cos(a)), .075, co, g, enf=0, exp=8)]
def avocat(x, y, g):
    "un quartier : jaune au noyau, vert au bord, un liseré de peau"
    n = 110; t = np.linspace(0, 1, n); a = -1.35+2.7*t; bo = np.clip(np.minimum(t, 1-t)*7, .02, 1)**.55; an = np.linspace(0, TAU, 44); R_ = .20; q1 = .075*bo[:, None]*np.sign(np.cos(an))*np.abs(np.cos(an))**.7; q2 = .040*bo[:, None]*np.sign(np.sin(an))*np.abs(np.sin(an))**.7; X = np.cos(a)[:, None]*(R_+q1)-.17; Y = np.sin(a)[:, None]*(R_+q1)*1.15; no = fbm(X, Y, q2+g.uniform(0, 50), 14, 3); k = (q1/.075+1)/2
    c = mixc(col_(X, (.80, .74, .27)), ss(.15, .85, k+.1*no), (.52, .62, .14)); c = mixc(c, ss(.88, .97, k), (.10, .16, .03)); return [obj('avocat', np.stack([X, Y, q2+.04], -1), faces(*X.shape), mBan.m, dict(col=np.clip(c, .003, 1)**1.15, rough=.34+.1*no))]
def copeau(x, y, g):
    "parmesan levé à l'économe"
    u, v = np.meshgrid(np.linspace(-1, 1, 60), np.linspace(-1, 1, 40), indexing='ij'); k = g.uniform(0, 50); l, h = g.uniform(.15, .20), g.uniform(.06, .09); d = 1+.16*fbm(u*2, v*2, k, 2.6, 4); X, Y = u*l*d, v*h*d; Z = .05*u*u*g.uniform(.5, 1.6)+.02*np.sin(v*2+k)+.004*fbm(u, v, k, 9, 3); o = obj('copeau', np.stack([X, Y, Z+.02], -1), faces(*u.shape), mCle.m, dict(col=mixc(col_(X, (.86, .72, .42)), .5+.6*fbm(u, v, k+4, 5, 3), (.91, .80, .54)), rough=.5+0*X)); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .012; return [o]
def crouton(x, y, g): return baton(x, y, g, (.088, .084, .070), (.80, .50, .18), (.86, .60, .27), (.50, .22, .05), .36)
def chips(x, y, g, col=((.84, .58, .16), (.70, .36, .06)), R_=.22):
    a = np.linspace(0, TAU, 160); u = np.linspace(.001, 1, 50); U, A_ = np.meshgrid(u, a, indexing='ij'); k = g.uniform(0, 50); rr = U*R_*(1+.08*vn(np.cos(A_), np.sin(A_), k, 2)); X, Y = rr*np.cos(A_)*1.15, rr*np.sin(A_); Z = 1.6*X*X-1.1*Y*Y+.012*fbm(X, Y, k, 16, 3)+.05; no = fbm(X, Y, k, 11, 4); c = mixc(col_(X, col[0]), .5+.6*no, tuple(v*1.1 for v in col[0])); c = mixc(c, ss(.75, 1, U+.25*no)*.85, col[1]); o = obj('chips', np.stack([X, Y, Z], -1), faces(*X.shape), mCle.m, dict(col=c, rough=.4+.1*no)); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .010; return [o]
def menthe(x, y, g):
    u, v = np.meshgrid(np.linspace(0, 1, 130), np.linspace(-1, 1, 60), indexing='ij'); la = .105*np.sin(PI*u**.8)**.75*(1+.09*np.abs(np.sin(u*34))); X = (u-.5)*.36; Y = v*la; ne = np.exp(-(((u*9-np.abs(v)*1.8) % 1-.5)/.13)**2); Z = .05+.045*np.abs(v)-.12*(u-.5)**2+.012*(1-ne)+.006*vn(X, Y, g.uniform(0, 9), 24); c = mixc(col_(X, (.035, .20, .025)), .5+.6*fbm(X, Y, 3, 12, 3), (.075, .30, .04)); c = mixc(c, ne*.45, (.16, .40, .09)); c = mixc(c, np.exp(-(v/.06)**2)*.8, (.30, .50, .17)); return [obj('menthe', np.stack([X, Y, Z], -1), faces(*X.shape), mFeu.m, dict(col=c, rough=.36+0*X))]
mVin = Mat('vinaigrette', (.80, .52, .07), Roughness=.05, Transmission_Weight=.7, IOR=1.45, Coat_Weight=1, Coat_Roughness=.03).sss(.1, (1, .7, .2), .03)
def filet(chemin, e, c1, c2, rough=.2, m=None, n=1700):
    "sauce tirée en zigzag ; `chemin` donne x, y, z le long du trait"
    t = np.linspace(0, 1, n); P = np.stack(chemin(t), -1); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; N_ = np.stack([-T_[:, 1], T_[:, 0], 0*t], -1); a = np.linspace(0, TAU, 22); ee = e*(1+.28*vn(t, 0*t, 3, 30)+.18*vn(t, 0*t, 8, 80))*np.clip(np.minimum(t, 1-t)*70, .1, 1)**.5; V = P[:, None]+N_[:, None]*(np.cos(a)[None, :, None]*ee[:, None, None]); V[..., 2] += np.sin(a)[None]*ee[:, None]*.72; no = fbm(V[..., 0], V[..., 1], V[..., 2], 12, 3)
    return [obj('filet', V, faces(*V.shape[:2]), (m or mSau).m, {} if m else dict(col=mixc(col_(no, c1), .5+.6*no, c2), rough=rough+.05*no))]

# ---------- chawarma : tout tient dans une bande, au milieu du pain ----------
def bande(n, graine, lx=1.12, ly=.27, e=.5):
    g = np.random.default_rng(graine); L = []; k = 0
    while len(L) < n:
        p = (g.uniform(-lx, lx), g.uniform(-ly, ly)*(1-.35*0)); k += 1
        if all(math.hypot((p[0]-q_[0]), (p[1]-q_[1])*1.4) > e for q_ in L): L.append(p)
        if k > 400: e *= .9; k = 0
    return L
def broche(*fs):
    "un lit de copeaux, plus épais au centre"
    P = bande(66, 5, 1.10, .25, .12); g = np.random.default_rng(3); L = []
    for k, (x, y) in enumerate(P): L += lot(ech(fs[k % len(fs)](0, 0, g), 1, x, y, .02+.11*(k/len(P))*(1-(y/.3)**2), g.normal(0, .7), g.uniform(-.25, .25), g.uniform(-.2, .2)), k)
    return L
def zigzag(t): b = t*TAU*6.5+.9*np.sin(t*9); return -1.02+2.04*t+.03*np.sin(t*23), .17*np.sin(b)*(1+.25*np.sin(t*17)), .045+.03*np.cos(2*b)
def pain_a_plat(sorte): return poser_pain(sorte, 0)
R_PAIN, W_, RHO = 1.46, .30, .19
def plier(x, s, h, haut, bas, w=W_, rho=RHO):
    "replie la feuille : `s` court le long de la largeur, `h` est l'épaisseur vers l'intérieur ; `haut`, `bas` : angle de chaque rabat"
    cote = np.sign(s); th = np.where(s > 0, haut, bas); ro = np.where(s > 0, rho+.026, rho); a = np.maximum(np.abs(s)-w, 0); ph = np.minimum(a/ro, th); reste = np.maximum(a-ro*th, 0); y = np.minimum(np.abs(s), w)+ro*np.sin(ph)+reste*np.cos(ph); z = ro*(1-np.cos(ph))+reste*np.sin(ph); return x, cote*(y-h*np.sin(ph)), z+h*np.cos(ph)
def angles(k): e = lambda a, b: float(ss(a, b, k))*PI; return e(.42, 1.0), e(0, .62)
mPita = Mat('pita', Specular_IOR_Level=.35).sss(.08, (1, .7, .4), .03); mPita.attr('col', 'Base Color', 'Color'); mPita.attr('rough', 'Roughness'); mPita.bump([(34, .22, .010), (110, .25, .004)])
def teinte_pain(x, y, sorte, dessous):
    k = 7 if dessous else 0; n1 = fbm(x, y, k, 2.4, 4); n2 = fbm(x, y, k+4, 8, 4); n3 = fbm(x, y, k+9, 34, 3); r_ = np.hypot(x, y)/R_PAIN
    if sorte == 'tortilla': c = mixc(col_(x, (.84, .69, .43)), .5+.6*n1, (.88, .76, .54)); t = ss(.18, .62, vn(x, y, k+20, 5.2)+.35*n2+.12*n3); c = mixc(c, t*.75, (.55, .27, .075)); c = mixc(c, ss(.46, .95, vn(x, y, k+20, 5.2)+.4*n2+.15*n3)*.8, (.24, .085, .022)); return c*(1+.05*n3)[..., None], .62+.1*n3
    c = mixc(col_(x, (.80, .60, .34)), .5+.7*n1, (.86, .70, .46)); c = mixc(c, ss(-.1, 1, n2+.8*n1)*.7, (.66, .39, .15)); bulle = vn(x, y, k+31, 8)+.45*n2+.25*n3; c = mixc(c, ss(.25, .95, bulle)*.85, (.40, .16, .040)); c = mixc(c, ss(.62, 1.05, bulle)*.8, (.17, .055, .015)); c = mixc(c, ss(.35, .8, vn(x, y, k+40, 26)+.3*n1)*.35, (.42, .18, .05)); c = mixc(c, ss(.90, 1, r_+.03*n2)*.55, (.58, .30, .09)); return c*(1+.07*n3)[..., None], .66+.1*n3
def poser_pain(sorte, k):
    a = np.linspace(0, TAU, 720); u = np.concatenate([np.linspace(.001, .975, 250), np.linspace(.98, 1, 8)]); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); R_ = R_PAIN*(1+.012*vn(ca, sa, 2, 1.6)+.006*vn(ca, sa, 5, 7)); x, s = U*R_*ca, U*R_*sa; e = (.013 if sorte == 'tortilla' else .021)*np.sqrt(np.clip(1-ss(.975, 1, U)**2, 0, 1)); w = (.006 if sorte == 'tortilla' else .013)*(vn(x, s, 13, 2.8)+.6*np.clip(vn(x, s, 17, 6), 0, 1)); hp, hb = angles(k); L = []
    P = np.concatenate([np.stack(plier(x, s, w+e, hp, hb), -1), np.stack(plier(x, s, w-e, hp, hb), -1)[::-1]]); (cd, rd), (cs, rs) = teinte_pain(x, s, sorte, False), teinte_pain(x, s, sorte, True); P[..., 2] += .03
    return [obj('pain', P, faces(*P.shape[:2])[:, ::-1], mPita.m, dict(col=np.clip(np.concatenate([cd, cs[::-1]]), .003, 1)**1.2, rough=np.clip(np.concatenate([rd, rs[::-1]]), .2, .95)))]
mPapier = Mat('papier ciré', Roughness=.5, Coat_Weight=.12, Coat_Roughness=.3); mPapier.attr('col', 'Base Color', 'Color'); mPapier.bump([(9, .25, .02), (40, .12, .006)])
def pince(x, P):
    "le bout gauche du papier est aplati puis rabattu dessous"
    k = ss(-1.24, -1.54, x); P[..., 2] = P[..., 2]*(1-.86*k)+.02*k; P[..., 1] *= 1-.22*k; return P
def poser_papier(k):
    "k de 0 à 1 : la feuille glisse dessous, se replie, le nom arrive sur le dessus"
    X, S_ = np.meshgrid(np.linspace(-1.58, .62, 300), np.linspace(-1.42, 1.66, 420), indexing='ij'); X = X+.035*np.sin(S_*2.3)*ss(.2, .62, X); hp, hb = angles(float(ss(.25, 1, k))); glisse = -2.6*(1-float(ss(0, .28, k))); fr = .008*fbm(X, S_, 3, 5, 4); ferme_ = float(ss(.7, 1, k))
    def pl(x, s, h): P = np.stack(plier(x, s, h, hp, hb, W_+.03, RHO+.078), -1); return P*(1-ferme_)+pince(x, P.copy())*ferme_+[glisse, 0, 0]
    bord_ = ss(.50, .53, X)*ss(.60, .57, X); c = mixc(col_(X, (.90, .84, .73)), .5+.4*fbm(X, S_, 9, 6, 3), (.86, .79, .66)); c = mixc(c, np.clip(bord_, 0, 1), CER); o = obj('papier', pl(X, S_, fr), faces(*X.shape), mPapier.m, dict(col=c)); q_ = o.modifiers.new('s', 'SOLIDIFY'); q_.thickness = .008; q_.offset = 0; L = [o]
    for txt, taille, x0, ds in (('Miel & Zaatar', .24, -.36, .29),):
        c_ = bpy.data.curves.new('t', 'FONT'); c_.body = txt; c_.font = bpy.data.fonts.load(os.path.join(CR, '..', 'caprasimo.ttf'), check_existing=True); c_.size = taille; c_.align_x = 'CENTER'; c_.align_y = 'CENTER'; c_.resolution_u = 16; t = bpy.data.objects.new('t', c_); COL.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); V = np.array([v.co[:] for v in me.vertices]); s0 = W_+.03+PI*(RHO+.104)+ds; Q = pl(V[:, 0]+x0, s0-V[:, 1], np.full(len(V), -.014))
        for v, q_ in zip(me.vertices, Q): v.co = q_
        me.materials.clear(); me.materials.append(mEnc.m); t = bpy.data.objects.new('nom', me); COL.objects.link(t); L.append(t)
    for o in L: o.location.z = .012
    return L
def film(sorte, k): return poser_pain(sorte, min(1, k/ROULE)) + (poser_papier((k-ROULE)/(NB_FILM-1-ROULE)) if k > ROULE else [])
def bol_plat(l, h, haut):
    "barquette en carton, vue de l'intérieur"
    a = np.linspace(0, TAU, 720); p = np.concatenate([np.linspace(.001, .85, 30), .86+.05*np.sin(np.linspace(0, PI/2, 10)), np.linspace(.92, 1, 24), [1.035, 1.04, 1.035, 1.0, .93]]); z = np.concatenate([np.zeros(30), .05*(1-np.cos(np.linspace(0, PI/2, 10))), np.linspace(.06, haut, 24), [haut+.01, haut-.02, haut-.06, .06, -.02]]); U, A_ = np.meshgrid(p, a, indexing='ij'); R_ = rectR(A_, l, h, 7); return [obj('barquette', np.stack([U*R_*np.cos(A_), U*R_*np.sin(A_), np.broadcast_to(z[:, None], U.shape)], -1), faces(*U.shape), mKr.m)]
def hommos():
    a = np.linspace(0, TAU, 620); u = np.linspace(.001, 1, 220); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); rr = .60*U*(1+.05*vn(ca, sa, 3, 2)); x, y = rr*ca, rr*sa; sp = np.sin((U*3.1-A_/TAU)*TAU); z = ((.105*np.clip(1-U**6, 0, 1)**.6-.05*ss(.55, .1, U))+.030*sp*ss(.1, .3, U)*ss(1, .8, U)+.006*fbm(x, y, 4, 16, 3)); no = fbm(x, y, 6, 8, 4); c = mixc(col_(x, (.66, .46, .21)), .5+.6*no, (.74, .56, .30)); c = mixc(c, ss(.3, -.9, sp)*.5, (.50, .32, .13)); pa = ss(.45, .75, vn(x, y, 12, 26))*ss(.35, .55, U)*ss(.9, .7, U); c = mixc(c, pa*.7, (.56, .10, .02)); L = [obj('hommos', np.stack([x, y, z], -1), faces(*x.shape), mSau.m, dict(col=c, rough=.42+.1*no))]
    r = np.linspace(.001, .30, 40); L.append(coque('huile', mVin, r, .072+.012*np.sqrt(np.clip(1-(r/.30)**2, 0, 1)))); g = np.random.default_rng(4); return L+[o for k in range(6) for o in [bloc('pois', mCle, .14*math.cos(k*1.1), .14*math.sin(k*1.1), (.045, .04, .04), 0, lambda u, v, w, q_: (mixc(aplat(u.shape, (.78, .54, .24)), .5+.5*fbm(u, v, w, 20, 3), (.84, .64, .34)), .35), g, .08, 2, .2, z=.075, n=30)]]
VERTS = ((.045, .22, .025), (.07, .30, .035), (.11, .36, .05))
def persil(n, place, graine): return nuee('persil', mFeu, n, place, lambda g: brin(g, g.uniform(.05, .10), g.uniform(.012, .026), .004, .9, 9, 6), lambda g: VERTS[int(g.integers(3))], graine)
plat_b = lambda z0: (lambda g: (g.uniform(-1.1, 1.1), g.normal(0, .13), z0+g.uniform(0, .05)))
def f_tomate(x, y, g): return tranche_tomate(x, y, g)
CHAWARMA = {'pita': lambda: poser_pain('pita', 0), 'tortilla': lambda: poser_pain('tortilla', 0), 'assiette': lambda: bol_plat(1.38, .98, .30), 'hommos': hommos,
  'poulet': lambda: broche(POUL), 'viande': lambda: broche(BOEUF), 'mixte': lambda: broche(POUL, BOEUF),
  'laitue': lambda: feuilles(bande(18, 2, 1.02, .11, .2), 6, .225, lambda x, y: .03, .55), 'tomate': lambda: semis(f_tomate, bande(11, 8, 1.05, .20, .34), 4, 1.12, lambda x, y: .02, .28), 'oignon': lambda: semis(oignon, bande(11, 12, 1.05, .20, .32), 9, 1.05, pente=.3), 'cornichon': lambda: semis(cornichon, bande(11, 15, 1.05, .21, .32), 5, .95, lambda x, y: .02, .28),
  'frites': lambda: semis(baton, bande(30, 21, .98, .20, .2), 7, 1, lambda x, y: .07*(1-(y/.25)**2), .22), 'persil': lambda: persil(420, plat_b(.02), 4),
  'ail': lambda: filet(zigzag, .031, (.88, .82, .68), (.92, .88, .78), .24), 'tarator': lambda: filet(zigzag, .029, (.74, .60, .38), (.82, .70, .50), .22)}

# ---------- salade : le bol se remplit en dôme ----------
def dome_s(x, y): return -.12+.30*(1-min(1, (x*x+y*y)/1.3))
def places_salade(n=88, R_=.98): return [(R_*math.sqrt((k+.5)/n)*math.cos(k*2.39996), R_*math.sqrt((k+.5)/n)*math.sin(k*2.39996)) for k in range(n)]
GARNI = ['oeuf', 'tomate', 'concombre', 'avocat', 'thon', 'crevette', 'poulet', 'oignon', 'croutons', 'parmesan', 'menthe', 'mais', 'carotte']; NOMBRE = dict(oeuf=6, tomate=8, concombre=8, avocat=7, thon=7, crevette=8, poulet=7, oignon=7, croutons=9, parmesan=7, menthe=6, mais=8)
def repartir():
    "chaque ingrédient prend des places éloignées les unes des autres, sans jamais prendre celle d'un voisin"
    P = places_salade(); libres = set(range(len(P))); g = np.random.default_rng(12); D = {}
    for n in GARNI[:-1]:
        L = [int(g.choice([k for k in libres if math.hypot(*P[k]) > .2]))]; libres.discard(L[0])
        while len(L) < NOMBRE[n]: k = max(libres, key=lambda i: min(math.dist(P[i], P[j]) for j in L)-.12*math.hypot(*P[i])+g.uniform(0, .05)); L.append(k); libres.discard(k)
        D[n] = [P[k] for k in L]
    return D
OU = repartir()
def en_bol(R_, z0): return lambda g: (lambda r, a: (r*math.cos(a), r*math.sin(a), dome_s(r*math.cos(a), r*math.sin(a))+z0+g.uniform(-.10, .06)))(R_*math.sqrt(g.random()), g.uniform(0, TAU))
def sur(f, n, graine, s, dz=.09, pente=.3): return semis(f, OU[n], graine, s, lambda x, y: dome_s(x, y)+dz, pente)
def lit_laitue(): return feuilles(places_salade(22, .76), 3, .43, lambda x, y: dome_s(x, y)-.08, .55)+feuilles(places_salade(20, .85), 8, .29, lambda x, y: dome_s(x, y)-.02, .7)
def lit_chou(): return nuee('chou', mFeu, 1500, en_bol(1.05, .02), lambda g: brin(g, g.uniform(.22, .42), g.uniform(.014, .026), .007, .8, 18, 6), lambda g: ((.80, .84, .56), (.72, .79, .42), (.86, .87, .68), (.62, .72, .30), (.34, .055, .22))[int(g.choice(5, p=[.32, .26, .24, .12, .06]))], 5)
def lit_persil():
    f = lambda g: brin(g, .034, .013, .012, .1, 7, 7); return persil(6600, en_bol(1.08, .02), 8)+nuee('boulgour', mCle, 1100, en_bol(1.06, .07), f, lambda g: ((.80, .60, .32), (.74, .52, .24))[int(g.integers(2))], 9)
def lit_avocat(): return semis(avocat, places_salade(30, .92), 4, 1.55, lambda x, y: dome_s(x, y)-.03, .5)
def lacet(t): b = t*TAU*5.5+.8*np.sin(t*8); x = -.80+1.6*t; y = np.sqrt(np.clip(.90**2-x*x, .02, 1))*np.sin(b)*(.86+.14*np.sin(t*21)); x = x+.03*np.cos(b); return x, y, -.12+.30*(1-(x*x+y*y)/1.3)+.17+.03*np.sin(b*3.7)
def bol(demi):
    global RB, RH, HP; garde = RB, RH, HP; RB, RH, HP = .84, 1.24, .80; L = pot(demi); RB, RH, HP = garde
    if demi: # la paroi avant, sans les côtés que la caméra verrait de l'intérieur
        for o in L:
            if o.name.startswith(('ext', 'filet')): b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[q_ for q_ in b.faces if (lambda c: c.y/math.hypot(c.x, c.y))(q_.calc_center_median()) > -.40], context='FACES'); b.to_mesh(o.data); b.free()
    return L
def couvercle():
    L = dome()
    for o in L: o.matrix_world = Matrix.Diagonal((1.262, 1.262, .52, 1))
    return L
def bandeau():
    "ceinture de carton cerise qui scelle le bol"
    z1 = np.linspace(-.72, 0, 30); y1 = -(.84+.40*(z1+.80)/.80)-.03; p = np.linspace(0, PI/2, 70); y2 = -1.262*np.cos(p)**.62-.015; z2 = .52*(.05+1.42*np.sin(p)**.85)+.02; Y = np.concatenate([y1, [-1.38, -1.39, -1.36], y2]); Z = np.concatenate([z1, [-.05, .0, .04], z2]); Y, Z = np.concatenate([Y, -Y[::-1][1:]]), np.concatenate([Z, Z[::-1][1:]]); d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(Y), np.diff(Z)))]); la = .47
    m = Mat('bandeau', (.27, .012, .028), Roughness=.5, Coat_Weight=.1).bump([(80, .1, .003)]); q_ = np.linspace(-la, la, 12); X = np.broadcast_to(q_[:, None], (12, len(Y))); o = obj('bandeau', np.stack([X, np.broadcast_to(Y, X.shape), np.broadcast_to(Z, X.shape)], -1), faces(*X.shape)[:, ::-1], m.m); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .012; s_.offset = 0; L = [o]
    for t, taille, s0 in (('Miel', .27, 2.17), ('&', .2, 1.93), ('Zaatar', .27, 1.68)):
        c_ = bpy.data.curves.new('t', 'FONT'); c_.body = t; c_.font = bpy.data.fonts.load(os.path.join(CR, '..', 'caprasimo.ttf'), check_existing=True); c_.size = taille; c_.align_x = 'CENTER'; c_.align_y = 'CENTER'; c_.resolution_u = 16; o = bpy.data.objects.new('t', c_); COL.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        for v in me.vertices: s1 = s0+v.co.y; v.co = (v.co.x, float(np.interp(s1, d, Y)), float(np.interp(s1, d, Z))+.016)
        me.materials.clear(); me.materials.append(mCr.m); o = bpy.data.objects.new('nom', me); COL.objects.link(o); L.append(o)
    return L
ORANGE = ((.80, .27, .025), (.86, .34, .045), (.74, .22, .018))
SALADE = {'bol': lambda: bol(False), 'bol-devant': lambda: bol(True), 'laitue': lit_laitue, 'chou': lit_chou, 'persil': lit_persil, 'lit-avocat': lit_avocat,
  'tomate': lambda: sur(f_tomate, 'tomate', 4, 1.18), 'concombre': lambda: sur(CONCOMBRE, 'concombre', 6, 1.0), 'oeuf': lambda: sur(oeuf_dur, 'oeuf', 3, 1.05, .10, .2), 'avocat': lambda: sur(avocat, 'avocat', 9, 1.05), 'thon': lambda: sur(thon, 'thon', 5, 1.4, .10), 'crevette': lambda: sur(crevette, 'crevette', 7, 1.3, .10, .2), 'poulet': lambda: sur(laniere((.80, .52, .24), (.66, .36, .12), (.30, .10, .022), .21), 'poulet', 11, 1.15, .10), 'oignon': lambda: sur(oignon, 'oignon', 13, 1.15, .11), 'croutons': lambda: sur(lambda x, y, g: crouton(x, y, g), 'croutons', 15, 1.15, .11, .5), 'parmesan': lambda: sur(copeau, 'parmesan', 17, 1.1, .12, .35), 'menthe': lambda: sur(menthe, 'menthe', 19, 1.05, .11, .3), 'mais': lambda: sur(mais, 'mais', 21, .95, .10),
  'carotte': lambda: nuee('carotte', mCle, 210, en_bol(.98, .14), lambda g: brin(g, g.uniform(.16, .30), .013, .010, .7, 16, 6), lambda g: ORANGE[int(g.integers(3))], 31),
  'vinaigrette': lambda: filet(lacet, .020, 0, 0, m=mVin), 'mayonnaise': lambda: filet(lacet, .027, (.86, .76, .50), (.91, .84, .63), .2), 'couvercle': couvercle, 'bandeau': bandeau}

# ---------- burger : ce qui l'accompagne ----------
def autour(n, graine):
    "tout autour du pain, surtout derrière et sur les côtés"
    g = np.random.default_rng(graine); L = []
    for _ in range(n): a = g.uniform(-.55, PI+.55); r_ = g.uniform(.96, 1.17); L.append((r_*math.cos(a), r_*math.sin(a)))
    return L
BURGER_ = {'frites': lambda: semis(lambda x, y, g: baton(x, y, g, (.30, .047, .047)), autour(58, 5), 8, 1, lambda x, y: .16*np.random.default_rng(int(abs(x*999))).random(), .55), 'zinger': lambda: pane(1.07, .36, 41, (.55, .13, .020), (.72, .27, .04)), 'chips': lambda: semis(chips, [(-.5, -.3), (.45, -.38), (0, .3), (-.6, .3), (.62, .22), (0, -.6)], 3, 1.55, lambda x, y: .0, .2)}

# ---------- rendu ----------
BOITES_L = {'barquette': (lambda: boite_plate(2.96, 2.16, .52, 1.15), lambda: plaque('p', None, (2.76, 1.96, .40), (0, 0, .23), Mat('trou')))}
TAILLE_F = int(os.environ.get('TAILLE_FILM', LARG))
def lots(f):
    "une couleur franche par poignée"
    ms = []
    for k in range(3): m = bpy.data.materials.new('lot'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*[float(j == k) for j in range(3)], 1); s_ = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], s_.inputs[0]); ms.append(m)
    ob = [o for o in S.objects if o.type == 'MESH' and 'lot' in o]
    if not ob: return
    for o in ob:
        for p in o.material_slots: p.link = 'OBJECT'; p.material = ms[o['lot']]
    g_ = r.resolution_x, y.samples, y.use_denoising, S.view_settings.view_transform, S.view_settings.exposure; r.resolution_x = r.resolution_y = 360; y.samples, y.use_denoising, S.view_settings.view_transform, S.view_settings.exposure = 4, False, 'Standard', 0; rendre(f); r.resolution_x = r.resolution_y = g_[0]; y.samples, y.use_denoising, S.view_settings.view_transform, S.view_settings.exposure = g_[1:]
FAMILLES_L = {'chawarma': CHAWARMA, 'salade': SALADE, 'burger': BURGER_}
for quoi in AR[3:]:
    fam, _, noms = quoi.partition(':'); noms = noms.split(',') if noms else None; cadrer(fam)
    if fam in FAMILLES_L:
        for n, faire in FAMILLES_L[fam].items():
            f = f'{SORTIE}/{fam}-{n}.png'
            if (noms and n not in noms) or os.path.exists(f): continue
            nettoyer(); faire(); y.samples, y.use_adaptive_sampling = (90, False) if n == 'couvercle' else (SPP, True); rendre(f); lots(f[:-4]+'-lots.png')
        continue
    r.resolution_x = r.resolution_y = TAILLE_F; genre, q_ = fam.split('-')
    for k in ([int(n) for n in noms] if noms else range(NB_FILM if genre == 'film' else IMAGES_B)):
        attendus = [f'{SORTIE}/{fam}-{c_}-{k:02d}.png' for c_ in ('dos', 'devant')]
        if all(os.path.exists(f) or (genre == 'boite' and k == IMAGES_B-1 and 'devant' in f) for f in attendus): continue
        nettoyer(); P_ = plaque('p', None, (2.24, .62, .34), (0, 0, .22), Mat('trou')) if genre == 'film' else BOITES_L[q_][1](); P_.is_holdout = True
        if genre == 'film': film(q_, k)
        else: cv, ouvert = BOITES_L[q_][0](); cv.rotation_euler = (math.radians(ouvert)*(1-float(ss(0, 1, k/(IMAGES_B-1)))), 0, 0)
        bpy.ops.mesh.primitive_plane_add(size=60); SOL = bpy.context.object; SOL.is_shadow_catcher = True
        for couche, f in zip(('dos', 'devant'), attendus):
            if os.path.exists(f) or (genre == 'boite' and couche == 'devant' and k == IMAGES_B-1): continue
            P_.hide_render = couche == 'dos'; SOL.visible_camera = couche == 'dos'; rendre(f)
    r.resolution_x = r.resolution_y = LARG
