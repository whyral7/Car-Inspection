# seats, belts and boot tub of the 2019 car, with the pleats, yoke seam and stitching of the photos
from scipy.spatial import cKDTree
def tex_leather(n,col):
    m=mt(n,col,.40);N,L=m.node_tree.nodes,m.node_tree.links;p=N['Principled BSDF'];q=p.inputs;t=N.new('ShaderNodeTexCoord')
    def noise(sc,d,typ='ShaderNodeTexNoise'):z=N.new(typ);z.inputs['Scale'].default_value=sc;L.new(t.outputs['Object'],z.inputs['Vector']);
    def nn(sc,det,dist=0):
        z=N.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=sc;z.inputs['Detail'].default_value=det;z.inputs['Distortion'].default_value=dist;L.new(t.outputs['Object'],z.inputs['Vector']);return z.outputs['Fac']
    v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=620;L.new(t.outputs['Object'],v.inputs['Vector'])
    b1=N.new('ShaderNodeBump');b1.inputs['Strength'].default_value=.16;b1.inputs['Distance'].default_value=.0006;L.new(v.outputs['Distance'],b1.inputs['Height'])
    b2=N.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.45;b2.inputs['Distance'].default_value=.006;L.new(nn(16,3,1.2),b2.inputs['Height']);L.new(b1.outputs[0],b2.inputs['Normal']);L.new(b2.outputs[0],q['Normal'])
    r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=.34;r.inputs[4].default_value=.48;L.new(nn(9,3),r.inputs[0]);L.new(r.outputs[0],q['Roughness'])
    mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(*[c*.90 for c in col],1);mx.inputs[7].default_value=(*[min(1,c*1.07) for c in col],1);L.new(nn(5,2),mx.inputs[0]);L.new(mx.outputs[2],q['Base Color']);q['Specular IOR Level'].default_value=.5;return m
LS=tex_leather('cabin leather seat',sr('#b2a99c'));TH_=mt('cabin thread',sr('#d8cdbb'),.6);BEL=mt('cabin belt',(.018,.018,.019),.6,grain=1200)
c72,F72,l72=P['Object_72'];c72=c72*[1,-1,1];F72=[f[::-1] for f in F72]     # seats stay as built: the photos show the same split
S={}
for f,k in zip(F72,l72):S.setdefault(int(k),[]).append(f)
box72={k:(c72[[i for f in ff for i in f]].min(0),c72[[i for f in ff for i in f]].max(0)) for k,ff in S.items()}
def find(x0,x1,y0,y1,z0,z1,e=.022):
    q=[k for k,(a,b) in box72.items() if abs(np.r_[a,b]-np.r_[x0,y0,z0,x1,y1,z1]).max()<e];return q
def smooth(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
STV=[];STF=[]
def dash(P0,D,N):
    "short thread stitches at points P0 along D"
    D=nz(D);S_=np.cross(N,D);b=sum(len(v) for v in STV);V=[]
    for sx,sy,sz in((-1,-.4,0),(1,-.4,0),(1,.4,0),(-1,.4,0),(-.6,-.25,1),(.6,-.25,1),(.6,.25,1),(-.6,.25,1)):V.append(P0+D*sx*.0021+S_*sy*.0016+N*(sz*.0007-.0002))
    V=np.stack(V,1).reshape(-1,3);n=len(P0);f=np.array([(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]);STV.append(V);STF.append((f[None]+np.arange(n)[:,None,None]*8).reshape(-1,4)+b)
def walk(pts,step=.0058):
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];
    if d[-1]<step*2:return None,None
    s=np.arange(step/2,d[-1],step);p=np.stack([np.interp(s,d,pts[:,i]) for i in range(3)],1);q=np.stack([np.interp(np.minimum(s+.001,d[-1]),d,pts[:,i]) for i in range(3)],1)-np.stack([np.interp(np.maximum(s-.001,0),d,pts[:,i]) for i in range(3)],1);return p,q
def snap(T_,p,lift=.0001):
    Q=[];N_=[]
    for x in p:h=T_.find_nearest(Vector(x));Q.append(h[0][:]);N_.append(h[1][:])
    N_=np.array(N_);return np.array(Q)+N_*lift,N_
def loops(V,T):
    d=rim(V,T);nx={};
    for (i,j),k in d.items():nx[i]=(j,k)
    out=[];seen=set()
    for i in list(nx):
        if i in seen:continue
        L=[i];seen.add(i);j=nx[i][0]
        while j in nx and j not in seen:L.append(j);seen.add(j);j=nx[j][0]
        out.append((L,j==i))
    return out
def leather(k,n=6,pleat=None,yoke=None,stitch=True,puff=.0016,m=LS):
    V,T=weld(c72,S[k]);V,T=patch(V,T,n,40);N=vnorm(V,T);lp=loops(V,T);bd=np.array([i for L,_ in lp for i in L],int)
    d=cKDTree(V[bd]).query(V)[0] if len(bd) else np.ones(len(V));h=-puff*(1-smooth(d,0,.014))
    groove=[]
    if pleat:
        cnt=pleat;ax=np.array([0,1,0.]);y=V[:,1];y0,y1=y.min(),y.max();
        # panel narrows a little: work with the local width at each height
        up=V[:,2] if np.ptp(V[:,2])>np.ptp(V[:,0]) else V[:,0];bi=np.clip(((up-up.min())/np.ptp(up)*20).astype(int),0,19);lo=np.array([y[bi==i].min() if (bi==i).any() else np.nan for i in range(20)]);hi=np.array([y[bi==i].max() if (bi==i).any() else np.nan for i in range(20)]);ok=~np.isnan(lo);lo=np.polyval(np.polyfit(np.arange(20)[ok],lo[ok],1),bi);hi=np.polyval(np.polyfit(np.arange(20)[ok],hi[ok],1),bi)
        u=(y-lo)/(hi-lo)*cnt;fr=u-np.floor(u);h=h+.0095*((1-abs(2*fr-1)**4.5)-.80)*smooth(d,0,.020)
        groove=(u,cnt,up)
    if yoke is not None:
        cy,hw,zb,zt,r=yoke   # U-shaped seam
        t=np.linspace(0,1,60);L1=np.c_[np.full(60,cy-hw*1.12)+t*hw*.12,zt+(zb+r-zt)*t];a=np.linspace(math.pi,1.5*math.pi,40);c1=np.c_[cy-hw+r+r*np.cos(a),zb+r+r*np.sin(a)];mid=np.c_[np.linspace(cy-hw+r,cy+hw-r,60),np.full(60,zb)];half=np.r_[L1,c1,mid];U=np.r_[half,(half*[-1,1]+[2*cy,0])[::-1]]
        dz=cKDTree(U).query(V[:,1:])[0];h=h-.0050*np.exp(-(dz/.0036)**2)+.0025*np.exp(-(np.maximum(dz-.004,0)/.014)**2)
        fw=N[:,0]<-.2;h=np.where(fw,h,-puff*(1-smooth(d,0,.014)))
    V=V+N*h[:,None];obj(f'Seat_{k}',V,T,m,55);T_=BVHTree.FromPolygons([Vector(v) for v in V],T.tolist())
    if stitch:
        cen=V.mean(0);dd=rim(V,T);
        for L,closed in lp:
            if len(L)<12:continue
            L=L+[L[0]] if closed else L;p=V[L];tg=np.gradient(p,axis=0);nn_=N[L];s=np.cross(nn_,nz(tg));  # left of the way the edge runs is inside
            for off in((.0060,)):
                q=p+s*off
                w,g=walk(q)
                if w is None:continue
                Q,Nn=snap(T_,w);far=np.linalg.norm(Q-w,axis=1)<.012;vis=far
                if vis.any():dash(Q[vis],g[vis],Nn[vis])
        if yoke is not None:
            for off in(-.0062,.0062):
                tg=np.gradient(U,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None];q=U+np.c_[-tg[:,1],tg[:,0]]*off;X=[]
                for a_ in q:
                    hh=T_.ray_cast(Vector((V[:,0].min()-.05,a_[0],a_[1])),Vector((1,0,0)));X.append(hh[0][:] if hh[0] is not None else (np.nan,)*3)
                X=np.array(X);X=X[~np.isnan(X[:,0])];w,g=walk(X)
                if w is not None:Q,Nn=snap(T_,w);dash(Q,g,Nn)
        if pleat:
            u,cnt,up=groove
            for i in range(1,cnt):
                q=np.where(abs(u-i-.13)<.05)[0];q=q[d[q]>.008]
                if len(q)<8:continue
                o_=np.argsort(up[q]);e=np.linspace(up[q].min(),up[q].max(),26);X=np.array([V[q][(up[q]>=a_)&(up[q]<=b_)].mean(0) if ((up[q]>=a_)&(up[q]<=b_)).any() else (np.nan,)*3 for a_,b_ in zip(e[:-1],e[1:])]);X=X[~np.isnan(X[:,0])];w,g=walk(X)
                if w is not None:Q,Nn=snap(T_,w);dash(Q,g,Nn)
done=set()
def put(q,**k):
    for i in q:leather(i,**k);done.add(i)
# the front seats: (inner, outer) y of each panel, both sides
for s in(-1,1):
    Y=lambda a,b:(a,b) if s>0 else (-b,-a)
    put(find(-.38,-.15,*Y(.20,.55),.49,.55),n=9,pleat=7)
    put(find(-.09,.02,*Y(.21,.53),.49,.80),n=12,pleat=7)
    put(find(0,.13,*Y(.12,.61),.80,1.10),n=15,yoke=(s*.37,.118,.925,1.14,.055))
    for a in((-.60,-.38,.19,.55,.55,.59),(-.63,-.57,.20,.55,.47,.58),(-.58,-.02,.54,.63,.46,.60),(-.57,-.02,.12,.20,.46,.60),(-.55,-.11,.53,.61,.47,.60),(-.55,-.10,.14,.22,.47,.60),(-.14,.16,.52,.65,.46,.93),(-.14,.16,.10,.22,.46,.92),(-.14,.16,.58,.65,.47,.93),(-.14,.16,.09,.16,.47,.93),(.02,.21,.11,.63,.92,1.11)):put(find(a[0],a[1],*Y(a[2],a[3]),a[4],a[5]),n=6)
    put(find(.08,.23,*Y(.26,.49),1.12,1.31),n=6,stitch=False,puff=0)
    for a in((-.05,.16,.19,.56,.46,.86),(.15,.23,.12,.63,.83,1.10)):put(find(a[0],a[1],*Y(a[2],a[3]),a[4],a[5]),n=4,stitch=False,puff=0)
# the bench
for a in((.69,.89,.17,.52,.49,.55),(.69,.89,-.55,-.20,.49,.55)):put(find(a[0],a[1],a[2],a[3],a[4],a[5]),n=9,pleat=7)
for a in((.95,1.08,.19,.51,.52,.83),(.95,1.08,-.53,-.21,.52,.83)):put(find(a[0],a[1],a[2],a[3],a[4],a[5]),n=12,pleat=7)
put(find(1.07,1.28,.12,.57,.83,1.09),n=15,yoke=(.345,.110,.935,1.12,.050));put(find(1.07,1.28,-.60,-.14,.83,1.09),n=15,yoke=(-.37,.110,.935,1.12,.050))
for k in(62,63,64,65,66,67,68,69,70,71,72,73,98,100,101,102,103,104,105,106,107,117):put([k],n=6)
for k in(115,116):put([k],n=6,stitch=False,puff=0)
DROP={114,126}     # the photos show no middle headrest
MB={**{k:BEL for k in(36,37,76,77,97)},**{k:BK for k in(20,21,16,17,40,41,46,47,80,84,85,86,99,108,120,121)},**{k:RD for k in(81,82,83)},**{k:CR for k in(58,59,60,61,127,128,129,130)}}
for k,ff in S.items():
    if k in done or k in DROP:continue
    make(f'Seat_{k}',c72,ff,MB.get(k,CARP if k==111 else BEI),4)
obj('Seat_thread',np.concatenate(STV),np.concatenate(STF),TH_,0);print('stitches',len(STV) and sum(len(v) for v in STV)//8,'leather panels',len(done))
c_,F_,l_=P['Object_138'];q={}
for f,k in zip(F_,l_):q.setdefault(int(k),[]).append(f)
for k,ff in q.items():make(f'Seat_v{k}',c_*[1,-1,1],[f[::-1] for f in ff],BEI)
for n,m,pre in(('Object_39',CARP,'Boot_tub'),('Object_194',BK,'Boot_side'),('Object_9',CARP,'Shelf_19'),('Object_197',BK,'Hatch_trim')):
    c_,F_,l_=P[n];make(pre,c_,F_,m)
