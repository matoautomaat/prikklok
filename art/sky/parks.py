"""ECHO ISLES - the small park of every land (docs/plans/wishes-29-12.md, 28 and 29), for web/sky/echo/discover.js: stone tables under trees, and our own chess pieces.

    python parks.py web/sky/assets/discover [--fast]            (python with bpy; writes park.pack)
The whole park is one piece (d_park, d_park_lo, d_park_far), so it costs a drawing for each material and no more. Its front (the path) is +z. The measures belong to PARK in web/sky/kit.js: change both.
Stone and leaves take the colour of the land. The chess pieces (ch_p ... ch_k) have no picture: the game paints them and puts a whole board into one drawing (echo/tables/board3d.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import discover as D
from discover import *
PIECES.clear(); D.FAR.clear()
AWAY = [False]                                                                  # the far copy is being made: what is a few dots there is left out
TREES = [(-5.5, 1.5, 1.0, 3), (5.6, 1.0, .92, 5), (-1.9, -6.3, 1.12, 8), (3.6, -5.6, .86, 11)]
DUO = [(-2.35, .55), (2.35, .55)]; ROUND = (0, -2.95)
FLOWER = (col(1, .52, .60), col(1, .82, .40), col(.98, .96, .90), col(.70, .62, 1))

def tree(p, x, z, k, seed):
    r = np.random.default_rng(seed); a = r.uniform(0, TAU); q = V3(math.sin(a), 0, math.cos(a)); H = 3.0 * k
    X = curve([(x, -.5, z), (x + q[0] * .10, .7 * k, z + q[2] * .10), (x - q[0] * .12, 1.7 * k, z - q[2] * .12), (x + q[0] * .15, H, z + q[2] * .15)], 5 if p.lo else 8)
    limb(p, X, np.interp(np.linspace(0, 1, len(X)), [0, .18, .6, 1], [.36 * k, .21 * k, .16 * k, .09 * k]), 6 if p.lo else 8, 'bark', lambda t, b: 1 + .12 * np.cos(3 * b + 5 * t), .8, .35, 1.1)
    B = []
    for i in range(3):
        b = a + .8 + i * TAU / 3; e = X[-1] + V3(math.sin(b) * 1.05 * k, (.35 + .2 * (i % 2)) * k, math.cos(b) * 1.05 * k); s = X[len(X) * 3 // 5]
        if not p.lo: bough(p, [s, (s + e) / 2 + V3(0, -.05, 0), e], .085 * k, .035 * k, 4, 5)
        B.append((e, (1.15 * k, .78 * k, 1.1 * k)))
    B.append((X[-1] + V3(0, .95 * k, 0), (1.15 * k, .85 * k, 1.15 * k))); leaves(p, B, 27, .62, (.95, 1.0, .9), seed, dark=.72, core=.36)

def stool(p, x, z, tint, a=0.):
    with p.at(x, 0, z, ry=a):
        if AWAY[0]: return p.lathe([(0, .47), (.22, .45), (.19, .24), (.25, 0)], 9, 'plaster', b=0, tint=tint)
        p.lathe([(0, .435), (.215, .435), (.245, .40), (.175, .24), (.255, .06), (.265, -.25)], 11, 'plaster', b=0, soft=50, tint=1.0); p.lathe([(0, .478), (.15, .474), (.205, .452), (.205, .436)], 12, 'silk', b=0, soft=80, tint=tint)

def foot(p, x, z, r, top, kind_=True):
    """the leg of a table: a shell-backed lion in stone holds it up, four paws and a curled mane, seen from every side"""
    with p.at(x, 0, z):
        p.lathe([(r * .62, top), (r * .50, top - .10), (r * .34, top - .24), (r * .32, .30), (r * .44, .20), (r * .66, .12), (r * .70, -.25)], 12, 'stone', b=.015, soft=50)
        if not p.lo:
            for i in range(4 if kind_ else 0): b = i / 4 * TAU + PI / 4; rock(p, math.sin(b) * r * .60, .09, math.cos(b) * r * .60, .10, .09, .13, 3 + i, 'stone', 1, 5, .8, 1.02, b)

def floor(p, x, z, r):
    with p.at(x, 0, z):
        p.lathe([(0, .05), (r - .24, .05), (r - .06, .05, 'plaster'), (r, .02, 'plaster'), (r + .02, -.5)] if not p.lo else [(0, .05), (r, .04), (r + .02, -.5)], 24, 'stone', b=.01, tint=1.12)
def table(p, x, z, kind):
    floor(p, x, z, 1.72); foot(p, x, z, .52, .70)
    with p.at(x, 0, z):
        p.box((0, .745, 0), (1.06, .09, 1.06), 'stone', b=.022, n=(3, 1, 3), wear=.35, tint=1.02); p.box((0, .7935, 0), (.84, .012, .84), 'plaster', b=.004, tint=(1.0, .93, .80), faces='xXYzZ')
        if kind == 'chess' and not AWAY[0]:                                                 # sixty-four squares of .09 m: a1 lies to the left of who sits at -x
            P, N, C, T = [], [], [], []
            for i in range(8):
                for j in range(8):
                    a, b = (i - 4) * .09, (j - 4) * .09; n = len(P); P += [(a, .8005, b), (a + .09, .8005, b), (a + .09, .8005, b + .09), (a, .8005, b + .09)]; N += [(0, 1, 0)] * 4; C += [(.97, .90, .74) if (i + j) % 2 else (.30, .50, .47)] * 4; T += [[n, n + 2, n + 1], [n, n + 3, n + 2]]
            P = np.array(P); p.put('plaster', P, N, uv('plaster', P[:, 0] * .4, .5 + P[:, 2] * .4), np.array(C), T)
        elif not p.lo:
            for k, r in enumerate((.30, .17)): p.lathe([(r, .8035), (r - .03, .8035)], 24, 'plaster', b=0, tint=(.36, .56, .54) if k else (.86, .62, .42))
    for s, t in ((-1, TEAL), (1, ROSE)): stool(p, x + s * .98, z, t)

def bench(p, x, z, a):
    with p.at(x, 0, z, ry=a):
        if AWAY[0]: p.box((0, .24, 0), (1.84, .48, .5), 'plank', b=0); return p.box((0, .7, -.24), (1.84, .32, .05), 'plank', b=0)
        for s in (-1, 1): p.box((s * .70, .18, 0), (.20, .50, .46), 'stone', b=.02, taper=(1.25, 1.1)); p.box((s * .70, .62, -.20), (.10, .46, .09), 'wood', b=.01)
        for i in range(3): p.box((0, .455, -.16 + i * .165), (1.84, .055, .145), 'plank', b=.012, grain=0, n=1)
        for i in range(2): p.box((0, .68 + i * .155, -.235 - i * .025), (1.84, .115, .04), 'plank', b=.01, grain=0)

def light(p, x, z):
    with p.at(x, 0, z):
        p.lathe([(.11, .34), (.20, .20), (.26, .05), (.27, -.4)], 12, 'stone', b=.012); p.lathe([(.045, 2.42), (.06, .3)], 8, 'wood', b=0); pipe(p, curve([(0, 2.36, 0), (.10, 2.56, 0), (.34, 2.58, 0), (.46, 2.47, 0)], 5 if p.lo else 8), .030, 'wood', 5); lantern(p, .44, 2.48, 0, .19, .38, 12, not p.lo)

def bed(p, a, r, w, seed):
    """a low ring of stones with flowers in it"""
    q = np.random.default_rng(seed); n = 3 if p.lo else 6; c = polar(a, r)
    with p.at(c[0], 0, c[2], ry=a):
        for i in range(n): u = (i + .5) / n * 2 - 1; rock(p, u * w, .03, -.42 - .12 * (1 - u * u), w / n * 1.15, .13, .16, seed + i, 'stone', 1, 6, .7, q.uniform(.9, 1.05), u)
        pad(p, 0, .0, .0, w * 1.02, .46, .13, seed, tint=.9)
        for i in range(5 if AWAY[0] else 9 if p.lo else 16):
            u, v = q.uniform(-.88, .88) * w, q.uniform(-.30, .34); h = .16 + q.uniform(0, .16); t = FLOWER[(i * 7 + seed) % 4]; s = .050 * (1.5 if p.lo else 1) * q.uniform(.9, 1.25)
            if not p.lo: p.box((u, h / 2 + .04, v), (.014, h, .002), 'moss', b=0, tint=(.6, .95, .5), faces='zZ')
            p.lathe([(0, h + .060), (s * 1.2, h + .045), (0, h + .01)], 7, 'silk', b=0, soft=60, tint=t)
            if not p.lo: p.lathe([(0, h + .075), (s * .4, h + .060)], 5, 'silk', b=0, tint=HONEY)

@far
@piece(**{**O, 'reach': .8})
def d_park(p):
    table(p, *DUO[0], 'chess'); table(p, *DUO[1], 'four'); floor(p, *ROUND, 2.25); foot(p, *ROUND, .80, .70)
    with p.at(ROUND[0], 0, ROUND[1]): p.lathe([(0, .79, 'plaster'), (.62, .79, 'plaster'), (.66, .785), (.90, .785), (.96, .755), (.93, .70), (.5, .68)], 32, 'stone', b=.015, tint=1.02)
    for i in range(5): a = i / 5 * TAU; q = polar(a, 1.55); stool(p, ROUND[0] + q[0], ROUND[1] + q[2], (TEAL, HONEY, VIOLET, MINT, ROSE)[i], a)
    r = np.random.default_rng(4)
    for i in range(0, 9, 3 if AWAY[0] else 1): u = i / 8; x = .5 * math.sin(u * 4.4) * u; z = .95 + u * 6.2; rock(p, x + r.uniform(-.06, .06), -.035, z, .56 * r.uniform(.9, 1.12), .09, .36, 70 + i, 'stone', 1, 6, .5, r.uniform(.92, 1.04), r.uniform(-.25, .25))
    for s in (-1, 1): bench(p, s * 5.0, -2.5, -s * 1.15); light(p, s * 1.55, 4.9)
    for i, (a, w) in enumerate(((.66, 1.15), (-.66, 1.15), (1.96, .95), (-2.0, .95), (2.82, .9))): bed(p, a, 6.25, w, 5 + i * 9)
    for t in TREES: tree(p, *t)

@piece(ground=0, remap=ALL, reach=.5)
def d_pebble(p):                                                            # Pebble, a small stone lion with the shell of a turtle: he plays when nobody else is there. Looks to +z
    with p.at(0, 0, 0, k=1.42): pebble(p)
def pebble(p):
    st = dict(tile='stone', sub=2, cuts=5, soft=.9); rock(p, 0, .17, -.02, .17, .19, .16, 2, **st); rock(p, 0, .20, -.10, .175, .18, .11, 7, tile='mossy', sub=2, cuts=8, soft=.6, tint=.85)
    rock(p, 0, .47, .03, .135, .125, .125, 4, **st, tint=1.08); rock(p, 0, .435, .135, .068, .050, .052, 5, tile='plaster', sub=1, cuts=4, soft=.95, tint=1.05); p.box((0, .470, .185), (.036, .020, .016), 'stone', b=.006, tint=.35)
    for i in range(11): a = i / 11 * TAU; rock(p, math.sin(a) * .150, .475 + math.cos(a) * .145, .005, .050, .050, .055, 30 + i, 'plaster', 1, 4, .9, (1.0, .84, .62), a)
    for s in (-1, 1):
        rock(p, s * .10, .605, .0, .038, .045, .03, 50, 'stone', 1, 4, .9); rock(p, s * .105, .12, .125, .050, .13, .055, 52, 'stone', 1, 4, .9, 1.05); rock(p, s * .11, .025, .17, .060, .038, .065, 54, 'plaster', 1, 4, .9)
        with p.at(s * .052, .497, .142, rx=PI / 2): p.lathe([(0, .012), (.019, .008), (.022, -.01)], 8, 'plaster', b=0, tint=(.10, .16, .18)); p.lathe([(0, .0155), (.006, .013)], 5, 'paper', b=0)
    limb(p, curve([(0, .10, -.18), (0, .16, -.27), (.03, .28, -.28)], 6), np.linspace(.03, .022, 6), 6, 'stone', None, .8, 0., 1.); rock(p, .03, .31, -.28, .05, .055, .05, 60, 'plaster', 1, 4, .9, (1.0, .84, .62))

# ------------------------------------------------------------------ the chess set: a square is .09 m. Each has the outline everybody knows, and one thing of ours
S = dict(remap=ALL, reach=.05, dark=.8)
def base(p, r, h): p.lathe([(r * .74, h), (r * .80, h * .62), (r, h * .42), (r, 0), (0, 0)], 14, 'plaster', b=0, soft=40)
def turned(p, prof, n=14): p.lathe(prof, n, 'plaster', b=0, soft=44)
@piece(**S)
def ch_p(p): base(p, .029, .022); turned(p, [(0, .098), (.014, .094), (.0205, .080), (.014, .066), (.019, .060), (.019, .055), (.011, .050), (.013, .034), (.022, .020)], 12)
@piece(**S)
def ch_r(p):                                                                # a tower that stands on the back of a turtle
    base(p, .034, .020); turned(p, [(0, .045), (.016, .043), (.028, .032), (.031, .018)], 12); turned(p, [(0, .104), (.016, .104), (.016, .112), (.027, .112), (.027, .096), (.020, .088), (.018, .050), (.023, .036)], 12)
    for i in range(5): a = i / 5 * TAU; q = polar(a, .0215); p.box((q[0], .119, q[2]), (.013, .015, .013), 'plaster', b=0)
    for s, z in ((0, .037), (0, -.034)): p.box((s, .024, z), (.015, .013, .016), 'plaster', b=.003)
@piece(**S)
def ch_n(p):                                                                # a horse, flat-sided, looks to +x
    base(p, .034, .024); O_ = [(-.022, .022), (.022, .022), (.019, .040), (.006, .062), (.014, .070), (.034, .066), (.040, .076), (.032, .092), (.016, .112), (.011, .130), (.003, .118), (-.012, .114), (-.025, .096), (-.029, .068), (-.027, .044)]
    with p.at(0, 0, 0, rx=-PI / 2): p.prism([(x, y) for x, y in O_], .011, -.011, 'plaster', b=.004, bottom=True)
    for i in range(4): u = i / 3; p.box((-.024 + .010 * u - .006 * (1 - abs(2 * u - 1)), .060 + .050 * u, 0), (.012, .013, .030), 'plaster', b=.003)
@piece(**S)
def ch_b(p):
    base(p, .032, .022); turned(p, [(0, .140), (.006, .137), (.0045, .130), (.016, .114), (.0205, .100), (.016, .086), (.023, .080), (.023, .074), (.012, .068), (.013, .040), (.024, .020)]); p.box((.011, .118, 0), (.020, .0045, .030), 'plaster', b=0, tint=.35)
def crown(p, r, y, n, h): [p.lathe([(0, y + h), (.0052, y + h * .72), (.0052, y)], 5, 'plaster', ph=0, b=0) if False else ball_(p, *polar(i / n * TAU, r, y), .0058) for i in range(n)]
def ball_(p, x, y, z, r):
    with p.at(x, y, z): p.lathe([(0, r), (r * .8, r * .6), (r, 0), (r * .8, -r * .6), (0, -r)], 6, 'plaster', b=0, soft=80)
@piece(**S)
def ch_q(p): base(p, .036, .024); turned(p, [(0, .142), (.015, .140), (.0285, .152), (.0215, .124), (.017, .114), (.026, .108), (.026, .101), (.014, .094), (.015, .050), (.027, .022)]); crown(p, .0275, .156, 7, .012); ball_(p, 0, .152, 0, .010)
@piece(**S)
def ch_k(p):                                                                # a lion's mane round the crown, and a tall spike with a bar
    base(p, .037, .025); turned(p, [(0, .156), (.018, .152), (.024, .138), (.019, .120), (.029, .113), (.029, .106), (.016, .098), (.017, .052), (.028, .022)])
    for i in range(8): a = i / 8 * TAU; q = polar(a, .0245, .134); ball_(p, q[0], q[1], q[2], .0085)
    p.box((0, .172, 0), (.0085, .036, .0085), 'plaster', b=0); p.box((0, .174, 0), (.0085, .0085, .026), 'plaster', b=0)

# ------------------------------------------------------------------ four in a row: a rack that stands on the table, seven wide (along z) and six high, seen from both stools, and a disc (the game paints both)
FC, FR, FY, FT = .078, .0325, .075, .019                                         # a place, its hole, the height of the lowest middle, half the thickness of the rack: FOUR in echo/tables/board3d.js
def fo_rack_(p):
    n = 8 if p.lo else 12; a = np.arange(n) * TAU / n + PI / n; c, s = np.cos(a), np.sin(a); q = 1 / np.maximum(abs(c), abs(s)) * FC / 2
    for i in range(7):
        for j in range(6):
            z, y = (i - 3) * FC, FY + j * FC; I = np.arange(n); J = (I + 1) % n
            for f in (1, -1): p.put('plaster', np.concatenate([np.stack([c * 0 + f * FT, y + s * r, z + c * r], 1) for r in (FR, q)]), np.tile([f, 0, 0], (2 * n, 1)), uv('plaster', np.tile(c * .2 + .5, 2), np.tile(s * .2 + .5, 2)).reshape(-1, 2), np.full((2 * n, 3), 1.), np.concatenate([np.stack([I, J, J + n], 1), np.stack([I, J + n, I + n], 1)]))
            p.put('plaster', np.concatenate([np.stack([c * 0 + f * FT, y + s * FR, z + c * FR], 1) for f in (1, -1)]), np.tile(np.stack([c * 0, -s, -c], 1), (2, 1)), uv('plaster', np.tile(c * .2 + .5, 2), np.tile(s * .2 + .5, 2)).reshape(-1, 2), np.full((2 * n, 3), .62), np.concatenate([np.stack([I, J, J + n], 1), np.stack([I, J + n, I + n], 1)]))
    for z in (-1, 1):
        p.box((0, .255, z * (3.5 * FC + .012)), (.050, .51, .024), 'plaster', b=.005, tint=.86); p.box((0, .012, z * (3.5 * FC + .012)), (.17, .024, .040), 'plaster', b=.006, tint=.80)
        with p.at(0, .525, z * (3.5 * FC + .012)): p.lathe([(0, .030), (.016, .022), (.021, .006), (.012, -.012)], 8, 'plaster', b=0, tint=.9)
    p.box((0, .020, 0), (.060, .032, 7 * FC), 'plaster', b=.005, tint=.86)
@piece(**S)
def fo_rack(p): fo_rack_(p)
@piece(**S)
def fo_disc(p):
    with p.at(0, 0, 0, rz=PI / 2): p.lathe([(0, .0135), (.014, .0135), (.019, .0095), (.029, .0125), (.0345, .007), (.0345, -.007), (.029, -.0125), (.019, -.0095), (.014, -.0135), (0, -.0135)], 12, 'plaster', b=0, soft=30)
D.KINDS.clear(); D.KINDS['park'] = ['d_park', 'd_pebble', 'ch_p', 'ch_r', 'ch_n', 'ch_b', 'ch_q', 'ch_k', 'fo_rack', 'fo_disc']
if __name__ == '__main__':
    A = sys.argv[1:]; rays = 10 if '--fast' in A else 36; items = []; os.makedirs(A[0], exist_ok=True)
    for name in D.KINDS['park']:
        n = []
        for l in (False, True):
            d = build(name, l, rays); n.append(sum(len(v[4]) for v in d.values())); items.append((name + ('_lo' if l else ''), d))
        d = items[-2][1]; a, b = np.min([v[0].min(0) for v in d.values()], 0), np.max([v[0].max(0) for v in d.values()], 0)
        if name in D.FAR: AWAY[0] = True; q = farcopy(name, rays); AWAY[0] = False; n.append(len(q['far'][4])); items.append((name + '_far', q))
        print(f'{name:8s} tris {n}  {({k: len(v[4]) for k, v in d.items()})}  x {a[0]:.3f} {b[0]:.3f} y {a[1]:.3f} {b[1]:.3f} z {a[2]:.3f} {b[2]:.3f}', flush=True)
    d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(os.path.join(A[0], 'park.pack'), 'wb').write(d); print('packed', len(d))
