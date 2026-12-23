"""WOLKENTUIN - the hairdos and the hats, one function each. H: the kit (hair_kit.py), p: the person."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals, surface, RINGS, TURN
from hair_kit import SHAPE
from face_paint import uv, curve
L = np.linspace
def moved(rows, top=0., side=0., back=0., front=0., full=1.):
    """the big shape, a bit changed. full < 1: rounder shoulders of the hair"""
    f = lambda y, v: v * (max(1 - ((y - 1.40) / .188) ** 2, 0) ** .5) ** (full - 1.) if y > 1.40 and v > 0 else v
    return [(y + top * step(1.40, 1.58, y), f(y, x) + side * (x > 0), f(y, a) + front * (a > 0), f(y, b) + back * (b > 0)) for y, x, a, b in rows if y > 1.30]
line = lambda b: 21. - 20. * (abs(b) / 62.) ** 2                                    # the hairline in front (turn within 62)
def short_hem(b, low=-40., ear=-15., front=0.): b = abs(b); return float(np.interp(b, [0, 30, 58, 64, 74, 84, 104, 120, 132, 180], [21 + front, 16 + front, 6 + front, -6, -17, ear + 1, ear + 1, -26, low, low]))
def sides(H, tile='back', low=-40., n=7, rows=3, depth=.004, out=-.003, **k): H.shell(63, 297, n, lambda b: short_hem(b, low), root=lambda b: (b, 36.), zig=.6, rows=rows, depth=depth, out=out, tuck=-.006, tile=tile, mid=.002, sink=-.004, **k)

def bob(H, p, hem=-53., side=.010, n=8, flick=0., fr=True, zig=3.4, tuck=-.012):
    H.shape(moved(SHAPE, side=side * .5, back=.004, top=.002) + [(1.290, .134 + side * .5, .150, .140), (1.240, .138 + side * .5, .140, .138), (1.205, .134 + side * .5, .120, .130), (1.10, .10, .10, .10)]); H.shell(50, 310, n, lambda b: hem, zig=zig, rows=6, depth=.009, tuck=tuck, flick=flick, mid=.004); H.inside(72, 288, -14, hem + 6)
    for f in (1, -1): H.wisp(f * 30, 74, f * 53, hem - 1, .044, lift=-.004, t=.012, belly=.012, seg=5, form=(.5, 1., 1., .85, .25), key=True)
    if fr: H.shell(-54, 54, 6, lambda b: -5.5 - 2.5 * (b / 54) ** 2, zig=2.6, rows=4, depth=.009, tuck=-.006, mid=.008, tile='lock', key=True); H.wisp(6, 78, 15, -8, .034, lift=.002, t=.011, belly=.013, bend=-3, form=(.4, 1., .85, 0.), tile='lock'); H.wisp(-10, 78, -28, -7, .030, lift=.002, t=.010, belly=.012, bend=3, form=(.4, 1., .85, 0.), tile='lock')
def girl(H, p):
    H.shape(moved(SHAPE, side=.008, back=.008, top=.004) + [(1.290, .144, .150, .146), (1.250, .148, .140, .146), (1.205, .134, .120, .130), (1.10, .10, .10, .10)]); H.shell(52, 308, 8, lambda b: -42., zig=7, rows=5, depth=.016, flick=.018, mid=.006); H.inside(72, 288, -14, -36)
    H.shell(-54, 54, 5, lambda b: 1 - 5.5 * abs(b - 12) / 60, root=lambda b: (16, 86), zig=3.6, rows=4, depth=.012, tuck=-.004, mid=.012, tile='lock', key=True)
    for f in (1, -1): H.wisp(f * 34, 60, f * 57, -46, .040, lift=.014, t=.013, belly=.012, seg=5, form=(.5, 1., .95, .7, 0.), key=True)
    for a, b, l in ((-74, -96, -44), (76, 98, -45), (-112, -136, -46), (118, 142, -46), (166, 186, -47)): H.wisp(a, 10, b, l, .046, lift=.026, t=.014, seg=3, key=abs(a) < 80)
    # the bow and its ribbon
    A = [H.on(a, l, .006) for a, l in ((-88, -14), (-84, 12), (-74, 40), (-50, 66), (20, 80), (62, 62), (78, 38), (86, 10), (89, -14))]; n = 9 if not H.far else 4; C = curve(A, n); d = np.array([0, .25, -1.]) * .013; H.sheet(np.stack([C - d, C + d], 0), 'red', us=np.zeros(n), vs=np.zeros(2), made=1.)
    K = H.on(48, 62, .018); X, Y = unit(np.array([.90, -.42, .10])), unit(np.array([.42, .90, .10])); Z = np.cross(X, Y)
    for f in (1, -1):
        W = np.array([K + X * f * a + Y * b + Z * c for a, b, c in ((.004, .009, .004), (.034, .034, .000), (.070, .030, -.004), (.064, .000, .006), (.040, -.012, .006), (.004, -.009, .004), (.036, .010, .020))]); F = np.array([(i, (i + 1) % 6, 6) for i in range(6)]); N = normals(W, F)
        if N[6] @ Z < 0: F = F[:, ::-1]; N = -N
        U = np.broadcast_to(uv('red', 0., 0.), (7, 2)); H.add(W, N + Z * .3, F, U, [.70, .92, 1., 1., .88, .66, 1.05], 1.); H.add(W - Z * .004, -N - Z * .3, F[:, ::-1], U, .8, 1.)
    H.curl(K + Z * .004, .0125, n=Z, tile='red', h=1., key=True)
def waves(H, p, y1=-122.):
    """long and wavy from a side parting; on the side of the parting it goes behind the ear"""
    s = p.get('part', 1.); q = 1 if s > 0 else -1; ap = 13. * s; H.shape(moved(SHAPE, top=.008, side=.006, back=.004) + [(1.290, .132, .150, .148), (1.200, .146, .128, .158), (1.10, .156, .110, .162), (.99, .146, .094, .150), (.90, .10, .08, .12)]); w = p.get('wave', 8.)
    H.drape(ap, -q, 4, lambda b: y1 + 26 * step(110, 70, b), e0=60., l0=25, zig=14, rows=9, depth=.018, tuck=0., mid=.010, wave=(w, .013, 1.45)); H.drape(ap, q, 4, lambda b: y1 + 20 * step(125, 100, b), e0=106., l0=25, zig=14, rows=9, depth=.016, tuck=0., mid=.008, wave=(w * .9, .012, 1.45), ear=True)
    H.inside(76, 284, -14, -78, rows=2)
    H.wisp(ap, 27, -q * 60, -30, .056, lift=.012, t=.018, belly=.020, seg=6, bend=q * 3, form=(.3, .9, 1., .85, .6, 0.), tile='lock', key=True); H.wisp(ap, 27, q * 74, -4, .042, lift=.002, t=.014, belly=.014, seg=5, form=(.3, .9, 1., .8, 0.), tile='lock', key=True)
    for W in ([(-q * a, l) for a, l in ((56, 10), (60, -20), (62, -52), (60, -78), (66, y1 + 24))], [(q * a, l) for a, l in ((120, -6), (116, -34), (100, -56), (78, -76), (70, y1 + 20))]): # and before the shoulders
        W = curve(W, 11); u = L(0, 1, 11); v = 7. * np.sin(u * 9.5) * step(.1, .4, u); H.lock([H.on(x + j, y, .004 + .012 * np.sin(t * 9.5 + 2)) for (x, y), j, t in zip(W, v, u)], .062, .018, form=(.4, .9, 1., 1., .85, .55, 0.), seg=7, key=True, closed=True)
    H.wisp(ap, 46, ap - q * 66, 6, .054, lift=.004, belly=.016, form=(.3, 1., .9, 0.), tile='lock'); H.wisp(ap, 56, ap + q * 58, 8, .048, lift=.004, belly=.014, form=(.3, 1., .9, 0.), tile='lock')
def straight(H, p):
    """long, straight, shining, a parting in the middle, behind both ears"""
    H.shape(moved(SHAPE, side=-.004, top=-.002) + [(1.290, .122, .144, .134), (1.200, .124, .116, .138), (1.00, .122, .100, .138), (.84, .112, .088, .130), (.70, .10, .08, .12)])
    for f in (1, -1): H.drape(0., f, 5, lambda b: -178. + 18 * step(125, 100, b), e0=104., l0=24, zig=2.5, rows=8, depth=.007, tuck=-.004, mid=.005, ear=True); H.wisp(0, 26, f * 72, -4, .034, lift=.000, t=.011, belly=.009, seg=5, form=(.3, .9, 1., .8, 0.), tile='lock', key=True); H.lock([H.on(f * x, y, z) for x, y, z in ((120, -8, -.004), (117, -34, .000), (104, -56, .004), (84, -78, .008), (72, -104, .006))], .050, .013, form=(.5, 1., 1., .9, .6, 0.), seg=6, key=True, closed=True)
    H.inside(76, 284, -12, -84, rows=2)
def messy(H, p, hat=False):
    r = H.rng; o = p.get('fringe', 6.); k = p.get('drop', 0.); H.shape(moved(SHAPE, top=.006, side=.000, back=.000, full=.86) + [(1.290, .108, .15, .120), (1.240, .080, .13, .092), (1.190, .07, .1, .08)]); H.cap(lambda b: short_hem(b, -38, front=-2), rows=3); j = lambda s: (r.random() - .5) * s
    for a in (-164, -136, 136, 164, 180): H.wisp(a, 22 + j(6), a + j(16), -44 + j(5), .054, lift=.007, t=.014, seg=3, key=a == 180)                            # nape
    for f in (1, -1): H.wisp(f * 84, 30, f * 73, -20 + j(4), .036, lift=.003, t=.011, seg=3, key=True); H.wisp(f * 104, 30, f * 120, -22 + j(4), .052, lift=.014, t=.014, seg=3, bend=f * 5)
    for i, a in enumerate((-78, -112, -146, 180, 146, 112, 78)): f = 1 if a > 0 else -1; H.wisp(a - f * 10, 60, a + f * (12 + j(14)), -6 + j(12), .070, lift=.022 + j(.008), t=.018, belly=.009, seg=4, bend=f * (6 + j(8)), key=i % 2 == 0)     # round the head
    if not hat:
        for i, a in enumerate((-56, -108, -160, 150, 98, 46)): f = 1 if a > 0 else -1; H.wisp(a - f * 40, 88, a + f * (14 + j(16)), 24 + j(12), .074, lift=.018 + j(.008), t=.020, belly=.012, seg=4, bend=f * (8 + j(8)), key=i % 2 == 0)     # on top
        for a, b in ((-30, -86), (40, 100), (170, 110)): H.wisp(a, 70, b, 56, .034, lift=.032, t=.013, belly=.014, seg=3)
    t = 50 if not hat else 34; e = .022 if not hat else .006
    for i, (a, b, l, w, v) in enumerate(((o + 5, o + 22, -5 - k, .046, 6), (o + 16, o + 44, -3 - k, .052, 9), (o + 30, o + 58, -12 - k, .044, 8), (o - 5, o - 20, -7 - k, .048, -6), (o - 16, o - 44, -4 - k, .054, -9), (o - 30, o - 62, -13 - k, .046, -8), (o + 1, o + (6 if k else 9), 4 - k * 2.4, .030, 4), (o - 2, o - 9, -10 - k * .6, .026, -7))): H.wisp(a * .9, t + 8 * (i % 3), b, l + j(3), w, lift=.004 + .006 * (i % 2), t=.018, belly=e - .004 * (i % 2), seg=4, bend=v, tile='lock', key=i < 6)
def short(H, p, hat=False):
    H.shape(moved(SHAPE, side=-.008, back=-.010, top=-.006, front=-.002, full=.9) + [(1.290, .102, .14, .112), (1.240, .076, .12, .086), (1.190, .07, .1, .08)]); sides(H, 'fade', n=6, rows=2)
    if hat: H.shell(-64, 64, 5, lambda b: 9 - 8 * (b / 62) ** 2, zig=2.5, rows=2, depth=.006, out=-.012, root=lambda b: (b, 26), tile='lock', tuck=.004, sink=0., key=False)
    else:
        H.cap(lambda b: float(np.interp(abs(b), [0, 60, 70, 180], [17, 3, 6, 4])), cols=10, rows=2, out=-.004, key=False); r = H.rng
        for i, (a, b, l) in enumerate(((-52, -30, 9), (-38, -8, 15), (-20, 14, 16), (0, 34, 12), (22, 56, 5), (40, 74, 2))): H.wisp(a, 66, b, l, .052, lift=.008, t=.020, belly=.018, seg=4, bend=-8, tile='lock', key=True)
        for i, a in enumerate((-70, -104, -140, 180, 140, 104, 70)): H.wisp(a * .7, 86, a + (14 if a > 0 else -14), 6, .068, lift=.004, t=.015, belly=.008, seg=3, key=i % 2 == 0)
def silver(H, p):
    r = H.rng; j = lambda s: (r.random() - .5) * s; H.shape(moved(SHAPE, top=.008, side=.004, back=.004) + [(1.290, .114, .14, .132), (1.240, .094, .12, .108), (1.190, .07, .1, .08)]); H.cap(lambda b: short_hem(b, -42), rows=3, shade=.80)
    for a in (-166, -138, 138, 166, 180): H.wisp(a, 16, a + j(20), -47 + j(4), .054, lift=.010, t=.015, seg=3, key=abs(a) == 180, tile='lock')
    for f in (1, -1): H.wisp(f * 82, 34, f * 77, -20, .034, lift=.002, t=.011, seg=3, key=True, tile='lock'); H.wisp(f * 100, 34, f * 122, -26, .052, lift=.018, t=.016, seg=4, bend=f * 5, tile='lock')
    for i, a in enumerate((-92, -122, -152, 180, 152, 122, 92)): f = 1 if a > 0 else -1; H.wisp(a - f * 14, 62, a + f * (14 + j(10)), -8 + j(10), .062, lift=.024, t=.020, belly=.010, seg=4, bend=f * 6, key=i % 2 == 0, tile='lock')
    for i, (a, b, c, l) in enumerate(((-6, -34, -74, 14), (-16, -52, -92, 6), (4, -20, -64, 30), (14, 40, 78, 12), (24, 56, 94, 4), (8, 26, 66, 30))): # up from the forehead, over, and down at the side
        P = [H.on(a, 21, -.006), H.on(a + (b - a) * .30, 33, .020), H.on(b, 40, .026), H.on(b + (c - b) * .6, 32, .020), H.on(c, l, .022)]; H.lock(P, .056, .020, form=(.55, 1., 1., .85, 0.), seg=5, key=True, tile='lock')
    for i, a in enumerate((-50, -88, -130, -172, 146, 104, 62)): f = 1 if a > 0 else -1; H.wisp(a - f * 40, 88, a + f * 18, 26 + j(8), .072, lift=.014, t=.020, belly=.012, seg=4, bend=f * 6, key=i % 2 == 0, tile='lock')
def curls(H, p):
    """short brown curls, close at the sides"""
    r = H.rng; H.shape(moved(SHAPE, top=.000, side=.000, back=-.004, full=.72) + [(1.290, .102, .14, .112), (1.240, .078, .12, .088), (1.190, .07, .1, .08)]); sides(H, 'fade', n=6, rows=2); H.fuzz(-180, 180, 14, lambda b: float(np.interp(abs(b), [0, 40, 62, 80, 120, 180], [19, 13, 4, 2, -2, -6])), rows=5, bump=.010, out=.000)
    R = [(-57, 6, 22), (-42, 16, 25), (-24, 22, 26), (-4, 21, 27), (15, 23, 26), (34, 18, 25), (53, 7, 23)] + [(f * a, l, z) for f in (1, -1) for a, l, z in ((78, 8, 26), (84, 34, 28), (70, 58, 28), (108, 2, 25), (122, 26, 28))] + [(156, 4, 26), (-158, 6, 26), (180, 26, 28), (-28, 74, 28), (150, 66, 28)]
    for i, (a, l, z) in enumerate(R): H.curl(H.on(a + r.random() * 8 - 4, l + r.random() * 5 - 2, -.004), (z + 3 * r.random()) / 1000, tile='curl', h=.80, turn=r.random() * 3, squash=1. + .25 * r.random(), key=i < 7 or i % 3 == 0)
def puffs(H, p):
    """soft waves to the jaw, swept from a side parting, big round curls below"""
    ap = 16.; r = H.rng; H.shape(moved(SHAPE, side=.008, top=.004, back=.008) + [(1.290, .142, .15, .148), (1.240, .134, .13, .136), (1.190, .10, .1, .10)])
    for f in (1, -1): H.drape(ap, f, 4, lambda b: -37., e0=60., l0=25, zig=2, rows=6, depth=.018, tuck=-.014, mid=.010, wave=(4., .006, 1.2))
    H.inside(76, 284, -14, -40)
    H.wisp(ap, 28, -50, 0, .058, lift=.010, t=.020, belly=.022, seg=5, bend=5, form=(.3, .9, 1., .8, 0.), tile='lock', key=True); H.wisp(ap, 44, -62, -8, .058, lift=.014, t=.020, belly=.020, seg=5, bend=4, form=(.3, .9, 1., .8, 0.), tile='lock', key=True); H.wisp(ap, 28, 56, 2, .046, lift=.012, t=.018, belly=.018, seg=4, form=(.3, .9, 1., 0.), tile='lock', key=True)
    for i, (a, l, z) in enumerate([(f * a, l, z) for f in (1, -1) for a, l, z in ((66, -22, .030), (62, -40, .026), (84, -34, .036), (110, -26, .036), (114, -46, .033), (142, -36, .040), (92, -8, .028), (166, -46, .034))] + [(180, -26, .038)]): H.curl(H.on(a, l + r.random() * 4, -.004), z, tile='curl', h=.72, turn=r.random() * 3, squash=1.12, key=i % 2 == 0)
def fade(H, p):
    r = H.rng; H.shape(moved(SHAPE, top=.004, side=-.006, back=-.010, front=-.002, full=.62) + [(1.290, .100, .14, .112), (1.240, .076, .12, .086), (1.190, .07, .1, .08)]); sides(H, 'fade', low=-36., n=6, rows=2, depth=0., out=-.007); H.fuzz(-180, 180, 12, lambda b: float(np.interp(abs(b), [0, 45, 60, 80, 180], [18, 14, 10, 8, 6])), rows=4, bump=.005, out=.001, vs=1.)
    R = [(a, 20 - 6 * (a / 56) ** 2) for a in L(-56, 56, 8)] + [(a, 14) for a in (76, 98, 122, 148, 174, -160, -134, -110, -86)] + [(a, 40) for a in (-36, 10, 50)] + [(a, 50) for a in (104, 156, -146, -92)] + [(0, 66), (120, 72), (-120, 72)]
    for i, (a, l) in enumerate(R): H.curl(H.on(a + r.random() * 6 - 3, l + r.random() * 3, .004), .0185 + .004 * r.random(), tile='curls', h=.95, turn=r.random() * 3, key=i % 3 == 0)
def afro(H, p):
    r = H.rng; H.shape([(1.618, 0, 0, 0), (1.608, .06, .06, .07), (1.575, .118, .11, .126), (1.520, .160, .142, .164), (1.450, .184, .156, .188), (1.380, .192, .152, .196), (1.310, .186, .136, .188), (1.250, .166, .114, .166), (1.200, .130, .09, .13), (1.15, .08, .07, .08)]); hm = lambda b: float(np.interp(abs(b), [0, 26, 44, 52, 62, 180], [19, 16, 6, -20, -52, -56])); H.fuzz(-180, 180, 16, hm, rows=7, bump=.012, out=lambda b, l: -.006 - .046 * float(step(66, 50, abs(b)) * step(8, -12, l)))
    H.inside(58, 302, -2, -46, cols=8, rows=1, out=-.012)
    R = [(-52, -4), (-42, 9), (-26, 17), (-8, 21), (11, 20), (28, 16), (43, 8), (52, -6)] + [(f * a, l) for f in (1, -1) for a, l in ((66, -20), (68, -44), (92, -54), (94, -24), (84, 6), (74, 32))] + [(-30, 60), (40, 62), (180, 66), (150, -50), (-150, -50)]
    for i, (a, l) in enumerate(R): H.curl(H.on(a + r.random() * 6 - 3, l + r.random() * 4 - 2, -.014 if i > 7 else -.008), (.040 if i > 7 else .025) + .006 * r.random(), tile='curls' if i > 7 else 'curl', h=.80, turn=r.random() * 3, k=6 if i > 7 else 5, key=i % 2 == 0)
def longcurls(H, p):
    """long ringlets, the top pulled back into a small knot"""
    r = H.rng; H.shape(moved(SHAPE, side=.004, top=.006, back=.004) + [(1.290, .138, .15, .152), (1.200, .154, .13, .166), (1.10, .160, .116, .170), (1.00, .146, .100, .158), (.92, .10, .08, .13)]); hm = lambda b: float(np.interp(abs(b), [60, 80, 180], [-96, -112, -124])); H.fuzz(58, 302, 12, hm, rows=7, bump=.014, top=lambda b: float(np.interp(abs(b), [56, 90, 130, 180], [6, 14, 34, 44])), rag=8., out=lambda b, l: -.004 - .020 * float(step(74, 60, abs(b)) * step(-60, -30, l))); H.inside(76, 284, -14, -78, rows=2)
    for f in (1, -1): T = [((f * a, 21. - 22. * (max(a, 0) / 70) ** 2), (f * 180, 48 - .10 * a)) for a in (-5, 10, 24, 38, 52, 66, 80)]; H.strands(T if f > 0 else T[::-1], rows=5, depth=.018, tuck=0., mid=.012, sink=-.006, tile='lock')
    for i, (a, b, l, v) in enumerate(((4, -40, 10, 7), (2, -62, 0, -8), (8, 44, 9, -7), (10, 66, 0, 8), (0, -70, 26, 9), (12, 74, 26, -9))): H.wisp(a, 34 + 9 * (i % 3), b, l, .044, lift=.012, t=.018, belly=.018, seg=5, bend=v, form=(.4, 1., .8, 1., .5), tile='curls' if i > 3 else 'lock', key=i < 4)
    for i, (a, l) in enumerate(((180, 50), (160, 42), (200, 42), (180, 34))): H.curl(H.on(a, l, .010), .032, h=1., turn=r.random(), key=i == 0)
    for f in (1, -1):
        a, l, u = H.way((f * 36, 17), (f * 54, -46), 8); H.lock([H.on(x + 5 * np.sin(t * 11 + f), y, .008 + .006 * np.cos(t * 11 + f)) for x, y, t in zip(a, l, u)], .018, .008, form=(.7, 1., .9, .8, 0.), seg=8, tile='lock', key=False)
        a, l, u = H.way((f * 60, 6), (f * 62, -104), 12); H.lock([H.on(x + 5 * np.sin(t * 15 + f), y, .008 + .010 * np.cos(t * 15 + f)) for x, y, t in zip(a, l, u)], .052, .020, form=(.5, 1., 1., .9, .7, 0.), seg=10, tile='curls', key=True)
    for i, (a, l) in enumerate([(f * a, l) for f in (1, -1) for a, l in ((78, -2), (80, -42), (78, -82), (112, -100))]): H.curl(H.on(a, l, -.008), .036, tile='curls', h=.8, turn=r.random() * 3, squash=1.1, key=False)
def bun(H, p):
    """combed back into a low bun"""
    H.shape(moved(SHAPE, side=-.008, back=-.010, top=-.006) + [(1.290, .102, .14, .116), (1.240, .080, .12, .092), (1.190, .07, .1, .08)]); g = lambda a: float(np.interp(a, [0, 62, 70, 80, 100, 118, 132, 180], [21, 2, -10, -16, -14, -26, -38, -40]))
    for f in (1, -1): T = [((f * a, g(max(a, 0))), (f * 180, 15 - .05 * a)) for a in (-5, 12, 26, 40, 54, 66, 82, 100, 118, 138, 160, 186)]; H.strands(T if f > 0 else T[::-1], rows=5, depth=.009, tuck=0., mid=.006, sink=-.005, tile='lock')
    K = H.on(180, 12, .022)
    for i in range(5): t = i * np.pi * .4 + .3; H.curl(K + [np.cos(t) * .024, np.sin(t) * .024, -.004], .032, n=(np.cos(t) * .8, np.sin(t) * .8, -.7), h=.9, key=i % 2 == 0)
    H.curl(K + [0, 0, -.020], .030, n=(0, .1, -1), h=.8, key=True)
    for f in (1, -1): H.wisp(f * 40, 18, f * 60, -36, .018, lift=.008, t=.008, belly=.012, seg=4, bend=f * 4, tile='lock')
def shortbob(H, p):
    bob(H, p, hem=-42., side=.000, n=8, fr=False, zig=2.4); H.shell(-54, 54, 5, lambda b: 2 - 5 * (b + 54) / 108, root=lambda b: (-22, 86), zig=2.6, rows=4, depth=.010, tuck=-.004, mid=.011, tile='lock', key=True)

def lathe(H, prof, tile, k=16, c=(0, 0, 0), made=1., wave=None, shade=1., tilt=0., face='out'):
    """turned round the axis: prof = [(radius x, radius z, height)]"""
    k = k if not H.far else 8; a = L(0, 2 * np.pi, k + 1); G = np.array([[(rx * np.sin(t) * (1 + (wave(t, i) if wave else 0)), y, rz * np.cos(t) * (1 + (wave(t, i) if wave else 0))) for t in a] for i, (rx, rz, y) in enumerate(prof)]); s, q = np.sin(tilt), np.cos(tilt); y, z = G[..., 1] - 1.47, G[..., 2]; G = np.stack([G[..., 0], 1.47 + y * q - z * s, z * q + y * s], -1) + np.array(c); H.sheet(G, tile, shade=shade, made=made, face=face, us=np.zeros(k + 1) if tile in ('hat', 'hat2', 'white', 'black') else None)
def bucket(H, p):
    """a bucket hat: a crown that gets narrower, a brim that hangs, a seam. No mark on it"""
    messy(H, p, True); t = .12; f = lambda *a, **k: lathe(H, *a, c=(0, .006, -.006), tilt=-t, **k)
    f([(.143, .173, 1.446), (.142, .171, 1.470), (.132, .158, 1.545), (.112, .136, 1.588), (.06, .07, 1.600), (.0, .0, 1.602)], 'hat', shade=np.array([.66, 1., 1.06, 1.14, 1.16, 1.16])[:, None]); w = lambda t, i: .035 * np.cos(2 * t) * (i == 1)
    f([(.141, .171, 1.464), (.172, .202, 1.440), (.214, .240, 1.392)], 'hat', wave=lambda t, i: .035 * np.cos(2 * t) * (i == 2), shade=np.array([.74, 1.0, 1.2])[:, None], face=(0, 1, 0)); f([(.139, .169, 1.458), (.212, .238, 1.386)], 'hat2', wave=w, face=(0, -1, 0), shade=np.array([.7, .95])[:, None])
def chef(H, p):
    short(H, p, True); w = lambda t, i: (.055 * np.cos(9 * t) + .02 * np.sin(4 * t)) * (i in (2, 3, 4)); f = lambda *a, **k: lathe(H, *a, c=(0, .004, -.012), tilt=.06, **k); f([(.128, .160, 1.440), (.129, .160, 1.512)], 'white', shade=np.array([.86, 1.])[:, None], k=14); f([(.128, .158, 1.510), (.150, .176, 1.545), (.176, .200, 1.622), (.158, .182, 1.676), (.09, .10, 1.694), (.0, .0, 1.688)], 'white', k=18, wave=w, shade=np.array([.70, .84, 1., 1.05, 1.02, .98])[:, None])
def cap(H, p):
    short(H, p, True); f = lambda *a, **k: lathe(H, *a, c=(0, .002, -.008), tilt=-.05, **k); f([(.131, .162, 1.438), (.132, .163, 1.480), (.120, .147, 1.548), (.078, .096, 1.582), (.0, .0, 1.592)], 'hat', k=14, shade=np.array([.78, 1., 1.08, 1.12, 1.12])[:, None])
    a = np.radians(L(-62, 62, 7)); G = lambda d: np.array([[(np.sin(t) * .128, 1.448 + d, np.cos(t) * .158 - .008) for t in a], [(np.sin(t) * .140, 1.436 + d - .010 * np.abs(np.sin(t)), np.cos(t) * .158 + .068 * np.cos(t) ** .8 - .006) for t in a]]); H.sheet(G(.0), 'hat', us=np.zeros(7), shade=1.1, face=(0, 1, 0)); H.sheet(G(-.005), 'hat2', us=np.zeros(7), face=(0, -1, 0), shade=.8)
def hijab(H, p):
    """one cloth: from the edge round the face over the head and the neck, down to the shoulders, with folds; two thick folds wrapped across the neck"""
    from head_shape import head_mesh, lay
    H.shape([(1.604, 0, 0, 0), (1.601, .030, .040, .040), (1.585, .068, .090, .086), (1.550, .101, .131, .122), (1.500, .122, .155, .144), (1.440, .131, .164, .154), (1.380, .131, .163, .156), (1.320, .126, .157, .152), (1.265, .117, .146, .146), (1.215, .112, .132, .142), (1.175, .126, .126, .148), (1.130, .158, .142, .158), (1.070, .188, .160, .170), (1.010, .204, .168, .178)])
    V, N, F = head_mesh(p, False); m = 14
    for f in (1, -1):
        t = np.pi - np.pi * L(-.02, 1.02, m + 1); X = np.sin(np.clip(t, 0, np.pi)) * .0865; Y = 1.343 + np.cos(t) * np.where(np.cos(t) > 0, .106, .127 + p['long']); q = np.clip(np.c_[X, np.maximum(Y, 1.2285)], -.0999, None); P = np.array([lay(V, F, [c])[0][0] for c in q]); P[:, 1] = Y; P = P * [f, 1, 1] + [0, 0, .006]; A = np.degrees(np.arctan2(P[:, 0], P[:, 2] + .004)); l = np.where(P[:, 1] > 1.40, np.degrees(np.arcsin(np.clip((P[:, 1] - 1.40) / .204, -1, 1))), (P[:, 1] - 1.40) / .0033)
        T = np.degrees(np.clip(t, 0, np.pi)); go = lambda q: () if q > 84 else ((f * float(np.interp(q, [0, 6, 20, 45, 84], [-12, 14, 60, 86, 80])), float(np.interp(q, [0, 20, 45, 84], [86, 70, 44, 4]))),)
        S = [((a, b) + go(T[i]), (f * float(np.interp(i / m, [0, .25, .55, .8, 1], [-4, 34, 96, 150, 186])), -108 - 6 * np.sin(i * 1.7))) for i, (a, b) in enumerate(zip(A, l))]; H.strands(S if f > 0 else S[::-1], rows=9, depth=.011, tuck=0., mid=.004, sink=0., first=P if f > 0 else P[::-1], tile='cloth', made=1., soft=.35, shade=(.66, 1., 1., 1.), wave=(2., .003, 1.))
    R = lambda Q, w, t: H.lock([H.on(a, b, c) for a, b, c in Q], w, t, tile='cloth', seg=9, form=(.5, .9, 1., 1., .9, .5), shade=(.8, 1.02, 1.04, 1.02, .8), key=True, made=1.)
    R([(-112, -50, .004), (-70, -57, .008), (-20, -62, .012), (30, -70, .016), (74, -82, .012), (108, -92, .000)], .062, .020); R([(108, -48, .002), (66, -58, .006), (20, -68, .010), (-26, -80, .014), (-66, -92, .008), (-96, -100, .0)], .056, .018)

def glasses(H, p):
    thin = p['glasses'] == 'thin'; ex, ey = p['eye'][:2]; r = .0275 if not thin else .0262; z = .1610; th = .0026 if not thin else .0017; k = 12 if not H.far else 6
    for f in (1, -1):
        C = np.array([f * (ex + .001), ey - .003, z - .005]); T1 = unit(np.array([1., 0, -f * .30])); T2 = unit(np.array([0, 1., .06])); H.ring(C, r, T1, T2, th, 'frame', k=k, sides=1, ry=r * .97)
        if not H.far: H.stick(C + T1 * r * f + [0, .006, 0], (f * .1125, ey + .006, .012), .0022, .0022, 'frame')
    H.stick((-(ex - r + .001), ey + .004, z + .002), (ex - r + .001, ey + .004, z + .002), th, th, 'frame') if not H.far else None
def hoops(H, p, spot):
    if H.far: return
    for f in (1, -1): r = .0165 if spot == 'gold' else .0115; C = np.array([f * (.117 * p['wide']), 1.306 - r, -.002]); H.ring(C, r, np.array([0, 0, 1.]), np.array([0, 1., 0]) if f > 0 else np.array([0, -1., 0]), .0021, spot, k=9)
def moustache(H, p):
    y = 1.2800; w = 1. if not p.get('stache') else 1.12
    for f in (1, -1): A = [np.array([f * .001, y + .0035, .1610]), np.array([f * .010, y + .0010, .1600]), np.array([f * .0215 * w, y - .0065, .1500]), np.array([f * .0315 * w, y - .0085 - .004 * (w == 1), .1385])]; H.lock(A, .0125 * w, .0050, tile='beard', form=(.75, 1., .8, 0.), seg=4, key=True)
STYLE = dict(bob=bob, girl=girl, waves=waves, straight=straight, messy=messy, short=short, silver=silver, curls=curls, puffs=puffs, fade=fade, afro=afro, longcurls=longcurls, bun=bun, shortbob=shortbob, bucket=bucket, chef=chef, cap=cap, hijab=hijab)
