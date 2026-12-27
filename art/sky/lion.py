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
N0, N1, N2, HJ = A(-6, -3, 0), A(9, -.5, 0), A(20, 4.5, 0), A(30, 11, 0)     # neck, neck, neck, where the head sits on it
C = HJ + A(1.5, 1.0, 0)                                                      # the middle of the skull
at = lambda x, y, z=0.0: C + A(x, y, z)
HINGE, OPEN = at(1.5, -4.6), .20                                            # the jaw: its hinge, and how far it is open while we make it
EYE, ER, ELOOK = at(7.7, 2.35, 5.35), 1.18, unit(A(1, -.05, .80))    # small for such a head, deep under the brow and to the side: so you feel how large it is
EARS = at(-3.4, 4.5, 8.9)
def jawed(p): return HINGE + (np.asarray(p, float) - HINGE) @ spin(-OPEN)
# --------------------------------------------------- the head
def ring_dir(a): return A(0, math.cos(a), math.sin(a) * 1.02)
def head():
    b = Body(half=True); r = np.random.default_rng(4)
    def disp(P, d):                                                          # loose skin on the neck
        mid = np.interp(P[:, 0], [9, 20, 30], [-.5, 4.5, 10.5]); k = sm(at(-7, 0)[0], at(-13, 0)[0], P[:, 0]) * (np.abs(d) < 3) * sm(13.2, 11.4, np.hypot(P[:, 1] - mid, P[:, 2])); low = .55 + .45 * sm(4, -4, P[:, 1] - (P[:, 0] - 9) * .5); 
        q = P - C; e = np.linalg.norm((P - EYE) / A(1.3, .95, 1.1), axis=1); g = grain(P[:, 0] * .16, P[:, 1] * .2, P[:, 2] * .2); near = np.abs(d) < 2.5; bags = sm(1.7, 2.3, e) * sm(5.4, 3.2, e) * sm(2.4, .6, q[:, 1]) * .26 * (folds(e, .95, .9 * g) - .55)   # bags under the eye, folds from the nose to the corner of the mouth, a line of an old wound over the bridge
        jowl = sm(4, 7, q[:, 0]) * sm(15.5, 12, q[:, 0]) * sm(1.4, -.4, q[:, 1]) * sm(-7.5, -5, q[:, 1]) * sm(2.4, 4, P[:, 2]) * .30 * (folds(q[:, 0] * .75 - q[:, 1] * .55, 1.7, 1.2 * g) - .55)
        return k * low * .95 * (folds(P[:, 0] + .25 * P[:, 1], 3.1, 1.3 * grain(P[:, 0] * .09, P[:, 1] * .13, P[:, 2] * .13)) - .6) + near * (bags + jowl)
    b.disp = disp
    b.add(cone(N0 + A(-8, -1, 0), N1, 11.4, 9.8, 1, 'neck'), cone(N1, N2, 9.8, 8.6, 3, 'neck'), cone(N2, at(-3, -.5), 8.6, 8.3, 3, 'neck'), cone(N1 + A(3, -6, 0), at(-1, -7.5), 4.6, 3.4, 4, 'neck'))
    # the skull: long and broad over the nose, high cheekbones, a brow that hangs over the eye
    b.add(ell(at(-.9, 1.6), (9.8, 7.0, 9.0), 3, 'face'), ell(at(3.6, 4.1), (5.6, 3.2, 6.6), 2.2, 'face'), ell(at(4.4, -1.9, 5.7), (5.2, 3.9, 3.7), 2.0, 'face'), ell(at(5.6, -4.4, 5.0), (4.4, 2.6, 2.7), 1.4, 'face'))
    b.add(cone(at(5.6, 4.0, 1.7), at(16.4, .9, 1.5), 2.6, 2.05, 1.4, 'bridge'), cone(at(6, 2.0), at(15.5, -.9), 3.9, 3.3, 2.0, 'bridge'))
    b.add(ell(at(11.6, -2.6), (7.4, 3.8, 5.6), 2.0, 'muzzle'), ell(at(14.6, -3.2, 2.9), (4.3, 3.0, 3.0), .7, 'muzzle'))
    b.add(cone(at(10.2, 4.35, 2.9), at(7.4, 4.75, 6.3), 1.35, 1.45, 1.0, 'brow'), cone(at(7.4, 4.75, 6.3), at(3.4, 3.7, 8.4), 1.45, 1.0, 1.0, 'brow'), cone(at(9.8, .30, 5.6), at(5.8, .55, 7.9), .85, .8, .9, 'face'))
    # the jaw, a little open: the inside of the mouth, the tongue and the teeth
    b.add(ell(at(8.2, -6.0), (8.4, 1.5, 4.0), .5, 'cut', spin(-OPEN * .45)))
    J = lambda *l: [Bit((lambda f: lambda P: f(HINGE + (P - HINGE) @ spin(-OPEN).T))(q.f), jawed(q.c), q.r, q.k, q.name) for q in l]
    def JL(p, r, k, name): return lock([jawed(x) for x in p], r, k, name)
    b.add(*J(ell(at(12.6, -7.7), (4.7, 2.7, 4.1), 1.2, 'chin'), cone(at(1.5, -5.6, 5.2), at(11.6, -7.9, 2.7), 2.8, 2.4, 1.6, 'jaw'), ell(at(6.5, -8.6), (6.5, 1.8, 3.8), 1.8, 'jaw'), ell(at(9.0, -6.5), (5.6, .85, 2.2), .5, 'tongue')))
    b.add(*J(cone(at(13.0, -6.7, 1.15), at(13.2, -5.5, 1.2), .42, .14, .2, 'ltooth')), cone(at(15.4, -4.9, 2.35), at(15.6, -7.2, 2.5), .74, .16, .25, 'tooth'))
    for i in range(3): b.add(cone(at(17.0 - .25 * i, -5.0, .45 + .75 * i), at(17.1 - .25 * i, -6.0, .45 + .75 * i), .34, .18, .15, 'tooth'))
    # nose, eye, ear
    b.add(ell(at(18.0, -.05), (1.8, 1.25, 2.5), .55, 'nose'), cone(at(18.6, -.7), at(18.2, -2.0), .85, .5, .5, 'nose'), ell(at(19.3, -.35, 1.25), (1.1, .5, .62), .3, 'cut'))
    b.add(ell(EYE + ELOOK * .75, (1.5, 1.0, 1.5), .55, 'cut'))
    b.add(ell(EARS + A(-.6, .5, .9), (2.3, 1.75, 2.7), 1.2, 'ear', spin(.5)), ell(EARS + A(-1.2, .1, 3.0), (1.7, 1.15, 1.5), .9, 'ear', spin(.4)), ell(EARS + A(1.1, .5, 2.0), (1.3, .75, 1.9), .5, 'cut'), ell(EARS + A(-.7, 1.9, 2.9), (2.2, .6, .5), .25, 'cut'), ell(EARS + A(-1.4, .5, 4.6), (2.0, .4, .5), .2, 'cut'))   # thick and low, laid back and hanging a little, two pieces torn out
    for q, w in (([at(-.6, 6.4, 6.6), at(-3.0, 7.4, 8.6), at(-6.6, 6.4, 10.6), at(-10.5, 4.4, 12.0)], .95), ([at(-1.4, 3.6, 8.6), at(-4.2, 3.4, 11.0), at(-7.6, 1.6, 12.8), at(-10.6, -1.4, 13.6)], .95)): b.add(lock(q, (w, .3), 1.0, 'mane'))     # and half under the mane
    # the mane: heavy locks swept back by the wind; under the chin they hang
    for i, (x0, R, L, n, w) in enumerate(((-.6, 8.0, 7.2, 11, 1.9), (-4.6, 9.2, 9.8, 11, 2.3), (-9.4, 9.6, 12.0, 10, 2.6), (-14.6, 9.2, 12.0, 8, 2.9))):
        for j in range(n):
            a = (j + .5 * (i % 2) + .25) / n * PI + r.normal() * .05; o = ring_dir(a); down = max(0, -o[1]); l = L * r.uniform(.88, 1.14) * (1 + .45 * down); axis = A(at(x0, 0)[0], np.interp(at(x0, 0)[0], [9, 20, 30], [-.5, 4.5, 11.5]), 0); p = axis + o * R * (.94 if i == 0 and o[1] > .5 else 1); w = (1.9, 2.3, 2.6, 2.9)[i] * ((.55, .8, 1.05) if i == 0 else (.62, 1.0, 1.42))[(j * 2 + i) % 3] * r.uniform(.9, 1.1); side = np.cross(o, A(1, 0, 0)) * r.uniform(-1, 1) * .2; g = A(0, -1, 0) * (.12 + .5 * down) * l; back = A(-1, 0, 0) * (1 - .45 * down); f = (1, .86, .60, .46)[i]   # f: before it stands wide round the face, behind it lies along the neck
            if i == 0 and a > PI * .86: continue                              # room for the throat
            b.add(lock([p - o * 1.6, p + (o * .42 * f + back * .34 + side * .5) * l * .4, p + (o * .56 * f + back * .92 + side * 1.4) * l * .72 + g * .3, p + (o * .52 * f + back * 1.40 + side * 2.2) * l * .97 + g * .7, p + (o * .50 * f + back * 1.75 + side * 2.6) * l * 1.08 + g * 1.05], (w * 1.1, .3), 1.0, 'mane'))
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
        x = 40.4 - abs(z) * .42; b.add(cone((x - 5, -.2, z * .84), (x - .2, .1, z * 1.03), 2.2, 2.3, .5, 'toe'), ell((x + 1.8, -1.2, z * 1.08), (3.0, 2.6, 2.05), .5, 'toe'), cone((x + 3.4, -.8, z * 1.09), (x + 8.0, -4.4, z * 1.13), 1.25, .15, .25, 'claw')); b.add(ell((x + .4, -4.0, z * .97), (2.2, 1.15, 1.5), .4, 'bean'))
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

# ------------------------------------------------------------------ the paint: for points on the skin their colour, and how much higher or lower the skin is there (m)
FAWN, PALE, TAN, RUST_, MID, GOLD_, STRAW, MOSS_, HIDE, HIDE2, SCALE_, DARK, NOSE_, PINK, HORN_, GUM = [hexc(q) for q in ('#BC9258', '#D3C4A0', '#8E7350', '#54412E', '#96693A', '#C4934A', '#CFB277', '#75883F', '#7E7E62', '#97845F', '#B3A47E', '#2E241D', '#4A403B', '#A9796A', '#CFC2A0', '#6E4440')]
W1 = lambda a: np.asarray(a, F4)[:, None]
def shares(D, groups, k=2.4):
    e = [np.exp(-k * np.clip(np.min([D[n] for n in g if n in D] or [np.full(len(D['lock_t']), FAR)], 0), -1.2, 12)) for g in groups]; s = np.sum(e, 0) + 1e-9; return [q / s for q in e]
def hair(D, r):
    """strands along a lock, from its root to its tip: towards the neck old grey roots, and moss over all that lies up"""
    a, t, i, L = D['lock_a'], D['lock_t'], D['lock_i'], D['lock_r']; x, y = np.cos(a), np.sin(a); s = grain(x * 2.2 + i * 5.3, y * 2.2 + i * 1.7, t * L * .06 + i); q = grain(x * 6.5 + i * 2.1, y * 6.5 + i * 3.7, t * L * .05); f = grain(x * 15 + i * 4.1, y * 15 + i * 7.9, t * L * .05); tone = DICE[(i * 7).astype(int) & 63, 5, 5]
    k = np.clip(.5 + .55 * s + .5 * q + .42 * f, 0, 1); c = mix(mix(RUST_, MID, W1(sm(-.12, .20, t + .1 * tone))), GOLD_, W1(sm(.14, .62, t + .22 * tone + .12 * q) * .30)); c = mix(c, STRAW, W1(sm(.75, 1.05, t + .2 * tone) * .10)); c = mix(c, mix(RUST_, MID, .7), .35); c = mix(c, MOSS_, W1(sm(.1, .6, tone) * sm(.55, .95, t) * .10)); old = sm(33, 12, D['px']); c = mix(c, hexc('#665F52') * W1(.80 + .30 * k + .10 * tone), W1(np.clip(.30 + .55 * old + .15 * tone, 0, .88))); c = mix(c, MOSS_ * W1(.62 + .35 * k), W1(sm(.05, .60, grain(D['px'] * .13, D['py'] * .13, D['pz'] * .13, 2) + .50 * D['up'] - .05) * .82)); return c * W1(mix(.48, 1.08, k)), .30 * q + .26 * s + .16 * f
def fur(P, mid, light, dark):
    """short hair that runs away from a point"""
    q = P - mid; r = np.linalg.norm(q, axis=1); u = q / np.maximum(r, .01)[:, None]; a = grain(u[:, 0] * 38, u[:, 1] * 38, u[:, 2] * 38 + r * .42); b = grain(u[:, 0] * 104 + 9, u[:, 1] * 104, u[:, 2] * 104 + r * .8); k = np.clip(.52 + .26 * a + .62 * b, 0, 1); return mix(dark, light, W1(k)), .035 * b + .035 * a
def plates(u, v, top):
    """the skin of an old turtle: plates with grooves, each a tone of its own"""
    e, tone, m = cells(u, v); e2, t2, _ = cells(u * 2.7 + 5, v * 2.7, 7); k = sm(.02, .26, e); c = mix(mix(HIDE * .92, HIDE2, W1(sm(-.7, .8, tone + .3 * t2))), SCALE_, W1(sm(.35, .0, m) * .55)); return c * W1(mix(.55, 1.06, k) * mix(.90, 1.03, sm(.0, .2, e2))), .17 * k * mix(.6, 1, top) + .035 * sm(0, .22, e2)
def hide(P, big, n1, n2, up, small=1.9, large=.40):
    """old hide: fine pebbles that grow together into plates with rings of growth where big is 1"""
    e, t, m = scales(P, small); e2, t2, m2 = scales(P, large, 3); e3, t3, _ = scales(P, small * 2.6, 5); k, k2 = sm(.0, .20, e), sm(.01, .11, e2); ring = np.sin(e2 * 46 + 2.5 * n1) * sm(.08, .2, e2)
    a = mix(mix(HIDE * .90, HIDE2, W1(sm(-.8, .8, .45 * t + .8 * n2))), SCALE_, W1(sm(.38, .05, m) * .22)) * W1(mix(.72, 1.04, k) * mix(.93, 1.02, sm(0, .2, e3)) * (1 + .13 * n1 + .10 * n2)); b = mix(mix(HIDE2 * .82, SCALE_, W1(sm(-.8, .9, t2 + .4 * n1))), PALE * .92, W1(sm(.40, .0, m2) * .45)) * W1(mix(.50, 1.05, k2) * (1 + .09 * ring + .07 * t3) * mix(.94, 1.03, k))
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
        q = P - C; x, y, z = q[:, 0], q[:, 1], np.abs(q[:, 2]); face, muz, mane, neck, ear, nose, tooth, tong, cut, beard = shares(D, [('face', 'bridge', 'brow', 'jaw'), ('muzzle', 'chin'), ('mane',), ('neck',), ('ear',), ('nose',), ('tooth', 'ltooth'), ('tongue',), ('nocut',), ('beard',)])
        big = np.clip(sm(3.4, 5.4, y + .10 * x + .8 * n2) * sm(17.6, 16.2, x) + sm(2.8, 1.4, np.abs(D['bridge'])) * sm(1.0, 2.0, y) * .8, 0, 1); a_, ha = hide(P, big, n1, n2, up); pale = np.clip(sm(-.5, -4.2, y + .22 * (x - 10) + 1.1 * n2) + muz * sm(.6, -2.2, y + .8 * n2) * .8, 0, 1); a_ = mix(a_, PALE * W1(.80 + .16 * n1) * W1(mix(.66, 1.0, sm(0, .1, ha))), W1(pale * .66)); a_ = mix(a_, mix(FAWN, GOLD_, .55) * W1(mix(.6, 1.05, sm(0, .1, ha))), W1(np.clip(sm(8.5, 3, np.abs(x - 10.5)) * sm(4.4, .5, np.abs(y - .9)) * .92 * (1 - .5 * big), 0, 1)))   # a breath of lion gold along the cheeks
        E_ = np.linalg.norm(((P * [1, 1, 0] + np.abs(P) * [0, 0, 1]) - EYE) / A(1.3, .95, 1.1), axis=1); bag = sm(1.6, 2.2, E_) * sm(5.6, 3.0, E_); w_ = folds(E_, .95, .9 * grain(P[:, 0] * .16, P[:, 1] * .2, np.abs(P[:, 2]) * .2)); a_ = a_ * W1(1 - bag * (1 - w_) * .62); ha = ha + bag * .16 * w_
        scar = 0 * x
        for (x0, y0, z0), (x1, y1, z1), wd in (((8.6, 5.6, 1.2), (13.6, .6, 5.0), .34), ((9.9, 5.4, 1.9), (14.2, 1.6, 4.7), .20), ((3.0, -1.0, 9.0), (8.2, -4.6, 7.4), .26)): p0, d0 = A(x0, y0, z0), A(x1 - x0, y1 - y0, z1 - z0); Q_ = np.stack([x, y, z], 1); u_ = np.clip((Q_ - p0) @ d0 / (d0 @ d0), 0, 1); r_ = np.linalg.norm(Q_ - p0 - u_[:, None] * d0, axis=1) + .16 * n1; scar = np.maximum(scar, sm(2.2, 1.2, r_ / wd / 1.6) * (P[:, 2] > 0)); a_ = mix(a_, PALE * .98, W1(sm(3.0, 1.4, r_ / wd) * (P[:, 2] > -9) * .55)); a_ = mix(a_, hexc('#7A5248'), W1(sm(1.0, .3, r_ / wd) * .7)); ha = ha - .16 * sm(1.0, .2, r_ / wd) + .07 * np.exp(-((r_ / wd - 1.7) / .5) ** 2)
        crust = np.clip(sm(.15, .75, grain(x * .22 + 3, y * .22, P[:, 2] * .22, 2)) * (sm(-5.0, -7.6, y + 1.2 * n2) * sm(5, 9, x) + sm(1.3, .4, np.abs(D['brow'])) * sm(6.2, 7.6, z) + sm(3.6, 5, y) * sm(4, -1, x) * .9), 0, 1); a_, ha = weather(a_, ha, P, n1, n2, up, .75 * sm(13, 5, x), crust, 1); c = a_ * W1(np.clip(face + muz, 0, 1)); h += ha * (face + muz)
        hc, hh = hair(D, name); c = c + hc * W1(mane) + mix(hc, PALE * W1(.8 + .25 * n1), .62) * W1(beard); h += hh * (mane + beard * .6)
        a = np.arctan2(P[:, 2], P[:, 1] - np.interp(P[:, 0], [9, 20, 30], [-.5, 4.5, 11])); s, hs = hide(P, .55 * sm(-.2, .5, up), n1, n2, up, 1.5, .42); cr = folds(P[:, 0] + .25 * P[:, 1], 3.1, 1.3 * grain(P[:, 0] * .09, P[:, 1] * .13, P[:, 2] * .13)); s = mix(s, PALE * .80 * W1(mix(.7, 1, sm(0, .1, hs))), W1(sm(-.1, -.8, up) * .5)) * W1(mix(.45, 1.05, cr)); s, hs = weather(s, hs + .1 * cr, P, n1, n2, up, .9, sm(.0, -.7, up + .5 * n2) * .8 * sm(.0, .6, n2), 4); c += s * W1(neck); h += hs * neck
        e = np.linalg.norm((P * [1, 1, 0] + np.abs(P) * [0, 0, 1] - EARS - A(1.2, 2.3, 1.2)) / A(1.5, 2.7, 2.5), axis=1); inner = sm(1.05, .55, e); eh = grain(z * 5, y * .9, x * 5); c += mix(mix(TAN, FAWN, W1(.5 + .5 * n1)) * W1(.85 + .2 * eh), mix(PINK * .72, HIDE2 * .8, W1(np.clip(.40 + .35 * eh, 0, 1))), W1(inner)) * W1(ear); h += .05 * eh * ear; c = mix(c, RUST_, W1(ear * sm(.25, .9, -N[:, 0]) * .5))
        ne, nt, _ = cells(x * 5, z * 5 + y * 4, 3); c += NOSE_ * W1((.82 + .25 * sm(0, .25, ne)) * nose); h += .03 * sm(0, .2, ne) * nose; c = mix(c, DARK * .5, W1(sm(.85, .5, np.linalg.norm((q * [1, 1, 0] + z[:, None] * [0, 0, 1] - A(19.1, -.4, 1.25)) / A(1.2, .62, .75), axis=1)))); c = mix(c, DARK, W1(np.exp(-(z / .16) ** 2) * (x > 14.5) * (y < -.6) * (y > -5.2) * .85))     # the split of the lip
        c += HORN_ * W1(.9 + .1 * n1) * W1(tooth) + mix(PINK, GUM, W1(.35 + .4 * n1)) * W1(tong)
        lip = (x > 1.5) * sm(.62, .1, np.abs(D['cut'])) * (y < -2.2) * (1 - tooth) * (1 - tong); c = mix(c, GUM * .62, W1(lip * .92)); h *= 1 - lip * .8
        E = (P * [1, 1, 0] + np.abs(P) * [0, 0, 1]) - EYE; r = np.linalg.norm(E / A(1.35, .95, 1.15), axis=1); c = mix(c, DARK, W1(sm(2.1, 1.35, r) * .85)); tear = np.exp(-((z - 4.9 + .42 * (x - 7.6)) / .34) ** 2) * sm(9.0, 9.8, x) * sm(13.6, 11.2, x) * (y < 2.6) * (y > -1.4); c = mix(c, DARK, W1(tear * .40)); w = 0 * sm(4.6, 2.6, r); h += w * .10 * np.sin(r * 9 + n1)             # dark round the eye, a line to the nose, wrinkles
        c = mix(c, MOSS_ * W1(.8 + .3 * n1), W1(sm(.55, .95, up + .35 * n2) * sm(.0, .5, n1 + .2) * (neck * .8 + mane * .10)))
    elif name == 'limb':
        x = P[:, 0]; arm, paw, toe, claw, bean, tuft = shares(D, [('arm',), ('paw',), ('toe',), ('claw',), ('bean',), ('tuft',)]); s, hs = hide(P, np.clip(sm(.1, .6, up + .4 * n2) * sm(2, 10, x) * sm(31, 24, x) + sm(.5, .8, up) * sm(36, 39, x) * .8, 0, 1), n1, n2, up, 1.5, .44); cr = folds(x, 2.5, 1.4 * grain(x * .1, P[:, 1] * .16, P[:, 2] * .16)); el = np.exp(-((x - 13) / 5.5) ** 2) + np.exp(-((x - 27) / 3.5) ** 2); s = s * W1(1 - np.clip(el, 0, 1) * (1 - cr) * .60); s = mix(s, PALE * .78 * W1(mix(.65, 1, sm(0, .1, hs))), W1(sm(-.1, -.85, up) * .5)); s, hs = weather(s, hs, P, n1, n2, up, 1.0 * sm(34, 20, x), np.clip(sm(.2, -.5, up + .5 * n2) * sm(36, 24, x) * sm(-.1, .5, n2), 0, 1), 8); f, hf, k = s * mix(A(.88, .88, .92), A(.98, .97, .98), W1(sm(33, 41, x))), hs, sm(19, 28, x)
        c = (s * W1(1 - k) + f * W1(k)) * W1(arm + paw + toe) + mix(HORN_ * .62, DARK * 1.7, W1(np.clip(.45 + .8 * grain(x * .5, P[:, 1] * 3, P[:, 2] * 3, 2), 0, 1))) * W1(claw) + mix(NOSE_, PINK, .38) * W1(.9 + .2 * n1) * W1(bean); h = hs * (arm + paw + toe); hc, hh = hair(D, name); c += hc * W1(tuft); h += hh * tuft * .8; 
    elif name == 'tail':
        arm, tuft = shares(D, [('arm',), ('tuft',)]); s, hs = hide(P, sm(-.1, .5, up), n1, n2, up, 1.7, .46); s, hs = weather(s, hs, P, n1, n2, up, .9, sm(.2, -.6, up) * sm(0, .5, n2) * .8, 12); hc, hh = hair(D, name); c = s * W1(arm) + hc * W1(tuft); h = hs * arm + hh * tuft * .7; 
    elif name == 'trunk':
        r = np.hypot(P[:, 0] / HX, P[:, 2] / HZ); th = np.arctan2(P[:, 2] / HZ, P[:, 0] / HX); s, hs = plates(th * 24, P[:, 1] * .34, .8 + 0 * th); wr = folds(th * 60 + .25 * P[:, 1], 2.6, 1.6 * n2); b, tb, _ = cells(P[:, 0] * .085, P[:, 2] * .085, 21); k = sm(.02, .10, b); belly = mix(PALE * .86, HIDE2, W1(.35 + .3 * tb + .25 * n1)) * W1(mix(.5, 1.04, k)); w = sm(.90, .84, r); c = mix(s * W1(mix(.62, 1.05, wr)), belly, W1(w)); h = mix(hs * 1.6 + .5 * wr, .45 * k + .10 * np.sin(b * 34), w); O = mix(.62, 1.0, sm(-8, -15, P[:, 1]))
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
def dear(k, P):
    if k == 'limb': return .15 + .75 * sm(34, 39, P[:, 0])
    if k == 'head': return .15 + .55 * sm(3, 8, P[:, 0] - C[0]) * sm(-13, -8, P[:, 1] - C[1]) + .30 * sm(5.5, 2.5, np.linalg.norm(P - EYE, axis=1))

def way_out(name, P, e=.16):
    f = BODIES[name]; q = f.half; K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); return unit(sum(np.concatenate([f.ask(P[i:i + 3000] + k * e) for i in range(0, len(P), 3000)])[:, None] * k for k in K))
def hang(name, P):
    """how loose it hangs, for the colours of the points: r jaw, g where along the neck it is fixed, b wind"""
    if name not in ('head', 'tail', 'limb'): return np.zeros((len(P), 3))
    N = np.zeros_like(P) + [0, 1, 0]; o = np.argsort(P[:, 0]); D = {}
    R = [_work((name, P[o[i:i + 1500]], N[o[i:i + 1500]]))[2] for i in range(0, len(P), 1500)]; D = {k: np.concatenate([r.get(k, np.full(len(r['lock_t']), FAR, F4)) for r in R])[np.argsort(o)] for k in {k for r in R for k in r}}
    if name != 'head': t, = shares(D, [('tuft',), ('arm', 'paw', 'toe')])[:1]; return np.stack([0 * t, 0 * t, t * D['lock_t'] ** 1.4], 1)
    j, m, b, _ = shares(D, [('jaw', 'chin', 'tongue', 'ltooth', 'beard'), ('mane',), ('beard',), ('face', 'neck', 'muzzle', 'tooth', 'ear', 'nose', 'bridge', 'brow')], 1.6); hair_ = m / np.maximum(m + _, 1e-6); base = np.array([getattr(q, 'line', [[0, 0, 0]])[0][0] for q in BODIES[name].bits])[D['lock_i'].astype(int)]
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
        b_ = b.bits[int(D['lock_i'][i])]; L = b_.line; way = unit(L[-1] - L[0]); n = unit(N[t[i]].sum(0)); way = unit(way - n * (way @ n) * .92 + n * .05 + A(-.22, -.10, 0)); side = unit(np.cross(way, n)); l = np.linalg.norm(L[-1] - L[0]) * r.uniform(.42, .80); wd = r.choice([.32, .55, .85, 1.25], p=[.28, .30, .27, .15]) * r.uniform(.9, 1.1); hung = body == 'head' and n[1] < .45 and r.uniform() < .30; greys = body == 'head' and r.uniform() < sm(33, 14, m[i][0]) * .75; tone = 1.25 + 1.5 * float(grain(*(m[i][:, None] * .085))[0]) + .05 * (m[i][0] - 14) + r.normal() * .45; col = (4 if r.uniform() < .03 else 4 if r.uniform() < .16 else int(np.clip(round(tone), 0, 3))) + r.choice([0, .24, .47]) + .02; curl = r.normal() * .08;  s = W[t[i][0], 1]; ph = r.uniform(); k0 = len(V); p = m[i] - n * .35; col = 5.02 if hung else 4.02 + r.choice([0, .24, .47]) if greys and r.uniform() < .35 else r.choice([0, 1]) + .02 + r.choice([0, .24, .47]) if greys else col; wide = .94 if hung else .47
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
MANY = dict(head=(.36, 13000, 3900, 560), limb=(.42, 5200, 1200, 190), tail=(.42, 2600, 760, 110), trunk=(0, 9999, 700, 110), lid_u=(0, 999, 999, 0), lid_d=(0, 999, 999, 0))
def main(dst):
    global T0; T0 = time.time(); keep = opt('--keep', '') or None; import garden as G, gzip
    BODIES.update(head=head(), limb=limb(), tail=tail()); fine = 1.5 if FAST else 1
    if keep and os.path.exists(keep) and '--again' not in sys.argv: z = np.load(keep, allow_pickle=True); parts, U = z['parts'].item(), z['U'].item()
    else:
        parts = {}
        P, t = half_net(BODIES['head'], (-20, -36, 0), (56, 40, 38), MANY['head'][0] * fine); print('net', len(t), round(time.time() - T0), flush=True); parts['head'] = thin(P, t, MANY['head'][1])
        P, t = clean(*net(BODIES['limb'], (-19, -16, -17), (52, 14, 14), MANY['limb'][0] * fine)); parts['limb'] = thin(P, t, MANY['limb'][1]); P, t = clean(*net(BODIES['tail'], (-64, -16, -16), (18, 16, 16), MANY['tail'][0] * fine)); parts['tail'] = thin(P, t, MANY['tail'][1]); parts = {k: clean(*v) for k, v in parts.items()}
        P, N, t = trunk(); parts['trunk'] = (P, t); parts['lid_u'] = lid(True)[::2]; parts['lid_d'] = lid(False)[::2]; print('thin', {k: len(v[1]) for k, v in parts.items()}, round(time.time() - T0), flush=True)
        def weight(k, P, t): m = P[t].mean(1); return np.where((m[:, 0] > C[0] + 2.0) & (m[:, 1] > C[1] - 12), 1.75, np.where(m[:, 0] < 6, .7, 1.0)) if k == 'head' else np.full(len(t), dict(limb=.9, tail=.7, trunk=.42).get(k, 1.6))
        U = dict(zip(parts, flat([(P, t, weight(k, P, t)) for k, (P, t) in parts.items()], .0022))); print('flat', round(time.time() - T0), flush=True)
        if keep: np.savez(keep, parts=np.array(parts, dtype=object), U=np.array(U, dtype=object))
    nor = {}
    for k, (P, t) in parts.items(): nor[k] = way_out(k, P) if k in BODIES else trunk()[1] if k == 'trunk' else lid(k == 'lid_u')[1]
    used = [np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1])).sum() / 2 for u in U.values()]; print('sheet used', round(sum(used), 2), dict(zip(U, np.round(used, 3))))
    if '--nopaint' not in sys.argv:
        col, nm = sheet_of([(k, *parts[k]) for k in parts], [U[k] for k in parts], [nor[k] for k in parts], SIZE); picture(col, dst + '/lion.webp', SIZE, 74); picture(col, dst + '/lion_s.webp', 1024, 54); picture(nm * .5 + .5, dst + '/lion_n.webp', min(SIZE, 2048), 70)
        h = hair_sheet(); picture(h, dst + '/mane.webp', 1024, 82); picture(h, dst + '/mane_s.webp', 512, 80)
    items = []
    for k, (P, t) in parts.items():
        for lv, many in zip('hmf', MANY[k][1:]):
            if not many: continue
            p, f, u = fewer(P, t, U[k], many, dear(k, P) if lv == 'm' else None) if lv != 'h' else (P, t, U[k])
            if k == 'head':
                from collections import Counter; e = np.sort(np.r_[f[:, :2], f[:, 1:], f[:, [2, 0]]], 1); q, cn = np.unique(e, axis=0, return_counts=True); p[np.unique(q[cn == 1]), 2] = np.where(np.abs(p[np.unique(q[cn == 1]), 2]) < 1.5, 0, p[np.unique(q[cn == 1]), 2])
            n = way_out(k, p, .16 if lv == 'h' else .5 if lv == 'm' else 1.2) if k in BODIES else nor[k] if len(p) == len(P) else trunk_way(p); w = hang(k, p) ** (1 / 2.2); i = f.reshape(-1); items.append((f'lb_{k}_{lv}', {'skin': (p[i] / 8, n[i], u.reshape(-1, 2), w[i], np.arange(len(i)).reshape(-1, 3))}))
            if k == 'head' and lv in 'hm': V, NN, UU, K, F = ribbons(p, f, n, hang(k, p), 700 if lv == 'h' else 202, 5 if lv == 'h' else 4); items.append((f'lb_hair_{lv}', {'skin': (V / 8, NN, UU, K ** (1 / 2.2), F)}))
            if k == 'tail' and lv in 'hm': V, NN, UU, K, F = ribbons(p, f, n, hang(k, p), 110 if lv == 'h' else 48, 5 if lv == 'h' else 4, 3, 'tail'); items.append((f'lb_brush_{lv}', {'skin': (V / 8, NN, UU, np.clip(K, 0, 1) ** (1 / 2.2), F)}))
    b = G.glb(items, {}); g = gzip.compress(b, 9, mtime=0); open(dst + '/lionturtle.pack', 'wb').write(g); print('pack', len(g) // 1000, 'kB', {n: len(v['skin'][4]) for n, v in items}, round(time.time() - T0))
def trunk_way(p): n = unit(np.stack([p[:, 0] / HX ** 2, 0 * p[:, 0], p[:, 2] / HZ ** 2], 1)); k = sm(-16, -23, p[:, 1])[:, None]; return unit(n * (1 - k) + A(0, -1, 0) * k)
if __name__ == '__main__': main([a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] not in ('--size', '--keep')][0])
