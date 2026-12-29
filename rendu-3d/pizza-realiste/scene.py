"""Pizza réaliste. blender -b -P scene.py -- <sortie absolue> <largeur> <échantillons> <progressions 0-1 séparées par des virgules | film:N> [gros]"""
import bpy, math, sys, os, time
import numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--')+1:]
OUT, W, SPP, WHICH = A[0], int(A[1]), int(A[2]), A[3]
VUE = A[4] if len(A) > 4 else 'film'
PI, TAU = math.pi, 2*math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; COL = S.collection

# ---------- bruit et outils ----------
TAB = np.random.default_rng(7).random((64, 64, 64)).astype(np.float32)
def vn(x, y, z, f):
    "bruit lisse 3D, -1..1"
    x, y, z = [np.asarray(q, np.float32) for q in np.broadcast_arrays(x, y, z)]
    p = [(a*x+b*y+c*z)*f+37.3 for a, b, c in ((.36, .48, -.8), (-.8, .6, 0), (.48, .64, .6))]
    i = [np.floor(q).astype(np.int32) for q in p]; u = [a-b for a, b in zip(p, i)]
    u = [t*t*t*(t*(t*6-15)+10) for t in u]; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (u[0] if a else 1-u[0])*(u[1] if b else 1-u[1])*(u[2] if c else 1-u[2])
                r = r+w*TAB[(i[0]+a) & 63, (i[1]+b) & 63, (i[2]+c) & 63]
    return r*2-1
def fbm(x, y, z, f, o=4, g=.5):
    r = 0; a = 1; t = 0
    for k in range(o): r = r+a*vn(x+3.1*k, y+1.7*k, z+5.3*k, f*2.03**k); t += a; a *= g
    return r/t*1.6
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mixc(c, k, d): k = np.clip(k, 0, 1)[..., None]; return c*(1-k)+np.asarray(d, np.float32)*k

# ---------- disposition des garnitures ----------
q = np.random.default_rng(21)
A0, A1 = math.radians(14), math.radians(62); BIS = (A0+A1)/2       # la part soulevée
def pose(n, dmin, rmax, deja, r0=.1):
    L = []; essais = 0
    while len(L) < n and essais < 9000:
        essais += 1; r = r0+(rmax-r0)*math.sqrt(q.random()); a = q.uniform(-PI, PI); p = (r*math.cos(a), r*math.sin(a))
        bord = min(abs(math.remainder(a-b, TAU)) for b in (A0, A1))*r
        if bord > .13 and all(math.dist(p, k[:2]) > dmin+k[2] for k in deja+L): L.append((*p, dmin*.45))
    return L
POIV = pose(13, .24, 1.02, [], .2); OLIV = pose(19, .13, 1.1, POIV); BASI = pose(7, .17, .95, POIV+OLIV)
def arc(k):
    "axe d'une lanière de poivron"
    g = np.random.default_rng(100+k); x, y, _ = POIV[k]; R = g.uniform(.22, .33); th0 = g.uniform(0, TAU); et = g.uniform(1.5, 2.5); t = np.linspace(-.5, .5, 90)
    a = th0+t*et; r = R*(1+.13*np.sin(a*3+g.uniform(0, 6))+.05*np.sin(a*7+k)); cx, cy = R*.75*math.cos(th0), R*.75*math.sin(th0)
    X, Y = x+r*np.cos(a)-cx, y+r*np.sin(a)-cy; n = np.maximum(1, np.hypot(X, Y)/1.12)
    return X/n, Y/n
ARCS = [arc(k) for k in range(len(POIV))]

# ---------- cartes du dessus : relief, couleur, brillance ----------
N = 1700; E = 1.3; lin = np.linspace(-E, E, N, dtype=np.float32); GX, GY = np.meshgrid(lin, lin, indexing='ij')
def taches(X, Y, L, fn):
    for i, (x, y, r) in enumerate(L):
        a, b = [np.searchsorted(lin, v) for v in (x-r, x+r)]; c, d = [np.searchsorted(lin, v) for v in (y-r, y+r)]; s = (slice(a, b), slice(c, d)); fn(i, s, X[s]-x, Y[s]-y)
def dessus():
    x, y = GX, GY; r = np.hypot(x, y); wx = x+.05*fbm(x, y, 1, 4, 3); wy = y+.05*fbm(x, y, 5, 4, 3)
    # sauce : pulpe épaisse
    g1 = fbm(x, y, 9, 13, 4); g2 = fbm(x, y, 12, 34, 3); H = .012*g1+.007*g2+.004*vn(x, y, 3, 90)
    c = np.zeros((N, N, 3), np.float32)+np.array([.33, .028, .008], np.float32); c = mixc(c, .5+.6*g1, (.5, .06, .012)); c = mixc(c, ss(.25, .8, -g2), (.17, .012, .005))
    graine = ss(.62, .7, vn(x, y, 41, 26)); c = mixc(c, graine*.45, (.62, .22, .05)); rough = .3+.14*g2
    sauce = dict(hs=H.copy(), cs=c.copy(), rs=np.clip(rough, .05, .9))
    # fromage : nappes fondues qui se rejoignent
    f = fbm(wx, wy, 20, 3.1, 4)+.35*fbm(wx, wy, 25, 9, 3); champ = f+.64-1.5*ss(1.0, 1.2, r+.045*vn(x, y, 2, 6)); d = np.clip(champ/.5, 0, 1)
    m = ss(0, .10, champ); ep = np.sqrt(d)*.062
    tr = 0
    ep = ep*(1+.2*fbm(wx, wy, 31, 7, 3))+m*(.0045*fbm(wx, wy, 33, 22, 3)+.0016*vn(x, y, 35, 75))
    fc = np.zeros_like(c)+np.array([.80, .55, .21], np.float32); fc = mixc(fc, .5+.7*fbm(wx, wy, 40, 6, 3), (.87, .69, .36)); fc = mixc(fc, ss(.15, .75, fbm(wx, wy, 44, 11, 4)), (.72, .38, .075))
    # huile et sauce qui remontent près des bords fins
    fin = (1-ss(.05, .62, d)); fc = mixc(fc, fin*.85, (.66, .2, .03)); fc = mixc(fc, .5*ss(.3, .8, fbm(wx, wy, 47, 5, 3)), (.76, .33, .06))
    # cloques gratinées
    br = np.zeros_like(x); dome = np.zeros_like(x); g = np.random.default_rng(3); CL = []
    amas = [(g.uniform(-1, 1), g.uniform(-1, 1)) for _ in range(34)]
    for k in range(430):
        ax, ay = amas[k % 34]; s_ = .04+.11*g.random()**2.2; CL.append((ax+g.normal()*.16, ay+g.normal()*.16, s_*1.5) if k % 3 else (g.uniform(-1.1, 1.1), g.uniform(-1.1, 1.1), s_))
    vx = x+.028*fbm(x, y, 60, 13, 3); vy = y+.028*fbm(x, y, 64, 13, 3); fo = g.uniform(.4, 1.2, len(CL)); et = g.uniform(.55, 1.6, len(CL)); an = g.uniform(0, PI, len(CL))
    def cl(i, s, dx, dy):
        px, py, R = CL[i]; u = vx[s]-px; v = vy[s]-py; a = u*math.cos(an[i])+v*math.sin(an[i]); b = -u*math.sin(an[i])+v*math.cos(an[i]); e = np.exp(-(a*a*et[i]+b*b/et[i])/(R*.42)**2)
        dome[s] = np.maximum(dome[s], e*R*.2); br[s] = 1-(1-br[s])*(1-fo[i]*e**1.25)
    taches(x, y, CL, cl)
    grain = fbm(x, y, 70, 48, 3); br = br*(1+.38*grain+.25*fbm(x, y, 73, 17, 2))*ss(.12, .5, d)
    ep = ep+dome*m*.75-.004*ss(.5, .9, br)*(.5+grain)
    for a, b, k, cc in ((.16, .5, .75, (.72, .37, .075)), (.42, .74, .85, (.42, .135, .02)), (.7, 1.0, .85, (.15, .038, .009)), (.98, 1.2, .8, (.035, .012, .006))): fc = mixc(fc, ss(a, b, br)*k, cc)
    # le fromage épouse les garnitures
    men = np.zeros_like(x)
    def ol(i, s, dx, dy): t = np.hypot(dx, dy); men[s] = np.maximum(men[s], .026*np.exp(-((t-.085)/.034)**2)+.012*(t < .05))
    taches(x, y, [(a, b, .2) for a, b, _ in OLIV], ol)
    for X_, Y_ in ARCS:
        def po(i, s, dx, dy): men[s] = np.maximum(men[s], .024*np.exp(-(dx*dx+dy*dy)/.05**2))
        taches(x, y, [(a, b, .13) for a, b in zip(X_[::5], Y_[::5])], po)
    H = H*(1-m)+ep*1.0+.004*m+men*(.4+.6*m); c = c*(1-m[..., None])+fc*m[..., None]
    rf = .3+.12*grain+.22*ss(.5, .95, br)+.08*fbm(x, y, 80, 7, 2); rough = rough*(1-m)+rf*m
    # gouttes d'huile
    hu = np.zeros_like(x); GO = [(g.uniform(-1.1, 1.1), g.uniform(-1.1, 1.1), .012+.045*g.random()**3) for _ in range(520)]
    def go(i, s, dx, dy):
        R = GO[i][2]; t = np.hypot(vx[s]-GO[i][0], vy[s]-GO[i][1])/(R*.9); k = ss(1, .8, t); hu[s] = np.maximum(hu[s], k); H[s] = H[s]+.10*R*np.sqrt(np.clip(1-t*t, 0, 1))
    taches(x, y, GO, go); flaque = ss(.38, .62, fbm(wx, wy, 90, 4.5, 3))*ss(.03, .3, champ+.2); hu = np.maximum(hu*(r < 1.16), flaque*.75)
    c = mixc(c, hu*.42, (.62, .2, .02)); rough = rough*(1-hu)+.07*hu
    return dict(h=H, c=c, r=np.clip(rough, .05, .9), m=m, hu=hu, **sauce)
t0 = time.time(); T = dessus(); print('cartes', round(time.time()-t0, 1), flush=True)
def lire(k, x, y):
    M = T[k]; u = np.clip((np.asarray(x)+E)/(2*E)*(N-1), 0, N-1.001); v = np.clip((np.asarray(y)+E)/(2*E)*(N-1), 0, N-1.001); i = u.astype(int); j = v.astype(int); u = u-i; v = v-j
    if M.ndim == 3: u = u[..., None]; v = v[..., None]
    return M[i, j]*(1-u)*(1-v)+M[i+1, j]*u*(1-v)+M[i, j+1]*(1-u)*v+M[i+1, j+1]*u*v
FOND = .085
def zpate(x, y): r = np.hypot(x, y); return FOND+.02*vn(x, y, 0, 2.2)+.05*ss(1.02, 1.24, r)
def ztop(x, y): return zpate(x, y)+lire('h', x, y)

# ---------- maillages ----------
def faces(n, m):
    i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); return np.stack([i*m+j, i*m+j+1, (i+1)*m+j+1, (i+1)*m+j], -1).reshape(-1, 4)
def obj(nom, V, F, m, attrs={}, lisse=True):
    V = np.asarray(V, np.float32).reshape(-1, 3); F = np.asarray(F, np.int32); me = bpy.data.meshes.new(nom); k = F.shape[1]
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), lisse))
    for n, v in attrs.items():
        v = np.asarray(v, np.float32)
        if v.ndim > 1 and v.shape[-1] == 3: a = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([v.reshape(-1, 3), np.ones((len(V), 1), np.float32)], 1).ravel())
        else: a = me.attributes.new(n, 'FLOAT', 'POINT'); a.data.foreach_set('value', v.ravel())
    if m: me.materials.append(m)
    me.validate(); o = bpy.data.objects.new(nom, me); COL.objects.link(o); return o

# ---------- matières ----------
class Mat:
    def __init__(s, nom, col=(.5, .5, .5), **k):
        s.m = bpy.data.materials.new(nom); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = next(x for x in s.t.nodes if x.type == 'BSDF_PRINCIPLED'); s.I = s.b.inputs; s.I['Base Color'].default_value = (*col, 1)
        for a, v in k.items(): s.I[a.replace('_', ' ')].default_value = v
    def n(s, t, **k):
        x = s.t.nodes.new('ShaderNode'+t)
        for a, v in k.items():
            if a in x.inputs: x.inputs[a].default_value = v
            else: setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def attr(s, nom, vers, quoi='Fac'): a = s.n('Attribute', attribute_name=nom); s.l(a.outputs[quoi], s.I[vers]); return a
    def bump(s, L, ech=(1, 1, 1), coord='Object'):
        tc = s.n('TexCoord').outputs[coord]; mp = s.n('Mapping'); mp.inputs['Scale'].default_value = ech; s.l(tc, mp.inputs[0]); av = None
        for sc, st, d in L:
            t = s.n('TexNoise', Scale=sc, Detail=5); b = s.n('Bump', Strength=st, Distance=d); s.l(mp.outputs[0], t.inputs['Vector']); s.l(t.outputs[0], b.inputs['Height'])
            if av: s.l(av, b.inputs['Normal'])
            av = b.outputs[0]
        s.l(av, s.I['Normal']); return s
    def sss(s, w, r=(1, .45, .2), sc=.05): s.I['Subsurface Weight'].default_value = w; s.I['Subsurface Radius'].default_value = r; s.I['Subsurface Scale'].default_value = sc; return s
mTop = Mat('dessus', Specular_IOR_Level=.5).sss(.22, (1, .55, .22), .045); mTop.attr('col', 'Base Color', 'Color'); mTop.attr('rough', 'Roughness'); mTop.attr('huile', 'Coat Weight'); mTop.I['Coat Roughness'].default_value = .04; mTop.bump([(70, .22, .012), (190, .16, .005)])
mCro = Mat('croute', Specular_IOR_Level=.4).sss(.1, (1, .5, .25), .035); mCro.attr('col', 'Base Color', 'Color'); mCro.attr('rough', 'Roughness'); mCro.bump([(38, .3, .02), (120, .35, .010)])
mMie = Mat('mie', Roughness=.85).sss(.25, (1, .6, .35), .05); mMie.attr('col', 'Base Color', 'Color'); mMie.bump([(45, .8, .03), (130, .4, .01)])
mFil = Mat('fil', (.88, .66, .30), Roughness=.27, Coat_Weight=.25, Coat_Roughness=.12).sss(.55, (1, .62, .3), .07).bump([(14, .25, .02), (50, .15, .008)])
mPoi = Mat('poivron').sss(.25, (1, .4, .2), .04); mPoi.attr('col', 'Base Color', 'Color'); mPoi.attr('rough', 'Roughness'); mPoi.attr('peau', 'Coat Weight'); mPoi.I['Coat Roughness'].default_value = .1; mPoi.bump([(18, .25, .02), (75, .2, .006)])
mOli = Mat('olive', Coat_Weight=.35, Coat_Roughness=.15).sss(.08, (1, .5, .4), .02); mOli.attr('col', 'Base Color', 'Color'); mOli.attr('rough', 'Roughness'); mOli.bump([(40, .3, .012), (140, .2, .004)])
mBas = Mat('basilic', Roughness=.36, Coat_Weight=.15).sss(.12, (.5, 1, .2), .02); mBas.attr('col', 'Base Color', 'Color'); mBas.bump([(60, .3, .008)])
mHer = Mat('herbe', (.075, .15, .022), Roughness=.75)
mFar = Mat('farine', (.8, .76, .69), Roughness=.95)

# ---------- la pâte ----------
def croute(a, s):
    "s : 0 = sous la sauce, 1 = dessous ; bourrelet irrégulier"
    ca, sa = np.cos(a), np.sin(a); gr = 1+.16*vn(ca, sa, 3, 1.6)+.12*vn(ca, sa, 6, 3.7)+.05*vn(ca, sa, 8, 8); R = 1.345*(1+.012*vn(ca, sa, 1, 1.3)+.006*vn(ca, sa, 2, 4)); rx, rz = .185*(.8+.2*gr), .15*gr
    th = PI*(1.02-1.42*s); r = R+rx*np.cos(th); z = .118+rz*np.sin(th)*(1.05-.1*np.cos(th)); z = np.where(np.sin(th) < 0, .118+.112*np.sin(th), z)
    lien = ss(.16, 0, s); r = r-lien*.05; z = z*(1-lien)+lien*.1
    P = np.stack([r*ca, r*sa, z], -1); nx = np.cos(th); nz = np.sin(th); Nn = np.stack([nx*ca, nx*sa, nz], -1); x, y, zz = P[..., 0], P[..., 1], P[..., 2]
    haut = ss(-.25, .5, nz)
    # grosses bulles, plis, pores
    b1 = np.clip(vn(x, y, zz*1.2, 4.6)-.12, 0, 1); b2 = np.clip(vn(x, y, zz+9, 10.5)-.28, 0, 1); f3 = fbm(x, y, zz+3, 13, 5); por = ss(.55, .8, vn(x, y, zz+22, 62))
    dp = (.085*b1+.075*b2)*haut+.013*f3+.007*fbm(x, y, zz+16, 30, 3)*haut-.007*por; Pc = P+Nn*dp[..., None]
    zr = np.maximum(.052+.082*(1+.1*vn(ca, sa, 6, 3.7))*np.sin(th), np.where(s < .4, .084, -1)); zr = np.where(np.sin(th) < 0, .052+.05*np.sin(th), zr); Pr = np.stack([(r+.003*f3)*ca, (r+.003*f3)*sa, zr+.004*f3], -1)
    # couleur : cuisson selon l'exposition et les bulles
    n1 = fbm(x, y, zz, 5, 4); n2 = fbm(x, y, zz+7, 19, 4); n3 = fbm(x, y, zz+11, 60, 3)
    c = np.zeros(x.shape+(3,), np.float32)+np.array([.76, .50, .23], np.float32); cu = np.clip(.36+.9*ss(-.1, .8, nz)*ss(1.17, 1.33, r)+.35*n1+.18*n2+.9*b1, 0, 1.4)
    c = mixc(c, ss(.12, .7, cu)*.9, (.60, .29, .08)); c = mixc(c, ss(.6, 1.2, cu)*.85, (.36, .115, .02))
    # taches de léopard
    leo = .95*b1/.5*.45+1.35*b2/.4*.55+.26*n2+.1*n3-.08; leo = leo*ss(-.35, .25, nz)*ss(1.15, 1.26, r)*(.75+.5*ss(-.3, .5, vn(ca, sa, 30, 2.2)))
    c = mixc(c, ss(.28, .55, leo)*.8, (.22, .068, .016)); c = mixc(c, ss(.52, .82, leo)*.92, (.035, .017, .011))
    c = c*(1+.16*n3+.09*n2)[..., None]; c = mixc(c, por*.35, (.3, .13, .04))
    fa = ss(.25, .8, n3+.5*vn(x, y, zz+50, 8))*ss(.5, -.3, leo)*ss(.9, .2, nz); c = mixc(c, fa*.5, (.86, .79, .68))
    ta = ss(.14, .02, s)*(.5+.6*n2); c = mixc(c, ta, (.45, .07, .015)); ro = np.clip(.52+.15*n2+.25*fa-.12*ss(.6, 1.2, cu), .25, .95)
    return Pc, np.clip(c, .004, 1), ro, Pr
def plie(V, w):
    "la part soulevée fléchit vers la pointe"
    u = V[..., 0]*math.cos(BIS)+V[..., 1]*math.sin(BIS); V = V.copy(); V[..., 2] -= w*.16*np.clip(1.12-u, 0, 2)**2; return V
GR = {}; SURF = []; CRU = np.array([.85, .70, .48], np.float32)
def boule(a, t):
    "ingrédients de la forme pétrie ; t = 0 au sommet, 1 au dessous"
    ca, sa = np.cos(a), np.sin(a); ps = t*PI; return np.sin(ps), np.cos(ps), ca, sa, vn(ca, sa, t, 2), vn(ca*np.sin(ps), sa*np.sin(ps), t, 5)
def petrie(b, et):
    "boule qui s'écrase et s'élargit, à volume presque constant"
    si, co, ca, sa, n1, n2 = b; R_ = .64+.80*et; h = max(.15, .70*(.64/R_)**2.4); e = 1-.62*et; r = R_*np.maximum(si, 1e-6)**e*(1+.02*n1+.012*n2*et); r[0] *= float(si.flat[0] > .05 or co.flat[0] < 0); z = h*.5+h*.5*np.sign(co)*np.abs(co)**(1-.35*et); return np.stack([r*ca, r*sa, np.maximum(.004, z+.008*n2*si)], -1)
def construire():
    for nom, a, b in (('reste', A1, A0+TAU), ('part', A0, A1)):
        L = GR[nom] = []; na = int((b-a)*330); an = np.linspace(a, b, na); j = 1+0*an
        # bords de coupe légèrement irréguliers
        rr = np.linspace(0.002, 1.215, 460)[:, None]; al = an[None]+0*rr; dec = .009*vn(rr*0+rr, 0, a, 9)*0; X, Y = rr*np.cos(al), rr*np.sin(al); Z = ztop(X, Y)
        L.append(obj('dessus', np.stack([X, Y, Z], -1), faces(*X.shape)[:, ::-1], mTop.m, dict(col=lire('c', X, Y), rough=lire('r', X, Y), huile=lire('hu', X, Y)*.8)))
        bas = .084+.004*fbm(X, Y, 0, 13, 5)-.09*ss(1.11, 1.17, rr); SURF.append(dict(o=L[-1], cuit=np.stack([X, Y, Z], -1), cru=np.stack([X, Y, bas], -1), boule=boule(al, rr/1.215*.55), c=lire('c', X, Y), r=lire('r', X, Y), hu=lire('hu', X, Y)*.8, zp=zpate(X, Y), hs=lire('hs', X, Y), cs=lire('cs', X, Y), rs=lire('rs', X, Y), R=rr+0*al, n=fbm(X, Y, 7, 9, 4), n2=fbm(X, Y, 17, 3, 4), spi=al))
        s, al = np.meshgrid(np.linspace(0, 1, 260), an, indexing='ij'); P, c, ro, Pr = croute(al, s); L.append(obj('croute', P, faces(*s.shape)[:, ::-1], mCro.m, dict(col=c, rough=ro))); SURF.append(dict(o=L[-1], cuit=P, cru=Pr, boule=boule(al, .55+.45*s), c=c, r=ro, n=fbm(P[..., 0], P[..., 1], P[..., 2], 9, 4)))
        rr, _ = np.meshgrid(np.linspace(0, 1, 60), an[::4], indexing='ij'); fin = P[-1, ::4]; X, Y = rr*fin[:, 0], rr*fin[:, 1]; L.append(obj('dessous', np.stack([X, Y, .006*(1-rr**8)+fin[:, 2]*rr**8], -1), faces(*X.shape), mMie.m, dict(col=np.zeros(X.shape+(3,))+[.55, .3, .12])))
        # tranche : mie alvéolée, sauce, fromage
        for sens, ang in ((1, a), (-1, b)):
            r = np.linspace(.002, 1.2, 420); zt = ztop(r*math.cos(ang), r*math.sin(ang)); s = np.linspace(0, 1, 420); P, _, _, _ = croute(np.full(420, ang), s); rc = np.hypot(P[:, 0], P[:, 1]); zc = P[:, 2]
            r_ = np.linspace(.002, rc.max()-.002, 640); hc = np.full(640, -9.); lo = np.full(640, .006)
            for i, R_ in enumerate(r_): k = np.abs(rc-R_) < .006; hc[i] = zc[k].max() if k.any() else -9
            ok = hc > -1; hc = np.where(r_ < r_[ok][0], -9, np.interp(r_, r_[ok], hc[ok])); bas = s > .74; o_ = np.argsort(rc[bas]); lo = np.where(r_ < rc[-1], .006+(zc[-1]-.006)*(r_/rc[-1])**8, np.interp(r_, rc[bas][o_], zc[bas][o_])); lo = np.minimum(lo, np.maximum(hc, .006))
            ht = np.where(r_ < 1.2, np.interp(r_, r, zt), -9); hm = np.maximum(ht, hc); v = np.linspace(0, 1, 60)[:, None]; Z = lo+(hm-lo)*v; RR = r_[None]+0*Z
            wR = RR+.02*vn(RR, Z, 3, 24); wZ = Z*1.6+.02*vn(RR, Z, 8, 24); por = vn(wR, wZ, ang, 19); po2 = vn(wR, wZ, ang+4, 44); creux = (ss(.12, .6, por)*.035+ss(.2, .7, po2)*.013)*ss(0, .02, Z-lo)*ss(0, .03, hm-Z); f = lire('h', RR*math.cos(ang), RR*math.sin(ang)); base = hm-np.maximum(f, .008)-.006
            est = (RR < 1.17); garn = est*ss(-.004, .004, Z-base); creux = creux*(1-garn)-garn*.008*(.6+.4*vn(RR, Z*2, 1, 17)); off = sens*creux; X = RR*math.cos(ang)-off*math.sin(ang); Y = RR*math.sin(ang)+off*math.cos(ang)
            c = np.zeros(Z.shape+(3,), np.float32)+np.array([.82, .66, .42], np.float32); c = mixc(c, ss(.1, .6, por)*.45, (.6, .4, .19)); c = mixc(c, ss(.03, .0, Z-lo)*.8, (.5, .24, .07)); c = mixc(c, ss(.03, 0, hm-Z)*(1-est)*.8, (.5, .22, .06)); c = mixc(c, garn, (.4, .045, .01)); fm = garn*ss(.0, .012, Z-base-.012)*lire('m', RR*math.cos(ang), RR*math.sin(ang)); c = mixc(c, fm, (.86, .62, .27))
            L.append(obj('tranche', np.stack([X, Y, Z], -1), faces(*Z.shape), mMie.m, dict(col=c)))
        dedans = lambda x, y: (A0 < math.atan2(y, x) < A1) == (nom == 'part')
        for k, (X_, Y_) in enumerate(ARCS):
            if dedans(X_[45], Y_[45]): L.append(tombe(poivron(k, X_, Y_), X_[45], Y_[45], .405+.0052*k))
        for k, (x, y, _) in enumerate(OLIV):
            if dedans(x, y): L.append(tombe(olive(k, x, y), x, y, .43+.0026*k))
        for k, (x, y, _) in enumerate(BASI):
            if dedans(x, y): L += [tombe(o, x, y, .655+.0055*k) for o in basilic(k, x, y)]
        g = np.random.default_rng(9); V = []; F = []
        for k in range(420):
            r = 1.12*math.sqrt(g.random()); t = g.uniform(-PI, PI); x, y = r*math.cos(t), r*math.sin(t)
            if not dedans(x, y): continue
            l, la, o = g.uniform(.012, .034), g.uniform(.006, .014), g.uniform(0, TAU); z = float(ztop(x, y))+.004; u = np.array([math.cos(o), math.sin(o), g.uniform(-.2, .3)]); w = np.array([-math.sin(o), math.cos(o), g.uniform(-.4, .4)]); p = np.array([x, y, z]); n0 = len(V); V += [p-u*l, p-w*la+[0, 0, .003], p+u*l, p+w*la+[0, 0, .003]]; F.append([n0, n0+1, n0+2, n0+3])
        L.append(obj('herbes', V, F, mHer.m, lisse=False)); GR.setdefault('herbes', {})[L[-1].name] = np.repeat(g.uniform(.632, .70, len(V)//4), 4)
def tombe(o, x, y, t): o['c'] = (float(x), float(y), float(ztop(x, y))); o['t'] = t; return o
def poivron(k, X, Y):
    g = np.random.default_rng(200+k); rouge = k % 2 == 0; n = len(X); p = np.linspace(0, TAU, 40, endpoint=True); dx, dy = np.gradient(X), np.gradient(Y); l = np.hypot(dx, dy); nx, ny = dy/l, -dx/l
    bout = np.clip(np.minimum(np.arange(n), n-1-np.arange(n))/3.5, 0, 1)**.5; bout[[0, -1]] = .02; se = lambda t, e: np.sign(t)*np.abs(t)**e
    ep = .025*(1+.25*vn(X, Y, k, 9)); ha = .04*(1+.3*vn(X, Y, k+5, 7)); u = se(np.cos(p), .7)[None]*(ep*bout)[:, None]; v = se(np.sin(p), .7)[None]*(ha*bout)[:, None]
    pen = (.5*vn(X, Y, k+9, 5))[:, None]; u, v = u*np.cos(pen)-v*np.sin(pen), u*np.sin(pen)+v*np.cos(pen); zb = ztop(X, Y); zb = np.convolve(np.pad(zb, 6, 'edge'), np.ones(13)/13, 'valid')+.013+.012*vn(X, Y, k+2, 4)
    PX = X[:, None]+nx[:, None]*u; PY = Y[:, None]+ny[:, None]*u; PZ = zb[:, None]+v; ri = .0035*vn(PX, PY, PZ*2, 38)+.004*vn(PX, PY, PZ, 15); PX = PX+nx[:, None]*ri; PZ = PZ+ri
    peau = np.broadcast_to(ss(.25, .6, np.cos(p))[None], PX.shape); C = np.zeros(PX.shape+(3,), np.float32)+np.array((.62, .085, .025) if rouge else (.27, .36, .055), np.float32); C = mixc(C, peau, (.36, .008, .004) if rouge else (.045, .15, .012)); no = fbm(PX, PY, PZ, 14, 4); C = mixc(C, .5*ss(0, .7, no), (.5, .1, .012) if rouge else (.2, .22, .02))
    br = ss(.012, .036, v)*ss(-.05, .55, no+.25*vn(PX, PY, k, 6)); C = mixc(C, br*.75, (.075, .02, .008)); return obj('poivron', np.stack([PX, PY, PZ], -1), faces(*PX.shape), mPoi.m, dict(col=C, rough=.36+.2*br+.15*(1-peau), peau=peau*.6))
def olive(k, x, y):
    g = np.random.default_rng(300+k); R, tr, h = g.uniform(.072, .092), g.uniform(.026, .038), g.uniform(.026, .034); a = np.linspace(0, TAU, 110); p = np.linspace(0, TAU, 44); se = lambda t, e: np.sign(t)*np.abs(t)**e
    m, l = (R+tr)/2, (R-tr)/2; u = se(np.cos(p), .55); v = se(np.sin(p), .55); aa, uu = np.meshgrid(a, u, indexing='ij'); vv = np.broadcast_to(v, aa.shape); ca, sa = np.cos(aa), np.sin(aa); rr = (m+l*uu)*(1+.05*vn(ca, sa, k, 1.5)+.02*vn(ca, sa, k+4, 5)); PX, PY = rr*ca*g.uniform(.9, 1.05), rr*sa; PZ = vv*h*(1+.18*vn(ca, sa, k+7, 1.7))
    ri = .0028*vn(PX, PY, PZ+k, 55)+.003*vn(PX, PY, PZ+k, 24); PZ = PZ+ri; PX = PX*(1+ri*6); C = np.zeros(PX.shape+(3,), np.float32)+np.array([.075, .035, .03], np.float32); pe = ss(.55, .9, uu); C = mixc(C, pe, (.010, .007, .009)); C = mixc(C, ss(.0, .6, fbm(PX, PY, PZ+k, 30, 3))*.6*(1-pe), (.14, .075, .045)); C = mixc(C, ss(-.6, -.95, uu)*.5, (.05, .025, .02))
    Rm = Matrix.Rotation(g.uniform(-.16, .16), 3, 'X')@Matrix.Rotation(g.uniform(-.16, .16), 3, 'Y'); V = np.stack([PX, PY, PZ], -1)@np.array(Rm).T; z = float(np.mean(ztop(x+.09*np.cos(a), y+.09*np.sin(a))))+.008; return obj('olive', V+[x, y, z], faces(*PX.shape), mOli.m, dict(col=C, rough=.3+.25*(1-pe)))
def basilic(k, x, y):
    g = np.random.default_rng(400+k); R = []
    for j in range(1+(k % 3 == 0)):
        L, la, o = g.uniform(.15, .23), g.uniform(.055, .08), g.uniform(0, TAU); t, u = np.meshgrid(np.linspace(0, 1, 90), np.linspace(-1, 1, 61), indexing='ij'); lar = la*np.sin(PI*t**.72)**.8*(1+.05*np.sin(t*40+k))+.0015; lx = (t-.5)*2*L*.75; ly = u*lar
        ner = np.abs(((t*7.5-np.abs(u)*1.3) % 1)-.5)*2; bom = .010*np.sin(PI*np.clip(ner, 0, 1)*.5)*(1-np.abs(u)**3)-.012*np.exp(-(u/.09)**2); cou = .05*(np.abs(u)**1.6)*g.uniform(-.3, 1)-.10*(t-.5)**2*g.uniform(-.5, 1.4)+.017*vn(lx, ly, k+j*3, 14); X = x+lx*math.cos(o)-ly*math.sin(o); Y = y+lx*math.sin(o)+ly*math.cos(o)
        Z = np.maximum(float(ztop(x, y))*.3+.7*ztop(X, Y)+.012+cou+bom, ztop(X, Y)+.003+.004*(1+bom*50)); C = np.zeros(X.shape+(3,), np.float32)+np.array([.045, .135, .014], np.float32); C = mixc(C, .5+.6*fbm(X, Y, k, 16, 3), (.022, .075, .010)); C = mixc(C, .4*ss(.2, 0, ner)+.7*np.exp(-(u/.06)**2), (.13, .22, .035)); C = mixc(C, ss(.7, 1.05, np.abs(u)+.35*vn(X, Y, k, 17))*.75, (.03, .022, .008))
        R.append(obj('basilic', np.stack([X, Y, Z], -1), faces(*X.shape), mBas.m, dict(col=C)))
    return R

# ---------- décor ----------
def lampe(loc, cible, taille, force, coul, ty=None):
    l = bpy.data.lights.new('l', 'AREA'); l.size = taille; l.energy = force; l.color = coul
    if ty: l.shape = 'RECTANGLE'; l.size_y = ty
    o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(cible)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(o); o.visible_camera = False; return o
def bois(nom, c1, c2, c3, ech, rough, planche=0):
    m = Mat(nom, Coat_Weight=.12, Coat_Roughness=.3); tc = m.n('TexCoord').outputs['Object']; mp = m.n('Mapping'); mp.inputs['Scale'].default_value = ech; m.l(tc, mp.inputs[0]); t = m.n('TexNoise', Scale=1.0, Detail=9, Roughness=.62, Distortion=.55); m.l(mp.outputs[0], t.inputs['Vector']); r = m.n('ValToRGB'); e = r.color_ramp.elements; e[0].position = .33; e[1].position = .68; e[0].color = (*c1, 1); e[1].color = (*c3, 1); x = e.new(.5); x.color = (*c2, 1); m.l(t.outputs[0], r.inputs[0])
    mp2 = m.n('Mapping'); mp2.inputs['Scale'].default_value = [v*(7 if v > 2 else 3) for v in ech]; m.l(tc, mp2.inputs[0]); f = m.n('TexNoise', Scale=1.0, Detail=6); m.l(mp2.outputs[0], f.inputs['Vector']); mx = m.n('MixRGB', blend_type='MULTIPLY', Fac=.55); r2 = m.n('ValToRGB'); r2.color_ramp.elements[0].position = .36; r2.color_ramp.elements[1].position = .56; r2.color_ramp.elements[0].color = (.35, .3, .27, 1); m.l(f.outputs[0], r2.inputs[0]); m.l(r.outputs[0], mx.inputs[1]); m.l(r2.outputs[0], mx.inputs[2]); m.l(mx.outputs[0], m.I['Base Color'])
    b = m.n('Bump', Strength=.35, Distance=.012); m.l(r2.outputs[0], b.inputs['Height']); m.l(b.outputs[0], m.I['Normal']); u = m.n('TexNoise', Scale=2.6, Detail=5); m.l(tc, u.inputs['Vector']); rr = m.n('MapRange'); rr.inputs[1].default_value = .35; rr.inputs[2].default_value = .65; rr.inputs[3].default_value = rough-.12; rr.inputs[4].default_value = rough+.16; m.l(u.outputs[0], rr.inputs[0]); m.l(rr.outputs[0], m.I['Roughness']); return m.m
def rev(nom, pr, m, loc=(0, 0, 0), n=128):
    a = np.linspace(0, TAU, n); p = np.asarray(pr, float); X = p[:, :1]*np.cos(a); Y = p[:, :1]*np.sin(a); o = obj(nom, np.stack([X, Y, p[:, 1:]+0*X], -1), faces(len(p), n), m); o.location = loc; return o
def boite(nom, loc, dim, m, b=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = nom; o.scale = dim; bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m); d = o.modifiers.new('b', 'BEVEL'); d.width = b; d.segments = 4; o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); return o
def lueur(nom, c, f): m = Mat(nom, (0, 0, 0)); m.I['Emission Color'].default_value = (*c, 1); m.I['Emission Strength'].default_value = f; return m.m
def decor():
    plan = bois('planche', (.10, .038, .014), (.23, .10, .038), (.36, .185, .08), (.8, 9, 6), .5)
    q_ = np.linspace(0, PI/2, 8); rev('planche', [(0, -.12)]+[(1.80+.03*math.sin(t), -.09-.03*math.cos(t)) for t in q_]+[(1.80+.03*math.cos(t), -.03+.03*math.sin(t)) for t in q_]+[(0, 0)], plan, n=256)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.12)); bpy.context.object.is_shadow_catcher = True
    # farine et miettes sur la planche
    g = np.random.default_rng(12); V = []; F = []; ico = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]); fi = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
    for k in range(9000):
        r = min(1.79, 1.5+abs(g.normal())*.16); t = g.uniform(-PI, PI) if k % 3 else g.normal()*.5-2.2; s = .0012+.0035*g.random()**5; z = 0 if r < 1.8 else -.12
        if r < 1.8 or r > 1.86: V.append(ico*s*g.uniform(.6, 1.3, (6, 3))+[r*math.cos(t), r*math.sin(t), z+s*.4]); F.append(fi+6*(len(V)-1))
    obj('farine', np.concatenate(V), np.concatenate(F), mFar.m); V = []; F = []
    for k in range(70):
        r = g.uniform(1.52, 1.76); t = g.uniform(-PI, PI); s = g.uniform(.006, .017); V.append(ico*s*g.uniform(.5, 1.4, (6, 3))+[r*math.cos(t), r*math.sin(t), s*.4]); F.append(fi+6*(len(V)-1))
    obj('miettes', np.concatenate(V), np.concatenate(F), Mat('miette', (.42, .19, .055), Roughness=.85).m)
    # lumière : grande source rasante à contre-jour, appoint chaud, rappel froid
    lampe((-3.6, 4.4, 4.2), (0, 0, 0), 2.4, 520, (1, .88, .72), 1.6); lampe((4.6, .6, 3.6), (.3, 0, .3), 1.6, 170, (1, .84, .66)); lampe((-2.2, -5.4, 5.2), (0, 0, .3), 3.6, 190, (1, .95, .88))
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'interior.exr')); b = next(x for x in t.nodes if x.type == 'BACKGROUND'); t.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = .55

# ---------- animation ----------
def monte(p):
    "matrice de la part et avancement du geste"
    w = float(ss(.72, 1, p)); d = Vector((math.cos(BIS), math.sin(BIS), 0)); ax = Vector((-d.y, d.x, 0)); C = d*1.3
    return Matrix.Translation(d*.10*w+Vector((0, -.10*w, 1.18*w)))@Matrix.Translation(C*.7)@Matrix.Rotation(-.62*float(ss(0, .75, w)), 4, ax)@Matrix.Rotation(.12*w, 4, 'Z')@Matrix.Translation(-C*.7), w
g = np.random.default_rng(31); FILS = []
for bord, sg in ((A0, -1), (A1, 1)):
    for grp in (.10, .24, .42, .60, .80, .98):
        for j in range(5): FILS.append(dict(r=max(.03, grp+g.normal()*.05), r2=max(.03, grp+g.normal()*.025), a=bord, s=sg, e=(.017 if j == 0 else g.uniform(.0035, .010)), f=(.06 if j == 0 else g.uniform(.022, .04)), sag=g.uniform(.0, .10), dr=g.normal()*.05, ph=g.uniform(0, 6), casse=9 if j < 3 else g.uniform(.55, 1.0)))
FO = None
def fils(M, w):
    global FO
    if FO: me = FO.data; bpy.data.objects.remove(FO); bpy.data.meshes.remove(me); FO = None
    if w < .012: return
    Vs = []; Fs = []; n0 = 0; t = np.linspace(0, 1, 90); a = np.linspace(0, TAU, 13); Mn = np.array(M)
    for f in FILS:
        if w > f['casse']: continue
        ra, rb = f['r2'], f['r']; aa = f['a']+f['s']*min(.05/ra, .5); ab = f['a']-f['s']*min(.02/rb, .3); P0 = np.array([ra*math.cos(aa), ra*math.sin(aa), 0]); P0[2] = float(ztop(P0[0], P0[1]))-.012
        P1 = np.array([rb*math.cos(ab), rb*math.sin(ab), 0]); P1[2] = float(ztop(P1[0], P1[1]))-.028; P1 = plie(P1[None], w)[0]; P1 = (Mn@np.append(P1, 1))[:3]; L = np.linalg.norm(P1-P0); k = min(1, L/.7)
        P = P0+(P1-P0)*t[:, None]; s = np.sin(PI*t)[:, None]; P = P-np.array([0, 0, 1])*s*f['sag']*L*.8+np.array([math.cos(f['ph']), math.sin(f['ph']), 0])*(f['dr']*s+.012*np.sin(t*7+f['ph'])[:, None]*s)*k
        am = 1/(1+2.0*L*L); e = f['e']*(.55+1.4*am)*(1+.22*np.sin(t*9+f['ph'])+.15*np.sin(t*23+f['ph']*2)); R = e+f['f']*(np.exp(-t*L/.055)+.85*np.exp(-(1-t)*L/.05)); nais = float(ss(.0, .16, w)); R = np.minimum(R, .07)*(.25+.75*nais); e = e*(.25+.75*nais); P = P-np.array([0, 0, .03*(1-nais)])
        D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]+1e-9; ed = np.array([math.cos(f['a']), math.sin(f['a']), 0]); B = np.cross(D, np.cross(ed, D)+1e-6); B /= np.linalg.norm(B, axis=1)[:, None]; Q = np.cross(D, B); V = P[:, None]+(e+(R-e)*1.9)[:, None, None]*np.cos(a)[None, :, None]*B[:, None]+(e+(R-e)*.5)[:, None, None]*np.sin(a)[None, :, None]*Q[:, None]; Vs.append(V.reshape(-1, 3)); Fs.append(faces(90, 13)+n0); n0 += 90*13
        for c in (0, 89): Vs.append(V[c]*0+P[c]); Fs.append(np.stack([np.arange(12)+n0, np.arange(12)+n0+1, np.arange(12)+n0-(90*13 if c == 0 else 13+13)+1, np.arange(12)+n0-(90*13 if c == 0 else 13+13)], -1)); n0 += 13
    if not Vs: return
    FO = obj('fils', np.concatenate(Vs), np.concatenate(Fs), mFil.m); m = FO.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0055; m.use_smooth_shade = True; m = FO.modifiers.new('l', 'SMOOTH'); m.factor = .5; m.iterations = 6
RAPE = []
def preparer():
    g = np.random.default_rng(5); m = Mat('rape', (.92, .77, .47), Roughness=.42).sss(.4, (1, .62, .3), .04).bump([(30, .3, .01)]).m; mod = []
    for i in range(9):
        t = np.linspace(0, 1, 16); l = g.uniform(.10, .25); a = np.linspace(0, TAU, 10); X = (t-.5)*l; Y = g.uniform(.01, .03)*np.sin(t*g.uniform(2, 5)+i); Zc = g.uniform(.004, .02)*np.sin(t*g.uniform(2, 5)+i*2); e = np.clip(np.minimum(t, 1-t)*12+.02, 0, 1)**.5*(1+.15*np.sin(t*17+i)); V = np.stack([X[:, None]+0*a, Y[:, None]+.013*e[:, None]*np.cos(a), Zc[:, None]+.009*e[:, None]*np.sin(a)], -1); o = obj('rape', V, faces(16, 10), m); o.hide_render = True; mod.append(o)
    for i in range(1500):
        o = bpy.data.objects.new('brin', mod[i % 9].data); COL.objects.link(o); r = 1.13*math.sqrt(g.random()); a = g.uniform(0, TAU); RAPE.append(dict(o=o, p=(r*math.cos(a), r*math.sin(a), .125+.05*g.random()*(1-.3*r)), t=.272+.115*g.random(), r=(g.uniform(-.4, .4), g.uniform(-.4, .4), g.uniform(0, TAU)), k=g.uniform(-1, 1, 3)))
    t = np.linspace(0, 1, 60); a = np.linspace(0, TAU, 32); GR['jet'] = obj('jet', np.zeros((60*32, 3)), faces(60, 32), Mat('jet', (.42, .035, .008), Roughness=.2, Coat_Weight=.4, Coat_Roughness=.06).sss(.1).bump([(9, .3, .03), (30, .3, .012)]).m)
def chute(p, t0, duree=.036, haut=4.2):
    x = (p-t0)/duree
    if x <= 0: return None
    if x < 1: return haut*(1-x*x)
    y = min(1, (x-1)/.7); return .05*math.sin(PI*y)*(1-y)
def ecrire(o, V, c=None, **at):
    o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel())
    if c is not None: q_ = np.ones((c.size//3, 4), np.float32); q_[:, :3] = c.reshape(-1, 3); o.data.color_attributes['col'].data.foreach_set('color', q_.ravel())
    for n, v in at.items(): o.data.attributes[n].data.foreach_set('value', np.asarray(v, np.float32).ravel())
    o.data.update()
ETAT = [None]
def surfaces(p):
    et = float(ss(0, .13, p)); sa = float(ss(.14, .27, p)); cu = float(ss(.5, .62, p)); fo = float(ss(.5, .6, p)); cle = (et, sa, cu, fo)
    if ETAT[0] == cle: return
    ETAT[0] = cle
    for d in SURF:
        n = d['n']; b = float(ss(.55, 1, et)); P = (petrie(d['boule'], et) if b < 1 else 0)*(1-b)+d['cru']*b; cru = CRU*(1+.05*n[..., None]); ro = .62+.08*n
        if 'hs' in d:
            lim = 1.17*sa*(1+.035*d['n2']); k = ss(0, .035, lim-d['R'])*(sa > 0); bourre = .022*np.exp(-((lim-d['R']-.05)/.06)**2)*(1-.6*sa)+.010*np.abs(np.sin(d['R']*15+d['spi']-9*sa))*(1-fo); hs = d['zp']+d['hs']+bourre
            P[..., 2] = P[..., 2]*(1-k)+hs*k; c = cru*(1-k[..., None])+d['cs']*k[..., None]; ro = ro*(1-k)+(d['rs']-.08)*k
            f = ss(0, .5, fo*1.6-.55-.35*n); f = f if fo < 1 else 1+0*f; P[..., 2] = P[..., 2]*(1-f)+d['cuit'][..., 2]*f; F = f[..., None]; pale = d['c']*.35+np.array([.90, .70, .36])*.65; cc = pale*(1-cu)+d['c']*cu; cc = np.where(d['c'][..., 1:2] > .2, cc, d['c']) if cu < 1 else d['c']; c = c*(1-F)+cc*F; ecrire(d['o'], P, c, rough=ro*(1-f)+d['r']*f, huile=d['hu']*f)
        else: P = P*(1-cu)+d['cuit']*cu; k = np.clip(ss(0, 1, cu*1.25-.12*n*(1-cu)), 0, 1)[..., None]; ecrire(d['o'], P, cru*(1-k)+d['c']*k, rough=ro*(1-k[..., 0])+d['r']*k[..., 0])
def poser(p):
    surfaces(p); M, w = monte(p); fo = float(ss(.5, .585, p)); I = Matrix.Identity(4)
    for nom in ('reste', 'part'):
        for o in GR[nom]:
            b = o.name.split('.')[0]; B = M if nom == 'part' else I
            if b in ('tranche', 'dessous'): o.hide_render = p < .66
            if 't' in o:
                h = chute(p, o['t']); o.hide_render = h is None
                if h is None: continue
                c = Vector(o['c']); k = min(1, h/1.2)*h if h > .06 else 0; se = o['t']*900; h += .05*(1-fo)*(o['t'] < .55)
                B = B@Matrix.Translation(c+Vector((0, 0, h)))@Matrix.Rotation(k*(.9+.5*math.sin(se*1.7)), 4, 'X')@Matrix.Rotation(k*.8*math.sin(se*2.3), 4, 'Y')@Matrix.Rotation(k*math.cos(se), 4, 'Z')@Matrix.Translation(-c)
            o.matrix_world = B
            if b == 'herbes': o.hide_render = p < .63
            if b in ('dessus', 'croute') and p < .66: continue
            if nom == 'part' or b == 'herbes':
                if o.name not in ORIG:
                    su = [d['cuit'] for d in SURF if d['o'] == o]; v = np.empty(len(o.data.vertices)*3, np.float32); o.data.vertices.foreach_get('co', v); ORIG[o.name] = (su[0] if su else v).reshape(-1, 3).copy()
                v = ORIG[o.name]
                if b == 'herbes' and p < .75: v = v.copy(); x = (p-GR['herbes'][o.name])/.036; v[:, 2] += np.where(x <= 0, 50, 4.2*(1-np.clip(x, 0, 1)**2))
                ecrire(o, plie(v, w*.8) if nom == 'part' else v)
    for i, d in enumerate(RAPE):
        h = chute(p, d['t']); o = d['o']; o.hide_render = h is None or fo > .75
        if o.hide_render: continue
        k = min(1, h/1.2)*h if h > .06 else 0; r = d['r']; j = d['k']; x, y, z = d['p']; o.location = (x+j[0]*.12*k, y+j[1]*.12*k, z*(1-.35*fo)+h); o.rotation_euler = (r[0]*(1-fo)+k*2*j[0], r[1]*(1-fo)+k*2*j[1], r[2]+k*j[2]); o.scale = (1+.2*fo, 1+1.6*fo, 1-.7*fo)
    on = .13 < p < .24; GR['jet'].hide_render = not on
    if on:
        f = (p-.13)/.11; base = max(7*float(ss(.82, 1, f)), 7*(1-float(ss(0, .14, f))), .08); t = np.linspace(0, 1, 60)[:, None]; a = np.linspace(0, TAU, 32)[None]; an = f*TAU*2.3; R = .80*1.17*float(ss(.14, .27, p))*min(1, f*3); cx = R*math.cos(an)*(1-t*.45)+.025*np.sin(t*7+p*80); cy = R*math.sin(an)*(1-t*.45)+.02*np.sin(t*5+p*50); e = .05*(1+.9*t)*(1+1.1*np.exp(-t/.010)*(base < .3))*(1+.07*np.sin(t*38-p*300))
        ecrire(GR['jet'], np.stack([cx+e*np.cos(a), cy+e*np.sin(a), base+t*(7.5-base)+0*a], -1))
    fils(M, w); cam(0)
ORIG = {}
def cam(k):
    c = CAM.data
    if VUE == 'macro': loc, cib, c.lens, c.dof.aperture_fstop = (-.55, -2.6, 1.35), Vector((-.15, -.25, .1)), 75, .16
    else: loc, cib, c.lens, c.dof.aperture_fstop = (0, -9.1, 6.8), Vector((.09, 0, .57)), 88, .9
    CAM.location = loc; CAM.rotation_euler = (cib-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.dof.focus_distance = (Vector((.1, -.35, .3))-Vector(loc)).length if VUE != 'macro' else (cib-Vector(loc)).length

c = bpy.data.cameras.new('cam'); CAM = bpy.data.objects.new('cam', c); COL.objects.link(CAM); S.camera = CAM; c.dof.use_dof = True; c.dof.aperture_blades = 0; c.sensor_width = 36
construire(); decor(); preparer(); print('scene', round(time.time()-t0, 1), flush=True)
r = S.render; r.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 7; y.diffuse_bounces = 3; y.glossy_bounces = 3; y.transmission_bounces = 6; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 6
r.resolution_x = W; r.resolution_y = W; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = -.42
if WHICH.startswith('film'):
    deb, fin = [int(v) for v in WHICH[5:].split('-')] if ':' in WHICH else (0, 192); ordre = sorted(range(deb, fin+1), key=lambda i: (min(k for k, d in enumerate((16, 8, 4, 2, 1)) if i % d == 0), i)); L = [(f'{OUT}/p_{i/192:.5f}.png', i/192) for i in ordre]
else: L = [(f'{OUT}-{v}.png', float(v)) for v in WHICH.split(',')]
for f, p in L:
    if WHICH.startswith('film') and os.path.exists(f): continue
    t = time.time(); poser(p); r.filepath = f; bpy.ops.render.render(write_still=True); print('IMG', os.path.basename(f), round(time.time()-t, 1), flush=True)
