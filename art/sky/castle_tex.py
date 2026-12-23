"""THE SKY CASTLE - its painted sheet (web/sky/assets/castle.webp and castle_s.webp): pale honey stone, rock, blue and red roofs, cloth, books, glass.
Painted with the tools of garden_tex.py; everything of the castle comes from this one sheet. Rows go on for ever along U.
    python castle_tex.py <out folder> [name ...]     (names: paint only these, for a quick look)
"""
import sys, os, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_tex import W, H, fftn, fbm, blur, ramp, brush, cracks, carve, Sign, spiral, bez, cloud, stone, scars, moss as grow, flat, xy, polar, tilex, hexc, sm, mix, grain
H2 = 2560
# name: height, metres along U, material
ROWS = [('stone', 384, 10.24, 'stone'), ('rock', 256, 10.24, 'stone'), ('blue', 144, 10.24, 'roof'), ('red', 144, 10.24, 'roof'), ('plaster', 128, 10.24, 'stone'), ('wood', 160, 5.12, 'wood'), ('cloth', 64, 5.12, 'cloth'),
        ('gold', 40, 5.12, 'metal'), ('iron', 40, 5.12, 'metal'), ('rope', 32, 1.6, 'wood'), ('slab', 256, 10.24, 'stone'), ('books', 128, 5.12, 'wood'), ('rug', 128, 5.12, 'cloth'), ('grass', 80, 10.24, 'stone'), ('trim', 64, 5.12, 'stone')]
CELLS = [('glass', 0, 0, 256, 512, 'glow'), ('pane', 256, 0, 192, 288, 'glow'), ('bannerb', 448, 0, 256, 512, 'cloth'), ('bannerr', 704, 0, 256, 512, 'cloth'), ('rose', 960, 0, 384, 384, 'glow'), ('shield', 1344, 0, 256, 256, 'metal'), ('flame', 1600, 0, 128, 256, 'glow'),
         ('sky', 1728, 0, 320, 384, 'cloth'), ('dish', 256, 288, 192, 192, 'stone'), ('timber', 1344, 256, 384, 256, 'stone')]
PX, _y = {}, 0
for _n, _h, _m, _k in ROWS: PX[_n] = (0, _y, W, _h); _y += _h
Y0 = _y; assert Y0 + 512 <= H2, Y0
for _n, _x, _yy, _w, _h, _k in CELLS: PX[_n] = (_x, Y0 + _yy, _w, _h)
def lend(REG, KIND, UNITS):
    q = H / H2
    for n, h, m, k in ROWS: x, y, w, h = PX[n]; REG[n] = (x, y * q, w, h * q, m, m * h / W); KIND[n] = k
    for n, x, y, w, h, k in CELLS: x, y, w, h = PX[n]; REG[n] = (x, y * q, w, h * q, 1.0, 1.0); KIND[n] = k
    UNITS.update(rug=8, trim=16)
P = {}
def paint(f): P[f.__name__[2:]] = f; return f

@paint
def p_stone(h, w): # big blocks in five courses, honey and rose and a little blue, light at the edges
    r = np.random.default_rng(5); n, m = 5, 13; y, x = xy(h, w); y2 = y + fbm(h, w, 60, 6, 3) * 2; x2 = x + fbm(h, w, 60, 9, 3) * 2.4; ch, bw = h / n, w / m; c = np.floor(y2 / ch).astype(int); fy = y2 - c * ch; c %= n
    off = np.array([0, .52, .12, .6, .3])[c] * bw; cut = r.uniform(-.16, .16, (n, m + 1)) * bw; cut[:, m] = cut[:, 0]; u = (x2 - off) % w; b = np.clip((u / bw).astype(int), 0, m - 1); fx = u - b * bw
    left = fx < cut[c, b]; right = fx > bw + cut[c, b + 1]; b2 = (b - left + right) % m; l0 = np.where(left, u - ((b - 1) * bw + cut[c, (b - 1) % m]), np.where(right, u - ((b + 1) * bw + cut[c, (b + 1) % (m + 1)]), u - (b * bw + cut[c, b]))); r0 = np.where(left, b * bw + cut[c, b] - u, np.where(right, bw, (b + 1) * bw + cut[c, b + 1] - u))
    d = np.minimum(np.minimum(l0, r0), np.minimum(fy, ch - fy)); up = sm(1.2, 6.5, d + fbm(h, w, 12, 8, 2) * 1.2); T = [hexc(s) for s in ('#e9d5b0', '#f1e0bf', '#e0c8a6', '#f4e6ca', '#dcc3a8', '#e8d2b4', '#d9c9b8', '#f0d8b8')]; t = np.array(T)[r.integers(0, 8, (n, m))[c, b2]] * r.uniform(.94, 1.05, (n, m))[c, b2][..., None]
    v = fbm(h, w, 70, 13, 4, 1.6); t = t * (1 + .09 * v[..., None]); g = mix(hexc('#a8917f') * np.ones((h, w, 3)), t, up); g = brush(g, [(44, 14, 50), (20, 8, 80)], 14, True, lambda yy, xx: .3 * v[yy, xx]); g = mix(g, mix(hexc('#a8917f') * np.ones((h, w, 3)), t, up), .35)
    g = carve(g, up, dark='#7a5f5c', lite='#fff4d8', deep=.8); return np.clip(scars(g, 36, 5, 120, 26), 0, 1)
@paint
def p_rock(h, w):
    a, b = fftn(h, w, 26, 300, 52), fftn(h, w, 11, 170, 53); v = fbm(h, w, 90, 55, 4, 2.4); hh = sm(-.6, .8, .7 * a + .4 * b); g = ramp(.18 + .5 * hh + .16 * v, ('#6d5f78', '#8c7b8a', '#b09a98', '#cdb7a6', '#e4d1b8')); g = brush(g, [(90, 17, 40), (44, 11, 60), (20, 7, 60)], 56, True, .12, .04, .16)
    return scars(carve(g, hh, dark='#4d4058', lite='#fbe8cb', deep=.9), 57, 9, 160, 30)
def shingles(h, w, seed, cols):
    r = np.random.default_rng(seed); n, m = 4, 52; y, x = xy(h, w); ch, bw = h / n, w / m; c = np.floor(y / ch).astype(int); fy = (y - c * ch) / ch; off = np.array([0, .5, .1, .6])[c] * bw; b = np.floor((x - off) / bw).astype(int); fx = (x - off - b * bw) / bw; b %= m
    low = 1 - .30 * (2 * np.abs(fx - .5)) ** 2.4; on = fy < low; c2 = np.where(on, c, (c + 1) % n); b2 = np.where(on, b, (b + 1) % m); t = np.array([hexc(s) for s in cols])[r.integers(0, len(cols), (n, m))[c2, b2]] * r.uniform(.88, 1.12, (n, m))[c2, b2][..., None]
    e = np.minimum(np.abs(fx), 1 - np.abs(fx)) * bw; q = np.where(on, (low - fy) * ch, 9); up = np.clip(sm(0, 3, e) * .5 + .5, 0, 1) * np.where(on, 1, .55); g = t * (.80 + .34 * np.where(on, fy / low, .1))[..., None]; g = mix(g, hexc('#fff3d8'), np.clip(np.exp(-((q - 3) / 1.8) ** 2) * .38 * on, 0, 1)); g = g * (.62 + .38 * sm(0, 2.2, q * 1.0))[..., None]
    g = brush(g, [(12, 6, 120)], seed, True, 1.57, .04, .2); return np.clip(mix(g, g * up[..., None], .5) * (1 + .1 * fbm(h, w, 60, seed + 3, 3))[..., None], 0, 1)
@paint
def p_blue(h, w): return shingles(h, w, 61, ('#3f6fa8', '#4b80b8', '#39629a', '#5a92c4', '#446fae', '#5f86bd', '#3a5a92'))
@paint
def p_red(h, w): return shingles(h, w, 66, ('#b8493f', '#c85a48', '#a93f3f', '#d66e54', '#bd5347', '#c4635a', '#983a40'))
@paint
def p_plaster(h, w): return flat(h, w, 71, ('#e6d6bc', '#f2e6cf', '#fbf3e0'), 90, 1.6)
@paint
def p_wood(h, w):
    r = np.random.default_rng(81); y, x = xy(h, w); n = 4; c = np.floor(y / (h / n)).astype(int); fy = y - c * h / n; v = np.stack([fftn(h, w, 5, 420, 82 + i) for i in range(n)]); v = np.take_along_axis(v, c[None], 0)[0]; k = r.uniform(.9, 1.1, n)[c]; g = ramp(.5 + .32 * v, ('#6f4630', '#8d5d3d', '#a9744b', '#c28f5f')) * k[..., None]
    g = brush(g, [(110, 6, 50), (50, 4, 70)], 83, True, 0, .04, .03); up = sm(0, 5, np.minimum(fy, h / n - fy)); return carve(g, up * .9 + .1 * v, dark='#3a2422', lite='#f3cf9a', deep=.8)
@paint
def p_cloth(h, w): y, x = xy(h, w); g = flat(h, w, 91, ('#dcd6d2', '#f2eeea', '#ffffff'), 60, 3); return np.clip(g * (1 + .03 * np.sin(x * 1.05) * np.sin(y * 1.05))[..., None], 0, 1)
@paint
def p_gold(h, w): return flat(h, w, 95, ('#b8812f', '#e0ad48', '#f7d57a', '#fff0b4'), 40, 5, jit=.05)
@paint
def p_iron(h, w): return flat(h, w, 97, ('#4d5666', '#6b7688', '#95a1b2', '#c6d0dc'), 40, 5, jit=.05)
@paint
def p_rope(h, w): y, x = xy(h, w); s = .5 + .5 * np.sin((x * 16 / w + y / h) * 2 * math.pi); return ramp(.15 + .75 * s, ('#7d5a38', '#b08a58', '#e2c48c')) * (.75 + .25 * np.sin(np.pi * y / h))[..., None]
@paint
def p_slab(h, w): # floor: two rows of tiles, cream and blue-grey, worn
    r = np.random.default_rng(101); n, m = 2, 16; y, x = xy(h, w); c, b = np.floor(y / (h / n)).astype(int), np.floor(x / (w / m)).astype(int); fy, fx = y - c * h / n, x - b * w / m; d = np.minimum(np.minimum(fx, w / m - fx), np.minimum(fy, h / n - fy)); A, B = hexc('#efe0c4'), hexc('#a9b4c4'); t = np.where(((c + b) % 2)[..., None] > 0, A, B) * r.uniform(.93, 1.06, (n, m))[c, b][..., None]
    v = fbm(h, w, 80, 102, 4); t = t * (1 + .1 * v[..., None]); t = brush(t, [(40, 12, 40), (18, 7, 60)], 103); up = sm(.5, 5, d); return carve(mix(t * .6, t, up), up, dark='#6b5f6c', lite='#fff6e0', deep=.55)
@paint
def p_books(h, w):
    r = np.random.default_rng(111); g = np.ones((h, w, 3)) * hexc('#3a2630'); x = 0; cols = [hexc(s) for s in ('#a8433e', '#3f6b93', '#d2a24c', '#5d8a5c', '#7d4f86', '#c97a4a', '#2f8a8a', '#e6d6b4', '#8d3b52')]
    while x < w - 8:
        wd = int(r.uniform(13, 34)); hh = int(h * r.uniform(.62, .92)); c = cols[r.integers(0, 9)] * r.uniform(.8, 1.1); x1 = min(w - 2, x + wd); u = np.linspace(0, 1, x1 - x); lit = .62 + .55 * np.sin(np.pi * np.clip(u * .9 + .12, 0, 1)); g[h - hh - 6:h - 6, x:x1] = c * lit[None, :, None]
        for q in (.14, .8):
            if r.random() < .7: yy = h - 6 - int(hh * q); g[yy - 3:yy, x + 1:x1 - 1] = hexc('#f0cf7c') * .95
        x = x1 + 1 if r.random() > .07 else x1 + int(r.uniform(10, 26))
    g[h - 6:] = hexc('#8a5c3c'); g[:4] = hexc('#2b1a22'); return brush(g, [(9, 4, 120)], 112, True, 1.57, .03, .1)
@paint
def p_rug(h, w):
    y, x = xy(h, w); t = np.abs(y / h - .5) * 2; g = flat(h, w, 121, ('#e4e0de', '#f6f2ee', '#ffffff'), 60, 2) * .97; gold = hexc('#f2c761'); s = Sign(w, h, 2)
    def one(q): s.poly([(q - 46, h / 2), (q, h * .22), (q + 46, h / 2), (q, h * .78)]); s.disc(q + 128, h / 2, 9); s.line(spiral(q + 128, h / 2, 26, 0, 1.2), 4)
    tilex(w, 8, one); g = mix(g, gold, s.get(.6) * .75); s2 = Sign(w, h, 2); tilex(w, 8, lambda q: s2.poly([(q - 24, h / 2), (q, h * .34), (q + 24, h / 2), (q, h * .66)])); g = mix(g, g * .55, s2.get(.6) * .6); return mix(g, gold * (.9 + .1 * np.sin(x * .4))[..., None], (sm(.80, .84, t) * sm(.96, .93, t)) * .95)
@paint
def p_grass(h, w): v = fbm(h, w, 60, 131, 4, 1.4); g = ramp(.5 + .32 * v, ('#5c8a3e', '#7ba648', '#9cc258', '#c0d873')); return brush(g, [(20, 6, 130), (12, 4, 150)], 132, True, 1.4, .06, .5)
@paint
def p_trim(h, w): # a band of little arches
    g = stone(h, w, 141, ('#c9b294', '#e2cfae', '#f2e3c6'), 90); s = Sign(w, h, 2); n = 32; tilex(w, n, lambda q: (s.disc(q, h * .56, w / n * .30), s.poly([(q - w / n * .30, h * .56), (q + w / n * .30, h * .56), (q + w / n * .30, h), (q - w / n * .30, h)]))); up = 1 - s.get(1.0); y = xy(h, w)[0]; up = up * sm(0, 5, y); return carve(mix(g * .55, g, up), up, dark='#6a5160', lite='#fff4d8', deep=.9)
# ---- pictures
def lead(h, w, f, seed, cols):
    """stained glass: cells round points, dark lead between them"""
    r = np.random.default_rng(seed); y, x = xy(h, w); px, py, ci = f(r); d = np.sqrt((x[None] - px[:, None, None]) ** 2 + (y[None] - py[:, None, None]) ** 2); o = np.argsort(d, 0)[:2]; a = np.take_along_axis(d, o, 0); g = np.array([hexc(s) for s in cols])[ci[o[0]]]; g = g * (1.02 + .14 * fbm(h, w, 30, seed, 3))[..., None]; return mix(hexc('#3c3148') * np.ones((h, w, 3)), g, sm(1.5, 4.5, a[1] - a[0]))
GL = ('#ffd66e', '#ff9d6b', '#f3708a', '#7fc8f5', '#5b8fe8', '#9be0c4', '#fff1c2', '#b48cf0')
@paint
def p_glass(h, w): # a sun over a cloud sea
    def f(r): n = 120; X, Y = r.uniform(0, w, n), r.uniform(0, h, n); q = np.hypot(X - w / 2, Y - h * .34) / w; c = np.where(q < .2, 6, np.where(q < .33, 0, np.where(q < .47, 1, np.where(Y > h * .8, 5, np.where(Y > h * .62, 3, np.where(r.random(n) < .25, 7, 4)))))); return X, Y, c
    g = lead(h, w, f, 151, GL); y, x = xy(h, w); u = np.abs(x / w - .5) * 2; top = sm(0, .02, y / h - .22 * u ** 2.2); e = np.minimum(sm(.93, .88, u), sm(1, .97, y / h)) * top; e = e * (1 - .85 * np.exp(-((x - w / 2) / 3.2) ** 2)); return mix(hexc('#4a3b4e') * np.ones((h, w, 3)), g, e)
@paint
def p_rose(h, w):
    q, a = polar(h); k = 12; s = np.floor(a / (2 * math.pi) * k + .5 * (q > .55)).astype(int) % k; ring = (q > .28).astype(int) + (q > .55) + (q > .82); C = np.array([hexc(z) for z in GL]); g = C[np.where(ring == 0, 6, np.where(ring == 1, np.where(s % 2, 0, 2), np.where(ring == 2, np.where(s % 2, 4, 3), 7)))]
    fa = (a / (2 * math.pi) * k + .5 * (q > .55)) % 1; d = np.minimum(np.minimum(fa, 1 - fa) * q * 6.28 / k, np.min(np.abs(q[..., None] - np.array([.28, .55, .82])), -1)); return mix(hexc('#4a3b4e') * np.ones((h, w, 3)), g * (1 + .15 * fbm(h, w, 40, 161, 3))[..., None], sm(.008, .026, d) * sm(1.0, .97, q))
@paint
def p_pane(h, w):
    y, x = xy(h, w); g = ramp(.35 + .6 * y / h + .1 * fbm(h, w, 50, 171, 3), ('#ffb95e', '#ffd27f', '#ffe9ae', '#fff6d6')); d1, d2 = (x + y) % 38, (x - y) % 38; l = np.minimum(np.minimum(d1, 38 - d1), np.minimum(d2, 38 - d2)); return mix(g * .45, g, sm(.5, 2.6, l))
def banner(h, w, seed, base, dark):
    g = flat(h, w, seed, (dark, base, base), 90, .6, ((80, 14, 30), (40, 8, 60)), .03, 1.57, .1); gold = hexc('#f6cf6a'); s = Sign(w, h, 2); y, x = xy(h, w); u = np.abs(x / w - .5) * 2; g = mix(g, gold, sm(.80, .82, u) * sm(.92, .90, u)); g = mix(g, gold, (sm(.03, .035, y / h) * sm(.06, .055, y / h)))
    cx = w / 2; b, c = Sign(w, h, 2), Sign(w, h, 2); cloud(b, c, cx - 10, h * .56, 52, 1, .7); [s.poly([(cx + dx + (r0 if i % 2 else r0 * .42) * math.sin(i * math.pi / 5), h * dy - (r0 if i % 2 else r0 * .42) * math.cos(i * math.pi / 5)) for i in range(10)]) for dx, dy, r0 in ((0, .26, 40), (-44, .38, 18), (44, .38, 18))] # three stars over a cloud
    s.poly([(cx - 40, h * .74), (cx + 40, h * .74), (cx + 40, h * .77), (cx - 40, h * .77)]); g = mix(g, gold * (1 + .1 * fbm(h, w, 20, seed + 1, 2))[..., None], np.clip(np.maximum(s.get(.7), b.get(.7) - .85 * c.get(.6)), 0, 1)); fold = .5 + .5 * np.cos(x / w * 2 * math.pi * 2.5); return g * (.86 + .16 * fold)[..., None]
@paint
def p_bannerb(h, w): return banner(h, w, 181, '#4678b8', '#30578f')
@paint
def p_bannerr(h, w): return banner(h, w, 186, '#c04a48', '#8f3240')
@paint
def p_shield(h, w): q, a = polar(h); g = ramp(.4 + .5 * q, ('#dfe7ee', '#9fb0c4')); k = (np.floor(a / (math.pi / 2) + .5) % 2)[..., None]; g = np.where(k > 0, hexc('#4b7fc0'), hexc('#f2e6cc')) * (1.05 - .2 * q)[..., None]; g = mix(g, hexc('#f4cc66'), sm(.80, .84, q)); g = mix(g, hexc('#fff0b8'), sm(.22, .18, q)); return brush(g, [(16, 6, 90)], 191, False)
@paint
def p_flame(h, w): y, x = xy(h, w); u = (x / w - .5) * 2; v = 1 - y / h; q = np.abs(u) / np.maximum(.05, .85 * (1 - v) ** .7 * sm(0, .25, v + .1)); return mix(hexc('#ff8a3c') * np.ones((h, w, 3)), hexc('#fff3b0'), sm(1.0, .1, q + v * .5))
@paint
def p_sky(h, w): # painting for the walls: the flying turtle in the evening
    y, x = xy(h, w); g = ramp(y / h, ('#5a7fc0', '#9fb6dc', '#f3c9a8', '#ffe3b4')); b, c = Sign(w, h, 2), Sign(w, h, 2); [cloud(b, c, w * a, h * d, s, f, .8) for a, d, s, f in ((.25, .8, 34, 1), (.75, .88, 40, -1), (.6, .2, 22, 1))]; g = mix(g, hexc('#fff6ea'), np.clip(b.get(1) - .5 * c.get(1), 0, 1) * .85); t = Sign(w, h, 2); cx, cy = w * .5, h * .52; t.poly([(cx + 92 * math.cos(a), cy - 58 * max(0, math.sin(a)) + 12 * min(0, math.sin(a)) * -1) for a in np.linspace(0, 6.28, 40)]); t.disc(cx + 112, cy - 6, 20); t.poly([(cx + 40, cy), (cx + 90, cy + 44), (cx + 66, cy + 4)]); t.poly([(cx - 60, cy), (cx - 96, cy + 40), (cx - 30, cy + 4)]); g = mix(g, hexc('#4f7a62'), t.get(.8)); e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); return mix(hexc('#d8a648') * np.ones((h, w, 3)), brush(g, [(26, 9, 60), (12, 5, 80)], 201, False, .1), sm(15, 18, e))
@paint
def p_dish(h, w): q, a = polar(h); g = mix(hexc('#fff6e2') * np.ones((h, w, 3)), hexc('#5b8fc8'), sm(.66, .7, q) * sm(.88, .84, q)); g = mix(g, hexc('#c97844'), sm(.6, .5, q + .1 * np.sin(a * 5))); return g * (1 - .12 * sm(.5, .62, q) * sm(.7, .6, q))[..., None]
@paint
def p_timber(h, w): # a wall of the village: beams in plaster
    g = p_plaster(h, w) if False else flat(h, w, 211, ('#e9d9bf', '#f4e8d2', '#fdf5e4'), 70, 1.0); s = Sign(w, h, 2); T = 20; [s.line(l, T) for l in ([(0, 8), (w, 8)], [(0, h - 8), (w, h - 8)], [(8, 0), (8, h)], [(w - 8, 0), (w - 8, h)], [(w / 2, 0), (w / 2, h)], [(0, h * .5), (w, h * .5)], [(10, h - 10), (w / 2, h * .5)], [(w - 10, h - 10), (w / 2, h * .5)])]; m = s.get(.8); return carve(mix(g, hexc('#8a5a3e') * (1 + .16 * fftn(h, w, 5, 60, 213))[..., None], m), m, dark='#4a2f2c', lite='#f5d3a2', deep=.6)

def sheet(names=None):
    im = np.ones((H2, W, 3)) * .6
    for n, (x, y, w, h) in PX.items():
        if not names or n in names: im[y:y + h, x:x + w] = np.clip(P[n](h, w)[..., :3], 0, 1)
    return im
if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:]; os.makedirs(out, exist_ok=True); s = (sheet(names) * 255).round().astype('uint8')
    if names:
        for n in names: x, y, w, h = PX[n]; Image.fromarray(s[y:y + h, x:x + w]).save(os.path.join(out, n + '.png'))
    else:
        im = Image.fromarray(s)
        for f, i, most in (('castle.webp', im, 300), ('castle_s.webp', im.resize((W // 2, H2 // 2), Image.LANCZOS), 130)):
            q = 84
            while True:
                i.save(os.path.join(out, f), quality=q, method=6); z = os.path.getsize(os.path.join(out, f))
                if z < most * 1000 or q < 40: print(f, z, 'quality', q); break
                q -= 6
