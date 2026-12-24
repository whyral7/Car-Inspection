# the car: sides, roof, glass and boot of the 2014 liftback (Y_), nose, rear bumper and lamps of the 2017 one (C_), cabin of the first model
import bpy,sys,re,math,os,numpy as np;D0=os.getcwd()+'/';sys.path.insert(0,'mk3')
from cam import *;import front_pts as fp,ffit,rfit
from mathutils import Vector,Matrix;from mathutils.bvhtree import BVHTree;from scipy.interpolate import RBFInterpolator
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
bpy.ops.wm.open_mainfile(filepath='mk3/w.blend');bpy.context.view_layer.update()
get=lambda n:bpy.data.objects.get(n);M_=bpy.data.materials
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
def label(o):
    c=co(o);_,inv=np.unique((c*2e4).round(),axis=0,return_inverse=True);inv=inv.ravel();e=np.empty(len(o.data.edges)*2,int);o.data.edges.foreach_get('vertices',e);e=inv[e.reshape(-1,2)];k=inv.max()+1
    return cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(k,k)))[1][inv],c
import bmesh
def keep(o,test):
    "drop the loose pieces that fail test(low corner, high corner)"
    l,c=label(o);bad=np.zeros(len(c),bool)
    for i in range(l.max()+1):
        m=l==i
        if not test(c[m].min(0),c[m].max(0)):bad|=m
    if bad.all():bpy.data.objects.remove(o);return None
    if bad.any():
        bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.where(bad)[0]],context='VERTS');bm.to_mesh(o.data);bm.free()
    return o
# ---- first model: outer skin off
OFF='''Bonnet Object_14 Object_88 Object_181 Object_230 Object_269 Object_90 Object_179 Object_222 Object_271 Object_347 Object_100 Object_177 Object_228 Object_277 Object_19 Object_10 Object_12 Object_30 Object_32 Object_6 Object_8 Object_26 Object_94 Object_96 Object_106 Object_171 Object_173 Object_185 Object_98 Object_175 Object_220 Object_267 Object_102 Object_167 Object_104 Object_183 Object_218 Object_232 Object_265 Object_279 Object_309 Object_108 Object_187 Object_92 Object_169 Object_226 Object_275 Object_224 Object_273'''.split()
for n in OFF:
    if get(n):bpy.data.objects.remove(get(n))
for o in list(bpy.data.objects):
    if re.match('Hatch_|Plate',o.name):bpy.data.objects.remove(o)
for n in('Object_24','Object_21','Object_327','Object_16'):
    if get(n):keep(get(n),lambda a,b:a[0]>-1.35 and b[0]<1.9 and b[2]<1.44 and not(b[0]<-.9 and b[2]>.9))
base=set(bpy.data.objects)
# ---- bring the others in
def bring(f,tag):
    with bpy.data.libraries.load(f) as (s,d):d.objects=s.objects
    r=[]
    for o in d.objects:
        if o and o.type=='MESH':bpy.context.scene.collection.objects.link(o);o.name=tag+o.name;r.append(o)
    return r
C=bring('mk3/combi.blend','C_');Y=bring('mk3/y14.blend','Y_');bpy.context.view_layer.update()
def mt(n,col,ro,metal=0,coat=0,trans=0,em=0,ior=1.45):
    m=M_.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(*col,1);p['Roughness'].default_value=ro;p['Metallic'].default_value=metal;p['Coat Weight'].default_value=coat;p['Transmission Weight'].default_value=trans;p['IOR'].default_value=ior
    if em:p['Emission Color'].default_value=(*col,1);p['Emission Strength'].default_value=em
    return m
def clear(n,tint,f0=.04):
    m=M_.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();o=N.new('ShaderNodeOutputMaterial');x=N.new('ShaderNodeMixShader');t=N.new('ShaderNodeBsdfTransparent');g=N.new('ShaderNodeBsdfGlossy');fr=N.new('ShaderNodeFresnel');fr.inputs[0].default_value=1.5;t.inputs[0].default_value=(*tint,1);g.inputs['Roughness'].default_value=.02
    L.new(fr.outputs[0],x.inputs[0]);L.new(t.outputs[0],x.inputs[1]);L.new(g.outputs[0],x.inputs[2]);L.new(x.outputs[0],o.inputs[0]);return m
W=M_['Pearl ivory'];CH=mt('trim chrome',(.72,.72,.71),.12,1);DCH=mt('badge chrome',(.20,.205,.21),.2,1);SAT=mt('trim satin',(.55,.55,.55),.28,1);BLK=mt('trim black',(.013,.013,.014),.42);GLO=mt('trim gloss',(.008,.008,.009),.10,coat=.5);RIB=mt('grille rib',(.018,.018,.02),.24);RUB=mt('trim rubber',(.012,.012,.012),.7)
LENS=clear('lamp cover',(.96,.97,.98));REF=mt('lamp reflector',(.78,.79,.80),.10,1);DRL=mt('lamp drl',(.82,.84,.86),.25);HOU=mt('lamp housing',(.02,.021,.023),.22)
RCOV=clear('tail cover',(.72,.035,.03));RDK=mt('tail red',(.33,.006,.008),.18,coat=.6);RBR=mt('tail strip',(.85,.03,.02),.22,coat=.4,em=.06);RREF=mt('tail reflector',(.55,.03,.03),.18,.5);TW=mt('tail clear',(.72,.73,.74),.18,.7);REFL=mt('rear reflex',(.30,.008,.010),.16,coat=.7);INK=mt('badge dark',(.02,.022,.022),.25)
MIR=M_['e_mirror_reflection.008'];TINT=M_['Tint'];BLI=M_['e_glass_Blinker.004']
def setm(o,m):o.data.materials.clear();o.data.materials.append(m);[setattr(p,'material_index',0) for p in o.data.polygons]
# ---- 2017: nose and tail only
front=lambda a,b:b[0]<-1.0 and a[0]<-1.6
body=[]
for o in C:
    n=o.name[2:]
    if re.match('sub03_|chrome_09|chrome_10|gum_12|gum_13|sub01125|sub0113[046]|sub0212[6]|sub0213[157]|tire|rims|brakes|silver|interi|d_glass|gum_0[1-9]|gum_10|gum_2[34567]|chrome_0[2-8]|chrome_19|chrome_2[456]|body|black_0[1236]_|black_01_|black_03_|black_m78|r_glass_0|red_01|red_02|glass_05|plate|chrome_14',n):bpy.data.objects.remove(o);continue
    if n.startswith('sub') and 'Carr' in n:
        back=(1.4 if n.startswith('sub02128') else 9);o=keep(o,lambda a,b:(b[0]<-.85) or a[0]>back)
        if o:body.append(o);setm(o,W)
        continue
    k=[('glass_0|lights',LENS),('chrome_01|glass_01',TW),('chrome_1[12]|r_lights',TW),('chrome_1[5678]',CH),('chrome_10',CH),('chrome_09',DCH),('chrome_13|chrome_2[0123]',REF),('sub01132|sub02133',RIB),('gum_1[27]',INK),('gum_15|gum_22|gum_28',HOU),('gum|black_106|black_0',BLK),('black_m98',RDK),('black_m35',DRL),('r_glas107',RCOV),('r_glass99',RCOV),('red_03',REFL),('red_04',RBR),('red_05',RDK)]
    for p,m in k:
        if re.match(p,n):setm(o,m);break
    else:print('no material',n)
def clip(o,fn):
    me=o.data;me.calc_loop_triangles();c=co(o);v=fn(c);V=[tuple(p) for p in c];cache={};F=[];M=[]
    def x(i,j):
        k=(min(i,j),max(i,j))
        if k not in cache:t=v[i]/(v[i]-v[j]);cache[k]=len(V);V.append(tuple(c[i]+(c[j]-c[i])*t))
        return cache[k]
    for t in me.loop_triangles:
        q=list(t.vertices);out=[]
        for a_,b_ in zip(q,q[1:]+q[:1]):
            if v[a_]>0:out.append(a_)
            if (v[a_]>0)!=(v[b_]>0):out.append(x(a_,b_))
        if len(out)>2:F.append(out)
    n=bpy.data.meshes.new(me.name);n.from_pydata(V,[],F);bm=bmesh.new();bm.from_mesh(n);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5);bmesh.ops.delete(bm,geom=[q for q in bm.verts if not q.link_faces],context='VERTS');bm.to_mesh(n);bm.free();[n.materials.append(m_) for m_ in (me.materials or [W])];o.data=n;o.matrix_world=Matrix.Identity(4)
    for p in n.polygons:p.use_smooth=True
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o],selected_editable_objects=[o]):bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32))
def obj(n,v,f,m,ang=35,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(map(float,p)) for p in v],[],f);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.materials.append(m);x=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(x)
    for p in me.polygons:p.use_smooth=smooth
    if smooth:
        with bpy.context.temp_override(object=x,active_object=x,selected_objects=[x],selected_editable_objects=[x]):bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
    return x
def loft(n,secs,m,**k):
    r=len(secs[0]);v=[p for s_ in secs for p in s_];f=[(i*r+j,i*r+j+1,(i+1)*r+j+1,(i+1)*r+j) for i in range(len(secs)-1) for j in range(r-1)];return obj(n,v,f,m,**k)

exec(open('mk3/y14_use.py').read())
# dark backing behind the grilles
for n,x,z,hw,hh in(('Grille_back',-2.10,.66,.47,.115),('Grille_low',-2.06,.36,.56,.10)):obj(n,[(x,-hw,z-hh),(x,hw,z-hh),(x+.03,hw,z+hh),(x+.03,-hw,z+hh)],[(0,1,2,3)],BLK,smooth=False)
bn=[o for o in bpy.data.objects if o.name.startswith('C_sub01_')]
# the bonnet on its own, so it can open
b=bn[0];bon=b.copy();bon.data=b.data.copy();bpy.context.scene.collection.objects.link(bon);keep(bon,lambda a,b:a[1]<-.5 and b[1]>.5);bon.name='Bonnet';keep(b,lambda a,b:not(a[1]<-.5 and b[1]>.5));print('bonnet',co(bon).min(0),co(bon).max(0))
# ---- 16 inch rims: smaller rim, deeper tyre wall
for o in bpy.data.objects:
    if o.type=='MESH' and re.match('Wheel_|Object_36$|Object_38$|Object_352$',o.name):
        o.data=o.data.copy() if o.data.users>1 else o.data;c=co(o)
        for hx in(-1.436,1.252):
            m=abs(c[:,0]-hx)<.6;dx=c[m,0]-hx;dz=c[m,2]-.33;r=np.hypot(dx,dz)+1e-9
            k=(.334-(.334-r)*(.334-.211)/(.334-.241))/r if o.name=='Object_352' else .878
            c[m,0]=hx+dx*k;c[m,2]=.33+dz*k
        W_=np.array(o.matrix_world);o.data.vertices.foreach_set('co',((c-W_[:3,3])@np.linalg.inv(W_[:3,:3]).T).ravel());o.data.update()
# ---- number plates, invented number
PW=mt('plate face',(.80,.80,.78),.35);PK=mt('plate ink',(.01,.01,.01),.45);FT=bpy.data.fonts.load(bpy.path.abspath('//')+'../cars/plate.ttf') if 0 else bpy.data.fonts.load(D0+'cars/plate.ttf')
def plate(tag,ct,nr,sgn,sz):
    n=Vector(nr).normalized();rt=Vector((0,sgn,0));u_=n.cross(rt);B=Matrix.Translation(Vector(ct))@Matrix((rt,u_,n)).transposed().to_4x4()
    def box_(nm,a,b,t,z,m):
        x=obj(nm,[(sx*a/2,sy*b/2,z+sz_*t/2) for sx in(-1,1) for sy in(-1,1) for sz_ in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,smooth=False);x.matrix_world=B;return x
    box_(f'Plate_{tag}_frame',sz[0]+.012,sz[1]+.012,.006,-.001,BLK);box_(f'Plate_{tag}',sz[0],sz[1],.004,.003,PW)
    cu=bpy.data.curves.new('p','FONT');cu.body='MH 12 AB 1234';cu.size=.092;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0005;cu.font=FT;cu.materials.append(PK);x=bpy.data.objects.new(f'Plate_text_{tag}',cu);bpy.context.scene.collection.objects.link(x);bpy.context.view_layer.update();s_=.44/x.dimensions.x;x.matrix_world=B@Matrix.Translation((0,0,.0053))@Matrix.Diagonal((s_,s_,1,1))
def surf(names,side,z):
    c=np.concatenate([co(o) for o in bpy.data.objects if re.match(names,o.name)]);k=c[(abs(c[:,2]-z)<.02)&(abs(c[:,1])<.27)];return k[:,0].min() if side<0 else k[:,0].max()
xa,xb=surf('C_gum_18|C_sub0',-1,.53),surf('C_gum_18|C_sub0',-1,.43);print('front plate seat',xa,xb)
xf=min(xa,xb)-.006;plate('front',(xf,0,.478),(-1,0,.02),-1,(.50,.112))
ra,rb=surf('Hatch_Y_body13',1,.905),surf('Hatch_Y_body13',1,.81);print('rear plate seat',ra,rb)
t_=(rb-ra)/.095;plate('rear',((ra+rb)/2+.005,0,.8575),(1,0,t_),1,(.50,.112))
for o in list(bpy.data.objects):
    if o.name.startswith('Plate_') and 'rear' in o.name:o.name='Hatch_'+o.name
# thin cover: clear plastic that only adds a reflection
nt=LENS.node_tree;nt.nodes.clear();o_=nt.nodes.new('ShaderNodeOutputMaterial');mx=nt.nodes.new('ShaderNodeMixShader');fr=nt.nodes.new('ShaderNodeFresnel');fr.inputs[0].default_value=1.45;tb=nt.nodes.new('ShaderNodeBsdfTransparent');tb.inputs[0].default_value=(.97,.975,.98,1);gb=nt.nodes.new('ShaderNodeBsdfGlossy');gb.inputs['Roughness'].default_value=.03;nt.links.new(fr.outputs[0],mx.inputs[0]);nt.links.new(tb.outputs[0],mx.inputs[1]);nt.links.new(gb.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],o_.inputs[0])
def smooth(v,k=5):
    v=np.asarray(v,float)
    if len(v)<k:return v
    p=np.pad(v,k//2,mode='edge');return np.convolve(p,np.ones(k)/k,'valid')
exec(open('mk3/closeup.py').read())
exec(open('mk3/wheel.py').read())
bpy.ops.wm.save_as_mainfile(filepath='mk3/j3.blend');bpy.ops.wm.save_as_mainfile(filepath='oct/car3.blend')
