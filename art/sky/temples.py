"""ECHO ISLES - the six small temples of the home zones, for web/sky/pieces.js (add('temples', {}, false)): no picture of their own, all is
painted from the sheets of the garden and the isles.

    python temples.py <out.pack> [--only t_meadow,t_grove] [--fast]           (python with bpy)
Each stands on y 0 with its front to +z, about 5 m wide, a floor at y .30 and an open front. `glow` is only the paper of the lanterns: the
game gives every temple its own and lights it when the master has been beaten. shine (moon, embers) always gives its light.
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import isles as I
from isles import *
from garden_kit import *
from garden import PI, TAU, medal, curl, goldleaf, knob, tassel, lantern, hiproof, post, bracket, pavilion
I.PIECES.clear(); PIECES = I.PIECES
ALL = dict(metal='wood', gold='wood', stone='wood', roof='wood', inlay='glow', silk='earth', glaze='earth', crystal='earth')   # one material for each sheet: every one more is a drawing more
RIVER = {**ALL, 'wood': 'stone', 'metal': 'stone', 'gold': 'stone', 'roof': 'stone'}; del RIVER['stone']                         # the one that is all of stone

def dye(p, kinds, tint, first=0):
    """what was built so far in these materials gets this colour over it"""
    for i, (k, P, N, U, C, T) in enumerate(p.f):
        if i >= first and k in kinds: p.f[i] = (k, P, N, U, np.clip(C * np.asarray(tint, float), 0, 1), T)
def ring(r, n, ph=0.): return [(r * math.sin(ph + i * TAU / n), r * math.cos(ph + i * TAU / n)) for i in range(n)]
def crown(p, n, R, y0, y1, tile, lift=.35, pw=1.7, hole=.06, ph=0., rib='lacquer', tint=1., rows=3.2, belly=.0, us=1., under='wood', nu=6, nv=5):
    """a roof of n sides with corners that sweep up. y0: the eave, y1: the point; pw: how hollow; belly: a thick rim (thatch)"""
    Lu, Lv = REG[tile][4:6]; full = Lu > 1.01
    for i in range(n):
        a = ph + i / n * TAU; b = TAU / n
        def S(u, v, d=0., k=1.): q = u * 2 - 1; r = (hole + (R * k - hole) * v) / np.cos(q * b / 2) * (1 + .07 * np.abs(q) ** 3 * v); an = a + q * b / 2; return r * np.sin(an), y0 + (y1 - y0) * (1 - v) ** pw + lift * np.abs(q) ** 3 * v ** 2 - d, r * np.cos(an)
        w = 2 * R * math.tan(b / 2); p.skin(S, 3 if p.lo else nu, 2 if p.lo else nv, tile, lambda x, y: (y * rows / (Lu if full else 1) * us, (.04 + x * .92) if w > Lv else x * w / Lv), tint=lambda x, y: np.asarray(tint)[None, None] * (.86 + .14 * y + .10 * np.abs(x * 2 - 1) ** 5)[..., None] if np.ndim(tint) else tint * (.86 + .14 * y + .10 * np.abs(x * 2 - 1) ** 5), flip=True)
        p.skin(lambda u, v: S(u, .35 + .65 * v, .07 + belly, .985), 3 if p.lo else nu, 1, under, lambda x, y: (x * w / 5.12, .1 + y * .5), tint=.74)
        E = [S(np.float64(u), np.float64(1.)) for u in np.linspace(0, 1, 4 if p.lo else 9)]; h = .05 + belly; p.sweep([(x, y - h / 2, z) for x, y, z in E], [(-.03, -h / 2 - .02), (.03, -h / 2 - .02), (.03, h / 2 + .01), (-.03, h / 2 + .01)], tile if belly else rib, cap=False, tint=tint if belly else 1.)
        if rib: E = [S(np.float64(1.), np.float64(v)) for v in np.linspace(0, 1, 4 if p.lo else 8)]; p.tube([(x, y + .03, z) for x, y, z in E], .055, rib, 6)
def steps_(p, z, w, n=2, tile='stone', y=.30):
    for i in range(n): h = y * (n - i) / (n + 1); p.box((0, h / 2, z + .17 + i * .32), (w, h, .36), tile, b=.025, grain=0, wear=.3, n=(3, 1, 1))
def lamps(p, l, r=.19):
    for x, y, z in l: lantern(p, x, y, z, r, r * 2, 12, True)
def mat_(p, x, z, r=.34, y=.30, tint=1.): puff(p, x, y + .06, z, r, .075, r, 'silk', tint, seg=12, tufts=False)
O = dict(ground=0, remap=ALL, reach=.8); O2 = dict(O, remap=RIVER)

@piece(**O)
def t_meadow(p):
    """the open door: two doors that never close, green tiles, a table with tea"""
    p.box((0, .15, 0), (5.0, .30, 4.2), 'mossy', b=.05, n=(4, 1, 3), wear=.3, top=True, faces='xXzZY'); p.box((0, .305, 0), (4.5, .05, 3.7), 'plank', b=.012, grain=0, faces='xXzZY'); steps_(p, 2.1, 2.4)
    X, Z = 1.95, 1.55
    for a in (-1, 1):
        for b in (-1, 1): post(p, a * X, b * Z, .32, 2.80, .13, seg=10)
        p.box((a * X, 1.0, 0), (.09, 1.3, 2.9), 'plaster', b=0, faces='xX'); p.box((a * X, 1.68, 0), (.14, .10, 2.95), 'lacquer', b=.015, grain=2); p.box((a * X, .38, 0), (.14, .10, 2.95), 'lacquer', b=.015, grain=2)
        for z in (-.75, 0, .75): p.box((a * X, 2.1, z), (.05, .76, .05), 'lacquer', b=0, faces='xXzZ')
        with p.at(a * 1.80, .33, Z + .05, ry=a * 1.05):                        # the door, wide open to the front
            q = a * .42; p.box((q, 1.02, 0), (.80, 2.0, .07), 'lacquer', b=.015, grain=1, tint=.96)
            for y, h in ((1.45, .72), (.55, .62)): p.box((q, y, .042), (.56, h, .012), 'plank', b=0, faces='Z', grain=1, tint=1.05); p.box((q, y, -.042), (.56, h, .012), 'plank', b=0, faces='z', grain=1)
            knob(p, a * .74, 1.0, .07, .045, 'gold', 8)
    p.box((0, 1.35, -Z), (3.7, 2.0, .09), 'plaster', b=0, faces='zZ')
    with p.at(0, 1.55, -Z + .05, rx=PI / 2): p.lathe([(.60, .05), (.70, .04), (.70, -.02)], 20, 'lacquer'); medal(p, .60, .03, 'medal', 20, .03)
    for a in (0, 1):
        with p.at(0, 0, 0, ry=a * PI): p.box((0, 2.66, Z), (4.1, .28, .17), 'beam', b=.02, fit=(7, 1), n=(3, 1, 1)); [bracket(p, s * (X - .12), 2.52, Z, .48, 0 if s < 0 else PI) for s in (-1, 1)]
        with p.at(0, 0, 0, ry=a * PI + PI / 2): p.box((0, 2.66, X), (3.3, .28, .17), 'beam', b=.02, fit=(5, 1), n=(3, 1, 1))
    hiproof(p, 2.75, 2.35, .85, 2.86, 4.35, w=.32, L=.48, E=.24, nt=3, hb=.07, ridge=.10, rafters=0, pw=1.8)
    p.box((0, .62, -.35), (1.05, .07, .62), 'lacquer', b=.02, grain=0); [p.box((a * .42, .46, -.35 + b * .22), (.07, .28, .07), 'lacquer', b=0, faces='xXzZ') for a in (-1, 1) for b in (-1, 1)]
    pot(p, .08, .655, -.35, .13, .20, 'pot', 'jar', .4, seg=12, lid=True); [pot(p, x, .655, z, .05, .06, 'pot', 'glaze', 0, MINT, 8) for x, z in ((-.28, -.22), (.36, -.2))]; mat_(p, -.85, -.35, tint=TEAL); mat_(p, .85, -.35, tint=ROSE)
    lamps(p, ((-1.35, 2.42, Z + .32), (1.35, 2.42, Z + .32)), .20)

@piece(**O)
def t_grove(p):
    """under the leaves: living trunks for posts, a thick roof of straw with moss and leaves on it"""
    p.lathe([(0, .30), (2.35, .30, 'plank', dict(flat=5.0)), (2.42, .28), (2.55, .16, 'mossy'), (2.62, 0, 'mossy')], 20, 'stone', b=.03); steps_(p, 2.42, 1.7)
    for i, (x, z) in enumerate(ring(1.95, 6, TAU / 12)):
        a = math.atan2(x, z); w = .10 * (-1) ** i; limb(p, curve([(x * 1.08, .05, z * 1.08), (x + w, 1.0, z - w), (x * .97, 1.9, z * .97), (x * 1.10, 2.75, z * 1.10)], 8), np.linspace(.21, .12, 8), 8, 'bark', lambda t, q: 1 + .10 * np.cos(3 * q + 5 * t), moss=.35)
        limb(p, curve([(x * .98, 1.8, z * .98), (x * 1.18 + .25 * math.cos(a), 2.25, z * 1.18 - .25 * math.sin(a)), (x * 1.22 + .60 * math.cos(a), 2.62, z * 1.22 - .60 * math.sin(a))], 5), np.linspace(.08, .035, 5), 5, 'bark', moss=.2)
    crown(p, 6, 2.95, 2.55, 4.45, 'straw', .10, 1.25, .10, TAU / 12 * 0, None, 1., 3.0, .16, 1.)
    for k, (a, v, s) in enumerate(((.5, .55, .62), (1.7, .8, .5), (2.8, .4, .55), (3.9, .75, .66), (5.0, .5, .5), (5.9, .85, .42))):
        r = 2.75 * v; y = 2.55 + 1.9 * (1 - v) ** 1.25; pad(p, r * math.sin(a), y - .02, r * math.cos(a), s, s * .8, .10, k, (.58 * math.cos(a), -.58 * math.sin(a)), 9)
    leaves(p, [((.1, 4.55, 0), (.75, .42, .75)), ((-1.5, 3.55, .9), (.55, .32, .5)), ((1.6, 3.45, -.8), (.6, .32, .5)), ((-.4, 3.5, -1.8), (.6, .32, .5))], 60 if p.lo else 130, .42, (.62, 1.0, .72), 7)
    shroom(p, -1.95, .0, 2.0, .20, .42, (.03, .02), 'capo', 3, 10, skirt=False); shroom(p, -1.62, 0, 2.28, .12, .24, (-.02, .02), 'capo', 4, 9, skirt=False)
    p.lathe([(0, .74), (.40, .74, 'rings', dict(flat=.84)), (.42, .72, 'bark'), (.36, .30, 'bark')], 12, 'bark', b=.015); shroom(p, .0, .74, 0, .13, .22, (.02, .01), 'capb', 2, 9, skirt=False); mat_(p, -.95, .1, tint=MINT); mat_(p, .95, .1, tint=HONEY)
    lamps(p, ((-1.10, 2.32, 2.05), (1.10, 2.32, 2.05)), .19)

@piece(**O2)
def t_falls(p):
    """behind the water: eight sides of river stone, two small roofs, a basin that never runs dry"""
    n = 8; h = TAU / 16; p.prism(ring(2.62, n, h), .16, 0, 'mossy', b=.04); p.prism(ring(2.36, n, h), .31, .14, 'stone', b=.03); steps_(p, 2.2, 1.5)
    for x, z in ring(1.92, n, h):
        with p.at(x, 0, z): p.lathe([(.12, 2.62), (.13, 1.4), (.15, .52), (.21, .48), (.23, .38), (.19, .34), (.24, .30)], 9, 'stone', soft=60, b=.012)
    for i in range(n):
        a = i * TAU / n
        with p.at(0, 0, 0, ry=a):
            z = 1.92 * math.cos(h); w = 2 * 1.92 * math.sin(h); p.box((0, 2.52, z), (w + .10, .24, .17), 'frieze', b=.015, fit=2, faces='yzZY'); p.box((0, 2.70, z), (w + .20, .12, .24), 'stone', b=.015, grain=0, faces='yzZY')
            if i not in (0, 1, 7): p.box((0, .82, z), (w - .24, .10, .13), 'stone', b=.015, grain=0); [p.box((x, .55, z), (.09, .46, .09), 'stone', b=0, faces='xXzZ') for x in (-.36, 0, .36)]
    crown(p, n, 2.72, 2.72, 3.75, 'rows', .26, 1.6, 1.05, 0, 'stone', 1., 1.75)
    for x, z in ring(.95, n, h): p.box((x, 3.92, z), (.10, .56, .10), 'stone', b=0, faces='xXzZ')
    p.prism(ring(.90, n, h), 4.16, 3.72, 'paper', side='plaster', b=0); crown(p, n, 1.55, 4.12, 5.05, 'rows', .20, 1.8, .06, 0, 'stone', 1., 1.55); p.lathe([(0, 5.55), (.05, 5.42), (.13, 5.30), (.05, 5.18), (.16, 5.08), (.18, 4.96)], 10, 'gold', b=.008, soft=50)
    p.lathe([(.46, .78, 'pool', dict(flat=.95)), (.60, .82), (.66, .78), (.62, .62), (.34, .44), (.40, .30)], 16, 'stone', b=.02); p.lathe([(0, .765), (.50, .765, 'pool', dict(flat=1.0))], 14)
    rock(p, -2.15, .10, 1.75, .36, .24, .30, 3, 'stone', 1, 6); rock(p, 2.3, .08, 1.4, .26, .18, .30, 5, 'stone', 1, 6); pad(p, -2.1, .30, 1.72, .24, .2, .06, 2)
    lamps(p, ((-.76, 2.36, 2.16), (.76, 2.36, 2.16)), .18)

@piece(**O)
def t_ember(p):
    """the lukewarm oven: a dome of bricks you can walk into, warm light low inside, a bell above the mouth"""
    r, h = 2.35, 2.95; p.lathe([(0, .30), (2.55, .30, 'brick', dict(flat=5.1)), (2.62, .27, 'clay'), (2.72, 0, 'clay')], 22, 'clay', b=.03); steps_(p, 2.45, 2.0, 2, 'brick')
    A = np.linspace(0, PI / 2 * .93, 9); prof = [(r, .30), (r, .75)] + [(r * math.cos(a) ** .85, .75 + (h - .75) * math.sin(a)) for a in A[1:]]
    shell(p, prof, 14 if p.lo else 26, course=.17 if not p.lo else .3, per=.42, hole=lambda x, y, z: (z > 0) & (np.abs(x) < 1.02) & (y < 1.55 + np.sqrt(np.maximum(0, 1.02 ** 2 - x ** 2)) * .92))
    with p.at(0, 1.50, 1.98): archway(p, .98, 0, -.22, .30, .22, 9 if p.lo else 13, leg=1.20)
    p.lathe([(2.42, .92), (2.50, .88), (2.50, .74), (2.42, .70)], 22, 'clay', b=.015, a0=.52, a1=TAU - .52)
    with p.at(0, 0, 0): p.lathe([(.30, 3.60), (.40, 3.56), (.40, 3.42), (.34, 3.38), (.42, 2.86)], 12, 'brick', b=.015); p.lathe([(0, 3.52), (.30, 3.52, 'ink', dict(flat=.6))], 10)
    crown(p, 4, .72, 3.92, 4.42, 'rows', .16, 1.6, .05, 0, 'lacquer', 1., .9, nu=4, nv=3); [p.box((a * .34, 3.74, b * .34), (.08, .42, .08), 'lacquer', b=0, faces='xXzZ') for a in (-1, 1) for b in (-1, 1)]
    p.lathe([(0, .42), (.40, .40, 'ember', dict(flat=.9)), (.55, .36, 'ember', dict(flat=1.2))], 14); p.lathe([(.55, .50), (.72, .50), (.76, .46), (.74, .30)], 16, 'clay', b=.02, tint=.92)
    pipe(p, [(-1.55, 2.92, 2.42), (0, 3.02, 2.42), (1.55, 2.92, 2.42)], .06, 'lacquer', 6)
    for a in (-1, 1): limb(p, [(a * 1.42, .1, 2.42), (a * 1.42, 1.5, 2.42), (a * 1.42, 3.05, 2.42)], [.10, .09, .085], 7, 'lacquer', tint=.95)
    with p.at(0, 2.42, 2.42): p.lathe([(0, .46), (.10, .45), (.17, .38), (.20, .20), (.23, .04), (.30, -.04), (.27, -.05), (.15, .2)], 12, 'bronze', b=.008, soft=50); pipe(p, [(0, .42, 0), (0, .60, 0)], .02, 'rope', 5)
    logs(p, -2.0, 0, 1.95, .56, 2.5, 2); pot(p, 2.15, 0, 1.95, .20, .44, 'bottle', 'glaze', .4, HONEY * .95, 10); pot(p, 2.42, 0, 1.55, .15, .26, 'pot', 'drip', 0, TEAL * .95, 9); mat_(p, -1.25, .15, tint=HONEY); mat_(p, 1.25, .15, tint=ROSE)
    lamps(p, ((-1.0, 2.90, 2.42), (1.0, 2.90, 2.42)), .19)

@piece(**O)
def t_crags(p):
    """the four winds: high and open, a steep roof, long cloths that show where the wind goes"""
    p.box((0, .15, 0), (4.3, .30, 4.3), 'stone', b=.05, n=(3, 1, 3), wear=.6, faces='xXzZY'); p.box((0, .305, 0), (3.2, .05, 3.2), 'medal', b=.01, faces='xXzZY'); steps_(p, 2.15, 1.9)
    q = 1.62
    for a in (-1, 1):
        for b in (-1, 1): post(p, a * q, b * q, .30, 3.25, .115, seg=9)
    for i in range(4):
        with p.at(0, 0, 0, ry=i * PI / 2):
            p.box((0, 3.10, q), (3.7, .20, .15), 'beam', b=.015, fit=(6, 1), n=(3, 1, 1)); [bracket(p, s * (q - .10), 2.98, q, .42, 0 if s < 0 else PI) for s in (-1, 1)]
            if i: p.box((0, .86, q), (3.0, .08, .10), 'lacquer', b=.012, grain=0); [p.box((x, .58, q), (.06, .50, .06), 'lacquer', b=0, faces='xXzZ') for x in (-1.0, -.5, 0, .5, 1.0)]
            c = (TEAL, HONEY, ROSE, VIOLET)[i]                                 # a cloth on every corner, blown to one side
            with p.at(-q - .16, 3.0, q + .16): p.skin(lambda u, v: (.42 * u - .20 + .10 * np.sin(v * 5 + i), -1.75 * v, .16 * np.sin(v * 6 + u * 2 + i) * v + .22 * v), 2 if p.lo else 3, 4 if p.lo else 9, 'silk', lambda x, y: (y * 1.75 / 3.2, .1 + x * .8), tint=c, both=True)
    hiproof(p, 2.45, 2.45, 0, 3.24, 5.25, w=.33, L=.62, E=.26, nt=3, hb=.07, ridge=.10, rafters=0, pw=2.1)
    p.lathe([(0, 5.62), (.10, 5.55), (.16, 5.42), (.10, 5.28), (.20, 5.20), (.22, 5.08)], 10, 'gold', b=.008, soft=50); pipe(p, [(0, 5.5, 0), (0, 6.35, 0)], .03, 'lacquer', 6)
    for i in range(4):
        with p.at(0, 6.0, 0, ry=i * PI / 2 + .4): pipe(p, [(0, 0, 0), (0, 0, .46)], .018, 'gold', 5); p.lathe([(0, .10), (.09, 0), (0, -.10)], 6, 'gold') if i % 2 else p.put('kite', [(0, -.13, .34), (0, .13, .34), (0, 0, .70)], [(1, 0, 0)], uv('kite', [.2, .8, .5], [.8, .8, .2]), 1., [[0, 1, 2]]); p.put('kite', [(0, -.13, .34), (0, .13, .34), (0, 0, .70)], [(-1, 0, 0)], uv('kite', [.2, .8, .5], [.8, .8, .2]), 1., [[0, 1, 2]])
    rock(p, 2.1, .1, 2.1, .34, .30, .28, 4, 'stone', 1, 7); rock(p, -2.2, .08, 1.9, .24, .2, .3, 8, 'stone', 1, 6); mat_(p, -.8, -.5, tint=SKY); mat_(p, .8, -.5, tint=SKY)
    lamps(p, ((-1.0, 2.88, q + .22), (1.0, 2.88, q + .22)), .19)

@piece(**O)
def t_moon(p):
    """the still lake: a round one of dark wood with a moon for a back wall"""
    p.lathe([(0, .30), (2.30, .30, 'slate', dict(flat=4.7)), (2.40, .27), (2.44, .16), (2.56, .13), (2.60, 0, 'mossy')], 24, 'stone', b=.025); steps_(p, 2.32, 1.6); D = (.52, .50, .74)
    k = len(p.f)
    for i, (x, z) in enumerate(ring(1.95, 8, TAU / 16)): post(p, x, z, .30, 2.70, .11, seg=9)
    for a0, y, t in ((0, 2.62, .24), (0, 2.80, .10)): p.lathe([(1.86, y + t / 2), (2.04 + (.08 if t < .2 else 0), y + t / 2), (2.04 + (.08 if t < .2 else 0), y - t / 2), (1.86, y - t / 2), (1.86, y + t / 2)], 24, 'lacquer', b=.012)
    for i in (3, 4, 5, 2, 6):
        with p.at(0, 0, 0, ry=i * TAU / 8): p.box((0, .80, 1.80), (1.30, .07, .09), 'lacquer', b=.01, grain=0); [p.box((x, .55, 1.80), (.05, .46, .05), 'lacquer', b=0, faces='xXzZ') for x in (-.4, 0, .4)]
    crown(p, 8, 2.85, 2.80, 4.30, 'rows', .22, 1.9, .06, 0, 'lacquer', 1., 2.6)
    dye(p, ('wood',), D, k)
    with p.at(0, 1.62, -1.62, rx=PI / 2): p.lathe([(0, .03), (.92, .03, 'moon', dict(flat=1.86))], 26, 'moon'); p.lathe([(.90, .06), (1.04, .05), (1.04, -.05), (.90, -.06)], 26, 'gold', b=.012); p.lathe([(.92, -.03), (0, -.03, 'moon', dict(flat=1.86))], 26, 'moon')
    p.lathe([(0, 4.86), (.10, 4.80), (.15, 4.68), (.10, 4.54), (.16, 4.46), (.20, 4.28)], 10, 'gold', b=.008, soft=50)
    p.lathe([(0, .385), (.62, .385, 'pool', dict(flat=1.3))], 16); p.lathe([(.62, .42), (.74, .42), (.78, .38), (.78, .30)], 18, 'stone', b=.015)
    gem(p, (2.05, -.05, 1.75), (.12, 1, .1), .13, .85, 'gemv', 6, 3); gem(p, (2.28, -.05, 1.55), (.3, 1, .05), .09, .55, 'gemt', 6, 5); gem(p, (-2.15, -.05, 1.65), (-.15, 1, .1), .11, .65, 'gemt', 6, 7); mat_(p, -1.2, .2, tint=VIOLET); mat_(p, 1.2, .2, tint=VIOLET)
    lamps(p, ((-.76, 2.44, 2.12), (.76, 2.44, 2.12)), .18)

if __name__ == '__main__':
    A = sys.argv[1:]; only = A[A.index('--only') + 1].split(',') if '--only' in A else None; rays = 10 if '--fast' in A else 36; items = []
    for name, (f, o, lo) in PIECES.items():
        if only and name not in only: continue
        n = []
        for l in (False, True):
            d = build(name, l, rays); n.append(sum(len(v[4]) for v in d.values())); items.append((name + ('_lo' if l else ''), d))
        d = items[-2][1]; a, b = np.min([v[0].min(0) for v in d.values()], 0), np.max([v[0].max(0) for v in d.values()], 0); print(f'{name:10s} tris {n}  {({k: len(v[4]) for k, v in d.items()})}  x {a[0]:.2f} {b[0]:.2f} y {a[1]:.2f} {b[1]:.2f} z {a[2]:.2f} {b[2]:.2f}', flush=True)
    d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('packed', len(d))
