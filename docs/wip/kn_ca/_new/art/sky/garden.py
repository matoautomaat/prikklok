"""CLOUD GARDEN - everything that was built: stones, bridges, gates, lanterns and machines, for web/sky/pieces.js.

    python garden.py <out.pack> [--only name,name] [--fast] [--blend file.blend]        (python with bpy; about 2 minutes)
Shapes: garden_kit.py. Picture: garden_tex.py. Each piece is a node with its name, one mesh, one part per material; name_lo = the light one.
Sizes and origins are the contract in pieces.js (PIECES): what you stand on is y = 0. Everything is our own drawing: the ginkgo leaf, the
three-curled cloud and the moon are the signs of the garden and come back everywhere.
"""
import sys, os, math, json, struct, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_kit import *
PI, TAU = math.pi, 2 * math.pi
PIECES = {}
def piece(ground=None, lo=True, remap=None, reach=.9, dark=1.0):
    def d(f): PIECES[f.__name__.rstrip('_')] = (f, dict(ground=ground, remap=remap, reach=reach, dark=dark), lo); return f
    return d
STONES = dict(wood='stone', metal='stone')                     # few small parts of another kind: draw them with the big one
arc = lambda r, a, b, n: [(r * math.sin(t), r * math.cos(t)) for t in np.linspace(a, b, n)]

# ------------------------------------------------------------------ parts that come back
def under(p, rx, rz, y, d, n=14, sq=1.0):
    """the broken rock under a floating stone"""
    r = p.r; n = 7 if p.lo else n; ph = r.uniform(0, 1, n) * .2
    def ring(f, h, q): a = (np.arange(n) + ph) / n * TAU; c, s = np.sin(a), np.cos(a); m = (np.abs(c) ** sq + np.abs(s) ** sq) ** (-1 / sq) if sq > 2 and f > .5 else 1; return np.stack([c * m * rx * f * q, y - h * d * (np.ones(n) if f > .9 else q ** .5 * r.uniform(.86, 1.14, n)), s * m * rz * f * q], 1)
    w = lambda a, b: r.uniform(a, b, n)                                            # steep sides and ledges in turn, like stone that broke off
    R = [ring(.985, 0, 1), ring(.90, .30, w(.86, 1.08)), ring(.66, .42, w(.84, 1.12)), ring(.56, .78, w(.75, 1.15)), ring(.30, .86, w(.7, 1.2)), ring(.20, 1.16, w(.6, 1.2))]
    if p.lo: R = [R[0], R[1], R[3]]
    tip = V3(r.uniform(-.1, .1) * rx, y - d * (1.32 if not p.lo else 1.2), r.uniform(-.1, .1) * rz)
    for j in range(len(R)):
        for i in range(n):
            a, b = R[j][i], R[j][(i + 1) % n]; q = [a, b, R[j + 1][(i + 1) % n], R[j + 1][i]] if j + 1 < len(R) else [a, b, tip]; q = np.array(q); g = np.cross(q[1] - q[0], q[2] - q[0]); m = V3(q[:, 0].mean(), -.12, q[:, 2].mean()); g = g if g @ m > 0 else -g
            u0 = i / n * TAU * rx / 5.12; du = np.linalg.norm(b - a) / 5.12; v = [0.02 + .16 * j, .30 + .16 * j]; t = np.array([.80, .77, .84]) * r.uniform(.9, 1.12)
            p.put('mossy' if j == 0 else 'stone', q, np.tile(g, (len(q), 1)), uv('mossy' if j == 0 else 'stone', [u0, u0 + du, u0 + du, u0][:len(q)], [v[0], v[0], v[1], v[1]][:len(q)]), t, [[0, 1, 2], [0, 2, 3]] if len(q) == 4 else [[0, 1, 2]])
def ringstones(p, r0, r1, y, n, tile='stone', d=.05, gap=.012, b=.018, ph=0., tint=(.93, 1.07), k=3, h=0.):
    """paving in a ring, stone by stone"""
    if p.lo: p.lathe([(r1, y - d), (r1, y), (r0, y), (r0, y - d)][::-1], 28 if r1 > 1.2 else 18, tile, b=0); return
    for i in range(n):
        a, c = ph + i / n * TAU, ph + (i + 1) / n * TAU; g0, g1 = gap / max(r0, .1), gap / r1; p.prism(arc(r1, a + g1, c - g1, k) + arc(r0, c - g0, a + g0, max(2, k - 1)), y - p.r.uniform(0, 1) * h, y - d, tile, b=b, tint=p.r.uniform(*tint) * np.array([1, 1, 1]))
def medal(p, r, y, tile='medal', seg=28, d=.04, turn=0): 
    with p.at(0, 0, 0, ry=turn): p.lathe([(0, y, tile), (r, y, tile, dict(flat=2 * r)), (r, y - d, 'stone')], seg, tile, b=.012)
def curl(p, x0, y0, L, r, turns=1.1, w=.10, th=.12, tile='stone', d=1, taper=.45, n=20, up=0., tint=1., soft=40):
    """a beam that ends in a curl (in the plane x, y); d = to which side"""
    n = max(5, n // 3) if p.lo else n; a = np.linspace(0, turns * TAU, n); q = r * (1 - .72 * np.linspace(0, 1, n)); X = np.r_[[(x0, y0)], np.c_[x0 + d * (L + q * np.sin(a)), y0 + r - q * np.cos(a)]] if up >= 0 else np.r_[[(x0, y0)], np.c_[x0 + d * (L + q * np.sin(a)), y0 - r + q * np.cos(a)]]
    s = np.r_[1, np.linspace(1, taper, n)]; p.sweep(np.c_[X, np.zeros(len(X))], [(-w / 2, -th / 2), (w / 2, -th / 2), (w / 2, th / 2), (-w / 2, th / 2)], tile, up=(0, 0, 1), scale=np.c_[s, np.full(len(s), 1.)], tint=tint, soft=soft)
def leafshape(s, n=25):
    E = []
    for t in np.linspace(-1, 1, n): g = t * 1.12; r = .98 + .05 * math.cos(t * 19) - .34 * math.exp(-(t / .09) ** 2) - .10 * abs(t) ** 6; E.append((s * math.sin(g) * r, s * (-.42 + math.cos(g) * r)))
    return [(-.035 * s, -.42 * s)] + E + [(.035 * s, -.42 * s), (.10 * s, -.80 * s), (.03 * s, -.83 * s)]
def goldleaf(p, x, y, z, s, d=.04, tile='gold', face=1):
    """a ginkgo leaf of gold, upright, looking to +z (face 1) or -z"""
    with p.at(x, y, z, ry=0 if face > 0 else PI, rx=PI / 2): p.prism([(a, -b) for a, b in leafshape(s, 11 if p.lo else 25)], d, 0, tile, b=.012 * s / .3, soft=70)
def knob(p, x, y, z, r, tile='bronze', seg=10, k=1.0):
    """gourd-shaped top of a post"""
    with p.at(x, y, z): p.lathe([(0, 2.5 * r * k), (.16 * r, 2.35 * r * k), (.30 * r, 1.95 * r * k), (.85 * r, 1.45 * r * k), (.92 * r, 1.05 * r * k), (.55 * r, .5 * r * k), (1.05 * r, .28 * r * k), (1.05 * r, 0), (.7 * r, -.06 * r)] if not p.lo else [(0, 2.4 * r * k), (.9 * r, 1.2 * r * k), (.8 * r, 0)], seg, tile, soft=50, b=.006)
def tassel(p, x, y, z, L=.34, r=.05, tint=1.):
    with p.at(x, y, z): p.lathe([(0, .02), (r * .55, 0), (r * .7, -.05 * L), (r * .35, -.12 * L), (r * .75, -.2 * L), (r * 1.25, -L), (0, -L * .98)], 7, 'lacquer', b=0, tint=tint)
def lantern(p, x, y, z, r=.24, h=.46, seg=14, tail=True):
    """a paper lantern that hangs from (x, y, z)"""
    with p.at(x, y, z):
        a = np.linspace(.32, PI - .32, 5 if p.lo else 8); R = r * (.42 + .58 * np.sin(a) ** .8); Y = -.10 - h / 2 + h / 2 * np.cos(a) / math.cos(.32); m = len(a)
        p.lathe([(R[i], Y[i], 'paper', dict(n=1, uvv=((i - 1) / (m - 1), i / (m - 1)))) for i in range(m)], seg, 'paper', b=0, soft=90, u0=0)
        for q, s in ((Y[0], 1), (Y[-1], -1)): p.lathe([(0, q + s * .055), (R[0] * .72, q + s * .055), (R[0] * 1.1, q + s * .02), (R[0] * 1.1, q - s * .012), (R[0] * .9, q - s * .02)][::s], 12, 'gold', b=0)
        p.tube([(0, 0, 0), (0, -.06, 0)], .012, 'rope', 5, cap=False)
        if tail: tassel(p, 0, Y[-1] - .05, 0, .30, .045)
def hiproof(p, hx, hz, rx, y0, y1, w=.27, L=.42, E=.22, nt=4, hb=.07, pw=1.7, ridge=.09, wood=True, rafters=0, curls=True, sof=.42, sides=(0, 1, 2, 3), trim='stone', drip=True):
    """a roof with four sides and corners that sweep up; rx = half the length of the ridge (0: a point)"""
    for s in sides:
        ax, az, r_ = (hx, hz, rx) if s % 2 == 0 else (hz, hx, 0 if rx == 0 else None)
        def S(x, t, ax=ax, az=az, s=s):
            if s % 2 == 0: c = np.clip((abs(x) - rx) / (ax - rx), 0, 1); q = (x + np.sign(x) * E * c ** 3 * t, az * t + E * c ** 3 * t)
            else: c = np.clip(abs(x) / ax, 0, 1); q = (x + np.sign(x) * E * c ** 3 * t, rx + (az - rx) * t + E * c ** 3 * t)
            y = y0 + (y1 - y0) * (1 - t) ** pw + L * c ** 3.2 * t ** 1.5; return (q[0], y, q[1])
        top = (lambda x, ax=ax: max(0., (abs(x) - rx) / (ax - rx))) if s % 2 == 0 else (lambda x, ax=ax: abs(x) / ax)
        n = int(round(2 * ax / w)); g = 2 * ax / n; cols = [-ax + (i + .5) * g for i in range(n)]
        with p.at(0, 0, 0, ry=s * PI / 2):
            p.tiles(S, cols, g, t0=lambda x: min(top(x), .97), nt=nt, hb=hb, drip=drip)
            if wood:
                lo_ = lambda u, v: (lambda x, t: tuple(np.array(S1(x, t)) - np.array([0, .10, 0]).reshape(3, *([1] * np.ndim(x)))))((u * 2 - 1) * ax * (1 - .0 * v), 1 - v * sof)
                def S1(x, t):
                    if s % 2 == 0: c = np.clip((np.abs(x) - rx) / (ax - rx), 0, 1); q0, q1 = x, az * t
                    else: c = np.clip(np.abs(x) / ax, 0, 1); q0, q1 = x, rx + (az - rx) * t
                    k = 1 - (1 - t) * (ax - (rx if s % 2 == 0 else 0)) / ax; return q0 * k + np.sign(x) * E * c ** 3 * t, y0 + (y1 - y0) * (1 - t) ** pw * .55 + L * c ** 3.2 * t ** 1.5, q1 + E * c ** 3 * t
                W_ = lambda u: np.interp(u, np.linspace(0, 1, 7), [0, .09, .19, .5, .81, .91, 1]) if p.lo else u
                p.skin(lambda u, v: lo_(W_(u), v), 6 if p.lo else 10, 1 if p.lo else 2, 'wood', lambda a, b: (a * 2 * ax / 5.12, .1 + b * .7), tint=.80, flip=True)
                xs = (W_(np.linspace(0, 1, 7)) * 2 - 1) * ax if p.lo else np.linspace(-ax, ax, 17); p.sweep([V3(*S(x, 1)) - V3(0, .055, .02) for x in xs], [(-.022, -.055), (.022, -.055), (.022, .045), (-.022, .045)][:4 if not p.lo else 3], 'lacquer', cap=False, shut=not p.lo)
                for x in (np.linspace(-ax * .92, ax * .92, rafters) if rafters and not p.lo else []): a, b = [V3(*[float(v) for v in S1(x, t)]) - V3(0, .145, 0) for t in (1 - sof * .8, .97)]; p.sweep([a, b], [(-.035, -.045), (.035, -.045), (.035, .03), (-.035, .03)], 'lacquer', tint=.92)
    if len(sides) < 4: return
    for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)):                              # the ridges down to the corners
        T = np.linspace(.0, 1, 4 if p.lo else 9); X = [(a * (rx + (hx - rx) * t + E * t ** 4), y0 + (y1 - y0) * (1 - t) ** pw + L * t ** 4.7 + hb * .8, b * (hz * t + E * t ** 4)) for t in T]; d = unit(V3(*X[-1]) - V3(*X[-2]))
        if not p.lo: X += [tuple(V3(*X[-1]) + d * q + V3(0, h, 0)) for q, h in ((.10, .02), (.19, .07), (.25, .15))]
        q = ridge; s = np.r_[np.ones(len(T)), [1, .8, .45]] if not p.lo else np.ones(len(T)); p.sweep(X, [(-q * .62, -q * .7), (q * .62, -q * .7), (q * .62, q * .35), (q * .30, q * .8), (-q * .30, q * .8), (-q * .62, q * .35)] if not p.lo else [(-q * .7, -q * .5), (q * .7, -q * .5), (0, q * .9)], trim, scale=s, tint=(.97, .99, .97))
    if rx > 0:
        q = ridge * 1.25; p.sweep([(-rx - .05, y1 + hb, 0), (0, y1 + hb - .02, 0), (rx + .05, y1 + hb, 0)], [(-q * .6, -q), (q * .6, -q), (q * .6, q * .6), (q * .3, q), (-q * .3, q), (-q * .6, q * .6)], trim)
        if curls:
            for d in (-1, 1): curl(p, d * (rx - .15), y1 + hb + q * .8, .12, q * 1.5, 1.05, q * .9, q * 1.1, trim, d)
def post(p, x, z, y0, y1, r=.13, tile='lacquer', seg=12, foot=True):
    with p.at(x, 0, z):
        if foot: p.lathe([(r * 1.2, y0 + .24), (r * 1.7, y0 + .20), (r * 1.8, y0 + .12), (r * 1.5, y0 + .05), (r * 1.9, y0)], seg, 'stone', b=.015)
        p.lathe([(r, y1), (r * 1.02, y0 + (y1 - y0) * .5), (r * 1.06, y0 + .20 if foot else y0)], seg, tile, soft=60, u0=x * .13)
        if not p.lo: p.lathe([(r * 1.12, y1 - .30), (r * 1.12, y1 - .16)], seg, 'gold'); p.lathe([(0, y1 - .16), (r * 1.12, y1 - .16)], seg, 'gold'); p.lathe([(r * 1.12, y1 - .30), (0, y1 - .30)], seg, 'gold')
def bracket(p, x, y, z, s, ry, tile='lacquer', w=.07):
    """a carved cloud in the corner between post and beam"""
    with p.at(x, y, z, ry=ry):
        curl(p, 0, -s, .02, s * .30, 1.0, w * 1.1, .05, tile, 1, .5, 16, up=1)
        if not p.lo: p.sweep([(0, -s * 1.0, 0), (s * .30, -s * .72, 0), (s * .55, -s * .34, 0), (s * 1.05, -.02, 0)], [(-w * .5, -.03), (w * .5, -.03), (w * .5, .03), (-w * .5, .03)], tile, up=(0, 0, 1))

# ------------------------------------------------------------------ to stand on
def platesides(p, hx, hz, y1, y0, inset, tile='frieze', per=1.25):
    for s in range(4):
        a, b = (hx, hz) if s % 2 == 0 else (hz, hx)
        with p.at(0, 0, 0, ry=s * PI / 2): p.box((0, (y1 + y0) / 2, b - inset - .05), (2 * (a - inset), y1 - y0, .1), tile, b=0, n=(1 if p.lo else 4, 1, 1), faces='Z', fit=max(1, round(2 * a / per)))
@piece()
def slab(p):
    f, W2 = .34, 1.2
    for s in range(4):                                                            # four long stones round the middle, each pushes the next
        with p.at(0, 0, 0, ry=s * PI / 2): p.box((-f / 2, -.09, W2 - f / 2), (2 * W2 - f, .18, f), 'stone', b=.035, n=(6, 1, 1), wear=.32, tint=p.r.uniform(.95, 1.05), grain=0)
    p.box((0, -.10, 0), (2 * (W2 - f) - .03, .17, 2 * (W2 - f) - .03), 'medal', b=.02, faces='Y', tint=1.02)
    p.box((0, -.10, 0), (2 * W2 - .2, .15, 2 * W2 - .2), 'stone', b=0, faces='xXzZ', tint=.6)
    platesides(p, 1.2, 1.2, -.17, -.39, .07); p.box((0, -.435, 0), (2.36, .13, 2.36), 'mossy', b=.03, n=(5, 1, 5), wear=.35, top=True, faces='xXzZY'); p.box((0, -.49, 0), (2.33, .02, 2.33), 'stone', b=0, faces='y'); under(p, 1.13, 1.13, -.49, .42, 16, 6)
@piece()
def slab_l(p):
    f, W2, q = .46, 2.2, 1.74
    for s in range(4):
        with p.at(0, 0, 0, ry=s * PI / 2):
            for x0, x1 in ((-q + .01, -.02), (.02, q - .01)): p.box(((x0 + x1) / 2, -.11, W2 - f / 2), (x1 - x0, .22, f), 'stone', b=.035, n=(5, 1, 1), wear=.32, tint=p.r.uniform(.94, 1.05), grain=0)
            p.box((q + f / 2, -.11, q + f / 2), (f - .01, .22, f - .01), 'ginkgo', b=.03, side='stone', n=(2, 1, 2), wear=.25, tint=1.02)
    R = 1.17; o = [(R * math.sin(a), R * math.cos(a)) for a in (np.arange(8) + .5) * TAU / 8]
    if p.lo: p.box((0, -.10, 0), (2 * q, .18, 2 * q), 'stone', faces='Y'); medal(p, R, .0)
    else:
        with p.at(): p.prism(o, -.002, -.08, 'medal', 'stone', flat=(0, 0, 2 * R * .955), b=.018)
        ring = [(q * a, q * b) for a, b in ((.414, 1), (1, .414), (1, -.414), (.414, -1), (-.414, -1), (-1, -.414), (-1, .414), (-.414, 1))]; cor = {0: (q, q), 2: (q, -q), 4: (-q, -q), 6: (-q, q)}; g = .016
        for i in range(8):
            a, b = o[i], o[(i + 1) % 8]; a, b = np.array(a) * 1.025, np.array(b) * 1.025; c, d = np.array(ring[i]) * .992, np.array(ring[(i + 1) % 8]) * .992
            if i in cor: k = np.array(cor[i]) * .992; pts = [a, c, k, d, b]
            else: pts = [a, c, d, b]
            m = np.mean(pts, 0); p.prism([m + (np.array(x) - m) * (1 - g / max(.3, np.linalg.norm(np.array(x) - m))) for x in pts], -.004 - p.r.uniform(0, .012), -.09, 'stone', b=.02, tint=p.r.uniform(.92, 1.06))
    p.box((0, -.14, 0), (2 * W2 - .25, .10, 2 * W2 - .25), 'stone', b=0, faces='xXzZY', tint=.55)
    platesides(p, 2.2, 2.2, -.21, -.46, .08, per=1.45); p.box((0, -.52, 0), (4.34, .16, 4.34), 'mossy', b=.035, n=(7, 1, 7), wear=.35, top=True, faces='xXzZY'); p.box((0, -.59, 0), (4.3, .02, 4.3), 'stone', b=0, faces='y'); under(p, 2.08, 2.08, -.59, .75, 20, 6)
@piece()
def plinth(p):
    ringstones(p, .93, 1.4, 0, 9, d=.16, b=.03, k=4); medal(p, .915, -.006); s = 28
    p.lathe([(1.30, -.12), (1.31, -.20, 'stone'), (1.24, -.26), (1.24, -.72, 'frieze', dict(n=6)), (1.30, -.76), (1.38, -.98, 'petals', dict(n=16)), (1.38, -1.1, 'mossy', dict(v=.02))], s, b=.02); under(p, 1.36, 1.36, -1.09, .55, 13)
@piece()
def drum(p):
    ringstones(p, 1.62, 2.2, 0, 13, d=.15, b=.03, k=3); p.lathe([(1.22, -.02), (1.60, -.02, 'frieze', dict(n=7, uvv=(1, 0)))], 32); p.lathe([(1.19, -.05), (1.19, .0), (1.24, .0), (1.24, -.05)], 32, b=.012); medal(p, 1.18, -.012); s = 32
    p.lathe([(2.08, -.12), (2.10, -.18), (2.03, -.23), (2.03, -.50, 'fret', dict(n=24)), (2.09, -.54), (2.18, -.70, 'petals', dict(n=26)), (2.18, -.8, 'mossy', dict(v=.02))], s, b=.02); under(p, 2.14, 2.14, -.79, .8, 15)
@piece()
def pillar(p):
    ringstones(p, .42, .8, 0, 6, d=.17, b=.03, k=4); medal(p, .405, -.006, 'ginkgo', 20); s = 22
    p.lathe([(.76, -.14), (.76, -.20), (.70, -.24), (.70, -.52, 'petals', dict(n=10, uvv=(1, 0))), (.60, -.56), (.64, -.62), (.64, -.68), (.60, -.72), (.61, -1.05, 'frieze', dict(n=3)), (.64, -1.09), (.64, -1.14), (.62, -1.18)], s, b=.02)
    ys = [-1.18, -2.02, -2.06, -2.90, -2.94, -3.80] if not p.lo else [-1.18, -3.8]; r = p.r
    for i in range(0, len(ys) - 1, 2):
        with p.at(r.uniform(-.012, .012), 0, r.uniform(-.012, .012), ry=r.uniform(0, 6)): p.lathe([(.55, ys[i]), (.635, ys[i]), (.645, ys[i + 1]), (.55, ys[i + 1])], s, b=.03, tint=r.uniform(.94, 1.04))
    p.lathe([(.65, -3.80), (.68, -3.86), (.68, -3.92), (.65, -3.96), (.655, -4.28, 'frieze', dict(n=3)), (.69, -4.32), (.79, -4.62, 'petals', dict(n=10)), (.79, -4.70), (.72, -4.73), (.80, -4.80), (.80, -5.0, 'mossy', dict(v=.02))], s, b=.02)
def planks(p, hx, z0, z1, n, y=0., th=.09, jit=.03, yf=None, tile='plank', over=0., cut=3):
    """boards across the way"""
    n = n if not p.lo else (n + 1) // 2
    w = (z1 - z0) / n
    for i in range(n):
        z = z0 + (i + .5) * w; r = p.r; a = (yf(z - w / 2) - yf(z + w / 2)) / w if yf else 0; y_ = yf(z) if yf else 0
        with p.at(r.uniform(-1, 1) * jit * .5, y + y_, z, rx=math.atan(a) + r.normal(0, .006), ry=r.normal(0, .004)): p.box((0, -th / 2, 0), (2 * (hx + over) + r.uniform(-1, 1) * jit, th, w - .022), tile, b=.014, n=(cut, 1, 1), wear=.25, grain=0, faces='xXYzZ' if not p.lo else 'Y', tint=r.uniform(.86, 1.08) * np.array([1, r.uniform(.97, 1.01), r.uniform(.94, 1.02)]))
def nails(p, xs, zs, y=.004):
    if p.lo: return
    for x in xs:
        for z in zs: p.put('bronze', [(x + .022 * math.sin(a), y + .0, z + .022 * math.cos(a)) for a in np.arange(5) * TAU / 5] + [(x, y + .012, z)], [(math.sin(a), 1, math.cos(a)) for a in np.arange(5) * TAU / 5] + [(0, 1, 0)], uv('bronze', [.1] * 6, [.3] * 6), .75, [[i, (i + 1) % 5, 5] for i in range(5)], 'wood')
@piece(remap=dict(stone='wood', metal='wood'))
def deck(p):
    if p.lo: p.box((0, -.05, 0), (5, .08, 4), 'wood', b=0, grain=0)
    planks(p, 2.5, -2, 2, 14); nails(p, (-2.2, 2.2), [-2 + (i + .5) * 4 / 14 for i in range(14)])
    for x in (-2.2, 2.2): p.box((x, -.21, 0), (.20, .25, 3.9), 'wood', b=.025, grain=2)
    if not p.lo:
        p.box((0, -.19, 0), (.18, .2, 3.8), 'wood', b=.02, grain=2)
        for z in (-1.7, 1.7): p.box((0, -.27, z), (4.9, .16, .18), 'wood', b=.02, grain=0)
    for x in (-2.2, 2.2):
        for z in (-1.7, 1.7):
            with p.at(x, 0, z): p.lathe([(.15, -.12), (.15, -.5), (.13, -.9), (0, -.92)], 9, 'wood', u0=x); p.lathe([(.172, -.40), (.18, -.44), (.18, -.52), (.17, -.56)], 9, 'rope') if not p.lo else None
@piece(remap=dict(stone='wood', metal='wood'))
def walk(p):
    if p.lo: p.box((0, -.05, 0), (2.44, .08, 6), 'wood', b=0, grain=0)
    planks(p, 1.22, -3, 3, 20); nails(p, (-1.0, 1.0), [-3 + (i + .5) * .3 for i in range(20)])
    for x in (-1.22, 1.22): p.box((x, -.155, 0), (.17, .40, 6), 'lacquer', b=.03, grain=2, n=(1, 1, 3)); p.box((x + math.copysign(.075, x), -.155, 0), (.03, .20, 5.99), 'lacgold', b=.0, faces='xX', fit=7) if not p.lo else None
    for x in (-.45, .45): p.box((x, -.22, 0), (.16, .26, 5.98), 'wood', b=.02, grain=2)
    if not p.lo:
        for x in (-1.22, 1.22):
            for z in (-2.92, 2.92): p.box((x, -.16, z), (.20, .42, .14), 'bronze', b=.02)
        for z in (-2, 0, 2): p.box((0, -.30, z), (2.4, .14, .16), 'wood', b=.02, grain=0)
ARC = [0, .67, 1.07, 1.2, 1.07, .67, 0]
fz = lambda z: float(np.interp(z, [-6, -4, -2, 0, 2, 4, 6], ARC))
@piece(remap=dict(stone='wood', metal='wood'))
def bridge(p):
    fs = lambda z: 1.2 * (1 - (z / 6) ** 2) if abs(z) < 6 else 0.
    if p.lo: p.sweep([(0, fz(z) - .06, z) for z in np.linspace(-6, 6, 7)], [(-1.3, -.045), (1.3, -.045), (1.3, .045), (-1.3, .045)], 'wood')
    planks(p, 1.3, -6, 6, 40, yf=fz, cut=1)
    Z = np.linspace(-6, 6, 7 if p.lo else 19)
    for x in (-1.36, 1.36):
        p.sweep([(x, fs(z) - .10, z) for z in Z], [(-.07, -.19), (.07, -.19), (.07, .17), (-.07, .17)], 'lacquer', soft=30)
        p.sweep([(x, fs(z) + .90, z) for z in Z], [(-.07, -.035), (.07, -.035), (.075, .02), (.03, .055), (-.03, .055), (-.075, .02)], 'lacquer', tint=1.05); p.sweep([(x, fs(z) + .34, z) for z in Z], [(-.035, -.035), (.035, -.035), (.035, .035), (-.035, .035)], 'lacquer', tint=.95)
        if not p.lo: p.sweep([(x + math.copysign(.078, x), fs(z) - .10, z) for z in Z], [(0, -.11), (0, .11)], 'lacgold', cap=False, shut=False, fit=14); p.sweep([(x + math.copysign(.076, x), fs(z) - .10, z) for z in Z], [(0, .11), (0, -.11)], 'lacgold', cap=False, shut=False, fit=14)
        N = 9
        for i in range(N):
            z = -6 + 12 * i / (N - 1); y = fs(z)
            with p.at(x, y, z): p.box((0, .48, 0), (.15, 1.12, .15), 'lacquer', b=.02, grain=1); p.box((0, .06, 0), (.19, .12, .19), 'bronze', b=0, faces='xXzZY') if not p.lo else None; knob(p, 0, 1.05, 0, .075, 'gold', 7)
            if i < N - 1 and not p.lo:
                for k in (1 / 3, 2 / 3): zz = z + 1.5 * k; p.box((x, fs(zz) + .13, zz), (.05, .42, .05), 'lacquer', b=0, faces='xXzZ')
                zz = z + .75; y = fs(zz) + .62                                      # a moon between two clouds in every field
                with p.at(x, y, zz, rx=math.atan(-(fs(zz + .1) - fs(zz - .1)) / .2)):
                    p.sweep([(0, .17 * math.sin(a), .17 * math.cos(a)) for a in np.arange(12) * TAU / 12], [(-.022, -.022), (.022, -.022), (.022, .022), (-.022, .022)], 'lacquer', up=(1, 0, 0), closed=True)
                    for d in (-1, 1): p.sweep([(0, 0, d * .19), (0, .05, d * .40), (0, -.02, d * .68)], [(-.018, -.022), (.018, -.022), (.018, .022), (-.018, .022)], 'lacquer', up=(1, 0, 0), cap=False)
    for x in (-.85, .85): p.sweep([(x, fs(z) - .27 - .28 * (abs(z) / 6) ** 2, z) for z in Z], [(-.12, -.17), (.12, -.17), (.12, .17), (-.12, .17)], 'wood')
    if not p.lo:
        for z in np.linspace(-5, 5, 6): p.box((0, fs(z) - .24, z), (2.7, .15, .17), 'wood', b=.02, grain=0)
@piece(ground=-2.02)
def stairs(p):
    n = 20; k = 2 / n; d = 6 / n                                                    # you walk over a slope: half of every step lies under it, half above
    for i in range(n):
        y, z = -(i + .4) * k, -3 + (i + .5) * d; cut = [-2, *np.sort(p.r.uniform(-1.2, 1.2, 1) if i % 2 else p.r.uniform(-1.4, 1.4, 2) * [1, 1]), 2] if not p.lo else [-2, 2]
        for a, b in zip(cut[:-1], cut[1:]):
            if b - a < .15: continue
            p.box(((a + b) / 2, y - k / 2 - .06, z), (b - a - .012, k + .12, d + .03), 'stone', b=.022 if not p.lo else 0, n=(max(1, int((b - a) / .7)) if not p.lo else 1, 1, 1), wear=.35, grain=0, faces='xXYZ' if not p.lo else 'YZ', tint=p.r.uniform(.91, 1.06))
    for s in (-1, 1):                                                              # the side walls, with a drum at the foot
        x = s * 2.17; p.sweep([(x, -1.86 + 2.02 * t, 3 - 6 * t) for t in np.linspace(0, 1, 2 if p.lo else 8)], [(-.17, -.10), (.17, -.10), (.17, .06), (.10, .10), (-.10, .10), (-.17, .06)], 'stone')
        o = [(-3.0, .1), (3.0, -1.9), (3.0, -2.35), (-3.0, -2.35)]
        for q in (-.13, .13): Q = np.array([(x + q, b, a) for a, b in o]); p.put('mossy', Q, np.tile([math.copysign(1, q), 0, 0], (4, 1)), uv('mossy', Q[:, 2] / 5.12, np.clip((Q[:, 1] * -1 + .1 - (Q[:, 2] + 3) / 3) * .45, 0, 1)), BASE, [[0, 1, 2], [0, 2, 3]])
        with p.at(x, -1.72, 3.22, rz=PI / 2): p.lathe([(0, .16), (.10, .16), (.12, .13), (.30, .13), (.34, .09), (.34, -.09), (.30, -.13), (.12, -.13), (.10, -.16), (0, -.16)], 18, b=.02)
        p.box((x, -2.06, 3.2), (.44, .14, .8), 'stone', b=.03); p.box((x, .16, -3.02), (.40, .36, .40), 'stone', b=.03, wear=.2); knob(p, x, .34, -3.02, .11, 'stone', 12)
@piece(remap=dict(wood='roof', stone='roof'))
def roof(p):
    # flat top of tile rows that run down both long sides; the eaves drop outside the box
    hx, hz, o = 3.0, 2.0, .46
    for s in (0, 1, 2, 3):
        ax, az = (hx, hz) if s % 2 == 0 else (hz, hx)
        def S(x, t, ax=ax, az=az):
            c = max(0, (abs(x) - ax + .9) / (.9 + o)) ; z = (az - (0 if s % 2 else az)) + ((az + o - (az - (0 if s % 2 else az))) * t); e = max(0, z - az) / o; k = min(1, (abs(x)) / (ax + o)); return (x, -.012 - .30 * e ** 1.6 + .20 * c ** 3 * e, z)
        n = int(round(2 * (ax + (o if s % 2 == 0 else -.1)) / .27)); g = 2 * (ax + (o if s % 2 == 0 else -.1)) / n; cols = [-(ax + (o if s % 2 == 0 else -.1)) + (i + .5) * g for i in range(n)]
        with p.at(0, 0, 0, ry=s * PI / 2):
            if s % 2 == 0 and p.lo:
                p.tiles(S, [-hx + (i + .5) * .25 for i in range(24)], .25, nt=5)
                for q in (-1, 1): p.tiles(S, [q * (hx + .18)], .36, t0=lambda x: (hz + max(0, min(o, abs(x) - hx))) / (hz + o), nt=2)
            elif s % 2 == 0: p.tiles(S, cols, g, t0=lambda x: 0. if abs(x) < hx - .1 else (hz + min(o, abs(x) - hx)) / (hz + o), nt=5, hb=.055, unit_=.36)
            else: p.tiles(S, cols, g, nt=2, hb=.055)
            p.sweep([V3(*S(x, 1)) - V3(0, .06, .03) for x in np.linspace(-ax - o * .8, ax + o * .8, 3 if p.lo else 13)], [(-.025, -.06), (.025, -.06), (.025, .05), (-.025, .05)], 'lacquer', cap=False)
    q = .07; X = lambda y, a: [(-hx - a, y, 0), (hx + a, y, 0)]; p.sweep([(-hx + .02, -.03, 0), (hx - .02, -.03, 0)], [(-.12, -.05), (.12, -.05), (.12, .035), (.05, .065), (-.05, .065), (-.12, .035)], 'tile')
    for s in (-1, 1): p.sweep([(s * (hx - .06), -.03, z) for z in (-hz, 0, hz)], [(-.09, -.05), (.09, -.05), (.09, .04), (.04, .065), (-.04, .065), (-.09, .04)], 'tile')
    for a in (-1, 1):
        for b in (-1, 1):
            T = np.linspace(0, 1, 4 if p.lo else 7); X = [(a * (hx - .1 + (o + .14) * t), .02 - .30 * max(0, t * 1.15 - .15) ** 1.6 + .32 * t ** 3.2, b * (hz - .1 + (o + .14) * t)) for t in T]; X += [(a * (hx + o + .10), .16, b * (hz + o + .10)), (a * (hx + o + .14), .27, b * (hz + o + .14))]; p.sweep(X, [(-.055, -.06), (.055, -.06), (.055, .035), (.025, .07), (-.025, .07), (-.055, .035)], 'stone', scale=np.r_[np.ones(len(T)), .75, .4])
    p.box((0, -.42, 0), (6.1, .30, 4.1), 'beam', b=0, faces='xXzZ', fit=(9, 6)); p.box((0, -.585, 0), (6.2, .05, 4.2), 'lacquer', b=.0, tint=.8)
    for s in range(4):
        ax, az = (hx, hz) if s % 2 == 0 else (hz, hx)
        with p.at(0, 0, 0, ry=s * PI / 2):
            for x in np.linspace(-ax, ax, int(ax * 5) + 1) if not p.lo else []: p.sweep([(x, -.20, az), (x, -.30, az + o * .82)], [(-.035, -.04), (.035, -.04), (.035, .03), (-.035, .03)], 'lacquer')
def gearwheel(p, rt, rr, n, h, ri, spokes, face_r):
    a = TAU / n; O = []
    for i in range(n):
        for t, r in ((-.27, rr), (-.17, rt), (.17, rt), (.27, rr)): O.append((r * math.sin((i + t) * a), r * math.cos((i + t) * a)))
    p.prism(O, -.03, -h + .06, 'bronze', b=.03, bottom=True, soft=20); s = n * 4
    p.lathe([(ri, -.06), (ri, 0), (rr - .10, 0), (rr - .10, -.06)], s // 2, 'bronze', b=.02); p.lathe([(ri + .07, .004), (rr - .17, .004, 'engr', dict(n=n, uvv=(1, 0)))], s // 2)
    ringstones(p, face_r + .10, ri - .03, -.004, spokes, 'jade', d=.05, gap=.055, b=.025, k=5, tint=(.92, 1.08))
    p.lathe([(0, .0), (face_r, 0, 'face', dict(flat=2 * face_r)), (face_r, -.06)], 24, 'bronze', b=.015)
    for i in range(0 if p.lo else n):
        with p.at((rt + rr) / 2 * math.sin(i * a), -.03, (rt + rr) / 2 * math.cos(i * a)): p.lathe([(0, .045), (.05, .038), (.08, .0)], 7, 'gold', b=0, soft=80)
    p.lathe([(ri, -h + .08), (ri, -h), (rr - .15, -h), (rr - .15, -h + .08)][::-1], s // 2, 'bronze', b=.02); p.lathe([(.62, -h + .05), (.62, -h - .18), (.42, -h - .24), (.42, -h - .95), (0, -h - .95)], 14, 'bronze', b=.03)
@piece(remap=dict(roof='metal'))
def gear(p): gearwheel(p, 2.6, 2.17, 12, .6, 1.72, 6, .74)
@piece(remap=dict(roof='metal'))
def gear_l(p): gearwheel(p, 4.2, 3.77, 20, .7, 3.2, 8, 1.35)
@piece()
def lily(p):
    n, R, s0 = (42 if not p.lo else 16), 1.5, .075; rg = np.array([0, .10, .35, .62, .84, .94, 1.0]) if not p.lo else np.array([0, .4, .9, 1.0]); A = s0 + np.linspace(0, TAU - 2 * s0, n + 1)
    def P(q, a, d=0.): f = 1 + .045 * np.sin(a * 7) * q ** 6; e = np.clip((q - .80) / .20, 0, 1); y = -.050 * (1 - q ** 1.5) + e ** 1.5 * (.10 + .055 * np.sin(a * 7 + 1)) - .02 - d * (1.05 - q * .80); return np.stack([np.sin(a) * R * q * f, y, np.cos(a) * R * q * f], -1)
    for d, sg in ((0, 1), (.16, -1)):
        X = np.stack([P(q, A, d) for q in rg]); m = n + 1; e = [np.stack([P(q, A + .01, d) - P(q, A - .01, d) for q in np.maximum(rg, .02)]), np.stack([P(min(1, q + .01), A, d) - P(max(0, q - .01), A, d) for q in rg])]; N = np.cross(e[1], e[0]); N = N * np.sign(N[..., 1:2]) * sg; U = np.stack([uv('lily', .5 + .49 * np.sin(A) * q, .5 + .49 * np.cos(A) * q) for q in rg]); I = np.arange(len(rg) * m).reshape(len(rg), m)
        p.put('lily', X.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), (1.0 if sg > 0 else .62) * np.ones((X.size // 3, 3)), np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]))
    a, b = P(1, A), P(1, A, .16); m = n + 1; i = np.arange(n); nn = np.stack([np.sin(A), 0 * A, np.cos(A)], 1); p.put('lily', np.r_[a, b], np.r_[nn, nn], uv('lily', np.r_[.5 + .47 * np.sin(A), .5 + .47 * np.sin(A)], np.r_[.5 + .47 * np.cos(A), .5 + .47 * np.cos(A)]), 1.0, np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)]))
    for a_ in (s0, TAU - s0): q = np.array([P(t, a_, d) for d in (0, .16) for t in (0, .5, 1)]); p.put('lily', q, np.tile([math.cos(a_) * (-1 if a_ < 1 else 1), 0, 0], (6, 1)), uv('lily', [.5, .5, .5] * 2, [.5, .3, .1] * 2), .8, [[0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4]])
    p.tube([(0, -.15, 0), (.10, -.6, .05), (.02, -1.3, -.05)], .075, 'lily', 7, cap=False, tint=.8)
@piece(ground=-.92)
def drumskin(p):
    s = 30; p.lathe([(0, 0), (1.36, 0, 'skin', dict(flat=2.9)), (1.44, -.03, 'skin', dict(flat=3.4)), (1.45, -.15, 'plank')], s, 'plank', b=.02, soft=50)
    p.lathe([(1.44, -.14), (1.49, -.15), (1.49, -.20), (1.45, -.21), (1.50, -.32), (1.50, -.33), (1.50, -.57, 'lacgold', dict(n=14)), (1.50, -.58), (1.45, -.69), (1.49, -.70), (1.49, -.75), (1.42, -.76)], s, 'lacquer', b=.015); p.lathe([(1.42, -.75), (1.42, -.86, 'plank'), (1.30, -.9, 'plank')], s, 'plank')
    if not p.lo:
        for y in (-.085, -.81):
            for i in range(20):
                a = i / 20 * TAU
                with p.at(1.44 * math.sin(a), y, 1.44 * math.cos(a), ry=a, rx=PI / 2): p.lathe([(0, .035), (.025, .028), (.04, 0)], 6, 'gold', b=0, soft=90)
        for i in range(3):
            a = (i + .5) / 3 * TAU
            with p.at(1.50 * math.sin(a), -.45, 1.50 * math.cos(a), ry=a): p.sweep([(.085 * math.sin(t), -.07 + .085 * math.cos(t), .05) for t in np.arange(10) * TAU / 10], [(.02 * math.cos(t), .02 * math.sin(t)) for t in np.arange(5) * TAU / 5], 'gold', up=(0, 0, 1), closed=True); knob(p, 0, .0, .02, .035, 'gold', 6)
@piece()
def ledge(p):
    cut = [-1.6, -.62, .55, 1.6] if not p.lo else [-1.6, 1.6]
    for a, b in zip(cut[:-1], cut[1:]): p.box(((a + b) / 2, -.11, 0), (b - a - .014, .22, 1.8), 'stone', b=.035, n=(3, 1, 4), wear=.35, grain=0, tint=p.r.uniform(.94, 1.05))
    p.box((0, -.30, -.04), (3.06, .19, 1.66), 'frieze', b=0, n=(4, 1, 2) if not p.lo else 1, faces='xXzZ', fit=(3, 2)); p.box((0, -.44, -.04), (3.14, .12, 1.72), 'mossy', b=.03, n=(5, 1, 3), wear=.3, top=True)
    for x in (-1.05, 1.05):
        with p.at(x, -.50, -.85, ry=-PI / 2): p.sweep([(0, -.62, 0), (.30, -.52, 0), (.72, -.22, 0), (1.05, -.06, 0)], [(-.13, -.10), (.13, -.10), (.13, .10), (-.13, .10)], 'stone', up=(0, 0, 1)); curl(p, .0, -.62, .02, .17, .95, .24, .10, 'stone', 1, .5, 14); p.box((.05, -.33, 0), (.14, .7, .30), 'stone', b=.02)
def lightstone(p, y, r=.42):
    """a teal stone in a bronze bowl that carries a platform"""
    with p.at(0, y, 0):
        p.lathe([(r * 1.5, .0), (r * 1.55, -.07), (r * 1.25, -.16), (r * .95, -.20)], 18, 'bronze', b=.02); p.lathe([(r * .92, -.10), (r * .98, -.24), (r * .62, -.48), (0, -.62)], 9, 'teal', b=0, soft=20)
        for i in range(4):
            a = i / 4 * TAU + PI / 4
            with p.at(0, 0, 0, ry=a): p.sweep([(r * 1.4, -.10, 0), (r * 1.25, -.34, 0), (r * .75, -.60, 0), (r * .30, -.72, 0)], [(-.045, -.025), (.045, -.025), (.045, .025), (-.045, .025)], 'bronze', up=(0, 0, 1), scale=[1, 1, .8, .4])
@piece(remap=dict(stone='wood'))
def raft(p):
    if p.lo: p.box((0, -.06, 0), (2.7, .1, 2.7), 'wood', b=0, grain=0)
    planks(p, 1.36, -1.36, 1.36, 10); nails(p, (-1.15, 1.15), [-1.36 + (i + .5) * .272 for i in range(10)])
    for s in range(4):
        with p.at(0, 0, 0, ry=s * PI / 2): p.box((0, -.14, 1.48), (2.72, .28, .24), 'lacquer', b=.03, grain=0, n=(3, 1, 1)); p.box((0, -.15, 1.605), (2.7, .16, .02), 'lacgold', b=0, faces='Z', fit=5); p.box((1.48, -.15, 1.48), (.27, .34, .27), 'bronze', b=.03, n=1)
    for x in (-.7, .7): p.box((x, -.32, 0), (.2, .24, 2.8), 'wood', b=.02, grain=2)
    for z in (-.7, .7): p.box((0, -.36, z), (2.8, .2, .18), 'wood', b=.02, grain=0) if not p.lo else None
    lightstone(p, -.44, .40)
@piece(remap=dict(stone='wood', metal='wood'))
def boat(p):
    Zt = lambda v: -3.35 + 6.7 * v
    def width(z): return 1.22 * np.clip(1 - (np.abs(z) / 3.42) ** 3.2, 0, 1) ** .72
    rim = lambda z: .07 + .62 * np.clip((np.abs(z) - 1.6) / 1.75, 0, 1) ** 1.9; keel = lambda z: -.62 + .72 * np.clip((np.abs(z) - 1.3) / 2.1, 0, 1) ** 1.8
    def hull(u, v): z = Zt(v); a = (u * 2 - 1); w = width(z); y1, y0 = rim(z), keel(z); return np.sign(a) * w * np.abs(a) ** .55, y0 + (y1 - y0) * np.abs(a) ** 2.1, z
    p.skin(hull, 6 if p.lo else 12, 8 if p.lo else 20, 'wood', lambda a, b: (b * 1.3, np.abs(a * 2 - 1) * .92), flip=True, tint=1.12); p.skin(lambda u, v: (lambda q: (q[0] * .95, q[1] + .04, q[2] * .99))(hull(u, v)), 6 if p.lo else 10, 8 if p.lo else 20, 'wood', lambda a, b: (b * 1.3 + .3, np.abs(a * 2 - 1) * .92), tint=.72)
    Z = np.linspace(-3.35, 3.35, 9 if p.lo else 25)
    for s in (-1, 1):
        p.sweep([(s * width(z), rim(z), z) for z in Z], [(-.055, -.045), (.055, -.045), (.055, .03), (-.055, .03)], 'lacquer')
        if not p.lo: p.sweep([(s * (width(z) + .012), rim(z) - .16, z) for z in Z], [(-.02, -.045), (.02, -.045), (.02, .045), (-.02, .045)], 'gold', cap=False)
    if p.lo: p.box((0, -.03, 0), (2.1, .06, 4.6), 'plank', grain=2, scale=.6)
    else:
        for i in range(8):
            x = -1.0 + (i + .5) * .25; L = 2.55 if abs(x) < .7 else 2.1; p.box((x, -.035, p.r.uniform(-.04, .04)), (.235, .07, 2 * L), 'plank', b=.012, n=(1, 1, 5), wear=.2, grain=2, faces='xXYzZ', tint=p.r.uniform(.88, 1.06))
    for s in (-1, 1):
        with p.at(0, .60, s * 3.22, ry=-s * PI / 2): curl(p, -.1, 0, .10, .17, 1.1, .11, .12, 'lacquer', 1, .5, 20)
        p.box((0, .24, s * 2.72), (1.0, .06, .5), 'plank', b=.015, grain=0)
@piece(remap=dict(stone='wood', metal='wood'))
def bucket(p):
    planks(p, .82, -.7, .7, 5, th=.08) if not p.lo else p.box((0, -.04, 0), (1.7, .08, 1.4), 'plank', grain=0)
    for z in (-.63, .63): p.box((0, -.20, z), (1.8, .24, .12), 'lacquer', b=.02, grain=0)
    for x in (-.84, .84): p.box((x, -.17, 0), (.12, .34, 1.4), 'lacquer', b=.02, grain=2); p.box((x + math.copysign(.065, x), -.17, 0), (.02, .16, 1.3), 'lacgold', b=0, faces='xX', fit=2)
    p.box((0, -.30, 0), (1.6, .1, 1.2), 'wood', b=.02, faces='xXyzZ')
@piece(ground=-2)
def hub(p):
    p.lathe([(0, 0), (.62, 0, 'ginkgo', dict(flat=1.36)), (.72, -.02), (.80, -.08), (.80, -.17), (.70, -.22), (.68, -.42, 'petals', dict(n=10, uvv=(1, 0))), (.60, -.47), (.60, -.62), (.52, -.64)], 22, b=.02)
    p.lathe([(.55, -.62), (.55, -1.54, 'bronze')], 16, 'bronze'); p.lathe([(.60, -.94), (.60, -1.24, 'engr', dict(n=5))], 20); p.lathe([(.52, -1.54), (.62, -1.56), (.62, -1.62), (.78, -1.84, 'petals', dict(n=11)), (.80, -1.86), (.80, -2.0, 'mossy')], 22, b=.02)
    for y in (-.94, -1.24): p.lathe([(.56, y + .025), (.63, y + .02), (.63, y - .02), (.56, y - .025)], 20, 'gold', b=.008)

# ------------------------------------------------------------------ walls and what breaks
def coping(p, hz, y, over=.70, drop=.30, w=.27):
    """a small tiled roof on a wall that runs along z; the ridge is at y"""
    n = int(round(2 * hz / w)); g = 2 * hz / n; cols = [-hz + (i + .5) * g for i in range(n)]
    for s in (1, 3):
        S = lambda x, t: (x, y - .03 - drop * t ** 1.5, over * t); 
        with p.at(0, 0, 0, ry=s * PI / 2): p.tiles(S, cols, g, nt=3, hb=.05, unit_=.26); p.sweep([(-hz, y - .03 - drop - .055, over - .02), (hz, y - .03 - drop - .055, over - .02)], [(-.02, -.045), (.02, -.045), (.02, .04), (-.02, .04)], 'lacquer', cap=False)
    for d in (-1, 1):                                                              # a stone that closes the end, with a moon
        with p.at(0, 0, d * (hz - .02), rx=PI / 2): p.prism([(x, -(y - .075 - drop * (abs(x) / over) ** 1.5)) for x in np.linspace(-over * .9, over * .9, 5 if p.lo else 9)] + [(over * .9, -(y - drop - .10)), (-over * .9, -(y - drop - .10))], .05 if d > 0 else .03, -.03 if d > 0 else -.05, 'stone', b=.012, bottom=True)
    p.sweep([(0, y - .045, -hz), (0, y - .045, hz)], [(-.16, -.06), (.16, -.06), (.16, .0), (.09, .045), (-.09, .045), (-.16, .0)], 'stone')
@piece(reach=1.2)
def wall(p):
    coping(p, 3, 0); p.box((0, -.47, 0), (1.06, .22, 6), 'beam', b=0, faces='xXzZ', fit=(1, 9)); p.box((0, -.62, 0), (1.14, .1, 6), 'lacquer', b=.02, grain=2); hx = .5
    for i in range(5 if not p.lo else 1): h = 5.0 / (5 if not p.lo else 1); p.box((0, -.67 - (i + .5) * h, 0), (.98, h, 6), 'plaster', b=0, n=(1, 1, 4), faces='xXzZ', grain=2, scale=1.0)
    for s in (-1, 1):
        for z in (-2.86, 2.86): p.box((s * .47, -3.2, z), (.10, 5.0, .27), 'stone', b=.02, grain=1, n=(1, 5, 1), wear=.2)
        with p.at(s * .485, -2.85, 0, rz=-s * PI / 2, ry=0):
            p.lathe([(0, .02), (.80, .02, 'medal', dict(flat=1.6))], 28); p.lathe([(.78, .0), (.78, .05), (.90, .05), (.94, -.02)], 28, 'stone', b=.02)
    m = 4 if not p.lo else 1
    for i in range(m): z = -3 + (i + .5) * 6 / m; p.box((0, -5.98, z), (1.16, .62, 6 / m - .012), 'stone', b=.035, n=(1, 1, 3), wear=.3, grain=2, tint=p.r.uniform(.93, 1.05))
    p.box((0, -5.62, 0), (1.10, .14, 6), 'fret', b=0, faces='xXzZ', fit=(3, 26)); p.box((0, -6.65, 0), (1.22, .74, 6), 'mossy', b=.04, n=(1, 1, 6), wear=.3, top=True)
@piece(reach=1.0)
def tower(p):
    p.box((0, -.13, 0), (2.0, .26, 2.0), 'ginkgo', b=.04, n=(4, 1, 4), wear=.3, side='stone'); p.box((0, -.32, 0), (1.80, .16, 1.80), 'fret', b=0, faces='xXzZ', fit=8); p.box((0, -.47, 0), (1.92, .16, 1.92), 'stone', b=.03, n=(3, 1, 3), wear=.3)
    L = [(-.55, -2.92), (-3.10, -5.47), (-5.65, -8.02)]; p.box((0, -4.3, 0), (1.62, 7.6, 1.62), 'stone', b=0, faces='xXzZ', tint=.62, grain=1)
    for i, (a, b) in enumerate(L):
        c, h = (a + b) / 2, a - b
        for s in range(4):
            with p.at(0, c, 0, ry=s * PI / 2):
                p.box((0, 0, .865), (1.18, h - .34, .08), 'panel', b=0, faces='Z'); p.box((.86, 0, .86), (.28, h, .28), 'stone', b=.035, grain=1, n=(1, 5, 1), wear=.35, tint=p.r.uniform(.94, 1.04))
                for y in (-h / 2 + .10, h / 2 - .10): p.box((0, y, .87), (1.46, .20, .16), 'stone', b=.025, n=(3, 1, 1), wear=.3, grain=0, faces='yYZ')
                for x in (-.62, .62): p.box((x, 0, .87), (.07, h - .36, .05), 'teal', b=0, faces='Z', grain=1); p.box((x + math.copysign(.065, x), 0, .885), (.07, h - .36, .06), 'stone', b=.012, faces='xXZ', grain=1) if not p.lo else None
        if i < 2: p.box((0, b - .09, 0), (1.90, .19, 1.90), 'frieze', b=0, faces='xXzZ', fit=2); p.box((0, b - .09, 0), (1.80, .19, 1.80), 'stone', b=0, faces='yY')
    p.box((0, -8.18, 0), (1.90, .30, 1.90), 'petals', b=0, faces='xXzZ', fit=9); p.box((0, -8.68, 0), (2.0, .70, 2.0), 'mossy', b=.04, n=(4, 1, 4), wear=.3, top=True)
def lattice(p, w, h, z, mode=0, t=.035):
    """thin bars in front of paper: a round window in squares"""
    B = lambda x0, y0, x1, y1: p.sweep([(x0, y0, z), (x1, y1, z)], [(-t / 2, -.02), (t / 2, -.02), (t / 2, .02), (-t / 2, .02)], 'wood', up=(0, 0, 1), cap=False)
    for x in (-w / 6, w / 6): B(x, -h / 2, x, h / 2)
    for y in (-h / 4, h / 4) if p.lo else (-3 * h / 8, -h / 8, h / 8, 3 * h / 8): B(-w / 2, y, w / 2, y)
    if not p.lo: p.sweep([(w * .27 * math.sin(a), w * .27 * math.cos(a), z + .012) for a in np.arange(18) * TAU / 18], [(-.025, -.022), (.025, -.022), (.025, .022), (-.025, .022)], 'wood', up=(0, 0, 1), closed=True, tint=1.15)
@piece(remap=dict(metal='wood', stone='wood'), ground=-2.62)
def door(p):
    p.box((0, -.13, 0), (3.0, .26, .60), 'lacquer', b=.03, grain=0, n=(3, 1, 1)); p.box((0, -.13, .305), (2.9, .16, .01), 'lacgold', b=0, faces='Z', fit=6); p.box((0, -.13, -.305), (2.9, .16, .01), 'lacgold', b=0, faces='z', fit=6)
    for x in (-1.40, 1.40): p.box((x, -1.43, 0), (.20, 2.34, .44), 'lacquer', b=.025, grain=1); p.box((x, -2.50, 0), (.26, .2, .52), 'bronze', b=.025)
    for s in (-1, 1):
        with p.at(s * .655, -1.42, 0, rz=s * .012):
            w, h = 1.26, 2.26
            for x in (-w / 2 + .055, w / 2 - .055): p.box((x, 0, 0), (.11, h, .14), 'wood', b=.015, grain=1, tint=1.15)
            for y in (-h / 2 + .06, -h / 2 + .62, h / 2 - .06): p.box((0, y, 0), (w, .12, .13), 'wood', b=.015, grain=0, tint=1.15)
            p.box((0, -h / 2 + .34, 0), (w - .2, .46, .07), 'plank', b=.0, faces='zZ', grain=0, tint=.9)
            q = h - .74
            for f in (1, -1): Q = np.array([(-w / 2 + .1, -q / 2 + .31, f * .012), (w / 2 - .1, -q / 2 + .31, f * .012), (w / 2 - .1, q / 2 + .31, f * .012), (-w / 2 + .1, q / 2 + .31, f * .012)]); p.put('pane', Q, np.tile([0, 0, f], (4, 1)), uv('pane', [0, 1, 1, 0], [1, 1, 0, 0]), (1.0, .82, .60), [[0, 1, 2], [0, 2, 3]])
            with p.at(0, .31, 0): lattice(p, w - .2, q, .035); lattice(p, w - .2, q, -.035) if not p.lo else None
            if not p.lo: p.sweep([(-s * (w / 2 - .10) + .07 * math.sin(a), -.12 + .07 * math.cos(a), .095) for a in np.arange(10) * TAU / 10], [(.014 * math.cos(t), .014 * math.sin(t)) for t in np.arange(5) * TAU / 5], 'gold', up=(0, 0, 1), closed=True)
    if not p.lo:                                                                   # the crack that tells: here you go through
        r = np.random.default_rng(4)
        for k in range(9):
            a = k / 9 * TAU + r.uniform(-.2, .2); x, y = .1, -1.25; L = r.uniform(.45, 1.0); pts = [(x, y)]
            for i in range(4): a += r.normal(0, .35); x += math.cos(a) * L / 4 * 1.0; y += math.sin(a) * L / 4 * 1.0; pts.append((x, y))
            for f in (1, -1): p.sweep([(a_, b_, f * .078) for a_, b_ in pts], [(-.022, -.004), (.022, -.004), (.022, .004), (-.022, .004)], 'wood', up=(0, 0, 1), scale=[1, .8, .6, .4, .1], tint=.30, cap=False)
JAR = [(.40, -.02), (.47, -.05), (.47, -.11), (.40, -.15), (.42, -.24), (.60, -.36), (.76, -.56), (.80, -.76), (.76, -1.0), (.62, -1.26), (.50, -1.42), (.50, -1.5)]
def jarbody(p, a0=0, a1=TAU, seg=26, inner=False):
    v = [0, .02, .05, .08, .13, .25, .40, .55, .70, .86, .97, 1.0]; q = JAR if not p.lo else [JAR[i] for i in (1, 4, 6, 7, 9, 11)]; v = v if not p.lo else [v[i] for i in (1, 4, 6, 7, 9, 11)]
    with p.at(): p.lathe([(r, y, 'jar', dict(uvv=(v[max(0, i - 1)], v[i]))) for i, (r, y) in enumerate(q)], seg, 'jar', a0, a1, b=0, soft=60)
@piece(ground=-1.52, remap=dict(wood='cloth', stone='cloth'))
def jar(p):
    jarbody(p); p.lathe([(0, .0), (.30, -.005), (.44, -.02), (.50, -.07), (.53, -.17)], 22, 'lacquer', b=0, soft=60); p.lathe([(.50, -.09), (.52, -.105), (.52, -.13), (.50, -.145)], 22, 'rope', b=0)
    if not p.lo:
        for a in (.5, .8): tassel(p, .53 * math.sin(a), -.12, .53 * math.cos(a), .3, .035)
        for a in np.arange(12) * TAU / 12: p.prism([(.52 * math.sin(a - .2), .52 * math.cos(a - .2)), (.585 * math.sin(a), .585 * math.cos(a)), (.52 * math.sin(a + .2), .52 * math.cos(a + .2))], -.165, -.19, 'lacquer', b=0, soft=5)
def shard(k, n=9):
    def f(p):
        r = np.random.default_rng(k + 20); row = 0 if k < 3 else 1 if k < 6 else 2; y = [(-.15, -.62), (-.60, -1.08), (-1.05, -1.5)][row]; a = (k % 3) / 3 * TAU; m = 6; A = a + np.linspace(0, TAU / 3, m) + r.uniform(-.12, .12); Y = np.linspace(*y, 3)
        rr = lambda q: float(np.interp(-q, [-b for _, b in JAR], [c for c, _ in JAR])); vv = lambda q: -q / 1.5; P, I_, U = [], [], []
        for j, t in enumerate(Y):
            for i, b in enumerate(A): q = t + (r.uniform(-.09, .09) if j != 1 else 0) * (0 < i < m - 1); b_ = b + (r.uniform(-.12, .12) if i in (0, m - 1) else 0); P.append((rr(q) * math.sin(b_), q, rr(q) * math.cos(b_))); I_.append((rr(q) * .92 * math.sin(b_), q, rr(q) * .92 * math.cos(b_))); U.append((((b_ / TAU) % 1.0) if True else 0, vv(q)))
        P, I_ = np.array(P), np.array(I_); U = np.array(U); U[:, 0] = np.clip((A[0] / TAU) % 1 + (U[:, 0] - (A[0] / TAU) % 1 + .1) % 1 - .1, 0, 1); G = np.arange(3 * m).reshape(3, m); T = np.concatenate([np.stack([G[:-1, :-1], G[1:, :-1], G[1:, 1:]], -1).reshape(-1, 3), np.stack([G[:-1, :-1], G[1:, 1:], G[:-1, 1:]], -1).reshape(-1, 3)]); nn = P * [1, 0, 1]
        p.at0 = P.mean(0); P, I_ = P - p.at0, I_ - p.at0; p.put('jar', P, nn, uv('jar', U[:, 0], U[:, 1]), .97, T); p.put('dough', I_, -nn, uv('dough', U[:, 0], U[:, 1]), (.95, .72, .60), T, 'roof'); ed = list(G[0]) + list(G[1:, -1]) + list(G[-1, ::-1][1:]) + [G[1, 0]]
        for i in range(len(ed)): a_, b_ = ed[i], ed[(i + 1) % len(ed)]; q = np.array([P[a_], P[b_], I_[b_], I_[a_]]); g = np.cross(q[1] - q[0], q[3] - q[0]); g = g if g @ q.mean(0) > 0 else -g; p.put('dough', q, np.tile(g, (4, 1)), uv('dough', [.1, .4, .4, .1], [.2, .2, .4, .4]), (1.0, .82, .70), [[0, 1, 2], [0, 2, 3]], 'roof')
    return f
for _k in range(9): PIECES[f'jar_bits_{_k}'] = (shard(_k), dict(), False)
def chip(k):
    def f(p):
        r = np.random.default_rng(k + 60); X = [(-.65, -.7), (.65, -.75), (-.68, -1.75), (.62, -1.85), (0, -.14), (-1.38, -1.4), (1.38, -1.4), (-.2, -1.3), (.4, -2.35)][k]; p.at0 = V3(X[0], X[1], 0)
        if k < 4:
            w, h = .95, .8; q = np.array([(-w / 2, -h / 2), (w * .2, -h / 2 - .1), (w / 2, -h * .2), (w * .4, h / 2), (-w * .1, h * .4), (-w / 2, h * .5)]) * r.uniform(.8, 1.1, (6, 1))
            for f_ in (1, -1): p.put('pane', np.c_[q, np.full(6, f_ * .01)], np.tile([0, 0, f_], (6, 1)), uv('pane', q[:, 0] / w * .8 + .5, .5 - q[:, 1] / h * .8), (1.0, .82, .60), [[0, i, i + 1] for i in range(1, 5)])
            for y in (-.2, .2): p.box((0, y, 0), (w * .9, .045, .05), 'wood', b=0, grain=0, tint=1.1)
            p.box((.02 * k, 0, 0), (.045, h * .95, .05), 'wood', b=0, grain=1, tint=1.1)
        else: L, g = [(1.5, 0), (1.3, 1), (1.3, 1), (1.1, 1), (1.2, 0)][k - 4]; s = (L, .2, .2) if g == 0 else (.18, L, .2); p.box((0, 0, 0), s, 'lacquer' if k < 7 else 'wood', b=.02, grain=g, n=1, taper=(.8, 1) if g else None)
    return f
for _k in range(9): PIECES[f'door_bits_{_k}'] = (chip(_k), dict(remap=dict(stone='wood')), False)
@piece(reach=.7, remap=dict(metal='stone'))
def piston(p):
    H2, h = 1.4, 1.8; p.box((0, -h / 2, 0), (2 * H2 - .14, h - .1, 2 * H2 - .14), 'stone', b=0, faces='xXzZ', tint=.7); p.box((0, -.16, 0), (2 * H2, .32, 2 * H2), 'medal', b=.05, side='stone', n=(5, 1, 5), wear=.3); p.box((0, -h + .17, 0), (2 * H2, .34, 2 * H2), 'stone', b=.05, side='stone', n=(5, 1, 5), wear=.3)
    p.box((0, -h - .02, 0), (2 * H2 - .5, .08, 2 * H2 - .5), 'bronze', b=.02)
    for s in range(4):
        with p.at(0, -h / 2, 0, ry=s * PI / 2):
            p.box((1.24, 0, 1.24), (.32, 1.2, .32), 'stone', b=.04, n=(1, 4, 1), wear=.3, grain=1, tint=p.r.uniform(.95, 1.04)); p.box((0, 0, 1.35), (2.2, 1.18, .03), 'teal', b=0, faces='Z')                       # the light lies behind, the stone in front of it has the lines cut out
            with p.at(0, 0, 1.36, rx=PI / 2):
                p.lathe([(0, .03), (.41, .03, 'ginkgo', dict(flat=.86)), (.44, -.01)], 24, b=.01)
                for f in (1, -1): p.prism([(-.60, f * .03), (-.60, f * .565), (.60, f * .565), (.60, f * .03)] + [(.50 * math.cos(t), f * .50 * math.sin(t)) for t in np.linspace(.06, PI - .06, 5 if p.lo else 13)], .03, -.01, 'stone', b=.012, tint=p.r.uniform(.95, 1.05))
            for x in (-.86, .86): p.box((x, 0, 1.37), (.42, 1.13, .05), 'stone', b=.015, faces='xXyYZ', grain=1, n=(1, 2, 1), tint=p.r.uniform(.95, 1.05))
# ------------------------------------------------------------------ rails, ropes, steam
@piece(remap=dict(metal='wood'))
def rail(p):
    for x, r in ((-.075, .078), (.075, .078)):
        n = [(-.5, r * .95), (-.02, r * .92), (.0, r * 1.10), (.03, r * 1.12), (.05, r * .94), (.5, r * .95)] if not p.lo else [(-.5, r * .95), (.5, r * .95)]; k = 9 if not p.lo else 5; K = [(math.cos(a), math.sin(a)) for a in np.arange(k) * TAU / k]
        p.sweep([(x, -r, z) for z, _ in n], K, 'bamboo', scale=[q for _, q in n], cap=False, soft=80, fit=2, u0=0, tint=1.0 if x < 0 else .94)
    if not p.lo:
        for z in (-.28, .30): p.sweep([(.168 * math.cos(a), -.078 + .092 * math.sin(a), z + .02 * math.sin(a * 2)) for a in np.arange(12) * TAU / 12], [(-.02, -.012), (.02, -.012), (.02, .012), (-.02, .012)], 'rope', up=(0, 0, 1), closed=True)
@piece(remap=dict(metal='wood', stone='wood'), lo=False)
def rail_post(p):
    p.lathe([(.075, -.30), (.085, -1.2), (.10, -2.0)], 9, 'wood', soft=60)
    for s in (-1, 1): p.sweep([(0, -.42, 0), (s * .12, -.28, 0), (s * .17, -.10, 0), (s * .19, -.02, 0)], [(-.04, -.03), (.04, -.03), (.04, .03), (-.04, .03)], 'wood', up=(0, 0, 1), scale=[1, 1, .9, .6])
    p.lathe([(.10, -.36), (.105, -.40), (.105, -.48), (.095, -.52)], 9, 'rope', b=0); p.box((0, -.19, 0), (.30, .07, .14), 'wood', b=.012, grain=0)
@piece(remap=dict(metal='wood', stone='wood'))
def rope(p):
    n = 4 if p.lo else 13; r = .055; Y = np.linspace(0, -5.35, n); p.tube([(.012 * math.sin(y * 3), y, .012 * math.cos(y * 2.3)) for y in Y], r, 'rope', 8, cap=False, us=1.0)
    p.sweep([(.10 * math.sin(a), -.06 + .10 * math.cos(a), 0) for a in np.arange(10) * TAU / 10], [(.025 * math.cos(t), .025 * math.sin(t)) for t in np.arange(6) * TAU / 6], 'bronze', up=(0, 0, 1), closed=True) if not p.lo else None
    if not p.lo:
        for y in (-2.0, -3.6): p.lathe([(.05, y + .07), (.085, y + .04), (.085, y - .04), (.05, y - .07)], 9, 'lacquer', b=.01)
    with p.at(0, -5.44, 0):                                                        # the knot: three rounds that cross
        for k in range(3 if not p.lo else 1):
            with p.at(0, 0, 0, ry=k * PI / 3, rx=.55 * (k - 1), rz=.5): p.sweep([(.115 * math.sin(a), .10 * math.cos(a), .02 * math.sin(3 * a)) for a in np.arange(14) * TAU / 14], [(.052 * math.cos(t), .052 * math.sin(t)) for t in np.arange(6) * TAU / 6], 'rope', up=(0, 0, 1), closed=True, soft=80)
        p.lathe([(0, .12), (.10, .08), (.13, 0), (.10, -.08), (0, -.12)], 8, 'rope', b=0, soft=80)
    tassel(p, 0, -5.56, 0, .44, .085)
@piece()
def vent(p):
    p.lathe([(.95, -.05), (1.02, 0), (1.10, 0), (1.42, -.02, 'engr', dict(n=16, uvv=(1, 0))), (1.50, -.0), (1.58, -.03), (1.6, -.10), (1.52, -.16), (1.54, -.30)], 32, 'bronze', b=.02); p.lathe([(1.02, -.0), (.96, -.05), (.94, -.28), (0, -.28)][::-1], 28, 'bronze', b=.02, tint=.45)
    for i in range(6 if not p.lo else 3):
        with p.at(0, 0, 0, ry=i / 6 * TAU): p.sweep([(.24, -.03, 0), (.55, -.018, .14), (.80, -.018, .08), (.98, -.02, -.05)], [(-.05, -.04), (.05, -.04), (.05, .02), (-.05, .02)], 'bronze', scale=[.6, 1, 1, 1])
    p.lathe([(0, .0), (.18, 0, 'face', dict(flat=.52)), (.27, -.02, 'face', dict(flat=.56)), (.27, -.08)], 18, 'bronze', b=.012)
# ------------------------------------------------------------------ dangers
@piece(remap=dict(wood='wood'))
def sweeper(p):
    s = 14; K = [(math.cos(a), math.sin(a)) for a in np.arange(s if not p.lo else 7) * TAU / (s if not p.lo else 7)]
    def rod(a, b, r0, r1, t, **k): p.sweep([(a, 0, 0), ((a + b) / 2, 0, 0), (b, 0, 0)], K, t, scale=[r0, (r0 + r1) / 2, r1], soft=60, **k)
    rod(.55, 4.62, .19, .17, 'lacquer'); 
    for x in (1.55, 2.6, 3.6): rod(x - .19, x + .19, .20, .20, 'lacgold', fit=1.0) if not p.lo else None
    with p.at(0, 0, 0, rz=-PI / 2): p.lathe([(0, 5.0), (.10, 4.99), (.205, 4.93), (.24, 4.84), (.24, 4.76), (.20, 4.70), (.235, 4.64), (.235, 4.38, 'engr', dict(n=3)), (.20, 4.32)], 16, 'bronze', b=.015); p.lathe([(.22, 1.02), (.26, .98), (.26, .90), (.22, .86), (.25, .80), (.30, .52), (.30, .45)], 16, 'bronze', b=.015)
    with p.at(): p.lathe([(.62, .22), (.68, .19), (.68, -.19), (.62, -.22)], 20, 'bronze', b=.02); p.lathe([(.70, .10), (.70, -.10, 'engr', dict(n=8))], 20)
def chain(p, a, b, n, r=.075, w=.022, tile='bronze', k=8):
    a, b = V3(*a), V3(*b); d = b - a; L = np.linalg.norm(d) / n; q = unit(d); s = unit(np.cross(q, V3(1, 0, .3))); u = np.cross(q, s)
    if p.lo: p.sweep([a, b], [(-w * 1.6, -w * 1.6), (w * 1.6, -w * 1.6), (w * 1.6, w * 1.6), (-w * 1.6, w * 1.6)], tile, up=u, cap=False); return
    for i in range(n):
        c = a + d * (i + .5) / n; x = s if i % 2 else u; y = np.cross(q, x); p.sweep([c + q * (L * .66) * math.cos(t) * (1 if abs(math.cos(t)) < .9 else 1) + x * r * math.sin(t) for t in np.arange(k) * TAU / k], [(-w, -w), (w, -w), (0, w)] if k < 8 else [(-w, -w), (w, -w), (w, w), (-w, w)], tile, up=y, closed=True)
@piece(remap=dict(wood='metal'), reach=.7)
def ladle(p):
    chain(p, (0, .1, 0), (0, -2.6, 0), 12, .10, .03); p.sweep([(0, -2.55, 0), (0, -4.2, 0), (0, -5.6, 0), (0, -6.15, -.35), (0, -6.35, -.80)], [(-.10, -.055), (.10, -.055), (.10, .055), (-.10, .055)], 'bronze', up=(0, 0, 1), scale=[.8, 1, 1.2, 1.5, 1.7]); p.box((0, -4.0, 0), (.16, 1.7, .13), 'lacquer', b=.03, grain=1)
    for y in (-3.12, -4.88): p.box((0, y, 0), (.20, .10, .17), 'gold', b=.02)
    with p.at(0, -2.62, 0): p.lathe([(0, .10), (.12, .06), (.16, -.02), (.12, -.10), (0, -.14)], 10, 'gold', b=0, soft=80)
    a = np.linspace(.0, 1.52, 5 if p.lo else 9); O = [(.9 * math.cos(t), -6.60 - .82 * math.sin(t)) for t in a]; I_ = [(.80 * math.cos(t), -6.60 - .70 * math.sin(t)) for t in a[::-1]]
    p.lathe([(.90, -6.52), (.95, -6.54), (.95, -6.62), (.90, -6.64)], 26, 'gold', b=.01); p.lathe([(r, y) for r, y in I_] + [(.80, -6.52), (.90, -6.52)] + [(r, y, 'engr', dict(n=9)) if i == 2 and not p.lo else (r, y) for i, (r, y) in enumerate(O)], 26, 'bronze', b=0, soft=50)
@piece(remap=dict(metal='wood', stone='wood'))
def millwheel(p):
    with p.at(0, 0, 0, rz=PI / 2):                                                 # the axle lies along x
        p.lathe([(0, 1.05), (.13, 1.05), (.15, 1.0), (.15, .62)], 14, 'bronze', b=.015); p.lathe([(.15, -.62), (.15, -1.0), (.13, -1.05), (0, -1.05)], 14, 'bronze', b=.015); p.lathe([(.15, .62), (.36, .60), (.40, .50), (.40, -.50), (.36, -.60), (.15, -.62)], 16, 'wood', b=.03)
        for y in (.44, -.44): p.lathe([(.40, y + .07), (.43, y + .06), (.43, y - .06), (.40, y - .07)], 16, 'bronze', b=.01)
        for y in (.52, -.52): p.lathe([(2.02, y - .07), (2.02, y + .07), (2.26, y + .07), (2.26, y - .07), (2.02, y - .07)], 32, 'lacquer', b=.02); p.lathe([(1.18, y - .05), (1.18, y + .05), (1.32, y + .05), (1.32, y - .05), (1.18, y - .05)], 24, 'wood', b=.015) if not p.lo else None
    for i in range(8):
        a = i / 8 * TAU
        with p.at(0, 0, 0, rx=a):
            for x in (-.52, .52): p.box((x, 1.60, 0), (.13, 2.55, .15), 'wood', b=.02, grain=1, tint=1.1); p.box((x, 2.80, 0), (.17, .24, .20), 'bronze', b=.02)
            with p.at(0, 2.75, 0, rz=PI / 2): p.lathe([(.07, .92), (.07, -.92)], 8, 'bronze')
            with p.at(0, 2.75, 0, rz=PI / 2):
                if p.lo: continue
                p.lathe([(0, .95), (.10, .95), (.10, .88), (.07, .87)], 8, 'gold', b=0); p.lathe([(.07, -.87), (.10, -.88), (.10, -.95), (0, -.95)], 8, 'gold', b=0)
        with p.at(0, 0, 0, rx=a + PI / 8): p.box((0, 2.08, 0), (1.0, .52, .07), 'plank', b=.012, grain=0, tint=p.r.uniform(.85, 1.0)); p.box((0, 1.78, .06), (1.0, .10, .10), 'wood', b=.012, grain=0) if not p.lo else None
@piece(remap=dict(metal='wood', stone='wood'), ground=-3.62)
def millstand(p):
    for x in (-1.22, 1.22):
        for s in (-1, 1): p.sweep([(x, .16, s * .10), (x, -3.6, s * 1.35)], [(-.11, -.13), (.11, -.13), (.11, .13), (-.11, .13)], 'lacquer', up=(1, 0, 0)); p.box((x, -3.52, s * 1.33), (.42, .2, .6), 'stone', b=.03)
        p.box((x, -2.3, 0), (.14, .18, 1.9), 'lacquer', b=.02, grain=2); p.box((x, -1.2, 0), (.14, .16, 1.0), 'wood', b=.02, grain=2)
        with p.at(x, 0, 0, rz=PI / 2): p.lathe([(0, .16), (.24, .15), (.28, .10), (.28, -.10), (.24, -.15), (0, -.16)], 14, 'bronze', b=.02)
@piece(lo=False)
def piston_rod(p):
    p.lathe([(.30, 4.0), (.30, .42), (.36, .38), (.36, .30), (.46, .26), (.46, .10), (.62, .04), (.62, 0)], 16, 'bronze', b=.02)
    for y in (1.2, 2.2, 3.2): p.lathe([(.31, y + .14), (.345, y + .12), (.345, y - .12, 'engr', dict(n=4)), (.31, y - .14)], 16, 'bronze', b=.0)
@piece()
def raft_chain(p):
    for a in (-1, 1):
        for b in (-1, 1): chain(p, (a * 1.48, 0, b * 1.48), (a * .06, 2.86, b * .06), 13, .07, .026, k=6)
    p.lathe([(0, 3.16), (.13, 3.12), (.20, 3.0), (.20, 2.92), (.12, 2.82), (0, 2.78)], 12, 'gold', b=.01, soft=60); chain(p, (0, 3.1, 0), (0, 9, 0), 24, .09, .032, k=6)
# ------------------------------------------------------------------ scenery
@piece(ground=0, reach=1.3, remap=dict(wood='roof'))
def moongate(p):
    C, a = 2.1, 2.18; r0, r1 = 2.9, 3.66                                           # the ring opens at the ground
    with p.at(0, C, 0, rx=PI / 2):                                                 # now y is towards the runner and -z is up
        A0, A1 = PI - a, PI + a
        p.lathe([(r0, -.30), (r0, .30), (r0 + .10, .36), (r0 + .10, .42), (r0 + .16, .42), (r0 + .16, .375), (r1 - .16, .375, 'frieze', dict(n=11, uvv=(1, 0))), (r1 - .16, .42), (r1, .42), (r1, -.42), (r1 - .16, -.42), (r1 - .16, -.375), (r0 + .16, -.375, 'frieze', dict(n=11)), (r0 + .16, -.42), (r0 + .10, -.42), (r0 + .10, -.36), (r0, -.30)], 44, 'stone', A0, A1, b=.02, soft=30)
        for t in (.30, .52, .72, 1.28, 1.48, 1.70):                                # blocks that hold the ring together
            q = PI + (t - 1) * a; w = .085; p.prism(arc(r1 + .07, q - w, q + w, 3) + arc(r0 - .03, q + w, q - w, 3), .50, -.50, 'stone', b=.03, bottom=True, tint=p.r.uniform(.96, 1.05))
    def key(z0, z1, k): 
        with p.at(0, 0, 0, rx=PI / 2): p.prism([(-.62 * k, -6.45), (.62 * k, -6.45), (.56 * k, -5.15), (.30 * k, -4.86), (0, -4.74), (-.30 * k, -4.86), (-.56 * k, -5.15)], z1, z0, 'stone', b=.045, bottom=True, tint=1.03)
    key(-.56, .56, 1.0); p.box((0, 6.52, 0), (1.62, .20, 1.34), 'stone', b=.04, n=(4, 1, 3), wear=.25); hiproof(p, .95, .80, .42, 6.66, 7.10, w=.25, L=.16, E=.08, nt=2, hb=.05, ridge=.06, sof=.5, rafters=0)
    for f in (1, -1):
        goldleaf(p, 0, 5.72, f * .56, .50, .05, 'gold', f)
        with p.at(0, 5.70, 0, ry=0 if f > 0 else PI): p.sweep([(x, y, .575) for x, y in ((-.44, .60), (.44, .60), (.40, -.55), (.20, -.74), (-.20, -.74), (-.40, -.55))], [(-.03, -.02), (.03, -.02), (.02, .02), (-.02, .02)], 'stone', up=(0, 0, 1), closed=True)
    p.lathe([(.03, 4.76), (.05, 4.70), (.10, 4.62), (.13, 4.46), (.17, 4.40), (0, 4.40)], 12, 'gold', b=.01); tassel(p, 0, 4.40, 0, .42, .06)
    n = 27; R = lambda t: 3.98 - .30 * t ** 1.5                                    # jade tiles over the shoulders, up to the keystone
    for s in (1, -1):
        for lo_, hi in ((-1.17, -.235), (.235, 1.17)):
            m = 13; g = (hi - lo_) / m; S = lambda x, t, s=s: (R(t) * math.sin(x / 3.9 * s), C + R(t) * math.cos(x / 3.9 * s), s * .66 * t)
            cols = [(lo_ + (i + .5) * g) * 3.9 for i in range(m)]; p.tiles(S, cols, g * 3.9, nt=2, hb=.05, unit_=.28)
    for lo_, hi in ((-1.17, -.235), (.235, 1.17)): p.sweep([(3.99 * math.sin(x), C + 3.99 * math.cos(x), 0) for x in np.linspace(lo_, hi, 5 if p.lo else 11)], [(-.13, -.06), (.13, -.06), (.13, .02), (.07, .07), (-.07, .07), (-.13, .02)], 'stone')
    for s in (-1, 1):                                                              # the two feet
        x = s * 3.4; p.box((x, .20, 0), (2.36, .40, 1.44), 'mossy', b=.05, n=(4, 1, 3), wear=.3, top=True); p.box((x, .48, 0), (2.16, .18, 1.26), 'fret', b=0, faces='xXzZY', fit=(9, 5)); p.box((x, 1.36, 0), (2.02, 1.66, 1.12), 'stone', b=.04, n=(3, 2, 2), wear=.25)
        for f in (1, -1):
            with p.at(x + s * .16, 1.38, f * .555, ry=0 if f > 0 else PI, rx=PI / 2): p.lathe([(0, .03), (.52, .03, 'ginkgo', dict(flat=1.08)), (.57, .0)], 24, b=.01)
            p.box((x + s * .16, 1.38, f * .56), (1.42, 1.38, .02), 'stone', b=0, faces='zZ', tint=.86)
        p.box((x, 2.27, 0), (2.10, .20, 1.20), 'petals', b=0, faces='xXzZ', fit=(9, 5)); p.box((x, 2.44, 0), (2.34, .16, 1.42), 'stone', b=.035, n=(4, 1, 2), wear=.3)
@piece(ground=0, reach=1.6, remap=dict(metal='wood'))
def pavilion(p):
    H = 3
    for i in range(4):
        with p.at(0, 0, 0, ry=i * PI / 2):
            for x0, x1 in ((-3, -1.0), (-1.0, 1.0), (1.0, 2.55)): p.box(((x0 + x1) / 2, .32, 2.78), (x1 - x0 - .012, .16, .45), 'stone', b=.03, n=(3, 1, 1), wear=.3, grain=0, tint=p.r.uniform(.94, 1.05))
            p.box((0, .13, 2.90), (5.86, .24, .1), 'frieze', b=0, faces='Z', n=(5, 1, 1), fit=5)
    p.box((0, .04, 0), (6.1, .10, 6.1), 'mossy', b=.03, n=(5, 1, 5), wear=.2, top=True, faces='xXzZY')
    for i in range(4):
        for j in range(4):
            if i in (1, 2) and j in (1, 2): continue
            p.box((-1.95 + i * 1.3 * .985, .335, -1.95 + j * 1.3 * .985), (1.265, .13, 1.265), 'stone', b=.02, faces='Y', tint=p.r.uniform(.92, 1.06))
    p.box((0, .335, 0), (2.54, .135, 2.54), 'medal', b=.02, faces='Y')
    q = 2.35
    for a in (-1, 1):
        for b in (-1, 1): post(p, a * q, b * q, .40, 3.42, .17, seg=14)
    for i in range(4):
        with p.at(0, 0, 0, ry=i * PI / 2):
            p.box((0, 3.20, q), (4.7, .34, .20), 'beam', b=.02, fit=(8, 1), n=(4, 1, 1)); p.box((0, 3.46, q), (5.3, .16, .30), 'lacquer', b=.02, grain=0, n=(4, 1, 1)); p.box((0, 2.86, q), (4.5, .10, .10), 'lacquer', b=.015, grain=0)
            for x in np.linspace(-1.9, 1.9, 9) if not p.lo else []: p.box((x, 2.97, q), (.05, .14, .05), 'lacquer', b=0, faces='xXzZ')
            for s in (-1, 1): bracket(p, s * (q - .16), 2.82, q, .62, 0 if s < 0 else PI)
            if i % 2 == 1:                                                         # benches at the two sides; front and back stay open
                p.box((0, .83, q), (4.36, .09, .40), 'plank', b=.02, grain=0, n=(3, 1, 1)); p.box((0, .74, q), (4.36, .10, .08), 'lacquer', b=.01, grain=0); 
                for x in np.linspace(-1.8, 1.8, 7): p.box((x, .56, q), (.07, .34, .08), 'lacquer', b=0, faces='xXzZ')
                p.sweep([(-2.18, 1.28, q + .24), (2.18, 1.28, q + .24)], [(-.05, -.04), (.05, -.04), (.05, .04), (-.05, .04)], 'lacquer')
                for x in np.linspace(-2.0, 2.0, 11) if not p.lo else []: p.sweep([(x, .86, q + .16), (x, 1.05, q + .15), (x, 1.26, q + .24)], [(-.022, -.018), (.022, -.018), (.022, .018), (-.022, .018)], 'lacquer', up=(1, 0, 0), cap=False)
    hiproof(p, 3.62, 3.62, 0, 3.66, 6.05, w=.30, L=.62, E=.30, nt=4, hb=.075, ridge=.12, rafters=12, pw=1.9)
    with p.at(0, 6.02, 0): p.lathe([(0, .98), (.03, .90), (.05, .66), (.12, .58), (.13, .50), (.06, .44), (.17, .34), (.18, .24), (.09, .16), (.24, .07), (.26, -.02), (.34, -.10), (.34, -.2)], 14, 'gold', b=.01, soft=50)
@piece(ground=0, reach=2.5, remap=dict(metal='wood'))
def pagoda(p):
    was = p.lo; p.box((0, .5, 0), (10, 1.0, 10), 'mossy', b=.12, top=True, n=1); p.box((0, 1.15, 0), (8.8, .3, 8.8), 'fret', b=0, faces='xXzZY', fit=20); y = 1.3; w = 3.3
    for k in range(5):
        h = 2.75 - .22 * k; p.box((0, y + h / 2, 0), (2 * w - .5, h, 2 * w - .5), 'plaster', b=0, faces='xXzZ', tint=.95)
        for i in range(4):
            with p.at(0, y, 0, ry=i * PI / 2):
                p.box((0, h - .28, w - .18), (2 * w - .2, .42, .2), 'beam', b=0, faces='yZ', fit=6); p.box((0, .42, w - .10), (2 * w, .10, .10), 'lacquer', b=0, faces='yYZ')
                for x in (-w + .2, -w * .36, w * .36, w - .2): p.box((x, h / 2, w - .2), (.24, h, .24), 'lacquer', b=0, faces='xXZ', grain=1)
                Q = np.array([(-w * .28, .5, w - .235), (w * .28, .5, w - .235), (w * .28, h - .55, w - .235), (-w * .28, h - .55, w - .235)]); p.put('paper', Q, np.tile([0, 0, 1], (4, 1)), uv('paper', [.05, .22, .22, .05], [.8, .8, .2, .2]), 1.0, [[0, 1, 2], [0, 2, 3]], 'wood')
        y += h; p.lo = True; hiproof(p, w + 1.35, w + 1.35, 0 if k == 4 else .01, y - .10, y + (.95 if k < 4 else 2.4), w=.42, L=.75, E=.35, nt=4, ridge=.17, pw=1.7, sof=.5, curls=False); p.lo = was; y += .62; w -= .40
    with p.at(0, y + 1.75, 0): p.lathe([(0, 2.5), (.05, 2.3), (.07, 1.6), (.26, 1.45), (.26, 1.3), (.12, 1.2), (.36, 1.0), (.36, .84), (.16, .72), (.48, .48), (.48, .3), (.2, .14), (.6, -.1), (.6, -.3)], 12, 'gold', b=0)
@piece(ground=0, remap=dict(metal='wood', stone='wood'), reach=.6)
def lantern_post(p):
    p.lathe([(.10, .30), (.17, .27), (.20, .19), (.17, .13), (.22, .07), (.22, 0)], 14, 'stone', b=.015); p.lathe([(.058, 2.62), (.068, 1.4), (.075, .28)], 10, 'lacquer', soft=60); knob(p, 0, 2.62, 0, .065, 'gold', 10)
    for y in (.62, 2.18): p.lathe([(.07, y + .06), (.088, y + .05), (.088, y - .05), (.07, y - .06)], 10, 'gold', b=0)
    p.sweep([(-.20, 2.44, 0), (.10, 2.42, 0), (.40, 2.50, 0), (.62, 2.50, 0)], [(-.035, -.035), (.035, -.035), (.035, .035), (-.035, .035)], 'lacquer', scale=[.8, 1, 1, .9]); curl(p, .60, 2.50, .04, .075, 1.0, .07, .06, 'lacquer', 1, .5, 16); curl(p, -.18, 2.44, .03, .05, 1.0, .06, .05, 'lacquer', -1, .5, 14)
    p.sweep([(.05, 2.06, 0), (.22, 2.18, 0), (.34, 2.42, 0)], [(-.022, -.022), (.022, -.022), (.022, .022), (-.022, .022)], 'lacquer', cap=False); p.tube([(.62, 2.47, 0), (.62, 2.30, 0)], .010, 'rope', 5, cap=False); lantern(p, .62, 2.32, 0, .27, .52)
@piece(ground=0, remap=dict(metal='stone', wood='stone'), reach=.6)
def lantern_stone(p):
    p.lathe([(.13, .82), (.15, .74), (.15, .40), (.20, .34), (.24, .26), (.24, .20), (.32, .14, 'petals', dict(n=8)), (.36, .12), (.36, 0, 'mossy')], 16, b=.015, tint=1.0); p.lathe([(0, .98), (.30, .98), (.33, .95), (.33, .90), (.24, .84, 'petals', dict(n=8, uvv=(1, 0))), (.13, .80)], 16, b=.012)
    with p.at(0, 0, 0, ry=PI / 4):
        for i in range(4):
            with p.at(0, 0, 0, ry=i * PI / 2): p.box((.19, 1.18, .19), (.075, .42, .075), 'stone', b=.012, grain=1)
    p.lathe([(.15, 1.37), (.175, 1.28), (.175, 1.10), (.15, 1.0)], 12, 'paper', b=0, soft=90)
    T = np.linspace(0, 1, 4 if p.lo else 7); n = 6
    for i in range(n):                                                             # six sides, the corners curl up
        a = i / n * TAU; b = TAU / n
        def S(u, v): q = u * 2 - 1; r = (.05 + .42 * v) / np.cos(q * b / 2) * (1 + .10 * np.abs(q) ** 3 * v); an = a + q * b / 2; return r * np.sin(an), 1.68 - .30 * (1 - (1 - v) ** 1.9) + .09 * np.abs(q) ** 3 * v ** 2, r * np.cos(an)
        p.skin(S, 2 if p.lo else 6, 2 if p.lo else 4, 'stone', lambda x, y: (x * .1 + i * .13, .2 + y * .3), tint=lambda x, y: .92 + .16 * np.abs(x * 2 - 1) ** 4, flip=True); p.skin(lambda u, v: (lambda q: (q[0] * .98, q[1] - .05, q[2] * .98))(S(u, .3 + .7 * v)), 2, 1, 'stone', lambda x, y: (x * .1, y * .3), tint=.62)
        E = [S(np.float64(u), np.float64(1.0)) for u in np.linspace(0, 1, 3 if p.lo else 7)]; p.sweep([(x, y - .02, z) for x, y, z in E], [(-.012, -.028), (.012, -.028), (.012, .02), (-.012, .02)], 'stone', cap=False, tint=1.05)
    p.lathe([(0, 1.96), (.02, 1.90), (.06, 1.84), (.065, 1.79), (.03, 1.75), (.085, 1.71), (.085, 1.66)], 12, b=.006, soft=50)
@piece(remap=dict(metal='wood', stone='wood'), reach=.5)
def lantern_string(p):
    Y = lambda x: -.70 * (1 - (x / 3) ** 2); p.tube([(x, Y(x), 0) for x in np.linspace(-3, 3, 7 if p.lo else 17)], .018, 'rope', 5, cap=False)
    for x, r in ((-2.4, .17), (-1.2, .20), (0, .23), (1.2, .20), (2.4, .17)): lantern(p, x, Y(x), 0, r, r * 2.0, 11, True)
@piece(ground=0, remap=dict(metal='wood', stone='wood'), reach=.6)
def signpost(p):
    p.lathe([(.055, 1.86), (.07, .9), (.08, 0)], 9, 'wood', soft=60, tint=1.15); knob(p, 0, 1.86, 0, .06, 'gold', 9); p.lathe([(.09, .10), (.17, .08), (.2, 0)], 9, 'stone', b=.015)
    for y, d, t, w in ((1.52, 1, .03, 1.02), (1.16, 1, -.05, .84)):
        with p.at(-.05, y, .085, rx=PI / 2, ry=0):
            with p.at(0, 0, 0, ry=t): p.prism([(-w * .62, 0), (-w * .42, -.17), (-w * .42, -.12), (w * .40, -.13), (w * .44, .0), (w * .40, .13), (-w * .42, .12), (-w * .42, .17)], .035, -.035, 'plank', b=.012, bottom=True); 
        goldleaf(p, w * .18, y, .12, .10, .012); 
    for y in (1.0, 1.36): p.lathe([(.075, y + .03), (.088, y + .02), (.088, y - .02), (.075, y - .03)], 9, 'rope', b=0)
@piece(ground=0, remap=dict(metal='wood', stone='wood'), reach=.5)
def fence(p):
    for x in (-1, 1): p.box((x, .47, 0), (.11, .94, .11), 'lacquer', b=.018, grain=1); knob(p, x, .94, 0, .055, 'gold', 8)
    for y, h in ((.80, .06), (.52, .045), (.18, .05)): p.box((0, y, 0), (1.9, h, .05), 'lacquer', b=.01, grain=0)
    if not p.lo:
        p.sweep([(.125 * math.sin(a), .66 + .11 * math.cos(a), 0) for a in np.arange(12) * TAU / 12], [(-.018, -.018), (.018, -.018), (.018, .018), (-.018, .018)], 'lacquer', up=(0, 0, 1), closed=True)
        for s in (-1, 1): p.sweep([(s * .13, .66, 0), (s * .42, .71, 0), (s * .90, .64, 0)], [(-.015, -.018), (.015, -.018), (.015, .018), (-.015, .018)], 'lacquer', cap=False)
    for x in np.linspace(-.75, .75, 6): p.box((x, .35, 0), (.04, .32, .035), 'lacquer', b=0, faces='xXzZ')
@piece(ground=0, reach=1.0, remap=dict(metal='wood'))
def arch_small(p):
    for x in (-2.4, 2.4):
        p.box((x, .16, 0), (.78, .32, .90), 'mossy', b=.04, n=(2, 1, 2), wear=.3, top=True); p.box((x, .40, 0), (.62, .18, .72), 'petals', b=0, faces='xXzZY', fit=(4, 4)); post(p, x, 0, .48, 4.35, .17, foot=False)
        for s in (-1, 1): p.sweep([(x, .52, s * .50), (x, 1.0, s * .34), (x, 1.35, s * .15)], [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)], 'lacquer', up=(1, 0, 0)); 
    p.box((0, 3.62, 0), (5.7, .40, .22), 'beam', b=.02, n=(5, 1, 1), fit=(9, 1)); p.box((0, 4.18, 0), (6.0, .26, .28), 'lacquer', b=.03, grain=0, n=(4, 1, 1)); p.box((0, 3.90, 0), (5.0, .22, .08), 'lacgold', b=0, faces='zZ', fit=11)
    for s in (-1, 1): curl(p, s * 2.80, 3.62, .10, .13, 1.0, .20, .16, 'lacquer', s, .5, 16); bracket(p, s * 2.22, 3.42, 0, .72, 0 if s < 0 else PI, w=.10)
    p.box((0, 3.88, .17), (1.30, .80, .10), 'lacquer', b=.03, grain=0); goldleaf(p, 0, 3.92, .22, .30, .03); p.box((0, 3.88, -.17), (1.30, .80, .10), 'lacquer', b=.03, grain=0); goldleaf(p, 0, 3.92, -.22, .30, .03, face=-1)
    hiproof(p, 3.35, .98, 2.55, 4.42, 5.10, w=.27, L=.36, E=.16, nt=3, hb=.06, ridge=.09, rafters=0, sof=.7)
@piece(ground=0, reach=1.0, remap=dict(metal='wood', stone='wood'))
def gong(p):
    for x in (-1.42, 1.42):
        p.box((x, .11, 0), (.42, .22, 1.7), 'lacquer', b=.03, grain=2)
        for s in (-1, 1):
            with p.at(x, .20, s * .82, ry=-s * PI / 2): curl(p, -.12, 0, .06, .10, 1.0, .30, .10, 'lacquer', 1, .55, 14)
            p.sweep([(x, .22, s * .62), (x, .62, s * .34), (x, 1.15, s * .12)], [(-.06, -.05), (.06, -.05), (.06, .05), (-.06, .05)], 'lacquer', up=(1, 0, 0))
        post(p, x, 0, .22, 3.24, .12, foot=False)
    p.box((0, 3.22, 0), (3.3, .26, .24), 'lacquer', b=.03, grain=0, n=(3, 1, 1)); p.box((0, 3.22, 0), (2.5, .20, .26), 'lacgold', b=0, faces='zZ', fit=5); p.box((0, .52, 0), (2.8, .16, .12), 'lacquer', b=.02, grain=0)
    for s in (-1, 1): curl(p, s * 1.58, 3.26, .10, .16, 1.15, .22, .17, 'lacquer', s, .45, 20); bracket(p, s * 1.30, 3.10, 0, .42, 0 if s < 0 else PI, w=.09)
    with p.at(0, 3.44, 0): goldleaf(p, 0, .22, -.02, .34, .05); goldleaf(p, 0, .22, .02, .34, .05, face=-1)
@piece(remap=dict(wood='gold', metal='gold'), reach=.4)
def gong_disc(p):
    for x in (-.42, .42): p.tube([(x, 0, 0), (x * .95, -.22, .0)], .022, 'rope', 6, cap=False)
    with p.at(0, -1.12, 0, rx=PI / 2):
        for f in (0, 1):
            with p.at(0, 0, 0, rx=f * PI): p.lathe([(0, .13), (.18, .12, 'face', dict(flat=2.06)), (.30, .075, 'face', dict(flat=2.06)), (.92, .06, 'face', dict(flat=2.06)), (.98, .055, 'gold'), (1.04, .02, 'gold'), (1.05, 0, 'gold')], 32, 'face', b=0, soft=50)
@piece(lo=False, remap=dict(metal='gold'))
def coin(p):
    n = 24; R, h, q = .36, .045, .115; a = np.arange(n + 1) / n * TAU; c, s = np.sin(a), np.cos(a); k = q / np.maximum(np.abs(c), np.abs(s)); i = np.arange(n); m = n + 1; strip = np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)])
    ring = lambda r, z: np.c_[c * r, s * r, np.full(m, z)]; side = lambda nr, nz: np.c_[c * nr, s * nr, np.full(m, nz)]
    for f in (1, -1): X = np.r_[ring(R * .93, f * h), ring(k, f * h)]; p.put('coin', X, np.tile([0, 0, f], (2 * m, 1)), uv('coin', .5 + f * X[:, 0] / (2 * R), .5 - X[:, 1] / (2 * R)), 1., strip)
    for za, ra, zb, rb, na, nb in ((h, .93, h * .45, 1, 1, .2), (h * .45, 1, -h * .45, 1, .2, -.2), (-h * .45, 1, -h, .93, -.2, -1)): p.put('gold', np.r_[ring(R * ra, za), ring(R * rb, zb)], np.r_[side(1, na), side(1, nb)], uv('gold', np.tile(a / TAU, 2), np.r_[np.full(m, .2), np.full(m, .5)]), 1.1, strip)
    for i in range(4):
        with p.at(0, 0, 0, rz=i * PI / 2): p.put('gold', [(-q, q, h), (q, q, h), (q, q, -h), (-q, q, -h)], np.tile([0, -1, 0], (4, 1)), uv('gold', [0, .1, .1, 0], [.5, .5, .9, .9]), .7, [[0, 1, 2], [0, 2, 3]])
@piece(lo=False, reach=.3)
def dumpling(p):
    # a folded half moon: fat belly, soft pleats, a wavy rim
    Z = np.array([(0, 0), (.60, .0), (.93, .12), (1.0, .28), (.84, .48), (.54, .64), (.26, .74), (.12, .84), (.10, 1.06), (0, 1.12), (-.10, 1.06), (-.12, .84), (-.26, .74), (-.54, .64), (-.84, .48), (-1.0, .28), (-.93, .12), (-.60, 0), (0, 0)]); t = np.linspace(0, 1, len(Z)); fold = lambda v: np.interp(v, [0, .20, .32, .42, .58, .68, .80, 1], [0, 0, .9, 1, 1, .9, 0, 0])
    def f(u, v):
        a = (u - .5) * PI * .985; k = np.cos(a) ** .62; w = np.cos(u * TAU * 7); z = np.interp(v, t, Z[:, 0]); y = np.interp(v, t, Z[:, 1]); d = fold(v) * w; fin = np.abs(z) < .3
        return .42 * np.sin(a) * (1 + .05 * y), -.20 + k * (.41 * y) + .16 * np.sin(a) ** 4 + .010 * d * fin, .24 * k * z * (1 + .13 * d * (~fin)) + .026 * d * fin * k + .10 * k - .07
    p.skin(f, 36, 18, 'dough', lambda a, b: (a, b), tint=lambda a, b: 1.02 + .10 * fold(b) * np.cos(a * TAU * 7))
@piece(ground=0, remap=dict(metal='wood', stone='wood'), reach=.6)
def banner(p):
    p.lathe([(.10, .16), (.18, .13), (.21, .07), (.21, 0)], 12, 'stone', b=.015); p.lathe([(.045, 4.25), (.06, 2.2), (.07, .14)], 9, 'lacquer', soft=60); knob(p, 0, 4.25, 0, .075, 'gold', 10)
    p.sweep([(-.72, 4.02, .08), (.72, 4.02, .08)], [(.026 * math.cos(a), .026 * math.sin(a)) for a in np.arange(6) * TAU / 6], 'lacquer', soft=80); [knob(p, x, 3.99, .08, .03, 'gold', 6) for x in (-.72, .72)]
    f = lambda u, v: ((u - .5) * 1.16 * (1 - .03 * np.sin(v * 7)), 3.99 - v * 2.55 * (1 - .0 * u) + .05 * np.sin(u * 6.3) * v, .10 + .10 * np.sin(u * 5.5 + v * 5) * v ** .7 + .10 * v * v); p.skin(f, 4 if p.lo else 8, 5 if p.lo else 14, 'banner', lambda a, b: (a, b), both=True, tint=1.1)
    for x in (-.5, .5) if not p.lo else []: q = f(np.float64(x + .5 if x > 0 else 0.02), np.float64(1.0)); tassel(p, q[0], q[1], q[2], .28, .035)
    for y in (3.7, .55): p.lathe([(.062, y + .05), (.08, y + .04), (.08, y - .04), (.062, y - .05)], 9, 'gold', b=.006)
@piece(ground=-1.0, remap=dict(metal='wood', stone='wood'), reach=.5)
def crate(p):
    for s in range(4):
        with p.at(0, -.5, 0, ry=s * PI / 2):
            for i in range(4): p.box((0, -.36 + i * .24, .455), (.90, .232, .05), 'plank', b=.010, faces='xXyYZ', grain=0, tint=p.r.uniform(.84, 1.06))
            p.box((.455, 0, .455), (.09, 1.0, .09), 'wood', b=.012, grain=1, tint=1.25)
            for y in (-.455, .455): p.box((0, y, .463), (.82, .09, .075), 'wood', b=.012, grain=0, tint=1.25, faces='yYZ')
            if not p.lo: p.sweep([(-.40, -.40, .488), (.40, .40, .488)], [(-.045, -.012), (.045, -.012), (.045, .012), (-.045, .012)], 'wood', up=(0, 0, 1), cap=False, tint=1.2); [p.box((.44, y, .44), (.15, .13, .15), 'bronze', b=.012, faces='xXyYzZ') for y in (-.44, .44)]
    for i in range(4): p.box((0, -.025, -.36 + i * .24), (.96, .05, .232), 'plank', b=.010, faces='xXYzZ', grain=0, tint=p.r.uniform(.88, 1.06))
    p.box((0, -.98, 0), (.9, .04, .9), 'wood', b=0, faces='y')
@piece(ground=0, reach=1.4, remap=dict(metal='roof', stone='roof', wood='roof'))
def teapot_giant(p):
    B = [(1.02, 3.86), (1.10, 3.74), (1.25, 3.62), (1.72, 3.30), (2.16, 2.78), (2.34, 2.20), (2.30, 1.65), (2.02, 1.05), (1.52, .62), (1.25, .48)]; V = np.r_[0, np.cumsum([math.dist(B[i], B[i + 1]) for i in range(len(B) - 1)])]; V /= V[-1]
    A = np.linspace(0, TAU, 37 if not p.lo else 15)
    for i in range(len(B) - 1):
        for k in range(len(A) - 1):
            Q, N, U = [], [], []
            for j, a in ((i, A[k]), (i, A[k + 1]), (i + 1, A[k + 1]), (i + 1, A[k])):
                r, y = B[j]; Q.append((r * math.sin(a), y, r * math.cos(a))); t = np.array(B[min(j + 1, len(B) - 1)]) - np.array(B[max(j - 1, 0)]); N.append((-t[1] * math.sin(a), t[0], -t[1] * math.cos(a)))
            f0 = (k * 2 / (len(A) - 1)) % 1; U = uv('jar', [f0, f0 + 2 / (len(A) - 1)] + [f0 + 2 / (len(A) - 1), f0], [V[i], V[i], V[i + 1], V[i + 1]]); p.put('jar', Q, N, U, .98, [[0, 1, 2], [0, 2, 3]])
    p.lathe([(1.20, .55), (1.42, .46), (1.42, .20), (1.62, .06), (1.62, 0)], 26, 'gold', b=.03); p.lathe([(0, 4.52), (.45, 4.46), (.92, 4.18), (1.10, 3.98), (1.16, 3.90), (1.08, 3.84)], 26, 'jade', b=.02, soft=45); p.lathe([(1.13, 4.0), (1.19, 3.95), (1.19, 3.86), (1.10, 3.80)], 26, 'gold', b=.015); knob(p, 0, 4.48, 0, .30, 'gold', 14)
    P = [(1.9, 1.7, 0), (2.7, 2.0, 0), (3.15, 2.75, 0), (3.45, 3.45, 0), (3.95, 3.85, 0)]; n = 5 if p.lo else 13; q = np.linspace(0, 4, n); X = [[np.interp(t, range(5), [k[i] for k in P]) for i in range(3)] for t in q]; X = np.array(X); 
    for _ in range(2): X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
    s = np.interp(q, range(5), [.62, .46, .32, .24, .25]); p.sweep(X, [(math.cos(a), math.sin(a)) for a in np.arange(12 if not p.lo else 7) * TAU / (12 if not p.lo else 7)], 'jade', scale=s, soft=80, up=(0, 0, 1)); p.sweep([X[-2] * .4 + X[-1] * .6, X[-1] + (X[-1] - X[-2]) * .12], [(.31 * math.cos(a), .31 * math.sin(a)) for a in np.arange(12) * TAU / 12], 'gold', soft=80, up=(0, 0, 1))
    H = np.array([(-1.50, 3.28), (-1.95, 3.72), (-2.65, 3.80), (-3.20, 3.40), (-3.42, 2.70), (-3.22, 2.05), (-2.75, 1.62), (-2.05, 1.45)]); t = np.linspace(0, 7, 7 if p.lo else 20); H = np.c_[np.interp(t, range(8), H[:, 0]), np.interp(t, range(8), H[:, 1]), 0 * t]
    for _ in range(0 if p.lo else 4): H[1:-1] = (H[:-2] + 2 * H[1:-1] + H[2:]) / 4
    p.sweep(H, [(-.15, -.13), (0, -.17), (.15, -.13), (.19, 0), (.15, .13), (0, .17), (-.15, .13), (-.19, 0)], 'jade', up=(0, 0, 1), soft=60, scale=np.interp(t, [0, 1.5, 6, 7], [1.25, 1, 1, 1.3])); curl(p, -2.05, 3.90, .10, .17, 1.1, .30, .13, 'gold', -1, .5, 16)
@piece(ground=0, reach=.7, remap=dict(stone='wood'))
def checkpoint(p):
    ringstones(p, .50, .98, .16, 8, d=.14, b=.02, k=3); 
    with p.at(0, .15, 0): medal(p, .49, 0, 'ginkgo', 20)
    p.lathe([(.94, .12), (.92, .06), (1.0, .05), (1.0, 0)], 24, 'mossy', b=.012)
    for x in (-.70, .70): post(p, x, 0, .14, 2.34, .072, seg=10, foot=False); p.box((x, .24, 0), (.24, .20, .34), 'stone', b=.025); 
    p.box((0, 2.20, 0), (1.44, .16, .13), 'lacquer', b=.02, grain=0); p.box((0, 1.98, 0), (1.30, .07, .07), 'lacquer', b=.01, grain=0)
    hiproof(p, 1.02, .42, .70, 2.36, 2.60, w=.17, L=.13, E=.06, nt=2, hb=.035, ridge=.045, sof=.7); 
    for s in (-1, 1): bracket(p, s * .62, 2.12, 0, .30, 0 if s < 0 else PI, w=.06)
    # the bell
    p.sweep([(.05 * math.sin(a), 1.92 + .06 * math.cos(a), 0) for a in np.arange(10) * TAU / 10], [(.017 * math.cos(t), .017 * math.sin(t)) for t in np.arange(5) * TAU / 5], 'gold', up=(0, 0, 1), closed=True)
    p.lathe([(0, 1.87), (.14, 1.85), (.24, 1.77), (.29, 1.64), (.30, 1.60), (.315, 1.42, 'engr', dict(n=5)), (.32, 1.38), (.335, 1.20), (.38, 1.06), (.41, 1.02), (.41, .97), (.36, .97), (.30, 1.10), (0, 1.35)], 22, 'bronze', b=0, soft=45)
    for y, r in ((1.60, .305), (1.40, .325), (1.09, .375)): p.lathe([(r - .01, y + .018), (r + .012, y + .012), (r + .012, y - .012), (r - .01, y - .018)], 18, 'gold', b=0) if not p.lo else None
    for f in (1, -1): goldleaf(p, 0, 1.28, f * .325, .10, .02, face=f)
    p.tube([(0, 1.35, 0), (0, .98, 0)], .012, 'rope', 5, cap=False); p.lathe([(0, 1.0), (.05, .97), (.06, .92), (0, .87)], 8, 'gold', b=0, soft=80); tassel(p, 0, .88, 0, .30, .045)

# ------------------------------------------------------------------ writing it down
def glb(items, extra):
    """A GLB with our own packing (half the size of plain numbers after gzip; pieces.js unpacks it): steps between points instead of places,
    low and high bytes apart. Places in 1/1024 m, picture places in 1/2048 and 1/4096, colours in 48 steps, triangles counted back from the newest point."""
    zz = lambda a: ((a << 1) ^ (a >> 31)); step = lambda a: np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), int)); S = [[], [], [], [], []]; info = {}; nv = 0
    def two(a): a = zz(a).astype('<u2'); return a.view('u1').reshape(len(a), -1).T.tobytes()                      # x low, x high, y low ...
    for name, parts in items:
        info[name] = []
        for k in sorted(parts):
            P, N, U, C, T = parts[k]; P = np.round(P * 1024).astype(int); N = np.clip(np.round(unit(N) * 127), -127, 127).astype(int); U = np.round(U * [2048, 4096]).astype(int); C = np.clip(np.round(np.clip(C, 0, 1) * 48), 0, 48).astype(int); assert abs(P).max() < 32000 and abs(U).max() < 32000, name
            _, first, inv = np.unique(np.concatenate([P, N, U, C], 1), axis=0, return_index=True, return_inverse=True); T = inv.reshape(-1)[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; od = {}; idx = np.array([od.setdefault(int(v), len(od)) for v in T.reshape(-1)]); f = first[np.fromiter(od.keys(), int)]; assert len(f) < 65536, name
            S[0].append(two(step(P[f]))); S[1].append((step(N[f]) & 255).astype('u1').T.tobytes()); S[2].append(two(step(U[f]))); S[3].append(C[f].astype('u1').tobytes()); S[4].append((np.maximum.accumulate(np.r_[-1, idx[:-1]]) + 1 - idx).astype('<u2').view('u1').reshape(-1, 2).T.tobytes()); info[name].append([k, len(f), len(idx)]); nv += len(f)
    B, bv = bytearray(), []
    for l in S: d = b''.join(l); bv.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d))); B += d + bytes(-len(d) % 4)
    j = dict(asset=dict(version='2.0', generator='garden.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='garden', extras=dict(pieces=info, at=extra))], bufferViews=bv, buffers=[dict(byteLength=len(B))]); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); print('points', nv)
    return struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(B)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(B), 0x004E4942) + bytes(B)
def build(name, lo, rays):
    f, o, _ = PIECES[name]; p = Piece(name, lo, **o); f(p); return p, p.bake(rays)
def to_blend(items, path):
    """the same pieces as a Blender file, to look at or change by hand"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (name, parts) in enumerate(items):
        me = bpy.data.meshes.new(name); P = np.concatenate([v[0] for v in parts.values()]); o = np.cumsum([0] + [len(v[0]) for v in parts.values()]); T = np.concatenate([v[4] + o[k] for k, v in enumerate(parts.values())]); U = np.concatenate([v[2] for v in parts.values()]); me.from_pydata(P[:, [0, 2, 1]] * [1, -1, 1], [], T.tolist()); L = me.uv_layers.new(); L.data.foreach_set('uv', (U[T.reshape(-1)] * [1, -1] + [0, 1]).ravel()); ob = bpy.data.objects.new(name, me); ob.location = ((i % 10) * 9, (i // 10) * -12, 0); bpy.context.scene.collection.objects.link(ob)
    bpy.ops.wm.save_as_mainfile(filepath=path)
if __name__ == '__main__':
    A = sys.argv[1:]; opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else None; rays = 12 if '--fast' in A else 40; items, extra, tot = [], {}, [0, 0]
    for name, (f, o, lo) in PIECES.items():
        if only and not any(name == q or name.startswith(q + '_bits') for q in only): continue
        n = []
        for l in ((False, True) if lo else (False,)):
            p, parts = build(name, l, rays); nm = name + ('_lo' if l else ''); t = sum(len(v[4]) for v in parts.values())
            if l and n[0] < 300: continue
            n.append(t); items.append((nm, parts)); tot[l] += t
            if hasattr(p, 'at0'): extra[nm] = [round(float(v), 4) for v in p.at0]
        lo_, hi = np.min([v[0].min(0) for v in items[-1][1].values()], 0), np.max([v[0].max(0) for v in items[-1][1].values()], 0); print(f'{name:18s} tris {n}  {" ".join(sorted(items[-1][1]))}  x {lo_[0]:.2f} {hi[0]:.2f} y {lo_[1]:.2f} {hi[1]:.2f} z {lo_[2]:.2f} {hi[2]:.2f}', flush=True)
    d = gzip.compress(glb(items, extra), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
    if opt('--blend'): to_blend(items, opt('--blend'))
