"""FORGE, places on the picture: every piece is cut open into few flat charts, each gets the room it deserves, and all are laid close together.
xatlas (MIT, free: pip install xatlas) does the cutting and the packing. Without it smithy.py falls back to Blender's own, which fills far less.
  charts(V, F)               one piece -> a place for every corner, a chart number for every triangle; 1 = as long as on the body
  seen(V, F, rays)           0..1 per triangle: how much of it anybody can see from where players stand (from the side and above counts, from below little)
  lay(uv, chart, size, gap)  all charts as tight as they go on one picture -> places 0..1, how full it is"""
import numpy as np
def area(X, F):
    X = np.c_[X, np.zeros(len(X))] if X.shape[1] == 2 else X; a, b, c = (X[F[:, i]] for i in range(3)); return np.linalg.norm(np.cross(b-a, c-a), axis=1)/2
def loose(F, n):
    """Which triangles hang together (they share a point) -> a number for each"""
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; e = np.r_[F[:, :2], F[:, 1:3]]; of = cc(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; return np.unique(of[F[:, 0]], return_inverse=True)[1]
def charts(V, F):
    import xatlas; a = xatlas.Atlas(); a.add_mesh(V.astype('f4'), F.astype('u4')); o = xatlas.ChartOptions(); o.max_cost = 4; o.max_iterations = 4; a.generate(o, xatlas.PackOptions()); at, I, uv = a[0]; I = I.astype(int); uv = uv*[a.width, a.height]/a.texels_per_unit; assert (at[I] == F).all(); return uv[I], loose(I, len(uv))
def seen(V, F, hit):
    """hit(from, direction) -> True when something is in the way"""
    n = 48; k = np.arange(n)+.5; y = 1-2*k/n; a = k*np.pi*(1+5**.5); D = np.c_[np.cos(a)*np.sqrt(1-y*y), y, np.sin(a)*np.sqrt(1-y*y)]; w = np.where(y < -.25, .30, np.where(y > .8, .6, 1.)); A, B, C = (V[F[:, i]] for i in range(3)); N = np.cross(B-A, C-A); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); P = (A+B+C)/3+N*.002; c = np.clip(N @ D.T, 0, 1); o = np.zeros(len(F))
    for i in range(len(F)): o[i] = sum(c[i, j]*w[j] for j in np.nonzero(c[i] > .1)[0] if not hit(P[i], D[j]))/max(c[i].sum(), 1e-9)
    return o
def lay(uv, chart, size=1024, gap=2):
    """xatlas knows a chart by where its points lie, so each one first gets a field of its own. The packed sheet is then pulled to exactly the square: a few percent, nobody sees it."""
    import xatlas; key = np.c_[np.repeat(chart, 3), np.round(uv.reshape(-1, 2)*1e6).astype(np.int64)]; _, at, new = np.unique(key, axis=0, return_index=True, return_inverse=True); I = new.reshape(-1, 3).astype('u4'); X = uv.reshape(-1, 2)[at]; c = np.repeat(chart, 3)[at]; low = np.full((c.max()+1, 2), 9e9); np.minimum.at(low, c, X); X = X-low[c]; n = int(np.ceil(np.sqrt(c.max()+1))); X = X+np.c_[c % n, c//n]*X.max()*1.2; k, best = np.sqrt(.75*size*size/area(X, I).sum()), None
    for turn in range(6):
        a = xatlas.Atlas(); a.add_uv_mesh((X*k).astype('f4'), I); o = xatlas.PackOptions(); o.resolution, o.padding, o.bruteForce, o.rotate_charts, o.texels_per_unit = 0, gap, True, True, 1.; a.generate(xatlas.ChartOptions(), o); w, h = a.width, a.height; src, _, u = a[0]; out = np.full((len(X), 2), np.nan); out[src] = u; I = I.astype(int)
        for _ in range(9):   # a triangle too thin for xatlas: its lost corner goes to a neighbour, never across the sheet
            if not np.isnan(out).any(): break
            for a_, b_ in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2)): m = np.isnan(out[I[:, a_], 0]) & ~np.isnan(out[I[:, b_], 0]); out[I[m, a_]] = out[I[m, b_]]
        assert not np.isnan(out).any(), 'corners without a place'; I = I.astype('u4'); full = area(out, I).sum()
        if max(w, h)/min(w, h) < (1.35 if turn < 5 or best else 2.2) and max(w, h) < size*(1.12 if turn < 5 or best else 1.5) and (best is None or full > best[1]): best = out, full   # a body of one long strip (weirfang) fits no square: better a little stretched than not at all
        k *= size/np.sqrt(w*h)*(1 if turn < 2 else 1-.006*turn)
    return best[0][I], best[1]
