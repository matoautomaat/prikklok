"""ECHO ISLES - the painted sheet of everything you can put on (web/sky/assets/wear.webp, 1024 x 1024): straw, fur, felt, quilt, basket work, the
painted scroll, the mask of the fox, the lantern, the drum, the face of the sleeping kitten. Most cells are light and nearly without colour: the shapes tint them.
The fourth channel says what it is made of, for web/sky/wear.js: 1 cloth, .8 brass, .5 paper that glows in the dark, .65 glass."""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SIZE, K = 1024, 2
CELL = {'felt': (0, 0, 256, 128), 'wood': (0, 128, 128, 128), 'gold': (128, 128, 128, 128), 'fur': (256, 0, 256, 256), 'straw': (512, 0, 256, 256), 'weave': (768, 0, 256, 256), 'quilt': (0, 256, 256, 128), 'leaf': (0, 384, 128, 128), 'scale': (128, 384, 128, 128), 'dump': (256, 256, 256, 256), 'lant': (512, 256, 256, 256),
        'drumhead': (768, 256, 256, 256), 'scroll': (0, 512, 512, 512), 'mask': (512, 512, 384, 256), 'lens': (896, 512, 128, 128), 'petal': (896, 640, 128, 128), 'cat': (512, 768, 256, 256), 'fold': (768, 768, 256, 256)}
ALPHA = {'gold': .8, 'lant': .5, 'lens': .65}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def noise(w, h, n, seed, m=None):
    r = np.random.RandomState(seed); return np.asarray(Image.fromarray((r.rand(max(2, m or n * h // w + 1), n) * 255).astype('u1')).resize((w, h), Image.BICUBIC)).astype(float) / 255
def strokes(w, h, n, length, width, seed, ang=0., spread=.25, lo=.80, hi=1.0): # short brush strokes over each other
    r = np.random.RandomState(seed); im = Image.new('L', (w, h), int(255 * (lo + hi) / 2)); d = ImageDraw.Draw(im)
    for _ in range(n): x, y, a, l = r.rand() * w, r.rand() * h, ang + r.normal() * spread, length * r.uniform(.5, 1.3); q = 255 * r.uniform(lo, hi); d.line([(x, y), (x + math.cos(a) * l * .5 + r.normal() * 2, y + math.sin(a) * l * .5), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=int(q), width=max(1, int(width * r.uniform(.6, 1.3))), joint='curve')
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.7))).astype(float) / 255
class Paint:
    def __init__(s, w, h, c): s.w, s.h = w, h; s.im = Image.new('RGB', (w, h), tuple(int(x) for x in (rgb(c) if isinstance(c, str) else c)))
    def _put(s, m, c, k, blur): m = m.filter(ImageFilter.GaussianBlur(blur)) if blur else m; m = m.point(lambda v: int(v * k)) if k < 1 else m; s.im.paste(Image.new('RGB', (s.w, s.h), tuple(int(x) for x in rgb(c))), (0, 0), m)
    def poly(s, P, c, k=1., blur=.8): m = Image.new('L', (s.w, s.h)); ImageDraw.Draw(m).polygon([(x * s.w, y * s.h) for x, y in P], fill=255); s._put(m, c, k, blur)
    def line(s, P, w, c, k=1., blur=.6, taper=True):
        m = Image.new('L', (s.w, s.h)); d = ImageDraw.Draw(m); P = curve(P, 60); n = len(P)
        for i, (x, y) in enumerate(P): q = w * (.25 + .75 * math.sin(math.pi * min(1, max(0, i / (n - 1)))) ** .6 if taper else 1) / 2; d.ellipse((x * s.w - q, y * s.h - q, x * s.w + q, y * s.h + q), fill=255)
        s._put(m, c, k, blur)
    def dot(s, x, y, rx, ry, c, k=1., blur=.8): m = Image.new('L', (s.w, s.h)); ImageDraw.Draw(m).ellipse(((x - rx) * s.w, (y - ry) * s.h, (x + rx) * s.w, (y + ry) * s.h), fill=255); s._put(m, c, k, blur)
    def times(s, g): a = np.asarray(s.im).astype(float) * (g[..., None] if g.ndim == 2 else g); s.im = Image.fromarray(np.clip(a, 0, 255).astype('u1')); return s
def curve(P, n):
    P = np.array(P, float)
    if len(P) < 3: return np.linspace(P[0], P[-1], n)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) + 1e-6)]; T = np.linspace(0, t[-1], n); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; i = np.clip(np.searchsorted(t, T, 'right') - 1, 0, len(P) - 2); u = ((T - t[i]) / (t[i + 1] - t[i]))[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
grey = lambda g: Image.fromarray((np.clip(g, 0, 1)[..., None] * np.array([255, 252, 246]) * np.ones((1, 1, 3))).astype('u1'))
def cloud(p, x, y, s, c, w, flip=1, k=1.):
    for dx, dy, z, sg in ((-.5, .05, .32, 1), (.05, -.12, .42, 1), (.55, .06, .30, -1)): t = np.linspace(0, 1, 40); th = t * 8; r = z * (1 - .8 * t); p.line(np.c_[x + flip * s * (dx + sg * -np.cos(th) * r), y - s * (np.sin(th) * r - dy) * p.w / p.h], w, c, k)
    p.line([(x - s * 1.05, y + s * .34), (x - s * .3, y + s * .42), (x + s * .3, y + s * .34), (x + s * 1.1, y + s * .40)], w, c, k)
def felt(w, h): return grey(strokes(w, h, 700, w * .10, 7, 1, .5, .5, .88, 1.) * (.96 + .06 * noise(w, h, 6, 2)))
def fur(w, h): return grey(strokes(w, h, 5200, h * .10, 3, 3, math.pi / 2, .28, .76, 1.04) * (.95 + .08 * noise(w, h, 9, 4)))
def wood(w, h): v = noise(w, h, 40, 5, 3); return grey((.86 + .16 * v) * (.95 + .06 * strokes(w, h, 200, h * .5, 3, 6, math.pi / 2, .03, .7, 1.)))
def gold(w, h): y = np.linspace(0, 1, h)[:, None]; return Image.fromarray(np.clip((np.array([236, 188, 92]) * (.80 + .32 * np.exp(-((y - .35) / .2) ** 2) + .05 * noise(w, h, 5, 7))[..., None]), 0, 255).astype('u1'))
def straw(w, h): # one long braid, round and round
    y, x = np.mgrid[0:h, 0:w]; n = 13; v = y / h * n; r = v % 1; tw = np.sin((x / w * 34 + np.where(r < .5, r, 1 - r) * 1.6 + np.floor(v) * .37) * math.tau) * .5 + .5; g = (.70 + .30 * np.sin(np.pi * r) ** .7) * (.80 + .24 * tw ** .7) * (.92 + .12 * noise(w, h, 14, 8)); a, b = rgb('#b9823e'), rgb('#f7d991'); q = np.clip((g - .5) / .5, 0, 1)[..., None]; return Image.fromarray(np.clip(a + (b - a) * q, 0, 255).astype('u1'))
def weave(w, h):
    y, x = np.mgrid[0:h, 0:w]; nx, ny = 22, 11; u, v = x / w * nx, y / h * ny; o = (np.floor(u) + np.floor(v)) % 2; fu, fv = u % 1, v % 1; over = np.sin(np.pi * fv) ** .5 * (.74 + .26 * np.sin(np.pi * fu)); under = np.sin(np.pi * fu) ** .6 * (.50 + .16 * np.sin(np.pi * fv)); g = np.where(o > 0, over, under) * (.92 + .14 * noise(w, h, 18, 9)) * (.95 + .05 * strokes(w, h, 500, 20, 2, 10, 0, .05, .5, 1)); a, b = rgb('#7d5326'), rgb('#f0ca84'); return Image.fromarray(np.clip(a + (b - a) * np.clip((g - .3) / .65, 0, 1)[..., None], 0, 255).astype('u1'))
def quilt(w, h):
    y, x = np.mgrid[0:h, 0:w]; u, v = x / w * 14, y / h * 5; a, b = (u + v) % 1, (u - v) % 1; d = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)); g = .80 + .20 * np.clip(d / .28, 0, 1) ** .6; st = (d < .035) & (((x + y) // 5) % 2 == 0); return grey(np.where(st, 1.0, g) * (.95 + .06 * strokes(w, h, 500, 26, 5, 11, .4, .4, .4, 1)))
def leaf(w, h):
    p = Paint(w, h, '#ffffff').times(.88 + .14 * strokes(w, h, 160, w * .3, 5, 12, .9, .3, .4, 1.)); p.line([(.5, 0), (.5, .95)], 5, '#ffffff', .8); [p.line([(.5, y), (.5 + s * .4, y + .16)], 3, '#ffffff', .55) for y in (.12, .3, .48, .66) for s in (-1, 1)]; return p.im
def scale(w, h):
    y, x = np.mgrid[0:h, 0:w]; g = np.full((h, w), .9); n = 7
    for j in range(-1, n + 2):
        for i in range(-1, 9): cx, cy = (i + .5 * (j % 2)) / 8 * w, j / n * h; r = np.hypot((x - cx) / (w / 8 * .60), (y - cy) / (h / n * .95)); m = (r < 1) & (y > cy - h / n * .3); g[m] = (1.0 - .24 * np.clip(r, 0, 1) ** 4)[m]
    return grey(g * (.96 + .05 * noise(w, h, 7, 13)))
def dump(w, h): # u round it, v from below: smooth, pleats towards the top, a little toasted below
    y, x = np.mgrid[0:h, 0:w]; v = y / h; u = x / w; k = np.clip((v - .42) / .3, 0, 1); g = 1 - .16 * k * (np.sin((u * 9 + v * 1.1) * math.tau) * .5 + .5) ** 2; c = rgb('#fdf3df') * g[..., None]; t = np.clip(1 - v / .30, 0, 1)[..., None] * (.55 + .5 * noise(w, h, 7, 14))[..., None]; c = c * (1 - t * .55) + rgb('#dc9a4c') * t * .55; return Image.fromarray(np.clip(c * (.97 + .04 * noise(w, h, 12, 15))[..., None], 0, 255).astype('u1'))
def lant(w, h):
    y, x = np.mgrid[0:h, 0:w]; v = y / h; u = x / w * 10 % 1; g = .84 + .20 * np.exp(-((v - .5) / .28) ** 2) - .20 * np.exp(-(np.minimum(u, 1 - u) / .05) ** 2); a, b = rgb('#c92f22'), rgb('#ff9a4a'); q = np.exp(-((v - .55) / .24) ** 2)[..., None]; p = Paint(w, h, '#ffffff'); p.im = Image.fromarray(np.clip((a + (b - a) * q * .8) * g[..., None], 0, 255).astype('u1'))
    for i in range(4): cloud(p, .125 + i * .25, .50, .066, '#ffe3a0', 5, 1 if i % 2 else -1)
    p.poly([(0, .0), (1, 0), (1, .055), (0, .055)], '#e6b04e'); p.poly([(0, .945), (1, .945), (1, 1), (0, 1)], '#e6b04e'); return p.im
def drumhead(w, h):
    p = Paint(w, h, '#f6e7c4').times(.90 + .12 * strokes(w, h, 500, w * .12, 8, 16, .3, 1.2, .3, 1.)); p.dot(.5, .5, .40, .40, '#b5842f', .9); p.dot(.5, .5, .375, .375, '#f8ecce'); 
    for i in range(3): a = i / 3 * math.tau + .5; q = lambda r, t: (.5 + r * math.cos(t), .5 + r * math.sin(t)); p.poly(np.r_[curve([q(.31, a), q(.29, a + .75), q(.20, a + 1.35), q(.06, a + 1.8)], 30), curve([q(.06, a + 1.8), q(.10, a + 1.1), q(.17, a + .55), q(.31, a)], 30)], ('#c8392c', '#2f7a63', '#e0a23a')[i])
    p.dot(.5, .5, .05, .05, '#c8392c'); return p.im
def scroll(w, h): # once round the roll from left to right, along it from below: hills in mist between two bands of silk
    p = Paint(w, h, '#f7ebce'); p.times(.93 + .08 * strokes(w, h, 900, w * .10, 8, 17, 0., .4, .2, 1.)); x = np.linspace(0, 1, 90); hill = lambda y, a, q: y - a * (.55 + .45 * np.sin(x * math.tau + q)) * (.7 + .3 * np.sin(x * math.tau * 3 + q * 2))
    p.dot(.62, .27, .055, .055, '#d2453a', .9)
    for y, a, q, c, k in ((.60, .26, .4, '#b9cfc6', .8), (.70, .24, 2.6, '#86b0a4', .85), (.80, .16, 4.6, '#4f8a80', .9)): p.poly(np.r_[np.c_[x, hill(y, a, q)], [(1, y + .02), (0, y + .02)]], c, k, 2); p.poly([(0, y - .03), (1, y - .03), (1, y + .06), (0, y + .06)], '#f7ebce', .7, 14)
    for x0, y0, s in ((.18, .30, .05), (.80, .42, .045), (.42, .50, .04)): cloud(p, x0, y0, s, '#4a5560', 4)
    for b in (0, 1): f = (lambda y: 1 - y) if b else (lambda y: y); p.poly([(0, f(0)), (1, f(0)), (1, f(.15)), (0, f(.15))], '#2f6f78'); p.poly([(0, f(.15)), (1, f(.15)), (1, f(.168)), (0, f(.168))], '#e9b352'); [p.dot((i + .5) / 8, f(.075), .024, .024, '#e9b352', .85) for i in range(8)]; [p.dot((i + .5) / 8, f(.075), .012, .012, '#2f6f78') for i in range(8)]
    return p.im
def mask(w, h): # x -.112...112, y .149...-.075 (from above)
    X, Y = lambda x: (x + .112) / .224, lambda y: (.149 - y) / .224; q = lambda P, s=1: [(X(x * s), Y(y)) for x, y in P]; p = Paint(w, h, '#fdf6e8'); o = '#e2763a'
    top = curve([(-.12, .030), (-.075, .050), (-.040, .030), (-.016, .006), (0, -.020), (.016, .006), (.040, .030), (.075, .050), (.12, .030)], 70); p.poly(q(np.r_[top, [(.12, .16), (-.12, .16)]]), o); p.times(.92 + .10 * strokes(w, h, 700, w * .07, 6, 18, 1.4, .5, .2, 1.))
    for s in (-1, 1):
        p.poly(q([(.055, .084), (.066, .120), (.079, .108), (.086, .074)], s), '#4a3036'); p.poly(q([(.062, .082), (.067, .108), (.076, .098), (.079, .076)], s), '#f0b7a4'); e = curve([(.012, -.012), (.028, .017), (.052, .027), (.080, .025), (.094, .036), (.078, .008), (.072, -.006), (.052, -.024), (.030, -.026), (.012, -.012)], 60); p.poly(q(e, s), '#c4322a'); p.line(q([(.030, -.030), (.052, -.029), (.074, -.018)], s), 7, '#e9b352')
        p.line(q([(.030, .044), (.050, .058), (.070, .054)], s), 9, '#fdf6e8'); [p.line(q([(.050, -.032 + .0 * i), (.084, y)], s), 6, '#c4322a', .9) for i, y in enumerate((-.020, -.028))]; p.dot(X(s * .030), Y(-.041), .012, .018, '#c4322a')
    p.poly(q([(0, .078), (.0075, .060), (0, .036), (-.0075, .060)]), '#c4322a'); p.poly(q([(0, .070), (.0035, .060), (0, .046), (-.0035, .060)]), '#f3c766'); 
    for s in (-1, 1): p.line(q([(.011, .036), (.016, .058), (.010, .074)], s), 6, '#f3c766')
    return p.im
def lens(w, h): y, x = np.mgrid[0:h, 0:w]; y, x = y / h, x / w; a, b = rgb('#33262e'), rgb('#a4623e'); c = a + (b - a) * (np.clip(y * 1.15 - .15, 0, 1) ** 1.3)[..., None]; g = np.exp(-(((x - .30) * .8 + (y - .28)) / .06) ** 2) * (np.hypot(x - .33, y - .30) < .26); c = c + g[..., None] * np.array([120, 112, 104]); return Image.fromarray(np.clip(c, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(2))
def petal(w, h): y, x = np.mgrid[0:h, 0:w]; v = y / h; g = .82 + .18 * np.clip(v * 1.6, 0, 1) - .06 * np.exp(-((x / w - .5) / .05) ** 2) * (1 - v); return grey(g * (.95 + .06 * strokes(w, h, 160, h * .4, 4, 19, math.pi / 2, .15, .3, 1.)))
def fold(w, h): y, x = np.mgrid[0:h, 0:w]; s = np.sin((x / w * 18 + .10 * np.sin(y / h * 5)) * math.tau) * .5 + .5; return grey((.80 + .22 * s ** .8) * (.95 + .06 * noise(w, h, 12, 20)))
def cat(w, h): # seen from in front: x -.075...075, y .0625..-.0625
    X, Y = lambda x: .5 + x / .150, lambda y: .5 - y / .125; q = lambda P, s=1: [(X(x * s), Y(y)) for x, y in P]; p = Paint(w, h, '#f0aa62'); p.times(.90 + .13 * strokes(w, h, 1500, h * .10, 4, 21, math.pi / 2, .6, .1, 1.)); L = '#fff6ea'
    p.poly(q(curve([(0, .030), (.009, .008), (.026, -.006), (.046, -.020), (.040, -.050), (0, -.062), (-.040, -.050), (-.046, -.020), (-.026, -.006), (-.009, .008), (0, .030)], 80)), L, blur=3)
    for s in (-1, 1): [p.line(q([(x, .044), (x * .8, .028)], s), 9, '#c9743a', .85) for x in (.008, .021)]; [p.line(q([(.058, y), (.044, y - .002)], s), 8, '#c9743a', .8) for y in (.010, -.002)]; p.line(q([(.014, .0035), (.024, -.0045), (.036, .0025)], s), 7, '#5a3834'); p.dot(X(s * .037), Y(-.013), .035, .030, '#f5a898', .55, 4)
    p.line(q([(0, -.012), (0, -.019)]), 4, '#8a5048'); [p.line(q([(0, -.019), (.006, -.0225), (.012, -.019)], s), 4, '#8a5048') for s in (-1, 1)]; return p.im
def sheet():
    out = Image.new('RGBA', (SIZE * K, SIZE * K), (255, 250, 240, 255))
    for k, (x, y, w, h) in CELL.items(): im = globals()[k](w * K, h * K).convert('RGB'); im.putalpha(int(round(255 * ALPHA.get(k, 1.)))); out.paste(im, (x * K, y * K))
    return out.resize((SIZE, SIZE), Image.LANCZOS)
def write(folder): im = sheet(); im.save(folder + 'wear.webp', quality=84, method=6, exact=True); return im
if __name__ == '__main__': import sys; sheet().convert('RGB').save(sys.argv[1])
