# The odometer reads what the sample report says: 48,250 km
F_=bpy.data.fonts.load(D+'cars/plate.ttf')
bpy.context.view_layer.update()
ink=None
ds=sorted([x for x in CAR if x.type=='MESH' and re.match(r'Instrument_cluster_\d_\d+$',x.name) and (x.matrix_world@Vector(x.bound_box[0])).z>.88],key=lambda x:(x.matrix_world@Vector(x.bound_box[0])).y)
print('DIGITS',[x.name for x in ds])
ws=sorted([x for x in CAR if 'Number_wheel' in x.name],key=lambda x:(x.matrix_world@Vector(x.bound_box[0])).y)
for d_,x,w_ in zip('048250',ds,ws):
    c=[w_.matrix_world@Vector(v) for v in w_.bound_box];y=sum(v.y for v in c)/8;z=sum(v.z for v in c)/8;xm=max(v.x for v in c)
    cu=bpy.data.curves.new('d','FONT');cu.body=d_;cu.size=.0118;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0001;cu.font=F_;cu.materials.append(x.data.materials[0])
    t=bpy.data.objects.new('d',cu);sc.collection.objects.link(t);t.location=(xm+.0001,y,z);t.rotation_euler=(math.radians(90),0,math.radians(90));x.hide_render=True
