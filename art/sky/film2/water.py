# Film 2, recorded: the water and what lives in it: the surface, the net of light on the stones, lilies, pads, koi, stones.
from stage import *
def surface(size=30, rings=None, calm=1., blue=0., glint=0., deep=(.03, .22, .62)):
    """clear water at z = 0. rings: [(x, y, second it began, strength)]. For the shadow of the sun it is a window with a net of light in it"""
    m = bpy.data.materials.new('water'); m.use_nodes = True; n = Net(m.node_tree); p = n('NewGeometry').outputs['Position']; t = value(n, lambda t: t)
    slow = n('VectorMath', {0: p, 1: (1., 1.9, 1.)}, operation='MULTIPLY').outputs[0]; h = n.math('ADD', n.math('MULTIPLY', n.noise(slow, .9, 2., .5, n.math('MULTIPLY', t, .35)), .060 * calm), n.math('MULTIPLY', n.noise(slow, 5.5, 2., .5, n.math('MULTIPLY', t, .8)), .0065 * calm))
    for x, y, t0, k in rings or []:
        d = n("VectorMath", {0: p, 1: (x, y, LEVEL[0])}, operation="DISTANCE").outputs['Value']; s = value(n, lambda T, t0=t0: max(0., T - t0)); amp = value(n, lambda T, t0=t0, k=k: k * .012 * math.exp(-max(0., T - t0) * .38) if T > t0 else 0.)
        u = n.math('SUBTRACT', d, n.math('MULTIPLY', s, .42)); w = n.math('EXPONENT', n.math('MULTIPLY', n.math('MULTIPLY', u, u), -5.)); h = n.math('ADD', h, n.math('MULTIPLY', n.math('MULTIPLY', n.math('SINE', n.math('MULTIPLY', u, 30.)), w), amp))
    nor = n('Bump', {'Strength': 1., 'Distance': 1., 'Height': h}).outputs[0]
    warp = n('VectorMath', {0: p, 1: n('VectorMath', {0: n.noise(p, 1.1, 2., .5, n.math('MULTIPLY', t, .22), out=1), 'Scale': .75}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]; net = None
    for sc, sp in ((2.1, .55), (3.6, .75)):
        v = n('TexVoronoi', {'Vector': warp, 'Scale': sc, 'W': n.math('MULTIPLY', t, sp)}, voronoi_dimensions='4D', feature='SMOOTH_F1'); v.inputs['Smoothness'].default_value = .35; e = n('TexVoronoi', {'Vector': warp, 'Scale': sc, 'W': n.math('MULTIPLY', t, sp)}, voronoi_dimensions='4D', feature='F1')
        q = n.math('POWER', n.math('MULTIPLY', n.math('SUBTRACT', e.outputs['Distance'], v.outputs['Distance']), 5.5, clamp=True), 1.7); net = q if net is None else n.math('ADD', net, n.math('MULTIPLY', q, .7))
    sun = n.math('ADD', .30, n.math('MULTIPLY', net, 9.)); shine = n('BsdfTransparent', {'Color': n('CombineColor', {0: sun, 1: sun, 2: sun})})
    F = n('Fresnel', {'IOR': 1.33, 'Normal': nor}); body = n('MixShader', {0: F, 1: n('BsdfRefraction', {'Color': (.93, .985, 1.), 'Roughness': 0., 'IOR': 1.33, 'Normal': nor}), 2: n('BsdfAnisotropic', {'Color': (1, 1, 1), 'Roughness': .035, 'Normal': nor})})
    if blue: body = n('MixShader', {0: blue, 1: body, 2: n('BsdfDiffuse', {'Color': deep})})  # seen from far and flat, water only shows the pale edge of the sky
    if glint:  # small suns on the waves, each lives a moment
        v = n('TexVoronoi', {'Vector': p, 'Scale': 7.}, feature='F1'); g = n.noise(p, 5.5, 1., .5, n.math('MULTIPLY', t, 1.6)); q = n.math('MULTIPLY', n.math('MULTIPLY', n.math('SUBTRACT', .20, v.outputs['Distance']), 9., clamp=True), n.math('MULTIPLY', n.math('SUBTRACT', g, .60), 12., clamp=True)); body = n('AddShader', {0: body, 1: n('Emission', {'Color': (1., .95, .82), 'Strength': n.math('MULTIPLY', q, glint)})})
    n('OutputMaterial', {'Surface': n('MixShader', {0: n('LightPath').outputs['Is Shadow Ray'], 1: body, 2: shine})})
    return put(mesh('water', [(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [(0, 1, 2, 3)], m, smooth=False))

def petal(L, W, cup, curl, base, tip, nu=6, nv=10):  # along +y, open side up
    def f(u, v):
        s = u * 2 - 1; w = W * (math.sin(pi * min(1, v * .93 + .035)) ** .62) * (1 - .28 * v); x = s * w; y = L * v; z = cup * L * (s * s) * (.35 + .5 * v) * (W / L) * 2.2 + curl * L * v * v; k = ease(v * 1.05 - .12); return (x, y, z), tuple(mix(a, b, k) for a, b in zip(base, tip))
    return grid(nu, nv, f)[:3]
def lily_mesh(m, seed=0, open_=1., base='#fff7f4', tip='#f7a7c4'):
    R = random.Random(seed); P = []; b, t = lin(base), lin(tip)
    for r, (n, L, up, W) in enumerate([(9, 1., .16, .19), (8, .93, .42, .18), (8, .80, .74, .165), (6, .60, 1.06, .14)]):
        for i in range(n): up_ = mix(1.42, up, open_) + R.uniform(-.06, .06); P.append(moved(petal(L * R.uniform(.94, 1.04), W, .8, .20 * (1 - r * .25), b, tuple(mix(x, y, .85 - .12 * r) for x, y in zip(b, t))), Matrix.Rotation(i / n * 2 * pi + r * .37 + R.uniform(-.05, .05), 4, 'Z') @ Matrix.Translation((0, .06, .03 + .03 * r)) @ Matrix.Rotation(up_, 4, 'X')))
    for i in range(46):
        a = i * 2.4; q = (i / 46) ** .5; L = .30 - .10 * q; y0, y1 = lin('#ffb21e'), lin('#ffe27a'); P.append(moved(grid(1, 4, lambda u, v: (((u - .5) * .030 * (1 - .4 * v), L * v, .05 * v * v), tuple(mix(p, s, v) for p, s in zip(y0, y1))))[:3], Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, .02 + .10 * q, .06)) @ Matrix.Rotation(1.45 - .75 * q, 4, 'X')))
    v, f, c = join(P); return mesh('lily', v, f, m, col=c)
def pad_mesh(m, seed=0):
    R = random.Random(seed); a, b = R.uniform(0, 9), R.uniform(0, 9); G, D, V = lin('#3f8f2f'), lin('#2a6a2a'), lin('#a8c95a')
    def f(u, v):
        an = mix(.16, 2 * pi - .16, u); r = v ** .8; rim = 1 + .035 * sin(an * 3 + a) + .02 * sin(an * 7 + b); near = clamp(1 - min(an - .16, 2 * pi - .16 - an) * 2.2); r *= rim * (1 - .10 * near * v); z = .012 * sin(an * 4 + b) * v ** 3 + .045 * v ** 10 + .010 * sin(an * 9 + a) * v ** 4 - .012 * (1 - v)
        ve = max(0, 1 - abs(sin(an * 9.5)) * (3.5 + 8 * v)) * (1 - .6 * v); c = tuple(mix(mix(x, y, .5 + .5 * sin(an * 2 + a) * v), w, .55 * ve + .25 * v ** 12) for x, y, w in zip(G, D, V)); return (r * cos(an), r * sin(an), z), c
    v, q, c, _ = grid(150, 16, f); return mesh('pad', v, q, m, col=c)
def koi_mesh(m, fin, bend=0., n=40, k=24, phase=0.):  # along +y (head), about 1 long, round; the fins are veils that follow a moment later
    prof = [(0, .020), (.025, .058), (.08, .098), (.18, .134), (.32, .150), (.48, .138), (.64, .104), (.78, .068), (.90, .042), (1, .030)]
    def rad(s):
        for (a, x), (b, y) in zip(prof, prof[1:]):
            if s <= b: t = (s - a) / (b - a); return mix(x, y, t * .7 + .3 * ease(t))
        return .03
    line = lambda s: bend * (.13 * max(0, s - .25) ** 1.4 * sin(s * 3.3 - .5) + .11 * s * s); wave = lambda s, u=0.: .035 * sin(phase - s * 7 + u)
    def f(u, v): a = u * 2 * pi; r = rad(v); return (cos(a) * r * .86 + line(v), .5 - v, sin(a) * r * (1.08 if sin(a) > 0 else .94)), (0, 0, 0)
    v, q, c, _ = grid(k, n, f); body = mesh('koi', v, q, m); P = []; w = (1., 1., 1.); e = line(1.); edge = lambda v: tuple(mix(a, b, v) for a, b in zip((1., 1., 1.), (1.25, 1.2, 1.15)))
    for up in (1, -1): P.append(grid(12, 14, lambda u, v: ((e + .16 * bend * v * v + wave(1 + v * .5, u * 2) * v * 1.6 + .05 * (u - .5) * v, -.48 - .40 * v * (.62 + .38 * sin(pi * (.15 + u * .8)) + .10 * sin(u * 9)), up * (.010 + .03 * v + .20 * u * v ** .8)), edge(v)))[:3])  # the tail
    P.append(grid(16, 6, lambda u, v: ((line(.26 + .40 * u) + wave(u, v) * v * .5, .24 - .42 * u - .10 * v, rad(.26 + .40 * u) * .98 + .13 * v * sin(pi * min(1, .22 + u * .72))), edge(v)))[:3])
    for s in (-1, 1):
        P.append(grid(10, 10, lambda u, v: ((s * (.10 + .27 * v * (.75 + .25 * sin(pi * u))) , .27 - .09 * u - .20 * v * (.45 + .75 * u), -.055 - .035 * v + .022 * sin(phase * .8 + u * 5 + s) * v), edge(v)))[:3])
        P.append(grid(8, 7, lambda u, v: ((s * (.065 + .14 * v) + line(.6), -.08 - .08 * u - .13 * v * (.5 + .6 * u), -.09 - .03 * v + .015 * sin(phase + u * 4) * v), edge(v)))[:3])
        P.append(grid(8, 8, lambda u, v: ((s * (.108 + .012 * cos(v * pi - pi / 2)) + line(.13), .375 + .024 * cos(u * 6.28) * sin(v * pi), .035 + .024 * sin(u * 6.28) * sin(v * pi)), (.02, .02, .03)))[:3])  # an eye
    v, q, c = join(P); return body, mesh('fins', v, q, fin, col=c)
def koi_paint(name, a='#fff4ea', b='#f0561c', cut=.5, seed=0.):
    def make(n): p = n('TexCoord').outputs['Object']; q = n('VectorMath', {0: p, 1: (seed, seed * 2, 0)}, operation='ADD').outputs[0]; k = n.ramp(n.noise(q, 4.2, 2.), [(cut - .02, (0, 0, 0)), (cut + .02, (1, 1, 1))]); return n.col(k, lin(a), lin(b))
    return mat(name, rough=.28, wet=True, make=make, coat=.5)
def stone_mesh(m, seed=0, flat=.6, sub=4):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1.); R = random.Random(seed); o = Vector((R.uniform(0, 99), R.uniform(0, 99), 0))
    for v in b.verts: d = 1 + .32 * noise.noise(v.co * .9 + o) + .10 * noise.noise(v.co * 2.6 + o); v.co = Vector((v.co.x * d, v.co.y * d * R.uniform(.999, 1.001), v.co.z * d * flat))
    d = bpy.data.meshes.new('stone'); b.to_mesh(d); b.free(); d.materials.append(m); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); return d
