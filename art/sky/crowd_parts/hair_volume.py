"""WOLKENTUIN - hair as one closed soft body: a mass round the skull plus locks, added up as distances in space, a skin round the sum, and that skin
made simple. So the outline is round, tips taper, nothing hangs loose and you never see between two pieces. Every triangle knows its lock, so the
painted strands run along the lock. Places as in hair_kit.py: (turn, height in degrees, metres out)."""
import os, functools, ctypes, subprocess, tempfile, numpy as np
from head_shape import unit, step, quads, head_mesh
from face_paint import uv, curve
import hair_kit as K
HAIR = K.HAIR
SHAPE = [(1.40 + .142 * np.sin(np.radians(q)), .1235 * np.cos(np.radians(q)) ** .93, .166 * np.cos(np.radians(q)) ** .90, .138 * np.cos(np.radians(q)) ** .90) for q in (90, 87, 82, 74, 64, 52, 40, 28, 14, 0)] + [(1.350, .124, .164, .138)]
@functools.lru_cache(None)
def _q():
    return built(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'people_parts', 'qem.c')).read())
def fewer(V, F, n, w=None, rim=1.):
    p = lambda a: a.ctypes.data_as(ctypes.c_void_p); V = np.ascontiguousarray(V, 'f8').copy(); F = np.ascontiguousarray(F, '<i4').copy(); w = np.ones(len(V), 'f4') if w is None else np.ascontiguousarray(w, 'f4').copy()
    m = _q().simplify(p(V), len(V), p(F), len(F), p(w), int(n), ctypes.c_double(1e-5), ctypes.c_double(rim), None); F = F[:m]; j, g = np.unique(F, return_inverse=True); return V[j], g.reshape(-1, 3)
LOCK = r"""
#include <math.h>
#include <stdlib.h>
/* one lock (n points P, across B, outwards O, along T, half width w, half thickness t) added softly to the field D (nx ny nz, from lo, cell h) */
void lock(float *D, const int *N, const float *lo, float h, int n, const float *P, const float *B, const float *O, const float *T, const float *w, const float *t, float k) {
  int a[3], b[3]; float mx = 0, sg = 0; for (int i = 0; i < n; i++) { if (w[i] > mx) mx = w[i]; if (t[i] > mx) mx = t[i]; } mx += .012f;
  for (int j = 0; j < 3; j++) { float u = 9, v = -9; for (int i = 0; i < n; i++) { if (P[3*i+j] < u) u = P[3*i+j]; if (P[3*i+j] > v) v = P[3*i+j]; } a[j] = (int)floorf((u-mx-lo[j])/h); b[j] = (int)ceilf((v+mx-lo[j])/h)+1; if (a[j] < 0) a[j] = 0; if (b[j] > N[j]) b[j] = N[j]; if (a[j] >= b[j]) return; }
  int sx = b[0]-a[0], sy = b[1]-a[1], sz = b[2]-a[2]; float *Q = malloc(sizeof(float)*sx*sy*sz); for (int i = 0; i < sx*sy*sz; i++) Q[i] = .05f;
  for (int i = 0; i < n-1; i++) { const float *p = P+3*i, *p1 = p+3, *bb = B+3*i, *oo = O+3*i, *tt = T+3*i; float e[3] = {p1[0]-p[0], p1[1]-p[1], p1[2]-p[2]}, l = e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+1e-12f; int c[3], d[3]; float r_ = fmaxf(fmaxf(w[i], w[i+1]), fmaxf(t[i], t[i+1])) + .012f;
    for (int j = 0; j < 3; j++) { c[j] = (int)floorf((fminf(p[j],p1[j])-r_-lo[j])/h); d[j] = (int)ceilf((fmaxf(p[j],p1[j])+r_-lo[j])/h)+1; if (c[j] < a[j]) c[j] = a[j]; if (d[j] > b[j]) d[j] = b[j]; }
    for (int x = c[0]; x < d[0]; x++) for (int y = c[1]; y < d[1]; y++) for (int z = c[2]; z < d[2]; z++) { float r[3] = {lo[0]+x*h-p[0], lo[1]+y*h-p[1], lo[2]+z*h-p[2]}, u = (r[0]*e[0]+r[1]*e[1]+r[2]*e[2])/l; u = u < 0 ? 0 : u > 1 ? 1 : u; for (int j = 0; j < 3; j++) r[j] -= u*e[j];
      float ww = w[i]*(1-u)+w[i+1]*u, hh = t[i]*(1-u)+t[i+1]*u, m = fminf(ww,hh), g = (r[0]*bb[0]+r[1]*bb[1]+r[2]*bb[2])/ww, o = (r[0]*oo[0]+r[1]*oo[1]+r[2]*oo[2])/hh, q = (r[0]*tt[0]+r[1]*tt[1]+r[2]*tt[2])/m; q = sqrtf(g*g+o*o+q*q); float s = sqrtf(r[0]*r[0]+r[1]*r[1]+r[2]*r[2])*(1-1/fmaxf(q,.05f)); float *f = Q+((x-a[0])*sy+(y-a[1]))*sz+(z-a[2]); if (q < .05f) s = -m; if (s < *f) *f = s; } }
  for (int x = 0; x < sx; x++) for (int y = 0; y < sy; y++) for (int z = 0; z < sz; z++) { float *f = D+((size_t)(x+a[0])*N[1]+(y+a[1]))*N[2]+(z+a[2]), q = Q[(x*sy+y)*sz+z], v = k-fabsf(*f-q); v = v < 0 ? 0 : v; *f = fminf(*f,q)-v*v/(4*k); }
  free(Q); }"""
@functools.lru_cache(None)
def _l():
    return built(LOCK, '-ffast-math')
def built(text, *more):
    """C text -> the finished library, kept in the temporary folder"""
    import hashlib; d = os.path.join(tempfile.gettempdir(), 'crowd_c'); os.makedirs(d, exist_ok=True); so = f"{d}/{hashlib.sha1(text.encode()).hexdigest()[:16]}.so"
    if not os.path.exists(so): c = f'{d}/{os.getpid()}.c'; open(c, 'w').write(text); subprocess.run(['cc', '-O3', *more, '-shared', '-fPIC', '-o', c + '.so', c, '-lm'], check=True); os.replace(c + '.so', so)
    return ctypes.CDLL(so)
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
smax = lambda a, b, k: np.maximum(a, b) + np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
def skin_of(D, o, h):
    """a skin round everything where D < 0 (one point per cell, in the middle of its crossings)"""
    n = D.shape; I = D < 0; c = np.zeros([k - 1 for k in n], bool); allin = np.ones_like(c); P = np.zeros(c.shape + (3,), 'f4'); W = np.zeros(c.shape, 'f4'); sl = lambda k: (slice(None, -1), slice(1, None))[k]
    for i in range(8): q = I[sl(i & 1), sl(i >> 1 & 1), sl(i >> 2)]; c |= q; allin &= q
    c &= ~allin; Q = []
    for ax in range(3):
        A = D[tuple(slice(None, -1) if k == ax else slice(None) for k in range(3))]; B = D[tuple(slice(1, None) if k == ax else slice(None) for k in range(3))]; x = np.argwhere((A < 0) != (B < 0)); a, b = A[tuple(x.T)], B[tuple(x.T)]; t = a / (a - b); p = x.astype('f4'); p[:, ax] += t; u, v = [k for k in range(3) if k != ax]
        ring = []
        for du, dv in ((-1, -1), (0, -1), (0, 0), (-1, 0)): y = x.copy(); y[:, u] += du; y[:, v] += dv; ok = ((y >= 0) & (y < np.array(c.shape))).all(1); z = np.where(ok[:, None], y, 0); r = np.ravel_multi_index(z.T, c.shape); np.add.at(P.reshape(-1, 3), r[ok], p[ok]); np.add.at(W.ravel(), r[ok], 1); ring.append(np.where(ok, r, -1))
        R = np.stack(ring, 1); f = (a < 0) ^ (ax == 1); R = np.where(f[:, None], R, R[:, ::-1]); Q.append(R[(R >= 0).all(1)])
    Q = np.concatenate(Q); j, g = np.unique(Q, return_inverse=True); g = g.reshape(-1, 4); V = P.reshape(-1, 3)[j] / W.ravel()[j][:, None] * h + o; return V, np.r_[g[:, [0, 1, 2]], g[:, [0, 2, 3]]]
KEEP = {} # near and light version come from the same sums
class Vol(K.Hair):
    CELL = .0036
    def __init__(s, p, far=False): super().__init__(p, far, SHAPE); s.m = []; s.L = []; s.n = (1400, 162); s.done = None; s.low = 1.2; s.made = HAIR
    def on(s, a, L, o=0.): return s.P(a, s.at(a, L), o)
    def mass(s, hem, n=0, depth=.006, open=None, out=0., wave=(0., 0., 0.), zig=0., bump=None, tile='lock', shade=1.): s.m.append(dict(hem=hem, n=n, depth=depth, open=open, out=out, wave=wave, zig=zig, tile=tile, shade=shade, ph=s.rng.random() * .5)); s.low = min(s.low, s.at(0, min(hem(b) for b in range(-180, 181, 10)) - zig) - .02)
    def tube(s, P, w, t, k=.0045, tile='lock', shade=1.):
        """a lock along the points P; w, t: half width and half thickness at every point"""
        P = np.asarray(P, float); n = len(P); T = unit(np.gradient(P, axis=0)); O = s.out(P); O = unit(O - T * (O * T).sum(1, keepdims=True)); s.L.append(dict(P=P, B=np.cross(T, O), O=O, T=T, w=np.broadcast_to(w, n).astype(float), t=np.broadcast_to(t, n).astype(float), k=k, tile=tile, shade=shade)); s.low = min(s.low, P[:, 1].min() - .02)
    def flow(s, pts, w, t=None, form=(.55, 1., 1., .8, .45, .12), n=None, wave=(0., 0., 0., 0.), **k):
        """a lock along places (turn, height, out)"""
        A = np.array([(*q, 0.)[:3] for q in pts], float); A[:, 0] = np.degrees(np.unwrap(np.radians(A[:, 0]))); n = n or max(5, int(len(A) * 2.5)); C = curve(A, n + 1); u = np.linspace(0, 1, n + 1); f = step(.05, .35, u); C[:, 0] += f * wave[0] * np.sin(6.283 * wave[2] * u + wave[3]); C[:, 2] += f * wave[1] * np.cos(6.283 * wave[2] * u + wave[3]); g = np.interp(u, np.linspace(0, 1, len(form)), form); s.tube([s.on(*c) for c in C], w * g, (t or w * .55) * np.maximum(g, .3), **k)
    def wisp(s, a0, l0, a1, l1, w, lift=.008, t=.012, sink=-.008, belly=.006, bend=0., form=(.6, 1., 1., .82, .5, .14), n=7, wave=(0., 0., 0., 0.), **k):
        a, l, u = s.way((a0, l0) if np.ndim(a0) == 0 else a0, (a1, l1), n, bend); o = sink * (1 - u) ** 2 + belly * 4 * u * (1 - u) + lift * u ** 2.2; f = step(.1, .4, u); a = a + f * wave[0] * np.sin(6.283 * wave[2] * u + wave[3]); o = o + f * wave[1] * np.cos(6.283 * wave[2] * u + wave[3]); g = np.interp(u, np.linspace(0, 1, len(form)), form); s.tube([s.on(x, y, q) for x, y, q in zip(a, l, o)], w / 2 * g, t * np.maximum(g, .35), **{q: v for q, v in k.items() if q in ('k', 'tile', 'shade')})
    def comb(s, S, w, t=.010, out=0., mid=.004, sink=-.006, tip=0., wave=(0., 0., 0.), n=9, form=(.8, 1., 1., 1., .9, .6), **k):
        """locks side by side, each from place to place (or by way of a third)"""
        for i, q in enumerate(S):
            a, l, u = s.way(q[0] if len(q) == 2 else (*q[0], q[1]), q[-1], n); ph = i * .55; f = step(.1, .45, u); o = out + sink * (1 - step(0, .3, u)) + mid * np.sin(np.pi * u) + tip * step(.7, 1, u) + f * wave[1] * np.cos(6.283 * wave[2] * u + ph); a = a + f * wave[0] * np.sin(6.283 * wave[2] * u + ph); g = np.interp(u, np.linspace(0, 1, len(form)), form); s.tube([s.on(x, y, z) for x, y, z in zip(a, l, o)], (w[i] if np.ndim(w) else w) / 2 * g, t * np.maximum(g, .4), **k)
    def ball(s, a, L, r, o=-.4, tile='curl', k=.006, squash=.85, shade=1.):
        """a round curl, r big, its middle o x r out of the big shape"""
        c = s.on(a, L, 0.) if np.ndim(a) == 0 else np.asarray(a, float); n = s.out(c); s.L.append(dict(ball=c + n * r * o, r=r, n=n, k=k, tile=tile, spin=s.rng.random() * 6.28, q=squash, shade=shade)); s.low = min(s.low, c[1] - r - .015)
    # ------------------------------------------------------------------------------------------------ the sums
    def _mass(s, m, X, Y, Z):
        a = np.degrees(np.arctan2(X, Z + .004)); t = s.top - 1.40; L = np.where(Y > 1.40, np.degrees(np.arcsin(np.clip((Y - 1.40) / t, 0, 1))), (Y - 1.40) / .0033); W, A, B = (np.interp(Y, s.y, s.t[:, k]).astype('f4') for k in range(3)); D = np.where(Z > -.004, A, B); q = ((np.abs(X) / np.maximum(W, .004)) ** 2.15 + (np.abs(Z + .004) / np.maximum(D, .004)) ** 2.15) ** (1 / 2.15); r = np.hypot(X, Z + .004); d = r * (1 - 1 / np.maximum(q, .05)); d = np.maximum(d, (Y - s.top) * 1.)
        ph = (a + m['wave'][0] * np.sin(6.283 * m['wave'][2] * (88 - L) / 180 + a * .03) * step(70, 20, L)) * (m['n'] or 24) / 360 + m['ph'] + 40; g = np.abs(np.sin(np.pi * ph)); d = d - m['out'] - m['wave'][1] * np.sin(6.283 * m['wave'][2] * (88 - L) / 180 + 1 + a * .03) * step(70, 20, L)
        if m['n']: d = d - m['depth'] * (g ** .7 - .6) * step(84, 55, L)
        hem = np.interp(a, np.arange(-180, 181, 6), [m['hem'](b) for b in range(-180, 181, 6)]); d = smax(d, (hem - m['zig'] * (g - .5) - L) * np.where(L > 0, .0023, .0033), .008); io = None
        if m['open'] is not None: # a dict: another window on their left (1) than on their right (-1)
            w = lambda R: (lambda R: np.maximum(np.abs(X) - np.interp(Y, R[:, 0], R[:, 1]), np.interp(Y, R[:, 0], R[:, 2]) - Z))(np.array(sorted(R))); io = w(m['open']) if not isinstance(m['open'], dict) else np.where(X > 0, w(m['open'][1]), w(m['open'][-1])); d = smax(d, -io, .007)
        return d.astype('f4'), ph, np.clip((88 - L) / (88 - hem + 4), 0, 1), io
    @staticmethod
    def _lock(l, X):
        """distance to a lock, and where on it: across in metres, along 0..1"""
        if 'ball' in l: r = X - l['ball']; h = r @ l['n']; q = np.sqrt((r ** 2).sum(-1) + (1 / l['q'] ** 2 - 1) * h * h); return q - l['r'], None, None
        P, n = l['P'], len(l['P']); best = np.full(len(X), 9., 'f4'); U = np.zeros(len(X), 'f4'); Vv = np.zeros(len(X), 'f4')
        for i in range(n - 1):
            e = P[i + 1] - P[i]; r = X - P[i]; t = np.clip(r @ e / (e @ e), 0, 1); r = r - t[:, None] * e; w = l['w'][i] * (1 - t) + l['w'][i + 1] * t; h = l['t'][i] * (1 - t) + l['t'][i + 1] * t; b, o, c = r @ l['B'][i], r @ l['O'][i], r @ l['T'][i]; m = np.minimum(w, h); q = np.sqrt((b / w) ** 2 + (o / h) ** 2 + (c / m) ** 2); d = np.sqrt((r ** 2).sum(-1)) * (1 - 1 / np.maximum(q, .05)); k = d < best; best = np.where(k, d, best); U = np.where(k, b, U); Vv = np.where(k, (i + t) / (n - 1), Vv)
        return best, U, Vv
    def field(s):
        h = s.CELL; lo = np.array([-.215, max(s.low, .78), -.215]); hi = np.array([.215, 1.62, .235])
        n = ((hi - lo) / h).astype(int) + 1; ax = [lo[k] + np.arange(n[k]) * h for k in range(3)]; X, Y, Z = np.meshgrid(*[a.astype('f4') for a in ax], indexing='ij'); D = np.full(X.shape, .05, 'f4')
        for m in s.m: # only where it can be
            W, A, B = (np.interp(ax[1], s.y, s.t[:, k]).astype('f4')[None, :, None] + abs(m['out']) + m['depth'] + abs(m['wave'][1]) + .012 for k in range(3)); k = (np.abs(X) < W) & (Z < A) & (Z > -B) & (Y < s.top + .02); D[k] = smin(D[k], s._mass(m, X[k], Y[k], Z[k])[0], .006)
        for l in s.L:
            if 'P' in l:
                K_ = [np.ascontiguousarray(l[k], 'f4') for k in ('P', 'B', 'O', 'T', 'w', 't')]; N_ = np.array(D.shape, 'i4'); lo_ = np.array(lo, 'f4'); _l().lock(D.ctypes.data_as(ctypes.c_void_p), N_.ctypes.data_as(ctypes.c_void_p), lo_.ctypes.data_as(ctypes.c_void_p), ctypes.c_float(h), len(l['P']), *[q.ctypes.data_as(ctypes.c_void_p) for q in K_], ctypes.c_float(l['k'])); continue
            c, r = l['ball'][None], l['r']; a = np.clip(((c.min(0) - r - .012 - lo) / h).astype(int), 0, n - 1); b = np.clip(((c.max(0) + r + .012 - lo) / h).astype(int) + 2, 1, n); sl = tuple(slice(i, j) for i, j in zip(a, b)); G = np.stack([X[sl], Y[sl], Z[sl]], -1); sh = G.shape[:3]; G = G.reshape(-1, 3); d = s._lock(l, G)[0]
            D[sl] = smin(D[sl], d.reshape(sh).astype('f4'), l['k'])
        return D, lo, h
    def skin(s):
        D, o, h = (None if s.far and s.p.get('style') == 'waves' else KEEP.get(s.p.get('id'))) or s.field(); KEEP.clear(); KEEP[s.p.get('id')] = D, o, h; from scipy.ndimage import map_coordinates, gaussian_filter
        if s.far: D = gaussian_filter(D, 1.2)[::2, ::2, ::2] - .0060; h = h * 2 # who stands far away: the big shape only
        V, F = skin_of(D, o, h); g = np.gradient(D, h); s.grad = lambda P: unit(np.stack([map_coordinates(q, ((P - o) / h).T, order=1, mode='nearest') for q in g], 1)); from scipy.spatial import cKDTree
        A, N, f = head_mesh(s.p, False); w = np.random.default_rng(1).dirichlet((1, 1, 1), 24); Q = np.concatenate([(A[f] * c[None, :, None]).sum(1) for c in w]); M = np.concatenate([(N[f] * c[None, :, None]).sum(1) for c in w]); d, i = cKDTree(Q).query(V, distance_upper_bound=.2); i = np.minimum(i, len(Q) - 1); inside = ((V - Q[i]) * M[i]).sum(1) < (-.017 if s.far else -.010)
        y = V[:, 1]; r = np.hypot(V[:, 0], V[:, 2] + .012); inside |= (y < 1.25) & (r < s.p['neck'] * .95); inside |= (y < 1.165) & ((V[:, 0] / np.interp(y, [1.0, 1.08, 1.165], [.092, .100, .075])) ** 2 + ((V[:, 2]) / np.interp(y, [1.0, 1.08, 1.165], [.066, .070, .052])) ** 2 < 1)    # skull, neck and breast fill it
        F = F[~inside[F].all(1)]; import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; k = sp.coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(V),) * 2); c = cc(k, False)[1]; z = np.bincount(c[F[:, 0]], minlength=c.max() + 1); F = F[z[c[F[:, 0]]] > max(300, .04 * len(F)) / (4 if s.far else 1)]; j, g2 = np.unique(F, return_inverse=True); return V[j], g2.reshape(-1, 3)
    def finish(s, dense=None):
        """the skin with s.n triangles, painted lock by lock"""
        if s.done: return
        V, F = dense or s.skin(); s.dense = (V, F); w = 1 + 1.2 * step(.02, .12, V[:, 2]); V, F = fewer(V, F, s.n[1 if s.far else 0], w, .15 if s.far else .6); C = V[F].mean(1); m = len(F); best = np.full(m, 9.); who = np.full(m, -1); X = V[F].reshape(-1, 3)
        for i, l in enumerate(s.L): d = s._lock(l, C)[0]; k = d < best - .0005; best[k] = d[k]; who[k] = i
        U = np.zeros((m, 3, 2)); S = np.ones((m, 3)); 
        for i, q in enumerate(s.m):
            d, ph, v, io = s._mass(q, *C.T); k = (d < best) if i == 0 else (d < best) ; best[k] = d[k]; who[k] = -2 - i; k = who == -2 - i
            if k.any(): _, p, v, io = s._mass(q, *V[F[k]].reshape(-1, 3).T); r_ = 5 if s.far else 2.5; p = p / r_; f = np.floor(ph[k] / r_).repeat(3); U[k] = uv(q['tile'], np.clip(p - f, .03, .97), np.clip(v, .02, .98)).reshape(-1, 3, 2); S[k] = q['shade'] * (1 if io is None or s.far else (1 - .42 * step(.012, .001, np.abs(io)) * step(.0, .02, .10 - V[F[k]].reshape(-1, 3)[:, 2])).reshape(-1, 3))
        for i, l in enumerate(s.L):
            k = who == i
            if not k.any(): continue
            P = V[F[k]].reshape(-1, 3)
            if 'ball' in l: n = l['n']; e = unit(np.cross([0, 1, .01], n)); f = np.cross(n, e); r = (P - l['ball']) / (l['r'] * 1.12); a, b = r @ e, r @ f; c_, s_ = np.cos(l['spin']), np.sin(l['spin']); U[k] = uv(l['tile'], np.clip(.5 + .5 * (a * c_ - b * s_), 0, 1), np.clip(.5 + .5 * (a * s_ + b * c_), 0, 1)).reshape(-1, 3, 2)
            else: _, a, b = s._lock(l, P); w_ = l['w'].max(); wide = max(w_, .046 if s.far else .026); j = (i * .618 % 1 - .5) * .9 * (1 - w_ / wide); U[k] = uv(l['tile'], np.clip(.5 + .46 * a / wide + j, .03, .97), np.clip(b, .02, .98)).reshape(-1, 3, 2) # strands keep their width: on a thin lock you see a part of the picture. (All of it on one triangle gave squares in squares)
            S[k] *= l['shade']
        key = np.c_[F.ravel(), np.repeat(who, 3)]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); P = V[F.ravel()[first]]; N = s.grad(P); G = inv.reshape(-1, 3); n = np.zeros((len(V), 3)); [np.add.at(n, F[:, i], np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])) for i in range(3)]; n = unit(n)[F.ravel()[first]]; n = n * np.sign((n * N).sum()); N = unit(n + N * (0. if s.far else 1.)); e = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); G = G if (e * N[G].mean(1)).sum() > 0 else G[:, ::-1]; s.add(P, N, G, U.reshape(-1, 2)[first], S.ravel()[first], s.made); s.done = True
