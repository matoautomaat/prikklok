"""WOLKENTUIN, THE FAIR: everything of the theme park, for web/sky/places/fair.js (what stands) and web/sky/echo/fair_scene.js (what turns).

    python fair.py <out.pack> [--only name,name] [--fast]           the models (python with bpy)
Shapes: garden_kit.py, isles.py. It is all painted from the garden's sheet, so the fair needs no picture of its own; the colours are in the corners.
Every model looks to +z. Paper and little lamps are material glow. Sizes: web/sky/places/fair_rides.js.
"""
import sys, os, math, gzip, contextlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import garden_kit as K, isles as I, garden as G
from garden_kit import *
from garden import PI, TAU, arc, medal, curl, goldleaf, knob, tassel, lantern, hiproof, post, planks
from isles import curve, pipe, grid
I.PIECES.clear(); PIECES = I.PIECES; col = lambda *a: np.array(a, float); s_, c_ = math.sin, math.cos
RED, CREAM, TEAL, NAVY, PINK, PLUM, JADE, HONEY, WHITE = col(1, .40, .32), col(1, .95, .82), col(.34, .76, .76), col(.30, .36, .66), col(1, .64, .62), col(.52, .36, .62), col(.44, .80, .60), col(1, .76, .40), col(1, 1, .96)
WARM, ROSE, MINT, SKY = col(1, .84, .54), col(1, .62, .54), col(.62, 1, .84), col(.66, .84, 1)
MOVE = dict(metal='wood', stone='cloth', roof='wood', gold='wood'); STAND = dict(metal='wood', gold='wood', roof='wood')
def piece(remap=STAND, ground=None, lo=True, reach=.8, dark=.85): return I.piece(ground=ground, remap=remap, lo=lo, reach=reach, dark=dark)
@contextlib.contextmanager
def paint(kind):
    """everything in here gets this material, whatever it is painted with"""
    old = dict(K.KIND)
    for t in K.KIND: K.KIND[t] = kind
    yield
    K.KIND.clear(); K.KIND.update(old)
OCT = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float); OCT_T = [(a, b, c) for a in (0, 1) for b in (2, 3) for c in (4, 5)]
def bulbs(p, pts, r=.11, tint=WARM, every=1):
    """little lamps"""
    pts = np.asarray(pts, float).reshape(-1, 3)[::every]; n = len(pts); tint = np.asarray(tint, float); P = (pts[:, None] + OCT[None] * r).reshape(-1, 3); T = (np.arange(n)[:, None, None] * 6 + np.array(OCT_T)[None]).reshape(-1, 3)
    c = np.repeat(tint if tint.ndim == 2 else np.tile(tint, (n, 1)), 6, 0); p.put('plaster', P, np.tile(OCT, (n, 1)), uv('plaster', np.full(len(P), .3), np.full(len(P), .5)), c, T, 'glow')
def ring(r, n, y=0., ph=0., flat='y', z=0.):
    a = np.arange(n) / n * TAU + ph; return np.c_[r * np.sin(a), np.full(n, y), r * np.cos(a)] if flat == 'y' else np.c_[r * np.sin(a), r * np.cos(a) + y, np.full(n, z)]
def sag(a, b, d, n): t = np.linspace(0, 1, n)[:, None]; q = V3(*a) * (1 - t) + V3(*b) * t; q[:, 1] -= 4 * d * (t * (1 - t))[:, 0]; return q
def string(p, a, b, d=.5, n=9, r=.075, cols=(WARM,), flags=False):
    """a cord with little lamps, or little flags"""
    q = sag(a, b, d, n); p.tube(sag(a, b, d, 5 if p.lo else 9), .016, 'rope', 4, cap=False); m = q[1:-1]
    if flags and not p.lo:
        for i, x in enumerate(m):
            t = unit(q[i + 2] - q[i]); w, h = .17, .42; P = np.array([x - t * w, x + t * w, x + V3(0, -h, 0)]); N = np.cross(t, V3(0, 1, 0))
            for s in (1, -1): p.put('plaster', P, np.tile(N * s, (3, 1)), uv('plaster', np.array([.1, .16, .13]), np.array([.2, .2, .7])), cols[i % len(cols)], [(0, 1, 2)], 'cloth')
    else: bulbs(p, m - [0, .09, 0], r, np.array([cols[i % len(cols)] for i in range(len(m))]))
def tent(p, prof, n, cols, sub=2, wave=0., drop=0., both=True, bulge=0.):
    """a round roof of cloth in n stripes: prof (r, y) from the edge to the top; drop: a scalloped edge that hangs down"""
    prof = np.array(prof, float); m = len(prof); sub = 1 if p.lo else sub
    for i in range(n):
        a = np.linspace(i, i + 1, sub + 1) / n * TAU; w = np.sin(np.linspace(0, PI, sub + 1)); R = prof[:, :1] * (1 + bulge * w[None]); P = np.stack([R * np.sin(a), prof[:, 1:] - wave * w[None] * np.linspace(1, 0, m)[:, None], R * np.cos(a)], -1); c = cols[i % len(cols)]
        out = P * [0, 1, 0] - [0, 3, 0]; uvf = lambda mm, k, i=i: uv('plaster', (i * .13 + np.linspace(0, .11, k))[None] * np.ones((mm, 1)), np.linspace(.94, .06, mm)[:, None] * np.ones((1, k)))
        with paint('cloth'):
            grid(p, P, 'plaster', uvf, c * 1.08, out=out)
            if both: grid(p, P - [0, .03, 0], 'plaster', uvf, c * .72, out=P + [0, 4, 0])
            if drop:
                q = np.linspace(i, i + 1, 3 if p.lo else 5) / n * TAU; h = drop * (.45 + .55 * np.sin(np.linspace(0, PI, len(q)))); r = prof[0, 0] * 1.004; D = np.stack([np.c_[r * np.sin(q), np.full(len(q), prof[0, 1] + .02), r * np.cos(q)], np.c_[r * np.sin(q), prof[0, 1] - h, r * np.cos(q)]]); u2 = lambda mm, k: uv('plaster', np.linspace(0, .1, k)[None] * np.ones((mm, 1)), np.array([[.2], [.8]]) * np.ones((1, k)))
                grid(p, D, 'plaster', u2, cols[(i + 1) % len(cols)], out=D * [0, 1, 0]); grid(p, D * [.995, 1, .995], 'plaster', u2, cols[(i + 1) % len(cols)] * .8, out=D * [3, 1, 3])
def awning(p, w, z0, y0, z1, y1, n, cols, drop=.3):
    """a sloping striped roof above a counter, with a scalloped edge in front"""
    X = np.linspace(-w, w, n + 1); k = 2 if p.lo else 4; t = np.linspace(0, 1, k)[:, None]
    with paint('cloth'):
        for i in range(n):
            x = np.linspace(X[i], X[i + 1], 2); P = np.stack([np.tile(x, (k, 1)), np.tile(y0 + (y1 - y0) * t ** .8, (1, 2)), np.tile(z0 + (z1 - z0) * t, (1, 2))], -1); u = lambda m, kk, i=i: uv('plaster', (i * .12 + np.linspace(0, .1, kk))[None] * np.ones((m, 1)), np.linspace(.05, .95, m)[:, None] * np.ones((1, kk))); c = cols[i % len(cols)]
            grid(p, P, 'plaster', u, c, out=P - [0, 3, 0]); grid(p, P - [0, .03, 0], 'plaster', u, c * .7, out=P + [0, 3, 0])
            q = np.linspace(X[i], X[i + 1], 3 if p.lo else 5); h = drop * (.4 + .6 * np.sin(np.linspace(0, PI, len(q)))); D = np.stack([np.c_[q, np.full(len(q), y1), np.full(len(q), z1)], np.c_[q, y1 - h, np.full(len(q), z1 + .03)]]); v = lambda m, kk: uv('plaster', np.linspace(0, .08, kk)[None] * np.ones((m, 1)), np.array([[.2], [.8]]) * np.ones((1, kk)))
            grid(p, D, 'plaster', v, cols[(i + 1) % len(cols)], out=D - [0, 0, 2]); grid(p, D - [0, 0, .012], 'plaster', v, cols[(i + 1) % len(cols)] * .75, out=D + [0, 0, 2])
def beam(p, a, b, w=.14, tile='lacquer', tint=1., d=None): d = d or w; p.sweep([a, b], [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], tile, up=(0, 0, 1) if abs(a[0] - b[0]) + abs(a[1] - b[1]) > .01 else (0, 1, 0), tint=tint)
def disc(p, x, y, z, r, tile='gold', d=.06, seg=20, tint=1., rim=True):
    with p.at(x, y, z, rx=PI / 2): p.lathe([(0, d / 2), (r * .82, d / 2), (r * .86, d * .8), (r, d * .8), (r, -d / 2)] if rim else [(0, d / 2), (r, d / 2), (r, -d / 2)], seg, tile, b=0, soft=30, tint=tint)
def star(p, x, y, z, r, tint=WARM, n=5, d=.05, mat='glow', turn=0.):
    a = np.arange(2 * n) / (2 * n) * TAU + turn; R = np.where(np.arange(2 * n) % 2, r * .48, r); O = np.c_[x + R * np.sin(a), y + R * np.cos(a), np.full(2 * n, z)]
    for s in (1, -1): p.put('plaster', np.r_[O, [[x, y, z + d * s]]], np.tile([0, 0, float(s)], (2 * n + 1, 1)), uv('plaster', np.full(2 * n + 1, .3), np.full(2 * n + 1, .5)), tint, [(i, (i + 1) % (2 * n), 2 * n) for i in range(2 * n)], mat)
def flag(p, x, y, z, h=1.1, L=.9, tint=RED, ry=0.):
    with p.at(x, y, z, ry=ry):
        p.tube([(0, 0, 0), (0, h, 0)], .028, 'gold', 5); knob(p, 0, h, 0, .06, 'gold', 6)
        with paint('cloth'): p.skin(lambda u, v: (u * L, h - .06 - v * .5 * (1 - u * .8) - u * .22, .10 * np.sin(u * 5) * u), 4, 1, 'plaster', lambda a, b: (a * .2, .1 + b * .8), tint, both=True)
def moon(p, x, y, z, r, tint=WARM, cut=.0):
    P = np.r_[[[x, y, z]], np.c_[x + r * np.sin(np.arange(20) / 20 * TAU), y + r * np.cos(np.arange(20) / 20 * TAU), np.full(20, z)]]; p.put('plaster', P, np.tile([0, 0, 1.], (21, 1)), uv('plaster', np.full(21, .3), np.full(21, .5)), tint, [(0, 1 + i, 1 + (i + 1) % 20) for i in range(20)], 'glow')
def flat(p, poly, z, d=.05, tint=1., tile='plaster', mat=None, y=0., x=0.):
    """a cut-out shape (x, y) that stands up, looking to +z"""
    with p.at(x, y, z, rx=PI / 2):
        q = [(a, -b) for a, b in poly]
        if mat:
            with paint(mat): p.prism(q, d / 2, -d / 2, tile, b=0, bottom=True, tint=tint)
        else: p.prism(q, d / 2, -d / 2, tile, b=0, bottom=True, tint=tint)

# ================================================================ the way in
@piece(ground=0)
def fair_arch(p):
    for s in (-1, 1):
        with p.at(s * 4.6, 0, 0):
            p.box((0, .28, 0), (2.3, .56, 2.3), 'stone', b=.06); p.box((0, .70, 0), (1.95, .28, 1.95), 'fret', b=.03, fit=4)
            with paint('cloth'):
                for i, (y, r) in enumerate(((1.0, .84), (2.1, .80), (3.2, .76), (4.3, .72))): p.lathe([(r * .94, y + 1.1), (r, y + .55), (r * .94, y)], 16, 'plaster', b=0, soft=70, tint=(RED, CREAM)[i % 2])
            for y in (.92, 2.1, 3.2, 4.3, 5.4): p.lathe([(.80, y + .07), (.88, y + .05), (.88, y - .05), (.80, y - .07)], 16, 'gold', b=0); 
            for y in (2.1, 3.2, 4.3): bulbs(p, ring(.93, 10, y), .075)
            tent(p, [(1.35, 5.62), (.92, 6.1), (.42, 6.75), (.10, 7.5)], 10, (NAVY, CREAM), drop=.30, wave=.05); bulbs(p, ring(1.38, 10, 5.60), .07, ROSE); knob(p, 0, 7.45, 0, .16, 'gold', 10); flag(p, 0, 7.5, 0, 1.5, 1.25, RED, .3)
            for q in (-1, 1): lantern(p, q * 1.12, 5.36, .0, .26, .50)
    # the big bow between them, a sun coming up in its middle
    a = np.linspace(-1.0, 1.0, 9 if p.lo else 23); R = 4.35; bow = lambda r, y=5.15, z=0.: np.c_[r * np.sin(a), y + (r - R) * .9 + 1.55 * np.cos(a) - .84, np.full(len(a), z)]
    p.sweep(bow(R + .0), [(-.20, -.10), (.20, -.10), (.20, .10), (-.20, .10)], 'lacquer', up=(0, 1, 0)); p.sweep(bow(R, 6.35), [(-.16, -.09), (.16, -.09), (.16, .09), (-.16, .09)], 'lacquer', up=(0, 1, 0))
    n = 24
    for i in range(n):                                                             # stripes between the two
        q = (i + .5) / n * 2 - 1; x = R * s_(q); y = 5.15 + 1.55 * c_(q) - .84; w = R / n * .94
        with paint('cloth'): p.box((x, y + .60, 0), (w, 1.02, .10), 'plaster', b=0, tint=(CREAM, RED)[i % 2], faces='zZ')
    for z in (.22, -.22): bulbs(p, bow(R, 5.15, z)[::2 if p.lo else 1], .085); bulbs(p, bow(R, 6.35, z)[::2 if p.lo else 1], .085)
    for z, s in ((.0, 1),):
        for i in range(13): b = (i - 6) / 6 * 1.45; L = 1.75 if i % 2 == 0 else 1.35; beam(p, (.95 * s_(b), 6.75 + .95 * c_(b), z), (L * s_(b), 6.75 + L * c_(b), z), .15, 'gold'); bulbs(p, [(L * 1.05 * s_(b), 6.75 + L * 1.05 * c_(b), z)], .10, (WARM, ROSE)[i % 2])
    for s in (1, -1):
        with p.at(0, 6.75, .10 * s, ry=0 if s > 0 else PI): disc(p, 0, 0, .06, 1.02, 'lacgold', .16, 24); moon(p, 0, 0, .17, .80, WARM); turtle(p, 0, -.05, .20, .50)
    for x, y in ((-3.0, 4.25), (-1.0, 4.95), (1.0, 4.95), (3.0, 4.25)): lantern(p, x, y + .25, 0, .25, .48)
def turtle(p, x, y, z, r):
    """our own sign: a small flying turtle, cut out of wood"""
    a = np.linspace(-PI / 2, PI / 2, 11); shell = [(r * .80 * s_(q), r * .62 * c_(q) - r * .02) for q in a]; flat(p, shell, z + .02, .08, TEAL * .8, 'plaster', 'cloth', y, x); flat(p, [(r * .66, 0), (r * 1.02, r * .16), (r * 1.18, r * .02), (r * 1.06, -r * .14), (r * .72, -r * .16)], z, .06, JADE, 'plaster', 'cloth', y, x); flat(p, [(-r * .70, -.02), (-r * 1.0, -r * .16), (-r * .72, -r * .14)], z, .05, JADE, 'plaster', 'cloth', y, x)
    for q, d in ((-.42, -.25), (.38, .25)): flat(p, [(q * r - .10 * r, -r * .04), (q * r + .14 * r, -r * .04), (q * r + d * r * 1.3, -r * .52), (q * r + d * r * .7 - .06, -r * .50)], z - .01, .05, JADE * .92, 'plaster', 'cloth', y, x)
@piece(ground=0)
def fair_booth(p):
    with paint('cloth'): p.lathe([(1.02, 1.15), (1.05, .18)], 12, 'plaster', b=0, soft=40, tint=RED)
    p.lathe([(1.12, .20), (1.18, 0)], 12, 'stone', b=.02); p.lathe([(.90, 1.26), (1.20, 1.24), (1.20, 1.15), (1.0, 1.12)], 12, 'plank', b=0)
    for i in range(6): a = i / 6 * TAU + .52; p.tube([(.98 * s_(a), 1.2, .98 * c_(a)), (.98 * s_(a), 2.4, .98 * c_(a))], .05, 'lacquer', 6)
    p.lathe([(.80, 2.42), (.84, 1.24)], 10, 'plank', a0=PI * .55, a1=PI * 1.45, b=0, tint=.8); tent(p, [(1.45, 2.36), (1.0, 2.75), (.45, 3.2), (.06, 3.75)], 10, (RED, CREAM), drop=.24, wave=.05); bulbs(p, ring(1.47, 12, 2.36), .06); knob(p, 0, 3.72, 0, .11, 'gold', 8); lantern(p, 0, 2.4, .2, .17, .32, 10, False); star(p, 0, 2.62, 1.52, .26, WARM)

# ================================================================ the street
def stall(p, A, B, icon, back=CREAM):
    """a stall 4.1 wide and 2.3 deep: a counter of 1.05 and a striped roof; the goods come after"""
    p.box((0, .50, .62), (4.0, .94, .16), 'plank', b=.02, grain=0, tint=.95)
    with paint('cloth'):
        for i in range(7): p.box((-1.71 + i * .57, .52, .715), (.52, .74, .03), 'plaster', b=0, tint=(A, CREAM)[i % 2], faces='ZxX')
    p.box((0, 1.0, .10), (4.24, .10, 1.45), 'plank', b=.02, grain=0); p.box((0, .5, -.98), (4.0, 1.0, .12), 'plank', b=0, grain=0, tint=.8); 
    for s in (-1, 1): p.box((s * 1.96, .5, -.16), (.10, .98, 1.5), 'plank', b=0, grain=2, tint=.85)
    with paint('cloth'): p.box((0, 2.0, -1.02), (3.9, 2.0, .08), 'plaster', b=0, tint=back * .86)
    for s in (-1, 1): p.tube([(s * 1.98, 0, .92), (s * 1.98, 2.86, .92)], .065, 'lacquer', 7); p.tube([(s * 1.98, 0, -1.0), (s * 1.98, 3.4, -1.0)], .065, 'lacquer', 7); knob(p, s * 1.98, 3.42, -1.0, .08, 'gold', 7)
    awning(p, 2.35, -1.22, 3.42, 1.72, 2.72, 10, (A, B), .30); bulbs(p, np.c_[np.linspace(-2.3, 2.3, 12), np.full(12, 2.70), np.full(12, 1.79)], .062); p.box((0, 2.80, 1.66), (4.6, .07, .07), 'lacquer', b=0)
    p.box((0, 3.62, .30), (1.9, .92, .10), 'lacquer', b=.03, grain=0); p.box((0, 3.62, .36), (1.70, .74, .04), 'lacgold', b=.01, grain=0)
    with paint('cloth'): p.box((0, 3.62, .385), (1.56, .60, .02), 'plaster', b=0, tint=NAVY, faces='Z')
    for s in (-1, 1): p.box((s * .7, 3.10, .30), (.08, .30, .06), 'lacquer', b=0); lantern(p, s * 1.72, 2.62, 1.35, .17, .32, 9 if p.lo else 11, False)
    with p.at(0, 3.62, .42): icon(p)
def cup(p, x, y, z, r, h, tint=CREAM, n=9): 
    with paint('cloth'): p.lathe([(r * .82, h * .92), (r, h), (r * .92, h * .5), (r * .5, 0)], n, 'plaster', b=0, soft=60, tint=tint); 
    return (x, y, z)
def at_(p, x, y, z, f, *a, **k):
    with p.at(x, y, z): f(p, 0, 0, 0, *a, **k)
@piece(ground=0)
def fair_stall_rings(p):
    def ico(p):
        with p.at(0, 0, 0, rx=PI / 2): p.sweep(ring(.21, 14), [(-.04, -.03), (.04, -.03), (.04, .03), (-.04, .03)], 'gold', closed=True); 
        flat(p, [(-.07, -.24), (.07, -.24), (.07, .06), (.03, .12), (.03, .24), (-.03, .24), (-.03, .12), (-.07, .06)], .03, .03, TEAL, 'plaster', 'cloth')
    stall(p, RED, CREAM, ico, NAVY * 1.3)
    for i in range(3): p.box((0, 1.10 + i * .20, -.30 - i * .27), (3.6, .12 + i * .02, .27), 'plank', b=0, grain=0, tint=.9)
    for i in range(3):
        for j in range(6): x = -1.45 + j * .58 + (i % 2) * .12; at_(p, x, 1.17 + i * .20, -.30 - i * .27, bottle, (TEAL, HONEY, PINK, JADE)[(i + j) % 4])
    for j, x in enumerate((-1.3, -1.12, 1.2)): 
        with p.at(x, 1.09 + (j % 2) * .04, .45): p.sweep(ring(.14, 10), [(-.018, -.018), (.018, -.018), (.018, .018), (-.018, .018)], 'gold', closed=True)
def bottle(p, x, y, z, tint):
    with paint('cloth'): p.lathe([(.022, .34), (.026, .24), (.065, .17), (.07, .02), (.05, 0)], 7, 'plaster', b=0, soft=50, tint=tint)
def bowl(p, x, y, z, tint=CREAM, r=.17, food=HONEY):
    with paint('cloth'): p.lathe([(r * .9, .10), (r, .115), (r * .72, .04), (r * .4, 0)], 9, 'plaster', b=0, soft=60, tint=tint); p.lathe([(0, .12), (r * .6, .115), (r * .9, .09)], 9, 'plaster', b=0, soft=60, tint=food)
def steamer(p, x, y, z, r=.27, n=2, open_=True):
    for i in range(n): p.lathe([(r * .9, .16 + i * .17), (r, .15 + i * .17), (r, .01 + i * .17), (r * .9, i * .17)], 12, 'bamboo', b=0, tint=1.05)
    if open_:
        with paint('cloth'):
            for i in range(5): a = i / 5 * TAU if i < 4 else 0; q = r * .5 if i < 4 else 0; at_(p, q * s_(a), .15 + (n - 1) * .17, q * c_(a), dumpling, r * .36)
    else: p.lathe([(0, .12 + n * .17), (r * .5, .10 + n * .17), (r * 1.02, .02 + n * .17), (r * 1.02, n * .17 - .02)], 12, 'bamboo', b=0); knob(p, 0, .12 + n * .17, 0, .04, 'gold', 6)
def dumpling(p, x, y, z, r): p.lathe([(0, r * 1.15), (r * .25, r * 1.0), (r * .75, r * .62), (r, r * .25), (r * .8, 0)], 7, 'plaster', b=0, soft=70, tint=CREAM)
@piece(ground=0)
def fair_stall_noodles(p):
    def ico(p):
        a = np.linspace(-PI / 2, PI / 2, 9); flat(p, [(.26 * s_(q), -.24 * c_(q) + .04) for q in a], 0, .05, RED, 'plaster', 'cloth')
        for i in range(3): pipe(p, [(-.12 + i * .12, .06, .02), (-.16 + i * .12, .14, .02), (-.08 + i * .12, .21, .02), (-.12 + i * .12, .28, .02)], .016, 'gold', 4)
    stall(p, HONEY, CREAM, ico, RED * 1.1)
    for x, r in ((-1.2, .36), (-.35, .30)):
        with p.at(x, 1.05, -.28): p.lathe([(r * .92, .42), (r, .43), (r, .10), (r * .8, 0)], 14, 'bronze', b=0, soft=50); p.lathe([(0, .39), (r * .9, .38)], 14, 'plaster', b=0, tint=HONEY); [p.tube([(s * r, .34, 0), (s * (r + .08), .36, 0)], .03, 'lacquer', 5) for s in (-1, 1)]
    for i in range(6): at_(p, .45 + (i % 3) * .46, 1.05, .30 - (i // 3) * .42, bowl, (CREAM, TEAL * 1.2)[i % 2], .17, HONEY)
    for i in range(5): at_(p, -1.5 + i * .72, 2.12, -.84, bowl, (CREAM, PINK)[i % 2], .15, RED)
    p.box((0, 2.07, -.84), (3.7, .06, .32), 'plank', b=0, grain=0)
def pfish(p, x, y, z, s, tint):
    with paint('cloth'):
        with p.at(x, y, z, k=s): p.lathe([(0, .5), (.16, .36), (.24, .10), (.17, -.22), (.05, -.42), (0, -.44)], 8, 'plaster', b=0, soft=70, tint=tint); flat(p, [(0, -.38), (.22, -.70), (0, -.60), (-.22, -.70)], 0, .03, tint * .9); [p.box((q * .12, .22, .17), (.06, .06, .05), 'plaster', b=0, tint=NAVY * .5) for q in (-1, 1)]
@piece(ground=0)
def fair_stall_fish(p):
    def ico(p):
        a = np.linspace(0, TAU, 13)[:-1]; flat(p, [(.20 * c_(q) - .05, .12 * s_(q)) for q in a], 0, .05, HONEY, 'plaster', 'cloth'); flat(p, [(.12, 0), (.30, .14), (.26, 0), (.30, -.14)], 0, .05, HONEY, 'plaster', 'cloth')
    stall(p, TEAL, CREAM, ico, SKY)
    with p.at(0, 1.05, .02):
        p.box((0, .12, .52), (3.4, .24, .08), 'plank', b=0, grain=0); p.box((0, .12, -.52), (3.4, .24, .08), 'plank', b=0, grain=0); [p.box((s * 1.68, .12, 0), (.08, .24, 1.0), 'plank', b=0, grain=2) for s in (-1, 1)]
        with paint('cloth'): p.box((0, .13, 0), (3.3, .04, 1.0), 'plaster', b=0, tint=TEAL * 1.15, faces='Y')
    for i in range(5):
        with p.at(-1.5 + i * .75, 2.3, -.80, rz=(i % 2 - .5) * .5): p.tube([(0, .55, 0), (0, .30, 0)], .008, 'rope', 3, cap=False); pfish(p, 0, 0, 0, .55, (RED, HONEY, PINK, CREAM, TEAL)[i])
    p.tube([(1.75, 1.05, .5), (1.95, 2.1, .85)], .018, 'bamboo', 5)
@piece(ground=0)
def fair_stall_lanterns(p):
    def ico(p): 
        a = np.linspace(0, TAU, 13)[:-1]; flat(p, [(.19 * s_(q), .16 * c_(q) + .02) for q in a], 0, .05, ROSE, 'plaster', 'glow'); flat(p, [(-.03, -.13), (.03, -.13), (.05, -.27), (-.05, -.27)], 0, .04, RED, 'plaster', 'cloth')
    stall(p, NAVY, CREAM, ico, PLUM)
    for j, y in enumerate((2.72, 2.16)):
        p.tube([(-1.9, y, -.74 + j * .06), (1.9, y, -.74 + j * .06)], .02, 'bamboo', 5)
        for i in range(6): lantern(p, -1.6 + i * .64 + (j % 2) * .1, y, -.74 + j * .06, .15 + .03 * ((i + j) % 2), .30 + .05 * (i % 2), 8, False)
    for x in (-1.2, 1.3): at_(p, x, 1.05, .15, candle)
def candle(p, x, y, z): 
    with paint('cloth'): p.lathe([(.05, .22), (.055, 0)], 7, 'plaster', b=0, tint=CREAM); p.lathe([(.05, .03), (.12, .035), (.10, 0)], 8, 'plaster', b=0, tint=HONEY)
    bulbs(p, [(0, .30, 0)], .06)
@piece(ground=0)
def fair_stall_buns(p):
    def ico(p):
        a = np.linspace(-PI / 2, PI / 2, 11); flat(p, [(.27 * s_(q), .24 * c_(q) * (1 + .12 * c_(q * 6)) - .12) for q in a], 0, .06, CREAM, 'plaster', 'cloth'); [flat(p, [(x - .015, -.02), (x + .015, -.02), (x * .8 + .01, .10), (x * .8 - .01, .10)], .04, .02, HONEY, 'plaster', 'cloth') for x in (-.12, 0, .12)]
    stall(p, JADE, CREAM, ico, HONEY)
    for i, (x, n, o) in enumerate(((-1.45, 3, False), (-.80, 1, True), (-.15, 2, True), (.55, 1, True), (1.3, 4, False))): at_(p, x, 1.05, .12 - (i % 2) * .15, steamer, .28, n, o)
    p.box((0, 2.07, -.84), (3.7, .06, .32), 'plank', b=0, grain=0); [at_(p, -1.5 + i * .75, 2.1, -.84, steamer, .20, 1 + i % 2, False) for i in range(5)]
def mill(p, x, y, z, r=.2, tint=RED):
    with p.at(x, y, z):
        p.tube([(0, -.55, -.03), (0, 0, -.03)], .012, 'bamboo', 4)
        with paint('cloth'):
            for i in range(4):
                a = i * PI / 2; R = lambda q, b: (q * s_(a + b), q * c_(a + b)); P = np.array([(0, 0, 0), (*R(r, 0), 0), (*R(r * .74, .72), .05)]); N = (0, 0, 1)
                for s in (1, -1): p.put('plaster', P, np.tile([0, 0, float(s)], (3, 1)), uv('plaster', np.array([.1, .14, .12]), np.array([.2, .7, .5])), (tint, CREAM)[i % 2], [(0, 1, 2)])
def hat(p, x, y, z, tint, r=.15):
    with p.at(x, y, z): tent(p, [(r, 0), (r * .5, r * 1.3), (.01, r * 2.6)], 6, (tint, CREAM), 1, both=False); bulbs(p, [(0, r * 2.7, 0)], .04, HONEY)
def ball_(p, x, y, z, r, tint, L=.8, seg=9):
    with paint('glow'): p.lathe([(0, r), (r * .55, r * .84), (r * .95, r * .30), (r * .9, -.30 * r), (r * .5, -.88 * r), (.03, -1.15 * r)], seg, 'plaster', b=0, soft=80, tint=tint)
    with p.at(x, y, z): pass
@piece(ground=0)
def fair_stall_gifts(p):
    def ico(p): flat(p, [(-.20, -.24), (.20, -.24), (.20, .10), (-.20, .10)], 0, .06, RED, 'plaster', 'cloth'); flat(p, [(-.04, -.24), (.04, -.24), (.04, .10), (-.04, .10)], .04, .02, HONEY, 'plaster', 'cloth'); [flat(p, [(0, .10), (s * .16, .26), (s * .20, .12)], .02, .04, HONEY, 'plaster', 'cloth') for s in (-1, 1)]
    stall(p, PINK, CREAM, ico, TEAL * 1.1)
    p.box((0, 2.0, -.84), (3.7, .06, .30), 'plank', b=0, grain=0)
    for i in range(5): hat(p, -1.5 + i * .75, 2.04, -.84, (RED, TEAL, HONEY, PLUM, JADE)[i])
    for i in range(6): mill(p, -1.5 + i * .5, 1.72, -.18 - (i % 2) * .2, .2, (RED, TEAL, HONEY)[i % 3])
    for i, (x, y) in enumerate(((1.5, 2.2), (1.75, 1.95), (1.25, 1.90), (1.52, 1.70))):
        p.tube([(1.5, 1.05, .1), (x, y - .22, .1)], .007, 'rope', 3, cap=False)
        with p.at(x, y, .1 + (i % 2) * .12): ball_(p, 0, 0, 0, .19, (ROSE, MINT, WARM, SKY)[i])
@piece(MOVE, lo=False)
def fair_flags(p):
    string(p, (-5.3, 0, 0), (5.3, 0, 0), 1.0, 20, .08, (WARM, ROSE, WARM, MINT)); string(p, (-5.3, .12, .3), (5.3, .12, .3), .72, 21, .07, (RED, CREAM, TEAL, HONEY, PINK), True); [lantern(p, x, -.74 + abs(x) * .06, 0, .22, .42, 10) for x in (-1.7, 1.7)]
@piece(ground=0)
def fair_bench(p):
    for s in (-1, 1): p.box((s * .62, .21, 0), (.09, .42, .42), 'lacquer', b=.015); p.box((s * .62, .62, -.20), (.08, .5, .06), 'lacquer', b=.01)
    for i in range(3): p.box((0, .44, -.15 + i * .15), (1.6, .05, .13), 'plank', b=.01, grain=0)
    for i in range(2): p.box((0, .66 + i * .16, -.20), (1.6, .12, .04), 'plank', b=.01, grain=0)
@piece(ground=0)
def fair_fountain(p):
    n = 12
    p.lathe([(3.92, .62), (4.0, .66), (4.44, .66), (4.52, .60), (4.42, .52), (4.42, .16), (4.60, .10), (4.60, 0)], 36, 'stone', b=0, soft=30); p.lathe([(3.90, .10), (3.92, .62)], 36, 'stone', b=0, tint=.7); p.lathe([(4.43, .50), (4.43, .20)], 36, 'petals', b=0)
    p.lathe([(0, .10), (3.95, .08)], 24, 'mossy', b=0, tint=.55)
    p.lathe([(.34, 1.30), (.42, 1.1), (.55, .7), (.9, .3), (1.0, 0)], 16, 'stone', b=0, soft=60); p.lathe([(1.45, 1.42), (1.62, 1.52), (1.70, 1.46), (1.3, 1.16), (.36, .95)], 24, 'petals', b=0, soft=60); p.lathe([(0, 1.44), (1.48, 1.44)], 24, 'jade', b=0, tint=1.1)
    p.lathe([(.18, 2.45), (.24, 2.1), (.32, 1.45)], 12, 'stone', b=0, soft=60); p.lathe([(.70, 2.52), (.82, 2.60), (.88, 2.55), (.62, 2.35), (.2, 2.22)], 18, 'petals', b=0, soft=60); p.lathe([(0, 2.54), (.72, 2.54)], 18, 'jade', b=0, tint=1.1)
    bulbs(p, ring(1.70, 14, 1.36), .055); bulbs(p, ring(.86, 9, 2.44), .045); bulbs(p, ring(4.22, 24, .74), .07)
    with p.at(0, 2.58, 0): p.lathe([(0, .82), (.30, .74), (.52, .52), (.60, .30), (.52, .20), (.2, .14)], 14, 'jade', b=0, soft=60); p.lathe([(.61, .36), (.66, .30), (.58, .22)], 14, 'gold', b=0); 
    with p.at(0, 2.86, .60, rx=1.15): p.lathe([(0, .52), (.12, .47), (.18, .34), (.13, .12), (.12, -.1)], 9, 'jade', b=0, soft=70, tint=1.1)
    for s in (-1, 1):
        for z, a in ((.36, .5), (-.34, 2.3)):
            with p.at(s * .40, 2.80, z, ry=s * a, rx=-.15): p.box((0, 0, .30), (.24, .07, .52), 'jade', b=.03, tint=1.1)

# ================================================================ the big wheel
@piece(MOVE, reach=.5)
def fair_wheel(p):
    # both rings stand behind the gondolas (they hang in front of it on an axle), so nothing of the wheel turns through your view
    R = 15.7; m = 48 if p.lo else 96; hub = ring(R, m, 0, 0, 'x')
    for z in (-2.95, -1.95):
        for r, w, tl in ((R, .19, 'lacquer'), (R - 1.25, .13, 'lacquer'), (R * .52, .16, 'lacquer')): q = ring(r, m if r > 10 else m // 2, 0, 0, 'x', z); p.sweep(q, [(-w * .42, -w / 2), (w * .42, -w / 2), (w * .42, w / 2), (-w * .42, w / 2)], tl, up=(0, 0, 1), closed=True, us=.6)
        for i in range(16):
            a = i / 16 * TAU; d = V3(s_(a), -c_(a), 0); beam(p, (*(d[:2] * .9), z + .35), (*(d[:2] * R), z), .20, 'lacquer', d=.14); b = a + TAU / 32; e = V3(s_(b), -c_(b), 0)
            if not p.lo: beam(p, (*(d[:2] * (R * .52)), z), (*(e[:2] * (R - 1.25)), z), .09, 'gold'); beam(p, (*(V3(s_(a + TAU / 16), -c_(a + TAU / 16), 0)[:2] * (R * .52)), z), (*(e[:2] * (R - 1.25)), z), .09, 'gold')
            for j in range(4): u = (i * 4 + j) / 64 * TAU; v = (i * 4 + j + 1) / 64 * TAU; 
            if not p.lo:
                for j in range(4): u, v = [(i + (j + k) / 4) / 16 * TAU for k in (0, 1)]; A, B = (R, R - 1.25) if j % 2 else (R - 1.25, R); beam(p, (A * s_(u), A * c_(u), z), (B * s_(v), B * c_(v), z), .07, 'gold')
        o = -1.75 if z > -2 else -3.15; bulbs(p, ring(R, 64 if p.lo else 96, 0, 0, 'x', o), .13); bulbs(p, ring(R * .52, 32, 0, .1, 'x', o), .11, ROSE)
        for k in range(5): bulbs(p, ring(2.6 + k * 1.1, 16, 0, 0, 'x', o + .35 * (1 - (2.6 + k * 1.1) / R) + .08), .085, (WARM, MINT)[k % 2])
        with p.at(0, 0, 1.45 if z > -2 else -2.9, ry=0 if z > -2 else PI):
            disc(p, 0, 0, .12, 2.0, 'lacgold', .3, 28); moon(p, 0, 0, .36, 1.62, WARM); turtle(p, 0, -.1, .42, 1.05)
            for i in range(16): a = i / 16 * TAU; star(p, 2.35 * s_(a), 2.35 * c_(a), .12, .22, (ROSE, WARM)[i % 2])
    for i in range(16): a = i / 16 * TAU; p.tube([(R * s_(a), -R * c_(a), -3.0), (R * s_(a), -R * c_(a), .1)], .085, 'gold', 6); p.tube([((R - 1.25) * s_(a), -(R - 1.25) * c_(a), -1.95), (R * s_(a), -R * c_(a), -.75)], .055, 'gold', 5)
    with p.at(0, 0, 0, rx=PI / 2): p.lathe([(.9, 1.5), (.95, .8), (.7, 0), (.95, -1.6), (.9, -2.95)], 14, 'lacquer', b=0, soft=50)
@piece(MOVE, reach=.7)
def fair_gondola(p):
    if p.lo:                                                                          # far away: a striped bowl, four poles, a roof
        with paint('cloth'): [p.lathe([(1.28, -1.24), (1.24, -1.72), (.30, -2.26)], 1, 'plaster', a0=i / 8 * TAU, a1=(i + 1) / 8 * TAU, b=0, soft=70, tint=(RED, CREAM)[i % 2]) for i in range(8)]; p.lathe([(.3, -1.9), (1.14, -1.24)], 8, 'plaster', b=0, tint=.62)
        for i in range(4): a = (i + .5) / 4 * TAU; p.tube([(1.18 * s_(a), -1.25, 1.18 * c_(a)), (1.24 * s_(a), .06, 1.24 * c_(a))], .05, 'gold', 3, cap=False)
        tent(p, [(1.62, .02), (.10, .78)], 8, (TEAL, CREAM)); bulbs(p, ring(1.64, 6, .06), .08); lantern(p, 0, .22, -1.05, .15, .28, 5, False); return
    with paint('cloth'):
        for i in range(12): p.lathe([(1.14, -1.24), (1.28, -1.30), (1.24, -1.72), (.92, -2.10), (.30, -2.26)], 2, 'plaster', a0=i / 12 * TAU, a1=(i + 1) / 12 * TAU, b=0, soft=70, tint=(RED, CREAM)[i % 2])
        p.lathe([(0, -2.02), (.86, -2.0), (1.12, -1.70), (1.15, -1.24)][::-1], 14, 'plaster', b=0, tint=.62)
    p.lathe([(1.16, -1.20), (1.27, -1.18), (1.33, -1.25), (1.27, -1.33), (1.16, -1.31)], 18, 'gold', b=0, soft=60); p.lathe([(0, -1.66), (.45, -1.64), (.50, -1.70), (.50, -2.0)], 10, 'plank', b=0)
    p.box((0, -1.68, -.62), (1.7, .10, .60), 'plank', b=.02, grain=0); 
    for i in range(6): a = (i + .5) / 6 * TAU; p.tube([(1.18 * s_(a), -1.25, 1.18 * c_(a)), (1.24 * s_(a), .06, 1.24 * c_(a))], .038, 'gold', 5)
    tent(p, [(1.62, .10), (1.12, .36), (.52, .56), (.10, .78)], 12, (TEAL, CREAM), drop=.18, wave=.04); bulbs(p, ring(1.64, 12, .10), .06); knob(p, 0, .76, 0, .11, 'gold', 8); lantern(p, 0, .22, -1.05, .15, .28, 9, False); tassel(p, 0, -2.25, 0, .5, .07)
@piece(ground=0, reach=.6)
def fair_wheel_legs(p):
    H = 18.9; Z = lambda z, t: 3.6 - 1.2 * t if z > 0 else -4.9 + 1.2 * t
    for z in (-1, 1):
        for s in (-1, 1): beam(p, (s * 7.6, .4, Z(z, 0)), (s * .35, H, Z(z, 1)), .62, 'lacquer', d=.42); p.box((s * 7.6, .35, Z(z, 0)), (1.5, .7, 1.2), 'stone', b=.06); bulbs(p, [V3(s * 7.6, .4, Z(z, 0)) * (1 - t) + V3(s * .35, H, Z(z, 1)) * t + V3(0, 0, z * .30) for t in np.linspace(.05, .94, 20)], .10)
        for t in (.30, .62): x = 7.6 * (1 - t) + .35 * t; y = .4 * (1 - t) + H * t; q = Z(z, t); beam(p, (-x, y, q), (x, y, q), .30, 'lacgold')
        with p.at(0, H, Z(z, 1) + z * .2, ry=0 if z > 0 else PI): disc(p, 0, 0, .1, .95, 'bronze', .3, 18)
    with p.at(0, H, 0, rx=PI / 2): p.lathe([(.38, 2.7), (.38, -4.0)], 12, 'bronze', b=0)
    with p.at(0, 0, 3.5):                                                             # the platform and the way up
        p.box((0, .83, 0), (6.8, .14, 4.2), 'plank', b=.02, grain=0); p.box((0, .40, 0), (6.5, .78, 3.9), 'stone', b=0)
        for x in np.linspace(-3.1, 3.1, 9): p.box((x, .42, 1.98), (.10, .72, .06), 'lacquer', b=0)
        bulbs(p, [(x, .82, 2.14) for x in np.linspace(-3.3, 3.3, 14) if abs(x) > 1.7], .06, ROSE); q = np.array([(1.7, 2.05), (1.7, 5.3), (-1.7, 5.3), (-1.7, 2.05)])
        P = np.array([(x, .9 if z < 3 else .02, z) for x, z in q]); p.put('plank', P, np.tile([0, .96, .27], (4, 1)), uv('plank', q[:, 0] / 5.12, (q[:, 1] - 2) / 3.4 * .9 + .05), .9, [(0, 1, 2), (0, 2, 3)])
        for s in (-1, 1):
            p.put('plank', np.array([(s * 1.7, .9, 2.05), (s * 1.7, .02, 5.3), (s * 1.7, 0, 2.05)]), np.tile([float(s), 0, 0], (3, 1)), uv('plank', np.array([.1, .7, .1]), np.array([.2, .8, .8])), .7, [(0, 1, 2)]); X = s * 3.25
            for z in (-1.6, 0, 1.8): p.tube([(X, .9, z), (X, 1.85, z)], .055, 'lacquer', 6); knob(p, X, 1.86, z, .075, 'gold', 7)
            p.tube([(X, 1.72, -1.6), (X, 1.72, 1.8)], .04, 'lacquer', 5); p.tube([(X, 1.30, -1.6), (X, 1.30, 1.8)], .03, 'lacquer', 5)
            for k in range(2): x = s * (1.9 + k * 1.35); p.tube([(x, .9, 1.95), (x, 1.85, 1.95)], .055, 'lacquer', 6); knob(p, x, 1.86, 1.95, .075, 'gold', 7)
            p.tube([(s * 1.9, 1.72, 1.95), (s * 3.25, 1.72, 1.95)], .04, 'lacquer', 5)

# ================================================================ the carousel
@piece(ground=0, reach=.5)
def fair_carousel_floor(p): p.lathe([(6.3, .20), (7.0, .20), (7.12, .15), (7.12, 0)], 40, 'stone', b=0); p.lathe([(6.3, .20), (6.3, .05)], 40, 'stone', b=0, tint=.5); bulbs(p, ring(7.0, 32, .22), .05)
@piece(MOVE, reach=.6)
def fair_carousel_deck(p):
    p.lathe([(1.2, .45), (3.6, .45), (6.05, .45), (6.2, .40)], 40, 'plank', b=0, tint=1.05); p.lathe([(6.2, .41), (6.24, .36), (6.24, .14), (6.1, .10)], 40, 'lacgold', b=0)
    with paint('cloth'):
        for i in range(12): p.lathe([(1.16, 4.3), (1.32, 3.6), (1.32, .9), (1.5, .45)], 2, 'plaster', a0=i / 12 * TAU, a1=(i + 1) / 12 * TAU, b=0, tint=(CREAM, RED, CREAM, TEAL)[i % 4])
    for y in (.95, 2.3, 3.6): p.lathe([(1.33, y + .06), (1.41, y + .04), (1.41, y - .04), (1.33, y - .06)], 24, 'gold', b=0); bulbs(p, ring(1.44, 12, y), .06)
    for i in range(6):
        a = i / 6 * TAU
        with p.at(1.36 * s_(a), 2.95, 1.36 * c_(a), ry=a): moon(p, 0, 0, .03, .34, (WARM, SKY)[i % 2]); star(p, 0, 0, .06, .2, (ROSE, WARM)[i % 2])
@piece(MOVE, reach=.7)
def fair_carousel_top(p):
    tent(p, [(6.7, 4.75), (5.2, 5.5), (3.2, 6.15), (1.3, 7.1), (.12, 8.4)], 16, (RED, CREAM), sub=3, drop=.52, wave=.10); knob(p, 0, 8.35, 0, .26, 'gold', 12); flag(p, 0, 8.55, 0, 1.3, 1.2, TEAL)
    p.lathe([(6.66, 4.98), (6.80, 4.90), (6.80, 4.70), (6.64, 4.64)], 48, 'gold', b=0, soft=50); bulbs(p, ring(6.86, 40, 4.80), .10); bulbs(p, ring(4.7, 24, 4.62), .07, ROSE)
    p.lathe([(1.2, 4.62), (6.6, 4.66)][::-1], 32, 'plank', b=0, tint=.7)
    for i in range(16): a = i / 16 * TAU; beam(p, (1.2 * s_(a), 4.58, 1.2 * c_(a)), (6.6 * s_(a), 4.62, 6.6 * c_(a)), .10, 'gold')
    for i in range(8): a = (i + .5) / 8 * TAU; lantern(p, 5.7 * s_(a), 4.56, 5.7 * c_(a), .22, .42, 10)
@piece(MOVE, lo=False)
def fair_pole(p):
    p.lathe([(.045, 4.66), (.045, .44)], 8, 'gold', b=0, soft=80); n = 40; a = np.linspace(0, 7 * TAU, n); p.tube(np.c_[.05 * np.sin(a), np.linspace(.5, 4.6, n), .05 * np.cos(a)], .018, 'gold', 4, cap=False); knob(p, 0, .46, 0, .09, 'gold', 8)

# ================================================================ the swing ride
@piece(ground=0, reach=.6)
def fair_swing_mast(p):
    p.lathe([(2.2, .50), (2.5, .50), (2.6, .44), (2.6, 0)], 28, 'stone', b=0); p.lathe([(0, .5), (2.2, .5)], 28, 'plank', b=0); bulbs(p, ring(2.5, 20, .53), .055)
    with paint('cloth'):
        for i in range(10): p.lathe([(.52, 7.6), (.62, 5.0), (.72, 2.2), (.98, 1.0), (1.05, .5)], 2, 'plaster', a0=i / 10 * TAU, a1=(i + 1) / 10 * TAU, b=0, soft=60, tint=(TEAL, CREAM)[i % 2])
    for y, r in ((1.02, 1.02), (2.3, .76), (4.9, .66), (7.5, .58)): p.lathe([(r - .02, y + .08), (r + .07, y + .05), (r + .07, y - .05), (r - .02, y - .08)], 18, 'gold', b=0); bulbs(p, ring(r + .10, 12, y), .06)
    for k in range(3): t = np.linspace(0, 1, 12); a = t * 3.2 + k * TAU / 3; r = .70 - .1 * t; bulbs(p, np.c_[(r + .05) * np.sin(a), 2.4 + t * 4.9, (r + .05) * np.cos(a)], .06, ROSE)
@piece(MOVE, reach=.7)
def fair_swing_top(p):
    r = 4.8
    tent(p, [(r + .45, .25), (3.6, .95), (1.9, 1.45), (.75, 2.2), (.1, 3.3)], 14, (TEAL, CREAM), sub=2, drop=.42, wave=.08); knob(p, 0, 3.25, 0, .2, 'gold', 10); flag(p, 0, 3.4, 0, 1.2, 1.1, RED)
    p.lathe([(.6, .02), (r + .40, .06)][::-1], 28, 'plank', b=0, tint=.65); p.lathe([(r + .42, .44), (r + .56, .36), (r + .56, .12), (r + .42, .04)], 42, 'gold', b=0, soft=50); bulbs(p, ring(r + .62, 28, .24), .10); bulbs(p, ring(3.0, 14, -.02), .07, ROSE)
    for i in range(14): a = i / 14 * TAU; beam(p, (.6 * s_(a), 0, .6 * c_(a)), (r * s_(a), 0, r * c_(a)), .10, 'gold')
    p.lathe([(.62, .1), (.70, -.35), (.56, -.8)], 14, 'lacquer', b=0, soft=50)
@piece(MOVE)
def fair_chair(p):
    L = 5.3; p.box((0, -.045, .02), (.60, .07, .46), 'plank', b=.02, grain=0)
    with paint('cloth'): p.skin(lambda u, v: ((u * 2 - 1) * .31 * (1 - .1 * v), v * .56, -.22 - .06 * v + .05 * (u * 2 - 1) ** 2), 4, 2, 'plaster', lambda a, b: (a * .1, .2 + b * .6), RED, both=True)
    for x in (-.31, .31): p.tube([(x, .26, -.22), (x, .26, .22)], .022, 'gold', 5); [p.tube([(x, 0, z), (x * .35, L, 0)], .011, 'rope', 3, cap=False) for z in (-.22, .22)]
    p.tube([(-.31, .24, .22), (.31, .24, .22)], .018, 'gold', 4); bulbs(p, [(-.33, .28, .24), (.33, .28, .24)], .05)

# ================================================================ the tower
@piece(ground=0, reach=.6)
def fair_tower(p):
    H = 28.2; p.lathe([(3.2, .35), (3.5, .35), (3.6, .28), (3.6, 0)], 32, 'stone', b=0); p.lathe([(0, .35), (3.2, .35)], 28, 'plank', b=0); bulbs(p, ring(3.45, 24, .38), .055)
    for i in range(4):
        a = (i + .5) * PI / 2; x, z = 1.0 * s_(a), 1.0 * c_(a); p.sweep([(x, .3, z), (x, H, z)], [(-.12, -.12), (.12, -.12), (.12, .12), (-.12, .12)], 'lacquer', up=(0, 0, 1)); bulbs(p, [(x * 1.18, y, z * 1.18) for y in np.arange(1.5, H, 1.25)], .085)
        b = a + PI / 2; X, Z = 1.0 * s_(b), 1.0 * c_(b)
        for k in range(8 if p.lo else 16): y0, y1 = [.6 + (H - .8) * (k + q) / (8 if p.lo else 16) for q in (0, 1)]; A, B = ((x, z), (X, Z)) if k % 2 else ((X, Z), (x, z)); beam(p, (A[0], y0, A[1]), (B[0], y1, B[1]), .08, 'gold')
        c = i * PI / 2                                                             # the rails of the cabins
        for q in (-.35, .35): x0, z0 = .92 * s_(c) + q * c_(c), .92 * c_(c) - q * s_(c); p.tube([(x0, .4, z0), (x0, H - 1, z0)], .05, 'bronze', 5)
    for k in range(5): p.lathe([(1.12, 3.4 + k * 5.0), (1.26, 3.3 + k * 5.0), (1.26, 3.0 + k * 5.0), (1.12, 2.9 + k * 5.0)], 4, 'lacgold', b=0, ph=PI / 4)
    tent(p, [(2.45, H - .1), (1.7, H + .5), (.75, H + 1.25), (.1, H + 2.0)], 12, (NAVY, CREAM), drop=.4, wave=.06); bulbs(p, ring(2.5, 18, H - .1), .11); knob(p, 0, H + 1.95, 0, .16, 'gold', 10); star(p, 0, H + 2.4, 0, .58, WARM, 5, .16); star(p, 0, H + 2.4, .001, .36, WHITE, 5, .2)      # nothing may be higher than 31.2 m: the pack counts no further
@piece(MOVE)
def fair_cabin(p):
    p.box((0, -.10, .02), (2.2, .16, .62), 'lacquer', b=.03, grain=0); p.box((0, .46, -.40), (2.3, 1.25, .12), 'lacquer', b=.03, grain=0)
    with paint('cloth'): [p.box((x, .01, .04), (.66, .10, .52), 'plaster', b=.03, tint=HONEY) for x in (-.72, 0, .72)]; [p.box((x, .52, -.31), (.62, .96, .10), 'plaster', b=.03, tint=HONEY) for x in (-.72, 0, .72)]
    for x in (-1.08, -.36, .36, 1.08): p.tube([(x, .05, .26), (x, .52, .22), (x, .60, -.30)], .03, 'gold', 5)
    p.tube([(-1.08, .36, .28), (1.08, .36, .28)], .035, 'gold', 6); bulbs(p, [(x, 1.14, -.33) for x in np.linspace(-1.05, 1.05, 7)], .06); [p.box((s * .35, .3, -.55), (.16, .9, .22), 'bronze', b=0) for s in (-1, 1)]

# ================================================================ the boats
@piece(MOVE)
def fair_boat(p):
    with paint('cloth'):
        for i in range(12): p.lathe([(.90, .40), (1.02, .30), (1.0, .02), (.8, -.16)], 2, 'plaster', a0=i / 12 * TAU, a1=(i + 1) / 12 * TAU, b=0, soft=60, tint=(RED, CREAM)[i // 2 % 2])
        p.lathe([(1.02, .30), (1.13, .28), (1.18, .18), (1.13, .08), (1.0, .06)], 20, 'plaster', b=0, soft=80, tint=NAVY); p.lathe([(.90, .40), (.78, .22), (.70, .04), (0, .03)], 16, 'plaster', b=0, soft=40, tint=HONEY * .8)
    p.lathe([(.88, .44), (.95, .43), (.95, .37), (.88, .36)], 20, 'gold', b=0); p.box((0, .30, -.42), (1.15, .10, .46), 'plank', b=.02, grain=0)
    p.sweep(curve([(0, .3, .86), (0, .62, 1.08), (0, .92, 1.0), (0, 1.0, .84)], 4 if p.lo else 9), [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)], 'gold', up=(1, 0, 0)); bulbs(p, [(0, .94, .80)], .10, ROSE)
    p.tube(curve([(.82, .3, -.40), (1.0, .95, -.50), (.94, 1.36, -.46), (.78, 1.42, -.40)], 4 if p.lo else 8), .028, 'lacquer', 6); lantern(p, .76, 1.42, -.40, .16, .30, 10)
@piece(ground=0)
def fair_dock(p):
    for i in range(9): p.box((-1.24 + i * .31, .08, 0), (.29, .08, 2.8), 'plank', b=.01, grain=2)
    for x in (-1.3, 1.3):
        for z in (-1.3, 1.3): p.lathe([(.10, 1.0), (.11, -.9)], 8, 'lacquer', b=0); 
        for z in (-1.3, 1.3):
            with p.at(x, 0, z): p.lathe([(.09, 1.05), (.10, -.9)], 8, 'lacquer', b=0); knob(p, 0, 1.05, 0, .10, 'gold', 8)
        p.tube(sag((x, .9, -1.3), (x, .9, 1.3), .16, 7), .03, 'rope', 5, cap=False)
    for x in (-1.3, 1.3): p.tube([(x, 1.0, -1.3), (x, 2.9, -1.3)], .06, 'lacquer', 6)
    p.box((0, 2.75, -1.3), (3.4, .12, .12), 'lacquer', b=.02); p.box((0, 3.05, -1.3), (1.9, .50, .08), 'lacgold', b=.02, grain=0); flat(p, [(-.42, .02), (.42, .02), (.28, -.16), (-.28, -.16)], -1.25, .04, RED, 'plaster', 'cloth', 3.05); flat(p, [(0, .04), (.02, .22), (.24, .05)], -1.25, .04, CREAM, 'plaster', 'cloth', 3.05); [lantern(p, x, 2.68, -1.3, .17, .32, 9) for x in (-.85, .85)]

# ================================================================ the coaster
def carriage(p, A, B):
    n = 9; z = np.linspace(-.92, .92, n)
    for s in (-1, 1):                                                              # sides that sweep up, painted like a cloud
        h = .62 + .30 * np.clip(-z / .92, 0, 1) ** 1.4 + .06 * np.sin(z * 4)
        with paint('cloth'):
            P = np.stack([np.c_[np.full(n, s * .58), h, z], np.c_[np.full(n, s * .62), h * .55 + .1, z], np.c_[np.full(n, s * .52), np.full(n, .10), z]]); u = lambda m, k: uv('plaster', np.linspace(0, .36, k)[None] * np.ones((m, 1)), np.linspace(.1, .9, m)[:, None] * np.ones((1, k))); grid(p, P, 'plaster', u, A, out=P * [0, 1, 1]); grid(p, P * [.93, 1, .99], 'plaster', u, A * .6, out=P * [3, 1, 1])
        p.tube(np.c_[np.full(n, s * .585), h + .01, z], .035, 'gold', 5); bulbs(p, [(s * .66, .34, q) for q in (-.6, 0, .6)], .055)
    p.box((0, .12, 0), (1.06, .10, 1.86), 'plank', b=0, grain=2, tint=.8); p.box((0, .36, -.30), (1.04, .12, .56), 'plank', b=.02, grain=0)
    with paint('cloth'): p.box((0, .44, -.30), (.98, .08, .50), 'plaster', b=.03, tint=B); p.box((0, .86, -.66), (1.02, .92, .12), 'plaster', b=.04, tint=B); p.box((0, .9, -.735), (1.08, 1.0, .05), 'plaster', b=.01, tint=A)
    p.tube([(-.5, .50, .12), (-.44, .82, .16), (.44, .82, .16), (.5, .50, .12)], .035, 'gold', 6)
@piece(MOVE)
def fair_car(p): carriage(p, RED, HONEY); p.box((0, .42, .90), (1.04, .62, .08), 'lacquer', b=.02, grain=0)
@piece(MOVE)
def fair_car_head(p):
    """the front one: the head of a cloud carp that swims up the wind, a lamp on its nose"""
    carriage(p, RED, HONEY); z = [.86, 1.10, 1.45, 1.80, 2.06, 2.16]; w = [.60, .62, .55, .42, .26, .02]; t = [.72, .74, .68, .58, .47, .40]; b = [.10, .08, .10, .16, .26, .36]; n = 8 if p.lo else 14; a = np.linspace(0, TAU, n + 1)
    P = np.stack([np.c_[W * np.sin(a), (T + B) / 2 + (T - B) / 2 * np.cos(a), np.full(n + 1, Z)] for Z, W, T, B in zip(z, w, t, b)])
    with paint('cloth'):
        grid(p, P, 'plaster', lambda m, k: uv('plaster', np.linspace(0, .3, m)[:, None] * np.ones((1, k)), (.5 - .42 * np.cos(np.linspace(0, TAU, k)))[None] * np.ones((m, 1))), lambda P, N: np.where(P[..., 1:2] > .36, RED, CREAM), True, P * [0, 0, 1] + [0, .38, 0])
        for s in (-1, 1):
            p.skin(lambda u, v, s=s: (s * (.50 + .50 * u), .42 + .34 * u * (1 - .3 * v) - .1 * v, 1.25 - .55 * v - .62 * u), 3, 2, 'plaster', lambda q, r: (q * .1, .2 + r * .6), HONEY, both=True)
            with p.at(s * .40, .66, 1.42, ry=s * .9): disc(p, 0, 0, 0, .14, 'plaster', .10, 10, WHITE, False); disc(p, 0, 0, .06, .075, 'plaster', .06, 8, NAVY * .4, False)
            pipe(p, curve([(s * .22, .44, 2.0), (s * .46, .40, 2.16), (s * .74, .56, 1.96), (s * .80, .78, 1.70)], 5 if p.lo else 9), .024, 'gold', 4)
        p.skin(lambda u, v: (.0 + 0 * u, .70 + .30 * np.sin(u * PI) * v, .92 + u * .72), 6, 1, 'plaster', lambda q, r: (q * .15, .2 + r * .6), HONEY, both=True)
    with p.at(0, .56, 1.98): p.tube([(0, 0, 0), (0, .12, .10)], .02, 'gold', 4); bulbs(p, [(0, .20, .13)], .12)
@piece(ground=0, reach=.7)
def fair_station(p):
    with p.at(3.2, 0, -1):
        p.box((0, .88, 0), (3.8, .14, 14), 'plank', b=.02, grain=2); p.box((0, .40, 0), (3.5, .80, 13.8), 'stone', b=0); bulbs(p, [(-1.92, .84, z) for z in np.linspace(-6.8, 6.8, 18)], .06, ROSE)
        P = np.array([(1.9, .9, 1.7), (5.2, .02, 1.7), (5.2, .02, -1.7), (1.9, .9, -1.7)]); p.put('plank', P, np.tile([.27, .96, 0], (4, 1)), uv('plank', P[:, 2] / 5.12, (P[:, 0] - 1.9) / 3.6 + .04), .9, [(0, 1, 2), (0, 2, 3)]); [p.put('plank', np.array([(1.9, .9, s * 1.7), (5.2, .02, s * 1.7), (1.9, 0, s * 1.7)]), np.tile([0, 0, float(s)], (3, 1)), uv('plank', np.array([.1, .7, .1]), np.array([.2, .8, .8])), .7, [(0, 1, 2)]) for s in (-1, 1)]
        for z0, z1 in ((-6.8, -1.9), (1.9, 6.8)):
            for z in np.linspace(z0, z1, 4): p.tube([(1.78, .9, z), (1.78, 1.85, z)], .05, 'lacquer', 6); knob(p, 1.78, 1.86, z, .07, 'gold', 6)
            for y in (1.35, 1.72): p.tube([(1.78, y, z0), (1.78, y, z1)], .035, 'lacquer', 5)
    for z in (-7.6, -3.2, 1.2, 5.6):                                                  # posts and the roof over train and platform
        for x in (-1.7, 4.9): p.box((x, 2.3, z), (.24, 4.6, .24), 'lacquer', b=.03, grain=1); p.box((x, .2, z), (.5, .4, .5), 'stone', b=.03)
        beam(p, (-1.9, 4.5, z), (5.1, 4.5, z), .24, 'lacquer'); lantern(p, 1.7, 4.36, z, .26, .50)
    k = 5 if p.lo else 9; t = np.linspace(0, 1, k); n = 16
    for s in (-1, 1):                                                              # a roof like a wave, striped
        for i in range(n):
            z = np.linspace(-8.6 + i * 15.2 / n, -8.6 + (i + 1) * 15.2 / n, 2); X = 1.6 + s * 4.3 * t; Y = 6.5 - 2.1 * t ** .75 + .35 * t ** 4; P = np.stack([np.tile(X[:, None], (1, 2)), np.tile(Y[:, None], (1, 2)), np.tile(z, (k, 1))], -1); u = lambda m, kk, i=i: uv('plaster', (i * .13 + np.linspace(0, .1, kk))[None] * np.ones((m, 1)), np.linspace(.05, .95, m)[:, None] * np.ones((1, kk))); c = (RED, CREAM)[i % 2]
            with paint('cloth'): grid(p, P, 'plaster', u, c, out=P * [1, 0, 1] - [0, 3, 0]); grid(p, P - [0, .04, 0], 'plaster', u, c * .62, out=P * [1, 1, 1] + [0, 9, 0])
        X = 1.6 + s * 4.32; p.tube([(X, 4.74, -8.6), (X, 4.74, 6.6)], .07, 'gold', 6); bulbs(p, [(X + s * .06, 4.68, z) for z in np.linspace(-8.4, 6.4, 20)], .09)
    p.tube([(1.6, 6.55, -8.8), (1.6, 6.55, 6.8)], .11, 'gold', 7); [knob(p, 1.6, 6.6, z, .18, 'gold', 8) for z in (-8.8, 6.8)]
    p.box((1.6, 5.35, -8.5), (3.0, .95, .12), 'lacgold', b=.03, grain=0)
    for ry, z in ((PI, -8.62), (PI / 2, 0),):
        with p.at(1.6 if ry == PI else 5.98, 5.35 if ry == PI else 5.2, z if ry == PI else -1.0, ry=ry):
            if ry != PI: p.box((0, 0, -.06), (3.2, 1.0, .12), 'lacgold', b=.03, grain=0)
            with paint('cloth'): p.box((0, 0, .01), (2.8, .76, .04), 'plaster', b=0, tint=NAVY, faces='Z'); 
            q = np.linspace(-1.2, 1.2, 13); pipe(p, np.c_[q, .22 * np.sin(q * 3.4), np.full(13, .06)], .035, 'gold', 5); bulbs(p, np.c_[q, .22 * np.sin(q * 3.4) + .10, np.full(13, .08)][::2], .05); 
    # the hall it comes in through: a tunnel like a wave
    m = 7 if p.lo else 13; a = np.linspace(-PI / 2, PI / 2, m); N = 9
    for i in range(N):
        z = np.linspace(7 + i * 12 / N, 7 + (i + 1) * 12 / N, 2); O = np.stack([np.tile((2.9 * np.sin(a))[:, None], (1, 2)), np.tile((1.7 + 2.9 * np.cos(a) ** .8)[:, None], (1, 2)), np.tile(z, (m, 1))], -1); O[[0, -1], :, 1] = 0; u = lambda mm, kk, i=i: uv('plaster', (i * .2 + np.linspace(0, .16, kk))[None] * np.ones((mm, 1)), np.linspace(.05, .95, mm)[:, None] * np.ones((1, kk))); c = (TEAL, CREAM)[i % 2]
        with paint('cloth'): grid(p, O, 'plaster', u, c, out=O * [0, 0, 1] + [0, .5, 0]); grid(p, O * [.94, .97, 1], 'plaster', u, NAVY * .8, out=O * [3, 0, 1] + [0, 20, 0])
        bulbs(p, [(2.55 * s_(q), 1.7 + 2.6 * c_(q) ** .8, z[0] + .6) for q in (-1.1, -.55, 0, .55, 1.1)], .07, (WARM, ROSE)[i % 2])
    for z in (7, 19): q = np.c_[2.98 * np.sin(a), 1.7 + 2.98 * np.cos(a) ** .8, np.full(m, z)]; q[[0, -1], 1] = 0; p.sweep(q, [(-.12, -.12), (.12, -.12), (.12, .12), (-.12, .12)], 'gold', up=(0, 0, 1)); bulbs(p, q[1:-1] + [0, .1, .14 if z > 10 else -.14], .10)
@piece(MOVE)
def fair_balloon(p):
    n = 10; prof = [(.10, 2.5), (.62, 2.36), (.98, 1.85), (1.06, 1.35), (.86, .72), (.42, .22), (.2, .05)]
    with paint('glow'):
        for i in range(n): p.lathe(prof, 1 if p.lo else 2, 'plaster', a0=i / n * TAU, a1=(i + 1) / n * TAU, b=0, soft=80, tint=(ROSE, WARM)[i % 2])
    p.lathe([(.22, .06), (.26, 0), (.18, -.10)], 9, 'gold', b=0); [p.tube([(s * .16, -.05, 0), (s * .5, -2.9, 0)], .02, 'rope', 4, cap=False) for s in (-1, 1)]; tassel(p, 0, -.1, 0, .5, .08)

# ================================================================ the ghost train
@piece(MOVE)
def fair_ghostcar(p):
    """an old armchair with wheels"""
    with paint('cloth'):
        P1, P2 = PLUM * 1.25, PLUM * .9; p.box((0, .30, .02), (1.12, .22, 1.10), 'plaster', b=.05, tint=P2); p.box((0, .43, .06), (.84, .12, .90), 'plaster', b=.05, tint=P1); [p.box((s * .52, .52, .02), (.20, .44, 1.06), 'plaster', b=.07, tint=P1) for s in (-1, 1)]
        p.skin(lambda u, v: ((u * 2 - 1) * (.62 - .10 * v), .30 + v * (1.12 + .16 * np.cos((u * 2 - 1) * PI)), -.52 - .10 * v + .12 * (u * 2 - 1) ** 4), 8, 3, 'plaster', lambda a, b: (a * .2, .1 + b * .8), P1, both=True); p.skin(lambda u, v: ((u * 2 - 1) * (.60 - .10 * v), .30 + v * (1.10 + .16 * np.cos((u * 2 - 1) * PI)), -.64 - .08 * v + .08 * (u * 2 - 1) ** 4), 8, 1, 'plaster', lambda a, b: (a * .2, .1 + b * .8), P2, both=True)
    p.box((0, .15, 0), (.98, .10, 1.4), 'plank', b=.02, grain=2, tint=.7)
    for s in (-1, 1):
        for z in (-.45, .45):
            with p.at(s * .50, .12, z, rz=PI / 2): p.lathe([(0, .04), (.15, .04), (.15, -.04), (0, -.04)], 9, 'gold', b=0)
        p.tube([(s * .52, .72, .52), (s * .52, 1.02, .60)], .022, 'gold', 5); bulbs(p, [(s * .52, 1.10, .60)], .085, MINT)
@piece(MOVE, reach=.4, lo=False)
def fair_ghost(p):
    """a paper ghost that pops up: about 1.5 high"""
    a = np.linspace(0, TAU, 15); Y = [1.55, 1.48, 1.28, 1.0, .65, .3, .05]; R = [.02, .22, .38, .42, .44, .50, .56]
    P = np.stack([np.c_[r * (1 + .10 * np.sin(a * 5) * (1 - y / 1.6)) * np.sin(a), np.full(15, y) - (.10 * np.cos(a * 5) if y < .1 else 0), r * .62 * (1 + .10 * np.sin(a * 5) * (1 - y / 1.6)) * np.cos(a)] for y, r in zip(Y, R)])
    with paint('glow'): grid(p, P, 'plaster', lambda m, k: uv('plaster', np.linspace(0, .3, k)[None] * np.ones((m, 1)), np.linspace(.1, .9, m)[:, None] * np.ones((1, k))), col(.80, 1, .93), True, P * [0, 1, 0]); [p.skin(lambda u, v, s=s: (s * (.36 + .30 * u), .92 + .22 * u - .12 * v, .12 + .16 * u), 2, 1, 'plaster', lambda q, r: (q * .1, .3 + r * .4), col(.80, 1, .93), both=True) for s in (-1, 1)]
    with paint('cloth'):
        for s in (-1, 1): 
            with p.at(s * .14, 1.18, .235): disc(p, 0, 0, 0, .062, 'plaster', .03, 9, NAVY * .4, False)
        with p.at(0, .95, .265): disc(p, 0, 0, 0, .085, 'plaster', .03, 10, NAVY * .4, False)
        for s in (-1, 1):
            with p.at(s * .27, 1.03, .20): disc(p, 0, 0, 0, .05, 'plaster', .02, 8, PINK, False)
@piece(ground=0, reach=.7)
def fair_ghosthouse(p):
    X, Z0, Z1, H = 10.2, -10.2, 8., 5.2; D = PLUM * .42; wall = PLUM * .95
    def slab(c, s, t, f='xXzZ'): 
        with paint('cloth'): p.box(c, s, 'plaster', b=0, tint=t, faces=f)
    # outside: crooked boards, a high gable in the middle and two doors where the train goes in and out
    zc, zl = (Z0 + Z1) / 2, Z1 - Z0
    for s in (-1, 1): slab((s * X, H / 2, zc), (.3, H, zl), wall)
    slab((0, H / 2, Z0), (2 * X, H, .3), wall); door = 1.45
    for a, b in ((-X, -7.2 - door), (-7.2 + door, 7.2 - door), (7.2 + door, X)): slab(((a + b) / 2, H / 2, Z1), (b - a, H, .3), wall)
    for x in (-7.2, 7.2): slab((x, 4.3, Z1), (2 * door, 1.8, .3), wall)
    for i in range(24): x = -X + .42 + i * 2 * (X - .42) / 23; (abs(abs(x) - 7.2) > door + .1) and p.box((x, H / 2, Z1 + .17), (.10, H, .05), 'plank', b=0, tint=PLUM * .8)
    for x in (-7.2, 7.2):                                                            # the doors are mouths: a frame of bulbs and a row of paper teeth
        a = np.linspace(-PI / 2, PI / 2, 13); q = np.c_[x + door * 1.04 * np.sin(a), 1.9 + 1.55 * np.cos(a), np.full(13, Z1 + .20)]; q = np.r_[[[q[0][0], 0, Z1 + .2]], q, [[q[-1][0], 0, Z1 + .2]]]; p.sweep(q, [(-.14, -.12), (.14, -.12), (.14, .12), (-.14, .12)], 'gold', up=(0, 0, 1)); bulbs(p, q[1:-1] + [0, 0, .2], .09, MINT)
        for i in range(7): t = -1.2 + i * .4; y = 1.9 + 1.5 * math.sqrt(max(0, 1 - (t / door) ** 2)) + .06; flat(p, [(t - .17, y), (t + .17, y), (t, y - .42 - .1 * (i % 2))], Z1 + .12, .04, CREAM, 'plaster', 'cloth', 0, x)
        for s in (-1, 1): 
            with p.at(x + s * .8, 4.15, Z1 + .22): moon(p, 0, 0, 0, .40, MINT); moon_ = disc(p, s * -.08, -.05, .03, .16, 'plaster', .04, 9, NAVY * .4, False)
    # roofs
    def gable(x, w, y0, y1, z0, z1, t, lean=0.):
        with paint('cloth'):
            P = np.array([(x - w, y0, z1), (x + w, y0, z1), (x + lean, y1, z1)]); p.put('plaster', P, np.tile([0, 0, 1.], (3, 1)), uv('plaster', np.array([0, .3, .15]), np.array([.9, .9, .1])), t, [(0, 1, 2)]); P = P * [1, 1, 0] + [0, 0, z0]; p.put('plaster', P, np.tile([0, 0, -1.], (3, 1)), uv('plaster', np.array([0, .3, .15]), np.array([.9, .9, .1])), t * .8, [(0, 1, 2)])
        for s in (-1, 1):
            k = 5 if p.lo else 8; u = np.linspace(-.12, 1, k); XX = x + lean * u + s * w * (1 - u); YY = y0 + (y1 - y0) * np.sign(u) * np.abs(u) ** 1.25 + .12; Pz = np.stack([np.stack([XX, YY, np.full(k, z)], -1) for z in (z0 - .5, z1 + .6)], 1)
            grid(p, Pz, 'rows', lambda m, kk: uv('rows', np.array([[0, (z1 - z0 + 1) / 5.12]]) * np.ones((m, 1)), (np.linspace(0, 4, m) % 1.0001)[:, None] * np.ones((1, kk))), PLUM * 1.25, out=Pz * [0, 0, 1] + [x + lean, y0 - 2, 0]); q = Pz[:, 1] + [0, .02, .02]; p.sweep(q, [(-.10, -.10), (.10, -.10), (.10, .10), (-.10, .10)], 'lacquer', up=(0, 0, 1), tint=PLUM * 1.5)
    gable(-6.4, 4.4, H, 8.6, Z0, Z1, wall, .5); gable(6.4, 4.4, H, 8.2, Z0, Z1, wall, -.4); gable(0, 3.4, H + .9, 11.6, -4, Z1 + .5, wall * 1.05, .7); slab((0, H / 2 + .5, Z1 + .40), (6.4, H + 1.1, .25), wall * 1.05); slab((-3.2, H / 2 + .5, 1.8), (.2, H + 1.1, 12.6), wall); slab((3.2, H / 2 + .5, 1.8), (.2, H + 1.1, 12.6), wall)
    z = Z1 + .56
    with p.at(.1, 7.6, z): disc(p, 0, 0, 0, 1.25, 'lacgold', .16, 22); moon(p, 0, 0, .12, 1.0, WARM); flat(p, [(-.9, -.28), (-.5, -.05), (-.25, .16), (-.12, .0), (0, .08), (.12, .0), (.25, .16), (.5, -.05), (.9, -.28), (.45, -.16), (.2, -.30), (0, -.18), (-.2, -.30), (-.45, -.16)], .17, .03, NAVY * .4, 'plaster', 'cloth')
    for x, y in ((-1.7, 4.4), (1.7, 4.4), (-1.7, 2.3), (1.7, 2.3)):
        with p.at(x, y, z, rz=(.06 if x < 0 else -.05)): p.box((0, 0, 0), (1.3, 1.5, .10), 'lacquer', b=0, tint=PLUM * 1.4); p.put('plaster', np.array([(-.5, -.6, .07), (.5, -.6, .07), (.5, .6, .07), (-.5, .6, .07)]), np.tile([0, 0, 1.], (4, 1)), uv('plaster', np.full(4, .3), np.full(4, .5)), WARM if y > 3 else MINT, [(0, 1, 2), (0, 2, 3)], 'glow'); p.box((0, 0, .1), (.07, 1.25, .04), 'lacquer', b=0, tint=PLUM); p.box((0, .05, .1), (1.05, .07, .04), 'lacquer', b=0, tint=PLUM); (y > 3) and flat(p, [(-.22, -.58), (.22, -.58), (.24, .0), (.12, .22), (-.12, .22), (-.24, .0)], .085, .01, PLUM * .5, 'plaster', 'cloth', 0, .1 * np.sign(x))
    for s in (-1, 1): p.box((s * 9.2, H + 2.4, -3), (.7, 2.6, .7), 'stone', b=.04, tint=PLUM * 1.2)
    string(p, (-7.2, 3.9, Z1 + .5), (-3.2, 5.6, Z1 + .8), .4, 9, .07, (MINT,)); string(p, (7.2, 3.9, Z1 + .5), (3.2, 5.6, Z1 + .8), .4, 9, .07, (MINT,))
    # inside: painted walls in the dark, the train goes up and down between them
    for x, z0, z1 in ((-4.85, -4.9, Z1), (0, Z0, 3.2), (4.85, -4.9, Z1)): slab((x, H / 2, (z0 + z1) / 2), (.25, H, z1 - z0), D)
    for s in (-1, 1): slab((s * (X - .17), H / 2, zc), (.03, H, zl - .3), D, 'xX')
    slab((0, H / 2, Z0 + .17), (2 * X - .4, H, .03), D, 'zZ')
    for a, b in ((-X, -7.2 - door), (-7.2 + door, 7.2 - door), (7.2 + door, X)): slab(((a + b) / 2, H / 2, Z1 - .17), (b - a, H, .03), D, 'zZ')
    slab((0, H, zc), (2 * X, .1, zl), D * .8, 'yY'); r = np.random.default_rng(4); slab((0, .03, zc), (2 * X - .3, .02, zl - .3), D * .7, 'Y')
    q = np.c_[r.uniform(-9.8, 9.8, 110), np.full(110, H - .12), r.uniform(Z0 + .4, Z1 - .4, 110)]; bulbs(p, q, .045, np.array([(WARM, SKY, WHITE)[i % 3] for i in range(110)]))
    def scene(x, z, ry, k):
        """a painted picture on a wall, 4 wide: a hill, a crooked house with light in it, a moon"""
        with p.at(x, 0, z, ry=ry):
            h = [(-2.2, .05)] + [(a, .9 + .5 * s_(a * 1.3 + k) + .2 * s_(a * 3.1 + k * 2)) for a in np.linspace(-2.2, 2.2, 12)] + [(2.2, .05)]; moon(p, 1.1 * (1 if k % 2 else -1), 3.6, .04, .62, (WARM, MINT)[k % 2]); flat(p, h, .10, .04, (TEAL, PLUM, NAVY)[k % 3] * .75, 'plaster', 'cloth'); hx = -.7 if k % 2 else .7
            if k % 3 != 2:
                flat(p, [(hx - .55, 1.1), (hx + .5, 1.1), (hx + .62, 2.3), (hx + .85, 2.3), (hx + .15, 3.4), (hx - .75, 2.3), (hx - .5, 2.3)], .08, .04, NAVY * .32, 'plaster', 'cloth')
                for a, b in ((-.25, 1.95), (.22, 1.95), (0, 2.55), (-.2, 1.5), (.25, 1.45)): p.put('plaster', np.array([(hx + a - .09, b - .12, .115), (hx + a + .09, b - .12, .115), (hx + a + .09, b + .12, .115), (hx + a - .09, b + .12, .115)]), np.tile([0, 0, 1.], (4, 1)), uv('plaster', np.full(4, .3), np.full(4, .5)), WARM, [(0, 1, 2), (0, 2, 3)], 'glow')
            else:
                for j in range(3): a = -1.3 + j * 1.2; pipe(p, curve([(a, .8, .12), (a + .12, 1.7, .12), (a - .1, 2.5, .12), (a + .3, 3.1, .12)], 7), .07, 'wood', 4, tint=NAVY * .5); pipe(p, [(a, 1.9, .12), (a + .5, 2.5, .12), (a + .42, 2.8, .12)], .035, 'wood', 3, tint=NAVY * .5)
            for j in range(5): star(p, -1.8 + j * .9, 4.2 + .35 * s_(j * 2 + k), .05, .11, (WHITE, WARM)[j % 2], 4, .02)
    f = PI / 2
    for i, (x, z, ry) in enumerate(((-X + .2, 3.6, f), (-X + .2, -2.4, f), (-4.7 - .28, 1.0, -f), (-6.4, Z0 + .2, 0), (-2.2, Z0 + .2, 0), (-4.7, -1.2, f), (-.15, -4.0, -f), (-2.4, Z1 - .2, PI), (2.4, Z1 - .2, PI), (.15, -2.0, f), (4.7, 1.5, -f), (2.3, Z0 + .2, 0), (6.6, Z0 + .2, 0), (X - .2, -3.0, -f), (X - .2, 3.0, -f), (5.0, .6, f))): scene(x, z, ry, i)

# ================================================================ small things for the stalls, what you win, and who rides along
def one(f, *a, k=1., **o):
    def g(p):
        with p.at(0, 0, 0, k=k): f(p, *a, **o)
    return g
@piece(MOVE, lo=False)
def fair_ring(p): p.sweep(ring(.15, 16), [(-.020, -.020), (.020, -.020), (.020, .020), (-.020, .020)], 'gold', closed=True); bulbs(p, ring(.15, 6, .02), .018, ROSE)
@piece(MOVE, lo=False)
def fair_pfish(p):
    with p.at(0, 0, 0, rx=PI / 2): pfish(p, 0, 0, 0, .55, HONEY); [p.box((q * .13, .05, 0), (.10, .16, .02), 'plaster', b=0, tint=RED) for q in (-1, 1)]
@piece(MOVE, lo=False)
def fair_net(p):
    p.sweep(ring(.24, 16), [(-.014, -.014), (.014, -.014), (.014, .014), (-.014, .014)], 'bamboo', closed=True); p.tube([(0, 0, .24), (0, .12, .62), (0, .32, 1.05)], .018, 'bamboo', 6)
    for i in range(5): x = -.16 + i * .08; w = math.sqrt(.0576 - x * x); p.tube([(x, 0, -w), (x, -.05, 0), (x, 0, w)], .004, 'rope', 3, cap=False); p.tube([(-w, 0, x), (0, -.05, x), (w, 0, x)], .004, 'rope', 3, cap=False)
@piece(MOVE, lo=False)
def fair_bowl(p):
    with paint('cloth'): p.lathe([(.20, .17), (.225, .185), (.20, .10), (.10, .02), (.10, 0)], 16, 'plaster', b=0, soft=60, tint=RED); p.lathe([(.10, .06), (.20, .17)], 16, 'plaster', b=0, tint=CREAM)
@piece(MOVE, lo=False)
def fair_soup(p):
    with paint('cloth'):
        p.lathe([(0, .02), (.10, .02), (.19, 0)], 14, 'plaster', b=0, soft=70, tint=HONEY)
        for i in range(7): a = i * .9; pipe(p, [(.13 * s_(a), .015, .13 * c_(a)), (.06 * s_(a + .8), .045, .06 * c_(a + .8)), (.05 * s_(a + 2.2), .045, .05 * c_(a + 2.2)), (.14 * s_(a + 2.8), .015, .14 * c_(a + 2.8))], .013, 'plaster', 4, tint=CREAM)
        for a, t in ((.4, JADE), (2.6, RED), (4.4, JADE)): p.box((.09 * s_(a), .05, .09 * c_(a)), (.06, .02, .05), 'plaster', b=0, tint=t)
@piece(MOVE, lo=False)
def fair_strand(p):
    """noodles between two sticks"""
    for q in (-1, 1): p.tube([(q * .012, .0, 0), (q * .03, .10, .34)], .008, 'lacquer', 5)
    with paint('cloth'): [pipe(p, [(-.03 + i * .012, .01, -.01), (-.032 + i * .014, -.08, -.02 + .01 * (i % 2)), (-.026 + i * .011, -.17, 0)], .008, 'plaster', 4, tint=CREAM) for i in range(6)]
@piece(MOVE, lo=False)
def fair_bun(p):
    r = .092                                                                          # round and full, the folds turn together at the top
    with paint('cloth'):
        p.lathe([(0, r * .84), (r * .16, r * .95), (r * .34, r * .86), (r * .70, r * .70), (r * .96, r * .44), (r, r * .24), (r * .82, 0)], 14, 'plaster', b=0, soft=80, tint=CREAM)
        for i in range(8): a = i / 8 * TAU; pipe(p, [(r * q * s_(a + t), r * h, r * q * c_(a + t)) for q, h, t in ((.12, .96, .9), (.36, .88, .45), (.70, .73, .12), (.90, .56, 0))], .0085, 'plaster', 4, tint=CREAM * .90)
@piece(MOVE, lo=False)
def fair_tray(p): p.lathe([(.27, .13), (.30, .12), (.30, .01), (.27, 0)], 16, 'bamboo', b=0); p.lathe([(0, .05), (.27, .05)], 16, 'bamboo', b=0, tint=.85)
@piece(MOVE, lo=False)
def fair_lamp0(p):
    with paint('cloth'): lantern(p, 0, .30, 0, .19, .38, 10, False)
@piece(MOVE, lo=False)
def fair_lamp1(p): lantern(p, 0, .30, 0, .19, .38, 10, True)
@piece(MOVE, lo=False)
def fair_flame(p): star(p, 0, 0, 0, .13, WARM, 6, .05); star(p, 0, 0, 0, .07, WHITE, 6, .08)
@piece(MOVE, lo=False)
def fair_mill(p): p.tube([(0, -.10, 0), (0, .46, 0)], .011, 'bamboo', 5); knob(p, 0, .46, 0, .02, 'gold', 5)
@piece(MOVE, lo=False)
def fair_sails(p):
    with paint('cloth'):
        for i in range(6):
            a = i / 6 * TAU; R = lambda q, b: (q * s_(a + b), q * c_(a + b)); P = np.array([(0, 0, .03), (*R(.20, 0), 0), (*R(.16, .62), .05)])
            for s in (1, -1): p.put('plaster', P, np.tile([0, 0, float(s)], (3, 1)), uv('plaster', np.array([.1, .14, .12]), np.array([.2, .7, .5])), (RED, HONEY, TEAL)[i % 3], [(0, 1, 2)])
    bulbs(p, [(0, 0, .035)], .022)
@piece(MOVE, lo=False)
def fair_hat(p): hat(p, 0, 0, 0, RED, .105); 
@piece(MOVE, lo=False)
def fair_bal(p):
    p.tube([(0, 0, 0), (.01, .6, 0), (0, 1.16, 0)], .005, 'rope', 3, cap=False)
    with paint('glow'):
        for i in range(8): p.lathe([(.02, 1.80), (.17, 1.74), (.25, 1.58), (.22, 1.38), (.10, 1.22), (.03, 1.16)], 2, 'plaster', a0=i / 8 * TAU, a1=(i + 1) / 8 * TAU, b=0, soft=80, tint=(ROSE, WARM)[i % 2])
def rider(p, coat, trim, hair, headgear=0, arms=0):
    """somebody who rides along: sits on y 0, looks to +z. Seen from some metres away"""
    SK = col(1, .80, .66)
    with paint('cloth'):
        p.lathe([(.07, .60), (.13, .54), (.17, .36), (.19, .10), (.20, -.02)], 10, 'plaster', b=0, soft=70, tint=coat); p.lathe([(.085, .62), (.10, .59), (.09, .55)], 9, 'plaster', b=0, tint=trim)
        for s in (-1, 1):
            pipe(p, [(s * .09, .05, .05), (s * .11, .07, .34), (s * .11, -.10, .42), (s * .11, -.36, .40)], .068, 'plaster', 6, tint=trim * .7); p.box((s * .11, -.38, .46), (.10, .08, .20), 'plaster', b=.02, tint=NAVY * .7)
            A = [(s * .16, .52, 0), (s * .26, .36, .12), (s * .16, .28, .32)] if not arms else [(s * .16, .52, 0), (s * .30, .66, .06), (s * .30, .94, .08)]; pipe(p, A, .052, 'plaster', 6, tint=coat * .92); q = V3(*A[-1]); bulbs_(p, q, .055, SK)
        with p.at(0, .80, .01): p.lathe([(0, .185), (.10, .155), (.165, .05), (.16, -.06), (.09, -.15), (0, -.175)], 12, 'plaster', b=0, soft=80, tint=SK)
        with p.at(0, .82, -.02): p.lathe([(0, .20), (.12, .165), (.185, .05), (.18, -.04), (.15, -.13)], 12, 'plaster', a0=PI * .32, a1=PI * 1.68, b=0, soft=80, tint=hair); p.lathe([(0, .205), (.12, .17), (.186, .07)], 12, 'plaster', b=0, soft=80, tint=hair)
        for s in (-1, 1): p.box((s * .062, .795, .168), (.030, .045, .012), 'plaster', b=0, tint=NAVY * .35)
        if headgear == 1: [bulbs_(p, V3(s * .14, .98, -.04), .075, hair) for s in (-1, 1)]
        if headgear == 2: p.lathe([(0, 1.13), (.10, 1.10), (.19, .97), (.30, .93), (.30, .915), (.18, .93)], 14, 'bamboo', b=0, soft=60)
        if headgear == 3: p.lathe([(0, 1.05), (.14, 1.0), (.195, .88), (.20, .84)], 12, 'plaster', b=0, soft=70, tint=trim); bulbs_(p, V3(0, 1.07, 0), .05, CREAM)
def bulbs_(p, c, r, tint):
    with p.at(*c): p.lathe([(0, r), (r * .8, r * .55), (r, 0), (r * .8, -r * .55), (0, -r)], 7, 'plaster', b=0, soft=80, tint=tint)
@piece(MOVE)
def fair_rider0(p): rider(p, TEAL, CREAM, col(.30, .20, .18), 1, 1)
@piece(MOVE)
def fair_rider1(p): rider(p, RED, NAVY, col(.42, .26, .18), 2, 0)
@piece(MOVE)
def fair_rider2(p): rider(p, HONEY, TEAL, col(.24, .20, .26), 3, 1)

# ------------------------------------------------------------------ writing it down
def build(name, lo, rays):
    f, o, _ = PIECES[name]; p = K.Piece(name, lo, **o); f(p); keep = {}
    for k, P, N, U, C, T in p.f: keep.setdefault(k, []).append(np.asarray(C, float) * np.ones((len(P), 3)))
    d = p.bake(rays); big = max(np.ptp(v[0], 0).max() for v in d.values()) > 3.5
    if 'glow' in d: v = list(d['glow']); v[3] = np.minimum(np.concatenate(keep['glow']), 1); d['glow'] = v      # what gives light has no shade in its creases
    for k, v in d.items(): v = d[k] = list(v); g = 256 if big else 512; v[0] = np.round(v[0] * g) / g; v[1] = np.round(unit(v[1]) * 24) / 24; v[2] = np.round(v[2] * 2048) / 2048; v[3] = np.round(np.clip(v[3], 0, 1) * 24) / 24
    return d
if __name__ == '__main__':
    A = sys.argv[1:]; opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else None; rays = 12 if '--fast' in A else 32; items, tot = [], [0, 0]
    for name, (f, o, lo) in PIECES.items():
        if only and name.replace('fair_', '') not in only: continue
        n = []
        for l in ((False, True) if lo else (False,)):
            d = build(name, l, rays); t = sum(len(v[4]) for v in d.values())
            if l and (n[0] < 300 or t > n[0] * .85): continue
            n.append(t); items.append((name + ('_lo' if l else ''), d)); tot[l] += t
        q = items[-1 if len(n) == 1 else -2][1]; a, b = np.min([v[0].min(0) for v in q.values()], 0), np.max([v[0].max(0) for v in q.values()], 0); print(f'{name:22s} tris {n}  {" ".join(sorted(q))}  {np.round(a, 2)} {np.round(b, 2)}', flush=True)
    d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
