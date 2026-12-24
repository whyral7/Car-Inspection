import json,struct,re,collections
f=open('m800.glb','rb');f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));bl,_=struct.unpack('<II',f.read(8));off=f.tell()
A=j['accessors'];N=j['nodes'];M=j['meshes']
tris=lambda m:sum(A[p['indices'] if 'indices' in p else p['attributes']['POSITION']]['count']//3 for p in M[m]['primitives'])
par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def path(i):
    r=[]
    while i is not None: r.append(N[i].get('name',''));i=par.get(i)
    return r[::-1]
if __name__=='__main__':
    print([N[i].get('name') for i in j['scenes'][0]['nodes']])
    c=collections.Counter()
    for i,x in enumerate(N):
        if 'mesh' in x: c['/'.join(path(i)[1:3])]+=tris(x['mesh'])
    print(c.most_common(70)); print([ '/'.join(path(i)[-3:]) for i,x in enumerate(N) if re.search('emblem|badge|registration|number|plate|logo|suzuki|maruti|S mark',x.get('name',''),re.I)][:60])
    print(A[M[0]['primitives'][0]['attributes']['POSITION']], len(j.get('animations',[])))
