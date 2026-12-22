"""WOK WARS - the chefs. Builds the model, its clothes, its movements and its two pictures.

    python art/wok/chef.py <out.glb> <picture folder> [photo folder]
    python art/wok/pack.py <out.glb> web/wok/assets/chef.pack

The photo folder holds the two CC0 scans the threads and pores come from (see sources-chefs.md);
without it the small repeating picture chef_d.webp is left as it is. Takes about three minutes.

Everything is authored in metres in glTF axes: X = the chef's left, Y = up, Z = the way they face.
The clothes are real cloth: a small cloth solver drapes a jacket, sleeves, trousers and an apron over
the body, and what the coarse model cannot show of the folds goes into a picture (chef_m.webp:
red and green = the slope of the surface, blue = shade in the creases). A second small picture that
repeats (chef_d.webp) holds threads, pores and strands of hair. The movements are worked out here
too: poses solved with two-bone IK, and springs for whatever hangs.
"""
import bpy, gzip, json, math, os, struct, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, '..', '..', 'web', 'wok', 'assets'))
CACHE = os.environ.get('CHEF_CACHE')                                             # a folder that keeps the draped cloth between runs
DRAFT = bool(os.environ.get('CHEF_DRAFT'))
TAU = 2 * math.pi
A = lambda *p: np.array(p, float)
rad = math.radians
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
bump = lambda x, w: np.exp(-(np.asarray(x, float) / w) ** 2)
def unit(v):
    v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1,0,0],[0,c,-s],[0,s,c]], 'y': [[c,0,s],[0,1,0],[-s,0,c]], 'z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def srgb(h):
    c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
MIR = A(-1, 1, 1)

# ------------------------------------------------------------------ rig (rest pose, arms a little down)
SH = A(.133,.803,-.008); AD = unit(A(.74, -.67, .04)); UA, FA, HA = .160, .150, .135
EL = SH + AD * UA; WR = EL + AD * FA; HP = A(.074, .450, 0); KN = A(.080, .248, .012); AN = A(.084, .062, -.020)
ASIDE = unit(np.cross(AD, [0, 0, 1])); AFW = np.cross(ASIDE, AD)                   # across the arm: down-inwards (where the palm looks), and forward
HC = A(0, 1.098, .004)                                                              # middle of the head
BONES = [('hips', None, A(0,.47,0), A(0,.55,0)), ('spine', 'hips', A(0,.55,0), A(0,.67,0)), ('chest', 'spine', A(0,.67,0), A(0,.86,0)),
         ('neck', 'chest', A(0,.862,-.008), A(0,.920,0)), ('head', 'neck', A(0,.926,.002), A(0,1.28,0)), ('hat', 'head', A(0,1.250,0), A(0,1.5,0)), ('tail', 'head', A(0,1.12,-.165), A(0,1.0,-.2)),
         ('scarf_f', 'chest', A(0,.868,.082), A(0,.76,.12)), ('scarf_b', 'chest', A(0,.88,-.075), A(0,.78,-.11)), ('bow', 'hips', A(0,.545,-.115), A(0,.42,-.13))]
for s, m in (('l', A(1,1,1)), ('r', MIR)):
    BONES += [(f'shoulder_{s}', 'chest', A(.035,.832,0)*m, SH*m), (f'upperarm_{s}', f'shoulder_{s}', SH*m, EL*m), (f'forearm_{s}', f'upperarm_{s}', EL*m, WR*m),
              (f'hand_{s}', f'forearm_{s}', WR*m, (WR+AD*.064)*m), (f'fingers_{s}', f'hand_{s}', (WR+AD*.066)*m, (WR+AD*HA)*m),
              (f'thigh_{s}', 'hips', HP*m, KN*m), (f'shin_{s}', f'thigh_{s}', KN*m, AN*m), (f'foot_{s}', f'shin_{s}', AN*m, (AN+A(.004,-.03,.09))*m),
              (f'apron_{s}', 'hips', A(.055,.535,.118)*m, A(.055,.40,.125)*m), (f'flap_{s}', f'apron_{s}', A(.055,.400,.128)*m, A(.055,.27,.13)*m), (f'skirt_{s}', 'hips', HP*m, KN*m)]

# ------------------------------------------------------------------ the picture with slopes and shade: 1024 x 1024, an island for every garment
N0 = 1024
ISL = {'torso': (0, 0, 520, 288), 'sleeve': (528, 0, 208, 176), 'cuff': (528, 184, 208, 48), 'collar': (528, 240, 224, 40), 'leg': (744, 0, 280, 232), 'shoe': (760, 240, 264, 72),
       'apron': (0, 296, 432, 208), 'head': (440, 296, 472, 312), 'toque': (0, 512, 432, 176), 'hair': (0, 696, 512, 200), 'folds': (520, 616, 256, 104), 'straw': (784, 616, 240, 136),
       'knit': (520, 728, 160, 128), 'metal': (688, 760, 160, 128), 'wood': (856, 760, 168, 80), 'fur': (856, 848, 168, 80), 'flat': (920, 320, 104, 288), 'fluff': (0, 904, 512, 112), 'scale': (520, 864, 160, 112), 'bao': (688, 936, 336, 88)}
MAP = np.zeros((N0, N0, 3)); MAP[..., 2] = 1.
def at_uv(isl, s, t):
    x, y, w, h = ISL[isl]; s, t = np.broadcast_arrays(np.asarray(s, float), np.asarray(t, float)); return np.stack([(x + 2.5 + np.clip(s, 0, 1)*(w-5))/N0, (y + 2.5 + np.clip(t, 0, 1)*(h-5))/N0], -1)
def paint(isl, nx, ny, shade):
    """nx, ny: slope to the right and down; the last pixels are repeated round the edge so nothing leaks in."""
    x, y, w, h = ISL[isl]; MAP[y:y+h, x:x+w] = np.stack([nx, ny, shade], -1)
def texels(isl):
    x, y, w, h = ISL[isl]; return np.clip((np.arange(w) - 2)/(w-5), 0, 1), np.clip((np.arange(h) - 2)/(h-5), 0, 1)
def gauss(a, s, wrap=False, axis=None):
    """Blur; axis 1 goes round when wrap."""
    if s < .3: return a
    r = int(3*s)+1; k = np.exp(-.5*(np.arange(-r, r+1)/s)**2); k /= k.sum()
    for ax in ((0, 1) if axis is None else (axis,)):
        q = np.moveaxis(a, ax, 0); q = np.concatenate([q[-r-1:-1], q, q[1:r+1]]) if ax == 1 and wrap and len(q) > r+1 else np.concatenate([np.repeat(q[:1], r, 0), q, np.repeat(q[-1:], r, 0)])
        o = sum(w*q[i:len(q)-2*r+i] for i, w in enumerate(k)); a = np.moveaxis(o, 0, ax)
    return a
def cavity(d, ss=(2., 5., 11.), ks=(260., 120., 60.), wrap=False):
    """How deep a point lies between its neighbours, as shade 0..1. d in metres."""
    o = np.ones_like(d)
    for s, k in zip(ss, ks): o = o*np.clip(1 - k*np.maximum(gauss(d, s, wrap) - d, 0), .45, 1)*np.clip(1 + .35*k*np.maximum(d - gauss(d, s, wrap), 0), 1, 1.12)
    return np.clip(o, .4, 1.1)
def slopes(d, dx, dy):
    gy, gx = np.gradient(d); return -gx/dx, -gy/dy
def normals_of(P, wrap=False):
    du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0)
    if wrap: du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2])/2
    return unit(np.cross(dv, du))                                                 # u to the right, v down: outwards for our surfaces
def cubic(P, H, W, wrap=False):
    """Smooth enlargement of a grid (rows, columns, ...)."""
    def one(q, n, w):
        m = len(q); x = np.linspace(0, m-1, n); i = np.minimum(x.astype(int), m-2); t = (x-i).reshape((-1,) + (1,)*(q.ndim-1))
        g = lambda j: q[j % (m-1)] if w else q[np.clip(j, 0, m-1)]
        a, b, c, d = g(i-1), q[i], q[i+1], g(i+2); return .5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3)
    return np.swapaxes(one(np.swapaxes(one(P, H, False), 0, 1), W, wrap), 0, 1)
def lin(G, r, c):
    """Values of grid G at fractional rows r and columns c (all pairs)."""
    H, W = G.shape[:2]; i = np.minimum((r*(H-1)).astype(int), H-2); j = np.minimum((c*(W-1)).astype(int), W-2); a = (r*(H-1)-i); b = (c*(W-1)-j)
    sh = (1,)*(G.ndim-2); a = a.reshape((-1, 1)+sh); b = b.reshape((1, -1)+sh); g = lambda y, x: G[np.ix_(y, x)]
    return (g(i, j)*(1-a) + g(i+1, j)*a)*(1-b) + (g(i, j+1)*(1-a) + g(i+1, j+1)*a)*b

# ------------------------------------------------------------------ mesh kit
PLAIN, CLOTH, SKIN, HAIR, LEATHER, METAL, COARSE = range(7)                        # what the shader adds: nothing, threads, pores, strands, grain, metal, thick threads
class Part:
    """One piece: points with slope, picture place, tint, gloss, material and bones."""
    def __init__(s, name): s.name = name; s.V, s.N, s.U, s.C, s.G, s.W, s.F, s.M, s.n = [], [], [], [], [], [], [], {}, 0
    def add(s, VF, col=1., w='head', rough=.8, kind=PLAIN, uv=None, N=None, morphs=None, sharp=None):
        V, F = np.asarray(VF[0], float), [f for f in ([i for k, i in enumerate(f) if i != f[k-1]] for f in VF[1]) if len(f) > 2]
        nv = len(V)
        if N is None:
            if sharp:                                                             # hard edges: split points where faces meet at an angle
                V, F, back = split(V, F, sharp); nv = len(V); pick = lambda a: np.asarray(a)[back]
                if uv is not None: uv = pick(uv)
                if not callable(col) and np.ndim(col) == 2: col = pick(col)
                if morphs: morphs = {k: pick(q) for k, q in morphs.items()}
                if isinstance(w, list): w = [w[i] for i in back]
            N = smooth_normals(V, F)
        c = col(V) if callable(col) else col; c = np.asarray(c, float); c = np.full((nv, 3), float(c)) if c.ndim == 0 else np.broadcast_to(c[:, None] if c.ndim == 1 and len(c) == nv and nv != 3 else c, (nv, 3))
        W = [w]*nv if isinstance(w, (str, dict)) else w if isinstance(w, list) else w(V); W = [{x: 1.} if isinstance(x, str) else x for x in W]
        if uv is None: uv = at_uv('flat', *drop(V))
        for k in set(s.M) | set(morphs or {}):
            old = s.M.get(k, np.zeros((s.n, 3))); s.M[k] = np.vstack([old, (np.asarray(morphs[k], float) - V) if morphs and k in morphs else np.zeros((nv, 3))])
        s.V.append(V); s.N.append(np.asarray(N, float)); s.U.append(np.broadcast_to(uv, (nv, 2))); s.C.append(np.array(c)); s.G.append(np.c_[np.broadcast_to(rough, (nv,)), np.broadcast_to(kind, (nv,))]); s.W += W
        for f in F: s.F += [[f[0]+s.n, f[k]+s.n, f[k+1]+s.n] for k in range(1, len(f)-1)]
        s.n += nv; return s
    def done(s):
        s.V, s.N, s.U, s.C, s.G = (np.vstack(q) for q in (s.V, s.N, s.U, s.C, s.G)); s.F = np.array(s.F, int); return s
_drop = [0]
def drop(V):
    """A place for a small thing on the plain island: laid flat along its two longest sides."""
    e = V.max(0) - V.min(0); a, b = np.argsort(-e)[:2]; q = (V[:, [a, b]] - V.min(0)[[a, b]]); q = q/np.maximum(q.max(0), 1e-6); w, h = min(e[a]/.55, 1.), min(e[b]/.20, 1.); _drop[0] += 1; o = (_drop[0]*.61803) % 1
    return (1-h)*o + q[:, 1]*h, (1-w)*((o*7) % 1) + q[:, 0]*w
def smooth_normals(V, F):
    N = np.zeros_like(V); T = np.array([[f[0], f[k], f[k+1]] for f in F for k in range(1, len(f)-1)]); n = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]])
    for k in range(3): np.add.at(N, T[:, k], n)
    q = np.round(V*2e5).astype(np.int64); _, i = np.unique(q, axis=0, return_inverse=True); i = i.ravel(); S = np.zeros((i.max()+1, 3)); np.add.at(S, i, N); return unit(S[i])
def split(V, F, ang):
    N = [unit(sum((np.cross(V[f[k]]-V[f[0]], V[f[k+1]]-V[f[0]]) for k in range(1, len(f)-1)), np.zeros(3))) for f in F]; by = {}; c = math.cos(rad(ang)); out, back, G = [], [], []
    for i, f in enumerate(F):
        for v in f: by.setdefault(v, []).append(i)
    ix = {}
    for v, l in by.items():
        groups = []
        for i in l:
            for g in groups:
                if any(N[i] @ N[j] > c for j in g): g.append(i); break
            else: groups.append([i])
        for g in groups:
            for i in g: ix[i, v] = len(out)
            out.append(V[v] + 0); back.append(v)
    out = np.array(out); out[:] += (np.arange(len(out)) % 7)[:, None]*3e-6         # so that smoothing does not join them again
    return out, [[ix[i, v] for v in f] for i, f in enumerate(F)], back
def outwards(V, F, c=None):
    c = V.mean(0) if c is None else np.asarray(c, float); vol = sum((V[f[0]]-c) @ np.cross(V[f[k]]-c, V[f[k+1]]-c) for f in F for k in range(1, len(f)-1)); return (V, [f[::-1] for f in F]) if vol < 0 else (V, F)
def loft(rings, cap0=True, cap1=True, closed=True):
    rings = [np.asarray(r, float) for r in rings]; n = len(rings[0]); V = np.vstack(rings); F = []
    for j in range(len(rings)-1):
        for i in range(n if closed else n-1):
            k = (i+1) % n; F.append([j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i])
    for on, j in ((cap0, 0), (cap1, len(rings)-1)):
        if on:
            V = np.vstack([V, rings[j].mean(0)]); c = len(V)-1; F += [[c, j*n+(i+1) % n, j*n+i] if j == 0 else [c, j*n+i, j*n+(i+1) % n] for i in range(n)]
    return outwards(V, F)
def ring(c, u, v, ru, rv, n, p=2., ph=0.):
    t = np.arange(n) * TAU / n + ph; q = lambda x: np.sign(x) * np.abs(x) ** (2 / p)
    return np.asarray(c, float) + np.outer(q(np.cos(t)) * ru, u) + np.outer(q(np.sin(t)) * rv, v)
def smooth_path(P, m):
    P = np.asarray(P, float); n = len(P); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); o = []
    for x in np.linspace(0, n-1, m):
        i = min(int(x), n-2); t = x - i; a, b, c, d = Q[i:i+4]; o.append(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array(o)
def tube(P, r, n=6, up=(0, 0, 1), flat=1., cap0=True, cap1=True, p=2., round_=False):
    """Tube along P. r: number or per point; flat: thickness along 'up' relative to the width."""
    P = np.asarray(P, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)).copy(); flat = np.broadcast_to(np.asarray(flat, float), (m,)); T = unit(np.gradient(P, axis=0)); R = []; up = np.broadcast_to(np.asarray(up, float), (m, 3))
    if round_:
        e0, e1 = P[0] - T[0]*r[0]*.5, P[-1] + T[-1]*r[-1]*.5
        P = np.vstack([e0, P, e1]); r = np.r_[r[0]*.55, r, r[-1]*.55]; T = np.vstack([T[0], T, T[-1]]); flat = np.r_[flat[0], flat, flat[-1]]; up = np.vstack([up[0], up, up[-1]])
    for i in range(len(P)):
        v = up[i] - T[i] * (up[i] @ T[i]); v = unit(v if np.linalg.norm(v) > 1e-4 else np.cross(T[i], [1, 0, .1])); u = np.cross(v, T[i]); R.append(ring(P[i], u, v, r[i], r[i]*flat[i], n, p))
    return loft(R, cap0, cap1)
def ball(c, r, nu=8, nv=5, R=None):
    r = np.broadcast_to(np.asarray(r, float), (3,)); V = [[0, 1, 0]]
    for j in range(1, nv):
        a = math.pi * j / nv; V += [[math.sin(a)*math.sin(TAU*i/nu), math.cos(a), math.sin(a)*math.cos(TAU*i/nu)] for i in range(nu)]
    V.append([0, -1, 0]); L = len(V)-1; F = [[0, 1+i, 1+(i+1) % nu] for i in range(nu)]
    for j in range(nv-2): F += [[1+j*nu+i, 1+(j+1)*nu+i, 1+(j+1)*nu+(i+1) % nu, 1+j*nu+(i+1) % nu] for i in range(nu)]
    F += [[L, 1+(nv-2)*nu+(i+1) % nu, 1+(nv-2)*nu+i] for i in range(nu)]
    V = np.array(V) * r; return (V @ R.T if R is not None else V) + np.asarray(c, float), F
def place(VF, R=np.eye(3), t=(0, 0, 0)): return VF[0] @ R.T + np.asarray(t, float), VF[1]
def mirror(VF): return VF[0] * MIR, [f[::-1] for f in VF[1]]

def sheet(P, hi, isl, rows, cols, blur=6., wrap=False, side=1, bake=True, shade=None, extra=None, **k):
    """A garment. hi: its fine surface as a grid of points (rows down, columns to the right as seen from
    outside). The coarse model takes the points at `rows` x `cols` (0..1) of a blurred copy; the rest of
    the folds is baked into the island. side -1 = the mirrored twin (left and right share one island)."""
    s, t = texels(isl); H, W = len(t), len(s); rows, cols = np.asarray(rows, float), np.asarray(cols, float)
    if isinstance(hi, np.ndarray) and hi.shape[:2] != (H, W): hi = cubic(hi, H, W, wrap)
    if extra is not None: hi = hi + normals_of(gauss(hi, 2., wrap), wrap)*extra[..., None]
    lo = gauss(hi, blur, wrap); lo[0], lo[-1] = gauss(hi, blur, wrap, 1)[0], gauss(hi, blur, wrap, 1)[-1]                   # the ends stay where they are
    NL = normals_of(lo, wrap); G, NG = lin(lo, rows, cols), unit(lin(NL, rows, cols))
    if bake:
        r = np.linspace(0, 1, H); c = np.linspace(0, 1, W); ri = np.clip(np.searchsorted(rows, r, 'right')-1, 0, len(rows)-2); ci = np.clip(np.searchsorted(cols, c, 'right')-1, 0, len(cols)-2)
        a = ((r-rows[ri])/(rows[ri+1]-rows[ri]))[:, None, None]; b = ((c-cols[ci])/(cols[ci+1]-cols[ci]))[None, :, None]
        bi = lambda q: (q[ri][:, ci]*(1-a) + q[ri+1][:, ci]*a)*(1-b) + (q[ri][:, ci+1]*(1-a) + q[ri+1][:, ci+1]*a)*b
        n = unit(bi(NG)); du = bi(G); dv = np.gradient(du, axis=0); du = np.gradient(du, axis=1); T = unit(np.cross(n, dv)); B = unit(np.cross(du, n)); T *= np.sign((T*du).sum(-1, keepdims=True)); B *= np.sign((B*dv).sum(-1, keepdims=True))
        h = normals_of(hi, wrap); d = ((hi - gauss(hi, 14., wrap))*n).sum(-1); q = cavity(d, wrap=wrap) if shade is None else shade(d) if callable(shade) else shade
        paint(isl, (h*T).sum(-1), (h*B).sum(-1), q)
    nr, nc = len(rows), len(cols); V = G.reshape(-1, 3); N = NG.reshape(-1, 3); uv = at_uv(isl, *[q.ravel() for q in np.meshgrid(cols, rows)])
    F = [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(nr-1) for i in range(nc-1)]
    if side < 0: V, N, F = V*MIR, N*MIR, [f[::-1] for f in F]
    P.add((V, F), uv=uv, N=N, **k); return V, N

# ------------------------------------------------------------------ the cloth solver: a grid of points held together by its threads
def drape(name, X, rest, pin, collide, g=(0, -1, 0), wrap=False, n=500, bend=.12, shear=.35, g_k=1.6e-5, seed=1):
    """X: start (rows, columns, 3); rest: (length across, length down) per thread; collide(X) keeps it off the body."""
    if CACHE:
        import hashlib; key = os.path.join(CACHE, name + hashlib.md5(b''.join([X.tobytes(), rest[0].tobytes(), rest[1].tobytes(), repr((n, bend, shear, g_k, seed)).encode()])).hexdigest()[:10] + '.npy')
        if os.path.exists(key): return np.load(key)
    r = np.random.default_rng(seed); X = X.copy(); Lu, Lv = rest; keep = pin
    if wrap: X, pin, Lv = X[:, :-1], pin[:, :-1], Lv[:, :-1]                        # the last column is the first one again
    H, W = X.shape[:2]; O = X.copy(); free = (~pin)[..., None].astype(float); G = np.asarray(g, float)*g_k
    nz = gauss(r.normal(size=(H, W, 3)), 2.2); X += nz/np.abs(nz).max()*.004*free
    def link(ia, ib, L, k):
        a, b = X[ia], X[ib]; d = b-a; l = np.linalg.norm(d, axis=-1, keepdims=True); wa, wb = free[ia], free[ib]; w = np.maximum(wa+wb, 1e-9); q = d*((l-L[..., None])/np.maximum(l, 1e-9))*k/w; X[ia] = a + q*wa; X[ib] = b - q*wb
    M = W if wrap else W-1; N = slice(None); Lu2 = Lu + np.roll(Lu, -1, 1) if wrap else Lu[:, :-1]+Lu[:, 1:]; Lv2 = Lv[:-1]+Lv[1:]; Lvn = np.roll(Lv, -1, 1) if wrap else Lv[:, 1:]; Ld = np.sqrt(((Lu[:-1]+Lu[1:])/2)**2 + ((Lv[:, :M]+Lvn[:, :M])/2)**2)
    cols = [np.arange(o, M, 2) for o in (0, 1)]; rows = [np.arange(o, H-1, 2) for o in (0, 1)]; bc = [np.concatenate([np.arange(o, W if wrap else W-2, 4) + e for e in (0, 1)]) for o in (0, 2)]; bc = [q[q < (W if wrap else W-2)] for q in bc]; br = [np.concatenate([np.arange(o, H-2, 4) + e for e in (0, 1)]) for o in (0, 2)]; br = [q[q < H-2] for q in br]
    for it in range(n):
        v = (X-O)*.975; O = X.copy(); X += (v + G)*free
        for _ in range(3):
            for c in cols: link((N, c), (N, (c+1) % W), Lu[:, c], 1.)
            for q in rows: link((q, N), (q+1, N), Lv[q], 1.)
            for q in rows:
                for c in cols: i, d = q[:, None], (c+1) % W; link((i, c), (i+1, d), Ld[i, c], shear*.5); link((i, d), (i+1, c), Ld[i, c], shear*.5)
            for c in bc: link((N, c), (N, (c+2) % W), Lu2[:, c], bend)
            for q in br: link((q, N), (q+2, N), Lv2[q], bend)
        X = np.where(pin[..., None], X, collide(X))
    if wrap: X = np.concatenate([X, X[:, :1]], 1)
    if CACHE: np.save(key, X)
    return X
def threads(X): return np.linalg.norm(np.diff(X, axis=1), axis=-1), np.linalg.norm(np.diff(X, axis=0), axis=-1)
def seam(d, w=.0016, deep=.0012): return -deep*bump(d, w)                          # a groove where two panels meet
def stitch(d, s, w=.0015, step=.0098, high=.0008): return high*bump(d, w)*sm(-.35, .25, np.cos(TAU*s/step)) - high*.5*bump(d, w*2.2)
def hem(d, w=.012, high=.0016): return high*sm(w, w*.72, d)                        # d: how far from the edge

# ------------------------------------------------------------------ the head: soft shapes melted together, and seen from its middle
def ell(p, c, r):
    q = p - A(*c); r = A(*r); a = np.linalg.norm(q/r, axis=-1); b = np.linalg.norm(q/(r*r), axis=-1); return a*(a-1)/np.maximum(b, 1e-6)
def cap_(p, a, b, ra, rb):
    a, b = A(*a), A(*b); t = np.clip(((p-a) @ (b-a))/((b-a) @ (b-a)), 0, 1); return np.linalg.norm(p-a-t[..., None]*(b-a), axis=-1) - mix(ra, rb, t)
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b) - h*h*k/4
def smax(a, b, k): return -smin(-a, -b, k)
EYE = A(.0580, .000, .1010); ER = .0400; TURN = 8                                  # the eyeball (from the middle of the head), its size, and how far it looks outwards
def head_sdf(p, m=None, fine=False):
    x = np.abs(p[..., 0]); q = np.stack([x, p[..., 1], p[..., 2]], -1); up = lambda k: 1. if m == k else 0.
    ha, wo, an, sa = up('happy'), up('wow'), up('angry'), up('sad'); jaw = -.013*wo
    d = ell(q, (0, .040, -.018), (.149, .145, .162))
    d = smin(d, ell(q, (0, -.040, .034), (.122, .108, .108)), .06)
    d = smin(d, ell(q, (0, -.098+jaw, .038), (.090, .058, .086)), .06)
    d = smin(d, ell(q, (.074+.005*ha, -.050+.011*ha-.004*wo, .088+.004*ha), (.046, .042+.003*ha, .044)), .045)       # cheeks
    d = smin(d, ell(q, (0, -.137+jaw, .096), (.034, .022, .030)), .035)                                            # chin
    d = smin(d, ell(q, (.050, .050+.006*wo-.004*an, .108), (.052, .014, .026)), .03)                              # brow
    d = smin(d, ell(q, (0, -.090+jaw*.5, .108), (.046, .028, .033)), .03)                                          # around the mouth
    d = smax(d, -ell(q, (.0590, .001, .172), (.049, .044, .050)), .018)                                            # eye sockets
    d = smin(d, cap_(q, (0, .014, .134), (0, -.032, .154), .0085, .0120), .022)                                    # nose
    d = smin(d, ell(q, (0, -.0380, .1600), (.0195, .0165, .0175)), .014)
    d = smin(d, ell(q, (.0160+.0012*ha, -.0425, .1475), (.0105, .0088, .0125)), .009)
    if fine:                                                                       # only in the picture
        d = smax(d, -ell(q, (.0088, -.0525, .1570), (.0044, .0036, .0075)), .004)                                    # nostrils
        d = smax(d, -cap_(q, (.0240, -.044, .1475), (.0268, -.050, .142), .0018, .0010), .004)                       # wing of the nose
        d = d + .0011*np.exp(-(q[..., 0]/.0045)**2 - ((q[..., 1]+.064)/.010)**2)*sm(.12, .15, q[..., 2])               # groove under the nose
        d = d + .0008*np.exp(-((q[..., 0]-.031-.55*(-.050-q[..., 1]))/.0060)**2 - ((q[..., 1]+.064)/.016)**2)*sm(.08, .12, q[..., 2])   # laugh line
        d = d + .0016*np.exp(-(q[..., 0]/.020)**2 - ((q[..., 1]+.1135)/.006)**2)*sm(.08, .12, q[..., 2])               # under the lip
    return d
def head_r(D, m=None, fine=False, n=34):
    """Distance from the middle to the skin in directions D, felt from outside."""
    t = np.full(D.shape[:-1], .245)
    for _ in range(n): t = t - .85*head_sdf(D*t[..., None], m, fine)
    return t
def head_n(p, m=None, fine=False, e=6e-4):
    g = np.stack([head_sdf(p+A(*(np.eye(3)[k]*e)), m, fine) - head_sdf(p-A(*(np.eye(3)[k]*e)), m, fine) for k in range(3)], -1); return unit(g)
def dirs(az, el): az, el = np.broadcast_arrays(np.asarray(az, float), np.asarray(el, float)); return np.stack([np.sin(az)*np.cos(el), np.sin(el), np.cos(az)*np.cos(el)], -1)
def head_pt(az, el, off=0., morph=None):
    """Point on the head (az 0 = front, + = left; el up; radians), pushed out by off. Hair and hats use the smooth skull."""
    d = dirs(az, el); p = skull(d); n = unit((p - A(0, .03, -.012))/A(.149**2, .152**2, .162**2)); return p + n*np.asarray(off, float)[..., None] + HC
def skull(d):                                                                       # the head without its face: what hair and hats lie on
    d = np.asarray(d, float); t = np.full(d.shape[:-1], .24)
    for _ in range(26):
        q = d*t[..., None]; t = t - .9*smin(smin(ell(q, (0, .040, -.018), (.149, .145, .162)), ell(q, (0, -.040, .030), (.122, .108, .106)), .06), ell(q, (0, -.098, .034), (.090, .058, .084)), .06)
    return d*t[..., None]
def face_z(x, y, m=None):
    """The skin straight behind the point (x, y) of the face, from the middle of the head."""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); z = np.full(x.shape, .23)
    for _ in range(40): z = z - .8*head_sdf(np.stack([x, y, z], -1), m)
    return z
def face(x, y, off=0., m=None):
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); p = np.stack([x, y, face_z(x, y, m)], -1); return p + head_n(p, m)*np.asarray(off, float)[..., None] + HC
FM = ('blink', 'happy', 'wow', 'angry', 'dizzy', 'sad'); HM = ('happy', 'wow', 'angry')

AZ = np.radians([-180, -138, -106, -82, -62, -47, -34, -24, -15.5, -9, -4.2, 0, 4.2, 9, 15.5, 24, 34, 47, 62, 82, 106, 138, 180])
ELS = np.radians([90, 62, 40, 27, 18, 10, 2, -6, -11.5, -15.4, -19, -24, -30, -36.5, -44, -53, -66, -86])
def head_lines(isl):
    """The island gives the face more room than the back of the head."""
    s, t = texels(isl); warp = lambda a, w: np.r_[0, np.cumsum(np.diff(a)*w)]; wa = np.where(np.abs((AZ[1:]+AZ[:-1])/2) < rad(64), 2.0, 1.); we = np.where(np.abs((ELS[1:]+ELS[:-1])/2+rad(12)) < rad(34), 1.9, 1.)
    c, r = warp(AZ, wa), warp(ELS, we); c, r = c/c[-1], r/r[-1]; sp = lambda q, k, v: np.interp(q, k, v); return sp(s, c, AZ), sp(t, r, ELS), c, r
def skin_tint(q):
    """Warmer cheeks, nose, ears and lids: blood under the skin. q from the middle of the head."""
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]; f = sm(.03, .1, z)
    k = .85*np.exp(-((x-.082)/.034)**2 - ((y+.050)/.028)**2)*f + .75*np.exp(-(x/.020)**2 - ((y+.040)/.019)**2)*sm(.13, .155, z) + .35*np.exp(-(x/.03)**2-((y+.138)/.02)**2)*f
    e = .55*np.exp(-((x-.058)/.040)**2 - (y/.033)**2)*f
    return 1 - k[..., None]*A(.02, .20, .20) - e[..., None]*A(.10, .22, .20)
def build_head():
    P = Part('head'); az, el, c, r = head_lines('head'); D = dirs(az[None], el[:, None]); D[0] = [0, 1, 0]
    t = head_r(D, None, True); hi = D*t[..., None]; hi[0] = hi[0].mean(0); base = head_r(D)[..., None]*D
    G = head_r(dirs(AZ[None], ELS[:, None]))[..., None]*dirs(AZ[None], ELS[:, None]); N = head_n(G); G[0] = G[0].mean(0); N[0] = [0, 1, 0]
    H, W = D.shape[:2]; bake_on('head', hi, G, N, c, r, head_n(hi, None, True), t-np.linalg.norm(base, axis=-1))
    nr, nc = len(ELS), len(AZ); V = G.reshape(-1, 3); F = [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(nr-1) for i in range(nc-1)]
    M = {m: (head_r(dirs(AZ[None], ELS[:, None]), m)[..., None]*dirs(AZ[None], ELS[:, None])).reshape(-1, 3)+HC for m in HM}
    P.add((V+HC, F), skin_tint(V), 'head', .50, SKIN, at_uv('head', *[q.ravel() for q in np.meshgrid(c, r)]), N.reshape(-1, 3), M)
    for s in (1, -1):
        V, F, C = ear(); V, F = (V, F) if s > 0 else mirror((V, F)); P.add((V, F), C, 'head', .50, SKIN)
    return P
def bake_on(isl, hi, G, NG, cols, rows, nhi, d, wrap=False):
    """Bake a fine surface against a coarse grid G with slopes NG."""
    H, W = hi.shape[:2]; s, t = texels(isl); ri = np.clip(np.searchsorted(rows, t, 'right')-1, 0, len(rows)-2); ci = np.clip(np.searchsorted(cols, s, 'right')-1, 0, len(cols)-2)
    a = ((t-rows[ri])/(rows[ri+1]-rows[ri]))[:, None, None]; b = ((s-cols[ci])/(cols[ci+1]-cols[ci]))[None, :, None]
    bi = lambda q: (q[ri][:, ci]*(1-a) + q[ri+1][:, ci]*a)*(1-b) + (q[ri][:, ci+1]*(1-a) + q[ri+1][:, ci+1]*a)*b
    n = unit(bi(NG)); g = bi(G); du, dv = np.gradient(g, axis=1), np.gradient(g, axis=0); T = unit(np.cross(n, dv)); B = unit(np.cross(du, n)); T *= np.sign((T*du).sum(-1, keepdims=True)); B *= np.sign((B*dv).sum(-1, keepdims=True))
    paint(isl, np.clip((nhi*T).sum(-1), -.9, .9), np.clip((nhi*B).sum(-1), -.9, .9), np.clip(cavity(d, (1.5, 4.), (220., 90.)), .5, 1))
def ear():
    """A flat shell: raised rim, a second ridge inside, a hollow in front, the lobe below."""
    n = 11; a = np.arange(n)*TAU/n; up, fr = np.sin(a), np.cos(a); prof = ((1.0, -.012), (1.03, .006), (.90, .0110), (.72, .0050), (.42, .0070), (.0, -.001)); V, C = [], []
    for j, (k, h) in enumerate(prof):
        rim = sm(.95, .2, fr)*.75+.25 if j in (1, 2) else 1.; y = up*.0370*k*(1+.06*(up > 0)) - .003; z = (fr*(.0225 - .004*(up < -.3)) - .005*up)*k; hh = h*rim + (.004*np.maximum(-up, 0)*k if j in (3, 4) else 0) - (.006*np.maximum(fr, 0) if j == 4 else 0)
        V.append(np.stack([hh*np.ones(n), y, z], -1)); C.append(np.full(n, (.95, 1, 1, .72, .80, .5)[j]))
    F = [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(5) for i in range(n)]; V, C = np.vstack(V), np.hstack(C)[:, None]*A(1, .84, .82); N = smooth_normals(V, F)
    if N[4*n, 0] < 0: F = [f[::-1] for f in F]
    R = rot('y', 26) @ rot('x', 8) @ rot('z', -6); return V @ R.T + A(.1440, -.012, -.012) + HC, F, C

def build_bao():
    """The mascot: a steamed bun with a face, pleats turning up into a pinched knot, a leaf on top."""
    P = Part('head_bao'); ax = AZ; s, t = texels('head'); el = np.radians([90, 80, 68, 55, 42, 29, 18, 10, 2, -6, -11.5, -15.4, -19, -24, -30, -37, -46, -60, -84]); FT = 11
    def shape(D, m=None, fine=False):
        a, e = np.arctan2(D[..., 0], D[..., 2]), np.arcsin(np.clip(D[..., 1], -1, 1)); up = sm(rad(18), rad(86), e); r = 1/np.linalg.norm(D/A(.170, .150, .164), axis=-1)
        q = r[..., None]*D; r = r*(1 - .06*sm(-.05, -.15, q[..., 1])); q = r[..., None]*D; fold = np.cos(FT*(a + 1.5*up)); k = up*(1-sm(rad(78), rad(90), e)); r = r*(1 + .058*k*np.sign(fold)*np.abs(fold)**.8 + .02*up)
        r = r + .050*sm(rad(60), rad(84), e) - .030*sm(rad(82), rad(90), e); 
        k2 = np.exp(-(q[..., 0]/.112)**4 - ((q[..., 1]+.034)/.092)**4)*sm(.02, .07, q[..., 2]); r = mix(r, head_r(D, m)-.0008, k2)           # the same face as the others, so eyes and mouth fit
        return r, k*(.5-.5*fold)
    d = dirs(ax[None], el[:, None]); r, dk = shape(d); G = r[..., None]*d; G[0] = G[0].mean(0)
    fd = dirs(ax[0] + s[None]*TAU, mix(el[0], el[-1], t)[:, None]); rh, _ = shape(fd); g = rh[..., None]*fd; NN = normals_of(g, True); NN *= np.sign((NN*fd).sum(-1, keepdims=True)); cs, rs = (ax-ax[0])/TAU, (el-el[0])/(el[-1]-el[0]); N = unit(lin(NN, rs, cs)); N = np.where((np.nan_to_num(np.abs(N).sum(-1)) < .5)[..., None], d, np.nan_to_num(N)); N[0] = [0, 1, 0]
    nr, nc = len(el), len(ax); V = G.reshape(-1, 3); F = [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(nr-1) for i in range(nc-1)]
    x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]; bl = .8*np.exp(-((x-.090)/.030)**2 - ((y+.050)/.024)**2)*sm(.04, .1, z); C = (1 - .30*dk.ravel())[:, None]*(1 - bl[:, None]*A(.0, .34, .32))
    P.add((V+HC, F), C, 'head', .62, SKIN, at_uv('bao', *[q.ravel() for q in np.meshgrid(cs, rs)]), N.reshape(-1, 3), {m: (shape(d, m)[0][..., None]*d).reshape(-1, 3)+HC for m in HM})
    h = ISL['bao']; q = np.random.default_rng(3).normal(size=(h[3], h[2])); dm = gauss(q, 1.6, True)*.0009 + gauss(q, 6, True)*.004; paint('bao', *slopes(dm, .0026, .0026), np.clip(cavity(dm, (2., 6.), (200., 60.)), .7, 1))
    top = HC + A(0, .186, 0); P.add(ball(top, (.026, .017, .026), 8, 5), .92, 'head', .62, SKIN)
    g, g2 = srgb('#4d8a34'), srgb('#7fb653'); P.add(tube(smooth_path([top, top+A(.003, .028, 0), top+A(-.003, .050, .003)], 4), [.006, .005, .0045, .004], 5), g, 'hat', .55, LEATHER)
    for s_, L in ((1, .064), (-1, .052)): P.add(tube(smooth_path([top+A(0, .046, 0), top+A(s_*L*.45, .076, .008), top+A(s_*L, .070, .012)], 5), [.004, .017, .022, .017, .002], 6, (0, 1, 0), .26), g2 if s_ > 0 else g, 'hat', .5, LEATHER)
    return P

# ------------------------------------------------------------------ eyes, lids, brows and mouth: places as functions of the expression
def on_eye(s, a, b, r):
    """Point over the eyeball: a = degrees outwards, b = degrees up."""
    a, b = np.radians(np.asarray(a, float) + TURN), np.radians(np.asarray(b, float)); return np.stack([s*(EYE[0] + r*np.sin(a)*np.cos(b)), EYE[1] + r*np.sin(b), EYE[2] + r*np.cos(a)*np.cos(b)], -1) + HC
LA = np.array([-55, -42, -22, 1, 24, 44, 57.])                              # columns over the lid, from the nose outwards
def lids(m, s):
    """Upper and lower rim of the opening (degrees up) in every column."""
    u = (LA-1)/55; c = np.sqrt(np.clip(1-u*u, 0, 1)); up, lo = 34*c**.85 + 3.0*u, -29*c**.95 + 2.0*u
    if m == 'blink': up = lo*.86 + 1.5; lo = lo*.86
    if m == 'happy': lo = lo + 7*c; up = up - 2*c
    if m == 'wow': up = up + 9*c; lo = lo - 4*c
    if m == 'angry': up = up*.74 - 9*c*(.5-.5*u) ; lo = lo + 7*c
    if m == 'sad': up = up*.80 - 7*c*(.5+.5*u) + 2*(1-u)*c; lo = lo + 2*c
    if m == 'dizzy': up = up*(.42 if s > 0 else .80); lo = lo + (6 if s > 0 else 2)*c
    return up, lo
GAZE = {None: (0, 0), 'wow': (0, 3), 'dizzy': (17, 9), 'sad': (0, -9), 'angry': (0, -2)}
def build_eyes():
    P = Part('eyes'); n = 10; a = np.arange(n)*TAU/n; dark, i1, i2, rim, white, wh2 = srgb('#0b0706'), srgb('#7a4a26'), srgb('#4a2712'), srgb('#1c0f0a'), srgb('#f3eee8'), srgb('#cbb9b2')
    for s in (1, -1):
        def disc(m=None, rs=(10.5, 11.8, 21, 29.5, 32.5, 66)):                         # rings round the middle of the iris; the white stays, the iris turns
            gx, gy = GAZE.get(m, (0, 0)); gx = gx*(1 if s > 0 else -1); V = []
            for k, r in enumerate((0,) + rs):
                w = 1 if k < 6 else 0; V.append(on_eye(s, -TURN*.85*w - s*gx*w + r*np.cos(a[:1] if k == 0 else a), gy*w + r*np.sin(a[:1] if k == 0 else a), ER*(1 + .03*sm(32, 0, r))))
            return np.vstack(V)
        F = [[0, 1+i, 1+(i+1) % n] for i in range(n)] + [[1+(j-1)*n+i, 1+j*n+i, 1+j*n+(i+1) % n, 1+(j-1)*n+(i+1) % n] for j in range(1, 6) for i in range(n)]
        top = np.r_[0, np.tile(np.sin(a), 6)][:, None]; C = np.vstack([dark[None]] + [np.tile(c, (n, 1)) for c in (dark, i2, i1, rim, white, wh2)]); C[1:] *= 1 - .42*sm(.1, 1, top[1:]); C[1+n:1+3*n] *= 1 + .9*sm(.2, -1, top[1+n:1+3*n])
        V = disc(); V, F = outwards(V, F, EYE*A(s, 1, 1)+HC); N = unit(V - EYE*A(s, 1, 1) - HC); hide = {'blink': 1}
        P.add((V, F), C, 'head', .06, PLAIN, N=N, morphs={m: disc(m) for m in ('wow', 'dizzy', 'sad', 'angry')})
        for ha, hb, hr in ((-15, 16, 6.2), (10, -13, 2.8)):                              # the light of the sky, on the same side of both eyes
            def shine(m=None):
                gx, gy = GAZE.get(m, (0, 0)); hx = (ha if s > 0 else -ha) - TURN*.85; q = np.arange(6)*TAU/6 if hr > 4 else np.arange(4)*TAU/4; r = ER*1.045 if m != 'blink' else ER*.8; return np.vstack([on_eye(s, hx, hb+gy*.5, r)[None], on_eye(s, hx + hr*np.cos(q), hb + gy*.5 + hr*np.sin(q), r)])
            P.add(outwards(shine(), [[0, 1+i, 1+(i+1) % (6 if hr > 4 else 4)] for i in range(6 if hr > 4 else 4)], EYE*A(s, 1, 1)+HC), srgb('#ffffff'), 'head', .3, PLAIN, morphs={m: shine(m) for m in ('blink', 'dizzy', 'wow', 'sad')})
    return P
def build_lids():
    """Skin that slides over the eyeball, with a dark line of lashes on its edge."""
    P = Part('lids'); nc = len(LA); fm = FM
    for s in (1, -1):
        for hi in (1, 0):
            def at(m=None):
                up, lo = lids(m, s); e = up if hi else lo; rest = lids(None, s)[0 if hi else 1]; c = np.sqrt(np.clip(1-((LA-1)/57)**2, 0, 1)); g = 1 if hi else -1
                fold = (rest + g*(15+9*c)) if m != 'wow' else e + g*(9+7*c); out = [(fold+g*6, ER*1.00), (fold, ER*(1.07 if hi else 1.02)), (mix(fold, e, .6), ER*(1.12 if hi else 1.085)), (e+g*.5, ER*(1.115 if hi else 1.075)), (e-g*.8, ER*1.0)]
                return np.vstack([on_eye(s, LA*(1+.03*(k == 0)), b, r) for k, (b, r) in enumerate(out)])
            V = at(); F = [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(4) for i in range(nc-1)]; V, F = outwards(V, F, EYE*A(s, 1, 1)+HC)
            t = A(.95, .84, .82) if hi else A(1., .93, .91); C = np.vstack([np.tile(q, (nc, 1)) for q in ((t*.92, t*.88, t, A(.80, .55, .50), A(.52, .30, .27)) if hi else (t, t, t, A(.90, .68, .63), A(.62, .40, .37)))]); P.add((V, F), C, 'head', .48, SKIN, morphs={m: at(m) for m in fm})
        def lash(m=None):
            up, lo = lids(m, s); th = np.array([.4, 1.8, 3.0, 3.8, 4.2, 4.0, 1.8]); k = np.linspace(0, 1, nc)
            return np.vstack([on_eye(s, LA, up + th*.9, ER*1.124), on_eye(s, LA + 1.5*k**3, up + th*.35, ER*(1.145+.06*k)), on_eye(s, LA, up-.9, ER*1.108)])
        V = lash(); P.add(outwards(V, [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(2) for i in range(nc-1)], EYE*A(s, 1, 1)+HC), A(.055, .030, .026), 'head', .6, PLAIN, morphs={m: lash(m) for m in fm})
    return P
def build_brows():
    P = Part('brows'); x = np.linspace(0, 1, 5)
    def shape(m, s):
        a, b = .024 + .062*x, .0520 + .0090*np.sin(x*2.6) - .003*x; k = 1.
        if m == 'happy': b = b + .006 + .003*np.sin(x*math.pi)
        if m == 'wow': b = b + .015 + .005*np.sin(x*math.pi)
        if m == 'angry': a = a - .006; b = b - .013 + .013*x; k = 1.12
        if m == 'dizzy': b = b + (.012 - .010*x if s > 0 else -.004 + .008*x)
        if m == 'blink': b = b - .002
        if m == 'sad': b = b + .010 - .016*x
        w = .0075*k*np.array([.70, 1.0, 1.0, .80, .34]); p = face(s*a, b, .0012, m if m in HM else None); up = head_n(p-HC)
        return tube(p, w, 5, up, .50, round_=True)
    for s in (1, -1): V, F = shape(None, s); P.add((V, F), .95, 'head', .7, HAIR, uv=hair_uv(5, 7, .03, 2), morphs={m: shape(m, s)[0] for m in FM})
    return P
def mouth_lines(m):
    """Along the mouth (corner to corner): place across, upper lip line, lower lip line; teeth and tongue as parts of the opening."""
    x = A(-1, -.78, -.48, -.18, 0, .18, .48, .78, 1); c = np.clip(1-np.abs(x)**2.2, 0, 1); w, up, dep, te, to = .0290, .0072*np.abs(x)**2.4, .0*c, .0, .0; y = -.0890
    if m == 'happy': w, up, dep, te, to = .0400, .0135*x**2 + .0010, .0225*c**.7, .40, .36
    if m == 'wow': w, up, dep, te, to = .0165, .0060*(1-x**2) - .002, .0275*np.sqrt(np.clip(1-x**2, 0, 1)), .12, .30; y = -.0920
    if m == 'angry': w, up, dep, te, to = .0270, -.0055*x**2 + .001, .0075*c**.5, .96, .0
    if m == 'sad': w, up = .0215, -.0060*x**2 + .001
    if m == 'dizzy': w, up, dep, te, to = .0255, .0036*np.sin(x*5.2), .0060*c, .0, .7
    return x*w, y + up, y + up - dep, te, to, x, c
def build_lips():
    P = Part('lips'); nc = 9; fm = lambda m: m if m in HM else None
    def strip(m, hi):
        a, u, l, te, to, x, c = mouth_lines(m); e = u if hi else l; g = 1 if hi else -1; th = (.0046 + .0014*np.exp(-((np.abs(x)-.22)/.2)**2) - .0010*np.exp(-(x/.12)**2) if hi else .0066*np.ones(nc))*(c**.6+.10)*(.85 if m in ('happy', 'wow') else 1); o = 1 + .06*(1-c)
        r = [(e + g*th*1.35, .0), (e + g*th*.72, .0024*c**.5+.0004), (e + g*th*.12, .0030*c**.5+.0004), (e - g*.0006, .0004)]
        return np.vstack([face(a*o, b, f, fm(m)) for b, f in r])
    for hi in (1, 0):
        V, F = strip(None, hi), [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(3) for i in range(nc-1)]; V, F = outwards(V, F, HC)
        t = A(.94, .62, .60) if not hi else A(.87, .53, .52); C = np.vstack([np.tile(q, (nc, 1)) for q in (A(.98, .92, .91), t, t*.9, t*.40)]); P.add((V, F), C, 'head', .34, SKIN, morphs={m: strip(m, hi) for m in FM})
    return P
def build_mouth():
    """Behind the lips: the dark, a row of teeth, the tongue."""
    P = Part('mouth'); nc = 9; fm = lambda m: m if m in HM else None; dk, d2, tg, wh = srgb('#2a0a0a'), srgb('#5a1a18'), srgb('#c25a58'), srgb('#f4ece0')
    def rows(m, a0, a1, off, mid=0.):
        a, u, l, te, to, x, c = mouth_lines(m); lo = l - .0010; u = u + .0010; f = {0: u, 1: lo, 't': u - (u-lo)*te, 'g': lo + (u-lo)*to*(1-.4*x**2)}; k = .985; p, q = f[a0], f[a1]
        return np.vstack([face(a*k, p, off, fm(m)), face(a*k, (p+q)/2, off + mid, fm(m)), face(a*k, q, off, fm(m))])
    F = [[j*nc+i, (j+1)*nc+i, (j+1)*nc+i+1, j*nc+i+1] for j in range(2) for i in range(nc-1)]
    hid = -.004; vis = lambda m: m in ('happy', 'wow', 'angry', 'dizzy')
    for a0, a1, col, off, mid in ((0, 1, (dk, d2, dk), .0010, 0), (0, 't', (wh*.62, wh, wh*.95), .0020, .0008), ('g', 1, (tg*.8, tg, tg*.7), .0017, .0012)):
        at = lambda m=None: rows(m, a0, a1, off if vis(m) else hid, mid if vis(m) else 0.); C = np.vstack([np.tile(q, (nc, 1)) for q in col])
        V, Fo = outwards(at('happy'), F, HC); P.add((at(), Fo), C, 'head', .30, PLAIN, N=smooth_normals(V, Fo), morphs={m: at(m) for m in FM})
    return P
def hair_uv(n, m, length, seed=0):
    """A lock of n points round and m rings long on the hair island: strands run along it, no two locks alike."""
    w = .16; o = (seed*.61803) % (1-w); i = np.arange(n+1)[:n]; s = o + w*np.where(i <= n/2, i, n-i)/(n/2); return np.vstack([at_uv('hair', s, np.full(n, k)) for k in np.linspace(.04, .97, m)] + [at_uv('hair', o+w/2, .04)[None], at_uv('hair', o+w/2, .97)[None]])

# ------------------------------------------------------------------ which bone moves what
def chain(x, stops):
    """Weights along a line: stops = [(bone, from, to), ...]; before the first `from` it is all the first bone."""
    x = np.atleast_1d(np.asarray(x, float)); W = np.zeros((len(x), len(stops))); W[:, 0] = 1
    for i, (_, a, b) in enumerate(stops[1:], 1): k = sm(a, b, x); W[:, :i] *= (1-k)[:, None]; W[:, i] = k
    return [{stops[i][0]: w for i, w in enumerate(r) if w > .01} for r in W]
def w_torso(V): return chain(V[:, 1], (('hips', 0, 0), ('spine', .53, .60), ('chest', .64, .74), ('neck', .868, .905)))
def w_arm(s, cuff=0.):
    side = 'l' if s > 0 else 'r'; return lambda V: chain((V*(1 if s > 0 else MIR) - SH) @ AD, (('chest', 0, 0), (f'shoulder_{side}', -.050, -.012), (f'upperarm_{side}', -.026, .036), (f'forearm_{side}', UA-.034+cuff, UA+.026+cuff*.3), (f'hand_{side}', UA+FA-.016, UA+FA+.012)))
def blend(a, b, k): return [{n: w for n in {*p, *q} if (w := p.get(n, 0)*(1-t) + q.get(n, 0)*t) > .01} for p, q, t in zip(a, b, k)]
def w_sleeve(s):
    """The armhole is sewn to the jacket: there it moves as the jacket does, further out as the arm."""
    def f(V):
        y = V[:, 1]; z0 = np.interp(y, TY, TZ); T = torso(y, np.arctan2(V[:, 0], V[:, 2]-z0)); d = np.hypot(V[:, 0], V[:, 2]-z0) - np.hypot(T[:, 0], T[:, 2]-z0); x = (V*(1 if s > 0 else MIR) - SH) @ AD
        return blend(w_skirt(V), w_arm(s)(V), np.maximum(sm(.010, .052, d), sm(.055, .10, x)))
    return f
def w_leg(s):
    side = 'l' if s > 0 else 'r'; return lambda V: chain(-V[:, 1], (('hips', 0, 0), (f'thigh_{side}', -.475, -.395), (f'shin_{side}', -.285, -.212), (f'foot_{side}', -.066, -.044)))
def w_skirt(V):
    o = w_torso(V); k = sm(.475, .395, V[:, 1]); f = sm(-.030, .030, V[:, 0])
    for i in np.nonzero(k > 0)[0]: h = o[i].get('hips', 0); o[i] = {n: v for n, v in {**o[i], 'hips': h*(1-k[i]), 'skirt_l': h*k[i]*f[i], 'skirt_r': h*k[i]*(1-f[i])}.items() if v > .01}
    k = .32*sm(.066, .112, np.abs(V[:, 0]))*sm(.71, .79, V[:, 1])                      # the top corners go up with the shoulders
    return blend(o, [{'shoulder_l' if x > 0 else 'shoulder_r': 1.} for x in V[:, 0]], k)
def lit(bone): return lambda V: [{bone: 1.}]*len(V)

# ------------------------------------------------------------------ the body: only what shows
TY = A(.38, .43, .48, .53, .575, .63, .69, .740, .775, .805, .830, .850, .868, .90)
TA = A(.116, .122, .121, .112, .106, .109, .118, .126, .129, .122, .101, .072, .056, .047)
TB = A(.094, .099, .099, .095, .093, .096, .098, .097, .091, .081, .070, .060, .052, .046)
TZ = A(-.004, -.002, .001, .005, .008, .009, .006, .002, -.003, -.007, -.009, -.009, -.008, -.006)
def torso(y, az, off=0.):
    """Outline of the trunk at height y, seen from its axis."""
    a, b, z = (np.interp(y, TY, q) for q in (TA, TB, TZ)); p = 2.35; r = ((np.abs(np.sin(az))/a)**p + (np.abs(np.cos(az))/b)**p)**(-1/p) + off; return np.stack([r*np.sin(az), y*np.ones_like(r), z + r*np.cos(az)], -1)
def off_trunk(X, off=0., most=None):
    """Push points out of the trunk (and not further than `most` from it: a belt)."""
    y = X[..., 1]; z0 = np.interp(y, TY, TZ); az = np.arctan2(X[..., 0], X[..., 2]-z0); r = np.hypot(X[..., 0], X[..., 2]-z0); T = torso(y, az, 0.); R = np.hypot(T[..., 0], T[..., 2]-z0) + off
    q = np.maximum(r, R); q = q if most is None else np.minimum(q, R + most(y) - off); k = q/np.maximum(r, 1e-6); return np.stack([X[..., 0]*k, y, z0 + (X[..., 2]-z0)*k], -1)
def off_tube(X, a, b, ra, rb):
    d = b-a; t = np.clip(((X-a) @ d)/(d @ d), 0, 1); c = a + t[..., None]*d; v = X-c; l = np.linalg.norm(v, axis=-1); r = mix(ra, rb, t); k = np.maximum(r/np.maximum(l, 1e-6), 1); return c + v*k[..., None]
def arm_ring(x, r, n, squash=1., ph=0., s=1, fwd=0.):
    c = SH + AD*x + AFW*fwd; t = np.arange(n)*TAU/n + ph; return c + np.outer(np.cos(t)*r, -ASIDE) + np.outer(np.sin(t)*r*squash, AFW)
def hand(k=1.17):
    """A palm, four fingers and a thumb, a little curled. Along AD; the palm looks to ASIDE (down and inwards)."""
    o = []; at = lambda d, f, p: WR + (AD*d + AFW*f + ASIDE*p)*k; n = 8
    R = [ring(at(d, f, p), -ASIDE, AFW, h*k, w*k, n, 2.5, math.pi/8) for d, f, p, h, w in ((-.004, 0, 0, .0190, .0205), (.014, .001, .000, .0185, .0270), (.036, .001, .003, .0175, .0325), (.060, -.002, .006, .0110, .0305))]; o.append((*loft(R, False, True), 0))
    for f, L, r, sp, c in ((.0235, .050, .0088, .10, .30), (.0080, .057, .0092, .02, .34), (-.0078, .053, .0088, -.06, .40), (-.0225, .043, .0078, -.15, .48)):
        p = at(.052, f, .004); P = [p]; a = c*.8
        for q in (.50, .50): dirn = unit(AD*math.cos(a) + ASIDE*math.sin(a) + AFW*sp); P.append(P[-1] + dirn*L*q*k); a += c*1.4
        o.append((*tube(P, A(r, r*1.03, r*.78)*k, 5, -ASIDE, .95, False, True), 1))
    P = [at(.010, .018, .004), at(.030, .038, .010), at(.053, .047, .021)]; o.append((*tube(P, A(.0128, .0115, .0082)*k, 5, -ASIDE, .95, False, True), 0))
    return o
def build_body():
    P = Part('body')
    R = [ring((0, y, z), (0, 0, 1), (1, 0, 0), b, a, 10, 2.) for y, a, b, z in ((.850, .064, .058, -.010), (.880, .0560, .0545, -.006), (.925, .0530, .0550, .000), (.955, .046, .048, .006))]
    V, F = loft(R, False, False); P.add((V, F), .93, lambda V: chain(V[:, 1], (('chest', 0, 0), ('neck', .858, .882), ('head', .910, .938))), .55, SKIN)
    for s in (1, -1):
        fx = lambda VF: VF if s > 0 else mirror(VF); side = 'l' if s > 0 else 'r'
        X = (UA+.030, UA+.062, UA+.105, UA+FA-.002); V, F = loft([arm_ring(x, r, 8, k) for x, r, k in zip(X, (.0345, .0350, .0290, .0222), (1, 1.02, 1.05, 1.08))], False, False); P.add(fx((V, F)), 1., w_arm(s), .55, SKIN)
        for V, F, fing in hand():
            tipw = lambda V: 1 - .0*V[:, :1]*A(0, 1, 1); d = (V - WR) @ AD; C = 1 - sm(.09, .135, d)[:, None]*A(.0, .10, .10)*fing - .05*(((V-WR) @ ASIDE) > .012)[:, None]*A(-1, 1, 1)
            P.add(fx((V, F)), C, (lambda V, s=s, side=side: chain((V*(1 if s > 0 else MIR)-WR) @ AD, ((f'forearm_{side}', 0, 0), (f'hand_{side}', -.014, .010)))) if not fing else (lambda V, s=s, side=side: chain((V*(1 if s > 0 else MIR)-WR) @ AD, ((f'hand_{side}', 0, 0), (f'fingers_{side}', .052, .074)))), .52, SKIN)
    return P

# ------------------------------------------------------------------ clothes
BELT = .562                                                                        # height of the apron's band
def grid_col(isl): s, t = texels(isl); return s[None], t[:, None]
def build_jacket():
    P = Part('jacket'); H, W = 44, 89; az = np.linspace(-math.pi, math.pi, W); y = np.r_[np.linspace(.868, .832, 8), np.linspace(.822, .428, H-8)]
    X = torso(y[:, None], az[None], .010); lu, lv = threads(X); yy = (y[:-1]+y[1:])/2; slack = np.interp(y, (.43, .50, BELT, .64, .73, .80, .84), (1.09, 1.11, 1.15, 1.10, 1.03, 1.01, 1.)); lu = lu*slack[:, None]; lv = lv*np.interp(yy, (.43, .54, .60, .72, .81), (1.0, 1.06, 1.16, 1.07, 1.0))[:, None]
    pin = np.zeros((H, W), bool); pin[:7] = True; most = lambda y: .011 + .05*sm(.012, .045, np.abs(y-BELT)); X = X + (X*A(1, 0, 1))*(.13*sm(.52, .44, X[..., 1])*sm(.07, .0, X[..., 2]))[..., None]
    hi = drape('torso', X, (lu, lv), pin, lambda X: off_trunk(X, .008 + .007*sm(.52, .45, X[..., 1])*sm(.07, .0, X[..., 2]), most), wrap=True, n=420, bend=.16)
    s, t = grid_col('torso'); a = -math.pi + s*TAU; big = cubic(hi, *ISL['torso'][:1:-1], True); yb, xb, zb = big[..., 1], big[..., 0], big[..., 2]; front = sm(.02, .05, zb); 
    edge = .050 - .010*sm(.79, .50, yb) + .012*sm(.79, .86, yb); ex = .0034*sm(edge+.0012, edge-.0012, xb)*front*sm(-.075, -.066, xb)     # the left panel lies over the right
    ex = ex + front*(stitch(xb-edge+.006, yb) + seam(xb-edge, .0018, .0012)) + hem(yb-yb[-1:], .016, .0014) + stitch(yb-yb[-1:]-.013, xb+zb)
    back = sm(-.02, -.05, zb); yoke = .780 - .10*np.abs(xb); ex = ex + back*(seam(yb-yoke) + stitch(yb-yoke+.005, xb)) + back*seam(xb, .0016, .0008)*sm(.785, .765, yb) + seam(np.abs(np.abs(a)-1.62)*.11, .0016, .0011)*sm(.785, .765, yb)
    lin_t = np.interp(-A(.868, .848, .822, .775, .715, .655, .605, BELT, .520, .470, .428), -y, np.linspace(0, 1, H)); c = np.linspace(0, 1, 17)
    sheet(P, hi, 'torso', lin_t, c, 5., True, extra=ex, col=1., w=w_skirt, rough=.80, kind=CLOTH)
    # sleeves: a tube of cloth pushed together at the elbow, seam at the back of the arm
    H, W = 40, 41; x = np.linspace(-.044, UA+.052, H); th = np.linspace(-math.pi, math.pi, W); rs = lambda x: np.interp(x, (-.044, -.015, .02, .08, UA-.02, UA+.03, UA+.06), (.034, .0420, .0440, .0455, .0460, .0450, .0430)); rb = lambda x: np.interp(x, (-.044, .0, .08, UA, UA+.06), (.032, .038, .038, .036, .036))
    Tm, Xm = np.meshgrid(th, x); r = rs(Xm)*(1 + .05*np.cos(2*Tm)); X = SH + Xm[..., None]*AD + r[..., None]*(np.cos(Tm)[..., None]*AFW - np.sin(Tm)[..., None]*ASIDE)
    hy, hz = .782 + .040*np.sin(th), -.008 + .045*np.cos(th); hx = np.interp(hy, TY, TA)*np.maximum(1-(np.abs(hz-np.interp(hy, TY, TZ))/np.interp(hy, TY, TB))**2.35, .02)**(1/2.35); hole = np.stack([hx-.004, hy, hz], -1)     # the armhole lies on the jacket
    k = np.clip((x+.044)/.085, 0, 1)[:, None, None]; j = int(np.argmin(np.abs(x-.041))); mid = hole + A(.018, -.002, 0)*(1+.5*np.sin(th))[:, None]; q = (1-k)**2*hole + 2*k*(1-k)*mid + k*k*X[j]; X = np.where(k < 1, q, X)
    lu, lv = threads(X); xx = (x[1:]+x[:-1])/2; lu = lu*np.interp(x, (-.04, .0, .1, .2), (1.0, 1.05, 1.10, 1.08))[:, None]; lv = lv*(np.interp(xx, (-.02, .02, UA-.05, UA, UA+.05), (1.0, 1.04, 1.18, 1.32, 1.22))[:, None])
    def keep(X):
        d = X-SH; k = d @ AD; q = d - k[..., None]*AD; l = np.linalg.norm(q, axis=-1); R = rb(k); m = np.clip(l, R, R*(1.12+.28*sm(.03, .10, k))+.003)/np.maximum(l, 1e-6); return np.where((k < .03)[..., None], X, SH + k[..., None]*AD + q*m[..., None])
    pin = np.zeros((H, W), bool); pin[:3] = True; pin[-2:] = True
    slv = drape('sleeve', X, (lu, lv), pin, keep, wrap=True, n=420, bend=.10, seed=5); s, t = grid_col('sleeve'); at = (np.abs(s-.5)*2); ex = seam((1-at)*.13, .0020, .0014) + stitch((1-at)*.13-.0045, t*.27)
    rr = np.interp(A(-.044, -.018, .012, .055, .096, .130, UA, UA+.052), x, np.linspace(0, 1, H)); cc = np.linspace(0, 1, 10)
    cuffn = 30; q = np.linspace(0, 1, cuffn); ux = UA + np.interp(q, (0, .12, .5, .86, 1), (.026, .030, .052, .072, .060)); ur = np.interp(q, (0, .10, .28, .75, .90, 1), (.0420, .0480, .0495, .0475, .0440, .0350))
    Tm, Q = np.meshgrid(th, q); w = gauss(np.random.default_rng(8).normal(size=Q.shape), 2.4, True); w = w/np.abs(w).max(); r = np.interp(Q, q, ur) + w*.0028*np.sin(Q*math.pi); u = np.interp(Q, q, ux) + .003*np.cos(Tm*2+1); cf = SH + u[..., None]*AD + r[..., None]*(np.cos(Tm)[..., None]*AFW - np.sin(Tm)[..., None]*ASIDE)
    s2, t2 = grid_col('cuff'); exc = -.0016*bump(t2-.42-.05*np.sin(s2*TAU), .035) + stitch((t2-.78)*.06, s2*.29) + -.0010*bump(t2-.60+.04*np.sin(s2*TAU+2), .03)
    for sd in (1, -1):
        sheet(P, slv, 'sleeve', rr, cc, 4., True, sd, sd > 0, lambda d: .45 + .55*cavity(d, wrap=True), extra=ex, col=1., w=w_sleeve(sd), rough=.80, kind=CLOTH)
        sheet(P, cf, 'cuff', (0, .16, .80, 1), cc, 1.5, True, sd, sd > 0, extra=exc, col=lambda V: 1 - .0*V[:, 0], w=w_arm(sd, .012), rough=.80, kind=CLOTH)
    # the stand-up collar, open in front
    s, t = grid_col('collar'); a = mix(-math.pi, math.pi, s); y = .853 + .044*(1-t); gap = 1-sm(.10, .32, np.abs(np.abs(s-.5)*0+np.abs(a))); k = np.stack([np.sin(a)*(.0625 - .003*(1-t)), y - .012*gap*(1-t) - .010*np.cos(a)*.6 , -.006 + np.cos(a)*(.0605 - .002*(1-t))], -1)
    ex = hem((1-t)*0 + t*.043, .006, .0010) + stitch(t*.043-.006, a*.06); sheet(P, k, 'collar', (0, 1), np.linspace(0, 1, 13), 1., True, extra=ex, col=1., w=w_torso, rough=.8, kind=CLOTH)
    V = lin(k, A(0, .6), np.linspace(0, 1, 13)).reshape(-1, 3)*A(.95, 1, .95); P.add((V, [[i, i+1, 13+i+1, 13+i] for i in range(12)]), .62, w_torso, .85, CLOTH, uv=at_uv('collar', .5, .5))
    P.hi = hi; return P
def on_jacket(P, a, y):
    """Point and slope of the jacket at angle a and height y."""
    h = P.hi; H, W = h.shape[:2]; j = (a+math.pi)/TAU*(W-1); c = int(round(j)); r = int(np.argmin(np.abs(h[:, c, 1]-y))); n = normals_of(gauss(h, 1.5, True), True)[r, c]; return h[r, c], n
def build_buttons(J):
    P = Part('buttons')
    for x in (.034, -.034):
        for y in (.786, .730, .674, .618):
            a = math.atan2(x*(1 + .22*sm(.62, .78, y)), .10); p, n = on_jacket(J, a, y); u = unit(np.cross([0, 1, 0], n)); v = np.cross(n, u); p = p + n*.0042
            R = [ring(p + n*h, u, v, r, r, 6) for r, h in ((.0108, -.001), (.0098, .0036))]; P.add(loft(R, False, True), A(.62, .56, .46), 'spine' if y < .66 else 'chest', .28, PLAIN)
    # a towel folded over the band on the right hip
    H, W = 14, 6; q, u = np.meshgrid(np.linspace(0, 1, H), np.linspace(-1, 1, W), indexing='ij'); a = -2.02 + u*.27; y = BELT + .024 - .215*np.maximum(q-.06, 0) - .02*np.cos(u*2)*q; X = off_trunk(torso(np.maximum(y, .43), a, .037 + .014*q + .006*np.cos(u*7+1)*q**.5 - .012*sm(.06, 0, q)), .030); X[..., 1] = y
    stripe = np.where((np.abs(q-.86) < .035) | (np.abs(q-.76) < .02), 1, 0)[..., None]*A(.80, .55, .25)
    r = [0, 1, 4, 8, 10, 11, 12, 13]; F = [[j*W+i, (j+1)*W+i, (j+1)*W+i+1, j*W+i+1] for j in range(len(r)-1) for i in range(W-1)]; V = X[r].reshape(-1, 3); C = ((1 - stripe)*A(.86, .84, .79))[r].reshape(-1, 3); uv = np.stack(np.meshgrid(np.linspace(0, .45, W), q[r, 0]), -1).reshape(-1, 2); uv = at_uv('folds', uv[:, 0], uv[:, 1]); wt = lambda V: [{'hips': 1-k, 'thigh_r': k*.6, 'flap_r': k*.4} for k in .7*sm(.54, .36, V[:, 1])]
    P.add((V, F), C, wt, .85, COARSE, uv=uv); P.add((V*A(1, 1, 1) - normals_of(X[r])[...].reshape(-1, 3)*.0025, [f[::-1] for f in F]), C*.6, wt, .85, COARSE, uv=uv)
    return P
def build_scarf():
    P = Part('scarf'); n = 16; a = np.linspace(0, TAU, n)[:-1]                                                    # a rolled cloth round the neck, thicker in front
    m = 15; path = np.stack([np.sin(a)*(.0705), .882 - .012*np.cos(a), -.004 + np.cos(a)*.0680], -1); up = unit(path - A(0, .875, -.004)); th = .0150 + .0040*np.cos(a)
    T = unit(np.roll(path, -1, 0) - np.roll(path, 1, 0)); R = [ring(path[i], (0, 1, 0), up[i], th[i]*1.25, th[i]*.82, 6, 2.2, .3*math.sin(a[i]*3)) for i in range(m)]
    V = np.vstack(R); F = [[i*6+k, i*6+(k+1) % 6, ((i+1) % m)*6+(k+1) % 6, ((i+1) % m)*6+k] for i in range(m) for k in range(6)]
    N = smooth_normals(V, F); C0 = path[np.repeat(np.arange(m), 6)]; F = [f[::-1] for f in F] if ((V-C0)*N).sum() < 0 else F; ui = np.repeat(np.minimum(np.arange(m), m-np.arange(m)), 6)/(m/2); uk = np.tile(np.abs(np.arange(6)-3)/3, m)
    P.add((V, F), 1., lambda V: [{'neck': .35, 'chest': .65}]*len(V), .82, CLOTH, uv=at_uv('folds', ui, uk))
    k = A(0, .846, .083); P.add(ball(k, (.0195, .0165, .0150), 7, 4), .95, 'chest', .82, CLOTH, uv=at_uv('folds', np.linspace(.1, .5, 23), np.linspace(0, .8, 23)))
    for s, L, tw in ((1, .092, .25), (-1, .078, -.2)):                                      # the two ends
        d = unit(A(s*.36, -1, .16)); p = [k + d*L*q + A(0, 0, .016*math.sin(q*2.6)) for q in np.linspace(.08, 1, 5)]; V, F = tube(p, [.0085, .0170, .0225, .0225, .0060], 6, unit(A(s*tw, .15, 1)), [.75, .45, .30, .20, .20]); P.add((V, F), .97, lambda V: chain(-V[:, 1], (('chest', 0, 0), ('scarf_f', -.840, -.813))), .82, CLOTH, uv=at_uv('folds', np.clip(.5+(V[:, 0]-s*.02)*9, 0, 1), np.clip((.848-V[:, 1])/.10, 0, 1)))
    # the point that hangs down between the shoulder blades
    H, W = 5, 5; q, u = np.meshgrid(np.linspace(0, 1, H), np.linspace(-1, 1, W), indexing='ij'); wd = .078*(1-q)**.85 + .004; y = .872 - .125*q; X = torso(y, math.pi + u*wd/np.interp(y, TY, TA)*.95, .0235 + .006*np.cos(u*5)*(1-q) + .010*(1-q)*np.abs(u) + .0005*q); V = X.reshape(-1, 3)
    F = [[j*W+i, j*W+i+1, (j+1)*W+i+1, (j+1)*W+i] for j in range(H-1) for i in range(W-1)]; F = F if (smooth_normals(V, F)[:, 2] < 0).mean() > .5 else [f[::-1] for f in F]; uv = at_uv('folds', (u.ravel()+1)/2, q.ravel()); w = lambda V: chain(-V[:, 1], (('chest', 0, 0), ('scarf_b', -.855, -.82)))
    P.add((V, F), .98, w, .82, CLOTH, uv=uv); return P
def build_apron():
    P = Part('apron'); H, W = 36, 57; a = np.linspace(-1.92, 1.92, W); y = np.linspace(BELT-.004, .262, H); X = np.array([torso(max(v, .44), a, .022 + .026*sm(BELT, .40, v)) for v in y]); X[..., 1] = y[:, None]
    X[..., 0] *= 1 + .10*sm(.5, .28, y)[:, None]; lu, lv = threads(X); lu = lu*np.interp(y, (.26, .45, .56), (1.10, 1.07, 1.02))[:, None]; lv = lv*1.0; pin = np.zeros((H, W), bool); pin[:2] = True
    def keep(X):
        X = off_trunk(X, .021)
        for s in (1, -1): X = off_tube(X, HP*A(s, 1, 1), KN*A(s, 1, 1), .072, .056); X = off_tube(X, KN*A(s, 1, 1), AN*A(s, 1, 1), .056, .050)
        return X
    hi = drape('apron', X, (lu, lv), pin, keep, n=520, bend=.12, g_k=3.4e-5, seed=2); s, t = grid_col('apron'); w_, h_ = .50, .30; dx = np.minimum(s, 1-s)*w_; dy = (1-t)*h_
    ex = hem(dx, .013, .0014) + hem(dy, .018, .0014) + stitch(dx-.011, t*h_) + stitch(dy-.0155, s*w_)
    bx = np.abs(s-.5)*w_ - .062; by = np.abs(t-.36)*h_ - .046; b = np.maximum(bx, by); ex = ex + .0024*sm(.0016, -.0016, b) + stitch(b+.005, (s*w_)*(by > bx) + (t*h_)*(by <= bx)) + (.0012*sm(.0, -.002, b)*sm(-.034, -.036, (t-.36)*h_)) + stitch((s-.5)*w_-.020, t*h_)*sm(0, -.002, b)      # a pocket with a hem and a pen slot
    rows, cols = A(0, .12, .30, .50, .72, .88, 1), np.r_[0, np.linspace(.09, .91, 10), 1]
    def w(V): 
        k = sm(BELT-.01, .455, V[:, 1]); f = sm(.445, .33, V[:, 1]); l = sm(-.040, .040, V[:, 0]); side = sm(.125, .165, np.abs(V[:, 0])); o = []
        for i in range(len(V)):
            kk, ff, ll, sd = k[i]*(1-.30*side[i]), f[i], l[i], side[i]; o.append({n: v for n, v in (('hips', 1-kk), ('apron_l', kk*(1-ff)*ll), ('apron_r', kk*(1-ff)*(1-ll)), ('flap_l', kk*ff*ll), ('flap_r', kk*ff*(1-ll))) if v > .01})
        return o
    V, N = sheet(P, hi, 'apron', rows, cols, 5., extra=ex, col=1., w=w, rough=.76, kind=CLOTH); nr, nc = len(rows), len(cols); F = [[j*nc+i, j*nc+i+1, (j+1)*nc+i+1, (j+1)*nc+i] for j in range(3, nr-1) for i in range(nc-1)]; P.add((V-N*.0035, F), .55, w, .85, CLOTH, uv=at_uv('apron', .5, .9), N=-N)
    # the band and the bow
    n = 16; an = np.linspace(-math.pi, math.pi, n+1)[:-1]; R = [torso(BELT+dy, an, o) for dy, o in ((-.0185, .017), (-.0150, .0255), (.0150, .0255), (.0185, .017))]; V, F = loft(R, False, False); P.add((V, F), .90, 'hips', .72, CLOTH, uv=at_uv('folds', np.tile(np.abs(np.arange(n)-n/2)/(n/2), 4), np.repeat([.1, .3, .7, .9], n)))
    k = A(0, BELT-.002, -.122); P.add(ball(k, (.0165, .0170, .0125), 6, 4), .92, 'bow', .74, CLOTH, uv=at_uv('folds', np.linspace(.1, .4, 20), np.linspace(0, .8, 20)))
    for s in (1, -1):
        p = smooth_path([k, k+A(s*.030, .017, -.008), k+A(s*.062, .012, -.010), k+A(s*.070, -.010, -.008), k+A(s*.040, -.013, -.004), k+A(s*.004, -.002, .002)], 8); P.add(tube(p, [.006, .0140, .0170, .0175, .0175, .0165, .0110, .005], 5, unit(np.cross(np.gradient(p, axis=0), [0, 0, 1])), .26, False, False), .97, 'bow', .74, CLOTH)
        p = [k + A(s*(.006+.026*q), -.012-(.150 if s > 0 else .128)*q, -.006-.012*math.sin(q*3)) for q in np.linspace(0, 1, 5)]; V, F = tube(p, [.0075, .0120, .0140, .0155, .0150], 4, (s*.2, 0, 1), .22, False); P.add((V, F), .95, 'bow', .74, CLOTH, uv=at_uv('folds', np.clip(.5+(V[:, 0]-s*.02)*14, 0, 1), np.clip((.55-V[:, 1])/.16, 0, 1)))
    return P
def build_pants():
    P = Part('pants'); H, W = 44, 45; y = np.linspace(.470, .046, H); th = np.linspace(-math.pi, math.pi, W)
    cx = np.interp(y, (.05, .062, .245, .45, .5), (AN[0], AN[0], KN[0], .066, .064)); cz = np.interp(y, (.05, .062, .245, .45, .5), (AN[2]+.006, AN[2]+.004, KN[2]-.002, -.002, -.002)); ra = np.interp(y, (.046, .10, .18, .26, .36, .43, .50), (.0530, .0500, .0505, .0535, .0610, .0655, .0650)); rz = np.interp(y, (.046, .10, .18, .26, .36, .43, .50), (.0560, .0520, .0540, .0580, .0700, .0830, .0900))
    X = np.stack([cx[:, None] + np.sin(th)[None]*ra[:, None], np.repeat(y[:, None], W, 1), cz[:, None] + np.cos(th)[None]*rz[:, None]], -1); lu, lv = threads(X); yy = (y[1:]+y[:-1])/2; lu = lu*np.interp(y, (.05, .15, .30, .45), (1.10, 1.10, 1.06, 1.0))[:, None]; lv = lv*np.interp(yy, (.05, .10, .16, .22, .27, .33, .42), (1.32, 1.34, 1.14, 1.16, 1.14, 1.05, 1.0))[:, None]
    def keep(X):
        q = X[..., 1]; x0, z0 = np.interp(q, y[::-1], cx[::-1]), np.interp(q, y[::-1], cz[::-1]); a, b = np.interp(q, y[::-1], ra[::-1]), np.interp(q, y[::-1], rz[::-1]); dx, dz = X[..., 0]-x0, X[..., 2]-z0; l = np.sqrt((dx/a)**2+(dz/b)**2); m = np.clip(l, .80, 1.24)/np.maximum(l, 1e-6)
        return np.stack([np.maximum(x0+dx*m, .0035), q, z0+dz*m], -1)
    pin = np.zeros((H, W), bool); pin[:5] = True; pin[-2:] = True; X = keep(X); hi = drape('leg', X, (lu, lv), pin, keep, wrap=True, n=460, bend=.12, seed=11); s, t = grid_col('leg'); a = np.abs(s-.5)*2
    ex = seam((np.abs(a-.5))*.17, .0018, .0014) + stitch((a-.5)*.17-.005, t*.42) + hem((1-t)*.44, .016, .0012) + stitch((1-t)*.44-.014, s*.34) + .0018*bump((s-.5)*.34, .0045)*sm(.98, .9, t)
    yr = A(.470, .420, .360, .305, .262, .222, .170, .122, .082, .046); rr = np.interp(-yr, -y, np.linspace(0, 1, H)); cc = np.linspace(0, 1, 11)
    for sd in (1, -1): sheet(P, hi, 'leg', rr, cc, 4., True, sd, sd > 0, extra=ex, col=1., w=w_leg(sd), rough=.84, kind=CLOTH)
    R = [torso(y, np.linspace(-math.pi, math.pi, 11)[:-1], o) for y, o in ((.49, -.004), (.440, -.006), (.395, -.050))]; P.add(loft(R, False, True), .8, lambda V: [{'hips': 1.}]*len(V), .84, CLOTH, uv=at_uv('leg', .1, .1)); return P
def build_shoes():
    P = Part('shoes'); n = 73; a = np.linspace(-math.pi, math.pi, n)
    def line(a, w, z0, z1, x0=.086, pw=2.3):
        """Outline of the foot from above: round toe, narrow heel, turned out a little."""
        s, c = np.sin(a), np.cos(a); z = np.where(c > 0, z1*np.abs(c)**(2/pw), z0*np.abs(c)**(2/2.1)); k = sm(z0, z1*.55, z); wd = w*mix(.80, 1.04, k)*(1 - .05*sm(z1*.5, z1, z)); x = wd*np.sign(s)*np.abs(s)**(2/pw); return np.stack([x0 + x + .10*(z)*1. , np.zeros_like(x), z], -1)
    s, t = texels('shoe'); A_ = -math.pi + s*TAU; top, bot = line(A_, .0415, -.060, .030), line(A_, .0445, -.068, .128); top[:, 1] = .078 + .010*np.cos(A_)*-1 - .004; bot[:, 1] = .0215 + .004*sm(.06, .13, bot[:, 2])
    q = t[:, None, None]; h = np.sin(q*math.pi/2)**1.15; v = np.cos(q*math.pi/2)**.82; hi = np.concatenate([bot[None]*h + top[None]*(1-h)], 0); hi[..., 1] = (bot[None, :, 1:2]*(1-v) + top[None, :, 1:2]*v)[..., 0]
    out = bot - A(.086, 0, .03); hi = hi + (unit(out*A(1, 0, 1))[None]*(.0055*np.sin(q*math.pi)**.8)); toe = sm(.035, .12, hi[..., 2]); hi[..., 1] += .010*toe*np.sin(np.clip(t[:, None], 0, 1)*math.pi)
    d = np.linalg.norm(hi[..., [0, 2]] - A(.092, .078), axis=-1); T2 = t[:, None]; ex = seam(hi[..., 2]-.050-.05*np.abs(hi[..., 0]-.092)*2, .0018, .0016)*sm(.0, .03, hi[..., 2]) + stitch(hi[..., 2]-.044-.10*np.abs(hi[..., 0]-.092), hi[..., 0])*sm(0, .03, hi[..., 2]) + hem(T2*.06, .007, .0016) + stitch((1-T2)*.075-.006, s[None]*.40) + seam((1-T2)*.075-.0025, .0016, .0016) - .0011*bump(hi[..., 2]-.030, .003)*sm(.2, .5, T2) - .0009*bump(hi[..., 2]-.018, .003)*sm(.2, .5, T2)
    rows, cols = (0, .28, .56, .82, 1), A(0, .11, .24, .36, .45, .55, .64, .76, .89, 1)
    for sd in (1, -1):
        side = 'l' if sd > 0 else 'r'; w = lambda V, side=side: [{f'foot_{side}': 1.}]*len(V); sheet(P, hi, 'shoe', rows, cols, 1.2, True, sd, sd > 0, extra=ex, col=1., w=w, rough=.42, kind=LEATHER)
        an = np.linspace(-math.pi, math.pi, 15)[:-1]; o = line(an, .0465, -.071, .131); lo_ = line(an, .0445, -.068, .124); lift = lambda q: .006*sm(.075, .13, q[:, 2]); R = []
        for q_, y in ((line(an, .0435, -.067, .126), .0225), (o, .0190), (lo_, .0)): q_ = q_.copy(); q_[:, 1] = y + lift(q_); R.append(q_)
        V, F = loft(R, False, True); V, F = (V, F) if sd > 0 else mirror((V, F)); P.add((V, F), .30, w, .70, LEATHER, sharp=50)
        R = [np.stack([.084 + .036*np.sin(an[::2]), np.full(7, y), -.016 + .040*np.cos(an[::2])], -1) for y in (.060, .074)]; V, F = loft(R, False, True); V, F = (V, F) if sd > 0 else mirror((V, F)); P.add((V, F), .16, w, .8, PLAIN)
    return P

# ------------------------------------------------------------------ hair: a cap of strands with locks laid over it
BAND = (.060, .22)                                                                 # where a hat sits: height above the middle of the head, and how much higher in front
def over(V): return V[..., 1] - HC[1] - BAND[0] - BAND[1]*(V[..., 2]-HC[2])          # above the band of a hat: more than 0
def hairline(az): return np.radians(np.interp(np.abs(np.degrees(az)), [0, 25, 45, 62, 74, 88, 104, 130, 180], [38, 37, 33, 18, -4, 6, -14, -36, -44]))
def cap(P, col, off=.011, line=hairline, nu=18, nv=5, top=math.pi/2, w='head', isl='hair', kind=HAIR, rough=.5, swirl=0.):
    az = np.linspace(-math.pi, math.pi, nu+1); t = np.linspace(0, 1, nv); e = line(az)[None]; el = mix(top, e, t[:, None]**.9); o = off*(1 - .75*sm(.80, 1, t))[:, None] - .006*(t[:, None] == 1)
    V = head_pt(np.repeat(az[None], nv, 0), el, np.repeat(o, nu+1, 1)); V[0] = V[0].mean(0); V = V.reshape(-1, 3); F = [[j*(nu+1)+i, (j+1)*(nu+1)+i, (j+1)*(nu+1)+i+1, j*(nu+1)+i+1] for j in range(nv-1) for i in range(nu)]
    uv = at_uv(isl, np.abs(((np.repeat(az[None], nv, 0)/math.pi*2 + swirl*t[:, None]) % 2) - 1).ravel(), np.repeat(t[:, None], nu+1, 1).ravel()); P.add((V, F), col, w, rough, kind, uv); return P
def lock(P, pts, w, th, m=6, col=1., seed=0, off=.0, wt='head', taper=(.62, 1, 1.05, .95, .62, .04), closed=False, hang=None, dip=.012):
    """A lock over the skull: pts = (degrees round, degrees up, how far out). hang: points in space to go on with."""
    p = np.array(pts, float); Q = head_pt(np.radians(p[:, 0]), np.radians(p[:, 1]), p[:, 2]); nh = len(Q)
    if hang is not None: Q = np.vstack([Q, np.asarray(hang, float)])
    Q = smooth_path(Q, m); T = unit(np.gradient(Q, axis=0)); up = unit((Q-HC-A(0, .03, -.012))/A(.149**2, .152**2, .162**2)); up = unit(up - T*(up*T).sum(-1, keepdims=True)); sd = np.cross(T, up); k = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(taper)), taper)[:, None]
    if closed:
        R = np.stack([Q + sd*w*k, Q + sd*w*.45*k + up*th*k, Q - sd*w*.45*k + up*th*k, Q - sd*w*k, Q - up*th*.5*k], 1); n = 5; ss = A(0, .33, .67, 1, .5)
    else: dp = th*.35 + dip*sm(0, .35, k); R = np.stack([Q - sd*w*k - up*dp, Q - sd*w*.45*k + up*th*k**.5, Q + sd*w*.45*k + up*th*k**.5, Q + sd*w*k - up*dp], 1); n = 4; ss = A(0, .35, .65, 1)
    V = R.reshape(-1, 3); F = [[j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i] for j in range(m-1) for i in range(n if closed else n-1)]; F = [f[::-1] for f in F] if not closed else F
    N = smooth_normals(V, F)
    if (N.reshape(m, n, 3)[:, 1]*up).sum() < 0: F = [f[::-1] for f in F]
    o = (seed*.61803) % .80; uv = at_uv('hair', o + ss[None].repeat(m, 0).ravel()*.17, np.repeat(np.linspace(.03, .97, m), n)); c = np.repeat(np.linspace(.80, 1.04, m), n) * np.tile(A(.80, 1.03, 1.0, .78, .5)[:n], m) * (1 + .10*math.sin(seed*7.3)); P.add((V, F), c*col, wt, .48, HAIR, uv); return P
def under_hat(p):
    """The same hair with a hat on: flat under the band, and nothing where the hat hides it."""
    q = Part(p.name + '_in'); V = p.V.copy(); h = over(V); d = V-HC; e = unit(d); s = skull(e); rs, r = np.linalg.norm(s, axis=1), np.linalg.norm(d, axis=1); most = rs + .013 + np.maximum(-h, 0)*1.5; most = np.where(h > -.012, rs + .009, most); r = np.minimum(r, most); V = HC + e*r[:, None]
    F = np.array([f for f in p.F if h[f].min() < .012]); return some(p, q, V, F)
def under_hood(p):
    """And under a hood that goes all round the face: only what hangs out of it."""
    q = Part(p.name + '_hood'); d = p.V-HC; e = unit(d); el = np.arcsin(np.clip(e[:, 1], -1, 1)); line = hood_line(np.arctan2(e[:, 0], e[:, 2])); rs, l = np.linalg.norm(skull(e), axis=1), np.linalg.norm(d, axis=1); l = np.minimum(l, rs + .006 + np.maximum(line-el, 0)*.30); V = HC + e*l[:, None]
    F = np.array([f for f in p.F if (el-line)[f].min() < -.03]).reshape(-1, 3); return some(p, q, V, F)
def some(p, q, V, F):
    u, ix = np.unique(F.ravel(), return_inverse=True); q.V, q.N, q.U, q.C, q.G = V[u], p.N[u], p.U[u], p.C[u], p.G[u]; q.W = [p.W[i] for i in u]; q.F = ix.reshape(-1, 3); q.n = len(u); q.M = {}; return q
def hood_line(az): return np.radians(np.interp(np.abs(np.degrees(az)), [0, 34, 56, 74, 100, 180], [31, 30, 18, -4, -26, -34]))     # the edge of a hood round the face
def hang(z=0): return lambda V: chain(-V[:, 1], (('head', 0, 0), ('tail', -1.06, -.98)))
def build_hair():
    H = {}
    P = H['short'] = Part('hair_short'); cap(P, .74); r = np.random.default_rng(4)
    for i, (a0, a1) in enumerate(((44, 40), (31, 17), (18, -4), (5, -26), (-9, -46), (-24, -62))): lock(P, [(a0*.55+16, 78, .004), (a0*.95, 57, .040), (a1, 45 - abs(a1)*.10, .036), (a1-13, 31 - abs(a1)*.16, .015)], .033, .017, 6, 1.05, i)      # the front, swept to one side
    for s in (1, -1):
        for i, (a, e, l) in enumerate(((58, 52, 40), (82, 48, 50), (106, 46, 58), (132, 48, 72), (160, 50, 82))): lock(P, [(s*(a-14)+6, e+26, .004), (s*(a-4), e, .026), (s*a, e-l*.55, .020), (s*(a+7), e-l, .006)], .034, .013, 5, 1., 7+i+s*9)
        lock(P, [(s*66, 26, .012), (s*72, 8, .010), (s*74, -12, .003)], .016, .006, 4, .95, 23+s)
        for i, a in enumerate((122, 146, 170)): lock(P, [(s*a, 6, .008), (s*a, -20, .014), (s*(a-3), -44 - 3*i, .003)], .036, .010, 4, .92, 50+i+s*4)      # the nape
    P = H['long'] = Part('hair_long'); cap(P, .74, .014); fall = lambda V: chain(-V[:, 1], (('head', 0, 0), ('tail', -1.04, -.93)))
    q = np.radians(np.linspace(62, 298, 13)); C = np.stack([np.stack([np.sin(q)*a, np.full(13, y), .0 + np.cos(q)*b - z], -1) for y, a, b, z in ((1.10, .146, .150, .012), (1.00, .148, .150, .016), (.905, .132, .142, .020))]).reshape(-1, 3); F = [[j*13+i, (j+1)*13+i, (j+1)*13+i+1, j*13+i+1] for j in range(2) for i in range(12)]      # a curtain behind the locks
    F = F if (smooth_normals(C, F)*(C*A(1, 0, 1))).sum() > 0 else [f[::-1] for f in F]; uv = at_uv('hair', np.tile(np.abs(np.linspace(-1, 1, 13)), 3), np.repeat([.3, .6, .95], 13)); P.add((C, F), .55, fall, .6, HAIR, uv); P.add((C*A(.985, 1, .985), [f[::-1] for f in F]), .28, fall, .8, HAIR, uv)
    for s in (1, -1):
        for i, (a, e, dx, dz, L) in enumerate(((28, 58, .148, .085, .985), (52, 56, .172, .045, .935), (80, 54, .172, -.020, .900), (108, 52, .158, -.080, .880), (136, 52, .118, -.135, .868), (163, 52, .045, -.165, .862))):
            p0 = [(s*(8 if a < 60 else a*.5), 84 if a < 60 else 82, .006), (s*(a*.85), e, .028), (s*(a+10), 18 if a > 40 else 24, .026)]; x, z = s*dx, dz
            lock(P, p0, .040, .017, 7, 1.03 if i % 2 else .94, i+s*6, .0, fall, (.55, 1, 1.05, 1, .92, .72, .05), False, [(x*1.0, 1.075, z*1.0-.012), (x*.98, mix(1.075, L, .6), z*1.02-.016), (x*.86, L, z*1.02-.004)])
    for i, a in enumerate((34, 12, -10, -32)): lock(P, [(a*.4, 80, .006), (a*.8, 58, .034), (a, 42, .030), (a*1.18, 27 - abs(a)*.1, .013)], .034, .013, 5, 1.05, 31+i)
    P = H['bun'] = Part('hair_bun'); cap(P, .80, .011); b = head_pt(math.pi, rad(62), .052)
    for i, a in enumerate((-168, -132, -98, -66, -36, -12, 12, 36, 66, 98, 132, 168)): e = math.degrees(hairline(rad(a))); lock(P, [(a, e+2, .003), (a, e+(70-e)*.42, .013), (a*.92, 68 if abs(a) < 90 else 40, .018), (180 if abs(a) > 90 else a*.8, 84 if abs(a) < 90 else 55, .012)], .040, .010, 5, 1., i, taper=(.8, 1, 1, .75, .4))
    P.add(ball(b, (.054, .046, .050), 9, 6), .86, {'head': .75, 'tail': .25}, .48, HAIR, uv=at_uv('hair', np.linspace(.1, .5, 47), np.linspace(0, 1, 47))); ax = unit(b-HC); u = unit(np.cross(ax, [1, 0, 0])); v = np.cross(ax, u)
    for k in range(3):                                                                # coiled round itself
        t = np.linspace(0, 2.5, 8) + k*TAU/3; p = b + np.outer(np.cos(t), u)*.052 + np.outer(np.sin(t), v)*.052 + np.outer(np.linspace(-.020, .034, 8), ax); V, F = tube(p, [.010, .019, .022, .023, .022, .020, .016, .005], 5, unit(p-b), .7); P.add((V, F), 1.02, {'head': .75, 'tail': .25}, .46, HAIR, uv=at_uv('hair', np.r_[np.tile(A(0, .05, .1, .1, .05), 8), .05, .05]+.2*k, np.r_[np.repeat(np.linspace(0, 1, 8), 5), 0, 1]))
    for s in (1, -1): lock(P, [(s*63, 27, .008), (s*70, 10, .016), (s*73, -8, .014), (s*70, -24, .006)], .010, .005, 5, 1., 40+s)
    P = H['spiky'] = Part('hair_spiky'); cap(P, .72, .012); w_up = lambda V: [{'head': 1-k, 'hat': k} for k in .3*sm(1.24, 1.36, V[:, 1])]
    tf = [(a, 37, d, 17, .056+.010*(i % 2)) for i, (a, d) in enumerate(((-56, -14), (-34, 8), (-13, -12), (8, 10), (29, -8), (50, 14)))] + [(a, 58, d, 16, .066) for a, d in ((-78, -16), (-38, 12), (0, -10), (36, 14), (76, 14))] + [(a, 78, d, 14, .070) for a, d in ((-60, 20), (60, -16), (178, 14))] + [(a, 52, d, -6, .058) for a, d in ((-122, -10), (122, 10), (-160, 9), (158, -9))]
    for i, (a, e, d, up, out) in enumerate(tf): lock(P, [(a, e-6, -.004), (a+d*.2, e+up*.35, .026), (a+d*.6, e+up*.8, out*.72), (a+d, e+up*1.05, out+.012)], .036, .019, 5, 1.05 if i % 2 else .93, i, .0, w_up, (.95, 1, .80, .50, .04), True)
    for s in (1, -1):
        for i, (a, e, l) in enumerate(((62, 40, 30), (86, 40, 40), (110, 38, 54), (138, 38, 70), (166, 36, 76))): lock(P, [(s*(a-8), e+20, .010), (s*(a-2), e, .022), (s*a, e-l*.6, .018), (s*(a+7), e-l, .004)], .034, .012, 4, 1., 30+i+s*7)      # sides and back lie down
    P = H['curly'] = Part('hair_curly'); cap(P, .50, .020, nu=20, nv=6)
    C = [(0, 45, 1.), (36, 44, 1.), (-36, 44, 1.), (68, 30, .95), (-68, 30, .95), (18, 70, 1.05), (-24, 70, 1.05), (74, 60, 1.05), (-78, 60, 1.05), (100, 26, 1.), (-100, 26, 1.), (124, 52, 1.05), (-124, 52, 1.05), (178, 68, 1.05), (180, 36, 1.05), (142, 22, 1.), (-142, 22, 1.), (180, 4, 1.), (112, -4, .9), (-112, -4, .9), (150, -14, .95), (-150, -14, .95), (180, -30, .9), (128, -34, .75), (-128, -34, .75)]
    for i, (a, e, k) in enumerate(C):
        o = unit(head_pt(rad(a), rad(e), 0)-HC); c = head_pt(rad(a), rad(e), .012*k); u = unit(np.cross([0, 1, .02], o)); v = np.cross(o, u); V, F = ball((0, 0, 0), 1, 7, 4); q = np.random.default_rng(i).normal(size=V.shape)*.06; V = V+q; d = V[:, 1]*1.; ph = np.arctan2(V[:, 0], V[:, 2]); V = c + (V[:, :1]*u - V[:, 2:]*v)*.053*k + V[:, 1:2]*o*.036*k
        P.add((V, F), mix(.42, 1.12, sm(-.4, 1.0, d)), 'head', .5, HAIR, uv=at_uv('hair', .5+.45*np.sin(ph*1.5+i), np.clip(.5+.5*np.cos(ph)*(1-np.abs(d)*.6), 0, 1)))
    P = H['tails'] = Part('hair_tails'); cap(P, .76, .012)
    for s in (1, -1):
        for i, (a, e) in enumerate(((14, 36), (40, 34), (62, 18), (92, 2), (125, -20), (160, -28))): lock(P, [(s*max(a*.35, 3) if a < 80 else s*(a+14), 78 if a < 80 else 60, .008), (s*mix(a, 98, .30), mix(e, 40, .55), .018), (s*mix(a, 100, .72), mix(e, 32, .8), .016)], .036, .010, 5, 1., i+s*6, taper=(.7, 1, 1, .9, .55))
        k = head_pt(rad(s*100), rad(30), .022); P.add(ball(k, (.022, .022, .022), 6, 4), srgb('#e0485a') if False else .5, 'head', .6, CLOTH)
        for j, (dx, dz, L) in enumerate(((.050, .010, .215), (.030, -.030, .235))): p = smooth_path([k, k+A(s*(dx+.012), .022, dz*.6), k+A(s*(dx+.030), -.060, dz), k+A(s*(dx+.018), -.140, dz*1.2), k+A(s*(dx-.004), -L, dz*.7)], 7); V, F = tube(p, [.014, .034, .040, .040, .034, .024, .004], 6, (0, 0, 1), .85); P.add((V, F), lambda V: mix(1.05, .85, sm(1.15, .95, V[:, 1])), hang(), .46, HAIR, uv=at_uv('hair', np.r_[np.tile(A(0, .07, .14, .2, .14, .07), 7), .1, .1]+.3*j, np.r_[np.repeat(np.linspace(0, 1, 7), 6), 0, 1]))
    return H
def paint_hair():
    """Strands for the hair island, straw, knit and the rest."""
    r = np.random.default_rng(9); G = lambda isl: (ISL[isl][3], ISL[isl][2])
    H, W = G('hair'); d = np.zeros((H, W))
    for w, k, a in ((1.0, 26., .55), (2.4, 60., .9), (6., 90., 1.5)): n = gauss(gauss(r.normal(size=(H, W)), w, axis=1), k, axis=0); d += a*n/np.abs(n).std()
    d = d/np.abs(d).std(); paint('hair', *(q*.75 for q in slopes(d*.0011, .0014, .0060)), np.clip(.84 + .13*d, .50, 1.05))
    H, W = G('folds'); d = np.zeros((H, W)); y, x = np.mgrid[0:H, 0:W]
    for k in range(9): c, a, w = r.uniform(0, W), r.uniform(-.5, .5), r.uniform(5, 12); d += r.uniform(.4, 1)*np.exp(-((x-c-a*y+6*np.sin(y*.05+k))/w)**2)
    d = d*.0055; paint('folds', *slopes(d, .0015, .0015), np.clip(cavity(d, (3., 8.), (120., 60.)), .6, 1.05))
    H, W = G('straw'); y, x = np.mgrid[0:H, 0:W]; a = np.sin(x*TAU/13)*np.sign(np.sin(y*TAU/17)); d = np.abs(np.sin(y*TAU/17))**.5*(.6+.4*a) + .12*gauss(r.normal(size=(H, W)), .7)*3; paint('straw', *slopes(d*.0022, .0014, .0014), np.clip(.62 + .40*d, .45, 1.08)*(1 + .08*gauss(gauss(r.normal(size=(H, W)), 4., axis=1), .5, axis=0)*2))
    H, W = G('knit'); y, x = np.mgrid[0:H, 0:W]; rib = np.abs(np.sin(x*math.pi/16))**.7; st = .5+.5*np.cos(TAU*(y/9 + np.abs(((x/8) % 2)-1)*.9)); d = rib*.8+rib*st*.35; paint('knit', *slopes(d*.0040, .0015, .0015), np.clip(.42 + .55*d, .4, 1.05))
    H, W = G('metal'); d = np.zeros((H, W)); y, x = np.mgrid[0:H, 0:W]
    for k in range(150): cx, cy, w = r.uniform(0, W), r.uniform(0, H), r.uniform(5, 9); d = np.minimum(d, -.8*np.exp(-((x-cx)**2+(y-cy)**2)/w**2)*r.uniform(.5, 1))
    paint('metal', *slopes(gauss(d, 1.)*.0016, .0014, .0014), np.clip(.98 + .16*gauss(gauss(r.normal(size=(H, W)), 12., axis=1), .6, axis=0)*3 + .10*d, .7, 1.05))
    H, W = G('wood'); y, x = np.mgrid[0:H, 0:W]; g = gauss(gauss(r.normal(size=(H, W)), 14., axis=1), .9, axis=0); g = g/g.std(); d = g*.0004 - .0022*(np.abs((y % 20)-10) > 9); paint('wood', *slopes(d, .0014, .0014), np.clip(.90 + .09*g - .35*(np.abs((y % 20)-10) > 9), .45, 1.08))
    for isl, sx, sy, a in (('fur', 1.1, 6., .0011), ('fluff', 3.5, 3.5, .0050)): H, W = G(isl); g = gauss(gauss(r.normal(size=(H, W)), sx, axis=1), sy, axis=0); g = g/g.std(); paint(isl, *slopes(g*a, .0015, .0030 if isl == 'fur' else .0015), np.clip(.88 + .10*g, .6, 1.06))
    H, W = G('scale'); y, x = np.mgrid[0:H, 0:W]; d = np.zeros((H, W)); s_ = 20
    for row in range(-1, H//14+2):
        for c in range(-1, W//s_+2): cx, cy = c*s_ + (row % 2)*s_/2, row*14; q = np.hypot((x-cx)/(s_*.56), (y-cy)/17.); inn = (q < 1) & (y >= cy-6); d = np.where(inn, 1 - .75*q**2*.6 + .0*row - (y-cy)*-.012, d)
    paint('scale', *slopes(gauss(d, .8)*.0030, .0015, .0015), np.clip(.45 + .60*gauss(d, .8), .4, 1.06))

# ------------------------------------------------------------------ hats: made upright round the band, then tipped back
HA_, HB_ = .1530, .1720                                                             # half width and half depth of the head inside a hat, hair included
def on_hat(VF, tip=0., roll=0., y=0.): return place(VF, rot('z', roll) @ rot('x', -12.4+tip), HC + A(0, BAND[0]+y, 0))
def w_hat(a, b, k=1.): return lambda V: [{'head': 1-q*k, 'hat': q*k} for q in sm(a, b, over(V))]
def turn(isl, prof, n=20, wob=None, reps=1, oval=True, cap1=False, vs=None):
    """A shape turned round the head: prof = (how far out from the band, height). Islands run round it `reps` times (there and back)."""
    a = np.arange(n+1)*TAU/n; V, uv = [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(prof), axis=0), axis=1))]; L = L/L[-1] if vs is None else np.asarray(vs, float)
    for j, (r, y) in enumerate(prof): q = np.ones(n+1) if wob is None else wob(a, j); V.append(np.stack([np.sin(a)*((HA_ if oval else 0)+r)*q, np.full(n+1, y), np.cos(a)*((HB_ if oval else 0)+r)*q], -1)); uv.append(at_uv(isl, np.abs(((a/TAU*reps*2) % 2)-1), np.full(n+1, 1-L[j])))
    V = np.vstack(V); F = [[j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i] for j in range(len(prof)-1) for i in range(n)]
    if cap1: V = np.vstack([V, V[-n-1:-1].mean(0)]); uv.append(at_uv(isl, .5, 0)[None]); c = len(V)-1; F += [[c, (len(prof)-1)*(n+1)+i, (len(prof)-1)*(n+1)+i+1] for i in range(n)]
    return (V, F), np.vstack(uv)
def rows(prof, n, cap1=False): return np.r_[np.repeat(np.arange(len(prof)), n+1), [len(prof)-1]*cap1].astype(int)
def build_hats():
    H = {}; wh = srgb('#fbf8f1')
    P = H['toque'] = Part('hat_toque'); s, t = texels('toque'); n = 24; (hh, ww) = len(t), len(s); a = -math.pi + s*TAU; T_ = 1-t[:, None]                # band below, a soft crown that falls to one side
    prof_t, pr, py = A(0, .03, .24, .28, .33, .45, .58, .69, .77, .88, 1), A(.001, .004, .009, .010, .020, .046, .056, .040, .004, -.070, -.151), A(-.010, -.006, .055, .057, .070, .112, .162, .200, .214, .208, .202)
    r_ = np.interp(T_, prof_t, pr); y_ = np.interp(T_, prof_t, py); r_, y_ = gauss(np.repeat(r_, 5, 1), 4.)[:, 2:3], gauss(np.repeat(y_, 5, 1), 4.)[:, 2:3]; rg = np.random.default_rng(2); ph = gauss(rg.normal(size=(1, ww))*1., 9., True, 1); ph = ph/np.abs(ph).max()*.7
    up = sm(.26, .38, T_)*(1-sm(.74, .95, T_)*.85); pl = np.abs(np.sin(a[None]*7.5 + ph + .5*up*np.sin(a[None]*2)))**.8; nz = gauss(rg.normal(size=(hh, ww)), 9., True); nz = nz/np.abs(nz).max(); rr = r_ + up*(.012*(pl-.5) + .010*nz); X = np.stack([np.sin(a)[None]*np.where(T_ >= 1, 0, np.maximum(HA_+rr, .002)), y_ + .010*nz*up, np.cos(a)[None]*np.where(T_ >= 1, 0, np.maximum(HB_+rr, .002))], -1)
    dr = sm(.06, .20, X[..., 1]); X[..., 0] += .024*dr; X[..., 2] -= .020*dr; X[..., 1] -= .10*sm(.02, .20, X[..., 0])*sm(.10, .20, X[..., 1])*.30
    bd = seam(T_*.28-.074, .0018, .002) + stitch(T_*.28-.066, a[None]*.16) + stitch(T_*.28-.009, a[None]*.16); X = on_hat((X.reshape(-1, 3), []))[0].reshape(X.shape); rw = 1-A(0, .13, .25, .30, .40, .53, .65, .75, .87, 1)[::-1]
    sheet(P, X, 'toque', rw, np.linspace(0, 1, n+1), 3.5, True, shade=lambda d: .5 + .5*cavity(d, wrap=True), extra=bd, col=lambda V: np.outer(np.ones(len(V)), wh), w=w_hat(.05, .20), rough=.80, kind=CLOTH); 
    P = H['bamboo'] = Part('hat_bamboo'); st, s2, s3 = srgb('#dcb267'), srgb('#b98a42'), srgb('#7e5426'); n = 24; prof = ((.106, -.052), (.112, -.047), (.054, .004), (-.010, .064), (-.075, .121), (-.139, .170)); (V, F), uv = turn('straw', prof, n, None, 3, True, True); j = rows(prof, n, True)
    P.add(on_hat((V, F), 6), np.array([s3, s3, st, st, st, s2])[j], 'head', .72, LEATHER, uv); pr2 = ((.0, .006), (.050, -.008), (.106, -.052)); (V, F), uv = turn('straw', pr2, n, None, 3); P.add(on_hat((V, F), 6), s2*.62, 'head', .85, LEATHER, uv)
    for k in range(8): a = TAU*k/8; d = lambda r: A(math.sin(a)*(HA_+r), 0, math.cos(a)*(HB_+r)); P.add(on_hat(tube([d(r)+A(0, y+.002, 0) for r, y in ((.110, -.049), (.053, .006), (-.075, .123), (-.150, .176))], .0036, 3, (0, 1, 0), 1., False, False), 6), s3, 'head', .6, LEATHER)
    P.add(on_hat(ball((0, .178, 0), (.016, .012, .016), 6, 4), 6), srgb('#b8332a'), 'head', .5, CLOTH)
    (V, F), uv = turn('folds', ((.016, .036), (.0215, .041), (.000, .063), (-.010, .063)), 20, None, 2); P.add(on_hat((V, F), 6), srgb('#c2392c'), 'head', .7, CLOTH, uv)
    P = H['steamer'] = Part('hat_steamer'); b1, b2, b3 = srgb('#d9ae66'), srgb('#bb8743'), srgb('#80552a'); n = 18; prof = ((.000, -.008), (.018, -.008), (.018, .012), (.012, .014), (.012, .076), (.018, .078), (.018, .102), (.004, .102), (.002, .060)); (V, F), uv = turn('wood', prof, n, None, 2); P.add(on_hat((V, F)), np.array([b2, b2, b1, b3, b1*.92, b1, b1, b3, b3*.6])[rows(prof, n)], 'head', .62, LEATHER, uv, sharp=40)
    cap(P, srgb('#e9dcc0'), .016, lambda a: np.full_like(a, rad(26)), 14, 4, isl='folds', kind=COARSE, rough=.9)               # the cloth in the basket
    for k in range(4): a = TAU*k/4+.7; c = A(math.sin(a)*(HA_+.0185), .046, math.cos(a)*(HB_+.0185)); P.add(on_hat(place(ball((0, 0, 0), (.015, .057, .005), 5, 4), rot('y', math.degrees(a)), c)), b3, 'head', .6, LEATHER)
    for x, z, r in ((-.068, .068, .070), (.074, .054, .066), (.004, -.066, .076)):                 # three buns peeping out
        V, F = ball((0, 0, 0), 1, 12, 5); a = np.arctan2(V[:, 0], V[:, 2]); u = sm(.1, .95, V[:, 1]); f = 1+.10*u*np.cos(6*(a+u)); V = V*np.c_[f, 1+.20*sm(.9, 1, V[:, 1]), f]*A(1, .82, 1)*r; P.add(on_hat((V + A(x, .104, z), F)), srgb('#fff2de')*np.clip(f, .84, 1)[:, None], w_hat(.05, .2, .4), .6, SKIN)
    P = H['wok'] = Part('hat_wok'); d1, d2 = srgb('#5a6068'), srgb('#a3a8ad'); n = 24; prof = ((-.006, -.004), (.040, -.028), (.047, -.029), (.046, -.021), (.028, .036), (-.010, .094), (-.066, .134), (-.120, .148)); (V, F), uv = turn('metal', prof, n, None, 2, True, True); P.add(on_hat((V, F), 2, 4), np.array([d1*.5, d2, d2, d2, d1, d1, d1*1.1, d1*1.2])[rows(prof, n, True)], 'head', .34, METAL, uv)
    for s in (1, -1): P.add(on_hat(tube(smooth_path([A(s*.184, .012, .045), A(s*.230, .026, .036), A(s*.240, .030, 0), A(s*.230, .026, -.036), A(s*.184, .012, -.045)], 7), .0070, 5, (0, 1, 0)), 2, 4), d2, 'head', .3, METAL)
    P.add(on_hat(tube([A(0, .146, 0), A(0, .164, 0), A(0, .180, 0), A(0, .188, 0)], [.011, .013, .022, .015], 7, (0, 0, 1)), 2, 4), srgb('#7a4122'), 'head', .45, LEATHER)
    P = H['crown'] = Part('hat_crown'); n = 20; gd = srgb('#e8b23c'); cap(P, srgb('#8e1c22'), .017, lambda a: np.full_like(a, rad(24)), 14, 4, isl='folds', kind=COARSE, rough=.95); prof = ((.002, -.010), (.014, -.012), (.018, -.004), (.013, .004), (.011, .030), (.015, .036), (.006, .044), (-.002, .034)); (V, F), uv = turn('metal', prof, n, None, 2); P.add(on_hat((V, F)), gd*np.array([.7, 1, 1, .8, 1, 1.1, 1, .7])[rows(prof, n)][:, None], 'head', .26, METAL, uv)
    ro, rb, cr = srgb('#cf8230'), srgb('#9c5418'), srgb('#efc77e')
    for k in range(8):                                                                # spring rolls, fried unevenly, filling at the open end
        a = TAU*k/8; h = .082 if k % 2 else .112; d = A(math.sin(a)*HA_, 0, math.cos(a)*HB_); b = d*1.0 + A(0, .022, 0); u = unit(A(d[0]*.9, 1, d[2]*.9)); V, F = tube([b, b+u*h*.5, b+u*h*.94, b+u*h, b+u*(h-.007)], [.0250, .0262, .0252, .0205, .0140], 7, unit(d), 1., False); jj = np.r_[np.repeat(np.arange(5), 7), 4]; ii = np.r_[np.tile(np.arange(7), 5), 0]
        C = np.where((((ii+jj*2) % 5) < 2)[:, None], rb, ro); C[jj == 3] = cr; C[jj == 4] = srgb('#6f9a35') if k % 2 else srgb('#c9562f'); P.add(on_hat((V, F)), C, 'head', .45, LEATHER)
        if k % 2 == 0: q = a+.39; P.add(on_hat(ball(A(math.sin(q)*(HA_+.008), .018, math.cos(q)*(HB_+.008)), (.0125, .0125, .0125), 6, 3)), srgb('#c3202a') if k % 4 else srgb('#1f8f6a'), 'head', .08, PLAIN)
    P = H['party'] = Part('hat_party'); n = 18; T = lambda VF: place(VF, rot('z', -13) @ rot('x', -6), HC + A(.034, .176, -.002)); q = np.linspace(0, 1, 8); prof = [(.088, -.012), (.092, -.008)] + [(.090*(1-x)+.003, .200*x-.004) for x in q[:-1]] + [(.003, .196)]; (V, F), uv = turn('folds', prof, n, None, 1, False, True); j = rows(prof, n, True); i = np.r_[np.tile(np.arange(n+1), len(prof)), 0]
    P.add(T((V, F)), np.where((((i+j*2) % 6) < 3)[:, None], srgb('#f3c43c'), srgb('#e4473a')), w_hat(.14, .30, .8), .42, PLAIN, at_uv('flat', .5, .5))
    V, F = ball((0, .200, 0), .030, 9, 6); V = (V-A(0, .2, 0))*(1+.20*np.sin(V[:, 0]*330)*np.sin(V[:, 1]*300+V[:, 2]*280))[:, None]+A(0, .2, 0); P.add(T((V, F)), srgb('#39b3bd'), {'hat': .85, 'head': .15}, .9, COARSE, at_uv('fur', np.linspace(0, 1, len(V)), .5))
    (V, F), uv = turn('fur', ((.082, -.016), (.100, -.014), (.104, -.004), (.090, .006)), 20, lambda t, k: 1+.06*np.cos(10*t)*(k in (1, 2)), 2, False); P.add(T((V, F)), srgb('#39b3bd'), 'head', .9, COARSE, uv)
    def hood(P, col, trim, isl, off=.030):
        """A soft hood that leaves the face free, with a rolled edge."""
        nu, nv = 20, 6; az = np.linspace(-math.pi, math.pi, nu+1); t = np.linspace(0, 1, nv); e = hood_line(az)[None]; el = mix(math.pi/2, e, t[:, None]); o = off*(1 - .55*sm(.86, 1, t))[:, None] + .006*np.sin(az[None]*9)*sm(.2, .6, t)[:, None]*.3; V = head_pt(np.repeat(az[None], nv, 0), el, np.repeat(o, nu+1, 1) if o.shape[1] == 1 else o); V[0] = V[0].mean(0); V = V.reshape(-1, 3); F = [[j*(nu+1)+i, (j+1)*(nu+1)+i, (j+1)*(nu+1)+i+1, j*(nu+1)+i+1] for j in range(nv-1) for i in range(nu)]
        P.add((V, F), col, 'head', .9, COARSE, at_uv(isl, np.abs(((np.repeat(az[None], nv, 0)/math.pi*2) % 2)-1).ravel(), np.repeat(t[:, None], nu+1, 1).ravel())); q = np.arange(18)*TAU/18 - math.pi; C = head_pt(q, hood_line(q), .012); m = 18; Td = unit(np.roll(C, -1, 0)-np.roll(C, 1, 0)); R = [ring(C[i], unit(C[i]-HC), unit(np.cross(unit(C[i]-HC), Td[i])), .0145, .0130, 4) for i in range(m)]
        V = np.vstack(R); F = [[i*4+k, i*4+(k+1) % 4, ((i+1) % m)*4+(k+1) % 4, ((i+1) % m)*4+k] for i in range(m) for k in range(4)]; N = smooth_normals(V, F); F = [f[::-1] for f in F] if ((V-np.repeat(C, 4, 0))*N).sum() < 0 else F; P.add((V, F), trim, 'head', .9, COARSE, at_uv(isl, np.repeat(np.abs(np.arange(m)-m/2)/(m/2), 4), np.tile(np.abs(np.arange(4)-2)/2, m)))
    P = H['panda'] = Part('hat_panda'); bk, wp = srgb('#26262b'), srgb('#f4efe4'); hood(P, wp, bk*1.6, 'fur')
    for s in (1, -1):
        c = head_pt(rad(s*54), rad(56), .040); R = rot('z', -s*32); P.add(ball(c, (.046, .046, .024), 9, 5, R), bk, {'head': .7, 'hat': .3}, .9, COARSE, at_uv('fur', np.linspace(0, 1, 38), .4)); P.add(ball(c+R @ A(0, -.003, .014), (.028, .028, .015), 7, 4, R), srgb('#c98a86'), {'head': .7, 'hat': .3}, .9, COARSE)
        q = head_pt(rad(s*25), rad(46), .031); o = unit(q-HC); M = np.c_[unit(np.cross([0, 1, 0], o)), unit(np.cross(o, np.cross([0, 1, 0], o))), o]; P.add(ball(q, (.024, .031, .008), 8, 4, M @ rot('z', s*28)), bk, 'head', .9, COARSE); P.add(ball(q+o*.008+M @ A(-s*.003, .003, 0), (.0095, .0100, .0060), 7, 4, M), A(.012, .010, .010), 'head', .08, PLAIN); P.add(ball(q+o*.0135+M @ A(.003, .007, 0), (.0030, .0030, .0015), 4, 3, M), .95, 'head', .3, PLAIN)
    o = head_pt(0, rad(37), .035); P.add(ball(o, (.0150, .0100, .0090), 8, 4), bk*.6, 'head', .25, PLAIN)
    P = H['dragon'] = Part('hat_dragon'); red, rd2, gd, tl = srgb('#bf2a22'), srgb('#8d1719'), srgb('#e6ac35'), srgb('#1c8a75'); hood(P, lambda V: mix(red, rd2, sm(.02, -.10, over(V))[:, None]), gd, 'scale')
    sn = head_pt(0, rad(40), .034); P.add(ball(sn, (.060, .025, .040), 10, 5, rot('x', 10)), red*1.12, 'head', .6, COARSE, at_uv('scale', np.linspace(0, .6, 42), np.linspace(0, .9, 42)))
    for s in (1, -1):
        P.add(ball(sn+A(s*.027, .016, .024), (.014, .011, .012), 6, 4), gd, 'head', .5, LEATHER); ey = head_pt(rad(s*28), rad(57), .036); P.add(ball(ey, (.026, .028, .024), 8, 5), srgb('#f6efdd'), 'head', .12, PLAIN); P.add(ball(ey+A(-s*.002, .003, .016), (.0135, .0170, .0125), 7, 4), A(.012, .010, .010), 'head', .08, PLAIN); P.add(ball(ey+A(-s*.006, .012, .028), (.0036, .0036, .0020), 4, 3), .95, 'head', .3, PLAIN); P.add(ball(ey+A(s*.003, .021, .001), (.032, .012, .030), 7, 4, rot('z', s*20)), tl, 'head', .7, COARSE)
        b = head_pt(rad(s*66), rad(60), .022); P.add(tube(smooth_path([b, b+A(s*.030, .038, -.017), b+A(s*.036, .080, -.026), b+A(s*.060, .110, -.017)], 5), [.0165, .0142, .0112, .0078, .002], 6), lambda V: gd*np.interp(V[:, 1]-b[1], [0, .1], [.7, 1.15])[:, None], w_hat(.13, .25, .5), .4, LEATHER)
        m = b+A(s*.034, .060, -.022); P.add(tube(smooth_path([m, m+A(s*.025, .012, -.010), m+A(s*.046, .030, -.015)], 3), [.0085, .0066, .0015], 5), gd, w_hat(.13, .25, .5), .4, LEATHER); e = head_pt(rad(s*92), rad(28), .026); P.add(tube(smooth_path([e, e+A(s*.028, .010, -.014), e+A(s*.056, .0, -.038)], 3), [.015, .025, .003], 5, (0, .5, 1), .4), tl, 'head', .7, COARSE)
        for k in (17, 31): t = head_pt(rad(s*k), rad(30), .026); P.add(tube([t, t+A(0, -.010, .002), t+A(0, -.020, .002)], [.0066, .0050, .0010], 5), srgb('#f6efdd'), 'head', .4, PLAIN)
    for k, el in enumerate((74, 100, 126, 152)): az = 0 if el < 90 else math.pi; e = el if el < 90 else 180-el; c = head_pt(az, rad(e), .024); u = unit(c-HC); P.add(tube(smooth_path([c, c+u*.026+A(0, .003, -.008), c+u*.044+A(0, .006, -.026)], 3), [.026, .021, .002], 5, (1, 0, 0), 1.0), gd if k % 2 else srgb('#e0702a'), {'head': .7, 'hat': .3}, .7, COARSE)
    P = H['beanie'] = Part('hat_beanie'); c1, c2 = srgb('#c9503c'), srgb('#efe0c4'); n = 24; prof = ((.004, .006), (.007, .040), (.003, .075), (-.018, .108), (-.055, .132), (-.105, .146)); (V, F), uv = turn('knit', prof, n, None, 2, True, True); y = V[:, 1]; P.add(on_hat((V, F)), np.where(((y > .05) & (y < .09))[:, None], c2, c1), w_hat(.05, .16, .5), .92, COARSE, uv)
    prof = ((-.004, -.014), (.010, -.018), (.0175, -.008), (.0180, .026), (.0120, .035), (.000, .034)); (V, F), uv = turn('knit', prof, n, None, 3); P.add(on_hat((V, F)), c1*.82, 'head', .92, COARSE, uv); V, F = ball((0, 0, 0), 1, 11, 7); V = V*(1+.13*np.sin(9*V[:, 0]+3*V[:, 1])*np.sin(11*V[:, 2]+7*V[:, 1]))[:, None]*.044; P.add(on_hat((V+A(0, .176, 0), F)), c2, 'hat', .95, COARSE, at_uv('fur', np.linspace(0, 1, len(V)), .5+.5*np.sin(np.arange(len(V)))*.8))
    P = H['flower'] = Part('hat_flower'); fc = head_pt(rad(52), rad(50), .036); o = unit(fc-HC); M = np.c_[unit(np.cross(o, [0, 0, 1])), o, np.cross(unit(np.cross(o, [0, 0, 1])), o)]; T = lambda VF: place(VF, M, fc)                                             # a lotus tucked in the hair above the ear
    (V, F), uv = turn('fluff', ((.0, -.012), (.060, -.012), (.088, -.020), (.090, -.017), (.050, -.006), (.004, -.004)), 16, lambda t, k: 1+.05*np.cos(5*t), 1, False); P.add(T((V, F)), srgb('#4f9440'), 'head', .4, LEATHER, uv)
    def petal(L, w, el, c0, c1):                                                      # a cupped petal with thickness
        G = []
        for q in np.linspace(0, 1, 4): wd = w*math.sin(math.pi*min(q*.86+.08, .985))**.75; cu = rad(el)*(.35+.65*q); y = L*q*math.sin(cu); z = .010 + L*q*math.cos(cu); x = np.array([-1, 0, 1]); G.append(np.c_[x*wd, y + .34*wd*x**2, np.full(3, z)])
        V = np.vstack(G); F = [[j*3+i, (j+1)*3+i, (j+1)*3+i+1, j*3+i+1] for j in range(3) for i in range(2)]; F = F if smooth_normals(V, F)[:, 1].sum() > 0 else [f[::-1] for f in F]; r = np.clip(np.linalg.norm(V, axis=1)/L, 0, 1)[:, None]; C = mix(c0, c1, r**1.6); V = np.vstack([V, V-A(0, .004, 0)]); return V, F + [[k+12 for k in f[::-1]] for f in F], np.vstack([C, C*.8])
    for m, (L, w, el, k) in enumerate(((.082, .027, 22, 7), (.068, .023, 50, 6), (.048, .017, 74, 4))):
        V, F, C = petal(L, w, el, srgb('#fbeef0'), srgb('#e8729a'))
        for i in range(k): P.add(T(place((V, F), rot('y', 360/k*i + m*24), (0, -.004+.002*m, 0))), C, 'head', .45, SKIN, at_uv('fluff', np.linspace(.2, .4, len(V)), np.linspace(.2, .5, len(V))))
    P.add(T(ball((0, .012, 0), (.013, .012, .013), 7, 4)), srgb('#eab735'), 'head', .8, COARSE)
    return H

# ------------------------------------------------------------------ on their backs
def build_backs():
    B = {}; bam, bd, bl = srgb('#cfa055'), srgb('#8a5c2a'), srgb('#e2b973'); G1, G2 = srgb('#3f7f34'), srgb('#79b04c')
    def straps(P, col, y0=.55):                                                       # two bands over the shoulders, close to the jacket
        for s in (1, -1):
            p = [torso(y0-.03, s*2.50, .026), torso(.66, s*2.52, .024), torso(.760, s*2.55, .022), A(s*.088, .845, -.045), A(s*.090, .858, .006), A(s*.090, .838, .052), torso(.745, s*.72, .022), torso(.66, s*.86, .023), torso(y0+.01, s*1.45, .028)]; q = smooth_path(p, 12); V, F = tube(q, .0125, 4, unit(q-A(0, .62, 0)), .36, False, False, 3.2); P.add((V, F), col, w_torso, .55, LEATHER)
    P = Part('back_basket'); B['basket'] = P; straps(P, srgb('#6a3b22')); T = lambda VF: place(VF, rot('x', -17), (0, .584, -.160)); n = 14; prof = ((.074, .0), (.086, .0), (.097, .085), (.110, .168), (.118, .174), (.119, .188), (.107, .190), (.100, .160)); a = np.arange(n+1)*TAU/n
    (V, F), uv = turn('straw', prof, n, None, 2, False, True); V[:, 2] *= .84; P.add(T((V, F)), np.array([bd, bd, bam, bam, bl, bl, bl, srgb('#3a2614')])[rows(prof, n, True)], 'chest', .7, LEATHER, uv); P.add(T(place(ball((0, 0, 0), (.086, .004, .072), 12, 3), t=(0, .001, 0))), bd*.6, 'chest', .8, LEATHER)
    for x, z, tx, h in ((-.040, .012, -.07, .225), (.0, -.034, -.014, .250)):                  # carrots, a leek, bok choy
        a_, b = A(x, .12, z), A(x+tx*.5, h, z-.024); P.add(T(tube([a_, mix(a_, b, .5), b, b+unit(b-a_)*.008], [.018, .025, .026, .014], 6)), srgb('#d9702a'), 'chest', .5, LEATHER)
        for k in (-1, 0, 1): P.add(T(tube(smooth_path([b, b+A(k*.012, .032, -.006), b+A(k*.032, .060, -.014)], 3), [.0055, .0090, .002], 4, (0, 0, 1), .5)), G1, 'chest', .6, LEATHER)
    a_ = A(.056, .11, -.020); P.add(T(tube([a_, a_+A(.008, .08, -.014), a_+A(.016, .140, -.028)], [.0145, .0145, .0165], 6)), srgb('#e9ecd2'), 'chest', .45, LEATHER)
    for k in (-1, 0, 1): P.add(T(tube(smooth_path([a_+A(.014, .132, -.026), a_+A(.022+k*.022, .200, -.042), a_+A(.036+k*.052, .232+.014*(k == 0), -.070)], 4), [.0145, .0185, .0160, .002], 5, (0, 0, 1), .3)), G1*.9, 'chest', .5, LEATHER)
    for k in range(5): q = TAU*k/5; P.add(T(tube(smooth_path([A(.022, .145, .036), A(.022+.022*math.sin(q), .198, .036+.022*math.cos(q)), A(.022+.045*math.sin(q), .238, .036+.040*math.cos(q))], 4), [.010, .014, .024, .004], 5, A(math.sin(q), .2, math.cos(q)), .35)), lambda V: mix(srgb('#eef1dc'), G2, sm(.72, .755, V[:, 1])[:, None]), 'chest', .45, LEATHER)
    P = Part('back_wok'); B['wok'] = P; d1, d2 = srgb('#5a6068'), srgb('#a3a8ad'); T = lambda VF: place(VF, rot('z', 24) @ rot('x', -84), (0, .660, -.128)); n = 24; prof = ((.030, .020), (.115, .008), (.172, -.014), (.184, -.016), (.186, -.008), (.165, .026), (.128, .054), (.080, .074), (.028, .080)); (V, F), uv = turn('metal', prof, n, None, 2, False, True); P.add(T((V, F)), np.array([d1*.6, d1*.7, d2, d2, d2, d1, d1, d1*1.1, d1*1.2])[rows(prof, n, True)], 'chest', .32, METAL, uv)
    P.add(T(tube(smooth_path([A(0, .0, -.170), A(0, .010, -.212), A(0, .024, -.255)], 4), .0092, 6, (0, 1, 0))), d2, 'chest', .3, METAL); P.add(T(tube([A(0, .022, -.246), A(0, .032, -.278), A(0, .044, -.313), A(0, .050, -.330)], [.0135, .0165, .0170, .0125], 7, (0, 1, 0), round_=True)), srgb('#7a4122'), 'chest', .45, LEATHER, sharp=None)
    P.add(T(tube(smooth_path([A(-.042, .0, .166), A(-.036, .014, .212), A(.036, .014, .212), A(.042, .0, .166)], 7), .0078, 5, (0, 1, 0))), d2, 'chest', .3, METAL); straps(P, srgb('#6a3b22'))
    P = Part('back_cookie'); B['cookie'] = P; k1, k2 = srgb('#dfa04a'), srgb('#a9631f'); straps(P, srgb('#a62e28'))
    for s in (1, -1):                                                                 # a wing: a big folded cookie above a small one
        for L, up, x0, y, z in ((.290, 14, .020, .725, -.158), (.190, -34, .028, .660, -.146)):
            m, q = 9, 8; Gd = []
            for a in np.linspace(-1, 1, m): r = (1-abs(a)**3)**.55; f = math.exp(-(a/.17)**2); Gd.append(ring(A(a*.50, .34*(1-a*a) - .10*f, .0), (0, 1, 0), (0, 0, 1), (.205*r+.02)*(1-.42*f), (.20*r+.02)*(1-.36*f), q, 2.2))
            V, F = loft(Gd); y0 = V[:, 1].copy(); V = V*L; V[:, 0] += L*.52; V = V @ (rot('y', 20) @ rot('z', up)).T; V = V*A(s, 1, 1) + A(s*x0, y, z); P.add((V, F if s > 0 else [f[::-1] for f in F]), mix(k1, k2, np.maximum(sm(.16, -.06, y0), .8*np.exp(-(np.r_[np.repeat(np.linspace(-1, 1, m), q), 1, 1]/.12)**2))[:, None]), 'chest', .5, LEATHER, at_uv('fluff', np.clip(.5+y0, 0, 1), np.linspace(0, 1, len(V))))
        b = A(s*.262, .785, -.165); P.add(tube(smooth_path([b, b+A(s*.036, .010, -.014), b+A(s*.078, -.014, -.028), b+A(s*.112, .008, -.032)], 6), .017, 4, (0, 0, 1), .14), srgb('#f4eee0'), 'chest', .8, PLAIN)
    P.add(ball((0, .740, -.128), (.036, .042, .024), 8, 5), srgb('#a62e28'), 'chest', .5, LEATHER)
    P = Part('back_koi'); B['koi'] = P; kw, ko, kr = srgb('#f7eddd'), srgb('#e0601f'), srgb('#c23418'); straps(P, srgb('#2f5478')); P.add(tube([A(.0, .56, -.130), A(.014, .82, -.225), A(.032, 1.03, -.320)], .0062, 6), srgb('#6e4522'), 'chest', .6, LEATHER)
    sp = smooth_path([A(-.082, .770, -.220), A(-.016, .842, -.272), A(.050, .915, -.318), A(.108, .970, -.342), A(.170, 1.004, -.338), A(.224, 1.050, -.310)], 10); w = np.array([.037, .054, .064, .066, .062, .053, .042, .031, .021, .014]); V, F = tube(sp, w, 10, (0, .3, -1), .72, round_=True); jj = np.r_[np.repeat(np.arange(12), 10), 0, 11][:len(V)]; ii = np.r_[np.tile(np.arange(10), 12), 0, 0][:len(V)]
    P.add((V, F), np.where((np.sin(V[:, 0]*42+1.0)*np.sin(V[:, 1]*36+V[:, 2]*28) > .10)[:, None], ko, kw), 'chest', .36, LEATHER, at_uv('scale', np.abs(ii-5)/5, jj/11)); hd = sp[0]; ax = unit(sp[1]-sp[0]); u = unit(np.cross([0, 0, -1], ax)); P.add(ball(hd-ax*.004, (.036, .036, .029), 9, 5), kr, 'chest', .36, LEATHER)
    for z in (1, -1): e = hd+ax*.012+A(0, 0, z*.029)+u*.015; P.add(ball(e, .0125, 7, 4), kw, 'chest', .12, PLAIN); P.add(ball(e+A(0, 0, z*.0065)-ax*.003, .0078, 6, 4), A(.012, .010, .010), 'chest', .08, PLAIN)
    t = sp[-1]; dt = unit(sp[-1]-sp[-2])
    for a in (38, -38): d = rot('z', a) @ dt; P.add(tube(smooth_path([t-dt*.010, t+d*.05, t+d*.10+A(0, .0, .014)], 5), [.010, .021, .028, .025, .003], 6, (0, 0, 1), .20), kr, {'chest': .6, 'spine': .4}, .4, LEATHER)
    m = sp[4]; P.add(tube(smooth_path([m+u*.035, m+u*.092+ax*.014, m+u*.106+ax*.050], 5), [.036, .033, .026, .016, .003], 6, (0, 0, 1), .18), kr, 'chest', .4, LEATHER)
    for z in (1, -1): P.add(tube(smooth_path([sp[3]+A(0, 0, z*.036), sp[3]+A(.014, -.036, z*.079), sp[3]+A(.043, -.057, z*.107)], 5), [.013, .023, .026, .017, .003], 6, unit(A(0, 1, .4*z)), .22), ko, 'chest', .4, LEATHER)
    P = Part('back_noodle'); B['noodle'] = P; rd, cw, nd = srgb('#bd2c26'), srgb('#f6f0e2'), srgb('#e3b958'); straps(P, rd); T = lambda VF: place(VF, rot('x', -16), (0, .590, -.154)); sq = lambda y, a, b: np.array([[x*a, y, z*b] for x, z in ((-1, 1), (-.33, 1), (.33, 1), (1, 1), (1, 0), (1, -1), (.33, -1), (-.33, -1), (-1, -1), (-1, 0))])
    V, F = loft([sq(0, .070, .052), sq(.105, .087, .066), sq(.155, .096, .074), sq(.156, .090, .068), sq(.13, .087, .065)], True, True); P.add(T((V, F)), cw, 'chest', .55, PLAIN, sharp=35)                  # a paper box with a red seal
    for z in (1, -1): P.add(T(tube([A(-.079, .040, z*.0582), A(0, .040, z*.0600), A(.079, .040, z*.0582)], .012, 4, (0, 0, 1), .16, True, True, 3)), rd, 'chest', .5, PLAIN)
    P.add(T(place(ball((0, 0, 0), (.032, .032, .006), 12, 4), rot('x', 8), (0, .098, -.0660))), rd, 'chest', .5, PLAIN)
    for z in (1, -1): V, F = np.array([[-.071, 0, 0], [.071, 0, 0], [.054, .050, z*.032], [-.054, .050, z*.032], [-.071, 0, z*.005], [.071, 0, z*.005], [.054, .050, z*.037], [-.054, .050, z*.037]]), [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]; V, F = outwards(V, F); P.add(T((V + A(0, .154, z*.069), F)), cw, 'chest', .55, PLAIN, sharp=30)
    for k in range(8): a = TAU*k/8+.3; r = .044+.012*(k % 2); c = A(math.sin(a)*.032, .148, math.cos(a)*.021); d = A(math.sin(a+.9), 0, math.cos(a+.9)); P.add(T(tube(smooth_path([c-d*r, c-d*r*.7+A(0, .040, 0), c+d*r*.2+A(0, .061+.009*(k % 3), 0), c+d*r*.95+A(0, .032, 0), c+d*r*1.05+A(0, -.014, 0)], 6), .0088, 5)), nd*(.88+.14*(k % 2)), 'chest', .38, LEATHER)
    P.add(T(tube(smooth_path([A(.064, .158, .021), A(.107, .170, .032), A(.113, .108, .036), A(.107, .060, .034)], 6), .0080, 5)), nd, 'chest', .38, LEATHER)
    for s in (0, 1): P.add(T(tube([A(-.014+.036*s, .115, -.014), A(-.086+.032*s, .302+.007*s, -.039)], [.0044, .0064], 6)), srgb('#6a2318'), 'chest', .35, LEATHER)
    return B
# ------------------------------------------------------------------ animation: a pose is a few numbers, the solver makes bones of it
def spline(t, keys, loop=None):
    """Smooth curve through (time, value) keys; loop = the period."""
    T = [k[0] for k in keys]; V = [np.asarray(k[1], float) for k in keys]
    if loop:
        t = t % loop; T = [x-loop for x in T] + T + [x+loop for x in T]; V = V*3
    t = min(max(t, T[0]), T[-1]); i = min(max(np.searchsorted(T, t, 'right')-1, 0), len(T)-2)
    def tan(j):
        if j == 0 or j == len(T)-1: return V[0]*0
        a, b = (V[j]-V[j-1])/(T[j]-T[j-1]), (V[j+1]-V[j])/(T[j+1]-T[j]); m = (a*(T[j+1]-T[j]) + b*(T[j]-T[j-1]))/(T[j+1]-T[j-1])
        return np.where(a*b <= 0, m*.35, m)                                      # hardly any overshoot at the extremes
    h = T[i+1]-T[i]; x = (t-T[i])/h; return (2*x**3-3*x*x+1)*V[i] + (x**3-2*x*x+x)*h*tan(i) + (3*x*x-2*x**3)*V[i+1] + (x**3-x*x)*h*tan(i+1)
def euler(p=0, y=0, r=0): return rot('y', y) @ rot('x', p) @ rot('z', r)          # degrees; +p leans forward, +y turns left, +r tips to the right
def arc(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return euler(180)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K/(1+c)
def axis(ax, deg):
    a = unit(ax); t = rad(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t)*K + (1-math.cos(t))*K @ K
class Pose:
    """arm: the hand from the shoulder; foot: the ankle from where it stands; feet 'world' = planted, 'hips' = carried along."""
    def __init__(s, **k):
        s.hip = A(0, 0, 0); s.body = (0, 0, 0); s.piv = .47; s.hrot = (0, 0, 0); s.spine = (0, 0, 0); s.neck = (0, 0, 0); s.head = (0, 0, 0); s.hat = (0, 0, 0); s.sq = 1.; s.hsq = 1.
        s.arm = [A(.125, -.260, .050)]*2; s.elbow = [A(.5, -.5, -.7)]*2; s.hand = [(12, 0, 0)]*2; s.curl = [18, 18]; s.shrug = [0, 0]
        s.foot = [A(0, 0, 0)]*2; s.frot = [(0, 0)]*2; s.knee = [A(.12, .2, 1)]*2; s.feet = 'world'; s.wind = 0.
        s.__dict__.update(k)
RP = {n: h for n, _, h, _ in BONES}; PA = {n: p for n, p, _, _ in BONES}; ORDER = [b[0] for b in BONES]
def ik(j, target, a, b, pole):
    d = target - j; L = np.linalg.norm(d); u = d/max(L, 1e-6); L = min(max(L, abs(a-b)+.02), (a+b)*.998); x = (a*a-b*b+L*L)/(2*L); h = math.sqrt(max(a*a-x*x, 0))
    q = pole - u*(pole @ u); k = j + u*x + unit(q)*h; return unit(k-j), unit(j+u*L-k)
HEEL, BALL = A(0, -.062, -.046), A(0, -.062, .096)                                 # where a foot touches the floor, from the ankle
def ground(a):                                                                      # how high the ankle is with the foot tipped a degrees (+ = on the toes)
    c, s = math.cos(rad(a)), math.sin(rad(a)); return -min(q[1]*c - q[2]*s for q in (HEEL, BALL))
def fk_arm(swing, out, flex, inn=20):
    """Hand and elbow from angles: the upper arm swings forward and outwards, the elbow bends, the forearm turns in."""
    u = euler(-swing, 0, 0) @ euler(0, 0, out) @ A(0, -1, 0); f = euler(-swing-flex, 0, 0) @ euler(0, 0, out-inn) @ A(0, -1, 0); return UA*u + FA*f, u
def solve(p):
    """Pose -> per bone its rotation, and where the hips are."""
    R = {n: np.eye(3) for n in ORDER}; q = 1 + (p.sq-1)*.4; Sc = np.diag([1/math.sqrt(q), q, 1/math.sqrt(q)])
    pv = A(0, p.piv, 0); Rb = euler(*p.body); hp = pv + Rb @ (RP['hips']-pv) + p.hip; R['hips'] = Rb @ euler(*p.hrot)
    f = np.array(p.spine, float); R['spine'] = euler(*(f*.45)); R['chest'] = euler(*(f*.55)); hd = np.array(p.head, float); R['neck'] = euler(*(np.array(p.neck)+hd*.35)); R['head'] = euler(*(hd*.65)); R['hat'] = euler(*(np.array(p.hat)*.6))
    M = R['hips'] @ Sc
    for i, (n, m) in enumerate((('l', A(1, 1, 1)), ('r', MIR))):
        flip = lambda Q: Q if i == 0 else np.diag(MIR) @ Q @ np.diag(MIR)          # solve on the left, mirror to the right
        Rs = axis([0, 0, 1], p.shrug[i] + 13*float(sm(-.06, .20, p.arm[i][1]))); R['shoulder_'+n] = flip(Rs); b = RP['shoulder_l']; t = Rs.T @ (SH + p.arm[i] - (b + Rs @ (SH-b))) + SH
        d1, d2 = ik(SH, t, UA, FA, Rs.T @ np.asarray(p.elbow[i], float)); R1 = arc(AD, d1); R2 = arc(AD, R1.T @ d2); R['upperarm_'+n], R['forearm_'+n] = flip(R1), flip(R2)
        be, dv, tw = p.hand[i]; R['hand_'+n] = flip(axis(AD, tw) @ axis(-AFW, be) @ axis(ASIDE, dv)); R['fingers_'+n] = flip(axis(-AFW, p.curl[i]))
        T = (AN + p.foot[i])*m; T = T + A(0, ground(p.frot[i][0]) - .062, 0)*(p.feet == 'world'); T = np.linalg.solve(M, T-hp) if p.feet == 'world' else T-RP['hips']; T = T*m + RP['hips']
        l1, l2 = KN-HP, AN-KN; d1, d2 = ik(HP, T, np.linalg.norm(l1), np.linalg.norm(l2), np.asarray(p.knee[i], float)); R1 = arc(l1, d1); R2 = arc(l2, R1.T @ d2)
        R['thigh_'+n], R['shin_'+n] = flip(R1), flip(R2); q_ = euler(p.frot[i][0], p.frot[i][1]); base = flip(R['hips']) if p.feet == 'world' else np.eye(3); R['foot_'+n] = flip((base @ R1 @ R2).T @ q_)
    return R, np.diag(Sc), hp

s1 = lambda x: math.sin(TAU*x); c1 = lambda x: math.cos(TAU*x)
def stride(ph, T, v, st, front, keys):
    """One foot of a run at v metres a second: on the floor it goes back exactly as fast as the chef goes forward."""
    ph %= 1
    if ph < st:
        q = ph/st; a = float(spline(q, [(0, -8), (.22, 0), (.50, 3), (1, 50)])); z = front - v*T*ph; b = BALL*A(1, -1, -1); c, s = math.cos(rad(a)), math.sin(rad(a))
        return A(0, 0, z + (b[1]*s + b[2]*c) - AN[2]), a, True
    a0 = 50; c, s = math.cos(rad(a0)), math.sin(rad(a0)); b = BALL*A(1, -1, -1); off = (front - v*T*st + b[1]*s + b[2]*c, ground(a0)); on = (front - BALL[2]*math.cos(rad(8)) - .062*math.sin(rad(8)), ground(-8))
    K = [(st, A(*off, a0))] + [(k, A(*q)) for k, *q in keys] + [(1, A(*on, -8))]; vz = -v*T                 # leaves and lands with the speed of the floor
    i = max(0, min(len(K)-2, sum(k[0] <= ph for k in K)-1)); t0, t1 = K[i][0], K[i+1][0]; h = t1-t0; x = (ph-t0)/h
    tan = lambda j: A(vz*.8, .9, 260) if j == 0 else A(vz*.8, -.6, -30) if j == len(K)-1 else (K[j+1][1]-K[j-1][1])/(K[j+1][0]-K[j-1][0])
    q = (2*x**3-3*x*x+1)*K[i][1] + (x**3-2*x*x+x)*h*tan(i) + (3*x*x-2*x**3)*K[i+1][1] + (x**3-x*x)*h*tan(i+1); return A(0, q[1]-ground(q[2]), q[0]-AN[2]), q[2], False
GAIT = {'jog':    dict(T=.46, v=3., st=.32, front=.225, keys=((.46, -.285, .185, 74), (.60, -.115, .215, 58), (.76, .110, .165, 20), (.90, .165, .092, -8)), bob=.016, low=.004, lean=5, spine=3, yaw=7, roll=4, tw=16, arm=(30, -30, 78, 62), out=14, head=-6, wind=.25),
        'run':    dict(T=.32, v=7., st=.20, front=.235, keys=((.33, -.345, .195, 92), (.47, -.235, .262, 88), (.63, .020, .225, 48), (.80, .205, .145, 4), (.92, .200, .086, -12)), bob=.024, low=.012, lean=10, spine=7, yaw=10, roll=5, tw=25, arm=(48, -58, 100, 74), out=13, head=-14, wind=.6),
        'sprint': dict(T=.27, v=10., st=.17, front=.240, keys=((.29, -.375, .215, 98), (.43, -.275, .295, 98), (.59, .020, .272, 58), (.76, .222, .190, 12), (.90, .225, .098, -12)), bob=.026, low=.004, lean=19, spine=13, yaw=13, roll=5, tw=32, arm=(76, -72, 98, 82), out=11, head=-28, wind=1.)}
def gait(name):
    g = GAIT[name]; T = g['T']
    def f(t):
        p = t/T; L, La, _ = stride(p, T, g['v'], g['st'], g['front'], g['keys']); R, Ra, _ = stride(p+.5, T, g['v'], g['st'], g['front'], g['keys']); m = g['st']/2
        fw = c1(p-.90); up = -c1(2*(p-m)); sw = c1(p-.86); af, ab, ff, fb = g['arm']                            # fw: left leg in front; up: between two steps
        ar = lambda s: fk_arm(mix(ab, af, .5+.5*s), g['out'] + 6*(1-abs(s)), mix(fb, ff, .5+.5*s) + 8*s1(2*p), 24+14*max(s, 0)); a, b = ar(-sw), ar(sw); k = up*.5
        return Pose(hip=A(.010*c1(p-m), g['low'] + g['bob']*up, .010*s1(2*(p-m))), sq=1+.03*up, body=(0, 0, 0), hrot=(g['lean']+1.5*k, -g['yaw']*fw, g['roll']*c1(p-m)), spine=(g['spine']-2*k, g['tw']*fw, -g['roll']*1.7*c1(p-m)), head=(g['head']+2.5*s1(2*p-.1), -(g['tw']-g['yaw'])*fw*.92, g['roll']*.6*c1(p-m)), hat=(-4*g['wind']-5*s1(2*p-.12), 0, 3*s1(p)),
                    arm=[a[0], b[0]], elbow=[a[1], b[1]], hand=[(8+10*sw, 0, -20), (8-10*sw, 0, -20)], curl=[58, 58] if name != 'sprint' else [6, 6], shrug=[4-5*sw, 4+5*sw], foot=[L*A(1, 1, 1)+A(-.030, 0, 0), R+A(-.030, 0, 0)], frot=[(La, 2), (Ra, 2)], knee=[A(.02, .2, 1)]*2, wind=g['wind'])
    return f
def c_idle(t):
    b = s1(t/1.5); lk = spline(t, [(0, 0), (.45, 0), (.72, 30), (1.35, 26), (1.62, -30), (2.35, -26), (2.65, 0)], 3); sw = spline(t, [(0, 0), (.95, 1), (1.95, -1), (2.7, 0)], 3)
    tilt = spline(t, [(0, 0), (.8, 7), (1.3, 5), (1.8, -7), (2.3, -5), (2.7, 0)], 3); lag = .5+.5*s1(t/1.5-.12)
    return Pose(hip=A(.012*sw, -.010+.006*b, 0), sq=1+.014*b, hsq=1-.008*b, hrot=(0, 2*sw, -1.5*sw), spine=(-2-1.5*b, lk*.22, 1.5*sw), head=(1.5*b-2+abs(lk)*.10, lk*.75, tilt), hat=(0, 0, -tilt*.4),
                arm=[A(.120+.010*lag, -.262+.012*lag, .055+.02*sw), A(.120+.010*lag, -.262+.012*lag, .055-.02*sw)], hand=[(14+5*lag, 0, 0)]*2, shrug=[3*lag, 3*lag], foot=[A(.012, 0, .008), A(.012, 0, -.008)], frot=[(0, 10), (0, 10)])
AIR = dict(feet='hips', elbow=[A(.8, .1, -.5)]*2, curl=[-6, -6])
def c_jump(t):
    k = lambda *q: spline(t, q)
    return Pose(feet='hips', elbow=[k((0, A(.3, -.5, -.9)), (.05, A(.3, -.5, -.9)), (.15, A(.4, -.9, -.3)), (.35, A(.4, -.9, -.2)))]*2, hip=A(0, k((0, -.085), (.05, -.105), (.13, .02), (.22, .045), (.35, .03)), 0), sq=float(k((0, .82), (.05, .74), (.14, 1.20), (.24, 1.16), (.35, 1.09))), hsq=float(k((0, .95), (.05, .88), (.17, 1.12), (.27, 1.04), (.35, 1.02))),
                spine=(k((0, 18), (.05, 24), (.15, -10), (.35, -8)), 0, 0), head=(k((0, 4), (.06, 8), (.16, -20), (.35, -12)), 0, 0), hat=(k((0, 0), (.08, -10), (.2, 14), (.35, 4)), 0, 0),
                arm=[k((0, A(.17, -.20, -.12)), (.05, A(.16, -.17, -.20)), (.15, A(.215, .16, .10)), (.24, A(.20, .215, .03)), (.35, A(.225, .185, .02)))]*2, hand=[(k((0, 10), (.15, 40), (.25, -18), (.35, -10)), 0, 0)]*2, curl=[k((0, 30), (.2, -8), (.35, -4))]*2, shrug=[k((0, -4), (.18, 24), (.35, 20))]*2,
                foot=[k((0, A(.02, .085, .0)), (.05, A(.02, .105, .0)), (.15, A(0, -.02, -.02)), (.35, A(0, .10, .10))), k((0, A(.02, .085, .0)), (.05, A(.02, .105, .0)), (.15, A(0, -.02, -.03)), (.35, A(0, .015, -.10)))],
                frot=[(k((0, 0), (.13, 48), (.35, 12)), 0), (k((0, 0), (.13, 52), (.35, 58)), 0)])
def c_flip(t):
    k = lambda *q: spline(t, q); u = t/.45; a = 360*(u + .06*math.sin(TAU*u)*-1); tk = float(k((0, 0), (.10, 1), (.33, 1), (.45, 0)))
    return Pose(feet='hips', body=(a, 0, 0), piv=.60, hip=A(0, .02, 0), sq=1.06-.14*tk, hsq=1.02-.05*tk, spine=(-6+34*tk, 0, 0), neck=(8*tk, 0, 0), head=(-10+22*tk, 0, 0), hat=(-12*tk, 0, 0), elbow=[A(.5, -.9, -.3)]*2,
                arm=[mix(A(.22, .18, .02), A(.10, -.15, .205), tk)]*2, hand=[(mix(-8, 40, tk), 0, 0)]*2, curl=[mix(-4, 50, tk)]*2, shrug=[mix(20, 2, tk)]*2, foot=[mix(A(0, .10, .10), A(-.01, .150, .150), tk), mix(A(0, .015, -.10), A(-.01, .145, .145), tk)], frot=[(mix(12, 10, tk), 0), (mix(58, 14, tk), 0)])
def c_fall(t):
    f = t/.5; w = lambda o: A(.225+.035*c1(f+o), .125+.085*s1(f+o), .02+.115*c1(f+o)); p = lambda o: A(.02, .055+.045*s1(f+o), .02+.105*c1(f+o))
    return Pose(feet='hips', hip=A(0, .02+.008*s1(2*f), 0), sq=1.05+.02*s1(2*f), hrot=(8, 0, 5*s1(f)), spine=(4, 8*c1(f), -7*s1(f)), head=(12+4*s1(2*f), -5*c1(f), 7*s1(f-.15)), hat=(14+5*s1(2*f-.2), 0, 0), hsq=1.02, elbow=[A(.25, -1., -.15)]*2, arm=[w(0), w(.45)], hand=[(-15+30*s1(f+.2), 0, 0), (-15+30*s1(f+.65), 0, 0)], curl=[-14, -14], shrug=[20, 20],
                foot=[p(.25), p(.75)], frot=[(22+22*s1(f+.4), 0), (22+22*s1(f+.9), 0)])
def c_land(t):
    k = lambda *q: spline(t, q)
    return Pose(hip=A(0, k((0, -.01), (.06, -.135), (.13, -.06), (.19, .012), (.25, -.010)), k((0, 0), (.06, -.03), (.25, 0))), sq=float(k((0, 1.06), (.06, .66), (.13, .92), (.19, 1.07), (.25, 1.))), hsq=float(k((0, 1.04), (.075, .80), (.15, 1.08), (.25, 1.))),
                spine=(k((0, -4), (.06, 26), (.15, 4), (.25, -2)), 0, 0), head=(k((0, -6), (.08, 14), (.16, -8), (.25, -2)), 0, 0), hat=(k((0, 10), (.08, -14), (.17, 8), (.25, 0)), 0, 0),
                arm=[k((0, A(.225, .12, .03)), (.07, A(.255, -.08, .07)), (.15, A(.21, -.20, .04)), (.25, A(.122, -.258, .055)))]*2, hand=[(k((0, -20), (.07, -45), (.16, 20), (.25, 14)), 0, 0)]*2, curl=[k((0, -8), (.25, 18))]*2, shrug=[k((0, 16), (.25, 2))]*2,
                foot=[k((0, A(.03, 0, .02)), (.06, A(.045, 0, .02)), (.25, A(.012, 0, .008))), k((0, A(.03, 0, .0)), (.06, A(.045, 0, -.01)), (.25, A(.012, 0, -.008)))], frot=[(0, 14)]*2, knee=[A(.55, .2, 1)]*2)
def c_slide(t):
    f = t/.3; w = s1(f); v = s1(f+.3)                                              # leaning far back, one leg stretched out, the other tucked under
    return Pose(feet='hips', body=(-64, 0, 0), hip=A(0, -.325+.005*abs(w), .16), hrot=(0, 8, 3*w), spine=(9, 6, 5*v), neck=(6, 0, 0), head=(26+2*w, 6, 4*v), hat=(-12+5*w, 0, 0),
                arm=[A(.215, -.12+.03*v, -.10), A(.225, .10-.035*v, .06)], elbow=[A(.6, -.3, -.5)]*2, hand=[(-34+12*v, 0, 0), (-14-14*v, 0, 0)], curl=[-8, 4], shrug=[10, 14],
                foot=[A(.022, .028+.010*w, .118), A(.012, .150-.008*w, .070)], frot=[(-30+8*w, 8), (26-6*w, 10)], knee=[A(.12, .2, 1), A(.35, .2, 1)], wind=.6)
def c_climb(t):
    f = t/.6; a = c1(f); b = c1(f-.08); h = lambda s: A(.150, .085+.120*s, .235-.075*max(0, 1-abs(s)*1.4)); g = lambda s: A(.045, .075+.075*s, .105-.055*max(0, 1-abs(s)*1.4))
    return Pose(feet='hips', hip=A(.020*a, .02+.016*c1(2*f), .10), sq=1+.035*c1(2*f), hsq=1-.025*c1(2*f-.15), hrot=(-7, 0, -8*a), spine=(-6, -8*a, 13*a), head=(-15, 6*b, -9*b), hat=(-6, 0, 5*b), elbow=[A(.9, -.5, -.1)]*2, arm=[h(a), h(-a)], hand=[(-22, 0, 0)]*2, curl=[62, 62], shrug=[14+12*a, 14-12*a],
                foot=[g(-a), g(a)], frot=[(-14, 24)]*2, knee=[A(.9, .2, .8)]*2)
def c_tumble(t):
    f = t/.8; a = 360*(f + .025*s1(2*f)); w = lambda o, k=1.: s1(f+o)*k                    # everything trails behind the turn
    fl = lambda o: A(.195+.045*s1(f+o), -.02+.17*c1(f+o), .06+.13*s1(2*f+o)); lg = lambda o: A(.045+.05*c1(f+o), .06+.045*s1(f+o), .085*s1(2*f+o+.2))
    return Pose(feet='hips', body=(24*s1(f), 26*c1(f), a), piv=.62, hip=A(0, .07+.09*(1-c1(f)), 0), sq=1+.05*s1(2*f), hsq=1+.05*s1(2*f+.3), hrot=(12*w(.1), 0, 9*w(.3)), spine=(20*w(.2), 10*w(.5), 16*w(.05)), neck=(8*w(.3), 0, 8*w(.0)), head=(18*w(.35), 8*w(.1), 22*w(-.08)), hat=(16*w(.5), 0, 14*w(-.2)),
                arm=[fl(.1), fl(.62)], elbow=[A(.3, -.25, -1.)]*2, hand=[(40*w(.35), 0, 0), (40*w(.85), 0, 0)], curl=[10+16*w(.2), 10+16*w(.7)], shrug=[12+12*w(.1), 12+12*w(.6)], foot=[lg(.15), lg(.6)], frot=[(28+34*w(.4), 0), (28+34*w(.9), 0)])
def c_getup(t):
    k = lambda *q: spline(t, q)
    return Pose(feet='hips' if t < .165 else 'world', body=(k((0, -80), (.07, -90), (.17, -26), (.25, 6), (.33, -3), (.40, 0)), 0, 0), piv=.47, hip=A(0, k((0, -.330), (.07, -.325), (.17, -.215), (.23, -.110), (.32, .022), (.40, -.010)), k((0, .0), (.17, -.02), (.40, 0))), sq=float(k((0, 1), (.08, .86), (.18, .90), (.23, .82), (.31, 1.10), (.40, 1))), hsq=float(k((0, 1), (.1, .92), (.24, .90), (.32, 1.07), (.40, 1))),
                spine=(k((0, 7), (.07, 27), (.17, 30), (.27, 12), (.40, -2)), 0, 0), head=(k((0, 2), (.07, 24), (.17, 14), (.30, -8), (.40, -2)), 0, k((0, 12), (.15, 0), (.25, -7), (.33, 5), (.4, 0))), hat=(k((0, 0), (.15, -14), (.3, 12), (.4, 0)), 0, 0),
                arm=[k((0, A(.27, .02, .0)), (.08, A(.235, .12, .11)), (.17, A(.16, -.03, .23)), (.28, A(.235, -.08, .08)), (.40, A(.122, -.258, .055)))]*2, hand=[(k((0, -10), (.16, 30), (.28, -30), (.40, 14)), 0, 0)]*2, curl=[k((0, 0), (.17, 40), (.40, 18))]*2, shrug=[k((0, 10), (.4, 2))]*2,
                foot=[(k((0, A(.05, .02, .02)), (.07, A(.03, .16, .13)), (.165, A(.03, .06, .06))) if t < .165 else k((.165, A(.02, .0, .05)), (.23, A(.02, 0, .03)), (.40, A(.012, 0, .008)))), (k((0, A(.05, .04, .06)), (.07, A(.03, .15, .11)), (.165, A(.03, .06, .06))) if t < .165 else k((.165, A(.02, .0, .02)), (.23, A(.02, 0, .0)), (.40, A(.012, 0, -.008))))], frot=[(k((0, 20), (.07, 0), (.17, 0), (.4, 0)), 10)]*2 if t < .165 else [(0, 10)]*2)
def c_cheer(t):
    f = (t % .6)/.6; n = 0 if t < .6 - 1e-9 else 1; k = lambda *q: spline(t % .6, q, .6); air = float(k((0, 0), (.13, 0), (.33, 1), (.53, 0))); y = .22*air
    sd = c1(t/1.2 - .27); hi = lambda s: k((0, A(.185, -.03, .14)), (.12, A(.175, -.09, .15)), (.27, A(.205, .185+.03*s, .05)), (.40, A(.215, .175+.03*s, .04)), (.52, A(.20, .05, .12)))
    return Pose(hip=A(0, k((0, -.05), (.11, -.10), (.20, .01), (.34, .23), (.50, .0), (.56, -.06)), 0), sq=float(k((0, .86), (.10, .78), (.20, 1.14), (.34, 1.04), (.48, 1.08), (.56, .88))), hsq=float(k((.02, .88), (.13, .90), (.24, 1.09), (.38, 1.0), (.5, 1.04))),
                hrot=(0, 0, 7*sd*air), spine=(k((0, 8), (.12, 14), (.28, -13), (.42, -8)), 10*sd, -8*sd*air), head=(k((0, 6), (.13, 8), (.30, -17), (.44, -10)), 0, 9*sd), hat=(k((0, -12), (.2, -8), (.36, 14), (.5, 6)), 0, 0), arm=[hi(sd), hi(-sd)], elbow=[A(.9, -.35, -.2)]*2, hand=[(20, 0, 0)]*2, curl=[70, 70], shrug=[8+18*air]*2,
                foot=[A(.025, y+.05*air, -.02-.07*air*(sd > 0)), A(.025, y+.05*air, -.02-.07*air*(sd <= 0))], frot=[(38*air+8*(sd > 0)*air, 14)]*2, knee=[A(.5, .2, 1)]*2)
def c_dance1(t):
    """Side to side: hips one way, both arms swinging the other, a bounce on every beat."""
    b = t/.5; s = spline(t, [(0, 1), (.18, 1.0), (.5, -1), (.68, -1.0), (1.0, 1), (1.18, 1.0), (1.5, -1), (1.68, -1.0)], 2); l = spline(t-.07, [(0, 1), (.18, 1.0), (.5, -1), (.68, -1.0), (1.0, 1), (1.18, 1.0), (1.5, -1), (1.68, -1.0)], 2); bo = -c1(b); up = 1 if t < 1-1e-9 else 0
    v = spline(t, [(0, 0), (.4, 0), (1.0, 1), (1.7, 1)], 2)                          # the second bar goes overhead
    lo = lambda q: A(.135+.10*max(0, q)-.13*max(0, -q), -.17+.05*abs(q), .10+.06*(1-abs(q)) + .05*max(0, -q)); hh = lambda q: A(.205+.06*q, .15+.075*q, .10)
    return Pose(hip=A(.055*s, -.028+.022*bo, 0), sq=1+.045*bo, hsq=1-.035*s1(b-.32), hrot=(0, 14*s, 11*s), spine=(3, -20*s, -17*s), head=(4*bo, 12*l, 13*l), hat=(4*bo, 0, -10*l), arm=[mix(lo(-l), hh(-l), v), mix(lo(l), hh(l), v)], elbow=[A(.8, -.5, -.3)]*2, hand=[(20+18*l, 0, 0), (20-18*l, 0, 0)], curl=[mix(55, 0, v)]*2, shrug=[6+14*v-6*l, 6+14*v+6*l],
                foot=[A(.03, .045*max(0, -s)*max(0, bo), 0), A(.03, .045*max(0, s)*max(0, bo), 0)], frot=[(max(0, -s)*22, 16), (max(0, s)*22, 16)], knee=[A(.5, .2, 1)]*2)
def c_dance2(t):
    """Pulling noodles: stretch the dough wide twice, whirl it, and spin all the way round."""
    k = lambda *q: spline(t, q, 2); yaw = 360*float(sm(1.18, 1.80, t)); pull = float(k((0, 0), (.10, 0), (.26, 1), (.42, .85), (.52, 0), (.62, 0), (.78, 1), (.96, .85), (1.08, .1), (1.9, 0))); sp = float(sm(1.08, 1.24, t)*(1-sm(1.74, 1.95, t)))
    b = -c1(t/.5); sd = float(k((0, 0), (.28, 1), (.5, 0), (.80, -1), (1.05, 0), (1.5, 0))); q = t*2.6
    ar = lambda s: mix(mix(A(.02, -.06, .235), A(.262, .02+.09*sd*s, .10), pull), A(.225, .16+.03*c1(t*2.5+(.25*s)), .03), sp)
    return Pose(body=(0, yaw, 0), hip=A(.035*sd, -.03+.02*b*(1-sp)+.075*math.sin(math.pi*float(sm(1.28, 1.70, t))), 0), sq=1+.05*b*(1-sp)+.05*sp, hsq=1-.04*s1(t/.5-.3)*(1-sp), hrot=(0, 0, 8*sd), spine=(6-12*pull-4*sp, 0, -20*sd), head=(6-16*pull-6*sp, 10*sd, 12*sd+6*sp), hat=(-8*pull, 0, -8*sd-10*sp), arm=[ar(1), ar(-1)], elbow=[A(.9, -.2+.2*sp, -.2)]*2, hand=[(24-34*pull*(1-sp)-20*sp, 0, 0)]*2, curl=[60*(1-sp)]*2, shrug=[8+12*sp]*2,
                foot=[A(.035, 0, .01), A(.035, 0, -.01)] if sp < 1e-3 else [rot('y', yaw) @ (AN+A(.035, 0, .01)) - AN + A(0, .10*math.sin(math.pi*float(sm(1.30, 1.68, t))), 0), MIR*(rot('y', yaw) @ ((AN+A(.035, 0, -.01))*MIR)) - AN + A(0, .10*math.sin(math.pi*float(sm(1.30, 1.68, t)))+.08*sp*math.sin(math.pi*float(sm(1.2, 1.8, t))), 0)],
                frot=[(20*sp, 14+yaw), (30*sp, 14-yaw)], knee=[A(.5, .2, 1)]*2)
def c_wave(t):
    f = t/.5; w = s1(f); l = s1(f-.12); b = c1(t/.75)
    return Pose(hip=A(-.020, -.012+.010*b, 0), sq=1+.02*b, hsq=1-.018*c1(t/.75-.12), hrot=(0, 0, 7), spine=(-3, 0, 11+3*w), head=(-3, 8, 3-5*l), hat=(0, 0, 5*l), arm=[A(.262+.026*w, .118-.012*w, .06), A(.150, -.20, .04+.01*b)], elbow=[A(.5, -.9, -.1), A(1., -.2, -.4)], hand=[(-6, 0, 0) if 0 else (4-34*l, 0, -70), (30, 0, 0)], curl=[-6-10*s1(f-.22), 30], shrug=[26+3*w, 2],
                foot=[A(.02, 0, .01), A(.02, 0, -.01)], frot=[(0, 14)]*2)
def c_sad(t):
    b = s1(t/2); h = spline(t, [(0, 0), (.25, 1), (.42, .3), (.60, 1), (.85, 0), (1.4, 0)], 2); sw = s1(t/2-.1)                        # two sobs, then a sigh
    return Pose(hip=A(.010*sw, -.045-.006*b, -.015), sq=.95+.018*h, hsq=.985+.012*h, hrot=(4, 0, 2*sw), spine=(19-6*h, 0, -2*sw), neck=(4, 0, 0), head=(3-5*h+2*b, 9*sw, 7+5*sw), hat=(9+3*h, 0, 6), arm=[A(.075, -.275+.012*h, .060+.010*sw), A(.075, -.275+.012*h, .060-.010*sw)], elbow=[A(.5, -.4, -.8)]*2, hand=[(8+6*h, 0, 0)]*2, curl=[8, 8], shrug=[-10+13*h]*2,
                foot=[A(-.004, 0, .01), A(-.004, 0, -.008)], frot=[(0, -10), (spline(t, [(0, 0), (.9, 0), (1.15, -16), (1.35, 0), (1.55, -16), (1.8, 0)], 2)*1., -10)], knee=[A(.0, .2, 1)]*2)
def c_laugh(t):
    h = s1(t/.2); l = s1(t/.2-.2); g = spline(t, [(0, 0), (.32, 1), (.62, 1), (.95, 0)], 1.2); sl = spline(t, [(0, 1), (.12, 0), (.3, 1), (.7, 1), (.86, 0), (1.0, 1)], 1.2)
    return Pose(hip=A(0, -.035+.010*h-.02*(1-g), -.02), sq=1+.030*h, hsq=1-.028*l, hrot=(mix(9, -8, g), 0, 2*l), spine=(mix(20, -18, g)+3*h, 0, 4*s1(t/1.2)), head=(mix(-4, -20, g)+4*l, 0, 8*s1(t/1.2+.1)), hat=(6*l-6*g, 0, 0), arm=[A(-.005, -.150+.012*h, .235), A(mix(.05, -.01, g), mix(-.225, -.165, g)+.09*sl*(1-g)+.012*l, .215)], elbow=[A(1., -.3, -.2)]*2, hand=[(38, 0, 0)]*2, curl=[28, 28], shrug=[8+7*h]*2,
                foot=[A(.025, 0, .015), A(.025, 0, -.005)], frot=[(0, 16)]*2, knee=[A(.6, .2, 1)]*2)
CLIPS = [('idle', 3., c_idle, 20), ('jog', GAIT['jog']['T'], gait('jog'), 24), ('run', GAIT['run']['T'], gait('run'), 24), ('sprint', GAIT['sprint']['T'], gait('sprint'), 24), ('jump', .35, c_jump, 30), ('flip', .45, c_flip, 40), ('fall', .5, c_fall, 24), ('land', .25, c_land, 40), ('slide', .3, c_slide, 30), ('climb', .6, c_climb, 24), ('tumble', .8, c_tumble, 30),
         ('getup', .4, c_getup, 30), ('cheer', 1.2, c_cheer, 24), ('dance1', 2., c_dance1, 20), ('dance2', 2., c_dance2, 20), ('wave', 1.5, c_wave, 20), ('sad', 2., c_sad, 15), ('laugh', 1.2, c_laugh, 24)]
ONCE = ('jump', 'flip', 'land', 'getup')

# ------------------------------------------------------------------ whatever hangs: little pendulums on springs
HANG = {'apron': (A(0, -1, .02), .16, 46., 7., .55, (-14, 112)), 'flap': (A(0, -1, .02), .14, 30., 5., .9, (-30, 80)), 'scarf_f': (A(0, -.93, .33), .08, 90., 9., .8, (-10, 70)), 'scarf_b': (A(0, -1, -.2), .10, 70., 8., 1.2, (-70, 8)), 'bow': (A(0, -1, -.08), .13, 60., 7., 1.3, (-75, 6)), 'tail': (A(0, -.9, -.2), .20, 55., 6., 1.1, (-60, 14))}
def swing(frames, T, loop):
    """frames: [(R, S, hips)]. Lets apron, scarf, bow and tail trail behind; loops are run until they close."""
    n = len(frames); dt = T/(n-1); sub = max(1, round(dt/.004)); h = dt/sub; seq = (list(range(n-1))*5 + [0]) if loop else [0]*24 + list(range(n)); ix = {b: i for i, b in enumerate(ORDER)}
    def world(f):
        R, S, hp = f[:3]; W, X = {}, {}
        for b in ORDER:
            p = PA[b]
            if p is None: W[b], X[b] = R[b], hp
            else: W[b] = W[p] @ R[b]; X[b] = X[p] + W[p] @ (RP[b]-RP[p])
        return W, X
    last_ = {}; dang = lambda d: math.degrees(math.atan2(d[2], -d[1]))
    def touch(J, P):                                                                # the angle at which a cloth hung from J just clears the leg
        o = -180.
        for p, q, u, r in P:
            v = mix(p, q, u)-J; L = math.hypot(v[1], v[2])
            o = max(o, min(96., math.degrees(math.atan2(max(v[2], -.02), max(-v[1], .004)) + math.asin(min(1., r/max(L, 1e-4))))))
        return o
    pre = [world(f) for f in frames]; G = A(0, -9.8, 0); out = [None]*n
    for b in ('apron_l', 'apron_r', 'flap_l', 'flap_r', 'scarf_f', 'scarf_b', 'bow', 'tail'):
        d0, L, k, c, drag, (lo, hi) = HANG[b.split('_')[0] if b[-2:] in ('_l', '_r') else b]; d0 = unit(d0); par = PA[b]; pos = vel = None; last = None
        for si, fi in enumerate(seq):
            nx = seq[min(si+1, len(seq)-1)]; Wa, Xa = pre[fi]; Wb, Xb = pre[nx]; wind = frames[fi][3]
            Pa = Wa[par] if not (par.startswith('apron')) else Wa[PA[par]] @ frames[fi][0][par]; Pb = Wb[par] if not par.startswith('apron') else Wb[PA[par]] @ frames[nx][0][par]
            ja = Xa[PA[par]] + Wa[PA[par]] @ (RP[par]-RP[PA[par]]) + Pa @ (RP[b]-RP[par]) if par != 'hips' else Xa['hips'] + Wa['hips'] @ (RP[b]-RP['hips']); jb = Xb[PA[par]] + Wb[PA[par]] @ (RP[par]-RP[PA[par]]) + Pb @ (RP[b]-RP[par]) if par != 'hips' else Xb['hips'] + Wb['hips'] @ (RP[b]-RP['hips'])
            if pos is None: pos = ja + Pa @ d0*L; vel = np.zeros(3)
            v = pos-ja; loc = Pa.T @ unit(v); q = arc(d0, loc)                      # as a turn from hanging still
            ang = math.degrees(math.atan2(loc[2], -loc[1])) - math.degrees(math.atan2(d0[2], -d0[1])); a2 = min(max(ang, lo), hi); side = math.degrees(math.asin(np.clip(loc[0], -1, 1))); side = min(max(side, -28), 28)
            if b.startswith('apron') or b.startswith('flap'):                       # the thigh pushes the cloth forward
                sd = b[-1]; mm = A(1 if sd == 'l' else -1, 1, 1); Rt = frames[fi][0]['thigh_'+sd]; h_, kn = HP*mm, HP*mm + Rt @ (KN*mm-HP*mm); an_ = kn + Rt @ frames[fi][0]['shin_'+sd] @ (AN*mm-KN*mm); side = min(max(side, -8), 8)
                if b.startswith('apron'): leg = lambda q: touch(RP[b], [(h_, q, u, r) for u, r in ((.4, .092), (.7, .082), (1., .072), (1.12, .057))]); a2 = max(a2, leg(kn) - mix(leg(KN*mm)-1, dang(d0), float(sm(8, 55, math.degrees(math.atan2(kn[2], h_[1]-kn[1]))) if kn[1] < h_[1]-.001 else 1.))); last_[sd, fi] = a2
                else: J2 = RP['apron_'+sd] + euler(-last_[sd, fi]) @ (RP[b]-RP['apron_'+sd]); a2 = min(max(a2, -75, touch(J2, [(h_, kn, 1., .068), (kn, an_, .25, .062), (kn, an_, .5, .058)]) - dang(d0) - last_[sd, fi]), 75)
            R_ = euler(-a2, 0, side)
            if si >= len(seq)-n: frames[fi if not (loop and si == len(seq)-1) else n-1][0][b] = R_
            for q_ in range(sub):
                w = (q_+1)/sub; j = mix(ja, jb, w); rest = mix(Pa, Pb, w) @ d0; v = pos-j; f = G + A(0, .6, -1)*wind*drag*11 - vel*drag*1.2 + (rest*L - v)*k*3.0 - c*(vel - (jb-ja)/dt); vel = vel + f*h; pos = pos + vel*h; v = pos-j; pos = j + unit(v)*L
    for f in frames:                                                                # the back of the jacket: a leg pushes it up behind, and it hangs when the knee comes forward
        for sd in 'lr':
            q = f[0]['thigh_'+sd] @ unit(KN-HP); a = math.degrees(math.atan2(q[2], -q[1])); f[0]['skirt_'+sd] = euler(-(a*.96 if a < 0 else min(a, 70)*.16), 0, 0)
    return frames
def animate():
    o = {}
    for name, T, f, fps in CLIPS:
        n = max(9, int(round(T*fps))+1) if name not in GAIT else fps+1; F = []
        for i in range(n):
            p = f(T*i/(n-1) if not (name in GAIT and i == n-1) else 0.); R, S, hp = solve(p); F.append((R, S, hp, p.wind))
        swing(F, T, name not in ONCE); L = np.array([[RP[b]-(RP[PA[b]] if PA[b] else 0) for b in ORDER]]*n); L[:, 0] = [q[2] for q in F]
        o[name] = (T, {'R': np.array([[q[0][b] for b in ORDER] for q in F]), 'L': L, 'S': np.array([q[1] for q in F])})
    return o

# ------------------------------------------------------------------ the far version: the same pieces with a fifth of the faces
FAR = {'body': .24, 'jacket': .30, 'apron': .22, 'pants': .34, 'shoes': .36, 'scarf': .20, 'head': .20, 'head_bao': .18, 'eyes': .42, 'lids': .25, 'brows': .20, 'lips': .25, 'hair': .26, 'hat': .24, 'back': .20}
def far(p):
    """Fewer faces, no picture: the shade of the picture goes into the tint. Points that share a place are joined first, so no holes appear."""
    k = FAR.get(p.name) or FAR.get(p.name.split('_')[0])
    if not k or not len(p.F): return None
    key = np.round(p.V*4000).astype(np.int64); _, first, ix = np.unique(key, axis=0, return_index=True, return_inverse=True); ix = ix.ravel(); F = ix[p.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    me = bpy.data.meshes.new('far'); me.from_pydata(p.V[first].tolist(), [], F.tolist()); me.validate(); ob = bpy.data.objects.new('far', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True
    bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([q.vertices[:] for q in e.polygons]); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    q = Part(p.name + '_lo'); c = p.V[p.F].mean(1); d = ((V[:, None]-p.V[None])**2).sum(-1); near = d.argmin(1); tx = np.clip((p.U*N0).astype(int), 0, N0-1); see = np.clip(MAP[tx[:, 1], tx[:, 0], 2]*1.1, 0, 1.08)
    w = 1/(np.take_along_axis(d, np.argsort(d, 1)[:, :6], 1)+1e-5); i = np.argsort(d, 1)[:, :6]; w = w/w.sum(1, keepdims=True); q.V, q.F, q.N = V, F, smooth_normals(V, F.tolist()); q.C = p.C[near]*(see[i]*w).sum(1)[:, None]; q.G = p.G[near]; q.A = (p.A[i]*w).sum(1); q.W = [p.W[n] for n in near]; q.U = np.tile(at_uv('flat', .5, .5), (len(V), 1)); q.n = len(V); q.M = {}; return q

# ------------------------------------------------------------------ the two pictures
def tiled(im, near, m=36):
    """A piece of a scan that repeats: the size where the threads meet again, and a soft seam."""
    from PIL import Image
    f = np.asarray(Image.open(im).convert('L'), float); f = f - gauss(f, 40.); best = min(((abs(f[:m, :n] - f[n:n+m, :n]).mean() + abs(f[:n, :m] - f[:n, n:n+m]).mean(), n) for n in range(int(near*.8), int(near*1.2))))[1]; k = sm(0, 1, np.arange(m)/m)
    g = f[:best+m, :best+m].copy(); g[:m] = g[:m]*k[:, None] + g[best:best+m]*(1-k[:, None]); g = g[:best]; g[:, :m] = g[:, :m]*k + g[:, best:best+m]*(1-k); g = g[:, :best]
    g = np.asarray(Image.fromarray(g.astype('f4')).resize((256, 256), Image.LANCZOS), float); g = (g-g.mean())/g.std(); return np.clip(.5 + g*.17, 0, 1)
def pictures(folder, photos=None):
    from PIL import Image
    im = np.stack([MAP[..., 0]*.5+.5, MAP[..., 1]*.5+.5, MAP[..., 2]/1.1], -1); Image.fromarray(np.clip(np.round(im*255), 0, 255).astype('u1')).save(os.path.join(folder, 'chef_m.webp'), quality=90, method=6)
    if photos:
        r = np.random.default_rng(3); x = np.arange(256)/256; hair = np.zeros((256, 256)); y = x[:, None]                                    # strands: many fine lines that wander a little
        for f, a, wob in ((7, .8, .35), (17, 1., .5), (31, 1.1, .6), (53, .9, .5), (83, .6, .4)): hair += a*np.sin(TAU*(f*x[None] + r.random() + wob*np.sin(TAU*(y+r.random()))*.5 + wob*.4*np.sin(TAU*(2*y+x[None]*2+r.random()))))*(1+.5*np.sin(TAU*(y*r.integers(1, 3)+x[None]*r.integers(1, 5)+r.random())))
        hair = np.clip(.5 + (hair-hair.mean())/hair.std()*.17, 0, 1); t = np.stack([tiled(os.path.join(photos, 'hessian_230_disp.jpg'), 384), tiled(os.path.join(photos, 'leather_white_disp.jpg'), 480), hair], -1); t += .5-t.mean((0, 1)); Image.fromarray(np.clip(np.round(t*255), 0, 255).astype('u1')).save(os.path.join(folder, 'chef_d.webp'), quality=84, method=6)

# ------------------------------------------------------------------ shade in the corners, then the file
def tris(p): return p.F
def shade(parts, base):
    """How much sky every point sees, against the dressed chef. Darkens the tints."""
    r = np.random.default_rng(1); n = 24 if DRAFT else 56; i = np.arange(n)+.5; ph = np.arccos(1-i/n); th = math.pi*(1+5**.5)*i; D = np.stack([np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)], -1)
    for p in parts.values():
        ctx = [q for k, q in parts.items() if k in base(p.name) or q is p]; V = np.vstack([q.V for q in ctx]); o = np.cumsum([0]+[len(q.V) for q in ctx]); F = np.vstack([q.F+k for q, k in zip(ctx, o)]); T = BVHTree.FromPolygons(V.tolist(), F.tolist())
        ao = np.ones(len(p.V))
        for k, (v, nn) in enumerate(zip(p.V, p.N)):
            t = unit(np.cross(nn, [0, 1, 0] if abs(nn[1]) < .9 else [1, 0, 0])); b = np.cross(nn, t); a = 0.; P = Vector(v + nn*.0035)
            for d in D:
                e = t*d[0]+b*d[1]+nn*d[2]; h = T.ray_cast(P, Vector(e), .30)[3]; a += 1. if h is None else min(1., h/.30)**.5
            ao[k] = a/n
        if p.name == 'body': ao = np.where((p.V[:, 1] > .90) & (np.abs(p.V[:, 0]) < .1), np.maximum(ao, .55), ao)              # the neck shows when the head tips back
        if p.name in ('head', 'head_bao'): ao = np.maximum(ao, .42)
        p.A = np.clip((ao-.08)/.80, 0, 1)*(.45 if p.name == 'mouth' else 1) + (.5 if p.name == 'mouth' else 0)
def write(parts, clips, dst):
    """A small GLB: half millimetres, byte normals, sorted bones, only the tracks that move."""
    names = [b[0] for b in BONES]; ix = {n: i for i, n in enumerate(names)}; J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'rig', 'children': []}], 'meshes': [], 'accessors': [], 'bufferViews': [], 'skins': [], 'animations': []}; B = bytearray()
    J['extensionsUsed'] = J['extensionsRequired'] = ['KHR_mesh_quantization']
    def acc(a, ct, ty, norm=False, target=None, mm=False, stride=None):
        while len(B) % 4: B.append(0)
        a = np.asarray(a); raw = a.tobytes(); v = {'buffer': 0, 'byteOffset': len(B), 'byteLength': len(raw)}
        if stride: v['byteStride'] = stride
        if target: v['target'] = target
        B.extend(raw); J['bufferViews'].append(v); q = {'bufferView': len(J['bufferViews'])-1, 'componentType': ct, 'count': len(a), 'type': ty}
        if norm: q['normalized'] = True
        if mm: q['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; q['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
        J['accessors'].append(q); return len(J['accessors'])-1
    Q = 1/2048; kids = {}
    for i, (n, p, h, t) in enumerate(BONES):
        ph = BONES[ix[p]][2] if p else np.zeros(3); J['nodes'].append({'name': n if n != 'head' else 'head_bone', 'translation': [round(float(x), 5) for x in h-ph]}); (J['nodes'][0]['children'] if not p else J['nodes'][ix[p]+1].setdefault('children', [])).append(i+1)
    inv = np.array([np.r_[np.eye(3).ravel()[:3], 0, np.eye(3)[1], 0, np.eye(3)[2], 0, -b[2], 1] for b in BONES], '<f4'); J['skins'].append({'joints': list(range(1, len(BONES)+1)), 'inverseBindMatrices': acc(inv, 5126, 'MAT4')})
    for p in parts.values():
        n = p.n; V = np.round(p.V/Q).astype('<i2'); N = np.clip(np.round(p.N*127), -127, 127).astype('i1'); U = np.clip(np.round(p.U*65535/4)*4, 0, 65535).astype('<u2'); c = np.clip(p.C, 0, 1)*(p.A[:, None]*.92+.08); K = np.c_[np.round(np.sqrt(c)*255), np.round(p.G[:, 1])*32 + np.round(np.clip(p.G[:, 0], 0, .99)*31)].astype('u1')
        j, w = np.zeros((n, 4), 'u1'), np.zeros((n, 4))
        for i, d in enumerate(p.W):
            for k, (b, x) in enumerate(sorted(d.items(), key=lambda q: -q[1])[:4]): j[i, k] = ix[b]; w[i, k] = x
        w = np.round(w/w.sum(1, keepdims=True)*255); w[:, 0] += 255-w.sum(1); pad = lambda a, t: np.c_[a, np.zeros((n, 1))].astype(t)
        a = {'POSITION': acc(pad(V, '<i2'), 5122, 'VEC3', False, 34962, False, 8), 'NORMAL': acc(pad(N, 'i1'), 5120, 'VEC3', True, 34962, False, 4), 'TEXCOORD_0': acc(U, 5123, 'VEC2', True, 34962), 'COLOR_0': acc(K, 5121, 'VEC4', True, 34962), 'JOINTS_0': acc(j, 5121, 'VEC4', False, 34962), 'WEIGHTS_0': acc(w.astype('u1'), 5121, 'VEC4', True, 34962)}
        q = J['accessors'][a['POSITION']]; q['min'] = V.min(0).tolist(); q['max'] = V.max(0).tolist(); pr = {'attributes': a, 'indices': acc(p.F.astype('<u2').ravel(), 5123, 'SCALAR', False, 34963)}; me = {'name': p.name, 'primitives': [pr]}
        if p.M:
            pr['targets'] = []
            for m, d in p.M.items(): D = np.round(d/Q).astype('<i2'); x = acc(pad(D, '<i2'), 5122, 'VEC3', False, 34962, False, 8); q = J['accessors'][x]; q['min'] = D.min(0).tolist(); q['max'] = D.max(0).tolist(); pr['targets'].append({'POSITION': x})
            me['extras'] = {'targetNames': list(p.M)}
        J['meshes'].append(me); J['nodes'].append({'name': p.name, 'mesh': len(J['meshes'])-1, 'skin': 0}); J['nodes'][0]['children'].append(len(J['nodes'])-1)
    for name, (T, tr) in clips.items():
        ch, sp = [], []; times = {}
        def add(node, path, q, ty):
            k = len(q); 
            if k not in times: times[k] = acc(np.linspace(0, T, k).astype('<f4'), 5126, 'SCALAR', mm=True)
            sp.append({'input': times[k], 'output': acc(q, *ty), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sp)-1, 'target': {'node': node, 'path': path}})
        for i, b in enumerate(BONES):
            R, L = tr['R'][:, i], tr['L'][:, i]; q = quats(R); still = np.abs(q-q[:1]).max() < 8e-4
            if not (still and np.abs(q[0]-A(0, 0, 0, 1)).max() < 8e-4): add(i+1, 'rotation', np.round((q[:1] if still else q)*32767).astype('<i2') if not still else np.round(np.repeat(q[:1], 2, 0)*32767).astype('<i2'), (5122, 'VEC4', True))
            r = b[2] - (BONES[ix[b[1]]][2] if b[1] else 0)
            if np.abs(L-r).max() > 4e-4: add(i+1, 'translation', (np.round((r+(L-r))*4096)/4096).astype('<f4'), (5126, 'VEC3'))
        S = tr['S']
        if np.abs(S-1).max() > 2e-3: add(1, 'scale', (np.round(S*1024)/1024).astype('<f4'), (5126, 'VEC3'))
        J['animations'].append({'name': name, 'channels': ch, 'samplers': sp})
    while len(B) % 4: B.append(0)
    J['buffers'] = [{'byteLength': len(B)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + bytes(B); open(dst, 'wb').write(raw); print(dst, len(raw), 'bytes, packed', len(gzip.compress(raw, 9)))
def quats(R):
    """Rotation matrices (n, 3, 3) to x y z w, without jumps."""
    o = []
    for m in R:
        t = np.trace(m)
        if t > 0: s = math.sqrt(t+1)*2; q = A((m[2,1]-m[1,2])/s, (m[0,2]-m[2,0])/s, (m[1,0]-m[0,1])/s, s/4)
        else: i = int(np.argmax(np.diag(m))); j, k = (i+1) % 3, (i+2) % 3; s = math.sqrt(max(1+m[i,i]-m[j,j]-m[k,k], 1e-12))*2; q = np.zeros(4); q[i] = s/4; q[j] = (m[j,i]+m[i,j])/s; q[k] = (m[k,i]+m[i,k])/s; q[3] = (m[k,j]-m[j,k])/s
        q = q/np.linalg.norm(q); o.append(-q if (o and q @ o[-1] < 0) or (not o and q[3] < 0) else q)
    return np.array(o)

def everything():
    J = build_jacket(); o = {}
    for p in (build_body(), J, build_buttons(J), build_scarf(), build_apron(), build_pants(), build_shoes(), build_head(), build_bao(), build_eyes(), build_lids(), build_brows(), build_lips(), build_mouth()): o[p.name] = p.done()
    paint_hair(); hair = [p.done() for p in build_hair().values()]
    for p in hair + [f(p) for p in hair for f in (under_hat, under_hood)] + [p.done() for p in (*build_hats().values(), *build_backs().values())]: o[p.name] = p
    return o
if __name__ == '__main__':
    out, folder, photos = (sys.argv[1:] + [None, None])[:3]; o = everything()
    dressed = ['body', 'jacket', 'apron', 'pants', 'shoes', 'scarf', 'head']; shade(o, lambda n: dressed if n != 'head_bao' else [])
    lo = {q.name: q for q in map(far, list(o.values())) if q}; print({k: (len(p.F), len(lo[k+'_lo'].F) if k+'_lo' in lo else 0) for k, p in o.items()})
    write({**o, **lo}, animate(), out)
    if folder: pictures(folder, photos)
