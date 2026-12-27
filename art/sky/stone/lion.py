"""WOLKENTUIN, the living lion turtle: its body as one skin that bends (head with jaw, lids and ears, neck, four limbs, tail, trunk), in three levels of
detail, with a painted atlas of its own (colour + the small shapes as a normal map) and the loose hair of the mane as ribbons. All shapes and all paint
are made here with numbers: soft bodies as distance fields; the paint is worked out per point of the atlas from where that point lies on the body.

    python lion.py <assets folder> [--size 2048] [--fast] [--keep file.npz]     (python with bpy: thins out the nets and lays them flat)
      lionturtle.pack     lb_head, lb_limb, lb_tail, lb_trunk, lb_lid_u, lb_lid_d: names end in _h (near, PC), _m (near, phone), _f (far); lb_hair_h, _m
      lion.webp lion_n.webp (+ _s)   colour, normal map          mane.webp (+ _s)   hair, leaves and hanging plants, with alpha
echo/turtle_body.js hangs it on bones. 1/8 of its size like turtle.pack; x to the head, y up, z to the side. The head and the trunk are one half (z >= 0): the
other is its mirror. The colours of the points are no colours here but how loose it hangs: r jaw, g ear, b wind (hair: r where its root is, g its own beat, b wind).
"""
import sys, os, math, time, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]   # the ones beside it first, the rest from art/sky
import turtle as T
from turtle import A, PI, TAU, unit, sm, mix, hexc, net, thin, put
from multiprocessing import get_context
F4 = np.float32
FAST = '--fast' in sys.argv
def opt(n, d): return type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
SIZE = opt('--size', 2048)

# ------------------------------------------------------------------ soft noise: a grid of dice, looked up between its points
_R = np.random.default_rng(5); DICE = _R.random((64, 64, 64)).astype(F4) * 2 - 1
def grain(x, y, z=0.0, o=1):
    """soft noise, -1..1, one lump about one unit wide; o: how many finer ones on top"""
    x, y, z = [np.asarray(a, F4) for a in np.broadcast_arrays(x, y, z)]; s = np.zeros(x.shape, F4); a, t = 1.0, 0.0
    for k in range(o):
        X = [q * 2 ** k + 7.3 * k + 11 for q in (x, y, z)]; I = [np.floor(q).astype(np.int32) for q in X]; f = [q - i for q, i in zip(X, I)]; f = [q * q * (3 - 2 * q) for q in f]; i0 = [i & 63 for i in I]; i1 = [(i + 1) & 63 for i in I]
        c = lambda a_, b_: DICE[a_, b_, i0[2]] * (1 - f[2]) + DICE[a_, b_, i1[2]] * f[2]
        s += a * ((c(i0[0], i0[1]) * (1 - f[1]) + c(i0[0], i1[1]) * f[1]) * (1 - f[0]) + (c(i1[0], i0[1]) * (1 - f[1]) + c(i1[0], i1[1]) * f[1]) * f[0]); t += a; a *= .5
    return s / t * 1.35
def cells(u, v, seed=0):
    """a field of plates: how far to the border (0 in the groove), a tone for each plate, and how far to its middle"""
    iu, iv = np.floor(u).astype(np.int32), np.floor(v).astype(np.int32); d1 = np.full(u.shape, 9, F4); d2 = d1.copy(); tone = np.zeros(u.shape, F4)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = iu + a, iv + b; ju = DICE[(p + seed) & 63, q & 63, 3]; jv = DICE[p & 63, (q + seed) & 63, 9]; d = np.hypot(p + .5 + .36 * ju - u, q + .5 + .36 * jv - v); near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d)); tone = np.where(near, DICE[p & 63, q & 63, 17], tone); d1 = np.where(near, d, d1)
    return d2 - d1, tone, d1
def scales(P, s, seed=0):
    """plates on any skin, whichever way it lies (s: how many a metre): how far to the groove, a tone of its own for each, how far to its middle"""
    X = [np.asarray(P[:, i], F4) * s + 31.7 + seed * 7.3 for i in range(3)]; I = [np.floor(q).astype(np.int32) for q in X]; d1 = np.full(len(P), 9, F4); d2 = d1.copy(); tone = np.zeros(len(P), F4)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                i, j, k = I[0] + a, I[1] + b, I[2] + c; u, v, w = i & 63, j & 63, k & 63; d = np.sqrt((i + .5 + .38 * DICE[u, v, w] - X[0]) ** 2 + (j + .5 + .38 * DICE[v, w, u] - X[1]) ** 2 + (k + .5 + .38 * DICE[w, u, v] - X[2]) ** 2); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); tone = np.where(near, DICE[w, v, u], tone); d1 = np.where(near, d, d1)
    return d2 - d1, tone, d1
def shellfish(P, s, where, seed=0):
    """barnacles: small worn cones with a dark mouth, in crowds. Answer: how much of the skin they hide, their colour, how high they stand"""
    e, t, m = scales(P, s, seed); on = sm(.50, .42, m) * (t > -.35) * sm(.30, .62, where); wall = np.sin(np.arctan2(grain(P[:, 0] * s * 3, P[:, 1] * s * 3, P[:, 2] * s * 3), m) * 9); mouth = sm(.19, .13, m); return on, hexc('#C9C0A6') * W1((.74 + .30 * sm(.45, .2, m) + .06 * wall + .10 * t) * (1 - .78 * mouth)), on * (.30 * sm(.48, .22, m) - .22 * mouth)
def folds(s, w, warp, sharp=1.6):
    """creases across s, every w metres: 1 on the crest, 0 in the crease"""
    return np.abs(np.sin(s / w * PI + warp)) ** (1 / sharp)

# ------------------------------------------------------------------ soft bodies, each part with a round box so that far ones cost nothing
class Bit:
    def __init__(s, f, c, r, k, name, bone=None): s.f, s.c, s.r, s.k, s.name = f, np.asarray(c, float), float(r), k, name
def ell(c, r, k=1.0, name='skin', turn=None): return Bit(T.ell(c, r, turn), c, max(r), k, name)
def cone(a, b, ra, rb, k=1.0, name='skin'): a, b = A(*a), A(*b); return Bit(T.cone(a, b, ra, rb), (a + b) / 2, np.linalg.norm(b - a) / 2 + max(ra, rb), k, name)
def lock(p, r, k=.6, name='mane'): q = np.array([A(*x) for x in p]); c = q.mean(0); b = Bit(T.lock(p, r), c, np.linalg.norm(q - c, axis=1).max() + max(r), k, name); b.line, b.thick = q, r[0]; return b
def spin(a):
    """about z: + lifts the front"""
    c, s = math.cos(a), math.sin(a); return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
FAR = 40.0
class Body:
    def __init__(s, disp=None, half=False): s.bits, s.disp, s.half = [], disp, half
    def add(s, *l): s.bits += l; return s
    def ask(s, P, names=False):
        P = np.asarray(P, float); P = P * [1, 1, 0] + np.abs(P) * [0, 0, 1] if s.half else P; sh = P.shape[:-1]; P = P.reshape(-1, 3); c = (P.min(0) + P.max(0)) / 2; R = np.linalg.norm(P - c, axis=1).max(); d = np.full(len(P), FAR); N = {}
        for b in s.bits:
            if np.linalg.norm(b.c - c) - b.r - R > 9: continue
            v = b.f(P)
            if b.name == 'cut': d = -smin(-d, v, b.k)
            else: d = smin(d, v, b.k)
            if names: N[b.name] = np.minimum(N[b.name], v) if b.name in N else v
        if s.disp is not None: d = d - s.disp(P, d)
        return (d.reshape(sh), {k: v.reshape(sh) for k, v in N.items()}) if names else d.reshape(sh)
    def __call__(s, P):
        P = np.asarray(P, float)
        if P.ndim > 2 and P[..., 0].size > 4096:                                                # a block of the grid: in small cubes
            o = np.empty(P.shape[:-1]); n = 12
            for i in range(0, P.shape[0], n):
                for j in range(0, P.shape[1], n):
                    for k in range(0, P.shape[2], n): q = (slice(i, i + n), slice(j, j + n), slice(k, k + n)); o[q] = s.ask(P[q])
            return o
        return s.ask(P)
def _work(a):
    body, P, N = BODIES[a[0]], a[1], a[2]; e = .10; K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); g = sum(body.ask(P + k * e)[:, None] * k for k in K); g = unit(g); d, D = body.ask(P, True); o = 1.0
    for r in (.7, 1.8, 4.5): o = o * mix(1, np.clip(body.ask(P + g * r) / r, 0, 1), .40)
    best = np.full(len(P), FAR); D['lock_i'], D['lock_t'], D['lock_a'], D['lock_r'] = [np.zeros(len(P)) for _ in range(4)]; Q = P * [1, 1, 0] + np.abs(P) * [0, 0, 1] if body.half else P; c = (Q.min(0) + Q.max(0)) / 2; R = np.linalg.norm(Q - c, axis=1).max()   # which lock of hair, how far along it, and on which side of it
    for i, b in enumerate(body.bits):
        if not hasattr(b, 'line') or np.linalg.norm(b.c - c) - b.r - R > 1: continue
        v = b.f(Q); L = b.line; n = len(L) - 1; e = np.linalg.norm(np.diff(L, axis=0), axis=1); s0 = np.r_[0, np.cumsum(e)]; bd = np.full(len(Q), 1e9); bt = np.zeros(len(Q)); ba = np.zeros(len(Q))
        for j in range(n):
            u = (L[j + 1] - L[j]) / e[j]; q = Q - L[j]; t = np.clip(q @ u, 0, e[j]); w = q - t[:, None] * u; dd = np.linalg.norm(w, axis=1); x = unit(np.cross(u, A(.31, .2, .93))); y = np.cross(u, x); m = dd < bd; bd = np.where(m, dd, bd); bt = np.where(m, s0[j] + t, bt); ba = np.where(m, np.arctan2(w @ y, w @ x), ba)
        m = v < best; best = np.where(m, v, best); D['lock_i'][m] = i; D['lock_t'][m] = bt[m] / s0[-1]; D['lock_a'][m] = ba[m]; D['lock_r'][m] = s0[-1]
    return g.astype(F4), d.astype(F4), {k: v.astype(F4) for k, v in D.items()}, o.astype(F4)
BODIES = {}
def look_at(name, P, N, ways=3):
    """for many points of a body: the true way out, how deep under the skin, how far every named part is, how open it lies"""
    q = np.floor(P / 3).astype(int); q -= q.min(0); o = np.lexsort(q.T); n = 4000; job = [(name, P[o[i:i + n]], N[o[i:i + n]]) for i in range(0, len(P), n)]
    with get_context('fork').Pool(ways) as p: R = p.map(_work, job, 4)
    back = np.empty(len(P), int); back[o] = np.arange(len(P)); names = {k for r in R for k in r[2]}
    return np.concatenate([r[0] for r in R])[back], np.concatenate([r[1] for r in R])[back], {k: np.concatenate([r[2].get(k, np.full(len(r[1]), FAR, F4)) for r in R])[back] for k in names}, np.concatenate([r[3] for r in R])[back]

# ------------------------------------------------------------------ the bones (the same numbers as in echo/turtle_body.js)
N0, N1, N2, HJ = A(0, 0, 0), A(5, 0, 0), A(10, .5, 0), A(14, 1.5, 0)         # a short thick neck: the head sits low between the shoulders, under the edge of the shell
C = HJ + A(2, 1.0, 0)                                                        # the middle of the skull
at = lambda x, y, z=0.0: C + A(x, y, z)
HINGE, OPEN = at(1.5, -4.6), .20                                             # the jaw: its hinge, and how far it is open while we make it
EYE, ER, ELOOK = at(9.55, 2.55, 4.75), 1.62, unit(A(1, -.06, .40))           # to the front, deep under the brow: it looks at you
EARS = at(.4, 5.4, 9.4)
LAMP, LS = at(14.6, -18.0), 1.35                                                       # our own mark: a worn temple lantern in its beard
def jawed(p): return HINGE + (np.asarray(p, float) - HINGE) @ spin(-OPEN)
# --------------------------------------------------- the head: the face of an old stone guardian lion
def wedge(a, b, ra, rb, flat, k=.8, name='ear'):
    """a pointed leaf from a to b, `flat` times thinner along x"""
    a, b = A(*a), A(*b); s = A(flat, 1, 1); f = T.cone(a * s, b * s, ra, rb); return Bit(lambda P: f(P * s) / flat ** .5, (a + b) / 2, np.linalg.norm(b - a) / 2 + max(ra, rb) + .5, k, name)
def snail(b, p, n, R, hand):
    """a curl like a snail's shell: a low cone on the skin; its winding is cut by coil()"""
    p, n = A(*p), unit(A(*n)); u = unit(np.cross(n, A(.2, .1, 1) if abs(n[2]) < .8 else A(1, .1, 0))); b.curls.append((p, n, u, np.cross(n, u), R, hand)); f = T.ell((0, 0, 0), (R, R, R * .80)); M = np.stack([u, np.cross(n, u), n]); b.add(Bit(lambda P: f((P - p) @ M.T), p, R, .22, 'curl'))
def coil(curls, P, half=True):
    """for points: how far from the nearest curl's middle (in its radius), and where on the winding (1 on the back of the coil, 0 in the groove)"""
    Q = P * [1, 1, 0] + np.abs(P) * [0, 0, 1] if half else P; best = np.full(len(P), 9.0); w = np.zeros(len(P)); no = np.zeros(len(P))
    for i, (p, n, u, v, R, hand) in enumerate(curls):
        q = Q - p; z = q @ n; r = np.linalg.norm(q, axis=1) / R; m = (r < best) & (z > -.55 * R); x, y = q @ u, q @ v; rho = np.hypot(x, y) / R; a = np.arctan2(y, x) * hand; g = .5 + .5 * np.cos(a + TAU * 2.15 * np.clip(rho, 0, 1.2) ** .85); g = np.maximum(g ** .7, sm(.20, .08, rho)); best = np.where(m, r, best); w = np.where(m, g, w); no = np.where(m, i, no)
    return best, w, no
def flame(p, w, k=.6, name='mane', tip=.16, n=11):
    """a lock of carved hair along a smooth line: narrow at its root, full in the middle, to a point"""
    p = [A(*x) for x in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; q = []
    for i in range(n + 1):
        u = i / n * (len(p) - 3); j = min(int(u), len(p) - 4); u -= j; a, b, c, d = p[j:j + 4]; q.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    R = [w * (.74 + .42 * math.sin(PI * min(1, i / n * 1.25))) * (1 - (i / n) ** 2.6) + tip for i in range(n + 1)]; fs = [T.cone(q[i], q[i + 1], R[i], R[i + 1]) for i in range(n)]; q = np.array(q); c = q.mean(0); b = Bit(lambda P: np.minimum.reduce([f(P) for f in fs]), c, np.linalg.norm(q - c, axis=1).max() + max(R), k, name); b.line, b.thick = q, w; return b
def head():
    b = Body(half=True); r = np.random.default_rng(4); b.curls = []
    def disp(P, d):
        q = P - C; x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); near = np.abs(d) < 2.5; g = grain(P[:, 0] * .16, P[:, 1] * .2, P[:, 2] * .2); e = np.linalg.norm((P - EYE) / A(1.5, 1.0, 1.3), axis=1)
        bags = sm(1.6, 2.2, e) * sm(5.2, 3.2, e) * sm(1.6, .2, y - 1.6) * .34 * (folds(e, .95, .9 * g) - .5)                                                      # heavy folds under the eye
        frown = sm(2.6, 1.2, z) * sm(8.2, 9.4, x) * sm(3.0, 4.4, y) * sm(10.5, 8.5, y) * .42 * (folds(z + .10 * (y - 5), .92, .4 * g) - .5)                          # deep folds between the brows
        snarl = sm(4.4, 2.6, z) * sm(8.6, 9.8, x) * sm(14.6, 13.0, x) * sm(1.2, 2.0, y) * sm(5.2, 4.2, y) * .40 * (folds(y + .35 * x - .5 * z, 1.05, .6 * g) - .5)     # and across the bridge of the nose
        jowl = sm(4, 7, x) * sm(13.5, 11, x) * sm(.6, -.8, y) * sm(-6.5, -4.5, y) * sm(5.2, 6.6, z) * .42 * (folds(np.hypot(x - 11.5, y + 1.0) + .3 * z, 1.35, 1.0 * g) - .5)
        w = 0 * d; m = near & (x < 8.5)
        if m.any(): c, k, _ = coil(b.curls, P[m]); w[m] = sm(1.12, .96, c) * .62 * (k - .55)
        return near * (bags + frown + snarl + jowl) + w
    b.disp = disp
    b.add(cone(N0 + A(-10, -1, 0), at(-3, -1), 12.0, 9.6, 1, 'neck'))
    # the skull: almost a ball, and before it a broad flat face
    b.add(ell(at(-.6, 1.0), (9.7, 9.3, 10.2), 3, 'face'), ell(at(4.6, .8), (6.0, 7.2, 8.7), 2.2, 'face'), ell(at(6.3, -2.4, 7.3), (3.9, 3.7, 3.3), 1.5, 'face'), ell(at(9.6, .2, 6.1), (1.9, 1.1, 2.2), .9, 'face'))
    b.add(cone(at(9.4, 4.7, .7), at(12.6, 1.7, 1.1), 1.9, 1.6, 1.0, 'bridge'))
    b.add(ell(at(10.0, -2.3), (4.4, 3.4, 7.0), 1.4, 'muzzle'), ell(at(12.0, -2.7, 3.5), (3.1, 2.9, 4.0), .6, 'muzzle'))
    # the brow: a heavy ridge that begins low in the middle, sweeps up and ends in a curl at the temple, and three flames laid over it
    b.add(flame([at(12.4, 4.0, 1.3), at(12.3, 5.0, 3.4), at(11.2, 5.9, 5.8), at(9.0, 6.9, 8.0)], 1.12, .5, 'brow', .75)); snail(b, at(7.9, 7.4, 8.8), (.62, .35, .72), 1.9, 1)
    for p, w in (([at(12.0, 5.3, .9), at(11.6, 6.6, 1.9), at(10.4, 7.8, 2.5), at(9.2, 8.5, 2.2)], .72), ([at(11.8, 6.1, 3.0), at(11.0, 7.3, 4.4), at(9.6, 8.2, 5.3), at(8.4, 8.8, 5.2)], .78)): b.add(flame(p, w, .4, 'brow'))
    # the jaw: the inside of the mouth, the tongue, and the tusks that stand up from it
    b.add(ell(at(9.2, -6.1), (6.4, 1.05, 6.2), .45, 'cut', spin(-OPEN * .45)))
    J = lambda *l: [Bit((lambda f: lambda P: f(HINGE + (P - HINGE) @ spin(-OPEN).T))(q.f), jawed(q.c), q.r, q.k, q.name) for q in l]
    def JL(p, r, k, name): return lock([jawed(x) for x in p], r, k, name)
    b.add(*J(ell(at(10.2, -8.6), (4.7, 2.4, 5.5), 1.2, 'chin'), cone(at(1.5, -5.6, 7.2), at(10.2, -8.6, 4.6), 2.9, 2.4, 1.6, 'jaw'), ell(at(5.5, -9.2), (6.5, 2.0, 5.4), 1.8, 'jaw'), ell(at(9.4, -7.0), (4.6, .85, 3.0), .5, 'tongue')))
    b.add(JL([at(13.0, -7.6, 5.2), at(14.6, -5.6, 5.7), at(15.1, -3.4, 5.9), at(14.7, -1.3, 5.7)], (1.0, .18), .3, 'ltooth'), JL([at(14.0, -7.4, 2.5), at(15.0, -5.8, 2.6), at(15.1, -4.0, 2.5)], (.66, .16), .2, 'ltooth'))
    # nose: short and wide
    b.add(ell(at(14.2, .75), (2.0, 1.45, 2.3), .5, 'nose'), ell(at(13.7, .05, 2.65), (2.0, 1.45, 1.55), .4, 'nose'), cone(at(15.4, -.6), at(15.2, -2.6), .8, .5, .5, 'nose'), ell(at(15.8, -.25, 1.75), (1.2, .62, .85), .25, 'cut'))
    b.add(ell(EYE + ELOOK * .95, (1.75, .98, 1.85), .5, 'cut'))
    # ears: pointed, straight out to the sides
    e0, e1 = EARS + A(0, 0, 0), EARS + A(-2.2, 4.0, 10.5); b.add(wedge(e0, e1, 3.1, .35, 1.7, .9), wedge(e0 + A(1.5, .5, 1.2), e1 + A(1.2, -.9, -2.6), 1.9, .15, 1.3, .35, 'cut'))
    # rows of curls from the brow over the back of the head
    cen, i = at(-.8, 1.0), 0
    for ph, R, amax in ((46, 2.05, 72), (70, 2.6, 84), (92, 2.75, 152), (117, 2.9, 138), (141, 2.8, 150)):
        ph = math.radians(ph); L = 10.0 * math.sin(ph); da = 2 * R * .90 / L; a = da * (.5 if i % 2 == 0 else 1.0)
        if i % 2: snail(b, cen + A(10.0 * math.cos(ph), L * .98, 0), (math.cos(ph), math.sin(ph), 0), R * .92, 1)
        while a < math.radians(amax):
            d = A(math.cos(ph), math.sin(ph) * math.cos(a), math.sin(ph) * math.sin(a)); p = cen + d * A(10.2, 11.0, 10.8)
            if np.linalg.norm(p - EARS - A(0, .3, .8)) > R + .5: snail(b, p, d, R * r.uniform(.94, 1.04), 1 if (i + int(a / da)) % 2 else -1)
            a += da
        i += 1
    # longer flames of hair at the edge, and a fringe along the cheeks and the jaw
    for ph, n, l, w, lo in ((82, 4, 7.0, 1.25, 142), (98, 7, 9.5, 1.5, 106), (118, 11, 11.5, 1.65, 50), (140, 10, 13.0, 1.75, 38)):
        for j in range(n):
            a = math.radians(lo + (166 - lo) * (j + .5 * (ph == 124)) / (n - .5)); p_ = math.radians(ph); d = A(math.cos(p_), math.sin(p_) * math.cos(a), math.sin(p_) * math.sin(a)); p = cen + d * A(8.4, 8.4, 9.4); q = l * r.uniform(.88, 1.14); down = max(0, -d[1]); side = unit(np.cross(d, A(1, 0, 0))) * (1 if (j + int(ph)) % 2 else -1); o = unit(d * A(.30, 1, 1) + A(-.05, -.35 * down, 0))
            b.add(flame([p, p + o * q * .34 + side * .7, p + o * q * .72 - side * .9 + A(-.6, 0, 0), p + o * q * 1.02 + side * .5 + A(-1.6, 0, 0), p + o * q * 1.12 + side * 2.0 + A(-2.0, 0, 0)], w * r.uniform(.9, 1.1), .5))
    # the beard: long locks that wave
    for z, l, w in ((.0, 11.0, 1.25), (1.7, 13.0, 1.2), (3.4, 12.0, 1.2), (5.0, 10.0, 1.1), (6.4, 7.5, 1.0)): x = 11.4 - z * .35; b.add(flame([jawed(q) for q in [at(x, -8.8, z)] + [at(x - .3 - .5 * j + 1.0 * math.sin(j * 1.9 + z), -9.4 - l * j / 4, z * (1 + .07 * j) + 1.0 * math.sin(j * 1.7 + z * 1.3)) for j in range(1, 5)]], w, .4, 'beard'))
    # the lantern: a hood, a body with openings, a foot; it hangs on a cord from the chin
    b.add(cone(at(14.4, -9.2), LAMP + A(0, 3.6, 0), .55, .48, .2, 'cord')); f = (lambda P: _lamp((P - LAMP) / LS) * LS); b.add(Bit(f, LAMP, 4.2 * LS, .05, 'lamp'))
    return b
def _lamp(q):
    """six sided: a hood with turned-up corners, a body, a foot"""
    a = np.arctan2(q[..., 2], q[..., 0]); s = PI / 3; a6 = np.abs((a + s / 2) % s - s / 2); r = np.hypot(q[..., 0], q[..., 2]); h = r * np.cos(a6); y = q[..., 1]; up = .5 * (a6 / (s / 2)) ** 4
    body = np.maximum(h - (1.25 + .10 * y / 1.6), np.abs(y) - 1.6); hood = np.maximum(h - np.clip(2.5 - 1.15 * (y - 1.4 - up), .28, 2.5), np.maximum(1.4 + up * np.clip(r / 2.4, 0, 1) - y, y - 3.3)) * .72; foot = np.maximum(h - 1.75, np.abs(y + 1.85) - .32); drop = np.linalg.norm(q - A(0, -2.9, 0), axis=-1) - .55
    win = np.maximum(np.maximum(np.abs(y) - 1.05, r * np.sin(a6) - .42), 1.02 - h); return np.minimum(np.minimum(np.maximum(body, -win), hood), np.minimum(foot, drop))
LEG = [A(0, 0, 0), A(12, -6, 0), A(14, -21, 0), A(22, -27, 0)]                # shoulder, elbow, wrist, toes (turtle_body.js LIMB)
def along(P):
    """how far along the leg a point is, in metres from the shoulder, and how far beside its bone"""
    best, s, o = np.full(len(P), 1e9), np.zeros(len(P)), 0.0
    for a, b in zip([A(-14, 5, 0)] + LEG[1:], LEG[1:] + [A(36, -29, 0)]): d = b - a; l = np.linalg.norm(d); t = np.clip((P - a) @ d / l, 0, l); r = np.linalg.norm(P - a - t[:, None] * d / l, axis=1); m = r < best; best = np.where(m, r, best); s = np.where(m, o + t, s); o += l
    return s, best
def limb():
    """a leg like a pillar with the paw of a lion: it stands bent outwards, as a tortoise stands; made as it stands at rest"""
    b = Body(); r = np.random.default_rng(8); b.curls = []
    def disp(P, d):
        near = np.abs(d) < 3; s, _ = along(P); g = grain(P[:, 0] * .1, P[:, 1] * .12, P[:, 2] * .14); k = np.exp(-((s - 26) / 6) ** 2) + .8 * np.exp(-((s - 42) / 4) ** 2) + .8 * sm(20, 10, s) + .25; w = 0 * d; m = near & (P[:, 0] > 21) & (P[:, 1] < -20)
        if m.any(): c, q, _ = coil(b.curls, P[m], False); w[m] = sm(1.12, .96, c) * .55 * (q - .5)
        return near * (k * sm(24, 19, P[:, 0]) * .40 * (folds(s, 3.0, 1.7 * g) - .55)) + w
    b.disp = disp
    b.add(cone((-10, 3.5, 0), (3, -.5, 0), 10.5, 10.2, 1, 'arm'), cone((3, -.5, 0), LEG[1], 10.0, 8.4, 3, 'arm'), cone(LEG[1], LEG[2], 8.0, 6.7, 3, 'arm'), ell((5, 3.5, 0), (9.0, 6.0, 8.0), 3, 'arm'), ell((9.0, -9.0, 0), (6.8, 6.0, 7.2), 3, 'arm'), ell((14.0, -22.5, 0), (7.4, 5.0, 7.8), 2.5, 'arm'))
    b.add(ell((18.5, -26.2, 0), (9.0, 4.6, 8.9), 2.4, 'paw'))
    for z in (-6.9, -2.35, 2.35, 6.9):
        x = 27.0 - abs(z) * .34; w = 1.0 if abs(z) < 4 else 1.06; b.add(cone((x - 7, -25.6, z * .84), (x - .6, -25.9, z * w), 2.8, 2.75, .6, 'toe'), ell((x + 1.0, -26.9, z * w), (3.0, 2.7, 2.45), .5, 'toe')); snail(b, (x - .3, -23.9, z * w), (.42, .9, 0), 1.95, 1 if z > 0 else -1)
        b.add(flame([(x + 2.8, -26.7, z * w), (x + 5.4, -26.7, z * w * 1.02), (x + 8.0, -28.4, z * w * 1.04), (x + 9.4, -31.2, z * w * 1.05)], 1.42, .25, 'claw', .10, 8)); b.add(ell((x - .5, -29.4, z * .97), (2.4, 1.2, 1.7), .4, 'bean'))
    b.add(ell((16.5, -30.2, 0), (4.6, 1.3, 4.8), .5, 'bean'))
    for i in range(9): a = (i / 8 - .5) * 2; y = -4.0 - 2.1 * (i % 3) - 1.2 * (i % 2); z = a * 7.4; l = r.uniform(8, 12); p = A(5.5 + abs(a) * 3.0, y - 2.5, z); o = unit(A(-1.0, -.35, a * .55)); b.add(flame([p, p + o * l * .35, p + o * l * .7 + A(0, -1.4, 0), p + o * l + A(0, -3.4, 0), p + o * l * 1.1 + A(1.2, -5.6, 0)], 1.5, .7, 'tuft', n=8))     # long hair at the elbow
    for i in range(5): a = (i / 4 - .5) * 2; p = A(8.6 + abs(a) * 1.8, -17.5 - (i % 2) * 1.5, a * 5.8); o = unit(A(-1, -.9, a * .5)); l = r.uniform(4.5, 6.5); b.add(flame([p, p + o * l * .5, p + o * l + A(.4, -1, 0), p + o * l * 1.1 + A(1.2, -2.2, 0)], 1.1, .6, 'tuft', n=6))
    return b
def tail():
    """long and thin, with a tuft like a flame"""
    b = Body(); r = np.random.default_rng(3); b.disp = lambda P, d: (np.abs(d) < 2) * .30 * sm(-30, 0, P[:, 0]) * (folds(P[:, 0], 2.6, 1.2 * grain(P[:, 0] * .1, P[:, 1] * .2, P[:, 2] * .2)) - .55)
    b.add(cone((9, 0, 0), (-12, 0, 0), 7.0, 4.0, 1, 'arm'), cone((-12, 0, 0), (-30, .3, 0), 4.0, 2.3, 2, 'arm'), cone((-30, .3, 0), (-46, .6, 0), 2.3, 1.6, 2, 'arm'))
    for i in range(14):
        a = i * 2.399; o = A(0, math.cos(a), math.sin(a)); p = A(-41 - (i % 5) * 1.7, .5, 0) + o * .8; l = r.uniform(12, 18) * (1.15 if o[1] > .4 else .95); t = np.cross(o, A(1, 0, 0)); b.add(flame([p, p + A(-.30, 0, 0) * l + o * l * .26, p + A(-.62, .06, 0) * l + o * l * .30, p + A(-.95, .16, 0) * l + o * l * .12 + t * 1.0, p + A(-1.12, .34, 0) * l + o * l * .10 + t * 2.2], 1.7, .6, 'tuft', .18, 9))
    return b
def strands():
    """thin things that are too thin for a skin: whiskers, and long hairs from the chin and the cheeks. Answer: points, ways out, triangles, and how each hangs (jaw, neck, wind)"""
    r = np.random.default_rng(12); V, N, K, F = [], [], [], []
    def one(p, r0, jaw, segs=7, wind=.5):
        p = [A(*x) for x in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; q = []
        for i in range(segs + 1): u = i / segs * (len(p) - 3); j = min(int(u), len(p) - 4); u -= j; a, b, c, d = p[j:j + 4]; q.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
        for i in range(segs + 1):
            k = len(V); w = unit(q[min(i + 1, segs)] - q[max(i - 1, 0)]); s = unit(np.cross(w, A(.9, .1, .3))); t = np.cross(w, s); rr = r0 * (1 - (i / segs) ** 1.5) + .05
            for a in (0, TAU / 3, 2 * TAU / 3): o = s * math.cos(a) + t * math.sin(a); V.append(q[i] + o * rr); N.append(o); K.append((jaw, 1, wind * (i / segs) ** 1.6))
            if i:
                for a in range(3): b = (a + 1) % 3; F.extend([(k - 3 + a, k + b, k + a), (k - 3 + a, k - 3 + b, k + b)])
    one([at(13.0, -1.4, 6.2), at(15.0, -.2, 10.0), at(13.6, -2.4, 14.6), at(12.0, -7.0, 17.0), at(13.0, -11.5, 17.6), at(14.6, -14.0, 16.4)], .36, 0, 9, .35)
    one([at(13.4, -2.8, 6.0), at(14.8, -3.2, 9.0), at(13.6, -6.6, 11.6), at(12.6, -11.0, 12.6), at(13.6, -14.4, 11.8)], .27, 0, 7, .35)
    for x, y, z, l in ((13.2, -10.4, 1.0, 10), (12.8, -10.6, 2.9, 14), (11.6, -10.4, 4.6, 12), (9.6, -10.0, 6.0, 13), (6.6, -9.4, 7.4, 11), (3.0, -8.2, 8.8, 10)): one([jawed(q) for q in (at(x, y, z), at(x + .4, y - l * .33, z * 1.1 + r.normal() * .5), at(x - .5, y - l * .68, z * 1.12 + r.normal() * .8), at(x + .4, y - l, z * 1.05 + r.normal()))], .20, 1, 5, .8)
    return np.array(V), np.array(N), np.array(F), np.array(K, float)
# ------------------------------------------------------------------ the trunk under the shell: loose flanks, and the pale plates of the belly (half)
HX, HZ = T.HX, T.HZ
def trunk():
    """rows from under the rim to the middle of the belly; answer: points, ways out, triangles, and (row, along) of each point"""
    rows = A((.985, -8.0), (.975, -10.6), (.975, -14.2), (.95, -18.4), (.89, -22.6), (.80, -26.2), (.67, -29.4), (.50, -31.8), (.30, -33.2), (.12, -33.8), (0, -34.0)).reshape(-1, 2); n = 57; th = np.linspace(0, PI, n); P = []
    for i, (k, y) in enumerate(rows): soft_ = .9 * np.sin(th * 23 + i * 1.3) * (i < 5) + .5 * np.sin(th * 41 - i) * (i < 5); P.append(np.stack([(HX * k + soft_ * .8) * np.cos(th), np.full(n, y), (HZ * k + soft_) * np.sin(th)], 1))
    P = np.array(P); m = len(rows); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = np.cross(a, b); N[-1] = (0, -1, 0); N = unit(N); N = N * np.sign((N[2] * P[2] * [1, 0, 1]).sum()); N[-1] = (0, -1, 0); I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); t = t[np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1) > 1e-3]
    return P, N, t
def lid(up):
    """a lid: a piece of a ball round the eye, thick at its edge. The edge lies at x = 1 (forward) when it is shut; turned about z it opens"""
    n, m = 13, 7; a = np.linspace(-PI / 2, PI / 2, n); b = np.linspace(0, PI * (.50 if up else .42), m); s = 1 if up else -1; R = ER * (1.10 + .05 * np.cos(np.linspace(0, PI, m)))[:, None]
    P = np.stack([np.cos(b)[:, None] * np.cos(a) * R, s * np.sin(b)[:, None] * np.cos(a) * R, np.ones((m, 1)) * np.sin(a) * R * 1.04], -1); lip = P[0] * (ER * .98 / np.linalg.norm(P[0], axis=1, keepdims=True)); P = np.concatenate([lip[None], P]); N = unit(P); N[0] = (0, -s, 0); m += 1; I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); return P, N, t

# ------------------------------------------------------------------ the paint: for points on the skin their colour, and how much higher or lower the skin is there (m)
FAWN, PALE, TAN, RUST_, MID, GOLD_, STRAW, MOSS_, HIDE, HIDE2, SCALE_, DARK, NOSE_, PINK, HORN_, GUM = [hexc(q) for q in ('#BC9258', '#D3C4A0', '#8E7350', '#54412E', '#96693A', '#C4934A', '#CFB277', '#75883F', '#7E7E62', '#97845F', '#B3A47E', '#2E241D', '#4A403B', '#A9796A', '#CFC2A0', '#6E4440')]
W1 = lambda a: np.asarray(a, F4)[:, None]
def shares(D, groups, k=2.4):
    e = [np.exp(-k * np.clip(np.min([D[n] for n in g if n in D] or [np.full(len(D['lock_t']), FAR)], 0), -1.2, 12)) for g in groups]; s = np.sum(e, 0) + 1e-9; return [q / s for q in e]
def hair(D, r):
    """strands along a lock, from its root to its tip: towards the neck old grey roots, and moss over all that lies up"""
    a, t, i, L = D['lock_a'], D['lock_t'], D['lock_i'], D['lock_r']; x, y = np.cos(a), np.sin(a); s = grain(x * 2.2 + i * 5.3, y * 2.2 + i * 1.7, t * L * .06 + i); q = grain(x * 6.5 + i * 2.1, y * 6.5 + i * 3.7, t * L * .05); f = grain(x * 15 + i * 4.1, y * 15 + i * 7.9, t * L * .05); tone = DICE[(i * 7).astype(int) & 63, 5, 5]
    k = np.clip(.5 + .55 * s + .5 * q + .42 * f, 0, 1); c = mix(mix(RUST_, MID, W1(sm(-.12, .20, t + .1 * tone))), GOLD_, W1(sm(.14, .62, t + .22 * tone + .12 * q) * .30)); c = mix(c, STRAW, W1(sm(.75, 1.05, t + .2 * tone) * .10)); c = mix(c, mix(RUST_, MID, .7), .35); c = mix(c, MOSS_, W1(sm(.1, .6, tone) * sm(.55, .95, t) * .10)); old = sm(20, 0, D['px']); c = mix(c, hexc('#665F52') * W1(.80 + .30 * k + .10 * tone), W1(np.clip(.30 + .55 * old + .15 * tone, 0, .88))); c = mix(c, MOSS_ * W1(.62 + .35 * k), W1(sm(.05, .60, grain(D['px'] * .13, D['py'] * .13, D['pz'] * .13, 2) + .50 * D['up'] - .05) * .82)); c = mix(c, (c @ A(.30, .59, .11))[:, None] * A(1.06, 1.0, .86), .38); return c * W1(mix(.60, 1.06, k)), .30 * q + .26 * s + .16 * f
def fur(P, mid, light, dark):
    """short hair that runs away from a point"""
    q = P - mid; r = np.linalg.norm(q, axis=1); u = q / np.maximum(r, .01)[:, None]; a = grain(u[:, 0] * 38, u[:, 1] * 38, u[:, 2] * 38 + r * .42); b = grain(u[:, 0] * 104 + 9, u[:, 1] * 104, u[:, 2] * 104 + r * .8); k = np.clip(.52 + .26 * a + .62 * b, 0, 1); return mix(dark, light, W1(k)), .035 * b + .035 * a
def plates(u, v, top):
    """the skin of an old turtle: plates with grooves, each a tone of its own"""
    e, tone, m = cells(u, v); e2, t2, _ = cells(u * 2.7 + 5, v * 2.7, 7); k = sm(.02, .26, e); c = mix(mix(HIDE * .92, HIDE2, W1(sm(-.7, .8, tone + .3 * t2))), SCALE_, W1(sm(.35, .0, m) * .55)); return c * W1(mix(.55, 1.06, k) * mix(.90, 1.03, sm(.0, .2, e2))), .17 * k * mix(.6, 1, top) + .035 * sm(0, .22, e2)
def hide(P, big, n1, n2, up, small=1.9, large=.40):
    """old hide: fine pebbles that grow together into plates with rings of growth where big is 1"""
    e, t, m = scales(P, small); e2, t2, m2 = scales(P, large, 3); e3, t3, _ = scales(P, small * 2.6, 5); k, k2 = sm(.0, .20, e), sm(.01, .11, e2); ring = np.sin(e2 * 46 + 2.5 * n1) * sm(.08, .2, e2)
    a = mix(mix(HIDE * .90, HIDE2, W1(sm(-.8, .8, .45 * t + .8 * n2))), SCALE_, W1(sm(.38, .05, m) * .22)) * W1(mix(.72, 1.04, k) * mix(.93, 1.02, sm(0, .2, e3)) * (1 + .13 * n1 + .10 * n2)); b = mix(mix(HIDE2 * .82, SCALE_, W1(sm(-.8, .9, t2 + .4 * n1))), PALE * .92, W1(sm(.40, .0, m2) * .45)) * W1(mix(.66, 1.04, k2) * (1 + .09 * ring + .07 * t3) * mix(.94, 1.03, k))
    return mix(a, b, W1(big)), mix(.065 * k + .02 * sm(0, .2, e3), .26 * k2 + .035 * ring + .02 * k, big)
def weather(c, h, P, n1, n2, up, moss=1.0, crust=0.0, seed=0):
    """what hundreds of years leave on it: pale lichen, moss on what lies up, dark runs of rain, barnacles"""
    li = sm(.42, .60, grain(P[:, 0] * .8 + seed, P[:, 1] * .8, P[:, 2] * .8, 3) + .25 * n2); c = mix(c, hexc('#C3C6A2') * W1(.88 + .2 * n1), W1(li * .55)); run = sm(.25, .7, grain(P[:, 0] * .95, P[:, 1] * .10, P[:, 2] * .95 + seed, 2)) * sm(.5, 0, np.abs(up)); c = c * W1(1 - .30 * run)
    g = grain(P[:, 0] * 2.6, P[:, 1] * 2.6, P[:, 2] * 2.6, 2); m = sm(.45, .85, up + .55 * n2 + .25 * g) * moss; c = mix(c, mix(MOSS_ * .62, hexc('#9AA757'), W1(np.clip(.5 + .7 * g, 0, 1))), W1(m * .88)); h = h * (1 - .6 * m) + m * (.12 + .08 * g)
    on, bc, bh = shellfish(P, 1.05, crust, seed); on2, bc2, bh2 = shellfish(P, 1.9, crust * 1.08, seed + 2); c = mix(c, bc2, W1(on2)); c = mix(c, bc, W1(on)); return c, h * (1 - on) + bh + bh2 * (1 - on) * .6
def paint(name, P, N, D, O):
    D.update(px=P[:, 0], py=P[:, 1], pz=P[:, 2], up=N[:, 1])
    n1, n2 = grain(P[:, 0] * .55, P[:, 1] * .55, P[:, 2] * .55, 2), grain(P[:, 0] * .14 + 3, P[:, 1] * .14, P[:, 2] * .14, 2); up = N[:, 1]; h = np.zeros(len(P), F4)
    if name == 'head':
        q = P - C; x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); face, muz, mane, neck, ear, nose, tooth, tong, curl, beard, lamp, cord = shares(D, [('face', 'bridge', 'jaw'), ('muzzle', 'chin'), ('mane', 'brow'), ('neck',), ('ear',), ('nose',), ('ltooth',), ('tongue',), ('curl',), ('beard',), ('lamp',), ('cord',)]); Q3 = P * [1, 1, 0] + np.abs(P) * [0, 0, 1]
        big = np.clip(sm(4.4, 6.0, z + .8 * n2) * sm(13, 9, x) * .7 + sm(2.8, 1.4, np.abs(D['bridge'])) * sm(1.0, 2.0, y) * .5, 0, 1); a_, ha = hide(P, big, n1, n2, up, 1.9, .5); pale = np.clip(sm(-.5, -4.2, y + .8 * n2) * .5 + muz * .8, 0, 1); a_ = mix(a_, PALE * W1(.84 + .16 * n1) * W1(mix(.66, 1.0, sm(0, .1, ha))), W1(pale * .62)); a_ = mix(a_, mix(FAWN, GOLD_, .55) * W1(mix(.6, 1.05, sm(0, .1, ha))), W1(np.clip(sm(9, 3, np.abs(x - 9)) * sm(5.0, .5, np.abs(y + .5)) * .80 * (1 - .5 * big), 0, 1)))   # a breath of lion gold on the cheeks
        E_ = np.linalg.norm((Q3 - EYE) / A(1.5, 1.0, 1.3), axis=1); bag = sm(1.5, 2.0, E_) * sm(5.4, 3.0, E_) * sm(1.8, .2, y - 1.6); w_ = folds(E_, .95, .9 * grain(P[:, 0] * .16, P[:, 1] * .2, np.abs(P[:, 2]) * .2)); a_ = a_ * W1(1 - bag * (1 - w_) * .60); ha = ha + bag * .16 * w_
        fr = sm(3.0, 1.4, z) * sm(8.0, 9.4, x) * sm(2.6, 4.2, y); wf = folds(z + .10 * (y - 5), .92, .4 * grain(P[:, 0] * .16, P[:, 1] * .2, P[:, 2] * .2)); a_ = a_ * W1(1 - fr * (1 - wf) * .7)
        for (x0, y0, z0), (x1, y1, z1), wd in (((8.0, .6, 8.8), (11.6, -2.4, 7.6), .26), ((6.6, -.4, 9.4), (10.6, -3.6, 8.2), .20)): p0, d0 = A(x0, y0, z0), A(x1 - x0, y1 - y0, z1 - z0); u_ = np.clip((np.stack([x, y, z], 1) - p0) @ d0 / (d0 @ d0), 0, 1); r_ = np.linalg.norm(np.stack([x, y, z], 1) - p0 - u_[:, None] * d0, axis=1) + .16 * n1; a_ = mix(a_, PALE * .98, W1(sm(3.0, 1.4, r_ / wd) * (P[:, 2] > -9) * (P[:, 2] > 0) * .55)); a_ = mix(a_, hexc('#7A5248'), W1(sm(1.0, .3, r_ / wd) * (P[:, 2] > 0) * .7))
        a_, ha = weather(a_, ha, P, n1, n2, up, .8 * sm(13, 5, x), .35 * sm(.2, .8, n2) * sm(6, 0, x), 1); c = a_ * W1(np.clip(face + muz, 0, 1)); h += ha * (face + muz)
        # the curls and the flames: carved stone and old hair at once, moss in every groove
        cr_, cw, cn = coil(BODIES['head'].curls, P); ton = DICE[(cn * 7).astype(int) & 63, 9, 9]; g = grain(P[:, 0] * 2.6, P[:, 1] * 2.6, P[:, 2] * 2.6, 2); cc = mix(RUST_ * .62, mix(mix(MID, TAN, .5), GOLD_, W1(.30 + .25 * ton)), W1(np.clip(cw * 1.05 + .14 * g, 0, 1))); cc = mix(cc, hexc('#8D8468') * W1(.55 + .55 * cw), W1(np.clip(.36 + .3 * ton + .4 * sm(6, -4, x), 0, .8))); ms = sm(.25, .85, up + .55 * n2 + .2 * g + .30 * (1 - cw) - .05); cc = mix(cc, mix(MOSS_ * .55, hexc('#9AA757'), W1(np.clip(.45 + .5 * g + .3 * cw, 0, 1))), W1(ms * .85)); c += cc * W1(curl); h += (.40 * cw + .05 * g) * curl
        hc, hh = hair(D, name); c = c + hc * W1(mane) + mix(hc, PALE * W1(.72 + .25 * n1), .50) * W1(beard); h += hh * (mane + beard * .6)
        s, hs = hide(P, .55 * sm(-.2, .5, up), n1, n2, up, 1.5, .42); cr = folds(P[:, 0] + .25 * P[:, 1], 3.1, 1.3 * n2); s = mix(s, PALE * .80 * W1(mix(.7, 1, sm(0, .1, hs))), W1(sm(-.1, -.8, up) * .5)) * W1(mix(.45, 1.05, cr)); s, hs = weather(s, hs + .1 * cr, P, n1, n2, up, .9, 0 * x, 4); c += s * W1(neck); h += hs * neck
        inner = sm(.55, .1, np.abs(D['cut'])) * (z > 9.6) * (y > 2); eh = grain(z * .9, y * 5, x * 5); c += mix(mix(TAN, FAWN, W1(.5 + .5 * n1)) * W1(.80 + .2 * eh), mix(PINK * .72, HIDE2 * .8, W1(np.clip(.35 + .5 * eh, 0, 1))), W1(inner)) * W1(ear); h += .05 * eh * ear; c = mix(c, RUST_, W1(ear * sm(.25, .9, -N[:, 0]) * .5)); c = mix(c, MOSS_ * .8, W1(ear * sm(.4, .9, up + .4 * n2) * .7))
        ne, nt, _ = cells(x * 4, z * 4 + y * 3, 3); c += mix(NOSE_, HIDE2, .25) * W1((.82 + .25 * sm(0, .25, ne)) * nose); h += .03 * sm(0, .2, ne) * nose; c = mix(c, DARK * .5, W1(sm(1.0, .6, np.linalg.norm((np.stack([x, y, z], 1) - A(15.7, -.25, 1.75)) / A(1.5, .7, .95), axis=1)))); c = mix(c, DARK, W1(np.exp(-(z / .18) ** 2) * (x > 13.2) * (y < -.8) * (y > -5.4) * .85))     # the split of the lip
        ti = sm(-7.4, -3.0, y); c += mix(hexc('#A08A5C'), HORN_, W1(ti)) * W1(.86 + .16 * grain(P[:, 0] * 4, P[:, 1] * .7, P[:, 2] * 4, 2)) * W1(tooth) + mix(PINK, GUM, W1(.35 + .4 * n1)) * W1(tong)
        lip = (x > 1.5) * sm(.62, .1, np.abs(D['cut'])) * (y < -2.6) * (y > -9.5) * (z < 7.4) * (1 - tooth) * (1 - tong) * (1 - mane) * (1 - beard); c = mix(c, GUM * .55, W1(lip * .92)); h *= 1 - lip * .8
        r = np.linalg.norm((Q3 - EYE) / A(1.55, 1.0, 1.4), axis=1); c = mix(c, DARK, W1(sm(1.9, 1.25, r) * .85 * (face + muz))); tear = np.exp(-((z - 3.0 - .28 * (2.2 - y)) / .30) ** 2) * sm(8.4, 9.4, x) * (y < 2.6) * (y > -.8) * face; c = mix(c, DARK, W1(tear * .45))
        L = (P - LAMP) / LS; a = np.arctan2(L[:, 2], L[:, 0]); a6 = np.abs((a + PI / 6) % (PI / 3) - PI / 6); rr = np.hypot(L[:, 0], L[:, 2]); win = (np.abs(L[:, 1]) < 1.05) * (rr * np.cos(a6) < 1.16) * (rr * np.sin(a6) < .46); br = mix(hexc('#5E4A30'), hexc('#6F9A86'), W1(sm(-.2, .6, n1 + .5 * up + .3 * g))) * W1(.8 + .3 * g); c += np.where(W1(win), A(1.0, .66, .20), br) * W1(lamp) + hexc('#7E3A2C') * W1((.7 + .4 * np.sin(P[:, 1] * 9 + a * 2)) * cord); O = np.where(win * (lamp > .5), 1.0, O)
    elif name == 'limb':
        s_, _ = along(P); arm, paw, toe, claw, bean, tuft, curl = shares(D, [('arm',), ('paw',), ('toe',), ('claw',), ('bean',), ('tuft',), ('curl',)]); hand = sm(42, 50, s_); s, hs = hide(P, np.clip(sm(-.2, .5, N[:, 0] + .4 * n2) * sm(46, 38, s_) + sm(.5, .8, up) * hand * .8, 0, 1), n1, n2, up, 1.4, .34); cr = folds(s_, 3.0, 1.7 * grain(P[:, 0] * .1, P[:, 1] * .12, P[:, 2] * .14)); el = np.exp(-((s_ - 26) / 6) ** 2) + np.exp(-((s_ - 42) / 4) ** 2) + .25; s = s * W1(1 - np.clip(el, 0, 1) * (1 - cr) * .50); s = mix(s, PALE * .78 * W1(mix(.65, 1, sm(0, .1, hs))), W1(sm(.1, -.8, N[:, 0]) * .30 + hand * .22))
        s, hs = weather(s, hs, P, n1, n2, up, 1.15, np.clip(sm(-.1, .6, n2) * .55 * sm(20, 34, s_), 0, 1), 8); vine = sm(.26, .06, np.abs(grain(P[:, 2] * .22 + 3, s_ * .05, P[:, 0] * .16 + 9, 2) + .12 * np.sin(s_ * .5))) * sm(48, 38, s_) * sm(-.3, .3, n2 + .4); g = grain(P[:, 0] * 2.2, P[:, 1] * 2.2, P[:, 2] * 2.2, 2); s = mix(s, mix(MOSS_ * .55, hexc('#9AA757'), W1(np.clip(.5 + .7 * g, 0, 1))), W1(vine * sm(-.5, .2, g) * .9)); hs = hs + .22 * vine * sm(-.5, .2, g)     # moss and creepers down the arm
        cr_, cw, _ = coil(BODIES['limb'].curls, P, False); cc = mix(RUST_ * .7, mix(TAN, PALE, .35), W1(np.clip(cw + .15 * g, 0, 1))); cc = mix(cc, MOSS_ * W1(.7 + .3 * g), W1(sm(.3, .9, .8 * (1 - cw) + .5 * n2) * .7))
        lay = P[:, 0] * .8 - P[:, 1] * .6; cl = mix(HORN_ * .74, DARK * 1.9, W1(np.clip(.38 + .30 * np.sin(lay * 3.2 + n1) + .6 * grain(P[:, 0] * .5, P[:, 1] * 3, P[:, 2] * 3, 2), 0, 1)))    # long worn claws, layer over layer
        c = s * W1(arm + paw + toe) + cl * W1(claw) + mix(NOSE_, PINK, .38) * W1(.9 + .2 * n1) * W1(bean) + cc * W1(curl); h = hs * (arm + paw + toe) + .35 * cw * curl + .12 * np.sin(lay * 3.2 + n1) * claw; hc, hh = hair(D, name); c += hc * W1(tuft); h += hh * tuft * .8
    elif name == 'tail':
        arm, tuft = shares(D, [('arm',), ('tuft',)]); s, hs = hide(P, sm(-.1, .5, up), n1, n2, up, 1.7, .46); s, hs = weather(s, hs, P, n1, n2, up, .9, sm(.2, -.6, up) * sm(0, .5, n2) * .8, 12); hc, hh = hair(D, name); c = s * W1(arm) + hc * W1(tuft); h = hs * arm + hh * tuft * .7; 
    elif name == 'trunk':
        r = np.hypot(P[:, 0] / HX, P[:, 2] / HZ); th = np.arctan2(P[:, 2] / HZ, P[:, 0] / HX); s, hs = plates(th * 24, P[:, 1] * .34, .8 + 0 * th); wr = folds(th * 60 + .25 * P[:, 1], 2.6, 1.6 * n2); az = np.abs(P[:, 2])
        rib = folds(P[:, 0] + .10 * az + .5 * n2, 7.4, 0, 2.6); mid = sm(.25, 1.0, np.abs(az - 13 - .8 * n2)) * sm(.2, .8, np.abs(az - 30 - n1)); k = np.minimum(sm(.25, .62, rib), mid); belly = mix(PALE * .90, HIDE2, W1(np.clip(.35 + .3 * n2 + .25 * n1, 0, 1))) * W1(mix(.36, 1.05, k)); belly = mix(belly, MOSS_ * .7, W1(sm(.2, .8, n2 + .3 * n1) * .5)); w = sm(.90, .84, r); c = mix(s * W1(mix(.62, 1.05, wr)), belly, W1(w)); h = mix(hs * 1.6 + .5 * wr, 1.1 * k + .06 * np.sin(az * 4), w); O = mix(.62, 1.0, sm(-8, -15, P[:, 1]))
    elif name == 'strand': k = np.clip(.6 + .5 * grain(P[:, 0] * 2, P[:, 1] * .5, P[:, 2] * 2), 0, 1); c = mix(hexc('#4F4638'), mix(MID, PALE, .45) * .9, W1(k)); O = np.ones(len(P))
    else:                                                                       # a lid: thin wrinkled skin, dark at its edge
        r = np.linalg.norm(P[:, :2], axis=1); a = np.arctan2(np.abs(P[:, 1]), P[:, 0]); w = np.sin(a * 17 + .8 * np.sin(P[:, 2] * 2.4)); c = mix(HIDE2, TAN, .4) * W1(.90 + .09 * w) * W1(1 + .06 * n1); c = mix(c, DARK, W1(sm(.26, .10, a))); h = .012 * w; O = np.ones(len(P))
    return np.clip(c * W1(mix(.46, 1.08, O)), 0, 1), h.astype(F4)

# ------------------------------------------------------------------ nets, laid flat, in three levels
def half_net(b, lo, hi, h):
    """only z >= 0: the middle of a cell lies on z = 0, so its points do too"""
    lo = A(lo[0], lo[1], -1.5 * h); P, t = net(b, lo, hi, h); P[np.abs(P[:, 2]) < h * .4, 2] = 0; t = t[(P[t][:, :, 2].min(1) >= -1e-9) & (P[t][:, :, 2].max(1) > 1e-9)]; return clean(P, t)
def clean(P, t):
    """only the largest whole piece, and no loose points"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.r_[t[:, :2], t[:, 1:]]; k = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P),) * 2), False)[1]; big = np.bincount(k[t[:, 0]]).argmax(); t = t[k[t[:, 0]] == big]; u, i = np.unique(t, return_inverse=True); return P[u], i.reshape(-1, 3)
def flat(parts, margin):
    """parts: [(P, T, weight per triangle)]. All of them on one sheet (Blender's smart projection): the picture places of every corner"""
    import bpy
    V, F, o = [], [], 0
    for P, t, w in parts:
        for k in np.unique(w): q = t[w == k]; u, i = np.unique(q, return_inverse=True); V.append(P[u] * k + A(0, 0, 0)); F.append((i.reshape(-1, 3) + o, np.nonzero(w == k)[0])); o += len(u)
    me = bpy.data.meshes.new('a'); me.from_pydata(np.concatenate(V).tolist(), [], np.concatenate([f for f, _ in F]).tolist()); ob = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=margin, area_weight=.4, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=margin * .8, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 3, 2); bpy.data.objects.remove(ob); out, a, i = [], 0, 0
    for P, t, w in parts:
        q = np.zeros((len(t), 3, 2), F4)
        for k in np.unique(w): f, where = F[i]; q[where] = U[a:a + len(f)]; a += len(f); i += 1
        out.append(q)
    return out
def fewer(P, t, U, many, dear=None):
    """thinner, and its picture places go along. dear: 0..1 for each point, where the triangles should stay (face, toes)"""
    if len(t) <= many: return P, t, U
    import bpy
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], t.tolist()); l = me.uv_layers.new(); l.data.foreach_set('uv', U.astype(F4).ravel()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.use_collapse_triangulate = True; lo, hi = 0.0, 1.0
    if dear is not None:
        g = ob.vertex_groups.new(name='dear'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(1 - np.clip(dear, 0, 1))]; m.vertex_group = 'dear'; m.vertex_group_factor = 1.0
    m.ratio = many / len(t)
    for _ in range(14 if dear is not None else 1):
        e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); n = len(e.loop_triangles)
        if dear is None or many * .985 <= n <= many: break
        if n > many: hi = m.ratio
        else: lo = m.ratio
        m.ratio = (lo + hi) / 2; bpy.context.view_layer.update()
    V = np.array([v.co[:] for v in e.vertices]); F = np.array([x.vertices[:] for x in e.loop_triangles]); L = np.array([x.loops[:] for x in e.loop_triangles]); q = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', q); bpy.data.objects.remove(ob); return V, F, q.reshape(-1, 2)[L]
COARSE = dict(head=((-24, -30, 0), (38, 28, 27), 1.3), limb=((-23, -36, -19), (44, 18, 19), 1.7), tail=((-76, -18, -16), (18, 22, 16), 1.5))
def plain(name, P, t, U, many, col):
    """for far away: thinned without its picture places, and every triangle gets one spot of the sheet that has the colour of the skin round there"""
    from scipy.spatial import cKDTree
    lo, hi, h = COARSE[name]; p, f = thin(*(half_net(BODIES[name], lo, hi, h) if name == 'head' else clean(*net(BODIES[name], lo, hi, h))), many); n = len(col); m, a = P[t].mean(1), U.mean(1); near = cKDTree(m).query(p[f].mean(1), min(90, max(6, len(t) // many * 3)))[1]; xy = np.clip((a * n).astype(int), 0, n - 1); c = col[xy[:, 1], xy[:, 0]][near]; best = np.linalg.norm(c - c.mean(1, keepdims=True), axis=2).argmin(1); u = np.repeat(a[near[np.arange(len(f)), best]][:, None], 3, 1)
    if name == 'head':                                                          # its eyes, with the light of the lantern in them: far away you see that it looks at you
        w = col[xy[:, 1], xy[:, 0]]; lit = np.argmax(w[:, 0] - 1.6 * w[:, 2]); s = unit(np.cross(ELOOK, A(0, 1, 0))); o = np.cross(s, ELOOK); m = EYE + ELOOK * 2.3; q = np.array([m - s * 2.2, m - o * .9, m + s * 2.2, m + o * 1.0]); k = len(p); g = np.array([(k, k + 1, k + 2), (k, k + 2, k + 3)]); g = g if np.cross(q[1] - q[0], q[2] - q[0]) @ ELOOK > 0 else g[:, ::-1]; p, f, u = np.r_[p, q], np.r_[f, g], np.r_[u, np.repeat(np.repeat(a[lit][None, None], 3, 1), 2, 0)]
    return p, f, u
def dear(k, P):
    if k == 'limb': return .15 + .75 * sm(20, 24, P[:, 0]) * sm(-20, -23, P[:, 1])
    if k == 'head': q = P - C; return .12 + .50 * sm(6, 9, q[:, 0]) * sm(-10, -8, q[:, 1]) + .30 * sm(5.0, 2.5, np.linalg.norm(P - EYE, axis=1)) + .22 * sm(-6, 2, q[:, 0]) * sm(2, 5, q[:, 1]) + .5 * (np.linalg.norm(P - LAMP, axis=1) < 5.4)

def way_out(name, P, e=.16):
    f = BODIES[name]; q = f.half; K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); return unit(sum(np.concatenate([f.ask(P[i:i + 3000] + k * e) for i in range(0, len(P), 3000)])[:, None] * k for k in K))
def hang(name, P):
    """how loose it hangs, for the colours of the points: r jaw, g where along the neck it is fixed, b wind"""
    if name == 'strand': return strands()[3]
    if name not in ('head', 'tail', 'limb'): return np.zeros((len(P), 3))
    N = np.zeros_like(P) + [0, 1, 0]; o = np.argsort(P[:, 0]); D = {}
    R = [_work((name, P[o[i:i + 1500]], N[o[i:i + 1500]]))[2] for i in range(0, len(P), 1500)]; D = {k: np.concatenate([r.get(k, np.full(len(r['lock_t']), FAR, F4)) for r in R])[np.argsort(o)] for k in {k for r in R for k in r}}
    if name != 'head': t, = shares(D, [('tuft',), ('arm', 'paw', 'toe')])[:1]; return np.stack([0 * t, 0 * t, t * D['lock_t'] ** 1.4], 1)
    j, m, b, _ = shares(D, [('jaw', 'chin', 'tongue', 'ltooth', 'beard', 'cord', 'lamp'), ('mane',), ('beard',), ('face', 'neck', 'muzzle', 'ear', 'nose', 'bridge', 'brow', 'curl')], 1.6); hair_ = m / np.maximum(m + _, 1e-6); base = np.array([getattr(q, 'line', [[0, 0, 0]])[0][0] for q in BODIES[name].bits])[D['lock_i'].astype(int)]
    x = mix(P[:, 0], base, np.clip(hair_ * sm(.02, .2, D['lock_t']), 0, 1)); j = j * (P[:, 0] > HINGE[0] - 3); j = sm(.12, .88, j); return np.stack([j, np.clip((x - N0[0]) / (HJ[0] - N0[0]), 0, 1), np.clip((m + b) * D['lock_t'] ** 1.4, 0, 1)], 1)
def sheet_of(parts, U, N, size):
    """the atlas: colour and small shapes. For every dot: on which triangle it lies, where that is on the body, and what is painted there"""
    col = np.zeros((size, size, 3), F4); nor = np.zeros((size, size, 3), F4) + [0, 0, 1]; H = np.zeros((size, size), F4); on = np.zeros((size, size), bool); G = np.zeros((size, size, 3), F4); fr = np.zeros((size, size, 9), F4); px = np.ones((size, size), F4)
    for (name, P, t), u, n in zip(parts, U, N):
        X, Y, I, B = [], [], [], []; q = u * size - .5
        lo, hi = np.floor(q.min(1)).astype(int), np.ceil(q.max(1)).astype(int); a, b, c = q[:, 0], q[:, 1], q[:, 2]; det = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
        for i in np.nonzero(np.abs(det) > 1e-7)[0]:
            x, y = np.meshgrid(np.arange(max(0, lo[i, 0]), min(size, hi[i, 0] + 1)), np.arange(max(0, lo[i, 1]), min(size, hi[i, 1] + 1))); x, y = x.ravel(), y.ravel(); w1 = ((x - a[i, 0]) * (c[i, 1] - a[i, 1]) - (c[i, 0] - a[i, 0]) * (y - a[i, 1])) / det[i]; w2 = ((b[i, 0] - a[i, 0]) * (y - a[i, 1]) - (x - a[i, 0]) * (b[i, 1] - a[i, 1])) / det[i]; k = (w1 > -.02) & (w2 > -.02) & (w1 + w2 < 1.02)
            if k.any(): X.append(x[k]); Y.append(y[k]); I.append(np.full(k.sum(), i)); B.append(np.stack([1 - w1[k] - w2[k], w1[k], w2[k]], 1))
        X, Y, I, B = np.concatenate(X), np.concatenate(Y), np.concatenate(I), np.concatenate(B)[..., None]
        if name == 'head': q = (P[t[I]] * B).sum(1) * [1, 1, 0] + np.abs((P[t[I]] * B).sum(1)) * [0, 0, 1]; o = np.argsort(np.linalg.norm(q - EYE, axis=1), kind='stable'); X, Y, I, B = X[o], Y[o], I[o], B[o]   # where the inside of the eye socket lies over the cheek in the sheet, the cheek wins
        p = (P[t[I]] * B).sum(1); m = unit((n[t[I]] * B).sum(1)); e1, e2 = P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; dt = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; dt = np.where(np.abs(dt) < 1e-12, 1e-12, dt)[:, None]; Tu, Tv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / dt, (e2 * d1[:, :1] - e1 * d2[:, :1]) / dt
        if name in BODIES: g, d, D, O = look_at(name, p, m); p = p - g * np.clip(d, -.5, .5)[:, None]
        else: g, D, O = m.astype(F4), {}, np.ones(len(p), F4)
        c, h = paint(name, p, g, D, O); tu, tv = Tu[I], Tv[I]; px[Y, X] = np.sqrt(np.linalg.norm(tu, axis=1) * np.linalg.norm(tv, axis=1)) / size; tu, tv = unit(tu - m * (tu * m).sum(1, keepdims=True)), unit(tv - m * (tv * m).sum(1, keepdims=True)); col[Y, X] = c; H[Y, X] = h; on[Y, X] = True; fr[Y, X] = np.stack([(g * tu).sum(1), (g * tv).sum(1), (g * m).sum(1), tu[:, 1], tv[:, 1]] + [0 * h] * 4, 1); print(name, len(p), 'dots', round(time.time() - T0), flush=True)
    from scipy.ndimage import distance_transform_edt as edt
    i = edt(~on, return_distances=False, return_indices=True); H = H[tuple(i)]; px = px[tuple(i)]; dx = np.gradient(H, axis=1) / px; dy = np.gradient(H, axis=0) / px; q = fr[..., :3]; nor = unit(np.stack([q[..., 0] - np.clip(dx, -1.4, 1.4) * .8, q[..., 1] - np.clip(dy, -1.4, 1.4) * .8, np.maximum(q[..., 2], .25)], -1)); col = col[tuple(i)]; nor = nor[tuple(i)]
    from scipy.ndimage import gaussian_filter as blur
    cav = H - blur(H, 5); fr = fr[tuple(i)]; rise = -(dx * fr[..., 3] + dy * fr[..., 4]); col = np.clip(col * (1 + np.clip(cav * 1.7, -.36, .22) + np.clip(blur(rise, .6) * .42, -.26, .26))[..., None], 0, 1); return col, nor   # small shapes also in the colour, lit from above: a phone has no normal map
def picture(a, dst, size, q):
    from PIL import Image; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); im = im if im.size[0] == size else im.resize((size, size), Image.LANCZOS); im.save(dst, quality=q, method=6); print(dst, os.path.getsize(dst) // 1000, 'kB')

# ------------------------------------------------------------------ hair: ribbons on the mane, and their picture
def ribbons(P, t, N, W, many, segs, seed=2, body='head'):
    """loose hair of one side: ribbons that start on the mane and go with it"""
    r = np.random.default_rng(seed); b = BODIES[body]; m = P[t].mean(1); w = W[t].mean(1); area_ = np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1); D = _work((body, m, m))[2]; mane, = shares(D, [('mane', 'tuft'), ('face', 'neck', 'ear', 'jaw', 'arm')])[:1]; p = area_ * (mane > .45) * (D['lock_t'] < .62) * (.35 + (D['lock_t'] < .25)); pick = []; order = r.choice(len(t), min(int((p > 0).sum()), many * 8), False, p / p.sum()); gap = 1.9 * (170 / many) ** .5
    for i in order:
        if len(pick) < many and all(np.linalg.norm(m[i] - m[j]) > gap for j in pick[-400:]): pick.append(i)
    V, NN, U, K, F = [], [], [], [], []
    for i in pick:                                                              # hair beside hair has nearly the same colour, darker to the back
        b_ = b.bits[int(D['lock_i'][i])]; L = b_.line; way = unit(L[-1] - L[0]); n = unit(N[t[i]].sum(0)); way = unit(way - n * (way @ n) * .92 + n * .05 + A(-.22, -.10, 0)); side = unit(np.cross(way, n)); l = np.linalg.norm(L[-1] - L[0]) * r.uniform(.42, .80); wd = r.choice([.32, .55, .85, 1.25], p=[.28, .30, .27, .15]) * r.uniform(.9, 1.1); hung = body == 'head' and n[1] < .45 and r.uniform() < .85; greys = body == 'head' and r.uniform() < sm(20, 2, m[i][0]) * .75; tone = 1.25 + 1.5 * float(grain(*(m[i][:, None] * .085))[0]) + .05 * m[i][0] + r.normal() * .45; col = (4 if r.uniform() < .03 else 4 if r.uniform() < .16 else int(np.clip(round(tone), 0, 3))) + r.choice([0, .24, .47]) + .02; curl = r.normal() * .08;  s = W[t[i][0], 1]; ph = r.uniform(); k0 = len(V); p = m[i] - n * .35; col = 5.02 if hung else 4.02 + r.choice([0, .24, .47]) if greys and r.uniform() < .35 else r.choice([0, 1]) + .02 + r.choice([0, .24, .47]) if greys else col; wide = .94 if hung else .47
        if hung: way = unit(A(-.30, -1, 0) + n * .22); side = unit(np.cross(way, n)); l = r.uniform(7, 12.5); wd = r.uniform(.9, 1.7)     # roots and moss that hang from it and swing slowly
        for j in range(segs + 1):
            u = j / segs; q = p + way * l * u + n * (1.1 * np.sin(u * 2.2) * .8) + A(0, -1, 0) * l * (0 if hung else .36 + .14 * ph) * u * u + side * (np.sin(u * 3 + ph * 6) * .45 + curl * l * u * u)
            for e in (-1, 1): V.append(q + side * e * wd * (.9 + .5 * u - 1.05 * u * u) - n * abs(e) * .3); NN.append(unit(n + side * e * .5 + way * .25 * u)); U.append(((col + (.0 if e < 0 else wide)) / 8, .01 + .98 * u)); K.append((ph, s, u ** 1.3))
            if j: a = k0 + 2 * j; F += [(a - 2, a - 1, a), (a - 1, a + 1, a)]
    return np.array(V), np.array(NN), np.array(U), np.array(K), np.array(F)
def hair_sheet(size=1024):
    """eight strips: five of hair (root above, tips below), a hanging root, a fern and a vine"""
    r = np.random.default_rng(6); w = size // 8; col = np.zeros((size, size, 3), F4); al = np.zeros((size, size), F4); v = (np.arange(size) + .5) / size; X = np.arange(w)
    for s in range(5):
        GR = hexc('#6A6354'); base = [mix(RUST_, GR, .5) * .72, mix(RUST_, GR, .7) * .9, mix(RUST_, MID, .5) * .9, mix(MID, GR, .45), mix(RUST_, MOSS_, .6) * .8][s]; tip = [GR * 1.05, mix(MID, GR, .55) * 1.1, mix(MID, TAN, .4), mix(GOLD_, TAN, .55), mix(MOSS_, hexc('#9AA757'), .5)][s]; ro = np.zeros((size, w, 3), F4); ra = np.zeros((size, w), F4)
        for k in range(150):
            x0 = r.uniform(.10, .90); x1 = .5 + (x0 - .5) * r.uniform(.3, 1.05) + r.normal() * .05; end = r.uniform(.42, 1.0) if k > 40 else r.uniform(.30, .7); x = mix(x0, x1, v ** 1.4) + .02 * np.sin(v * r.uniform(5, 11) + r.uniform(0, 6)); th = r.uniform(.010, .022) * np.clip((end - v) / .30, 0, 1) ** .7 * np.clip(v / .03 + .4, 0, 1); d = np.abs((X[None] + .5) / w - x[:, None]); a = np.clip((th[:, None] - d) * w + .5, 0, 1) * (v < end)[:, None]; tone = r.uniform(.74, 1.14) * mix(.70, 1.0, k / 150); c = mix(base, tip, W1(sm(.15, .85, v + r.normal() * .12))) * tone; c = c[:, None] * (1 - .25 * np.clip(d / np.maximum(th[:, None], 1e-4), 0, 1)[..., None]); ro = mix(ro, c, a[..., None]); ra = np.maximum(ra, a)
        col[:, s * w:(s + 1) * w] = ro; al[:, s * w:(s + 1) * w] = ra
    for s in range(5, 8):
        ro = np.zeros((size, w, 3), F4); ra = np.zeros((size, w), F4)
        def dab(cx, cy, rx, ry, a, c):
            x, y = np.meshgrid((X + .5) / w, v * 8); ca, sa = math.cos(a), math.sin(a); dx, dy = x - cx, y - cy; p, q = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry; k = np.clip((1 - p * p - q * q) * min(rx, ry) * w * .6, 0, 1); ro[:] = mix(ro, np.asarray(c) * (1 - .35 * np.exp(-(q / .16) ** 2))[..., None], k[..., None]); ra[:] = np.maximum(ra, k)
        if s == 5:                                                              # roots with moss
            for k in range(12): x0 = r.uniform(.2, .8); end = r.uniform(.3, 1); x = x0 + .05 * np.sin(v * r.uniform(4, 12) + k) + (r.uniform(-.2, .2)) * v; th = .035 * np.clip((end - v) / end, 0, 1) ** .6; d = np.abs((X[None] + .5) / w - x[:, None]); a = np.clip((th[:, None] - d) * w + .5, 0, 1) * (v < end)[:, None]; ro = mix(ro, (mix(hexc('#6B4A33'), hexc('#8FA24E'), r.uniform() ** 1.5) * (r.uniform(.7, 1.1)))[None, None], a[..., None]); ra = np.maximum(ra, a)
        else:
            for j in range(30 if s == 6 else 72):
                y = 8 * (.02 + .95 * j / (30 if s == 6 else 72)); g = mix(hexc('#4F7A38'), hexc('#A8C25A'), r.uniform())
                if s == 6: l = .40 * math.sin(PI * min(1, .25 + .8 * (1 - j / 30))); [dab(.5 + e * l * .5, y + l * .25, l * .55, .075, e * .45, g) for e in (-1, 1)]
                else: dab(.5 + .16 * math.sin(j * .7) + r.uniform(-.24, .24), y, .15, .20, r.uniform(-.8, .8), g)
            x, y = np.meshgrid((X + .5) / w, v); k = np.clip((.014 - np.abs(x - .5 - (.16 * np.sin(y * 44 * .7 / .95) if s == 7 else 0))) * w, 0, 1); ro = mix(ro, hexc('#5B6B34'), (k * (1 - ra))[..., None]); ra = np.maximum(ra, k)
        col[:, s * w:(s + 1) * w] = ro; al[:, s * w:(s + 1) * w] = ra
    from scipy.ndimage import distance_transform_edt as edt
    i = edt(al < .5, return_distances=False, return_indices=True); return np.concatenate([np.where(al[..., None] > .5, col, col[tuple(i)]), al[..., None]], -1)
# ------------------------------------------------------------------ all of it
#            fine net, high, phone, far          (head and trunk: one half)
MANY = dict(head=(.33, 17000, 4400, 600), limb=(.40, 5600, 1500, 190), tail=(.42, 2400, 620, 96), trunk=(0, 9999, 640, 110), strand=(0, 9999, 9999, 0), lid_u=(0, 999, 999, 0), lid_d=(0, 999, 999, 0))
def main(dst):
    global T0; T0 = time.time(); keep = opt('--keep', '') or None; import garden as G, gzip
    BODIES.update(head=head(), limb=limb(), tail=tail()); fine = 1.5 if FAST else 1
    if keep and os.path.exists(keep) and '--again' not in sys.argv: z = np.load(keep, allow_pickle=True); parts, U = z['parts'].item(), z['U'].item()
    else:
        parts = {}
        P, t = half_net(BODIES['head'], (-24, -30, 0), (38, 28, 27), MANY['head'][0] * fine); print('net', len(t), round(time.time() - T0), flush=True); parts['head'] = thin(P, t, MANY['head'][1])
        P, t = clean(*net(BODIES['limb'], (-23, -36, -19), (44, 18, 19), MANY['limb'][0] * fine)); parts['limb'] = thin(P, t, MANY['limb'][1]); P, t = clean(*net(BODIES['tail'], (-76, -18, -16), (18, 22, 16), MANY['tail'][0] * fine)); parts['tail'] = thin(P, t, MANY['tail'][1]); parts = {k: clean(*v) for k, v in parts.items()}
        P, N, t = trunk(); parts['trunk'] = (P, t); parts['strand'] = strands()[::2]; parts['lid_u'] = lid(True)[::2]; parts['lid_d'] = lid(False)[::2]; print('thin', {k: len(v[1]) for k, v in parts.items()}, round(time.time() - T0), flush=True)
        def weight(k, P, t): m = P[t].mean(1); return np.where((m[:, 0] > C[0] + 3.0) & (m[:, 1] > C[1] - 11), 1.75, np.where(m[:, 0] < 5, .6, 1.0)) if k == 'head' else np.full(len(t), dict(limb=.9, tail=.7, trunk=.42, strand=.7).get(k, 1.6))
        U = dict(zip(parts, flat([(P, t, weight(k, P, t)) for k, (P, t) in parts.items()], .0022))); print('flat', round(time.time() - T0), flush=True)
        if keep: np.savez(keep, parts=np.array(parts, dtype=object), U=np.array(U, dtype=object))
    nor = {}
    for k, (P, t) in parts.items(): nor[k] = way_out(k, P) if k in BODIES else trunk()[1] if k == 'trunk' else strands()[1] if k == 'strand' else lid(k == 'lid_u')[1]
    used = [np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1])).sum() / 2 for u in U.values()]; print('sheet used', round(sum(used), 2), dict(zip(U, np.round(used, 3))))
    from PIL import Image
    if '--nopaint' in sys.argv: col = np.asarray(Image.open(dst + '/stone_lion.webp').convert('RGB'), 'f4') / 255
    else:
        col, nm = sheet_of([(k, *parts[k]) for k in parts], [U[k] for k in parts], [nor[k] for k in parts], SIZE); picture(col, dst + '/stone_lion.webp', SIZE, 74); picture(col, dst + '/stone_lion_s.webp', 1024, 54); picture(nm * .5 + .5, dst + '/stone_lion_n.webp', min(SIZE, 2048), 70)
        h = hair_sheet(); picture(h, dst + '/stone_mane.webp', 1024, 82); picture(h, dst + '/stone_mane_s.webp', 512, 80)
    items = []
    for k, (P, t) in parts.items():
        for lv, many in zip('hmf', MANY[k][1:]):
            if not many: continue
            p, f, u = plain(k, P, t, U[k], many, col) if lv == 'f' and k in BODIES else fewer(P, t, U[k], many, dear(k, P) if lv == 'm' else None) if lv != 'h' else (P, t, U[k])
            if k == 'head':
                from collections import Counter; e = np.sort(np.r_[f[:, :2], f[:, 1:], f[:, [2, 0]]], 1); q, cn = np.unique(e, axis=0, return_counts=True); p[np.unique(q[cn == 1]), 2] = np.where(np.abs(p[np.unique(q[cn == 1]), 2]) < 1.5, 0, p[np.unique(q[cn == 1]), 2])
            n = way_out(k, p, .16 if lv == 'h' else .5 if lv == 'm' else 1.2) if k in BODIES else nor[k] if len(p) == len(P) else trunk_way(p); w = hang(k, p) ** (1 / 2.2); i = f.reshape(-1); items.append((f'lb_{k}_{lv}', {'skin': (p[i] / 8, n[i], u.reshape(-1, 2), w[i], np.arange(len(i)).reshape(-1, 3))}))
            if k == 'head' and lv in 'hm': V, NN, UU, K, F = ribbons(p, f, n, hang(k, p), 260 if lv == 'h' else 90, 5 if lv == 'h' else 4); items.append((f'lb_hair_{lv}', {'skin': (V / 8, NN, UU, K ** (1 / 2.2), F)}))
            if k == 'tail' and lv in 'hm': V, NN, UU, K, F = ribbons(p, f, n, hang(k, p), 110 if lv == 'h' else 48, 5 if lv == 'h' else 4, 3, 'tail'); items.append((f'lb_brush_{lv}', {'skin': (V / 8, NN, UU, np.clip(K, 0, 1) ** (1 / 2.2), F)}))
    b = G.glb(items, {}).replace(b'"lt_', b'"ls_').replace(b'"lb_', b'"sb_'); g = gzip.compress(b, 9, mtime=0); open(dst + '/stone_lionturtle.pack', 'wb').write(g); print('pack', len(g) // 1000, 'kB', {n: len(v['skin'][4]) for n, v in items}, round(time.time() - T0))
def trunk_way(p): n = unit(np.stack([p[:, 0] / HX ** 2, 0 * p[:, 0], p[:, 2] / HZ ** 2], 1)); k = sm(-16, -23, p[:, 1])[:, None]; return unit(n * (1 - k) + A(0, -1, 0) * k)
if __name__ == '__main__': main([a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] not in ('--size', '--keep')][0])
