import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1]);from lib import *
TEX=sys.argv[sys.argv.index('--')+2]
A0,A1=rad(-80),rad(-38);H=1.22;R=1.0;BIS=(A0+A1)/2
def scene(res,spp):
    s=reset(res,spp);studio(1.22);s.world.node_tree.nodes['Background'].inputs[1].default_value=.27;catcher(-.12);camera((0,-8.2,3.9),(0,0,.86),76)
    global M;M=dict(
     creme=mat('creme',(.83,.72,.55),(.9,.81,.65),3,.48,.16,7,.18),choco=mat('choco',(.03,.009,.005),(.045,.014,.007),4,.16,.05,9,0,.8),
     beurre=mat('beurre',(.93,.85,.68),None,rough=.5,bump=.25,bech=14,sss=.2),
     biscuit=mat('biscuit',(.72,.42,.14),(.5,.22,.06),5,.85,.9,34,.1),pate=mat_attr('pate',.35,.08,12,.2,.25),metal=mat('metal',(.05,.05,.055),(.08,.08,.085),9,.36,.05,60,metal=.85),
     papier=mat('papier',(.72,.5,.28),(.85,.68,.45),3,.8,.3,18,.25),planche=mat('planche',(.045,.02,.012),(.09,.04,.022),5,.45,.25,24),
     rose=mat('rose',(.86,.2,.3),(.9,.3,.38),30,.6,.1,110,.18),caramel=mat('caramel',(.8,.42,.1),(.86,.52,.17),30,.6,.1,110,.18),cacao=mat('cacao',(.24,.09,.045),(.3,.12,.06),30,.6,.1,110,.1),vanille=mat('vanille',(.88,.7,.45),(.92,.78,.55),30,.6,.1,110,.18),
     ganache=mat('ganache',(.9,.8,.66),None,rough=.5,sss=.2),coupe=mat_image('coupe',TEX+'/genoise.webp'),or_=mat('or',(.85,.5,.17),(.93,.68,.32),20,.4,.2,40,.2),
     acier=mat('acier',(.75,.77,.79),rough=.18,metal=1),manche=mat('manche',(.09,.03,.015),(.14,.05,.025),12,.35,.1,30,0,.5))
    strier(M['creme'],(1.6,1.6,17),.55,.05);strier(M['beurre'],(9,9,3),.6,.05);strier(M['biscuit'],(42,42,42),.8,.02)
    # reveal du glaçage : transparent au-dessus d'une hauteur bruitée
    m=M['creme'].copy();t=m.node_tree;b=t.nodes['Principled BSDF'];out=t.nodes['Material Output'];tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');g=t.nodes.new('ShaderNodeNewGeometry');sx=t.nodes.new('ShaderNodeSeparateXYZ');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.4
    add=t.nodes.new('ShaderNodeMath');add.operation='MULTIPLY_ADD';add.inputs[1].default_value=.55;gt=t.nodes.new('ShaderNodeMath');gt.operation='GREATER_THAN';gt.name='seuil'
    L=t.links.new;L(g.outputs['Position'],sx.inputs[0]);L(g.outputs['Position'],n.inputs['Vector']);L(n.outputs[0],add.inputs[0]);L(sx.outputs['Z'],add.inputs[2]);L(add.outputs[0],gt.inputs[0]);L(gt.outputs[0],mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(b.outputs[0],mx.inputs[2]);L(mx.outputs[0],out.inputs[0]);M['glacage']=m
    return construire()
nb=Bruit(3,2.5)
def corps(a0,a1,parent,cotes=True):
    n=max(24,int((a1-a0)*60));a=np.linspace(a0,a1,n);b=.05;q=np.linspace(0,pi/2,7)
    prof=[(r,H) for r in np.linspace(0,R-b,14)]+[(R-b+b*math.sin(t),H-b+b*math.cos(t)) for t in q[1:]]+[(R,z) for z in np.linspace(H-b,0,26)[1:]]
    p=np.array(prof);rr=p[:,0][:,None]*(1+.006*nb(np.cos(a)*1.2,np.sin(a)*1.2,p[:,1][:,None]*2)*(p[:,0][:,None]>.8));V=np.stack([rr*np.cos(a),rr*np.sin(a),np.repeat(p[:,1][:,None],n,1)],-1)
    o=obj('corps',V,faces(len(p),n),M['glacage'],parent=parent)
    for s,c in enumerate((a0,a1)):
        r=np.linspace(0,1,30);z=np.linspace(0,1,2);Z,RR=np.meshgrid(z,r,indexing='ij');V=np.stack([RR*R*.997*math.cos(c),RR*R*.997*math.sin(c),Z*(H-.004)],-1)
        obj('coupe',V,faces(2,30),M['coupe'],uv=np.stack([.5+(.5 if s else -.5)*RR,Z],-1),parent=parent)
# coulures
r2=np.random.default_rng(11);DR=[]
x=-pi
while x<pi-.1: DR.append((x,r2.choice([.16,.24,.34,.5,.66],p=[.25,.27,.2,.17,.11]),r2.uniform(.052,.08)));x+=r2.uniform(.2,.34)
def longueur(a,g):
    L=np.full_like(a,.075)
    for c,l,w in DR:
        d=np.abs((a-c+pi)%TAU-pi);L=np.maximum(L,.075+(l*clamp(g*1.5-.35*l))*np.exp(-(d/w)**4))
    return L
def coulis_v(a0,a1,g):
    n=int((a1-a0)*170);a=np.linspace(a0,a1,n);et=ss(0,.45,g);e=.034;j=np.linspace(0,1,16);k=np.linspace(0,1,34)[1:];L=longueur(a,clamp((g-.35)/.65))*ss(.3,.5,g)+1e-3
    ray=(1.0+.02)*et*(1+.05*(1-et)*nb(np.cos(a)*2,np.sin(a)*2));rr=j[:,None]*(ray-.03)
    haut=np.stack([rr*np.cos(a),rr*np.sin(a),np.full_like(rr,H)+e*(1-.0*rr)*min(1,et*3)+.004*nb(rr*np.cos(a)*3,rr*np.sin(a)*3)],-1)
    d=k[:,None]*L;bul=np.sqrt(np.clip(1-k[:,None]**6,0,1));cote=nss(0,.045,L-d+.012);ep=.012+.03*cote*bul+.016*np.exp(-((L-d-.05)/.045)**2)*(L>.13)
    rc=np.where(k[:,None]<2,ray+ep-.02-.02*np.exp(-d/.02),0);bas=np.stack([rc*np.cos(a),rc*np.sin(a),H+e*np.exp(-d/.03)-d],-1);bas[-1,:,:2]*=.985
    return np.concatenate([haut,bas]),n
def coulis(a0,a1,parent):
    V,n=coulis_v(a0,a1,1);return obj('coulis',V,faces(len(V),n),M['choco'],parent=parent)
# décor
def macaron(c,r=.27):
    g=vide('macaron');e=r*.36;q=np.linspace(0,pi/2,12);p=[(0,.0)]+[(r*.93,0)]+[(r*(.93+.07*math.sin(t*2)),e*.22*t/(pi/2)) for t in q[1:]]+[(r*.97*math.cos(t)**.55 if t<pi/2-.01 else 0,e*(.22+.78*math.sin(t))) for t in q]
    b=Bruit(int(r*1e4)+3,62/r*.27)
    def pieds(V):
        k=np.exp(-((V[...,2]-e*.13)/(e*.13))**2);f=1+.03*k+.017*k*b(V[...,0],V[...,1],V[...,2]*2);V[...,:2]*=f[...,None];return V
    o=revolution(p,M[c],'coque',200,g,pieds);o.location.z=r*.1;o2=copie(o,g);o2.rotation_euler.x=pi;o2.location.z=-r*.1
    revolution(arrondi(r*.9,r*.24,r*.1,-r*.12),M['ganache' if c!='cacao' else 'choco'],'garn',64,g);return g
def tablette():
    g=vide('tab');boite(.4,.04,.62,M['choco'],.01,parent=g)
    for i in range(3):
        for j in range(4): boite(.112,.03,.13,M['choco'],.014,parent=g).location=((i-1)*.126,-.026,(j-1.5)*.149)
    return g
def gaufrette():
    g=vide('gau');t=np.linspace(0,1,60);V,F=tube(np.stack([0*t,0*t,t*1.05],-1),.058*(1-.12*t),None,seg=28);o=obj('rouleau',V,F,M['or_'],parent=g)
    for ph in(0,pi):
        u=np.linspace(0,1,160);a=u*TAU*3.4+ph;w=np.linspace(-.05,.05,5);U,W=np.meshgrid(u,w,indexing='ij');AA=U*TAU*3.4+ph;rr=(.0592+.004*np.cos(W/.05*pi/2))*(1-.12*U);obj('spire',np.stack([rr*np.cos(AA),rr*np.sin(AA),np.clip(U*1.05+W,0,1.05)],-1),faces(160,5),M['cacao'],parent=g)
    return g
def bille(r,m): 
    g=vide('bille');revolution([(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(0,pi,20)],M[m],'b',32,g);return g
def biscuit_perles(r=.3,seed=1):
    g=vide('bp');revolution(arrondi(r,.09,.04,-.045),M['cacao'],'d',64,g,lambda V:V*(1+.02*Bruit(seed,14)(V[...,0],V[...,1])[...,None]));q=np.random.default_rng(seed);src=[bille(.017,c) for c in('rose','vanille','caramel','choco')]
    for i in range(150):
        rr=r*.95*math.sqrt(q.random());a=q.random()*TAU;o=copie(src[q.integers(4)].children[0],g);o.location=(rr*math.cos(a),rr*math.sin(a),.05);o.scale=[q.uniform(.7,1.4)]*3
    for x in src: bpy.data.objects.remove(x.children[0]);
    return g
def pose(o,x,y,z,rx=0,ry=0,rz=0,e=1): o.location=(x,y,z);o.rotation_euler=(rad(rx),rad(ry),rad(rz));o.scale=(e,e,e);o['z']=z;return o
def construire():
    G={};G['reste']=vide('reste');G['part']=vide('part')
    corps(A1,A0+TAU,G['reste']);corps(A0,A1,G['part']);G['cr']=coulis(A1,A0+TAU,G['reste']);G['cp']=coulis(A0,A1,G['part'])
    revolution(arrondi(1.5,.11,.03,-.115),M['planche'],'planche',128)
    T=H+.03;D=[];D2=[]
    def d(o,t,part=False): o.parent=G['part' if part else 'reste'];o['t']=t;D.append(o)
    m=macaron
    d(pose(tablette(),-.1,.34,T+.52,-6,4,12,1.15),.0);d(pose(tablette(),.56,.3,T+.46,-8,24,-14,1.05),.04);d(pose(gaufrette(),-.38,.42,T-.05,4,-7),.08);d(pose(gaufrette(),.3,.5,T-.05,4,16),.11)
    d(pose(m('caramel',.3),-.66,-.12,T+.29,82,8,-28),.16);d(pose(m('cacao',.36),.46,.02,T+.34,80,-6,14),.2);d(pose(m('rose',.3),.08,.2,T+.3,78,0,-6),.24)
    d(pose(m('vanille',.3),-.26,-.1,T+.29,76,12,-8),.28);d(pose(m('vanille',.25),.08,-.3,T+.1,4,3),.33);d(pose(m('rose',.24),-.2,.12,T+.62,8,-6),.5);d(pose(m('vanille',.22),.76,.28,T+.22,84,0,50),.36)
    d(pose(bille(.105,'or_'),-.5,-.52,T+.1),.4);d(pose(bille(.1,'or_'),.36,-.42,T+.09),.42,True);d(pose(m('cacao',.19),.47,-.62,T+.08,6,5),.46,True);d(pose(bille(.05,'rose'),.2,-.66,T+.045),.52,True)
    for i,(x,y,r,c) in enumerate([(-.2,-.6,.05,'vanille'),(-.1,-.5,.045,'rose'),(-.62,-.42,.045,'vanille'),(.8,-.1,.09,'or_'),(-.85,.05,.07,'choco'),(-.3,-.46,.035,'choco')]): d(pose(bille(r,c),x,y,T+r*.95),.5+i*.015)
    def flanc(o,a,z,t,dr=.03,part=False,tilt=0): a=rad(a);o.location=((R+dr)*math.cos(a),(R+dr)*math.sin(a),z);o.rotation_euler=(rad(90+tilt),0,a+pi/2);o['z']=z;d(o,t,part);o['flanc']=a
    flanc(biscuit_perles(.33,2),-112,.32,.6);flanc(biscuit_perles(.27,5),-20,.55,.64)
    d(pose(m('rose',.23),-.55,-1.28,-.03,0,3),.72);d(pose(m('cacao',.23),1.2,-.55,.09,0,-3),.76);d(pose(m('caramel',.25),-1.13,-.35,.27,84,0,-62),.68);d(pose(gaufrette(),1.2,-.2,-.02,-4,16,0,1.0),.74)
    q=np.random.default_rng(8)
    for i in range(64):
        a=q.uniform(-175,-5);c=['choco','cacao','rose','vanille','or_'][q.integers(5)];r=q.uniform(.012,.028);z=H*q.random()**1.5*.8+.03;ar=rad(a)
        flanc(bille(r,c),a,z,.55+.3*q.random(),.005,A0<ar<A1)
    for i in range(70):
        a=q.uniform(0,TAU);rr=q.uniform(1.2,2.15);c=['choco','cacao','vanille','rose','or_'][q.integers(5)];r=q.uniform(.012,.035);d(pose(bille(r,c),rr*math.cos(a),rr*math.sin(a),(0 if rr<1.46 else -.115)+r*.8),.6+.3*q.random())
    G['decor']=D
    # moule, papier, pâte, génoises
    G['moule']=revolution([(0,-.03),(1.06,-.03),(1.09,0),(1.09,.86),(1.125,.875),(1.125,.9),(1.07,.9),(1.06,.02),(0,.02)],M['metal'],'moule',128)
    G['cercle']=revolution([(1.06,.02),(1.06,-.03),(1.09,0),(1.09,.86),(1.125,.875),(1.125,.9),(1.07,.9),(1.06,.02)],M['metal'],'cercle',128)
    np1=Bruit(21,5);np2=Bruit(22,11);k=300;a=np.linspace(0,TAU,k,endpoint=False);zz=np.linspace(0,1,24);Z,A=np.meshgrid(zz,a,indexing='ij');x,y=np.cos(A),np.sin(A);pli=np1(x*1.4,y*1.4)*.5+np2(x,y,Z)*.35
    ha=1.12+.13*np1(x*.9,y*.9,3);rr=1.045+nss(.65,1,Z)*(.07+.1*pli)+.008*np2(x*2,y*2,Z*4);rr=np.where(Z*ha<.93,np.clip(rr,1.0,1.05),np.maximum(rr,1.03));G['papier']=obj('papier',np.stack([rr*x,rr*y,Z*ha],-1),faces(24,k,True),M['papier']);
    rp=np.linspace(0,1.035,60);a=np.linspace(0,TAU,160,endpoint=False);RP,AP=np.meshgrid(rp,a,indexing='ij');G['gr']=(RP,AP);G['pate']=obj('pate',np.stack([RP*np.cos(AP),RP*np.sin(AP),0*RP],-1),faces(60,160,True)[:,::-1],M['pate'])
    G['genoises']=[]
    for i in range(3):
        g=vide('gen');b=Bruit(40+i,9);revolution(arrondi(.97,.34,.05),M['biscuit'],'g',160,g,lambda V:V*(1+.006*b(V[...,0]*2,V[...,1]*2,V[...,2]*2)[...,None]))
        if i<2: revolution(arrondi(.965,.085,.035,.335),M['beurre'],'c',160,g,lambda V:V*(1+.02*b(V[...,0]*2,V[...,1]*2,V[...,2])[...,None]))
        G['genoises'].append(g)
    t=np.linspace(0,1,50);V,F=tube(np.stack([0*t,0*t,t],-1),.1,None,seg=24);G['jet']=obj('jet',V,F,M['pate']);G['jet2']=obj('jet2',V,F,M['choco'])
    # couteau
    c=vide('couteau');L=np.array([(-1.5,.05),(-1.3,0),(0,0),(0,.3),(-1.1,.3),(-1.4,.18)]);V=[];
    for s,e in((-1,.002),(1,.002)):
        V+=[(x,s*(.002 if z<.06 else .011),z) for x,z in L]
    n=len(L);F=[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)];obj('lame',V,F,M['acier'],lisse=False,parent=c);boite(.85,.075,.17,M['manche'],.035,parent=c).location=(.44,0,.2);boite(.05,.08,.18,M['acier'],.02,parent=c).location=(.02,0,.2);G['couteau']=c;return G
def vis(o,v):
    for x in [o,*o.children_recursive]: x.hide_render=not v
def etat(G,p):
    "p de 0 à 1 : toute la recette"
    CRU=np.array([.93,.78,.47]);DORE=np.array([.78,.4,.1]);BRUN=np.array([.36,.12,.03])
    a=ss(0,.17,p);cuit=ss(.185,.27,p);sort=ss(.285,.36,p);retombe=ss(.268,.293,p)
    # 1 pâte versée et cuite
    # démoulage : le cercle et le papier montent, le dessus doré se pose sur la première génoise, puis la crème le couvre
    v=p<.375;vis(G['moule'],p<.285);vis(G['cercle'],.285<=p<.36);vis(G['pate'],v and p>.022);vis(G['papier'],p<.36)
    zb=lerp(.03,.72,a)+.14*cuit
    if v:
        RP,AP=G['gr'];x,y=RP*np.cos(AP),RP*np.sin(AP);n1=nb(x,y);coule=ss(.02,.045,p)*(1-ss(.15,.19,p))
        z=zb+.012*n1+.1*cuit*(1-RP**2)+coule*(.13*np.exp(-(RP/.17)**2)+.03*np.cos(RP*26-p*260)*np.exp(-(RP/.4)**2))-.02*(RP>1.02)
        tache=np.clip(.5+.35*Bruit(31,7)(x,y)+.5*nss(.6,1,RP),0,1)[...,None]*ss(.4,1,cuit);c=lerp(CRU,DORE,cuit)*(1-tache)+BRUN*tache*.8+DORE*.2*tache
        maj(G['pate'],np.stack([x,y,z],-1),c);G['cercle'].location.z=G['papier'].location.z=4.6*sort
        k=lerp(1,.35,retombe);G['pate'].scale=(lerp(1,.94,retombe),)*2+(k,);G['pate'].location.z=retombe*(.325-zb*k)
    # jets
    for j,(t0,t1,c,zz) in {'jet':(.012,.165,CRU,zb),'jet2':(.555,.62,None,H+.03)}.items():
        on=t0<=p<t1;vis(G[j],on)
        if on:
            f=(p-t0)/(t1-t0);bas=lerp(zz,5,ss(.86,1,f));t=np.linspace(0,1,50);haut=lerp(5,zz,ss(0,.08,f));base=max(bas,haut);r=(.15 if j=='jet' else .07)*(1-.35*f)*(1+.9*t**2);ond=.03*np.sin(t*7+p*90)
            V,F=tube(np.stack([ond*(t),.02*np.sin(t*5+p*70),base+t*(5-base)],-1),r*(1+.4*np.exp(-t/.03)),None,seg=24);maj(G[j],V,np.tile(CRU,(len(V)*24,1)) if c is not None else None)
    # 2 génoises
    for i,g in enumerate(G['genoises']):
        on=p>=(.285 if i==0 else .35) and p<.56
        z=i*.42
        if i:
            x=(p-.318-i*.048)/.048;on=on and x>0;z+=2.6*(1-clamp(x))**2
        vis(g,on);g.location.z=z
        if i==0: e=ss(.345,.374,p);c=next(x for x in g.children if x.name[0]=='c');c.scale=(max(.01,e),)*2+(1,);vis(c,on and e>0)
    # 3 glaçage
    fini=p>=.555;gl=ss(.46,.555,p);seuil=lerp(H+.6,-.4,gl) if not fini else -9
    M['glacage'].node_tree.nodes['seuil'].inputs[1].default_value=seuil
    for k in('reste','part'):
        for o in G[k].children:
            if o.name.startswith('corps'): vis(o,p>.46)
            if o.name.startswith('coupe'): vis(o,fini)
    # 4 chocolat
    g=ss(0,1,(p-.565)/.13) if p>.565 else 0
    for k,(x,y) in {'cr':(A1,A0+TAU),'cp':(A0,A1)}.items():
        vis(G[k],g>0)
        if g>0 and G[k].get('g_')!=g: G[k]['g_']=g;maj(G[k],coulis_v(x,y,max(g,.03))[0])
    # 5 décor
    for o in G['decor']:
        t=.66+.17*o['t']
        if 'flanc' in o:
            x=clamp((p-t+.012)/.02);vis(o,x>0);e=1.9*(1-x*x);a=o['flanc'];r=R+(.03 if len(o.children)>2 else .005)+e;o.location=(r*math.cos(a),r*math.sin(a),o['z'])
        else:
            h=chute(p,t,.028,3.4);vis(o,h is not None);o.location.z=o['z']+(h or 0);tournoie(o,h or 0,o['t']*90)
    # 6 couteau et part
    c=G['couteau'];on=.85<p<.955;vis(c,on)
    if on:
        d=ss(.85,.905,p);u=ss(.915,.955,p);c.rotation_euler=(0,rad(lerp(24,2,d)),A0+0);q=1.0;c.location=(q*1.42*math.cos(A0),q*1.42*math.sin(A0),lerp(2.9,.03,d)+3.2*u)
    w=ss(.925,1,p);th=rad(58)*w;C=Vector((.6*math.cos(BIS),.6*math.sin(BIS),0));dep=C+Vector((.42,-.62,0))*w;R_=Matrix.Rotation(th,3,'Z');G['part'].location=dep-R_@C;G['part'].rotation_euler.z=th
if __name__=='__main__':
    ar=sys.argv[sys.argv.index('--')+3:];sortie,res,spp=ar[0],int(ar[1]),int(ar[2]);G=scene(res,spp)
    import time
    for q in ar[3:]:
        t=time.time();f=f'{sortie}{q}.png'
        if os.path.exists(f) and 'force' not in sortie: continue
        etat(G,float(q));rendre(f);print('IMG',q,round(time.time()-t,1),flush=True)
