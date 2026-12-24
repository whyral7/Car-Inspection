import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='mk3/dl14/scene.gltf')
np.set_printoptions(precision=2,suppress=True)
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
A=[]
for o in bpy.data.objects:
    if o.type=='MESH':
        c=co(o);A.append(c);print('%-30s %6d %-14s %s %s'%(o.name[:30],len(c),o.material_slots[0].material.name if o.material_slots else '-',c.min(0),c.max(0)))
A=np.concatenate(A);print('BOX',A.min(0),A.max(0))
bpy.ops.wm.save_as_mainfile(filepath='mk3/y14raw.blend')
