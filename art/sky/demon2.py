"""THE DEMON CASTLE, second pack - the courts of the four lords, the volcano, the lava and what lies about: web/sky/assets/demon2.pack
    python demon2.py <out.pack> [--only a,b] [--fast] [--into old.pack] [--jobs 4]
Same hand, same tools and same painted sheet (demon.webp) as demon.py. Every piece twice: full and light (_lo). Metres, y up, the face looks to +z; the foot at y = 0 unless a piece says otherwise.
Nothing here is ground: it all stands beside the places where one walks. What burns: red - blue > .6 (fire) and green - red > .35 (tile 'pale', the lights of the dead); whoever draws it multiplies that light by the vertex colour.
The yard pieces (kennel, armoury, chapel, kitchen, bones) are the first artist's; the four courts, the volcano and the rest are the second's.
"""
import sys, os, math, gzip
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(k, '1')   # four builders side by side: one thread each, or they stand in each other's way
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import demon as M, garden_kit as K, garden as G
from demon import *
PIECES.clear(); M.HALF = ()
WAX, WAXHOT, BRICK, CLAY, THORN = C(1.14, 1.04, .84), C(1.15, .84, .50), C(1.15, .80, .66), C(1.12, .86, .70), C(.60, .54, .68)
PALE, FIRE, DEEP = C(1.15, 1.15, 1.15), C(1.15, .80, .42), C(1.15, .42, .16)

# ------------------------------------------------------------------ tools
def shade(p, i0, f):
    """light or soot laid over everything since p.f[i0]: f(points in the piece) -> factor"""
    for i in range(i0, len(p.f)): k, P, N, U, c, T = p.f[i]; p.f[i] = (k, P, N, U, np.clip(c * f(P), 0, 1), T) if k != 'glow' else p.f[i]
def under(y0, h, col=(1.16, .80, .62)): return lambda P: 1 + (V3(*col) - 1) * (np.clip(1 - (P[:, 1] - y0) / h, 0, 1) ** 1.5)[:, None]      # the lava lights it from below
def sooty(y0, y1, col=(.55, .52, .60)): return lambda P: 1 + (V3(*col) - 1) * np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1)[:, None]
def heat(h): return np.clip(np.concatenate([.55 + .60 * h, .10 + .76 * h ** 1.5, .04 + .44 * h ** 2.4], 1), 0, 1)
def hot(p, f, nu, nv, tint=FIRE, flip=False, both=False):
    """a surface that is fire all over, without the net of the coals"""
    if p.lo: nu, nv = max(3, nu // 2), max(2, nv // 2)
    i = len(p.f); p.skin(f, nu, nv, 'coals', lambda a, b: (.604 + .02 * a, .104 + .02 * b), tint=tint, flip=flip, both=both)
    if callable(tint) or np.ndim(tint) == 0: # how hot -> yellow, orange, red
        for j in range(i, len(p.f)): k, P, N, U, c, T = p.f[j]; h = np.clip(c[:, :1] / BASE / 1.1, 0, 1); p.f[j] = (k, P, N, U, heat(h), T)
def flame(p, x, y, z, h, r, tint=FIRE, tip=DEEP, seg=8, tile='coals'):
    t = lambda a, b: np.where(np.ones_like(a) > 0, 1., 1.); w = V3(*tint); q = V3(*tip); s = .3 * h * .25
    f = lambda a, b: (x + r * np.sin(PI * b ** .62) * np.cos(a * TAU) + s * np.sin(b * 4) * b, y + h * b, z + r * np.sin(PI * b ** .62) * np.sin(a * TAU)); i = len(p.f); n, m = (4, 3) if p.lo else (min(seg, 6), 5)
    p.skin(f, n, m, tile, (lambda a, b: (.604 + .02 * a, .104 + .02 * b)) if tile == 'coals' else lambda a, b: (.5 + .1 * a, .5 + .40 * b), tint=1., flip=True); k, P, N, U, c, T = p.f[i]; o = (np.linalg.inv(p.M) @ np.c_[P, np.ones(len(P))].T).T[:, 1]; b = np.clip((o - y) / h, 0, 1)[:, None]; mid = P.mean(0); N = unit(P - mid + 1e-4); p.f[i] = (k, P, N, U, np.clip(w * (1 - b) + q * b, 0, 1) * BASE, T)
def bx(X, c, h, r=.1): q = np.abs(X - V3(*c)) - (V3(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def waxfall(p, runs, lip, tint=WAX, want=900, cell=.11):
    """wax that ran over an edge: runs = (x, y, z, length, r), lip = [((a), (b), r)] what it hangs from"""
    A = [(x, y - l, z) for x, y, z, l, r in runs] + [(x, y, z) for x, y, z, l, r in runs] + [q for a, b, r in lip for q in (a, b)]; R = max([r for *_, r in runs] + [r for _, _, r in lip]) * 1.7 + .15; lo, hi = np.min(A, 0) - R, np.max(A, 0) + R
    def f(X):
        d = np.full(X.shape[:-1], 9.)
        for a, b, r in lip: d = smin(d, cap(X, a, b, r), .12)
        for x, y, z, l, r in runs: d = smin(d, cap(X, (x, y, z), (x, y - l, z), r * .62, r), .12)
        return d + wob(X, 4, .02)
    sculpt(p, f, lo, hi, cell, want, 'bone', 1.6, tint, .14)
def candle(p, x, y, z, r, h, seed=1, lit=True, drip=4, foot=True):
    """a thick candle that has been burning for a hundred years"""
    q = np.random.default_rng(seed); n = 8
    with p.at(x, y, z):
        i = len(p.f); o_ = {'uvv': (.90, .97)}; p.lathe([(r * .55, h - r * .32), (r * .86, h, 'mask', o_), (r * 1.04, h - r * .12, 'mask', o_), (r * .97, h * .6, 'mask', o_), (r * 1.12, 0, 'mask', o_)], n, 'mask', b=0, soft=60, tint=WAX)
        for j in range(3 if p.lo else drip): a = j * TAU / (3 if p.lo else drip) + q.uniform(-.4, .4); l = h * q.uniform(.25, .8); w = r * q.uniform(.16, .30); p.tube([(cos(a) * r * 1.0, h - r * .05, sin(a) * r * 1.0), (cos(a) * r * 1.06, h - l * .6, sin(a) * r * 1.06), (cos(a) * r * 1.12, h - l, sin(a) * r * 1.12)], w, 'mask', 4 if r < .5 else 5, scale=[.7, .9, 1.35], tint=WAX * 1.04, v=(.90, .97), us=.5)
        if foot: p.lathe([(r * 1.0, r * .55), (r * 1.35, r * .34), (r * 1.75, r * .10), (r * 1.9, 0)], n, 'bone', b=0, soft=70, tint=WAX, squash=(1, .9))
        if lit:
            o = p.M[1, 3]; shade(p, i, lambda P: 1 + (V3(1.12, .92, .66) - 1) * np.clip((P[:, 1] - o - h + r * 2.2) / (r * 2.2), 0, 1)[:, None]); hot(p, lambda a, b: (r * .56 * b * np.cos(a * TAU), h - r * .30 + 0 * a, r * .56 * b * np.sin(a * TAU)), 8, 2, C(1.1, .75, .45), both=True); flame(p, 0, h - r * .3, 0, r * 2.4 + .15, r * .42)
def bellform(p, k=1., crack=True, tint=1.05, n=14):
    """a small bell; its mouth at y 0, hangs from y 2.05 k"""
    with p.at(k=k):
        P = [(.16, 1.98), (.40, 1.92), (.54, 1.76), (.58, 1.5), (.62, 1.1), (.70, .72), (.82, .36), (1.0, .06), (1.02, 0)]; a = (.10, TAU - .10) if crack else (0, TAU); p.lathe([(r, y, 'bronze', {'v': .02}) for r, y in P], n, 'bronze', b=0, soft=50, tint=tint, a0=a[0], a1=a[1]); p.lathe([(r - .07, y, 'bronze', {'v': .3}) for r, y in P[::-1]], max(8, n - 4), 'bronze', b=0, soft=50, tint=.42, a0=a[0], a1=a[1])
        for y, r in ((1.42, .60), (.52, .77)): p.lathe([(r - .02, y + .07), (r + .06, y + .03), (r + .06, y - .04), (r + .01, y - .09)], n, 'bronze', b=0, soft=20, tint=1.25, a0=a[0], a1=a[1])
        p.sweep([(-.16, 1.9, 0), (-.14, 2.16, 0), (.14, 2.16, 0), (.16, 1.9, 0)], [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)], 'bronze', up=(0, 0, 1), cap=False); p.lathe([(0, .55), (.15, .45), (.17, .25), (0, .1)], 7, 'iron', b=0, soft=70)
def plinth(p, w, d, h, seed=2, a=.95, y0=0.):
    """six-sided pillars out of the lava, cut off to carry something of w x d; flat in the middle, broken at the rim"""
    q = np.random.default_rng(seed); a = a * (1.3 if p.lo else 1); dx, dz = a * 1.732, a * 1.5; i0 = len(p.f)
    for i in range(-12, 13):
        for j in range(-9, 10):
            x, z = (i + .5 * (j % 2)) * dx, j * dz; e = max(abs(x) / (w / 2), abs(z) / (d / 2))
            if e > 1.22 or (e > 1.0 and q.random() < .35) or (p.lo and e < .45): continue
            y = h - .04 * q.random() if e < .86 else h * q.uniform(.45, .92)
            with p.at(x, y0, z): kol(p, a * .985, 0, y, q, .4 if e < .86 else 1, e > .5)
    shade(p, i0, under(y0, h * .9))
def kol(p, a, y0, y1, q, rough=1, sides=True):
    A = [PI / 6 + n * PI / 3 for n in range(7)]; sl = q.uniform(-.14, .14, 2) * a * rough; b = 0 if p.lo else .08; tint = q.uniform(.86, 1.12); T = lambda c, y, r: (r * cos(c), y + sl[0] * cos(c) + sl[1] * sin(c), r * sin(c)); Lu, Lv = REG['rock'][4] * 1.3, REG['rock'][5] * 1.3
    for n in range(6 if sides else 0):
        m = (A[n] + A[n + 1]) / 2; N = (cos(m), 0, sin(m)); c = q.random(); v = q.uniform(0, max(.01, 1 - a / Lv)); w = min(1, v + a / Lv); p.put('rock', [(a * cos(A[n]), y0, a * sin(A[n])), (a * cos(A[n + 1]), y0, a * sin(A[n + 1])), T(A[n + 1], y1 - b, a), T(A[n], y1 - b, a)], [N] * 4, uv('rock', [c, c, c + (y1 - y0) / Lu, c + (y1 - y0) / Lu], [v, w, w, v]), BASE * tint, [[0, 1, 2], [0, 2, 3]])
        if b: p.put('rock', [T(A[n], y1 - b, a), T(A[n + 1], y1 - b, a), T(A[n + 1], y1, a - b), T(A[n], y1, a - b)], [(N[0], 1, N[2])] * 4, uv('rock', [c, c + .05, c + .05, c], [.4, .4, .5, .5]), 1.25, [[0, 1, 2], [0, 2, 3]])
    p.put('rock', [T(c, y1, a - b) for c in A[:6]], [(-sl[0] / a, 1, -sl[1] / a)] * 6, uv('rock', [.3 + .05 * cos(c) + q.random() * 0 for c in A[:6]], [.5 + .35 * sin(c) for c in A[:6]]), 1.06 * tint, [[0, i, i + 1] for i in range(1, 5)])
def beam(p, a, b, w=.4, tile='oak', tint=1., h=None): h = h or w; p.sweep([a, b], [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], tile, up=(0, 0, 1) if abs(b[2] - a[2]) < abs(b[1] - a[1]) + abs(b[0] - a[0]) else (0, 1, 0), soft=20, tint=tint)
def wheel(p, r, w=.4, spokes=8, tile='oak', broken=0.):
    """stands in the xy plane, its axle along z"""
    n = 8 if p.lo else 18; A = np.linspace(broken, TAU - broken * .5, n + 1); X = [(r * sin(a), r * cos(a), 0) for a in A]; p.sweep(X if broken else X[:-1], [(-w / 2, -r * .07), (w / 2, -r * .07), (w / 2, r * .07), (-w / 2, r * .07)][::-1], tile, up=(0, 0, 1), closed=not broken, soft=30, tint=1.05) if False else p.sweep(X if broken else X[:-1], [(-r * .07, -w / 2), (r * .07, -w / 2), (r * .07, w / 2), (-r * .07, w / 2)], tile, up=(0, 0, 1), closed=not broken, soft=30, tint=1.05)
    for i in range(spokes): a = i * TAU / spokes + .2; p.sweep([(0, 0, 0), (r * .95 * sin(a), r * .95 * cos(a), 0)], [(-r * .045, -w * .3), (r * .045, -w * .3), (r * .045, w * .3), (-r * .045, w * .3)], tile, up=(0, 0, 1), cap=False, soft=20) if not (broken and (a % TAU < broken)) else None
    with p.at(rx=PI / 2): p.lathe([(0, w * .8), (r * .13, w * .75), (r * .17, w * .3), (r * .17, -w * .3), (r * .13, -w * .75), (0, -w * .8)], 8, 'iron', b=0, soft=30, tint=1.15)
def mask(p, h=.9, kind=0, tint=1.):
    """a face of bone, long and thin, that hangs or lies; looks to +z, its middle at y = 0"""
    w = h * (.30, .36, .26)[kind % 3]; n, m = (4, 5) if p.lo else (6, 8); prof = lambda b: np.sin(PI * np.clip(b, .02, .98) ** (.72, .9, .62)[kind % 3]) ** .55
    p.skin(lambda a, b: ((a * 2 - 1) * w * prof(b), h * (.5 - b), w * .85 * np.sqrt(np.clip(1 - (a * 2 - 1) ** 2, 0, 1)) * prof(b) - .5 * w - .14 * w * np.exp(-((np.abs(a * 2 - 1) - .45) / .22) ** 2 - ((b - .42) / .10) ** 2)), n, m, 'mask', lambda a, b: (a if kind % 2 == 0 else 1 - a, b), tint=C(1.12, 1.08, 1.0) * tint, both=True, flip=True)
def ghost(p, x, y, z, s=1., tint=PALE):
    """a little lantern of the dead: pale green, on a thread"""
    with p.at(x, y, z, k=s): p.lathe([(0, .02), (.13, -.03), (.16, -.10), (.10, -.12)], 6, 'iron', b=0, soft=30); flame(p, 0, -.52, 0, .42, .13, tint, tint * .85, 6, 'pale'); p.lathe([(.12, -.50), (.15, -.55), (.02, -.72)], 6, 'iron', b=0, soft=30)
def thorns(p, pts, r0, r1, n, seed, tile='rock', tint=THORN, l=.5):
    """thorns on a bough"""
    if p.lo: n = n // 3
    q = np.random.default_rng(seed); X = np.array(pts, float); t = np.linspace(0, 1, len(X))
    for i in range(n):
        u = q.uniform(.08, .95); c = V3(*[np.interp(u, t, X[:, k]) for k in range(3)]); r = r0 + (r1 - r0) * u; d = unit(q.normal(0, 1, 3)); h = l * q.uniform(.6, 1.2) * (.5 + r / r0 * .5); horn(p, [c, c + d * (r + h * .5) + V3(0, .06, 0), c + d * (r + h) + V3(0, .2 * h, 0)], r * .45 + .02, .008, tile, 5, 3, tint=tint * 1.25)
def bough(p, pts, r0, r1, tint=THORN, seg=7, n=9): horn(p, pts, r0, r1, 'rock', seg, n, 0, tint=tint, power=.8)

# ------------------------------------------------------------------ 1  OLD KNELL: the bell foundry
@piece(ground=0, reach=2.4)
def dk_plinth(p): plinth(p, 7.4, 6.2, 3.7, 5) # carries a bell or a statue; top y 3.7
@piece(ground=None, reach=2.6)
def dk_foundry(p): # x 14, z 6, foot in the lava; the plinth is 3.7 high. A ladle on a crane pours the next bell
    plinth(p, 14.6, 6.4, 3.7, 11, 1.05); Y = 3.7; i0 = len(p.f)
    for s in (-1, 1): # the frame: two legs of heavy timber with iron shoes
        for z in (-1, 1): beam(p, (s * 6.5, Y, z * 2.1), (s * 4.9, Y + 11.2, z * .5), .62, tint=1.05); p.box((s * 6.45, Y + .4, z * 2.05), (1.15, .9, 1.05), 'iron', b=.08, tint=1.15, faces='xXYzZ')
        p.box((s * 6.0, Y + 3.6, 0), (.42, .5, 3.4), 'oak', b=.05, grain=2); p.box((s * 5.35, Y + 8.0, 0), (.40, .46, 2.2), 'oak', b=.05, grain=2); beam(p, (s * 5.5, Y + 6.8, 0), (s * 2.6, Y + 11.2, 0), .42)
    p.box((0, Y + 11.5, 0), (13.6, .95, 1.0), 'oak', b=.09, tint=1.08, scale=1.4, grain=0); [p.box((x, Y + 11.5, 0), (.34, 1.12, 1.16), 'iron', b=.06, tint=1.2) for x in (-6.2, -3.6, -.9, 1.9, 4.6, 6.2)]
    for s in (-1, 1): horn(p, [(s * 6.7, Y + 11.5, 0), (s * 7.6, Y + 11.7, 0), (s * 8.0, Y + 13.3, 0), (s * 7.5, Y + 14.3, 0)], .48, .04, 'bone', 8, 8, 5, tint=.9)
    with p.at(-5.8, Y + 6.2, 1.5): wheel(p, 2.7, .7, 8)                                     # the tread wheel that lifts the ladle
    p.tube([(-5.8, Y + 6.2, -1.2), (-5.8, Y + 6.2, 2.3)], .22, 'iron', 7)
    chain(p, (-5.8, Y + 8.8, 1.1), (-3.4, Y + 11.1, .4), .11, .8)
    # the ladle, tilted, and what runs out of it
    with p.at(-1.9, Y + 6.1, .3, rz=-.62):
        p.lathe([(1.62, 1.75), (1.92, 1.9), (2.02, 1.72), (1.86, 1.45), (1.90, .5), (1.62, -.7), (.95, -1.35), (0, -1.5)], 16, 'iron', b=.04, soft=35, tint=1.2); p.lathe([(1.86, .95), (2.02, .85), (2.02, .55), (1.88, .45)], 16, 'bronze', b=0, soft=20, tint=1.1)
        hot(p, lambda a, b: (1.66 * b * np.cos(a * TAU), 1.45 + 0 * a, 1.66 * b * np.sin(a * TAU)), 14, 3, C(1.1, .95, .7), both=True); p.lathe([(1.62, 1.4), (1.62, 1.75)], 16, 'iron', b=0, tint=C(1.1, .62, .4))
        for z in (-1, 1): p.tube([(0, .7, z * 1.8), (0, .7, z * 2.5)], .26, 'iron', 8, tint=1.2)
        [horn(p, [(1.8 * cos(a), .2, 1.8 * sin(a)), (2.5 * cos(a), .5, 2.5 * sin(a)), (2.5 * cos(a), 1.3, 2.5 * sin(a))], .2, .02, 'bronze', 6, 4, tint=1.15) for a in (PI, PI * .8, PI * 1.2)]
    for z in (-1, 1): p.sweep([(-1.45, Y + 6.7, .3 + z * 2.3), (-1.45, Y + 9.2, .3 + z * 1.6), (-1.45, Y + 9.6, .3)], [(-.12, -.10), (.12, -.10), (.12, .10), (-.12, .10)], 'iron', up=(1, 0, 0), tint=1.15)
    chain(p, (-1.45, Y + 9.6, .3), (-1.45, Y + 11.1, .2), .15, .8)
    pr = lambda b: (.72 + 1.75 * np.clip(b * 1.5, 0, 1) ** .7, Y + 6.35 - 2.75 * b - .35 * b * b); hot(p, lambda a, b: (pr(b)[0] + (.34 - .14 * b) * np.cos(a * TAU), pr(b)[1], .3 + (.55 - .33 * b) * np.sin(a * TAU)), 9, 7, lambda a, b: 1.1 - .1 * b, flip=True)
    # the mould it runs into: burnt clay in iron bands, fire in its seam
    with p.at(2.45, Y, .3):
        p.lathe([(.55, 3.1), (1.0, 3.15), (1.35, 2.85), (1.5, 2.2), (1.72, 1.2), (2.05, .35), (2.1, 0)], 14, 'plain', b=.05, soft=40, tint=CLAY); hot(p, lambda a, b: (.6 * b * np.cos(a * TAU), 3.05 + 0 * a, .6 * b * np.sin(a * TAU)), 8, 2, both=True)
        for y, r in ((2.35, 1.47), (1.25, 1.72), (.35, 2.06)): p.lathe([(r, y + .16), (r + .13, y + .12), (r + .13, y - .12), (r, y - .16)], 14, 'iron', b=0, soft=20, tint=1.2)
        hot(p, lambda a, b: ((a - .5) * .16, .1 + 2.7 * b, 2.12 - .80 * b ** .7 + .06), 2, 6, C(1.1, .8, .5), both=True)
    with p.at(5.0, Y + 8.35, .2, rz=.05): bellform(p, 1.15); chain(p, (0, 2.45, 0), (-.1, 3.0, 0), .08, .4)
    with p.at(5.35, Y + .75, 1.7, rx=1.28, rz=.5): bellform(p, 1.0, tint=.95, n=12)            # a bell that did not come out well
    shade(p, i0, under(Y, 3.2, (1.12, .86, .70)))
@piece(ground=0, reach=1.2)
def dk_mould(p): # a mould that was opened: two halves of clay, the bell shape inside still red. x 5, y 3.2
    for s in (-1, 1):
        with p.at(s * 1.5, 0, 0, ry=s * -.55, rz=s * -.05):
            a0, a1 = (PI / 2, PI * 1.5); P = [(1.05, 3.1), (1.35, 2.7), (1.5, 1.9), (1.75, .9), (1.9, 0)]; I = [(1.35, .0), (1.15, .35), (.95, 1.0), (.82, 1.7), (.72, 2.4), (.2, 2.65)]
            with p.at(ry=PI if s > 0 else 0, rx=0): pass
            with p.at(ry=0): p.lathe(P, 14, 'plain', b=.04, soft=40, tint=CLAY, a0=a0, a1=a1); hot(p, lambda a, b: (np.interp(b, np.linspace(0, 1, 6), [q_[0] for q_ in I]) * np.sin(a0 + a * (a1 - a0)), np.interp(b, np.linspace(0, 1, 6), [q_[1] for q_ in I]), np.interp(b, np.linspace(0, 1, 6), [q_[0] for q_ in I]) * np.cos(a0 + a * (a1 - a0))), 9, 6, lambda a, b: 1.0 - .62 * b ** .8, both=True)
            Y_ = np.linspace(0, 1, 8); ro, ri = np.interp(Y_ * 3.1, [q_[1] for q_ in P[::-1]], [q_[0] for q_ in P[::-1]]), np.interp(Y_ * 2.65, [q_[1] for q_ in I], [q_[0] for q_ in I])
            for e in (-1, 1): p.put('plain', [(e * a, y * 3.1, .02) for a, y in zip(ro, Y_)] + [(e * a, y * 2.65, .02) for a, y in zip(ri, Y_)], [(0, 0, 1)] * 16, uv('plain', np.r_[Y_, Y_] * .3, np.r_[np.full(8, .1), np.full(8, .8)]), np.r_[np.tile(CLAY, (8, 1)), np.tile(C(1.15, .62, .40), (8, 1))], [[j, j + 1, j + 8] for j in range(7)] + [[j + 1, j + 9, j + 8] for j in range(7)])
            p.put('plain', [(-ro[-1], 3.1, .02), (ro[-1], 3.1, .02), (ri[-1], 2.65, .02), (-ri[-1], 2.65, .02)], [(0, 0, 1)] * 4, uv('plain', [0, .2, .2, 0], [.1, .1, .8, .8]), CLAY, [[0, 1, 2], [0, 2, 3]])
            for zz in (-1, 1): p.put('plain', [(0, y, zz * r) for r, y in P] + [(0, y, zz * r) for r, y in I], [(0, 0, 1)] * 11, uv('plain', np.linspace(0, .1, 11), np.r_[np.full(5, .1), np.full(6, .8)]), C(1.05, .78, .62) * BASE, [[i, i + 1, 10 - i] for i in range(4)] + [[i, 10 - i, 9 - i if i else 9] for i in range(0)] + [[i + 1, 10 - i, 9 - i] for i in range(4)]) if False else None
            for y, r in ((2.2, 1.47), (.7, 1.82)): p.lathe([(r, y + .13), (r + .12, y + .1), (r + .12, y - .1), (r, y - .13)], 12, 'iron', b=0, soft=20, tint=1.2, a0=a0, a1=a1)
            p.lathe([(1.05, 3.1), (.2, 3.0)][::-1], 12, 'plain', b=0, tint=CLAY * 1.1, a0=a0, a1=a1)

# ------------------------------------------------------------------ 2  OZMAREL: the court of wax
def juror(X):
    d = cap(X, (0, 0, 0), (0, 1.5, .0), .85, .55); d = smin(d, ball(X, (0, 2.15, .1), (.52, .66, .56)), .25); d = smin(d, cap(X, (-.75, 1.2, 0), (.75, 1.2, 0), .36), .3); d = smax(d, -ball(X, (0, 2.05, .62), (.30, .42, .34)), .08)
    for x, z, l in ((-.6, .55, .9), (-.2, .8, 1.3), (.3, .78, .8), (.7, .45, 1.2), (.0, .62, .5)): d = smin(d, cap(X, (x, 1.25, z), (x * 1.05, 1.25 - l, z + .1), .10, .15), .1)
    return d + wob(X, 5, .025)
@piece(ground=None, reach=1.8, dark=.62)
def dk_tribune(p): # x 15, z 6, y 19 with its candles, foot in the lava; the plinth is 4.6 high. Here somebody still gives judgement
    plinth(p, 15.4, 6.6, 4.6, 21, 1.1); Y = 4.6; i0 = len(p.f)
    p.box((0, Y + .35, .2), (13.6, .7, 5.0), 'plain', b=.1, faces='xXYzZ', scale=1.8, tint=1.1); p.box((0, Y + 1.0, 0), (12.4, .6, 4.2), 'plain', b=.1, faces='xXYzZ', scale=1.8, tint=1.12)
    # the high back: a pointed wall with three windows
    H = [(-2.9, 0), (-2.9, 7.6), (-1.9, 9.7), (0, 12.2), (1.9, 9.7), (2.9, 7.6), (2.9, 0)]
    with p.at(0, Y + 1.2, -1.5):
        n = len(H)
        for z, s in ((.45, 1), (-.45, -1)): p.put('basalt', [(x, y, z) for x, y in H], [(0, 0, s)] * n, uv('basalt', [x / 13 for x, _ in H], [.99 - y / 12.4 for _, y in H]), BASE, [[0, i, i + 1] for i in range(1, n - 1)])
        p.sweep([(x, y, 0) for x, y in H], [(-.32, -.75), (.32, -.75), (.32, .75), (-.32, .75)], 'plain', up=(0, 0, 1), soft=20, tint=1.16)
        with p.at(0, 4.9, .45): niche(p, 1.7, 5.3, .4, 'lancet', .22)
        for s in (-1, 1):
            with p.at(s * 1.95, 4.4, .45): niche(p, 1.0, 3.6, .35, 'lancet', .16)
    # his bench: it leans over whoever stands before it
    p.box((0, Y + 3.7, .9), (5.0, 5.0, 2.7), 'basalt', b=.1, faces='xXYzZ', taper=(.80, .62), scale=1.6); p.box((0, Y + 6.35, 1.0), (5.7, .5, 3.3), 'plain', b=.1, faces='xXyYzZ', tint=1.2, scale=1.7); p.box((0, Y + 5.6, .95), (5.2, .8, 2.95), 'plain', side='frieze', b=0, faces='xXzZ', fit=(5, 3), tint=1.15)
    with p.at(0, Y + 3.35, 1.98, rx=.20): pic(p, (0, 0, .05), (1, 0, 0), (0, 1, 0), 2.3, 2.3, 'panel', tint=C(1.2, 1.02, .8))
    for s in (-1, 1): # lower seats left and right, each with two of wax who never leave
        p.box((s * 4.5, Y + 2.2, .5), (3.6, 2.2, 2.5), 'basalt', b=.09, faces='xXYzZ', scale=1.6, taper=(.95, .85)); p.box((s * 4.5, Y + 3.4, .6), (3.9, .36, 2.9), 'plain', b=.08, faces='xXyYzZ', tint=1.18, scale=1.5)
        for j, x in enumerate((3.65, 5.35)):
            with p.at(s * x, Y + 3.5, .2, ry=-s * .12 * (j + 1), k=.98): sculpt(p, juror, (-1.3, -.2, -1.1), (1.3, 3.0, 1.3), .14, 370, 'bone', 1.4, WAX * (.96, 1.0)[j], .2)
        candle(p, s * 6.5, Y + 1.3, 1.1, .55, 3.4 + .8 * (s > 0), 31 + s); candle(p, s * 5.9, Y + 1.3, 2.0, .34, 1.7, 41 + s)
        candle(p, s * 2.15, Y + 6.6, 1.5, .34, 1.9 + .5 * (s < 0), 51 + s, foot=False); candle(p, s * 1.45, Y + 6.6, 2.0, .24, 1.1, 61 + s, foot=False)
        candle(p, s * 2.75, Y + 9.3, -1.5, .5, 2.4 + .7 * (s > 0), 71 + s, foot=False); candle(p, s * 1.55, Y + 11.4, -1.5, .42, 1.9, 81 + s, foot=False)
    candle(p, 0, Y + 13.2, -1.5, .62, 2.6, 5, foot=False)
    # the wax that ran down for a thousand trials
    q = np.random.default_rng(8); waxfall(p, [(x, Y + 6.55, 2.72, q.uniform(.7, 3.1), q.uniform(.13, .24)) for x in np.linspace(-2.6, 2.6, 11)], [((-2.7, Y + 6.62, 2.6), (2.7, Y + 6.62, 2.6), .17), ((-2.4, Y + 6.6, 1.6), (2.4, Y + 6.6, 1.6), .16)], want=760, cell=.13)
    for s in (-1, 1): waxfall(p, [(s * x, Y + 3.5, 2.1, q.uniform(.5, 2.0), q.uniform(.12, .2)) for x in np.linspace(2.9, 6.2, 6)], [((s * 2.8, Y + 3.6, 2.0), (s * 6.3, Y + 3.6, 2.0), .15)], want=330, cell=.13); waxfall(p, [(s * 2.9, Y + 9.2, -.75 + z, l, .2) for z, l in ((0, 4.6), (-.45, 2.4), (.12, 1.3))] + [(s * 2.2, Y + 10.6, -.75, 3.2, .17), (s * 1.3, Y + 11.7, -.72, 2.2, .16)], [((s * 2.9, Y + 9.3, -.8), (s * 1.0, Y + 12.2, -.8), .18)], want=300, cell=.14)
    shade(p, i0, under(Y, 2.6, (1.1, .88, .74)))
@piece(ground=0, reach=1.0, dark=.55)
def dk_candle(p): # a group of three, r 1.6, y 5.2
    candle(p, 0, 0, 0, .62, 4.0, 3, drip=7); candle(p, 1.0, 0, .55, .42, 2.5, 4); candle(p, -.75, 0, .8, .32, 1.5, 5, drip=4)
    if not p.lo: candle(p, .35, 0, 1.15, .22, .7, 6, drip=3)
@piece(ground=0, reach=1.6)
def dk_scales(p): # his scales, x 7, y 8.2: a coal in one, a skull in the other, and the coal is heavier
    p.lathe([(.5, 1.3), (.9, 1.05), (1.0, .8), (1.5, .55), (1.5, .35), (1.9, .3), (1.9, 0)], 8, 'plain', b=.05, soft=25, tint=1.12)
    p.lathe([(0, 8.2), (.12, 7.9), (.34, 7.5), (.14, 7.1), (.2, 6.9), (.34, 6.7), (.2, 6.4), (.17, 4.6), (.34, 4.35), (.2, 4.1), (.24, 2.0), (.45, 1.6), (.5, 1.25)], 10, 'bronze', b=0, soft=50, tint=1.12)
    A, B = V3(-3.1, 5.95, 0), V3(3.1, 7.35, 0); m = V3(0, 6.85, 0); p.sweep([A, (-1.9, 6.75, 0), m, (1.9, 7.45, 0), B], [(-.10, -.16), (.10, -.16), (.10, .16), (-.10, .16)], 'bronze', up=(0, 1, 0), scale=[.7, 1.1, 1.7, 1.1, .7], soft=20, tint=1.18); horn(p, [(0, 7.0, .16), (0, 7.7, .3), (0, 8.5, .1)], .1, .01, 'bronze', 5, 4)
    for e, y, k in ((A, 2.5, 0), (B, 3.9, 1)):
        with p.at(e[0], y, 0):
            for a in (.5, .5 + TAU / 3, .5 + 2 * TAU / 3): chain(p, (1.25 * cos(a), .1, 1.25 * sin(a)), (0, e[1] - y - .05, 0), .05, .5)
            p.lathe([(0, -.12), (.8, -.02), (1.25, .16), (1.4, .2), (1.36, .06), (.9, -.28), (.25, -.45), (0, -.62)], 14, 'bronze', b=0, soft=40, tint=1.15)
            if k == 0: sculpt(p, lambda X: ball(X, (0, .45, 0), (.72, .55, .66)) + wob(X, 6, .10), (-1, -.3, -1), (1, 1.3, 1), .12, 260, 'crust', .5, 1.1, .1)
            else:
                with p.at(0, .42, .1, ry=-.4, k=.62): sculpt(p, skullform, (-1.2, -1.2, -1.3), (1.2, 1.3, 1.6), .13, 520, 'bone', 1, 1.1, .2)
def skullform(X0): # a man's skull, for small use
    X = both(X0); d = ball(X, (0, .25, -.15), (.72, .72, .86)); d = smin(d, cap(X, (0, -.35, .35), (.28, -.5, .30), .30), .2); d = smin(d, cap(X, (.2, .05, .6), (.62, -.02, .25), .12), .1); d = smax(d, -ball(X, (.28, .08, .72), (.19, .18, .3)), .05); return smax(d, -ball(X, (0, -.22, .78), (.10, .15, .2)), .04)

# ------------------------------------------------------------------ 3  VHORRAK: the great kiln
@piece(ground=None, reach=2.6)
def dk_kiln(p): # y 0 = the floor of his gallery; the stack goes down to -29, into the lava; x 13, y up to 15.5. The mouth is the grate in his chest
    n = 12; drum(p, 4.2, 3.5, -29, -22, 0, TAU, n, 'rock', 3, 1.); drum(p, 3.4, 2.9, -22, -5.4, 0, TAU, n, 'basalt', 2.0, C(1.05, .92, .88)); i0 = len(p.f)
    for y, r in ((-22, 3.5), (-14, 3.15)): p.lathe([(r - .2, y + .5), (r + .25, y + .3), (r + .25, y - .1), (r - .2, y - .4)], n, 'plain', b=0, soft=25, tint=1.12)
    for i in range(4):
        with out(p, i * PI / 2 + PI / 4): p.sweep([(0, -28, 4.1), (0, -20, 3.3), (0, -9, 3.0), (0, -4.6, 4.6)], [(-.4, -.4), (.4, -.4), (.4, .4), (-.4, .4)], 'plain', up=(0, 0, 1), cap=False, soft=20, us=.5, tint=1.08)
    p.lathe([(4.7, -2.2), (5.3, -2.3), (5.3, -3.0), (4.4, -3.6), (2.8, -5.6)], n + 4, 'plain', b=.1, soft=25, tint=1.14, )
    P = [(1.55, 11.2), (1.62, 9.6), (1.95, 8.2), (2.75, 6.6), (3.7, 4.8), (4.35, 2.8), (4.55, .8), (4.5, -.8), (4.3, -2.3)]; a = .40
    p.lathe([(r, y, 'basalt', {'v': (.37 * i) % .3}) for i, (r, y) in enumerate(P)], 20, 'basalt', b=0, soft=60, tint=BRICK)
    p.lathe([(1.2, 11.9), (1.9, 12.0), (2.15, 11.7), (2.0, 11.2), (1.5, 10.9)], 16, 'plain', b=.06, soft=25, tint=BRICK * 1.02); p.lathe([(0, 11.55), (1.25, 11.55, 'coals', {'flat': 2.4})], 10, 'coals', b=0)
    for i, (x, h, r) in enumerate(((0, 3.0, .62), (.62, 2.1, .42), (-.55, 1.8, .4))): flame(p, x, 11.5, (.2, -.4, .45)[i], h, r)
    for y, r in ((7.4, 2.38), (4.0, 4.05), (-.9, 4.55)): p.lathe([(r - .05, y + .24), (r + .17, y + .16), (r + .17, y - .16), (r - .02, y - .28)], 20, 'iron', b=0, soft=20, tint=1.25)
    if not p.lo:
        for y, r, m in ((4.0, 4.2, 12), (7.4, 2.5, 8)): [p.lathe([(0, .12), (.13, 0)], 5, 'bronze', b=0) if False else p.box((cos(t) * (r + .06), y, sin(t) * (r + .06)), (.22, .22, .22), 'bronze', b=.05, tint=1.2) for t in np.arange(m) * TAU / m + .13]
    # the mouth: an arch, a grate, and what never went out
    with p.at(0, -1.2, 4.0):
        W, HH = 3.7, 5.3; Z = .75; A = arch(W, HH, 9, 0.); pic(p, (0, HH * .40, .52), (1, 0, 0), (0, 1, 0), W, HH * .8, 'coals', tint=1.1); p.put('coals', [(x, y, .5) for x, y in A], [(0, 0, 1)] * len(A), uv('coals', [.5 + x / W * .98 for x, _ in A], [1 - y / HH for _, y in A]), 1., [[0, i, i + 1] for i in range(1, len(A) - 1)])
        p.sweep([(x * 1.1, y * 1.04, Z) for x, y in A], [(-.34, -.75), (.34, -.75), (.34, .30), (.12, .46), (-.34, .30)], 'plain', up=(0, 0, 1), soft=25, tint=CLAY * 1.05)
        if not p.lo: [p.box((x * 1.14, y * 1.05 + .06, Z + .42), (.62, .5, .26), 'plain', b=.06, tint=CLAY * 1.1) for x, y in (A[1], A[5], A[-2])]
        for i in range(5): x = (i - 2) * .72; h = HH - HH * .336 * (abs(x) / (W / 2)) ** 2 - .1; p.box((x, h / 2, Z + .16), (.17, h, .17), 'iron', b=.03, tint=1.0, faces='xXzZ')
        for y in (1.0, 2.3, 3.6): p.box((0, y, Z + .26), (W - .1, .2, .15), 'iron', b=.03, tint=1.05, faces='yYzZ')
        for s in (-1, 1): horn(p, [(s * 2.2, 3.2, Z), (s * 3.0, 3.5, Z + .9), (s * 3.2, 4.9, Z + 1.0), (s * 2.5, 6.1, Z + .4)], .42, .04, 'bone', 8, 9, 6, tint=.92)
    with p.at(0, 5.4, 3.0, rx=-.52): pic(p, (0, 0, .28), (1, 0, 0), (0, 1, 0), 1.9, 1.9, 'panel', tint=C(1.2, .9, .75))
    # vents all round, and two smaller chimneys that lean away
    for t in (-.95, -.45, .45, .95, 1.6, -1.6, 2.4, -2.4, PI):
        with out(p, PI / 2 + t, 3.62 if abs(t) > .5 else 3.4, 5.0 if abs(t) > .5 else 5.5): p.box((0, 0, .02), (.75, .95, .5), 'plain', b=.06, faces='xXyYZ', tint=CLAY); pic(p, (0, 0, .29), (1, 0, 0), (0, 1, 0), .42, .62, 'coals')
    for s, h, r in ((-1, 7.6, .95), (1, 5.4, .85)):
        with p.at(s * 4.9, -2.6, -1.0, rz=-s * .07):
            p.lathe([(r * .95, h + 2.4), (r, h, 'basalt', {'v': .1}), (r * 1.12, h * .4, 'basalt', {'v': .2}), (r * 1.25, -1.6, 'basalt', {'v': .1})], 9, 'basalt', b=0, soft=50, tint=BRICK * .95); p.lathe([(r * .6, h + 2.75, 'dark'), (r * 1.1, h + 2.8), (r * 1.25, h + 2.5), (r * .95, h + 2.2)], 9, 'plain', b=0, soft=25, tint=CLAY); flame(p, 0, h + 2.5, 0, 1.7, r * .5); p.lathe([(r * 1.1, h * .7 + .2), (r * 1.25, h * .7 + .1), (r * 1.25, h * .7 - .15), (r * 1.1, h * .7 - .25)], 9, 'iron', b=0, tint=1.2)
    for s in (-1, 1):
        beam(p, (s * 2.8, 8.2, .6), (s * 5.9, 8.9, 1.2), .3, 'iron', 1.15); chain(p, (s * 5.7, 8.8, 1.2), (s * 5.7, 6.3, 1.2), .08, .5)
        with p.at(s * 5.7, 4.5, 1.2): urn(p, 1.0, s > 0)
    shade(p, i0, lambda P: under(-29, 9)(P) * sooty(5, 12.2, (.60, .55, .60))(P))
def urn(p, k=1., glow=False, tint=1.):
    """a pot, y 0 .. 1.9 k"""
    with p.at(k=k):
        p.lathe([(.38, 1.8), (.55, 1.85), (.58, 1.72), (.40, 1.5), (.66, 1.15), (.78, .8), (.62, .3), (.36, .04), (.4, 0)], 11, 'plain', b=0, soft=45, tint=BRICK * tint); p.lathe([(.70, 1.12), (.80, 1.0), (.82, .86), (.77, .74)], 11, 'bronze', b=0, soft=30, tint=1.0)
        if glow: hot(p, lambda a, b: (.42 * (.04 + .96 * b) * np.cos(a * TAU), 1.72 + 0 * a, .42 * (.04 + .96 * b) * np.sin(a * TAU)), 8, 2, C(1.1, .8, .5), both=True)
        else: p.lathe([(0, 1.72, 'dark'), (.42, 1.76, 'dark')], 8, 'dark', b=0)
@piece(ground=0, reach=1.2)
def dk_pots(p): # what he baked: a heap of pots, one burst with the fire still in it. x 5, y 3.4
    for x, z, k, g, r in ((-1.5, -.3, 1.25, 0, 0), (0, -.5, 1.5, 1, 0), (1.55, -.2, 1.15, 0, .1), (-.7, .9, .8, 0, 0), (2.3, .8, .75, 1, 0)):
        with p.at(x, 0, z, rz=r, ry=x): urn(p, k, g, .92 + .1 * abs(x))
    with p.at(.75, .62, 1.25, rz=1.45, ry=.5): urn(p, .85, True)
    if not p.lo:
        q = np.random.default_rng(4); [p.box((q.uniform(-2.4, 2.6), .1, q.uniform(1.2, 2.0)), (q.uniform(.3, .6), .14, q.uniform(.3, .5)), 'plain', b=.03, tint=BRICK) for _ in range(6)]
@piece(ground=0, reach=1.6)
def dk_bellows(p): # the lung of the kiln: x 7, y 4.6
    for s in (-1, 1): beam(p, (-1.6, 0, s * 1.9), (-1.2, 4.6, s * 1.5), .42); p.box((-1.6, .25, s * 1.9), (.9, .5, .9), 'plain', b=.07, tint=1.1, faces='xXYzZ')
    p.box((-1.2, 4.5, 0), (.5, .5, 3.9), 'oak', b=.06, grain=2)
    L = [(-3.2, .55), (-2.9, 1.15), (-1.8, 1.5), (-.3, 1.35), (1.2, .85), (2.3, .34)]; full = L + [(x, -z) for x, z in L[::-1]]
    for y, r in ((1.35, .05), (2.35, .24)):
        with p.at(0, y, 0, rz=r): p.prism(full, .14, -.14, 'oak', b=.04, bottom=True, tint=1.1); [p.box((x, .2, 0), (.24, .12, 2.5 - abs(x + 1.2) * .5), 'iron', b=.03, tint=1.2) for x in (-2.2, -.6)]
    for i in range(4): t0, t1 = i / 4, (i + 1) / 4; Q = lambda t, o: [(x * (1 + o * .02) , 1.5 + (2.2 - 1.5 + (x - 2.2) * -.0 + max(0, (2.3 - x)) * -.0) * t * (1 - (x + 3.2) / 5.5 * .85) + t * .0, z * (1 + o)) for x, z in full]; a, m, b = Q(t0, -.04), Q((t0 + t1) / 2, .13), Q(t1, -.04); n = len(full); [p.put('cloth', np.r_[u, v], np.r_[[(x * .3, e, z) for x, _, z in u], [(x * .3, e, z) for x, _, z in v]], np.r_[uv('cloth', np.linspace(0, 1, n), np.full(n, .1)), uv('cloth', np.linspace(0, 1, n), np.full(n, .9))], C(.95, .72, .62) * BASE * (1.05 if e < 0 else .85), [[j, (j + 1) % n, n + j] for j in range(n)] + [[(j + 1) % n, n + (j + 1) % n, n + j] for j in range(n)]) for u, v, e in ((a, m, -.6), (m, b, .6))]
    with p.at(2.2, 1.5, 0, rz=-PI / 2 - .05): p.lathe([(.16, 2.0), (.30, 1.95), (.26, 1.6), (.34, .5), (.52, 0), (.4, -.3)], 9, 'bronze', b=0, soft=35, tint=1.15)
    chain(p, (-2.7, 3.0, 0), (-1.3, 4.4, 0), .08, .5); p.lathe([(0, 1.65)], 5) if False else None

# ------------------------------------------------------------------ 4  VESPER: the garden of thorns on the roof
TREE = [ # start, two bends, end, r0, r1: trunk and boughs of a tree that was pulled one way for a long time; it leans to +x and +z
    ((0, -2.2, 0), (-.9, 1.6, .2), (.8, 3.6, .3), (.5, 6.2, .8), 1.05, .55), ((.5, 6.0, .8), (.3, 7.8, 1.0), (2.2, 8.7, 1.6), (4.6, 9.9, 2.0), .56, .05), ((.5, 5.6, .7), (-.9, 7.4, .5), (-2.6, 8.0, .6), (-3.7, 10.4, .2), .46, .05),
    ((.55, 4.6, .5), (2.4, 5.0, 1.2), (3.6, 6.4, 1.8), (5.6, 6.1, 2.4), .40, .04), ((-.1, 3.2, .3), (-1.6, 4.0, .9), (-2.6, 3.9, 1.6), (-3.8, 5.6, 1.8), .34, .04), ((.4, 7.0, .9), (.2, 8.6, .8), (.9, 10.2, .6), (.3, 12.0, .9), .36, .04),
    ((2.6, 8.8, 1.7), (3.2, 10.0, 1.8), (3.0, 11.0, 1.7), (4.0, 12.0, 1.9), .20, .02), ((-2.2, 8.0, .6), (-3.4, 8.2, .8), (-4.4, 7.8, 1.0), (-5.4, 8.8, 1.2), .20, .02), ((3.4, 6.1, 1.8), (4.0, 7.2, 1.9), (4.9, 7.6, 2.1), (6.0, 8.2, 2.0), .18, .02)]
@piece(ground=None, reach=1.8)
def dk_thorn(p): # a dead black thorn tree, 12 high, 11 wide; its roots go over the wall it stands on (y -2.2 .. 0). Masks and green lights hang in it
    i0 = len(p.f)
    for i, (a, b, c, d, r0, r1) in enumerate(TREE): X = bend(a, b, c, d, 6); bough(p, X, r0, r1, seg=8 if i == 0 else 5, n=9 if i == 0 else 6); thorns(p, X, r0, r1, 6 if i else 9, 70 + i, l=.6)
    for i in range(6): a = i * TAU / 6 + .3; r = 1.6 + .7 * (i % 2); bough(p, [(cos(a) * .3, .9, sin(a) * .3), (cos(a) * 1.1, .55, sin(a) * 1.1), (cos(a) * r, -.1, sin(a) * r), (cos(a) * (r + .5), -1.7, sin(a) * (r + .5))], .42, .06, seg=6, n=6)
    shade(p, i0, lambda P: 1 + (V3(1.35, 1.35, 1.25) - 1) * np.clip(P[:, 1] / 12, 0, 1)[:, None])
    for i, (x, y, z, l, k, h) in enumerate(((4.2, 9.75, 1.95, 1.7, 0, 1.3), (5.0, 6.2, 2.25, 1.2, 1, 1.15), (2.6, 5.4, 1.3, 1.1, 2, 1.0), (-3.0, 8.9, .45, 1.5, 2, 1.25), (-2.9, 4.5, 1.65, 1.0, 0, 1.0))):
        p.tube([(x, y, z), (x, y - l + h * .4, z)], .025, 'iron', 4)
        with p.at(x, y - l, z, ry=.25 * (-1) ** i, rz=.08 * (-1) ** i): mask(p, h * 1.15, k)
    for x, y, z, l in ((3.2, 9.2, 1.8, 1.4), (1.6, 8.3, 1.4, 2.4), (5.7, 6.1, 2.4, .9), (3.6, 6.2, 1.8, 2.2), (-3.6, 9.9, .2, 1.0), (-1.8, 7.8, .55, 2.3), (-4.9, 8.2, 1.1, 1.2), (-3.6, 5.3, 1.8, .8), (.5, 11.4, .85, .9)): p.tube([(x, y, z), (x, y - l, z)], .02, 'iron', 4) if not p.lo else None; ghost(p, x, y - l, z, 1.35)
@piece(ground=0, reach=1.6)
def kp_throne(p): # fits the solid of the throne: x 4.8, z 3.6, y 1.2; the back rises to 9.5. Woven of thorn, antler and the faces of who sat here before
    p.box((0, .3, 0), (4.8, .6, 3.6), 'plain', b=.09, faces='xXYzZ', scale=1.6, tint=1.1); p.box((0, .9, -.15), (4.2, .6, 3.0), 'plain', b=.08, faces='xXYzZ', scale=1.6, tint=1.15); p.box((0, .88, 1.36), (3.9, .42, .02), 'plain', side='frieze', b=0, faces='Z', fit=3)
    p.box((0, 1.35, -.25), (2.1, .5, 1.8), 'plain', b=.07, faces='xXYzZ', tint=1.05); p.box((0, 1.66, -.2), (1.9, .16, 1.6), 'cloth', b=.05, faces='xXYZ', tint=C(.62, .40, .95))
    for s in (-1, 1): p.box((s * 1.25, 1.9, -.2), (.42, 1.5, 1.9), 'plain', b=.08, faces='xXYzZ', tint=1.1); horn(p, [(s * 1.25, 2.6, .5), (s * 1.3, 2.9, 1.0), (s * 1.4, 2.4, 1.35)], .24, .03, 'bone', 7, 5)
    H = [(-1.35, 1.2), (-1.6, 5.2), (-.9, 6.8), (0, 7.7), (.9, 6.8), (1.6, 5.2), (1.35, 1.2)]
    for z, s in ((-.95, 1), (-1.35, -1)): p.put('basalt', [(x, y, z) for x, y in H], [(0, 0, s)] * 7, uv('basalt', [x / 10 for x, _ in H], [.95 - y / 9 for _, y in H]), BASE * SOOT, [[0, i, i + 1] for i in range(1, 6)])
    p.sweep([(x, y, -1.15) for x, y in H], [(-.18, -.34), (.18, -.34), (.18, .34), (-.18, .34)], 'plain', up=(0, 0, 1), soft=20, tint=1.15); p.box((0, 3.5, -.90), (1.9, 3.6, .1), 'cloth', b=.03, faces='xXYZ', tint=C(.62, .42, 1.0)); pic(p, (0, 4.3, -.83), (1, 0, 0), (0, 1, 0), 1.35, 1.35, 'panel')
    with p.at(0, 6.15, -.78): mask(p, 1.7, 0)
    for s in (-1, 1):
        A = bend((s * .5, 6.9, -1.15), (s * 1.8, 7.4, -1.0), (s * 2.9, 8.2, -1.2), (s * 3.3, 10.2, -.9), 6); horn(p, A, .28, .03, 'bone', 6, 8, 0, tint=C(.92, .90, .92)); [horn(p, [A[i], V3(*A[i]) + V3(s * .25, .7, .1), V3(*A[i]) + V3(s * (.1 + .2 * (i % 2)), 1.5, .25)], .13, .015, 'bone', 6, 4) for i in (1, 2, 3, 4)]; ghost(p, s * 3.05, 8.45, -1.05, 1.2); ghost(p, s * 2.1, 7.35, -1.0, 1.0)
        B = bend((s * 2.2, .5, -1.1), (s * 2.7, 2.6, -1.4), (s * 1.3, 4.2, -.8), (s * 2.3, 6.8, -1.3), 6); bough(p, B, .30, .05, seg=5, n=8); thorns(p, B, .30, .05, 8, 90 + s, l=.42)
        for y, z, k in ((3.4, .1, 1), (5.0, -.3, 2)):
            with p.at(s * (2.15 - (y - 3.4) * .1), y, -.75, ry=s * .35, rz=-s * .12): mask(p, 1.05, k)
@piece(ground=0, reach=1.)
def dk_light(p): # a light for the dead: thorn stem, claw of bone, green fire at y 2.5
    B = [(0, 0, 0), (.16, .8, .05), (-.1, 1.6, 0), (0, 2.2, 0)]; bough(p, B, .16, .10); thorns(p, B, .16, .10, 9, 3, l=.28); p.lathe([(.2, .3), (.42, .16), (.55, 0)], 7, 'plain', b=0, soft=30, tint=1.1)
    for i in range(5): a = i * TAU / 5; c, s = cos(a), sin(a); horn(p, [(0, 2.05, 0), (c * .34, 2.2, s * .34), (c * .42, 2.6, s * .42), (c * .2, 3.05, s * .2)], .08, .012, 'bone', 6, 6)
    flame(p, 0, 2.2, 0, 1.0, .24, PALE, PALE * .85, 8, 'pale')

# ------------------------------------------------------------------ 5  the volcano (drawn at scale 5; y 0 = the lake)
# a low black cone that built itself: a crater that broke open to +z, a river out of it with banks like heaped rope, a side arm, and a ledge where it falls into the lake
CR, CH = 4.3, 10.2                                                           # crater, height of its rim
def way(b): return PI / 2 + .30 * np.sin(b * 5.2) * (1 - .55 * b), 1.5 + 18.0 * b          # the river: angle and distance, b 0 (crater) .. 1 (over the ledge)
def arm(b): return PI / 2 + .24 - .72 * b ** .8 - .06 * np.sin(b * 9), 9.0 + 7.6 * b         # the arm that left it and is nearly cold at its end
def wide(b): return .95 + .30 * np.sin(b * 9 + 1) + .95 * b ** 1.6
def beside(r, t, f, r0, r1, w): # how far from the middle of a river, 1 = its edge
    b = np.clip((r - r0) / (r1 - r0), 0, 1); return np.abs(np.angle(np.exp(1j * (t - f(b)[0])))) * np.maximum(r, 1) / w(b), b
def slope(r, t, rope=True):
    r, t = np.broadcast_arrays(np.asarray(r, float), np.asarray(t, float)); rim = CH + .9 * np.sin(2 * t + 2.2) + .55 * np.sin(5 * t + .6) + .30 * np.sin(11 * t); br = np.exp(-(np.angle(np.exp(1j * (t - PI / 2))) / .58) ** 4); R = CR + .4 * np.sin(3 * t + 1)
    s = np.clip((r - R) / (21.5 + 1.6 * np.sin(4 * t) + .9 * np.sin(9 * t) - R), 0, 1); h = rim * (1 - s) ** 1.30 * (1 - .40 * br * np.clip(1 - s * 1.8, 0, 1)) + .25
    h = h + np.clip(s * 5, 0, 1) * (1 - s) * (.42 * np.sin(t * 7 + r * .5) + .30 * np.sin(t * 13 - r * .9 + 2) + .22 * np.sin(r * 2.3 + 3 * np.sin(t * 6))) # old flows that lie over each other
    h = np.where(r < R, (rim * (1 - .40 * br)) - (R - r) * 1.35, h); h = np.where(r > 20.6, h - (r - 20.6) * 2.4, h)
    d, b = beside(r, t, way, 1.5, 19.5, wide); on = (r > CR * .6) & (r < 20.8); bed = np.interp(b, [0, .15, .5, .84, .88, .92, 1], [5.4, 5.0, 2.9, 1.7, 1.5, -.3, -1.2]); k = np.clip((1.75 - d) / .55, 0, 1) * on; h = h * (1 - k) + bed * k + on * (b < .93) * .80 * np.exp(-((d - 1.62) / .30) ** 2) * (1 + .35 * np.sin(r * 5))
    d, b = beside(r, t, arm, 9.0, 16.6, lambda b: .75 - .25 * b); on = (r > 9.4) & (r < 16.8); return h + on * (.45 * np.exp(-((d - 1.6) / .4) ** 2) - .30 * np.clip(1.3 - d, 0, 1))
def river(p, f, w, b0, b1, y, nu, nv, cool, tile=None):
    def at(a, b): q = b0 + (b1 - b0) * b; th, r = f(q); e = 2 * a - 1; ww = w(q) * (1 + .10 * np.sin(q * 31 + 3 * np.sign(e))) * e; x, z = r * np.cos(th) - np.sin(th) * ww, r * np.sin(th) + np.cos(th) * ww; return x, y(q) + .16 * (1 - e * e), z
    hot(p, at, nu, nv, lambda a, b: np.clip(1.1 - .62 * np.abs(2 * a - 1) ** 2.2 - .42 * np.maximum(0, np.sin(b * 21 + 6 * a)) * np.maximum(0, np.sin(a * 9 + 5 * np.sin(b * 6))) ** 2 - cool * b, .2, 1.1), flip=False, both=True)
    if tile: # the skin that floats on it: dark rafts with bright seams
        for j in (-1, -2): k, X, N, U_, c, T = p.f[j]; g_ = np.linspace(0, 1, (nu if not p.lo else max(3, nu // 2)) + 1); q_ = np.linspace(0, 1, (nv if not p.lo else max(2, nv // 2)) + 1); a_, b_ = np.meshgrid(g_, q_, indexing='ij'); z_ = np.abs((b_ * 4.2 + .3) % 2 - 1); p.f[j] = (k, X, N, uv(tile, .06 + .88 * a_, .05 + .9 * z_).reshape(-1, 2), np.clip(c * 1.25, 0, 1), T)
@piece(ground=None, reach=1)
def dk_river(p): # the river of dk_volcano by itself, same origin and scale: leave it out where flowing lava lies in the bed
    Yr = lambda q: np.interp(q, [0, .15, .5, .84, .885, .93, 1], [5.9, 5.45, 3.35, 2.15, 1.95, .45, -.1]); river(p, way, wide, .06, .44, Yr, 6, 11, .1); river(p, way, wide, .44, .86, Yr, 6, 12, .05, 'coals'); river(p, way, wide, .86, 1.0, Yr, 8, 6, .1)
    for j in (-1, -2): # the fall: long tongues, darker between them
        k, X, N, U_, c, T = p.f[j]; x_ = X[:, 0] - X[:, 0].mean(); d_ = .5 + .5 * np.sin(x_ * 4.6 + .8 * np.sin(X[:, 1] * 2)); p.f[j] = (k, X, N, U_, np.clip(heat(np.clip(.30 + .62 * d_ + .12 * X[:, 1] / 2, 0, 1)[:, None]), 0, 1), T)
@piece(ground=None, reach=4, dark=.8)
def dk_volcano(p):
    n = 40 if p.lo else 84; u_ = np.linspace(-PI, PI, n + 1); t = PI / 2 + u_ - .72 * np.sin(u_) # more points at the side one sees
    rr = np.array([2.4, 3.6, 4.4, 5.6, 8, 11, 14, 17, 19.2, 20.6, 22.5, 25.5]) if p.lo else np.array([2.2, 3.2, 4.0, 4.6, 5.4, 6.6, 7.9, 9.3, 10.7, 12.1, 13.5, 14.9, 16.3, 17.6, 18.7, 19.7, 20.6, 21.6, 23.2, 25.8]); m = len(rr)
    A, B = np.meshgrid(t, rr, indexing='ij'); Y = slope(B, A); B2 = B + (B > 5) * .25 * np.sin(A * 9 + B); P = np.stack([B2 * np.cos(A), Y, B2 * np.sin(A)], -1); e = .12; hr = (slope(B + e, A) - slope(B - e, A)) / (2 * e); ht = (slope(B, A + .02) - slope(B, A - .02)) / (.04 * B)
    N = unit(np.stack([-hr * np.cos(A) + ht * np.sin(A), np.ones_like(A), -hr * np.sin(A) - ht * np.cos(A)], -1)); lift = np.clip((Y - (np.roll(Y, 1, 1) + np.roll(Y, -1, 1)) / 2) * 1.1, -.35, .45); lift[:, [0, -1]] = 0
    d, b = beside(B, A, way, 1.5, 19.5, wide); d2, b2 = beside(B, A, arm, 9, 16.6, lambda b: .75 + 0 * b); near = np.clip(1.6 - .62 * d, 0, 1) * (B < 21) + .7 * np.clip(1.4 - .7 * d2, 0, 1) * (B > 9) * (B < 17) * (1 - .6 * b2); mouth = np.clip(1.25 - np.abs(B - 3.4) / 2.6, 0, 1); foot = .55 * np.clip(1 - Y / 1.8, 0, 1) * (B < 23)
    k = np.clip(np.maximum(np.maximum(near, mouth), foot), 0, 1)[..., None]; col = (V3(.56, .53, .62) * (1 + lift[..., None])) * (1 - k) + V3(1.25, .52, .30) * k * (1 + .5 * lift[..., None])
    I = np.arange((n + 1) * m).reshape(n + 1, m); T = np.concatenate([np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 3)])[:, ::-1]
    V = np.abs((np.arange(m) * .62 + .08) % 2 - 1) * .9 + .05; p.put('rock', P.reshape(-1, 3), N.reshape(-1, 3), uv('rock', (np.linspace(0, 6, n + 1)[:, None] + .05 * B).reshape(-1), (V[None] * np.ones((n + 1, 1))).reshape(-1)), BASE * np.clip(col, 0, 1.3).reshape(-1, 3), T)
    # the fire: what stands in the crater, the river, its arm
    hot(p, lambda a, b: (3.7 * (.04 + .96 * b) * np.cos(a * TAU), 5.9 - .3 * b + .25 * np.sin(a * TAU * 3 + b * 5), 3.7 * (.04 + .96 * b) * np.sin(a * TAU)), 16, 3, lambda a, b: 1.1 - .30 * b ** 2)
    river(p, arm, lambda q: .72 - .22 * q, .32, 1, lambda q: slope(arm(q)[1], arm(q)[0]) + .32, 4, 12, .45, 'coals')
    j0 = len(p.f); [flame(p, x, 5.6, z, h, w, FIRE, DEEP, 6) for x, z, h, w in ((-.2, 0, 5.4, 1.15), (1.5, -.8, 3.9, .85), (-1.7, .5, 3.3, .8), (.7, 1.3, 2.7, .6))]
    for j in range(j0, len(p.f)): k, X, N, U_, c, T = p.f[j]; q_ = (X[:, 1:2] - 5.6) / np.ptp(X[:, 1]); p.f[j] = (k, X, N, U_, heat(np.clip(1.05 - .62 * q_ ** 1.4, 0, 1)), T) # white-yellow at its foot, red at the tip
@piece(ground=None, reach=3, dark=.6)
def dk_ash(p): # the cloud over it, y 0 = the crater, up to 17 and drawn at the same scale; let it turn slowly
    q = np.random.default_rng(14); B = [(0, .4, 0, 2.3), (.3, 2.9, .2, 2.6), (-.7, 5.4, .1, 3.0), (1.0, 8.0, -.2, 3.5), (-2.4, 9.6, .3, 3.0), (4.4, 10.6, .1, 3.5), (-5.4, 11.4, -.2, 3.1), (.4, 12.4, 0, 4.0), (8.0, 12.0, .2, 2.9), (-8.6, 12.7, 0, 2.4), (11.2, 13.0, 0, 2.0), (3.6, 14.6, 0, 2.9), (-3.4, 14.9, .1, 2.7)]; i0 = len(p.f); S = []
    for x, y, z, r in B: # small billows on the big ones
        for j in range(7): d = unit(q.normal(0, 1, 3) * [1, .8, 1]); S.append((V3(x, y, z) + d * r * .72 * [1, .9, .9], r * q.uniform(.40, .56)))
    def f(X):
        d = np.full(X.shape[:-1], 50.)
        for x, y, z, r in B: d = smin(d, ball(X, (x, y, z), (r * .86, r * .74, r * .8)), .5)
        for c, r in S: d = smin(d, ball(X, c, r), .22)
        return d
    sculpt(p, f, (-13, -2.4, -5.6), (15, 18.6, 5.6), .42, 1700, 'plain', 14, C(.92, .84, .96), .22); shade(p, i0, lambda P: V3(.95, .86, .98) + (V3(2.6, .62, .28) - V3(.95, .86, .98)) * (np.clip(1 - (P[:, 1] + 1) / 13, 0, 1) ** .8)[:, None])

# ------------------------------------------------------------------ 6  lava
def plate(p, x, z, r, q, h=.34):
    """a floe of cooled lava: dark on top, its rim still bright"""
    n = 7; A = np.sort(q.uniform(0, 1, n) * .5 + np.arange(n)) / n * TAU; R = r * q.uniform(.78, 1.12, n); S = [(R[i] * cos(A[i]), R[i] * sin(A[i])) for i in range(n)]
    with p.at(x, .06, z, rx=q.uniform(-.10, .10), rz=q.uniform(-.10, .10)): p.prism([(a * 1.10, b * 1.10) for a, b in S], .02, -.4, 'coals', b=0, tint=C(1.1, .82, .5), sides=False); p.prism(S, h, -.2, 'rock', b=.10, tint=C(.80, .72, .78), edge=1.2); p.prism([(a * .66 + .1 * r, b * .66) for a, b in S], h + .16, h - .1, 'rock', b=.07, tint=C(.92, .82, .86)) if r > 1.2 else None
@piece(ground=None, reach=.8)
def dk_crust_a(p): # floes on the lava, r 6; y 0 = the level of the lava
    q = np.random.default_rng(3); [plate(p, x, z, r, q) for x, z, r in ((0, 0, 2.3), (3.7, 1.0, 1.5), (-3.4, 1.5, 1.7), (1.1, 3.8, 1.4), (-1.4, -3.6, 1.6), (2.9, -2.9, 1.2), (-4.9, -1.5, .9), (5.4, -1.0, .8), (-1.9, 4.6, .8))]
@piece(ground=None, reach=.8)
def dk_crust_b(p): # a floe that stands up, with small ones round it, r 4
    q = np.random.default_rng(9)
    with p.at(0, .5, 0, rz=.42, rx=-.16): plate(p, 0, 0, 2.2, q, .5)
    [plate(p, x, z, r, q) for x, z, r in ((-2.9, .4, 1.1), (2.6, 1.7, 1.0), (1.4, -2.6, 1.2), (-1.4, 2.7, .8))]
@piece(ground=None, reach=2.)
def dk_fall(p): # a lava fall, 9 high, 5 wide, y 0 = the lake. The picture runs down along U: let it flow
    q = np.random.default_rng(17); i0 = len(p.f)
    for x, z, h, a in ((-2.6, -.6, 9.6, .95), (2.6, -.5, 9.9, .95), (-3.6, .5, 6.2, .8), (3.5, .7, 7.3, .8), (-1.7, -1.9, 10.4, .9), (0, -2.1, 10.0, .95), (1.7, -1.9, 10.9, .9), (-4.4, -.8, 4.2, .8), (4.5, -.6, 4.9, .8), (-2.7, 1.6, 2.6, .7), (2.8, 1.8, 3.2, .7)):
        with p.at(x, -.6, z): kol(p, a, 0, h + .6, q)
    shade(p, i0, lambda P: 1 + (V3(1.25, .74, .48) - 1) * (np.exp(-(P[:, 0] / 2.6) ** 2) * .75 + .5 * np.clip(1 - P[:, 1] / 4, 0, 1))[:, None])
    S = bend((0, 9.3, -2.2), (0, 9.5, .3), (0, 8.2, .8), (0, -.1, 1.0), 24); t = np.linspace(0, 1, 24); g = lambda b, k: np.interp(b, t, [s[k] for s in S])
    p.skin(lambda a, b: ((2 * a - 1) * (1.5 + .15 * np.sin(b * 9) + .35 * b), g(b, 1), g(b, 2) + .30 * (1 - (2 * a - 1) ** 2) + .10 * np.sin(a * 11 + b * 3)), 4 if p.lo else 8, 7 if p.lo else 16, 'crust', lambda a, b: (.60 + b * .55, .08 + .84 * a), tint=1.12, flip=False, both=True)
    hot(p, lambda a, b: ((2 * a - 1) * (1.0 + .22 * np.sin(b * 6 + 1) + .3 * b) + .12 * np.sin(b * 11), g(b, 1), g(b, 2) + .16 + .34 * (1 - (2 * a - 1) ** 2) + .05 * np.sin(b * 17)), 6, 14, lambda a, b: 1.1 - .75 * np.abs(2 * a - 1) ** 1.6 - .12 * np.sin(b * 13) ** 2, flip=True)
    hot(p, lambda a, b: ((.75 + 2.0 * b * (1 + .16 * np.sin(a * TAU * 5))) * np.cos(a * TAU), .50 * (1 - b) ** 1.5 + .04, 1.2 + (.5 + 1.2 * b * (1 + .16 * np.sin(a * TAU * 5))) * np.sin(a * TAU)), 15, 4, lambda a, b: 1.1 - .35 * b, both=True)
@piece(ground=0, reach=1.2)
def dk_vent(p): # a little mouth that spits; r 2, y 2.6, fire at y 2.2
    i0 = len(p.f); sculpt(p, lambda X: smax(smin(cap(X, (0, -.4, 0), (.1, 2.1, 0), 1.9, .78), smin(cap(X, (1.0, 0, .9), (.5, 1.2, .5), .6, .3), cap(X, (-1.2, 0, .3), (-.6, 1.5, .2), .6, .34), .2), .3), -cap(X, (.1, 1.5, 0), (.1, 3.2, 0), .42, .62), .1) + wob(X, 4, .10), (-2.7, -.05, -2.4), (2.7, 3.2, 2.6), .17, 900, 'rock', 1.6, C(.9, .82, .86), .3); shade(p, i0, lambda P: 1 + (V3(1.25, .70, .45) - 1) * np.clip((P[:, 1] - 1.5) / 1.1, 0, 1)[:, None])
    hot(p, lambda a, b: (.1 + .62 * b * np.cos(a * TAU), 2.2 + 0 * a, .62 * b * np.sin(a * TAU)), 9, 2, both=True)
    R = lambda y: (1.9 - 1.12 * (y + .4) / 2.5) * 1.10 + .05; Y = lambda b: 2.42 * (1 - b) ** 1.15 # it creeps down the skin of the cone, in bends, and gets wider
    hot(p, lambda a, b: (.04 + R(Y(b)) * np.cos(1.62 + .22 * np.sin(b * 6.5) + (.10 + .14 * b) * (2 * a - 1)), Y(b) + .07 * (1 - (2 * a - 1) ** 2), R(Y(b)) * np.sin(1.62 + .22 * np.sin(b * 6.5) + (.10 + .14 * b) * (2 * a - 1))), 4, 9, lambda a, b: 1.1 - .5 * np.abs(2 * a - 1) - .35 * b, both=True); flame(p, .1, 2.1, 0, 1.3, .3)

# ------------------------------------------------------------------ 7  things around
@piece(ground=None, reach=1.2)
def dk_cage(p): # hangs from y 0, down to -6.4; r 1.2
    chain(p, (0, 0, 0), (0, -2.1, 0), .10, .6); n = 6 if p.lo else 10; p.lathe([(.08, -2.0), (.2, -2.1), (.16, -2.3), (.5, -2.42), (1.12, -2.9), (1.2, -3.02), (1.08, -3.1)], n, 'iron', b=0, soft=30, tint=1.25)
    for i in range(n): a = i * TAU / n; c, s = cos(a), sin(a); p.sweep([(c * 1.1, -3.0, s * 1.1), (c * 1.24, -4.2, s * 1.24), (c * 1.1, -5.6, s * 1.1)], [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)], 'iron', up=(c, 0, s), cap=False, tint=1.3); horn(p, [(c * 1.05, -5.7, s * 1.05), (c * 1.3, -5.95, s * 1.3), (c * 1.2, -6.4, s * 1.2)], .09, .01, 'iron', 5, 3, tint=1.3) if i % 2 == 0 else None
    for y, r in ((-4.2, 1.25), (-5.6, 1.14)): p.lathe([(r - .03, y + .1), (r + .07, y + .07), (r + .07, y - .07), (r - .03, y - .1)], n + 2, 'iron', b=0, soft=20, tint=1.35)
    p.lathe([(0, -5.55), (1.1, -5.58), (1.0, -5.8), (0, -5.95)], n, 'iron', b=0, soft=20)
    with p.at(.35, -5.2, .3, ry=.7, rx=.25, k=.45): sculpt(p, skullform, (-1.2, -1.2, -1.3), (1.2, 1.3, 1.6), .16, 360, 'bone', 1, 1.1, .2)
    [horn(p, [(-.7, -5.5, .2 * i), (-.1, -5.42, .1 + .25 * i), (.5, -5.5, -.4 + .3 * i)], .07, .05, 'bone', 5, 3) for i in range(2)]
@piece(ground=None, reach=1.2)
def dk_links(p): # six links as big as a man, hang from y 0 to -11.6; put them under each other
    for i in range(6):
        with p.at(0, -1.1 - 1.92 * i, 0, ry=PI / 2 * (i % 2) + .12 * i, rz=.04 * (-1) ** i): n = 5 if p.lo else 8; A = np.linspace(-PI / 2, PI / 2, n // 2 + 1); X = [(.52 * cos(a), .68 + .52 * sin(a), 0) for a in np.linspace(0, PI, n // 2 + 2)] + [(-.52 * cos(a), -.68 - .52 * sin(a), 0) for a in np.linspace(0, PI, n // 2 + 2)]; sg = 5 if p.lo else 8; p.sweep(X, [(.17 * cos(a), .17 * sin(a)) for a in np.arange(sg) * TAU / sg], 'iron', up=(0, 0, 1), closed=True, soft=70, tint=1.3 if i % 2 else 1.18)
@piece(ground=0, reach=1.8)
def dk_ribs(p): # the ribs of something that did not get out, z -5 .. 5, y 6.5
    S = [(.25 * sin(z * .7), .9 - .05 * (z / 2) ** 2, z) for z in np.linspace(-5.4, 5.4, 9)]; horn(p, S, .34, .24, 'bone', 7, 12, 9, tint=.95)
    for i, z in enumerate(np.linspace(-4.0, 4.0, 6)):
        k = 1 - .10 * abs(i - 2.2); 
        for s in (-1, 1): b = (i, s) in ((1, 1), (4, -1)); P = [(s * .2, .9, z), (s * 2.3 * k, 1.5, z + .1), (s * 3.0 * k, 3.6 * k, z + .3), (s * 2.2 * k, 5.6 * k, z + .6), (s * .7 * k, 6.5 * k, z + .9)]; horn(p, P[:3] if b else P, .30, .14 if b else .05, 'bone', 6, 7, tint=1.02 - .05 * (i % 2), flat=.7)
        if not p.lo: horn(p, [(.25 * sin(z * .7), 1.0, z), (0, 1.6, z - .15), (0, 2.0, z - .5)], .2, .04, 'bone', 5, 3)
def bigskull(X0):
    X = both(X0); d = ball(X, (0, 2.1, -.6), (1.35, 1.05, 1.5)); d = smin(d, cap(X, (0, 1.75, .6), (0, 1.0, 3.2), .85, .5), .4); d = smin(d, cap(X, (.35, 2.55, .75), (1.45, 2.4, .1), .28, .34), .2); d = smin(d, cap(X, (.95, 1.2, .9), (1.35, 1.5, -.4), .26, .3), .2); d = smax(d, -ball(X, (.82, 1.95, .85), (.46, .42, .6)), .1); d = smax(d, -cap(X, (.2, 1.35, 3.3), (.3, 1.65, 2.5), .20, .14), .06); d = smax(d, -cap(X, (0, .45, 1.0), (0, .35, 3.6), .5, .32), .15)
    return smax(d, .25 - X[..., 1] - .12 * X[..., 2], .06) + wob(X, 4, .025)
@piece(ground=0, reach=1.4)
def dk_skull(p): # the skull of a horned beast, x 9, z 6, y 5
    with p.at(0, -.1, 0, rx=.08, rz=.07):
        sculpt(p, bigskull, (-2.1, -.3, -2.4), (2.1, 3.6, 4.1), .12, 950, 'bone', 2.0, C(1.06, 1.0, .94), .34)
        for s in (-1, 1): e = 5 if s > 0 else 4; P = [(s * 1.1, 2.6, -.5), (s * 2.6, 3.0, -.7), (s * 4.0, 2.4, .1), (s * 4.7, 2.7, 1.6), (s * 4.3, 4.2, 2.4)][:e]; horn(p, P, .52, .04 if e > 4 else .2, 'bone', 9, 14, 9, tint=C(.80, .72, .74)); [horn(p, [(s * x, .85 - z * .03, z), (s * x * 1.02, .35, z + .06), (s * x * .95, .0, z)], .15, .03, 'bone', 6, 3) for x, z in ((.40, 3.0), (.50, 2.5), (.62, 2.0), (.74, 1.5), (.85, 1.05))]
@piece(ground=0, reach=1.8)
def dk_ram(p): # a ram that never reached the gate: x 5, z 11, y 5.4; one wheel lies beside it
    with p.at(0, .25, 0, rz=-.13, rx=.03):
        for s in (-1, 1):
            p.box((s * 1.7, 1.35, 0), (.42, .5, 8.6), 'oak', b=.05, grain=2, tint=1.05); 
            for z in (-3.6, 0, 3.6): beam(p, (s * 1.7, 1.4, z), (s * 1.2, 4.2, z), .32); beam(p, (s * 1.3, 4.1, z), (0, 5.5, z), .28)
            for j, z in enumerate((-2.9, 2.7)):
                if (s, j) == (1, 1): continue
                with p.at(s * 2.15, 1.1, z, ry=PI / 2): wheel(p, 1.35, .4, 6)
            for z0, z1 in ((-4.1, -1.4), (-1.3, 1.3)) + (((1.5, 3.9),) if s < 0 else ()): q = [(s * 1.75, 3.9, z0), (s * 1.75, 3.9, z1), (0, 5.75, z1), (0, 5.75, z0)]; [p.put('slate', q, [(s * .7 * g, .7 * g, 0)] * 4, uv('slate', [z0 / 5.2, z1 / 5.2, z1 / 5.2, z0 / 5.2], [1, 1, 0, 0]), (BASE if g > 0 else .45) * 1.1, [[0, 1, 2], [0, 2, 3]]) for g in (1, -1)]
        p.box((0, 5.75, 0), (.34, .3, 8.8), 'oak', b=.05, grain=2); [p.box((0, 1.35, z), (3.6, .4, .4), 'oak', b=.05, grain=0) for z in (-3.6, 0, 3.6)]
        with p.at(0, 2.7, .8, rx=PI / 2): p.lathe([(.35, 5.0), (.62, 4.6, 'iron'), (.62, 3.9, 'iron'), (.52, 3.8, 'oak'), (.52, -4.4, 'oak'), (.3, -4.7, 'oak')], 9, 'oak', b=0, soft=30, tint=1.08); [p.lathe([(.5, y + .16), (.60, y + .1), (.60, y - .1), (.5, y - .16)], 9, 'iron', b=0, tint=1.2) for y in (-3, 0, 2.4)]
        with p.at(0, 2.7, 5.4): sculpt(p, lambda X: smin(ball(both(X), (0, .15, 0), (.85, .85, .9)), cap(both(X), (0, -.1, .4), (0, -.3, 1.5), .62, .42), .3), (-1.1, -1.1, -1), (1.1, 1.2, 2.1), .13, 480, 'bronze', 1, 1.1, .2); [horn(p, [(s * .6, .5, .1), (s * 1.5, .8, .2), (s * 1.7, .2, .9), (s * 1.1, -.2, 1.3)], .3, .03, 'bronze', 7, 8, 5, tint=1.2) for s in (-1, 1)]
        for z in (-2.2, 3.0): [chain(p, (0, 5.5, z), (s * .5, 2.9, z), .06, .45) for s in (-1, 1)]
    with p.at(3.3, .22, 3.5, rx=PI / 2 - .10, ry=.0): wheel(p, 1.35, .4, 6, broken=.8)
    for z, s, l in ((-2, .2, 1.6), (2.2, -.3, 1.8), (3.6, .1, 1.5)): p.tube([(-1.6 + s, 2.9, z), (-2.6 + s, 4.6, z + .3)], .045, 'oak', 4) # arrows in its roof
@piece(ground=0, reach=1.2)
def dk_flag(p): # a standard that fell over, x 5, y 6: broken pole, torn cloth, a heap of stones and a helmet
    q = np.random.default_rng(6); [p.box((x, h / 2 - .06, z), (w, h, w * .9), 'plain', b=.08, faces='xXYzZ', tint=q.uniform(.92, 1.12)) for x, z, w, h in ((-1.6, 0, 1.2, .8), (-.7, .6, .9, .6), (-1.5, .95, .8, .45), (-2.4, .3, .7, .5), (-.9, -.7, 1.0, .5))]
    a, b = V3(-1.5, 0, .1), V3(1.9, 5.9, -.2); p.tube([a, a + (b - a) * .5, b], .12, 'oak', 7, tint=1.1); d = unit(b - a); horn(p, [b, b + d * .5, b + d * 1.2], .17, .01, 'iron', 6, 3, tint=1.3); m = a + (b - a) * .92; r = V3(1, -.04, .15); p.tube([m - r * 1.05, m + r * 1.45], .07, 'iron', 6, tint=1.2)
    n, k = (3, 4) if p.lo else (6, 9); p.skin(lambda u, v: (m[0] - .85 + 2.0 * u + .25 * v * v, m[1] - 3.9 * v * (1 - .22 * np.abs(np.sin(u * 8)) * (v > .92)) - .05 * u, m[2] + .14 + .30 * v * np.sin(v * 5 + u * 3) + .16 * np.sin(u * 7) * v), n, k, 'banner', lambda u, v: (u, v), tint=1.12, both=True)
    with p.at(.7, .0, 1.3, ry=.6, rz=.3): p.lathe([(0, 1.05), (.35, .95), (.55, .62), (.58, .2), (.66, .06), (.6, 0)], 9, 'iron', b=0, soft=40, tint=1.35); [horn(p, [(s * .5, .6, 0), (s * .95, .75, 0), (s * 1.0, 1.25, 0)], .14, .02, 'bone', 6, 4) for s in (-1, 1)]; pic(p, (0, .42, .60), (1, 0, 0), (0, 1, 0), .5, .14, 'dark')

# ------------------------------------------------------------------ 8  one small thing for every yard, by the first artist; foot y 0, about 3 x 2, looks to +z
@piece(ground=0, reach=1)
def dk_kennel(p): # dc1
    for s in (-1, 1): p.box((s * 1.15, .75, 0), (.4, 1.5, 2.0), 'plain', b=.07, faces='xXYzZ', tint=1.05)
    p.box((0, .8, -.9), (2.0, 1.6, .25), 'plain', b=.05, faces='zZ')
    for s in (-1, 1):
        with p.at(s * .72, 1.92, 0, rz=-s * .5): p.box((0, 0, 0), (1.75, .15, 2.4), 'oak', b=.04, grain=2, scale=1.3)
    with p.at(0, 1.6, 1.12): pic(p, (0, .02, 0), (1, 0, 0), (0, 1, 0), .8, .8, 'panel')
    for i in range(5): x = -.72 + i * .36; horn(p, [(x, 1.5 - abs(x) * .1, 1.0), (x, 1.2, 1.08), (x, .85, 1.0)], .08, .01, 'bone', 5, 3)
    chain(p, (1.3, .5, 1.05), (1.9, .06, 1.5), .05, .3); horn(p, [(.6, .08, 1.7), (.9, .12, 1.62), (1.2, .08, 1.72)], .08, .06, 'bone', 6, 3)
@piece(ground=0, reach=.9)
def dk_armoury(p): # dc2
    for s in (-1, 1): p.box((s * 1.35, 1.05, 0), (.18, 2.1, .3), 'oak', b=.04, grain=1); horn(p, [(s * 1.35, 2.05, 0), (s * 1.6, 2.2, 0), (s * 1.62, 2.55, 0)], .12, .01, 'bone', 6, 4)
    for y in (.45, 1.65): p.box((0, y, 0), (2.8, .16, .24), 'oak', b=.03)
    for i in range(6):
        x = -1.05 + i * .42; k = i % 3; h = 2.7 - .15 * (i % 2)
        if k == 0: pole(p, (x, .05, .2), (x, h, .16), .035, 'oak'); horn(p, [(x, h - .05, .16), (x, h + .25, .16), (x, h + .6, .16)], .11, .01, 'iron', 4, 3, tint=1.3)
        elif k == 1: p.box((x, 1.3, .2), (.16, 1.6, .04), 'iron', b=.015, faces='xXYyzZ', tint=1.3); p.box((x, .5, .2), (.46, .08, .09), 'bronze', b=.02); p.box((x, .3, .2), (.06, .36, .06), 'oak', b=0)
        else: pole(p, (x, .05, .2), (x, 2.2, .16), .04, 'oak'); [horn(p, [(x, 2.0, .16), (x + s * .22, 2.1, .16), (x + s * .36, 1.75, .16)], .13, .01, 'iron', 5, 4, tint=1.25) for s in (-1, 1)]
    with p.at(.2, .62, .55, rx=-.25): p.box((0, 0, 0), (.95, 1.15, .1), 'iron', b=.05, taper=(.35, 1), tint=1.1); pic(p, (0, .12, .06), (1, 0, 0), (0, 1, 0), .55, .55, 'panel', tint=C(1.2, 1, .8))
@piece(ground=0, reach=1, dark=.8)
def dk_chapel(p): # dc3: a shrine with a stone lord's face between candles
    p.box((0, .2, 0), (2.8, .4, 1.6), 'plain', b=.06, faces='xXYzZ', tint=1.1); p.box((0, .75, -.1), (1.8, .8, 1.0), 'plain', side='frieze', b=0, faces='xXYzZ', fit=2, tint=1.1); [shaft(p, s * 1.15, -.3, .17, .4, 2.6, (), 1.0) for s in (-1, 1)]
    with p.at(0, 1.2, -.42): niche(p, 1.3, 2.1, .4, 'lancet', .2)
    [wick(p, x, .32, h, .07, 1.15) for x, h in ((-.65, .4), (-.38, .25), (.4, .32), (.68, .5))]; p.box((0, 1.18, .3), (.5, .06, .3), 'cloth', b=.01)
@piece(ground=0, reach=1)
def dk_kitchen(p): # dc4: the imps cook
    p.lathe([(0, .05), (.85, .04, 'coals', {'flat': 1.8})], 9, 'coals', b=0); [p.box((cos(a) * .95, .14, sin(a) * .95), (.42, .3, .36), 'plain', b=.07) for a in np.arange(7) * TAU / 7]
    p.lathe([(0, 1.22), (.62, 1.22, 'pale', {'flat': 9}), (.78, 1.34, 'iron'), (.86, 1.28, 'iron'), (.74, 1.1, 'iron'), (.9, .75, 'iron'), (.62, .38, 'iron'), (0, .28, 'iron')], 12, 'iron', b=0, soft=45, tint=1.1)
    for a in np.arange(3) * TAU / 3 + .5: pole(p, (cos(a) * 1.35, 0, sin(a) * 1.35), (0, 2.8, 0), .055, 'oak')
    chain(p, (0, 2.7, 0), (0, 1.9, 0), .04, .3); p.sweep([(-.78, 1.25, 0), (-.5, 1.75, 0), (0, 1.95, 0), (.5, 1.75, 0), (.78, 1.25, 0)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'iron', up=(0, 0, 1)); pole(p, (.2, 1.1, .1), (.75, 2.0, .5), .04, 'bone')
    with p.at(1.9, 0, -.2): p.box((0, .7, 0), (1.0, .12, .8), 'oak', b=.03); [p.box((x, .33, z), (.12, .66, .12), 'oak', b=0) for x in (-.4, .4) for z in (-.3, .3)]; p.lathe([(0, .98), (.2, .96), (.24, .76)], 7, 'plain', b=0, tint=C(1.15, .72, .56)); horn(p, [(-.4, .8, .1), (-.1, .84, .25), (.05, .8, .3)], .06, .05, 'bone', 5, 3)
@piece(ground=0, reach=1)
def dk_bones(p): # dc6: the ribs of something very big, half in the ground, 5 wide, 3 high; stands over a corner
    for i in range(4):
        z = -1.2 + i * .75; h = 3.0 - .35 * abs(i - 1.2)
        for s in (-1, 1): horn(p, [(s * 1.7, -.1, z), (s * 2.1, h * .45, z + .05), (s * 1.5, h * .88, z + .1), (s * .35, h, z + .12)], .2, .06, 'bone', 7, 8, tint=.95) if not (i == 2 and s > 0) else horn(p, [(s * 1.7, -.1, z), (s * 2.1, h * .4, z + .05), (s * 1.95, h * .6, z + .1)], .2, .12, 'bone', 7, 5, tint=.95)
    for i in range(6): p.box((0, 2.78 + .12 * sin(i * .7), -1.5 + i * .55), (.42, .34, .4), 'bone', b=.1, tint=.95)

FINE = dict(dk_river=16, dk_volcano=16, dk_ash=8, dk_tribune=64, dk_foundry=64, dk_kiln=64, dk_thorn=64, dk_plinth=64, dk_fall=64, dk_ram=64, dk_ribs=64, dk_skull=64)   # points per metre: what is big or far needs less
def lean(name, d):
    g = FINE.get(name, 128)
    for k, v in d.items():
        if k == 'glow': v[3] = v[3] * np.maximum(1, (.92 if name in ('dk_volcano', 'dk_river') else .55) / np.maximum(.02, v[3].max(1, keepdims=True))) # fire stands in nobody's shadow
        v[0] = np.round(v[0] * g) / g; v[1] = np.round(unit(v[1]) * 6) / 6; v[2] = np.round(v[2] * [512, 512]) / [512, 512]; v[3] = np.round(v[3] * 8) / 8 if k != 'glow' else np.round(v[3] * 12) / 12
    return d
def make(name, l, rays): d = ordered(half(name, build(name, l, rays))); assert far(d) < 31.9, name + ': a step of 32 m or more'; return name, l, lean(name, d)
if __name__ == '__main__':
    import pickle, subprocess, tempfile
    A = sys.argv[1:]; opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else list(PIECES); rays = 14 if '--fast' in A else 32
    if opt('--part'): pickle.dump([make(n, l, rays) for n in only for l in ((False, True) if PIECES[n][2] else (False,))], open(opt('--part'), 'wb')); os._exit(0)
    k = min(int(opt('--jobs') or 4), len(only)); done = {}
    with tempfile.TemporaryDirectory() as t: # four builders side by side, each its own program (Blender does not like to be copied)
        run = [subprocess.Popen([sys.executable, __file__, '-', '--only', ','.join(only[i::k]), '--part', f'{t}/{i}'] + ['--fast'] * ('--fast' in A)) for i in range(k)]
        for i, r in enumerate(run): assert r.wait(300) == 0, 'a builder stopped'; done.update({(n, l): d for n, l, d in pickle.load(open(f'{t}/{i}', 'rb'))})
    items, tot = [], [0, 0]
    for name in only:
        for l in (False, True):
            d = done.get((name, l))
            if d is None: continue
            t = sum(len(v[4]) for v in d.values()); tot[l] += t; items.append((name + ('_lo' if l else ''), d)); a, b = np.min([v[0].min(0) for v in d.values()], 0), np.max([v[0].max(0) for v in d.values()], 0)
            print(f'{items[-1][0]:16s} tris {t:5d} {" ".join(sorted(d)):36s} x {a[0]:.1f} {b[0]:.1f} y {a[1]:.1f} {b[1]:.1f} z {a[2]:.1f} {b[2]:.1f}')
    if opt('--into'): new = {n for n, _ in items}; items = [q for q in unpack(opt('--into')) if q[0] not in new] + items
    G.unit = lambda a: a; d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
