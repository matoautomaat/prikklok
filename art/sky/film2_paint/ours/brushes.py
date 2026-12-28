# The brushes: small pictures of what a brush leaves behind. Two values: how much it covers, and how light the paint lies there (1 = as asked).
import ctypes, os, subprocess
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); B = 128; R = np.random.default_rng(7)
Y, X = np.mgrid[0:B, 0:B].astype(np.float32); X = (X + .5) / B * 2 - 1; Y = (Y + .5) / B * 2 - 1
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(sx, sy): n = gaussian_filter(R.standard_normal((B, B)), (sy, sx)); return (n / n.std()).astype(np.float32)
def hairs(k=1.): return 1 + k * (.10 * noise(26, 1.1) + .05 * noise(9, 2.2))
def leaf(cx, cy, l, w, an):
    c, s = np.cos(an), np.sin(an); x, y = (X - cx) * c + (Y - cy) * s, -(X - cx) * s + (Y - cy) * c; u = np.clip(x / l, -1, 1); return step(.10, -.10, (np.abs(y) - w * (1 - u * u) ** .8 * (1 - .35 * u)) / w) * (np.abs(x) < l)
def clump(n, l, w, r, turn):  # leaves laid beside each other with one full brush
    a = np.zeros((B, B), np.float32); t = np.ones((B, B), np.float32)
    for i in range(n):
        q = R.random() * 6.283; d = r * np.sqrt(R.random()); k = leaf(d * np.cos(q), d * np.sin(q), l * R.uniform(.7, 1.1), w * R.uniform(.8, 1.2), q * turn + R.normal(0, .6)); a = np.maximum(a, k); t = t * (1 - k) + k * R.uniform(.84, 1.16)
    return a, t * hairs(.6)
def dab(rough):  # one flat stroke, dry at its end
    n = noise(30, 1.3); e = np.abs(Y) - .72 * (1 - .25 * X * X) + .10 * noise(14, 3); a = step(.10, -.06, e) * step(-1., -.78, X + .05 * n) * step(rough, -.15, X - .62 + .22 * n * rough); return np.clip(a, 0, 1), hairs(1.2)
def blade(): c = .55 * (X + 1) ** 2 / 4 - .10; w = .13 * (1 - ((X + 1) / 2) ** 1.6); return step(.045, -.02, np.abs(Y - c * 1.2 + .3) - w) * (X > -.98), 1 + .10 * (X * .5) + .04 * noise(20, 1.5)
def puff(): r = np.hypot(X, Y * 1.05) + .10 * noise(9, 7); return step(.92, .15, r) * .9, 1 + .05 * noise(16, 6)
def petal(): x = X * 1.05; return step(.08, -.05, np.hypot(x, Y / (.62 + .22 * X)) - .84), 1 + .16 * X + .03 * noise(20, 2)
def dash(): n = noise(18, 3); return step(.12, -.10, np.abs(Y) - .55 * np.clip(1 - np.abs(X) ** 2.2, 0, 1) + .07 * n), hairs(.6)
def soft(): return np.exp(-(X * X + Y * Y) * 4.2) * step(1, .8, np.hypot(X, Y)), np.ones((B, B), np.float32)
def disc(): r = np.hypot(X, Y); return step(.93, .86, r) * (.62 + .38 * step(.55, .88, r)), np.ones((B, B), np.float32)
def star(): r = np.hypot(X, Y); s = np.exp(-np.abs(Y) * 34) * np.clip(1 - np.abs(X), 0, 1) ** 2 + np.exp(-np.abs(X) * 34) * np.clip(1 - np.abs(Y) * 1.3, 0, 1) ** 2 + np.exp(-r * r * 90); return np.clip(s, 0, 1), np.ones((B, B), np.float32)
SET = [('leaf', [clump(9, .34, .15, .62, 1) for _ in range(6)]), ('mass', [clump(16, .36, .20, .60, 1) for _ in range(5)]), ('dab', [dab(k) for k in (.5, .8, 1.1, .7)]), ('blade', [blade() for _ in range(2)]), ('puff', [puff() for _ in range(3)]), ('petal', [petal() for _ in range(2)]), ('dash', [dash() for _ in range(4)]), ('soft', [soft()]), ('disc', [disc()]), ('star', [star()])]
EDGE = step(1, .94, np.maximum(np.abs(X), np.abs(Y))); KIND, ALL = {}, []
for name, l in SET: KIND[name] = (len(ALL), len(l)); ALL += l
SHEET = np.ascontiguousarray(np.stack([np.stack([np.clip(a, 0, 1) * EDGE, t], -1) for a, t in ALL]).astype(np.float32))
def pick(name, n, rng): a, k = KIND[name]; return a + rng.integers(0, k, n)
so = os.path.join('/tmp', 'brush_film2_ours_%d.so' % os.getuid()); own = so + '.%d' % os.getpid(); os.path.exists(so) or subprocess.check_call(['cc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', os.path.join(HERE, 'brush.c'), '-o', own, '-lm']); os.path.exists(own) and os.replace(own, so); C = ctypes.CDLL(so); F = np.ctypeslib.ndpointer(np.float32, flags='C'); C.lay.argtypes = [F, ctypes.c_int, ctypes.c_int, F, ctypes.c_int, F, ctypes.c_long]
def lay(im, marks): m = np.ascontiguousarray(marks, np.float32); C.lay(im, im.shape[1], im.shape[0], SHEET, B, m, len(m)); return im
