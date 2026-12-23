"""between plain arrays and Blender"""
import bpy, numpy as np, bmesh
def mesh(V,F,name='m'):
    m=bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co',np.asarray(V,'f4').ravel()); n=len(F); m.loops.add(3*n); m.loops.foreach_set('vertex_index',np.asarray(F,'i4').ravel()); m.polygons.add(n); m.polygons.foreach_set('loop_start',np.arange(0,3*n,3,dtype='i4')); m.update(calc_edges=True); m.validate(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def arrays(m):
    m.calc_loop_triangles(); V=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',V); F=np.empty(len(m.loop_triangles)*3,'i4'); m.loop_triangles.foreach_get('vertices',F); return V.reshape(-1,3),F.reshape(-1,3)
def decimate(V,F,target,w=None,wk=1.):
    o=mesh(V,F); 
    if w is not None:
        g=o.vertex_groups.new(name='w'); q=np.round(np.clip(w,0,1)*20).astype(int)
        for k in range(1,21):
            i=np.flatnonzero(q==k)
            if len(i): g.add(i.tolist(),k/20,'REPLACE')
    d=o.modifiers.new('d','DECIMATE'); d.ratio=target/len(F)
    if w is not None: d.vertex_group='w'; d.vertex_group_factor=wk; d.invert_vertex_group=False
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); m=e.to_mesh(); r=arrays(m); r=(r[0].copy(),r[1].copy()); e.to_mesh_clear(); me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return r
