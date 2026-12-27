# Film 2 of the hundred-year night, recorded: the stage for Blender (pip install bpy; the engine is Cycles, on the processor). Light, lens, water, paint that goes from the grey night to the morning, and small tools to build with.
# Metres, z up. Every picture is a function of the second alone: nothing depends on the picture before.
import bpy, math, random, warnings
from mathutils import Vector, Matrix, Euler, noise
warnings.filterwarnings('ignore'); sin, cos, pi = math.sin, math.cos, math.pi
clamp = lambda v, a=0., b=1.: max(a, min(b, v)); mix = lambda a, b, k: a + (b - a) * k
def ease(k): k = clamp(k); return k * k * (3 - 2 * k)
def lin(h):  # '#rrggbb' to the numbers of light
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((v + .055) / 1.055) ** 2.4 if v > .04 else v / 12.92 for v in c)

def begin(w=1280, h=590, samples=8, scale=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'ACCURATE' if samples > 40 else 'FAST'
    c.max_bounces = 10; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 8; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = .5
    r.resolution_x, r.resolution_y = int(w * scale), int(h * scale); r.use_persistent_data = True; r.image_settings.file_format = 'PNG'
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError: pass
    return s

class Net:  # a net of nodes, short to write: n('Mix', {...}) ; a value may be a number, a tuple or an output of another node
    def __init__(self, tree): self.t = tree; tree.nodes.clear()
    def __call__(self, kind, ins=None, **props):
        n = self.t.nodes.new(('ShaderNode' if not kind.startswith('Node') else '') + kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (ins or {}).items(): self.put(n.inputs[k], v)
        return n
    def put(self, sock, v):
        if hasattr(v, 'outputs'): v = next(o for o in v.outputs if o.enabled)
        if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA': sock.default_value = (*v, 1)
        else: sock.default_value = v
    def math(self, op, a, b=0., c=0., clamp=False): return self('Math', {0: a, 1: b, 2: c}, operation=op, use_clamp=clamp).outputs[0]
    def col(self, k, a, b, how='MIX'): n = self('Mix', data_type='RGBA', blend_type=how); self.put(n.inputs[0], k); self.put(n.inputs[6], a); self.put(n.inputs[7], b); return n.outputs[2]
    def ramp(self, k, stops):
        n = self('ValToRGB', {0: k}); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if len(c) == 3 else c
        return n.outputs[0]
    def noise(self, vec, scale, detail=3., rough=.55, w=None, out=0): n = self('TexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough}, noise_dimensions='4D' if w is not None else '3D'); w is not None and self.put(n.inputs['W'], w); return n.outputs[out]

FRONT = {'x': 0., 'y': 0., 'z': 0., 'r': 1e3, 'edge': .6}; CLOCK = []; HOLD = []  # how far the colour has come; values that run with the second
def value(n, f):  # a number that is worked out again for every second: f(t)
    v = n('Value'); CLOCK.append((v.outputs[0], f)); return v.outputs[0]
def at(t):
    for o, f in CLOCK: o.default_value = f(t)
def awake(n, color, keep=0.):  # the colour of a thing: in the grey night, or in the morning, wherever the front has been
    g = n('NewGeometry').outputs['Position']; d = n('VectorMath', {0: g, 1: (0, 0, 0)}, operation='DISTANCE'); HOLD.append(d.inputs[1])
    r = value(n, lambda t: FRONT['r']); e = value(n, lambda t: FRONT['edge']); wob = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(g, 1.6), .5), n.math('MULTIPLY', e, 3.)); k = n.math('DIVIDE', n.math('ADD', n.math('SUBTRACT', r, d.outputs['Value']), wob), e, clamp=True)
    grey = n('HueSaturation', {'Hue': .5, 'Saturation': .10, 'Value': .30, 'Color': color}).outputs[0]; grey = n.col(.55, grey, (.055, .045, .085)); return n.col(k, grey, color), k
def front(x, y, z, r, edge=.6):
    FRONT.update(x=x, y=y, z=z, r=r, edge=edge)
    for s in HOLD: s.default_value = (x, y, z)

LEVEL = [0.]  # how high the water stands
def under(n, color, tint=(.30, .90, 1.), deep=(.008, .30, .80), how=1.):  # what lies under the water (z < 0) loses its red with the depth and goes over into blue
    z = n('SeparateXYZ', {0: n('NewGeometry').outputs['Position']}).outputs[2]; d = n.math('MAXIMUM', n.math('MULTIPLY', n.math('SUBTRACT', z, LEVEL[0]), -how), 0.); a = n.math('EXPONENT', n.math('MULTIPLY', d, -1.15)); t = n.col(n.math('SUBTRACT', 1., a), (1, 1, 1), tint); return n.col(n.math('SUBTRACT', 1., n.math('EXPONENT', n.math('MULTIPLY', d, -.80))), n.col(1., color, t, 'MULTIPLY'), deep)

def mat(name, color=(.5, .5, .5), rough=.5, thin=0., bump=None, wet=False, night=True, spec=.4, sheen=0., coat=0., glow=None, make=None):
    """thin: how much light comes through (leaves, petals). bump: (scale, strength). make(n) -> colour. wet: may lie under water"""
    m = bpy.data.materials.new(name); m.use_nodes = True; n = Net(m.node_tree); c = make(n) if make else color; c0 = c
    if night: c, k = awake(n, c)
    if wet: c = under(n, c)
    b = n('BsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Specular IOR Level': spec, 'Coat Weight': coat, 'Coat Roughness': .12, 'Sheen Weight': sheen})
    if bump: h = n.noise(n('TexCoord').outputs['Object'], bump[0], 5.); n.put(b.inputs['Normal'], n('Bump', {'Strength': bump[1], 'Distance': .02, 'Height': h}))
    if glow: n.put(b.inputs['Emission Color'], glow[0]); n.put(b.inputs['Emission Strength'], n.math('MULTIPLY', k, glow[1]) if night else glow[1])
    o = b
    if thin: t = n('BsdfTranslucent', {'Color': n('HueSaturation', {'Saturation': 1.15, 'Value': 1.35, 'Color': c})}); o = n('MixShader', {0: thin, 1: b, 2: t})
    n('OutputMaterial', {'Surface': o}); return m

def mesh(name, v, f, m=None, smooth=True, col=None, uv=None):
    d = bpy.data.meshes.new(name); d.from_pydata(v, [], f); m and d.materials.append(m)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    if col: a = d.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c in col for x in (*c, 1)])
    if uv: l = d.uv_layers.new(); idx = [0] * len(d.loops); d.loops.foreach_get('vertex_index', idx); l.data.foreach_set('uv', [x for i in idx for x in uv[i]])
    d.update(); return d
def put(d, at=(0, 0, 0), turn=(0, 0, 0), size=1., name=None, to=None):
    o = bpy.data.objects.new(name or d.name, d); o.location = at; o.rotation_euler = turn; o.scale = (size,) * 3 if not isinstance(size, (tuple, list)) else size; (to or bpy.context.scene.collection).objects.link(o); return o
def grid(nu, nv, f):  # a sheet: f(u, v) -> (point, colour)
    v, c, uv, q = [], [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1): p, k = f(i / nu, j / nv); v.append(p); c.append(k); uv.append((i / nu, j / nv))
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; q.append((a, a + 1, a + nu + 2, a + nu + 1))
    return v, q, c, uv
def join(parts):  # [(v, f, c)] into one
    V, F, C = [], [], []
    for v, f, c in parts: k = len(V); V += v; F += [tuple(i + k for i in q) for q in f]; C += c
    return V, F, C
def moved(part, M): v, f, c = part[:3]; return [tuple(M @ Vector(p)) for p in v], f, c

def light(elev=27, az=-32, power=4.6, warm='#ffd9a0', soft=1.6, sky=1., top='#4f9be8', low='#ffe6c2', ground='#5d7a3a', clouds=0.):
    """az: 0 straight ahead of the lens (the light comes to you), minus: from the left. The sky is a painting: top, low at the edge, and more light round the sun"""
    s = bpy.context.scene; L = bpy.data.lights.new('sun', 'SUN'); L.energy = power; L.color = lin(warm); L.angle = math.radians(soft); o = put(L); a, e = math.radians(az), math.radians(elev); d = Vector((sin(a) * cos(e), cos(a) * cos(e), sin(e))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('sky'); s.world = w; w.use_nodes = True; n = Net(w.node_tree); g = n('NewGeometry').outputs['Incoming']; r = n('VectorMath', {0: g, 'Scale': -1.}, operation='SCALE').outputs[0]; z = n('SeparateXYZ', {0: r}).outputs[2]
    c = n.ramp(n.math('ADD', n.math('MULTIPLY', z, .5), .5), [(.0, lin(ground)), (.485, lin(ground)), (.505, lin(low)), (.62, tuple(mix(a, b, .55) for a, b in zip(lin(low), lin(top)))), (.86, lin(top))])
    if clouds: x = n('SeparateXYZ', {0: r}); q = n.math('ADD', n.math('MAXIMUM', z, 0.), .16); flat = n('CombineXYZ', {0: n.math('DIVIDE', x.outputs[0], q), 1: n.math('DIVIDE', x.outputs[1], q), 2: value(n, lambda t: t * .01)}); h = n.math('ADD', n.math('MULTIPLY', n.noise(flat, .62, 7., .56), 1.), n.math('MULTIPLY', n.noise(flat, .21, 2.), .6)); c = n.col(n.math('MULTIPLY', n.math('MULTIPLY', n.math('SUBTRACT', h, .80), 4.2, clamp=True), n.math('MULTIPLY', n.math('MULTIPLY', z, 9., clamp=True), clouds)), c, n.ramp(h, [(.80, (1.05, .98, .92)), (1.15, (.78, .80, .90))]))
    near = n.math('MAXIMUM', n('VectorMath', {0: r, 1: tuple(d)}, operation='DOT_PRODUCT').outputs['Value'], 0.); hot = n.math('ADD', n.math('MULTIPLY', n.math('POWER', near, 6.), .9), n.math('MULTIPLY', n.math('POWER', near, 60.), 3.)); c = n.col(1., c, n.col(hot, (0, 0, 0), lin(warm)), 'ADD')
    n('OutputWorld', {'Surface': n('Background', {'Color': c, 'Strength': sky})}); return d

def lens(eye, to, mm=35, focus=None, stop=2.8, roll=0.):
    s = bpy.context.scene; c = bpy.data.cameras.get('lens'); o = bpy.data.objects.get('lens')
    if not c: c = bpy.data.cameras.new('lens'); o = put(c, name='lens'); s.camera = o; c.clip_start = .02
    o.location = eye; o.rotation_euler = ((Vector(to) - Vector(eye)).to_track_quat('-Z', 'Y') @ Euler((0, 0, roll)).to_quaternion()).to_euler(); c.lens = mm; c.dof.use_dof = focus is not None
    if focus: c.dof.focus_distance = focus if isinstance(focus, (int, float)) else (Vector(focus) - Vector(eye)).length; c.dof.aperture_fstop = stop; c.dof.aperture_blades = 0
    return o
def shoot(path, sun=None, haze=(12., 45., .5), at=None, **k):  # the light as it is into a file of its own, then the last hand (grade.py)
    import grade, os, numpy as np; from bpy_extras.object_utils import world_to_camera_view as see; s = bpy.context.scene; r = s.render; f = r.image_settings; L = s.view_layers[0]; L.use_pass_mist = True; m = s.world.mist_settings; m.start, m.depth, m.falloff = haze[0], haze[1] - haze[0], 'LINEAR'; raw = path.rsplit('.', 1)[0] + '_raw'; f.media_type = 'MULTI_LAYER_IMAGE'; f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_depth = '16'; r.filepath = raw + '.exr'; bpy.ops.render.render(write_still=True)
    c, z = layers(raw + '.exr')
    if at is None and sun is None: at = (.3, -.2)
    if at is None: o = s.camera; bpy.context.view_layer.update(); q = see(s, o, o.matrix_world.translation + Vector(sun) * 1000); at = (q.x, 1 - q.y)
    grade.finish(c, z, path, sun=at, haze=haze[2], **k); os.remove(raw + '.exr')
def layers(path):  # the light and how deep in the haze (0..1, soft at the edges) out of a file with layers
    import OpenImageIO as oiio, numpy as np; i = oiio.ImageInput.open(path); C, Z, k = {}, None, 0
    while i.seek_subimage(k, 0):
        q = i.spec(); a = i.read_image(k, 0, 0, q.nchannels, 'float')
        for j, x in enumerate(q.channelnames):
            full = (q.getattribute('name') or '') + '.' + x
            if 'Combined' in full and x[-1] in 'RGB': C[x[-1]] = a[..., j]
            elif 'Mist' in full: Z = a[..., j]
        k += 1
    i.close(); return np.stack([C[q] for q in 'RGB'], -1), Z
