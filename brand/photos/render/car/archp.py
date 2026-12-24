import sys;sys.path.insert(0,'mk3');import math
from seam import *
R={}
for k,rx in(('combi','sub02128|sub0[123]_'),('y14','body12|body09|body10')):
    bpy.ops.wm.open_mainfile(filepath=f'mk3/{k}.blend');S=Scene(r'^$');o_=[]
    for a in np.radians(np.arange(-12,62,2.)):
        e=[np.nan]*3
        for r in np.arange(.33,.50,.0007):
            h=S.hit((1.252+r*math.cos(a),-1.3,.33+r*math.sin(a)),(0,1,0))
            if h and re.match(rx,h[0]) and h[1][1]<-.76:e=[float(q) for q in h[1]]+[];nm=h[0];break
        o_.append(e+[1. if nm.startswith(('sub02128','body12')) else 0.])
    R[k]=np.array(o_)
np.savez('mk3/archp.npz',**R);np.set_printoptions(precision=3,suppress=True);print(np.c_[np.arange(-12,62,2.),R['combi'],1000*(R['y14'][:,:3]-R['combi'][:,:3]),R['y14'][:,3]])
