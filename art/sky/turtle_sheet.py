"""WOLKENTUIN, the living lion turtle: how its skin is laid flat on the picture (lion.py). A lock of hair, a scale or a fold is not cut out on its own: the skin is
divided by the smooth shape UNDER it into a few large pieces, so the picture is spent on the fur of the face and not on seams. The face is one piece, rolled out from
the tip of the nose like a skin. What lies under a lock shares the place of what lies on top of it; the topmost is painted last (`high`).

    head(P, t) limb(P, t) tail(P, t)  -> [(triangles, uv in metres, how high each corner lies, weight)]      lay(parts, margin) -> {name: uv}, {name: high}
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
    for k, rounds, least, w in ((0, 0, 0, 1.75), (1, 2, 5, .7), (2, 5, 12, 1.3), (3, 6, 12, 1.15), (4, 25, 60, .75), (5, 30, 60, 1.0)):
        f = np.nonzero(kind == k)[0]
        if not len(f): continue
        if k == 0: uv, h = rolled((P[t[f]] - C).reshape(-1, 3)); out.append((f, uv.reshape(-1, 3, 2), h.reshape(-1, 3), w)); continue
        for g_, uv, h, _ in box(P, t[f], rounds, least): out.append((f[g_], uv, h, w))
    return out
def thinner(P, t, many):
    """fewer triangles, but the face keeps more of them: it is what you look at"""
    import bpy
    q = P - C; x, y, z = q.T; care = np.clip(.25 + .75 * sm(3.5, 6.0, x) * sm(-13, -10.5, y) + .35 * sm(12, 15, x) + .5 * sm(3.0, 1.6, np.linalg.norm(q - A(9.7, 2.9, 4.45), axis=1)), 0, 1) * mix(.5, 1, sm(-30, -20, x)); care = np.where(np.linalg.norm(q - A(-2.9, 7.2, 12.0), axis=1) < 4, .6, care)
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], t.tolist()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); g = ob.vertex_groups.new(name='care')
    for v in range(21): i = np.nonzero(np.round(care * 20) == v)[0]; g.add(i.tolist(), v / 20, 'REPLACE') if len(i) else None
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = many / len(t); m.use_collapse_triangulate = True; m.vertex_group = 'care'; m.invert_vertex_group = True; m.vertex_group_factor = 1.0
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([a.vertices[:] for a in e.loop_triangles]); bpy.data.objects.remove(ob); return V, F
def lay(parts, margin):
    """parts: [(name, P, t, pieces)]. All pieces on one sheet as large as they fit (Blender turns and pushes them together)"""
    import bpy
    V, UV = [], []; shift = x0 = 0
    for name, P, t, L in parts:
        for f, uv, h, w in L: uv = (uv.reshape(-1, 2) - uv.reshape(-1, 2).min(0)) * w; V.append(P[t[f]].reshape(-1, 3) + A(shift, 0, 0)); UV.append(uv + [x0, 0]); shift += 300; x0 += uv[:, 0].max() + 2    # apart from each other: what overlaps stays together
    # every piece is one island: its triangles hang together at the corners they share
    pts, fc, uvs, n = [], [], [], 0
    for v, u in zip(V, UV): q, i = np.unique(np.c_[v, u].round(5), axis=0, return_inverse=True); pts.append(q[:, :3]); fc.append(i.reshape(-1, 3) + n); uvs.append(u); n += len(q)
    me = bpy.data.meshes.new('a'); me.from_pydata(np.concatenate(pts).tolist(), [], np.concatenate(fc).tolist()); l = me.uv_layers.new(); big = np.concatenate(uvs) / x0; l.data.foreach_set('uv', big.astype('f4').ravel()); ob = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=margin, shape_method='CONCAVE', rotate=True, scale=True, merge_overlap=True); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 3, 2); assert len(U) == sum(len(f) for f in fc); bpy.data.objects.remove(ob); out, high, a = {}, {}, 0
    for name, P, t, L in parts:
        q, g = np.zeros((len(t), 3, 2), F4), np.zeros((len(t), 3), F4)
        for f, uv, h, w in L: q[f] = U[a:a + len(f)]; g[f] = h; a += len(f)
        out[name], high[name] = q, g
    return out, high
def smart(P, t):
    """for smooth nets: Blender finds the pieces itself; here in metres"""
    import bpy
    me = bpy.data.meshes.new('a'); me.from_pydata(P.tolist(), [], t.tolist()); ob = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.002, area_weight=.4, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 3, 2); bpy.data.objects.remove(ob)
    ar = lambda q: np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 2, 0] - q[:, 0, 0]) * (q[:, 1, 1] - q[:, 0, 1])).sum() / 2; k = math.sqrt(np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1).sum() / 2 / ar(U)); return U * k
