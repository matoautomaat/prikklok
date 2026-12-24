"""WOLKENTUIN, the living lion turtle: its head. An old male lion after measured photographs: a long flat nose, small eyes under a heavy brow, a level mouth,
low round ears half in the hair, and a mane that is one thick body with locks laid over each other like roof tiles; the bare folded neck of a tortoise behind it.
Shapes are distance fields, half a head (z >= 0). lion.py makes nets and paint of it, turtle_mane.py the loose hair, echo/turtle_body.js the bones.
All places in q: metres from the middle of the skull C (x to the nose, y up, z to the side)."""
from softbody import *
from softbody import _work
from scipy.interpolate import PchipInterpolator as Pchip, CubicSpline

# ------------------------------------------------------------------ the bones (the same numbers as JOINT in echo/turtle_body.js)
N0, N1, N2, HJ = A(-6, -3, 0), A(12, -1, 0), A(26, 4, 0), A(38, 11, 0)       # neck, neck, neck, where the head sits on it
C = HJ + A(1.5, 1.0, 0)
at = lambda x, y, z=0.0: C + A(x, y, z)
HINGE, OPEN = at(-1.0, -2.5), .20                                             # the jaw: its hinge, and how far it is open while we make it
EYE, ER, ELOOK = at(9.7, 2.9, 4.45), 1.45, unit(A(1, -.05, .42))
EARS = at(-3.6, 3.4, 9.6)
SLANT = .20                                                                   # the outer corner of the eye stands higher
def jawed(p): return HINGE + (np.asarray(p, float) - HINGE) @ spin(-OPEN)

# ------------------------------------------------------------------ a body from cross-sections along x
class Loft:
    """rows: (x, height of its middle, half a section [(z, y), ...] from the top to the bottom). r(x, angle from the top)"""
    def __init__(s, rows, grow=1.0):
        s.nt = 121; th = np.linspace(0, PI, s.nt); X, Y, R = [], [], []
        for x, yc, sec in rows:
            q = np.asarray(sec, float); a = np.arctan2(q[:, 0], q[:, 1] - yc); r = np.hypot(q[:, 0], q[:, 1] - yc) * grow; a[0], a[-1] = 0, PI; aa = np.r_[-a[1:][::-1], a, TAU - a[:-1][::-1]]; rr = np.r_[r[1:][::-1], r, r[:-1][::-1]]; R.append(CubicSpline(aa, rr)(th)); X.append(x); Y.append(yc)
        o = np.argsort(X); X, Y, R = np.array(X, float)[o], np.array(Y, float)[o], np.array(R)[o]; s.x0, s.x1 = X[0], X[-1]; s.n = 400; g = np.linspace(s.x0, s.x1, s.n); s.R = Pchip(X, R)(g); s.Y = Pchip(X, Y)(g); s.hx, s.ht = g[1] - g[0], th[1] - th[0]; s.Rx = np.gradient(s.R, s.hx, axis=0); s.Rt = np.gradient(s.R, s.ht, axis=1)
    def look(s, q):
        u = np.clip((q[:, 0] - s.x0) / s.hx, 0, s.n - 1.001); i = u.astype(int); f = u - i; yc = s.Y[i] * (1 - f) + s.Y[i + 1] * f; dy, z = q[:, 1] - yc, np.abs(q[:, 2]); r = np.hypot(dy, z); t = np.arctan2(z, dy) / s.ht; t = np.clip(t, 0, s.nt - 1.001); j = t.astype(int); g = t - j
        L = lambda M: (M[i, j] * (1 - f) + M[i + 1, j] * f) * (1 - g) + (M[i, j + 1] * (1 - f) + M[i + 1, j + 1] * f) * g; return r, L(s.R), L(s.Rx), L(s.Rt)
    def __call__(s, P):
        q = (P - C).reshape(-1, 3); r, R, Rx, Rt = s.look(q); d = (r - R) / np.sqrt(1 + np.minimum(Rx * Rx, 9) + (Rt / np.maximum(R, 1)) ** 2); o = np.maximum(s.x0 - q[:, 0], q[:, 0] - s.x1); return np.where(o > 0, np.hypot(np.maximum(d, 0), o), np.maximum(d, o)).reshape(P.shape[:-1])
    def on(s, x, a):
        """a point on it, and the way out"""
        x, a = np.asarray(x, float), np.asarray(a, float); q = np.stack([x, 0 * x, 0 * x], -1); i = np.clip(((x - s.x0) / s.hx), 0, s.n - 1.001); j = i.astype(int); f = i - j; yc = s.Y[j] * (1 - f) + s.Y[j + 1] * f; q[..., 1] = yc + np.cos(a); q[..., 2] = np.sin(a); _, R, Rx, Rt = s.look(q.reshape(-1, 3)); R, Rx, Rt = [v.reshape(x.shape) for v in (R, Rx, Rt)]; p = np.stack([x, yc + R * np.cos(a), R * np.sin(a)], -1)
        o, t = np.stack([0 * a, np.cos(a), np.sin(a)], -1), np.stack([0 * a, -np.sin(a), np.cos(a)], -1); return p, unit(o - np.stack([Rx, 0 * a, 0 * a], -1) - t * (Rt / np.maximum(R, 1))[..., None])
    def bit(s, k, name, r=30): c = A((s.x0 + s.x1) / 2, float(np.mean(s.Y)), 0) + C; return Bit(s, c, math.hypot((s.x1 - s.x0) / 2, s.R.max()), k, name)

FACE = [(-9, 0, [(0, 8), (5, 6.5), (7.5, 0), (5, -6), (0, -8)]),
    (-5, .3, [(0, 11.3), (5, 9.6), (8.6, 4.6), (9.2, 0), (8.6, -4), (6, -7.6), (0, -9.4)]),
    (0, .3, [(0, 12.0), (4.8, 10.6), (8.0, 6.8), (9.0, 2), (8.8, -3), (7, -7.4), (0, -9.8)]),
    (5, .2, [(0, 10.2), (4.0, 9.4), (6.8, 6.8), (8.4, 3.2), (8.7, -.8), (7.7, -4.6), (5.4, -8), (0, -9.0)]),
    (8.6, .2, [(0, 7.9), (3.6, 7.5), (5.7, 5.9), (6.9, 3.2), (7.5, .1), (7.2, -3.2), (6.0, -6.2), (3, -7.9), (0, -8.2)]),
    (11.2, -.3, [(0, 5.95), (2.0, 5.6), (3.6, 4.2), (4.6, 2.0), (5.6, -.6), (5.9, -3.4), (5.2, -6), (3, -7.5), (0, -7.6)]),
    (13.6, -1.6, [(0, 3.6), (1.7, 3.35), (2.9, 2.3), (3.7, .2), (4.7, -2.4), (5.0, -4.8), (4.4, -6.7), (2.4, -7.2), (0, -7.0)]),
    (16.2, -2.6, [(0, 1.5), (1.6, 1.3), (2.7, .5), (3.3, -1.0), (3.6, -3), (3.7, -5), (3.0, -6.3), (1.5, -6.6), (0, -6.3)]),
    (18.1, -3.4, [(0, .0), (1.6, -.2), (2.6, -1.1), (2.7, -2.5), (2.4, -4), (2.0, -5.2), (1.2, -5.8), (0, -5.8)]),
    (18.9, -3.6, [(0, -1.6), (1.0, -2.0), (1.5, -3.4), (1.0, -5.0), (0, -5.6)])]
# the mane without a hair on it: narrow where the ear stands, wide at the cheeks, a long bib under the throat
MANE = [(8.3, -9, [(0, -6), (3, -6.5), (4.6, -10), (3.5, -13.6), (0, -14.6)]),
    (6.6, -5, [(0, 5.5), (4.6, 4.2), (7.2, 0), (8.0, -6), (8.4, -11.5), (7, -16.5), (3.8, -19.4), (0, -20.2)]),
    (4.6, -2.5, [(0, 10.9), (4.6, 9.8), (7.9, 6.8), (9.2, 2.6), (9.9, -2), (10.9, -8), (10.6, -15), (6.4, -21.4), (0, -23.4)]),
    (2.8, -1.5, [(0, 15.0), (5, 13.4), (8.8, 8.4), (10.6, 3.6), (12.4, -2.5), (13.7, -9), (12.6, -17), (7, -23.5), (0, -25.5)]),
    (0, -1, [(0, 17.4), (5.7, 15.7), (9.0, 9.8), (10.4, 4.6), (14.2, -1.6), (15.6, -8.4), (14.6, -17.4), (8, -25), (0, -27)]),
    (-4, -1, [(0, 18.9), (6.7, 17.3), (10.8, 11.6), (11.6, 6), (15.8, -1), (17.4, -8.4), (15.8, -18), (9, -26), (0, -28)]),
    (-8, -1.5, [(0, 19.0), (7.8, 17.5), (13.6, 12.3), (16.6, 6), (18.2, -2), (18.1, -10), (15.4, -19.6), (8.5, -26.8), (0, -28.2)]),
    (-14, -2, [(0, 17.6), (8, 16.2), (14.6, 11.3), (18.0, 5), (18.8, -2), (17.9, -11), (13.8, -20), (7, -25.6), (0, -27)]),
    (-20, -4, [(0, 13.8), (7.6, 12.4), (13.6, 8.3), (16.8, 2), (17.1, -5), (14.8, -13), (10.8, -19.5), (5, -23.6), (0, -24.4)]),
    (-26, -5, [(0, 8.6), (6.8, 7.4), (11.6, 3.8), (13.8, -2), (13.4, -8), (10.6, -14), (6, -17.8), (0, -18.8)]),
    (-30.5, -4.5, [(0, 2.0), (4.6, 1.0), (7.4, -2.4), (7.4, -6.5), (4.6, -9.6), (0, -10.5)]),
    (-32, -4.5, [(0, -2), (1.5, -3), (2, -4.5), (1.5, -6), (0, -7)])]
face_, mane_ = Loft(FACE), Loft(MANE, .955)
START = Pchip([-14, -11.1, -9.9, -5.7, -.7, 3.5, 7.4, 10.3, 14], [7.6, 7.2, 5.5, 4.3, 4.3, 5.1, 5.4, 5.1, 5.0])   # where the hair begins at the side: x for every height

def flow(q):
    """which way the hair lies, for points in q. On the face away from the nose; the mane up and back on the crest, down and back at the side, down under the chin"""
    x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); o = unit(np.stack([0 * x, y - 1.0, z * .95], 1)); a = np.arctan2(z, y - 1.0); t = np.clip((5 - x) / 26, 0, 1); top, low = sm(1.05, .45, a), sm(1.9, 2.6, a); side = 1 - top - low; W = W1
    m = o * W(top * (.95 - .85 * t) + side * (.30 - .2 * t) + low * .30) + A(-1, 0, 0) * W(top * (.55 + 1.5 * t) + side * (.62 + .45 * t) + low * (.30 + .45 * t)) + A(0, -1, 0) * W(top * .30 * t + side * (.80 + .15 * t) + low * 1.0)
    f = unit(q * [1, 1, 0] + z[:, None] * [0, 0, 1] - A(21.5, -1.8, 0)) + A(0, -1, 0) * W(.50 * sm(0, -7, y) + .15 * sm(6, 9, z)); k = sm(-1.2, 1.2, START(np.clip(y, -14, 14)) - x); d = unit(unit(f) * W(1 - k) + unit(m) * W(k)); d[:, 2] *= np.where(q[:, 2] < 0, -1, 1); return d
def along(q, N, reach, w, n=9, seed=0, stretch=1.0):
    """soft noise drawn out along the hair: streaks w wide and about 2 x reach long. -1..1"""
    s = np.zeros(len(q), F4); T_ = 0.0
    for way in (1, -1):
        p = q.copy(); h = way * reach / (n // 2)
        for i in range(n // 2 + (way > 0)):
            if i or way > 0: g = 1 - (i / (n // 2 + 1)) ** 2; s += g * grain(p[:, 0] / w + seed, np.abs(p[:, 1] + 50) / w, p[:, 2] / w + seed * 1.7); T_ += g
            d = flow(p); d = unit(d - N * (d * N).sum(1, keepdims=True) * .9); p = p + d * h
    return np.clip(s / T_ * 1.9, -1.4, 1.4)

LAYER = lambda q, a: np.where(q[:, 0] > 0, 0, np.where(q[:, 0] > -9, 1, 2))
def tufts(r):
    """places and lines for the thick locks of the mane: rows from the back to the front, like tiles"""
    out = []
    for x, n, L, w in ((-25, 7, 9, 1.7), (-20, 9, 11, 1.8), (-15, 11, 12, 1.9), (-10, 12, 12, 1.9), (-5.5, 13, 12, 1.8), (-1.5, 13, 10.5, 1.65), (1.6, 13, 8, 1.4), (3.8, 14, 5.5, 1.1), (6.0, 14, 6.5, 1.2)):
        for j in range(n):
            a = (j + .5 + .28 * r.normal() + (.25 if x % 2 < 1 else -.2)) / n * PI; xx = x + r.normal() * 1.1; a = float(np.clip(a, .06, PI - .06))
            if x > 5 and a < 1.75 or x > 3 and a < .5: continue                 # the bib only hangs under the jaw
            p, N = mane_.on(xx, a); l = L * r.uniform(.78, 1.25) * (1 - .30 * sm(2.3, 3.0, a) * (x < 3)); pts = [p - N * 1.0]; q = p.copy(); side = r.normal() * .16; n_ = 5
            for i in range(1, n_ + 1):
                d = flow(q[None])[0]; _, Nn = mane_.on(np.clip(q[0], -30, 6), math.atan2(abs(q[2]), q[1] + 2)); d = unit(d - Nn * (d @ Nn) * .85); s_ = np.cross(d, Nn); d = unit(d + s_ * side * math.sin(i * 1.3) + Nn * (.20, .16, .05, -.02, -.10)[i - 1]); q = q + d * l / n_; q[2] = max(q[2], .2); pts.append(q.copy())
            out.append(([C + v for v in pts], (w * r.uniform(.85, 1.2), .30)))
    return out
def head():
    b = Body(half=True)
    def disp(P, d):                                                          # loose skin on the neck: deep cross folds; the mane: broad strands
        q = P - C; k = sm(17, 9, P[:, 0]) * (np.abs(d) < 3); low = .6 + .4 * sm(4, -6, P[:, 1]); o = k * low * .95 * (folds(P[:, 0] + .22 * P[:, 1] + .7 * grain(P[:, 0] * .1, P[:, 1] * .16, P[:, 2] * .16), 3.4, 0, 2.2) - .62); return o
    b.disp = disp
    neck = lambda a, c, ra, rc: Bit((lambda f: lambda P: f(P * [1, 1, .80]))(T.cone(a, c, ra, rc)), (a + c) / 2, np.linalg.norm(c - a) / 2 + max(ra, rc) * 1.25, 2.5, 'neck')
    b.add(neck(N0 + A(-10, -1, 0), N1, 10.2, 9.6), neck(N1, N2, 9.6, 9.0), neck(N2, at(-4, -1), 9.0, 8.6), neck(N0 + A(-6, -7, 0), N2 + A(0, -8, 0), 5.0, 4.0))
    b.add(face_.bit(2.0, 'face'))
    # the brow: a thick flat shelf over the eye, falling outward; the cheekbone; the hollow under the eye beside the nose
    b.add(cone(at(11.6, 4.9, 2.3), at(10.4, 5.0, 4.4), .95, 1.05, 1.8, 'brow'), cone(at(10.4, 5.0, 4.4), at(7.2, 4.2, 6.2), 1.05, .8, 2.0, 'brow'))
    b.add(cone(at(10.4, -.4, 5.4), at(6.4, -.1, 7.4), .9, 1.1, 2.2, 'cheek'), cone(at(6.4, -.1, 7.4), at(0, .4, 8.8), 1.1, 1.3, 2.6, 'cheek'))
    b.add(ell(at(12.9, .3, 5.4), (2.4, 1.1, 1.1), 2.2, 'cut'))
    # two soft pads that carry the whiskers, with a groove between them
    b.add(ell(at(15.2, -4.7, 2.85), (3.7, 2.65, 2.75), .7, 'muzzle'), ell(at(12.4, -5.2, 3.7), (3.6, 2.5, 2.1), 1.3, 'muzzle'), ell(at(11.6, -7.3, 4.0), (2.6, 1.3, 1.2), 1.0, 'muzzle'))
    # the mouth, a little open: a wedge between the lips, the jaw under it, and what is inside
    b.add(ell(at(18.4, -10.0), (8.4, 1.7, 6.6), .3, 'cut', spin(-OPEN * .50)))
    J = lambda *l: [Bit((lambda f: lambda P: f(HINGE + (P - HINGE) @ spin(-OPEN).T))(q.f), jawed(q.c), q.r, q.k, q.name) for q in l]
    b.add(*J(ell(at(14.7, -9.55), (2.75, 1.95, 3.9), .9, 'chin'), ell(at(15.1, -8.0), (2.2, 1.0, 3.3), .6, 'chin'), cone(at(1.5, -6.0, 5.4), at(12.4, -8.9, 2.7), 2.5, 1.75, 1.6, 'jaw'), ell(at(8.0, -8.9), (6.5, 1.7, 3.8), 1.6, 'jaw'), ell(at(10.6, -7.6), (5.4, .75, 1.9), .4, 'tongue')))
    b.add(*J(cone(at(15.6, -8.1, 1.7), at(15.9, -6.4, 1.75), .50, .14, .15, 'ltooth')), cone(at(16.3, -6.2, 2.0), at(16.4, -8.9, 2.1), .62, .14, .2, 'tooth'))
    for i in range(3): b.add(cone(at(17.3 - .2 * i, -6.3, .35 + .55 * i), at(17.3 - .2 * i, -7.2, .35 + .55 * i), .26, .15, .12, 'tooth'))
    # the nose: a wide T of bare dark skin, with nostrils like commas
    b.add(ell(at(18.15, -1.55), (1.6, 1.4, 2.6), .6, 'nose'), ell(at(17.7, -1.95, 2.0), (1.5, 1.2, 1.2), .5, 'nose'), cone(at(18.75, -2.4), at(18.6, -4.3), 1.0, .55, .5, 'nose'))
    b.add(cone(at(19.55, -2.25, 1.15), at(18.5, -2.55, 2.55), .50, .34, .25, 'hole'), cone(at(18.5, -2.55, 2.55), at(17.6, -1.95, 3.35), .34, .14, .2, 'hole'))
    # the socket of the eye, and the ear: a round thick bowl that looks forward and out
    b.add(ell(EYE + ELOOK * .55, (1.75, 1.32, 1.70), .4, 'cut'))
    b.add(mane_.bit(1.0, 'mane'))
    for p, w in tufts(np.random.default_rng(11)): b.add(lock(p, w, .7, 'mane'))
    e = A(-2.9, 7.2, 12.0); c, s = math.cos(.62), math.sin(.62); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]).T; F = A(c, .0, s)
    b.add(ell(at(*e), (1.7, 3.45, 3.3), 1.2, 'ear', R.T), ell(at(*(e + F * 1.45 + A(0, .1, 0))), (1.75, 2.75, 2.55), .45, 'earcut', R.T))
    return b
def loose(P):
    """how it hangs, for the colours of the points: r jaw, g where along the neck it is fixed, b wind"""
    o = np.argsort(P[:, 0]); D = {}; N = np.zeros_like(P) + [0, 1, 0]; R = [_work(('head', P[o[i:i + 1500]], N[o[i:i + 1500]]))[2] for i in range(0, len(P), 1500)]; D = {k: np.concatenate([r.get(k, np.full(len(r['lock_t']), FAR, F4)) for r in R])[np.argsort(o)] for k in {k for r in R for k in r}}
    j, m, _ = shares(D, [('jaw', 'chin', 'tongue', 'ltooth'), ('mane',), ('face', 'neck', 'muzzle', 'tooth', 'ear', 'nose', 'brow', 'cheek')], 1.6); hair_ = m / np.maximum(m + _, 1e-6); base = np.array([getattr(q, 'line', [[0, 0, 0]])[0][0] for q in BODIES['head'].bits])[D['lock_i'].astype(int)]
    x = mix(P[:, 0], base, np.clip(hair_ * sm(.02, .2, D['lock_t']) * (D['mane'] < .8), 0, 1)); j = sm(.12, .88, j * sm(1.0, 4.0, P[:, 0] - HINGE[0])); return np.stack([j, np.clip((x - N0[0]) / (HJ[0] - N0[0]), 0, 1), np.clip(m * (.10 + .55 * D['lock_t'] ** 1.6 * (D['mane'] < .5)), 0, 1)], 1)
def lid(up):
    """a lid: a piece of a ball round the eye, thick at its edge. The edge lies at x = 1 (forward) when it is shut; turned about z it opens"""
    n, m = 13, 7; a = np.linspace(-PI / 2, PI / 2, n); b = np.linspace(0, PI * (.52 if up else .44), m); s = 1 if up else -1; R = ER * (1.13 + .07 * np.cos(np.linspace(0, PI, m)))[:, None]
    P = np.stack([np.cos(b)[:, None] * np.cos(a) * R, s * np.sin(b)[:, None] * np.cos(a) * R, np.ones((m, 1)) * np.sin(a) * R * 1.05], -1); lip = P[0] * (ER * .985 / np.linalg.norm(P[0], axis=1, keepdims=True)); P = np.concatenate([lip[None], P]); N = unit(P); N[0] = (0, -s, 0); m += 1; I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); return P, N, t
