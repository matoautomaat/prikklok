"""CHEN'S GARDEN - the painted sheet of the garden behind the restaurant (web/sky/assets/resto_garden.webp): planks, old oak,
split stone, terrace tiles, clipped hedge, woven chairs, bamboo canes, and single pictures: letters of light, leaves, koi.
Painted with the tools of garden_tex.py. The rows go on for ever along U. Everything here is painted, nothing is a photo.
    python resto_garden_tex.py [name ...]     (names: paint only these, for a quick look in /tmp-like folder $OUT)
"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_tex import fftn, fbm, blur, ramp, brush, cracks, grain, flat, xy, polar, sm, mix, hexc
W, H = 2048, 1536
# name: height in dots, metres along U
ROWS = [('plank', 224, 8.0), ('oak', 96, 6.0), ('wall', 160, 6.0), ('tile', 128, 9.6), ('hedge', 256, 12.0), ('weave', 64, 3.0), ('cane', 128, 4.1), ('soil', 96, 6.0)]
CELLS = [('letters', 0, 1152, 768, 192), ('bottles', 0, 1344, 512, 192), ('tv', 512, 1344, 256, 192), ('bamboo', 768, 1152, 192, 192), ('palm', 960, 1152, 192, 192), ('bloom', 1152, 1152, 192, 192), ('tuft', 1344, 1152, 192, 192),
         ('twig', 768, 1344, 192, 192), ('needle', 960, 1344, 192, 192), ('hosta', 1152, 1344, 192, 192), ('frond', 1344, 1344, 192, 192), ('plain', 1536, 1152, 128, 128), ('cloth', 1664, 1152, 192, 128), ('fur', 1536, 1280, 128, 128), ('net', 1664, 1280, 192, 128), ('panda', 1536, 1408, 128, 128), ('fridge', 1664, 1408, 192, 128), ('koi', 1856, 1152, 192, 384)]
REG, _y = {}, 0
for _n, _h, _m in ROWS: REG[_n] = (0, _y, W, _h, _m, _m * _h / W); _y += _h
for _n, _x, _yy, _w, _h in CELLS: REG[_n] = (_x, _yy, _w, _h, 1., 1.)
P = {}
def paint(f): P[f.__name__[2:]] = f; return f
def boards(h, w, n, cols, seed, gap='#3a2a22', lines=.8, knots=7):
    """n boards above each other, each with its own colour, joints here and there"""
    y, x = xy(h, w); r = np.random.default_rng(seed); g = grain(h, w, seed, cols, knots, lines); b = h / n; k = (y // b).astype(int); f = np.abs((y % b) / b - .5) * 2
    for i in range(n):
        m = k == i; g[m] *= r.uniform(.84, 1.1) * np.array([1 + r.normal(0, .02), 1, 1 + r.normal(0, .03)])
        for s in np.sort(r.uniform(0, w, 3)): q = m & (np.abs(x - s) < 1.6); g[q] = g[q] * .45                    # two boards end here
    g = mix(g, g * 1.18, sm(.70, .88, f) * sm(1, .93, f) * .7); return np.clip(mix(g, hexc(gap), sm(.925, .985, f)), 0, 1)
@paint
def p_plank(h, w): return boards(h, w, 4, ('#9c6f44', '#bd8d58', '#d3a770', '#e4bf8a', '#f2d6a6'), 21)
@paint
def p_oak(h, w):
    g = grain(h, w, 31, ('#6f665e', '#8f867b', '#aea596', '#c6bdac', '#dcd4c2'), 5, 1.0); c = np.zeros((h, w)); r = np.random.default_rng(32); im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for _ in range(38):                                                       # long drying cracks along the beam
        x0, yy, L = r.uniform(0, w), r.uniform(4, h - 4), r.uniform(60, 420); p = [(x0 + t * L, yy + 3 * math.sin(t * 5 + yy)) for t in np.linspace(0, 1, 12)]
        for o in (0, -w): d.line([(a + o, b) for a, b in p], fill=int(r.uniform(120, 255)), width=int(r.integers(1, 4)))
    c = np.asarray(im, float) / 255; g = mix(g, g * hexc('#6a5a50'), c * .8); return np.clip(mix(g, hexc('#fff4de'), np.roll(c, 2, 0) * (1 - c) * .22), 0, 1)
@paint
def p_wall(h, w):                                                             # long split stones, grey with green and rust in it
    r = np.random.default_rng(41); y, x = xy(h, w); g = flat(h, w, 42, ('#6d7269', '#868b80', '#9fa497', '#b9bbab'), 46, 1.6, ((34, 13, 46), (15, 6, 90)), .05); v = fbm(h, w, 40, 43, 4); e = np.zeros((h, w)); n = 3; b = h / n; t = np.ones((h, w, 3))
    for i in range(n):
        xs = [0.]
        while xs[-1] < w - 210: xs.append(xs[-1] + r.uniform(90, 200))
        xs = np.array(xs + [w]); j = np.searchsorted(xs, x[0], 'right') - 1; m = slice(int(i * b), int((i + 1) * b)); q = np.minimum(x[0] - xs[j], xs[j + 1] - x[0])[None]; f = np.minimum(y[m] - i * b, (i + 1) * b - y[m] - 1); e[m] = np.minimum(q, f) + 2.2 * v[m]
        c = r.uniform(.80, 1.14, len(xs))[:, None] * np.where(r.random(len(xs)) < .22, 1, 0)[:, None] * [1.08, 1.0, .88] + 0; o = c.sum(1) == 0; c[o] = r.uniform(.78, 1.14, o.sum())[:, None] * [.98, 1.0, .97]; t[m] = c[j][None]
    g = g * t; g = mix(g, hexc('#d6d6c6'), sm(.35, .9, v) * .35); k = np.gradient(blur(v, 2)); g = g * (1 + np.clip(-k[0] * 9, -.3, .3))[..., None]
    g = mix(g, g * 1.25, sm(9, 4, e) * sm(1.5, 4, e) * .8); return np.clip(mix(g, hexc('#33362f'), sm(3.6, 1.0, e)), 0, 1)
@paint
def p_tile(h, w):                                                             # slabs of 60 cm, cool grey, every one a little different
    y, x = xy(h, w); r = np.random.default_rng(51); g = flat(h, w, 52, ('#8d9296', '#a0a5a7', '#b0b4b4', '#c0c2bf'), 90, 1.0, ((50, 22, 26), (24, 10, 46)), .025); i = (x // 128).astype(int); g = g * (r.uniform(.88, 1.08, 16)[i])[..., None]
    v = fbm(h, w, 70, 53, 4); g = mix(g, hexc('#7f8a78'), sm(.45, 1.0, v) * .22); fx, fy = np.minimum(x % 128, 127 - x % 128), np.minimum(y, h - 1 - y); e = np.minimum(fx, fy); g = mix(g, g * 1.13, sm(9, 4, e) * .7); return np.clip(mix(g, hexc('#5d615f'), sm(2.6, .8, e)), 0, 1)
@paint
def p_hedge(h, w):                                                            # small clipped leaves, lit from above, dark in between
    r = np.random.default_rng(61); v = fbm(h, w, 70, 62, 4); g = ramp(.22 + .12 * v, ('#1d3a1c', '#2c5524', '#3f702c')); im = Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(im); n = 11500; dark = blur(v, 6)
    for k in range(n):
        u = k / n; x, y = r.uniform(0, w), r.uniform(0, h); a = r.uniform(0, 6.28); s = r.uniform(4.5, 9); l = np.clip(.12 + .62 * u + .20 * dark[int(y), int(x)] + r.normal(0, .10), 0, 1); c = ramp(np.array([[l]]), ('#2b5222', '#44782c', '#659b38', '#8dbb4a', '#b9d668'))[0, 0]; dx, dy = math.cos(a) * s, math.sin(a) * s
        for ox in (0, -w, w):
            if -12 < x + ox < w + 12:
                for oy in (0, -h, h):
                    if -12 < y + oy < h + 12: d.polygon([(x + ox - dx, y + oy - dy), (x + ox - dy * .45, y + oy + dx * .45), (x + ox + dx, y + oy + dy), (x + ox + dy * .45, y + oy - dx * .45)], fill=tuple(int(q * 255) for q in c))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.5)), float) / 255
@paint
def p_weave(h, w):                                                            # flat woven strands, over and under
    y, x = xy(h, w); a, b = x / 16, y / 16; i, j = np.floor(a).astype(int), np.floor(b).astype(int); o = (i + j) % 2; u = np.where(o, np.abs(b % 1 - .5), np.abs(a % 1 - .5)) * 2; t = np.where(o, a % 1, b % 1); g = ramp(np.clip(.8 - .55 * u ** 2 - .28 * np.abs(t - .5) * 2 + .08 * fftn(h, w, 30, 60, 71), 0, 1), ('#3d4043', '#77797b', '#a9aaa9', '#d2d1cc')); return np.clip(g, 0, 1)
@paint
def p_cane(h, w):                                                             # split bamboo side by side, upright
    y, x = xy(h, w); r = np.random.default_rng(81); n = 76; b = w / n; i = np.minimum((x // b).astype(int), n - 1); f = (x % b) / b * 2 - 1; g = ramp(np.clip(.74 - .5 * f ** 2 - .16 * f + .08 * fftn(h, w, 90, 6, 82), 0, 1), ('#5e4322', '#a57c42', '#d3ab66', '#ecd092', '#fae8b8')); g = g * (r.uniform(.78, 1.06, n)[:, None] * np.stack([np.ones(n), r.uniform(.94, 1.0, n), r.uniform(.82, 1.0, n)], 1))[i]
    for s in range(3): k = r.uniform(0, h, n)[i]; q = np.abs(y - k); g = mix(g, g * .55, sm(3, 1, q) * .8); g = mix(g, hexc('#fff3cf'), sm(6, 4, q) * sm(2, 3.4, q) * .4)
    return np.clip(mix(g, hexc('#2f2214'), sm(.86, 1.0, np.abs(f))), 0, 1)
@paint
def p_soil(h, w): g = flat(h, w, 91, ('#3f3026', '#4e3b2d', '#5f4935', '#765c43'), 14, 1.0, ((16, 7, 120), (8, 4, 160)), .10); return np.clip(mix(g, hexc('#5f7a38'), sm(.5, .9, fbm(h, w, 50, 92, 4)) * .5), 0, 1)
# ---------------------------------------------------------------- single pictures; a fourth channel = see-through
def font(size): return ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', size)
@paint
def p_letters(h, w):                                                          # white light letters on a brown board, with the glow round them
    s = 2; im = Image.new('L', (w * s, h * s)); d = ImageDraw.Draw(im); f = font(int(h * s * .56)); d.text((w * s / 2, h * s * .50), "Chen's Garden", font=f, fill=255, anchor='mm'); m = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255
    p = np.pad(m, 40); g = ramp(.5 + .2 * fbm(h, w, 60, 101, 3, 3), ('#3a251c', '#4c3125', '#5e3f30')); halo = np.clip(blur(p, 5) * .9 + blur(p, 14) * .85, 0, 1)[40:-40, 40:-40]; g = mix(g, hexc('#ffe6b4'), halo * .62); g = mix(g, hexc('#fffdf4'), sm(.25, .75, m)); return np.clip(g, 0, 1)
BOTTLES = [('#7a1f1c', '#e8d9b8', .36), ('#23401f', '#f1e8cc', .30), ('#c98a2e', '#fff3d2', .32), ('#d6dfe0', '#4f7fa8', .30), ('#1d1a1c', '#c8a24c', .34), ('#8a4a1c', '#f3e4c0', .40), ('#3e6b3a', '#d8402e', .30), ('#e9e4d4', '#b7312b', .34)]   # glass, label (no words), how wide the neck begins
@paint
def p_bottles(h, w):                                                          # eight bottles, rolled out: 64 dots each, cork above
    y, x = xy(h, w); g = np.zeros((h, w, 3)); n = len(BOTTLES); b = w // n; v = fbm(h, w, 24, 111, 3)
    for i, (c, l, k) in enumerate(BOTTLES):
        s = slice(i * b, (i + 1) * b); f = (x[:, s] - i * b) / b; t = y[:, s] / h; q = np.repeat((hexc(c) * 1.05)[None, None], h, 0).repeat(b, 1) * (.82 + .25 * v[:, s])[..., None]; q = mix(q, np.clip(hexc(c) * 1.9 + .18, 0, 1), np.exp(-((f - .3) / .06) ** 2) * .75 + np.exp(-((f - .72) / .035) ** 2) * .4)
        a = sm(.50, .52, t) * sm(.86, .84, t) * sm(.06, .1, f) * sm(.94, .9, f); q = mix(q, hexc(l) * (.92 + .1 * v[:, s])[..., None], a); q = mix(q, hexc(c) * .9, a * (np.abs(t - .60) < .022)); q = mix(q, hexc(c) * 1.1, a * (np.hypot((f - .5) * 1.0, (t - .72) * 2.4) < .16)); q = mix(q, hexc(l) * .85, sm(.10, .085, t)); g[:, s] = q
    return np.clip(g, 0, 1)
@paint
def p_tv(h, w): y, x = xy(h, w); g = ramp(np.clip(.25 + .3 * (x / w + y / h) / 2 + .05 * fbm(h, w, 60, 121, 3), 0, 1), ('#0b0c10', '#1b1f28', '#39424f')); return mix(g, hexc('#0a0a0b'), sm(5, 3, np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))))
@paint
def p_fridge(h, w):                                                           # glass doors, cool light, rows of small bottles
    y, x = xy(h, w); g = ramp(np.clip(1 - .5 * y / h, 0, 1), ('#6fa7b4', '#bfe4ea', '#f2ffff')); r = np.random.default_rng(131); im = Image.fromarray((g * 255).astype('uint8')); d = ImageDraw.Draw(im)
    for k in range(3):
        for i in range(24): c = ['#2f6b35', '#7a4a1c', '#c23a2c', '#e0b23c', '#3d86b0', '#e8efe8'][r.integers(0, 6)]; u, t = 4 + i * 7.8, k * 42 + 40; d.rectangle([u, t - 24, u + 5, t], fill=c); d.rectangle([u + 1.5, t - 31, u + 3.5, t - 23], fill=c); d.rectangle([u, t - 15, u + 5, t - 9], fill='#f4f0e2')
        d.rectangle([0, k * 42 + 40, w, k * 42 + 43], fill='#d7e6e8')
    for u in (0, 62, 126, 188): d.rectangle([u, 0, u + 4, h], fill='#20262a')
    return np.asarray(im, float) / 255
@paint
def p_plain(h, w): return flat(h, w, 141, ('#e6e4e0', '#f1efeb', '#fbfaf7'), 60, 1.5, ((40, 14, 40), (18, 7, 70)), .015)
@paint
def p_cloth(h, w): v = fbm(h, w, 60, 151, 4, .6); k = np.gradient(blur(v, 4)); g = flat(h, w, 152, ('#efece5', '#f4f1eb', '#fbf9f4'), 70, 1.0, ((44, 16, 30), (20, 8, 60)), .012); return np.clip(g * (1 + np.clip(-k[0] * 1.6 - k[1] * 1, -.05, .04))[..., None], 0, 1)
@paint
def p_fur(h, w): return brush(ramp(.6 + .2 * fbm(h, w, 20, 161, 3), ('#c9c7c6', '#eceae8', '#ffffff')), [(14, 3, 260), (9, 2, 400)], 162, True, 1.57, .06, .5)
def ink(w, h, k=4): im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def bleed(a):
    """the colour goes on under what is see-through, so no dark rim comes round a leaf"""
    m = a[..., 3:]; c = a[..., :3] * m; k = m.copy()
    for r in (2, 5, 14, 40): c = c + (1 - np.clip(k, 0, 1)) * blur(np.pad(c, ((60, 60), (60, 60), (0, 0))), r)[60:-60, 60:-60]; k = k + (1 - np.clip(k, 0, 1)) * blur(np.pad(k, ((60, 60), (60, 60), (0, 0))), r)[60:-60, 60:-60]
    return np.concatenate([np.clip(c / np.maximum(k, 1e-3), 0, 1), m], -1)
def small(im, h, w): return bleed(np.asarray(im.resize((w, h), Image.BOX), float) / 255)
def blade(d, x, y, a, L, b, c, k=1.2):
    """a leaf from (x, y) in the way a, L long, b wide; a light half and a dark half"""
    ca, sa = math.cos(a), math.sin(a); f = lambda u, v: (x + (u * ca - v * sa), y + (u * sa + v * ca)); up = [f(u * L, b * .5 * math.sin(math.pi * min(1, u * 1.15 + .02)) ** .8 if u < .85 else b * .5 * (1 - u) / .15 * .45) for u in np.linspace(0, 1, 9)]; dn = [f(u * L, -b * .5 * math.sin(math.pi * min(1, u * 1.15 + .02)) ** .8 if u < .85 else -b * .5 * (1 - u) / .15 * .45) for u in np.linspace(0, 1, 9)]
    col = lambda q: tuple(int(v) for v in np.clip(np.array(q) * 255, 0, 255)) + (255,); d.polygon(up + [f(0, 0)], fill=col(c)); d.polygon(dn + [f(0, 0)], fill=col(np.array(c) * k)); d.line([f(0, 0), f(L, 0)], fill=col(np.array(c) * .8), width=3)
GREENS = ('#1d4a26', '#2f6e2e', '#4c9038', '#79b548', '#b4d968')
tone = lambda r, t, cols=GREENS, j=.09: ramp(np.array([[np.clip(t + r.normal(0, j), 0, 1)]]), cols)[0, 0]
@paint
def p_bamboo(h, w):                                                           # a spray of narrow leaves, stem at the bottom
    r = np.random.default_rng(171); im, d = ink(w, h); k = 4; d.line([(w * k * .5, h * k), (w * k * .52, h * k * .3)], fill=(116, 132, 58, 255), width=9)
    for i in range(46): t = i / 46; y = h * k * (.92 - .70 * r.random()); x = w * k * (.5 + .04 * r.normal()); a = -math.pi / 2 + r.choice([-1, 1]) * r.uniform(.25, 1.75); blade(d, x, y, a, r.uniform(150, 330), r.uniform(26, 40), tone(r, .42 + .5 * t, ('#24502a', '#3d7430', '#5f9438', '#8bb84c', '#bcd877')))
    return small(im, h, w)
@paint
def p_palm(h, w):                                                             # half a fan: many stiff fingers from the bottom middle
    r = np.random.default_rng(181); im, d = ink(w, h); k = 4
    for i, a in enumerate(r.permutation(np.linspace(-1.5, 1.5, 26))): blade(d, w * k * .5, h * k * .97, -math.pi / 2 + a, h * k * r.uniform(.62, .92) * (1 - .22 * abs(a) / 1.5), 30, tone(r, .30 + .5 * i / 26, ('#23532e', '#3b7a35', '#62a044', '#96c45a', '#c6df80')))
    return small(im, h, w)
@paint
def p_bloom(h, w):                                                            # flowers on a cushion of leaves
    r = np.random.default_rng(191); im, d = ink(w, h); k = 4
    for i in range(60): blade(d, w * k * r.uniform(.2, .8), h * k * r.uniform(.72, 1), -math.pi / 2 + r.normal(0, .8), r.uniform(90, 190), 46, tone(r, .2 + .5 * i / 60))
    for i in range(30):
        x, y, s, c = w * k * r.uniform(.12, .88), h * k * r.uniform(.12, .66), r.uniform(20, 38), hexc(['#f3f0ff', '#ffffff', '#ffe37a', '#ffffff'][r.integers(0, 4)])
        for q in range(5): a = q * 1.257 + i; d.ellipse([x + math.cos(a) * s * .62 - s * .55, y + math.sin(a) * s * .62 - s * .55, x + math.cos(a) * s * .62 + s * .55, y + math.sin(a) * s * .62 + s * .55], fill=tuple(int(v * 255 * r.uniform(.9, 1)) for v in c) + (255,))
        d.ellipse([x - s * .34, y - s * .34, x + s * .34, y + s * .34], fill=(236, 172, 52, 255))
    return small(im, h, w)
@paint
def p_tuft(h, w):                                                             # long grass that hangs over
    r = np.random.default_rng(201); im, d = ink(w, h); k = 4
    for i in range(44):
        a = r.normal(0, .55); L = h * k * r.uniform(.6, .95); p = [(w * k * (.5 + .02 * r.normal()) + math.sin(a) * L * t + math.sin(a) * L * .35 * t * t, h * k * .99 - L * (t - .32 * abs(a) * t * t)) for t in np.linspace(0, 1, 10)]; c = tone(r, .25 + .6 * i / 44, ('#3a6a34', '#5e9240', '#92b957', '#cbdc86'))
        for q in range(9): d.line(p[q:q + 2], fill=tuple(int(v * 255) for v in c) + (255,), width=int(15 * (1 - q / 10)) + 2)
    return small(im, h, w)
@paint
def p_twig(h, w):                                                             # round leaves in a loose ball: the outside of bushes and hedges
    r = np.random.default_rng(211); im, d = ink(w, h); k = 4; n = 190
    for i in range(n): q = math.sqrt(r.random()) * .40; a = r.uniform(0, 6.28); x, y = w * k * (.5 + q * math.cos(a)), h * k * (.5 + q * math.sin(a)); blade(d, x, y, r.uniform(0, 6.28), r.uniform(50, 92), r.uniform(26, 40), tone(r, .10 + .62 * i / n - .25 * (y / h / k - .5), ('#2b5222', '#44782c', '#659b38', '#8dbb4a', '#b9d668')))
    return small(im, h, w)
@paint
def p_needle(h, w):                                                           # feathery cypress, points up
    r = np.random.default_rng(221); im, d = ink(w, h); k = 4
    for i in range(130): x, y = w * k * (.5 + r.normal(0, .15)), h * k * r.uniform(.42, .97); blade(d, x, y, -math.pi / 2 + (x / w / k - .5) * 1.6 + r.normal(0, .3), r.uniform(120, 270), 20, tone(r, .16 + .6 * i / 130, ('#1e3b2a', '#2f5836', '#4b7a43', '#7a9f58')))
    return small(im, h, w)
@paint
def p_hosta(h, w):                                                            # big soft leaves low on the ground
    r = np.random.default_rng(231); im, d = ink(w, h); k = 4
    for i in range(26): blade(d, w * k * .5, h * k * .98, -math.pi / 2 + r.uniform(-1.35, 1.35), h * k * r.uniform(.45, .85), r.uniform(90, 140), tone(r, .22 + .6 * i / 26, ('#28562f', '#417a3a', '#6ea24c', '#a7ca70', '#dbe8a6')))
    return small(im, h, w)
@paint
def p_frond(h, w):                                                            # one palm leaf, lying: stem from left to right, fingers up and down
    r = np.random.default_rng(241); im, d = ink(w, h); k = 4; d.line([(0, h * k * .5), (w * k * .97, h * k * .5)], fill=(150, 160, 84, 255), width=12)
    for i in range(34):
        t = (i + .5) / 34
        for s in (-1, 1): blade(d, w * k * t * .96, h * k * .5, s * (1.25 - .55 * t), h * k * .50 * math.sin(math.pi * (t * .8 + .17)) ** .6, 24, tone(r, .55 + .1 * s, ('#23532e', '#3b7a35', '#62a044', '#96c45a', '#c6df80'), .1))
    return small(im, h, w)
@paint
def p_net(h, w): y, x = xy(h, w); a, b = np.abs(((x + y) / 16) % 1 - .5), np.abs(((x - y) / 16) % 1 - .5); m = np.maximum(sm(.36, .44, a), sm(.36, .44, b)); return np.concatenate([np.full((h, w, 3), .95), m[..., None]], -1)
@paint
def p_panda(h, w):                                                            # the face of a toy: patches, eyes, nose
    y, x = xy(h, w); u, v = x / w * 2 - 1, y / h * 2 - 1; g = brush(ramp(.8 + .1 * fbm(h, w, 20, 251, 3), ('#dedbd6', '#f6f4f0', '#ffffff')), [(12, 3, 200)], 252, False, 1.57, .03, .5); k = hexc('#1d1c20')
    for s in (-1, 1): a = (u - s * .40) * .86 - s * (v + .02) * .5; b = (v + .02) * .86 + s * (u - s * .40) * .5; g = mix(g, k, sm(1.1, .85, np.hypot(a / .20, b / .27))); g = mix(g, hexc('#fff'+'fff'), sm(1.2, .7, np.hypot((u - s * .36 + .03) / .045, (v + .06) / .045)))
    g = mix(g, k, sm(1.1, .8, np.hypot(u / .13, (v - .30) / .085))); g = mix(g, k, sm(.05, .02, np.abs(np.hypot(u, (v - .36) * 1.4) - .17)) * (v > .42) * .8); return np.clip(g, 0, 1)
@paint
def p_koi(h, w):                                                              # four fish from above, nose left, one under the other
    out = []
    for i, (base, spot, cut) in enumerate([('#f4691f', '#ffb14a', .75), ('#fbf6ec', '#e8481f', .10), ('#fbf6ec', '#23242c', .28), ('#f0b63a', '#fff0b8', .6)]):
        q = h // 4; y, x = xy(q, w); v = np.abs(y / q - .5) * 2; f = fbm(q, w, 46, 261 + i * 5, 3); g = ramp(.55 + .2 * fbm(q, w, 20, 262 + i * 5, 3), (hexc(base) * .86, hexc(base), np.clip(hexc(base) * 1.1, 0, 1))); g = mix(g, hexc(spot), sm(cut, cut + .12, f + .1 - .35 * v)); 
        if i == 2: g = mix(g, hexc('#e8481f'), sm(.35, .45, fbm(q, w, 40, 299, 3) - .2 * v) * .95)
        s = .5 + .5 * np.sin((x + (np.floor(y / 6) % 2) * 5) / 10 * 6.28) * np.sin(y / 6 * 6.28); g = g * (1 - .07 * s * sm(.12, .3, x / w))[..., None]; g = mix(g, hexc('#141418'), sm(3.4, 2.2, np.hypot(x - w * .07, (np.abs(y - q / 2) - q * .27)))); out.append(np.clip(g, 0, 1))
    return np.concatenate(out)
def sheet(names=None):
    a = np.zeros((H, W, 4)); a[..., :3] = .5; a[..., 3] = 1
    for n, (x, y, w, h, *_ ) in REG.items():
        if names and n not in names: continue
        g = P[n](h, w); a[y:y + h, x:x + w, :g.shape[2]] = g
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'))
if __name__ == '__main__':
    out = os.environ.get('OUT'); im = sheet(sys.argv[1:]); dst = f'{out}/sheet.png' if out else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'sky', 'assets', 'resto_garden.webp')
    im.save(dst) if out else im.save(dst, 'WEBP', quality=68, method=6, exact=False, alpha_quality=50); print(dst, im.size, os.path.getsize(dst) // 1000, 'kB')
