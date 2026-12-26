"""WOLKENTUIN - the beast of spell 57, Hound of the Deep: a giant hound of black stone that only comes out of the floor as far as its shoulders.
Its shape was generated for this game (an own design; the .glb of 4 MB stays outside the repository). This makes it small and lets it move:
    python3 art/sky/spells/hound.py hound.glb [picture.png]        (numpy, scipy, pillow, meshoptimizer, xatlas)   ->   web/sky/assets/spell/hound.pack  (combat/hound_body.js reads it)
It keeps the front of the animal and of that only the LEFT half (left and right are alike; the page mirrors it, so the picture is twice as sharp), takes away triangles,
lays the skin out again in one square, paints the old picture over on it, and gives every point its bones.
Metres; x = its left, y = up from the floor, z = where it looks. Bones: 0 body, 1 neck, 2 head, 3 jaw, 4 left paw, 5 right paw."""
import ctypes as ct, gzip, io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); DST = f'{HERE}/../../../web/sky/assets/spell/hound.pack'
SIZE, FLOOR, BACK, LOW, HALF, SIDE = 7.4, -.074, .035, -.2, 3300, 512                 # metres per unit; the height of its soles, its middle and the cut under the floor in units; triangles of one half; picture
EYES = [[.0473, .2442, .3952], [.0336, .2309, .4227], [.0409, .2183, .4174]]          # of its left side, in units: found as the bright spots of the picture
PIVOT = [[0, .02, -.1], [0, .2, .09], [0, .225, .27], [0, .168, .345], [.17, .07, .07], [-.17, .07, .07]]
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12)
sm = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
metres = lambda v: (np.asarray(v, float)-[0, FLOOR, BACK])*SIZE

def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); B = b[28+n:]; m = j['meshes'][0]['primitives'][0]
    def part(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(B, {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']], a['count']*k, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, k)
    v = j['bufferViews'][j['images'][0]['bufferView']]; pic = Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']])).convert('RGB')
    return part(m['attributes']['POSITION']).astype(float), part(m['attributes']['TEXCOORD_0']).astype(float), part(m['indices']).reshape(-1, 3).astype(int), np.asarray(pic).astype(float)
def clip(V, F, axis, at):                                                              # keeps what lies above the plane; a triangle over the edge is cut
    d = V[:, axis]-at; d[np.abs(d) < 1e-5] = 0; out, new, V = [], {}, list(V)
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: t = d[a]/(d[a]-d[b]); new[k] = len(V); V.append(np.asarray(V[a])*(1-t)+np.asarray(V[b])*t)
        return new[k]
    for f in F:
        up = [d[i] >= 0 for i in f]
        if all(up): out.append(f); continue
        if not any(up): continue
        p = []
        for k in range(3):
            a, b = f[k], f[(k+1) % 3]
            if d[a] >= 0: p.append(a)
            if (d[a] > 0 and d[b] < 0) or (d[a] < 0 and d[b] > 0): p.append(mid(a, b))
        out += [[p[0], p[i], p[i+1]] for i in range(1, len(p)-1)]
    V, F = np.array(V), np.array(out); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; u, k = np.unique(F, return_inverse=True); return V[u], k.reshape(-1, 3)
def normals(V, F):
    N = np.zeros_like(V); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); [np.add.at(N, F[:, k], g) for k in range(3)]; N[np.abs(V[:, 0]) < 1e-4, 0] = 0; N[np.linalg.norm(N, axis=1) < 1e-12] = [0, 1, 0]; return unit(N)
def fewer(V, F, t):
    from meshoptimizer.simplifier import lib
    run = lib.meshopt_simplifyWithAttributes; z, vp = ct.c_size_t, ct.c_void_p; run.restype = z; run.argtypes = [vp, vp, z, vp, z, z, vp, z, vp, z, vp, z, ct.c_float, ct.c_uint, vp]
    v, a, w, i = np.ascontiguousarray(V, 'f4'), np.ascontiguousarray(normals(V, F), 'f4'), np.array([.03]*3, 'f4'), np.ascontiguousarray(F.ravel(), 'u4'); d = np.zeros(len(i), 'u4')
    n = run(d.ctypes.data, i.ctypes.data, len(i), v.ctypes.data, len(v), 12, a.ctypes.data, 12, w.ctypes.data, 3, None, t*3, 1.0, 0, None); F = d[:n].reshape(-1, 3).astype(int); u, k = np.unique(F, return_inverse=True); return V[u], k.reshape(-1, 3)
def spread(F, each, r): s = r.random((len(F), each, 2)); g = s.sum(2) > 1; s[g] = 1-s[g]; return np.dstack([1-s.sum(2), s[..., 0], s[..., 1]])

def bones(V, F):                                                                       # two bones a point and how much of the second
    a, b, w = np.zeros(len(V), int), np.zeros(len(V), int), np.zeros(len(V)); x, y, z = V.T
    k = sm(z+.35*(y-.2), .03, .13)*sm(y, .06, .15); a[:], b[:], w[:] = 0, 1, k
    far = (z+.3*(y-.2) > .19) & ((y > .055) | (z > .34)); k = sm(z+.3*(y-.2), .19, .3); a[far], b[far], w[far] = 1, 2, k[far]
    line = .168-.36*(z-.36); k = sm(line-y, -.006, .012)*sm(z, .315, .36); on = (z > .315) & (k > 0) & (y < .2); a[on], b[on], w[on] = 2, 3, k[on]
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); g = coo_matrix((np.linalg.norm(V[e[:, 0]]-V[e[:, 1]], axis=1), (e[:, 0], e[:, 1])), (len(V), len(V)))
    tip = np.flatnonzero((z > .27) & (y < .01)); d = dijkstra(g, False, tip).min(0); k = 1-sm(d, .15, .27); on = (k > 0) & (a == 0) & (y < .13) & (x > .05); a[on], b[on], w[on] = 0, 4, k[on]
    return a, b, w

def main():
    import xatlas
    P, U, I, pic = read(sys.argv[1]); u, k = np.unique(np.round(P, 5), axis=0, return_inverse=True); V, F = u, k.ravel()[I]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    V, F = clip(V, F, 1, LOW); V, F = clip(V, F, 0, 0.); V, F = clip(V, F, 2, -.3); full = len(F); V, F = fewer(V, F, HALF); V[np.abs(V[:, 0]) < 1e-3, 0] = 0
    at = xatlas.Atlas(); at.add_mesh(V.astype('f4'), F.astype('u4'), normals(V, F).astype('f4')); o = xatlas.PackOptions(); o.resolution, o.padding, o.bilinear, o.bruteForce = SIDE, 2, True, True; c = xatlas.ChartOptions(); c.max_iterations = 4; at.generate(c, o); m, T, W = at[0]; T, W, m = T.astype(int), W.astype(float), m.astype(int)
    N0 = normals(V, F); a, b, w = bones(V, F); V, N, a, b, w = V[m], N0[m], a[m], b[m], w[m]
    # the old picture on the new skin: for every dot its place on the body, and what the nearest place of the big model looks like
    r = np.random.default_rng(5); s = spread(I, 220, r); Q = np.einsum('fkc,fsk->fsc', P[I], s).reshape(-1, 3); q = np.einsum('fkc,fsk->fsc', U[I], s).reshape(-1, 2); keep = (Q[:, 0] > -.004) & (Q[:, 1] > LOW-.02); Q, q = Q[keep], q[keep]; h = len(pic)
    n = 2*SIDE; place = np.full((n, n, 3), np.nan)
    for f in T:
        t = W[f]*n-.5; lo, hi = np.floor(t.min(0)).astype(int).clip(0, n-1), np.ceil(t.max(0)).astype(int).clip(0, n-1); X, Y = np.meshgrid(np.arange(lo[0], hi[0]+1), np.arange(lo[1], hi[1]+1)); A = np.array([t[1]-t[0], t[2]-t[0]]).T
        if abs(np.linalg.det(A)) < 1e-9: continue
        k = np.linalg.solve(A, np.stack([X.ravel()-t[0, 0], Y.ravel()-t[0, 1]])); g = (k[0] > -.02) & (k[1] > -.02) & (k.sum(0) < 1.02); k = k[:, g]; place[Y.ravel()[g], X.ravel()[g]] = V[f[0]]+k[0][:, None]*(V[f[1]]-V[f[0]])+k[1][:, None]*(V[f[2]]-V[f[0]])
    has = ~np.isnan(place[..., 0]); _, near = cKDTree(Q).query(place[has], k=3, workers=-1); big = np.zeros((n, n, 3)); cols = pic[(q[near][..., 1]*h).astype(int).clip(0, h-1), (q[near][..., 0]*h).astype(int).clip(0, h-1)]; big[has] = cols.mean(1)
    from scipy.ndimage import distance_transform_edt; e = distance_transform_edt(~has, return_distances=False, return_indices=True); big = big[e[0], e[1]]
    small_ = big.reshape(SIDE, 2, SIDE, 2, 3).mean((1, 3)); soft = np.asarray(Image.fromarray(small_.clip(0, 255).astype('u1')).resize((SIDE//2, SIDE//2)).resize((SIDE, SIDE), Image.BILINEAR)).astype(float); small_ = (small_+(small_-soft)*.35).clip(0, 255).astype('u1')
    img = Image.fromarray(small_); f = io.BytesIO(); img.save(f, 'WEBP', quality=82, method=6); pic_ = f.getvalue(); len(sys.argv) > 2 and img.save(sys.argv[2])
    order, first = np.unique(T.ravel(), return_index=True); order = order[np.argsort(first)]; new = np.zeros(len(V), int); new[order] = np.arange(len(order)); T = new[T]; V, N, W, a, b, w = V[order], N[order], W[order], a[order], b[order], w[order]
    M = metres(V); M[V[:, 0] == 0, 0] = 0; lo, step = M.min(0), 1/2048; Q = np.round((M-lo)/step).astype(int); k = np.abs(N).sum(1, keepdims=True); o = N[:, :2]/k; s = np.where(o < 0, -1, 1); o = np.where(N[:, 2:] < 0, (1-np.abs(o[:, ::-1]))*s, o); o = np.round((o+1)*127.5).astype(int)
    small = lambda a: ((lambda a: ((a-np.r_[0, a[:-1]]) & 255).astype('u1').tobytes())(np.asarray(a).astype(int))); large = lambda a: (lambda d: (d & 255).astype('u1').tobytes()+(d >> 8).astype('u1').tobytes())((lambda a: (a-np.r_[0, a[:-1]]) & 65535)(np.asarray(a).astype(int)))
    js = json.dumps({'points': len(Q), 'index': T.size, 'step': step, 'low': [round(float(x), 5) for x in lo], 'pivot': metres(PIVOT).round(3).tolist(), 'eyes': metres(EYES).round(3).tolist(), 'picture': len(pic_)}, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = b'HND2'+struct.pack('<I', len(js))+js+b''.join([*(large(Q[:, i]) for i in range(3)), small(o[:, 0]), small(o[:, 1]), small(a), small(b), small(np.round(w*255)), *(large(np.round(W[:, i]*65535)) for i in range(2)), large(T.ravel()), pic_])
    z = gzip.compress(raw, 9, mtime=0); open(DST, 'wb').write(z); print(f'{full} -> {len(T)} triangles a half, {len(Q)} points, {len(z)/1000:.0f} kB of which the picture {len(pic_)/1000:.0f}; low {lo.round(2)} high {M.max(0).round(2)}; pivots', metres(PIVOT).round(2).tolist())
if __name__ == '__main__': main()
