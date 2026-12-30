"""La crêpe de l'atelier : garnie à plat, enroulée, puis mise en boîte. Chaque ingrédient est calculé sur son propre calque transparent.
blender -b -P scene.py -- <sortie absolue> <largeur> <échantillons> <calque> <images : 0,4,8 ou 0:56:1 ; un ingrédient n'a besoin que de l'image 0, exporter.py le fait glisser sous le masque>
calque : crepe | nutella lotus confiture beurre fromage mozzarella cheddar chevre | banane fraise miel jambon champignon poulet | masque (la partie encore à plat) | tout:nutella+banane (essai) | reperes | portion:banane"""
import sys, os, json
ICI = os.path.dirname(os.path.abspath(__file__)); AC = sys.argv[sys.argv.index('--')+1:]; os.makedirs(AC[0], exist_ok=True)
# matières, bruit et garnitures communs avec l'atelier pizza
PZ = os.path.join(ICI, '..', 'pizza-realiste'); src_a = open(PZ+'/atelier.py', encoding='utf8').read()
sys.argv = sys.argv[:sys.argv.index('--')+1]+[AC[0], AC[1], AC[2], 'morceaux']; __file__ = PZ+'/atelier.py'
exec(compile(src_a[:src_a.index('# ---------- pizza entière')], 'atelier.py', 'exec')); PLAT = True
SORTIE, LARG, SPP, CALQUE = AC[0], int(AC[1]), int(AC[2]), AC[3]
if len(AC) < 5: AC.append('0')
IMAGES = list(range(*map(int, AC[4].split(':')))) if ':' in AC[4] else [int(k) for k in AC[4].split(',')]

# ---------- chorégraphie (en images) ----------
ROULE, LEVE, POSE, FERME, FIN, PAS_I = 36, 46, 58, 72, 82.5, 1.5
def va(a, b, i): return float(ss(a, b, np.float64(i)))
R, EP, R0, PAS = 1.2, .012, .095, .066
def rayon(s): return np.sqrt(R0**2+PAS*np.maximum(s, 0)/PI)
def tour(s): return TAU*(rayon(s)-R0)/PAS
def deplier(P, i):
    "de la crêpe à plat (x, y, hauteur) à la crêpe roulée, à l'image i"
    x, y, h = P[..., 0], P[..., 1], P[..., 2]; k = i/ROULE; k = min(1, k); av = (1-math.cos(PI*k))/2*.75+.25*k; S_ = av*2*R*1.04
    s = y+R+.02*np.sin(x*2.1+1)*(1-k)
    d = np.maximum(tour(S_)-tour(s), 0)*(s < S_); r = rayon(np.minimum(s, S_)); serre = 1-.45*ss(0, 1.4, d); e = r-h*serre; rc = float(rayon(S_))
    mou = 1+.035*vn(x, np.sin(d*.5), 3, 1.7)*ss(.3, 2, d)
    yr = S_-e*np.sin(d)*mou*1.10; zr = rc-e*np.cos(d)*mou; zr = np.where(zr < rc, zr, rc+(zr-rc)*.86); roule = s < S_
    Y = np.where(roule, yr, s)-R; Z = np.where(roule, zr, h)
    # la crêpe revient au centre pendant qu'elle s'enroule, puis se soulève et descend dans sa boîte
    Y = Y-va(0, ROULE, i)*(R*1.08-.0); haut = .62*va(ROULE, LEVE, i)*(1-va(POSE-3, POSE+6, i)); Z = Z+haut+.02*va(LEVE, POSE, i)
    return np.stack([x, Y, Z], -1)

# ---------- la crêpe ----------
mCrepe = Mat('crepe', Specular_IOR_Level=.45, Coat_Weight=0); mCrepe.attr('col', 'Base Color', 'Color'); mCrepe.attr('rough', 'Roughness'); mCrepe.bump([(30, .22, .012), (95, .25, .006)])
def contour(a): ca, sa = np.cos(a), np.sin(a); return R*(1+.016*vn(ca, sa, 3, 1.5)+.010*vn(ca, sa, 6, 6)+.008*vn(ca, sa, 9, 17))
def onde(x, y): return .010*ss(.5, 1.2, np.hypot(x, y))*vn(x, y, 60, 2.6)+.010*np.clip(vn(x, y, 63, 5.5)-.25, 0, 1)
def teinte(x, y, dessous):
    k = 20 if dessous else 0; r = np.hypot(x, y); wx = x+.06*fbm(x, y, k+1, 5, 3); wy = y+.06*fbm(x, y, k+5, 5, 3)
    n1 = fbm(wx, wy, k+9, 2.6, 4); n2 = fbm(wx, wy, k+12, 8, 4); n3 = fbm(x, y, k+15, 42, 3)
    c = np.zeros(x.shape+(3,), np.float32)+np.array([.74, .43, .135], np.float32); c = mixc(c, .5+.7*n1, (.80, .52, .20))
    # dentelle de cuisson : des cernes bruns autour de zones restées claires
    den = np.exp(-(vn(wx, wy, k+30, 6.5)/.13)**2)*ss(-.35, .5, n1+.4*n2); den2 = np.exp(-(vn(wx, wy, k+36, 15)/.15)**2)*ss(-.1, .6, n2+.3*n1)
    f = 1.0 if dessous else .8
    c = mixc(c, den*.95*f, (.42, .145, .026)); c = mixc(c, den2*.75*f, (.40, .13, .022)); c = mixc(c, ss(.3, .95, n1+.5*n2)*.85*f, (.47, .175, .034))
    pt = ss(.55, .74, vn(x, y, k+44, 30))*ss(-.3, .4, n1); c = mixc(c, pt*.6, (.33, .11, .025))
    bord = ss(.93, 1.0, r/R+.02*n2); c = mixc(c, bord*.9, (.36, .115, .02)); c = mixc(c, ss(.985, 1.01, r/R+.012*n3)*.85, (.15, .042, .010))
    return np.clip(c*(1+.07*n3)[..., None], .004, 1)**1.42, np.clip(.46+.08*n3-.08*den, .2, .9)
def crepe():
    a = np.linspace(0, TAU, 620); u = np.concatenate([np.linspace(.001, .97, 230), np.linspace(.975, 1, 9)]); U, A_ = np.meshgrid(u, a, indexing='ij'); rr = U*contour(A_); x, y = rr*np.cos(A_), rr*np.sin(A_); ro = np.sqrt(np.clip(1-ss(.975, 1.0, U)**2, 0, 1)); w = onde(x, y)
    cd, rd = teinte(x, y, False); cs, rs = teinte(x, y, True); m = EP/2+w
    P = np.concatenate([np.stack([x, y, m+EP/2*ro+.0], -1), np.stack([x, y, m-EP/2*ro], -1)[::-1]]); c = np.concatenate([cd, cs[::-1]]); r = np.concatenate([rd, rs[::-1]])
    return [(P, faces(*P.shape[:2])[:, ::-1], mCrepe.m, dict(col=c, rough=r))]

# ---------- ce qu'on étale ----------
def etale(col, rough, coat, haut, rug, transp=0, spec=.5, strie=1, rayon_=.93):
    m = Mat('etale', Coat_Weight=coat, Coat_Roughness=.16, Transmission_Weight=transp, IOR=1.4, Specular_IOR_Level=spec); m.attr('col', 'Base Color', 'Color'); m.attr('rough', 'Roughness'); m.bump(rug)
    a = np.linspace(0, TAU, 620); u = np.linspace(.001, 1, 230); U, A_ = np.meshgrid(u, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); rr = U*R*rayon_*(1+.035*vn(ca, sa, 13, 2.2)+.022*vn(ca, sa, 17, 7)); x, y = rr*ca, rr*sa; th = np.arctan2(y, x)
    # sillons de la spatule, en spirale
    sp = np.sin((rr*4.6-th/TAU+.55*vn(x, y, 71, 2.1))*TAU); n = fbm(x, y, 74, 7, 4); b = np.clip(1-U**22, 0, 1)**.5
    h = haut*(1+strie*(.34*sp+.55*n))*b; h = np.maximum(h, .0015); c, r = col(x, y, sp, n), np.clip(rough+.06*n, .04, .9)
    P = np.stack([x, y, EP+onde(x, y)+h-.002*(1-b)], -1); return [(P, faces(*P.shape[:2])[:, ::-1], m.m, dict(col=np.clip(c, .003, 1), rough=r+0*x))]
def uni(a, b): return lambda x, y, sp, n: mixc(np.zeros(x.shape+(3,), np.float32)+np.array(a, np.float32), .5+.35*sp+.4*n, b)
def confiture():
    def c(x, y, sp, n): k = uni((.17, .004, .010), (.30, .010, .016))(x, y, sp, n); return mixc(k, ss(.62, .72, vn(x, y, 81, 34))*.45, (.50, .17, .05))
    return etale(c, .16, .7, .017, [(26, .5, .02), (70, .3, .008)], .12)
def beurre():
    L = etale(lambda x, y, sp, n: mixc(np.zeros(x.shape+(3,), np.float32)+np.array([.86, .60, .22], np.float32), .5+.6*n, (.80, .50, .16)), .12, .8, .004, [(20, .3, .01)], .55, strie=.8)
    mS = Mat('sucre', (.95, .93, .90), Roughness=.22, Transmission_Weight=.35, IOR=1.5); g = np.random.default_rng(5); V, F_ = [], []
    cube = np.array([[a, b, c] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], float); fc = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
    for k in range(5200):
        r = 1.06*math.sqrt(g.random()); t = g.uniform(0, TAU); x, y = r*math.cos(t), r*math.sin(t)
        if vn(x, y, 88, 3)+g.normal()*.35 < -.15: continue
        M = np.array(Matrix.Rotation(g.uniform(0, 6), 3, Vector(g.normal(size=3)).normalized())); V.append((cube*g.uniform(.0035, .0075))@M+[x, y, EP+float(onde(np.array(x), np.array(y)))+.009]); F_.append(fc+8*len(F_))
    return L+[(np.concatenate(V), np.concatenate(F_), mS.m, {})]
def fromage():
    def c(x, y, sp, n): k = uni((.86, .60, .22), (.90, .70, .34))(x, y, 0*sp, n); k = mixc(k, ss(.25, .85, fbm(x, y, 91, 9, 4))*.6, (.74, .38, .08)); return mixc(k, ss(.5, .8, fbm(x, y, 95, 13, 4))*.7, (.40, .13, .022))
    return etale(c, .27, .3, .022, [(24, .35, .02), (60, .25, .008)], strie=.55, rayon_=.95)
def fondu(a, b, grille, brule, force, rough=.27, strie=.45, haut=.022):
    "un autre fromage fondu : sa teinte, ses zones dorées et leur intensité"
    def c(x, y, sp, n): k = uni(a, b)(x, y, 0*sp, n); k = mixc(k, ss(.25, .85, fbm(x, y, 91, 9, 4))*.6*force, grille); return mixc(k, ss(.5, .8, fbm(x, y, 95, 13, 4))*.8*force, brule)
    return etale(c, rough, .3, haut, [(24, .35, .02), (60, .25, .008)], strie=strie, rayon_=.95)
def chevre():
    "des rondelles de bûche, croûte comprise, à peine gratinées"
    def co(u, v, r, a, k): no = fbm(u, v, k, 14, 4); c = mixc(aplat(u.shape, (.86, .80, .66)), .5+.6*no, (.92, .88, .78)); c = mixc(c, ss(.1, .7, fbm(u, v, k+4, 7, 4))*ss(.95, .5, r)*.8, (.62, .33, .09)); c = mixc(c, np.exp(-((r-.86)/.035)**2)*.55, (.74, .60, .36)); return mixc(c, ss(.88, .96, r), (.62, .56, .46)), .55+.1*no
    D = []
    for k, (x, y) in enumerate(places(10, .56, 33, rmax=.86)):
        g = np.random.default_rng(80+k); e = g.uniform(.19, .215)
        for V, F_, m, at in preleve([galette('chevre', mBan, 0, 0, g.uniform(0, TAU), lambda a: e*(1+.03*np.cos(3*a)), .05, co, g, enf=0, exp=11)]): V = V.copy(); V[:, 2] += EP+.012-V[:, 2].min(); V[:, 0] += x; V[:, 1] += y; D.append((V, F_, m, at))
    return D
ETALES = dict(mozzarella=lambda: fondu((.78, .66, .44), (.86, .77, .57), (.74, .42, .13), (.34, .095, .016), 1.15, .22, .3), cheddar=lambda: fondu((.72, .22, .012), (.80, .30, .025), (.58, .14, .008), (.30, .055, .008), .8, .2, .25), chevre=chevre,
  nutella=lambda: etale(uni((.050, .0125, .0036), (.105, .029, .0085)), .36, .10, .0095, [(14, .10, .012)], spec=.16, strie=.8), lotus=lambda: etale(uni((.36, .135, .035), (.47, .20, .058)), .27, .4, .019, [(60, .35, .008), (150, .3, .004)]), confiture=confiture, beurre=beurre, fromage=fromage)

# ---------- ce qu'on ajoute ----------
mBan = Mat('banane', Specular_IOR_Level=.5, Coat_Weight=.2, Coat_Roughness=.2).sss(.35, (1, .7, .35), .05); mBan.attr('col', 'Base Color', 'Color'); mBan.attr('rough', 'Roughness'); mBan.bump([(38, .25, .008), (120, .2, .003)])
mFra = Mat('fraise', Specular_IOR_Level=.5, Coat_Weight=.45, Coat_Roughness=.12).sss(.25, (1, .3, .2), .05); mFra.attr('col', 'Base Color', 'Color'); mFra.attr('rough', 'Roughness'); mFra.bump([(30, .3, .010), (110, .2, .003)])
mMiel = Mat('miel', (.86, .36, .035), Roughness=.04, Transmission_Weight=.62, IOR=1.47, Coat_Weight=1, Coat_Roughness=.02).sss(.2, (1, .5, .1), .05)
def banane(x, y, g):
    def co(u, v, r, a, k):
        no = fbm(u, v, k, 20, 3); c = aplat(u.shape, (.90, .76, .44)); c = mixc(c, ss(.35, .75, r)*.5, (.93, .83, .58)); tri = .5+.5*np.cos(3*a+k); c = mixc(c, ss(.46, .18, r)*(.35+.4*tri), (.80, .58, .22)); c = mixc(c, np.exp(-((r-.24-.06*tri)/.045)**2)*ss(.3, .9, np.cos(3*a+k)*.5+.5+.3*no)*.85, (.20, .09, .03)); c = mixc(c, np.exp(-(((a*22/TAU) % 1-.5)/.16)**2)*ss(.4, .8, r)*ss(1, .85, r)*.18, (.80, .60, .28)); return mixc(c, ss(.93, 1, r)*.4, (.82, .62, .28)), .34+.06*no
    e = g.uniform(.125, .145); return [galette('banane', mBan, x, y, g.uniform(0, TAU), lambda a: e*(1+.025*np.cos(5*a)), .046, co, g, enf=0, exp=12)]
def fraise(x, y, g):
    e = g.uniform(.125, .148)
    def co(u, v, r, a, k):
        no = fbm(u, v, k, 14, 4); c = aplat(u.shape, (.66, .035, .022)); c = mixc(c, ss(.5, .05, r)*.7, (.86, .34, .22)); c = mixc(c, np.exp(-((r-.36)/.05)**2)*.5, (.70, .13, .08)); c = mixc(c, np.exp(-(((a*30/TAU+.2*no) % 1-.5)/.17)**2)*ss(.35, .5, r)*ss(.95, .75, r)*.5, (.84, .30, .20)); c = mixc(c, ss(.80, .93, r), (.50, .008, .008)); return mixc(c, ss(.9, .94, r)*ss(.6, .9, np.cos(a*24))*.7, (.85, .55, .16)), .24+.08*no
    return [galette('fraise', mFra, x, y, g.uniform(0, TAU), lambda a: e*(1.0+.20*np.cos(a)-.07*np.cos(2*a)+.05*np.cos(3*a)), .042, co, g, enf=0, exp=9)]
def places(n, ecart, graine, evite=(), rmax=.90):
    g = np.random.default_rng(graine); L = []; e = ecart
    while len(L) < n:
        for _ in range(3000):
            if len(L) >= n: break
            r = rmax*math.sqrt(g.random()); t = g.uniform(0, TAU); p = (r*math.cos(t), r*math.sin(t))
            if all(math.dist(p, q_) > e for q_ in L) and all(math.dist(p, q_) > e*.80 for q_ in evite): L.append(p)
        e *= .96
    return L
PLACES = {'banane': places(11, .42, 3)}; PLACES['fraise'] = places(11, .40, 8, PLACES['banane'])
PLACES['jambon'] = places(8, .46, 12); PLACES['champignon'] = places(9, .44, 15, PLACES['jambon']); PLACES['poulet'] = places(8, .42, 19, PLACES['jambon']+PLACES['champignon'])
def preleve(L):
    "reprend la géométrie produite par l'atelier pizza, pour pouvoir l'enrouler"
    D = []
    for o in L:
        me = o.data; V = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', V); F_ = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', F_); at = {}
        for n in ('col', 'rough'):
            if n in me.attributes:
                q_ = me.attributes[n]; k = 4 if n == 'col' else 1; b = np.empty(len(V)//3*k, np.float32); q_.data.foreach_get('color' if k == 4 else 'value', b); at[n] = b.reshape(-1, 4)[:, :3] if k == 4 else b
        D.append((V.reshape(-1, 3), F_.reshape(-1, 4), me.materials[0], at)); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return D
def garnir(nom):
    f = dict(banane=banane, fraise=fraise, jambon=jambon, champignon=champignon, poulet=poulet)[nom]; D = []
    for k, (x, y) in enumerate(PLACES[nom]):
        for V, F_, m, at in preleve(f(0, 0, np.random.default_rng(300+k))):
            V = V.copy(); V[:, 2] = (V[:, 2]-V[:, 2].min())*(.62 if nom == 'poulet' else .9)+EP+.012; V[:, 0] += x; V[:, 1] += y; D.append((V, F_, m, at))
    return D
def miel():
    t = np.linspace(0, 1, 1500); y = .80-1.6*t; lar = np.sqrt(np.clip(.90**2-y*y, 0, 1)); x = lar*np.sin(t*TAU*6.5)*(.93+.07*np.sin(t*31)); y = y+.03*np.sin(t*TAU*13); T_ = np.gradient(np.stack([x, y], -1), axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; e = .019*(1+.35*vn(t, 0*t, 3, 26))*np.clip(np.minimum(t, 1-t)*60, .1, 1)**.5; a = np.linspace(0, TAU, 18); q1 = np.cos(a)*e[:, None]; q2 = np.sin(a)*e[:, None]
    P = np.stack([x[:, None]-T_[:, 1:2]*q1, y[:, None]+T_[:, 0:1]*q1, EP+.024+.030+0*q1+np.where(q2 > 0, q2*.75, q2*1.6)], -1); return [(P, faces(*P.shape[:2]), mMiel.m, {})]
def masque():
    m = Mat('masque', (0, 0, 0), Roughness=1, Specular_IOR_Level=0, Emission_Color=(1, 1, 1, 1), Emission_Strength=1); return [(P, F_, m.m, {}) for P, F_, _, _ in etale(uni((1, 1, 1), (1, 1, 1)), 1, 0, .004, [(20, .1, .001)], rayon_=.985)]
GARNIR = {'masque': masque, **{n: (lambda n=n: garnir(n)) for n in PLACES}, 'miel': miel}

# ---------- la boîte : un carton plat qui se monte ----------
KR, CER = (.50, .30, .150), (.27, .008, .022)
def carton(nom, col):
    m = Mat(nom, col, Roughness=.72, Specular_IOR_Level=.3); tc = m.n('TexCoord').outputs['Object']; f = m.n('TexNoise', Scale=60, Detail=6); mp = m.n('Mapping'); mp.inputs['Scale'].default_value = (1, 9, 1); m.l(tc, mp.inputs[0]); m.l(mp.outputs[0], f.inputs['Vector']); r_ = m.n('ValToRGB'); r_.color_ramp.elements[0].position = .3; r_.color_ramp.elements[1].position = .72; r_.color_ramp.elements[0].color = (*[v*.80 for v in col], 1); r_.color_ramp.elements[1].color = (*[min(1, v*1.12) for v in col], 1); m.l(f.outputs[0], r_.inputs[0]); m.l(r_.outputs[0], m.I['Base Color']); return m.bump([(90, .12, .004)])
mKr = carton('kraft', KR); mEnc = Mat('encre', CER, Roughness=.5); mPap = Mat('papier', (.90, .84, .74), Roughness=.6)
LB, PB, HB, EC = 2.62, .74, .50, .016
def vide(nom, parent=None, loc=(0, 0, 0)): o = bpy.data.objects.new(nom, None); COL.objects.link(o); o.parent = parent; o.location = loc; return o
def panneau(nom, parent, l, p, y0, m=None, x0=0, ep=EC):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = nom; o.data.transform(Matrix.Translation((x0, y0+p/2, 0))@Matrix.Diagonal((l, p, ep, 1))); o.parent = parent; b = o.modifiers.new('b', 'BEVEL'); b.width = .005; b.segments = 2; o.data.materials.append((m or mKr).m); return o
def texte(t, taille, parent, loc, m, rot=(0, 0, 0)):
    c_ = bpy.data.curves.new(t, 'FONT'); c_.body = t; c_.font = bpy.data.fonts.load(os.path.join(ICI, '..', 'caprasimo.ttf'), check_existing=True); c_.size = taille; c_.align_x = 'CENTER'; c_.align_y = 'CENTER'; c_.extrude = .0008; c_.materials.append(m.m); o = bpy.data.objects.new(t, c_); COL.objects.link(o); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o
def boite():
    B = {}; r_ = B['r'] = vide('boite'); panneau('fond', r_, LB, PB, -PB/2)
    B['av'] = vide('av', r_, (0, -PB/2, 0)); panneau('avant', B['av'], LB, HB, -HB); texte('Miel & Zaatar', .25, B['av'], (0, -HB/2, -EC/2-.001), mEnc, (PI, 0, 0))
    B['ar'] = vide('ar', r_, (0, PB/2, 0)); panneau('arriere', B['ar'], LB, HB, 0)
    B['cv'] = vide('cv', B['ar'], (0, HB, 0)); panneau('couvercle', B['cv'], LB+.03, PB+.02, 0); B['ra'] = vide('ra', B['cv'], (0, PB+.02, 0)); panneau('rabat', B['ra'], LB-.06, .17, 0)
    for s, n in ((-1, 'g'), (1, 'd')): B[n] = vide(n, r_, (s*(LB/2), 0, 0)); o = panneau('cote', B[n], HB, PB-.04, -(PB-.04)/2, x0=s*HB/2)
    # une étiquette collée sur le couvercle
    bpy.ops.mesh.primitive_cylinder_add(radius=.27, depth=.006, vertices=96, location=(0, 0, 0)); e = B['et'] = bpy.context.object; e.data.materials.append(mEnc.m); e.parent = B['cv']; e.location = (0, PB/2, -EC/2-.004)
    texte('M&Z', .22, e, (0, 0, -.0045), mPap, (PI, 0, 0)); return B
def poser_boite(B, i):
    ouvre = va(ROULE+3, LEVE+2, i); vis = i > ROULE+2
    for o in S.objects:
        q_ = o
        while q_ and q_ != B['r']: q_ = q_.parent
        if q_: o.hide_render = not vis
    B['r'].location = (0, .0, EC/2+.001); B['r'].scale = (.80+.20*ouvre, max(.05, ouvre), 1); dr = va(ROULE+4, POSE-2, i); D90 = PI/2
    B['av'].rotation_euler = (-D90*dr, 0, 0); B['ar'].rotation_euler = (D90*dr, 0, 0); B['g'].rotation_euler = (0, D90*(.45+.55*dr), 0); B['d'].rotation_euler = (0, -D90*(.45+.55*dr), 0)
    cl = va(POSE+4, FERME, i); B['cv'].rotation_euler = ((1.35*(1-dr)-.42*dr)*(1-cl)+D90*cl, 0, 0); B['ra'].rotation_euler = (.5*dr*(1-cl)+D90*va(FERME-9, FERME+1, i), 0, 0)
    c_ = va(FERME+2, FERME+7, i); B['et'].hide_render = c_ <= 0; B['et'].scale = (1.35-.35*c_,)*2+(1,)
    for q_ in B['et'].children: q_.hide_render = c_ <= 0

# ---------- lumière, caméra, rendu ----------
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); SOL = bpy.context.object; SOL.is_shadow_catcher = True
lampe((-2.8, 3.4, 4.4), (0, 0, 0), 2.4, 470, (1, .91, .78), 1.8); lampe((4.4, .6, 3.6), (0, 0, 0), 2, 120, (1, .87, .72)); lampe((-1, -4.8, 4.4), (0, 0, 0), 3.4, 190, (1, .96, .90))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr')); b = next(x for x in t.nodes if x.type == 'BACKGROUND'); t.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .6
c = bpy.data.cameras.new('cam'); CAM = bpy.data.objects.new('cam', c); COL.objects.link(CAM); S.camera = CAM; c.lens = 88; CAM.location = (0, -5.55, 6.9); CAM.rotation_euler = (Vector((0, .02, .08))-CAM.location).to_track_quat('-Z', 'Y').to_euler()
r = S.render; r.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .06; y.adaptive_min_samples = 6; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 4; y.diffuse_bounces = 2; y.glossy_bounces = 2; y.transmission_bounces = 4; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 6
r.resolution_x = LARG; r.resolution_y = round(LARG*.86); r.film_transparent = True; r.use_persistent_data = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = -.42

if CALQUE == 'reperes':
    from bpy_extras.object_utils import world_to_camera_view as projeter
    bpy.context.view_layer.update(); D = {}
    for n, L in PLACES.items():
        D[n] = []
        for x, y_ in L: p = projeter(S, CAM, Vector((x, y_, EP))); q_ = projeter(S, CAM, Vector((x+.21, y_, EP))); D[n].append([round(p.x, 4), round(1-p.y, 4), round(q_.x-p.x, 4)])
    # où passe, image par image, un carré posé sur la crêpe encore à plat : de quoi faire glisser les calques avec elle
    D['_glisse'] = [[[v.x*LARG, (1-v.y)*r.resolution_y] for v in (projeter(S, CAM, Vector((x, y_-va(0, ROULE, k*PAS_I)*R*1.08, EP+.02))) for x, y_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)))] for k in range(25)]
    json.dump(D, open(f'{SORTIE}/reperes.json', 'w')); print('IMG reperes'); sys.exit()
if CALQUE.startswith('portion:'):
    n = CALQUE.split(':')[1]; c.lens = 92; CAM.location = (0, -3.42, 3.54); CAM.rotation_euler = (Vector((0, 0, .08))-CAM.location).to_track_quat('-Z', 'Y').to_euler(); g = np.random.default_rng(4)
    for j in range(9):
        rr = .30*math.sqrt((j+.4)/9); a = j*2.4; M_ = Matrix.Translation((rr*math.cos(a), rr*math.sin(a), .17*(1-rr/.3)+.02*(j % 3)+.03))@Matrix.Rotation(g.uniform(-.4, .4), 4, 'X')@Matrix.Rotation(g.uniform(-.4, .4), 4, 'Y')
        for o in dict(banane=banane, fraise=fraise)[n](0, 0, g): o.matrix_world = M_
    r.resolution_x, r.resolution_y = LARG, LARG; r.filepath = f'{SORTIE}/portion-{n}.png'; bpy.ops.render.render(write_still=True); print('IMG', CALQUE); sys.exit()
def creer(donnees): return [(obj('x', V, F_, m, at), np.asarray(V, np.float64)) for V, F_, m, at in donnees]
tout = CALQUE.split(':')[1].split('+') if ':' in CALQUE else [] if CALQUE == 'crepe' else [CALQUE]
seul = CALQUE != 'crepe' and ':' not in CALQUE; COR = creer(crepe()); MOB = list(COR); BO = boite()
for n in tout: MOB += creer((ETALES.get(n) or GARNIR[n])())
if CALQUE == 'masque': y.samples = 6; y.use_denoising = False; y.max_bounces = 0
if seul:
    SOL.hide_render = True
    for o, _ in COR: o.is_holdout = True
    for o in S.objects:
        q_ = o
        while q_ and q_ != BO['r']: q_ = q_.parent
        if q_ and o.type in ('MESH', 'FONT'): o.is_holdout = True
for k in IMAGES:
    i = k*PAS_I
    f = f"{SORTIE}/{CALQUE.replace(':', '-')}-{k:03d}.png"
    if os.path.exists(f): continue
    t0 = time.time(); poser_boite(BO, i)
    for o, P in MOB: V = deplier(P, i); o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); o.data.update()
    r.filepath = f; bpy.ops.render.render(write_still=True); print('IMG', CALQUE, k, round(time.time()-t0, 1), flush=True)
