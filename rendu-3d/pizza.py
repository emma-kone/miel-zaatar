import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1]);from lib import *;import garnitures as g
A0,A1=rad(14),rad(64);BIS=(A0+A1)/2;REP=os.path.dirname(os.path.abspath(__file__))
n1,n2,n3,n4,n5,n6,n7=Bruit(1,2.2),Bruit(2,7),Bruit(3,16),Bruit(5,5.5),Bruit(9,30),Bruit(12,21),Bruit(14,12);n8,n9=Bruit(15,42),Bruit(16,17)
def contour(a): x,y=np.cos(a),np.sin(a);return 1.32*(1+.006*n1(x,y)+.0035*n2(x,y)+.002*n3(x*.6,y*.6))
def attr(o,nom,v):
    a=o.data.attributes.get(nom) or o.data.attributes.new(nom,'FLOAT','POINT');a.data.foreach_set('value',np.asarray(v,np.float32).ravel())
_q=np.random.default_rng(77);CLOQ=[(_q.uniform(0,TAU),_q.uniform(.875,.992),_q.uniform(.03,.095),_q.uniform(.008,.03),_q.uniform(.45,1)) for _ in range(120)]
_c={}
def cloques(R,A):
    "relief et brunissement des bulles de la croûte"
    k=(R.shape,round(float(A.flat[0]),4),round(float(A.flat[-1]),4))
    if k not in _c:
        x,y=R*np.cos(A),R*np.sin(A);h=np.zeros_like(x);n=np.zeros_like(x);xx,yy=x+.012*n5(x,y),y+.012*n5(x+5,y)
        for a_,r_,e,hh,f_ in CLOQ:
            dx,dy=xx-r_*math.cos(a_),yy-r_*math.sin(a_);u=dx*math.cos(a_)+dy*math.sin(a_);w=-dx*math.sin(a_)+dy*math.cos(a_);g_=np.exp(-(u*u*1.7+w*w)/(e*.62)**2);h+=hh*g_;n=1-(1-n)*(1-f_*g_)
        _c[k]=(h,n)
    return _c[k]
def grille(a0,a1,rmax,nr=130,d=150): a=np.linspace(a0,a1,max(20,int((a1-a0)*d)));r=np.linspace(0,1,nr)**.85*rmax;return np.meshgrid(r,a,indexing='ij')
def pate_h(r,x,y,cuit): return .055+(.085+.06*cuit)*np.exp(-np.abs((r-.915)/(.075))**2.6)*(1+.12*n2(x,y)+.09*n1(x,y))+(.012*n7(x,y)+.007*n6(x,y)+.012*nss(1.2,2,n7(x+2,y))*cuit)*nss(.76,.86,r)
def sol(x,y): return .1
def scene(res,spp,cam=True):
    s=reset(res,spp);studio(1.3);s.world.node_tree.nodes['Background'].inputs[1].default_value=.3;g.preparer()
    if cam: catcher(-.07);camera((0,-8,6.0),(.08,0,.5),88)
    global M;M=dict(pate=croute(),sauce=sauce(),fromage=gratin(),
      rape=mat('rape',(.9,.72,.36),(.95,.82,.52),9,.42,.1,30,.3),bois=bois(),fil=mat('fil',(.93,.7,.34),(.96,.82,.52),4,.27,.12,14,.4,.4),mie=mat('mie',(.88,.7,.42),(.7,.45,.2),14,.9,.9,30,.1))
    return s
def noeuds(m):
    t=m.node_tree;return t,t.nodes.new,t.links.new,t.nodes['Principled BSDF'].inputs
def image(t,f,uv,brut=False):
    i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{REP}/{f}.png');i.extension='MIRROR';i.interpolation='Cubic'
    if brut: i.image.colorspace_settings.name='Non-Color'
    t.links.new(uv,i.inputs[0]);return i
def melange(t,mode,f,a,b):
    x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=mode;x.clamp_result=False
    for i,q in((0,f),(6,a),(7,b)):
        if hasattr(q,'links'): t.links.new(q,x.inputs[i])
        else: x.inputs[i].default_value=q
    return x.outputs[2]
def relief(t,h,force,dist,avant=None):
    b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=force;b.inputs['Distance'].default_value=dist;t.links.new(h,b.inputs['Height'])
    if avant: t.links.new(avant,b.inputs['Normal'])
    return b.outputs[0]
def lire(t,nom): a=t.nodes.new('ShaderNodeAttribute');a.attribute_name=nom;return a
def croute():
    "grain d'une vraie croûte (photo CC0) sur la couleur calculée"
    m=mat('pate',(1,1,1),rough=.62,sss=.12);t,N,L,I=noeuds(m);uv=N('ShaderNodeUVMap').outputs[0];i=image(t,'croute',uv,True);c=lire(t,'col').outputs['Color'];d=melange(t,'MULTIPLY',1,c,i.outputs[0]);d=melange(t,'ADD',1,d,d);k=lire(t,'masque').outputs['Fac']
    L(melange(t,'MIX',k,c,d),I['Base Color']);tc=N('ShaderNodeTexCoord');n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=16;n.inputs['Detail'].default_value=7;L(tc.outputs['Object'],n.inputs['Vector']);L(relief(t,i.outputs[0],.35,.012,relief(t,n.outputs[0],.32,.03)),I['Normal'])
    I['Coat Weight'].default_value=.1;I['Coat Roughness'].default_value=.4;return m
def sauce():
    "pulpe de tomate : grumeaux brillants"
    m=mat('sauce',(.4,.008,.003),(.6,.028,.007),9,.33,0,sss=.05,coat=.12,seuils=(.3,.7),detail=3);m.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value=.28;t,N,L,I=noeuds(m);tc=N('ShaderNodeTexCoord').outputs['Object'];b=None
    for e,f,d in((20,.5,.06),(44,.85,.035)):
        n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=e;n.inputs['Detail'].default_value=.6;L(tc,n.inputs['Vector']);b=relief(t,n.outputs[0],f,d,b)
    L(b,I['Normal']);src=I['Base Color'].links[0].from_socket;L(melange(t,'MULTIPLY',1,src,lire(t,'col').outputs['Color']),I['Base Color']);return m
def gratin():
    "fromage gratiné : photo CC0, pâle tant qu'il n'a pas fini de cuire"
    m=mat('fromage',(1,1,1),rough=.3,sss=.14,coat=.35);t,N,L,I=noeuds(m);uv=N('ShaderNodeUVMap').outputs[0];i=image(t,'fromage',uv);h=image(t,'fromage-relief',uv,True);k=lire(t,'masque').outputs['Fac'];c=melange(t,'MIX',k,(.93,.74,.4,1),i.outputs[0])
    L(melange(t,'MULTIPLY',1,c,lire(t,'col').outputs['Color']),I['Base Color']);L(relief(t,h.outputs[0],.75,.05),I['Normal']);return m
def bois():
    m=mat('bois',(.42,.2,.08),(.62,.35,.16),1,.45,.1,30,0,.12);t=m.node_tree;n=[x for x in t.nodes if x.type=='TEX_NOISE'][0];mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.9,12,3);tc=[x for x in t.nodes if x.type=='TEX_COORD'][0];t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],n.inputs['Vector']);return m
def v_pate(R,A,p):
    et=ss(.0,.13,p);cuit=ss(.5,.62,p);x,y=R*np.cos(A),R*np.sin(A);c=contour(A);h,noir=cloques(R,A);bord=nss(.74,.84,R)
    disc=(pate_h(R,x,y,cuit)+(h*(.2+.8*cuit)+.005*n9(x,y))*bord)*np.clip(1-(np.maximum(0,R-.85)/.15)**2,0,1)**.6;c=c*(1+.25*h*cuit*nss(.9,1,R))
    boule=.62*np.sqrt(np.clip(1-R**2.4,0,1))*(1+.02*n2(x,y));ec=lerp(.5,1,et);X=x*c*ec;Y=y*c*ec;Z=lerp(boule,disc,ss(.1,1,et))
    F=np.array([.86,.72,.5]);cr=np.array([.9,.51,.14]);D=np.array([.74,.25,.03]);Br=np.array([.3,.065,.009]);Nr=np.array([.09,.02,.006])
    haut=np.exp(-((R-.915)/.055)**2);do=np.clip(.14+.72*haut+.26*n4(x,y)+.2*n9(X,Y,Z),0,1);br=np.clip(noir*(1.05+.14*n5(X,Y,Z)),0,1);col=F
    for c_,k in((cr,1+0*R),(D,do),(Br,nss(.12,.85,br)*.9),(Nr,nss(.74,1.02,br)*.5)): k=(k*cuit*(bord if c_ is not cr else nss(.6,.8,R)))[...,None];col=col*(1-k)+c_*k
    return np.stack([X,Y,Z],-1),col,cuit*bord
def louche(R,A,p=1):
    x,y=R*np.cos(A),R*np.sin(A);w=R*(25+3*n1(x,y))+A+1.5*n1(x+2,y)-p*(60 if p<.28 else 0);return (1-np.abs(np.sin(w/2)))**2.2*np.clip(.6+.5*n4(x+3,y),0,1.2)
def teinte(R,A):
    x,y=R*np.cos(A),R*np.sin(A);return (.62+.62*louche(R,A)+.07*n9(x,y)+.05*n8(x,y)).clip(.45,1.35)[...,None]*np.ones(3)
def v_sauce(R,A,p):
    s=ss(.14,.27,p);x,y=R*np.cos(A),R*np.sin(A);lim=.83*s*(1+.022*n2(x*1.3,y*1.3)+.008*n3(x,y));c=contour(A);d=np.clip((lim-R)/.045,0,1)
    z=pate_h(R,x,y,ss(.5,.62,p))-.02+.02*nss(0,.25,d)+.014*nss(0,.3,d)*nss(.7,.8,R)+np.sqrt(d)*np.maximum(.016,.026+.004*n9(x,y)+.004*n8(x,y)+.026*louche(R,A,p))+.05*np.exp(-(R/.12)**2)*(1-ss(.2,.27,p));return np.stack([x*c,y*c,z],-1)
def v_from(R,A,p):
    m=ss(.5,.62,p);x,y=R*np.cos(A),R*np.sin(A);c=contour(A);bd=.775+.02*n2(x*1.2,y*1.2)+.017*n9(x,y)+.013*n8(x,y);d=np.clip((bd-R)/.05,0,1);tr=np.clip((n4(x*1.1+7,y*1.1)-2.3)/.4,0,1)*nss(.2,.4,R);d=d*(1-tr)
    z=pate_h(R,x,y,m)+.012+np.sqrt(d)*(.045+.03*m+.009*n4(x,y)+.005*n7(x,y))*m-.05*(1-m);z=np.where(d<=0,z-.05,z)
    e=(1-nss(.1,.9,d))[...,None];col=np.ones(R.shape+(3,))*(1-e)+np.array([1,.5,.2])*e;return np.stack([x*c,y*c,z],-1),col,0*R+ss(.54,.66,p)
def uv_plan(V): return V[...,:2]/2.64+.5
def uv_bord(V,A):
    l=np.concatenate([0*V[:1,:,0],np.linalg.norm(np.diff(V,axis=0),axis=-1).cumsum(0)]);return np.stack([A*1.32/1.5,l/.96],-1)
def construire():
    G=dict(reste=vide('reste'),part=vide('part'),P=[],garn=[])
    for k,(a,b) in {'reste':(A1,A0+TAU),'part':(A0,A1)}.items():
        for nom,f,rm,m in(('pate',v_pate,1,'pate'),('sauce',v_sauce,.88,'sauce'),('from',v_from,.9,'fromage')):
            R,A=grille(a,b,rm);v=f(R,A,1);v=v if isinstance(v,tuple) else (v,None,None);V,c,k_=v;o=obj(nom,V,faces(*R.shape),M[m],uv_bord(V,A) if nom=='pate' else uv_plan(V),parent=G[k]);G['P'].append((o,f,R,A,nom))
            if c is not None: couleur(o,c);attr(o,'masque',k_)
            if nom=='sauce': couleur(o,teinte(R,A))
        an=np.linspace(a,b,80);rr=np.linspace(0,.955,12)[:,None];c=contour(an);obj('mie',np.stack([rr*c*np.cos(an),rr*c*np.sin(an),0*rr*c+.004],-1),faces(12,80),M['mie'],parent=G[k])
        for an in(a,b):
            r=np.linspace(0,1,130)**.85;V,_,_=v_pate(r[:,None],np.full((130,1),an),1);V=V[:,0];bas=V.copy();bas[:,2]=0;V=V*[1,1,.97];obj('mie',np.stack([bas,V],0),faces(2,130),M['mie'],parent=G[k]);rf=np.linspace(0,1,130)**.85*.9;V,_,_=v_from(rf[:,None],np.full((130,1),an),1);V=V[:,0];S_=v_sauce(rf[:,None],np.full((130,1),an),1)[:,0];ok=np.maximum(V[:,2],S_[:,2])
            for hi,lo,mt in((V,S_,'fil'),(S_,S_-[0,0,.035],'sauce')): hi=hi.copy();hi[:,2]=np.maximum(hi[:,2],lo[:,2]);o_=obj('mie',np.stack([lo,hi],0),faces(2,130),M[mt],parent=G[k]);couleur(o_,np.ones((260,3))*.8)
    boite(0,0,0,M['bois']) if 0 else None
    pl=revolution(arrondi(1.62,.07,.025,-.07),M['bois'],'pelle',160);pl.scale=(1,1,1);mg=boite(1.5,.34,.066,M['bois'],.03);mg.location=(-2.15,.62,-.035);mg.rotation_euler.z=rad(-16)
    q=np.random.default_rng(5);G['moz']=[];mod=[]
    for i in range(5):
        t=np.linspace(0,1,12);l=q.uniform(.12,.24);V,F=tube(np.stack([(t-.5)*l,.02*np.sin(t*4+i),.02*np.sin(t*3+i*2)],-1),.0125*np.clip(np.minimum(t,1-t)*9+.35,0,1),None,seg=6);o=obj('rape',V,F,M['rape']);o.hide_render=True;mod.append(o)
    for i in range(620):
        o=copie(mod[i%5]);r_=.98*math.sqrt(q.random());a_=q.uniform(0,TAU);o['z']=.1+.05*q.random();o['t']=.275+.12*q.random();o.location=(r_*math.cos(a_),r_*math.sin(a_),o['z']);o.rotation_euler=(q.uniform(-.35,.35),q.uniform(-.35,.35),q.uniform(0,TAU));G['moz'].append(o)
    POI=[(.62,24),(.86,52),(.3,75),(.82,100),(.55,140),(.88,168),(.42,205),(.82,222),(.62,262),(.9,290),(.3,318),(.8,338)];OLI=[(.86,18),(.45,46),(.98,38),(.64,68),(.58,108),(.9,132),(.2,165),(.66,185),(.95,200),(.55,232),(.9,255),(.35,275),(.7,305),(.97,318),(.6,350)];HER=[(.5,30),(.8,40),(.6,120),(.3,240),(.75,280),(.7,355),(.7,205),(.1,0)]
    for nom,L_,t0,pas in(('poivron',POI,.405,.005),('olive',OLI,.44,.0035),('herbes',HER,.632,.0045)):
        for i,(r_,a_) in enumerate(L_):
            a_=rad(a_);x,y=r_*math.cos(a_),r_*math.sin(a_);o=g.TOUT[nom](i);o.parent=G['part' if A0<a_<A1 else 'reste'];o['z']={'poivron':.118,'olive':.125,'herbes':.15}[nom];o['t']=t0+pas*i;o.location=(x,y,o['z']);o.rotation_euler=(q.uniform(-.13,.13),q.uniform(-.13,.13),q.uniform(0,TAU));G['garn'].append(o)
    # fils de fromage
    G['fils']=[]
    for i in range(26):
        bord=A1 if i%2 else A0;s=1 if bord==A0 else -1;gros=i<16
        G['fils'].append(dict(r=(.1+.62*(i//2+.5)/8+q.uniform(-.02,.02)) if gros else q.uniform(.1,.72),a=bord,s=s,e=q.uniform(.055,.1) if gros else q.uniform(.006,.014),casse=9 if gros else q.uniform(1,2.2),fl=q.uniform(.03,.12),dr=q.uniform(-.06,.06),ph=q.uniform(0,6),o=obj('fil',*tube(np.stack([np.linspace(0,1,44)]*3,-1),.01,None,seg=14),M['fil'])))
    t=np.linspace(0,1,50);V,F=tube(np.stack([0*t,0*t,t],-1),.1,None,seg=24);G['jet']=obj('jet',V,F,M['sauce']);return G
def vis(o,v):
    for x in [o,*o.children_recursive]: x.hide_render=not v
def etat(G,p):
    for o,f,R,A,nom in G['P']:
        on=nom=='pate' or (nom=='sauce' and p>.145) or (nom=='from' and p>.51);o.hide_render=not on
        if on:
            # surface recalculée seulement quand elle change
            t_=(.3 if .13<p<.5 else min(p,.62)) if nom=='pate' else (min(p,.275) if p<.5 else min(p,.62)) if nom=='sauce' else min(p,.66)
            if o.get('t_')==t_: continue
            o['t_']=t_;v=f(R,A,t_);tup=isinstance(v,tuple);maj(o,*(v[:2] if tup else (v,)));tup and attr(o,'masque',v[2])
    for k in('reste','part'):
        for c in G[k].children:
            if c.name.startswith('mie'): c.hide_render=p<.66
    on=.13<p<.235;G['jet'].hide_render=not on
    if on:
        f=(p-.13)/.105;base=max(lerp(.1,6,ss(.8,1,f)),lerp(6,.1,ss(0,.12,f)));t=np.linspace(0,1,50);a=f*TAU*2.2;R=.62*ss(.1,.8,f);V,F=tube(np.stack([R*math.cos(a)*(1-t*.5)+.03*np.sin(t*6+p*80),R*math.sin(a)*(1-t*.5)+.02*np.sin(t*5),base+t*(6-base)],-1),.06*(1+.7*t)*(1+.6*np.exp(-t/.02)),None,seg=24);maj(G['jet'],V,np.ones((np.size(V)//3,3))*.85)
    m=ss(.5,.585,p)
    for o in G['moz']:
        h=chute(p,o['t'],.035,3.6);v=h is not None and m<.8;o.hide_render=not v
        if v: tournoie(o,h,o['t']*900);o.location.z=o['z']+.03*m+h;o.scale=(1+.3*m,1+1.4*m,1-.8*m)
    for o in G['garn']:
        h=chute(p,o['t'],.035,3.6);vis(o,h is not None)
        if h is not None: o.location.z=o['z']+.055*(1-m)*(o['t']<.55)+h;tournoie(o,h,o['t']*900)
    # la part se soulève
    w=ss(.72,1,p);P=G['part'];C=Vector((.92*math.cos(BIS),.92*math.sin(BIS),.05));ax=Vector((-math.sin(BIS),math.cos(BIS),0))
    rot=Matrix.Rotation(rad(-40)*ss(0,.7,w),4,ax)@Matrix.Rotation(rad(10)*w,4,'Z');dep=Vector((.34*w,-.1*w,1.3*w));Mx=Matrix.Translation(C+dep)@rot@Matrix.Translation(-C);P.matrix_world=Mx
    for q in G['fils']:
        o=q['o'];on=w>.015 and w*1.5<q['casse']+.35;o.hide_render=not on
        if not on: continue
        r=q['r'];c=1.32*r;A=Vector((c*math.cos(q['a']-q['s']*q['fl']),c*math.sin(q['a']-q['s']*q['fl']),.085));B0=Vector((c*math.cos(q['a']+q['s']*.035),c*math.sin(q['a']+q['s']*.035),.07));B=Mx@B0;A=A*(1-.12*w*r)
        t=np.linspace(0,1,44);d=(B-A).length;casse=clamp((w*1.5-q['casse'])/.35)
        B=B-(Mx.to_3x3()@Vector((0,0,1)))*.03;P_=np.array(A)[None]*(1-t)[:,None]+np.array(B)[None]*t[:,None];pend=(.10+.1*casse)*d*np.sin(pi*t);P_[:,2]-=pend*.55;P_[:,0]+=(.035*np.sin(t*5+q['ph'])+q['dr']*np.sin(pi*t)*.6)*min(1,d);P_[:,1]+=.03*np.sin(t*4+q['ph'])*min(1,d)
        mil=np.sin(pi*t)**.6;e=q['e'];ray=e*(1-.66*mil*min(1,d/.9))+.085*(e/.05)*np.exp(-t/.075)*min(1,d*2)+.02*(e/.05)*np.exp(-(1-t)/.1)*min(1,d*2)+.003*np.sin(t*11+q['ph'])*mil
        ray=ray*np.clip((1-t)/.05,0,1)**.5
        if casse>0: ray=ray*np.clip(np.abs(t-.45)/.45*1.6-casse*1.3+.15,0,1)
        V,_=tube(P_,np.maximum(ray,.0004),None,seg=14);maj(o,V)
if __name__=='__main__':
    ar=sys.argv[sys.argv.index('--')+3:];sortie,res,spp=ar[0],int(ar[1]),int(ar[2]);scene(res,spp);G=construire()
    import time
    for q in ar[3:]:
        t=time.time();f=f'{sortie}{q}.png'
        if os.path.exists(f) and 'force' not in sortie: continue
        etat(G,float(q));rendre(f);print('IMG',q,round(time.time()-t,1),flush=True)
