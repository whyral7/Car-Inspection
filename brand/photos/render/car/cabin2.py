# the right cabin: the 2019 car's dashboard, mirrored for right-hand drive and painted to match the photos; the seats stay
import sys,re,math,os;sys.path.insert(0,'mk3')
from cabgeo import *;import bmesh;from pn import *
A=os.getcwd()+'/mk3/art/'
bpy.ops.wm.open_mainfile(filepath='mk3/tsi.blend');P=load(['Object_84','Object_117','Object_209','Object_155','Object_239','Object_72','Object_138','Object_39','Object_194','Object_9','Object_197'])
bpy.ops.wm.open_mainfile(filepath='oct/car3.blend');M_=bpy.data.materials
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
# ---- the whole 2024 cabin goes; only the running gear, wheel-arch liners and tyres stay
for o in list(bpy.data.objects):
    m_=re.match(r'Object_(\d+)',o.name)
    if o.type=='MESH' and m_ and int(m_[1]) not in(352,36,38,49,357):bpy.data.objects.remove(o)
# ---- materials
def mt(n,col,ro,metal=0,coat=0,grain=0):
    m=M_.new(n);m.use_nodes=True;N,L=m.node_tree.nodes,m.node_tree.links;p=N['Principled BSDF'];q=p.inputs;q['Base Color'].default_value=(*col,1);q['Roughness'].default_value=ro;q['Metallic'].default_value=metal;q['Coat Weight'].default_value=coat
    if grain:
        t=N.new('ShaderNodeTexCoord');z=N.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=grain;z.inputs['Detail'].default_value=2;L.new(t.outputs['Object'],z.inputs['Vector']);b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.25;b.inputs['Distance'].default_value=.0006;L.new(z.outputs[0],b.inputs['Height']);L.new(b.outputs[0],q['Normal'])
    return m
sr=lambda h:tuple((int(h[i:i+2],16)/255)**2.2 for i in(1,3,5))
BEI=mt('cabin beige',sr('#beb4a4'),.55,grain=700);PAD=mt('cabin pad',(.030,.030,.031),.58,grain=600);BK=mt('cabin black',(.022,.022,.023),.5);GL=mt('cabin gloss',(.008,.008,.009),.12,coat=.4);LE=mt('cabin leather black',(.026,.025,.025),.42,grain=380);SI=mt('cabin silver',(.58,.58,.57),.30,.9);CR=mt('cabin chrome',(.75,.75,.74),.12,1);CARP=mt('cabin carpet',(.05,.05,.052),.95,grain=900);LIN=mt('cabin lining',sr('#b6aea2'),.95,grain=1500);LBE=mt('cabin leather beige',sr('#b2a99c'),.48,grain=300);RD=mt('cabin red',(.5,.02,.015),.4)
# ---- which piece is what
D84={1:BEI,3:PAD,34:GL,12:BK,20:BK,22:BK,23:BK,21:BEI,13:BEI,28:BEI,16:BK,43:LE,39:LE,47:GL,48:SI,49:SI,50:BK,51:BK,56:SI,55:BK,2:BEI,24:SI,46:LE,53:LE,54:GL,63:BK,62:LE,65:LE,64:LE,61:CR,68:LBE,69:BK,0:CARP,72:BK,73:BK,18:BK}
D84.update({57:LIN,40:LIN,45:BK,70:BEI,71:BEI,76:BEI,77:BEI,9:BEI,10:BEI,58:LIN,59:LIN,66:LIN,67:LIN,74:LIN,75:LIN,5:BEI,6:BEI});SKIP={30}
def make(nm,c,F,m,n=3,ang=42):
    V,T=weld(c,F)
    if not len(T):return
    return obj(nm,*(patch(V,T,n,ang) if n>1 else (V,T)),m,ang)
c84,F84,l84=P['Object_84'];by={}
for f,k in zip(F84,l84):by.setdefault(int(k),[]).append(f)
for k,F in by.items():
    if k in SKIP:continue
    if k==39:
        lo=[f for f in F if c84[list(f)][:,2].mean()<.805 ];hi=[f for f in F if c84[list(f)][:,2].mean()>=.805]
        make('Cab_39',c84,hi,LE);make('Cab_39s',c84,lo,SI);continue
    if k==45:
        fn=[nz(np.cross(c84[f[1]]-c84[f[0]],c84[f[2]]-c84[f[0]])) for f in F];g_=[f for f,q_ in zip(F,fn) if q_[0]>.80];print('mirror glass faces',len(g_));make('Cab_45g',c84,g_,mt('cabin mirror',(.9,.9,.9),.02,1),1,60);F=[f for f,q_ in zip(F,fn) if q_[0]<=.80]
    make(f'Cab_{k}',c84,F,D84.get(k,BK))
for n in('Object_117','Object_209','Object_155','Object_239'):
    c,F,l=P[n];q={}
    for f,k in zip(F,l):q.setdefault(int(k),[]).append(f)
    fr=n in('Object_117','Object_209')
    for k,ff in q.items():
        a=c[[i for f in ff for i in f]];lo,hi=a.min(0),a.max(0)
        if abs(lo[1])>.88 and abs(hi[1])>.88 or max(abs(lo[1]),abs(hi[1]))>.95 and lo[2]>1.0:continue
        if fr:m={0:BEI,1:BEI,2:BEI,3:BEI,4:PAD,5:PAD,6:SI,8:BK,9:CR,10:BEI,11:BEI}.get(k,BK);m=BEI if k>11 and hi[0]-lo[0]>.3 else RD if k>11 and hi[2]<.56 else m
        else:m={0:BEI,1:BEI,2:BEI,3:BEI,6:BEI,4:PAD,5:SI,9:SI,7:CR,8:BK,10:CR,11:BEI,12:BEI,13:BEI,14:BEI,17:BEI}.get(k,BK)
        make(f'CabDoor_{n[7:]}_{k}',c,ff,m)
exec(open('mk3/seats.py').read())
# ---- feeling for surfaces: straight ahead from the seats
def tree(ks):
    V=[];F=[]
    for k in ks:
        for f in by[k]:b=len(V);V+=[Vector(c84[i]) for i in f];F.append(tuple(range(b,b+len(f))))
    return BVHTree.FromPolygons(V,F)
def at(T,y,z,x0=0.):h=T.ray_cast(Vector((x0,y,z)),Vector((-1,0,0)));return h[0]
def ext(k):v=c84[[i for f in by[k] for i in f]];return v.min(0),v.max(0)
def art(nm,img,ro=.25,em=0,alpha=False):
    m=mt(nm,(1,1,1),ro);N,L=m.node_tree.nodes,m.node_tree.links;t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(A+img+'.png');t.image.pack();p=N['Principled BSDF'].inputs;L.new(t.outputs[0],p['Base Color'])
    if em:L.new(t.outputs[0],p['Emission Color']);p['Emission Strength'].default_value=em
    if alpha:L.new(t.outputs[1],p['Alpha'])
    return m
def grid(nm,PT,m,flip=False):
    "PT[row from top][col from left] of points, picture stretched over it"
    H,Wd=len(PT),len(PT[0]);v=[tuple(p) for r in PT for p in r];f=[(i*Wd+j,(i+1)*Wd+j,(i+1)*Wd+j+1,i*Wd+j+1) for i in range(H-1) for j in range(Wd-1)]
    me=bpy.data.meshes.new(nm);me.from_pydata(v,[],f);u=me.uv_layers.new(name='u')
    for p in me.polygons:
        p.use_smooth=True
        for li,vi in zip(p.loop_indices,p.vertices):u.data[li].uv=((vi%Wd)/(Wd-1),1-(vi//Wd)/(H-1))
    me.materials.append(m);o=bpy.data.objects.new(nm,me);bpy.context.scene.collection.objects.link(o);return o
def skin(nm,ks,y0,y1,z0,z1,m,off=.0012,ny=40,nz=24,plane=True):
    T=tree(ks);pts=[]
    for z in np.linspace(z0,z1,nz):
        for y in np.linspace(y0,y1,ny):
            h=at(T,y,z)
            if h is not None:pts.append(h[:])
    q=np.array(pts);X=np.c_[np.ones(len(q)),q[:,1:]];k=np.linalg.lstsq(X,q[:,0],rcond=None)[0];rs=q[:,0]-X@k
    g=rs.max()+off if plane else off;print(nm,'plane',k.round(3),'bulge mm',(rs.min()*1000).round(1),(rs.max()*1000).round(1))
    fx=lambda y,z:k[0]+k[1]*y+k[2]*z+g
    return grid(nm,[[(fx(y,z),y,z) for y in np.linspace(y0,y1,2)] for z in(z1,z0)],m),fx,Vector((1,-k[1],-k[2])).normalized()
def box(c,s,m,n,bev=.0008,roll=0):
    rt=Vector((0,1,0));rt=(rt-n*rt.dot(n)).normalized();up=n.cross(rt);bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name='Cab_box';o.data.transform(Matrix.Diagonal((*s,1)));o.data.materials.append(m)
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=2
    o.matrix_world=Matrix.Translation(c)@Matrix((rt,up,n)).transposed().to_4x4()@Matrix.Rotation(roll,4,'X');return o
def knob(c,r,h,m,n,ring=None):
    o=None
    for rr,hh,mm in((r,h,m),(r*1.12,h*.55,ring)) if ring else ((r,h,m),):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=rr,depth=hh);o=bpy.context.object;o.name='Cab_knob';o.data.materials.append(mm);q=o.modifiers.new('b','BEVEL');q.width=min(.0022,hh*.3);q.segments=3;q.limit_method='ANGLE'
        for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
        o.matrix_world=Matrix.Translation(Vector(c)+n*hh/2)@Vector((0,0,1)).rotation_difference(n).to_matrix().to_4x4()
exec(open('mk3/console.py').read())
# air vents
def vent(k,y0,y1,z0,z1,nsl=4,tab=True):
    T=tree([k]);h=[at(T,y,(z0+z1)/2) for y in np.linspace(y0,y1,9)];h=[q for q in h if q is not None]
    if not h:print('no vent',k);return
    s=np.polyfit([q[1] for q in h],[q[0] for q in h],1);n=Vector((1,-s[0],.12)).normalized();ym=(y0+y1)/2;w=(y1-y0)
    for i in range(nsl):z=z0+(z1-z0)*(i+.5)/nsl;box(Vector((np.polyval(s,ym)+.007,ym,z)),(w,.0035,.014),BK,n,.001,math.radians(-14))
    if tab:box(Vector((np.polyval(s,ym)+.0145,ym,(z0+z1)/2)),(.026,.0060,.010),SI,n,.0015)
    return s,n
a,b=ext(20);print('centre vent',a,b);zm0,zm1=a[2]+.012,b[2]-.012;hw=.0315;vy0,vy1=a[1]+.034,b[1]-.034;vc=(vy0+vy1)/2
s,n=vent(20,vy0,vc-hw,zm0,zm1);vent(20,vc+hw,vy1,zm0,zm1)
xh=np.polyval(s,vc)+.0135;hb,ht=a[2]+.004,b[2]-.002;grid('Cab_hazard',[[(xh,y,z) for y in(vc-.0145,vc+.0145)] for z in(ht,hb)],art('cabin hazard','hazard',.35))
for y in(vc-.0225,vc+.0225):
    grid('Cab_hzside',[[(xh-.0008,y+q,z) for q in(-.0080,.0080)] for z in(ht,hb)],BK);kk=96;zc=(ht+hb)/2;V=[];rr=.0155
    for yy in(-.0038,.0038):
        for i in range(kk):a_=2*math.pi*i/kk;q=rr*(1+.018*(1 if i%4<2 else -1));V.append((xh-.0085+q*math.cos(a_),y+yy,zc+q*math.sin(a_)))
    obj('Cab_roller',np.array(V),[(i,(i+1)%kk,kk+(i+1)%kk,kk+i) for i in range(kk)]+[tuple(range(kk)),tuple(range(kk,2*kk))],ridge,20)
for k in(22,23):
    a,b=ext(k);print('side vent',k,a,b);w=b[1]-a[1];o_=k==23;vent(k,a[1]+w*(.30 if o_ else .12),b[1]-w*(.10 if o_ else .30),a[2]+.018,b[2]-.022)
# instruments under the hood
a,b=ext(16);T=tree([16]);yc_=(a[1]+b[1])/2;print('hood',a,b)
for z in np.linspace(a[2]+.01,b[2]-.01,6):print(round(z,3),[None if (h:=at(T,y,z,-.6)) is None else round(h[0],3) for y in np.linspace(a[1]+.03,b[1]-.03,7)])
ce=Vector((-.735,yc_,.950));n=Vector((1,0,.19)).normalized();up=n.cross(Vector((0,1,0))).normalized();hw,hh=.1375,.055
grid('Cab_cluster',[[ce+Vector((0,1,0))*u*hw+up*v*hh for u in(-1,1)] for v in(1,-1)],art('cabin cluster','cluster',.3,.8))
for u in(-1,1):
    bpy.ops.mesh.primitive_torus_add(major_radius=.0533,minor_radius=.0016,major_segments=96,minor_segments=10);o=bpy.context.object;o.name='Cab_ring';o.data.materials.append(CR);bpy.ops.object.shade_smooth();o.matrix_world=Matrix.Translation(ce+Vector((0,1,0))*u*hw*352/640+n*.002)@Vector((0,0,1)).rotation_difference(n).to_matrix().to_4x4()
# badge on the wheel, from the 2017 car's own
a,b=ext(55);cb=Vector((a+b)/2);v=c84[[i for f in by[55] for i in f]];ctr=v.mean(0);nb=Vector(np.linalg.svd(v-ctr)[2][2]);nb=nb if nb.x>0 else -nb;src=[o for o in bpy.data.objects if re.match(r'(Hatch_)?(C_(chrome_10|gum_12)|Y_(chrome21|plastic30))',o.name)];cs=np.concatenate([co(o) for o in src]);mid=(cs.min(0)+cs.max(0))/2;sc_=(b[1]-a[1])*.96/(cs[:,1].max()-cs[:,1].min())
c0=cs-cs.mean(0);nr=Vector(np.linalg.svd(c0[::3])[2][2]);nr=nr if nr.x>0 else -nr;R=nr.rotation_difference(nb).to_matrix().to_4x4()
for o in src:
    x=o.copy();x.data=o.data.copy();x.name='Cab_badge_'+o.name;bpy.context.scene.collection.objects.link(x);x.matrix_world=Matrix.Translation(Vector(ctr)+nb*.0015)@R@Matrix.Scale(sc_,4)@Matrix.Translation(-Vector(mid))@o.matrix_world
v=c84[[i for f in by[54] for i in f]];ctr=v.mean(0);V3,T3=weld(c84,by[54]);rm=rim(V3,T3);nx={i:j for (i,j) in rm}
if nx:
    s_=next(iter(nx));L=[s_];j=nx[s_]
    while j!=s_ and j in nx and len(L)<400:L.append(j);j=nx[j]
    curve('Cab_dsgring',V3[L],.0011,CR,True)
# selector letters beside the lever
T=tree([24]);a,b=ext(24);print('lever plate',a,b)
def dn(x,y):h=T.ray_cast(Vector((x,y,.9)),Vector((0,0,-1)))[0];return h.z if h else None
g_=[[(x,y,(dn(x,y) or .60)+.0008) for y in(b[1]-.034,b[1]-.014)] for x in np.linspace(-.50,-.40,8)];grid('Cab_prnds',g_,art('cabin prnds','prnds',.35,alpha=True))
# bonnet badge opens with the bonnet; boot skin gets its name
for o in bpy.data.objects:
    if re.match('C_(chrome_16|gum_17)',o.name):o.name='Bonnet_'+o.name
    if o.name.startswith('Hatch_Y_body11'):o.name='Hatch_skin'
bpy.ops.wm.save_as_mainfile(filepath='oct/car4.blend')
