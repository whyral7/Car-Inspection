# Step 1: python3 build.py <folder with the unzipped glTF>. Writes octavia.blend.
# Octavia: doors shut, centred, right-hand drive, badges off, Indian plates, lamps off
import bpy,os,sys,re,math,bmesh,numpy as np
from mathutils import Vector,Matrix
D=os.path.dirname(os.path.abspath(__file__))+'/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(sys.argv[-1],'scene.gltf'),merge_vertices=False)
for a in list(bpy.data.actions):bpy.data.actions.remove(a)
for o in bpy.data.objects:o.animation_data_clear()
for o in bpy.data.objects:
    if re.match(r'OCT_Door_.*_Animation',o.name):
        o.rotation_mode='QUATERNION';o.rotation_quaternion=(1,0,0,0);print('DOOR',o.name)
bpy.context.view_layer.update()
ms=[o for o in bpy.data.objects if o.type=='MESH']
def V(o):
    a=np.empty(len(o.data.vertices)*3,'f');o.data.vertices.foreach_get('co',a);a=a.reshape(-1,3);M=np.array(o.matrix_world);return a@M[:3,:3].T+M[:3,3]
P=[V(o) for o in ms if o.data.materials[0].name.startswith('e_Carpaint')];b=np.vstack(P);t=np.vstack([V(o) for o in ms if o.data.materials[0].name=='I_Plastic_Texture.004'])
print('BODY',b.min(0),b.max(0),'TYRE',t.min(0),t.max(0))
T=Matrix.Diagonal((1,-1,1,1))@Matrix.Translation((-(b[:,0].min()+b[:,0].max())/2,0,-t[:,2].min()))
for o in ms:
    if o.data.users>1:o.data=o.data.copy()
    M=T@o.matrix_world;o.data.transform(M);o.data.flip_normals()
    o.parent=None;o.matrix_world=Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.type!='MESH':bpy.data.objects.remove(o)
def islands(bm):
    seen=set();R=[]
    for v in bm.verts:
        if v in seen:continue
        st=[v];seen.add(v);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen:seen.add(y);st.append(y)
        R.append(c)
    return R
def box(c):return [(min(v.co[i] for v in c),max(v.co[i] for v in c)) for i in range(3)]
# text and screens read the right way round again
for o in ms:
    n=o.data.materials[0].name
    if re.match(r'text_ui|Texts_|i_MIB|i_Central|Material\.005',n):
        bm=bmesh.new();bm.from_mesh(o.data);uv=bm.loops.layers.uv.active
        if uv:
            bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
            for c in islands(bm):
                L=[l for v in c for l in v.link_loops];us=[l[uv].uv.x for l in L]
                if not us:continue
                s=min(us)+max(us)
                for l in L:l[uv].uv.x=s-l[uv].uv.x
        bm.to_mesh(o.data);bm.free()
# maker's badges off
def cut(name,test):
    o=bpy.data.objects[name];bm=bmesh.new();bm.from_mesh(o.data);w=bm.copy();bmesh.ops.remove_doubles(w,verts=w.verts,dist=1e-5);B=[box(c) for c in islands(w)];w.free();B=[b_ for b_ in B if test(b_)]
    e=1e-4;kill=[v for v in bm.verts if any(all(b_[i][0]-e<=v.co[i]<=b_[i][1]+e for i in range(3)) for b_ in B)]
    print('CUT',name,len(B),len(kill));bmesh.ops.delete(bm,geom=kill,context='VERTS');bm.to_mesh(o.data);bm.free()
cut('Object_19',lambda b:b[0][1]<-2.2 and abs(b[1][0])<.05 and abs(b[1][1])<.05 and b[2][0]>.69)
cut('Object_327',lambda b:b[0][1]<-2.2 and abs(b[1][0])<.05 and abs(b[1][1])<.05 and b[2][0]>.70)
cut('Object_42',lambda b:b[0][0]>2.2 and b[2][0]>.92)
cut('Object_42',lambda b:-.46<b[0][0] and b[0][1]<-.44 and b[1][0]>.30 and b[1][1]<.413 and b[2][0]>.89 and b[2][1]<.907)
cut('Object_28',lambda b:b[0][0]>2.2 and b[2][1]<.735)
# number plates: 500 x 120 mm, white, black letters, over the show plates
pl=bpy.data.objects['Object_325'];bm=bmesh.new();bm.from_mesh(pl.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);I=[(box(c),c) for c in islands(bm)];print('PLATES',[[tuple(round(q,3) for q in r) for r in b_] for b_,c in I])
def mk(n,col,ro):
    m=bpy.data.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=col;p.inputs['Roughness'].default_value=ro;return m
W=mk('plate white',(.78,.78,.76,1),.35);K=mk('plate black',(.01,.01,.01,1),.45);F=bpy.data.fonts.load(D+'plate.ttf')
for sgn in(-1,1):
    c=[c for b_,c in I if abs(b_[1][1]-b_[1][0])>.4 and (b_[0][0]+b_[0][1])*sgn>0][0]
    fs={f for v in c for f in v.link_faces};nn=Vector();ce=Vector();ar=0
    for f in fs:
        n=f.normal*(1 if f.normal.x*sgn>0 else -1);a=f.calc_area();nn+=n*a;ce+=f.calc_center_median()*a;ar+=a
    n=nn.normalized();ce/=ar;n=Vector((n.x,0,n.z)).normalized();ce.y=0;rt=Vector((0,sgn,0));up=n.cross(rt);print('PLATE',sgn,ce,n,up)
    ob=max(v.co.dot(n) for v in c);ce+=n*(ob-ce.dot(n)+.004)
    B=Matrix.Translation(ce)@Matrix((rt,up,n)).transposed().to_4x4()
    bpy.ops.mesh.primitive_cube_add(size=1);p=bpy.context.object;p.name=f'Plate_{sgn}';p.data.transform(Matrix.Diagonal((.5,.112,.004,1)));p.data.materials.append(W);q=p.modifiers.new('b','BEVEL');q.width=.0015;q.segments=2;p.matrix_world=B
    cu=bpy.data.curves.new('p','FONT');cu.body='MH 12 AB 1234';cu.size=.092;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0005;cu.font=F;cu.materials.append(K);x=bpy.data.objects.new(f'Plate_text_{sgn}',cu);bpy.context.scene.collection.objects.link(x);bpy.context.view_layer.update();s=.43/x.dimensions.x;x.matrix_world=B@Matrix.Translation((0,0,.0022))@Matrix.Diagonal((s,s,1,1))
bm.free();bpy.data.objects.remove(pl)

# steering-wheel lettering off
bpy.data.objects.remove(bpy.data.objects['Object_339'])
# bonnet and tailgate become their own objects so they can open
def split(name,test,new):
    o=bpy.data.objects.get(name)
    if not o:return
    bm=bmesh.new();bm.from_mesh(o.data);w=bm.copy();bmesh.ops.remove_doubles(w,verts=w.verts,dist=1e-5);B=[]
    from mathutils import kdtree
    I=islands(w);kd=kdtree.KDTree(len(w.verts));own=[]
    for k,c in enumerate(I):
        f=test(box(c))
        for v in c:kd.insert(v.co,len(own));own.append(f)
    kd.balance();sel=[own[kd.find(v.co)[1]] for v in bm.verts]
    if not any(sel):print('NOSPLIT',name);return
    c=o.copy();c.data=o.data.copy();c.name=new;bpy.context.scene.collection.objects.link(c)
    b2=bm.copy();b2.verts.ensure_lookup_table();bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[v for v,s_ in zip(list(bm.verts),sel) if s_],context='VERTS');bm.to_mesh(o.data)
    bmesh.ops.delete(b2,geom=[v for v,s_ in zip(list(b2.verts),sel) if not s_],context='VERTS');b2.to_mesh(c.data);print('SPLIT',new,sum(sel),'left',len(bm.verts))
    if not len(bm.verts):bpy.data.objects.remove(o)
split('Object_14',lambda b:b[0][1]<-.9,'Bonnet')
split('Object_14',lambda b:b[0][0]>1.8,'Hatch_skin')
hx=lambda b:b[0][0]>1.1 and (b[0][0]>2.05 or b[2][0]>.99) and b[1][0]>-.62 and b[1][1]<.62 and b[2][0]>.6
for n in('Object_4','Object_6','Object_8','Object_12','Object_21','Object_22','Object_24','Object_26','Object_327'):split(n,hx,'Hatch_'+n)
# the lower corners of the rear bumper bulge past the strip above them: tuck them in under it
k=0
for v in bpy.data.objects['Object_14'].data.vertices:
    x,y,z=v.co
    if x>2.02 and z<.354:
        d=min(1,(.354-z)/.022);d=d*d*(3-2*d);t=min(1,max(0,(x-2.02)/.10));t=t*t*(3-2*t);side=min(1,max(0,(abs(y)-.50)/.20))
        v.co.x-=.050*d*t*min(1,max(0,(x-2.08)/.12));v.co.y-=math.copysign(.040*d*t*side,y);k+=1
print('TUCK',k)
for n in('Plate_1','Plate_text_1'):bpy.data.objects[n].name='Hatch_'+n
split('Object_323',lambda b:b[0][0]>1.2 and b[2][0]>1.0,'Shelf_a');split('Object_40',lambda b:b[0][0]>1.2 and b[2][0]>.98 and b[2][1]<1.21,'Shelf_b')
# materials
M=bpy.data.materials
def pr(m):return next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
for m in list(M):
    p=pr(m) if m.use_nodes else None
    if not p:continue
    es=p.inputs['Emission Strength'];ec=p.inputs['Emission Color']
    if es.default_value and (ec.is_linked or max(ec.default_value[:3])>0):print('EMIT',m.name,es.default_value,ec.is_linked,[round(q,2) for q in ec.default_value])
    if re.match(r'E_L|E_l|e_glass',m.name):es.default_value=0
M['e_Carpaint_BlackMagic.004'].name='Pearl ivory'
M['e_glass.004'].name='Tint'
for o in bpy.data.objects:
    if o.type=='MESH':
        for q in o.material_slots:
            if q.material and q.material.name=='e_glass_Darken.004':q.material=M['Tint']
def set_(n,**k):
    p=pr(M[n])
    for a,v in k.items():
        i=p.inputs[a.replace('_',' ')]
        for l in list(i.links):m_=l.id_data;M[n].node_tree.links.remove(l)
        i.default_value=v
for n in('E_Chrome.008','E_Chrome.009'):set_(n,Roughness=.08)
set_('e_glass_Aqua.004',Base_Color=(.5,.5,.52,1),Roughness=.2)
set_('E_Light.004',Base_Color=(.55,.55,.55,1),Roughness=.3)
set_('e_glass_Red.004',Base_Color=(.30,.004,.006,1),Roughness=.04,Alpha=.85)
set_('E_light_Rear.004',Base_Color=(.35,.02,.02,1),Roughness=.3)
nt=M['Texts_Texture.008'].node_tree
for l in list(nt.links):
    if l.to_socket.name=='Normal' and l.to_node.type=='BSDF_PRINCIPLED':nt.links.remove(l)
im=bpy.data.images.load(D+'cluster.png')
for q in M['i_MIB_Screen.004'].node_tree.nodes:
    if q.type=='TEX_IMAGE':q.image=im
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=D+'octavia.blend')
