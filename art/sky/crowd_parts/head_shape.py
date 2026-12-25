"""WOLKENTUIN - heads of the guests: skull, face, ears and neck, all sums. Metres of rig.py, +Z is where they look, +X their left.
A head is a stack of rings. Low down the rings slope (chin low, nape high): the jaw line follows them. Every person gets a few numbers
(head_who.py): wide or narrow, jaw, chin, nose, brow. Lan and Bo were measured for the middle of all these numbers."""
import numpy as np
from numpy.linalg import norm
unit = lambda v: v / np.maximum(norm(v, axis=-1, keepdims=True), 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
gauss = lambda x, s: np.exp(-.5 * (np.asarray(x, float) / s) ** 2)
def quads(h, w, wrap=False):
    n = w if wrap else w - 1; i = np.arange(h - 1)[:, None] * w + np.arange(n)[None]; j = np.arange(h - 1)[:, None] * w + (np.arange(n) + 1)[None] % w; a, b, c, d = i.ravel(), j.ravel(), (j + w).ravel(), (i + w).ravel()
    return np.stack([np.c_[a, b, c], np.c_[a, c, d]], 1).reshape(-1, 3)
def normals(V, F):
    e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return unit(np.stack([np.bincount(F.ravel(), np.repeat(e[:, k], 3), len(V)) for k in range(3)], 1))

# ring: height and depth in front (over the nose), height, half width and depth at the side, height and depth behind
RINGS = np.array([(1.2360, .060, 1.258, .030, -.008, 1.290, -.055), (1.2225, .112, 1.2560, .0540, -.008, 1.290, -.074), (1.2290, .1345, 1.2660, .0640, -.008, 1.298, -.084), (1.2420, .1385, 1.279, .0735, -.006, 1.306, -.092),
                  (1.2600, .1435, 1.293, .0830, -.005, 1.316, -.098), (1.2790, .1470, 1.308, .0905, -.003, 1.326, -.102), (1.2960, .1500, 1.321, .0965, -.002, 1.335, -.105), (1.3140, .1515, 1.334, .1005, .000, 1.344, -.107),
                  (1.3310, .1500, 1.346, .1035, .002, 1.354, -.108), (1.3490, .1495, 1.358, .1050, .003, 1.364, -.108), (1.3680, .1525, 1.372, .1055, .003, 1.376, -.107), (1.3890, .1565, 1.390, .1055, .003, 1.390, -.106),
                  (1.4200, .1535, 1.420, .1040, .001, 1.420, -.102), (1.4600, .1360, 1.460, .0950, -.002, 1.460, -.092), (1.4980, .0980, 1.498, .0740, -.004, 1.498, -.074), (1.5220, .0500, 1.522, .040, -.006, 1.522, -.045)])
low_ = lambda y: np.where(y > 1.385, 1.385 + (y - 1.385) * .80, y)                      # a lower crown: the eyes are nearly half way
for k_ in (0, 2, 5): RINGS[:, k_] = low_(RINGS[:, k_])
FAR_RINGS = [1, 3, 5, 7, 9, 11, 13, 15]
TURN = np.radians([0, 7, 15, 24, 35, 48, 63, 82, 104, 135, 180]); FAR_TURN = np.radians([0, 24, 52, 88, 130, 180])

def surface(p, rings, turn):
    """points of the rings (rows) at these turns (columns, 0 = nose .. 180 = back), one half"""
    R = rings; s, c = np.sin(turn)[None], np.cos(turn)[None]; up = R[:, :1]; k = step(1.20, 1.33, R[:, 2:3])
    Y = np.where(c >= 0, R[:, 0:1] + (R[:, 2:3] - R[:, 0:1]) * (1 - np.maximum(c, 0) ** 1.35), R[:, 2:3] + (R[:, 5:6] - R[:, 2:3]) * (1 - (1 - np.maximum(-c, 0)) ** 1.2))
    low = 1 - step(1.24, 1.32, R[:, 0:1]); wide = p['wide'] * (1 + (p['jaw'] - 1) * low); b = .80 + .22 * low * p['point']
    X = R[:, 3:4] * wide * np.abs(s) ** (1 + .12 * low * p['point']); Z = np.where(c >= 0, R[:, 4:5] + (R[:, 1:2] - R[:, 4:5]) * np.maximum(c, 0) ** b, R[:, 4:5] + (R[:, 6:7] - R[:, 4:5]) * np.maximum(-c, 0) ** .72)
    chin = (1 - step(1.232, 1.262, Y)) * gauss(X, .045); Y = Y - p['long'] * (1 - step(1.224, 1.320, Y)); Z = Z + p['chin'] * chin
    # nose: a soft ridge that grows to the tip; sockets a little deeper; cheeks a little fuller; brow of men
    n = p['nose']; tip = 1.3035 + p['nosey']; ridge = np.interp(Y, [tip - .021, tip - .012, tip, tip + .008, tip + .03, tip + .062, tip + .085], [0, .010, .0235, .0205, .0110, .0045, 0]) * n
    front = (c > 0); Z = Z + front * ridge * gauss(X, np.interp(Y, [tip - .02, tip, tip + .05], [.0088, .0076, .0062]) * p['nosew'])
    ex, ey = p['eye'][:2]; Z = Z - front * .0050 * gauss(X - ex, .021) * gauss(Y - ey - .002, .014); Z = Z + front * p['cheek'] * gauss(X - .058, .022) * gauss(Y - 1.308, .017)
    Z = Z + front * p['brow'] * gauss(Y - ey - .031, .009) * gauss(X - .032, .030); Z = Z + front * .0016 * gauss(X, .016) * gauss(Y - 1.262 + p['long'] * .5, .009)
    return np.stack([X, Y, Z], -1)
def skull(p, far=False):
    """(points as rows x columns all the way round, sheet of the triangles). Column 0 = the back, the middle one = the nose"""
    H = surface(p, RINGS[FAR_RINGS] if far else RINGS, FAR_TURN if far else TURN)
    if far: H = H * (1 + .035 * np.sin(np.minimum(FAR_TURN, 1.571))[None, :, None] * np.array([1, 0, 1])) # few corners cut the round shape short: a little wider, so it still reaches the hair
    M = H[:, ::-1] * np.array([-1, 1, 1]); return np.concatenate([M[:, :-1], H], 1)
def head_mesh(p, far=False, cover=None):
    """cover(points) -> True where hair or a hat lies over it: those triangles are left out"""
    G = skull(p, far); h, w = G.shape[:2]; V = G.reshape(-1, 3); F = quads(h, w)
    top = np.r_[V, [[0, 1.5025, -.004]]]; r = (h - 1) * w + np.arange(w - 1); F = np.r_[F, np.c_[r, r + 1, np.full(w - 1, len(V))]]; V = top
    n = normals(V, F); back = np.abs(np.arctan2(V[:, 0], V[:, 2])); N = n.copy(); N[[i * w for i in range(h)]] = N[[i * w + w - 1 for i in range(h)]] = unit(n[[i * w for i in range(h)]] + n[[i * w + w - 1 for i in range(h)]])
    if cover is not None: F = F[~cover(V)[F].all(1)]
    return V, N, F
def neck_mesh(p, far=False):
    k = 6 if far else 12; a = np.linspace(0, 2 * np.pi, k, endpoint=False) + (np.pi / k if far else 0); r = p['neck']; ys = [1.150, 1.215, 1.300]; f = [1.10, 1., .96]; z = [-.016, -.010, .000]
    V = np.array([[np.sin(t) * r * q, y, np.cos(t) * r * 1.10 * q + d] for y, q, d in zip(ys, f, z) for t in a]); F = quads(len(ys), k, True); N = np.array([[np.sin(t), .05, np.cos(t)] for _ in ys for t in a]); return V, unit(N), F
def ear(p, far=False):
    """a left ear: a rim, a hollow, an edge behind that goes into the head. The right one is its mirror"""
    s = p['ears']; C = np.array([.1015 * p['wide'], 1.334, -.006]); a = np.radians([80, 40, 0, -40, -80, -130, 180, 130] if not far else [70, 0, -75, 180]); k = len(a)
    ry = np.where(np.sin(a) > 0, .032, .029) * s; y = np.sin(a) * ry; z = np.where(np.cos(a) > 0, -.021, .0125) * np.abs(np.cos(a)) * s; out = np.interp(-z, [-.0125, 0, .021], [.006, .011, .0195]) * s; rim = C + np.c_[out, y, z]
    if far: V = np.r_[rim, [C + (.009, 0, -.003)], C + np.c_[0 * a - .008, y * .8, z * .7]]; F = [(i, (i + 1) % k, k) for i in range(k)] + [t for i in range(k) for j in [(i + 1) % k] for t in ((i, k + 1 + i, j), (j, k + 1 + i, k + 1 + j))]; sh = np.r_[np.full(k, 1.), [.80], np.full(k, .8)]
    else: V = np.r_[rim, C + np.c_[out * .55, y * .58 + .001, z * .58 + .001], C + np.c_[0 * a - .008, y * .80, z * .7]]; F = [t for i in range(k) for j in [(i + 1) % k] for t in ((i, j, k + i), (j, k + j, k + i), (i, 2 * k + i, j), (j, 2 * k + i, 2 * k + j))] + [(k, k + i, k + i + 1) for i in range(1, k - 1)]; sh = np.r_[np.full(k, 1.), np.full(k, .72), np.full(k, .8)]
    F = np.array(F); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); inner = (F < (k + (1 if far else k))).all(1); m = V[F].mean(1) - C - (.004, 0, -.003); want = np.where(inner[:, None], [[1., 0, 0]], m * [.3, 1, 1]); f = (e * want).sum(1) < 0; F[f] = F[f][:, ::-1]; return V, normals(V, F), F, sh
def lay(V, F, xy, up=.0012):
    """places in the front view -> points on the face (just above it), with the direction of the face there"""
    A, B, C = (V[F[:, k]] for k in range(3)); n = np.cross(B - A, C - A); ok = n[:, 2] > 1e-9; A, B, C, T = A[ok], B[ok], C[ok], F[ok]; P = np.empty((len(xy), 3)); W = []
    d = (B[:, 0] - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (B[:, 1] - A[:, 1])
    for i, (x, y) in enumerate(xy):
        u = ((x - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (y - A[:, 1])) / d; v = ((B[:, 0] - A[:, 0]) * (y - A[:, 1]) - (x - A[:, 0]) * (B[:, 1] - A[:, 1])) / d; m = np.minimum(np.minimum(u, v), 1 - u - v); z = A[:, 2] * (1 - u - v) + B[:, 2] * u + C[:, 2] * v
        k = np.nonzero(m > -1e-4)[0]; k = k[np.argmax(z[k])] if len(k) else np.argmax(m); P[i] = (x, y, z[k]); W.append((T[k], (1 - u[k] - v[k], u[k], v[k])))
    return P, W
