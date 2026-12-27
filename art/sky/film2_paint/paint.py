# Film 2, route B: one picture as if painted by hand, but in a world of three dimensions. Every brush mark has a place in that world, so when the lens moves the paint moves along and does not swim.
#   python3 art/sky/film2_paint/paint.py <dir with her pictures> <out.png> [scale 1 = 1280 x 592] [second, 101 = the still]     her pictures: node art/sky/rose_her/shoot.cjs <dir> --layers --at 101 --h 1184 --w 2560
# Metres, y up, she stands at the edge of the pond, the sun rises low behind the water at the left.
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import brushes as br
HER, OUT, K = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.
W, H = round(1280 * K), round(592 * K); G = np.random.default_rng(11); SEC = float(sys.argv[4]) if len(sys.argv) > 4 else 101.; T0 = '%.2f' % SEC; T = SEC - 101  # the same dice for every picture: only T moves things
unit = lambda v: np.asarray(v, np.float64) / np.linalg.norm(v)
mix = lambda a, b, k: a + (b - a) * k
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hexa = lambda *l: np.array([[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)] for c in l], np.float64)
# the lens (the same as `shore` in art/sky/rose_her/her.js)
DRIFT = np.array([.06, 0, 0]); EYE0, LOOK, FOV = np.array([.06, .95, 4.3]), np.array([.06, 1.13, 0]), 24; EYE, LOOK = EYE0 + DRIFT * T, LOOK + DRIFT * T
FW = unit(LOOK - EYE); RT = unit(np.cross(FW, [0, 1, 0])); UP = np.cross(RT, FW); FOC = H / 2 / np.tan(np.radians(FOV / 2)); LAKE = -.32
SUN = unit([-.235, .100, -1]); SUNX = -1.1
MIRROR = False  # True: the world as the water shows it
def see(P):
    P = np.asarray(P, np.float64)
    if MIRROR: P = P * [1, -1, 1] + [0, 2 * LAKE, 0]
    d = P - EYE; z = d @ FW; return W / 2 + d @ RT / z * FOC, H / 2 - d @ UP / z * FOC, z
def see0(P): d = np.asarray(P, np.float64) - EYE0; z = d @ FW; return W / 2 + d @ RT / z * FOC, H / 2 - d @ UP / z * FOC, z  # the lens at rest: colours are chosen with this one, so that no mark changes colour because the lens moves
SX, SY = [float(q) for q in see0(EYE0 + SUN * 1e5)[:2]]
wind = lambda x, y=0., z=0.: np.sin(1.9 * x + 1.1 * z - 2.6 * T) * .6 + np.sin(3.7 * x + 2.3 * y - 4.1 * T + 1) * .3 + np.sin(9 * x + 7 * y - 6.3 * T) * .1  # gusts run through it from left to right
canvas = lambda: np.zeros((H, W, 4), np.float32)
def marks(P, size, col, name, ang=0., long=1., cover=1., hair=1.):  # brush marks that stand in the world, far ones first
    n = len(P); x, y, z = see(P); s = np.broadcast_to(size, n) * FOC / z; o = np.argsort(-z); m = np.empty((n, 11), np.float32); f = lambda v: np.broadcast_to(v, n)
    m[:, 0], m[:, 1], m[:, 2], m[:, 3], m[:, 4] = x, y, s * f(long), s, f(ang); m[:, 5:8] = np.broadcast_to(col, (n, 3)); m[:, 8] = f(cover); m[:, 9] = br.pick(name, n, G); m[:, 10] = f(hair); return m[o][z[o] > .2]
# light that comes through leaves: how much wood lies between a mark and the sun
def through(P, C, r, dense):
    L = np.zeros(len(P)); d = SUN[None]
    for i in range(0, len(P), 4000):
        q = (P[i:i + 4000, None] - C[None]) / r[None]; e = d[None] / r[None]; a = (e * e).sum(-1); b = (q * e).sum(-1); c = (q * q).sum(-1) - 1; h = np.sqrt(np.maximum(b * b - a * c, 0)); L[i:i + 4000] = np.maximum(0, (-b + h) / a - np.maximum(0, (-b - h) / a)).sum(1)
    return np.exp(-L * dense)
def tones(v, pal, edge, wob=.05):  # clear steps of colour, no smooth shading
    v = v + G.normal(0, wob, len(v)); i = np.searchsorted(edge, v); c = pal[i]; return np.clip(c * (1 + G.normal(0, .035, (len(v), 1))) + G.normal(0, .010, (len(v), 3)), 0, 1)
def haze(c, z, near, far, most=1.):  # far away all colour goes to the colour of the air: gold by the sun, blue far from it
    return c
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
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); U = (XX - SX) / H; Vv = (YY - SY) / H; SUNNEAR = np.exp(-np.hypot(U * .75, Vv) * 2.6)
hor = float(see([[0, 1.0, -1e6]])[1][0])  # where water and sky would meet

# 1. sky: from gold to blue, in broad strokes
def sky():
    im = canvas(); h = np.clip((hor - YY) / hor, 0, 1)[..., None]; c = mix(hexa('ffd99a')[0], hexa('5f92c6')[0], step(.05, .95, h)); c = mix(c, hexa('ffe9b4')[0], np.clip(SUNNEAR * 1.35, 0, 1)[..., None]); im[..., :3] = c; im[..., 3] = 1
    n = 420; x = G.uniform(-.05, 1.05, n) * W; y = G.uniform(-.05, .62, n) * H; d = np.exp(-np.hypot((x - SX) / H * .75, (y - SY) / H) * 2.2); up = np.clip(1 - y / hor, 0, 1)[:, None]; col = mix(mix(hexa('f6b98a')[0], hexa('8fb4cf')[0], up), hexa('fff0c4')[0], np.clip(d * 1.2, 0, 1)[:, None]) * G.uniform(.95, 1.06, (n, 1)); m = np.zeros((n, 11), np.float32); m[:, 0], m[:, 1] = x, y; m[:, 2] = G.uniform(.10, .34, n) * H; m[:, 3] = m[:, 2] * G.uniform(.16, .34, n); m[:, 4] = G.normal(-.10, .10, n); m[:, 5:8] = col; m[:, 8] = .42; m[:, 9] = br.pick('puff', n, G); m[:, 10] = 1; br.lay(im, m)
    for cx, cy, w, k in ((.62, .16, .16, 34), (.50, .30, .10, 20), (.72, .33, .07, 14), (.13, .28, .08, 14)):
        x = cx * W + G.normal(size=k) * w * W * .5; y = cy * H + G.normal(size=k) * .022 * H - .05 * H * np.exp(-((x / W - cx) / w * 2) ** 2) * G.random(k); m = np.zeros((k, 11), np.float32); m[:, 0], m[:, 1] = x, y; m[:, 2] = G.uniform(.05, .11, k) * H; m[:, 3] = m[:, 2] * .55; m[:, 4] = G.normal(0, .3, k); m[:, 5:8] = mix(hexa('ffd9a8')[0], hexa('c9c4d6')[0], np.clip((cy * H - y) / (.05 * H) + .3, 0, 1)[:, None]); m[:, 8] = .55; m[:, 9] = br.pick('puff', k, G); m[:, 10] = 1; br.lay(im, m[np.argsort(y)])
    return im
# 2. far wood: soft flat layers, each one bluer and darker as it stands nearer
def far(im):
    for z, base, hi, col, lit, n, s in ((-150, 0, 10, 'b9b48f', 'f6d998', 1500, 1.5), (-95, 0, 9.5, '7f9c8c', 'd9cf84', 2300, 1.15), (-58, 0, 7.6, '2f6468', '8fa656', 4200, .66)):
        half = -z * .52 + 4; x = np.sort(G.uniform(-half, half, 46)); h = hi * (.55 + .45 * np.abs(np.sin(x * .13 + z)) + .16 * G.normal(size=46)) * (1 - .52 * np.exp(-((x / -z + .225) / .10) ** 2)); C = np.stack([x, h * .55, z + G.normal(0, 2, 46)], 1); r = np.stack([G.uniform(.05, .085, 46) * half * 1.1, h * .5, np.full(46, 3.)], 1)
        C = np.concatenate([C, np.stack([np.linspace(-half, half, 40), np.full(40, .8), np.full(40, z)], 1)]); r = np.concatenate([r, np.tile([[half / 14, 1.6, 2]], (40, 1))]); i = G.integers(0, len(C), n); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; P = C[i] + N * r[i] * G.random((n, 1)) ** .3; P[:, 1] = np.maximum(P[:, 1], LAKE)
        x_, y_, _ = see0(P); d = np.exp(-np.hypot((x_ - SX) / H * .8, (y_ - SY) / H) * 2.4); up = N[:, 1] * .6 - N[:, 0] * .5; c = np.where((up > .42)[:, None], mix(hexa(col)[0], hexa(lit)[0], .62), hexa(col)[0]); c = np.where((up < -.35)[:, None], c * .88, c); c = mix(c, hexa('ffe3a0')[0], np.clip(d * (1.15 if z < -60 else .92), 0, .92)[:, None]) * G.uniform(.96, 1.04, (n, 1)); br.lay(im, marks(P, s * G.uniform(.7, 1.3, n), c, 'mass', G.uniform(-3, 3, n), 1.15, .92, .7))
        y0 = hor + 2 * K; b = np.exp(-((YY - y0) / (H * .045)) ** 2) * (.34 if z < -60 else .22); im[..., :3] = mix(im[..., :3], mix(hexa('b9cbd0')[0], hexa('ffe2a4')[0], np.clip(SUNNEAR * 1.6, 0, 1)[..., None]), b[..., None])  # mist over the water
    return im
# 3. the dark wood at the right, behind her: one great mass with an edge full of light and holes
WOOD = hexa('08202c', '0f3238', '1f5342', '6f9a3c', 'dcd468', 'fff0a8')
def wood(im):
    C, r = [], []
    TREES = ((3.1, -16, 5.4, 1.5), (4.6, -14, 8.2, 1.9), (6.6, -12.5, 9.4, 2.3), (8.8, -12, 9.0, 2.4), (1.7, -20, 4.0, 1.5), (5.6, -11, 4.2, 1.5), (.5, -25, 3.0, 1.7), (7.6, -10.5, 3.2, 1.4), (3.3, -12.5, 2.2, 1.1))
    for x, z, h, w in TREES:
        k = 40; t = G.random(k); a = G.random(k) * 6.283; d = w * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** .7 * G.random(k) ** .5; C.append(np.stack([x + np.cos(a) * d, h * (.14 + .84 * t), z + np.sin(a) * d], 1)); r.append(np.repeat(G.uniform(.26, .74, (k, 1)), 3, 1) * [1.0, .86, 1.])
    b = np.stack([np.linspace(-2.5, 12, 40), G.uniform(.0, .4, 40), np.linspace(-26, -9, 40)], 1); C, r = np.concatenate(C + [b]), np.concatenate(r + [np.tile([[.7, .62, .8]], (40, 1))]); m = [bough([x, LAKE + .5, z], [x + .3, h * .9, z], .06 * w, .03, 0, 40) for x, z, h, w in TREES]
    p, P, v = crown(C, r, 34000, .17, dense=1.15, name='mass', sky=.05, pal=WOOD, side=.30); MIRROR or br.lay(im, np.concatenate(m)); br.lay(im, p); return im
TX = .34
# 4. the old tree at the left leans over the water; under its leaves the sun looks through
def tree(im):
    bough = lambda a, b, *k: globals()['bough'](np.add(a, [TX, 0, 0]), np.add(b, [TX, 0, 0]), *k); t = [bough([-3.05, -.4, -1.6], [-2.55, 1.5, -1.9], .27, .19, .05), bough([-2.55, 1.45, -1.9], [-1.7, 2.65, -2.3], .18, .10, -.05), bough([-1.75, 2.6, -2.3], [.4, 3.02, -2.9], .10, .035, -.05), bough([-2.55, 1.4, -1.9], [-3.6, 2.7, -2.], .15, .07), bough([-2.2, 2.0, -2.1], [-1.0, 2.36, -2.5], .07, .02, -.05), bough([-1.0, 2.86, -2.5], [-.25, 2.50, -2.7], .035, .012, -.05)]
    E = np.array([[-3.6, 2.7, -2.], [-3.0, 2.95, -2.2], [-2.4, 2.85, -2.2], [-1.8, 2.95, -2.4], [-1.2, 2.98, -2.5], [-.6, 3.1, -2.7], [.1, 3.12, -2.8], [.7, 3.2, -3.], [1.5, 3.3, -3.1], [-3.4, 2.2, -1.9], [-2.0, 3.0, -2.3]]); k = 9; C = np.repeat(E, k, 0) + G.normal(size=(len(E) * k, 3)) * [.34, .15, .34]; r = np.repeat(G.uniform(.11, .30, (len(C), 1)), 3, 1) * [1.25, .80, 1.1]
    tw = np.concatenate([mix(np.array(a), np.array(b), np.linspace(lo, 1.04, q)[:, None]) for a, b, lo, q in (([-2.2, 2.0, -2.1], [-1.0, 2.36, -2.5], .30, 24), ([-1.0, 2.86, -2.5], [-.25, 2.50, -2.7], .0, 16), ([-2.55, 1.4, -1.9], [-3.6, 2.7, -2.], .45, 14))]); tw = np.concatenate([tw, tw + [.05, -.10, 0]]) + G.normal(size=(len(tw) * 2, 3)) * [.10, .07, .10]; C = np.concatenate([C, tw]); r = np.concatenate([r, np.repeat(G.uniform(.035, .10, (len(tw), 1)), 3, 1) * [1.5, .8, 1.2]])
    C = np.concatenate([C, G.normal(size=(16, 3)) * [.30, .10, .15] + [-3.0, .0, -1.3]]) + [TX, 0, 0]; r = np.concatenate([r, np.full((16, 3), .085)]); p, P, v = crown(C, r, 19000, .058, dense=3.4, sky=.05); br.lay(im, np.concatenate(t)); br.lay(im, p)
    n = 1500; w = (np.sin(C[:, 0] * 5.1 + 1) + np.sin(C[:, 1] * 7 + C[:, 2] * 4) > .1) * r[:, 0] ** 2 * (C[:, 1] > 1.9) + 1e-6; i = G.choice(len(C), n, p=w / w.sum()); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; Q = C[i] + N * r[i] * 1.03; v = through(Q, C, r, 3.); c = tones(v, hexa('3e4270', '7d6a96', 'f0a59a', 'ffe6cc'), [.12, .36, .66]); return br.lay(im, marks(Q, .030 * G.uniform(.6, 1.2, n), c, 'petal', G.uniform(-3, 3, n), 1, 1, .6))
# 5. the pond: deep blue, all that stands behind it upside down in long flat strokes, a road of light under the sun
def lake(x, y): d = FW + RT * ((x - W / 2) / FOC)[:, None] + UP * ((H / 2 - y) / FOC)[:, None]; k = (LAKE - EYE0[1]) / np.minimum(d[:, 1], -1e-5); return EYE0 + d * k[:, None], k  # the place on the pond behind a point of the picture at rest
def afloat(P, k, sx, sy, col, name, al, hair=1., an=0.):  # marks that lie on the water and rock with it
    P = P + np.stack([.05 * np.sin(1.3 * T + P[:, 2] * 1.7) + .03 * T, 0 * k, 0 * k], 1); x, y, z = see(P); y = y + np.sin(2.1 * T + P[:, 0] * 2.1 + P[:, 2] * 3) * .006 * FOC / z; m = np.empty((len(P), 11), np.float32); f = k / z; m[:, 0], m[:, 1], m[:, 2], m[:, 3], m[:, 4], m[:, 5:8], m[:, 8], m[:, 9], m[:, 10] = x, y, sx * f, sy * f, an, col, al, br.pick(name, len(P), G), hair; return m
def pulse(n, slow=1.): return np.clip(.5 + .75 * np.sin(T * G.uniform(2.0, 5.0, n) * slow + G.uniform(0, 6.28, n)), 0, 1)  # each light lives for itself, swells and goes
def pond(im, mir):
    n = 19000; y = hor + (H * 1.04 - hor) * G.random(n) ** 1.55 + .6; x = G.uniform(-.06, 1.10, n) * W; y = np.sort(y); q = (y - hor) / (H - hor); P, k = lake(x, y); s = (2.2 + 15 * q) * K; o = canvas(); o[..., :3] = hexa('123b62')[0]; o[..., 3] = step(hor - .5, hor + .8, YY)
    m = afloat(P, k, s * G.uniform(2.4, 6, n), s * G.uniform(.30, .62, n), [0, 0, 0], 'dash', .85, .9, G.normal(0, .025, n)); w = np.sin(1.7 * T + P[:, 0] * 1.9 + P[:, 2] * 1.3); my = np.clip(m[:, 1] + (G.normal(0, 5, n) + 1.5 * w) * K * (.4 + 2.4 * q), 0, H - 1); mx = np.clip(m[:, 0] + (G.normal(0, 6, n) + 2 * w) * K * (.4 + 2 * q), 0, W - 1); c = map_mir(mir, my, mx); l = (c @ [.3, .55, .15])[:, None]
    deep = mix(hexa('1c4f78')[0], hexa('0a2548')[0], np.clip(q * 1.2, 0, 1)[:, None]); c = mix(deep, c * [.74, .84, 1.0], np.clip(.30 + .62 * l - .30 * q[:, None], .12, .86)); c = c + G.normal(0, .028, (n, 1)); m[:, 5:8] = np.clip(c, 0, 1); br.lay(o, m); a = step(hor - .5, hor + 1.5, YY)[..., None]; im[..., :3] = mix(im[..., :3], o[..., :3], a)
    def glint(n, wide, pow_, size, long, cols, al):  # the road of light
        y = hor + (H - hor) * G.random(n) ** pow_ + .5; q = (y - hor) / (H - hor); x = SX + G.normal(size=n) * wide * H * (.25 + 1.2 * q); P, k = lake(x, y); s = size * K * (.45 + 1.5 * q) * G.uniform(.5, 1.4, n) * (.55 + .55 * (u := pulse(n))); return afloat(P, k, s * long, s, cols[G.integers(0, len(cols), n)], 'dash', al * u, .4)
    br.lay(im, glint(2100, .13, 1.2, 2.6, 5, hexa('ffd27a', 'ffe6a8', 'ffc264'), .9)); br.lay(im, glint(1300, .24, 1.1, 1.7, 4.2, hexa('ffffff', 'fff4d0', 'cfe6ff'), 1.)); br.lay(im, glint(620, .75, .9, 1.3, 3.6, hexa('ffffff', 'bfe0ff'), 1.)); return im
def map_mir(mir, y, x): return np.stack([map_coordinates(mir[..., i], (y, x), order=1) for i in range(3)], -1).astype(np.float64)
def brink(im):  # reeds and stones at the foot of the wood
    n = 2600; x = G.uniform(-2.5, 9, n); z = -26 + 17 * (x + 2.5) / 14.5 + .75 + G.normal(0, .22, n) + .35 * np.sin(x * 2.1); h = G.uniform(.12, .46, n) * (.45 + .9 * np.abs(np.sin(x * 1.9) * np.sin(x * .7 + 1))); an = -1.5 + G.normal(.12, .22, n) + .10 * wind(x, 0, z); P = np.stack([x, LAKE + h * .42, z], 1); d = np.exp(-np.abs(see0(P)[0] - SX) / H * .9); a = marks(P, h * .55, tones(.06 + .5 * d + .62 * G.random(n) ** 4, WOOD[:5], [.14, .28, .50, .75]), 'blade', an); a[:, 3] *= .5; br.lay(im, a)
    k = 420; j = G.integers(0, n, k); Q = P[j]; Q[:, 1] = LAKE - .01; Q[:, 2] += .35; return br.lay(im, marks(Q, .018, hexa('7fa6ac', 'ffe9ae', '4f7f92')[G.integers(0, 3, k)], 'dash', 0, 12, .7))
def sparkle(im):  # laid on in light: small stars, and circles of light as a lens sees them
    n = 190; y = hor + (H * .97 - hor) * G.random(n) + .5; q = (y - hor) / (H - hor); x = SX + G.normal(size=n) * .42 * H * (.4 + 1.2 * q); P, k = lake(x, y); u = pulse(n, 1.3); s = (5 + 14 * G.random(n) ** 3) * K * (.6 + q) * (.4 + .6 * u); br.lay(im, afloat(P, k, s, s, hexa('fffbe8')[0], 'star', u))
    n = 74; y = hor + (H * .92 - hor) * G.random(n) ** .8 + 1; x = SX + G.normal(size=n) * .55 * H; P, k = lake(x, y); u = pulse(n, .6); s = (5 + 17 * G.random(n) ** 2) * K; return br.lay(im, afloat(P, k, s, s, hexa('ffe2a4', 'ffffff', 'cfe4ff', 'ffd08a')[G.integers(0, 4, n)], 'disc', G.uniform(.26, .62, n) * (.35 + .65 * u)))
# 6. the bank: tufts of grass bent by the wind, dark at the foot, burning at the tip
def shore(z): return .10 * np.sin(z * 2.2) + .05 * np.sin(z * 5.1)
GRASS = hexa('0a2230', '123c3c', '2f6b3c', '9dbb3e', 'f7e87c'); FLOW = hexa('ffffff', 'cfd8ff', 'ffd6dc')
def bank(z0, z1, n, h, back=0.):
    im = canvas(); m = []; z = G.uniform(z0, z1, n); half = (4.2 - z) * .56; x = G.uniform(-1, 1, n) * half; edge = -1.05 + .22 * np.sin(x * 1.7 + .6) + .09 * np.sin(x * 4.3); keep = z > edge; x, z = x[keep], z[keep]; e = np.clip((z - edge[keep]) / .9, 0, 1); y = LAKE + .37 * step(0, 1, e) + .02 * np.sin(x * 3); n = len(x); P = np.stack([x, y, z], 1); d = np.exp(-np.abs(see0(P)[0] - SX) / H * .8)
    br.lay(im, marks(P[: n // 2] - [0, .05, 0], .10 * G.uniform(.7, 1.3, n // 2), tones(np.full(n // 2, .3), GRASS[:3] * .85, [.25, .45], .12), 'dab', G.normal(0, .3, n // 2), 2.2))
    tuft = .5 + .5 * np.sin(x * 3.1 + np.sin(z * 4) * 1.3); spot = step(.15, .75, .5 + .5 * np.sin(x * 2.3 + 1.9 + z) * np.cos(x * .9 - z * 1.7)) ; hh = h * (.45 + .75 * tuft) * G.uniform(.6, 1.25, n); an = -1.42 + .62 * G.random(n) ** 1.2 + .15 * np.sin(x * 2) + .16 * wind(x, 0, z); L = [];
    for part, (up, sc) in enumerate(((.42, 1.), (.70, .55))):  # a blade, and its tip that the sun shines through
        Q = P + np.stack([np.cos(an) * hh * up, -np.sin(an) * hh * up, 0 * hh], 1); v = (.10 + .22 * tuft + .10 * d + .10 * spot if not part else .16 + .42 * d + .16 * tuft + .30 * spot); a = marks(Q, hh * .50 * sc, tones(v, GRASS, [.24, .40, .62, .88], .10), 'blade', an, 1., 1. if not part else .9, .7); a[:, 3] *= .36 if not part else .30; zz = -np.sort(-see(Q)[2]); L.append((zz, a))
    a = np.concatenate([L[0][1], L[1][1]]); br.lay(im, a[np.argsort(-np.concatenate([L[0][0], L[1][0]]) , kind='stable')]); k = n // 26; i = G.integers(0, n, k); Q = P[i] + np.stack([.35 * hh[i] + .02 - .10 * hh[i] * wind(x, 0, z)[i], hh[i] * .82, 0 * hh[i]], 1); c = FLOW[G.integers(0, 3, k)] * mix(np.array([.55, .58, .86]), np.array([1.08, 1.0, .86]), np.clip(d[i] * .9 + .7 * spot[i] - .35, 0, 1)[:, None])
    for j in range(4): br.lay(im, marks(Q + G.normal(0, .008, Q.shape), .013, np.clip(c * G.uniform(.88, 1.08, (k, 1)), 0, 1), 'petal', G.uniform(-3, 3, k), 1.2))
    return im
# 7. close before the lens, out of focus: a blossoming twig and grass, dark, with burning edges
def front():
    im = canvas(); C = np.array([[1.05, 1.62, 2.4], [.93, 1.70, 2.4], [1.16, 1.50, 2.5], [.80, 1.77, 2.35], [1.1, 1.74, 2.4]]); C = np.repeat(C, 6, 0) + G.normal(0, .045, (30, 3)); r = np.full((30, 3), .045); p, P, v = crown(C, r, 700, .030, dense=9, sky=.1); br.lay(im, bough([1.3, 1.45, 2.4], [.70, 1.79, 2.35], .014, .006, -.02)); br.lay(im, p); n = 120; Q = C[G.integers(0, 30, n)] + G.normal(0, .035, (n, 3)); br.lay(im, marks(Q, .016, hexa('ffe0d6', 'f0a8b0', 'b98fb8')[G.integers(0, 3, n)], 'petal', G.uniform(-3, 3, n), 1.1))
    n = 260; x = np.concatenate([G.uniform(-1.1, -.35, 170), G.uniform(.55, 1.1, 90)]); P = np.stack([x, np.full(n, .56), G.uniform(1.9, 2.5, n)], 1); h = G.uniform(.12, .30, n) * (.6 + .8 * np.abs(x)); an = -1.45 + .5 * G.random(n) + .12 * wind(x * 2); Q = P + np.stack([np.cos(an) * h * .5, -np.sin(an) * h * .5, 0 * h], 1); a = marks(Q, h * .55, tones(G.random(n) * .9, GRASS, [.35, .6, .8, .93]), 'blade', an); a[:, 3] *= .32; br.lay(im, a); return blur(im, 6.5)
def blur(im, r): a = gaussian_filter(im[..., 3], r * K); o = np.stack([gaussian_filter(im[..., i] * im[..., 3], r * K) for i in range(3)] + [a], -1); o[..., :3] /= np.maximum(a, 1e-3)[..., None]; return o
over = lambda im, l, k=1.: im.__setitem__((..., slice(0, 3)), mix(im[..., :3], l[..., :3], (l[..., 3] * k)[..., None]))
def petals(im, n, zlo, zhi, size, soft_=0.):  # blossom on the wind, from the left tree past her
    v = G.uniform(.35, .8, n); u = G.uniform(0, 6.28, n); x = G.uniform(-2.6, 2.4, n) + v * T; x = (x + 2.6) % 5. - 2.6; P = np.stack([x, G.uniform(.1, 2.4, n) - .10 * T + .05 * np.sin(2.6 * T + u), G.uniform(zlo, zhi, n)], 1); l = canvas(); d = np.exp(-np.abs(see0(P)[0] - SX) / H); c = mix(hexa('c58fae')[0], hexa('fff0dc')[0], np.clip(d + G.uniform(-.2, .5, n), 0, 1)[:, None]); br.lay(l, marks(P, size * G.uniform(.6, 1.3, n), c, 'petal', G.normal(.25, .5, n) + T * G.uniform(-2, 2, n), G.uniform(1.1, 2., n), 1, .7)); over(im, blur(l, soft_) if soft_ else l)
lin = lambda x: np.where(x <= .04045, x / 12.92, ((np.maximum(x, 0) + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
def flat(im, r):  # paint on her: inside a small window the calmest quarter wins, so shades become flat areas with clear borders
    f = im.astype(np.float32); s = max(1, round(r * K)); best, out = np.full(f.shape[:2], 9., np.float32), f.copy(); from_ = [(-s, -s), (-s, s), (s, -s), (s, s), (0, -s), (0, s), (s, 0), (-s, 0)]; m = np.stack([gaussian_filter(f[..., i], s * .6) for i in range(4)], -1); v = sum(gaussian_filter(f[..., i] ** 2, s * .6) - m[..., i] ** 2 for i in range(4))
    for dy, dx in from_: M = np.roll(m, (dy, dx), (0, 1)); V = np.roll(v, (dy, dx), (0, 1)); b = V < best; best = np.where(b, V, best); out = np.where(b[..., None], M, out)
    return out
def her(im):
    q = Image.open(f'{HER}/her{T0}.png').resize((W, H), Image.LANCZOS); a = np.asarray(q, np.float32) / 255; g = np.asarray(Image.open(f'{HER}/glow{T0}.png').convert('RGB').resize((W, H)), np.float32) / 255; p = a.copy(); p[..., :3] *= a[..., 3:]; f = flat(p, .8); wing = np.clip((p[..., 2] - np.maximum(p[..., 0] * .55, p[..., 1] * 1.25)) * 9, 0, 1) * (a[..., 3] > .5); wing = gaussian_filter(wing, 2 * K)[..., None]; f = mix(f, p, np.clip(wing * 1.3, 0, .8)); x, y, _ = see([[HX, 1.50, 0]]); face = np.exp(-(((XX - x[0]) / (H * .10)) ** 2 + ((YY - y[0]) / (H * .12)) ** 2) ** 2)[..., None]; f = mix(f, p, np.clip(face * 1.2, 0, 1)); im[..., :3] = im[..., :3] * (1 - f[..., 3:]) + f[..., :3]; l = strands(canvas(), True); l[..., 3] *= 1 - np.clip(a[..., 3] - wing[..., 0] * 1.4, 0, 1) * step(HX + .16, HX + .10, EYE[0] + (XX - W / 2) / FOC * EYE[2]); over(im, l); return g
HX = .50
LOCKS = [(.070, 1.43, .30, .034, -.16, 1.3), (.080, 1.47, .40, .046, -.06, .8), (.080, 1.55, .34, .034, .14, -.3), (.080, 1.515, .50, .054, .05, .3)]  # root (from her middle), length, half width, rise, how late the wave comes
def lock(root, l, wide, rise, late, m, thin=1.):  # one broad painted lock: dark below, gold in the middle, light above; it bends in one wave and ends in a point
    k = 46; t = np.linspace(0, 1, k); a = 4.6 * t - 3.6 * T - late; x = root[0] + l * (t - .06 * t * t); y = root[1] + l * (rise * t - .20 * t * t + .30 * t) + .045 * (np.sin(a) + .55) * t ** 1.15 - .02 * t; c = np.stack([x, y, np.full(k, root[2])], 1); D = np.gradient(c, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]; N = np.stack([-D[:, 1], D[:, 0], 0 * t], 1); w = wide * (1 - t ** 1.7) ** .9 * (.72 + .5 * np.sin(np.pi * np.minimum(1, t * 1.35 + .1))) + .0005; f = 11 if m else 1; L = []
    for i, o in enumerate(np.linspace(-1, 1, f) if m else [0.]):
        q = c + N * (o * w * .86)[:, None]; px, py, _ = see(q); col = hexa('7c4a28', 'a8692f', 'c98a3e', 'e3ae55', 'ffdf98')[int(np.clip(2.1 + 1.9 * o + .9 * np.sin(i * 2.4 + late * 5), 0, 4))]; L.append(marks(q, np.maximum(w * (1.9 / f if m else 1), .0011), col, 'dab', np.arctan2(np.gradient(py), np.gradient(px)), np.maximum(2.4, .024 * l / .4 / np.maximum(w * (1.9 / f if m else 1), .0011)), .95 if m else .8, .5))
    return np.concatenate(L)
def strands(im, back):  # her loose hair on the wind: behind her head the broad locks, over it a few single hairs
    if back: return br.lay(im, np.concatenate([lock(np.array([HX + x, y, -.05]), l, w, u, d, 1) for x, y, l, w, u, d in LOCKS]))
    return br.lay(im, np.concatenate([lock(np.array([HX + .10, y, .05]), l, .0016, u, d, 0) for y, l, u, d in ((1.53, .55, .12, .1), (1.48, .47, -.03, 1.0), (1.56, .38, .21, -.4))]))
def picture():
    global MIRROR; im = sky(); far(im); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); up = np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int); mir[:] = im[up]; mir[..., 3] = 1
    MIRROR = True; keep = G.bit_generator.state; wood(mir); tree(mir); MIRROR = False; G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, blur(w, .7))
    brink(im); tree(im); light = np.zeros((H, W, 4), np.float32); sparkle(light); petals(im, 70, -6, -.8, .022)
    over(im, bank(-1.4, -.05, 9000, .24)); g = her(im); strands(im, False); over(im, bank(.05, 1.0, 9000, .37)); petals(im, 34, .3, 1.5, .017, .8)
    # light: it eats the edges of all that is dark near the sun, beams under the leaves, bloom
    c = lin(im[..., :3]) + lin(g) * .9 + (light[..., :3] * light[..., 3:]) ** 2 * .9; r = np.hypot(U, Vv); c += np.exp(-(r / .040) ** 2)[..., None] * [5., 4.4, 3.] + np.exp(-r / .16)[..., None] * [.62, .42, .17] + np.exp(-r / .55)[..., None] * [.13, .070, .018]
    an = np.arctan2(Vv, U); ray = sum(w * np.sin(an * f + p) for w, f, p in ((.5, 9, 1), (.35, 17, 2.4), (.25, 31, .3), (.2, 5, 4))); c += (step(.05, .95, ray) * np.exp(-r / .50) * step(.03, .2, r))[..., None] * np.array([.30, .20, .08]) * .55
    over_ = lambda c, l: c * (1 - l[..., 3:]) + lin(l[..., :3]) * l[..., 3:]; c = over_(c, front()); c = np.maximum(c, 0); hot = np.maximum(c - .62, 0); hot = np.minimum(hot, 2.5)
    for s, k in ((3, .22), (9, .20), (28, .24)): c += np.stack([gaussian_filter(hot[..., i], s * K) for i in range(3)], -1) * k
    q = np.hypot((XX / W - .5) * 1.5, YY / H - .5); c *= (1 - .38 * step(.40, 1.0, q))[..., None]; c = 1 - np.exp(-c * 1.5); s = srgb(c); s = mix(s, s * s * (3 - 2 * s), .55); l = (s @ [.3, .55, .15])[..., None]; s = mix(l, s, 1.16); s = mix(s * mix(np.array([.90, .97, 1.12]), np.array([1.04, 1.0, .95]), step(.12, .62, l)), s, .3)
    paper = gaussian_filter(G.standard_normal((H, W)), 1.1 * K); s = s * (1 + .007 * (paper / paper.std()))[..., None]; return np.clip(s, 0, 1)
if __name__ == '__main__': import time; t = time.time(); Image.fromarray((picture() * 255 + .5).astype(np.uint8)).save(OUT); print(OUT, round(time.time() - t, 1), 's')
