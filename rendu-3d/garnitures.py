from lib import *
def mats():
    return dict(basilic=mat('basilic',(.025,.13,.018),(.05,.21,.03),5,.38,.35,22,.12,.15),nerv=mat('nerv',(.16,.32,.08),rough=.5),
     olive=mat('olive',(.012,.008,.009),(.035,.02,.02),6,.35,.1,24,0,.15),oliveint=mat('oliveint',(.16,.1,.07),(.22,.15,.1),8,.4),
     poivron=mat('poivron',(.035,.17,.012),(.1,.3,.03),7,.33,.12,18,.12,.15),poivint=mat('poivint',(.45,.62,.25),(.55,.7,.33),8,.35,sss=.2),rougeint=mat('rougeint',(.8,.2,.1),(.85,.3,.16),8,.35,sss=.2),rougep=mat('rougep',(.45,.014,.005),(.66,.05,.012),7,.33,.12,18,.12,.15),
     champ=mat('champ',(.75,.62,.45),(.86,.75,.6),5,.55,.2,30,.2),champb=mat('champb',(.3,.17,.09),(.42,.26,.15),8,.6,.3,40),lam=mat('lam',(.2,.1,.055),(.32,.18,.1),30,.7),
     mais=mat('mais',(.95,.55,.04),(.98,.68,.12),5,.25,.05,12,.25,.3),oignon=mat('oignon',(.42,.06,.17),(.6,.16,.3),6,.25,.05,15,.25,.2),oignonb=mat('oignonb',(.82,.68,.72),rough=.3,sss=.3),
     tomp=mat('tomp',(.62,.03,.01),(.75,.06,.015),5,.18,.05,9,.2,.4),tomc=mat('tomc',(.78,.13,.045),(.88,.25,.1),7,.25,.25,14,.35,.3),tomg=mat('tomg',(.85,.32,.06),(.8,.22,.05),10,.12,.1,20,.3,.6),pep=mat('pep',(.92,.72,.36),rough=.35),
     jambon=mat('jambon',(.56,.13,.09),(.78,.31,.22),13,.38,.3,30,.15,.2),poulet=strier(mat('poulet',(.78,.46,.2),(.3,.09,.02),9,.42,.6,24,.12,.2,seuils=(.44,.66)),(60,14,40),.8,.02),
     viande=mat('viande',(.17,.06,.025),(.33,.14,.06),6,.5,.9,22,.05,.15),thon=strier(mat('thon',(.5,.27,.16),(.74,.5,.33),12,.55,.5,30,.12),(26,9,20),.55,.02),
     crev=mat('crev',(.86,.22,.06),(.95,.62,.42),9,.3,.3,22,.25,.35,seuils=(.4,.6)),saumon=mat_attr('saumon',.3,.15,30,.2,.3),
     merguez=mat('merguez',(.33,.05,.02),(.5,.11,.04),9,.35,.7,26,.05,.3),gras=mat('gras',(.75,.42,.25),rough=.4,sss=.2),mb=mat('mb',(.22,.03,.012),(.3,.05,.02),8,.3,.2,20,0,.3),mozza=mat('mozza',(.93,.89,.78),(.97,.94,.86),4,.28,.12,10,.3,.35),pepb=mat('pepb',(.2,.012,.006),(.34,.03,.012),9,.22,.25,26,.05,.6),pepc=mat('pepc',(.4,.028,.012),(.66,.2,.09),26,.14,.45,34,.1,.9,seuils=(.5,.74)),poivre=mat('poivre',(.02,.014,.01),(.07,.045,.03),20,.6),creme=mat('cr',(.94,.9,.82),rough=.25,sss=.3,coat=.3))
K={}
def anneau(R,r,h,mext,mint,ondes=0,nom='an',seg=72,b=.35):
    g=vide(nom);a=np.linspace(0,TAU,seg,endpoint=False);f=1+ondes*np.abs(np.cos(a*1.5))**.7-ondes*.6;q=np.linspace(0,TAU,17)[:-1]
    c=np.sign(np.cos(q))*np.abs(np.cos(q))**b;s=np.sign(np.sin(q))*np.abs(np.sin(q))**b;ep=(R-r)/2;m=(R+r)/2
    V=np.stack([(m+ep*c)[:,None]*f*np.cos(a),(m+ep*c)[:,None]*f*np.sin(a),np.repeat((h/2+h/2*s)[:,None],seg,1)],-1);V=np.concatenate([V,V[:1]]);o=obj(nom,V,faces(17,seg,True),mext,parent=g)
    o.data.materials.append(mint);idx=np.array([0 if c[(i//seg)%16]>.75 else 1 for i in range(16*seg)]);o.data.polygons.foreach_set('material_index',idx);return g
def basilic(seed=0,L=.36):
    g=vide('basilic');b=Bruit(seed+70,9);u=np.linspace(0,1,34);v=np.linspace(-1,1,21);U,W=np.meshgrid(u,v,indexing='ij');l=.62*np.sin(pi*U**.8)**.8*(1-.18*U);x=(U-.5);y=W*l*.52
    z=.10*np.abs(W)**1.4*l*1.2+.10*np.sin(pi*U)-.11*U**2+.018*np.cos(U*34-np.abs(W)*9)*(1-np.abs(W))*np.abs(W)*3+.012*b(x*2,y*2)
    o=obj('feuille',np.stack([x*L,y*L,z*L],-1),faces(34,21),K['basilic'],parent=g);o.modifiers.new('s','SOLIDIFY').thickness=.006
    V,F=tube(np.stack([(u-.5)*L,0*u,(.10*np.sin(pi*u)-.11*u**2)*L+.003],-1),.006*(1-.8*u),None,seg=8);obj('n',V,F,K['nerv'],parent=g);return g
def tomate(seed=0,R=.17):
    g=vide('tomate');b=Bruit(seed+80,6);f=lambda V:V*(1+.02*b(V[...,0],V[...,1])[...,None]*[1,1,0])
    revolution(arrondi(R,.045,.02),K['tomp'],'p',72,g,f);revolution([(0,.048),(R*.9,.048),(R*.93,.042)],K['tomc'],'c',72,g,f)
    for i in range(6):
        a=i*TAU/6+seed;k=np.linspace(0,TAU,26,endpoint=False);rr=np.linspace(0,1,7);RR,A=np.meshgrid(rr,k,indexing='ij');x=R*.56+RR*np.cos(A)*R*.25;y=RR*np.sin(A)*R*.2*(1+.35*np.cos(A));z=.049+.012*np.sqrt(np.clip(1-RR**2,0,1))
        obj('g',np.stack([x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),z],-1),faces(7,26,True)[:,::-1],K['tomg'],parent=g)
        for j in range(4):
            u=rng.uniform(-.13,.13);w=rng.uniform(-.1,.1);xx=R*(.56+u);yy=R*w;p=revolution([(0,-.005),(.008,0),(0,.005)],K['pep'],'pp',10,g);p.location=(xx*math.cos(a)-yy*math.sin(a),xx*math.sin(a)+yy*math.cos(a),.06);p.scale=(1.3,.9,1)
    return g
def olive(seed=0): return anneau(.062,.03,.05,K['olive'],K['oliveint'],nom='olive',b=.8)
def poivron(seed=0): 
    g=vide('poivron');b=Bruit(seed+60,2.2);n=72;t=np.linspace(0,1,n);a=lerp(-.1,pi*(.86+.1*(seed%3)),t);R=.2+.02*(seed%2)+.02*np.cos(a*2+seed)+.008*b(np.cos(a)*2,np.sin(a)*2)
    q=np.linspace(0,TAU,21)[:-1];c=np.sign(np.cos(q))*np.abs(np.cos(q))**.4;s=np.sign(np.sin(q))*np.abs(np.sin(q))**.4;e=np.clip(np.minimum(t,1-t)*26,0,1)**.4*(.78+.22*np.sin(pi*t))
    r=R[None]+(.021*c[:,None]-.012*s[:,None])*e[None];z=.03+(.034*s[:,None])*e[None]+.012*b(np.cos(a),np.sin(a))[None]
    V=np.stack([r*np.cos(a)*1.05,r*np.sin(a)*.9-.1,z],-1);V=np.concatenate([V,V[:1]]);o=obj('p',V,faces(21,n)[:,::-1],K['rougep' if seed%2 else 'poivron'],parent=g)
    o.data.materials.append(K['poivint' if seed%2==0 else 'rougeint']);o.data.polygons.foreach_set('material_index',[1 if c[i//(n-1)]<-.6 else 0 for i in range(20*(n-1))]);return g
def oignon(seed=0):
    g=vide('oignon')
    for R in(.15,.11): 
        a=anneau(R,R-.018,.035,K['oignon'],K['oignonb'],.03,'o',b=.6);a.parent=g;a.rotation_euler=(.05*seed%3*.1,.04,0);a.location.z=.01*(R<.12)
    return g
def champignon(seed=0,e=.19):
    g=vide('champ');k=np.array([(-.055,-.5),(.055,-.5),(.075,-.42),(.06,-.1),(.1,-.02),(.42,-.06),(.5,.03),(.46,.2),(.3,.37),(.1,.44),(-.1,.44),(-.3,.37),(-.46,.2),(-.5,.03),(-.42,-.06),(-.1,-.02),(-.06,-.1),(-.075,-.42)])
    n=len(k);d=np.linspace(0,n,150,endpoint=False);i=d.astype(int);t=(d-i)[:,None];P=[k[(i+j)%n] for j in(-1,0,1,2)];C=.5*((2*P[1])+(-P[0]+P[2])*t+(2*P[0]-5*P[1]+4*P[2]-P[3])*t*t+(-P[0]+3*P[1]-3*P[2]+P[3])*t**3)*e
    m=len(C);z=np.array([0,.006,.03,.036]);s=np.array([.97,1,1,.97]);V=[np.column_stack([C*q,np.full(m,w)+.012*np.sin(C[:,0]*14)]) for w,q in zip(z,s)];F=list(faces(4,m,True))+[list(range(m))[::-1],list(range(3*m,4*m))]
    obj('t',np.concatenate(V),F,K['champ'],parent=g);c=C[(C[:,1]>-.005)&(np.hypot(C[:,0],C[:,1])>.3*e)]
    V,F=tube(np.column_stack([c*1.0,np.full(len(c),.018)+.012*np.sin(c[:,0]*14)]),.0185,None,seg=8);obj('b',V,F,K['champb'],parent=g)
    for s in(-1,1): V,F=tube(np.array([(s*x*e,(.0+.06*math.sin((x-.09)*8))*e,.036+.012*math.sin(s*x*e*14)) for x in np.linspace(.1,.38,14)]),.007,None,seg=6);obj('l',V,F,K['lam'],parent=g)
    return g
def mais(seed=0):
    g=vide('mais')
    for i in range(5):
        a=rng.uniform(0,TAU);r=rng.uniform(.0,.1);b=revolution([(0,0),(.02,.004),(.033,.02),(.03,.04),(.015,.05),(0,.05)],K['mais'],'k',20,g);b.location=(r*math.cos(a),r*math.sin(a),.0);b.scale=(1.05,.8,1);b.rotation_euler=(rng.uniform(-.5,.5),rng.uniform(-.5,.5),a)
    return g
def pepite(m,taille,seed,al=1.5,h=.6,nom='pep'):
    b=Bruit(seed+200,3.4);q=np.linspace(0,pi,18);return revolution([(math.sin(t),-math.cos(t)) for t in q],K[m],nom,30,None,lambda V:V*(1+.19*b(V[...,0],V[...,1],V[...,2]))[...,None]*[taille*al,taille,taille*h])
def paquet(m,n,t,seed,ray,al=1.5,h=.6,nom=None):
    g=vide(nom or m)
    for i in range(n):
        o=pepite(m,t*rng.uniform(.7,1.25),seed*17+i,al,h);o.parent=g;a=rng.uniform(0,TAU);r=ray*math.sqrt(rng.random());o.location=(r*math.cos(a),r*math.sin(a),t*h*.7);o.rotation_euler=(rng.uniform(-.3,.3),rng.uniform(-.3,.3),rng.uniform(0,TAU))
    return g
def poulet(s=0): return paquet('poulet',3,.062,s,.11,1.6,.6)
def viande(s=0): return paquet('viande',9,.027,s,.14,1.25,.8)
def thon(s=0): return paquet('thon',7,.036,s,.12,1.8,.5)
def creme(s=0): return paquet('creme',3,.06,s,.09,1.2,.35)
def ruban(m,seed,L=.3,l=.13,amp=.035,nom='ruban',nu=40,nv=12):
    g=vide(nom);b=Bruit(seed+300,5);u=np.linspace(0,1,nu);v=np.linspace(-.5,.5,nv);U,W=np.meshgrid(u,v,indexing='ij');z=amp*(1+np.sin(U*13+seed+W*2))+.008*b(U*2,W*2);x=(U-.5)*L;y=W*l*(1+.12*b(U*1.5,W*0+3))
    o=obj('r',np.stack([x,y,z],-1),faces(nu,nv),K[m],parent=g)
    o.modifiers.new('s','SOLIDIFY').thickness=.014;return g
def jambon(s=0): return ruban('jambon',s,.3,.15,.03,nom='jambon')
def saumon(s=0): 
    "tranche de saumon : fines veines claires en chevrons, bords fondus"
    g=ruban('saumon',s,.32,.15,.028,'saumon',150,60);b=Bruit(s+70,3);U,W=np.meshgrid(np.linspace(0,1,150),np.linspace(-.5,.5,60),indexing='ij')
    f=np.abs((U*6.5+np.abs(W)*2.4+.22*b(U*3,W*2))%1-.5);k=(np.exp(-(f/.075)**2)*(.6+.3*b(U*4,W*3)))[...,None];couleur(g.children[0],np.array([.84,.2,.06])*(1-k)+np.array([.95,.66,.46])*k);return g
def crevette(s=0):
    g=vide('crevette');t=np.linspace(0,1,60);a=t*4.3;R=.085*(1-.25*t);r=.044*(1-t**2*.72)*(1+.07*np.abs(np.sin(t*pi*6)))*np.minimum(1,(t+.02)*9)**.5;V,F=tube(np.stack([R*np.cos(a),R*np.sin(a),.04+0*t],-1),r,None,seg=20);obj('c',V,F,K['crev'],parent=g)
    for s in(-.3,.3): q=pepite('crev',.03,3,1.7,.35);q.parent=g;q.location=(R[-1]*math.cos(4.5+s*.6)*1.1,R[-1]*math.sin(4.5+s*.6)*1.2,.03);q.rotation_euler.z=4.3+pi/2+s
    return g
def merguez(s=0):
    g=vide('merguez');b=Bruit(s+90,12);revolution(arrondi(.085,.05,.018),K['mb'],'m',48,g,lambda V:V*(1+.02*b(V[...,0],V[...,1])[...,None]));revolution([(0,.053),(.074,.053),(.08,.046)],K['merguez'],'f',48,g)
    for i in range(12): o=pepite('gras',.008,i,1.4,.4);o.parent=g;r=.068*math.sqrt(rng.random());a=rng.uniform(0,TAU);o.location=(r*math.cos(a),r*math.sin(a),.054)
    return g
def pepperoni(s=0,R=.165):
    g=vide('pepperoni');b=Bruit(s+400,7);f=lambda V:np.concatenate([V[...,:2]*(1+.03*b(V[...,0],V[...,1]))[...,None],(V[...,2]+.09*np.hypot(V[...,0],V[...,1])*b(V[...,0]*.6+3,V[...,1]*.6)*.6)[...,None]],-1)
    u=np.linspace(0,1,22);cup=.06*u**3.2;revolution([(R*x,z+.014) for x,z in zip(u,cup)],K['pepc'],'c',80,g,f)
    revolution([(0,0)]+[(R*x,z) for x,z in zip(u[1:],cup[1:])]+[(R*1.035,.066),(R*1.03,.08),(R*.99,.082),(R*.955,.068)],K['pepb'],'b',80,g,f);return g
def herbes(s=0): return paquet('basilic',7,.013,s,.13,1.9,.3,'herbes')
def poivre(s=0): return paquet('poivre',26,.0075,s,.2,1.1,.8)
TOUT=dict(herbes=herbes,poivre=poivre,pepperoni=pepperoni,basilic=basilic,tomate=tomate,olive=olive,poivron=poivron,oignon=oignon,champignon=champignon,mais=mais,poulet=poulet,viande=viande,thon=thon,jambon=jambon,saumon=saumon,crevette=crevette,merguez=merguez,creme=creme)
def preparer(): K.update(mats())
