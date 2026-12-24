import sys;sys.path.insert(0,'mk3')
from front_pts import *;from scipy.interpolate import RectBivariateSpline;from scipy.optimize import lsq_linear
import scipy.sparse as sp
np.set_printoptions(precision=3,suppress=True)
class Surf:
    """end surface as radius over (angle, height) round a vertical axis at x0; sgn -1 front, +1 rear"""
    def __init__(s,x0,sgn,pts,w,th=(0,85),zz=(.12,.9),nt=30,nz=27,lt=.15,lz=.008):
        s.x0=x0;s.sgn=sgn;s.T=np.radians(np.linspace(*th,nt));s.Z=np.linspace(*zz,nz);pts=np.array(pts);t=np.arctan2(abs(pts[:,1]),sgn*(pts[:,0]-x0));r=np.hypot(pts[:,1],pts[:,0]-x0);z=pts[:,2]
        ft=np.clip((t-s.T[0])/(s.T[1]-s.T[0]),0,nt-1.001);fz=np.clip((z-s.Z[0])/(s.Z[1]-s.Z[0]),0,nz-1.001);i=ft.astype(int);j=fz.astype(int);a=ft-i;b=fz-j;n=len(t);I=np.arange(n);R=[];C=[];V=[]
        for di,wa in((0,1-a),(1,a)):
            for dj,wb in((0,1-b),(1,b)):R.append(I);C.append((i+di)*nz+j+dj);V.append(wa*wb*w)
        A=[sp.csr_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(n,nt*nz))];B=[r*w]
        D=lambda m:sp.diags([1.,-2.,1.],[0,1,2],shape=(m-2,m));K=sp.kron(D(nt),sp.eye(nz))/(s.T[1]-s.T[0])**2*lt*.01;L=sp.kron(sp.eye(nt),D(nz))/(s.Z[1]-s.Z[0])**2*lz*.01
        e=sp.lil_matrix((nz,nt*nz))
        for q in range(nz):e[q,q]=-5;e[q,nz+q]=5        # flat across the middle
        A+=[K,L,e.tocsr()];B+=[np.zeros(K.shape[0]),np.zeros(L.shape[0]),np.zeros(nz)]
        A=sp.vstack(A).tocsc();s.G=sp.linalg.spsolve((A.T@A).tocsc(),A.T@np.concatenate(B)).reshape(nt,nz)
        s.f=RectBivariateSpline(s.T,s.Z,s.G,kx=3,ky=3);s.res=np.asarray(s.r(t,z)-r)
    def r(s,t,z):return s.f(np.clip(abs(np.asarray(t,float)),s.T[0],s.T[-1]),np.clip(z,s.Z[0],s.Z[-1]),grid=False)
    def P(s,t,z,off=0,side=-1):
        t=np.asarray(t,float);z=np.asarray(z,float);r=s.r(t,z)+off;return np.stack([s.x0+s.sgn*r*np.cos(t),side*r*np.sin(t),z],-1)
    def hit(s,c,d):                    # ray meets surface: nearest crossing, gives (angle, height), signed angle
        k=np.linspace(2,18,1600);P=c+d*k[:,None];t=np.arctan2(-P[:,1],s.sgn*(P[:,0]-s.x0));g=np.hypot(P[:,1],P[:,0]-s.x0)-s.r(abs(t),P[:,2]);ok=(P[:,2]>s.Z[0]-.05)&(P[:,2]<s.Z[-1]+.05)&(abs(t)<s.T[-1]);i=np.where((g[:-1]>0)&(g[1:]<=0)&ok[:-1])[0]
        if not len(i):return None
        i=i[0];u=g[i]/(g[i]-g[i+1]);p=P[i]+(P[i+1]-P[i])*u;return np.arctan2(-p[1],s.sgn*(p[0]-s.x0)),p[2]
    def trace(s,v,line,n=0):
        L=dens(line,n) if n else line;o=[s.hit(*raw(v,x,y)) for x,y in L];return np.array([q for q in o if q])
def y0(v,x,y,yy):
    c,d=raw(v,x,y);return c+d*(yy-c[1])/d[1]
def front(extra=None):
    P=[];W=[]
    def ad(p,w):
        for q in p:P.append(q[:3]);W.append(w)
    for k,w in dict(gside=1,qside=1,min=1,mout=1,kv=1,ltop=.4,qbot=.6,mtop=.4,gtop=.1).items():
        a,b=T[k];c=curve('f',a,'fl',b,14);ad(c[c[:,3]<.12],w)
    for n in('hot','hob','hib','hit','qto','qti','qb','lgt','lgb'):ad([PT[n]],2)
    ad([(-2.335,0,.53),(-2.335,.12,.53),(-2.337,.25,.53),(-2.335,.25,.42),(-2.268,0,.77),(-2.272,.1,.765)],1)
    # middle profile from the side outline of the car in the left photo
    sil=[(404,1350,.43),(393,1380,.42),(383,1402,.4),(377,1412,.4),(375,1425,.4),(374,1440,.4),(374,1455,.4),(376,1464,.4),(364,1533,.38),(363,1537,.38),(368,1543,.36)]
    ad([y0('left',a,b,-yy) for a,b,yy in sil],1.5)
    # bumper side towards the wheel arch (left photo, depth from the arch width)
    for a,b,yy in [(515,1587,.862),(513,1540,.872),(520,1480,.885),(540,1440,.892),(575,1405,.897),(500,1400,.84),(490,1460,.85),(480,1520,.845),(500,1574,.845),(470,1572,.80)]:ad([y0('left',a,b,-yy)],1)
    if extra is not None:ad(extra,1.5)
    return Surf(-1.4,-1,P,np.array(W)),np.array(P),np.array(W)
if __name__=='__main__':
    S,P,W=front();i=np.argsort(-abs(S.res*W))[:12];print('rms mm',1000*np.sqrt((S.res**2).mean()));print(np.c_[P[i],1000*S.res[i],W[i]])
    if 1:
        print('traced points (y,x,z) used for the sides:')
        for k in('gside','qside','min','mout','kv'):
            a,b=T[k];c=curve('f',a,'fl',b,6);print(k,c.round(3).tolist())
    for z in(.25,.35,.45,.55,.65,.75):print(z,S.P(np.radians([0,10,20,30,40,50,60,68]),np.full(8,z))[:,:2].ravel())
    for k,(a,b) in T.items():
        t=S.trace('f',a,12)
        if not len(t):print(k,'miss');continue
        q=prj('fl',S.P(t[:,0],t[:,1]));B=dens(b,600);d=np.linalg.norm(q[:,None]-B[None],axis=2).min(1);print('%-6s px off in the other photo: %s'%(k,d.round(1)))
