"rounds a coarse mesh: every triangle becomes a curved patch (PN triangles); corners stay put, seams between pieces stay shut"
import bpy,numpy as np,math,bmesh
from collections import defaultdict
def nz(v):l=np.linalg.norm(v,axis=-1,keepdims=True);return v/np.where(l<1e-12,1,l)
def patch(V,T,n=4,ang=42):
    "V (k,3) welded points, T (m,3) triangles -> finer V,T"
    V=np.asarray(V,float);T=np.asarray(T,int);A=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);T=T[np.linalg.norm(A,axis=1)>1e-12];A=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);FN=nz(A)
    edge=defaultdict(list)
    for f,t in enumerate(T):
        for a in range(3):i,j=t[a],t[(a+1)%3];edge[(min(i,j),max(i,j))].append(f)
    cs=math.cos(math.radians(ang));sharp={e for e,f in edge.items() if len(f)!=2 or FN[f[0]]@FN[f[1]]<cs}
    vf=defaultdict(list)
    for f,t in enumerate(T):
        for i in t:vf[i].append(f)
    CN=np.zeros((len(T),3,3))
    for v,fs in vf.items():
        # fans of faces joined over smooth edges share a normal
        grp={f:f for f in fs}
        def fd(x):
            while grp[x]!=x:x=grp[x]
            return x
        em=defaultdict(list)
        for f in fs:
            for w in T[f]:
                if w!=v:em[w].append(f)
        for w,g in em.items():
            if len(g)==2 and (min(v,w),max(v,w)) not in sharp:grp[fd(g[0])]=fd(g[1])
        acc=defaultdict(lambda:np.zeros(3));aw={}
        for f in fs:
            t=T[f];k=list(t).index(v);a=nz(V[t[(k+1)%3]]-V[v]);b=nz(V[t[(k+2)%3]]-V[v]);aw[f]=math.acos(max(-1,min(1,float(a@b))));acc[fd(f)]+=FN[f]*aw[f]
        for f in fs:CN[f,list(T[f]).index(v)]=nz(acc[fd(f)])
    # tangents along open or sharp edges: from the neighbours on the same line
    ln=defaultdict(list)
    for i,j in sharp:ln[i].append(j);ln[j].append(i)
    def tan(i,j):
        d=V[j]-V[i];o=[k for k in ln[i] if k!=j]
        if len(o)==1:
            e=V[i]-V[o[0]];a,b=nz(d),nz(e)
            if a@b>.5:t=nz(a+b);return V[i]+t*(np.linalg.norm(d)/3)
        return V[i]+d/3
    P=V[T];B=np.zeros((len(T),10,3)) # 300 030 003 210 120 021 012 102 201 111
    B[:,0],B[:,1],B[:,2]=P[:,0],P[:,1],P[:,2]
    ix={(0,1):3,(1,0):4,(1,2):5,(2,1):6,(2,0):7,(0,2):8}
    for (a,b),k in ix.items():d=P[:,b]-P[:,a];w=(d*CN[:,a]).sum(1,keepdims=True);B[:,k]=(2*P[:,a]+P[:,b]-w*CN[:,a])/3
    for f,t in enumerate(T):
        for (a,b),k in ix.items():
            i,j=t[a],t[b]
            if (min(i,j),max(i,j)) in sharp:B[f,k]=tan(i,j)
    E=B[:,3:9].mean(1);B[:,9]=E+(E-P.mean(1))/2
    uv=[(i,j) for i in range(n+1) for j in range(n+1-i)];id_={p:k for k,p in enumerate(uv)};w=np.array([(1-(i+j)/n,i/n,j/n) for i,j in uv]);u,v,s=w.T
    Bs=np.stack([u**3,v**3,s**3,3*u*u*v,3*u*v*v,3*v*v*s,3*v*s*s,3*s*s*u,3*u*u*s,6*u*v*s],1)
    Q=np.einsum('ab,fbc->fac',Bs,B).reshape(-1,3);st=[]
    for i in range(n):
        for j in range(n-i):
            st.append((id_[i,j],id_[i+1,j],id_[i,j+1]))
            if i+j<n-1:st.append((id_[i+1,j],id_[i+1,j+1],id_[i,j+1]))
    F=(np.array(st)[None]+(np.arange(len(T))*len(uv))[:,None,None]).reshape(-1,3)
    k,inv=np.unique((Q*4e4).round().astype(np.int64),axis=0,return_inverse=True);inv=inv.ravel();q=np.zeros((len(k),3));q[inv]=Q;F=inv[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return q,F
def weld(V,F,tol=2e-5):
    V=np.asarray(V,float);inv=np.unique((V/tol/1).round().astype(np.int64),axis=0,return_inverse=True)[1].ravel();q=np.zeros((inv.max()+1,3));q[inv]=V;T=[]
    for f in F:
        f=[inv[i] for i in f];f=[f[i] for i in range(len(f)) if f[i]!=f[i-1]]
        for i in range(1,len(f)-1):T.append((f[0],f[i],f[i+1]))
    T=np.array(T,int).reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];u,r=np.unique(T,return_inverse=True);return q[u],r.reshape(-1,3)
def vnorm(V,T):
    A=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for a in range(3):np.add.at(N,T[:,a],A)
    return nz(N)
def rim(V,T):
    "open edges, each running the way its triangle does, with the third corner"
    d={}
    for t in T:
        for a in range(3):
            i,j,k=t[a],t[(a+1)%3],t[(a+2)%3]
            if (j,i) in d:del d[(j,i)]
            else:d[(i,j)]=k
    return d
def obj(nm,V,T,m,ang=42):
    me=bpy.data.meshes.new(nm);me.from_pydata(np.asarray(V).tolist(),[],[tuple(map(int,f)) for f in T]);me.materials.append(m);o=bpy.data.objects.new(nm,me);bpy.context.scene.collection.objects.link(o)
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    if ang:
        bm=bmesh.new();bm.from_mesh(me);a=math.radians(ang)
        for e in bm.edges:
            if len(e.link_faces)==2 and e.calc_face_angle(0)>a:e.smooth=False
        bm.to_mesh(me);bm.free()
    return o
