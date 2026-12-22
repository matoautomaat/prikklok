"""WOK WARS: the mountain asset pack (trees, bamboo, grass, rocks, the near peaks and the pagoda on the summit).

  python art/wok/mountain.py pack SRC            web/wok/assets/mountain.pack
  python art/wok/mountain.py atlas SRC           only the picture for wood, stone and roofs, to look at (SRC/build.jpg)

SRC is the folder with the CC0 photos and scans that art/wok/nature.py fetches; run
"nature.py leaves SRC" first, because the picture of the leaves goes into the pack.
Rocks are photo scans with few triangles left; everything else is made here.

Three materials: leaf (cards with a clear background, picture 1), build (picture 2)
and stone (no picture: nature.js lays the ground of the zone over it, so the same
rock gets moss, red leaves or snow). The colour on the points is light and shade.
Shapes are written in game space: Y up, 1 unit = 1 m, fronts face +Z, origin on the ground.
"""
import gzip, io, json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nature import blur, flat, get, api, img, level, load, lum, mix, noise, sat, sstep, tint
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../web/wok/assets/mountain.pack')
TAU = math.tau; V3 = lambda *a: np.array(a, float); unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)

# =====================================================================
#  THE PICTURE FOR WOOD, STONE AND ROOFS (1024 x 1024)
# =====================================================================
# where everything is, in pixels: x0, y0, x1, y1. The four on the left go round from top to bottom.
AT = dict(pinebark=(2, 0, 110, 1024), maplebark=(114, 0, 206, 1024), plumbark=(210, 0, 302, 1024), culm=(306, 0, 350, 1024),
          roof=(354, 2, 670, 318), wall=(682, 2, 1014, 334), door=(354, 330, 670, 646), blocks=(682, 346, 1014, 598), rail=(354, 658, 670, 718), beam=(354, 730, 670, 790), brackets=(354, 802, 670, 878), steps=(354, 890, 670, 1014),
          post=(682, 610, 742, 1014), rafters=(754, 610, 1014, 738), gold=(754, 750, 878, 874), lantern=(890, 750, 1014, 874), light=(754, 886, 810, 942), ridge=(822, 886, 1014, 942), floor=(754, 954, 1014, 1014))
def uv(name, u, v): x0, y0, x1, y1 = AT[name]; return np.stack([(x0 + (x1 - x0) * np.asarray(u, float)) / 1024, (y0 + (y1 - y0) * np.asarray(v, float)) / 1024], -1)
def atlas(S):
    Z = 2; A = np.full((1024 * Z, 1024 * Z, 3), .35, np.float32); H = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32); big = noise(2048, 3, 6, 400, 1.0); grime = noise(2048, 4, 3, 60, 1.3)
    def paste(name, a): x0, y0, x1, y1 = (v * Z for v in AT[name]); m = 2 * Z; y0b, y1b = (y0, y1) if y1 - y0 > 2000 else (max(0, y0 - m), min(2048, y1 + m)); im = img(a).resize((x1 - x0, y1 - y0), Image.LANCZOS); p = np.asarray(im, np.float32) / 255; x0b, x1b = max(0, x0 - m), min(2048, x1 + m); A[y0b:y1b, x0b:x1b] = np.pad(p, ((y0 - y0b, y1b - y1), (x0 - x0b, x1b - x1), (0, 0)), 'edge')
    ph = lambda t, n=1024: load(f'{S}/tx/{t}_Diffuse.jpg', n) * (.35 + .65 * load(f'{S}/tx/{t}_AO.jpg', n, 'L'))[..., None]
    # bark: a strip of the photo, darker to the sides so a thin trunk looks round
    for n, t, c, k, x in (('pinebark', 'chinese_cedar_bark', '#7d6552', .35, 100), ('maplebark', 'trident_maple_bark', '#8a7460', .3, 300), ('plumbark', 'sakura_bark', '#6b5148', .35, 200)):
        w = (AT[n][2] - AT[n][0]) * 3; a = tint(np.concatenate([ph(t)] * 1), c, k)[:, x:x + w]; a = level(a, .40, 1.05); paste(n, a)
    h = 2048; y = np.arange(h) / 512 % 1; x = np.linspace(-1, 1, 88); c = mix(np.array(np.broadcast_to(H('#5d7d36'), (h, 88, 3))), np.broadcast_to(H('#8c9b4a'), (h, 88, 3)), (np.clip(y * 1.2, 0, 1)[:, None] * np.ones(88))); g = (1 + .16 * (big[:h, :88] - .5) + .10 * (np.repeat(big[5:6, :88], h, 0) - .5)); ring = np.exp(-((y - .06) / .010) ** 2)[:, None]; pale = np.exp(-((y - .10) / .035) ** 2)[:, None] * (y > .06)[:, None]; c = c * g[..., None] * (1 - .55 * ring)[..., None]; c = c + (H('#e4e6cf') - c) * (.55 * pale)[..., None]; paste('culm', c)
    # glazed tiles: round covers over flat pans, each row overlapping the next
    n = 632; Y, X = np.mgrid[0:n, 0:n] / n; k = 14; u = X * k % 1; row = Y * 11; r = row % 1; cov = u < .52; q = np.where(cov, (u / .52 - .5) * 2, ((u - .52) / .48 - .5) * 2); R = np.random.default_rng(1); jit = R.uniform(.72, 1.14, (12, 32))[np.minimum(row.astype(int), 11), np.minimum((X * k * 2).astype(int), 31)]
    sh = np.where(cov, np.sqrt(np.clip(1 - q ** 2, 0, 1)) * .9 + .22, .30 + .25 * q ** 2); lip = np.where(r > .90, 1.35, 1) * np.where(r < .07, .45, 1); gl = np.where(cov, np.exp(-((q + .30) / .20) ** 2), 0) * (.4 + .6 * r); c = mix(np.broadcast_to(H('#154c3f'), (n, n, 3)), np.broadcast_to(H('#357f63'), (n, n, 3)), jit - .5 + .4 * (big[:n, :n] - .5)) * (sh * lip * jit)[..., None] + gl[..., None] * H('#d8f4e0') * .42; w = sstep(.60, .80, grime[:n, 700:700 + n] + .22 * (big[:n, 700:700 + n] - .5)) * .55; c = mix(c, tint(c, '#7d7a55', .85) * 1.1, w); c[int(n * .955):] = mix(c[int(n * .955):], np.broadcast_to(H('#d9a63c'), c[int(n * .955):].shape), np.where(cov, .8, .25)[int(n * .955):]); paste('roof', np.clip(c, 0, 1))
    wood = lambda h, w, c, s=0, wear=.5: _wood(big, grime, h, w, H(c), s, wear)
    d = lambda a: (lambda im: (im, ImageDraw.Draw(im)))(img(a))
    def bevel(a, x0, y0, x1, y1, t=6, k=.35, inn=True): s = 1 if inn else -1; a[y0:y0 + t, x0:x1] *= 1 - k * s; a[y0:y1, x0:x0 + t] *= 1 - k * .6 * s; a[y1 - t:y1, x0:x1] *= 1 + k * s; a[y0:y1, x1 - t:x1] *= 1 + k * .5 * s
    def lattice(h, w, p=26, bar=6, glow=1.):
        """A window: warm paper behind crossed bars."""
        Y, X = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(X, w - X) / w, np.minimum(Y, h - Y) / h); pap = mix(np.broadcast_to(H('#c9772c'), (h, w, 3)), np.broadcast_to(H('#ffdf98'), (h, w, 3)), np.clip(e * 3.2 + .1, 0, 1)) * glow; a = (X % p < bar) | (Y % p < bar); b = ((X + Y) % (p * 2) < bar) | ((X - Y) % (p * 2) < bar); m = a & ~((X // p % 2 == 1) & (Y // p % 2 == 1)) | b & (Y > h * .3) & (Y < h * .7); sd = np.roll(np.roll(m, 3, 0), 3, 1) & ~m; pap[sd] *= .55; pap[m] = H('#6b1f18') * (1 + .3 * (big[:h, :w][m][:, None] - .5)); return pap
    def panel(h, w, door):
        a = wood(h, w, '#8e2a20', 1); gold = H('#c79436'); m = 26; n = 2 if door else 4; pw = (w - m * 2) // n
        a[:int(h * .13)] = wood(int(h * .13), w, '#7a231b', 5); bevel(a, 0, 0, w, int(h * .13), 8, .3, False)
        for i in range(n):
            x0 = m + i * pw + 8; x1 = m + (i + 1) * pw - 8; ya, yb = int(h * .16), int(h * (.97 if door else .66)); q = lattice(yb - ya - 24, x1 - x0 - 24) if not door else wood(yb - ya - 24, x1 - x0 - 24, '#a32c20', 9 + i); a[ya + 12:yb - 12, x0 + 12:x1 - 12] = q; bevel(a, x0, ya, x1, yb, 6, .35, False); bevel(a, x0 + 8, ya + 8, x1 - 8, yb - 8, 5, .5)
            if door:
                for r in range(7):
                    for s in range(5): cx, cy = x0 + 40 + s * (x1 - x0 - 80) // 4, ya + 60 + r * (yb - ya - 120) // 6; Y, X = np.mgrid[-13:14, -13:14]; D = np.hypot(X, Y); t = D < 13; a[cy - 13:cy + 14, cx - 13:cx + 14][t] = (gold * (1.15 - .06 * (X + Y))[..., None].clip(.4, 1.5))[t]
                cx, cy = (x1 - 34 if i == 0 else x0 + 34), (ya + yb) // 2; Y, X = np.mgrid[-26:27, -26:27]; D = np.hypot(X, Y); t = (D < 26) & (D > 17); a[cy - 26:cy + 27, cx - 26:cx + 27][t] = gold * .9
            else:
                yc, yd = int(h * .70), int(h * .95); a[yc:yd, x0:x1] = wood(yd - yc, x1 - x0, '#9c3022', 12 + i); bevel(a, x0, yc, x1, yd, 6, .4); a[yc + 16:yc + 21, x0 + 16:x1 - 16] = a[yd - 21:yd - 16, x0 + 16:x1 - 16] = gold * .8; a[yc + 16:yd - 16, x0 + 16:x0 + 21] = a[yc + 16:yd - 16, x1 - 21:x1 - 16] = gold * .8
        return a
    paste('wall', panel(664, 664, False)); paste('door', panel(632, 632, True))
    st = lambda s: tint(level(flat(ph('japanese_stone_wall'), 60, .6), .50, .95), s, .55); q = st('#b5ab98'); paste('blocks', q[60:60 + 740, :1000]); c = level(tint(ph('mossy_rock'), '#a7a596', .45), .47, .9); paste('lantern', c[200:700, 200:700]); paste('floor', q[300:420, 100:620] * 1.05)
    # stairs: light edges, dark risers
    h, w = 248, 632; c = np.array(Image.fromarray((q * 255).clip(0, 255).astype(np.uint8)).resize((w, w)), np.float32)[:h] / 255; Y = np.arange(h) / h * 6 % 1; c *= np.where(Y < .10, 1.3, np.where(Y < .5, 1.06, .70 + .15 * Y))[:, None, None]; paste('steps', c)
    # railing: turned posts and a pattern between two beams
    h, w = 120, 632; a = np.broadcast_to(H('#2a100c'), (h, w, 3)).copy(); X = np.arange(w); Y = np.arange(h)[:, None]; m = (X % 79 < 14)[None] | (Y < 20) | (Y > 100) | ((Y > 56) & (Y < 64)) | ((np.abs((X % 79) - 46)[None] + np.abs(Y - 40)) < 16) | ((X % 26 < 7)[None] & (Y > 60)); a[np.broadcast_to(m, (h, w))] = wood(h, w, '#a8301f', 3)[np.broadcast_to(m, (h, w))]; a[:5] = a[96:100] = H('#d8a640'); a[20:26] *= .5; paste('rail', a)
    # painted beam: blue and green fields with white and gold lines
    a = np.broadcast_to(H('#1f6d5b'), (h, w, 3)).copy(); u = (X % 158) / 158; e = np.abs(u - .5)[None] * 158 + np.abs(Y - 60) * .55; a[np.broadcast_to(e < 62, (h, w))] = H('#e9dfc2'); a[np.broadcast_to(e < 58, (h, w))] = H('#24508c'); a[np.broadcast_to(e < 40, (h, w))] = H('#d6a23a'); a[np.broadcast_to(e < 35, (h, w))] = H('#8f2a22'); D = np.hypot((u - .5)[None] * 158, Y - 60); a[np.broadcast_to(D < 20, (h, w))] = H('#e0b04a'); a[np.broadcast_to(D < 12, (h, w))] = H('#24508c'); a[:8] = a[-8:] = H('#c99a3a'); a *= (.80 + .4 * (big[:h, :w] - .5) + .15 * grime[:h, :w])[..., None]; paste('beam', a)
    # brackets under the roof: rows of small arms with deep shade between them
    h = 152; a = np.broadcast_to(H('#17211d'), (h, w, 3)).copy(); im, D = d(a)
    for i in range(8):
        cx = 40 + i * 79
        for j, (ww, y) in enumerate(((9, 128), (17, 96), (26, 62), (34, 28))):
            col = ('#2d7f6b', '#2f5f9e')[(i + j) % 2]; D.rectangle((cx - ww, y - 13, cx + ww, y + 9), fill=col); D.line((cx - ww, y - 13, cx + ww, y - 13), fill='#e2d6b0', width=3)
            for s in (-1, 0, 1): D.rectangle((cx + s * (ww - 6) - 6, y - 24, cx + s * (ww - 6) + 6, y - 13), fill='#c9862f' if j % 2 else '#a63a28')
    D.rectangle((0, 0, w, 7), fill='#c99a3a'); a = np.asarray(im, np.float32) / 255 * np.linspace(.75, 1.05, h)[:, None, None]; paste('brackets', a)
    a = wood(808, 120, '#9c2b1f', 7, .9); paste('post', a)
    h, w = 256, 520; a = wood(h, w, '#5a2a1c', 4); X = np.arange(w); a *= np.where(X % 40 < 20, 1.15, .42)[None, :, None]; a[:26] = H('#c99a3a') * .9; paste('rafters', a)
    Y, X = np.mgrid[0:248, 0:248] / 248; g = .62 + .5 * np.exp(-((Y - .35) / .16) ** 2) + .15 * (big[:248, :248] - .5); paste('gold', H('#d8a038') * g[..., None] * 1.05); g = np.exp(-(((X[:112, :112] * 248 - 56) / 56) ** 2 + ((Y[:112, :112] * 248 - 56) / 56) ** 2) * .8); paste('light', mix(np.broadcast_to(H('#e08a34'), (112, 112, 3)), np.broadcast_to(H('#fff0c0'), (112, 112, 3)), g))
    Y, X = np.mgrid[0:112, 0:384]; g = (.45 + .75 * np.sqrt(np.clip(1 - ((Y - 56) / 60) ** 2, 0, 1))) * np.where(X % 32 < 5, .55, 1) + .35 * np.exp(-((Y - 34) / 9) ** 2); paste('ridge', H('#2b6b53') * g[..., None])
    o = img(A).resize((1024, 1024), Image.LANCZOS); o.save(os.path.join(S, 'build.jpg'), quality=92); o.save(os.path.join(S, 'build.webp'), 'WEBP', quality=82, method=6); print('build.webp', os.path.getsize(os.path.join(S, 'build.webp')) // 1000, 'kB')
def _wood(big, grime, h, w, c, s, wear):
    """Old lacquer: grain upright, rubbed off here and there."""
    y0, x0 = 37 * s % 900, 211 * s % 1300; b = big[y0:y0 + h, x0:x0 + w]; g = np.asarray(Image.fromarray(big[y0:y0 + max(2, h // 24), x0:x0 + w]).resize((w, h), Image.BICUBIC)); d = grime[y0:y0 + h, x0:x0 + w]; a = np.broadcast_to(c, (h, w, 3)) * (.72 + .55 * g + .25 * (b - .5))[..., None]; m = sstep(.62, .72, g * .5 + b * .3 + d * .28) * wear; return mix(a, np.broadcast_to(np.array([.42, .30, .22], np.float32), (h, w, 3)) * (.6 + .8 * g)[..., None], m).astype(np.float32)

# =====================================================================
#  MESHES
# =====================================================================
class Item:
    def __init__(s): s.m = {}
    def raw(s, mat, P, N, T, C, F):
        q = s.m.setdefault(mat, [[], [], [], [], [], 0]); P = np.asarray(P, float).reshape(-1, 3); n = len(P); C = np.broadcast_to(np.asarray(C, float), (n,)) if np.ndim(C) < 2 else C; F = np.asarray(F, int).reshape(-1, 3)
        q[0].append(P); q[1].append(unit(np.asarray(N, float).reshape(-1, 3))); q[2].append(np.asarray(T, float).reshape(-1, 2)); q[3].append(np.asarray(C)); q[4].append(F + q[5]); q[5] += n
    def sheet(s, P, T, mat='build', C=1., out=None, flip=False, hard=False):
        """A net of points (rows, columns). out: a point the outside looks away from."""
        P = np.asarray(P, float); T = np.asarray(T, float); r, c = P.shape[:2]
        if hard:
            for i in range(r - 1):
                for j in range(c - 1): s.sheet(P[i:i + 2, j:j + 2], T[i:i + 2, j:j + 2], mat, C, out, flip)
            return
        i = np.arange(r * c).reshape(r, c); F = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 3)]); Q = P.reshape(-1, 3)
        fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-9; F, fn = F[ok], fn[ok]
        if out is not None: flip = ((Q[F].mean(1) - np.asarray(out, float)) * fn).sum() < 0
        if flip: F, fn = F[:, ::-1], -fn
        N = np.zeros_like(Q); [np.add.at(N, F[:, k], fn) for k in range(3)]
        if np.allclose(P[:, 0], P[:, -1]): N = N.reshape(r, c, 3); N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]; N = N.reshape(-1, 3)
        s.raw(mat, Q, N, T.reshape(-1, 2), C, F)
    def tube(s, path, rad, n, name, rep=3., dark=(1, 1), u=(0, 1)):
        """A round thing along a path; the picture goes round once and repeats every rep metres."""
        p = np.asarray(path, float); rad = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(rad)), rad); d = unit(np.gradient(p, axis=0)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); a = np.arange(n + 1) / n * TAU; X = unit(np.cross(d, V3(.02, .1, 1) if abs(d[0][1]) > .5 else V3(0, 1, 0))); Y = np.cross(d, X)
        P = p[:, None] + (X[:, None] * np.cos(a)[:, None] + Y[:, None] * np.sin(a)[:, None]) * rad[:, None, None]; tall = AT[name][3] - AT[name][1] > 1000; U, V = np.meshgrid(u[0] + (u[1] - u[0]) * (np.arange(n + 1) / n), L / rep if tall else np.clip(L / max(L[-1], 1e-6), 0, 1)); c = np.linspace(*dark, len(p))[:, None] * np.ones(n + 1); s.sheet(P, uv(name, U, V), 'build', c.ravel(), flip=False); q = s.m['build']; m = (q[1][-1] * (q[0][-1] - np.repeat(p, n + 1, 0))).sum()
        if m < 0: q[1][-1] *= -1; q[4][-1] = q[4][-1][:, ::-1]
    def card(s, c, right, up, w, h, cell, N, C, fold=0., foot=False):
        """A picture of leaves: c is its middle, or its foot. fold: bent along the middle like a roof."""
        c, r, t = np.asarray(c, float), unit(right) * w / 2, unit(up) * h; n = unit(np.cross(r, t)); b = c if foot else c - t / 2; g = lambda x, y: (cell % 4 / 4 + (.006 + .238 * x), cell // 4 / 4 + (.006 + .238 * (1 - y)))
        if fold: P = [[b - r - n * fold * w, b, b + r - n * fold * w], [b + t - r - n * fold * w, b + t, b + t + r - n * fold * w]]; T = [[g(0, 0), g(.5, 0), g(1, 0)], [g(0, 1), g(.5, 1), g(1, 1)]]; F = [(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)]
        else: P = [[b - r, b + r], [b + t - r, b + t + r]]; T = [[g(0, 0), g(1, 0)], [g(0, 1), g(1, 1)]]; F = [(0, 1, 3), (0, 3, 2)]
        P = np.asarray(P).reshape(-1, 3); s.raw('leaf', P, N(P) if callable(N) else np.tile(N, (len(P), 1)), T, C(P) if callable(C) else C, F)
    def tris(s): return sum(len(np.concatenate(q[4])) for q in s.m.values())
    def shade(s, mats=('build', 'stone'), reach=4., rays=28, k=.85, low=.25):
        """How much of the sky every point sees, painted on it."""
        from mathutils.bvhtree import BVHTree
        P, F, o = [], [], 0
        for m in mats:
            if m in s.m: q = s.m[m]; p = np.concatenate(q[0]); P.append(p); F.append(np.concatenate(q[4]) + o); o += len(p)
        if not P: return
        t = BVHTree.FromPolygons(np.concatenate(P).tolist(), np.concatenate(F).tolist()); g = (np.arange(rays) + .5) / rays; ph = np.pi * (1 + 5 ** .5) * np.arange(rays); D = np.stack([np.sqrt(g) * np.cos(ph), np.sqrt(1 - g), np.sqrt(g) * np.sin(ph)], 1)
        for m in mats:
            if m not in s.m: continue
            q = s.m[m]; p, n = np.concatenate(q[0]), np.concatenate(q[1]); a = np.where(np.abs(n[:, :1]) > .8, V3(0, 1, 0), V3(1, 0, 0)); x = unit(np.cross(n, a)); z = np.cross(n, x); r = np.zeros(len(p))
            for d in D: w = x * d[0] + n * d[1] + z * d[2]; r += [t.ray_cast(p[i] + n[i] * .03, w[i], reach)[0] is not None for i in range(len(p))]
            q[3] = [np.concatenate(q[3]) * np.maximum(low, 1 - k * r / rays)]
ITEMS = {}
def item(name, lo=True):
    def f(fn): ITEMS[name] = lambda: fn(False); (lo and ITEMS.__setitem__(name + '_lo', lambda: fn(True))); return fn
    return f

# =====================================================================
#  TREES
# =====================================================================
def fib(n, k=0.): i = np.arange(n) + .5; y = 1 - 2 * i / n; a = np.pi * (1 + 5 ** .5) * i + k; r = np.sqrt(1 - y * y); return np.stack([r * np.cos(a), y, r * np.sin(a)], 1)
def crown(g, puffs, cells, ctr, per, size, R, low=-.55, lit=1.12):
    """Balls of leaves: cards that look outwards, shaded as one round crown."""
    ctr = np.asarray(ctr, float); far = max(np.linalg.norm(np.asarray(c) - ctr) + r for c, r in puffs); bot = min(c[1] - r for c, r in puffs); top = max(c[1] + r for c, r in puffs)
    N = lambda P: unit((P - ctr) * [1, 1.15, 1] + [0, .5, 0]); C = lambda P: np.clip(.30 + .52 * np.linalg.norm(P - ctr, axis=1) / far + .42 * (P[:, 1] - bot) / (top - bot), .25, lit)
    for c, r in puffs:
        for d in fib(max(3, round(per * r * r)), R.uniform(0, 6)):
            if d[1] < low: continue
            d = unit(d + R.normal(0, .22, 3)); x = unit(np.cross([R.normal(0, .5), 1, R.normal(0, .5)], d)); u = np.cross(d, x); a = R.uniform(0, 6.28); g.card(np.asarray(c) + d * r * .70 * [1, .85, 1], x * math.cos(a) + u * math.sin(a), u * math.cos(a) - x * math.sin(a), size * R.uniform(.9, 1.15) * (.7 + .3 * r), size * R.uniform(.9, 1.15) * (.7 + .3 * r), cells[R.integers(len(cells))], N, C)
BIG = [((0, 5.25, 0), 1.85), ((-1.85, 4.15, .35), 1.45), ((1.85, 4.25, -.25), 1.50), ((.35, 3.95, 1.65), 1.35), ((-.45, 4.05, -1.70), 1.35), ((1.05, 5.75, .75), 1.1), ((-1.0, 5.55, -.7), 1.1)]
@item('maple')
def maple(lo):
    g, R = Item(), np.random.default_rng(3); t = [(0, -.4, 0), (.05, .5, .02), (-.12, 1.5, .06), (.10, 2.6, 0), (.05, 3.6, 0), (0, 5.0, 0)]; B = [([(-.06, 1.5, .05), (-.75, 2.5, .20), (-1.6, 3.7, .35), (-2.2, 4.5, .4)], (.19, .05)), ([(.0, 1.9, .02), (.8, 2.8, -.12), (1.7, 3.8, -.25), (2.3, 4.7, -.3)], (.18, .05)), ([(.05, 2.2, .05), (.15, 2.9, .75), (.3, 3.6, 1.5)], (.13, .04)), ([(0, 2.4, 0), (-.25, 3.1, -.8), (-.5, 3.9, -1.7)], (.13, .04))]
    g.tube(t[::2] if lo else t, (.52, .30, .25, .16, .05), 4 if lo else 7, 'maplebark', 3.2, (.75, .6))
    for p, r in B[:2] if lo else B: g.tube(p[::3] if lo else p, r, 3 if lo else 5, 'maplebark', 3.2, (.7, .5))
    crown(g, [((0, 5.1, 0), 2.1), ((-1.8, 4.2, .3), 1.7), ((1.8, 4.3, -.2), 1.7)] if lo else BIG, (0, 0, 1), (0, 4.2, 0), 2.6 if lo else 5.2, 2.35 if lo else 1.75, R); return g
@item('blossom')
def blossom(lo):
    g, R = Item(), np.random.default_rng(5); t = [(.15, -.4, 0), (.05, .45, .05), (-.35, 1.25, .10), (-.05, 2.05, 0), (.45, 2.75, -.10), (.75, 3.9, -.25), (.8, 4.9, -.3)]; B = [([(-.30, 1.35, .08), (-.95, 1.95, .10), (-1.25, 2.75, .0), (-1.2, 4.2, .1)], (.22, .15, .10, .04)), ([(.3, 2.5, -.08), (1.05, 2.75, .05), (2.0, 3.4, .25)], (.15, .10, .04)), ([(-1.05, 2.25, .08), (-1.6, 2.65, -.1), (-2.3, 3.4, -.18)], (.13, .09, .03)), ([(-.05, 2.05, .02), (.05, 2.8, .6), (.15, 3.7, 1.1)], (.14, .09, .03))]
    g.tube(t[::2] if lo else t, (.44, .30, .26, .2, .12, .05), 4 if lo else 7, 'plumbark', 2.8, (.8, .6))
    for p, r in B[:1] if lo else B: g.tube(p[::3] if lo else p, r, 3 if lo else 5, 'plumbark', 2.8, (.75, .6))
    P = [((-1.15, 4.40, .10), 1.2), ((.95, 4.85, -.35), 1.35), ((2.05, 3.65, .30), 1.0), ((-2.25, 3.45, -.20), .95), ((.15, 4.0, 1.15), 1.0), ((-.05, 5.45, .10), .85), ((-.1, 4.1, -1.2), .95)]
    crown(g, [((-1.2, 4.3, .2), 1.6), ((1.1, 4.7, -.1), 1.7), ((2.0, 3.6, .3), 1.0), ((-2.1, 3.4, -.2), 1.0)] if lo else P, (2, 3), (0, 3.7, 0), 3.2 if lo else 7.5, 2.1 if lo else 1.55, R, -.45, 1.08); return g
PADS = [(2.55, 2.75, .50, .10), (3.95, 2.45, -.55, .15), (5.35, 2.05, .42, -.20), (6.55, 1.60, -.26, .10), (7.50, 1.10, .14, 0)]        # height, radius, sideways: in layers, like the old pines on a cliff
@item('pine')
def pine(lo):
    g, R = Item(), np.random.default_rng(7); t = [(.15, -.4, 0), (-.12, .85, .04), (-.42, 1.75, .06), (.05, 2.6, .05), (.28, 3.35, .04), (-.05, 4.2, 0), (-.26, 4.95, 0), (.18, 6.35, 0), (.10, 7.7, 0)]; g.tube(t[::2] if lo else t, (.52, .36, .32, .27, .2, .08), 4 if lo else 7, 'pinebark', 3.4, (.8, .6))
    for i, (y, r, dx, dz) in enumerate(PADS):
        n = 5 if lo else 9; c0 = V3(dx, y, dz); N = lambda P, c=c0: unit((P - c) * [1, .5, 1] / r * .8 + [0, 1.0, 0]); C = lambda P, c=c0: np.clip(.38 + .42 * np.hypot(P[:, 0] - c[0], P[:, 2] - c[2]) / r + .55 * np.clip((P[:, 1] - c[1]) / .9, -.2, 1), .28, 1.15)
        if not lo:
            for k in range(3): a = k * 2.1 + i; g.tube([(dx * .3, y - .35, dz * .3), (dx + math.sin(a) * r * .5, y - .02, dz + math.cos(a) * r * .5), (dx + math.sin(a) * r * .82, y + .12, dz + math.cos(a) * r * .82)], (.10, .03), 3, 'pinebark', 3.4, (.6, .5))
        for k in range(n):
            a = k * TAU / n + i * .7 + R.uniform(-.15, .15); d = V3(math.sin(a), 0, math.cos(a)); s = r * (1.10 if lo else .86); g.card(c0 + d * r * .20 - [0, .12, 0], np.cross([0, 1, 0], d), d * .92 + V3(0, .42 + R.uniform(-.08, .12), 0), s * 1.12, s * 1.0, 5, N, C, 0 if lo else .10, True)
        for k in range(2 if lo else 5): a = k * TAU / (2 if lo else 5) + i; d = V3(math.sin(a), 0, math.cos(a)); g.card(c0 + d * r * (.0 if lo else .34) - [0, .10, 0], np.cross([0, 1, 0], d), d * .35 + V3(0, 1, 0), r * (1.5 if lo else .95), r * (.62 if lo else .62), 5, N, C, 0, True)
    return g
@item('pinesnow')
def pinesnow(lo):
    g, R = Item(), np.random.default_rng(9); g.tube([(0, -.4, 0), (.03, 2, 0), (0, 5, 0), (0, 8.3, 0)][:: 3 if lo else 1], (.34, .22, .03), 4 if lo else 6, 'pinebark', 3.4, (.7, .6)); n = 6 if lo else 10
    N = lambda P: unit(P * [1, 0, 1] * .55 + [0, .75, 0]); C = lambda P: np.clip(.50 + .30 * np.hypot(P[:, 0], P[:, 2]) / np.maximum(.4, 2.6 * (1 - P[:, 1] / 9.4)) + .02 * P[:, 1], .4, 1.08)
    for i in range(n):
        t = i / (n - 1); y = .95 + 6.7 * t ** .95; L = 2.95 * (1 - t) ** .85 + .62; k = 5 if lo else (7 if t < .55 else 5)
        for j in range(k): a = j * TAU / k + i * 1.13 + R.uniform(-.14, .14); d = V3(math.sin(a), 0, math.cos(a)); s = L * R.uniform(.9, 1.1); g.card(V3(0, y + .30, 0) + d * .05, np.cross([0, 1, 0], d), d + V3(0, -.34 - .12 * t + R.uniform(-.06, .06), 0), s * (1.05 if lo else .86), s, 6, N, C, 0 if lo else .13, True)
    for a in (0, 1.57): g.card(V3(0, 7.35, 0), V3(math.cos(a), 0, math.sin(a)), V3(0, 1, 0), .95, 1.5, 6, N, 1.05, 0, True)
    return g
STEMS = [(0, .15, 10.6, 25, .8), (.95, -.35, 9.4, 100, 1.1), (-.95, -.25, 9.9, 250, 1.0), (.35, .95, 8.4, 20, 1.2), (-.55, .85, 7.4, 320, 1.3), (.25, -1.05, 8.8, 170, 1.2), (-1.55, .45, 6.6, 285, 1.2), (1.60, .50, 7.2, 70, 1.3)]
@item('bamboostand')
def bamboo(lo):
    g, R = Item(), np.random.default_rng(21); ctr = V3(0, 5.5, 0); N = lambda P: unit((P - ctr) * [1, .35, 1] + [0, .9, 0]); C = lambda P: np.clip(.28 + .044 * P[:, 1] + .08 * np.hypot(P[:, 0], P[:, 2]), .28, .84)
    for i, (x, z, H, az, bow) in enumerate(STEMS[:5] if lo else STEMS):
        ux, uz = math.sin(math.radians(az)), math.cos(math.radians(az)); at = lambda t: V3(x + ux * bow * abs(t) ** 2.6 * 1.5, H * (t - .08 * bow * t ** 5), z + uz * bow * abs(t) ** 2.6 * 1.5); w = .085 + .006 * H
        g.tube([at(t) for t in ((0, 1) if lo else (-.03, .35, .7, 1))], (w, w * .9, w * .25), 3 if lo else 5, 'culm', 3.4, (.62, .95))
        for j in range(2 if lo else 4):
            t = (.62 + .30 * j) if lo else .40 + .60 * (j + .3) / 3.4; a = az * .0174 * (t > .85) + (j * 2.4 + i * 1.3); d = V3(math.sin(a), 0, math.cos(a)); s = (2.9 if lo else 2.15) * R.uniform(.9, 1.15); p = at(min(1, t))
            g.card(p - V3(0, s * .10, 0), np.cross([0, 1, 0], d), d * .75 + V3(0, .62, 0), s, s, 8 + (i + j) % 2, N, C, 0, True)
            if not lo: g.card(p - V3(0, s * .22, 0), d, V3(-d[2] * .5, .8, d[0] * .5), s * .95, s * .95, 9 - (i + j) % 2, N, C, 0, True)
    return g
def plant(name, cell, n, w, h, lean=.18, ring=.12, base=.42, lo=False):
    def f(_):
        g = Item(); N = lambda P: unit(P * [.5, 0, .5] + [0, 1, 0]); C = lambda P: np.clip(base + (1.05 - base) * P[:, 1] / h, base, 1.08)
        for k in range(n): a = k * math.pi / n + .3; d = V3(math.sin(a), 0, math.cos(a)); s = -1 if k % 2 else 1; g.card(d * ring * s - V3(0, .05, 0), np.cross([0, 1, 0], d), d * lean * s + V3(0, 1, 0), w, h, cell if np.ndim(cell) == 0 else cell[k % len(cell)], N, C, 0, True)
        return g
    ITEMS[name] = lambda: f(0)
plant('tuft', 13, 3, 1.35, 1.05); plant('fern', 12, 3, 1.55, 1.0, .35); plant('reed', 15, 3, 1.35, 1.75); plant('riceplant', 14, 3, .95, .72, .1, .3, .5)
@item('bush')
def bush(lo):
    g, R = Item(), np.random.default_rng(31); crown(g, [((0, .55, 0), .95)] if lo else [((0, .55, 0), .85), ((.7, .4, .2), .6), ((-.6, .38, -.25), .62)], (10, 11), (0, .1, 0), 5 if lo else 9, 1.45 if lo else 1.15, R, -.2); return g

# =====================================================================
#  STONE
# =====================================================================
SCANS = {}
def scan(S, name, k, faces):
    """One rock of a photo scan with few triangles left: points, normals and faces, one unit wide, standing on the ground."""
    import bpy
    if name not in SCANS:
        d = f'{S}/mdl/{name}'; f = [x for x in os.listdir(d) if x.endswith('.gltf')][0]; old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(d, f)); SCANS[name] = sorted((o for o in bpy.data.objects if o not in old and o.type == 'MESH'), key=lambda o: o.name)
    o = SCANS[name][k % len(SCANS[name])]; c = o.copy(); c.data = o.data.copy(); c.matrix_world = o.matrix_world.copy(); bpy.context.scene.collection.objects.link(c); m = c.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4; m = c.modifiers.new('d', 'DECIMATE'); n = sum(len(p.vertices) - 2 for p in o.data.polygons); m.ratio = min(1, faces / n); m.use_collapse_triangulate = True
    q = c.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.array([tuple(c.matrix_world @ v.co) for v in q.vertices]); F = np.array([tuple(p.vertices) for p in q.polygons if len(p.vertices) == 3]); bpy.data.objects.remove(c); V = V[:, [0, 2, 1]] * [1, 1, -1]; V -= [(V[:, 0].min() + V[:, 0].max()) / 2, V[:, 1].min(), (V[:, 2].min() + V[:, 2].max()) / 2]; V /= max(np.ptp(V[:, 0]), np.ptp(V[:, 2])); return V, F
def stones(S, g, l, lo):
    for name, k, w, h, at, turn, n in l:
        V, F = scan(S, name, k, n // 4 if lo else n); a = math.radians(turn); V = V * [w, w * h, w]; V = np.stack([V[:, 0] * math.cos(a) + V[:, 2] * math.sin(a), V[:, 1], V[:, 2] * math.cos(a) - V[:, 0] * math.sin(a)], 1) + at; fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], fn) for i in range(3)]; g.raw('stone', V, N, np.zeros((len(V), 2)), 1., F)
def rocks(S):
    A = [('rock_moss_set_01', 0, 3.6, 1.05, (0, -.35, 0), 20, 420), ('rock_moss_set_01', 2, 1.9, 1.0, (1.75, -.25, .9), 100, 180), ('rock_moss_set_02', 1, 1.2, 1., (-1.7, -.15, 1.1), 0, 120)]; B = [('namaqualand_boulder_04', 0, 3.7, 1.0, (0, -.35, 0), 60, 420), ('rock_moss_set_02', 0, 2.0, 1.05, (-1.7, -.25, .8), 200, 180), ('rock_moss_set_01', 3, 1.3, 1., (1.8, -.15, 1.0), 0, 120)]
    for n, l in (('rock', A), ('rocksnow', B)):
        for lo in (False, True): ITEMS[n + ('_lo' if lo else '')] = (lambda l=l, lo=lo: (lambda g: (stones(S, g, l[:2] if lo else l, lo), g)[1])(Item()))
def boulders(S):
    for lo in (False, True): ITEMS['bankstone' + ('_lo' if lo else '')] = (lambda lo=lo: (lambda g: (stones(S, g, [('namaqualand_boulder_04', 0, 1.9, 1.05, (0, -.3, 0), 0, 190)], lo), g)[1])(Item()))
def karst():
    """A tower of rock that stands in the clouds: upright cracks, ledges, trees on top. The fourth colour is mist at its foot."""
    from nature import fbm
    g = Item(); R = np.random.default_rng(4)
    for cx, cz, H, rad, sd in ((0, 0, 59, 8.6, 3), (9.5, 3, 34, 5.2, 8), (-9.6, -2, 24, 4.6, 5)):
        nu, nv = (20, 13) if H > 50 else (12, 9); u = np.arange(nu + 1) / nu * TAU; v = np.linspace(0, 1, nv); U, W = np.meshgrid(u, v); d = np.stack([np.cos(U), np.sin(U)], -1); q = lambda a, b, s, o: fbm(np.dstack([d[..., 0] * a, d[..., 1] * a, W * b]).reshape(-1, 3), sd + s, o).reshape(U.shape); cr = q(2.9, 1.0, 1, 3); cap = np.clip((W - .90) / .10, 0, 1); r = rad * (1.16 - .34 * W) * (1 + .34 * q(1.3, .7, 2, 2) + .30 * np.sign(cr) * np.abs(cr) ** .7 + .12 * q(.8, 7, 3, 2)) * np.sqrt(np.clip(1 - cap ** 2.2, 0, 1)); y = H * (np.minimum(W, .90) + cap * .05 + .05 * q(1.5, 0, 4, 2) * (W > .05))
        P = np.stack([cx + np.cos(U) * r, y, cz + np.sin(U) * r], -1); P[:, -1] = P[:, 0]; g.sheet(P, np.zeros(U.shape + (2,)), 'stone', 1., out=(cx, H * .3, cz))
        N = lambda p, c=V3(cx, H * .80, cz): unit((p - c) * [1, .6, 1] + [0, rad, 0])
        for k in range(26 if H > 50 else 9): a = R.uniform(0, 6.28); h = 1.0 if k % 3 else R.uniform(.35, .85); j = int(h * (nv - 1)); rr = np.interp(a, u, r[min(j, nv - 3)]) * (R.uniform(.1, .95) if k % 3 else 1.0); s = R.uniform(5.2, 8.2) * 1.15; c = V3(cx + math.cos(a) * rr, (H * .955 if k % 3 else h * H) + s * .22, cz + math.sin(a) * rr); g.card(c, (-math.sin(a + R.uniform(-1, 1)), 0, math.cos(a + R.uniform(-1, 1))), (0, 1, 0), s, s * .9, (10, 5, 11)[k % 3], N, lambda p, y0=c[1], s=s: np.clip(.52 + .5 * (p[:, 1] - y0) / s, .3, .8))
    return g
ITEMS['karst'] = karst

# =====================================================================
#  BUILDINGS
# =====================================================================
def ngon(n, r, y, turn=0.): a = (np.arange(n + 1) - .5) * TAU / n + turn; return np.stack([np.sin(a) * r, np.full(n + 1, float(y)), np.cos(a) * r], 1)
def ring(g, n, pr, names, vs, rep=1, turn=0., inside=False):
    """A band round an n-sided thing: pr are (radius, height) from top to bottom, one picture for each part."""
    for (a, b), name, (v0, v1) in zip(zip(pr, pr[1:]), names, vs):
        A, B = ngon(n, *a, turn), ngon(n, *b, turn); mid = V3(0, (a[1] + b[1]) / 2, 0)
        for k in range(n): P = [[A[k], A[k + 1]], [B[k], B[k + 1]]]; T = [[uv(name, 0, v0), uv(name, rep, v0)], [uv(name, 0, v1), uv(name, rep, v1)]]; c = np.mean(P, axis=(0, 1)); flat_ = abs(a[1] - b[1]) < 1e-6; g.sheet(P, T, 'build', 1., out=(c - [0, 1 if a[0] < b[0] else -1, 0]) if flat_ else (c * 2 if inside else mid + (0, 0, 0)))
def lid(g, n, r, y, name, up=True, turn=0.): P = ngon(n, r, y, turn); g.sheet([[V3(0, y, 0)] * (n + 1), P], uv(name, np.stack([np.full(n + 1, .5), .5 + P[:, 0] / r * .5]), np.stack([np.full(n + 1, .5), .5 + P[:, 2] / r * .5])), 'build', 1., out=(0, y - 1 if up else y + 1, 0))
def roof(g, n, ri, ro, yt, ye, yw, lift, cs, ts, lo, name='roof', thick=.26, rid=.17, out=.06, wall=None, turn=0.):
    """A roof with corners that sweep up. The rows of tiles run straight down, so they meet at the ridges."""
    C = [np.array([math.sin(q), 0, math.cos(q)]) for q in (np.arange(n + 1) - .5) * TAU / n + turn]; cs, ts = np.asarray(cs, float), np.asarray(ts, float)
    def pt(k, s, t, dy=0., f=1.): e = abs(s) ** 3; b = C[k] + (C[k + 1] - C[k]) * (s + 1) / 2; v = b * (ri + (ro - ri) * t) * (1 + out * e * t * t) * f; v[1] = ye + (yt - ye) * (1 - t) ** 1.6 + lift * e * t ** 2.2 + dy; return v
    half = lambda t: (ri + (ro - ri) * t) / ro
    for k in range(n):
        g.sheet([[pt(k, s, t) for s in cs] for t in ts], [[uv(name, .5 + s * .5 * half(t), .02 + .96 * t) for s in cs] for t in ts], 'build', 1., out=C[k] * 0 + [0, ye - 9, 0])
        g.sheet([[pt(k, s, 1) for s in cs], [pt(k, s, 1, -thick, .985) for s in cs]], [[uv('beam', (s + 1) / 2 * 1., v) for s in cs] for v in (0, .16)], 'build', 1., out=(0, ye, 0))
        g.sheet([[pt(k, s, 1, -thick, .985) for s in cs], [pt(k, s, 0) * [1, 0, 1] * ((wall or ri) / ri) + [0, yw, 0] for s in cs]], [[uv('rafters', (s + 1) / 2, v) for s in cs] for v in (0, 1)], 'build', .9, out=(0, ye + 9, 0))
    for k in range(n):
        w = [pt(k, -1, t, rid * .5) for t in ((0, .55, 1) if lo else (0, .3, .55, .8, 1))]; d = C[k]; w += [w[-1] + d * rid * 2.2 + [0, rid * 1.8, 0], w[-1] + d * rid * 2.6 + [0, rid * 5.4, 0]]; g.tube(w, [rid] * (len(w) - 2) + [rid * .95, rid * .2], 3 if lo else 5, 'ridge', 9)
FLOORS = [(1.40, 4.85, 3.55, 7.25, 1.60), (6.10, 4.20, 2.75, 6.45, 1.45), (9.95, 3.58, 2.35, 5.65, 1.30), (13.30, 2.96, 2.05, 4.85, 1.20), (16.25, 2.38, 1.85, 4.05, 2.55)]       # floor, wall radius, wall height, roof radius, roof height
@item('pagoda')
def pagoda(lo):
    g, n = Item(), 8; ring(g, n, [(8.65, .5), (8.9, -1.6)], ['blocks'], [(0, .8)]); lid(g, n, 8.65, .5, 'floor'); ring(g, n, [(7.15, 1.4), (7.25, .5)], ['blocks'], [(.1, .48)]); lid(g, n, 7.15, 1.4, 'floor')
    # wide stairs on all four sides, and a balustrade
    for a in (0, 90, 180, 270)[:1 if lo else 4]:
        a = math.radians(a); r = lambda x, y, z: V3(x * math.cos(a) + z * math.sin(a), y, z * math.cos(a) - x * math.sin(a)); w = 1.9; g.sheet([[r(-w, 1.42, 6.7), r(w, 1.42, 6.7)], [r(-w, -.3, 9.9), r(w, -.3, 9.9)]], [[uv('steps', 0, 0), uv('steps', 1, 0)], [uv('steps', 0, 1), uv('steps', 1, 1)]], 'build', 1.1, out=(0, -9, 0))
        for s in (-1, 1):
            x0, x1 = s * w, s * (w + .5); z = [(6.6, 1.75), (9.95, .05)]; g.sheet([[r(x0, y, q), r(x1, y, q)] for q, y in z], [[uv('lantern', 0, v), uv('lantern', .3, v)] for v in (0, 1)], 'build', 1.05, out=(0, -9, 0)); [g.sheet([[r(x, y, q) for q, y in z], [r(x, y - 1.6, q) for q, y in z]], [[uv('lantern', u, v) for u in (0, 1)] for v in (0, .5)], 'build', 1., out=r(s * (w + .25), 0, 8)) for x in (x0, x1)]; g.sheet([[r(x0, .05, 9.95), r(x1, .05, 9.95)], [r(x0, -1.5, 9.95), r(x1, -1.5, 9.95)]], [[uv('lantern', u, v) for u in (0, .3)] for v in (0, .6)], 'build', 1., out=(0, 0, 0))
    if not lo:
        ring(g, n, [(8.35, 1.32), (8.35, .52)], ['blocks'], [(0, .34)]); ring(g, n, [(8.12, 1.32), (8.12, .52)], ['blocks'], [(0, .34)], inside=True); ring(g, n, [(8.08, 1.36), (8.40, 1.36)], ['floor'], [(0, .5)])
    for i, (y, rw, hw, ro, hr) in enumerate(FLOORS):
        last = i == 4; ye = y + hw - .80; yt = y + hw - .25 + hr; ri = .14 if last else FLOORS[i + 1][1] + .15; A, B = ngon(n, rw, y + hw), ngon(n, rw, y)
        for k in range(n): nm = 'door' if i == 0 and k % 2 == 0 else 'wall'; h0 = .90; T = [[uv(nm, 0, 0), uv(nm, 1, 0)], [uv(nm, 0, 1), uv(nm, 1, 1)]]; t = B[k] + (A[k] - B[k]) * h0; q = B[k + 1] + (A[k + 1] - B[k + 1]) * h0; g.sheet([[t, q], [B[k], B[k + 1]]], T, 'build', 1.1, out=(0, y + 1, 0))
        ring(g, n, [(rw + .62, y + hw - .02), (rw + .50, y + hw - .34), (rw + .10, y + hw - .78)] if not lo else [(rw + .55, y + hw - .02), (rw + .06, y + hw - .78)], ['brackets', 'beam'] if not lo else ['brackets'], [(0, 1), (0, 1)])
        if not lo or i < 2:
            for k in range(n): q = (k + .5) * TAU / n; R = rw + .06; g.tube([(math.sin(q) * R, y, math.cos(q) * R), (math.sin(q) * R, y + hw - .5, math.cos(q) * R)], (.24 - .025 * i,) * 2, 3 if lo else 6, 'post')
        if i:
            R = rw + .86; ring(g, n, [(R, y + .06), (R - .14, y - .30)], ['beam'], [(0, .55)]); lid(g, n, R, y + .06, 'floor'); ring(g, n, [(R - .08, y + .80), (R - .08, y + .06)], ['rail'], [(0, 1)])
            if not lo: ring(g, n, [(R - .18, y + .06), (R - .18, y + .80)][::-1], ['rail'], [(0, 1)], inside=True); ring(g, n, [(R - .20, y + .84), (R - .02, y + .84)], ['gold'], [(.2, .6)]); ring(g, n, [(R - .02, y + .84), (R - .02, y + .76)], ['gold'], [(.3, .5)])
        roof(g, n, ri, ro, yt, ye, y + hw - .10, 1.05 - .07 * i, (-1, 0, 1) if lo else (-1, -.82, -.5, 0, .5, .82, 1), (0, .5, 1) if lo else (0, .25, .5, .75, 1), lo, thick=.26, rid=.19 - .012 * i, wall=rw + .55)
        if not lo:
            for k in range(n): q = (k + .5) * TAU / n; R = ro * 1.045; yy = ye + 1.05 - .07 * i - .30; c = V3(math.sin(q) * R, yy, math.cos(q) * R); g.tube([c, c - [0, .16, 0], c - [0, .52, 0], c - [0, .60, 0]], (.03, .13, .20, .02), 5, 'gold')       # wind bells
    top = FLOORS[-1][0] + FLOORS[-1][2] - .25 + FLOORS[-1][4] - .15; pr = [(1.10, -.35), (1.05, .10), (.80, .30), (.86, .72), (.60, 1.12), (.16, 1.35)] + [q for j in range(5) for q in ((.13, 1.55 + .40 * j), (.72 - .10 * j, 1.66 + .40 * j), (.70 - .10 * j, 1.80 + .40 * j))] + [(.10, 3.7), (.30, 3.85), (.42, 4.15), (.34, 4.45), (.09, 4.75), (.17, 4.95), (.05, 5.5), (.01, 5.95)]
    if lo: pr = [(1.05, -.35), (.86, .72), (.2, 1.3), (.66, 1.7), (.36, 3.4), (.12, 3.6), (.42, 4.15), (.12, 4.9), (.01, 5.95)]
    k = 5 if lo else 10; a = np.arange(k + 1) / k * TAU; P = [[(math.sin(q) * r, top + y, math.cos(q) * r) for q in a] for r, y in pr]; g.sheet(P, [[uv('gold', q / TAU, .1 + .5 * (i % 3) / 3) for q in a] for i in range(len(pr))], 'build', 1.15, out=None); q = g.m['build']; ((q[1][-1] * (q[0][-1] * [1, 0, 1])).sum() < 0) and (q[1].__setitem__(-1, -q[1][-1]), q[4].__setitem__(-1, q[4][-1][:, ::-1])); return g
@item('stonelantern')
def stonelantern(lo):
    g, n = Item(), 6; b = lambda pr, nm='lantern', v=None: ring(g, n, pr, [nm] * (len(pr) - 1), v or [((i * .3) % .7, (i * .3) % .7 + .3) for i in range(len(pr) - 1)])
    if lo: b([(.60, .30), (.62, -.2)]); lid(g, n, .60, .30, 'lantern'); b([(.18, 1.0), (.21, .28)]); b([(.46, 1.05), (.20, .85)]); lid(g, n, .46, 1.05, 'lantern'); b([(.31, 1.5), (.31, 1.04)], 'light', [(0, 1)]); b([(.08, 1.96), (.70, 1.55), (.30, 1.46)]); return g
    b([(.60, .16), (.64, .10), (.66, -.3)]); lid(g, n, .60, .16, 'lantern'); b([(.24, .38), (.44, .26), (.46, .14)]); b([(.24, .98), (.17, .90), (.155, .70), (.205, .66), (.205, .58), (.155, .54), (.18, .38)]); b([(.46, 1.06), (.48, 1.00), (.42, .94), (.20, .88)]); lid(g, n, .46, 1.06, 'lantern'); b([(.29, 1.50), (.29, 1.04)], 'light', [(0, 1)])
    for k in range(n): q = (k + .5) * TAU / n; g.tube([(math.sin(q) * .315, 1.04, math.cos(q) * .315), (math.sin(q) * .315, 1.52, math.cos(q) * .315)], (.055, .055), 4, 'lantern')
    roof(g, n, .10, .72, 1.86, 1.55, 1.50, .11, (-1, -.5, .5, 1), (0, .5, 1), False, 'lantern', .08, .035); b([(.02, 2.10), (.10, 1.97), (.07, 1.90), (.13, 1.86), (.13, 1.80)]); return g

# =====================================================================
#  THE FILE
# =====================================================================
def pack(S):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); rocks(S); boulders(S); atlas(S); blob = bytearray(); views, acc, nodes, meshes = [], [], [], []
    def view(b, target=None): blob.extend(b'\0' * (-len(blob) % 4)); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), **({'target': target} if target else {})}); blob.extend(b); return len(views) - 1
    def attr(a, kind, ct, norm=False, box=False): a = np.ascontiguousarray(a); acc.append({'bufferView': view(a.tobytes(), 34963 if kind == 'SCALAR' else 34962), 'componentType': ct, 'count': len(a), 'type': kind, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if box else {})}); return len(acc) - 1
    M = ['leaf', 'build', 'stone']
    for name in ITEMS:
        g = ITEMS[name](); lo = name.endswith('_lo'); big = 'pagoda' in name or 'karst' in name; g.shade(reach=(3.5 if 'pagoda' in name else 9 if big else 1.2), rays=20 if lo else 32, k=.95 if big else .85); prims = []
        for m, q in g.m.items():
            P, N, T, C, F = (np.concatenate(q[i]) for i in range(5)); P = np.round(P * 1024) / 1024; N = np.round(N * 64) / 64; T = np.round(T * 4096) / 4096
            col = np.repeat(np.clip(C, 0, 1.25)[:, None] / 1.25, 4, 1); col[:, 3] = 1 - sstep(24, 5, P[:, 1]) if 'karst' in name else 1       # 1.25 brighter than white: nature.js puts it back
            prims.append({'attributes': {'POSITION': attr(P.astype('<f4'), 'VEC3', 5126, box=True), 'NORMAL': attr(N.astype('<f4'), 'VEC3', 5126), 'TEXCOORD_0': attr(T.astype('<f4'), 'VEC2', 5126), 'COLOR_0': attr((col * 255 + .5).astype('u1'), 'VEC4', 5121, True)}, 'indices': attr(F.astype('<u2').ravel(), 'SCALAR', 5123), 'material': M.index(m)})
        meshes.append({'name': name, 'primitives': prims}); nodes.append({'name': name, 'mesh': len(meshes) - 1}); print('%-16s %5d triangles' % (name, g.tris()), {m: len(np.concatenate(q[0])) for m, q in g.m.items()})
    pics = [view(open(os.path.join(S, f), 'rb').read()) for f in ('leaf.webp', 'build.webp')]; tex = lambda i: {'baseColorTexture': {'index': i}, 'metallicFactor': 0}
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'extensionsUsed': ['EXT_texture_webp'], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'images': [{'bufferView': v, 'mimeType': 'image/webp'} for v in pics], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(2)],
         'materials': [{'name': 'leaf', 'doubleSided': True, 'alphaMode': 'MASK', 'alphaCutoff': .5, 'pbrMetallicRoughness': {**tex(0), 'roughnessFactor': .85}}, {'name': 'build', 'pbrMetallicRoughness': {**tex(1), 'roughnessFactor': .62}}, {'name': 'stone', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .95}}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); blob.extend(b'\0' * (-len(blob) % 4)); out = struct.pack('<III', 0x46546C67, 2, 20 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob); z = gzip.compress(out, 9, mtime=0); open(OUT, 'wb').write(z); print('mountain.pack', len(out) // 1000, 'kB, packed', len(z) // 1000, 'kB')

if __name__ == '__main__': a = sys.argv[1:]; globals()[a[0]](*a[1:])
