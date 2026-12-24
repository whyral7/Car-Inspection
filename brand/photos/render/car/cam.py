import json,numpy as np
from scipy.spatial.transform import Rotation as Ro
B=json.load(open('mk3/measure.json'));PT={k:np.array(v) for k,v in B['pts'].items()}
V={'left':(300,980,.92),'right':(340,1000,1),'fl':(800,1120,1.25),'fr':(60,580,1.12),'rl':(160,680,1.22),'rr':(500,650,1.7),'f':(360,1050,2),'r':(360,1290,1.7)}
CAM={v:(c['f'],Ro.from_rotvec(c['r']).as_matrix(),np.array(c['c']),c['W']/2,c['H']/2) for v,c in B['cams'].items()}
_o=json.load(open('mk3/measure_old.json'));CAMO={v:(c['f'],Ro.from_rotvec(c['r']).as_matrix(),np.array(c['c']),c['W']/2,c['H']/2) for v,c in _o['cams'].items()}
def rayo(v,X,Y):
    x0,y0,s=V[v];f,R,c,cx,cy=CAMO[v];d=np.array([(x0+X/s-cx)/f,(y0+Y/s-cy)/f,1.])@R;return c,d/np.linalg.norm(d)
def ray(v,X,Y):                      # display point on the grid picture -> camera place, direction
    x0,y0,s=V[v];f,R,c,cx,cy=CAM[v];d=np.array([(x0+X/s-cx)/f,(y0+Y/s-cy)/f,1.])@R;return c,d/np.linalg.norm(d)
def pj(v,P):                         # 3D -> display point
    x0,y0,s=V[v];f,R,c,cx,cy=CAM[v];q=(np.atleast_2d(P)-c)@R.T;return np.c_[(f*q[:,0]/q[:,2]+cx-x0)*s,(f*q[:,1]/q[:,2]+cy-y0)*s]
def plane(v,X,Y,ax,val):             # where the ray meets x|y|z = val
    c,d=ray(v,X,Y);return c+d*(val-c[ax])/d[ax]
def tri(obs):                        # obs: [(view,X,Y,mirror)] -> least squares 3D point, spread
    A=np.zeros((3,3));b=np.zeros(3);L=[]
    for v,X,Y,m in obs:
        c,d=ray(v,X,Y);M=np.diag([1,m,1.]);c=M@c;d=M@d;Q=np.eye(3)-np.outer(d,d);A+=Q;b+=Q@c;L.append((c,Q))
    p=np.linalg.solve(A,b);return p,max(np.linalg.norm(Q@(p-c)) for c,Q in L)
