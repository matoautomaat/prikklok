"""WOK WARS: the mountain asset pack (trees, rocks, far peaks and the pagoda on the summit).

Everything is original and made by this script with the modelling kit of
kitchen.py. There are no textures: the colours are painted on the points,
together with the baked occlusion, so a tree is one draw call.

  python art/wok/mountain.py glb           web/wok/assets/mountain.glb
  python art/wok/mountain.py glb --fast    the same without the baked occlusion
  python art/wok/mountain.py sheet OUT.png [names...]   a Cycles contact sheet
  python art/wok/pack.py web/wok/assets/mountain.glb web/wok/assets/mountain.pack

Shapes are written in game space: Y up, 1 unit = 1 m, fronts face +Z, origin on the ground.
"""
import math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitchen as K
from kitchen import TAU, Part, cube, grid, item, lathe, outward, rot, rs, tube

K.ITEMS.clear()
K.MATS = {
    'paint': dict(col='#ffffff', rough=.78),
    'glaze': dict(col='#ffffff', rough=.34),
    'gold':  dict(col='#ffc247', rough=.24, metal=1),
    'lamp':  dict(col='#4a2408', rough=.4, ec='#ffb040', es=1.25),
}

# =====================================================================
#  PAINT: a colour for every point, worked out once the shape is final
# =====================================================================
def hexs(cs): return np.array([K.hexc(c) for c in cs])
def soft(P, f=1., seed=0):
    """Smooth noise in space, about -1..1."""
    r = rs(seed); s = 0
    for i in range(4): d = r.standard_normal(3); s = s + np.sin(P @ (d / np.linalg.norm(d)) * f * (1 + .55 * i) + r.uniform(0, 6.28))
    return s / 2.4
def dye(*cs, y=None, jit=.06, f=1.3, lit=None, seed=0):
    """Colours from the top of a part to its bottom. lit: (colour, how much) for what faces up."""
    cs = hexs(cs); at = np.linspace(0, 1, len(cs))
    def fn(P, N, Q):
        lo, hi = y or (P[..., 1].min(), P[..., 1].max()); t = np.clip((hi - P[..., 1]) / (hi - lo + 1e-9), 0, 1)
        c = np.stack([np.interp(t, at, cs[:, k]) for k in range(3)], -1)
        if lit: c = c + (K.hexc(lit[0]) - c) * (lit[1] * np.clip(N[..., 1], 0, 1) ** 1.5)[..., None]
        return c * (1 + jit * soft(P, f, seed))[..., None]
    return fn
def split(p):
    """Twisted four-sided faces become two triangles, or the search for hidden faces measures from a point behind them."""
    N = p.normals(); F, Q = p.F, p.Q; V = p.V[np.maximum(F, 0)]; a, b = (np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]), np.cross(V[:, 2] - V[:, 0], V[:, 3] - V[:, 0])); l = np.linalg.norm(a, axis=1) * np.linalg.norm(b, axis=1)
    t = (F[:, 3] >= 0) & ((a * b).sum(1) < .9995 * l)
    if not t.any(): return p
    s = np.linalg.norm(V[:, 2] - V[:, 0], axis=1) > np.linalg.norm(V[:, 3] - V[:, 1], axis=1) * 1.0001; cut = lambda A, m, i: A[m][:, i]; f, q, n = [F[~t]], [Q[~t]], [N[~t]]
    for m, ways in ((t & ~s, ((0, 1, 2), (0, 2, 3))), (t & s, ((0, 1, 3), (1, 2, 3)))):       # along the shorter diagonal
        for i in ways: i = list(i) + [i[0]]; g = cut(F, m, i); g[:, 3] = -1; f.append(g); q.append(cut(Q, m, i)); n.append(cut(N, m, i))
    p.F, p.Q, p.N = np.concatenate(f), np.concatenate(q), np.concatenate(n); return p
def add(g, p, mat, fn, *at): p.dye = fn; return g.add(split(p), mat, *at)
def corners(p): return p.V[np.where(p.F >= 0, p.F, p.F[:, :1])]
def soften(p, c, k):
    """Bend the shading towards a ball round c, so a crown reads as one volume."""
    d = corners(p) - np.asarray(c, float); n = p.normals() * (1 - k) + d / (np.linalg.norm(d, axis=-1, keepdims=True) + 1e-9) * k
    p.N = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9); return p

# =====================================================================
#  SHAPES
# =====================================================================
_t = (1 + 5 ** .5) / 2
ICO = np.array([(-1, _t, 0), (1, _t, 0), (-1, -_t, 0), (1, -_t, 0), (0, -1, _t), (0, 1, _t), (0, -1, -_t), (0, 1, -_t), (_t, 0, -1), (_t, 0, 1), (-_t, 0, -1), (-_t, 0, 1)]) / math.hypot(1, _t)
ICOF = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
def solid(V, F, **k): F = np.array([tuple(f) + (-1,) * (4 - len(f)) for f in F]); return Part(V, F, np.zeros((len(F), 4, 2)), **k)
def geo(f=2):
    """A ball of 20 f f triangles."""
    V, F = [], []
    for a, b, c in ICOF:
        o = len(V); ix = {}
        for i in range(f + 1):
            for j in range(f + 1 - i): ix[i, j] = len(V); v = ICO[a] * (f - i - j) + ICO[b] * i + ICO[c] * j; V.append(v / np.linalg.norm(v))
        for i in range(f):
            for j in range(f - i):
                F.append((ix[i, j], ix[i + 1, j], ix[i, j + 1]))
                if i + j < f - 1: F.append((ix[i + 1, j], ix[i + 1, j + 1], ix[i, j + 1]))
    return solid(V, F, sharp=70)
def bulge(d, seed, lump=.15, flat=.62):
    """Directions pushed into a lumpy cloud with a flatter underside."""
    v = d * (1 + lump * soft(d, 3.8, seed))[..., None]; v[..., 1] = np.where(v[..., 1] < 0, v[..., 1] * flat, v[..., 1]); return v
def puff(c, r, f=3, sy=.82, seed=0, lump=.15):
    p = geo(f); p.V = bulge(p.V, seed, lump) * [r, r * sy, r] + np.asarray(c, float); return p
MAPLELEAF = [(a if s > 0 else 360 - a, w) for s, l in ((1, ((0, 1.), (15, .60), (29, .40), (50, .66), (60, .96), (76, .56), (93, .36), (118, .62), (150, .30), (176, .52))), (-1, ((176, .52), (150, .30), (118, .62), (93, .36), (76, .56), (60, .96), (50, .66), (29, .40), (15, .60)))) for a, w in l]      # degrees, reach
FLOWER = [(k * 72 + a, w) for k in range(5) for a, w in ((0, .46), (17, .90), (36, 1.04), (55, .90))]
def tree(p):
    from mathutils.bvhtree import BVHTree
    return BVHTree.FromPolygons(p.V.tolist(), [[int(a) for a in f if a >= 0] for f in p.F])
def badges(puffs, n, r, lift, line, seed, low, gap):
    """Small flat shapes (a maple leaf, a flower) moulded onto the outside of a crown."""
    from mathutils import Vector
    R = rs(seed); T = [tree(p) for p, *_ in puffs]; C = [np.asarray(c, float) for _, c, *_ in puffs]; w = np.array([q[2] ** 2 for q in puffs]); at, out = [], []
    def on(i, d): h = T[i].ray_cast(Vector(C[i]), Vector(d)); return np.array(h[0]), np.array(h[1])
    for _ in range(4000):
        if len(out) == n: break
        i = R.choice(len(puffs), p=w / w.sum()); d = R.standard_normal(3); d /= np.linalg.norm(d)
        if d[1] < low: continue
        c, m = on(i, d); m = m if m @ d > 0 else -m
        if any(j != i and np.linalg.norm((c - C[j]) / [1, q[3], 1]) < q[2] * 1.08 for j, q in enumerate(puffs)) or any(np.linalg.norm(c - o) < gap for o in at): continue
        at.append(c); a = np.cross(m, (.3, 1, .2)); a /= np.linalg.norm(a); b = np.cross(m, a); turn = R.uniform(0, 360); V = [c + m * lift * 1.7]
        for t, k in line: t = math.radians(t + turn); q, e = on(i, c + (a * math.cos(t) + b * math.sin(t)) * k * r - C[i]); V.append(q + (e if e @ (q - C[i]) > 0 else -e) * lift)
        p = solid(V, [(0, 1 + k, 1 + (k + 1) % len(line)) for k in range(len(line))], closed=False, sharp=80); (p.fn() @ m).sum() < 0 and p.flip(); p.mid = V[0]; out.append(p)
    return out
def leaf(L, w, h=.35):
    """A long pointed leaf along +Z with a ridge: 6 triangles, solid."""
    return solid([(0, 0, 0), (-w, 0, L * .4), (w, 0, L * .4), (0, w * h * 2, L * .42), (0, -w * .2, L)], [(0, 3, 1), (0, 2, 3), (1, 3, 4), (3, 2, 4), (0, 1, 2), (1, 4, 2)], sharp=30)

# =====================================================================
#  TREES
# =====================================================================
BARK = ('#b57e54', '#8f583c', '#5e382a')
def twigs(g, paths, n, col):
    for pts, r in paths: p = np.asarray(pts, float); add(g, tube(p, np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r), n, cap=False), 'paint', dye(*col, y=(0, 5), jit=.12, f=3))

PADS = [(2.45, 2.70, 1.10, .50, .10, -5), (3.95, 2.40, 1.08, -.55, .15, 6), (5.35, 2.02, 1.02, .42, -.20, -6), (6.62, 1.58, .98, -.26, .10, 5), (7.62, 1.12, 1.35, .14, 0, -2)]   # height, radius, thickness, sideways, lean: layered like the old pines on a cliff
def pine(snow, lo):
    def f(g):
        tr = [(.15, -.05, 0), (-.12, .85, .04), (-.42, 1.75, .06), (.28, 3.35, .04), (-.26, 4.95, 0), (.18, 6.35, 0), (.10, 7.9, 0)]; twigs(g, [(tr[::2] if lo else tr, (.56, .36, .33, .28, .22, .16, .10))], 4 if lo else 7, BARK)
        for i, (y, R, h, dx, dz, lean) in enumerate(PADS):
            n = 8 if lo else 18; m = 9; M = rot('z', lean) @ rot('y', 23 * i); rel = lambda r: np.clip(r / R, 0, 1)
            mod = None if lo else lambda r, y, T: (r * (1 + .10 * np.cos(m * T) * rel(r) ** 2), y - .17 * np.cos(m * T) * rel(r) ** 3)
            pr = [(0, h), (R, 0), (0, h * .16)] if lo else [(0, h), (R * .46, h * .66), (R * .84, h * .26), (R, -.02), (R * .80, -.10), (0, h * .16)]
            green = dye('#5fbf6c', '#2f9160', '#1c6b52', '#124a42', y=(y - .25, y + h), lit=('#8bd67a', .3), seed=i)
            if lo and snow:                               # one skin: white on top, the green rim shows below
                p = lathe([(0, h + .14), (R * .80, h * .32), (R, -.02), (0, h * .16)], n); ctr = np.array([dx, 0, dz]); fn = lambda P, N, Q, c=ctr, R=R, b=green, low=y + h * .22: np.where(((np.hypot(P[..., 0] - c[0], P[..., 2] - c[2]) < R * .88) & (P[..., 1] > low))[..., None], K.hexc('#eef6ff'), b(P, N, Q))
                add(g, p._m(M, (dx, y, dz)), 'paint', fn); continue
            add(g, lathe(pr, n, mod=mod)._m(M, (dx, y, dz)), 'paint', green)
            if snow:
                cm = lambda r, y, T: (r * (1 + .13 * np.cos(m * T + .5) * rel(r) ** 2), y - .16 * np.cos(m * T + .5) * rel(r) ** 3)
                add(g, lathe([(0, h + .30), (R * .48, h * .66 + .29), (R * .82, h * .30 + .22), (R * .90, h * .20 + .02), (R * .74, h * .30)], n, mod=cm, closed=False), 'paint', dye('#ffffff', '#f7fbff', '#c3dcf4', y=(y + h * .1, y + h * .7), jit=.012)); p = outward(g.parts[-1][0]); p.N = None; p.normals(); p._m(M, (dx, y, dz))
    return f

CROWN = [((0, 5.15, 0), 1.85, .86, 3), ((-1.75, 4.05, .35), 1.45, .80, 5), ((1.75, 4.15, -.25), 1.50, .80, 8), ((.35, 3.85, 1.55), 1.35, .78, 2), ((-.45, 3.95, -1.60), 1.35, .80, 11), ((1.05, 5.55, .75), 1.05, .85, 6)]
MAPLE = [('#ff9a35', '#ee5424', '#c42a1f', '#8e1822'), ('#ffb23c', '#f57a28', '#d8431f', '#a02320'), ('#f8612c', '#dc3322', '#b41d20', '#7f1322')]
PLUM = [((-1.15, 4.35, .10), 1.15, .82, 4), ((.95, 4.75, -.35), 1.25, .82, 7), ((2.05, 3.55, .30), .95, .80, 9), ((-2.15, 3.35, -.20), .85, .80, 12), ((.15, 3.95, 1.05), .95, .80, 1), ((-.05, 5.35, .10), .70, .85, 15)]
PINK = [('#ffe3ec', '#ffb0cb', '#f583ad', '#cf4f86'), ('#fff0f4', '#ffc6d8', '#fb98ba', '#d8628f')]
def crown(g, puffs, cols, ctr, fs, k=.45):
    out = []
    for i, (c, r, sy, sd) in enumerate(puffs): p = puff(c, r, fs[min(i, len(fs) - 1)], sy, sd); out.append((p, c, r, sy)); add(g, soften(p, ctr, k), 'paint', dye(*cols[i % len(cols)], jit=.07, f=2.2, seed=sd))
    return out
def maple(lo):
    def f(g):
        t = [(0, -.05, 0), (.06, .8, .02), (-.10, 1.8, .05), (.05, 2.9, 0), (0, 3.9, 0)]; a = [([t[0], t[1], (-.05, 2.6, 0), (0, 4.2, 0)], (.46, .22))] if lo else [(t, (.50, .32, .27, .20, .14)), ([(-.06, 1.7, .05), (-.75, 2.6, .20), (-1.5, 3.5, .35)], (.20, .15, .10)), ([(.0, 2.0, .02), (.8, 2.8, -.12), (1.6, 3.6, -.25)], (.19, .14, .10)), ([(0, 2.2, .05), (.15, 2.9, .75), (.3, 3.5, 1.3)], (.16, .12, .09))]
        twigs(g, a, 4 if lo else 6, ('#a67862', '#835643', '#573733'))
        if lo: crown(g, [((0, 4.95, 0), 2.0, .92, 3), ((-1.55, 3.95, .5), 1.65, .82, 5), ((1.65, 4.05, -.1), 1.7, .82, 8)], MAPLE, (0, 4.4, 0), (2, 1), .5); return
        for i, p in enumerate(badges(crown(g, CROWN, MAPLE, (0, 4.5, 0), (3, 3, 3, 3, 3, 2), .35), 14, .66, .095, MAPLELEAF, 4, -.1, 1.1)): add(g, p, 'paint', dye(['#ff8f3a', '#9c1a22', '#ffa347'][i % 3], jit=.03))
    return f
def blossom(lo):
    def f(g):
        t = [(.15, -.05, 0), (.05, .55, .05), (-.35, 1.25, .10), (-.05, 2.05, 0), (.45, 2.75, -.10), (.75, 3.9, -.25)]; b = [(-.30, 1.35, .08), (-.95, 1.95, .10), (-1.25, 2.75, .0), (-1.1, 3.8, .1)]
        a = [(t[::2] + t[-1:], (.42, .27, .2, .1)), (b[::3], (.2, .08))] if lo else [(t, (.46, .34, .31, .26, .2, .12)), (b, (.24, .19, .15, .1)), ([(.3, 2.5, -.08), (1.05, 2.75, .05), (1.75, 3.2, .25)], (.17, .13, .09)), ([(-1.05, 2.25, .08), (-1.6, 2.65, -.1), (-2.05, 3.1, -.18)], (.14, .11, .08)), ([(-.05, 2.05, .02), (.05, 2.8, .5), (.15, 3.5, .95)], (.15, .11, .08))]
        twigs(g, a, 4 if lo else 6, ('#956a6a', '#734b50', '#4c313b'))
        if lo: crown(g, [((-1.1, 4.3, .2), 1.45, .82, 4), ((1.1, 4.6, -.1), 1.55, .85, 7), ((1.9, 3.5, .3), .95, .8, 9), ((-2.05, 3.35, -.2), .9, .8, 12)], PINK, (0, 4.0, 0), (1, 2, 1), .5); return
        for q in badges(crown(g, PLUM, PINK, (0, 4.0, 0), (3, 3, 3, 2, 3, 2), .35), 15, .42, .065, FLOWER, 9, -.3, .8): add(g, q, 'paint', lambda P, N, Q, c=q.mid: np.where((np.linalg.norm(P - c, axis=-1) < .02)[..., None], K.hexc('#ffb52e'), K.hexc('#fff6f9')))
    return f

STEMS = [(0, .15, 10.6, 25, .8), (.95, -.35, 9.4, 100, 1.1), (-.95, -.25, 9.9, 250, 1.0), (.35, .95, 8.4, 20, 1.2), (-.55, .85, 7.4, 320, 1.3), (.25, -1.05, 8.8, 170, 1.2), (-1.55, .45, 6.6, 285, 1.2), (1.60, .50, 7.2, 70, 1.3)]
def bamboo(lo):
    def f(g):
        r = rs(21)
        for i, (x, z, H, az, bow) in enumerate(STEMS[:6] if lo else STEMS):
            ux, uz = math.sin(math.radians(az)), math.cos(math.radians(az)); at = lambda t: np.array([x + ux * bow * t ** 2.6, H * (t - .06 * bow * t ** 5), z + uz * bow * t ** 2.6]); w = .15 + .012 * H / 2
            if lo: ts, rad, nodes = np.array([0, .6, 1]), np.array([w, w * .9, w * .3]), []
            else:
                nodes = np.linspace(.0, 1, 6)[1:-1]; ts = np.concatenate([[0], np.ravel([(n - .012, n) for n in nodes]), [1]]); rad = np.concatenate([[1.1], np.ravel([(.92, 1.22) for _ in nodes]), [.45]]) * w * (1 - .35 * ts)
            base = dye('#b6dc62', '#7dbb48', '#4d9440', '#39753a', y=(0, H), jit=.05, seed=i)
            def col(P, N, Q, base=base): return np.where((np.ptp(P[..., 1], axis=1) < .4)[:, None, None], K.hexc('#eaf0b0'), base(P, N, Q))
            add(g, tube([at(t) for t in ts], rad, 3 if lo else 5, cap=False), 'paint', col)
            for j in range(3 if lo else 13):
                t = (.62 + .19 * j) if lo else (1. if j > 10 else .40 + .60 * (j + .5) / 11); s = (2.0 if lo else 1.62) * (1.12 - .3 * abs(t - .75)) * r.uniform(.85, 1.1); a = math.degrees(math.atan2(ux, uz)) * (t > .9) + (j * 137.5 + i * 50) * (t <= .9) + r.uniform(-25, 25) + (60 * (-1) ** j if t == 1 else 0)
                p = leaf(s, s * (.21 if lo else .145)).r('x', r.uniform(8, 34) if t < 1 else 40).r('y', a); add(g, p, 'paint', dye(*(('#a5dd55', '#5fb545', '#2f8a3f'), ('#c8ea68', '#7ac64a', '#3f9a42'))[(i + j) % 2], y=(at(t)[1] - 1, at(t)[1] + .35), jit=.05), *at(t))
    return f

for _n, _f in (('pine', lambda lo: pine(False, lo)), ('pinesnow', lambda lo: pine(True, lo)), ('maple', maple), ('blossom', blossom), ('bamboostand', bamboo)): item(_n, ground=True)(_f(False)); item(_n + '_lo', ground=True)(_f(True))

@item('riceplant', ground=True)
def _(g): rice(g, 6, True)
@item('riceplant_lo', ground=True)
def _(g): rice(g, 5, False)
def rice(g, n, bend):
    r = rs(5)
    for i in range(n):
        a = i * TAU / n + r.uniform(-.3, .3); H = (.74, .60, .70, .56, .72, .62)[i]; o = (.16, .30, .20, .34, .24, .30)[i]; ux, uz = math.sin(a), math.cos(a); w = .052 if bend else .066; ring = lambda c, s: [np.array(c) + s * np.array([math.cos(q + a), 0, -math.sin(q + a)]) for q in (0, 2.1, 4.2)]
        b, m, t = (ux * .05, 0, uz * .05), (ux * (.05 + o * .42), H * .62, uz * (.05 + o * .42)), (ux * (.05 + o), H * (1 if i % 2 else .94), uz * (.05 + o))
        V = ring(b, w * .8) + (ring(m, w) if bend else []) + [t]; k = len(V) - 1; F = [(j, (j + 1) % 3, 3 + (j + 1) % 3, 3 + j) for j in range(3)] if bend else []; F += [(k - 3 + j, k - 3 + (j + 1) % 3, k) for j in range(3)]
        p = solid(V, F, sharp=80); add(g, p, 'paint', dye(*(('#ffe066', '#c4e04e', '#6cb83e', '#36883a') if i % 2 else ('#e2f37e', '#9ad84c', '#56ab3c', '#36883a')), y=(0, .72), jit=.04, f=9))

# =====================================================================
#  STONE
# =====================================================================
def stone(pts, bev, seg=1):
    """A boulder: the hull of some points with its edges rounded."""
    import bmesh
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(9), verts=bm.verts, edges=bm.edges); bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=bev * .12)
    bm.verts.index_update(); V = [tuple(v.co) for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return solid(V, F, sharp=26)
def boulder(c, r, n, seed, sy=.8, foot=.45):
    """Points for a chunky block with a flat foot."""
    R = rs(seed); k = np.arange(n) + .5; ph = np.arccos(1 - 2 * k / n); th = math.pi * (1 + 5 ** .5) * k; d = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1) + R.standard_normal((n, 3)) * .16
    d /= np.linalg.norm(d, axis=1, keepdims=True); d *= R.uniform(.88, 1.08, (n, 1)); d *= [r, r * sy, r]; d[:, 1] = np.maximum(d[:, 1], -r * sy * foot); return d + np.asarray(c, float)
def cap(p, c, reach, thick, seed, rings, n, wob=.22):
    """A thick layer (moss, snow) that follows the top of a stone and dives into it at the edge."""
    from mathutils import Vector
    t = tree(p); r = rs(seed); a, b = r.uniform(0, 6.28, 2); c = np.asarray(c, float); rows = []
    for q, h in rings:
        row = []
        for ph in np.linspace(0, TAU, n + 1)[:-1]:
            th = q * reach * (1 + wob * (math.sin(3 * ph + a) + .6 * math.sin(5 * ph + b))); d = np.array([math.sin(th) * math.sin(ph), math.cos(th), math.sin(th) * math.cos(ph)]); hit = t.ray_cast(Vector(c), Vector(d)); s = hit[3] if hit[0] is not None else 1.; row.append(c + d * (s + thick * h))
        rows.append(row + row[:1])
    q = grid(np.array(rows), closed=False, sharp=75); return K.fix(q)
SHELL = [(0, 1), (.38, 1.02), (.70, .95), (.90, .62), (1., -.25)]
ROCKS = [((0, .90, -.10), 1.96, 22, 5, 1.08), ((1.72, .36, .72), .88, 18, 3, .92), ((-1.62, .22, .95), .54, 14, 7, .9)]
def rock(snow, lo):
    def f(g):
        for i, (c, r, n, sd, sy) in enumerate(ROCKS[:2] if lo else ROCKS):
            p = stone(boulder(c, r, n, sd, sy), r * .075) if not lo else block(boulder(c, r, n, sd, sy))
            add(g, p, 'paint', dye('#c4cccd', '#98a5ab', '#70808b', '#4f5c6b', jit=.09, f=1.6, lit=('#d6dcd8', .45), seed=sd))
            if i == 2 and not snow: continue
            sh = [(0, 1.15), (.42, 1.2), (.78, 1.05), (1., -.2)] if lo else SHELL
            if snow: q = cap(p, c, 1.18 if i else 1.22, r * .15, sd, sh, 9 if lo else 16, .16); fn = dye('#ffffff', '#fafdff', '#bfd9f2', jit=.012)
            else: q = cap(p, c, .88 if i else .84, r * .11, sd + 1, sh, 9 if lo else 18, .22); fn = dye('#93c44c', '#5fa044', '#33783c', jit=.12, f=3.5, seed=sd)
            add(g, q, 'paint', fn)
    return f
def block(pts):
    """The bare hull, for far away."""
    import bmesh
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.verts.index_update(); V = [tuple(v.co) for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return solid(V, F, sharp=26)
for _n, _s in (('rock', False), ('rocksnow', True)): item(_n, ground=True)(rock(_s, False)); item(_n + '_lo', ground=True)(rock(_s, True))

@item('karst', ground=True)
def _(g):
    # place, profile, points round, seed, bushes (degrees, row of the profile, size)
    towers = [((-.4, 0, 0), [(10.2, 0), (9.6, 7), (9.3, 15.4), (7.3, 16.8), (7.5, 29), (7.2, 35.6), (5.5, 36.8), (5.6, 47), (4.7, 54), (2.6, 58), (0, 59)], 15, 3, ((20, 2, 3.5), (150, 2, 3.4), (-55, 2, 3.0), (-15, 5, 2.9), (75, 5, 2.6), (175, 5, 3.0), (-110, 5, 2.6), (48, 0, 4.0), (-25, 0, 4.4))),
              ((7.4, 0, 2.2), [(6.0, 0), (5.7, 12), (4.4, 13.2), (4.6, 26), (3.0, 31.4), (0, 32.4)], 11, 8, ((40, 1, 2.6), (100, 0, 3.0))), ((-7.9, 0, -1.6), [(5.2, 0), (5.0, 8), (4.7, 15), (2.9, 20.4), (0, 21.4)], 10, 5, ((-60, 1, 2.3), (-85, 0, 2.8)))]
    for c, pr, n, sd, bushes in towers:
        def mod(r, y, T, sd=sd, H=pr[-1][1]): return (r * (1 + .12 * np.sin(T * 3 + sd + y * .03) + .09 * np.sin(T * 5 + sd * 2 - y * .05)), y + (1.7 * np.sin(T + sd * 1.7) + 1.1 * np.sin(T * 2 + sd)) * np.clip(np.minimum(y / 9, (H - y) / 9), 0, 1))
        p = lathe(pr[::-1], n, mod=mod, sharp=40); streak = dye('#f1ebdc', '#d3d2c8', '#aab4b4', '#7f9196', y=(0, pr[-1][1]), jit=0)
        def col(P, N, Q, s=streak, sd=sd): return np.where((N[..., 1].mean(1) > .52)[:, None, None], K.hexc('#63ad4c'), s(P, N, Q) * (1 + .16 * soft(P * [1, .12, 1], .9, sd))[..., None])      # rain draws lines down the stone, green grows on the ledges
        add(g, p, 'paint', col, *c)
        q = cap(p, (c[0], pr[-3][1], c[2]), 1.35, 1.5, sd, [(0, 1.1), (.40, 1.2), (.72, 1.1), (1, -.3)], 10, .18); add(g, q, 'paint', dye('#a6d65e', '#5fae4a', '#2f7d45', jit=.12, f=.7, seed=sd))
        for a, k, r in bushes:
            a = math.radians(a); R, y = mod(pr[k][0] - r * .15, pr[k][1] + r * .35, a); x, z = c[0] + R * math.sin(a), c[2] + R * math.cos(a)
            q = geo(1); q.V = q.V * [r, r * .8, r] * (1 + .12 * soft(q.V, 3, int(9 * abs(a) + k + sd)))[:, None] + [x, y, z]; add(g, soften(q, (x, y - r, z), .35), 'paint', dye('#8ecb58', '#4c9c48', '#2a6c42', jit=.08, f=.6))

# =====================================================================
#  BUILDINGS
# =====================================================================
JADE = ('#36c6a0', '#159a7e', '#0b6f61')
def roof(g, n, ri, ro, yt, ye, yw, lift, cols, ts, tile, thick=.24, ridge=.17, out=.055, turn=0., tip=True):
    """An n-sided roof whose corners sweep up, with a gold ridge along each of them. yt, ye, yw: the top, the eaves and where the underside meets the wall. cols: the cuts across one side, -1..1."""
    cols = np.asarray(cols, float); C = [np.array([math.sin(q), 0, math.cos(q)]) for q in (np.arange(n + 1) - .5) * TAU / n + turn]
    def pt(k, s, t, dy=0., f=1.): e = abs(s) ** 3; b = C[k] + (C[k + 1] - C[k]) * (s + 1) / 2; v = b * (ri + (ro - ri) * t) * (1 + out * e * t * t) * f; v[1] = ye + (yt - ye) * (1 - t) ** 1.55 + lift * e * t ** 2.2 + dy; return v
    idx = [(k, s) for k in range(n) for s in cols[:-1]] + [(n - 1, 1.)]; m = len(cols) - 1; u = np.arange(len(idx))
    top = grid([[pt(k, s, t) for k, s in idx] for t in ts], u, closed=False, sharp=40); a, b, c = (K.hexc(q) for q in tile); y0, y1 = ye, yt + .01
    def tiles(P, N, Q): i = np.floor(Q[..., 0].mean(1) + 1e-6).astype(int) % m; h = np.clip((P[..., 1] - y0) / (y1 - y0), 0, 1)[..., None]; q = c + (b - c) * np.clip(h * 2 + .55, 0, 1); q = q + (a - q) * (1 - h) * .55; return q * np.where(i % 2 == 0, 1.0, .74)[:, None, None]
    add(g, K.fix(top), 'glaze', tiles)
    rim = grid([[pt(k, s, 1) for k, s in idx], [pt(k, s, 1, -thick, .985) for k, s in idx]], u, closed=False); add(g, outward(rim), 'gold' if m > 3 else 'glaze', dye('#ffd873' if m <= 3 else '#ffffff', jit=0))
    und = grid([[pt(k, s, 1, -thick, .985) for k, s in idx], [pt(k, s, 0) * [1, 0, 1] + [0, yw, 0] for k, s in idx]], u, closed=False); add(g, K.fix(und, False), 'paint', dye('#c9482f', '#dd6a3c', jit=.02))
    if not ridge: return
    for k in range(n):
        w = [pt(k, -1, t, ridge * .45) for t in ((0, .55, 1) if len(ts) < 4 else (0, .4, .72, 1))]; d = C[k]; w += [w[-1] + d * ridge * 2.4 + [0, ridge * 2.1, 0]] + ([w[-1] + d * ridge * 3.3 + [0, ridge * 5.2, 0]] if tip else [])
        add(g, tube(w, [ridge * q for q in ([.9] * (len(w) - 2 if tip else len(w) - 1) + ([1.05, .25] if tip else [.3]))], 4 if tip else 3, phase=math.pi / 4 if tip else math.pi / 2, cap=False), 'gold', dye('#ffffff', jit=0))
def ring(g, n, pr, mat, fn, sharp=30, turn=0.): p = lathe(pr, n, closed=False, sharp=sharp).r('y', 180 / n + math.degrees(turn)); p = outward(p); p.N = None; return add(g, p, mat, fn)
def slab(g, n, pr, mat, fn, turn=0.):
    """A closed n-sided block."""
    return add(g, lathe(pr, n, sharp=30).r('y', 180 / n + math.degrees(turn)), mat, fn)
def window(g, w, h, y, d, a, frame=.16, bars=1):
    """A lit window with a gold frame on the side that faces a (degrees), d from the middle."""
    k = len(g.parts); o, i = [(-w, -h), (w, -h), (w, h), (-w, h)], [(-w + frame, -h + frame), (w - frame, -h + frame), (w - frame, h - frame), (-w + frame, h - frame)]
    V = [(x, q, 0) for x, q in o] + [(x, q, .13) for x, q in i] + [(x, q, .04) for x, q in i]; p = solid(V, [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], closed=False, sharp=20); add(g, p if p.fn()[:, 2].sum() > 0 else p.flip(), 'gold', dye('#ffffff', jit=0))
    add(g, solid([(x, q, .06) for x, q in i], [(0, 1, 2, 3)], closed=False), 'lamp', dye('#ffffff', jit=0)); red = dye('#a3221f', jit=0); bw = .05 + w * .035
    if bars:
        for j in range(bars): x = (j + 1) / (bars + 1) * 2 * w - w; add(g, solid([(x - bw, -h + .1, .12), (x + bw, -h + .1, .12), (x + bw, h - .1, .12), (x - bw, h - .1, .12)], [(0, 1, 2, 3)], closed=False), 'paint', red)
        add(g, solid([(-w + .1, -bw, .125), (w - .1, -bw, .125), (w - .1, bw, .125), (-w + .1, bw, .125)], [(0, 1, 2, 3)], closed=False), 'paint', red)
    g.xf(k, rot('y', a), (d * math.sin(math.radians(a)), y, d * math.cos(math.radians(a))))
FLOORS = [(1.40, 4.85, 3.55, 7.15, 1.55), (6.10, 4.20, 2.75, 6.35, 1.40), (9.95, 3.58, 2.35, 5.55, 1.25), (13.30, 2.96, 2.05, 4.75, 1.15), (16.25, 2.38, 1.85, 3.98, 2.45)]   # floor, wall radius, wall height, roof radius, roof height
def pagoda(lo):
    def f(g):
        n = 8; marble = dye('#f6eddc', '#e6d8c2', '#b9a894', jit=.05, f=.8); red = dye('#f2503a', '#e0382c', '#b52624', jit=.03); face = math.cos(math.pi / n)
        slab(g, n, [(0, .5), (8.45, .5), (8.6, .38), (8.6, 0), (0, 0)], 'paint', marble); slab(g, n, [(0, 1.4), (7.1, 1.4), (7.3, 1.22), (7.05, 1.05), (7.05, .4), (0, .4)] if not lo else [(0, 1.4), (7.2, 1.4), (7.05, .4), (0, .4)], 'paint', marble)
        if not lo:
            for i in range(4): add(g, cube(1.75, .115, .19), 'paint', dye('#fff6e6', '#cbbba6', jit=0), 0, .5 + .23 * i + .1, 7.72 - .27 * i)
            for s in (-1, 1): add(g, cube(.24, .5, .75), 'paint', marble, s * 2.0, .85, 7.1); add(g, geo(2).s_(.34), 'gold', dye('#ffffff', jit=0), s * 2.0, 1.62, 7.55)
        for i, (y, rw, hw, ro, hr) in enumerate(FLOORS):
            last = i == len(FLOORS) - 1; ye = y + hw - .80; yt = y + hw - .25 + hr; ri = .12 if last else FLOORS[i + 1][1] + .15; big = i < 2; r0 = rw * face
            if i: slab(g, n, [(0, y + .16), (rw + .82, y + .16), (rw + .82, y - .12), (0, y - .3)], 'paint', dye('#d8a55a', '#a8482c', jit=0))
            ring(g, n, [(rw, y + hw), (rw, y)], 'paint', dye('#e24a36', '#d2362b', '#a82622', jit=.02))
            for k in range(n):
                q = (k + .5) * TAU / n; a = k * 360 / n; R = rw + .10
                if not lo or i < 1: add(g, tube([(math.sin(q) * R, y, math.cos(q) * R), (math.sin(q) * R, y + hw, math.cos(q) * R)], .30 - .035 * i, 3 if lo else 6, cap=False), 'glaze', red)
                if lo:
                    if k % 2 == 0: w, h = rw * .22, hw * .22; p = solid([(-w, -h, .1), (w, -h, .1), (w, h, .1), (-w, h, .1)], [(0, 1, 2, 3)], closed=False).r('y', a); add(g, p, 'lamp', dye('#ffffff', jit=0), math.sin(math.radians(a)) * r0, y + hw * .5, math.cos(math.radians(a)) * r0)
                elif i == 0 and k == 0: window(g, 1.18, 1.32, y + 1.36, r0, a, .22, 1); add(g, cube(1.05, .30, .10), 'gold', dye('#ffffff', jit=0), 0, y + 3.05, r0 + .1); add(g, cube(.90, .18, .06), 'paint', dye('#1f5fc4', jit=0), 0, y + 3.05, r0 + .2)
                else: window(g, rw * .20, hw * .245, y + hw * (.50 if i == 0 else .56), r0, a, .15 - .012 * i, 1 if big else 0)
            if i and not lo:                               # the balcony: a panel with a gold rail
                R = rw + .74; ring(g, n, [(R, y + .72), (R, y + .14)], 'paint', dye('#ee4a36', '#c42c26', jit=0)); ring(g, n, [(R - .10, y + .14), (R - .10, y + .72)], 'paint', dye('#a8201f', jit=0)); p = g.parts[-1][0]; p.flip(); p.N = None; p.normals()
                ring(g, n, [(R - .20, y + .70), (R - .20, y + .86), (R + .10, y + .86), (R + .10, y + .70)], 'gold', dye('#ffffff', jit=0)); p = g.parts[-1][0]; (p.fn()[:, 1].sum() < 0) and p.flip(); p.N = None; p.normals()
            ring(g, n, [(rw + .62, y + hw - .02), (rw + .52, y + hw - .28), (rw + .26, y + hw - .30), (rw + .20, y + hw - .62), (rw, y + hw - .64)] if not lo else [(rw + .5, y + hw), (rw, y + hw - .6)], 'paint', lambda P, N, Q, t=y + hw: np.where((P[..., 1].mean(1) > t - .29)[:, None, None], K.hexc('#1d6fc0'), K.hexc('#25a583')) * np.ones(P.shape))
            cols = (-1, -.4, .4, 1) if lo else (-1, -.78, -.5, -.18, .18, .5, .78, 1) if big else (-1, -.7, -.28, .28, .7, 1); ts = (0, .5, 1) if lo else (0, .22, .55, 1) if last else (0, .35, .7, 1)
            roof(g, n, ri, ro, yt, ye, y + hw - .12, .95 - .06 * i, cols, ts, JADE, .24, .20 - .012 * i, tip=not lo)
        top = FLOORS[-1][0] + FLOORS[-1][2] - .25 + FLOORS[-1][4]; pr = [(0, 5.95), (.05, 5.5), (.17, 4.95), (.09, 4.75), (.34, 4.45), (.42, 4.15), (.30, 3.85), (.10, 3.7), (.10, 3.6)] + [q for j in range(5) for q in ((.34 + .10 * j, 3.42 - .40 * j), (.36 + .10 * j, 3.28 - .40 * j), (.13, 3.18 - .40 * j))] + [(.16, 1.35), (.60, 1.12), (.86, .72), (.80, .30), (1.05, .10), (1.05, -.30)]
        if lo: pr = [(0, 5.95), (.17, 4.9), (.42, 4.15), (.12, 3.6), (.36, 3.4), (.80, 1.7), (.2, 1.3), (.86, .72), (1.05, -.30)]
        add(g, lathe(pr, 5 if lo else 9, sharp=50), 'gold', dye('#ffffff', jit=0), 0, top - .15, 0)
    return f
item('pagoda', ground=True)(pagoda(False)); item('pagoda_lo', ground=True)(pagoda(True))

def stonelantern(lo):
    def f(g):
        grey = dye('#cfd2cb', '#aab0ae', '#7f888a', '#646d72', y=(0, 2), jit=.08, f=3, lit=('#dfe2da', .35)); n = 6
        if lo: slab(g, n, [(0, .26), (.50, .26), (.52, 0), (0, 0)], 'paint', grey); ring(g, 5, [(.17, 1.0), (.20, .26)], 'paint', grey); slab(g, n, [(0, 1.02), (.42, 1.02), (.18, .86), (0, .86)], 'paint', grey); ring(g, n, [(.32, 1.5), (.32, 1.02)], 'lamp', dye('#ffffff', jit=0)); slab(g, n, [(0, 1.95), (.10, 1.86), (.66, 1.52), (.30, 1.45), (0, 1.45)], 'paint', grey); return
        slab(g, n, [(0, .16), (.60, .16), (.64, .10), (.64, 0), (0, 0)], 'paint', grey); slab(g, n, [(0, .36), (.26, .36), (.44, .24), (.46, .14), (0, .14)], 'paint', grey)
        ring(g, 10, [(.24, .98), (.17, .90), (.155, .70), (.205, .66), (.205, .58), (.155, .54), (.18, .38), (.24, .32)], 'paint', grey, 40)
        slab(g, n, [(0, 1.06), (.46, 1.06), (.48, 1.00), (.44, .94), (.22, .88), (0, .88)], 'paint', grey); ring(g, n, [(.30, 1.50), (.30, 1.04)], 'lamp', dye('#ffffff', jit=0))
        for k in range(n):
            q = (k + .5) * TAU / n; add(g, cube(.055, .24, .055).r('y', math.degrees(q)), 'paint', grey, math.sin(q) * .315, 1.28, math.cos(q) * .315); a = k * 60; r = .30 * math.cos(math.pi / 6) + .02
            for w, h, y in ((.15, .035, 1.09), (.15, .035, 1.46)): add(g, cube(w, h, .03).r('y', a), 'paint', grey, math.sin(math.radians(a)) * r, y, math.cos(math.radians(a)) * r)
        j = len(g.parts); roof(g, n, .10, .70, 1.84, 1.52, 1.48, .10, (-1, -.5, .5, 1), (0, .5, 1), ('#c6cbc4', '#a7aeab', '#848d8e'), .07, .05, tip=False)
        g.parts[j:] = [(p, 'paint') for p, _ in g.parts[j:]]
        for p, _ in g.parts[j:]: p.dye = grey
        add(g, lathe([(0, 2.06), (.05, 2.0), (.10, 1.93), (.07, 1.86), (.13, 1.83), (.13, 1.78), (0, 1.76)], 8), 'paint', grey)
    return f
item('stonelantern', ground=True)(stonelantern(False)); item('stonelantern_lo', ground=True)(stonelantern(True))

# =====================================================================
#  BLENDER
# =====================================================================
def mats():
    R = K.make_mats({})
    for k, m in R.items():
        if k in ('paint', 'glaze'): t = m.node_tree; v = t.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; t.links.new(v.outputs[0], next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return R
def build(names, ao):
    """The shapes, their occlusion, and the paint over it."""
    obs = K.build(names, mats())
    for ob, g in obs.values():
        C = []
        for p, _ in g.parts: P = corners(p); C.append(np.clip(p.dye(P, p.normals(), p.Q), 0, 1)[p.F >= 0])
        c = np.concatenate(C); c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); ob.data.attributes.new('Paint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel())
    if ao: K.bake(obs, 48); K.prune(obs)
    for ob, g in obs.values():
        me = ob.data; n = len(me.loops); v = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes['Color'].data.foreach_get('color', v); L = np.zeros(n, np.int32); me.loops.foreach_get('vertex_index', L); a = v.reshape(-1, 4)[L, :1]; c = np.zeros(n * 4, np.float32); me.attributes['Paint'].data.foreach_get('color', c); c = c.reshape(-1, 4)
        c[:, :3] *= a ** np.array([1.12, 1.0, .82]); c = np.round(np.clip(c, 0, 1) * 255) / 255      # shade is a little cooler than light
        me.color_attributes.remove(me.color_attributes['Color']); me.attributes.remove(me.attributes['Paint']); A = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); A.data.foreach_set('color', c.astype(np.float32).ravel()); me.color_attributes.active_color = A
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        P = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); q = 2. ** math.floor(math.log2(max(ob.dimensions) / 3000)); me.vertices.foreach_set('co', np.round(P / q) * q); me.update()
    cnt = lambda n: sum(len(p.vertices) - 2 for p in obs[n][0].data.polygons)
    for n in obs:
        if not n.endswith('_lo'): lo, hi = obs[n][1].bbox(); print(f'{n:13s} {cnt(n):5d} / {cnt(n + "_lo") if n + "_lo" in obs else 0:4d} tris   w {hi[0] - lo[0]:5.2f}  h {hi[1]:5.2f}  d {hi[2] - lo[2]:5.2f}')
    return obs

if __name__ == '__main__':
    a = sys.argv[1:]; ao = '--fast' not in a; a = [x for x in a if x != '--fast']; os.makedirs(K.WORK, exist_ok=True); K.reset()
    if a[0] == 'glb': K.export(build(None, ao), os.path.join(K.OUT, 'mountain.glb'))
    elif a[0] == 'sheet': o = build(a[2:] or None, ao); K.sheet(o, a[1], min(6, max(2, round(len(o) ** .5 * 1.3))), 1600)
