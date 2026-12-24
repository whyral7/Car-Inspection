# The spare: a copy of a rear wheel, laid face up on the boot floor, with a jack and wheel brace
from mathutils import Matrix
bpy.context.view_layer.update()
CX,CZ=1.085,.26
dg=bpy.context.evaluated_depsgraph_get()
for x in list(CAR):
    if o.get('hide') and re.search(o['hide'],x.name,re.I):x.hide_render=True;x.hide_viewport=True
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
h=sc.ray_cast(dg,Vector((1.22,-.05,.80)),Vector((0,0,-1)));FL=h[1].z;print('FLOOR',FL,h[4].name)
WX,WY=o.get('wx',1.17),o.get('wy',-.12)
T=Matrix.Translation((WX,WY,FL+.002))@Matrix.Rotation(math.radians(o.get('spin',25)),4,'Z')@Matrix.Rotation(math.radians(90),4,'X')@Matrix.Translation((-1.085,-.526,-.26))
for x in list(CAR):
    if x.type=='MESH' and re.match(r'Axle_R_(Tyre|Steel_rim)_',x.name) and 'Herringbone' not in x.name:
        c=bpy.data.objects.new('spare_'+x.name,x.data);sc.collection.objects.link(c);c.matrix_world=T@x.matrix_world;CAR.append(c)

bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
# wheel brace and scissor jack beside it
def tube(p,q,r_,m_):
    p,q=Vector(p),Vector(q);bpy.ops.mesh.primitive_cylinder_add(radius=r_,depth=(q-p).length,vertices=32,location=(p+q)/2);x=bpy.context.object;x.rotation_euler=(q-p).to_track_quat('Z','Y').to_euler();x.data.materials.append(m_);bpy.ops.object.shade_smooth();return x
st,N,L,B=mat('tool steel');B.inputs['Base Color'].default_value=(.32,.32,.33,1);B.inputs['Metallic'].default_value=1;B.inputs['Roughness'].default_value=.34
z=FL+.013;tube((1.36,.16,z),(1.27,.43,z),.0085,st);tube((1.36,.16,z),(1.36,.16,z+.05),.0085,st);tube((1.36,.16,z+.04),(1.36,.16,z+.075),.0145,st)
