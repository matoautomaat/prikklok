"""WOLKENTUIN, the lands: the shell of the great flying lion turtle a land lies on, its far versions (a castle, a dark house, a fair or the isles on the
back) and the paper-sail boat with its jetty. All shapes are our own and made here with numbers: soft bodies as distance fields, the shell as
a net round the oval of the land.

    python turtle.py <out.pack> [--fast]      (python with bpy: only used to thin out the nets)
The pack has the format of garden.py / pieces.js. The turtle is written at 1/8 of its size (echo/travel.js makes it 8 times larger): SCALE.
x is the way to the head, y up, z to the side; the oval of the land is 150 x 110 m at y = 0.
"""
# This is the recipe of the stone lion of Bellwater: python stone/turtle.py ../../web/sky/assets/stone_turtle.pack
import sys, os, math, gzip, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]   # the ones beside it first, the rest from art/sky
SCALE, HX, HZ = 8.0, 75.0, 55.0
PI, TAU = math.pi, math.tau
A = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def noise(P, f, seed=0):
    """soft noise from a few turned waves, -1..1"""
    r = np.random.default_rng(seed + 77); s = 0
    for i in range(6): d = unit(r.normal(size=3)); s = s + np.sin(P @ (d * f * (1 + .35 * i)) + r.uniform(0, TAU)) * (.9 ** i)
    return s / 3.1
# ------------------------------------------------------------------ soft bodies
def ell(c, r, turn=None):
    c, r = A(*c), A(*r)
    def f(P): q = P - c; q = q @ turn if turn is not None else q; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def cone(a, b, ra, rb):
    """a round stick from a to b, thick ra and rb"""
    a, b = A(*a), A(*b); d = b - a; L = max(d @ d, 1e-9)
    def f(P): q = P - a; t = np.clip((q @ d) / L, 0, 1); return np.linalg.norm(q - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return f
def lock(pts, r, k=.6):
    """a tuft: sticks along a line, from thick to thin"""
    pts = [A(*p) for p in pts]; n = len(pts) - 1; R = [r[0] + (r[1] - r[0]) * (i / n) ** 1.25 for i in range(n + 1)]; fs = [cone(pts[i], pts[i + 1], R[i], R[i + 1]) for i in range(n)]
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = np.minimum(d, g(P))
        return d
    return f
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
class Body:
    """parts with a paint: [(field, softness, name)]; the first of every name also tells the paint where it is"""
    def __init__(s): s.parts = []
    def add(s, f, k=1.0, name='skin'): s.parts.append((f, k, name)); return s
    def __call__(s, P):
        d = None
        for f, k, n in s.parts:
            if n == 'cut': d = -smin(-d, f(P), k) if d is not None else None; continue
            v = f(P); d = v if d is None else smin(d, v, k)
        return d
    def near(s, P, name): l = [f(P) for f, k, n in s.parts if n == name]; return np.min(l, 0) if l else np.full(P.shape[:-1], 1e3)
def net(f, lo, hi, h):
    """surface nets: a point in every cell the surface goes through, a square for every edge it crosses"""
    lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    G = np.empty(n)
    for i in range(0, n[0], 16): X = np.stack(np.meshgrid(ax[0][i:i + 16], ax[1], ax[2], indexing='ij'), -1); G[i:i + 16] = f(X)
    s = G < 0; c = np.zeros(n - 1, int); sh = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]; cut = lambda q: tuple(slice(o, m - 1 + o) for o, m in zip(q, n))
    for q in sh: c += s[cut(q)]
    on = (c > 0) & (c < 8); idx = np.full(n - 1, -1); idx[on] = np.arange(on.sum()); cell = np.argwhere(on); P = np.zeros((len(cell), 3)); W = np.zeros(len(cell)); v = {q: G[tuple((cell + A(*q).astype(int)).T)] for q in sh}
    for q in sh:
        for a in range(3):
            if q[a]: continue
            e = list(q); e[a] = 1; e = tuple(e); x, y = v[q], v[e]; k = (x < 0) != (y < 0); t = np.where(k, x / np.where(k, x - y, 1), 0); p = np.tile(A(*q), (len(cell), 1)); p[:, a] += t; P += p * k[:, None]; W += k
    P = lo + (cell + P / W[:, None]) * h; F = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3; u = [slice(0, m - 1) for m in n]; w = list(u); u[a] = slice(0, n[a] - 1); lo_, hi_ = [slice(None)] * 3, [slice(None)] * 3; lo_[a], hi_[a] = slice(0, n[a] - 1), slice(1, n[a]); x = s[tuple(lo_)] != s[tuple(hi_)]
        E = np.argwhere(x); E = E[(E[:, b] > 0) & (E[:, d] > 0) & (E[:, b] < n[b] - 1) & (E[:, d] < n[d] - 1)]
        def at(i, j): q = E.copy(); q[:, b] -= i; q[:, d] -= j; return idx[tuple(q.T)]
        Q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1); flip = s[tuple(E.T)]; Q[~flip] = Q[~flip][:, ::-1]; F.append(Q)
    Q = np.concatenate(F); return P, np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]
def thin(P, T, many):
    """fewer triangles (Blender's decimate)"""
    if len(T) <= many: return P, T
    import bpy
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], T.tolist()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = many / len(T); m.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(ob); return V, F
def grad(f, P, e=.12): return unit(np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], -1))
def soft(f, P, N, reach=(1.2, 3, 6)):
    """how open it lies: 0 in a fold, 1 free"""
    o = 1
    for r in reach: o = o * mix(1, np.clip(f(P + N * r) / r, 0, 1), .42)
    return o
# ------------------------------------------------------------------ what the pack is made of
OUT, SC = {}, {}
def put(name, kind, P, N, C, T, tile=9.0, uv=None, scale=SCALE):
    """tile: metres one picture is wide (kept a quarter of that: the pack counts to 15; the picture is set 4 times). Without uv the picture is laid on from the nearest side, per triangle"""
    P, N, C, T = np.asarray(P, float), np.asarray(N, float), np.clip(np.asarray(C, float), 0, 1), np.asarray(T, int); C = np.broadcast_to(C, P.shape)
    if uv is None:
        g = np.abs(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); ax = np.argmax(g * [1, 1.1, 1], 1); i = T.reshape(-1); a = np.repeat(ax, 3); q = P[i]; U = np.stack([np.where(a == 0, q[:, 2], q[:, 0]), np.where(a == 1, q[:, 2], -q[:, 1])], 1) / tile; P, N, C, T = q, N[i], C[i], np.arange(len(i)).reshape(-1, 3)
    else: U = np.asarray(uv, float)
    U = (U - np.floor(U.min(0))) / 4; o = OUT.setdefault(name, {}); q = o.get(kind); new = [P / scale, N, U, C, T]; SC[name] = scale
    o[kind] = new if q is None else [np.r_[q[i], new[i]] for i in range(4)] + [np.r_[q[4], new[4] + len(q[0])]]
def write(dst):
    import garden as G
    items = []
    for n, o in OUT.items(): items.append((n, {k: tuple(v) for k, v in o.items()}))
    b = G.glb(items, {}).replace(b'"lt_', b'"ls_').replace(b'"lb_', b'"sb_'); g = gzip.compress(b, 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(g) // 1000, 'kB', {n: sum(len(v[4]) for v in o.values()) for n, o in OUT.items()})
FAST = '--fast' in sys.argv
# ------------------------------------------------------------------ the colours: warm sand and gold, old jade, moss
SAND, CREAM, GOLD, RUST, JADE, DEEP, MOSS, LIME, NOSE, HORN, STONE, SLATE = [hexc(s) for s in ('#E3BE86', '#F8E8C6', '#E2A552', '#B8693C', '#6FA58C', '#3F6E68', '#7FA648', '#B2D06A', '#6A4450', '#F3E6CC', '#C9B79A', '#8C8274')]

def head():
    b = Body(); H = A(28, 9, 0); r = np.random.default_rng(4)
    at = lambda x, y, z: H + A(x, y, z)
    b.add(cone((-10, -3, 0), (12, 3, 0), 11.5, 10), 1, 'neck').add(cone((12, 3, 0), at(-2, -1, 0), 10, 9.5), 3, 'neck')
    b.add(ell(at(0, 1, 0), (11, 10, 11)), 4, 'face').add(ell(at(4, -3.6, 7), (5.6, 5, 4.2)), 3, 'face').add(ell(at(4, -3.6, -7), (5.6, 5, 4.2)), 3, 'face')
    b.add(cone(at(5, 4.4, 0), at(14.5, .6, 0), 3.6, 3.0), 2.5, 'face').add(ell(at(10.5, -2.6, 0), (7, 5, 6.6)), 2.5, 'muzzle')
    b.add(ell(at(9.6, -8.0, 0), (6.4, 2.9, 4.6)), .8, 'chin')
    for s in (-1, 1):
        b.add(ell(at(14.2, -3.6, s * 2.7), (3.9, 3.3, 3.3)), .5, 'muzzle')
        b.add(cone(at(9.6, 7.0, s * 2.6), at(6.2, 6.5, s * 8.2), 1.75, 1.15), 1.3, 'brow').add(ell(at(9.6, 1.9, s * 5.4), (2.75, 2.6, 2.75)), .7, 'cut')
        b.add(cone(at(8.9, -1.0, s * 7.9), at(11.2, -.7, s * 3.6), .75, .5), .9, 'face')
        b.add(ell(at(-2.5, 10.8, s * 8.2), (2.3, 4.4, 3.8)), 1.2, 'ear').add(ell(at(-.6, 11.2, s * 8.4), (1.7, 3.0, 2.5)), .5, 'cut')
    b.add(ell(at(17.0, -.5, 0), (1.9, 1.7, 2.9)), .5, 'nose')
    for ring, (x0, R, L, n, w) in enumerate(((1.6, 9.0, 7.4, 15, 2.9), (-3.4, 9.8, 9.6, 14, 3.5), (-9, 9.6, 11, 12, 4.0))):
        for i in range(n):
            a = (i + .5 * (ring % 2)) / n * TAU + r.normal() * .05; o = A(0, math.cos(a), math.sin(a) * 1.04); l = L * r.uniform(.86, 1.14) * (1.18 if o[1] < -.3 else 1); side = np.cross(o, A(1, 0, 0)) * r.uniform(-1, 1) * .22; p = at(x0, .6, 0) + o * R; back = A(-1, 0, 0)
            if ring == 0 and abs(math.atan2(o[2], -o[1])) < .55: continue        # room for the beard
            q = [p - o * 1.5, p + (o * .46 + back * .30 + side * .5) * l * .4, p + (o * .66 + back * .95 + side * 1.4) * l * .72, p + (o * .60 + back * 1.62 + side * 2.2) * l * .98, p + (o * .86 + back * 2.05 + side * 2.4) * l * 1.08]; b.add(lock(q, (w * 1.12, .28)), 1.5, 'mane')      # swept back by the wind, with a point that lifts a little
    for z, l in ((0, 10.5), (-2.3, 8.6), (2.3, 8.6), (-4.4, 6), (4.4, 6)): b.add(lock([at(8.4 - abs(z) * .4, -9.4, z), at(8.0 - abs(z) * .4, -10.6 - l * .35, z * 1.2), at(6.8 - abs(z) * .5, -10.6 - l * .7, z * 1.25), at(7.6 - abs(z) * .5, -10.8 - l, z * 1.1)], (2.0, .4)), .7, 'beard')
    P, T = net(b, (-13, -30, -30), (49, 38, 30), .85 if FAST else .55); keep = P[T].mean(1)[:, 0] > -9; T = T[keep]; P, T = thin(P, T, 11200)
    N = grad(b, P); o = soft(b, P, N); q = P - H; y = N[:, 1]
    d = {k: b.near(P, k) for k in ('face', 'muzzle', 'nose', 'mane', 'beard', 'brow', 'chin', 'ear', 'neck')}; W = lambda k, w=1.0: sm(w, -.2, d[k])[:, None]
    n1 = noise(P, .55, 1)[:, None]; n2 = noise(P, .16, 2)[:, None]; C = np.tile(SAND, (len(P), 1)) * (1 + .05 * n1)
    C = mix(C, JADE * 1.02, sm(-.35, .5, n2) * W('neck', 1.5) * .8); C = mix(C, mix(GOLD, RUST, sm(-.2, .9, n2)), sm(1.5, 7, q[:, 1:2]) * W('face') * .42); C = mix(C, CREAM, W('muzzle', .9) * .95); C = mix(C, CREAM * .97, W('chin', .8) * .9); C = mix(C, CREAM, W('brow', .4) * .75)
    out = np.linalg.norm(q[:, 1:] / 1.0, axis=1)[:, None]; mane = W('mane', .35) * (1 - W('muzzle', .1)); strand = .5 + .5 * np.sin(np.arctan2(q[:, 2:3], q[:, 1:2]) * 23 + 2.2 * n2 + .22 * q[:, 0:1]); tip = sm(12.5, 21, out + n1 * 1.6 - .12 * q[:, 0:1]); C = mix(C, mix(mix(mix(RUST, GOLD, .25), GOLD * 1.04, sm(9, 14.5, out)), mix(LIME, MOSS, .25), tip * .62) * mix(.70, 1.10, strand), mane); C = mix(C, mix(CREAM, LIME, sm(-13, -21, q[:, 1:2]) * .8), W('beard', .5)); C = mix(C, NOSE, sm(.35, -.1, d['nose'])[:, None])
    for s in (-1, 1):
        e = P - (H + A(9.6, 1.9, s * 5.4)); C = mix(C, hexc('#6E4A44'), sm(3.6, 2.9, np.linalg.norm(e, axis=1))[:, None] * .72); e2 = P - (H + A(-.2, 11.2, s * 8.4)); C = mix(C, hexc('#D98F7C'), sm(2.9, 2.2, np.linalg.norm(e2, axis=1))[:, None] * .8)
    mouth = np.exp(-((q[:, 1] + 6.0 - .085 * np.abs(q[:, 2]) ** 1.6 + .02 * np.clip(q[:, 0] - 12, -9, 9)) / .42) ** 2) * (q[:, 0] > 6.2) * (np.abs(q[:, 2]) < 6.4); C = mix(C, hexc('#7A4B48'), mouth[:, None] * .85)
    mid = np.exp(-(q[:, 2] / .32) ** 2) * (q[:, 0] > 15) * (q[:, 1] < -1.6) * (q[:, 1] > -6); C = mix(C, hexc('#7A4B48'), mid[:, None] * .7)
    P = P + N * (strand - .55) * mane * .75; w = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); Nw = np.zeros_like(P); [np.add.at(Nw, T[:, k], w) for k in range(3)]; N = unit(mix(N, unit(Nw) * np.sign((unit(Nw) * N).sum(1, keepdims=True)), mane * .85))      # strands: grooves in the mane
    for i in range(3):                                                                     # freckles where the whiskers would be
        for s in (-1, 1): e = np.linalg.norm(P - (H + A(15.8 - i * 1.3, -2.9 - (i % 2) * 1.3, s * (4.3 + i * .75))), axis=1); C = mix(C, RUST, sm(.55, .3, e)[:, None] * .6)
    moss = sm(.35, .9, y + .45 * n2[:, 0])[:, None] * sm(-.2, .6, n1) * mix(.75, .25, W('muzzle')); C = mix(C, mix(MOSS, LIME, sm(-1, 1, n1)), moss * .62); C = C * mix(.52, 1.06, o)[:, None]
    put('lt_head', 'skin', P, N, C, T)
    # the eyes: a ball with a painted iris, and a lid that turns over it (its own piece, origin in the middle of the eye)
    n, m = 17, 18; th = np.linspace(0, PI * .62, n); ph = np.linspace(0, TAU, m + 1); look = unit(A(1, -.02, .22))
    for s in (-1, 1):
        d0 = unit(look * [1, 1, s]); u = unit(np.cross(d0, A(0, 1, 0))); v = np.cross(u, d0); D = (np.cos(th)[:, None, None] * d0 + np.sin(th)[:, None, None] * (np.cos(ph)[None, :, None] * u + np.sin(ph)[None, :, None] * v)); c = H + A(9.35, 1.85, s * 5.35); P = c + D * 2.5; k = np.degrees(th)[:, None] * np.ones((1, m + 1))
        C = np.zeros(P.shape) + hexc('#F6EEDC'); C[k < 57] = hexc('#A85C28'); C[k < 50] = hexc('#EFA63E'); C[k < 31] = hexc('#38222E'); C[k > 80] = hexc('#8A5A50'); up = sm(-.2, 1, D[..., 1:2]); C = np.where((k < 57)[..., None] & (k >= 31)[..., None], C * mix(1.18, .66, up), C)
        gl = np.linalg.norm(D - unit(d0 + v * .34 + u * .26 * s), axis=-1) < .20; C[gl] = A(1, 1, 1); I = np.arange(n * (m + 1)).reshape(n, m + 1); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X = P.reshape(-1, 3); w = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((np.einsum('ij,ij->i', w, X[T[:, 0]] - c) < 0)[:, None], T[:, ::-1], T)
        put('lt_head', 'eye', X, D.reshape(-1, 3), C.reshape(-1, 3), T, uv=np.zeros((len(X), 2)))
    a = np.linspace(-PI / 2, PI / 2, 13); b2 = np.linspace(0, PI * .52, 8); D = np.stack([np.cos(b2)[:, None] * np.cos(a), np.sin(b2)[:, None] * np.cos(a) * 1.0, np.ones((8, 1)) * np.sin(a)], -1); P = D * 2.72; X = P.reshape(-1, 3); I = np.arange(8 * 13).reshape(8, 13); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); w = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((np.einsum('ij,ij->i', w, X[T].mean(1)) < 0)[:, None], T[:, ::-1], T)
    C = np.tile(SAND * 1.03, (len(X), 1)); C[:13] = hexc('#7A4B48'); put('lt_lid', 'skin', X, D.reshape(-1, 3), C, T)
    return b
def scales(P, N, C, f=.42, col=JADE, dark=DEEP, on=1.0):
    """painted scales, like roof tiles, along x"""
    a = np.arctan2(P[:, 2], P[:, 1]) * 5.2; r = P[:, 0] * f; row = np.floor(r); q = r - row; x = a + (row % 2) * .5; x = x - np.floor(x) - .5; edge = sm(.10, .34, 1 - q - .55 * (1 - 4 * x * x) + .12)[:, None]; return mix(C, mix(dark, col, mix(.25, 1.1, edge)), on)
def arm():
    b = Body(); b.add(cone((-6, 2, 0), (10, .5, 0), 8.6, 7.2), 2, 'arm').add(cone((10, .5, 0), (25, -1.5, 0), 7.2, 5.6), 3, 'arm'); r = np.random.default_rng(8)
    for i in range(5): a = -.9 + i * .45; p = A(6 + i * 2.6, 1 - i * .2, 6.2); b.add(lock([p, p + A(-1.5, .5 + a, 4.2), p + A(-5.5, .8 + a * 2, 7.6), p + A(-9.5, 1.5 + a * 2.6, 8.4)], (2.8, .4)), 1.0, 'tuft')
    P, T = net(b, (-9, -12, -11), (33, 13, 20), 1.0 if FAST else .62); T = T[P[T].mean(1)[:, 0] > -4]; P, T = thin(P, T, 1500); N = grad(b, P); o = soft(b, P, N); n1 = noise(P, .5, 5)[:, None]; n2 = noise(P, .18, 6)[:, None]; C = np.tile(SAND, (len(P), 1)) * (1 + .05 * n1)
    top = sm(-.25, .35, N[:, 1] + .2 * n2[:, 0])[:, None]; C = mix(C, scales(P, N, C), top * .85); C = mix(C, mix(GOLD, LIME, sm(8, 14, P[:, 2:3])), sm(.5, 0, b.near(P, 'tuft'))[:, None]); C = mix(C, mix(MOSS, LIME, .4 + .4 * n1), sm(.55, .95, N[:, 1] + .3 * n2[:, 0])[:, None] * .55); put('lt_arm', 'skin', P, N, C * mix(.55, 1.05, o)[:, None], T)
def paw():
    b = Body(); b.add(cone((-1, 0, 0), (5, -.6, 0), 5.9, 5.6), 2, 'arm').add(ell((8.5, -1.2, 0), (9.2, 4.5, 8.4)), 3, 'pad')
    for i, z in enumerate((-6.3, -2.2, 2.2, 6.3)):
        x = 15.2 - abs(z) * .32; b.add(ell((x, -.9, z), (5.0, 3.7, 2.75)), .55, 'toe'); b.add(cone((x + 4.2, -.6, z), (x + 7.6, -2.6, z * 1.03), 1.15, .25), .25, 'claw')
        b.add(ell((x - .4, -4.3, z * .92), (2.7, 1.5, 1.8)), .4, 'bean')
    b.add(ell((6.5, -5.0, 0), (4.4, 1.8, 4.8)), .5, 'bean')
    for i in range(3): p = A(1 + i * 2.0, 1.4 - i, 5.4); b.add(lock([p, p + A(-1.5, .6, 3.6), p + A(-5, 1.0, 5.6), p + A(-8.6, 1.6, 5.8)], (2.2, .35)), .9, 'tuft')
    P, T = net(b, (-9, -9, -12), (25, 7, 15), .9 if FAST else .5); T = T[P[T].mean(1)[:, 0] > -5]; P, T = thin(P, T, 2300); N = grad(b, P); o = soft(b, P, N, (1, 2, 4)); n1 = noise(P, .6, 9)[:, None]; n2 = noise(P, .2, 10)[:, None]; C = np.tile(mix(SAND, CREAM, .12), (len(P), 1)) * (1 + .05 * n1)
    C = mix(C, scales(P, N, C), sm(9, 0, P[:, 0:1] + 2.5 * n2) * sm(-.2, .4, N[:, 1:2]) * .85); C = mix(C, CREAM, sm(9, 16, P[:, 0:1]) * .7); C = mix(C, hexc('#D08874'), sm(.25, -.1, b.near(P, 'bean'))[:, None] * .9); C = mix(C, HORN, sm(.2, -.05, b.near(P, 'claw'))[:, None]); C = mix(C, mix(GOLD, LIME, .5), sm(.4, 0, b.near(P, 'tuft'))[:, None]); put('lt_paw', 'skin', P, N, C * mix(.5, 1.06, o)[:, None], T)
def tail():
    b = Body(); b.add(cone((6, 0, 0), (-12, -1, 0), 6.0, 4.2), 1, 'arm').add(cone((-12, -1, 0), (-22, -.6, 0), 4.2, 3.3), 2, 'arm'); P, T = net(b, (-27, -8, -8), (12, 8, 8), .9 if FAST else .6); T = T[P[T].mean(1)[:, 0] < 4]; P, T = thin(P, T, 700); N = grad(b, P); n2 = noise(P, .2, 12)[:, None]; C = np.tile(SAND, (len(P), 1)); C = mix(C, scales(P * [-1, 1, 1], N, C), sm(-.3, .3, N[:, 1:2] + .2 * n2) * .85); put('lt_tail_a', 'skin', P, N, C * mix(.7, 1.04, sm(-1, .6, N[:, 1:2])), T)
    b = Body(); b.add(cone((2, 0, 0), (-16, 1.5, 0), 3.4, 2.2), 1, 'arm'); r = np.random.default_rng(3)
    for i in range(11): a = i / 11 * TAU; o = A(0, math.cos(a), math.sin(a)); p = A(-13 - (i % 3) * 2, 1.4, 0) + o * 1.2; l = r.uniform(8.5, 12); b.add(lock([p, p + (o * .55 + A(-.5, 0, 0)) * l * .4, p + (o * .62 + A(-1.2, .1, 0)) * l * .75, p + (o * .28 + A(-1.75, .28, 0)) * l * .95], (2.6, .35)), .8, 'tuft')
    P, T = net(b, (-39, -13, -13), (7, 16, 13), .9 if FAST else .6); P, T = thin(P, T, 1500); N = grad(b, P); o = soft(b, P, N); C = np.tile(SAND, (len(P), 1)); C = mix(C, mix(mix(RUST, GOLD, sm(-13, -20, P[:, 0:1])), LIME, sm(-23, -33, P[:, 0:1]) * .85), sm(.6, 0, b.near(P, 'tuft'))[:, None]); put('lt_tail_b', 'skin', P, N, C * mix(.55, 1.05, o)[:, None], T)

# ------------------------------------------------------------------ the shell: a net round the oval
PLATES = 26
def shell(name='lt_shell', cols=PLATES * 8, rows=None, scale=SCALE, kind='shell', tone=None, old=False):
    prof = A((-6, -4.5, 0), (-2.4, -2.6, .1), (-.5, -.5, .2), (.8, .75, .45), (2.4, 1.35, .8), (4.6, 1.3, 1), (7, .5, 1), (9.4, -1.3, 1), (11.4, -3.9, .95), (12.7, -7, .8), (13.1, -9.6, .45), (12.2, -11.6, .1), (9, -12.6, .05), (5, -13.2, 0), (1, -14.2, 0)).reshape(-1, 3)
    belly = A((.94, -16.4), (.84, -20.4), (.70, -24.6), (.52, -28), (.34, -30.2), (.16, -31.3), (0, -31.6)).reshape(-1, 2)
    if rows: prof = prof[rows[0]]; belly = belly[rows[1]]
    th = np.linspace(0, TAU, cols + 1); e = np.stack([HX * np.cos(th), 0 * th, HZ * np.sin(th)], 1); nn = unit(np.stack([np.cos(th) / HX, 0 * th, np.sin(th) / HZ], 1)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]; s /= s[-1]
    if cols == PLATES * 8:                                                              # columns close to the seams, so that every plate has a crisp groove round it
        want = np.concatenate([(np.arange(PLATES)[:, None] + A(.0005, .05, .115, .3, .5, .7, .885, .95)).ravel(), [PLATES - .0005]]) / PLATES; th = np.interp(want, s, th); e = np.stack([HX * np.cos(th), 0 * th, HZ * np.sin(th)], 1); nn = unit(np.stack([np.cos(th) / HX, 0 * th, np.sin(th) / HZ], 1)); s = want
    if cols == PLATES * 2: want = np.arange(cols + 1) / cols; th = np.interp(want, s, th); e = np.stack([HX * np.cos(th), 0 * th, HZ * np.sin(th)], 1); nn = unit(np.stack([np.cos(th) / HX, 0 * th, np.sin(th) / HZ], 1)); s = want    # far away: a column in every groove and one on every plate
    pl = s * PLATES + (1e-9 if cols == PLATES * 2 else 0); i = np.floor(pl); x = pl - i - .5; cush = 1 - np.abs(2 * x) ** 9; keel = np.exp(-(x / .15) ** 2); r = np.random.default_rng(2); hi = r.uniform(.75, 1.35, PLATES + 1); hi[-1] = hi[0]; w = i.astype(int) % PLATES
    if old: cush = 1 - np.abs(2 * x) ** 14; keel = np.exp(-(x / .11) ** 2) * 1.25; saw = np.clip(1 - np.abs(x - .16) / np.where(x > .16, .34, .66), 0, 1) ** 1.3; wear = np.random.default_rng(8).uniform(.35, 1.25, PLATES + 1)[w]    # seen near: flat old plates that lie over each other like tiles, each ending in a worn point
    tall = hi[w] * (1 + .12 * np.sin(th * 5)); Rw = []
    for d, y, k in prof:
        lift = cush * k * (1 + .35 * x) if not old else cush * k * (.62 + .95 * x); o = d + (.0 if y > 0 else 1) * lift * 1.6 + ((1.5 + 1.1 * keel) * lift if 9 < d else 0); yy = np.where(y > 0, y * tall * 1.35, y) + (1.1 + .75 * keel) * lift - 1.0 * k * (1 - cush); o = o + (2.7 * saw * wear * np.exp(-((y + 8.6) / 3.0) ** 2) * (d > 9) if old else 0); Rw.append(e + nn * o[:, None] * 1.0 + np.stack([0 * th, yy, 0 * th], 1))
    for k, y in belly: k, y = (k * 1.07, y - 1.6) if cols == PLATES * 2 else (k, y); Rw.append(e * k + np.stack([0 * th, y + .5 * np.sin(th * 9 + y) * (k > .3), 0 * th], 1))
    P = np.array(Rw); m, n = P.shape[:2]; np0 = len(prof); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); q = P[:, 1] - P[:, -2]; b[:, 0] = b[:, -1] = q / 2; N = np.cross(a, b); N[-1] = A(0, -1, 0); N = unit(N); k = np.sign((N[np0 // 2] * nn).sum()); N = N * k; N[-1] = A(0, -1, 0); X = P.reshape(-1, 3); NN = N.reshape(-1, 3)
    I = np.arange(m * n).reshape(m, n); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); w3 = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((np.einsum('ij,ij->i', w3, NN[T].sum(1)) < 0)[:, None], T[:, ::-1], T); T = T[np.linalg.norm(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]), axis=1) > 1e-3]
    n1, n2 = noise(X, .32, 21)[:, None], noise(X, .09, 22)[:, None]; seam = np.repeat(cush[None], m, 0).reshape(-1, 1); row = np.repeat(np.arange(m), n)[:, None]; pc = r.uniform(-1, 1, (PLATES, 1))[np.tile(w, m)]
    base, low = (mix(STONE, hexc('#E4D8BC'), .5), SLATE) if tone is None else (mix(STONE, tone, .55), mix(SLATE, tone * .7, .5)); C = mix(low, base, sm(0, .75, seam)) * (1 + .07 * pc + .05 * n1); C = mix(C, JADE * 1.05, sm(.1, .8, n2 + .3 * pc) * .45); ring = np.maximum(np.abs(2 * np.tile(x, m))[:, None], np.abs(row - 6.2) / 6.5); C = mix(C, C * hexc('#FFF0CC') * 1.12, sm(.8, .1, ring) * .6)
    if cols == PLATES * 2: C = mix(C, mix(hexc('#8B9080'), hexc('#66705C'), sm(-.4, .8, n1 + .6 * pc)) * (1 + .10 * pc) * mix(.42, 1, seam) * .80, .78); seam = np.where(row >= np0 - 2, .6, seam)     # old horn, and no pleats on the belly
    under = (row >= np0 - 3); C = np.where(under, mix(mix(CREAM, SAND, .55) * .92, DEEP * 1.1, sm(-.3, .8, n2 + .35 * n1) * .5) * (.93 + .07 * np.sign(np.sin(np.tile(th, m)[:, None] * 6) * np.sin(row * 1.4))), C); moss = sm(.80, 1.2, NN[:, 1:2] * .7 + .6 * n2 + .2 * n1 + .5 * (1 - seam)); C = mix(C, mix(MOSS, LIME, sm(-.8, .9, n1 + .4 * n2)), np.maximum(moss * .8, sm(4.6, 1.8, row + 1.1 * n1) * .92) * (~under)); C = C * mix(.46, 1, sm(.05, .75, seam)); lip = np.exp(-((row - (np0 - 4)) / .9) ** 2); C = C * (1 - .32 * lip) * mix(.62, 1, sm(-1.1, .25, NN[:, 1:2])); C = np.where(row < 2, C * .55, C)
    if cols == PLATES * 2: C = np.where(row >= np0 - 1, hexc('#A39A80') * (1 + .10 * n1) * np.where(row == np0 - 1, .50, .92), C)      # a pale belly, so the mist round it shows
    u = np.repeat((s * 34)[None], m, 0); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, n // 8], axis=0), axis=1))] / 11.5; put(name, kind, X, NN, C, T, uv=np.stack([u, np.repeat(ln[:, None], n, 1)], -1).reshape(-1, 2), scale=scale)

# ------------------------------------------------------------------ simple solids for what stands on a far one, and for the boat
def box(P0, P1, col, turn=0, taper=1.0, lean=(0, 0)):
    a, b = A(*P0), A(*P1); c = (a + b) / 2; h = (b - a) / 2; V, N, C, T = [], [], [], []; f = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 1, 0), (0, 0, 1)), ((0, 1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (1, 0, 0), (0, 1, 0))]
    for n, u, v in f:
        n, u, v = A(*n), A(*u), A(*v); k = len(V); q = [n + u * i + v * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; q = [w * [taper if w[1] > 0 else 1, 1, taper if w[1] > 0 else 1] for w in q]; V += [c + w * h + A(lean[0] * (w[1] > 0), 0, lean[1] * (w[1] > 0)) for w in q]; N += [n] * 4; C += [np.asarray(col) * (1.05 if n[1] > 0 else .92 if n[0] else 1)] * 4; t = [[k, k + 1, k + 2], [k, k + 2, k + 3]]; g = np.cross(q[1] - q[0], q[2] - q[0]); T += t if g @ n > 0 else [x[::-1] for x in t]
    V, N = np.array(V), np.array(N, float)
    if turn: s, o = math.sin(turn), math.cos(turn); R = A((o, 0, s), (0, 1, 0), (-s, 0, o)).reshape(3, 3); V = (V - c) @ R.T + c; N = N @ R.T
    return V, N, np.array(C), np.array(T)
def turn(prof, at, cols, seg=9, a0=0, a1=TAU, squash=(1, 1)):
    """turned on a wheel: prof [(r, y)], one colour for each ring or one for all"""
    prof = A(*prof).reshape(-1, 2); th = np.linspace(a0, a1, seg + 1); P = np.stack([prof[:, :1] * np.cos(th) * squash[0], prof[:, 1:] * np.ones((1, seg + 1)), prof[:, :1] * np.sin(th) * squash[1]], -1); a = np.gradient(P, axis=0); b = np.stack([-np.sin(th), 0 * th, np.cos(th)], -1)[None]; N = unit(np.cross(a, b * np.ones_like(P))); k = np.sign((N * (P - [0, prof[:, 1].mean(), 0])).sum()) or 1; N *= k; m, n = P.shape[:2]; I = np.arange(m * n).reshape(m, n)
    T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X = P.reshape(-1, 3); w = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); keep = np.linalg.norm(w, axis=1) > 1e-6; T = np.where((np.einsum('ij,ij->i', w, N.reshape(-1, 3)[T].sum(1)) < 0)[:, None], T[:, ::-1], T)[keep]; cols = np.asarray(cols, float); C = np.repeat(cols[:, None], n, 1).reshape(-1, 3) if cols.ndim == 2 else np.tile(cols, (m * n, 1)); return X + A(*at), N.reshape(-1, 3), C, T
def far_body(tone):
    """the brink in one light piece, with tongues of root below. The animal under it is alive, also far away: lb_*_f of lion.py, echo/turtle_body.js"""
    import scute as Q
    pr = A((1, .5), (6.5, 2.2), (12.2, -3), (13.6, -9), (9.5, -15.5), (-2, -15.0)).reshape(-1, 2); R, s, th, nn = Q.brink(44, pr, 1.1); m, n = R.shape[:2]; I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:]], -1).reshape(-1, 3)]); a = np.gradient(R, axis=0); b = np.gradient(R, axis=1); b[:, 0] = b[:, -1] = (R[:, 1] - R[:, -2]) / 2; N = unit(np.cross(a, b)); N *= np.sign((N[3] * nn).sum()); X, N = R.reshape(-1, 3), N.reshape(-1, 3); w = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t)
    row = np.repeat(np.arange(m), n)[:, None]; j = noise(X, .21, 21)[:, None]; C = mix(hexc('#8B8069'), tone * .75, .25) * (1 + .22 * j); C = np.where(row < 2, mix(MOSS, LIME, .35) * (.85 + .25 * j), C); C = np.where(row == 2, mix(C, MOSS, sm(-.3, .4, j)), C); C = np.where(row >= 4, hexc('#4C3B2C') * (.9 - .25 * (row - 4)), C)
    r = np.random.default_rng(5); V2, N2, C2, T2 = [], [], [], []
    for q in range(44): c = r.integers(0, n - 1); p = R[3 if r.random() < .5 else 4, c]; side = unit(np.cross(nn[c], A(0, 1, 0))); wd, l, k = r.uniform(1.4, 3.2), r.uniform(8, 20), len(V2); V2 += [p - side * wd + A(0, 1.5, 0), p + side * wd + A(0, 1.5, 0), p + A(0, -l, 0) + side * r.normal()]; N2 += [nn[c]] * 3; C2 += [mix(MOSS, LIME, .3) * .9, MOSS * .9, MOSS * .55]; T2.append((k, k + 1, k + 2) if np.cross(V2[k + 1] - V2[k], V2[k + 2] - V2[k]) @ nn[c] > 0 else (k, k + 2, k + 1))
    X, N, C, t = np.r_[X, V2], np.r_[N, N2], np.r_[C, C2], np.r_[t, np.array(T2) + len(X)]; U = X[:, [0, 1]] / 40; return [X / SCALE, N, (U - np.floor(U.min(0))) / 4, np.clip(C, 0, 1), t]
# the mountain on its back: a high round dome all grown over
DOME = 54.0
def on_dome(x, z, up=0.0): r2 = (x / (HX + 7)) ** 2 + (z / (HZ + 7)) ** 2; return DOME * max(0, 1 - r2 ** 1.25) ** .62 + up
def dome(leaf, under, crowns=54, seed=4, bare=(), ground=None):
    """leaf: colours of the crowns; bare: [(x, z, r)] clearings where no tree stands"""
    r = np.random.default_rng(seed); prof = [(1.0, .0), (.965, .24), (.86, .50), (.66, .74), (.40, .91), (0, 1.0)]; V, N, C, F = turn([((HX + 7) * a, DOME * b) for a, b in prof], (0, 0, 0), np.array([under * k for k in (.55, .7, .85, 1, 1.05, 1.1)]), 18, squash=(1, (HZ + 7) / (HX + 7)))
    if ground is not None:
        for x, z, q in bare: C = mix(C, ground, sm(q * 1.7, q * .8, np.hypot(V[:, 0] - x, V[:, 2] - z))[:, None])
    yield 'skin', (V, N, C, F); g = 0; tries = 0; spots = []
    while g < crowns and tries < 4000:
        tries += 1; a = r.uniform(0, TAU); q = r.uniform(.02, 1) ** .5 * .99; x, z = q * (HX + 7) * math.cos(a), q * (HZ + 7) * math.sin(a); s = r.uniform(11.0, 16.0) * mix(.9, 1.0, q)
        if any(math.hypot(x - bx, z - bz) < br + s * .45 for bx, bz, br in bare) or any(math.hypot(x - u, (z - w) * 1.1) < (s + t) * .46 for u, w, t in spots): continue
        spots.append((x, z, s)); g += 1; y = on_dome(x, z); c = leaf[r.integers(0, len(leaf))] * r.uniform(.88, 1.1); out = unit(A(x / HX, .9, z / HZ)); th = np.arange(6) / 6 * TAU + r.uniform(0, 1); ring = lambda k, h, j: np.array([A(x, y, z) + A(0, h * s, 0) + out * s * .10 + A(math.cos(t) * k * s * r.uniform(.85, 1.15), r.uniform(-.06, .06) * s, math.sin(t) * k * s * r.uniform(.85, 1.15)) for t in th]); V = np.r_[ring(.84, -.40, 0), ring(.88, .20, 1), [A(x, y + s * .70, z) + out * s * .16]]; m = A(x, y - .25 * s, z) - out * s * .15; N = unit(V - m); T_ = [t_ for i in range(6) for t_ in ((i, 6 + i, 6 + (i + 1) % 6), (i, 6 + (i + 1) % 6, (i + 1) % 6), (6 + i, 12, 6 + (i + 1) % 6))]; yield 'skin', (V, N, np.r_[[c * .42] * 6, [c * .92] * 6, [c * 1.25]], np.array(T_))
def henge(x, z, r, n=7, h=6.5):
    """an old ring of standing stones"""
    for i in range(n): a = i / n * TAU; px, pz = x + r * math.cos(a), z + r * math.sin(a); y = on_dome(px, pz); yield 'skin', box((px - 1.3, y - 1.5, pz - 1), (px + 1.3, y + h * (.8 + .3 * ((i * 7) % 3) / 2), pz + 1), hexc('#B9B4A2'), a, .75)
# where the parts hang on the shell (travel.js has the same numbers): shoulders [at, yaw, roll, size, side]
HEAD = [A(80, -9.5, 0)]; TAIL = [A(-83, -10.5, 0)]
LEGS = [(A(50, -10, 49), -.95, -.16, 1.0, 1), (A(50, -10, -49), .95, -.16, 1.0, -1), (A(-52, -11, 46), -2.25, -.2, .84, 1), (A(-52, -11, -46), 2.25, -.2, .84, -1)]
def wrist(a, yaw, roll, k): d = A(math.cos(yaw) * math.cos(roll), math.sin(roll), -math.sin(yaw) * math.cos(roll)); return a + d * 25 * k
def far(key, tone, build):
    r = far_body(tone); n = 'lt_far_' + key; OUT[n] = {'skin': r}; SC[n] = SCALE
    for kind, (V, N, C, T) in build(): put(n, kind, V, N, C, T, uv=V[:, :2] / 40)
WHITE, SKYB, INK, WARM, RED = hexc('#F4EFE4'), hexc('#5E86C0'), hexc('#3E4660'), A(1, .84, .5), hexc('#D9564A')
def lawn(col, y=0, hills=()): yield 'skin', turn([(75.5, y - 1), (74, y + .4), (52, y + 1.4), (0, y + 2.4)], (0, 0, 0), np.array([col * .8, col, col * 1.06, col * 1.1]), 18, squash=(1, HZ / HX))
def tree(x, y, z, r, col, trunk=hexc('#6B4A3C')): yield 'skin', turn([(r * .16, 0), (r * .12, r * 1.1)], (x, y, z), trunk, 4); yield 'skin', turn([(0, r * .75), (r * .85, r * 1.05), (r, r * 1.6), (r * .6, r * 2.25), (0, r * 2.5)], (x, y, z), np.array([col * .6, col * .78, col, col * 1.12, col * 1.18]), 6)
def tower(x, y, z, r, h, roof, wall=WHITE, tip=1.9): yield 'skin', turn([(r * 1.12, 0), (r, h * .12), (r * .92, h * .9), (r * 1.18, h * .94), (r * 1.18, h)], (x, y, z), np.array([wall * .8, wall * .92, wall, wall * 1.03, wall]), 7); yield 'skin', turn([(r * 1.45, h), (r * .7, h + r * tip * .5), (.0, h + r * tip * 1.5)], (x, y, z), np.array([roof * .85, roof, roof * 1.15]), 7); yield 'glow', box((x + r * .93, y + h * .62, z - r * .2), (x + r * 1.03, y + h * .76, z + r * .2), WARM); yield 'glow', box((x - r * .2, y + h * .62, z + r * .93), (x + r * .2, y + h * .76, z + r * 1.03), WARM)
def castle():
    yield from lawn(hexc('#9DB66C'))
    for x, z, r, h in ((0, -6, 40, 16), (-4, -8, 28, 32), (-2, -10, 18, 48)): yield 'skin', turn([(r * 1.06, 0), (r, h * .4), (r * .9, h * .9), (r * .84, h), (0, h + .5)], (x, 0, z), np.array([STONE * .74, STONE * .9, STONE, hexc('#A9C07A'), hexc('#B9CC84')]), 11, squash=(1, .8))
    for x, y, z, r, h in ((-2, 48, -10, 8, 38), (-17, 32, -4, 5, 26), (14, 32, -16, 5, 28), (24, 16, 6, 5.5, 22), (-30, 16, -14, 5.5, 20), (6, 48, -2, 4, 24), (-12, 48, -18, 4, 20)): yield from tower(x, y, z, r, h, SKYB)
    for a, b in (((-28, 16, 8), (26, 24, 11)), ((-18, 32, 2), (12, 39, 5)), ((-34, 0, 24), (34, 9, 27))): yield 'skin', box(a, b, WHITE * .95)
    yield 'skin', box((-1.4, 104, -10.2), (9, 109, -9.8), RED)
    for x, z in ((40, 20), (-46, 12), (50, -10)): yield from tree(x, 1, z, 6, hexc('#7FA354'))
def haunt():
    G, W_ = hexc('#5C6E62'), hexc('#6E6A7C'); yield from lawn(G); roof = hexc('#3C4058')
    for a, b, h, le in (((-20, 1, -12), (16, 25, 12), 16, (1, 0)), ((-34, 1, -8), (-18, 19, 10), 12, (-1, 0)), ((14, 1, -9), (30, 32, 7), 15, (1.5, .5))): yield 'skin', box(a, b, W_, .06); c = (A(*a) + A(*b)) / 2; w = (A(*b) - A(*a)) / 2; yield 'skin', box((c[0] - w[0] * 1.16, b[1], c[2] - w[2] * 1.16), (c[0] + w[0] * 1.16, b[1] + h, c[2] + w[2] * 1.16), roof, .06, .16, le)
    for x, y, z in ((-12, 8, 12.3), (2, 8, 12.3), (-5, 17, 12.3), (9, 17, 12.3), (22, 24, 7.4), (22, 12, 7.4), (-26, 10, 10.4)): yield 'glow', box((x - 1.5, y, z - .2), (x + 1.5, y + 4.2, z + .5), A(.62, 1, .72) if x > 15 else A(1, .72, .34))
    for x, y, z in ((30.6, 22, -1), (30.6, 11, -1)): yield 'glow', box((x - .3, y, z - 1.5), (x + .6, y + 4.2, z + 1.5), A(.62, 1, .72))
    for x, z, h in ((44, 14, 26), (-48, 6, 30), (-40, -20, 22), (50, -14, 20), (30, 30, 18)):
        for dx, dz, k in ((0, 0, 1), (6, 1, .8), (-5, 3, .72), (2, -6, .66)): yield 'skin', turn([(1.5 * k, 0), (1.0 * k, h * .45), (.1, h * k)], (x + dx * .45, 1, z + dz * .45), hexc('#4A4450'), 4)
    for i in range(9): a = i * .7; yield 'mist', turn([(0, 1.2), (12, 2.4), (15, 4.0), (0, 6.6)], (math.cos(a) * 52, 1, math.sin(a) * 36), hexc('#A9C6C4'), 7)
def peak():
    R, L, D = hexc('#5A6272'), hexc('#7C8492'), hexc('#3C4252'); yield from lawn(hexc('#59675A'))
    for x, z, r, h, g, a in ((-4, -4, 38, 92, 7, .3), (22, 8, 24, 52, 6, .9), (-34, 10, 20, 44, 6, .1), (10, -26, 20, 60, 6, .5), (44, -12, 14, 26, 5, .2)):
        yield 'skin', turn([(r * 1.05, 0), (r * .82, h * .16), (r * .74, h * .20), (r * .52, h * .46), (r * .45, h * .50), (r * .22, h * .80), (0, h)], (x, 0, z), np.array([D, R, L * .9, R, L, L * 1.12, hexc('#C6CCD6')]), g, a, a + TAU, squash=(1, .86))
    for x, y, z, k in ((-6, 9, 31, 7), (20, 6, 27, 5), (-34, 5, 26.5, 5)): yield 'skin', turn([(k, 0), (k, k * .9), (k * .62, k * 1.5), (0, k * 1.8)], (x, 0, z), hexc('#1E2230'), 7, squash=(1, .34)); yield 'glow', box((x - k * .34, k * .55, z + k * .3), (x - k * .12, k * .75, z + k * .38), A(1, .62, .26)); yield 'glow', box((x + k * .12, k * .55, z + k * .3), (x + k * .34, k * .75, z + k * .38), A(1, .62, .26))
    for i in range(8): a = i * .8; yield 'mist', turn([(0, -4), (13, -1.5), (15, 2), (0, 6)], (-4 + math.cos(a) * 30, 62 + 5 * math.sin(i * 2.1), -4 + math.sin(a) * 26), hexc('#6E7788'), 7)
def fair():
    yield from lawn(hexc('#A8A268')); c = A(-10, 46, -14); n = 14
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; p, q = c + A(math.cos(a), math.sin(a), 0) * 36, c + A(math.cos(b), math.sin(b), 0) * 36; m = (p + q) / 2; col = [A(1, .55, .42), A(1, .85, .45), A(.5, .95, .9), A(1, .62, .85)][i % 4]
        yield 'skin', turn([(.8, 0), (.8, 36)], (0, 0, 0), hexc('#E8D8C8'), 3) if False else stick(c, p, .55, hexc('#D8B8A8')); yield 'glow', stick(p, q, .75, A(1, .82, .5)); yield 'glow', turn([(0, -3), (2.8, -2), (3, 1), (0, 3)], p, col, 6)
    for s in (-1, 1): yield 'skin', stick(c, A(c[0] + s * 17, 1, c[2] + 5), 1.2, RED); yield 'skin', stick(c, A(c[0] + s * 17, 1, c[2] - 5), 1.2, RED)
    for x, z, r, h, k in ((32, 8, 13, 26, RED), (-44, 10, 10, 20, hexc('#3F8FA0')), (10, 26, 8, 15, hexc('#E2A03C')), (50, -16, 8, 16, hexc('#8A6AB8'))): yield 'skin', turn([(r, 0), (r, h * .38), (r * 1.18, h * .40), (r * .42, h * .74), (0, h)], (x, 1, z), np.array([WHITE, WHITE, k, k * 1.1, k * 1.15]), 10); yield 'glow', turn([(0, 0), (1.3, .8), (0, 2.4)], (x, h + .5, z), WARM, 5)
    pts = [A(20 + 30 * math.cos(t) * 1.0, 10 + 13 * math.sin(t * 2 + .6) + 7, -26 + 16 * math.sin(t)) for t in np.linspace(0, TAU, 19)]
    for p, q in zip(pts, pts[1:]): yield 'skin', stick(p, q, .9, hexc('#F0C060')); yield 'skin', stick(p, A(p[0], 0, p[2]), .4, hexc('#C8A890'))
    for i in range(16): a = i / 16 * TAU; yield 'glow', turn([(0, 0), (1.1, 1), (0, 2)], (math.cos(a) * 66, 4.5, math.sin(a) * 47), [WARM, A(1, .5, .45), A(.55, .95, 1)][i % 3], 4)
def isles():
    yield from lawn(hexc('#9CC25C'))
    for x, z, r, h in ((-30, -14, 24, 20), (28, -20, 20, 34), (-4, -34, 18, 14)): yield 'skin', turn([(r * 1.05, 0), (r * .9, h * .7), (r * .75, h), (0, h + 1.5)], (x, 0, z), np.array([STONE * .72, STONE * .95, hexc('#8FB455'), hexc('#A8CC68')]), 9, squash=(1, .7))
    for x, y, z, r, c in ((-34, 20, -14, 8, hexc('#F0B23C')), (-20, 20, -10, 6, hexc('#7FAE4A')), (30, 34, -22, 9, hexc('#F0B23C')), (8, 1, 16, 8, hexc('#6FA048')), (-40, 1, 16, 7, hexc('#E58A6A')), (46, 1, 12, 7, hexc('#7FAE4A')), (0, 14, -36, 6, hexc('#7FAE4A')), (22, 1, 28, 5, hexc('#F0B23C'))): yield from tree(x, y, z, r, c)
    for y, r in ((1, 7), (8, 6), (14.5, 5)): yield 'skin', turn([(r, 0), (r, 4.6)], (-10, y, 6), RED * .95, 6); yield 'skin', turn([(r * 1.7, 4.4), (r * .9, 6.4), (0, 8.4)], (-10, y, 6), np.array([hexc('#2F6E6A'), hexc('#3F8A80'), hexc('#58A898')]), 6)
    yield 'glow', box((40, 1, -12), (41.5, 32, -7), A(.86, .97, 1)); yield 'glow', turn([(0, 0), (1.4, 1.2), (0, 3)], (-10, 24, 6), WARM, 5)
def bellwater(crowns=54):
    """a green mountain with the split bell tower on its top, a stone ring in a clearing, a river that falls over the edge, and maples"""
    CREAM, ROOF, GOLD_ = hexc('#F1DCB4'), hexc('#3F7F86'), hexc('#D9A13F'); yield from dome([hexc('#6E9A45'), hexc('#5C8A44'), hexc('#83AC4E'), hexc('#7FA34A'), hexc('#4F7D45'), hexc('#CF6A33'), hexc('#E0A23F')], hexc('#4A6F38'), crowns, 4, ((-12, -6, 12), (36, 20, 10), (20, 47, 3), (8, 28, 3)), hexc('#A9C368'))
    y = on_dome(-12, -6) - 2; yield from henge(36, 20, 9.0)
    for s, le in ((-1, -1.2), (1, 1.6)): x = -12 + s * 6.2; yield 'skin', box((x - 4.4, y, -10.4), (x + 4.4, y + 30, -1.6), CREAM, 0, 1.0, (le, 0)); yield 'skin', box((x - 5.2 + le * .6, y + 18, -11.2), (x + 5.2 + le * .6, y + 20.4, -.8), RED); yield 'skin', turn([(8.4, 0), (5.4, 1.6), (1.8, 5.8), (0, 9)], (x + le, y + 34, -6), np.array([ROOF * 1.15, ROOF, ROOF, ROOF * .9]), 6); yield 'skin', box((x + le - 3, y + 30, -9), (x + le + 3, y + 34, -3), RED * .8); yield 'glow', box((x - 1.4, y + 8, -1.7), (x + 1.4, y + 14, -1.1), WARM)
    P = [(4, 14), (8, 28), (15, 40), (21, 51), (23, 60)]; BANK, MIDDLE = hexc('#4F93A6'), hexc('#A9D6DE'); V, N, C, F = [], [], [], []
    def band(rows, up):                                                         # rows: [(three points: bank, middle, bank), colours]
        k = len(V)
        for q, c in rows: V.extend(q); C.extend(c); N.extend([up] * 3)
        for i in range(len(rows) - 1):
            for a in (0, 1): p = k + 3 * i + a; F.extend([(p, p + 3, p + 4), (p, p + 4, p + 1)])
    band([([A(x + d * (1.5 + .25 * i), on_dome(x, z, 1.6), z) for d in (-1, .15 * (-1) ** i, 1)], [BANK, MIDDLE, BANK]) for i, (x, z) in enumerate(P)], A(0, .8, .6))
    for x, w, y, z in ((21.6, 1.3, -25, 70.4), (25.0, 1.9, -36, 70.9), (28.4, 1.2, -19, 70.2)):    # it falls over the edge in three veils, each thinner to its end, until only mist is left
        band([([A(x + (25 - x) * .5 * (1 - u) + d * w * (1 - u ** 1.6), 1 - (1 - y) * u, z - 1.2 * (1 - u)) for d in (-1, 0, 1)], [mix(BANK, hexc('#DCEBF0'), .25 + .75 * u), mix(MIDDLE, hexc('#F1F7F8'), .3 + .7 * u), mix(BANK, hexc('#DCEBF0'), .25 + .75 * u)]) for u in (0, .12, .35, .65, .97)], A(0, .3, .95))
    yield 'glow', (np.array(V), np.array(N), np.array(C), np.array(F))
def skerry():
    """a pale coast with a bay, rows of basalt columns, and between them the back of something that sleeps"""
    ROCK, HIDE_, SEA_ = hexc('#6C7488'), hexc('#4E8C86'), hexc('#7FCBD2'); yield from lawn(hexc('#C9C08C'))
    yield 'glow', turn([(30, 1.9), (0, 2.8)], (16, 0, 22), SEA_, 11, squash=(1, .62)); yield 'skin', turn([(33, 1.2), (30, 2.5), (0, 2.4)], (16, 0, 22), hexc('#EBDDB2'), 11, squash=(1, .66))
    col = lambda x, z, r, h, top=hexc('#A9C07A'): turn([(r, 0), (r * .96, h), (0, h + .4)], (x, 0, z), np.array([ROCK * .7, ROCK * 1.12, top]), 6)
    for x, z, h in ((-52, -8, 30), (-45, -14, 44), (-38, -9, 36), (-45, -3, 24), (-32, -16, 26), (52, -14, 26), (46, -20, 38), (58, -8, 16), (-58, 4, 14)): yield 'skin', col(x, z, 4.6, h)
    for a, b, r, q in (((-20, 2, -12), (4, 11, -14), 5, 13), ((4, 11, -14), (26, 9, -12), 13, 9), ((26, 9, -12), (40, 5, -6), 9, 5), ((-36, 1, -4), (-20, 2, -12), 2, 5)): yield 'skin', cone_net(a, b, r, q, HIDE_)
    for x, y, h in ((-8, 12, 14), (0, 16, 22), (8, 19, 28), (16, 17, 21), (23, 13, 13)): yield 'skin', turn([(3.6, 0), (3.4, h), (0, h + .5)], (x, y, -14), np.array([STONE * .8, STONE * 1.05, hexc('#CFE3C0')]), 6)
    for x, z in ((-20, 26), (52, 14)): yield from tree(x, 1, z, 6, hexc('#7FAE4A'))
def cone_net(a, b, ra, rb, col, seg=8):
    """a thick round piece of a body, from a to b"""
    a, b = A(*a), A(*b); d = unit(b - a); u = unit(np.cross(d, A(0, 1, 0))); v = np.cross(d, u); th = np.arange(seg) / seg * TAU; n = np.cos(th)[:, None] * u + np.sin(th)[:, None] * v; V = np.r_[a + n * ra, b + n * rb, [a - d * ra * .5], [b + d * rb * .5]]; N = np.r_[n, n, [-d], [d]]; T = []
    for i in range(seg): j = (i + 1) % seg; T += [[i, j, seg + j], [i, seg + j, seg + i], [2 * seg, j, i], [2 * seg + 1, seg + i, seg + j]]
    return V, N, np.clip(col * (0.8 + .25 * N[:, 1:2]), 0, 1), np.array(T)
def stick(a, b, r, col, seg=4):
    a, b = A(*a), A(*b); d = unit(b - a); u = unit(np.cross(d, A(0, 0, 1) if abs(d[2]) < .9 else A(1, 0, 0))); v = np.cross(d, u); th = np.arange(seg) / seg * TAU; n = np.cos(th)[:, None] * u + np.sin(th)[:, None] * v; V = np.r_[a + n * r, b + n * r]; T = []
    for i in range(seg): j = (i + 1) % seg; T += [[i, j, seg + j], [i, seg + j, seg + i]]
    T = np.array(T); w = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.r_[n, n]; T = np.where((np.einsum('ij,ij->i', w, N[T].sum(1)) < 0)[:, None], T[:, ::-1], T); return V, N, np.tile(np.asarray(col, float), (2 * seg, 1)), T

# ------------------------------------------------------------------ the boat with the paper fan for a sail, and its jetty (real size)
def lamp(one, r, lo, hi, at):
    """a paper lantern: ribs, a warm heart, darker to above and below"""
    k = 17; u = np.linspace(0, 1, k); c = np.sin(PI * u); one('glow', turn([(max(.0, r * (.34 + .66 * c[i] ** .7) - (.012 if i % 2 else 0)), lo + (hi - lo) * u[i]) for i in range(k)], at, [mix(hexc('#C85A2E'), hexc('#F2B04E'), c[i] ** 1.3) * (.93 if i % 2 else 1) for i in range(k)], 14))
    for y, s in ((lo, -.05), (hi, .05)): one('skin', turn([(0, y), (r * .4, y), (r * .4, y + s), (0, y + s)], at, hexc('#7C4A34'), 10))
def boat():
    WOOD, DARK, PAPER, CORAL, TEAL = hexc('#B87A4C'), hexc('#7C4A34'), hexc('#FFF1D6'), hexc('#F08A6C'), hexc('#4FA6A0'); one = lambda k, q, tile=2.2: put('lt_boat', k, *q, tile=tile, scale=1.0)
    L, n, m = 2.9, 15, 9; x = np.linspace(-1, 1, n); a = np.linspace(-PI / 2, PI / 2, m); w = 1.12 * (1 - np.abs(x) ** 2.6) ** .75; keel = -.62 + .95 * np.abs(x) ** 3.2; rim = .42 + .62 * np.abs(x) ** 2.6 + .5 * np.clip(x, 0, 1) ** 5      # bow at -z
    def side(k, dy=0): Y = rim[:, None] + dy + (keel - rim)[:, None] * np.cos(a)[None] ** .8 * k; return np.stack([np.sin(a)[None] * w[:, None] * k, Y, (-x * L)[:, None] * np.ones((1, m)) * (.5 + .5 * k)], -1)
    def net2(P, C, out=True):
        k, l = P.shape[:2]; N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)) + 1e-12); c = P.mean((0, 1)) + [0, .8, 0]; N = N * (np.sign((N * (P - c)).sum(-1, keepdims=True)) if out else -np.sign((N * (P - c)).sum(-1, keepdims=True))); I = np.arange(k * l).reshape(k, l); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X = P.reshape(-1, 3); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((np.einsum('ij,ij->i', g, N.reshape(-1, 3)[T].sum(1)) < 0)[:, None], T[:, ::-1], T); return X, N.reshape(-1, 3), np.broadcast_to(C, P.shape).reshape(-1, 3), T
    P = side(1); band = (np.abs(np.sin(a)) > .82)[None, :, None]; one('skin', net2(P, np.where(band, TEAL, WOOD))); one('skin', net2(side(.9, .02), DARK * 1.25, False)); one('skin', box((-.92, -.12, -2.0), (.92, -.02, 1.9), WOOD * 1.12))
    for s in (-1, 1):
        for i in range(n - 1): p, q = P[i, -1 if s > 0 else 0], P[i + 1, -1 if s > 0 else 0]; one('skin', stick(p, q, .075, DARK, 5))
    pts = [A(0, 1.5 + .0, -L + .02), A(0, 2.0, -L - .28), A(0, 2.45, -L - .18), A(0, 2.6, -L + .16), A(0, 2.35, -L + .36), A(0, 2.12, -L + .2)]                      # the bow curls like a fern
    for i in range(5): one('skin', stick(pts[i], pts[i + 1], .15 - i * .018, GOLD, 6))
    one('skin', stick((0, -.05, .1), (0, 3.0, .1), .085, DARK, 6)); one('skin', stick((0, .7, .1), (0, .95, .1), .16, GOLD, 6))
    k, lay = 13, 6; th = np.linspace(math.radians(-68), math.radians(68), k); rr = np.linspace(.5, 3.1, lay)                                                       # the fan: folds that go in and out, from its hinge upwards
    F = np.array([[A(math.sin(t) * r, 1.35 + math.cos(t) * r, .1 + (.13 if i % 2 else -.13) * r / 3.1 + .20 * (r / 3.1) ** 2) for i, t in enumerate(th)] for r in rr]); Cc = np.array([[mix(mix(CORAL, PAPER, sm(.05, .55, (r - .5) / 2.6)), CORAL, sm(.86, .9, (r - .5) / 2.6)) * (1.0 if i % 2 else .93) for i in range(k)] for r in rr])
    for s in (1, -1):
        X, N, C, T = net2(F, Cc); nz = N[:, 2:3]; N = N * np.where(nz * s < 0, -1, 1); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((g[:, 2] * s < 0)[:, None], T[:, ::-1], T); put('lt_boat', 'paper', X + N * .012, N, C, T, tile=2.2, scale=1.0)
    for i in range(0, k, 2): one('skin', stick(F[0, i], F[-1, i] * [1.03, 1.02, 1], .03, DARK, 4))
    for s in (-1, 1): one('skin', stick((s * .1, .9, .1), (s * 1.0, .62, 1.0), .02, DARK, 3))
    one('skin', stick((0, .9, L - .35), (0, 2.05, L - .1), .05, DARK, 5)); one('skin', stick((0, 2.05, L - .1), (0, 2.05, L + .35), .04, DARK, 5)); lamp(one, .24, 1.35, 1.92, (0, .05, L + .32)); one('skin', turn([(.1, 1.93), (.12, 1.97), (0, 2.03)], (0, .05, L + .32), DARK, 6))
    # a wing for each side (it beats slowly): origin at the side of the boat, it goes out along +x
    th = np.linspace(-.15, 1.15, 7); W = np.array([[A(math.cos(t * .9) * r, .05 * (i % 2) * r, math.sin(t * .9) * r * .9) for i, t in enumerate(th)] for r in np.linspace(.25, 2.0, 5)]); Cw = np.array([[mix(TEAL, PAPER, sm(0, .5, j / 4)) * (1 if i % 2 else .93) for i in range(7)] for j in range(5)])
    for s in (1, -1): X, N, C, T = net2(W, Cw); N = N * np.where(N[:, 1:2] * s < 0, -1, 1); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = np.where((g[:, 1] * s < 0)[:, None], T[:, ::-1], T); put('lt_wing', 'paper', X + N * .01, N, C, T, tile=2.2, scale=1.0)
    for i in (0, 2, 4, 6): put('lt_wing', 'skin', *stick(W[0, i], W[-1, i], .025, DARK, 4), tile=2.2, scale=1.0)
def jetty():
    """origin where the planks begin at the land, y = 0 the planks; it goes 5 m to +z"""
    WOOD, DARK = hexc('#C08A5C'), hexc('#6E4636'); one = lambda k, q: put('lt_jetty', k, *q, tile=2.2, scale=1.0); r = np.random.default_rng(6)
    for i in range(15): z = -.8 + i * .4; one('skin', box((-1.55 + r.uniform(-.08, .08), -.12, z), (1.55 + r.uniform(-.08, .08), 0 + r.uniform(-.012, .012), z + .36), WOOD * r.uniform(.86, 1.12), r.uniform(-.015, .015)))
    for s in (-1, 1):
        one('skin', box((s * 1.15 - .1, -.34, -.7), (s * 1.15 + .1, -.12, 5.1), DARK)); one('skin', stick((s * 1.15, -.2, 4.4), (s * 1.0, -2.6, .3), .1, DARK, 5))
        for z in (.4, 2.7, 5.0): one('skin', stick((s * 1.5, -.7, z), (s * 1.5, .95, z), .1, DARK, 6)); one('skin', turn([(.13, 0), (.15, .07), (0, .16)], (s * 1.5, .95, z), GOLD, 6))
        for a, b in ((.4, 2.7), (2.7, 5.0)):
            pts = [A(s * 1.5, .78 - .22 * math.sin(PI * u), a + (b - a) * u) for u in np.linspace(0, 1, 6)]; [one('skin', stick(p, q, .035, hexc('#D8B888'), 4)) for p, q in zip(pts, pts[1:])]
    one('skin', stick((1.5, .9, 5.0), (1.5, 2.9, 5.0), .08, DARK, 6)); one('skin', stick((1.5, 2.85, 5.0), (2.3, 3.0, 5.0), .05, DARK, 5)); lamp(one, .28, 2.1, 2.8, (2.25, .05, 5.0)); one('skin', turn([(.12, 2.8), (.14, 2.85), (0, 2.95)], (2.25, .05, 5.0), hexc('#B4483C'), 6))
if __name__ == '__main__':
    dst = [a for a in sys.argv[1:] if not a.startswith('--')][0]          # the shell from near is made by scute.py, the body by lion.py; head(), arm(), paw() and tail() are the old stiff ones, no longer in the pack
    for k, tone, f in (('isles', hexc('#8FA45A'), isles), ('castle', hexc('#A9B4C8'), castle), ('haunt', hexc('#6C7488'), haunt), ('fair', hexc('#D49A7C'), fair), ('peak', hexc('#5E6878'), peak), ('bellwater', hexc('#93A862'), bellwater), ('skerry', hexc('#7C97A0'), skerry)): far(k, tone, f)
    for kind, (V, N, C, T) in bellwater(0): put('lt_hull_bellwater', kind, V, N, C, T, uv=V[:, :2] / 40)         # without its trees: echo/turtle_forest.js sets better ones on it when the ship passes close by
    boat(); jetty(); write(dst)
