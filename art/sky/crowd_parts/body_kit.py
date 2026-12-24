"""WOLKENTUIN - the bench on which every guest is made: rings that become cloth, and the brush that paints them.

Everything is made in the rest pose of rig.py (metres, +Z = where they look, arms 50 degrees down) and only at the end stretched to
the person (see Body.done). A piece of clothing is a row of rings round the body, an arm or a leg; its picture is a rectangle in the
person's own cell of the sheet (384 x 256), so what is painted at (u, v) lies exactly there on the cloth.
"""
import math, os, sys, numpy as np
from scipy.interpolate import PchipInterpolator
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')]
import rig
from body_list import WHO
import hands as HD
TAU = math.pi * 2; A = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255 if isinstance(h, str) else np.asarray(h, float)

# ------------------------------------------------------------------ bones (the order of PEOPLE_FORMAT.md)
D = A(*rig.D); H0, K0, F0 = A(*rig.HIP), A(*rig.KNEE), A(*rig.ANKLE); EYE, MOUTH = 1.352, 1.262; HEADB = A(0, 1.225, -.006); PALM = A(-.766, -.643, 0)
mir = lambda p: A(-p[0], p[1], p[2])
def bones(sh=.132, arm=1., hip=.078):
    S = A(sh * .94, 1.150, -.010); E = S + D * .222 * arm; W = E + D * .204 * arm; h, k, f = A(hip, *H0[1:]), A(hip + .006, *K0[1:]), A(hip + .010, *F0[1:])
    L = [('hips', -1, A(0, .865, 0)), ('spine', 0, A(0, .955, 0)), ('chest', 1, A(0, 1.06, 0)), ('head', 2, HEADB), ('ual', 2, S), ('fal', 4, E), ('hal', 5, W), ('uar', 2, mir(S)), ('far', 7, mir(E)), ('har', 8, mir(W)),
            ('thl', 0, h), ('shl', 10, k), ('ftl', 11, f), ('thr', 0, mir(h)), ('shr', 13, mir(k)), ('ftr', 14, mir(f)), ('eyes', 3, A(0, EYE - .004, .098)), ('joy', 3, A(0, EYE - .004, .098)), ('smile', 3, A(0, MOUTH, .1)),
            ('talk', 3, A(0, MOUTH + .006, .1)), ('brow', 3, A(0, EYE + .045, .1)), ('pr', 9, mir(W + D * .078)), ('pl', 6, W + D * .078), ('tail', 3, A(0, 1.47, -.118)), ('gl', 9, mir(W + D * .078)), ('dish', -1, A(0, 0, 0)),
            ('fil', 6, W + D * .060), ('fir', 9, mir(W + D * .060)), ('bag', 0, A(.17, .80, .02))]; n = {b[0]: i for i, b in enumerate(L)}; return L + [(a, n.get(b, b), q) for a, b, q in HD.more(D, W, 'head', mir)]
NAMES = [b[0] for b in bones()]; IX = {n: i for i, n in enumerate(NAMES)}; NB = len(NAMES); MADE = dict(cloth=1., shine=.8, skin=.6)

# ------------------------------------------------------------------ rings
def quads(r, m):
    i = np.arange(r - 1)[:, None] * m + np.arange(m - 1); a, b, c, d = i, i + 1, i + m, i + m + 1; return np.stack([a, b, c, b, d, c], -1).reshape(-1, 3)
def curve(T):
    """a table with rows (y, a, b, ...) -> smooth functions of y"""
    T = np.array(sorted(T, key=lambda q: q[0]), float); f = PchipInterpolator(T[:, 0], T[:, 1:], extrapolate=False); lo, hi = T[0, 0], T[-1, 0]; return lambda y: f(np.clip(y, lo, hi))
def oval(a, w, f, b, p=2.3):
    """angle a: 0 = in front, a quarter turn = the person's left. w half width, f to the front, b to the back"""
    s, k = np.sin(a), np.cos(a); q = 2 / p; x = np.sign(s) * np.abs(s) ** q * w; z = np.sign(k) * np.abs(k) ** q; return x, np.where(z > 0, z * f, z * b)

class Body:
    def __init__(s, who, lo=False, sh=.132, arm=1., hip=.078, Z=2):
        s.id, s.lo, s.info = who, lo, WHO[who]; s.B = bones(sh, arm, hip); s.at = {n: q for n, _, q in s.B}; s.arm = arm; s.V, s.F, s.U, s.W, s.M, s.G, s.n = [], [], [], [], [], [], 0
        s.Z = Z; s.c = np.ones((256 * Z, 384 * Z, 3)) * .5; s.rng = np.random.default_rng(int(''.join(q for q in who if q.isdigit()) or 77) + (100 if who[0] == 's' else 0)); s.torso = None; s.extra = {}; s.calm = 0; s.H = np.zeros((256 * Z, 384 * Z)); s.edges = {} # H: how high the folds lie, in dots of the cell
    # ---------------------------------------------------------------- shapes
    def add(s, V, F, uv, W, made='cloth', group=None):
        """uv: in dots of the cell (384 x 256). W: function of the points, or the name of a bone"""
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); w = np.zeros((len(V), NB)); d = {W: np.ones(len(V))} if isinstance(W, str) else W(V)
        for b, k in d.items(): w[:, IX[b]] += k
        uv = np.broadcast_to(np.asarray(uv, float), (len(V), 2)); k = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-9; F = F[k]
        for l, q in zip((s.V, s.F, s.U, s.W, s.M, s.G), (V, F + s.n, uv, w, np.full(len(V), MADE[made]), np.full(len(V), len(s.V)))): l.append(q)
        s.n += len(V); return s
    def grid(s, G, uv, W, made='cloth', out=None):
        """G: rows x columns x 3. The triangles look away from `out` (a point, a path of two points, or None: away from the middle line of the body)"""
        r, m = G.shape[:2]; V = G.reshape(-1, 3); F = quads(r, m); c = V[F].mean(1); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if out is None: o = c * A(0, 1, 0)
        elif np.ndim(out) == 1: o = np.broadcast_to(out, c.shape)
        else: a, b = np.asarray(out[0], float), np.asarray(out[-1], float); t = np.clip((c - a) @ (b - a) / max(1e-9, (b - a) @ (b - a)), 0, 1); o = a + t[:, None] * (b - a)
        if (n * (c - o)).sum() < 0: F = F[:, ::-1]
        return s.add(V, F, np.asarray(uv, float).reshape(-1, 2), W, made)
    def ring(s, y, prof, n, off=0., gap=0., p=2.3, tilt=0., wave=None):
        """one ring at height y; gap: half the angle that stays open in front; tilt: how much lower in front"""
        a = np.linspace(-math.pi, math.pi, n + 1) if gap <= 0 else np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)]
        w, f, b, *cz = prof(y); x, z = oval(a, w + off, f + off, b + off, p); q = 1 + (wave(a, y) if wave else 0); return np.stack([x * q, y - tilt * np.cos(a), z * q + (cz[0] if cz else 0)], -1), a
    def wrap(s, ys, prof, rect, n, W, off=0., gap=None, half=False, p=2.3, made='cloth', lip=(.012, .012), tilt=None, wave=None, vy=None, out=None, under=None):
        """cloth round the body from ys[0] (below) to ys[-1] (above). rect: its picture, front in the middle (half: front left, back right, the same on both sides)
        gap(y): open in front. lip: how far the edge below and above turns inwards, so the cloth has thickness"""
        R, U = [], []; y0, y1 = (vy or (ys[0], ys[-1])); x0, y_, w_, h_ = rect; o = off if callable(off) else (lambda y: off)
        rows = [(y, 0) for y in ys]
        if lip[0]: rows = [(ys[0] + .010, lip[0])] + rows
        if lip[1]: rows = rows + [(ys[-1] - .006, lip[1])]
        for y, l in rows:
            g = gap(y) if gap else 0; q, a = s.ring(y, prof, n, o(y) - l, g, p, tilt(y) if tilt else 0., wave)
            if gap: # the edge turns in, down to what is worn below it
                w1, f1, b1, *c1 = (under or prof)(y); e = A(-g - .10, g + .10); x, z = oval(e, w1 + .003, f1 + .003, b1 + .003, p); e = np.stack([x, A(y, y) - (tilt(y) if tilt else 0) * np.cos(e), z + (c1[0] if c1 else 0)], -1); e = e[::-1] if q[0, 0] > 0 else e; q = np.r_[e[:1], q, e[1:]]; a = np.r_[a[:1], a, a[-1:]]
            u = np.abs(a) / math.pi if half else .5 + a / TAU; v = np.clip((y1 - y) / (y1 - y0), 0, 1); R.append(q); i = 2.4 if half else .6; U.append(np.stack([x0 + i + u * (w_ - 2 * i), np.full(len(a), y_ + .6 + v * (h_ - 1.2))], -1)) # half: a little inside, or a line of the neighbour shows in front
        return s.grid(np.stack(R), np.stack(U), W, made, out)
    def tube(s, side, T, rect, n, W, made='cloth', lip=.007, frm='arm', flat=None):
        """a sleeve or a trouser leg. T for an arm: (metres along the arm, radius to the front/back, radius up/down); for a leg: (y, middle x, half width, front, back)"""
        m = 1 if side == 'l' else -1; x0, y_, w_, h_ = rect; T = np.array([(*q, 0.)[:4] if frm == 'arm' else q for q in T], float); a = np.linspace(-math.pi, math.pi, n + 1); R, U = [], []
        if frm == 'arm':
            S = s.at['ual']; up = A(0, 0, 1); X = unit(np.cross(D, up)) # to the body
            for t, r, q, *c in T: R.append(S + D * t + np.cos(a)[:, None] * up * r + np.sin(a)[:, None] * -X * q + X * (c[0] if c else 0))
            t0, t1 = T[0, 0], T[-1, 0]; vs = (T[:, 0] - t0) / (t1 - t0); path = np.array([S + D * T[0, 0], S + D * T[-1, 0]])
            if lip: e = R[-1]; c = S + D * T[-1, 0]; R.append(c + (e - c) * (1 - lip / max(T[-1, 1:3].max(), .01) * 1.6) - D * .010); vs = np.r_[vs, 1.]
        else:
            for y, cx, w, f, b, *cz in T: x, z = oval(a, w, f, b, 2.15); R.append(np.stack([cx + x, np.full(n + 1, y), z + (cz[0] if cz else 0)], -1))
            t0, t1 = T[0, 0], T[-1, 0]; vs = (T[:, 0] - t0) / (t1 - t0); path = np.array([(T[0, 1], T[0, 0], 0), (T[-1, 1], T[-1, 0], 0)])
            if lip: e = R[-1]; c = e[:-1].mean(0); R.append(c + (e - c) * .84 + A(0, .012, 0)); vs = np.r_[vs, 1.]
        # u: 0 and 1 behind, .25 inside, .5 in front, .75 outside
        for v in vs: U.append(np.stack([x0 + .6 + (.5 + a / TAU) * (w_ - 1.2), np.full(n + 1, y_ + .6 + v * (h_ - 1.2))], -1))
        M = A(m, 1, 1); return s.grid(np.stack(R) * M, np.stack(U), W, made, path * M)
    def on(s, a, y, off=0., prof=None, p=2.3):
        """a place on the clothes of the upper body: angle, height, how far out"""
        prof = prof or s.torso; a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float)); q = prof(y); x, z = oval(a, q[..., 0] + off, q[..., 1] + off, q[..., 2] + off, p); return np.stack([x, y, z + (q[..., 3] if q.shape[-1] > 3 else 0)], -1)
    def patch(s, G, rect, W, off=.008, prof=None, made='cloth', thick=.006, p=2.3):
        """a piece that lies on the clothes: G rows x columns x (angle, height); its edges bend down to the cloth. rect = its picture"""
        G = np.asarray(G, float); r, m = G.shape[:2]; off += .010 * s.lo; P = s.on(G[..., 0], G[..., 1], off, prof, p); x0, y_, w_, h_ = rect; u, v = np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, r)); uv = np.stack([x0 + .5 + u * (w_ - 1), y_ + .5 + v * (h_ - 1)], -1)
        if thick and not s.lo:
            c = P.reshape(-1, 3).mean(0); I = s.on(G[..., 0], G[..., 1], off - thick - .004, prof, p); P = np.concatenate([I[:1], P, I[-1:]]); uv = np.concatenate([uv[:1], uv, uv[-1:]]); P = np.concatenate([np.concatenate([I[:1, :1], I[:, :1], I[-1:, :1]]), P, np.concatenate([I[:1, -1:], I[:, -1:], I[-1:, -1:]])], 1); uv = np.concatenate([uv[:, :1], uv, uv[:, -1:]], 1)
        return s.grid(P, uv, W, made)
    def band(s, path, wide, rect, W, off=.009, prof=None, made='cloth', p=2.3):
        """a strap over the clothes: path of (angle, height) or of points in space"""
        P = np.asarray(path, float); P = s.on(P[:, 0], P[:, 1], off + .010 * s.lo, prof, p) if P.shape[1] == 2 else P; T = unit(np.gradient(P, axis=0)); N = unit(P * A(1, 0, 1) + A(0, 1e-6, 0)) if P.shape[1] == 3 else None; S = unit(np.cross(T, N)); n = len(P); t = np.linspace(0, 1, n); x0, y_, w_, h_ = rect
        G = np.stack([P - S * wide / 2 - N * .004, P - S * wide / 2, P + S * wide / 2, P + S * wide / 2 - N * .004], 1) if not s.lo else np.stack([P - S * wide / 2, P + S * wide / 2], 1); q = [0, 0, 1, 1] if not s.lo else [0, 1]
        return s.grid(G, np.stack([np.tile(x0 + .5 + np.array(q) * (w_ - 1), (n, 1)), np.tile((y_ + .5 + t * (h_ - 1))[:, None], (1, len(q)))], -1), W, made)
    def rod(s, P, r, uv, W, n=5, made='cloth', flat=1., cap=True, up=A(0, 0, 1)):
        """a round thing along a path: fingers, a knot, a chain"""
        P = np.asarray(P, float); T = unit(np.gradient(P, axis=0)); r = np.broadcast_to(np.asarray(r, float), (len(P),)); a = np.linspace(0, TAU, n + 1); X = unit(np.cross(T, up)); Y = np.cross(X, T); G = np.stack([P + X * (r * math.sin(q))[:, None] + Y * (r * math.cos(q) * flat)[:, None] for q in a], 1)
        if cap: e = np.repeat(P[-1:, None] + T[-1:, None] * r[-1] * .5, n + 1, 1); G = np.concatenate(([np.repeat(P[:1, None], n + 1, 1)] if cap is True else []) + [G, e]) # cap 2: only at the end
        return s.grid(G, np.broadcast_to(np.asarray(uv, float), G.shape[:2] + (2,)), W, made, P[[0, -1]])
    def box(s, c, X, Y, Z_, rect, W, round_=.25, made='cloth'):
        """a soft box: a bag, a pocket. c: middle; X Y Z_: half sides (Z_ looks outwards)"""
        c, X, Y, Z_ = map(lambda q: np.asarray(q, float), (c, X, Y, Z_)); x0, y_, w_, h_ = rect; k = 1 - round_; L = [(-1, 1.0), (.55, 1.), (1, k)] if not s.lo else [(-1, 1.), (1, k)]; V, uv, F = [], [], []; O = [(-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0)] if not s.lo else [(-1, -1), (1, -1), (1, 1), (-1, 1)]; m = len(O)
        for z, q in L:
            for a, b in O: V.append(c + X * a * q + Y * b * q + Z_ * z); uv.append((x0 + .5 + (a * q * .5 + .5) * (w_ - 1), y_ + .5 + (.5 - b * q * .5) * (h_ - 1)))
        for i in range(len(L) - 1):
            for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; F += [(a, b, a + m), (b, b + m, a + m)]
        e = (len(L) - 1) * m; V.append(c + Z_ * 1.12); uv.append((x0 + w_ / 2, y_ + h_ / 2)); F += [(e + j, e + (j + 1) % m, e + m) for j in range(m)]; V = np.array(V); F = np.array(F); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (n * (V[F].mean(1) - c)).sum() < 0: F = F[:, ::-1]
        if not s.lo: F = np.r_[F, [(0, j + 1, j) if np.cross(V[j + 1] - V[0], V[j] - V[0]) @ -Z_ > 0 else (0, j, j + 1) for j in range(1, m - 1)]]
        return s.add(V, F, np.array(uv), W, made)
    # ---------------------------------------------------------------- the brush. rect: (x, y, w, h) in dots of the cell; u, v 0..1 in it
    def area(s, rect):
        x, y, w, h = [int(round(q * s.Z)) for q in rect]; return s.c[y:y + h, x:x + w]
    def fill(s, rect, col, light=.10, dark=.12, spot=.035, side=.0):
        """the colour of the cloth: lighter above, darker below, a little uneven as from a brush"""
        a = s.area(rect); h, w = a.shape[:2]; v = np.linspace(0, 1, h)[:, None]; u = np.linspace(0, 1, w)[None]; c = hexc(col); s.edges[tuple(rect)] = 1; k = 1 + light * (1 - v) ** 1.5 - dark * v ** 1.6 + side * np.cos(u * TAU); k = k + spot * (s.noise(h, w, 26) + .6 * s.noise(h, w, 9)); a[:] = np.clip(c * k[..., None], 0, 1); return a
    def noise(s, h, w, size):
        from scipy.ndimage import zoom
        q = s.rng.normal(size=(int(h / size / s.Z * 2) + 4, int(w / size / s.Z * 2) + 4)); z = zoom(q, (h / (q.shape[0] - 3), w / (q.shape[1] - 3)), order=3)[:h, :w]; return z / max(1e-6, np.abs(z).max())
    # ---------------------------------------------------------------- folds with height: they are laid in s.H, relief() paints light and shade on them, done() lets the cloth stand out there
    def fold(s, rect, pts, wide=6., high=2.6, tip=(.25, .45), lean=.45):
        """one fold: a ridge along pts (u, v), steep on its left when you follow it down, soft on its right. wide, high in dots of the cell. What leaves the picture on one side comes back on the other (u goes round)"""
        x_, y_, w_, h_ = [int(round(q * s.Z)) for q in rect]; Hh = s.H[y_:y_ + h_, x_:x_ + w_]; h, w = Hh.shape; P0 = np.asarray(pts, float); n = 16; t = np.linspace(0, 1, len(P0)); q = np.linspace(0, 1, n); z = s.Z
        P0 = np.stack([PchipInterpolator(t, P0[:, i])(q) if len(P0) > 2 else np.interp(q, t, P0[:, i]) for i in (0, 1)], -1); e = np.minimum(1, np.minimum((q + .02) / max(tip[0], .02), (1.02 - q) / max(tip[1], .02))); e = e * e * (3 - 2 * e)
        for du in (-1, 0, 1):
            P = (P0 + A(du, 0)) * A(w, h); m = wide * z * 3.4
            if P[:, 0].max() < -m or P[:, 0].min() > w + m: continue
            x0, y0 = np.maximum(np.floor(P.min(0) - m), 0).astype(int); x1, y1 = np.minimum(np.ceil(P.max(0) + m), (w, h)).astype(int)
            if x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); best = np.full(X.shape, 1e9); sd = np.zeros(X.shape); k_ = np.zeros(X.shape)
            for i in range(n - 1): p, d = P[i], P[i + 1] - P[i]; l = max(1e-6, d @ d); k = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / l, 0, 1); dx, dy = X - p[0] - k * d[0], Y - p[1] - k * d[1]; r = np.hypot(dx, dy); j = r < best; best[j] = r[j]; sd[j] = (np.sign(dx * d[1] - dy * d[0]) * r)[j]; k_[j] = (e[i] + (e[i + 1] - e[i]) * k)[j]
            W = wide * z * (.45 + .55 * k_); f = np.where(sd > 0, np.exp(-(best / (W * 1.55)) ** 1.35), np.exp(-(best / (W * lean * .8)) ** 2)); Hh[y0:y1, x0:x1] = np.maximum(Hh[y0:y1, x0:x1], high * k_ * f) + .35 * np.minimum(Hh[y0:y1, x0:x1], high * k_ * f) # a plane that comes up slowly and falls off at once: cloth, not a cord
    def drape(s, rect, high=1.2, size=24):
        """broad soft hills over a whole piece, longer than wide, so no part of it is one flat colour"""
        x, y, w, h = [int(round(q * s.Z)) for q in rect]; a = s.noise(h, w, size) + .5 * np.repeat(s.noise(1, w, size * .5), h, 0); u = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / (10. * s.Z), 0, 1)[None]; s.H[y:y + h, x:x + w] += np.clip(a + .4, 0, 2)[:h, :w] * high * u # 0 at both ends, where the picture closes
    def relief(s, k=1.):
        """light and shade on the folds, painted as on Bo's jacket: a clear shadow with one crisp edge, a soft one round it, a light along the top; and a dark edge where every piece of cloth ends"""
        from scipy.ndimage import gaussian_filter as G
        for x, y, w, h in s.edges: # each piece by itself, or the neighbour shines through
            x, y, w, h = [int(round(q * s.Z)) for q in (x, y, w, h)]; H = s.H[y:y + h, x:x + w] * s.Z; b = s.c[y:y + h, x:x + w]
            if H.size == 0 or b.size == 0: continue
            if H.max() > .3:
                H = G(H, .55 * s.Z, mode='nearest'); gy, gx = np.gradient(H); t = (gy * .72 + gx * .70) / np.sqrt(1 + gx * gx + gy * gy); cav = np.clip((G(H, 5. * s.Z, mode='nearest') - H) / (2.6 * s.Z), 0, 1); steep = np.hypot(gx, gy)
                dark = .16 * step(.05, .20, -t) + .30 * step(.30, .80, steep) * (.45 + .55 * step(-.3, .3, -t)) + .30 * cav * (1 - .7 * step(.72, .90, G(b.min(-1), 2. * s.Z))) + .10 * np.clip(-t, 0, 1); light = .12 * step(.06, .24, t) * (1 - step(.35, .7, steep)) + .10 * step(.30, .75, G(H, 1.2 * s.Z) / (3. * s.Z)) * step(0, .12, t); dark, light = dark[..., None] * k, light[..., None] * k
                m, M = b.min(-1, keepdims=True), b.max(-1, keepdims=True); sat = np.clip((M - m) / np.maximum(M, .05) * 2.2, 0, 1); d = 1 - dark * (A(.92, .84, .72) * (1 - sat) + A(.80, 1., 1.02) * sat) # white cloth gets a cool shadow, coloured cloth a deep warm one
                b[:] = np.clip(b * d + (1 - b * d) * light * (.25 + .75 * M), 0, 1)
            if w > 40 * s.Z and h > 7 * s.Z: # the edge above and below
                v = np.minimum(np.arange(h) + .5, h - np.arange(h) - .5)[:, None, None] / s.Z; b[:] = b * (1 - .42 * (1 - step(.6, 1.9, v)))
    def stroke(s, rect, pts, wide=5., deep=.30, tip=(.15, .1), shine=.055, hard=True, both=False, cool=.5):
        """one fold: a dark stroke with one hard and one soft edge and a thread of light along the hard one. pts in (u, v); wide in dots; the soft side lies to the right when you follow the points down"""
        a = s.area(rect); h, w = a.shape[:2]; P = np.asarray(pts, float) * A(w, h); n = 18; t = np.linspace(0, 1, len(P)); q = np.linspace(0, 1, n); P = np.stack([PchipInterpolator(t, P[:, i])(q) if len(P) > 2 else np.interp(q, t, P[:, i]) for i in (0, 1)], -1); W = wide * s.Z * np.minimum(1, np.minimum((q + tip[0] * .3) / max(tip[0], 1e-3), (1 - q + tip[1] * .3) / max(tip[1], 1e-3))) * (.55 + .45 * np.sin(math.pi * q) ** .7)
        m = wide * s.Z + 3 * s.Z; x0, y0 = np.maximum(np.floor(P.min(0) - m), 0).astype(int); x1, y1 = np.minimum(np.ceil(P.max(0) + m), (w, h)).astype(int)
        if x1 <= x0 or y1 <= y0: return
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); best = np.full(X.shape, 1e9); sd = np.zeros(X.shape); ww = np.ones(X.shape)
        for i in range(n - 1):
            p, d = P[i], P[i + 1] - P[i]; l = max(1e-6, d @ d); k = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / l, 0, 1); dx, dy = X - p[0] - k * d[0], Y - p[1] - k * d[1]; e = np.hypot(dx, dy); j = e < best; best[j] = e[j]; sd[j] = (np.sign(dy * d[0] - dx * d[1]) * e * -1)[j]; ww[j] = (W[i] + (W[i + 1] - W[i]) * k)[j]
        z = s.Z; f = 1 - step(0, 1, np.abs(sd) / np.maximum(ww, .3)) if both else np.where(sd >= 0, 1 - step(0, 1, sd / np.maximum(ww, .3)), 1 - step(0, (.8 if hard else 2.6) * z, -sd)) ; f = f * np.minimum(1, ww / (1.2 * z)) * deep; g = np.where(sd < 0, step(0, 1.2 * z, -sd) * (1 - step(1.0 * z, 3.4 * z, -sd)), 0) * np.minimum(1, ww / (1.5 * z)) * shine
        b = a[y0:y1, x0:x1]; dark = b * (1 - f[..., None] * (A(1, .98, .86) if cool else 1)); b[:] = np.clip(dark + (1 - dark) * g[..., None] * .55 * (.35 + dark.max(-1, keepdims=True)), 0, 1)
    def ink(s, rect, pts, wide=1.1, k=.62, col=None):
        """a thin line: a seam, an edge"""
        a = s.area(rect); h, w = a.shape[:2]; P = np.asarray(pts, float) * A(w, h); m = 2.5 * s.Z + wide * s.Z; x0, y0 = np.maximum(np.floor(P.min(0) - m), 0).astype(int); x1, y1 = np.minimum(np.ceil(P.max(0) + m), (w, h)).astype(int)
        if x1 <= x0 or y1 <= y0: return
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); best = np.full(X.shape, 1e9)
        for p, q in zip(P[:-1], P[1:]): d = q - p; l = max(1e-6, d @ d); t = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / l, 0, 1); best = np.minimum(best, np.hypot(X - p[0] - t * d[0], Y - p[1] - t * d[1]))
        f = (1 - step(wide * s.Z * .5 - .5, wide * s.Z * .5 + .9, best))[..., None] * k; b = a[y0:y1, x0:x1]; b[:] = b * (1 - f) + (b * .22 if col is None else hexc(col)) * f
    def stitch(s, rect, pts, col, dash=3., wide=.8, k=.8):
        a = s.area(rect); h, w = a.shape[:2]; P = np.asarray(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P * A(w, h), axis=0), axis=1))]; n = max(1, int(L[-1] / (dash * s.Z * 1.8)))
        for i in range(n): q = np.array([i, i + .6]) / n * L[-1]; s.ink(rect, np.stack([np.interp(q, L, P[:, j]) for j in (0, 1)], -1), wide, k, col)
    def rectf(s, rect, u0, v0, u1, v1, col, k=1., edge=0.):
        a = s.area(rect); h, w = a.shape[:2]; X, Y = np.meshgrid((np.arange(w) + .5), (np.arange(h) + .5)); e = .6 + edge * s.Z; f = (np.clip((X - u0 * w) / e + .5, 0, 1) * np.clip((u1 * w - X) / e + .5, 0, 1) * np.clip((Y - v0 * h) / e + .5, 0, 1) * np.clip((v1 * h - Y) / e + .5, 0, 1) * k)[..., None]; a[:] = a * (1 - f) + hexc(col) * f
    def dot(s, rect, u, v, r, col, k=1., ring=None, ry=None):
        """r in dots of the cell"""
        a = s.area(rect); h, w = a.shape[:2]; x, y = u * w, v * h; ry = (ry or r) * s.Z; r = r * s.Z; x0, x1, y0, y1 = max(0, int(x - r - 2)), min(w, int(x + r + 3)), max(0, int(y - ry - 2)), min(h, int(y + ry + 3))
        if x1 <= x0 or y1 <= y0: return
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (np.hypot((X - x) / r, (Y - y) / ry) - 1) * min(r, ry); b = a[y0:y1, x0:x1]; f = (np.clip(.5 - d, 0, 1) * k)[..., None]; b[:] = b * (1 - f) + hexc(col) * f
        if ring is not None: g = np.clip(1.1 - np.abs(d) / (.45 * s.Z), 0, 1)[..., None] * .8; b[:] = b * (1 - g) + hexc(ring) * g
    # ---------------------------------------------------------------- at the end: stretched to the person, with bones
    def swell(s, V, F, U, M, k=.0016, most=.0055):
        """the cloth stands out where its folds are high; points that lie on each other move together, so nothing tears"""
        x, y = np.clip((U * s.Z).astype(int), 0, A(s.H.shape[1], s.H.shape[0]).astype(int) - 1).T; h = np.minimum(np.maximum(s.H[y, x], 0) * k, most) * (M > .95); key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); m = key.max() + 1; c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); n = np.zeros((m, 3)); a = np.zeros(m); b = np.zeros(m)
        for i in range(3): np.add.at(n, key[F[:, i]], c)
        np.add.at(a, key, h); np.add.at(b, key, 1); h = a / b; E = key[np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])]; t = np.zeros(m); c = np.zeros(m) # one point alone never stands out: that gave a dark spot on white cloth
        for i, j in ((0, 1), (1, 0)): np.add.at(t, E[:, i], h[E[:, j]]); np.add.at(c, E[:, i], 1)
        return unit(n)[key] * (.4 * h + .6 * t / np.maximum(c, 1))[key][:, None]
    def done(s, extra=()):
        """-> arrays V F U(0..1 in the cell) W M G, and the rest places of the bones. extra: the head, in the pose of rig.py"""
        h = s.info['head']; ky = (1.56 - .335 * h) / 1.225; K = A(1, ky, 1); V, F, U, W, M, G = [np.concatenate(q) for q in (s.V, s.F, s.U, s.W, s.M, s.G)]; D_ = s.swell(V, F, U, M) if not s.lo and s.H.max() > .3 else V * 0; D_[:s.calm] = 0; V = V + D_; V = V * K; rest = np.array([q for _, _, q in s.B]) * K; hb = HEADB * K
        for i in (16, 17, 18, 19, 20, 23) + ((IX['jaw'],) if 'jaw' in IX else ()): rest[i] = hb + (s.B[i][2] - HEADB) * h
        return dict(V=V, F=F, U=U / A(384, 256), W=W / np.maximum(W.sum(1, keepdims=True), 1e-9), M=M, G=G, rest=rest, eye=hb + (A(0, EYE, .1) - HEADB) * h, mouth=hb + (A(0, MOUTH, .1) - HEADB) * h, h=h, ky=ky)
