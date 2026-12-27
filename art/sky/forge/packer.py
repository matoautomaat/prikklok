"""FORGE, into the game: the painted body goes through ../beasts/kit.py (bones, weights, three levels of detail, the .pack of web/sky/echo/beasts.js).
kit.py is not changed: only its colour cleaning is left out, for that was made to repair pictures of the generator."""
import os, sys, io, shutil, json, numpy as np
from scipy.spatial import cKDTree as Tree
def levels(sh, targets, z):
    """Levels of detail when pieces have a say (middle=, far= in the recipe): those keep the triangles they gave. All the others give way together until the
    count fits, measured in real distance, so a big plate and a thin horn lose the same and nothing comes loose; what is smaller than that goes."""
    import ctypes as ct, meshoptimizer as mo; from meshoptimizer.simplifier import lib
    run = lib.meshopt_simplifyWithAttributes; n, vp = ct.c_size_t, ct.c_void_p; run.restype = n; run.argtypes = [vp, vp, n, vp, n, n, vp, n, vp, n, vp, n, ct.c_float, ct.c_uint, vp]; V, A, aw = np.ascontiguousarray(sh.V, 'f4'), np.ascontiguousarray(np.c_[sh.U, sh.N[sh.W]], 'f4'), np.array([.3, .3, .02, .02, .02], 'f4'); of = np.zeros(len(V), int); of[z['F'].ravel()] = np.repeat(z['of'], 3); full = sh.F; out = []
    def less(F, t, how, err): F = np.ascontiguousarray(F.ravel(), 'u4'); d = np.zeros(len(F), 'u4'); k = run(d.ctypes.data, F.ctypes.data, len(F), V.ctypes.data, len(V), 12, A.ctypes.data, 20, aw.ctypes.data, 5, None, max(0, t)*3, err, how, None); return d[:k].copy()
    for l, t in enumerate(targets):
        own = z[f'own{l}'] if l else []; made = z[f'level{l}'] if l else np.zeros((0, 3), int); F = full[~np.isin(of[full[:, 0]], own)]; t -= len(made)
        if len(F) > t:
            lo, hi = 0., .2
            for _ in range(14): m = (lo+hi)/2; d = less(F, 0, 4|8, m); lo, hi = (lo, m) if len(d) <= t*3 else (m, hi)
            d = less(F, 0, 4|8, hi)
            if len(d) > t*3*1.1: d = less(F, t, 32, 1.)
            print(f'   level {l}: {len(d)//3}+{len(made)}, nothing moved more than {hi*100:.2f} % of the height')
        else: d = F.ravel().astype('u4')
        f = np.zeros_like(d); mo.optimize_vertex_cache(f, d, vertex_count=len(V)); out.append(np.r_[f.astype(np.int64), made.ravel().astype(np.int64)])
    return out
def pack(work, out, id, P, light=False):
    """P = the PACK of the recipe: tall (metres), bones (text), near middle far (triangles), size quality (picture), and whatever kit.form() takes.
    light: also <id>_light.pack: the crowd size, a small picture; P['small'] = what is different there (more triangles, say). out: a folder that gets web/sky/assets/beasts/<id>.pack in it"""
    raw = f'{work}/raw'; os.makedirs(raw, exist_ok=True); shutil.copy(f'{work}/body.glb', f'{raw}/{id}_b.glb'); os.environ['EI_RAW'], os.environ['EI_OUT'] = raw, work; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'beasts')); import kit
    from PIL import Image; kit.RAW, kit.OUT, kit.ROOT = raw, work, out; pic = Image.open(f'{work}/paint.png').convert('RGB')
    def plain(sh, light, vivid, lift, size=512, quality=80, paint=None): im = pic.resize((size, size), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=quality, method=6); return b.getvalue(), im
    kit.clean = plain; z = np.load(f'{work}/bare.npz')
    if 'own2' in z and (len(z['own1']) or len(z['own2'])): kit.levels = lambda sh, targets, loose=0, hold=None: levels(sh, targets, z)
    V, F, of = z['V'], z['F'], z['of']; pieces = json.load(open(f'{work}/pieces.json')); own = np.zeros(len(V), int); own[F.ravel()] = np.repeat(of, 3); lo, hi = V.min(0), V.max(0); back = np.array([(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2]); T = Tree(V); at = lambda p: T.query(p)[1]; q = np.load(f'{work}/points.npz')
    P = {'mid': 0, 'soft': 5, 'near': len(F), 'middle': len(F)*45//100, 'far': len(F)*2//10, 'size': 512, 'quality': 82, **P}; stiff = dict(P.pop('stiff', {}) or {}); small = P.pop('small', {}); names = [p['bone'] for p in pieces]
    for b in {n for n in names if n}: stiff[b] = (lambda k: lambda p, c: np.isin(own[at(p)], k))([i for i, n in enumerate(names) if n == b])
    like = P.pop('like', None) or {}                                                                # {'apron': 'skirt'}: what lies on a cloth moves as that cloth does there (names that begin so)
    along = P.pop('along', None) or {}                                                              # {'veil': [('head', .9), ('x_hair1', .7)]}: down this piece the bones take over from each other at these heights
    only = P.pop('only', None) or {}                                                                # {'skirt': ['hips', 'hl', 'hr']}: a hand that hangs beside a skirt has no say in it (bone names that begin so)
    if like or along or only:
        first = kit.weights; group = lambda n: np.isin(own, [i for i, p in enumerate(pieces) if p['name'].startswith(n)])
        def weights(sh, *a):
            J, w, W = first(sh, *a); o = at(sh.P); names = [b[0] for b in kit.read_bones(P['bones'])]
            for n, keep in only.items(): m = group(n)[o]; W[m] *= [any(q.startswith(k) for k in keep) for q in names]; W[m] /= np.maximum(W[m].sum(1, keepdims=True), 1e-9)
            for upper, under in like.items(): u, b = group(upper)[o], group(under)[o]; d, i = Tree(sh.P[b]).query(sh.P[u], k=4); k = 1/(d+.002); W[u] = (W[b][i]*(k/k.sum(1, keepdims=True))[..., None]).sum(1)
            for n, way in along.items(): m = group(n)[o]; y = sh.P[m][:, 1]; ys = [-q[1] for q in way]; W[m] = 0; k = np.stack([np.interp(-y, ys, np.eye(len(way))[i]) for i in range(len(way))], 1); W[np.ix_(np.nonzero(m)[0], [names.index(q[0]) for q in way])] = k
            J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
        kit.weights = weights
    P.update(warp=lambda v: v+back, stiff=stiff, glow=(lambda p, c: q['glow'][at(p)]), shine=(lambda p, c: q['shine'][at(p)])); kit.make(id, None, dict(P))
    if light: kit.make(id+'_light', None, {**P, 'raw': id, 'near': min(1800, P['near']), 'middle': min(1000, P['middle']), 'far': min(800, P['far']), 'size': 256, 'quality': 78, 'loose': .02, **small})
    return f'{out}/web/sky/assets/beasts/{id}.pack'
