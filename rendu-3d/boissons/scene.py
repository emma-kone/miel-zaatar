"""Verres, tasses, blender et garnitures des boissons. Le site verse lui-même le liquide : ici on calcule la vaisselle, un liquide blanc à teinter et les objets.
blender -b -P scene.py -- <sortie absolue> <largeur> <échantillons> <nom> ...   (sans nom : tout ; une image déjà présente est sautée)
Les profils intérieurs et les cadrages viennent de src/constants/verres.json, que le site lit aussi."""
import sys, os, json
ICI_B = os.path.dirname(os.path.abspath(__file__)); AT = os.path.join(ICI_B, '..', 'ateliers'); __file__ = AT+'/scene.py'; src_a = open(__file__, encoding='utf8').read()
exec(compile(src_a[:src_a.index('FAMILLES = {')], 'ateliers.py', 'exec'))
VERRES = json.load(open(os.path.join(ICI_B, '..', '..', 'src', 'constants', 'verres.json'), encoding='utf8')); INC = 70

# ---------- matières ----------
def vitre(nom, teinte=(1, 1, 1)): return Mat(nom, teinte, Roughness=0, IOR=1.46, Transmission_Weight=1)
mVer = vitre('verre', (.985, .995, .99)); mBla = Mat('blanc', (.80, .80, .80), Roughness=.30, Coat_Weight=.25, Coat_Roughness=.1).sss(.25, (1, 1, 1), .08)
mPor = Mat('porcelaine', (.86, .83, .77), Roughness=.16, Coat_Weight=.6, Coat_Roughness=.04).sss(.12, (1, .8, .6), .04); mLis = Mat('lisere', (.27, .012, .028), Roughness=.2, Coat_Weight=.6)
mAci = Mat('acier', (.72, .71, .69), Metallic=1, Roughness=.16); mEma = Mat('email', (.30, .010, .028), Roughness=.22, Coat_Weight=.9, Coat_Roughness=.03); mNoi = Mat('caoutchouc', (.035, .030, .032), Roughness=.42)
mCrem = Mat('creme', (.88, .83, .73), Roughness=.42, Coat_Weight=.12).sss(.3, (1, .85, .65), .06).bump([(38, .1, .006)])

# ---------- vaisselle ----------
def lisse(P, n=90):
    "le profil du site, arrondi par une courbe monotone (la même que dans utils/versement.ts)"
    P = np.asarray(P, float); t = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); u = np.linspace(0, t[-1], n); L = []
    for q_ in P.T:
        d = np.gradient(q_, t); k = np.clip(np.searchsorted(t, u)-1, 0, len(t)-2); h = t[k+1]-t[k]; s_ = (u-t[k])/h
        L.append((2*s_**3-3*s_**2+1)*q_[k]+(s_**3-2*s_**2+s_)*h*d[k]+(3*s_**2-2*s_**3)*q_[k+1]+(s_**3-s_**2)*h*d[k+1])
    return np.maximum(L[0], .001), L[1]
def ferme(nom, m, r, z, na=300): return coque(nom, m, np.asarray(r), np.asarray(z), na=na)
def tube(nom, m, P, ray, na=28):
    "un tuyau le long des points P"
    P = np.asarray(P, float); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; ray = np.broadcast_to(ray, len(P)); a = np.linspace(0, TAU, na); u = np.cross(T_, [0, 1, 0]); mauvais = np.linalg.norm(u, axis=1) < .2; u[mauvais] = np.cross(T_[mauvais], [1, 0, 0]); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(T_, u)
    V = P[:, None]+ray[:, None, None]*(np.cos(a)[None, :, None]*u[:, None]+np.sin(a)[None, :, None]*v[:, None]); return obj(nom, V, faces(len(P), na), m.m)
def courbe(P, n=80):
    "points de passage -> courbe souple"
    P = np.asarray(P, float); t = np.arange(len(P)); u = np.linspace(0, len(P)-1, n); k = np.clip(u.astype(int), 0, len(P)-2); s_ = (u-k)[:, None]; g = np.gradient(P, axis=0); return (2*s_**3-3*s_**2+1)*P[k]+(s_**3-2*s_**2+s_)*g[k]+(3*s_**2-2*s_**3)*P[k+1]+(s_**3-s_**2)*g[k+1]
def paroi(nom, ep, fond=0, pied=None):
    "verre plein : la paroi intérieure, le buvant arrondi, puis l'extérieur jusqu'au sol"
    r, z = lisse(VERRES[nom]['interieur']); p = np.linspace(0, PI, 12); R_, H_ = r[-1], z[-1]; bord = (R_+ep/2-ep/2*np.cos(p), H_+ep/2*np.sin(p)); ext = pied or ([r[k]+ep for k in range(len(r)-2, 14, -6)]+[r[14]+ep, r[14]+ep-.03, .001], [z[k] for k in range(len(r)-2, 14, -6)]+[.05, .0, .0])
    return ferme(nom, mVer, np.concatenate([r, bord[0], ext[0]]), np.concatenate([z, bord[1], ext[1]]))
def tasse(nom, soucoupe, anse):
    r, z = lisse(VERRES[nom]['interieur']); ep = .045; p = np.linspace(0, PI, 12); L = []
    k = np.arange(len(r)-2, 20, -3); rp = r[20]*.72; L.append(ferme('tasse', mPor, np.concatenate([r, r[-1]+ep/2-ep/2*np.cos(p), r[k]+ep, [rp+.04, rp+.02, rp-.03, .001]]), np.concatenate([z, z[-1]+ep/2*np.sin(p), z[k]-.02, [.13, .06, .06, .08]])))
    a = np.linspace(0, TAU, 200); L.append(tube('lisere', mLis, np.stack([(r[-1]+ep*.62)*np.cos(a), (r[-1]+ep*.62)*np.sin(a), 0*a+z[-1]+ep*.36], -1), .011, 10))
    x0, H_, e = r[-1], z[-1], anse; P = courbe([(x0*.93, 0, H_*.80), (x0+e*.55, 0, H_*.88), (x0+e, 0, H_*.66), (x0+e*.72, 0, H_*.44), (x0*.80, 0, H_*.36)]); L.append(tube('anse', mPor, P, .058*(H_/.98)**.5))
    s_ = np.array([.001, .45, .55, .60, .8, .97, 1.0, 1.01, .99, .8, .55, .001])*soucoupe; zz = np.array([.05, .05, .055, .075, .10, .155, .17, .155, .135, .06, .0, .0]); R_, Z_ = courbe(np.stack([s_, zz], -1), 160).T; L.append(ferme('soucoupe', mPor, np.maximum(R_, .001), Z_)); L.append(tube('lisere2', mLis, np.stack([.93*soucoupe*np.cos(a), .93*soucoupe*np.sin(a), 0*a+.146], -1), .010, 10)); return L
def verre_shake():
    r, z = lisse(VERRES['verre-shake']['interieur']); ep = .05; k = np.arange(len(r)-2, 12, -4); return [paroi('verre-shake', ep, pied=(np.concatenate([r[k]+ep, [.24, .17, .20, .36, .55, .60, .57, .001]]), np.concatenate([z[k]-.01, [.46, .36, .25, .15, .10, .05, .0, .0]])))]
def bol():
    L = [paroi('bol', .055)]; P = courbe([(.84, 0, 2.62), (1.30, 0, 2.70), (1.52, 0, 2.30), (1.46, 0, 1.50), (1.22, 0, .92), (.78, 0, .84)]); L.append(tube('anse', mVer, P, .10, 40)); a = np.linspace(-.62, .62, 60); r_ = .915+0*a
    for k in range(5): z = .75+.42*k; e = .30 if k % 2 else .46; a = np.linspace(-PI/2-e/2, -PI/2+e/2, 30); r_ = .70+.095*z; L.append(tube('trait', mCr, np.stack([r_*np.cos(a), r_*np.sin(a), 0*a+z], -1), .010, 8))
    return L
def lames():
    L = [ferme('axe', mAci, np.array([.001, .07, .09, .16, .16, .001]), np.array([.36, .35, .22, .20, .12, .12]), 60)]
    for k, inc in enumerate((.35, -.15, .35, -.15)):
        o = plaque('lame', None, (.42, .10, .016), (.24, 0, 0), mAci); o.matrix_world = Matrix.Translation((0, 0, .30))@Matrix.Rotation(k*PI/2+.4, 4, 'Z')@Matrix.Rotation(-inc, 4, 'Y')@Matrix.Rotation(.2, 4, 'X'); L.append(o)
    return L
def socle():
    "bloc moteur émaillé, bouton d'acier et nom de la maison ; le bol se pose à z = 0"
    c_ = [(.001, -.02), (.66, -.02), (.70, -.05), (.70, -.16), (.78, -.22), (.84, -.30), (1.02, -1.15), (1.06, -1.30), (1.04, -1.38), (.98, -1.42), (.001, -1.42)]; P = np.asarray(c_); L = [ferme('bloc', mEma, *np.concatenate([np.linspace(P[k], P[k+1], 14, endpoint=False) for k in range(len(P)-1)]+[P[-1:]]).T)]; L.append(ferme('bague', mAci, np.array([.60, .735, .75, .735, .60]), np.array([.05, .05, -.05, -.15, -.15])))
    y0 = -.965; r_ = vide('bouton', None, (0, y0, -.92)); r_.rotation_euler = (PI/2+.2, 0, 0)
    for ray, h, m in ((.20, .05, mAci), (.145, .15, mAci), (.10, .17, mNoi)): bpy.ops.mesh.primitive_cylinder_add(radius=ray, depth=h, vertices=96, location=(0, 0, h/2)); o = bpy.context.object; o.parent = r_; o.data.materials.append(m.m); b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 3; bpy.ops.object.shade_smooth(); L.append(o)
    t = texte('Miel & Zaatar', .21, None, (0, -.925, -.50), mCr, (PI/2+.2, 0, 0)); return L
def couvercle(): return [ferme('couvercle', mNoi, np.array([.001, .30, .33, .34, .36, .90, .955, .965, .95, .86, .84, .84, .001]), np.array([.42, .42, .40, .20, .17, .15, .12, .02, -.02, -.02, -.10, -.22, -.22]))]

# ---------- à emporter ----------
mPla = vitre('plastique', (.97, .985, .985)); mKra = Mat('kraft', (.42, .235, .105), Roughness=.85).bump([(70, .12, .004), (240, .2, .002)]); mTran = Mat('tranche', (.50, .31, .16), Roughness=.9); mCer = Mat('carton cerise', (.27, .012, .028), Roughness=.42, Coat_Weight=.2); mAlu = Mat('alu', (.80, .80, .79), Metallic=1, Roughness=.24)
def nom_rond(t, taille, z0, ray, m):
    "le nom de la maison, imprimé autour d'une paroi (ray : rayon selon la hauteur)"
    c_ = bpy.data.curves.new('t', 'FONT'); c_.body = t; c_.font = bpy.data.fonts.load(os.path.join(ICI_B, '..', 'caprasimo.ttf'), check_existing=True); c_.size = taille; c_.align_x = 'CENTER'; c_.align_y = 'CENTER'; c_.resolution_u = 24; o = bpy.data.objects.new('t', c_); COL.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for v in me.vertices: z = v.co.y+z0; r_ = float(ray(z))+.006; a = v.co.x/r_; v.co = (r_*math.sin(a), -r_*math.cos(a), z)
    me.materials.clear(); me.materials.append(m.m); o = bpy.data.objects.new('nom', me); COL.objects.link(o); return o
def ray_de(nom, ep): r, z = lisse(VERRES[nom]['interieur']); return lambda h: np.interp(h, z[12:], r[12:])+ep
def ourlet(m, R_, z, e=.035): a = np.linspace(0, TAU, 240); return tube('ourlet', m, np.stack([R_*np.cos(a), R_*np.sin(a), 0*a+z], -1), e, 16)
def gobelet():
    r, z = lisse(VERRES['gobelet']['interieur']); ep = .022; k = np.arange(len(r)-1, 12, -4); return [ferme('gobelet', mPla, np.concatenate([r, r[k]+ep, [.52, .50, .46, .001]]), np.concatenate([z, z[k], [.04, .0, .06, .07]])), ourlet(mPla, .885, 2.5)]
def gobelet_nom(): return [nom_rond('Miel & Zaatar', .25, 1.45, ray_de('gobelet', .03), mCr)]
def tasse_carton():
    r, z = lisse(VERRES['tasse-carton']['interieur']); ep = .02; f = ray_de('tasse-carton', ep); h = np.linspace(.0, 2.0, 60); L = [ferme('dedans', mPapier, r, z), ferme('dehors', mCer, f(h), h), ourlet(mPapier, .768, 2.0, .032)]
    h = np.linspace(.62, 1.46, 40); a, b = f(h)+.004, f(h)+.030; L.append(ferme('manchon', mKra, np.concatenate([a[:1], b, a[-1:]]), np.concatenate([h[:1], h, h[-1:]]))); L.append(nom_rond('Miel & Zaatar', .225, 1.04, lambda q_: f(q_)+.028, mEnc)); return L
def couvercle_chaud():
    "il se pose sur le bord : z = 0 au ras du gobelet"
    L = [ferme('couvercle', mNoi, np.array([.001, .50, .55, .57, .64, .67, .70, .715, .735, .80, .835, .84, .82, .80]), np.array([.10, .10, .11, .15, .235, .245, .225, .17, .07, .055, .03, -.06, -.13, -.13]))]; o = plaque('bec', None, (.20, .05, .03), (0, -.605, .205), Mat('trou', (.004, .004, .004), Roughness=.9)); L.append(o); return L
def couvercle_plat():
    P = np.array([(.10, .05), (.50, .05), (.56, .06), (.60, .12), (.74, .13), (.80, .10), (.88, .07), (.95, .04), (.955, -.08), (.94, -.12)]); k = P[::-1]-np.array([.018, .018]); return [ferme('plat', mPla, np.concatenate([P[:, 0], k[:, 0]]), np.concatenate([P[:, 1], k[:, 1]]))]
def couvercle_dome():
    a = np.linspace(.30, PI/2, 50); P = np.concatenate([np.stack([.90*np.sin(a)**.85, .10+1.42*np.cos(a)**.9], -1), [(.92, .07), (.95, .04), (.955, -.08), (.94, -.12)]]); k = P[::-1]-np.array([.016, .010]); return [ferme('dome', mPla, np.concatenate([P[:, 0], k[:, 0]]), np.concatenate([P[:, 1], k[:, 1]])), ourlet(mPla, float(P[0, 0]), float(P[0, 1]), .022)]
CAN = np.array([(.001, .10), (.42, .10), (.48, .0), (.52, .03), (.62, .17), (.63, .24), (.63, 2.02), (.62, 2.09), (.53, 2.27), (.525, 2.31), (.55, 2.34), (.54, 2.36), (.51, 2.35), (.495, 2.28), (.001, 2.28)])
def canette():
    L = [ferme('can', mAlu, CAN[:, 0], CAN[:, 1], 360), ferme('laque', mPor, np.array([.632, .634, .634, .632]), np.array([.24, .25, 2.01, 2.02]))]; o = plaque('languette', None, (.17, .30, .02), (0, -.10, 2.31), mAlu); L.append(o); return L
def canette_corps(): return [ferme('laque', mBla, np.array([.636, .636]), np.array(h)) for h in ((.24, .72), (.80, 1.86), (1.94, 2.02))]
def bouteille():
    r, z = lisse(VERRES['bouteille']['interieur']); ep = .035; k = np.arange(len(r)-1, 14, -3); L = [ferme('bouteille', mVer, np.concatenate([r, r[k]+ep, [.52, .44, .001]]), np.concatenate([z, z[k], [.04, .0, .03]])), ourlet(mVer, .215, 3.26, .035)]
    a, h = np.meshgrid(np.linspace(0, TAU, 420), np.array([0, .16, .21, .225]), indexing='ij'); q_ = np.array([.268, .245, .20, .001]); R_ = q_[None]+.012*np.cos(a*21)*np.array([1, .3, 0, 0])[None]; L.append(obj('capsule', np.stack([R_*np.cos(a), R_*np.sin(a), 3.29+h], -1), faces(*R_.shape), mEma.m)); return L
def porte(devant=False):
    "support en kraft : la boisson se cale dans le trou, l'avant la cache ensuite"
    L_, P_, H_, e, R_ = 2.7, 2.1, .95, .035, .75; r_ = vide('porte'); a = np.linspace(PI, TAU, 700) if devant else np.linspace(0, TAU, 1400); b = np.minimum(L_/2/np.maximum(np.abs(np.cos(a)), 1e-6), P_/2/np.maximum(np.abs(np.sin(a)), 1e-6)); an = np.stack([np.stack([q_*np.cos(a), q_*np.sin(a), 0*a+h], -1) for q_, h in ((b, H_), (R_, H_), (R_, H_-e), (b, H_-e))]); L = [obj('dessus', an, faces(*an.shape[:2])[:, ::-1], mKra.m)]
    for p in L[0].data.polygons: p.use_smooth = False
    plaque('avant', r_, (L_, e, H_), (0, -P_/2, H_/2), mKra); texte('Miel & Zaatar', .36, r_, (0, -P_/2-e/2-.002, .47), mEnc, (PI/2, 0, 0))
    if not devant: [plaque('cote', r_, (e, P_, H_), (s_*L_/2, 0, H_/2), mKra) for s_ in (-1, 1)]; plaque('arriere', r_, (L_, e, H_), (0, P_/2, H_/2), mKra); plaque('fond', r_, (L_, P_, e), (0, 0, e/2), mKra)
    return L

# ---------- liquide à teinter ----------
def corps(nom):
    r, z = lisse(VERRES[nom]['interieur']); H_ = z[-1]; return [ferme('corps', mBla, np.concatenate([r*.995, [r[-1]*.5, .001]]), np.concatenate([z+.004, [H_, H_]]))]
def disque(relief_, m, coul=None, na=700, nr=360):
    U, A_ = np.meshgrid(np.linspace(.001, 1, nr), np.linspace(0, TAU, na), indexing='ij'); x, y = U*np.cos(A_), U*np.sin(A_); h, c = relief_(x, y, U); return [obj('surface', np.stack([x, y, h], -1), faces(*x.shape), m.m, {} if c is None else dict(col=np.clip(c, .003, 1), rough=.42+0*x))]
def bulles(x, y, U, n, graine, bord=.0, rmax=.03):
    "petites bulles crevées et entières"
    g = np.random.default_rng(graine); h = np.zeros_like(x)
    for _ in range(n):
        r_ = 1-abs(g.normal())*bord if bord else math.sqrt(g.random()); a = g.uniform(0, TAU); q_ = .006+rmax*g.random()**4; d = np.hypot(x-r_*.985*math.cos(a), y-r_*.985*math.sin(a))/q_; k = d < 1; h[k] = np.maximum(h[k], q_*.55*np.sqrt(1-d[k]**2))
    return h
mSur = Mat('surface', Roughness=.35, Coat_Weight=.3, Coat_Roughness=.08).sss(.15, (1, .8, .6), .03); mSur.attr('col', 'Base Color', 'Color'); mLiq = Mat('nappe', (.80, .80, .80), Roughness=.07, Coat_Weight=.5, Coat_Roughness=.02); mMou = Mat('mousse', (.84, .84, .84), Roughness=.5).sss(.25, (1, .9, .8), .04).bump([(60, .12, .006), (170, .12, .004)])
menisque = lambda U: .02*ss(.90, 1, U)**2
def s_lisse(): return disque(lambda x, y, U: (menisque(U)+.004*fbm(x, y, 3, 2.5, 3), None), mLiq)
def s_mousse(): return disque(lambda x, y, U: (menisque(U)+.018*fbm(x, y, 5, 3, 4)+bulles(x, y, U, 900, 3)+bulles(x, y, U, 260, 5, .05, .045), None), mMou)
def s_crema():
    def f(x, y, U):
        wx, wy = x+.18*fbm(x, y, 2, 2.2, 3), y+.18*fbm(x, y, 7, 2.2, 3); n = fbm(wx, wy, 1, 3.2, 5); n2 = fbm(wx*3, wy, 9, 6, 4); c = mixc(col_(x, (.30, .125, .032)), .5+.7*n, (.44, .21, .065)); c = mixc(c, ss(.1, .8, n2+.3*n)*.7, (.25, .085, .022)); c = mixc(c, ss(.86, 1, U)*.8, (.20, .062, .016)); return menisque(U)+.004*n+bulles(x, y, U, 420, 8)*.4+bulles(x, y, U, 160, 4, .05, .02)*.6, c
    return disque(f, mSur)
def s_cacao():
    def f(x, y, U): n = fbm(x, y, 3, 26, 4); d = ss(.95, .15, U+.1*fbm(x, y, 6, 3, 3)); c = mixc(col_(x, (.86, .79, .68)), ss(-.1, .5, n+1.1*d-.75), (.17, .062, .022)); c = mixc(c, ss(.80, .93, U)*.75, (.50, .25, .085)); return menisque(U)+.05*(1-U**4)+.012*fbm(x, y, 5, 3, 4)+bulles(x, y, U, 300, 5, .05, .04), c
    return disque(f, mSur)

# ---------- ce qu'on ajoute ----------
def glacon(k):
    g = np.random.default_rng(40+k); bpy.ops.mesh.primitive_cube_add(size=.62); o = bpy.context.object; o.scale = tuple(g.uniform(.88, 1.06, 3)); bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = .09; b.segments = 6; s_ = o.modifiers.new('s', 'SUBSURF'); s_.levels = s_.render_levels = 2; d = o.modifiers.new('d', 'DISPLACE'); d.strength = .05; t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = .35; d.texture = t; bpy.ops.object.shade_smooth()
    o.data.materials.append(vitre('glace', (.97, .99, 1)).bump([(5, .15, .02)]).m); o.rotation_euler = tuple(g.uniform(-.5, .5, 2))+(g.uniform(0, 1.5),); return [o]
def paille():
    "paille en papier à rayures, pied en (0, 0, 0)"
    r_, H_ = .085, 3.9; Z, A_ = np.meshgrid(np.linspace(0, H_, 900), np.linspace(0, TAU, 90), indexing='ij'); m = Mat('paille', Roughness=.6).bump([(80, .1, .003)]); m.attr('col', 'Base Color', 'Color'); q_ = (Z/.46+A_/TAU) % 1; c = mixc(col_(Z, (.88, .84, .76)), ss(.0, .02, q_)*ss(.52, .50, q_), (.50, .018, .035)); L = []
    for r2, s_ in ((r_, 1), (r_*.84, .35)): L.append(obj('paille', np.stack([r2*np.cos(A_), r2*np.sin(A_), Z], -1), faces(*Z.shape)[:, ::-1], m.m, dict(col=c*s_)))
    b = np.linspace(r_*.84, r_, 3); L.append(coque('bout', mPapier, b, 0*b+H_, na=60)); return ech(L, 1, ry=.17)
mPapier = Mat('papier', (.88, .84, .76), Roughness=.7)
def rondelle(ecorce, blanc, pulpe, pulpe2, n, R_=.52):
    "tranche d'agrume fendue, dressée face à nous"
    U, A_ = np.meshgrid(np.linspace(.001, 1, 260), np.linspace(0, TAU, 700), indexing='ij'); x, y = U*np.cos(A_), U*np.sin(A_); q_ = np.abs((A_*n/TAU+.03*np.sin(A_*3)) % 1-.5)*2; seg = ss(.93, .86, q_+.12*ss(.25, .0, U))*ss(.82, .78, U+.05*(q_ > .6)*q_)*ss(.06, .12, U); fib = fbm(A_*9, U*2.2, 3, 4, 3); c = mixc(col_(x, blanc), seg, pulpe); c = mixc(c, seg*(.5+.7*fib), pulpe2); c = mixc(c, ss(.91, .95, U), ecorce); z = .035+.012*seg*(1+fib)-.05*ss(.94, 1, U)**2
    m = Mat('agrume', Roughness=.2, Coat_Weight=.5, Coat_Roughness=.08).sss(.35, (1, .6, .2), .08); m.attr('col', 'Base Color', 'Color'); L = [obj('face', np.stack([x*R_, y*R_, s_*z], -1), faces(*x.shape)[:, ::s_], m.m, dict(col=np.clip(c, .003, 1))) for s_ in (1, -1)]; a = np.linspace(0, TAU, 300); L.append(tube('zeste', Mat('zeste', ecorce, Roughness=.35).bump([(60, .4, .01)]), np.stack([R_*.99*np.cos(a), R_*.99*np.sin(a), 0*a], -1), .034, 14)); return ech(L, 1, rx=PI/2, rz=.22)
def feuille(L_, l_, k, x, y, z, rz, rx):
    u, v = np.meshgrid(np.linspace(0, 1, 120), np.linspace(-1, 1, 60), indexing='ij'); larg = l_*np.sin(PI*u**.75)**.85*(1+.05*np.abs(((u*11) % 1)-.5)); X, Y = v*larg, u*L_; ner = np.exp(-(((u*8+np.abs(v)*1.6) % 1-.5)/.12)**2); Z = .10*L_*np.sin(u*PI)+.18*larg*v**2-.02*L_*ner*(1-np.abs(v))+.012*fbm(X*4, Y*4, k, 3, 3); c = mixc(col_(X, (.055, .20, .025)), .5+.5*fbm(X, Y, k, 9, 3), (.11, .31, .045)); c = mixc(c, np.maximum(ner*.35, np.exp(-(v/.05)**2)*.7), (.25, .45, .12)); return ech([obj('menthe', np.stack([X, Y, Z], -1), faces(*X.shape), mFeu.m, dict(col=c, rough=.42+0*X))], 1, x, y, z, rz, rx)
def menthe(): return [o for k in range(9) for o in feuille(.50-.022*k, .15-.006*k, k, 0, 0, .03*k, k*2.4+.4, .25+.12*k)]
def fraise_entiere():
    t, a = np.meshgrid(np.linspace(0, PI, 220), np.linspace(0, TAU, 360), indexing='ij'); r = .30*np.sin(t)**.8*(1+.18*np.cos(t)); x, y, z = r*np.cos(a), r*np.sin(a), .40*np.cos(t); gx = (a*14/TAU+.5*(np.floor(t*9) % 2)) % 1-.5; gt = (t*9) % 1-.5; gr = np.exp(-((gx/.13)**2+(gt/.2)**2))*(np.sin(t) > .25); k = 1-.10*gr; c = mixc(col_(x, (.50, .012, .012)), .5+.5*fbm(x, y, z, 6, 3), (.62, .035, .022)); c = mixc(c, ss(.35, .42, z)*.6, (.80, .45, .30)); c = mixc(c, ss(.55, .8, gr), (.80, .52, .14)); m = Mat('fraise', Roughness=.22, Coat_Weight=.5, Coat_Roughness=.1).sss(.2, (1, .3, .2), .05); m.attr('col', 'Base Color', 'Color')
    L = [obj('fraise', np.stack([x*k, y*k, z], -1), faces(*x.shape), m.m, dict(col=c))]; L += [o for k_ in range(8) for o in feuille(.24, .055, k_, 0, 0, .37, k_*TAU/8, -.1)]
    bpy.context.view_layer.update(); M_ = Matrix.Rotation(.45, 4, 'Y')@Matrix.Rotation(.35, 4, 'X')
    for o in L: o.matrix_world = M_@o.matrix_world
    return L
def cerise():
    t, a = np.meshgrid(np.linspace(0, PI, 160), np.linspace(0, TAU, 260), indexing='ij'); r = .20*(1-.22*np.exp(-(t/.35)**2)); m = Mat('cerise', (.42, .006, .012), Roughness=.08, Coat_Weight=1).sss(.3, (1, .1, .08), .06); return [obj('cerise', np.stack([r*np.sin(t)*np.cos(a), r*np.sin(t)*np.sin(a), r*np.cos(t)], -1), faces(*t.shape), m.m), tube('queue', Mat('queue', (.16, .16, .03), Roughness=.5), courbe([(0, 0, .14), (.03, 0, .34), (.14, 0, .58)]), np.linspace(.016, .024, 80), 10)]

# ---------- chantilly tirée à la poche ; mêmes formules que le site pour suivre la douille ----------
TOURS, HC = 4.2, 1.05
def spire(u): return .60*(1-u)**.8, .16+HC*u**1.05, u*TOURS*TAU
def creme(k=1.):
    u = np.linspace(0, max(.02, k), int(900*k)+30); R_, Z_, a = spire(u); P = np.stack([R_*np.cos(a), R_*np.sin(a), Z_], -1); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; n1 = np.cross(T_, [0, 0, 1.]); n1 /= np.linalg.norm(n1, axis=1)[:, None]+1e-6; n2 = np.cross(n1, T_); b = np.linspace(0, TAU, 90); ray = (.25*(1-u)**.42+.005)*ss(0, .02, u)*np.where(k < 1, np.sqrt(np.clip((k-u)/.02, 0, 1)), 1)
    et = .94+.30*np.abs(np.cos(b[None]*3.5+a[:, None]*.6))**.8; V = P[:, None]+(ray[:, None]*et)[..., None]*(np.cos(b)[None, :, None]*n1[:, None]+np.sin(b)[None, :, None]*n2[:, None]); return [obj('creme', V, faces(len(u), 90), mCrem.m), ferme('assise', mCrem, np.array([.001, .40, .62, .72, .70, .001]), np.array([.24, .22, .15, .06, -.04, -.04]))]
def galbe(z): h = 1-np.clip((z-.16)/HC, 0, 1); return .60*h**.8+.25*h**.42
def peau_creme(a, z):
    "rayon extérieur de la crème à l'angle a et à la hauteur z : la spire la plus proche"
    r_ = galbe(z)-.10*(1-np.clip((z-.16)/HC, 0, 1))
    for k in range(-1, 6): u = np.clip((a % TAU+k*TAU)/(TOURS*TAU), 0, 1); R_, Z_, _ = spire(u); ray = 1.12*(.25*(1-u)**.42+.012); r_ = np.maximum(r_, np.where(np.abs(z-Z_) < ray, R_+np.sqrt(np.clip(ray**2-(z-Z_)**2, 0, 1)), 0))
    return r_
def coulures(c1, c2):
    "sauce versée sur la pointe, qui descend en langues inégales"
    a = np.linspace(0, TAU, 900); s_ = np.linspace(0, 1, 260); S_, A_ = np.meshgrid(s_, a, indexing='ij'); ca, sa = np.cos(A_), np.sin(A_); lon = .40+.42*ss(-.25, .5, vn(ca, sa, 7, 3.2))+.12*vn(ca, sa, 2, 6); z = .16+HC-S_*lon*1.05; n = vn(ca, sa, z*3, 3); r_ = peau_creme(A_, z)+.045*np.sqrt(np.clip(1-S_**10, 0, 1))+.025*np.exp(-((S_-.93)/.05)**2)-.015; r_ = np.maximum(r_*ss(0, .04, S_), .001); m = Mat('coulis', Roughness=.12, Coat_Weight=.9, Coat_Roughness=.04).sss(.1, (1, .4, .2), .04); m.attr('col', 'Base Color', 'Color'); return [obj('coulis', np.stack([r_*ca, r_*sa, z+.07*ss(.06, 0, S_)], -1), faces(*z.shape)[:, ::-1], m.m, dict(col=mixc(col_(z, c1), .5+.5*n, c2)))]
def semis(faire, n, graine):
    g = np.random.default_rng(graine); L = []
    for _ in range(n): z = .20+HC*.92*g.random()**1.2; a = g.uniform(PI, TAU) if g.random() < .8 else g.uniform(0, PI); r_ = float(peau_creme(np.float64(a), np.float64(z)))+.012; L += faire(r_*math.cos(a), r_*math.sin(a), z, g)
    return L
VERM = [Mat(f'v{k}', c_, Roughness=.35) for k, c_ in enumerate(((.62, .03, .06), (.85, .45, .05), (.86, .80, .70), (.10, .30, .16), (.80, .30, .36)))]
def vermicelle(x, y, z, g): bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=1, location=(x, y, z)); o = bpy.context.object; o.scale = (.014, .014, .050); o.rotation_euler = tuple(g.uniform(0, 6, 3)); o.data.materials.append(VERM[g.integers(5)].m); bpy.ops.object.shade_smooth(); return [o]
def miette(x, y, z, g):
    q_ = lambda u, v, w, k: (mixc(aplat(u.shape, (.40, .165, .045)), .5+.6*fbm(u, v, w+k, 22, 3), (.55, .28, .095)), .7); t = .025+.05*g.random()**2; return ech([bloc('miette', mCle, 0, 0, (t, t*.8, t*.6), 0, q_, g, .3, 3, .3, z=0, n=12)], 1, x, y, z, g.uniform(0, 6), g.uniform(0, 3))
def filets(nom="verre-shake", haut=2.80):
    "traînées de sauce tirées à l'intérieur du verre, moitié visible"
    r, z = lisse(VERRES[nom]['interieur']); L = []
    for k in range(7):
        a0 = PI+(k+.5)*PI/7; t = np.linspace(0, 1, 120); zz = haut-t*(1.75+.35*math.sin(k*2.3)); a = a0+.30*np.sin(t*5+k*1.7)*(.4+t); rr = np.interp(zz, z, r)-.012; L.append(tube('filet', mBla, np.stack([rr*np.cos(a), rr*np.sin(a), zz], -1), .052*(1-.45*t)*np.sqrt(np.clip((1-t)/.05, 0, 1))+.002+.016*np.exp(-((t-.95)/.03)**2), 14))
    return L
def douille():
    "poche à douille, la pointe en (0, 0, 0)"
    a = np.linspace(0, TAU, 300); s_ = np.linspace(0, 1, 60); S_, A_ = np.meshgrid(s_, a, indexing='ij'); d = 1+.10*np.cos(A_*6)*ss(.35, 0, S_); L = [obj('douille', np.stack([(.085+.19*S_)*d*np.cos(A_), (.085+.19*S_)*d*np.sin(A_), .62*S_], -1), faces(*S_.shape)[:, ::-1], mAci.m)]
    m = Mat('toile', (.82, .78, .70), Roughness=.75).bump([(90, .3, .006)]); z = .42+2.3*S_; p = .02*np.sin(A_*7+S_*5)*ss(0, .4, S_)+.03*fbm(np.cos(A_), np.sin(A_), S_*2, 2, 3); r_ = .255+.62*S_**.8+p; L.append(obj('poche', np.stack([r_*np.cos(A_), r_*np.sin(A_), z], -1), faces(*S_.shape)[:, ::-1], m.m)); return L

def dose():
    "une grosse cuillerée de pâte à tartiner, tournée du dos de la cuillère"
    U, A_ = np.meshgrid(np.linspace(.001, 1, 240), np.linspace(0, TAU, 420), indexing='ij'); x, y = np.cos(A_), np.sin(A_); R_ = .62*(1+.08*vn(x, y, 3, 1.8)); z = .46*(1-U**2.6)**.7*(1+.10*np.sin(A_*2+U*9))+.05*np.exp(-(U/.12)**2); m = Mat('pate', Roughness=.24, Coat_Weight=.5, Coat_Roughness=.1).sss(.08, (1, .4, .2), .04); m.attr('col', 'Base Color', 'Color'); return [obj('dose', np.stack([U*R_*x, U*R_*y, z], -1), faces(*U.shape), m.m, dict(col=mixc(col_(U, (.060, .016, .005)), .5+.5*fbm(U*x, U*y, 4, 5, 3), (.11, .032, .010))))]
def biscuits():
    L = []; m = Mat('biscuit', Roughness=.75).bump([(26, .5, .012), (90, .4, .005)]); m.attr('col', 'Base Color', 'Color')
    for k, (px, pz, ry) in enumerate(((-.26, 0, .25), (.27, .10, -.35), (.02, .30, .08))):
        X, Y = np.meshgrid(np.linspace(-1.02, 1.02, 260), np.linspace(-1.02, 1.02, 160), indexing='ij'); b = np.maximum(np.abs(X)+.03*np.abs(np.sin(Y*16)), np.abs(Y)+.05*np.abs(np.sin(X*26))); cadre = np.exp(-((b-.80)/.05)**2); motif = ss(.1, .5, np.sin(X*9+k)*np.sin(Y*7))*(b < .7); z = .085*ss(1.0, .93, b)+.022*motif-.022*cadre; c = mixc(col_(X, (.42, .165, .045)), .5+.6*fbm(X, Y, k, 5, 4), (.56, .26, .085)); c = mixc(c, ss(.85, 1, b)*.7, (.27, .085, .020)); L += ech([obj('biscuit', np.stack([X*.50, Y*.27, s_*z], -1), faces(*X.shape)[:, ::s_], m.m, dict(col=c)) for s_ in (1, -1)], 1, px, -.02*k, .30+pz, .3*k, 1.15, ry)
    return L

# ---------- liste ----------
CHOC, CARA, FRUI = ((.045, .012, .004), (.085, .025, .008)), ((.42, .15, .018), (.56, .25, .04)), ((.36, .008, .016), (.50, .02, .03)); SUR = (70, 2.5, .62)
def cad(n): return (INC, *VERRES[n]['cadre'])
#        ce qu'on construit, cadrage (inclinaison, largeur, hauteur du centre), ce qui cache sans se voir
OBJETS = {**{n: (f, cad(n), None) for n, f in (('tasse-expresso', lambda: tasse('tasse-expresso', .92, .34)), ('tasse', lambda: tasse('tasse', 1.42, .46)), ('verre-the', lambda: [paroi('verre-the', .042)]), ('verre', lambda: [paroi('verre', .05)]), ('verre-shake', verre_shake), ('bol', bol))},
  **{f'{n}-corps': ((lambda n=n: corps(n)), cad(n), None) for n in ('verre-the', 'verre', 'verre-shake', 'bol', 'gobelet', 'bouteille')},
  'gobelet': (gobelet, cad('gobelet'), None), 'tasse-carton': (tasse_carton, cad('tasse-carton'), None), 'bouteille': (bouteille, cad('bouteille'), None), 'canette': (canette, (INC, 3, 1.1), None), 'canette-corps': (canette_corps, (INC, 3, 1.1), canette), 'gobelet-nom': (gobelet_nom, cad('gobelet'), None), 'couvercle-chaud': (couvercle_chaud, (INC, 2.2, 0), None), 'couvercle-plat': (couvercle_plat, (INC, 2.2, 0), None), 'couvercle-dome': (couvercle_dome, (INC, 2.6, .6), None), 'filets-gobelet': (lambda: filets('gobelet', 2.35), cad('gobelet'), None), 'porte': (porte, (INC, 3.6, .45), None), 'porte-devant': (lambda: porte(True), (INC, 3.6, .45), None),
  **{f'surface-{n}': (f, (INC, 2.2, 0), None) for n, f in (('lisse', s_lisse), ('mousse', s_mousse), ('crema', s_crema), ('cacao', s_cacao))},
  'lames': (lames, cad('bol'), None), 'socle': (socle, (INC, 2.6, -.7), None), 'couvercle': (couvercle, (INC, 2.4, .1), None), 'filets': (filets, cad('verre-shake'), None),
  **{f'glacon-{k}': ((lambda k=k: glacon(k)), (INC, 1.2, 0), None) for k in range(3)}, 'paille': (paille, (INC, 4.2, 1.85), None),
  'orange': (lambda: rondelle((.86, .27, .012), (.90, .72, .42), (.88, .33, .02), (.93, .46, .06), 10), (INC, 1.3, 0), None), 'citron': (lambda: rondelle((.80, .62, .03), (.90, .86, .62), (.82, .72, .16), (.90, .82, .36), 9), (INC, 1.3, 0), None), 'menthe': (menthe, (INC-18, 1.5, .1), None), 'fraise': (fraise_entiere, (INC, 1.2, .05), None), 'dose': (dose, (INC, 1.6, .2), None), 'biscuits': (biscuits, (INC, 1.7, .35), None), 'cerise': (cerise, (INC, 1.2, .2), None),
  **{f'creme-{k:02d}': ((lambda k=k: creme((k+1)/10)), SUR, None) for k in range(10)}, 'sauce-chocolat': (lambda: coulures(*CHOC), SUR, creme), 'sauce-caramel': (lambda: coulures(*CARA), SUR, creme), 'sauce-fraise': (lambda: coulures(*FRUI), SUR, creme), 'vermicelles': (lambda: semis(vermicelle, 150, 4), SUR, creme), 'miettes': (lambda: semis(miette, 110, 9), SUR, creme), 'douille': (douille, (INC, 3.2, 1.3), None)}
y.film_transparent_glass = True; y.max_bounces = 12; y.transmission_bounces = 10; y.glossy_bounces = 6
for n in (AR[3:] or OBJETS):
    f = f'{SORTIE}/{n}.png'
    if os.path.exists(f): continue
    faire, vue, cache_ = OBJETS[n]; nettoyer(); VUES[n] = vue; cadrer(n); L_ = faire()
    if cache_:
        for o in cache_(): o.is_holdout = True
    verre = any(q_ in n for q_ in ('verre', 'bol', 'glacon', 'gobelet', 'bouteille', '-plat', '-dome')) and 'corps' not in n and 'filets' not in n and '-nom' not in n; y.samples = SPP*4 if verre else SPP; r.resolution_x = r.resolution_y = LARG if vue[1] > 2.4 else round(LARG*.7); rendre(f)
