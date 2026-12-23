"""WOLKENTUIN - the bench for the figures of the new lands (folk.py): shapes as sums that flow together, cut into few triangles; cloth as rings;
which bone moves what; how dark it is in the corners.

Everybody is made in the rest pose of rig.py (metres, +Z = where they look, arms 50 degrees down) and only at the end stretched to the one it
is (shape()). A point knows: its place in the sheet (U), its tone (which of eight colours of that figure), a flag (0 plain, 1 face, .5 light from
inside) and what it is made of (cloth 1, shine .8, skin .6); for ghosts the last is how thick the mist is there."""
import math, os, sys, numpy as np
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')]
import rig
TAU = math.pi * 2; A = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mir = lambda p: A(-p[0], p[1], p[2])

# ------------------------------------------------------------------ bones
D, S0, E0, W0 = A(*rig.D), A(*rig.SHOULDER), A(*rig.ELBOW), A(*rig.WRIST); H0, K0, F0 = A(*rig.HIP), A(*rig.KNEE), A(*rig.ANKLE); PALM = A(-.766, -.643, 0)
HEADB = A(0, 1.225, -.006); FIST = W0 + D * .062
HUMAN = [('hips', -1, A(0, .865, 0)), ('spine', 0, A(0, .955, 0)), ('chest', 1, A(0, 1.06, 0)), ('head', 2, HEADB), ('ual', 2, S0), ('fal', 4, E0), ('hal', 5, W0), ('fil', 6, W0 + D * .066), ('uar', 2, mir(S0)), ('far', 8, mir(E0)), ('har', 9, mir(W0)), ('fir', 10, mir(W0 + D * .066)),
         ('thl', 0, H0), ('shl', 12, K0), ('ftl', 13, F0), ('thr', 0, mir(H0)), ('shr', 15, mir(K0)), ('ftr', 16, mir(F0)), ('skf', 0, A(0, .90, .09)), ('skb', 0, A(0, .90, -.09)), ('skl', 0, A(.11, .90, 0)), ('skr', 0, A(-.11, .90, 0)),
         ('sll', 5, W0 - D * .06), ('slr', 9, mir(W0 - D * .06)), ('h1', 3, A(0, 1.40, -.12)), ('h2', 24, A(0, 1.24, -.14)), ('h3', 25, A(0, 1.08, -.14)), ('h4', 26, A(0, .92, -.14)), ('vis', 3, A(0, 1.40, 0)), ('prr', 10, mir(FIST)), ('prl', 6, FIST), ('x1', 2, A(0, 1.16, -.10)), ('x2', 31, A(0, .95, -.13)), ('t1', 0, A(0, .80, 0)), ('t2', 33, A(0, .55, 0)), ('t3', 34, A(0, .30, 0)),
         ('eyes', 3, A(0, 1.348, .098)), ('joy', 3, A(0, 1.348, .098)), ('smile', 3, A(0, 1.262, .10)), ('talk', 3, A(0, 1.268, .10)), ('brow', 3, A(0, 1.397, .10))] # the last five: the moving pieces of a face (folk_people.py)
NB = 41; NAMES = [b[0] for b in HUMAN]; B = {n: i for i, n in enumerate(NAMES)}; assert len(HUMAN) == NB

# ------------------------------------------------------------------ sums: how far a point is from a shape (inside is less than 0)
def ball(P, c, r): r = A(*np.broadcast_to(r, 3)); q = (P - A(*c)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * np.minimum(np.linalg.norm(P - A(*c), axis=-1) / np.maximum(k, 1e-6), r.max()) 
def box(P, c, h, r=.01, turn=None): q = P - A(*c); q = q @ turn if turn is not None else q; q = np.abs(q) - (A(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def rod(P, path, r, flat=None): # along a path that swells and thins
    path = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(path)) if np.ndim(r) == 0 or len(np.atleast_1d(r)) == len(path) else np.interp(np.linspace(0, 1, len(path)), np.linspace(0, 1, len(r)), r); d = np.full(len(P), 1e9)
    for a, b, p, q in zip(path[:-1], path[1:], r[:-1], r[1:]):
        v = b - a; w = P - a; t = np.clip(w @ v / max(v @ v, 1e-12), 0, 1); e = w - t[:, None] * v
        if flat is not None: k = e @ A(*flat[0]); e = e + np.outer(k * (flat[1] - 1), A(*flat[0]))
        d = np.minimum(d, np.linalg.norm(e, axis=1) - (p + (q - p) * t))
    return d
def curve(p, n=9):
    p = np.asarray(p, float); m = len(p); 
    if m < 3: return np.stack([np.linspace(p[0][i], p[-1][i], n) for i in range(3)], -1)
    q = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; o = []
    for t in np.linspace(0, m - 1, n): i = min(int(t), m - 2); f = t - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(o)
def mix(a, b, k): h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return b * h + a * (1 - h) - k * h * (1 - h) # both, flowing together
def cut(a, b, k=.004): return -mix(-a, b, k) # a without b
both = lambda *d: np.min(d, axis=0)
sidey = lambda P: np.c_[np.abs(P[:, 0]), P[:, 1:]] # the same left and right

def nets(f, lo, hi, n):
    """a skin of small squares round everything where f < 0. n: squares along the longest side"""
    lo, hi = A(*lo), A(*hi); h = (hi - lo).max() / n; N = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + h * np.arange(N[i]) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(g) for g in np.array_split(G, max(1, len(G) // 60000))]).reshape(N); s = d < 0; C = N - 1; acc = np.zeros((*C, 3)); cnt = np.zeros(C); E = []
    for a in range(3):
        sl = [slice(None)] * 3; sl[a] = slice(0, -1); s2 = [slice(None)] * 3; s2[a] = slice(1, None); x = s[tuple(sl)] != s[tuple(s2)]; I = np.argwhere(x); d0, d1 = d[tuple(sl)][x], d[tuple(s2)][x]; t = d0 / (d0 - d1); p = I.astype(float); p[:, a] += t; b, c = (a + 1) % 3, (a + 2) % 3; ok = (I[:, b] > 0) & (I[:, c] > 0) & (I[:, b] < N[b] - 1) & (I[:, c] < N[c] - 1); I, p, inside = I[ok], p[ok], (d0 < 0)[ok]; Q = []
        for db, dc in ((-1, -1), (0, -1), (0, 0), (-1, 0)): J = I.copy(); J[:, b] += db; J[:, c] += dc; np.add.at(acc, tuple(J.T), p); np.add.at(cnt, tuple(J.T), 1); Q.append(np.ravel_multi_index(J.T, C))
        Q = np.stack(Q, 1); Q[~inside] = Q[~inside][:, ::-1]; E.append(Q)
    Q = np.concatenate(E); used, inv = np.unique(Q, return_inverse=True); Q = inv.reshape(Q.shape); V = (acc.reshape(-1, 3)[used] / cnt.reshape(-1)[used][:, None]) * h + lo; return V, np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]
def slope(f, P, e=.0012): return unit(np.stack([f(P + A(*(e if i == j else 0 for j in range(3)))) - f(P - A(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1))
def fewer(V, F, tris, sym=False):
    import bpy
    if len(F) <= tris: return V, F
    m = bpy.data.meshes.new('m'); m.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = tris / len(F); q.use_collapse_triangulate = True; q.use_symmetry = sym
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); r = e.to_mesh(); r.calc_loop_triangles(); v = np.zeros(len(r.vertices) * 3); r.vertices.foreach_get('co', v); t = np.zeros(len(r.loop_triangles) * 3, int); r.loop_triangles.foreach_get('vertices', t); e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return v.reshape(-1, 3), t.reshape(-1, 3)
def sculpt(f, lo, hi, tris, n=64, sym=False, snap=True):
    V, F = nets(f, lo, hi, n); V, F = fewer(V, F, tris, sym)
    if snap:
        for _ in range(2): N = slope(f, V); V = V - N * np.clip(f(V), -.02, .02)[:, None] * .9
    return V, F, slope(f, V, .003)

# ------------------------------------------------------------------ cloth: rings
def normals(V, F):
    key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.zeros((key.max() + 1, 3)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, key[F[:, i]], c)
    return unit(n)[key]
def loft(R, cap=(False, False)):
    r, m = R.shape[:2]; V = R.reshape(-1, 3); i = np.arange(r - 1)[:, None] * m + np.arange(m - 1); a, b, c, d = i, i + 1, i + m, i + m + 1; F = np.stack([a, b, c, b, d, c], -1).reshape(-1, 3); u, v = np.tile(np.linspace(0, 1, m), r), np.repeat(np.linspace(0, 1, r), m)
    for e, row in ((0, 0), (1, r - 1)):
        if cap[e]: q = len(V); V = np.r_[V, R[row, :-1].mean(0)[None]]; j = row * m + np.arange(m - 1); F = np.r_[F, np.stack([j + 1, j, np.full(m - 1, q)] if e == 0 else [j, j + 1, np.full(m - 1, q)], -1)]; u, v = np.r_[u, .5], np.r_[v, float(e)]
    return V, F, u, v
def ring(c, w, f, b, seg, p=2.3): # half width w, front f, back b; it starts at the back
    t = np.linspace(0, TAU, seg + 1) + math.pi; s, k = np.sin(t), np.cos(t); q = 2 / p; x = np.sign(s) * np.abs(s) ** q * w; z = np.sign(k) * np.abs(k) ** q; z = np.where(z > 0, z * f, z * -b); return np.stack([c[0] + x, np.full_like(x, c[1]), c[2] + z], -1)
def around(T, seg, p=2.3, z0=0): # rows (y, half width, front, back) from low to high
    return np.stack([ring((0, y, z0), w, f, b, seg, p) for y, w, f, b in T])
def tube(path, r, seg, up=A(0, 0, 1), flat=1.):
    P = np.asarray(path, float); T = unit(np.gradient(P, axis=0)); r = np.broadcast_to(np.asarray(r, float), (len(P),)); t = np.linspace(0, TAU, seg + 1) + math.pi; X = unit(np.cross(T, up)); Y = np.cross(X, T); return np.stack([P + X * (r * -math.sin(a))[:, None] + Y * (r * math.cos(a) * flat)[:, None] for a in t], 1)
grow = lambda T, y: np.stack([np.interp(y, [q[0] for q in T], [q[i] for q in T]) for i in range(1, len(T[0]))], -1)

# ------------------------------------------------------------------ which bone moves what
only = lambda b: lambda V: {b: np.ones(len(V))}
def w_body(V): # hips, back and chest
    y, x = V[:, 1], np.abs(V[:, 0]); s = step(.90, .97, y); c = step(1.0, 1.09, y); arm = step(.095, .155, x) * step(1.06, 1.13, y) * .5; L = V[:, 0] > 0; return dict(hips=1 - s, spine=s * (1 - c), chest=c * s * (1 - arm), ual=c * s * arm * L, uar=c * s * arm * ~L)
def w_pants(V): # body that goes on into the legs
    y = V[:, 1]; leg = step(.86, .79, y) * .45; lr = step(-.05, .05, V[:, 0]); w = w_body(V); w['thl'], w['thr'] = w['hips'] * leg * lr, w['hips'] * leg * (1 - lr); w['hips'] = w['hips'] * (1 - leg); return w
def w_arm(side, sleeve=0.):
    m = 1 if side == 'l' else -1; s0, e0, w0 = [A(p[0] * m, p[1], p[2]) for p in (S0, E0, W0)]; d = A(D[0] * m, D[1], 0)
    def f(V):
        a = (V - e0) @ d; b = (V - w0) @ d; q = (V - s0) @ d; e = step(-.045, .045, a); h = step(-.02, .02, b) * (sleeve == 0); c = step(.0, -.045, q) * .4; low = np.clip(-((V - e0) - np.outer(a, d)) @ A(0, .64, 0) * 1.0, 0, 1) if sleeve else 0
        w = {'chest': c, 'ua' + side: (1 - c) * (1 - e), 'fa' + side: e * (1 - h), 'ha' + side: e * h}
        if sleeve: k = np.clip(-((V - (e0 + np.outer(a, d)))[:, 1]) / sleeve, 0, 1) * e; k = step(.08, .75, k); w['sl' + side] = k * (1 - c); 
        if sleeve:
            for n in ('ua' + side, 'fa' + side): w[n] = w[n] * (1 - k)
        return w
    return f
def w_leg(side):
    def f(V): y = V[:, 1]; h = step(.77, .88, y); k = step(.51, .405, y); a = step(.115, .07, y); return {'hips': h, 'th' + side: (1 - h) * (1 - k), 'sh' + side: k * (1 - a), 'ft' + side: k * a}
    return f
def w_skirt(top=.92, soft=.10): # front, back, left and right hang on hinges of their own
    def f(V): y = V[:, 1]; h = step(top - soft, top, y); a = np.arctan2(V[:, 0], V[:, 2]); q = [np.maximum(np.cos(a - c), 0) ** 2 for c in (0, math.pi, math.pi / 2, -math.pi / 2)]; s = sum(q); return dict(hips=h, **{n: (1 - h) * k / s for n, k in zip(('skf', 'skb', 'skl', 'skr'), q)})
    return f
def chain(names, ys): # along a hanging row of bones: ys = where each begins (from high to low)
    def f(V): y = V[:, 1]; o = {}; t = np.interp(-y, [-q for q in ys], np.arange(len(ys))); return {n: np.clip(1 - np.abs(t - i), 0, 1) for i, n in enumerate(names)}
    return f

# ------------------------------------------------------------------ a figure
MADE = dict(cloth=1., shine=.8, skin=.6)
class Figure:
    def __init__(s, names=NAMES): s.names = names; s.B = {n: i for i, n in enumerate(names)}; s.L = []; s.n = 0
    def add(s, V, F, U, W, tone, made='cloth', N=None, flag=0., mist=None, ao=1.):
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); m = len(V); w = np.zeros((m, len(s.names)))
        for b, k in (W(V) if callable(W) else W).items(): w[:, s.B[b]] += k
        N = normals(V, F) if N is None else N; U = np.broadcast_to(np.asarray(U, float), (m, 2)); C = np.stack([np.broadcast_to(ao, m), np.broadcast_to(tone, m) / 10., np.broadcast_to(flag, m), np.broadcast_to(MADE[made] if mist is None else mist, m)], 1); s.L.append((V, F + s.n, U, w, N, C)); s.n += m; return s
    def both(s, side): # side('l', 1), side('r', -1)
        for q, m in (('l', 1), ('r', -1)): side(q, m)
        return s
    def done(s): V, F, U, W, N, C = [np.concatenate([q[i] for q in s.L]) for i in range(6)]; return dict(V=V, F=F, U=U, W=W, N=N, C=C)
def flip(V, F, N=None): V = V * A(-1, 1, 1); F = F[:, ::-1]; return (V, F) if N is None else (V, F, N * A(-1, 1, 1))

def shade(P, dist=.34, rays=36, strong=.62, floor=True):
    """how much sky every point sees, kept soft: the corners get dark"""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    V, F, N = P['V'], P['F'], P['N']; T = BVHTree.FromPolygons(V.tolist(), F.tolist()); rng = np.random.default_rng(5); k = rng.normal(size=(rays, 3)); k = unit(k); o = np.zeros(len(V)); key, inv = np.unique(np.round(np.c_[V * 2000, N * 4]).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); first = np.zeros(len(key), int); first[inv] = np.arange(len(V)); r = np.zeros(len(key))
    for j, i in enumerate(first):
        n = N[i]; p = Vector(V[i] + n * .006); hits = 0.; w = 0.
        for d in k:
            c = d @ n; d = d if c > 0 else d - 2 * c * n; c = abs(c) + .15; w += c; h = T.ray_cast(p, Vector(d), dist)
            if h[0] is not None: hits += c * (1 - h[3] / dist) ** .5
        r[j] = hits / w
    o = r[inv]; P['C'][:, 0] *= 1 - strong * np.clip(o, 0, 1); return P
def shape(P, size=None):
    """from the pose of rig.py to this one: size = { bone: (sx, sy, sz) } and 'at' = where the bones are now"""
    if not size: return P, [b[2] for b in HUMAN]
    rest = np.array([b[2] for b in HUMAN]); new = np.zeros_like(rest); S = np.ones((NB, 3)); W = P['W'] / P['W'].sum(1, keepdims=True)
    for i, (n, p, x) in enumerate(HUMAN): S[i] = size.get(n, size.get(n[:2], S[p] if p >= 0 and n not in ('head', 'h1') else 1.)) if n not in ('hal', 'har') else size.get('hand', 1.); new[i] = (rest[i] * A(1, size.get('leg', 1.), 1) if p < 0 else new[p] + (rest[i] - rest[p]) * S[p])
    V = np.zeros_like(P['V'])
    for i in range(NB): V += W[:, i:i + 1] * ((P['V'] - rest[i]) * S[i] + new[i])
    P['V'] = V; return P, list(new)
