"""WOLKENTUIN - the hairdos and the hats, one function each. H: the kit (hair_kit.py), p: the person."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals, surface, RINGS, TURN
from hair_kit import SHAPE
from face_paint import uv, curve
L = np.linspace
nape = lambda b: .075 * step(128, 108, b)                                            # short hair: free ears, longer in the neck
def moved(rows, top=0., side=0., back=0., front=0.): return [(y + top * step(1.40, 1.58, y), x + side * (x > 0), a + front * (a > 0), b + back * (b > 0)) for y, x, a, b in rows if y > 1.30]
def parting(x=0., back=-.02, y=1.474, h=.0):
    """hair that starts along a line from the hairline (x) to the crown: root(a) for H.shell"""
    from head_shape import step as st
    def at(H): A, B, C = np.array([x, y, .150]), np.array([x * .8, 1.545, .098]), np.array([x * .4, H.top - .003, back]); return lambda a: (lambda t: (1 - t) ** 2 * A + 2 * t * (1 - t) * (B * 1.0 + np.array([0, .022 + h, .012])) + t * t * C)(float(st(20, 118, abs(a))))
    return at
def tuft(H, a, y, e, l=.075, w=.036, t=.014, side=0., **k):
    """a loose tip that sticks out: the ragged outline of the drawings"""
    H.lock([H.P(a - side * .9, y + l * .62, -.004), H.P(a - side * .25, y + l * .18, .010 + e * .2), H.P(a + side * .6, y - l * .30, e)], w, t, form=(.6, 1., 0.), seg=3, **k)
def short_back(H, n=9, low=1.262, ear=1.338, depth=.012, zig=.018, tuck=-.004, a0=62, rows=5, **k): H.shell(a0, 360 - a0, n, lambda a: low + (ear - low) * step(134, 108, abs(a)), depth, zig, tuck=tuck, rows=rows, **k)

def bob(H, p, hem=1.222, side=.010, n=10, flick=0., fr=True, zig=.012):
    H.shape(moved(SHAPE, side=side * .6, back=.006, top=.004) + [(1.290, .134 + side * .5, .150, .142), (1.240, .137 + side * .5, .140, .138), (1.205, .130 + side * .5, .120, .126), (1.10, .10, .10, .10)]); H.shell(52, 308, n, lambda a: hem, .009, zig, tuck=-.010, flick=flick, rows=6, inner=2)
    for f in (1, -1): H.lock([H.P(f * 26, 1.560, .002), H.P(f * 46, 1.49, .009), H.P(f * 55, 1.39, .008), H.P(f * 54, 1.30, .004), H.P(f * 50, hem + .012, -.004)], .040, .011, tile='lock', form=(.6, 1., .9, .8, 0.), seg=5, key=True)
    if fr: H.shell(-56, 56, 6, lambda a: 1.386 - .010 * abs(a) / 56, .008, .013, out=.003, tuck=-.008, rows=5, tile='lock', bend=lambda a, t: 7 * t * t); H.lock([H.P(2, 1.545, .008), H.P(5, 1.47, .012), H.P(11, 1.405, .006), H.P(13, 1.372, -.004)], .030, .009, tile='lock', form=(.5, 1., .8, 0.), seg=4)
def girl(H, p):
    bob(H, p, hem=1.246, side=.018, n=9, flick=.016, fr=False, zig=.020); H.shell(-56, 56, 5, lambda a: 1.402 - .016 * abs(a) / 56, .009, .015, out=.003, tuck=-.006, rows=5, tile='lock', bend=lambda a, t: -9 * t * t)
    for a, y, d in ((-70, 1.265, -14), (72, 1.262, 14), (-112, 1.255, -12), (116, 1.258, 12), (-158, 1.252, -10), (160, 1.255, 10)): tuft(H, a, y, .026, .085, .040, side=d)
    # the bow and its ribbon
    A = [H.P(a, y, .0100) for a, y in ((-84, 1.36), (-80, 1.44), (-66, 1.525), (-20, 1.584), (30, 1.584), (66, 1.525), (80, 1.44), (84, 1.36))]; n = 9 if not H.far else 4; C = curve(A, n); d = np.array([0, .25, -1.]) * .015; H.sheet(np.stack([C - d, C + d], 0), 'red', us=np.zeros(n), vs=np.zeros(2), made=1.)
    K = H.P(34, 1.578, .020); X, Y = unit(np.array([.93, -.30, .10])), unit(np.array([.30, .93, .06])); Z = np.cross(X, Y)
    for f in (1, -1):
        W = np.array([K + X * f * a + Y * b + Z * c for a, b, c in ((.004, .009, .004), (.036, .036, .000), (.076, .032, -.004), (.068, .000, .006), (.040, -.013, .006), (.004, -.009, .004), (.036, .010, .020))]); F = np.array([(i, (i + 1) % 6, 6) for i in range(6)]); N = normals(W, F)
        if N[6] @ Z < 0: F = F[:, ::-1]; N = -N
        U = np.broadcast_to(uv('red', 0., 0.), (7, 2)); H.add(W, N + Z * .3, F, U, [.70, .92, 1., 1., .88, .66, 1.05], 1.); H.add(W - Z * .004, -N - Z * .3, F[:, ::-1], U, .8, 1.)
    H.curl(K + Z * .004, .0125, n=Z, tile='red', h=1., key=True)
def waves(H, p, y1=1.00):
    s = p.get('part', 1.); q = 1 if s > 0 else -1; x = .030 * s; H.shape(moved(SHAPE, top=.006, side=.008, back=.004) + [(1.290, .134, .150, .148), (1.200, .140, .128, .152), (1.10, .140, .105, .152), (.99, .124, .085, .140), (.90, .09, .08, .12)]); w = lambda a, t: 5.5 * np.sin(t * 9 + a * .03) * step(.25, .5, t)
    H.shell(54, 306, 9, lambda a: y1 + .055 * step(100, 70, abs(a)), .014, .042, root=parting(x)(H), tuck=0., rows=9, inner=5, bend=w)
    for f in (1, -1): # from the parting along the face, then before the shoulder
        k = f == q; r = parting(x)(H); H.lock([r(0) + [f * .004, .004, -.002], H.P(f * 27 + 6 * s, 1.500, .014), H.P(f * 52, 1.415, .013), H.P(f * 63, 1.31, .008), H.P(f * 57, 1.21, .012), H.P(f * 67, 1.12, .012), H.P(f * 56, 1.035, .004)], .058, .014, form=(.35, 1., .95, 1., .9, .6, 0.), seg=8, key=True, closed=True); H.lock([r(20) + [0, .004, 0], H.P(f * 42 + 6 * s, 1.520, .012), H.P(f * 70, 1.42, .012), H.P(f * 80, 1.30, .010), H.P(f * 74, 1.18, .014), H.P(f * 84, 1.07, .010), H.P(f * 74, .985, -.002)], .062, .014, form=(.35, 1., 1., 1., .9, .6, 0.), seg=8, closed=True)
        H.lock([r(4) + [f * .006, .003, 0], H.P(f * 36 + 5 * s, 1.462, .014), H.P(f * 48, 1.395, .012), H.P(f * 53, 1.330, .016)], .026, .009, form=(.5, 1., .8, 0.), seg=4)
    for a, y, d in ((128, 1.13, 12), (-126, 1.10, -12), (152, 1.02, -10), (-150, 1.03, 10)): tuft(H, a, y, .022, .15, .040, side=d)
def straight(H, p):
    H.shape(moved(SHAPE, side=-.006, top=-.004) + [(1.290, .116, .140, .134), (1.200, .112, .110, .134), (1.00, .110, .09, .130), (.84, .100, .08, .120), (.78, .09, .07, .115)]); H.shell(56, 304, 9, lambda a: .872, .007, .012, root=parting(0., y=1.478)(H), tuck=-.004, rows=8, inner=5)
    for f in (1, -1): r = parting(0., y=1.478)(H); H.lock([r(0) + [f * .003, .003, -.002], H.P(f * 27, 1.505, .010), H.P(f * 53, 1.41, .008), H.P(f * 66, 1.29, .004), H.P(f * 69, 1.13, .007), H.P(f * 68, .945, .002)], .054, .012, form=(.35, 1., .95, .95, .85, .25), seg=8, key=True, closed=True)
def messy(H, p, hat=False):
    r = H.rng; H.shape(moved(SHAPE, top=.012, side=.004, back=.002) + [(1.290, .110, .15, .122), (1.240, .084, .13, .096), (1.190, .07, .1, .08)]); short_back(H, 9, depth=.016, zig=.022, flick=.010, a0=60)
    H.shell(-60, 60, 6, lambda a: 1.392 - .018 * abs(a) / 60 + .010 * np.sin(a * .13), .014, .022, out=.005, mid=.012, tuck=-.004, rows=5, tile='lock', bend=lambda a, t: (8 if a > 4 else -8) * t * t)
    for a, b, y in ((-34, -44, 1.374), (-10, -20, 1.366), (22, 32, 1.362), (44, 56, 1.382)): H.lock([H.P(a * .4, 1.590, .000), H.P(a * .8, 1.530, .020), H.P(a, 1.455, .020), H.P(b, y, .002)], .040, .015, form=(.5, 1., .85, 0.), seg=4, key=True)
    for a, y, e, d in ((-74, 1.455, .034, -12), (76, 1.450, .036, 12), (-104, 1.405, .032, -13), (102, 1.395, .034, 13), (-138, 1.43, .032, -10), (142, 1.44, .032, 10), (-90, 1.510, .030, -14), (92, 1.505, .032, 14), (176, 1.50, .030, 12), (-160, 1.345, .026, -10), (158, 1.340, .026, 10), (-116, 1.345, .022, -10), (118, 1.340, .022, 10)):
        if not (hat and y > 1.41): tuft(H, a, y, e, .085, .042, side=d)
    if not hat: [tuft(H, a, 1.578, .030, .05, .034, side=d) for a, d in ((-30, -30), (40, 34), (140, 30), (-130, -34))]
    for f in (1, -1): H.lock([H.P(f * 64, 1.45, .008), H.P(f * 69, 1.39, .006), H.P(f * 69, 1.318, -.006)], .032, .010, form=(.7, 1., 0.), seg=3)
def short(H, p, hat=False):
    H.shape(moved(SHAPE, side=-.008, back=-.012, top=-.006, front=-.002) + [(1.290, .101, .14, .112), (1.240, .074, .12, .084), (1.190, .07, .1, .08)]); short_back(H, 9, depth=.008, zig=.008); H.shell(-60, 60, 6, lambda a: 1.440 - .018 * abs(a) / 60, .010, .014, out=.002, mid=.010, rows=4, tile='lock', bend=lambda a, t: 13 * t * t)
    for f in (1, -1): H.lock([H.P(f * 64, 1.44, .004), H.P(f * 70, 1.39, .002), H.P(f * 71, 1.330, -.006)], .030, .008, form=(.8, 1., .3), seg=2)
def silver(H, p):
    r = H.rng; H.shape(moved(SHAPE, top=.008, side=.004, back=.004) + [(1.290, .112, .14, .132), (1.240, .090, .12, .104), (1.190, .07, .1, .08)]); short_back(H, 9, depth=.015, zig=.020, flick=.012, a0=58, tile='lock'); H.shell(-62, 62, 5, lambda a: 1.474 - .034 * (abs(a) / 62) ** 2, .012, .010, out=.002, mid=.016, tuck=.004, rows=4, tile='lock', bend=lambda a, t: (16 if a > -8 else -16) * t * t)
    for i, (a, b, y) in enumerate(((-22, -52, 1.445), (-10, -34, 1.462), (24, 46, 1.452), (10, 22, 1.474))): f = 1 if b > 0 else -1; H.lock([H.P(a * .2, 1.584, .000), H.P(a, 1.550, .020), H.P(b * .8, 1.500, .030), H.P(b, y, .016), H.P(b + f * 14, y - .020, .004)], .046, .017, form=(.4, 1., 1., .7, 0.), seg=5, key=True)
    for a, y, d in ((-84, 1.44, -15), (86, 1.43, 15), (-118, 1.38, -14), (116, 1.37, 14), (-100, 1.50, -16), (104, 1.495, 16), (170, 1.33, 12), (-150, 1.32, -12), (150, 1.45, 12), (-160, 1.47, -12)): tuft(H, a, y, .032, .088, .044, side=d)
def spots(H, n, y0, y1, a0, a1, jitter=.25):
    """places spread evenly over the shape between two heights"""
    g = np.pi * (3 - 5 ** .5); out = []; h = L(y1, y0, n)
    for i, y in enumerate(h): a = np.degrees(i * g + H.rng.random() * jitter) % 360; a = a if a < 180 else a - 360; a0 <= abs(a) <= a1(y) and out.append((a, y))
    return out
def curls(H, p):
    """short brown curls, close at the sides"""
    H.shape(moved(SHAPE, top=-.004, side=-.006, back=-.008) + [(1.290, .101, .14, .114), (1.240, .074, .12, .086), (1.190, .07, .1, .08)]); short_back(H, 8, depth=.004, zig=.004, rows=4); H.shell(-60, 60, 4, lambda a: 1.470 - .034 * (a / 60) ** 2, .004, .0, rows=3); r = H.rng
    R = [(-50, 1.450), (-31, 1.474), (-10, 1.484), (12, 1.478), (33, 1.468), (52, 1.448)] + [(a, 1.530) for a in (-42, -14, 16, 44, 74, 106, 138, 170, -156, -124, -92, -66)] + [(a, 1.578) for a in (-20, 70, 160, -110)] + [(a, 1.462) for a in (76, 106, 136, 166, -164, -134, -104, -76)] + [(a, 1.398) for a in (104, 136, 168, -160, -128, -100)]
    for i, (a, y) in enumerate(R): H.curl(H.P(a + r.random() * 8 - 4, y + r.random() * .012 - .006, .002), .038 + .006 * r.random() - (.006 if y < 1.42 else 0), tile=('curl', 'curl2')[i % 2], h=.80, turn=r.random(), k=6 if y > 1.42 else 5, key=i % 2 == 0)
def puffs(H, p):
    """big soft curls to the jaw, swept from a side parting"""
    H.shape(moved(SHAPE, side=.010, top=.004, back=.010) + [(1.290, .142, .15, .150), (1.240, .128, .13, .132), (1.190, .09, .1, .10)]); H.shell(50, 310, 8, lambda a: 1.262, .016, .004, root=parting(.034, y=1.488)(H), tuck=-.022, rows=6, inner=1, tile='lock', bend=lambda a, t: 5 * np.sin(t * 8 + a)); r = H.rng; q = parting(.034, y=1.488)(H)
    for f, a, b, y in ((-1, -14, -40, 1.452), (-1, -30, -56, 1.415), (1, 38, 50, 1.440)): H.lock([q(0) + [f * .006, .006, -.012 * (b < -50)], H.P(a, 1.520, .022), H.P(b, y + .02, .020), H.P(b + f * 13, y - .050, .012), H.P(b + f * 6, y - .100, .004)], .054, .017, form=(.4, 1., 1., .8, 0.), seg=6, key=True)
    for i, (a, y, z) in enumerate([(a, 1.300, .050) for a in (66, 98, 130, 162, -166, -134, -102, -70)] + [(a, 1.250, .042) for a in (82, 116, 150, -176, -142, -108, -80)] + [(a, 1.362, .042) for a in (74, 112, 152, -168, -128, -90)]): H.curl(H.P(a, y + r.random() * .012, .000), z, tile=('curl', 'curl2')[i % 2], h=.85, turn=r.random(), key=y < 1.35 and i % 2 == 0)
def fade(H, p):
    H.shape(moved(SHAPE, top=.004, side=-.010, back=-.014, front=-.004) + [(1.290, .100, .14, .112), (1.240, .074, .12, .084), (1.190, .07, .1, .08)]); short_back(H, 8, depth=0., zig=.0, tuck=-.009, rows=4, out=-.007, low=1.285, ear=1.345); H.shell(-60, 60, 4, lambda a: 1.462 - .014 * (a / 60) ** 2, .0, .0, rows=3, out=-.004); r = H.rng
    R = [(a, 1.474) for a in L(-54, 54, 7)] + [(a, 1.476) for a in (74, 98, 122, 146, 170, -166, -142, -118, -94, -74)] + [(a, 1.528) for a in L(-165, 165, 11)] + [(a, 1.570) for a in (-150, -60, 20, 100)]
    for i, (a, y) in enumerate(R): H.curl(H.P(a + r.random() * 6 - 3, y + r.random() * .010, .004), .035 + .005 * r.random(), tile=('curl', 'curl2')[i % 2], h=.85, turn=r.random(), k=5, key=i % 2 == 0)
def afro(H, p):
    H.shape([(1.622, 0, 0, 0), (1.612, .06, .06, .07), (1.575, .125, .11, .130), (1.520, .165, .138, .170), (1.450, .188, .150, .192), (1.380, .194, .146, .198), (1.310, .188, .130, .190), (1.250, .168, .11, .168), (1.200, .130, .09, .13), (1.15, .08, .07, .08)]); H.shell(46, 314, 9, lambda a: 1.225, .004, .0, out=-.012, tuck=-.03, rows=6, inner=1); H.shell(-52, 52, 4, lambda a: 1.488 - .040 * (a / 52) ** 2, .0, .0, rows=3, out=-.012); r = H.rng
    R = [(-56, 1.440), (-40, 1.474), (-16, 1.500), (10, 1.500), (34, 1.476), (53, 1.436)] + [(a, 1.558) for a in (-44, -8, 28, 64, 100, 136, 172, -152, -116, -80)] + [(a, 1.604) for a in (0, 120, -120)] + [(a, 1.49) for a in (74, 104, 134, 164, -166, -136, -106, -76)] + [(a, 1.415) for a in (66, 96, 126, 156, -174, -144, -114, -84, -64)] + [(a, 1.335) for a in (64, 92, 122, 152, -178, -148, -118, -88, -62)] + [(a, 1.260) for a in (72, 108, 144, 180, -144, -108, -72)]
    for i, (a, y) in enumerate(R): H.curl(H.P(a + r.random() * 8 - 4, y + r.random() * .014 - .007, -.006), .058 + .008 * r.random() - (.012 if abs(a) < 58 else 0), tile=('curl', 'curl2')[i % 2], h=.66, turn=r.random(), k=5, key=i % 2 == 0)
def longcurls(H, p):
    H.shape(moved(SHAPE, side=.006, top=.012, back=.006) + [(1.290, .138, .15, .152), (1.200, .150, .13, .162), (1.10, .150, .11, .162), (1.00, .128, .09, .146), (.92, .09, .08, .12)]); r = H.rng; w = lambda a, t: 7 * np.sin(t * 15 + a * .05) * step(.2, .4, t); q = parting(.012, y=1.482)(H)
    H.shell(62, 298, 9, lambda a: 1.01 + .07 * step(100, 70, abs(a)), .018, .040, tuck=0., rows=10, inner=5, bend=w); H.shell(-62, 62, 5, lambda a: 1.476 - .050 * (abs(a) / 62) ** 2, .012, .0, mid=.012, rows=4, tile='lock', bend=lambda a, t: (22 if a > 4 else -22) * t * t)
    for f in (1, -1):
        H.lock([H.P(f * 34, 1.500, .006), H.P(f * 47, 1.43, .014), H.P(f * 43, 1.37, .012), H.P(f * 51, 1.31, .014), H.P(f * 45, 1.25, .006)], .024, .010, form=(.6, 1., .9, .8, 0.), seg=6)
        z = [H.P(f * (73 + 6 * np.sin(t * 2.1)), 1.42 - t * .062, .008 + .012 * np.cos(t * 2.1)) for t in range(8)]; H.lock(z, .062, .018, form=(.5, 1., 1., .9, .6, 0.), seg=8, closed=True, key=True)
    for a, y, d in ((104, 1.30, 12), (-104, 1.27, -12), (128, 1.16, 12), (-130, 1.18, -12), (150, 1.05, 10), (-154, 1.06, -10), (178, 1.02, 10)): tuft(H, a, y, .030, .10, .050, side=d, t=.018)
    for i, (a, y) in enumerate(((180, 1.560), (140, 1.55), (-140, 1.55), (165, 1.50), (-160, 1.50), (100, 1.555), (-100, 1.555), (50, 1.580), (-50, 1.580))): H.curl(H.P(a, y, .004), .046, tile=('curl', 'curl2')[i % 2], h=.8, turn=r.random(), key=i % 3 == 0)
def bun(H, p):
    H.shape(moved(SHAPE, side=-.006, back=-.008, top=-.006) + [(1.290, .104, .14, .118), (1.240, .078, .12, .092), (1.190, .07, .1, .08)]); short_back(H, 8, depth=.005, zig=.002, ear=1.352); K = np.array([0, 1.500, -.150]); H.shell(-62, 62, 5, lambda a: 1.474 - .036 * (abs(a) / 62) ** 2, .008, .0, mid=.006, rows=4, tile='lock', bend=lambda a, t: (18 if a > -14 else -18) * t * t)
    for i in range(6): t = i * np.pi / 3; H.curl(K + [np.cos(t) * .026, np.sin(t) * .026, -.012], .034, n=(np.cos(t) * .8, np.sin(t) * .8, -.7), tile='curl', h=.9, key=i % 2 == 0)
    H.curl(K + [0, 0, -.026], .030, n=(0, .1, -1), h=.8, key=True)
    for f in (1, -1): H.lock([H.P(f * 54, 1.46, .004), H.P(f * 60, 1.39, .008), H.P(f * 58, 1.30, .004)], .020, .007, form=(.6, 1., 0.), seg=4)
def shortbob(H, p): bob(H, p, hem=1.262, side=.000, n=9, fr=False, zig=.006); H.shell(-56, 56, 6, lambda a: 1.405, .007, .008, out=.003, tuck=-.006, rows=5, tile='lock', bend=lambda a, t: 12 * t * t)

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
def beard(H, p, V, F, far=False):
    """a beard that has some thickness: the skin of the jaw once more, further out"""
    y, x, z = V[:, 1], np.abs(V[:, 0]), V[:, 2]; a = np.degrees(np.arctan2(x, z)); mouth = ((x / .021) ** 2 + ((y - 1.2655) / .0100) ** 2); old = p.get('old'); side = step(1.350, 1.300, y) * step(.052, .075, x) * step(96, 80, a); jaw = step(1.288, 1.272, y + .10 * np.maximum(x - .03, 0) * -1) * step(98, 84, a); lip = step(.030, .022, x) * step(1.2935, 1.286, y) * step(1.268, 1.274, y); d = np.maximum(np.maximum(side * .7, jaw), lip * .9) * (mouth > 1.); N = normals(V, F); t = (.0075 if not old else .0090) * d - .0025; P = V + N * t[:, None] * np.where(y < 1.245, 1.25, 1.)[:, None]; P[:, 1] -= np.where(y < 1.25, .005 * d, 0)
    f = F[(d[F] > .35).sum(1) >= 2]; f = f[(V[f, 1] < 1.36).all(1)]; H.add(P, N, f, uv('beard', np.abs((np.degrees(np.arctan2(V[:, 0], V[:, 2])) / 22) % 2 - 1), np.clip((1.33 - y) / .11, 0, 1)), .92 + .10 * d, .8)
def moustache(H, p):
    y = 1.2800; w = 1. if not p.get('stache') else 1.12
    for f in (1, -1): A = [np.array([f * .001, y + .0035, .1610]), np.array([f * .010, y + .0010, .1600]), np.array([f * .0215 * w, y - .0065, .1500]), np.array([f * .0315 * w, y - .0085 - .004 * (w == 1), .1385])]; H.lock(A, .0125 * w, .0050, tile='beard', form=(.75, 1., .8, 0.), seg=4, key=True)
STYLE = dict(bob=bob, girl=girl, waves=waves, straight=straight, messy=messy, short=short, silver=silver, curls=curls, puffs=puffs, fade=fade, afro=afro, longcurls=longcurls, bun=bun, shortbob=shortbob, bucket=bucket, chef=chef, cap=cap, hijab=hijab)
