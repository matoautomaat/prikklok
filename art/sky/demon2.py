"""WOLKENTUIN: second pack of the demon castle: the four court faces, the throne, the small things of the yards, the volcano. DRAFT, handed over to the second artist.
   python3 art/sky/demon2.py <out.pack> [--only a,b] [--fast] [--into old.pack]
Same tools, same painted sheet (demon.webp, art/sky/demon_tex.py) and same runner as art/sky/demon.py. All own work, no downloaded models."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import demon; globals().update({k: v for k, v in vars(demon).items() if not k.startswith('__')}); PIECES.clear() # everything of demon.py, but none of its pieces
# ================================================================== the four faces. Each hangs on the edge of its court: origin = middle of its front edge at the height
# of the floor, looks to +z; it lies behind that edge (z < 0), so nothing stands on the fighting ground
def shelf(p, w, d, deep=2.6, tile='flag'):
    p.box((0, -.45, -d / 2), (w, .9, d), 'plain', b=.12, faces='xXyzZ', tint=1.0, scale=1.6); p.box((0, -.02, -d / 2), (w - .1, .04, d - .1), tile, b=0, faces='Y', grain=0); p.box((0, -.9 - deep / 2, -d / 2), (w * .86, deep, d * .8), 'basalt', b=.1, faces='xXzZ', scale=2, taper=(.7, .3), grain=0); [corbel(p, x, .7, .9, 1.5, -.9, z=-.15) for x in np.linspace(-w / 2 + .9, w / 2 - .9, 3 if p.lo else 5)]
@piece(ground=None, reach=2, dark=.8)
def dk_foundry(p): # Old Knell: here his bell was cast. 11 wide, 4.4 deep, 8.5 high
    shelf(p, 11, 4.4)
    for x, r, h, br in ((-3.6, 1.35, 2.9, 0), (0, 1.55, 3.3, 1), (3.5, 1.2, 2.5, 0)): # the moulds of clay, bound with iron; the middle one was broken open
        with p.at(x, 0, -2.3):
            a0, a1 = (PI / 2 + .75, PI / 2 + TAU - .75) if br else (0, TAU); P = [(r * 1.12, 0), (r * 1.08, h * .25), (r * .86, h * .62), (r * .74, h * .86), (r * .3, h)]
            for (ra, ya), (rb, yb) in zip(P, P[1:]): drum(p, ra, rb, ya, yb, a0, a1, 14, 'plain', 2, C(1.12, .84, .72))
            for y, rr in ((h * .24, r * 1.1), (h * .6, r * .9)): t = np.linspace(a0, a1, 9 if p.lo else 20); p.sweep([(rr * cos(q), y, rr * sin(q)) for q in t], [(-.06, -.12), (.05, -.12), (.05, .12), (-.06, .12)], 'iron', tint=1.15, soft=30, cap=False)
            if br: p.lathe([(0, 2.35), (.42, 2.32, 'bronze'), (.62, 2.0, 'bronze'), (.72, 1.2, 'bronze'), (1.05, .4, 'bronze'), (1.14, .1, 'bronze')], 12, 'bronze', b=0, soft=60, tint=1.15); p.lathe([(0, .06), (1.5, .05, 'coals', {'flat': 3})], 12, 'coals', b=0); [p.box((x, .22, z), (.7, .45, .5), 'plain', b=.1, tint=C(1.1, .84, .72)) for x, z in ((-1.2, 1.5), (1.35, 1.35))]
            else: p.lathe([(0, h + .32), (.26, h + .28), (.34, h - .04)], 7, 'plain', b=0, tint=C(1.1, .84, .72))
    with p.at(0, 0, -3.9): # the gantry with the ladle, tipped, metal still in it
        for s in (-1, 1): p.sweep([(s * 5.0, 0, 0), (s * 4.5, 7.6, 0)], [(-.28, -.28), (.28, -.28), (.28, .28), (-.28, .28)], 'oak', up=(0, 0, 1), soft=20); p.sweep([(s * 4.6, 5.4, 0), (s * 2.9, 7.3, 0)], [(-.18, -.18), (.18, -.18), (.18, .18), (-.18, .18)], 'oak', up=(0, 0, 1), soft=20); p.box((s * 5.0, .35, 0), (1.0, .7, 1.0), 'plain', b=.1, faces='xXYzZ'); horn(p, [(s * 4.9, 7.6, 0), (s * 5.7, 7.8, 0), (s * 5.8, 8.7, 0)], .32, .03, 'bone', 7, 6, 4, tint=.85)
        p.box((0, 7.6, 0), (10.2, .6, .6), 'oak', b=.07, scale=1.3); [p.box((x, 7.6, 0), (.3, .72, .72), 'iron', b=.05, tint=1.1) for x in (-3, 0, 3)]
    chain(p, (.7, 7.4, -3.4), (.7, 5.9, -2.7), .07, .5); chain(p, (-.7, 7.4, -3.4), (-.7, 5.9, -2.7), .07, .5)
    with p.at(0, 5.1, -2.5, rx=.55): p.lathe([(0, .55), (.72, .55, 'coals', {'flat': 1.6}), (.86, .72, 'iron'), (.94, .68, 'iron'), (.8, -.3, 'iron'), (.4, -.62, 'iron'), (0, -.68, 'iron')], 12, 'iron', b=0, soft=40, tint=1.1); p.box((0, .3, 0), (2.1, .16, .2), 'iron', b=.03)
    for x, s in ((-4.6, .55), (4.7, .7), (5.0, .4)): # small bells that failed
        with p.at(x, 0, -.9 if x < 5 else -1.9, rz=.35 if x < 0 else -.2, k=s): p.lathe([(0, 1.9), (.5, 1.8), (.62, 1.2), (.8, .5), (1.1, .1), (1.1, 0)], 10, 'bronze', b=0, soft=50, tint=1.05)
@piece(ground=None, reach=2, dark=.8)
def dk_tribune(p): # Ozmarel, the magistrate of wax: his bench, his scales, and wax over everything. 11 wide, 4.4 deep, 9 high
    shelf(p, 11, 4.4); W = C(1.08, 1.0, .82); r = p.r
    for i, (w, d, y) in enumerate(((8.4, 3.6, .3), (7.2, 3.0, .9))): p.box((0, y, -2.5), (w, .6, d), 'plain', b=.08, faces='xXYZ', tint=1.1 - .08 * i)
    p.box((0, 2.0, -1.9), (5.6, 1.7, .7), 'oak', b=.08, faces='xXYZz', scale=1.5); p.box((0, 2.95, -1.85), (6.1, .22, 1.0), 'oak', b=.06, tint=1.2); [pic(p, (x, 1.98, -1.53), (1, 0, 0), (0, 1, 0), 1.35, 1.35, 'panel', tint=C(1.2, .95, .75)) for x in (-1.75, 0, 1.75)]
    p.box((0, 4.6, -3.7), (2.6, 6.2, .5), 'oak', b=.1, faces='xXYZ', scale=1.5); p.box((0, 4.3, -3.4), (1.8, 4.6, .12), 'cloth', b=.04, faces='xXYZ'); arc = [(-1.5, 7.4, -3.6), (-.9, 8.3, -3.6), (0, 8.8, -3.6), (.9, 8.3, -3.6), (1.5, 7.4, -3.6)]; p.sweep(arc, [(-.22, -.35), (.22, -.35), (.22, .35), (-.22, .35)], 'bronze', up=(0, 0, 1), tint=1.1)
    for s in (-1, 1): horn(p, [(s * 1.4, 7.4, -3.6), (s * 2.3, 7.7, -3.5), (s * 2.6, 8.9, -3.3)], .26, .03, 'bronze', 7, 6)
    def drip(x, y, z, w, n, L, dz=.0): # wax that ran over an edge and hangs in tongues
        for i in range(n): u = x - w / 2 + (i + .5) * w / n; l = L * (.35 + .65 * r.random()); horn(p, [(u, y + .05, z), (u, y - l * .5, z + .03), (u, y - l, z + .02)], w / n * .62, .035, 'bone', 6, 4, tint=W, flat=.6)
        p.box((x, y + .04, z - .12), (w + .1, .16, .42), 'bone', b=.07, faces='xXYZ', tint=W)
    drip(-1.6, 3.06, -1.36, 2.6, 7, .95); drip(1.9, 3.06, -1.36, 1.9, 5, .7); drip(0, 7.6, -3.35, 2.0, 6, 1.5); drip(2.6, 1.2, -.98, 1.8, 5, .6); drip(-3.0, .62, -.68, 2.2, 6, .5)
    for x, z, h, a in ((-4.6, -2.9, 6.6, .62), (-3.75, -3.7, 4.6, .5), (4.75, -3.4, 7.4, .66), (3.9, -3.9, 5.0, .48), (-4.9, -1.2, 2.8, .42), (4.9, -1.3, 3.4, .45)): # candles as thick as trees; flames at their tops
        with p.at(x, 0, z):
            p.lathe([(0, h - .12), (a * .7, h - .1, 'coals' if False else 'bone'), (a * .95, h + .08), (a, h - .1), (a * .92, h * .55), (a * 1.05, h * .2), (a * 1.6, .1), (a * 1.8, 0)], 10, 'bone', b=0, soft=60, tint=W)
            for i in range(3 if p.lo else 7): t = i * TAU / 7 + x; l = h * (.12 + .3 * r.random()); horn(p, [(cos(t) * a * .93, h, sin(t) * a * .93), (cos(t) * a * 1.05, h - l * .5, sin(t) * a * 1.05), (cos(t) * a * 1.02, h - l, sin(t) * a * 1.02)], a * .26, .05, 'bone', 6, 4, tint=W * 1.02)
    with p.at(2.0, 3.05, -1.9): # the scales: a feather of ash against a heart of coal; guess who always wins
        p.lathe([(.05, .3), (.3, .14), (.34, 0)], 8, 'bronze', b=0); pole(p, (0, .1, 0), (0, 2.5, 0), .06, 'bronze'); p.sweep([(-1.25, 2.1, 0), (0, 2.5, 0), (1.25, 2.75, 0)], [(-.05, -.07), (.05, -.07), (.05, .07), (-.05, .07)], 'bronze', up=(0, 0, 1), tint=1.2)
        for s, y in ((-1, 2.1), (1, 2.75)): [pole(p, (s * 1.25, y, 0), (s * 1.25 + .4 * cos(a), y - 1.2, .4 * sin(a)), .015, 'iron') for a in np.arange(3) * TAU / 3]; [p.lathe([(0, 0), (.46, .08), (.42, 0), (0, -.14)], 10, 'bronze', b=0, soft=60, tint=1.2) for _ in (0,) if not p.M[:, 3].__setitem__(slice(0, 0), 0)] if False else plate(p, s * 1.25, y - 1.2, 0)
        with p.at(-1.25, 1.02, 0): p.lathe([(0, .2), (.2, .1, 'coals', {'flat': .5}), (.16, -.05, 'coals', {'flat': .5})], 7, 'coals', b=0)
    [p.box((x, 3.12 + .09 * i, -1.9), (.7 - .05 * i, .09, .5), 'cloth' if i % 2 else 'plain', b=.015, tint=1.1) for x, m in ((-1.9, 5), (-.9, 3)) for i in range(m)]
def plate(p, x, y, z):
    with p.at(x, y, z): p.lathe([(0, 0), (.44, .1), (.50, .1), (.36, -.06), (0, -.12)], 10, 'bronze', b=0, soft=50, tint=1.2)
@piece(ground=None, reach=2, dark=.8)
def dk_kiln(p): # Vhorrak was baked here: the great kiln with its fire mouth, bellows, pots. 11 wide, 5 deep, 10 high
    shelf(p, 11, 5.0, 1.8); 
    def bricks(P, seg, a0=0, a1=TAU, k=1.5, tint=1.): # rings of brick; a picture for every piece, so the cell is enough
        sg = max(6, seg // 2) if p.lo else seg; A = np.linspace(a0, a1, sg + 1)
        for (ra, ya), (rb, yb) in zip(P, P[1:]):
            m = max(1, round(math.hypot(rb - ra, yb - ya) / 1.35))
            for i in range(m):
                q0, q1 = i / m, (i + 1) / m; r0, r1, y0, y1 = ra + (rb - ra) * q0, ra + (rb - ra) * q1, ya + (yb - ya) * q0, ya + (yb - ya) * q1; sl = (ra - rb) / max(.01, abs(yb - ya)); u = min(1, max(r0, r1) * (A[1] - A[0]) / 1.5)
                for a, b in zip(A, A[1:]): p.put('brick', [(r0 * cos(a), y0, r0 * sin(a)), (r0 * cos(b), y0, r0 * sin(b)), (r1 * cos(b), y1, r1 * sin(b)), (r1 * cos(a), y1, r1 * sin(a))], [(cos(a), sl, sin(a)), (cos(b), sl, sin(b)), (cos(b), sl, sin(b)), (cos(a), sl, sin(a))], uv('brick', [0, u, u, 0], [1, 1, 0, 0]), BASE * tint, [[0, 1, 2], [0, 2, 3]])
    with p.at(0, 0, -2.9):
        m = PI / 2; hw = .52; bricks([(2.65, 0), (2.7, 2.3)], 16, m + hw, m + TAU - hw); bricks([(2.7, 2.3), (2.6, 3.4), (2.3, 4.7), (1.75, 5.7), (1.15, 6.3)], 16); bricks([(1.15, 6.3), (.95, 9.2)], 10); p.lathe([(.7, 9.5), (1.05, 9.55, 'iron'), (1.15, 9.2, 'iron'), (.9, 9.0, 'iron')], 10, 'iron', b=0, tint=1.15); p.lathe([(0, 9.35), (.8, 9.35, 'coals', {'flat': 1.6})], 8, 'coals', b=0)
        for y, r in ((2.35, 2.78), (4.0, 2.55), (5.7, 1.82)): t = np.linspace(0, TAU, 12 if p.lo else 28); p.sweep([(r * cos(q), y, r * sin(q)) for q in t[:-1]], [(-.08, -.15), (.07, -.15), (.07, .15), (-.08, .15)], 'iron', closed=True, tint=1.15, soft=30)
        with p.at(0, 0, 2.2): # the mouth: iron jaws, the fire behind
            pic(p, (0, 1.1, -.35), (1, 0, 0), (0, 1, 0), 2.6, 2.3, 'coals'); p.sweep([(-1.45, 0, .2), (-1.45, 1.3, .22), (-.9, 2.25, .25), (0, 2.65, .28), (.9, 2.25, .25), (1.45, 1.3, .22), (1.45, 0, .2)], [(-.26, -.45), (.26, -.45), (.26, .4), (-.26, .4)], 'plain', up=(0, 0, 1), cap=False, tint=C(1.1, .9, .82), soft=25)
            for x, l in ((-.9, .8), (-.45, 1.1), (0, 1.2), (.45, 1.1), (.9, .8)): horn(p, [(x, 2.3 - abs(x) * .3, .3), (x, 2.0 - l * .4, .42), (x, 2.2 - abs(x) * .3 - l, .32)], .15, .015, 'iron', 6, 4, tint=1.25)
            for x in (-.95, -.32, .32, .95): horn(p, [(x, 0, .4), (x, .35, .52), (x, .72, .4)], .15, .015, 'iron', 6, 4, tint=1.25)
        for s in (-1, 1): # two eyes of fire above it: it looks like him
            with out(p, PI / 2 - s * .34, 2.42, 3.75): pic(p, (0, 0, .12), (cos(.35 * s), sin(.35 * s) * .8, 0), (-sin(.35 * s) * .8, cos(.35 * s), 0), .75, .34, 'coals'); 
            horn(p, [(s * 1.7, 5.4, .8), (s * 2.9, 5.9, 1.1), (s * 3.4, 7.3, 1.0)], .42, .04, 'iron', 8, 8, 4, tint=1.1)
    with p.at(4.1, 0, -2.4, ry=-1.2): # bellows
        p.box((0, .55, 0), (1.5, .9, 1.9), 'oak', b=.06, faces='xXYzZ'); [p.box((0, 1.12 + .2 * i, -.05 * i), (1.35 - .1 * (i % 2), .14, 1.75 - .1 * (i % 2)), 'cloth' if i % 2 else 'oak', b=.05, tint=.9) for i in range(5)]; p.tube([(0, .9, .9), (0, .75, 1.7), (.2, .6, 2.4)], .16, 'iron', 7); p.box((0, 2.3, -.6), (.14, .14, 2.6), 'oak', b=.03)
    for x, z, k in ((-4.3, -1.3, 1.0), (-4.9, -2.6, 1.3), (-3.6, -2.3, .75), (-4.35, -3.7, 1.1), (4.9, -.9, .7), (3.7, -.8, .55)): # pots, some with a face
        with p.at(x, 0, z, k=k): p.lathe([(.22, 1.18), (.42, 1.22, 'brick' if False else 'plain'), (.40, 1.08), (.32, .98), (.62, .62), (.5, .15), (.34, 0)], 9, 'plain', b=0, soft=55, tint=C(1.15, .72, .56)); p.lathe([(0, 1.05), (.34, 1.05, 'dark', {'flat': .8})], 8, 'dark', b=0)
    p.box((-1.9, .3, -.5), (1.6, .6, .8), 'plain', b=.08, faces='xXYzZ', tint=C(1.1, .75, .6), scale=1.4)
def tree(p, h, seed, lean=0.):
    """a black thorn tree: a twisted trunk that divides, thorns on the wood"""
    q = np.random.default_rng(seed); ends = []; T = C(.62, .55, .66)
    def limb(a, d, L, r, k):
        X = [V3(*a)]; d = unit(V3(*d)); n = 4
        for i in range(n): d = unit(d + q.normal(0, .26, 3) + V3(0, .06 if k else .12, 0)); X.append(X[-1] + d * L / n)
        horn(p, X, r, r * .52, 'oak', 8 if k > 1 else 6, 8 if k > 1 else 5, 0, tint=T)
        if not p.lo:
            for i in range(1, n): 
                for _ in range(2 if k else 1): u = unit(q.normal(0, 1, 3)); u = unit(u - d * (u @ d)); horn(p, [X[i], X[i] + u * (r + .12), X[i] + u * (r + .34) + V3(0, .1, 0)], r * .3 + .02, .006, 'oak', 5, 3, tint=T * 1.25)
        if k: 
            for j in range(3 if k > 1 else 2): t = q.uniform(0, TAU); limb(X[-1], d * .7 + V3(cos(t) * .9, .28, sin(t) * .9), L * .62, r * .5, k - 1)
        else: ends.append(X[-1])
    limb((0, 0, 0), (lean, 1, 0), h * .5, h * .055, 2)
    for i in range(6): t = i * TAU / 6 + .4; horn(p, [(cos(t) * .1, h * .1, sin(t) * .1), (cos(t) * h * .1, h * .03, sin(t) * h * .1), (cos(t) * h * .19, -.35, sin(t) * h * .19)], h * .035, .03, 'oak', 6, 5, tint=T)
    return ends
def palelight(p, X, L=.9, k=1.):
    """a small cage with pale green light on a thread"""
    x, y, z = X; pole(p, (x, y, z), (x, y - L, z), .012, 'iron')
    with p.at(x, y - L - .2 * k, z, k=k): p.lathe([(0, .17), (.13, .06, 'pale', {'uvv': (.35, .5)}), (.13, -.08, 'pale', {'uvv': (.4, .55)}), (0, -.18, 'pale', {'uvv': (.35, .5)})], 6, 'pale', b=0, soft=60); p.lathe([(0, .26), (.16, .13)], 6, 'iron', b=0, tint=1.2); (None if p.lo else [horn(p, [(cos(a) * .15, .14, sin(a) * .15), (cos(a) * .19, 0, sin(a) * .19), (0, -.24, 0)], .02, .012, 'iron', 4, 3) for a in np.arange(3) * TAU / 3])
def whitemask(p, X, L, ry, k=.9):
    x, y, z = X; pole(p, (x, y, z), (x, y - L, z), .012, 'iron')
    with p.at(x, y - L - .4 * k, z, ry=ry, k=k): p.skin(lambda a, b: ((a - .5) * .72 * np.sqrt(np.maximum(.02, 1 - (1.7 * b - .82) ** 2 * (1.0 if True else 1))), .42 - .92 * b, .24 * np.cos((a - .5) * 2.7) * np.sqrt(np.maximum(0, 1 - (1.5 * b - .7) ** 2))), 4 if p.lo else 8, 4 if p.lo else 8, 'mask', lambda a, b: (a, b), tint=1.1, both=True)
@piece(ground=None, reach=1.6, dark=.8)
def dk_thorn(p): # a black thorn tree with pale lights, 8 high; foot at y 0, roots reach below: for an edge or a rock
    E = tree(p, 8, 5, .12)
    for i, e in enumerate(E):
        if i % 3 == 0: palelight(p, e, .7 + .25 * (i % 2), 1.25)
@piece(ground=None, reach=2, dark=.8)
def dk_grove(p): # Pale Vesper: thorn trees over an altar of masks. 11 wide, 4.4 deep, 9.5 high
    shelf(p, 11, 4.4)
    for x, z, h, sd, ln in ((-3.7, -3.0, 9.0, 11, .25), (3.8, -3.1, 8.2, 3, -.28)):
        with p.at(x, 0, z): E = tree(p, h, sd, ln)
        for i, e in enumerate(E): X = e + V3(x, 0, z); (palelight(p, X, .6 + .3 * (i % 3), 1.3) if i % 3 == 0 else whitemask(p, X, .9 + .35 * (i % 2), .3 * (i % 3 - 1), .95) if i % 3 == 1 and X[1] > 3.6 else None)
    p.box((0, .5, -2.3), (3.2, 1.0, 1.3), 'plain', b=.1, faces='xXYzZ', tint=1.1); p.box((0, 1.12, -2.3), (3.6, .26, 1.6), 'plain', b=.08, tint=1.2); p.box((0, .52, -1.63), (2.9, .6, .06), 'plain', side='frieze', b=0, faces='Z', fit=3, tint=1.1)
    with p.at(0, 1.2, -2.4): # the great mask on the altar, pale fire on both sides
        with p.at(0, 1.45, 0, k=3.0): p.skin(lambda a, b: ((a - .5) * .78 * np.sqrt(np.maximum(.02, 1 - (1.7 * b - .82) ** 2)), .46 - .96 * b, .26 * np.cos((a - .5) * 2.7) * np.sqrt(np.maximum(0, 1 - (1.5 * b - .7) ** 2))), 6 if p.lo else 14, 6 if p.lo else 12, 'mask', lambda a, b: (a, b), tint=1.12, both=True)
        for s in (-1, 1): p.lathe([(0, 0)] * 2, 5) if False else palebowl(p, s * 1.45)
        for i in range(7): t = -1.2 + i * .4; horn(p, [(sin(t) * 1.0, 1.7 + cos(t) * 1.0, -.1), (sin(t) * 1.6, 1.7 + cos(t) * 1.6, -.15), (sin(t) * 2.3, 1.7 + cos(t) * 2.3, .0)], .13, .015, 'oak', 6, 5, tint=C(.62, .55, .66))
    for x, z, sc in ((-1.9, -.8, 1.0), (2.2, -1.0, .8), (1.7, -.5, .6)): 
        with p.at(x, .1, z, rx=-1.25, ry=x): whitemask(p, (0, .3, 0), .01, 0, sc)
def palebowl(p, x):
    with p.at(x, 0, 0): p.lathe([(0, .52), (.3, .5, 'pale', {'uvv': (.3, .5)}), (.38, .58, 'bronze'), (.42, .5, 'bronze'), (.14, .22, 'bronze'), (.26, 0, 'bronze')], 8, 'bronze', b=0, soft=40); (None if p.lo else [horn(p, [(cos(a) * .14, .46, sin(a) * .14), (cos(a) * .2, .8, sin(a) * .2), (cos(a) * .02, 1.15 + .2 * (i % 2), sin(a) * .02)], .11, .01, 'pale', 5, 4) for i, a in enumerate(np.arange(4) * TAU / 4)])
@piece(ground=0, reach=1.4, dark=.8)
def kp_throne(p): # her throne: foot y 0, 3.6 x 2.8, looks to +z; 8 high at its back
    p.box((0, .16, .1), (3.6, .32, 2.8), 'plain', b=.07, faces='xXYzZ', tint=1.1); p.box((0, .62, -.05), (2.2, .62, 1.8), 'plain', side='frieze', b=0, faces='xXYzZ', fit=2, tint=1.1); p.box((0, .98, .0), (1.75, .16, 1.6), 'cloth', b=.06, faces='xXYZ', tint=1.1)
    p.box((0, 3.1, -.95), (2.0, 4.6, .4), 'plain', b=.09, faces='xXYzZ', scale=1.4, tint=.9); p.box((0, 2.7, -.72), (1.4, 3.2, .1), 'cloth', b=.03, faces='xXYZ')
    for s in (-1, 1): p.box((s * 1.1, 1.3, -.05), (.42, .75, 1.7), 'plain', b=.07, faces='xXYzZ', tint=1.05); horn(p, [(s * 1.1, 1.68, -.8), (s * 1.12, 1.86, .3), (s * 1.12, 1.6, 1.0), (s * 1.1, 1.2, 1.05)], .2, .06, 'bone', 8, 8, 4, tint=.9)
    for s in (-1, 1):
        for i, (a, l) in enumerate(((.12, 7.9), (.34, 7.0), (.62, 5.9), (.95, 4.7))): horn(p, [(s * (.55 + .16 * i), 2.6 - .5 * i, -1.05), (s * (.8 + .32 * i), 4.6 - .7 * i, -1.2), (s * (.9 + .75 * i), l * .82, -1.05), (s * (.5 + .95 * i), l, -.8)], .17, .015, 'oak', 6, 8, tint=C(.62, .55, .66))
    whitemask(p, (0, 5.55, -.62), .02, 0, 1.55)
    if not p.lo: [wick(p, s * (1.45 + .2 * i), .95 - .4 * i, .5 + .3 * (i % 2), .1, .3) for s in (-1, 1) for i in range(3)]
# ================================================================== one small thing for every yard; foot y 0, about 3 x 2, looks to +z
@piece(ground=0, reach=1)
def dk_kennel(p): # dc1
    for s in (-1, 1): p.box((s * 1.15, .75, 0), (.4, 1.5, 2.0), 'plain', b=.07, faces='xXYzZ', tint=1.05)
    p.box((0, .8, -.9), (2.0, 1.6, .25), 'plain', b=.05, faces='zZ'); [p.box((s * .68, 1.95, 0), (1.75, .16, 2.4), 'oak', b=.04, grain=2) for s in ()]
    for s in (-1, 1):
        with p.at(s * .72, 1.92, 0, rz=-s * .5): p.box((0, 0, 0), (1.75, .15, 2.4), 'oak', b=.04, grain=2, scale=1.3)
    with p.at(0, 1.6, 1.12): pic(p, (0, .02, 0), (1, 0, 0), (0, 1, 0), .8, .8, 'panel')
    for i in range(5): x = -.72 + i * .36; horn(p, [(x, 1.5 - abs(x) * .1, 1.0), (x, 1.2, 1.08), (x, .85, 1.0)], .08, .01, 'bone', 5, 3)
    chain(p, (1.3, .5, 1.05), (1.9, .06, 1.5), .05, .3); horn(p, [(.6, .08, 1.7), (.9, .12, 1.62), (1.2, .08, 1.72)], .08, .06, 'bone', 6, 3); p.lathe([(.3, .22), (.42, .2), (.36, 0)], 8, 'iron', b=0) if False else None
@piece(ground=0, reach=.9)
def dk_armoury(p): # dc2
    for s in (-1, 1): p.box((s * 1.35, 1.05, 0), (.18, 2.1, .3), 'oak', b=.04, grain=1); horn(p, [(s * 1.35, 2.05, 0), (s * 1.6, 2.2, 0), (s * 1.62, 2.55, 0)], .12, .01, 'bone', 6, 4)
    for y in (.45, 1.65): p.box((0, y, 0), (2.8, .16, .24), 'oak', b=.03)
    for i in range(6):
        x = -1.05 + i * .42; k = i % 3; h = 2.7 - .15 * (i % 2)
        if k == 0: pole(p, (x, .05, .2), (x, h, .16), .035, 'oak'); horn(p, [(x, h - .05, .16), (x, h + .25, .16), (x, h + .6, .16)], .11, .01, 'iron', 4, 3, tint=1.3)
        elif k == 1: p.box((x, 1.3, .2), (.16, 1.6, .04), 'iron', b=.015, faces='xXYyzZ', tint=1.3); p.box((x, .5, .2), (.46, .08, .09), 'bronze', b=.02); p.box((x, .3, .2), (.06, .36, .06), 'oak', b=0)
        else: pole(p, (x, .05, .2), (x, 2.2, .16), .04, 'oak'); [horn(p, [(x, 2.0, .16), (x + s * .22, 2.1, .16), (x + s * .36, 1.75, .16)], .13, .01, 'iron', 5, 4, tint=1.25) for s in (-1, 1)]
    with p.at(.2, .62, .55, rx=-.25): p.lathe([(0, .1), (.3, .06, 'bronze'), (.5, 0, 'iron')], 10, 'iron', b=0) if False else p.box((0, 0, 0), (.95, 1.15, .1), 'iron', b=.05, taper=(.35, 1), tint=1.1); pic(p, (0, .12, .06), (1, 0, 0), (0, 1, 0), .55, .55, 'panel', tint=C(1.2, 1, .8))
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
    for i in range(6): p.lathe([(0, 0)] * 2, 5) if False else p.box((0, 2.78 + .12 * sin(i * .7), -1.5 + i * .55), (.42, .34, .4), 'bone', b=.1, tint=.95)
# ================================================================== the landmark, far behind everything
@piece(ground=None, reach=6, dark=.7)
def dk_volcano(p): # lies in the pack at 1/8 size: draw it at scale 8. Then 220 wide, 78 high; a slow river of lava comes down to +z
    q = np.random.default_rng(31); nu, nv = (18, 6) if p.lo else (44, 14); A = np.linspace(0, TAU, nu + 1); T = np.linspace(0, 1, nv + 1); w = q.normal(0, 1, (6, 2)); P = np.zeros((nv + 1, nu + 1, 3)); river = lambda t: PI / 2 + .20 * np.sin(t * 7) * (1 - t) + .1; heat = np.zeros((nv + 1, nu + 1))
    for i, t in enumerate(T):
        r = 13.8 * (1 - t) ** 1.55 + 1.9; rid = sum(w[j, 0] * np.sin(A * (j + 3) + w[j, 1] * 3 + t * 2) for j in range(6)) * .05 * (1 - .5 * t); rr = r * (1 + rid) ; y = 9.8 * t * (1 + (.10 * np.sin(A * 2 + 1) + .07 * np.sin(A * 5)) * t ** 4); d = np.abs(np.angle(np.exp(1j * (A - river(t))))) * r; heat[i] = d; rr = rr - .35 * np.exp(-(d / .8) ** 2); P[i] = np.stack([rr * np.cos(A), y, rr * np.sin(A)], 1)
    P[:, -1] = P[:, 0]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]; V = np.abs((np.arange(nv + 1) * .8 + .05) % 2 - 1); grid(p, P, 'rock', uv('rock', np.arange(nu + 1)[None] / nu * 7 + .2 * np.arange(nv + 1)[:, None], V[:, None] * np.ones((1, nu + 1))), (.62 + .3 * T)[:, None, None].repeat(nu + 1, 1).reshape(-1, 1) * C(1, .92, .95))
    m = 12 if p.lo else 30; t = np.linspace(.985, 0.0, m); X = np.array([[(13.8 * (1 - a) ** 1.55 + 1.9 - .12) * cos(river(a)), 9.8 * a + .10, (13.8 * (1 - a) ** 1.55 + 1.9 - .12) * sin(river(a))] for a in t]); wd = .32 + .75 * (1 - t) ** 1.5 + .1 * np.sin(np.arange(m) * 1.9); p.sweep(X, [(-1, -.02), (1, -.02), (0, .10)], 'crust', up=(0, 1, .4), scale=np.stack([wd, np.ones(m)], 1), cap=False, soft=80, v=(.1, .9), us=1.6)
    p.lathe([(0, 9.95), (1.75, 9.9, 'coals', {'flat': 3.6})], 12, 'coals', b=0)
demon.GLOWS.update(dk_foundry=(-3.5, 2), dk_tribune=(-3.5, 2), dk_kiln=(-2.7, 2), dk_volcano=(0, .8))
if __name__ == '__main__': make(sys.argv[1:])
