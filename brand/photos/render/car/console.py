# radio unit, climate panel and centre vents, built to the dashboard's own opening
def rquad(tl,tr,br,bl,r,n=10):
    "rounded four-sided outline in (y,z), clockwise from top left"
    C=[np.array(p,float) for p in(tl,tr,br,bl)];out=[]
    for i,p in enumerate(C):
        a=nz(C[i-1]-p);b=nz(C[(i+1)%4]-p);h=math.acos(float(a@b))/2;d=r/math.tan(h);p0=p+a*d;p1=p+b*d
        for t in np.linspace(0,1,n):out.append((1-t)**2*p0+2*t*(1-t)*p+t*t*p1)
    return np.array(out)
def shrink(Q,d):
    t=np.roll(Q,-1,0)-np.roll(Q,1,0);t=nz(t);n=np.c_[t[:,1],-t[:,0]];c=Q.mean(0);n*=np.sign(((c-Q)*n).sum(1))[:,None];return Q+n*d
def curve(nm,P,r,m,closed=False,res=6):
    cu=bpy.data.curves.new(nm,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;s=cu.splines.new('POLY');s.points.add(len(P)-1)
    for q,p in zip(s.points,P):q.co=(*map(float,p),1)
    s.use_cyclic_u=closed;s.use_smooth=True;cu.materials.append(m);o=bpy.data.objects.new(nm,cu);bpy.context.scene.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o);x=bpy.data.objects.new(nm,me);bpy.context.scene.collection.objects.link(x)
    for p in me.polygons:p.use_smooth=True
    return x
def disc(nm,c,n,r,m,up=(0,0,1),k=64):
    n=Vector(n).normalized();rt=Vector((0,1,0));rt=(rt-n*rt.dot(n)).normalized();u_=n.cross(rt);v=[Vector(c)+rt*r*math.cos(a)+u_*r*math.sin(a) for a in np.linspace(0,2*math.pi,k,endpoint=False)];me=bpy.data.meshes.new(nm);me.from_pydata([p[:] for p in v],[],[tuple(range(k))]);uv=me.uv_layers.new(name='u')
    for i,a in enumerate(np.linspace(0,2*math.pi,k,endpoint=False)):uv.data[i].uv=(.5+.5*math.cos(a),.5+.5*math.sin(a))
    me.materials.append(m);o=bpy.data.objects.new(nm,me);bpy.context.scene.collection.objects.link(o);return o
# ---- the unit: a smoked frame round one sheet of black glass, following the slope of the opening
px=np.polyfit([.924,.900,.876,.852,.828,.804,.785],[-.6505,-.6375,-.6237,-.6125,-.6040,-.5985,-.5960],2);gx=lambda z:np.polyval(px,z)+.0035
O_=rquad((-.1590,.9285),(.1422,.9285),(.1158,.7785),(-.1348,.7785),.012)
rings=[(O_,-.045),(O_,-.0005),(shrink(O_,.0012),.0010),(shrink(O_,.0042),.0010),(shrink(O_,.0052),-.0004)]
V=[];n=len(O_)
for q,d in rings:V+=[(gx(z)+d,y,z) for y,z in q]
F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rings)-1) for j in range(n)]
FR=mt('cabin unit frame',(.010,.010,.011),.28,coat=.3);o=obj('Cab_unitframe',np.array(V),[tuple(f) for f in F],FR,0)
G_=shrink(O_,.0050);y0,y1,z0,z1=G_[:,0].min(),G_[:,0].max(),G_[:,1].min(),G_[:,1].max();GM=art('cabin unit','unit',.07,.0);q_=GM.node_tree;pb=q_.nodes['Principled BSDF'].inputs;ti=next(x for x in q_.nodes if x.type=='TEX_IMAGE');q_.links.new(ti.outputs[0],pb['Emission Color']);pb['Emission Strength'].default_value=.55;pb['Coat Weight'].default_value=.5;pb['Coat Roughness'].default_value=.03
# rows of points across the glass
R_=28;V=[];U=[]
for z in np.linspace(z1-1e-4,z0+1e-4,R_):
    e=[]
    for a,b in zip(G_,np.roll(G_,-1,0)):
        if (a[1]-z)*(b[1]-z)<=0 and a[1]!=b[1]:e.append(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))
    for y in np.linspace(min(e),max(e),24):V.append((gx(z)-.0005,y,z));U.append(((y-y0)/(y1-y0),(z-z0)/(z1-z0)))
F=[(i*24+j,(i+1)*24+j,(i+1)*24+j+1,i*24+j+1) for i in range(R_-1) for j in range(23)];o=obj('Cab_unit',np.array(V),F,GM,0);uv=o.data.uv_layers.new(name='u')
for p in o.data.polygons:
    for li,vi in zip(p.loop_indices,p.vertices):uv.data[li].uv=U[vi]
nu=lambda z:Vector((1,0,-np.polyval(np.polyder(px),z))).normalized()
ridge=mt('cabin knob rubber',(.016,.016,.017),.55)
def knob2(c,n,r,h,face,ringm=CR,teeth=60):
    "ridged black barrel, bright ring, flat face"
    n=Vector(n).normalized();c=Vector(c);rt=Vector((0,1,0));rt=(rt-n*rt.dot(n)).normalized();u_=n.cross(rt);k=teeth*4;V=[]
    for lev,rr in((0,1.0),(h*.86,.985)):
        for i in range(k):a=2*math.pi*i/k;q=r*rr*(1+.022*(1 if i%4<2 else -1));V.append(c+rt*q*math.cos(a)+u_*q*math.sin(a)+n*lev)
    obj('Cab_dial',np.array([v[:] for v in V]),[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],ridge,20)
    t=np.linspace(0,2*math.pi,72,endpoint=False);curve('Cab_dialring',[c+rt*r*.93*math.cos(a)+u_*r*.93*math.sin(a)+n*h*.86 for a in t],r*.065,ringm,True);disc('Cab_dialface',c+n*h*.90,n,r*.92,face)
for y in(-.1235,.1065):z=.8105;knob2((gx(z)-.0006,y,z),nu(z),.0122,.013,mt('cabin knob face',(.012,.012,.013),.25,coat=.3),CR,40)
# ---- climate: display strip, three dials on the model's own bosses, two buttons between
T=tree([34]);Zs=np.linspace(.7748,.7572,5);Ys=np.linspace(-.1180,.0995,30);fb=at(T,-.01,.766)
xs=lambda y,z:(at(T,y,z) or Vector((fb.x+(.766-z)*.7,y,z))).x
grid('Cab_climate',[[(xs(-.01,z)+.0008,y,z) for y in Ys] for z in Zs],art('cabin climate','climate',.18,.45))
T=tree([12]);cn=Vector((1,0,.48)).normalized();cz=.7372
for k,yc in enumerate((-.0850,-.0085,.0680)):
    # sit exactly on the boss: find its middle from its raised outline
    ys=[y for y in np.arange(yc-.028,yc+.028,.0005) if (h:=at(T,y,cz)) and h.x>-.5835];ym=(min(ys)+max(ys))/2;zs=[z for z in np.arange(cz-.03,cz+.03,.0005) if (h:=at(T,ym,z)) and h.x>-.5895+(.7372-z)*.48+.006];zm=(min(zs)+max(zs))/2;x_=at(T,ym,zm).x;print('dial',ym,zm,x_)
    knob2(Vector((x_,ym,zm))-cn*.010,cn,.0212,.0165,art(f'cabin dial{k+1}',f'dial{k+1}',.25,.5))
for k,y in enumerate((-.0470,.0297)):
    c_=Vector((at(T,y,.735).x,y,.735))+cn*.0012;u_=cn.cross(Vector((0,1,0)));u_=u_ if u_.z>0 else -u_
    grid(f'Cab_btn{k}',[[c_+Vector((0,1,0))*a*.0078+u_*b*.0062 for a in(-1,1)] for b in(1,-1)],art(f'cabin btn{k+1}',f'btn{k+1}',.3,.4))
# ---- centre vents: bright trim along the lower edge, hazard switch between two roller wheels
V2,T2=weld(c84,by[20]);rm=rim(V2,T2);nx={i:j for (i,j) in rm};s_=max(nx,key=lambda i:V2[i][0]);L=[s_];j=nx[s_]
while j!=s_ and j in nx and len(L)<400:L.append(j);j=nx[j]
R2=V2[L];top=R2[:,2].max();keep=R2[:,2]<top-.004;i0=int(np.argmax(~keep & np.roll(keep,-1)));R2=np.roll(R2,-(i0+1),0);keep=np.roll(keep,-(i0+1));R2=R2[:int(np.argmin(keep))] if not keep.all() else R2;print('vent rim points',len(R2),R2[0].round(3),R2[-1].round(3))
curve('Cab_venttrim',[p+np.array([.0012,0,0]) for p in R2],.0016,CR)
