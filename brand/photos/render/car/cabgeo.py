"2019 car's cabin, mirrored to right-hand drive, as loose pieces"
import bpy,numpy as np
from mathutils import Matrix,Vector;from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
def load(names):
    P={}
    for n in names:
        o=bpy.data.objects[n];W=np.array(o.matrix_world);c=np.array([v.co[:] for v in o.data.vertices])@W[:3,:3].T+W[:3,3]
        inv=np.unique((c*2e4).round(),axis=0,return_inverse=True)[1].ravel();e=inv[np.array([k.vertices[:] for k in o.data.edges])];l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(inv.max()+1,)*2))[1][inv]
        c=c*[1,-1,1];F=[tuple(p.vertices)[::-1] for p in o.data.polygons];fl=np.array([l[f[0]] for f in F]);P[n]=(c,F,fl)
    return P
