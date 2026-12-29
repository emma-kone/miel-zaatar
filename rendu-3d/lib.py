import bpy,math,numpy as np,sys,os
from mathutils import Matrix,Vector,Euler
pi=math.pi;TAU=2*pi;rad=math.radians
rng=np.random.default_rng(4)
def clamp(x,a=0,b=1): return max(a,min(b,x))
def ss(a,b,x): t=clamp((x-a)/(b-a));return t*t*(3-2*t)
def nss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
class Bruit:
    "bruit lisse 3D = somme d'ondes"
    def __init__(s,seed,f=1,n=28):
        r=np.random.default_rng(seed);d=r.normal(size=(n,3));d/=np.linalg.norm(d,axis=1)[:,None]
        s.k=d*(f*r.uniform(.6,1.7,n))[:,None];s.p=r.uniform(0,TAU,n);s.n=n
    def __call__(s,x,y,z=0): 
        x,y,z=np.broadcast_arrays(x,y,z);return np.sin(x[...,None]*s.k[:,0]+y[...,None]*s.k[:,1]+z[...,None]*s.k[:,2]+s.p).sum(-1)/math.sqrt(s.n/2)
def reset(res=720,spp=20):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.04
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=2;c.transmission_bounces=2;c.transparent_max_bounces=6;c.caustics_reflective=c.caustics_refractive=False
    s.render.use_persistent_data=True;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=res
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    vt=[e.identifier for e in type(s.view_settings).bl_rna.properties['view_transform'].enum_items]
    for v in('Khronos PBR Neutral','Standard'):
        try: s.view_settings.view_transform=v;break
        except Exception: pass
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,.95,.9,1);w.node_tree.nodes['Background'].inputs[1].default_value=.42
    return s
def lampe(loc,size,power,col=(1,1,1),cible=(0,0,.5)):
    l=bpy.data.lights.new('l','AREA');l.size=size;l.energy=power;l.color=col;o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def studio(k=1):
    lampe((-4,-2.2,5),2.6,430*k,(1,.93,.84));lampe((4.5,2.5,3.2),2.2,240*k,(1,.97,.95));lampe((1,-6,2.5),4,70*k)
def camera(loc,cible,lens=60,ortho=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc;c.lens=lens
    if ortho: c.type='ORTHO';c.ortho_scale=ortho
    o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def catcher(z=0):
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,z));o=bpy.context.object;o.is_shadow_catcher=True;return o
# ---------- matières
def mat(nom,c1,c2=None,echelle=6,rough=.5,bump=0,bech=30,sss=0,coat=0,metal=0,seuils=(.35,.65),detail=6,trans=0,sheen=0):
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=(*c1,1);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal;I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.12
    I['Transmission Weight'].default_value=trans
    if sss: I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(1,.5,.3);I['Subsurface Scale'].default_value=.06
    tc=t.nodes.new('ShaderNodeTexCoord')
    if c2:
        n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=echelle;n.inputs['Detail'].default_value=detail;r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements
        e[0].position,e[1].position=seuils;e[0].color=(*c1,1);e[1].color=(*c2,1);t.links.new(tc.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],I['Base Color']);m['ramp']=r.name
    if bump:
        n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=bech;n.inputs['Detail'].default_value=5;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02
        t.links.new(tc.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],I['Normal'])
    return m
def mat_image(nom,fichier,rough=.9,bump=.5):
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(fichier);t.links.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough
    bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02;t.links.new(i.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal']);return m
def mat_attr(nom,rough=.5,bump=.3,bech=40,sss=.1,coat=0):
    "couleur lue dans l'attribut 'col' du maillage"
    m=mat(nom,(1,1,1),rough=rough,bump=bump,bech=bech,sss=sss,coat=coat);t=m.node_tree;a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='col';t.links.new(a.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);return m
# ---------- géométrie
def obj(nom,V,F,m,uv=None,lisse=True,parent=None):
    me=bpy.data.meshes.new(nom);me.from_pydata([],[],[]) if 0 else None
    me.from_pydata(np.asarray(V).reshape(-1,3).tolist(),[],[list(map(int,f)) for f in F])
    if uv is not None:
        l=me.uv_layers.new();idx=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',idx);l.data.foreach_set('uv',np.asarray(uv).reshape(-1,2)[idx].ravel().astype(np.float32))
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if m: me.materials.append(m)
    me.update();o=bpy.data.objects.new(nom,me);bpy.context.collection.objects.link(o);o.parent=parent;return o
def faces(n,m,boucle=False):
    "grille n x m ; boucle = referme la 2e direction"
    j=np.arange(m if boucle else m-1);i=np.arange(n-1);I,J=np.meshgrid(i,j,indexing='ij');K=(J+1)%m
    return np.stack([I*m+J,I*m+K,(I+1)*m+K,(I+1)*m+J],-1).reshape(-1,4)
def maj(o,V,col=None):
    o.data.vertices.foreach_set('co',np.asarray(V,np.float32).ravel())
    if col is not None: couleur(o,col)
    o.data.update()
def couleur(o,col):
    a=o.data.color_attributes.get('col') or o.data.color_attributes.new('col','FLOAT_COLOR','POINT')
    c=np.ones((len(o.data.vertices),4),np.float32);c[:,:3]=np.asarray(col).reshape(-1,3);a.data.foreach_set('color',c.ravel())
def revolution(profil,m,nom='rev',seg=96,parent=None,deform=None):
    p=np.asarray(profil,float);a=np.linspace(0,TAU,seg,endpoint=False);R=p[:,0][:,None];V=np.stack([R*np.cos(a),R*np.sin(a),np.repeat(p[:,1][:,None],seg,1)],-1)
    if deform: V=deform(V)
    return obj(nom,V,faces(len(p),seg,True)[:,::-1],m,parent=parent)
def arrondi(r,h,b,z=0,n=6):
    "profil fermé d'un disque aux bords arrondis"
    q=np.linspace(0,pi/2,n);return [(0,z)]+[(r-b+b*math.sin(t),z+b-b*math.cos(t)) for t in q]+[(r-b+b*math.cos(t),z+h-b+b*math.sin(t)) for t in q]+[(0,z+h)]
def tube(pts,ray,m,nom='tube',seg=10,parent=None):
    P=np.asarray(pts,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-9;u=np.array([.3,.9,.2]);A=np.cross(T,u);A/=np.linalg.norm(A,axis=1)[:,None]+1e-9;B=np.cross(T,A)
    a=np.linspace(0,TAU,seg,endpoint=False);r=np.broadcast_to(np.asarray(ray,float),(len(P),))[:,None,None]
    V=P[:,None]+r*(np.cos(a)[None,:,None]*A[:,None]+np.sin(a)[None,:,None]*B[:,None]);return V,faces(len(P),seg,True)
def vide(nom='g',parent=None):
    o=bpy.data.objects.new(nom,None);bpy.context.collection.objects.link(o);o.parent=parent;return o
def copie(o,parent=None):
    c=o.copy();bpy.context.collection.objects.link(c);c.parent=parent;return c
def boite(dx,dy,dz,m,b=.015,nom='boite',parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name=nom;o.scale=(dx,dy,dz);bpy.ops.object.transform_apply(scale=True);o.data.materials.append(m)
    md=o.modifiers.new('b','BEVEL');md.width=b;md.segments=3;o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));o.parent=parent;return o
def chute(t,t0,duree=.05,haut=3.2):
    "hauteur restante d'un objet qui tombe à t0 (petit rebond)"
    x=(t-t0)/duree
    if x<=0: return haut if x>-1 else None
    if x<1: return haut*(1-x*x)
    y=(x-1)/.7;return .06*math.sin(pi*clamp(y))*(1-clamp(y))
def tournoie(o,h,seed):
    "un objet tourne sur lui-même en tombant, puis se pose dans sa position finale"
    if 'r0' not in o: o['r0']=list(o.rotation_euler)
    k=min(1,h/1.2)*h if h>.07 else 0;r=o['r0'];o.rotation_euler=(r[0]+k*(.9+.5*math.sin(seed*1.7)),r[1]+k*.8*math.sin(seed*2.3),r[2]+k*1.1*math.cos(seed))
def strier(m,echelles,force,dist):
    "traces de spatule ou fibres : bruit étiré, ajouté au relief"
    t=m.node_tree;N=t.nodes.new;L=t.links.new;I=t.nodes['Principled BSDF'].inputs['Normal'];av=I.links[0].from_socket if I.links else None
    tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=echelles;n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1;n.inputs['Detail'].default_value=4;b=N('ShaderNodeBump');b.inputs['Strength'].default_value=force;b.inputs['Distance'].default_value=dist
    L(tc.outputs['Object'],mp.inputs[0]);L(mp.outputs[0],n.inputs['Vector']);L(n.outputs[0],b.inputs['Height']);av and L(av,b.inputs['Normal']);L(b.outputs[0],I);return m
def rendre(f):
    s=bpy.context.scene;s.render.filepath=f;bpy.ops.render.render(write_still=True)
