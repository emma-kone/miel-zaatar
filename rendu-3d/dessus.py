import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1]);import pizza as Z;from pizza import *
ar=sys.argv[sys.argv.index('--')+3:];out,quoi=ar[0],ar[1]
s=scene(16,14,False);sc=catcher(0);M=Z.M;LUM=[o for o in bpy.context.scene.objects if o.type=='LIGHT']
def vue(res,ech): s.render.resolution_x=s.render.resolution_y=res;c=camera((0,0,9),(0,0,0),50,ech);c.rotation_euler=(0,0,0);return c
if quoi=='bases':
    vue(900,2.95);R,A=grille(0,TAU,1,150,190);V,c,k_=v_pate(R,A,1);p=obj('p',V,faces(*R.shape),M['pate'],uv_bord(V,A));couleur(p,c);attr(p,'masque',k_)
    mats_={'tomate':M['sauce'],'bolognaise':mat('bolo',(.17,.035,.012),(.42,.09,.025),14,.35,1,26,.05,.25),'creme':mat('crs',(.93,.88,.78),(.96,.92,.84),6,.35,.4,12,.3,.2)}
    R,A=grille(0,TAU,.88);sa=obj('s',v_sauce(R,A,1),faces(*R.shape),M['sauce']);couleur(sa,teinte(R,A));R,A=grille(0,TAU,.9);V,c,k_=v_from(R,A,1);f=obj('f',V,faces(*R.shape),M['fromage'],uv_plan(V));couleur(f,c);attr(f,'masque',k_)
    for n in(ar[2].split(',') if len(ar)>2 else [None,*mats_]):
        for k in(0,1):
            if n is None and k: continue
            sa.hide_render=n is None;f.hide_render=not k
            if n: sa.data.materials[0]=mats_[n]
            if n=='creme' and k:
                c2=c.copy();couleur(f,.6+.4*c2)
            elif k: couleur(f,c)
            os.path.exists(f'{out}base-{n or "nue"}{"-fromage" if k else ""}.png') or rendre(f'{out}base-{n or "nue"}{"-fromage" if k else ""}.png');print('IMG',n,k,flush=True)
else:
    for nom in ar[1].split(','):
        c=vue(256,.52)
        for v in range(3):
            o=g.TOUT[nom](v+1);rendre(f'{out}{nom}-{v}.png');[bpy.data.objects.remove(x) for x in [*o.children_recursive,o]]
        q=np.random.default_rng(3);c=camera((0,-3,3.1),(0,0,.07),92);s.render.resolution_x=s.render.resolution_y=300;L=[]
        n=dict(olive=16,basilic=5,tomate=6,poivron=6,oignon=6,mais=16).get(nom,7);e=dict(olive=.24,mais=.24).get(nom,.27)
        for i in range(n): o=g.TOUT[nom](i);rr=e*math.sqrt((i+.5)/n);a=i*2.4;o.location=(rr*math.cos(a),rr*math.sin(a),.16*(1-rr/e)+.012*(i%3));o.rotation_euler=(q.uniform(-.35,.35),q.uniform(-.35,.35),q.uniform(0,TAU));L.append(o)
        rendre(f'{out}{nom}-tas.png');[bpy.data.objects.remove(x) for o in L for x in [*o.children_recursive,o]];print('IMG',nom,flush=True)
