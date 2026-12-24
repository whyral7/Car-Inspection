exec(open(D+'x_bay.py').read())
zp=max(top(o['px']+a,o['py']+c) for a in(-.04,.04) for c in(-.055,0,.055))
rb((o['px'],o['py'],zp+.002),(.085,.125,.022),WHT,.006)
# A riveted maker's plate on the panel behind the engine. Every value on it is invented.
from mathutils import Matrix
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
PX,PY=o.get('px',-.80),o.get('py',-.44)
cam_=Vector(o['cam'])
for x in CAR:
    if o.get('hide') and re.search(o['hide'],x.name,re.I):x.hide_render=True;x.hide_viewport=True
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
def hit(x,y):
    h=sc.ray_cast(dg,Vector((x,y,o.get('pz',.975))),Vector((0,0,-1)));return h
h=hit(PX,PY);print('PLATE',h[4].name,[round(q,3) for q in h[1]],[round(q,2) for q in h[2]])
n=h[2].normalized();rt=Vector((0,-1,0));rt=(rt-n*rt.dot(n)).normalized();up=n.cross(rt)
R_=Matrix((rt,up,n)).transposed().to_4x4();BASE=Matrix.Translation(h[1]+n*o.get('lift',.0012))@R_@Matrix.Scale(o.get('ps',.88),4)
al,N,L,B=mat('plate alloy');B.inputs['Base Color'].default_value=(.62,.61,.58,1);B.inputs['Metallic'].default_value=.85;B.inputs['Roughness'].default_value=.42
co=N.new('ShaderNodeTexCoord').outputs['Object'];mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(12,900,1);L.new(co,mp.inputs[0]);bump(N,L,B,[(noise(N,L,1,3,.6,mp.outputs[0]),.12,.0003)])
ink,N,L,B=mat('plate ink');B.inputs['Base Color'].default_value=(.012,.012,.012,1);B.inputs['Roughness'].default_value=.6
W_,H_=.094,.052
bpy.ops.mesh.primitive_cube_add(size=1);p=bpy.context.object;p.scale=(W_,H_,.0012);bpy.ops.object.transform_apply(scale=True);b=p.modifiers.new('b','BEVEL');b.width=.0005;b.segments=2;p.data.materials.append(al);p.matrix_world=BASE
F=[bpy.data.fonts.load(D+'cars/plate.ttf')]
def txt(s,x,y,size,w=None,al_='LEFT',up_=.0007):
    cu=bpy.data.curves.new('t','FONT');cu.body=s;cu.size=size;cu.align_x=al_;cu.align_y='CENTER';cu.extrude=.00012;cu.font=F[0];t=bpy.data.objects.new('t',cu);sc.collection.objects.link(t);cu.materials.append(ink);t.matrix_world=BASE@Matrix.Translation((x,y,up_));return t
def bar(x,y,w,h_):
    bpy.ops.mesh.primitive_cube_add(size=1);b=bpy.context.object;b.data.materials.append(ink);b.matrix_world=BASE@Matrix.Translation((x,y,.0007))@Matrix.Diagonal((w,h_,.0002,1))
txt('MADE IN INDIA',0,.0185,.0062,al_='CENTER');bar(0,.0135,.080,.0004)
txt('CHASSIS NO.',-.040,.0098,.0036);txt('TMK17SAMPLE001234',-.040,.0036,.0088)
bar(0,-.0022,.080,.0003)
txt('ENGINE NO.',-.040,-.0062,.0036);txt('T18 001234',-.040,-.0112,.0062);txt('GVW',.012,-.0062,.0036);txt('1950 KG',.012,-.0112,.0062)
bar(0,-.0158,.080,.0003);txt('PAINT  WHITE',-.040,-.0196,.0036);txt('YEAR  2017',.012,-.0196,.0036)
for a in(-1,1):
    for c in(-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.0021,segments=24,ring_count=12);b=bpy.context.object;b.data.materials.append(al);bpy.ops.object.shade_smooth();b.matrix_world=BASE@Matrix.Translation((a*.0435,c*.0225,.0006))@Matrix.Diagonal((1,1,.55,1))
