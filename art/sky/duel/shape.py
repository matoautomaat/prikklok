"""SIVARRE, THE TIDEGLASS DUELLIST - small tools to build an armoured figure from formulas: lofts, leaves and plates with colours and weights.
Everything original, by script; no mesh, photo or scan goes in. numpy only. The figure itself: build.py"""
import numpy as np
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
soft = lambda x, a, b: (lambda k: k*k*(3-2*k))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def mix(a, b, k): k = np.asarray(k, float)[..., None]; return np.asarray(a, float)*(1-k)+np.asarray(b, float)*k
def spline(x, xs, ys):
    """Smooth through the given rows (Catmull-Rom on uneven steps, no overshoot worth speaking of)."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float); y = ys.reshape(len(ys), -1); d = np.gradient(y, xs, axis=0); i = np.clip(np.searchsorted(xs, x, 'right')-1, 0, len(xs)-2); h = (xs[i+1]-xs[i])[:, None]; t = ((x-xs[i])[:, None])/h
    o = (2*t**3-3*t**2+1)*y[i]+(t**3-2*t**2+t)*h*d[i]+(3*t**2-2*t**3)*y[i+1]+(t**3-t**2)*h*d[i+1]; return o[:, 0] if ys.ndim == 1 else o
def grid(n, m): i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); a = (i*m+j).ravel(); return np.r_[np.c_[a, a+m, a+1], np.c_[a+1, a+m, a+m+1]]
class Mesh:
    def __init__(self, bones): self.bones = bones; self.by = {b[0]: i for i, b in enumerate(bones)}; self.parts = []
    def add(self, V, F, C, W, N=None):
        """W: (n, bones) weights, or the name of one bone. C: one colour (sRGB) or one for each point."""
        V = np.asarray(V, float); n = len(V); C = np.broadcast_to(np.asarray(C, float), (n, 3)).copy()
        if isinstance(W, str): w = np.zeros((n, len(self.bones))); w[:, self.by[W]] = 1; W = w
        if N is None:
            N = np.zeros_like(V); a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; f = np.cross(b-a, c-a)
            for k in range(3): np.add.at(N, F[:, k], f)
            key = np.round(V*5e3).astype(int); _, one = np.unique(key, axis=0, return_inverse=True); one = one.ravel(); S = np.zeros((one.max()+1, 3)); np.add.at(S, one, N); N = unit(S[one])   # the seam of a loft is no seam for the light
        self.parts.append((V, N, C, W, F)); return self
    def weights(self, n, **w): o = np.zeros((n, len(self.bones))); [o.__setitem__((slice(None), self.by[k]), v) for k, v in w.items()]; return o
    def done(self):
        V, N, C, W, F, k = [], [], [], [], [], 0
        for v, n, c, w, f in self.parts: V.append(v); N.append(n); C.append(c); W.append(w); F.append(f+k); k += len(v)
        V, N, C, W, F = map(np.concatenate, (V, N, C, W, F)); J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True)
        A, B, D = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; F = F[np.linalg.norm(np.cross(B-A, D-A), axis=1) > 1e-9]
        return V, N, C, J, w, F
def ring(P, side, fwd, rx, rz, sides, p=2.0, a0=0, a1=2*np.pi):
    """Rings along the points P: half widths rx and rz, p: 2 round, higher boxier."""
    a = np.linspace(a0, a1, sides+1); c, s = np.cos(a), np.sin(a); q = 2/p; c, s = np.sign(c)*np.abs(c)**q, np.sign(s)*np.abs(s)**q
    return (P[:, None]+np.asarray(rx)[:, None, None]*c[None, :, None]*side[:, None]+np.asarray(rz)[:, None, None]*s[None, :, None]*fwd[:, None]), a
def out(V, F, mid):
    """Every triangle looks away from the line of middles."""
    A, B, D = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; m = (A+B+D)/3; near = mid[np.argmin(((m[:, None]-mid[None])**2).sum(-1), 1)]; return F if (np.cross(B-A, D-A)*(m-near)).sum() > 0 else F[:, ::-1]
def loft(P, rx, rz, sides=10, fwd=(0, 0, 1), p=2.0, cap=(True, True), n=None):
    """-> V, F, t (0..1 along, for each point), a (angle). Points and widths are made smooth when n is given."""
    P, rx, rz = np.asarray(P, float), np.asarray(rx, float), np.asarray(rz, float)
    if n: x = np.linspace(0, 1, n); k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k /= k[-1]; rx, rz, P = spline(x, k, rx), spline(x, k, rz), spline(x, k, P)
    T = unit(np.gradient(P, axis=0)); f = np.broadcast_to(np.asarray(fwd, float), P.shape); side = unit(np.cross(f, T)); f = np.cross(T, side); V, a = ring(P, side, f, np.maximum(rx, 1e-4), np.maximum(rz, 1e-4), sides, p); m = len(P); k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k /= max(k[-1], 1e-9)
    t = np.repeat(k, sides+1); A = np.tile(a, m); V = V.reshape(-1, 3); F = grid(m, sides+1); F = out(V, F, P)
    for end, yes in ((0, cap[0]), (m-1, cap[1])):
        if not yes: continue
        i = len(V); V = np.r_[V, P[end][None]]; t = np.r_[t, k[end]]; A = np.r_[A, 0]; r = end*(sides+1)+np.arange(sides+1); f2 = np.c_[r[:-1], r[1:], np.full(sides, i)]; d = np.cross(V[f2[0, 1]]-V[f2[0, 0]], V[i]-V[f2[0, 0]]) @ T[end]; F = np.r_[F, f2 if (d > 0) == (end > 0) else f2[:, ::-1]]
    return V, F, t, A
def leaf(f, n, m, flip=False): # f(u, v) -> (k, 3)
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); u, v = u.ravel(), v.ravel(); F = grid(n, m); return f(u, v), F[:, ::-1] if flip else F, u, v
def plate(f, n, m, thick=.018, flip=False):
    """A leaf with an edge: the outer skin, and a rim that turns inward so that it has body. f(u, v) -> places; u across, v along. The rim is a second part, for its own hard light."""
    V, F, u, v = leaf(f, n, m, flip); A, B, D = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; N = np.zeros_like(V); g = np.cross(B-A, D-A)
    for k in range(3): np.add.at(N, F[:, k], g)
    N = unit(N); I = np.arange(n*m).reshape(n, m); e = np.r_[I[:, 0], I[-1, 1:], I[-2::-1, -1], I[0, -2:0:-1], I[0, 0]]; rim = np.r_[V[e], V[e]-N[e]*thick]; k = len(e); i = np.arange(k-1); R = np.r_[np.c_[i, i+1, i+k], np.c_[i+1, i+k+1, i+k]]
    mid = V.mean(0); a, b, d = rim[R[:, 0]], rim[R[:, 1]], rim[R[:, 2]]; R = R if (np.cross(b-a, d-a)*((a+b+d)/3-mid)).sum() > 0 else R[:, ::-1]
    return (V, F, u, v), (rim, R, np.r_[u[e], u[e]], np.r_[v[e], v[e]])
