"""Light and shape of a body, baked with free Blender (Cycles on the processor).
   blender -b -P bake.py -- in.glb out.npz [size 1024] [samples 32]
out.npz, all size x size, first row = v 0 as in glTF:
  wide    how open the place is to the air, over half the height of the body (1 = open)
  near    the same over 4 % of the height: folds, under plates, between fingers
  thin    how much flesh lies behind it (1 = thick, 0 = thin: ears, wings, cloth)
  point   edge or hollow of the shape (0.5 = flat, more = edge, less = hollow)
  bevel   how sharp the edge is close by (0 = flat)
  sky     light of a bright sky from above with a warm ground, one bounce (the "bent" light), grey"""
import bpy, sys, os, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, struct
A = sys.argv[sys.argv.index('--')+1:]; src, dst = A[:2]; S = int(A[2]) if len(A) > 2 else 1024; spp = int(A[3]) if len(A) > 3 else 32
z = np.load(src) if src.endswith('.npz') else None
if z is None:                                                          # Blender's python has numpy but no PIL: read the glb by hand
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20+n]); B = b[28+n:]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(B, {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count']*w, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, w)
    p = g['meshes'][0]['primitives'][0]; V, U, F = acc(p['attributes']['POSITION']).astype(float), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']).astype(int).reshape(-1, 3)
else: V, U, F = z['V'], z['U'], z['F']
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
_, at, W = np.unique(np.round(V*16384).astype(int), axis=0, return_index=True, return_inverse=True); W = W.ravel(); P = V[at]; FW = W[F]
ok = (FW[:, 0] != FW[:, 1]) & (FW[:, 1] != FW[:, 2]) & (FW[:, 0] != FW[:, 2]); F, FW = F[ok], FW[ok]; h = np.ptp(P[:, 1]); P = P/h; P = np.c_[P[:, 0], -P[:, 2], P[:, 1]]  # one metre tall, z up
me = bpy.data.meshes.new('body'); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(FW.size); me.loops.foreach_set('vertex_index', FW.ravel().astype('i4')); me.polygons.add(len(FW))
me.polygons.foreach_set('loop_start', np.arange(0, FW.size, 3, dtype='i4')); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(FW), bool))
uv = me.uv_layers.new(name='uv'); q = U[F].reshape(-1, 2).copy(); q[:, 1] = 1-q[:, 1]; uv.data.foreach_set('uv', q.astype('f4').ravel()); me.validate(clean_customdata=False)
ob = bpy.data.objects.new('body', me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_denoising = False; cy.diffuse_bounces = 1; cy.max_bounces = 2; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
sc.render.bake.margin = 0; sc.render.bake.use_clear = True
def run(build, kind='EMIT'):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); im = bpy.data.images.new('i', S, S, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    tex = t.nodes.new('ShaderNodeTexImage'); tex.image = im; sh = build(t); t.links.new(sh, out.inputs[0]); t.nodes.active = tex; me.materials.clear(); me.materials.append(m)
    if kind == 'EMIT': bpy.ops.object.bake(type='EMIT')
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    a = np.empty(S*S*4, 'f4'); im.pixels.foreach_get(a); return a.reshape(S, S, 4)[::-1, :, :3].copy()
def emit(t, *socks):
    c = t.nodes.new('ShaderNodeCombineColor'); e = t.nodes.new('ShaderNodeEmission'); [t.links.new(s, c.inputs[i]) for i, s in enumerate(socks)]; t.links.new(c.outputs[0], e.inputs[0]); return e.outputs[0]
def ao(t, d, inside=False):
    n = t.nodes.new('ShaderNodeAmbientOcclusion'); n.inputs['Distance'].default_value = d; n.inside = inside; n.samples = 8; return n.outputs['AO']
def shape(t):
    g = t.nodes.new('ShaderNodeNewGeometry'); b = t.nodes.new('ShaderNodeBevel'); b.samples = 8; b.inputs['Radius'].default_value = .012; d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'
    t.links.new(g.outputs['Normal'], d.inputs[0]); t.links.new(b.outputs[0], d.inputs[1]); s = t.nodes.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[0].default_value = 1; t.links.new(d.outputs['Value'], s.inputs[1]); return emit(t, g.outputs['Pointiness'], s.outputs[0])
t0 = time.time(); a = run(lambda t: emit(t, ao(t, .5), ao(t, .04), ao(t, .12, True))); t1 = time.time(); b = run(shape); t2 = time.time()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes.get('Background') or t.nodes.new('ShaderNodeBackground')
c = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = -1; r.inputs[2].default_value = 1; r.inputs[3].default_value = .12; r.inputs[4].default_value = 1.6
t.links.new(c.outputs['Generated'], s.inputs[0]); t.links.new(s.outputs['Z'], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs['Color'])
def grey(t): d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.6, .6, .6, 1); return d.outputs[0]
k = run(grey, 'DIFFUSE'); t3 = time.time()
np.savez_compressed(dst, wide=a[..., 0].astype('f2'), near=a[..., 1].astype('f2'), thin=1-a[..., 2].astype('f2'), point=b[..., 0].astype('f2'), bevel=b[..., 1].astype('f2'), sky=k.mean(-1).astype('f2'))
print('BAKED', dst, 'seconds', [round(x, 1) for x in (t1-t0, t2-t1, t3-t2)])
