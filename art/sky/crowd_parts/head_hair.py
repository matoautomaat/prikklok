"""WOLKENTUIN - the hairdos and the hats, one function each. H: the kit (hair_kit.py), p: the person."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals, surface, RINGS, TURN
from hair_kit import SHAPE
from face_paint import uv
L = np.linspace
def moved(rows, top=0., side=0., back=0., front=0.): return [(y + top * step(1.40, 1.58, y), x + side * (x > 0), a + front * (a > 0), b + back * (b > 0)) for y, x, a, b in rows if y > 1.30]
def tips(H, items, w=.04, t=.012, **k): [H.lock([H.P(*q) for q in path], w * f, t, **k) for f, path in items]

def fringe(H, y=1.385, turns=(-46, -30, -13, 4, 20, 36, 50), root=1.562, w=.043, sweep=6, **k):
    for i, a in enumerate(turns): H.lock([H.P(a * .55, root, .002), H.P(a * .92, 1.475, .006), H.P(a + sweep * .5, y + .035, .003), H.P(a + sweep, y - .008 * (i % 2), -.004)], w, .010, form=(.6, 1., .95, .72, 0.), seg=5, key=i % 2 == 0, **k)
def bob(H, p, hem=1.222, side=.010, puff=0., n=10, wild=0., fr=True):
    H.shape(moved(SHAPE, side=side, back=.006) + [(1.290, .134 + side * .5, .150, .142), (1.240, .136 + side * .5, .140, .136), (1.205, .128 + side * .5, .120, .124), (1.10, .10, .10, .10)]); H.cap(52, 308, 1.574, hem + .014, cols=12, rows=5)
    for i, a in enumerate(L(68, 292, n)):
        f = 1 if a < 180 else -1; r = H.rng.random(3); H.lock([H.P(a * .9 + 18, 1.578, 0), H.P(a, 1.505, .004), H.P(a, 1.37, .004), H.P(a - f * 2, hem + .050, .003), H.P(a + (r[0] - .5) * 10, hem - .004 + (r[1] - .5) * .014, -.008 + wild * (r[2] + .3))], .078, .012, tile='back' if 110 < a < 250 else 'lock', form=(.34, .92, 1., .96, .34 if not wild else 0.), seg=6, key=True)
    for f in (1, -1): H.lock([H.P(f * 20, 1.566, .003), H.P(f * 47, 1.49, .008), H.P(f * 57, 1.39, .006), H.P(f * 55, 1.29, .002), H.P(f * 52, hem + .008, -.004)], .044, .012, form=(.5, 1., .9, .8, 0.), seg=6, key=True)
    if fr: fringe(H)
def girl(H, p):
    bob(H, p, hem=1.236, side=.014, n=9, wild=.016, fr=False); fringe(H, 1.392, (-48, -28, -9, 10, 29, 47), w=.050, sweep=-7)
    # the bow and its ribbon
    A = [H.P(a, y, .0125) for a, y in ((-84, 1.36), (-80, 1.44), (-66, 1.525), (-30, 1.577), (30, 1.581), (66, 1.525), (80, 1.44), (84, 1.36))]; n = 7 if not H.far else 4; from face_paint import curve
    C = curve(A, n); O = H.out(C); back = np.array([0, .25, -1.]) * .017; H.sheet(np.stack([C - back, C + back], 0), 'red', us=np.zeros(n), vs=np.zeros(2), made=1., flip=False)
    K = H.P(34, 1.578, .022); X, Y = unit(np.array([.93, -.30, .10])), unit(np.array([.30, .93, .06])); Z = np.cross(X, Y)
    for f in (1, -1):
        W = [K + X * f * a + Y * b + Z * c for a, b, c in ((.004, .008, .004), (.036, .034, .000), (.074, .030, -.004), (.066, .000, .006), (.040, -.012, .006), (.004, -.008, .004), (.036, .010, .020))]; F = np.array([(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)]); F = F if f < 0 else F[:, ::-1]; N = normals(np.array(W), F); g = 1 if (N[6] @ Z) > 0 else -1; F = F if g > 0 else F[:, ::-1]; N = N * g; U = np.broadcast_to(uv('red', 0., 0.), (7, 2)); H.add(W, N + Z * .3, F, U, [.72, .92, 1., 1., .9, .7, 1.05], 1.); H.add(np.array(W) - Z * .004, -N - Z * .3, F[:, ::-1], U, .8, 1.)
    H.curl(K + Z * .004, .0125, n=Z, tile='red', h=1., key=True)
def waves(H, p, y1=.985):
    s = p.get('part', 1.); q = 1 if s > 0 else -1; H.shape(moved(SHAPE, top=.004, side=.006) + [(1.290, .128, .150, .142), (1.200, .134, .128, .146), (1.10, .136, .10, .148), (.99, .118, .085, .138), (.90, .09, .08, .12)]); H.cap(62, 298, 1.578, 1.05, cols=10, rows=7)
    for i, a in enumerate(L(100, 260, 6)): # behind: wide waves that end in points
        r = H.rng.random(3) - .5; z = .014 * (1 if i % 2 else -1); H.lock([H.P(a, 1.574), H.P(a, 1.49, .005), H.P(a, 1.36, .004), H.P(a + 5 * z / .014, 1.24, .004 + abs(z) * .5), H.P(a - 5 * z / .014, 1.13, .004), H.P(a + 6 * z / .014, y1 + .03 + r[0] * .04, .012), H.P(a, y1 - .03 + r[1] * .05, -.004)], .092, .015, tile='back', form=(.35, .95, 1., 1., .95, .6, 0.), seg=8, key=True)
    for f in (1, -1): # beside the face, then before the shoulder
        k = f == q; a0 = 26 * s * .5; H.lock([H.P(a0 + f * 3, 1.576, .003), H.P(a0 * .5 + f * 32, 1.512, .013), H.P(f * 60, 1.415, .013), H.P(f * 70, 1.30, .007), H.P(f * 62, 1.20, .010), H.P(f * 72, 1.10, .010), H.P(f * 60, 1.02 if f < 0 else 1.06, .004)], .064, .015, form=(.45, 1., .95, 1., .9, .6, 0.), seg=8, key=True, closed=True)
        H.lock([H.P(a0 + f * 8, 1.577, .000), H.P(f * 52, 1.525, .010), H.P(f * 82, 1.42, .009), H.P(f * 88, 1.29, .006), H.P(f * 82, 1.17, .012), H.P(f * 92, 1.06, .006), H.P(f * 80, .985, -.004)], .080, .015, form=(.4, 1., 1., 1., .9, .6, 0.), seg=8, key=True, closed=True)
        H.lock([H.P(a0 + f * 2, 1.572, .004), H.P(a0 * .6 + f * 26, 1.500, .012), H.P(f * 47, 1.425, .010), H.P(f * 56, 1.345, .012)], .034, .010, form=(.5, 1., .8, 0.), seg=4)
        H.lock([H.P(f * 128, 1.40, .006), H.P(f * 122, 1.26, .014), H.P(f * 128, 1.12, .014), H.P(f * 118, 1.02, .022)], .050, .013, tile='back', form=(.3, 1., .7, 0.), seg=5)
def straight(H, p):
    H.shape(moved(SHAPE, side=-.004, top=-.004) + [(1.290, .113, .140, .134), (1.200, .110, .110, .134), (1.00, .108, .09, .130), (.84, .098, .08, .120), (.80, .09, .07, .115)]); H.cap(64, 296, 1.572, .90, cols=9, rows=7)
    for i, a in enumerate(L(98, 262, 6)): H.lock([H.P(a, 1.572), H.P(a, 1.49, .003), H.P(a, 1.33, .003), H.P(a, 1.15, .003), H.P(a, .98, .002), H.P(a, .845 + .010 * (i % 2), -.002)], .084, .012, tile='back', form=(.35, .98, 1., 1., .96, .60), seg=7, key=True)
    for f in (1, -1):
        H.lock([H.P(f * 3, 1.576, .002), H.P(f * 33, 1.515, .009), H.P(f * 58, 1.41, .008), H.P(f * 72, 1.28, .003), H.P(f * 74, 1.12, .006), H.P(f * 74, .93, .002)], .062, .013, form=(.45, 1., .95, .95, .85, .3), seg=8, key=True, closed=True)
        H.lock([H.P(f * 6, 1.578), H.P(f * 58, 1.52, .006), H.P(f * 86, 1.41, .005), H.P(f * 94, 1.26, .002), H.P(f * 92, 1.07, .003), H.P(f * 90, .90, -.002)], .078, .013, form=(.4, 1., 1., 1., .95, .5), seg=7, key=True, closed=True)
def messy(H, p, hat=False):
    r = H.rng; H.shape(moved(SHAPE, top=.010, side=.004, back=.002) + [(1.290, .108, .15, .120), (1.240, .080, .13, .092), (1.190, .07, .1, .08)]); H.cap(66, 294, 1.584, 1.262, cols=9, rows=4, hem=lambda a: .075 * (1 - step(20, 62, abs(180 - a) * -1 + 116)))
    big = [(-54, 1.415), (-37, 1.380), (-20, 1.366), (-5, 1.372), (11, 1.384), (26, 1.364), (41, 1.378), (57, 1.412)]
    for i, (a, y) in enumerate(big): # over the forehead, parted a little left of the middle
        f = 1 if a > 3 else -1; H.lock([H.P(6 + a * .30, 1.588, .002), H.P(4 + a * .78, 1.520, .020), H.P(a, 1.445, .015), H.P(a + f * (3 + 6 * r.random()), y, .001 + .007 * r.random())], .046, .015, form=(.5, 1., .9, 0.), seg=5, key=i % 2 == 0)
    for i, a in enumerate(L(74, 286, 9)): # round the head: thick locks that flick outwards
        f = 1 if a < 180 else -1; low = 1.262 if abs(a - 180) < 56 else 1.318; H.lock([H.P(a, 1.580, .002), H.P(a, 1.500, .014), H.P(a, 1.405, .012), H.P(a + f * 4, low + .040, .004), H.P(a + f * (r.random() * 14 - 2), low - .006, .014 * r.random())], .078, .017, tile='back' if abs(a - 180) < 60 else 'lock', form=(.4, 1., 1., .72, 0.), seg=5, key=True)
    for a, y, e in ((-78, 1.455, .040), (80, 1.45, .042), (-112, 1.42, .038), (110, 1.40, .040), (-146, 1.42, .036), (150, 1.44, .038), (-62, 1.52, .034), (64, 1.525, .036), (-20, 1.584, .036), (150, 1.578, .036), (38, 1.582, .034)): # loose tips: the ragged outline of the drawings
        if hat and y > 1.43: continue
        k = r.random() * 20 - 10; H.lock([H.P(a - k, y + .045 if y < 1.55 else y + .002, .000), H.P(a, y + .008, .022), H.P(a + k, y - .028 if y < 1.55 else y - .012, e)], .036, .014, form=(.5, 1., 0.), seg=3, roll=k)
    for f in (1, -1): H.lock([H.P(f * 66, 1.47, .010), H.P(f * 70, 1.40, .006), H.P(f * 70, 1.325, -.006)], .034, .010, form=(.6, 1., 0.), seg=3)
def short(H, p, hat=False):
    H.shape(moved(SHAPE, side=-.008, back=-.012, top=-.006, front=-.002) + [(1.290, .101, .14, .112), (1.240, .070, .12, .080), (1.190, .07, .1, .08)]); H.cap(64, 296, 1.570, 1.268, cols=9, rows=4, hem=lambda a: .075 * (1 - step(20, 62, abs(180 - a) * -1 + 116)))
    for i, a in enumerate((-50, -32, -14, 4, 22, 40, 54)): H.lock([H.P(a * .5 - 16, 1.571, .002), H.P(a * .9 - 4, 1.520, .014), H.P(a + 4, 1.458, .010), H.P(a + 13, 1.432 + .010 * (i % 2), .004)], .044, .012, form=(.5, 1., .85, .1), seg=4, key=i % 2 == 0)
    for i, a in enumerate(L(72, 288, 9)): H.lock([H.P(a, 1.570), H.P(a, 1.49, .007), H.P(a, 1.40, .005), H.P(a, 1.272 if abs(a - 180) < 56 else 1.335, -.004)], .076, .011, tile='back', form=(.4, 1., 1., .45), seg=4, key=True)
def silver(H, p):
    r = H.rng; H.shape(moved(SHAPE, top=.006, side=.002, back=.004) + [(1.290, .112, .14, .130), (1.240, .086, .12, .100), (1.190, .07, .1, .08)]); H.cap(66, 294, 1.580, 1.262, cols=9, rows=4, hem=lambda a: .075 * (1 - step(20, 62, abs(180 - a) * -1 + 116)))
    for i, (a, b, y) in enumerate(((-30, -58, 1.452), (-16, -40, 1.470), (-2, -20, 1.486), (14, 14, 1.478), (28, 40, 1.462), (40, 62, 1.440))): f = 1 if b > 0 else -1; H.lock([H.P(a * .2 + 10, 1.580, .000), H.P(a * .8 + 6, 1.548, .022), H.P(b * .8, 1.500, .030), H.P(b, y, .014), H.P(b + f * 12, y - .022, .006)], .052, .018, form=(.4, 1., 1., .7, 0.), seg=6, key=i % 2 == 0)
    for i, a in enumerate(L(72, 288, 9)): f = 1 if a < 180 else -1; low = 1.262 if abs(a - 180) < 56 else 1.322; H.lock([H.P(a - f * 16, 1.582, .002), H.P(a - f * 9, 1.510, .016), H.P(a, 1.415, .014), H.P(a + f * 7, low + .045, .006), H.P(a + f * 14, low - .004, .012)], .078, .017, tile='lock', form=(.4, 1., 1., .75, 0.), seg=5, key=True)
    for a, y in ((-88, 1.44), (90, 1.43), (-124, 1.38), (122, 1.37), (-104, 1.50), (108, 1.495), (170, 1.33)): f = 1 if a > 0 else -1; H.lock([H.P(a - f * 14, y + .050, .004), H.P(a, y + .008, .022), H.P(a + f * 16, y - .032, .034)], .040, .014, form=(.5, 1., 0.), seg=3)
def spots(H, n, y0, y1, a0, a1, jitter=.25):
    """places spread evenly over the shape between two heights"""
    g = np.pi * (3 - 5 ** .5); out = []; h = L(y1, y0, n)
    for i, y in enumerate(h): a = np.degrees(i * g + H.rng.random() * jitter) % 360; a = a if a < 180 else a - 360; a0 <= abs(a) <= a1(y) and out.append((a, y))
    return out
def curls(H, p):
    """short brown curls, close at the sides"""
    H.shape(moved(SHAPE, top=-.004, side=-.004, back=-.006) + [(1.290, .102, .14, .114), (1.240, .070, .12, .082), (1.190, .07, .1, .08)]); H.cap(64, 296, 1.572, 1.262, cols=9, rows=4, tile='back', shade=.9, hem=lambda a: .075 * (1 - step(20, 62, abs(180 - a) * -1 + 116)))
    r = H.rng; R = [(-44, 1.455), (-27, 1.478), (-9, 1.486), (10, 1.478), (28, 1.470), (45, 1.452), (-62, 1.425), (62, 1.42)]; R += [(a, 1.530) for a in (-48, -22, 4, 30, 56, 84, 112, 142, 172, -158, -128, -100, -74)] + [(a, 1.578) for a in (-30, 60, 160, -110)] + [(a, 1.465) for a in (80, 104, 130, 158, -172, -144, -118, -92)] + [(a, 1.405) for a in (98, 124, 152, 180, -152, -124, -98)]
    for i, (a, y) in enumerate(R): c = H.P(a + r.random() * 8 - 4, y + r.random() * .012 - .006, .002); H.curl(c, .033 + .007 * r.random() - (.005 if y < 1.42 else 0), tile=('curl', 'curl2')[i % 2], h=.85, turn=r.random(), k=5, key=i % 3 == 0)
def puffs(H, p):
    """big soft curls to the jaw, swept from a side parting"""
    H.shape(moved(SHAPE, side=.008, top=.002, back=.008) + [(1.290, .140, .15, .146), (1.240, .124, .13, .128), (1.190, .09, .1, .10)]); H.cap(60, 300, 1.578, 1.250, cols=9, rows=4, tile='back', shade=.85); r = H.rng
    for i, (a, y) in enumerate(((-58, 1.44), (-40, 1.476), (-18, 1.50), (30, 1.482), (50, 1.45))): f = 1 if a > 12 else -1; H.lock([H.P(14, 1.580, .002), H.P(12 + (a - 12) * .55, 1.545, .020), H.P(a, y + .02, .022), H.P(a + f * 20, y - .035, .018), H.P(a + f * 24, y - .085, .004)], .058, .017, form=(.4, 1., 1., .8, 0.), seg=6, key=True)
    for i, a in enumerate(L(84, 276, 7)): H.lock([H.P(a, 1.580, .0), H.P(a, 1.52, .012), H.P(a, 1.43, .012), H.P(a, 1.35, .004)], .088, .016, tile='lock', form=(.4, 1., 1., .5), seg=4, key=True)
    for i, (a, y, q) in enumerate([(a, 1.315, .046) for a in (66, 96, 126, 156, -174, -144, -114, -84, -62)] + [(a, 1.262, .042) for a in (78, 110, 142, 174, -154, -122, -90)] + [(a, 1.385, .038) for a in (78, 118, 158, -162, -122, -80)]): H.curl(H.P(a, y + r.random() * .012, .004), q, tile=('curl', 'curl2')[i % 2], h=.95, turn=r.random(), key=y < 1.38 and i % 2 == 0)
def fade(H, p):
    H.shape(moved(SHAPE, top=.004, side=-.010, back=-.014, front=-.006) + [(1.290, .100, .14, .112), (1.240, .070, .12, .082), (1.190, .07, .1, .08)]); H.cap(58, 302, 1.572, 1.285, out=-.010, cols=9, rows=4, tile='back', shade=.8, inside=False, hem=lambda a: .075 * (1 - step(20, 62, abs(180 - a) * -1 + 116)))
    r = H.rng; R = [(a, 1.472 + .006 * np.cos(a * .1)) for a in L(-52, 52, 9)] + [(a, 1.478) for a in (68, 88, 110, 132, 154, 176, -162, -140, -118, -96, -76)] + [(a, 1.528) for a in L(-170, 170, 13)] + [(a, 1.568) for a in L(-150, 150, 6)] + [(a, 1.44) for a in (120, 150, 180, -150, -120)]
    for i, (a, y) in enumerate(R): H.curl(H.P(a + r.random() * 6 - 3, y + r.random() * .010, .004), .028 + .005 * r.random(), tile=('curl', 'curl2')[i % 2], h=.9, turn=r.random(), k=5, key=i % 3 == 0)
def afro(H, p):
    H.shape([(1.622, 0, 0, 0), (1.612, .06, .06, .07), (1.575, .125, .11, .130), (1.520, .165, .138, .170), (1.450, .188, .150, .192), (1.380, .194, .146, .198), (1.310, .188, .130, .190), (1.250, .168, .11, .168), (1.200, .130, .09, .13), (1.15, .08, .07, .08)]); H.cap(50, 310, 1.606, 1.215, out=-.016, cols=11, rows=6, tile='back', shade=.75); r = H.rng
    for i, (a, y) in enumerate(((-52, 1.475), (-34, 1.500), (-14, 1.512), (8, 1.510), (28, 1.492), (46, 1.462), (-56, 1.425), (-38, 1.455))): H.curl(H.P(a, y, -.004) * [1, 1, 1.03], .036, tile=('curl', 'curl2')[i % 2], h=.9, k=5, turn=r.random(), key=i % 2 == 0)
    for i, (a, y) in enumerate(spots(H, 60, 1.225, 1.612, 50, lambda y: 180)): H.curl(H.P(a, y, -.004), .050 + .010 * r.random(), tile=('curl', 'curl2')[i % 2], h=.75, turn=r.random(), k=5, key=i % 3 == 0)
def longcurls(H, p):
    waves_ = moved(SHAPE, side=.004, top=.012, back=.006) + [(1.290, .134, .15, .150), (1.200, .146, .13, .160), (1.10, .146, .11, .160), (1.00, .126, .09, .146), (.92, .09, .08, .12)]; H.shape(waves_); H.cap(64, 296, 1.588, 1.03, cols=9, rows=7, tile='back', shade=.8); r = H.rng
    for i, a in enumerate((-48, -26, -6, 16, 36, 52)): f = 1 if a > 4 else -1; H.lock([H.P(a * .4, 1.590, .002), H.P(a, 1.535, .018), H.P(a + f * 18, 1.475, .016), H.P(a + f * 40, 1.415, .010)], .046, .014, form=(.5, 1., .9, .3), seg=4, key=i % 2 == 0)
    for f in (1, -1):
        H.lock([H.P(f * 40, 1.50, .008), H.P(f * 49, 1.42, .012), H.P(f * 44, 1.36, .010), H.P(f * 52, 1.30, .012), H.P(f * 46, 1.245, .006)], .022, .009, form=(.6, 1., .9, .8, 0.), seg=6)
        for k, a in enumerate((72, 92)): z = [H.P(f * (a + 6 * np.sin(q * 2.1 + k)), 1.42 - q * .062, .006 + .012 * np.cos(q * 2.1 + k)) for q in range(8 - k)]; H.lock(z, .062, .018, form=(.5, 1., 1., .9, .6, 0.), seg=8, closed=True, key=True)
    for i, a in enumerate(L(112, 248, 5)): z = [H.P(a + 6 * np.sin(q * 2. + i), 1.50 - q * .074, .006 + .011 * np.cos(q * 2. + i)) for q in range(8)]; H.lock(z, .088, .020, tile='back', form=(.6, 1., 1., 1., .7, 0.), seg=8, key=True)
    for i, (a, y) in enumerate(((180, 1.565), (150, 1.55), (-150, 1.55), (170, 1.515), (-168, 1.51), (130, 1.51), (-130, 1.51), (100, 1.55), (-100, 1.55), (60, 1.572), (-60, 1.572), (0, 1.590))): H.curl(H.P(a, y, .006), .038, tile=('curl', 'curl2')[i % 2], h=.95, turn=r.random(), key=i % 3 == 0)
def bun(H, p):
    H.shape(moved(SHAPE, side=-.006, back=-.008, top=-.006) + [(1.290, .104, .14, .118), (1.240, .074, .12, .090), (1.190, .07, .1, .08)]); H.cap(62, 298, 1.570, 1.262, cols=9, rows=4, hem=lambda a: .062 * (1 - step(20, 62, abs(180 - a) * -1 + 116))); K = np.array([0, 1.500, -.150])
    for i, a in enumerate((-60, -38, -16, 6, 26, 46, 64)): f = 1 if a > -6 else -1; H.lock([H.P(a * .75, 1.468 - .0004 * abs(a), -.004), H.P(a * .9 + f * 8, 1.520, .009), H.P(a + f * 54, 1.545, .009), H.P(180 - f * (60 - abs(a) * .4), 1.525, .006)], .058, .012, form=(.7, 1., 1., .5), seg=5, key=i % 2 == 0)
    for i, a in enumerate(L(80, 280, 7)): H.lock([H.P(a, 1.272 if abs(a - 180) < 50 else 1.350, -.003), H.P(a + (180 - a) * .15, 1.39, .006), H.P(a + (180 - a) * .5, 1.46, .008), K + [0, 0, .015]], .072, .012, tile='back', form=(.8, 1., .9, .3), seg=4, key=True)
    for i in range(6): t = i * np.pi / 3; H.curl(K + [np.cos(t) * .026, np.sin(t) * .026, -.012], .032, n=(np.cos(t) * .8, np.sin(t) * .8, -.7), tile='curl', h=.9, key=i % 2 == 0)
    H.curl(K + [0, 0, -.026], .030, n=(0, .1, -1), h=.8, key=True)
    for f in (1, -1): H.lock([H.P(f * 54, 1.46, .004), H.P(f * 60, 1.39, .008), H.P(f * 58, 1.30, .004)], .020, .007, form=(.6, 1., 0.), seg=4)
def shortbob(H, p): bob(H, p, hem=1.262, side=.000, n=9, fr=False); fringe(H, 1.402, (-48, -32, -15, 2, 18, 34, 49), w=.042, sweep=12)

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
