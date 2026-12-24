import bpy,os,sys,math,random,re,json
from mathutils import Vector
D=os.getcwd()+'/'
o=dict(cam=(-6.6,-7.2,1.35),at=(-.1,.1,1.15),lens=62,w=900,h=1200,spp=48,out='t.png',wall='#d9d2c4',paint=None,az=-138,el=30,f=4.0,sun=4.2,exp=0,shadow=1,shift=0,scale=1)
o.update(json.loads(sys.argv[-1]))
bpy.ops.wm.open_mainfile(filepath=D+o.get('blend','car.blend'));sc=bpy.context.scene;CAR=list(bpy.data.objects)
def lin(h):
    h=h.lstrip('#');return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in(0,2,4)))+(1,)
def mat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;return m,m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def noise(N,L,sc_,det=8,ro=.6,co=None):
    t=N.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=sc_;t.inputs['Detail'].default_value=det;t.inputs['Roughness'].default_value=ro
    if co:L.new(co,t.inputs['Vector'])
    return t.outputs[0]
def ramp(N,L,i,stops):
    r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(stops):e.new(.5)
    for x,(p,c) in zip(e,stops):x.position=p;x.color=c
    L.new(i,r.inputs[0]);return r.outputs[0]
def mix(N,L,f,a,b,mode='MIX'):
    m=N.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type=mode
    fs=[s for s in m.inputs if s.name=='Factor' and s.type=='VALUE'][0];A,B=[s for s in m.inputs if s.type=='RGBA']
    if isinstance(f,float):fs.default_value=f
    else:L.new(f,fs)
    for s,v in((A,a),(B,b)):
        if isinstance(v,tuple):s.default_value=v
        else:L.new(v,s)
    return [s for s in m.outputs if s.type=='RGBA'][0]
def bump(N,L,B,hs):
    prev=None
    for h,st,d in hs:
        b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=st;b.inputs['Distance'].default_value=d;L.new(h,b.inputs['Height'])
        if prev:L.new(prev,b.inputs['Normal'])
        prev=b.outputs[0]
    L.new(prev,B.inputs['Normal'])
g=lambda v:(v,v,v,1)
# ---------- plaster
m,N,L,B=mat('plaster');co=N.new('ShaderNodeTexCoord').outputs['Object'];w=lin(o['wall']);k=lambda f:tuple(c*f for c in w[:3])+(1,)
sp=N.new('ShaderNodeSeparateXYZ');L.new(co,sp.inputs[0])
mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(3.2,1,.22);L.new(co,mp.inputs[0])
base=mix(N,L,ramp(N,L,noise(N,L,.7,10,.65,co),[(.3,g(0)),(.72,g(1))]),k(.86),k(1.05))
base=mix(N,L,ramp(N,L,noise(N,L,2.2,9,.6,mp.outputs[0]),[(.52,g(0)),(.8,g(.35))]),base,k(.55),'MIX')
lowf=N.new('ShaderNodeMapRange');L.new(sp.outputs[2],lowf.inputs[0]);[setattr(lowf.inputs[i],'default_value',v) for i,v in((1,0),(2,.75),(3,.55),(4,0))]
n=N.new('ShaderNodeMath');n.operation='MULTIPLY';L.new(lowf.outputs[0],n.inputs[0]);L.new(noise(N,L,3,8,.7,co),n.inputs[1])
base=mix(N,L,n.outputs[0],base,(.16,.125,.09,1))

if o.get('mural'):
    tx=N.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(D+o['mural']);tx.extension='CLIP';cb=N.new('ShaderNodeCombineXYZ')
    for ax,(a_,b_) in enumerate(((6,14),(0,8))):
        q=N.new('ShaderNodeMapRange');L.new(sp.outputs[0 if ax==0 else 2],q.inputs[0]);[setattr(q.inputs[i],'default_value',v) for i,v in((1,-a_+o.get('mdx',0)*(ax==0)+o.get('mdz',0)*(ax==1)),(2,b_-a_+o.get('mdx',0)*(ax==0)+o.get('mdz',0)*(ax==1)),(3,0),(4,1))]
        ad=N.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';L.new(noise(N,L,18,6,.7,co),ad.inputs[0]);ad.inputs[1].default_value=.0025;L.new(q.outputs[0],ad.inputs[2]);L.new(ad.outputs[0],cb.inputs[ax])
    L.new(cb.outputs[0],tx.inputs[0])
    wear=ramp(N,L,noise(N,L,3.5,13,.72,co),[(.28,g(.84)),(.66,g(.97))]);mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';L.new(wear,mu.inputs[0]);L.new(tx.outputs[1],mu.inputs[1])
    base=mix(N,L,mu.outputs[0],base,tx.outputs[0])
L.new(base,B.inputs['Base Color']);B.inputs['Roughness'].default_value=.92;bump(N,L,B,[(noise(N,L,2.5,6,.55,co),.35,.03),(noise(N,L,55,6,.6,co),.35,.004)])
bpy.ops.mesh.primitive_cube_add(size=1,location=(3,2.0,7));W=bpy.context.object;W.scale=(30,.25,14);bpy.ops.object.transform_apply(scale=True,location=True);W.data.materials.append(m)
# ---------- concrete ground, with joints and dust gathered at the wall
m,N,L,B=mat('ground');co=N.new('ShaderNodeTexCoord').outputs['Object']
c=mix(N,L,ramp(N,L,noise(N,L,1.1,12,.68,co),[(.32,g(0)),(.7,g(1))]),(.15,.135,.115,1),(.33,.30,.26,1))
c=mix(N,L,ramp(N,L,noise(N,L,.45,5,.6,co),[(.55,g(0)),(.68,g(.55))]),c,(.055,.05,.045,1))
c=mix(N,L,ramp(N,L,noise(N,L,140,3,.6,co),[(.35,g(.3)),(.6,g(0))]),c,(.06,.055,.05,1))
br=N.new('ShaderNodeTexBrick');br.offset=0;L.new(co,br.inputs['Vector'])
for a,v in(('Scale',1),('Mortar Size',.006),('Brick Width',2.4),('Row Height',2.4),('Mortar Smooth',.4)):br.inputs[a].default_value=v
fac=br.outputs[1];c=mix(N,L,fac,c,(.035,.03,.025,1))
L.new(c,B.inputs['Base Color']);L.new(ramp(N,L,noise(N,L,1.1,12,.68,co),[(.3,g(.62)),(.7,g(.95))]),B.inputs['Roughness'])
inv=N.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;L.new(fac,inv.inputs[1])
bump(N,L,B,[(noise(N,L,5,10,.6,co),.4,.012),(noise(N,L,160,4,.7,co),.5,.003),(inv.outputs[0],.6,.01)])
bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-o.get('ride',.012)));bpy.context.object.data.materials.append(m)
# ---------- leaves: a tree out of frame (only its shadow and reflection show), and litter on the ground
random.seed(4);R=random
def leaves(name,pts,size,col):
    v=[];f=[]
    for p in pts:
        a=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,.6))).normalized();b=a.cross(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized();s=size*R.uniform(.6,1.3);i=len(v);P=Vector(p)
        v+=[P-a*s,P-a*s*.2+b*s*.42,P+a*s,P-a*s*.2-b*s*.42];f.append((i,i+1,i+2,i+3))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);x=bpy.data.objects.new(name,me);sc.collection.objects.link(x)
    m,N,L,B=mat(name);B.inputs['Base Color'].default_value=col;B.inputs['Roughness'].default_value=.5;B.inputs['Transmission Weight'].default_value=0;me.materials.append(m);return x
az=math.radians(o['az']);el=math.radians(o['el']);sd=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))
if o['shadow']:
    pts=[]
    def along(tx,tz,dist):return Vector((tx,1.85,tz))+sd*dist
    for (tx,tz,d,r,n_) in((3.1,3.6,9,1.25,2600),(4.6,2.2,9.5,1.1,2300),(1.5,4.9,10,1.0,1700),(-2.6,5.6,11,1.1,1500),(5.6,4.6,9,1.5,3000),(-.6,6.2,11,1.2,1700),(-4.6,4.3,11,.7,600)):
        cc=along(tx,tz,d);twigs=[cc+Vector([R.gauss(0,r*.5) for _ in range(3)]) for _ in range(n_//45)]
        for t in twigs:
            for _ in range(45):pts.append(t+Vector([R.gauss(0,.13) for _ in range(3)]))
    x=leaves('tree',pts,.062,(.035,.09,.02,1));x.visible_camera=False
lit=[(R.uniform(-5,6),1.85-abs(R.gauss(0,.35)) if R.random()<.75 else R.uniform(-4,1.8),.008) for _ in range(150)]
x=leaves('litter',lit,.032,(.22,.12,.04,1));x.scale=(1,1,.18);x.location.z=.006-o.get('ride',.012)
# ---------- light: a real street for reflections and sky light, plus its sun
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;N=wd.node_tree.nodes;L=wd.node_tree.links;bg=N['Background']
tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,math.radians(-35.9-o['az']));env=N.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(D+'hdri/san_giuseppe_bridge_2k.hdr')
L.new(tc.outputs['Generated'],mp.inputs[0]);L.new(mp.outputs[0],env.inputs[0]);hs=N.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=.6;L.new(env.outputs[0],hs.inputs['Color']);cl=mix(N,L,1.0,hs.outputs[0],g(6),'DARKEN');L.new(cl,bg.inputs[0]);bg.inputs[1].default_value=o.get('sky',.9)
ld=bpy.data.lights.new('sun','SUN');ld.energy=o['sun'];ld.angle=math.radians(.6);ld.color=(1,.88,.72);lo=bpy.data.objects.new('sun',ld);sc.collection.objects.link(lo);lo.rotation_euler=sd.to_track_quat('Z','Y').to_euler()
# ---------- car finish
for mm in bpy.data.materials:
    if not mm.use_nodes:continue
    p=next((x for x in mm.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
    if not p:continue
    if mm.name=='Pearl ivory':
        N,L=mm.node_tree.nodes,mm.node_tree.links;ge=N.new('ShaderNodeNewGeometry').outputs['Position'];s=N.new('ShaderNodeSeparateXYZ');L.new(ge,s.inputs[0])
        col=lin(o['paint']) if o['paint'] else tuple(p.inputs['Base Color'].default_value)
        mr=N.new('ShaderNodeMapRange');L.new(s.outputs[2],mr.inputs[0]);[setattr(mr.inputs[i],'default_value',v) for i,v in((1,.15),(2,.7),(3,o.get('dirt',.30)),(4,.0))]
        q=N.new('ShaderNodeMath');q.operation='MULTIPLY';L.new(mr.outputs[0],q.inputs[0]);L.new(noise(N,L,6,9,.7,ge),q.inputs[1])
        pc=mix(N,L,q.outputs[0],col,(.27,.21,.15,1))
        if o.get('valance',1):
            # the lower corners of the rear bumper are bare black plastic, not paint (in the car's own coordinates)
            ss=N.new('ShaderNodeSeparateXYZ');L.new(N.new('ShaderNodeTexCoord').outputs['Object'],ss.inputs[0])
            def ma(op,a,b):
                k=N.new('ShaderNodeMath');k.operation=op
                for i,v in enumerate((a,b)):
                    if isinstance(v,(int,float)):k.inputs[i].default_value=v
                    else:L.new(v,k.inputs[i])
                return k.outputs[0]
            lim=ma('SUBTRACT',.353,ma('MAXIMUM',0.0,ma('MULTIPLY',ma('SUBTRACT',2.14,ss.outputs[0]),.9)));vm=ma('LESS_THAN',ss.outputs[2],lim)
            pc=mix(N,L,vm,pc,(.018,.018,.019,1));L.new(ma('SUBTRACT',1.0,vm),p.inputs['Coat Weight'])
        L.new(pc,p.inputs['Base Color']);p.inputs['Metallic'].default_value=o.get('metal',.18);p.inputs['Coat Weight'].default_value=1;p.inputs['Coat Roughness'].default_value=.012;p.inputs['Roughness'].default_value=.30
        b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.02;b.inputs['Distance'].default_value=.0008;L.new(noise(N,L,320,2,.5,ge),b.inputs['Height']);L.new(b.outputs[0],p.inputs['Coat Normal'])
    if mm.name=='Tint-old':
        N,L=mm.node_tree.nodes,mm.node_tree.links;out=next(x for x in N if x.type=='OUTPUT_MATERIAL');T=N.new('ShaderNodeBsdfTransparent');T.inputs[0].default_value=(.86,.9,.88,1);G=N.new('ShaderNodeBsdfAnisotropic');G.inputs['Roughness'].default_value=.0;G.inputs[0].default_value=(1,1,1,1);F=N.new('ShaderNodeFresnel');F.inputs[0].default_value=1.45;M=N.new('ShaderNodeMixShader');ge=N.new('ShaderNodeNewGeometry');q=N.new('ShaderNodeMath');q.operation='MULTIPLY';iv=N.new('ShaderNodeMath');iv.operation='SUBTRACT';iv.inputs[0].default_value=1;L.new(ge.outputs['Backfacing'],iv.inputs[1]);L.new(F.outputs[0],q.inputs[0]);L.new(iv.outputs[0],q.inputs[1]);L.new(q.outputs[0],M.inputs[0]);L.new(T.outputs[0],M.inputs[1]);L.new(G.outputs[0],M.inputs[2]);L.new(M.outputs[0],out.inputs[0])
# number plate
try:
    ft=bpy.data.fonts.load(D+'cars/plate.ttf')
except Exception:ft=None
for x,r in(o['plates'] if 'plates' in o else ((-1.6605,-90),(1.6365,90))):
    cu=bpy.data.curves.new('p','FONT');cu.body='MH 12 AB 1234';cu.size=.092;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0012
    if ft:cu.font=ft
    t=bpy.data.objects.new('p',cu);sc.collection.objects.link(t);CAR.append(t);t.location=(x,0,o.get('pz_',.362));t.rotation_euler=(math.radians(90),0,math.radians(r));m,N,L,B=mat('pt');B.inputs['Base Color'].default_value=(.01,.01,.01,1);cu.materials.append(m)
    bpy.context.view_layer.update();t.scale=[.42/t.dimensions.x]*2+[1]
for x in CAR:
    if o.get('hide') and re.search(o['hide'],x.name,re.I):x.hide_render=True
if o.get('extra'):exec(open(D+o['extra']).read())
# ---------- camera
if o.get('turn'):
    from mathutils import Matrix
    bpy.context.view_layer.update();Z=Matrix.Rotation(math.pi,4,'Z')
    for x in CAR:
        if x.parent is None:x.matrix_world=Z@x.matrix_world
cd=bpy.data.cameras.new('c');cd.lens=o['lens'];cd.sensor_fit='HORIZONTAL';cd.shift_y=o['shift'];ca=bpy.data.objects.new('c',cd);sc.collection.objects.link(ca);sc.camera=ca;ca.location=o['cam'];d=Vector(o['at'])-ca.location;ca.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
cd.dof.use_dof=True;cd.dof.focus_distance=o.get('focus') or (Vector((-1.2,-.7,.7))-ca.location).length;cd.dof.aperture_fstop=o['f']
r=sc.render;r.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=o['spp'];sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.02;sc.cycles.use_denoising=True;sc.cycles.max_bounces=8;sc.cycles.sample_clamp_indirect=6;sc.cycles.caustics_reflective=False;sc.cycles.caustics_refractive=False
r.resolution_x=o['w'];r.resolution_y=o['h'];r.resolution_percentage=100;r.threads_mode='FIXED';r.threads=int(__import__('os').environ.get('OMP_NUM_THREADS',4))
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=o['exp']
r.image_settings.file_format='PNG';r.filepath=D+o['out'];bpy.ops.render.render(write_still=True)
