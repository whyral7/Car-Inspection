# bring the 2019 model into my car space: metres, front at -x, wheels on the same centres
import bpy,numpy as np
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='ref/tsi/fix.gltf')
M=[o for o in bpy.data.objects if o.type=='MESH']
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
C={o.name:co(o) for o in M}
T=np.concatenate([C[o.name] for o in M if any(s.material and s.material.name=='tyre' for s in o.material_slots)]);print('tyre box',T.min(0),T.max(0))
f=T[T[:,1]<0];r=T[T[:,1]>0];cy=lambda q:(q[:,1].min()+q[:,1].max())/2
a,b=cy(f),cy(r);k=(1.252+1.436)/(b-a);print('axles',a,b,'scale',k,'tyre radius',(T[:,2].max()-T[:,2].min())/2*k)
import sys
L=np.concatenate([C[o.name] for o in M if any(s.material and s.material.name=='mirror' for s in o.material_slots)]) if 'mirror' in bpy.data.materials else None;print('mirror glass y',L[:,1].min()*k,L[:,1].max()*k)
# grille end = more narrow detail; decide by the steering wheel later
sg=1 if abs(L[:,1].mean()-a)<abs(L[:,1].mean()-b) else -1;print('front is at',-sg,'y')
R=Matrix(((0,sg*k,0,0),(-sg*k,0,0,0),(0,0,k,0),(0,0,0,1)));off=(-1.436-sg*k*(a if sg>0 else b));Tm=Matrix.Translation((off,0,-T[:,2].min()*k))
for o in M:
    w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy() if o.data.users>1 else o.data;o.data.transform(Tm@R@w);o.matrix_world=Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.type!='MESH':bpy.data.objects.remove(o)
for o in M:
    c=co(o);print('%-34s %6d %-16s %s %s'%(o.name[:34],len(c),o.material_slots[0].material.name if o.material_slots else '-',c.min(0).round(2),c.max(0).round(2)))
bpy.ops.wm.save_as_mainfile(filepath='mk3/tsi.blend')
