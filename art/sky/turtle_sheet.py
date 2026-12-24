"""WOLKENTUIN, the living lion turtle: how its skin is laid flat on the picture (lion.py). A lock of hair, a scale or a fold is not cut out on its own: the skin is
divided by the smooth shape UNDER it into a few large pieces, so the picture is spent on the fur of the face and not on seams. The face is one piece, rolled out from
the tip of the nose like a skin. What lies under a lock shares the place of what lies on top of it; the topmost is painted last (`high`).

    head(P, t) limb(P, t) tail(P, t)  -> [(triangles, uv in metres, how high each corner lies, weight)]      lay(parts) -> {name: uv}, {name: high}
"""
from softbody import *
from softbody import _work
from turtle_head import C

def near(P, t):
    """which triangles share an edge"""
    e = np.sort(np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]], 1); w = np.tile(np.arange(len(t)), 3); o = np.lexsort(e.T); e, w = e[o], w[o]; k = (e[1:] == e[:-1]).all(1); return w[:-1][k], w[1:][k]
def ways(P, t, rounds):
    """the way out of every triangle, with the small bumps smoothed away"""
    from scipy.sparse import coo_matrix
    w = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); n = len(P); N = np.zeros((n, 3)); [np.add.at(N, t[:, i], w) for i in range(3)]; i, j = np.r_[t[:, 0], t[:, 1], t[:, 2]], np.r_[t[:, 1], t[:, 2], t[:, 0]]; M = coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(n, n)).tocsr(); M.data[:] = 1; s = np.asarray(M.sum(1)).ravel()[:, None]
    for _ in range(rounds): N = .4 * N + .6 * (M @ N) / np.maximum(s, 1)
    return unit(N[t].sum(1)), np.linalg.norm(w, axis=1) / 2
def whole(P, t, lab, area, least):
    """no small islands: a piece that is too small goes to the neighbour it touches most"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    a, b = near(P, t); lab = lab.copy(); n = len(t); el = np.linalg.norm(P[t].mean(1)[a] - P[t].mean(1)[b], axis=1) + .05
    for _ in range(6):                                                          # first every triangle follows most of its neighbours
        votes = np.zeros((n, lab.max() + 1)); np.add.at(votes, (a, lab[b]), 1.); np.add.at(votes, (b, lab[a]), 1.); votes[np.arange(n), lab] += 1.1; lab = votes.argmax(1)
    for _ in range(60):
        k = lab[a] == lab[b]; m, c = connected_components(coo_matrix((np.ones(k.sum()), (a[k], b[k])), shape=(n, n)), False); size = np.bincount(c, area, m); j = np.nonzero((size < least) & (size < size.max()))[0]
        x = ~k; T_ = np.zeros((0, 0)); done = True
        if not len(j): break
        s = coo_matrix((np.r_[el[x], el[x]], (np.r_[c[a[x]], c[b[x]]], np.r_[c[b[x]], c[a[x]]])), shape=(m, m)).tocsr(); of = np.zeros(m, int); of[c] = lab
        for i in j[np.argsort(size[j])][:max(1, len(j) // 2)]:
            r = s[i]
            if r.nnz: lab[c == i] = of[r.indices[(r.data * np.sqrt(size[r.indices])).argmax()]]; done = False
        if done: break
    k = lab[a] == lab[b]; return connected_components(coo_matrix((np.ones(k.sum()), (a[k], b[k])), shape=(n, n)), False)[1]
def seen(P, t, N, area, c):
    """each piece looked at straight on"""
    out = []
    for i in range(c.max() + 1):
        k = np.nonzero(c == i)[0]; d = unit((N[k] * area[k, None]).sum(0)); x = unit(np.cross(A(0, 1, 0) if abs(d[1]) < .9 else A(1, 0, 0), d)); y = np.cross(d, x); q = P[t[k]]; out.append((k, np.stack([q @ x, q @ y], -1), q @ d, 1.0))
    return out
SIX = A((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)).reshape(6, 3)
def box(P, t, rounds, least, dirs=SIX):
    N, a = ways(P, t, rounds); return seen(P, t, N, a, whole(P, t, (N @ dirs.T).argmax(1), a, least))
def limb(P, t):
    # four sides, the sole and the front of the foot
    return box(P, t, 14, 22, unit(A((0, 1, -.3), (0, -1, .3), (0, .3, 1), (0, -.3, -1), (2.2, -1.6, 0)).reshape(5, 3)))
def tail(P, t): return box(P, t, 14, 22, A((0, 1, 0), (0, -.6, .8), (0, -.6, -.8)).reshape(3, 3))

# the outline of the head from the tip of the nose backward: (x, y of its middle, how thick). A point goes to the nearest place on it
LINE = A((19.9, -2.7, 0), (19.6, -2.7, 1.5), (18.8, -2.7, 2.7), (17.6, -2.6, 3.4), (16.2, -2.4, 3.9), (13.6, -1.7, 5.0), (11.2, -.8, 6.3), (8.6, 0, 7.7), (5, .4, 9.2), (0, .4, 10.6), (-6, .4, 11.2)).reshape(-1, 3)
def rolled(q, turn=.74):
    x = np.linspace(0, 1, 500); u = np.linspace(0, 1, len(LINE)); X, Y, R = [np.interp(x, u, LINE[:, i]) for i in range(3)]; S = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(R)))]
    from scipy.spatial import cKDTree
    yc = np.interp(-q[:, 0], -X, Y); r = np.hypot(q[:, 1] - yc, q[:, 2]); dist, i = cKDTree(np.c_[X, R]).query(np.c_[q[:, 0], r]); a = np.arctan2(np.abs(q[:, 2]), q[:, 1] - yc) * turn; s = S[i]
    out = np.where(r > R[i], dist, -dist); return np.c_[s * np.cos(a), s * np.sin(a)], out
def head(P, t):
    m = P[t].mean(1); N, area = ways(P, t, 3); D = _work(('head', m, N))[2]; q = m - C; x, y, z = q.T; far = np.full(len(m), FAR); g = lambda *n: np.min([D.get(k, far) for k in n], 0)
    within = (np.abs(D.get('cut', far)) < .5) & (x > 8) & (y < -5.2) & ((N[:, 1] < -.35) | (N[:, 1] > .5) | (x < 14)) | (g('tooth', 'ltooth', 'tongue') < .25) & (x > 6)
    chin = (g('chin', 'jaw') < g('face', 'muzzle', 'mane') + .25) & (x > 10.2) & (y < -7.0)
    ear = (g('ear') < g('mane', 'face') - .15) | (np.abs(D.get('earcut', far)) < .3); neck = g('neck') < g('mane', 'face') - .1
    face = (x > 4.4) & (y > -9.8) & (g('mane') > g('face', 'muzzle', 'brow', 'cheek', 'nose', 'chin', 'jaw') - 1.2) | (x > 9.5) & (y > -9)
    kind = np.where(within, 1, np.where(chin, 2, np.where(face, 0, np.where(ear, 3, np.where(neck, 4, 5))))); kind = np.where(kind == 1, 1, kind)
    kind_ = whole(P, t, kind, area, 4.0); kind = np.array([np.bincount(kind[kind_ == i]).argmax() for i in range(kind_.max() + 1)])[kind_]; out = []
    for k, rounds, least, w in ((0, 0, 0, 1.9), (1, 2, 5, .7), (2, 5, 12, 1.3), (3, 6, 12, 1.15), (4, 25, 60, .75), (5, 30, 60, 1.0)):
        f = np.nonzero(kind == k)[0]
        if not len(f): continue
        if k == 0: uv, h = rolled((P[t[f]] - C).reshape(-1, 3)); out.append((f, uv.reshape(-1, 3, 2), h.reshape(-1, 3), w)); continue
        for g_, uv, h, _ in box(P, t[f], rounds, least): out.append((f[g_], uv, h, w))
    return out
BASE, FACE_ = .5, .39
def thinner(P, t, many):
    """fewer triangles, but the face keeps more of them: it is what you look at"""
    import bpy
    q = P - C; x, y, z = q.T; care = np.clip(BASE + FACE_ * sm(3.5, 6.0, x) * sm(-13, -10.5, y) + .12 * sm(12, 15, x) + .2 * sm(3.0, 1.6, np.linalg.norm(q - A(9.7, 2.9, 4.45), axis=1)), 0, 1) * mix(.25, 1, sm(-26, -14, x + .5 * np.clip(-y, 0, 9))); care = np.where(np.linalg.norm(q - A(-2.9, 7.2, 12.0), axis=1) < 4, .6, care)
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], t.tolist()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); g = ob.vertex_groups.new(name='care')
    for v in range(21): i = np.nonzero(np.round(care * 20) == v)[0]; g.add(i.tolist(), v / 20, 'REPLACE') if len(i) else None
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = many / len(t); m.use_collapse_triangulate = True; m.vertex_group = 'care'; m.invert_vertex_group = True; m.vertex_group_factor = 1.0
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([a.vertices[:] for a in e.loop_triangles]); bpy.data.objects.remove(ob); return V, F
def patch(uv, h, turn, n):
    """the shadow of a piece on squared paper of n squares to the side, with one square of room round it; h: how large a metre is"""
    from PIL import Image, ImageDraw; from scipy.ndimage import binary_dilation
    c, s = math.cos(turn), math.sin(turn); q = uv.reshape(-1, 2) @ np.array([[c, s], [-s, c]]); lo = q.min(0); q = (q - lo) * h * n; w, g = (np.ceil(q.max(0)).astype(int) + 5); im = Image.new('1', (int(w), int(g))); d = ImageDraw.Draw(im)
    for a in q.reshape(-1, 3, 2) + 2: d.polygon([tuple(p) for p in a], fill=1, outline=1)
    return binary_dilation(np.asarray(im), np.ones((3, 3))), lo
def fit(L, h, n):
    """the pieces from large to small, each in the place where the whole stays smallest. None when they do not fit"""
    from scipy.fft import rfft2, irfft2
    full = np.zeros((n, n), np.float32); out = {}
    for i in sorted(range(len(L)), key=lambda i: -np.ptp(L[i].reshape(-1, 2), axis=0).prod()):
        best = None; F = rfft2(full); x, y = np.meshgrid(np.arange(n), np.arange(n))
        for turn in (0, PI / 2, PI, -PI / 2, PI / 4, -PI / 4) if L[i].size > 600 else (0, PI / 2):
            m, lo = patch(L[i], h, turn, n); g, w = m.shape
            if g > n or w > n: continue
            free = irfft2(F * np.conj(rfft2(m.astype(np.float32), (n, n))), (n, n))[:n - g + 1, :n - w + 1] < .5
            if free.any(): cost = np.where(free, np.maximum(x[:n - g + 1, :n - w + 1] + w, y[:n - g + 1, :n - w + 1] + g) + .1 * (x + y)[:n - g + 1, :n - w + 1], 1e9); j = np.unravel_index(cost.argmin(), cost.shape); best = min(best or (1e9,), (cost[j], turn, j[1], j[0]))
        if best is None: return None
        _, turn, x0, y0 = best; m, lo = patch(L[i], h, turn, n); full[y0:y0 + m.shape[0], x0:x0 + m.shape[1]] += m; out[i] = (turn, lo, x0, y0)
    return out
def lay(parts, n=512):
    """parts: [(name, P, t, pieces)]. All pieces on one sheet, as large as they fit"""
    L = [uv * w for _, _, _, q in parts for _, uv, _, w in q]; ar = lambda q: np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum() / 2; h = math.sqrt(.92 / sum(ar(q) for q in L)); got = None
    while got is None: h *= .965; got = fit(L, h, n)
    out, high, i = {}, {}, 0
    for name, P, t, Q in parts:
        q, g = np.zeros((len(t), 3, 2), F4), np.zeros((len(t), 3), F4)
        for f, uv, up, w in Q: turn, lo, x0, y0 = got[i]; c, s = math.cos(turn), math.sin(turn); q[f] = ((L[i].reshape(-1, 2) @ np.array([[c, s], [-s, c]]) - lo) * h * n + 2 + [x0, y0]).reshape(-1, 3, 2) / n; g[f] = up; i += 1
        out[name], high[name] = q, g
    return out, high
def trunk(P, t): return box(P, t, 4, 90)
def eyelid(P, t):
    r = np.linalg.norm(P, axis=1); uv = np.stack([np.arcsin(np.clip(P[:, 2] / r, -1, 1)) * r, np.arctan2(np.abs(P[:, 1]), P[:, 0]) * r], 1); return [(np.arange(len(t)), uv[t], r[t], 1.3)]
