import re
import numpy as np
exec(open(D+'x_kit.py').read())
CARP=pm('k_carpet',(.016,.016,.017,1),.95,dust=.10,tex=900);CARP.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.3
hs_=bpy.data.objects['Hatch_skin'];so=hs_.modifiers.new('s','SOLIDIFY');so.thickness=.01;so.offset=-1;hs_.data.materials.append(BLK2);so.material_offset=1
rb((2.03,0,.83),(.04,.92,.26),BLK2,.02,(0,-20,0)).name='Hatch_trim'
swing('Hatch_',(1.16,0,1.37),-68)
for s in(-1,1):hose([(1.50,s*.572,1.165),(1.62,s*.57,1.42),(1.78,s*.54,1.66)],.009,BLK);hose([(1.62,s*.57,1.42),(1.80,s*.54,1.69)],.005,STL)
FL=o.get('floor',.60)
well=o.get('well')
x0,x1,yw=1.06,2.17,.525
if not well:
    f_=rb(((x0+x1)/2,0,FL),(x1-x0,2*yw,.025),CARP,.006);rb((1.62,0,FL+.0135),(.012,.10,.004),BLK,.001) ;rb((1.98,0,FL+.014),(.035,.13,.006),BLK,.003);rb((1.98,0,FL+.0165),(.018,.09,.004),DRK,.002)
def lining(s):
    # a panel just inside the opening, its top edge kept below the car's own edge
    P=[(1.04,FL),(2.10,FL),(2.09,.70),(2.055,.795),(2.01,.865),(1.94,.925),(1.85,.98),(1.75,1.03),(1.65,1.08),(1.55,1.13),(1.44,1.18),(1.33,1.225),(1.20,1.27),(1.04,1.27)]
    bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,s*yw,z)) for x,z in P]);r_=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,verts=[v for v in r_['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,s*.016,0));bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('lining');bm.to_mesh(me);bm.free();me.materials.append(CARP);x=bpy.data.objects.new('lining',me);sc.collection.objects.link(x);q=x.modifiers.new('b','BEVEL');q.width=.007;q.segments=3
# the painted channel between that edge and the bodywork, where rain runs off
CH=[((1.22,.520,1.285),(1.192,.562,1.345)),((1.33,.541,1.235),(1.316,.580,1.297)),((1.44,.541,1.190),(1.43,.596,1.247)),((1.55,.541,1.140),(1.54,.605,1.197)),((1.65,.541,1.090),(1.646,.613,1.147)),((1.75,.541,1.040),(1.752,.613,1.100)),((1.86,.541,.985),(1.87,.603,1.080)),((1.95,.541,.930),(1.97,.595,1.071)),((2.02,.541,.875),(2.06,.586,1.061)),((2.06,.538,.835),(2.135,.577,1.051)),((2.075,.532,.810),(2.168,.570,1.015)),((2.09,.525,.790),(2.180,.560,.985)),((2.105,.515,.770),(2.198,.548,.945)),((2.12,.503,.750),(2.213,.535,.90)),((2.135,.490,.730),(2.226,.521,.85)),((2.148,.476,.712),(2.238,.506,.80)),((2.160,.460,.695),(2.245,.490,.745)),((2.170,.440,.680),(2.249,.472,.70)),((2.182,.415,.664),(2.250,.450,.666)),((2.196,.33,.655),(2.264,.36,.656)),((2.205,.15,.652),(2.279,.16,.655)),((2.208,0,.652),(2.283,0,.655))]
ED=[(1.17,.40,1.33),(1.185,.48,1.31)]+[a for a,_ in CH]
PV=bpy.data.materials['Pearl ivory']
def dense(q,n=6):
    q=np.array(q,float);t=np.arange(len(q));u=np.linspace(0,len(q)-1,(len(q)-1)*n+1);o_=np.empty((len(u),q.shape[1]))
    for i in range(q.shape[1]):
        m=np.gradient(q[:,i]);k=np.minimum(u.astype(int),len(q)-2);f=u-k;o_[:,i]=(2*f**3-3*f*f+1)*q[k,i]+(f**3-2*f*f+f)*m[k]+(-2*f**3+3*f*f)*q[k+1,i]+(f**3-f*f)*m[k+1]
    return o_
def sheet(n,rows):
    v=[tuple(p) for r in rows for p in r];k=len(rows[0]);me=bpy.data.meshes.new(n);me.from_pydata(v,[],[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(len(rows)-1) for j in range(k-1)]);me.materials.append(PV)
    for p in me.polygons:p.use_smooth=True
    sc.collection.objects.link(bpy.data.objects.new(n,me))
for x in list(bpy.data.objects):
    if x.name.startswith('Corner_'):x.hide_render=True;x.hide_viewport=True
    elif x.name=='Object_329':
        bm=bmesh.new();bm.from_mesh(x.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if (x.matrix_world@v.co).x>1.30],context='VERTS');me=bpy.data.meshes.new('pil');bm.to_mesh(me);bm.free();[me.materials.append(m) for m in x.data.materials];x.data=me
IN_,OU_=dense([a for a,_ in CH]),dense([b for _,b in CH])
for s in(-1,1):
    rows=[]
    for a,b in zip(IN_,OU_):
        r_=[]
        for t in np.linspace(0,1,9):p=a+(b-a)*t;p[1]+=.010*math.sin(math.pi*t)*min(1,max(0,p[1]-.05)/.3);p[2]-=.006*math.sin(math.pi*t);r_.append((p[0],s*p[1],p[2]))
        rows.append(r_)
    sheet('channel',rows)
# lamp bodies stay behind that channel
zi=np.array([a[2] for a,_ in CH])[::-1];gi=lambda k,j,z:np.interp(z,np.array([p[k][2] for p in CH])[::-1],np.array([p[k][j] for p in CH])[::-1])
for x in CAR:
    if x.type!='MESH' or not re.match(r'C_(r_glass99|red_0[45]|glass_0[12]|r_lights|chrome_01|chrome_1[12]|black_m98|gum_)',x.name):continue
    W4=np.array(x.matrix_world);n=len(x.data.vertices);c=np.empty(n*3);x.data.vertices.foreach_get('co',c);c=c.reshape(-1,3)@W4[:3,:3].T+W4[:3,3]
    if c[:,0].min()<1.8 or c[:,2].max()<.76:continue
    # at each height of the outer edge: the sheet runs from there forwards and inwards
    zo=np.clip(c[:,2],.70,.985);ox,oy=gi(1,0,zo),gi(1,1,zo);up=(ox-c[:,0]).clip(0);lim=gi(1,1,np.clip(c[:,2]+1.6*up,.70,1.08))+.020*(up/.03).clip(0,1);ay=abs(c[:,1]);m=(c[:,0]<ox-.003)&(ay<lim);c[m,1]=np.sign(c[m,1])*lim[m]
    x.data=x.data.copy();x.data.vertices.foreach_set('co',((c-W4[:3,3])@np.linalg.inv(W4[:3,:3]).T).ravel());x.data.update()
for s in(-1,1):
    lining(s);rb((1.28,s*(yw-.02),FL+.10),(.52,.16,.24),CARP,.075,seg=6)
    rb((1.86,s*(yw-.005),FL+.17),(.18,.012,.17),BLK2,.006);rb((1.72,s*(yw-.006),FL+.25),(.04,.02,.035),BLK,.006)
    cy((2.05,s*.44,FL+.018),.018,.006,STL,.002);cy((1.55,s*.44,FL+.018),.018,.006,STL,.002)
rb((2.135,0,FL+.012),(.10,.80,.05),BLK,.012);[rb((2.135,-.36+i*.09,FL+.038),(.07,.012,.004),BLK,.0015) for i in range(9)]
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
    src=[x for x in CAR if x.name in('Object_352','Wheel_2')]
    for x in src:
        bm=bmesh.new();bm.from_mesh(x.data);bm.transform(x.matrix_world);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not(v.co.x>.8 and v.co.y<0)],context='VERTS');me=bpy.data.meshes.new('sp');bm.to_mesh(me);bm.free();me.transform(Matrix.Translation((-1.25,.765,-.33)))
        for m_ in x.data.materials:me.materials.append(m_)
        y=bpy.data.objects.new('sp',me);sc.collection.objects.link(y);y.matrix_world=Matrix.Translation((WX,WY,FL-.09))@Matrix.Rotation(math.radians(20),4,'Z')@Matrix.Rotation(math.radians(-90),4,'X')
    cap((WX,WY,FL+.045),.045,.03,BLK,10)
    st=STL;hose([(1.98,-.42,FL+.03),(1.98,-.16,FL+.03)],.009,st);hose([(1.98,-.42,FL+.03),(2.03,-.42,FL+.03)],.009,st);cy((2.05,-.42,FL+.03),.015,.05,st,.002,(0,90,0))
    rb((2.03,.36,FL+.03),(.10,.24,.045),BLK2,.012);rb((2.03,.36,FL+.054),(.07,.17,.004),LBL,.001);rb((2.03,.30,FL+.056),(.05,.03,.002),RED,.0005)
