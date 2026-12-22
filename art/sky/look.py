# CLOUD GARDEN: paints the pictures of the sky (web/sky/assets/look/*.webp).
#   python look.py clouds | bank | sea | wisps | hills <folder for previews>          (numpy + PIL only)
#   python look.py far <folder for previews> <folder with place1.png, place3.png, pieces.png>
#   python look.py moon <folder for previews> <folder with moon.png, the drawing of the ink pool>
# far = the golden tree and the islands far away, cut out of the design drawings that were made for this game.
# A cloud is built like a painter does it: big balls, on those smaller balls, on those smaller again. We do not keep the
# colours but the SHAPE: r, g = which way the surface looks (x, y), b = how much open sky it sees, alpha = the cloud.
# look.js lights it with the sun and the colours of the hour, so one picture serves morning, noon, dusk and storm.
import sys, os, math, numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/sky/assets/look'); os.makedirs(OUT, exist_ok=True)

def noise(w, h, cells, rs, wrap=False, oct=1, gain=0.5):
    out = np.zeros((h, w), 'f4'); amp = 1; tot = 0
    for o in range(oct):
        cx, cy = max(1, int(cells[0] * 2 ** o)), max(1, int(cells[1] * 2 ** o)); g = rs.rand(cy + 1, cx + 1).astype('f4')
        if wrap: g[-1] = g[0]; g[:, -1] = g[:, 0]
        x = np.linspace(0, cx, w, endpoint=False); y = np.linspace(0, cy, h, endpoint=False); i = x.astype(int); j = y.astype(int); s = x - i; t = y - j; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); t = t[:, None]
        a = g[j][:, i] * (1 - s) + g[j][:, i + 1] * s; b = g[j + 1][:, i] * (1 - s) + g[j + 1][:, i + 1] * s; out += amp * (a * (1 - t) + b * t); tot += amp; amp *= gain
    return out / tot
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, r, wrap=False):
    if a.ndim == 3: return np.dstack([blur(a[..., k], r, wrap) for k in range(a.shape[2])])
    p = int(r * 3) + 1; q = np.pad(a, p, mode='wrap' if wrap else 'edge'); k = np.exp(-0.5 * (np.arange(-p, p + 1) / max(r, 1e-3)) ** 2); k /= k.sum()
    n = 1
    while n < max(q.shape) + len(k): n *= 2
    f = np.fft.rfft(k.astype('f4'), n)
    for ax in (0, 1): q = np.fft.irfft(np.fft.rfft(q, n, axis=ax) * (f[:, None] if ax == 0 else f[None, :]), n, axis=ax); q = (q[p:p + a.shape[0] + 2 * p] if ax == 0 else q[:, p:p + a.shape[1] + 2 * p]); 
    # the convolution shifts by p; cut the border off again
    return q[p:p + a.shape[0], p:p + a.shape[1]] if q.shape[0] >= a.shape[0] + p else q

def balls(w, h, lv, wrap=False):
    """draws spheres (x, y, z, r) with depth; gives height, normal and which ball"""
    Z = np.full((h, w), -1e9, 'f4'); N = np.zeros((h, w, 3), 'f4')
    for x, y, z, r in lv:
        for ox in ((-w, 0, w) if wrap else (0,)):
            for oy in ((-h, 0, h) if wrap == 'xy' else (0,)):
                X, Y = x + ox, y + oy; x0, x1, y0, y1 = max(0, int(X - r)), min(w, int(X + r) + 2), max(0, int(Y - r)), min(h, int(Y + r) + 2)
                if x0 >= x1 or y0 >= y1: continue
                dx = (np.arange(x0, x1) - X) / r; dy = (np.arange(y0, y1) - Y)[:, None] / r; q = 1 - dx * dx - dy * dy; m = q > 0; k = np.sqrt(np.maximum(q, 0)); zz = z + r * k; s = Z[y0:y1, x0:x1]; m &= zz > s
                s[m] = zz[m]; n = N[y0:y1, x0:x1]; n[..., 0][m] = np.broadcast_to(dx, q.shape)[m]; n[..., 1][m] = -np.broadcast_to(dy, q.shape)[m]; n[..., 2][m] = k[m]
    return Z, N

def grow(base, rs, levels, count, size, up=0.35, floor=None):
    """balls on balls: every one gets smaller ones on the side that looks out and up"""
    lv = [base]
    for l in range(levels):
        nxt = []
        for x, y, z, r in lv[-1]:
            for _ in range(count[l]):
                v = rs.normal(size=3); v[2] = abs(v[2]) * 0.8; v[1] = v[1] - up; v /= np.linalg.norm(v); k = r * (size[l] * (0.65 + 0.7 * rs.rand())); d = r * 0.86; q = (x + v[0] * d, y + v[1] * d, z + v[2] * d * 0.8, k)
                if floor is not None and q[1] + k * 0.55 > floor: continue
                nxt.append(q)
        lv.append(nxt)
    return lv

def cloud(w, h, shape, seed, floor=0.80, tail=0.5, wrap=False, S=2):
    """shape: [x, y, r] big balls, in parts of the width"""
    rs = np.random.RandomState(seed); W, H = w * S, h * S; fl = H * floor
    base = [(x * W, y * H, rs.uniform(-0.05, 0.05) * W * 0.3, r * W) for x, y, r in shape]
    base = [(x, min(y, fl - r * 0.35), z, r) for x, y, z, r in base]
    lv = grow(base, rs, 3, (15, 11, 8), (0.46, 0.44, 0.42), 0.32, fl)
    fields = []
    for k in range(4): Z, N = balls(W, H, [b for l in lv[:k + 1] for b in l], wrap); fields.append((Z, N))
    Z, N = fields[3]; A = (Z > -1e8).astype('f4')
    # a hand is never a compass: bend everything a little, large and small
    ys, xs = np.mgrid[0:H, 0:W].astype('f4'); w1 = [noise(W, H, (11, 6), rs, wrap, 2) - 0.5 for _ in range(2)]; w2 = [noise(W, H, (46, 26), rs, wrap, 2) - 0.5 for _ in range(2)]
    xs = xs + (w1[0] * 46 + w2[0] * 13) * S; ys = ys + (w1[1] * 40 + w2[1] * 13) * S; ix = xs.astype(int) % W if wrap else np.clip(xs.astype(int), 0, W - 1); iy = np.clip(ys.astype(int), 0, H - 1)
    fields = [(z[iy, ix], q[iy, ix]) for z, q in fields]; Z, N = fields[3]; A = (Z > -1e8).astype('f4')
    # painted, not modelled: the large form leads, the small puffs only speak where the painter wants them (lost and found)
    def fill(k):
        Zk, Nk = fields[k]; m = (Zk > -1e8).astype('f4'); return Nk * m[..., None], m
    big = blur(fill(0)[0], 26 * S, wrap); one = blur(fill(1)[0], 7 * S, wrap); mid = blur(fill(2)[0], 3.2 * S, wrap); fine = blur(N, 1.1 * S, wrap); lost = ss(0.40, 0.62, noise(W, H, (6, 5), rs, wrap, 3)); loud = ss(0.42, 0.70, noise(W, H, (12, 9), rs, wrap, 3))
    n = big * 1.0 + one * 0.62 + mid * (0.22 + 0.40 * lost[..., None]) + fine * (0.05 + 0.42 * (lost * loud)[..., None])
    # valleys between the puffs see less sky
    zz = np.where(A > 0, Z, 0); hole = lambda r: blur(zz, r * S, wrap) / np.maximum(blur(A, r * S, wrap), 0.03) - zz
    ao = np.clip(1 - np.maximum(hole(5), 0) / (17 * S) * 0.55 * (0.4 + 0.6 * lost) - np.maximum(hole(26), 0) / (60 * S) * 0.9, 0, 1)
    y = np.arange(H)[:, None] / H; ao = ao * (1 - 0.55 * ss(floor - 0.50, floor, y)) # darker towards the flat bottom
    # edge: mostly crisp, here and there torn soft; the bottom melts away in long strokes
    fz = noise(W, H, (60, 34), rs, wrap, 3) - 0.5; torn = ss(0.50, 0.78, noise(W, H, (8, 6), rs, wrap, 3)); e = blur(A, 2.0 * S, wrap); a = ss(0.42, 0.62, e + fz * 0.30) * (1 - torn) + np.maximum(ss(0.38, 1.0, blur(A, 7 * S, wrap) + fz * 0.55), ss(0.90, 0.99, blur(A, 5 * S, wrap))) * torn
    st = noise(W, H, (5, 20), rs, wrap, 4, 0.6); st = st[np.clip((ys + 30 * S * w1[0]).astype(int), 0, H - 1), ix]; a = a * (1 - ss(-0.09 * tail - 0.01, 0.07 * tail + 0.01, y - floor + (0.55 - st) * 0.40 * tail + 0.06 * tail)) if tail else a
    n = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-4)
    br = noise(W, H, (26, 48), rs, wrap, 3) - 0.5; ao = np.clip(ao + br * 0.16, 0, 1) # brush strokes
    rgba = np.dstack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, ao, a])
    # colour outside the cloud: keep the nearest, so no dark seam appears
    m = (A > 0).astype('f4')[..., None]; bl = blur(rgba[..., :3] * m, 6 * S, wrap) / np.maximum(blur(m[..., 0], 6 * S, wrap), 1e-3)[..., None]; rgba[..., :3] = np.where(m > 0, rgba[..., :3], np.clip(bl, 0, 1))
    im = (np.clip(rgba, 0, 1) * 255 + 0.5).astype('u1').reshape(H, W, 4); f = im.astype('f4').reshape(h, S, w, S, 4).mean((1, 3)); return f

def light(f, sun, lit, mid, sh, edge):
    """the same sum as in look.js, to look at the result here"""
    n = f[..., :3] / 255; nx, ny, ao = n[..., 0] * 2 - 1, n[..., 1] * 2 - 1, n[..., 2]; nz = np.sqrt(np.maximum(0, 1 - nx * nx - ny * ny)); l = (nx * sun[0] + ny * sun[1] + nz * sun[2]) * 0.5 + 0.5; l = l * (0.40 + 0.60 * ao)
    a = f[..., 3] / 255; c = np.array(sh) + (np.array(mid) - np.array(sh)) * ss(0.24, 0.50, l)[..., None]; c = c + (np.array(lit) - c) * ss(0.50, 0.70, l)[..., None]; return c, a
def preview(f, name, sun=(0.62, 0.70, 0.35)):
    hx = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]); c, a = light(f, sun, hx('#FFFAEE'), hx('#D3DDF4'), hx('#8FA3D8'), hx('#FFE7BE')); y = np.linspace(0, 1, f.shape[0])[:, None, None]; bg = hx('#2C78D2') * (1 - y) + hx('#9CD0F2') * y; Image.fromarray(((bg * (1 - a[..., None]) + c * a[..., None]) * 255).astype('u1')).save(name)

def sea(n=1024, seed=9):
    """the same clouds seen from above, a square that repeats: r, g = slope to the right and away, b = height"""
    rs = np.random.RandomState(seed); b = []
    while len(b) < 46:
        r = n * rs.uniform(0.055, 0.125); x, y = rs.rand(2) * n
        if all(min(abs(x - q[0]), n - abs(x - q[0])) ** 2 + min(abs(y - q[1]), n - abs(y - q[1])) ** 2 > (0.62 * (r + q[3])) ** 2 for q in b): b.append((x, y, rs.uniform(-0.3, 0.3) * r, r))
        elif rs.rand() < 0.02: b.append((x, y, -0.5 * r, r))
    lv = [b]
    for c, sz in ((12, 0.42), (8, 0.42)):
        q = []
        for x, y, z, r in lv[-1]:
            for _ in range(c): v = rs.normal(size=3); v[2] = abs(v[2]) * 0.7 + 0.15; v /= np.linalg.norm(v); k = r * sz * (0.6 + 0.8 * rs.rand()); q.append(((x + v[0] * r * 0.85) % n, (y + v[1] * r * 0.85) % n, z + v[2] * r * 0.8, k))
        lv.append(q)
    F = [balls(n, n, [q for l in lv[:k + 1] for q in l], 'xy') for k in range(3)]
    Y, X = np.mgrid[0:n, 0:n].astype('f4'); w = lambda c, a: ((noise(n, n, c, rs, True, 2) - 0.5) * a, (noise(n, n, c, rs, True, 2) - 0.5) * a); (ax, ay), (bx, by) = w((8, 8), 90), w((34, 34), 26); ix = (X + ax + bx).astype(int) % n; iy = (Y + ay + by).astype(int) % n
    lo = -0.05 * n; Z = [np.maximum(np.where(z > -1e8, z, lo), lo)[iy, ix] for z, _ in F]; H = blur(Z[0], 14, True) * 0.45 + blur(Z[1], 5, True) * 0.35 + blur(Z[2], 1.6, True) * 0.30
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2; l = np.sqrt(gx * gx + gy * gy + 1); h = (H - H.min()) / (H.max() - H.min()); deep = np.clip(1 - np.maximum(blur(H, 22, True) - H, 0) / (0.030 * n), 0, 1); h = h * 0.6 + 0.4 * deep
    f = np.dstack([-gx / l * 0.5 + 0.5, gy / l * 0.5 + 0.5, h, np.ones_like(h)]) * 255; return f.reshape(n // 2, 2, n // 2, 2, 4).mean((1, 3))
def wisps(w=1024, h=512, seed=4):
    """high thin clouds, drawn with a dry brush; goes round without a seam"""
    rs = np.random.RandomState(seed); A = np.zeros((h, w), 'f4')
    warp = (noise(w, h, (4, 3), rs, True, 3) - 0.5) * 120; Y, X = np.mgrid[0:h, 0:w].astype('f4')
    for i in range(30):
        cx, cy, L, T, a = rs.rand() * w, h * rs.uniform(0.10, 0.90), rs.uniform(90, 330), rs.uniform(5, 26), rs.uniform(-0.30, 0.12); dx = (X - cx + w / 2) % w - w / 2; dy = Y - cy + warp * 0.35; u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a) + 0.0011 * u * u * rs.uniform(-1, 1)
        q = np.clip(1 - (u / L) ** 2, 0, 1); t = T * q ** 0.7 + 1; body = np.clip(1 - np.abs(v) / t, 0, 1) * q; A = np.maximum(A, body * rs.uniform(0.5, 1))
    st = noise(w, h, (10, 90), rs, True, 3, 0.65); st = st[np.clip((Y + warp * 0.5).astype(int), 0, h - 1), X.astype(int)]; pt = noise(w, h, (18, 14), rs, True, 3)
    A = ss(0.10, 0.95, A * (0.35 + 1.1 * st) + (pt - 0.5) * 0.35 * (A > 0.02)) * ss(0, 0.08, Y / h) * ss(1, 0.92, Y / h)
    f = np.zeros((h, w, 4), 'f4'); f[..., :3] = (A * 255)[..., None]; f[..., 3] = 255; return f

def save(f, name, q=88): # the colour also behind what you cannot see, so edges stay clean
    im = Image.fromarray(np.clip(f + 0.5, 0, 255).astype('u1')); im.save(os.path.join(OUT, name), quality=q, method=6, exact=True, alpha_quality=90); print(name, im.size, os.path.getsize(os.path.join(OUT, name)) // 1024, 'kB')

# the five clouds of the picture clouds.webp: [x, y, w, h, seed, tail, balls]; look.js knows the same places
CLOUDS = [
  [0, 0, 1024, 560, 3, 0.5, [(0.20, 0.68, 0.10), (0.33, 0.58, 0.125), (0.47, 0.46, 0.14), (0.60, 0.54, 0.12), (0.72, 0.66, 0.095), (0.84, 0.72, 0.065), (0.10, 0.74, 0.055), (0.49, 0.30, 0.085)]],
  [1024, 0, 1024, 560, 11, 0.8, [(0.15, 0.70, 0.07), (0.25, 0.60, 0.095), (0.36, 0.68, 0.085), (0.46, 0.64, 0.09), (0.58, 0.54, 0.11), (0.70, 0.40, 0.115), (0.80, 0.58, 0.10), (0.90, 0.72, 0.06), (0.71, 0.26, 0.07)]],
  [0, 560, 704, 464, 23, 0.9, [(0.18, 0.68, 0.085), (0.34, 0.54, 0.13), (0.50, 0.44, 0.13), (0.66, 0.58, 0.12), (0.82, 0.70, 0.075)]],
  [704, 560, 704, 464, 37, 1.0, [(0.14, 0.72, 0.06), (0.30, 0.64, 0.10), (0.44, 0.68, 0.08), (0.62, 0.52, 0.13), (0.76, 0.64, 0.10), (0.88, 0.72, 0.05)]],
  [1408, 560, 640, 464, 51, 1.1, [(0.22, 0.70, 0.08), (0.40, 0.58, 0.12), (0.58, 0.64, 0.11), (0.76, 0.70, 0.08)]],
]
# ---- the far things: cut out of our own design drawings (place1.png, place3.png, pieces.png; a folder given as argument)
def poly(size, pts, soft=0, S=2):
    from PIL import ImageDraw
    im = Image.new('L', (size[0] * S, size[1] * S)); ImageDraw.Draw(im).polygon([(x * S, y * S) for x, y in pts], fill=255); a = np.asarray(im.resize(size, Image.LANCZOS), 'f4') / 255; return blur(a, soft) if soft else a
def spread(rgb, known, rs=(3, 8, 20, 60, 160)):
    """fills what is not known with what lies next to it"""
    out = rgb * known[..., None]; w = known.copy()
    for r in rs: b = blur(known, r); v = blur(rgb * known[..., None], r) / np.maximum(b, 1e-4)[..., None]; m = np.clip(b * 3, 0, 1) * (1 - w); out += v * m[..., None]; w += m
    return out / np.maximum(w, 1e-3)[..., None]
def clean(rgb, a): # the colour of the thing itself runs on under its soft edge
    k = (a > 0.93).astype('f4'); f = spread(rgb, k, (2, 5, 14, 40)); t = ss(0.80, 0.97, a)[..., None]; return rgb * t + f * (1 - t)

def tree(src):
    im = np.asarray(Image.open(src + '/place1.png').convert('RGB'), 'f4')[10:760, 1270:2220]; h, w = im.shape[:2]
    G = poly((w, h), [(8, 330), (30, 300), (80, 250), (100, 215), (180, 235), (165, 190), (175, 140), (255, 150), (260, 85), (330, 80), (345, 45), (440, 40), (455, 10), (520, 15), (580, 60), (680, 70), (675, 125), (725, 110), (800, 150), (795, 225), (870, 250), (915, 320), (905, 345), (850, 385), (780, 425), (640, 445), (600, 470), (660, 480), (640, 495), (720, 520), (750, 545), (880, 555), (895, 575), (895, 660), (820, 700), (800, 750), (70, 750), (52, 640), (62, 580), (130, 560), (205, 570), (240, 480), (300, 500), (285, 480), (370, 455), (250, 455), (140, 430), (150, 390)])
    I = poly((w, h), [(415, 400), (425, 330), (440, 300), (500, 300), (512, 345), (530, 380), (545, 420), (560, 430), (560, 470), (636, 480), (618, 520), (690, 535), (740, 582), (872, 582), (880, 648), (740, 700), (600, 720), (100, 720), (68, 660), (68, 600), (150, 610), (165, 585), (185, 585), (200, 610), (215, 640), (225, 580), (262, 540), (320, 528), (322, 500), (300, 492), (340, 470), (375, 478), (385, 445), (410, 440)])
    bg = spread(im, (G < 0.02).astype('f4'), (14, 40, 110, 250)); d = np.sqrt(((im - bg) ** 2).sum(2)); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    gold = ss(38, 92, r - b); a = np.maximum(gold, ss(26, 66, d) * ss(120, 60, np.abs(r - 0) * 0 + np.minimum(np.minimum(r, g), b) - 150)); a = a * blur((G > 0.5).astype('f4'), 1.5); a = np.maximum(a, blur(I, 1.2)) * (1 - poly((w, h), [(770, 610), (950, 590), (950, 750), (740, 750), (770, 690), (800, 660)], 14))
    # small loose dots of sky away, branches whole
    a = np.where(blur(a, 3) < 0.10, 0, a); rgb = clean(im, a); y = np.mgrid[0:h, 0:w][0] / h
    # the pavilion in the crown (place3.png), small, half behind the leaves
    p3 = np.asarray(Image.open(src + '/place3.png').convert('RGB'), 'f4')[30:445, 1400:1900]; hp, wp = p3.shape[:2]; m = poly((wp, hp), [(235, 18), (247, 12), (258, 60), (300, 95), (318, 88), (326, 112), (408, 122), (400, 148), (372, 160), (372, 205), (345, 200), (352, 232), (385, 235), (470, 245), (478, 262), (440, 290), (440, 345), (470, 350), (455, 372), (420, 412), (110, 400), (40, 372), (20, 350), (60, 330), (72, 290), (15, 272), (24, 258), (115, 238), (118, 205), (110, 165), (85, 150), (88, 128), (160, 128), (172, 98), (205, 86), (228, 66)])
    k = 0.42; sz = (int(wp * k), int(hp * k)); q = np.asarray(Image.fromarray(p3.astype('u1')).resize(sz, Image.LANCZOS), 'f4'); mm = np.asarray(Image.fromarray((m * 255).astype('u1')).resize(sz, Image.LANCZOS), 'f4') / 255; mm = blur(mm, 0.7)
    q = np.clip((q / 255) ** 0.80 * 262 + 6, 0, 255) * 0.78 + np.array([255, 214, 130.]) * 0.22; x0, y0 = 372, 140; hh, ww = mm.shape; yy = np.mgrid[0:hh, 0:ww][0] / hh; leaf = ss(0.46, 0.62, noise(ww, hh, (9, 8), np.random.RandomState(8), False, 3) + (yy - 0.80) * 1.1); mm = mm * (1 - leaf * ss(0.62, 0.9, yy)); S = rgb[y0:y0 + hh, x0:x0 + ww]
    sh = blur(mm, 7)[..., None]; S[:] = S * (1 - 0.30 * sh); S[:] = S * (1 - mm[..., None]) + q * mm[..., None]
    n = noise(w, h, (7, 5), np.random.RandomState(3), False, 3); a = a * (1 - ss(0.77, 0.93, y + (n - 0.5) * 0.16)); a[:, :8] = 0; a[:, -8:] = 0
    return np.dstack([rgb, a * 255])

def pieces(src, box, seeds=(), keep=None, tol=10, line=26):
    """a thing from the sheet, without the grey paper: the paper is filled from the border inwards, over soft steps only"""
    im = np.asarray(Image.open(src + '/pieces.png').convert('RGB'), 'f4'); x0, y0, x1, y1 = box; im = im[y0:y1, x0:x1]; h, w = im.shape[:2]; sat = im.max(2) - im.min(2); lum = im.mean(2)
    paper = (sat < line) & (lum > 128) & (np.abs(im - blur(im, 1.6)).max(2) < tol); f = np.zeros((h, w), bool); f[0] = f[-1] = True; f[:, 0] = f[:, -1] = True; f &= paper
    for x, y in seeds: f[y - 2:y + 3, x - 2:x + 3] = True
    for _ in range(3000):
        g = f.copy(); g[1:] |= f[:-1]; g[:-1] |= f[1:]; g[:, 1:] |= f[:, :-1]; g[:, :-1] |= f[:, 1:]; g &= paper | f
        if (g == f).all(): break
        f = g
    a = 1 - blur(f.astype('f4'), 1.1); a = ss(0.66, 0.97, a)
    if keep is not None: a *= poly((w, h), keep)
    return np.dstack([clean(im, a), a * 255])
def put(P, f, x, y, k=1.0, flip=False, tint=1.0):
    im = Image.fromarray(np.clip(f, 0, 255).astype('u1'), 'RGBA'); im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    q = np.asarray(im, 'f4').copy(); q[..., :3] *= tint; h, w = q.shape[:2]; X, Y = int(x), int(y); sx, sy = max(0, -X), max(0, -Y); w = min(w, P.shape[1] - X); h = min(h, P.shape[0] - Y); q = q[sy:h, sx:w]; D = P[Y + sy:Y + h, X + sx:X + w]; a = q[..., 3:] / 255; o = D[..., 3:] / 255; t = a + o * (1 - a)
    D[..., :3] = np.where(t > 0, (q[..., :3] * a + D[..., :3] * o * (1 - a)) / np.maximum(t, 1e-3), D[..., :3]); D[..., 3:] = t * 255

def far(src):
    P = np.zeros((1024, 2048, 4), 'f4'); t = tree(src); P[2:752, 2:952] = t
    isle, gold, pav, green, bam, gate = (pieces(src, b, q) for b, q in (((2050, 20, 2700, 640), ((165, 409), (496, 409), (150, 385))), ((1740, 520, 2370, 1150), ()), ((730, 40, 1330, 670), ((220, 361), (368, 382))), ((1245, 960, 1720, 1490), ((226, 296),)), ((2230, 690, 2700, 1500), ((150, 300), (270, 470), (300, 400))), ((55, 40, 720, 720), ((367, 361),))))
    isle[..., 3] *= poly((650, 620), [(0, 0), (650, 0), (650, 440), (420, 620), (240, 620), (195, 550), (100, 520), (62, 380), (0, 250)]); bare = isle.copy(); bare[:, :, 3] *= 1 - poly((650, 620), [(280, 0), (650, 0), (650, 128), (600, 150), (470, 150), (400, 118), (280, 116)]) # without its pink tree
    gold = gold[:, 20:640]; gold[:, :40, 3] = 0; gold[:70, :160, 3] = 0; gold[330:, :150, 3] = 0; gold[300:, 490:, 3] = 0; gold[:80, 500:, 3] = 0; gold[560:, :, 3] *= 0; pav[:, 520:, 3] *= (np.mgrid[0:630, 0:80][0] < 330); green[430:, 345:, 3] = 0; green[:60, :70, 3] = 0; bam[:, :70, 3] *= (np.mgrid[0:810, 0:70][0] > 230); bam[700:, 370:, 3] = 0; gate[600:, 600:, 3] = 0
    def scene(w, h, *l):
        q = np.zeros((h, w, 4), 'f4')
        for f, x, y, k, fl in l: put(q, f, x, y, k, fl)
        return q
    def wide(f, kx, ky): im = Image.fromarray(np.clip(f, 0, 255).astype('u1'), 'RGBA'); return np.asarray(im.resize((int(im.width * kx), int(im.height * ky)), Image.LANCZOS), 'f4').copy()
    A = scene(500, 500, (isle, 0, 8, 0.77, False))
    B = scene(560, 620, (green, 330, 20, 0.36, True), (wide(bare, 0.86, 0.80), 0, 130, 1, True), (gold, 25, 0, 0.44, True), (pav, 235, 40, 0.36, False))
    C = scene(500, 500, (bam, 130, 0, 0.27, False), (wide(bare, 0.62, 0.62), 40, 110, 1, False), (green, 215, 56, 0.30, False))
    D = scene(560, 380, (gold, 340, 0, 0.30, False), (wide(bare, 0.84, 0.46), 6, 92, 1, True), (gate, 130, 6, 0.235, False), (green, 62, 66, 0.21, False))
    for f, x, y in ((A, 958, 2), (B, 1482, 2), (C, 958, 512), (D, 1482, 632)): P[y:y + f.shape[0], x:x + f.shape[1]] = f
    a = P[..., 3] / 255; b = spread(P[..., :3], (a > 0.02).astype('f4'), (2, 5, 12)); P[..., :3] = np.where((a > 0.02)[..., None], P[..., :3], np.clip(b, 0, 255)); return P

def hills(w=2048, h=256, seed=12):
    """steep hills far away, two rows; r = light from the left (0) to the right (1), g = cracks and trees, b = which row, alpha"""
    rs = np.random.RandomState(seed); Y, X = np.mgrid[0:h, 0:w].astype('f4'); F = np.zeros((h, w, 4), 'f4'); F[..., 0] = 0.5; F[..., 1] = 0.5
    en = [noise(w, h, c, rs, True, 3, 0.55) - 0.5 for c in ((40, 5), (110, 14), (70, 3))]; tr = noise(w, h, (170, 26), rs, True, 2) - 0.5
    for row in (0, 1):
        n = 20 if row == 0 else 13; L = []
        for i in range(n): L.append(((i + rs.uniform(-0.4, 0.4)) * w / n, rs.uniform(26, 62) * (1.0 if row == 0 else 1.15), h * (rs.uniform(0.35, 0.92) if row == 0 else rs.uniform(0.20, 0.55)), rs.uniform(1.6, 3.2), rs.uniform(-0.25, 0.25)))
        for cx, hw, hh, k, lean in sorted(L, key=lambda q: -q[2]):
            t = (h - Y) / hh; dx = (X - cx + w / 2) % w - w / 2 - lean * hw * t; W = hw * (1.0 + 0.55 * np.clip(1 - t, 0, 1) ** 2) * np.sqrt(np.clip(1 - np.clip(t, 0, 1) ** k, 0, 1)) * (1 + en[0] * 0.75 + en[1] * 0.35) + tr * 5 * ss(0.3, 0.9, t); d = W - np.abs(dx); a = ss(-0.7, 0.9, d) * (t < 1.02)
            u = np.clip(dx / np.maximum(W, 1), -1, 1); side = u * 0.5 + 0.5; crack = 0.5 + en[2] * 0.9 + en[1] * 0.5; top = ss(9, 2, d) * ss(0.35, 0.8, t); g = np.clip(crack - 0.35 * top, 0, 1)
            for c, v in ((0, np.clip(side + en[1] * 0.35, 0, 1)), (1, g), (2, np.full_like(a, row))): F[..., c] = F[..., c] * (1 - a) + v * a
            F[..., 3] = np.maximum(F[..., 3], a)
    return np.clip(F, 0, 1) * 255

def moon(src, n=384):
    """the big moon, out of the drawing of the ink pool: the strokes of ink before it are painted away, and the fine grain goes, so it is a brush and not a photograph"""
    im = np.asarray(Image.open(src + '/moon.png').convert('RGB').crop((1310, 98, 1928, 717)), 'f4'); h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype('f4'); cx, cy, r = 310.5, 305.5, 254.0; d = np.hypot(x - cx, y - cy)
    ink = ((x * 0.36 + y > 560) & (im.mean(2) < 208) | (x > 425) & (x < 475) & (y > 425) & (y < 455)).astype('f4'); known = (blur(ink, 5) < 0.06).astype('f4') * (d < r - 5); f = spread(im, known, (3, 7, 16, 40, 90))
    g = np.asarray(Image.fromarray(np.clip(f, 0, 255).astype('u1')).filter(ImageFilter.MedianFilter(7)), 'f4'); g = g * 0.8 + blur(f, 1.2) * 0.2
    g = np.clip((g - 178) * 1.35 + 178, 0, 255); box = (int(cx - r), int(cy - r), int(cx + r), int(cy + r)); return np.asarray(Image.fromarray(g.astype('u1')).crop(box).resize((n, n), Image.LANCZOS), 'f4')

if __name__ == '__main__':
    what = sys.argv[1]; tmp = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
    if what == 'clouds':
        P = np.zeros((1024, 2048, 4), 'f4')
        for x, y, w, h, seed, tail, b in CLOUDS: P[y:y + h, x:x + w] = cloud(w, h, b, seed, tail=tail)
        P[..., 3] *= 1; save(P, 'clouds.webp'); preview(P, tmp + '/clouds.png', (0.62, 0.62, 0.1))
    if what == 'bank': # the wall of clouds at the horizon, goes round without a seam
        rs = np.random.RandomState(5); b = []
        for i in range(26): r = rs.uniform(0.026, 0.062); b.append(((i + rs.uniform(-0.3, 0.3)) / 26, 0.92 - r * 2.2 * rs.uniform(0.6, 2.0), r))
        f = cloud(2048, 384, b, 71, floor=1.12, tail=0, wrap='x', S=2); save(f, 'bank.webp', 84); preview(f, tmp + '/bank.png', (0.62, 0.62, 0.1))
    if what == 'sea':
        f = sea(); save(f[..., :3], 'sea.webp', 90); n = f / 255; l = np.clip((n[..., 0] * 2 - 1) * 0.55 + (n[..., 1] * 2 - 1) * 0.45 + 0.35 + n[..., 2] * 0.45, 0, 1); Image.fromarray(np.tile((l * 255).astype('u1'), (1, 2))).save(tmp + '/sea.png')
    if what == 'wisps': f = wisps(); save(f[..., :3], 'wisps.webp', 70); Image.fromarray(f[..., 0].astype('u1')).save(tmp + '/wisps.png')
    if what == 'tree': f = tree(sys.argv[3]); Image.fromarray(np.clip(f, 0, 255).astype('u1'), 'RGBA').save(tmp + '/tree_cut.png'); a = f[..., 3:] / 255; bg = np.array([70, 130, 210.]); Image.fromarray(np.clip(f[..., :3] * a + bg * (1 - a), 0, 255).astype('u1')).save(tmp + '/tree.png')
    if what == 'pieces':
        for n, box in dict(isle=(2050, 20, 2700, 680), gold=(1740, 520, 2370, 1150), pav=(730, 40, 1330, 670), green=(1245, 960, 1720, 1490), bamboo=(2230, 690, 2700, 1500), gate=(55, 40, 720, 720)).items():
            f = pieces(sys.argv[3], box); Image.fromarray(np.clip(f, 0, 255).astype('u1'), 'RGBA').save(tmp + f'/cut_{n}.png'); a = f[..., 3:] / 255; Image.fromarray(np.clip(f[..., :3] * a + np.array([70, 130, 210.]) * (1 - a), 0, 255).astype('u1')).save(tmp + f'/p_{n}.png')
    if what == 'far': f = far(sys.argv[3]); save(f, 'far.webp', 84); a = f[..., 3:] / 255; Image.fromarray(np.clip(f[..., :3] * a + np.array([70, 130, 210.]) * (1 - a), 0, 255).astype('u1')).save(tmp + '/far.png')
    if what == 'moon': f = moon(sys.argv[3]); save(f, 'moon.webp', 82); Image.fromarray(f.astype('u1')).save(tmp + '/moon.png')
    if what == 'hills': f = hills(); save(f, 'hills.webp', 80); a = f[..., 3:] / 255; l = ss(0.35, 0.65, f[..., :1] / 255 + f[..., 1:2] / 255 - 0.5); c = np.array([88, 128, 190.]) * (1 - l) + np.array([150, 190, 225.]) * l; Image.fromarray((c * a + np.array([170, 210, 240.]) * (1 - a)).astype('u1')).save(tmp + '/hills.png')
