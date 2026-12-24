import bpy,sys,re,numpy as np;sys.path.insert(0,'mk3')
from cam import *;from mathutils import Vector;from mathutils.bvhtree import BVHTree;from scipy.interpolate import RBFInterpolator
bpy.ops.wm.open_mainfile(filepath='oct/car2.blend');bpy.context.view_layer.update()
KEEP=r'Wheel_|Object_352|Object_357|Object_36$|Object_38$|Mudflap'
E=[];F=[]
for n in('Object_14','Bonnet','Object_181','Object_269','Object_177','Object_167','Object_277','Object_179','Object_271','Object_347','Object_327','Hatch_skin','Object_21','Object_6','Object_10','Hatch_Object_4','Object_309','Object_169','Object_275','Object_175','Object_267','Object_273','Object_12'):
    o=bpy.data.objects.get(n)
    if not o:continue
    b=len(E);E+=[o.matrix_world@v.co for v in o.data.vertices];F+=[[b+i for i in p.vertices] for p in o.data.polygons]
T=BVHTree.FromPolygons(E,F)
def hit(v,X,Y):
    c,d=rayo(v,X,Y);h=T.ray_cast(Vector(c),Vector(d))[0];return np.array(h) if h else None
S=[];D=[]
def add(s,t,why=''):
    if s is None:print('miss',why);return
    s=np.array(s);t=np.array(t)
    if s[1]>0:s=s*[1,-1,1];t=t*[1,-1,1]
    S.append(s);D.append(t-s)
    if why and why!='roof':print('%-6s'%why,s.round(3),(t-s).round(3))
M=lambda n:PT[n]*[1,-1,1]
# points measured in 3D from several photos: model point (picked in a view) -> measured point
for n,v,X,Y in [('dfb','left',561,538),('dsb','left',985,528),('dst','left',1003,247),('wfb','left',568,260),('dt','left',1031,92),('wrt','left',1424,186),('hf','left',928,316),('hr','left',1316,303),
 ('rdb','left',1207,522),('wst','fl',1122,115),('rgt','rl',944,124),('rgb','rl',1168,244),('hot','left',217,339),('hob','left',163,388),('bfw','left',1514,386)]:add(hit(v,X,Y),M(n),n)
# side lines on the left photo: the same line on the model and on the photo, sampled evenly; depth follows the model
def dn(p,n):
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],n);return np.c_[np.interp(u,t,p[:,0]),np.interp(u,t,p[:,1])]
LINES={
 'front door edge':(6,[(545,300),(543,345),(550,500)],[(546,292),(543,342),(548,478)]),
 'rear door edge':(8,[(1424,205),(1400,262),(1330,372),(1262,468)],[(1424,190),(1392,262),(1312,383),(1248,470)]),
 'window top':(16,[(600,238),(680,176),(780,131),(850,107),(940,93),(1050,90),(1150,96),(1250,115),(1350,150),(1424,186)],[(600,238),(680,176),(780,119),(850,96),(940,80),(1050,76),(1150,82),(1250,99),(1350,131),(1412,160)]),
 'window bottom':(14,[(600,259),(700,257),(850,251),(1000,247),(1150,243),(1280,239)],[(600,252),(700,243),(850,236),(1000,231),(1150,226),(1300,221)]),
 'bonnet side':(9,[(217,339),(275,328),(350,318),(430,310),(545,300)],[(208,323),(275,306),(350,296),(430,291),(546,287)]),
 'front arch':(15,[(500,540),(496,470),(470,430),(430,390),(395,373),(350,365),(305,372),(270,388),(235,420),(210,460),(198,520)],[(500,540),(491,460),(466,421),(430,386),(395,366),(350,359),(300,364),(265,381),(236,412),(217,450),(208,508)]),
 'rear arch':(15,[(1285,540),(1300,480),(1325,430),(1365,390),(1400,374),(1440,369),(1480,375),(1520,392),(1550,420),(1570,455),(1583,520)],[(1285,540),(1308,460),(1330,420),(1370,378),(1400,365),(1440,361),(1480,366),(1525,386),(1556,415),(1578,452),(1592,515)]),
 'sill bottom':(14,[(520,561),(700,560),(900,560),(1100,558),(1270,556)],[(525,554),(700,552),(900,551),(1100,548),(1275,545)]),
 'door bottom':(16,[(558,538),(700,536),(850,533),(985,528),(1150,524),(1207,522)],[(558,519),(700,515),(850,511),(979,508),(1150,504),(1205,503)]),
 'shoulder line':(14,[(560,297),(700,290),(850,284),(1000,279),(1200,274),(1400,271),(1550,269)],[(560,282),(700,277),(850,270),(1000,263),(1200,260),(1400,258),(1550,258)]),
 'low crease':(14,[(560,520),(700,511),(850,501),(970,494),(1150,483),(1250,476)],[(560,488),(700,478),(850,468),(970,461),(1150,450),(1250,444)]),
 'middle':(9,[(600,400),(800,400),(1000,398),(1150,392),(1250,388)],[(600,387),(800,386),(1000,384),(1150,378),(1250,375)]),
 'rear quarter':(4,[(1480,320),(1600,320)],[(1480,309),(1600,309)])}
for nm,(n,A,Bp) in LINES.items():
    for (a,b),(c,d) in zip(dn(A,n),dn(Bp,n)):
        h=hit('left',a,b)
        if h is None or h[1]>-.45:continue
        t=plane('left',c,d,1,h[1])
        if np.linalg.norm(t-h)<.12:add(h,t)
# roof and glass on the centre line
for a,b,c,d in [(830,69,830,72),(950,57,950,55),(1050,55,1050,50),(1150,58,1150,52),(1250,67,1250,63),(1373,99,1352,87),(1500,146,1490,134),(1645,208,1622,192),(765,88,775,91)]:
    c0,d0=rayo('left',a,b);add(c0-d0*c0[1]/d0[1],plane('left',c,d,1,0),'roof')
# nose lines: the bonnet's front edge goes to the line above grille and lamps ; the boot lip to the lip in the photos
import ffit
SF,_,_=ffit.front();TR=np.concatenate([SF.trace('f',ffit.T[k][0],14) for k in('gtop','qtop')]+[SF.trace('f',[(1069,1344),(1131,1331.5),(1138,1331)],8)]);TP=SF.P(abs(TR[:,0]),TR[:,1]);TP=TP[np.argsort(-TP[:,1])]
def tgt(y):y=np.clip(y,-TP[:,1].max()*-1 if 0 else 0,None);k=-TP[:,1];return np.array([np.interp(y,k,TP[:,0]),-y,np.interp(y,k,TP[:,2])])
for m,ty in [((-2.283,0,.687),0),((-2.282,-.033,.687),.03),((-2.277,-.09,.688),.066),((-2.269,-.111,.694),.11),((-2.26,-.149,.70),.16),((-2.245,-.231,.704),.231),((-2.226,-.338,.707),.338),((-2.207,-.423,.708),.42),((-2.191,-.447,.712),.45),((-2.163,-.486,.72),.488),((-2.133,-.525,.726),.525),((-2.093,-.571,.734),.572),((-2.052,-.611,.74),.612),((-2.004,-.656,.747),.66),((-1.943,-.705,.755),.71),((-1.883,-.749,.761),.75)]:
    q=tgt(ty);add(m,q);add((m[0]+.05,m[1],m[2]-.0+.025),q+[.05,0,.022])
for m,q in [((2.302,0,1.033),(2.256,0,1.097)),((2.298,-.107,1.033),(2.255,-.107,1.096)),((2.286,-.227,1.031),(2.25,-.227,1.094)),((2.272,-.317,1.028),(2.244,-.317,1.092)),((2.242,-.428,1.025),(2.228,-.43,1.088)),((2.216,-.496,1.02),(2.205,-.496,1.083)),((2.187,-.553,1.012),(2.172,-.545,1.079)),((2.15,-.604,1.008),(2.13,-.58,1.074)),((1.975,0,1.09),(1.905,0,1.128)),((1.963,-.231,1.088),(1.893,-.231,1.126)),((1.926,-.44,1.08),(1.857,-.46,1.120)),((2.138,0,1.06),(2.075,0,1.118)),((2.1,-.44,1.05),(2.05,-.45,1.108)),((2.018,-.604,1.028),(1.975,-.60,1.094))]:add(m,q)
# keep the wheels' surroundings and the floor where they are
for x in(-1.436,1.252):
    for y in(-.6,-.3):add((x,y,.33),(x,y,.33),'hub')
for x in(-1,0,1):add((x,0,.2),(x,0,.21),'floor')
S=np.array(S);D=np.array(D);y0=abs(S[:,1])<1e-6;S2=np.r_[S,S[~y0]*[1,-1,1]];D2=np.r_[D,D[~y0]*[1,-1,1]];D2[abs(S2[:,1])<1e-6,1]=0
f=RBFInterpolator(S2,D2,kernel='linear',smoothing=.05)
print('fit left over (mm): med %.1f max %.1f'%tuple(np.array([np.median(np.linalg.norm(f(S2)-D2,axis=1)),np.linalg.norm(f(S2)-D2,axis=1).max()])*1000))
seen=set()
for o in bpy.data.objects:
    if o.type!='MESH' or re.match(KEEP,o.name) or not len(o.data.vertices):continue
    if o.data.name in seen:continue
    if o.data.users>1:o.data=o.data.copy()
    n=len(o.data.vertices);W=np.array(o.matrix_world);co=np.empty(n*3);o.data.vertices.foreach_get('co',co);co=co.reshape(-1,3)@W[:3,:3].T+W[:3,3]
    if n>20000 and 'Stitch' in o.name:pass
    d=np.concatenate([f(co[i:i+20000]) for i in range(0,n,20000)]);co=co+d
    Wi=np.linalg.inv(W);co=co@Wi[:3,:3].T+Wi[:3,3];o.data.vertices.foreach_set('co',co.ravel());o.data.update()
np.savez('mk3/warp.npz',S=S2,D=D2)
bpy.ops.wm.save_as_mainfile(filepath='mk3/w.blend')
