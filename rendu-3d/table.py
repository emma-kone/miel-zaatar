# La table du restaurant : elle se dresse pour deux (film « table »), puis s'agrandit de 1 à 12 personnes (film « capacite », mot-clé en 1er argument).
import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1]);from lib import *
CREME=(.93,.86,.76);CERISE=(.26,.007,.022);ROSE=(.86,.36,.42);PERSIL=(.012,.075,.042);R=2.9
def verre(nom='verre',c=(1,1,1),ior=1.45):
    m=mat(nom,c,rough=.0,trans=1);t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['IOR'].default_value=ior
    N=t.nodes.new;L=t.links.new;lp=N('ShaderNodeLightPath');tr=N('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(*[.55+.4*x for x in c],1);mx=N('ShaderNodeMixShader');L(lp.outputs['Is Shadow Ray'],mx.inputs[0]);L(b.outputs[0],mx.inputs[1]);L(tr.outputs[0],mx.inputs[2]);L(mx.outputs[0],t.nodes['Material Output'].inputs[0]);return m
def emission(c,f):
    m=bpy.data.materials.new('feu');m.use_nodes=True;I=m.node_tree.nodes['Principled BSDF'].inputs;I['Emission Color'].default_value=(*c,1);I['Emission Strength'].default_value=f;I['Base Color'].default_value=(0,0,0,1);return m
def lame(Y,W,E,Z,m,parent,creux=None,x=0,n=13):
    "pièce de métal allongée : largeur, épaisseur et hauteur le long de Y"
    Y,W,E,Z=[np.asarray(v,float) for v in(Y,W,E,Z)];yy=np.linspace(Y[0],Y[-1],70);w,e,z=[np.interp(yy,Y,v) for v in(W,E,Z)]
    k=np.ones(9)/9;w,z=[np.convolve(np.pad(v,4,mode='edge'),k,'valid') for v in(w,z)];c=np.interp(yy,Y,creux) if creux is not None else 0*yy
    a=np.linspace(0,TAU,2*n,endpoint=False);X=np.sign(np.cos(a))*np.abs(np.cos(a))**.7;H=np.sin(a)
    V=np.stack([x+w[:,None]*X,np.repeat(yy[:,None],2*n,1),z[:,None]+e[:,None]*H-c[:,None]*(1-X**2)],-1);o=obj('lame',V,faces(70,2*n,True),m,parent=parent)
    b=len(yy)-1;return o
def fourchette(m,p):
    g=vide('f',p);lame([-.72,-.6,-.1,.18,.32,.4],[.03,.055,.03,.035,.1,.105],[.012]*6,[.02,.03,.075,.06,.05,.05],m,g)
    for x in(-.081,-.027,.027,.081): lame([.38,.5,.72],[.018,.017,.009],[.011,.011,.008],[.05,.03,.075],m,g,x=x,n=6)
    return g
def couteau(m,p): g=vide('c',p);lame([-.72,-.6,-.05,.0,.1,.5,.7,.78],[.03,.05,.042,.035,.062,.068,.045,.006],[.024,.026,.02,.014,.009,.007,.006,.004],[.03]*8,m,g);return g
def cuillere(m,p): g=vide('u',p);lame([-.72,-.6,-.1,.2,.3,.45,.6,.7],[.03,.055,.03,.03,.09,.145,.12,.02],[.012]*8,[.02,.03,.075,.055,.07,.08,.08,.075],m,g,creux=[0,0,0,0,.03,.065,.05,0]);return g
def rose(r,m,seed):
    g=vide('rose');q=np.random.default_rng(seed)
    for i in range(26):
        k=i/25;a0=i*2.4;rr=r*(.08+.8*k**.8);ouv=.15+1.0*k**1.5;h=r*(1.05-.35*k);larg=1.9-.6*k
        u=np.linspace(-1,1,13);v=np.linspace(0,1,9);U,W=np.meshgrid(u,v,indexing='ij');bord=(1-np.abs(U)**3*.45)
        rad=rr*(.35+.65*np.sin(W*pi/2))+ouv*r*.5*W**3;a=a0+U*larg*.5*(.55+.45*W);z=h*W*bord-r*.35*k*W**4+q.uniform(-.02,.02)*r
        rad=rad+r*.04*np.sin(U*5+i)*W**2;o=obj('p',np.stack([rad*np.cos(a),rad*np.sin(a),z],-1),faces(13,9),m,parent=g)
    return g
def feuille(m,p,l=.3):
    u=np.linspace(0,1,12);v=np.linspace(-1,1,7);U,W=np.meshgrid(u,v,indexing='ij');w=l*.3*np.sin(pi*U**.8);return obj('fe',np.stack([l*U,w*W,.25*l*np.sin(pi*U)+.05*l*np.abs(W)-.3*l*U**2],-1),faces(12,7),m,parent=p)
NA,ND=(110,36);A_=np.concatenate([np.linspace(0,pi,NA,endpoint=False),np.full(ND,pi),pi+np.linspace(0,pi,NA,endpoint=False),np.full(ND,0.)])
O_=np.concatenate([np.ones(NA),np.linspace(1,-1,ND,endpoint=False),-np.ones(NA),np.linspace(-1,1,ND,endpoint=False)]);D_=np.concatenate([np.zeros(NA),np.linspace(0,1,ND,endpoint=False),np.ones(NA),1+np.linspace(0,1,ND,endpoint=False)])
RR=np.concatenate([np.linspace(0,R-.12,60),np.linspace(R-.1,R+.95,90)]);NT=len(A_)
RI,AI=np.meshgrid(RR,A_,indexing='ij');OI=np.broadcast_to(O_,RI.shape);plis=Bruit(5,1.1);onde=Bruit(9,.55)
def nappe(u,L=0):
    # phase des plis : longueur parcourue le long du bord
    ph=(np.where(D_>=1,pi,0)*0+np.concatenate([np.linspace(0,pi,NA,endpoint=False),np.full(ND,pi),pi+np.linspace(0,pi,NA,endpoint=False),np.full(ND,TAU)])*R+D_*2*L)/(R+2*L/pi)
    d=np.clip(RI-R,0,None);k3=ss(1,4,L);f=lambda n:np.sin(n*ph+1.4*np.sin(3*ph)+.8*np.sin(5*ph+1));pli=.5+.5*(f(17)*(1-k3)+f(29)*k3);k=nss(0,.55,d)
    r1=np.minimum(RI,R)+.1*np.sin(np.clip(d/.16,0,1)*pi/2)+k*(.05+.2*pli)+.05*d;X=RI*np.cos(AI);Y=RI*np.sin(AI)+L*OI
    z1=.012+.011*plis(X,Y)+.016*(np.exp(-(X/.05)**2)+np.exp(-((Y-.25)/.05)**2))*nss(R+.1,R-.4,RI)-.1*(1-np.cos(np.clip(d/.16,0,1)*pi/2))-np.clip(d-.13,0,None)*.95
    h=6.6*(1-u)**1.6;amp=.32*(1-ss(.72,1,u));z0=h+amp*onde(X+3*u,Y,2.5*u)-.5*(RI/R)**2*(1-u)*.8+.25*np.clip(RI-R*.5,0,None)*(1-u)
    p=ss(.6,1,u);s=nss(0,1,np.clip(p*2.1-(1-RI/(R+.95))*1.1,0,1));rr=RI*(1-s)+r1*s;z=np.maximum(z0*(1-s)+z1*s,np.where(RI<R,np.maximum(z1,.012),z1));return np.stack([rr*np.cos(AI),rr*np.sin(AI)+L*OI+h*.8*(1-ss(.35,.68,u)),z],-1)
CHEMIN=2.03;PLACES=12;COUVERT=.88
def chemin(s,r,L):
    "point du tour de table à la fraction s, en partant du devant, et son orientation"
    P=TAU*r+4*L;q=(s%1)*P;a=r*pi/2
    if q<a: t=q/r;return r*math.sin(t),-L-r*math.cos(t),t
    if q<a+2*L: return r,-L+q-a,pi/2
    if q<3*a+2*L: t=(q-2*L)/r;return r*math.sin(t),L-r*math.cos(t),t
    if q<3*a+4*L: return -r,L-(q-3*a-2*L),1.5*pi
    t=(q-4*L)/r;return r*math.sin(t),-L-r*math.cos(t),t
def allonge(n): return max(0,(2.32*n-TAU*CHEMIN)/4)
def places(x):
    "x = nombre de personnes, avec les passages de n à n+1 : liste (fraction, arrivée 0..1) et rallonge"
    n=int(x+1e-6);e=x-n
    if e<1e-4: return [((i+.5)/n,1) for i in range(n)],allonge(n)
    m=(n+1)//2;k=ss(0,.8,e);l=[(lerp((i+.5)/n,((i if i<m else i+1)+.5)/(n+1),k),1) for i in range(n)];l.insert(m,((m+.5)/(n+1),e));return l,lerp(allonge(n),allonge(n+1),k)
def cadrer(o,L):
    "recule la caméra pour que table et chaises tiennent juste dans l'image"
    v=Vector((0,-10.6,8.06)).normalized();P=[Vector((*chemin(i/40,4.3,L)[:2],z)) for i in range(40) for z in(-2.9,.45)];haut=Vector((0,v.z,-v.y));T=.3*.95;D,t=16.,0.
    for _ in range(60):
        c=v*D+haut*t;w=[(p.x/(p-c).dot(-v),(p-c).dot(haut)/(p-c).dot(-v)) for p in P];a,b=max(y for _,y in w),min(y for _,y in w);t+=(a+b)/2*D*.8;D*=1+.7*(max(max(abs(x) for x,_ in w),(a-b)/2)/T-1)
    o.location=v*D+haut*t;o.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
def bois():
    m=mat('bois',(.10,.035,.014),(.27,.115,.05),echelle=2.2,rough=.38,coat=.35,seuils=(.3,.7));t=m.node_tree;n=[x for x in t.nodes if x.type=='TEX_NOISE'][0];l=[l for l in n.inputs['Vector'].links][0];mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.55,5,1);src=l.from_socket;t.links.new(src,mp.inputs[0]);t.links.new(mp.outputs[0],n.inputs['Vector']);return strier(m,(3,60,3),.25,.01)
def scene(res,spp,nb=2):
    s=reset(res,spp);s.cycles.transmission_bounces=6;s.cycles.max_bounces=8;s.cycles.transparent_max_bounces=10;G={};G['lampes']=[(l,l.data.energy) for l in(lampe((-6,1.5,4.2),1.6,900,(1,.90,.78)),lampe((5,3.5,4.5),2.6,260,(1,.95,.93)),lampe((1,-7,4),4,130,(1,.95,.92)))];s.world.node_tree.nodes['Background'].inputs[1].default_value=.3
    b=bois();G['plateau']=revolution(arrondi(R,.2,.07,-.2),b,'plateau',160);G['pied']=[revolution([(0,-2.9),(1.3,-2.9),(1.25,-2.8),(.3,-2.6),(.2,-2.3),(.2,-.2)],b,'pied') for _ in(0,1)];catcher(-2.9)
    # le rose de la page, vu seulement à travers les verres
    bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-2.88));f=bpy.context.object;f.data.materials.append(emission((.96,.72,.745),.93));f.visible_camera=f.visible_diffuse=f.visible_glossy=f.visible_shadow=False
    li=strier(strier(mat_attr('lin',rough=.92,bump=.05,sss=0),(170,6,6),.22,.006),(6,170,6),.22,.006);o=obj('nappe',nappe(1),faces(len(RR),NT,True)[:,::-1],li);G['nappe']=o
    d=RI-R;lis=((d>.62)&(d<.72))|((d>.76)&(d<.785));couleur(o,np.where(lis[...,None],CERISE,(.90,.84,.75)))
    # assiettes et serviettes
    por=mat('porcelaine',(.90,.86,.79),rough=.16,coat=.6);fil=mat('filet',(.75,.42,.14),rough=.22,metal=1);vert=mat('gres',PERSIL,(.03,.13,.075),echelle=5,rough=.24,coat=.6,bump=.05,bech=14);inox=mat('laiton',(.86,.60,.30),rough=.2,metal=1);serv=strier(strier(mat('serviette',ROSE,rough=.95),(120,5,5),.25,.008),(5,120,5),.25,.008)
    def assiette(r,m,p): 
        g=vide('a',p);revolution([(0,.0),(r*.55,.0),(r*.6,.02),(r*.99,.085),(r,.095),(r*.99,.105),(r*.66,.05),(r*.6,.035),(0,.03)],m,parent=g,seg=128)
        a=np.linspace(0,TAU,129);V,F=tube(np.stack([r*.992*np.cos(a),r*.992*np.sin(a),0*a+.101],-1),.008,fil);obj('filet',V,F,fil,parent=g);return g
    ve=verre();eau=verre('eau',(.95,.98,1),1.12)
    for i in range(nb):
        g=vide('place');G['place',i]=g;g.scale=(COUVERT,)*3
        G['grande',i]=assiette(.88,por,g);G['petite',i]=assiette(.60,vert,g);G['petite',i]['z']=.045
        n=vide('serv',g);n['z']=.105;G['serv',i]=n
        for k in range(3):
            u=np.linspace(-1,1,40);v=np.linspace(-1,1,26);U,W=np.meshgrid(u,v,indexing='ij');e=.03;larg=.2*(1+.55*np.abs(U)**1.4)*(1-.1*k)
            o=obj('pli',np.stack([W*larg+.02*np.sin(3*U+k),U*(.50-.02*k),.02+k*.032+.022*(1-W**2)*(1+.4*np.sin(5*W+k))+.012*np.sin(4*U+k)],-1),faces(40,26),serv,parent=n);md=o.modifiers.new('s','SOLIDIFY');md.thickness=.014
        a=np.linspace(0,TAU,65);V,F=tube(np.stack([.225*np.cos(a),0*a,.066+.082*np.sin(a)],-1),.026,inox);obj('anneau',V,F,inox,parent=n)
        for nom,f,x in(('four',fourchette,-1.05),('cout',couteau,1.02),('cuil',cuillere,1.27)): k=f(inox,g);k.location.x=x;k['x']=x;G[nom,i]=k
        v=vide('v',g);G['verre',i]=v;v.location=(.80,1.0,0);h=.92;r0,r1=.24,.33
        revolution([(0,.0),(r0-.02,.0),(r0,.02),(r1,h-.01),(r1-.008,h),(r1-.018,h-.01),(r0-.022,.075),(r0-.05,.055),(0,.05)],ve,parent=v)
        G['eau',i]=revolution([(0,.055),(r0-.05,.058),(r0-.024,.078),(r0-.02,.1),(r0,.99),(0,1)],eau,parent=v,nom='eau')
    # chaises : assise et dossier en velours, bois courbé
    vel=mat('velours',(.30,.010,.028),(.40,.018,.045),echelle=5,rough=.8,bump=.08,bech=60);vel.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.6;bc=mat('hetre',(.07,.024,.010),(.15,.055,.022),echelle=4,rough=.35,coat=.4)
    def carre(V): a=np.arctan2(V[...,1],V[...,0]);k=(np.abs(np.cos(a))**4+np.abs(np.sin(a))**4)**-.25;V=V.copy();V[...,0]*=k;V[...,1]*=k;return V
    for i in range(nb):
        g=vide('chaise');G['chaise',i]=g;revolution(arrondi(.78,.1,.04,-1.42),bc,parent=g,deform=carre);revolution(arrondi(.76,.26,.12,-1.34),vel,parent=g,deform=carre)
        dos=lambda x,z:-.74-.24*(z+1.35)/1.7-.12*(1-(x/.76)**2)
        t=np.linspace(0,pi,60);x=-.76*np.sign(np.cos(t))*np.abs(np.cos(t))**.55;z=-1.35+1.78*np.sin(t)**.5;V,F=tube(np.stack([x,dos(x,z),z],-1),.055,bc);obj('arceau',V,F,bc,parent=g)
        U,W=np.meshgrid(np.linspace(-1,1,24),np.linspace(-1,1,24),indexing='ij');X=U*np.sqrt(1-W**2/2)*.66;Z=-.33+W*np.sqrt(1-U**2/2)*.66;b_=np.clip(1-np.maximum(np.abs(U),np.abs(W))**6,0,1)**.5
        for c in(1,-1): obj('coussin',np.stack([X,dos(X,Z)+c*.10*b_,Z],-1),faces(24,24)[:,::c],vel,parent=g)
        for a,c in((-1,-1),(1,-1),(-1,1),(1,1)): V,F=tube([(a*.66,c*.66,-1.36),(a*.70,c*.72,-2.1),(a*.78,c*.84,-2.9)],np.array([.075,.065,.045]),bc);obj('pied',V,F,bc,parent=g)
    # cruche
    g=vide('cruche');G['cruche']=g
    def bec(V): a=np.arctan2(V[...,1],V[...,0]);k=nss(1.05,1.36,V[...,2])*np.exp(-(a/.42)**2);V=V.copy();V[...,0]+=.2*k;V[...,2]+=.03*k;return V
    revolution([(0,0),(.33,0),(.36,.03),(.47,.35),(.44,.72),(.29,1.02),(.27,1.15),(.33,1.36),(.31,1.37),(.25,1.15),(.27,1.0),(.41,.72),(.43,.35),(.3,.06),(0,.05)],vert,parent=g,deform=bec,seg=120)
    a=np.linspace(-1.45,1.45,30);V,F=tube(np.stack([-.36-.32*np.cos(a),0*a,.82+.42*np.sin(a)],-1),.048,vert);obj('anse',V,F,vert,parent=g)
    G['jet']=obj('jet',np.zeros((40*12,3)),faces(40,12,True),eau)
    # fleurs
    g=vide('vase');G['vase']=g;g['p']=(-.34,.42);revolution([(0,0),(.2,0),(.23,.03),(.29,.22),(.22,.44),(.13,.55),(.15,.62),(.13,.62),(.1,.54),(0,.5)],por,parent=g)
    tige=mat('tige',(.05,.16,.035),rough=.5);fe=mat('feuille',(.035,.15,.035),(.09,.27,.06),echelle=9,rough=.42,sss=.1)
    pet=[mat('petale'+str(i),c,c2,echelle=7,rough=.6,sss=.25) for i,(c,c2) in enumerate((((.80,.23,.30),(.93,.46,.50)),((.30,.008,.03),(.45,.02,.05)),((1,.55,.46),(1,.72,.58))))]
    for i,(x,y,z,r,c) in enumerate(((0,-.16,.86,.2,0),(-.27,.0,.83,.18,1),(.25,.03,.85,.185,2),(.03,.2,1.02,.18,1),(-.2,.22,.98,.16,2),(.24,.27,.96,.16,0),(-.08,.0,1.02,.17,2))):
        f=rose(r,pet[c],i);f.parent=g;f.location=(x,y,z);f.rotation_euler=(-y*2.0-.25,x*2.2,i);t=np.linspace(0,1,14)[:,None];V,F=tube((1-t)*np.array([x*.15,y*.15,.45])+t*np.array([x,y,z+.02]),.014,tige);obj('t',V,F,tige,parent=g)
    for i in range(16): a=i*2.4;f=feuille(fe,g,.3+.06*(i%3));f.location=(.13*math.cos(a),.13*math.sin(a),.66+.018*i);f.rotation_euler=(.2*math.sin(i),-.35+.25*math.cos(i*1.7),a)
    # bougie
    amb=verre('ambre',(.95,.72,.62))
    for i in range(3 if nb>2 else 1):
        g=vide('bougie');G['bougie',i]=g;revolution([(0,0),(.2,0),(.215,.02),(.215,.42),(.205,.43),(.195,.42),(.195,.04),(0,.03)],amb,parent=g);revolution([(0,.035),(.19,.035),(.19,.27),(.17,.262),(0,.255)],mat('cire',(.95,.87,.74),rough=.4,sss=.6),parent=g)
        V,F=tube([(0,0,.25),(0,0,.3),(.006,0,.335)],.007,None);obj('meche',V,F,mat('meche',(.02,.015,.01)),parent=g)
        fl=vide('flamme',g);fl.location=(.004,0,.31);G['flamme',i]=fl;z=np.linspace(0,1,22);revolution(np.stack([.062*np.sin(pi*z**.62)*(1-.25*z)+1e-4,.34*z],-1),emission((1,.34,.03),1.5),parent=fl);revolution(np.stack([.034*np.sin(pi*z**.6)+1e-4,.02+.19*z],-1),emission((1,.74,.28),1.7),parent=fl)
        l=bpy.data.lights.new('b','POINT');l.color=(1,.52,.2);l.shadow_soft_size=.09;lo=bpy.data.objects.new('b',l);bpy.context.collection.objects.link(lo);lo.parent=g;lo.location=(0,0,.62);G['lum',i]=l
    # carton « Réservé »
    g=vide('carton');G['carton']=g;g['p']=(0,-.55);pap=mat('papier',CERISE,rough=.85,bump=.04,bech=90)
    for s_ in(-1,1): o=boite(.92,.012,.5,pap,.003,parent=g);o.location=(0,s_*.115,.235);o.rotation_euler=(s_*rad(26),0,0)
    c=bpy.data.curves.new('mot','FONT');c.body='Réservé';c.font=bpy.data.fonts.load(sys.argv[sys.argv.index('--')+1]+'/caprasimo.ttf');c.size=.215;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.002;o=bpy.data.objects.new('mot',c);bpy.context.collection.objects.link(o);o.data.materials.append(mat('encre',(.95,.84,.70),rough=.5));o.parent=g;o.location=(0,-.127,.235);o.rotation_euler=(rad(90-26),0,0)
    G['cam']=camera((0,-10.6,7.9),(0,.02,-.16),60);return G
def voir(o,v):
    o.hide_render=not v
    for c in o.children: voir(c,v)
def descend(p,t0,d,h=6.5):
    "descente posée à la main : rapide puis retenue ; None avant l'arrivée"
    x=(p-t0)/d;return None if x<=0 else h*(1-clamp(x))**2.6
def installer(G,x,recul=0):
    "dispose tables, chaises et couverts pour x personnes ; recul écarte les chaises"
    l,L=places(x);maj(G['nappe'],nappe(1,L)) if L or x!=2 else None;cadrer(G['cam'],L)
    for k,o in enumerate(G['pied']): o.location.y=(2*k-1)*L*.75
    for i in range(PLACES if ('place',2) in G else 2):
        g,c=G['place',i],G['chaise',i];la=i<len(l);voir(g,la);voir(c,la)
        if not la: continue
        s,e=l[i];a,b,t=chemin(s,CHEMIN,L);h=5.5*(1-ss(.1,1,e))**1.6;g.location=(a,b,.016+h);g.rotation_euler=(.12*min(1,h),0,t);voir(g,e>.1)
        d=3.42+recul+3.2*(1-ss(0,.85,e))**1.5;a,b,t=chemin(s,CHEMIN,L);n=Vector((math.sin(t),-math.cos(t),0));c.location=Vector((a,b,0))+n*(d-CHEMIN);c.rotation_euler=(0,0,t)
        if e<1: c.location.z=2.2*(1-ss(0,.85,e))
    return L
def bougie(G,i,p,f):
    voir(G['flamme',i],f>.02);s=max(.02,f*(1+.1*math.sin(p*330)));G['flamme',i].scale=(1,1,s);G['flamme',i].rotation_euler=(0,.06*math.sin(p*210),0);G['lum',i].energy=120*f*(1+.08*math.sin(p*290))
def ambiance(G,f):
    for l,e in G['lampes']: l.data.energy=e*(1-.62*f)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.3*(1-.55*f)
def etat_n(G,x):
    "table dressée pour x personnes"
    L=installer(G,x);ambiance(G,1);voir(G['plateau'],False);voir(G['cruche'],False);voir(G['jet'],False)
    for i in range(PLACES): G['eau',i].scale=(1,1,.72);G['eau',i].location.z=.055*.28
    G['vase'].location=(-.34,.42,.016);G['carton'].location=(.44*ss(2,3,x),-.5-.5*L,.016);G['carton'].rotation_euler=(0,0,.06)
    for i,y in enumerate((.32,1.0+.62*L,-.2-.22*L)):
        k=1 if i==0 else ss(.9,1.8,L);g=G['bougie',i];voir(g,k>.02);g.location=(.44 if i==0 else (0,.12,-.32)[i],y,.016);g.scale=(k,)*3 if k>.02 else (1,)*3;bougie(G,i,x*.37+i,k)
def etat(G,p):
    "la table se dresse pour deux"
    installer(G,2);u=clamp(p/.24);voir(G['nappe'],u>0);maj(G['nappe'],nappe(ss(0,1,u)*.5+u*.5)) if u>0 else None
    def pose(cle,t0,d,base=0,tour=.5):
        o=G[cle];h=descend(p,t0,d);voir(o,h is not None)
        if h is not None: k=min(1,h/2.5);o.location.z=base+h;o.rotation_euler=(.35*k,-.2*k,tour*k)
    for i in(0,1):
        e=.022*(1-i);pose(('grande',i),.21+e,.12);pose(('petite',i),.28+e,.12,.045);pose(('serv',i),.35+e,.12,.105,1.2);pose(('verre',i),.50+e,.12)
        for j,n in enumerate(('four','cout','cuil')): pose((n,i),.40+e+.022*j,.11,.004,.8)
        n=ss(.655+.085*(1-i),.715+.085*(1-i),p);o=G['eau',i];voir(o,n>.01);o.scale=(1,1,max(.02,.72*n));o.location.z=.055*(1-.72*n)
        # les chaises s'approchent
        c=G['chaise',i];x=ss(.80+.03*(1-i),.93+.03*(1-i),p);voir(c,x>0);c.location.x+=(1 if c.location.x>0 else -1)*4.2*(1-x)
    G['vase']['p']=(-.34,.42);G['bougie',0]['p']=(.44,.32);G['carton']['p']=(0,-.55)
    for cle,t0,t in(('vase',.55,.9),(('bougie',0),.76,0),('carton',.90,-.7)):
        g=G[cle];h=descend(p,t0,.10);voir(g,h is not None);g.location=(*g['p'],.016+(h or 0));g.rotation_euler=(0,0,t*min(1,(h or 0)/2)+(.06 if cle=='carton' else 0))
    # la cruche arrive, sert à gauche, puis à droite, et repart
    c=G['cruche'];v=.60<p<.89;voir(c,v);inc=ss(.635,.655,p)*(1-ss(.71,.728,p))+ss(.728,.742,p)*(1-ss(.798,.815,p));cote=ss(.712,.738,p);jet=G['jet'];voir(jet,False)
    if v:
        V=[]
        for i in(1,0): x,y,t=chemin((i+.5)/2,CHEMIN,0);V.append((x+COUVERT*(.8*math.cos(t)-math.sin(t)),y+COUVERT*(.8*math.sin(t)+math.cos(t))))
        h=5*(1-ss(.60,.645,p))**1.5+5*ss(.81,.89,p)**1.6;ang=rad(78)*inc;L=Vector((.5,0,1.37));q=Euler((0,ang,0)).to_matrix();bx,by=[lerp(V[0][k],V[1][k],cote) for k in(0,1)]
        pt=Vector((bx-.06,by,1.62+h+.9*math.sin(pi*cote)*(0<cote<1)));c.rotation_euler=(0,ang,0);c.location=pt-q@L
        for i in(0,1):
            a,b=.652+.085*i,.712+.085*i
            if a<p<b:
                n=ss(.655+.085*i,.715+.085*i,p);haut=ss(b-.012,b,p);bas=ss(a,a+.012,p);z=np.linspace(1.6-1.4*haut*.9,lerp(1.6,.075+.66*n,bas),40);s=(1.6-z)/1.5;x=bx-.06+.09*np.sqrt(np.clip(s,0,1));ray=.034*(1-.35*s)*(1+.12*np.sin(z*22+p*400));V,_=tube(np.stack([x,0*z+by,z],-1),ray,None,seg=12);maj(jet,V);voir(jet,True)
    f=ss(.865,.91,p);ambiance(G,f);bougie(G,0,p,f)
if __name__=='__main__':
    ar=sys.argv[sys.argv.index('--')+3:];sortie,res,spp=ar[0],int(ar[1]),int(ar[2]);tablee=os.path.basename(sortie)=='c_';G=scene(res,spp,PLACES if tablee else 2)
    for x in ar[3:]:
        f=f'{sortie}{x}.png'
        if os.path.exists(f): continue
        etat_n(G,1+round(float(x)*96)/8) if tablee else etat(G,float(x));rendre(f);print('IMG',x,flush=True)
