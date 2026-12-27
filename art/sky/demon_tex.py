"""THE DEMON CASTLE - its painted sheet (web/sky/assets/demon.webp and demon_s.webp): black basalt with worn light edges, carved bands, flags with embers in
their cracks, dark bronze, iron, bone, scorched oak, red cloth, windows with tracery, cooled lava, slates. Tools of garden_tex.py. Rows go on for ever along U.
One rule for the game: a texel shines by itself where red - blue > 0.6. Only embers, coals and windows are painted that way (see calm()).
    python demon_tex.py <out folder> [name ...]     (names: paint only these, for a quick look)     --js <file>: where every tile lies, for the floors
"""
import sys, os, math, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_tex import W, H, fftn, fbm, blur, ramp, brush, cracks, carve, Sign, spiral, bez, scars, flat, grain, xy, polar, tilex, hexc, sm, mix
H2 = 2560
# name: height, metres along U, material
ROWS = [('basalt', 384, 10.24, 'stone'), ('rock', 256, 10.24, 'stone'), ('frieze', 128, 5.12, 'stone'), ('flag', 256, 10.24, 'stone'), ('ember', 256, 10.24, 'stone'), ('bronze', 96, 5.12, 'metal'), ('iron', 64, 5.12, 'metal'), ('bone', 64, 5.12, 'stone'),
        ('oak', 96, 5.12, 'wood'), ('cloth', 48, 5.12, 'cloth'), ('plain', 96, 10.24, 'stone'), ('crust', 176, 10.24, 'stone'), ('slate', 144, 10.24, 'roof'), ('trim', 64, 5.12, 'stone')]
CELLS = [('lancet', 0, 0, 224, 432, 'glow'), ('rose', 224, 0, 432, 432, 'glow'), ('banner', 656, 0, 240, 432, 'cloth'), ('sigil', 896, 0, 432, 432, 'stone'), ('mask', 1328, 0, 240, 216, 'stone'), ('brick', 1328, 216, 240, 216, 'stone'), ('pale', 1568, 256, 96, 176, 'glow'), ('slit', 1568, 0, 96, 256, 'glow'), ('coals', 1664, 0, 192, 192, 'glow'), ('dark', 1856, 0, 192, 192, 'stone'), ('panel', 1664, 192, 240, 240, 'stone')]
PX, _y = {}, 0
for _n, _h, _m, _k in ROWS: PX[_n] = (0, _y, W, _h); _y += _h
Y0 = _y; assert Y0 + 432 <= H2, Y0
for _n, _x, _yy, _w, _h, _k in CELLS: PX[_n] = (_x, Y0 + _yy, _w, _h)
def lend(REG, KIND, UNITS):
    q = H / H2
    for n, h, m, k in ROWS: x, y, w, h = PX[n]; REG[n] = (x, y * q, w, h * q, m, m * h / W); KIND[n] = k
    for n, x, y, w, h, k in CELLS: x, y, w, h = PX[n]; REG[n] = (x, y * q, w, h * q, 1.0, 1.0); KIND[n] = k
    UNITS.update(frieze=8, trim=16)
P = {}
def paint(f): P[f.__name__[2:]] = f; return f
def calm(g, most=.5): # what may not shine stays under the line
    d = g[..., 0] - g[..., 2]; o = np.clip(d - most, 0, 1); g = g.copy(); g[..., 0] -= o * .7; g[..., 2] += o * .3; return g
EMB = ('#5a1408', '#c2330c', '#ff6a14', '#ffa62e', '#ffd166')
def coal(t): return ramp(t, EMB)
STONE = ('#3b3747', '#494455', '#575163', '#67606f', '#787080')

@paint
def p_basalt(h, w): # big black blocks in four courses, no two alike: light worn edges, soot, a warm one here and there
    r = np.random.default_rng(5); n, m = 4, 11; y, x = xy(h, w); y2 = y + fbm(h, w, 70, 6, 3) * 2.6; x2 = x + fbm(h, w, 70, 9, 3) * 3; ch, bw = h / n, w / m; c = np.floor(y2 / ch).astype(int); fy = y2 - c * ch; c %= n
    off = np.array([0, .55, .2, .7])[c] * bw; cut = r.uniform(-.24, .24, (n, m + 1)) * bw; cut[:, m] = cut[:, 0]; u = (x2 - off) % w; b = np.clip((u / bw).astype(int), 0, m - 1); fx = u - b * bw
    left = fx < cut[c, b]; right = fx > bw + cut[c, b + 1]; b2 = (b - left + right) % m; l0 = np.where(left, u - ((b - 1) * bw + cut[c, (b - 1) % m]), np.where(right, u - ((b + 1) * bw + cut[c, (b + 1) % (m + 1)]), u - (b * bw + cut[c, b]))); r0 = np.where(left, b * bw + cut[c, b] - u, np.where(right, bw, (b + 1) * bw + cut[c, b + 1] - u))
    d = np.minimum(np.minimum(l0, r0), np.minimum(fy, ch - fy)); up = sm(1.5, 8, d + fbm(h, w, 13, 8, 2) * 2.0); T = np.array([hexc(s) for s in ('#67646f', '#7f7a84', '#53505f', '#938b92', '#6d6470', '#87706c', '#5a5b6e', '#77656a')]); t = T[r.integers(0, 8, (n, m))[c, b2]] * r.uniform(.92, 1.08, (n, m))[c, b2][..., None]
    v = fbm(h, w, 80, 13, 4, 1.5); t = t * (1 + .15 * v[..., None]); t = mix(t, hexc('#7d6a66'), sm(.5, 1.2, fbm(h, w, 150, 17, 3)) * .5); j = hexc('#191722') * np.ones((h, w, 3)); g = mix(j, t, up); g = brush(g, [(50, 16, 45), (22, 9, 80)], 14, True, lambda yy, xx: .35 * v[yy, xx], .05); g = mix(g, mix(j, t, up), .3)
    g = carve(g, up, dark='#0d0b12', lite='#ddd2cf', deep=1.1); soot = np.clip(fftn(h, w, 160, 26, 19) - .1, 0, 1); g = g * (1 - .42 * soot[..., None]); return calm(np.clip(scars(g, 36, 7, 130, 34), 0, 1), .2)
def chips(h, w, seed, n, sx=1., sy=1.):
    """broken faces: every chip a flat plane with its own slope. Gives light (-1..1) and how far from its edge"""
    r = np.random.default_rng(seed); y, x = xy(h, w); x2, y2 = x + fbm(h, w, 40, seed + 1, 3) * 9, y + fbm(h, w, 40, seed + 2, 3) * 9; X, Y = r.uniform(0, w, n), r.uniform(0, h, n); I = np.zeros((2, h, w)) + 1e9; k = np.zeros((h, w), int)
    for i in range(n):
        dx, dy = (x2 - X[i] + w / 2) % w - w / 2, (y2 - Y[i] + h / 2) % h - h / 2; d = np.hypot(dx * sx, dy * sy); m = d < I[0]; I[1] = np.where(m, I[0], np.minimum(I[1], d)); I[0] = np.where(m, d, I[0]); k[m] = i
    g = r.normal(0, .5, (n, 2)); dx, dy = (x2 - X[k] + w / 2) % w - w / 2, (y2 - Y[k] + h / 2) % h - h / 2; return np.clip(r.uniform(-.75, .75, n)[k] + (g[k, 0] * dx + g[k, 1] * dy) / 40, -1.2, 1.2), I[1] - I[0]
@paint
def p_rock(h, w): # basalt that broke: big chipped faces, small ones in them, light on every upper edge
    a, e = chips(h, w, 52, 90, 1, .8); b, e2 = chips(h, w, 57, 420); v = fbm(h, w, 130, 55, 4); g = ramp(.50 + .20 * a + .09 * b + .12 * v, ('#35313b', '#4a4550', '#605963', '#7a7178', '#9d9290')); g = brush(g, [(44, 14, 40), (20, 7, 70)], 56, True, .5, .04, .8); hh = .55 * sm(0, 7, e) + .25 * sm(0, 4, e2) + .10 * a
    return calm(scars(carve(g, np.clip(hh + .15, 0, 1), dark='#15111b', lite='#cfc4c8', deep=.8), 57, 6, 150, 20), .2)
@paint
def p_plain(h, w): # one stone without joints, for everything that is a single block: hewn, worn
    a, e = chips(h, w, 71, 60, .5, 1); v = fbm(h, w, 90, 72, 4, 2); g = ramp(.52 + .10 * a + .20 * v, ('#4b4752', '#615b66', '#787079', '#978d90')); g = brush(g, [(50, 14, 45), (22, 7, 80)], 73, True, .1, .05, .5); return calm(scars(carve(g, .5 + .2 * a * sm(0, 6, e), dark='#2a2532', lite='#dcd0d2', deep=.6), 74, 5, 110, 40), .2)
@paint
def p_frieze(h, w): # a carved band: horned heads without a mouth between two flames
    g = flat(h, w, 141, ('#5f576b', '#776d80', '#91869a'), 80, 1.6); s, c = Sign(w, h), Sign(w, h); n = 8; u = w / n
    def one(q):
        s.poly([(q - 21, h * .40), (q + 21, h * .40), (q + 15, h * .72), (q, h * .86), (q - 15, h * .72)]); [s.line(bez((q + f * 17, h * .42), (q + f * 40, h * .40), (q + f * 52, h * .24), (q + f * 40, h * .13)), 13, taper=True) for f in (-1, 1)]; [c.line([(q + f * 5, h * .56), (q + f * 15, h * .50)], 6) for f in (-1, 1)]; c.line([(q, h * .60), (q, h * .76)], 4)
        e = q + u / 2; s.poly(bez((e - 30, h * .84), (e - 46, h * .5), (e - 6, h * .46), (e - 12, h * .14)) + bez((e - 12, h * .14), (e + 14, h * .36), (e + 46, h * .5), (e + 30, h * .84))); c.poly(bez((e - 13, h * .80), (e - 20, h * .62), (e, h * .56), (e - 2, h * .42)) + bez((e - 2, h * .42), (e + 12, h * .56), (e + 20, h * .66), (e + 13, h * .80)))
    tilex(w, n, one); y = xy(h, w)[0] / h; hh = np.clip(np.maximum(s.get(.9) - c.get(.8), np.maximum(sm(.075, .055, y), sm(.925, .945, y))), 0, 1); return calm(carve(mix(g * .62, g * 1.15, hh), hh, dark='#0e0b14', lite='#d2c6c8', deep=1.0), .2)
def flags(h, w, seed, n, m, cols, deep=.75): # floor: big slabs of uneven width
    r = np.random.default_rng(seed); y, x = xy(h, w); y2, x2 = y + fbm(h, w, 60, seed + 1, 3) * 1.8, x + fbm(h, w, 60, seed + 2, 3) * 1.8; ch = h / n; c = np.floor(y2 / ch).astype(int) % n; fy = y2 % ch; L = [np.cumsum(np.r_[0, (lambda q: q / q.sum() * w)(r.uniform(.7, 1.5, m))]) for _ in range(n)]; d = np.zeros((h, w)); k = np.zeros((h, w), int)
    for i in range(n): u = (x2 - i * 71) % w; j = np.clip(np.searchsorted(L[i], u.ravel(), 'right').reshape(h, w) - 1, 0, m - 1); a = np.array(L[i]); q = np.minimum(u - a[j], a[j + 1] - u); on = c == i; d[on] = q[on]; k[on] = (j + i * m)[on]
    d = np.minimum(d, np.minimum(fy, ch - fy)); t = np.array([hexc(s) for s in cols])[r.integers(0, len(cols), n * m)[k]] * r.uniform(.94, 1.07, n * m)[k][..., None]; v = fbm(h, w, 90, seed + 4, 4); t = t * (1 + .11 * v[..., None]); up = sm(.8, 6, d + fbm(h, w, 12, seed + 5, 2) * 1.2); g = brush(t, [(46, 15, 40), (20, 8, 70)], seed + 6, True, lambda yy, xx: 2 * v[yy, xx], .04); return carve(mix(g * .3, g, up), up, dark='#100d16', lite='#b9afb8', deep=deep), up, d
@paint
def p_flag(h, w): return calm(scars(flags(h, w, 101, 2, 9, ('#6d667a', '#787083', '#655f74', '#82788a'))[0], 107, 5, 130, 16), .2)
@paint
def p_ember(h, w): # the same flags, burst: coals in the cracks and warm light on the edges beside them
    g, up, d = flags(h, w, 101, 2, 9, ('#615a6d', '#6b6275', '#595266', '#73687a')); g = calm(g, .2); c = np.clip(cracks(h, w, 13, 330, 112, 5) * 1.1, 0, 1); j = (1 - sm(.8, 3, d)) * sm(.45, .8, fbm(h, w, 90, 113, 3)) * .8; m = np.clip(np.maximum(blur(c, .8) * 1.25, j), 0, 1); hot = .5 + .32 * fbm(h, w, 60, 114, 3)
    near = np.clip(blur(m, 9) * 2.3, 0, 1); g = mix(g, g * .5 + hexc('#8f3a1c') * .45, near * .62); g = mix(g, hexc('#17101a'), np.clip(blur(m, 1.8) * 1.6, 0, 1) * .8); return mix(g, coal(np.clip(.42 + .5 * hot * m, 0, 1)), sm(.45, .8, m))
@paint
def p_bronze(h, w):
    g = flat(h, w, 261, ('#3a2a2c', '#5e4238', '#87603f', '#ad824f', '#d2a86c'), 80, 2, ((50, 14, 40), (24, 6, 70)), .05); g = mix(g, flat(h, w, 265, ('#2c4a4c', '#477068', '#6d9484'), 26), sm(.45, .85, fbm(h, w, 60, 263, 4, 1.3)) * .55); y = xy(h, w)[0] / h; g = g * (1 - .18 * np.cos(y * 2 * math.pi))[..., None]; return calm(mix(g, hexc('#f0d49a'), np.clip(fftn(h, w, 5, 180, 267) - .75, 0, 1) * .8), .45)
@paint
def p_iron(h, w): g = flat(h, w, 97, ('#3b3846', '#575463', '#7a7684', '#aaa5b0'), 44, 5, jit=.06); return calm(mix(g, hexc('#6d4034'), sm(.55, .95, fbm(h, w, 40, 98, 4, 2)) * .5), .25)
@paint
def p_bone(h, w): g = flat(h, w, 195, ('#7b6a5f', '#a8967e', '#cbbb9c', '#e6dabb'), 60, 5, jit=.04, aj=.06); s = np.clip(fftn(h, w, 4, 240, 196) - .5, 0, 1); return calm(mix(g, hexc('#5a4640'), np.clip(s * 1.2, 0, .7)), .4)
@paint
def p_oak(h, w):
    r = np.random.default_rng(81); y, x = xy(h, w); n = 4; c = np.floor(y / (h / n)).astype(int); fy = y - c * h / n; g = grain(h, w, 82, ('#2b1e20', '#48332d', '#66493c', '#825d4a', '#9c725a'), 8) * r.uniform(.85, 1.12, n)[c][..., None]; up = sm(0, 5, np.minimum(fy, h / n - fy)); return calm(carve(g, up, dark='#0e090c', lite='#b28d74', deep=.8), .3)
@paint
def p_cloth(h, w): y, x = xy(h, w); g = flat(h, w, 91, ('#4a0f19', '#6f1822', '#8d2427', '#a5342f'), 70, 3); f = .5 + .5 * np.sin(x / w * 2 * math.pi * 24 + 1.2 * fbm(h, w, 200, 92, 2)); return calm(g * (.72 + .42 * f)[..., None] * (1 + .05 * np.sin(x * 1.1) * np.sin(y * 1.1))[..., None], .45)
@paint
def p_crust(h, w): # cooled lava: plates that drifted, wrinkled like rope, bright veins between
    r = np.random.default_rng(301); n = 46; y, x = xy(h, w); x2, y2 = x + fbm(h, w, 60, 302, 3) * 14, y + fbm(h, w, 60, 303, 3) * 14; X, Y = r.uniform(0, w, n), r.uniform(0, h, n); D = [np.hypot((x2 - a + w / 2) % w - w / 2, 1.5 * ((y2 - b + h / 2) % h - h / 2)) for a, b in zip(X, Y)]; D = np.sort(np.array(D), 0)[:2]; e = D[1] - D[0]
    g = ramp(.45 + .3 * fbm(h, w, 50, 304, 4), ('#211c26', '#332c37', '#473d47', '#5e5158')); rope = np.sin(D[0] * .42 + 2 * fbm(h, w, 60, 306, 2)); g = carve(g, .5 + .5 * rope * sm(4, 20, e), dark='#0b080e', lite='#a08d8e', deep=.8); g = calm(g, .2); hot = sm(11 + 7 * fbm(h, w, 300, 307, 2), 1.5, e + 3 * fbm(h, w, 40, 305, 3)); g = mix(g, g * .5 + hexc('#93391a') * .5, sm(30, 6, e) * .7); return mix(g, coal(np.clip(.35 + .65 * hot, 0, 1)), sm(.35, .6, hot))
@paint
def p_slate(h, w): # roof: broken slates in four rows, sharp points
    r = np.random.default_rng(61); n, m = 4, 44; y, x = xy(h, w); ch, bw = h / n, w / m; c = np.floor(y / ch).astype(int); fy = (y - c * ch) / ch; off = np.array([0, .5, .15, .65])[c] * bw; b = np.floor((x - off) / bw).astype(int); fx = (x - off - b * bw) / bw; b %= m; chip = r.uniform(.05, .34, (n, m)); low = 1 - chip[c, b] * np.abs(2 * fx - 1) ** 1.3 - .04; on = fy < low; c2, b2 = np.where(on, c, (c + 1) % n), np.where(on, b, (b + 1) % m)
    t = np.array([hexc(s) for s in ('#575172', '#686082', '#4b4869', '#776c8a', '#60516a', '#87646e')])[r.integers(0, 6, (n, m))[c2, b2]] * r.uniform(.86, 1.14, (n, m))[c2, b2][..., None]; e = np.minimum(fx, 1 - fx) * bw; q = np.where(on, (low - fy) * ch, 9); g = t * (.72 + .5 * np.where(on, fy, .0))[..., None]; g = mix(g, hexc('#b8abb8'), np.exp(-((q - 2.6) / 1.7) ** 2) * .55 * on); g = g * (.5 + .5 * sm(0, 2, q))[..., None] * (.55 + .45 * sm(0, 2.6, e))[..., None]; return calm(brush(g, [(12, 6, 90)], 62, True, 1.57, .05, .2), .2)
@paint
def p_trim(h, w): # a row of fangs under a rim
    g = flat(h, w, 142, ('#5f576b', '#7a7083', '#968b98'), 70, 2); s = Sign(w, h); n = 16; u = w / n; tilex(w, n, lambda q: (s.poly([(q - u * .47, h * .30), (q + u * .47, h * .30), (q + u * .10, h * .95), (q - u * .10, h * .95)]), s.poly([(q + u * .5 - 11, h * .30), (q + u * .5 + 11, h * .30), (q + u * .5, h * .62)]))); y = xy(h, w)[0] / h; hh = np.maximum(s.get(.8), sm(.27, .22, y)); return calm(carve(mix(g * .3, g * 1.1, hh), hh, dark='#0c0a11', lite='#d0c4c8', deep=1.0), .2)
# ---- pictures
def glass(h, w, m, seed): # burning light behind pieces of glass; m: 1 glass, 0 lead and stone
    r = np.random.default_rng(seed); y, x = xy(h, w); n = 90; X, Y = r.uniform(0, w, n), r.uniform(0, h, n); D = np.sqrt((x[None] - X[:, None, None]) ** 2 + (y[None] - Y[:, None, None]) ** 2); o = np.argsort(D, 0)[:2]; a = np.take_along_axis(D, o, 0); C = np.array([hexc(s) for s in ('#ff7a1e', '#ffb040', '#ff9a30', '#ff5a18', '#ffcf62', '#ff8a28')]); g = C[r.integers(0, 6, n)[o[0]]] * (.96 + .12 * fbm(h, w, 40, seed, 3))[..., None]; g[..., 2] = np.minimum(g[..., 2], .34); lead = sm(1.2, 2.8, a[1] - a[0]); g = mix(hexc('#4a1410') * np.ones((h, w, 3)), g, np.maximum(lead, .0)); return g, m
def frame(h, w, g, m, seed): # stone tracery laid over the light, carved
    s = flat(h, w, seed, ('#524b5e', '#665d70', '#7c7282'), 60, 1); hh = 1 - m; e = calm(carve(s, hh, dark='#0d0a12', lite='#c4b8bc', deep=1.0), .2); near = np.clip(blur(m, 6), 0, 1); e = mix(e, e * .6 + hexc('#a8461c') * .4, near * .55); return mix(e, g, sm(.4, .6, m))
@paint
def p_lancet(h, w): # a tall window: three lights under a pointed arch with a small rose
    s, y, x = Sign(w, h), *xy(h, w); cx = w / 2; T = 15
    def arch(x0, x1, y0, yt): m = (x0 + x1) / 2; return [(x0, y0)] + bez((x0, yt + (x1 - x0) * .95), (x0, yt + (x1 - x0) * .5), (m - (x1 - x0) * .2, yt + (x1 - x0) * .2), (m, yt)) + bez((m, yt), (m + (x1 - x0) * .2, yt + (x1 - x0) * .2), (x1, yt + (x1 - x0) * .5), (x1, yt + (x1 - x0) * .95)) + [(x1, y0)]
    lw = (w - 2 * T - 2 * 11) / 3; [s.poly(arch(T + i * (lw + 11), T + i * (lw + 11) + lw, h - 12, h * (.36 if i == 1 else .44))) for i in range(3)]; s.disc(cx, h * .235, 30); [s.disc(cx + 19 * math.cos(a), h * .235 + 19 * math.sin(a), 17) for a in np.arange(6) * math.pi / 3]; [s.poly([(cx + f * 46, h * .33), (cx + f * 82, h * .385), (cx + f * 60, h * .27)]) for f in (-1, 1)]; s.poly([(cx - 9, h * .125), (cx + 9, h * .125), (cx, h * .05)])
    [s.line([(T, h * q), (w - T, h * q)], 7, 0) for q in (.60, .79)]; m = s.get(.5); g, _ = glass(h, w, m, 151); g = g * (.86 + .2 * y / h)[..., None]; g[..., 2] = np.minimum(g[..., 2], .33); f = frame(h, w, g, m, 152); u = np.abs(x / w - .5) * 2; out = sm(0, .02, y / h - .42 * u ** 2.4 * .8); return mix(hexc('#2a2632') * np.ones((h, w, 3)), f, out)
@paint
def p_rose(h, w): # the great round window: a wheel of twelve flames round a burning eye
    s = Sign(w, h); c = w / 2; R = w / 2; at = lambda q, a: (c + R * q * math.sin(a), c - R * q * math.cos(a))
    for i in range(12):
        a = i * math.pi / 6; s.poly(bez(at(.30, a - .10), at(.44, a - .30), at(.62, a - .18), at(.70, a)) + bez(at(.70, a), at(.62, a + .18), at(.44, a + .30), at(.30, a + .10))); s.disc(*at(.81, a + math.pi / 12), R * .095); s.poly([at(.76, a - .055), at(.76, a + .055), at(.90, a + .05), at(.90, a - .05)])
    s.disc(c, c, R * .23); s.poly(bez(at(.17, 0), at(.06, -1.2), at(.06, -2), at(.17, math.pi)) + bez(at(.17, math.pi), at(.06, 2), at(.06, 1.2), at(.17, 0)), 0); m = s.get(.5); g, _ = glass(h, w, m, 161); q, a = polar(h); g = g * (1.08 - .2 * q)[..., None]; g[..., 2] = np.minimum(g[..., 2], .33); f = frame(h, w, g, m, 162); return mix(hexc('#2a2632') * np.ones((h, w, 3)), f, sm(1.0, .985, q))
@paint
def p_slit(h, w): s = Sign(w, h); s.poly([(16, h - 8), (16, h * .22), (w / 2, h * .04), (w - 16, h * .22), (w - 16, h - 8)]); [s.line([(0, h * q), (w, h * q)], 6, 0) for q in (.36, .58, .8)]; s.line([(w / 2, 0), (w / 2, h)], 7, 0); m = s.get(.5); g, _ = glass(h, w, m, 171); return frame(h, w, g, m, 172)
def cloak(h, w, seed, base, dark, ink):
    g = flat(h, w, seed, (dark, base, base), 90, .6, ((80, 14, 30), (40, 8, 60)), .04, 1.57, .1); y, x = xy(h, w); u = np.abs(x / w - .5) * 2; s, c = Sign(w, h), Sign(w, h); cx = w / 2; gold = hexc(ink)
    s.poly([(cx - 34, h * .36), (cx + 34, h * .36), (cx + 25, h * .55), (cx, h * .66), (cx - 25, h * .55)]); [s.line(bez((cx + f * 28, h * .37), (cx + f * 74, h * .36), (cx + f * 92, h * .24), (cx + f * 66, h * .15)), 20, taper=True) for f in (-1, 1)]; [c.line([(cx + f * 7, h * .455), (cx + f * 25, h * .425)], 8) for f in (-1, 1)]; c.line([(cx, h * .48), (cx, h * .60)], 5); [s.line([(cx + d, h * .72), (cx + d, h * (.86 if d == 0 else .82))], 9, taper=False) for d in (-24, 0, 24)]
    m = np.clip(s.get(.7) - c.get(.6), 0, 1); edge = np.maximum(sm(.84, .86, u) * sm(.95, .93, u), sm(.03, .035, y / h) * sm(.06, .055, y / h)); worn = 1 - .55 * sm(.2, .9, fbm(h, w, 26, seed + 2, 3)); g = mix(g, gold, np.clip(np.maximum(m, edge), 0, 1) * worn); fold = .5 + .5 * np.cos(x / w * 2 * math.pi * 2.5); g = g * (.74 + .32 * fold)[..., None]; g = mix(g, hexc('#140b10'), sm(.80, 1.02, y / h + .06 * fbm(h, w, 40, seed + 3, 3)) * .8); return calm(g, .5)
@paint
def p_banner(h, w): return cloak(h, w, 181, '#94262a', '#5d131d', '#d0a35c')
@paint
def p_mask(h, w): # the face nobody looked under: white, two slits, a crack that burns green
    y, x = xy(h, w); g = flat(h, w, 241, ('#a59c98', '#cfc6bc', '#ece4d6'), 70, 1); u, v = (x / w - .5) * 2, y / h; s = Sign(w, h); [s.poly([(w * (.5 + f * .09), h * .47), (w * (.5 + f * .33), h * .40), (w * (.5 + f * .30), h * .47), (w * (.5 + f * .12), h * .52)]) for f in (-1, 1)]; m = s.get(.7); g = g * (1.02 - .28 * np.abs(u) ** 2.5 - .12 * v)[..., None]; g = mix(g, hexc('#17131c'), m); c = Sign(w, h); c.line([(w * .66, 0), (w * .60, h * .14), (w * .69, h * .26), (w * .63, h * .38)], 4, taper=True); c.line([(w * .32, h * .55), (w * .30, h * .74), (w * .33, h * .88)], 3, taper=True); return calm(mix(g, hexc('#3b4a3e'), c.get(.6)), .3)
@paint
def p_brick(h, w): # burnt bricks of the kiln, round and round
    r = np.random.default_rng(251); n, m = 6, 4; y, x = xy(h, w); y2, x2 = y + fbm(h, w, 40, 252, 3) * 1.6, x + fbm(h, w, 40, 253, 3) * 1.6; c = np.floor(y2 / (h / n)).astype(int) % n; fy = y2 % (h / n); u = (x2 + (c % 2) * w / m / 2) % w; b = np.floor(u / (w / m)).astype(int) % m; fx = u % (w / m); d = np.minimum(np.minimum(fx, w / m - fx), np.minimum(fy, h / n - fy)); T = np.array([hexc(q) for q in ('#9a5140', '#b0624a', '#7f4238', '#c27a58', '#6a3a36', '#a85a42')]); t = T[r.integers(0, 6, (n, m))[c, b]] * (1 + .12 * fbm(h, w, 30, 254, 3))[..., None]; up = sm(1, 5, d); return calm(carve(mix(hexc('#2a1a1c') * np.ones((h, w, 3)), brush(t, [(18, 7, 80)], 255), up), up, dark='#1a0f12', lite='#f0c09a', deep=.8), .42)
@paint
def p_pale(h, w): # corpse light: green that shines by itself where green - red > 0.35
    y, x = xy(h, w); q = np.hypot((x / w - .5) * 2, (y / h - .5) * 2); return ramp(1 - q * .8, ('#2e9a62', '#5fe08e', '#93f7ad', '#97f9b2'))
@paint
def p_sigil(h, w): # the great sign in the floor of a court: dull bronze in dark stone, calm enough to fight on
    q, a = polar(h); g = flat(h, w, 191, ('#625b6e', '#6d6578', '#797082'), 100, 1); s = Sign(w, h); c = w / 2; R = w / 2; at = lambda k, t: (c + R * k * math.sin(t), c - R * k * math.cos(t)); ring = lambda k, d: s.line([at(k, t) for t in np.linspace(0, 6.2832, 120)], d); ring(.95, 9); ring(.70, 6); ring(.30, 6)
    for i in range(12): t = i * math.pi / 6; s.poly([at(.74, t - .06), at(.74, t + .06), at(.91, t + .02), at(.91, t - .02)]); s.line([at(.70, t), at(.33, t + math.pi / 6)], 4)
    [s.poly(bez(at(.26, t - .5), at(.40, t - .35), at(.5, t - .1), at(.66, t)) + bez(at(.66, t), at(.5, t + .1), at(.40, t + .35), at(.26, t + .5))) for t in np.arange(4) * math.pi / 2]; m = s.get(.8) * (1 - .5 * sm(.1, .8, fbm(h, w, 40, 193, 3))); g = carve(g, 1 - .6 * m, dark='#15111b', lite='#a99ea8', deep=.5); return calm(mix(g, hexc('#8a6848') * (1 + .15 * fbm(h, w, 20, 194, 2))[..., None], m * .62), .3)
@paint
def p_coals(h, w): r = np.random.default_rng(211); y, x = xy(h, w); n = 60; D = np.sqrt((x[None] - r.uniform(0, w, n)[:, None, None]) ** 2 + (y[None] - r.uniform(0, h, n)[:, None, None]) ** 2); D = np.sort(D, 0)[:2]; e = D[1] - D[0]; g = coal(np.clip(.98 - e / 24 + .1 * fbm(h, w, 20, 212, 2), .3, 1)); g[..., 2] = np.minimum(g[..., 2], .3); return mix(g, hexc('#2a1a1e'), sm(7, 15, e) * .9)
@paint
def p_dark(h, w): return calm(flat(h, w, 221, ('#15121b', '#1c1823', '#241f2b'), 60, 1), .2)
@paint
def p_panel(h, w): # a sunk panel with the mask of this house: two horns, two slits, no mouth
    g = flat(h, w, 231, ('#625a6c', '#766c7e', '#8b8090'), 70, 1); s, c = Sign(w, h), Sign(w, h); q = w / 2; s.poly([(q - 38, h * .36), (q + 38, h * .36), (q + 31, h * .66), (q, h * .86), (q - 31, h * .66)]); [s.line(bez((q + f * 30, h * .39), (q + f * 78, h * .38), (q + f * 92, h * .24), (q + f * 68, h * .12)), 24, taper=True) for f in (-1, 1)]; [c.poly([(q + f * 7, h * .54), (q + f * 29, h * .47), (q + f * 26, h * .54), (q + f * 9, h * .585)]) for f in (-1, 1)]; c.line([(q, h * .60), (q, h * .78)], 5); y, x = xy(h, w); e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); hh = np.maximum(np.clip(s.get(1) - c.get(.8), 0, 1), sm(17, 13, e)); return calm(carve(mix(g * .72, g * 1.12, hh), hh, dark='#0d0a13', lite='#d2c6c8', deep=1.05), .2)

def sheet(names=None):
    im = np.ones((H2, W, 3)) * .25
    for n, (x, y, w, h) in PX.items():
        if not names or n in names: im[y:y + h, x:x + w] = np.clip(P[n](h, w)[..., :3], 0, 1)
    return im
if __name__ == '__main__':
    A = sys.argv[1:]
    if '--js' in A:
        i = A.index('--js'); f = A[i + 1]; del A[i:i + 2]; M = {n: m for n, _, m, _ in ROWS}; T = {n: [round(v, 5) for v in (x / W, y / H2, (x + w) / W, (y + h) / H2)] + ([M[n], round(M[n] * h / W, 3)] if n in M else [1, 1]) for n, (x, y, w, h) in PX.items()}
        open(f, 'w').write('// Where every tile of assets/demon.webp lies: [u0, v0, u1, v1, metres along u, metres along v], v from the top. Rows (u 0..1) go on for ever along u.\n// Written by art/sky/demon_tex.py --js; a texel shines by itself where red - blue > 0.6.\nexport const TILES = {\n' + ''.join(f'  {n}: {json.dumps(v)},\n' for n, v in T.items()) + '};\n')
        if not A: sys.exit()
    out, names = A[0], A[1:]; os.makedirs(out, exist_ok=True); s = (sheet(names) * 255).round().astype('uint8')
    if names:
        for n in names: x, y, w, h = PX[n]; Image.fromarray(s[y:y + h, x:x + w]).save(os.path.join(out, n + '.png'))
    else:
        im = Image.fromarray(s)
        for f, i, most in (('demon.webp', im, 300), ('demon_s.webp', im.resize((W // 2, H2 // 2), Image.LANCZOS), 130)):
            q = 86
            while True:
                i.save(os.path.join(out, f), quality=q, method=6); z = os.path.getsize(os.path.join(out, f))
                if z < most * 1000 or q < 40: print(f, z, 'quality', q); break
                q -= 4
