"""WOLKENTUIN / the winter tale: the poor clothes over Eira. A wool shawl with a hood, a sackcloth dress to under her arms, a rope with a cut link of chain.
Everything is our own: the cloth really falls on her own surface as she stands (a small cloth simulation in numpy, no generator, nothing from outside),
its folds are painted into one picture, and every knot of the net hangs on the same 41 bones as she does. Eira herself is only read, never written.
    python art/sky/snow/rags.py [work folder] [--from cloth|light|paint]      (numpy, scipy, Pillow)   ->  web/sky/assets/snow_rags.pack
Work: body as she stands (rags_stand.json: her bones in the game, standing still) -> field (how far to her) -> cloth -> three light nets, and for every knot
the places of her own skin that may never come through it -> paint -> pack. The game (echo/snow/people.js) lets the nets hang anew in every picture."""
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

STAND = np.array(json.load(open(os.path.join(HERE, 'rags_stand.json')))).reshape(NB, 4, 4)
for n, k in (('h1', .58), ('h2', .42), ('h3', .46)): STAND[B[n], 0] *= k # the locks at her sides lie under the wool as long as it is there (people.js, TUCK)
MOVES = [] # how she stands, walks, runs, sits, bends and reaches: from there the recipe knows what comes nearest to the cloth
for v in json.load(open(os.path.join(HERE, 'rags_moves.json'))).values():
    M = np.zeros((NB, 4, 4)); M[:, :, :3] = np.array(v).reshape(NB, 4, 3); M[:, 3, 3] = 1
    for n, k in (('h1', .58), ('h2', .42), ('h3', .46)): M[B[n], 0] *= k
    MOVES.append(np.einsum('bij,bjk->bik', np.linalg.pinv(STAND), M)) # from standing to there, for rows of numbers
P = np.einsum('ij,jkl,ik->il', FULL, STAND, np.c_[P, np.ones(len(P))])[:, :3] # from here on: as she stands in the game, arms down
UA = FULL[:, [B['ual'], B['uar']]].sum(1); BODY = (AR[F] < .3).all(1) & (UA[F] < .5).all(1) & (HAIR[F] < .3).all(1)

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
    R, C = D['hood'].shape[:2]; t = np.linspace(0, 1, R)[:, None]; fr = np.abs(e)[None]; ph = np.pi + e[None] * np.pi * FRONT * (1 - .60 * ss(.30, 1, t)); drop = .235 - .150 * fr ** 1.5; y = low[None, :, 1] - .004 + .060 * np.sin(np.pi * np.clip(t / .42, 0, 1)) * (1 - .45 * fr) - drop * ss(.26, 1, t) ** .9 + .010 * np.sin(e[None] * 23) * ss(.2, .6, t)
    q = np.stack([0 * y * np.ones_like(ph), y * np.ones_like(ph), 0 * ph - .035], -1).reshape(-1, 3); d = np.stack([np.sin(ph), 0 * ph, np.cos(ph)], -1).reshape(-1, 3); r = np.linalg.norm(fh.ray(q, d, .02, .36) - q, axis=1).reshape(R, C); lid = np.linalg.norm((low - A(0, 0, -.035))[:, [0, 2]], axis=1)[None]; r = np.maximum.accumulate(np.maximum(r, lid * ss(.0, .1, t)), 0) ; r = nd.maximum_filter(np.minimum(r, .265), (3, 5)); r = nd.gaussian_filter(r, (3, 4), mode='nearest')
    r += (.030 * np.sin(np.pi * np.clip((t - .04) / .60, 0, 1)) + .010) * (1 - .35 * fr) + .011 * (np.sin(e[None] * 31 + t * 5) + .7 * np.sin(e[None] * 17 - t * 7)) * ss(.15, .5, t) * (1 - .7 * fr); X = np.stack([np.sin(ph) * r, y * np.ones_like(ph), np.cos(ph) * r - .035], -1); k = ss(0, .10, t)[..., None]; X = low[None] * (1 - k) + X * k; X = soft(X, 3, False); X[0] = low; return X

FRONT = .93; HC = 97; neck_at = lambda e: np.round(np.interp((np.pi + e * np.pi * FRONT + np.pi) % TAU - np.pi, -np.pi + (np.arange(168) + .5) * TAU / 168, np.arange(168.))).astype(int) % 168
def collar(D): # where the hood begins: 2 cm down on the shawl, over it
    X = D['shawl']; N = net_normals(calm(X, 1.4, 1.6, True), True); i = neck_at(np.linspace(-1, 1, HC)); q = X[3] + N[3] * .009; return nd.gaussian_filter1d(q[i], 1.5, axis=0, mode='nearest')
def cloth():
    """angle th: 0 in front, to her left; sheets are rows from above to below, columns round her, seam at the back"""
    pts, _ = strew(P, F); D = {}; trunk, _ = strew(P, F[BODY]); T0 = time.time(); fs = Field(trunk); print('field', round(time.time() - T0, 1))
    # the sack: close round her from under the arms to the waist, then wide over the skirt
    C, R = 168, 72; th = -np.pi + (np.arange(C) + .5) * TAU / C; dirs = np.c_[np.sin(th), 0 * th, np.cos(th)]; ys = 1.365 - 1.24 * np.linspace(0, 1, R); wa = int(np.argmin(abs(ys - 1.15)))
    X = np.stack([fs.ray(np.c_[0 * th, 0 * th + y, 0 * th - .01], dirs, .012 if y > 1.15 else .024) for y in ys]); r = np.linalg.norm((X - A(0, 0, -.01))[..., [0, 2]], axis=-1); r = nd.maximum_filter1d(r, 5, axis=1, mode='wrap'); r[wa:] = np.maximum.accumulate(r[wa:], axis=0); r = nd.gaussian_filter(r, (1.2, 2.5), mode=('nearest', 'wrap')); X[..., 0] = np.sin(th) * r; X[..., 2] = np.cos(th) * r - .01
    dn = np.clip((np.arange(R) - wa) / (R - 1 - wa), 0, 1); full = 1.03 + .30 * ss(.2, 1, dn); base = nd.gaussian_filter(r, (2, 9), mode=('nearest', 'wrap')) * TAU / C; ru = base * full[:, None]; low = .035 * wob(th, 1, 2, 5); slope = np.linalg.norm(np.diff(X, axis=0), axis=-1); rv = np.r_[slope, slope[-1:]] * (1 - low[None] * .5)
    X = X + dirs[None] * (.004 * wob(th, 1, 13, 21) * ss(1, .6, np.arange(R) / wa)[:, None] + (.012 + .02 * dn[:, None] * (1 + wob(th, 3, 11, 17, 23))[None]) * (dn > 0)[:, None])[..., None]; pin = np.zeros((R, C)); pin[:wa + 1] = 1; D['wrap'] = fall(X, ru, rv, fs, True, pin, .022, 150, 20, say='wrap'); D['wrap'][..., 1] = np.maximum(D['wrap'][..., 1], .035)
    # the shawl: a part of a round, from the neck; longest behind and at her right in front, one end is thrown over her left shoulder
    belt = D['wrap'][wa - 1:wa + 3] + dirs[None] * .026; fb = Field(np.r_[pts, D['wrap'].reshape(-1, 3), belt.reshape(-1, 3)]); C, R = 168, 60; neck = 1.515 - .030 * np.cos(th); X0 = fb.ray(np.c_[0 * th, neck, 0 * th - .035], dirs, .02, .32); r0 = nd.gaussian_filter1d(np.linalg.norm((X0 - A(0, 0, -.035))[:, [0, 2]], axis=1), 4, mode='wrap'); r0 = np.minimum(r0, .155 + .125 * ss(.1, -.75, np.cos(th)))
    L = .345 + .225 * ss(.1, -.9, np.cos(th)) + .09 * np.sin(th) ** 2 + .075 * np.exp(-((th + .55) / .45) ** 2) + .010 * wob(th, 2, 3, 7); s = np.linspace(0, 1, R)[:, None]; rr = r0[None] + s * L[None]
    X = np.stack([np.sin(th) * rr, neck[None] + .015 + .10 * s * (1 - s) - .10 * s + .010 * s * wob(th, 5, 9, 14), np.cos(th) * rr - .035], -1); ru = (r0[None] * 1.02 + s * L[None] * .74) * TAU / C; rv = np.broadcast_to(L / (R - 1), (R, C)).copy(); pin = np.zeros((R, C)); pin[0] = 1; X = fall(X, ru, rv, fb, True, pin, .020, 230, 22, say='shawl')
    X = calm(X, 2.2, 2.4, True); N = net_normals(calm(X, 3, 4, True), True); q = X - A(.150, 1.47, 0); al = -q[..., 0] * .66 - q[..., 1] * .75; ac = q[..., 0] * .75 - q[..., 1] * .66 + .9 * np.maximum(al, 0) ** 2; D['shawl_c'] = ac # along the folds, across the folds
    fr = ss(-.35, .75, np.cos(th))[None]; z = ac / .125 + .16 * np.sin(ac * 17 + 1) + .10 * np.sin(al * 9); ridge = (.5 + .5 * np.cos(TAU * z)) ** 1.3 - .42; bk = np.abs(np.cos(th * 5.5 + .9 * s + .4)) ** .8 - .55
    X = X + N * (fr * ss(.02, .20, al) * ss(.62, .40, al) * .026 * ridge + fr * .011 * ss(-.012, .012, -(ac - .050)) * ss(0, .06, al) + (1 - fr) * .017 * bk * ss(.18, .7, s))[..., None]; d = fb.at(X.reshape(-1, 3)).reshape(R, C); X = X + N * (np.maximum(.014 - d, 0) * ss(0, .03, s))[..., None]; D['shawl'] = X
    # the hood: from the left of the face round behind to the right; above, both sides are sewn together along a ridge
    bald, _ = strew(P, F[~((HAIR[F] > .3).any(1) & (P[F][..., 1] < 1.56).any(1))]); fh = Field(np.r_[bald, D['shawl'].reshape(-1, 3)]); C, R = HC, 49; e = np.linspace(-1, 1, C); t = np.linspace(0, 1, R)[:, None]; low = collar(D); fr = np.abs(e) # 0 at the back, 1 at the face
    kn = [0, .3, .62, .80, .91, 1]; at = lambda *v: nd.gaussian_filter1d(np.interp(fr, kn, v), 2, mode='nearest')
    ridge = np.stack([0 * e, at(1.690, 1.790, 1.850, 1.852, 1.812, 1.697), at(-.245, -.185, -.06, .035, .098, .150)], 1); mid = np.stack([-np.sign(e) * at(0, .105, .158, .156, .146, .128), at(1.58, 1.60, 1.62, 1.625, 1.625, 1.62), at(-.285, -.235, -.09, .015, .065, .104)], 1); mid[C // 2, 0] = 0 # over the crown, and down again before it: the brim hides the points, not her braid
    q = np.clip((t - .42) / .58, 0, 1) * np.pi / 2; k = ss(0, .42, t); up = np.stack([mid[None, :, 0] * np.cos(q) ** .62, mid[None, :, 1] + (ridge - mid)[None, :, 1] * np.sin(q), mid[None, :, 2] + (ridge - mid)[None, :, 2] * (1 - np.cos(q))], -1); X = np.where((t < .42)[..., None], low[None] * (1 - k[..., None]) + mid[None] * k[..., None], up); X = soft(X, 2, False); X[0] = low; X[-1] = ridge
    m = np.maximum(np.linalg.norm(np.diff(X, axis=1), axis=-1), .002); ru = np.c_[m, m[:, -1:]] * 1.03; mv = np.linalg.norm(np.diff(X, axis=0), axis=-1); rv = np.r_[mv, mv[-1:]] * 1.03; pin = np.zeros((R, C)); pin[0] = 1; pin[-1] = 1; keep = .02 + .16 * ss(.72, 1, fr)[None] * np.ones((R, 1)) + .06 * ss(.8, 1, t); D['hood'] = fall(X, ru, rv, fh, False, pin, .014, 130, 20, hold=(X, keep), say='hood')
    D['down'] = back(D, fh, low, e); np.savez_compressed(f'{WORK}/cloth.npz', **D); return D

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
        if kind == 'shawl': [give('fa' + q, 'ua' + q, .65) for q in 'lr']; give('head', 'chest'); ok = np.ones(len(F), bool)
        else:
            for q in 'lr': give('ua' + q, 'chest'); give('fa' + q, 'chest')
            ok = (AR[F] < .1).all(1) & (HAIR[F] < .1).all(1) & (P[F][..., 1] < 1.42).all(1)
            for n in ('h1', 'h2', 'h3', 'h4', 'head'): give(n, 'hips')
        q, w = strew(P, F[ok], .009, T); NEAR[kind] = Tree(q), w
    tree, w = NEAR[kind]; d, i = tree.query(X.reshape(-1, 3), k=28); g = np.exp(-(d / (d[:, :1] + .022)) ** 2 * 1.4); O = np.einsum('ij,ijk->ik', g, w[i]) / g.sum(1, keepdims=True); return soft(O.reshape(*X.shape[:2], NB), turns, ring)

HEAD = B['head']; CHEST = B['chest']; NETS = dict(wrap=(14, 42), shawl=(10, 42), hood=(10, 25))
def light(D):
    """the few knots that the game moves: three nets, what each hangs on, and which places of her own (or of the net below) must stay under it"""
    field = Field(strew(P, F)[0]); nets = {}; GIVE = FULL / FULL.sum(1, keepdims=True); SP, SW = strew(P, F, .034, GIVE); SP, SW = np.r_[P, SP], np.r_[GIVE, SW]; part = lambda n: SW[:, [B[x] for x in n.split()]].sum(1)
    def off(X, ring, f, least, most=.024): # the straight lines between the few points may not cut into her
        G0 = X.copy(); G = X.copy()
        for _ in range(16):
            Q = np.concatenate([G, G[:, :1]], 1) if ring else G; r_, c_ = Q.shape[:2]; push = np.zeros_like(G); num = np.zeros(G.shape[:2])
            for a in np.linspace(0, 1, 5):
                for b in np.linspace(0, 1, 5):
                    X_ = (Q[:-1, :-1] * (1 - a) + Q[1:, :-1] * a) * (1 - b) + (Q[:-1, 1:] * (1 - a) + Q[1:, 1:] * a) * b; q = X_.reshape(-1, 3); h = np.maximum(least - f.at(q), 0).reshape(X_.shape[:2]); m = f.way(q).reshape(X_.shape) * h[..., None]
                    for di, dj, k in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)): jj = (np.arange(c_ - 1) + dj) % G.shape[1]; np.add.at(push, (np.arange(r_ - 1)[:, None] + di, jj[None]), m * k); np.add.at(num, (np.arange(r_ - 1)[:, None] + di, jj[None]), k * (h > 0))
            G = G + push / np.maximum(num, .6)[..., None] * .7; e = G - G0; l = np.linalg.norm(e, axis=-1, keepdims=True); G = G0 + e * np.minimum(1, most / np.maximum(l, 1e-9))
        return G
    pick = lambda X, n: X[np.round(np.linspace(0, X.shape[0] - 1, NETS[n][0])).astype(int)][:, ::4]
    skin = strew(P, F[BODY])[0]; w = off(pick(calm(D['wrap'], .8, .9, True), 'wrap'), True, Field(skin), .021, .035); WE = pick(hang(D['wrap'], 'wrap', True, 14), 'wrap'); nets['wrap'] = (w, WE)
    s = off(pick(calm(D['shawl'], .7, .8, True), 'shawl'), True, Field(np.r_[strew(P, F)[0], D['wrap'].reshape(-1, 3), D['wrap'][np.abs(D['wrap'][..., 1] - 1.145) < .02] * A(1.17, 1, 1.17)]), .014, .030); fullW = hang(D['shawl'], 'shawl', True, 60); nets['shawl'] = (s, pick(fullW, 'shawl'))
    R, C = D['hood'].shape[:2]; Y = off(pick(calm(D['hood'], .8, .9, False), 'hood'), False, field, .010, .012); Z = off(pick(calm(D['down'], .8, 1, False), 'hood'), False, Field(np.r_[strew(P, F)[0], D['shawl'].reshape(-1, 3)]), .012, .03); Y[0] = Z[0] = D['hood'][0, ::4]
    Y[-1, :, 0] = 0; Y[-1] = (Y[-1] + Y[-1, ::-1]) / 2; t = np.linspace(0, 1, NETS['hood'][0])[:, None]; k = ss(.02, .42, t) * np.ones((1, 25)); wn = fullW[3][neck_at(np.linspace(-1, 1, C))][::4]; WH = wn[None] * (1 - k)[..., None]; WH[..., HEAD] += k; nets['hood'] = (Y, WH)
    # which of her own places can come through: each belongs to one mesh of a net, and to one place in that mesh
    away = {'wrap': part('ual uar fal far hal har fil fir sll slr head h1 h2 h3 h4 thl thr shl shr ftl ftr prl prr eyes joy smile talk brow vis') < .35, 'shawl': part('hal har fil fir sll slr head prl prr eyes joy smile talk brow vis thl thr shl shr ftl ftr') < .35}; own = []; under = []; first = 0
    for n in ('wrap', 'shawl'):
        X = nets[n][0]; R, C = X.shape[:2]; N = net_normals(X, True); Q = np.concatenate([X, X[:, :1]], 1); M = np.concatenate([N, N[:, :1]], 1); g = (np.arange(8) + .5) / 8; u, v = np.meshgrid(g, g); mixed = lambda Z: sum(Z[di:R - 1 + di, dj:C + dj][:, :, None, None] * (abs(1 - di - v) * abs(1 - dj - u))[None, None, :, :, None] for di in (0, 1) for dj in (0, 1)); S_ = mixed(Q).reshape(-1, 3); T_ = unit(mixed(M).reshape(-1, 3)); ok = np.where(away[n] & (SP[:, 1] > (.03 if n == 'wrap' else 1.0)))[0]; d, i = Tree(S_).query(SP[ok]); e = SP[ok] - S_[i]; h = (e * T_[i]).sum(1); side = np.linalg.norm(e - h[:, None] * T_[i], axis=1); good = (h > -.075) & (h < .05) & (side < .03); cell = i // 64; keep = []; far = []
        there = lambda Z, W_, M: np.einsum('ij,jkl,ik->il', W_, M, np.c_[Z, np.ones(len(Z))], optimize=True)[:, :3]; WN = nets[n][1].reshape(-1, NB); cr, cc = cell // C, cell % C; uu, vv = (i % 64 % 8 + .5) / 8, (i % 64 // 8 + .5) / 8; four = [((cr + a) * C + (cc + b) % C, abs(1 - a - vv) * abs(1 - b - uu)) for a in (0, 1) for b in (0, 1)]
        for M in MOVES: GO = there(X.reshape(-1, 3), WN, M); NZ = net_normals(GO.reshape(R, C, 3), True).reshape(-1, 3); q = there(SP[ok], SW[ok], M); far.append(((q - sum(GO[a] * w_[:, None] for a, w_ in four)) * unit(sum(NZ[a] * w_[:, None] for a, w_ in four))).sum(1))
        far = np.array(far); far[far > .15] = -9
        for c in np.unique(cell[good]): k = np.where(good & (cell == c))[0]; best = [k[np.argmax(h[k])]] + [k[np.argmax(f[k])] for f in far[np.argsort(-far[:, k].max(1))]]; keep += list(dict.fromkeys(best + list(k[np.argsort(-h[k])][:5])))[:6 if n == 'wrap' else 4]
        for k in keep: c = cell[k]; own.append(ok[k]); under.append([first + (c // C) * C + c % C, int(i[k] % 64)])
        first += R * C
    own = np.array(own); print('light:', {k: v[0].shape[:2] for k, v in nets.items()}, 'places of her own:', len(own), '; nearest to her', round(min(field.at(v[0].reshape(-1, 3)).min() for v in nets.values()) * 100, 1), 'cm')
    # the rope round her waist, two ends, and a link of chain that was cut
    V = dict(P=[], N=[], U=[], S=[]); I = []; fw = Field(np.r_[skin, w.reshape(-1, 3)]); cnt = [0]
    def tube(path, up, rad, sides, name, tile=TILE, thin=None, part=0):
        n = len(path); T = unit(np.gradient(path, axis=0)); a = unit(up - T * (up * T).sum(1, keepdims=True)); b = np.cross(T, a); seg = 0
        while seg < n - 1:
            e = min(n - 1, seg + tile); base = cnt[0]
            for i in range(seg, e + 1):
                for j in range(sides + 1): z = j / sides * TAU; o = np.cos(z) * a[i] + np.sin(z) * b[i]; V['P'].append(path[i] + o * rad * (1 if thin is None else thin[i])); V['N'].append(o); V['U'].append(place('iron' if name == 'iron' else 'rope', (i - seg) / tile, j / sides)); V['S'].append(part)
            for i in range(e - seg):
                for j in range(sides): p = base + i * (sides + 1) + j; I.extend([[p, p + 1, p + sides + 1], [p + 1, p + sides + 2, p + sides + 1]])
            cnt[0] += (e - seg + 1) * (sides + 1); seg = e
    n = 29; th = .30 + np.linspace(0, 1, n) * TAU; dirs = np.c_[np.sin(th), 0 * th, np.cos(th)]; y = 1.140 + .010 * np.cos(th * 2) - .020 * np.exp(-(((th - .30 + np.pi) % TAU - np.pi) / .35) ** 2); L = fw.ray(np.c_[0 * th, y, 0 * th - .01], dirs, .022); r = nd.gaussian_filter1d(np.linalg.norm((L - A(0, 0, -.01))[:-1, [0, 2]], axis=1), 1, mode='wrap'); r = np.r_[r, r[:1]]; L[:, 0] = np.sin(th) * r; L[:, 2] = np.cos(th) * r - .01
    tube(L, np.tile(A(0, 1, 0), (n, 1)), .0135, 3, 'rope', tile=4)
    def end(t0, down, lean, knot): # it hangs down over the cloth
        m = 7; k = np.linspace(0, 1, m); a = t0 + lean * k; o = np.c_[0 * k, 1.130 - down * k, 0 * k - .01]; X = fw.ray(o, np.c_[np.sin(a), 0 * a, np.cos(a)], .026); X[0] = L[0] + (X[1] - L[0]) * .02; return X, 1 + .55 * np.exp(-((k - knot) / .10) ** 2)
    E1, t1 = end(.30, .34, .10, .02); E2, t2 = end(.27, .25, -.16, .90); up = np.tile(A(1, 0, 0), (7, 1)); tube(E1, up, .0115, 3, 'rope', thin=t1); tube(E2, up, .0115, 3, 'rope', thin=t2)
    m = 9; o = E1[-1]; nrm = fw.way(o[None])[0]; side = unit(np.cross(A(0, 1, 0), nrm)); dn = -unit(A(0, 1, 0) - nrm * nrm[1]); a = np.linspace(.0, .86, m) * TAU - 1.9; ring = o + nrm * .010 + dn * .036 + (np.cos(a)[:, None] * -dn * .040 + np.sin(a)[:, None] * side * .026); tube(ring, np.tile(nrm, (m, 1)), .0085, 3, 'iron', tile=m - 1)
    f = sum((R - 1) * (C if n != 'hood' else C - 1) * 2 for n, (R, C) in NETS.items()) + len(I); print(f, 'triangles'); o = dict(I=np.array(I), under=np.array(under), ownP=SP[own], ownW=SW[own], down=Z, **{k: np.array(v, float) for k, v in V.items()}, **{'X' + k: v[0] for k, v in nets.items()}, **{'W' + k: v[1] for k, v in nets.items()}); np.savez_compressed(f'{WORK}/light.npz', **o); return o

# ------------------------------------------------------------------ paint
hexa = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); mix = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
def ramp(v, *c): c = np.array([hexa(x) for x in c]); x = np.clip(v, 0, 1) * (len(c) - 1); i = np.minimum(x.astype(int), len(c) - 2); return c[i] + (c[i + 1] - c[i]) * (x - i)[..., None]
def cloud(h, w, fy, fx, seed, ring=True, oct=3): # soft patches, closed round
    r = np.random.default_rng(seed); o = np.zeros((h, w)); s = 0
    for k in range(oct): gy, gx = max(2, int(fy * 2 ** k)), max(2, int(fx * 2 ** k)); g = r.random((gy + 3, gx)); y, x = np.meshgrid(np.linspace(0, gy, h) + 1, np.linspace(0, gx, w, endpoint=False), indexing='ij'); o += nd.map_coordinates(np.c_[g, g[:, :4]] if ring else np.c_[g, g[:, ::-1][:, :4]], [y, x], order=2, mode='wrap' if ring else 'nearest') / 1.7 ** k; s += 1 / 1.7 ** k
    o /= s; return np.clip(.5 + (o - o.mean()) / (o.std() * 4 + 1e-9), 0, 1)
def base(name, X, ring):
    way = 1 if ring else -1; x, y, w, h = BOX[name]; r, c = np.meshgrid(np.linspace(0, X.shape[0] - 1, h * 2), np.linspace(0, X.shape[1] - (0 if ring else 1), w * 2), indexing='ij'); Q = finer(X, ring, r, c); du, dv = np.gradient(Q, axis=1), np.gradient(Q, axis=0); n = unit(np.cross(dv, du)) * way; f = lambda M, k: np.stack([nd.gaussian_filter(M[..., j], k, mode=('nearest', 'wrap' if ring else 'nearest')) for j in range(3)], -1); big = unit(f(n, 26)); cut = ((Q - f(Q, 16)) * big).sum(-1); fine = ((Q - f(Q, 6)) * big).sum(-1); t = unit(du); up = unit(-dv); slope = (n * up).sum(-1) * 0 + ((n - big) * (up * .55 + t * .62)).sum(-1)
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
            C = patch(C, None, (.435, .60), (.17, .15), .16, ('#5e2f2a', '#8d4a3d', '#b36a52'), gu, gv, 5, h, w); C = patch(C, None, (.655, .80), (.20, .16), -.12, ('#33455a', '#56697c', '#8497a3'), gu, gv, 6, h, w); band = ss(.05, .0, np.abs(v_ - .155)) * .35; C = mix(C, C * .62, band)
        if name == 'shawl': c_ = nd.zoom(np.c_[D['shawl_c'], D['shawl_c'][:, :1]], (h / D['shawl_c'].shape[0], w / (D['shawl_c'].shape[1] + 1)), order=1)[:h, :w] - .050 + .004 * np.sin(u_ * 90); fr = ss(.0, .3, np.cos((u_ - .5) * TAU)) * ss(.0, .06, v_); C = mix(C, C * .55, ss(.030, .0, c_) * (c_ > 0) * fr * .8); C = mix(C, C * 1.28 + .02, ss(-.012, -.002, c_) * (c_ <= 0) * fr * .8); C = patch(C, None, (.425, .60), (.13, .12), -.22, ('#7a5a26', '#a98240', '#cfa95e'), gu, gv, 7, h, w)
        if ring:
            deep = 1 - (.012 + (.055 if name == 'wrap' else .085) * jag ** 1.6 + .10 * (cloud(h, w, 2, 26, 41 + k)[0] > .74) * jag); d = v_ - deep[None]; C = mix(C, C * 1.32 + .03, ss(-.045, -.004, d) * .55); C = mix(C, C * .72, ss(-.10, -.045, d) * ss(-.02, -.05, d) * .5); thread = (np.abs(((u_ * w) % 5) - 2.5) < .8) & (d < .035 * cloud(h, w, 2, 90, 51)[0] * 2); a = (d < 0) | thread
            for i, (cx, top) in enumerate(((.10, .74), (.90, .80)) if name == 'wrap' else ((.07, .91), (.60, .86), (.93, .89))): t = np.clip((v_ - top) / (1 - top), 0, 1); a &= ~((np.abs(u_ - cx - .006 * np.sin(v_ * 21 + i)) < .0085 * t ** .8 + 1e-4) & (v_ > top)); C = mix(C, C * 1.25, (np.abs(u_ - cx) < .0085 * t + .004) * (v_ > top - .02) * .5)
        else:
            a = np.ones((h, w), bool); eb = np.minimum(u_, 1 - u_) * 1.5; C = mix(C, C * 1.28 + .02, ss(.030, .008, eb) * .7); C = mix(C, C * .6, ss(.045, .030, eb) * ss(.024, .036, eb) * .6); q = ss(.004, .0015, np.abs(eb - .036)) * (np.sin(v_ * 190) > .15); C = mix(C, hexa('#cdb497'), q * .7); C = mix(C, C * .66, ss(.05, 0, v_) * .5 + ss(.965, .995, v_) * .5)
        im[y:y + h, x:x + w] = np.clip(lit(C, sl, cv, fi), 0, 1); al[y:y + h, x:x + w] = a
    x, y, w, h = BOX['rope']; v_, u_ = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); s_ = np.abs(np.sin((u_ * 9 + v_ * 2) * np.pi)); im[y:y + h, x:x + w] = ramp(.10 + .75 * s_ ** .7 + .2 * (cloud(h, w, 3, 40, 61) - .5), '#4c3522', '#8a6840', '#b8935c', '#dcc08a')
    x, y, w, h = BOX['iron']; v_, u_ = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); im[y:y + h, x:x + w] = mix(ramp(.45 + .5 * (cloud(h, w, 4, 12, 62) - .5) + .25 * np.cos(v_ * TAU), '#26272e', '#494d5a', '#7d8494', '#b9c2cf'), hexa('#8a4f34'), ss(.62, .8, cloud(h, w, 4, 10, 63)) * .7)
    solid = nd.binary_dilation(al > .5, iterations=1) & (im.sum(-1) > 0); i = nd.distance_transform_edt(im.sum(-1) == 0, return_distances=False, return_indices=True); im = im[i[0], i[1]]; return im, al

def pack(o, im, al):
    """RAG2: a head, the numbers (columns of steps), the picture. The nets carry only their knots: the game knows how they are woven"""
    def four(M): i = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, i, 1); w /= w.sum(1, keepdims=True); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); return i.astype(np.uint8), w8.astype(np.uint8)
    knots = np.concatenate([o['X' + n].reshape(-1, 3) for n in NETS]); kw = np.concatenate([o['W' + n].reshape(-1, NB) for n in NETS]); every = np.concatenate([knots, o['down'].reshape(-1, 3), o['ownP'], o['P']]); lo, hi = every.min(0), every.max(0); q = lambda X: np.round((X.reshape(-1, 3) - lo) / (hi - lo) * 65535).astype('<u2'); ki, k8 = four(kw); oi, o8 = four(o['ownW'])
    b = io.BytesIO(); Image.fromarray(np.dstack([np.round(im * 255), np.round(al * 255)]).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=84, alpha_quality=100, method=6, exact=True); pic = b.getvalue()
    def cols(M): M = np.asarray(M); return b''.join((np.diff(M[:, j].astype(np.int64), prepend=0) & (0xffff if M.dtype.itemsize == 2 else 0xff)).astype(M.dtype.newbyteorder('<')).tobytes() for j in range(M.shape[1]))
    raw = [('knots', q(knots)), ('knotBone', ki), ('knotWeight', k8), ('under', o['under'].astype('<u2')), ('down', q(o['down'])), ('own', q(o['ownP'])), ('ownBone', oi), ('ownWeight', o8), ('rope', q(o['P'])), ('ropeN', np.round(unit(o['N']) * 127).astype(np.int8)), ('ropeUv', np.round(o['U'] * 65535).astype('<u2')), ('ropeIndex', o['I'].astype('<u2'))]
    body_ = b''.join(cols(np.ascontiguousarray(M)) for _, M in raw); z = gzip.compress(body_, 9, mtime=0); head = json.dumps(dict(lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi], nets=[[n, *NETS[n], int(n != 'hood'), *[v / S for v in BOX[n]]] for n in NETS], size=S, stand=[round(float(x), 5) for x in STAND[:, :, :3].reshape(-1)], parts=[[k, int(M.shape[0]), int(M.shape[1]), M.dtype.itemsize, int(M.dtype.kind == 'i')] for k, M in raw], body=len(z), picture=len(pic)), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 8) % 4)
    d = b'RAG2' + struct.pack('<I', len(head)) + head + z + pic; open(f'{WEB}/assets/snow_rags.pack', 'wb').write(d); Image.fromarray((np.dstack([im, al]) * 255).astype(np.uint8), 'RGBA').save(f'{WORK}/paint.png'); print('pack:', len(d), 'bytes; shape', len(z), 'picture', len(pic))

if __name__ == '__main__':
    D = cloth() if FROM == 'cloth' else dict(np.load(f'{WORK}/cloth.npz')); pack(dict(np.load(f'{WORK}/light.npz')) if FROM == 'paint' else light(D), *paint(D))
