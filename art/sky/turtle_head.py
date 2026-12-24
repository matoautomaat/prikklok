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
EARS = at(-2.6, 4.0, 10.3)
EARC = A(-1.9, 7.8, 12.7)                                                      # the middle of the bowl of the ear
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
    (13.6, -1.6, [(0, 3.6), (1.7, 3.35), (2.9, 2.3), (3.7, .2), (4.7, -2.4), (5.0, -4.8), (4.4, -6.7), (2.4, -7.3), (0, -7.3)]),
    (16.2, -2.6, [(0, 1.5), (1.6, 1.3), (2.7, .5), (3.3, -1.0), (3.6, -3), (3.7, -5), (3.0, -6.3), (1.5, -6.9), (0, -6.8)]),
    (18.1, -3.4, [(0, .0), (1.6, -.2), (2.6, -1.1), (2.7, -2.5), (2.4, -4), (2.0, -5.2), (1.2, -5.8), (0, -5.8)]),
    (18.9, -3.6, [(0, -1.6), (1.0, -2.0), (1.5, -3.4), (1.0, -5.0), (0, -5.6)])]
# the mane without a hair on it: narrow where the ear stands, wide at the cheeks, a long bib under the throat
MANE = [(8.3, -9, [(0, -6), (3, -6.5), (4.6, -10), (3.5, -13.6), (0, -14.6)]),
    (6.6, -5, [(0, 5.5), (4.6, 4.2), (7.2, 0), (8.0, -6), (8.4, -11.5), (7, -16.5), (3.8, -19.4), (0, -20.2)]),
    (4.6, -2.5, [(0, 10.9), (4.6, 9.8), (7.9, 6.8), (9.2, 2.6), (9.9, -2), (10.9, -8), (10.6, -15), (6.4, -21.4), (0, -23.4)]),
    (2.8, -1.5, [(0, 15.0), (5, 13.4), (8.8, 8.4), (10.6, 3.6), (12.4, -2.5), (13.7, -9), (12.6, -17), (7, -23.5), (0, -25.5)]),
    (0, -1, [(0, 18.4), (6.0, 16.4), (9.6, 10.2), (10.6, 4.6), (14.2, -1.6), (15.6, -8.4), (14.6, -17.4), (8, -25), (0, -27)]),
    (-4, -1, [(0, 19.9), (7.4, 17.8), (11.9, 12.4), (12.0, 6), (15.8, -1), (17.4, -8.4), (15.8, -18), (9, -26), (0, -28)]),
    (-8, -1.5, [(0, 19.5), (8.4, 17.8), (15.0, 13.0), (18.0, 6), (18.2, -2), (18.1, -10), (15.4, -19.6), (8.5, -26.8), (0, -28.2)]),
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
    s = np.zeros(len(q), F4); T_ = 0.0; m = max(n // 2, math.ceil(reach / (w * .85))); q = np.asarray(q, F4); N = np.asarray(N, F4); lay = lambda p: (lambda d: unit(d - N * (d * N).sum(1, keepdims=True) * .9).astype(F4))(flow(p).astype(F4)); d0 = lay(q)
    for way in (1, -1):
        p = q.copy(); h = way * reach / m; d = d0
        for i in range(m + (way > 0)):                                          # steps shorter than a streak is wide, or it becomes a row of dots
            if i or way > 0: g = 1 - (i / (m + 1)) ** 2; s += g * grain(p[:, 0] / w + seed, np.abs(p[:, 1] + 50) / w, p[:, 2] / w + seed * 1.7); T_ += g * g
            if i and i % 3 == 0: d = lay(p)
            p = p + d * h
    return np.clip(s / math.sqrt(T_) * 1.15, -1.4, 1.4)

LAYER = lambda q, a: np.where(q[:, 0] > 0, 0, np.where(q[:, 0] > -9, 1, 2))
def tufts(r):
    """places and lines for the thick locks of the mane: rows from the back to the front, like tiles"""
    out = []
    for x, n, L, w in ((-25, 7, 9, 1.7), (-20, 9, 11, 1.8), (-15, 11, 12, 1.9), (-10, 12, 12, 1.9), (-5.5, 13, 12, 1.8), (-1.5, 13, 10.5, 1.65), (1.6, 13, 8, 1.4), (3.8, 14, 5.5, 1.1), (6.0, 14, 6.5, 1.2)):
        for j in range(n):
            a = (j + .5 + .28 * r.normal() + (.25 if x % 2 < 1 else -.2)) / n * PI; xx = x + r.normal() * 1.1; a = float(np.clip(a, .06, PI - .06))
            if x > 5 and a < 1.75 or x > 3 and a < .5: continue                 # the bib only hangs under the jaw
            p, N = mane_.on(xx, a); l = L * r.uniform(.70, 1.25) * (1 - .45 * sm(2.2, 2.9, a) * (x < 3)); soft_ = sm(-2.5, 1.5, x); thick = 1 - .50 * soft_ - .15 * sm(2.2, 2.8, a); pts = [p - N * 1.0]; q = p.copy(); side = r.normal() * .16; n_ = 5
            for i in range(1, n_ + 1):
                d = flow(q[None])[0]; _, Nn = mane_.on(np.clip(q[0], -30, 6), math.atan2(abs(q[2]), q[1] + 2)); d = unit(d - Nn * (d @ Nn) * .85); s_ = np.cross(d, Nn); d = unit(d + s_ * side * math.sin(i * 1.3) + Nn * (.20, .16, .05, -.02, -.10)[i - 1] * (1 - .55 * soft_)); q = q + d * l / n_; q[2] = max(q[2], .2); pts.append(q.copy())
            out.append(([C + v for v in pts], (w * thick * r.uniform(.70, 1.05), .24)))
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
    b.add(ell(at(14.9, -4.75, 2.75), (3.8, 2.6, 2.6), 1.0, 'muzzle'), ell(at(12.2, -5.2, 3.6), (3.8, 2.5, 2.0), 1.8, 'muzzle'), ell(at(11.6, -7.3, 4.0), (2.6, 1.3, 1.2), 1.0, 'muzzle'))
    # the mouth, a little open: a wedge between the lips, the jaw under it, and what is inside
    b.add(ell(at(18.4, -10.0), (11.6, 1.7, 6.8), .3, 'cut', spin(-OPEN * .50)))
    J = lambda *l: [Bit((lambda f: lambda P: f(HINGE + (P - HINGE) @ spin(-OPEN).T))(q.f), jawed(q.c), q.r, q.k, q.name) for q in l]
    b.add(*J(ell(at(14.6, -9.3), (2.75, 2.7, 3.8), .9, 'chin'), ell(at(14.6, -7.1), (2.3, 1.2, 3.3), .6, 'chin'), cone(at(1.5, -6.0, 5.4), at(12.4, -8.9, 2.7), 2.5, 1.75, 1.6, 'jaw'), ell(at(8.0, -8.9), (6.5, 1.7, 3.8), 1.6, 'jaw'), ell(at(10.6, -7.6), (5.4, .75, 1.9), .4, 'tongue')))
    b.add(*J(cone(at(15.4, -7.6, 1.7), at(15.6, -5.9, 1.75), .50, .14, .15, 'ltooth')), cone(at(16.3, -6.2, 2.0), at(16.4, -8.9, 2.1), .62, .14, .2, 'tooth'))
    for i in range(3): b.add(cone(at(17.3 - .2 * i, -6.3, .35 + .55 * i), at(17.3 - .2 * i, -7.2, .35 + .55 * i), .26, .15, .12, 'tooth'))
    # the nose: a wide T of bare dark skin, with nostrils like commas
    b.add(ell(at(18.15, -1.55), (1.6, 1.4, 2.6), .6, 'nose'), ell(at(17.7, -1.95, 2.0), (1.5, 1.2, 1.2), .5, 'nose'), cone(at(18.75, -2.4), at(18.6, -4.3), 1.0, .55, .5, 'nose'))
    b.add(cone(at(19.55, -2.3, 1.15), at(18.5, -2.6, 2.45), .42, .30, .25, 'hole'), cone(at(18.5, -2.6, 2.45), at(17.6, -2.0, 3.25), .30, .12, .2, 'hole'))
    # the socket of the eye, and the ear: a round thick bowl that looks forward and out
    b.add(ell(EYE + ELOOK * .55, (1.75, 1.32, 1.70), .4, 'cut'))
    b.add(mane_.bit(1.0, 'mane'))
    for p, w in tufts(np.random.default_rng(11)): b.add(lock(p, w, 1.7, 'mane'))
    e = EARC; c, s = math.cos(.62), math.sin(.62); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]).T; F = A(c, .0, s)
    b.add(ell(at(*(e + F * 1.6 + A(0, -.2, 0))), (2.4, 3.3, 3.2), 1.0, 'cut', R.T), ell(at(*e), (1.45, 3.75, 3.45), 1.1, 'ear', R.T), ell(at(*(e + F * 1.6 + A(.25, -.95, -.25))), (1.75, 3.35, 2.75), .45, 'earcut', R.T))
    return b
def soft(P, N, k=.58):
    """the light on the mane is mostly that of the whole mane and not of every lock: hair, no carved wood"""
    q = P * [1, 1, 0] + np.abs(P) * [0, 0, 1]; K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); S = unit(sum(mane_(q + .5 * e)[:, None] * e for e in K)); S[:, 2] *= np.where(P[:, 2] < 0, -1, 1); p = q - C
    w = k * sm(-1.0, 2.5, START(np.clip(p[:, 1], -14, 14)) - p[:, 0]) * sm(3.0, 1.2, -mane_(q)) * sm(3.0, 5.0, np.linalg.norm(p - EARC, axis=1)); return unit(N * W1(1 - w) + S * W1(w))
def loose(P):
    """how it hangs, for the colours of the points: r jaw, g where along the neck it is fixed, b wind"""
    o = np.argsort(P[:, 0]); D = {}; N = np.zeros_like(P) + [0, 1, 0]; R = [_work(('head', P[o[i:i + 1500]], N[o[i:i + 1500]]))[2] for i in range(0, len(P), 1500)]; D = {k: np.concatenate([r.get(k, np.full(len(r['lock_t']), FAR, F4)) for r in R])[np.argsort(o)] for k in {k for r in R for k in r}}
    G_ = [('jaw', 'chin', 'tongue', 'ltooth'), ('mane',), ('face', 'neck', 'muzzle', 'tooth', 'ear', 'nose', 'brow', 'cheek')]; j, m, _ = shares(D, G_, 1.6); j = mix(j, shares(D, G_, 6.)[0], sm(8, 12, P[:, 0] - C[0]))       # soft at the corner of the mouth, clear cut before it
    hair_ = m / np.maximum(m + _, 1e-6); base = np.array([getattr(q, 'line', [[0, 0, 0]])[0][0] for q in BODIES['head'].bits])[D['lock_i'].astype(int)]
    x = mix(P[:, 0], base, np.clip(hair_ * sm(.02, .2, D['lock_t']) * (D['mane'] < .8), 0, 1)); j = sm(.12, .88, j * sm(1.0, 4.0, P[:, 0] - HINGE[0])); return np.stack([j, np.clip((x - N0[0]) / (HJ[0] - N0[0]), 0, 1), np.clip(m * (.10 + .55 * D['lock_t'] ** 1.6 * (D['mane'] < .5)), 0, 1)], 1)
# ------------------------------------------------------------------ the paint
SAND, BROWP, CHEEK, UNDER, MUZ, CHIN_, NOSEK, STRIPE, EARB, INK = [hexc(c) for c in ('#A88C62', '#D0BC98', '#A58E6D', '#CBBB9C', '#D2C7AE', '#D9D0BC', '#3A302B', '#7A5D35', '#3A2A1E', '#241A14')]
RAMP = np.array([hexc(c) for c in ('#CBAC79', '#B28D57', '#89663F', '#624733', '#443127', '#2A1F19')]); GREY_ = hexc('#8C8474')
SKIN, FOLD, WORN = hexc('#918273'), hexc('#5E5144'), hexc('#B5A797')
_o = lambda pts: (lambda a, r: CubicSpline(np.r_[a - TAU, a, a + TAU], np.r_[r, r, r]))(*(lambda q: (lambda a, r: (a[np.argsort(a)], r[np.argsort(a)]))(np.arctan2(q[:, 1] + 2, q[:, 0] + 3), np.hypot(q[:, 0] + 3, q[:, 1] + 2)))(np.array(pts, float)))
LIGHT = _o([(5.1, 10.3), (1.5, 13.5), (-5, 14.5), (-11, 11), (-14, 3), (-14, -7), (-10, -16), (-3, -19.5), (4, -17), (9, -14), (11, -6), (9, 1)])
def deep(q):
    """0 beside the face (pale), .3 gold, .6 brown, 1 the nearly black outer edge"""
    x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); rho = np.sqrt((np.hypot(x + 3, y + 2) / LIGHT(np.arctan2(y + 2, x + 3))) ** 2 + (z / 19.5) ** 2); return sm(.62, 1.62, rho) * .95 + .16 * sm(3.6, .6, z) * sm(6, 12, y) - .10 * sm(4, -2, START(np.clip(y, -14, 14)) - x)
def ramp(t): t = np.clip(t, 0, 1) * (len(RAMP) - 1.001); i = t.astype(int); return mix(RAMP[i], RAMP[i + 1], W1(t - i))
bell = lambda v, w: np.exp(-(v / w) ** 2)
def line(q, a, b, w):
    """how near a point is to a stroke from a to b (half a head): 1 on it"""
    a, b = A(*a), A(*b); d = b - a; p = q * [1, 1, 0] + np.abs(q) * [0, 0, 1] - a; t = np.clip(p @ d / (d @ d), 0, 1); return bell(np.linalg.norm(p - t[:, None] * d, axis=1), w * (.35 + .65 * np.sin(PI * np.clip(t, .06, .94))))
def paint(P, N, D, O):
    """colour (0..1) and how much higher the skin is there (m)"""
    q = P - C; x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); qa = np.stack([x, y, z], 1); face, muz, chin, mane, neck, ear, nose, tooth, tong = shares(D, [('face', 'brow', 'cheek', 'jaw'), ('muzzle',), ('chin',), ('mane',), ('neck',), ('ear',), ('nose',), ('tooth', 'ltooth'), ('tongue',)], 3.2)
    n1, n2 = grain(x * .55, y * .55, z * .55, 2), grain(x * .16 + 3, y * .16, z * .16, 2); far = D.get('mane', np.full(len(x), FAR)); hairy = np.clip(mane, 0, 1)
    f1, f2 = along(q, N, .75, .075, 7, 1), along(q, N, 1.3, .24, 7, 5); f3 = grain(x * .9 + 9, y * .9, z * .9, 2); m1, m2, m3 = along(q, N, 3.0, .10, 9, 2), along(q, N, 4.5, .36, 9, 8), along(q, N, 6.0, 1.1, 9, 12)
    # the face: sand on the nose, pale over and under the eye, dark in the middle of the forehead, nearly white at the chin
    c = np.ones((len(q), 3)) * CHEEK; c = mix(c, SAND, W1(sm(4.6, 2.6, z) * sm(1, 6, x)))
    c = mix(c, SAND * [.93, .88, .80], W1(sm(4.5, 9.5, y + .8 * n1) * .75)); c = mix(c, BROWP, W1(np.clip(bell(x - 10.9, 1.9) * bell(y - 5.6, 1.15) * bell(z - 3.3, 1.35) * 1.1, 0, .9))); c = mix(c, UNDER, W1(bell(x - 10.2, 2.2) * bell(y - .9, .85) * bell(z - 5.0, 1.9) * .9)); c = mix(c, UNDER, W1(sm(-1, -6, y) * sm(9, 3, x) * .45))
    c = mix(c, STRIPE, W1(bell(z - .12 * n1, .55 + .05 * np.clip(y - 5, 0, 6)) * sm(5.0, 7.4, y) * .62)); c = mix(c, STRIPE, W1(line(qa, (9.4, 7.2, 1.5), (5.4, 9.6, 2.2), .55) * .36 + line(qa, (9.7, 6.2, 5.0), (7.2, 7.8, 5.6), .5) * .25)); c = mix(c, STRIPE * .9, W1(line(qa, (15.8, .2, 3.0), (12.4, 1.2, 4.1), .55) * .35))
    k = W1(np.clip(muz * 1.1, 0, 1)); c = c * (1 - k) + mix(MUZ, SAND * .97, W1(np.clip(sm(-4.6, -1.6, y + .5 * n1) * .85 + sm(14.5, 11, x) * .6, 0, .95))) * k; k = W1(np.clip(chin * 1.15, 0, 1)); c = c * (1 - k) + mix(CHIN_, SAND, W1(sm(13.5, 9.5, x + .5 * n1) * .85)) * W1(.93 + .06 * n1) * k
    c = c * W1(np.clip(.97 + .115 * f1 + .055 * f2 + .035 * f3, .68, 1.22)) * (1 + W1(.05 * n2) * [1, .6, .1]); h = .007 * f1 + .008 * f2
    for i, (y0, n) in enumerate(((-2.6, 4), (-3.45, 5), (-4.3, 5), (-5.15, 5), (-5.9, 4))):                                # rows of dark dots, where the whiskers stand
        for j in range(n): w = np.hypot(x - (17.0 - j * 1.02 - .22 * (i % 2)), y - (y0 - .07 * j)); c = mix(c, INK, W1(sm(.17, .05, w) * sm(1.2, 2.0, z) * np.clip(muz * 1.5, 0, 1) * .62)); h -= .05 * sm(.26, .08, w) * muz
        c = mix(c, STRIPE, W1(bell(y - y0 + .07 * (17 - x), .11) * sm(17.4, 16, x) * sm(12, 13.4, x) * sm(1.2, 2, z) * muz * .28))
    # an old face: scars, small dark nicks, a grey muzzle
    for a, b_, w in (((13.6, 3.6, .1), (12.0, 4.6, 1.6), .13), ((15.4, 2.0, 1.1), (14.2, 2.4, 2.2), .11), ((8.6, 1.2, 7.4), (6.6, -.8, 8.2), .15), ((11.6, -1.4, 5.8), (9.8, -2.6, 6.9), .12)): k = line(qa, a, b_, w); c = mix(c, hexc('#D8B79A'), W1(k * .34)); c = mix(c, STRIPE * .7, W1(line(qa, A(*a) + [0, -.16, 0], A(*b_) + [0, -.16, 0], w * .7) * .10)); h -= .07 * k
    s_ = grain(x * 1.1 + 40, y * 1.1, z * 1.1); c = mix(c, INK, W1(sm(.95, 1.15, s_) * sm(3, 6, x) * sm(2, 3, z) * (1 - np.clip(muz + chin, 0, 1)) * .30))
    # the eye: black rims, a dark line from the inner corner to the nose, a dark tip outward
    e = qa - (EYE - C); r = np.linalg.norm(e / A(1.5, 1.08 + .1 * (0), 1.38), axis=1); c = mix(c, INK, W1(sm(1.24, 1.06, r))); c = mix(c, INK, W1(np.clip(line(qa, (11.3, 2.3, 3.5), (13.0, .7, 3.35), .42) * .85 + line(qa, (8.6, 3.5, 6.0), (7.2, 3.3, 7.3), .30) * .6, 0, .9))); c = c * W1(1 - .34 * bell(x - 9.9, 1.7) * bell(y - 4.35, .62) * bell(z - 4.6, 1.7)); w = sm(2.9, 1.8, r) * sm(1.25, 1.6, r); fine_ = np.sin(r * 13 + 2.2 * n1 + .8 * f3); h += w * .045 * fine_; c = c * W1(1 - .07 * w * (.5 + .5 * fine_))
    # lips and nose
    cut = D.get('cut', far); low = (y < -5.0) * (x > 8.5) * (1 - tooth); lip = sm(.42, .10, np.abs(cut)) * low; c = mix(c, INK, W1(lip * .9)); within = sm(.35, -.1, cut) * low; c = mix(c, GUM * .32, W1(within * (1 - tong) * .85)); c = mix(c, INK, W1(bell(z, .17) * (x > 16.3) * (y < -3.4) * (y > -7.4) * .9)); h -= .12 * bell(z, .25) * (x > 16.3) * (y < -3.4) * (y > -7.4)
    ne, _, _ = cells(z * 6.0, (y + x * .6) * 6.0, 3); k = np.clip(nose * 1.25, 0, 1) * sm(-.4, -.95, y - .10 * z); hole = sm(.35, -.05, np.minimum(D.get('hole', far), 9)); base = c.copy(); c = c * W1(1 - k) + NOSEK * W1((.97 + .10 * sm(0, .3, ne) + .35 * np.clip(N[:, 1], 0, 1))) * W1(k); c = mix(c, INK * .4, W1(hole * .95)); h = h * (1 - k) + .010 * sm(0, .25, ne) * k
    # the ear: long pale hair inside, dark behind
    F = N[:, 0] * .81 + N[:, 2] * np.sign(q[:, 2]) * .58; inn = sm(.2, -.35, D.get('earcut', far)) if 'earcut' in D else 0 * x; inn = np.maximum(inn, sm(.5, .0, np.abs(D.get('earcut', far)))) * sm(-.3, .2, F); eh = along(q, N, 1.6, .22, 7, 4); ec = mix(ramp(.22 + .12 * n1 + .12 * eh), EARB, W1(sm(.15, -.45, F) * .85)); ec = mix(ec, mix(EARB, BROWP, W1(np.clip(.16 + .10 * eh + .62 * sm(1.9, 3.3, np.linalg.norm(q * [1, 1, 0] + z[:, None] * [0, 0, 1] - EARC - A(.9, -.1, .7), axis=1)), 0, 1))), W1(inn)); c = c * W1(1 - ear) + ec * W1(ear * np.clip(face + muz + chin + mane + neck + ear + nose + tooth + tong, 0, 1)); h = h * (1 - ear) + .008 * eh * ear
    # hair grows out over the edge of the face: no line where the mane begins
    e = START(np.clip(y, -14, 14)) - x; hairy = np.maximum(hairy, np.clip(face, 0, 1) * sm(-4.6, -.2, e + 1.1 * n1 + .8 * m2 + .6 * m1 - .6 * sm(-4, -9, y)))
    # the mane: pale at the face, gold, brown, nearly black at the edge; strands, and every lock a tone of its own
    i, t = D['lock_i'], D['lock_t']; tone = DICE[(i * 7).astype(int) & 63, 5, 5] * (D.get('mane', far) < 1.2); dk = deep(q) + .03 * tone * sm(.05, .35, t) + .05 * m2 + .06 * m3 + .07 * n2 + .05 * t; mc = ramp(dk); mc = mix(mc, GREY_, W1(sm(.35, .8, m1 * .5 + n1 * .5) * bell(dk - .62, .2) * .45)); st = np.clip(.96 + .13 * m1 + .09 * m2 + .07 * m3, .55, 1.30); mc = mc * W1(st); c = c * W1(1 - hairy) + mc * W1(hairy); h = h * (1 - hairy) + (.012 * m1 + .013 * m2 + .020 * m3) * hairy
    # the neck: an old tortoise. Small worn scales, dark in the folds, moss where rain stays
    a = np.arctan2(z * .85, y - np.interp(x, [-34, -13, 0], [-13, -8, 0])); v, tn, mid = cells(x * 1.05, a * 11.0); k = sm(.02, .24, v); nc = mix(SKIN * W1(.90 + .16 * tn), WORN, W1(sm(.42, .05, mid) * .5)); nc = mix(FOLD, nc, W1(k * .8 + .2)); fold = folds(P[:, 0] + .22 * P[:, 1] + .7 * grain(P[:, 0] * .1, P[:, 1] * .16, np.abs(P[:, 2]) * .16), 3.4, 0, 2.2); nc = nc * W1(mix(.42, 1.05, sm(.25, .85, fold))); nc = mix(nc, hexc('#5E6B34') * W1(.8 + .3 * n1), W1(sm(.45, .95, N[:, 1] + .35 * n2) * sm(-.1, .5, n1) * .6)); c = c * W1(1 - neck) + nc * W1(neck); h = h * (1 - neck) + (.13 * k + .12 * fold) * neck
    c = c * W1(1 - tooth) + hexc('#D9CDAE') * W1(tooth * (.92 + .1 * n1)); c = c * W1(1 - tong) + hexc('#8E5650') * W1(tong * (.8 + .3 * n1)); return np.clip(c * W1(mix(mix(.40, .66, hairy), 1.06, O)), 0, 1), h.astype(F4)
def lid_paint(P, N):
    """a lid: thin wrinkled skin, black and wet at its edge"""
    a = np.arctan2(np.abs(P[:, 1]), P[:, 0]) + .10 * (P[:, 1] < 0); w = np.sin(a * 17 + .8 * np.sin(P[:, 2] * 2.4)); c = mix(CHEEK, UNDER, W1((P[:, 1] < 0) * .8)) * W1(.90 + .10 * w); return np.clip(mix(c, INK, W1(sm(.42, .20, a) * .95)), 0, 1), .05 * w
def lid(up):
    """a lid: a piece of a ball round the eye, thick at its edge. The edge lies at x = 1 (forward) when it is shut; turned about z it opens"""
    n, m = 13, 7; a = np.linspace(-PI / 2, PI / 2, n); b = np.linspace(0, PI * (.52 if up else .44), m); s = 1 if up else -1; R = ER * (1.13 + .07 * np.cos(np.linspace(0, PI, m)))[:, None]
    P = np.stack([np.cos(b)[:, None] * np.cos(a) * R, s * np.sin(b)[:, None] * np.cos(a) * R, np.ones((m, 1)) * np.sin(a) * R * 1.05], -1); lip = P[0] * (ER * .985 / np.linalg.norm(P[0], axis=1, keepdims=True)); P = np.concatenate([lip[None], P]); N = unit(P); N[0] = (0, -s, 0); m += 1; I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); return P, N, t
