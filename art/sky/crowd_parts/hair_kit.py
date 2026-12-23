"""WOLKENTUIN - hair for the guests: big locks with a ridge and two edges (they have thickness and a painted sheen), round curls, a dark
cap below so that you never see through it; and what else sits on a head: glasses, rings, hats, a bow, a hijab.
A lock follows points; H.P(turn, height, out) is a place on the big soft shape of the hairdo (turn 0 = nose, + = their left, 180 = back)."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals
from face_paint import uv, curve
# the big shape of the hair: height, half width, front, back (measured from the skull, about 15 mm over it)
SHAPE = [(1.40 + .188 * np.sin(np.radians(q)), .1250 * np.cos(np.radians(q)) ** .96, .171 * np.cos(np.radians(q)) ** .92, .142 * np.cos(np.radians(q)) ** .96) for q in (90, 86, 80, 70, 58, 46, 34, 22, 10, 0)] + [(1.350, .124, .168, .140)]
class Hair:
    def __init__(s, p, far=False, shape=None): s.p = p; s.far = far; s.q = []; s.shape(shape or SHAPE); s.rng = np.random.default_rng(p['seed'])
    def shape(s, rows): r = np.array(sorted(rows)); s.y = np.linspace(r[0, 0], r[-1, 0], 240); from scipy.interpolate import PchipInterpolator as I; s.t = np.stack([I(r[:, 0], r[:, k])(s.y) for k in (1, 2, 3)], 1); s.top = r[-1, 0]
    def P(s, a, y, out=0.):
        a = np.radians(a); X, A, B = (np.interp(y, s.y, s.t[:, k]) for k in range(3)); c = np.cos(a); q = np.array([X * np.sin(a) * (abs(np.sin(a)) + 1e-9) ** -.06, y, (A if c > 0 else B) * np.sign(c) * abs(c) ** .88 - .004]); return q + s.out(q) * out
    def out(s, q): q = np.asarray(q, float); d = np.stack([q[..., 0] / .0156, np.maximum(q[..., 1] - 1.40, -.02 * (q[..., 1] > 1.3)) / .034, (q[..., 2] + .004) / .0225], -1); return unit(d + np.array([0, 1e-6, 0]))
    def add(s, V, N, F, U, shade=1., made=.8, body=None): V = np.asarray(V, float); s.q.append(dict(V=V, N=unit(np.asarray(N, float)), F=np.asarray(F, int), U=np.asarray(U, float), S=np.broadcast_to(np.asarray(shade, float), (len(V),)).copy(), M=np.full(len(V), made), B=body))
    def lock(s, path, w, t=.011, tile='lock', seg=5, closed=False, form=(.55, 1., .92, 0.), key=False, roll=0., shade=(.86, 1., 1.), flat=.62, body=None):
        """path: places in space; w: how wide; t: how thick; form: width from root to tip"""
        if s.far:
            if not key: return
            seg = max(2, min(seg, 3 if closed else 2)); w = w * 1.12
        C = curve(path, seg + 1); u = np.linspace(0, 1, seg + 1); T = unit(np.gradient(C, axis=0)); O = s.out(C); O = unit(O - T * (O * T).sum(1, keepdims=True)); S = np.cross(T, O)
        if roll: a = np.radians(roll) * np.ones(seg + 1); O, S = O * np.cos(a)[:, None] + S * np.sin(a)[:, None], S * np.cos(a)[:, None] - O * np.sin(a)[:, None]
        W = w / 2 * np.interp(u, np.linspace(0, 1, len(form)), form)[:, None]; H = t * np.interp(u, [0, .3, .8, 1], [.55, 1, .9, .15])[:, None]; tip = form[-1] == 0
        cols = [C - S * W - O * H * .45, C + O * H, C + S * W - O * H * .45] + ([C - O * H * .9] if closed else []); nor = [O * flat - S * .75, O, O * flat + S * .75] + ([-O] if closed else []); k = len(cols); us = [0., .5, 1.] + ([.5] if closed else []); sh = np.interp(u, np.linspace(0, 1, len(shade)), shade)
        V = np.stack(cols, 1).reshape(-1, 3); N = np.stack(nor, 1).reshape(-1, 3); U = np.stack([uv(tile, x, u) for x in us], 1).reshape(-1, 2); Q = np.repeat(sh, k) * np.tile([.90, 1.03, .90] + ([.62] if closed else []), seg + 1); F = quads(seg + 1, k, closed)
        if tip: # the last ring is one point
            last = seg * k; V = np.r_[V[:last], C[-1:]]; N = np.r_[N[:last], O[-1:]]; U = np.r_[U[:last], uv(tile, .5, np.array([1.]))]; Q = np.r_[Q[:last], [sh[-1]]]; F = np.minimum(F, last); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); 
        if (n * N[F].mean(1)).sum() < 0: F = F[:, ::-1]
        s.add(V, N, F, U, Q, body=body)
    def curl(s, c, r, n=None, tile='curl', h=.8, turn=0., squash=1., key=False, k=6, shade=1.):
        """a round curl: a dome"""
        if s.far and not key: return
        c = np.asarray(c, float); n = s.out(c) if n is None else unit(np.asarray(n, float)); up = unit(np.array([0, 1., 0]) - n * n[1] + np.array([0, 0, -1e-3])); up = up if np.isfinite(up).all() else np.array([0, 0, -1.]); S = np.cross(up, n); a = np.linspace(0, 2 * np.pi, k, endpoint=False) + turn; e = np.cos(a)[:, None] * S * squash + np.sin(a)[:, None] * up
        rings = [(1., -.28), (.70, .46)] if not s.far else [(1., -.1)]; V = np.r_[[c + e[i] * r * q + n * r * h * z for q, z in rings for i in range(k)], [c + n * r * h * .82]]; N = np.r_[[e[i] * (.80 if q == 1 else .42) + n * (.60 if q == 1 else .95) for q, z in rings for i in range(k)], [n]]; m = len(rings); F = np.r_[quads(m, k, True), [((m - 1) * k + i, (m - 1) * k + (i + 1) % k, m * k) for i in range(k)]] if m > 1 else np.array([(i, (i + 1) % k, k) for i in range(k)])
        U = np.r_[[uv(tile, np.array(.5 + .5 * q * np.cos(t)), np.array(.5 - .5 * q * np.sin(t))) for q, z in rings for t in a], [uv(tile, np.array(.5), np.array(.5))]]; g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (g * N[F].mean(1)).sum() < 0: F = F[:, ::-1]
        s.add(V, N, F, U, np.r_[[(.78 if q == 1 else 1.) for q, z in rings for _ in a], [1.04]] * shade)
    def cap(s, side, y1, out=-.010, cols=14, rows=4, tile='back', shade=.80, front=1.470, inside=True, hem=None, y0=None):
        """the hair close to the skull, below the locks: all round from the crown to the hairline in front (turn < side) and down to y1 behind.
        From far away this is the hair itself (then it lies on the big shape and carries the painted locks)"""
        if s.far: cols, rows, out, shade = 10, 3 + (y1 < 1.15), out + .010, 1.02
        A = np.linspace(-180, 180, cols + 1); y0 = (s.top if y0 is None else y0) - .0015; b = np.abs(A); low = y1 + (hem(b) if hem else 0 * b); low = np.where(b < side, front - .030 * (b / side) ** 2, low); k = np.linspace(0, 1, rows + 1)[1:] ** (.80 if y1 < 1.15 else 1.)
        h = np.arcsin(np.clip((low - 1.40) / (y0 - 1.40), -1, 1)); Y = np.where(low >= 1.40, 1.40 + (y0 - 1.40) * np.sin(np.pi / 2 + (h - np.pi / 2) * k[:, None]), 0); d = (y0 - 1.40) * 1.5; L_ = d + 1.40 - low; w = L_ * k[:, None]; Y = np.where(low >= 1.40, Y, np.where(w < d, 1.40 + (y0 - 1.40) * np.cos(w / d * np.pi / 2), 1.40 - (w - d)))
        V = np.array([s.P(a, y, out) for r in Y for a, y in zip(A, r)]); V = np.r_[V, [s.P(0, y0, out)]]; N = s.out(V); F = quads(rows, cols + 1); m = rows * (cols + 1); F = np.r_[F, [(i, i + 1, m) for i in range(cols)]]; us = np.array([.06, .94] * (cols + 1))[:cols + 1]; U = np.r_[[uv(tile, u, t * .92) for t in k for u in us], [uv(tile, .5, .02)]]
        g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); f = (g * N[F].mean(1)).sum(1) < 0; F[f] = F[f][:, ::-1]; s.add(V, N, F, U, shade)
        if inside and y1 < 1.255: low = (V[:, 1][F] < 1.37).all(1); W = V - N * .008; low.any() and s.add(W, -N, F[low][:, ::-1], np.broadcast_to(uv('dark', 0., 0.), (len(W), 2)), .6)
    def shell(s, a0, a1, n, hem, depth=.007, zig=.018, out=0., tuck=-.006, rows=6, root=None, tile='back', shade=(.86, 1., 1.), inner=0, key=True, flick=0., bend=None, soft=.55, mid=0.):
        """a layer of n locks side by side as one skin: soft ridges, shallow grooves, every lock ends in a point. a0 .. a1: turns; hem(a): how low it comes;
        root(a) -> where it starts (default: the crown); zig: how much longer the points are; tuck / flick: the points go in or out; inner: rows seen from within"""
        if s.far:
            if not key: return
            n = max(3, int(n * .62)); rows = max(3, rows - 3 + (rows > 6)); inner = 0
        m = 2 * n; A = np.linspace(a0, a1, m + 1); wide = (a1 - a0) / n; A[1:-1] += (s.rng.random(m - 1) - .5) * wide * .16; ridge = np.arange(m + 1) % 2; r = s.rng.random(m + 1); cols = []; sc = np.linspace(0, 1, rows + 1)
        for a, g, q in zip(A, ridge, r):
            b = (a + 180) % 360 - 180; R = np.asarray(root(b), float) if root else s.P(b, s.top - .004); y1 = hem(b) + (-zig * (.7 + .6 * q) if g else zig * .45); ys = np.linspace(R[1], y1, 6)[1:] if R[1] < 1.50 else np.r_[1.40 + (min(R[1], s.top) - 1.40) * np.array([.86, .55]), np.linspace(1.40, y1, 4)[0 if y1 < 1.37 else 1:]] if y1 < 1.40 else 1.40 + (min(R[1], s.top) - 1.40) * np.sin(np.linspace(np.pi / 2, np.arcsin(np.clip((y1 - 1.40) / (s.top - 1.40), -.2, .98)), 6))[1:]
            k = len(ys); c = [R] + [s.P(b + (bend(b, (i + 1) / k) if bend else 0.), y, out + mid * np.sin(np.pi * (i + 1) / k)) for i, y in enumerate(ys)]; C = curve(np.array(c), 60); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; l /= l[-1]; C = np.stack([np.interp(sc, l, C[:, j]) for j in range(3)], 1); O = s.out(C); C = C + O * ((g - .5) * depth * step(0, .35, sc) + (tuck if not flick else flick * g) * step(.72, 1., sc) + (-.004 if not g else 0) * step(.8, 1, sc))[:, None]; cols.append(C)
        G = np.array(cols).transpose(1, 0, 2); V = G.reshape(-1, 3); F = quads(rows + 1, m + 1); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); O = s.out(V); F = F if (e * O[F].mean(1)).sum() > 0 else F[:, ::-1]; N = unit(normals(V, F) * (1 - soft) + O * soft); u = np.array([[.04, .5, .96, .5][j % 4] for j in range(m + 1)]); U = uv(tile, np.tile(u, rows + 1), np.repeat(sc * .97 + .02, m + 1)); S = np.repeat(np.interp(sc, np.linspace(0, 1, len(shade)), shade), m + 1) * np.tile(np.where(ridge, 1.03, .90), rows + 1)
        s.add(V, N, F, U, S)
        if inner: i0 = (rows - inner) * (m + 1); W = V[i0:] - O[i0:] * .007; f = quads(inner + 1, m + 1); f = f if (F == quads(rows + 1, m + 1)).all() is False else f; e = np.cross(W[f[:, 1]] - W[f[:, 0]], W[f[:, 2]] - W[f[:, 0]]); f = f if (e * O[i0:][f].mean(1)).sum() < 0 else f[:, ::-1]; s.add(W, -O[i0:], f, np.broadcast_to(uv('dark', 0., 0.), (len(W), 2)), .62)
    # ---------------------------------------------------------------- things
    def ring(s, C, r, T1, T2, thick, spot, k=10, made=.8, sides=2, ry=None):
        """a thin hoop in the plane of T1, T2: glasses, earrings"""
        a = np.linspace(0, 2 * np.pi, k, endpoint=False); n = np.cross(T1, T2); e = np.cos(a)[:, None] * T1 * r + np.sin(a)[:, None] * T2 * (ry or r); d = unit(e); V = np.r_[C + e + d * thick, C + e + n * thick * .9, C + e - d * thick]; N = np.r_[d + n * .3, np.tile(n, (k, 1)), n * .3 - d]; F = quads(3, k, True); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (g * N[F].mean(1)).sum() > 0 else F[:, ::-1]
        s.add(V, N, F, np.broadcast_to(uv(spot, 0., 0.), (len(V), 2)), 1., made)
        if sides == 2: W = np.r_[C + e + d * thick, C + e - d * thick]; G = quads(2, k, True); g = np.cross(W[G[:, 1]] - W[G[:, 0]], W[G[:, 2]] - W[G[:, 0]]); G = G if (g @ -n).sum() > 0 else G[:, ::-1]; s.add(W, np.tile(-n, (len(W), 1)), G, np.broadcast_to(uv(spot, 0., 0.), (len(W), 2)), .8, made)
    def stick(s, a, b, w, h, spot, made=.8, up=(0, 1., 0)):
        """a flat bar from a to b: three sides"""
        a, b = np.asarray(a, float), np.asarray(b, float); T = unit(b - a); u = unit(np.asarray(up) - T * (T @ np.asarray(up))); o = np.cross(T, u); o = o if o @ np.array([(a + b)[0], 0, .3]) > 0 else -o; V = np.array([q + u * w * i + o * h * j for q in (a, b) for i, j in ((-1, 0), (0, 1), (1, 0))]); N = np.array([u * i + o * j for _ in 'ab' for i, j in ((-1, .4), (0, 1), (1, .4))]); F = quads(2, 3); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (g * N[F].mean(1)).sum() > 0 else F[:, ::-1]; s.add(V, N, F, np.broadcast_to(uv(spot, 0., 0.), (6, 2)), 1., made)
    def sheet(s, G, tile, wrap=False, shade=1., made=1., vs=None, us=None, both=None, flip=False):
        """a cloth given as rows x columns of points"""
        G = np.asarray(G, float); h, w = G.shape[:2]; V = G.reshape(-1, 3); F = quads(h, w, wrap); F = F[:, ::-1] if flip else F; N = normals(V, F); us = np.abs(np.linspace(0, 4, w) % 2 - 1) if us is None else us; vs = np.linspace(0, 1, h) if vs is None else vs; UU, VV = np.meshgrid(us, vs); s.add(V, N, F, uv(tile, UU.ravel(), VV.ravel()), np.broadcast_to(shade, (h, w)).ravel() if np.ndim(shade) else shade, made)
        if both: s.add(V - N * .003, -N, F[:, ::-1], np.broadcast_to(uv(both, 0., 0.), (len(V), 2)), .6, made)
