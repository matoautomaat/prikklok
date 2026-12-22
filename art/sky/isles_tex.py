"""ECHO ISLES - the painted sheet of the new things on the isles (web/sky/assets/isles.webp): brick, clay, bark, moss, crystal, mushroom, silk, leaves.
Stone, wood, lacquer, jade, bronze and paper come from the garden's own sheet, so one stroke of the brush for both.

Painted with the tools of garden_tex.py. Rows go on for ever along U. With see-through parts: the leaves.
    python isles_tex.py <out folder> [name ...]     (names: paint only these, for a quick look)
"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_tex import W, H, fftn, fbm, blur, ramp, brush, cracks, carve, Sign, spiral, bez, cloud, leaf, stone, scars, moss as grow, flat, xy, polar, tilex, hexc, sm, mix
H2 = 2816
# name: height, metres along U, material (see PAINT in pieces.js)
ROWS = [('brick', 288, 4.0, 'earth'), ('clay', 128, 4.0, 'earth'), ('moss', 160, 4.0, 'earth'), ('bark', 352, 5.12, 'earth'), ('straw', 96, 2.4, 'earth'), ('silk', 160, 3.2, 'silk'),
        ('gemv', 256, 2.56, 'crystal'), ('gemt', 256, 2.56, 'crystal'), ('gemw', 128, 2.56, 'crystal'), ('capb', 96, 4.0, 'crystal'), ('capo', 80, 4.0, 'crystal'), ('gills', 64, 4.0, 'shine'), ('stem', 48, 2.0, 'earth'), ('glaze', 64, 2.4, 'glaze')]
CELLS = [('leafa', 0, 0, 256, 256, 'leaves'), ('leafb', 256, 0, 256, 256, 'leaves'), ('leafc', 512, 0, 256, 256, 'leaves'), ('vine', 768, 0, 256, 256, 'leaves'), ('moon', 1024, 0, 256, 256, 'shine'), ('ember', 1280, 0, 256, 256, 'shine'), ('ink', 1536, 0, 256, 256, 'glaze'), ('koi', 1792, 0, 256, 256, 'glaze'),
         ('pool', 0, 2432, 384, 384, 'glaze'), ('kite', 384, 2432, 512, 384, 'silk'), ('slate', 896, 2432, 448, 384, 'earth'), ('rings', 1344, 2432, 256, 256, 'earth'), ('flame', 1600, 2432, 192, 256, 'shine'), ('wheel', 1792, 2432, 256, 256, 'silk')]
PX, _y = {}, 256
for _n, _h, _m, _k in ROWS: PX[_n] = (0, _y, W, _h); _y += _h
for _n, _x, _yy, _w, _h, _k in CELLS: PX[_n] = (_x, _yy, _w, _h)
def lend(REG, KIND, UNITS):
    """tell garden_kit where these pictures are; it counts in the size of the garden's sheet"""
    q = H / H2
    for n, h, m, k in ROWS: x, y, w, h = PX[n]; REG[n] = (x, y * q, w, h * q, m, m * h / W); KIND[n] = k
    for n, x, y, w, h, k in CELLS: REG[n] = (x, y * q, w, h * q, 1.0, 1.0); KIND[n] = k
    UNITS.update(brick=16)

P = {}
def paint(f): P[f.__name__[2:]] = f; return f
@paint
def p_brick(h, w):
    r = np.random.default_rng(5); n, m = 6, 16; y, x = xy(h, w); wob = fbm(h, w, 40, 6, 3); ch, bw = h / n, w / m; y2 = y + wob * 1.5; x2 = x + fbm(h, w, 36, 9, 3) * 1.8
    c = np.floor(y2 / ch).astype(int); fy = y2 - c * ch; c %= n; off = np.array([0, .5, .06, .55, -.05, .48])[c] * bw; b = np.floor((x2 - off) / bw).astype(int); fx = x2 - off - b * bw; b %= m
    d = np.minimum(np.minimum(fx, bw - fx), np.minimum(fy, ch - fy)); q = np.minimum(np.minimum(fx, bw - fx), 14) + np.minimum(np.minimum(fy, ch - fy), 14); soft = r.uniform(3.2, 6.2, (n, m))[c, b]; up = sm(soft - 1.6, soft + 2.2, d - np.clip(17 - q, 0, 9) * .45 + fbm(h, w, 9, 11, 2) * .8)
    cols = np.array([hexc(s) for s in ('#b5654a', '#c4775a', '#cf8a68', '#a95a45', '#bb6d55', '#d69a78', '#9c5244', '#c98264')]); t = cols[r.integers(0, 8, (n, m))[c, b]] * r.uniform(.92, 1.08, (n, m))[c, b][..., None]
    burnt = (r.random((n, m)) < .10)[c, b]; t = mix(t, t * hexc('#8a7a86') * 1.15, burnt * .8); v = fbm(h, w, 46, 13, 4, 1.6); t = t * (1 + .13 * v[..., None]); mort = ramp(.5 + .4 * fbm(h, w, 14, 17, 3), ('#bda28c', '#dcc4a8', '#efdcc0')) 
    g = mix(mort, t, up); g = brush(g, [(34, 11, 60), (16, 6, 90)], 14, True, lambda yy, xx: .25 * v[yy, xx]); g = mix(g, mix(mort, t, up), .30)
    g = carve(g, up, dark='#5c3b3c', lite='#ffdcb4', deep=.95); chip = sm(.62, .8, fbm(h, w, 13, 21, 3)) * up; g = mix(g, g * hexc('#c9a893') * 1.1, chip * .7); return grow(g, .16, 23, ('#6f7d3f', '#8c9a4e', '#aab464'))
@paint
def p_clay(h, w):
    y = xy(h, w)[0]; v = fbm(h, w, 70, 31, 4, 3); g = ramp(.55 + .26 * v, ('#9c5441', '#b96a50', '#cd8262', '#dd9c78')); g = brush(g, [(120, 12, 40), (60, 7, 70)], 31, True, 0.0, .035, .05)
    l = np.clip(fftn(h, w, 3.5, 700, 33), -1, 1); g = g * (1 + .055 * l[..., None]); s = sm(.75, .95, fbm(h, w, 60, 35, 4)); return scars(mix(g, g * hexc('#f6d8bd') * 1.18, s * .5), 36, 3, 110, 22)
@paint
def p_moss(h, w):
    v = fbm(h, w, 70, 41, 4, 1.4); g = ramp(.5 + .32 * v, ('#4d6a38', '#688543', '#86a04d', '#a9bd60', '#c5d07a')); g = brush(g, [(22, 12, 90), (12, 7, 130)], 41, True, None, .07); r = np.random.default_rng(42); s, k = Sign(w, h, 2), Sign(w, h, 2)
    for i in range(2600): x, y, q = r.uniform(0, w), r.uniform(2, h - 2), r.uniform(1.2, 3.2); s.disc(x, y, q); k.disc(x + .6, y + 1.6, q * 1.1)
    a, b = s.get(.5), k.get(.8); g = mix(g, g * .62, np.clip(b - a, 0, 1) * .8); return mix(g, np.clip(g * 1.22 + .05, 0, 1), a * .75)
@paint
def p_bark(h, w):
    warp = fbm(h, w, 90, 51, 3, 5) * 30; y, x = xy(h, w); yy = (y + warp) % h; i0 = yy.astype(int); f = yy - i0; get = lambda a: a[i0, x.astype(int)] * (1 - f) + a[(i0 + 1) % h, x.astype(int)] * f   # ridges that flow along the tree and part round old knots
    a, b, c = get(fftn(h, w, 17, 620, 52)), get(fftn(h, w, 8, 330, 53)), get(fftn(h, w, 3.6, 170, 54)); ridge = 1 - np.abs(a) * 1.25; ridge = np.clip(ridge, -.2, 1) * .62 + (1 - np.abs(b)) * .30 + c * .10; v = fbm(h, w, 110, 55, 3, 3)
    k = sm(.18, .92, ridge); hh = 1 - k; g = ramp(.16 + .70 * hh + .13 * v, ('#4a3029', '#6b4636', '#8b6147', '#a97d5a', '#c79c72')); g = brush(g, [(110, 9, 40), (60, 6, 70), (30, 3, 80)], 56, True, 0.0, .05, .07)
    g = carve(g, sm(.0, 1.0, hh), dark='#2f1e22', lite='#f0c896', deep=.72); gr = sm(.55, .95, fbm(h, w, 120, 57, 4, 2)); return mix(g, g * hexc('#aab087') * 1.28, gr * .45)
@paint
def p_straw(h, w):
    r = np.random.default_rng(61); s = 2; im = Image.new('RGB', (w * s, h * s), '#5a3d26'); d = ImageDraw.Draw(im); cols = ['#7a5633', '#96703f', '#b48a4e', '#caa362', '#dfbf7d', '#8a6238', '#a88b56']
    for i in range(3400):
        t = i / 3400; x, y = r.uniform(0, w), r.uniform(-4, h + 4); L, a = r.uniform(60, 200), r.normal(0, .10); col = hexc(cols[r.integers(0, 7)]) * (.50 + .52 * t); wd = r.uniform(1.6, 3.6); dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
        for o in (0, -w, w): d.line([((x + o - dx) * s, (y - dy + 1.2) * s), ((x + o + dx) * s, (y + dy + 1.2) * s)], fill=tuple(int(q * 110) for q in col), width=int(wd * s) + 1); d.line([((x + o - dx) * s, (y - dy) * s), ((x + o + dx) * s, (y + dy) * s)], fill=tuple(int(q * 255) for q in np.clip(col, 0, 1)), width=int(wd * s))
    return np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
@paint
def p_silk(h, w):
    y, x = xy(h, w); v = fbm(h, w, 120, 71, 3, 2); g = np.ones((h, w, 3)) * (.93 + .045 * v)[..., None] * hexc('#fffaf2'); g = brush(g, [(120, 16, 24), (60, 8, 40)], 72, True, 0.0, .012, .08); b, c = Sign(w, h), Sign(w, h)
    def one(q): cloud(b, c, q - 58, h * .32, 17, 1, .8); cloud(b, c, q + 60, h * .72, 17, -1, .8); b.disc(q + 52, h * .22, 5); b.disc(q - 60, h * .82, 5)
    tilex(w, 8, one); m = np.clip(b.get(.8) - .8 * c.get(.7), 0, 1); g = mix(g, g * hexc('#d8c6b4'), m * .55); weave = .012 * (np.sin(x * 2.1) * np.sin(y * 2.1)); return np.clip(g + weave[..., None], 0, 1)
def gems(h, w, seed, cols, tip):
    """looking into a cut crystal: panes of light, thin bright edges, a glow that comes from below. V: the tip .. the foot"""
    r = np.random.default_rng(seed); y, x = xy(h, w); n = int(150 * 128 / h * (h / 128) ** 1.0) + 20; px, py = r.uniform(0, w, n), r.uniform(-10, h + 10, n); an = r.normal(1.45, .22, n); best = np.full((h, w), 1e9); sec = best.copy(); idx = np.zeros((h, w), int)
    for i in range(n):
        dx = (x - px[i] + w / 2) % w - w / 2; dy = y - py[i]; u, v = dx * math.sin(an[i]) - dy * math.cos(an[i]), dx * math.cos(an[i]) + dy * math.sin(an[i]); d = np.maximum(np.abs(u) * 1.9, np.abs(v) * .62 * 128 / h) + .35 * np.abs(u + v * .3)
        k = d < best; sec = np.where(k, best, np.minimum(sec, d)); idx[k] = i; best = np.minimum(best, d)
    val = r.uniform(-1, 1, n)[idx]; e = np.exp(-(sec - best) / 1.6); t = y / h; g = ramp(np.clip(.06 + .80 * t + .11 * val + .10 * fbm(h, w, 60, seed + 1, 3), 0, 1), cols); g = brush(g, [(44, 9, 40), (22, 5, 60)], seed + 2, True, 1.4, .03, .2)
    ray = np.clip(fftn(h, w, 220, 9, seed + 3), 0, 1.4) * sm(1.0, .25, np.abs(t - .55) * 1.6); g = mix(g, hexc(tip), np.clip(e * .42 + ray * .20 + sm(.16, .0, t) * .45, 0, .85)); s = Sign(w, h, 2)
    for _ in range(46): a, b, q = r.uniform(0, w), r.uniform(4, h - 4), r.uniform(1.0, 2.6); s.poly([(a - q * 2.2, b), (a, b - q * .5), (a + q * 2.2, b), (a, b + q * .5)]); s.poly([(a, b - q * 2.2), (a + q * .5, b), (a, b + q * 2.2), (a - q * .5, b)])
    return mix(g, hexc('#ffffff'), np.clip(s.get(.5), 0, 1) * .8)
@paint
def p_gemv(h, w): return gems(h, w, 81, ('#f3dcff', '#c79bff', '#9a66f2', '#7547dd', '#6a5ae6', '#5a86ee'), '#fff0ff')
@paint
def p_gemt(h, w): return gems(h, w, 84, ('#e2fff2', '#92f2dc', '#46d6cb', '#1fb0ba', '#2590b8', '#4c84d6'), '#f2fffb')
@paint
def p_gemw(h, w): return gems(h, w, 87, ('#ffffff', '#f6f4ff', '#dfe0f2', '#c6cbe6', '#cfc4e6', '#e8dcf4'), '#ffffff')
def capof(h, w, seed, cols, spot):
    y, x = xy(h, w); t = y / h; g = ramp(.03 + .94 * t + .07 * fbm(h, w, 40, seed, 3), cols); g = brush(g, [(30, 10, 50), (16, 6, 70)], seed, True, 1.57, .035, .3); s, k = Sign(w, h, 2), Sign(w, h, 2); r = np.random.default_rng(seed)
    for i in range(64): a, b, q = (i + r.uniform(.1, .9)) * w / 64, h * r.uniform(.14, .84), r.uniform(3.5, 9.5); s.poly([(a + q * 1.9 * math.cos(z) * r.uniform(.9, 1.1), b + q * .8 * math.sin(z)) for z in np.linspace(0, 6.28, 14)[:-1]])
    m = s.get(.7); g = mix(g, g * .72, np.clip(np.roll(m, 2, 0) - m, 0, 1) * .8); return mix(g, hexc(spot), m * .88)
@paint
def p_capb(h, w): return capof(h, w, 91, ('#6f55c0', '#6a5fd2', '#5a78e4', '#4c9cf0', '#6cc9fa', '#b5f4ff'), '#c9f7ff')
@paint
def p_capo(h, w): return capof(h, w, 94, ('#a5521f', '#bb6426', '#d47f30', '#e79a43', '#f7bd66', '#ffe2a0'), '#ffe9bd')
@paint
def p_gills(h, w):
    y, x = xy(h, w); n = 128; r = np.random.default_rng(97); k = r.uniform(.8, 1.1, n)[(x * n / w).astype(int) % n]; l = .5 + .5 * np.cos(x * n / w * 2 * math.pi); g = (.70 + .30 * l ** .8) * k; t = y / h
    return np.clip(g[..., None] * mix(hexc('#ffffff'), hexc('#d3e6f2'), t) * (1.04 - .10 * t)[..., None], 0, 1)
@paint
def p_stem(h, w): y, x = xy(h, w); l = fftn(h, w, 90, 5, 99) * .5; g = ramp(.62 - .30 * y / h + .26 * l, ('#a99fb4', '#c5bccb', '#ded7dc', '#f3eee9')); return brush(g, [(26, 5, 80)], 99, True, 1.57, .025, .1)
@paint
def p_glaze(h, w):
    v = fbm(h, w, 60, 101, 3, 2); g = ramp(.66 + .22 * v, ('#a8a6aa', '#cfccca', '#ece8e0', '#fffdf6')); g = brush(g, [(70, 12, 30), (34, 7, 40)], 101, True, 0.0, .025, .12); c = cracks(h, w, 26, 90, 103, .8); g = mix(g, g * .74, c * .55); l = sm(.55, .9, fftn(h, w, 7, 260, 104)); return mix(g, hexc('#ffffff'), l * .55)
# ---- leaves and pictures: with a see-through ground (4 channels)
def blue(a): a[..., 2] = np.minimum(1, a[..., 2] * 1.8); return a                 # more blue than a leaf has; leaves() in isles.py takes it away again: so a crown can be teal too
def leafy(n, seed, count, size, cols, spread=.80, droop=0., thin=.42):
    """a tuft of leaves, dark behind, light on top: painted from the back to the front"""
    r = np.random.default_rng(seed); s = 4; im = Image.new('RGBA', (n * s, n * s), (0, 0, 0, 0)); d = ImageDraw.Draw(im); L = []
    for i in range(count): a = r.uniform(0, 6.283); q = math.sqrt(r.uniform(0, 1)) * spread; L.append((q * math.cos(a), q * math.sin(a) * .92, i / count))
    for x, y, z in L:
        a = math.atan2(y + .22 + droop, x) + r.normal(0, .55); l = size * r.uniform(.72, 1.18); e = thin * r.uniform(.85, 1.15); lit = np.clip(.44 * z + .30 * (-y) + .16 * (-x) + .28 + r.normal(0, .07), 0, 1); c = ramp(np.array([[lit]]), cols)[0, 0]; ca, sa = math.cos(a), math.sin(a)
        M = lambda u, v: ((x * .80 + (u * ca - v * sa) * l) * .5 * n * s + n * s / 2, (y * .80 + (u * sa + v * ca) * l) * .5 * n * s + n * s / 2); T = np.linspace(0, 1, 9); wd = lambda t: e * math.sin(math.pi * t ** .82) * (1 - .25 * t) * .62
        top, bot = [M(t - .4, -wd(t)) for t in T], [M(t - .4, wd(t)) for t in T]; mid = [M(t - .4, .02 * math.sin(3 * t)) for t in T]; rgb = lambda k: tuple(int(v * 255) for v in np.clip(c * k, 0, 1)) + (255,)
        d.polygon([(p[0] + 1.5, p[1] + 4) for p in top + bot[::-1]], fill=tuple(int(v * 150) for v in c) + (255,)); hi = ca * -.3 + 1; d.polygon(top + mid[::-1], fill=rgb(1.10 if sa * .2 + ca > 0 else .90)); d.polygon(mid + bot[::-1], fill=rgb(.90 if sa * .2 + ca > 0 else 1.10)); d.line(mid[1:-1], fill=rgb(1.24), width=3)
    return blue(np.asarray(im.resize((n, n), Image.BOX), float) / 255)
GREEN = ('#1c4a3c', '#2c6a45', '#46893f', '#6fa845', '#9cc653', '#c9df78')
@paint
def p_leafa(h, w): return leafy(h, 111, 74, .36, GREEN)
@paint
def p_leafb(h, w): return leafy(h, 112, 92, .30, GREEN, .82, 0, .50)
@paint
def p_leafc(h, w): return leafy(h, 113, 44, .40, GREEN, .74, .3)
@paint
def p_vine(h, w):
    s = 4; r = np.random.default_rng(114); im = Image.new('RGBA', (w * s, h * s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x0, L, k in ((.20, .74, .85), (.80, .82, .85), (.50, .97, 1.)):
        X = lambda t: (x0 + .045 * math.sin(t * 5 + x0 * 9)) * w * s; d.line([(X(t), t * h * s) for t in np.linspace(0, L, 24)], fill=(72, 92, 54, 255), width=7); n = int(20 * L)
        for i in range(n):
            t = (i + .5) / n * L
            for q in (-1, 1):
                l = 27 * s * (1 - .45 * t) * r.uniform(.85, 1.1); a = math.pi / 2 - q * r.uniform(.5, .9); c = ramp(np.array([[np.clip(.75 - .5 * t + r.normal(0, .1), 0, 1)]]), GREEN)[0, 0] * k; e = [(X(t) + (u * math.cos(a) - v * math.sin(a)) * l, t * h * s + (u * math.sin(a) + v * math.cos(a)) * l) for u, v in ((0, 0), (.35, -.22), (.7, -.18), (1, 0), (.7, .18), (.35, .22))]
                d.polygon(e, fill=tuple(int(v * 235) for v in c) + (255,)); d.polygon(e[:4], fill=tuple(int(v * 255) for v in np.clip(c * 1.12, 0, 1)) + (255,))
    return blue(np.asarray(im.resize((w, h), Image.BOX), float) / 255)
@paint
def p_moon(h, w):
    q, a = polar(h); v = fbm(h, w, 60, 121, 4); g = ramp(.70 + .24 * v, ('#c9b98e', '#e2d3a8', '#f4e8c4', '#fffbe8')); sea = sm(.10, .42, fbm(h, w, 74, 124, 4) - .15 * q); g = mix(g, g * hexc('#c3b8a6') * 1.08, sea * .75); g = brush(g, [(18, 8, 90), (9, 4, 120)], 122, True, None, .02); r = np.random.default_rng(125); b = np.zeros((h, w)); y, x = xy(h, w)
    for _ in range(13): u, t, s = r.uniform(.12, .88) * w, r.uniform(.12, .88) * h, r.uniform(4, 13); d = np.hypot(x - u, y - t) / s; b += np.exp(-((d - 1) / .28) ** 2) * .26 - sm(1.0, .7, d) * .26
    return np.clip(g * (1 + .22 * b[..., None]), 0, 1)
@paint
def p_ember(h, w):
    y, x = xy(h, w); r = np.random.default_rng(131); u, v = x / w - .5, y / h; g = ramp(np.clip(.12 + 1.0 * np.exp(-((u / .34) ** 2 + ((v - .72) / .34) ** 2)) + .10 * fbm(h, w, 34, 132, 4), 0, 1), ('#5a1712', '#a62c12', '#e2571a', '#ff962e', '#ffd05e', '#fff3b8')); im = Image.fromarray((g * 255).astype('uint8')); d = ImageDraw.Draw(im)
    for i in range(7):                                                        # logs that glow at their ends, on a bed of coals
        cx, cy, a, L, t = w * r.uniform(.25, .75), h * r.uniform(.66, .84), r.uniform(-.5, .5), w * r.uniform(.24, .36), r.uniform(9, 14); dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2; d.line([(cx - dx, cy - dy), (cx + dx, cy + dy)], fill='#5b2114', width=int(t)); d.line([(cx - dx, cy - dy - t * .32), (cx + dx, cy + dy - t * .32)], fill='#ff8a2c', width=2); [d.ellipse([cx + q * dx - t / 2, cy + q * dy - t / 2, cx + q * dx + t / 2, cy + q * dy + t / 2], fill='#ffb648') for q in (-1, 1)]
    for i in range(80): a, b, q = r.uniform(.06, .94) * w, h * r.uniform(.82, .99), r.uniform(3, 9); d.ellipse([a - q, b - q * .7, a + q, b + q * .7], fill=['#7a2414', '#c9421a', '#ff7a26', '#ffb347', '#ffd977'][r.integers(0, 5)])
    return brush(np.asarray(im, float) / 255, [(14, 5, 60)], 133, False, 1.57, .03, .4)
@paint
def p_ink(h, w):
    q, a = polar(h); v = fbm(h, w, 60, 141, 4); g = ramp(np.clip(.12 + .22 * v + .30 * sm(.55, 1.0, q), 0, 1), ('#0b0d1c', '#151a34', '#27305a', '#4a5a90')); y, x = xy(h, w); d = np.hypot((x / w - .40) / 1.0, (y / h - .40) / .86); g = mix(g, hexc('#e9ecff'), sm(.150, .135, d) * .85)
    for k, t in ((.50, .012), (.72, .012), (.90, .016)): g = mix(g, hexc('#93a4dc'), np.exp(-((q - k + .012 * np.sin(a * 3 + k * 9)) / t) ** 2) * .5)
    return np.clip(g, 0, 1)
@paint
def p_koi(h, w):                                                              # one fish from above: nose left; the back in the middle of the picture
    y, x = xy(h, w); u, v = x / w, y / h; g = ramp(.8 + .14 * fbm(h, w, 40, 151, 3), ('#e8ddd2', '#fbf3e8', '#fffdf6')); p = sm(.12, .30, fbm(h, w, 62, 157, 3) + .35 - .9 * np.abs(v - .5)); g = mix(g, ramp(.5 + .3 * fbm(h, w, 24, 153, 3), ('#d9481f', '#ef6a2c', '#ff9446')), p); s = np.abs(((x / 11 + (np.floor(y / 9) % 2) * .5) % 1) - .5) * 2; f = (y / 9) % 1
    return np.clip(g * (1 - .10 * sm(.25, .0, np.abs(np.hypot(s * .8, f) - .75)))[..., None], 0, 1)
@paint
def p_pool(h, w):
    q, a = polar(h); a1, b1 = fftn(h, w, 26, 26, 161), fftn(h, w, 24, 24, 162); net = np.exp(-(np.abs(a1 - b1) / .16) ** 1.3); g = ramp(np.clip(.95 - .75 * sm(.15, 1.0, q) + .10 * fbm(h, w, 60, 163, 3), 0, 1), ('#b8efe0', '#7fdccf', '#48bfc0', '#2a9cb0', '#1f7f9e')); g = brush(g, [(30, 9, 50), (16, 5, 60)], 164, True, 0.0, .025, .3); return mix(g, hexc('#e9fff6'), net * .40 + sm(.90, .985, q) * .55)
@paint
def p_kite(h, w):                                                             # wings of a cloud swallow: our own drawing, left and right the same
    g = flat(h, w, 171, ('#efe2c8', '#faf1dc', '#fffaf0'), 80, 1.0); s = {k: Sign(w, h, 4) for k in 'rtgk'}; M = lambda x, y: ((.5 + x) * w, y * h)
    for q in (-1, 1):
        for i in range(7): t = i / 6; s['r' if i % 2 == 0 else 't'].poly([M(q * (.10 + .33 * t), .30 - .06 * t), M(q * (.155 + .33 * t), .29 - .06 * t), M(q * (.13 + .355 * t), .62 - .20 * t + .02 * (i % 2)), M(q * (.085 + .33 * t), .60 - .18 * t)])
        s['g'].line([M(q * x, y) for x, y in bez((.06, .30), (.2, .17), (.36, .16), (.49, .24))], 10, taper=True); s['k'].poly([M(q * .02, .70), M(q * .20, .97), M(q * .10, .98), M(q * .04, .86)]); s['g'].disc(*M(q * .055, .26), 13); s['k'].disc(*M(q * .055, .26), 6)
    s['r'].poly([M(-.07, .36), M(.07, .36), M(.05, .70), M(-.05, .70)]); leaf(s['g'], s['k'], w * .5, h * .50, 38)
    for k, c in (('r', '#d9503a'), ('t', '#2f9d95'), ('g', '#eab04a'), ('k', '#35405c')): g = mix(g, brush(ramp(.5 + .3 * fbm(h, w, 40, 172, 3), (hexc(c) * .86, hexc(c), np.clip(hexc(c) * 1.14, 0, 1))), [(26, 7, 50)], 173, True, 1.2, .03, .3), s[k].get(.6) * .96)
    return g
@paint
def p_slate(h, w):
    g = flat(h, w, 181, ('#33414c', '#3f505b', '#4c606a'), 90, 1.5); s = Sign(w, h); c = Sign(w, h); y, x = xy(h, w)   # signs, no words: a cloud, a leaf, a paw, small steps, notes
    cloud(s, c, w * .28, h * .30, 40, 1, .8); leaf(s, c, w * .72, h * .26, 40, .2); [s.disc(w * .24 + a, h * .66 + b, q) for a, b, q in ((0, 8, 15), (-20, -12, 7), (-7, -22, 7), (8, -22, 7), (21, -12, 7))]
    for i in range(5): t = i / 4; s.disc(w * (.44 + .34 * t), h * (.72 - .07 * math.sin(t * 5)), 5.5)
    s.line(spiral(w * .84, h * .68, 26, 0, 1.4), 5.5, taper=True); m = np.clip(s.get(.8) - .8 * c.get(.7), 0, 1) * (.72 + .3 * fbm(h, w, 7, 183, 2)); g = mix(g, hexc('#f4ecd2'), np.clip(m, 0, 1) * .92); return mix(g, g * .72, sm(12, 0, np.minimum(np.minimum(x, w - x), np.minimum(y, h - y))) * .8)
@paint
def p_rings(h, w):
    q, a = polar(h); q = q * (1 + .05 * np.sin(a * 3 + 1) + .02 * fbm(h, w, 40, 191, 2)); l = .5 + .5 * np.sin(q * 46 + 1.6 * fbm(h, w, 60, 192, 2)); g = ramp(np.clip(.42 + .34 * l - .16 * q, 0, 1), ('#8a5e3c', '#b98a58', '#d6ac74', '#ecca94')); g = brush(g, [(14, 4, 80)], 193, False, lambda yy, xx: a[yy, xx] + 1.57, .03, .1)
    c = np.zeros((h, w))
    for t in (.4, 2.1, 3.9, 5.2): c = np.maximum(c, np.exp(-(((a - t + math.pi) % 6.2832 - math.pi) * q / .020) ** 2) * sm(.1, .4, q) * sm(1.0, .7, q))
    return mix(mix(g, g * .5, c * .8), hexc('#5a3b2a'), sm(.90, .97, q))
@paint
def p_flame(h, w): y, x = xy(h, w); t = y / h; g = ramp(np.clip(.02 + 1.02 * t + .12 * fbm(h, w, 30, 201, 3), 0, 1), ('#f0581c', '#ff7a24', '#ffa038', '#ffc75a', '#fff0a8', '#fffbe0')); return brush(g, [(34, 8, 60)], 202, True, 1.57, .03, .25)
@paint
def p_wheel(h, w):                                                            # paper of the pinwheels, white with a thin pattern: the model gives it colour
    y, x = xy(h, w); g = flat(h, w, 211, ('#f1e9dc', '#fbf6ea', '#ffffff'), 60, 1.0); s = Sign(w, h); [s.disc((i + .5 + .5 * (j % 2)) * w / 6, (j + .5) * h / 6, 5) for i in range(-1, 7) for j in range(6)]; return mix(g, g * hexc('#e2cdb4'), s.get(.6) * .7)

GAIN = dict(brick=1.05, clay=1.02, bark=1.06, moss=1.0)
def sheet(names=None):
    """colours stay under the ones that do not see through, so small copies of the picture get no dark edge"""
    im = np.zeros((H2, W, 4)); im[..., 3] = 1; im[..., :3] = .6
    for n, (x, y, w, h) in PX.items():
        if names and n not in names: continue
        g = np.clip(P[n](h, w), 0, 1); a = g[..., 3:] if g.shape[2] == 4 else np.ones((h, w, 1)); g = g[..., :3]
        if g.shape and a.min() < 1:
            k = a[..., 0]; c = g * a; c, s = c.copy(), k.copy()
            for r in (2, 5, 12, 40): c2, s2 = blur(g * a, r), blur(k, r); f = s2 > .02; q = (s < .05) & f; c[q] = c2[q] / s2[q][:, None]; s[q] = 1
            g = np.where(a > .5, g / np.maximum(1e-3, 1), c)
        else: g = np.clip(g * GAIN.get(n, 1), 0, 1)
        im[y:y + h, x:x + w] = np.concatenate([g, a], 2)
    return im
if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:]; os.makedirs(out, exist_ok=True); s = (np.clip(sheet(names), 0, 1) * 255).round().astype('uint8')
    if names:
        for n in names: x, y, w, h = PX[n]; Image.fromarray(s[y:y + h, x:x + w]).save(os.path.join(out, n + '.png'))
    else: f = os.path.join(out, 'isles.webp'); Image.fromarray(s).save(f, quality=86, method=6, exact=True, alpha_quality=90); print('isles.webp', os.path.getsize(f))
