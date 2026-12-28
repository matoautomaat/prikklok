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
def ordered(d): # as in demon.py, but the round trip starts on the open side (+z): a bank round the back never jumps from its one end to the other
    if far(d) < 31.9: return d
    for v in d.values(): c = v[0][v[4]].mean(1); q = np.floor((np.arctan2(c[:, 0], -c[:, 2]) + PI) / TAU * 11.99).astype(int); v[4] = v[4][np.lexsort((np.where(q % 2, -c[:, 1], c[:, 1]), q))]
    return d
demon.ordered = ordered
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

# ================================================================== 2: DUMPLING RAIN, a giant steamer in the sky
@part('steamer')
def pt_steamer(p): # round floor, r 7, top y 0; rim r 7.05 .. 7.6, .6 high; more baskets and clouds under it, the lid leans behind it
    n = 15; w = 14.1 / n; T = (STRAW, STRAW * .93, STRAW * 1.03, HONEY * 1.12)
    for i in range(n): # slats
        x = -7.05 + w * (i + .5); h = math.sqrt(max(.2, 49.7 - x * x)); p.box((x, -.075, 0), (w - .07, .12, 2 * h), 'plaster', b=.03, faces='xXYzZ', grain=2, tint=T[(i * 7) % 4], n=1)
    disc(p, 7.1, -.2, BARK * .55, n=32)
    p.lathe([(0, 0), (.62, 0, 'plaster', {'tint': RED}), (.70, 0, 'plaster', {'tint': CREAM}), (2.4, 0), (2.55, 0, 'plaster', {'tint': HONEY * 1.1}), (5.2, 0), (5.45, 0, 'plaster', {'tint': RED}), (5.5, -.06)], 48, 'plaster', b=0, tint=SAND) # the cloth
    def wall(y0, y1, r, tint):
        m = 28 if p.lo else 52; p.lathe([(r - .55, y0 + .01), (r - .55, y1), (r, y1), (r, y0)], m, 'plaster', b=.05, tint=tint)
        for y in (y0 + (y1 - y0) * .22, y1 - (y1 - y0) * .2): hoop(p, r + .03, y, .09, .16, HONEY * 1.05)
        for k in range(12 if p.lo else 24): # stitches of cane
            with out(p, k * TAU / (12 if p.lo else 24) + .1, r + .1): p.box((0, (y0 + y1) / 2, 0), (.22, (y1 - y0) * .62, .12), 'plaster', b=.03, faces='xXyYZ', tint=RED)
    wall(-1.2, .6, 7.6, STRAW); wall(-3.6, -1.35, 7.8, STRAW * .95); wall(-6.0, -3.75, 8.0, HONEY * 1.1)
    for i, (a, r, s) in enumerate(((.2, 8.2, 3.2), (1.1, 8.6, 2.7), (2.0, 8.2, 3.3), (2.9, 8.5, 2.8), (3.9, 7.8, 3.0), (5.2, 8.2, 3.1))): cloudlump(p, cos(a) * r, -6.6, sin(a) * r, s, 11 + i)
    with p.at(-3.0, 2.8, -10.2, rx=1.12, rz=.16, k=.9): # the lid: a low dome of three steps with a knob, leaning at the back
        p.lathe([(0, 1.75), (2.6, 1.5), (5.2, .85), (7.4, 0), (7.4, -.7), (6.9, -.7)], 36, 'plaster', b=.05, soft=50, tint=STRAW * 1.02)
        for r, y in ((2.6, 1.55), (5.2, .9), (7.42, -.3)): hoop(p, r, y, .13, .12, HONEY * 1.05)
        for k in range(8 if p.lo else 16): a = k * TAU / (8 if p.lo else 16); pole(p, (cos(a) * .7, 1.72, sin(a) * .7), (cos(a) * 7.3, .1, sin(a) * 7.3), .10, 'plaster', 5, tint=HONEY)
        p.lathe([(0, 2.7), (.6, 2.55), (.75, 2.2), (.5, 1.9), (.55, 1.7)], 14, 'plaster', b=0, soft=80, tint=RED)
    for x, t in ((8.6, .10), (10.0, .02)): # two giant sticks stand in the clouds beside it
        pole(p, (x, -6, -8), (x + t * 10 - 1.4, 9, -10.5), .36, 'plaster', 8, tint=RED); pole(p, (x + (t * 10 - 1.4) * .86, 7, -10.15), (x + t * 10 - 1.4, 9, -10.5), .39, 'plaster', 8, tint=GOLD)
    for a, k, t in ((-2.45, .62, MILK), (-2.22, .5, MILK), (-.72, .6, MILK), (-.5, .46, ROSE * 1.12), (-.93, .42, MILK)): bun(p, cos(a) * 7.35, sin(a) * 7.35, k, y=.58, ry=-PI / 2 - a, tint=t) # they watch from the rim
def dumpling(p, tint, k=1.): # a crescent with a folded comb; middle in the origin, .9 long, .5 high
    with p.at(k=k):
        def f(X): x = X[..., 0]; z = X[..., 2] + .35 * x * x; Y = np.stack([x, X[..., 1] + .02, z], -1); return smin(ball(Y, (0, -.03, 0), (.46, .21, .23)), smax(ball(Y, (0, .10, 0), (.44, .19, .075)), -(X[..., 1] - .0), .04) + .014 * np.cos(x * 34) * np.clip(X[..., 1] * 6, 0, 1), .07)
        soft(p, f, (-.6, -.35, -.5), (.6, .4, .4), .04, 420, tint)
        for q in (-1, 1): blob(p, (q * .11, .0, .222), (.028, .038, .018), INK, 6, n=4); blob(p, (q * .2, -.06, .20), (.045, .026, .02), ROSE, 6, n=4)
@part('steamer', reach=.3)
def pt_dumpling(p): dumpling(p, MILK) # it falls from the sky; as wide as .9
@part('steamer', reach=.3)
def pt_dumpling_gold(p): dumpling(p, GOLD * 1.05, 1.15)
@part('steamer', reach=.4)
def pt_headbasket(p): # the basket on your head: origin = its underside, r .55, .32 high, open above
    p.lathe([(0, .06), (.44, .07, 'plaster', {'tint': HONEY}), (.49, .32), (.56, .32), (.50, 0), (0, 0)], 20, 'plaster', b=.015, tint=STRAW)
    for r, y in ((.515, .07), (.555, .26)): hoop(p, r, y, .025, .035, HONEY * 1.05, n=20)
    for q in (-1, 1): blob(p, (q * .54, .17, 0), (.06, .06, .10), RED, 8, n=4)
@part('steamer', reach=.1)
def pt_mark(p): # where a dumpling will land: a flat ring, r 1, lay it at y .01 and let it grow
    for i in range(8): hoop(p, .9, .012, .09, .012, WINE, n=12 if p.lo else 6, a0=i * TAU / 8 + .1, a1=i * TAU / 8 + .6)
    p.lathe([(0, .012), (.30, .012), (.34, 0)], 16, 'plaster', b=0, tint=WINE)
@part('steamer', reach=.6)
def pt_bun(p): bun(p, 0, 0, .6) # r .6, foot y 0, looks to +z

# ================================================================== 3: a pond with lotus leaves
def lotusleaf(p, r, tint=1.):
    n, m = (18, 3) if p.lo else (30, 4); G = .12
    def f(a, b): t = G + a * (TAU - 2 * G); q = .03 + .97 * b; ed = 1 + .035 * np.sin(t * 7 + 1); h = .16 * r * np.clip((q - .74) / .26, 0, 1) ** 2 + .02 * np.sin(t * 7) * q ** 4; return r * q * ed * np.sin(t), h, r * q * ed * np.cos(t)
    def U(a, b): t = G + a * (TAU - 2 * G); return .5 + .49 * b * np.sin(t), .5 + .49 * b * np.cos(t)
    p.skin(f, n, m, 'lily', U, tint=tint * V3(1.1, 1.15, 1.0), flip=True); p.skin(lambda a, b: (f(a, b)[0], f(a, b)[1] - .05, f(a, b)[2]), n, 2, 'plaster', lambda a, b: (a, b), tint=MOSS * .8); blob(p, (0, 0, 0), (r * .07, .02, r * .07), LEAF * 1.3, 9, n=4)
@part('pond', reach=.7)
def pt_leaf_big(p): # the leaf you play on: flat at y 0 to r 6.0, then the rim turns up .45. Shrink it with scale (k, y, k): y 1 .. 3 only curls the rim, the flat stays at y 0
    n = 30 if p.lo else 64; f = lambda a, b: (lambda t, q: (q * (1 + .018 * np.sin(t * 9) * np.clip(q - 5.2, 0, 1)) * np.sin(t), .45 * np.clip((q - 6.0) / .55, 0, 1) ** 1.6 * (1 + .25 * np.sin(t * 9)), q * (1 + .018 * np.sin(t * 9) * np.clip(q - 5.2, 0, 1)) * np.cos(t)))(a * TAU, np.interp(b, [0, .25, .5, .75, .875, 1], [.05, 3.0, 5.4, 6.0, 6.3, 6.55]))
    m = 5 if not p.lo else 4; V = lambda b: np.interp(b, [0, .25, .5, .75, .875, 1], [.01, .45, .80, .9, .95, 1]); p.skin(f, n, 8 if not p.lo else 4, 'lily', lambda a, b: (.5 + .49 * V(b) * np.sin(a * TAU), .5 + .49 * V(b) * np.cos(a * TAU)), tint=V3(1.12, 1.15, 1.0), flip=True)
    p.lathe([(6.62, .42), (6.0, -.10), (0, -.12)], 30, 'plaster', b=0, soft=80, tint=MOSS * .8); p.lathe([(0, .012), (.5, .012), (.55, 0)], 16, 'plaster', b=0, tint=LEAF * 1.35)
@part('pond', reach=.5)
def pt_leaf_s(p): lotusleaf(p, 1.1, 1.05) # only decoration, outside r 8
@part('pond', reach=.1)
def pt_bubble(p): # what you can see of a bubble round a player, r 1.1, middle in the origin: two bright spots and a thin ring; the clear ball itself is the game's
    for y0, y1, a, w in ((.62, .95, -.7, .9), (.30, .44, -.85, .45)): p.skin(lambda u, v: (lambda e, t: (1.09 * np.cos(e) * np.sin(t), 1.09 * np.sin(e), 1.09 * np.cos(e) * np.cos(t)))(y0 + (y1 - y0) * v, a + (u - .5) * w * np.sin(PI * (.15 + .7 * v))), 6, 3, 'lamp', lambda u, v: (u * .1, v * .3), tint=1.1, both=True)
    hoop(p, 1.09, 0, .012, .012, SKY, 'lamp', n=40)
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
def pt_pond(p): # the bank: water (the game's own) at y 0, r 14; bridge, lantern and reeds at the back
    q = np.random.default_rng(5)
    r0 = 14
    for a in (PI - PI * .57, PI): p.lathe([(r0, .0), (r0 + .15, .42), (r0 + 1.1, .75), (r0 + 5.5, 1.5), (r0 + 7.8, .9), (r0 + 8, -.6)], 24, 'plaster', b=0, soft=70, tint=LEAF * .98, a0=a, a1=a + PI * .57) # green bank round the back
    for k in range(34): # round stones along the water
        a = PI * .93 + (33 - k) / 33 * PI * 1.14; s = q.uniform(.55, 1.05); x, z = cos(a) * (14 + q.uniform(-.1, .4)), sin(a) * (14 + q.uniform(-.1, .4)); blob(p, (x, .1, z), (s, s * .62, s * q.uniform(.75, 1.1)), MILK * q.uniform(.68, .86) * V3(.94, .97, 1.04), 7, 'plaster', 4)
    with p.at(-4.2, .6, -16.2, ry=.12, k=1.15): # a red bridge
        A = np.linspace(-1, 1, 7 if p.lo else 13); arc = lambda t, d=0.: (t * 3.8, 1.9 * (1 - t * t) + d, 0); p.sweep([arc(t) for t in A], [(-1.0, -.12), (1.0, -.12), (1.0, .12), (-1.0, .12)], 'plank', tint=HONEY * 1.1, soft=20)
        for z in (-1, 1): p.sweep([(arc(t, .95)[0], arc(t, .95)[1], z) for t in A], [(-.1, -.1), (.1, -.1), (.1, .1), (-.1, .1)], 'plaster', tint=RED, soft=20); [p.box((arc(t)[0], arc(t, .5)[1], z), (.2, 1.15, .2), 'plaster', b=.03, tint=RED) for t in np.linspace(-1, 1, 5)]; [blob(p, (arc(t)[0], arc(t, 1.22)[1], z), (.16, .16, .16), GOLD, 8, n=4) for t in (-1, 0, 1)]
    with p.at(6.4, .75, -15.2, k=1.2): # stone lantern
        for r0, r1, y0, y1 in ((.75, .65, 0, .3), (.28, .28, .3, 1.3), (.62, .7, 1.3, 1.6)): p.lathe([(0, y1), (r1, y1), (r0, y0)], 8, 'stone', b=.04, tint=1.1)
        p.lathe([(.42, 2.35), (.42, 1.6)], 8, 'pane', b=0, tint=1.1); [p.box((cos(a) * .46, 1.98, sin(a) * .46), (.14, .8, .14), 'stone', b=.02) for a in np.arange(4) * PI / 2 + PI / 4]; p.lathe([(0, 3.15), (.16, 3.05), (.14, 2.85), (.5, 2.68), (1.05, 2.38), (1.0, 2.28), (0, 2.28)], 8, 'stone', b=.03, soft=30, tint=1.12)
    for x, z, n, s in ((-11.6, -8.6, 5, 0), (11.2, -9.2, 5, 1), (1.8, -14.6, 4, 2), (14.4, -1.4, 3, 4), (-14.4, -1.0, 3, 3)):
        for i in range(n): cane(p, x + q.uniform(-.7, .7), z + q.uniform(-.5, .5), q.uniform(1.6, 2.8), q.uniform(-.35, .35), MOSS * q.uniform(.9, 1.25), i % 3 != 2)
    for x, y, z, r, t, s in ((-12.6, 2.6, -12.8, 2.2, LEAF, 3), (-16.4, 2.1, -7.6, 1.6, ROSE * 1.05, 7), (-9.6, 2.1, -16.4, 1.7, MOSS * 1.15, 4), (2.4, 2.4, -18.8, 2.0, LEAF * 1.05, 8), (11.6, 2.5, -13.4, 2.1, LEAF * .95, 5), (15.8, 2.1, -8.8, 1.7, ROSE, 6)): bush(p, x, y, z, r, t, s, 150)
    lotus(p, 1.3, MILK, 9.0, -8.6, .1); lotus(p, 1.7, ROSE, -8.6, -8.4, .1)
    for x, z, r in ((-6.2, -10.0, 1.6), (-10.8, -5.0, 1.3), (7.0, -10.4, 1.5), (11.2, -5.6, 1.1)):
        with p.at(x, .02, z, ry=x): lotusleaf(p, r, .95)

def wallface(p, w, h, tint, z=0., y=0., nu=8, nv=5, back=False): # a wall as a grid, so the shade stays in its corners
    p.skin(lambda a, b: ((a - .5) * w * (-1 if back else 1), y + (1 - b) * h, z + 0 * a), 5 if p.lo else nu, 4 if p.lo else nv, 'plaster', lambda a, b: (a * w / 5.12, b * .95), tint=tint, flip=True)
# ================================================================== 4: an old courtyard and a lantern that fizzes
def fizz(p, k=1.):
    with p.at(k=k):
        p.lathe([(.22, .47), (.42, .33), (.51, .1), (.51, -.1), (.42, -.33), (.22, -.47)], 18, 'lamp', b=0, soft=80, tint=V3(1.15, 1.02, .74))
        for r, y in ((.425, .33), (.425, -.33)): hoop(p, r, y, .012, .014, GOLD, n=18)
        for q in (-1, 1): p.lathe([(0, q * .5 + .07), (.27, q * .5 + .07), (.27, q * .5 - .07), (0, q * .5 - .07)], 14, 'plaster', b=.02, tint=RED); blob(p, (q * .17, .07, .49), (.05, .075, .03), INK, 8, n=4)
        smile(p, .515, -.08, .09, INK, .017)
@part('fizz', reach=.5)
def pt_fizz(p): fizz(p, .79) # the lantern over your head: middle in the origin, .9 high, r .4
FUSE = [(0, .44, 0), (.09, .54, 0), (.10, .65, 0), (0, .76, 0), (-.09, .87, 0)]
def fuse(p, n):
    L = [tuple(V3(*FUSE[i]) + (V3(*FUSE[min(4, i + 1)]) - V3(*FUSE[i])) * t) for i in range(n) for t in (0, .5)] + [FUSE[n]]; p.sweep(L, [(.04 * cos(t), .04 * sin(t)) for t in np.arange(6) * TAU / 6], 'rope', up=(0, 0, 1), soft=80, tint=1.1); blob(p, FUSE[n], (.06, .06, .06), hue('#ff7a2a') * 1.1, 8, 'plaster', 4)
for _i in (4, 3, 2, 1): # the fuse in four lengths: 4 = new, 1 = nearly gone; put it on pt_fizz, the spark on its end: FUSE[i]
    def _f(p, n=_i): fuse(p, n)
    _f.__name__ = f'pt_fuse_{_i}'; part('fizz', reach=.2)(_f)
@part('fizz', reach=.5)
def pt_soot(p): cloudlump(p, 0, 0, 0, .5, 77, INK * 1.35, 260, .5) # a puff of soot, r .8, for the one it burst with
@part('fizz')
def pt_court(p): # round floor, r 7.0, top y 0, a step of .35 round it; walls and a moon gate behind it, all outside r 7.6
    p.lathe([(0, 0), (1.3, 0, 'medal', {'flat': 2.6}), (1.5, 0, 'plaster', {'tint': RED}), (4.1, 0, 'stone', {'v': .1}), (4.4, 0, 'plaster', {'tint': GOLD * .95}), (6.6, 0, 'stone', {'v': .3}), (7.0, 0, 'plaster', {'tint': RED}), (7.2, -.35, 'stone')], 60, 'stone', b=0, soft=25, tint=V3(1.12, 1.08, 1.02))
    disc(p, 20, -.36, V3(.80, .86, .74), 'stone', n=32, r0=7.1)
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
NK = .62   # it was drawn 7 m long and lies there 4.4 m long
FUR, FURD, MANE = hue('#7a6a9c'), hue('#5b4d7e'), hue('#f0693a')
@part('sleep')
def pt_nian(p): # the body, lying on its belly, foot y 0, its back 1.9 high; breath: scale y 1 .. 1.04. The head hangs on (0, .84, 1.24), the tail on (0, .5, -2.05)
    with p.at(k=NK): nianbody(p)
def nianbody(p):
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
@part('sleep')
def pt_nian_tail(p): # origin = where it leaves the body; it lies round to the right, turn it round y
    with p.at(k=NK): horn(p, [(0, .3, .2), (1.4, -.1, -.35), (2.8, -.3, .3), (3.3, -.25, 1.4)], .42, .26, 'plaster', 10, 12, tint=FURD); bush(p, 3.35, -.05, 1.95, .72, MANE, 31, 260)
@part('sleep')
def pt_nian_head(p): # origin = the neck, it turns up round x here; the nose 1.6 before it. No eyes and no ears: those are pieces, see EYE and EAR
    with p.at(k=NK): nianhead(p)
def nianhead(p):
    def f(X0):
        X = both(X0); d = ball(X, (0, .15, .75), (1.45, 1.12, 1.2)); d = smin(d, ball(X, (0, -.25, 1.65), (1.05, .62, .82)), .3); d = smin(d, ball(X, (.55, -.42, 1.95), (.56, .44, .48)), .18); return smax(d, -X[..., 1] - .95, .06)
    soft(p, f, (-1.8, -1.1, -.7), (1.8, 1.6, 2.7), .12, 1500, FUR * 1.06)
    def muzzle(X0): X = both(X0); return smax(smin(ball(X, (.42, -.42, 2.12), (.52, .36, .42)), ball(X, (0, -.72, 1.95), (.75, .24, .52)), .12), -X[..., 1] - .97, .05)
    soft(p, muzzle, (-1.1, -1.05, 1.2), (1.1, .1, 2.7), .09, 460, CREAM); blob(p, (0, -.02, 2.44), (.30, .20, .18), INK * 1.3, 12)
    for s in (-1, 1): # shut eyes, cheeks, ears, teeth, horns: one of them broke long ago
        blob(p, (s * 1.08, -.18, 1.72), (.24, .17, .10), ROSE, 9, n=4); horn(p, [(s * .52, -.58, 2.38), (s * .54, -.76, 2.44), (s * .5, -.90, 2.42)], .085, .02, 'plaster', 6, 4, tint=MILK)
    horn(p, [(-.62, 1.05, .8), (-1.05, 1.55, .75), (-1.1, 2.15, .95), (-.72, 2.5, 1.15)], .30, .05, 'plaster', 10, 9, 5, tint=GOLD); horn(p, [(.62, 1.05, .8), (1.02, 1.45, .75), (1.12, 1.75, .82)], .30, .21, 'plaster', 10, 5, 3, tint=GOLD)
    m = 11
    for i in range(m): a = (i / (m - 1) - .5) * 3.9; bush(p, sin(a) * 1.5, .25 + cos(a) * 1.15, .05 + .12 * (i % 2), .50, (MANE, GOLD, MANE * 1.08)[i % 3], 40 + i, 90)
EYE, EAR = ((.42, .19, 1.15), .42), (.71, .47, .43)   # on the head, for the right side; left: x and the turn the other way
def eyeball(p, lid): # r .2, looks to +z. lid 0 open, .5 half, 1 shut
    with p.at(k=NK):
        if lid < 1: blob(p, (0, 0, 0), (.33, .33, .16), MILK, 14); blob(p, (0, -.02, .10), (.20, .22, .09), GOLD, 12); blob(p, (0, -.02, .16), (.10, .15, .05), INK, 10, n=4)
        if lid: y = .36 - .72 * lid * (1 if lid < 1 else .97); p.skin(lambda a, b: (lambda t, e: (.37 * np.cos(e) * np.sin(t), .37 * np.sin(e), .23 * np.cos(e) * np.cos(t)))((a - .5) * PI, math.asin(max(-1, y / .37)) + b * (PI / 2 - math.asin(max(-1, y / .37)))), 8, 4, 'plaster', lambda a, b: (a * .1, b * .4), tint=FUR * 1.04, flip=False, both=True)
        if lid == 1: smile(p, .235, .0, .25, INK, .045, .62, 9)
        elif lid: p.sweep([(.36 * sin(t), 0, .24 * cos(t)) for t in np.linspace(-1.3, 1.3, 7)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'plaster', soft=60, tint=INK)
@part('sleep', reach=.2)
def pt_eye_open(p): eyeball(p, 0)
@part('sleep', reach=.2)
def pt_eye_half(p): eyeball(p, .5)
@part('sleep', reach=.2)
def pt_eye_shut(p): eyeball(p, 1)
def ear(p, s):
    with p.at(k=NK): horn(p, [(0, 0, 0), (s * .6, .10, -.15), (s * .95, -.30, -.20)], .40, .08, 'plaster', 8, 7, flat=.5, tint=FURD)
@part('sleep', reach=.4)
def pt_ear_r(p): ear(p, 1) # origin = its root; turn it round z
@part('sleep', reach=.4)
def pt_ear_l(p): ear(p, -1)
@part('sleep')
def pt_yard(p): # wooden floor 14 x 10, top y 0, a carpet for the beast, a screen with a moon behind it. The beast lies at (0, 0, -3)
    n = 9
    for i in range(n): z = -5 + 10 / n * (i + .5); p.box((0, -.12, z), (14, .24, 10 / n - .05), 'plank', b=.03, faces='xXYzZ', grain=0, tint=MILK * (.98, 1.05, .93)[i % 3])
    with p.at(0, .006, -2.6): p.lathe([(0, 0), (2.5, 0, 'plaster', {'tint': RED}), (2.66, 0, 'plaster', {'tint': GOLD}), (3.0, 0, 'plaster', {'tint': WINE})], 40, 'plaster', b=0, squash=(1.2, .78))
    for x in (-7.2, 7.2): p.box((x, .25, -.4), (.35, .75, 9.4), 'plaster', b=.08, tint=RED); [blob(p, (x, .78, z), (.24, .24, .24), GOLD, 10, n=5) for z in (-5, -.4, 4.2)]
    zb = -5.8
    with p.at(0, 0, zb + .15): wallface(p, 14.6, 5.0, hue('#4d78b4'), 0, 0, 10, 5)
    with p.at(4.4, 3.4, zb + .17, rx=PI / 2): p.lathe([(0, .06), (1.05, .06), (1.05, 0)], 28, 'pane', b=0, tint=1.1)
    for x, y, s in ((-5.0, 1.0, 1.2), (-2.6, .7, .9), (5.4, .9, 1.2), (3.0, .5, .8)): cloudlump(p, x, y, zb + .5, s, int(x * 7) % 50, hue('#7f9cc4') * 1.05, 220)
    for x in (-7.2, 7.2): pole(p, (x, 0, zb), (x, 5.6, zb), .26, 'plaster', 10, tint=RED); blob(p, (x, 5.75, zb), (.36, .36, .36), GOLD, 10)
    p.box((0, 5.15, zb), (14.4, .42, .5), 'plaster', b=.08, tint=RED); garland(p, (-7.0, 4.95, zb + .5), (0, 5.0, zb + .5), 3, .6, .36); garland(p, (0, 5.0, zb + .5), (7.0, 4.95, zb + .5), 3, .6, .36)
    for x, z, m in ((-5.6, -3.9, 4), (-4.5, -4.4, 2), (5.7, -4.0, 3)): # stacks of steamer baskets
        for i in range(m):
            with p.at(x, i * .34, z, k=1.1): p.lathe([(.42, .31), (.5, .31), (.5, 0)], 14, 'plaster', b=0, tint=STRAW * (1 - .06 * (i % 2))); hoop(p, .505, .15, .025, .04, HONEY * 1.05, n=14)
        with p.at(x, m * .34 - .03, z, k=1.1): p.lathe([(0, .20), (.3, .16), (.5, .05), (.5, 0)], 14, 'plaster', b=0, soft=50, tint=STRAW * 1.03); blob(p, (0, .22, 0), (.07, .07, .07), RED, 6, n=4)
@part('sleep', reach=.4)
def pt_plate(p): p.lathe([(0, .05), (.95, .05, 'plaster', {'tint': CREAM}), (1.05, .12, 'plaster', {'tint': GOLD}), (1.08, .09), (.7, 0)], 28, 'plaster', b=0, soft=40, tint=CREAM) # the dish for the pile of buns, r 1, its floor at y .05
@part('sleep', reach=.4)
def pt_bao(p): bun(p, 0, 0, .27) # one bun of the pile: r .27, .32 high, foot y 0

# ================================================================== THE PLAZA
P4 = (hue('#e8452f'), hue('#2f8fe0'), hue('#ffc93a'), hue('#46b85a'))   # the players: red, blue, yellow, green, always these
WHITE, JADE, TEAL, NIGHT = hue('#fffaf2'), hue('#3fb68f'), hue('#2e9fa0'), hue('#2f3f7a')
def slab(p, x, y, z, w, h, d, tint, b=.05, rz=0., tile='plaster', n=1):
    with p.at(x, y, z, rz=rz): p.box((0, 0, 0), (w, h, d), tile, b=b, tint=tint, n=n)
def face(p, y, z, k=1., shut=False, cheeks=True): # two eyes and a smile, on something that looks to +z
    for q in (-1, 1):
        if shut: blob(p, (q * .26 * k, y, z), (.13 * k, .03 * k, .04), INK, 6, n=4)
        else: blob(p, (q * .24 * k, y, z), (.07 * k, .10 * k, .04), INK, 6, n=4)
        if cheeks: blob(p, (q * .46 * k, y - .16 * k, z - .06 * k), (.09 * k, .055 * k, .04), ROSE, 6, n=4)
    if not shut: smile(p, z + .02, y - .13 * k, .10 * k, INK, .022 * k)
# ---- the fifteen pictures, each inside a circle of r 1, flat back at z 0, facing +z: on the gates and on the wheel. You know the game without reading
def ic_steamer(p):
    for y, t in ((-.52, STRAW), (-.12, STRAW * .94)):
        with p.at(0, y, .12): p.lathe([(0, .17), (.70, .17), (.70, -.17), (0, -.17)], 12, 'plaster', b=0, tint=t, squash=(1, .42)); p.lathe([(.73, .05), (.73, -.05)], 12, 'plaster', b=0, tint=RED, squash=(1, .43))
    with p.at(0, .30, .16): blob(p, (0, 0, 0), (.50, .36, .28), WHITE, 12, n=6); blob(p, (0, .36, 0), (.12, .10, .10), WHITE, 7, n=4); face(p, .02, .27, .8)
def ic_leaf(p):
    G = .30; p.skin(lambda a, b: (lambda t, q: (q * .86 * np.sin(t), -q * .86 * np.cos(t), .20 - .10 * q + .05 * np.sin(t * 7) * q))(G + a * (TAU - 2 * G), .03 + .97 * b), 13, 2, 'lily', lambda a, b: (.5 + .47 * b * np.sin(G + a * (TAU - 2 * G)), .5 + .47 * b * np.cos(G + a * (TAU - 2 * G))), tint=V3(1.15, 1.25, 1.0), both=True)
    with p.at(.16, .16, .24, k=.52, rx=.9): [petal(p, .95, .38, i * TAU / 5, .55, ROSE * 1.05) for i in range(5)]; blob(p, (0, .22, 0), (.2, .16, .2), GOLD, 7, n=4)
def ic_lantern(p):
    with p.at(-.04, -.14, .06, k=1.18): fizz(p); p.sweep([(0, .54, 0), (.12, .68, 0), (.22, .72, 0)], [(-.035, -.035), (.035, -.035), (.035, .035), (-.035, .035)], 'plaster', soft=60, tint=STRAW); blob(p, (.26, .74, .02), (.11, .11, .08), hue('#ff8a2a'), 8, 'plaster', 4)
def nianface(p, k=1., shut=True): # the head of our beast, seen from the front
    with p.at(k=k):
        for i in range(9): a = (i - 4) * .36; blob(p, (sin(a) * .66, -.06 + cos(a) * .60, .02), (.21, .21, .14), (MANE, GOLD, MANE * 1.08)[i % 3], 6, n=4)
        blob(p, (0, -.08, .10), (.62, .52, .30), FUR * 1.25, 12, n=5); blob(p, (0, -.30, .30), (.40, .22, .20), CREAM, 10, n=5); blob(p, (0, -.17, .46), (.13, .09, .08), INK, 8, n=4)
        for s in (-1, 1):
            horn(p, [(s * .28, .34, .14), (s * .46, .62, .14), (s * .40, .86, .18)], .13, .03, 'plaster', 5, 4, tint=GOLD); blob(p, (s * .40, -.17, .36), (.10, .06, .05), ROSE, 6, n=4)
            if shut:
                with p.at(s * .28, .06, .37): smile(p, .02, 0, .13, INK, .032, .5, 5)
            else: blob(p, (s * .26, .06, .36), (.13, .14, .06), WHITE, 8, n=4); blob(p, (s * .25, .05, .41), (.065, .085, .04), INK, 6, n=4)
def ic_sleep(p):
    with p.at(-.08, -.14, .05, k=.95): nianface(p)
    for x, y, k in ((.50, .42, .15), (.70, .68, .10)): slab(p, x, y + k, .2, k * 2.2, k * .45, .08, WHITE, 0); slab(p, x, y - k, .2, k * 2.2, k * .45, .08, WHITE, 0); slab(p, x, y, .2, k * 2.6, k * .45, .08, WHITE, 0, .75)
def ic_wok(p):
    with p.at(0, -.10, .16): p.lathe([(0, .0), (.62, .06), (.68, .04), (.55, -.30), (.30, -.50), (0, -.54)], 16, 'plaster', b=0, soft=50, tint=hue('#4a4f63'), squash=(1, .45))
    for s in (-1, 1): slab(p, s * .76, -.08, .16, .24, .10, .12, RED, .03, s * .2)
    with p.at(.04, .30, .20, ry=.5, rz=.25, rx=.25): p.box((0, 0, 0), (.46, .46, .46), 'plaster', b=.06, tint=GOLD * 1.02); p.box((0, .24, 0), (.36, .02, .36), 'plaster', b=0, tint=WHITE)
    for x in (-.42, .52): blob(p, (x, .30, .14), (.055, .13, .05), WHITE, 6, n=4)
def ic_cloud(p):
    for x, y, r in ((-.42, -.12, .34), (.44, -.10, .36), (0, .12, .46), (-.02, -.18, .40)): blob(p, (x, y, .08), (r, r, .22), WHITE, 10, n=5)
    with p.at(0, 0, .02): face(p, .02, .30, .95)
    with p.at(.44, .52, .14, rx=PI / 2): p.lathe([(0, .07), (.17, .07), (.20, 0)], 12, 'plaster', b=0, tint=GOLD)
def ic_camera(p):
    for s in (-1, 1): [blob(p, (s * (.70 + i * .07), .20 - i * .16, .05), (.24 - i * .04, .09, .06), WHITE, 7, n=4) for i in range(3)]
    slab(p, 0, -.06, .14, 1.06, .76, .30, hue('#3b8fd0'), .09); slab(p, -.22, .40, .14, .34, .20, .20, RED, .04)
    with p.at(0, -.06, .29, rx=PI / 2): p.lathe([(0, .13), (.13, .13, 'plaster', {'tint': INK}), (.24, .10, 'plaster', {'tint': hue('#7a4a2a')}), (.31, .06, 'plaster', {'tint': WHITE}), (.36, 0, 'plaster', {'tint': INK})], 16, 'plaster', b=0, tint=INK)
    blob(p, (.08, .02, .43), (.05, .05, .02), WHITE, 6, n=4); blob(p, (.40, .20, .29), (.07, .07, .04), GOLD, 6, 'lamp', 4)
def chick(p):
    blob(p, (0, -.10, .10), (.60, .58, .30), WHITE, 12, n=6)
    for x, y in ((-.14, .50), (.02, .58), (.18, .50)): blob(p, (x, y, .10), (.12, .15, .10), RED, 7, n=4)
    blob(p, (0, -.10, .43), (.13, .08, .13), hue('#ff9a2e'), 6, n=4)
    blob(p, (0, -.27, .38), (.07, .10, .06), RED, 6, n=4)
    for s in (-1, 1): blob(p, (s * .24, .06, .37), (.07, .10, .04), INK, 6, n=4); blob(p, (s * .60, -.14, .10), (.14, .26, .16), CREAM, 8, n=4); slab(p, s * .20, -.72, .12, .22, .08, .16, hue('#ff9a2e'), .02)
def ic_chicken(p): chick(p)
def ic_magnet(p):
    with p.at(0, .10, .16): t = np.linspace(PI, 0, 7 if p.lo else 8); L = [(-.42, -.62, 0), (-.42, -.3, 0)] + [(.42 * cos(a), .42 * sin(a) - .02, 0) for a in t] + [(.42, -.3, 0), (.42, -.62, 0)]; p.sweep(L, [(.17 * cos(a), .17 * sin(a)) for a in np.arange(7) * TAU / 7], 'plaster', up=(0, 0, 1), soft=80, tint=JADE); [slab(p, s * .42, -.52, 0, .38, .22, .38, WHITE, .05) for s in (-1, 1)]
    for x, y, r in ((0, -.36, .14), (-.05, -.70, .10), (.16, -.62, .08)): blob(p, (x, y, .20), (r, r, r), (WHITE, GOLD, WHITE)[int(r * 100) % 3], 8, n=5)
def ic_ride(p):
    blob(p, (0, -.16, .04), (.74, .62, .24), FUR * 1.2, 11, n=5)
    with p.at(0, -.20, .16, k=.72): nianface(p, 1, False)
    slab(p, 0, .52, .12, .62, .16, .34, RED, .06); blob(p, (-.30, .62, .12), (.12, .16, .16), GOLD, 7, n=4); blob(p, (.30, .62, .12), (.12, .16, .16), GOLD, 7, n=4)
def ic_torch(p):
    with p.at(-.10, -.10, .14, rz=-.25):
        pole(p, (0, -.74, 0), (0, .10, 0), .10, 'plaster', 7, tint=BARK); p.lathe([(0, .22), (.24, .22), (.15, .0), (0, .0)], 9, 'plaster', b=0, tint=GOLD)
        for r, h, c, z in ((.30, .46, hue('#ff6a22'), 0), (.20, .32, hue('#ffd24a'), .12)): p.lathe([(0, .16 + h * 1.5), (r * .45, .16 + h * .95), (r, .16 + h * .42), (r * .6, .16)], 9, 'plaster', b=0, soft=70, tint=c, squash=(1, .7)) if z == 0 else blob(p, (0, .34, .16), (r * .8, h * .75, .12), c, 8, 'plaster', 5)
def ic_tile(p):
    slab(p, 0, -.02, .12, .98, 1.22, .24, WHITE, .09); slab(p, 0, -.02, .01, 1.02, 1.26, .12, JADE, .06)
    with p.at(0, .12, .25): petals = [blob(p, (sin(a) * .24, cos(a) * .24 - .02, .0), (.12 + .05 * abs(cos(a)), .16, .05), ROSE, 7, n=4) for a in (-1.35, -.68, 0, .68, 1.35)]; blob(p, (0, -.08, .03), (.12, .10, .05), GOLD, 7, n=4)
    slab(p, 0, -.38, .25, .50, .07, .04, JADE, 0); slab(p, 0, -.50, .25, .34, .07, .04, JADE, 0)
def ic_duck(p): # a red and white beam, and two eyes that just look over the edge of the cart
    for i in range(5): slab(p, (i - 2) * .36, .46, .20, .35, .34, .26, (RED, WHITE)[i % 2], .03)
    blob(p, (0, -.10, .10), (.36, .34, .24), hue('#ffd9b0'), 11, n=5); blob(p, (0, .08, .08), (.40, .20, .27), BARK * .8, 11, n=4)
    for q in (-1, 1): blob(p, (q * .14, -.10, .32), (.075, .10, .04), INK, 6, n=4)
    slab(p, 0, -.52, .22, 1.20, .52, .34, P4[1], .07); slab(p, 0, -.27, .22, 1.32, .12, .42, GOLD, .04); [blob(p, (q * .38, -.80, .22), (.16, .16, .12), INK * 1.6, 8, n=4) for q in (-1, 1)]
def ic_train(p): # the snail in front of the little train
    C = hue('#2f9fb0'); blob(p, (-.10, .06, .04), (.72, .66, .24), C, 13, n=6)
    for r, t in ((.46, GOLD), (.32, WHITE), (.17, GOLD)):
        with p.at(-.12, .12, .24 + (.46 - r) * .15, rx=PI / 2): p.lathe([(0, .03), (r, .03), (r, -.10)], 14, 'plaster', b=0, tint=t)
    blob(p, (.42, -.34, .20), (.40, .34, .26), hue('#ffb7a0'), 11, n=5)
    with p.at(.42, -.36, .20): face(p, .06, .24, .62)
    for q in (-1, 1): pole(p, (.42 + q * .13, -.06, .2), (.42 + q * .20, .20, .2), .035, 'plaster', 5, tint=hue('#ffb7a0')); blob(p, (.42 + q * .20, .24, .2), (.08, .08, .08), WHITE, 6, n=4)
    slab(p, 0, -.74, .10, 1.30, .14, .26, RED, .05)
def ic_cups(p): # a cup with a swirl round it
    with p.at(0, -.24, .16): p.lathe([(0, .30), (.52, .30, 'plaster', {'tint': hue('#8a5a3c')}), (.60, .32, 'plaster', {'tint': GOLD}), (.56, .0, 'plaster', {'tint': P4[0]}), (.36, -.34, 'plaster', {'tint': P4[0]}), (0, -.38)], 16, 'plaster', b=0, soft=50, tint=P4[0], squash=(1, .42)); p.lathe([(.74, -.36), (.70, -.42), (0, -.44)], 16, 'plaster', b=0, tint=WHITE, squash=(1, .42)); face(p, -.02, .25, .8)
    p.sweep([(.50, -.14, .16), (.78, -.10, .16), (.80, -.34, .16), (.44, -.42, .16)], [(-.06, -.06), (.06, -.06), (.06, .06), (-.06, .06)], 'plaster', up=(0, 0, 1), soft=80, tint=GOLD)
    t = np.linspace(.2, 5.6, 8 if p.lo else 14); p.sweep([(cos(a) * (.10 + .075 * a), .52 + sin(a) * (.05 + .045 * a), .16) for a in t], [(-.05, -.04), (.05, -.04), (.05, .04), (-.05, .04)], 'plaster', up=(0, 0, 1), soft=60, tint=WHITE)
ICON = [('steamer', ic_steamer, hue('#e2472f'), None), ('pond', ic_leaf, hue('#2f8fb8'), None), ('fizz', ic_lantern, hue('#3b4f9a'), None), ('sleep', ic_sleep, hue('#3a5fa8'), None), ('wok', ic_wok, hue('#ffb93a'), None), ('cloud', ic_cloud, hue('#4aa8e8'), None),
        ('photo', ic_camera, hue('#f58fa8'), None), ('count', ic_chicken, hue('#46a860'), None), ('pearl', ic_magnet, hue('#7a4fa8'), None), ('ride', ic_ride, hue('#f0a03a'), None), ('night', ic_torch, hue('#2c3566'), None), ('tiles', ic_tile, hue('#d9503f'), None),
        ('duck', ic_duck, hue('#8a5fb0'), None), ('train', ic_train, hue('#ffcf5a'), None), ('cups', ic_cups, hue('#3fae9a'), None)]
# where the gates stand in the park, from the middle of the square (0, 0, 26): x, z, and the point they look at. Two arms beside the roads; the street, the four roads, both stands and the bell show stay free
GATE = [(-13.4, 23.5), (-13.2, 14.4), (-15.2, 7.4), (-27.2, -3.8), (-21.2, -14.4), (-12.8, -13.8), (15.8, -14.0), (23.6, -16.2), (25.0, -3.2), (15.2, 8.3), (13.2, 14.4), (13.4, 23.5), (-13.6, 29.2), (29.6, 11.0), (13.6, 29.2)]
LOOK = [(-4, 34), (-3, 26), (-2, 18), (0, 4), (-4, 12), (-1, 8), (1, 8), (4, 12), (0, 4), (2, 18), (3, 26), (4, 34), (0, 24), (0, 0), (0, 24)]
def gateyaw(i): (x, z), (a, b) = GATE[i], LOOK[i]; return math.atan2(a - x, b - z)
def gate(p, i): # 3.2 wide, 3.7 high, open 2.4 wide and 2.1 high; faces +z
    _, pic, bg, _ = ICON[i]; post = bg * 1.0
    for s in (-1, 1):
        with p.at(s * 1.38, 0, 0):
            p.lathe([(0, .24), (.30, .24), (.36, 0)], 7, 'stone', b=0, tint=1.1); p.lathe([(.17, 2.5), (.19, .24)], 7, 'plaster', b=0, soft=80, tint=RED)
            for y in (.62, 1.5): p.lathe([(.215, y + .10), (.215, y - .10)], 7, 'plaster', b=0, soft=80, tint=GOLD)
            blob(p, (0, 2.62, 0), (.24, .24, .24), GOLD, 7, 'lamp', 4)
    t = np.linspace(-1.38, 1.38, 5 if p.lo else 7); p.sweep([(x, 2.18 + .34 * (1 - (x / 1.38) ** 2), 0) for x in t], [(-.11, -.13), (.11, -.13), (.11, .13), (-.11, .13)], 'plaster', soft=30, tint=RED)
    with p.at(0, 2.86, .02):
        with p.at(rx=PI / 2): p.lathe([(0, .142), (.87, .142)], 24 if p.lo else 18, 'lamp', b=0, tint=bg * .62); p.lathe([(.86, .14), (.90, .21, 'plaster', {'tint': GOLD}), (.99, .17, 'plaster', {'tint': GOLD}), (1.01, 0, 'plaster', {'tint': GOLD * .9}), (.99, -.14, 'plaster', {'tint': GOLD * .8}), (0, -.14, 'plaster', {'tint': bg})], 24 if p.lo else 18, 'plaster', b=0, soft=40, tint=1.)
        with p.at(0, 0, .12, k=.86): pic(p)
STAGE, WHEEL = (6.5, -7.0), (6.5, 4.1, -13.0)      # in the same measure: the stage's middle; the wheel's hub
def pointer(p, x, y, z): p.put('plaster', [(x - .34, y + .62, z), (x + .34, y + .62, z), (x, y - .12, z)], [(0, 0, 1)] * 3, uv('plaster', [.1, .15, .12], [.1, .1, .3]), BASE * WHITE * np.ones((3, 3)), [[0, 2, 1]])
@part('plaza', reach=1.2)
def pt_plaza(p): # everything that stands still: gates, stage, the wheel's stand, drums to sit on, poles with lanterns. Put its origin on the middle of the square, foot y 0
    order = [12, 0, 1, 2, 3, 4, 5]
    for i in order:
        with p.at(GATE[i][0], 0, GATE[i][1], ry=gateyaw(i)): gate(p, i)
    with p.at(STAGE[0], 0, STAGE[1]):
        n = 44 if p.lo else 40
        p.lathe([(0, .36), (.9, .36, 'plaster', {'tint': GOLD}), (1.0, .36, 'plaster', {'tint': WINE}), (3.0, .36, 'plaster', {'tint': CREAM}), (3.12, .36, 'plaster', {'tint': GOLD}), (5.5, .36, 'plaster', {'tint': RED}), (5.7, .36, 'plaster', {'tint': GOLD}), (6.0, .34, 'plaster', {'tint': CREAM}), (6.0, .19, 'plaster', {'tint': WINE}), (6.45, .18, 'plaster', {'tint': CREAM}), (6.5, 0, 'plaster', {'tint': WINE})], n, 'plaster', b=0, soft=25, tint=CREAM)
        for k in range(4): # a ray in each player's colour, where the winner's podium stands
            a = PI / 4 + k * PI / 2; p.put('plaster', [(cos(a - .22) * 1.2, .372, sin(a - .22) * 1.2), (cos(a + .22) * 1.2, .372, sin(a + .22) * 1.2), (cos(a) * 2.8, .372, sin(a) * 2.8)], [(0, 1, 0)] * 3, uv('plaster', [.1, .15, .12], [.1, .1, .3]), BASE * P4[k] * np.ones((3, 3)), [[0, 1, 2]])
        for k in range(12 if p.lo else 16): a = k * TAU / (12 if p.lo else 16); blob(p, (cos(a) * 6.02, .27, sin(a) * 6.02), (.10, .09, .10), (GOLD, WHITE)[k % 2], 6, 'lamp', 4) # lamps round the edge
    x, y, z = WHEEL
    for s in (-1, 1): pole(p, (x + s * 2.1, 0, z - .55), (x + s * .25, y + .1, z - .45), .20, 'plaster', 8, tint=RED); p.box((x + s * 2.1, .16, z - .5), (.9, .32, 1.3), 'plaster', b=.06, tint=GOLD)
    p.sweep([(x + sin(a) * 3.75, y + cos(a) * 3.75, z - .5) for a in np.linspace(-.5, .5, 5)], [(-.13, -.1), (.13, -.1), (.13, .1), (-.13, .1)], 'plaster', soft=40, tint=RED); pole(p, (x, y, z - .5), (x, y + 3.75, z - .5), .13, 'plaster', 6, tint=RED); p.box((x, y + 3.72, z - .1), (.24, .24, .9), 'plaster', b=.04, tint=RED); pointer(p, x, y + 3.2, z + .42)
    for s in (-1, 1): # poles with lanterns to the wheel, drums for who looks on
        pole(p, (x + s * 4.1, 0, z - .6), (x + s * 4.1, 5.0, z - .6), .12, 'plaster', 7, tint=RED); blob(p, (x + s * 4.1, 5.12, z - .6), (.22, .22, .22), GOLD, 7, n=4); garland(p, (x + s * 4.1, 4.9, z - .6), (x + s * 1.7, y + 3.3, z - .6), 2, .3, .32)
    for i, a in enumerate((-.42, -.66, -.90)):
        with p.at(STAGE[0] + cos(a) * 7.4, 0, STAGE[1] + sin(a) * 7.4): p.lathe([(0, .55), (.40, .55, 'plaster', {'tint': CREAM}), (.46, .50), (.52, .28), (.46, .06), (.40, 0)], 18 if p.lo else 10, 'plaster', b=0, soft=60, tint=P4[i])
    for i in (6, 7, 13, 8, 9, 10, 11, 14):
        with p.at(GATE[i][0], 0, GATE[i][1], ry=gateyaw(i)): gate(p, i)
@part('plaza', lo=False, reach=.8)
def pt_wheel(p): # origin = its hub, r 3.3, turns round z, looks to +z. Picture i (the order of the list) stands at i/15 of the round, clockwise from the top
    n = len(ICON)
    for i in range(n):
        a0, a1 = (i - .5) * TAU / n, (i + .5) * TAU / n; m = 3; t = np.linspace(a0, a1, m + 1); c = ICON[i][2]
        p.put('plaster', [(sin(a0) * 0, 0, .10)] + [(sin(a) * 3.0, cos(a) * 3.0, .10) for a in t], [(0, 0, 1)] * (m + 2), uv('plaster', [.12] + [.1 + .05 * k for k in range(m + 1)], [.5] + [.1] * (m + 1)), BASE * c * np.ones((m + 2, 3)), [[0, k + 2, k + 1] for k in range(m)])
        with p.at(rz=-i * TAU / n):
            was, p.lo = p.lo, True # they are small here: always the light form
            with p.at(0, 2.30, .12, k=.52): ICON[i][1](p)
            p.lo = was
        with p.at(rz=-(i + .5) * TAU / n): p.box((0, 1.75, .13), (.07, 2.6, .07), 'plaster', b=0, tint=GOLD, faces='xXZ'); blob(p, (0, 3.12, .26), (.13, .13, .10), WHITE, 7, 'lamp', 4)
    with p.at(rx=PI / 2): p.lathe([(3.0, .10), (3.0, .22), (3.3, .22), (3.36, .1), (3.3, -.14), (0, -.14)], 24 if p.lo else 34, 'plaster', b=0, soft=40, tint=GOLD); p.lathe([(0, .46), (.40, .40), (.62, .26), (.66, .08)], 16, 'plaster', b=0, soft=60, tint=RED); p.lathe([(0, .60), (.2, .54), (.24, .40)], 10, 'plaster', b=0, soft=70, tint=GOLD)
@part('plaza', lo=False, reach=.8)
def pt_podium(p): # for four: winner in the middle back 1.2 high, then .85, .55, .3; put it on the stage, foot y 0. Tops (x, y, z): (0, 1.2, -.7) (-1.5, .85, .1) (1.5, .55, .1) (0, .3, 1.1)
    for (x, y, z), c, n in zip(((0, 1.2, -.7), (-1.5, .85, .1), (1.5, .55, .1), (0, .3, 1.1)), (GOLD, hue('#cfd8e6'), hue('#d98a4a'), JADE), (1, 2, 3, 4)):
        with p.at(x, 0, z):
            p.lathe([(0, y), (.56, y, 'plaster', {'tint': CREAM}), (.68, y, 'plaster', {'tint': c}), (.70, y - .12, 'plaster', {'tint': c}), (.66, y - .14, 'plaster', {'tint': c}), (.70, 0, 'plaster', {'tint': RED})], 18, 'plaster', b=0, soft=40, tint=1.)
            for k in range(n): blob(p, ((k - (n - 1) / 2) * .17, y * .42, .68), (.06, .06, .03), WHITE, 6, n=4)
@part('plaza', lo=False, reach=.2)
def pt_crown(p): # for on a head: foot y 0, r .26, .30 high
    n = 5; q = 20 if not p.lo else 10; t = np.arange(q + 1) / q
    p.skin(lambda a, b: (.26 * (1 + .12 * b) * np.sin(a * TAU), b * (.17 + .12 * (np.abs(((a * n) % 1) - .5) * 2)), .26 * (1 + .12 * b) * np.cos(a * TAU)), 10, 1, 'plaster', lambda a, b: (a * .5, b * .1), tint=GOLD * 1.05, both=True); hoop(p, .262, .04, .02, .035, GOLD, n=16)
    for i in range(n): a = i * TAU / n; blob(p, (sin(a) * .295, .31, cos(a) * .295), (.035, .035, .035), P4[i % 4], 6, n=4); blob(p, (sin(a + .63) * .272, .10, cos(a + .63) * .272), (.035, .045, .025), P4[(i + 2) % 4], 6, n=4)
def bit(p, c, w, h): p.skin(lambda a, b: ((a - .5) * w, (b - .5) * h, .03 * np.sin(b * PI)), 1, 2, 'plaster', lambda a, b: (a * .05, b * .05), tint=c, both=True)
for _i, _c in enumerate(P4): # a scrap of confetti in each player's colour: .16 x .10
    def _f(p, c=_c): bit(p, c, .10, .16)
    _f.__name__ = f'pt_bit_{_i}'; part('plaza', lo=False, reach=.1)(_f)
# ================================================================== 5: WOK CUBE, a kitchen close by
SPOT = ((-1.75, -.10, -1.25), (0, -.10, -1.75), (1.75, -.10, -1.25))   # the three small woks of the others: pt_wok at scale .55
def stove(p, x, y, z, r, tint):
    with p.at(x, y, z): p.lathe([(r * .62, .0), (r * .9, .04, 'plaster', {'tint': hue('#ff8a2a') / tint}), (r * 1.02, .0), (r * 1.08, -.18), (r * 1.08, -.40)], 24, 'plaster', b=0, soft=50, tint=tint); disc(p, r * .66, -.10, INK * 1.6, n=16)
@part('wok', reach=.8)
def pt_kitchen(p): # the counter lies at y -.62; the big wok (pt_wok) stands at (0, 0, 0), the small ones at SPOT; tiles, shelf and pots behind
    p.box((0, -.72, -.55), (6.4, .20, 3.6), 'plank', b=.04, tint=HONEY * 1.15, n=3); p.box((0, -.70, 1.27), (6.4, .30, .10), 'plaster', b=.03, tint=RED)
    stove(p, 0, -.26, 0, .66, RED); [stove(p, x, y - .16, z, .38, t) for (x, y, z), t in zip(SPOT, P4[1:])]
    with p.at(0, 0, -2.5): wallface(p, 7.6, 3.0, hue('#8fc7c4'), 0, -.7, 9, 5)
    for i in range(12): # a row of tiles with a dumpling or a leaf on every other one
        x = -3.3 + i * .6; slab(p, x, .45, -2.47, .54, .54, .06, (CREAM, WHITE)[i % 2], .03)
        if i % 2: blob(p, (x, .42, -2.43), (.15, .09, .04), (ROSE, GOLD, LEAF)[i % 3], 8, n=4)
    p.box((0, 1.10, -2.32), (6.0, .08, .42), 'plank', b=.02, tint=HONEY)
    for x, r, h, c in ((-2.5, .20, .36, P4[1]), (-1.95, .15, .46, P4[2]), (-1.45, .22, .30, WINE), (1.35, .20, .40, JADE), (1.9, .16, .30, P4[0]), (2.4, .22, .44, CREAM)):
        with p.at(x, 1.14, -2.32): p.lathe([(0, h + .06), (r * .5, h + .04), (r * .55, h), (r, h * .72), (r * .95, h * .2), (r * .7, 0)], 12, 'plaster', b=0, soft=60, tint=c)
    with p.at(-.35, 1.14, -2.3): [(p.lathe([(.25, y + .15), (.25, y)], 12, 'plaster', b=0, tint=STRAW), hoop(p, .255, y + .07, .012, .02, HONEY, n=12)) for y in (0, .16)]; p.lathe([(0, .40), (.18, .37), (.25, .31)], 12, 'plaster', b=0, soft=50, tint=STRAW)
    for x, c in ((-2.75, .5), (2.75, -.5)): pole(p, (x, -.6, -.4), (x, -.18, -.4), .13, 'plaster', 9, tint=(P4[2], P4[3])[c < 0]); [pole(p, (x + d * .06, -.3, -.4), (x + d * .22, .25, -.42 + d * .05), .022, 'plaster', 5, tint=BARK) for d in (-1, 0, 1)]
    garland(p, (-3.4, 2.05, -2.1), (3.4, 2.05, -2.1), 5, .22, .16)
@part('wok', reach=.4)
def pt_wok(p): # rim r .8 at y 0, its bottom inside at y -.30; tip and shake it round the origin
    p.lathe([(0, -.30), (.30, -.27), (.58, -.15), (.78, .0), (.82, .015), (.84, -.01), (.62, -.20), (.32, -.34), (0, -.38)], 36, 'plaster', b=0, soft=70, tint=hue('#50566b'))
    for s in (-1, 1): p.sweep([(s * .80, .0, -.20), (s * .98, .07, -.15), (s * 1.02, .09, 0), (s * .98, .07, .15), (s * .80, .0, .20)], [(.035 * cos(a), .035 * sin(a)) for a in np.arange(6) * TAU / 6], 'plaster', soft=80, tint=RED)
@part('wok', reach=.15)
def pt_tofu(p): p.box((0, 0, 0), (.45, .45, .45), 'plaster', b=.05, tint=WHITE, n=2) # the cube, middle in the origin; lay a side on each face
def side(p, c, k):
    p.box((0, .228, 0), (.38, .012, .38), 'plaster', b=.005, tint=c)
    if k: [blob(p, (x, .236, z), (r, .006, r), c * (.72 if k == 2 else .84), 7, n=4) for x, z, r in ((-.09, .07, .05), (.08, -.06, .065), (.10, .10, .03), (-.10, -.10, .035))]
for _i, _c in enumerate((hue('#fff3dc'), hue('#f2a83a'), hue('#4a2f28'))): # a side on top of the cube (y .225): 0 pale, 1 golden, 2 burnt; turn it for the other five
    def _f(p, c=_c, k=_i): side(p, c, k)
    _f.__name__ = f'pt_side_{_i}'; part('wok', lo=False, reach=.1)(_f)

# ================================================================== 6: CLOUD HOP, nine clouds in the evening sky
HOP = [((i % 3 - 1) * 3.2, 0, (i // 3 - 1) * 3.2) for i in range(9)]
def puff(p, tint, sad=False): # 2.4 across, flat top at y 0
    q = np.random.default_rng(4); B = [((cos(a) * .74, -.34 + q.uniform(-.06, .06), sin(a) * .74), q.uniform(.44, .54)) for a in np.arange(7) * TAU / 7]
    def f(X):
        d = ball(X, (0, -.42, 0), (.95, .55, .95))
        for c, r in B: d = smin(d, ball(X, c, r), .12)
        return smax(d, X[..., 1], .10)
    soft(p, f, (-1.45, -1.2, -1.45), (1.45, .15, 1.45), .10, 620, tint)
    for s in (-1, 1): blob(p, (s * .26, -.36, 1.20), (.07, .10, .05), INK, 7, n=4); blob(p, (s * .50, -.50, 1.12), (.11, .07, .05), ROSE, 7, n=4)
    if sad: p.sweep([(x * .10, -.58 - .05 * x * x, 1.24) for x in np.linspace(-1, 1, 5)], [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], 'plaster', up=(0, 0, 1), soft=60, tint=INK)
    else: smile(p, 1.25, -.50, .11, INK, .02)
@part('cloud', reach=.7)
def pt_puff(p): puff(p, WHITE) # stand on it at y 0; nine of them at HOP
@part('cloud', reach=.7)
def pt_puff_grey(p): puff(p, hue('#9aa6c4'), True) # the one that will go
def coin(p): # r .26, stands up, middle in the origin
    with p.at(rx=PI / 2): p.lathe([(0, .02), (.15, .02), (.16, .05), (.24, .05), (.26, .03), (.26, -.03), (.24, -.05), (.16, -.05), (.15, -.02), (0, -.02)], 18, 'plaster', b=0, soft=30, tint=GOLD * 1.05)
    for s in (-1, 1): p.box((0, 0, s * .03), (.10, .10, .02), 'plaster', b=0, tint=RED)
@part('cloud', reach=.1)
def pt_coin(p): coin(p)
for _i in range(1, 6): # a pile of 1 to 5 coins, foot y 0: you count them from above
    def _f(p, n=_i):
        for k, (x, z) in enumerate(((0, 0),) if n == 1 else ((-.3, 0), (.3, 0)) if n == 2 else ((-.32, .2), (.32, .2), (0, -.32)) if n == 3 else ((-.32, -.3), (.32, -.3), (-.32, .3), (.32, .3)) if n == 4 else ((-.42, -.38), (.42, -.38), (0, 0), (-.42, .38), (.42, .38))):
            with p.at(x, .0, z): p.lathe([(0, .13), (.15, .13, 'plaster', {'tint': RED}), (.16, .16), (.25, .16), (.27, .12), (.27, 0)], 16, 'plaster', b=0, soft=30, tint=GOLD * 1.05)
    _f.__name__ = f'pt_pile_{_i}'; part('cloud', lo=False, reach=.2)(_f)
@part('cloud')
def pt_heaven(p): # all that lies round it: clouds far below, a moon with a night cap, a rainbow behind; nothing above y 0 within r 6
    for i, (x, y, z, s) in enumerate(((-10, -5, -6, 3.6), (-4, -6, -10, 3.4), (4, -6, -11, 3.6), (10.5, -5, -7, 3.8), (-11, -6, 3, 3.4), (11.5, -6, 2, 3.2), (-5.5, -7, 2, 3.0), (5, -7.5, 1, 3.0), (0, -8, -3, 3.4))): cloudlump(p, x, y, z, s, 30 + i, (hue('#8fa6e0'), hue('#c9a4dc'), hue('#7f9ad8'))[i % 3], 260)
    for i, c in enumerate((P4[0], hue('#ff9a3a'), P4[2], P4[3], P4[1], hue('#8a6ad0'))): r = 9.6 - i * .42; t = np.linspace(.12, PI - .12, 9 if p.lo else 17); p.sweep([(cos(a) * r, sin(a) * r - 4.5, -11.5) for a in t], [(-.21, -.2), (.21, -.2), (.21, .2), (-.21, .2)], 'plaster', up=(0, 0, 1), soft=40, tint=c, us=.5)
    with p.at(-6.2, 1.8, -8.2, ry=.35): # the moon
        blob(p, (0, 0, 0), (1.35, 1.35, .7), hue('#ffe9a0'), 20, 'lamp', 9)
        for s in (-1, 1):
            with p.at(s * .42, .05, .70): smile(p, .0, 0, .17, INK, .035, .6, 6)
            blob(p, (s * .75, -.28, .52), (.17, .11, .06), ROSE, 8, n=4)
        smile(p, .72, -.32, .18, INK, .035); horn(p, [(0, .95, 0), (.35, 1.9, 0), (1.1, 2.0, .1), (1.45, 1.3, .2)], .85, .16, 'plaster', 9, 9, tint=P4[1]); blob(p, (1.47, 1.1, .2), (.28, .28, .28), WHITE, 9, n=5)
    for x, y, z, r in ((6.4, 2.6, -8.6, .55), (8.6, .6, -6.6, .45), (-9.4, .2, -5.2, .45), (3.4, 4.0, -9.8, .4)): lantern(p, x, y, z, r)

# ================================================================== 7: PICTURE DAY, a square with a painted fair
@part('photo')
def pt_square(p): # floor 12 x 8, top y 0; the painted cloth stands at z -4.3, 12 wide, 5 high
    for i in range(6):
        for j in range(4): p.box((-5 + i * 2, -.12, -3 + j * 2), (1.96, .24, 1.96), 'plaster', b=.03, faces='xXYzZ', tint=(CREAM, hue('#ffc9b0'))[(i + j) % 2])
    zb = -4.3
    with p.at(0, 0, zb): wallface(p, 12, 5.2, hue('#8fd0f0'), 0, 0, 10, 5)
    def flat(pts, c, z): n = len(pts); p.put('plaster', [(x, y, zb + z) for x, y in pts], [(0, 0, 1)] * n, uv('plaster', [.1 + .02 * (i % 5) for i in range(n)], [.1 + .4 * (i % 2) for i in range(n)]), BASE * c * np.ones((n, 3)), [[0, i, i + 1] for i in range(1, n - 1)])
    def round_(x, y, r, c, z, n=16, a0=0., a1=TAU): flat([(x, y)] + [(x + cos(a) * r, y + sin(a) * r) for a in np.linspace(a0, a1, n + 1)], c, z)
    round_(4.5, 4.1, .62, P4[2], .03)
    for x, y, r in ((-4.6, 4.2, .42), (-4.1, 4.3, .5), (-3.6, 4.2, .38), (1.6, 4.4, .36), (2.05, 4.5, .44), (2.5, 4.4, .34)): round_(x, y, r, WHITE, .035)
    for x, r, c in ((-4.4, 2.6, LEAF), (0, 2.2, LEAF * .9), (4.3, 2.7, LEAF * 1.05)): round_(x, -.4, r, c, .05, 20, 0, PI)
    for k in range(10): a = k * TAU / 10; b = a + TAU / 10; flat([(-1.9, 2.6), (-1.9 + cos(a) * 1.5, 2.6 + sin(a) * 1.5), (-1.9 + cos(b) * 1.5, 2.6 + sin(b) * 1.5)], (P4[0], WHITE)[k % 2], .08) # a round of the fair
    for s in (-1, 1): flat([(-1.9 + s * .05, 2.6), (-1.9 + s * 1.0, .4), (-1.9 + s * .8, .4)][::s], WINE, .10)
    round_(-1.9, 2.6, .25, GOLD, .12); [round_(-1.9 + cos(a) * 1.5, 2.45 + sin(a) * 1.5, .2, P4[k % 4], .12, 8) for k, a in enumerate(np.arange(8) * TAU / 8)]
    for x, w, c in ((1.4, 1.7, P4[0]), (3.7, 1.5, P4[1])): # tents
        for k in range(5): u0, u1 = x - w / 2 + k * w / 5, x - w / 2 + (k + 1) * w / 5; flat([(x, 2.7), (u0 - (.1 if k == 0 else 0), 1.7), (u1 + (.1 if k == 4 else 0), 1.7)], (c, WHITE)[k % 2], .10); flat([(u0, .3), (u1, .3), (u1, 1.7), (u0, 1.7)], (c, WHITE)[k % 2], .09)
        flat([(x, 2.65), (x + .5, 2.9), (x, 3.1)], GOLD, .11)
    p.box((0, .20, zb + .14), (12, .40, .10), 'plaster', b=.02, tint=LEAF * .8)
    for s in (-1, 1): pole(p, (s * 6.1, -.2, zb), (s * 6.1, 5.5, zb), .16, 'plaster', 9, tint=RED); blob(p, (s * 6.1, 5.65, zb), (.28, .28, .28), GOLD, 9, n=5)
    p.box((0, 5.25, zb), (12.2, .28, .34), 'plaster', b=.06, tint=RED); garland(p, (-6, 5.05, zb + .5), (6, 5.05, zb + .5), 6, .5, .28)
    for s in (-1, 1): # lamps on three legs
        with p.at(s * 5.5, 0, -2.6, ry=-s * .7): [pole(p, (0, 1.5, 0), (cos(a) * .5, 0, sin(a) * .5), .045, 'plaster', 5, tint=INK * 1.6) for a in np.arange(3) * TAU / 3 + .5]; p.box((0, 1.9, 0), (.8, .8, .4), 'plaster', b=.12, tint=P4[2]); p.box((0, 1.9, .21), (.6, .6, .03), 'pane', b=0, tint=1.1)
CAMC = hue('#3b8fd0')
@part('photo', reach=.4)
def pt_cam(p): # the flying camera: middle in the origin, 1.1 wide; wings at (+-.55, .1, -.05), lid at (0, -.04, .30), looks to +z
    p.box((0, 0, 0), (1.10, .80, .50), 'plaster', b=.13, tint=CAMC, n=2); p.box((0, .0, 0), (1.12, .16, .52), 'plaster', b=.04, tint=WHITE); p.box((-.26, .46, 0), (.34, .16, .26), 'plaster', b=.05, tint=RED); blob(p, (.34, .44, 0), (.10, .08, .10), GOLD, 8, 'lamp', 4)
    with p.at(0, -.04, .24, rx=PI / 2): p.lathe([(0, .10), (.12, .10, 'plaster', {'tint': INK}), (.26, .07, 'plaster', {'tint': hue('#8a5530')}), (.31, .04, 'plaster', {'tint': WHITE}), (.33, .10, 'plaster', {'tint': GOLD}), (.38, .08, 'plaster', {'tint': GOLD}), (.40, -.04, 'plaster', {'tint': GOLD})], 24, 'plaster', b=0, soft=40, tint=1.)
    blob(p, (.08, .06, .35), (.05, .05, .015), WHITE, 7, n=4); [blob(p, (s * .46, -.22, .25), (.07, .045, .02), ROSE, 7, n=4) for s in (-1, 1)]
@part('photo', reach=.2)
def pt_cam_lid(p): # the shut eyelid: lay it at (0, -.04, .30) on the camera; y scale 0 .. 1 from its top edge (y .30) is a blink
    None
    with p.at(rx=PI / 2): p.lathe([(0, .13), (.18, .11), (.30, .05), (.315, 0)], 20, 'plaster', b=0, soft=80, tint=CAMC * 1.08)
    smile(p, .125, -.08, .20, INK, .02, .4)
def wing(p, s): [blob(p, (s * (.26 + i * .05), .16 - i * .15, 0), (.30 - i * .05, .10, .06), WHITE, 9, n=5) for i in range(3)]
@part('photo', reach=.2)
def pt_wing_r(p): wing(p, 1) # origin = where it sits on the camera; flap it round z
@part('photo', reach=.2)
def pt_wing_l(p): wing(p, -1)
@part('photo', reach=.2)
def pt_frame(p): # a picture frame, opening 3.2 x 2.0 with its middle in the origin; the game lays the real picture in it at z 0
    for s in (-1, 1): p.box((0, s * 1.12, 0), (3.68, .24, .16), 'plaster', b=.06, tint=GOLD); p.box((s * 1.72, 0, 0), (.24, 2.0, .16), 'plaster', b=.06, tint=GOLD); [blob(p, (s * 1.72, t * 1.12, .05), (.22, .22, .14), P4[(s + 1) + (t + 1) // 2], 10, n=5) for t in (-1, 1)]
    p.box((0, 0, -.06), (3.3, 2.1, .04), 'plaster', b=0, tint=BARK, faces='z'); star(p, 0, 1.30, .08, .26, GOLD)
def star(p, x, y, z, r, c): t = np.arange(10) * TAU / 10; p.put('plaster', [(x, y, z + .08)] + [(x + sin(a) * r * (1, .45)[k % 2], y + cos(a) * r * (1, .45)[k % 2], z) for k, a in enumerate(t)], [(0, 0, 1)] * 11, uv('plaster', [.12] + [.1 + .01 * k for k in range(10)], [.3] + [.1] * 10), BASE * c * np.ones((11, 3)), [[0, (k + 1) % 10 + 1, k + 1] for k in range(10)])
@part('photo', lo=False, reach=.1)
def pt_star(p): star(p, 0, 0, 0, .3, GOLD) # a flash or a prize, looks to +z

# ================================================================== 8: HOW MANY, a tea house and who runs past it
@part('count')
def pt_teahouse(p): # 14 wide; the way they run lies at z 0, from the left door (-5.6) to the right door (5.6); a low counter before it at z 1.5
    p.box((0, -.12, .2), (15.6, .24, 5.2), 'plank', b=.03, tint=MILK * .98, n=4); zb = -2.0
    with p.at(0, 0, zb): wallface(p, 14.6, 4.2, CREAM * 1.04, 0, 0, 12, 5)
    for x in (-7.2, -4.0, 0, 4.0, 7.2): pole(p, (x, 0, zb + .1), (x, 4.2, zb + .1), .17, 'plaster', 9, tint=RED)
    p.box((0, 4.75, zb), (14.6, 1.3, .2), 'plaster', b=0, tint=WINE); [blob(p, (x, 4.55, zb + .12), (.24, .24, .05), GOLD, 10, n=4) for x in np.linspace(-6, 6, 9)]
    p.box((0, 4.1, zb + .1), (14.8, .34, .4), 'plaster', b=.06, tint=RED); p.box((0, .3, zb + .06), (14.6, .6, .14), 'plaster', b=.02, tint=JADE * .9)
    ROOF = hue('#3f8f8a')
    p.skin(lambda a, b: (-8 + 16 * a, 5.6 - 1.25 * b ** .8 + .5 * np.abs(2 * a - 1) ** 6 * b, zb - .4 + b * 1.7), 14 if not p.lo else 8, 4, 'rows', lambda a, b: (b * .6, a * 5), tint=ROOF * 1.3, flip=True); p.box((0, 5.62, zb - .4), (16, .24, .34), 'plaster', b=.06, tint=ROOF * .8); [blob(p, (s * 8, 5.75, zb - .4), (.26, .26, .26), GOLD, 9, n=5) for s in (-1, 1)]
    for s in (-1, 1): # the two houses at the ends, each with a round door across the way
        with p.at(s * 6.6, 0, 0):
            for z in (-1.35, 1.35): p.box((0, 1.5, z), (1.5, 3.0, .5), 'plaster', b=.03, tint=CREAM * .98)
            p.box((0, 3.1, 0), (1.7, .9, 3.3), 'plaster', b=.05, tint=RED); p.box((0, 3.62, 0), (2.1, .2, 3.7), 'plaster', b=.06, tint=ROOF * 1.1); p.box((s * .55, 1.35, 0), (.10, 2.7, 2.3), 'plaster', b=0, tint=INK * .9)
            t = np.linspace(-.35, PI + .35, 9 if p.lo else 15); p.sweep([(-s * .74, 1.32 + sin(a) * 1.22, cos(a) * 1.22) for a in t], [(-.11, -.11), (.11, -.11), (.11, .11), (-.11, .11)], 'plaster', up=(1, 0, 0), soft=40, tint=GOLD)
            for i in range(4): slab(p, -s * .72, 2.45 - .02 * i, -.9 + i * .6, .04, .72, .52, (P4[0], WINE)[i % 2], 0) # a short curtain
    for x in (-2.0, 2.0): p.box((x, 2.3, zb + .06), (2.2, 1.5, .08), 'pane', b=0, faces='Z'); [p.box((x + d, 2.3, zb + .13), (.10, 1.6, .08), 'plaster', b=0, tint=RED) for d in (-1.1, -.37, .37, 1.1)]; [p.box((x, 2.3 + d, zb + .13), (2.3, .10, .08), 'plaster', b=0, tint=RED) for d in (-.75, 0, .75)]
    p.box((0, .12, 1.95), (10.4, .24, .5), 'plaster', b=.04, tint=JADE); p.box((0, .28, 1.95), (10.8, .10, .8), 'plank', b=.03, tint=HONEY * 1.15)
    for x, k in ((-4.4, 1), (4.5, 1.1), (3.7, .8)): # a pot of tea and cups
        with p.at(x, .33, 1.95, k=k): p.lathe([(0, .30), (.12, .28), (.24, .16), (.20, .02), (0, 0)], 12, 'plaster', b=0, soft=70, tint=P4[1]); blob(p, (0, .32, 0), (.05, .05, .05), GOLD, 6, n=4); pole(p, (.2, .14, 0), (.36, .26, 0), .035, 'plaster', 5, tint=P4[1])
    for x in (-3.6, -3.2, 2.9): blob(p, (x, .39, 1.95), (.10, .08, .10), WHITE, 8, n=4)
    garland(p, (-5.8, 3.9, zb + 1.5), (5.8, 3.9, zb + 1.5), 6, .3, .28)
def legs(p, L, c, r=.06): [pole(p, (x0, y0, z), (x1, y1, z), r, 'plaster', 6, tint=c) for x0, y0, x1, y1, z in L]
def runner(p, kind, b): # looks to +x, foot y 0, about .9 high; b: the second pose of running
    up = .07 if b else 0; k = -1 if b else 1
    with p.at(0, up, 0):
        if kind == 0: # chicken
            blob(p, (0, .50, 0), (.36, .32, .28), WHITE, 13, n=7); blob(p, (.26, .80, 0), (.18, .19, .17), WHITE, 11, n=6); [blob(p, (.26 + d, .99, 0), (.055, .07, .04), RED, 6, n=4) for d in (-.08, 0, .08)]; blob(p, (.46, .78, 0), (.10, .045, .06), hue('#ff9a2e'), 7, n=4); blob(p, (.42, .68, 0), (.04, .07, .035), RED, 6, n=4); [blob(p, (.37, .84, s * .13), (.03, .045, .025), INK, 6, n=4) for s in (-1, 1)]
            [blob(p, (-.36 - .03 * i, .62 + i * .09, 0), (.14, .09, .06), (CREAM, WHITE, CREAM)[i], 7, n=4) for i in range(3)]; [blob(p, (-.04, .54 + .08 * b, s * .28), (.20, .12, .06), CREAM, 8, n=4) for s in (-1, 1)]; legs(p, [(.02, .26, .02 + k * .20, .02, .11), (.02, .26, .02 - k * .22, .10, -.11)], hue('#ff9a2e'), .035)
        elif kind == 1: # cat
            c = hue('#f2a04a'); blob(p, (-.04, .44, 0), (.42, .23, .21), c, 13, n=7); blob(p, (.42, .66, 0), (.24, .22, .23), c, 12, n=7); blob(p, (.60, .59, 0), (.10, .08, .12), WHITE, 8, n=4); blob(p, (.69, .63, 0), (.03, .025, .035), ROSE, 6, n=4)
            for s in (-1, 1): horn(p, [(.40, .80, s * .12), (.40, .90, s * .15), (.40, .99, s * .17)], .09, .015, 'plaster', 5, 3, tint=c); blob(p, (.61, .71, s * .11), (.03, .045, .03), INK, 6, n=4)
            [p.box((x, .60, 0), (.06, .10, .24), 'plaster', b=.02, tint=c * .75) for x in (-.24, -.06, .12)]; horn(p, [(-.42, .50, 0), (-.68, .66 + .1 * b, 0), (-.70, .92, 0)], .06, .045, 'plaster', 6, 5, tint=c); legs(p, [(.24, .34, .24 + k * .22, .03, .12), (.24, .34, .24 - k * .16, .06, -.12), (-.28, .34, -.28 - k * .22, .03, .12), (-.28, .34, -.28 + k * .16, .06, -.12)], c, .06)
        else: # panda
            blob(p, (0, .46, 0), (.40, .34, .33), WHITE, 13, n=7); blob(p, (.34, .82, 0), (.29, .26, .29), WHITE, 13, n=7); blob(p, (.12, .52, 0), (.17, .33, .345), INK * 1.3, 12, n=6)
            for s in (-1, 1): blob(p, (.24, 1.05, s * .22), (.10, .10, .07), INK * 1.3, 8, n=4); blob(p, (.57, .84, s * .13), (.05, .09, .07), INK * 1.3, 7, n=4); blob(p, (.615, .85, s * .125), (.02, .03, .025), WHITE, 5, n=4)
            blob(p, (.63, .73, 0), (.035, .03, .05), INK, 6, n=4); legs(p, [(.14, .30, .14 + k * .24, .05, .16), (.14, .30, .14 - k * .16, .08, -.16), (-.22, .28, -.22 - k * .20, .05, .16), (-.22, .28, -.22 + k * .16, .08, -.16)], INK * 1.3, .095)
for _k, _n in enumerate(('chicken', 'cat', 'panda')):
    for _b in (0, 1):
        def _f(p, k=_k, b=_b): runner(p, k, b)
        _f.__name__ = f'pt_{_n}_{"ab"[_b]}'; part('count', reach=.3)(_f)

# ================================================================== 9: PEARL MAGNET, a round basin with four bowls
BOWL = [(cos(a) * 6.8, 0, sin(a) * 6.8) for a in (-PI * .75, -PI * .25, PI * .25, PI * .75)] # red, blue, yellow, green: back left, back right, front right, front left
@part('pearl')
def pt_basin(p): # floor r 8.4, y 0; edge r 9, .5 high at the back and sides alike; the four bowls are rings of .12 at BOWL, r 1.3 inside
    n = 32 if p.lo else 60; p.lathe([(0, 0), (2.0, 0, 'plaster', {'tint': hue('#a8e0ea')}), (2.15, 0, 'plaster', {'tint': WHITE}), (5.0, 0, 'plaster', {'tint': hue('#8fd3e2')}), (5.15, 0, 'plaster', {'tint': WHITE}), (8.2, 0, 'plaster', {'tint': hue('#78c4d8')}), (8.6, .16, 'plaster', {'tint': hue('#78c4d8')}), (8.8, .5, 'plaster', {'tint': CREAM}), (9.3, .5, 'plaster', {'tint': JADE}), (9.45, .3, 'plaster', {'tint': JADE}), (9.5, -.9, 'plaster', {'tint': CREAM})], n, 'plaster', b=0, soft=40, tint=1.)
    for (x, _, z), c in zip(BOWL, P4):
        with p.at(x, 0, z): p.lathe([(0, .015), (1.05, .015, 'plaster', {'tint': c * .8}), (1.3, .03, 'plaster', {'tint': c}), (1.34, .12, 'plaster', {'tint': c}), (1.5, .12, 'plaster', {'tint': GOLD}), (1.58, .0, 'plaster', {'tint': GOLD})], 28, 'plaster', b=0, soft=40, tint=1.)
    disc(p, 16, -.92, SAND * .95, n=28, r0=9.4)
    for i, (a, r, s, t) in enumerate(((-2.75, 12.2, 1.5, hue('#ff9a8a')), (-2.1, 12.8, 1.8, hue('#ffc2cf')), (-1.05, 12.6, 1.7, hue('#ff9a8a')), (-.42, 12.0, 1.4, hue('#c9a2e8')))): # corals
        for k in range(4): b = k * 1.6 + i; horn(p, [(cos(a) * r + cos(b) * .2, -.9, sin(a) * r + sin(b) * .2), (cos(a) * r + cos(b) * .5 * s, s * .5, sin(a) * r + sin(b) * .5 * s), (cos(a) * r + cos(b) * .6 * s, s * (.9 + .25 * k), sin(a) * r + sin(b) * .5 * s)], .30, .20, 'plaster', 6, 4, tint=t); blob(p, (cos(a) * r + cos(b) * .6 * s, s * (.9 + .25 * k), sin(a) * r + sin(b) * .5 * s), (.24, .24, .24), t * 1.1, 7, n=4)
    with p.at(0, -.4, -12.0): # a great shell stands open behind it, a lantern pearl in it
        for d, rx in ((-1, -1.15), (1, -.05)):
            with p.at(0, .3, 0, rx=rx if d < 0 else 0): p.skin(lambda a, b: ((a - .5) * 2 * np.sin(PI * (.5 * b ** .7)) * 3.3 * 1.0, .20 * np.sin(PI * b) + .10 * np.cos((a - .5) * PI * 14) * b + (0 if d > 0 else 0), (.1 + 2.9 * b * np.cos((a - .5) * 1.9)) ), 28 if not p.lo else 14, 5, 'plaster', lambda a, b: (a * .6, b * .8), tint=hue('#ffb9c9') if d < 0 else hue('#ffd6dd'), both=True)
        blob(p, (0, 1.1, 1.3), (.85, .85, .85), WHITE, 16, 'lamp', 8)
@part('pearl', reach=.5)
def pt_magnet(p): # you sit on it: 1.6 across, foot y 0, seat at y .52; it pulls to +z
    t = np.linspace(PI, TAU, 7 if p.lo else 12); L = [(-.52, .30, .72), (-.52, .30, .30)] + [(.52 * cos(a), .30, .10 + .52 * sin(a)) for a in t] + [(.52, .30, .30), (.52, .30, .72)]
    p.sweep(L, [(.26 * cos(a), .24 * sin(a)) for a in np.arange(9) * TAU / 9], 'plaster', up=(0, 1, 0), soft=80, tint=JADE)
    for s in (-1, 1): p.box((s * .52, .30, .78), (.54, .50, .30), 'plaster', b=.07, tint=WHITE)
    p.lathe([(0, .56), (.30, .55), (.38, .48), (.34, .30)], 16, 'plaster', b=0, soft=60, tint=RED); hoop(p, .37, .49, .025, .025, GOLD, n=16); p.box((0, .16, .0), (.8, .12, .5), 'plaster', b=.04, tint=JADE * .8)
@part('pearl', reach=.2)
def pt_pearl(p): blob(p, (0, 0, 0), (.3, .3, .3), WHITE, 14, n=8); blob(p, (-.10, .17, .19), (.07, .05, .04), WHITE * 1.2, 7, 'lamp', 4) # r .3, middle in the origin
@part('pearl', reach=.2)
def pt_pearl_gold(p): blob(p, (0, 0, 0), (.45, .45, .45), GOLD * 1.08, 16, n=9); blob(p, (-.15, .26, .28), (.10, .07, .06), WHITE * 1.2, 7, 'lamp', 4); star(p, 0, 0, .42, .20, WHITE)

# ================================================================== 10: NIAN RIDE, a ring of straw and a round beast that rolls
@part('ride')
def pt_arena(p): # sand r 8, y 0; bales of straw 1 high round it (r 8.0 .. 9.0), the three before the camera only .45
    p.lathe([(0, 0), (1.2, 0, 'plaster', {'tint': RED}), (1.32, 0, 'plaster', {'tint': CREAM}), (4.4, 0, 'plaster', {'tint': SAND}), (4.55, 0, 'plaster', {'tint': HONEY * 1.1}), (9.6, 0, 'plaster', {'tint': SAND * .97}), (15, -.1, 'plaster', {'tint': LEAF})], 48, 'plaster', b=0, tint=1.)
    n = 20
    for i in range(n):
        a = (i + .5) * TAU / n; h = .45 if sin(a) > .86 else 1.0
        with out(p, a, 8.5): p.box((0, h / 2, 0), (2.42, h, 1.0), 'plaster', b=.12, tint=STRAW * (.96, 1.04, 1.0)[i % 3]); [p.box((x, h / 2, 0), (.10, h + .03, 1.03), 'plaster', b=.02, tint=P4[i % 4]) for x in (-.62, .62)]
    for i in range(9): # flags on poles round the back
        a = PI + (i + .5) * PI / 9; x, z = cos(a) * 9.9, sin(a) * 9.9; pole(p, (x, 0, z), (x, 4.4, z), .09, 'plaster', 6, tint=RED); blob(p, (x, 4.5, z), (.17, .17, .17), GOLD, 7, n=4); c = P4[i % 4]; p.skin(lambda u, v: (x + .08 + u * 1.3, 4.25 - v * .85 * (1 - .75 * u) - .3 * u, z + .10 * np.sin(u * 5)), 5, 1, 'plaster', lambda u, v: (u * .2, v * .2), tint=c, both=True)
    for i, (a, t) in enumerate(((-2.6, FURD), (-2.2, P4[1]), (-1.75, P4[0]), (-1.35, P4[3]), (-.95, P4[2]), (-.5, P4[1]))): # round buns look on from behind the straw
        bun(p, cos(a) * 11.2, sin(a) * 11.2, 1.0, y=.35, ry=-PI / 2 - a, tint=(MILK, ROSE * 1.12)[i % 2]); 
        with p.at(cos(a) * 11.2, 0, sin(a) * 11.2): p.lathe([(0, .4), (1.0, .4), (1.05, 0)], 14, 'plaster', b=.02, tint=t)
@part('ride', reach=.6)
def pt_roll_ball(p): # the round body: r 1.1, middle in the origin (1.1 above the sand); it rolls
    blob(p, (0, 0, 0), (1.1, 1.1, 1.1), FUR, 24 if not p.lo else 16, n=14)
    for x in (-.62, 0, .62): r = math.sqrt(1.1 ** 2 - x * x) + .02; p.sweep([(x, r * cos(a), r * sin(a)) for a in np.arange(14 if p.lo else 26) * TAU / (14 if p.lo else 26)], [(-.10, -.05), (.10, -.05), (.10, .05), (-.10, .05)], 'plaster', up=(1, 0, 0), closed=True, soft=60, tint=(MANE, GOLD, MANE)[int(x > -.3) + int(x > .3)])
    for s in (-1, 1): blob(p, (s * 1.06, 0, 0), (.14, .34, .34), CREAM, 12, n=5)
@part('ride', reach=.6)
def pt_roll_head(p): # its face, ears and horns: same origin as the ball, does not roll; looks to +z
    with p.at(0, .12, .86, k=.98): nianhead2(p)
def nianhead2(p):
    blob(p, (0, .0, .16), (.70, .56, .44), FUR * 1.08, 16, n=8); blob(p, (0, -.20, .46), (.46, .27, .24), CREAM, 13, n=6); blob(p, (0, -.02, .66), (.15, .10, .09), INK, 9, n=4); smile(p, .69, -.24, .16, INK, .025)
    for i in range(9): a = (i - 4) * .42; bush(p, sin(a) * .74, .04 + cos(a) * .62, -.06, .27, (MANE, GOLD, MANE * 1.08)[i % 3], 60 + i, 70)
    for s in (-1, 1): blob(p, (s * .30, .16, .52), (.17, .18, .10), WHITE, 11, n=6); blob(p, (s * .28, .15, .60), (.09, .11, .05), INK, 8, n=5); blob(p, (s * .30, .19, .645), (.03, .03, .015), WHITE, 5, n=4); blob(p, (s * .50, -.10, .46), (.12, .08, .06), ROSE, 7, n=4); horn(p, [(s * .30, .48, .10), (s * .50, .78, .10), (s * .46, 1.06, .18)], .15, .03, 'plaster', 8, 6, tint=GOLD); horn(p, [(s * .62, .28, .0), (s * .95, .30, -.08), (s * 1.12, .10, -.08)], .19, .05, 'plaster', 7, 5, flat=.5, tint=FURD)
@part('ride', reach=.4)
def pt_saddle(p): # on top of the ball: same origin, the seat at y 1.22, a knob to hold before it
    p.skin(lambda a, b: ((a - .5) * 1.5 * 1.0, 1.0 * np.sqrt(np.clip(1.30 - ((a - .5) * 1.5) ** 2 - ((b - .5) * .95) ** 2, .05, 9)) + .03, (b - .5) * .95), 8, 5, 'plaster', lambda a, b: (a * .3, b * .2), tint=RED, flip=False, both=True)
    blob(p, (0, 1.17, -.05), (.36, .11, .34), WINE, 13, n=6); blob(p, (0, 1.30, -.42), (.34, .16, .10), WINE, 11, n=5); pole(p, (0, 1.12, .36), (0, 1.42, .42), .055, 'plaster', 7, tint=GOLD); blob(p, (0, 1.46, .43), (.10, .10, .10), GOLD, 8, n=5)
    for s in (-1, 1): [blob(p, (s * .77, .74, z), (.07, .07, .07), GOLD, 7, n=4) for z in (-.36, 0, .36)]
@part('ride', reach=.4)
def pt_roll_tail(p): bush(p, 0, 0, -.25, .32, MANE, 81, 120); pole(p, (0, 0, .1), (0, 0, -.15), .10, 'plaster', 6, tint=FURD) # origin = (0, .3, -1.05) from the ball's middle; wag it round y

# ================================================================== 11: LANTERN NIGHT, a garden with forty lanterns
HEDGE = [(-6.6, -3.6, 3.4, .9), (6.6, -3.6, 3.4, .9), (-6.6, 3.4, 3.4, .9), (6.6, 3.4, 3.4, .9), (-3.4, -1.0, .9, 3.0), (3.4, 1.0, .9, 3.0), (0, -4.4, 3.2, .9), (0, 4.4, 3.2, .9), (-8.0, 0, .9, 2.4), (8.0, 0, .9, 2.4)] # x, z, width, depth: solid, .9 high
POST = [(-9.2, -6.2), (-7.0, -6.2), (-4.8, -6.2), (-2.4, -6.2), (0, -6.2), (2.4, -6.2), (4.8, -6.2), (7.0, -6.2), (9.2, -6.2), (-9.2, -4.0), (9.2, -4.0), (-9.2, -1.8), (9.2, -1.8), (-9.2, 1.8), (9.2, 1.8), (-9.2, 4.0), (9.2, 4.0), (-9.2, 6.2), (-7.0, 6.2), (-4.8, 6.2), (-2.4, 6.2), (0, 6.2), (2.4, 6.2), (4.8, 6.2), (7.0, 6.2), (9.2, 6.2),
        (-6.4, -1.4), (-6.2, 1.2), (6.4, 1.4), (6.2, -1.2), (-3.8, -3.6), (3.8, 3.6), (-3.8, 2.4), (3.8, -2.4), (-1.9, -2.6), (1.9, 2.6), (-1.9, 2.6), (1.9, -2.6), (-4.9, .2), (4.9, -.2)]
@part('night')
def pt_garden(p): # grass 20 x 14, y 0; paths of sand; the hearth in the middle, r 1.1; hedges at HEDGE, lanterns (pt_post_off / pt_post_on) at POST
    p.skin(lambda a, b: ((a - .5) * 20.6, 0 * a, (b - .5) * 14.6), 12, 12, 'mossy', lambda a, b: (a * 4, .03 + .94 * np.abs((b * 12 + 1) % 2 - 1)), tint=V3(.72, 1.12, .60), flip=False, both=True)
    p.lathe([(0, .012), (2.3, .012), (2.4, 0)], 36, 'plaster', b=0, tint=SAND * .9)
    for k in range(6):
        for i in range(4): a = k * TAU / 6 + .52; r = 2.9 + i * .95; blob(p, (cos(a) * r * 1.25, .0, sin(a) * r * .85), (.34, .05, .28), MILK * .8, 8, n=4)
    p.lathe([(.72, .34), (.80, .42), (1.08, .40), (1.16, 0)], 20, 'stone', b=0, soft=40, tint=1.05); p.lathe([(0, .10), (.74, .16), (.74, .36)], 16, 'plaster', b=0, tint=INK * 1.5); [pole(p, (cos(a) * .55, .16, sin(a) * .55), (-cos(a) * .2, .5, -sin(a) * .2), .09, 'plaster', 6, tint=BARK) for a in np.arange(5) * TAU / 5]
    for i, (x, z, w, d) in enumerate(HEDGE):
        n = max(2, int(max(w, d) / .62)); p.box((x, .36, z), (w - .1, .72, d - .1), 'plaster', b=.16, tint=MOSS * .92)
        for k in range(n): t = (k + .5) / n - .5; bush(p, x + (t * w if w > d else 0), .58, z + (t * d if d > w else 0), .40, MOSS * (1.05, .95, 1.0)[k % 3], 90 + i * 5 + k, 130)
        blob(p, (x + .2, .98, z + .28), (.09, .07, .09), (ROSE, GOLD, MILK)[i % 3], 6, n=4)
    for s in (-1, 1): p.box((s * 10.2, .22, 0), (.26, .44, 14.8), 'plaster', b=.05, tint=CREAM * .9); p.box((s * 10.2, .48, 0), (.42, .12, 15.0), 'plaster', b=.04, tint=RED)
    p.box((0, .7, -7.3), (20.8, 1.4, .3), 'plaster', b=.05, tint=CREAM * .9); p.box((0, 1.46, -7.3), (21.2, .18, .7), 'plaster', b=.06, tint=hue('#3f8f8a')); p.box((0, .12, 7.3), (20.8, .24, .26), 'plaster', b=.05, tint=RED)
    for x in (-8.2, -5, 5, 8.2): pole(p, (x, 1.4, -8.6), (x + .2, 3.2, -8.6), .16, 'plaster', 6, tint=BARK); bush(p, x, 3.7, -8.6, 1.25, (ROSE, MOSS * 1.1)[int(x) % 2], int(x + 20), 140)
def post(p, on):
    p.lathe([(.07, .52), (.09, 0)], 7, 'plaster', b=0, tint=RED); p.box((0, .54, 0), (.34, .05, .34), 'plaster', b=.01, tint=WINE)
    with p.at(0, .78, 0): p.lathe([(.12, .20), (.22, .12), (.25, 0), (.22, -.12), (.12, -.20)], 10, 'lamp' if on else 'plaster', b=0, soft=80, tint=V3(1.15, .98, .62) if on else hue('#6b6f8c')); [p.lathe([(0, s * .21 + .03), (.14, s * .21 + .03), (.14, s * .21 - .03), (0, s * .21 - .03)], 8, 'plaster', b=0, tint=GOLD if on else hue('#8a7a5a')) for s in (-1, 1)]
@part('night', reach=.3)
def pt_post_off(p): post(p, False) # foot y 0, 1.0 high, r .25
@part('night', reach=.3)
def pt_post_on(p): post(p, True)
def flame(p, k):
    with p.at(k=k):
        for r, h, c, z in ((.42, 1.0, hue('#ff6a1f'), 0), (.27, .68, hue('#ffc13a'), .12), (.13, .38, WHITE, .22)): p.lathe([(0, h), (r * .30, h * .72), (r * .82, h * .38), (r, h * .18), (r * .5, 0)], 10, 'lamp', b=0, soft=80, tint=c * .85) if not z else blob(p, (0, h * .42, z), (r, h * .42, .16), c * .95, 9, 'lamp', 5)
@part('night', reach=.1)
def pt_fire(p): flame(p, 1.0) # the fire of the hearth, foot y 0: put it at y .30; 1 m high, let its y scale dance
@part('night', reach=.2)
def pt_torch(p): # in the hand: origin = where you hold it; the flame's foot at y .42 (pt_fire at scale .42 there)
    pole(p, (0, -.22, 0), (0, .34, 0), .045, 'plaster', 7, tint=BARK); p.lathe([(0, .44), (.11, .44), (.07, .28), (0, .28)], 9, 'plaster', b=0, tint=GOLD); p.lathe([(.055, .06), (.055, -.06)], 7, 'plaster', b=0, tint=RED)

# ================================================================== 12: TILE STEP, sixteen great tiles
GRID = [((i % 4 - 1.5) * 2.6, -.17, (i // 4 - 1.5) * 2.6) for i in range(16)]
@part('tiles', reach=.5)
def pt_tile(p): p.box((0, .05, 0), (2.5, .24, 2.5), 'plaster', b=.10, tint=WHITE, n=2); p.box((0, -.11, 0), (2.5, .12, 2.5), 'plaster', b=.05, tint=JADE) # the bare tile, .34 thick, middle in the origin (put it at y -.17: then you walk on y 0); lay a suit on each face
def suit(p, k): # on the face y .17, upright for the camera on +z
    with p.at(0, .172, 0, rx=-PI / 2):
        z = .012
        if k == 0: # a little dragon, curled up
            for a in np.arange(11) * .42 - 2.1: blob(p, (sin(a) * .62, cos(a) * .58 - .06, .010), (.20, .20, .012), (GOLD, hue('#ff8a3a'))[int(round(a / .42)) % 2], 9, n=4) # mane
            for s in (-1, 1): p.sweep([(s * .24, .30, .02), (s * .40, .62, .02), (s * .30, .92, .02)], [(-.08, -.01), (.08, -.01), (.08, .015), (-.08, .015)], 'plaster', up=(0, 0, 1), scale=np.array([1.2, .9, .3]), soft=60, tint=GOLD * .9); p.sweep([(s * .34, -.36, .05), (s * .66, -.44, .05), (s * .88, -.26, .05), (s * .98, -.40, .05)], [(-.035, -.01), (.035, -.01), (.035, .012), (-.035, .012)], 'plaster', up=(0, 0, 1), soft=60, tint=P4[0] * .8) # horns, whiskers
            blob(p, (0, -.02, .025), (.55, .52, .022), P4[0] * 1.05, 18, n=4); blob(p, (0, -.32, .046), (.42, .24, .014), CREAM, 14, n=4)
            for s in (-1, 1): blob(p, (s * .23, .13, .046), (.13, .16, .014), WHITE, 10, n=4); blob(p, (s * .21, .11, .060), (.065, .09, .008), INK, 8, n=4); blob(p, (s * .12, -.24, .060), (.04, .035, .006), INK, 6, n=4)
            smile(p, .062, -.38, .17, INK, .02)
        elif k == 1: # lotus
            for a in (-1.25, -.62, 0, .62, 1.25): blob(p, (sin(a) * .52, cos(a) * .52 - .15, .02), (.19 + .10 * abs(sin(a)), .30 - .05 * abs(sin(a)), .022), ROSE * (1.05 if abs(a) > .9 else .92 if abs(a) > .3 else 1.12), 10, n=4)
            blob(p, (0, -.10, .045), (.24, .17, .015), GOLD, 10, n=4); blob(p, (0, -.52, .015), (.85, .13, .015), LEAF * .9, 12, n=4)
        elif k == 2: # bamboo
            for x, h in ((-.46, .62), (0, .85), (.46, .70)):
                for i in range(3): p.box((x, -.72 + h * (.33 + i * .62), z), (.20, h * .56, .04), 'plaster', b=.02, tint=(LEAF, MOSS * 1.2)[i % 2])
                blob(p, (x + .17, -.72 + h * 1.35, .03), (.17, .07, .015), LEAF * 1.15, 8, n=4)
        else: # moon
            t = np.linspace(-2.35, 2.35, 10 if p.lo else 18); p.sweep([(-.05 + .62 * cos(PI + a), .62 * sin(PI + a), z) for a in t], [(-.19, -.01), (.19, -.01), (.19, .02), (-.19, .02)], 'plaster', up=(0, 0, 1), scale=.25 + .95 * np.cos(t / 2.35 * PI / 2) ** .8, soft=60, tint=P4[1])
            for x, y, r in ((.30, .10, .24), (.55, -.42, .14), (.52, .55, .12)):
                a = np.arange(10) * TAU / 10; p.put('plaster', [(x, y, .03)] + [(x + sin(q) * r * (1, .42)[i % 2], y + cos(q) * r * (1, .42)[i % 2], .02) for i, q in enumerate(a)], [(0, 0, 1)] * 11, uv('plaster', [.12] + [.1 + .01 * i for i in range(10)], [.3] + [.1] * 10), BASE * GOLD * np.ones((11, 3)), [[0, (i + 1) % 10 + 1, i + 1] for i in range(10)])
for _i, _n in enumerate(('dragon', 'lotus', 'bamboo', 'moon')): # for the under side turn it half round x
    def _f(p, k=_i): suit(p, k)
    _f.__name__ = f'pt_suit_{_n}'; part('tiles', reach=.1)(_f)
@part('tiles')
def pt_table(p): # a frame of red wood round the tiles (inside 10.6 square), clouds and great cushions far below to fall on, two racks of tiles and a tea pot behind
    for s in (-1, 1): p.box((s * 5.62, -.10, 0), (.62, .55, 11.86), 'plaster', b=.10, tint=RED); p.box((0, -.10, s * 5.62), (10.62, .55, .62), 'plaster', b=.10, tint=RED); [blob(p, (s * 5.62, .22, q * 5.62), (.34, .22, .34), GOLD, 12, n=5) for q in (-1, 1)]; [pole(p, (s * 5.3, -.3, q * 5.3), (s * 5.3, -6, q * 5.3), .34, 'plaster', 8, tint=WINE) for q in (-1, 1)]
    for i, (x, z, c) in enumerate(((-3.2, -3.2, P4[1]), (3.2, -3.0, P4[2]), (0, 0, P4[0]), (-3.2, 3.0, P4[3]), (3.2, 3.2, ROSE))): # cushions
        with p.at(x, -6.0, z, ry=i * .5): soft(p, lambda X: smax(ball(X, (0, 0, 0), (2.4, .95, 2.4)), np.maximum(np.abs(X[..., 0]), np.abs(X[..., 2])) - 1.85, .5), (-2.5, -1.1, -2.5), (2.5, 1.1, 2.5), .24, 220, c); blob(p, (0, .86, 0), (.22, .10, .22), GOLD, 8, n=4)
    for i in range(6): a = i * TAU / 6 + .3; cloudlump(p, cos(a) * 9.4, -6.4, sin(a) * 9.4, 3.2, 50 + i, WHITE, 190)
    for x, n in ((-4.2, 4), (2.2, 3)): # tiles that stand and look on
        for i in range(n):
            with p.at(x + i * 1.05, .18, -7.0): p.box((0, .72, 0), (.95, 1.42, .34), 'plaster', b=.10, tint=WHITE); p.box((0, .72, -.2), (.95, 1.42, .16), 'plaster', b=.06, tint=JADE); face(p, .85, .19, .8)
        p.box((x + (n - 1) * .525, .02, -7.0), (n * 1.05 + .4, .34, 1.2), 'plaster', b=.08, tint=BARK); [pole(p, (x + (n - 1) * .525 + s * .9, 0, -7), (x + (n - 1) * .525 + s * .9, -6, -7), .2, 'plaster', 6, tint=WINE) for s in (-1, 1)]
if __name__ == '__main__':
    A = sys.argv[1:]; fast = ['--fast'] if '--fast' in A else []; A = [a for a in A if a != '--fast']; os.makedirs(A[0], exist_ok=True)
    for g in A[1:] or GAMES: print('----', g); make([os.path.join(A[0], f'party_{g}.pack'), '--only', ','.join(GAMES[g]), *fast])
