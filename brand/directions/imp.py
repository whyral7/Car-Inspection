import bpy,sys,mathutils,re
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='cars/m800s.glb',merge_vertices=False)
obs=[o for o in bpy.data.objects if o.type=='MESH']
lo=[1e9]*3;hi=[-1e9]*3
for o in obs:
    for c in o.bound_box:
        w=o.matrix_world@mathutils.Vector(c)
        for k in range(3):lo[k]=min(lo[k],w[k]);hi[k]=max(hi[k],w[k])
print('BOX',lo,hi,len(obs))
for o in obs:
    if re.search(r'Number_plate_Plate_01',o.name):
        ws=[o.matrix_world@mathutils.Vector(c) for c in o.bound_box];print(o.name,[(round(min(w[k] for w in ws),3),round(max(w[k] for w in ws),3)) for k in range(3)])
S=bpy.types.ShaderNodeTexSky.bl_rna.properties['sky_type'];print([e.identifier for e in S.enum_items]);print([p.identifier for p in bpy.types.ShaderNodeTexSky.bl_rna.properties][-14:])
print([e.identifier for e in bpy.types.CyclesRenderSettings.bl_rna.properties['denoiser'].enum_items] if hasattr(bpy.types,'CyclesRenderSettings') else '')
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/532213413873/scratchpad/dir/car.blend')
im=bpy.data.images.load('/tmp/claude-0/s/532213413873/scratchpad/dir/hdri/san_giuseppe_bridge_2k.hdr')
