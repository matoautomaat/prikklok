"""WOLKENTUIN, the living lion turtle: the kit its parts are made with (turtle_head.py, turtle_mane.py, turtle_limbs.py, lion.py): soft noise, soft bodies as
distance fields that ask quickly, what a point of the skin has to know for its paint, and the first simple coats of paint."""
import math, numpy as np
import turtle as T
from turtle import A, PI, TAU, unit, sm, mix, hexc, net, thin
from multiprocessing import get_context
F4 = np.float32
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
FAR, CUTS = 40.0, ('cut', 'earcut', 'hole')                                       # far away; names that take away instead of add
class Body:
    def __init__(s, disp=None, half=False): s.bits, s.disp, s.half = [], disp, half
    def add(s, *l): s.bits += l; return s
    def ask(s, P, names=False):
        P = np.asarray(P, float); P = P * [1, 1, 0] + np.abs(P) * [0, 0, 1] if s.half else P; sh = P.shape[:-1]; P = P.reshape(-1, 3); c = (P.min(0) + P.max(0)) / 2; R = np.linalg.norm(P - c, axis=1).max(); d = np.full(len(P), FAR); N = {}
        for b in s.bits:
            if np.linalg.norm(b.c - c) - b.r - R > 9: continue
            v = b.f(P)
            if b.name in CUTS: d = -smin(-d, v, b.k)
            else: d = smin(d, v, b.k)
            if names: N[b.name] = np.minimum(N[b.name], v) if b.name in N else v
        if s.disp is not None: d = d - s.disp(P, d)
        return (d.reshape(sh), {k: v.reshape(sh) for k, v in N.items()}) if names else d.reshape(sh)
    def __call__(s, P):
        P = np.asarray(P, float)
        if P.ndim > 2 and P[..., 0].size > 4096:                                                # a block of the grid: in small cubes, and only those the skin can go through
            o = np.empty(P.shape[:-1]); n = 8; J = [(slice(i, i + n), slice(j, j + n), slice(k, k + n)) for i in range(0, P.shape[0], n) for j in range(0, P.shape[1], n) for k in range(0, P.shape[2], n)]; B_ = np.array([(P[q].reshape(-1, 3).min(0), P[q].reshape(-1, 3).max(0)) for q in J]); mid = B_.mean(1); R = np.linalg.norm(B_[:, 1] - mid, axis=1); d = np.concatenate([s.ask(mid[i:i + 64]) for i in range(0, len(mid), 64)])
            for q, v, r in zip(J, d, R): o[q] = s.ask(P[q]) if abs(v) < r * 1.5 + 2.5 else v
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

# ------------------------------------------------------------------ simple coats of paint
FAWN, PALE, TAN, RUST_, MID, GOLD_, STRAW, MOSS_, HIDE, HIDE2, SCALE_, DARK, NOSE_, PINK, HORN_, GUM = [hexc(q) for q in ('#DCA868', '#F6E6C8', '#B9793F', '#7C4424', '#B26A2C', '#E2A347', '#F2CE86', '#93A851', '#8C9A72', '#B99F6C', '#C8BC88', '#43291F', '#5B3532', '#D08C78', '#E9DBB8', '#8C4644')]
W1 = lambda a: np.asarray(a, F4)[:, None]
def shares(D, groups, k=2.4):
    e = [np.exp(-k * np.clip(np.min([D[n] for n in g if n in D] or [np.full(len(D['lock_t']), FAR)], 0), -1.2, 12)) for g in groups]; s = np.sum(e, 0) + 1e-9; return [q / s for q in e]
def hair(D, r):
    """strands along a lock, from its root to its tip"""
    a, t, i, L = D['lock_a'], D['lock_t'], D['lock_i'], D['lock_r']; x, y = np.cos(a), np.sin(a); s = grain(x * 2.2 + i * 5.3, y * 2.2 + i * 1.7, t * L * .16 + i); q = grain(x * 6.5 + i * 2.1, y * 6.5 + i * 3.7, t * L * .13); f = grain(x * 15 + i * 4.1, y * 15 + i * 7.9, t * L * .10); tone = DICE[(i * 7).astype(int) & 63, 5, 5]
    k = np.clip(.5 + .55 * s + .5 * q + .42 * f, 0, 1); c = mix(mix(RUST_, MID, W1(sm(-.12, .20, t + .1 * tone))), GOLD_, W1(sm(.14, .62, t + .22 * tone + .12 * q) * .30)); c = mix(c, STRAW, W1(sm(.75, 1.05, t + .2 * tone) * .10)); c = mix(c, mix(RUST_, MID, .7), .35); c = mix(c, MOSS_, W1(sm(.1, .6, tone) * sm(.55, .95, t) * .10)); return c * W1(mix(.64, 1.14, k)), .20 * q + .20 * s + .12 * f
def fur(P, mid, light, dark):
    """short hair that runs away from a point"""
    q = P - mid; r = np.linalg.norm(q, axis=1); u = q / np.maximum(r, .01)[:, None]; a = grain(u[:, 0] * 38, u[:, 1] * 38, u[:, 2] * 38 + r * .42); b = grain(u[:, 0] * 104 + 9, u[:, 1] * 104, u[:, 2] * 104 + r * .8); k = np.clip(.52 + .26 * a + .62 * b, 0, 1); return mix(dark, light, W1(k)), .035 * b + .035 * a
def plates(u, v, top):
    """the skin of an old turtle: plates with grooves, each a tone of its own"""
    e, tone, m = cells(u, v); e2, t2, _ = cells(u * 2.7 + 5, v * 2.7, 7); k = sm(.02, .26, e); c = mix(mix(HIDE * .92, HIDE2, W1(sm(-.7, .8, tone + .3 * t2))), SCALE_, W1(sm(.35, .0, m) * .55)); return c * W1(mix(.55, 1.06, k) * mix(.90, 1.03, sm(.0, .2, e2))), .17 * k * mix(.6, 1, top) + .035 * sm(0, .22, e2)
# ------------------------------------------------------------------ nets
def half_net(b, lo, hi, h):
    """only z >= 0: the middle of a cell lies on z = 0, so its points do too"""
    lo = A(lo[0], lo[1], -1.5 * h); P, t = net(b, lo, hi, h); P[np.abs(P[:, 2]) < h * .4, 2] = 0; t = t[(P[t][:, :, 2].min(1) >= -1e-9) & (P[t][:, :, 2].max(1) > 1e-9)]; return clean(P, t)
def clean(P, t):
    """only the largest whole piece, and no loose points"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.r_[t[:, :2], t[:, 1:]]; k = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P),) * 2), False)[1]; big = np.bincount(k[t[:, 0]]).argmax(); t = t[k[t[:, 0]] == big]; u, i = np.unique(t, return_inverse=True); return P[u], i.reshape(-1, 3)
__all__ = [n for n in dir() if not n.startswith('__')]
