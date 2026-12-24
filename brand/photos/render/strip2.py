import sys;sys.path.insert(0,'..')
from strip import *
drop=re.compile(r'Engine bay|TRANSMISSION|FUEL_AND|STEERING_SYS|ELECTRICAL|SUSPENSION|BRAKING|Filler neck|Badge|_MARUTI_|_SUZUKI_|KL_13_R|Emblem|emblem|Suzuki S|screw|fastener|bolt|weld|Hardware_Hinge|Firewall',re.I)
print(sorted({re.sub(r'_\d+$','',N[i].get('name','')) for i,x in enumerate(N) if 'mesh' in x and 'Grille assembly' in path(i)}))
keep=set();t=0
for i,x in enumerate(N):
    if 'mesh' in x:
        p='/'.join(path(i)[1:])
        if drop.search(p): x.pop('mesh');continue
        a=A[M[x['mesh']]['primitives'][0]['attributes']['POSITION']]
        if max(a['max'][k]-a['min'][k] for k in range(3))<14 : x.pop('mesh');continue
        keep.add(x['mesh']);t+=tris(x['mesh'])
print(len(keep),t)
mm={m:i for i,m in enumerate(sorted(keep))}
j['meshes']=[M[m] for m in sorted(keep)]
for x in N:
    if 'mesh' in x:x['mesh']=mm[x['mesh']]
am={};na=[];nb=[];out=bytearray();bm={}
def acc(a):
    if a in am:return am[a]
    x=dict(A[a]);v=x.get('bufferView')
    if v is not None:
        if v not in bm:
            b=dict(j['bufferViews'][v]);f.seek(off+b.get('byteOffset',0));d=f.read(b['byteLength']);b['byteOffset']=len(out);out.extend(d);out.extend(b'\0'*(-len(out)%4));bm[v]=len(nb);nb.append(b)
        x['bufferView']=bm[v]
    am[a]=len(na);na.append(x);return am[a]
for m in j['meshes']:
    for p in m['primitives']:
        p['attributes']={k:acc(v) for k,v in p['attributes'].items() if k in('POSITION','NORMAL')}
        if 'indices' in p:p['indices']=acc(p['indices'])
j['accessors']=na;j['bufferViews']=nb;j['buffers']=[{'byteLength':len(out)}];j.pop('animations',None);j.pop('images',None);j.pop('textures',None);j.pop('samplers',None)
for m in j['materials']:
    for k in('normalTexture','occlusionTexture','emissiveTexture'):m.pop(k,None)
    for k in('baseColorTexture','metallicRoughnessTexture'):m.get('pbrMetallicRoughness',{}).pop(k,None)
    m.pop('extensions',None)
js=json.dumps(j).encode();js+=b' '*(-len(js)%4)
o=open('m800s.glb','wb');o.write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(out)));o.write(struct.pack('<II',len(js),0x4E4F534A)+js);o.write(struct.pack('<II',len(out),0x004E4942)+out);print(o.tell()/1e6,'MB')
