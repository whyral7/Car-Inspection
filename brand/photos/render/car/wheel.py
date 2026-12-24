# the car's own wheel, drawn from its measurements: five creased wedge spokes, bolt pockets, badge cap; plus shaped mudflaps
RS=mt('rim silver',(.50,.51,.52),.33,.75,coat=.35);RD=mt('rim dark',(.10,.10,.105),.45,.6);BO=mt('bolt',(.018,.018,.02),.4)
from math import radians as rd_,degrees
def wheel(hx,sg,rot):
    V,F,Mi=[],[],[]
    P=lambda r,a,d:(hx+(1 if sg<0 else -1)*r*math.cos(a),sg*(.866+d),.33+r*math.sin(a))
    def grid(rows,m,close=False):
        b=len(V);n=len(rows[0])
        for r in rows:V.extend(r)
        for i in range(len(rows)-1):
            for j in range(n if close else n-1):k=(j+1)%n;F.append((b+i*n+j,b+i*n+k,b+(i+1)*n+k,b+(i+1)*n+j));Mi.append(m)
    def rev(pr,m,r0=0,a0=0,n=96):
        "turned part; r0,a0 offset the axis for bolts"
        rows=[]
        for r,d in pr:
            q=[]
            for j in range(n):
                t=2*math.pi*j/n;x=r0*math.cos(a0)+r*math.cos(t);y=r0*math.sin(a0)+r*math.sin(t);q.append(P(math.hypot(x,y),math.atan2(y,x),d))
            rows.append(q)
        grid(rows,m,True)
    rev([(.2145,-.020),(.2205,-.012),(.2225,-.005),(.2215,-.0005),(.2185,.0008),(.2155,-.0006),(.2135,-.005),(.2095,-.013),(.2020,-.026),(.1950,-.042),(.1905,-.065),(.1880,-.11),(.1890,-.17),(.1960,-.19)],0,n=160)
    R=np.linspace(.031,.2140,28);T=[(-1,-.034,1.10),(-1,-.0045,1.0),(-.955,-.0012,1.0),(-.90,0,1.0),(-.7,None,1),(-.5,None,1),(-.3,None,1),(-.12,None,1),(-.02,None,1),(.02,None,1),(.12,None,1),(.3,None,1),(.5,None,1),(.7,None,1),(.90,0,1.0),(.955,-.0012,1.0),(1,-.0045,1.0),(1,-.034,1.10)]
    for k in range(5):
        ac=rd_(rot+72*k);rows=[]
        for r in R:
            s=(r-.031)/.183;h=rd_(15.8+.4*s);top=-.0175+.0150*s**.75+.0035*math.sin(math.pi*s);cr=.0012+.0058*s;row=[]
            for t,d,w in T:
                z=cr*(1-abs(t)/.9) if d is None else d
                if d is None and abs(t)<.04:z-=0
                row.append(P(r,ac+h*t*w,top+z))
            rows.append(row)
        grid(rows,0)
        # pocket between the spokes, with its bolt
        ab=rd_(rot+36+72*k);c=.0785;rows=[]
        for e,d in((c,-.0205),(c+.0022,-.0225),(c+.0055,-.046)):rows.append([P(e/math.cos(rd_(u)),ab+rd_(u),d) for u in np.linspace(-24,24,9)])
        rows.insert(0,[P(.020,ab+rd_(u),-.0205) for u in np.linspace(-24,24,9)]);grid(rows,0)
        rev([(.0132,-.0204),(.0128,-.0194),(.0112,-.0194),(.0106,-.0204)],1,.056,ab,28);rev([(.0103,-.021),(.0103,-.0085),(.0092,-.0068),(.0055,-.0058),(.0001,-.0056)],2,.056,ab,28)
    rev([(.034,-.024),(.034,-.0125),(.0325,-.0105),(.0305,-.0105),(.0298,-.0125),(.0001,-.0125)],0,n=72)
    av=rd_(rot+36+144);q=[]
    rev([(.0045,-.055),(.0042,-.030),(.0052,-.030),(.0052,-.018),(.0001,-.017)],2,.180,av,14)
    return V,F,Mi
def fill(o,V,F,Mi,ms):
    me=bpy.data.meshes.new(o.name);me.from_pydata(V,[],F);[me.materials.append(m) for m in ms];me.polygons.foreach_set('material_index',Mi)
    b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-6);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.update();me.set_sharp_from_angle(angle=rd_(24));o.data=me;o.matrix_world=Matrix.Identity(4)
SPOT=[('Wheel_0',-1.436,-1,61.4),('Wheel_1',-1.436,1,78),('Wheel_2',1.252,-1,106),('Wheel_3',1.252,1,95)]
WP={n:(h,s,r) for n,h,s,r in SPOT}
for n,h,s,r in SPOT:o=bpy.data.objects[n];o.parent=None;o.modifiers.clear();fill(o,*wheel(h,s,r),[RS,RD,BO])
# the first model's own wheel nuts go
for o in list(bpy.data.objects):
    if o.name=='Object_36':clip(o,lambda c:np.where((abs(c[:,1])>.78)&(np.minimum(np.hypot(c[:,0]+1.436,c[:,2]-.33),np.hypot(c[:,0]-1.252,c[:,2]-.33))<.085),-1.,1.))
_b=bpy.data.materials.get('E_Brake.004')
if _b and _b.node_tree:
    for n_ in _b.node_tree.nodes:
        if n_.type=='BSDF_PRINCIPLED':
            for l_ in list(n_.inputs['Base Color'].links):_b.node_tree.links.remove(l_)
            n_.inputs['Base Color'].default_value=(.06,.06,.06,1);n_.inputs['Metallic'].default_value=.3;n_.inputs['Roughness'].default_value=.6
# badge from the second model's own cap, resized to this hub
with bpy.data.libraries.load(D0+'mk3/combi.blend') as (a_,b_):b_.objects=[n for n in a_.objects if n.startswith(('chrome_26_','gum_23_gum'))]
src=[x for x in b_.objects if x and x.type=='MESH'];
for x in src:bpy.context.scene.collection.objects.link(x)
bpy.context.view_layer.update();cc=np.concatenate([co(x) for x in src]);lo,hi=cc.min(0),cc.max(0);mid=(lo+hi)/2;sc_=.0298/((hi[0]-lo[0])/2);print('cap',lo.round(3),hi.round(3))
for n,h,s,r in SPOT:
    for x in src:
        c=co(x);f=[tuple(p.vertices) for p in x.data.polygons];e=1 if s<0 else -1;t=rd_(r-61.4);u=(c[:,0]-mid[0])*sc_;v=(c[:,2]-mid[2])*sc_;uu=u*math.cos(t)-v*math.sin(t);vv=u*math.sin(t)+v*math.cos(t);d=(-c[:,1]+lo[1])*1.0
        obj(f'WheelCap_{n[-1]}_{x.name[:6]}',[(h+e*a,s*(.866-.0095+k),.33+b) for a,b,k in zip(uu,vv,d)],f,CH if x.name.startswith('chrome') else GLO)
for x in src:bpy.data.objects.remove(x)
# size marking moulded into the tyre wall
RB=next((m for m in bpy.data.objects['Object_352'].data.materials if m),None)
for n,h,s,r in SPOT:
    e=1 if s<0 else -1
    for ti,(tx,a0,sz) in enumerate((('205/55 R16  91V',90,.0165),('TUBELESS  RADIAL',270,.0125))):
        cu=bpy.data.curves.new('t','FONT');cu.body=tx;cu.size=sz;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0011;cu.font=FT;cu.resolution_u=2;ob_=bpy.data.objects.new('t',cu);bpy.context.scene.collection.objects.link(ob_);me=bpy.data.meshes.new_from_object(ob_.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(ob_)
        vs=[];
        for v in me.vertices:
            rr=.258+v.co.y;an=rd_(a0+r-61)-v.co.x/.258;vs.append((h+e*rr*math.cos(an),s*(.8806+v.co.z),.33+rr*math.sin(an)))
        obj(f'WheelText_{n[-1]}{ti}',vs,[tuple(p.vertices) for p in me.polygons],RB,smooth=False)
# ---- mudflaps: hug the arch, widen downwards
S=Scene(r'^$|Cab|Tint|Mudflap|Wheel|Object_352');FL=bpy.data.materials['mudflap']
for o in [o for o in bpy.data.objects if o.name.startswith('Mudflap')]:bpy.data.objects.remove(o)
for i,(h,s) in enumerate(((-1.436,-1),(-1.436,1),(1.252,-1),(1.252,1))):
    zs=np.linspace(.47,.145,16);yb=[]
    for z in zs:
        q=[S.hit((h+dx,s*1.3,max(z,.27)),(0,-s,0)) for dx in(.392,.402,.412)];q=[abs(k[1][1]) for k in q if k and abs(k[1][1])>.78];yb.append(max(q) if q else np.nan)
    yb=np.array(yb);g=np.isfinite(yb);yb=smooth(np.interp(-zs,-zs[g],yb[g]),5);rows=[]
    for z,y in zip(zs,yb):
        a=math.sqrt(max(.376**2-(z-.33)**2,0)) if z>.33 else .376+(.33-z)*.055;x=h+a;w=.006+.19*float(sm((.45-z)/.22));y1=y-.050+.0515*float(sm((.47-z)/.15))
        sec=[(x+.026,y1),(x+.012,y1+.002),(x+.003,y1+.0015),(x,y1-.003),(x,y1-w*.5),(x+.004,y1-w),(x+.009,y1-w),(x+.0055,y1-w*.5),(x+.0055,y1-.006),(x+.012,y1-.004),(x+.026,y1-.004)]
        rows.append([(a_,s*b_,z) for a_,b_ in sec])
    loft(f'Mudflap{i}',rows,FL,ang=50)
print('wheels done',yb.round(3).tolist())
