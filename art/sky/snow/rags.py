"""WOLKENTUIN / the winter tale: the poor clothes over Eira. A wool shawl with a hood, a sackcloth wrap, a rope with a cut link of chain.
Everything is our own: the cloth really falls on her own surface (a small cloth simulation in numpy, no generator, nothing from outside), its folds
are painted into one picture, and every point hangs on the same 41 bones as she does. Eira herself is only read, never written.
    python art/sky/snow/rags.py [work folder] [--from cloth|light|paint]      (numpy, scipy, Pillow)   ->  web/sky/assets/snow_rags.pack
Work: body -> field (how far to her) -> cloth -> light shape (fewer than 2,600 triangles, cut in strips that can leave one by one) -> paint -> pack."""
import os, sys, json, gzip, struct, io, time, numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree as Tree
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '../../../web/sky'); arg = [a for a in sys.argv[1:] if not a.startswith('--')]
WORK = arg[0] if arg and arg[0] not in ('cloth', 'light', 'paint') else os.environ.get('RAGS_OUT', '/tmp/rags'); FROM = sys.argv[sys.argv.index('--from') + 1] if '--from' in sys.argv else 'cloth'; os.makedirs(WORK, exist_ok=True)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); A = lambda *a: np.array(a, float); TAU = np.pi * 2

# ------------------------------------------------------------------ her own surface (the same steps as read() in web/sky/echo/folk_draw.js)
def body():
    b = open(f'{WEB}/assets/tales_eira.pack', 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; assert b[:4] == b'FLK1'; n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8 + n]); at = 8 + n; nv = sum(p[1] for p in head['parts']); nf = sum(p[2] for p in head['parts'])
    def row(k):
        nonlocal at; lo = np.frombuffer(b, np.uint8, k, at).astype(int); hi = np.frombuffer(b, np.uint8, k, at + k).astype(int); at += 2 * k; z = lo | hi << 8; return np.where(z & 1, -(z + 1) // 2, z // 2)
    I = row(nf * 3); R = [row(nv) for _ in range(11)]; J = row(nv * 4); W = row(nv * 4); _, v, f, scale = head['parts'][0]; P = np.stack([np.cumsum(R[j][:v]) / scale for j in range(3)], 1)
    q = lambda X, s: np.stack([np.cumsum(X[s:s + v * 4].reshape(4, v)[j]) for j in range(4)], 1)
    w = q(W, 0).astype(float); return P, np.cumsum(I[:f * 3]).reshape(-1, 3), q(J, 0), w / w.sum(1, keepdims=True), [x[0] for x in head['extras']['bones']['human']], np.array(head['extras']['folk']['eira']['rest'])
P, F, J, W, NAMES, REST = body(); B = {n: i for i, n in enumerate(NAMES)}; NB = len(NAMES); FULL = np.zeros((len(P), NB)); [np.add.at(FULL, (np.arange(len(P)), J[:, k]), W[:, k]) for k in range(4)]
def strew(P, F, gap=.005, X=None): # points all over the skin, and what belongs to each
    e = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2; n = np.maximum(3, np.ceil(e / gap ** 2 * 1.4)).astype(int); i = np.repeat(np.arange(len(F)), n); r = np.random.default_rng(3).random((len(i), 2)); r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r); w = np.c_[1 - r.sum(1), r]
    g = lambda V: np.einsum('ij,ijk->ik', w, V[F[i]]); return g(P), (g(X) if X is not None else None)
arm = [B[n] for n in NAMES if n[:2] in ('fa', 'ha', 'fi', 'sl', 'pr')]; AR = FULL[:, arm].sum(1); HAIR = FULL[:, [B[n] for n in ('h1', 'h2', 'h3', 'h4')]].sum(1); DRESS = (AR[F] < .3).all(1) & (HAIR[F] < .3).all(1) # her long hair hangs over the wrap, under the shawl

# ------------------------------------------------------------------ the field: metres to her surface, less than 0 inside
LO, HI, H = A(-.78, -.02, -.80), A(.78, 2.02, .62), .0075; SHAPE = np.ceil((HI - LO) / H).astype(int)
class Field:
    def __init__(s, pts, close=2):
        o = np.zeros(SHAPE, bool); i = np.round((pts - LO) / H).astype(int); i = i[((i >= 0) & (i < SHAPE)).all(1)]; o[tuple(i.T)] = True; o = nd.binary_closing(o, iterations=close) | o
        for y in range(SHAPE[1]): o[:, y] = nd.binary_fill_holes(o[:, y])
        o = nd.binary_dilation(o); d = (nd.distance_transform_edt(~o) - nd.distance_transform_edt(o) + 1) * H; s.d = nd.gaussian_filter(d, .9).astype(np.float32); s.g = [np.gradient(s.d, H, axis=k).astype(np.float32) for k in range(3)]
    def at(s, X): return nd.map_coordinates(s.d, ((X - LO) / H).T, order=1, mode='nearest')
    def way(s, X): q = ((X - LO) / H).T; return unit(np.stack([nd.map_coordinates(g, q, order=1, mode='nearest') for g in s.g], -1))
    def ray(s, o, d, off, far=.7): # from inside outwards: where the last skin is, plus `off`
        t = np.arange(0, far, .004); X = o[:, None] + d[:, None] * t[None, :, None]; v = s.at(X.reshape(-1, 3)).reshape(len(o), -1) < off; k = np.where(v.any(1), v.shape[1] - 1 - v[:, ::-1].argmax(1), 0); return o + d * t[k][:, None]

# ------------------------------------------------------------------ cloth: a net of threads that falls, stays as long as it is, and never goes into her
def fall(X, ru, rv, field, ring, pin, thick=.018, steps=170, turns=22, g=9.8, bend=.25, hold=None, drag=.93, grip=.55, say=''):
    """X rows x columns x 3; ru, rv: how long the threads are; ring: closed round; pin: 0 free .. 1 fixed; hold: (places, how strong)"""
    R, C = X.shape[:2]; X = X.copy(); old = X.copy(); free = 1 - pin[..., None]; t0 = time.time(); dt2 = (1 / 60) ** 2; nx = lambda M, k: np.roll(M, -k, 1)
    def links():
        L = []; idx = np.arange(R * C).reshape(R, C)
        def add(a, b, l, k): L.append((a.ravel(), b.ravel(), l.ravel(), k))
        cu = slice(None) if ring else slice(0, C - 1); add(idx[:, cu], nx(idx, 1)[:, cu], ru[:, cu], 1.); add(idx[:-1], idx[1:], rv[:-1], 1.)
        far = np.r_[np.zeros((1, C)), np.cumsum(rv[:-1], 0)].reshape(-1) * 1.03; dg = np.hypot((ru[:-1] + ru[1:]) / 2, rv[:-1]); add(idx[:-1][:, cu], nx(idx, 1)[1:][:, cu], dg[:, cu], .35); add(idx[1:][:, cu], nx(idx, 1)[:-1][:, cu], dg[:, cu], .35)
        c2 = slice(None) if ring else slice(0, C - 2); add(idx[:, c2], nx(idx, 2)[:, c2], (ru + nx(ru, 1))[:, c2], bend); add(idx[:-2], idx[2:], (rv[:-2] + rv[1:-1]), bend * 1.3); c4 = slice(None) if ring else slice(0, C - 4); add(idx[:, c4], nx(idx, 4)[:, c4], (ru + nx(ru, 1) + nx(ru, 2) + nx(ru, 3))[:, c4], bend * .30)
        return L, far
    L, far = links(); top = np.tile(np.arange(C), R); f = free.reshape(-1); a_ = np.concatenate([l[0] for l in L]); b_ = np.concatenate([l[1] for l in L]); l_ = np.concatenate([l[2] for l in L]); k_ = np.concatenate([np.full(len(l[0]), l[3]) for l in L]); soft = np.concatenate([np.full(len(l[0]), i > 3) for i, l in enumerate(L)]); n = R * C; cnt = np.bincount(a_, k_, n) + np.bincount(b_, k_, n); wa, wb = f[a_], f[b_]; ws = np.maximum(wa + wb, 1e-6)
    x = X.reshape(-1, 3); o = old.reshape(-1, 3); th = np.broadcast_to(thick, (R, C)).reshape(-1)
    for s in range(steps):
        v = (x - o) * drag; o = x.copy(); x = x + (v + A(0, -g * dt2, 0)) * f[:, None]
        if hold is not None: x += (hold[0].reshape(-1, 3) - x) * (hold[1].reshape(-1, 1) * f[:, None])
        for it in range(turns):
            d = x[b_] - x[a_]; l = np.linalg.norm(d, axis=1); e = (l - l_) / np.maximum(l, 1e-6); e = np.where(soft, np.minimum(e, 0), e) * k_ / ws; c = d * e[:, None]; m = np.stack([np.bincount(a_, c[:, j] * wa, n) - np.bincount(b_, c[:, j] * wb, n) for j in range(3)], 1); x = x + m / np.maximum(cnt, 1)[:, None] * 2.6 * .72
            if it % 4 == 3 or it == turns - 1: # no thread hangs lower than it is long; then out of her
                d = x - x[top]; l = np.linalg.norm(d, axis=1); h = (l > far) & (f > 0); x[h] = x[top][h] + d[h] * (far[h] / l[h])[:, None]
                q = field.at(x) - th; h = q < 0
                if h.any(): N = field.way(x[h]); push = N * (-q[h])[:, None] * f[h][:, None]; x[h] += push; w = x[h] - o[h]; o[h] += (w - N * (w * N).sum(1, keepdims=True)) * grip * .25
    x = x.reshape(R, C, 3); print(f'{say}: {time.time() - t0:.0f} s, nearest {field.at(x.reshape(-1, 3)).min() * 100:.1f} cm', flush=True); return x

def soft(X, n, ring, keep=0): # calm the net
    for _ in range(n): u = (np.roll(X, 1, 1) + np.roll(X, -1, 1)) / 2 if ring else np.concatenate([X[:, :1], (X[:, :-2] + X[:, 2:]) / 2, X[:, -1:]], 1); v = np.concatenate([X[:1], (X[:-2] + X[2:]) / 2, X[-1:]], 0); X = X * .5 + (u + v) * .25
    return X
wob = lambda t, s, *k: sum(np.sin(t * f + s * 1.7 + f * f * .37 * (s + 1)) / (1 + i * .55) for i, f in enumerate(k))

def back(D, fh, low, e):
    """the same hood when it has slid back: a soft roll round her neck, and the point of it lies on her back"""
    R, C = D['hood'].shape[:2]; t = np.linspace(0, 1, R)[:, None]; fr = np.abs(e)[None]; ph = np.pi + e[None] * np.pi * .86 * (1 - .60 * ss(.30, 1, t)); drop = .235 - .150 * fr ** 1.5; y = low[None, :, 1] - .004 + .060 * np.sin(np.pi * np.clip(t / .42, 0, 1)) * (1 - .45 * fr) - drop * ss(.26, 1, t) ** .9 + .010 * np.sin(e[None] * 23) * ss(.2, .6, t)
    q = np.stack([0 * y * np.ones_like(ph), y * np.ones_like(ph), 0 * ph - .035], -1).reshape(-1, 3); d = np.stack([np.sin(ph), 0 * ph, np.cos(ph)], -1).reshape(-1, 3); r = np.linalg.norm(fh.ray(q, d, .02, .36) - q, axis=1).reshape(R, C); lid = np.linalg.norm((low - A(0, 0, -.035))[:, [0, 2]], axis=1)[None]; r = np.maximum.accumulate(np.maximum(r, lid * ss(.0, .1, t)), 0) ; r = nd.maximum_filter(np.minimum(r, .265), (3, 5)); r = nd.gaussian_filter(r, (3, 4), mode='nearest')
    r += (.030 * np.sin(np.pi * np.clip((t - .04) / .60, 0, 1)) + .010) * (1 - .35 * fr) + .011 * (np.sin(e[None] * 31 + t * 5) + .7 * np.sin(e[None] * 17 - t * 7)) * ss(.15, .5, t) * (1 - .7 * fr); X = np.stack([np.sin(ph) * r, y * np.ones_like(ph), np.cos(ph) * r - .035], -1); k = ss(0, .10, t)[..., None]; X = low[None] * (1 - k) + X * k; X = soft(X, 3, False); X[0] = low; return X

def cloth():
    """angle th: 0 in front, to her left; sheets are rows from above to below, columns round her, seam at the back"""
    pts, _ = strew(P, F); D = {}; no_arm, _ = strew(P, F[DRESS]); T0 = time.time(); fs = Field(no_arm); print('field', round(time.time() - T0, 1))
    # the wrap over the skirt
    C, R = 168, 56; th = -np.pi + (np.arange(C) + .5) * TAU / C; dirs = np.c_[np.sin(th), 0 * th, np.cos(th)]; ys = 1.185 - 1.06 * np.linspace(0, 1, R) ** 1.0
    X = np.stack([fs.ray(np.c_[0 * th, 0 * th + y, 0 * th - .01], dirs, .022) for y in ys]); r = np.linalg.norm(X[..., [0, 2]], axis=-1); r = np.maximum.accumulate(nd.maximum_filter1d(r, 5, axis=1, mode='wrap') - .004 * 0, axis=0); r = nd.gaussian_filter(r, (1.2, 2.5), mode=('nearest', 'wrap')); X[..., 0] = np.sin(th) * r; X[..., 2] = np.cos(th) * r - .01
    full = 1.05 + .30 * ss(.25, 1, np.linspace(0, 1, R)); base = nd.gaussian_filter(r, (2, 9), mode=('nearest', 'wrap')) * TAU / C; ru = base * full[:, None]; low = .0 + .035 * wob(th, 1, 2, 5) ; slope = np.linalg.norm(np.diff(X, axis=0), axis=-1); rv = np.r_[slope, slope[-1:]] * (1 - low[None] * .5)
    X = X + dirs[None] * (.012 + .02 * np.linspace(0, 1, R)[:, None, None] * (1 + wob(th, 3, 11, 17, 23))[None, :, None]); pin = np.zeros((R, C)); pin[:2] = 1; D['wrap'] = fall(X, ru, rv, fs, True, pin, .018, 150, 20, say='wrap')
    # the shawl: a part of a round, from the neck; longer behind
    fb = Field(np.r_[pts, D['wrap'].reshape(-1, 3)[:: 1]]); C, R = 168, 56; th = -np.pi + (np.arange(C) + .5) * TAU / C; dirs = np.c_[np.sin(th), 0 * th, np.cos(th)]; neck = 1.515 - .030 * np.cos(th); X0 = fb.ray(np.c_[0 * th, neck, 0 * th - .035], dirs, .02, .32); r0 = nd.gaussian_filter1d(np.linalg.norm((X0 - A(0, 0, -.035))[:, [0, 2]], axis=1), 4, mode='wrap'); r0 = np.minimum(r0, .155 + .125 * ss(.1, -.75, np.cos(th)))
    L = .335 + .08 * ss(.2, -.9, np.cos(th)) + .10 * np.sin(th) ** 2 + .045 * np.exp(-((th - .22) / .30) ** 2) + .012 * wob(th, 2, 3, 7); s = np.linspace(0, 1, R)[:, None]; rr = r0[None] + s * L[None]
    X = np.stack([np.sin(th) * rr, neck[None] + .015 + .10 * s * (1 - s) - .10 * s + .012 * s * wob(th, 5, 9, 14, 19), np.cos(th) * rr - .035], -1); ru = (r0[None] * 1.02 + s * L[None] * .84) * TAU / C; rv = np.broadcast_to(L / (R - 1), (R, C)).copy(); pin = np.zeros((R, C)); pin[0] = 1; D['shawl'] = fall(X, ru, rv, fb, True, pin, .018, 230, 22, say='shawl')
    # the hood: from the left of the face round behind to the right; above, both sides are sewn together along a ridge
    fh = Field(np.r_[pts, D['shawl'].reshape(-1, 3)]); C, R = 97, 49; e = np.linspace(-1, 1, C); th = np.pi + e * np.pi * .86; t = np.linspace(0, 1, R)[:, None]; b = np.interp((th + np.pi) % TAU - np.pi, np.r_[-np.pi + (np.arange(168) + .5) * TAU / 168], np.arange(168.)); i0 = np.floor(b).astype(int) % 168; low = D['shawl'][0][i0]
    side = np.sin(th); fr = np.abs(e) # 0 at the back, 1 at the face
    kn = [0, .3, .62, .80, .91, 1]; at = lambda *v: np.interp(fr, kn, v); ridge = np.stack([0 * e, at(1.70, 1.80, 1.862, 1.868, 1.845, 1.752), at(-.235, -.165, -.05, .035, .085, .118)], 1); mid = np.stack([np.sign(e) * at(0, .105, .160, .158, .150, .138), at(1.58, 1.60, 1.62, 1.625, 1.625, 1.62), at(-.275, -.225, -.09, .015, .065, .100)], 1) # over the crown, and down again before it
    q = np.clip((t - .42) / .58, 0, 1) * np.pi / 2; k = ss(0, .42, t); up = np.stack([mid[None, :, 0] * np.cos(q) ** .8, mid[None, :, 1] + (ridge - mid)[None, :, 1] * np.sin(q), mid[None, :, 2] + (ridge - mid)[None, :, 2] * (1 - np.cos(q))], -1); X = np.where((t < .42)[..., None], low[None] * (1 - k[..., None]) + mid[None] * k[..., None], up); X = soft(X, 2, False); X[0] = low
    m = np.maximum(np.linalg.norm(np.diff(X, axis=1), axis=-1), .002); ru = np.c_[m, m[:, -1:]] * 1.03; mv = np.linalg.norm(np.diff(X, axis=0), axis=-1); rv = np.r_[mv, mv[-1:]] * 1.03; pin = np.zeros((R, C)); pin[0] = 1; pin[-1] = 1; keep = .02 + .10 * ss(.75, 1, fr)[None] * np.ones((R, 1)) + .06 * ss(.8, 1, t); D['hood'] = fall(X, ru, rv, fh, False, pin, .016, 130, 20, hold=(X, keep), say='hood')
    D['down'] = back(D, fh, low, e)
    np.savez_compressed(f'{WORK}/cloth.npz', **D); return D


# ------------------------------------------------------------------ the picture: 512 x 512, every sheet in its own box (x, y, wide, high)
S = 512; BOX = dict(shawl=(2, 2, 508, 160), wrap=(2, 166, 508, 214), hood=(2, 384, 330, 126), rope=(338, 384, 172, 30), iron=(338, 420, 80, 40)); TILE = 6
def place(k, u, v): x, y, w, h = BOX[k]; return np.stack([(x + .5 + np.clip(u, 0, 1) * (w - 1)) / S, (y + .5 + np.clip(v, 0, 1) * (h - 1)) / S], -1)
def grow(X, ring, n): return np.concatenate([X[:, -n:], X, X[:, :n + 1]], 1) if ring else X
def finer(X, ring, r, c): # any place on a net: r, c in rows and columns (with fractions)
    Y = grow(X, ring, 6); q = [r, c + (6 if ring else 0)]; return np.stack([nd.map_coordinates(Y[..., j], q, order=3, mode='nearest') for j in range(Y.shape[-1])], -1)
def net_normals(X, ring, out=1):
    Y = grow(X, ring, 3); du = np.gradient(Y, axis=1); dv = np.gradient(Y, axis=0); n = unit(np.cross(dv, du)) * out; return n[:, 3:3 + X.shape[1]] if ring else n
calm = lambda X, a, b, ring: np.stack([nd.gaussian_filter(X[..., j], (a, b), mode=('nearest', 'wrap' if ring else 'nearest')) for j in range(X.shape[-1])], -1)

# how a point hangs on her: like the skin nearest to it, calmed over the net
NEAR = {}
def hang(X, kind, ring, turns):
    if kind not in NEAR:
        T = FULL.copy()
        def give(a, b, k=1.): T[:, B[b]] += T[:, B[a]] * k; T[:, B[a]] *= 1 - k
        for q in 'lr': [give(n + q, 'fa' + q) for n in ('sl', 'ha', 'fi', 'pr')]; [give(n + q, 'hips') for n in ('th', 'sh', 'ft')]
        for n in ('eyes', 'joy', 'smile', 'talk', 'brow', 'vis'): give(n, 'head')
        for n in ('x1', 'x2'): give(n, 'chest')
        for n in ('t1', 't2', 't3'): give(n, 'hips')
        if kind == 'shawl': give('head', 'chest'); ok = np.ones(len(F), bool)
        else:
            for q in 'lr': give('ua' + q, 'chest'); give('fa' + q, 'chest')
            ok = (AR[F] < .1).all(1) & (P[F][..., 1] < 1.24).all(1)
            for n in ('h1', 'h2', 'h3', 'h4', 'head'): give(n, 'hips')
        q, w = strew(P, F[ok], .009, T); NEAR[kind] = Tree(q), w
    tree, w = NEAR[kind]; d, i = tree.query(X.reshape(-1, 3), k=28); g = np.exp(-(d / (d[:, :1] + .022)) ** 2 * 1.4); O = np.einsum('ij,ijk->ik', g, w[i]) / g.sum(1, keepdims=True); return soft(O.reshape(*X.shape[:2], NB), turns, ring)

HEAD = B['head']; CHEST = B['chest']
def light(D):
    """the few triangles that the game draws; cut in strips that share no point"""
    V = dict(P=[], N=[], U=[], W=[], D=[], DN=[], S=[], A=[]); I = []; strips = []; count = [0]; field = Field(strew(P, F)[0])
    def sheet_(name, X, N, U, WE, rows, cols, ring, per, down=None, flip=False, along=None):
        n = len(cols) - (0 if ring else 1); start = 0
        while start < n:
            last = min(n, start + per); last = n if n - last < per / 2 else last; sid = len(strips); cc = [cols[(start + j) % len(cols)] if ring else cols[start + j] for j in range(last - start + 1)]; m = len(cc); base = count[0]
            for i, r in enumerate(rows):
                for j, c in enumerate(cc):
                    V['P'].append(X[r, c]); V['N'].append(N[r, c]); u = U(r, c, ring and start + j == n); V['U'].append(u); V['W'].append(WE[r, c]); V['D'].append(down[0][r, c] if down else (0, 0, 0)); V['DN'].append(down[1][r, c] if down else (0, 0, 0)); V['S'].append(sid); V['A'].append((j / (m - 1) * 2 - 1, i / (len(rows) - 1)))
            for i in range(len(rows) - 1):
                for j in range(m - 1): a = base + i * m + j; b = a + 1; c, d = a + m, b + m; q = [[a, c, b], [b, c, d]] if (i + j) % 2 else [[a, c, d], [a, d, b]]; I.extend([t[::-1] for t in q] if flip else q)
            count[0] += len(rows) * m; strips.append(name); start = last
    def off(X, ring, rows, cols, f, least, most=.024): # the straight lines between the few points may not cut into her
        Y = X.copy(); C = X.shape[1]
        for _ in range(14):
            G = Y[rows][:, cols]; push = np.zeros_like(G); num = np.zeros(G.shape[:2]); nxt = np.roll(G, -1, 1) if ring else None
            Q = np.concatenate([G, G[:, :1]], 1) if ring else G; r_, c_ = Q.shape[:2]
            for a in np.linspace(0, 1, 5):
                for b in np.linspace(0, 1, 5):
                    X_ = (Q[:-1, :-1] * (1 - a) + Q[1:, :-1] * a) * (1 - b) + (Q[:-1, 1:] * (1 - a) + Q[1:, 1:] * a) * b; q = X_.reshape(-1, 3); h = np.maximum(least - f.at(q), 0).reshape(X_.shape[:2]); m = f.way(q).reshape(X_.shape) * h[..., None]
                    for di, dj, k in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)):
                        jj = (np.arange(c_ - 1) + dj) % G.shape[1]; np.add.at(push, (np.arange(r_ - 1)[:, None] + di, jj[None]), m * k); np.add.at(num, (np.arange(r_ - 1)[:, None] + di, jj[None]), k * (h > 0))
            G = G + push / np.maximum(num, .6)[..., None] * .7; z = X[rows][:, cols]; e = G - z; l = np.linalg.norm(e, axis=-1, keepdims=True); G = z + e * np.minimum(1, most / np.maximum(l, 1e-9)); Y[np.ix_(rows, cols)] = G
        return Y
    out = {}
    for name, nr, kind, turns, per in (('wrap', 11, 'wrap', 14, 3), ('shawl', 9, 'shawl', 26, 3)):
        X = D[name]; R, C = X.shape[:2]; rows = np.round(np.linspace(0, R - 1, nr)).astype(int); cols = np.arange(0, C, 4); Y = off(calm(X, .8, .9, True), True, rows, cols, field if name == 'wrap' else Field(np.r_[strew(P, F)[0], out['wrap'][0].reshape(-1, 3)]), .013); N = net_normals(calm(X, 1.4, 1.6, True), True); WE = hang(X, kind, True, turns)
        if name == 'wrap': k = ss(1.03, 1.15, X[..., 1])[..., None]; WE = WE * (1 - k); WE[..., B['spine']] += k[..., 0] * .45; WE[..., B['hips']] += k[..., 0] * .55 # tied at the waist: it goes along when she bends
        out[name] = (Y, WE); sheet_(name, Y, N, lambda r, c, end, n=name, R=R, C=C: place(n, 1 if end else c / C, r / (R - 1)), WE, rows, cols, True, per)
    X, Z = D['hood'], D['down']; R, C = X.shape[:2]; rows = np.round(np.linspace(0, R - 1, 10)).astype(int); cols = np.arange(0, C, 4); Y = off(calm(X, .8, .9, False), False, rows, cols, field, .010, .012); Y[0] = X[0]; N = net_normals(calm(X, 1.4, 1.6, False), False); q = off(calm(Z, .8, 1, False), False, rows, cols, Field(np.r_[strew(P, F)[0], out['shawl'][0].reshape(-1, 3)]), .012, .03); q[0] = Z[0]; DN = net_normals(calm(q, 1.4, 1.6, False), False); t = np.linspace(0, 1, R)[:, None]; WE = np.zeros((R, C, NB)); k = ss(.02, .42, t) * np.ones((1, C)); base = hang(D['shawl'][:1], 'shawl', True, 6)[0]; b = np.interp((np.pi + np.linspace(-1, 1, C) * np.pi * .86 + np.pi) % TAU - np.pi, -np.pi + (np.arange(168) + .5) * TAU / 168, np.arange(168.)); WE = base[np.round(b).astype(int) % 168][None] * (1 - k)[..., None]; WE[..., HEAD] += k
    sheet_('hood', Y, N, lambda r, c, end: place('hood', c / (C - 1), r / (R - 1)), WE, rows, cols, False, 3, (q, DN))
    # the rope round her waist, two ends, and a link of chain that was cut
    def tube(path, up, rad, WE, sides, name, u0=0., tile=TILE, thin=None):
        n = len(path); T = unit(np.gradient(path, axis=0)); a = unit(up - T * (up * T).sum(1, keepdims=True)); b = np.cross(T, a); sid = len(strips) ; strips.append(name); seg = 0
        while seg < n - 1:
            e = min(n - 1, seg + tile); base = count[0]
            for i in range(seg, e + 1):
                for j in range(sides + 1): w = j / sides * TAU; o = np.cos(w) * a[i] + np.sin(w) * b[i]; V['P'].append(path[i] + o * rad * (1 if thin is None else thin[i])); V['N'].append(o); V['U'].append(place('iron' if name == 'iron' else 'rope', (i - seg) / tile, j / sides)); V['W'].append(WE[i]); V['D'].append((0, 0, 0)); V['DN'].append((0, 0, 0)); V['S'].append(sid); V['A'].append((np.cos(w) * .5, i / (n - 1)))
            for i in range(e - seg):
                for j in range(sides): p = base + i * (sides + 1) + j; I.extend([[p, p + 1, p + sides + 1], [p + 1, p + sides + 2, p + sides + 1]])
            count[0] += (e - seg + 1) * (sides + 1); seg = e
        return sid
    wp = D['wrap'].reshape(-1, 3); ww = out['wrap'][1].reshape(-1, NB); wt = Tree(wp); fw = Field(np.r_[strew(P, F[DRESS])[0], wp]); of = lambda X: ww[wt.query(X)[1]]
    n = 37; th = .30 + np.linspace(0, 1, n) * TAU; dirs = np.c_[np.sin(th), 0 * th, np.cos(th)]; y = 1.150 + .010 * np.cos(th * 2) - .020 * np.exp(-(((th - .30 + np.pi) % TAU - np.pi) / .35) ** 2); L = fw.ray(np.c_[0 * th, y, 0 * th - .01], dirs, .013); r = nd.gaussian_filter1d(np.linalg.norm((L - A(0, 0, -.01))[:-1, [0, 2]], axis=1), 1, mode='wrap'); r = np.r_[r, r[:1]]; L[:, 0] = np.sin(th) * r; L[:, 2] = np.cos(th) * r - .01
    tube(L, np.tile(A(0, 1, 0), (n, 1)), .0135, of(L), 4, 'rope')
    def end(t0, down, lean, knot): # it hangs down over the cloth
        m = 7; k = np.linspace(0, 1, m); a = t0 + lean * k; o = np.c_[0 * k, 1.135 - down * k, 0 * k - .01]; X = fw.ray(o, np.c_[np.sin(a), 0 * a, np.cos(a)], .014); X[0] = L[0] + (X[1] - L[0]) * .02; return X, 1 + .55 * np.exp(-((k - knot) / .10) ** 2)
    E1, t1 = end(.30, .30, .10, .02); E2, t2 = end(.27, .21, -.16, .90); up = np.tile(A(1, 0, 0), (7, 1)); s1 = tube(E1, up, .0115, of(E1), 4, 'rope', thin=t1); s2 = tube(E2, up, .0115, of(E2), 4, 'rope', thin=t2)
    m = 10; o = E1[-1]; nrm = fw.way(o[None])[0]; side = unit(np.cross(A(0, 1, 0), nrm)); dn = -unit(A(0, 1, 0) - nrm * nrm[1]); a = np.linspace(.0, .86, m) * TAU - 1.9; ring = o + nrm * .012 + dn * .036 + (np.cos(a)[:, None] * -dn * .040 + np.sin(a)[:, None] * side * .026); tube(ring, np.tile(nrm, (m, 1)), .0085, np.repeat(of(o[None]), m, 0), 4, 'iron', tile=m - 1)
    V = {k: np.array(v, float) for k, v in V.items()}; V['K'] = np.array([strips.count(k) for k in ('wrap', 'shawl', 'hood')]); V['S'][V['S'] == s2] = s1; V['S'][V['S'] > s1] = s1; I = np.array(I); keep = (np.linalg.norm(np.cross(V['P'][I[:, 1]] - V['P'][I[:, 0]], V['P'][I[:, 2]] - V['P'][I[:, 0]]), axis=1) > 1e-9); I = I[keep]; print('light:', len(V['P']), 'points,', len(I), 'triangles,', int(V['S'].max()) + 1, 'strips; nearest to her', round(field.at(V['P']).min() * 100, 1), 'cm'); np.savez_compressed(f'{WORK}/light.npz', I=I, **V); return V, I

# ------------------------------------------------------------------ paint
hexa = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); mix = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
def ramp(v, *c): c = np.array([hexa(x) for x in c]); x = np.clip(v, 0, 1) * (len(c) - 1); i = np.minimum(x.astype(int), len(c) - 2); return c[i] + (c[i + 1] - c[i]) * (x - i)[..., None]
def cloud(h, w, fy, fx, seed, ring=True, oct=3): # soft patches, closed round
    r = np.random.default_rng(seed); o = np.zeros((h, w)); s = 0
    for k in range(oct): gy, gx = max(2, int(fy * 2 ** k)), max(2, int(fx * 2 ** k)); g = r.random((gy + 3, gx)); y, x = np.meshgrid(np.linspace(0, gy, h) + 1, np.linspace(0, gx, w, endpoint=False), indexing='ij'); o += nd.map_coordinates(np.c_[g, g[:, :4]] if ring else np.c_[g, g[:, ::-1][:, :4]], [y, x], order=2, mode='wrap' if ring else 'nearest') / 1.7 ** k; s += 1 / 1.7 ** k
    o /= s; return np.clip(.5 + (o - o.mean()) / (o.std() * 4 + 1e-9), 0, 1)
def base(name, X, ring):
    x, y, w, h = BOX[name]; r, c = np.meshgrid(np.linspace(0, X.shape[0] - 1, h * 2), np.linspace(0, X.shape[1] - (0 if ring else 1), w * 2), indexing='ij'); Q = finer(X, ring, r, c); du, dv = np.gradient(Q, axis=1), np.gradient(Q, axis=0); n = unit(np.cross(dv, du)); f = lambda M, k: np.stack([nd.gaussian_filter(M[..., j], k, mode=('nearest', 'wrap' if ring else 'nearest')) for j in range(3)], -1); big = unit(f(n, 26)); cut = ((Q - f(Q, 16)) * big).sum(-1); fine = ((Q - f(Q, 6)) * big).sum(-1); t = unit(du); up = unit(-dv); slope = (n * up).sum(-1) * 0 + ((n - big) * (up * .55 + t * .62)).sum(-1)
    half = lambda M: M.reshape(h, 2, w, 2, *M.shape[2:]).mean((1, 3)); return half(Q), half(slope), np.clip(half(cut) / .016, -1, 1), np.clip(half(fine) / .004, -1, 1), np.linalg.norm(half(du), axis=-1) * 2, np.linalg.norm(half(dv), axis=-1) * 2
def patch(col, a, at, size, turn, paint, gu, gv, seed, h, w): # a rag sewn on with rough stitches; at: part of the box; size in metres
    y, x = np.mgrid[0:h, 0:w]; cy, cx = at[1] * h, at[0] * w; iy, ix = int(cy), int(cx); dx = (x - cx) * gu[iy, ix]; dy = (y - cy) * gv[iy, ix]; c, s = np.cos(turn), np.sin(turn); X, Y = dx * c + dy * s, -dx * s + dy * c; n = .006 * (cloud(h, w, 9, 22, seed) - .5) * 4; bend = .10 * X * Y / max(size); d = np.maximum(np.abs(X + bend) - size[0] / 2, np.abs(Y) - size[1] / 2) + n; inn = ss(.003, -.003, d); shadow = ss(.020, .0, d) * (1 - inn)
    v = .52 + .5 * (cloud(h, w, 5, 14, seed + 3) - .5) + .16 * np.sin(X * 330) * .5 + .10 * np.sin(Y * 300) * .5; col = mix(col, col * .60, shadow * .8); col = mix(col, ramp(v, *paint), inn); col = mix(col, col * 1.22, ss(-.010, -.004, d) * inn * .8)
    along = np.where(np.abs(X) - size[0] / 2 > np.abs(Y) - size[1] / 2, Y, X); st = ss(.0045, .002, np.abs(along / .030 - np.round(along / .030)) * .030) * ss(.013, .009, np.abs(d + .004)); return mix(col, hexa('#e6d8bd'), st * .92)
def paint(D):
    im = np.zeros((S, S, 3)); al = np.ones((S, S)); lit = lambda C, sl, cv, fi: C * (1 + .30 * np.clip(sl, -.8, 1) + .17 * cv + .10 * fi)[..., None]
    for name, cols in (('wrap', ('#747176', '#9d9a9b', '#bcb7b2', '#dcd7cd')), ('shawl', ('#4a3d39', '#725f57', '#957f72', '#bca694')), ('hood', ('#4a3d39', '#725f57', '#957f72', '#bca694'))):
        ring = name != 'hood'; Q, sl, cv, fi, gu, gv = base(name, D[name], ring); x, y, w, h = BOX[name]; k = {'wrap': 1, 'shawl': 2, 'hood': 3}[name]; v_ = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); u_ = np.linspace(0, 1, w)[None] * np.ones((h, 1))
        v = .52 + .34 * (cloud(h, w, 5, 13, k) - .5) + .16 * sl + .12 * cv
        if name == 'wrap': v += .13 * (cloud(h, w, 3, 150, 11, oct=1) - .5) + .13 * (cloud(h, w, 60, 8, 12, oct=1) - .5) - .16 * ss(.72, 1, v_)
        else: v += .12 * (cloud(h, w, 4, 70, 21 + k, oct=2) - .5) + .085 * np.sin(v_ * h * 1.57) * np.sin(u_ * w * 1.05 + np.floor(v_ * h / 2) * 1.5) + .05 * np.sin(v_ * h * .39 + .6 * np.sin(u_ * 40)) - .10 * ss(.8, 1, v_) * ring
        C = ramp(v, *cols); C = mix(C, C * hexa('#c9b4d8') * 1.12, ss(.15, -.8, cv) * .45) # the hollows lean to violet
        jag = cloud(h, w, 2, 46, 31 + k)[0] * .5 + cloud(h, w, 2, 15, 35 + k)[0] * .5 if ring else None
        if name == 'wrap':
            e = u_ - (.585 + .045 * np.sin(v_ * 2.2) + .012 * np.sin(v_ * 9)); C = mix(C, C * .60, ss(.0, .004, e) * ss(.016, .004, e)); C = mix(C, C * 1.22 + .02, ss(-.012, -.002, e) * ss(.001, -.001, e)); q = ss(.002, .0008, np.abs(e + .007)) * (np.sin(v_ * 260) > .1); C = mix(C, hexa('#e3d6ba'), q * .75) # one edge lies over the other
            C = patch(C, None, (.435, .55), (.17, .15), .16, ('#5e2f2a', '#8d4a3d', '#b36a52'), gu, gv, 5, h, w); C = patch(C, None, (.655, .78), (.20, .16), -.12, ('#33455a', '#56697c', '#8497a3'), gu, gv, 6, h, w); band = ss(.13, .02, v_) * .35; C = mix(C, C * .62, band)
        if name == 'shawl': C = patch(C, None, (.335, .60), (.13, .12), -.22, ('#7a5a26', '#a98240', '#cfa95e'), gu, gv, 7, h, w)
        if ring:
            deep = 1 - (.012 + (.055 if name == 'wrap' else .085) * jag ** 1.6 + .10 * (cloud(h, w, 2, 26, 41 + k)[0] > .74) * jag); d = v_ - deep[None]; C = mix(C, C * 1.32 + .03, ss(-.045, -.004, d) * .55); C = mix(C, C * .72, ss(-.10, -.045, d) * ss(-.02, -.05, d) * .5); thread = (np.abs(((u_ * w) % 5) - 2.5) < .8) & (d < .035 * cloud(h, w, 2, 90, 51)[0] * 2); a = (d < 0) | thread
            for i, (cx, top) in enumerate(((.13, .70), (.47, .80), (.62, .74), (.87, .82)) if name == 'wrap' else ((.21, .66), (.56, .72), (.79, .62))): t = np.clip((v_ - top) / (1 - top), 0, 1); a &= ~((np.abs(u_ - cx - .006 * np.sin(v_ * 21 + i)) < .0085 * t ** .8 + 1e-4) & (v_ > top)); C = mix(C, C * 1.25, (np.abs(u_ - cx) < .0085 * t + .004) * (v_ > top - .02) * .5)
        else:
            a = np.ones((h, w), bool); eb = np.minimum(u_, 1 - u_) * 1.5; C = mix(C, C * 1.28 + .02, ss(.030, .008, eb) * .7); C = mix(C, C * .6, ss(.045, .030, eb) * ss(.024, .036, eb) * .6); q = ss(.004, .0015, np.abs(eb - .036)) * (np.sin(v_ * 190) > .15); C = mix(C, hexa('#cdb497'), q * .7); C = mix(C, C * .66, ss(.05, 0, v_) * .5 + ss(.965, .995, v_) * .5)
        im[y:y + h, x:x + w] = np.clip(lit(C, sl, cv, fi), 0, 1); al[y:y + h, x:x + w] = a
    x, y, w, h = BOX['rope']; v_, u_ = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); s_ = np.abs(np.sin((u_ * 9 + v_ * 2) * np.pi)); im[y:y + h, x:x + w] = ramp(.10 + .75 * s_ ** .7 + .2 * (cloud(h, w, 3, 40, 61) - .5), '#4c3522', '#8a6840', '#b8935c', '#dcc08a')
    x, y, w, h = BOX['iron']; v_, u_ = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); im[y:y + h, x:x + w] = mix(ramp(.45 + .5 * (cloud(h, w, 4, 12, 62) - .5) + .25 * np.cos(v_ * TAU), '#26272e', '#494d5a', '#7d8494', '#b9c2cf'), hexa('#8a4f34'), ss(.62, .8, cloud(h, w, 4, 10, 63)) * .7)
    solid = nd.binary_dilation(al > .5, iterations=1) & (im.sum(-1) > 0); i = nd.distance_transform_edt(im.sum(-1) == 0, return_distances=False, return_indices=True); im = im[i[0], i[1]]; return im, al

def pack(V, I, im, al):
    n = len(V['P']); lo, hi = np.minimum(V['P'].min(0), V['D'].min(0)), np.maximum(V['P'].max(0), V['D'].max(0)); q = lambda X: np.round((X - lo) / (hi - lo) * 65535).astype('<u2'); W4 = np.argsort(-V['W'], 1)[:, :4]; w = np.take_along_axis(V['W'], W4, 1); w /= w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    b = io.BytesIO(); Image.fromarray(np.dstack([np.round(im * 255), np.round(al * 255)]).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=84, alpha_quality=100, method=6, exact=True); pic = b.getvalue()
    def cols(M): M = np.asarray(M); return b''.join((np.diff(M[:, j].astype(np.int64), prepend=0) & (0xffff if M.dtype.itemsize == 2 else 0xff)).astype(M.dtype.newbyteorder('<')).tobytes() for j in range(M.shape[1]))
    raw = [('position', q(V['P'])), ('down', q(V['D'])), ('uv', np.round(V['U'] * 65535).astype('<u2')), ('normal', np.round(unit(V['N']) * 127).astype(np.int8)), ('downN', np.round(V['DN'] * 127).astype(np.int8)), ('skinIndex', W4.astype(np.uint8)), ('skinWeight', w8.astype(np.uint8)), ('strip', V['S'].astype(np.uint8)[:, None]), ('feather', np.round(V['A'] * 127).astype(np.int8)), ('index', I.astype('<u2'))]
    body_ = b''.join(cols(np.ascontiguousarray(M)) for _, M in raw); z = gzip.compress(body_, 9, mtime=0); head = json.dumps(dict(v=n, f=len(I), lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi], strips=int(V['S'].max()) + 1, kinds=[int(k) for k in V['K']], parts=[[k, int(M.shape[1]), M.dtype.itemsize, int(M.dtype.kind == 'i')] for k, M in raw], body=len(z), picture=len(pic)), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 8) % 4)
    o = b'RAG1' + struct.pack('<I', len(head)) + head + z + pic; open(f'{WEB}/assets/snow_rags.pack', 'wb').write(o); Image.fromarray((np.dstack([im, al]) * 255).astype(np.uint8), 'RGBA').save(f'{WORK}/paint.png'); print('pack:', len(o), 'bytes; shape', len(z), 'picture', len(pic))

if __name__ == '__main__':
    D = cloth() if FROM == 'cloth' else dict(np.load(f'{WORK}/cloth.npz'))
    if '--back' in sys.argv: low = D['shawl'][0][np.round(np.interp((np.pi + np.linspace(-1, 1, 97) * np.pi * .86 + np.pi) % TAU - np.pi, -np.pi + (np.arange(168) + .5) * TAU / 168, np.arange(168.))).astype(int) % 168]; D['down'] = back(D, Field(np.r_[strew(P, F)[0], D['shawl'].reshape(-1, 3)]), low, np.linspace(-1, 1, 97)); np.savez_compressed(f'{WORK}/cloth.npz', **D) # only the roll in her neck again
    if FROM == 'paint': z = dict(np.load(f'{WORK}/light.npz')); I = z.pop('I'); V = z
    else: V, I = light(D)
    pack(V, I, *paint(D))
