"""ECHO ISLES - everything the isles are built with, for web/sky/pieces.js: echo stones, kilns, ancient trees, mushrooms, crystals and the
things for the sanctuary.

    python isles_tex.py ../../web/sky/assets                         the painted sheet, isles.webp
    python isles.py <out.pack> [--only name,name] [--fast]           the models (python with bpy)
Shapes: garden_kit.py and a few more below. What the garden's sheet has (stone, wood, lacquer, jade, bronze, paper) is painted from there and
shares its material; the rest has its own sheet. Sizes and origins are the contract in pieces.js.
"""
import sys, os, math, gzip, contextlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import garden_kit as K, isles_tex
from garden_kit import *
import garden as G
from garden import PI, TAU, arc, under, ringstones, medal, curl, goldleaf, knob, tassel, lantern, hiproof, post, bracket, planks, nails
isles_tex.lend(K.REG, K.KIND, K.UNITS); K.UNITS.update(pool=1)
_put = K.Piece.put
def put(s, tile, P, N, U, C, T, mat=None):
    """as in the kit, but one normal is enough for a flat face"""
    N = np.asarray(N, float); _put(s, tile, P, np.repeat(N, len(P), 0) if len(N) == 1 else N, U, C, T, mat)
K.Piece.put = put
REG = K.REG; col = lambda *a: np.array(a, float); sm = isles_tex.sm
PIECES = {}
def piece(ground=None, lo=True, remap=None, reach=.9, dark=1.0):
    def d(f): PIECES[f.__name__.rstrip('_')] = (f, dict(ground=ground, remap=remap, reach=reach, dark=dark), lo); return f
    return d
VIOLET, TEAL, ROSE, HONEY, MINT, SKY = col(.78, .70, 1), col(.45, .92, .90), col(1, .66, .70), col(1, .80, .42), col(.62, .95, .74), col(.60, .82, 1)

# ------------------------------------------------------------------ more tools
@contextlib.contextmanager
def warp(p, f):
    """whatever is built inside is bent afterwards: f takes points (n, 3) and gives them their new place"""
    k = len(p.f); yield
    for i in range(k, len(p.f)):
        kk, P, N, U, C, T = p.f[i]; a = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, V3(0, 1, 0), V3(1, 0, 0))); a = unit(a); b = np.cross(N, a); e = 1e-3; q = f(P); n = np.cross(f(P + a * e) - q, f(P + b * e) - q); p.f[i] = (kk, q, unit(n) * np.where((n * n).sum(1, keepdims=True) > 0, 1, 1), U, C, T)
def curve(pts, n):
    """a soft line through these points"""
    X = np.asarray(pts, float); q = np.r_[[2 * X[0] - X[1]], X, [2 * X[-1] - X[-2]]]; t = np.linspace(0, len(X) - 1, n); i = np.minimum(t.astype(int), len(X) - 2); f = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def frames(X):
    """directions beside and above a line, carried along it, so nothing twists or folds, also straight up"""
    t = unit(np.gradient(X, axis=0)); u = V3(0, 0, 1) if abs(t[0][2]) < .9 else V3(1, 0, 0); S, O = [], []
    for q in t: u = unit(u - q * (u @ q)); O.append(u); S.append(np.cross(q, u))
    return t, np.array(S), np.array(O)
def pipe(p, path, r, tile='rope', seg=6, **k): X = np.asarray(path, float); p.tube(X, r, tile, seg, up=frames(X)[2], **k)
def grid(p, P, tile, uvf, tint=1., closed=False, out=None, mat=None):
    """a net of points (m, k, 3) with soft normals; closed: the last column lies on the first; out: which way is out (points (m, k, 3))"""
    a = np.gradient(P, axis=0); b = np.gradient(P, axis=1)
    if closed: q = P[:, 1] - P[:, -2]; b[:, 0] = b[:, -1] = q / 2
    N = np.cross(a, b); s = np.sign((N * (P - out if out is not None else P - P.mean((0, 1)))).sum()) or 1; N = unit(N * s); m, k = P.shape[:2]; I = np.arange(m * k).reshape(m, k); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)])
    c = tint(P, N) if callable(tint) else tint; c = np.asarray(c, float); c = c if c.ndim == 3 else c * np.ones((m, k, 3)); p.put(tile, P.reshape(-1, 3), N.reshape(-1, 3), uvf(m, k).reshape(-1, 2), np.minimum(BASE * c, 1).reshape(-1, 3), T, mat); return P, N
def limb(p, X, R, seg=10, tile='bark', lobes=None, us=.8, moss=0., tint=1., cap=True, vs=1.):
    """a root, a trunk, a bough: soft cross cuts along a line. lobes(t, a): how the cut differs from round; moss: how green it is where it looks up"""
    X, R = np.asarray(X, float), np.asarray(R, float)
    if p.lo: q = np.unique(np.r_[np.arange(0, len(X), 2), len(X) - 1]); X, R, seg = X[q], R[q], max(4, int(seg * .62))
    m = len(X); _, S, O = frames(X); A = np.linspace(0, TAU, seg + 1); t = np.linspace(0, 1, m); r = R[:, None] * (lobes(t[:, None], A[None]) if lobes else 1); P = X[:, None] + (r * np.cos(A))[..., None] * S[:, None] + (r * np.sin(A))[..., None] * O[:, None]
    ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; Lu, Lv = REG[tile][4:6]; o = p.r.uniform(0, 1, 2); w = min(.9, TAU * R.mean() / seg / Lv) * vs; tri = lambda v: 1 - np.abs((v % 2) - 1); tw = lambda v: .02 + .96 * tri(v)   # the picture goes there and back round the limb: no seam
    def shade(P, N):
        g = moss * np.clip(sm(-.05, .75, N[..., 1] + .35 * np.sin(P[..., 0] * 5 + P[..., 2] * 4 + P[..., 1] * 3)), 0, 1); return np.asarray(tint) * (1 + g[..., None] * (col(.60, 1.02, .42) - 1))
    P, N = grid(p, P, tile, lambda m, k: uv(tile, o[0] + ln[:, None] * us / Lu * np.ones((1, k)), tw(o[1] + np.arange(k)[None] * w) * np.ones((m, 1))), shade, True, X[:, None])
    if cap and R[-1] > .02: e = X[-1] + unit(X[-1] - X[-2]) * R[-1] * .5; p.put(tile, np.r_[P[-1], [e]], np.r_[N[-1], [unit(X[-1] - X[-2])]], uv(tile, np.r_[np.full(seg + 1, .1), .1 + R[-1] / Lu], np.r_[np.linspace(.1, .5, seg + 1), .3]), BASE * np.asarray(tint) * .9, [[i, i + 1, seg + 1] for i in range(seg)])
    return P
def ball(sub):
    """a round net of even triangles"""
    f = (1 + 5 ** .5) / 2; V = [unit(V3(*q)) for q in ((-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1))]
    T = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        mid, n = {}, []
        def half(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: mid[k] = len(V); V.append(unit(V[a] + V[b]))
            return mid[k]
        for a, b, c in T: x, y, z = half(a, b), half(b, c), half(c, a); n += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        T = n
    return np.array(V), np.array(T)
BALLS = [ball(i) for i in range(4)]
def solid(p, V, T, tile, soft=.0, tint=1., scale=1., mat=None):
    """triangles with a picture laid on from the nearest side; soft 0: cut faces, 1: round"""
    g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); f = unit(g); N = np.zeros_like(V); [np.add.at(N, T[:, i], g) for i in range(3)]; N = unit(N); n = unit(N[T] * soft + f[:, None] * (1 - soft)).reshape(-1, 3); P = V[T].reshape(-1, 3); Lu, Lv = REG[tile][4:6]; o = p.r.uniform(0, 1, 2); ax = np.repeat(np.argmax(np.abs(f) * [1, .9, 1], 1), 3); lo, hi = V.min(0), V.max(0)
    a = np.where(ax == 0, P[:, 2], P[:, 0]); b = np.where(ax == 1, P[:, 2] - lo[2], hi[1] - P[:, 1]); h = max(hi[1] - lo[1], hi[2] - lo[2]); sc = min(1 / scale, .96 * Lv / h); c = tint(P, n) if callable(tint) else tint
    p.put(tile, P, n, uv(tile, o[0] + ax * .31 + a * sc / Lu, o[1] * (1 - h * sc / Lv) + b * sc / Lv), np.minimum(BASE * np.asarray(c, float) * np.ones((len(P), 3)), 1), np.arange(len(P)).reshape(-1, 3), mat)
def rock(p, x, y, z, rx, ry, rz, seed=1, tile='stone', sub=2, cuts=9, soft=.55, tint=1., turn=0.):
    """a stone from the field: a ball with flat faces cut off, soft at the edges"""
    r = np.random.default_rng(seed); V, T = BALLS[max(1, sub - 1) if p.lo else sub]; D = unit(np.r_[r.normal(size=(cuts, 3)), [[0, -1, 0], [r.normal() * .2, 1, r.normal() * .2]]]); h = np.r_[r.uniform(.66, .90, cuts), .45, r.uniform(.7, .86)]; k = np.min(np.where(V @ D.T > 1e-3, h / np.maximum(V @ D.T, 1e-3), 9), 1); Q = V * np.minimum(k, 1)[:, None] * [rx, ry, rz]
    with p.at(x, y, z, ry=turn): solid(p, Q, T, tile, soft, tint)
def pad(p, x, y, z, rx, rz, h, seed=0, tilt=(0, 0), seg=11, tint=1., tile='moss'):
    """a cushion of moss that lies on something and hangs over a little"""
    r = np.random.default_rng(seed + 9); seg = 6 if p.lo else seg; A = np.linspace(0, TAU, seg + 1); w = 1 + .26 * np.sin(A * 2 + r.uniform(0, 6)) * r.uniform(.4, 1) + .20 * np.sin(A * 3 + r.uniform(0, 6)); w[-1] = w[0]; P = []
    for k, y_ in ((.02, 1), (.55, .86), (.88, .42), (1.0, -.12)) if not p.lo else ((.02, 1), (.75, .7), (1.0, -.1)): q = w ** min(1, k * 1.2); P.append(np.stack([np.cos(A) * rx * k * q, np.full(seg + 1, y_ * h), np.sin(A) * rz * k * q], 1))
    Lu, Lv = REG[tile][4:6]; o = r.uniform(0, 1, 2); sc = min(1, .45 * Lv / max(rz, rx) / 1.4)
    with p.at(x, y, z, rx=tilt[0], rz=tilt[1]): P = np.array(P); grid(p, P, tile, lambda m, k: uv(tile, o[0] + P[..., 0] * sc / Lu, .5 + P[..., 2] * sc / Lv), lambda P, N: (np.asarray(tint) * (.82 + .22 * np.clip(P[..., 1] / h, 0, 1))[..., None] * np.ones(3)), True, np.zeros((1, 1, 3)) - [0, max(rx, rz), 0])
def gem(p, foot, d, r, h, tile='gemv', n=6, seed=0, tint=1., tip=.30, thin=.72):
    """a cut crystal: a slim foot, wide shoulders, a point a little out of the middle; every edge has a thin bright cut that catches the light"""
    q = np.random.default_rng(seed + 31); d = unit(V3(*d)); _, S, O = frames(np.array([V3(0, 0, 0), d])); s, o = S[0], O[0]; foot = V3(*foot); a = np.arange(n) / n * TAU + q.uniform(-.16, .16, n) + q.uniform(0, 1); w = r * q.uniform(.86, 1.1, n); hs = h * (1 - tip * q.uniform(.72, 1.25, n)); top = foot + d * h + (s * q.normal() + o * q.normal()) * r * .13
    at = lambda i, t, k: foot + d * t + (s * math.cos(a[i % n]) + o * math.sin(a[i % n])) * w[i % n] * k; B = [at(i, 0, thin) for i in range(n)]; H = [at(i, hs[i], 1) for i in range(n)]; Lu = REG[tile][4]; e = .085; us = 2.2 / max(h, .4) ** .75 / Lu; t = BASE * np.asarray(tint, float) * np.ones(3)
    v = lambda P: np.clip(1 - (np.asarray(P) - foot) @ d / h, 0, 1)
    def face(P, k, lit, j): P = np.array(P); N = np.cross(P[1] - P[0], P[2] - P[0]); m = P.mean(0) - foot; N = N * np.sign(N @ (m - d * (m @ d) + d * .001 * r)); u = (P - P[0]) @ unit(np.cross(d, unit(N))); p.put(tile, P, np.tile(N, (len(P), 1)), uv(tile, j + u * us, v(P)), np.minimum(t * lit, 1) * (np.array([.80 + .20 * (1 - x) for x in v(P)])[:, None]), [[0, 1, 2], [0, 2, 3]][:len(P) - 2])
    for i in range(n):
        j = (i + 1) % n; u = q.uniform(0, 1); L = q.uniform(.86, 1.08); c = lambda A_, B_, k: A_ + (B_ - A_) * k
        if p.lo: face([B[i], B[j], H[j], H[i]], 0, L, u); face([H[i], H[j], top], 1, L * 1.1, u + .3); continue
        b0, b1, h0, h1 = c(B[i], B[j], e), c(B[j], B[i], e), c(H[i], H[j], e), c(H[j], H[i], e); face([b0, b1, h1, h0], 0, L, u); t1 = c(h0, top, .97); t2 = c(h1, top, .97); face([h0, h1, t2, t1], 1, L * 1.12, u + .3)
        g = (i - 1) % n; k0, k1 = c(B[i], B[g], e), c(H[i], H[g], e); face([k0, b0, h0, k1], 2, 1.32, u); face([k1, h0, c(h0, top, .985)], 2, 1.34, u)
def leaves(p, blobs, many, size, tone=(1, 1, 1), seed=1, hang=0, dark=.42, core=.62):
    """balls of leaves (middle, half sizes). A tuft is four corners in one point; pieces.js turns it to the lens. In u: which picture, and its size in steps of 0.25 m"""
    r = np.random.default_rng(seed); C = np.mean([b[0] for b in blobs], 0); lo = min(b[0][1] - b[1][1] for b in blobs); hi = max(b[0][1] + b[1][1] for b in blobs); Ps, Ns, Us, Cs, Ts = [], [], [], [], []; tone = np.asarray(tone, float) * (1, 1, 1 / 1.8); k0 = len(p.f)
    if p.lo: many, size = many * .30, size * 1.6
    def tuft(P, n, s, cell, c): b = len(Ps); m = max(1, min(15, round(s / .25))); x = REG[cell][0]; [(Ps.append(P), Ns.append(n), Us.append((m + (x + (2 if i in (0, 3) else 254)) / W, (2 if i > 1 else 254) / isles_tex.H2)), Cs.append(np.clip(c, .05, 1))) for i in range(4)]; Ts.extend([[b, b + 1, b + 2], [b, b + 2, b + 3]])
    V, T = BALLS[0 if p.lo else 1]
    for c, e in blobs:
        c, e = np.asarray(c, float), np.asarray(e, float); b = len(Ps)
        for v in V: k = dark * .72 + .16 * v[1]; Ps.append(c + v * e * core); Ns.append(v); Us.append(((REG['leafa'][0] + 118 + v[0] * 6) / W, (96 - v[1] * 6) / isles_tex.H2)); Cs.append(np.clip(k * tone, .05, 1))   # the dark ball inside: no gaps, and it throws the shadow
        Ts.extend([[b + q for q in t] for t in T]); n = max(4, int(many * (e[0] * e[1]) ** .8)); g = r.random() * 6
        for i in range(n):
            y = 1 - 2 * (i + .5) / n; y = max(-.86, y * .96 + .06); a = i * 2.39996 + g; q = math.sqrt(max(0, 1 - y * y)); d = np.array([math.cos(a) * q, y, math.sin(a) * q]) + r.normal(size=3) * .10; P = c + d * e * r.uniform(.80, 1.02); out = unit((P - C) * np.array([1, 1.25, 1])); nn = unit(unit(d) * .62 + out * .55 + np.array([0, .12, 0]))
            h = (P[1] - lo) / (hi - lo); k = .50 + .30 * h + .20 * d[1] + r.normal() * .04; tuft(P, nn, size * r.uniform(.8, 1.22), ('leafa', 'leafb', 'leafc')[r.integers(3)], max(.24, k) * tone * (1 + (.07 * (h - .5) + r.normal() * .025) * np.array([1, 0, -1])))
        for i in range(0 if p.lo else hang): a = r.uniform(0, TAU); P = c + np.array([math.cos(a) * e[0] * .82, -e[1] * r.uniform(.45, .7), math.sin(a) * e[2] * .82]); tuft(P, unit(np.array([math.cos(a), .3, math.sin(a)])), size * r.uniform(1.0, 1.7), 'vine', r.uniform(.55, .8) * tone)
    p.f.append(('leaves', np.array(Ps) @ p.M[:3, :3].T + p.M[:3, 3], unit(np.array(Ns)), np.array(Us), np.array(Cs), np.array(Ts)))
RAW = {}
def raw(p, name, place, tile, us, shade):
    """a shape brought down by isles_raw.py, painted with a row of the sheet that follows its grain. place: points to their place here; shade(colour of the drawing, points): the tint"""
    d = RAW.setdefault(name, dict(np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'isles_parts', name + '.npz')))); V, T, N, C, G = (d[('l' if p.lo else '') + k].astype(float) for k in 'VTNCG'); T = T.astype(int); P = place(V)
    Q = G[:, :, None] * G[:, None]; E_ = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]
    for _ in range(8): q = Q.copy(); np.add.at(q, E_[:, 0], Q[E_[:, 1]]); np.add.at(q, E_[:, 1], Q[E_[:, 0]]); Q = q / np.trace(q, axis1=1, axis2=2)[:, None, None]
    G = np.linalg.eigh(Q)[1][:, :, 2]                                          # neighbours agree about the grain: no patchwork
    e = 1e-3; g = unit(place(V + G * e) - P); a = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, V3(0, 1, 0), V3(1, 0, 0))); a = unit(a); b = np.cross(N, a); n = unit(np.cross(place(V + a * e) - P, place(V + b * e) - P)); c = shade(C, P, n)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); fn *= np.sign((fn * n[T].sum(1)).sum(1))[:, None]; ax = np.abs(n[T].sum(1) + unit(fn)).argmax(1); fg = g[T]; fg = (fg * np.sign((fg * fg[:, :1]).sum(-1, keepdims=True) + 1e-9)).sum(1); Lu, Lv = REG[tile][4:6]; h = math.sqrt(.5)
    W_ = np.array([[(0, 1, 0), (0, 0, 1), (0, h, h), (0, h, -h)], [(1, 0, 0), (0, 0, 1), (h, 0, h), (h, 0, -h)], [(0, 1, 0), (1, 0, 0), (h, h, 0), (h, -h, 0)]]); way = (np.abs(np.einsum('fdk,fk->fd', W_[ax], fg)) * (1.22, 1, 1, 1)).argmax(1); tri = lambda v: 1 - np.abs((v % 2) - 1)
    for i in range(3):                                                         # the picture is laid on from the side a face looks to, with the grain along one of four ways
        for j in range(4):
            t = T[(ax == i) & (way == j)]
            if not len(t): continue
            k, inv = np.unique(t, return_inverse=True); w = W_[i][j]; q = np.cross(np.eye(3)[i], w); p.put(tile, P[k], n[k], uv(tile, P[k] @ w * us / Lu + i * .37 + j * .21, .02 + .96 * tri(P[k] @ q * us / Lv + .3 * i)), np.minimum(BASE * c[k], 1), inv.reshape(-1, 3))
def ribbon(p, X, w, hit, off=.014, tint=(.50, .96, .92), closed=False, tile='teal', mat='glow'):
    """a flat line on an uneven face. X: points in the plane it is drawn in, hit(points) -> where they fall on the face and which way that looks"""
    X = np.asarray(X, float); n = len(X); d = unit((np.roll(X, -1, 0) - np.roll(X, 1, 0)) if closed else np.gradient(X, axis=0)); s = np.c_[-d[:, 1], d[:, 0]] * w / 2; q = np.r_[X - s, X + s]; P, N = hit(q); k = range(n if closed else n - 1)
    p.put(tile, P + N * off, N, uv(tile, np.r_[np.linspace(.1, .9, n), np.linspace(.1, .9, n)], np.r_[np.full(n, .3), np.full(n, .7)]), tint, [t for i in k for t in ((i, (i + 1) % n, n + (i + 1) % n), (i, n + (i + 1) % n, n + i))], mat)
def shell(p, prof, seg, tile='brick', course=.092, per=.25, hole=None, tint=1., soft=True):
    """a round wall of bricks: whole courses up, whole bricks round. prof: (r, y) from the foot up; hole(x, y, z): leave this out"""
    Q = np.array(prof, float); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; rows = max(1, int(round(ln[-1] / (course * 3)))); seg = max(8, int(seg * .5)) if p.lo else seg; s = np.linspace(0, ln[-1], rows + 1); R, Y = np.interp(s, ln, Q[:, 0]), np.interp(s, ln, Q[:, 1]); A = np.linspace(0, TAU, seg + 1); tr = np.gradient(R), np.gradient(Y)
    for i in range(rows):
        n = max(3, round(TAU * (R[i] + R[i + 1]) / 2 / per)); v0 = .5 * (i % 2); P, N = [], []
        for k in (i, i + 1): P += list(np.stack([np.sin(A) * R[k], np.full(seg + 1, Y[k]), np.cos(A) * R[k]], 1)); N += list(np.stack([np.sin(A) * tr[1][k], np.full(seg + 1, -tr[0][k]), np.cos(A) * tr[1][k]], 1))
        P = np.array(P); U = np.concatenate([uv(tile, A / TAU * n / 16 + (i // 2) * .37, np.full(seg + 1, v)) for v in (v0 + .5, v0)]); m = seg + 1; T = [t for j in range(seg) for t in ([j, j + 1, j + m], [j + 1, j + m + 1, j + m]) if not (hole and hole(*P[[j, j + 1, j + m, j + m + 1]].mean(0)))]; p.put(tile, P, N, U, BASE * np.asarray(tint, float) * p.r.uniform(.96, 1.04), T)
def archway(p, r, y0, z0, z1, w, n, tile='brick', leg=0., tint=1., b=.02):
    """a round mouth of bricks on end, legs of brick under it. r: inside, w: how thick, z0 .. z1: from back to front"""
    if p.lo: n = max(5, n // 2)
    B = [(-1, i) for i in range(int(leg / .16))] if leg else []; Lu, Lv = REG[tile][4:6]
    for i in range(n):
        a = -PI / 2 + (i + .5) / n * PI; L = (r + w / 2) * PI / n
        with p.at(math.sin(a) * (r + w / 2), y0 + math.cos(a) * (r + w / 2), (z0 + z1) / 2, rz=-a): p.box((0, 0, 0), (L * .93, w * p.r.uniform(.94, 1.06), z1 - z0 + p.r.uniform(-.02, .03)), 'clay', b=b, wear=.3, grain=1, taper=(r / (r + w / 2), 1), tint=np.asarray(tint) * p.r.uniform(.80, 1.08) * col(1, p.r.uniform(.92, 1.04), p.r.uniform(.9, 1.04)))
    k = max(1, round(leg / .15))
    for s in (-1, 1):
        for i in range(k if leg else 0): p.box((s * (r + w / 2), y0 - (i + .5) * leg / k, (z0 + z1) / 2), (w * p.r.uniform(.96, 1.06), leg / k * .92, z1 - z0 + p.r.uniform(-.02, .03)), 'clay', b=b, wear=.3, tint=np.asarray(tint) * p.r.uniform(.80, 1.08))
JARS = dict(vase=[(.0, .97), (.30, 1.0), (.38, .985), (.33, .93), (.30, .87), (.48, .82), (.90, .70), (1.0, .56), (.92, .38), (.66, .14), (.60, .04), (.64, 0)], pot=[(0, .93), (.62, .96), (.74, .95), (.72, .89), (.64, .86), (.92, .74), (1.0, .55), (.92, .30), (.66, .06), (.64, 0)], bottle=[(0, .97), (.20, 1.0), (.26, .985), (.18, .93), (.17, .74), (.30, .62), (.86, .44), (1.0, .28), (.90, .10), (.70, 0)])
def pot(p, x, y, z, r, h, kind='vase', look='jar', turn=0., tint=1., seg=18, lid=False):
    """jars: blue on white, or one glaze that runs down over bare clay"""
    q = JARS[kind]; n = len(q); s = [i for i in range(n) if q[i][0] > .88][0]; i0 = next(i for i in range(3, n) if q[i][1] < .88); y0, y1 = q[i0][1], .05
    with p.at(x, y, z, ry=turn):
        if look == 'jar': p.lathe([(a * r, b * h) + ((('jar', dict(uvv=((y0 - q[i - 1][1]) / (y0 - y1) if i > i0 else 0, (y0 - b) / (y0 - y1)))) if q[i][1] >= y1 - .02 else ('glaze', dict(tint=col(.42, .55, .82)))) if i > i0 else ('glaze', dict(tint=col(.42, .55, .82) if i > 0 else .2))) for i, (a, b) in enumerate(q)], seg, 'glaze', b=0, soft=72)
        else:
            for i in range(1, n): (a0, b0), (a1, b1) = q[i - 1], q[i]; low = b1 < .16; p.lathe([(a0 * r, b0 * h), (a1 * r, b1 * h)], seg, 'clay' if low and look == 'drip' else 'glaze', b=0, tint=np.asarray(tint) * (.25 if i == 1 else 1.12 if i < 4 else 1) if not (low and look == 'drip') else .95) if False else None
            p.lathe([(a * r, b * h, 'clay' if b < .12 and look == 'drip' else 'glaze', dict(tint=.22 if i == 1 else (.95 if b < .12 and look == 'drip' else np.asarray(tint) * (1.1 if i < 4 else 1)))) for i, (a, b) in enumerate(q)], seg, 'glaze', b=0, soft=72)
        if lid: k = q[2][0] * r; p.lathe([(0, h * .97 + k * .62), (k * .55, h * .97 + k * .42), (k * 1.02, h * .985), (k * 1.02, h * .97)], seg, 'glaze', b=0, soft=60, tint=col(.42, .55, .82)); knob(p, 0, h * .97 + k * .55, 0, k * .24, 'gold', 8)
def puff(p, x, y, z, rx, ry, rz, tile='silk', tint=1., k=.62, seg=18, turn=0., tufts=True):
    """a pillow: round top and bottom, a seam round it"""
    a = np.linspace(0, 1, 5 if not p.lo else 3); top = [(math.sin(t * PI / 2) ** .8, math.cos(t * PI / 2) ** k) for t in a]
    with p.at(x, y, z, ry=turn, k=(rx, ry, rz)): p.lathe([(q, v * (1 - .16 * (q < .1) * tufts)) for q, v in top] + [(q, -v) for q, v in top[::-1][1:]], seg, tile, b=0, soft=88, tint=tint)

# ------------------------------------------------------------------ stones that speak
def standing(p, top=0., h=2.6, r0=.40, cy=-.98, z=.27, tile='stone'):
    """a tall river stone with a round window in it"""
    seg = 16 if p.lo else 36; A = np.linspace(0, TAU, seg + 1); ca, sa = np.cos(A), np.sin(A)
    def rim(a):                                                                # from the window to the edge of the stone
        d = np.stack([np.cos(a), np.sin(a)], 1); lo, hi = np.zeros(len(a)), np.full(len(a), 4.)
        for _ in range(30): m = (lo + hi) / 2; x, y = d[:, 0] * m, d[:, 1] * m + cy; t = (y - top) / -(h - .15); w = .74 * (.93 + .17 * np.clip(t, 0, 1)); e = np.where(y > -.8, (np.abs(x) / w) ** 2.3 + (np.clip(y + .8, 0, 9) / (.80 + top)) ** 2.3, np.abs(x) / w); ins = (e < 1) & (y > -h + .15); lo, hi = np.where(ins, m, lo), np.where(ins, hi, m)
        return lo
    R = rim(A); wob = 1 + .018 * np.sin(A * 5 + 1) + .012 * np.sin(A * 9); R = R * wob; R[-1] = R[0]; L = [(0, .55), (0, .93), (.05, 1.0), (.5, 1.10), (.86, .90), (.965, .52), (1, 0), (.965, -.52), (.86, -.90), (.5, -1.10), (.05, -1.0), (0, -.93), (0, -.55), (0, .55)]
    if p.lo: L = [(0, .9), (.05, 1.0), (.8, .95), (1, 0), (.8, -.95), (.05, -1), (0, -.9), (0, .9)]
    P = np.array([np.stack([ca * (r0 + (R - r0) * k), cy + sa * (r0 + (R - r0) * k), np.full(seg + 1, z * q)], 1) for k, q in L]); Lu, Lv = REG[tile][4:6]; sc = min(1, .95 * Lv / h); P[..., 1] = np.minimum(P[..., 1], top)
    def f(m, k): side = np.array([1. if q >= 0 else -1. for _, q in L])[:, None]; return uv(tile, .2 + side * .2 + P[..., 0] * sc / Lu, np.clip(-P[..., 1] / h, .01, .99))
    c = np.stack([ca * (r0 + (R - r0) * .5), cy + sa * (r0 + (R - r0) * .5), 0 * A], 1)[None]; grid(p, P, tile, f, lambda P, N: (1.0 + .10 * np.clip(N[..., 1], 0, 1) - .20 * sm(-1.7, -2.5, P[..., 1]))[..., None] * col(1, 1, .985), True, c); return r0, cy, z
@piece(ground=-2.6)
def echostone(p):
    place = lambda V: np.stack([V[:, 0] * 2.72, (V[:, 1] - .4995) * 2.66 + .0, V[:, 2] * 2.42], 1)
    raw(p, 'echostone', place, 'stone', 1., lambda C, P, N: (np.clip(C.mean(1) / .50, .5, 1.35) ** .55)[:, None] * (1 + np.clip(sm(-.01, .05, C[:, 1] - C[:, 0]) * sm(-1.3, -1.9, P[:, 1]) + .7 * sm(.75, .95, N[:, 1]), 0, 1)[:, None] * (col(.66, .90, .52) - 1)) * 1.12)
    d = RAW['echostone']; t = BVHTree.FromPolygons(place(d['V'].astype(float)).tolist(), d['T'].astype(int).tolist(), all_triangles=True) if not p.lo else BVHTree.FromPolygons(place(d['lV'].astype(float)).tolist(), d['lT'].astype(int).tolist(), all_triangles=True)
    def cast(O, D):
        P, N = [], []
        for o, d_ in zip(O, D): h, n, _, _ = t.ray_cast(Vector(o), Vector(d_), 9); h = V3(*h) if h else V3(*o) + V3(*d_) * 2.6; n = V3(*n) if n else -V3(*d_); P.append(h); N.append(n * (1 if n @ d_ < 0 else -1))
        P, N = np.array(P), np.array(N); return P, unit(-np.asarray(D, float) * .9 + N * .5)
    def around(q): a = q[:, 0]; D = np.stack([-np.sin(a), 0 * a, -np.cos(a)], 1); return cast(np.stack([0 * a, q[:, 1], 0 * a], 1) - D * 3, D)     # drawn round the stone: (angle, height)
    sing = col(.50, .96, .92); n = 24 if p.lo else 48; A = np.arange(n) * TAU / n                          # the band of old signs under the top
    for y, w in ((-.46, .035), (-.92, .035)):
        P0, N0 = around(np.c_[A, np.full(n, y - w / 2)]); P1, N1 = around(np.c_[A, np.full(n, y + w / 2)]); p.put('teal', np.r_[P0 + N0 * .018, P1 + N1 * .018], np.r_[N0, N1], uv('teal', np.r_[A, A] / TAU, np.r_[np.full(n, .3), np.full(n, .7)]), sing, [t_ for i in range(n) for t_ in ((i, (i + 1) % n, n + (i + 1) % n), (i, n + (i + 1) % n, n + i))], 'glow')
    if not p.lo:
        for i in range(13):                                                     # each sign: a stroke down and one or two across
            a = (i + .5) * TAU / 13; k = i % 4; L = [[(a, -.56), (a, -.69), (a, -.82)]] + [[(a - .10, y), (a + (.10 if k else 0), y + (.05 if k == 2 else 0))] for y in ((-.60,), (-.69,), (-.62, -.76), (-.80,))[k]]
            for l in L: l = np.array(l); s_ = .030 / 2; q = np.r_[l + ([.045, 0] if abs(l[0, 0] - l[-1, 0]) < 1e-6 else [0, s_]), l - ([.045, 0] if abs(l[0, 0] - l[-1, 0]) < 1e-6 else [0, s_])]; P, N = around(q); m = len(l); p.put('teal', P + N * .018, N, uv('teal', np.full(2 * m, .5), np.r_[np.full(m, .3), np.full(m, .7)]), sing, [t_ for j in range(m - 1) for t_ in ((j, j + 1, m + j + 1), (j, m + j + 1, m + j))], 'glow')
    for f in (1, -1):                                                           # the ring that sings, on both faces, with three notes under it
        face = lambda q: cast(np.c_[q[:, 0] * f, q[:, 1], np.full(len(q), 3. * f)], np.tile([0, 0, -1. * f], (len(q), 1))); m = 18 if p.lo else 36; B = np.arange(m) * TAU / m; ring = lambda r: np.c_[r * np.sin(B), -1.40 + r * np.cos(B)]
        ribbon(p, ring(.33), .15, face, .020, .40, True, 'stone', None); ribbon(p, ring(.33), .075, face, .040, closed=True)
        if not p.lo: ribbon(p, ring(.18), .022, face, .024, closed=True)
        for x, y, r in ((-.24, -1.87, .035), (0, -1.94, .045), (.24, -1.87, .035)): P, N = face(np.r_[[(x, y)], np.c_[x + r * np.sin(B[::3]), y + r * np.cos(B[::3])]]); j = len(P) - 1; p.put('teal', P + N * .016, N, uv('teal', np.full(j + 1, .5), np.full(j + 1, .5)), sing, [[0, 1 + i, 1 + (i + 1) % j] for i in range(j)], 'glow')
    for i, (a, w) in enumerate(((.7, .26), (1.9, .20), (2.9, .24), (4.1, .20), (5.3, .25))): rock(p, math.sin(a) * .70, -2.55, math.cos(a) * .66, w * .8, .17, w * .7, 20 + i, 'stone', 1, 6, .7, .95); pad(p, math.sin(a + .5) * .66, -2.56, math.cos(a + .5) * .62, .22, .2, .10, i)
@piece(ground=-1.6)
def notice(p):
    rock(p, 0, -.86, -.06, .74, .86, .17, 5, 'stone', 2, 6, .7); p.box((0, -.86, .0), (1.22, .92, .30), 'stone', b=.05, wear=.3, n=(3, 2, 1)); p.box((0, -.86, .155), (1.02, .76, .02), 'slate', b=0, faces='Z')
    for s in (-1, 1): p.box((0, -.86 + s * .415, .165), (1.14, .07, .06), 'wood', b=.012, grain=0); p.box((s * .54, -.86, .165), (.07, .84, .055), 'wood', b=.012, grain=1); post(p, s * .74, 0, -1.6, -.24, .065, seg=9, foot=False)
    p.box((0, -.30, 0), (1.62, .09, .12), 'lacquer', b=.02, grain=0); hiproof(p, .84, .235, .66, -.235, -.055, w=.14, L=.045, E=.012, nt=2, hb=.03, ridge=.035, curls=False)
    p.box((0, -1.52, 0), (1.74, .16, .48), 'mossy', b=.03, wear=.3, n=(4, 1, 1), top=True); pad(p, -.62, -1.45, .12, .20, .10, .05, 3); pad(p, .58, -1.45, -.08, .24, .14, .05, 5)

# ------------------------------------------------------------------ roads
@piece(remap=dict(stone='wood', metal='wood'))
def bridge_w(p):
    planks(p, 1.93, -4, 4, 26, tile='plank', cut=1, jit=.06)
    if p.lo: p.box((0, -.05, 0), (3.8, .08, 8), 'wood', b=0, grain=0)
    for x in (-1.80, 1.80): p.box((x, -.28, 0), (.24, .40, 8), 'wood', b=.04, grain=2, n=(1, 1, 3))
    for z in (-2.7, 0, 2.7): p.box((0, -.24, z), (3.7, .2, .24), 'wood', b=.03, grain=0) if not p.lo else None
    Z = [-3.55, -1.18, 1.18, 3.55]; r = p.r
    for s in (-1, 1):
        x = s * 1.86
        for z in Z:
            with p.at(x, 0, z, rz=r.normal(0, .02), rx=r.normal(0, .02)):
                p.lathe([(0, .80), (.075, .79), (.105, .74), (.10, .3), (.115, -.45)], 10, 'wood', b=.01, soft=60); p.lathe([(.108, .66), (.135, .645), (.14, .60), (.135, .555), (.108, .54)], 10, 'rope', b=0, soft=80) if not p.lo else None
        P = [(x, .60 - (0 if i % 6 == 0 else .20 * math.sin((i % 6) / 6 * PI)), z) for i, z in enumerate(np.linspace(-3.55, 3.55, 19))]; P = [(x, .56, -4.0)] + P + [(x, .56, 4.0)]; pipe(p, P[::3] if p.lo else P, .036, 'rope', 6, cap=False); Q = [(a, b * .46, c) for a, b, c in P]; pipe(p, Q[::3] if p.lo else Q, .026, 'rope', 5, cap=False)
def flight(p, tile, side, seed, moss):
    """wide old steps: blocks with worn edges on a slope, a low wall of stones at both sides"""
    n = 14; k = 2 / n; d = 6 / n; r = np.random.default_rng(seed)
    for i in range(n):
        y, z = -(i + .42) * k, -3 + (i + .5) * d; cut = np.r_[-1.98, np.sort(r.uniform(-1.3, 1.3, 1) if i % 2 else r.uniform(-1.4, -.2, 1).tolist() + r.uniform(.3, 1.4, 1).tolist()), 1.98] if not p.lo else [-1.98, 1.98]
        for a, b in zip(cut[:-1], cut[1:]):
            t = r.uniform(.90, 1.07); dy = r.uniform(-.012, .012)
            if tile == 'brick': p.box(((a + b) / 2, y - k / 2 - .05 + dy, z), (b - a - .014, k + .10, d + .02), 'clay', b=.035 if not p.lo else 0, n=(max(1, int((b - a) / .5)) if not p.lo else 1, 1, 1), wear=.45, grain=0, faces='xXYZ', tint=t); 
            else: p.box(((a + b) / 2, y - k / 2 - .05 + dy, z), (b - a - .014, k + .10, d + .02), tile, b=.035 if not p.lo else 0, n=(max(1, int((b - a) / .6)) if not p.lo else 1, 1, 1), wear=.5, grain=0, faces='xXYZ', tint=t)
        if tile == 'brick' and not p.lo:                                        # a course of bricks on edge under every tread
            p.box((0, y - .075, z + d / 2 + .013), (3.9, .10, .012), 'brick', b=0, faces='Z', grain=0)
    for s in (-1, 1):
        x = s * 2.10; o = [(-3.0, .02), (3.0, -1.9), (3.0, -2.35), (-3.0, -2.35)]
        for q in (-.10, .10): Q = np.array([(x + q, b, a) for a, b in o]); tl = 'mossy' if tile == 'stone' else 'clay'; p.put(tl, Q, np.tile([math.copysign(1, q), 0, 0], (4, 1)), uv(tl, Q[:, 2] / 5.12, np.clip((-Q[:, 1] + .1 - (Q[:, 2] + 3) / 3) * .45, 0, 1)), BASE * .95, [[0, 1, 2], [0, 2, 3]])
        m = 7 if p.lo else 13
        for i in range(m):
            t = (i + .5) / m; z = -3 + 6 * t; y = -2 * t; L = 6 / m
            with p.at(x + r.uniform(-.015, .015), y - .02, z, rx=math.atan(1 / 3) + r.normal(0, .03), ry=r.normal(0, .05)): p.box((0, 0, 0), (r.uniform(.30, .38), r.uniform(.20, .28), L * .99), side, b=.05, wear=.5, n=(1, 1, 2), tint=r.uniform(.88, 1.06))
    if moss and not p.lo:
        for i in range(7): s = r.choice([-1, 1]); j = r.integers(0, n); pad(p, s * r.uniform(1.5, 1.95), -(j + .42) * k + .004, -3 + (j + .5) * d + r.uniform(-.1, .1), r.uniform(.12, .26), r.uniform(.08, .15), .035, i)
        for i in range(4): s = r.choice([-1, 1]); t = r.uniform(.05, .95); pad(p, s * 2.10, -2 * t + .10, -3 + 6 * t, .15, r.uniform(.18, .34), .05, i + 20, (math.atan(1 / 3), 0))
@piece(ground=-2.02)
def steps(p): flight(p, 'stone', 'stone', 4, True)
@piece(ground=-2.02)
def steps_clay(p): flight(p, 'brick', 'brick', 7, True)

# ------------------------------------------------------------------ the kiln hills
def oven(p, r, h, mouth, leg, k=1.0, belt=13):
    """a dome of bricks with a deep glowing mouth. r, h: the dome; mouth: inside of the arch"""
    top = leg + mouth; prof = [(r, 0)] + [(r * math.cos(a) ** .72, h * (.18 + .82 * math.sin(a))) for a in np.linspace(.02, PI / 2 - .20, 9)]
    shell(p, prof, 30, hole=lambda x, y, z: z > 0 and abs(x) < mouth + .02 and y < top + .02); e = prof[-1]; p.lathe([(0, e[1] + .13 * k), (e[0] * .62, e[1] + .11 * k), (e[0] + .06 * k, e[1] + .04 * k), (e[0] + .08 * k, e[1] - .06 * k), (e[0], e[1] - .09 * k)], 16, 'clay', b=.02, soft=50)
    z1 = r + .12 * k; z0 = r * .62; archway(p, mouth, leg, z1 - .30 * k, z1 + .02 * k, .20 * k, 11, leg=leg); archway(p, mouth + .19 * k, leg, z1 - .42 * k, z1 - .10 * k, .15 * k, 11, leg=leg, tint=.86)
    n = 6 if p.lo else 11; X = [(-mouth, 0)] + [(mouth * math.sin(a), leg + mouth * math.cos(a)) for a in np.linspace(-PI / 2, PI / 2, n)] + [(mouth, 0)]; X = np.array(X); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
    for i in range(len(X) - 1): a, b = X[i], X[i + 1]; nn = unit(V3(leg * 0 - (a[0] + b[0]) / 2, leg * .7 - (a[1] + b[1]) / 2, 0)); p.put('ember', [(*a, z1), (*b, z1), (*b, z0), (*a, z0)], [nn] * 4, uv('ember', [.12, .30, .30, .12], [.02, .02, .42, .42]), col(.62, .5, .5) * 1.0, [[0, 1, 2], [0, 2, 3]])
    p.put('ember', np.r_[[(x, y, z0) for x, y in X], [(0, .0, z0)]], [(0, 0, 1)], uv('ember', np.r_[.5 + X[:, 0] / mouth * .46, .5], np.r_[1 - X[:, 1] / top * .9, .98]), 1., [[i, i + 1, len(X)] for i in range(len(X) - 1)]); p.put('ember', [(-mouth, .02, z1), (mouth, .02, z1), (mouth, .10, z0), (-mouth, .10, z0)], [(0, 1, .2)], uv('ember', [.05, .95, .95, .05], [.99, .99, .80, .80]), .95, [[0, 1, 2], [0, 2, 3]])
    p.box((0, .05 * k, z1 + .10 * k), (mouth * 2 + .62 * k, .10 * k, .26 * k), 'stone', b=.03, wear=.4, n=(4, 1, 1), tint=.95)
    q = np.random.default_rng(5); m = belt // 2 if p.lo else belt
    for i in range(m):                                                          # round stones from the field at its foot
        a = .52 + (TAU - 1.04) * (i + .5) / m; w = TAU * r / m * .56; rock(p, math.sin(a) * (r + .02), .10 * k, math.cos(a) * (r + .02), w, q.uniform(.17, .25) * k, .19 * k, 40 + i, 'stone', 1, 6, .75, q.uniform(.88, 1.06) * col(1, .98, .94), a)
def logs(p, x, y, z, L, ry, rows=3, r=.07):
    with p.at(x, y, z, ry=ry):
        for j in range(rows):
            for i in range(rows - j):
                a, b = (i - (rows - j - 1) / 2) * r * 2.05, r + j * r * 1.78; e = p.r.uniform(-.05, .05); w = r * p.r.uniform(.88, 1.04); pipe(p, [(a, b, -L / 2 + e), (a, b, L / 2 + e)], w, 'bark', 7, cap=False)
                for s in (-1, 1):
                    with p.at(a, b, e + s * L / 2, rx=s * PI / 2): p.lathe([(0, .008), (w, .004, 'rings', dict(flat=2.1 * w))], 5 if p.lo else 8, 'rings', b=0)
@piece(ground=0)
def kiln(p):
    r, h = 1.86, 2.55; oven(p, r, h, .60, .46); W_ = [(0, 1.62, .86)]
    with p.at(0, 1.60, 1.60, rx=-.40): archway(p, .15, 0, -.14, .10, .10, 7, leg=.16); p.put('ember', [(-.15, -.16, .02), (.15, -.16, .02), (.15, .02, .02), (.09, .13, .02), (-.09, .13, .02), (-.15, .02, .02)], [(0, 0, 1)], uv('ember', [.3, .7, .7, .6, .4, .3], [.85, .85, .6, .5, .5, .6]), 1., [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]])
    p.box((.95, 2.35, -1.15), (.66, 2.1, .66), 'brick', b=.03, grain=0, n=(1, 4, 1)); [p.box((.95, y, -1.15), (w, t, w), 'clay', b=.03, wear=.4, n=(2, 1, 2), tint=c) for y, w, t, c in ((3.32, .80, .10, .95), (3.42, .92, .12, 1.03), (3.54, .80, .12, .92))]; p.box((.95, 3.602, -1.15), (.42, .01, .42), 'ink', b=0, faces='Y', tint=.35)
    logs(p, -1.55, 0, 1.30, .62, 2.35, 3); pot(p, 1.62, 0, 1.30, .20, .46, 'bottle', 'glaze', .4, TEAL * .92, 12); pot(p, 1.36, 0, 1.62, .15, .27, 'pot', 'drip', 0, HONEY * .9, 11)
    for i, (x, y, z, a, b) in enumerate(((-.9, 2.18, -.6, .34, .26), (1.55, .42, -.95, .26, .22), (-1.80, .40, -.2, .20, .26))): d = unit(V3(x / r ** 2, y / h ** 2 * .8, z / r ** 2)); pad(p, x, y, z, a, b, .07, i, (math.atan2(d[2], d[1]), -math.atan2(d[0], math.hypot(d[1], d[2]))))
@piece(ground=0)
def kiln_s(p):
    r, h = 1.0, 1.42; oven(p, r, h, .30, .24, .62, 11); shell(p, [(.24, 1.36), (.21, 1.86)], 12); p.lathe([(0, 1.93, 'ink', dict(tint=.3)), (.15, 1.93, 'ink', dict(flat=.5, tint=.3)), (.16, 1.99), (.26, 2.0), (.27, 1.90), (.21, 1.86)], 12, 'clay', b=.012); pad(p, -.62, .98, -.35, .20, .17, .05, 2, (-.45, .62)); pot(p, .98, 0, .62, .13, .30, 'bottle', 'glaze', 0, HONEY * .9, 10)
@piece(ground=0)
def jars(p):
    for z in (-.62, 0, .62): p.box((0, .05, z), (1.72, .10, .16), 'wood', b=.02, grain=0)
    for i in range(6): p.box((-.74 + i * .296, .125, 0), (.24, .05, 1.62), 'plank', b=.012, grain=2, tint=p.r.uniform(.88, 1.05))
    pot(p, -.38, .15, .30, .43, .84, 'vase', 'jar', .5, seg=20); pot(p, .46, .15, .36, .32, .56, 'pot', 'drip', 0, HONEY * .95, 16); pot(p, .30, .15, -.36, .42, .80, 'vase', 'jar', 2.2, seg=20); pot(p, -.46, .15, -.46, .29, .74, 'bottle', 'glaze', 0, TEAL * .92, 16); pot(p, .02, .15, .68, .17, .30, 'pot', 'glaze', 0, MINT * .95, 12)
    p.box((-.05, .985, -.03), (1.02, .05, .34), 'plank', b=.012, grain=0, tint=.95); p.box((-.05, .985, -.36), (.98, .05, .26), 'plank', b=.012, grain=0, tint=1.02); pot(p, -.22, 1.01, -.08, .30, .60, 'pot', 'jar', 1.1, seg=18, lid=True); pot(p, .24, 1.01, -.18, .20, .56, 'bottle', 'glaze', 0, VIOLET * .8, 14)
@piece(ground=-1.9)
def jar_big(p):
    q = dict(uvv=(0, 1)); b = col(.42, .55, .82)
    p.lathe([(0, .0), (.74, .0, 'medal', dict(flat=1.5, tint=1.05)), (.74, -.02)], 30, 'glaze', b=0, soft=70); p.lathe([(.74, 0), (.83, -.015), (.87, -.07), (.85, -.15), (.76, -.20), (.60, -.22)], 30, 'glaze', b=.01, soft=60, tint=b); p.lathe([(.60, -.20), (.57, -.30), (.62, -.36)], 30, 'glaze', b=0, soft=70, tint=b * 1.1)
    Y = [-.36, -.50, -.70, -.92, -1.12, -1.32, -1.52, -1.70, -1.80]; R = [.62, .78, .885, .90, .875, .815, .73, .665, .645]; p.lathe([(R[i], Y[i], 'jar', dict(uvv=((Y[0] - Y[max(0, i - 1)]) / 1.44, (Y[0] - Y[i]) / 1.44))) for i in range(9)], 32, 'jar', b=0, soft=80, u0=0); p.lathe([(.645, -1.80), (.70, -1.82), (.70, -1.88), (.67, -1.9)], 28, 'glaze', b=.01, tint=b)
    for s in range(4):
        with p.at(0, 0, 0, ry=s * PI / 2 + .4): p.sweep([(-.09, -.44, .70), (-.08, -.42, .82), (0, -.44, .88), (.08, -.42, .82), (.09, -.44, .70)], [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'gold', cap=False, soft=70)
    pad(p, .30, .0, -.42, .22, .16, .035, 4)

# ------------------------------------------------------------------ chests and what you find
@piece(ground=0, reach=.5)
def chest(p):
    p.box((0, .245, .32), (.96, .39, .05), 'lacquer', b=.012, grain=0); p.box((0, .245, -.32), (.96, .39, .05), 'lacquer', b=.012, grain=0); [p.box((s * .465, .245, 0), (.05, .39, .64), 'lacquer', b=.012, grain=2) for s in (-1, 1)]; p.box((0, .05, 0), (1.0, .09, .70), 'wood', b=.02, grain=0)
    for s in (-1, 1):
        for f in (-1, 1): p.box((s * .455, .245, f * .315), (.11, .40, .09), 'bronze', b=.014); p.box((s * .455, .02, f * .30), (.10, .04, .10), 'gold', b=.01)
        p.box((s * .20, .245, .345), (.055, .39, .02), 'gold', b=.006)
    p.box((0, .20, .347), (.86, .11, .008), 'lacgold', b=0, faces='Z', fit=3); p.box((0, .415, 0), (.90, .02, .58), 'gold', b=0, faces='', tint=1)
    with p.at(0, .36, .352, rx=PI / 2): p.lathe([(0, .025, 'cap'), (.085, .02, 'cap', dict(flat=.17)), (.095, 0)], 14, 'gold', b=.005)
    p.put('silk', [(-.43, .40, .29), (.43, .40, .29), (.43, .40, -.29), (-.43, .40, -.29), (-.40, .16, .26), (.40, .16, .26), (.40, .16, -.26), (-.40, .16, -.26)], [(0, 1, 0)], uv('silk', [0, .26, .26, 0, .02, .24, .24, .02], [0, 0, .9, .9, .1, .1, .8, .8]), ROSE * .62, [[4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]])
    q = np.random.default_rng(8)
    for i in range(0 if p.lo else 9):
        with p.at(q.uniform(-.30, .30), .20 + q.uniform(0, .05), q.uniform(-.18, .18), ry=q.uniform(0, 6), rx=q.uniform(-.5, .5), rz=q.uniform(-.4, .4)): p.lathe([(0, .02, 'coin'), (.075, .02, 'coin', dict(flat=.15)), (.08, 0), (.07, -.02)], 9, 'gold', b=0)
@piece(reach=.5)
def chest_lid(p):
    n = 5 if p.lo else 9; A = np.linspace(0, PI, n); half = [(.35 * math.cos(a), .02 + .24 * math.sin(a) ** .8) for a in A]
    with p.at(0, 0, .33):
        p.sweep([(x, 0, 0) for x in (-.485, .485)], [(-.35, -.01)] + half[::-1] + [(.35, -.01)], 'lacquer', soft=40, us=1)
        for x, w in ((-.455, .10), (.455, .10), (-.20, .055), (.20, .055)): p.sweep([(x - w / 2, 0, 0), (x + w / 2, 0, 0)], [(-.365, -.015)] + [(c * 1.045, .0 + s * 1.05) for c, s in half[::-1]] + [(.365, -.015)], 'bronze' if w > .08 else 'gold', soft=40)
        p.box((0, .03, .36), (.15, .20, .04), 'gold', b=.012); knob(p, 0, .255, 0, .035, 'gold', 8)
@piece(lo=False)
def f_crystal(p):
    gem(p, (0, -.02, 0), (0, 1, 0), .115, .27, 'gemt', 6, 1, 1.05, .5, 1.0); gem(p, (0, .02, 0), (0, -1, 0), .115, .25, 'gemt', 6, 1, .95, .6, 1.0)
    for i, a in enumerate((.5, 2.7, 4.6)): gem(p, (math.sin(a) * .15, -.05 + .05 * i, math.cos(a) * .15), (math.sin(a) * .35, 1, math.cos(a) * .35), .035, .13 + .03 * i, 'gemv' if i == 1 else 'gemt', 5, i, 1.1, .45, .4)
@piece(lo=False, reach=.3)
def f_dumpling(p):
    n = 14; A = np.linspace(0, TAU, n * 3 + 1); prof = [(.02, .165), (.045, .20), (.075, .185), (.075, .135), (.13, .10), (.20, .035), (.245, -.06), (.235, -.13), (.17, -.175), (.02, -.18)]; P = []
    for i, (r, y) in enumerate(prof): k = np.interp(i, [0, 2, 3, 6, 7], [.05, .22, .30, .07, 0]); tw = np.interp(i, [0, 6], [1.3, 0]); f = 1 + k * np.abs(np.sin((A * n / 2 + tw * 2))) - k * .5; P.append(np.stack([np.cos(A + tw * .3) * r * f, np.full(len(A), y), np.sin(A + tw * .3) * r * f], 1))
    P = np.array(P); grid(p, P, 'silk', lambda m, k: uv('silk', .515 + P[..., 0] * .03, .5 + P[..., 2] * .4), lambda P, N: (1.08 + .06 * N[..., 1])[..., None] * col(1, .975, .93), True, np.zeros((1, 1, 3)) - [0, .02, 0])
    with p.at(0, -.165, 0): p.lathe([(0, .0), (.30, .0, 'lily', dict(flat=.62)), (.31, -.02), (.0, -.035)], 16, 'lily', b=0)
    with p.at(0, .195, 0): p.lathe([(0, .022), (.02, .012), (.026, -.01)], 7, 'silk', b=0, soft=80, tint=ROSE)
@piece(lo=False)
def f_shard(p):
    O = [((.25 if i % 2 == 0 else .118) * math.sin(i * PI / 5), (.25 if i % 2 == 0 else .118) * math.cos(i * PI / 5)) for i in range(10)]; g = col(1, .80, .38)
    for f in (1, -1):
        for i in range(10): a, b = O[i], O[(i + 1) % 10]; P = [(0, 0, f * .085), (*a, 0), (*b, 0)]; N = np.cross(V3(*P[1]) - V3(*P[0]), V3(*P[2]) - V3(*P[0])); N = N * np.sign(N[2] * f); p.put('gemw', P, [N] * 3, uv('gemw', [i * .07, i * .07 + .03, i * .07 + .05], [.10, .85, .85]), [g * 1.0, g * (1.05 if i % 2 else .80), g * (.80 if i % 2 else 1.05)], [[0, 1, 2]], 'crystal')
    for i, a in enumerate((.6, 3.4)): gem(p, (math.sin(a) * .26, math.cos(a) * .22, .03), (.3, 1, .2), .022, .08, 'gemw', 4, i, g, .45, .5)

# ------------------------------------------------------------------ ancient trees
def trunk(p, base, line, r, n, seed, moss, twist=1.1, rings=13):
    """an old trunk: strands that wind round each other and run out into the roots"""
    q = np.random.default_rng(seed); ph = q.uniform(0, 6, 3); L = curve(line, rings); H = L[-1][1]; t = np.linspace(0, 1, rings); y = L[:, 1]; R = r * (.76 + .95 * np.exp(-np.clip(y, 0, 99) / (r * .72)) - .16 * t + .16 * sm(.72, 1, t))
    lob = lambda t, a: 1 + (.10 + .20 * np.exp(-t * 7)) * np.cos(n * a + twist * t * 5 + ph[0]) + .05 * np.sin(3 * a - 4 * t + ph[1]) + .03 * np.sin((2 * n + 1) * a + 9 * t + ph[2]); limb(p, L, R, 22, 'bark', lob, .62, moss, 1., False); return L, R, ph
def roots(p, r, n, seed, reach, moss=.9, y0=.9, skip=()):
    q = np.random.default_rng(seed + 1)
    for i in range(n):
        a = (i + q.uniform(-.2, .2)) / n * TAU; L = reach * q.uniform(.72, 1.05); s = q.uniform(-.5, .5); d = lambda k, w=0.: V3(math.sin(a + w) * k, 0, math.cos(a + w) * k); w = r * q.uniform(.30, .42)
        if i in skip: continue
        up = q.uniform(.0, .30) * r; X = curve([d(r * .55) + V3(0, y0 * r, 0), d(r * 1.12, s * .1) + V3(0, .52 * r, 0), d(L * .55, s * .35) + V3(0, .16 * r + up * .5, 0), d(L * .80, s * .62) + V3(0, .10 * r, 0), d(L, s) + V3(0, -.20, 0)], 8); limb(p, X, np.interp(np.linspace(0, 1, 8), [0, .3, .7, 1], [w, w * .86, w * .52, w * .16]), 7, 'bark', lambda t, a: 1 + .12 * np.cos(3 * a + 5 * t), .8, moss, 1., False)
        if i % 2 == 0 and not p.lo: e = X[4]; f = d(1, s + q.choice([-1, 1]) * .9); limb(p, curve([e, e + f * L * .22 + V3(0, -.02, 0), e + f * L * .42 + V3(0, -.24, 0)], 4), [w * .42, w * .3, w * .16, w * .06], 5, 'bark', None, .8, moss, 1., False)
def bough(p, X, r0, r1, n=6, seg=7, moss=.25): limb(p, curve(X, n), np.linspace(r0, r1, n), seg, 'bark', lambda t, a: 1 + .08 * np.cos(3 * a + 6 * t), .75, moss, 1., True)
def cord(p, L, R, y, turns=1.0, r=.045):
    """an old rope round the trunk, with a loose end"""
    n = 9 if p.lo else 20; A = np.linspace(0, TAU * turns, n); X = []
    for i, a in enumerate(A): yy = y + .16 * math.sin(a) + .05 * i / n; c = [np.interp(yy, L[:, 1], L[:, k]) for k in (0, 2)]; k = np.interp(yy, L[:, 1], R) * 1.13; X.append((c[0] + math.sin(a) * k, yy, c[1] + math.cos(a) * k))
    pipe(p, X, r, 'rope', 5, cap=False)
def oldtree(p, h, wide, bend, turn, flip, moss, tone, many, size, hang, seed):
    """an ancient tree (isles_parts/elder): h high, wide: metres for one part across, bend(y): the middle of the trunk there"""
    ca, sa = math.cos(turn), math.sin(turn)
    def place(V):
        V = V * [flip, 1, 1]; y = V[:, 1] + .4825; r = np.hypot(V[:, 0], V[:, 2]); k = np.where(y < .30, np.minimum(1, (.13 + np.maximum(r - .13, 0) * (.52 + .48 * sm(.12, .30, y))) / np.maximum(r, 1e-6)), 1); x, z = V[:, 0] * k * wide, V[:, 2] * k * wide; Y = y * h - .046 * h; b = bend(Y); return np.stack([x * ca + z * sa + b[0], Y, z * ca - x * sa + b[1]], 1)
    def shade(C, P, N): l = C.mean(1) / .34; g = np.clip(sm(-.02, .07, C[:, 1] - C[:, 0]) + moss * sm(.35, .95, N[:, 1] + .25 * np.sin(P[:, 0] * 2.1 + P[:, 2] * 1.7)), 0, 1)[:, None]; return (np.clip(l, .55, 1.5) ** .75)[:, None] * (1 + g * (col(.66, 1.12, .40) - 1)) * 1.30
    raw(p, 'elder', place, 'bark', .62, shade); d = RAW['elder']; r = np.random.default_rng(seed); B = []
    for c, e in zip(d['K'].astype(float), d['E'].astype(float)): c = place(np.r_[[c], [c + [0, .01, 0]]])[0]; B.append((c, e * [wide, h, wide] * r.uniform(1.0, 1.14, 3) + [.25, .1, .25]))
    leaves(p, B, many, size, tone, seed, hang)
@piece(ground=0, reach=1.6)
def elder_a(p): oldtree(p, 16.6, 14.0, lambda y: (0 * y, 0 * y), .4, 1, .8, (.50, .86, 1.50), 20, 1.6, 2, 5)
@piece(ground=0, reach=1.6)
def elder_b(p): oldtree(p, 12.4, 10.8, lambda y: (.9 * sm(1.5, 8, y), .25 * np.sin(y * .5) * sm(.5, 4, y)), 2.3, -1, 1., (.62, .98, 1.02), 23, 1.4, 3, 6)
@piece(ground=0, reach=1.2)
def root_arch(p):
    n = 17; t = np.linspace(0, 1, n); a = -.10 + (PI + .20) * t; X = np.stack([-2.72 * np.cos(a), 4.0 * np.maximum(np.sin(a), 0) ** .9 - np.where(np.sin(a) > 0, 0, .35), .25 * np.sin(2 * a)], 1); r = .47 + .26 * np.abs(np.cos(a)) ** 3
    limb(p, X, r, 12, 'bark', lambda t, a: 1 + .16 * np.cos(4 * a + 9 * t) + .06 * np.sin(3 * a - 7 * t), .7, .9, 1., False); w = 7.5 * t + .6; Y = X + np.stack([-np.cos(a) * np.cos(w), np.sin(a) * np.cos(w), np.sin(w)], 1) * (r * .86)[:, None]; limb(p, Y, .21 + .07 * np.abs(np.cos(a)), 7, 'bark', None, .8, 1.0, 1.02, False)
    for s, z, k in ((-1, .75, 1.0), (-1, -.85, .8), (1, .9, .9), (1, -.7, 1.1), (1, .1, .7), (-1, .0, .7)): b = V3(s * 2.75, 0, 0); limb(p, curve([b + [s * .05, 1.15 * k, z * .3], b + [s * .30 * k, .5, z * .8], b + [s * .75 * k, .12, z * 1.4], b + [s * 1.05 * k, -.22, z * 1.8]], 6), np.array([.34, .30, .22, .16, .11, .05]) * (.8 + .3 * k), 6, 'bark', None, .8, 1., 1., False)
    for i, (k, q) in enumerate(((5, 0), (8, .1), (11, -.1), (3, .25))): pad(p, X[k][0], X[k][1] + r[k] * .92, X[k][2] + q, .55, .36, .10, i, (0, -math.atan2(X[k + 1][1] - X[k - 1][1], X[k + 1][0] - X[k - 1][0]) * -1))
    leaves(p, [((-1.6, 3.85, .1), (.62, .34, .55)), ((1.9, 3.35, -.1), (.55, .32, .5))], 22, .72, (.8, 1., .8), 3, 4)

# ------------------------------------------------------------------ what glows in the grove
def shroom(p, x, y, z, r, h, lean=(0, 0), cap='capb', seed=0, seg=20, flat=.62, skirt=True):
    """a round cap that hangs over, bright gills under it, a soft foot"""
    q = np.random.default_rng(seed); L = curve([(0, 0, 0), (lean[0] * .2, h * .4, lean[1] * .2), (lean[0], h * flat, lean[1])], 5); c = col(.80, .90, 1) if cap == 'capb' else col(1, .92, .80); g = col(.66, .96, 1) if cap == 'capb' else col(1, .86, .56); s = r * .23
    with p.at(x, y, z):
        limb(p, L, np.array([1.5, 1.05, .92, .95, 1.1]) * s, 9, 'stem', None, 1., 0, c, False); T = L[-1]
        with p.at(*T, rx=lean[1] / h * .7, rz=-lean[0] / h * .7):
            k = h * (1 - flat); A = seg if not p.lo else 9; wob = q.uniform(0, 6)
            P = [(0, k), (r * .30, k * .965), (r * .60, k * .80), (r * .84, k * .46), (r * .97, k * .08), (r * 1.0, -k * .10), (r * .955, -k * .16)]; p.lathe([(a, b, cap, dict(uvv=((max(0, i - 1)) / 6 * .98, i / 6 * .98), n=max(3, round(TAU * r / 4.0 * 2 * 3)) / 3 if False else max(1, round(r * 2.2)))) for i, (a, b) in enumerate(P)], A, cap, b=0, soft=88)
            p.lathe([(r * .955, -k * .16), (r * .62, k * .06, 'gills', dict(uvv=(1, .5), n=max(1, round(r * 1.2)))), (s * .8, k * .17, 'gills', dict(uvv=(.5, 0), n=max(1, round(r * 1.2))))], A, 'gills', b=0, soft=80, tint=g)
            if skirt and not p.lo: p.lathe([(s * 1.0, -h * .10), (s * 1.55, -h * .17), (s * 1.75, -h * .22), (s * 1.0, -h * .17)], 9, 'stem', b=0, soft=70, tint=c)
@piece(ground=0)
def shroom_s(p): shroom(p, 0, 0, 0, .20, .45, (.02, .02), 'capb', 1, 14); shroom(p, .24, 0, .10, .14, .30, (.05, .02), 'capb', 2, 12, skirt=False); shroom(p, -.14, 0, .20, .11, .21, (-.04, .03), 'capb', 3, 11, skirt=False)
@piece(ground=0)
def shroom_m(p): shroom(p, 0, 0, 0, .68, 1.3, (.05, .03), 'capo', 1, 22); shroom(p, .56, 0, .34, .30, .62, (.10, .06), 'capo', 2, 16); shroom(p, -.46, 0, .42, .24, .42, (-.07, .07), 'capo', 3, 14); pad(p, .1, 0, .15, .62, .5, .10, 4)
@piece(ground=-1.6)
def shroom_l(p):
    shroom(p, 0, -1.6, 0, 1.5, 1.6, (0, 0), 'capb', 1, 32, .50); [shroom(p, x, -1.6, z, r, h, l, 'capb', i + 5, 12, skirt=False) for i, (x, z, r, h, l) in enumerate(((.66, .52, .22, .50, (.08, .06)), (-.62, .55, .17, .36, (-.06, .05)), (-.30, -.72, .20, .44, (-.02, -.08))))]; pad(p, 0, -1.6, 0, .85, .8, .13, 2)

# ------------------------------------------------------------------ crystal and rock
def bunch(p, l): [gem(p, f, d, r, h, t, 6, i * 7 + 1, k) for i, (f, d, r, h, t, k) in enumerate(l)]
def spray(n, R, H, r, tile, seed, out=.55, k=1.):
    q = np.random.default_rng(seed); o = []
    for i in range(n): a = (i + q.uniform(-.25, .25)) / n * TAU; d = R * q.uniform(.34, .62); b = q.uniform(.55, 1); o.append(((math.sin(a) * d, -.12 * H, math.cos(a) * d), (math.sin(a) * out * q.uniform(.6, 1.2), 1, math.cos(a) * out * q.uniform(.6, 1.2)), r * q.uniform(.55, .9), H * b, tile if q.random() > .25 else ('gemt' if tile == 'gemv' else 'gemv'), k))
    return o
@piece(ground=0)
def gem_s(p): bunch(p, [((0, -.05, 0), (.08, 1, .05), .12, .95, 'gemt', 1)] + spray(6, .38, .62, .10, 'gemt', 4, .6)); rock(p, .05, .02, .02, .34, .16, .30, 3, 'stone', 1, 6)
@piece(ground=0)
def gem_m(p): bunch(p, [((0, -.1, 0), (.10, 1, -.04), .30, 2.3, 'gemv', 1), ((.24, -.1, .16), (.34, 1, .22), .22, 1.65, 'gemv', 1), ((-.26, -.1, .08), (-.36, 1, .10), .20, 1.4, 'gemv', 1)] + spray(6, .82, .85, .16, 'gemt', 6, .75)); rock(p, .30, .04, .42, .36, .24, .30, 5, 'stone', 1, 7); rock(p, -.36, .04, -.28, .44, .26, .36, 8, 'stone', 1, 7); pad(p, -.34, .20, -.28, .26, .2, .06, 2)
@piece(ground=0)
def gem_l(p):
    bunch(p, [((0, -.2, 0), (.05, 1, .03), .62, 5.2, 'gemv', 1), ((.52, -.2, .22), (.32, 1, .16), .44, 3.7, 'gemv', 1), ((-.52, -.2, .10), (-.30, 1, .08), .42, 3.2, 'gemt', 1), ((-.08, -.2, -.56), (-.06, 1, -.32), .40, 2.9, 'gemv', 1), ((.06, -.2, .66), (.05, 1, .42), .32, 2.2, 'gemt', 1)] + spray(8, 1.75, 1.35, .24, 'gemv', 9, .75))
    for i, (x, z, a, b, c) in enumerate(((.95, .75, .52, .40, .46), (-.95, .72, .56, .36, .50), (-.8, -.85, .60, .46, .52), (.85, -.75, .54, .38, .5))): rock(p, x, .05, z, a, b, c, 60 + i, 'stone', 2 if i < 2 else 1, 8)
    pad(p, -.95, .32, .72, .34, .30, .08, 3); pad(p, .88, .30, -.75, .32, .28, .07, 5)
@piece()
def gem_step(p):
    n = 8; A = (np.arange(n) + .5) / n * TAU; q = np.random.default_rng(2); R = [1.02 + q.uniform(-.03, .03, n), 1.27 + q.uniform(-.02, .03, n), 1.22 + q.uniform(-.03, .03, n), .72 + q.uniform(-.08, .08, n)]; Y = [0, -.17, -.42, -1.05]; V = lambda k, i: V3(math.sin(A[i % n]) * R[k][i % n], Y[k], math.cos(A[i % n]) * R[k][i % n]); tip = V3(.06, -1.75, .03); Lu = REG['gemt'][4]
    def face(P, v, u, lit): P = np.array(P); N = np.cross(P[1] - P[0], P[2] - P[0]); m = P.mean(0) - [0, -.5, 0]; N = N * np.sign(N @ m); d = unit(np.cross(V3(0, 1, 0), N) + V3(1e-6, 0, 0)); p.put('gemt', P, [N] * len(P), uv('gemt', u + (P - P[0]) @ d * 1.0 / Lu, v), np.minimum(BASE * lit, 1), [[0, 1, 2], [0, 2, 3]][:len(P) - 2])
    for i in range(n):
        u = q.uniform(0, 1); w = lambda: q.uniform(.90, 1.08); a, b = V(0, i), V(0, i + 1); c0 = V3(0, -.004, 0); s = V3(math.sin(A[i] + PI / n) * .52, -.002, math.cos(A[i] + PI / n) * .52); s0 = V3(math.sin(A[i] - PI / n) * .52, -.002, math.cos(A[i] - PI / n) * .52); e = lambda x, y, k: x + (y - x) * k   # the table: a star in it, quiet to stand on
        face([c0, s0, s], [.30, .22, .22], u, 1.02); face([s0, a, s], [.22, .05, .22], u + .2, 1.10); face([s, a, b], [.22, .04, .04], u + .4, 1.0)
        A1, B1, A2, B2, A3, B3 = V(1, i), V(1, i + 1), V(2, i), V(2, i + 1), V(3, i), V(3, i + 1); face([a, b, B1, A1], [.02, .02, .20, .20], u, 1.14); face([A1, B1, B2, A2], [.22, .22, .42, .42], u + .1, w()); face([A2, B2, B3, A3], [.42, .42, .75, .75], u + .3, w()); face([A3, B3, tip], [.75, .75, .98], u + .5, w() * .95)
        if not p.lo:                                                            # the bright thin cut along the edge you see from above
            o = lambda P, k: P * [k, 1, k]; p.sweep([o(a, .995) + [0, .0, 0], o(b, .995)], [(-.018, -.02), (.018, -.02), (.012, .004), (-.012, .004)], 'gemw', cap=False, tint=(.86, 1.1, 1.1)); p.sweep([A1, B1], [(-.014, -.014), (.014, -.014), (.014, .014), (-.014, .014)], 'gemw', cap=False, tint=(.8, 1.08, 1.1))
    for i, (a, r, h) in enumerate(((.4, .16, .62), (2.6, .13, .5), (4.4, .18, .7))): gem(p, (math.sin(a) * .8, -.72, math.cos(a) * .8), (math.sin(a) * .8, -1, math.cos(a) * .8), r, h, 'gemv', 6, i, 1., .4)
def crag(p, x, z, r, y0, y1, seed, n=7, lean=(0, 0), tile='stone', tint=1., top=.62, moss=True):
    """one tall face of rock: sides that are cut flat, a broken shoulder, a slanting top"""
    q = np.random.default_rng(seed); A = np.sort((np.arange(n) + q.uniform(-.3, .3, n)) / n * TAU); w = q.uniform(.82, 1.14, n) * r; H = y1 - y0; L = [(0, 1.10), (.30, 1.0), (.62, .90), (.88, .78), (1.0, top)]; L = [L[0], L[2], L[4]] if p.lo else L; P = np.zeros((len(L), n, 3)); sl = q.normal(0, .16, 2)
    for i, (t, k) in enumerate(L): j = q.uniform(.90, 1.09, n) if 0 < i < len(L) - 1 else np.ones(n); X, Z = np.sin(A) * w * k * j, np.cos(A) * w * k * j; P[i] = np.stack([x + X + lean[0] * t * H, y0 + H * t + 0 * X + (q.uniform(-.05, .05, n) * H * .5 if 0 < i < len(L) - 1 else 0) + (X * sl[0] + Z * sl[1] if i == len(L) - 1 else 0), z + Z + lean[1] * t * H], 1)
    Lu, Lv = REG[tile][4:6]; o = q.uniform(0, 1, 2); e = .07
    for i in range(n):
        j = (i + 1) % n; lit = q.uniform(.90, 1.05)
        for k in range(len(L) - 1):
            a, b, c, d = P[k, i], P[k, j], P[k + 1, j], P[k + 1, i]; f = lambda s, t: (a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t; Q = np.array([f(e, .0), f(1 - e, .0), f(1 - e, 1.), f(e, 1.)]); N = np.cross(Q[1] - Q[0], Q[3] - Q[0]); N *= np.sign(N @ (Q.mean(0) - [x + lean[0] * H * .5, Q[:, 1].mean(), z + lean[1] * H * .5])); h = np.linalg.norm(Q[3] - Q[0]); wd = np.linalg.norm(Q[1] - Q[0]); sc = min(1, .9 * Lv / wd)
            U = uv(tile, o[0] + Q[:, 1] * .8 / Lu + i * .13, .04 + (i * .31 % 1) * (1 - wd * sc / Lv) * .9 + np.array([0, wd, wd, 0]) * sc / Lv); g = (.80 + .22 * (np.array([L[k][0], L[k][0], L[k + 1][0], L[k + 1][0]])))[:, None]; p.put(tile, Q, [N] * 4, U, np.minimum(BASE * lit * g * np.asarray(tint), 1), [[0, 1, 2], [0, 2, 3]])
            if not p.lo: h_ = (i - 1) % n; a2, d2 = P[k, h_], P[k + 1, h_]; Q2 = np.array([a + (a2 - a) * e, a + (b - a) * e, d + (c - d) * e, d + (d2 - d) * e]); M = unit(np.array([a[0] - x, 0, a[2] - z]) - np.array([lean[0], 0, lean[1]]) * L[k][0] * H + [0, .1, 0]); p.put(tile, Q2, [M] * 4, uv(tile, o[0] + Q2[:, 1] * .8 / Lu, [.5, .53, .53, .5]), np.minimum(np.asarray(tint) * g * 1.10, 1), [[0, 1, 2], [0, 2, 3]])
    T = P[-1]; c = T.mean(0) + [0, .05 * r, 0]; p.put('moss' if moss else tile, np.r_[T, [c]], [(0, 1, 0)], uv('moss' if moss else tile, o[0] + np.r_[T[:, 0], c[0]] / 4, .5 + (np.r_[T[:, 2], c[2]] - z - lean[1] * H) * .25 / max(r, .4)), .86, [[i, (i + 1) % n, n] for i in range(n)])
    if moss and not p.lo: pad(p, c[0], c[1] - .06 * r, c[2], r * top * 1.02, r * top * 1.0, .16 * r + .04, seed, (0, 0), 13)
@piece(ground=0, reach=1.6)
def spire(p):
    with p.at(0, 0, 0, k=(.86, 1, .86)):
        for x, z, r_, y0, y1, sd, n, lean, top, t in ((0, 0, 1.30, -.5, 5.2, 3, 7, (.01, -.02), .84, 1), (.10, -.12, 1.06, 4.5, 9.6, 23, 7, (-.03, .02), .82, .98), (.0, .02, .80, 8.9, 14, 31, 6, (.03, -.02), .42, 1.02),
            (.86, .42, .86, -.5, 7.6, 5, 6, (-.004, .012), .66, .97), (-.84, .30, .84, -.5, 6.2, 8, 6, (.004, .004), .72, 1.03), (.10, -.94, .80, -.5, 6.9, 11, 6, (0, .008), .66, .95), (-.42, 1.06, .72, -.5, 3.4, 14, 6, (0, .012), .78, 1.), (1.22, -.55, .66, -.5, 2.6, 17, 6, (.01, 0), .8, 1.03), (-1.12, -.66, .60, -.5, 1.8, 21, 6, (0, 0), .85, .98),
            (-.55, -.40, .50, 5.0, 10.6, 37, 5, (.0, .0), .6, .96)): crag(p, x, z, r_, y0, y1, sd, n, lean, tint=t, top=top)
        G = (((-.98, 6.0, .60), (-.6, 1, .7), .24, 1.7, 'gemv'), ((-.70, 6.0, .82), (-.1, 1, .9), .17, 1.15, 'gemv'), ((-1.26, 5.9, .25), (-1.1, 1, .2), .15, .95, 'gemt'), ((1.42, 2.35, -.12), (.8, 1, .5), .22, 1.35, 'gemt'), ((1.60, 2.35, -.50), (1.2, 1, -.1), .15, .85, 'gemv'), ((1.05, 7.35, .80), (.5, 1, .6), .19, 1.25, 'gemv'), ((1.25, 7.35, .42), (1, 1, .1), .13, .8, 'gemt'), ((-.35, 3.2, 1.55), (-.1, 1, .8), .20, 1.2, 'gemt'), ((-.72, 3.2, 1.42), (-.7, 1, .7), .14, .8, 'gemv'), ((.42, 9.4, .55), (.4, 1, .6), .17, 1.1, 'gemv'))
        for i, (f, d, r_, h, t) in enumerate(G[::2] if p.lo else G): gem(p, f, d, r_, h, t, 6, i + 1)
@piece(ground=0)
def windvane(p):
    p.lathe([(0, 2.30), (.045, 2.29), (.05, 2.2), (.065, .5), (.07, .2)], 10, 'wood', b=.01, soft=60); [p.lathe([(.06, y + .05), (.085, y + .04), (.09, y), (.085, y - .04), (.06, y - .05)], 10, 'gold', b=0, soft=80) for y in (2.0, 1.1)]
    for i in range(4):
        with p.at(0, 1.72, 0, ry=i * PI / 2): p.box((0, 0, .20), (.025, .025, .36), 'bronze', b=.005); knob(p, 0, -.045, .40, .032, 'gold', 7)
    for i in range(5): a = i / 5 * TAU; rock(p, math.sin(a) * .20, .06, math.cos(a) * .20, .17, .15, .15, 70 + i, 'stone', 1, 6, .7, 1., a)
    with p.at(.055, 1.92, 0): p.sweep(curve([(0, 0, 0), (.05, -.25, .06), (.02, -.55, .02), (.10, -.82, .10)], 7), [(-.055, -.004), (.055, -.004), (.055, .004), (-.055, .004)], 'silk', up=(1, 0, 0), tint=ROSE)
    pad(p, -.12, .15, .14, .12, .10, .03, 1)
@piece()
def windvane_top(p):
    p.lathe([(.035, .06), (.05, .03), (.05, -.02), (.03, -.03)], 9, 'gold', b=0); p.lathe([(0, .10), (.022, .09), (.022, .0)], 7, 'bronze', b=0)
    f = [(.62, .30), (.50, .36), (.40, .37), (.24, .33), (.10, .36), (-.06, .52), (-.24, .60), (-.16, .46), (-.14, .36), (-.34, .34), (-.62, .46), (-.50, .30), (-.66, .16), (-.36, .24), (-.12, .20), (.14, .16), (.36, .20), (.50, .28)]   # a swallow of bronze that points into the wind
    with p.at(0, 0, 0, ry=-PI / 2, rx=-PI / 2): p.prism([(a, b) for a, b in f[::-1]], .022, -.022, 'gold', b=.012, bottom=True, soft=50)
    for s in (-1, 1): p.sweep([(0, .32, .04), (s * .20, .38, -.06), (s * .40, .36, -.24)], [(-.07, -.007), (.07, -.007), (.07, .007), (-.07, .007)], 'bronze', scale=[1.1, .8, .25])

# ------------------------------------------------------------------ the pool of the moon
def ringblock(p, a0, a1, r0, r1, d, cy, seed, tile='stone', tint=1., z=0., drop=0.):
    """a stone of a round gate: straight when made, bent to its place"""
    q = np.random.default_rng(seed); m = (a0 + a1) / 2; L = (a1 - a0) * (r0 + r1) / 2; o = q.normal(0, .012, 2)
    def f(P): a = m + P[:, 0] / ((r0 + r1) / 2); r = P[:, 1] + (r0 + r1) / 2 + o[0]; return np.stack([r * np.sin(a), cy + r * np.cos(a) - drop, P[:, 2] + z + o[1]], 1)
    with warp(p, f): p.box((0, 0, 0), (L - .035, r1 - r0, d + q.uniform(-.05, .05)), tile, b=.045, wear=.55, n=(2, 1, 1), grain=0, tint=np.asarray(tint) * q.uniform(.90, 1.06), edge=1.)
@piece(ground=0, reach=1.2)
def inkgate(p):
    cy, r0 = 3.55, 2.62; q = np.random.default_rng(4); n = 20; pale = col(1.05, 1.05, 1.06)
    for i in range(n):                                                         # angle from the top; the gap is at the top right, the foot goes under the ground
        a = -PI + i / n * TAU + .02; b = a + TAU / n - .0
        if .02 < (a + b) / 2 < .75 or abs((a + b) / 2) > 2.30: continue
        if i % 3 == 1 and not p.lo: c = (a + b) / 2 + q.uniform(-.03, .03); ringblock(p, a, c, r0, r0 + .52, .92, cy, i, tint=pale); ringblock(p, c, b, r0, r0 + .52, .92, cy, i + 50, tint=pale)
        else: ringblock(p, a, b, r0, r0 + .52, .92, cy, i, tint=pale)
        k = .5 * TAU / n
        if .10 < (a + b) / 2 + k * .5 < .62: continue
        ringblock(p, a + k * .7, b + k * .7, r0 + .50, r0 + .84, 1.12, cy, i + 90, tint=pale * .97)
    ringblock(p, .70, .86, r0 + .02, r0 + .80, .90, cy, 77, tint=pale, drop=.05)
    for i, (x, y, z, a, b, c, t) in enumerate(((-2.72, .62, .0, 1.35, 1.30, 1.25, .04), (2.74, .58, .05, 1.30, 1.22, 1.3, -.05), (-2.62, 1.50, -.02, 1.02, .62, 1.05, .10), (2.62, 1.42, .0, .98, .60, 1.0, -.08), (-3.62, .34, .30, .74, .72, .9, .3), (3.62, .32, -.25, .72, .66, .85, -.35))): 
        with p.at(x, y, z, ry=t): p.box((0, 0, 0), (a, b, c), 'mossy', b=.07, wear=.6, n=(2, 1, 2), top=True, tint=pale)
    for i, (x, z, a, b, c) in enumerate(((-2.75, .95, .55, .42, .45), (2.6, .92, .62, .40, .5), (1.75, 1.05, .34, .26, .3), (-3.6, .95, .34, .28, .32), (2.9, -.95, .5, .36, .42), (-2.7, -.95, .42, .34, .4))): rock(p, x, .10, z, a, b, c, 80 + i, 'stone', 1 if i > 2 else 2, 8, .55, pale)
    for i, (a, w, z) in enumerate(((-.75, .62, 0), (-1.05, .5, .15), (.98, .46, -.05), (-.42, .42, .1), (1.42, .3, .2))): r = r0 + .86; pad(p, r * math.sin(a), cy + r * math.cos(a) - .05, z, w, .46, .10, i, (0, -a * .92))
    leaves(p, [((-2.35, 6.0, .1), (.55, .30, .5)), ((-3.05, 5.2, .15), (.42, .28, .42)), ((2.95, 5.35, .0), (.42, .26, .42))], 18, .60, (.72, .90, .78), 4, 5)
    if not p.lo: pipe(p, curve([(-.05, 6.6, .2), (.5, 5.7, .25), (1.3, 5.6, .2), (2.1, 6.0, .15)], 8), .025, 'bark', 5); pipe(p, curve([(2.75, 1.2, .5), (3.02, 2.4, .58), (2.72, 3.4, .52), (2.95, 4.4, .55), (2.6, 5.2, .5)], 10), .04, 'bark', 5)
@piece(ground=-.6)
def inkstone(p):
    ink = col(.40, .43, .54); p.lathe([(1.02, -.07), (1.02, -.02), (1.06, 0), (1.32, 0), (1.38, -.04), (1.40, -.12), (1.36, -.17), (1.36, -.42, 'frieze', dict(n=6)), (1.40, -.46), (1.40, -.54), (1.32, -.6)], 34, 'stone', b=.018, tint=ink); p.lathe([(0, -.055), (1.05, -.055, 'ink', dict(flat=2.14))], 30, 'ink', b=0, tint=1.1)
    for i, a in enumerate((2.3, 5.2)): pad(p, math.sin(a) * 1.24, -.01, math.cos(a) * 1.24, .20, .16, .04, i)
    with p.at(.80, .055, .78, ry=.8, rz=PI / 2): p.lathe([(0, .62), (.03, .60), (.034, .2), (.04, -.45), (.0, -.46)], 8, 'bamboo', b=0, soft=50); p.lathe([(.04, -.45), (.05, -.52), (.045, -.62), (0, -.78)], 8, 'silk', b=0, soft=80, tint=(.20, .20, .28))

# ------------------------------------------------------------------ the camp
def flames(p, y, h, r, n=3):
    """tongues of fire, twisted, each a little leaf of light"""
    for i in range(n + 1):
        a = i / n * TAU; k = 1.0 if i == n else .66 + .1 * (i % 2); x, z = (0, 0) if i == n else (math.sin(a) * r * .55, math.cos(a) * r * .55); m = 6; t = np.linspace(0, 1, m); A = np.linspace(0, TAU, 5 if p.lo else 8); R = r * .62 * k * np.sin(PI * np.minimum(1, t * .86 + .14) ** .72) ** .9; R[-1] = .004
        P = np.stack([np.stack([x * (1 - .4 * q) + np.cos(A + q * 1.6) * R[j] * .8 + math.sin(q * 5 + i) * r * .16 * q, np.full(len(A), y + h * k * q), z * (1 - .4 * q) + np.sin(A + q * 1.6) * R[j] * .8 + math.cos(q * 4 + i * 2) * r * .14 * q], 1) for j, q in enumerate(t)]); grid(p, P, 'flame', lambda m_, k_: uv('flame', np.linspace(.1, .9, k_)[None] * np.ones((m_, 1)), (1 - t * .96)[:, None] * np.ones((1, k_))), 1.15, True, P.mean(1, keepdims=True))
@piece(ground=0, reach=.5)
def campfire(p):
    q = np.random.default_rng(3)
    for i in range(10): a = (i + q.uniform(-.1, .1)) / 10 * TAU; rock(p, math.sin(a) * .62, .06, math.cos(a) * .62, .20, q.uniform(.13, .18), .16, i + 5, 'stone', 1, 7, .65, q.uniform(.86, 1.05), a)
    p.lathe([(0, .05), (.52, .03, 'ember', dict(flat=1.5))], 12, 'ember', b=0, tint=.75)
    for i in range(6):
        a = i / 6 * TAU + .2; e = V3(math.sin(a) * .40, .04, math.cos(a) * .40); t = V3(-math.sin(a) * .06, .46, -math.cos(a) * .06); pipe(p, [e, t], .055, 'bark', 7, cap=False)
        for c, d in ((e, e - t), (t, t - e)): d = unit(d); X = np.array([c, c + d * .012]); p.sweep(X, [(.055 * math.cos(b), .055 * math.sin(b)) for b in np.arange(7) * TAU / 7], 'plank', soft=80, up=frames(X)[2])
    flames(p, .10, .74, .27)
def twigs(p, r, y, n, seed, w=.016):
    q = np.random.default_rng(seed)
    for i in range(n): a = q.uniform(0, TAU); L = q.uniform(.5, 1.0); k = r + q.uniform(-.05, .06); A = np.linspace(a, a + L / r, 5); h = y + q.uniform(-.09, .06); s = q.uniform(-.06, .08); limb(p, [(math.sin(b) * (k + .10 * abs(j - 2) / 2 * (i % 2)), h + s * (j - 2) / 2, math.cos(b) * (k + .10 * abs(j - 2) / 2 * (i % 2))) for j, b in enumerate(A)], np.array([.5, 1, 1.1, .9, .4]) * w, 4, 'bark', None, 1., 0, 1.15, False)
@piece(ground=0, reach=.4)
def nest(p):
    p.lathe([(.50, .15), (.58, .27), (.67, .305), (.76, .25), (.79, .15), (.73, .05), (.64, 0)], 26, 'straw', b=0, soft=85); twigs(p, .69, .24, 0 if p.lo else 24, 2)
    A = np.linspace(0, TAU, 25); P = np.array([np.stack([np.cos(A) * r * (1 + .03 * np.sin(A * 6)), np.full(25, y) + .012 * np.sin(A * 5 + r * 8) * (r > .1), np.sin(A) * r * (1 + .03 * np.sin(A * 6))], 1) for r, y in ((.01, .12), (.20, .125), (.36, .145), (.48, .185), (.56, .19), (.60, .13))]); P[:, -1] = P[:, 0]; grid(p, P, 'silk', lambda m, k: uv('silk', .3 + P[..., 0] / 3.2, .5 + P[..., 2] * .7), col(1.06, 1.0, .88), True, np.zeros((1, 1, 3)) - [0, 2, 0])
    puff(p, -.28, .24, -.34, .20, .075, .17, tint=TEAL, turn=.6, seg=14); puff(p, .10, .25, -.42, .19, .07, .16, tint=HONEY, turn=-.3, seg=14)
@piece(ground=0, reach=.4)
def cushion(p):
    puff(p, 0, .11, 0, .54, .108, .54, tint=ROSE * .96, seg=26); p.lathe([(.525, .125), (.555, .118), (.555, .100), (.525, .094)], 26, 'gold', b=0, soft=80, u0=0); knob(p, 0, .185, 0, .028, 'gold', 8, .6)
    for i in range(4): a = i / 4 * TAU + PI / 4; tassel(p, math.sin(a) * .55, .10, math.cos(a) * .55, .09, .022) if not p.lo else None
@piece(ground=-.45, reach=.5)
def logseat(p):
    n = 7 if p.lo else 11; A = np.linspace(PI, TAU, n); O = [(.35 * math.cos(a), .03 + .335 * math.sin(a)) for a in A]; m = 3 if p.lo else 7; X = np.linspace(-1.19, 1.19, m)
    P = np.array([[(x + .0, y * (1 + .03 * math.sin(x * 4 + z * 6)) - .03, z * (1 + .015 * math.sin(x * 5))) for z, y in O] for x in X]); P[..., 1] = np.minimum(P[..., 1], 0); grid(p, P, 'bark', lambda m, k: uv('bark', X[:, None] / 5.12 * np.ones((1, k)), np.linspace(.05, .95, k)[None] * np.ones((m, 1))), 1., False, np.stack([X, 0 * X + .3, 0 * X], 1)[:, None])
    p.box((0, -.018, 0), (2.38, .036, .69), 'plank', b=.012, grain=0, n=(3, 1, 1), wear=.3)
    for s in (-1, 1):
        E = P[0 if s < 0 else -1]; c = V3(s * 1.192, -.01, 0); p.put('rings', np.r_[E + [s * .002, 0, 0], [c]], [(s, 0, 0)], uv('rings', np.r_[.5 + E[:, 2] / .72, .5], np.r_[.5 - E[:, 1] / .72, .5]), .95, [[i, i + 1, len(E)] for i in range(len(E) - 1)]); rock(p, s * .78, -.36, 0, .17, .15, .30, 30 + s, 'stone', 1, 6, .7)
    pad(p, -.74, -.01, -.16, .26, .13, .035, 2); pad(p, 1.0, -.10, .29, .16, .07, .04, 5, (.7, 0))
@piece()
def lantern_float(p):
    with p.at(0, .37, 0): lantern(p, 0, 0, 0, .25, .52, 16, False)
    p.sweep([(.13 * math.sin(a), .34 + .10 * math.cos(a), 0) for a in np.linspace(-1.75, 1.75, 4 if p.lo else 9)], [(-.012, -.012), (.012, -.012), (.012, .012), (-.012, .012)], 'bronze', up=(0, 0, 1), soft=60); tassel(p, 0, -.31, 0, .26, .04)
    for i in range(3): a = i / 3 * TAU; p.sweep(curve([(math.sin(a) * .15, -.27, math.cos(a) * .15), (math.sin(a) * .20, -.40, math.cos(a) * .20), (math.sin(a) * .16, -.52, math.cos(a) * .16)], 5), [(-.022, -.003), (.022, -.003), (.022, .003), (-.022, .003)], 'silk', up=(math.sin(a), 0, math.cos(a)), tint=ROSE) if not p.lo else None

# ------------------------------------------------------------------ things for the sanctuary
@piece(ground=0)
def t_swing(p):
    for s in (-1, 1):
        x = s * .86; [limb(p, curve([(x + s * .05, -.05, z * .42), (x, 1.1, z * .20), (x - s * .02, 2.12, z * .04)], 5), [.075, .068, .062, .058, .052], 8, 'bark', None, .9, .3) for z in (-1, 1)]; p.lathe([(.0, 2.0)], 3) if False else None; rock(p, x + s * .05, .02, .42, .15, .11, .14, 5 + s, 'stone', 1, 6); rock(p, x + s * .05, .02, -.42, .14, .10, .14, 9 + s, 'stone', 1, 6)
        pipe(p, [(x - s * .02 + .085 * math.sin(a) * 0, 2.05 + .02 * i, 0) for i, a in enumerate((0, 1, 2))], .10, 'rope', 8)
    p.sweep(curve([(-1.12, 2.24, 0), (-.8, 2.12, 0), (0, 2.09, 0), (.8, 2.12, 0), (1.12, 2.24, 0)], 9), [(.062 * math.cos(a), .062 * math.sin(a)) for a in np.arange(8) * TAU / 8], 'lacquer', soft=70); [knob(p, s * 1.13, 2.19, 0, .045, 'gold', 8) for s in (-1, 1)]
    leaves(p, [((-.95, 2.20, .02), (.20, .13, .18)), ((.98, 2.22, 0), (.17, .12, .16))], 30, .32, (1, 1, .8), 2, 2)
@piece()
def t_swing_seat(p):
    for x in (-.40, .40): pipe(p, [(x, 0, 0), (x, -.8, 0), (x, -1.56, 0)], .018, 'rope', 6); p.lathe([(0, 0)], 3) if False else None; p.lathe([(.022, -1.46), (.045, -1.49), (.045, -1.53), (.02, -1.56)], 8, 'rope', b=0, soft=80) if False else None
    p.box((0, -1.57, 0), (1.02, .055, .38), 'plank', b=.018, grain=0, n=(3, 1, 1), wear=.3); puff(p, 0, -1.515, 0, .34, .045, .17, tint=SKY, seg=16)
    for i, y in enumerate((-.35, -.62, -.9)): [leaves(p, [((x, y, 0), (.05, .06, .05))], 60, .25, (1, 1, .85), i) for x in (-.40, .40)] if False else None
@piece(ground=0)
def t_fountain(p):
    p.lathe([(1.50, .40), (1.50, .50), (1.56, .53), (1.74, .53), (1.79, .49), (1.79, .42), (1.72, .38), (1.70, .16, 'petals', dict(n=20, uvv=(1, 0))), (1.78, .12), (1.80, .06), (1.80, 0, 'mossy', dict(v=.02))], 36, 'stone', b=.018); p.lathe([(0, .435), (1.52, .435, 'pool', dict(flat=3.1))], 30, 'pool', b=0)
    p.lathe([(.24, .98), (.17, .92), (.15, .70), (.22, .56), (.34, .50), (.36, .42)], 16, 'stone', b=.012, soft=60); p.lathe([(.74, 1.20), (.80, 1.24), (.86, 1.22), (.86, 1.17), (.66, 1.04, 'petals', dict(n=14)), (.24, .96)], 28, 'stone', b=.012, soft=50); p.lathe([(0, 1.185), (.77, 1.185, 'pool', dict(flat=1.6))], 24, 'pool', b=0)
    p.lathe([(.14, 1.62), (.10, 1.56), (.10, 1.36), (.20, 1.24), (.22, 1.17)], 12, 'stone', b=.01, soft=60); p.lathe([(.40, 1.77), (.44, 1.80), (.48, 1.78), (.47, 1.73), (.34, 1.66, 'petals', dict(n=10)), (.12, 1.60)], 22, 'stone', b=.01, soft=50); p.lathe([(0, 1.75), (.41, 1.75, 'pool', dict(flat=.9))], 18, 'pool', b=0); p.lathe([(0, 2.14), (.05, 2.12), (.10, 2.02), (.06, 1.92), (.09, 1.84), (.10, 1.74)], 12, 'jade', b=0, soft=70)
    n = 1 if p.lo else 5
    for (r, y, r2, y2, k) in ((.48, 1.78, .60, 1.20, 5), (.86, 1.22, 1.04, .44, 7)):                # thin sheets of water between the petals
        for i in range(k): a = (i + .3) / k * TAU; w = .20; t = np.linspace(0, 1, 2 if p.lo else 5); q = np.linspace(-w, w, 2 if p.lo else 4); P = np.array([[(math.sin(a + b / (1 + .3 * s)) * (r + (r2 - r) * s ** .5), y + .02 - (y - y2) * s ** 1.7, math.cos(a + b / (1 + .3 * s)) * (r + (r2 - r) * s ** .5)) for b in q] for s in t]); [p.put('pool', P.reshape(-1, 3), np.tile([math.sin(a) * f, .15, math.cos(a) * f], (P.shape[0] * P.shape[1], 1)), uv('pool', (.05 + .3 * np.linspace(0, 1, len(q))[None] * np.ones((len(t), 1))).ravel(), (.02 + .16 * t[:, None] * np.ones((1, len(q)))).ravel()), 1.1, [x for u in range(len(t) - 1) for v in range(len(q) - 1) for x in ([u * len(q) + v, u * len(q) + v + 1, (u + 1) * len(q) + v + 1], [u * len(q) + v, (u + 1) * len(q) + v + 1, (u + 1) * len(q) + v])]) for f in (1, -1)]
    for i, a in enumerate((.8, 3.6)): pad(p, math.sin(a) * 1.66, .52, math.cos(a) * 1.66, .22, .14, .05, i); 
    for i, (x, z) in enumerate(((.95, .75), (-1.05, .5), (-.3, -1.1))): 
        with p.at(x, .445, z, ry=i * 2): p.lathe([(0, .0), (.19, .004, 'lily', dict(flat=.40)), (.19, -.006)], 12, 'lily', b=0)
@piece(ground=0)
def t_lanterntree(p):
    L, R, _ = trunk(p, None, [(0, -.12, 0), (.10, .55, .04), (-.10, 1.15, 0), (.12, 1.75, .03)], .22, 5, 4, .5, 1.4, 8); q = np.random.default_rng(6); roots(p, .22, 6, 5, .85, .8, 1.1); T = V3(.10, 1.6, .02); E = []
    for i in range(6): a = i / 6 * TAU + .3; k = q.uniform(.95, 1.25); e = V3(math.sin(a) * k, 2.25 + .28 * (i % 3), math.cos(a) * k); limb(p, curve([T - [0, .22, 0], T + (e - T) * .40 + [0, .10, 0], e], 5), [.115, .09, .065, .045, .03], 6, 'bark', None, .9, .3); E.append(e)
    limb(p, curve([T, T + [.05, .55, .05], T + [-.10, 1.15, 0]], 4), [.12, .09, .06, .03], 6, 'bark', None, .9, .3); E.append(T + [-.1, 1.2, 0])
    leaves(p, [(e + [0, .10, 0], (.46, .30, .44)) for e in E[:6]] + [(E[6] + [0, .12, 0], (.58, .36, .56)), (T + [0, .85, 0], (.6, .34, .6))], 26, .55, (1.0, 1.0, .72), 8, 0)
    for i, e in enumerate(E[:6]): c = T + (e - T) * (.80 if i % 2 else .98); pipe(p, [(c[0], c[1] - .02, c[2]), (c[0], c[1] - .14 - .16 * (i % 2), c[2])], .010, 'rope', 4, cap=False) if not p.lo else None; lantern(p, c[0], c[1] - .12 - .16 * (i % 2), c[2], .125, .24, 10, i % 2 == 0)
@piece(ground=0)
def t_mill(p):
    shell(p, [(1.16, 0), (1.10, .55)], 20); p.lathe([(1.06, .62), (1.14, .60), (1.17, .55), (1.12, .52)], 24, 'clay', b=.012); p.lathe([(.74, 2.62), (.80, 2.0), (.92, 1.2), (1.06, .60)], 22, 'plaster', b=0, soft=80)
    for i in range(6): a = i / 6 * TAU + .52; p.sweep([(math.sin(a) * r, y, math.cos(a) * r) for r, y in ((1.08, .60), (.94, 1.2), (.82, 2.0), (.76, 2.62))], [(-.05, -.03), (.05, -.03), (.05, .03), (-.05, .03)], 'wood', up=(math.sin(a), .2, math.cos(a)))
    n = 18 if p.lo else 26; T = [(0, 3.62), (.20, 3.36), (.48, 3.02), (.80, 2.74), (1.06, 2.60)]; X = np.array(T); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
    p.lathe([(a, b, 'rows', dict(n=0, v=0)) if False else (a, b) for a, b in T], n, 'jade', b=0, soft=80) if p.lo else [p.sweep([(math.sin(i / n * TAU) * a, b + .02, math.cos(i / n * TAU) * a) for a, b in T[1:]], [(-.055, -.02), (-.04, .035), (.04, .035), (.055, -.02)], 'tile', up=(0, 1, 0), cap=True, scale=[.45, .75, 1.25, 1.6], soft=60, shut=True) for i in range(n)]
    p.lathe(T, n, 'pan', b=0, soft=80, tint=.8) if not p.lo else None; p.lathe([(1.08, 2.62), (1.09, 2.56), (.74, 2.60)], n, 'lacquer', b=.01); p.lathe([(0, 3.64), (.10, 3.60), (.20, 3.42), (.22, 3.34)], 12, 'gold', b=0, soft=60); knob(p, 0, 3.60, 0, .06, 'gold', 10)
    with p.at(0, 0, 0): p.box((0, .62, 1.02), (.56, 1.12, .14), 'lacquer', b=.02, grain=1); p.box((0, .60, 1.10), (.42, .98, .03), 'plank', b=.01, grain=1); p.box((0, .02, 1.28), (.62, .10, .30), 'stone', b=.02); [p.lathe([(0, 0)], 3) if False else None]; knob(p, .13, .60, 1.115, .025, 'gold', 7); archway(p, .28, 1.14, .98, 1.13, .09, 7)
    for a in (1.6, -1.6): 
        with p.at(math.sin(a) * .87, 1.55, math.cos(a) * .87, ry=a, rx=-.10): p.box((0, 0, 0), (.40, .46, .08), 'wood', b=.015); p.box((0, 0, .045), (.30, .36, .01), 'pane', b=0, faces='Z')
    with p.at(0, 2.65, .82, rx=PI / 2): p.lathe([(0, .30), (.05, .29), (.06, .0), (.12, -.02), (.12, -.12)], 10, 'bronze', b=.01)
    pad(p, -.98, .60, -.5, .22, .2, .05, 2); pot(p, 1.12, 0, .72, .16, .34, 'pot', 'drip', 0, HONEY, 11)
@piece()
def t_mill_sails(p):
    with p.at(0, 0, .0, rx=PI / 2): p.lathe([(0, .11), (.07, .10), (.12, .05), (.13, -.05), (.10, -.07)], 12, 'gold', b=0, soft=60)
    for i in range(4):
        with p.at(0, 0, 0, rz=i * PI / 2 + .3):
            p.box((0, .80, 0), (.07, 1.56, .05), 'wood', b=.012, grain=1); [p.box((.20, y, -.005), (.44, .03, .03), 'wood', b=0, grain=0) for y in np.linspace(.42, 1.50, 4 if p.lo else 6)]; p.box((.40, .96, -.005), (.03, 1.12, .03), 'wood', b=0, grain=1)
            u, v = np.meshgrid(np.linspace(0, 1, 4), np.linspace(0, 1, 5), indexing='ij'); P = np.stack([.05 + .33 * u, .44 + 1.04 * v, .03 + .055 * np.sin(PI * u) * np.sin(PI * v)], -1); c = (col(1, .97, .9), ROSE)[i % 2]
            for f in (1, -1): p.put('silk', P.reshape(-1, 3) + [0, 0, -.004 if f < 0 else 0], np.stack([.5 * (u - .5), 0 * u, np.ones_like(u)], -1).reshape(-1, 3) * f, uv('silk', .1 * i + v / 3.2, u * .9).reshape(-1, 2), c * .98, [t for a in range(3) for b in range(4) for t in ([a * 5 + b, a * 5 + b + 1, a * 5 + b + 6], [a * 5 + b, a * 5 + b + 6, a * 5 + b + 5])])
@piece(ground=0, reach=.5)
def t_teatable(p):
    p.lathe([(0, 0.02, 'straw', dict(flat=2)), (1.06, .02, 'straw'), (1.09, .008), (1.08, 0)], 26, 'straw', b=0); p.lathe([(1.03, .024), (1.03, .034), (1.09, .034), (1.09, .01)], 26, 'silk', b=0, tint=TEAL * .9)
    p.box((0, .385, 0), (.98, .055, .62), 'lacquer', b=.02, grain=0, n=(3, 1, 2)); p.box((0, .335, 0), (.86, .06, .50), 'lacgold', b=.0, faces='xXzZ', fit=(5, 3))
    for x in (-1, 1):
        for z in (-1, 1): p.sweep(curve([(x * .38, .34, z * .22), (x * .44, .24, z * .26), (x * .40, .12, z * .235), (x * .46, .025, z * .27)], 6), [(-.03, -.03), (.03, -.03), (.03, .03), (-.03, .03)], 'lacquer', soft=50, scale=[1.2, 1.1, .8, .8, .9, 1.1], up=(0, 0, 1))
    y = .413; p.box((0, y + .012, 0), (.56, .024, .34), 'plank', b=.008, grain=0)
    with p.at(-.06, y + .024, .0, ry=.5):                                       # the pot, its spout and its ear
        p.lathe([(0, .125), (.03, .122), (.055, .112), (.095, .075), (.10, .045), (.07, .008), (.06, 0)], 16, 'jar', b=0, soft=80); p.lathe([(0, .15), (.014, .145), (.012, .125)], 8, 'gold', b=0); p.sweep(curve([(.085, .045, 0), (.135, .06, 0), (.165, .115, 0)], 5), [(.02 * math.cos(a), .02 * math.sin(a)) for a in np.arange(6) * TAU / 6], 'glaze', scale=[1, .85, .7, .55, .5], soft=80, up=(0, 0, 1), tint=col(.42, .55, .82)); p.sweep([(-.08 - .055 * math.sin(a), .068 + .045 * math.cos(a), 0) for a in np.linspace(.1, 3.0, 7)], [(-.009, -.009), (.009, -.009), (.009, .009), (-.009, .009)], 'glaze', up=(0, 0, 1), soft=80, tint=col(.42, .55, .82))
    for x, z in ((.17, .09), (.18, -.09), (-.30, .20), (.34, .0)): p.lathe([(0, .030, 'glaze', dict(tint=col(.72, .50, .22))), (.032, .030, 'glaze', dict(tint=col(.74, .52, .24))), (.036, .045), (.040, .044), (.030, .008), (.024, 0)], 10, 'glaze', b=0, soft=50) if False else None
    for x, z in ((.17, .09), (.18, -.09), (-.38, .20), (.38, -.20)):
        with p.at(x, y + (.024 if abs(x) < .28 else .0), z): p.lathe([(0, .034), (.034, .034, 'glaze', dict(tint=col(.80, .56, .26))), (.038, .050), (.042, .049), (.032, .010), (.025, 0)], 10, 'glaze', b=0, soft=50)
    with p.at(-.36, y, -.16): p.lathe([(.05, .02), (.09, .035), (.095, .03), (.05, 0)], 12, 'jade', b=0, soft=60); [puff(p, a, .045 + .02 * (i == 3), b, .032, .024, .032, tint=(ROSE, col(1, 1, .95), MINT, ROSE)[i], seg=8) for i, (a, b) in enumerate(((.03, 0), (-.02, .03), (-.02, -.03), (0, 0)))]
    for s, c in ((-1, SKY), (1, HONEY)): puff(p, 0, .10, s * .66, .27, .072, .25, tint=c, seg=18)
@piece(ground=0)
def t_drum(p):
    with p.at(0, 1.02, 0, rx=PI / 2):
        p.lathe([(.50, .40), (.60, .22), (.635, 0), (.60, -.22), (.50, -.40)], 28, 'lacquer', b=0, soft=80); p.lathe([(.612, .13), (.642, .12), (.655, 0), (.642, -.12), (.612, -.13)], 28, 'beam', b=0, soft=80) if False else None
        for f in (1, -1): p.lathe([(0, f * .43, 'skin'), (.47, f * .425, 'skin', dict(flat=.98)), (.52, f * .41), (.535, f * .36), (.53, f * .33)][::f], 26, 'gold', b=.008, soft=45)
        for f in (1, -1):
            for i in range(0 if p.lo else 14): a = i / 14 * TAU; r = .548; p.lathe([(0, 0)], 3) if False else None; q = V3(math.sin(a) * r, f * .30, math.cos(a) * r); K_ = p.at(q[0], q[1], q[2]); K_.__enter__(); p.box((0, 0, 0), (.035, .035, .035), 'gold', b=.01); K_.__exit__(None, None, None)
    for s in (-1, 1):
        x = s * .80; p.box((x, .62, 0), (.10, 1.24, .16), 'lacquer', b=.02, grain=1); p.box((x, .06, 0), (.16, .12, .92), 'lacquer', b=.03, grain=2); [curl(p, 0, 0, 0, .01) if False else None]; knob(p, x, 1.24, 0, .06, 'gold', 10); p.box((s * .70, 1.02, 0), (.14, .10, .10), 'bronze', b=.015)
        for z in (-1, 1): p.sweep(curve([(x, .10, z * .42), (x, .30, z * .30), (x, .62, z * .085)], 5), [(-.035, -.03), (.035, -.03), (.035, .03), (-.035, .03)], 'lacquer', up=(1, 0, 0), tint=.94)
    p.box((0, .16, 0), (1.52, .09, .11), 'lacquer', b=.02, grain=0)
    for s in (-1, 1): 
        with p.at(s * .30, .23, .06, rz=PI / 2 + s * .05, ry=.1): p.lathe([(0, .26), (.035, .245), (.042, .21), (.022, .17), (.016, -.24), (0, -.25)], 8, 'plank', b=0, soft=60)
@piece(ground=0)
def t_crystallamp(p):
    p.lathe([(.12, .44), (.05, .40), (.045, .22), (.09, .17), (.22, .13), (.30, .06), (.31, 0)], 18, 'bronze', b=.012, soft=50); p.lathe([(.07, .33), (.085, .31), (.07, .28)], 12, 'gold', b=0, soft=80)
    for i in range(5): a = i / 5 * TAU; u = lambda r, y: (math.sin(a) * r, y, math.cos(a) * r); p.sweep(curve([u(.08, .40), u(.24, .52), u(.29, .74), u(.21, .92), u(.25, .99)], 8), [(-.028, -.016), (.028, -.016), (.018, .016), (-.018, .016)], 'gold', scale=[1.2, 1.15, 1, .85, .7, .55, .45, .25], soft=60, up=(math.sin(a), 0, math.cos(a)))
    gem(p, (0, .44, 0), (.03, 1, .02), .165, .98, 'gemt', 6, 3, 1.05); [gem(p, (math.sin(a) * .09, .46, math.cos(a) * .09), (math.sin(a) * .42, 1, math.cos(a) * .42), .065, h, 'gemv', 5, i) for i, (a, h) in enumerate(((.5, .52), (2.6, .42), (4.4, .56)))]; pad(p, .2, .07, .17, .12, .08, .03, 1)
@piece(ground=0)
def t_tent(p):
    n = 8; H, r = 2.62, 1.72; A = np.arange(n + 1) / n * TAU + PI / n; S = (col(1, .97, .90), TEAL * .94)
    for i in range(n):
        a, b = A[i], A[i + 1]; m = (a + b) / 2; c = S[i % 2]; front = i == n - 1; ku, kv = (3, 4) if p.lo else (6, 8)
        def f(u, v, a=a, b=b): q = a + (b - a) * u; k = r * (.045 + .955 * v ** 1.38) * (1 - .10 * np.sin(PI * u) * np.sin(PI * np.clip(v, 0, 1)) - .035 * np.sin(PI * u)); y = H * (1 - v) ** 1.0 - .16 * np.sin(PI * v) * np.sin(PI * u); return np.sin(q) * k, np.maximum(y, .012), np.cos(q) * k
        if front:                                                              # two flaps, tied back
            for s in (0, 1):
                def g(u, v, s=s, f=f): w = np.interp(v, [0, .22, .62, 1], [.5, .5, .17, .30]) * u; return f(w if s == 0 else 1 - w, v)
                for d in (1, -1): p.skin(g, 3, kv, 'silk', lambda u, v: (.2 + v * .8, .1 + u * .5), tint=lambda u, v, c=c, d=d: (.95 if d > 0 else .72) * np.asarray(c) * np.ones(u.shape + (3,)) * 1.05 if False else np.asarray(c) * (1.05 if d > 0 else .74), flip=(d < 0) ^ (s == 1))
        else:
            for d in (1, -1): p.skin(f, ku, kv, 'silk', lambda u, v: (.1 * i + v * .8, .08 + u * .84), tint=np.asarray(c) * (1.05 if d > 0 else .74), flip=d < 0)
        X = [f(np.array(0.), np.array(v)) for v in np.linspace(.0, 1, 4 if p.lo else 8)]; p.sweep([V3(*[float(q) for q in x]) * 1.006 for x in X], [(-.022, -.012), (.022, -.012), (.022, .016), (-.022, .016)], 'gold', up=(math.sin(a), .5, math.cos(a)), cap=False)
        if not p.lo and not front: 
            for k in range(3): u = (k + .5) / 3; q = a + (b - a) * u; v = .30; e = V3(*[float(z) for z in f(np.array(u), np.array(v))]); t = unit(V3(math.cos(q), 0, -math.sin(q))); o = V3(math.sin(q), .25, math.cos(q)); w = .125 * (r * v ** 1.38 * TAU / n / 3) / .125 * .55; p.put('silk', [e - t * w + o * .012, e + t * w + o * .012, e - V3(0, .15, 0) + o * .035], [o] * 3, uv('silk', [.3, .33, .315], [.1, .1, .6]), ROSE * .95, [[0, 1, 2]])
    knob(p, 0, H - .06, 0, .075, 'gold', 12); p.lathe([(0, H - .02), (.09, H - .04), (.12, H - .12), (.08, H - .14)], 12, 'gold', b=0, soft=60); p.lathe([(0, .025), (1.56, .02, 'straw')], 20, 'straw', b=0); p.lathe([(0, .036), (.82, .034, 'medal', dict(flat=1.68, tint=ROSE)), (.86, .02)], 22, 'silk', b=0, tint=ROSE) if False else p.lathe([(0, .036), (.86, .034, 'silk', dict(tint=ROSE * .92)), (.96, .034, 'silk', dict(tint=HONEY)), (.98, .02)], 22, 'silk', b=0, tint=ROSE * .92)
    puff(p, -.52, .14, -.62, .34, .11, .30, tint=HONEY, turn=.5, seg=16); puff(p, .40, .13, -.78, .30, .10, .27, tint=SKY, turn=-.4, seg=16); puff(p, .02, .27, -.84, .24, .085, .20, tint=ROSE, seg=14); lantern(p, 0, 1.86, 0, .13, .25, 10, False); pipe(p, [(0, 2.4, 0), (0, 1.84, 0)], .008, 'rope', 4, cap=False)
@piece(ground=0)
def t_pinwheels(p):
    for i, (x, y, z) in enumerate(((-.7, 1.15, .1), (-.3, 1.6, -.3), (.1, 1.25, .35), (.45, 1.75, -.1), (.8, 1.05, .25))): pipe(p, [(x, -.05, z), (x, y * .5, z), (x, y + .02, z)], .022, 'bamboo', 7); p.sweep([(x, y, z - .02), (x, y, z + .07)], [(.012 * math.cos(a), .012 * math.sin(a)) for a in np.arange(6) * TAU / 6], 'gold', soft=80); rock(p, x + .02, .01, z, .10, .07, .09, i, 'stone', 1, 5, .7); pad(p, x - .06, .0, z + .06, .12, .09, .03, i) if i % 2 else None
def vanes(p, c, r=.32):
    """folded paper: every wing curls over from its corner to the middle"""
    n = 4 if p.lo else 6
    for i in range(6):
        with p.at(0, 0, 0, rz=i * TAU / 6):
            u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, 4), indexing='ij'); R = .03 + (r - .03) * u; a = v * .95 * (1 - .15 * u); P = np.stack([np.sin(a) * R, np.cos(a) * R, .012 + .085 * v ** 1.5 * np.sin(PI * np.clip(u * .8 + .14, 0, 1))], -1); N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); N = N * np.sign(N[..., 2:3].sum())
            for f in (1, -1): p.put('wheel', P.reshape(-1, 3) + [0, 0, 0 if f > 0 else -.004], N.reshape(-1, 3) * f, uv('wheel', .1 + .8 * u, .1 + .8 * v).reshape(-1, 2), np.minimum(np.asarray(c[i % 2]) * (1.05 if f > 0 else .82), 1), [t for q in range(n - 1) for b in range(3) for t in ([q * 4 + b, q * 4 + b + 1, q * 4 + b + 5], [q * 4 + b, q * 4 + b + 5, q * 4 + b + 4])])
    with p.at(0, 0, .02, rx=PI / 2): p.lathe([(0, .05), (.022, .042), (.034, .02), (.03, 0)], 9, 'gold', b=0, soft=80)
@piece()
def pinwheel_a(p): vanes(p, (ROSE, col(1, .98, .92)))
@piece()
def pinwheel_b(p): vanes(p, (TEAL, HONEY))
@piece(ground=0)
def t_koi(p):
    p.lathe([(0, .235), (1.46, .235, 'pool', dict(flat=2.98))], 30, 'pool', b=0); p.lathe([(1.42, .30), (1.42, .20)], 30, 'stone', b=0, tint=.8); q = np.random.default_rng(3); n = 9 if p.lo else 17
    for i in range(n): a = (i + q.uniform(-.12, .12)) / n * TAU; rock(p, math.sin(a) * 1.56, .16, math.cos(a) * 1.56, .31 * 17 / n * .98, q.uniform(.18, .25), .24, 20 + i, 'stone', 1 if p.lo else 2 if i % 2 else 1, 7, .62, q.uniform(.9, 1.06), a)
    for i, a in enumerate((.9, 2.9, 4.9)): pad(p, math.sin(a) * 1.62, .33, math.cos(a) * 1.62, .24, .15, .05, i)
    for i, (x, z, r) in enumerate(((.86, .52, .26), (.55, .92, .19), (-.95, -.35, .24), (-.60, -.86, .17))):
        with p.at(x, .255, z, ry=i * 1.7): p.lathe([(0, .0), (r * .9, .006, 'lily', dict(flat=2.1 * r)), (r, .02), (r * .98, -.004)], 14, 'lily', b=0, soft=70)
    for x, z, k in ((.80, .60, 1.), (-.92, -.42, .8)):                             # a lotus on the leaf
        for j in range(8): a = j / 8 * TAU; o = j % 2; s = .10 * k; u = V3(math.sin(a), 0, math.cos(a)); t = V3(math.cos(a), 0, -math.sin(a)); b = V3(x, .262, z); P = [b + u * .01, b + u * s * .55 + t * s * .34 + [0, s * (.35 + .5 * o), 0], b + u * s * (1.05 - .45 * o) + [0, s * (.62 + .75 * o), 0], b + u * s * .55 - t * s * .34 + [0, s * (.35 + .5 * o), 0]]; [p.put('silk', np.array(P) - u * (0 if f > 0 else .003), [(-u * .4 + [0, 1, 0]) * f] * 4, uv('silk', [.02, .03, .04, .03], [.45, .5, .55, .6]), [ROSE * .8 * 1.1, col(1, .86, .88), col(1, .95, .95), col(1, .86, .88)], [[0, 1, 2], [0, 2, 3]]) for f in (1, -1)]
        with p.at(x, .27, z): p.lathe([(0, .03 * k), (.02 * k, .025 * k), (.018 * k, 0)], 7, 'gold', b=0)
def fish(p, L, w):
    n, k = (5, 6) if p.lo else (10, 8); t = np.linspace(0, 1, n); R = w * np.array([np.interp(q, [0, .10, .32, .62, .88, 1], [.05, .55, 1, .72, .26, .12]) for q in t]); A = np.linspace(0, TAU, k + 1); b = .10 * L * np.sin(t * 4.2 + .5); P = np.array([np.stack([b[i] + np.cos(A) * R[i], np.sin(A) * R[i] * .55, np.full(k + 1, L * (.5 - t[i]))], 1) for i in range(n)]); grid(p, P, 'koi', lambda m, c: uv('koi', t[:, None] * .98 * np.ones((1, c)) + .01, (.5 + .42 * np.cos(A))[None] * np.ones((m, 1))), 1.08, True, np.stack([b, 0 * b, L * (.5 - t)], 1)[:, None])
    e = V3(b[-1], 0, -L * .5); fan = [e + [0, 0, .02], e + [w * .85, .02, -L * .26], e + [w * .1, .0, -L * .16], e + [-w * .85, .02, -L * .22]]; fins = [([b[3] + w * .6, 0, L * .22], [b[3] + w * 1.9, -.01, L * .08], [b[3] + w * .8, 0, L * .08]), ([b[3] - w * .6, 0, L * .22], [b[3] - w * 1.9, -.01, L * .08], [b[3] - w * .8, 0, L * .08])]
    for f in (1, -1): p.put('koi', np.array(fan) + [0, .003 * f, 0], [(0, f, 0)] * 4, uv('koi', [.9, .99, .95, .99], [.5, .95, .5, .05]), 1.05, [[0, 1, 2], [0, 2, 3]]); [p.put('koi', np.array(q) + [0, .003 * f, 0], [(0, f, 0)] * 3, uv('koi', [.9, .99, .95], [.9, .95, .95]), 1.05, [[0, 1, 2]]) for q in fins]
    for s in (-1, 1): p.put('ink', [(b[1] + s * w * .34 + a * .012, .028 + .0, L * .385 + c * .012) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 0)] * 4, uv('ink', [.55] * 4, [.7] * 4), .5, [[0, 1, 2], [0, 2, 3]])
@piece()
def t_koi_fish(p):
    with p.at(.78, 0, 0, ry=.0): fish(p, .62, .095)
    with p.at(-.62, -.01, .12, ry=PI + .12): fish(p, .50, .08)
@piece(ground=0)
def t_moonlamp(p):
    X = curve([(-.30, .06, 0), (-.40, .62, 0), (-.34, 1.18, 0), (-.08, 1.60, 0), (.22, 1.66, 0), (.34, 1.58, 0)], 7 if p.lo else 15); p.sweep(X, [(math.cos(a), math.sin(a)) for a in np.arange(8) * TAU / 8], 'bamboo', scale=np.linspace(.042, .020, len(X)), soft=80, up=(0, 0, 1)); [p.lathe([(0, 0)], 3) if False else None]
    for i in (3, 7, 10): 
        if not p.lo: x = X[i]; d = unit(X[i + 1] - X[i - 1]); Y = np.array([x - d * .012, x + d * .012]); p.sweep(Y, [(.048 * (1 - i * .045) * math.cos(a), .048 * (1 - i * .045) * math.sin(a)) for a in np.arange(8) * TAU / 8], 'bamboo', soft=80, up=(0, 0, 1), tint=.85)
    pipe(p, [(.22, 1.67, 0), (.22, 1.60, 0)], .012, 'rope', 5); rock(p, -.10, .04, 0, .46, .16, .34, 8, 'stone', 2, 8, .65); rock(p, .30, .02, .16, .18, .11, .15, 4, 'stone', 1, 7, .65); pad(p, -.05, .15, .04, .28, .20, .05, 3)
    leaves(p, [((-.33, .20, .04), (.08, .07, .08))], 260, .25, (.9, 1, .8), 1) if False else None; tassel(p, .335, 1.56, 0, .16, .022)
@piece()
def t_moonlamp_moon(p):
    pipe(p, [(0, 0, 0), (0, -.16, 0)], .007, 'rope', 4, cap=False); r = .285; c = V3(0, -.16 - r, 0); V, T = BALLS[1 if p.lo else 2]; P = V * r + c; N = V
    for f in (1, -1): q = (T[(V[T].mean(1)[:, 2] * f) > 0]) if True else T; p.put('moon', P, N, uv('moon', .5 + V[:, 0] * .47 * f, .5 - V[:, 1] * .47), 1.05, q)
    p.lathe([(0, -.15), (.05, -.155), (.06, -.175)], 10, 'gold', b=0, soft=80); tassel(p, 0, -.16 - 2 * r, 0, .18, .028)
@piece(ground=0)
def t_kite(p):
    for s in (-1, 1): p.box((s * .20, .30, 0), (.05, .62, .10), 'lacquer', b=.012, grain=1); p.box((s * .20, .03, 0), (.09, .06, .46), 'lacquer', b=.015, grain=2)
    p.box((0, .035, 0), (.46, .05, .10), 'wood', b=.01, grain=0)
    with p.at(0, .52, 0, rz=PI / 2): p.lathe([(0, .27), (.022, .265), (.022, .19), (.13, .185), (.13, .165), (.10, .15), (.095, 0), (.10, -.15), (.13, -.165), (.13, -.185), (.022, -.19), (.022, -.265), (0, -.27)], 14, 'wood', b=0, soft=40); p.lathe([(.098, .148), (.118, .08), (.12, -.08), (.098, -.148)], 14, 'rope', b=0, soft=80)
    p.box((.27, .52, .05), (.03, .03, .12), 'gold', b=.006); rock(p, .30, .02, .22, .14, .09, .12, 4, 'stone', 1, 6, .7); pad(p, -.18, .0, .2, .16, .12, .035, 1)
@piece()
def t_kite_kite(p):
    e = V3(.25, 3.55, -1.35); pipe(p, curve([(0, 0, .05), (.02, .9, -.35), (.12, 2.2, -.92), e], 7 if p.lo else 12), .006, 'rope', 4, cap=False)
    with p.at(*e, rx=-.42, rz=.10):
        E = [(0, .34), (.10, .30), (.42, .52), (.80, .50), (1.02, .30), (.84, .06), (.56, -.10), (.28, -.16), (.16, -.24), (.40, -.60), (.20, -.62), (0, -.34)]; O = E + [(-a, b) for a, b in E[-2:0:-1]]; O = np.array(O); z = lambda P: .10 * np.abs(P[:, 0]) ** 1.5; C = V3(0, .02, .05)
        for f in (1, -1): P = np.r_[np.c_[O, z(O)], [C]]; n = len(O); mid = np.r_[np.c_[O * .55, z(O) + .03]]; Q = np.r_[P, mid]; T = [t for i in range(n) for j in ((i + 1) % n,) for t in ([i, j, n + 1 + j], [i, n + 1 + j, n + 1 + i], [n + 1 + i, n + 1 + j, n])]; p.put('kite', Q + [0, 0, .0 if f > 0 else -.006], np.c_[Q[:, 0] * -.25 * f, Q[:, 1] * 0, np.full(len(Q), f)], uv('kite', .5 + Q[:, 0] * .485, .52 - Q[:, 1] * .74), 1.05 if f > 0 else .9, T)
        for X in ([(-1.0, .30), (0, .22), (1.0, .30)], [(0, .34), (0, -.34)]): p.sweep([(a, b, .10 * abs(a) ** 1.5 - .02) for a, b in X], [(-.012, -.008), (.012, -.008), (.012, .008), (-.012, .008)], 'bamboo', up=(0, 0, 1))
        for s in (-1, 1): p.sweep(curve([(s * .29, -.58, .02), (s * .36, -.95, -.08), (s * .26, -1.30, -.02), (s * .38, -1.62, -.14)], 5 if p.lo else 9), [(-.045, -.003), (.045, -.003), (.045, .003), (-.045, .003)], 'silk', up=(0, .2, 1), tint=(ROSE, TEAL)[s > 0])

# ------------------------------------------------------------------ writing it down
def build(name, lo, rays):
    f, o, _ = PIECES[name]; p = K.Piece(name, lo, **o); f(p); keep = {}
    for k, P, N, U, C, T in p.f: keep.setdefault(k, []).append(np.asarray(C, float) * np.ones((len(P), 3)))
    d = p.bake(rays)
    for k in ('leaves', 'shine'): 
        if k in d: v = list(d[k]); v[3] = np.minimum(np.concatenate(keep[k]), 1); d[k] = v                              # what gives light has no shade in its creases
    big = max(np.ptp(v[0], 0).max() for k, v in d.items()) > 3.5                 # rounder numbers pack much better: 4 mm for what is big, 2 mm for what is small
    for k, v in d.items():
        v = d[k] = list(v); g = 256 if big else 512; v[0] = np.round(v[0] * g) / g; v[1] = np.round(unit(v[1]) * 24) / 24; v[3] = np.round(np.clip(v[3], 0, 1) * 24) / 24
    return d
if __name__ == '__main__':
    A = sys.argv[1:]; opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else None; rays = 12 if '--fast' in A else 40; items, tot = [], [0, 0]
    for name, (f, o, lo) in PIECES.items():
        if only and name not in only: continue
        n = []
        for l in ((False, True) if lo else (False,)):
            d = build(name, l, rays); t = sum(len(v[4]) for v in d.values())
            if l and n[0] < 300: continue
            n.append(t); items.append((name + ('_lo' if l else ''), d)); tot[l] += t
        q = items[-1 if len(n) == 1 else -2][1]; q = {k: v for k, v in q.items() if k != 'leaves'} or q; a, b = np.min([v[0].min(0) for v in q.values()], 0), np.max([v[0].max(0) for v in q.values()], 0); print(f'{name:16s} tris {n}  {" ".join(sorted(items[-1 if len(n) == 1 else -2][1]))}  x {a[0]:.2f} {b[0]:.2f} y {a[1]:.2f} {b[1]:.2f} z {a[2]:.2f} {b[2]:.2f}', flush=True)
    d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
