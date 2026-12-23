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
    H.shell(-54, 54, 5, lambda b: 1 - 5.5 * abs(b - 12) / 60, root=lambda b: (16, 60 + abs(b - 16) * .3), zig=3.6, rows=4, depth=.012, tuck=-.004, mid=.012, tile='lock', key=True)
    for f in (1, -1): H.wisp(f * 34, 60, f * 57, -46, .040, lift=.014, t=.013, belly=.012, seg=5, form=(.5, 1., .95, .7, 0.), key=True)
    for a, b, l in ((-74, -96, -44), (76, 98, -45), (-112, -136, -46), (118, 142, -46), (166, 186, -47)): H.wisp(a, 10, b, l, .046, lift=.026, t=.014, seg=3, key=abs(a) < 80)
    # the bow and its ribbon
    A = [H.on(a, l, .010) for a, l in ((-88, -14), (-84, 12), (-74, 40), (-50, 66), (20, 80), (62, 62), (78, 38), (86, 10), (89, -14))]; n = 9 if not H.far else 4; C = curve(A, n); d = np.array([0, .25, -1.]) * .013; H.sheet(np.stack([C - d, C + d], 0), 'red', us=np.zeros(n), vs=np.zeros(2), made=1.)
    K = H.on(48, 62, .018); X, Y = unit(np.array([.90, -.42, .10])), unit(np.array([.42, .90, .10])); Z = np.cross(X, Y)
    for f in (1, -1):
        W = np.array([K + X * f * a + Y * b + Z * c for a, b, c in ((.004, .009, .004), (.034, .034, .000), (.070, .030, -.004), (.064, .000, .006), (.040, -.012, .006), (.004, -.009, .004), (.036, .010, .020))]); F = np.array([(i, (i + 1) % 6, 6) for i in range(6)]); N = normals(W, F)
        if N[6] @ Z < 0: F = F[:, ::-1]; N = -N
        U = np.broadcast_to(uv('red', 0., 0.), (7, 2)); H.add(W, N + Z * .3, F, U, [.70, .92, 1., 1., .88, .66, 1.05], 1.); H.add(W - Z * .004, -N - Z * .3, F[:, ::-1], U, .8, 1.)
    H.curl(K + Z * .004, .0125, n=Z, tile='red', h=1., key=True)
def waves(H, p, y1=-122.):
    s = p.get('part', 1.); q = 1 if s > 0 else -1; ap = 13. * s; H.shape(moved(SHAPE, top=.008, side=.008, back=.004) + [(1.290, .134, .150, .148), (1.200, .142, .128, .154), (1.10, .144, .108, .154), (.99, .130, .088, .142), (.90, .09, .08, .12)]); r = H.rng
    for f in (1, -1): H.drape(ap, f, 4, lambda b: y1 + 26 * step(110, 70, b), e0=62., l0=25, zig=12, rows=8, depth=.015, tuck=0., mid=.008, wave=(5., .007, 1.5))
    H.inside(76, 284, -14, -100, rows=3)
    for f in (1, -1): # the front: out of the parting, over the temple, along the cheek, and before the shoulder
        big = f == q * -1; H.wisp(ap, 27, f * 60, -26, .052 if big else .042, lift=.010, t=.016, belly=.016, seg=5, bend=-f * 2, form=(.3, .9, 1., .8, 0.), tile='lock', key=True); a, l, u = H.way((f * 50, 14), (f * 66, y1 + 30), 8); w = 6. * np.sin(u * 9 + (0 if f > 0 else 1.2)); H.lock([H.on(x + z * step(.1, .4, t), y, .006 + .010 * np.sin(t * 9 + 2)) for x, y, z, t in zip(a, l, w, u)], .058, .017, form=(.35, .9, 1., 1., .85, .55, 0.), seg=7, key=True, closed=True)
    H.wisp(ap, 46, ap - q * 66, 4, .050, lift=.004, belly=.014, form=(.3, 1., .9, 0.), tile='lock'); H.wisp(ap, 52, ap + q * 58, 2, .044, lift=.004, belly=.013, form=(.3, 1., .9, 0.), tile='lock')
    for a, b, l in ((118, 132, -108), (-122, -140, -112), (160, 174, -128)): H.wisp(a, -40, b, l, .050, lift=.022, t=.016, seg=3)
def straight(H, p):
    H.shape(moved(SHAPE, side=-.006, top=-.002) + [(1.290, .118, .144, .134), (1.200, .116, .116, .136), (1.00, .114, .096, .134), (.84, .106, .084, .126), (.70, .10, .08, .12)])
    for f in (1, -1): H.drape(0., f, 5, lambda b: -178. + 18 * step(80, 50, b), e0=52., l0=24, zig=2.5, rows=8, depth=.006, tuck=-.004, mid=.004); H.wisp(0, 27, f * 54, -120, .040, lift=.004, t=.012, belly=.008, seg=6, bend=-f * 3, form=(.3, .9, 1., 1., .8, 0.), tile='lock', key=True)
    H.inside(66, 294, -12, -160, rows=3)
def messy(H, p, hat=False):
    r = H.rng; o = p.get('fringe', 6.); k = p.get('drop', 0.); H.shape(moved(SHAPE, top=.006, side=.000, back=.000) + [(1.290, .108, .15, .120), (1.240, .080, .13, .092), (1.190, .07, .1, .08)]); H.cap(lambda b: short_hem(b, -38, front=-4), rows=3); j = lambda s: (r.random() - .5) * s
    for a in (-168, -140, 140, 168, -154, 154, 180): H.wisp(a, 22 + j(6), a + j(16), -44 + j(5), .046, lift=.006, t=.013, seg=3, key=abs(a) == 154)                          # nape
    for f in (1, -1): H.wisp(f * 86, 30, f * 74, -22 + j(4), .034, lift=.001, t=.010, seg=3, key=True); H.wisp(f * 108, 30, f * 122, -26 + j(4), .046, lift=.012, t=.013, seg=3)
    for i, a in enumerate((-74, -98, -124, -150, -176, 158, 132, 106, 80)): f = 1 if a > 0 else -1; H.wisp(a - f * 6, 58, a + f * (12 + j(12)), -4 + j(14), .056, lift=.026 + j(.008), t=.017, seg=4, key=i % 2 == 0)          # round the head
    if not hat:
        for i, a in enumerate((-52, -92, -132, -172, 148, 108, 68, 28)): f = 1 if a > 0 else -1; H.wisp(a - f * 30, 86, a + f * (10 + j(16)), 26 + j(12), .056, lift=.024 + j(.010), t=.018, belly=.011, seg=4, key=i % 2 == 0)     # on top
        for a, b in ((-20, -70), (30, 84), (170, 120)): H.wisp(a, 74, b, 60, .034, lift=.034, t=.013, belly=.014, seg=3)
    for a, b, l, w in ((o + 4, o + 17, -6 - k, .036), (o + 10, o + 36, -4 - k, .042), (o + 24, o + 52, -9 - k, .040), (o - 4, o - 17, -8 - k, .038), (o - 10, o - 34, -6 - k, .044), (o - 24, o - 54, -10 - k, .042), (o, o + (3 if k else -5), 2 - k * 1.6, .026)): H.wisp(a * .8, 58 if not hat else 30, b, l + j(3), w, lift=.006, t=.016, belly=.017 if not hat else .004, seg=4, bend=(a - b) * .10, tile='lock', key=w > .037)
def short(H, p, hat=False):
    H.shape(moved(SHAPE, side=-.008, back=-.010, top=-.006, front=-.002) + [(1.290, .102, .14, .112), (1.240, .076, .12, .086), (1.190, .07, .1, .08)]); sides(H, 'fade', n=6, rows=2)
    if hat: H.shell(-64, 64, 5, lambda b: 9 - 8 * (b / 62) ** 2, zig=2.5, rows=2, depth=.006, out=-.014, root=lambda b: (b, 30), tile='lock', tuck=.004, sink=0., key=False)
    else:
        H.shell(-66, 66, 5, lambda b: 14 - 12 * (b / 62) ** 2, root=lambda b: (b * .6 - 12, 80), zig=3, rows=4, depth=.014, mid=.012, tile='lock', tuck=.002); r = H.rng
        for a, b, l in ((-30, 4, 12), (-14, 24, 10), (4, 44, 8), (-46, -20, 12), (24, 62, 4)): H.wisp(a, 62, b, l, .040, lift=.008, t=.016, belly=.014, seg=4, bend=-5, tile='lock', key=True)
        for a in (-80, -120, -160, 160, 120, 80): H.wisp(a, 74, a + (16 if a > 0 else -16), 12, .056, lift=.006, t=.014, seg=3)
def silver(H, p):
    r = H.rng; j = lambda s: (r.random() - .5) * s; H.shape(moved(SHAPE, top=.008, side=.004, back=.004) + [(1.290, .114, .14, .132), (1.240, .094, .12, .108), (1.190, .07, .1, .08)]); H.cap(lambda b: short_hem(b, -42), rows=3, shade=.80)
    for a in (-166, -138, 138, 166, 180): H.wisp(a, 16, a + j(20), -47 + j(4), .054, lift=.010, t=.015, seg=3, key=abs(a) == 180, tile='lock')
    for f in (1, -1): H.wisp(f * 82, 34, f * 77, -20, .034, lift=.002, t=.011, seg=3, key=True, tile='lock'); H.wisp(f * 100, 34, f * 122, -26, .052, lift=.018, t=.016, seg=4, bend=f * 5, tile='lock')
    for i, a in enumerate((-92, -122, -152, 180, 152, 122, 92)): f = 1 if a > 0 else -1; H.wisp(a - f * 14, 62, a + f * (14 + j(10)), -8 + j(10), .062, lift=.024, t=.020, belly=.010, seg=4, bend=f * 6, key=i % 2 == 0, tile='lock')
    for i, (a, b, c, l) in enumerate(((-6, -34, -74, 14), (-16, -52, -92, 6), (4, -20, -64, 30), (14, 40, 78, 12), (24, 56, 94, 4), (8, 26, 66, 30))): # up from the forehead, over, and down at the side
        P = [H.on(a, 21, -.006), H.on(a + (b - a) * .30, 33, .020), H.on(b, 40, .026), H.on(b + (c - b) * .6, 32, .020), H.on(c, l, .022)]; H.lock(P, .056, .020, form=(.55, 1., 1., .85, 0.), seg=5, key=True, tile='lock')
    for i, a in enumerate((-60, -110, -160, 150, 100, 50)): f = 1 if a > 0 else -1; H.wisp(a - f * 40, 84, a + f * 18, 30 + j(8), .060, lift=.018, t=.020, belly=.012, seg=4, bend=f * 6, key=i % 2 == 0, tile='lock')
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
    r = H.rng; H.shape([(1.618, 0, 0, 0), (1.608, .06, .06, .07), (1.575, .118, .11, .126), (1.520, .160, .142, .164), (1.450, .184, .156, .188), (1.380, .192, .152, .196), (1.310, .186, .136, .188), (1.250, .166, .114, .166), (1.200, .130, .09, .13), (1.15, .08, .07, .08)]); hm = lambda b: float(np.interp(abs(b), [0, 26, 44, 52, 62, 180], [19, 16, 6, -20, -52, -56])); H.fuzz(-180, 180, 16, hm, rows=6, bump=.009, out=-.006, vs=1.); H.inside(66, 294, -10, -50, out=-.05)
    R = [(-50, -6), (-42, 8), (-28, 17), (-10, 21), (10, 20), (28, 16), (44, 7), (51, -8)] + [(f * a, l) for f in (1, -1) for a, l in ((57, -26), (60, -42), (74, -54), (88, -34), (84, -8), (78, 18), (70, 42), (112, -50), (116, 6))] + [(-24, 58), (30, 60), (180, 64), (160, -54), (-160, -54)]
    for i, (a, l) in enumerate(R): H.curl(H.on(a + r.random() * 6 - 3, l + r.random() * 4 - 2, -.002), .026 + .007 * r.random() - (.004 if i < 8 else 0), tile='curls', h=.85, turn=r.random() * 3, key=i % 2 == 0)
def longcurls(H, p):
    """long ringlets, the top pulled back into a small knot"""
    r = H.rng; H.shape(moved(SHAPE, side=.002, top=.004, back=.004) + [(1.290, .136, .15, .150), (1.200, .150, .13, .162), (1.10, .152, .114, .164), (1.00, .134, .096, .150), (.92, .09, .08, .12)]); hm = lambda b: float(np.interp(abs(b), [60, 80, 180], [-92, -112, -124])); H.fuzz(64, 296, 12, hm, rows=8, bump=.011, top=24., rag=7., vs=1.); H.inside(76, 284, -14, -100, rows=3)
    S = []; n = 12
    for i in range(n + 1): a = -78 + 156 * i / n; S.append(((a, 21. - 22. * (a / 70) ** 2), (180 + (8 if a > 0 else -8) * -1, 46)))
    for f in (1, -1): T = [((f * a, 21. - 22. * (a / 70) ** 2), (f * 172, 44)) for a in (1, 14, 28, 44, 62, 80)]; H.strands(T if f > 0 else T[::-1], rows=6, depth=.014, tuck=0., mid=.008, sink=-.006, tile='lock')
    for i, (a, l) in enumerate(((180, 46), (164, 40), (196, 40), (180, 32))): H.curl(H.on(a, l, .010), .028, h=1., turn=r.random(), key=i == 0)
    for f in (1, -1):
        a, l, u = H.way((f * 34, 17), (f * 52, -44), 7); H.lock([H.on(x + 6 * np.sin(t * 13 + f), y, .010 + .006 * np.cos(t * 13 + f)) for x, y, t in zip(a, l, u)], .017, .008, form=(.7, 1., .9, .8, 0.), seg=7, tile='lock', key=False)
        for a0, l1, h in ((62, -100, 0.), (82, -118, 1.6)): a, l, u = H.way((f * (a0 - 4), 4), (f * a0, l1), 10); H.lock([H.on(x + 7 * np.sin(t * 22 + h), y, .010 + .012 * np.cos(t * 22 + h)) for x, y, t in zip(a, l, u)], .046, .018, form=(.5, 1., 1., .9, .7, 0.), seg=9, closed=False, key=a0 < 70)
    for i, (a, l) in enumerate([(f * a, l) for f in (1, -1) for a, l in ((74, 2), (96, 8), (78, -30), (70, -62), (86, -88), (112, -20), (120, -70))]): H.curl(H.on(a, l, .002), .026, tile='curls', h=.9, turn=r.random() * 3, squash=1.1, key=False)
def knot(H, S, n, ap): return [((a, float(np.interp(abs(a), [0, 62, 70, 80, 100, 118, 132, 180], [21, 2, -10, -16, -14, -26, -38, -40]))), (180 + (a > 0) * -6 + (a <= 0) * 6, 20)) for a in L(-180, 180, 2 * n + 1)]
def bun(H, p):
    """combed back into a low bun"""
    H.shape(moved(SHAPE, side=-.008, back=-.010, top=-.006) + [(1.290, .102, .14, .116), (1.240, .080, .12, .092), (1.190, .07, .1, .08)]); g = lambda a: float(np.interp(a, [0, 62, 70, 80, 100, 118, 132, 180], [21, 2, -10, -16, -14, -26, -38, -40]))
    for f in (1, -1): T = [((f * a, g(a)), (f * 170, 14 - .05 * a)) for a in (0, 14, 28, 42, 56, 68, 84, 100, 118, 136, 158)]; H.strands(T if f > 0 else T[::-1], rows=5, depth=.009, tuck=0., mid=.006, sink=-.005, tile='lock')
    K = H.on(180, 12, .022)
    for i in range(5): t = i * np.pi * .4 + .3; H.curl(K + [np.cos(t) * .024, np.sin(t) * .024, -.004], .032, n=(np.cos(t) * .8, np.sin(t) * .8, -.7), h=.9, key=i % 2 == 0)
    H.curl(K + [0, 0, -.020], .030, n=(0, .1, -1), h=.8, key=True)
    for f in (1, -1): H.wisp(f * 40, 18, f * 60, -36, .018, lift=.008, t=.008, belly=.012, seg=4, bend=f * 4, tile='lock')
def shortbob(H, p):
    bob(H, p, hem=-42., side=.000, n=8, fr=False, zig=2.4); H.shell(-54, 54, 5, lambda b: 2 - 5 * (b + 54) / 108, root=lambda b: (-22, 58 + abs(b + 22) * .3), zig=2.6, rows=4, depth=.010, tuck=-.004, mid=.011, tile='lock', key=True)

def lathe(H, prof, tile, k=16, c=(0, 0, 0), made=1., wave=None, shade=1., tilt=0., flip=False, both=None):
    """turned round the axis: prof = [(radius x, radius z, height)]"""
    k = k if not H.far else 8; a = L(0, 2 * np.pi, k + 1); G = np.array([[(rx * np.sin(t) * (1 + (wave(t, i) if wave else 0)), y, rz * np.cos(t) * (1 + (wave(t, i) if wave else 0))) for t in a] for i, (rx, rz, y) in enumerate(prof)]); s, q = np.sin(tilt), np.cos(tilt); y, z = G[..., 1] - 1.47, G[..., 2]; G = np.stack([G[..., 0], 1.47 + y * q - z * s, z * q + y * s], -1) + np.array(c); H.sheet(G, tile, shade=shade, made=made, flip=flip, both=both, us=np.zeros(k + 1) if tile in ('hat', 'hat2', 'white', 'black') else None)
def bucket(H, p):
    messy(H, p, True); t = .10; f = lambda *a, **k: lathe(H, *a, c=(0, .004, -.008), tilt=-t, **k)
    f([(.146, .176, 1.452), (.143, .172, 1.478), (.136, .162, 1.545), (.122, .146, 1.585), (.0, .0, 1.592)], 'hat', shade=np.array([.70, 1., 1.05, 1.12, 1.1])[:, None]); w = lambda t, i: .03 * np.cos(2 * t) * (i == 1)
    f([(.144, .174, 1.462), (.212, .240, 1.402)], 'hat', wave=w, shade=np.array([.80, 1.12])[:, None]); f([(.143, .173, 1.459), (.210, .238, 1.399)], 'hat2', wave=w, flip=True, shade=np.array([.7, .9])[:, None])
def chef(H, p):
    short(H, p, True); w = lambda t, i: (.055 * np.cos(9 * t) + .02 * np.sin(4 * t)) * (i in (2, 3, 4)); f = lambda *a, **k: lathe(H, *a, c=(0, .004, -.012), tilt=.06, **k); f([(.128, .160, 1.440), (.129, .160, 1.512)], 'white', shade=np.array([.86, 1.])[:, None], k=14); f([(.128, .158, 1.510), (.150, .176, 1.545), (.176, .200, 1.622), (.158, .182, 1.676), (.09, .10, 1.694), (.0, .0, 1.688)], 'white', k=18, wave=w, shade=np.array([.70, .84, 1., 1.05, 1.02, .98])[:, None])
def cap(H, p):
    short(H, p, True); f = lambda *a, **k: lathe(H, *a, c=(0, .002, -.008), tilt=-.05, **k); f([(.131, .162, 1.438), (.132, .163, 1.480), (.120, .147, 1.548), (.078, .096, 1.582), (.0, .0, 1.592)], 'hat', k=14, shade=np.array([.78, 1., 1.08, 1.12, 1.12])[:, None])
    a = np.radians(L(-62, 62, 7)); G = lambda d: np.array([[(np.sin(t) * .128, 1.448 + d, np.cos(t) * .158 - .008) for t in a], [(np.sin(t) * .140, 1.436 + d - .010 * np.abs(np.sin(t)), np.cos(t) * .158 + .068 * np.cos(t) ** .8 - .006) for t in a]]); H.sheet(G(.0), 'hat', us=np.zeros(7), shade=1.05); H.sheet(G(-.004), 'hat2', us=np.zeros(7), flip=True, shade=.8)
def hijab(H, p):
    """a cloth round the face, falling in folds round neck and shoulders"""
    k = 14 if not H.far else 8; a = L(-1, 1, k + 1) * np.pi; far = H.far
    # rows from the edge at the face to the back of the head: every row is a ring round the face, tilted backwards
    rim = lambda t: np.array([np.sin(t) * .086, 1.349 + np.cos(t) * (.104 if np.cos(t) > 0 else .125), .114 + .040 * np.cos(t) * (np.cos(t) > 0) - .030 * np.abs(np.sin(t)) ** 1.6 + (.012 if np.cos(t) < 0 else 0) * -np.cos(t)])
    rows = [(1., 0, .0), (1.12, -.004, .012), (1.30, -.060, .020), (1.42, -.125, .010), (1.24, -.196, -.012), (.70, -.246, -.02), (.0, -.262, -.02)]; rows = rows if not far else rows[::2]; G = []
    for f, dz, dy in rows:
        r = []
        for t in a:
            q = rim(t); c = np.array([0, 1.375, q[2]]); q = np.array([(q[0]) * f, 1.375 + (q[1] - 1.375) * (f if np.cos(t) > 0 else min(f, 1.12)) + dy, q[2] + dz]); q[2] = max(q[2], -.150 + .02 * abs(q[0]) / .1); r.append(q)
        G.append(r)
    G = np.array(G); sh = np.array([.72, 1., 1.03, 1., .96, .95, .95])[:, None] if not far else np.array([.8, 1., 1., .95])[:, None]; H.sheet(G, 'cloth', shade=sh, vs=L(0, 1, len(G)))
    # folds round the neck: three thick rolls that wrap across, then the cape over the shoulders
    for j, (y, rx, rz, th, sl) in enumerate(((1.232, .090, .104, .022, .020), (1.196, .112, .122, .026, -.024), (1.158, .136, .134, .026, .022))):
        n = 12 if not far else 7; b = L(0, 2 * np.pi, n + 1); C = np.array([(np.sin(t) * rx, y + sl * np.sin(t + .5) - .010 * np.cos(t), np.cos(t) * rz * (1. if np.cos(t) > 0 else .92) - .004) for t in b]); O = unit(np.array([(np.sin(t), .35, np.cos(t)) for t in b])); Up = np.array([0, 1., 0]); R = [C - O * th * .5 + Up * th * .9, C + O * th * .7 + Up * th * .35, C + O * th * .55 - Up * th * .55, C - O * th * .3 - Up * th * 1.0]; H.sheet(np.array(R if not far else R[::2] + R[-1:]), 'cloth', shade=np.array([.70, 1.04, .98, .60])[:, None] if not far else np.array([.8, 1., .7])[:, None], vs=L(.1 + .2 * j, .5 + .2 * j, 4 if not far else 3))
    b = L(0, 2 * np.pi, 13 if not far else 9); H.sheet(np.array([[(np.sin(t) * x, y - .035 * abs(np.sin(t)) ** 2 * (i > 0) + .012 * np.sin(3 * t + 1) * i * .5, np.cos(t) * (z if np.cos(t) > 0 else z2) - .004) for t in b] for i, (x, y, z, z2) in enumerate(((.118, 1.176, .112, .110), (.172, 1.130, .146, .148), (.196, 1.075, .160, .160)))]), 'cloth', shade=np.array([.75, 1., .96])[:, None], vs=L(.3, 1., 3), flip=False)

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
