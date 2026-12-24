# last pass over the outside, from the photo comparison: oct/car4.blend -> oct/car5.blend
import sys,os,math;sys.path.insert(0,'mk3')
from seam import *
from mathutils import Matrix
D0=os.getcwd()+'/';bpy.ops.wm.open_mainfile(filepath='oct/car4.blend');M_=bpy.data.materials;O_=bpy.data.objects
def mt(n,col,ro,metal=0,coat=0,tex=None):
    m=M_.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(*col,1);p['Roughness'].default_value=ro;p['Metallic'].default_value=metal;p['Coat Weight'].default_value=coat
    if tex:
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(D0+tex);t.image.pack();t.extension='EXTEND';m.node_tree.links.new(t.outputs[0],p['Base Color'])
    return m
def setm(o,m):
    o.data=o.data.copy() if o.data.users>1 else o.data;o.data.materials.clear();o.data.materials.append(m)
    for p in o.data.polygons:p.material_index=0
def add(n,V,F,m,smooth=True,uv=None):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]);me.materials.append(m)
    for p in me.polygons:p.use_smooth=smooth
    if uv is not None:
        l=me.uv_layers.new(name='u')
        for p in me.polygons:
            for li,vi in zip(p.loop_indices,p.vertices):l.data[li].uv=uv[vi]
    me.update();o=O_.new(n,me);bpy.context.scene.collection.objects.link(o);return o
def grid(n,R,m,wrap=False,ang=None):
    a,b=len(R),len(R[0]);F=[(i*b+j,i*b+(j+1)%b,(i+1)*b+(j+1)%b,(i+1)*b+j) for i in range(a-1) for j in range(b if wrap else b-1)]
    o=add(n,[p for r in R for p in r],F,m)
    if ang:
        o.data.set_sharp_from_angle(angle=math.radians(ang))
    return o
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
pick=lambda rx:[o for o in O_ if o.type=='MESH' and re.match(rx,o.name)]
# ---- ride height: the wheels sit 12 mm lower in the arches (Indian suspension); the ground follows in the scene
RIDE=.012
for o in pick(r'Wheel|Object_352|Object_36$|Object_38$'):o.matrix_world=Matrix.Translation((0,0,-RIDE))@o.matrix_world
# ---- glass that darkens and reflects like the real panes
def glass(n,tr,ior=1.52):
    m=M_.get(n) or M_.new(n);m.use_nodes=True;N,L=m.node_tree.nodes,m.node_tree.links;N.clear();out=N.new('ShaderNodeOutputMaterial');T=N.new('ShaderNodeBsdfTransparent');T.inputs[0].default_value=(*tr,1);G=N.new('ShaderNodeBsdfGlossy');G.inputs['Roughness'].default_value=0;G.inputs[0].default_value=(1,1,1,1);F=N.new('ShaderNodeFresnel');F.inputs[0].default_value=ior;M=N.new('ShaderNodeMixShader');ge=N.new('ShaderNodeNewGeometry');q=N.new('ShaderNodeMath');q.operation='MULTIPLY';iv=N.new('ShaderNodeMath');iv.operation='SUBTRACT';iv.inputs[0].default_value=1
    L.new(ge.outputs['Backfacing'],iv.inputs[1]);L.new(F.outputs[0],q.inputs[0]);L.new(iv.outputs[0],q.inputs[1]);L.new(q.outputs[0],M.inputs[0]);L.new(T.outputs[0],M.inputs[1]);L.new(G.outputs[0],M.inputs[2]);L.new(M.outputs[0],out.inputs[0]);return m
glass('Tint',(.60,.67,.63));gf=glass('Tint front',(.80,.86,.82));gr=glass('Tint rear',(.27,.31,.29),1.36)
for o in pick('Y_glass05'):setm(o,gf)
import cv2
# nothing from the cabin may touch the pane
g_=pick('Hatch_Y_glass03')[0];gb=BVHTree.FromPolygons([Vector(v) for v in co(g_)],[tuple(p.vertices) for p in g_.data.polygons]);nn=np.array([.36219065,0,.93210404])
for o in pick('Hatch_trim|Shelf_'):
    c=co(o);k=0
    for i,v in enumerate(c):
        if v[2]<.95:continue
        h=gb.ray_cast(Vector(v+nn*.3),Vector(-nn))
        if h[0] is None:continue
        d=.3-h[3]
        if d>-.014:c[i]=v-nn*(d+.014);k+=1
    if k:o.data=o.data.copy() if o.data.users>1 else o.data;o.matrix_world=Matrix.Identity(4);o.data.vertices.foreach_set('co',c.ravel());o.data.update();print(o.name,'pushed under the glass',k)
o=pick('Hatch_Y_glass03')[0];c=co(o);d_=np.array([.93210404,0,-.36219065]);o0=np.array([1.09,0,1.4043]);sx,sy=1.4,.95;K=1500
al=(c-o0)@d_+.06;uv=np.c_[(c[:,1]+.7)/sx,1-al/sy]
# opening drawn in the plane of the glass: metres across, metres down the slope
T=lambda y:.192-.028*(y/.5)**2;Bt=lambda y:.866-.052*(y/.5)**2
yt,yb_=.492,.556
poly=[(y,T(y)) for y in np.linspace(-yt,yt,60)]+[(yt+(yb_-yt)*math.sin(t*math.pi/2),T(yt)+(Bt(yb_)-T(yt))*t) for t in np.linspace(.02,.98,40)]+[(y,Bt(y)) for y in np.linspace(yb_,-yb_,60)]+[(-(yt+(yb_-yt)*math.sin(t*math.pi/2)),T(yt)+(Bt(yb_)-T(yt))*t) for t in np.linspace(.98,.02,40)]
im=np.zeros((int(sy*K),int(sx*K)),np.uint8);cv2.fillPoly(im,[np.array([((y+.7)*K,s*K) for y,s in poly],np.int32)],255);r=int(.055*K)*2+1;k_=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r));op=cv2.morphologyEx(im,cv2.MORPH_OPEN,k_)
dist=cv2.distanceTransform(op,cv2.DIST_L2,5)/K;mask=np.where(op>0,0,255).astype(np.uint8)
mask=np.maximum(mask,np.where(op>0,np.clip(1-dist/.010,0,1)**1.5*255,0).astype(np.uint8))   # soft inner edge
for s in np.arange(.30,.80,.031):                 # heater lines
    P_=np.array([((y+.7)*K,(s-.03*(y/.5)**2)*K) for y in np.linspace(-.48,.48,60)],np.int32);t=np.zeros_like(mask);cv2.polylines(t,[P_],False,70,1,cv2.LINE_AA);mask=np.maximum(mask,np.where(op>0,t,0).astype(np.uint8))
cv2.imwrite('mk3/art/rearmask.png',mask)
N,L=gr.node_tree.nodes,gr.node_tree.links;out=next(n for n in N if n.type=='OUTPUT_MATERIAL');src=out.inputs[0].links[0].from_socket;ti=N.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(D0+'mk3/art/rearmask.png');ti.image.colorspace_settings.name='Non-Color';ti.image.pack();ti.extension='EXTEND';bk=N.new('ShaderNodeBsdfPrincipled');bk.inputs['Base Color'].default_value=(.003,.003,.0035,1);bk.inputs['Roughness'].default_value=.02;bk.inputs['IOR'].default_value=1.36;mx=N.new('ShaderNodeMixShader');L.new(ti.outputs[0],mx.inputs[0]);L.new(src,mx.inputs[1]);L.new(bk.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],out.inputs[0])
F=[tuple(p.vertices) for p in o.data.polygons];W4=o.matrix_world.copy();O_.remove(o);[O_.remove(x) for x in pick('Hatch_Y_plastic22')];add('Hatch_Y_glass03',c,F,gr,uv=uv)
PB=mt('pillar black',(.005,.005,.006),.14)
for o in pick('Y_plastic06'):setm(o,PB)
# ---- nose: dark holes behind the honeycomb, softer fog reflector
for o in pick('C_gum_21'):setm(o,mt('grille deep',(.004,.004,.004),.9))
for o in pick('C_gum_20'):setm(o,mt('grille comb',(.030,.030,.031),.38))
for o in pick('C_sub0113[2]|C_sub02133'):
    p=o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(.022,.022,.024,1);p['Roughness'].default_value=.26
p=M_['fog bowl'].node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(.62,.62,.61,1);p['Roughness'].default_value=.16;p['Metallic'].default_value=1
# ---- tail lamps: brighter light guide, and the clear window as it really looks
for n,c,e in(('tail red',(.52,.008,.010),.05),('tail strip',(.95,.03,.02),.32)):
    p=M_[n].node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(*c,1);p['Emission Color'].default_value=(*c,1);p['Emission Strength'].default_value=e
for o in pick('C_chrome_01|C_chrome_11|C_chrome_12|C_glass_01'):bpy.data.objects.remove(o)
TW=mt('tail window',(1,1,1),.22,.35,tex='mk3/art/tailwin.png')
o=pick('C_glass_02')[0];c=co(o);F=[tuple(p.vertices) for p in o.data.polygons]
for s in(-1,1):
    k=c[:,1]*s>0;q=c[k];y=abs(q[:,1]);yb=np.linspace(y.min(),y.max(),14);tz=np.array([q[abs(y-a)<.012][:,2].max() for a in yb]);kt=np.polyfit(yb[1:-1],tz[1:-1],1)
    ix=-np.ones(len(c),int);ix[k]=np.arange(k.sum());V=q-[.011,0,0];V[:,1]-=s*.001
    uv=[((a-y.min())/(y.max()-y.min()),1-np.clip((np.polyval(kt,a)-z)/.088,0,1)) for a,z in zip(y,q[:,2])]
    add(f'Tail_window_{s}',V,[tuple(ix[list(f)]) for f in F if all(k[i] for i in f)],TW,uv=uv)
for o in pick('C_black_106'):setm(o,M_['rear reflex'])
# ---- boot lip, right across the lid to its shut lines
S=Scene(r'^(?!Hatch_skin)');LP=.600;fit=np.linspace(-.590,.590,80);cr=[]
for y in fit:
    pr=np.array([(z,h[1][0]) for z in np.arange(1.0,1.14,.002) for h in[S.hit((3.2,y,z),(-1,0,0))] if h]);j=(pr[:,1]+1.6*pr[:,0]).argmax();cr.append((pr[j,1],pr[j,0]))
cr=np.array(cr);P=lambda y:np.stack([np.asarray(y)**i for i in(0,2,4,6)],-1);ok=abs(fit)<.55
for _ in range(6):
    kx,kz=[np.linalg.lstsq(P(fit[ok]),cr[ok,i],rcond=None)[0] for i in(0,1)];er=abs(cr-np.c_[P(fit)@kx,P(fit)@kz]).max(1);ok=er<max(.0025,1.5*np.median(er[ok]))
print('lip fit off mm',(1000*er[ok]).max().round(1),'points kept',ok.sum(),'widest',abs(fit[ok]).max().round(3));rows=[]
for y in np.linspace(-LP,LP,111):
    X,Z=float(P(y)@kx),float(P(y)@kz);e=float(sm((LP+.001-abs(y))/.010));h=S.hit((X-.050,y,1.5),(0,0,-1));zt=h[1][2] if h else Z+.008;g=S.hit((3.2,y,Z-.020),(-1,0,0));xb=g[1][0] if g else X
    rows.append([(a,y,b) for a,b in((X-.050,zt-.0008),(X-.034,zt+(Z-zt)*.32+.0012*e),(X-.016,zt+(Z-zt)*.68+.0035*e),(X+.002*e,Z+.0050*e),(X+.0085*e,Z+.0042*e),(X+.0110*e,Z+.0015*e),(X+.0105*e,Z-.0070*e),(X+.0080*e,Z-.0095*e),(xb-.002,Z-.0130*e-.001))])
W=M_['Pearl ivory'];[O_.remove(o) for o in pick('Hatch_lip')];grid('Hatch_lip',rows,W,ang=50)
# ---- mudflaps: one curved sheet that starts as a lip on the arch and opens out below the bumper
S=Scene(r'^$|Cab|Tint|Mudflap|Wheel|Object_352');[O_.remove(o) for o in pick('Mudflap')];FL=M_['mudflap'];p=FL.node_tree.nodes['Principled BSDF'].inputs;p['Base Color'].default_value=(.013,.013,.0135,1);p['Roughness'].default_value=.55
for i,(h,s) in enumerate(((-1.436,-1),(-1.436,1),(1.252,-1),(1.252,1))):
    rear=h>0;zt,zb,wd=(.40,.105,.200) if rear else (.36,.150,.135);zz=np.linspace(zt,zb-.02,40);yb=[]
    for z in zz:
        q=[S.hit((h+dx,s*1.3,max(z,.30)),(0,-s,0)) for dx in(.385,.395,.405)];q=[abs(k[1][1]) for k in q if k and abs(k[1][1])>.78];yb.append(max(q) if q else np.nan)
    yb=np.array(yb);g=np.isfinite(yb);yb=np.interp(-zz,-zz[g],yb[g]);yb=np.convolve(np.pad(yb,4,mode='edge'),np.ones(9)/9,'valid');yo=lambda z:float(np.interp(-z,-zz,yb))
    RR=.381 if rear else .366;ns,nt=22,34;fr=[];bk=[]
    for t in np.linspace(0,1,nt):
        a=[];b=[]
        for u in np.linspace(0,1,ns):
            w0=wd*u;r_=.060;zl=zb+(r_-math.sqrt(max(r_**2-max(r_-w0,0)**2,0)))+(.045 if rear else .030)*u**1.4     # rounded outer corner, edge rising inwards
            z=zt+(zl-zt)*t;w=.03+(wd-.03)*float(sm((zt-z)/.16));y=yo(z)-(.007*(1-float(sm((.27-z)/.08))) if rear else .016)-w*u
            x=h+(math.sqrt(max(RR**2-(z-.33)**2,0)) if z>.33 else RR+((.33-z)*.10+.35*(max(.33-z,0))**2)*rear)+(.030 if rear else .006)*math.exp(-w0/.018)*float(sm((.33-z)/.10))
            a.append((x,s*y,z));b.append((x+.0055,s*(y-.0008),z))
        fr.append(a);bk.append(b)
    R=[fr[j]+bk[j][::-1] for j in range(nt)];o=grid(f'Mudflap{i}',R,FL,wrap=True,ang=50)
    b=len(R[0]);V=[p for p in R[-1]];add(f'Mudflap{i}e',V,[(j,j+1,b-2-j,b-1-j) for j in range(ns-1)],FL)
# ---- plates: rounded corners, thin embossed border, hologram and IND at the left, TREADMARK in the plate lettering in place of a number
WH=mt('plate white',(.86,.865,.86),.30,coat=.2);IK=mt('plate line',(.012,.012,.013),.4);BL=mt('plate ind',(.02,.05,.22),.4);HO=mt('plate mark',(.62,.64,.66),.16,1);FRM=mt('plate rim',(.42,.43,.44),.3,.6)
STR=mt('plate strip',(0,0,0),.3,coat=.2,tex='mk3/art/strip.png')
def rr(w,h,r,n=8):
    P=[]
    for cx,cy,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):P+=[(cx+r*math.cos(math.radians(a+90*k/n)),cy+r*math.sin(math.radians(a+90*k/n))) for k in range(n+1)]
    return P
for t in('Plate_front','Hatch_Plate_rear'):
    fo=O_[t+'_frame'];B=fo.matrix_world.copy();O_.remove(fo);O_.remove(O_[t])
    def slab(n,w,h,r,z0,z1,m,bev=.0008):
        A,C=rr(w,h,r),rr(w-2*bev,h-2*bev,max(r-bev,.0005));k=len(A);V=[(x,y,z0) for x,y in A]+[(x,y,z1-bev) for x,y in A]+[(x,y,z1) for x,y in C];o=add(n,V,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[(k+i,k+(i+1)%k,2*k+(i+1)%k,2*k+i) for i in range(k)]+[tuple(range(2*k,3*k))],m,smooth=False);o.matrix_world=B;return o
    slab(t+'_rim',.508,.120,.014,-.004,.0035,FRM);slab(t,.500,.112,.012,0,.0052,WH)
    A,C=rr(.490,.102,.009),rr(.4852,.0972,.0066);k=len(A);o=add(t+'_line',[(x,y,.0056) for x,y in A]+[(x,y,.0056) for x,y in C],[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],IK,smooth=False);o.matrix_world=B
    slab(t+'_mark',.020,.020,.0022,.005,.0056,HO,.0002).matrix_world=B@Matrix.Translation((-.2205,.024,0))
    def txt(n,s,size,w,x,y,m,ex=.0002,xs=1):
        cu=bpy.data.curves.new(n,'FONT');cu.body=s;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=ex;cu.font=fo_;cu.materials.append(m);q=O_.new(n,cu);bpy.context.scene.collection.objects.link(q);bpy.context.view_layer.update();k=w/q.dimensions.x;q.matrix_world=B@Matrix.Translation((x,y,.0056))@Matrix.Diagonal((k,k*xs,1,1));return q
    old=O_['Hatch_Plate_text_rear' if 'Hatch' in t else 'Plate_text_front'];fo_=old.data.font;O_.remove(old)
    txt(t+'_ind','IND',.02,.0245,-.2205,-.004,BL);txt(t+'_text','TREADMARK',.08,.408,.0205,0,IK,.0006)
bpy.ops.wm.save_as_mainfile(filepath='oct/car5.blend');print('ok')
