"""FORGE for buildings and things that stand still. A figure is one skin; a gate is a few pieces of timber, iron and horn, used many times. So the recipe
makes every piece ONCE (smithy.py, coat.py: fine shape, measuring, paint, one picture for all), and models() puts them together: the same log stands in a
palisade twelve times and costs its paint once. What is different per place (shadow between the pieces, a lighter or darker log) lies in the points.
  in shape(s):   K = Kit(s, NAMES); K.tube(...) K.bar(...) and every s.solid / s.sweep / s.cloth of smithy.py; K.end() after each piece
  in models():   M = Model('gate'); M.put('beam', at, turn, size, ...)      metres, y up, z = the front
  build(recipe)  the one command (see the end of the recipe): shape, paint, put together, light copies, one .pack
The pack is a gzipped GLB as look.js loadPack opens it, and holds every piece ONCE (a mesh per piece) with the picture as a plain part of the file (webp).
A model is a list of placings (scene.userData.model[name].put: piece, turn 9, size 3, place 3, tint 3, fat, flip), a byte of shadow per point and the triangles
of its light copy. echo/peak_gate_models.js puts them together in the game, exactly as put() does here."""
import os, sys, json, gzip, struct, io, subprocess, time, ctypes, numpy as np
from scipy.spatial import cKDTree as Tree
from solid import arr, unit, spin, step
GAP = 1.3                                                                                       # so far apart (z) lie the pieces while they are made

# ------------------------------------------------------------------ in Blender: pieces
class Kit:
    def __init__(s, smith, names): s.s, s.names, s.n = smith, names, 0
    def end(s, name):
        """The piece just made gets its own place on the table."""
        p = s.s.P[-1]; assert p['name'] == name and s.names[s.n] == name, (p['name'], s.names[s.n]); d = arr([0, 0, GAP*s.n]); p['hi'] = (p['hi'][0]+d, p['hi'][1]); p['lo'] = (p['lo'][0]+d, p['lo'][1]); s.n += 1
    def tube(s, name, stuff, f, sides, ys, detail=None, fine=.0055, caps=(1, 1), dense=1.):
        """A skin round the y axis. f(u, y) -> x, z with u 0..1 round; sides: a number, or the list of u where the light copy has its points; ys: its rows."""
        from smithy import normals; U = np.arange(sides)/sides if np.ndim(sides) == 0 else arr(sides); ys = arr(ys)
        def make(u, y):
            n, m = len(y), len(u); a, b = np.meshgrid(u, y); x, z = f(a.ravel(), b.ravel()); V = np.c_[x, b.ravel(), z]; i, j = (q.ravel() for q in np.meshgrid(np.arange(n-1), np.arange(m), indexing='ij')); A, B = i*m+j, i*m+(j+1) % m; F = np.r_[np.c_[A, A+m, B], np.c_[B, A+m, B+m]]; j = np.arange(m); k = (j+1) % m
            if caps[0]: V = np.r_[V, V[:m].mean(0)[None]]; F = np.r_[F, np.c_[np.full(m, len(V)-1), j, k]]
            if caps[1]: V = np.r_[V, V[(n-1)*m:n*m].mean(0)[None]]; F = np.r_[F, np.c_[np.full(m, len(V)-1), (n-1)*m+k, (n-1)*m+j]]
            return s.s.out(V, F)
        lo = make(U, ys); x, z = f(np.linspace(0, 1, 400), np.full(400, ys[len(ys)//2])); round_ = np.hypot(np.diff(x), np.diff(z)).sum(); q = np.r_[U, U[0]+1]; k = max(1, int(round_/fine/len(U))); hu = np.concatenate([a+(b-a)*np.arange(k)/k for a, b in zip(q[:-1], q[1:])]); hy = np.unique(np.concatenate([np.linspace(a, b, max(2, int((b-a)/fine)+1)) for a, b in zip(ys[:-1], ys[1:])]))
        V, F = make(hu % 1, hy)
        if detail is not None: N = normals(V, F); V = V+N*detail(V, N)[:, None]
        s.s.put(name, stuff, (V, F), lo, dense=dense); s.end(name)
    def bar(s, name, stuff, corners, ys, shape=None, **k):
        """A bar along y with this section (x, z), like a beam, a plank or a strap. shape(y) -> (how thick, dx, dz) there."""
        O = arr(corners); n = len(O); Q = np.r_[O, O[:1]]; h = shape or (lambda y: (np.ones(len(y)), 0, 0))
        def f(u, y): t = (u % 1)*n; i = np.clip(t.astype(int), 0, n-1); p = Q[i]+(Q[i+1]-Q[i])*(t-i)[:, None]; q, dx, dz = h(y); return p[:, 0]*q+dx, p[:, 1]*q+dz
        s.tube(name, stuff, f, np.arange(n)/n, ys, **k)

# ------------------------------------------------------------------ putting together
def crease(V, F, deg=40):
    """The direction of the skin at every corner of every triangle: soft where it is round, sharp where it has an edge."""
    _, w = np.unique(np.round(V*2e4).astype(int), axis=0, return_inverse=True); w = w.ravel()[F]; c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); u = unit(c); out = np.zeros((len(F), 3, 3)); at = [[] for _ in range(w.max()+1)]; k = np.cos(np.radians(deg))
    for i, t in enumerate(w):
        for q in t: at[q].append(i)
    for i, t in enumerate(w):
        for j, q in enumerate(t): l = np.array(at[q]); l = l[u[l] @ u[i] > k]; out[i, j] = c[l].sum(0) if len(l) else c[i]
    return unit(out)
class Parts:
    """The painted pieces, each with corners of its own where it has an edge."""
    def __init__(s, work, names, hard):
        z = np.load(f'{work}/bare.npz'); V, U, F, of = z['V'], z['U'], z['F'], z['of']; s.P, s.names = {}, list(names)
        for i, n in enumerate(names):
            f = F[of == i]; v = V-arr([0, 0, GAP*i]); N = crease(v, f, 34 if n in hard else 62); key = np.c_[f.ravel(), np.round(N.reshape(-1, 3)*200).astype(int)]; _, a, b = np.unique(key, axis=0, return_index=True, return_inverse=True); s.P[n] = dict(V=v[f.ravel()[a]], U=U[f.ravel()[a]], N=N.reshape(-1, 3)[a], F=b.reshape(-1, 3))
class Model:
    """One thing of the world. put(): metres. turn: 3x3 (columns = where x, y, z go); size: a number or three; tint: how light (or three numbers); far=False: the light copy goes without it."""
    U = 4.                                                                                      # one unit of a recipe in metres
    def __init__(s, name, parts, light=.35, ground=True, sides=1): s.name, s.parts, s.light, s.ground, s.sides, s.L = name, parts, light, ground, sides, []; s.put_ = []
    def put(s, piece, at=(0, 0, 0), turn=None, size=1., tint=1., far=True, fat=0., flip=False):
        """fat: so much thicker along its own direction; flip: the other side of a thin skin."""
        p = s.parts.P[piece]; k = np.round(np.broadcast_to(arr(size), 3)*s.U, 4); R = np.round(np.eye(3) if turn is None else arr(turn), 4); at, tint = np.round(arr(at), 4), np.round(np.broadcast_to(arr(tint), 3), 3); N = unit((p['N']/k) @ R.T); V = (p['V']*k) @ R.T+at+N*fat; F = p['F'] if np.linalg.det(R)*np.prod(k) > 0 else p['F'][:, ::-1]
        if flip: N, F = -N, F[:, ::-1]
        s.put_.append([s.parts.names.index(piece), *R.ravel().tolist(), *k.tolist(), *at.tolist(), *tint.tolist(), fat, int(flip)]); s.L.append((V, N, p['U'], F, tint, far, piece)); return s
    def done(s):
        n = np.cumsum([0]+[len(l[0]) for l in s.L]); s.V, s.N, s.T = (np.concatenate([l[i] for l in s.L]) for i in range(3)); s.F = np.concatenate([l[3]+k for l, k in zip(s.L, n)]); far = np.concatenate([np.full(len(l[3]), l[5]) for l in s.L]); s.Fl = s.F[far] if s.light >= 1 else fewer(s.V, s.N, s.T, s.F[far], int(len(s.F)*s.light)); return s   # light 1: small and thin things lose their shape in the reducer, so they stay whole
    def shade(s, others=()):
        """How open every point lies, among all pieces of this model (and what else stands there): baked in the points."""
        X, D, A = [], [], []
        for V, F in [(s.V, s.F)]+[(o.V+arr(at), o.F) for o, at in others]:
            a, b, c = (V[F[:, i]] for i in range(3)); n = np.cross(b-a, c-a); ar = np.linalg.norm(n, axis=1)/2; k = np.clip(np.ceil(ar/.012).astype(int), 1, 80); i = np.repeat(np.arange(len(F)), k); r = np.random.default_rng(1).random((len(i), 2)); r = np.where(r.sum(1, keepdims=True) > 1, 1-r, r); X.append(a[i]+(b-a)[i]*r[:, :1]+(c-a)[i]*r[:, 1:]); D.append(unit(n)[i]); A.append((ar/k)[i])
        X, D, A = map(np.concatenate, (X, D, A)); t = Tree(X); o = np.zeros(len(s.V)); Q = s.V+s.N*.03
        for i, l in enumerate(t.query_ball_point(Q, 1.1)):
            if not l: continue
            d = X[l]-Q[i]; r2 = (d*d).sum(1)+1e-4; w = d/np.sqrt(r2)[:, None]; o[i] = (A[l]*np.clip(w @ s.N[i], 0, 1)*np.abs((w*D[l]).sum(1))/(np.pi*r2+A[l])).sum()
        o = np.clip(o, 0, .92)
        if s.ground: o = 1-(1-o)*(1-.45*np.clip(-s.N[:, 1]*.6+.4, 0, 1)*np.exp(-np.clip(s.V[:, 1], 0, 9)/.55))
        s.A = (1-o)**.8; s.A = np.round(s.A*63)/63; return s
def fewer(V, N, U, F, tris):
    from meshoptimizer._loader import lib; p, z, f, u = ctypes.c_void_p, ctypes.c_size_t, ctypes.c_float, ctypes.c_uint; g = lib.meshopt_simplifyWithAttributes; g.restype = z; g.argtypes = [p, p, z, p, z, z, p, z, p, z, p, z, f, u, p]
    P = np.ascontiguousarray(V.astype('f4')); a = np.ascontiguousarray(np.c_[N, U].astype('f4')); w = np.array([.10, .10, .10, .5, .5], 'f4'); i = np.ascontiguousarray(F.ravel().astype('u4')); o = np.zeros_like(i); k = g(o.ctypes.data, i.ctypes.data, len(i), P.ctypes.data, len(P), 12, a.ctypes.data, 20, w.ctypes.data, 5, None, tris*3, 1., 8, None); return o[:k].reshape(-1, 3).astype(int)

# ------------------------------------------------------------------ the pack
def save(models, web, extras, dst):
    B, J = bytearray(), {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [], 'extras': extras}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    def view(b, **k):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **k}); B.extend(b); return len(J['bufferViews'])-1
    def acc(a, ct, ty, norm=False, mm=None):
        a = np.ascontiguousarray(a); q = {'bufferView': view(a.tobytes(), target=34962, byteStride=a.shape[1]*a.itemsize) if ty != 'SCALAR' else view(a.tobytes(), target=34963), 'componentType': ct, 'count': len(a), 'type': ty, **({'normalized': True} if norm else {})}
        if mm is not None: q['min'], q['max'] = mm.min(0).tolist(), mm.max(0).tolist()
        J['accessors'].append(q); return len(J['accessors'])-1
    pad = lambda a, t: np.c_[a, np.zeros((len(a), 1))].astype(t); parts = models[0].parts; used = {l[6] for m in models for l in m.L}; extras['part'], extras['model'] = {}, {}
    for n in parts.names:
        if n not in used: continue
        p = parts.P[n]; V = p['V']; lo, hi = V.min(0), V.max(0); mid = (lo+hi)/2; k = max(float((hi-lo).max()/2/8190), .0002); q = np.round((V-mid)/k).astype(int); extras['part'][n] = [*np.round(mid, 6).tolist(), k]
        at = {'POSITION': acc(pad(q, '<i2'), 5122, 'VEC3', mm=q), 'NORMAL': acc(pad(np.round(p['N']*127), 'i1'), 5120, 'VEC3', True), 'TEXCOORD_0': acc(np.clip(np.round(p['U']*65535), 0, 65535).astype('<u2'), 5123, 'VEC2', True)}
        J['meshes'].append({'name': n, 'primitives': [{'attributes': at, 'indices': acc(p['F'].astype('<u2').ravel(), 5123, 'SCALAR')}]}); J['nodes'].append({'name': n, 'mesh': len(J['meshes'])-1}); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    for m in models: extras['model'][m.name] = {'put': [[parts.names[q[0]], *[round(x, 4) for x in q[1:]]] for q in m.put_], 'shade': view(np.round(m.A*63).astype('u1').tobytes()), 'light': view(m.Fl.astype('<u2').tobytes())}
    extras['picture'] = view(web)
    while len(B) % 4: B.append(0)
    J['buffers'] = [{'byteLength': len(B)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4); raw = struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(B))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(B), 0x004E4942)+bytes(B); g = gzip.compress(raw, 9, mtime=0); os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(g); return len(g)
def build(R, file):
    """--from shape|paint|pack   --fast   --game (into web/sky/assets, else $FORGE_OUT/<id>)"""
    import scipy, PIL; from PIL import Image; HERE = os.path.dirname(os.path.abspath(__file__)); id = os.path.basename(file)[:-3]; A = sys.argv[1:]; start = A[A.index('--from')+1] if '--from' in A else 'shape'; fast = '--fast' in A; work = f"{os.environ.get('FORGE_OUT', '/tmp/forge')}/{id}"; os.makedirs(work, exist_ok=True); t = time.time(); size = R['SIZE']
    libs = os.environ.get('FORGE_LIBS') or ':'.join(dict.fromkeys(os.path.dirname(os.path.dirname(m.__file__)) for m in (scipy, PIL)))
    if start == 'shape': subprocess.run(['nice', '-n', '10', os.environ.get('BLENDER', '/home/user/tools/blender/blender'), '-b', '--factory-startup', '--python-exit-code', '1', '-P', f'{HERE}/build.py', '--', os.path.abspath(file), work, str(size), '6' if fast else '12', str(int(fast))], check=True, env={**os.environ, 'FORGE_LIBS': libs}); print(f'shape: {time.time()-t:.0f} s', flush=True)
    if start != 'pack': from coat import Coat; B = Coat(work, size); B.done(R['paint'](B)); print(f'paint: {time.time()-t:.0f} s', flush=True)
    P = Parts(work, R['NAMES'], R['HARD']); L, extras = R['models'](P); im = Image.open(f'{work}/paint.png').convert('RGB'); b = io.BytesIO(); im.save(b, 'WEBP', quality=R.get('QUALITY', 78), method=6); dst = f'{HERE}/../../../web/sky/assets/peak/{id}.pack' if '--game' in A else f'{work}/{id}.pack'; n = save(L, b.getvalue(), extras, dst)
    print(f'{dst}: {n} bytes, picture {len(b.getvalue())}'); [print(f'  {m.name:16}{len(m.F):6}{len(m.Fl):6} light  {len(m.V):6} points   {np.round(m.V.min(0), 2)} .. {np.round(m.V.max(0), 2)}') for m in L]; print(f'done: {time.time()-t:.0f} s')
