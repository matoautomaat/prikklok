"""ECHO ISLES - tools for the two giants up high (donderwiek.py, holle.py), on top of _raw.py: blades, plates and horns that Blender can lay flat
however small they are, and a larger picture."""
import functools, numpy as np, kit, _raw_giants as _raw
from _raw import path, unit
kit.clean = functools.partial(kit.clean, size=1024)                        # a giant fills the whole screen: a larger picture than an animal has
_flat = _raw.unwrap; _raw.unwrap = lambda P, FW, V, F, own, scale, at, face: _flat(P, FW, V, F, own, scale, at if np.size(at) == 3 else None, face) # somebody without eyes
V = lambda *a: np.array(a, float); left = lambda f: (lambda p, c: f(p, c)*(p[:, 0] > 0)); right = lambda f: (lambda p, c: f(p, c)*(p[:, 0] < 0))
def blade(b, name, root, tip, wide, skin, front=(0, 0, 1), sag=.0, cup=.18, n=6, m=2, both=True, light=0, grow=.55, thick=.012, fine=False):
    """One feather as a blade: from root to tip, `wide` across at its widest (at `grow` of its length), hollow side to the front. light: a quill that gives light, so thick."""
    for s in (1, -1) if both else (1,):
        k = V(s, 1, 1); a, t = V(*root)*k, V(*tip)*k; d = t-a; f = unit(V(*front)*k-unit(d)*(unit(d) @ (V(*front)*k))); x = np.cross(unit(d), f); L = np.linalg.norm(d); down = V(0, -1, 0)*sag*L
        def at(u, v): w = wide*(.32+.68*np.sin(np.pi/2*min(1, v/grow)) if v < grow else np.sqrt(max(0, 1-((v-grow)/(1.004-grow))**1.7))); q = (u-.5)*2; return a+d*v+down*v*v*(1-.4*v)+x*q*w*.5+f*(1-q*q)*cup*wide*.5
        P = np.array([[at(i/m, j/n) for j in range(n+1)] for i in range(m+1)]); U, T = np.meshgrid(np.linspace(0, 1, m+1), np.linspace(0, 1, n+1), indexing='ij'); up = (1-(2*U-1)**2)*np.minimum(1, 6*(1-T))*thick*.5; I = np.arange((m+1)*(n+1)).reshape(m+1, n+1); o, r, u_, l = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F = np.r_[np.c_[o, r, u_], np.c_[o, u_, l]]
        for h in (1, -1):                                                  # its front and its back: two leaves that meet at the edge
            Q = P+f*(h*up)[..., None]; c = np.cross(Q.reshape(-1, 3)[F[:, 1]]-Q.reshape(-1, 3)[F[:, 0]], Q.reshape(-1, 3)[F[:, 2]]-Q.reshape(-1, 3)[F[:, 0]]); g = F if (c @ f).sum()*h > 0 else F[:, ::-1]; b.piece(name, Q.reshape(-1, 3), g, np.c_[U.ravel(), T.ravel()], skin, fine=fine, turn=False)
            if light:
                R, G = [], []
                for j, v in enumerate((.04, .3, .56, .82)): y = at(.5, v)+f*h*(thick*.5+.003); k = light*(1, 1, .75, .1)[j]; R += [y-x*k, y+x*k]
                for j in range(3): G += [[2*j, 2*j+1, 2*j+3], [2*j, 2*j+3, 2*j+2]]
                c = np.cross(R[1]-R[0], R[3]-R[0]) @ f*h; b.piece('quill', R, np.array(G) if c > 0 else np.array(G)[:, ::-1], np.zeros((8, 2)), 'light', turn=False)
def spike(b, name, pts, rad, skin, n=5, more=2, fine=False):
    """A small horn, open where it stands in the skin: Blender can lay it flat, however small it is."""
    A, R, T = path(pts, rad, more); D = unit(np.gradient(A, axis=0)); a = unit(np.cross(D[0], [.3, .2, .9])); X, F = [], []
    for p, d, r in zip(A[:-1], D, R):
        a = unit(a-d*(a @ d)); c = np.cross(d, a); X += [p+(a*np.cos(w)+c*np.sin(w))*r for w in np.arange(n)/n*2*np.pi]
    X.append(A[-1]); m = len(A)-1
    for j in range(m):
        for i in range(n): o, k = j*n+i, j*n+(i+1) % n; F += [[o, k, m*n]] if j == m-1 else [[o, k, k+n], [o, k+n, o+n]]
    b.piece(name, X, F, np.c_[np.zeros(len(X)), np.r_[np.repeat(T[:-1], n), 1]], skin, fine=fine, turn=False)
def on(b, p, out=.0, way=(0, 0, -1)):
    """Where you meet the flesh when you go `way` from here; then `out` above it."""
    p = np.array(p, float); way = unit(V(*way)); X = p[:, None]+way*np.arange(0, .4, .003)[None, :, None]; d = b.field(X.reshape(-1, 3)).reshape(len(p), -1) < 0; q = X[np.arange(len(p)), d.argmax(1)]; return q+b.slope(q)*out
def plate(b, name, f, nu, nv, skin, out, fine=False, inside=None, thick=.02):
    """A bent plate: f(u, v) -> place; `out` = the way its outer side looks. An outer leaf, an inner leaf `thick` behind it (skin `inside`; its name ends in _in), and a rim."""
    P = np.array([[f(i/nu, j/nv) for j in range(nv+1)] for i in range(nu+1)], float); gu, gv = np.gradient(P, axis=0), np.gradient(P, axis=1); n = unit(np.cross(gu, gv)); o = np.array([[out(p) for p in r] for r in P]) if callable(out) else np.broadcast_to(V(*out), P.shape); n = n*np.where((n*o).sum(-1, keepdims=True) < 0, -1, 1)
    I = np.arange(P.shape[0]*P.shape[1]).reshape(P.shape[:2]); a, r, u, l = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F = np.r_[np.c_[a, r, u], np.c_[a, u, l]]; X = P.reshape(-1, 3); N = n.reshape(-1, 3); Q = np.stack(np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1), indexing='ij'), -1).reshape(-1, 2)
    turned = (np.cross(X[F[:, 1]]-X[F[:, 0]], X[F[:, 2]]-X[F[:, 0]])*N[F[:, 0]]).sum() < 0; F = F[:, ::-1] if turned else F; b.piece(name, X, F, Q, skin, fine=fine, turn=False); Y = X-N*thick; b.piece(name+'_in', Y, F[:, ::-1], Q, inside or skin, fine=fine, turn=False)
    ring = np.r_[I[:-1, 0], I[-1, :-1], I[1:, -1][::-1], I[0, 1:][::-1]]; k = len(ring); E = [t for i in range(k) for t in ([i, (i+1) % k, i+k], [(i+1) % k, (i+1) % k+k, i+k])]; R = np.r_[X[ring], Y[ring]]; E = np.array(E); c = np.cross(R[E[:, 1]]-R[E[:, 0]], R[E[:, 2]]-R[E[:, 0]]); m = R[E].mean(1)-X.mean(0)
    b.piece(name, R, E if (c*m).sum() > 0 else E[:, ::-1], np.ones((2*k, 2)), 'rim', fine=fine, turn=False)
