"""WOLKENTUIN - the beast of spell 57, Hound of the Deep: an own design, made here from formulas, nothing taken over. A giant hound of black stone that only ever comes
out of the floor as far as its shoulders: head, neck, mane of plates, and two paws. Written to web/sky/assets/spell/hound.pack (combat/hound_body.js reads it).

  python3 art/sky/spells/hound.py        needs numpy, scipy, meshoptimizer; afterwards: node art/sky/files.mjs

Metres; x = its left, y = up from the floor, z = where it looks. Bones: 0 body, 1 neck, 2 head, 3 jaw, 4 left paw, 5 right paw. An arm hangs between body and paw,
so a paw can lie on the floor while the rest is still under it. Beside the shape one small picture that fits on itself on all sides: cracks and grain of the stone."""
import gzip, json, os, struct, ctypes as ct, numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); DST = f'{HERE}/../../../web/sky/assets/spell/hound.pack'
R = np.random.default_rng(57); unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); sm = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
PIVOT = [[0, 0, 0], [0, .85, -.45], [0, 2.02, .02], [0, 1.86, .42], [1.3, 0, 1.25], [-1.3, 0, 1.25]]

# ------------------------------------------------------------------ shapes as distances: below 0 is inside
def ball(p, at, r, tilt=0):
    q = p-np.array(at); r = np.array(r, float)
    if tilt: c, s = np.cos(tilt), np.sin(tilt); q = np.c_[q[:, 0], q[:, 1]*c-q[:, 2]*s, q[:, 1]*s+q[:, 2]*c]
    k = np.linalg.norm(q/r, axis=1); return (k-1)*r.min()*np.where(k > 1, 1, 1)
def rod(p, a, b, ra, rb, flat=1.0):
    a, b = np.array(a, float), np.array(b, float); d = b-a; t = np.clip(((p-a) @ d)/(d @ d), 0, 1); q = p-(a+t[:, None]*d); q = q*[1, 1/flat, 1]; return np.linalg.norm(q, axis=1)*min(1, flat)-(ra+(rb-ra)*t)*min(1, flat)
def join(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def cut(a, b, k): h = np.clip(.5-.5*(a+b)/k, 0, 1); return a+(-b-a)*h+k*h*(1-h)
mirror = lambda p: np.c_[np.abs(p[:, 0]), p[:, 1:]]
class Plates:
    """Stone that broke into plates: how high the plate lies that a point belongs to, and how near its edge is."""
    def __init__(self, step, lo, hi, seed):
        r = np.random.default_rng(seed); n = int(np.prod((np.array(hi)-lo)/step)); self.c = r.uniform(lo, hi, (n, 3)); self.h = r.uniform(-1, 1, n); self.t = cKDTree(self.c)
    def __call__(self, p, high, gap): d, i = self.t.query(p, 2); e = d[:, 1]-d[:, 0]; return -high*self.h[i[:, 0]]+gap*(1-sm(e, 0, .09))
BIG, FINE = Plates(.36, [-2, -2, -2], [2, 4, 3], 3), Plates(.2, [-2, -1, -1], [2, 4, 3], 4)

EYES = [((.8, 2.52, 1.5), .15, .062, (.29, 2.36, .86)), ((1.1, 2.5, .98), .115, .05, (.4, 2.34, .62)), ((.62, 2.95, 1.3), .085, .038, (.2, 2.5, .72))]; SOCKET = []          # six: three on each side, the last one high on the brow
FOUND = []
def trunk(p):
    q = mirror(p)
    d = ball(q, (.42, .42, -.75), (1.0, .98, .85)); d = join(d, ball(q, (0, .45, -.1), (.86, .8, .62)), .35); d = join(d, rod(q, (.35, -.9, -.6), (.35, -1.6, -.6), .95, .8), .4)
    d = join(d, rod(q, (0, .95, -.5), (0, 1.95, .02), .76, .5), .4)
    h = ball(q, (0, 2.27, .3), (.54, .45, .6)); h = join(h, rod(q, (0, 2.2, .7), (0, 2.15, 1.5), .35, .275, .86), .16)                                # skull, muzzle
    h = join(h, ball(q, (.36, 2.06, .42), (.25, .27, .42)), .12); h = join(h, rod(q, (.12, 2.53, .74), (.45, 2.46, .5), .1, .1), .1)                     # cheeks, heavy brow
    h = join(h, ball(q, (.0, 2.27, 1.58), (.17, .125, .13)), .07); h = join(h, rod(q, (.17, 2.1, 1.42), (.2, 2.02, .8), .1, .12), .07)                    # nose, lips
    h = join(h, rod(q, (0, 2.56, .25), (0, 2.42, 1.0), .07, .05), .1)                                                                                    # ridge over the muzzle
    for at, w, t in SOCKET: h = cut(h, ball(q, at, (w*1.05, t*1.5, w*1.05)), .04)
    h = cut(h, ball(q, (.085, 2.29, 1.69), (.04, .035, .07)), .02)
    h = np.maximum(h, -(q[:, 1]-1.9)*-1*0+(1.93+.05*sm(q[:, 2], .9, 1.5)-q[:, 1])*np.where(q[:, 2] > .5, 1, 0)-np.where(q[:, 2] > .5, 0, 9))             # the roof of the mouth is flat
    h = cut(h, ball(q, (0, 1.92, .92), (.2, .13, .58)), .04); d = join(d, h, .16); d = cut(d, ball(q, (0, 1.84, .6), (.23, .2, .5)), .05)
    face = sm(q[:, 2], .3, .8)*sm(q[:, 1], 1.7, 1.95)
    return d+BIG(p, .045, .035)*(1-face)+FINE(p, .008, .006)*face
def jaw(p):
    q = mirror(p); d = rod(q, (.17, 1.79, .42), (.1, 1.78, 1.38), .15, .1, .9); d = join(d, rod(q, (0, 1.74, .6), (0, 1.76, 1.42), .14, .12, .8), .1); d = join(d, ball(q, (.3, 1.86, .4), (.13, .2, .2)), .1)
    d = np.maximum(d, q[:, 1]-1.87-.04*sm(q[:, 2], .9, 1.45)); d = cut(d, ball(q, (0, 1.9, .9), (.14, .09, .5)), .03); return d+FINE(p, .012, .008)
def arm(p):                                                                                                                                         # the left one; the right one is its mirror
    d = rod(p, (1.24, .3, .95), (1.18, .98, .1), .3, .4); d = join(d, rod(p, (1.18, .98, .1), (.75, .55, -.55), .42, .5), .2); d = join(d, ball(p, (1.3, .24, 1.25), (.42, .3, .46)), .15)
    for i, (x, z) in enumerate([(-.33, .36), (-.12, .52), (.12, .52), (.34, .36)]):
        a = np.array([1.3+x*.7, .25, 1.25+z*.55]); b = np.array([1.3+x*1.12, .15, 1.25+z*1.12]); m = (a+b)/2+[0, .14, 0]; d = join(d, join(rod(p, a, m, .16, .165), rod(p, m, b, .165, .13), .06), .05)
    return np.maximum(d, -p[:, 1]-.02)+BIG(p*1.3, .03, .03)*sm(p[:, 1], .3, .5)+FINE(p, .012, .008)

# ------------------------------------------------------------------ a skin round it: one point in every cell that the skin goes through
def skin(f, lo, hi, s):
    lo = np.array(lo, float); n = np.ceil((np.array(hi)-lo)/s).astype(int)+1; I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); D = f(lo+I*s).reshape(n); c = n-1
    P, W = np.zeros((*c, 3)), np.zeros(c); cell = np.stack(np.meshgrid(*[np.arange(k) for k in c], indexing='ij'), -1).astype(float); C = [(x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1)]; g = lambda o: D[o[0]:o[0]+c[0], o[1]:o[1]+c[1], o[2]:o[2]+c[2]]
    for a in C:
        for k in range(3):
            if a[k]: continue
            b = list(a); b[k] = 1; u, v = g(a), g(b); m = (u < 0) != (v < 0); t = np.where(m, u/np.where(m, u-v, 1), 0); P += m[..., None]*(np.array(a)+t[..., None]*(np.array(b)-a)); W += m
    has = W > 0; num = np.full(c, -1); num[has] = np.arange(has.sum()); V = lo+(cell[has]+P[has]/W[has][:, None])*s; F = []
    for k in range(3):
        i, j = (k+1) % 3, (k+2) % 3; q = [slice(1, -1)]*3; q[k] = slice(0, -1); r = list(q); r[k] = slice(1, None); u, v = D[tuple(q)], D[tuple(r)]; at = np.argwhere((u < 0) != (v < 0))+[0 if x == k else 1 for x in range(3)]
        ins = D[tuple(at.T)] < 0; e = np.eye(3, dtype=int); w = [num[tuple((at-a).T)] for a in (e[i]*0, e[i], e[i]+e[j], e[j])]; w = np.stack(w, 1); w = np.where(ins[:, None], w, w[:, ::-1]); F += [w[:, [0, 1, 2]], w[:, [0, 2, 3]]]
    F = np.concatenate(F); F = F[(F >= 0).all(1)]
    for _ in range(3): d = f(V); V = V-d[:, None]*slope(f, V, s*.3)*.7
    return V, F
def slope(f, V, e=.012): return unit(np.stack([f(V+np.eye(3)[k]*e)-f(V-np.eye(3)[k]*e) for k in range(3)], 1))
def fewer(V, F, N, t):
    import meshoptimizer; from meshoptimizer.simplifier import lib
    run = lib.meshopt_simplifyWithAttributes; z, vp = ct.c_size_t, ct.c_void_p; run.restype = z; run.argtypes = [vp, vp, z, vp, z, z, vp, z, vp, z, vp, z, ct.c_float, ct.c_uint, vp]
    v, a, w, i = np.ascontiguousarray(V, 'f4'), np.ascontiguousarray(N, 'f4'), np.array([.25]*3, 'f4'), np.ascontiguousarray(F.ravel(), 'u4'); d = np.zeros(len(i), 'u4')
    n = run(d.ctypes.data, i.ctypes.data, len(i), v.ctypes.data, len(v), 12, a.ctypes.data, 12, w.ctypes.data, 3, None, t*3, 1.0, 0, None); F = d[:n].reshape(-1, 3).astype(int); u, k = np.unique(F, return_inverse=True); return V[u], k.reshape(-1, 3), N[u]

# ------------------------------------------------------------------ everything goes in one heap: place, direction, bones, and four numbers: mask, glow, shade, kind (0 stone 1 horn 2 eye 3 tooth)
heap = []
def put(V, F, N=None, bone=(0, 0), w=None, mask=0., glow=0., shade=1., kind=0):
    V = np.asarray(V, float); F = np.asarray(F, int)
    if N is None: V = V[F].reshape(-1, 3); F = np.arange(len(V)).reshape(-1, 3); N = np.repeat(unit(np.cross(V[1::3]-V[::3], V[2::3]-V[::3])), 3, 0)                         # with hard edges
    n = len(V); f = lambda a: np.broadcast_to(np.asarray(a, float), n); b = [np.broadcast_to(np.asarray(x, int), n) for x in bone]; heap.append(dict(V=V, F=F, N=N, a=b[0], b=b[1], w=f(0 if w is None else w), M=np.stack([f(mask), f(glow), f(shade), f(kind/3)], 1)))
def flip(V, F, N): return V*[-1, 1, 1], F[:, ::-1], None if N is None else N*[-1, 1, 1]
def both(V, F, N=None, bone=(0, 0), swap=None, **k):
    put(V, F, N, bone, **k); m = {4: 5}; put(*flip(np.asarray(V, float), np.asarray(F, int), N), tuple(m.get(b, b) if np.isscalar(b) else np.vectorize(lambda x: m.get(x, x))(b) for b in bone), **k)
def shade(f, V, N): return np.clip(.25+.75*np.mean([np.clip(f(V+N*h)/h, 0, 1) for h in (.06, .15, .32)], 0), 0, 1)
def horn(path, r, n=6, ridge=.12):                                                                                                                      # a tube that ends in a point
    path = np.array(path, float); T = unit(np.gradient(path, axis=0)); V, m = [], len(path); s = unit(np.cross(T[0], [.2, 1, .1]))
    for i in range(m-1): s = unit(s-(s @ T[i])*T[i]); q = np.cross(T[i], s); k = r[i]*(1+ridge*(i % 2)); V += [path[i]+k*(s*np.cos(a)+q*np.sin(a)) for a in np.arange(n)/n*2*np.pi]
    V.append(path[-1]); F = [[i*n+j, i*n+(j+1) % n, (i+1)*n+j] for i in range(m-2) for j in range(n)]+[[i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j] for i in range(m-2) for j in range(n)]+[[(m-2)*n+j, (m-2)*n+(j+1) % n, (m-1)*n] for j in range(n)]
    V = np.array(V); F = np.array(F); c = V[F].mean(1); near = path[cKDTree(path).query(c)[1]]; g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); F[((c-near)*g).sum(1) < 0] = F[((c-near)*g).sum(1) < 0][:, ::-1]; return V, F
def curve(*p, n=10): p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]; return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
def smoothed(V, F): N = np.zeros_like(V); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); [np.add.at(N, F[:, k], g) for k in range(3)]; return unit(N)

def main():
    for a, w, t, b in EYES:                                                                                                                             # where a look from outside meets the head
        a, b = np.array(a), np.array(b); d = unit(b-a); k = 0.
        while trunk((a+d*k)[None])[0] > .002 and k < 3: k += max(.002, trunk((a+d*k)[None])[0]*.5)
        FOUND.append((a+d*k, w, t))
    SOCKET.extend((a+unit(slope(trunk, a[None], .08)[0])*.02, w, t) for a, w, t in FOUND)
    # ---- trunk and head
    V, F = skin(trunk, (-1.75, -1.3, -1.8), (1.75, 2.95, 1.95), .045); N = slope(trunk, V, .02); V, F, N = fewer(V, F, N, 3000); q = mirror(V)
    head = sm(V[:, 1]+V[:, 2]*.55, 1.7, 2.25); neck = sm(V[:, 1]-V[:, 2]*.25, .75, 1.35); top = head > .001; a, b, w = np.where(top, 1, 0), np.where(top, 2, 1), np.where(top, head, neck)
    # the mask: a black face with a hard edge: forehead, eyes and muzzle, running down in points under the eyes
    edge = lambda p: (lambda q: np.minimum.reduce([(q[:, 2]-.36-.32*q[:, 0]+.16*np.sin(q[:, 1]*17+q[:, 0]*5))*1., 2.66-q[:, 1]-.0*q[:, 0], q[:, 1]-1.98+.3*np.clip(q[:, 2]-.75, 0, 1)]))(mirror(p))
    mask = np.clip(.5+edge(V)*2.2, 0, 1); throat = sm(-(ball(q, (0, 1.9, .72), (.24, .2, .75))), -.06, .02)*sm(q[:, 2], .2, .4)*(q[:, 1] < 2.06)*(np.abs(N[:, 1]+.3) < 1.4)
    put(V, F, N, (a, b), w, mask, throat, shade(trunk, V, N))
    # ---- jaw
    V, F = skin(jaw, (-.6, 1.4, .1), (.6, 2.2, 1.65), .032); N = slope(jaw, V, .015); V, F, N = fewer(V, F, N, 520); inside = sm(N[:, 1], .2, .7)*sm(.25-np.abs(V[:, 0]), 0, .12)*sm(V[:, 1], 1.74, 1.8)
    put(V, F, N, (3, 3), 0, .75, inside*sm(-V[:, 2], -1.35, -.6), shade(jaw, V, N)*.9)
    # ---- arms
    V, F = skin(arm, (.1, -.15, -1.2), (2.05, 1.6, 2.15), .045); N = slope(arm, V, .02); V, F, N = fewer(V, F, N, 760); both(V, F, N, (0, 4), w=sm(V[:, 2], -.35, .85), shade=shade(arm, V, N))
    # ---- horns: a great pair laid back along the neck, a small one before it
    for p, r in [(curve((.27, 2.6, .42), (.5, 3.05, .3), (.86, 3.2, -.35), (.98, 2.78, -1.12), n=12), np.linspace(.15, .03, 12)), (curve((.44, 2.48, .4), (.68, 2.62, .28), (.86, 2.6, -.02), (.98, 2.44, -.4), n=7), np.linspace(.085, .02, 7))]:
        V, F = horn(p, r, 7); t = cKDTree(p).query(V)[1]/(len(p)-1); both(V, F, smoothed(V, F), (2, 2), glow=.0+.55*sm(t, .7, 1), shade=.45+.5*t, kind=1)
    for at, tip, wide in [((.47, 2.46, .1), (.92, 3.0, -.5), .27)]:                                                                                            # ears, torn, laid back
        at, tip = np.array(at), np.array(tip); d = tip-at; s = unit(np.cross(d, [.5, 1, .2]))*wide; u = unit(np.cross(s, d))*.07; V = [at-s, at+s, at+d*.5+s*.75+u*.4, at+d*.62+s*.28, tip, at+d*.45-s*.7, at+d*.3+u, at+d*.2-u*2]
        F = [[0, 6, 5], [0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6], [4, 5, 6], [0, 5, 7], [0, 7, 1], [1, 7, 2], [2, 7, 3], [3, 7, 4], [4, 7, 5]]; both(V, F, None, (2, 2), shade=.7)
    # ---- eyes: almonds of ember, drawn up at the outside
    for at, w, t in FOUND:
        n = slope(trunk, at[None]+.0, .12)[0]; n = unit(n*[1, .5, 1]+[0, 0, .2]); s = unit(np.cross([0, 1, 0], n)); s = unit(s+np.array([0, .42, 0])); u = np.cross(n, s); c = at+n*.012
        ring = [c+s*w*np.cos(k)*(1.12 if np.cos(k) > 0 else 1)+u*t*np.sin(k)*(1.15 if np.sin(k) < 0 else .55) for k in np.arange(10)/10*2*np.pi]; V = np.array(ring+[c+n*w*.22]); F = np.array([[i, (i+1) % 10, 10] for i in range(10)])
        if np.cross(V[1]-V[0], V[10]-V[0]) @ n < 0: F = F[:, ::-1]
        both(V, F, np.repeat(n[None], 11, 0), (2, 2), mask=np.r_[np.zeros(10), 1], glow=np.r_[np.full(10, .75), 1], kind=2)
    # ---- teeth: jagged, bright as the inside
    def tooth(x, y, z, long, r, up, bone, lean=0):
        a = np.array([x, y, z]); tip = a+np.array([lean*.25, long*up, .1*long]); V = [a+[r, -up*.04, 0], a+[0, -up*.04, r], a+[-r, -up*.04, 0], a+[0, -up*.04, -r], tip]; F = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
        if up > 0: F = [f[::-1] for f in F]
        both(V, F, None, bone, glow=np.tile([.42, .42, 1.], 4), kind=3)
    for z, l, r in [(1.5, .16, .042), (1.36, .34, .062), (1.2, .13, .042), (1.06, .2, .05), (.92, .13, .045), (.79, .18, .046), (.66, .11, .04)]: tooth(.245-.13*sm(np.array(z), 1.2, 1.56)-.02, 1.955+.03*(z > 1.1), z, l, r, -1, (2, 2))
    for z, l, r in [(1.42, .27, .056), (1.27, .12, .04), (1.13, .17, .045), (.99, .11, .04), (.85, .15, .042), (.72, .1, .04)]: tooth(.2-.1*sm(np.array(z), 1.15, 1.48)-.02, 1.86, z, l, r, 1, (3, 3))
    tooth(.055, 1.98, 1.57, .12, .034, -1, (2, 2)); tooth(.045, 1.89, 1.47, .1, .03, 1, (3, 3))
    # ---- the mane: plates of stone that stand out backward, row after row, larger down the neck
    for row, (t, n, big) in enumerate([(.98, 7, .34), (.72, 9, .46), (.44, 10, .56), (.12, 10, .62)]):
        mid = np.array([0, .95+t*1.05, -.5+t*.56]); ax = unit(np.array([0, 1., .5]))
        for i in range(n):
            k = (i+.5*(row % 2)-(n-1)/2)/n*4.6; o = np.array([np.sin(k), .25*np.cos(k), -np.cos(k)]); o = unit(o-(o @ ax)*ax); far = 0.
            while far < 2 and trunk((mid+o*far)[None])[0] < 0: far += .02
            at = mid+o*(far-.07); g = big*(.8+.45*R.random()); out = unit(o*1.0-ax*.12+np.array([0, .25+.3*R.random(), -.55])); s = unit(np.cross(out, o)+R.normal(0, .15, 3)); u = np.cross(s, out); w = g*(.3+.1*R.random()); th = .055+.03*R.random()
            V = np.array([at-s*w-u*th, at+s*w-u*th, at+s*w+u*th, at-s*w+u*th, at+out*g*.55-s*w*.8+u*th*.6, at+out*g*.62+s*w*.72+u*th*.6, at+out*g*.6-u*th*.9, at+out*g+s*w*(R.random()-.5)*.8]); F = np.array([[0, 6, 1], [3, 2, 4], [2, 5, 4], [4, 5, 7], [0, 3, 4], [0, 4, 6], [1, 6, 5], [1, 5, 2], [6, 4, 7], [6, 7, 5]])
            c = V.mean(0); g2 = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); bad = ((V[F].mean(1)-c)*g2).sum(1) < 0; F[bad] = F[bad][:, ::-1]; W = [0, 1] if row > 2 else [1, 2] if row < 2 else [1, 1]
            put(V, F, None, tuple(W), .5, glow=np.where(np.isin(F.ravel(), [0, 1, 2, 3]), .35, 0), shade=np.where(np.isin(F.ravel(), [0, 1, 2, 3]), .35, .95), kind=0)
    # ---- claws
    for x, z in [(-.33, .36), (-.12, .52), (.12, .52), (.34, .36)]:
        a = np.array([1.3+x*1.14, .17, 1.25+z*1.3]); d = unit(np.array([x*.7, 0, z])); p = curve(a, a+d*.16+[0, .09, 0], a+d*.32+[0, .02, 0], a+d*.38+[0, -.15, 0], n=5); V, F = horn(p, np.linspace(.085, .03, 5), 5, 0); t = cKDTree(p).query(V)[1]/4; both(V, F, smoothed(V, F), (4, 4), glow=.5*(1-t), shade=.6+.4*t, kind=1)
    write()

def stone(n=128):
    """Fits on itself: cracks between plates (red), and grain (green)."""
    y, x = np.mgrid[0:n, 0:n]/n; P = np.c_[x.ravel(), y.ravel()]; r = np.random.default_rng(8)
    def cells(k, warp):
        c = (np.stack(np.meshgrid(np.arange(k), np.arange(k)), -1).reshape(-1, 2)+r.uniform(.05, .95, (k*k, 2)))/k; al = np.concatenate([c+[i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); q = P+warp*np.c_[np.sin(P[:, 1]*2*np.pi*3)+.6*np.sin(P[:, 1]*2*np.pi*7+1), np.cos(P[:, 0]*2*np.pi*2)+.6*np.sin(P[:, 0]*2*np.pi*6)]
        d, i = cKDTree(al).query(q, 2); return (d[:, 1]-d[:, 0])*k, i[:, 0] % (k*k)
    a, i = cells(4, .018); b, j = cells(9, .012); hi = r.random(16)[i]; crack = np.clip(np.minimum(a*1.6, .22+b*1.5+.9*(hi > .42)), 0, 1); g = .5+.28*(r.random(81)[j]-.5)+.3*(hi-.5)-.22*(1-np.clip(b*4, 0, 1)); g += r.normal(0, .03, len(g)); f = lambda v: np.clip(v*63, 0, 63).round().astype('u1')*4
    return n, np.stack([f(crack), f(g)])
def write():
    for h in heap:                                                                                                                                     # the muzzle of a hound is short
        k = ((h['a'] == 2) | (h['a'] == 3))*1.; z = h['V'][:, 2]; h['V'][:, 2] = np.where((k > 0) & (z > .62), .62+(z-.62)*.8, z)
    at, P = 0, {k: [] for k in 'VNabwM'}; I = []
    for h in heap: I.append(h['F']+at); at += len(h['V']); [P[k].append(h[k]) for k in P]
    I = np.concatenate(I); P = {k: np.concatenate(v) for k, v in P.items()}; order, first = np.unique(I.ravel(), return_index=True); order = order[np.argsort(first)]; new = np.zeros(at, int); new[order] = np.arange(len(order)); I = new[I]; P = {k: v[order] for k, v in P.items()}
    lo, step = P['V'].min(0), 1/2048; Q = np.round((P['V']-lo)/step).astype(int); N = P['N']; k = np.abs(N).sum(1, keepdims=True); o = N[:, :2]/k; s = np.where(o < 0, -1, 1); o = np.where(N[:, 2:] < 0, (1-np.abs(o[:, ::-1]))*s, o); o = np.round((o+1)*127.5).astype(int)
    small = lambda a: ((lambda a: ((a-np.r_[0, a[:-1]]) & 255).astype('u1').tobytes())(np.asarray(a).astype(int))); large = lambda a: (lambda d: (d & 255).astype('u1').tobytes()+(d >> 8).astype('u1').tobytes())((lambda a: (a-np.r_[0, a[:-1]]) & 65535)(np.asarray(a).astype(int)))
    n, tex = stone(); js = json.dumps({'points': len(Q), 'index': I.size, 'step': step, 'low': [round(float(x), 5) for x in lo], 'pivot': PIVOT, 'stone': n}, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = b'HND1'+struct.pack('<I', len(js))+js+b''.join([*(large(Q[:, i]) for i in range(3)), small(o[:, 0]), small(o[:, 1]), small(P['a']), small(P['b']), small(np.round(P['w']*255)), *(small(np.round(np.clip(P['M'][:, i], 0, 1)*255)) for i in range(4)), large(I.ravel()), small(tex[0].ravel()), small(tex[1].ravel())])
    z = gzip.compress(raw, 9, mtime=0); open(DST, 'wb').write(z); print(f'{len(I)} triangles, {len(Q)} points, {len(z)/1000:.0f} kB; per piece', [len(h["F"]) for h in heap[:4]], 'low', lo, 'high', P['V'].max(0))
if __name__ == '__main__': main()
