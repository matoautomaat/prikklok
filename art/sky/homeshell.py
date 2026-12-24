"""WOLKENTUIN, the home world: the great lion turtle that carries all the isles at once. Its shell is a wide bowl of great plates deep under the
isles, with a high rim round it and rocky stems up to the isles; its head, paws and tail are the living body of
lion.py (lionturtle.pack), hung on it by echo/homeshell.js.

    python homeshell.py <out.pack>
Its plates wear the paint of the great shell (scute.webp, carapace.py): each has one whole rim plate of it, so the rings of growth lie round its middle.
Written at 1/8 of its size, like turtle.pack, the shell at 1/16 (WIDE: the pack can step no further than 32 m). x is the way to the head, y up, z to the side. The numbers under PLACE are the same as in homeshell.js.
"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import turtle as T, carapace as K
from turtle import A, PI, TAU, unit, sm, mix, noise, write
# PLACE: the middle in the world, the way it looks, half the length and half the width of the shell, how square its oval is
MID, YAW, HL, HW, POW = (20.0, -8.0), -PI / 2 + .1, 182.0, 152.0, 2.7
PLATES, RIM, WIDE = 66, 32, 16.0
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
def lay(X, N, U, C, F):
    q = T.OUT.setdefault('hs_shell', {}).get('shell'); T.SC['hs_shell'] = WIDE; new = [X / WIDE, N, U, np.clip(C, 0, 1), F]; T.OUT['hs_shell']['shell'] = new if q is None else [np.r_[q[i], new[i]] for i in range(4)] + [np.r_[q[4], new[4] + len(q[0])]]
def plates():
    r = np.random.default_rng(5); S, C = cells(); X, N, O, F, U = [], [], [], [], []
    for no, (s, q) in enumerate(zip(S, C)):
        l = np.linalg.norm(q - np.roll(q, 1, 0), axis=1); q = q[l > 1.2]; e = []
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]; n = max(1, round(np.linalg.norm(b - a) / 17)); e += [a + (b - a) * j / n for j in range(n)]
        e = np.array(e); m = len(e); R = np.linalg.norm(e - s, axis=1)[:, None]; way = (e - s) / R; tone = r.uniform(-1, 1); rings = []
        for inn, up, w in ((-1.2, -3.0, .2), (1.6, -.2, .82), (5.0, 1.0, 1.06), (.46, 1.5, .78)):
            p = s + way * (R - inn if inn < 0 or inn > 1 else R * (1 - inn)); y = bowl(p) + up; rings.append((np.stack([p[:, 0], y, p[:, 1]], 1), w))
        top = np.array([[s[0], bowl(s) + 3.0, s[1]]]); P = np.concatenate([p for p, _ in rings] + [top]); w = np.concatenate([np.full(m, k) for _, k in rings] + [[1.02]])[:, None]; t = []
        for g in range(3):
            for i in range(m): a, b = g * m + i, g * m + (i + 1) % m; t += [(a, a + m, b + m), (a, b + m, b)]
        t += [(3 * m + i, 4 * m, 3 * m + (i + 1) % m) for i in range(m)]; t = np.array(t); f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t[f[:, 1] < 0] = t[f[:, 1] < 0][:, ::-1]; f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); n = np.zeros_like(P); [np.add.at(n, t[:, k], f) for k in range(3)]
        n1, n2 = noise(P, .10, 21)[:, None], noise(P, .022, 22)[:, None]; c = mix(A(.42, .40, .38), A(1, .98, .94) * (.90 + .08 * tone), np.clip(w, 0, 1) ** 1.5) * (1 + .05 * n1); c = mix(c, A(.80, .84, .84), sm(-.2, .7, n2) * .5)
        moss = sm(.30, .9, .5 * n1 + .55 * n2 + .85 * (w < .5)); c = mix(c, A(.62, .72, .42), moss * .62); d = P[:, [0, 2]] - s; turn = tone * 2; d = d @ A(math.cos(turn), math.sin(turn), -math.sin(turn), math.cos(turn)).reshape(2, 2); far = np.concatenate([np.full(m, 1.0)] + [np.clip(np.linalg.norm(rings[g][0][:, [0, 2]] - s, axis=1) / (R[:, 0] + .1), 0, 1) for g in (1, 2, 3)] + [[0]]); d = d / np.maximum(np.abs(d).max(1, keepdims=True), 1e-6) * far[:, None]
        o = sum(len(x) for x in X); X.append(P); N.append(unit(n)); O.append(c); F.append(t + o); U.append(K.tile(no * 5 + 2, d[:, 0], d[:, 1]))
    lay(np.concatenate(X), np.concatenate(N), np.concatenate(U), np.concatenate(O), np.concatenate(F))
def rim():
    """the edge: great upright plates that bend outward, each with a keel, and the under side as far as somebody can see it"""
    prof = A((-10, -5, 0), (-3, 2.2, .7), (1.5, 6.0, 1), (7, 5.8, 1), (12.5, 1.0, 1), (14, -7, .7), (6, -17, .1)).reshape(-1, 3); r = np.random.default_rng(7)
    u = np.concatenate([(np.arange(RIM)[:, None] + A(.0, .12, .5, .88)).ravel(), [RIM]]) / RIM; t0 = np.linspace(0, TAU, 1441); e0 = oval(t0, .97); s0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e0, axis=0), axis=1))]; t = np.interp(u, s0 / s0[-1], t0); e = oval(t, .97); g = np.stack([np.interp(u + .002, s0 / s0[-1], e0[:, 0], period=1) - np.interp(u - .002, s0 / s0[-1], e0[:, 0], period=1), np.interp(u + .002, s0 / s0[-1], e0[:, 1], period=1) - np.interp(u - .002, s0 / s0[-1], e0[:, 1], period=1)], 1); g = unit(g); nn = np.stack([g[:, 1], -g[:, 0]], 1); nn *= np.sign((nn * e).sum(1, keepdims=True))
    x = u * RIM - np.floor(u * RIM + 1e-9); w = np.floor(u * RIM + 1e-9).astype(int) % RIM; cush = np.where(x < .02, 0, np.where((x < .15) | (x > .85), .8, 1.0)); hi = r.uniform(.78, 1.25, RIM)[w]; y0 = bowl(e); P = []
    for d, y, k in prof: P.append(np.stack([e[:, 0] + nn[:, 0] * (d + 2.4 * k * cush), y0 + (y * hi if y > 0 else y) - 1.6 * k * (1 - cush) + 1.2 * k * cush, e[:, 1] + nn[:, 1] * (d + 2.4 * k * cush)], 1))
    P = np.array(P); m, n = P.shape[:2]; X = P.reshape(-1, 3); I = np.arange(m * n).reshape(m, n); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); f = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); k0 = 2 * (n - 1); turned = f[k0:k0 + n - 1, 1].sum() < 0; F, f = (F[:, ::-1], -f) if turned else (F, f); N = np.zeros_like(X); [np.add.at(N, F[:, k], f) for k in range(3)]; N = N.reshape(m, n, 3); N[:, 0] += N[:, -1]; N[:, -1] = N[:, 0]; N = unit(N.reshape(-1, 3))
    n1, n2 = noise(X, .10, 21)[:, None], noise(X, .03, 23)[:, None]; pc = r.uniform(-1, 1, (RIM, 1))[np.tile(w, m)]; k = np.tile(cush, m)[:, None]; row = np.repeat(np.arange(m), n)[:, None]; c = mix(A(.62, .60, .57), A(1, .98, .94), k) * (.92 + .07 * pc + .05 * n1) * mix(.8, 1.06, sm(0, 3, row)); c = np.where(row >= 5, c * .62, c)
    moss = sm(.7, 1.15, N[:, 1:2] * .75 + .5 * n2 + .25 * n1 + .35 * (1 - k)); c = mix(c, A(.62, .72, .42), moss * .7 * (row < 4)); i = F.reshape(-1); pl = np.clip(np.floor(np.tile(u, m)[F].mean(1) * RIM), 0, RIM - 1); pl = np.repeat(pl, 3); y = np.array([-1, -.8, -.35, .1, .6, .97, 1.])[row[i, 0]]; uv = np.zeros((len(i), 2))
    for g in range(RIM): q = pl == g; uv[q] = K.tile(g * 3 + 1, (np.tile(u, m)[i][q] * RIM - g) * 2 - 1, y[q])
    lay(X[i], N[i], uv, c[i], np.arange(len(i)).reshape(-1, 3))
# the stems: under which isle (x, z in the world), how wide its foot is and how low that hangs
STEMS = [(2, 2, 17, -7), (26, 16, 8, -6), (-27, 16, 8, -6), (-67, -3, 11, -8), (-61, 11, 7, -8), (-5, -62, 9, -6), (10, -60, 7, -6), (-8, -80, 8, -.5), (57, -20, 8, -3), (60, 28, 10, -5), (74, 36, 6, -1), (98, -100, 7, -17), (-40, 91, 9, -8), (-19, 91, 9, -8), (2, 91, 9, -8)]
def stems():
    r = np.random.default_rng(9)
    for x, z, w, y1 in STEMS:
        cx, cz = local(x, z); y0 = float(bowl(A(cx, cz))) - 1; n = 9; H = y1 + 2.5 - y0; a = np.arange(n) / n * TAU + r.uniform(0, 1); wob = r.uniform(.84, 1.2, n); P = []; W = []; kind = int(r.integers(0, 2))
        for u, k in ((0, 1.7), (.16, 1.08), (.55, .74), (1.0, 1.0)): q = w * k * (1 + (wob - 1) * (1.3 - .5 * u)) * r.uniform(.94, 1.06, n); P.append(np.stack([cx + np.cos(a) * q, np.full(n, y0 + H * u) + r.uniform(-1, 1, n) * (0 < u < 1), cz + np.sin(a) * q], 1)); W.append(np.full(n, u))
        P = np.concatenate(P); W = np.concatenate(W)[:, None]; F = []
        for g in range(3):
            for i in range(n): p, q = g * n + i, g * n + (i + 1) % n; F += [(p, p + n, q + n), (p, q + n, q)]
        F = np.array(F); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = P[F].mean(1) - [cx, 0, cz]; out[:, 1] = 0; b = (f * out).sum(1) < 0; F[b] = F[b][:, ::-1]; f[b] *= -1; N = np.zeros_like(P); [np.add.at(N, F[:, k], f) for k in range(3)]; n1 = noise(P, .16, 31)[:, None]
        c = A(.92, .90, .88) * mix(.8, 1.0, sm(-.6, .8, n1)) * mix(1.0, .72, W); c = mix(c, A(.60, .72, .40), sm(.42, .0, W + .22 * n1) * .8); v0, vh = K.PATCH; uv = np.stack([(kind + .06 + .88 * np.abs(2 * np.tile(np.arange(n) / n + .028, 4) - 1)) / 4, v0 + vh * (.06 + .88 * W[:, 0])], 1); lay(P, unit(N), uv, c, F)
if __name__ == '__main__':
    dst = [a for a in sys.argv[1:] if not a.startswith('--')][0]; plates(); rim(); stems(); print('shell', sum(len(v[4]) for v in T.OUT['hs_shell'].values())); write(dst)
