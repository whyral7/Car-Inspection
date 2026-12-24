# ---- fog lamps: open the black panel in front of the car's own reflector
from seam import Scene
RF=mt('fog bowl',(.90,.90,.88),.24,.85);GB=mt('fog block',(.36,.38,.39),.20,.35);BK2=mt('fog black',(.010,.010,.011),.28)
o=next(o for o in bpy.data.objects if o.name.startswith('C_gum_22'));bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);bmesh.ops.triangulate(bm,faces=bm.faces)
for _ in range(9):
    e=[e for e in bm.edges if e.calc_length()>.007 and min(v.co.z for v in e.verts)<.47 and min(abs(v.co.y) for v in e.verts)>.4 and max(v.co.x for v in e.verts)<-1.9]
    if not e or len(bm.verts)>150000:break
    bmesh.ops.subdivide_edges(bm,edges=e,cuts=1);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
me=bpy.data.meshes.new('fogpanel');bm.to_mesh(me);bm.free();[me.materials.append(m) for m in o.data.materials];o.data=me;o.matrix_world=Matrix.Identity(4)
GS=Scene(r'^(?!C_glass_03)');nF=np.array([-.80,-.60,0]);tF=np.array([.60,-.80,0]);UU=np.linspace(-.900,-.574,60);prof=[]
for u in UU:
    zz=[(z,h[1]@nF) for z in np.arange(.36,.46,.002) for h in[GS.hit(tF*u+nF*3+[0,0,z],-nF)] if h];prof.append((zz[0][0],zz[-1][0],max(q[1] for q in zz)) if zz else (np.nan,)*3)
prof=np.array(prof);k=np.isfinite(prof[:,0]);prof=np.array([np.interp(UU,UU[k],prof[k,i]) for i in range(3)]).T;print('fog cover height mm',(1000*(prof[:,1]-prof[:,0]))[::8].round(0).tolist())
def fogw(c):
    q=c*[1,-1,1];m=c[:,1]<0;q[m]=c[m];u=q@tF;f=(u-UU[0])/(UU[-1]-UU[0]);lo,hi,fr=[np.interp(u,UU,prof[:,i]) for i in range(3)];v=(c[:,2]-lo)/(hi-lo);sl=f-.12*v  # f 0 = outer end
    dep=fr-q@nF;W1=.62;a_=abs(sl-.53)/.335;b_=abs(v-.50)/.41;out=(a_**7+b_**7)**(1/7)-1;far=np.maximum.reduce([abs(c[:,0]+2.09)-.16,abs(abs(c[:,1])-.64)-.16,abs(c[:,2]-.41)-.07])
    return np.maximum(np.maximum(out*.03,dep-.030),far)
clip(o,fogw)
def dense_(o,l):
    bm=bmesh.new();bm.from_mesh(o.data);bm.transform(o.matrix_world);bmesh.ops.triangulate(bm,faces=bm.faces)
    for _ in range(8):
        e=[e for e in bm.edges if e.calc_length()>l]
        if not e or len(bm.verts)>120000:break
        bmesh.ops.subdivide_edges(bm,edges=e,cuts=1);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    me=bpy.data.meshes.new(o.name);bm.to_mesh(me);bm.free();[me.materials.append(m) for m in o.data.materials];o.data=me;o.matrix_world=Matrix.Identity(4);[setattr(p,'use_smooth',True) for p in me.polygons]
for x in list(bpy.data.objects):
    if x.name.startswith('C_chrome_18'):
        dense_(x,.006);c=co(x);s_=np.where(c[:,1]<0,1,-1);q=c*np.c_[s_*0+1,s_,s_*0+1];u=q@tF;dep=np.interp(u,UU,prof[:,2])-q@nF;nd=np.where(dep>.022,.022+(dep-.022)*.36,dep);nd=nd+.0016*np.cos(u*340)*sm((dep-.03)/.02);sh=(dep-nd);c=c+np.outer(sh,nF)*np.c_[s_*0+1,s_,s_*0+1];x.data.vertices.foreach_set('co',c.ravel());x.data.update()
for x in bpy.data.objects:
    if x.name.startswith('C_chrome_18'):setm(x,RF)
    if x.name.startswith('C_chrome_20'):setm(x,GB)
# bulb shade: a dark ring in the middle of the reflector
S=Scene(r'^(?!C_chrome_18)')
for s in(-1,1):
    n=nF*[1,-s,1];t=tF*[1,-s,1];u=-.715;p=t*u+[0,0,.412];h=S.hit(p+n*3,-n);d=h[1]@n if h else 1.93;fr=float(np.interp(u,UU,prof[:,2]));rows=[]
    c0=t*u+[0,0,.412]
    for r,dd in((.010,d),(.013,d+.050),(.016,d+.052),(.0165,d+.046),(.014,d)):rows.append([tuple(c0+n*dd+(t*math.cos(a)+np.array([0,0,1])*math.sin(a))*r) for a in np.linspace(0,2*math.pi,33)])
    loft(f'Fog_ring_{s}',rows,BK2,ang=40)
    rows=[[tuple(c0+n*(d+.048+.006*math.cos(b))+(t*math.cos(a)+np.array([0,0,1])*math.sin(a))*.0125*math.sin(b)) for a in np.linspace(0,2*math.pi,33)] for b in np.linspace(.001,math.pi/2,8)];loft(f'Fog_bulb_{s}',rows,GB,ang=60)
print('fog reflector',d,'cover',fr)
# ---- arch liners tucked behind the panel edges
o=get('Object_49');c=co(o)
for hx,s_ in((-1.436,c[:,0]<0),(1.252,c[:,0]>0)):c[s_,0]=hx+(c[s_,0]-hx)*.985;c[s_,2]=.33+(c[s_,2]-.33)*.985
c[:,1]=np.sign(c[:,1])*np.minimum(abs(c[:,1]),.835);o.matrix_world=Matrix.Identity(4);o.data.vertices.foreach_set('co',c.ravel());o.data.update()
# ---- arch sensors: this car has none beside the wheels; carry the arch shape straight across their holes
for hx,px,pz in((-1.436,-1.809,.491),(1.252,1.601,.558)):
    for s in(-1,1):
        S=Scene(r'^$|Cab|Tint');a0=math.atan2(pz-.33,px-hx);BM=('C_sub02128','C_sub03129')
        def ray(a,r):
            h=S.hit((hx+r*math.cos(a),s*1.3,.33+r*math.sin(a)),(0,-s,0));return abs(h[1][1]) if h and h[0].startswith(BM) and abs(h[1][1])>.76 else None
        T_=np.linspace(0,.062,17);ST=np.radians([-11,-9.5,-8,-6.8,6.8,8,9.5,11]);ok=[];eg=[];pr=[]
        for d in ST:
            e=next((r for r in np.arange(.34,.52,.0005) if ray(a0+d,r)),None)
            if e is None:continue
            q=[ray(a0+d,e+.0008+t) for t in T_]
            if None in q:continue
            ok.append(d);eg.append(e);pr.append(q)
        ok=np.array(ok);ke=np.polyfit(ok,eg,2);kp=np.polyfit(ok,np.array(pr),3 if len(ok)>5 else 2);dg=len(kp)-1
        print('arch skin',hx,s,len(ok),'edge off mm',(1000*abs(np.polyval(ke,ok)-eg)).max().round(2),'skin off mm',(1000*abs(sum(kp[i][None]*ok[:,None]**(dg-i) for i in range(dg+1))-np.array(pr))).max().round(2));rows=[]
        for d in np.radians(np.linspace(-6.4,6.4,29)):
            e=np.polyval(ke,d);y=sum(kp[i]*d**(dg-i) for i in range(dg+1));row=[]
            for t,yy in zip(T_,y):
                m=max(abs(d)/np.radians(6.4),t/.062);r=e+t;row.append((hx+r*math.cos(a0+d),s*(yy+.00015-.0004*float(sm((m-.85)/.15))),.33+r*math.sin(a0+d)))
            row.insert(0,(row[0][0],row[0][1]-s*.012,row[0][2]));rows.append(row)
        for o in list(bpy.data.objects):
            if o.name.startswith(BM):
                def inside(c):
                    r=np.hypot(c[:,0]-hx,c[:,2]-.33);a=np.arctan2(c[:,2]-.33,c[:,0]-hx)-a0;a=(a+np.pi)%(2*np.pi)-np.pi
                    return np.where((c[:,1]*s<.75)|(np.hypot(c[:,0]-px,c[:,2]-pz)>.09),1.,np.maximum(np.abs(a)/np.radians(5.4)-1,(r-np.polyval(ke,np.clip(a,-.2,.2))-.050)*20))
                clip(o,inside)
        loft(f'Arch_skin_{hx}_{s}',rows,W,ang=50)
# ---- boot lip: a thin edge carried along the top of the lid, as on the real car
LS=Scene(r'^(?!Hatch_Y_body11)');ys=np.linspace(-.560,.560,81);cr=[]
for y in ys:
    pr=[(z,h[1][0]) for z in np.arange(1.0,1.14,.002) for h in[LS.hit((3.2,y,z),(-1,0,0))] if h];pr=np.array(pr);k=(pr[:,1]+1.6*pr[:,0]).argmax();cr.append((pr[k,1],pr[k,0]))
cr=np.array(cr);P4=np.stack([ys**i for i in(0,2,4,6)],1);kx,kz=[np.linalg.lstsq(P4,cr[:,i],rcond=None)[0] for i in(0,1)];print('lid crest off smooth mm',(1000*abs(cr-np.c_[P4@kx,P4@kz])).max(0).round(1),'centre',cr[40].round(3),'end',cr[0].round(3))
secs=[]
for y,X,Z in zip(ys,P4@kx,P4@kz):
    e=float(sm((.560-abs(y))/.05));h=LS.hit((X-.050,y,1.5),(0,0,-1));zt=h[1][2] if h else Z+.008;g_=LS.hit((3.2,y,Z-.020),(-1,0,0));xb=g_[1][0] if g_ else X
    top=[(X-.050,zt-.0008),(X-.034,zt+(Z-zt)*.32+.0012*e),(X-.016,zt+(Z-zt)*.68+.0035*e),(X+.002*e,Z+.0050*e),(X+.0085*e,Z+.0042*e),(X+.0110*e,Z+.0015*e),(X+.0105*e,Z-.0070*e),(X+.0080*e,Z-.0095*e),(xb-.002,Z-.0130*e-.001)]
    secs.append([(a,y,b) for a,b in top])
loft('Hatch_lip',secs,W,ang=50)
for x in bpy.data.objects:
    if x.name.startswith('Y_chrome07'):setm(x,mt('mirror blinker',(.42,.40,.37),.18,.3,coat=.6))
