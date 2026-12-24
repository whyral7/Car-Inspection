# daylight bounced around the cabin, plus the black trims lifted from pure black
for y,x in o.get('fill',[(0,-.2),(0,.7)]):
    ld=bpy.data.lights.new('f','AREA');ld.energy=o.get('fe',1.6);ld.size=.8;ld.color=(1,.96,.9);q=bpy.data.objects.new('f',ld);sc.collection.objects.link(q);q.location=(x,y,1.30);q.visible_camera=False;q.visible_glossy=False
for m in bpy.data.materials:
    if re.match(r'i_plastic|i_carpet|leather_perforated_black|flatblack|e_plastic_Black_Text',m.name) and m.use_nodes:
        p=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if p and not p.inputs['Base Color'].is_linked:
            c=p.inputs['Base Color'].default_value;p.inputs['Base Color'].default_value=[max(v,.022) for v in c[:3]]+[1]
        if p and p.inputs['Roughness'].default_value<.3:p.inputs['Roughness'].default_value=.3
