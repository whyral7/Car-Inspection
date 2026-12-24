# Shared by the x_*.py files: materials and simple parts (boxes, caps, hoses)
from mathutils import Matrix
import bmesh
def pm(n,col,ro=.5,me=0,dust=.35,tr=0,sub=0,coat=0,tex=0):
    m,N,L,B=mat(n);ge=N.new('ShaderNodeNewGeometry');s=N.new('ShaderNodeSeparateXYZ');L.new(ge.outputs['Normal'],s.inputs[0])
    if dust:
        u=N.new('ShaderNodeMapRange');L.new(s.outputs[2],u.inputs[0]);[setattr(u.inputs[i],'default_value',v) for i,v in((1,.2),(2,1),(3,0),(4,dust))]
        q=N.new('ShaderNodeMath');q.operation='MULTIPLY';L.new(u.outputs[0],q.inputs[0]);L.new(ramp(N,L,noise(N,L,9,10,.7,ge.outputs['Position']),[(.35,g(.15)),(.7,g(1))]),q.inputs[1])
        L.new(mix(N,L,q.outputs[0],col,(.20,.175,.14,1)),B.inputs['Base Color'])
    else:B.inputs['Base Color'].default_value=col
    B.inputs['Roughness'].default_value=ro;B.inputs['Metallic'].default_value=me;B.inputs['Transmission Weight'].default_value=tr;B.inputs['Coat Weight'].default_value=coat
    if sub:B.inputs['Subsurface Weight'].default_value=sub;B.inputs['Subsurface Radius'].default_value=(.02,.02,.02)
    if tex:bump(N,L,B,[(noise(N,L,tex,3,.6,ge.outputs['Position']),.35,.0006)])
    return m
BLK=pm('k_black',(.016,.016,.017,1),.5,tex=700,dust=.25);BLK2=pm('k_black2',(.03,.03,.032,1),.6,tex=500,dust=.3);RUB=pm('k_rubber',(.013,.013,.013,1),.42,dust=.2);ALU=pm('k_alu',(.42,.42,.42,1),.45,1,tex=300,dust=.2);STL=pm('k_steel',(.5,.5,.5,1),.28,1,dust=0)
TRL=pm('k_trans',(.78,.77,.70,1),.35,dust=.08,sub=.6);RED=pm('k_red',(.45,.02,.015,1),.4,dust=.15);BLU=pm('k_blue',(.02,.09,.38,1),.4,dust=.15);YEL=pm('k_yel',(.75,.42,.02,1),.4,dust=.08);WHT=pm('k_body',(.70,.69,.66,1),.32,dust=.22,coat=.6);LBL=pm('k_lbl',(.75,.74,.7,1),.5,dust=.1);DRK=pm('k_dark',(.006,.006,.006,1),.8,dust=0)
def rb(c,s,m=BLK,b=.012,r=(0,0,0),seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1);x=bpy.context.object;x.data.transform(Matrix.Diagonal((*s,1)));x.location=c;x.rotation_euler=[math.radians(a) for a in r];q=x.modifiers.new('b','BEVEL');q.width=min(b,min(s)*.48);q.segments=seg;x.data.materials.append(m)
    bpy.ops.object.shade_smooth();return x
def cy(c,r_,h_,m=BLK,b=.003,r=(0,0,0),r2=None,v=48):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r_,radius2=r_ if r2 is None else r2,depth=h_);x=bpy.context.object;x.location=c;x.rotation_euler=[math.radians(a) for a in r];q=x.modifiers.new('b','BEVEL');q.width=b;q.segments=3;q.limit_method='ANGLE';x.data.materials.append(m);bpy.ops.object.shade_smooth();return x
def cap(c,r_,h_,m,n_=14):
    cy(c,r_,h_,m,.004)
    for i in range(n_):
        a=i/n_*math.tau;rb((c[0]+math.cos(a)*r_,c[1]+math.sin(a)*r_,c[2]),(.006,r_*.18,h_*.8),m,.002,(0,0,math.degrees(a)))
def hose(P,r_,m=RUB,rib=0):
    cu=bpy.data.curves.new('h','CURVE');cu.dimensions='3D';cu.bevel_depth=r_;cu.bevel_resolution=8;cu.resolution_u=24;sp=cu.splines.new('NURBS');sp.points.add(len(P)-1)
    for p,q in zip(sp.points,P):p.co=(*q,1)
    sp.use_endpoint_u=True;sp.order_u=min(4,len(P));cu.materials.append(m);x=bpy.data.objects.new('h',cu);sc.collection.objects.link(x)
    if rib:
        bpy.context.view_layer.update();me=x.evaluated_get(bpy.context.evaluated_depsgraph_get());c2=cu.copy();c2.bevel_depth=0;y=bpy.data.objects.new('t',c2);sc.collection.objects.link(y);bpy.context.view_layer.update();ms_=y.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();V_=[v.co.copy() for v in ms_.vertices];bpy.data.objects.remove(y);acc=0
        for a,b_ in zip(V_,V_[1:]):
            acc+=(b_-a).length
            if acc>rib:
                acc=0;bpy.ops.mesh.primitive_torus_add(major_radius=r_,minor_radius=rib*.32,major_segments=32,minor_segments=8);t_=bpy.context.object;t_.location=a;t_.rotation_euler=(b_-a).to_track_quat('Z','Y').to_euler();t_.data.materials.append(m);bpy.ops.object.shade_smooth()
    return x
def swing(names,piv,ang):
    M_=Matrix.Translation(piv)@Matrix.Rotation(math.radians(ang),4,'Y')@Matrix.Translation(-Vector(piv));bpy.context.view_layer.update()
    for x in list(bpy.data.objects):
        if re.match(names,x.name):x.matrix_world=M_@x.matrix_world
    return M_
