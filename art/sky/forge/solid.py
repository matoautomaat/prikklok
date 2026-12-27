"""FORGE, shapes as volumes. A Solid answers one question: how far is this place from my skin (below 0 = inside)? So shapes melt together
softly, are cut out of each other and get a crust, without anybody thinking about triangles. smithy.py makes the mesh. Only numpy and scipy.
    a figure is 1 high, x = its left, y = up from the ground, z = to the nose
  ball limb muscle box slab ring turned(profile) prism(outline) skin_of(mesh)          the clay
  melt(k, ...)  cut(a, b, k)  keep(a, b, k)  crust(a, gap, thick)                      how it goes together
  mirror  moved  bent                                                                 how it is placed
  human(...) skull(...)                                                               a body from a described skeleton
  smooth_line curl along lines_near noise fbm ridge step                              lines and clouds, for detail and for the paint"""
import numpy as np
from scipy.spatial import cKDTree as Tree
unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
step = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
arr = lambda a: np.asarray(a, float)

class Solid:
    def __init__(s, f, lo, hi): s.f, s.lo, s.hi = f, arr(lo), arr(hi)
    def __call__(s, P): return s.f(P)
    def far(s, P): return np.linalg.norm(np.maximum(np.maximum(s.lo-P, P-s.hi), 0), axis=1)   # to its box: cheap, never too much

# ------------------------------------------------------------------ the clay
def ball(at, r, turn=None):
    """A ball, or an egg with three radii. turn: 3x3, its own directions as rows."""
    at, r = arr(at), np.broadcast_to(arr(r), 3); R = np.eye(3) if turn is None else unit(arr(turn)); m = r.max()
    def f(P): q = (P-at) @ R.T; k = np.linalg.norm(q/r, axis=1); g = np.linalg.norm(q/r**2, axis=1); return np.where(k < 1e-6, -r.min(), k*(k-1)/np.maximum(g, 1e-9))
    return Solid(f, at-m, at+m)
def smooth_line(points, n=16):
    """A line that bends softly through the points (and through a second list, as radii)."""
    P = arr(points); P = P[:, None] if P.ndim == 1 else P; t = np.linspace(0, len(P)-1, n); i = np.clip(t.astype(int), 0, len(P)-2); u = (t-i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P)-1)]
    a, b, c, d = 2*g(i)-g(i+1), g(i), g(i+1), 2*g(i+1)-g(i); a = np.where((i > 0)[:, None], g(i-1), a); d = np.where((i < len(P)-2)[:, None], g(i+2), d); o = .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u**2+(3*b-a-3*c+d)*u**3); return o[:, 0] if arr(points).ndim == 1 else o
def limb(points, radii, flat=1., up=(0, 0, 1), n=None):
    """Flesh along a line, as thick as the radii say. flat < 1: thinner in the direction `up` (a blade, a rib, a strap)."""
    n = n or max(2, 4*(len(points)-1)+1); C = smooth_line(points, n); r = np.maximum(smooth_line(np.broadcast_to(arr(radii), len(points)) if np.ndim(radii) == 0 else np.interp(np.linspace(0, 1, len(points)), np.linspace(0, 1, len(radii)), radii), n), 1e-4)
    def f(P):
        best = np.full(len(P), 9.)
        for a, b, ra, rb in zip(C[:-1], C[1:], r[:-1], r[1:]):
            d = b-a; t = np.clip((P-a) @ d/max(d @ d, 1e-12), 0, 1); q = P-a-t[:, None]*d; R = ra+(rb-ra)*t
            if flat != 1: w = unit(arr(up)-unit(d)*(unit(d) @ arr(up))); h = q @ w; q = q-h[:, None]*w; best = np.minimum(best, (np.sqrt((q*q).sum(1)+(h/flat)**2)-R)*max(flat, .45)) # a little short of the truth: safe
            else: best = np.minimum(best, np.sqrt((q*q).sum(1))-R)
        return best
    m = r.max(); return Solid(f, C.min(0)-m, C.max(0)+m)
def muscle(a, b, r, belly=.5, flat=1., up=(0, 0, 1), bow=(0, 0, 0)):
    """Thin at both ends, thick at `belly` (0..1 of the way), pushed out sideways by bow."""
    a, b = arr(a), arr(b); t = np.array([0, belly*.5, belly, 1-(1-belly)*.5, 1]); return limb([a+(b-a)*k+arr(bow)*np.sin(np.pi*k) for k in t], [r*.35, r*.8, r, r*.72, r*.3], flat, up)
def box(at, half, round=.01, turn=None):
    at, h = arr(at), arr(half); R = np.eye(3) if turn is None else unit(arr(turn)); m = np.linalg.norm(h)
    def f(P): q = np.abs((P-at) @ R.T)-h+round; return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-round
    return Solid(f, at-m, at+m)
def ring(at, R, r, axis=(0, 1, 0), flat=1.):
    at, ax = arr(at), unit(arr(axis)); 
    def f(P): q = P-at; h = q @ ax; w = np.linalg.norm(q-h[:, None]*ax, axis=1)-R; return (np.hypot(w, h/flat)-r)*min(1, max(flat, .45))
    return Solid(f, at-R-r, at+R+r)
def flat_far(Q, p):
    """How far 2D points are from a closed outline, below 0 = inside."""
    Q, p = arr(Q), arr(p); d = np.full(len(p), 9.); ins = np.zeros(len(p), bool)
    for a, b in zip(Q, np.roll(Q, -1, 0)):
        e = b-a; w = p-a; t = np.clip(w @ e/max(e @ e, 1e-12), 0, 1); d = np.minimum(d, np.hypot(*(w-t[:, None]*e).T)); c = (a[1] > p[:, 1]) != (b[1] > p[:, 1]); ins ^= c & (p[:, 0] < (b[0]-a[0])*(p[:, 1]-a[1])/(b[1]-a[1]+1e-12)+a[0])
    return np.where(ins, -d, d)
def turned(outline, at=(0, 0, 0), axis=(0, 1, 0), round=0.):
    """A closed outline of (distance from the axis, height along it), turned round like clay on a wheel: bell, pot, gong, boss."""
    at, ax, O = arr(at), unit(arr(axis)), arr(outline); m = np.linalg.norm(O, axis=1).max()+round
    def f(P): q = P-at; h = q @ ax; return flat_far(O, np.c_[np.linalg.norm(q-h[:, None]*ax, axis=1), h])-round
    return Solid(f, at-m, at+m)
def prism(outline, axes='xy', depth=(-9, 9)):
    """A drawing seen from one side, pushed through everything: to cut with, or to say where a plate lies. axes: 'xy' front, 'zy' side, 'xz' top"""
    i, j = ('xyz'.index(c) for c in axes); k = 3-i-j; O = arr(outline); lo, hi = np.zeros(3), np.zeros(3); lo[[i, j]], hi[[i, j]] = O.min(0), O.max(0); lo[k], hi[k] = depth
    return Solid(lambda P: np.maximum(flat_far(O, P[:, [i, j]]), np.maximum(depth[0]-P[:, k], P[:, k]-depth[1])), lo, hi)
def skin_of(V, F, rim=None, cell=.006):
    """A mesh (a piece of the library) as clay, so it melts together with what you make. Its open rim is closed with a fan first."""
    from scipy import ndimage as nd; V, F = arr(V), np.asarray(F, int)
    if rim is not None and len(rim): V = np.r_[V, V[rim].mean(0)[None]]; F = np.r_[F, np.c_[rim, np.roll(rim, -1), np.full(len(rim), len(V)-1)]]
    A, B, C = (V[F[:, i]] for i in range(3)); n = np.maximum(1, np.ceil(np.sqrt(np.maximum(np.maximum(((A-B)**2).sum(1), ((B-C)**2).sum(1)), ((C-A)**2).sum(1)))/(cell*.6)).astype(int)); D = []
    for k in np.unique(n):
        i, j = np.meshgrid(np.arange(k+1), np.arange(k+1)); m = i+j <= k; b = np.c_[i[m], j[m], k-i[m]-j[m]]/k; g = n == k; D.append((A[g][:, None]*b[None, :, :1]+B[g][:, None]*b[None, :, 1:2]+C[g][:, None]*b[None, :, 2:]).reshape(-1, 3))
    D = np.concatenate(D); lo = V.min(0)-6*cell; N = np.ceil((V.max(0)+6*cell-lo)/cell).astype(int); wall = np.zeros(N, bool); wall[tuple(np.floor((D-lo)/cell).astype(int).T)] = True; full = nd.binary_fill_holes(nd.binary_closing(wall, iterations=2)|wall)
    X = lo+(np.argwhere(np.ones(N, bool))+.5)*cell; d = Tree(D).query(X)[0].reshape(N); core = nd.binary_erosion(full, iterations=1)&~wall; d = np.where(core, -d, d); near = wall|~(core|~full); d = np.where(near, nd.gaussian_filter(np.where(core, -d, d)*1., .6)-cell*.35, d); d = nd.gaussian_filter(d, .6)
    def f(P): q = (P-lo)/cell-.5; return nd.map_coordinates(d, q.T, order=1, mode='nearest')+np.linalg.norm(np.maximum(np.maximum(lo+cell-P, P-lo-(N-1)*cell), 0), axis=1)
    return Solid(f, V.min(0)-cell, V.max(0)+cell)

# ------------------------------------------------------------------ how it goes together
def melt(k, *parts):
    """All of them as one; where they meet the skin runs over softly, over about k."""
    parts = [p for p in parts if p is not None]
    def f(P):
        d = np.full(len(P), 9.)
        for p in parts:
            m = p.far(P) < d+k
            if not m.any(): continue
            a, b = d[m], p(P[m]); h = np.maximum(k-np.abs(a-b), 0)/max(k, 1e-9); d[m] = np.minimum(a, b)-h*h*k/4
        return d
    return Solid(f, np.min([p.lo for p in parts], 0)-k*.3, np.max([p.hi for p in parts], 0)+k*.3)
def cut(a, b, k=.004):
    def f(P): x, y = a(P), -b(P); h = np.maximum(k-np.abs(x-y), 0)/max(k, 1e-9); return np.maximum(x, y)+h*h*k/4
    return Solid(f, a.lo, a.hi)
def keep(a, b, k=.004):
    def f(P): x, y = a(P), b(P); h = np.maximum(k-np.abs(x-y), 0)/max(k, 1e-9); return np.maximum(x, y)+h*h*k/4
    return Solid(f, np.maximum(a.lo, b.lo-k), np.minimum(a.hi, b.hi+k))
def crust(body, where, gap=.004, thick=.012, rim=.004, wide=.012, k=.005):
    """A plate that follows the body: `gap` off the skin, `thick`, only inside `where` (a Solid, mostly a prism), with a fatter rounded rim."""
    def f(P):
        w = where(P); b = body(P); lip = rim*step(-wide, -wide*.35, w); x = np.abs(b-gap-thick/2)-thick/2-lip; h = np.maximum(k-np.abs(x-w), 0)/k; return np.maximum(x, w)+h*h*k/4
    e = gap+thick+rim+.003; return Solid(f, np.maximum(body.lo-e, where.lo-.003), np.minimum(body.hi+e, where.hi+.003))
def grown(a, by): return Solid(lambda P: a(P)-by, a.lo-by, a.hi+by)
def mirror(a): return Solid(lambda P: a(P*[-1, 1, 1]), a.hi*[-1, 0, 0]+a.lo*[0, 1, 1], a.lo*[-1, 0, 0]+a.hi*[0, 1, 1])
def both(a, k=.01): return melt(k, a, mirror(a))
def moved(a, at=(0, 0, 0), turn=None, size=1.):
    """turn: 3x3 matrix (columns = where its x, y, z go)"""
    R = np.eye(3) if turn is None else arr(turn); at = arr(at); c = np.array([[x, y, z] for x in (a.lo[0], a.hi[0]) for y in (a.lo[1], a.hi[1]) for z in (a.lo[2], a.hi[2])]) @ R.T*size+at; return Solid(lambda P: a((P-at) @ R/size)*size, c.min(0), c.max(0))
def bent(a, back, room=.05): return Solid(lambda P: a(back(P)), a.lo-room, a.hi+room)   # back: from the bent place to where it came from
def spin(axis, deg):
    a = unit(arr(axis)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K @ K

# ------------------------------------------------------------------ clouds and lines
def hashes(i, seed):
    i = i.astype(np.int64).astype(np.uint32); h = (i[:, 0]*np.uint32(374761393)) ^ (i[:, 1]*np.uint32(668265263)) ^ (i[:, 2]*np.uint32(2147483647)) ^ np.uint32(seed*1274126177 & 0xffffffff)
    for _ in range(2): h = (h ^ (h >> np.uint32(13)))*np.uint32(1274126177); h ^= h >> np.uint32(16)
    return (h & np.uint32(0xffffff))/16777216.
def noise(P, f, seed=0): # -1..1
    q = P*f+100; i = np.floor(q).astype(np.int64); t = q-i; t = t*t*(3-2*t); o = 0
    for a in range(8): d = np.array([a & 1, a >> 1 & 1, a >> 2 & 1]); o = o+np.prod(np.where(d, t, 1-t), 1)*hashes(i+d, seed)
    return o*2-1
def fbm(P, f, seed=0, oct=4): return sum(noise(P+k*3.7, f*2**k, seed+k)*.5**k for k in range(oct))/(2-.5**(oct-1))
def ridge(P, f, seed=0, oct=3): return sum((1-np.abs(noise(P+k*5.1, f*2**k, seed+k)))**2*.5**k for k in range(oct))/(2-.5**(oct-1))
def dents(P, f, seed=0):
    """Hammer blows: 0 between them, 1 in the middle of one."""
    q = P*f+100; i = np.floor(q).astype(np.int64); d = np.full(len(P), 9.)
    for a in range(27): o = np.array([a % 3, a//3 % 3, a//9])-1; c = i+o; p = c+np.stack([hashes(c, seed+k) for k in range(3)], 1); d = np.minimum(d, np.linalg.norm(q-p, axis=1))
    return np.clip(1-d/.75, 0, 1)
def curl(at, way, size, turn=1, round=1.6, n=60):
    """A line (n x 2) that sets off at an angle (radians) and rolls itself up: the stroke of a wave, a cloud, a flame."""
    t = np.linspace(0, 1, n); a = way+turn*(-.5*np.sin(np.pi*np.minimum(t*1.7, 1))+round*np.pi*2*np.maximum(t-.28, 0)**1.35/.72**1.35); s = size/n*(1.7-1.35*t); return arr(at)+np.c_[np.cumsum(np.cos(a)*s), np.cumsum(np.sin(a)*s)]
class lines_near:
    """Many lines at once: near = lines_near([line, ...], [width along it, ...]); d, w, t = near(P): how far, how wide the line is there, how far along it."""
    def __init__(s, lines, widths=None, gap=.0012):
        P, W, T = [], [], []
        for i, l in enumerate(lines):
            l = arr(l); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; m = max(2, int(q[-1]/gap)); x = np.linspace(0, q[-1], m); P.append(np.stack([np.interp(x, q, l[:, j]) for j in range(l.shape[1])], 1)); t = x/max(q[-1], 1e-9); T.append(t); w = 1. if widths is None else widths[i]; W.append(np.interp(t, np.linspace(0, 1, len(w)), w) if np.ndim(w) else np.full(m, float(w)))
        s.tree, s.W, s.T = Tree(np.concatenate(P)), np.concatenate(W), np.concatenate(T)
    def __call__(s, P): d, i = s.tree.query(P); return d, s.W[i], s.T[i]
def crack(a, b, seed=0, jag=.018, n=14, arms=2):
    """Broken lines from a to b with side arms -> [line, ...] (any number of directions; the first is the main one)"""
    r = np.random.default_rng(seed); a, b = arr(a), arr(b); t = np.linspace(0, 1, n)[:, None]; L = a+(b-a)*t+np.r_[np.zeros((1, len(a))), r.uniform(-1, 1, (n-2, len(a)))*jag, np.zeros((1, len(a)))]; out = [L]
    for k in range(arms): i = r.integers(n//4, n-2); d = unit(L[i+1]-L[i]); s = r.uniform(-1, 1, len(a)); s = unit(s-d*(s @ d)); out.append(crack(L[i], L[i]+(d*.6+s)*np.linalg.norm(b-a)*r.uniform(.16, .32), seed*7+k+1, jag*.6, 7, 0)[0])
    return out

# ------------------------------------------------------------------ a body from a described skeleton
HERO = dict(hips=(0, .525, 0), waist=(0, .605, .004), chest=(0, .715, -.004), neck=(0, .832, -.012), head=(0, .915, .008), shoulder=(.112, .795, -.012), elbow=(.165, .635, -.026), wrist=(.198, .492, .012), hand=(.205, .435, .030),
            hip=(.052, .505, 0), knee=(.066, .280, .010), ankle=(.074, .052, -.018), toe=(.092, .014, .075))
def bones_of(sk):
    """The same skeleton as text for the .pack (kit.py): hips spine chest neck head, arms al1-3, legs hl1-3; the right side is made by itself."""
    k = {**HERO, **sk}; p = lambda v: ' '.join(f'{x:.4f}' for x in arr(v)); h = arr(k['head'])
    return f"""hips - {p(k['hips'])}\nspine hips {p(k['waist'])}\nchest spine {p(k['chest'])}\nneck chest {p(k['neck'])}\nhead neck {p(h-[0, .035, 0])} > {p(h+[0, .06, 0])}
al1 chest {p(k['shoulder'])}\nal2 al1 {p(k['elbow'])}\nal3 al2 {p(k['wrist'])} > {p(k['hand'])}\nhl1 hips {p(k['hip'])}\nhl2 hl1 {p(k['knee'])}\nhl3 hl2 {p(k['ankle'])} > {p(k['toe'])}"""
def hand(wrist, to, r=.017, spread=1., bend=.35, claw=0., palm=(0, 0, 1), long=1.):
    """Palm, four fingers with swollen joints and a thumb. `to`: the middle of the palm; palm: the way the inside looks. -> (flesh, claws or None)"""
    w, t = arr(wrist), arr(to); d = unit(t-w); p = unit(arr(palm)-d*(arr(palm) @ d)); s = np.cross(d, p); L = np.linalg.norm(t-w)*.92*long; o, c = [limb([w, w+(t-w)*.5, t+d*r*.4], [r*.85, r*1.05, r*1.15], .55, p, 7)], []
    for i, (x, l) in enumerate(((-1.05, .86), (-.35, 1.), (.35, .95), (1.05, .76))):
        g = unit(d+s*x*.24*spread); q = [t+s*x*r*1.02+d*r*.1]; a = 0
        for k, m in enumerate((.42, .32, .26)): a += bend*(.6+.5*k); q.append(q[-1]+(g*np.cos(a)+p*np.sin(a))*L*l*m)
        f = r*.40*(1-.08*abs(x)); o.append(limb(q, [f*1.15, f*1.12, f, f*(.95 if claw else .72)], n=10))
        if claw: e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.6, q[-1]+e*claw*.5+p*claw*.05, q[-1]+e*claw*.9+p*claw*.42], [f*.95, f*.62, f*.06], n=9))
    g = unit(d*.55-s*.85+p*.55); q = [w+(t-w)*.45-s*r*.7, w+(t-w)*.45-s*r*1.2+g*L*.36, w+(t-w)*.45-s*r*1.2+g*L*.36+unit(g+d*.8+p*.2)*L*.42]; f = r*.46; o.append(limb(q, [f*1.4, f*1.1, f*(.95 if claw else .75)], n=9))
    if claw: e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.6, q[-1]+e*claw*.5+p*claw*.05, q[-1]+e*claw*.85+p*claw*.4], [f*.9, f*.6, f*.06], n=9))
    return melt(r*.35, *o), melt(.0005, *c) if c else None
def foot(ankle, toe, r=.026, claw=0., toes=5):
    a, t = arr(ankle), arr(toe); d = unit((t-a)*[1, 0, 1]); s = np.cross([0, 1, 0], d); L = np.linalg.norm((t-a)*[1, 0, 1]); g = lambda k, x, y: arr([a[0], 0, a[2]])+d*L*k+s*x+[0, y, 0]
    o = [limb([a, g(.02, 0, r*1.15), g(.55, 0, r*.95), g(.86, r*.15, r*.55)], [r*.82, r*1.02, r*.98, r*.8], n=12), ball(g(-.22, 0, r*.72), (r*.80, r*.74, r*.9)), limb([g(.72, -r*.55, r*.5), g(.72, r*.7, r*.5)], [r*.56, r*.5], n=3)]; c = []
    for i in range(toes):
        x = (i/(toes-1)-.5)*2; f = r*(.36-.10*(x > -.9)-.03*max(x, 0)); b, e = g(.88, x*r*1.0, r*.5), g(1.12-.10*max(x, 0)+(.05 if x < -.9 else 0), x*r*1.18, f*.95); o.append(limb([b, (b+e)/2+[0, f*.4, 0], e], [f*1.1, f*1.05, f], n=7))
        if claw: q = unit(e-b); c.append(limb([e-q*f*.4+[0, f*.2, 0], e+q*claw*.55+[0, f*.35, 0], e+q*claw+[0, -f*.55, 0]], [f*.8, f*.55, f*.06], n=8))
    return melt(r*.3, *o), melt(.0005, *c) if c else None
def human(sk={}, bulk=1., fat=0., gaunt=0., hands=dict(), feet=dict(), pose=None):
    """A bare body without a head, muscle by muscle over a skeleton. bulk 1 = strong man, .75 = slim, 1.35 = brute; gaunt 0..1 shows the ribs.
    sk: places that differ from HERO (left side; `pose`: places of the right side that differ, mirrored numbers). hands, feet: words for hand(), foot(), or None.
    -> flesh, claws (or None), and the skeleton as a dict"""
    K = {k: arr(v) for k, v in {**HERO, **sk}.items()}; m = bulk; X = arr([1, 0, 0]); Y = arr([0, 1, 0]); Z = arr([0, 0, 1]); w = K['shoulder'][0]/.112
    def side(K):
        S, E, W, H, Kn, A = (K[k] for k in ('shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle')); c, n, h, wa = K['chest'], K['neck'], K['hips'], K['waist']; o = []; q = []
        u, f = unit(E-S), unit(W-E); fr = unit(Z-u*(u @ Z)); out = unit(np.cross(u, fr)); out = out*(1 if out[0] > 0 else -1)
        o += [ball(S+out*.006*m-u*.004, arr([.036, .040, .038])*m), muscle(S+fr*.012, E+fr*.006, .0265*m, .55, bow=fr*.010*m), muscle(S-fr*.016, E-fr*.004, .0265*m, .42, bow=-fr*.010*m), limb([S, E, W], [.021*m, .0185*m, .0135*m**.5])]           # shoulder, biceps, triceps, the core
        ff = unit(Z-f*(f @ Z)); fo = np.cross(f, ff); fo = fo*(1 if fo[0] > 0 else -1); o += [muscle(E-u*.030+fo*.010, W, .0225*m, .34, bow=fo*.007*m), muscle(E-fo*.010, W-fo*.002, .0205*m, .30, bow=-fo*.004*m), ball(E-fr*.012, .0125*m**.5)]       # forearm: two bellies high up, thin at the wrist
        o += [muscle(c+[.012, .010, .052*m**.5], S+[-.012, -.012, .016], .038*m, .45, .62, Z, (0, -.006, .010*m)), muscle(c+[.020, .044, .036], S+[-.004, .004, .012], .024*m, .5, .7, Z)]                                                     # chest
        o += [muscle(wa+[.030*w, -.004, -.030], S+[-.012, -.038, -.018], .034*m, .74, .62, unit(arr([.6, 0, -.8])), (.012*m*w, 0, -.010)), muscle(n+[.008, .012, -.012], S+[-.004, .020, -.006], .024*m, .45, .85, Y, (0, .004, -.004)), muscle(c+[.022, .060, -.040], S+[-.024, -.02, -.034], .026*m, .5, .7, Z)] # back, neck to shoulder, blade
        for i in range(3): o.append(ball(wa+[.0165, .042-.036*i, .040+.006*m-.004*i+fat*.02], arr([.0165, .0175, .012])*m**.5))                                                                                      # belly
        o.append(muscle(wa+[.056*m**.5, .070, .004], h+[.062, .004, .010], .031*m**.7, .5, .6, X))                                                                                                                              # side
        l, s = unit(Kn-H), unit(A-Kn); o += [muscle(H+[.018, .032, .004], Kn+[.010, .012, .006], .0405*m, .42, bow=arr([.016, 0, .012])*m), muscle(H+[-.012, .008, .006], Kn+[-.012, .006, .008], .0375*m, .48, bow=arr([-.004, 0, .012])*m), muscle(H+[.002, .018, -.022], Kn+[0, -.004, -.014], .0375*m, .45, bow=arr([0, 0, -.014])*m), ball(H+[.008, .010, -.034], arr([.044, .046, .040])*m), ball(Kn+[-.014, .020, .008], .0175*m), ball(Kn+[0, 0, .012], arr([.0185, .021, .017])*m**.5)]
        o += [limb([H, Kn, A], [.034*m, .0235*m**.6, .0165*m**.4]), muscle(Kn+[.008, -.004, -.014], A+[.002, .036, -.006], .0265*m, .33, bow=arr([.006, 0, -.017])*m), muscle(Kn+[-.010, -.006, -.012], A+[-.004, .042, -.006], .0265*m, .38, bow=arr([-.007, 0, -.015])*m), muscle(Kn+[.006, -.016, .010], A+[.002, .018, .012], .0165*m, .3, bow=(0, 0, .003)), limb([A+[0, .075, -.020], A+[0, -.012, -.022]], [.0085, .0095]), ball(A+[-.013, .004, 0], .0085), ball(A+[.013, 0, -.002], .0085)] # shin; the calf lies behind the knee
        if hands is not None: a, b = hand(W, K['hand'], **{'r': .0195*m**.5, 'palm': unit(arr([-.55, 0, .3])), **hands}); o.append(a); q.append(b)
        if feet is not None: a, b = foot(A, K['toe'], **{'r': .026*m**.4, **feet}); o.append(a); q.append(b)
        return o, [x for x in q if x is not None]
    c, h, wa, n = K['chest'], K['hips'], K['waist'], K['neck']; mid = [limb([h-[0, .012, .004], wa, c, n-[0, .045, .006]], [.070*m**.4+fat*.05, .068*m**.4+fat*.085, .078*m**.6*w**.5, .056*m**.5], .78, Z, 14), ball(c+[0, .012, -.002], arr([.092*w, .078, .066])*m**.6), ball(h+[0, -.006, -.002], arr([.082, .050, .062])*m**.4), limb([c+[0, .07, -.012], n, K['head']-[0, .02, .004]], [.036*m, .0285*m, .029*m**.6], n=8)]
    if fat: mid.append(ball(wa+[0, -.012, .030], arr([.085, .085, .075])*(.6+fat)))
    L, q = side(K)
    if pose: R, q2 = side({**K, **{k: arr(v) for k, v in pose.items()}}); parts = L+[mirror(x) for x in R]; q = q+[mirror(x) for x in q2]
    else: parts = L+[mirror(x) for x in L]; q = q+[mirror(x) for x in q]
    b = melt(.012, *mid, *parts); line = lambda P: np.exp(-(P[:, 0]/.0045)**2)                                                                       # a groove down the middle, front and back
    def f(P):
        d = b(P); t = P[:, 1]; d = d+.0045*line(P)*step(h[1]+.02, h[1]+.06, t)*step(n[1]-.03, n[1]-.06, t)
        if gaunt: on = step(wa[1]+.02, wa[1]+.05, t)*step(c[1]+.075, c[1]+.05, t)*step(.115*w, .085*w, np.abs(P[:, 0])); d = d+gaunt*.0032*on*(.5+.5*np.sin((t+.35*np.abs(P[:, 0])-.12*np.abs(P[:, 2]))*2*np.pi/.0235))
        return d
    return Solid(f, b.lo, b.hi), melt(.0005, *q) if q else None, K
def skull(at, h=.125, jaw=1., brow=1., snout=0., cheek=1., open=0.):
    """A plain head to go on from: h = its height. snout 0..1 pulls mouth and nose forward; open: degrees the jaw hangs. Eyes: balls of your own at eyes_at(at, h)."""
    at = arr(at); g = lambda x, y, z: at+arr([x, y, z])*h; sn = snout*.34; o = [ball(g(0, .13, -.07), arr([.355, .37, .44])*h), limb([g(0, -.10, .10), g(0, -.22, .24+sn)], [.27*h, .19*h*(1+.15*snout)], .9, (0, 1, 0), 5), limb([g(-.17, .10, .315), g(0, .085, .365), g(.17, .10, .315)], [.075*h*brow, .085*h*brow, .075*h*brow], n=9)]
    o += [both(ball(g(.215, -.085, .235), arr([.10, .085, .11])*h*cheek), .01), limb([g(0, .06, .37), g(0, -.09, .47+sn), g(0, -.13, .41+sn)], [.042*h, .068*h, .055*h], n=9), both(ball(g(.055, -.125, .40+sn), .045*h), .005)]
    R = spin((1, 0, 0), open); piv = g(0, -.14, -.05); J = lambda x, y, z: (g(x, y, z)-piv) @ R.T+piv; o += [both(limb([J(.25, -.16, -.02), J(.20, -.36, .10), J(.07*jaw, -.44, .30+sn*.9), J(0, -.45, .33+sn*.9)], np.array([.085, .095, .088, .085])*h*jaw, n=11), .01), limb([J(0, -.33, .20), J(0, -.36, .27+sn*.9)], [.13*h, .10*h], n=4)]
    b = melt(.055*h, *o); eye = both(ball(g(.135, .005, .375), arr([.088, .062, .10])*h), .001); m = limb([g(-.13, -.262, .27+sn*.9), g(0, -.255, .43+sn), g(.13, -.262, .27+sn*.9)], np.array([.012, .016, .012])*h*(1+open*.2), n=11); return cut(cut(b, eye, .05*h), m, .02*h)
def eyes_at(at, h=.125): return arr(at)+arr([.135, .005, .318])*h, .060*h
