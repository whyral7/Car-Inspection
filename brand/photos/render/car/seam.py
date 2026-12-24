"looks at panel joints from outside: who is hit, where one panel ends and the next begins"
import bpy,numpy as np,re
from mathutils import Vector;from mathutils.bvhtree import BVHTree
def co(o):
    W=np.array(o.matrix_world);c=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',c);return c.reshape(-1,3)@W[:3,:3].T+W[:3,3]
class Scene:
    def __init__(s,skip=r'Tintxx'):
        V=[];F=[];s.id=[];s.names=[]
        for o in bpy.data.objects:
            if o.type!='MESH' or not len(o.data.vertices) or re.match(skip,o.name):continue
            b=len(V);V+=co(o).tolist();s.names.append(o.name)
            for p in o.data.polygons:F.append([b+i for i in p.vertices]);s.id.append(len(s.names)-1)
        s.B=BVHTree.FromPolygons([Vector(v) for v in V],F)
    def hit(s,a,d,skip=None):
        a=Vector(a);d=Vector(d).normalized();g=0
        while 1:
            h=s.B.ray_cast(a,d)
            if h[0] is None:return None
            n=s.names[s.id[h[2]]]
            if skip and re.search(skip,n) and g<9:a=h[0]+d*1e-4;g+=1;continue
            return n,np.array(h[0]),np.array(h[1])
def pix(cam,at,lens,x,y,w=800,h=560):
    cam=Vector(cam);d=(Vector(at)-cam).normalized();r=d.cross(Vector((0,0,1))).normalized();u=r.cross(d);k=36/lens/w;return cam,(d+r*(x-w/2)*k-u*(y-h/2)*k)
