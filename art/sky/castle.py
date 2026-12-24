"""THE SKY CASTLE - all its models, for web/sky/places/castle.js: the climb (sk_...), the castle outside (ck_...), its rooms (ci_...) and the village (cv_...).

    python castle_tex.py ../../web/sky/assets                          the painted sheet
    python castle.py ../../web/sky/assets/castle.pack [--only name,name] [--fast]     the models (python with bpy)
    python castle.py out.pack --only name,name --into ../../web/sky/assets/castle.pack     only these are made again, all the others stay as they are in that pack
Shapes: garden_kit.py. Sizes and origins are the contract in places/castle.js: x east, y up, z south; a room has its origin in the middle of its floor of the castle.
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import garden_kit as K, castle_tex
from garden_kit import *
import garden as G
castle_tex.lend(K.REG, K.KIND, K.UNITS); REG = K.REG; PI, TAU = math.pi, 2 * math.pi; PIECES = {}; sin, cos = math.sin, math.cos
def piece(ground=None, lo=True, reach=1.4, dark=1.0):
    def d(f): PIECES[f.__name__] = (f, dict(ground=ground, reach=reach, dark=dark), lo); return f
    return d
C = lambda *a: np.array(a, float)
RUGB, RUGG = C(.50, .50, .55), C(.48, .62, .42); RED, BLUE, CREAM, GREEN, WINE, NAVY = C(.80, .24, .24), C(.27, .47, .76), C(1, .95, .84), C(.36, .58, .34), C(.62, .20, .28), C(.25, .36, .60)
F01, F12, F23 = 6.4, 8.8, 13.8                                      # from floor to floor (places/castle.js: F0..F3)

# ------------------------------------------------------------------ more tools
def rect(p, o, u, v, lu, lv, tile='stone', n=None, tint=1., step=3., off=0., k=1.):
    """a flat wall in strips as high as the picture, so the stones keep their size; o = corner, u = along, v = up"""
    if lu <= .01 or lv <= .01: return
    o, u, v = V3(*o), V3(*u), V3(*v); Lu, Lv = REG[tile][4] * k, REG[tile][5] * k * .985; m = max(1, math.ceil(lv / Lv - .02)); a = np.linspace(0, lu, max(1, 1 if p.lo else math.ceil(lu / step)) + 1); n = V3(*n) if n is not None else np.cross(u, v)
    for i in range(m):
        y0, y1 = i * lv / m, (i + 1) * lv / m; h = min(1, (y1 - y0) / Lv); P = np.concatenate([o + u * a[:, None] + v * y for y in (y0, y1)]); U = np.concatenate([uv(tile, off + a / Lu, np.full(len(a), q)) for q in (1, 1 - h)]); j = np.arange(len(a) - 1); q = len(a)
        p.put(tile, P, np.tile(n, (2 * q, 1)), U, BASE * np.asarray(tint, float) * np.ones((2 * q, 3)), np.concatenate([np.stack([j, j + 1, j + q], 1), np.stack([j + 1, j + q + 1, j + q], 1)]))
def pic(p, c, u, v, w, h, tile, tint=1., both=False, fit=(0, 1, 0, 1)):
    """one picture of the sheet: c = its middle"""
    c, u, v = V3(*c), V3(*u), V3(*v); n = np.cross(u, v); P = [c - u * w / 2 - v * h / 2, c + u * w / 2 - v * h / 2, c + u * w / 2 + v * h / 2, c - u * w / 2 + v * h / 2]; a, b, d, e = fit
    for s in ((1, -1) if both else (1,)): p.put(tile, P, [n * s] * 4, uv(tile, [a, b, b, a], [e, e, d, d]), BASE * 1.08 * np.asarray(tint, float) * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]])
def tower(p, x, z, r0, r1, y0, y1, seg=14, tint=1., tile='stone'):
    m = max(1, math.ceil((y1 - y0) / (REG[tile][5] * .98))); m = max(1, m // 2) if p.lo else m
    with p.at(x, 0, z): p.lathe([(r1, y1)] + [(r1 + (r0 - r1) * i / m, y1 + (y0 - y1) * i / m, tile, {'v': 0.}) for i in range(1, m + 1)], seg, tile, b=0, soft=80, tint=tint, u0=.1)
def cone(p, x, z, r, y, h, tile='blue', seg=14, kick=.16, flag=None, knob=.16):
    """a pointed roof with rings of tiles and a little curl at the foot"""
    ln = math.hypot(r, h); m = max(3, math.ceil(ln / .98)); m = max(3, m // 2) if p.lo else m; T = [i / m for i in range(m + 1)]; R = lambda t: r * (t * (1 - kick) + kick * t ** 5) + .03
    with p.at(x, y, z):
        p.lathe([(R(0), h)] + [(R(t), h * (1 - t), tile, {'v': 0.}) for t in T[1:]] + [(r * .80, -.12, 'wood', {'tint': .6})], seg, tile, b=0, soft=50, u0=.2)
        p.lathe([(0, h + 1.0), (.05, h + .95), (.05, h + knob * 2.4), (knob, h + knob * 1.6), (knob * .9, h + knob * .4), (.06, h - .1)], 8, 'gold', b=0, soft=60)
        if flag is not None: pennant(p, 0, h + .3, 0, 1.9, .8, flag)
def pennant(p, x, y, z, L=1.8, w=.7, tint=RED, h=1.5):
    p.tube([(x, y, z), (x, y + h, z)], .035, 'gold', 5); a = np.linspace(0, 1, 3 if p.lo else 7); top = [V3(x + .03 + L * t, y + h - .05 - .10 * t + .10 * sin(t * 5), z + .16 * sin(t * 6) * t) for t in a]; bot = [q - V3(0, w * (1 - .92 * t), 0) for q, t in zip(top, a)]; n = len(a); P = np.r_[top, bot]; I = np.arange(n - 1); T = np.concatenate([np.stack([I, I + 1, I + n], 1), np.stack([I + 1, I + n + 1, I + n], 1)])
    for s in (1, -1): p.put('cloth', P, np.tile([0, 0, s], (2 * n, 1)), uv('cloth', np.r_[a, a] * .3, np.r_[np.zeros(n), np.ones(n)]), 1.05 * np.asarray(tint) * np.ones((2 * n, 3)), T)
def merlons(p, pts, y, w=.8, h=.85, d=.42, gap=.7, tint=1., closed=True):
    """teeth on a wall along these points (x, z)"""
    Q = [V3(a, 0, b) for a, b in pts]
    for a, b in zip(Q, Q[1:] + Q[:1] if closed else Q[1:]):
        l = np.linalg.norm(b - a); n = max(1, round(l / (w + gap))); u = (b - a) / l
        for i in range(n): c = a + u * (i + .5) * l / n; p.box((c[0], y + h / 2, c[2]), (w if abs(u[0]) > .5 else d, h, d if abs(u[0]) > .5 else w), 'stone', b=.05, faces='xXYzZ', tint=tint, off=(.1 * i % 1, .1))
def ringteeth(p, x, z, r, y, n, w=.62, h=.8, d=.36, tint=1.):
    for i in range(n):
        with p.at(x, y, z, ry=(i + .5) * TAU / n): p.box((0, h / 2, r - d / 2), (w, h, d), 'stone', b=.04, faces='xXYzZ', tint=tint, off=(.1 * i % 1, .1))
def crown(p, x, z, r, y, out=.45, h=1.0, n=10, seg=14, roof=None):
    """the widened top of a tower: brackets, a band of arches, teeth"""
    with p.at(x, y, z): p.lathe([(r + out, h), (r + out, .42, 'stone', {'v': 0.}), (r + out, 0, 'trim', {'n': 24}), (r + .02, -.55, 'stone', {'v': .4})], seg, 'stone', b=0, soft=40); p.lathe([(0, h * .55), (r + out - .05, h * .55, 'slab', {'v': 0.})], seg, 'slab', b=0)
    if n: ringteeth(p, x, z, r + out, y + h, n)
def slit(p, x, y, z, ry, w=.5, h=1.3, tile='pane', r=0):
    """a small lit window in a frame, looking to +z after the turn"""
    with p.at(x, y, z, ry=ry):
        pic(p, (0, 0, r + .05), (1, 0, 0), (0, 1, 0), w, h, tile)
        if not p.lo:
            for s in (-1, 1): p.box((s * (w / 2 + .09), 0, r + .04), (.2, h + .2, .22), 'stone', b=.03, tint=1.06, faces='xXYyZ')
            p.box((0, h / 2 + .13, r + .05), (w + .5, .26, .28), 'stone', b=.04, tint=1.1, faces='xXYyZ'); p.box((0, -h / 2 - .1, r + .07), (w + .6, .18, .34), 'stone', b=.04, tint=1.1, faces='xXYyZ')
def grid(p, P, tile, U, tint=1.):
    a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); q = P[:, 1] - P[:, -2]; b[:, 0] = b[:, -1] = q / 2; N = np.cross(a, b); s = np.sign((N * (P - P.mean((0, 1)))).sum()) or 1; N = unit(N * s); m, k = P.shape[:2]; I = np.arange(m * k).reshape(m, k)
    p.put(tile, P.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), np.minimum(BASE * np.asarray(tint, float) * np.ones((m * k, 3)), 1), np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]))
def rock(p, r, deep, seg=14, rings=6, seed=1, rough=.10, x=0, y=0, z=0, grass=True, k=1., tip=.12, belly=.5, lumps=0):
    """a floating rock: flat and green on top, hanging down to points"""
    if p.lo: seg, rings = max(7, int(seg * .6)), max(3, rings // 2)
    q = np.random.default_rng(seed); A = np.linspace(0, TAU, seg + 1); f = lambda s: sum(q.normal(0, 1) * np.sin(j * A + q.uniform(0, 6)) for j in (2, 3, 5)) * s; e = 1 + f(rough * .28); P = []; t = np.linspace(0, 1, rings)
    for i, a in enumerate(t): w = (1 - a) ** belly * (1 - tip) + tip * (1 - a * .7); n = 1 + f(rough * .5) * min(1, a * 3); n[-1] = n[0]; rr = r * e * w * n; P.append(np.stack([x + rr * np.sin(A), y - .22 * r ** .3 - deep * a ** 1.15 * (1 + (f(.05) if 0 < a < 1 else 0 * A)), z + rr * np.cos(A)], 1))
    P = np.array(P); P[:, -1] = P[:, 0]; Lu = REG['rock'][4] * k; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P.mean(1), axis=0), axis=1))]; V = np.abs((np.arange(rings) * .9 + .05) % 2 - 1); w = max(1, round(TAU * r / Lu)); grid(p, P, 'rock', uv('rock', np.arange(seg + 1)[None] / seg * w + .13 * np.arange(rings)[:, None], V[:, None] * np.ones((1, seg + 1))), 1 - .22 * t[:, None, None].repeat(seg + 1, 1).reshape(-1, 1))
    if grass is not None:
        g = 'grass' if grass else 'slab'; E = [np.stack([x + r * e * c * np.sin(A), np.full(seg + 1, y + h), z + r * e * c * np.cos(A)], 1) for c, h in ((.985, 0), (1.03, -.10), (1.0, -.26 * max(1, r ** .3)))]
        for a, b, nn in ((E[0], E[1], (0, 1, 0)), (E[1], E[2], None)): p.put(g, np.r_[a, b], np.r_[[(0, 1, 0)] * (seg + 1), np.stack([np.sin(A), 0 * A + .25, np.cos(A)], 1)] if nn else np.tile(np.stack([np.sin(A), 0 * A + .1, np.cos(A)], 1), (2, 1)), np.r_[uv(g, A * r / 10, 0 * A + .1), uv(g, A * r / 10, 0 * A + .5)], BASE, [t for i in range(seg) for t in ([i, i + 1, i + seg + 1], [i + 1, i + seg + 2, i + seg + 1])])
        n = 1 if r < 5 else 4; R = [np.stack([x + r * e * .985 * c * np.sin(A), np.full(seg + 1, y), z + r * e * .985 * c * np.cos(A)], 1) for c in np.linspace(1, 0, n + 1)]; tri = lambda v: .04 + .92 * np.abs((v / REG[g][5]) % 2 - 1)
        for a, b in zip(R, R[1:]): p.put(g, np.r_[a, b], [(0, 1, 0)] * (2 * seg + 2), np.r_[uv(g, a[:, 0] / REG[g][4], tri(a[:, 2])), uv(g, b[:, 0] / REG[g][4], tri(b[:, 2]))], BASE * 1.05, [t for i in range(seg) for t in ([i, i + 1, i + seg + 1], [i + 1, i + seg + 2, i + seg + 1])])
    for i in range(0 if p.lo else lumps): a, b = q.uniform(0, TAU), q.uniform(.45, .85); s = r * q.uniform(.10, .2); rock(p, s, s * q.uniform(2, 3.6), 7, 4, seed + 50 + i, .2, x + sin(a) * r * b, y - deep * q.uniform(.25, .5), z + cos(a) * r * b, None, k)
def bands(p, x, z, r, y, h=.3, tint=1.1, seg=14):
    with p.at(x, y, z): p.lathe([(r + .16, h), (r + .16, 0, 'stone', {'v': .1}), (r, -.12, 'stone', {'v': .5})], seg, 'stone', b=0, soft=40, tint=tint); p.lathe([(r, h + .1), (r + .16, h, 'stone', {'v': .2})], seg, 'stone', b=0, tint=tint)
def pyr(p, x, z, a, y, h, tile, top=.05, b=None):
    """a roof with four sides over a square 2a"""
    b = b or a; m = math.ceil(math.hypot(h, a) / .98); m = max(3, m // 2) if p.lo else m
    for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        w = b if sx else a; d = a if sx else b; n = unit(V3(sx * h, d, sz * h)); u = V3(-sz, 0, sx)
        for i in range(m):
            t0, t1 = i / m, (i + 1) / m; q = [(1 - t) + top * t for t in (t0, t1)]; P = [V3(x, y + h * t, z) + V3(sx, 0, sz) * d * k + u * w * k * s for t, k in zip((t0, t1), q) for s in (-1, 1)]; p.put(tile, P, [n] * 4, uv(tile, [(-w * q[0]) / 10.24, w * q[0] / 10.24, -w * q[1] / 10.24, w * q[1] / 10.24], [1, 1, 0, 0]), BASE, [[0, 1, 3], [0, 3, 2]])
    if not p.lo: p.box((x, y - .1, z), (2 * a + .1, .2, 2 * b + .1), 'wood', b=.03, tint=.75)

# ------------------------------------------------------------------ the climb
@piece()
def sk_rock(p): rock(p, 1.6, 2.5, 13, 6, 3, .16)
@piece()
def sk_isle(p): rock(p, 3.6, 4.3, 18, 7, 5, .12, lumps=4)
@piece()
def sk_seat(p):
    p.box((0, -.12, 0), (2.5, .24, 2.5), 'wood', b=.04, n=(3, 1, 3), grain=0, tint=1.08)
    for s in (-1, 1): p.box((s * 1.2, -.2, 0), (.16, .3, 2.56), 'gold', b=.03); p.box((0, -.2, s * 1.2), (2.56, .3, .16), 'cloth', b=.03, tint=RED)
def chain(p, a, b, r=.05, link=.42):
    a, b = V3(*a), V3(*b); n = 2 if p.lo else max(2, int(np.linalg.norm(b - a) / link) * 2); t = np.linspace(0, 1, n + 1); p.sweep([a + (b - a) * q for q in t], [(r, 0), (0, r), (-r, 0), (0, -r)], 'iron', up=(0, 0, 1), scale=[[1.7, .6] if i % 4 == 1 else [.6, 1.7] if i % 4 == 3 else [.45, .45] for i in range(n + 1)] if not p.lo else None, soft=20)
@piece()
def sk_step(p): # a round step that slides out of the tower wall; +z is outward, the tail stays in the wall
    p.lathe([(0, 0), (.95, 0, 'slab', {'flat': 1.}), (1.05, .02, 'gold'), (1.3, 0, 'slab', {'v': 0.}), (1.3, -.3, 'trim', {'n': 12}), (1.12, -.5, 'stone', {'v': .3}), (0, -.5, 'stone')], 18, 'slab', b=0, soft=40); p.box((0, -.27, -1.5), (1.7, .4, 2.4), 'stone', b=.04, tint=1.08)
@piece()
def sk_ram(p): # a lacquered drum that comes out of the wall and pushes; its top at y = 0
    with p.at(0, -1, 0, rx=PI / 2):
        p.lathe([(0, 1.12), (.3, 1.06, 'gold'), (.34, .95, 'gold'), (.8, .95, 'cloth', {'tint': RED * 1.15}), (.95, .8, 'gold'), (.95, .55, 'gold'), (.9, .5, 'gold'), (.9, -2.6, 'wood', {'tint': C(1.1, .5, .42)})], 16, 'gold', b=0, soft=40)
        if not p.lo: [p.lathe([(0, 1.03), (.07, 1.0), (.09, .94)], 6, 'gold', b=0, soft=80, squash=(1, 1)) if False else p.box((.58 * sin(a), .97, .58 * cos(a)), (.13, .1, .13), 'gold', b=.03) for a in np.arange(8) * TAU / 8]
@piece()
def sk_door(p): # the door of a temple that falls flat and lies there as a bridge: from the hinge x = 0 to x = 7.6, top y = 0
    p.box((3.8, -.2, 0), (7.6, .36, 2.5), 'wood', b=.05, n=(4, 1, 2), grain=0, tint=C(1.15, .5, .42))
    for z in (-1, 1): p.box((3.8, -.21, z * 1.27), (7.7, .42, .18), 'gold', b=.03)
    for x in (.12, 3.8, 7.5): p.box((x, -.21, 0), (.2, .43, 2.6), 'gold', b=.03)
    if not p.lo:
        for x in (.95, 1.95, 2.95, 4.65, 5.65, 6.65):
            for z in (-.75, 0, .75): p.box((x, 0, z), (.2, .07, .2), 'gold', b=.03)
@piece()
def sk_beam(p): # a beam that turns about its middle: 14 x 1.4
    p.box((0, -.24, 0), (13.6, .46, 1.36), 'wood', b=.05, n=(6, 1, 1), grain=0, tint=1.12); p.lathe([(0, .03), (.62, .03, 'gold'), (.68, -.02, 'gold')], 14, 'gold', b=0); p.lathe([(1.15, -.48), (1.0, -1.5, 'stone', {'v': .4}), (.4, -1.9, 'stone')], 12, 'stone', b=0)
    for s in (-1, 1): p.box((s * 6.85, -.25, 0), (.34, .52, 1.44), 'gold', b=.04); p.box((s * 3.4, -.25, 0), (.3, .5, 1.42), 'cloth', b=.03, tint=RED)
@piece(reach=2)
def sk_spiral(p): # the path round the first tower: from 76 to -204 degrees, 7.8 up, 4.5 to 6.5 from the middle
    n = 16 if p.lo else 40; a = np.radians(np.linspace(76, -204, n + 1)); h = np.linspace(0, 7.8, n + 1); X = [(5.5 * sin(q), y, 5.5 * cos(q)) for q, y in zip(a, h)]
    p.sweep(X, [(-1, 0), (1, 0), (1, -.3), (-1, -.8)], 'slab', soft=25, fit=None); p.sweep([(6.46 * sin(q), y + .02, 6.46 * cos(q)) for q, y in zip(a, h)], [(-.09, -.3), (.09, -.3), (.09, .07), (-.09, .07)], 'gold', soft=20)
    if not p.lo:
        for i in range(2, n, 5):
            with p.at(0, h[i], 0, ry=a[i]): p.sweep([(0, -.5, 6.1), (0, -1.1, 5.4), (0, -2.0, 4.5)], [(-.15, -.16), (.15, -.16), (.15, .16), (-.15, .16)], 'stone')
@piece()
def sk_deck(p): p.box((0, -.13, 0), (4, .26, 4), 'slab', b=.05, n=(2, 1, 2), side='stone', grain=0); p.box((0, -.38, 0), (3.7, .26, 3.7), 'trim', b=.02, fit=1, faces='xXyzZ')
@piece()
def sk_ledge(p):
    p.lathe([(0, 0), (1.15, 0, 'slab', {'v': 0.}), (1.15, -.22, 'stone', {'v': 0.}), (.95, -.4, 'stone', {'v': .3})], 14, 'stone', soft=40)
    for s in (-1, 1): p.sweep([(s * .5, -.3, .55), (s * .5, -.75, .1), (s * .5, -1.5, -.7)], [(-.13, -.16), (.13, -.16), (.13, .16), (-.13, .16)], 'stone')
@piece()
def sk_butt(p): # 0.9 x 4.2 x 9: it is made longer
    for s in (-1, 1): rect(p, (s * .45, -9, -2.1 * s * -1 if False else (2.1 if s > 0 else -2.1)), (0, 0, -s), (0, 1, 0), 4.2, 9, n=(s, 0, 0))
    for s in (-1, 1): rect(p, (-.45 * s, -9, 2.1 * s), (s, 0, 0), (0, 1, 0), .9, 9, n=(0, 0, s))
    p.box((0, .02, 0), (1.15, .3, 4.45), 'stone', b=.07, tint=1.12, n=(1, 1, 3)); p.box((0, -9, 0), (1.15, .3, 4.45), 'stone', b=.07, tint=1.05)
    if not p.lo:
        for y in (-2.4, -4.8, -7.2): p.box((0, y, 0), (1.02, .24, 4.32), 'stone', b=.04, tint=1.1, off=(.2, .05))
@piece(ground=0)
def sk_bell(p):
    for s in (-1, 1): p.box((s * .55, 1.0, 0), (.14, 2.0, .14), 'wood', b=.02, grain=1); p.box((s * .55, .06, 0), (.24, .12, .7), 'stone', b=.03)
    p.box((0, 2.0, 0), (1.6, .14, .18), 'wood', b=.03, grain=0); pyr(p, 0, 0, .95, 2.12, .5, 'blue', .05, .42); p.lathe([(0, 1.86), (.06, 1.8), (.14, 1.72), (.2, 1.5), (.24, 1.36), (.33, 1.26), (.3, 1.24), (0, 1.3)], 12, 'gold', b=0, soft=60); p.tube([(0, 1.3, 0), (0, 1.0, 0)], .02, 'rope', 4); p.lathe([(0, 1.02), (.05, 1.0), (.05, .9), (0, .88)], 6, 'cloth', b=0, tint=RED)

# ------------------------------------------------------------------ the castle, seen from outside. origin: the middle of the ground floor (0, F0, -32)
X, ZH, HT = 15., 15.3, F01 + F12
@piece(reach=3, lo=True)
def ck_rock(p): rock(p, 24.6, 27, 44, 11, 31, .13, 0, -.12, 0, k=2.2, belly=.62, lumps=9); rock(p, 7, 14, 12, 6, 33, .2, -13, -9, 8, None, 2); rock(p, 6, 12, 12, 6, 34, .2, 14, -8, -6, None, 2); rock(p, 5, 9, 10, 5, 35, .2, 6, -7, 15, None, 2)
@piece(reach=2.2)
def ck_keep(p):
    G_ = 1.7; T = 1.0
    rect(p, (-X, 0, ZH), (1, 0, 0), (0, 1, 0), X - G_, HT, n=(0, 0, 1)); rect(p, (G_, 0, ZH), (1, 0, 0), (0, 1, 0), X - G_, HT, n=(0, 0, 1), off=.3); rect(p, (-G_, 3.6, ZH), (1, 0, 0), (0, 1, 0), 2 * G_, HT - 3.6, n=(0, 0, 1), off=.16)
    rect(p, (X, 0, -ZH), (-1, 0, 0), (0, 1, 0), 2 * X, HT, n=(0, 0, -1)); rect(p, (X, 0, ZH), (0, 0, -1), (0, 1, 0), 2 * ZH, HT, n=(1, 0, 0)); rect(p, (-X, 0, -ZH), (0, 0, 1), (0, 1, 0), 2 * ZH, HT, n=(-1, 0, 0))
    for y, w, h, t in ((.35, .34, .7, .92), (F01 - .1, .16, .36, 1.1), (HT - .15, .3, .5, 1.1)):
        for s in (-1, 1): p.box((s * X, y, 0), (w * 2, h, 2 * ZH + w * 2), 'stone', b=.06, tint=t, n=(1, 1, 5)); p.box((0, y, -ZH), (2 * X, h, w * 2), 'stone', b=.06, tint=t, n=(5, 1, 1))
        for a, b in (((-X, -2.2), (2.2, X)) if y < 1 else ((-X, X),)) if False else ([(-X, -2.2), (2.2, X)] if y < 1 else [(-X, X)]): p.box(((a + b) / 2, y, ZH), (b - a, h, w * 2), 'stone', b=.06, tint=t, n=(3, 1, 1))
    # the terrace on top: floor (not where the stairs come up) and the low wall with its teeth
    V0, V1, W0, W1 = -14.4, -7.2, 6.4, 13.6
    for a, b, c, d in ((-X, X, -ZH, W0), (-X, V0, W0, W1), (V1, X, W0, W1), (-X, X, W1, ZH)): rect(p, (a, HT, d), (1, 0, 0), (0, 0, -1), b - a, d - c, 'slab', (0, 1, 0), 1.0, 4, (a + X) / 10.24)
    for s in (-1, 1): p.box((s * X, HT + .5, 0), (.7, 1.1, 2 * ZH + .7), 'stone', b=.05, n=(1, 1, 5), tint=1.03); p.box((0, HT + .5, s * ZH), (2 * X, 1.1, .7), 'stone', b=.05, n=(5, 1, 1), tint=1.03)
    merlons(p, [(-X, -ZH), (X, -ZH), (X, ZH), (-X, ZH)], HT + 1.0, 1.05, .8, .7, .95)
    # windows: high coloured ones above, warm small ones below, a rose over the gate
    for s in (-1, 1):
        for z in (-11, -6.5, -2, 9.8): win(p, s * X, F01 + 3.6, z, s * PI / 2, 1.7, 4.4)
        for z in (-11.5, -7, -2.5, 3.5): slit(p, s * X, 2.7, z, s * PI / 2, .9, 1.5)
        for x in (4.2, 7.2) if False else (6.4, 10.4): slit(p, s * x, 2.7, ZH, 0, .8, 1.5); win(p, s * x, F01 + 3.6, ZH, 0, 1.4, 3.8)
        for x in (4, 9.6): win(p, s * x, F01 + 3.6, -ZH, PI, 1.6, 4.4)
    pic(p, (0, F01 + 4.6, ZH + .12), (1, 0, 0), (0, 1, 0), 4.2, 4.2, 'rose')
    with p.at(0, F01 + 4.6, ZH + .02, rx=PI / 2): p.lathe([(2.45, .3), (2.45, 0, 'stone', {'v': .1})], 20, 'stone', b=0); p.lathe([(1.98, .12), (2.05, .3, 'stone', {'v': .3}), (2.45, .3, 'stone', {'v': .1})], 20, 'stone', b=0, tint=1.1)
    for s in (-1, 1): pic(p, (s * 8.4, F01 + 3.2, ZH + .14), (1, 0, 0), (0, 1, 0), 1.7, 5, ('bannerb', 'bannerr')[s > 0])
    # props at the foot of the walls
    for s in (-1, 1):
        for z in (-13, -4.4, 6.4): p.box((s * (X + .5), 3.6, z), (1.2, 7.2, 1.3), 'stone', b=.08, taper=(1.7, 1), faces='xXYzZ', tint=.98, n=(1, 3, 1))
def win(p, x, y, z, ry, w, h):
    with p.at(x, y, z, ry=ry):
        pic(p, (0, 0, .06), (1, 0, 0), (0, 1, 0), w, h, 'glass')
        if p.lo: return
        for s in (-1, 1): p.box((s * (w / 2 + .1), -.25, .06), (.26, h - .3, .32), 'stone', b=.04, tint=1.1, faces='xXyYZ')
        a = np.linspace(0, PI, 9); p.sweep([((w / 2 + .1) * cos(q), h / 2 - .42 + .72 * sin(q), .06) for q in a], [(-.14, -.13), (.14, -.13), (.14, .16), (-.14, .16)], 'stone', up=(0, 0, 1), tint=1.12); p.box((0, -h / 2 - .1, .12), (w + .6, .24, .5), 'stone', b=.05, tint=1.1, faces='xXyYZ')
@piece()
def ck_turret(p): # a corner tower, r 2.6; its foot in the rock. origin 10 m above the ground floor. The roof: ck_capb, ck_capr
    with p.at(0, -10, 0):
        tower(p, 0, 0, 2.75, 2.5, -2, 20.4, 14); bands(p, 0, 0, 2.7, 1.2, .5); bands(p, 0, 0, 2.62, 9, .35); crown(p, 0, 0, 2.5, 20.4, .5, 1.1, 10); tower(p, 0, 0, 2.0, 2.0, 21, 23.2, 12)
        for i, (y, a) in enumerate(((5, .3), (5, 2.4), (12.5, 1.2), (12.5, 3.4), (17, .2), (17, 4.6), (22.2, .8), (22.2, 2.9), (22.2, 5))): slit(p, 0, y, 0, a, .5, 1.3 if y < 20 else .9, r=2.62 if y < 20 else 2.0)
@piece()
def ck_capb(p): cone(p, 0, 0, 2.75, 13.2, 7.6, 'blue', 14, flag=RED)
@piece()
def ck_capr(p): cone(p, 0, 0, 2.75, 13.2, 7.6, 'red', 14, flag=BLUE)
@piece()
def ck_spire(p): # a slender tower that grows out of a wall: from y = 0 up, a pointed foot below. The roof: ck_tipb, ck_tipr
    p.lathe([(1.35, 0), (1.15, -.8, 'stone', {'v': .3}), (.55, -2.4, 'stone', {'v': 0.}), (.02, -3.4, 'stone', {'v': .4})], 10, 'stone', b=0, soft=40); tower(p, 0, 0, 1.35, 1.25, 0, 7.6, 10); bands(p, 0, 0, 1.3, 0, .3, 1.1, 10); crown(p, 0, 0, 1.25, 7.6, .3, .5, 0, 10)
    for y, a in ((2, .4), (2, 3.5), (5.4, 1.6), (5.4, 5), (6.2, 0)): slit(p, 0, y, 0, a, .4, 1.0, r=1.3)
@piece()
def ck_tipb(p): cone(p, 0, 0, 1.75, 8.1, 6.2, 'blue', 10, flag=C(1, .8, .3), knob=.12)
@piece()
def ck_tipr(p): cone(p, 0, 0, 1.75, 8.1, 6.2, 'red', 10, flag=CREAM, knob=.12)
@piece(lo=False)
def ck_grid(p): # a gate of iron bars, 2.6 wide, 3.1 high; y = 0 at its foot
    for i in range(7): p.tube([(-1.2 + i * .4, -.02, 0), (-1.2 + i * .4, 3.1, 0)], .045, 'iron', 6); p.lathe([(0, .02), (.06, .2, 'iron')], 5, 'iron', b=0) if i == 3 else None
    for y in (.35, 1.2, 2.05, 2.9): p.box((0, y, 0), (2.6, .11, .13), 'iron', b=.02)
    for i in range(7):
        for y in (1.2, 2.05): p.box((-1.2 + i * .4, y, 0), (.12, .12, .17), 'gold', b=.02)
@piece()
def ck_gate(p): # the gate house. origin (0, F0, -16.7), looks to +z; the way in is 3.4 wide
    for s in (-1, 1):
        x = s * 3.9; tower(p, x, .5, 1.95, 1.8, -1.5, 9.4, 12); bands(p, x, .5, 1.92, .8, .4, 1.1, 12); crown(p, x, .5, 1.8, 9.4, .42, .9, 8, 12); tower(p, x, .5, 1.45, 1.45, 10, 11.6, 10); cone(p, x, .5, 2.05, 11.6, 5.6, 'red', 12, flag=(BLUE, C(1, .8, .3))[s > 0]); slit(p, x, 4.4, .5, 0, .5, 1.3, r=1.9); slit(p, x, 7.6, .5, 0, .5, 1.1, r=1.84); slit(p, x, 10.9, .5, 0, .5, .8, r=1.45)
        rect(p, (s * 1.7, 0, .9 if s < 0 else -.3), (0, 0, -1 if s < 0 else 1), (0, 1, 0), 1.2, 3.6, n=(-s, 0, 0)); torch(p, s * 2.05 if False else s * 2.3, 2.7, 1.75, 0)
    p.box((0, 5.0, .35), (4.2, 2.8, 1.1), 'stone', b=.06, n=(2, 2, 1)); a = np.linspace(0, PI, 11); p.sweep([(1.86 * cos(q), 2.2 + 1.5 * sin(q), .95) for q in a], [(-.22, -.16), (.22, -.16), (.22, .2), (-.22, .2)], 'stone', up=(0, 0, 1), tint=1.14)
    Q = [(1.7 * cos(q), 2.2 + 1.4 * sin(q)) for q in a]; o = len(Q)
    for i in range(o - 1): P = [(*Q[i], .9), (*Q[i + 1], .9), (Q[i + 1][0], 3.7, .9), (Q[i][0], 3.7, .9)]; p.put('stone', P, [(0, 0, 1)] * 4, uv('stone', [q[0] / 10.24 for q in P], [.5 - q[1] / 8 for q in P]), BASE, [[0, 1, 2], [0, 2, 3]]); P = [(*Q[i], .9), (*Q[i + 1], .9), (*Q[i + 1], -.3), (*Q[i], -.3)]; n = [(-q[0], -(q[1] - 2.2), 0) for q in (Q[i], Q[i + 1])]; p.put('stone', P, [n[0], n[1], n[1], n[0]], uv('stone', [.1, .15, .15, .1], [.1, .1, .6, .6]), BASE * .8, [[0, 1, 2], [0, 2, 3]])
    p.box((0, 6.5, .5), (4.6, .3, 1.5), 'stone', b=.05, tint=1.12); merlons(p, [(-2, 1.1), (2, 1.1)], 6.65, .6, .6, .3, .5, closed=False)
    for i in range(6): p.box((-1.4 + i * .56, 3.5, .5), (.1, 1.5, .1), 'iron', b=0); 
    for y in (3.3, 3.8): p.box((0, y, .5), (3.2, .1, .08), 'iron', b=0)
    pic(p, (0, 5.0, .92), (1, 0, 0), (0, 1, 0), 1.9, 1.9, 'shield')
def torch(p, x, y, z, ry, lit=True):
    with p.at(x, y, z, ry=ry):
        p.box((0, -.05, .04), (.16, .34, .08), 'iron', b=.02); p.tube([(0, -.1, .06), (0, .0, .22)], .03, 'iron', 5, cap=False); p.lathe([(.12, .22), (.09, 0, 'iron'), (.03, -.32, 'wood')], 7, 'iron', b=0) if False else None
        with p.at(0, 0, .24): p.lathe([(.05, .16), (.13, .16, 'iron'), (.08, -.02, 'iron'), (.03, -.34, 'wood')], 7, 'iron', b=0, soft=50)
        for a in (0, PI / 2): pic(p, (0, .40, .24), (cos(a), 0, sin(a)), (0, 1, 0), .30, .56, 'flame', 1.15, True)
@piece()
def ck_bridge(p): # from z = 0 (the round platform) to z = -9, 4.4 wide, along -z; origin on top
    p.box((0, -.15, -4.4), (4.6, .3, 9.4), 'slab', b=.05, n=(1, 1, 4), side='stone', grain=2); a = np.linspace(0, PI, 9)
    for s in (-1, 1): p.box((s * 2.35, .2, -4.4), (.3, .5, 9.4), 'stone', b=.05, n=(1, 1, 4), tint=1.08); P = [(s * 2.2, -.3 - 2.4 * (1 - sin(q)), -4.4 + 4.4 * cos(q)) for q in a]; n = len(a); U = [(s * 2.2, -.3, q[2]) for q in P]; p.put('stone', P + U, [(s, 0, 0)] * (2 * n), uv('stone', [q[2] / 10.24 for q in P + U], [-q[1] / 3 for q in P + U]), BASE, [t for i in range(n - 1) for t in ([i, i + 1, i + n], [i + 1, i + n + 1, i + n])]); [p.lathe([(0, .3), (.14, .26, 'gold'), (.2, .1, 'gold'), (.1, 0, 'gold')], 7, 'gold', b=0) for _ in ()]
    for i in range(n - 1): p.put('stone', [(-2.2, *P[i][1:]), (2.2, *P[i][1:]), (2.2, *P[i + 1][1:]), (-2.2, *P[i + 1][1:])], [(0, -1, 0)] * 4, uv('stone', [0, .4, .4, 0], [0, 0, .5, .5]), BASE * .8, [[0, 1, 2], [0, 2, 3]])
def hutroof(p, a, H, tile, flag):
    p.box((0, H + .1, 0), (2 * a + .5, .4, 2 * a + .5), 'stone', b=.06, tint=1.1); pyr(p, 0, 0, a + .35, H + .4, 9.5, tile, .03); p.lathe([(0, H + 11.2), (.06, H + 11), (.06, H + 10.4), (.22, H + 10.1), (.2, H + 9.8), (.1, H + 9.6)], 8, 'gold', b=0, soft=60); pennant(p, 0, H + 10.4, 0, 2.2, .9, flag)
    for i in range(4):
        with p.at(ry=i * PI / 2): p.box((0, H + 2.0, a - .55), (1.5, 1.9, 1.6), 'plaster', b=.03); pic(p, (0, H + 2.0, a + .26), (1, 0, 0), (0, 1, 0), .8, 1.2, 'pane'); pyr(p, 0, a - .5, 1.0, H + 2.95, 1.1, tile, .05, 1.0)
def frame(p, x, y, z, ry, half, h, d=.12, tint=1.12):
    """a band of stone round a doorway, looks to +z after the turn"""
    with p.at(x, y, z, ry=ry):
        for s in (-1, 1): p.box((s * (half + .16), h / 2, 0), (.32, h, d * 2), 'stone', b=.04, tint=tint, faces='xXyYzZ')
        p.box((0, h + .2, 0), (2 * half + .9, .42, d * 2 + .08), 'stone', b=.05, tint=tint)
        if not p.lo: p.box((0, h + .24, d + .06), (.36, .56, .14), 'gold', b=.04)
@piece()
def ck_hut(p): # the house over a stair, 7.2 square, a door to +x. origin: its middle, on the terrace
    a = 3.6 + .3; H = 4.6
    for s in (-1, 1): rect(p, (-a * s, 0, a * s), (s, 0, 0), (0, 1, 0), 2 * a, H, n=(0, 0, s))
    rect(p, (-a, 0, -a), (0, 0, 1), (0, 1, 0), 2 * a, H, n=(-1, 0, 0)); rect(p, (a, 0, a), (0, 0, -1), (0, 1, 0), a - 1.2, H, n=(1, 0, 0)); rect(p, (a, 0, -1.2), (0, 0, -1), (0, 1, 0), a - 1.2, H, n=(1, 0, 0)); rect(p, (a, 3.1, 1.2), (0, 0, -1), (0, 1, 0), 2.4, H - 3.1, n=(1, 0, 0))
    hutroof(p, a, H, 'red', BLUE); frame(p, a, 0, 0, PI / 2, 1.2, 3.1); slit(p, 0, 2.6, a, 0, .8, 1.4); slit(p, 0, 2.6, -a, PI, .8, 1.4); slit(p, -a, 2.6, 0, -PI / 2, .8, 1.4)
@piece(reach=1.8)
def ck_ptower(p): # the tower of the princess. origin (0, F3, -42): the floor of her open room; the door is 13.8 lower
    with p.at(0, -F23, 0): ptower(p)
def ptower(p):
    tower(p, 0, 0, 3.35, 3.05, 0, 12.4, 18); bands(p, 0, 0, 3.32, .1, .6, 1.08, 18); bands(p, 0, 0, 3.2, 6.4, .35, 1.1, 18); Y = F23
    p.lathe([(4.62, Y + .9), (4.62, Y + .2, 'stone', {'v': 0.}), (4.62, Y - .5, 'trim', {'n': 32}), (4.2, Y - .9, 'stone', {'v': .2}), (3.05, Y - 2.2, 'stone', {'v': .3})], 24, 'stone', b=.04, soft=35); p.lathe([(4.12, Y + .9), (4.62, Y + .9, 'gold')], 24, 'stone', b=0); p.lathe([(4.12, Y), (4.12, Y + .9, 'stone', {'v': .1})], 24, 'stone', b=0)
    p.lathe([(0, Y), (1.4, Y, 'slab', {'v': 0.}), (2.68, Y, 'slab', {'v': 0.}), (4.13, Y, 'slab', {'v': 0.})], 24, 'slab', b=0, tint=1.02)
    for i in range(8):
        a = (i + .5) * TAU / 8
        with p.at(4 * sin(a), Y, 4 * cos(a)): p.lathe([(.36, 4.4), (.3, 4.0, 'gold'), (.2, 3.8, 'stone', {'v': .1}), (.22, 2.4, 'stone', {'v': 0.}), (.24, 1.0, 'stone', {'v': 0.}), (.36, .9, 'gold')], 10, 'stone', b=0, soft=40)
    p.lathe([(4.9, Y + 5.4), (4.9, Y + 4.9, 'stone', {'v': .1}), (4.6, Y + 4.4, 'trim', {'n': 32}), (3.6, Y + 4.4, 'wood')], 24, 'stone', b=.03, soft=35); p.lathe([(3.6, Y + 4.4), (0, Y + 6.4, 'wood')], 16, 'wood', b=0, tint=.85)
    cone(p, 0, 0, 5.3, Y + 5.3, 12.5, 'blue', 20, .14, flag=C(1, .8, .3), knob=.3); door(p, 0, 0, 3.32, 0, 1.0, 2.4)
    for y, a in ((4.8, .9), (4.8, -1.1), (9, 2), (9, -2), (9, 0), (4.8, 3.1)): slit(p, 0, y, 0, a, .6, 1.5, r=3.2 - y * .02)
    for i in range(6): a = i * TAU / 6 + .3; slitd(p, a, Y)
    ivy(p, 41, 3.36, 0, 9.4, -.9, 2.0); ivy(p, 42, 3.36, 0, 5.4, 1.3, 1.6)
    p.lathe([(0, Y + 3.9), (.3, Y + 3.7, 'gold'), (.36, Y + 3.3, 'pane'), (.2, Y + 3.05, 'gold'), (0, Y + 3, 'gold')], 8, 'gold', b=0); p.tube([(0, Y + 6.2, 0), (0, Y + 3.8, 0)], .02, 'iron', 4)
def slitd(p, a, Y):
    with p.at(0, Y + 5.3 + 3.2, 0, ry=a): p.box((0, .5, 3.6), (.9, 1.3, 1.6), 'plaster', b=.03); pic(p, (0, .55, 4.42), (1, 0, 0), (0, 1, 0), .5, .8, 'pane'); pyr(p, 0, 3.7, .62, 1.15, .9, 'red', .05, 1.0)
def door(p, x, y, z, ry, half, h):
    with p.at(x, y, z, ry=ry):
        p.box((0, h / 2, 0), (2 * half, h, .16), 'wood', b=.02, grain=1, tint=.95)
        for q in (.45, h - .5): p.box((0, q, .1), (2 * half - .1, .14, .05), 'iron', b=.01)
        with p.at(half * .6, h * .48, .16, rx=PI / 2): p.lathe([(0, .05), (.09, 0), (.05, -.05)], 7, 'gold', b=0)
    frame(p, x, y, z, ry, half, h, .14)
def ivy(p, seed, r, y0, y1, a0, w):
    """leaves against a round wall: small cards of the grass row, bent a little"""
    q = np.random.default_rng(seed); n = 24 if p.lo else 130; P, N, U, T, Cc = [], [], [], [], []
    for i in range(n):
        t = q.random() ** 1.3; y = y0 + (y1 - y0) * t; a = a0 + (q.random() - .5) * w * (1.1 - t) + .12 * sin(y * 1.7); s = q.uniform(.16, .34) * (1.7 if p.lo else 1); c = V3(r * sin(a), y, r * cos(a)); n_ = V3(sin(a), .35, cos(a)); u = unit(np.cross((0, 1, 0), n_)); v = unit(np.cross(n_, u)); k = q.uniform(0, 6.28); u, v = u * cos(k) + v * sin(k), v * cos(k) - u * sin(k); o = len(P); f = c + unit(n_) * q.uniform(.03, .16)
        P += [f - u * s, f - v * s * .62, f + u * s, f + v * s * .62]; N += [unit(n_ + V3(0, .2, 0))] * 4; e = q.uniform(0, 9); U.append(uv('grass', e + np.array([0, .01, .02, .01]), [.3, .1, .5, .9])); Cc += [q.uniform(.62, .98)] * 4; T += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    p.put('grass', P, N, np.concatenate(U), np.array(Cc)[:, None] * C(.82, .95, .8), T)
@piece(reach=2)
def ck_great(p): # the great tower you climb. origin (-33, 40, -38): its body from -20 to 20
    tower(p, 0, 0, 4.75, 4.55, -20, 19.6, 20); rock(p, 6.6, 11, 18, 7, 51, .14, 0, -19, 0, lumps=5) # in this order: the pack cannot hold a step of more than 32 m from one point to the next
    for y in (-18, -10, 0, 10): bands(p, 0, 0, 4.66, y, .4, 1.1, 20)
    for y, a in ((-14, 1), (-14, 3), (-14, 5), (-6, 2.1), (-6, 4), (-6, 0), (-1.5, 1.4), (5, 1.3), (5, 2.6), (5, 5.0), (13, .2), (13, 1.6), (13, 3.1), (13, 4.7)): slit(p, 0, y, 0, a, .8, 2.0, r=4.62)
    ivy(p, 43, 4.72, -16, -4, .3, 1.4)
@piece()
def ck_shaft(p): # the wall behind the two buttresses. origin: the middle of the tower, 3.2 above the floor of the shaft
    rect(p, (.6, -3.6, 4.8), (1, 0, 0), (0, 1, 0), 5, 11, n=(0, 0, 1)); p.box((3.1, 7.5, 4.6), (5.4, .3, .7), 'stone', b=.05, tint=1.1)
@piece(reach=2)
def ck_open(p): # an open roof on a great tower: r 5, flat, you walk on it. top y = 0
    p.lathe([(0, 0), (4.5, 0, 'slab', {'flat': 1.}), (4.6, .02, 'gold'), (5, 0, 'slab', {'v': 0.}), (5, -.45, 'trim', {'n': 30}), (4.85, -.5, 'gold'), (4.6, -1.5, 'stone', {'v': .3})], 28, 'slab', b=0, soft=40)
    for i in range(12):
        with p.at(ry=i * TAU / 12): p.box((0, -1.05, 4.75), (.3, .9, .5), 'wood', b=.03, tint=C(1.15, .5, .42)); p.box((0, -1.5, 4.7), (.36, .16, .36), 'gold', b=.03)
@piece(ground=0)
def ck_well(p): p.lathe([(.75, .8), (1.05, .8, 'stone', {'v': .1}), (1.1, 0, 'stone', {'v': 0.})], 14, 'stone', soft=40); p.lathe([(0, .3), (.75, .3, 'blue', {'v': .3})], 12, 'blue', b=0); [p.box((s * .95, 1.5, 0), (.14, 1.7, .14), 'wood', b=.02, grain=1) for s in (-1, 1)]; pyr(p, 0, 0, 1.35, 2.35, .9, 'blue', .05, .9); p.tube([(-.95, 1.9, 0), (.95, 1.9, 0)], .06, 'wood', 6)

# ------------------------------------------------------------------ the village at the rim
def house(p, w, d, h, tile, rh, chim=1):
    p.box((0, .2, 0), (w + .3, .5, d + .3), 'stone', b=.06)
    for s in (-1, 1): pic(p, (-w / 4 * s, h / 2 + .4, s * d / 2), (s, 0, 0), (0, 1, 0), w / 2, h, 'timber'); pic(p, (w / 4 * s, h / 2 + .4, s * d / 2), (s, 0, 0), (0, 1, 0), w / 2, h, 'timber'); pic(p, (s * w / 2, h / 2 + .4, 0), (0, 0, -s), (0, 1, 0), d, h, 'timber')
    y = h + .4; e = .45; m = max(2, math.ceil(math.hypot(rh, d / 2 + e) / .98)); m = max(2, m // 2) if p.lo else m
    for s in (1, -1):
        A, B = V3(0, y + rh, 0), V3(0, y - rh * e / (d / 2), s * (d / 2 + e)); n = unit(np.cross(V3(1, 0, 0), B - A) * -s) ; n = n if n[1] > 0 else -n
        for i in range(m): a, b = A + (B - A) * i / m, A + (B - A) * (i + 1.02) / m; W = w / 2 + .4; p.put(tile, [a + V3(-W, .1, 0), a + V3(W, .1, 0), b + V3(W, .1, 0), b + V3(-W, .1, 0)], [n] * 4, uv(tile, [0, 2 * W / 10.24, 2 * W / 10.24, 0], [0, 0, 1, 1]), BASE * 1.04, [[0, 1, 2], [0, 2, 3]])
        for sx in (-1, 1): p.sweep([A + V3(sx * (w / 2 + .38), .02, 0), B + V3(sx * (w / 2 + .38), .02, 0)], [(-.09, -.14), (.09, -.14), (.09, .1), (-.09, .1)], 'wood', tint=.85)
    for s in (-1, 1): p.put('plaster', [(s * w / 2, y, -d / 2), (s * w / 2, y, d / 2), (s * w / 2, y + rh, 0)], [(s, 0, 0)] * 3, uv('plaster', [0, .4, .2], [1, 1, 0]), BASE, [[0, 1, 2]]); slit(p, s * w / 2, y + rh * .3, 0, s * PI / 2, .6, .7); slit(p, s * w / 2, 1.9, d * .22, s * PI / 2, .8, .9)
    p.box((0, y + rh + .1, 0), (w + .9, .16, .24), tile, b=.05, tint=.8, grain=0); door(p, -w * .2, .4, d / 2 + .02, 0, .55, 1.9); slit(p, w * .24, 1.9, d / 2, 0, .9, .9); slit(p, -w * .2, 1.9, -d / 2, PI, .8, .9)
    if chim: p.box((w * .28, y + rh * .75, -d * .16), (.55, 1.7, .55), 'stone', b=.05)
    if not p.lo: # flowers under the window
        p.box((w * .24, 1.28, d / 2 + .22), (1.1, .2, .26), 'wood', b=.03); [p.lathe([(0, .12), (.10, .06), (.08, -.04), (0, -.08)], 5, 'cloth', b=0, tint=(RED * 1.2, C(1, .8, .4), CREAM)[i % 3]) for i in ()]; ivybox(p, w * .24, 1.44, d / 2 + .24)
def ivybox(p, x, y, z):
    q = np.random.default_rng(int(x * 100) + 7)
    for i in range(9):
        with p.at(x - .45 + i * .11, y + q.uniform(0, .1), z + q.uniform(-.05, .1)): p.lathe([(0, .09), (.09, .03), (.06, -.05), (0, -.08)], 5, 'cloth' if i % 2 else 'grass', b=0, tint=(C(1, .45, .5), C(1, .85, .45), CREAM)[i % 3] if i % 2 else 1)
@piece()
def sk_puff(p): # a big velvet cushion: whoever lands on it goes up. top y = 0, r 1.5, 0.9 deep
    p.lathe([(0, 0), (.25, -.05, 'cloth', {'tint': C(1, .82, .42)}), (.8, .0, 'cloth', {'tint': RED * 1.35}), (1.28, -.1, 'cloth', {'tint': RED * 1.35}), (1.5, -.34, 'cloth', {'tint': RED * 1.2}), (1.3, -.58, 'cloth', {'tint': RED * 1.05})], 16, 'cloth', b=0, soft=70)
    a = np.arange(16) * TAU / 16; p.sweep([(1.5 * cos(q), -.34, 1.5 * sin(q)) for q in a], [(-.06, -.05), (.06, -.05), (.06, .05), (-.06, .05)], 'gold', closed=True); p.lathe([(1.2, -.52), (1.34, -.56, 'wood'), (1.34, -.9, 'wood')], 16, 'wood', b=0)
    for q in np.arange(8) * TAU / 8 + .2: p.box((1.5 * cos(q), -.52, 1.5 * sin(q)), (.12, .26, .12), 'gold', b=.03, taper=(.5, .5))
# ---- the cloud whales: you walk over their backs. sk_whale looks to +x, the back is y = 0 from x -2.8 to 2.8; the tail (sk_fluke) and the fins (sk_fin) are apart, because they move
WX = [-4.6, -4.0, -3.4, -2.8, -1.8, -.6, .6, 1.7, 2.7, 3.4, 3.9, 4.22, 4.34]
WW = [.15, .33, .62, .98, 1.38, 1.6, 1.7, 1.7, 1.56, 1.24, .84, .4, .02]
WT = [-.62, -.42, -.19, -.05, 0, 0, 0, 0, -.02, -.2, -.5, -.86, -1.2]
WB = [-.86, -1.02, -1.26, -1.52, -1.9, -2.2, -2.36, -2.4, -2.3, -2.08, -1.82, -1.5, -1.22]
SKY_, MIL = C(.40, .60, .95), C(1.12, 1.12, 1.16)
def whaleskin(x, a, out=0.):
    """a point of the whale: x along it, a round it (0 = its left side, 90 = the back)"""
    w, t, b = np.interp(x, WX, WW), np.interp(x, WX, WT), np.interp(x, WX, WB); m = t - (t - b) * .52; c, s = np.cos(a), np.sin(a); e = np.where(s > 0, .52, .9); h = np.where(s > 0, t - m, m - b)
    return np.stack([x * np.ones_like(a), m + np.sign(s) * np.abs(s) ** e * h + out * s, -(np.sign(c) * np.abs(c) ** e * w + out * c)], -1)
def limb(p, S, tile, tint):
    """a flat limb: a list of (from, to, half its thickness) across it, along its length"""
    n = 6 if p.lo else 10; A = np.linspace(0, TAU, n + 1); P = np.array([[(V3(*a) + V3(*b)) / 2 + (V3(*b) - V3(*a)) / 2 * cos(q) + V3(0, th * sin(q), 0) for q in A] for a, b, th in S]); grid(p, P, tile, uv(tile, np.linspace(0, .4, n + 1)[None] * np.ones((len(S), 1)), np.linspace(0, .9, len(S))[:, None] * np.ones((1, n + 1))), tint)
@piece(reach=1.2, dark=.8)
def sk_whale(p):
    k = 12 if p.lo else 26; X = np.array(WX) if not p.lo else np.array(WX)[[0, 2, 3, 5, 7, 8, 9, 10, 12]]; A = np.linspace(-PI / 2, 1.5 * PI, k + 1); P = np.array([whaleskin(x, A) for x in X]); up = np.sin(A)[None].repeat(len(X), 0); q = np.clip((up + .30) / .5, 0, 1)[..., None]
    groove = np.where((np.arange(k + 1) % 2 == 0)[None, :, None] & (up < -.25)[..., None] & (X > -.4)[:, None, None], .84, 1.) if not p.lo else 1.; tint = (SKY_ * q + MIL * (1 - q)) * groove * (1 - .10 * (up > .9)[..., None]); grid(p, P, 'plaster', uv('plaster', np.interp(X, WX, np.linspace(0, 1.6, len(WX)))[:, None] * np.ones((1, k + 1)), .1 + .8 * np.abs(np.linspace(-1, 1, k + 1))[None] * np.ones((len(X), 1))), tint.reshape(-1, 3))
    # a festive cloth over the back: that is where you walk
    a = A[(A > .3) & (A < PI - .3)]; m = len(a) # the same folds as the skin, so it never cuts through
    for xs, o, col, tl in ((X[(X > -1.75) & (X < 1.3)], .035, RED * 1.25, 'cloth'), ([], .05, C(1, 1, 1), 'gold'), ([], .05, C(1, 1, 1), 'gold1')):
        xs = np.concatenate([[-1.75], xs, [1.35]]) if tl == 'cloth' else np.array([-1.95, -1.72] if tl == 'gold' else [1.32, 1.55]); tl = tl[:5] if tl == 'cloth' else 'gold'; Q = np.array([whaleskin(x, a, o) for x in xs]); I = np.arange(len(xs) * m).reshape(len(xs), m); Nn = np.stack([np.zeros(m), np.sin(a), -np.cos(a)], 1)[None].repeat(len(xs), 0); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:]], -1).reshape(-1, 3)])
        N0 = np.cross(Q.reshape(-1, 3)[T[0][1]] - Q.reshape(-1, 3)[T[0][0]], Q.reshape(-1, 3)[T[0][2]] - Q.reshape(-1, 3)[T[0][0]]); T = T if np.dot(N0, Nn.reshape(-1, 3)[T[0][0]]) > 0 else T[:, ::-1]
        p.put(tl, Q.reshape(-1, 3), unit(Nn.reshape(-1, 3)), uv(tl, np.linspace(0, .6, len(xs))[:, None] * np.ones((1, m)), np.linspace(.05, .95, m)[None] * np.ones((len(xs), 1))).reshape(-1, 2), BASE * col * np.ones((len(xs) * m, 3)), T)
    for s in (-1, 1):
        if not p.lo:
            for x in np.linspace(-1.5, 1.1, 5): # little tassels along the cloth
                c = whaleskin(x, np.array(PI / 2 + s * 1.27), .05)
                with p.at(*c): p.lathe([(0, .02), (.05, 0), (.06, -.1), (.085, -.26), (0, -.28)], 6, 'gold', b=0, soft=80)
            e = [whaleskin(x, np.array(PI / 2 + s * (PI / 2 - d)), .03) for x, d in ((2.92, -.02), (3.02, .12), (3.17, .17), (3.32, .12), (3.41, -.02))]; p.tube(e, .05, 'plaster', 5, tint=C(.16, .20, .34)) # an eye that laughs
            p.tube([whaleskin(x, np.array(PI / 2 + s * (PI / 2 + d)), .015) for x, d in ((2.35, .16), (2.8, .36), (3.3, .42), (3.8, .34), (4.15, .2))], .03, 'plaster', 4, tint=C(.20, .27, .44)) # its smile
        c = whaleskin(2.72, np.array(PI / 2 + s * (PI / 2 + .1)), .0)
        with p.at(*c, rx=s * PI / 2): p.lathe([(0, .05), (.17, .03), (.24, -.03)], 8, 'cloth', b=0, soft=80, tint=C(1.3, .62, .62)) # a red cheek
    with p.at(1.87, .015, 0): p.lathe([(.0, .0), (.13, .02), (.2, .06), (.3, -.03)], 10, 'plaster', b=0, soft=80, tint=C(.30, .44, .74)) # where she blows
    for x, z, r in ((-1.5, .5, .62), (-.3, -.7, .8), (.9, .55, .74), (1.9, -.3, .6)) if not p.lo else ((-.3, 0, .9),): # cloud hangs on their belly
        with p.at(x, np.interp(x, WX, WB) + .16, z): p.lathe([(0, r * .5), (r * .7, r * .36), (r, 0), (r * .72, -r * .42), (0, -r * .58)], 8 if not p.lo else 6, 'plaster', b=0, soft=90, tint=C(1.25, 1.25, 1.3))
@piece(reach=.6, dark=.6)
def sk_fluke(p): # from the joint (0, 0, 0) to -x
    v = np.linspace(-1, 1, 5 if p.lo else 11); limb(p, [((-.42 - .95 * abs(t) ** 1.25, .10 * abs(t), 1.5 * t), (-1.02 - .62 * abs(t) ** .8 + .02, .10 * abs(t), 1.5 * t), .13 * (1 - .8 * abs(t))) for t in v], 'plaster', SKY_)
    limb(p, [((x, 0, -w), (x, 0, w), h) for x, w, h in ((.12, .19, .14), (-.35, .17, .13), (-.75, .26, .10))], 'plaster', SKY_)
@piece(reach=.6, dark=.6)
def sk_fin(p): # from the shoulder (0, 0, 0) to +z, a little back and down
    v = np.linspace(0, 1, 4 if p.lo else 8); limb(p, [((.42 - .95 * t ** 1.4, -.34 * t, 2.0 * t - .15), (-.42 - .72 * t ** .9 + .28 * t ** 3, -.34 * t, 2.0 * t - .15), .13 * (1 - .8 * t)) for t in v], 'plaster', SKY_ * 1.05)
@piece(lo=False)
def cv_bench(p): # you sit looking to +z, seat at .44
    p.box((0, .4, 0), (1.9, .08, .5), 'wood', b=.02); p.box((0, .78, -.24), (1.9, .3, .06), 'wood', b=.02, tint=.95)
    for s in (-1, 1): p.box((s * .78, .2, 0), (.1, .4, .46), 'wood', b=.02, tint=.8); p.box((s * .78, .6, -.25), (.09, .8, .08), 'wood', b=.02, tint=.8)
@piece(ground=0)
def cv_housea(p): house(p, 5.2, 4.4, 2.8, 'blue', 2.6)
@piece(ground=0)
def cv_houseb(p): house(p, 6.2, 5, 3.2, 'red', 3.2)
@piece(ground=0)
def cv_gate(p): # the gate of the village, the way through is 5 wide
    for s in (-1, 1): tower(p, s * 3.8, 0, 1.3, 1.15, 0, 5.2, 12); bands(p, s * 3.8, 0, 1.28, .2, .4, 1.1, 12); crown(p, s * 3.8, 0, 1.15, 5.2, .3, .6, 0, 12); cone(p, s * 3.8, 0, 1.75, 5.8, 3.4, ('blue', 'red')[s > 0], 12, flag=(RED, BLUE)[s > 0], knob=.13); slit(p, s * 3.8, 3.4, 0, 0, .4, 1.0, r=1.2); pic(p, (s * 6.6 if False else s * 3.8, 2.2, 1.36), (1, 0, 0), (0, 1, 0), .0001, .0001, 'pane'); p.box((s * 6.4, 1.0, 0), (3.2, 2.0, .5), 'stone', b=.06, n=(2, 1, 1)); merlons(p, [(s * 5.2, 0), (s * 7.9, 0)], 2.0, .5, .4, .5, .4, closed=False)
    a = np.linspace(0, PI, 11); p.sweep([(2.7 * cos(q), 3.4 + 1.3 * sin(q), 0) for q in a], [(-.3, -.35), (.3, -.35), (.3, .35), (-.3, .35)], 'stone', up=(0, 0, 1), tint=1.05); p.box((0, 5.0, 0), (5.4, .5, .6), 'stone', b=.05); pyr(p, 0, 0, 2.7, 5.25, 1.0, 'blue', .85, .6); pic(p, (0, 4.05, .5), (1, 0, 0), (0, 1, 0), 1.2, 1.6, 'bannerr', fit=(0, 1, .1, .7), both=True)
@piece(ground=0)
def cv_stall(p):
    for x in (-1, 1): p.box((x * 1.3, 1.1, .7), (.12, 2.2, .12), 'wood', b=.02, grain=1); p.box((x * 1.3, 1.3, -.7), (.12, 2.6, .12), 'wood', b=.02, grain=1)
    p.box((0, .8, 0), (2.8, .14, 1.5), 'wood', b=.03, grain=0); p.box((0, .4, .6), (2.6, .7, .1), 'wood', b=.02, grain=0, tint=.85)
    for i in range(6): a = -1.5 + i * .5; P = [(a, 2.65, -.95), (a + .5, 2.65, -.95), (a + .5, 2.15, 1.05), (a, 2.15, 1.05)]; [p.put('cloth', P, [(0, s, .25 * s)] * 4, uv('cloth', [0, .1, .1, 0], [0, 0, 1, 1]), (RED if i % 2 else CREAM), [[0, 1, 2], [0, 2, 3]]) for s in (1, -1)]
    q = np.random.default_rng(3)
    for i in range(14): fruit(p, -1.1 + (i % 7) * .36, .96, -.2 + (i // 7) * .42, q.uniform(.1, .15), (C(.9, .4, .3), C(1, .75, .3), C(.5, .75, .35))[i % 3])
def fruit(p, x, y, z, r, tint):
    with p.at(x, y, z): p.lathe([(0, r), (r * .8, r * .6), (r, 0), (r * .8, -r * .6), (0, -r)], 7, 'cloth', b=0, soft=90, tint=tint)

# ------------------------------------------------------------------ the rooms. origin: (0, the floor, -32); z in here = z of the world + 32
def room(p, x0, x1, z0, z1, h, doors=(), floor='slab', ft=1., wall=1., cloth=None, beams=2.6, ceil=True, along='x', noside='', hole=None):
    """bounds: the middle of the walls. doors: (side, where along it, half, height); side n = z0, s = z1, w = x0, e = x1"""
    q = .3; a, b, c, d = x0 + q, x1 - q, z0 + q, z1 - q
    if floor:
        rect(p, (a, 0, d), (1, 0, 0), (0, 0, -1), b - a, d - c, floor, (0, 1, 0), ft, 2.4)
    for s, o, u, n, l, t0 in (('n', (a, c), (1, 0), (0, 1), b - a, a), ('s', (b, d), (-1, 0), (0, -1), b - a, b), ('w', (a, d), (0, -1), (1, 0), d - c, d), ('e', (b, c), (0, 1), (-1, 0), d - c, c)):
        if s in noside: continue
        D = sorted([(abs(m - t0) - hf, abs(m - t0) + hf, dh) for sd, m, hf, dh in doors if sd == s]); at_ = 0; U = (u[0], 0, u[1]); N = (n[0], 0, n[1]); O = lambda t, y=0: (o[0] + u[0] * t, y, o[1] + u[1] * t); off = .13 * 'nswe'.index(s)
        for e0, e1, dh in D + [(l, l, 0)]:
            rect(p, O(at_), U, (0, 1, 0), e0 - at_, h, 'stone', N, wall, 2.2, off + at_ / 10.24)
            if e1 > e0:
                rect(p, O(e0, dh), U, (0, 1, 0), e1 - e0, h - dh, 'stone', N, wall, 2.2, off + e0 / 10.24); B = V3(-n[0], 0, -n[1]); m = V3(*O((e0 + e1) / 2)); hw = (e1 - e0) / 2
                for k in (-1, 1): rect(p, m + V3(*U) * hw * k, B, (0, 1, 0), q, dh, 'stone', V3(*U) * -k, V3(1, 1, 1) * .95)
                rect(p, m - V3(*U) * hw + V3(0, dh, 0), U, B, 2 * hw, q, 'stone', (0, -1, 0), .7); rect(p, m - V3(*U) * hw, U, B, 2 * hw, q + .01, 'slab', (0, 1, 0), .9); frame(p, m[0] + n[0] * .05, 0, m[2] + n[1] * .05, math.atan2(n[0], n[1]), hw, dh, .1)
            at_ = e1
        if not p.lo:
            for e0, e1 in zip([0] + [k[1] + .34 for k in D], [k[0] - .34 for k in D] + [l]):
                if e1 - e0 > .1: m = V3(*O((e0 + e1) / 2)); p.box((m[0] + n[0] * .08, .22, m[2] + n[1] * .08), ((e1 - e0) if u[0] else .16, .44, .16 if u[0] else (e1 - e0)), 'stone', b=.03, tint=.82, faces='xXYzZ')
            m = V3(*O(l / 2)); p.box((m[0] + n[0] * .1, h - .3, m[2] + n[1] * .1), (l if u[0] else .2, .36, .2 if u[0] else l), 'trim', b=0, fit=l / 5.12, faces='xXyzZ')
    if ceil:
        rect(p, (a, h, c), (1, 0, 0), (0, 0, 1), b - a, d - c, 'wood', (0, -1, 0), .72, 4)
        n = max(1, round((d - c if along == 'x' else b - a) / beams))
        for i in range(n):
            t = (i + .5) / n
            if along == 'x': p.box(((a + b) / 2, h - .2, c + (d - c) * t), (b - a, .4, .34), 'wood', b=.04, grain=0, tint=.82, faces='yzZ', n=(3, 1, 1))
            else: p.box((a + (b - a) * t, h - .2, (c + d) / 2), (.34, .4, d - c), 'wood', b=.04, grain=2, tint=.82, faces='xXy', n=(1, 1, 3))
def hangb(p, x, y, z, ry, w, h, tile):
    with p.at(x, y, z, ry=ry): p.tube([(-w / 2 - .12, h / 2 + .03, .07), (w / 2 + .12, h / 2 + .03, .07)], .035, 'gold', 5); pic(p, (0, 0, .06), (1, 0, 0), (0, 1, 0), w, h, tile)
def rug(p, x, z, w, l, tint, along='z', y=.02):
    with p.at(x, y, z, ry=0 if along == 'x' else PI / 2):
        n = max(1, round(l / (5.12 * w / 1.6))); m = max(1, int(l / 2.4)); a = np.linspace(-l / 2, l / 2, m + 1); P = np.r_[[(q, 0, -w / 2) for q in a], [(q, 0, w / 2) for q in a]]; j = np.arange(m); p.put('rug', P, [(0, 1, 0)] * (2 * m + 2), np.r_[uv('rug', (a / l + .5) * n, 0 * a), uv('rug', (a / l + .5) * n, 0 * a + 1)], np.asarray(tint) * np.ones((2 * m + 2, 3)), np.concatenate([np.stack([j, j + 1, j + m + 1], 1), np.stack([j + 1, j + m + 2, j + m + 1], 1)]))
def table(p, x, z, w, l, h=.9, tint=1.):
    p.box((x, h - .07, z), (w, .14, l), 'wood', b=.04, grain=2 if l > w else 0, tint=tint, n=(1, 1, 3))
    for k in (-1, 0, 1) if max(w, l) > 5 else (-1, 1):
        q = k * (max(w, l) / 2 - .7); c = (x, h / 2 - .07, z + q) if l > w else (x + q, h / 2 - .07, z); p.box(c, (w * .7 if l > w else .16, h - .14, .16 if l > w else w * .7), 'wood', b=.03, tint=tint * .85, grain=1)
def bench(p, x, z, l, tint=.95):
    p.box((x, .44, z), (.42, .1, l), 'wood', b=.03, grain=2, tint=tint); [p.box((x, .2, z + s * (l / 2 - .4)), (.36, .4, .1), 'wood', b=.02, tint=.8) for s in (-1, 1)]
def plate(p, x, y, z, r=.2):
    P = [(x + r * sin(a), y, z + r * cos(a)) for a in np.arange(9) * TAU / 9] + [(x, y, z)]; p.put('dish', P, [(0, 1, 0)] * 10, uv('dish', *zip(*[(.5 + .49 * sin(a), .5 + .49 * cos(a)) for a in np.arange(9) * TAU / 9] + [(.5, .5)])), 1., [[i, (i + 1) % 9, 9] for i in range(9)])
def cup(p, x, y, z, tile='gold', h=.2):
    with p.at(x, y, z): p.lathe([(.05, h), (.07, h, tile), (.05, h * .45, tile), (.02, h * .35, tile), (.055, 0, tile)], 7, tile, b=0, soft=50)
def candle(p, x, y, z, h=.3):
    with p.at(x, y, z): p.lathe([(0, h), (.035, h, 'cloth'), (.035, .04, 'cloth'), (.09, .03, 'gold'), (.09, 0, 'gold')], 6, 'cloth', b=0, tint=CREAM); [pic(p, (0, h + .09, 0), (cos(a), 0, sin(a)), (0, 1, 0), .09, .2, 'flame', 1.1, True) for a in (0, PI / 2)]
def wheelamp(p, x, z, top, y, r=1.0):
    """a wagon wheel with candles, on a chain"""
    with p.at(x, y, z):
        a = np.arange(14) * TAU / 14; p.sweep([(r * cos(q), 0, r * sin(q)) for q in a], [(-.07, -.06), (.07, -.06), (.07, .06), (-.07, .06)], 'wood', closed=True, tint=.8); [p.box((0, 0, 0), ((2 * r, .07, .07) if i else (.07, .07, 2 * r)), 'wood', b=0, grain=0 if i else 2, tint=.8) for i in (0, 1)]; [candle(p, r * cos(q), .06, r * sin(q), .2) for q in a[::2]]; [chain(p, (r * cos(q), .05, r * sin(q)), (0, 1.0, 0), .03, .3) for q in a[::4]]; chain(p, (0, 1.0, 0), (0, top - y, 0), .035, .4)
def shelf(p, x, z, ry, w, h, rows, seed=0):
    """book shelves against a wall, 0.4 deep; its back at z = 0"""
    with p.at(x, 0, z, ry=ry):
        for s in (-1, 1): p.box((s * w / 2, h / 2, .2), (.12, h, .42), 'wood', b=.03, grain=1, tint=.9)
        p.box((0, h + .06, .22), (w + .3, .16, .5), 'wood', b=.04, grain=0); p.box((0, .1, .2), (w, .2, .4), 'wood', b=.03, grain=0, tint=.85); H = (h - .2) / rows
        for i in range(rows): y = .2 + H * i; rect(p, (-w / 2, y, .3), (1, 0, 0), (0, 1, 0), w, H - .06, 'books', (0, 0, 1), 1.05, 4, .23 * i + seed * .17, (H - .06) / (REG['books'][5] * .985)); p.box((0, y + H - .03, .19), (w, .06, .4), 'wood', b=0, grain=0, tint=.95, faces='yYZ')
def barrel(p, x, z, r=.42, h=1.0, y=0, lie=False):
    with p.at(x, y, z, rx=PI / 2 if lie else 0): p.lathe([(0, h), (r * .82, h, 'wood', {'v': 0.}), (r, h / 2, 'wood', {'v': 0.}), (r * .82, 0, 'wood', {'v': 0.}), (0, 0, 'wood')], 11, 'wood', b=0, soft=50); [p.lathe([(r * k + .02, q + .06), (r * k + .02, q, 'iron')], 11, 'iron', b=0) for k, q in ((.9, h * .8), (.9, h * .16))]
def crate(p, x, z, s=.8, y=0, ry=0):
    with p.at(x, y, z, ry=ry): p.box((0, s / 2, 0), (s, s, s), 'wood', b=.04, grain=0)
def armourpost(p, x, z, ry): # what a suit of armour stands on
    with p.at(x, 0, z, ry=ry): p.box((0, .06, 0), (1.1, .12, 1.1), 'stone', b=.03, tint=1.05)
def shieldw(p, x, y, z, ry, r=.55, swords=True):
    with p.at(x, y, z, ry=ry):
        if swords:
            for s in (-1, 1):
                with p.at(0, 0, .05, rz=s * .8): p.box((0, .15, 0), (.09, 1.9, .03), 'iron', b=0); p.box((0, -.7, .01), (.4, .07, .07), 'gold', b=0); p.box((0, -.9, .01), (.07, .3, .06), 'wood', b=0)
        with p.at(0, 0, .1, rx=PI / 2): p.lathe([(0, .1), (r * .6, .07, 'shield'), (r, 0, 'gold')], 12, 'shield', b=0) if False else None
        P = [(r * sin(a), r * cos(a), .1) for a in np.arange(12) * TAU / 12] + [(0, 0, .2)]; p.put('shield', P, [(sin(a) * .4, cos(a) * .4, 1) for a in np.arange(12) * TAU / 12] + [(0, 0, 1)], uv('shield', *zip(*[(.5 + .49 * sin(a), .5 - .49 * cos(a)) for a in np.arange(12) * TAU / 12] + [(.5, .5)])), 1., [[i, (i + 1) % 12, 12] for i in range(12)])
def column(p, x, z, h, r=.36):
    with p.at(x, 0, z): p.box((0, .15, 0), (r * 2.9, .3, r * 2.9), 'stone', b=.04, tint=1.05); m = max(1, math.ceil((h - 1) / 1.88)); p.lathe([(r * 1.5, h), (r * 1.4, h - .3, 'gold'), (r, h - .6, 'stone', {'v': .1})] + [(r * (1 + .08 * (i + 1) / m), h - .6 - (h - 1) * (i + 1) / m, 'stone', {'v': 0.}) for i in range(m)] + [(r * 1.35, .3, 'gold')], 12, 'stone', b=0, soft=40)

@piece(lo=False)
def ci_gate(p):
    h = 5.6; room(p, -7, 7, 6, 15, h, [('s', 0, 1.7, 3.6), ('n', 0, 1.5, 3.1)]); rug(p, 0, 10.4, 2.4, 8, RED * 1.05); [torch(p, s * 2.6, 2.6, z, r) for s in (-1, 1) for z, r in ((6.3, 0), (14.7, PI))]
    for s in (-1, 1): hangb(p, s * 6.7, 3.3, 10.5, -s * PI / 2, 1.5, 3.2, ('bannerb', 'bannerr')[s > 0]); shieldw(p, s * 6.7, 3.0, 8, -s * PI / 2); shieldw(p, s * 6.7, 3.0, 13, -s * PI / 2); shieldw(p, s * 4.8, 3.2, 6.3, 0, .6); bench(p, s * 6.2, 10.5, 2.6)
    wheelamp(p, 0, 10.5, h, 3.9, 1.1); [barrel(p, *q) for q in ((-6.1, 14), (-5.2, 14.2), (6.1, 7.1))]; crate(p, 6.0, 14.1, .9, 0, .2); crate(p, 5.1, 14.3, .6, 0, .5)
@piece(lo=False)
def ci_hall(p):
    h = 5.6; room(p, -7, 7, -15, 6, h, [('s', 0, 1.5, 3.1), ('w', -7, 1.2, 3.1), ('e', -7, 1.2, 3.1)], beams=3); rug(p, 0, -4, 5.4, 17, RUGB)
    table(p, 0, -6.5, 1.7, 9.4); [bench(p, s * 1.45, -6.5, 8.8) for s in (-1, 1)]; q = np.random.default_rng(4)
    for i in range(7):
        for s in (-1, 1): plate(p, s * .52, .915, -10.6 + i * 1.35); cup(p, s * .3, .91, -10.2 + i * 1.35)
    for z in (-9.6, -6.5, -3.4): candle(p, 0, .91, z, .34); [candle(p, s * .16, .91, z + .1, .24) for s in (-1, 1)]
    for z in (-8, -5): # a big cake and a bowl of fruit
        with p.at(0, .91, z): p.lathe([(0, .3), (.26, .3, 'cloth', {'tint': C(1, .75, .8)}), (.28, 0, 'cloth', {'tint': C(.9, .65, .45)})], 12, 'cloth', b=.03) if z < -6 else [fruit(p, q.uniform(-.2, .2), .08 + .1 * (i > 5), q.uniform(-.2, .2), .09, (C(.9, .4, .3), C(1, .75, .3), C(.5, .75, .35))[i % 3]) for i in range(8)]
    for s in (-1, 1):
        for i, z in enumerate((-12, -2.2, 3.6) if s < 0 else (-12, -2.2, 3.6)): hangb(p, s * 6.7, 3.2, z, -s * PI / 2, 1.5, 3.4, ('bannerb', 'bannerr')[(i + (s > 0)) % 2])
        for z in (-9.8, -4.2, .8): torch(p, s * 6.7, 2.5, z, -s * PI / 2)
        for z in (2.5, -2): armourpost(p, s * 5.9, z, 0)
    fire(p, 0, -14.7); [shieldw(p, s * 3.6, 3.2, -14.7, 0, .7) for s in (-1, 1)]; wheelamp(p, 0, -9, h, 3.7, 1.3); wheelamp(p, 0, -1, h, 3.7, 1.3)
def fire(p, x, z):
    """a big hearth against the north wall"""
    with p.at(x, 0, z):
        for s in (-1, 1): p.box((s * 1.45, 1.0, .35), (.5, 2.0, .8), 'stone', b=.06, tint=1.05)
        p.box((0, 2.2, .4), (3.7, .5, 1.0), 'stone', b=.07, tint=1.1); p.box((0, 3.9, .25), (2.6, 2.9, .5), 'stone', b=.06, taper=(1.3, 1.4), faces='xXYZ'); rect(p, (-1.2, 0, .02), (1, 0, 0), (0, 1, 0), 2.4, 2, 'stone', (0, 0, 1), .35); p.box((0, .06, .55), (3.4, .12, 1.3), 'stone', b=.03, tint=.8)
        for i in range(3): p.tube([(-.6 + i * .1, .22 + .1 * i, .3 + .12 * i), (.6 - i * .15, .22 + .1 * i, .35)], .1, 'wood', 6, tint=.6)
        for a, w, hh in ((0, .9, 1.2), (.5, .7, .95), (-.6, .7, 1.0)): pic(p, (sin(a) * .3, .25 + hh / 2, .34), (cos(a), 0, sin(a)), (0, 1, 0), w, hh, 'flame', 1.15, True)
@piece(lo=False)
def ci_kitchen(p):
    h = 5.6; room(p, -14.7, -7, -15, -1, h, [('e', -7, 1.2, 3.1)], ft=C(1, .92, .85), wall=C(1, .97, .92)); fire(p, -10.8, -14.7)
    with p.at(-10.8, 0, -14.2): p.lathe([(.36, .95), (.44, .8, 'iron'), (.46, .55, 'iron'), (.25, .36, 'iron'), (0, .33, 'iron')], 12, 'iron', b=0, soft=60); p.lathe([(0, .86), (.4, .86, 'cloth', {'tint': C(.9, .6, .3)})], 12, 'cloth', b=0)
    table(p, -10.8, -8, 1.5, 4.2); [fruit(p, -11.2 + .3 * (i % 3), 1.0, -9 + .5 * i, .13, (C(.95, .55, .25), C(.45, .7, .35), C(.9, .35, .35))[i % 3]) for i in range(6)]; plate(p, -10.4, .915, -7); plate(p, -10.4, .915, -6.5)
    with p.at(-10.5, .9, -8.3): p.lathe([(0, .16), (.18, .13), (.24, .05), (.2, 0)], 9, 'cloth', b=0, soft=80, tint=C(.85, .6, .35))
    p.tube([(-12.6, 3.3, -8), (-9, 3.3, -8)], .05, 'iron', 6); [chain(p, (x, 3.3, -8), (x, h, -8), .03) for x in (-12.4, -9.2)]
    for i in range(7): # pans on a rail
        with p.at(-12.3 + i * .52, 2.75, -8): p.tube([(0, .52, 0), (0, .2, 0)], .02, 'iron', 4); r = .16 + .05 * (i % 3); p.box((0, .3, 0), (.05, .4, .02), 'iron', b=0); P = [(r * sin(a), r * cos(a) - .05, 0) for a in np.arange(10) * TAU / 10]; [p.put('gold' if i % 2 else 'iron', P, [(0, 0, s)] * 10, uv('gold' if i % 2 else 'iron', [.1 + .02 * q[0] for q in P], [.5 + q[1] for q in P]), .95, [[0, k, k + 1] for k in range(1, 9)]) for s in (1, -1)]
    for i in range(3): rows(p, -14.4, 1.5 + i * .75, -8 + 0 * i, PI / 2, 5.6, i)
    [barrel(p, -14 + (i % 2) * .9 * 0, -2 - i * .95) for i in range(3)]; barrel(p, -13.1, -1.75); crate(p, -12.2, -1.8, .8, 0, .15); sacks(p, -8, -2); sacks(p, -8.2, -13.6); torch(p, -7.3, 2.6, -4, -PI / 2); torch(p, -7.3, 2.6, -10.4, -PI / 2); slit(p, -14.4, 3.6, -3.2, PI / 2, 1, 1.4)
def rows(p, x, y, z, ry, w, seed):
    with p.at(x, y, z, ry=ry):
        p.box((0, 0, .2), (w, .07, .4), 'wood', b=.02, grain=0); q = np.random.default_rng(seed); n = int(w / .42)
        for i in range(n):
            u = -w / 2 + (i + .5) * w / n; k = q.integers(0, 3); hh = q.uniform(.22, .42); r = q.uniform(.09, .15)
            if k < 2:
                with p.at(u, .035, .22): p.lathe([(.05, hh + .05), (.06, hh, 'wood'), (r, hh * .7, 'plaster'), (r * .8, 0, 'plaster')], 7, 'plaster', b=0, soft=60, tint=(C(.95, .7, .5), C(.6, .8, .85), CREAM, C(.75, .85, .55))[q.integers(0, 4)])
            else:
                pl = V3(u, .2, .12); P = [pl + V3(.17 * sin(a), .17 * cos(a), .04 * cos(a) * -1) for a in np.arange(9) * TAU / 9] + [pl]; p.put('dish', P, [(0, .2, 1)] * 10, uv('dish', *zip(*[(.5 + .49 * sin(a), .5 + .49 * cos(a)) for a in np.arange(9) * TAU / 9] + [(.5, .5)])), 1., [[j, (j + 1) % 9, 9] for j in range(9)])
def sacks(p, x, z):
    for i, (a, b, s) in enumerate(((0, 0, 1), (.6, .2, .9), (.25, .6, .8))):
        with p.at(x + a, 0, z + b, k=s): p.lathe([(.08, .72), (.05, .62), (.2, .52), (.32, .3), (.28, 0)], 8, 'cloth', b=0, soft=80, tint=C(.86, .74, .56))
@piece(lo=False)
def ci_arms(p):
    h = 5.6; room(p, 7, 14.7, -15, -1, h, [('w', -7, 1.2, 3.1), ('s', 10.8, 1.3, 3.1)], wall=C(.94, .95, 1.0)); rug(p, 10.8, -7.5, 2.6, 9, WINE * 1.3)
    for i in range(4): rack(p, 14.35, -13 + i * 3.1, -PI / 2, i)
    for i in range(3): shieldw(p, 8.6 + i * 2.2, 3.1, -14.7, 0, .75, i != 1)
    hangb(p, 7.3, 3.2, -3.2, PI / 2, 1.5, 3.2, 'bannerr'); hangb(p, 7.3, 3.2, -11.6, PI / 2, 1.5, 3.2, 'bannerb'); torch(p, 7.3, 2.6, -9.6, PI / 2); torch(p, 7.3, 2.6, -4.6, PI / 2); torch(p, 9, 2.6, -1.3, PI); torch(p, 12.6, 2.6, -1.3, PI)
    p.box((8.0, .45, -13.4), (1, .9, 1.6), 'wood', b=.05, tint=.9); p.box((8.0, .95, -13.4), (.5, .2, 1.1), 'iron', b=.05); wheelamp(p, 10.8, -7.5, h, 3.8, 1.0); crate(p, 13.8, -1.9, .8, 0, .1); barrel(p, 8, -1.9)
def rack(p, x, z, ry, k):
    with p.at(x, 0, z, ry=ry):
        for y in (.5, 1.5): p.box((0, y, .16), (2.3, .12, .16), 'wood', b=.02, grain=0)
        for s in (-1, 1): p.box((s * 1.1, 1, .12), (.14, 2, .16), 'wood', b=.02, grain=1)
        for i in range(5):
            u = -.85 + i * .42; 
            if k % 2: p.tube([(u, .1, .2), (u, 2.5, .2)], .025, 'wood', 5); p.lathe([(0, .0)] * 2, 5, 'iron') if False else p.box((u, 2.62, .2), (.12, .36, .03), 'iron', b=.02, taper=(.6, 1))
            else: p.box((u, 1.2, .2), (.1, 1.5, .03), 'iron', b=0); p.box((u, 1.98, .2), (.32, .06, .07), 'gold', b=0); p.box((u, 2.14, .2), (.05, .28, .05), 'wood', b=0)
@piece(lo=False)
def ci_suits(p):
    h = 5.6; room(p, 7, 14.7, -1, 6.4, h, [('n', 10.8, 1.3, 3.1), ('s', 10.8, 1.3, 3.1)], wall=C(.92, .94, 1.0)); rug(p, 10.8, 2.7, 2.2, 6.6, RUGB); [armourpost(p, x, z, 0) for x, z in ((8.4, 1.4), (13.2, 4), (8.4, 4), (13.2, 1.4))]; torch(p, 7.3, 2.6, 2.7, PI / 2); torch(p, 14.4, 2.6, 2.7, -PI / 2); pic(p, (14.38, 3.9, 2.7), (0, 0, 1), (0, 1, 0), 2.0, 1.2 if False else 1.6, 'sky'); hangb(p, 7.3, 3.4, 5.2, PI / 2, .9, 2.4, 'bannerb')
def spiralstair(p, turns, d, rise, half=3.35, r0=.55):
    """steps in a square room round a post; d: the way it turns; it starts at -z (a = 0) like places/castle.js"""
    n = round(turns * 16); da = turns * TAU / n
    for i in range(n):
        a0, a1 = i * da, (i + 1) * da + .02; y = rise * (i + .75) / n; A = [a0, a1]; c = [q for q in np.arange(-1, 20) * PI / 2 + PI / 4 if a0 < q < a1]; O = [a0, *c, a1]
        pt = lambda a, r=None: (d * sin(a) * (r or half / max(abs(sin(a)), abs(cos(a)))), -cos(a) * (r or half / max(abs(sin(a)), abs(cos(a))))); p.prism([pt(a0, r0), *[pt(a) for a in O], pt(a1, r0)], y, y - .32, 'stone', b=.03, bottom=True, tint=1.04 if i % 2 else .97)
    p.lathe([(0, rise + 1.2), (.35, rise + 1.15, 'gold'), (.3, rise + .9, 'gold')] + [(.6, rise + .9 - (rise + .9) * (j + (j > 0) * 0) / 5, 'stone', {'v': 0.}) for j in range(6)], 10, 'stone', b=0, soft=50)
@piece(lo=False)
def ci_stair(p): # the east stair: from the ground floor to the library
    H = F01 + 8; room(p, 7, 14.7, 6.4, 15, H, [('n', 10.8, 1.3, 3.1)], ceil=True, noside='w'); q = .3
    rect(p, (7.3, 0, 14.7), (0, 0, -1), (0, 1, 0), 8, F01, 'stone', (1, 0, 0)); rect(p, (7.3, F01, 14.7), (0, 0, -1), (0, 1, 0), 14.7 - 11.2, 8, 'stone', (1, 0, 0)); rect(p, (7.3, F01, 8.8), (0, 0, -1), (0, 1, 0), 2.1, 8, 'stone', (1, 0, 0)); rect(p, (7.3, F01 + 3.1, 11.2), (0, 0, -1), (0, 1, 0), 2.4, 4.9, 'stone', (1, 0, 0)); frame(p, 7.35, F01, 10, PI / 2, 1.2, 3.1, .1)
    for s in (-1, 1): rect(p, (7.3, F01, 10 + s * 1.2), (-1, 0, 0), (0, 1, 0), .3, 3.1, 'stone', (0, 0, -s), .95)
    rect(p, (7, F01 + .01, 11.2), (1, 0, 0), (0, 0, -1), .6, 2.4, 'slab', (0, 1, 0), .9)
    with p.at(10.8, 0, 10): spiralstair(p, 1.75, 1, F01)
    for y, z, x, r in ((2.8, 14.7, 9.6, PI), (6, 10, 14.4, -PI / 2), (9.4, 14.7, 10.8, PI), (9.6, 6.7, 10.8, 0)): torch(p, x, y, z, r)
    slit(p, 14.4, 9.8, 10, -PI / 2, 1.2, 2.6, 'glass'); slit(p, 10.8, 10.4, 14.7, PI, 1.2, 2.6, 'glass')
@piece(lo=False)
def ci_library(p):
    h = 8; room(p, -7, 7, 6, 15, h, [('e', 10, 1.2, 3.1), ('n', 0, 1.5, 3.1)], floor='wood', ft=.95, wall=C(1, .95, .9), along='y'); rug(p, 0, 10.2, 3.6, 7, RUGG, 'x')
    for x in (-4.4, 4.4): shelf(p, x, 6.3, 0, 4.2, 4.6, 9, x)
    for i, x in enumerate((-4.7, 0, 4.7)): shelf(p, x, 14.7, PI, 4.2, 4.6, 9, i)
    shelf(p, -6.7, 10.5, PI / 2, 6.8, 4.6, 9, 7); shelf(p, 6.7, 13, -PI / 2, 2.6, 4.6, 9, 9)
    with p.at(-3.8, 0, 10.5): # a globe with the turtles' sky
        [p.tube([(.42 * sin(a), 0, .42 * cos(a)), (.1 * sin(a), .7, .1 * cos(a))], .04, 'wood', 5) for a in np.arange(3) * TAU / 3]; q = [(.45 * sin(t), 1.15 + .45 * cos(t), 'blue', {'v': 0.}) for t in np.linspace(.01, 3.13, 7)]; p.lathe(q, 12, 'cloth', b=0, soft=90, tint=C(.5, .75, .95)) if False else p.lathe([(a, b, 'cloth') for a, b, *_ in q], 12, 'cloth', b=0, soft=90, tint=C(.45, .72, .95)); a = np.linspace(-1.4, 1.4, 9) + PI / 2; p.sweep([(.52 * cos(t), 1.15 + .52 * sin(t), 0) for t in np.linspace(-1.5, 1.5, 9)], [(-.02, -.03), (.02, -.03), (.02, .03), (-.02, .03)], 'gold', up=(0, 0, 1))
    table(p, 1.6, 12.4, 2.6, 1.2, .85); candle(p, .7, .86, 12.4, .3); [p.box((1.2 + .5 * i, .91 + .03 * (i % 2), 12.3), (.36, .09, .28), 'cloth', b=.01, tint=(RED, BLUE * 1.2, GREEN * 1.3)[i]) for i in range(3)]; bench(p, 1.6, 11.3, .1) if False else p.box((1.6, .42, 11.4), (1.3, .1, .4), 'wood', b=.03)
    for s in (-1, 1): p.box((1.6 + s * .5, .2, 11.4), (.1, .4, .34), 'wood', b=.02)
    for x in (-4.7, 0, 4.7): win(p, x, 6.2, 14.7, PI, 1.4, 2.4); torch(p, x * .5 - 1.1 if x else 2.2, 3.2 + 2.1, 6.3, 0)
    with p.at(3.6, 0, 7.2, rx=-.16): [p.box((s * .3, 2.4, 0), (.08, 4.8, .1), 'wood', b=.01, grain=1) for s in (-1, 1)]; [p.box((0, .4 + i * .42, 0), (.6, .05, .08), 'wood', b=0, grain=0) for i in range(11)]
    wheelamp(p, 0, 10.4, h, 4.8, 1.3)
@piece(lo=False)
def ci_throne(p):
    h = 8; room(p, -8, 8, -15, 6, h, [('s', 0, 1.5, 3.1), ('w', 1, 1.3, 3.1)], wall=C(1, .98, .95), beams=3.4); rug(p, 0, -3, 3.0, 17, RED * 1.1)
    for i, w in enumerate((7, 5.6, 4.2)): p.box((0, .15 * i + .075 + .0, -12.6 + .3 * 0 - .35 * i), (w, .15 + .001, 4 - .5 * i), 'slab', b=.03, side='stone', grain=0) # the dais: three low steps
    with p.at(0, .45, -13.6): # the throne
        p.box((0, .3, 0), (1.5, .6, 1.2), 'gold', b=.06); p.box((0, .66, .08), (1.2, .14, 1.0), 'cloth', b=.05, tint=RED); p.box((0, 1.7, -.5), (1.5, 2.6, .22), 'gold', b=.06); p.box((0, 1.6, -.37), (1.15, 1.9, .06), 'cloth', b=.02, tint=RED)
        for s in (-1, 1): p.box((s * .72, .85, .05), (.2, .2, 1.1), 'gold', b=.05); p.lathe([(0, 0)] * 2, 5) if False else None; [fruit(p, s * .72, 3.1, -.5, .15, C(1, .8, .4)) for _ in (0,)]
        pic(p, (0, 3.2, -.36), (1, 0, 0), (0, 1, 0), .9, .9, 'shield')
    for s in (-1, 1): hangb(p, s * 2.6, 4.6, -14.7, 0, 1.8, 5.2, ('bannerb', 'bannerr')[s > 0]); win(p, s * 5.4, 4.6, -14.7, 0, 1.7, 4.6); [column(p, s * 5.2, z, h) for z in (-11, -5.5, 0)]; [win(p, s * 7.7, 4.4, z, -s * PI / 2, 1.6, 4.4) for z in ((-11, -6.5, -2) if s < 0 else (-11, -6.5, -2, 3))]; [torch(p, s * 5.2, 2.8, z + .36, 0) for z in (-11, -5.5, 0)]; [armourpost(p, s * 6.9, z, 0) for z in ((3, -6) if s < 0 else (-1, -6))]
    pic(p, (0, 5.6, -14.66), (1, 0, 0), (0, 1, 0), 3, 3, 'rose'); wheelamp(p, 0, -8, h, 5.2, 1.5); wheelamp(p, 0, 0, h, 5.2, 1.5)
@piece(lo=False)
def ci_landing(p):
    h = 8; room(p, -14.7, -8, -3, 6, h, [('e', 1, 1.3, 3.1), ('s', -10.8, 1.3, 3.1)], wall=C(.98, .95, .95)); rug(p, -10.9, 1.5, 2.2, 6, RUGB); pic(p, (-14.38, 3.2, 1.5), (0, 0, -1), (0, 1, 0), 3.0, 2.4, 'sky'); pic(p, (-11.4, 3.2, -2.68), (1, 0, 0), (0, 1, 0), 2.6, 2.1, 'sky'); torch(p, -14.4, 2.6, 4, PI / 2); torch(p, -14.4, 2.6, -1.4, PI / 2); torch(p, -9, 2.6, -2.7, 0); p.box((-13.9, .4, -2.0), (1.1, .8, .9), 'wood', b=.05); win(p, -14.4, 6.2, 1.5, PI / 2, 1.4, 2.2); wheelamp(p, -11.3, 1.5, h, 4.6, 1.0)
@piece(lo=False)
def ci_stairb(p): # the west stair: from the first floor up to the terrace
    H = F12 + 4; room(p, -14.7, -7, 6, 15, H, [('n', -10.8, 1.3, 3.1)], ceil=True, noside='e'); D = F12
    rect(p, (-7.3, 0, 6.3), (0, 0, 1), (0, 1, 0), 8.4, D, 'stone', (-1, 0, 0)); rect(p, (-7.3, D, 6.3), (0, 0, 1), (0, 1, 0), 2.5, 4, 'stone', (-1, 0, 0)); rect(p, (-7.3, D, 11.2), (0, 0, 1), (0, 1, 0), 3.5, 4, 'stone', (-1, 0, 0)); rect(p, (-7.3, D + 3.1, 8.8), (0, 0, 1), (0, 1, 0), 2.4, .9, 'stone', (-1, 0, 0)); frame(p, -7.35, D, 10, -PI / 2, 1.2, 3.1, .1); rect(p, (-7.4, D + .012, 11.2), (1, 0, 0), (0, 0, -1), .55, 2.4, 'slab', (0, 1, 0), .95)
    for s in (-1, 1): rect(p, (-7.3, D, 10 + s * 1.2), (1, 0, 0), (0, 1, 0), .45, 3.1, 'stone', (0, 0, -s), .95)
    with p.at(-10.8, 0, 10): spiralstair(p, 1.75, -1, F12)
    for y, z, x, r in ((3, 14.7, -12, PI), (6, 10, -14.4, PI / 2), (9, 14.7, -10.8, PI), (11, 6.3, -10.8, 0)): torch(p, x, y, z, r)
    slit(p, -14.4, 8.4, 10, PI / 2, 1.2, 2.6, 'glass'); slit(p, -10.8, 6, 14.7, PI, 1.2, 2.6, 'glass')
@piece(lo=False)
def ci_top(p): # her room at the top of the tower. origin (0, F3, -42)
    with p.at(-1.9, 0, -2.3, ry=.7): p.box((0, .3, 0), (1.3, .4, 2.3), 'wood', b=.05, grain=2); p.box((0, .56, .1), (1.2, .22, 2.1), 'cloth', b=.09, tint=C(1, .72, .8)); p.box((0, .7, -.8), (.9, .18, .5), 'cloth', b=.08); p.box((0, .8, -1.15), (1.4, 1.2, .12), 'wood', b=.05); pic(p, (0, .95, -1.08), (1, 0, 0), (0, 1, 0), .7, .7, 'rose')
    p.lathe([(0, .02), (1.5, .02, 'cloth', {'tint': C(.80, .56, .56)}), (1.7, .015, 'cloth', {'tint': C(1, .86, .5)})], 18, 'cloth', b=0)
    with p.at(2.6, 0, -1.6): p.lathe([(0, .62), (.55, .62, 'wood', {'v': 0.}), (.55, .54, 'wood'), (.09, .5, 'wood'), (.09, .1, 'wood'), (.3, 0, 'wood')], 12, 'wood', b=.02); [cup(p, x, .62, z, 'plaster', .12) for x, z in ((-.25, .1), (.25, -.1))]; p.lathe([(.03, .92), (.1, .86, 'plaster'), (.16, .74, 'plaster'), (.1, .62, 'plaster')], 9, 'plaster', b=0, soft=80, tint=C(.7, .85, 1))
    for x, z in ((1.8, -2.4), (3.0, -.7)): # two seats: one for a guest
        with p.at(x, 0, z): p.lathe([(0, .3), (.3, .28, 'cloth'), (.34, .16, 'cloth'), (.28, 0, 'cloth')], 10, 'cloth', b=0, soft=70, tint=RED * 1.2)
    with p.at(-3.0, 0, .9): [p.tube([(.34 * sin(a), 0, .34 * cos(a)), (0, 1.05, 0)], .03, 'wood', 5) for a in np.arange(3) * TAU / 3]; p.tube([(-.55, 1.35, .3), (.35, .95, -.2)], .09, 'gold', 8); p.tube([(.3, .98, -.17), (.5, .88, -.28)], .06, 'wood', 7) # a telescope
    with p.at(.6, 0, -3.1): p.box((0, .03, 0), (1.3, .08, 1.0), 'wood', b=.02, tint=.6); 
    with p.at(.6, .06, -3.58, rx=-1.25 + PI / 2 * 0): p.box((0, .0, .0), (1.2, .08, .95), 'wood', b=.03) if False else p.box((0, .48, 0), (1.2, .95, .08), 'wood', b=.03) # the hatch in the floor stands open
    for i, a in enumerate((2.2, 2.7, 3.6, 4.2)): # books and flowers against the wall
        with p.at(3.75 * sin(a), 0, 3.75 * cos(a), ry=a + PI):
            if i % 2: [p.box((0, .06 + .11 * j, .1), (.42 - .03 * j, .1, .3), 'cloth', b=.01, tint=(RED, BLUE * 1.2, GREEN * 1.4, C(1, .8, .4))[(i + j) % 4]) for j in range(4)]
            else: p.lathe([(.16, .3), (.2, .3, 'plaster'), (.14, 0, 'plaster')], 9, 'plaster', b=0, tint=C(.95, .65, .5)); ivybox(p, 0, .4, 0)

# ------------------------------------------------------------------ writing it down
def far(d):
    """the biggest step between two points as glb() in garden.py writes them: in the order in which the triangles use them. The pack holds steps of less than 32 m"""
    m = 0
    for P, _, _, _, T in d.values(): q = np.asarray(T).reshape(-1); f = q[np.sort(np.unique(q, return_index=True)[1])]; m = max(m, np.abs(np.diff(P[f], axis=0)).max())
    return m
def build(name, lo, rays):
    f, o, _ = PIECES[name]; p = K.Piece(name, lo, **o); f(p); d = p.bake(rays); big = max(np.ptp(v[0], 0).max() for v in d.values()) > 3.5; bad = [k for k in d if k not in ('stone', 'wood', 'roof', 'metal', 'cloth', 'glow')]; assert not bad, bad
    for k, v in d.items(): v = d[k] = list(v); g = 128 if big else 256; v[0] = np.round(v[0] * g) / g; v[1] = np.round(unit(v[1]) * 8) / 8 * (128 / 127); v[3] = np.round(np.clip(v[3], 0, 1) * 12) / 12; v[2] = np.round(v[2] * [1024, 1024]) / [1024, 1024]
    return d
def unpack(path):
    """a pack back into the pieces glb() was given: [(name, {material: [places, normals, picture places, colours, triangles]})]"""
    import json, struct
    b = gzip.decompress(open(path, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; S = [np.frombuffer(B, 'u1', v['byteLength'], v['byteOffset']) for v in j['bufferViews']]; at = [0] * 5; out = []
    def cut(i, m): at[i] += m; return S[i][at[i] - m:at[i]]
    def two(i, m, k): a = cut(i, 2 * m * k).reshape(-1, m).T.copy().reshape(m, k, 2).view('<u2')[..., 0].astype(int); return np.cumsum((a >> 1) ^ -(a & 1), axis=0)
    for name, parts in j['nodes'][0]['extras']['pieces'].items():
        d = {}
        for k, m, t in parts:
            P = two(0, m, 3) / 1024; N = np.cumsum(cut(1, m * 3).reshape(3, m).T.astype('i1').astype(int), axis=0).astype('i1') / 127; U = two(2, m, 2) / [2048, 4096]; C = cut(3, m * 3).reshape(m, 3) / 48; q = cut(4, t * 2).reshape(2, t).T.copy().view('<u2')[:, 0].astype(int)
            idx, hi = np.zeros(t, int), 0
            for i, v in enumerate(q): idx[i] = hi - v; hi += v == 0
            d[k] = [P, N, U, C, idx.reshape(-1, 3)]
        out.append((name, d))
    return out
if __name__ == '__main__':
    A = sys.argv[1:]; opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else None; rays = 14 if '--fast' in A else 32; items, tot = [], [0, 0]
    for name, (f, o, lo) in PIECES.items():
        if only and name not in only: continue
        n = []
        for l in ((False, True) if lo else (False,)):
            d = build(name, l, rays); t = sum(len(v[4]) for v in d.values())
            if l and n[0] < 260: continue
            assert far(d) < 31.9, name + ': a step of 32 m or more, the pack cannot hold that'
            n.append(t); items.append((name + ('_lo' if l else ''), d)); tot[l] += t
        q = items[-1 if len(n) == 1 else -2][1]; a, b = np.min([v[0].min(0) for v in q.values()], 0), np.max([v[0].max(0) for v in q.values()], 0); print(f'{name:12s} tris {n} {" ".join(sorted(q))}  x {a[0]:.1f} {b[0]:.1f} y {a[1]:.1f} {b[1]:.1f} z {a[2]:.1f} {b[2]:.1f}', flush=True)
    if opt('--into'): new = {n for n, _ in items}; items = [q for q in unpack(opt('--into')) if q[0] not in new] + items
    G.unit = lambda a: a; d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
