"""WOLKENTUIN - the drawings on the heads of the guests: eyes, brows, nose, mouths, skin, locks of hair, curls, cloth. One cell per person.
Drawn as people_parts/facepaint.py draws Lan and Bo: a thick lash line above, a big iris that gets lighter to the bottom, two little lights.
Everything is in millimetres of the face; BOX says where it goes in the cell (296 x 256 dots of the final sheet)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
CELL = (296, 256)
# name: (x, y, w, h) in dots of the final sheet, then how many millimetres that is
WIDE = 250.                                                                          # how many millimetres of skin the tile 'base' holds, from ear to ear
BOX = dict(eye=((0, 0, 104, 80), 66.), talk=((104, 0, 80, 54), 60.), smile=((104, 54, 80, 30), 60.), joy=((184, 0, 80, 36), 66.), brow=((184, 36, 88, 26), 70.), nose=((184, 62, 48, 28), 36.),
           base=((0, 84, 100, 116), 250.), light=((100, 84, 64, 74), 184.), lock=((168, 92, 64, 164), 1.), back=((232, 92, 64, 164), 1.), curl=((0, 200, 56, 56), 1.), curls=((56, 200, 56, 56), 1.), cloth=((112, 200, 56, 56), 1.), beard=((100, 158, 66, 42), 1.), fade=((100, 158, 66, 42), 1.))
SPOT = {n: (268 + i % 4 * 7, 4 + i // 4 * 8) for i, n in enumerate(['skin', 'hair', 'dark', 'gold', 'silver', 'frame', 'red', 'white', 'hat', 'hat2', 'glass', 'lip', 'black', 'hair2', 'edge', 'pin'])}
def uv(name, u, v, m=1.2):
    """a place in a box (0..1) -> a place in the cell (0..1)"""
    if name in SPOT: x, y = SPOT[name]; return np.stack([np.full(np.shape(u), x / CELL[0]), np.full(np.shape(u), y / CELL[1])], -1)
    u, v = np.broadcast_arrays(u, v); x, y, w, h = BOX[name][0]; return np.stack([(x + m + np.clip(u, 0, 1) * (w - 2 * m)) / CELL[0], (y + m + np.clip(v, 0, 1) * (h - 2 * m)) / CELL[1]], -1)
hexa = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else tuple(c)
mix = lambda a, b, t: tuple(x * (1 - t) + y * t for x, y in zip(hexa(a), hexa(b)))
def curve(P, n=48):
    """a smooth line through points (Catmull-Rom)"""
    P = np.asarray(P, float); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; t = np.linspace(0, len(P) - 1 - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
class Tile:
    """a piece of the cell, painted four times as big. Millimetres, middle = 0,0 or given; y up"""
    def __init__(s, box, mm, bg, at=(0., 0.), k=4): (_, _, w, h) = box; s.k = w * k / mm; s.w, s.h = w * k, h * k; s.at = at; s.im = Image.new('RGB', (s.w, s.h), tuple(int(c) for c in hexa(bg))); s.clip = None
    def p(s, x, y): return ((x - s.at[0]) * s.k + s.w / 2, s.h / 2 - (y - s.at[1]) * s.k)
    def mask(s, pts): m = Image.new('L', (s.w, s.h)); ImageDraw.Draw(m).polygon([s.p(*q) for q in pts], fill=255); return m
    def put(s, m, col, k=1., blur=0, clip=None):
        if blur: m = m.filter(ImageFilter.GaussianBlur(blur * s.k))
        if clip is not None: m = ImageChops.multiply(m, clip)
        if k < 1: m = m.point(lambda v: int(v * k))
        s.im.paste(Image.new('RGB', (s.w, s.h), tuple(int(c) for c in hexa(col))), (0, 0), m); return m
    def poly(s, pts, col, **k): return s.put(s.mask(pts), col, **k)
    def oval(s, c, rx, ry, col, rot=0, **k): t = np.linspace(0, 2 * np.pi, 48); a = np.radians(rot); x, y = np.cos(t) * rx, np.sin(t) * ry; return s.poly(np.c_[c[0] + x * np.cos(a) - y * np.sin(a), c[1] + x * np.sin(a) + y * np.cos(a)], col, **k)
    def line(s, pts, w, col, **k):
        P = curve(pts) if len(pts) > 2 else np.linspace(pts[0], pts[1], 24); n = len(P); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(w)), w) / 2; d = np.gradient(P, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6); N = np.c_[-d[:, 1], d[:, 0]] * r[:, None]
        m = s.mask(np.r_[P + N, (P - N)[::-1]]); D = ImageDraw.Draw(m)
        for q, z in ((P[0], r[0]), (P[-1], r[-1])): x, y = s.p(*q); z *= s.k; z > 1 and D.ellipse((x - z, y - z, x + z, y + z), fill=255)
        return s.put(m, col, **k)
def ramp(cs, t): cs = np.array([hexa(c) for c in cs], float); x = np.linspace(0, 1, len(cs)); return np.stack([np.interp(t, x, cs[:, k]) for k in range(3)], -1)

# ------------------------------------------------------------------ eyes: the LEFT eye of the person (outer corner to the right); the other one is its mirror
def lids(p):
    e = p['eye']; w, h = e[2] * 1000, e[3] * 1000; t = p.get('tilt', .1); r = p.get('round', .5)
    up = [(-1., -.36), (-.70, .30 + .1 * r), (-.12, .92), (.44, .86), (.86, .40), (1.04, .02)]; dn = [(1.04, .02), (.76, -.52 - .14 * r), (.18, -.88), (-.40, -.84), (-.80, -.62), (-1., -.36)]
    f = lambda q: [(u * w, v * h + t * u * w * .5) for u, v in q]; return f(up), f(dn), w, h
def eye(T, p, open_=1., x=0., y=0.):
    up, dn, w, h = lids(p); up = [(a + x, b * open_ - (1 - open_) * h * .25 + y) for a, b in up]; dn = [(a + x, b + y) for a, b in dn]; c = p['iris']; lash = p['lash']; A, B = curve(up), curve(dn); m = T.poly(np.r_[A, B], '#FBF8F6')
    T.line([(a, b - h * .16) for a, b in up], [h * .40] * 3, '#B9A9B8', blur=h * .05, k=.62, clip=m)
    ix, iy = x - w * .03, y + h * .10; ry = max(h * p.get('irisy', 1.06), 14.5); rx = ry * p.get('irisx', .80); R = T.oval((ix, iy), rx, ry, mix(c[0], '#000000', .45), clip=m)
    I = Image.new('L', (T.w, T.h)); a, b = T.p(ix - rx * .88, iy + ry * .91), T.p(ix + rx * .88, iy - ry * .91); ImageDraw.Draw(I).ellipse((min(a[0], b[0]), a[1], max(a[0], b[0]), b[1]), fill=255); I = ImageChops.multiply(I, m); g = ramp([c[0], c[0], c[1], c[2]], np.clip((np.arange(T.h) - a[1]) / (b[1] - a[1]), 0, 1))[:, None]; T.im.paste(Image.fromarray(np.broadcast_to(g, (T.h, T.w, 3)).astype('u1')), (0, 0), I)
    T.oval((ix, iy - ry * .55), rx * .60, ry * .26, mix(c[2], '#FFFFFF', .22), blur=ry * .09, k=.8, clip=I); T.oval((ix, iy), rx * .42, ry * .44, mix(c[0], '#000000', .72), clip=I); T.line([(a, b - h * .10) for a, b in up], [h * .26] * 3, mix(c[0], '#000000', .6), blur=h * .05, k=.55, clip=I)
    T.oval((ix - rx * .26, iy + ry * .42), rx * .29, ry * .25, '#FFFFFF', rot=15, clip=m); T.oval((ix + rx * .34, iy - ry * .40), rx * .13, ry * .11, '#FFFFFF', k=.9, clip=m)
    L = p.get('lashw', 1.); T.line(up, [h * .10 * L, h * .20 * L, h * .24 * L, h * .27 * L, h * .27 * L, h * .14 * L], lash); o = up[-1]; q = up[-2]
    if p.get('wing', 0):
        for (dx, dy), (sx, sy), z in (((.24, .20), o, .20), ((.17, .30), ((o[0] + q[0]) / 2, (o[1] + q[1]) / 2), .15), ((.10, .32), q, .12)): T.line([(sx - w * .04, sy - h * .02), (sx + w * dx * .5, sy + h * dy * .55), (sx + w * dx * p['wing'], sy + h * dy * 1.5 * p['wing'])], [h * z, h * z * .7, .1], lash)
    else: T.line([(o[0] - w * .06, o[1] + h * .03), (o[0] + w * .10, o[1] + h * .10)], [h * .18, .2], lash)
    T.line(dn[:4], [h * .10, h * .07, h * .05, .1], mix(lash, p['skin'], .22), k=.85); T.line([(a * .96 + w * .02, b + h * (.36 if h > 16 else .42)) for a, b in up[1:5]], [.2, .95, 1.05, .2], p['line'], k=.62)
    if p.get('old'): T.line([(-w * .5, dn[3][1] - h * .5), (0, dn[2][1] - h * .52), (w * .6, dn[1][1] - h * .5)], [.2, 1., .2], p['line'], k=.5); [T.line([(o[0] + w * .16, o[1] + h * a), (o[0] + w * .40, o[1] + h * b)], [.9, .2], p['line'], k=.55) for a, b in ((-.05, .2), (-.35, -.45))]
def joy(T, p, x=0., y=0.):
    _, _, w, h = lids(p); g = h if h > 15 else 15.; T.line([(-.94 * w + x, -.40 * g + y), (-.5 * w + x, .16 * g + y), (.03 * w + x, .36 * g + y), (.58 * w + x, .16 * g + y), (1. * w + x, -.36 * g + y)], [g * .10, g * .22, g * .26, g * .24, g * .12], p['lash'])
    if p.get('wing'): T.line([(.96 * w + x, -.30 * g + y), (1.22 * w + x, -.20 * g + y)], [g * .17, .2], p['lash'])
def brow(T, p, x=0., y=0.):
    b = p['browl'] * 1.06; w = p['browt'] * (1.32 if p['browt'] < 4.2 else 1.5); t = p.get('browtilt', 0.); q = [(-b, -2.2 + t * 3), (-b * .42, 1.2 + t * 1.2), (b * .28, 2.6), (b, -1.2 - t)]; T.line([(a + x, c + y) for a, c in q], [w * .72, w, w * .86, w * .16], p['brows'])
    if p['browt'] > 4.2: [T.line([(x + a - 1.5, y + 1.2 * np.cos(a / b) - 1 - w * .2), (x + a + 2.6, y + 1.4 * np.cos(a / b) - .6 + w * .36)], [.5, .8, .2], mix(p['brows'], p['skin'], .30), k=.6) for a in np.linspace(-b * .75, b * .45, 6)]
def nose(T, p, x=0., y=0.):
    n = p['nose']; w = 6.4 * n * p['nosew']; T.oval((x, y - 4.8), w * 1.3, 3.8, p['shade'], blur=1.4, k=.95); T.line([(x - w * .92, y - 4.0), (x - w * .3, y - 5.9), (x + w * .28, y - 5.8), (x + w * .92, y - 4.0)], [.4, 1.8, 1.7, .4], p['line'], k=.85)
    for s in (-1, 1): T.line([(x + s * w * 1.25, y - 1.2), (x + s * w * 1.42, y - 3.4), (x + s * w * 1.05, y - 4.6)], [.3, 1.3, .3], p['line'], k=.55)
    if p.get('bridge'): T.line([(x - 5.2, y + 21), (x - 5.6, y + 12), (x - 6.6, y + 6)], [.2, 1.3, .2], p['line'], k=.55)
    T.oval((x + .6, y + 1.6), 2.4 * n, 2.8, mix(p['skin'], '#FFFFFF', .55), blur=1.3, k=.62)
def lips(T, p, x, y, w):
    """lips that are painted or full"""
    c, k = p['lips']; k = min(1., k * 1.35 + .08); T.poly([(x - w, y + 1.0), (x - w * .45, y + 4.9), (x - w * .12, y + 6.0), (x, y + 4.9), (x + w * .12, y + 6.0), (x + w * .45, y + 4.9), (x + w, y + 1.3), (x + w * .5, y - 6.2), (x, y - 8.2), (x - w * .5, y - 6.2)], c, k=k, blur=.35); T.oval((x + w * .12, y - 3.7), w * .30, 1.2, mix(c, '#FFFFFF', .55), k=.55 * k, blur=.5)
def smile(T, p, x=0., y=0.):
    w = p['mouthw'] * 1.62; s = p.get('skew', 0.)
    if p.get('laugh'): # who always laughs: a broad smile with teeth
        a = curve([(x - w, y + 4.0), (x - w * .5, y + 1.6), (x, y + .9), (x + w * .5, y + 1.6), (x + w, y + 4.0)]); b = curve([(x + w, y + 4.0), (x + w * .66, y - 4.2), (x, y - 7.6), (x - w * .66, y - 4.2), (x - w, y + 4.0)]); m = T.poly(np.r_[a, b], '#7A2A2C'); T.oval((x, y - 6.6), w * .5, 3.2, '#E27A74', clip=m, blur=.4); T.line([(q[0], q[1] - 1.7) for q in a[::8]], [3.8] * 3, '#FFFDFA', clip=m); T.line(a[::6], [1.1, 1.6, 1.6, 1.1], p['line']); T.line(b[::6], [1., 1.4, 1.5, 1.4, 1.], p['line']); return
    if p.get('lips'): lips(T, p, x, y, w * .84)
    else: lips(T, dict(p, lips=(mix(p['skin'], p['blush'] if not p.get('old') else p['shade'], .75), .42)), x, y, w * .74)
    T.line([(x - w, y + 2.2 - s), (x - w * .52, y - .9 - s * .4), (x, y - 1.7), (x + w * .52, y - .8 + s * .5), (x + w, y + 2.7 + s)], [1.1, 2.5, 2.8, 2.5, 1.4], mix(p['line'], '#000000', .16)); [T.line([(x + q * w * .98, y + 1.6 + q * s), (x + q * w * 1.08, y + 2.8 + q * s)], [1.2, .3], p['line'], k=.8) for q in (-1, 1)]
    if not p.get('lips'): T.oval((x, y - 8.2), w * .42, 1.7, p['shade'], blur=1.1, k=.8)
def talk(T, p, x=0., y=0.):
    w = p['mouthw'] * 1.36; a = curve([(x - w, y + 5.2), (x - w * .5, y + 2.6), (x, y + 1.8), (x + w * .5, y + 2.6), (x + w, y + 5.2)]); b = curve([(x + w, y + 5.2), (x + w * .74, y - 5.6), (x, y - 11.2), (x - w * .74, y - 5.6), (x - w, y + 5.2)]); m = T.poly(np.r_[a, b], '#6E2226'); T.oval((x, y - 9.2), w * .60, 5.0, '#E27A74', clip=m, blur=.4)
    T.line([(q[0], q[1] - 1.5) for q in a[::8]], [3.6] * 3, '#FFFDFA', clip=m); c = p['lips'][0] if p.get('lips') and p['lips'][1] > .7 else p['line']; T.line(a[::6], [1.1, 1.7, 1.7, 1.1], c); T.line(b[::6], [1., 1.5, 1.6, 1.5, 1.], c); T.oval((x, y - 14.6), w * .42, 1.4, p['shade'], blur=1., k=.7)
def beard_on(T, p):
    """a close beard: from the ear along the jaw, full on the chin, joined to the moustache; clean cheeks, skin under the lip"""
    if not p.get('beardc'): return
    c = p['beardc']; my = p['mouth_y']; o = p.get('old'); half = [(4, my + 13), (13, my + 14.5), (22, my + 10), (27, my + 2), (31, my - 6), (44, my - 2), (60, my + 6), (78, my + 15), (92, my + 26), (99, my + 44), (102, 1330), (102, 1356), (113, 1356), (113, 1195), (0, 1195)]; q = np.r_[half, [(-x, y) for x, y in half[::-1]]]; T.poly(q, c, k=.95 if not o else .90, blur=.7)
    T.poly([(-19, my + 5.5), (-10, my + 4.5), (0, my + 5.5), (10, my + 4.5), (19, my + 5.5), (21, my + 1), (15, my - 7), (0, my - 10.5), (-15, my - 7), (-21, my + 1)], p['skin'], blur=.8); T.poly([(-6, my - 8), (0, my - 6.5), (6, my - 8), (4, my - 13), (-4, my - 13)], c, k=.85, blur=.8)
    n = p['beard'][1] if not o else p['beard'][3]
    for x in np.linspace(-34, 34, 18): y = my - 13 - 9 * (1 - (x / 34) ** 2) + 4 * np.cos(x * 9); T.line([(x, y + 4), (x * 1.04, y - 5)], [.3, 1.1, .2], n, k=.55)
    T.line([(-16, my + 9), (0, my + 9.8), (16, my + 9)], [.2, 1.4, .2], n, k=.5)
def base(T, p, full=False):
    """the skin of the front of the head. full: with everything on it, for who stands far away"""
    ex, ey = p['eye'][0] * 1000, p['eye'][1] * 1000; sh = p['shade']
    T.oval((0, p.get('hairline', 1430.) + 6), 100, 26, sh, blur=7, k=.80); T.oval((0, 1210), 70, 17, sh, blur=5, k=.9); [T.oval((q * 104, 1320), 24, 74, sh, blur=8, k=.40) for q in (-1, 1)]
    for q in (-1, 1):
        T.oval((q * (ex + 10), ey - 34), 21, 11, p['blush'], blur=7, k=p.get('blushk', .5)); T.oval((q * (ex - 27), ey + 5), 8, 15, sh, blur=4, k=.5); T.oval((q * ex, ey + 21), 26, 6, sh, blur=4, k=.42); T.oval((q * (ex + 4), ey - 24), 20, 3.2, sh, blur=2.4, k=.30)
        if p.get('old'): T.line([(q * 24, 1303), (q * 33, 1288), (q * 34, 1272)], [.5, 2.2, .5], sh, blur=.5, k=.9); T.line([(-30 * q, ey + 62), (0, ey + 65), (30, ey + 62)], [.4, 1.8, .4], sh, blur=.4, k=.7)
    warm = mix(p['blush'], p['skin'], .45); T.oval((0, 1306 + p['nosey'] * 1000), 9, 7, warm, blur=4, k=.55); T.oval((0, 1222), 17, 7, warm, blur=6, k=.35)
    for q in (-1, 1): T.poly([(q * 4, 1352), (q * 11, 1346), (q * 9, 1322), (q * 10, 1303), (q * 5, 1308), (q * 4.5, 1330)], sh, blur=2.6, k=.34); T.oval((q * 66, 1262), 20, 26, sh, blur=9, k=.34); T.oval((q * (ex + 2), ey + 11), 25, 12, mix(sh, p['blush'], .4), blur=5, k=.30); T.oval((q * (ex + 14), ey - 25), 13, 6, mix(p['skin'], '#FFFFFF', .5), blur=5, k=.30) # the sides of the nose, the hollow of the cheek, the lid, light on the cheekbone
    T.oval((0, 1246 - p['long'] * 600), 15, 4.5, sh, blur=3, k=.5); T.oval((-3, 1328), 4, 22, mix(p['skin'], '#FFFFFF', .5), blur=3, k=.42); T.oval((0, 1394), 40, 14, mix(p['skin'], '#FFFFFF', .5), blur=9, k=.32); beard_on(T, p)
    if p.get('mole'): x, y = p['mole']; T.oval((x, y), 1.7, 1.7, '#3A2320')
    if full:
        my = p['mouth_y']; T.line([(-.1, 0), (.1, 0)], [.1, .1], p['skin'])
        for q in (-1, 1):
            S = Mirror(T, q, ex, ey); eye(S, dict(p, lashw=1.25)); brow(S, dict(p, browt=p['browt'] * 1.15), 1.5, p['brown'])
        nose(T, p, 0, 1303.5 + p['nosey'] * 1000); smile(T, dict(p, line=mix(p['line'], '#000000', .15)), 0, my)
def far_face(T, p):
    """the whole face for who stands far away. The last bit left and right is only skin: the sides of the head take their colour there, and a lash on that spot became a line to the ear"""
    q = T.im.copy(); base(T, p); side = T.im; T.im = q; base(T, p, True); m = Image.new('L', T.im.size); d = ImageDraw.Draw(m); [d.rectangle((*T.p(a, 1500), *T.p(b, 1100)), fill=255) for a, b in ((-99, -76.5), (76.5, 99))]; T.im.paste(side, (0, 0), m.filter(ImageFilter.GaussianBlur(1.6 * T.k)))
class Mirror:
    """draws in the big tile round the middle of one eye; -1 = the mirror"""
    def __init__(s, T, q, ex, ey): s.T, s.q, s.ex, s.ey = T, q, ex, ey; s.w, s.h, s.k, s.im = T.w, T.h, T.k, T.im
    def p(s, x, y): return s.T.p(s.q * (s.ex + x), s.ey + y)
    put = Tile.put; poly = Tile.poly; oval = Tile.oval; line = Tile.line; mask = Tile.mask

# ------------------------------------------------------------------ hair: painted with sums. across: x -1 .. 1, along: y 0 .. 1 (root to tip)
def noise(x, seed, n=64): r = np.random.default_rng(seed).random(n + 1); x = (x * n) % n; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return r[i] * (1 - f) + r[(i + 1) % n] * f
def lock_tile(w, h, c, seed=1, wave=0., sheen=(.20, .34), dim=1., k=4):
    """one lock: a body of strands. Broad strands that lie over each other (each light on its left and dark on its right), fine hairs on them, a ragged light band that follows the strands with a weaker one below, darker at the root and the edges"""
    X, Y = np.meshgrid(np.linspace(-1, 1, w * k), np.linspace(0, 1, h * k)); R = np.random.default_rng(seed); x = X * (1 + .08 * Y) + wave * np.sin(Y * 11 + seed) * .16 + .05 * np.sin(Y * 3.1 + seed) * (1 - X ** 2)
    t = .47 + .09 * (1 - X ** 2) - .05 * X - .13 * np.clip(.16 - Y, 0, 1) / .16 + .06 * Y; m = np.zeros_like(X); e = np.sort(np.r_[-1.2, np.linspace(-.86, .86, 8) + R.uniform(-.07, .07, 8), 1.2])
    for i in range(len(e) - 1): # broad strands: from edge to edge, each with a tone of its own
        lean = R.uniform(-.10, .10) * Y; f = (x - e[i] - lean) / (e[i + 1] - e[i]); inn = (f >= 0) & (f < 1); t = t + inn * (R.uniform(-.055, .055) + .085 * (.5 - f) - .15 * np.clip((f - .84) / .16, 0, 1) ** 1.5 + .05 * np.clip(1 - abs(f - .22) / .16, 0, 1)); m = np.where(inn, R.uniform(-1, 1), m)
    fine = noise(x * .5 + .5, seed + 7, 46) - .5; t = t + fine * .10
    s0, s1 = sheen; n2 = noise(x * .5 + .5, seed + 3, 40)
    for a, b, g in ((s0, s1, .30), (s1 + .20, s1 + .29, .11)): lo, hi = a + .045 * m + .05 * (n2 - .5), b + .06 * m + .13 * (n2 - .5); t = t + np.clip((Y - lo) / .03, 0, 1) * np.clip((hi - Y) / .05, 0, 1) * np.clip((n2 - .18) * 3.4, 0, 1) * np.clip((.90 - abs(X)) * 6, 0, 1) * g * dim
    t = t - np.clip((abs(X) - .80) / .20, 0, 1) ** 1.6 * .24; return Image.fromarray(ramp(c, np.clip(t, 0, 1)).astype('u1')).resize((w, h), Image.LANCZOS)
def curl_tile(w, h, c, seed=1, k=6):
    """one big soft curl: strands that turn inwards like an S, dark between them, a light along each shoulder"""
    Y, X = np.mgrid[-1:1:h * k * 1j, -1:1:w * k * 1j]; r = np.hypot(X, Y); a = np.arctan2(Y, X); q = (a + 2.6 * r + seed) / (2 * np.pi) * 3; f = q - np.floor(q); t = .40 + .26 * np.sin(np.pi * f) ** .8 - .20 * np.clip(1 - np.minimum(f, 1 - f) / .10, 0, 1) * np.clip(r * 3, 0, 1); t = t + .26 * np.clip(1 - np.abs(f - .36) / .13, 0, 1) * np.clip((r - .28) * 5, 0, 1) * np.clip((.92 - r) * 6, 0, 1) * np.clip(.75 - Y * .8 - X * .3, 0, 1); t = t - .22 * np.clip((r - .80) / .25, 0, 1) - .06 * Y
    return Image.fromarray(ramp(c, np.clip(t, 0, 1)).astype('u1')).resize((w, h), Image.LANCZOS)
def curls_tile(w, h, c, seed=1, n=4, k=6):
    """many small curls: every one a round lock with a dark edge, a strand that turns inwards and a light on its shoulder"""
    W, H_ = w * k, h * k; im = Image.new('RGB', (W, H_), tuple(int(v) for v in mix(c[0], c[1], .45))); D = ImageDraw.Draw(im); R = np.random.default_rng(seed); s = W / n; P = [((i + .5 + .5 * (j % 2) - .25 + (R.random() - .5) * .35) * s, (j + .5 + (R.random() - .5) * .35) * s, s * (.60 + .14 * R.random()), R.random() * 6.28, R.random()) for j in range(-1, n + 1) for i in range(-1, n + 1)]; P = [P[i] for i in R.permutation(len(P))]; col = lambda v: tuple(int(q) for q in v)
    for x, y, r, a, z in P:
        m = mix(c[1], c[2], .55 + .40 * z); D.ellipse((x - r, y - r, x + r, y + r), fill=col(mix(c[0], c[1], .45))); q = r * .90; D.ellipse((x - q, y - q, x + q, y + q), fill=col(m))
        for v, wd in ((.52, .13), (.20, .16)): q = r * v; ox, oy = np.cos(a) * r * .14, np.sin(a) * r * .14; D.arc((x + ox - q, y + oy - q, x + ox + q, y + oy + q), np.degrees(a) + 40, np.degrees(a) + 320, fill=col(mix(c[0], c[1], .85)), width=max(1, int(r * wd)))
        q = r * .72; D.arc((x - q, y - q, x + q, y + q), 205, 305, fill=col(mix(c[2], c[4], .22 + .4 * z)), width=max(1, int(r * .15)))
    return im.resize((w, h), Image.LANCZOS)
def fade_tile(w, h, c, skin, seed=1, k=3):
    """shaved sides: full hair at the top, thinner and thinner to the skin"""
    X, Y = np.meshgrid(np.linspace(0, 1, w * k), np.linspace(0, 1, h * k)); n = np.random.default_rng(seed).random((h * k, w * k)); t = np.clip((Y - .22) / .68, 0, 1); t = np.clip(t * 1.15 + (n - .5) * .5 * np.sin(np.pi * t), 0, 1)[..., None]; a = np.array(mix(c[1], c[2], .3)); return Image.fromarray((a * (1 - t) + np.array(hexa(skin)) * t).astype('u1')).resize((w, h), Image.LANCZOS)
def cloth_tile(w, h, c, seed=1, k=3, weave=.015, folds=1):
    X, Y = np.meshgrid(np.linspace(0, 1, w * k), np.linspace(0, 1, h * k)); f = noise(Y * .10 + .03 * np.sin(X * 5 + seed), seed); t = .55 + .34 * (f - .5) + weave * np.sin(X * w * 2.2) * np.sin(Y * h * 2.2)
    for i in range(folds): y0 = (i + .5) / folds + .05 * np.sin(X * 4 + i * 2 + seed); d = (Y - y0) * folds; t = t - .26 * np.clip(1 - abs(d) / .10, 0, 1) + .15 * np.clip(1 - abs(d - .22) / .16, 0, 1)
    return Image.fromarray(ramp(c, np.clip(t, 0, 1)).astype('u1')).resize((w, h), Image.LANCZOS)

def paint(p, w=592, h=512):
    f = max(1, round(w / CELL[0])); K = 2 * f; o = Image.new('RGB', (CELL[0] * f, CELL[1] * f), tuple(int(c) for c in hexa(p['skin']))); D = ImageDraw.Draw(o)
    def put(name, im): x, y, a, b = (v * f for v in BOX[name][0]); o.paste(im.resize((a, b), Image.LANCZOS), (x, y))
    def tile(name, draw, at=(0., 0.), bg=None): T = Tile(BOX[name][0], BOX[name][1], bg or p['skin'], at, K); draw(T); put(name, T.im); return T
    ex, ey, my, ny = p['eye'][0] * 1000, p['eye'][1] * 1000, p['mouth_y'], 1303.5 + p['nosey'] * 1000; on = lambda g, x, y: (lambda T: (base(T, p), g(T, p, x, y)))
    tile('eye', lambda T: (base(T, p), eye(T, p, p.get('open', 1.), ex, ey)), (ex, ey)); tile('joy', on(joy, ex, ey), (ex, ey)); tile('brow', on(brow, ex, ey + p['brown']), (ex, ey + p['brown'])); tile('nose', on(nose, 0, ny), (0, ny)); tile('smile', on(smile, 0, my), (0, my)); tile('talk', on(talk, 0, my), (0, my - 4.))
    tile('base', lambda T: base(T, p), (0, 1312.)); tile('light', lambda T: far_face(T, p), (0, 1312.))
    c = p['hair']; hw = p.get('wavy', 0.); put('lock', lock_tile(64, 164, c, p['seed'], hw)); put('back', lock_tile(64, 164, [mix(q, c[0], .16) for q in c], p['seed'] + 11, hw, (.13, .25), .75)); put('curl', curl_tile(56, 56, c, p['seed'])); put('curls', curls_tile(56, 56, c, p['seed'] + 1, 2) if p['style'] == 'fade' else curl_tile(56, 56, c, p['seed'] + 1)); put('cloth', cloth_tile(56, 56, p.get('cloth', c), p['seed'])); put('beard', lock_tile(66, 42, p.get('beard', c), p['seed'] + 5, 0., (.2, .5), .5) if p['style'] not in ('fade', 'curls', 'chef', 'cap', 'short') else fade_tile(66, 42, c, p['skin'] if p['style'] == 'fade' else mix(c[1], c[2], .1), p['seed']))
    for n, (x, y) in SPOT.items():
        col = dict(skin=p['skin'], hair=c[2], dark=mix(c[0], c[1], .35), gold='#E3AE45', silver='#C9CED6', frame=p.get('frame', '#6B3A1C'), red='#D92E27', white='#FBF8F2', hat=p.get('hatc', '#34302F'), hat2=mix(p.get('hatc', '#34302F'), '#000000', .35), glass='#D9E6EA', lip='#C4564E', black='#211C1D', hair2=c[1], edge=p['shade'], pin='#F4E7C8')[n]
        D.rectangle(((x - 4) * f, (y - 4) * f, (x + 4) * f - 1, (y + 4) * f - 1), fill=tuple(int(v) for v in hexa(col)))
    return o if o.size == (w, h) else o.resize((w, h), Image.LANCZOS)
