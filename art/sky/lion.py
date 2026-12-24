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
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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
N0, N1, N2, HJ = A(-6, -3, 0), A(9, -.5, 0), A(20, 4.5, 0), A(30, 11, 0)     # neck, neck, neck, where the head sits on it
C = HJ + A(1.5, 1.0, 0)                                                      # the middle of the skull
at = lambda x, y, z=0.0: C + A(x, y, z)
HINGE, OPEN = at(1.5, -4.6), .20                                            # the jaw: its hinge, and how far it is open while we make it
EYE, ER, ELOOK = at(7.55, 2.45, 4.75), 1.72, unit(A(1, -.05, .42))
EARS = at(-2.4, 9.0, 7.6)
def jawed(p): return HINGE + (np.asarray(p, float) - HINGE) @ spin(-OPEN)
# --------------------------------------------------- the head
def ring_dir(a): return A(0, math.cos(a), math.sin(a) * 1.02)
def head():
    b = Body(half=True); r = np.random.default_rng(4)
    def disp(P, d):                                                          # loose skin on the neck
        k = sm(at(-7, 0)[0], at(-13, 0)[0], P[:, 0]) * (np.abs(d) < 3); low = .55 + .45 * sm(4, -4, P[:, 1] - (P[:, 0] - 9) * .5); return k * low * .62 * (folds(P[:, 0] + .25 * P[:, 1], 3.1, 1.3 * grain(P[:, 0] * .09, P[:, 1] * .13, P[:, 2] * .13)) - .6)
    b.disp = disp
    b.add(cone(N0 + A(-8, -1, 0), N1, 11.4, 9.8, 1, 'neck'), cone(N1, N2, 9.8, 8.6, 3, 'neck'), cone(N2, at(-3, -.5), 8.6, 8.3, 3, 'neck'), cone(N1 + A(3, -6, 0), at(-1, -7.5), 4.6, 3.4, 4, 'neck'))
    # the skull: long and broad over the nose, high cheekbones, a brow that hangs over the eye
    b.add(ell(at(-.6, 2.4), (9.6, 8.0, 8.6), 3, 'face'), ell(at(4.2, 5.4), (5.2, 3.9, 6.0), 2.4, 'face'), ell(at(4.6, -1.2, 5.6), (5.0, 3.7, 3.5), 2.2, 'face'))
    b.add(cone(at(6.6, 4.4, 1.15), at(16.6, 1.15, 1.0), 2.35, 1.85, 1.6, 'bridge'), cone(at(6, 2.4), at(15.5, -.6), 3.6, 3.0, 2.0, 'bridge'))
    b.add(ell(at(11.6, -2.6), (7.2, 3.9, 5.3), 2.0, 'muzzle'), ell(at(14.9, -3.1, 2.55), (4.0, 3.1, 3.0), .75, 'muzzle'))
    b.add(cone(at(9.5, 5.5, 2.5), at(6.6, 4.9, 6.9), 1.45, 1.0, 1.5, 'brow'), cone(at(9.6, .35, 5.9), at(6.0, 1.2, 7.4), .85, .7, 1.1, 'face'))
    # the jaw, a little open: the inside of the mouth, the tongue and the teeth
    b.add(ell(at(8.2, -6.0), (8.4, 1.5, 4.0), .5, 'cut', spin(-OPEN * .45)))
    J = lambda *l: [Bit((lambda f: lambda P: f(HINGE + (P - HINGE) @ spin(-OPEN).T))(q.f), jawed(q.c), q.r, q.k, q.name) for q in l]
    def JL(p, r, k, name): return lock([jawed(x) for x in p], r, k, name)
    b.add(*J(ell(at(12.6, -7.7), (4.5, 2.35, 3.7), 1.2, 'chin'), cone(at(1.5, -5.6, 5.0), at(11.6, -7.9, 2.3), 2.5, 2.0, 1.6, 'jaw'), ell(at(6.5, -8.6), (6.5, 1.8, 3.8), 1.8, 'jaw'), ell(at(9.0, -6.5), (5.6, .85, 2.2), .5, 'tongue')))
    b.add(*J(cone(at(15.3, -6.6, 1.75), at(15.6, -4.6, 1.95), .62, .16, .25, 'tooth')), cone(at(15.4, -4.9, 2.35), at(15.6, -8.3, 2.5), .78, .16, .25, 'tooth'))
    for i in range(3): b.add(cone(at(17.0 - .25 * i, -5.0, .45 + .75 * i), at(17.1 - .25 * i, -6.0, .45 + .75 * i), .34, .18, .15, 'tooth'))
    # nose, eye, ear
    b.add(ell(at(18.0, -.05), (1.75, 1.25, 2.35), .55, 'nose'), cone(at(18.6, -.7), at(18.2, -2.0), .85, .5, .5, 'nose'), ell(at(19.3, -.35, 1.25), (1.1, .5, .62), .3, 'cut'))
    b.add(ell(EYE + ELOOK * .7, (2.0, 1.45, 2.05), .75, 'cut'))
    b.add(ell(EARS + A(0, 2.0, 1.0), (1.8, 3.5, 3.3), 1.1, 'ear'), ell(EARS + A(1.5, 2.4, 1.3), (1.6, 2.7, 2.5), .5, 'cut'))
    # the mane: heavy locks swept back by the wind; under the chin they hang
    for i, (x0, R, L, n, w) in enumerate(((.2, 8.2, 7.5, 8, 2.7), (-4.4, 9.6, 9.6, 8, 3.3), (-9.6, 9.8, 11.5, 7, 3.7), (-14.6, 9.2, 11.5, 6, 3.8))):
        for j in range(n):
            a = (j + .5 * (i % 2) + .25) / n * PI + r.normal() * .05; o = ring_dir(a); down = max(0, -o[1]); l = L * r.uniform(.88, 1.14) * (1 + .45 * down); axis = A(at(x0, 0)[0], np.interp(at(x0, 0)[0], [9, 20, 30], [-.5, 4.5, 11.5]), 0); p = axis + o * R * (.94 if i == 0 and o[1] > .5 else 1); side = np.cross(o, A(1, 0, 0)) * r.uniform(-1, 1) * .2; g = A(0, -1, 0) * (.12 + .5 * down) * l; back = A(-1, 0, 0) * (1 - .45 * down)
            if i == 0 and a > PI * .86: continue                              # room for the throat
            b.add(lock([p - o * 1.6, p + (o * .42 + back * .30 + side * .5) * l * .4, p + (o * .60 + back * .92 + side * 1.4) * l * .72 + g * .25, p + (o * .58 + back * 1.45 + side * 2.2) * l * .97 + g * .55, p + (o * .72 + back * 1.85 + side * 2.4) * l * 1.08 + g * .8], (w * 1.1, .3), 1.5, 'mane'))
    for z, l in ((0, 8.8), (1.9, 7.2), (3.6, 5.0)): q = [at(11.4 - z * .5, -9.0, z), at(10.8 - z * .5, -9.8 - l * .35, z * 1.15), at(9.4 - z * .5, -9.8 - l * .72, z * 1.2), at(9.7 - z * .5, -10.0 - l, z * 1.05)]; b.add(JL(q, (1.75, .3), .7, 'beard'))
    return b
def limb():
    """an arm with the paw of a lion: shoulder at 0, elbow 14, wrist 27, toes 38"""
    b = Body(); r = np.random.default_rng(8)
    def disp(P, d): k = (np.abs(d) < 3) * (np.exp(-((P[:, 0] - 13) / 5.5) ** 2) + .8 * np.exp(-((P[:, 0] - 27) / 3.5) ** 2) + sm(4, -4, P[:, 0])); low = .35 + .65 * sm(.6, -.5, P[:, 1] / 7); return k * low * .52 * (folds(P[:, 0], 2.5, 1.4 * grain(P[:, 0] * .1, P[:, 1] * .16, P[:, 2] * .16)) - .55)
    b.disp = disp
    b.add(cone((-9, 1, 0), (5, .6, 0), 9.2, 8.3, 1, 'arm'), cone((5, .6, 0), (14, 0, .3), 8.0, 6.6, 3, 'arm'), cone((14, 0, .3), (27, -1.2, 0), 6.5, 4.9, 3, 'arm'), ell((9, 3.0, 1.5), (7.5, 4.6, 5.4), 3, 'arm'), ell((19, 1.4, 2.2), (6.8, 4.0, 3.8), 2.5, 'arm'), ell((13.2, .5, -5.6), (3.0, 2.9, 2.6), 1.8, 'arm'))
    b.add(cone((27, -1.2, 0), (33, -1.4, 0), 5.0, 5.4, 2, 'paw'), ell((35, -1.7, 0), (7.6, 4.2, 7.3), 2.6, 'paw'))
    for i, z in enumerate((-5.9, -2.05, 2.05, 5.9)):
        x = 40.2 - abs(z) * .42; b.add(cone((x - 4, -.6, z * .86), (x - .4, -.5, z), 2.2, 2.35, .7, 'toe'), ell((x + 1.6, -1.6, z * 1.02), (3.0, 2.55, 2.2), .8, 'toe'), cone((x + 3.6, -.9, z * 1.03), (x + 6.6, -3.4, z * 1.06), .85, .12, .3, 'claw')); b.add(ell((x + .4, -4.0, z * .97), (2.2, 1.15, 1.5), .4, 'bean'))
    b.add(ell((33.6, -5.1, 0), (3.7, 1.5, 4.1), .5, 'bean'), cone((27.5, -1.5, -5.0), (31, -3.2, -6.6), 1.7, 1.2, .9, 'toe'), cone((31, -3.0, -6.6), (33, -4.7, -7.0), .7, .1, .3, 'claw'))
    for i in range(6): x = 9 + i * 2.7; b.add(lock([(x, 0, -4.6), (x - 1.6, -.4, -8.2 + .22 * i), (x - 5.2, -1.0, -11.0 + .5 * i), (x - 8.6, -1.2, -11.6 + .7 * i)], (2.4, .35), 1.0, 'tuft'))        # feathering behind the arm
    return b
def tail():
    b = Body(); r = np.random.default_rng(3); b.disp = lambda P, d: (np.abs(d) < 2) * .30 * sm(-16, 0, P[:, 0]) * (folds(P[:, 0], 2.4, 1.2 * grain(P[:, 0] * .1, P[:, 1] * .2, P[:, 2] * .2)) - .55)
    b.add(cone((9, 0, 0), (-10, 0, 0), 7.0, 4.6, 1, 'arm'), cone((-10, 0, 0), (-24, .2, 0), 4.6, 2.9, 2, 'arm'), cone((-24, .2, 0), (-38, .6, 0), 2.9, 1.9, 2, 'arm'))
    for i in range(13): a = i / 13 * TAU + .2; o = A(0, math.cos(a), math.sin(a)); p = A(-33 - (i % 3) * 2.2, .5, 0) + o * .9; l = r.uniform(9, 12.5); b.add(lock([p, p + (o * .50 + A(-.5, 0, 0)) * l * .4, p + (o * .56 + A(-1.2, 0, 0)) * l * .75, p + (o * .22 + A(-1.8, 0, 0)) * l * .95], (2.3, .3), .8, 'tuft'))
    return b
# ------------------------------------------------------------------ the trunk under the shell: loose flanks, and the pale plates of the belly (half)
HX, HZ = T.HX, T.HZ
def trunk():
    """rows from under the rim to the middle of the belly; answer: points, ways out, triangles, and (row, along) of each point"""
    rows = A((.985, -8.0), (.975, -10.6), (.985, -13.6), (.965, -16.8), (.91, -19.8), (.82, -22.2), (.68, -24.4), (.50, -26.0), (.30, -27.0), (.12, -27.4), (0, -27.5)).reshape(-1, 2); n = 57; th = np.linspace(0, PI, n); P = []
    for i, (k, y) in enumerate(rows): soft_ = .9 * np.sin(th * 23 + i * 1.3) * (i < 5) + .5 * np.sin(th * 41 - i) * (i < 5); P.append(np.stack([(HX * k + soft_ * .8) * np.cos(th), np.full(n, y), (HZ * k + soft_) * np.sin(th)], 1))
    P = np.array(P); m = len(rows); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = np.cross(a, b); N[-1] = (0, -1, 0); N = unit(N); N = N * np.sign((N[2] * P[2] * [1, 0, 1]).sum()); N[-1] = (0, -1, 0); I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); t = t[np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1) > 1e-3]
    return P, N, t
def lid(up):
    """a lid: a piece of a ball round the eye, thick at its edge. The edge lies at x = 1 (forward) when it is shut; turned about z it opens"""
    n, m = 13, 7; a = np.linspace(-PI / 2, PI / 2, n); b = np.linspace(0, PI * (.50 if up else .42), m); s = 1 if up else -1; R = ER * (1.10 + .05 * np.cos(np.linspace(0, PI, m)))[:, None]
    P = np.stack([np.cos(b)[:, None] * np.cos(a) * R, s * np.sin(b)[:, None] * np.cos(a) * R, np.ones((m, 1)) * np.sin(a) * R * 1.04], -1); lip = P[0] * (ER * .98 / np.linalg.norm(P[0], axis=1, keepdims=True)); P = np.concatenate([lip[None], P]); N = unit(P); N[0] = (0, -s, 0); m += 1; I = np.arange(m * n).reshape(m, n); t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3); w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w, N[t].sum(1)) < 0)[:, None], t[:, ::-1], t); return P, N, t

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
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=margin, area_weight=.4, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 3, 2); bpy.data.objects.remove(ob); out, a, i = [], 0, 0
    for P, t, w in parts:
        q = np.zeros((len(t), 3, 2), F4)
        for k in np.unique(w): f, where = F[i]; q[where] = U[a:a + len(f)]; a += len(f); i += 1
        out.append(q)
    return out
def fewer(P, t, U, many):
    """thinner, and its picture places go along"""
    if len(t) <= many: return P, t, U
    import bpy
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], t.tolist()); l = me.uv_layers.new(); l.data.foreach_set('uv', U.astype(F4).ravel()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = many / len(t); m.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([x.vertices[:] for x in e.loop_triangles]); L = np.array([x.loops[:] for x in e.loop_triangles]); q = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', q); bpy.data.objects.remove(ob); return V, F, q.reshape(-1, 2)[L]
