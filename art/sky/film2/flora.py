# Film 2, recorded: what grows. Trees, grass, flowers and moss for the stage in stage.py (Blender, Cycles). Metres, z up, the foot of every plant at 0,0,0.
#   tree(kind, seed)   'oak' (big round crown), 'blossom' (pink), 'old' (thick trunk with moss)     -> an object: put(tree.data, ...) as often as you like
#   grass(kind, seed)  'meadow' (15 to 40 cm), 'tall' (60 to 110 cm, with seeds), 'fern'            -> an object, one clump
#   flower(kind, seed) 'daisy', 'buttercup', 'cornflower', 'lupin', 'foxglove', 'rose'               -> an object, one plant
#   mossy()            the paint of moss over stone or bark;  barky(moss)  the paint of a trunk
#   sway(o, t)         a small wind: turns the object a little, a function of the second and of its place
#   scatter(things, places)  places: [(x, y, z, turn, size)]
# The same seed gives the same plant. Every colour goes through mat() of the stage, so the front (grey night to morning) runs over all of it.
import numpy as np
from stage import *

def tris(name, V, F, C, mats, which=None):  # a big mesh from arrays: points, triangles, colours, paints
    d = bpy.data.meshes.new(name); V, F, C = np.asarray(V, np.float32), np.asarray(F, np.int32), np.asarray(C, np.float32); n = len(F)
    d.vertices.add(len(V)); d.vertices.foreach_set('co', V.ravel()); d.loops.add(n * 3); d.loops.foreach_set('vertex_index', F.ravel()); d.polygons.add(n); d.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 3)
    d.polygons.foreach_set('use_smooth', np.ones(n, bool)); [d.materials.append(m) for m in mats]; which is not None and d.polygons.foreach_set('material_index', np.asarray(which, np.int32))
    a = d.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C), np.float32)].astype(np.float32).ravel()); d.update(calc_edges=True); return d
class Heap:  # gathers parts of one plant
    def __init__(s): s.V, s.F, s.C, s.W, s.n = [], [], [], [], 0
    def add(s, V, F, C, w=0): V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); C = np.broadcast_to(np.asarray(C, float), V.shape); s.V.append(V); s.F.append(F + s.n); s.C.append(C); s.W.append(np.full(len(F), w)); s.n += len(V)
    def many(s, V, F, at, X, Y, Z, size, C, w=0):  # one small form, set down many times: at, axes and size per piece; C: (pieces, points, 3)
        m, k = len(at), len(V); P = (V[None, :, 0, None] * X[:, None] + V[None, :, 1, None] * Y[:, None] + V[None, :, 2, None] * Z[:, None]) * np.broadcast_to(np.asarray(size, float).reshape(-1, 1, 1), (m, 1, 1)) + at[:, None]
        s.add(P.reshape(-1, 3), (F[None] + (np.arange(m) * k)[:, None, None]).reshape(-1, 3), np.broadcast_to(C, (m, k, 3)).reshape(-1, 3), w)
    def done(s, name, mats): return tris(name, np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.C), mats, np.concatenate(s.W))
L = lambda *h: np.array([lin(x) for x in h]); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def loose(d): o = bpy.data.objects.new(d.name, d); return o
PAINT = {}
def paint(key, make):  # one paint for all plants of a kind; a new scene makes new ones
    try: m = PAINT.get(key); m and m.name
    except ReferenceError: m = None
    if m is None: m = PAINT[key] = make()
    return m
def vcol(n, wild=.0):  # the colour of the point, and every plant a little different
    c = n('VertexColor', layer_name='col').outputs[0]; r = n('ObjectInfo').outputs['Random']; return n('HueSaturation', {'Hue': n.math('ADD', .5, n.math('MULTIPLY', n.math('SUBTRACT', r, .5), .035 * wild)), 'Saturation': 1., 'Value': n.math('ADD', 1. - .16 * wild, n.math('MULTIPLY', r, .32 * wild)), 'Color': c}).outputs[0]
leafy = lambda: paint('leaf', lambda: mat('f_leaf', rough=.38, spec=.35, thin=.46, make=lambda n: vcol(n, .6)))
petals = lambda: paint('petal', lambda: mat('f_petal', rough=.55, spec=.2, thin=.42, sheen=.15, make=lambda n: vcol(n, .3)))
greens = lambda: paint('blade', lambda: mat('f_blade', rough=.42, spec=.35, thin=.44, make=lambda n: vcol(n, 1.)))
def moss_col(n, p): return n.ramp(n.noise(p, 11., 5.), [(.28, lin('#2f4418')), (.52, lin('#54702a')), (.75, lin('#8a9a48'))])
def barky(moss=.25, name='f_bark', a='#3b2c22', b='#8a7058'):
    def make(n):
        o = n('TexCoord').outputs['Object']; s = n('VectorMath', {0: o, 1: (1., 1., .22)}, operation='MULTIPLY').outputs[0]; c = n.ramp(n.noise(s, 9., 7., .62), [(.32, lin(a)), (.52, lin('#665040')), (.72, lin(b))]); up = n('SeparateXYZ', {0: n('NewGeometry').outputs['Normal']}); side = n.math('ADD', n.math('MULTIPLY', up.outputs[2], .55), n.math('MULTIPLY', up.outputs[1], .30)); low = n.math('MAXIMUM', n.math('SUBTRACT', 1., n.math('MULTIPLY', n('SeparateXYZ', {0: o}).outputs[2], .45)), 0.)
        k = n.math('SUBTRACT', n.math('ADD', n.math('ADD', side, n.math('MULTIPLY', low, .5)), n.math('MULTIPLY', n.noise(o, 3.2, 5.), 1.6)), 1.75 - 1.5 * moss); return n.col(n.math('MULTIPLY', k, 4., clamp=True), c, moss_col(n, o))
    m = mat(name, rough=.88, spec=.2, make=make); t = m.node_tree; b_ = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); n = Net.__new__(Net); n.t = t; o = n('TexCoord').outputs['Object']; s = n('VectorMath', {0: o, 1: (1., 1., .16)}, operation='MULTIPLY').outputs[0]
    v = n('TexVoronoi', {'Vector': n('VectorMath', {0: s, 1: n('VectorMath', {0: n.noise(o, 5., 3., out=1), 'Scale': .10}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0], 'Scale': 15.}, feature='DISTANCE_TO_EDGE').outputs[0]; h = n.math('ADD', n.math('MULTIPLY', n.math('MINIMUM', v, .16), 4.), n.math('MULTIPLY', n.noise(o, 38., 4.), .35)); n.put(b_.inputs['Normal'], n('Bump', {'Strength': .85, 'Distance': .03, 'Height': h})); return m
def mossy(stone='#8d8474', much=.6, name='f_moss'):
    def make(n): o = n('TexCoord').outputs['Object']; k = n.math('ADD', n('SeparateXYZ', {0: n('NewGeometry').outputs['Normal']}).outputs[2], n.math('MULTIPLY', n.math('SUBTRACT', n.noise(o, 2.8, 5.), .5), 2.2)); return n.col(n.math('MULTIPLY', n.math('SUBTRACT', k, .9 - much), 3.5, clamp=True), n.ramp(n.noise(o, 6., 6.), [(.3, tuple(x * .55 for x in lin(stone))), (.7, lin(stone))]), moss_col(n, o))
    return mat(name, rough=.95, sheen=.35, bump=(46., .8), make=make)

# ------------------------------------------------------------------ small forms
LEAF = (np.array([(0, 0, 0), (0, .34, .05), (0, .70, .03), (0, 1, -.10), (-.27, .30, .16), (-.23, .66, .13), (.27, .30, .16), (.23, .66, .13)]), np.array([(0, 1, 4), (4, 1, 5), (1, 2, 5), (5, 2, 3), (0, 6, 1), (6, 7, 1), (1, 7, 2), (7, 3, 2)]))  # along +y, the fold in the middle
def bloom5(n=5, cup=.35, w=.34):  # an open flower along +z, radius 1
    V, F, k = [(0, 0, 0)], [], 1
    for i in range(n):
        a = i / n * 2 * pi; e = lambda r, s, z: (r * cos(a) - s * sin(a), r * sin(a) + s * cos(a), z); V += [e(.55, -w, cup * .55), e(.55, w, cup * .55), e(.50, 0, cup * .22), e(.96, -w * .55, cup), e(.96, w * .55, cup), e(.90, 0, cup * .80)]; F += [(0, k + 2, k), (0, k + 1, k + 2), (k, k + 2, k + 5), (k, k + 5, k + 3), (k + 2, k + 1, k + 4), (k + 2, k + 4, k + 5)]; k += 6
    return np.array(V, float), np.array(F)
def frames(d, R, spin=None):  # axes for pieces that point along d: y = d, z = as far up as it goes, turned by chance
    y = unit(d); up = np.broadcast_to((0, 0, 1.), y.shape) + R.normal(0, .35, y.shape); x = unit(np.cross(y, up)); z = np.cross(x, y)
    if spin is not None: c, s = np.cos(spin)[:, None], np.sin(spin)[:, None]; x, z = x * c + z * s, z * c - x * s
    return x, y, z
def tube(H, P, r, sides, C, w=0, flare=None):  # a bent pipe through points P with radii r
    P = np.asarray(P, float); r = np.broadcast_to(np.asarray(r, float), len(P)); D = unit(np.gradient(P, axis=0)); X = unit(np.cross(D, (.31, .95, .12))); Y = np.cross(D, X); a = np.arange(sides) / sides * 2 * pi; m = np.ones((len(P), sides)) if flare is None else flare(P, a)
    V = P[:, None] + (X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]) * (r[:, None] * m)[..., None]; i, j = np.meshgrid(np.arange(len(P) - 1), np.arange(sides), indexing='ij'); q = (i * sides + j).ravel(); b = (i * sides + (j + 1) % sides).ravel(); H.add(V, np.concatenate([np.c_[q, b, b + sides], np.c_[q, b + sides, q + sides]]), C if np.ndim(C) == 1 else np.repeat(np.asarray(C), sides, 0), w)
def blade(H, at, a, h, bend, w, c0, c1, seg=5, w_=0, wave=0.):  # one blade of grass, folded along the middle
    v = np.linspace(0, 1, seg + 1); W = w * (1 - v ** 2.4) + .0004; o = bend * h * v ** 2; z = h * v * (1 - .22 * abs(bend) * v); side = wave * h * np.sin(v * 3.4); d = np.array((cos(a), sin(a), 0)); s = np.array((-sin(a), cos(a), 0)); M = np.asarray(at) + d * o[:, None] + s * side[:, None] + np.c_[0 * z, 0 * z, z]
    V = np.stack([M - s * W[:, None] + d * (W * .5)[:, None], M, M + s * W[:, None] + d * (W * .5)[:, None]], 1).reshape(-1, 3); F = [];
    for i in range(seg):
        for j in (0, 1): p = i * 3 + j; F += [(p, p + 1, p + 4), (p, p + 4, p + 3)]
    k = (v ** .8)[:, None]; H.add(V, F, np.repeat(np.asarray(c0) * (1 - k) + np.asarray(c1) * k, 3, 0), w_)
def leaves_on(H, R, at, d, n, size, C, spread=.9, droop=.25, w=0, long=.10):  # n leaves round every twig end
    m = len(at); u = R.random((m, n)); P = np.repeat(at, n, 0) - np.repeat(unit(d), n, 0) * (u.ravel()[:, None] * long * 2.6) + R.normal(0, long * .32, (m * n, 3)); D = unit(np.repeat(unit(d), n, 0) * .55 + R.normal(0, spread, (m * n, 3)) * .62 + (0, 0, -droop)); X, Y, Z = frames(D, R, R.normal(0, .45, m * n)); H.many(*LEAF, P, X, Y, Z, size * R.uniform(.70, 1.18, m * n), C(m, n), w)

# ------------------------------------------------------------------ trees
KIND = {  # height of the trunk, crown (height of the middle, half width, half height), masses of leaves (number, size), thickness of the trunk, twig ends, leaves per end
    'oak': dict(stem=2.3, crown=(5.7, 4.1, 3.2), mass=(24, 1.42), thick=.36, ends=4300, per=12, leaf=.165, green=('#3f6420', '#6f9130', '#a9b84a'), moss=.25),
    'blossom': dict(stem=1.7, crown=(4.1, 3.3, 2.1), mass=(20, 1.06), thick=.22, ends=3300, per=3, leaf=.085, green=('#6d7d3a', '#94a04c', '#b79a5c'), moss=.15),
    'old': dict(stem=3.0, crown=(7.0, 5.2, 3.5), mass=(24, 1.70), thick=.62, ends=4300, per=12, leaf=.185, green=('#36581e', '#5f842c', '#98ab42'), moss=.80)}
def tree(kind='oak', seed=0, rich=1.):
    K = KIND[kind]; R = np.random.default_rng(1000 + seed * 17 + len(kind)); H = Heap(); zc, rw, rh = K['crown']; nm, sm = K['mass']; lean = R.normal(0, .22, 2)
    # the masses of leaves: a big round crown in layers, with air between them
    B = [];
    for i in range(nm): u = (i + .5) / nm; y = 1 - 1.66 * u ** .92; a = i * 2.39996 + R.uniform(-.3, .3); q = math.sqrt(max(0, 1 - y * y)); r = R.uniform(.66, .84); B.append((cos(a) * q * rw * r + lean[0], sin(a) * q * rw * r + lean[1], zc + y * rh * r, sm * R.uniform(.74, 1.24)))
    B = np.array(B); P, up, top = [], [], K['stem'] * R.uniform(.92, 1.08)
    high_ = (zc + rh * .35) / top
    for i in range(23): v = i / 22 * high_; P.append((lean[0] * .5 * v ** 1.4 + .10 * K['thick'] * 4 * sin(v * 3.1 + seed), lean[1] * .5 * v ** 1.4 + .07 * sin(v * 2.2 + seed * 2), top * v)); up.append(i - 1)
    def reach(p, bow, steps):  # a new branch from the nearest wood to p
        A = np.array(P); d = np.linalg.norm(A - p, axis=1) + np.where(A[:, 2] < top * .80, 50, 0) + np.maximum(0, A[:, 2] - p[2] + .55 * np.hypot(A[:, 0] - p[0], A[:, 1] - p[1])) * 1.5; i = int(d.argmin()); a = A[i]; l = np.linalg.norm(p - a); c = (a + p) / 2 + np.array((0, 0, bow * l)) + R.normal(0, .07 * l, 3); n = max(1, min(steps, int(l / .16)))
        for s in range(1, n + 1): v = s / n; P.append(tuple(a * (1 - v) ** 2 + 2 * c * v * (1 - v) + p * v * v + (R.normal(0, .007 * l, 3) if s < n else 0))); up.append(i if s == 1 else len(P) - 2)
        return len(P) - 1
    for b in B[np.argsort(np.linalg.norm(B[:, :3] - np.array((0, 0, top)), axis=1))]: reach(b[:3] - np.array((0, 0, b[3] * .35)), .10 * (1 if b[2] > zc - 1 else -.2), 16)
    n = int(K['ends'] * rich); w = B[:, 3] ** 2; which = R.choice(nm, n, p=w / w.sum()); D = unit(R.normal(0, 1, (n, 3)) + (0, 0, .28)); D[:, 2] = np.where(D[:, 2] < -.45, -.45 * R.random(n), D[:, 2]); E = B[which, :3] + D * (B[which, 3] * (.62 + .42 * R.random(n) ** .6))[:, None] * (1, 1, .74); E += np.array([noise.noise_vector(Vector(e * 1.1)) for e in E]) * .22
    away = np.linalg.norm(E - B[which, :3], axis=1); ends = [reach(e, .06, 4) for e in E[np.argsort(away)]]; tip = np.array([P[i] for i in ends]); back = np.array([P[up[i]] for i in ends]); out = unit(tip - back) + unit(tip - np.array((lean[0], lean[1], zc - .8))) * .8
    # thickness: what a branch carries
    P = np.array(P); up = np.array(up); load = np.zeros(len(P)); load[ends] = 1.
    for i in range(len(P) - 1, 0, -1): load[up[i]] += load[i]
    rad = K['thick'] * (load / load[0]) ** .47; rad = np.maximum(rad, .0035); kids = {}
    for i in range(1, len(P)): kids.setdefault(int(up[i]), []).append(i)
    wood = (.5, .5, .5); gnarl = lambda Q, a: 1 + np.exp(-np.maximum(Q[:, 2], 0) / (.55 * K['thick'] / .36))[:, None] * (.55 + .42 * np.cos(a * 5 + seed)[None]) + .06 * np.sin(a[None] * 3 + Q[:, 2:3] * 2.3) + .035 * np.sin(a[None] * 7 - Q[:, 2:3] * 4.1)
    todo = [(0, None)]
    while todo:  # along every branch, as long as it goes on
        i, frm = todo.pop(); chain = [i]
        while i in kids: l = sorted(kids[i], key=lambda q: -load[q]); todo += [(q, i) for q in l[1:]]; i = l[0]; chain.append(i)
        Q = P[chain]; r = rad[chain]
        if frm is not None: Q = np.concatenate([P[[frm]], Q]); r = np.r_[min(rad[frm], r[0] * 1.35), r]
        else: Q = np.concatenate([Q[:1] - (0, 0, .25), Q]); r = np.r_[r[0], r]
        if len(Q) > 1: tube(H, Q, r, 40 if frm is None else 9 if r[0] > .05 else 5 if r[0] > .012 else 3, wood, 0, gnarl if frm is None else None)
    g = L(*K['green']); high = np.clip((tip[:, 2] - zc) / rh * .5 + .5, 0, 1); tone_ = R.random(len(tip)) * .55 + high * .45
    def greens_(m, k):
        q = np.clip(np.repeat(tone_, k) + R.normal(0, .16, m * k), 0, 1)[:, None]; c = np.where(q < .5, g[0] + (g[1] - g[0]) * q * 2, g[1] + (g[2] - g[1]) * (q * 2 - 1)); s = np.array((.86, 1., 1., 1.08, .94, .98, .94, .98))[None, :, None]; return c[:, None] * s
    leaves_on(H, R, tip, out, max(1, round(K['per'] * 1)), K['leaf'], greens_, w=1, long=.13 if kind != 'blossom' else .10)
    if kind == 'blossom':  # little balls of flowers all along the twigs
        k = 10; m = len(tip) * k; V, F = bloom5(); at = np.repeat(tip, k, 0) - np.repeat(unit(out), k, 0) * (R.random(m) * .34)[:, None] + R.normal(0, .055, (m, 3)); d = unit(R.normal(0, 1, (m, 3)) + (0, 0, .25) + np.repeat(unit(out), k, 0) * .5); X = unit(np.cross(d, R.normal(0, 1, (m, 3)))); Y = np.cross(d, X); p = L('#e07c9f', '#f6b7ca', '#fff0f2'); q = np.clip(np.repeat(tone_, k) + R.normal(0, .22, m), 0, 1)[:, None]; c = np.where(q < .45, p[0] + (p[1] - p[0]) * q / .45, p[1] + (p[2] - p[1]) * (q - .45) / .55); s = np.ones((1, len(V), 1)); s[0, 0] = .55; H.many(V, F, at, X, Y, d, R.uniform(.036, .054, m), c[:, None] * s, 2)
    o = loose(H.done(kind, [paint('bark' + kind, lambda: barky(K['moss'], 'f_bark_' + kind)), leafy(), petals()])); o['ends'] = len(tip); return o

# ------------------------------------------------------------------ grass, fern
def grass(kind='meadow', seed=0):
    R = np.random.default_rng(50 + seed * 7 + len(kind)); H = Heap(); tone = [L('#33521a', '#7f9a3a'), L('#3b5c1e', '#93a848'), L('#46632a', '#a9b25a'), L('#2f5220', '#6d9142')]; one = tone[seed % 4]
    if kind == 'fern':
        for j in range(9):
            a = j / 9 * 2 * pi + R.uniform(-.25, .25); l = R.uniform(.50, .85); n = 26; v = np.linspace(.04, 1, n); lift = R.uniform(.9, 1.25); Q = np.c_[np.cos(a) * l * v * (1 + .1 * v), np.sin(a) * l * v * (1 + .1 * v), l * (lift * v - 1.0 * v ** 2.1)]; tube(H, Q, .0045 * (1 - .85 * v), 4, L('#7d8f3e')[0]); T_ = unit(np.gradient(Q, axis=0)); S = unit(np.cross(T_, (0, 0, 1.)))
            for s in (-1, 1): X, Y, Z = frames(unit(S * s + T_ * .45), R); w = .30 * l * np.sin(np.clip(v * .93 + .10, 0, 1) * pi) ** .8 * (1 - .35 * v) + .01; f = LEAF[0] * (.62, 1, .55); q = np.clip(.35 + .5 * v + R.normal(0, .08, n), 0, 1)[:, None]; c = L('#4a7026')[0] * (1 - q) + L('#a3b850')[0] * q; H.many(f, LEAF[1], Q, X, Y, Z, w, np.repeat(c[:, None], 8, 1))
        return loose(H.done('fern%d' % seed, [greens()]))
    n, h0, h1, w, spread = (46, .13, .40, .0030, .070) if kind == 'meadow' else (54, .45, 1.05, .0040, .085)
    for i in range(n):
        c = one if R.random() < .75 else tone[R.integers(4)]; k = R.uniform(.82, 1.16); r = abs(R.normal(0, spread)); b = R.uniform(0, 6.3); blade(H, (r * cos(b), r * sin(b), -.02), b + R.normal(0, .9), R.uniform(h0, h1) * (1 - 1.4 * r), R.uniform(.12, .95) * (1.0 if kind == 'meadow' else .75), w * R.uniform(.7, 1.3), c[0] * k, c[1] * k * (1.12, 1, .9) if R.random() < .2 else c[1] * k, 5 if kind == 'meadow' else 7, 0, R.normal(0, .05))
    for i in range((0, 1, 0, 2)[seed % 4] if kind == 'meadow' else 11):  # thin stalks with seeds
        h = R.uniform(.34, .52) if kind == 'meadow' else R.uniform(.80, 1.20); a = R.uniform(0, 6.3); v = np.linspace(0, 1, 8); b = R.uniform(.12, .40); r = R.uniform(0, spread); Q = np.c_[r * cos(a) + np.cos(a) * b * h * v ** 2.2, r * sin(a) + np.sin(a) * b * h * v ** 2.2, h * v * (1 - .1 * b * v)]; straw = L('#8a9a4c', '#c9b77c'); tube(H, Q, .0011, 3, straw[0]); m = 16 if kind == 'meadow' else 34; u = R.uniform(.72, 1, m); at = np.stack([np.interp(u, v, Q[:, j]) for j in range(3)], 1); X, Y, Z = frames(unit(R.normal(0, .5, (m, 3)) + (0, 0, 1.1)), R); H.many(LEAF[0] * (.8, 1, 1), LEAF[1], at, X, Y, Z, R.uniform(.012, .022, m) * (1 if kind == 'meadow' else 1.5), straw[1] * R.uniform(.8, 1.15, (m, 1, 1)) * np.ones((1, 8, 1)))
    return loose(H.done('%s%d' % (kind, seed), [greens()]))

# ------------------------------------------------------------------ flowers
def flower(kind='daisy', seed=0):
    R = np.random.default_rng(300 + seed * 11 + len(kind) * 3 + ord(kind[0])); H = Heap(); G = L('#3f6424', '#7f9a40'); X3 = np.eye(3)
    def stalk(h, r=.0016, bend=None, base=None, a=None): a = R.uniform(0, 6.3) if a is None else a; b = R.uniform(.08, .30) if bend is None else bend; v = np.linspace(0, 1, 8); b0 = R.normal(0, .02, 2) if base is None else base; Q = np.c_[b0[0] + cos(a) * b * h * v ** 1.8, b0[1] + sin(a) * b * h * v ** 1.8, h * v - .01]; tube(H, Q, r * (1.2 - .4 * v), 4, G[0] * .5 + G[1] * .5); return Q
    def foot(n, l, wide=.9): d = np.c_[R.normal(0, 1, (n, 2)), R.uniform(.25, .9, n)]; x, y, z = frames(d, R); k = R.random((n, 1, 1)); H.many(LEAF[0] * (wide, 1, 1.4), LEAF[1], R.normal(0, .012, (n, 3)) * (1, 1, 0), x, y, z, R.uniform(.6, 1.1, n) * l, G[0] * (1 - k) + G[1] * k)
    def side(Q, n, l, lo=.1, hi=.8, wide=.6): v = np.linspace(0, 1, len(Q)); u = R.uniform(lo, hi, n); at = np.stack([np.interp(u, v, Q[:, j]) for j in range(3)], 1); x, y, z = frames(np.c_[R.normal(0, 1, (n, 2)), R.uniform(.2, .8, n)], R); k = R.random((n, 1, 1)); H.many(LEAF[0] * (wide, 1, 1), LEAF[1], at, x, y, z, R.uniform(.7, 1.1, n) * l, G[0] * (1 - k) + G[1] * k)
    def axes(d): d = unit(np.asarray(d, float)); x = unit(np.cross(d, (.2, .97, .1))); return x, np.cross(d, x), d
    def head(at, d, r, n, col, heart, cup=.10, w=.16, layers=1, dome=.30, dr=.27):  # a ring of petals (each folded lengthwise) round a small dome
        x, y, z = axes(d)
        for q in range(layers):
            a = np.arange(n) / n * 2 * pi + q * pi / n + R.normal(0, .05, n); Y = x * np.cos(a)[:, None] + y * np.sin(a)[:, None]; u = cup + q * .25 + R.normal(0, .07, n); Y2 = unit(Y + z * u[:, None]); Z2 = unit(z - Y * u[:, None]); X2 = np.cross(Y2, Z2); f = LEAF[0].copy(); f[:, 0] *= w / .25; f[7, 0] *= 1.12; f[5, 0] *= 1.12; f[:, 2] *= .45; f[3] = (0, .97, .0); c = np.asarray(col[0]) * R.uniform(.9, 1.05, (n, 1, 1)) * np.ones((1, 8, 1)); c[:, 0] = col[1]; H.many(f, LEAF[1], np.repeat((np.asarray(at) + z * .002)[None], n, 0) + Y * r * .10, X2, Y2, Z2, r * R.uniform(.88, 1.06, n) * (1 - .22 * q), c, 1)
        a = np.arange(10) / 10 * 2 * pi; V = [np.asarray(at) + z * r * dome]; F = []; rr = r * dr
        for k, (s, t) in enumerate([(.55, .82), (.92, .42), (1., 0)]): V += [np.asarray(at) + (x * cos(b) + y * sin(b)) * rr * s + z * r * dome * t for b in a]
        for j in range(10): F.append((0, 1 + j, 1 + (j + 1) % 10)); F += [q for k in (0, 1) for p in [1 + k * 10 + j] for o in [1 + k * 10 + (j + 1) % 10] for q in ((p, p + 10, o + 10), (p, o + 10, o))]
        H.add(V, F, np.r_[np.asarray(heart)[None] * 1.15, np.repeat(np.asarray(heart)[None] * [1.], 30, 0) * np.repeat([1.05, .92, .70], 10)[:, None]], 1)
    if kind == 'daisy':
        foot(9, .07)
        for i in range(R.integers(2, 5)): Q = stalk(R.uniform(.16, .34), base=R.normal(0, .025, 2)); head(Q[-1], Q[-1] - Q[-3] + R.normal(0, .02, 3) + (0, 0, .03), R.uniform(.017, .023), 19, (L('#fbf8f0')[0], L('#e9e6d6')[0]), L('#e8a50f')[0], w=.13)
    elif kind == 'buttercup':
        foot(7, .08, 1.3)
        for i in range(R.integers(3, 6)): Q = stalk(R.uniform(.22, .44), .0013, base=R.normal(0, .025, 2)); side(Q, 3, .05); head(Q[-1], Q[-1] - Q[-3] + R.normal(0, .03, 3), R.uniform(.014, .019), 5, (L('#f9c616')[0], L('#e09a08')[0]), L('#b9a020')[0], cup=.75, w=.42, dome=.35)
    elif kind == 'cornflower':
        for i in range(R.integers(3, 6)): Q = stalk(R.uniform(.34, .62), .0014, base=R.normal(0, .03, 2)); side(Q, 8, .09, .05, .9, .22); head(Q[-1], Q[-1] - Q[-3] + R.normal(0, .02, 3), R.uniform(.020, .026), 11, (L('#3f63d8')[0], L('#27379c')[0]), L('#4a2f8c')[0], cup=.55, w=.20, layers=2, dome=.5)
    elif kind in ('lupin', 'foxglove'):
        lup = kind == 'lupin'
        for i in range(R.integers(2, 4) if lup else 1 + seed % 2):
            h = R.uniform(.52, .82) if lup else R.uniform(.95, 1.45); Q = stalk(h, .0035, R.uniform(.02, .10), R.normal(0, .06, 2)); v = np.linspace(0, 1, 8); n = 110 if lup else 34; u = np.linspace(.46 if lup else .38, .99, n); at = np.stack([np.interp(u, v, Q[:, j]) for j in range(3)], 1); k = (u - u[0]) / (u[-1] - u[0]); a = np.arange(n) * 2.39996 if lup else R.normal(1.2 + i, .75, n)
            d = np.c_[np.cos(a), np.sin(a), (.55 * k + .1) if lup else (-.75 + .9 * k)]; X, Y, Z = frames(d, R); size = (.050 * (1 - .66 * k ** 1.5)) if lup else (.070 * (1 - .74 * k ** 1.5)); q = k[:, None, None]
            if lup: p = [L('#5a49b8', '#9a86dc', '#cfc3f0'), L('#b2508f', '#dd8fbc', '#f5cfe2'), L('#4a5cc0', '#8fa0e4', '#e8e6fa')][seed % 3]; c = p[0] * (1 - q) + p[1] * q; f = LEAF[0] * (1.25, 1, 2.2); s = np.ones((1, 8, 1)); s[0, 3] = 1.25; H.many(f, LEAF[1], at, X, Y, Z, size, np.clip(c * s, 0, 1), 1); H.many(f * (.8, .8, -1), LEAF[1], at + Z * .006, X, Y, Z, size, (p[1] * (1 - q) + p[2] * q) * s, 1)
            else:  # bells
                e = np.arange(8) / 8 * 2 * pi; prof = [(.02, .10), (.25, .24), (.62, .27), (.88, .30), (1., .42)]; V = np.array([(r * cos(b), y, r * sin(b)) for y, r in prof for b in e]); F = np.array([t for m in range(4) for j in range(8) for t in ((m * 8 + j, m * 8 + (j + 1) % 8, m * 8 + 8 + (j + 1) % 8), (m * 8 + j, m * 8 + 8 + (j + 1) % 8, m * 8 + 8 + j))]); p = [L('#a8407e', '#e79ac4'), L('#c86a9c', '#f7d9e6')][seed % 2]; c = np.repeat(np.linspace(0, 1, 5), 8)[None, :, None]; H.many(V, F, at, X, Y, Z, size, p[0] * (1 - c) + p[1] * c, 1)
            m = 9 if lup else 12
            for t in np.linspace(.08, .42, m): b = R.uniform(0, 6.3); p0 = np.array([np.interp(t, v, Q[:, j]) for j in range(3)]); d0 = np.array((cos(b), sin(b), .45)); hand = 8 if lup else 1; e = p0 + d0 * (.07 if lup else .0); lup and tube(H, np.array([p0, (p0 + e) / 2, e]), .0012, 3, G[1]); z = np.arange(hand) / 8 * 2 * pi; dd = np.c_[np.cos(z), np.sin(z), np.full(hand, .25)] if lup else d0[None]; X, Y, Z = frames(dd, R); H.many(LEAF[0] * (.55 if lup else 1.1, 1, 1), LEAF[1], np.repeat(e[None], hand, 0), X, Y, Z, .065 if lup else .20 * (1.2 - t), G[0] * .5 + G[1] * .5)
    elif kind == 'rose':  # a bush of wild roses
        n = 26; tips = []
        for i in range(n): a = R.uniform(0, 6.3); l = R.uniform(.45, .95); v = np.linspace(0, 1, 7); f = R.uniform(.35, .9); Q = np.c_[np.cos(a) * f * l * v ** 1.2, np.sin(a) * f * l * v ** 1.2, l * (1.35 * v - .55 * v ** 2.2)]; tube(H, Q, .004 * (1.1 - .7 * v), 4, L('#5d6a34')[0]); side(Q, 26, .060, .15, 1., .95); tips += [Q[j] for j in (3, 4, 5, 6)]
        for t in tips:
            if R.random() < .72: q = R.random(); c = L('#d5557f', '#f1a3b9', '#fbe3e6'); col = c[0] * (1 - q) + c[1] * q if q < .7 else c[2]; head(t + R.normal(0, .035, 3), np.array((t[0], t[1], .5)) + R.normal(0, .25, 3), R.uniform(.026, .038), 5, (col, c[2]), L('#e3a51c')[0], cup=.35, w=.46, layers=1 + (R.random() < .5), dome=.22, dr=.22)
    else: raise ValueError(kind)
    return loose(H.done('%s%d' % (kind, seed), [greens(), petals()]))

# ------------------------------------------------------------------ setting down, wind
def scatter(things, places, seed=0, tilt=.10, to=None):
    R = random.Random(seed); l = []
    for x, y, z, a, s in places: t = R.choice(things); o = put(t.data, (x, y, z), (R.gauss(0, tilt), R.gauss(0, tilt), a), s, to=to); o['rest'] = tuple(o.rotation_euler); l.append(o)
    return l
def sway(o, t, much=.05):  # t: the second of the song. Waves of wind go over the field
    x, y, _ = o.location; r = o.get('rest') or (0, 0, o.rotation_euler[2]); g = .5 + .5 * sin(t * .9 - x * .35 - y * .22); o.rotation_euler = (r[0] + much * g * sin(t * 1.7 + x * 1.3 + y), r[1] + much * (g + .3 * sin(t * 2.3 + x * 2.1 - y)), r[2])
