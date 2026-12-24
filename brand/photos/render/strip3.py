import sys,re,math
exec(open('strip.py').read())
import array
opens=sys.argv[1].split(',') if sys.argv[1] else []
def rd(a):
    x=A[a];b=j['bufferViews'][x['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[x['type']]
    f.seek(off+b.get('byteOffset',0)+x.get('byteOffset',0));d=array.array('f',f.read(4*n*x['count']));return [list(d[q*n:q*n+n]) for q in range(x['count'])]
for a in j['animations']:
    if a['name'] in opens:
        for c in a['channels']:
            v=rd(a['samplers'][c['sampler']]['output']);nd=N[c['target']['node']];base=v[0]
            best=max(v,key=lambda q:sum((q[z]-base[z])**2 for z in range(len(q))))
            print(a['name'],nd['name'],c['target']['path'],[round(z,3) for z in best]);nd.pop('matrix',None);nd[c['target']['path']]=best
drop=re.compile(r'REAR_SUSPENSION|Filler neck|Badge|_MARUTI_|_SUZUKI_|Steering_MARUTI|KL_13_R|Emblem|Suzuki S|Exhaust system|S_badge',re.I)
keep=set();t=0
for i,x in enumerate(N):
    if 'mesh' in x:
        p='/'.join(path(i)[1:])
        if drop.search(p):x.pop('mesh');continue
        a=A[M[x['mesh']]['primitives'][0]['attributes']['POSITION']]
        if max(a['max'][k]-a['min'][k] for k in range(3))<2.5:x.pop('mesh');continue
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
o=open(sys.argv[2],'wb');o.write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(out)));o.write(struct.pack('<II',len(js),0x4E4F534A)+js);o.write(struct.pack('<II',len(out),0x004E4942)+out);print(o.tell()/1e6,'MB')
