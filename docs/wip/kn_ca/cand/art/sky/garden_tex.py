"""CLOUD GARDEN - the painted sheet of everything that was built (web/sky/assets/garden/garden.webp).

One picture for all pieces, painted by this script: first big soft colours, then thousands of brush strokes, then the
carving, the cracks and the light edges. Rows go on for ever along U; the rest are single pictures.
REG is shared with garden.py: name -> (x, y, w, h, metres along U, metres along V) in pixels from the top left.
    python garden_tex.py <out folder> [name ...]     (names: paint only these, for a quick look)
"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 2048, 4096
ROWS = [('stone', 448, 5.12), ('mossy', 320, 5.12), ('plaster', 320, 5.12), ('frieze', 192, 4.0), ('petals', 96, 3.2), ('fret', 64, 3.2),
        ('wood', 256, 5.12), ('plank', 192, 5.12), ('lacquer', 160, 5.12), ('lacgold', 96, 4.0), ('beam', 96, 4.0), ('bamboo', 96, 3.6),
        ('tile', 96, 4.8), ('pan', 64, 4.8), ('rows', 128, 4.8), ('bronze', 128, 4.0), ('engr', 96, 3.2), ('gold', 64, 3.2), ('jade', 160, 4.0),
        ('rope', 32, 1.6), ('teal', 32, 4.0)]
REG, _y = {}, 0
for _n, _h, _m in ROWS: REG[_n] = (0, _y, W, _h, _m, _m * _h / W); _y += _h
for _n, _x, _yy, _w, _h in [('medal', 0, 3136, 640, 640), ('ginkgo', 640, 3136, 480, 480), ('coin', 640, 3616, 160, 160), ('cap', 800, 3616, 160, 160), ('dough', 960, 3616, 160, 160),
        ('panel', 1120, 3136, 320, 640), ('banner', 1440, 3136, 288, 640), ('skin', 1728, 3136, 320, 320), ('pane', 1728, 3456, 320, 320),
        ('jar', 0, 3776, 768, 320), ('paper', 768, 3776, 640, 320), ('face', 1408, 3776, 320, 320), ('lily', 1728, 3776, 320, 320)]:
    REG[_n] = (_x, _yy, _w, _h, 1.0, 1.0)

R = np.random.default_rng(11)
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)

def fftn(h, w, sy, sx, seed):
    """soft noise that goes round in both directions; sy, sx = size of a blot in pixels; about -1..1"""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * sy; fx = np.fft.rfftfreq(w)[None] * sx
    v = np.fft.irfft2(f * np.exp(-2.2 * (fx * fx + fy * fy)), (h, w)); return v / (v.std() * 2 + 1e-9)
def fbm(h, w, s, seed, oct=4, ax=1.0): return sum(fftn(h, w, s / 2 ** i, s * ax / 2 ** i, seed + i) * .55 ** i for i in range(oct)) * .75
def blur(a, r):
    if r <= 0: return a
    h, w = a.shape[:2]; fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None]; g = np.exp(-2 * (math.pi * r) ** 2 * (fx * fx + fy * fy))
    if a.ndim == 2: return np.fft.irfft2(np.fft.rfft2(a) * g, (h, w))
    return np.stack([np.fft.irfft2(np.fft.rfft2(a[..., i]) * g, (h, w)) for i in range(a.shape[2])], -1)
def ramp(t, cols):
    """t 0..1 through a row of colours"""
    c = np.stack([hexc(x) if isinstance(x, str) else x for x in cols]); t = np.clip(t, 0, 1) * (len(c) - 1); i = np.minimum(t.astype(int), len(c) - 2); f = t - i
    return c[i] * (1 - f[..., None]) + c[i + 1] * f[..., None]
def brush(img, passes, seed=1, wrap=True, angle=None, jit=.035, aj=.28):
    """paint the picture again with brush strokes: passes = [(length, width, how many per 10 000 px)]; angle(y, x) = the way of the brush"""
    r = np.random.default_rng(seed); h, w = img.shape[:2]; out = Image.fromarray((np.clip(img, 0, 1) * 255).astype('uint8')); src = img
    for L, wd, dens in passes:
        d = ImageDraw.Draw(out); n = int(h * w / 1e4 * dens); ys, xs = r.integers(0, h, n), r.integers(0, w, n)
        c = np.clip(src[ys, xs] * (1 + r.normal(0, jit, (n, 1))) + r.normal(0, jit * .25, (n, 3)), 0, 1)
        a = (angle(ys, xs) if callable(angle) else (angle or 0)) + r.normal(0, aj if angle is not None else 3, n); ln = L * r.uniform(.5, 1.2, n); wi = wd * r.uniform(.6, 1.2, n)
        for i in range(n):
            ca, sa = math.cos(a[i]), math.sin(a[i]); q = ln[i] / 2; e = wi[i] / 2; x, y = float(xs[i]), float(ys[i])
            pts = [(-q, -e * .35), (-q * .55, -e), (q * .5, -e * .9), (q, 0), (q * .55, e * .9), (-q * .6, e)]
            for ox in ((0,) if not wrap else (0, -w) if x > w - L else (0, w) if x < L else (0,)):
                d.polygon([(x + ox + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts], fill=tuple(int(v * 255) for v in c[i]))
    return np.asarray(out.filter(ImageFilter.GaussianBlur(.7)), float) / 255
def cracks(h, w, n, L, seed, wd=2.2, wrap=True):
    r = np.random.default_rng(seed); s = 2; im = Image.new('L', (w * s, h * s)); d = ImageDraw.Draw(im)
    def go(x, y, a, L, wd, k):
        while L > 0:
            st = r.uniform(9, 26); a += r.normal(0, .42); nx, ny = x + math.cos(a) * st, y + math.sin(a) * st
            for ox in (0, w, -w): d.line([((x + ox) * s, y * s), ((nx + ox) * s, ny * s)], fill=255, width=max(1, int(wd * s)))
            x, y, L = nx, ny, L - st; wd *= .93
            if k and r.random() < .16: go(x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1.1), L * .5, wd * .7, k - 1)
    for _ in range(n): go(r.uniform(0, w), r.uniform(0, h), r.uniform(0, 6.3), r.uniform(.4, 1) * L, wd, 2)
    return np.asarray(im.resize((w, h), Image.BOX), float) / 255
def carve(col, hgt, dark='#6d5f6b', lite='#fff6de', deep=1.0, tint=None):
    """light and shade of a carving, painted: hgt 0 (sunk) .. 1 (up)"""
    k = np.gradient(hgt); up = -blur(k[0], .8); side = -blur(k[1], .8); cav = hgt - blur(hgt, 7); wide = hgt - blur(hgt, 20)
    o = col * (1 - .13 * deep * (1 - hgt))[..., None]
    if tint is not None: o = mix(o, o * hexc(tint) * 1.25, (1 - hgt) * .34 * deep)
    sh = np.clip(-cav * 1.25, 0, 1) * .9 + np.clip(up * 3.2 + side * 1.2, 0, 1) * .55; li = np.clip(cav * 1.1, 0, 1) * .45 + np.clip(-up * 3.2 - side * 1.6, 0, 1) * .75
    o = mix(o, hexc(dark) * (.55 + .6 * o), np.clip(sh * deep, 0, .82)); o = mix(o, hexc(lite), np.clip(li * deep * .8, 0, .72)); return o * (1 + .06 * wide[..., None])

# ---------------------------------------------------------------- drawing of signs: masks at double size
class Sign:
    def __init__(s, w, h, k=3): s.w, s.h, s.k = w, h, k; s.im = Image.new('L', (w * k, h * k)); s.d = ImageDraw.Draw(s.im)
    def disc(s, x, y, r, f=255): k = s.k; s.d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=f)
    def poly(s, p, f=255): s.d.polygon([(x * s.k, y * s.k) for x, y in p], fill=f)
    def line(s, p, wd, f=255, taper=False):
        n = len(p)
        for i in range(n - 1):
            t = i / max(1, n - 2); q = wd * (1 - .62 * abs(2 * t - 1) ** 2.5 if taper == 'both' else 1 - .75 * t if taper else 1); r = q / 2
            s.d.line([(p[i][0] * s.k, p[i][1] * s.k), (p[i + 1][0] * s.k, p[i + 1][1] * s.k)], fill=f, width=max(1, int(q * s.k))); s.disc(*p[i], r, f)
        s.disc(*p[-1], wd / 2 * (.25 if taper is True else .38 if taper else 1), f)
    def get(s, b=.6): return blur(np.asarray(s.im.resize((s.w, s.h), Image.BOX), float) / 255, b) if b else np.asarray(s.im.resize((s.w, s.h), Image.BOX), float) / 255
def spiral(x, y, r, a0, turns, ccw=1, e=.18, n=36): return [(x + r * (1 - (1 - e) * t) * math.cos(a0 + ccw * turns * 6.283 * t), y + r * (1 - (1 - e) * t) * math.sin(a0 + ccw * turns * 6.283 * t)) for t in np.linspace(0, 1, n)]
def bez(a, b, c, d, n=24): return [tuple((1 - t) ** 3 * np.array(a) + 3 * t * (1 - t) ** 2 * np.array(b) + 3 * t * t * (1 - t) * np.array(c) + t ** 3 * np.array(d)) for t in np.linspace(0, 1, n)]
def cloud(body, cut, x, y, s, f=1, tail=1.0):
    """our own cloud: three curls on a long tail that thins out. body = the mask, cut = the lines carved in it"""
    P = lambda a, b: (x + a * s * f, y + b * s)
    for a, b, r in [(-.62, .02, .30), (-.10, -.26, .42), (.46, -.02, .33)]: body.disc(*P(a, b), r * s)
    top = bez(P(-.9, .12), P(-.5, .02), P(.5, .02), P(.8 + .9 * tail, .26)); bot = bez(P(.8 + .9 * tail, .26), P(.7, .40), P(-.5, .42), P(-.92, .16)); body.poly(top + bot)
    w = .075 * s
    for a, b, r, a0, tr, c in [(-.62, .02, .20, 2.6, 1.15, 1), (-.10, -.26, .29, 2.9, 1.35, 1), (.46, -.02, .22, .3, 1.15, -1)]:
        cut.line([(px, py) for px, py in ([(x + (a * s + (qx - 0)) * f, y + b * s + qy) for qx, qy in spiral(0, 0, r * s, a0, tr, c)])], w, taper=True)
    cut.line(bez(P(-.66, .22), P(-.2, .13), P(.4, .16), P(.7 + .6 * tail, .27)), w * .8, taper='both')
def leaf(body, cut, x, y, s, a=0.0):
    """a ginkgo leaf, the sign of the garden"""
    ca, sa = math.cos(a), math.sin(a); T = lambda px, py: (x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s); E = []
    for t in np.linspace(-1, 1, 61):
        g = t * 1.12; r = .98 + .045 * math.cos(t * 26) - .34 * math.exp(-(t / .075) ** 2) - .10 * abs(t) ** 6; E.append(T(math.sin(g) * r, .42 - math.cos(g) * r))
    body.poly([T(-.03, .44)] + E + [T(.03, .44)]); body.line([T(0, .36), T(.02, .62), T(.10, .92)], .075 * s)
    for t in np.linspace(-.88, .88, 11):
        if abs(t) > .08: g = t * 1.12; cut.line([T(math.sin(g) * q, .42 - math.cos(g) * q) for q in (.30, .55, .84)], .026 * s, taper=True)

def tilex(w, n, f):
    """call f(x) for n places along the row, also over the edges, so it goes round"""
    for i in range(-1, n + 1): f((i + .5) * w / n)

# ---------------------------------------------------------------- the paints
def stone(h, w, seed, cols=('#8f8792', '#b5aa9f', '#cfc4b0', '#ddd3bd', '#ece3cd'), size=150, wrap=True):
    v = fbm(h, w, size, seed, 5, 1.5); hue = fbm(h, w, size * 1.8, seed + 40, 2); g = ramp(.60 + .26 * v, cols); g = g * mix(np.array([1.03, 1.0, .95]), np.array([.95, .985, 1.05]), sm(-.7, .7, hue))
    g = brush(g, [(70, 26, 26), (38, 13, 60), (17, 6, 70)], seed, wrap, lambda y, x: .5 * v[y, x] * 2 + .3); fine = fbm(h, w, 5, seed + 9, 2); return np.clip(g * (1 + .022 * fine[..., None]), 0, 1)
def scars(g, seed, n=5, L=170, chips=26, wrap=True):
    h, w = g.shape[:2]; c = cracks(h, w, n, L, seed, 2.0); lit = np.roll(c, 2, 0); g = mix(g, hexc('#fff3d8'), np.clip(lit - c, 0, 1) * .55); g = mix(g, g * hexc('#6b5a63'), np.clip(c * 1.1, 0, 1) * .78)
    r = np.random.default_rng(seed + 3); s = Sign(w, h, 2)
    for _ in range(chips): x, y, q = r.uniform(12, w - 12), r.uniform(8, h - 8), r.uniform(3, 11); s.poly([(x + q * r.uniform(.55, 1.2) * math.cos(a), y + q * .7 * r.uniform(.55, 1.2) * math.sin(a)) for a in np.linspace(0, 5.6, 7)])
    m = s.get(.4); g = mix(g, g * hexc('#9d909a') * 1.12, m * .75); return mix(g, hexc('#fff4da'), np.clip(np.roll(m, 2, 0) - m, 0, 1) * .6)
def moss(g, k, seed, cols=('#5e7a3c', '#7f9c4a', '#a9bd62')):
    """k 0..1: how much of it grows there"""
    h, w = g.shape[:2]; n = fbm(h, w, 60, seed, 4); m = sm(.50, .66, k + .30 * n); c = ramp(.5 + .4 * fbm(h, w, 26, seed + 5, 3), cols); c = brush(c, [(14, 8, 90), (8, 5, 90)], seed, True, None, .06)
    e = np.clip(m - np.roll(m, -4, 0), 0, 1); return mix(mix(g * (1 - .22 * (blur(m, 5) * (1 - m)))[..., None], c, m * .92), hexc('#4c5a3a'), e * .35)
def grain(h, w, seed, cols, knots=5, lines=1.0):
    """wood with the grain along x"""
    y = np.arange(h)[:, None] / h; warp = fbm(h, w, 120, seed, 3, 6) * .05; r = np.random.default_rng(seed); kn = np.zeros((h, w)); ring = np.zeros((h, w)); X = np.arange(w)[None]; Y = np.arange(h)[:, None]
    for _ in range(knots):
        kx, ky, q = r.uniform(0, w), r.uniform(.15, .85) * h, r.uniform(7, 14); dx = (X - kx + w / 2) % w - w / 2; dd = np.sqrt((dx / 2.6) ** 2 + (Y - ky) ** 2); warp += np.sign(Y - ky) * -.055 * np.exp(-(dd / (q * 2.6)) ** 2); kn += np.exp(-(dd / q) ** 4)
    v = .55 * fftn(h, w, 26, 900, seed + 2) + .35 * fbm(h, w, 150, seed + 3, 2, 3); f = np.sin((y + warp) * h / 5.2 + 2.5 * fftn(h, w, 60, 1500, seed + 4)); g = ramp(.55 + .24 * v + .07 * f * lines, cols)
    g = brush(g, [(150, 9, 30), (90, 5, 55), (46, 3, 60)], seed, True, lambda yy, xx: np.zeros(len(yy)), .045, .025)
    s = np.clip(fftn(h, w, 5, 420, seed + 7) - .55, 0, 1) * 1.6; g = mix(g, g * .52, np.clip(s * lines, 0, .8)); s2 = np.clip(fftn(h, w, 4, 300, seed + 8) - .75, 0, 1); g = mix(g, np.clip(g * 1.35 + .05, 0, 1), np.clip(s2 * 1.3, 0, .6))
    return mix(g, g * .5, np.clip(kn, 0, 1) * .75)
def flat(h, w, seed, cols, size=90, ax=2.0, st=((60, 20, 26), (30, 9, 50)), jit=.03, angle=0.0, aj=.28):
    v = fbm(h, w, size, seed, 4, ax); return brush(ramp(.55 + .3 * v, cols), list(st), seed, True, angle, jit, aj)
def xy(h, w): return np.mgrid[0:h, 0:w].astype(float)
def polar(n): y, x = xy(n, n); x = (x + .5) / n * 2 - 1; y = (y + .5) / n * 2 - 1; return np.hypot(x, y), np.arctan2(y, x)

P = {}
def paint(f): P[f.__name__[2:]] = f; return f
@paint
def p_stone(h, w): return scars(stone(h, w, 101), 102, 7, 200, 46)
@paint
def p_mossy(h, w):
    g = scars(stone(h, w, 121, ('#7d7a80', '#a39a8c', '#bdb39e', '#cdc3ab', '#dcd3bb')), 122, 6, 150, 30); y = np.linspace(0, 1, h)[:, None] * np.ones((1, w))
    d = np.clip(fftn(h, w, 220, 12, 130), 0, 1) * (1 - y); g = g * (1 - .20 * d[..., None]); return moss(g, .78 - 1.15 * y ** .8, 133)
@paint
def p_plaster(h, w):
    v = fbm(h, w, 190, 141, 4, 1.4); g = ramp(.62 + .24 * v, ('#c9c3c4', '#e2dbcf', '#efe9da', '#f7f2e4')); g = brush(g, [(90, 30, 22), (46, 14, 40)], 141, True, lambda y, x: 1.2 * v[y, x], .018)
    d = np.clip(fftn(h, w, 260, 16, 143) - .2, 0, 1); g = g * (1 - .11 * d[..., None] * np.array([.8, 1, 1.25])); worn = sm(.95, 1.15, fbm(h, w, 95, 147, 4)); under = stone(h, w, 149, ('#a08d7d', '#bda68c', '#cdb79a'), 60); g = mix(g, under, worn * .9)
    e = np.clip(np.roll(worn, 3, 0) - worn, 0, 1); g = mix(g, hexc('#8a7a78'), np.clip(np.roll(worn, -3, 0) * (1 - worn), 0, 1) * .0 + np.clip(worn - np.roll(worn, 3, 0), 0, 1) * .5); return mix(g, hexc('#fffbef'), e * .8)
@paint
def p_frieze(h, w):
    g = stone(h, w, 151, ('#a49a97', '#c4b8a6', '#d8cdb6', '#e9dfc8'), 90); b, c = Sign(w, h), Sign(w, h); k = Sign(w, h)
    def unit(x):
        cloud(b, c, x - 120, h * .62, h * .43, 1, 1.0); cloud(b, c, x + 128, h * .58, h * .38, -1, .9); k.disc(x + 10, h * .27, h * .10); k.disc(x - 236, h * .24, h * .05)
        for a, q in ((x + 4, .80), (x - 246, .80)): k.line(bez((a - 70, h * q), (a - 20, h * (q - .10)), (a + 20, h * (q + .10)), (a + 74, h * q)), 7, taper='both')
    tilex(w, 4, unit)
    m = np.maximum(b.get(1), k.get(1)); hh = np.clip(m - .75 * c.get(.8), 0, 1); y = xy(h, w)[0] / h; rim = np.maximum(sm(.075, .055, y), sm(.925, .945, y)); hh = np.maximum(hh, rim); return carve(g, hh, deep=1.0, tint='#b3a493')
@paint
def p_petals(h, w):
    g = stone(h, w, 161, ('#a49a97', '#c4b8a6', '#d8cdb6', '#e9dfc8'), 60); b, c = Sign(w, h), Sign(w, h); n = 16; u = w / n
    def one(x, back):
        q = u * (.5 if back else .47); y0 = h * (.98 if back else 1.0); t = h * (.16 if back else .10); s = b if not back else k
        s.poly(bez((x - q, y0), (x - q * 1.05, h * .45), (x - q * .5, h * .30), (x, t)) + bez((x, t), (x + q * .5, h * .30), (x + q * 1.05, h * .45), (x + q, y0)))
        if not back: c.line(bez((x - q * .62, y0), (x - q * .66, h * .55), (x - q * .3, h * .42), (x, h * .26)), 3.0); c.line(bez((x + q * .62, y0), (x + q * .66, h * .55), (x + q * .3, h * .42), (x, h * .26)), 3.0)
    k = Sign(w, h); tilex(w, n, lambda x: one(x + u / 2, True)); tilex(w, n, lambda x: one(x, False)); B = b.get(.8); hh = np.clip(np.maximum(k.get(.8) * .55, B) - .5 * c.get(.6), 0, 1); y = xy(h, w)[0] / h
    e = np.clip(blur(B, 2.2) - B, 0, 1); return mix(carve(g, hh, deep=1.0, tint='#b3a493'), hexc('#5d4f5a'), np.clip(e * 1.3, 0, .55)) * (1 - .18 * sm(.75, 1, y))[..., None]
@paint
def p_fret(h, w):
    g = stone(h, w, 171, ('#a49a97', '#c4b8a6', '#d8cdb6', '#e9dfc8'), 50); s = Sign(w, h); u = w / 16
    def one(x): s.line([(x - u * .46, h * .78), (x - u * .20, h * .78), (x - u * .20, h * .24), (x + u * .26, h * .24), (x + u * .26, h * .62), (x + u * .02, h * .62), (x + u * .02, h * .46)], 6.5); s.line([(x - u * .20, h * .78), (x + u * .54, h * .78)], 6.5)
    tilex(w, 16, one); return carve(g, 1 - s.get(.5), deep=.9, tint='#b3a493')
WOOD = ('#2c1c20', '#48302b', '#633f31', '#7c5239', '#966a48')
@paint
def p_wood(h, w): return grain(h, w, 181, WOOD, 7)
@paint
def p_plank(h, w): return grain(h, w, 191, ('#6f4a3a', '#96683f', '#b98852', '#cfa369', '#e2bd84'), 9, .9)
@paint
def p_lacquer(h, w):
    v = fbm(h, w, 150, 201, 3, 4); g = ramp(.55 + .25 * v, ('#7c1f27', '#a62c26', '#c33a28', '#d64b30', '#e2623e')); g = brush(g, [(170, 14, 24), (90, 7, 40)], 201, True, 0.0, .03, .03)
    y = xy(h, w)[0] / h; s = np.exp(-((y - .30 - .02 * fftn(h, w, 200, 260, 205)) / .055) ** 2) * sm(-.4, .5, fftn(h, w, 200, 240, 204)); g = mix(g, hexc('#f58d62'), s * .42)
    worn = sm(1.0, 1.2, fbm(h, w, 34, 207, 4, 2.4)); g = mix(g, grain(h, w, 208, WOOD, 0), worn * .85); return mix(g, hexc('#f2a47c'), np.clip(np.roll(worn, 2, 0) - worn, 0, 1) * .5)
def band(h, w, n, base, ink, seed, edge=True, s=.36):
    b, c = Sign(w, h), Sign(w, h); tilex(w, n, lambda x: cloud(b, c, x - w / n * .10, h * .55, h * s, 1, 1.0)); m = np.clip(b.get(.6) - .95 * c.get(.5), 0, 1); y = xy(h, w)[0] / h
    if edge: m = np.maximum(m, np.maximum(sm(.12, .10, y) * sm(.03, .05, y), sm(.88, .90, y) * sm(.97, .95, y)))
    return m
def gilt(h, w, seed): v = fbm(h, w, 40, seed, 3, 2.5); return brush(ramp(.55 + .34 * v, ('#8a5a20', '#c08a33', '#e0b04e', '#f6d57e', '#fff0b4')), [(26, 8, 60), (12, 4, 80)], seed, True, 0.0, .05)
@paint
def p_lacgold(h, w):
    g = p_lacquer(h, w); m = band(h, w, 8, None, None, 1); g = g * (1 - .35 * np.clip(np.roll(blur(m, 1.2), 2, 0) - m, 0, 1))[..., None]; return mix(g, gilt(h, w, 211), m * .95)
@paint
def p_beam(h, w):
    # painted roof beam: cloud fields in two greens with a cream line and gold, like nothing that exists: moons between clouds
    y, x = xy(h, w); y /= h; u = w / 8; g = flat(h, w, 221, ('#1f5a5e', '#2b7672', '#3b9184', '#5bb09a'), 50); f = (x / u) % 1; d = np.abs(f - .5); fld = sm(.34, .32, d + .10 * np.abs(y - .5) * 2); red = flat(h, w, 223, ('#8b2430', '#b23a30', '#cf5238'), 50)
    g = mix(g, red, fld); ln = np.exp(-((d + .10 * np.abs(y - .5) * 2 - .335) / .012) ** 2); g = mix(g, hexc('#f5ead0'), ln * .9); m = band(h, w, 8, None, None, 2, False, .30) * fld; g = mix(g, gilt(h, w, 225), m * .95)
    q = np.hypot((np.minimum(f, 1 - f)) * u, (y - .5) * h) / (h * .5); g = mix(g, hexc('#f5ead0'), sm(.52, .48, q) * sm(.38, .42, q)); g = mix(g, gilt(h, w, 226), sm(.30, .26, q)); e = np.maximum(sm(.11, .09, y), sm(.89, .91, y)); g = mix(g, gilt(h, w, 227), e); return g * (1 - .22 * sm(.6, 0, y))[..., None]
@paint
def p_bamboo(h, w):
    g = flat(h, w, 231, ('#7f8a3c', '#a3a34c', '#c4bb62', '#dcd07f', '#ece3a0'), 70, 6, ((120, 8, 40), (60, 4, 60)), .035, 0.0, .03); y, x = xy(h, w); u = w / 8; f = ((x / u) % 1 - .5) * u
    y = y / h; g = g * (1 - .0 * y)[..., None]; g = mix(g, hexc('#6c6a34'), np.exp(-((f - 3) / 3.5) ** 2) * .85); g = mix(g, hexc('#fff6c8'), np.exp(-((f + 5) / 4) ** 2) * .8); g = mix(g, hexc('#8f9a44'), sm(46, 8, f) * sm(4, 8, f) * .5); return mix(g, hexc('#7b5a34'), np.clip(fftn(h, w, 5, 60, 235) - .95, 0, 1))
JADE = ('#1a5a52', '#26806a', '#38a07e', '#62c096', '#a0dfb4')
@paint
def p_tile(h, w):
    """one row of half-round roof tiles along U (the slope goes down with +U), 16 tiles"""
    y, x = xy(h, w); u = w / 16; f = (x / u) % 1; y = y / h; g = flat(h, w, 241, JADE, 60, 1.6, ((36, 12, 50), (18, 6, 70)), .05); i = (x // u).astype(int); t = np.random.default_rng(5).uniform(-.13, .13, 17)[i]; g = g * (1 + t)[..., None]
    g = mix(g, hexc('#d8f5da'), np.exp(-((y - .5) / .10) ** 2) * sm(.08, .3, f) * sm(.98, .7, f) * .50); g = g * (1 - .34 * np.abs(y - .5) ** 1.5 * 2)[..., None]
    g = mix(g, hexc('#123f49'), sm(.13, .0, f) * .62); g = mix(g, hexc('#c4efcf'), sm(.90, .95, f) * sm(1.0, .97, f) * .75); worn = sm(.8, 1.1, fbm(h, w, 22, 244, 3)); return mix(g, hexc('#8f8a6a'), worn * .35)
@paint
def p_pan(h, w):
    y, x = xy(h, w); u = w / 16; f = ((x / u) + .16 * (np.abs(y / h - .5) * 2) ** 2) % 1; g = flat(h, w, 251, ('#12403f', '#1a5a52', '#26806a', '#38957a'), 60); g = mix(g, hexc('#0e2f3c'), sm(.2, .0, f) * .6); return mix(g, hexc('#8fd4b4'), sm(.90, .95, f) * .5)
@paint
def p_rows(h, w):
    """four rows of tiles seen from far away"""
    q = h // 4; a = np.asarray(Image.fromarray((p_tile(96, w) * 255).astype('uint8')).resize((w, int(q * .62)), Image.BOX), float) / 255; b = np.asarray(Image.fromarray((p_pan(64, w) * 255).astype('uint8')).resize((w, q - int(q * .62)), Image.BOX), float) / 255; o = np.concatenate([np.concatenate([np.roll(a, i * 517, 1), np.roll(b, i * 300, 1) * .8]) for i in range(4)]); return o[:h]
@paint
def p_bronze(h, w):
    g = flat(h, w, 261, ('#4a3027', '#7a5230', '#a87a3c', '#cf9f52', '#edc97e'), 80, 2, ((50, 14, 40), (24, 6, 70)), .05); p = sm(.35, .75, fbm(h, w, 70, 263, 4, 1.3)); c = flat(h, w, 265, ('#2f6b66', '#4d938a', '#7fbfae'), 26); g = mix(g, c, p * .62)
    s = np.clip(fftn(h, w, 6, 200, 267) - .7, 0, 1); return mix(g, hexc('#ffe9ae'), np.clip(s, 0, .5))
@paint
def p_engr(h, w):
    g = flat(h, w, 271, ('#6e4a2c', '#a87a3c', '#cf9f52', '#edc97e'), 60, 2, ((30, 9, 50), (14, 5, 70)), .05); m = band(h, w, 10, None, None, 3, True, .36); pat = flat(h, w, 273, ('#235450', '#3a7d74', '#5fa695'), 26); g = mix(pat, g, np.clip(m * 1.1, 0, 1)); return carve(g, m, '#33242a', '#fff0be', .9)
@paint
def p_gold(h, w):
    y, x = xy(h, w); g = gilt(h, w, 281); y /= h; g = mix(g, hexc('#fff6c9'), np.exp(-((y - .34) / .09) ** 2) * .6); g = mix(g, hexc('#8a5626'), np.exp(-((y - .68) / .10) ** 2) * .38); return g
@paint
def p_jade(h, w):
    v = fbm(h, w, 130, 291, 5, 1.6); g = brush(ramp(.5 + .3 * v, ('#2e8079', '#4fa793', '#7cc9ab', '#aee3c4', '#dff6dc')), [(70, 16, 30), (34, 7, 50)], 291, True, lambda y, x: 2.4 * v[y, x], .03)
    c = np.exp(-(fbm(h, w, 100, 295, 4, 2) / .05) ** 2); g = mix(g, hexc('#e8fbe6'), c * .45); return mix(g, hexc('#27706f'), np.exp(-(fbm(h, w, 120, 299, 4, 2) / .035) ** 2) * .35)
@paint
def p_rope(h, w):
    y, x = xy(h, w); f = ((x + y * 1.1) / 32) % 1; g = ramp(.25 + .75 * np.sin(np.pi * f) ** .8, ('#5d4032', '#a87c4c', '#d9b478', '#f0d7a2')); return g * (1 + .10 * fftn(h, w, 3, 14, 301)[..., None])
@paint
def p_teal(h, w): y, x = xy(h, w); q = .55 + .45 * np.sin(np.pi * (y / h)); v = .85 + .15 * fftn(h, w, 60, 130, 311); return np.clip(ramp(q * v, ('#1fa79c', '#4fe0c8', '#a8fbe6', '#e9fff6')), 0, 1)

def cloudring(b, c, n, r0, s, cx, cy, tail=.7, ph=0):
    """clouds round a middle: drawn straight and turned"""
    for i in range(n):
        a = ph + i * 6.2832 / n; bb, cc = Sign(b.w, b.h, b.k), Sign(b.w, b.h, b.k); cloud(bb, cc, cx, cy - r0, s, 1, tail); q = dict(center=(cx * b.k, cy * b.k), resample=Image.BILINEAR); d = math.degrees(-a)
        for t, u in ((b, bb), (c, cc)): t.im = Image.fromarray(np.maximum(np.asarray(t.im), np.asarray(u.im.rotate(d, **q)))); t.d = ImageDraw.Draw(t.im)
@paint
def p_medal(h, w):
    g = stone(h, w, 401, ('#a89d99', '#c9bda9', '#dcd1ba', '#ece2cc'), 110, False); b, c = Sign(w, h, 2), Sign(w, h, 2); cx = w / 2; cloudring(b, c, 6, w * .315, w * .105, cx, cx, .55); lb, lc = Sign(w, h, 2), Sign(w, h, 2); leaf(lb, lc, cx, cx * .985, w * .165)
    r, a = polar(w); ring = lambda q, d: sm(d, d * .5, np.abs(r - q)); m = np.maximum.reduce([np.clip(b.get(.8) - .8 * c.get(.7), 0, 1), np.clip(lb.get(.8) - .8 * lc.get(.7), 0, 1), ring(.93, .036), ring(.425, .022), ring(.835, .012), sm(.965, .985, r)]); g = scars(g, 403, 3, 130, 10, False); return carve(g, m, deep=1.05, tint='#ad9f92')
@paint
def p_ginkgo(h, w):
    g = stone(h, w, 411, ('#a89d99', '#c9bda9', '#dcd1ba', '#ece2cc'), 100, False); b, c = Sign(w, h, 2), Sign(w, h, 2); cx = w / 2
    for i in range(4): leaf(b, c, cx + math.sin(i * 1.5708) * w * .235, cx - math.cos(i * 1.5708) * w * .235, w * .185, i * 1.5708)
    r, a = polar(w); m = np.maximum.reduce([np.clip(b.get(.8) - .8 * c.get(.7), 0, 1), sm(.05, .03, np.abs(r - .92)), sm(.09, .07, r), sm(.965, .985, r)]); return carve(g, m, deep=1.05, tint='#ad9f92')
@paint
def p_panel(h, w):
    g = stone(h, w, 421, ('#a89d99', '#c9bda9', '#dcd1ba', '#ece2cc'), 110, False); b, c = Sign(w, h, 2), Sign(w, h, 2); b.disc(w * .60, h * .165, w * .17)
    for x, y, s, f, t in [(.42, .34, .23, 1, .5), (.60, .50, .19, -1, .6), (.40, .655, .25, 1, .6), (.62, .82, .21, -1, .5)]: cloud(b, c, w * x, h * y, w * s, f, t)
    y, x = xy(h, w); e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); m = np.maximum(np.clip(b.get(.8) - .8 * c.get(.7), 0, 1), np.maximum(sm(14, 11, e), sm(3, 2, np.abs(e - 23)))); return carve(g, m, deep=1.05, tint='#ad9f92')
@paint
def p_banner(h, w):
    y, x = xy(h, w); g = ramp(.55 + .22 * fbm(h, w, 160, 431, 3), ('#7e1f2c', '#a32d2c', '#c03c30', '#d45138')); g = brush(g, [(80, 18, 30), (40, 8, 40)], 431, False, 1.45, .025); fold = np.sin(x / w * 9.4 + .8 * np.sin(y / 120)); g = g * (1 + .10 * fold)[..., None]
    b, c = Sign(w, h, 2), Sign(w, h, 2); leaf(b, c, w / 2, h * .30, w * .30); cloud(b, c, w * .42, h * .60, w * .22, 1, .6); cloud(b, c, w * .62, h * .74, w * .17, -1, .6); b.disc(w * .5, h * .885, w * .05); e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
    m = np.maximum(np.clip(b.get(.6) - .95 * c.get(.5), 0, 1), sm(3.2, 2.2, np.abs(e - 24))); th = gilt(h, w, 433) * (.86 + .14 * np.sin((x + y) * 1.1))[..., None]; g = g * (1 - .35 * np.clip(np.roll(blur(m, 1.5), 3, 0) - m, 0, 1))[..., None]; g = mix(g, th, m * .96); teal = flat(h, w, 435, ('#1f5f61', '#2f8078', '#4a9c8c'), 60); return mix(g, teal, sm(14, 12, e))
@paint
def p_skin(h, w):
    r, a = polar(w); g = ramp(.6 + .25 * fbm(h, w, 90, 441, 4) - .25 * sm(.3, 1.0, r), ('#b98d62', '#dcb98a', '#f0dcb4', '#fbf0d2')); g = brush(g, [(50, 14, 40), (24, 7, 50)], 441, False, None, .02); b, c = Sign(w, h, 2), Sign(w, h, 2); cloudring(b, c, 3, w * .17, w * .125, w / 2, w / 2, .7, .5)
    m = np.clip(b.get(.7) - .95 * c.get(.6), 0, 1); m = np.maximum(m, sm(.022, .014, np.abs(r - .70))); m = np.maximum(m, sm(.010, .006, np.abs(r - .76))); red = flat(h, w, 443, ('#8e2029', '#b8322b', '#d24a33'), 40); return mix(g, red, m * .9) * (1 - .25 * sm(.86, 1, r))[..., None]
@paint
def p_pane(h, w):
    g = ramp(.6 + .2 * fbm(h, w, 120, 451, 4), ('#d8c49c', '#eddcb4', '#f8eccb', '#fff8e2')); g = brush(g, [(60, 16, 30), (30, 7, 40)], 451, False, None, .012); f = cracks(h, w, 60, 40, 453, .8); g = mix(g, hexc('#cdb07e'), f * .4); b, c = Sign(w, h, 2), Sign(w, h, 2); cloud(b, c, w * .40, h * .62, w * .20, 1, .7); cloud(b, c, w * .66, h * .34, w * .14, -1, .7); leaf(b, c, w * .30, h * .26, w * .11, -.5)
    return mix(g, hexc('#c98a4a'), np.clip(b.get(1) - .9 * c.get(.6), 0, 1) * .5)
@paint
def p_jar(h, w):
    y, x = xy(h, w); g = ramp(.66 + .2 * fbm(h, w, 120, 461, 3, 1.5), ('#b9c6cf', '#dbe4e2', '#f1f3ea', '#fffdf4')); g = brush(g, [(60, 18, 26), (30, 8, 36)], 461, True, 0.0, .012); v = y / h; b, c = Sign(w, h, 2), Sign(w, h, 2)
    for i in range(-1, 4): u = (i + .5) * w / 3; cloud(b, c, u - 40, h * .60, h * .165, 1, .9); cloud(b, c, u + 78, h * .74, h * .11, -1, .8); leaf(b, c, u + 62, h * .42, h * .115, .5); b.disc(u - 78, h * .37, h * .035)
    m = np.clip(b.get(.6) - .95 * c.get(.5), 0, 1); blue = ramp(.5 + .4 * fbm(h, w, 40, 463, 3), ('#1b3f73', '#2a609a', '#4f8cc0', '#86b9d8')); g = mix(g, blue, m * .93); n = 24; pt = np.abs(((x / w * n) % 1) - .5) * 2; pet = sm(.03, .0, np.abs(v - (.90 - .085 * np.sqrt(np.clip(1 - pt ** 2, 0, 1))))) + sm(.02, .0, np.abs(v - .955))
    pet2 = sm(.03, .0, np.abs(v - (.135 + .07 * np.sqrt(np.clip(1 - pt ** 2, 0, 1))))); ln = sum(sm(.011, .006, np.abs(v - q)) for q in (.055, .10, .245, .81)); solid = np.maximum(sm(.035, .03, v), sm(.968, .973, v)); return mix(g, blue * .95, np.clip(pet + pet2 + ln + solid, 0, 1) * .9)
@paint
def p_paper(h, w):
    """the paper of a lantern, once round; ribs run up and down"""
    y, x = xy(h, w); v = y / h; g = ramp(.62 + .18 * fbm(h, w, 90, 471, 4) + .16 * np.cos((v - .55) * 3.2), ('#e08a3c', '#f5b45a', '#ffd98a', '#fff0bf')); g = brush(g, [(40, 12, 40), (20, 6, 50)], 471, True, 1.5, .02); n = 16; f = np.abs(((x / w * n) % 1) - .5) * 2; b, c = Sign(w, h, 2), Sign(w, h, 2)
    for i in range(-1, 3): u = (i + .5) * w / 2; leaf(b, c, u, h * .47, h * .20); cloud(b, c, u - w * .24, h * .56, h * .125, 1, .7)
    m = np.clip(b.get(.7) - .9 * c.get(.6), 0, 1); g = mix(g, hexc('#c8402c'), m * .85); g = g * (1 - .20 * sm(.90, 1.0, f) - .06 * (1 - f))[..., None]; e = np.maximum(sm(.10, .085, v), sm(.90, .915, v)); red = flat(h, w, 473, ('#a02a26', '#c63c2c', '#dc5538'), 40); g = mix(g, red, e); return mix(g, hexc('#f6cf72'), sm(.012, .007, np.abs(v - .115)) + sm(.012, .007, np.abs(v - .885)))
@paint
def p_face(h, w):
    r, a = polar(w); g = flat(h, w, 481, ('#7a5230', '#b18240', '#dcae5c', '#f6d88c'), 70, 1, ((36, 9, 50), (18, 5, 60)), .05, None); ph = np.sin(r * 70) * .06; g = g * (1 + ph)[..., None]; b, c = Sign(w, h, 2), Sign(w, h, 2); cloudring(b, c, 8, w * .345, w * .062, w / 2, w / 2, .5)
    m = np.maximum.reduce([np.clip(b.get(.6) - .8 * c.get(.5), 0, 1), sm(.03, .018, np.abs(r - .52)), sm(.03, .018, np.abs(r - .87)), sm(.34, .30, r)]); pat = flat(h, w, 483, ('#2f5f58', '#4c8a7c', '#86a878'), 30); g = mix(g, pat, (1 - m) * sm(.50, .54, r) * sm(.88, .85, r) * .6); return carve(g, m, '#3a2628', '#fff2c4', .8)
@paint
def p_lily(h, w):
    r, a = polar(w); n = 17; f = np.abs(((a / 6.2832 * n + .07 * np.sin(r * 9)) % 1) - .5) * 2; g = ramp(.42 + .30 * r + .15 * fbm(h, w, 60, 491, 4), ('#2c6b4a', '#3f8d56', '#69b064', '#a2cf7c', '#cfe79c')); g = brush(g, [(44, 10, 50), (20, 5, 60)], 491, False, lambda y, x: a[y, x], .035)
    ve = sm(.86, .99, f) * sm(.03, .2, r); g = mix(g, hexc('#e3f3b0'), ve * .7); g = mix(g, g * hexc('#5f8f78'), sm(.86, .62, f) * sm(.5, .84, f) * .35); br = np.exp(-((f - (.93 - (r * 5 % 1) * .5)) / .05) ** 2) * sm(.25, .5, r); g = mix(g, hexc('#d6edaa'), br * .35); g = mix(g, hexc('#e9f4bd'), sm(.13, .07, r) * .8); return mix(g, hexc('#c9785a'), sm(.93, .985, r) * .45)
@paint
def p_coin(h, w):
    r, a = polar(w); g = gilt(h, w, 501); b, c = Sign(w, h, 3), Sign(w, h, 3); cloudring(b, c, 4, w * .285, w * .088, w / 2, w / 2, .35, .785); y, x = xy(h, w); q = np.maximum(np.abs(x + .5 - w / 2), np.abs(y + .5 - h / 2)) / (w / 2); m = np.maximum.reduce([np.clip(b.get(.6) - .7 * c.get(.5), 0, 1), sm(.80, .86, r), sm(.36, .32, q)]); return carve(g, m, '#8a4a20', '#fffbd8', 1.0)
@paint
def p_cap(h, w):
    r, a = polar(w); g = flat(h, w, 511, JADE, 50, 1, ((26, 9, 60), (12, 5, 70)), .05, None); b, c = Sign(w, h, 3), Sign(w, h, 3); leaf(b, c, w / 2, h * .49, w * .27); m = np.maximum(np.clip(b.get(.6) - .7 * c.get(.5), 0, 1), sm(.74, .80, r)); return carve(g, m, '#0f3a45', '#dcf8dc', 1.0)
@paint
def p_dough(h, w): return brush(ramp(.55 + .28 * fbm(h, w, 60, 521, 3), ('#c88a36', '#e6b04c', '#f8d274', '#ffecaa')), [(30, 9, 60), (14, 5, 70)], 521, True, None, .03)

# The last hand over the paints: how much of the warm colour stays, a lift for the dark ones (1 = as it is), and a tint. The light of the
# game is warm in the sun and blue in the shade; paint that is too brown turns orange there and black here.
STONY = (.52, .96, (.995, 1.0, .95)); GRADE = {**{n: STONY for n in ('stone', 'mossy', 'frieze', 'petals', 'fret', 'medal', 'ginkgo', 'panel')}, 'plaster': (.62, 1, (1, 1, .96)), 'jar': (1, .95, (1.05, 1.0, .93)), 'wood': (1.15, .68, (1.06, 1.0, .88)), 'plank': (.95, .90, (1.03, 1.0, .92)),
    'lacquer': (.93, .80, (1.05, 1.20, .74)), 'lacgold': (.95, .80, (1.03, 1.14, .78)), 'beam': (.95, .84, (1, 1, 1)), 'banner': (.98, .80, (1.06, 1.15, .78)), 'bamboo': (1, .95, (.80, .98, .80)), 'bronze': (.92, .86, (1, 1, 1)), 'engr': (1, .84, (1, 1, 1)), 'face': (1, .84, (1, 1, 1)), 'rope': (1.05, .85, (1.04, 1, .92))}
def grade(g, k, lift, tint):
    l = (g @ np.array([.3, .6, .1], np.float32))[..., None]; warm = sm(-.02, .03, g[..., :1] - g[..., 1:2]); g = l + (g - l) * (1 - warm * (1 - k)); return np.clip(g, 0, 1) ** lift * np.array(tint, np.float32)
def sheet(names=None):
    out = np.zeros((H, W, 3), np.float32) + .5
    for n, (x, y, w, h, _, _) in REG.items():
        if names and n not in names: continue
        g = np.clip(P[n](h, w), 0, 1); out[y:y + h, x:x + w] = np.clip(grade(g, *GRADE[n]) if n in GRADE else g, 0, 1)
    return out
if __name__ == '__main__':
    dst = sys.argv[1]; names = sys.argv[2:]; o = sheet(names); im = Image.fromarray((o * 255 + .5).astype('uint8'))
    if names:
        for n in names: x, y, w, h = REG[n][:4]; im.crop((x, y, x + w, y + h)).save(os.path.join(dst, n + '.png'))
    else:
        im.save(os.path.join(dst, 'garden_sheet.png')); im.save(os.path.join(dst, 'garden.webp'), quality=88, method=6); print(os.path.getsize(os.path.join(dst, 'garden.webp')))
