# Tailgate up, over a carpeted boot; with "well":1 the floor is lifted and shows the spare
exec(open(D+'x_kit.py').read())
CARP=pm('k_carpet',(.016,.016,.017,1),.95,dust=.10,tex=900);CARP.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.3
hs_=bpy.data.objects['Hatch_skin'];so=hs_.modifiers.new('s','SOLIDIFY');so.thickness=.01;so.offset=-1;hs_.data.materials.append(BLK2);so.material_offset=1
rb((2.03,0,.83),(.04,.92,.26),BLK2,.02,(0,-20,0)).name='Hatch_trim'
swing('Hatch_',(1.16,0,1.37),-68)
for s in(-1,1):hose([(1.45,s*.60,1.12),(1.62,s*.57,1.42),(1.78,s*.54,1.66)],.009,BLK);hose([(1.62,s*.57,1.42),(1.80,s*.54,1.69)],.005,STL)
FL=o.get('floor',.60)
well=o.get('well')
x0,x1,yw=1.06,2.19,.555
if not well:
    f_=rb(((x0+x1)/2,0,FL),(x1-x0,2*yw,.025),CARP,.006);rb((1.62,0,FL+.0135),(.012,.10,.004),BLK,.001) ;rb((1.98,0,FL+.014),(.035,.13,.006),BLK,.003);rb((1.98,0,FL+.0165),(.018,.09,.004),DRK,.002)
for s in(-1,1):
    rb((1.53,s*(yw+.045),FL+.16),(.94,.10,.38),CARP,.03);rb((2.04,s*(yw+.035),FL+.10),(.14,.07,.24),BLK2,.03);rb((1.28,s*(yw-.02),FL+.10),(.52,.16,.24),CARP,.075,seg=6)
    rb((1.86,s*(yw-.005),FL+.17),(.18,.012,.17),BLK2,.006);rb((1.72,s*(yw-.006),FL+.25),(.04,.02,.035),BLK,.006)
    cy((2.05,s*.44,FL+.018),.018,.006,STL,.002);cy((1.55,s*.44,FL+.018),.018,.006,STL,.002)
rb((2.135,0,FL+.012),(.10,.86,.05),BLK,.012);[rb((2.135,-.36+i*.09,FL+.038),(.07,.012,.004),BLK,.0015) for i in range(9)]
ED=[(1.84,.570,1.055),(2.00,.558,.955),(2.082,.543,.842),(2.120,.526,.752),(2.148,.504,.690),(2.170,.456,.657),(2.189,.331,.652),(2.208,.13,.650)]
hose([(a,-b,c) for a,b,c in ED]+ED[::-1],.0085,RUB)
rb((1.05,0,FL+.22),(.05,1.06,.46),CARP,.02,(0,14,0));rb((1.075,.17,FL+.22),(.05,.006,.44),DRK,.002,(0,14,0))
ld=bpy.data.lights.new('bl','AREA');ld.energy=3;ld.size=.10;lo_=bpy.data.objects.new('bl',ld);sc.collection.objects.link(lo_);lo_.location=(1.6,-.44,FL+.40);lo_.rotation_euler=(0,math.radians(0),0);ld.color=(1,.95,.88)
if well:
    WX,WY=1.62,0
    # floor with a round opening
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.355,depth=.3,location=(WX,WY,FL));c=bpy.context.object;c.hide_render=True
    f_=rb(((x0+x1)/2,0,FL),(x1-x0,2*yw,.02),WHT,.003);q=f_.modifiers.new('c','BOOLEAN');q.object=c;q.solver='EXACT';f_.modifiers.move(1,0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.355,depth=.24,end_fill_type='NOTHING',location=(WX,WY,FL-.11));w_=bpy.context.object;w_.data.materials.append(WHT);bpy.ops.object.shade_smooth();cy((WX,WY,FL-.23),.355,.01,WHT,.002)
    # lifted floor board, leaning on the seat back
    rb((1.17,0,FL+.225),(.02,.98,.43),CARP,.006,(0,16,0)) ;rb((1.215,0,FL+.37),(.012,.13,.035),BLK,.004,(0,16,0))
    S=Matrix.Translation((WX,WY,FL-.20))@Matrix.Rotation(math.radians(20),4,'Z')@Matrix.Rotation(math.radians(90),4,'X')
    # space for a full-size wheel, face up: rear-left wheel, tyre included
    src=[x for x in CAR if x.name in('Object_352','Object_359')]
    for x in src:
        bm=bmesh.new();bm.from_mesh(x.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not(v.co.x>.8 and v.co.y<0)],context='VERTS');me=bpy.data.meshes.new('sp');bm.to_mesh(me);bm.free();me.transform(Matrix.Translation((-1.25,.765,-.33)))
        for m_ in x.data.materials:me.materials.append(m_)
        y=bpy.data.objects.new('sp',me);sc.collection.objects.link(y);y.matrix_world=Matrix.Translation((WX,WY,FL-.09))@Matrix.Rotation(math.radians(20),4,'Z')@Matrix.Rotation(math.radians(-90),4,'X')
    cap((WX,WY,FL+.045),.045,.03,BLK,10)
    st=STL;hose([(1.98,-.42,FL+.03),(1.98,-.16,FL+.03)],.009,st);hose([(1.98,-.42,FL+.03),(2.03,-.42,FL+.03)],.009,st);cy((2.05,-.42,FL+.03),.015,.05,st,.002,(0,90,0))
    rb((2.03,.36,FL+.03),(.10,.24,.045),BLK2,.012);rb((2.03,.36,FL+.054),(.07,.17,.004),LBL,.001);rb((2.03,.30,FL+.056),(.05,.03,.002),RED,.0005)
