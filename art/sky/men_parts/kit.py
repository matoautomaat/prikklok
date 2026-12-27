"""WOLKENTUIN - the three men of the castle: small tools for shapes. Everything in metres, he looks to +z, his left hand is +x.
A shape is a list of sheets; a sheet is a net of points with its place in the picture (cells of 2048 x 4096, see CELL) and its bones."""
import os, sys, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE), os.path.join(os.path.dirname(HERE), 'folk_parts')]
from folk_bones import NAMES as FB, UP, REST as FR, HUMAN
A = lambda *a: np.array(a, float); NB = len(FB); I = {b: i for i, b in enumerate(FB)}
W, H = 2048, 4096
CELL = dict(face=(0, 0, 1110, 1300), hair=(1120, 0, 710, 1300), hair2=(1840, 0, 208, 640), gold=(1840, 650, 208, 200), lid=(1840, 860, 208, 210), ear=(1840, 1080, 208, 220),
    skirt=(0, 1310, 2048, 1250), torso=(0, 2570, 1100, 700), sleeve=(1110, 2570, 480, 700), sash=(0, 3280, 1100, 296), skin=(1600, 2570, 220, 340), boot=(1830, 2570, 218, 340), band=(1110, 3280, 930, 296), inner=(1600, 2920, 220, 350), line=(1830, 2920, 218, 350), fine=(0, 3590, 700, 500), glow=(710, 3590, 400, 400), talk=(1120, 3590, 480, 208))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def uv(cell, u, v): x, y, w, h = CELL[cell]; m = 3; return np.stack(np.broadcast_arrays((x + m + np.clip(u, 0, 1) * (w - 2 * m)) / W, (y + m + np.clip(v, 0, 1) * (h - 2 * m)) / H), -1)
def curve(P, n, t=None): # a smooth line through points (Catmull-Rom); P: k x d
    P = np.asarray(P, float); k = len(P); t = np.linspace(0, k - 1, n) if t is None else np.asarray(t) * (k - 1); i = np.clip(t.astype(int), 0, k - 2); f = (t - i)[:, None]; g = lambda j: P[np.clip(j, 0, k - 1)]; a, b, c, d = np.where((i - 1 < 0)[:, None], 2 * P[0] - P[1], g(i - 1)), g(i), g(i + 1), np.where((i + 2 > k - 1)[:, None], 2 * P[-1] - P[-2], g(i + 2))
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def table(rows): # y -> values, smooth
    R = np.array(rows, float); from scipy.interpolate import PchipInterpolator as Q; q = Q(R[:, 0], R[:, 1:]); return lambda y: q(np.clip(y, R[0, 0], R[-1, 0]))
class Shape:
    def __init__(s): s.V, s.U, s.W, s.F, s.M, s.N, s.k, s.tag = [], [], [], [], [], [], 0, []
    def raw(s, V, U, Wt, F, made=1., N=None, tag=''):
        V = np.asarray(V, float).reshape(-1, 3); n = len(V); F = np.asarray(F, int).reshape(-1, 3); a = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F[np.linalg.norm(a, axis=1) > 1e-10]
        if N is None: N = smooth(V, F)
        s.V.append(V); s.U.append(np.broadcast_to(np.asarray(U, float).reshape(-1, 2), (n, 2))); s.W.append(Wt); s.F.append(F + s.k); s.M.append(np.broadcast_to(np.asarray(made, float), (n,))); s.N.append(N); s.tag += [tag] * n; s.k += n; return s
    def sheet(s, P, U, Wt, made=1., flip=False, N=None, tag=''): # P: rows x columns x 3
        n, m = P.shape[:2]; j, i = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); a = (j * m + i).ravel(); F = np.concatenate([np.stack([a, a + m, a + m + 1], 1), np.stack([a, a + m + 1, a + 1], 1)]); F = F[:, ::-1] if flip else F
        # the shorter diagonal of every small square
        V = P.reshape(-1, 3); q = len(a); d1 = np.linalg.norm(V[a] - V[a + m + 1], axis=1); d2 = np.linalg.norm(V[a + m] - V[a + 1], axis=1); s_ = d2 < d1 * .98; G1, G2 = np.stack([a, a + m, a + 1], 1), np.stack([a + 1, a + m, a + m + 1], 1)
        if flip: G1, G2 = G1[:, ::-1], G2[:, ::-1]
        F[:q][s_] = G1[s_]; F[q:][s_] = G2[s_]; return s.raw(V, np.broadcast_to(U, P.shape[:2] + (2,)).reshape(-1, 2), Wt.reshape(-1, NB) if isinstance(Wt, np.ndarray) else Wt(V), F, made, None if N is None else N.reshape(-1, 3), tag)
    def out(s): return dict(V=np.concatenate(s.V), U=np.concatenate(s.U), W=np.concatenate(s.W), F=np.concatenate(s.F), M=np.concatenate(s.M), N=np.concatenate(s.N), tag=np.array(s.tag))
def smooth(V, F):
    _, inv = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros((inv.max() + 1, 3)); [np.add.at(N, inv[F[:, i]], n) for i in range(3)]; N = N[inv]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def hold(**k): # the same bones for every point
    w = np.zeros(NB); [w.__setitem__(I[b], v) for b, v in k.items()]; w /= w.sum(); return lambda V: np.tile(w, (len(V), 1))
def mixw(n, **k): # a value for every point
    w = np.zeros((n, NB)); [w.__setitem__((slice(None), I[b]), np.broadcast_to(v, n)) for b, v in k.items()]; return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
def tube(s, C, R, up, sides, cell, Wt, made=1., flat=None, u0=0, u1=1, v0=0, v1=1, caps=True, tag=''): # round a line: R radius (n) or (n, 2)
    C = np.asarray(C, float); n = len(C); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; X = np.cross(np.broadcast_to(up, C.shape), T); X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-12; Y = np.cross(T, X); R = np.asarray(R, float); R = np.stack([R, R], 1) if R.ndim == 1 else R; a = np.linspace(0, 2 * math.pi, sides + 1); P = C[:, None] + X[:, None] * (np.cos(a)[None, :, None] * R[:, None, :1]) + Y[:, None] * (np.sin(a)[None, :, None] * R[:, None, 1:])
    if caps: P = np.concatenate([np.repeat(C[:1, None], sides + 1, 1), P, np.repeat(C[-1:, None], sides + 1, 1)])
    m = len(P); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; L = L / L[-1]; L = np.r_[0, L, 1] if caps else L; U = uv(cell, (u0 + (u1 - u0) * np.linspace(0, 1, sides + 1))[None].repeat(m, 0), (v0 + (v1 - v0) * L)[:, None].repeat(sides + 1, 1)); s.sheet(P, U, Wt, made, flip=True, tag=tag); return s
