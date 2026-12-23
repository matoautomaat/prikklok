"""WOLKENTUIN, the home world: the great lion turtle that carries all the isles at once. Its shell is a wide bowl of great plates deep under the
isles, with a high rim round it and rocky stems up to the isles; its head, paws and tail are the bodies of turtle.py, made lighter (it is only
seen from far) and put together in one bending body by echo/homeshell.js.

    python homeshell.py <out.pack>      (python with bpy: only used to thin out the nets)
Written at 1/8 of its size, like turtle.pack, the shell at 1/24 (WIDE: the pack can step no further than 32 of its own metres). x is the way to the head, y up, z to the side. The numbers under PLACE are the same as in homeshell.js.
"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import turtle as T
from turtle import A, PI, TAU, unit, sm, mix, noise, hexc, put, write, STONE, SLATE, JADE, DEEP, MOSS, LIME, CREAM, SAND
# PLACE: the middle in the world, the way it looks, half the length and half the width of the shell, how square its oval is
MID, YAW, HL, HW, POW = (-5.0, 22.0), -PI / 2 + .1, 298.0, 268.0, 2.7
PLATES, RIM, WIDE = 52, 28, 24.0
def local(x, z): x, z = x - MID[0], z - MID[1]; c, s = math.cos(YAW), math.sin(YAW); return x * c - z * s, x * s + z * c
def oval(t, k=1.0): c, s = np.cos(t), np.sin(t); return np.stack([np.sign(c) * np.abs(c) ** (2 / POW) * HL * k, np.sign(s) * np.abs(s) ** (2 / POW) * HW * k], -1)
def part(P): return (np.abs(P[..., 0] / HL) ** POW + np.abs(P[..., 1] / HW) ** POW) ** (1 / POW)
def bowl(P):
    """how high the inside lies: nowhere above -32 where somebody could still be falling (you are lost at -30), up to the rim outside"""
    r = part(P); return -36.5 - 7.5 * sm(.30, .74, r) + 12.0 * sm(.80, 1.0, r) ** 1.25
def clip(poly, n, d):
    """what of a round-cornered field lies on this side of a line"""
    o = []; v = poly @ n - d
    for i in range(len(poly)):
        a, b, p, q = poly[i - 1], poly[i], v[i - 1], v[i]
        if (p < 0) != (q < 0): o.append(a + (b - a) * p / (p - q))
        if q < 0: o.append(b)
    return np.array(o)
def area(p): x, y = p[:, 0], p[:, 1]; c = x * np.roll(y, -1) - np.roll(x, -1) * y; a = c.sum() / 2; return a, np.array([((x + np.roll(x, -1)) * c).sum(), ((y + np.roll(y, -1)) * c).sum()]) / (6 * a)
def cells():
    """the plates: a row of great ones over the back, others round them, all about as wide"""
    r = np.random.default_rng(11); edge = oval(np.linspace(0, TAU, 97)[:-1], .955); S = []
    while len(S) < PLATES: p = r.uniform(-1, 1, 2) * [HL, HW]; S += [p] if part(p) < .92 else []
    S = np.array(S)
    for i in range(60):
        out = []
        for k, s in enumerate(S):
            q = edge
            for j in np.argsort(((S - s) ** 2).sum(1))[1:22]: d = S[j] - s; l = np.linalg.norm(d); q = clip(q, d / l, ((S[j] + s) / 2) @ d / l)
            out.append(q)
        S = np.array([area(q)[1] for q in out]); S[:, 1] = np.where(np.abs(S[:, 1]) < 11, S[:, 1] * .4, S[:, 1])
    return S, out
def plates():
    r = np.random.default_rng(5); S, C = cells(); X, N, K, F = [], [], [], []
    for s, q in zip(S, C):
        l = np.linalg.norm(q - np.roll(q, 1, 0), axis=1); q = q[l > 1.2]; e = []
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]; n = max(1, round(np.linalg.norm(b - a) / 33)); e += [a + (b - a) * j / n for j in range(n)]
        e = np.array(e); m = len(e); R = np.linalg.norm(e - s, axis=1)[:, None]; way = (e - s) / R; tone = r.uniform(-1, 1); rings = []
        for inn, up, w in ((-1.8, -3.6, .2), (2.4, -.2, .82), (7.5, 1.2, 1.06), (.46, 1.8, .78)):
            p = s + way * (R - inn if inn < 0 or inn > 1 else R * (1 - inn)); y = bowl(p) + up; rings.append((np.stack([p[:, 0], y, p[:, 1]], 1), w))
        top = np.array([[s[0], bowl(s) + 3.4, s[1]]]); P = np.concatenate([p for p, _ in rings] + [top]); w = np.concatenate([np.full(m, k) for _, k in rings] + [[1.02]])[:, None]; t = []
        for g in range(3):
            for i in range(m): a, b = g * m + i, g * m + (i + 1) % m; t += [(a, a + m, b + m), (a, b + m, b)]
        t += [(3 * m + i, 4 * m, 3 * m + (i + 1) % m) for i in range(m)]; t = np.array(t); f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t[f[:, 1] < 0] = t[f[:, 1] < 0][:, ::-1]; f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); n = np.zeros_like(P); [np.add.at(n, t[:, k], f) for k in range(3)]
        n1, n2 = noise(P, .10, 21)[:, None], noise(P, .022, 22)[:, None]; base = mix(mix(STONE, hexc('#F0E4C6'), .68), JADE * 1.14, sm(-.9, .55, n2 + .6 * tone) * .8); c = mix(SLATE * .42, base, np.clip(w, 0, 1)) * mix(1, w, .5) * (1 + .07 * tone + .05 * n1)
        moss = sm(.25, .85, .5 * n1 + .55 * n2 + .75 * (w < .5)); c = mix(c, mix(MOSS, LIME, sm(-.8, .9, n1)), moss * .78); o = sum(len(x) for x in X); X.append(P); N.append(unit(n)); K.append(c); F.append(t + o)
    put('hs_shell', 'shell', np.concatenate(X), np.concatenate(N), np.concatenate(K), np.concatenate(F), tile=34, scale=WIDE)
def rim():
    """the edge: great upright plates that bend outward, each with a keel, and the under side as far as somebody can see it"""
    prof = A((-10, -5, 0), (-3, 2.2, .7), (1.5, 6.0, 1), (7, 5.8, 1), (12.5, 1.0, 1), (14, -7, .7), (6, -17, .1)).reshape(-1, 3) * [1.6, 1.35, 1.3]; r = np.random.default_rng(7)
    u = np.concatenate([(np.arange(RIM)[:, None] + A(.0, .12, .5, .88)).ravel(), [RIM]]) / RIM; t0 = np.linspace(0, TAU, 1441); e0 = oval(t0, .97); s0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e0, axis=0), axis=1))]; t = np.interp(u, s0 / s0[-1], t0); e = oval(t, .97); g = np.stack([np.interp(u + .002, s0 / s0[-1], e0[:, 0], period=1) - np.interp(u - .002, s0 / s0[-1], e0[:, 0], period=1), np.interp(u + .002, s0 / s0[-1], e0[:, 1], period=1) - np.interp(u - .002, s0 / s0[-1], e0[:, 1], period=1)], 1); g = unit(g); nn = np.stack([g[:, 1], -g[:, 0]], 1); nn *= np.sign((nn * e).sum(1, keepdims=True))
    x = u * RIM - np.floor(u * RIM + 1e-9); w = np.floor(u * RIM + 1e-9).astype(int) % RIM; cush = np.where(x < .02, 0, np.where((x < .15) | (x > .85), .8, 1.0)); hi = r.uniform(.78, 1.25, RIM)[w]; y0 = bowl(e); P = []
    for d, y, k in prof: P.append(np.stack([e[:, 0] + nn[:, 0] * (d + 2.4 * k * cush), y0 + (y * hi if y > 0 else y) - 1.6 * k * (1 - cush) + 1.2 * k * cush, e[:, 1] + nn[:, 1] * (d + 2.4 * k * cush)], 1))
    P = np.array(P); m, n = P.shape[:2]; X = P.reshape(-1, 3); I = np.arange(m * n).reshape(m, n); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); f = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); k0 = 2 * (n - 1); turned = f[k0:k0 + n - 1, 1].sum() < 0; F, f = (F[:, ::-1], -f) if turned else (F, f); N = np.zeros_like(X); [np.add.at(N, F[:, k], f) for k in range(3)]; N = N.reshape(m, n, 3); N[:, 0] += N[:, -1]; N[:, -1] = N[:, 0]; N = unit(N.reshape(-1, 3))
    n1, n2 = noise(X, .10, 21)[:, None], noise(X, .03, 23)[:, None]; pc = r.uniform(-1, 1, (RIM, 1))[np.tile(w, m)]; k = np.tile(cush, m)[:, None]; row = np.repeat(np.arange(m), n)[:, None]; c = mix(SLATE * .45, mix(mix(STONE, hexc('#F8EACB'), .8), JADE * 1.12, sm(-.4, .8, n2 + .5 * pc) * .5), k) * (1 + .08 * pc + .05 * n1) * mix(.8, 1.06, sm(0, 3, row)); c = np.where(row >= 5, mix(mix(CREAM, SAND, .5), DEEP, .35), c)
    moss = sm(.7, 1.15, N[:, 1:2] * .75 + .5 * n2 + .25 * n1 + .35 * (1 - k)); c = mix(c, mix(MOSS, LIME, sm(-.8, .9, n1)), moss * .8 * (row < 4)); put('hs_shell', 'shell', X, N, c, F, tile=30, scale=WIDE)
# the stems: under which isle (x, z in the world), how wide its foot is and how low that hangs
STEMS = [(2, 2, 17, -7), (26, 16, 8, -6), (-27, 16, 8, -6), (-67, -3, 11, -8), (-61, 11, 7, -8), (-5, -62, 9, -6), (10, -60, 7, -6), (-8, -80, 8, -.5), (57, -20, 8, -3), (60, 28, 10, -5), (74, 36, 6, -1), (98, -100, 7, -17), (-40, 91, 9, -8), (-19, 91, 9, -8), (2, 91, 9, -8)]
# and of the great land: loose pieces, that are only drawn when that land is there (homeshell.js: LANDS)
WEST = [(-148, 12, 19, -8), (-172, 44, 17, -8), (-190, 4, 17, -8), (-160, -26, 16, -8), (-206, 38, 13, -8), (-132, -108, 20, -8), (-168, -104, 19, -8), (-101, -124, 14, -8), (-152, -142, 15, -8), (-212, -100, 15, -8)]
SOUTH = [(-122, 124, 22, -8), (-166, 120, 18, -8), (-88, 134, 17, -8), (-132, 166, 16, -8), (-190, 140, 14, -8), (-50, 174, 15, -8), (-8, 181, 14, -8), (30, 183, 14, -8), (70, 172, 14, -8), (99, 150, 13, -8), (60, 196, 11, -8)]
EAST = [(150, 20, 18, -4), (185, 0, 16, -4), (180, 45, 17, -4), (150, 60, 13, -4), (206, 25, 12, -4), (140, 95, 13, -4), (184, 85, 11, -4)]
def stems(name, rows, seed):
    r = np.random.default_rng(seed)
    for x, z, w, y1 in rows:
        cx, cz = local(x, z); y0 = float(bowl(A(cx, cz))) - 1; n = 9; H = y1 + 2.5 - y0; a = np.arange(n) / n * TAU + r.uniform(0, 1); wob = r.uniform(.84, 1.2, n); P = []; W = []
        for u, k in ((0, 1.7), (.16, 1.08), (.55, .74), (1.0, 1.0)): q = w * k * (1 + (wob - 1) * (1.3 - .5 * u)) * r.uniform(.94, 1.06, n); P.append(np.stack([cx + np.cos(a) * q, np.full(n, y0 + H * u) + r.uniform(-1, 1, n) * (0 < u < 1), cz + np.sin(a) * q], 1)); W.append(np.full(n, u))
        P = np.concatenate(P); W = np.concatenate(W)[:, None]; F = []
        for g in range(3):
            for i in range(n): p, q = g * n + i, g * n + (i + 1) % n; F += [(p, p + n, q + n), (p, q + n, q)]
        F = np.array(F); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = P[F].mean(1) - [cx, 0, cz]; out[:, 1] = 0; b = (f * out).sum(1) < 0; F[b] = F[b][:, ::-1]; f[b] *= -1; N = np.zeros_like(P); [np.add.at(N, F[:, k], f) for k in range(3)]; n1 = noise(P, .16, 31)[:, None]
        c = mix(hexc('#8A7E78'), hexc('#B9A88E'), sm(-.6, .8, n1)) * mix(1.0, .62, W); c = mix(c, mix(MOSS, LIME, .3 + .4 * sm(-.5, .8, n1)), sm(.42, .0, W + .22 * n1) * .85); put(name, 'shell', P, unit(N), c, F, tile=26, scale=WIDE)
def bodies():
    """the head, a paw, an arm and the tail of turtle.py with fewer triangles, under names of our own"""
    many = {11200: 3000, 1500: 230, 2300: 470, 700: 130}; thin = T.thin; T.thin = lambda P, F, n: thin(P, F, many.get(n, 300)); T.head(); T.arm(); T.paw(); T.thin = lambda P, F, n: thin(P, F, 120 if n == 700 else 300); T.tail(); T.thin = thin
    P, N, U, C, F = T.OUT['lt_head']['eye']; keep = np.arange(len(P)).reshape(2, 17, 19)[:, [0, 2, 4, 5, 7, 8, 9, 12]][:, :, ::2]; a, b, c, d = keep[:, :-1, :-1], keep[:, 1:, :-1], keep[:, 1:, 1:], keep[:, :-1, 1:]; G = np.concatenate([np.stack(q, -1).reshape(-1, 3) for q in ((a, b, c), (a, c, d))]); w = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); f = (w * N[G].sum(1)).sum(1) < 0; G[f] = G[f][:, ::-1]; T.OUT['lt_head']['eye'] = [P, N, U, C, G]      # the eyes: only the front, in rounder steps
    for k in ('head', 'lid', 'arm', 'paw', 'tail_a', 'tail_b'): T.OUT['hs_' + k] = T.OUT.pop('lt_' + k)
if __name__ == '__main__':
    dst = [a for a in sys.argv[1:] if not a.startswith('--')][0]; plates(); rim(); stems('hs_shell', STEMS, 9); stems('hs_west', WEST, 12); stems('hs_south', SOUTH, 14); stems('hs_east', EAST, 13); print('shell', sum(len(v[4]) for v in T.OUT['hs_shell'].values())); bodies(); write(dst)
