"""ECHO ISLES - the things to discover (docs/echo-isles/DISCOVER.md), for web/sky/echo/discover.js: a bench, a nest, a singing cave, a stranded sky ship,
a wind harp, a ruin with three turning stones, a hot spring, a gate, a hollow tree, a smugglers' cave and a sunken shrine. No picture of their own: painted from the sheets of the garden and the isles.

    python discover.py web/sky/assets/discover [--only cave,wreck] [--fast]            (python with bpy: a folder, one file for every kind)
Each stands on y 0 with its front to +z; what is below 0 is for a slope. The measures belong to web/sky/places/discover.js: change both.
Three of each: near, `_lo` (the light one) and `_far`: one mesh in plain colours, one drawing for all of it. Loose parts (a door, a turning stone) have no `_far`.
Materials: stone (takes the colour of the land), wood, earth, crystal, leaves, glow (light: the game says how much).
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import isles as I
from isles import *
from garden_kit import *
from garden import PI, TAU, medal, curl, knob, tassel, lantern, post, planks, bracket, ringstones
from PIL import Image
I.PIECES.clear(); PIECES = I.PIECES
ALL = dict(metal='wood', gold='wood', roof='wood', inlay='glow', silk='earth', glaze='earth', cloth='wood', shine='earth', crystal='earth')
O = dict(ground=0, remap=ALL, reach=1.1); LOOSE = dict(remap=ALL, reach=.8)
FAR = set()                                                                    # which have a far copy
def far(f): FAR.add(f.__name__); return f
def polar(a, r, y=0.): return V3(math.sin(a) * r, y, math.cos(a) * r)          # a = 0 is the front

# ------------------------------------------------------------------ the bench with the best view
@far
@piece(**O)
def d_bench(p):
    for s in (-1, 1): rock(p, s * .66, .10, 0, .24, .34, .30, 11 + s, 'stone', 2, 8, .6)
    p.box((0, .435, 0), (1.95, .10, .62), 'plank', b=.022, grain=0, n=(5, 1, 1), wear=.5); p.box((0, .375, .24), (1.7, .05, .06), 'wood', b=.008, grain=0)
    puff(p, -.42, .53, .0, .27, .055, .25, tint=TEAL * .95, seg=16, turn=.1); p.box((.52, .505, .02), (.40, .03, .26), 'lacquer', b=.008, grain=0)
    pot(p, .44, .52, .0, .075, .13, 'pot', 'jar', .4, seg=12, lid=True); pot(p, .62, .52, .06, .034, .045, 'pot', 'glaze', 0, MINT, 8)
    X = curve([(1.38, -.5, -.12), (1.42, .8, -.16), (1.36, 1.75, -.12), (1.12, 2.28, .02), (.78, 2.34, .10)], 7 if p.lo else 14); limb(p, X, np.linspace(.085, .035, len(X)), 8, 'bark', lambda t, a: 1 + .10 * np.cos(3 * a + 7 * t), .7, .3, 1.1)
    lantern(p, .80, 2.33, .10, .20, .42, 12, True)
    for i, (r, y) in enumerate(((.24, .06), (.18, .20), (.13, .31), (.08, .395))): rock(p, -1.42 + .02 * i, y, .05 - .02 * i, r, r * .48, r * .9, 40 + i, 'stone', 2 if i < 2 else 1, 7, .7, 1. - .03 * i, i)
    for x, z, r, k in ((-.3, .75, .34, 1), (.42, .82, .28, 2), (.05, 1.28, .30, 3), (-1.0, -.5, .26, 4)): rock(p, x, -.03, z, r, .10, r * .8, 60 + k, 'stone', 1, 7, .5, .95, k)
    pad(p, -1.3, -.02, .42, .34, .24, .07, 3); pad(p, 1.3, -.02, .22, .30, .28, .10, 5); pad(p, .72, -.02, -.42, .30, .18, .06, 8)

# ------------------------------------------------------------------ the nest at the end of the tracks, and who is in it
@far
@piece(**{**O, 'reach': .7})
def d_nest(p):
    r = np.random.default_rng(5); n = 7 if p.lo else 13
    for i in range(n):                                                         # a wall of round stones behind it, out of the wind
        a = PI * .42 + i / (n - 1) * PI * 1.16; q = polar(a, 1.72); h = .42 + .34 * math.sin((i + .5) / n * PI) + r.uniform(-.06, .1); rock(p, q[0], h * .30, q[2], .44 * 13 / n * .72, h, .40, 20 + i, 'stone', 2 if i % 2 else 1, 8, .6, r.uniform(.9, 1.05), a)
    P = [(.78, .20), (.86, .36), (1.00, .43), (1.14, .36), (1.20, .18), (1.12, -.04)]; p.lathe(P, 28, 'straw', b=0, soft=85); twigs(p, 1.02, .30, 0 if p.lo else 46, 2, .021); twigs(p, 1.14, .16, 0 if p.lo else 26, 7, .021)
    p.lathe([(0, .13), (.45, .15), (.72, .22), (.84, .34)], 22, 'straw', b=0, soft=85, tint=.82)
    for x, z, t in ((-.36, -.30, TEAL), (.40, -.26, HONEY), (.02, .44, ROSE)): puff(p, x, .20, z, .25, .06, .20, tint=t, turn=x, seg=12)
    for x, z, a in ((.92, .72, .5), (.66, 1.02, 2.2)):                         # an egg that is empty now
        with p.at(x + .35, .02, z + .35, ry=a, rx=1.2): p.lathe([(.125, .11), (.15, .06), (.14, -.03), (.09, -.10), (0, -.13)], 10, 'silk', b=0, soft=88, tint=(1.0, .98, .90)); p.lathe([(0, -.11), (.10, -.06), (.125, .11)], 10, 'silk', b=0, soft=88, tint=(.74, .70, .62))
    pad(p, -1.5, .1, .6, .34, .3, .09, 2); pad(p, 1.55, .3, -.5, .30, .26, .08, 6)
@piece(**{**LOOSE, 'reach': .3})
def d_chick(p):
    """a round one with too much down; its feet at y 0"""
    V, T = BALLS[1 if p.lo else 2]; c = col(1.05, .98, .80); k = lambda P, N: (.80 + .30 * np.clip(N[:, 1] + .4, 0, 1))[:, None] * c
    solid(p, V * [.19, .18, .21] * (1 + .05 * np.sin(V[:, :1] * 21 + V[:, 1:2] * 17)) + [0, .19, 0], T, 'silk', 1., k); solid(p, V * [.135, .13, .135] + [0, .40, .09], T, 'silk', 1., k)
    p.put('capo', *(lambda P: (P, unit(P - V3(0, .39, .16)), uv('capo', [.1] * 5, [.4] * 5)))(np.array([(-.035, .40, .205), (.035, .40, .205), (0, .425, .205), (0, .365, .21), (0, .385, .30)])), 1., [[0, 4, 2], [1, 2, 4], [0, 3, 4], [1, 4, 3]], 'earth')
    for s in (-1, 1):
        with p.at(s * .072, .435, .195, ry=s * .42): p.lathe([(0, .026), (.018, .018), (.026, 0), (0, -.01)], 8, 'ink', b=0, soft=88, tint=.35)
        with p.at(s * .185, .20, -.01, rz=s * .35, rx=-.2): solid(p, BALLS[1][0] * [.045, .10, .13], BALLS[1][1], 'silk', 1., c * .84)
    for i in (-1, 0, 1): p.sweep([(i * .02, .52, .06), (i * .055, .60, .03)], [(-.009, -.006), (.009, -.006), (0, .009)], 'silk', tint=c * .9, scale=[1, .4], up=(0, 0, 1))

# ------------------------------------------------------------------ the cave that sings. Inside 5.2 wide to each side, 5.6 high, a hole in the roof
CAVE = dict(door=.40, R=5.35, top=5.7, hole=1.25)
@far
@piece(ground=0, remap={k: v for k, v in ALL.items() if k != 'crystal'}, reach=2.6, dark=1.25)
def d_cave(p):
    r = np.random.default_rng(8); D = CAVE['door']
    n = 11
    for i in range(n):                                                         # the wall: big blocks of the hill
        a = D + .30 + i / (n - 1) * (TAU - 2 * D - .60); q = polar(a, 6.75); h = r.uniform(3.4, 4.3); rock(p, q[0], h * .28, q[2], 1.95, h * 1.02, r.uniform(1.65, 2.0), 100 + i, 'stone', 2, 10, .42, r.uniform(.90, 1.04), a)
    for i in range(8): a = .2 + i / 8 * TAU; q = polar(a, 4.55); rock(p, q[0], 4.95 if i else 5.2, q[2], 1.95, r.uniform(1.15, 1.5), 1.75, 130 + i, 'stone', 2 if not i % 2 else 1, 9, .42, r.uniform(.92, 1.05), a)
    for i in range(6): a = .5 + i / 6 * TAU; q = polar(a, 2.55); rock(p, q[0], 6.15, q[2], 1.35, .72, 1.25, 150 + i, 'stone', 1, 9, .45, r.uniform(.95, 1.06), a)
    for s in (-1, 1): q = polar(s * (D + .05), 6.9); rock(p, q[0] + s * .35, .9, q[2], 1.05, 3.3, 1.25, 171 + s, 'stone', 2, 9, .45, 1.0, s * .3)     # the two that hold the mouth
    q = polar(0, 6.7); rock(p, 0, 4.15, q[2], 2.6, .92, 1.25, 180, 'stone', 2, 9, .45, 1.02)
    m, k = (7, 21) if p.lo else (11, 37); u = np.linspace(0, 1, m); A = np.linspace(D, TAU - D, k); B = np.linspace(0, TAU, k)                          # the skin inside: it closes every crack
    y = CAVE['top'] * np.sin(u * PI / 2) ** .92; R = CAVE['hole'] + (CAVE['R'] - CAVE['hole']) * np.cos(u * PI / 2) ** .62; op = np.clip((y - 3.1) / .5, 0, 1)[:, None]; W = A[None] * (1 - op) + B[None] * op
    wob = 1 + .045 * np.sin(W * 5 + y[:, None] * 1.7) + .03 * np.sin(W * 11 - y[:, None] * 2.3); P = np.stack([np.sin(W) * R[:, None] * wob, y[:, None] - .25 + .16 * np.sin(W * 7 + 1) * u[:, None], np.cos(W) * R[:, None] * wob], -1)
    tint = lambda P, N: (.46 + .30 * (P[..., 1:2] / 5.7) ** 2) * np.array([.84, .90, 1.12]); a_ = lambda m, k: uv('stone', W * R[:, None] * .75 / 5.12, .03 + .94 * np.abs(((y[:, None] / 1.12 * .8 * np.ones_like(W)) % 2) - 1)); N = grid(p, P, 'stone', a_, tint, False, P * 2)[1]
    if (N * (P - V3(0, 2.5, 0))).sum() > 0: kk, P_, N_, U_, C_, T_ = p.f[-1]; p.f[-1] = (kk, P_, -N_, U_, C_, T_[:, ::-1])
    m, k = (6, 19) if p.lo else (10, 33); u = np.linspace(0, 1, m); hy = -.3 + 6.7 * np.sin(u * PI / 2) ** .95; hr = 1.55 + 5.75 * np.cos(u * PI / 2) ** .70; op = np.clip((hy - 4.2) / .5, 0, 1)[:, None]; W = np.linspace(D + .12, TAU - D - .12, k)[None] * (1 - op) + np.linspace(0, TAU, k)[None] * op      # and the hill over it: grass and moss, the blocks come through
    wob = 1 + .055 * np.sin(W * 4 + 1 + hy[:, None]) + .035 * np.sin(W * 9 - hy[:, None] * 1.4); wob[:, -1] = wob[:, 0] * op[:, 0] + wob[:, -1] * (1 - op[:, 0]); P = np.stack([np.sin(W) * hr[:, None] * wob, hy[:, None] + .22 * np.sin(W * 6) * u[:, None], np.cos(W) * hr[:, None] * wob], -1); Lu, Lv = REG['moss'][4:6]; arc = np.r_[0, np.cumsum(np.hypot(np.diff(hy), np.diff(hr)))]
    N = grid(p, P, 'moss', lambda m, k: uv('moss', W * hr[:, None] * .55 / Lu, .05 + .9 * np.abs((arc[:, None] * .55 / Lv + .10 * np.sin(W * 3)) % 2 - 1)), lambda P, N: (1.22 + .10 * np.clip(P[..., 1:2] / 6, 0, 1)) * np.ones(3), False, P * 0 + V3(0, 1, 0))[1]
    if (N * (P - V3(0, 2, 0))).sum() < 0: kk, P_, N_, U_, C_, T_ = p.f[-1]; p.f[-1] = (kk, P_, -N_, U_, C_, T_[:, ::-1])
    p.lathe([(0, .035), (3.2, .03), (5.3, .0)], 14 if p.lo else 26, 'mossy', b=0, soft=88, tint=(.62, .66, .74))
    for i, (a, k, t) in enumerate(((2.05, 1.0, 'gemv'), (PI, 1.28, 'gemt'), (4.23, .88, 'gemv'))):      # three bunches: each has its own voice
        c = polar(a, 4.1); inn = -unit(c)
        for j, (dx, h, w) in enumerate(((0, 2.0, .30), (.42, 1.35, .21), (-.44, 1.55, .22), (.80, .8, .14), (-.78, .7, .14))): s = V3(inn[2], 0, -inn[0]); gem(p, c + s * dx * k + inn * .10 * (j % 2) - V3(0, .12, 0), V3(0, 1, 0) + inn * (.16 + .1 * j) + s * dx * .5, w * k, h * k, t, 6, i * 9 + j)
        for j in range(3): b = c + inn * .5 + V3(inn[2], 0, -inn[0]) * (j - 1) * .7; rock(p, b[0], .02, b[2], .34, .2, .28, 190 + i * 3 + j, 'stone', 1, 7, .5, .8, j)
    for i, (a, d, h) in enumerate(((1.35, 3.5, 1.1), (2.6, 2.9, .8), (3.8, 3.1, 1.2), (5.0, 3.6, .9), (.9, 2.4, .6))):                                  # stone that grows down from the roof
        c = polar(a, d); t = np.interp(d, R[::-1], y[::-1]) + .15; limb(p, [c + V3(0, t, 0), c + V3(.05, t - h * .5, 0), c + V3(.02, t - h, .03)], [.34, .17, .03], 7, 'stone', None, 1., 0, (.66, .70, .84), False)
    for a, z, h in ((1.0, 7.5, .1), (2.3, 7.9, .1), (4.4, 8.0, .1), (5.6, 7.6, .1)): c = polar(a, z); rock(p, c[0], .2, c[2], .8, .55, .7, int(z * 31 + a * 7), 'stone', 1, 8, .5, 1., a)
    for i, a in enumerate((.95, 1.9, 2.9, 3.9, 5.0, 5.9)): c = polar(a, 5.3 + .3 * (i % 2)); pad(p, c[0], 5.25 + .15 * (i % 3), c[2], 1.0, .85, .32, i, (0, 0), 9)
    for i, a in enumerate((1.5, 3.4, 5.4)): c = polar(a, 3.0); pad(p, c[0], 6.62, c[2], .9, .8, .26, 20 + i)

# ------------------------------------------------------------------ the sky ship that never came home. Bow to the front, 13 long; the deck climbs from .45 to 2.35
def deckY(z): return .45 + (5.2 - z) / 10.4 * 1.9
@far
@piece(**{**O, 'reach': 1.6})
def d_wreck(p):
    hw = lambda z: 2.05 * np.clip(1 - np.clip((z - 1.5) / 5.9, 0, 1) ** 2.2, 0.03, 1) * (1 - .16 * np.clip((-z - 3) / 3.4, 0, 1))
    m = 9 if p.lo else 19; Z = np.linspace(-6.3, 7.2, m); r = np.random.default_rng(4)
    for s in (-1, 1):                                                          # the planks of the hull, one strake after the other; on the left some are gone
        for j in range(3 if p.lo else 6):
            nn = 3 if p.lo else 6; v0, v1 = j / nn, (j + 1) / nn
            for a, b in ([(0, m - 1)] if not (s < 0 and 0 < j < nn - 1) else [(0, int(m * .38)), (int(m * .62), m - 1)]):
                q = Z[a:b + 1]; row = lambda v: np.stack([s * hw(q) * (.34 + .66 * np.sin(v * PI / 2 * .98 + .02)) * (1 + .02 * (j % 2)), (deckY(q) + .42 + .5 * np.clip((q - 4.6) / 2.6, 0, 1) ** 2) * v - 1.0 * (1 - v), q], 1)
                P = np.stack([row(v0), row(v1 + .02)], 1); t = r.uniform(.70, .95); I_ = len(p.f); grid(p, P, 'plank', lambda mm, k: uv('plank', q[:, None] / 5.12 * np.ones((1, 2)) + j * .23, np.array([[.1, .9]]) * np.ones((len(q), 1))), t * col(1, .93, .84), False, P * V3(0, 1, 1)); kk, P_, N_, U_, C_, T_ = p.f[-1]; p.f.append((kk, P_ - N_ * .05, -N_, U_, C_ * .62, T_[:, ::-1]))
        zz = np.linspace(-6.3, 7.2, m); p.sweep([(s * hw(z) * 1.02, deckY(z) + .46 + .5 * max(0, (z - 4.6) / 2.6) ** 2, z) for z in zz], [(-.09, -.06), (.09, -.06), (.09, .06), (-.09, .06)], 'lacquer', tint=.85)
    n = 9 if p.lo else 17
    for i in range(n):                                                         # the deck, board by board; one is missing
        z = 5.0 - i * 10.2 / (n - 1); w = float(hw(np.array(z))) * 2 - .16
        if i == 6 and not p.lo: continue
        with p.at(r.uniform(-.02, .02), deckY(z), z, rx=.18 + r.normal(0, .008), ry=r.normal(0, .012)): p.box((0, -.05, 0), (max(.4, w), .09, 10.2 / (n - 1) - .04), 'plank', b=.015, grain=0, n=(3, 1, 1), wear=.3, tint=r.uniform(.78, 1.0) * col(1, .97, .92))
    for z in np.linspace(-5, 1.5, 3 if p.lo else 6): X = [(-hw(z) * 1.0, deckY(z) + .3, z), (-hw(z) * .86, .3, z), (-hw(z) * .4, -.6, z)]; p.sweep(X, [(-.06, -.06), (.06, -.06), (.06, .06), (-.06, .06)], 'wood', up=(0, 0, 1), tint=.8)     # ribs you see through the hole
    p.box((0, 3.46, -5.15), (3.5, .12, 2.3), 'plank', b=.02, grain=0, n=(3, 1, 1), wear=.3); p.box((0, 2.75, -4.05), (3.4, 1.35, .10), 'lacquer', b=0, grain=1, faces='zZ', tint=.86); p.box((0, 2.9, -6.28), (3.4, 1.6, .10), 'lacquer', b=0, grain=1, faces='zZ', tint=.8)
    for s in (-1, 1): p.box((s * 1.72, 2.75, -5.15), (.10, 1.4, 2.2), 'lacquer', b=0, grain=1, faces='xX', tint=.8)
    for x in (-1.0, 1.0): p.box((x, 2.8, -3.99), (.62, .58, .04), 'pane', b=0, faces='Z'); p.box((x, 2.8, -3.97), (.78, .08, .06), 'gold', b=.01, grain=0); p.box((x, 2.8, -3.97), (.08, .72, .06), 'gold', b=.01, grain=1)
    p.box((1.35, 2.92, -3.75), (.72, .10, .50), 'plank', b=.02, grain=0); p.box((1.35, 2.62, -3.75), (.60, .5, .40), 'wood', b=.02, grain=0)              # the step up
    for s in (-1, 1): p.box((s * 1.70, 3.98, -5.2), (.07, .07, 2.2), 'lacquer', b=.012, grain=2); [p.box((s * 1.70, 3.74, z), (.05, .46, .05), 'lacquer', b=0, faces='xXzZ') for z in (-6.1, -5.2, -4.3)]
    p.box((0, 3.98, -6.25), (3.46, .07, .07), 'lacquer', b=.012, grain=0)
    with p.at(0, 4.1, -4.75): p.lathe([(.05, 0), (.07, -.3), (.06, -.62)], 8, 'wood'); [p.sweep([(.42 * math.sin(a), .42 * math.cos(a), .06) for a in np.linspace(0, TAU, 8 if p.lo else 17)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'wood', up=(0, 0, 1))]; [p.box((0, 0, .06), (.05, .98, .04), 'gold', b=.008) if i == 0 else p.box((0, 0, .06), (.98, .05, .04), 'gold', b=.008) for i in (0, 1)]
    X = [(0, .2, -1.0), (.03, 4, -1.0), (0, 9.7, -1.0)]; limb(p, curve(X, 5), [.24, .22, .20, .17, .12], 9, 'bark', None, .8, 0, 1.15)                    # the mast, its broken yards, the crow's nest
    for i in range(4): a, y = i * PI / 2 + .6, 2.95 + i * 1.30; q = polar(a, 1.78); p.sweep([(0, y - .10, -1.0), (q[0] * 1.32, y - .10, q[2] * 1.32 - 1.0)], [(-.08, -.08), (.08, -.08), (.08, .08), (-.08, .08)], 'wood'); (lambda: [p.box((q[0], y - .035, q[2] - 1.0), (.95, .07, .95), 'plank', b=.015, grain=i % 2 * 2, wear=.3)])()
    with p.at(0, 8.15, -1.0): p.lathe([(0, 0), (1.12, 0), (1.18, -.05), (1.12, -.10), (.3, -.34)], 14, 'plank', b=.015); p.lathe([(1.10, .52), (1.16, .52), (1.16, .43), (1.10, .43)], 14, 'lacquer', b=0, a0=.55 + PI * 1.5, a1=PI * 3.5 - .55); [p.box((*(polar(a, 1.12)[[0]]), .26, polar(a, 1.12)[2]), (.05, .52, .05), 'lacquer', b=0, faces='xXzZ') for a in np.linspace(.7 + PI * 1.5, PI * 3.5 - .7, 7)]
    p.skin(lambda u, v: (-1.9 + 3.8 * u + .1 * np.sin(v * 6), 7.7 - 3.3 * v * (1 - .35 * np.abs(np.sin(u * 7.5)) * (v > .7)), -1.35 - .55 * np.sin(v * PI) - .2 * np.sin(u * 5)), 6 if p.lo else 14, 5 if p.lo else 10, 'silk', lambda x, y: (y * 3.3 / 3.2, .05 + x * .9), tint=lambda x, y: (np.ones(x.shape)[..., None] * np.where((np.floor(x * 5) % 2)[..., None] > 0, ROSE, col(1, .96, .88)) * .95)[..., 0] if False else 1.0, both=True)
    p.sweep([(-2.15, 7.72, -1.2), (2.15, 7.72, -1.2)], [(-.07, -.07), (.07, -.07), (.07, .07), (-.07, .07)], 'wood')
    for x, z in ((-2.0, 1.9), (2.0, 1.9), (-1.9, -3.8), (1.9, -3.8)): pipe(p, [(x, deckY(z) + .45, z), (0, 7.6, -1.0)], .022, 'rope', 4, cap=False)
    for i, (x, z, a) in enumerate(((-3.0, 2.6, .3), (-3.4, .8, 1.2), (2.9, 4.4, 2.0), (-2.6, 5.0, .9))): p.box((x, .02, z), (1.5, .08, .28), 'plank', b=.015, grain=0) if i % 2 else (lambda: [rock(p, x, .1, z, .6, .4, .5, 200 + i, 'stone', 1, 8, .5)])()
    for i, (x, z, r_) in enumerate(((2.3, -1.5, 1.1), (2.0, -4.6, 1.3), (-2.3, -4.2, 1.2), (0.6, -6.9, 1.2), (1.5, 6.6, .8))): rock(p, x + .3, .05, z, r_, r_ * .75, r_ * .9, 210 + i, 'stone', 2, 8, .5, 1., i)
    lantern(p, 1.55, 4.75, -4.2, .22, .46, 12, True); p.sweep([(1.7, 3.9, -4.2), (1.74, 4.7, -4.2), (1.5, 4.8, -4.2)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'lacquer', up=(0, 0, 1))
    with p.at(-1.05, 3.52, -5.5): p.box((0, .20, 0), (.62, .40, .42), 'wood', b=.02, grain=0); p.box((0, .43, 0), (.40, .05, .30), 'panel', b=.008); p.box((0, .462, 0), (.36, .02, .27), 'paper', b=0, faces='Y') if False else None    # the log book
    with p.at(0, 8.15, -1.45): p.box((0, .17, 0), (.52, .30, .34), 'wood', b=.02, grain=0); [p.box((x, .17, 0), (.05, .32, .36), 'gold', b=.008) for x in (-.17, .17)]; p.box((0, .20, .18), (.10, .12, .03), 'gold', b=.01)                        # what the look-out kept
    for i, (x, y, z) in enumerate(((-1.4, .75, 3.5), (1.55, 1.7, -2.2), (1.4, 3.5, -5.8))): pad(p, x, y + .02, z, .5, .36, .07, 30 + i)

# ------------------------------------------------------------------ the wind harp: two horns of stone, nine strings (the strings are the game's: they move)
@far
@piece(**O)
def d_harp(p):
    for s in (-1, 1):
        X = curve([(s * 2.55, -.8, 0), (s * 2.62, .9, 0), (s * 2.35, 2.7, 0), (s * 1.62, 4.25, 0), (s * .55, 5.15, 0), (s * -.12, 5.30 + .1 * s, .10 * s)], 9 if p.lo else 20); limb(p, X, np.interp(np.linspace(0, 1, len(X)), [0, .2, .6, 1], [.62, .50, .34, .15]), 11, 'stone', lambda t, a: 1 + .07 * np.cos(4 * a + 6 * t) + .05 * np.sin(t * 40), .8, .5, 1.)
        for i, (t, r) in enumerate(((.24, .53), (.52, .42), (.74, .32))): j = int(t * (len(X) - 1)); d = unit(X[j + 1] - X[j]); p.sweep([X[j] - d * .06, X[j] + d * .06], [(r * math.cos(a), r * math.sin(a)) for a in np.arange(10) * TAU / 10], 'engr', up=(0, 0, 1), soft=80, fit=4)
        rock(p, s * 2.6, .02, .50, .52, .42, .40, 50 + s, 'stone', 2, 8, .55); rock(p, s * 3.15, .02, -.15, .42, .32, .44, 55 + s, 'stone', 1, 8, .55); pad(p, s * 2.45, .30, .50, .34, .26, .10, s + 3)
    p.box((0, -.03, 0), (4.6, .12, .30), 'stone', b=.03, grain=0, n=(6, 1, 1), wear=.6)
    for i in range(9): x = -1.76 + .44 * i; knob(p, x, .05, 0, .035, 'gold', 7)
    for i, (x, h, c) in enumerate(((-1.95, 1.0, ROSE), (1.98, 1.15, TEAL))): p.skin(lambda u, v: (x + .06 * np.sin(v * 5 + i) + .26 * v, 3.45 - h * v, -.02 + (u - .5) * .22 + .12 * np.sin(v * 4)), 2, 4 if p.lo else 9, 'silk', lambda a, b: (b * h / 3.2, .2 + a * .3), tint=c, both=True)

# ------------------------------------------------------------------ the ruin with three turning stones. The wall stands at z -3.2; the door in its middle is its own piece
SIGNS = ('sun', 'fish', 'peak')
def sign(p, k, s=1., tile='teal', mat='glow', w=.075, z=0., tint=(1., .86, .55)):
    """a sign cut in stone and filled with light, in the plane z, about 1 high"""
    hit = lambda q: (np.c_[q[:, 0] * s, q[:, 1] * s, np.full(len(q), z)], np.tile([0., 0, 1], (len(q), 1))); L = lambda X, c=False: ribbon(p, X, w, hit, .0, tint, c, tile, mat); A = lambda a0, a1, n, r=1., x=0., y=0., q=1.: [(x + r * math.cos(a), y + r * q * math.sin(a)) for a in np.linspace(a0, a1, n)]
    if k == 0: L(A(0, TAU * 15 / 16, 16, .24), True); [L([(.33 * math.cos(a), .33 * math.sin(a)), (.50 * math.cos(a), .50 * math.sin(a))]) for a in np.arange(8) * TAU / 8]
    elif k == 1: L([(-.50, .20), (-.26, .02), (0, -.17), (.24, -.15), (.46, .04), (.24, .20), (0, .20), (-.26, .02), (-.50, -.20)]); L(A(0, TAU * 6 / 7, 7, .035, .25, .05), True)
    else: L([(-.52, -.32), (-.16, .34), (.04, .02), (.20, .22), (.52, -.32)]); L([(-.52, -.44), (.52, -.44)]); L([(-.25, .16), (-.16, .08), (-.06, .16)])
@far
@piece(**{**O, 'reach': 1.5, 'remap': dict(ALL, metal='stone', gold='stone')})
def d_ruin(p):
    r = np.random.default_rng(12)
    def course(x0, x1, y0, y1, z, d, seed, n):                                 # a row of cut blocks
        q = np.random.default_rng(seed); c = np.r_[x0, np.sort(q.uniform(x0 + .5, x1 - .5, n - 1)) if n > 1 else [], x1]; c = np.linspace(x0, x1, n + 1) + np.r_[0, q.uniform(-.14, .14, n - 1), 0]
        for a, b in zip(c[:-1], c[1:]): p.box(((a + b) / 2, (y0 + y1) / 2, z + q.uniform(-.04, .04)), (b - a - .015, y1 - y0 - .012, d), 'stone', b=.035, n=(2, 1, 1), wear=.5, tint=q.uniform(.88, 1.04))
    for i, (x0, x1) in enumerate(((-5.0, -1.12), (1.12, 5.0))):
        for j in range(5):
            y0, y1 = -.6 + j * .78, .18 + j * .78; out = [0, 0, 0, .9, 1.9][j] * (1.25 if i else .8); a, b = (x0 + out, x1) if i == 0 else (x0, x1 - out); course(a, b, y0, y1, -3.2, .9, i * 10 + j, 1 if p.lo else 3 if j < 3 else 2)
    p.box((0, 3.62, -3.2), (3.6, .62, 1.05), 'stone', b=.05, n=(4, 1, 1), wear=.7); p.box((0, 4.02, -3.2), (3.0, .22, .95), 'mossy', b=.04, n=(3, 1, 1), wear=.6, top=True)
    with p.at(0, 3.62, -2.665, ry=0): sign(p, 0, .42, w=.10); [p.sweep([(s * .5, 0, 0), (s * 1.5, 0, 0)], [(-.02, -.0), (.02, -.0), (.02, .01), (-.02, .01)], 'gold', up=(0, 0, 1)) for s in (-1, 1)]
    for s in (-1, 1):                                                          # side walls and a back wall: a small room behind the door, open above
        p.box((s * 1.75, 1.3, -5.0), (.6, 3.4, 2.9), 'stone', b=.04, n=(1, 2, 3), wear=.5, tint=.94)
    p.box((0, 1.0, -6.45), (4.1, 2.9, .6), 'stone', b=.04, n=(4, 2, 1), wear=.6, tint=.94)
    p.box((0, -.02, -4.8), (3.0, .10, 3.0), 'stone', b=.02, tint=.85);
    with p.at(0, 0, -5.35): p.lathe([(0, .80), (.40, .80), (.44, .74), (.36, .64), (.26, .56), (.26, .20), (.40, .10), (.44, .0)], 14, 'stone', b=.02)
    for x in (-2.7, 0, 2.7):
        with p.at(x, 0, .6): p.lathe([(0, .12), (.84, .12, 'stone', dict(flat=2.)), (.90, .08), (.94, -.5)], 18, 'stone', b=.02, tint=.92)
    for i in range(11): x, z = [(-1.4, -1.5), (0, -1.6), (1.4, -1.4), (-2.4, -1.0), (2.5, -1.1), (0, -.7), (-1.3, .4), (1.35, .5), (0, 2.1), (-.9, 2.9), (1.0, 3.2)][i]; p.box((x, -.03, z), (r.uniform(.9, 1.25), .12, r.uniform(.8, 1.0)), 'mossy', b=.03, tint=r.uniform(.85, 1), top=False)
    for i, (x, z, s, t) in enumerate(((-4.6, -1.6, .75, .4), (4.9, -1.5, .85, 1.3), (-3.6, -4.6, .9, 2), (3.7, -4.8, .8, 3), (4.0, 2.6, .5, 1), (-4.2, 2.9, .42, 2.2))): rock(p, x, .1, z, s, s * .7, s * .85, 70 + i, 'stone', 2, 8, .5, 1., t)
    with p.at(4.3, .15, .9, ry=.5, rz=PI / 2 - .10): p.lathe([(.42, 1.1), (.40, -.9), (.46, -1.1)], 12, 'stone', b=.03); p.lathe([(0, 1.1), (.42, 1.1)], 12, 'stone')                      # a pillar that fell
    for i, (x, y, z, a, b) in enumerate(((-4.0, 2.5, -3.2, .7, .5), (3.1, 3.28, -3.2, .7, .5), (0, 4.12, -3.2, 1.2, .5), (-1.75, 3.0, -5.2, .34, .8), (1.75, 3.0, -4.6, .34, .9), (-2.6, .0, -2.2, .9, .4), (2.9, 0, -2.1, 1.0, .4))): pad(p, x, y, z, a, b, .12, i)
    leaves(p, [((3.5, 2.6, -3.0), (.8, .5, .5)), ((-1.5, 4.15, -3.2), (.7, .4, .5)), ((-4.8, .5, -3.0), (.7, .6, .6))], 16, .8, (.80, 1.02, .70), 5, 7)
@piece(**{**LOOSE, 'ground': .12})
def d_turn(p):
    """a stone with three faces that turns on its foot; its foot at y .12. In front (+z): the sun, then every third of a round the fish and the mountain"""
    R = .60; A = [PI / 3 + i * TAU / 3 for i in range(3)]; C = [(math.sin(a) * R * 1.16, math.cos(a) * R * 1.16) for a in A]; Q = []
    for i in range(3): a, b = np.array(C[i]), np.array(C[i - 1]); c = np.array(C[(i + 1) % 3]); Q += [a + unit(b - a) * .14, a + unit(c - a) * .14]
    p.prism(Q, 1.72, .14, 'stone', b=.05, soft=20); p.prism([q * .86 for q in np.array(Q)], 1.90, 1.70, 'mossy', b=.05, soft=20)
    for i in range(3):
        with p.at(0, .92, 0, ry=i * TAU / 3): sign(p, i, .86, z=R * .58 + .012, w=.085)
@piece(**{**LOOSE, 'ground': 0})
def d_door(p):
    """the door of the ruin: 2.2 wide, 3.3 high; it sinks into the ground"""
    p.box((0, 1.65, 0), (2.22, 3.32, .42), 'stone', b=.05, n=(2, 3, 1), wear=.4, tint=.96); p.box((0, 1.65, .20), (1.8, 2.86, .08), 'stone', b=.03, tint=1.02, faces='xXyYZ')
@piece(**LOOSE)
def d_mural_sun(p): sign(p, 0, .9, w=.10, tint=(1., .80, .50))
@piece(**LOOSE)
def d_mural_fish(p): sign(p, 1, .9, w=.10, tint=(.55, .95, .95))
@piece(**LOOSE)
def d_mural_peak(p): sign(p, 2, .9, w=.10, tint=(.86, .74, 1.))

# ------------------------------------------------------------------ the hot spring: water 2.4 round at y .30
@far
@piece(**O)
def d_spring(p):
    p.lathe([(0, .30), (2.5, .30, 'pool', dict(flat=5.1))], 26, 'pool', b=0, tint=(1.05, 1.12, 1.12)); q = np.random.default_rng(3); n = 9 if p.lo else 15
    for i in range(n):
        a = .42 + (i + .5 + q.uniform(-.12, .12)) / n * (TAU - .84); h = q.uniform(.40, .62) + .55 * max(0, -math.cos(a)) ** 2; c = polar(a, 2.72); rock(p, c[0], h * .25, c[2], .62 * 15 / n * .9, h, .52, 20 + i, 'stone', 2, 8, .62, q.uniform(.9, 1.06), a)
    for i, (a, w) in enumerate(((-.24, .56), (.24, .52))): c = polar(a, 2.75); rock(p, c[0], .02, c[2], w, .36, .5, 70 + i, 'stone', 2, 9, .5, 1., a)                    # low here: this is where you get in
    for i, a in enumerate((1.2, 2.4, 3.4, 4.6, 5.2)): c = polar(a, 2.8); pad(p, c[0], .55 + .45 * max(0, -math.cos(a)) ** 2, c[2], .42, .3, .09, i)
    for s, x in ((-1, -1.2), (1, 1.25)): rock(p, x, .14, -2.0, .55, .20, .40, 90 + s, 'stone', 1, 8, .5, .92)                                                        # seats under water
    X = curve([(-1.5, 1.45, -3.5), (-1.1, 1.42, -2.9), (-.72, 1.20, -2.25)], 6); p.sweep(X, [(.085 * math.cos(a), .085 * math.sin(a)) for a in np.arange(8) * TAU / 8], 'bamboo', soft=80, tint=1.05)
    for x, z in ((-1.32, -3.2), (-.98, -2.95)): p.sweep([(x, -.3, z), (x + .02, 1.75, z)], [(.05 * math.cos(a), .05 * math.sin(a)) for a in np.arange(7) * TAU / 7], 'bamboo', soft=80, up=(0, 0, 1))
    rock(p, .2, .4, -3.3, 1.15, 1.25, .85, 95, 'stone', 2, 9, .5); rock(p, 1.55, .2, -3.2, .8, .85, .7, 96, 'stone', 2, 9, .5); pad(p, .2, 1.46, -3.3, .72, .5, .15, 12)
    with p.at(2.95, 0, 1.35): p.lathe([(.12, .72), (.14, .4), (.22, .22), (.30, .12), (.32, -.3)], 12, 'stone', b=.02); p.lathe([(0, 1.36), (.12, 1.30), (.40, 1.10), (.38, 1.04), (.18, 1.02)], 6, 'stone', b=.02); p.lathe([(.17, 1.03), (.19, .88), (.17, .72)], 6, 'paper', b=0)
    p.box((-2.75, .30, 1.55), (.95, .07, .46), 'plank', b=.015, grain=0); [p.box((-2.75 + s * .36, .14, 1.55), (.07, .28, .40), 'wood', b=.01) for s in (-1, 1)]; [p.box((-2.86, .37 + .06 * i, 1.55), (.40 - .03 * i, .06, .30), 'silk', b=.02, tint=(ROSE, col(1, 1, .96), TEAL)[i]) for i in range(3)]; pot(p, -2.42, .335, 1.55, .10, .13, 'pot', 'clay', 0, 1, 10)
    leaves(p, [((1.95, 1.35, -3.5), (.7, .55, .55)), ((-2.6, 1.0, -2.3), (.65, .5, .5))], 18, .75, (.72, 1.0, .72), 7, 5)

# ------------------------------------------------------------------ the gate that only opens from the other side; the two leaves are loose
@far
@piece(**{**O, 'reach': 1.4})
def d_gate(p):
    r = np.random.default_rng(6)
    for s in (-1, 1):
        for j in range(4):
            w = 2.7 - .30 * (j > 2) - .1 * j; p.box((s * (1.62 + w / 2 - .1), -.05 + j * .72, 0), (w, .71, .84 - .03 * j), 'stone', b=.04, n=(3, 1, 1), wear=.6, tint=r.uniform(.9, 1.04))
        p.box((s * 1.45, 1.75, 0), (.62, 4.3, 1.02), 'stone', b=.05, n=(1, 4, 1), wear=.5, tint=1.02); p.box((s * 1.45, 3.98, 0), (.80, .20, 1.2), 'stone', b=.04)
        for z in (-1, 1):
            with p.at(s * 1.45, 2.7, z * .52, ry=0 if z > 0 else PI): sign(p, 2 if s > 0 else 0, .40, w=.09)
        rock(p, s * 4.3, .3, .1, .7, .8, .62, 30 + s, 'stone', 2, 8, .5); rock(p, s * 2.6, .02, .72, .42, .3, .34, 34 + s, 'stone', 1, 8, .5); pad(p, s * 2.7, 2.46, 0, .9, .36, .13, 4 + s); pad(p, s * 3.6, .0, .6, .6, .36, .12, 8 + s)
    p.box((0, 4.26, 0), (4.5, .34, .42), 'lacquer', b=.03, grain=0, n=(4, 1, 1), wear=.3); p.box((0, 3.80, 0), (2.4, .20, .26), 'lacquer', b=.02, grain=0)
    hip = [(-2.75, 4.44), (2.75, 4.44)]
    for f in (1, -1): p.skin(lambda u, v: (-2.7 + 5.4 * u, 4.98 - .48 * v ** .8 + .16 * np.abs(2 * u - 1) ** 4, f * (.05 + .95 * v)), 5 if p.lo else 10, 2 if p.lo else 4, 'rows', lambda x, y: (y * 1.05 / 4.8, x * 5.0 % 1.0 if False else x), tint=.95, both=True)
    p.sweep([(-2.8, 5.18, 0), (-1.8, 5.03, 0), (1.8, 5.03, 0), (2.8, 5.18, 0)], [(-.09, -.09), (.09, -.09), (.07, .10), (-.07, .10)], 'lacquer')
    p.box((0, -.02, 0), (2.3, .14, 1.2), 'mossy', b=.03, n=(3, 1, 1), wear=.6); lantern(p, 0, 3.70, .30, .19, .4, 12, True)
@piece(**{**LOOSE, 'ground': 0})
def d_leaf(p):
    """one leaf of the gate: hinge at x 0, 1.13 wide to +x, 3.5 high; the bar and its hooks are at the back (-z)"""
    for i in range(3 if p.lo else 5): n = 3 if p.lo else 5; w = 1.12 / n; p.box((.01 + w * (i + .5), 1.76, 0), (w - .012, 3.46 + .03 * (i % 2), .12), 'plank', b=.015, grain=1, n=(1, 3, 1), wear=.3, tint=.80 + .06 * (i % 3))
    for y in (.62, 1.80, 3.0):
        for z in (1, -1): p.box((.56, y, z * .085), (1.10, .15, .05), 'bronze', b=.012, grain=0); [knob(p, x, y, z * .115, .03, 'gold', 6) for x in (.14, .56, .98)] if not p.lo else None
    p.box((.80, 1.45, -.17), (.12, .30, .16), 'bronze', b=.02)
@piece(**LOOSE)
def d_bar(p): p.box((0, 0, 0), (2.0, .17, .13), 'wood', b=.025, grain=0, n=(4, 1, 1), wear=.6, tint=1.1); [p.box((s * .92, 0, 0), (.08, .20, .16), 'bronze', b=.01) for s in (-1, 1)]

# ------------------------------------------------------------------ the hollow tree: a room below, a stair of fungus round it, a balcony among the leaves
TREE = dict(steps=8, y0=.85, rise=.80, turn=.62, a0=.98)                       # the same in places/discover.js
@far
@piece(**{**O, 'reach': 2.2, 'dark': 1.1})
def d_tree(p):
    D = .52; H = 10.5; m, k = (9, 19) if p.lo else (17, 37); y = np.r_[np.linspace(-.6, 2.2, 3 if p.lo else 6), np.linspace(2.2, 3.1, 2 if p.lo else 4)[1:], np.linspace(3.1, H, 6 if p.lo else 9)[1:]]; op = np.clip((y - 2.2) / .9, 0, 1)[:, None]; A = np.linspace(D, TAU - D, k)[None] * (1 - op) + np.linspace(0, TAU, k)[None] * op; Rr = np.interp(y, [-.6, .3, 1.6, 3.6, 6, 8.5, 10.5], [4.0, 3.45, 2.95, 2.55, 2.1, 1.75, 1.55])[:, None]
    lob = 1 + (.05 + .11 * np.exp(-np.clip(y, 0, 99) / 1.6))[:, None] * np.cos(6 * A + y[:, None] * .5) + .03 * np.sin(11 * A - y[:, None]); c = np.stack([.35 * np.sin(y * .35), 0 * y, .25 * np.sin(y * .3 + 1) - .2], 1)[:, None]; P = c + np.stack([np.sin(A) * Rr * lob, y[:, None] * np.ones_like(A), np.cos(A) * Rr * lob], -1)
    moss = lambda P, N: 1 + (sm(.15, .8, N[..., 1] + .5 * np.sin(P[..., 0] * 1.7 + P[..., 2] * 2.1) * (P[..., 1] < 4)) * .8)[..., None] * (col(.60, 1.02, .42) - 1); U = lambda m, k: uv('bark', y[:, None] / 5.12 * np.ones((1, k)), .02 + .96 * np.abs((np.linspace(0, 6, k)[None] % 2) - 1) * np.ones((m, 1))); grid(p, P, 'bark', U, moss, False, c)
    mi = m * 2 // 5 + 1; yi = np.linspace(-.1, 3.55, mi); Ri = np.interp(yi, [0, 2.2, 3.1, 3.55], [2.45, 2.15, 1.35, .02])[:, None]; oi = np.clip((yi - 2.75) / .5, 0, 1)[:, None]; Ai = np.linspace(D, TAU - D, k)[None] * (1 - oi) + np.linspace(0, TAU, k)[None] * oi; Q = np.stack([np.sin(Ai) * Ri * (1 + .05 * np.cos(5 * Ai)), yi[:, None] * np.ones_like(Ai), np.cos(Ai) * Ri], -1)
    grid(p, Q, 'wood', lambda m, k: uv('wood', yi[:, None] / 5.12 * np.ones((1, k)), .02 + .96 * np.abs((np.linspace(0, 9, k)[None] % 2) - 1) * np.ones((m, 1))), lambda P, N: (.62 + .25 * P[..., 1:2] / 3.5) * col(1.1, .86, .66), False, Q * V3(2, 1, 2)); kk, P_, N_, U_, C_, T_ = p.f[-1]
    if (N_ * (P_ - V3(0, 1.5, 0))).sum() > 0: p.f[-1] = (kk, P_, -N_, U_, C_, T_[:, ::-1])
    for s in (-1, 1): X = [(s * 1.52, -.3, 2.95), (s * 1.42, 1.2, 2.62), (s * 1.05, 2.5, 2.42), (0, 3.12, 2.35)]; limb(p, curve(X, 9), np.linspace(.42, .30, 9), 9, 'bark', lambda t, a: 1 + .1 * np.cos(3 * a + 5 * t), .8, .6, 1.)
    for i, a in enumerate((1.05, 1.75, 2.5, 3.3, 4.1, 4.75, 5.35)): e = polar(a + .22 * (i % 2 * 2 - 1), 5.0 - .4 * (i % 3), -.35); limb(p, curve([polar(a, 2.6, 1.25), polar(a, 3.5, .62), polar(a + .1 * (i % 2 * 2 - 1), 4.3, .16), e], 7), np.interp(np.linspace(0, 1, 7), [0, .4, 1], [.62, .46, .12]), 7, 'bark', lambda t, a: 1 + .12 * np.cos(3 * a + 5 * t), .8, .8, 1., False)
    with p.at(0, 0, 0): p.lathe([(0, .10), (2.35, .08, 'rings', dict(flat=4.8))], 20, 'rings', b=0); p.lathe([(2.35, .08), (2.75, .02)], 20, 'moss', b=0)
    p.lathe([(0, .50), (.52, .50, 'rings', dict(flat=1.06)), (.55, .46), (.46, .40, 'bark'), (.42, .08, 'bark')], 14, 'rings', b=0); pot(p, .10, .505, -.05, .14, .22, 'pot', 'jar', .5, seg=14, lid=True); [pot(p, x, .505, z, .05, .06, 'pot', 'glaze', 0, t, 9) for x, z, t in ((-.26, .16, MINT), (.30, .24, ROSE))]
    for x, z, t in ((-1.15, .15, ROSE), (1.15, .0, TEAL), (0, -1.2, HONEY)): puff(p, x, .19, z, .40, .10, .40, tint=t, seg=16)
    for i, (a, yy) in enumerate(((2.0, 1.75), (4.25, 1.9))):                   # small round windows, warm inside and out
        for rr, f in ((2.08, -1), (2.93, 1)):
            with p.at(*polar(a, rr, yy), ry=a + (0 if f > 0 else PI), rx=0): p.lathe([(0, .0), (.30, 0, 'paper', dict(flat=.62))], 14, 'paper', b=0) if False else None
        with p.at(*polar(a, 2.92, yy), ry=a, rx=PI / 2): p.lathe([(0, .10), (.30, .10)], 14, 'paper', b=0); p.lathe([(.29, .17), (.40, .16), (.42, -.2)], 14, 'lacquer', b=.01)
    lantern(p, 0, 3.0, .10, .24, .5, 14, True); lantern(p, 1.9, 2.55, 3.15, .20, .42, 12, True)
    T = TREE
    for i in range(T['steps']):                                                # the stair: flat fungus, wide enough to stand still on
        a = T['a0'] + i * T['turn']; yy = T['y0'] + i * T['rise']; rr = float(np.interp(yy, [0, 1.6, 3.6, 6, 8.5], [3.5, 3.0, 2.6, 2.15, 1.8])) + .72; c = polar(a, rr, yy)
        with p.at(*c, ry=a): P = [(0, .02), (.55, .0), (.86, -.07), (.98, -.17), (.93, -.25)]; p.lathe([(x, y_, 'capo', dict(uvv=((max(0, j - 1)) / 4 * .98, j / 4 * .98), n=2)) for j, (x, y_) in enumerate(P)], 20, 'capo', b=0, soft=88, squash=(.98, .90)); p.lathe([(.93, -.25), (.5, -.20, 'gills', dict(uvv=(1, .5), n=2)), (.2, -.42, 'gills', dict(uvv=(.5, 0), n=2))], 20, 'gills', b=0, soft=80, tint=col(1, .86, .60), squash=(.98, .90))
        limb(p, curve([c + polar(a, -1.0, -.75), c + polar(a, -.5, -.42), c + V3(0, -.18, 0)], 4), [.30, .22, .16, .14], 7, 'stem', None, 1., 0, col(1, .92, .80), False)
    a = T['a0'] + T['steps'] * T['turn'] + .12; yy = T['y0'] + T['steps'] * T['rise']; c = polar(a, 3.05, yy)
    with p.at(*c, ry=a):
        planks(p, 1.65, -1.5, 1.35, 7, 0., .10, over=.05); [p.sweep([(x, -.15, -1.3), (x, -.15, 1.3)], [(-.07, -.07), (.07, -.07), (.07, .07), (-.07, .07)], 'wood') for x in (-1.3, 1.3)]; [limb(p, curve([(x * .5, -1.9, -1.6), (x, -.9, -.6), (x * 1.05, -.2, .9)], 4), [.16, .13, .11, .09], 6, 'bark') for x in (-1.2, 1.2)]
        for A_, B_ in (((-1.62, 1.35), (1.62, 1.35)), ((1.62, 1.35), (1.62, -.7)),): L_ = np.linspace(0, 1, 5)[:, None]; W = np.array(A_)[None] * (1 - L_) + np.array(B_)[None] * L_; p.sweep([(x, .92, z) for x, z in W], [(-.05, -.04), (.05, -.04), (.05, .04), (-.05, .04)], 'wood'); [p.box((x, .46, z), (.06, .92, .06), 'wood', b=0, faces='xXzZ') for x, z in W]
        p.box((0.0, .26, .95), (1.3, .08, .42), 'plank', b=.015, grain=0); [p.box((s * .5, .11, .95), (.08, .22, .36), 'wood', b=0) for s in (-1, 1)]; lantern(p, 1.45, 1.75, 1.2, .18, .38, 12, True); p.sweep([(1.62, .9, 1.35), (1.62, 1.8, 1.3), (1.45, 1.82, 1.2)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'wood', up=(0, 0, 1))
    top = c + 0
    for i, (dx, dz, dy, L_) in enumerate(((3.0, 1.0, 3.0, 1), (-2.6, 1.8, 3.4, 1), (-1.6, -2.9, 2.8, 1), (2.0, -2.4, 3.6, 1), (.2, .2, 4.4, 1))): limb(p, curve([(.3, 9.2, 0), (.3 + dx * .5, 9.8 + dy * .32, dz * .5), (dx, 9.6 + dy * .8, dz)], 5), np.linspace(.85, .25, 5), 7, 'bark', None, .8, .4, 1., False)
    leaves(p, [((0, 14.6, 0), (3.6, 2.0, 3.4)), ((3.6, 13.0, 1.3), (2.6, 1.6, 2.4)), ((-3.2, 13.2, 2.0), (2.7, 1.7, 2.5)), ((-2.2, 12.8, -3.2), (2.6, 1.6, 2.5)), ((2.6, 13.2, -2.8), (2.6, 1.7, 2.4))], 9, 1.7, (.62, 1.0, .74), 5, 4)

# ------------------------------------------------------------------ the smugglers' cave: a front door, a back door, and a wall that is only a curtain
DEN = dict(front=0., back=2.15, niche=4.10)                                    # the same in places/discover.js
def dome(p, c, prof, holes, tile, shade, inside, m, k, s=1.):
    """a round room (or the hill over it). prof: (radius, height) from the foot to the top; holes: (angle, half as wide, high)"""
    prof = np.array(prof, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; q = np.linspace(0, t[-1], m); hy = [float(np.interp(h, prof[:, 1], t)) for _, _, h in holes if h < prof[-1, 1]]
    q = np.unique(np.r_[q, hy].round(4)); q = q[np.r_[True, np.diff(q) > .12] | np.isin(q, np.round(hy, 4))]; m = len(q); R, y = np.interp(q, t, prof[:, 0])[:, None], np.interp(q, t, prof[:, 1])[:, None]; E_ = np.round([e % TAU for a, wide, _ in holes for e in (a - wide, a + wide)], 4); A = np.unique(np.r_[np.linspace(0, TAU, k), E_].round(4)); A = A[np.r_[True, np.diff(A) > .05] | np.isin(A, E_)]; A[-1] = TAU; k = len(A); A = A[None]       # a line of points on every edge, so an opening is smooth
    w = 1 + (.045 * np.sin(A * 5 + y * 1.6 + s) + .03 * np.sin(A * 9 - y * 2.1)) * np.clip(R, 0, 1); P = np.stack([c[0] + np.sin(A) * R * w, y + .12 * np.sin(A * 6 + s) * (q[:, None] / t[-1]), c[2] + np.cos(A) * R * w], -1); L = 5.12
    N = grid(p, P, tile, lambda m, k: uv(tile, A * R.max() * .7 / L * np.ones((m, 1)), .05 + .9 * np.abs((q[:, None] * .7 / 1.12 * np.ones((1, k))) % 2 - 1)), shade, False, P * 2)[1]; kk, P_, N_, U_, C_, T_ = p.f[-1]; o = P_ - (V3(c[0], 1.5, c[2])); wrong = (N_ * o).sum() > 0
    ring = np.interp(q[(T_ // k)].mean(1), t, prof[:, 1]); at_ = A[0][(T_ % k)].mean(1)
    if wrong == inside: N_, T_ = -N_, T_[:, ::-1]
    a = at_; keep = np.ones(len(T_), bool)
    for h, wide, high in holes: keep &= ~((np.abs((a - h + PI) % TAU - PI) < wide) & (ring < high))
    p.f[-1] = (kk, P_, N_, U_, C_, T_[keep])
@far
@piece(ground=0, remap=ALL, reach=2.4, dark=1.2)
def d_den(p):
    r = np.random.default_rng(12); F, B, S_ = DEN['front'], DEN['back'], DEN['niche']; H_ = [(F, .40, 3.3), (B, .30, 2.8), (S_, .30, 2.9)]; near = lambda a, h, w: abs((a - h + PI) % TAU - PI) < w; nc = polar(S_, 6.75)
    dark = lambda P, N: (.50 + .26 * (P[..., 1:2] / 5) ** 2) * np.array([1.04, .92, .86])
    dome(p, V3(0, 0, 0), [(5.35, -.3), (5.3, 1.6), (4.6, 3.4), (3.0, 4.7), (.02, 5.2)], H_, 'stone', dark, True, 7 if p.lo else 11, 25 if p.lo else 43)
    dome(p, nc, [(1.98, -.3), (1.98, 2.7), (1.5, 3.2), (.02, 3.5)], [((S_ + PI) % TAU, .95, 3.0)], 'stone', dark, True, 4 if p.lo else 6, 11 if p.lo else 19, 3.)
    dome(p, V3(0, 0, 0), [(7.2, -.4), (7.0, 1.4), (6.2, 3.7), (4.0, 5.5), (.02, 6.2)], [(F, .46, 3.7), (B, .36, 3.2), (S_, .30, 3.0)], 'moss', lambda P, N: (1.18 + .1 * np.clip(P[..., 1:2] / 6, 0, 1)) * np.ones(3), False, 6 if p.lo else 10, 21 if p.lo else 35, 1.)
    dome(p, nc, [(2.7, -.4), (2.62, 2.5), (1.9, 3.6), (.02, 4.25)], [((S_ + PI) % TAU, 1.15, 3.35)], 'moss', lambda P, N: 1.14 * np.ones(3), False, 4 if p.lo else 6, 11 if p.lo else 17, 2.)
    n = 13
    for i in range(n):                                                         # the blocks of the hill come through the grass
        a = (i + .5) / n * TAU
        if near(a, F, .62) or near(a, B, .50) or near(a, S_, .40): continue
        q = polar(a, 6.95); h = r.uniform(2.0, 3.6); rock(p, q[0], h * .22, q[2], r.uniform(1.3, 1.8), h, r.uniform(1.1, 1.5), 300 + i, 'stone', 2, 9, .45, r.uniform(.9, 1.05), a)
    for a, hw, h, R, kk in ((F, .47, 3.3, 6.75, 1.), (B, .38, 2.8, 6.75, .85)):                                                                        # two that hold each mouth, and one on top
        for s in (-1, 1): q = polar(a + s * (hw + .02), R); rock(p, q[0], h * .33, q[2], 1.0 * kk, h * .92, 1.25 * kk, 330 + s + int(a * 10), 'stone', 2, 9, .45, 1., a)
        q = polar(a, R - .1); rock(p, q[0], h + .62, q[2], 2.9 * kk, .85, 1.3 * kk, 340 + int(a * 10), 'stone', 2, 9, .45, 1.02, a)
    for i, (a, z, h) in enumerate(((.95, 7.9, .1), (3.2, 8.0, .1), (5.4, 7.9, .1))): q = polar(a, z); rock(p, q[0], .1, q[2], .8, .55, .7, 360 + i, 'stone', 1, 8, .5, 1., a)
    p.lathe([(0, .04), (3.2, .035), (5.75, .02)], 14 if p.lo else 24, 'mossy', b=0, soft=88, tint=(.80, .70, .60))
    with p.at(nc[0], 0, nc[2]): p.lathe([(0, .05), (2.3, .03)], 12, 'mossy', b=0, soft=88, tint=(.80, .70, .60))
    Z = polar(S_, 5.18); q = V3(math.cos(S_), 0, -math.sin(S_)); p.sweep([Z - q * 1.95 + V3(0, 2.98, 0), Z + q * 1.95 + V3(0, 2.98, 0)], [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)], 'wood')                 # the rod of the curtain
    with p.at(*polar(S_, 5.70), ry=S_):                                        # the passage between the two rooms: two posts of rock and one across
        for s in (-1, 1): p.box((s * 1.80, 1.45, 0), (.56, 3.5, 1.5), 'stone', b=.12, n=(2, 5, 2), wear=.4, tint=(.56, .49, .45))
        p.box((0, 3.24, .06), (4.1, .56, 1.6), 'stone', b=.12, n=(6, 2, 2), wear=.4, tint=(.56, .49, .45))
    with p.at(*polar(S_, 7.75), ry=S_ + PI):                                   # the winch behind it
        for s in (-1, 1): p.box((s * .55, .62, 0), (.14, 1.24, .18), 'wood', b=.02, grain=1); p.box((s * .55, .05, .1), (.20, .12, .7), 'wood', b=.02, grain=2)
        p.sweep([(-.62, 1.0, 0), (.62, 1.0, 0)], [(.17 * math.cos(a), .17 * math.sin(a)) for a in np.arange(9) * TAU / 9], 'rope', soft=80); pipe(p, [(0, 1.1, -.1), (0, 2.2, -.2), (.1, 3.1, .5)], .03, 'rope', 5, cap=False)
    for x, y, z, w, t in ((.55, .43, -4.25, .86, .1), (-.42, .43, -4.45, .84, -.2), (.10, 1.25, -4.35, .78, .35), (3.75, .38, .95, .76, .5)):                 # what they brought
        with p.at(x, y, z, ry=t): p.box((0, 0, 0), (w, w, w), 'panel', b=.025); [p.box((s * w * .47, 0, w * .5), (.09, w, .04), 'wood', b=.01) for s in (-1, 1)]
    for x, z, k in ((1.75, -4.25, 1.), (3.95, 2.0, .9), (-4.15, 1.4, 1.05), (-3.5, 2.55, .85)):
        with p.at(x, 0, z): p.lathe([(0, 1.0 * k), (.33 * k, 1.0 * k), (.36 * k, .96 * k), (.45 * k, .5 * k), (.36 * k, .0)], 14, 'plank', b=.01); [p.lathe([(.40 * k + .012, y + .04), (.435 * k + .014, y - .04)] if y < .5 else [(.425 * k + .014, y + .04), (.415 * k + .02, y - .04)], 14, 'bronze', b=0) for y in (.26 * k, .74 * k)]
    puff(p, 2.75, .10, 3.1, .55, .13, .42, tint=ROSE, seg=14, turn=.6); puff(p, -2.6, .12, 3.5, .50, .14, .40, tint=TEAL, seg=14, turn=-.5)
    with p.at(0, 5.0, 0): p.box((1.2, -.1, -.9), (.16, .30, .5), 'wood', b=.02)
    for x, y, z in ((2.9, 2.75, -3.1), (-3.6, 2.7, 1.9), (nc[0] + .7, 2.35, nc[2] - .2)): lantern(p, x, y, z, .21, .44, 12, True); pipe(p, [(x, y, z), (x * 1.02, y + 1.6, z * 1.02)], .018, 'rope', 4, cap=False)
    for i, (a, R, h) in enumerate(((.5, 3.4, 5.35), (1.7, 3.0, 5.6), (3.0, 3.6, 5.3), (4.5, 3.0, 5.6), (5.6, 3.7, 5.2), (0, .5, 6.05))): q = polar(a, R); rock(p, q[0], h, q[2], 1.25, .55, 1.05, 370 + i, 'stone', 1, 9, .45, 1., a)
    for i, a in enumerate((1.1, 3.1, 5.3)): q = polar(a, 6.0); pad(p, q[0], 4.1, q[2], 1.0, .85, .3, 50 + i, (0, 0), 9)
@piece(**LOOSE)
def d_drape(p):
    """the wall that is a curtain: hangs from y 0 down to -2.95, 3.9 wide, in the colours of the rock"""
    p.skin(lambda u, v: (-1.95 + 3.9 * u, -2.95 * v - .05 * np.sin(u * 23) * v, .11 * np.sin(u * 26 + 1.5 * v) * (.35 + .65 * v) + .05 * np.sin(u * 9)), 10 if p.lo else 26, 2 if p.lo else 5, 'stone', lambda x, y: (y * 2.95 * .75 / 5.12, x * .96 + .02), tint=col(.70, .62, .56), both=True)
@piece(**LOOSE)
def d_dinghy(p):
    """a small boat that hangs from one rope (its ring at y 1.75); its keel at y 0. 3.2 long over x; the chest amidships"""
    hull = lambda u, v: (1.6 * (2 * u - 1), .52 * np.abs(2 * v - 1) ** 2.4 + .22 * np.abs(2 * u - 1) ** 3, .66 * (2 * v - 1) * (1 - .97 * np.abs(2 * u - 1) ** 3.2) * (.72 + .28 * np.abs(2 * v - 1)))
    p.skin(hull, 6 if p.lo else 14, 6 if p.lo else 10, 'plank', lambda x, y: (y * 3.2 / 5.12, x * .96 + .02), tint=1.05, both=True)
    for v in (0, 1): X = [hull(np.array(u), np.array(float(v))) for u in np.linspace(0, 1, 7 if p.lo else 13)]; p.sweep([tuple(float(c) for c in q) for q in X], [(-.05, -.035), (.05, -.035), (.05, .04), (-.05, .04)], 'lacquer')
    for x in (-.92, .92): p.box((x, .40, 0), (.24, .05, .84), 'plank', b=.01, grain=2)
    with p.at(0, .10, 0): p.box((0, .24, 0), (.80, .44, .54), 'wood', b=.03, grain=0); p.box((0, .52, 0), (.84, .16, .58), 'lacquer', b=.05, grain=0); [p.box((x, .32, 0), (.07, .62, .60), 'gold', b=.01) for x in (-.27, .27)]; p.box((0, .42, .29), (.15, .18, .04), 'gold', b=.015)
    for x in (-1.25, 1.25): pipe(p, [(x, .60, 0), (0, 1.75, 0)], .024, 'rope', 4, cap=False)

# ------------------------------------------------------------------ the sunken shrine: a round pool of steps above the ground. Rim 2.8, then 1.9, 1.0 and the floor at .1
RINGS = [(5.9, 4.8, 2.8), (4.8, 3.7, 1.9), (3.7, 2.6, 1.0)]                    # out, in, top: the same in places/discover.js
BELLS = [(PI, 5.35, 2.8), (.95, 3.15, 1.0), (4.55, 2.0, .1)]
@far
@piece(**{**O, 'reach': 1.6})
def d_shrine(p):
    r = np.random.default_rng(21); seg = 26 if p.lo else 48
    p.lathe([(0, .10, 'medal', dict(flat=5.4)), (2.7, .10, 'medal', dict(flat=5.4))], seg, 'medal', b=0, tint=(.80, .92, .92))
    for i, (o, n, t) in enumerate(RINGS): k = (11, 14, 18)[2 - i]; ringstones(p, n, o, t, k, 'stone', .9, .02, .035, .1 * i, (.88, 1.04), 1 if p.lo else 3)
    p.lathe([(5.86, 2.66), (6.05, 1.2), (6.35, -.5)], seg, 'brick', b=0, soft=85, tint=(.86, .92, .90)); p.lathe([(5.86, 2.72), (6.10, 2.72), (6.10, 2.50), (5.98, 2.46)], seg, 'stone', b=.02)
    for i in range(7): w = 3.2 + .10 * i; y = 2.8 - .4 * i; p.box((0, y - .42, 6.25 + .55 * i), (w, .84, .62), 'stone', b=.035, n=(3, 1, 1), wear=.5, tint=r.uniform(.92, 1.05))                                  # the stair in front
    for s in (-1, 1):
        X = [(s * 1.95, 2.95, 6.0), (s * 2.0, 1.6, 7.9), (s * 2.1, .1, 9.9)]; p.sweep(X, [(-.17, -.5), (.17, -.5), (.17, .16), (-.17, .16)], 'stone')
        with p.at(s * 2.0, 2.8, 5.75): p.lathe([(.26, 0), (.26, .14), (.18, .22), (.16, .95), (.24, 1.02), (.24, 1.12)], 10, 'stone', b=.015); lantern(p, 0, 1.62, 0, .21, .44, 12, False)
    for a, h in ((1.25, 1.5), (2.2, .7), (4.1, 1.7), (5.05, .5)):              # what is left of the pillars
        q = polar(a, 5.4)
        with p.at(q[0], 2.8, q[2]): p.lathe([(0, h), (.27, h), (.29, h - .05), (.27, .25), (.36, .20), (.36, 0)], 10 if p.lo else 14, 'stone', b=.02, tint=.98)
        pad(p, q[0], 2.8 + h, q[2], .27, .25, .08, int(a * 9))
    for i, (a, R, y) in enumerate(BELLS):                                      # where the bells hang
        q = polar(a, R)
        with p.at(q[0], y, q[2], ry=a + PI):
            for s in (-1, 1): p.box((s * .52, .82, 0), (.13, 1.64, .15), 'lacquer', b=.02, grain=1, tint=(1., .88, .76)[i]); p.box((s * .52, .06, 0), (.24, .14, .30), 'stone', b=.02)
            p.box((0, 1.62, 0), (1.42, .13, .17), 'lacquer', b=.02, grain=0, tint=(1., .88, .76)[i])
            if i == 0:
                for f in (1, -1): p.skin(lambda u, v: (-.98 + 1.96 * u, 2.12 - .36 * v ** .8 + .10 * np.abs(2 * u - 1) ** 4, f * (.03 + .62 * v)), 3 if p.lo else 8, 2 if p.lo else 3, 'rows', lambda x, y: (y * .7 / 4.8, x), tint=.95, both=True)
                p.sweep([(-1.02, 2.24, 0), (0, 2.14, 0), (1.02, 2.24, 0)], [(-.06, -.05), (.06, -.05), (.05, .07), (-.05, .07)], 'lacquer'); [p.box((s * .52, 1.85, 0), (.10, .4, .12), 'lacquer', b=0) for s in (-1, 1)]
    X = np.array([polar(a, R, y) for a, R, y in zip(np.linspace(.35, 5.6, 15), np.linspace(1.02, .80, 15), np.interp(np.linspace(0, 1, 15), [0, .4, 1], [.40, .46, .24]))]); W = np.interp(np.linspace(0, 1, 15), [0, .15, .45, .75, 1], [.30, .40, .46, .26, .10])       # who sleeps there: long, round and rolled up, its nose on its tail
    limb(p, X, W, 8 if p.lo else 12, 'stone', None, 1., .55, (1.10, 1.08, 1.0)); h = X[0] + V3(.05, .16, .22); V, T = BALLS[1 if p.lo else 2]
    solid(p, V * [.40, .33, .42] + h, T, 'stone', .9, 1.14); solid(p, V * [.20, .15, .20] + h + [-.24, -.10, .22], T, 'stone', .9, 1.18)
    for s in ((.16, .02), (-.02, -.26)): solid(p, BALLS[1][0] * [.10, .15, .10] + h + [s[0], .30, s[1]], BALLS[1][1], 'stone', .8, 1.05)
    for s in ((-.02, .36), (-.34, .02)): p.sweep([h + V3(s[0] - .08, .08, s[1] + .02), h + V3(s[0] - .02, .03, s[1] + .05), h + V3(s[0] + .06, .07, s[1] + .02)], [(-.014, -.014), (.014, -.014), (.014, .014), (-.014, .014)], 'ink', tint=.3)
    p.lathe([(0, .24), (.30, .26), (.40, .40), (.44, .40), (.38, .18), (.24, .10)], 14, 'bronze', b=0, soft=85)                                         # it keeps a bowl in the middle
    for i, (a, R, y) in enumerate(((.5, 5.3, 2.8), (1.8, 5.5, 2.8), (3.6, 5.3, 2.8), (5.6, 5.4, 2.8), (2.4, 4.3, 1.9), (5.2, 4.2, 1.9), (3.4, 3.2, 1.0), (.2, 3.1, 1.0), (2.2, 2.2, .1))): q = polar(a, R); pad(p, q[0], y - .01, q[2], r.uniform(.4, .75), r.uniform(.3, .45), .09, 70 + i)
    for i, a in enumerate((.75, 1.6, 2.5, 3.4, 4.3, 5.4)): q = polar(a, 6.5); rock(p, q[0], .15, q[2], r.uniform(.7, 1.1), r.uniform(.6, 1.3), r.uniform(.6, .8), 400 + i, 'stone', 1 if p.lo else 2, 8, .5, 1., a); pad(p, q[0] * 1.08, -.02, q[2] * 1.08, .8, .6, .14, 80 + i)
@piece(**LOOSE)
def d_bell(p):
    """hangs from y 0; .62 high, .50 wide"""
    p.lathe([(0, -.06), (.10, -.07), (.17, -.13), (.20, -.26), (.215, -.42), (.27, -.58), (.27, -.62), (.23, -.61)], 12 if p.lo else 20, 'bronze', b=0, soft=80, tint=1.15); p.lathe([(.225, -.42), (.24, -.45), (.228, -.48)], 12 if p.lo else 20, 'gold', b=0); knob(p, 0, -.64, 0, .06, 'gold', 6 if p.lo else 10); pipe(p, [(0, .02, 0), (0, -.08, 0)], .03, 'rope', 5)
@piece(**LOOSE)
def d_pool(p): p.lathe([(0, 0), (1, 0, 'pool', dict(flat=2.05))], 30, 'pool', b=0, tint=(1.05, 1.12, 1.12))

# ------------------------------------------------------------------ writing it down
SHEET = {}
def mean(tile):
    """the middling colour of a picture, as light (linear)"""
    if tile not in SHEET:
        here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/sky/assets'); own = I.K.KIND[tile] in ('earth', 'crystal', 'silk', 'glaze', 'shine') or tile in isles_tex.PX or tile in [c[0] for c in isles_tex.CELLS]; f = 'isles.webp' if own else 'garden/garden.webp'
        if f not in SHEET: SHEET[f] = Image.open(os.path.join(here, f)).convert('RGBA')
        im = SHEET[f]; x, y, w, h = REG[tile][:4]; b = np.asarray(im.crop((int(x + 2), int(y * im.height / H + 2), int(x + w - 2), int((y + h) * im.height / H - 2))), float) / 255; SHEET[tile] = ((b[..., :3] ** 2.2) * b[..., 3:]).sum((0, 1)) / max(1e-6, b[..., 3].sum())
    return SHEET[tile]
_put2 = I.put
def put(s, tile, P, N, U, C, T, mat=None):
    k = len(s.f); _put2(s, tile, P, N, U, C, T, mat)
    for i in range(k, len(s.f)): f = list(s.f[i]); f[4] = np.asarray(f[4], float) * np.ones((len(f[1]), 3)); s.f[i] = tuple(f); s.__dict__.setdefault('tile', {})[id(s.f[i][1])] = tile
K.Piece.put = put
def farcopy(name, rays):
    """the light one in plain colours: every picture becomes its middling colour, light and paper are bright, tufts of leaves are left out (their dark ball stays)"""
    f, o, _ = PIECES[name]; p = K.Piece(name, True, **o); f(p); L = []; seen = p.tile
    for k, P, N, U, C, T in p.f:
        t = seen.get(id(P)); C = np.asarray(C, float) * np.ones((len(P), 3))
        if k == 'leaves': C = np.clip(C * 1.9, 0, 1) ** 2.2 * mean('leafa') * 1.5; keep = np.abs(U[T][:, :, 0]).max(1) < 1; T = T[keep]
        elif t is None: C = C ** 2.2 * .25
        else: C = np.clip(C, 0, 1) ** 2.2 * mean(t) * (1.9 if k == 'glow' else 1)
        L.append((P, N, U * 0, np.clip(C, 0, 1) ** (1 / 2.2), T))
    q = np.cumsum([0] + [len(x[0]) for x in L]); p.f = [('far', *[np.concatenate([x[i] for x in L]) for i in range(4)], np.concatenate([x[4] + q[i] for i, x in enumerate(L)]))]; v = list(p.bake(rays)['far']); v[0] = np.round(v[0] * 128) / 128; v[1] = np.round(unit(v[1]) * 16) / 16; v[3] = np.round(np.clip(v[3], 0, 1) * 48) / 48; return {'far': v}
KINDS = dict(bench=['d_bench'], nest=['d_nest', 'd_chick'], cave=['d_cave'], wreck=['d_wreck'], harp=['d_harp'], ruin=['d_ruin', 'd_turn', 'd_door', 'd_mural_sun', 'd_mural_fish', 'd_mural_peak'], spring=['d_spring'], gate=['d_gate', 'd_leaf', 'd_bar'], tree=['d_tree'], den=['d_den', 'd_drape', 'd_dinghy'], shrine=['d_shrine', 'd_bell', 'd_pool'])
if __name__ == '__main__':
    A = sys.argv[1:]; only = A[A.index('--only') + 1].split(',') if '--only' in A else list(KINDS); rays = 10 if '--fast' in A else 36; os.makedirs(A[0], exist_ok=True)
    for kind in only:
        items = []
        for name in KINDS[kind]:
            n = []
            for l in (False, True):
                d = build(name, l, rays); n.append(sum(len(v[4]) for v in d.values())); items.append((name + ('_lo' if l else ''), d))
            d = items[-2][1]; a, b = np.min([v[0].min(0) for v in d.values()], 0), np.max([v[0].max(0) for v in d.values()], 0)
            if name in FAR: q = farcopy(name, rays); n.append(len(q['far'][4])); items.append((name + '_far', q))
            print(f'{name:12s} tris {n}  {({k: len(v[4]) for k, v in d.items()})}  x {a[0]:.2f} {b[0]:.2f} y {a[1]:.2f} {b[1]:.2f} z {a[2]:.2f} {b[2]:.2f}', flush=True)
        d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(os.path.join(A[0], kind + '.pack'), 'wb').write(d); print(kind, 'packed', len(d), flush=True)
