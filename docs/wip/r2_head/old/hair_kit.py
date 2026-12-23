"""WOLKENTUIN - hair for the guests: big locks with a ridge and two edges (they have thickness and a painted sheen), round curls, a dark
cap below so that you never see through it; and what else sits on a head: glasses, rings, hats, a bow, a hijab.
A lock follows points; H.P(turn, height, out) is a place on the big soft shape of the hairdo (turn 0 = nose, + = their left, 180 = back)."""
import numpy as np
from head_shape import unit, step, gauss, quads, normals
from face_paint import uv, curve
# the big shape of the hair: height, half width, front, back (measured from the skull, about 15 mm over it)
SHAPE = [(1.40 + .188 * np.sin(np.radians(q)), .1250 * np.cos(np.radians(q)) ** .96, .171 * np.cos(np.radians(q)) ** .92, .142 * np.cos(np.radians(q)) ** .96) for q in (90, 86, 80, 70, 58, 46, 34, 22, 10, 0)] + [(1.350, .124, .168, .140)]
HAIR = .90                                                                           # what it is made of: hair, a soft shine
class Hair:
    def __init__(s, p, far=False, shape=None): s.p = p; s.far = far; s.q = []; s.shape(shape or SHAPE); s.rng = np.random.default_rng(p['seed'])
    def shape(s, rows): r = np.array(sorted(rows)); s.y = np.linspace(r[0, 0], r[-1, 0], 240); from scipy.interpolate import PchipInterpolator as I; s.t = np.stack([I(r[:, 0], r[:, k])(s.y) for k in (1, 2, 3)], 1); s.top = r[-1, 0]
    def P(s, a, y, out=0.):
        a = np.radians(a); X, A, B = (np.interp(y, s.y, s.t[:, k]) for k in range(3)); c = np.cos(a); q = np.array([X * np.sin(a) * (abs(np.sin(a)) + 1e-9) ** -.06, y, (A if c > 0 else B) * np.sign(c) * abs(c) ** .88 - .004]); return q + s.out(q) * out
    def out(s, q): q = np.asarray(q, float); d = np.stack([q[..., 0] / .0156, np.maximum(q[..., 1] - 1.40, -.02 * (q[..., 1] > 1.3)) / .034, (q[..., 2] + .004) / .0225], -1); return unit(d + np.array([0, 1e-6, 0]))
    def add(s, V, N, F, U, shade=1., made=HAIR, body=None): V = np.asarray(V, float); s.q.append(dict(V=V, N=unit(np.asarray(N, float)), F=np.asarray(F, int), U=np.asarray(U, float), S=np.broadcast_to(np.asarray(shade, float), (len(V),)).copy(), M=np.full(len(V), made), B=body))
    def lock(s, path, w, t=.011, tile='lock', seg=5, closed=False, form=(.55, 1., .92, 0.), key=False, roll=0., shade=(.86, 1., 1.), flat=.62, body=None, made=HAIR):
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
        s.add(V, N, F, U, Q, made, body=body)
    def curl(s, c, r, n=None, tile='curl', h=.8, turn=0., squash=1., key=False, k=5, shade=1., spin=None):
        """a round curl: a dome"""
        if s.far and not key: return
        sp = s.rng.random() * 6.28 if spin is None else spin; c = np.asarray(c, float); n = s.out(c) if n is None else unit(np.asarray(n, float)); up = unit(np.array([0, 1., 0]) - n * n[1] + np.array([0, 0, -1e-3])); up = up if np.isfinite(up).all() else np.array([0, 0, -1.]); S = np.cross(up, n); a = np.linspace(0, 2 * np.pi, k, endpoint=False) + turn; e = np.cos(a)[:, None] * S * squash + np.sin(a)[:, None] * up
        rings = [(1., -.28), (.70, .46)] if not s.far else [(1., -.1)]; V = np.r_[[c + e[i] * r * q + n * r * h * z for q, z in rings for i in range(k)], [c + n * r * h * .82]]; N = np.r_[[e[i] * (.80 if q == 1 else .42) + n * (.60 if q == 1 else .95) for q, z in rings for i in range(k)], [n]]; m = len(rings); F = np.r_[quads(m, k, True), [((m - 1) * k + i, (m - 1) * k + (i + 1) % k, m * k) for i in range(k)]] if m > 1 else np.array([(i, (i + 1) % k, k) for i in range(k)])
        U = np.r_[[uv(tile, np.array(.5 + .5 * q * np.cos(t + sp)), np.array(.5 - .5 * q * np.sin(t + sp))) for q, z in rings for t in a], [uv(tile, np.array(.5), np.array(.5))]]; g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (g * N[F].mean(1)).sum() < 0: F = F[:, ::-1]
        s.add(V, N, F, U, np.r_[[(.78 if q == 1 else 1.) for q, z in rings for _ in a], [1.04]] * shade)
    # ---------------------------------------------------------------- hair that flows over the big shape. A place = (turn, height in degrees):
    # 90 = crown, 22 = hairline in front, 0 = 1.40 m, below that 3.3 mm a degree (-19 = middle of the ear, -53 = chin, -121 = 1.00 m)
    def at(s, a, L): return 1.40 + (s.top - .0005 - 1.40) * np.sin(np.radians(L)) if L > 0 else 1.40 + L * .0033
    def on(s, a, L, out=0.): return s.P(a, s.at(a, L), out)
    def way(s, A, B, n, bend=0., wave=None):
        """the shortest way over the head from A to B: n + 1 places, evenly spread; what hangs lower than -32 falls straight down"""
        if len(A) == 3: # by way of a third place
            P, Q = (s.way(A[:2], A[2], 12), s.way(A[2], B, 24)); a = np.r_[P[0], Q[0][1:] + 360 * np.round((P[0][-1] - Q[0][0]) / 360)]; l = np.r_[P[1], Q[1][1:]]; g = np.r_[0, np.cumsum(np.hypot(np.diff(l), np.diff(a) * np.cos(np.radians(np.clip(l[1:], -60, 80)))))]; u = np.linspace(0, 1, n + 1); return np.interp(u, g / g[-1], a) + bend * np.sin(np.pi * u), np.interp(u, g / g[-1], l), u
        (a0, l0), (a1, l1) = A, B; m = max(l1, min(-32., l0)); v = lambda a, l: np.array([np.cos(np.radians(l)) * np.sin(np.radians(a)), np.sin(np.radians(l)), np.cos(np.radians(l)) * np.cos(np.radians(a))]); p, q = v(a0, l0), v(a1, m); w = np.arccos(np.clip(p @ q, -1, 1)); t = np.linspace(0, 1, 25)[:, None]; d = p + (q - p) * t if w < 1e-3 else (np.sin((1 - t) * w) * p + np.sin(t * w) * q) / np.sin(w)
        a = np.degrees(np.unwrap(np.arctan2(d[:, 0], d[:, 2]))); l = np.degrees(np.arcsin(np.clip(d[:, 1], -1, 1))); a = a + 360 * np.round((a1 - a[-1]) / 360)
        if l1 < m: a = np.r_[a, np.full(12, a1)]; l = np.r_[l, np.linspace(m, l1, 13)[1:]]
        g = np.r_[0, np.cumsum(np.hypot(np.diff(l), np.diff(a) * np.cos(np.radians(np.clip(l[1:], -60, 80)))))]; g = g / max(g[-1], 1e-6); u = np.linspace(0, 1, n + 1); a, l = np.interp(u, g, a), np.interp(u, g, l); a = a + bend * np.sin(np.pi * u); return a, l, u
    def strands(s, S, rows=5, depth=.008, tuck=-.006, flick=0., mid=.004, sink=-.004, out=0., wave=(0., 0., 0.), tile='back', shade=(.84, 1., 1.), soft=.5, key=True, first=None, every=1, vs=(.02, .98), made=HAIR):
        """one skin of locks side by side: S = [(place where it starts, place where it ends), ...], the even ones are grooves, the odd ones ridges.
        depth: how high a ridge is; mid: fuller halfway; tuck / flick: tips in or out; wave: (degrees sideways, metres out, how many waves)"""
        if s.far:
            if not key: return
            first = first[::2] if first is not None and len(S) > 6 else first; S = S[::2] if len(S) > 6 else S; rows = max(2, (rows + 1) // 2) + (rows > 7); depth = depth * .8
        m = len(S); cols = []; r = s.rng.random(m)
        for i, (A, B) in enumerate(S):
            g = i % 2; a, l, u = s.way(A, B, rows); f = step(.12, .5, u); ph = abs((B[0] + 180) % 360 - 180) * .03; a = a + f * wave[0] * np.sin(2 * np.pi * wave[2] * u + ph); o = out + sink * (1 - step(0, .3, u)) + mid * np.sin(np.pi * u) + (g - .5) * depth * step(0, .35, u) + (tuck if not flick else flick * (.4 + .6 * g)) * step(.70, 1., u) + f * wave[1] * np.sin(2 * np.pi * wave[2] * u + ph + 1.2); c = np.array([s.on(x, y, q) for x, y, q in zip(a, l, o)]); c = c if first is None else c + (first[i] - c[0]) * (1 - step(0, .30, u))[:, None]; cols.append(c)
        G = np.array(cols).transpose(1, 0, 2); V = G.reshape(-1, 3); F = quads(rows + 1, m); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); O = s.out(V); F = F if (e * O[F].mean(1)).sum() > 0 else F[:, ::-1]; F = F[np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-7]
        N = unit(normals(V, F) * (1 - soft) + O * soft); sc = np.linspace(0, 1, rows + 1); us = np.array([[.05, .5, .95, .5][(j // every) % 4] for j in range(m)]); U = uv(tile, np.tile(us, rows + 1), np.repeat(vs[0] + sc * (vs[1] - vs[0]), m)); s.add(V, N, F, U, np.repeat(np.interp(sc, np.linspace(0, 1, len(shade)), shade), m) * np.tile(np.where(np.arange(m) % 2, 1.04, .90), rows + 1), made)
    def shell(s, a0, a1, n, hem, root=None, zig=4., **k):
        """n locks from the crown (or root(turn)) down to hem(turn), side by side"""
        m = 2 * n; n = n if not s.far else n; A = np.linspace(a0, a1, m + 1); A[1:-1] += (s.rng.random(m - 1) - .5) * (a1 - a0) / n * .14; r = s.rng.random(m + 1); b = (A + 180) % 360 - 180; S = [((root(x) if root else (x, 88.)), (x, hem(x) + (-zig * (.6 + .8 * q) if i % 2 else zig * .5))) for i, (x, q) in enumerate(zip(b, r))]; s.strands(S, **k)
    def drape(s, ap, f, n, hem, e0=50., e1=188., l0=24., zig=8., crown=.62, ear=False, **k):
        """one half of hair with a parting at turn ap: from the parting to side f, the edge at the face ends at turn e0, the last lock at the back (e1)"""
        m = 2 * n; S = []; r = s.rng.random(m + 1)
        for i in range(m + 1): t = i / m; b = e0 + (e1 - e0) * t ** .92; c = min(1., t / crown); S.append(((ap * (1 - .3 * c), l0 + (88. - l0) * c ** .9) + (((f * (60 + 110 * t), -7 + 90 * t),) if ear and t < .22 else ()), (f * b, hem(b) + (-zig * (.6 + .8 * r[i]) if i % 2 else zig * .5))))
        s.strands(S if f > 0 else S[::-1], **k)
    def wisp(s, a0, l0, a1, l1, w, lift=.012, t=.013, sink=-.007, belly=.007, seg=4, bend=0., form=(.45, 1., .9, 0.), shade=(.84, 1., 1.04), **k):
        """a loose lock over the others: it starts below them, lies on them, and its tip comes free (lift)"""
        a, l, u = s.way((a0, l0), (a1, l1), 6, bend); o = sink * (1 - u) ** 2 + belly * 4 * u * (1 - u) + lift * u ** 2.6; s.lock([s.on(x, y, q) for x, y, q in zip(a, l, o)], w, t, seg=seg, form=form, shade=shade, **k)
    def fuzz(s, a0, a1, cols, hem, rows=4, bump=.007, out=0., tile='curls', top=88., rag=5., shade=(1., 1.), soft=.45, key=True, wrap=False, vs=1.):
        """curly hair as one bumpy skin, with small curls painted on it"""
        if s.far:
            if not key: return
            cols, rows, bump = max(5, int(cols * .62)), max(2, int(rows * .62)), bump * .8
        A = np.linspace(a0, a1, cols + 1); R = s.rng; A[1:-1] += (R.random(cols - 1) - .5) * (a1 - a0) / cols * .35; G = []
        for j in range(rows + 1):
            q = j / rows; r = []
            for i, x in enumerate(A): b = (x + 180) % 360 - 180; l0 = top(b) if callable(top) else top; l = l0 + (hem(b) - l0) * q ** .92 + (R.random() - .5) * (0 if j in (0,) else rag * (1. if j < rows else 2.2)); r.append(s.on(b, l, (out(b, l) if callable(out) else out) + (0 if j == 0 else bump * ((1 if (i + j) % 2 else -1) * .75 + R.random() - .5)) - (.012 if j == rows else 0)))
            G.append(r)
        G = np.array(G); V = G.reshape(-1, 3); F = quads(rows + 1, cols + 1); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); O = s.out(V); F = F if (e * O[F].mean(1)).sum() > 0 else F[:, ::-1]; F = F[np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-7]; N = unit(normals(V, F) * (1 - soft) + O * soft)
        jt = lambda q: np.abs(q - R.random(len(q)) * .30); U = uv(tile, jt(np.tile(np.arange(cols + 1) % 2, rows + 1)), jt(np.repeat(np.arange(rows + 1) % 2, cols + 1))); s.add(V, N, F, U, np.repeat(np.interp(np.linspace(0, 1, rows + 1), np.linspace(0, 1, len(shade)), shade), cols + 1), HAIR)
    def inside(s, a0, a1, l0, l1, cols=6, rows=2, out=-.010):
        """what you see of long hair from within, beside the neck: dark"""
        if s.far: cols = 4; rows = 1
        G = np.array([[s.on(a, l, out) for a in np.linspace(a0, a1, cols + 1)] for l in np.linspace(l0, l1, rows + 1)]); V = G.reshape(-1, 3); O = s.out(V); F = quads(rows + 1, cols + 1); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (e * O[F].mean(1)).sum() < 0 else F[:, ::-1]; s.add(V, -O, F, np.broadcast_to(uv('dark', 0., 0.), (len(V), 2)), .72, HAIR)
    def cap(s, hem, cols=12, rows=3, out=-.008, shade=.74, tile='back', key=True):
        """the dark layer close to the skull, all round: hem(turn) = how low"""
        if s.far:
            if not key: return
            cols, rows, out, shade = 9, 2, out + .008, .98
        A = np.linspace(-180, 180, cols + 1); G = np.array([[s.on(a, 88. + (hem((a + 180) % 360 - 180) - 88.) * j / rows, out) for a in A] for j in range(rows + 1)]); V = G.reshape(-1, 3); O = s.out(V); F = quads(rows + 1, cols + 1); e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ok = np.linalg.norm(e, axis=1) > 1e-7; F = F if (e * O[F].mean(1)).sum() > 0 else F[:, ::-1]; F = F[ok]; s.add(V, O, F, uv(tile, np.tile(np.where(np.arange(cols + 1) % 2, .92, .08), rows + 1), np.repeat(np.linspace(.02, .95, rows + 1), cols + 1)), shade, HAIR)
    # ---------------------------------------------------------------- things
    def ring(s, C, r, T1, T2, thick, spot, k=10, made=.8, sides=2, ry=None):
        """a thin hoop in the plane of T1, T2: glasses, earrings"""
        a = np.linspace(0, 2 * np.pi, k, endpoint=False); n = np.cross(T1, T2); e = np.cos(a)[:, None] * T1 * r + np.sin(a)[:, None] * T2 * (ry or r); d = unit(e); V = np.r_[C + e + d * thick, C + e + n * thick * .9, C + e - d * thick]; N = np.r_[d + n * .3, np.tile(n, (k, 1)), n * .3 - d]; F = quads(3, k, True); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (g * N[F].mean(1)).sum() > 0 else F[:, ::-1]
        s.add(V, N, F, np.broadcast_to(uv(spot, 0., 0.), (len(V), 2)), 1., made)
        if sides == 2: W = np.r_[C + e + d * thick, C + e - d * thick]; G = quads(2, k, True); g = np.cross(W[G[:, 1]] - W[G[:, 0]], W[G[:, 2]] - W[G[:, 0]]); G = G if (g @ -n).sum() > 0 else G[:, ::-1]; s.add(W, np.tile(-n, (len(W), 1)), G, np.broadcast_to(uv(spot, 0., 0.), (len(W), 2)), .8, made)
    def stick(s, a, b, w, h, spot, made=.8, up=(0, 1., 0)):
        """a flat bar from a to b: three sides"""
        a, b = np.asarray(a, float), np.asarray(b, float); T = unit(b - a); u = unit(np.asarray(up) - T * (T @ np.asarray(up))); o = np.cross(T, u); o = o if o @ np.array([(a + b)[0], 0, .3]) > 0 else -o; V = np.array([q + u * w * i + o * h * j for q in (a, b) for i, j in ((-1, 0), (0, 1), (1, 0))]); N = np.array([u * i + o * j for _ in 'ab' for i, j in ((-1, .4), (0, 1), (1, .4))]); F = quads(2, 3); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (g * N[F].mean(1)).sum() > 0 else F[:, ::-1]; s.add(V, N, F, np.broadcast_to(uv(spot, 0., 0.), (6, 2)), 1., made)
    def sheet(s, G, tile, wrap=False, shade=1., made=1., vs=None, us=None, both=None, flip=False, face=None):
        """a cloth given as rows x columns of points"""
        G = np.asarray(G, float); h, w = G.shape[:2]; V = G.reshape(-1, 3); F = quads(h, w, wrap); F = F[:, ::-1] if flip else F; F = F[np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-8]; N = normals(V, F); F, N = (F, N) if face is None or (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * (V[F].mean(1) - (0, 1.44, -.01) if isinstance(face, str) else np.array(face, float))).sum() > 0 else (F[:, ::-1], -N); us = np.abs(np.linspace(0, 4, w) % 2 - 1) if us is None else us; vs = np.linspace(0, 1, h) if vs is None else vs; UU, VV = np.meshgrid(us, vs); s.add(V, N, F, uv(tile, UU.ravel(), VV.ravel()), np.broadcast_to(shade, (h, w)).ravel() if np.ndim(shade) else shade, made)
        if both: s.add(V - N * .003, -N, F[:, ::-1], np.broadcast_to(uv(both, 0., 0.), (len(V), 2)), .6, made)
