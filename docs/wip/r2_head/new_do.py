"""WOLKENTUIN - the hairdos and the hats, one function each. H: the kit (hair_volume.Vol: hair as one closed soft body), p: the person.
mass = the body of the hair round the skull (hem = how low, open = where the face looks out), wisp / flow / comb = locks in it, ball = a big curl."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals, surface, RINGS, TURN
from hair_volume import SHAPE
from face_paint import uv, curve
L = np.linspace
def moved(rows, top=0., side=0., back=0., front=0.): return [(y + top * step(1.40, 1.50, y), x + side * (x > 0), a + front * (a > 0), b + back * (b > 0)) for y, x, a, b in rows]
F = lambda h, a, b, z: float(np.interp(h, [0, 1], [a, b]))
# the window of the face: height, half width, from which depth forwards it is open
def window(wide=0., low=.030, ear=False, line=0., hang=.0):
    """ear: the hair lies behind the ear; line: hairline higher (+); hang: narrower beside the cheeks"""
    e = [(1.280, .108 - hang, .010), (1.302, .150, -.030), (1.350, .150, -.034), (1.372, .150, -.014), (1.388, .110, .030)] if ear else [(1.300, .0955 - hang, .036), (1.355, .0985 - hang * .6, .044)]
    return [(.85, .092, low - .030), (1.16, .092, low - .026), (1.205, .078, low - .010), (1.245, .080 - hang, .030)] + e + [(1.408 + line * .5, .0925 + wide, .064), (1.432 + line, .072 + wide, .088), (1.448 + line, .044, .104), (1.459 + line, .004, .112), (1.475 + line, -.04, .12)]
def ends(b, T): return float(np.interp(abs(b), *zip(*T)))
MAN = [(0, 24), (30, 20), (52, 10), (62, 0), (72, -14), (82, -20), (90, -9), (100, -7), (112, -12), (124, -30), (140, -40), (180, -42)]
def crop(H, side=0., back=0., top=0., front=0., low=0., line=0., **k):
    """short hair: close at the ears and the neck"""
    H.shape(moved(SHAPE, side=side, back=back, top=top, front=front) + [(1.290, .1090 + side, .15, .118 + back), (1.250, .088 + side, .13, .098 + back), (1.200, .070, .1, .08)]); H.mass(lambda b: ends(b, MAN) + low * (abs(b) > 100), open=window(line=line), **k)

def bob(H, p, hem=-54., fr=True, side=.0):
    """a smooth bob to the chin, full below, tips curled in; a fringe"""
    H.shape(moved(SHAPE, side=.004 + side, back=.006) + [(1.290, .134 + side, .15, .146), (1.245, .137 + side, .14, .144), (1.215, .131 + side, .13, .136), (1.18, .118, .12, .120)]); H.mass(lambda b: hem + 3 * abs(np.sin(b * .05)), n=15, depth=.005, open=window(low=.006, hang=.004, line=.004), zig=2.)
    for f in (1, -1): H.flow([(f * 26, 60), (f * 58, 18), (f * 64, -14), (f * 62, -40), (f * 55, hem - 3, -.010)], .021, .012, form=(.5, 1., 1.1, 1., .75, .12)); H.flow([(f * 40, 70), (f * 82, 16), (f * 84, -20), (f * 82, hem + 6), (f * 78, hem - 3, -.012)], .026, .012, form=(.5, 1., 1.1, 1.05, .8, .2))
    if fr:
        for a, b, l, w in ((0, 7, -8, .050), (14, 25, -8, .050), (28, 43, -11, .048), (-14, -11, -9, .050), (-28, -29, -8, .050), (-38, -47, -12, .048), (6, 16, -5, .046), (-22, -20, -5, .046)): H.wisp(a, 74, b, l, w, lift=.001, t=.010, belly=.008, sink=-.004, form=(.7, 1., 1.05, 1.05, .95, .35), n=6)
def girl(H, p):
    H.shape(moved(SHAPE, side=.006, back=.010, top=.004) + [(1.290, .144, .15, .150), (1.250, .148, .14, .150), (1.220, .138, .12, .138), (1.18, .110, .10, .110)]); H.mass(lambda b: -44., n=13, depth=.009, open=window(low=.008, hang=.004, line=.006), zig=3., wave=(3., .003, 1.))
    for a, b, l, w in ((-2, 6, -2, .046), (12, 24, -3, .046), (24, 42, -7, .044), (-12, -14, -3, .046), (-24, -34, -5, .046), (-34, -50, -10, .042)): H.wisp(a, 72, b, l, w, lift=.006, t=.011, belly=.010, sink=-.004, form=(.7, 1., 1.05, .95, .6, .12), n=6)
    for a, b, l in ((-54, -60, -45), (54, 60, -45), (-78, -92, -48), (80, 94, -48), (-112, -128, -50), (114, 130, -50), (-150, -160, -50), (152, 166, -50), (180, 184, -51)): H.wisp(a, 22, b, l, .050, lift=.026, t=.014, belly=.004, form=(.4, .9, 1.1, 1., .6, .12))
    H.finish()
    A = [H.on(a, l, .009) for a, l in ((-90, -8), (-86, 14), (-76, 40), (-52, 64), (20, 78), (60, 62), (78, 38), (87, 12), (90, -8))]; n = 9 if not H.far else 5; C = curve(A, n); d = np.array([0, .25, -1.]) * .013; H.sheet(np.stack([C - d, C + d], 0), 'red', us=np.zeros(n), vs=np.zeros(2), made=1.)
    K = H.on(48, 62, .022); X, Y = unit(np.array([.90, -.42, .10])), unit(np.array([.42, .90, .10])); Z = np.cross(X, Y)
    for f in (1, -1):
        W = np.array([K + X * f * a + Y * b + Z * c for a, b, c in ((.004, .009, .004), (.034, .034, .000), (.070, .030, -.004), (.064, .000, .006), (.040, -.012, .006), (.004, -.009, .004), (.036, .010, .020))]); G = np.array([(i, (i + 1) % 6, 6) for i in range(6)]); N = normals(W, G)
        if N[6] @ Z < 0: G = G[:, ::-1]; N = -N
        U = np.broadcast_to(uv('red', 0., 0.), (7, 2)); H.add(W, N + Z * .3, G, U, [.70, .92, 1., 1., .88, .66, 1.05], 1.); H.add(W - Z * .004, -N - Z * .3, G[:, ::-1], U, .8, 1.)
    H.curl(K + Z * .004, .0125, n=Z, tile='red', h=1., key=True)
def waves(H, p, y1=-118.):
    """long soft waves from a side parting: before the shoulder on one side, behind the ear on the other"""
    s = p.get('part', 1.); q = 1 if s > 0 else -1; ap = 14. * s; H.shape(moved(SHAPE, side=.008, back=.008, top=.014) + [(1.290, .140, .15, .152), (1.200, .154, .13, .160), (1.10, .164, .118, .162), (1.00, .150, .10, .148), (.94, .12, .08, .12)])
    H.mass(lambda b: y1 + 20 + 8 * np.sin(b * .06), n=13, depth=.009, wave=(7., .007, 1.7), open={q: window(ear=True, low=.004, wide=-.004), -q: window(low=.004, hang=.004)}, zig=8.); W = lambda k: (8., .013, 1.7, k)
    for i, (l0, b, l, w) in enumerate(((34, 44, 8, .060), (46, 54, 4, .058), (60, 66, 14, .060))): H.wisp(ap, l0, ap - q * b, l, w, lift=-.002, t=.020, belly=.024 - .003 * i, sink=-.006, form=(.35, 1., 1.1, .9, .6, .25))      # swept over the brow
    H.flow([(ap - q * 30, 40), (-q * 56, 14), (-q * 63, -14), (-q * 60, -44), (-q * 57, -74), (-q * 50, -98, .004), (-q * 44, y1 - 2, .000)], .029, .018, wave=W(0.), form=(.5, 1., 1.1, 1.1, 1., .7, .12), n=14)
    H.flow([(ap - q * 50, 44), (-q * 76, 8), (-q * 80, -30), (-q * 78, -66), (-q * 72, -96, .006), (-q * 62, y1 - 10, .000)], .034, .019, wave=W(2.), form=(.5, 1., 1.1, 1.1, .9, .12), n=14)
    H.wisp(ap, 36, q * 62, 12, .054, lift=-.004, t=.014, belly=.010, form=(.35, 1., 1., .8, .5, .2)); H.wisp(ap, 52, q * 84, 14, .054, lift=.000, t=.014, belly=.008)
    H.flow([(q * 112, 4), (q * 112, -24), (q * 96, -48), (q * 78, -72), (q * 66, -96, .004), (q * 54, y1 - 6, .000)], .031, .018, wave=W(1.), form=(.6, 1., 1.1, 1.1, .8, .12), n=14)
    for a, k in ((-160, 0.), (-124, 1.), (124, 2.), (160, 3.), (195, 4.)): H.flow([(a * .9, 30), (a, -20), (a, -70), (a + 7, y1 - 10 + 8 * np.sin(k * 2), .004)], .038, .018, wave=(6., .014, 1.8, k), form=(.5, 1., 1.1, 1., .7, .14), n=14)
def straight(H, p):
    """long, straight and shining, a parting in the middle, behind both ears"""
    H.shape(moved(SHAPE, side=-.004, top=-.004) + [(1.290, .122, .144, .136), (1.200, .126, .12, .140), (1.00, .124, .100, .138), (.84, .114, .088, .130), (.76, .09, .07, .10)]); H.n = (1150, 185)
    H.mass(lambda b: -176. + 3 * np.sin(b * .1), n=20, depth=.004, open=window(ear=True, low=.002, wide=-.002, line=.002), zig=3.)
    for f in (1, -1):
        H.wisp(f * 1, 30, f * 52, 10, .040, lift=-.004, t=.011, belly=.008, sink=-.003, form=(.4, 1., 1.05, .9, .7, .4)); H.wisp(f * 1, 46, f * 74, 14, .046, lift=-.004, t=.011, belly=.007, form=(.4, 1., 1., .9, .7, .4)); H.wisp(f * 1, 64, f * 100, 18, .050, lift=-.004, t=.011, belly=.005)
        H.flow([(f * 116, 2), (f * 114, -26), (f * 98, -50), (f * 78, -76, .004), (f * 68, -108, .006), (f * 66, -140, .006), (f * 66, -158, .004)], .025, .013, form=(.6, 1., 1.1, 1.1, 1., .7, .12), n=14)
    for a in (-160, -126, 126, 160, 180): H.flow([(a * .92, 40), (a, -20), (a, -100), (a, -180, .004)], .032, .013, form=(.5, 1., 1., 1., .8, .16), n=9)
def tuft(H, R, seed=0, **k):
    """locks that lie over each other: (from turn, height, to turn, height, width, lift, bend)"""
    for a, l, b, m, w, up, v in R: H.wisp(a, l, b, m, w, lift=up, t=w * .27, belly=.008, bend=v, form=(.5, .95, 1.1, .95, .6, .10), n=6, **k)
def messy(H, p, hat=False):
    """a boy's hair: thick soft locks that go their own way, tips to the brows"""
    o = p.get('fringe', 6.); d = p.get('drop', 0.); r = H.rng; j = lambda q: (r.random() - .5) * q
    if hat: H.shape(moved(SHAPE, side=-.004, back=-.004, top=-.010) + [(1.290, .112, .15, .126), (1.250, .090, .13, .104), (1.200, .070, .1, .08)]); H.mass(lambda b: ends(b, MAN) - 3, n=13, depth=.008, open=window(), zig=6.)
    else: crop(H, side=.008, back=.010, top=.022, n=11, depth=.010, zig=6.)
    tuft(H, [(o + 2, 66, o + 14, -6 - d, .050, .006, 7), (o + 14, 66, o + 34, -4 - d, .052, .010, 9), (o + 26, 62, o + 52, -9 - d, .048, .010, 9), (o - 6, 66, o - 10, -8 - d, .050, .008, -4), (o - 18, 64, o - 32, -5 - d, .052, .008, -8), (o - 30, 62, o - 54, -10 - d, .048, .010, -9), (o - 1, 60, o + 3, -1 - d, .032, .014, 3)])
    for f in (1, -1): tuft(H, [(f * 60, 40, f * 72, -22, .036, .003, f * 3), (f * 78, 46, f * 92, -5, .050, .026, f * 6), (f * 100, 40, f * 118, -14, .052, .028, f * 6), (f * 128, 30, f * 142, -42, .052, .010, f * 6), (f * 158, 26, f * 168, -46, .050, .008, f * 4)])
    if not hat: tuft(H, [(-20, 80, -62, 22, .060, .024, -8), (30, 80, 72, 24, .060, .024, 8), (-70, 76, -112, 18, .062, .028, -10), (80, 76, 124, 20, .062, .028, 10), (-130, 76, -156, 8, .064, .026, -8), (150, 76, 176, 4, .064, .026, 8), (10, 74, 40, 52, .044, .026, 6), (-10, 80, -34, 54, .044, .024, -6), (170, 86, 140, 56, .050, .028, 6), (-150, 86, -100, 58, .050, .026, -6)])
def short(H, p, hat=False):
    crop(H, side=-.006, back=-.008, top=-.004, n=16, depth=.003, zig=1.)
    if not hat:
        for a, b, l in ((-46, -34, 12), (-32, -12, 17), (-14, 12, 18), (4, 34, 14), (22, 54, 7)): H.wisp(a, 74, b, l, .054, lift=.012, t=.016, belly=.014, bend=-8, form=(.5, 1., 1.1, 1., .7, .25), n=6)
        for f in (1, -1): H.wisp(f * 40, 86, f * 84, 14, .064, lift=-.002, t=.013, belly=.004); H.wisp(f * 90, 86, f * 126, 6, .064, lift=-.002, t=.013, belly=.004)
def silver(H, p):
    """thick silver waves, brushed up from the forehead and back"""
    crop(H, side=.006, back=.008, top=.018, low=-5., line=.004, n=11, depth=.008, zig=5.)
    for a, b, c, l, w in ((-4, -26, -62, 20, .056), (-18, -46, -86, 10, .054), (8, 10, 26, 40, .054), (14, 34, 66, 16, .058), (28, 56, 92, 8, .052), (-32, -62, -100, 2, .048)): H.flow([(a, 24, -.008), (a + (b - a) * .4, 40, .018), (b, 50, .024), (b + (c - b) * .6, 38, .018), (c, l, .018)], w * .5, .015, form=(.6, 1., 1.1, 1., .7, .14), n=8)
    for f in (1, -1): tuft(H, [(f * 60, 40, f * 73, -20, .034, .003, f * 3), (f * 80, 50, f * 104, -4, .052, .020, f * 6), (f * 106, 44, f * 126, -20, .054, .022, f * 6), (f * 132, 34, f * 146, -48, .054, .014, f * 6), (f * 160, 30, f * 172, -52, .052, .012, f * 4)])
    tuft(H, [(-60, 84, -108, 32, .064, .020, -8), (70, 84, 120, 34, .064, .020, 8), (-130, 82, -156, 18, .064, .020, -8), (150, 82, 178, 14, .064, .020, 8)])
def curls(H, p):
    """short round brown curls, close at the sides"""
    crop(H, side=-.004, back=-.002, top=.0, line=.004); r = H.rng
    for i, (a, l, q) in enumerate([(-52, 14, 21), (-36, 23, 23), (-18, 27, 24), (1, 26, 25), (20, 27, 24), (38, 22, 23), (54, 13, 21), (-44, 42, 25), (-16, 46, 27), (14, 47, 27), (42, 42, 25), (0, 68, 28)] + [(f * a, l, q) for f in (1, -1) for a, l, q in ((72, 18, 21), (78, 40, 25), (96, 12, 22), (106, 36, 26), (124, 14, 24), (136, 40, 26), (152, 12, 24), (60, 64, 26), (120, 64, 27), (146, -14, 20), (120, -8, 18))] + [(180, 22, 25), (180, 50, 27), (178, -14, 21)] + [(f * a, l, 19) for f in (1, -1) for a, l in ((132, -26), (156, -30), (172, -32), (164, -8), (108, 0))]): H.ball(a + (r.random() - .5) * 7, l + (r.random() - .5) * 5, q / 1000, o=-.10, k=.004)
def puffs(H, p):
    """soft waves swept from a side parting, big round curls round the jaw and the neck"""
    ap = 16.; r = H.rng; H.shape(moved(SHAPE, side=.004, top=.004, back=.006) + [(1.290, .134, .15, .142), (1.250, .126, .13, .132), (1.215, .104, .1, .11), (1.18, .08, .08, .09)]); H.mass(lambda b: -38., n=9, depth=.008, open=window(low=.020, hang=.0), wave=(4., .004, 1.2))
    for l0, b, l, w in ((32, -50, 4, .064), (46, -64, -4, .062), (62, -84, 6, .062)): H.wisp(ap, l0, b, l, w, lift=.006, t=.018, belly=.018, bend=5, form=(.4, 1., 1.1, 1., .8, .4))
    for l0, b, l, w in ((32, 54, 6, .054), (50, 72, 4, .058)): H.wisp(ap, l0, b, l, w, lift=.006, t=.017, belly=.014, form=(.4, 1., 1.1, 1., .8, .4))
    for a, l, q in [(f * a, l, z) for f in (1, -1) for a, l, z in ((64, -10, .028), (62, -28, .029), (80, -22, .036), (82, -40, .031), (106, -12, .036), (110, -36, .038), (138, -20, .038), (140, -42, .036), (90, 4, .032), (166, -38, .038), (122, 6, .034), (160, -6, .036))] + [(180, -20, .038)]: H.ball(a + r.random() * 5, l + r.random() * 3, q, o=-.22, k=.007)
def fade(H, p):
    """short tight curls on top, shaved close at the sides"""
    H.shape(moved(SHAPE, side=-.0145, back=-.018, top=-.004, front=-.006) + [(1.290, .098, .14, .106), (1.240, .078, .12, .088), (1.190, .07, .1, .08)]); H.mass(lambda b: ends(b, MAN) + 1, open=window(line=-.002), tile='fade'); r = H.rng; z = H.on; H.n = (1300, 190)
    R = [(a, 26 - 5 * (a / 56) ** 2) for a in L(-54, 54, 8)] + [(a, 26) for a in (74, 96, 118, 142, 168, -166, -142, -118, -96, -74)] + [(a, 46) for a in (-60, -34, -10, 14, 38, 64, 92, 122, 152, 180, -152, -122, -92)] + [(a, 66) for a in (-30, 30, 90, 150, -150, -90)] + [(0, 84)]
    for a, l in R: H.ball(z(a + r.random() * 6 - 3, l + r.random() * 4 - 2, .008), None, .0195 + .003 * r.random(), o=0., k=.003, tile='curls')
def afro(H, p):
    """a big round cloud of curls to the shoulders"""
    r = H.rng; H.shape([(1.602, 0, 0, 0), (1.594, .060, .056, .068), (1.566, .112, .104, .120), (1.520, .150, .138, .156), (1.460, .174, .152, .180), (1.390, .182, .150, .188), (1.320, .176, .134, .182), (1.260, .158, .114, .164), (1.215, .130, .09, .134), (1.18, .08, .07, .08)]); H.mass(lambda b: -58., open=window(low=.020, line=-.004, hang=.004), out=-.012); H.n = (1450, 200)
    for f in (1, -1):
        for a, l in ((60, -12), (64, -30), (66, -48), (84, -58), (104, -60)): H.ball(H.on(f * a, l, -.016), None, .032, o=0., k=.004)
    R = [(-50, -2), (-40, 11), (-26, 19), (-9, 22), (9, 22), (26, 19), (40, 11), (52, -4)]
    for a, l in R: H.ball(H.on(a, l, -.022), None, .025 + .004 * r.random(), o=0., k=.004, tile='curl')
    n = 74; i = np.arange(n) + .5; h = 1 - 1.72 * i / n; a = np.degrees(i * 2.399963) % 360
    for x, y in zip(a, h):
        b = (x + 180) % 360 - 180; l = np.degrees(np.arcsin(np.clip(y, -1, 1))); l = l if l > 0 else l * 1.15
        if abs(b) < 58 and l < 30: continue
        if abs(b) < 62 and l < -30: continue
        H.ball(b, l, .031 + .007 * r.random(), o=-.25, k=.004, tile='curl')
def longcurls(H, p):
    """long dark curls, loose to the front, a small knot on top"""
    r = H.rng; H.shape(moved(SHAPE, side=.004, top=.006, back=.004) + [(1.290, .140, .15, .150), (1.200, .150, .13, .160), (1.10, .152, .118, .160), (1.02, .134, .100, .144), (.96, .10, .08, .12)]); H.n = (1500, 200)
    H.mass(lambda b: -98. + 6 * np.sin(b * .07), open=window(low=.004, line=.004), out=-.010)
    for i, (l0, b, l) in enumerate(((30, -44, 9), (44, -62, 6), (60, -88, 14), (30, 42, 9), (44, 60, 6), (60, 88, 14))): H.wisp(4, l0, b, l, .054, lift=.008, t=.018, belly=.018, bend=6 * (-1) ** i, form=(.4, 1., 1.1, 1., .8, .4), wave=(4., .004, 1.5, i))
    n = 64; i = np.arange(n) + .5; a = (i * 137.508) % 236 + 62; l = 26 - 132 * i / n
    for x, y in zip(a, l): H.ball(x + r.random() * 5, y, .032 + .008 * r.random(), o=.02, k=.004, tile='curl')
    for f in (1, -1):
        for x, y in ((66, 6), (64, -14), (62, -34), (62, -54), (60, -74), (56, -92), (72, -104)): H.ball(H.on(f * (x + r.random() * 4), y, -.004), None, .032 + .005 * r.random(), o=0., k=.004)
        H.flow([(f * 24, 26, .004), (f * 45, 8, .010), (f * 54, -18, .010), (f * 53, -40, .012)], .011, .010, form=(.7, 1., 1., .8, .2), wave=(5., .009, 2.6, f), n=16, k=.003)
    for x, y, q in ((180, 58, .032), (156, 50, .026), (204, 50, .026), (180, 40, .026)): H.ball(H.on(x, y, .012), None, q, o=0., k=.005)
def bun(H, p):
    """combed back into a low bun"""
    H.shape(moved(SHAPE, side=-.008, back=-.010, top=-.006) + [(1.290, .102, .14, .114), (1.240, .080, .12, .092), (1.190, .07, .1, .08)]); H.mass(lambda b: ends(b, [(0, 24), (30, 20), (52, 10), (62, 0), (72, -10), (84, -9), (100, -7), (112, -14), (128, -34), (180, -40)]), open=window(line=.002))
    for f in (1, -1):
        for a, l, b in ((3, 26, 174), (16, 25, 172), (32, 22, 170), (48, 14, 168), (62, 2, 168), (82, -4, 170), (110, -10, 172), (140, -30, 176)): H.wisp((f * a, l), 0, f * b, 14 - a * .06, .034, lift=-.004, t=.010, belly=.005, form=(.8, 1., 1.1, 1.05, .9, .7), n=9)
        H.wisp(f * 40, 20, f * 60, -34, .016, lift=.006, t=.008, belly=.012, bend=f * 5, form=(.6, 1., 1., .9, .5, .12))
    K = H.on(180, 14, .024); H.ball(K, None, .046, o=0., k=.004, squash=.80, tile='curl')
    for i in range(3): t = i * np.pi * .667 + .3; H.ball(K + [np.cos(t) * .026, np.sin(t) * .026, -.006], None, .031, o=0., k=.003, tile='curl')
def shortbob(H, p):
    bob(H, p, hem=-44., fr=False, side=-.002)
    for a, b, l, w in ((-22, -6, 10, .050), (-22, 16, 6, .052), (-22, 38, -1, .052), (-24, 58, -8, .048), (-28, -44, 0, .050), (-32, -60, -10, .046)): H.wisp(a, 70, b, l, w, lift=.000, t=.012, belly=.012, sink=-.004, bend=4, form=(.6, 1., 1.1, 1., .8, .25), n=7)

