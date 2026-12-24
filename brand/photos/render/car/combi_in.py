# bring the 2019 model into my car space: metres, front at -x, wheels on the same centres
import bpy,numpy as np
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='ref/combi/scene.gltf')
M=[o for o in bpy.data.objects if o.type=='MESH']
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
C={o.name:co(o) for o in M}
A=np.concatenate(list(C.values()));print('box',A.min(0),A.max(0))
Tm=Matrix.Translation((.023,0,.008));R=Matrix.Identity(4)
for o in M:
    w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy() if o.data.users>1 else o.data;o.data.transform(Tm@R@w);o.matrix_world=Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.type!='MESH':bpy.data.objects.remove(o)
for o in M:
    c=co(o);print('%-34s %6d %-16s %s %s'%(o.name[:34],len(c),o.material_slots[0].material.name if o.material_slots else '-',c.min(0).round(2),c.max(0).round(2)))
bpy.ops.wm.save_as_mainfile(filepath='mk3/combi.blend')
