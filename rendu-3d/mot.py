# Le gâteau à personnaliser : celui de l'ouverture vu de plus haut, le devant du dessus laissé libre pour le message.
import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1]);from lib import *;import gateau as g
from bpy_extras.object_utils import world_to_camera_view as projeter
if __name__=='__main__':
    ar=sys.argv[sys.argv.index('--')+3:];sortie,res,spp=ar[0],int(ar[1]),int(ar[2]);G=g.scene(res,spp);g.etat(G,.84);H=g.H
    for k,(a,b) in {'cr':(g.A1,g.A0+TAU),'cp':(g.A0,g.A1)}.items(): maj(G[k],g.coulis_v(a,b,1)[0])
    for o in G['decor']:
        if 'flanc' not in o and o['z']>H: g.vis(o,False)
    T=H+.03;m=g.macaron;P=g.pose
    P(g.tablette(),-.22,.74,T+.34,-14,3,10,.95);P(g.tablette(),.3,.76,T+.3,-12,14,-12,.85);P(g.gaufrette(),-.5,.68,T-.04,-8,-16);P(g.gaufrette(),.56,.64,T-.04,-8,18)
    for c,r,x,y,z,rx,ry in(('caramel',.25,-.68,.42,.2,62,-24),('rose',.27,-.3,.52,.24,66,-8),('vanille',.26,.08,.5,.24,64,6),('cacao',.28,.44,.46,.24,64,16),('rose',.2,.76,.26,.17,58,34),('vanille',.17,-.84,.12,.09,10,-6)): P(m(c,r),x,y,T+z,rx,0,ry)
    q=np.random.default_rng(4)
    for r,c,x,y in((.075,'or_',-.14,.3),(.06,'choco',.24,.3),(.055,'rose',.02,.26),(.07,'or_',.6,.18),(.045,'vanille',-.52,.24),(.05,'choco',-.68,.0),(.045,'rose',.82,.02),(.035,'or_',.74,-.1)): P(g.bille(r,c),x,y,T+r*.95)
    for i in range(46):
        a=q.uniform(-2.9,-.24);rr=q.uniform(.86,.95);r=q.uniform(.011,.02);P(g.bille(r,['rose','vanille','or_'][q.integers(3)]),rr*math.cos(a),rr*math.sin(a),T+r)
    camera((0,-5.4,8.1),(0,-.02,.62),80);s=bpy.context.scene;bpy.context.view_layer.update()
    # repère du dessus, pour poser le message en perspective
    print('IMG REPERE',[[round(c,4) for c in(p.x,1-p.y)] for p in(projeter(s,s.camera,Vector(v)) for v in((0,-.3,T),(1,-.3,T),(-1,-.3,T),(0,.2,T),(0,-.8,T)))])
    rendre(sortie+'mot.png');print('IMG mot')
