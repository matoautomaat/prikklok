"""ECHO ISLES - brings a rough 3D shape made from one of our drawings (.glb with one picture) down to what a phone can draw, for isles.py.

    python isles_raw.py <folder with elder.glb and echostone.glb>          (python with bpy) -> isles_parts/<name>.npz
What stays: the shape (many and few triangles), the colour of the drawing in every point (soft: the sharp strokes come from the painted sheet),
and which way the grain runs, so that bark follows roots and boughs. Of the tree the crown becomes balls for leaves(): what lives should move.
"""
import sys, os, numpy as np, bpy
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def tree(P):
    k = KDTree(len(P)); [k.insert(p, i) for i, p in enumerate(P)]; k.balance(); return k
def load(f):
    """points (y up), triangles, colour of every triangle"""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); o = [o for o in bpy.data.objects if o.type == 'MESH'][0]; m = o.data; m.calc_loop_triangles(); M = np.array(o.matrix_world)
    V = np.array([v.co for v in m.vertices]) @ M[:3, :3].T + M[:3, 3]; V = V[:, [0, 2, 1]] * [1, 1, -1]; T = np.array([t.vertices for t in m.loop_triangles]); L = np.array([t.loops for t in m.loop_triangles]); U = np.array([d.uv for d in m.uv_layers[0].data])
    im = [i for i in bpy.data.images if i.size[0]][0]; w, h = im.size; X = np.array(im.pixels[:], np.float32).reshape(h, w, -1)[..., :3]; c = 0
    for q in ((.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (1 / 3, 1 / 3, 1 / 3)): u = (U[L] * np.array(q)[None, :, None]).sum(1); c = c + X[np.clip((u[:, 1] * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)] / 4
    _, a, b = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True); T = b.reshape(-1)[T]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); return V[a], T[ok], c[ok]
def fewer(V, T, n):
    """the same shape with about n triangles"""
    m = bpy.data.meshes.new('a'); m.from_pydata(V.tolist(), [], T.tolist()); o = bpy.data.objects.new('a', m); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / len(T)); d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); return np.array([v.co for v in e.vertices]), np.array([t.vertices for t in e.loop_triangles])
def faces(V, T): n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); a = np.linalg.norm(n, axis=1); return V[T].mean(1), n / np.maximum(a, 1e-12)[:, None], a / 2
def pieces(T, n):
    """which loose piece every triangle belongs to"""
    l = np.arange(n)
    while True:
        k = l.copy(); m = k[T].min(1); [np.minimum.at(k, T[:, i], m) for i in range(3)]; k = k[k]
        if (k == l).all(): return l[T[:, 0]]
        l = k
def dress(V, T, src, grain, soft):
    """colour of the drawing, the way of the grain and a soft normal for every point"""
    C, N, A, col = src; k = tree(C); c = np.zeros((len(V), 3)); g = np.zeros((len(V), 3)); nn = np.zeros((len(V), 3)); fc, fn, fa = faces(V, T); [np.add.at(nn, T[:, i], fn * fa[:, None]) for i in range(3)]; nn = unit(nn)
    for i, v in enumerate(V):
        q = np.array([j for _, j, _ in k.find_range(v, soft)] or [k.find(v)[1]]); q = q[(N[q] @ nn[i]) > .2] if ((N[q] @ nn[i]) > .2).any() else q; c[i] = np.average(col[q], 0, A[q] + 1e-9)
        q = np.array([j for _, j, _ in k.find_range(v, grain)] or [k.find(v)[1]]); w, e = np.linalg.eigh((N[q] * A[q, None]).T @ N[q] + 1e-12 * np.eye(3)); g[i] = e[:, 0]
    return dict(V=V.astype('f4'), T=T.astype('u2'), N=nn.astype('f4'), C=c.astype('f4'), G=g.astype('f4'))
def save(name, hi, lo, **more): np.savez_compressed(f'{HERE}/isles_parts/{name}.npz', **{k: v for k, v in hi.items()}, **{'l' + k: v for k, v in lo.items()}, **more); print(name, len(hi['T']), len(lo['T']), hi['V'].min(0), hi['V'].max(0))
def elder(d):
    V, T, col = load(d + '/elder.glb'); C, N, A = faces(V, T); green = (col[:, 1] > col[:, 0] * 1.12) & (col[:, 2] > col[:, 0] * 1.02); k = tree(C)          # teal is crown, yellow-green is moss
    s = np.array([np.average(green[q], weights=A[q] + 1e-9) for q in ([j for _, j, _ in k.find_range(c, .022)] for c in C)]) > .5; s &= C[:, 1] > V[:, 1].min() + .38
    P, w = C[s], A[s]; r = np.random.default_rng(2); K = P[r.choice(len(P), 1)]
    for _ in range(9): K = np.r_[K, P[[np.argmax(((P[:, None] - K) ** 2).sum(-1).min(1))]]]
    for _ in range(30): l = ((P[:, None] - K) ** 2).sum(-1).argmin(1); K = np.array([np.average(P[l == i], 0, w[l == i]) for i in range(len(K))])
    E = np.array([np.sqrt(np.average((P[l == i] - K[i]) ** 2, 0, w[l == i])) * 1.62 for i in range(len(K))]); print('crown', np.round(np.c_[K, E], 3).tolist())
    t = T[~s]; l = pieces(t, len(V)); n = np.bincount(l, minlength=len(V)); t = t[n[l] > 400]; src = (*faces(V, t), col[~s][n[l] > 400]); u = np.unique(t); m = np.full(len(V), -1); m[u] = np.arange(len(u)); W, t = V[u], m[t]
    for y in np.linspace(-.45, .3, 11): q = (np.abs(src[0][:, 1] - y) < .02); print(round(y, 2), np.round(np.quantile(np.hypot(src[0][q, 0], src[0][q, 2]), [.1, .5, .9]), 3) if q.any() else '')
    save('elder', dress(*fewer(W, t, 2300), src, .05, .018), dress(*fewer(W, t, 420), src, .06, .03), K=K, E=E)
def echostone(d):
    V, T, col = load(d + '/echostone.glb'); src = (*faces(V, T), col); save('echostone', dress(*fewer(V, T, 760), src, .1, .02), dress(*fewer(V, T, 200), src, .1, .04))
if __name__ == '__main__': os.makedirs(HERE + '/isles_parts', exist_ok=True); elder(sys.argv[1]); echostone(sys.argv[1])
