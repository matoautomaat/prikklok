"""THE PARTY PLAZA of Disney Park: one stage for each small game. python3 art/sky/party.py <out folder> [game ...] [--fast]   -> party_<game>.pack
Tools of demon.py and garden_kit.py, painted with the garden's own sheet, so a stage needs no picture of its own. All own work, no downloaded models.
Rules of a piece: what moves is a piece of its own with its turning point in the origin; what you stand on has its top at y 0; x right, z to the camera.
Big soft shapes, clear colours. One stage: at most 12 draw calls, 25 000 triangles, 120 kB. Everything is one material (stone) and, where it lights up, glow."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import garden_tex as T0, garden_kit as K0
_reg, _kind, _un = dict(T0.REG), dict(K0.KIND), dict(K0.UNITS)
import demon; globals().update({k: v for k, v in vars(demon).items() if not k.startswith('__')}); PIECES.clear()
for a, b in ((REG, _reg), (KIND, _kind), (K.UNITS, _un)): a.clear(); a.update(b)   # the garden's paints back in place of the castle's
REG['plaster'] = (0, REG['plaster'][1] + 170, T0.W, 112, 5.12, .28)   # its cleanest strip: no cracks on a white bun
REG['lamp'] = REG['plaster']; KIND['lamp'] = 'glow'; K.UNITS['lamp'] = 1                 # the same, with a light behind it
ONE = {k: 'stone' for k in ('wood', 'roof', 'metal', 'cloth', 'leaf', 'gold', 'inlay')}
GAMES = {}
def part(game, lo=True, **o):
    def f(fn): GAMES.setdefault(game, []).append(fn.__name__); PIECES[fn.__name__] = (fn, {'ground': None, 'reach': 1.6, 'dark': .8, 'remap': ONE, **o}, lo); return fn
    return f
# ------------------------------------------------------------------ colours (painted over light plaster) and soft shapes
hue = lambda s: V3(*(int(s[i:i + 2], 16) / 255 for i in (1, 3, 5))) ** 1.0 * 1.12
MILK, CREAM, STRAW, HONEY, BARK, RED, WINE, GOLD, ROSE, LEAF, MOSS, POND, SAND, SKY, INK, PLUM = map(hue, ('#fff6ea', '#ffe9c4', '#f3cf86', '#d99a4a', '#8a5a3c', '#e2472f', '#9c2b33', '#f6b93c', '#f58ba0', '#6fbf4f', '#4c8a3f', '#3b9aa8', '#ffdf9c', '#a9d8f2', '#3a3348', '#6d5078'))
def soft(p, f, lo, hi, cell, want, tint, tile='plaster', k=1.6): sculpt(p, f, lo, hi, cell, want, tile, k, tint, .06)
def blob(p, c, r, tint, seg=14, tile='plaster', n=6): # an egg
    n = 4 if p.lo else n; p.lathe([(r[0] * sin(t), c[1] + r[1] * cos(t)) for t in np.linspace(0, PI, n + 1)], seg, tile, b=0, soft=180, tint=tint, squash=(1, r[2] / r[0])) if not (c[0] or c[2]) else _off(p, c, r, tint, seg, tile, n)
def _off(p, c, r, tint, seg, tile, n):
    with p.at(c[0], 0, c[2]): p.lathe([(r[0] * sin(t), c[1] + r[1] * cos(t)) for t in np.linspace(0, PI, n + 1)], seg, tile, b=0, soft=180, tint=tint, squash=(1, r[2] / r[0]))
def hoop(p, r, y, a, b, tint, tile='plaster', n=48, a0=0., a1=TAU):
    m = max(6, n // 2) if p.lo else n; full = a1 - a0 > 6.2; t = np.linspace(a0, a1, m + 1)[:-1] if full else np.linspace(a0, a1, m + 1); p.sweep([(r * cos(q), y, r * sin(q)) for q in t], [(-a, -b), (a, -b), (a, b), (-a, b)], tile, closed=full, soft=30, tint=tint, us=min(1, 6 / r))
def rope(p, r, y, d, tint=STRAW, n=60): m = n // 2 if p.lo else n; s = 5 if p.lo else 8; p.sweep([(r * cos(q), y, r * sin(q)) for q in np.arange(m) * TAU / m], [(d * cos(q), d * sin(q)) for q in np.arange(s) * TAU / s], 'rope', closed=True, soft=80, tint=1.1, us=.4)
def disc(p, r, y, tint, tile='plaster', n=48, r0=0., v=None): p.lathe([(r0, y), (r, y)], n, tile, b=0, tint=tint)
def smile(p, z, y, w, tint, d=.03, bow=.35, n=7): p.sweep([(x * w, y - bow * w * (1 - x * x), z) for x in np.linspace(-1, 1, 4 if p.lo else n)], [(-d, -d), (d, -d), (d, d), (-d, d)], 'plaster', up=(0, 0, 1), soft=60, tint=tint)
def cloudlump(p, x, y, z, s, seed, tint=MILK, want=300, flat=.35):
    q = np.random.default_rng(seed); B = [((q.uniform(-1, 1) * .95, q.uniform(-.05, .35), q.uniform(-.5, .5)), q.uniform(.36, .62)) for _ in range(6)] + [((0, .3, 0), .72)]
    def f(X):
        d = ball(X, *B[0])
        for c, r in B[1:]: d = smin(d, ball(X, c, r), .16)
        return smax(d, -X[..., 1] - flat, .12)
    with p.at(x, y, z, k=s): soft(p, f, (-1.8, -.6, -1.3), (1.8, 1.3, 1.3), .12, want, tint)
def lantern(p, x, y, z, r=.4, tint=1.):
    with p.at(x, y, z):
        p.lathe([(r * .5, r * .86), (r * .92, r * .45, 'paper', {'uvv': (.2, .36)}), (r, 0, 'paper', {'uvv': (.36, .55)}), (r * .92, -r * .45, 'paper', {'uvv': (.55, .7)}), (r * .5, -r * .86, 'paper', {'uvv': (.7, .82)})], 12, 'paper', b=0, soft=80, tint=tint)
        for s in (-1, 1): p.lathe([(0, s * r * .86 + .06), (r * .52, s * r * .86 + .06), (r * .52, s * r * .86 - .06), (0, s * r * .86 - .06)], 8, 'plaster', b=0, tint=GOLD)
        p.lathe([(.03, -r * .9), (.06, -r * 1.5), (0, -r * 1.55)], 5, 'plaster', b=0, tint=RED)
def garland(p, a, b, n, sag=.7, r=.3): # a string of lanterns from a to b
    a, b = V3(*a), V3(*b); L = [a + (b - a) * t - V3(0, sag * 4 * t * (1 - t), 0) for t in np.linspace(0, 1, n * 2 + 1)]; p.sweep(L, [(-.02, -.02), (.02, -.02), (0, .02)], 'plaster', cap=False, soft=80, tint=WINE)
    for q in L[1::2]: lantern(p, q[0], q[1] - r * 1.05, q[2], r)
def bun(p, x, z, s, face=True, y=0., ry=0., tint=MILK): # a steamed bun with folds and a sleepy face; it only watches
    with p.at(x, y, z, ry=ry, k=s):
        def f(X):
            a = np.arctan2(X[..., 2], X[..., 0]); h = np.clip((X[..., 1] - .25) / .6, 0, 1); d = ball(X, (0, .38, 0), (1 + 0 * h.mean(), .72, 1)); d = d + .055 * h * np.cos(a * 9 + X[..., 1] * 5); return smax(smin(d, ball(X, (0, 1.02, 0), .17), .22), -X[..., 1], .1)
        soft(p, f, (-1.2, -.1, -1.2), (1.2, 1.4, 1.2), .08, 480, tint)
        if face:
            for q in (-1, 1): blob(p, (q * .3, .52, .93), (.065, .085, .04), INK, 7, n=4); blob(p, (q * .52, .36, .84), (.11, .065, .05), ROSE, 7, n=4)
            smile(p, .985, .40, .12, INK, .022)
def bush(p, x, y, z, r, tint, seed=1, want=190):
    q = np.random.default_rng(seed); B = [(q.normal(0, .42, 3) * (1, .7, 1), q.uniform(.45, .7)) for _ in range(6)]
    def f(X):
        d = ball(X, (0, 0, 0), .8)
        for c, k in B: d = smin(d, ball(X, c, k), .12)
        return d
    with p.at(x, y, z, k=r): soft(p, f, (-1.7,) * 3, (1.7,) * 3, .13, want, tint)

# ================================================================== 2: a giant steamer in the sky, a ring of sand in it
@part('steamer')
def pt_steamer(p): # floor of slats at y -.06, r 8.0; rim r 8.0 .. 8.5, 1.0 high; two more baskets and clouds under it, the lid leans behind it
    n = 17; w = 16 / n; T = (STRAW, STRAW * .93, STRAW * 1.03, HONEY * 1.12)
    for i in range(n): # slats
        x = -8 + w * (i + .5); h = math.sqrt(max(.2, 64 - x * x)); p.box((x, -.12, 0), (w - .07, .12, 2 * h), 'plaster', b=.03, faces='xXYzZ', grain=2, tint=T[(i * 7) % 4], n=1)
    disc(p, 8.0, -.24, BARK * .55, n=32)
    def wall(y0, y1, r, tint):
        m = 30 if p.lo else 60; p.lathe([(r - .45, y0 + .01), (r - .45, y1), (r, y1), (r, y0)], m, 'plaster', b=.05, tint=tint)
        for y in (y0 + (y1 - y0) * .22, y1 - (y1 - y0) * .2): hoop(p, r + .03, y, .09, .16, HONEY * 1.05)
        for k in range(12 if p.lo else 24): # stitches of cane
            with out(p, k * TAU / (12 if p.lo else 24) + .1, r + .1): p.box((0, (y0 + y1) / 2, 0), (.22, (y1 - y0) * .62, .12), 'plaster', b=.03, faces='xXyYZ', tint=RED)
    wall(-.6, 1.0, 8.5, STRAW); wall(-3.1, -.75, 8.7, STRAW * .95); wall(-5.6, -3.25, 8.9, HONEY * 1.1)
    for i, (a, r, s) in enumerate(((.2, 9, 3.2), (1.1, 9.4, 2.7), (2.0, 9, 3.3), (2.9, 9.3, 2.8), (3.9, 8.6, 3.0), (5.2, 9.0, 3.1))): cloudlump(p, cos(a) * r, -6.2, sin(a) * r, s, 11 + i)
    with p.at(-3.4, 3.6, -11.0, rx=1.12, rz=.16): # the lid: a low dome of three steps with a knob, leaning at the back
        p.lathe([(0, 1.75), (2.6, 1.5), (5.2, .85), (7.4, 0), (7.4, -.7), (6.9, -.7)], 36, 'plaster', b=.05, soft=50, tint=STRAW * 1.02)
        for r, y in ((2.6, 1.55), (5.2, .9), (7.42, -.3)): hoop(p, r, y, .13, .12, HONEY * 1.05)
        for k in range(8 if p.lo else 16): a = k * TAU / (8 if p.lo else 16); pole(p, (cos(a) * .7, 1.72, sin(a) * .7), (cos(a) * 7.3, .1, sin(a) * 7.3), .10, 'plaster', 5, tint=HONEY)
        p.lathe([(0, 2.7), (.6, 2.55), (.75, 2.2), (.5, 1.9), (.55, 1.7)], 14, 'plaster', b=0, soft=80, tint=RED)
    for x, t in ((9.6, .10), (11.0, .02)): # two giant sticks stand in the clouds beside it
        pole(p, (x, -6, -8), (x + t * 10 - 1.4, 9, -10.5), .36, 'plaster', 8, tint=RED); pole(p, (x + (t * 10 - 1.4) * .86, 7, -10.15), (x + t * 10 - 1.4, 9, -10.5), .39, 'plaster', 8, tint=GOLD)
    bun(p, -6.6, -3.4, 1.05, ry=.75); bun(p, -5.2, -5.35, .85, ry=.5); bun(p, 6.1, -4.1, 1.1, ry=-.7); bun(p, 6.95, -1.9, .72, ry=-1.0, tint=ROSE * 1.12)
@part('steamer', reach=.9)
def pt_ring(p): # the ring of sand, r 5.6 to the middle of its rope, sand at y 0. A piece of its own, so the game can let it shrink
    p.lathe([(0, 0), (.62, 0, 'plaster', {'tint': RED}), (.70, 0, 'plaster', {'tint': CREAM}), (2.4, 0), (2.55, 0, 'plaster', {'tint': HONEY * 1.1}), (5.6, 0), (5.7, -.10)], 56, 'plaster', b=0, tint=SAND); rope(p, 5.6, .06, .17, n=64)
    for k in range(4): # four marks of red cloth round the rope
        with out(p, k * PI / 2 + PI / 4, 5.6, .06): p.box((0, 0, 0), (.62, .42, .42), 'plaster', b=.1, tint=RED)
@part('steamer', reach=.6)
def pt_bun(p): bun(p, 0, 0, .6) # r .6, foot y 0, looks to +z

# ================================================================== 3: a pond with lotus leaves
def lotusleaf(p, r, tint=1.):
    n, m = (18, 3) if p.lo else (30, 4); G = .12
    def f(a, b): t = G + a * (TAU - 2 * G); q = .03 + .97 * b; ed = 1 + .035 * np.sin(t * 7 + 1); h = .16 * r * np.clip((q - .74) / .26, 0, 1) ** 2 + .02 * np.sin(t * 7) * q ** 4; return r * q * ed * np.sin(t), h, r * q * ed * np.cos(t)
    def U(a, b): t = G + a * (TAU - 2 * G); return .5 + .49 * b * np.sin(t), .5 + .49 * b * np.cos(t)
    p.skin(f, n, m, 'lily', U, tint=tint * V3(1.1, 1.15, 1.0), flip=True); p.skin(lambda a, b: (f(a, b)[0], f(a, b)[1] - .05, f(a, b)[2]), n, 2, 'plaster', lambda a, b: (a, b), tint=MOSS * .8); blob(p, (0, 0, 0), (r * .07, .02, r * .07), LEAF * 1.3, 9, n=4)
@part('pond', reach=.5)
def pt_leaf(p): lotusleaf(p, 1.6) # you stand on it: flat inside r 1.18 at y 0, the edge turns up .25; the notch looks to +z
@part('pond', reach=.5)
def pt_leaf_s(p): lotusleaf(p, 1.1, 1.05)
def petal(p, L, w, a, lift, tint, y=0.):
    with p.at(0, y, 0, ry=a):
        p.skin(lambda u, v: ((u - .5) * 2 * w * np.sin(PI * np.clip(v * .9 + .1, 0, 1)) ** .8, lift * v ** 1.4 * L - .22 * w * np.cos((u - .5) * PI) * np.sin(PI * v) + .0, .12 + v * L * (1 - .25 * v * lift)), 2, 2 if p.lo else 4, 'plaster', lambda u, v: (u * .1, v * .4), tint=lambda u, v: 1 * (tint + (MILK - tint) * (1 - v)[..., None] * .7) if np.ndim(v) else tint, both=True)
def lotus(p, s=1., tint=ROSE, x=0, z=0, y=0.):
    with p.at(x, y, z, k=s):
        for n, L, w, lift, o in ((8, .95, .30, .28, 0), (8, .82, .27, .75, .39), (5, .62, .22, 1.35, .1)):
            for i in range(n): petal(p, L, w, i * TAU / n + o, lift, tint, .02)
        p.lathe([(0, .34), (.20, .34), (.12, .05)], 8, 'plaster', b=0, tint=GOLD)
@part('pond', reach=.6)
def pt_lotus(p): lotus(p, .8) # a flower on the water, r .8
def cane(p, x, z, h, lean, tint=MOSS, head=True, y=0.):
    p.sweep([(x, y, z), (x + lean * .3, y + h * .5, z), (x + lean, y + h, z)], [(.045 * cos(t), .045 * sin(t)) for t in np.arange(4) * TAU / 4], 'plaster', up=(0, 0, 1), cap=False, soft=80, tint=tint)
    if head: pole(p, (x + lean * .9, y + h * .92, z), (x + lean * 1.25, y + h * 1.2, z), .12, 'plaster', 6, tint=BARK)
@part('pond')
def pt_pond(p): # the bank: water (the game's own) at y 0, free inside r 9.0 at the front and sides; bridge, lantern and reeds at the back
    q = np.random.default_rng(5)
    r0 = 9.6; p.lathe([(r0, .0), (r0 + .15, .42), (r0 + 1.1, .75), (r0 + 6.5, 1.5), (r0 + 9, .9), (r0 + 9.2, -.6)], 48, 'plaster', b=0, soft=70, tint=LEAF * .98, a0=PI - PI * .57, a1=PI + PI * .57) # green bank round the back
    for k in range(26): # round stones along the water
        a = PI * .93 + k / 25 * PI * 1.14; s = q.uniform(.45, .95); x, z = cos(a) * (9.6 + q.uniform(-.1, .4)), sin(a) * (9.6 + q.uniform(-.1, .4)); blob(p, (x, .1, z), (s, s * .62, s * q.uniform(.75, 1.1)), MILK * q.uniform(.68, .86) * V3(.94, .97, 1.04), 9, 'plaster', 5)
    with p.at(-3.8, .55, -12.0, ry=.12): # a red bridge
        A = np.linspace(-1, 1, 7 if p.lo else 13); arc = lambda t, d=0.: (t * 3.8, 1.9 * (1 - t * t) + d, 0); p.sweep([arc(t) for t in A], [(-1.0, -.12), (1.0, -.12), (1.0, .12), (-1.0, .12)], 'plank', tint=HONEY * 1.1, soft=20)
        for z in (-1, 1): p.sweep([(arc(t, .95)[0], arc(t, .95)[1], z) for t in A], [(-.1, -.1), (.1, -.1), (.1, .1), (-.1, .1)], 'plaster', tint=RED, soft=20); [p.box((arc(t)[0], arc(t, .5)[1], z), (.2, 1.15, .2), 'plaster', b=.03, tint=RED) for t in np.linspace(-1, 1, 5)]; [blob(p, (arc(t)[0], arc(t, 1.22)[1], z), (.16, .16, .16), GOLD, 8, n=4) for t in (-1, 0, 1)]
    with p.at(5.4, .75, -11.4): # stone lantern
        for r0, r1, y0, y1 in ((.75, .65, 0, .3), (.28, .28, .3, 1.3), (.62, .7, 1.3, 1.6)): p.lathe([(0, y1), (r1, y1), (r0, y0)], 8, 'stone', b=.04, tint=1.1)
        p.lathe([(.42, 2.35), (.42, 1.6)], 8, 'pane', b=0, tint=1.1); [p.box((cos(a) * .46, 1.98, sin(a) * .46), (.14, .8, .14), 'stone', b=.02) for a in np.arange(4) * PI / 2 + PI / 4]; p.lathe([(0, 3.15), (.16, 3.05), (.14, 2.85), (.5, 2.68), (1.05, 2.38), (1.0, 2.28), (0, 2.28)], 8, 'stone', b=.03, soft=30, tint=1.12)
    for x, z, n, s in ((-9.4, -5.0, 6, 0), (8.9, -5.8, 7, 1), (1.6, -10.4, 5, 2), (-10.2, .6, 4, 3), (10.3, -.6, 4, 4)):
        for i in range(n): cane(p, x + q.uniform(-.7, .7), z + q.uniform(-.5, .5), q.uniform(1.6, 2.8), q.uniform(-.35, .35), MOSS * q.uniform(.9, 1.25), i % 3 != 2)
    for x, y, z, r, t, s in ((-10.5, 2.4, -10.8, 1.9, LEAF, 3), (-8.2, 1.9, -13.6, 1.5, MOSS * 1.15, 4), (9.8, 2.3, -10.4, 1.8, LEAF * .95, 5), (12.4, 1.9, -6.6, 1.5, ROSE, 6), (-12.8, 1.9, -5.6, 1.4, ROSE * 1.05, 7), (2.4, 2.2, -15.4, 1.7, LEAF * 1.05, 8)): bush(p, x, y, z, r, t, s)
    lotus(p, 1.5, ROSE, -7.0, -6.6, .1); lotus(p, 1.1, MILK, 7.3, -6.9, .1)
    for x, z, r in ((-5.4, -7.6, 1.3), (-8.2, -4.4, 1.0), (6.0, -8.2, 1.2), (8.4, -4.6, .9)):
        with p.at(x, .02, z, ry=x): lotusleaf(p, r, .95)

def wallface(p, w, h, tint, z=0., y=0., nu=8, nv=5, back=False): # a wall as a grid, so the shade stays in its corners
    p.skin(lambda a, b: ((a - .5) * w * (-1 if back else 1), y + (1 - b) * h, z + 0 * a), 5 if p.lo else nu, 4 if p.lo else nv, 'plaster', lambda a, b: (a * w / 5.12, b * .95), tint=tint, flip=True)
# ================================================================== 4: an old courtyard and a lantern that fizzes
@part('fizz', reach=.5)
def pt_fizz(p): # the lantern you throw: middle in the origin, r .5; its fuse ends at (0, .98, 0)
    p.lathe([(.22, .47), (.42, .33), (.51, .1), (.51, -.1), (.42, -.33), (.22, -.47)], 18, 'lamp', b=0, soft=80, tint=V3(1.15, 1.02, .74))
    for r, y in ((.425, .33), (.425, -.33)): hoop(p, r, y, .012, .014, GOLD, n=18)
    for s in (-1, 1): p.lathe([(0, s * .5 + .07), (.27, s * .5 + .07), (.27, s * .5 - .07), (0, s * .5 - .07)], 14, 'plaster', b=.02, tint=RED)
    p.sweep([(0, .55, 0), (.10, .68, 0), (.10, .82, 0), (0, .98, 0)], [(.045 * cos(t), .045 * sin(t)) for t in np.arange(6) * TAU / 6], 'rope', up=(0, 0, 1), soft=80, tint=1.1)
    for q in (-1, 1): blob(p, (q * .17, .07, .49), (.05, .075, .03), INK, 8, n=4)
    smile(p, .515, -.08, .09, INK, .017)
@part('fizz')
def pt_court(p): # round floor, r 7.5, top y 0; walls and a moon gate behind it, all outside r 8
    p.lathe([(0, 0), (1.3, 0, 'medal', {'flat': 2.6}), (1.5, 0, 'plaster', {'tint': RED}), (4.4, 0, 'stone', {'v': .1}), (4.75, 0, 'plaster', {'tint': GOLD * .95}), (7.1, 0, 'stone', {'v': .3}), (7.5, 0, 'plaster', {'tint': RED}), (7.7, -.35, 'stone')], 60, 'stone', b=0, soft=25, tint=V3(1.12, 1.08, 1.02))
    disc(p, 20, -.36, V3(.80, .86, .74), 'stone', n=32, r0=7.6)
    ROOF = hue('#3f8f8a')
    def coping(x0, x1, y, z, w=1.0): # a little roof on a wall
        for s in (-1, 1): p.skin(lambda a, b: (x0 + (x1 - x0) * a, y + .55 - .5 * b ** .8, z + s * b * w), 1, 3, 'rows', lambda a, b: (b * .25, a * .95), tint=ROOF * 1.25, flip=s < 0)
        p.box(((x0 + x1) / 2, y + .60, z), (x1 - x0 + .1, .22, .3), 'plaster', b=.06, tint=ROOF * .8); p.box(((x0 + x1) / 2, y - .02, z), (x1 - x0, .14, w * 1.5), 'plaster', b=.02, tint=RED)
    # back wall with the round gate
    zb = -10.5; R = 2.6; Y = 2.45; n = 14 if p.lo else 28
    for s in (-1, 1):
        x0, x1 = (3.4, 11.0); p.box((s * (x0 + x1) / 2, 2.0, zb), (x1 - x0, 4.7, .7), 'plaster', b=0, tint=CREAM * 1.02, faces='xX')
        with p.at(s * (x0 + x1) / 2, 0, zb): wallface(p, x1 - x0, 4.7, CREAM * 1.04, .35, -.35)
        coping(min(s * x0, s * x1), max(s * x0, s * x1), 4.35, zb)
        p.box((s * (x0 + x1) / 2, .1, zb), (x1 - x0, .9, .9), 'stone', b=.06, tint=1.0)
        with p.at(s * 7.1, 2.35, zb + .38): # a window with a lattice, lit
            p.box((0, 0, 0), (2.1, 2.1, .12), 'pane', b=0, faces='Z'); [p.box((x, 0, .1), (.10, 2.1, .1), 'plaster', b=0, tint=RED) for x in (-1.05, -.35, .35, 1.05)]; [p.box((0, y, .1), (2.2, .10, .1), 'plaster', b=0, tint=RED) for y in (-1.05, -.35, .35, 1.05)]
    A = np.linspace(0, TAU, n + 1)
    for i in range(n): # the wall round the opening
        a, b = A[i], A[i + 1]; o = []
        for t in (a, b): k = min(3.45 / max(abs(cos(t)), 1e-6), (5.2 - Y if sin(t) > 0 else Y + .36) / max(abs(sin(t)), 1e-6)); o.append((k * cos(t), Y + k * sin(t)))
        if sin((a + b) / 2) < -.88: continue
        for z, m in ((.35, 1), (-.35, -1)): p.put('plaster', [(R * cos(a), Y + R * sin(a), zb + z), (R * cos(b), Y + R * sin(b), zb + z), (*o[1], zb + z), (*o[0], zb + z)], [(0, 0, m)] * 4, uv('plaster', [.1, .15, .15, .1], [.1, .1, .6, .6]), BASE * CREAM * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]])
    t = np.linspace(-PI * .30, PI * 1.30, n + 1); p.sweep([(R * cos(a), Y + R * sin(a), zb) for a in t], [(-.2, -.55), (.2, -.55), (.2, .55), (-.2, .55)], 'plaster', up=(0, 0, 1), soft=30, tint=RED)
    coping(-3.6, 3.6, 5.2, zb, 1.15); p.box((0, 5.75, zb + .75), (2.6, .9, .16), 'plaster', b=.05, tint=WINE); [blob(p, (x, 5.75, zb + .86), (.2, .2, .05), GOLD, 10, n=4) for x in (-.7, 0, .7)]
    for s in (-1, 1): # side walls, pots with round trees, drums to sit on, a pole for the lights
        with p.at(s * 11.0, 0, -5.2, ry=-s * PI / 2): p.box((0, 2.0, 0), (11.3, 4.7, .7), 'plaster', b=0, tint=CREAM, faces='xX'); wallface(p, 11.3, 4.7, CREAM * 1.04, .35, -.35); wallface(p, 11.3, 4.7, CREAM, -.35, -.35, 4, 2, True); coping(-5.6, 5.6, 4.35, 0); p.box((0, .1, 0), (11.3, .9, .9), 'stone', b=.06)
        with p.at(s * 7.6, -.35, -7.6): p.lathe([(0, 1.0), (.75, 1.0), (.9, 1.15), (.95, 1.0), (.8, .5), (.5, 0)], 14, 'plaster', b=.03, soft=60, tint=hue('#3f86b8')); pole(p, (0, .9, 0), (.1, 2.1, 0), .13, 'plaster', 6, tint=BARK); bush(p, .1, 2.9, 0, .95, (LEAF, ROSE)[s > 0], 20 + s)
        for i, (x, z, c) in enumerate(((8.9, -3.6, RED), (9.2, -1.4, GOLD), (8.9, .9, hue('#3f86b8')))): # stools shaped like drums
            with p.at(s * x, -.35, z): p.lathe([(0, .95), (.52, .95, 'plaster', {'tint': CREAM}), (.62, .82), (.70, .48), (.62, .12), (.5, 0)], 14, 'plaster', b=.02, soft=60, tint=c)
        pole(p, (s * 9.6, -.3, 3.0), (s * 9.6, 5.2, 3.0), .13, 'plaster', 8, tint=RED); blob(p, (s * 9.6, 5.3, 3.0), (.24, .24, .24), GOLD, 8, n=4); garland(p, (s * 9.6, 5.1, 3.0), (s * 3.2, 5.6, zb + .9), 4, .9, .42)

# ================================================================== 1: the big beast that sleeps, and what you carry past it
FUR, FURD, MANE = hue('#7a6a9c'), hue('#5b4d7e'), hue('#f0693a')
@part('sleep')
def pt_nian(p): # the body, lying on its belly: x -2.6 .. 2.6, foot y 0, its back 3.1 high; the head is a piece of its own and hangs on (0, 1.35, 2.0)
    def f(X0):
        X = both(X0); d = ball(X, (0, 1.35, -.9), (1.95, 1.65, 2.3)); d = smin(d, ball(X, (0, 1.45, .8), (1.55, 1.45, 1.4)), .5); d = smin(d, ball(X, (1.7, .8, -1.7), (1.0, 1.05, 1.35)), .35); d = smin(d, cap(X, (1.55, .5, -.9), (2.0, .38, .1), .46, .42), .22); d = smin(d, cap(X, (1.35, .7, .9), (1.55, .36, 2.7), .52, .44), .25); return smax(d, -X[..., 1], .08)
    soft(p, f, (-3.2, -.2, -3.6), (3.2, 3.5, 3.6), .17, 1900, FUR)
    for s in (-1, 1): # toes, and stripes over the back
        for x, z, k in ((1.55, 2.95, 1), (2.05, .35, .8)): [blob(p, (s * x + q * .30 * k, .26 * k, z + .08 - abs(q) * .06), (.21 * k, .25 * k, .3 * k), CREAM, 9, n=5) for q in (-1, 0, 1)]
    def curl(x, y, z, r, t, a=0., tilt=0.): # a curl of the mane: a flat snail
        with p.at(x, y, z, ry=a, rx=tilt):
            m = 12 if p.lo else 20; T = np.linspace(0, 1, m); R = r * (1 - .78 * T); p.sweep([(R[i] * cos(T[i] * 8.2), R[i] * sin(T[i] * 8.2), .10 * T[i]) for i in range(m)], [(r * .37 * cos(q), r * .37 * sin(q)) for q in np.arange(5 if p.lo else 7) * TAU / (5 if p.lo else 7)], 'plaster', up=(0, 0, 1), scale=1 - .45 * T, soft=80, tint=t)
    for i, (y, z, r) in enumerate(((3.05, -.2, .62), (3.0, -1.3, .56), (2.65, -2.35, .48))): curl(0, y, z, r, MANE * (1 - .05 * i), PI / 2)
    for s in (-1, 1): curl(s * 1.25, 2.55, .2, .58, MANE * 1.05, s * 1.0, -.3); curl(s * 1.45, 2.3, -.95, .5, GOLD, s * 1.2, -.3); curl(s * 1.72, 1.5, .75, .5, MANE * .95, s * 1.1, 0)
    horn(p, [(0, 1.2, -2.9), (1.4, .7, -3.6), (2.8, .5, -3.0), (3.3, .55, -1.9)], .42, .26, 'plaster', 10, 12, tint=FURD); bush(p, 3.35, .75, -1.35, .72, MANE, 31, 260)
@part('sleep')
def pt_nian_head(p): # origin = the neck, it turns up round x here; the chin lies .95 lower, the nose 2.5 before it. Eyes shut; pt_nian_eye lies over them when it wakes
    def f(X0):
        X = both(X0); d = ball(X, (0, .15, .75), (1.45, 1.12, 1.2)); d = smin(d, ball(X, (0, -.25, 1.65), (1.05, .62, .82)), .3); d = smin(d, ball(X, (.55, -.42, 1.95), (.56, .44, .48)), .18); return smax(d, -X[..., 1] - .95, .06)
    soft(p, f, (-1.8, -1.1, -.7), (1.8, 1.6, 2.7), .12, 1500, FUR * 1.06)
    def muzzle(X0): X = both(X0); return smax(smin(ball(X, (.42, -.42, 2.12), (.52, .36, .42)), ball(X, (0, -.72, 1.95), (.75, .24, .52)), .12), -X[..., 1] - .97, .05)
    soft(p, muzzle, (-1.1, -1.05, 1.2), (1.1, .1, 2.7), .09, 460, CREAM); blob(p, (0, -.02, 2.44), (.30, .20, .18), INK * 1.3, 12)
    for s in (-1, 1): # shut eyes, cheeks, ears, teeth, horns: one of them broke long ago
        with p.at(s * .68, .30, 1.90, ry=s * .42): smile(p, .02, .06, .27, INK, .05, .62, 9)
        blob(p, (s * 1.08, -.18, 1.72), (.24, .17, .10), ROSE, 9, n=4); horn(p, [(s * 1.15, .75, .7), (s * 1.75, .85, .55), (s * 2.1, .45, .5)], .40, .08, 'plaster', 8, 7, flat=.5, tint=FURD); horn(p, [(s * .52, -.58, 2.38), (s * .54, -.76, 2.44), (s * .5, -.90, 2.42)], .085, .02, 'plaster', 6, 4, tint=MILK)
    horn(p, [(-.62, 1.05, .8), (-1.05, 1.55, .75), (-1.1, 2.15, .95), (-.72, 2.5, 1.15)], .30, .05, 'plaster', 10, 9, 5, tint=GOLD); horn(p, [(.62, 1.05, .8), (1.02, 1.45, .75), (1.12, 1.75, .82)], .30, .21, 'plaster', 10, 5, 3, tint=GOLD)
    m = 11
    for i in range(m): a = (i / (m - 1) - .5) * 3.9; bush(p, sin(a) * 1.5, .25 + cos(a) * 1.15, .05 + .12 * (i % 2), .50, (MANE, GOLD, MANE * 1.08)[i % 3], 40 + i, 90)
@part('sleep', reach=.3)
def pt_nian_eye(p): # one round open eye, r .3, looks to +z; put two on the head at (+-.66, .33, 1.86) turned .35 outward
    blob(p, (0, 0, 0), (.33, .33, .16), MILK, 14); blob(p, (0, 0, .10), (.20, .22, .09), GOLD, 12); blob(p, (0, 0, .16), (.10, .15, .05), INK, 10, n=4)
@part('sleep', reach=.4)
def pt_basket(p): # a steamer basket to carry and to stack: r .5, .34 high, foot y 0; the next one stands on y .32
    p.lathe([(0, .10), (.42, .10, 'plank'), (.42, .34), (.5, .34), (.5, 0), (0, 0)], 20, 'plaster', b=.015, tint=STRAW)
    for y in (.08, .26): hoop(p, .505, y, .025, .035, HONEY * 1.05, n=20)
    for i in range(3): a = i * TAU / 3; blob(p, (cos(a) * .2, .2, sin(a) * .2), (.16, .13, .16), MILK, 9, n=5)
@part('sleep', reach=.4)
def pt_basket_lid(p): # its lid, foot y 0
    p.lathe([(0, .20), (.3, .16), (.5, .05), (.5, 0)], 20, 'plaster', b=.01, soft=50, tint=STRAW * 1.03); hoop(p, .5, .03, .03, .035, HONEY, n=20); hoop(p, .27, .175, .02, .02, HONEY, n=16); p.lathe([(0, .32), (.07, .30), (.05, .18)], 8, 'plaster', b=0, tint=RED)
@part('sleep')
def pt_yard(p): # wooden floor 18 x 14, top y 0, a red carpet for the way, a screen with a moon and lanterns behind; the beast lies at (0, 0, -3)
    n = 12
    for i in range(n): z = -7 + 14 / n * (i + .5); p.box((0, -.12, z), (18, .24, 14 / n - .05), 'plank', b=.03, faces='xXYzZ', grain=0, tint=MILK * (.98, 1.05, .93)[i % 3])
    with p.at(0, .012, -2.6): p.lathe([(0, 0), (3.9, 0, 'plaster', {'tint': RED}), (4.15, 0, 'plaster', {'tint': GOLD}), (4.6, 0, 'plaster', {'tint': WINE})], 44, 'plaster', b=0, squash=(1.12, .98))
    for x in (-9.2, 9.2): p.box((x, .35, 0), (.4, .9, 14.4), 'plaster', b=.08, tint=RED); [blob(p, (x, .98, z), (.28, .28, .28), GOLD, 10, n=5) for z in (-7, 0, 7)]
    zb = -8.2
    with p.at(0, 0, zb + .15): wallface(p, 18.8, 6.2, hue('#4d78b4'), 0, 0, 10, 5)
    with p.at(4.7, 4.1, zb + .17, rx=PI / 2): p.lathe([(0, .06), (1.35, .06), (1.35, 0)], 32, 'pane', b=0, tint=1.1)
    for x, y, s in ((-6.2, 1.2, 1.5), (-2.6, .8, 1.15), (6.6, 1.0, 1.5), (2.4, .5, 1.0)): cloudlump(p, x, y, zb + .5, s, int(x * 7) % 50, hue('#7f9cc4') * 1.05, 260)
    for x in (-9.2, 9.2): pole(p, (x, 0, zb), (x, 7.0, zb), .3, 'plaster', 10, tint=RED); blob(p, (x, 7.15, zb), (.42, .42, .42), GOLD, 10)
    p.box((0, 6.45, zb), (18.4, .5, .55), 'plaster', b=.08, tint=RED); garland(p, (-9.0, 6.2, zb + .5), (0, 6.3, zb + .5), 4, .8, .42); garland(p, (0, 6.3, zb + .5), (9.0, 6.2, zb + .5), 4, .8, .42)
if __name__ == '__main__':
    A = sys.argv[1:]; fast = ['--fast'] if '--fast' in A else []; A = [a for a in A if a != '--fast']; os.makedirs(A[0], exist_ok=True)
    for g in A[1:] or GAMES: print('----', g); make([os.path.join(A[0], f'party_{g}.pack'), '--only', ','.join(GAMES[g]), *fast])
