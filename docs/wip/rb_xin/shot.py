"""shot.py: render(list of (V,F,UV,img|color)), views) -> strip. Cycles on the processor, flat light so that you see the shape and the paint"""
import bpy, numpy as np, math
from PIL import Image
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def add(V,F,UV=None,img=None,color=(.7,.7,.7),N=None,smooth=True):
    """glTF axes in; UV per point, v down as in glTF"""
    m=bpy.data.meshes.new('m'); W=np.c_[V[:,0],-V[:,2],V[:,1]]; m.from_pydata(W.tolist(),[],np.asarray(F).tolist()); 
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if UV is not None:
        u=m.uv_layers.new(name='u'); q=UV[np.asarray(F).ravel()].copy(); q[:,1]=1-q[:,1]; u.data.foreach_set('uv',q.astype('f4').ravel())
    if N is not None: m.normals_split_custom_set_from_vertices(np.c_[N[:,0],-N[:,2],N[:,1]].tolist())
    o=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(o); t=bpy.data.materials.new('t'); t.use_nodes=True; nt=t.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(d.outputs[0],out.inputs[0]); d.inputs[0].default_value=(*color,1)
    if img is not None:
        h,w=img.shape[:2]; a=np.ones((h,w,4),'f4'); a[...,:3]=img[...,:3]/255.; i=bpy.data.images.new('i',w,h); i.colorspace_settings.name='sRGB'; i.pixels.foreach_set(a[::-1].ravel()); x=nt.nodes.new('ShaderNodeTexImage'); x.image=i; nt.links.new(x.outputs[0],d.inputs[0])
    m.materials.append(t); return o
def render(out,views,size=(420,840),centre=(0,.81,0),height=1.75,samples=12):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=False; s.cycles.max_bounces=2; s.render.threads_mode='FIXED'; s.render.threads=3; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.66,.75,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('l','SUN'); l.energy=2.3; l.angle=.1; lo=bpy.data.objects.new('l',l); s.collection.objects.link(lo)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=height if size[1]>=size[0] else height*size[0]/size[1]; co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; s.render.resolution_x,s.render.resolution_y=size
    P=[]
    for i,v in enumerate(views):
        yaw,pit=(v if isinstance(v,tuple) else (v,0)); a,b=math.radians(yaw),math.radians(pit); d=np.array([math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)]); q=np.array([centre[0],-centre[2],centre[1]]); from mathutils import Vector
        co.location=q+d*6; co.rotation_euler=Vector(-d).to_track_quat('-Z','Y').to_euler(); e=Vector((-d[0]*.8-.5*math.cos(a),-d[1]*.8-.5*math.sin(a),-.9)); lo.rotation_euler=e.to_track_quat('-Z','Y').to_euler()
        s.render.filepath=out+f'.{i}.png'; bpy.ops.render.render(write_still=True); P.append(Image.open(s.render.filepath).convert('RGB'))
    o=Image.new('RGB',(size[0]*len(P),size[1])); [o.paste(p,(i*size[0],0)) for i,p in enumerate(P)]; o.save(out,quality=90)
    import os; [os.remove(out+f'.{i}.png') for i in range(len(P))]
