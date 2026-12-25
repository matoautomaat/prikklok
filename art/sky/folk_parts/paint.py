"""WOLKENTUIN - the one sheet of all figures of the lands. Every picture is painted here by sums. Its fourth channel says how much a dot takes
the colour (tone) of whoever wears it: 255 = white paint that is coloured in the game, 0 = its own colour (gold, eyes, ink).
UV(name, u, v): a place in a picture of the sheet, v from the top."""
import math, os, sys, types, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
HERE = os.path.dirname(os.path.abspath(__file__)); SHEET = 2048
# ------------------------------------------------------------------ where everything is: x, y, w, h; faces are 4 x 2 or 2 x 2 pictures
CELLS = dict(p_visitor0=(0, 0, 848, 320), p_visitor1=(848, 0, 848, 320), p_visitor2=(0, 320, 848, 320), p_visitor3=(0, 1088, 848, 320), p_keeper=(848, 1088, 848, 320), # p_: whole people and heads of folk_people.py
             p_princess=(848, 320, 370, 320), p_knight=(1700, 0, 340, 294), p_lady=(256, 1792, 296, 256), p_butler=(552, 1792, 296, 256), hair=(1280, 384, 256, 256), braid=(1536, 384, 256, 256), fur=(1792, 384, 256, 256),
             robe=(0, 640, 1024, 448), jacket=(1024, 640, 512, 448), sleeve=(1536, 640, 512, 448),
             flat=(1920, 1088, 128, 320),
             f_lantern=(0, 1408, 384, 384), f_imp=(384, 1408, 320, 384), scales=(704, 1408, 384, 384), plate=(1088, 1408, 512, 384), steel=(1600, 1408, 448, 384),
             tee=(0, 1792, 256, 256), flower=(1024, 1792, 256, 256), coat=(1280, 1792, 256, 256), wood=(1536, 1792, 256, 256), mist=(1792, 1792, 256, 256))
def UV(name, u, v, m=3): x, y, w, h = CELLS[name]; u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return np.stack([(x + m + np.clip(u, 0, 1) * (w - 2 * m)) / SHEET, (y + m + np.clip(v, 0, 1) * (h - 2 * m)) / SHEET], -1)
FLAT = dict(white=0, gold=1, dark=2, brass=3, red=4, glow=5, ink=6, silver=7) # squares in the column 'flat': 2 x 5
FLATC = ['#FFFFFF', '#F6C95E', '#2A2430', '#B98338', '#C8402E', '#FFF6D8', '#17131F', '#CDD7E2', '#8A5A34', '#FFFFFF']
def flat(name): i = FLAT[name]; x, y, w, h = CELLS['flat']; return np.array([(x + (i % 2 + .5) * 64) / SHEET, (y + (i // 2 + .5) * 64) / SHEET])

hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(h, str) else tuple(h)
GOLD, GOLD2, DEEP = '#E2A93F', '#FBE3A0', '#9A6424'
def smooth(P, n=40):
    P = np.asarray(P, float); m = len(P) - 1; x = np.clip(np.linspace(0, m, n), 0, m - 1e-6); i = x.astype(int); f = (x - i)[:, None]; g = lambda k: P[np.clip(k, 0, m)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
class Cell:
    """a picture being painted, twice as big; x, y in 0..1 of its width and height"""
    def __init__(s, w, h, base='#FFFFFF', tint=True, k=2): s.w, s.h, s.k = w * k, h * k, k; s.im = Image.new('RGB', (s.w, s.h), hexc(base)); s.a = Image.new('L', (s.w, s.h), 255 if tint else 0); s.rng = np.random.default_rng(7)
    def put(s, m, col, tint=False, blur=0, k=1.):
        if blur: m = m.filter(ImageFilter.GaussianBlur(blur * s.k))
        if k < 1: m = m.point(lambda v: int(v * k))
        s.im.paste(hexc(col), (0, 0), m); s.a.paste(255 if tint else 0, (0, 0), m)
    def mask(s): m = Image.new('L', (s.w, s.h)); return m, ImageDraw.Draw(m)
    def P(s, pts): return [(x * s.w, y * s.h) for x, y in pts]
    def poly(s, pts, col, **o): m, d = s.mask(); d.polygon(s.P(pts), fill=255); s.put(m, col, **o)
    def oval(s, x, y, rx, ry, col, **o): m, d = s.mask(); d.ellipse((x * s.w - rx * s.k, y * s.h - ry * s.k, x * s.w + rx * s.k, y * s.h + ry * s.k), fill=255); s.put(m, col, **o)
    def rect(s, x0, y0, x1, y1, col, **o): s.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], col, **o)
    def strokes(s, L, col, w=3., soft=True, **o): # L: lines in points of the picture (0..1); w: thickness in dots, swelling in the middle
        m, d = s.mask()
        for l in L:
            Q = smooth(l) * (s.w, s.h) if len(l) > 2 else np.asarray(l, float) * (s.w, s.h); n = len(Q); T = np.linspace(0, 1, n); r = w * s.k / 2 * (np.sin(np.clip(T * 1.0, 0, 1) * math.pi) ** .45 if soft else np.ones(n)); G = np.gradient(Q, axis=0); G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-6); N = np.c_[-G[:, 1], G[:, 0]] * r[:, None]; d.polygon([tuple(q) for q in np.r_[Q + N, (Q - N)[::-1]]], fill=255)
        s.put(m, col, **o)
    def cloud(s, x, y, r, col=GOLD, w=3., flip=1, tail=1., **o):
        """our own cloud: three curls that roll in and a tail of wind. r: size in dots"""
        def curl(cx, cy, q, a0, turns, d): t = np.linspace(0, 1, 26); a = a0 + d * turns * 2 * math.pi * t; R = q * (1 - .82 * t); return [(x + flip * (cx + R[i] * math.cos(a[i])) * r * s.k / s.w, y + (cy + R[i] * math.sin(a[i])) * r * s.k / s.h) for i in range(26)]
        L = [curl(0, -.36, .46, math.pi * 1.02, 1.35, 1), curl(-.62, .02, .36, math.pi * .55, 1.25, 1), curl(.64, .04, .34, math.pi * .45, 1.25, -1)]
        q = lambda *p: [(x + flip * a * r * s.k / s.w, y + b * r * s.k / s.h) for a, b in p]
        L += [q((-.66, .40), (-.2, .30), (.2, .42), (.62, .40)), q((.62, .40), (1.0 + .3 * tail, .36), (1.3 + .5 * tail, .18), (1.5 + .7 * tail, .30))]; s.strokes(L, col, w, **o)
    def folds(s, n, col='#C9C2DA', w=9, k=.5, y0=.0, y1=1., lean=.03, tint=True, blur=4, crisp=.55): # a soft shade, and in it a clear line with a light beside it, as on the clothes of the village
        for i in range(n):
            x = (i + .5 + s.rng.uniform(-.3, .3)) / n; a, b = s.rng.uniform(y0, y0 + (y1 - y0) * .35), s.rng.uniform(y0 + (y1 - y0) * .6, y1); L = [(x, a), (x + s.rng.uniform(-lean, lean) * .5, (a + b) / 2), (x + s.rng.uniform(-lean, lean), b)]; z = w * s.rng.uniform(.6, 1.4); s.strokes([L], col, z, tint=tint, blur=blur, k=k)
            if crisp and blur >= 3 and sum(hexc(col)) < 720: o = z * s.k / s.w * .30; d = tuple(int(v * .80) for v in hexc(col)); s.strokes([L], d, z * .34, tint=tint, blur=.5, k=k * crisp * 1.5); s.strokes([[(q + o, r) for q, r in L]], '#FFFFFF', z * .24, tint=tint, blur=.6, k=k * crisp * 1.4)
    def grade(s, top, low, y0=0., y1=1.): # colour over the whole picture from top to low, times what is there
        y = np.clip((np.arange(s.h) / s.h - y0) / (y1 - y0), 0, 1)[:, None, None]; a = np.asarray(s.im, float); c = np.array(hexc(top)) * (1 - y) + np.array(hexc(low)) * y; s.im = Image.fromarray((a * c / 255).clip(0, 255).astype('u1'))
    def done(s): q = Image.merge('RGBA', (*s.im.split(), s.a)); w, h = s.w // s.k, s.h // s.k; return Image.merge('RGBA', [c.resize((w, h), Image.LANCZOS) for c in q.split()])

# ------------------------------------------------------------------ faces: the brush of Lan (people_parts/facepaint.py), other eyes, other people
def brush():
    sys.path[:0] = [os.path.join(HERE, '..', 'people_parts')]; h, o = types.ModuleType('head'), types.ModuleType('own'); h.FACE = {'lan': dict(eye=(.0545, 1.3455), ew=.0300, eh=.0235, cell=(-.105, 1.214, .210, .210)), 'bo': dict(eye=(.0500, 1.3635), ew=.0290, eh=.0165, cell=(-.105, 1.222, .210, .210))}
    def line_at(P, t): P = np.asarray(P, 'f8'); n = len(P) - 1; x = np.clip(np.asarray(t) * n, 0, n - 1e-6); i = x.astype(int); f = (x - i)[:, None]; g = lambda k: P[np.clip(k, 0, n)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
    o.line_at = line_at; sys.modules['head'], sys.modules['own'] = h, o; import facepaint; return facepaint
FP = brush(); FP.S = S = 1024; FC = (-.105, 1.214, .210, .210)
face_uv = lambda name, P, i=0: (lambda c, r: UV(name, (np.clip((P[:, 0] - FC[0]) / FC[2], .03, .97)) / c, (np.clip(1 - (P[:, 1] - FC[1]) / FC[3], .03, .97)) / r))(4 if name in ('f_princess', 'f_knight') else 2, 2)
SK = (250, 214, 190); P0 = dict(FP.LOOK['lan'])
WHO = { # eyes: iris from deep to light, ring; the rest is as Lan's unless said
    'f_princess': dict(iris=[(62, 26, 44), (130, 58, 70), (206, 122, 92), (255, 214, 150)], ring=(46, 18, 34), lash=(38, 18, 26), brow=(70, 34, 36), lip=(214, 78, 88), line=(146, 52, 58), beauty=True),
    'f_knight': dict(iris=[(30, 56, 86), (58, 108, 150), (122, 178, 206), (210, 240, 246)], ring=(24, 38, 60), lash=(52, 32, 24), brow=(150, 84, 36), eye=(.046, 1.352), ew=.0215, eh=.0205, thick=1.7, nose=2.),
    'f_woman': dict(iris=[(58, 30, 18), (110, 62, 34), (168, 104, 58), (232, 186, 128)], ring=(40, 22, 16), lash=(34, 22, 24), brow=(64, 42, 34), ew=.0265, eh=.0215),
    'f_man': dict(iris=[(48, 28, 20), (92, 58, 36), (140, 94, 58), (212, 172, 122)], ring=(34, 20, 16), lash=(34, 24, 24), brow=(52, 36, 32), eye=(.048, 1.350), ew=.0240, eh=.0165, thick=1.6, man=True, nose=1.3),
    'f_child': dict(iris=[(50, 28, 20), (110, 66, 38), (176, 114, 66), (240, 200, 150)], ring=(38, 22, 18), lash=(40, 24, 24), brow=(80, 52, 40), eye=(.0545, 1.340), ew=.0300, eh=.0262, thick=.8),
    'f_old': dict(iris=[(52, 40, 34), (98, 82, 66), (150, 130, 104), (220, 206, 180)], ring=(44, 34, 32), lash=(74, 58, 58), brow=(168, 160, 160), eye=(.0500, 1.348), ew=.0235, eh=.0160, thick=1.5, old=True, nose=1.4),
    'f_butler': dict(iris=[(36, 58, 110), (70, 110, 170), (140, 190, 226), (230, 250, 255)], ring=(28, 40, 84), lash=(38, 44, 92), brow=(56, 62, 116), eye=(.048, 1.352), ew=.0240, eh=.0140, thick=1.3, butler=True, ghost=True, nose=1.8, line=(64, 70, 128), lip=(120, 130, 190)),
    'f_lady': dict(iris=[(60, 60, 128), (110, 120, 190), (180, 200, 236), (240, 250, 255)], ring=(48, 48, 108), lash=(60, 58, 118), brow=(98, 98, 158), ew=.0285, eh=.0200, ghost=True, line=(92, 86, 150), lip=(150, 120, 180)),
}
FOUR = ('open', 'shut', 'happy', 'talk'); EIGHT = ('open', 'half', 'shut', 'happy', 'wow', 'angry', 'sad', 'talk')
class Im:
    def __init__(s, im): s.im, s.a = im, Image.new('L', im.size, 255)
    def paste(s, i, at, m): s.im.paste(i, at, m)
class Face(FP.Face):
    def __init__(s, who):
        w = WHO[who]; s.o = w; s.w = 'bo' if w.get('man') or w.get('butler') or w.get('old') or who == 'f_knight' else 'lan'; s.f = dict(eye=w.get('eye', (.0545, 1.3455)), ew=w.get('ew', .0290), eh=w.get('eh', .0225), cell=FC); s.c = {**P0, **{k: v for k, v in w.items() if k in P0}}; s.im = Im(Image.new('RGB', (S, S), (255, 255, 255))); s.clip = None; s.skin = {s.c['shade'], s.c['crease'], s.c['blush'], (238, 120, 104)}
    def paste(s, mask, col, blur=0, k=1., clip=None):
        blur *= S / 2048
        if blur: mask = mask.filter(ImageFilter.GaussianBlur(blur))
        if clip is not None: mask = ImageChops.multiply(mask, clip)
        if k < 1: mask = mask.point(lambda v: int(v * k))
        t = tuple(col) in s.skin; c = tuple(int(min(255, 255 * a / b)) for a, b in zip(col, SK)) if t else tuple(int(a) for a in col)
        s.im.im.paste(Image.new('RGB', (S, S), c), (0, 0), mask); s.im.a.paste(255 if t else 0, (0, 0), mask)
    def stroke(s, pts, width, col, **k): return super().stroke(pts, [w * (S / 2048 if w > 1.5 or True else 1) if isinstance(w, int) else w for w in width], col, **k)
    def brow(s, sg, dy=0., tilt=0., bend=0.):
        ex, ey = s.f['eye']; h = S / FC[3]; t = s.o.get('thick', 1.); g = s.f['eh'] + .012; e = s.f['ew'] / .030; q = [(-.030 * e, g - .006), (-.010 * e, g + .001), (.012 * e, g + .003), (.034 * e, g - .005)]; w = [.0036, .0048, .0040, .0010]
        s.stroke([s.p(sg * (ex + u), ey + v + dy + tilt * (-u / .033) + bend * (1 - (u / .034) ** 2)) for u, v in q], [a * h * t for a in w], s.c['brow'])
    def base(s, blush=1.):
        c = s.c; ex, ey = s.f['eye']; k = S / FC[2]; ny = 1.312; n = s.o.get('nose', 1.); s.oval(s.p(0, 1.425), .10 * k, .030 * k, c['shade'], blur=60, k=.45); s.oval(s.p(0, 1.222), .070 * k, .014 * k, c['shade'], blur=22, k=.8)
        for sg in (-1, 1):
            s.oval(s.p(sg * (ex + .006), ey - .036), .0205 * k, .0100 * k, c['blush'], blur=34, k=(.30 if s.o.get('ghost') else .42 if s.w == 'bo' else .62) * blush); s.oval(s.p(sg * (ex - .030), ey + .004), .0085 * k, .016 * k, c['shade'], blur=20, k=.45)
            if s.w == 'lan' and not s.o.get('ghost'):
                for q in (-.008, 0, .008): x, y = s.p(sg * (ex + .006) + q, ey - .036); s.stroke([(x - 3, y + 7), (x + 4, y - 7)], [3, 6, 3], (238, 120, 104), k=.45)
            if s.o.get('old'): [s.stroke([s.p(sg * (ex + a), ey + b), s.p(sg * (ex + a + d), ey + b + e_)], [3, 7, 3], c['crease'], k=.7) for a, b, d, e_ in ((.028, .004, .012, .005), (.028, -.003, .013, 0), (.026, -.010, .012, -.005))]; s.stroke([s.p(sg * .021, 1.303), s.p(sg * .030, 1.288), s.p(sg * .031, 1.272)], [3, 9, 3], c['crease'], k=.8); s.stroke([s.p(sg * (ex - .018), ey - .026), s.p(sg * ex, ey - .031), s.p(sg * (ex + .018), ey - .026)], [3, 8, 3], c['crease'], k=.6)
        s.oval(s.p(0, 1.2985), .0105 * k * n ** .5, .0042 * k, c['shade'], blur=9, k=.9); s.stroke([s.p(-.0062 * n, ny - .0105), s.p(-.001, ny - .0135 - .001 * n), s.p(.0052 * n, ny - .0112)], [4, 12, 5], c['line'], k=.62, blur=1); s.oval(s.p(.0012, ny + .0025), .0030 * k * n, .0036 * k * n ** .5, (255, 240, 226), blur=6, k=.6)
        if n > 1.6 and not s.o.get('ghost'): s.oval(s.p(0, ny - .002), .013 * k, .010 * k, c['blush'], blur=16, k=.55)
        if s.o.get('beauty'): s.oval(s.p(.0565, 1.300), .0014 * k, .0014 * k, c['lash']); s.oval(s.p(0, 1.398), .0050 * k, .0072 * k, (206, 72, 84)); s.oval(s.p(0, 1.4005), .0024 * k, .0032 * k, (250, 206, 120)) # a small painted flower bud on the forehead
    def mouth(s, kind):
        y = s.o.get('my', 0); super_ = FP.Face.mouth; bo = s.w; s.w = 'lan'; super_(s, kind); s.w = bo
        if s.o.get('beauty') and kind in ('smile', 'frown', 'flat'): k = S / FC[2]; s.stroke([s.p(-.0105, 1.2700), s.p(-.004, 1.2712), s.p(0, 1.2700), s.p(.004, 1.2712), s.p(.0105, 1.2700)], [4, 13, 10, 13, 4], s.c['lip'], k=.75); s.stroke([s.p(-.0085, 1.2672), s.p(0, 1.2636), s.p(.0085, 1.2672)], [5, 20, 5], s.c['lip'], k=.55)
        if s.o.get('butler'): [s.stroke([s.p(sg * .001, 1.2800), s.p(sg * .010, 1.2815), s.p(sg * .019, 1.2790), s.p(sg * .027, 1.2850)], [10, 17, 10, 3], s.c['brow']) for sg in (-1, 1)]
    def full(s, kind):
        b = lambda **k: [s.brow(sg, **k) for sg in (-1, 1)]; e = lambda **k: [s.eye(sg, **k) for sg in (-1, 1)]; s.base(1.25 if kind == 'happy' else .7 if kind in ('angry', 'sad') else 1.); up = .92 if s.w == 'lan' else 1.
        if kind == 'open': e(open_=up); b(); s.mouth('smile')
        if kind == 'half': e(open_=.52, look=(0, -.05)); b(dy=-.0015, tilt=.0015); s.stroke([s.p(-.011, 1.2670), s.p(0, 1.2682), s.p(.012, 1.2655)], [7, 12, 6], s.c['line'])
        if kind == 'shut': [s.shut(sg) for sg in (-1, 1)]; b(dy=-.003); s.mouth('smile')
        if kind == 'happy': [s.shut(sg, True) for sg in (-1, 1)]; b(dy=.004, bend=.002); s.mouth('grin')
        if kind == 'wow': e(wide=1.13, iris=.80); b(dy=.0085, bend=.002); s.mouth('o')
        if kind == 'angry': e(open_=.72, lidtilt=.16, low=.10); b(dy=-.0055, tilt=-.0075); s.mouth('teeth')
        if kind == 'sad': e(open_=.80, lidtilt=-.14, look=(0, -.05), wet=True); b(dy=.003, tilt=.0072); s.mouth('frown')
        if kind == 'talk': e(open_=up); b(dy=.002); s.mouth('grin' if s.o.get('beauty') else 'o' if s.w == 'bo' else 'grin')
        r = Image.new('RGBA', (S, S)); r.paste(s.im.im); m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).rectangle((S * .05, S * .05, S * .95, S * .97), fill=255); m = m.filter(ImageFilter.GaussianBlur(S * .02)); r = Image.composite(s.im.im, Image.new('RGB', (S, S), (255, 255, 255)), m); return Image.merge('RGBA', (*r.split(), Image.composite(s.im.a, Image.new('L', (S, S), 255), m)))
def faces(who):
    x, y, w, h = CELLS[who]; names, c = (EIGHT, 4) if len(who) and w > 700 else (FOUR, 2); a, b = w // c, h // 2; o = Image.new('RGBA', (w, h))
    for i, k in enumerate(names): q = Face(who).full(k); o.paste(Image.merge('RGBA', [z.resize((a, b), Image.LANCZOS) for z in q.split()]), (i % c * a, i // c * b))
    return o
