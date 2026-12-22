"""ECHO ISLES - small life and small things to find: sparrows, butterflies, dragonflies, a hare, a heron, a cat, a tortoise with a present,
a kite, chimes, lanterns, drums, a telescope, porcelain spoons, paper boats, a heap of leaves.

    <python with bpy numpy scipy pillow> alive.py [picture.jpg]     -> web/sky/assets/alive.pack, alive.webp and alive_s.webp (smaller, for phones)
An animal is a few round shapes that flow into each other (a distance field), made into one skin and then into as few triangles as it can bear.
Every point may hang on one hinge: a place, an axis and a channel. alive.js gives every animal four numbers and the graphics card bends it:
a wing, a neck, a leg, a tail. Channels 0-3 turn (radians x weight), 4-7 slide along the axis (metres x weight). Metres; the nose looks to +z.
"""
import os, sys, math, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from pack3d import pack
DST = f'{HERE}/../../web/sky/assets'; R = np.random.default_rng(11); TAU = math.pi * 2
srgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

# ------------------------------------------------------------------ the picture: 6 x 4 cells of 256; on the right the coats of the animals, painted by skin()
S = 256; GRID = np.array([6, 4]); COAT = dict(cat=(4, 0, 1), cat_head=(5, 0, 1), hare=(4, 1, 2), heron=(4, 2, 1), heron_fly=(5, 2, 1), bird=(4, 3, 1), bird_fly=(5, 3, 1)); coats = {} # column, row, how many wide
CELL = {k: (i % 4, i // 4) for i, k in enumerate(['wing_a', 'wing_b', 'wing_c', 'veil', 'fur', 'feather', 'shell', 'china', 'paper', 'kite', 'kite2', 'leaf', 'wood', 'lacquer', 'lamp', 'skin'])}
def soft(seed, q, n=S): g = np.random.default_rng(seed).random((q, q)); return nd.zoom(np.pad(g, 1, mode='wrap'), n / q, order=3)[int(n / q):int(n / q) + n, int(n / q):int(n / q) + n]
def strokes(seed, n, long, thin, lo=.80, hi=1.06, down=True): # hair and feathers: many short lines, a little lighter or darker
    r = np.random.default_rng(seed); im = Image.new('L', (S * 2, S * 2), 235); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random(2) * S * 2; a = r.normal(0, .22) + (math.pi / 2 if down else 0); l = long * r.uniform(.5, 1.2) * 2; v = int(255 * np.clip(r.uniform(lo, hi), 0, 1))
        for ox in (-S * 2, 0, S * 2): d.line([(x + ox, y), (x + ox + math.cos(a) * l, y + math.sin(a) * l)], fill=v, width=thin)
    return np.repeat(np.asarray(im.resize((S, S), Image.LANCZOS), float)[..., None] / 255, 3, 2)
def wing(kind): # half of a butterfly: the body on the left side, x outwards; white where the colour of each one comes
    k = 4; im = Image.new('RGBA', (S * k, S * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im); n = S * k
    def lobe(cx, cy, rx, ry, a, grow, col):
        t = np.linspace(0, TAU, 80); w = 1 + (.10 * np.cos(3 * t + 1) if kind == 2 else .05 * np.cos(2 * t)); x, y = np.cos(t) * rx * w * grow, np.sin(t) * ry * w * grow; c, s = math.cos(a), math.sin(a)
        d.polygon([((cx + p * c - q * s) * n, (cy + p * s + q * c) * n) for p, q in zip(x, y)], fill=col)
    dark = (40, 28, 38, 255); F = [(.44, .32, .47, .25, -.42), (.33, .70, .34, .23, .55)]
    for l in F[::-1]: lobe(*l, 1, dark)
    for l in F[::-1]: lobe(*l, .86 if kind != 1 else .80, (255, 255, 255, 255)); lobe(l[0] - .09, l[1], l[2] * .55, l[3] * .55, l[4], 1, (255, 236, 205, 255))
    for (cx, cy, rx, ry, a) in F:
        for i in range(5): t = -.75 + i * .38; d.line([(cx * n * .18, .5 * n + (cy - .5) * n * .3), ((cx + math.cos(t + a) * rx * .84) * n, (cy + math.sin(t + a) * ry * .84) * n)], fill=(70, 48, 58, 255), width=7)
        m = 6
        for i in range(m): t = a - 1.0 + i * 2.0 / (m - 1); x, y = cx + math.cos(t) * rx * .925, cy + math.sin(t) * ry * .925; r = .013; d.ellipse([(x - r) * n, (y - r) * n, (x + r) * n, (y + r) * n], fill=(255, 250, 240, 255))
    if kind != 0: # an eye on the wings
        for x, y, r in ((.60, .25, .075), (.42, .74, .06)): 
            for q, c in ((1, dark), (.74, (255, 220, 120, 255) if kind == 1 else (120, 190, 255, 255)), (.42, dark), (.16, (255, 255, 255, 255))): d.ellipse([(x - r * q) * n, (y - r * q) * n, (x + r * q) * n, (y + r * q) * n], fill=c)
    return np.asarray(im.resize((S, S), Image.LANCZOS), float) / 255
def draw(f, k=3, bg=(255, 255, 255, 255)): im = Image.new('RGBA', (S * k, S * k), bg); f(ImageDraw.Draw(im), S * k); return np.asarray(im.resize((S, S), Image.LANCZOS), float) / 255
def cloudlet(d, x, y, r, col, w): # the curl of a lucky cloud
    for q, a0, a1 in ((1, 150, 420), (.55, 200, 520)): d.arc([x - r * q, y - r * q, x + r * q, y + r * q], a0, a1, fill=col, width=w)
def sheet():
    A = np.ones((S * 4, S * 6, 4))
    def put(k, a):
        x, y = CELL[k]; w = a.shape[1]; A[y * S:y * S + S, x * S:x * S + w, :a.shape[2]] = np.clip(a, 0, 1)
    for i, k in enumerate(('wing_a', 'wing_b', 'wing_c')): put(k, wing(i))
    def veil(d, n):
        for cy, ry, l in ((.27, .10, .92), (.68, .13, .86)):
            t = np.linspace(0, TAU, 60); pts = [((.03 + l * (.5 - .5 * math.cos(a)) if a < math.pi else .03 + l * (.5 - .5 * math.cos(a))) * n, (cy + math.sin(a) * ry * (.45 + .55 * (.5 - .5 * math.cos(a)))) * n) for a in t]
            d.polygon(pts, fill=(226, 244, 250, 255), outline=(66, 92, 110, 255), width=9)
            for i in range(9): x = .10 + i * .095 * l; d.line([(x * n, (cy - ry * .55) * n), ((x + .06) * n, (cy + ry * .55) * n)], fill=(140, 176, 192, 255), width=4)
            d.line([(.03 * n, cy * n), ((.03 + l * .97) * n, (cy - ry * .2) * n)], fill=(66, 92, 110, 255), width=8); d.rectangle([(l * .86) * n, (cy - ry * .72) * n, (l * .94) * n, (cy - ry * .42) * n], fill=(40, 52, 66, 255))
    put('veil', draw(veil, 3, (226, 244, 250, 0))); x, y = CELL['veil']; A[y * S + 226:y * S + S, x * S + 226:x * S + S] = 1 # the plain corner: only the colours of the points
    put('fur', strokes(3, 5200, 13, 3)); put('feather', strokes(4, 2600, 22, 5, .74, 1.08))
    y, x = np.mgrid[0:S, 0:S] / S * 2 - 1 # the shell from above: a row of plates along the back, plates beside it, a rim
    P = np.array([[0, -.62], [0, -.2], [0, .22], [0, .62], [-.52, -.45], [-.6, 0], [-.52, .45], [.52, -.45], [.6, 0], [.52, .45]] + [[math.sin(a) * .97, math.cos(a) * .97] for a in np.arange(16) / 16 * TAU])
    D = np.sort(np.stack([np.hypot(x - a, y - b) for a, b in P]), 0); e = smooth(D[1] - D[0], .015, .07)[..., None]; ring = (.86 + .14 * np.sin(D[0] * 62))[..., None]; core = smooth(D[0], .22, .04)[..., None]
    put('shell', (srgb('#4d3a24') * (1 - e) + (srgb('#94713a') * (1 - core) + srgb('#d9b566') * core) * ring * e) * (.9 + .2 * soft(8, 9)[..., None]))
    def china(d, n):
        b = (44, 84, 168, 255); d.rectangle([0, 0, n, n], fill=(250, 251, 252, 255)); d.line([(0, n * .06), (n, n * .06)], fill=b, width=14); d.line([(0, n * .94), (n, n * .94)], fill=b, width=14)
        for i in range(12): a = i / 12 * TAU; d.ellipse([n * (.5 + .20 * math.cos(a)) - 34, n * (.5 + .20 * math.sin(a)) - 34, n * (.5 + .20 * math.cos(a)) + 34, n * (.5 + .20 * math.sin(a)) + 34], outline=b, width=9)
        d.ellipse([n * .5 - 50, n * .5 - 50, n * .5 + 50, n * .5 + 50], fill=b)
        for px, py in ((.18, .2), (.82, .2), (.18, .8), (.82, .8)): cloudlet(d, px * n, py * n, 60, b, 11)
    put('china', draw(china)); f = soft(21, 24)[..., None]
    def paper(d, n):
        for a in ((0, 0, n, n), (n, 0, 0, n), (n / 2, 0, n / 2, n), (0, n / 2, n, n / 2)): d.line(a, fill=(222, 214, 196, 255), width=7)
    put('paper', draw(paper, 3, (252, 247, 234, 255)) * np.r_[.97, .97, .97, 1] + np.concatenate([f * .05, f * .05, f * .05, f * 0], 2))
    def kite(d, n): # a cloud swallow from above, wings to both sides, on two cells
        n2 = n; red, gold, ink, jade = (214, 62, 50, 255), (248, 190, 74, 255), (52, 40, 54, 255), (70, 160, 140, 255)
        def half(s):
            X = lambda u: n2 * (1 + s * u); wing_ = [(X(0), n * .16), (X(.30), n * .10), (X(.66), n * .06), (X(.97), n * .16), (X(.80), n * .34), (X(.42), n * .52), (X(.10), n * .60), (X(0), n * .62)]
            d.polygon(wing_, fill=red); d.line(wing_, fill=ink, width=12); tail = [(X(0), n * .60), (X(.10), n * .60), (X(.34), n * .97), (X(.06), n * .80), (X(0), n * .78)]; d.polygon(tail, fill=ink)
            d.polygon([(X(.12), n * .20), (X(.62), n * .13), (X(.80), n * .19), (X(.60), n * .29), (X(.14), n * .42)], fill=gold)
            for u, v, r in ((.30, .27, .055), (.50, .22, .045), (.67, .19, .03)): d.ellipse([X(u) - r * n, v * n - r * n, X(u) + r * n, v * n + r * n], fill=red, outline=ink, width=8)
            cloudlet(d, X(.24), n * .47, .05 * n, gold, 10); d.ellipse([X(.055) - .028 * n, .13 * n - .028 * n, X(.055) + .028 * n, .13 * n + .028 * n], fill=(255, 255, 255, 255), outline=ink, width=9)
        d.ellipse([n2 - .12 * n, .02 * n, n2 + .12 * n, .28 * n], fill=jade, outline=ink, width=10); half(1); half(-1); d.ellipse([n2 - .075 * n, .16 * n, n2 + .075 * n, .66 * n], fill=jade, outline=ink, width=9)
        for i in range(4): d.arc([n2 - .06 * n, (.24 + i * .09) * n, n2 + .06 * n, (.34 + i * .09) * n], 10, 170, fill=gold, width=9)
    k = 3; im = Image.new('RGBA', (S * 2 * k, S * k), (0, 0, 0, 0)); kite(ImageDraw.Draw(im), S * k); put('kite', np.asarray(im.resize((S * 2, S), Image.LANCZOS), float) / 255)
    def leaf(d, n):
        t = np.linspace(0, TAU, 90); r = .44 * (1 - .30 * np.abs(np.sin(2.5 * t)) ** .7); d.polygon([((.5 + math.sin(a) * q) * n, (.5 - math.cos(a) * q) * n) for a, q in zip(t, r)], fill=(255, 255, 255, 255))
        for i in range(5): a = i / 5 * TAU; d.line([(n / 2, n / 2), (n * (.5 + math.sin(a + TAU / 10 * 0) * .36), n * (.5 - math.cos(a) * .36))], fill=(196, 176, 160, 255), width=9)
    put('leaf', draw(leaf, 3, (255, 255, 255, 0))); g = strokes(6, 900, 90, 5, .72, 1.05)
    put('wood', g * (.92 + .1 * soft(30, 6)[..., None]))
    def lacquer(d, n):
        d.rectangle([0, 0, n, n], fill=(196, 48, 40, 255)); o = (240, 184, 84, 255)
        for v in (.08, .92): d.line([(0, v * n), (n, v * n)], fill=o, width=16)
        for i in range(4): cloudlet(d, (.125 + i * .25) * n, .5 * n, .075 * n, o, 12); d.ellipse([(.25 * i) * n - 14, .24 * n - 14, .25 * i * n + 14, .24 * n + 14], fill=o); d.ellipse([(.25 * i) * n - 14, .76 * n - 14, .25 * i * n + 14, .76 * n + 14], fill=o)
    put('lacquer', draw(lacquer))
    v = np.linspace(-1, 1, S)[:, None, None]; u = np.linspace(-1, 1, S)[None, :, None]; lampc = srgb('#ffe9b8') * (1 - .22 * np.abs(v) ** 2 - .12 * u ** 2) * (.95 + .08 * soft(40, 12)[..., None])
    def bars(d, n):
        for i in range(1, 3): d.line([(i / 3 * n, 0), (i / 3 * n, n)], fill=(120, 84, 54, 255), width=9); 
        for i in range(1, 4): d.line([(0, i / 4 * n), (n, i / 4 * n)], fill=(120, 84, 54, 255), width=9)
    b = draw(bars, 3, (255, 255, 255, 0)); put('lamp', lampc * (1 - b[..., 3:]) + b[..., :3] * b[..., 3:])
    r = np.hypot(x, y)[..., None]; sk = srgb('#f3e3c4') * (1 - .12 * smooth(r, .3, .95)) * (.94 + .1 * soft(50, 10)[..., None])
    def swirl(d, n):
        for i in range(3): a = i / 3 * TAU; X, Y = n * (.5 + .17 * math.cos(a)), n * (.5 + .17 * math.sin(a)); d.arc([X - .15 * n, Y - .15 * n, X + .15 * n, Y + .15 * n], math.degrees(a) - 60, math.degrees(a) + 170, fill=(176, 52, 42, 255), width=30)
        d.ellipse([.07 * n, .07 * n, .93 * n, .93 * n], outline=(176, 52, 42, 255), width=18)
        for i in range(24): a = i / 24 * TAU; d.ellipse([n * (.5 + .485 * math.cos(a)) - 9, n * (.5 + .485 * math.sin(a)) - 9, n * (.5 + .485 * math.cos(a)) + 9, n * (.5 + .485 * math.sin(a)) + 9], fill=(92, 60, 36, 255))
    q = draw(swirl, 3, (255, 255, 255, 0)); put('skin', sk * (1 - q[..., 3:]) + q[..., :3] * q[..., 3:])
    for k, a in coats.items(): x, y, n = COAT[k]; A[y * S:y * S + S, x * S:(x + n) * S, :3] = a
    im = np.clip(A * 255, 0, 255).astype('u1'); a = im[..., 3] > 100 # colour runs on a little past every edge, or a dark or white line shows
    for c in range(3): ix = nd.distance_transform_edt(~a, return_distances=False, return_indices=True); im[..., c] = im[..., c][ix[0], ix[1]]
    return Image.fromarray(im, 'RGBA')

# ------------------------------------------------------------------ shapes
class Thing: # points, normals, places in the picture, colours, hinges
    def __init__(s, name): s.name, s.V, s.N, s.U, s.C, s.J, s.W, s.F, s.n, s.H, s.tri = name, [], [], [], [], [], [], [], 0, [dict(p=[0, 0, 0], a=[0, 1, 0], c=0)], 0
    def hinge(s, p, a, c): a = np.asarray(a, float) / np.linalg.norm(a); s.H.append(dict(p=[round(float(q), 4) for q in p], a=[round(float(q), 4) for q in a], c=c)); return len(s.H) - 1
    def add(s, V, N, U, C, F, h=0, w=0.): # h: which hinge, w: how much (a number, or one for each point)
        V = np.asarray(V, float); n = len(V); s.V.append(V); s.N.append(unit(np.broadcast_to(np.asarray(N, float), V.shape))); s.U.append(np.broadcast_to(np.asarray(U, float), (n, 2))); s.C.append(np.broadcast_to(np.asarray(C, float), V.shape)); s.J.append(np.broadcast_to(np.asarray(h), n)); s.W.append(np.broadcast_to(np.asarray(w, float), n)); s.F.append(np.asarray(F, int) + s.n); s.n += n
    def uv(s, cell, q): c = CELL[cell]; q = np.clip(np.asarray(q, float), .012, .988); return (q + [c[0], c[1]]) / GRID
    PLAIN = property(lambda s: (np.array([.94, .94]) + CELL['veil']) / GRID)
    def plate(s, P, cell, q, col='#ffffff', N=None, h=0, w=0., F=None): # a flat or bent leaf: rows of points
        P = np.asarray(P, float); a, b = P.shape[:2]; F = [t for i in range(a - 1) for j in range(b - 1) for t in ([i * b + j, i * b + j + 1, (i + 1) * b + j], [i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j])]
        s.add(P.reshape(-1, 3), (0, 1, 0) if N is None else N, s.uv(cell, np.asarray(q, float).reshape(-1, 2)) if cell else s.PLAIN, srgb(col) if isinstance(col, str) else col, F, h, w)
    def tube(s, path, r, col, seg=4, cell=None, h=0, w=0., cap=True, tile=(1, 1)):
        p = np.asarray(path, float); r = np.broadcast_to(np.asarray(r, float), len(p)); t = unit(np.gradient(p, axis=0)); up = np.where(np.abs(t[:, 1:2]) > .9, [[0, 0, 1.]], [[0, 1., 0]]); a = unit(np.cross(up, t)); b = np.cross(t, a); k = seg + 1 if cell else seg; an = np.arange(k) / seg * TAU
        N = a[:, None] * np.cos(an)[None, :, None] + b[:, None] * np.sin(an)[None, :, None]; V = p[:, None] + N * r[:, None, None]; F = []
        for i in range(len(p) - 1):
            for j in range(seg): q, u, v, x = i * k + j, i * k + (j + 1) % k, (i + 1) * k + j, (i + 1) * k + (j + 1) % k; F += ([] if r[i] < 1e-6 else [[q, u, v]]) + ([] if r[i + 1] < 1e-6 else [[u, x, v]])
        U = s.PLAIN if not cell else s.uv(cell, np.stack(np.broadcast_arrays(an[None] / TAU * tile[0], np.linspace(0, tile[1], len(p))[:, None]), -1).reshape(-1, 2)); C = np.repeat(np.array([srgb(c) if isinstance(c, str) else c for c in col]), k, 0) if isinstance(col, (list, tuple)) else srgb(col) if isinstance(col, str) else col
        s.add(V.reshape(-1, 3), N.reshape(-1, 3), U, C, F, h, np.repeat(np.asarray(w, float), k) if np.ndim(w) else w)
        if cap: 
            for e, q in ((0, -1), (len(p) - 1, 1)):
                if r[e] > .004: s.add(np.r_[p[e:e + 1], V[e]], t[e] * q, s.PLAIN, C if np.ndim(C) < 2 else C[e * k], [[0, 1 + (j + 1) % k, 1 + j][::q] for j in range(seg)], h, np.asarray(w, float)[e] if np.ndim(w) else w)
    def ball(s, c, r, col, seg=6, rows=4, h=0, w=0., cell=None): # an ellipsoid
        v = np.linspace(0, math.pi, rows + 1); a = np.arange(seg) / seg * TAU; N = np.stack([np.sin(v)[:, None] * np.cos(a), np.repeat(np.cos(v)[:, None], seg, 1), np.sin(v)[:, None] * np.sin(a)], -1); r = np.broadcast_to(np.asarray(r, float), 3); F = []
        for i in range(rows):
            for j in range(seg): p, q, x, y = i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg; F += ([] if i == 0 else [[p, q, x]]) + ([] if i == rows - 1 else [[q, y, x]])
        s.add((N * r + c).reshape(-1, 3), (N / r).reshape(-1, 3), s.PLAIN, srgb(col) if isinstance(col, str) else col, F, h, w)
    def disc(s, c, r, cell, col='#ffffff', seg=12, h=0, w=0., N=(0, 1, 0)):
        a = np.arange(seg) / seg * TAU; V = np.r_[[c], np.c_[c[0] + np.cos(a) * r, np.repeat(c[1], seg), c[2] + np.sin(a) * r]]; s.add(V, N, s.uv(cell, np.r_[[[.5, .5]], np.c_[.5 + np.cos(a) * .49, .5 + np.sin(a) * .49]]) if cell else s.PLAIN, srgb(col), [[0, 1 + (j + 1) % seg, 1 + j] for j in range(seg)], h, w)
    def box(s, c, half, col, cell=None, h=0, w=0., open_=''):
        for ax in range(3):
            for q in (1, -1):
                if f'{"xyz"[ax]}{"+" if q > 0 else "-"}' in open_: continue
                n = np.zeros(3); n[ax] = q; u, v = np.eye(3)[(ax + 1) % 3], np.eye(3)[(ax + 2) % 3]
                if ax == 0: u, v = v, u # height goes down the picture
                P = np.array([np.asarray(c, float) + n * half[ax] + u * a * half[np.argmax(u)] + v * b * half[np.argmax(v)] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); F = [[0, 1, 2], [0, 2, 3]]; f = np.cross(P[1] - P[0], P[2] - P[0]) @ n > 0; Q = np.array([[0, 1], [1, 1], [1, 0], [0, 0]], float) if ax != 1 else np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
                if ax == 2: Q = np.array([[0, 1], [1, 1], [1, 0], [0, 0]], float)
                s.add(P, n, s.uv(cell, Q) if cell else s.PLAIN, (srgb(col) if isinstance(col, str) else col) * (1 if q > 0 or ax != 1 else .7), F if f else [x[::-1] for x in F], h, w)
    def done(s):
        V = np.concatenate(s.V); F = np.concatenate(s.F); w = np.clip(np.concatenate(s.W), -1, 1); J = np.concatenate(s.J); H = list(s.H)
        neg = w < 0 # a weight in the pack is 0..1: who bends the other way gets the same hinge turned round
        if neg.any(): m = {j: len(H) + i for i, j in enumerate(np.unique(J[neg]))}; H += [dict(H[j], a=[-x for x in H[j]['a']]) for j in np.unique(J[neg])]; J = np.where(neg, np.vectorize(lambda j: m.get(j, j))(J), J)
        w = np.abs(w); print(f'{s.name:10s} {len(F):5d} triangles {len(V):5d} points')
        return dict(name=s.name, V=V, N=np.concatenate(s.N), U=np.concatenate(s.U), C=np.c_[np.concatenate(s.C), np.ones(len(V))], F=F, J=np.c_[J, J, 0 * J, 0 * J], W=np.c_[w, 1 - w, 0 * w, 0 * w]), H

HAIR = dict(fur=strokes(3, 5200, 13, 3)[..., 0], feather=strokes(4, 2600, 22, 5, .74, 1.08)[..., 0], shell=np.ones((S, S)))
# ---- a skin round round shapes. E(c, r, col, turn) an ellipsoid; K(a, b, ra, rb, col) a bone with two thicknesses
def E(c, r, col, rx=0., ry=0., rz=0.):
    def Rm(ax, a): c_, s_ = math.cos(a), math.sin(a); m = np.eye(3); i, j = [(1, 2), (2, 0), (0, 1)][ax]; m[i, i] = m[j, j] = c_; m[i, j] = -s_; m[j, i] = s_; return m
    M = Rm(1, ry) @ Rm(0, rx) @ Rm(2, rz); c = np.asarray(c, float); r = np.broadcast_to(np.asarray(r, float), 3)
    def f(p): q = (p - c) @ M; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r ** 2, axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f, srgb(col), (c - max(r), c + max(r))
def K(a, b, ra, rb, col, flat=None): # flat: [axis, how thin]
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; l = d @ d
    def f(p):
        t = np.clip((p - a) @ d / l, 0, 1); q = p - a - t[..., None] * d
        if flat: q = q.copy(); q[..., flat[0]] /= flat[1]
        return np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t)
    m = max(ra, rb); return f, srgb(col), (np.minimum(a, b) - m, np.maximum(a, b) + m)
def field(L, k):
    fs = [q[0] for q in L]
    def f(p): d = np.stack([g(p) for g in fs]); m = d.min(0); return m - k * np.log(np.exp(-(d - m) / k).sum(0)), d
    return f
def unfold(V, F, W, H, pad=3): # the skin in pieces that look the same way (six ways), laid side by side on W x H dots, as large as it goes
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ax = np.abs(n).argmax(1); way = ax * 2 + (n[np.arange(len(F)), ax] > 0); e = {}
    for i, t in enumerate(F):
        for a, b in ((0, 1), (1, 2), (2, 0)): e.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(i)
    near = [(l[0], l[1]) for l in e.values() if len(l) == 2]
    for _ in range(3): # a lonely triangle goes along with its neighbours, if it does not lie too crooked for that
        for i in range(len(F)):
            o = [way[b if a == i else a] for a, b in near if i in (a, b)]
            if len(o) > 1 and max(o.count(k) for k in o) > 1 and way[i] not in o: k = max(o, key=o.count); way[i] = k if n[i, k // 2] * (1 if k % 2 else -1) > .3 * np.linalg.norm(n[i]) else way[i]
    j = np.array([p for p in near if way[p[0]] == way[p[1]]]); lab = connected_components(coo_matrix((np.ones(len(j)), (j[:, 0], j[:, 1])), (len(F), len(F))), directed=False)[1]
    P = np.array([V[t][:, [k for k in range(3) if k != w // 2]] for t, w in zip(F, way)]); C = []
    for k in range(lab.max() + 1):
        m = lab == k; o = P[m].reshape(-1, 2); lo = o.min(0); s = np.ptp(o, axis=0); turn = s[1] > s[0]; P[m] = (P[m] - lo)[..., ::-1] if turn else P[m] - lo; C.append((m, s[::-1] if turn else s))
    C.sort(key=lambda c: -c[1][1]); at, scale = None, 4000.
    while at is None:
        x = y = row = 0; at = []
        for _, s in C:
            w, h = s * scale + 2 * pad
            if x + w > W: x, y, row = 0, y + row, 0
            if w > W or y + h > H: at = None; break
            at.append((x + pad, y + pad)); x += w; row = max(row, h)
        scale *= .98 if at is None else 1
    for (m, _), o in zip(C, at): P[m] = P[m] * scale + o
    print(f'  {len(C)} pieces, {scale / 100:.1f} dots a centimetre'); return P / [W, H]
def skin(T, L, tris, k=.01, step=None, cell='fur', paint=None, hang=None, tile=.35, dark=.55): # L: the shapes; paint(p, n, c) -> c; hang(p) -> (hinge, weight)
    import bpy
    lo, hi = np.min([q[2][0] for q in L], 0) - .02, np.max([q[2][1] for q in L], 0) + .02; h = step or (hi - lo).max() / 64; n = np.ceil((hi - lo) / h).astype(int) + 1; f = field(L, k)
    G = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1); D = f(G)[0]; s = D < 0 # surface nets: one point in every small cube the skin goes through
    c = np.stack([s[i:n[0] - 1 + i, j:n[1] - 1 + j, m:n[2] - 1 + m] for i in (0, 1) for j in (0, 1) for m in (0, 1)]).sum(0); on = (c > 0) & (c < 8); ix = -np.ones(on.shape, int); ix[on] = np.arange(on.sum()); V = lo + (np.argwhere(on) + .5) * h
    grad = lambda p, e=h * .5: np.stack([f(p + d)[0] - f(p - d)[0] for d in np.eye(3) * e], -1)
    for _ in range(4): g = grad(V); V = V - unit(g) * f(V)[0][:, None]
    F = []
    for ax in range(3): # a square for every edge that goes in or out
        a = np.moveaxis(s, ax, 0); q = np.moveaxis(ix, ax, 0); e = a[:-1, 1:-1, 1:-1] != a[1:, 1:-1, 1:-1]; i, j, m = np.nonzero(e); Q = np.stack([q[i, j, m], q[i, j + 1, m], q[i, j + 1, m + 1], q[i, j, m + 1]], 1); fl = a[i, j + 1, m + 1] ^ (ax == 1); Q[~fl] = Q[~fl][:, ::-1]; F.append(Q)
    F = np.concatenate(F); F = F[(F >= 0).all(1)]; me = bpy.data.meshes.new('a'); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('t', 'TRIANGULATE'); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (len(F) * 2)); m.use_symmetry = False; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.array([v.co for v in me.vertices]); F = np.array([list(t.vertices) for t in me.polygons]); bpy.data.objects.remove(o)
    N = unit(grad(V)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); wrong = (c * N[F].mean(1)).sum(1) < 0; F[wrong] = F[wrong][:, ::-1]; print(f'{T.name:10s} turned {wrong.sum()} of {len(F)}'); size = (hi - lo).max(); base = np.array([q[1] for q in L]).T
    def coat(p, n): # the colour of the skin at these places: whose shape it is, the marks, hair along it, darker in the folds and below
        d = f(p)[1]; w = np.exp(-np.maximum(d - d.min(0), 0) / (k * .9)); C = (base @ w / w.sum(0)).T; C = paint(p, n, C) if paint else C; ao = np.ones(len(p))
        for q in (.03, .07, .14): ao -= np.clip(q * size - f(p + n * q * size)[0], 0, None) / (q * size) * .22
        a = np.abs(n); q = np.where(a[:, 0:1] > .6, p[:, [2, 1]], np.where(a[:, 1:2] > .6, p[:, [0, 2]], p[:, [0, 1]])) / tile; ix = (q % 1 * S).astype(int) % S; hair = HAIR[cell][ix[:, 1], ix[:, 0]][:, None]
        return np.clip(C * hair * (np.clip(ao, 0, 1) * (1 - .28 * smooth(-n[:, 1], -.1, .9)))[:, None] ** (dark * 1.6), 0, 1)
    if T.name not in COAT: C = coat(V, N); T.add(V, N, T.PLAIN, C, F, *(hang(V) if hang else (0, 0.))); return V
    x, y, wide = COAT[T.name]; W, H = S * wide, S; q = unfold(V, F, W, H); at = np.full((H, W, 3), np.nan); nn = np.zeros((H, W, 3))
    for t, uv in zip(F, q): # every dot of the cell gets its place on the skin
        a, b_, c = uv * [W, H]; x0, y0 = np.maximum(np.floor(uv.min(0) * [W, H]) - 1, 0).astype(int); x1, y1 = np.minimum(np.ceil(uv.max(0) * [W, H]) + 1, [W - 1, H - 1]).astype(int); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); D = (b_[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b_[1] - a[1])
        if abs(D) < 1e-9: continue
        u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / D; v = ((b_[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b_[1] - a[1])) / D; m = (u > -.02) & (v > -.02) & (u + v < 1.02); j, i = np.nonzero(m); B = np.stack([1 - u[m] - v[m], u[m], v[m]], 1); at[j + y0, i + x0] = B @ V[t]; nn[j + y0, i + x0] = B @ N[t]
    on = ~np.isnan(at[..., 0]); p = at[on]; n = unit(nn[on])
    for _ in range(2): p = p - unit(grad(p)) * f(p)[0][:, None]
    out = np.zeros((H, W, 3)); out[on] = coat(p, unit(grad(p))); ix = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); coats[T.name] = out[ix[0], ix[1]]
    key, inv = np.unique(np.c_[F.reshape(-1), np.round(q.reshape(-1, 2) * 4096)].astype(int), axis=0, return_inverse=True); vi = key[:, 0]; T.add(V[vi], N[vi], (key[:, 1:] / 4096 * [wide, 1] + [x, y]) / GRID, (1, 1, 1), inv.reshape(-1, 3), *[h[vi] if np.ndim(h) else h for h in (hang(V) if hang else (0, 0.))]); return V
def eye(T, at, r, side, h=0, w=0., ring=None, col='#17120f'): # a round black eye with a small light in it
    at = np.asarray(at, float); T.ball(at, (r * .7, r, r), col, 6, 4, h, w); T.ball(at + [side * r * .5, r * .42, r * .42], r * .34, '#ffffff', 4, 2, h, w)
    if ring: T.ball(at - [side * r * .22, 0, 0], (r * .7, r * 1.28, r * 1.28), ring, 6, 4, h, w)
sides = lambda f: [f(1), f(-1)]

# ------------------------------------------------------------------ who there is
def sparrow(fly=False): # a tree sparrow: red-brown cap, white cheek with a black spot, black bib
    T = Thing('bird_fly' if fly else 'bird'); up = .0 if fly else .085; peck = T.hinge((0, .03, .005), (1, 0, 0), 0); L = [E((0, up, 0), (.041, .038, .066), '#d8c7ad', -.32), E((0, up + .043, .058), (.031, .030, .032), '#8a4a2c'), K((0, up + .002, -.05), (0, up - .008, -.125), .021, .013, '#6f5138', (1, .42)), E((0, up - .004, .03), (.034, .034, .036), '#e6dac6')]
    if not fly: L += sides(lambda s: E((s * .034, up + .006, -.012), (.013, .027, .060), '#8b6040', -.30))
    def paint(p, n, c):
        y, z = p[:, 1] - up, p[:, 2]; back = smooth(n[:, 1], .0, .5) * smooth(z, .05, .03); c = c * (1 - back[:, None]) + srgb('#80543a') * back[:, None]; line = back * (np.sin(p[:, 0] * 420) > .3); c = c * (1 - .5 * line[:, None])
        head = z > .034; ch = head * smooth(np.abs(p[:, 0]), .014, .022) * smooth(y, .052, .044); c = c * (1 - ch[:, None]) + srgb('#fbf7ee') * ch[:, None]; sp = smooth(np.hypot(y - .036, z - .055), .013, .007) * (np.abs(p[:, 0]) > .02); c = c * (1 - sp[:, None]) + srgb('#2a201c') * sp[:, None]
        bib = head * smooth(np.abs(p[:, 0]), .017, .009) * smooth(y, .038, .03) * smooth(z, .055, .066); return c * (1 - bib[:, None]) + srgb('#2a201c') * bib[:, None]
    hang = (lambda p: (peck, 1.0)) if not fly else None; skin(T, L, 150 if not fly else 110, .008, .006, 'feather', paint, hang, .12)
    for s in (1, -1): eye(T, (s * .0255, up + .050, .070), .0062, s, peck, 0 if fly else 1.)
    T.tube([(0, up + .040, .084), (0, up + .036, .106)], [.009, 0], '#3a322e', 4, h=peck, w=0 if fly else 1., cap=False)
    if fly:
        for s in (1, -1): # a wing in three pieces: it bends more at its end
            h = T.hinge((s * .03, up + .018, 0), (0, 0, s), 0); X = np.array([.02, .09, .165, .225]); P = [[(s * x, up + .018, a), (s * x, up + .018, b)] for x, a, b in zip(X, (.036, .044, .030, -.005), (-.050, -.062, -.058, -.034))]; q = [[(a, .1), (a, .9)] for a in (.1, .4, .7, .9)]; T.plate(P, 'feather', q, np.array([srgb(c) for c in ('#8b6040', '#5e4330', '#a5784f', '#4c3728', '#8b6040', '#3e2e24', '#6a4c36', '#352820')]), h=h, w=np.repeat([.7, .85, 1, 1], 2))
    else:
        for s in (1, -1): T.tube([(s * .016, .055, .0), (s * .018, .004, .008)], .0032, '#b5866a', 3, cap=False); T.tube([(s * .018, .004, -.008), (s * .018, .003, .024)], .003, '#b5866a', 3, cap=False)
    return T.done()

def butterfly(k):
    T = Thing('fly_' + 'abc'[k]); T.tube([(0, 0, -.036), (0, .002, -.01), (0, .003, .014), (0, .004, .034)], [.002, .0052, .0062, .0045], '#3a2a30', 4)
    for s in (1, -1): h = T.hinge((0, .004, 0), (0, 0, s), 0); T.plate([[(s * .002, .004, .062), (s * .092, .004, .062)], [(s * .002, .004, -.058), (s * .092, .004, -.058)]], ['wing_a', 'wing_b', 'wing_c'][k], [[(0.02, 0), (1, 0)], [(0.02, 1), (1, 1)]], h=h, w=1.); T.tube([(0, .006, .034), (s * .014, .02, .058)], .0011, '#3a2a30', 3, cap=False)
    return T.done()
def dragonfly():
    T = Thing('dragon'); T.tube([(0, 0, .046), (0, 0, .032), (0, .002, .012), (0, 0, -.012), (0, -.002, -.04), (0, -.002, -.118)], [.006, .013, .013, .008, .005, .004], ['#ffffff', '#dff2ff', '#cfe6f2', '#ffffff', '#ffffff', '#8aa0b0'], 5)
    for s in (1, -1): T.ball((s * .008, .003, .042), .0085, '#3b2f48', 5, 3); h = T.hinge((0, .010, .006), (0, 0, s), 0); T.plate([[(s * .004, .012, .044), (s * .122, .012, .044)], [(s * .004, .012, -.046), (s * .122, .012, -.046)]], 'veil', [[(.02, 0), (.98, 0)], [(.02, .86), (.98, .86)]], h=h, w=1.)
    return T.done()

def hare(): # sits; channels: 0 front legs, 1 hind legs, 2 ears, 3 head
    T = Thing('hare'); a, b, c, d = '#a87c50', '#c79c6c', '#f3e9d8', '#8a6440'; H = dict(front=T.hinge((0, .17, .13), (1, 0, 0), 0), hind=T.hinge((0, .15, -.10), (1, 0, 0), 1), ear=T.hinge((0, .385, .165), (1, 0, 0), 2), head=T.hinge((0, .27, .14), (1, 0, 0), 3))
    L = [E((0, .165, -.055), (.098, .112, .155), a, -.22), E((0, .20, .085), (.078, .098, .085), b), K((0, .22, .10), (0, .31, .17), .060, .052, b), E((0, .335, .20), (.052, .054, .070), b, .25), E((0, .312, .252), (.034, .030, .030), c), E((0, .14, -.21), (.036, .040, .038), c)]
    L += sides(lambda s: E((s * .072, .115, -.085), (.052, .098, .105), a)) + sides(lambda s: K((s * .078, .030, -.10), (s * .082, .024, .055), .027, .022, b)) + sides(lambda s: K((s * .040, .17, .12), (s * .042, .020, .155), .028, .020, b)) + sides(lambda s: K((s * .024, .375, .175), (s * .052, .545, .115), .021, .017, d, (0, .8)))
    def paint(p, n, q):
        inn = (p[:, 1] > .40) * smooth(n[:, 2], .1, .5); tip = smooth(p[:, 1], .515, .54); q = q * (1 - .8 * inn[:, None]) + srgb('#e8b79e') * .8 * inn[:, None]; q = q * (1 - tip[:, None]) + srgb('#3a2c24') * tip[:, None]
        bel = smooth(-n[:, 1], .15, .7) * (p[:, 1] < .3) * (p[:, 1] > .05); ring = smooth(np.hypot(p[:, 1] - .345, p[:, 2] - .215), .034, .018) * (np.abs(p[:, 0]) > .034); q = q * (1 - bel[:, None]) + srgb(c) * bel[:, None]; q = q * (1 - .7 * ring[:, None]) + srgb(c) * .7 * ring[:, None]; fleck = .5 + .5 * np.sin(p @ [61, 83, 47] + 2 * np.sin(p @ [37, 29, 71])); return q * (.88 + .16 * fleck[:, None])
    def hang(p):
        y, z = p[:, 1], p[:, 2]; ear = y > .385; head = ~ear & (y > .25) & (z > .11); fr = ~head & ~ear & (z > .09) & (y < .16); hi = ~fr & (y < .13) & (z < .09) & (np.abs(p[:, 0]) > .03)
        return np.where(ear, H['ear'], np.where(head, H['head'], np.where(fr, H['front'], np.where(hi, H['hind'], 0)))), np.where(ear, smooth(y, .385, .44), np.where(head, smooth(y + z, .36, .46), np.where(fr, smooth(-y, -.17, -.08), np.where(hi, smooth(-y, -.15, -.05), 0.))))
    skin(T, L, 430, .014, .0095, 'fur', paint, hang, .30)
    for s in (1, -1): eye(T, (s * .0455, .347, .217), .0125, s, H['head'], 1., '#f3e4cc', '#3a2010')
    T.ball((0, .322, .283), (.010, .007, .006), '#b46a62', 5, 3, H['head'], 1.); return T.done()

def heron(fly=False): # channels: 0 neck, 1 head turns (standing); 0 wings (flying)
    T = Thing('heron_fly' if fly else 'heron'); g, w, k = '#a9b6c2', '#f4f5f2', '#2f3440'; y = .0 if fly else .56; neck = [(0, y + .05, .13), (0, y + .15, .20), (0, y + .27, .165), (0, y + .37, .17), (0, y + .42, .215)] if not fly else [(0, .03, .14), (0, .10, .21), (0, .12, .13), (0, .13, .22)]
    hn = 0 if fly else T.hinge((0, y + .06, .14), (1, 0, 0), 0); L = [E((0, y, 0), (.075, .080, .165), g, .0 if fly else -.35), K((0, y - .02, -.12), (0, y - (.02 if fly else .07), -.24), .040, .022, '#8794a3', (1, .5))]
    L += [K(a, b, .034 - i * .003, .031 - i * .003, w) for i, (a, b) in enumerate(zip(neck, neck[1:]))] + [E(np.array(neck[-1]) + (0, .012, .028), (.028, .029, .046), w)]; hd = np.array(neck[-1]) + (0, .012, .03)
    if not fly: L += sides(lambda s: E((s * .058, y + .006, -.03), (.022, .066, .150), '#8e9dad', -.35))
    def paint(p, n, q):
        r = p - hd; st = (np.abs(r[:, 0]) > .010) * smooth(np.abs(r[:, 1] - .012), .011, .006) * (r[:, 2] < .012) * (r[:, 2] > -.06); q = q * (1 - st[:, None]) + srgb(k) * st[:, None]; fr = (p[:, 1] > y + .1) * (p[:, 1] < y + .36) * smooth(np.abs(p[:, 0]), .013, .007) * (n[:, 2] > .2) * (np.sin(p[:, 1] * 150) > 0); q = q * (1 - .75 * fr[:, None]) + srgb(k) * .75 * fr[:, None]
        sh = smooth(np.hypot(p[:, 1] - y - .035, p[:, 2] - .10), .045, .025) * (np.abs(p[:, 0]) > .045); return q * (1 - sh[:, None]) + srgb(k) * sh[:, None]
    hang = None if fly else (lambda p: (hn, smooth(p[:, 1], y + .05, y + .34) * (p[:, 2] > .06))); skin(T, L, 330 if not fly else 230, .012, .0105, 'feather', paint, hang, .30)
    for s in (1, -1): eye(T, hd + (s * .0245, .010, .018), .0075, s, hn, 0. if fly else 1., '#f2c33c')
    T.tube([hd + (0, .0, .036), hd + (0, -.004, .10), hd + (0, -.012, .185)], [.0135, .009, 0], ['#d98a2e', '#eab04a', '#f0c060'], 5, h=hn, w=0. if fly else 1., cap=False)
    for s in (1, -1): T.tube([hd + (s * .008, .020, -.03), hd + (s * .012, .004, -.085), hd + (s * .014, -.03, -.135)], [.004, .003, 0], k, 3, h=hn, w=0. if fly else 1., cap=False)
    if fly:
        for s in (1, -1):
            h = T.hinge((s * .05, .03, .0), (0, 0, s), 0); X = (.04, .26, .52, .78); P = [[(s * x, .035, a), (s * x, .035, (a + b) / 2), (s * x, .035, b)] for x, a, b in zip(X, (.11, .17, .13, .02), (-.14, -.17, -.20, -.13))]; T.plate(P, 'feather', [[(a, .05), (a, .5), (a, .95)] for a in (.05, .35, .65, .95)], np.array([srgb(c) for r in (('#a9b6c2', '#a9b6c2', '#8794a3'), ('#b5c1cc', '#93a1b0', '#59616f'), ('#8e9dad', '#4b5260', '#363b48'), ('#4b5260', '#363b48', '#2f3440')) for c in r]), h=h, w=np.repeat([.55, .8, 1, 1], 3)); T.tube([(s * .03, -.03, -.16), (s * .02, -.03, -.36), (s * .02, -.02, -.52)], [.009, .007, .006], '#8a7a56', 3, cap=False)
    else:
        for s in (1, -1): T.tube([(s * .035, .50, -.01), (s * .036, .27, -.025), (s * .036, .015, .01)], [.013, .009, .0075], '#8a7a56', 4, cap=False); [T.tube([(s * .036, .012, .01), (s * .036 + math.sin(a) * .07, .006, .01 + math.cos(a) * .07)], .005, '#8a7a56', 3, cap=False) for a in (-.6, 0, .6, math.pi)]
    return T.done()

def cat(): # curled up on its side, without its head; channels: 1 the end of the tail, 6 breath
    T = Thing('cat'); o, w = '#e39a4c', '#fbf3e6'; ht = T.hinge((-.165, .035, -.075), (0, 1, 0), 1); br = T.hinge((0, 0, 0), (0, 1, 0), 6)
    L = [E((.015, .092, -.115), (.105, .092, .105), o), E((.050, .100, .010), (.098, .098, .125), o), E((.012, .086, .110), (.080, .078, .082), o), K((-.01, .030, .10), (-.140, .024, .165), .030, .025, w), K((-.01, .032, .17), (-.105, .024, .225), .028, .023, w)]
    tail = [(-.03, .045, -.185), (-.115, .035, -.165), (-.165, .032, -.085), (-.175, .030, .0), (-.160, .030, .050)]; L += [K(a, b, .028 - i * .001, .027 - i * .001, o) for i, (a, b) in enumerate(zip(tail, tail[1:]))]
    def paint(p, n, c):
        x, y, z = p.T; a = np.arctan2(x + .05, z); st = smooth(np.sin(a * 11 + 2.2 * np.sin(y * 26)), .15, .6) * smooth(y, .05, .10); tl = ((x < -.10) & (z < .07)) | (z < -.17) & (y < .07); st = np.where(tl, smooth(np.sin(np.hypot(x, z + .05) * 40 + z * 70), .1, .6), st)
        c = c * (1 - .62 * st[:, None]) + srgb('#b4622a') * .62 * st[:, None]; wh = np.maximum((tl & (z > .015) & (x < -.1)).astype(float), smooth(-n[:, 1], .2, .7) * .6); return c * (1 - wh[:, None]) + srgb(w) * wh[:, None]
    def hang(p): x, y, z = p.T; tl = (x < -.10) & (z < .08) & (y < .07); return np.where(tl, ht, br), np.where(tl, smooth(z, -.10, .05), smooth(y, .05, .19))
    skin(T, L, 430, .013, .0085, 'fur', paint, hang, .26); return T.done()
def cat_head(): # it hangs on its neck and looks to +z; channels: 4 the closed eyes go in, 5 the open ones come out, 2 ears
    T = Thing('cat_head'); o, w = '#e39a4c', '#fbf3e6'; shut = T.hinge((0, 0, 0), (0, 0, -1), 4); open_ = T.hinge((0, 0, 0), (0, 0, 1), 5)
    L = [K((0, -.012, -.035), (0, .010, .030), .050, .046, o), E((0, .024, .055), (.063, .054, .056), o), E((.026, .008, .088), (.026, .022, .024), w), E((-.026, .008, .088), (.026, .022, .024), w), E((0, .015, .102), (.017, .013, .016), w), E((0, -.012, .080), (.030, .020, .026), w)] + sides(lambda q: K((q * .035, .056, .045), (q * .050, .112, .038), .024, .005, o, (2, .55)))
    def paint(p, n, c):
        x, y, z = p.T; st = smooth(np.sin(np.abs(x) * 230 + 1.4), .2, .7) * smooth(y, .045, .06) * smooth(n[:, 1], -.1, .3) * (y < .085); ck = smooth(np.sin(y * 210 + np.abs(x) * 60), .2, .7) * smooth(np.abs(x), .040, .050) * (y < .05) * (z < .085); st = np.maximum(st, ck); c = c * (1 - .62 * st[:, None]) + srgb('#a85724') * .62 * st[:, None]
        inn = (y > .070) * smooth(n[:, 2], .35, .7) * smooth(np.abs(np.abs(x) - .042 - (y - .06) * .15), .015, .006); c = c * (1 - inn[:, None]) + srgb('#eeb09a') * inn[:, None]; bl = smooth(np.abs(x), .012, .004) * (y > .012) * (y < .05) * (n[:, 2] > .3); c = c * (1 - .8 * bl[:, None]) + srgb(w) * .8 * bl[:, None]
        dot = (np.hypot((np.abs(x) - .026) % .011 - .0055, (y - .004) % .010 - .005) < .0017) * (np.abs(np.abs(x) - .030) < .014) * (np.abs(y - .008) < .012) * (z > .09); return c * (1 - .6 * dot[:, None]) + srgb('#7a4a30') * .6 * dot[:, None]
    skin(T, L, 330, .010, .0042, 'fur', paint, None, .22)
    for q in (1, -1):
        t = np.linspace(-1, 1, 5); m = np.array([q * .029, .034, .1045]); T.tube([m + (a * .0135, -.0045 + .006 * a * a, -.0052 * a * a - .003 * a * q) for a in t], .0021, '#4a2a1a', 3, h=shut, w=1., cap=False)
        e = np.array([q * .029, .035, .092]); T.ball(e, (.0145, .0135, .0135), '#8fbf4a', 8, 5, open_, 1.); T.ball(e + [q * .0012, 0, .0085], (.0062, .0112, .0060), '#17120f', 6, 4, open_, 1.); T.ball(e + [q * .0012 + .004, .005, .0132], .0026, '#ffffff', 4, 2, open_, 1.)
        for i in (-1, 0, 1): T.tube([(q * .034, .006 + i * .005, .108), (q * .085, .010 + i * .016, .100)], [.0009, 0], '#fff8ea', 3, cap=False)
    T.ball((0, .021, .1175), (.0068, .0048, .0045), '#d9786a', 6, 3); T.tube([(-.010, .002, .1165), (-.004, .006, .1185), (0, .010, .119), (.004, .006, .1185), (.010, .002, .1165)], .0011, '#7a4a30', 3, cap=False); return T.done()

def tortoise(): # channels: 0 legs, 5 the head comes out
    T = Thing('tortoise'); s_, l_ = '#8f8a58', '#a9a26a'; leg = [T.hinge((q * .10, .07, z), (1, 0, 0), 0) for q in (1, -1) for z in (.10, -.10)]; hd = T.hinge((0, .07, .15), (0, .25, 1), 5)
    seg, rows = 14, 4; a = np.arange(seg) / seg * TAU; prof = [(.99, .050), (1.0, .075), (.84, .135), (.50, .182), (0, .200)]; V = np.array([[np.sin(t) * .150 * r, y, np.cos(t) * .190 * r] for r, y in prof for t in a]); F = []
    for i in range(rows):
        for j in range(seg): p, q, u, v = i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg; F += [[p, q, u]] + ([] if i == rows - 1 else [[q, v, u]])
    N = V / [.150 ** 2, .11 ** 2, .190 ** 2] - [0, .05 / .11 ** 2, 0]; T.add(V, N, T.uv('shell', V[:, [0, 2]] / [.31, .39] + .5), np.repeat(np.array([[.55], [.85], [1], [1.05], [1.1]]) * np.ones(3), seg, 0).clip(0, 1), F); T.add(np.r_[[[0, .045, 0]], V[:seg] * [.97, 1, .97]], (0, -1, 0), T.PLAIN, srgb('#c8b27a') * .6, [[0, 1 + (j + 1) % seg, 1 + j] for j in range(seg)])
    skin(T, [K((0, .070, .13), (0, .092, .205), .030, .027, l_), E((0, .102, .235), (.031, .027, .040), l_)], 90, .012, .009, 'shell', lambda p, n, c: c * (.9 + .2 * (np.sin(p @ [160, 210, 190]) > 0))[:, None], lambda p: (hd, 1.), 4.)
    for q in (1, -1): eye(T, (q * .0265, .110, .245), .0068, q, hd, 1., None, '#201a10')
    for i, (q, z) in enumerate([(q, z) for q in (1, -1) for z in (.10, -.10)]): T.tube([(q * .095, .085, z), (q * .125, .045, z * 1.12), (q * .130, 0, z * 1.18)], [.034, .030, .033], [srgb(s_) * .7, s_, l_], 6, h=leg[i], w=(1 if (q > 0) == (z > 0) else -1))
    T.tube([(0, .06, -.17), (0, .045, -.225)], [.018, 0], s_, 5, cap=False); return T.done()
def present():
    T = Thing('present'); lid = T.hinge((0, .085, -.055), (1, 0, 0), 0); T.box((0, .042, 0), (.052, .042, .052), '#ffffff', 'lacquer', open_='y-'); T.box((0, .094, 0), (.058, .012, .058), '#d5483a', h=lid, w=-1.); g = '#f3bf55'
    T.box((0, .046, 0), (.012, .045, .0545), g, open_='y-y+'); T.box((0, .046, 0), (.0545, .045, .012), g, open_='y-y+'); T.box((0, .0955, 0), (.012, .013, .060), g, h=lid, w=-1.); T.box((0, .0955, 0), (.060, .013, .012), g, h=lid, w=-1.)
    for s in (1, -1): t = np.linspace(0, TAU, 7); T.tube([(s * (.022 - .022 * math.cos(q)), .108 + .018 * math.sin(q) + .012, 0) for q in t], .006, g, 4, h=lid, w=-1., cap=False)
    return T.done()

def kite(): # flat, and you look at it from below: that side is the front, and gets the light; channel 0 waves the two tails, 1 folds the wings a little
    T = Thing('kite'); X = np.linspace(-1, 1, 7); hw = [T.hinge((0, 0, 0), (0, 0, s), 1) for s in (1, -1)]; P = [[(x * .95, .10 * x * x, z) for x in X] for z in (.50, .10, -.45)]; w = np.array([[abs(x) for x in X]] * 3).ravel(); h = np.array([[hw[0] if x > 0 else hw[1] for x in X]] * 3).ravel()
    q = np.array([[((x + 1) / 2, v) for x in X] for v in (0, .42, 1)]).reshape(-1, 2); c = CELL['kite']; U = (np.clip(q, .008, .992) * [2, 1] + c) / GRID; V = np.array(P).reshape(-1, 3); T.add(V, (0, 1, 0), U, (1, 1, 1), [t[::-1] for i in range(2) for j in range(6) for t in ([i * 7 + j, i * 7 + j + 1, i * 7 + 7 + j], [i * 7 + j + 1, i * 7 + 8 + j, i * 7 + 7 + j])], h, w)
    T.tube([(0, .01, .5), (0, .01, -.42)], .008, '#c9a46a', 3); T.tube([(x * .9, .012 + .10 * x * x, .30) for x in (-1, -.5, 0, .5, 1)], .008, '#c9a46a', 3, h=np.repeat([hw[1], hw[1], hw[0], hw[0], hw[0]], 3), w=np.array([1, .5, 0, .5, 1.]), cap=False)
    for s in (1, -1):
        n = 9; hs = [T.hinge((s * .16, 0, -.42), (0, 1, .0) if i % 2 else (1, 0, 0), 0) for i in range(2)]; z = np.linspace(-.42, -2.2, n); u = np.arange(n) / (n - 1); T.plate([[(s * .16 - .03 + .05 * math.sin(i * 1.1), 0, a), (s * .16 + .03 + .05 * math.sin(i * 1.1), 0, a)] for i, a in enumerate(z)], None, np.zeros((n, 2, 2)), np.repeat([srgb('#f5c04e') if i % 2 else srgb('#d8483a') for i in range(n)], 2, 0), h=np.repeat([hs[i % 2] for i in range(n)], 2), w=np.repeat(u * .5, 2))
    return T.done()
def string(): T = Thing('string'); T.tube([(0, 0, 0), (0, 1, 0)], 1., '#f4ead6', 3, cap=False); return T.done() # 1 long, 1 thick: alive.js stretches it

def chime(): # hangs from y = 0; 0 the tubes swing, 1 the paper turns
    T = Thing('chime'); T.tube([(0, 0, 0), (0, -.10, 0)], .004, '#6b4a34', 3, cap=False); prof = [(.0, -.09), (.05, -.105), (.13, -.15), (.15, -.145), (.135, -.165)]
    seg = 8; a = np.arange(seg) / seg * TAU; V = np.array([[math.cos(t) * r, y, math.sin(t) * r] for r, y in prof for t in a]); F = [t for i in range(4) for j in range(seg) for t in ([i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j], [i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j])]; T.add(V, V * [1, 0, 1] + [0, .08, 0], T.PLAIN, np.repeat([srgb(c) for c in ('#d5483a', '#4f9c8c', '#3f8677', '#f3bf55', '#8a5c34')], seg, 0), F[seg:])
    for i in range(6): t = i / 6 * TAU; l = .26 + .05 * i; x, z = math.cos(t) * .095, math.sin(t) * .095; h = T.hinge((x, -.16, z), (math.cos(t * 2 + 1), 0, math.sin(t * 2 + 1)), 0); T.tube([(x, -.17, z), (x, -.17 - l, z)], .0135, ['#f7dc94', '#d9a441'], 5, h=h, w=.6 + .4 * math.cos(i * 2.4))
    h = T.hinge((0, -.16, 0), (1, 0, .4), 0); T.tube([(0, -.16, 0), (0, -.66, 0)], .003, '#6b4a34', 3, h=h, w=np.array([0, .6]), cap=False); T.ball((0, -.36, 0), (.045, .02, .045), '#8a5c34', 6, 3, h, .6); T.plate([[(-.035, -.66, 0), (.035, -.66, 0)], [(-.035, -.86, 0), (.035, -.86, 0)]], 'paper', [[(0, 0), (1, 0)], [(0, 1), (1, 1)]], '#f8b4a4', (0, 1, .4), h, .8); return T.done()
def gate(): # a bamboo gate you run through, 2.2 wide, 2.5 high; ribbons move with channel 0
    T = Thing('gate'); b = ['#a9b456', '#c3c873', '#93a048', '#c3c873', '#a9b456']
    for s in (1, -1): T.tube([(s * 1.1, y, 0) for y in (0, .62, 1.26, 1.9, 2.5)], .055, b, 6); [T.tube([(s * 1.1, y - .02, 0), (s * 1.1, y + .02, 0)], .064, '#7d8a3c', 6, cap=False) for y in (.62, 1.26, 1.9)]; T.tube([(s * 1.1, 1.75, 0), (s * .62, 2.27, 0)], .03, '#a9b456', 5); T.tube([(s * 1.1, 0, .0), (s * 1.1, .10, .0)], .12, '#8b8378', 6)
    T.tube([(x, 2.28 + .05 * (1 - (x / 1.4) ** 2), 0) for x in (-1.4, -.7, 0, .7, 1.4)], .05, b, 6)
    for s in (1, -1): T.tube([(s * 1.1, 2.20, 0), (s * 1.1, 2.36, 0)], .072, '#c8503c', 6, cap=False)
    for i, x in enumerate((-.85, -.42, .42, .85)): h = T.hinge((x, 2.25, 0), (1, 0, .3), 0); y = np.linspace(2.27, 1.72 - .1 * (i % 2), 4); T.plate([[(x - .03, q, 0), (x + .03, q, 0)] for q in y], None, np.zeros((4, 2, 2)), ['#d8483a', '#f3bf55'][i % 2], (0, 1, .4), h, np.repeat([0, .35, .7, 1.], 2))
    return T.done()
def lamp(): # a paper lantern on the ground
    T = Thing('lamp'); w = '#6d472e'; T.box((0, .25, 0), (.105, .17, .105), '#ffffff', 'lamp', open_='y+y-')
    for a in (1, -1):
        for b in (1, -1): T.box((a * .108, .24, b * .108), (.013, .24, .013), w, open_='y-')
    T.box((0, .435, 0), (.135, .014, .135), w); T.box((0, .07, 0), (.118, .014, .118), w); t = np.linspace(0, math.pi, 5); T.tube([(math.cos(q) * .07, .449 + math.sin(q) * .06, 0) for q in t], .006, w, 3, cap=False); return T.done()
def drum(): # 0.44 wide, 0.24 high; channel 4: the skin goes down
    T = Thing('drum'); h = T.hinge((0, 0, 0), (0, -1, 0), 4); T.tube([(0, 0, 0), (0, .06, 0), (0, .12, 0), (0, .18, 0), (0, .24, 0)], [.40, .435, .45, .435, .40], '#ffffff', 14, 'lacquer', cap=False); T.disc((0, .243, 0), .405, 'skin', seg=14, h=h, w=np.r_[1., np.zeros(14)])
    for i in range(7): a = i / 7 * TAU; T.ball((math.cos(a) * .425, .215, math.sin(a) * .425), .016, '#f0c25c', 4, 2)
    return T.done()
def scope(): # a telescope on three legs; 0 up and down, 1 round
    T = Thing('scope'); w, g = '#7a4c30', '#e2b04e'
    for i in range(3): a = i / 3 * TAU + .5; T.tube([(math.sin(a) * .05, 1.02, math.cos(a) * .05), (math.sin(a) * .36, 0, math.cos(a) * .36)], [.026, .020], w, 5)
    T.tube([(0, .98, 0), (0, 1.12, 0)], .05, g, 8); h = T.hinge((0, 1.20, 0), (1, 0, 0), 0); T.ball((0, 1.16, 0), .055, g, 8, 4)
    T.tube([(0, 1.20, -.36), (0, 1.20, -.30), (0, 1.20, -.29), (0, 1.20, -.05), (0, 1.20, .12), (0, 1.20, .13), (0, 1.20, .42), (0, 1.20, .43), (0, 1.20, .50)], [.040, .036, .046, .046, .046, .058, .058, .070, .070], [g, g, '#a23a2e', '#a23a2e', '#a23a2e', g, '#a23a2e', g, g], 10, h=h, w=1.); T.tube([(0, 1.20, .503), (0, 1.20, .506)], [.058, .0], '#bfe6f5', 10, h=h, w=1., cap=False); return T.done()
def spoon(): # porcelain, blue on white, 0.26 long, it stands on its end and turns
    T = Thing('spoon'); n, m = 9, 9; t = np.linspace(0, 1, n); wide = np.array([.020, .021, .022, .024, .032, .056, .062, .052, .018]) ; y = np.array([.045, .030, .018, .008, .0, -.006, -.010, -.006, .010]); deep = np.array([.004, .005, .006, .010, .022, .034, .036, .028, .004]); z = np.array([-.17, -.13, -.09, -.05, -.015, .025, .07, .11, .135]); u = np.linspace(-1, 1, m)
    V = np.array([[(q * wide[i], y[i] + deep[i] * (q * q) - deep[i] + .012, z[i]) for q in u] for i in range(n)]); gx, gz = np.gradient(V, axis=1), np.gradient(V, axis=0); N = unit(np.cross(gz, gx)); Q = np.array([[((q + 1) / 2, a) for q in u] for a in t])
    for s in (1, -1): F = [f[::s] for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, (i + 1) * m + j, i * m + j + 1], [i * m + j + 1, (i + 1) * m + j, (i + 1) * m + j + 1])]; T.add((V - N * .005 * (s < 0)).reshape(-1, 3), (N * s).reshape(-1, 3), T.uv('china', Q.reshape(-1, 2)), (1, 1, 1) if s > 0 else (.86, .9, 1), F)
    return T.done()
def boat(): # a folded paper boat, 0.34 long
    T = Thing('boat'); P = dict(a=(0, .115, .17), b=(0, .115, -.17), l=(-.062, .080, 0), r=(.062, .080, 0), k1=(0, 0, .085), k2=(0, 0, -.085), m=(0, .165, 0), c1=(0, .06, .062), c2=(0, .06, -.062))
    for f, c in (('a r k1', 1), ('r k2 k1', .96), ('r b k2', 1), ('a k1 l', .9), ('l k1 k2', .86), ('l k2 b', .9), ('m c1 r', 1.), ('m r c2', .95), ('m l c1', .9), ('m c2 l', .85), ('a c1 r', .7), ('a l c1', .7), ('b r c2', .7), ('b c2 l', .7)):
        V = np.array([P[q] for q in f.split()]); n = np.cross(V[1] - V[0], V[2] - V[0]); n = n * np.sign(n @ (V.mean(0) - (0, .07, 0)) or 1); n = n if f[0] != 'a' and f[0] != 'b' or c > .8 else np.array([0, 1, 0]); T.add(V, n, T.uv('paper', [[.05, .05], [.95, .3], [.4, .95]]), srgb('#ffffff') * c, [[0, 1, 2]])
    return T.done()
def heap(): # a heap of fallen leaves, 1.3 wide
    T = Thing('heap'); a = np.arange(9) / 9 * TAU; r = [.60, .42, .2]; y = [-.02, .07, .125]; V = np.array([[math.cos(t) * q * (1 + .1 * math.sin(3 * t)), h, math.sin(t) * q] for q, h in zip(r, y) for t in a] + [(0, .14, 0)]); F = [t for i in range(2) for j in range(9) for t in ([i * 9 + j, (i + 1) * 9 + j, i * 9 + (j + 1) % 9], [i * 9 + (j + 1) % 9, (i + 1) * 9 + j, (i + 1) * 9 + (j + 1) % 9])] + [[18 + j, 27, 18 + (j + 1) % 9] for j in range(9)]; C = ['#c8602e', '#d98a34', '#b2452a', '#e2ab48', '#9c4a2c']
    T.add(V, V * [.5, 0, .5] + [0, .5, 0], T.uv('fur', np.random.default_rng(2).random((28, 2))), np.array([srgb(C[i % 4]) * (.62 if i < 9 else .9) for i in range(28)]), F)
    for i in range(92):
        t, q = R.random() * TAU, R.random() ** .6 * .72; h = .19 * (1 - (q / .72) ** 2) + .02; M = unit(np.array([math.cos(t) * q * .9, .5, math.sin(t) * q * .9]) + R.normal(0, .16, 3)); u = unit(np.cross(M, R.normal(size=3))); v = np.cross(M, u); s = R.uniform(.085, .125); c = np.array([math.cos(t) * q, h, math.sin(t) * q]); T.plate([[c - u * s - v * s, c + u * s - v * s], [c - u * s + v * s, c + u * s + v * s]], 'leaf', [[(0, 0), (1, 0)], [(0, 1), (1, 1)]], C[i % 5], M)
    return T.done()
def stump(): # an old tree stump with a cushion: here the cat sleeps. The cushion is 0.52 high
    T = Thing('stump'); T.tube([(0, 0, 0), (0, .06, 0), (0, .18, 0), (0, .42, 0), (0, .45, 0)], [.45, .39, .345, .335, .32], ['#6b5138', '#7d6045', '#876849', '#8d6e4e', '#c9a877'], 11, 'wood', cap=False, tile=(2.98, .98)); T.disc((0, .45, 0), .32, None, '#dcbf8f', 11)
    for i in range(4): a = i / 4 * TAU + .4; T.tube([(math.sin(a) * .30, .10, math.cos(a) * .30), (math.sin(a) * .46, .04, math.cos(a) * .46), (math.sin(a) * .60, -.02, math.cos(a) * .60)], [.09, .07, .03], '#73573d', 5, cap=False)
    T.ball((0, .478, 0), (.315, .052, .315), '#c23c30', 12, 4); T.tube([(math.sin(a) * .312, .478, math.cos(a) * .312) for a in np.linspace(0, TAU, 13)], .011, '#f0c25c', 3, cap=False); return T.done()
def leaf(): T = Thing('leaf'); T.plate([[(-.085, .012, -.085), (0, 0, -.085), (.085, .012, -.085)], [(-.085, .012, .085), (0, 0, .085), (.085, .012, .085)]], 'leaf', [[(0, 0), (.5, 0), (1, 0)], [(0, 1), (.5, 1), (1, 1)]]); return T.done()

if __name__ == '__main__':
    L = [sparrow(), sparrow(True), butterfly(0), butterfly(1), butterfly(2), dragonfly(), hare(), heron(), heron(True), cat(), cat_head(), tortoise(), present(), kite(), string(), chime(), gate(), lamp(), drum(), scope(), spoon(), boat(), heap(), leaf(), stump()]
    im = sheet(); im.save(f'{DST}/alive.webp', quality=84, method=6, exact=True); Image.merge('RGBA', [c.resize((960, 640), Image.LANCZOS) for c in im.split()]).save(f'{DST}/alive_s.webp', quality=86, method=6, exact=True, alpha_quality=92); print('pictures', *[os.path.getsize(f'{DST}/alive{k}.webp') for k in ('', '_s')])
    pack([p for p, _ in L], {'alive': 1, 'hinges': {p['name']: h for p, h in L}}, f'{DST}/alive.pack'); print('all', sum(len(p['F']) for p, _ in L), 'triangles', os.path.getsize(f'{DST}/alive.pack'), 'bytes')
