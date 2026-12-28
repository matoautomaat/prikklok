# Film 2 painted: what the wide shots share. After kit.start(...): from kit import *; from wide import *
import kit
from kit import *
NIGHT = hexa('050b1c', '0e1a38', '24375f', '56689a', 'a9b4da')  # asleep: every picture in the first 28 seconds goes through these five
def asleep(im, awake=0., rose=0.):  # awake: 0 = asleep, 1 = as painted; a number or a map of the picture (H, W). Lay it on before finish(..., sun=0)
    l = np.clip(im[..., :3] @ [.32, .50, .18], 0, 1); x = np.clip(l * .92, 0, 1); o = np.stack([np.interp(x, [0, .16, .40, .70, 1.], NIGHT[:, i]) for i in range(3)], -1); a = np.asarray(awake, np.float32); a = a[..., None] if a.ndim else a
    im[..., :3] = mix(mix(o, im[..., :3], .10), im[..., :3], a); return im
def pad(x, z, s, open_, seed):  # a leaf on the water with an edge of light, and a lily
    g = np.random.default_rng(seed); n = 260; a = g.uniform(.25, 6.03, n); q = np.sqrt(g.random(n)); P = np.stack([x + s * q * np.cos(a), np.full(n, LAKE + .012), z + s * q * np.sin(a)], 1); edge = np.clip((q - .86) * 9, 0, 1) * (np.sin(a) < .2); m = marks(P, .030 * s / .2, tones(.12 + .22 * g.random(n) + .5 * edge + .25 * nearsun(P, 1.2), GRASS, [.24, .40, .62, .88]), 'dash', 0, 3., .95); return m
def lily(x, z, s, open_, seed):
    g = np.random.default_rng(seed); L = []; y0 = LAKE + .02
    for ring, (n, r, up, tone) in enumerate(((11, 1., .30, .30), (10, .80, .62, .55), (8, .55, .92, .85))):
        for i in range(n):
            a = 2 * np.pi * (i + .5 * ring) / n + g.normal(0, .06); k = 7; t = np.linspace(.12, 1, k); el = mix(1.35, up * 1.1 + .1, open_); R = s * r * t; P = np.stack([x + R * np.cos(a) * np.cos(el * t ** .6), y0 + R * np.sin(el * t ** .6) * .95, z + R * np.sin(a) * np.cos(el * t ** .6)], 1); w = s * .17 * np.sin(np.pi * np.clip(t * .86 + .1, 0, 1)) ** .7
            far_ = .5 - .5 * np.sin(a); v = tone * .55 + .30 * t + .30 * far_ + g.normal(0, .04); col = tones(np.clip(np.full(k, v) , 0, 1.2), hexa('5a4a86', 'a8659a', 'e58bb0', 'ffd0cf', 'fff4dc'), [.30, .52, .78, 1.0], .03); px, py, _ = see(P); L.append((-(P[-1, 2]), marks(P, np.maximum(w, .002), col, 'dab', np.arctan2(np.gradient(py), np.gradient(px)), 1.5, 1., .5)))
    L = [m for _, m in sorted(L, key=lambda q: -q[0])]; k = 40; a = g.uniform(0, 6.28, k); P = np.stack([x + .16 * s * np.cos(a) * g.random(k), y0 + s * .42 + .08 * s * g.random(k), z + .16 * s * np.sin(a)], 1); return np.concatenate(L[: len(L) // 2] + [marks(P, .035 * s, hexa('ffb838', 'ffe27a')[g.integers(0, 2, k)], 'dab', 1.5, 2)] + L[len(L) // 2:])
def ground(y):  # for each point of the picture: where it lies on the plane y (x, z), and nan above it
    d = (FW[None, None] + RT * ((XX - W / 2) / FOC)[..., None] + UP * ((H / 2 - YY) / FOC)[..., None]); k = np.where(d[..., 1] < -1e-4, (y - EYE[1]) / np.minimum(d[..., 1], -1e-4), np.nan); return EYE[0] + d[..., 0] * k, EYE[2] + d[..., 2] * k
def oak(x, y, z, h, w, seed, lean=0., pal=WOOD, size=.17, n=5200, dense=1.7, low=.0, kind=None):  # an old tree, three characters: 0 a trunk that forks, 1 a tall one with side boughs up to the top, 2 two trunks that bend away from each other. Small unequal balls of leaf along the boughs, holes between. Gives (wood, leaves)
    g = np.random.default_rng(seed); kind = seed % 3 if kind is None else kind; b0 = np.array([x - lean * .1 * h, y + .1, z]); C, r, m = [], [], []
    def arm(s0, e, k, w0, sag=.05): m.append(bough(s0, e, w0 * h, .006 * h, sag * h, 26)); t = g.uniform(.34, 1.08, k)[:, None]; c = mix(np.asarray(s0), np.asarray(e), t) + g.normal(0, 1, (k, 3)) * [.17 * w, .055 * h, .22 * w]; c[:, 1] += .02 * h - sag * h * .5; C.append(c); r.append(np.repeat(g.uniform(.07, .20, (k, 1)), 3, 1) * [1.35, .80, 1.2] * w * .95)
    if kind == 0:
        top = np.array([x + lean * h * .30, y + h * .42, z]); m.append(bough(b0, top, .052 * h, .036 * h, -.02 * h * lean, 40))
        for i in range(7): a = mix(-1.25, 1.25, (i + .5) / 7) + g.normal(0, .10); L = w * g.uniform(.8, 1.1) * (.75 + .5 * abs(np.sin(a))); arm(mix(np.array([x, y + h * .24, z]), top, g.uniform(.3, 1.)), top + [np.sin(a) * L + lean * .1 * h, max(np.cos(a) * h * .52 * g.uniform(.8, 1.1), .02 * h), g.normal(0, .35) * w], 15, .022, .05 * abs(np.sin(a)))
    elif kind == 1:
        mid = np.array([x + (lean * .15 + .02) * h, y + h * .45, z]); top = np.array([x + lean * h * .30 - .02 * h, y + h * .90, z]); m += [bough(b0, mid, .042 * h, .032 * h, .012 * h, 40), bough(mid - [0, .02 * h, 0], top, .032 * h, .008 * h, -.01 * h, 40)]
        for i in range(10): f = mix(.30, .93, i / 9); s0 = mix(b0, mid, f / .5) if f < .5 else mix(mid, top, (f - .5) / .45); L = w * mix(1.05, .32, ((f - .30) / .63) ** 1.4) * g.uniform(.8, 1.15); arm(s0, s0 + [(-1) ** i * L, h * g.uniform(.02, .10), g.normal(0, .3) * w], 11, .015, .015)
    else:
        for d, q in ((-1, 1.), (1, .82)):
            k1 = b0 + [d * .035 * h, 0, 0]; k2 = b0 + [d * w * .30, h * .30 * q, 0]; k3 = b0 + [d * w * .36 + lean * .3 * h, h * .60 * q, 0]; m += [bough(k1, k2, .040 * h * q, .030 * h * q, .035 * h, 34), bough(k2 - [0, .01 * h, 0], k3, .030 * h * q, .018 * h * q, -.02 * h, 34)]
            for i in range(5): a = mix(-.75, 1.35, (i + .5) / 5) * d + g.normal(0, .1); L = w * g.uniform(.55, .85); arm(mix(k2, k3, g.uniform(.45, 1.)), k3 + [np.sin(a) * L, max(np.cos(a) * h * .36 * g.uniform(.8, 1.1), -.02 * h), g.normal(0, .3) * w], 12, .017, .04 * abs(np.sin(a)))
    if low: k = 26; C.append(np.stack([x + g.normal(0, w * .8, k), y + g.uniform(.0, low, k), z + g.normal(0, .4, k)], 1)); r.append(np.repeat(g.uniform(.12, .3, (k, 1)), 3, 1) * [1.5, .8, 1.] * w * .5)
    C, r = np.concatenate(C), np.concatenate(r); d = np.sort(np.linalg.norm((C[:, None] - C[None])[..., :2], axis=2), 1); ok = d[:, 3] < .30 * w; C, r = C[ok], r[ok]; p, P, v = crown(C, r, n, size, dense=dense, name='mass' if size > .1 else 'leaf', sky=.05, pal=pal, side=.26); return np.concatenate(m), p
TREES = ((-9.6, -15, 9.5, 3.4, .1), (-7., -18, 7.6, 2.8, .25), (-4.6, -21, 5.2, 2.2, .1), (-11.5, -13, 7., 3., .2), (8.8, -12, 9.6, 3.6, -.2), (6.3, -13.5, 8.6, 3.2, -.15), (4.4, -15.5, 6.6, 2.6, -.25), (10.4, -10.5, 6., 2.6, -.1), (2.8, -19, 4.2, 2.0, -.2), (7.4, -10.5, 4., 2.0, -.3))
def wood(im, trees=TREES, hedge=True):  # the dark wood round the pond, open where the sun comes
    for i, (x, z, h, w, l) in sorted(enumerate(trees), key=lambda q: q[1][1]): m, p = oak(x, LAKE + .28, z, h, w, 100 + i, l, low=1.0); kit.MIRROR or br.lay(im, m); br.lay(im, p)
    if hedge: q = np.linspace(-1, 1, 150); C = np.stack([q * 15, LAKE + G.uniform(.0, .30, 150) + .75 * np.clip(np.sin(q * 17) + .5 * np.sin(q * 41), 0, 2) * G.random(150), -23 + 10.5 * np.abs(q) ** 1.6 + G.normal(0, .3, 150)], 1); r = np.repeat(G.uniform(.25, .75, (150, 1)), 3, 1) * [1.2, .8, 1.]; br.lay(im, crown(C, r, 9000, .13, dense=1.15, name='mass', sky=.05, pal=WOOD, side=.30)[0])
    return im
def reeds(n, x0, x1, z, h, r=6., y=None, seed=5, lit=.9, wide=.32):  # close before the lens, out of focus
    g = np.random.default_rng(seed); im = canvas(); x = g.uniform(x0, x1, n); hh = h * g.uniform(.5, 1.1, n); an = -1.50 + g.normal(.06, .16, n) + .10 * wind(x * 2); P = np.stack([x + np.cos(an) * hh * .5, np.full(n, LAKE if y is None else y) - np.sin(an) * hh * .5, np.full(n, z)], 1); a = marks(P, hh * .55, tones(g.random(n) * lit, GRASS, [.35, .6, .8, .93]), 'blade', an); a[:, 3] *= wide; br.lay(im, a); return blur(im, r)
def join(*l):  # several near layers to one, for finish
    o = l[0]
    for q in l[1:]: a = o[..., 3].copy(); over(o, q); o[..., 3] = 1 - (1 - a) * (1 - q[..., 3])
    return o
def rose(im, k=1.):  # one thin warm line where the day will come
    b = np.exp(-((YY - hor * .80) / (H * .085)) ** 2) * np.exp(-(U * 1.1) ** 2) * k; l = im[..., :3] @ np.array([.32, .50, .18], np.float32); b = b * step(.35, .62, l); im[..., :3] = mix(im[..., :3], hexa('e79a92')[0] * (.62 + .5 * l[..., None]), (.75 * b)[..., None]); return im
def koi(im, fish):  # fish under the water: x, z, half length, way, second colour
    for x, z, s, a, c2 in fish:
        t = np.linspace(-1, 1, 26); b = .16 * np.sin(t * 2.6 - 5 * T + x) * (t + 1) * .5; px = x + s * (t * np.cos(a) - b * np.sin(a)); pz = z + s * (t * np.sin(a) + b * np.cos(a)); w = s * .13 * np.sqrt(np.clip(1 - t ** 2, 0, 1)) * (1.15 - .3 * (t + 1)) + s * .015
        px = px - .55 * s * T * np.cos(a); pz = pz - .55 * s * T * np.sin(a); br.lay(im, marks(np.stack([px, np.full(26, LAKE), pz], 1), w, hexa('e8743a', 'f4a060', 'fbe3cc')[np.where(np.sin(t * 4 + x * 9) > .2, 2 if c2 else 1, 0)], 'dash', 0, 2.2, .7))
from PIL import ImageDraw
def face(im, F, col, n=300, along='u', name='dash', thick=.05, long=5., var=.10, edge=None, shade=None):  # one painted face of a building: F(u, v) gives places in the world, u and v from 0 to 1. A closed ground, and strokes that follow the form over it
    k = 24; t = np.linspace(0, 1, k); o = np.concatenate([F(t, 0 * t), F(0 * t + 1, t), F(t[::-1], 0 * t + 1), F(0 * t, t[::-1])]); x, y, z = see(o)
    if z.min() < .1: return im
    q = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(q).polygon([(float(a) * 2, float(b) * 2) for a, b in zip(x, y)], fill=255); m = np.asarray(q.resize((W, H), Image.LANCZOS), np.float32) / 255; c = np.asarray(hexa(col)[0] if isinstance(col, str) else col, float); l = canvas(); l[..., :3] = c; l[..., 3] = 1
    u, v = G.random(n), G.random(n); P = F(u, v); e = .02; Q = F(u + e, v) if along == 'u' else F(u, v + e); a, b, _ = see(P); a2, b2, _ = see(Q); s = G.normal(0, var, n) if shade is None else shade(u, v) + G.normal(0, var, n); cc = np.clip(c * (1 + s[:, None]) + np.clip(s, 0, 1)[:, None] * [.16, .10, .02], 0, 1); br.lay(l, marks(P, thick, cc, name, np.arctan2(b2 - b, a2 - a), long, .85)); im[..., :3] = mix(im[..., :3], l[..., :3], m[..., None]); im[..., 3] = np.maximum(im[..., 3], m); return im
def flatface(a, b, c): a, b, c = (np.asarray(q, float) for q in (a, b, c)); return lambda u, v: a + (b - a) * np.asarray(u)[:, None] + (c - a) * np.asarray(v)[:, None]  # a corner, the end of u, the end of v
def post(im, a, b, w, col='7e2a22', lit='d0603a', side=-1):  # a round post: dark, with a burning edge at the side of the sun
    m = bough(a, b, w, w * .92, 0, 40, (col, col)); m = m[:160]; m[:, 5:8] = hexa(col)[0] * .62; br.lay(im, m); n = 60; t = G.random(n)[:, None]; P = mix(np.array(a, float), np.array(b, float), t); P[:, 0] += side * w * G.uniform(-.2, .75, n); br.lay(im, marks(P + [0, 0, w], w * .14, hexa(col, lit)[(G.random(n) < .45).astype(int)], 'dash', 1.571, 6, .8)); return im
def lantern(im, light, x, y, z, s, on=1.):
    br.lay(im, marks(np.array([[x, y, z]]), s, mix(hexa('4a2a2a')[0], hexa('ffd98a')[0], on), 'disc', 0, .86)); n = 14; t = np.linspace(-.8, .8, n); br.lay(im, marks(np.stack([x + 0 * t, y + t * s, np.full(n, z + .02)], 1), s * .035, mix(hexa('2a1a1c')[0], hexa('e0793a')[0], on), 'dash', 0, 18 * np.sqrt(1 - t ** 2), .8)); br.lay(im, marks(np.array([[x, y + s * 1.02, z], [x, y - s * 1.02, z]]), s * .13, hexa('7a2a22')[0], 'dab', 0, 3.4)); br.lay(im, marks(np.array([[x, y - s * 1.5, z]]), s * .06, hexa('b8402e')[0], 'dash', 1.571, 6))
    br.lay(light, marks(np.array([[x, y, z]]), s * 3.4, hexa('ffb45a')[0], 'soft', 0, 1, .55 * on))
def roof(im, x, y, z, w, d, h, ov=.7, lift=.55, sun=.35, col='1f4f55', lean=0.):  # tiles in long rows, corners that turn up. The slope we see comes towards us
    def F(u, v): u, v = np.asarray(u, float), np.asarray(v, float); s = u * 2 - 1; half = mix(w * .40, w / 2 + ov, v); return np.stack([x + s * half, y + h * (1 - v) ** 1.35 + lift * np.abs(s) ** 5 * v ** 2 + lean * s, z + (d / 2 + ov) * v], 1)
    face(im, F, col, 900, 'v', thick=.028, long=9, var=.20, shade=lambda u, v: sun * (1 - u) * 1.5 - .25 + .5 * (np.sin(u * 160) > .4) * (1 - u))
    t = np.linspace(0, 1, 90); P = F(t, 0 * t + 1); c = tones(.75 - .6 * t, hexa('1a2a30', '39483f', '8a7a48', 'e0b464'), [.2, .5, .75]); br.lay(im, marks(P, .07, c, 'dash', 0, 3.)); br.lay(im, marks(P - [0, .10, .05], .06, hexa('3a1a1c')[0], 'dash', 0, 3)); br.lay(im, marks(F(t, 0 * t), .11, hexa('16343a')[0], 'dab', 0, 2.4)); return im
WIN = []  # every window of our house after house(): x, y, z, half width, how much its light is on
def bricks(im, a, b, c, s, n=700, dark=0.):  # a wall of red-brown brick: a = corner, b = end along the ground, c = end upwards, s = height of one row
    a, b, c = (np.asarray(q, float) for q in (a, b, c)); F = flatface(a, b, c); face(im, F, '4e2a28', 120, thick=s * .8, var=.10); rows = max(3, int(np.linalg.norm(c - a) / s)); g = np.random.default_rng(9); m = max(1, int(np.linalg.norm(b - a) / (2.35 * s))); R, Q = np.meshgrid(np.arange(rows), np.arange(m + 1)); v = (R.ravel() + .5) / rows; u = np.clip((Q.ravel() + .5 * (R.ravel() % 2)) / m, .01, .99); n = len(u); px, py, _ = see(F(np.array([0., 1.]), np.array([.5, .5]))); an = np.arctan2(py[1] - py[0], px[1] - px[0]); l = canvas(); br.lay(l, marks(F(u, v) + [0, 0, .01], s * .40, tones(.42 + .30 * (1 - u) - dark + .12 * v, hexa('3a1c22', '63302a', '8c4530', 'b4603c', 'e08e54'), [.22, .42, .62, .82], 0) * (1 + g.normal(0, .13, n))[:, None], 'dab', an, 2.5, .95, .3))
    x, y, _ = see(F(np.array([0, 1, 1, 0.]), np.array([0, 0, 1, 1.]))); q = Image.new('L', (W, H)); ImageDraw.Draw(q).polygon([(float(p), float(r)) for p, r in zip(x, y)], fill=255); l[..., 3] *= np.asarray(q, np.float32) / 255; return over(im, l)
def window(im, light, x, y, z, w, h, o, k, shut=True):  # panes with a cross, a stone sill, green shutters; o: the light behind it
    face(im, flatface([x - w, y - h, z], [x + w, y - h, z], [x - w, y + h, z]), mix(hexa('22345c')[0], hexa('ffc864')[0], o), 70, var=.12, thick=.05 * k); wd = hexa('2a2430')[0] if o < .5 else hexa('5a2a1c')[0]
    for q in (-1, 0, 1): br.lay(im, marks(np.stack([np.full(12, x + q * w), np.linspace(y - h, y + h, 12), np.full(12, z + .02)], 1), .026 * k, wd, 'dash', 1.571, 5))
    for q in (-1, -.33, .33, 1): br.lay(im, marks(np.stack([np.linspace(x - w, x + w, 9), np.full(9, y + q * h), np.full(9, z + .02)], 1), .022 * k, wd, 'dash', 0, 5))
    face(im, flatface([x - w * 1.25, y - h - .12 * k, z + .05], [x + w * 1.25, y - h - .12 * k, z + .05], [x - w * 1.25, y - h, z + .05]), '8a8694', 24, thick=.03 * k)
    for d in (-1, 1) if shut else ():
        a, b = x + d * w * 1.10, x + d * w * 1.98; a, b = min(a, b), max(a, b); face(im, flatface([a, y - h * 1.04, z + .06], [b, y - h * 1.04, z + .06], [a, y + h * 1.04, z + .06]), '2f6b50', 46, thick=.03 * k, var=.16, shade=lambda u, v: .35 * (1 - u) - .1)
        for q in np.linspace(-.85, .85, 9): br.lay(im, marks(np.stack([np.linspace(a, b, 6), np.full(6, y + q * h), np.full(6, z + .07)], 1), .011 * k, hexa('163c34')[0], 'dash', 0, 5, .8))
    WIN.append((x, y, z, w, o)); o > 0 and br.lay(light, marks(np.array([[x, y, z]]), 1.0 * k, hexa('ffae50')[0], 'soft', 0, 1, .38 * o))
def house(im, light, x, y, z, k=1., on=(1, 1, 1, 1, 1, 1), roses=1.):  # OUR house of the game: two floors of red-brown brick, green shutters, stepped gable with a round window, two chimneys, a porch with a green roof, red posts and lanterns, climbing roses. x: its middle, k: its size, on: the lights of the columns from left to right, the last one the door and its lanterns
    WIN.clear(); w, h, d = 11.6 * k, 3.7 * k, 4.4 * k; zf = z + d / 2; e = y + h; s = .115 * k; X = lambda f: x + f * w; dk = hexa('2a1a22')[0]
    for f in (-.30, .30): bricks(im, [X(f) - .24 * k, e + .5 * k, z + .2], [X(f) + .24 * k, e + .5 * k, z + .2], [X(f) - .24 * k, e + 2.75 * k, z + .2], s, 90); face(im, flatface([X(f) - .30 * k, e + 2.70 * k, z + .25], [X(f) + .30 * k, e + 2.70 * k, z + .25], [X(f) - .30 * k, e + 2.88 * k, z + .25]), '6a6474', 20, thick=.04 * k)
    bricks(im, [X(-.5), y, zf], [X(.5), y, zf], [X(-.5), e + .1 * k, zf], s, 2600); face(im, flatface([X(-.5), y, zf + .03], [X(.5), y, zf + .03], [X(-.5), y + .28 * k, zf + .03]), '5c5a6e', 90, thick=.05 * k, var=.18); roof(im, x, e, z - .1 * k, w, d, 1.95 * k, .42 * k, .55 * k, col='24505a')
    face(im, flatface([X(-.5) - .35 * k, e - .10 * k, zf + .45 * k], [X(.5) + .35 * k, e - .10 * k, zf + .45 * k], [X(-.5) - .35 * k, e + .05 * k, zf + .45 * k]), '7e2a24', 90, thick=.03 * k, var=.2)
    for i, (gw, gy) in enumerate(((1.55, 1.05), (1.18, 1.62), (.80, 2.18), (.46, 2.70))): g0 = -.1 if i == 0 else (1.05, 1.62, 2.18)[i - 1]; bricks(im, [x - gw * k, e + g0 * k, zf + .5 * k], [x + gw * k, e + g0 * k, zf + .5 * k], [x - gw * k, e + gy * k, zf + .5 * k], s, 260 - 50 * i); face(im, flatface([x - gw * k - .08 * k, e + gy * k - .03 * k, zf + .54 * k], [x + gw * k + .08 * k, e + gy * k - .03 * k, zf + .54 * k], [x - gw * k - .08 * k, e + gy * k + .08 * k, zf + .54 * k]), '2f7a70', 26, thick=.03 * k, var=.2)
    t = np.linspace(0, 6.283, 40); c = np.array([x, e + 1.15 * k, zf + .56 * k]); br.lay(im, marks(c[None], .50 * k, hexa('8a8694')[0], 'disc')); br.lay(im, marks(c[None], .41 * k, mix(hexa('22345c')[0], hexa('ffc864')[0], on[2]), 'disc')); br.lay(im, marks(np.stack([c[0] + 0 * t, c[1] + .4 * k * np.cos(t), c[2] + 0 * t], 1), .025 * k, dk, 'dash', 1.571, 4)); br.lay(im, marks(np.stack([c[0] + .4 * k * np.cos(t), c[1] + 0 * t, c[2] + 0 * t], 1), .025 * k, dk, 'dash', 0, 4)); on[2] > 0 and br.lay(light, marks(c[None], .9 * k, hexa('ffae50')[0], 'soft', 0, 1, .35 * on[2]))
    for i, f in enumerate((-.40, -.245, .245, .40)):
        for q in (.98, 2.62): window(im, light, X(f), y + q * k, zf + .04, .36 * k, .52 * k, on[(0, 1, 3, 4)[i]], k)
    window(im, light, x, y + 3.02 * k, zf + .04, .46 * k, .40 * k, on[2], k, False); o = on[5]; zp = zf + 1.0 * k
    face(im, flatface([x - .52 * k, y + .2 * k, zf + .05], [x + .52 * k, y + .2 * k, zf + .05], [x - .52 * k, y + 1.75 * k, zf + .05]), mix(hexa('2a1c26')[0], hexa('6a3020')[0], o), 60, 'v', thick=.04 * k)
    for f in (-.95, .95): window(im, light, x + f * k, y + 1.05 * k, zf + .04, .22 * k, .50 * k, o, k, False)
    for f in (-1.45, -.70, .70, 1.45): post(im, [x + f * k, y + .1 * k, zp], [x + f * k, y + 2.0 * k, zp], .085 * k)
    face(im, flatface([x - 1.7 * k, y, zp + .1], [x + 1.7 * k, y, zp + .1], [x - 1.7 * k, y + .2 * k, zp + .1]), '77748a', 40, thick=.04 * k); face(im, flatface([x - 1.65 * k, y + 1.95 * k, zp], [x + 1.65 * k, y + 1.95 * k, zp], [x - 1.65 * k, y + 2.12 * k, zp]), '8e2f26', 40, thick=.03 * k); roof(im, x, y + 2.10 * k, zf + .2 * k, 3.3 * k, 1.5 * k, .62 * k, .28 * k, .26 * k, col='1f6a62')
    for f in (-1.08, 1.08): lantern(im, light, x + f * k, y + 1.66 * k, zp + .05, .13 * k, o)
    if roses:  # roses climb between the windows
        C = np.concatenate([np.stack([X(f) + G.normal(0, .16 * k, m) + .12 * k * np.sin(np.linspace(0, 6, m)), np.linspace(y + .1 * k, y + a * k, m), np.full(m, zf + .16)], 1) for f, a, m in ((-.48, 3.5, 26), (-.322, 2.9, 20), (-.165, 2.3, 16), (.165, 2.6, 18), (.322, 3.2, 22), (.485, 3.6, 28))]); m = len(C); r = np.repeat(G.uniform(.07, .19, (m, 1)), 3, 1) * k; br.lay(im, crown(C, r, 3000, .055 * k, dense=1.8)[0]); ripe(im, C, r * 1.05, 900, .042 * k, dense=.8)
    return im
def ripe(im, C, r, n, s=.05, seed=1, dense=.9):  # blossom that covers balls of leaf; dark violet inside, burning at the edge
    w = r[:, 0] ** 2; i = G.choice(len(C), n, p=w / w.sum()); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; Q = C[i] + N * r[i] * G.random((n, 1)) ** .3; v = through(Q, C, r, dense) + .16 * (dense < 2) * np.maximum(N[:, 1], 0); return br.lay(im, marks(Q + wind(Q[:, 0], Q[:, 1], Q[:, 2])[:, None] * [.02, .01, 0], s * G.uniform(.6, 1.25, n), tones(v, hexa('74548e', 'b8749e', 'e08fa8', 'f6b2ac', 'ffe2cc'), [.05, .16, .36, .66]), 'petal', G.uniform(-3, 3, n), 1.15, 1, .6))
def cherry(im, x, y, z, h, w, seed, lean=0., n=9000, s=.09):  # the oak's boughs, blossom for leaves
    g = np.random.default_rng(seed); m, p = oak(x, y, z, h, w, seed, lean, n=10, kind=0); br.lay(im, m); C, r = [], []; top = np.array([x + lean * h * .30, y + h * .42, z])
    for i in range(9): a = mix(-1.35, 1.35, (i + .5) / 9) + g.normal(0, .1); L = w * g.uniform(.8, 1.1); e = top + [np.sin(a) * L + lean * .1 * h, max(np.cos(a) * h * .5, 0), g.normal(0, .3) * w]; k = 14; t = g.uniform(.35, 1.08, k)[:, None]; C.append(mix(top, e, t) + g.normal(0, 1, (k, 3)) * [.15 * w, .05 * h, .2 * w]); r.append(np.repeat(g.uniform(.07, .18, (k, 1)), 3, 1) * [1.4, .75, 1.2] * w)
    return ripe(im, np.concatenate(C), np.concatenate(r), n, s)
def ripple(im, light, x, z, R, n=3):  # rings on the water
    for q in range(n): m = 90; a = G.uniform(0, 6.283, m); r = R * (1 - .27 * q); br.lay(light, marks(np.stack([x + r * np.cos(a), np.full(m, LAKE + .003), z + r * np.sin(a)], 1), .006 * (1 + R), hexa('ffe2a4', 'bfe6ff')[G.integers(0, 2, m)], 'dash', 0, 5, .5))
NONE = lambda: np.zeros((H, W, 3), np.float32)
def back(lake_=True, trees=TREES, **k):  # sky, far wood, dark wood and the pond with all of it upside down
    im = sky(**k); far(im); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); up = np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int); mir[:] = im[up]; mir[..., 3] = 1
    if lake_: mirror(True); keep = G.bit_generator.state; wood(mir, trees); mirror(False); G.bit_generator.state = keep; pond(im, mir)
    w = canvas(); wood(w, trees); over(im, blur(w, .7)); return im
def lawn(im, z0, z1, n=9000, half=16, y=.0, h=.22, hill=lambda x, z: 0 * x, seed=2):  # land from far to near: broad strokes for the ground, tufts that catch the light, flowers in drifts. hill(x, z): how high it lies
    g = np.random.default_rng(seed); z = z1 - (z1 - z0) * g.random(n) ** 1.7; x = g.uniform(-1, 1, n) * np.minimum(half, 2 + (EYE0[2] - z) * .75); P = np.stack([x, y + hill(x, z), z], 1); dist = EYE0[2] - z
    a = marks(P - [0, .10, 0], .055 * dist ** .75, tones(.10 + .16 * nearsun(P, .8) + .10 * np.sin(x * 1.3 + z), GRASS[:4], [.12, .25, .42], .07), 'dab', g.normal(0, .12, n), 3.); hh = h * g.uniform(.5, 1.3, n) * (.6 + .5 * np.sin(x * 1.9 + z * 1.1)) + .04; an = -1.45 + .5 * g.random(n) + .14 * wind(x, 0, z); Q = P + np.stack([np.cos(an) * hh * .5, -np.sin(an) * hh * .5 - .03, 0 * hh], 1); b = marks(Q, hh * .55, tones(.10 + .34 * nearsun(P, .75) + .34 * g.random(n) + .18 * np.sin(x * 1.3 + z), GRASS, [.24, .42, .66, .92]), 'blade', an); b[:, 3] *= .34
    da, db = (np.sort(-see(q)[2]) for q in (P - [0, .10, 0], Q)); br.lay(im, np.concatenate([a, b])[np.argsort(np.concatenate([da[da < -.2], db[db < -.2]]), kind='stable')]);  # marks() leaves out what stands before the lens
    s = np.sin(x * 1.1 + z * .7) * np.cos(x * .5 - z * 1.3) + g.normal(0, .55, n) > 1.0; Q = P[s] + [0, h * .9, 0]; k = len(Q); c = FLOW[g.integers(0, 3, k)] * mix(np.array([.60, .60, .86]), np.array([1.05, .98, .86]), np.clip(nearsun(Q, .8) + g.uniform(-.2, .3, k), 0, 1)[:, None])
    for j in range(3): br.lay(im, marks(Q + g.normal(0, .02, Q.shape), .0052 * dist[s] ** .75, np.clip(c, 0, 1), 'petal', g.uniform(-3, 3, k), 1.2))
    return im
def birds(im, l):  # x, y, z, size, beat
    for x, y, z, s, b in l:
        up = .55 * np.sin(b + 7 * T)
        for d in (-1, 1): t = np.linspace(0, 1, 9); P = np.stack([x + d * s * t, y + s * (up * t - .5 * up * t ** 2 + .12 * np.sin(3.1 * t)), np.full(9, z)], 1); px, py, _ = see(P); br.lay(im, marks(P, s * .09 * (1.15 - t), hexa('2a3a58')[0], 'dash', np.arctan2(np.gradient(py), np.gradient(px)), 2.6, .9))
        br.lay(im, marks(np.array([[x, y - .01 * s, z]]), s * .10, hexa('22304c')[0], 'dash', .1, 3.2))
def twig(C0, C1, n, r, seed, s=.030, k=6.5, m=900):  # a hanging blossom bough close before the lens, out of focus
    g = np.random.default_rng(seed); im = canvas(); C0, C1 = np.array(C0, float), np.array(C1, float); br.lay(im, bough(C0, C1, .022, .006, .03, 30)); C = mix(C0, C1, g.uniform(.1, 1.05, n)[:, None]) + g.normal(0, r * .9, (n, 3)); ripe(im, C, np.repeat(g.uniform(.5, 1.2, (n, 1)), 3, 1) * r, m, s, dense=7.); return blur(im, k)
def foot(im, x, y, z, w, n=150, h=.26):  # grass round the foot of a tree
    px = x + G.normal(0, w * 1.1, n); hh = h * G.uniform(.5, 1.2, n); an = -1.5 + G.normal(.05, .25, n); P = np.stack([px + np.cos(an) * hh * .5, y - .06 - np.sin(an) * hh * .5 - .10 * np.abs(px - x), z + w + G.uniform(0, .3, n)], 1); a = marks(P, hh * .6, tones(.12 + .45 * nearsun(P, .8) + .25 * G.random(n), GRASS, [.24, .42, .66, .92]), 'blade', an); a[:, 3] *= .5; br.lay(im, a); return im
def bloom(f, C, s, pal, seed, open_=1.):  # one meadow flower, a cup of many thin petals: dark ones behind, the light through those in front
    g = np.random.default_rng(seed); L = []
    for ring, (n, r, c) in enumerate(((9, 1., 0), (8, .80, 1), (6, .52, 2))):
        for j in range(n): b = 6.283 * (j + .5 * ring) / n + g.normal(0, .12); q = s * r * mix(.45, 1., open_) * g.uniform(.85, 1.1); D = np.array([np.cos(b) * q * .62, (.30 + .42 * np.sin(b)) * q * .62, 0]); an = np.arctan2(-D[1], D[0]); L.append(marks((C + D)[None], q * .46, np.clip(hexa(pal[c])[0] * g.uniform(.88, 1.12) + (.10 if np.cos(b + 2.6) > .5 else 0), 0, 1), 'petal', an, 1.25, 1, .8)); 
    br.lay(f, np.concatenate(L)); k = 12; br.lay(f, marks(C + g.normal(0, s * .10, (k, 3)) + [0, s * .16, .01], s * .055, hexa('ffc23a', 'ffe98a')[g.integers(0, 2, k)], 'dab', 0, 1.3)); return f
def small(im, light, file, x, y, z, h, shade=.8):  # Elowen seen from far: her picture with a see-through ground, h metres high, her feet at x, y, z. The sun is behind her: dark body, burning edge, light through the wings
    q = Image.open(file).convert('RGBA'); q = q.crop(q.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox()); cx, by, d = [float(v[0]) for v in see([[x, y, z]])]; hh = h * FOC / d; ww = hh * q.width / q.height; n = (max(2, round(ww)), max(2, round(hh))); a = np.asarray(q.resize(n, Image.LANCZOS), np.float32) / 255; l = canvas(); X0, Y0 = round(cx - n[0] / 2), round(by - n[1]); y0, x0, y1, x1 = max(0, Y0), max(0, X0), min(H, Y0 + n[1]), min(W, X0 + n[0]); l[y0:y1, x0:x1] = a[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]
    wing = np.clip((l[..., 2] - np.maximum(l[..., 0] * .72, l[..., 1] * 1.2)) * 7, 0, 1) * l[..., 3]; al = l[..., 3]; rim = np.clip(al - np.roll(gaussian_filter(al, 1.6 * K), (round(1.2 * K), round(1.6 * K)), (0, 1)), 0, 1); c = l[..., :3] * mix(shade, 1.12, wing)[..., None]; c = np.clip(c + rim[..., None] * np.array([1.1, .78, .38]), 0, 1); l[..., :3] = c; p = l.copy(); p[..., :3] *= al[..., None]; f = flat(p, .45); im[..., :3] = im[..., :3] * (1 - f[..., 3:]) + f[..., :3]; g = gaussian_filter(wing, 14 * K)
    return g[..., None] * np.array([.30, .14, .62], np.float32)  # her light, for finish
def white_birds(im, l):  # white water birds that go up, seen half from behind: x, y, z, half span, beat. Broad wings in one bow, light above and blue below, a small body, legs behind
    for x, y, z, s, b in l:
        beat = np.sin(b + 6 * T); tilt = .16 * np.sin(b * 3)
        for d in (-1, 1):
            t = np.linspace(.04, 1, 26); yy = s * ((.55 * beat + .25) * t - (.50 * beat + .28) * t ** 2.2 + d * tilt * t); P = np.stack([x + d * s * t * (1 - .12 * abs(beat)), y + yy, np.full(26, z)], 1); px, py, _ = see(P); an = np.arctan2(np.gradient(py), np.gradient(px)); ch = s * .115 * np.clip(1.15 - t ** 2.4, .1, 1) * np.minimum(1, .55 + t * 2)
            br.lay(im, marks(P - [0, s * .055, 0], ch, hexa('7f8fc4')[0], 'dab', an, 1.3, .95, .4)); br.lay(im, marks(P, ch * .72, hexa('f7f2f4', 'fff0cc')[(t > .55).astype(int)], 'dab', an, 1.5, 1., .4)); f = t > .72; br.lay(im, marks((P - [0, s * .03, 0])[f], ch[f] * .55, hexa('4c5a8c')[0], 'dash', an[f], 2.2, .7))
        t = np.linspace(-1, 1, 11); br.lay(im, marks(np.stack([x + .10 * s * t, y - s * .03 + s * .16 * t, z + .02 + 0 * t], 1), s * .062 * np.sqrt(1.05 - t ** 2), hexa('fdf6ee')[0], 'dab', -1.0, 1.4)); br.lay(im, marks(np.array([[x + .17 * s, y + s * .19, z + .03]]), s * .035, hexa('e8963e')[0], 'dash', -.9, 2.6)); br.lay(im, marks(np.array([[x - .15 * s, y - s * .27, z]]), s * .012, hexa('3a4468')[0], 'dash', -1.0, 8))
