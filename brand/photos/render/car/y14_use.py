# ---- 2014 liftback: everything from the wings back, uncut
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
KEEP={'body(03|04|05|06|07|09|10|11|13)_':W,'chrome02_':CH,'chrome(20|26)_':DCH,'chrome21_':CH,'chrome16_':MIR,'chrome07_':BLI,'glass0[135]_':TINT,'plastic(04|06|07|22)_':GLO,'plastic(05|08|09|10|15)_':BLK,'plastic(13|14)_':BLK,'plastic30_':INK}
for o in list(Y):
    n=o.name[2:]
    for rx,m in KEEP.items():
        if re.match(rx,n):setm(o,m);break
    else:bpy.data.objects.remove(o)
Y=[o for o in bpy.data.objects if o.name.startswith('Y_')]
for o in Y:
    if re.match('Y_(body11|body13|glass03|chrome20|chrome26|chrome21|plastic30|plastic22)_',o.name):o.name='Hatch_'+o.name
# ---- facelift bumper and lamps drawn onto the liftback's own openings
z_=np.load('mk3/tailpairs.npz');g=lambda k:(z_['combi_'+k],z_['y14_'+k])
def pairs(*ks):
    A=[];D=[]
    for k,sl in ks:a,b=g(k);a,b=a[sl],b[sl];ok=np.isfinite(a).all(1)&np.isfinite(b).all(1);A.append(a[ok]);D.append((b-a)[ok])
    return np.concatenate(A),np.concatenate(D)
al=slice(None);A,D_=pairs(('side_btop',al),('back_btop',al),('back_lbot',al))
an=[];S_=Scene_=__import__('seam').Scene(r'^(?!C_sub02128)');SY=__import__('seam').Scene(r'^(?!Y0)')
for x in np.arange(1.5,2.2,.07):
    for z in(.25,.33,.41,.49):
        h=S_.hit((x,-1.3,z),(0,1,0))
        if h:an.append(h[1])
for y in np.arange(0,.75,.08):
    for z in(.25,.33,.41,.49,.55):
        h=S_.hit((3.2,-y,z),(-1,0,0))
        if h:an.append(h[1])
an=np.array(an);dx=np.interp(-an[:,1],[0,.42,.68,.9],[.003,.004,.007,.0])*(an[:,0]>1.9);AD=np.c_[dx,0*dx,0*dx]
def field(A,D,sc=1.,s=1e-6):
    F=RBFInterpolator(A,D,kernel='linear',smoothing=s,degree=1)
    def f(c):
        q=c*[1,1,1];q[:,1]=-abs(q[:,1]);d=F(q);d[:,1]*=np.where(c[:,1]>0,-1,1)*sm(abs(c[:,1])/.03);return d
    return f
q=np.load('mk3/archp.npz');ca,ya=q['combi'],q['y14'];k=(ca[:,3]==1)&(ya[:,3]==1);AE=ca[k,:3];AF=(ya-ca)[k,:3];AF[:,1]*=(abs(AF[:,1])<.0025)
FB=field(np.r_[A,an,AE],np.r_[D_,AD,AF],s=1e-4)
def put(o,c):W_=np.array(o.matrix_world);o.data.vertices.foreach_set('co',((c-W_[:3,3])@np.linalg.inv(W_[:3,:3]).T).ravel());o.data.update()
A2,D2=pairs(('side_ltop',al),('side_lbot',slice(1,None)),('lfront',slice(0,8)));a,b=g('linner');da,db=g('dinner');k=slice(0,8)
dy=(b-a)[k,1];xi=np.interp(a[k,2],da[:,2],da[:,0]);dxi=np.interp(a[k,2],da[:,2],(db-da)[:,0]);Ai=np.c_[xi,a[k,1],a[k,2]];Di=np.c_[dxi,dy,0*dy]
CO=np.array([[2.183,-.5715,.94],[2.176,-.5735,.96],[2.171,-.5745,.98],[2.168,-.5755,.994]]);DC=np.array([[.0155,.0245,0],[.0165,.0225,0],[.018,.0265,-.001],[.019,.0275,-.003]]);A2=np.r_[A2,Ai,CO];D2=np.r_[D2,Di,DC];dep=np.c_[-.12*np.ones(len(A2)),np.where(A2[:,0]<2.05,.05,.02),0*A2[:,0]];A2=np.r_[A2,A2+dep];D2=np.r_[D2,D2];FL_=field(A2,D2,s=1e-3)
TAIL=[]
for o in bpy.data.objects:
    if o.type=='MESH' and o.name.startswith('C_') and len(o.data.vertices):
        c=co(o)
        if c[:,0].min()<1.3:
            m=c[:,0]>1.3
            if m.any():c[m]+=FB(c[m]);put(o,c);print('part of',o.name,m.sum())
            continue
        lamp=c[:,2].min()>.72 and c[:,2].max()>.80;TAIL.append((o.name,'lamp' if lamp else 'bumper'));put(o,c+(FL_ if lamp else FB)(c))
print(TAIL)
