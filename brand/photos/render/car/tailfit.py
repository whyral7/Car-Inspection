import sys;sys.path.insert(0,'mk3')
from seam import *
from scipy.spatial import cKDTree
from scipy.optimize import lsq_linear
def smp(rxs,n=40000,seed=1):
    P=[]
    for o in bpy.data.objects:
        if o.type=='MESH' and re.match(rxs,o.name):
            c=co(o)*[1,1,1];o.data.calc_loop_triangles();t=np.array([q.vertices[:] for q in o.data.loop_triangles]);a,b,d=c[t[:,0]],c[t[:,1]],c[t[:,2]];n_=np.cross(b-a,d-a);A=np.linalg.norm(n_,axis=1);k=A>1e-10;a,b,d,n_,A=a[k],b[k],d[k],n_[k]/A[k,None],A[k];r=np.random.default_rng(seed);i=r.choice(len(A),n,p=A/A.sum());u=np.sqrt(r.random(n));v=r.random(n);P.append(np.c_[a[i]*(1-u)[:,None]+b[i]*(u*(1-v))[:,None]+d[i]*(u*v)[:,None],n_[i]])
    P=np.concatenate(P);P=P[P[:,0]>1.4];return P[P[:,1]<0]
def bnd(rx):
    "open edges, left side, tail"
    P=[]
    for o in bpy.data.objects:
        if o.type=='MESH' and re.match(rx,o.name):
            c=co(o);_,inv=np.unique((c*2e4).round(),axis=0,return_inverse=True);inv=inv.ravel();E={}
            for p in o.data.polygons:
                v=[inv[i] for i in p.vertices]
                for a,b in zip(v,v[1:]+v[:1]):k=(min(a,b),max(a,b));E[k]=E.get(k,0)+1
            q=np.empty((inv.max()+1,3));q[inv]=c
            for (a,b),m in E.items():
                if m==1:
                    for t in np.linspace(0,1,max(2,int(np.linalg.norm(q[a]-q[b])/.004))):P.append(q[a]+(q[b]-q[a])*t)
    P=np.array(P);return P[(P[:,0]>1.35)&(P[:,1]<.02)]
def outer(S,P,tol=.004):
    "only points seen from outside"
    r=[]
    for p in P:
        d=np.array([.35,-.9,.1]) if p[0]<2.0 else np.array([.9,-.35,.1]);d/=np.linalg.norm(d);h=S.hit(p[:3]+d*1.5,-d);r.append(h is not None and abs(np.linalg.norm(h[1]-(p[:3]+d*1.5))-1.5)<tol)
    return P[np.array(r)]
def outer_m(S,P):
    r=[]
    for p in P:
        d=np.array([.35,-.9,.1]) if p[0]<2.0 else np.array([.9,-.35,.1]);d/=np.linalg.norm(d);h=S.hit(p[:3]+d*1.5,-d);r.append(h is not None and abs(np.linalg.norm(h[1]-(p[:3]+d*1.5))-1.5)<.006)
    return np.array(r)
bpy.ops.wm.open_mainfile(filepath='mk3/combi.blend');S=Scene(r'^$')
cl=outer(S,smp('r_glass99|glass_02',5000));cb=outer(S,smp('sub02128',9000));print(len(cl),len(cb))
ce=outer(S,bnd('sub02128')[::3],.006);near=lambda P,Q,d:P[cKDTree(Q[:,:3]).query(P)[0]<d]
qe=bnd('sub01_|sub02_|sub01127|sub03_');cle=near(qe[outer_m(S,qe)],cl,.008)
bpy.ops.wm.open_mainfile(filepath='mk3/y14.blend');S=Scene(r'^$')
yl=smp('r glass01|glass07',60000);yb=smp('body12',80000);ye=bnd('body12');qy=bnd('body10|body09|body11|body13');yle=near(qy[outer_m(S,qy)],yl,.008)
print('edge pts',len(ce),len(cle),len(ye),len(yle))
np.savez('mk3/tailpts.npz',cl=cl,cb=cb,ce=ce,cle=cle,yl=yl,yb=yb,ye=ye,yle=yle)
