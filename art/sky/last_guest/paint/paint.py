# The painted version of a recorded piece of film 3: every picture laid again in brush marks. The marks keep their place on what they paint: they follow the movement in the picture, so the paint does not swim or boil.
#   python3 paint.py IN OUT [first last]      IN: pictures made with LAYERS=1 (f00312.png and f00312_words.png). OUT: jpg, 1280 wide, with the words on top
# brush.c and brushes.py are those of art/sky/film2_paint (claude castle art), unchanged.
import glob, os, re, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates, zoom
import brushes as br
IN, OUT = sys.argv[1:3]; W, H = 1920, 888; G = np.random.default_rng(5); os.makedirs(OUT, exist_ok=True)
FILES = sorted(f for f in glob.glob(IN + '/f*.png') if 'words' not in f)
if len(sys.argv) > 4: FILES = [f for f in FILES if int(sys.argv[3]) <= int(re.search(r'f(\d+)\.png', f)[1]) <= int(sys.argv[4])]
load = lambda f: np.asarray(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255
soft = lambda im, s: np.stack([blur(im[..., i], s) for i in range(3)], -1)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def at(im, x, y): return im[np.clip(y.astype(int), 0, H - 1), np.clip(x.astype(int), 0, W - 1)]
def flow(a, b):  # how every place moves from picture a to picture b (small, slow movement): coarse to fine, in pictures of 1/12, 1/6, 1/3
    u = v = None
    for k in (12, 6, 3):
        p, q = (blur(i, k * .6)[k // 2::k, k // 2::k] for i in (a, b)); h, w = p.shape; Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
        u, v = (np.zeros((h, w), np.float32),) * 2 if u is None else (zoom(u, (h / u.shape[0], w / u.shape[1]), order=1) * 2, zoom(v, (h / v.shape[0], w / v.shape[1]), order=1) * 2)
        for _ in range(3):
            r = map_coordinates(q, [Y + v, X + u], order=1, mode='nearest'); gy, gx = np.gradient(r); d = p - r; s = 7.; A, B, C, D, E = (blur(z, s) for z in (gx * gx, gx * gy, gy * gy, gx * d, gy * d)); e = 4e-6; det = (A + e) * (C + e) - B * B
            u = u + np.clip(((C + e) * D - B * E) / det, -1, 1); v = v + np.clip(((A + e) * E - B * D) / det, -1, 1)
    return blur(u, 4) * 3, blur(v, 4) * 3
class Marks:  # one coat of paint
    def __init__(s, gap, a, b, name, sig, cover, detail, wob, hair):
        nx, ny = int(W / gap) + 6, int(H / gap) + 6; x, y = np.meshgrid(np.arange(nx) - 3, np.arange(ny) - 3); n = x.size; s.x = ((x.ravel() + G.uniform(-.5, .5, n)) * gap).astype(np.float32); s.y = ((y.ravel() + G.uniform(-.5, .5, n)) * gap).astype(np.float32); o = G.permutation(n); s.x, s.y = s.x[o], s.y[o]
        s.a, s.b = a * G.uniform(.7, 1.3, n), b * G.uniform(.75, 1.25, n); s.kind = br.pick(name, n, G); s.sig, s.cover, s.detail, s.hair = sig, cover, detail, hair; s.gain = 1 + G.normal(0, wob, (n, 1)) + G.normal(0, wob * .5, (n, 3)); s.turn = G.normal(0, .16, n); s.dir = None; s.age = np.full(n, 9.); s.gap = gap
    def move(s, u, v):
        i, j = np.clip((s.y / 3).astype(int), 0, u.shape[0] - 1), np.clip((s.x / 3).astype(int), 0, u.shape[1] - 1); s.x += u[i, j]; s.y += v[i, j]; s.age += 1
        c = s.gap * 1.5; w, h = int(W / c) + 1, int(H / c) + 1; X, Y = np.floor(s.x / c).astype(int), np.floor(s.y / c).astype(int); ok = (X >= 0) & (Y >= 0) & (X < w) & (Y < h); cell = np.where(ok, Y * w + X, w * h); num = np.bincount(cell, minlength=w * h + 1)[:w * h]
        gaps = np.flatnonzero(num == 0); o = np.argsort(cell, kind='stable'); rank = np.empty(len(o), int); first = np.r_[True, np.diff(cell[o]) != 0]; start = np.maximum.accumulate(np.where(first, np.arange(len(o)), 0)); rank[o] = np.arange(len(o)) - start
        spare = np.flatnonzero((rank >= 4) & ok); k = min(len(gaps), len(spare))  # where the paint opens, a mark comes from where it lies too thick, and grows in
        if k: p, q = G.choice(gaps, k, False), G.choice(spare, k, False); s.x[q], s.y[q] = (p % w + G.random(k)) * c, (p // w + G.random(k)) * c; s.age[q] = 0
    def lay(s, out, im, way, fine):
        d = at(way, s.x, s.y); s.dir = d.copy() if s.dir is None else s.dir + (d - s.dir) * np.where(s.age < 1, 1, .25); an = .5 * np.angle(s.dir) + s.turn * .7; c = at(im[s.sig], s.x, s.y) * s.gain; k = s.cover if s.detail is None else s.cover * step(*s.detail, at(fine, s.x, s.y))
        m = np.column_stack([s.x, s.y, s.a, s.b, an, np.clip(c, 0, 1), k * np.clip((s.age + 1) / 4, 0, 1), s.kind, np.full(len(s.x), s.hair)]).astype(np.float32); br.lay(out, m[m[:, 8] > .02])
COATS = [Marks(17, 46, 17, 'dab', 12, .95, None, .05, .5), Marks(9, 25, 8, 'dab', 6, .85, (.010, .04), .032, .38), Marks(5, 13, 4, 'dab', 3, .9, (.020, .058), .024, .35), Marks(3, 7, 2, 'dab', 1.2, .94, (.036, .085), .014, .3)]
last = None
for f in FILES:
    im = load(f); g = im @ np.float32([.3, .55, .15]); g = np.sqrt(np.maximum(g, 0))
    if last is not None:
        u, v = flow(last, g)
        for c in COATS: c.move(u, v)
    last = g; pics = {c.sig: soft(im, c.sig) for c in COATS}
    gy, gx = np.gradient(blur(g, 2.)); way = blur(gx * gx - gy * gy, 7) + 1j * blur(2 * gx * gy, 7) + 3 * (blur(gx * gx - gy * gy, 26) + 1j * blur(2 * gx * gy, 26)) + 4e-7; way = -way / (np.abs(way) + 1e-9)  # along the forms, not across them
    fine = np.sqrt(blur((g - blur(g, 7)) ** 2, 5)) * 1.6
    out = np.dstack([soft(im, 22), np.ones((H, W))]).astype(np.float32); out = np.ascontiguousarray(out)
    for c in COATS: c.lay(out, pics, way, fine)
    p = np.clip(out[..., :3], 0, 1); l = (p @ np.float32([.3, .55, .15]))[..., None]; p = np.clip(l + (p - l) * 1.12, 0, 1)
    o = Image.fromarray((p * 255 + .5).astype(np.uint8)).resize((1280, 592), Image.LANCZOS).convert('RGBA'); t = f.replace('.png', '_words.png')
    if os.path.exists(t): o.alpha_composite(Image.open(t).convert('RGBA').resize((1280, 592), Image.LANCZOS))
    o.convert('RGB').save(OUT + '/' + os.path.basename(f).replace('.png', '.jpg'), quality=95)
