# Film 2, painted: the tools every shot is made with. HOWTO.md tells how. Every brush mark has a place in a world of three dimensions (metres, y up), so when the lens moves the paint moves along and does not swim.
#   import kit; kit.start(eye=..., look=..., ...); from kit import *      start first: the names below are made by it
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import brushes as br
unit = lambda v: np.asarray(v, np.float64) / np.linalg.norm(v)
mix = lambda a, b, k: a + (b - a) * k
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hexa = lambda *l: np.array([[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)] for c in l], np.float64)
def start(eye, look, fov=26, sun=(-.235, .100, -1), sunx=-1.1, lake=-.32, rest=0., seed=11):
    """eye, look: a place, or a function of the seconds since `rest`. From the command line: <dir with her pictures> <out.png> [scale] [second]."""
    global HER, OUT, K, SEC, T0, T, W, H, G, FOV, FOC, LAKE, SUN, SUNX, EYE, FW, RT, UP, EYE0, FW0, RT0, UP0, SX, SY, SX0, SY0, YY, XX, U, Vv, SUNNEAR, hor, hor0, LENS
    HER, OUT = sys.argv[1], sys.argv[2]; K = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; SEC = float(sys.argv[4]) if len(sys.argv) > 4 else rest; T0 = '%.2f' % (np.floor(SEC * 100 + .5) / 100); T = SEC - rest
    W, H = round(1280 * K), round(592 * K); G = np.random.default_rng(seed); FOV = fov; FOC = H / 2 / np.tan(np.radians(FOV / 2)); LAKE = lake; SUN = unit(sun); SUNX = sunx  # G: the same dice for every picture, only T moves things
    f = lambda v: v if callable(v) else (lambda t: v)
    def lens(t): e, l = np.array(f(eye)(t), float), np.array(f(look)(t), float); w = unit(l - e); x = unit(np.cross(w, [0, 1, 0])); return e, w, x, np.cross(x, w)
    LENS = lens; EYE, FW, RT, UP = lens(T); EYE0, FW0, RT0, UP0 = lens(0.); SX, SY = [float(q) for q in see(EYE + SUN * 1e5)[:2]]; SX0, SY0 = [float(q) for q in see0(EYE0 + SUN * 1e5)[:2]]
    YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); U = (XX - SX) / H; Vv = (YY - SY) / H; SUNNEAR = np.exp(-np.hypot(U * .75, Vv) * 2.6); hor = float(see([[0, 1.0, -1e6]])[1][0]); hor0 = float(see0([[0, 1.0, -1e6]])[1][0])  # where water and sky would meet
MIRROR = False
def mirror(on): global MIRROR; MIRROR = on  # True: the world as the water shows it
def see(P):
    P = np.asarray(P, np.float64)
    if MIRROR: P = P * [1, -1, 1] + [0, 2 * LAKE, 0]
    d = P - EYE; z = d @ FW; return W / 2 + d @ RT / z * FOC, H / 2 - d @ UP / z * FOC, z
def see0(P): d = np.asarray(P, np.float64) - EYE0; z = d @ FW0; return W / 2 + d @ RT0 / z * FOC, H / 2 - d @ UP0 / z * FOC, z  # the lens at rest: colours are chosen with this one, so that no mark changes colour because the lens moves
def ray0(x, y): return FW0 + RT0 * ((x - W / 2) / FOC)[:, None] + UP0 * ((H / 2 - y) / FOC)[:, None]  # the way from the lens at rest through a point of the picture
nearsun = lambda P, k: np.exp(-np.abs(see0(P)[0] - SX0) / H * k)
wind = lambda x, y=0., z=0.: np.sin(1.9 * x + 1.1 * z - 2.6 * T) * .6 + np.sin(3.7 * x + 2.3 * y - 4.1 * T + 1) * .3 + np.sin(9 * x + 7 * y - 6.3 * T) * .1  # gusts run through it from left to right
canvas = lambda: np.zeros((H, W, 4), np.float32)
NEAR = .2  # nothing nearer than this is painted (metre); very close shots: kit.NEAR = .03
def marks(P, size, col, name, ang=0., long=1., cover=1., hair=1.):  # brush marks that stand in the world, far ones first
    n = len(P); x, y, z = see(P); s = np.broadcast_to(size, n) * FOC / z; o = np.argsort(-z); m = np.empty((n, 11), np.float32); f = lambda v: np.broadcast_to(v, n)
    m[:, 0], m[:, 1], m[:, 2], m[:, 3], m[:, 4] = x, y, s * f(long), s, f(ang); m[:, 5:8] = np.broadcast_to(col, (n, 3)); m[:, 8] = f(cover); m[:, 9] = br.pick(name, n, G); m[:, 10] = f(hair); return m[o][z[o] > NEAR]
# light that comes through leaves: how much wood lies between a mark and the sun
def through(P, C, r, dense):
    L = np.zeros(len(P)); d = SUN[None]
    for i in range(0, len(P), 4000):
        q = (P[i:i + 4000, None] - C[None]) / r[None]; e = d[None] / r[None]; a = (e * e).sum(-1); b = (q * e).sum(-1); c = (q * q).sum(-1) - 1; h = np.sqrt(np.maximum(b * b - a * c, 0)); L[i:i + 4000] = np.maximum(0, (-b + h) / a - np.maximum(0, (-b - h) / a)).sum(1)
    return np.exp(-L * dense)
def tones(v, pal, edge, wob=.05):  # clear steps of colour, no smooth shading
    v = v + G.normal(0, wob, len(v)); i = np.searchsorted(edge, v); c = pal[i]; return np.clip(c * (1 + G.normal(0, .035, (len(v), 1))) + G.normal(0, .010, (len(v), 3)), 0, 1)
LEAF = hexa('0c2433', '143a3f', '2a5f43', '7fa63a', 'e6dc6a', 'fff3b0'); EDGE = [.045, .17, .40, .66, .86]
def crown(C, r, n, size, pal=LEAF, dense=1.6, name='leaf', sky=.10, edge=EDGE, side=.04):
    i = G.choice(len(C), n, p=(r.prod(1) ** (2 / 3)) / (r.prod(1) ** (2 / 3)).sum()); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; P = C[i] + N * r[i] * (G.random((n, 1)) ** .28); P[:, 1] = np.where(P[:, 1] < LAKE + .06, LAKE + .06 + .2 * G.random(n), P[:, 1]); v = through(P, C, r, dense) + sky * np.maximum(0, N[:, 1]) + side * np.maximum(0, .55 * N[:, 1] - .75 * N[:, 0] + .1) ** 2
    M = P + wind(P[:, 0], P[:, 1], P[:, 2])[:, None] * [.016, .009, 0] * min(1., size * 14); return marks(M, size * G.uniform(.65, 1.25, n), tones(v, pal, edge), name, G.uniform(-3.14, 3.14, n), 1., 1., .8), P, v
def bough(a, b, w0, w1, sag=0., n=60, col=('0a1420', '1a2a30')):  # a branch: one whole shape with a soft swelling outline, bark strokes that run along it and stay inside, a warm edge on the side of the sun
    n = n * 4; t = np.linspace(0, 1, n); P = mix(np.array(a, float), np.array(b, float), t[:, None]); P[:, 1] += -sag * 4 * t * (1 - t); L = np.linalg.norm(np.array(b, float) - np.array(a, float)); f = G.uniform(0, 6, 3); w = mix(w0, w1, t) * (1 + .07 * np.sin(t * L * 5 + f[0]) + .05 * np.sin(t * L * 11 + f[1])); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; N = np.stack([-D[:, 1], D[:, 0], 0 * t], 1); N *= np.sign(N @ [SUNX - a[0], 1.0 - a[1], 0] + 1e-9)[:, None]
    def along(j, off, thick, long, c, name='dash'): q = P[j] + N[j] * (off * w[j])[:, None]; q[:, 2] += .02 + w[j] * .5; x, y, _ = see(q); x2, y2, _ = see(q + D[j] * .01); m = marks(q, thick, c, name, np.arctan2(y2 - y, x2 - x), long / thick, .9, 1.); return m
    body = marks(P, w * 1.06, hexa(col[0])[0] * 1.15, 'disc'); q = P + N * (w * .30)[:, None]; q[:, 2] += w * .3; body = np.concatenate([body, marks(q, w * .72, hexa('1d2226')[0], 'disc', 0, 1, .55)])
    k = int(70 * L / w0 * .16) + 30; j = G.integers(0, n, k); off = G.uniform(-.82, .86, k); c = tones(.5 + .42 * off, hexa('060c16', '16212b', '2b2c30', '4a3a30', '7a5232'), [.2, .42, .66, .86], .10); bark = along(j, off, w[j] * G.uniform(.05, .12, k), np.minimum(w[j] * G.uniform(.7, 1.6, k), L * .12), c)
    k = int(n * .9); j = G.integers(0, n, k); on = np.sin(t[j] * L * 7 + f[2]) + .6 * np.sin(t[j] * L * 17 + f[0]) > -.75; j = j[on]; rim = along(j, G.uniform(.84, .95, len(j)), w[j] * .055, w[j] * .55, hexa('d98a44', 'f0b066', 'b8683a')[G.integers(0, 3, len(j))]); return np.concatenate([body, bark, rim])
# 1. sky: from gold to blue, in broad strokes
def sky(low='ffd99a', high='5f92c6', clouds=((.62, .16, .16, 34), (.50, .30, .10, 20), (.72, .33, .07, 14), (.13, .28, .08, 14))):
    def hang(x, y): return see(EYE + ray0(x, y) * 1e5)[:2]  # endlessly far
    im = canvas(); h = np.clip((hor - YY) / hor, 0, 1)[..., None]; c = mix(hexa(low)[0], hexa(high)[0], step(.05, .95, h)); c = mix(c, hexa('ffe9b4')[0], np.clip(SUNNEAR * 1.35, 0, 1)[..., None]); im[..., :3] = c; im[..., 3] = 1
    n = 420; x = G.uniform(-.05, 1.05, n) * W; y = G.uniform(-.05, .62, n) * H; d = np.exp(-np.hypot((x - SX0) / H * .75, (y - SY0) / H) * 2.2); up = np.clip(1 - y / hor0, 0, 1)[:, None]; col = mix(mix(hexa('f6b98a')[0], hexa('8fb4cf')[0], up), hexa('fff0c4')[0], np.clip(d * 1.2, 0, 1)[:, None]) * G.uniform(.95, 1.06, (n, 1)); m = np.zeros((n, 11), np.float32); m[:, 0], m[:, 1] = hang(x, y); m[:, 2] = G.uniform(.10, .34, n) * H; m[:, 3] = m[:, 2] * G.uniform(.16, .34, n); m[:, 4] = G.normal(-.10, .10, n); m[:, 5:8] = col; m[:, 8] = .42; m[:, 9] = br.pick('puff', n, G); m[:, 10] = 1; br.lay(im, m)
    for cx, cy, w, k in clouds:
        x = cx * W + G.normal(size=k) * w * W * .5; y = cy * H + G.normal(size=k) * .022 * H - .05 * H * np.exp(-((x / W - cx) / w * 2) ** 2) * G.random(k); m = np.zeros((k, 11), np.float32); m[:, 0], m[:, 1] = hang(x, y); m[:, 2] = G.uniform(.05, .11, k) * H; m[:, 3] = m[:, 2] * .55; m[:, 4] = G.normal(0, .3, k); m[:, 5:8] = mix(hexa('ffd9a8')[0], hexa('c9c4d6')[0], np.clip((cy * H - y) / (.05 * H) + .3, 0, 1)[:, None]); m[:, 8] = .55; m[:, 9] = br.pick('puff', k, G); m[:, 10] = 1; br.lay(im, m[np.argsort(y)])
    return im
# 2. far wood: soft flat layers, each one bluer and darker as it stands nearer
FAR = ((-150, 0, 10, 'b9b48f', 'f6d998', 1500, 1.5), (-95, 0, 9.5, '7f9c8c', 'd9cf84', 2300, 1.15), (-58, 0, 7.6, '2f6468', '8fa656', 4200, .66))
def far(im, layers=FAR, gap=-.225):  # gap: where the row is low, so that the sun looks through
    for z, base, hi, col, lit, n, s in layers:
        half = -z * .52 + 4; x = np.sort(G.uniform(-half, half, 46)); h = hi * (.55 + .45 * np.abs(np.sin(x * .13 + z)) + .16 * G.normal(size=46)) * (1 - .52 * np.exp(-((x / -z - gap) / .10) ** 2)); C = np.stack([x, h * .55, z + G.normal(0, 2, 46)], 1); r = np.stack([G.uniform(.05, .085, 46) * half * 1.1, h * .5, np.full(46, 3.)], 1)
        C = np.concatenate([C, np.stack([np.linspace(-half, half, 40), np.full(40, .8), np.full(40, z)], 1)]); r = np.concatenate([r, np.tile([[half / 14, 1.6, 2]], (40, 1))]); i = G.integers(0, len(C), n); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; P = C[i] + N * r[i] * G.random((n, 1)) ** .3; P[:, 1] = np.maximum(P[:, 1], LAKE)
        x_, y_, _ = see0(P); d = np.exp(-np.hypot((x_ - SX0) / H * .8, (y_ - SY0) / H) * 2.4); up = N[:, 1] * .6 - N[:, 0] * .5; c = np.where((up > .42)[:, None], mix(hexa(col)[0], hexa(lit)[0], .62), hexa(col)[0]); c = np.where((up < -.35)[:, None], c * .88, c); c = mix(c, hexa('ffe3a0')[0], np.clip(d * (1.15 if z < -60 else .92), 0, .92)[:, None]) * G.uniform(.96, 1.04, (n, 1)); br.lay(im, marks(P, s * G.uniform(.7, 1.3, n), c, 'mass', G.uniform(-3, 3, n), 1.15, .92, .7))
        y0 = hor + 2 * K; b = np.exp(-((YY - y0) / (H * .045)) ** 2) * (.34 if z < -60 else .22); im[..., :3] = mix(im[..., :3], mix(hexa('b9cbd0')[0], hexa('ffe2a4')[0], np.clip(SUNNEAR * 1.6, 0, 1)[..., None]), b[..., None])  # mist over the water
    return im
WOOD = hexa('08202c', '0f3238', '1f5342', '6f9a3c', 'dcd468', 'fff0a8')
FLOW = hexa('ffffff', 'cfd8ff', 'ffd6dc'); GRASS = hexa('0a2230', '123c3c', '2f6b3c', '9dbb3e', 'f7e87c')
def lake(x, y): d = ray0(x, y); k = (LAKE - EYE0[1]) / np.minimum(d[:, 1], -1e-5); return EYE0 + d * k[:, None], k  # the place on the pond behind a point of the picture at rest
def afloat(P, k, sx, sy, col, name, al, hair=1., an=0.):  # marks that lie on the water and rock with it
    P = P + np.stack([.05 * np.sin(1.3 * T + P[:, 2] * 1.7) + .03 * T, 0 * k, 0 * k], 1); x, y, z = see(P); y = y + np.sin(2.1 * T + P[:, 0] * 2.1 + P[:, 2] * 3) * .006 * FOC / z; m = np.empty((len(P), 11), np.float32); f = k / z; m[:, 0], m[:, 1], m[:, 2], m[:, 3], m[:, 4], m[:, 5:8], m[:, 8], m[:, 9], m[:, 10] = x, y, sx * f, sy * f, an, col, al, br.pick(name, len(P), G), hair; return m
def pulse(n, slow=1.): return np.clip(.5 + .75 * np.sin(T * G.uniform(2.0, 5.0, n) * slow + G.uniform(0, 6.28, n)), 0, 1)  # each light lives for itself, swells and goes
# water: deep blue, all that stands behind it upside down in long flat strokes, a road of light under the sun. mir: the picture of the world made with mirror(True)
def pond(im, mir):
    n = 19000; y = hor0 + (H * 1.04 - hor0) * G.random(n) ** 1.55 + .6; x = G.uniform(-.06, 1.10, n) * W; y = np.sort(y); q = (y - hor0) / (H - hor0); P, k = lake(x, y); s = (2.2 + 15 * q) * K; o = canvas(); o[..., :3] = hexa('123b62')[0]; o[..., 3] = step(hor - .5, hor + .8, YY)
    m = afloat(P, k, s * G.uniform(2.4, 6, n), s * G.uniform(.30, .62, n), [0, 0, 0], 'dash', .85, .9, G.normal(0, .025, n)); w = np.sin(1.7 * T + P[:, 0] * 1.9 + P[:, 2] * 1.3); my = np.clip(m[:, 1] + (G.normal(0, 5, n) + 1.5 * w) * K * (.4 + 2.4 * q), 0, H - 1); mx = np.clip(m[:, 0] + (G.normal(0, 6, n) + 2 * w) * K * (.4 + 2 * q), 0, W - 1); c = map_mir(mir, my, mx); l = (c @ [.3, .55, .15])[:, None]
    deep = mix(hexa('1c4f78')[0], hexa('0a2548')[0], np.clip(q * 1.2, 0, 1)[:, None]); c = mix(deep, c * [.74, .84, 1.0], np.clip(.30 + .62 * l - .30 * q[:, None], .12, .86)); c = c + G.normal(0, .028, (n, 1)); m[:, 5:8] = np.clip(c, 0, 1); br.lay(o, m); a = step(hor - .5, hor + 1.5, YY)[..., None]; im[..., :3] = mix(im[..., :3], o[..., :3], a)
    def glint(n, wide, pow_, size, long, cols, al):  # the road of light
        y = hor0 + (H - hor0) * G.random(n) ** pow_ + .5; q = (y - hor0) / (H - hor0); x = SX0 + G.normal(size=n) * wide * H * (.25 + 1.2 * q); P, k = lake(x, y); s = size * K * (.45 + 1.5 * q) * G.uniform(.5, 1.4, n) * (.55 + .55 * (u := pulse(n))); return afloat(P, k, s * long, s, cols[G.integers(0, len(cols), n)], 'dash', al * u, .4)
    br.lay(im, glint(2100, .13, 1.2, 2.6, 5, hexa('ffd27a', 'ffe6a8', 'ffc264'), .9)); br.lay(im, glint(1300, .24, 1.1, 1.7, 4.2, hexa('ffffff', 'fff4d0', 'cfe6ff'), 1.)); br.lay(im, glint(620, .75, .9, 1.3, 3.6, hexa('ffffff', 'bfe0ff'), 1.)); return im
def strewn(n, keys, pow_):  # places on the water, fixed in the world, that fill the picture of every lens in `keys` (seconds since rest); how near the lens ever comes; how low in the picture that is
    A = []
    for t in keys: e, w, r, u = LENS(t); n_ = max(1, n // len(keys)); h = H / 2 + (0 if abs(w[1]) < 1e-9 else FOC * w[1] / np.hypot(w[0], w[2])); y = h + (H * 1.08 - h) * G.random(n_) ** pow_ + .6; x = G.uniform(-.12, 1.12, n_) * W; d = w + r * ((x - W / 2) / FOC)[:, None] + u * ((H / 2 - y) / FOC)[:, None]; A.append(e + d * ((LAKE - e[1]) / np.minimum(d[:, 1], -1e-5))[:, None])
    P = np.concatenate(A); near = np.full(len(P), 1e9); q = np.zeros(len(P))
    for t in np.linspace(min(keys), max(keys), 9): e, w, r, u = LENS(t); z = (P - e) @ w; x = W / 2 + (P - e) @ r / np.maximum(z, .01) * FOC; ok = (z > .3) & (abs(x - W / 2) < W * .75) & (z < near); near[ok] = z[ok]; q[ok] = np.clip((e[1] - LAKE) / z[ok] * FOC / (H * .72), 0, 1.1)
    o = np.argsort(-(P @ FW0)); ok = near[o] < 1e8; return P[o][ok], near[o][ok], q[o][ok]
def wide_pond(im, mir, keys, light=None):  # the pond for a lens that travels: every stroke has one place in the world, the road of light stays under the sun
    P, k, q = strewn(16000 * len(keys), keys, 1.55); n = len(P); o = canvas(); d_ = np.clip((YY - hor) / (H - hor), 0, 1)[..., None]; m_ = gaussian_filter(mir[..., :3], (5 * K, 12 * K, 0)); o[..., :3] = mix(mix(hexa('1c4f78')[0], hexa('0a2548')[0], np.clip(d_ * 1.2, 0, 1)), m_ * np.float32([.74, .84, 1.]), np.clip(.30 + .62 * (m_ @ np.float32([.3, .55, .15]))[..., None] - .30 * d_, .12, .86)); o[..., 3] = step(hor - .5, hor + .8, YY); s = (2.2 + 15 * q) * K; m = afloat(P, k, s * G.uniform(2.4, 6, n), s * G.uniform(.30, .62, n), [0, 0, 0], 'dash', .85, .9, G.normal(0, .025, n)); now = np.clip((m[:, 1] - hor) / (H - hor), 0, 1.2)
    w = np.sin(1.7 * T + P[:, 0] * 1.9 + P[:, 2] * 1.3); my = np.clip(m[:, 1] + (G.normal(0, 5, n) + 1.5 * w) * K * (.4 + 2.4 * now), 0, H - 1); mx = np.clip(m[:, 0] + (G.normal(0, 6, n) + 2 * w) * K * (.4 + 2 * now), 0, W - 1); c = map_mir(mir, my, mx); l = (c @ [.3, .55, .15])[:, None]
    deep = mix(hexa('1c4f78')[0], hexa('0a2548')[0], np.clip(now * 1.2, 0, 1)[:, None]); c = mix(deep, c * [.74, .84, 1.0], np.clip(.30 + .62 * l - .30 * now[:, None], .12, .86)) + G.normal(0, .028, (n, 1)); m[:, 5:8] = np.clip(c, 0, 1); m[:, 8] *= m[:, 1] > hor; br.lay(o, m); a = step(hor - .5, hor + 1.5, YY)[..., None]; im[..., :3] = mix(im[..., :3], o[..., :3], a)
    def glint(n, wide, pow_, size, long, cols, al): P, k, q = strewn(int(n * 10 * .13 / wide * 1.6), keys, pow_); n = len(P); s = size * K * (.45 + 1.5 * q) * G.uniform(.5, 1.4, n) * (.55 + .55 * (u := pulse(n))); m = afloat(P, k, s * long, s, cols[G.integers(0, len(cols), n)], 'dash', al * u, .4); now = (m[:, 1] - hor) / (H - hor); r = np.abs(m[:, 0] - SX) / (wide * H * (.25 + 1.2 * np.clip(now, 0, 1.2))); m[:, 8] *= np.clip(1.5 * np.exp(-r * r / 2) - G.random(n), 0, .5) * 2 * (now > 0); return m[m[:, 8] > .01]
    br.lay(im, glint(2100, .13, 1.2, 2.6, 5, hexa('ffd27a', 'ffe6a8', 'ffc264'), .9)); br.lay(im, glint(1300, .24, 1.1, 1.7, 4.2, hexa('ffffff', 'fff4d0', 'cfe6ff'), 1.)); br.lay(im, glint(620, .75, .9, 1.3, 3.6, hexa('ffffff', 'bfe0ff'), 1.))
    if light is not None: br.lay(light, glint(120, .42, .9, 2.2, 1.6, hexa('fff2c8', 'ffffff'), .8))
    return im
def map_mir(mir, y, x): return np.stack([map_coordinates(mir[..., i], (y, x), order=1) for i in range(3)], -1).astype(np.float64)
def sparkle(im):  # laid on in light: small stars, and circles of light as a lens sees them
    n = 190; y = hor0 + (H * .97 - hor0) * G.random(n) + .5; q = (y - hor0) / (H - hor0); x = SX0 + G.normal(size=n) * .42 * H * (.4 + 1.2 * q); P, k = lake(x, y); u = pulse(n, 1.3); s = (5 + 14 * G.random(n) ** 3) * K * (.6 + q) * (.4 + .6 * u); br.lay(im, afloat(P, k, s, s, hexa('fffbe8')[0], 'star', u))
    n = 74; y = hor0 + (H * .92 - hor0) * G.random(n) ** .8 + 1; x = SX0 + G.normal(size=n) * .55 * H; P, k = lake(x, y); u = pulse(n, .6); s = (5 + 17 * G.random(n) ** 2) * K; return br.lay(im, afloat(P, k, s, s, hexa('ffe2a4', 'ffffff', 'cfe4ff', 'ffd08a')[G.integers(0, 4, n)], 'disc', G.uniform(.26, .62, n) * (.35 + .65 * u)))
EDGE_OF_BANK = lambda x: -1.05 + .22 * np.sin(x * 1.7 + .6) + .09 * np.sin(x * 4.3)
def bank(z0, z1, n, h, line=EDGE_OF_BANK, near=4.2, wide=.56):  # grass and flowers from z0 to z1, bent by the wind; line: where the land begins (z for each x)
    im = canvas(); m = []; z = G.uniform(z0, z1, n); half = (near - z) * wide; x = G.uniform(-1, 1, n) * half; edge = line(x); keep = z > edge; x, z = x[keep], z[keep]; e = np.clip((z - edge[keep]) / .9, 0, 1); y = LAKE + .37 * step(0, 1, e) + .02 * np.sin(x * 3); n = len(x); P = np.stack([x, y, z], 1); d = nearsun(P, .8)
    br.lay(im, marks(P[: n // 2] - [0, .05, 0], .10 * G.uniform(.7, 1.3, n // 2), tones(np.full(n // 2, .3), GRASS[:3] * .85, [.25, .45], .12), 'dab', G.normal(0, .3, n // 2), 2.2))
    tuft = .5 + .5 * np.sin(x * 3.1 + np.sin(z * 4) * 1.3); spot = step(.15, .75, .5 + .5 * np.sin(x * 2.3 + 1.9 + z) * np.cos(x * .9 - z * 1.7)) ; hh = h * (.45 + .75 * tuft) * G.uniform(.6, 1.25, n); an = -1.42 + .62 * G.random(n) ** 1.2 + .15 * np.sin(x * 2) + .16 * wind(x, 0, z); L = [];
    for part, (up, sc) in enumerate(((.42, 1.), (.70, .55))):  # a blade, and its tip that the sun shines through
        Q = P + np.stack([np.cos(an) * hh * up, -np.sin(an) * hh * up, 0 * hh], 1); v = (.10 + .22 * tuft + .10 * d + .10 * spot if not part else .16 + .42 * d + .16 * tuft + .30 * spot); a = marks(Q, hh * .50 * sc, tones(v, GRASS, [.24, .40, .62, .88], .10), 'blade', an, 1., 1. if not part else .9, .7); a[:, 3] *= .36 if not part else .30; zz = -np.sort(-see(Q)[2]); L.append((zz, a))
    a = np.concatenate([L[0][1], L[1][1]]); br.lay(im, a[np.argsort(-np.concatenate([L[0][0], L[1][0]]) , kind='stable')]); k = n // 26; i = G.integers(0, n, k); Q = P[i] + np.stack([.35 * hh[i] + .02 - .10 * hh[i] * wind(x, 0, z)[i], hh[i] * .82, 0 * hh[i]], 1); c = FLOW[G.integers(0, 3, k)] * mix(np.array([.55, .58, .86]), np.array([1.08, 1.0, .86]), np.clip(d[i] * .9 + .7 * spot[i] - .35, 0, 1)[:, None])
    for j in range(4): br.lay(im, marks(Q + G.normal(0, .008, Q.shape), .013, np.clip(c * G.uniform(.88, 1.08, (k, 1)), 0, 1), 'petal', G.uniform(-3, 3, k), 1.2))
    return im
def blur(im, r): a = gaussian_filter(im[..., 3], r * K); o = np.stack([gaussian_filter(im[..., i] * im[..., 3], r * K) for i in range(3)] + [a], -1); o[..., :3] /= np.maximum(a, 1e-3)[..., None]; return o
over = lambda im, l, k=1.: im.__setitem__((..., slice(0, 3)), mix(im[..., :3], l[..., :3], (l[..., 3] * k)[..., None]))
FACE = None  # where her face is, once she is painted: no petal passes before it
def petals(im, n, zlo, zhi, size, soft_=0., x0=-2.6, x1=2.4, y0=.1, y1=2.4):  # blossom on the wind, from the left tree past her
    v = G.uniform(.35, .8, n); u = G.uniform(0, 6.28, n); x = G.uniform(x0, x1, n) + v * T; x = (x - x0) % (x1 - x0) + x0; P = np.stack([x, G.uniform(y0, y1, n) - .10 * T + .05 * np.sin(2.6 * T + u), G.uniform(zlo, zhi, n)], 1); l = canvas(); d = nearsun(P, 1.); c = mix(hexa('c58fae')[0], hexa('fff0dc')[0], np.clip(d + G.uniform(-.2, .5, n), 0, 1)[:, None]); m = marks(P, size * G.uniform(.6, 1.3, n), c, 'petal', G.normal(.25, .5, n) + T * G.uniform(-2, 2, n), G.uniform(1.1, 2., n), 1, .7)
    if FACE is not None: fx, fy, fz = see([FACE]); m[:, 8] *= step(.95, 1.45, np.hypot((m[:, 0] - fx) / (.090 * FOC / fz), (m[:, 1] - fy) / (.115 * FOC / fz)))
    br.lay(l, m); over(im, blur(l, soft_) if soft_ else l)
lin = lambda x: np.where(x <= .04045, x / 12.92, ((np.maximum(x, 0) + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
def flat(im, r): m = int(8 * K); return flat_(np.pad(im, ((m, m), (m, m), (0, 0)), 'edge'), r)[m:-m, m:-m]  # with a margin, else a line shows at the edge of the picture
def flat_(im, r):  # paint on her: inside a small window the calmest quarter wins, so shades become flat areas with clear borders
    f = im.astype(np.float32); s = max(1, round(r * K)); best, out = np.full(f.shape[:2], 9., np.float32), f.copy(); from_ = [(-s, -s), (-s, s), (s, -s), (s, s), (0, -s), (0, s), (s, 0), (-s, 0)]; m = np.stack([gaussian_filter(f[..., i], s * .6) for i in range(4)], -1); v = sum(gaussian_filter(f[..., i] ** 2, s * .6) - m[..., i] ** 2 for i in range(4))
    for dy, dx in from_: M = np.roll(m, (dy, dx), (0, 1)); V = np.roll(v, (dy, dx), (0, 1)); b = V < best; best = np.where(b, V, best); out = np.where(b[..., None], M, out)
    return out
def alpha(name='her'): return np.asarray(Image.open(f'{HER}/{name}{T0}.png').resize((W, H), Image.LANCZOS), np.float32)[..., 3] / 255  # where she is
def her(im, head, reach=(.10, .12), hair=None, light=(1., 1., 1.)):  # head: where her head is in the world; light: less than 1 when the sun stands behind her; hair(): a layer of loose hair that lies over her wings and under her head
    q = Image.open(f'{HER}/her{T0}.png').resize((W, H), Image.LANCZOS); a = np.asarray(q, np.float32) / 255; g = np.asarray(Image.open(f'{HER}/glow{T0}.png').convert('RGB').resize((W, H)), np.float32) / 255; a = a.copy(); rim = np.clip((a[..., :3].min(-1) - .52) * 4, 0, 1) * np.clip((a[..., 2] - a[..., 0] + .07) * 9, 0, 1) * (YY < H * 2); warm = np.exp(-np.hypot(U, Vv) / .55)[..., None]; a[..., :3] = mix(a[..., :3], a[..., :3] * mix(np.array([.70, .52, .72], np.float32), np.array([.96, .74, .60], np.float32), warm), (rim * .95)[..., None]); see_ = np.clip((a[..., 2] - np.maximum(a[..., 0] * .55, a[..., 1] * 1.25)) * 9, 0, 1); a[..., :3] *= 1 + see_[..., None] * warm * np.array([.30, .12, -.10], np.float32); a[..., 3] *= 1 - .14 * gaussian_filter(see_, 2 * K); g = g * .7; p = a.copy(); p[..., :3] *= a[..., 3:]; f = flat(p, .8); wing = np.clip((p[..., 2] - np.maximum(p[..., 0] * .55, p[..., 1] * 1.25)) * 9, 0, 1) * (a[..., 3] > .5); wing = gaussian_filter(wing, 2 * K)[..., None]; f = mix(f, p, np.clip(wing * 1.3, 0, .8)); where = os.path.join(HER, 'cam.json'); C_ = json.load(open(where)).get(T0, {}) if os.path.exists(where) else {}; x, y, _ = see([C_.get('face', head)]); face = np.exp(-(((XX - x[0]) / (H * reach[0])) ** 2 + ((YY - y[0]) / (H * reach[1])) ** 2) ** 2)[..., None]; f = mix(f, p, np.clip(face * 1.2, 0, 1)); pt = C_.get('petal');
    global FACE; FACE = C_.get('face')
    if pt: x, y, _ = see([pt]); f = mix(f, p, np.exp(-(np.hypot(XX - x[0], YY - y[0]) / (H * .07)) ** 4)[..., None])  # the petal in her hand stays clear
    im[..., :3] = im[..., :3] * (1 - f[..., 3:]) + f[..., :3] * mix(np.array(light, np.float32), 1., wing); 
    if hair is None: return g
    l = hair(); hx = np.asarray(head, float); l[..., 3] *= 1 - np.clip(a[..., 3] - wing[..., 0] * 1.4, 0, 1) * step(hx[0] + .16, hx[0] + .10, EYE[0] + (XX - W / 2) / FOC * (EYE[2] - hx[2])); over(im, l); return g
LOCKS = [(.070, 1.43, .30, .034, -.16, 1.3), (.080, 1.47, .40, .046, -.06, .8), (.080, 1.55, .34, .034, .14, -.3), (.080, 1.515, .50, .054, .05, .3)]  # root (from her middle), length, half width, rise, how late the wave comes
def lock(root, l, wide, rise, late, m, thin=1.):  # one broad painted lock: dark below, gold in the middle, light above; it bends in one wave and ends in a point
    k = 46; t = np.linspace(0, 1, k); a = 4.6 * t - 3.6 * T - late; x = root[0] + l * (t - .06 * t * t); y = root[1] + l * (rise * t - .20 * t * t + .30 * t) + .045 * (np.sin(a) + .55) * t ** 1.15 - .02 * t; c = np.stack([x, y, np.full(k, root[2])], 1); D = np.gradient(c, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; N = np.stack([-D[:, 1], D[:, 0], 0 * t], 1); w = wide * (1 - t ** 1.7) ** .9 * (.72 + .5 * np.sin(np.pi * np.minimum(1, t * 1.35 + .1))) + .0005; f = 11 if m else 1; L = []
    for i, o in enumerate(np.linspace(-1, 1, f) if m else [0.]):
        q = c + N * (o * w * .86)[:, None]; px, py, _ = see(q); col = hexa('7c4a28', 'a8692f', 'c98a3e', 'e3ae55', 'ffdf98')[int(np.clip(2.1 + 1.9 * o + .9 * np.sin(i * 2.4 + late * 5), 0, 4))]; L.append(marks(q, np.maximum(w * (1.9 / f if m else 1), .0011), col, 'dab', np.arctan2(np.gradient(py), np.gradient(px)), np.maximum(2.4, .024 * l / .4 / np.maximum(w * (1.9 / f if m else 1), .0011)), .95 if m else .8, .5))
    return np.concatenate(L)
def finish(im, light, glow, front=None, sun=1., cover=None):  # light: it eats the edges of all that is dark near the sun, beams under the leaves, bloom, the last colour. sun = 0: no sun in the picture; cover: what stands before the sun (0..1 for every point)
    c = lin(im[..., :3]) + lin(glow) * .9 + (light[..., :3] * light[..., 3:]) ** 2 * .9; r = np.hypot(U, Vv); c += (np.exp(-(r / .040) ** 2)[..., None] * [5., 4.4, 3.] + np.exp(-r / .16)[..., None] * [.62, .42, .17] + np.exp(-r / .55)[..., None] * [.13, .070, .018]) * sun * (1 if cover is None else 1 - .80 * np.clip(cover, 0, 1)[..., None])
    an = np.arctan2(Vv, U); ray = sum(w * np.sin(an * f + p) for w, f, p in ((.5, 9, 1), (.35, 17, 2.4), (.25, 31, .3), (.2, 5, 4))); c += (step(.05, .95, ray) * np.exp(-r / .50) * step(.03, .2, r))[..., None] * np.array([.30, .20, .08]) * .55 * sun
    over_ = lambda c, l: c * (1 - l[..., 3:]) + lin(l[..., :3]) * l[..., 3:]; c = c if front is None else over_(c, front); c = np.maximum(c, 0); hot = np.maximum(c - .62, 0); hot = np.minimum(hot, 2.5)
    for s, k in ((3, .22), (9, .20), (28, .24)): c += np.stack([gaussian_filter(hot[..., i], s * K) for i in range(3)], -1) * k
    q = np.hypot((XX / W - .5) * 1.5, YY / H - .5); c *= (1 - .38 * step(.40, 1.0, q))[..., None]; c = 1 - np.exp(-c * 1.5); s = srgb(c); s = mix(s, s * s * (3 - 2 * s), .55); l = (s @ [.3, .55, .15])[..., None]; s = mix(l, s, 1.16); s = mix(s * mix(np.array([.90, .97, 1.12]), np.array([1.04, 1.0, .95]), step(.12, .62, l)), s, .3)
    paper = gaussian_filter(G.standard_normal((H, W)), 1.1 * K); s = s * (1 + .007 * (paper / paper.std()))[..., None]; s = np.clip(s, 0, 1); Image.fromarray((s * 255 + .5).astype(np.uint8)).save(OUT); return s
