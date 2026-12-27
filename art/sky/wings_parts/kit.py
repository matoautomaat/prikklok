"""PRINCESS WINGS - the brush. One sheet = one wing (upper or lower, the left one) in metres: x away from the back, y up, (0, 0) where it grows from the back.
Everything is painted by distance: to the outline, to a line, to a point. Four things a pixel: colour, how solid, how much it glows, how much it glitters."""
import math, numpy as np
from PIL import Image
sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
mix = lambda a, b, k: a + (b - a) * (k[..., None] if isinstance(k, np.ndarray) and k.ndim == 2 else k)
def ramp(t, cols):
    c = np.array([hexc(s) for s in cols]); t = np.clip(t, 0, 1) * (len(c) - 1); i = np.clip(t.astype(int), 0, len(c) - 2); f = t - i; f = f * f * (3 - 2 * f); return c[i] + (c[i + 1] - c[i]) * f[..., None]
def smooth(P, step=.012):
    """a line through the points, round, and pointed where a point has a third number"""
    P = [tuple(p) for p in P]; out = []; cut = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]
    for a, b in zip(cut, cut[1:]):
        Q = [np.array(p[:2], float) for p in P[a:b + 1]]
        if len(Q) == 2: n = max(2, int(np.hypot(*(Q[1] - Q[0])) / step)); out += [Q[0] + (Q[1] - Q[0]) * k / n for k in range(n)]; continue
        Q = [2 * Q[0] - Q[1]] + Q + [2 * Q[-1] - Q[-2]]
        for i in range(1, len(Q) - 2):
            p0, p1, p2, p3 = Q[i - 1:i + 3]; t = [0]
            for u, v in ((p0, p1), (p1, p2), (p2, p3)): t.append(t[-1] + max(1e-4, np.hypot(*(v - u))) ** .5)
            n = max(2, int(np.hypot(*(p2 - p1)) / step))
            for k in range(n):
                x = t[1] + (t[2] - t[1]) * k / n; L = lambda u, v, a_, b_: u * (b_ - x) / (b_ - a_) + v * (x - a_) / (b_ - a_)
                A1, A2, A3 = L(p0, p1, t[0], t[1]), L(p1, p2, t[1], t[2]), L(p2, p3, t[2], t[3]); out.append(L(L(A1, A2, t[0], t[2]), L(A2, A3, t[1], t[3]), t[1], t[2]))
    return np.array(out + [np.array(P[-1][:2], float)])
def closed(P): L = smooth(list(P) + [P[0]]); return L[:-1]
def scallop(L, a, b, n, deep, sharp=.75): # between these two places of a closed line (0..1) the hem goes in soft round scallops, outwards
    R = along(L); u = (R[:-1] / R[-1] - a) / (b - a); T = np.roll(L, -1, 0) - np.roll(L, 1, 0); T = T / np.maximum(1e-9, np.hypot(*T.T))[:, None]; area = np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]); N = np.stack([T[:, 1], -T[:, 0]], 1) * (1 if area > 0 else -1); w = np.where((u > 0) & (u < 1), np.abs(np.sin(np.clip(u, 0, 1) * np.pi * n)) ** sharp * np.minimum(1, np.minimum(u, 1 - u) * n * 1.5), 0); return L + N * (w * deep)[:, None]
def curl(x, y, r, a0, turns, grow=.12, n=40): # a spiral that ends in (x, y)
    t = np.linspace(0, 1, n); a = a0 + turns * 2 * math.pi * (1 - t); R = r * (grow + (1 - grow) * (1 - t)); return np.stack([x + R * np.cos(a), y + R * np.sin(a)], 1)
W = '#ffffff'
def along(L):
    d = np.hypot(*np.diff(np.vstack([L, L[:1]]), axis=0).T); return np.concatenate([[0], np.cumsum(d)])
def noise(X, Y, f, seed=0, oct=3):
    out = 0; amp = 1; tot = 0
    for o in range(oct):
        x, y = X * f + seed * 7.13 + o * 3.7, Y * f + seed * 3.31 + o * 9.1; i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
        h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453))[0]
        out = out + amp * ((h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v); tot += amp; amp *= .5; f *= 2
    return out / tot
class Sheet:
    def __init__(s, P, px=512, room=.10, over=2):
        s.L = P if isinstance(P, np.ndarray) else closed(P); # points, or a line that is ready (scallop)
        s.R = along(s.L); s.len = s.R[-1]; lo, hi = s.L.min(0) - room, s.L.max(0) + room; s.size = float(max(hi - lo)); c = (lo + hi) / 2; s.x0, s.y0 = float(c[0] - s.size / 2), float(c[1] - s.size / 2)
        s.px, s.n = px, px * over; s.q = s.size / s.n; k = (np.arange(s.n) + .5) * s.q; s.X, s.Y = np.meshgrid(s.x0 + k, s.y0 + s.size - k)
        s.D, s.S = s.field(); s.rgb = np.zeros((s.n, s.n, 3)); s.a = np.zeros((s.n, s.n)); s.glow = np.zeros_like(s.a); s.gem = np.zeros_like(s.a); s.far = float(np.hypot(*s.L.T).max())
        s.r = np.hypot(s.X, s.Y); s.th = np.arctan2(s.Y, s.X); s.inn = sm(-s.q, s.q, s.D)
    def field(s): # metres to the outline (+ inside), and where on it (0..1)
        X, Y = s.X[::2, ::2] + s.q / 2, s.Y[::2, ::2] - s.q / 2; best = np.full(X.shape, 9.); at = np.zeros(X.shape); ins = np.zeros(X.shape, bool); L = s.L; N = np.roll(L, -1, 0)
        for (ax, ay), (bx, by), r0, r1 in zip(L, N, s.R, s.R[1:]):
            dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / max(1e-12, dx * dx + dy * dy), 0, 1); d = (X - ax - t * dx) ** 2 + (Y - ay - t * dy) ** 2; w = d < best; best[w] = d[w]; at[w] = (r0 + t * (r1 - r0))[w]
            if ay != by: ins ^= ((ay > Y) != (by > Y)) & (X < (bx - ax) * (Y - ay) / (by - ay) + ax)
        d = np.sqrt(best) * np.where(ins, 1, -1); big = lambda A, m: np.asarray(Image.fromarray(A.astype(np.float32)).resize((s.n, s.n), m), float); return big(d, Image.BILINEAR), big(at / s.len, Image.NEAREST)
    def at(s, k): # a point of the outline, and the way inwards
        r = (k % 1) * s.len; i = min(len(s.L) - 1, int(np.searchsorted(s.R, r, 'right')) - 1); a, b = s.L[i], s.L[(i + 1) % len(s.L)]; u = (r - s.R[i]) / max(1e-9, s.R[i + 1] - s.R[i]); t = (b - a) / max(1e-9, np.hypot(*(b - a))); area = np.sum(s.L[:, 0] * np.roll(s.L[:, 1], -1) - np.roll(s.L[:, 0], -1) * s.L[:, 1]); n = np.array([-t[1], t[0]]) * (1 if area > 0 else -1); return a + (b - a) * u, n
    def heart(s, x, y): # around a middle: how far on the way to the edge (0..1: it follows the outline), and which way. For flowers, hearts and petals that grow out of the wing itself
        r = np.hypot(s.X - x, s.Y - y); return r / np.maximum(1e-6, r + np.maximum(0, s.D)), np.arctan2(s.Y - y, s.X - x)
    def way(s, x=.03, y=.0): # from the back to the edge in every direction: 0..1, straight through; for bands that repeat the hem
        A = np.linspace(-np.pi, np.pi, 721); R = np.array([s.reach(x, y, a) for a in A]); a = np.arctan2(s.Y - y, s.X - x); return np.hypot(s.X - x, s.Y - y) / np.interp(a, A, R), a
    def flower(s, x, y, turn, n, levels, glow=.2, solid=.7, line=W, deep=.26, seed=0): # petals that follow the outline of the wing, one ring in the other. levels: [how far out, [colours from the middle to the tip]]
        h, a = s.heart(x, y)
        for i, (far, cols) in enumerate(levels):
            c = np.abs(np.cos(n / 2 * (a - turn - i * math.pi / n))); e = far * (1 - deep + deep * c ** .7); s.put(s.inn * sm(.03, -.03, h - e), ramp(h / np.maximum(e, 1e-6), cols), glow, .04, solid); s.put(s.inn * np.exp(-((h - e) / .011) ** 2), line, .7, .1, .7)
        return h, a
    def arms(s, x, y, turn, n, col, w, bow=.10, stop=.97, curls=0, r=.05): # veins from a middle to the edge, bowed; curls: a spiral at their side
        for i in range(n):
            a = turn + i * 2 * math.pi / n; l = s.reach(x, y, a) * stop; q = np.linspace(0, 1, 26)[:, None]; m = np.array([-math.sin(a), math.cos(a)]); P = np.array([x, y]) + np.array([math.cos(a), math.sin(a)]) * l * q + m * np.sin(q * math.pi) * l * bow; s.line(P, w, w * .28, col, .7, .05, .85)
            for k in range(curls): v = P[int(25 * (.42 + .28 * k))]; g = 1 if (i + k) % 2 else -1; c = v + m * g * r * 1.1; C = curl(c[0], c[1], r, a - g * math.pi / 2, g * 1.2); s.line(C, w * .7, w * .2, col, .6, .05, .8)
    def plait(s, inset, wide, col, light, dark, w=.0125, beat=.105): # the rim as a braid of three strands
        n = int(s.len / .011); ks = np.linspace(.004, .996, n); B = [s.at(k) for k in ks]; f = 2 * math.pi * s.len / beat
        Q = [[p + m * (inset + wide * math.sin(k * f + j * 2.0944)) for (p, m), k in zip(B, ks)] for j in range(3)]
        for i in range(n - 2):
            for j in sorted(range(3), key=lambda j: math.cos(2 * (ks[i] * f + j * 2.0944) + .8)): S = Q[j][i:i + 3]; s.line(S, w * 1.28, w * 1.28, dark, .15, 0, .9, False); s.line(S, w, w, col[j], .55, .05, 1, False); s.line([v + np.array([-.002, .003]) for v in S], w * .36, w * .36, light, .9, .2, .9, False)
    def bloom(s, x, y, r, col, light, heart_, n=5, turn=.3): s.shape(x, y, r * 1.12, petals(n, .5, .6), light, turn, .8, .1); s.shape(x, y, r, petals(n, .5, .6), col, turn, .5, .1); s.dot(x, y, r * .34, heart_, .9, .5)
    def lamp(s, x, y, l, glass, metal='#ffd56a', hang=.03): # a small lamp on a thread, with its own light around it
        s.dot(x, y - hang - l * .55, l * .3, glass, .9, 0, .30, l * .75); s.line([(x, y), (x, y - hang)], .0032, .0032, metal, .7, 0, 1, False); s.line([(x, y - hang - l * .16), (x, y - hang - l * .92)], l * .20, l * .18, glass, 1, .1, 1, False, 0, l * .16); s.dot(x, y - hang - l * .55, l * .17, '#fffbe2', 1, .3, .95, l * .1)
        for v in (.10, .98): s.line([(x - l * .20, y - hang - l * v), (x + l * .20, y - hang - l * v)], l * .075, l * .075, metal, .8, .2, 1, False)
        s.line([(x, y - hang - l), (x, y - hang - l * 1.32)], .004, .002, metal, .6, 0, 1, False)
    def bell(s, x, y, l, hang=.022, dark='#a8661a', light='#ffe9a0'):
        s.line([(x, y), (x, y - hang)], .0032, .0032, light, .6, 0, 1, False); b = s.box(x - l, y - hang - l * 1.3, x + l, y - hang + .01); X, Y = s.X[b] - x, (y - hang - s.Y[b]) / l; q = np.clip(Y, 0, 1); w_ = l * (.20 + .20 * q + .16 * q ** 5) * sm(-.02, .16, Y); m = sm(-s.q, s.q, w_ - np.abs(X)) * (Y > 0) * (Y < 1); s.put(m, mix(np.broadcast_to(hexc(dark), X.shape + (3,)), hexc(light), sm(.6, -.5, np.abs(X / l + .10) * 2.4)), .5, .25, 1, b); s.dot(x, y - hang - l * 1.06, l * .13, light, .8, .4)
    def reach(s, x, y, a, most=3): # from there in this direction to the edge -> metres
        r = np.arange(.01, most, .006); j = np.clip(((x + r * math.cos(a) - s.x0) / s.q).astype(int), 0, s.n - 1); i = np.clip(((s.y0 + s.size - y - r * math.sin(a)) / s.q).astype(int), 0, s.n - 1); out = np.nonzero(s.D[i, j] < 0)[0]; return float(r[out[0]]) if len(out) else most
    def stone(s, x, y, r, dark, mid, light, turn=0, long=1.35): # a cut gem in a thin bright setting
        c, q = math.cos(turn), math.sin(turn); b = s.box(x - r * 2, y - r * 2, x + r * 2, y + r * 2); X, Y = s.X[b] - x, s.Y[b] - y; u, v = (X * c + Y * q) / long, -X * q + Y * c; a = np.arctan2(v, u); h = np.hypot(u, v); k = np.pi / 4; e = h * np.cos(np.mod(a + k / 2, k) - k / 2) / math.cos(k / 2) / r; m = lambda z: sm(z + s.q / r, z - s.q / r, e)
        s.put(m(1.22), light, 1, .3, 1, b); f = np.floor((a + np.pi) / k); g = ramp(np.modf(np.abs(np.sin(f * 2.7 + .6)))[0], (dark, mid, light)); s.put(m(1), g, .55, .5, 1, b); s.put(m(.55), mid, .7, .5, 1, b); s.put(m(.55) * sm(-.1, .5, (v - u) / r), light, .9, .8, .8, b); s.dot(x - r * .3, y + r * .36, r * .17, W, 1, 1)
    def put(s, m, col, glow=0, gem=0, solid=1, box=None): # paint over what is there; m 0..1
        b = box or (slice(None), slice(None)); c = hexc(col) if isinstance(col, str) else col; m = np.clip(m, 0, 1); a0 = s.a[b]; am = m * solid; a = am + a0 * (1 - am); k = np.where(a > 1e-4, am / np.maximum(a, 1e-4), 0)
        s.rgb[b] = mix(s.rgb[b], c, k); s.a[b] = a; s.glow[b] = np.maximum(s.glow[b] * (1 - am), glow * m); s.gem[b] = np.maximum(s.gem[b] * (1 - am), gem * m)
    def tint(s, m, col): s.rgb = mix(s.rgb, hexc(col) if isinstance(col, str) else col, np.clip(m, 0, 1))
    def box(s, x0, y0, x1, y1): f = lambda v: int(np.clip(v, 0, s.n)); return slice(f((s.y0 + s.size - y1) / s.q), f((s.y0 + s.size - y0) / s.q + 1)), slice(f((x0 - s.x0) / s.q), f((x1 - s.x0) / s.q + 1))
    def line(s, P, w0, w1, col, glow=.3, gem=0, solid=1, only=None, soft=0, belly=0): # a line that gets thinner (w = half its width); belly: thick in the middle
        P = np.asarray(P, float); R = along(P)[:-1]; W = max(w0, w1, w0 + belly) + soft + 2 * s.q; b = s.box(P[:, 0].min() - W, P[:, 1].min() - W, P[:, 0].max() + W, P[:, 1].max() + W); X, Y = s.X[b], s.Y[b]
        if not X.size: return
        best = np.full(X.shape, 9.)
        for i in range(len(P) - 1):
            (ax, ay), (bx, by) = P[i], P[i + 1]; dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / max(1e-12, dx * dx + dy * dy), 0, 1); u = (R[i] + t * (R[i + 1] - R[i])) / max(1e-9, R[-1]); best = np.minimum(best, np.hypot(X - ax - t * dx, Y - ay - t * dy) - (w0 + (w1 - w0) * u + belly * np.sin(u * np.pi)))
        m = sm(s.q + soft, -s.q, best); s.put(m * (s.inn[b] if only is None else only[b] if only is not False else 1), col, glow, gem, solid, b)
    def dot(s, x, y, r, col, glow=.4, gem=0, solid=1, soft=0): b = s.box(x - r - soft - .01, y - r - soft - .01, x + r + soft + .01, y + r + soft + .01); s.put(sm(r + s.q + soft, r - s.q, np.hypot(s.X[b] - x, s.Y[b] - y)), col, glow, gem, solid, b)
    def shape(s, x, y, r, f, col, turn=0, glow=.4, gem=0, solid=1, only=None): # f(radius 0..1, angle) -> + inside; for flowers, stars, crystals
        b = s.box(x - r * 1.1, y - r * 1.1, x + r * 1.1, y + r * 1.1); X, Y = s.X[b] - x, s.Y[b] - y; d = f(np.hypot(X, Y) / r, np.arctan2(Y, X) - turn) * r; s.put(sm(-s.q, s.q, d) * (1 if only is None else only[b]), col, glow, gem, solid, b)
    def pearl(s, x, y, r, dark, light, gem=.6): s.dot(x, y, r, dark, .3); s.dot(x - r * .12, y + r * .12, r * .74, light, .55, gem * .5, 1, r * .3); s.dot(x - r * .32, y + r * .36, r * .26, '#ffffff', 1, gem)
    def drop(s, x, y, l, w, dark, light, gem=.8, line='#ffffff', hang=.03): # it hangs from (x, y)
        s.line([(x, y), (x, y - hang)], .0028, .0028, line, .5, 0, 1, False); b = s.box(x - w * 1.3, y - hang - l - .01, x + w * 1.3, y - hang + .01); X, Y = s.X[b] - x, (y - hang - s.Y[b]) / l; W = w * np.sin(np.clip(Y, 0, 1) ** 1.7 * np.pi) ** .8
        m = sm(-s.q, s.q, W - np.abs(X)) * ((Y > 0) & (Y < 1)); s.put(m, mix(np.broadcast_to(hexc(dark), X.shape + (3,)), hexc(light), sm(-.2, 1, -X / w * .5 + Y * .3)), .5, gem * .35, 1, b); s.dot(x - w * .30, y - hang - l * .62, w * .24, '#ffffff', 1, gem)
    def veins(s, ends, col, w=.007, bow=.16, twigs=3, glow=.5, solid=.85, stop=.985, root=(0, 0), len_=.17, seed=1): # from the back to these places on the edge, with side branches
        rng = np.random.default_rng(seed); root = np.array(root)
        for i, k in enumerate(ends):
            p, _ = s.at(k); e = root + (p - root) * stop; d = e - root; n = np.array([-d[1], d[0]]); c = (root + e) / 2 + n * bow * (1 if i < len(ends) / 2 else -1) * (.6 + .4 * rng.random()); t = np.linspace(0, 1, 26)[:, None]; P = root * (1 - t) ** 2 + 2 * c * t * (1 - t) + e * t * t; s.line(P, w, w * .28, col, glow, 0, solid)
            for j in range(twigs):
                q = int(26 * (.36 + .5 * (j + rng.random() * .5) / max(1, twigs))); v = P[min(25, q + 1)] - P[q]; v = v / np.hypot(*v); side = 1 if (j + i) % 2 else -1; a = side * (.62 + .2 * rng.random()); g = np.array([v[0] * math.cos(a) - v[1] * math.sin(a), v[0] * math.sin(a) + v[1] * math.cos(a)]); l = len_ * (.7 + .6 * rng.random()); m = P[q] + g * l * .55; z = P[q] + (g + v * .5) * l; T = P[q] * (1 - t) ** 2 + 2 * m * t * (1 - t) + z * t * t; s.line(T, w * .5, w * .14, col, glow * .8, 0, solid * .85)
    def edge(s, w, cols, glow=1., dark=None, halo=.05, hal=None, wob=None, core='#ffffff', corek=.55): # the lit rim: its own colour, a bright line in it, a dark thread on the inside, light around it
        W = w * (1 if wob is None else wob); d = s.D
        if dark: s.put(s.inn * sm(.016, 0, np.abs(d - W - .004)), dark, .0, 0, .55)
        s.put(s.inn * sm(W * 2.6, W * .8, d), cols[-1], .5, 0, .55); m = s.inn * sm(W + s.q, W - s.q * 2, d); u = np.clip(d / np.maximum(W, 1e-4), 0, 1); s.put(m, ramp(u, cols), glow * .85, .12); s.put(m * sm(.30, .0, np.abs(u - .42)), core, glow, .25, corek)
        o = np.exp(-np.maximum(0, -d) / halo) * (1 - s.inn); hc = hexc(hal or cols[0]); k = o * .42 * sm(.10, .02, -d); a = k + s.a * (1 - k); s.rgb = np.where((s.a < .02)[..., None], hc, s.rgb); s.a = np.maximum(s.a, k * (1 - s.inn)); s.glow = np.maximum(s.glow, o * .5)
    def dust(s, n, seed, col='#ffffff', near=.5, r=(.0016, .0048), gem=1, where=None): # glitter, thicker towards the edge
        rng = np.random.default_rng(seed); j = 0
        while j < n:
            x, y = s.x0 + rng.random() * s.size, s.y0 + rng.random() * s.size; i = (int((s.y0 + s.size - y) / s.q), int((x - s.x0) / s.q)); d = s.D[i]
            if d < .004 or rng.random() > near + (1 - near) * math.exp(-d / .09) or (where is not None and rng.random() > where[i]): j += .05; continue
            s.dot(x, y, r[0] + (r[1] - r[0]) * rng.random() ** 3, col if isinstance(col, str) else col[rng.integers(len(col))], .9, gem, .9); j += 1
    def out(s): # -> colour with how solid it is, and the masks, at the size asked for; colour runs on under the clear part, so no dark seam
        f = s.n // s.px; A = s.a.reshape(s.px, f, s.px, f).mean((1, 3)); down = lambda M: M.reshape(s.px, f, s.px, f, -1).mean((1, 3)); C = down(s.rgb * s.a[..., None]) / np.maximum(A, 1e-3)[..., None]; C = np.where((A < .004)[..., None], down(s.rgb), C); return np.clip(C, 0, 1), np.clip(A, 0, 1), np.clip(down(s.glow)[..., 0], 0, 1), np.clip(down(s.gem)[..., 0], 0, 1)
# small shapes for Sheet.shape
star = lambda n, deep=.42: lambda r, a: (deep + (1 - deep) * np.abs(1 - 2 * np.modf(np.abs(a / (2 * np.pi) * n + 100.5))[0]) ** 1.6) - r
petals = lambda n, deep=.35, p=.7: lambda r, a: deep + (1 - deep) * np.abs(np.cos(a * n / 2)) ** p - r
