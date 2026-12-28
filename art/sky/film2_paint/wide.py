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
def oak(x, y, z, h, w, seed, lean=0., pal=WOOD, size=.17, n=5200, dense=1.7, low=.0):  # an old tree: a trunk that forks, long boughs that reach out, small unequal balls of leaf along them, holes between. Gives (wood, leaves)
    g = np.random.default_rng(seed); top = np.array([x + lean * h * .30, y + h * .42, z]); m = [bough([x - lean * .1 * h, y + .1, z], top, .052 * h, .036 * h, -.02 * h * lean, 40)]; C, r = [], []
    for i in range(7):
        a = mix(-1.25, 1.25, (i + .5) / 7) + g.normal(0, .10); L = w * g.uniform(.8, 1.1) * (.75 + .5 * abs(np.sin(a))); e = top + [np.sin(a) * L + lean * .1 * h, max(np.cos(a) * h * .52 * g.uniform(.8, 1.1), .02 * h), g.normal(0, .35) * w]; s0 = mix(np.array([x, y + h * .24, z]), top, g.uniform(.3, 1.)); m.append(bough(s0, e, .022 * h, .006 * h, .05 * h * abs(np.sin(a)), 26))
        k = 15; t = g.uniform(.38, 1.08, k)[:, None]; c = mix(s0, e, t) + g.normal(0, 1, (k, 3)) * [.17 * w, .055 * h, .22 * w]; c[:, 1] += .02 * h; C.append(c); r.append(np.repeat(g.uniform(.07, .20, (k, 1)), 3, 1) * [1.35, .80, 1.2] * w * .95)
    if low: k = 26; C.append(np.stack([x + g.normal(0, w * .8, k), y + g.uniform(.0, low, k), z + g.normal(0, .4, k)], 1)); r.append(np.repeat(g.uniform(.12, .3, (k, 1)), 3, 1) * [1.5, .8, 1.] * w * .5)
    C, r = np.concatenate(C), np.concatenate(r); p, P, v = crown(C, r, n, size, dense=dense, name='mass' if size > .1 else 'leaf', sky=.05, pal=pal, side=.26); return np.concatenate(m), p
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
        br.lay(im, marks(np.stack([px, np.full(26, LAKE), pz], 1), w, hexa('e8743a', 'f4a060', 'fbe3cc')[np.where(np.sin(t * 4 + x * 9) > .2, 2 if c2 else 1, 0)], 'dash', 0, 2.2, .7))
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
def roof(im, x, y, z, w, d, h, ov=.7, lift=.55, sun=.35, col='1f4f55'):  # tiles in long rows, corners that turn up. The slope we see comes towards us
    def F(u, v): u, v = np.asarray(u, float), np.asarray(v, float); s = u * 2 - 1; half = mix(w * .40, w / 2 + ov, v); return np.stack([x + s * half, y + h * (1 - v) ** 1.35 + lift * np.abs(s) ** 5 * v ** 2, z + (d / 2 + ov) * v], 1)
    face(im, F, col, 900, 'v', thick=.028, long=9, var=.20, shade=lambda u, v: sun * (1 - u) * 1.5 - .25 + .5 * (np.sin(u * 160) > .4) * (1 - u))
    t = np.linspace(0, 1, 90); P = F(t, 0 * t + 1); c = tones(.75 - .6 * t, hexa('1a2a30', '39483f', '8a7a48', 'e0b464'), [.2, .5, .75]); br.lay(im, marks(P, .07, c, 'dash', 0, 3.)); br.lay(im, marks(P - [0, .10, .05], .06, hexa('3a1a1c')[0], 'dash', 0, 3)); br.lay(im, marks(F(t, 0 * t), .11, hexa('16343a')[0], 'dab', 0, 2.4)); return im
def house(im, light, x, y, z, k=1., on=(1, 1, 1, 1, 1, 1)):  # our house: green roof, red posts, paper windows, lanterns under the eaves. x: its middle, k: its size
    w, h, d = 9.5 * k, 2.7 * k, 4.5 * k; zf = z + d / 2; face(im, flatface([x - w / 2, y, zf], [x + w / 2, y, zf], [x - w / 2, y + h, zf]), '3a2a30', 200, var=.12)
    for i in range(6):
        a = x - w / 2 + w * (i + .12) / 6; b = a + w * .76 / 6; o = on[i]; face(im, flatface([a, y + .35 * k, zf + .03], [b, y + .35 * k, zf + .03], [a, y + 2.15 * k, zf + .03]), mix(hexa('26324e')[0], hexa('ffc468')[0], o), 90, var=.10, thick=.05 * k)
        for q in np.linspace(0, 1, 5): br.lay(im, marks(np.stack([np.full(12, mix(a, b, q)), np.linspace(y + .35 * k, y + 2.15 * k, 12), np.full(12, zf + .05)], 1), .020 * k, hexa('3a1c1c')[0], 'dash', 1.571, 6))
        for q in np.linspace(0, 1, 6): br.lay(im, marks(np.stack([np.linspace(a, b, 9), np.full(9, mix(y + .35 * k, y + 2.15 * k, q)), np.full(9, zf + .05)], 1), .018 * k, hexa('3a1c1c')[0], 'dash', 0, 6))
        o > 0 and br.lay(light, marks(np.array([[(a + b) / 2, y + 1.2 * k, zf]]), 1.3 * k, hexa('ffae50')[0], 'soft', 0, 1, .40 * o))
    for i in range(7): post(im, [x - w / 2 + w * i / 6, y, zf + .55 * k], [x - w / 2 + w * i / 6, y + h, zf + .55 * k], .11 * k)
    face(im, flatface([x - w / 2 - .3, y + h - .1 * k, zf + .55 * k], [x + w / 2 + .3, y + h - .1 * k, zf + .55 * k], [x - w / 2 - .3, y + h + .22 * k, zf + .55 * k]), '1d5a5c', 120, thick=.04, var=.2)
    face(im, flatface([x - w * .27, y + h * 1.2, z + d * .30], [x + w * .27, y + h * 1.2, z + d * .30], [x - w * .27, y + h * 1.72, z + d * .30]), '2c2230', 60, var=.1); roof(im, x, y + h * 1.62, z - .2 * k, w * .62, d * .7, 1.35 * k, .5 * k, .4 * k); roof(im, x, y + h + .15 * k, z, w, d + 1.1 * k, 1.5 * k, .75 * k, .6 * k)
    for i in (1, 2, 4, 5): lantern(im, light, x - w / 2 + w * i / 6, y + h - .55 * k, zf + 1.05 * k, .24 * k, max(on))
    return im
def ripe(im, C, r, n, s=.05, seed=1, dense=.9):  # blossom that covers balls of leaf; dark violet inside, burning at the edge
    w = r[:, 0] ** 2; i = G.choice(len(C), n, p=w / w.sum()); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; Q = C[i] + N * r[i] * G.random((n, 1)) ** .3; v = through(Q, C, r, dense) + .16 * (dense < 2) * np.maximum(N[:, 1], 0); return br.lay(im, marks(Q + wind(Q[:, 0], Q[:, 1], Q[:, 2])[:, None] * [.02, .01, 0], s * G.uniform(.6, 1.25, n), tones(v, hexa('74548e', 'b8749e', 'e08fa8', 'f6b2ac', 'ffe2cc'), [.05, .16, .36, .66]), 'petal', G.uniform(-3, 3, n), 1.15, 1, .6))
def cherry(im, x, y, z, h, w, seed, lean=0., n=9000, s=.09):  # the oak's boughs, blossom for leaves
    g = np.random.default_rng(seed); m, p = oak(x, y, z, h, w, seed, lean, n=10); br.lay(im, m); C, r = [], []; top = np.array([x + lean * h * .30, y + h * .42, z])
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
    d = np.sort(-see(P)[2]); br.lay(im, np.concatenate([a, b])[np.argsort(np.concatenate([d, d]), kind='stable')]); s = np.sin(x * 1.1 + z * .7) * np.cos(x * .5 - z * 1.3) + g.normal(0, .55, n) > 1.0; Q = P[s] + [0, h * .9, 0]; k = len(Q); c = FLOW[g.integers(0, 3, k)] * mix(np.array([.60, .60, .86]), np.array([1.05, .98, .86]), np.clip(nearsun(Q, .8) + g.uniform(-.2, .3, k), 0, 1)[:, None])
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
