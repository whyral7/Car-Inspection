import sys;sys.path.insert(0,'mk3')
from seam import *
from mathutils import Matrix
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
bpy.ops.wm.open_mainfile(filepath='mk3/combi.blend')
def tri(rx):
    P=[]
    for o in bpy.data.objects:
        if o.type=='MESH' and re.match(rx,o.name):
            c=co(o);o.data.calc_loop_triangles();t=np.array([q.vertices[:] for q in o.data.loop_triangles]);a,b,d=c[t[:,0]],c[t[:,1]],c[t[:,2]];n=np.cross(b-a,d-a);A=np.linalg.norm(n,axis=1);k=A>1e-9;a,b,d,n,A=a[k],b[k],d[k],n[k]/A[k,None],A[k];r=np.random.default_rng(1);i=r.choice(len(A),60000,p=A/A.sum());u=np.sqrt(r.random(60000));v=r.random(60000);P.append(np.c_[(a[i]*(1-u)[:,None]+b[i]*(u*(1-v))[:,None]+d[i]*(u*v)[:,None]),n[i]])
    return np.concatenate(P)
CB=tri('sub01127')
CB=CB[abs(CB[:,4])>.7]
bpy.ops.wm.open_mainfile(filepath='mk3/y14raw.blend')
Y=tri('body0[35]_');k=.6822;Y=Y[abs(Y[:,3])>.7];Y0=np.c_[Y[:,1],-Y[:,0],Y[:,2]]*k
print('doors box combi',CB[:,:3].min(0),CB[:,:3].max(0),'2014',Y0.min(0),Y0.max(0))
T=cKDTree(CB[:,:3]);p=np.array([0.,1,1,1,0,0])  # dx,sx,sy,sz,dz,dy
p[0]=CB[:,0].min()-Y0[:,0].min();p[4]=CB[:,2].min()-Y0[:,2].min()
S=Y0[np.random.default_rng(0).choice(len(Y0),9000,replace=False)]
S=S[S[:,2]+p[4]<.93]
f=lambda p,S:S*[p[1],p[2],p[3]]+[p[0],p[5],p[4]]
for it in range(25):
    q=f(p,S);d,i=T.query(q);ok=d<np.percentile(d,85);A=CB[i]
    r=lambda p:np.r_[((f(p,S)-A[:,:3])*A[:,3:]).sum(1)[ok],.03*(f(p,S)-A[:,:3])[ok,0],.03*(f(p,S)-A[:,:3])[ok,2]]
    p=least_squares(r,p).x
q=f(p,S);d,i=T.query(q);print('fit',p.round(4),'miss mm',(1000*np.percentile(abs(((q-CB[i,:3])*CB[i,3:]).sum(1)),[50,80,95])).round(1));np.save('mk3/y14fit.npy',p)
W=Matrix(((0,p[1]*k,0,p[0]),(-p[2]*k,0,0,p[5]),(0,0,p[3]*k,p[4]),(0,0,0,1)))
for o in list(bpy.data.objects):
    if o.type!='MESH':continue
    w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy() if o.data.users>1 else o.data;o.data.transform(W@w);o.matrix_world=Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.type!='MESH':bpy.data.objects.remove(o)
wh=np.concatenate([co(o) for o in bpy.data.objects if re.match('plastic(43|46)_',o.name)]);print('axles',(wh[wh[:,0]<0][:,0].min()+wh[wh[:,0]<0][:,0].max())/2,(wh[wh[:,0]>0][:,0].min()+wh[wh[:,0]>0][:,0].max())/2,'ground',wh[:,2].min())
for o in bpy.data.objects:
    if o.name.startswith('body'):c=co(o);print(o.name[:8],c.min(0).round(3),c.max(0).round(3))
bpy.ops.wm.save_as_mainfile(filepath='mk3/y14.blend')
