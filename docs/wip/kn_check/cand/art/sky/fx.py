# CLOUD GARDEN: the painted particle pictures, one sheet of 1024 x 1024 (web/sky/assets/fx/fx.webp).
# Everything is drawn here with numpy: no brushes or pictures from elsewhere.
#   python art/sky/fx.py [out.webp] [preview.png]
# Row 1 and 2, cells of 256: 0..3 round puffs of dust that are made of curls, 4..5 puffs with a tail, 6 star flash, 7 glow.
#   In a puff red = when that spot vanishes (0 first, 1 last: what stays longest are the arms of the curls), green and blue = which way it faces.
# Row 3, cells of 128: 8.. petals, ginkgo leaves, grass, chips, drop, coin, dumpling. Red = shape, green = light or shadow side, blue = drawn lines.
# The last two strips are brush strokes that go on without a seam from left to right: 0 wind, 1 dry brush.
import sys, os, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../web/sky/assets/fx/fx.webp')
S = 1024; sheet = np.zeros((S, S, 3), np.float32)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
TAU = np.pi * 2

def grid(n):  # -1..1, y up
    a = (np.arange(n) + 0.5) / n * 2 - 1; x, y = np.meshgrid(a, -a); return x.astype(np.float32), y.astype(np.float32)
def small(a, k): h, w = a.shape[:2]; return a.reshape(h // k, k, w // k, k, *a.shape[2:]).mean((1, 3))

def noise(x, y, seed, oct=4):  # smooth value noise
    R = np.random.RandomState(seed); T = R.rand(64, 64).astype(np.float32); v = 0; a = 0.5
    for o in range(oct):
        f = 2 ** o; X = x * f + o * 7.3; Y = y * f + o * 3.1; i = np.floor(X).astype(int); j = np.floor(Y).astype(int); u = X - i; w = Y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w)
        g = lambda p, q: T[q % 64, p % 64]
        v = v + a * ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w); a /= 2
    return v / (1 - 0.5 ** oct)

# ---------------------------------------------------------------- puffs
# A puff is a heap of round lobes, painted one over the other like clouds in a scroll. Every lobe has its own
# curl: a spiral that runs from the rim inwards. The dark side of the spiral goes first, its arm stays longest.
def puff(seed, tail=False, N=768):
    R = np.random.RandomState(seed); x, y = grid(N); lobes = []
    if tail:  # a comma: a thick head above, smaller and smaller towards the tail below, bent
        side = 1 if seed % 2 else -1
        for i in range(6):
            t = i / 5; a = side * 0.42 * np.sin(t * 2.6); lobes.append([a - side * 0.12, 0.44 - 1.2 * t ** 1.15, 0.40 * (1 - t) ** 0.8 + 0.07, 0.5 - i * 0.12])
        for i in range(4): lobes.append([side * (-0.42 + 0.26 * i) + R.uniform(-.04, .04), 0.50 + 0.16 * np.sin(i * 1.2) + R.uniform(-.05, .05), R.uniform(0.19, 0.27), 0.55 + R.rand() * 0.2])
    else:
        n = R.randint(6, 8); a0 = R.rand() * TAU
        for i in range(n):
            a = a0 + i / n * TAU + R.uniform(-.25, .25); d = R.uniform(0.40, 0.52); lobes.append([np.cos(a) * d, np.sin(a) * d * 0.94, R.uniform(0.27, 0.41), R.rand() * 0.5])
        lobes.append([R.uniform(-.1, .1), R.uniform(-.08, .08), R.uniform(0.40, 0.48), 0.55])
    wob = (noise(x * 3 + 9, y * 3 + 5, seed, 3) - 0.5) * 0.09
    best = np.full((N, N), -9., np.float32); E = np.zeros((N, N), np.float32); H = np.zeros((N, N), np.float32); GX = np.zeros((N, N), np.float32); GY = np.zeros((N, N), np.float32); sil = np.zeros((N, N), np.float32)
    for k, (cx, cy, r, z) in enumerate(lobes):
        dx = (x - cx) / r; dy = (y - cy) / r; rho = np.hypot(dx, dy) + wob / r * 0.6; th = np.arctan2(dy, dx); hand = 1 if R.rand() < .5 else -1
        inside = rho < 1; h = np.sqrt(np.clip(1 - rho * rho, 0, 1)); depth = z + h * r * 1.35
        out = np.arctan2(cy, cx) if np.hypot(cx, cy) > 0.15 else R.rand() * TAU  # the arm lies on the outside of the puff
        # spiral: phase 0..1 across one turn; the arm is where it is near 0.5
        turns = 1.55; ph = (hand * (th - out) / TAU + turns * np.clip(1 - rho, 0, 1) ** 0.85 + 0.5) % 1.0
        arm = 1 - np.abs(2 * ph - 1)
        along = 0.5 + 0.5 * np.cos(th - out)  # strongest on the outer side
        e = 0.12 + 0.72 * ss(0.05, 0.9, arm) * (0.45 + 0.55 * ss(0.05, 0.8, rho)) * (0.45 + 0.55 * along) + 0.14 * along * rho - 0.10 * ss(0.9, 1.0, rho)
        # facing: a ball, with the groove of the curl pressed in
        gr = 0.42 * np.cos(ph * TAU) * ss(1.0, 0.75, rho) * ss(0.0, 0.25, rho); nx = dx * 0.86 + gr * np.cos(th); ny = dy * 0.86 + gr * np.sin(th)
        m = inside & (depth > best); best[m] = depth[m]; E[m] = e[m]; GX[m] = nx[m]; GY[m] = ny[m]
        sil = np.maximum(sil, ss(1.0, 0.955, rho))
    E = E + (noise(x * 5, y * 5, seed + 9, 3) - 0.5) * 0.16; E = (E - E[sil > .5].min()) / (np.percentile(E[sil > .5], 99.6) - E[sil > .5].min()); E = np.clip(0.10 + 0.9 * E, 0.10, 1) * sil
    l = np.maximum(1, np.hypot(GX, GY) / 0.97); GX /= l; GY /= l
    out = np.stack([E, 0.5 + 0.5 * GX * (sil > 0), 0.5 + 0.5 * GY * (sil > 0)], -1)
    return small(out, N // 256)

# ---------------------------------------------------------------- light
def star(N=512):  # four long points, bent inwards, with a thin cross and a soft heart. red = core, green = 1, blue = halo
    x, y = grid(N); ax, ay = np.abs(x), np.abs(y); s = 1 - (np.sqrt(ax / 0.98) + np.sqrt(ay / 0.98)); q = 1 - (np.sqrt((ax + ay) / 0.78) + np.sqrt(np.abs(ax - ay) / 0.78 + 1e-6)) * 1.0
    r = np.hypot(x, y); core = np.maximum(ss(-0.012, 0.035, s), ss(-0.01, 0.03, q)); halo = np.exp(-(r / 0.26) ** 2) * 0.8 + np.exp(-(r / 0.55) ** 2) * 0.22; halo *= ss(1.0, 0.7, r)
    return small(np.stack([core, np.ones_like(x), halo], -1), N // 256)
def glow(N=512):
    x, y = grid(N); r = np.hypot(x, y); core = ss(0.17, 0.12, r); halo = (np.exp(-(r / 0.34) ** 2) * 0.75 + np.exp(-(r / 0.13) ** 2) * 0.5) * ss(1.0, 0.6, r)
    return small(np.stack([core, np.ones_like(x), np.clip(halo, 0, 1)], -1), N // 256)

# ---------------------------------------------------------------- small things, drawn at 512 and made 128
def cell(f, N=512):
    x, y = grid(N); a, t, l = f(x, y); return small(np.stack([np.broadcast_to(np.clip(v, 0, 1), x.shape) for v in (a, t, l)], -1).astype(np.float32), N // 128)
AA = 0.02
def petal(notch, bend):
    def f(x, y):
        x = x + bend * (y * y - 0.3); u = np.clip((y + 0.92) / 1.8, 0, 1); w = 0.62 * np.clip(np.sin(np.pi * u ** 0.72), 0, 1) ** 0.8 * (0.55 + 0.45 * u) + 0.02; d = w - np.abs(x); top = 0.88 - notch * np.exp(-(x / 0.13) ** 2) - 0.25 * x * x
        a = ss(-AA, AA, np.minimum(d, np.minimum(top - y, y + 0.92))); vein = sum(np.exp(-((x - k * 0.42 * u * w * 2) / 0.018) ** 2) for k in (-.7, -.35, 0, .35, .7)) * ss(0.05, 0.3, u) * ss(0.95, 0.55, u)
        return a, 0.35 + 0.65 * ss(-0.1, 0.02, x * 0.6 + (y + 0.25) * 0.5 + 0.08 * np.sin(y * 5)), np.clip(vein * 0.45 + 0.5 * ss(0.05, 0.0, d) * a, 0, 1)
    return f
def ginkgo(fold):
    def f(x, y):
        x = x / fold; yy = y + 0.42; r = np.hypot(x, yy); th = np.arctan2(x, yy); R0 = 1.16 + 0.045 * np.sin(th * 9 + 1) + 0.03 * np.sin(th * 17) - 0.42 * np.exp(-((th - 0.05) / 0.075) ** 2) - 0.09 * np.exp(-((th + 0.62) / 0.07) ** 2) - 0.09 * np.exp(-((th - 0.68) / 0.07) ** 2)
        lim = 1.02 - 0.12 * r; fan = np.minimum(R0 * 0.98 - r * (1 + 0.10 * th * th), (lim - np.abs(th)) * np.maximum(r, .05)); stem = np.minimum(0.032 - np.abs(x * fold + 0.10 * (yy + 0.02) ** 2 * 3), np.minimum(yy + 0.52, 0.1 - yy))
        a = np.maximum(ss(-AA, AA, fan), ss(-0.01, 0.01, stem)); vein = np.clip(np.cos(th * 34) * 3 - 2.2, 0, 1) * ss(0.12, 0.35, r) * ss(1.1, 0.7, r)
        t = 0.3 + 0.7 * ss(-0.05, 0.05, 0.30 - np.abs(th + 0.18 * np.sin(r * 5)) * 0.9 + (r - 0.62) * 0.7)
        return a, t, np.clip(vein * 0.5 + 0.55 * ss(0.05, 0.0, fan) * (fan > -AA), 0, 1)
    return f
def blade(bend, wide, seed):
    def f(x, y):
        u = np.clip((y + 0.95) / 1.9, 0, 1); x = x - bend * (u * u - 0.35); w = wide * (1 - u) ** 0.55 * (0.72 + 0.28 * ss(0, 0.25, u)); d = w - np.abs(x); a = ss(-AA, AA, np.minimum(d, np.minimum(y + 0.95, 0.95 - y)))
        return a, 0.25 + 0.75 * ss(-0.02, 0.02, x + 0.02), np.clip(np.exp(-(x / 0.016) ** 2) * 0.7, 0, 1) * ss(1, .8, u)
    return f
def leaf(wide, bend):
    def f(x, y):
        x = x + bend * y * y; u = np.clip((y + 0.9) / 1.8, 0, 1); w = wide * np.clip(np.sin(np.pi * u ** 0.8), 0, 1) ** 0.9; d = w - np.abs(x); stem = np.minimum(0.03 - np.abs(x), np.minimum(y + 0.99, -0.7 - y)); side = np.clip(np.cos((u * 8 + np.abs(x) * 5) * TAU * 0.8) * 4 - 3.2, 0, 1)
        return np.maximum(ss(-AA, AA, np.minimum(d, np.minimum(y + .9, .9 - y))), ss(-.01, .01, stem)), 0.25 + 0.75 * ss(-0.02, 0.02, x), np.clip(np.exp(-(x / 0.02) ** 2) * 0.8 + side * 0.35, 0, 1)
    return f
def chip(seed, long=1.0):
    R = np.random.RandomState(seed); n = R.randint(5, 7); a = np.sort((np.arange(n) + R.uniform(-.3, .3, n)) / n * TAU); r = R.uniform(0.62, 0.9, n); P = np.stack([np.cos(a) * r / long, np.sin(a) * r], 1); C = np.array([R.uniform(-.2, .2) / long, R.uniform(0.0, .3)])
    def f(x, y):
        d = np.full_like(x, 9); t = np.zeros_like(x); line = np.zeros_like(x); face = np.zeros_like(x, int); bestv = np.full_like(x, -9)
        for i in range(n):
            p, q = P[i], P[(i + 1) % n]; e = q - p; L = np.hypot(*e); nx, ny = e[1] / L, -e[0] / L; dd = -((x - p[0]) * nx + (y - p[1]) * ny); d = np.minimum(d, dd)
            # facets: which triangle (centre, p, q)
            c1 = (x - C[0]) * (p[1] - C[1]) - (y - C[1]) * (p[0] - C[0]); c2 = (x - C[0]) * (q[1] - C[1]) - (y - C[1]) * (q[0] - C[0]); m = (c1 <= 0) & (c2 > 0); lit = 0.5 + 0.5 * (nx * -0.45 + ny * 0.89); t = np.where(m, 0.12 + 0.88 * np.round(lit * 3) / 3, t)
            s = C + (p - C); L2 = np.hypot(*(p - C)); line = np.maximum(line, np.exp(-((((x - C[0]) * (p[1] - C[1]) - (y - C[1]) * (p[0] - C[0])) / L2) / 0.018) ** 2) * (((x - C[0]) * (p[0] - C[0]) + (y - C[1]) * (p[1] - C[1])) > 0))
        return ss(-AA, AA, d), t, np.clip(line * 0.55 + 0.6 * ss(0.05, 0.0, d), 0, 1) * (d > -AA)
    return f
def shard(x, y):  # a piece of a glazed tile: bent, with a thick edge
    r = np.hypot(x, y + 1.3); d = np.minimum(np.minimum(1.98 - r, r - 1.02), np.minimum(0.62 + 0.18 * y - x, x + 0.7 - 0.12 * np.sin(y * 7))); edge = ss(1.16, 1.12, r)
    return ss(-AA, AA, d), 1 - 0.85 * edge, np.clip(np.exp(-((r - 1.62) / 0.05) ** 2) * 0.9 * (np.abs(x) < .45), 0, 1)
def drop(x, y):
    u = np.clip((y + 0.62) / 1.55, 0, 1); w = np.where(y < -0.2, np.sqrt(np.clip(0.42 ** 2 - (y + 0.2) ** 2 * 1.0, 0, 1)), 0.42 * (1 - np.clip((y + 0.2) / 1.13, 0, 1)) ** 1.35); d = w - np.abs(x); a = ss(-AA, AA, d)
    hi = ss(0.02, -0.02, np.hypot((x + 0.13) * 1.6, y + 0.12) - 0.13); return a, 0.25 + 0.75 * ss(0.05, -0.05, np.hypot(x + 0.05, y + 0.1) - 0.27), np.clip(hi + 0.7 * ss(0.06, 0.0, d) * a, 0, 1)
def spark(x, y):
    s = 1 - (np.sqrt(np.abs(x) / 0.62) + np.sqrt(np.abs(y) / 0.96)); r = np.hypot(x, y); return ss(-0.02, 0.05, s), np.ones_like(x), np.exp(-(r / 0.3) ** 2) * 0.55
def coin(x, y):
    r = np.hypot(x, y); hole = np.maximum(np.abs(x), np.abs(y)); d = np.minimum(0.86 - r, hole - 0.2); rim = ss(0.66, 0.69, r) + ss(0.31, 0.28, hole); marks = sum(ss(0.03, 0.0, np.hypot((x * c + y * s - 0.47) * 0.8, (-x * s + y * c)) - 0.06) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1)))
    lit = ss(-0.05, 0.05, -x * 0.5 + y * 0.8 + 0.12); return ss(-AA, AA, d), np.clip(0.3 + 0.45 * lit + 0.35 * rim * lit, 0, 1), np.clip(rim * 0.35 + marks * 0.4 + 0.8 * ss(.06, .0, np.abs(x * 0.7 + y * 0.7 - 0.42)) * (r > .3) * (r < .82), 0, 1)
def dumpling(x, y):  # a jiaozi: fat belly, pleated rim that bends over the top
    e = (x / 0.92) ** 2; base = -0.55 + 0.16 * x * x * 1.6; crest = 0.42 - 0.62 * x * x; body = np.minimum(crest - y, y - base); body = np.minimum(body, (0.95 - np.abs(x)) * 0.8)
    frill = 0.075 * np.abs(np.sin(x * 13.5)); d = np.minimum(np.minimum(crest + 0.10 + frill - y, y - base), (0.97 - np.abs(x)) * 0.8); a = ss(-AA, AA, d); rim = ss(-0.015, 0.015, y - (crest - 0.02))
    pl = np.clip(np.cos(x * 13.5 * 2 + 0.9 * (y - crest)) * 3 - 2, 0, 1) * ss(0.42, 0.05, crest - y) * ss(-0.05, 0.02, crest - y + 0.09); lit = ss(-0.06, 0.06, 0.18 + y * 0.7 - x * 0.25 - 0.25 * x * x)
    return a, np.clip(0.28 + 0.5 * lit + 0.25 * rim, 0, 1), np.clip(ss(.03, 0, np.hypot((x + 0.3) * 0.7, (y - 0.02) * 1.5 - (x + .3) * .35) - 0.09) * 0.9 - 0.0 * pl, 0, 1) + pl * 0.35
CELLS = [petal(0.0, 0.10), petal(0.20, -0.06), ginkgo(1.0), ginkgo(0.55), leaf(0.24, 0.18), blade(0.45, 0.13, 1), blade(-0.28, 0.17, 2), leaf(0.44, -0.08), chip(3), chip(11), chip(6, 2.6), shard, drop, spark, coin, dumpling]

# ---------------------------------------------------------------- brush strokes without a seam
def brush(seed, fine, W=2048, H=256):
    R = np.random.RandomState(seed); y = np.linspace(-1, 1, H); out = np.zeros((H, W), np.float32); X = np.arange(W) / W * TAU
    for i in range(fine):  # hairs: long waves along x, each its own height
        c = R.uniform(-1, 1); w = R.uniform(0.012, 0.06); f = [R.randint(1, 4), R.randint(3, 8), R.randint(7, 15)]; p = R.rand(3) * TAU; s = 0.5 + 0.28 * np.sin(X * f[0] + p[0]) + 0.2 * np.sin(X * f[1] + p[1]) + 0.12 * np.sin(X * f[2] + p[2])
        yc = c + 0.03 * np.sin(X * R.randint(1, 4) + p[0]); out = np.maximum(out, np.exp(-((y[:, None] - yc[None]) / w) ** 2) * s[None])
    lo, hi = np.percentile(out, 2), np.percentile(out, 98); return small(np.clip((out - lo) / (hi - lo), 0, 1), 2)

for k in range(4): sheet[0:256, k * 256:k * 256 + 256] = puff([5, 12, 23, 31][k])
sheet[256:512, 0:256] = puff(41, True); sheet[256:512, 256:512] = puff(52, True); sheet[256:512, 512:768] = star(); sheet[256:512, 768:1024] = glow()
for i, f in enumerate(CELLS): r, c = divmod(i, 8); sheet[512 + r * 128:640 + r * 128, c * 128:c * 128 + 128] = cell(f)
sheet[768:896] = brush(1, 46)[..., None]; sheet[896:1024] = brush(2, 130)[..., None]
img = Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)); os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
img.save(OUT, quality=90, method=6); print(OUT, os.path.getsize(OUT))

if len(sys.argv) > 2:  # how the puffs vanish, in the colours of the game, and the small things
    im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32) / 255; bg = np.array([0.55, 0.72, 0.52]); rows = []
    for k in range(6):
        r, c = divmod(k, 4); q = im[r * 256:r * 256 + 256, c * 256:c * 256 + 256]; row = []
        for cut in (0.05, 0.25, 0.42, 0.58, 0.72, 0.85):
            a = ss(cut - 0.03, cut + 0.03, q[..., 0])[..., None]; l = (q[..., 1] * 2 - 1) * -0.5 + (q[..., 2] * 2 - 1) * 0.8; t = ss(-0.12, 0.0, l)[..., None]; e = ss(cut + 0.12, cut, q[..., 0])[..., None]
            col = np.array([0.72, 0.76, 0.86]) * (1 - t) + np.array([1.0, 0.97, 0.90]) * t; col = col * (1 - 0.6 * e) + 0.6 * e; row.append(bg * (1 - a) + col * a)
        rows.append(np.concatenate(row, 1))
    b = im[512:768]; a = b[..., :1]; c = np.array([0.95, 0.72, 0.3]) * (0.6 + 0.4 * b[..., 1:2]) + b[..., 2:3] * 0.3; low = bg * (1 - a) + c * a; low = np.concatenate([low, np.zeros((256, 512, 3))], 1); s2 = np.concatenate([im[256:512, 512:1024, :1] * .7 + im[256:512, 512:1024, 2:3] * .5, im[768:1024, :1024, :1]], 1).repeat(3, 2)
    P = np.concatenate(rows + [low, s2], 0); Image.fromarray((np.clip(P, 0, 1) * 255).astype(np.uint8)).save(sys.argv[2])
