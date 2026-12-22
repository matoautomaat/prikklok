"""WOK WARS: the kitchen asset pack (environment, obstacles, props, tiling textures).

Everything is original and made by this script: numpy for the textures and the
shapes, Blender (as a Python module) for the materials, the ambient occlusion
bake and the glTF export.

  python art/wok/kitchen.py tex            the 12 tiling sets in web/wok/assets/tex
  python art/wok/kitchen.py glb            web/wok/assets/kitchen.glb
  python art/wok/kitchen.py glb --fast     the same without the baked occlusion
  python art/wok/kitchen.py sheet OUT.png [names...]   a Cycles contact sheet

Shapes are written in game space: Y up, 1 unit = 1 m, fronts face +Z.
"""
import math, os, sys, json, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'web', 'wok', 'assets')
WORK = os.environ.get('WOK_WORK', '/tmp/wok-kitchen')
FONT = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
TAU = math.pi * 2

# =====================================================================
#  TEXTURES: periodic by construction, so every set really tiles
# =====================================================================
N = 512

def rs(seed): return np.random.default_rng(seed)

def freq(n=N):
    f = np.fft.fftfreq(n) * n
    return f[None, :], f[:, None]

def noise(seed, cx=8, cy=None, n=N, beta=1.6, hard=False):
    """Periodic coloured noise, 0..1. cx, cy: the coarsest cycles over the tile."""
    cy = cx if cy is None else cy
    fx, fy = freq(n)
    r = np.sqrt((fx / cx) ** 2 + (fy / cy) ** 2)
    amp = 1 / (1 + r ** 2) ** (beta / 2) if not hard else np.exp(-r ** 2)
    a = np.fft.ifft2(np.fft.fft2(rs(seed).standard_normal((n, n))) * amp).real
    a -= a.mean(); a /= a.std() + 1e-9
    return np.clip(a * .2 + .5, 0, 1)

def blur(a, s):
    fx, fy = freq(a.shape[0])
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (math.pi * s / a.shape[0]) ** 2 * (fx ** 2 + fy ** 2))).real

def lerp(a, b, t): return a + (b - a) * t
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(c0, c1, t): return np.asarray(c0, float) + (np.asarray(c1, float) - np.asarray(c0, float)) * t[..., None]
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def ramp(t, *stops):
    """stops: (position, '#hex')"""
    p = [s[0] for s in stops]; c = np.array([hexc(s[1]) for s in stops])
    return np.stack([np.interp(t, p, c[:, k]) for k in range(3)], -1)
def normal(h, k):
    """OpenGL normal map (green up) from a periodic height field."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * .5 * k   # up in the image = +v
    v = np.stack([-dx, -dy, np.ones_like(h)], -1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True) * .5 + .5
def cavity(h, s, k): return np.clip(1 - k * np.maximum(0, blur(h, s) - h), 0, 1)
YY, XX = np.mgrid[0:N, 0:N].astype(float) + .5
def wrapd(a, p): return (a + p / 2) % p - p / 2

def lines(seed, count, lmin, lmax, ang, jit, w=1, n=N):
    """Wrapped scratches: a mask 0..1."""
    r = rs(seed); im = Image.new('L', (n * 2, n * 2), 0); d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = r.uniform(0, n * 2, 2); a = ang + r.normal(0, jit); l = r.uniform(lmin, lmax) * 2
        q = (x + math.cos(a) * l, y + math.sin(a) * l); v = int(r.uniform(90, 255))
        for ox in (-2 * n, 0, 2 * n):
            for oy in (-2 * n, 0, 2 * n):
                d.line((x + ox, y + oy, q[0] + ox, q[1] + oy), fill=v, width=w)
    return np.asarray(im.resize((n, n), Image.BOX), float) / 255

def set_steel():
    br = noise(1, 3, 160, beta=1.3); br2 = noise(2, 1.2, 60, beta=1.2); bl = noise(3, 3)
    sc = lines(4, 70, 30, 160, 0, .12); sc2 = lines(5, 26, 20, 90, .7, .8)
    h = br * .5 + br2 * .3 - sc * .5 - sc2 * .5
    v = .70 + (br - .5) * .16 + (br2 - .5) * .12 + (bl - .5) * .06 + sc * .06 + sc2 * .07
    c = np.stack([v * .985, v, v * 1.02], -1)
    ro = np.clip(.30 + (br - .5) * .22 + (bl - .5) * .22 + sc * .12, .12, .7)
    return c, normal(h, 1.1), np.ones_like(h), ro, np.ones_like(h)

def wood_field(seed, strips, dark, mid, light, off=.35):
    w = N // strips; sid = (XX // w).astype(int); r = rs(seed)
    t = np.zeros((N, N)); por = np.zeros((N, N)); tone = np.zeros((N, N))
    fib = noise(seed + 50, 120, 2.2, beta=1.2)
    for s in range(strips):
        wob = noise(seed + s * 3 + 1, 1.6, 1.3, hard=True) * 2 - 1
        wob2 = noise(seed + s * 3 + 2, 5, 2.2, beta=2) * 2 - 1
        m = sid == s; k = r.integers(3, 6); c0 = r.uniform(.2, .8)
        u = (XX - s * w) / w
        # a cathedral grain: rings around a drifting heart line
        d = np.abs(u - c0 + wob * .45) * k * 1.6 + wob * 1.5 + wob2 * .28 + r.uniform(0, 9)
        fr = d % 1; ring = np.where(fr < .8, fr / .8, (1 - fr) / .2)
        t[m] = (ring * .72 + .28 * (wob2 * .5 + .5))[m]; tone[m] = r.uniform(-1, 1)
    por = sstep(.62, .8, noise(seed + 60, 90, 6, beta=1))
    v = np.clip(1 - t * .66 + (fib - .5) * .32 + tone * off * .45 - .06, 0, 1)
    c = ramp(v, (0, dark), (.5, mid), (1, light)); c *= (1 - por * .16)[..., None]
    e = np.abs(wrapd(XX, w)); seam = 1 - sstep(.6, 2.6, e)
    c *= (1 - seam * .6)[..., None]
    h = -seam * 2.5 - t * .5 + fib * .35 - por * .35
    return c, h, v, seam, por

def set_walnut():
    c, h, v, seam, por = wood_field(11, 4, '#6e3414', '#b8692c', '#e6a257')
    ro = np.clip(.42 + por * .2 + (1 - v) * .12 + seam * .25, 0, 1)
    return c, normal(h, 1.6), np.clip(1 - seam * .5 - por * .12, 0, 1), ro, np.zeros_like(h)

def set_lacquer():
    g = noise(21, 70, 2, beta=1.4); g2 = noise(22, 9, 1.4, beta=1.8); cl = noise(23, 3)
    v = np.clip(.5 + (g - .5) * .38 + (g2 - .5) * .3 + (cl - .5) * .25, 0, 1)
    c = ramp(v, (0, '#8a0b0e'), (.5, '#c0161c'), (1, '#e0302e'))
    h = g * .5 + g2 * .5
    return c, normal(h, .7), np.ones_like(h), np.clip(.16 + (g - .5) * .12 + (cl - .5) * .10, .06, .5), np.zeros_like(h)

def motif(kind, s=128, ss=4):
    """A small brush painted tile motif: a coverage mask."""
    S = s * ss; im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); c = S / 2; w = int(3.4 * ss)
    if kind == 0:      # lotus
        for a, l, b in [(0, 30, 11), (-.62, 28, 9), (.62, 28, 9), (-1.2, 26, 7), (1.2, 26, 7)]:
            p = []
            for i in range(41):
                t = i / 40; q = t * 2 if t < .5 else 2 - t * 2; sd = 1 if t < .5 else -1
                r = l * q * ss; o = sd * math.sin(q * math.pi) ** .8 * b * ss * (1 if q < 1 else 0)
                p.append((c + math.sin(a) * r + math.cos(a) * o, c + 15 * ss - math.cos(a) * r + math.sin(a) * o))
            d.polygon(p, fill=110); d.line(p + p[:1], fill=255, width=w // 2 + 2, joint='curve')
        for k in (0, 1): d.arc((c - (34 - 10 * k) * ss, c + (10 + k * 5) * ss, c + (34 - 10 * k) * ss, c + (24 + k * 4) * ss), 10, 170, fill=255, width=w // 2 + 2)
    elif kind == 1:    # cloud scroll
        def spiral(x, y, r, dirx, turns=1.6):
            p = [(x + dirx * math.cos(t) * r * (1 - t / (turns * TAU) * .86) * ss, y + math.sin(t) * r * (1 - t / (turns * TAU) * .86) * ss) for t in np.linspace(0, turns * TAU, 80)]
            d.line(p, fill=255, width=w, joint='curve')
        spiral(c - 14 * ss, c - 4 * ss, 15, -1); spiral(c + 15 * ss, c - 2 * ss, 13, 1); spiral(c + 1 * ss, c - 17 * ss, 11, 1)
        d.arc((c - 36 * ss, c + 4 * ss, c + 2 * ss, c + 26 * ss), 0, 180, fill=255, width=w); d.arc((c, c + 6 * ss, c + 34 * ss, c + 24 * ss), 0, 180, fill=255, width=w)
    else:              # key fret medallion
        for q in range(4):
            k = Image.new('L', (S, S), 0); e = ImageDraw.Draw(k)
            p = [(6, 34), (34, 34), (34, 12), (18, 12), (18, 23), (26, 23)]
            e.line([(c + x * ss, c - y * ss) for x, y in p], fill=255, width=w, joint='curve')
            e.line([(c - x * ss + 2 * ss, c - y * ss) for x, y in p[:1]] + [(c + 6 * ss, c - 34 * ss)], fill=255, width=w)
            im.paste(255, (0, 0), k.rotate(90 * q))
        d.ellipse((c - 5 * ss, c - 5 * ss, c + 5 * ss, c + 5 * ss), fill=255)
    return np.asarray(im.resize((s, s), Image.LANCZOS), float) / 255

def tile_height(tw, th, off, bev=9, gr=3.2):
    row = (YY // th).astype(int); x = (XX + (row % 2) * off) % N
    ex = np.abs(wrapd(x, tw)); ey = np.abs(wrapd(YY, th)); e = np.minimum(ex, ey)
    # rounded corners
    cx = np.maximum(0, bev + gr - ex); cy = np.maximum(0, bev + gr - ey); e = np.where((cx > 0) & (cy > 0), bev + gr - np.hypot(cx, cy), e)
    t = np.clip((e - gr) / bev, 0, 1); h = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
    return h, e > gr, (x // tw).astype(int), row, e

def set_tile():
    h, on, ix, iy, e = tile_height(128, 128, 0); r = rs(31)
    wav = noise(32, 7, hard=True); fine = noise(33, 40); val = r.uniform(-1, 1, (4, 4))[iy % 4, ix % 4]
    v = np.clip(.55 + val * .22 + (wav - .5) * .5, 0, 1)
    c = ramp(v, (0, '#eee0c0'), (.5, '#faf1dc'), (1, '#fffaf0'))
    for (tx, ty, k) in [(1, 0, 0), (3, 2, 1), (0, 3, 2)]:
        m = np.zeros((N, N)); m[ty * 128:ty * 128 + 128, tx * 128:tx * 128 + 128] = motif(k)
        c = mix(c, hexc('#1f56b0'), np.clip(m, 0, 1) * .92)
    c *= (1 - .16 * (1 - sstep(3, 13, e)))[..., None]
    gc = ramp(fine, (0, '#a08c70'), (1, '#c9b89a')); c = np.where(on[..., None], c, gc)
    H = h * 7 + wav * 2.2 * on + (~on) * fine * 1.2
    return c, normal(H, 1), cavity(H, 5, .13), np.where(on, .10 + (wav - .5) * .06, .85), np.zeros_like(h)

def set_jade():
    h, on, ix, iy, e = tile_height(128, 64, 64, 10, 2.6); r = rs(41)
    wav = noise(42, 9, hard=True); val = r.uniform(-1, 1, (8, 5))[iy % 8, ix % 4]; bl = noise(43, 5)
    v = np.clip(.5 + val * .34 + (bl - .5) * .9, 0, 1)
    c = ramp(v, (0, '#0c7a5e'), (.35, '#1da27b'), (.7, '#45c497'), (1, '#8fe3bd'))
    d1, d2, _ = worley(44, 90); cr = (1 - sstep(.4, 1.6, d2 - d1))      # crackled glaze
    c *= (1 - .16 * cr)[..., None]; c = mix(c, hexc('#0a5a48'), (1 - sstep(3, 12, e)) * .55)
    gc = ramp(noise(45, 40), (0, '#c9b98d'), (1, '#e8dcb8')); c = np.where(on[..., None], c, gc)
    H = h * 7 + wav * 2.4 * on
    return c, normal(H, 1), cavity(H, 5, .13), np.where(on, .10 + (wav - .5) * .08 + cr * .08, .8), np.zeros_like(h)

def worley(seed, count, warp=0, n=N):
    p = rs(seed).uniform(0, n, (count, 2)); x, y = XX, YY
    if warp: x = x + (noise(seed + 1, 5, hard=True) - .5) * warp; y = y + (noise(seed + 2, 5, hard=True) - .5) * warp
    d1 = np.full((n, n), 1e9); d2 = d1.copy(); idx = np.zeros((n, n), int)
    for i, (px, py) in enumerate(p):
        d = np.hypot(wrapd(x - px, n), wrapd(y - py, n)); m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); idx = np.where(m, i, idx); d1 = np.where(m, d, d1)
    return d1, d2, idx

def set_bamboo():
    k = 8; w = N / k; sid = (XX // w).astype(int); u = (XX % w) / w * 2 - 1; r = rs(51)
    e = 1 - np.abs(u); rd = np.sqrt(np.clip(1 - u ** 4, 0, 1)); gap = 1 - sstep(.02, .10, e)
    fib = noise(52, 150, 2, beta=1.1); bl = noise(53, 4, 2); node = np.zeros((N, N)); ridge = np.zeros((N, N)); dv = np.zeros((N, N))
    for s in range(k):
        m = sid == s; dv[m] = r.uniform(-1, 1)
        y0 = r.uniform(0, N)
        for j in range(2):
            d = wrapd(YY - y0 - j * N / 2 - r.uniform(-30, 30), N) + 2.5 * u ** 2
            node[m] = np.maximum(node, np.exp(-(d / 5) ** 2))[m]; ridge[m] = np.maximum(ridge, np.exp(-((d - 7) / 9) ** 2))[m]
    v = np.clip(.52 + dv * .2 + (fib - .5) * .7 + (bl - .5) * .4, 0, 1)
    c = ramp(v, (0, '#a5702a'), (.45, '#d9a94e'), (1, '#f6da8d'))
    c = mix(c, hexc('#8a5a22'), np.clip(node * .8 + gap * .9, 0, 1)); c = mix(c, hexc('#ffeeb0'), ridge * .28); c *= (.72 + .28 * rd)[..., None]; c *= (1 - gap * .55)[..., None]
    h = rd * 9 + ridge * 2.2 - node * 2 + fib * .9
    return c, normal(h, .8), np.clip(cavity(h, 5, .09) - gap * .25, 0, 1), np.clip(.40 + (fib - .5) * .3 + gap * .3, 0, 1), np.zeros_like(h)

def set_weave():
    k = 8; w = N / k; ix = (XX // w).astype(int); iy = (YY // w).astype(int); u = (XX % w) / w * 2 - 1; v = (YY % w) / w * 2 - 1
    over = (ix + iy) % 2 == 0           # the vertical strip is on top
    fv = noise(61, 170, 3, beta=1.1); fh = noise(62, 3, 170, beta=1.1); r = rs(63)
    tv = r.uniform(-1, 1, k)[ix]; tw = r.uniform(-1, 1, k)[iy]
    def strip(a, b): return np.sqrt(np.clip(1 - (np.abs(a) / .93) ** 6, 0, 1)) * (.35 + .65 * np.cos(b * math.pi / 2 * .92))
    hv = strip(u, v); hh = strip(v, u); h = np.where(over, hv, hh)
    # the strip below shows in the gaps next to the top one
    f = np.where(over, fv, fh); t = np.where(over, tv, tw); gap = 1 - sstep(.0, .5, h)
    q = np.clip(.55 + t * .22 + (f - .5) * .8 - (1 - h) * .25, 0, 1)
    c = ramp(q, (0, '#94601f'), (.5, '#d6a54c'), (1, '#f8df9a')); c = mix(c, hexc('#4a2a0e'), gap * .85)
    H = h * 11 + f * 1.1
    return c, normal(H, .8), np.clip(cavity(H, 7, .09) - gap * .3, 0, 1), np.clip(.45 + (f - .5) * .3 + gap * .3, 0, 1), np.zeros_like(h)

def set_ice():
    d1, d2, idx = worley(71, 14, 90); a1, a2, _ = worley(75, 46, 60)
    cr = 1 - sstep(.4, 4.2, d2 - d1); cr2 = (1 - sstep(.2, 2.6, a2 - a1)) * sstep(.45, .7, noise(78, 4)); halo = np.exp(-(d2 - d1) / 14)
    fr = noise(79, 16, beta=1.9); cl = noise(80, 4); fro = sstep(.48, .8, noise(81, 4, beta=3)) * (.35 + fr * .65); tone = rs(82).uniform(-1, 1, 14)[idx]
    v = np.clip(.42 + (cl - .5) * .9 + tone * .13 + halo * .14, 0, 1)
    c = ramp(v, (0, '#6fc6ec'), (.5, '#a6e2f8'), (1, '#dff7ff')); c = mix(c, (1, 1, 1), np.clip(fro * .62 + cr * .85 + cr2 * .55, 0, 1))
    h = -cr * 3 - cr2 * 1.5 + blur(fro, 1.6) * 3 + blur(cl, 3) * 5
    return c, normal(h, 1), np.clip(1 - cr * .25, 0, 1), np.clip(.08 + fro * .5 + cr * .3 + (cl - .5) * .08, .04, .9), np.zeros_like(h)

def set_cloth():
    k = 4; w = N / k
    def band(a): q = np.abs(wrapd(a - w / 4, w)); return 1 - sstep(w / 4 - 1.2, w / 4 + 1.2, q)
    a, b = band(XX), band(YY); p = 4.0
    tx = np.abs(np.sin(XX * math.pi / p)); ty = np.abs(np.sin(YY * math.pi / p)); top = ((XX // p + YY // p) % 2 == 0)
    r = np.where(top, a, b); mixr = np.clip((a + b) * .5 * .55 + r * .45, 0, 1); fz = noise(91, 60); fold = noise(92, 3, hard=True)
    c = mix(hexc('#fff3dc'), hexc('#cf1f27'), np.where((a + b) > 1.5, 1, mixr * .86))
    h = np.where(top, tx * (1 - ty * .3), ty * (1 - tx * .3)); c *= (.86 + .14 * blur(h, .7) + (fz - .5) * .12)[..., None]
    H = h * 1.3 + fold * 14 + fz * .8
    return c, normal(H, .8), np.clip(.82 + h * .18, 0, 1), np.clip(.86 + (fz - .5) * .15, 0, 1), np.zeros_like(h)

def set_flour():
    c, h, v, seam, por = wood_field(11, 4, '#6a3414', '#b46a30', '#dea056')
    big = noise(101, 2.6, beta=2.4); gr = noise(102, 60, beta=1.5); sw = noise(103, 12, 3, beta=2.4); dust = sstep(.38, .68, big + (gr - .5) * .16 + (sw - .5) * .3)
    spk = sstep(.74, .8, noise(104, 170, beta=.4)); m = np.clip(dust * .93 + .13 + spk * .5, 0, 1)
    c = mix(c, hexc('#fffaf0'), m * .95); c *= (1 - .06 * (gr - .5))[..., None]
    H = h * (1 - dust * .8) + blur(dust, 1.5) * 5 + blur(gr, .8) * dust * 1.6 + blur(spk, .7)
    return c, normal(H, 1), np.clip(1 - seam * .4 * (1 - dust), 0, 1), np.clip(.45 + m * .5, 0, .97), np.zeros_like(h)

def set_noodle():
    r = rs(111); k = 13; best = np.full((N, N), -1e9); col = np.zeros((N, N)); hl = np.zeros((N, N)); y = YY / N * TAU
    for layer in range(2):
        for s in range(k):
            x0 = (s + .5 * layer + r.uniform(-.18, .18)) * N / k; w = r.uniform(18.5, 23)
            cx = x0 + r.uniform(4, 12) * np.sin(y + r.uniform(0, TAU)) + r.uniform(2, 6) * np.sin(2 * y + r.uniform(0, TAU)) + r.uniform(0, 2) * np.sin(3 * y + r.uniform(0, TAU))
            u = wrapd(XX - cx, N) / w
            z = np.where(np.abs(u) < 1, np.sqrt(np.clip(1 - u * u, 0, 1)), -9) + layer * .55 - .55 + .3 * np.sin(y * r.integers(1, 3) + r.uniform(0, TAU))
            m = z > best; best = np.where(m, z, best); col = np.where(m, r.uniform(0, 1), col); hl = np.where(m, 1 - np.abs(u), hl)
    best = np.clip(best, -1.2, 2); f = noise(112, 60, 5); g = np.clip((best + .9) / 2.2, 0, 1)
    v = np.clip(.18 + g * .55 + (col - .5) * .22 + (f - .5) * .3, 0, 1)
    c = ramp(v, (0, '#a8641a'), (.3, '#e0a23a'), (.65, '#f6cf6c'), (1, '#ffeeb4')); H = blur(best, .8) * 20
    return c, normal(H, .75), np.clip(.35 + g * .8, 0, 1), np.clip(.30 + (f - .5) * .2 + (1 - g) * .25, 0, 1), np.zeros_like(best)

def set_belt():
    rib = .5 + .5 * np.sin(YY * TAU / 16); gr = noise(121, 90, beta=.7); bl = noise(122, 4); hr = []
    P = N / 2; d = (YY - np.abs(XX - N / 2) * .62) % P            # apex up: the arms fall away to the sides
    ch = sstep(28, 31, d) * (1 - sstep(94, 97, d)); edge = np.abs(XX - N / 2) > N / 2 - 34; ch = ch * (1 - edge)
    c = ramp(np.clip(.4 + (gr - .5) * .5 + (bl - .5) * .5 + (rib - .5) * .3, 0, 1), (0, '#1d1d22'), (1, '#43434b'))
    wear = np.clip(sstep(.70, .84, noise(123, 14, beta=1.6)) * .4, 0, 1); yc = ramp(np.clip(.6 + (bl - .5) * .5 + (gr - .5) * .3, 0, 1), (0, '#e79a10'), (1, '#ffc935'))
    m = ch * (1 - wear); c = c * (1 - m[..., None]) + yc * m[..., None]; c = np.where(edge[..., None], c * .72, c)
    H = rib * 1.6 * (1 - ch) + ch * 2.4 + blur(gr, .8) * 1.2 + edge * 5.0
    return c, normal(H, 1), np.clip(.8 + rib * .2, 0, 1), np.clip(.66 + (gr - .5) * .3 - m * .18, 0, 1), np.zeros_like(H)

SETS = dict(steel=set_steel, walnut=set_walnut, lacquer=set_lacquer, tile=set_tile, jade=set_jade, bamboo=set_bamboo,
            weave=set_weave, ice=set_ice, cloth=set_cloth, flour=set_flour, noodle=set_noodle, belt=set_belt)
_cache = {}
def texset(n):
    if n not in _cache:
        c, nm, ao, ro, me = SETS[n](); _cache[n] = (np.clip(c, 0, 1), nm, np.stack([np.clip(ao, 0, 1), np.clip(ro, .03, 1), me], -1))
    return _cache[n]
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))

def make_textures():
    d = os.path.join(OUT, 'tex'); os.makedirs(d, exist_ok=True)
    for n in SETS:
        for a, suf, cap in zip(texset(n), 'cnr', (88, 90, 70)):
            im = img(a); p = os.path.join(d, f'{n}_{suf}.webp')
            for q in (90, 84, 78, 70, 62, 54, 46, 38, 30):
                im.save(p, quality=q, method=6)
                if os.path.getsize(p) <= cap * 1024: break
            print(f'{n}_{suf} {os.path.getsize(p) // 1024}KB q{q}')

# =====================================================================
#  EMBEDDED ATLASES: painted for the GLB
# =====================================================================
RAMPS = {   # name: (detail, stops from the top of a part to its bottom)
    'jade':    ('n', (0, '#8ff0cb'), (.3, '#2fbf93'), (.75, '#0f8f6c'), (1, '#086049')),
    'celadon': ('n', (0, '#e2fbe9'), (.4, '#a5e3c4'), (1, '#5cb994')),
    'white':   ('0', (0, '#fffdf6'), (.6, '#fbf3e4'), (1, '#e9dcc6')),
    'dough':   ('n', (0, '#fff3d6'), (.4, '#fdebc6'), (.75, '#f8d9a2'), (1, '#dfa866')),
    'blue':    ('n', (0, '#4d8fe8'), (.5, '#1f5fc4'), (1, '#123c8c')),
    'red':     ('n', (0, '#f2453a'), (.5, '#d11f22'), (1, '#930f16')),
    'chili':   ('s', (0, '#ff6a2a'), (.25, '#f0281e'), (.7, '#d3121c'), (1, '#a00a18')),
    'stem':    ('s', (0, '#a6d653'), (.5, '#5fae35'), (1, '#2f7a28')),
    'onion':   ('S', (0, '#a4561c'), (.12, '#d9852a'), (.5, '#f0a63c'), (.86, '#d67f24'), (1, '#9c5620')),
    'purple':  ('S', (0, '#5d1546'), (.14, '#8e2268'), (.5, '#b8398a'), (.86, '#8a2064'), (1, '#e6cdb0')),
    'garlic':  ('S', (0, '#e9d9b6'), (.25, '#fff7e6'), (.7, '#f7e6ea'), (.92, '#d9a9c4'), (1, '#c9b08a')),
    'leaf':    ('L', (0, '#8bd84a'), (.4, '#43ab38'), (1, '#1c7a34')),
    'bok':     ('L', (0, '#2f9a3a'), (.34, '#5cc04a'), (.5, '#c8ea9c'), (.66, '#fbfdee'), (1, '#eaf3cf')),
    'scallion':('s', (0, '#1f8a3c'), (.45, '#4fbb4a'), (.72, '#bfe58d'), (.84, '#fbfdf0'), (1, '#f6efdc')),
    'cap':     ('p', (0, '#c98a4a'), (.4, '#9a5a2a'), (.85, '#6b3718'), (1, '#4c2410')),
    'cream':   ('n', (0, '#fff4d8'), (1, '#ecd3a2')),
    'lemon':   ('p', (0, '#ffe94a'), (.5, '#ffd21f'), (1, '#eea712')),
    'tofu':    ('n', (0, '#fffaea'), (.5, '#fcf1d4'), (1, '#f0dcae')),
    'nori':    ('p', (0, '#2c5138'), (1, '#12291c')),
    'sugar':   ('w', (0, '#ffffff'), (1, '#e9eef6')),
    'cork':    ('p', (0, '#dcae74'), (.6, '#c08a4e'), (1, '#8f5f30')),
    'ginger':  ('S', (0, '#f0c987'), (.5, '#d9a55b'), (1, '#a8743a')),
    'cookie':  ('n', (0, '#ffdb8c'), (.45, '#f0ae4c'), (.85, '#d07f2a'), (1, '#9c5218')),
    'soy':     ('0', (0, '#8a3a16'), (.35, '#4a1a0c'), (1, '#220a06')),
    'corn':    ('n', (0, '#fffef4'), (.5, '#fff3cc'), (.8, '#ffcf52'), (1, '#e69a1e')),
    'black':   ('n', (0, '#4a464c'), (1, '#1d1b20')),
    'pink':    ('0', (0, '#ffb3a6'), (1, '#f47f78')),
    'orange':  ('n', (0, '#ffb347'), (1, '#ec6b1c')),
    'stalk':   ('s', (0, '#a9dc62'), (.5, '#6fbb45'), (1, '#3f8c39')),
    'pea':     ('0', (0, '#b9f26a'), (.6, '#63c43c'), (1, '#3a9331')),
    'cushion': ('n', (0, '#f7c94a'), (1, '#d9901c')),
    'soil':    ('p', (0, '#6e452a'), (1, '#3c2214')),
}
RIDX = {k: i for i, k in enumerate(RAMPS)}

def tex_ramps():
    a = np.zeros((512, 512, 3)); vv, uu = np.mgrid[0:128, 0:64] / np.array([127., 63.])[:, None, None]
    for k, i in RIDX.items():
        det, *st = RAMPS[k]; r = rs(300 + i)
        n = noise(400 + i, 10, 10, 128)[:, :64]; str_ = noise(430 + i, 18, 1.2, 128, beta=1.8)[:, :64]; sp = noise(460 + i, 50, 50, 128, beta=.8)[:, :64]
        t = vv + (n - .5) * .05; m = np.ones_like(t)
        if det == 'n': m += (n - .5) * .12
        if det == 's': t = t + (str_ - .5) * .10; m += (str_ - .5) * .22
        if det == 'S': t = t + (str_ - .5) * .16; m += (str_ - .5) * .75 - sstep(.66, .74, str_) * .10
        if det == 'L': m += (1 - sstep(0, .07, np.abs(((vv * 5 + np.abs(uu - .5) * 1.6) % 1) - .5))) * .16 * (vv < .62) + (n - .5) * .25
        if det == 'p': m += (sp - .5) * .5 + (n - .5) * .12
        if det == 'w': m += (sp - .5) * .16
        c = np.clip(ramp(np.clip(t, 0, 1), *st) * m[..., None], 0, 1)
        y, x = i // 8 * 128, i % 8 * 64; a[y:y + 128, x:x + 64] = c
    return a

class Pen:
    """A supersampled canvas in pixel units."""
    def __init__(s, w, h, bg, ss=3): s.s = ss; s.im = Image.new('RGB', (w * ss, h * ss), bg); s.d = ImageDraw.Draw(s.im); s.w, s.h = w, h
    def _p(s, p): return [(x * s.s, y * s.s) for x, y in p]
    def line(s, p, c, w=1, close=False): p = s._p(list(p) + ([p[0]] if close else [])); s.d.line(p, fill=c, width=max(1, int(w * s.s)), joint='curve'); r = w * s.s / 2 - .5; [s.d.ellipse((x - r, y - r, x + r, y + r), fill=c) for x, y in (p[0], p[-1])]
    def poly(s, p, c, o=None, w=1): s.d.polygon(s._p(p), fill=c); (o and s.line(list(p), o, w, True))
    def disc(s, x, y, r, c, o=None, w=1): s.d.ellipse([v * s.s for v in (x - r, y - r, x + r, y + r)], fill=c, outline=o, width=max(1, int(w * s.s)))
    def rect(s, a, c, r=0, o=None, w=1): s.d.rounded_rectangle([v * s.s for v in a], r * s.s, fill=c, outline=o, width=max(1, int(w * s.s)))
    def text(s, x, y, t, size, c, bold=1): s.d.text((x * s.s, y * s.s), t, font=ImageFont.truetype(FONT, int(size * s.s)), fill=c, anchor='mm', stroke_width=int(bold * s.s), stroke_fill=c)
    def arr(s): return np.asarray(s.im.resize((s.w, s.h), Image.LANCZOS), float) / 255

def petal(x, y, a, l, b, k=14, tip=.35):
    p = []
    for sd in (1, -1):
        for i in range(k + 1):
            t = i / k if sd > 0 else 1 - i / k; o = sd * b * math.sin(math.pi * t ** (1 - tip * .6)) ** .85; r = l * t
            p.append((x + math.cos(a) * r - math.sin(a) * o, y + math.sin(a) * r + math.cos(a) * o))
    return p
def curl(x, y, r, a0, dirn, turns=1.4, k=40): return [(x + math.cos(a0 + dirn * t) * r * (1 - .85 * t / (turns * TAU)), y + math.sin(a0 + dirn * t) * r * (1 - .85 * t / (turns * TAU))) for t in np.linspace(0, turns * TAU, k)]
B1, B2, B3 = '#1b4fae', '#6f9fe0', '#c4dcf8'

def tex_porc():
    p = Pen(512, 512, '#fffaf0')
    for i in range(5):                                   # 0-170 lotus scroll
        x = i * 128; vine = [(x + t * 128, 85 + 44 * math.sin(t * TAU)) for t in np.linspace(0, 1, 40)]; p.line(vine, B1, 3)
        for cx, cy, up in ((x + 32, 62, -1), (x + 96, 108, 1)):
            for a in (-1.15, 1.15, -.6, .6, 0): p.poly(petal(cx, cy, up * math.pi / 2 + a, 34 - abs(a) * 7, 10), B2 if a else B3, B1, 1.8)
            p.disc(cx, cy, 4, B1)
        p.line(curl(x + 32, 116, 15, -1.5, 1), B1, 2.6); p.line(curl(x + 96, 54, 15, 1.6, 1), B1, 2.6)
        for a, cx, cy in ((.6, x + 58, 84), (2.4, x + 70, 84), (-.7, x + 122, 84), (3.8, x + 6, 84)): p.poly(petal(cx, cy, a, 20, 5), B1)
    for y in (4, 166): p.line([(0, y), (512, y)], B1, 3.5)
    p.rect((0, 174, 512, 242), '#fffaf0')                # 176-240 sea waves
    for row in range(5):
        for i in range(-1, 17):
            x = i * 32 + (row % 2) * 16; y = 196 + row * 13
            for r, c in ((16, B1), (13, '#fffaf0'), (9.5, B2), (6.5, '#fffaf0'), (3.5, B1)): p.disc(x + 16, y, r, c)
    p.rect((0, 241, 512, 300), '#fffaf0')
    for i in range(16):                                  # 246-294 key fret
        x = i * 32; p.line([(x + 2, 290), (x + 2, 254), (x + 27, 254), (x + 27, 280), (x + 11, 280), (x + 11, 266), (x + 19, 266)], B1, 3.6); p.line([(x + 2, 290), (x + 34, 290)], B1, 3.6)
    p.rect((0, 300, 512, 362), '#fffaf0'); p.rect((0, 364, 512, 422), B1)
    for i in range(16): p.disc(i * 32 + 16, 393, 7, '#fffaf0'); p.disc(i * 32 + 16, 393, 3, B1); p.disc(i * 32, 380, 2.5, B3); p.disc(i * 32, 406, 2.5, B3)
    p.rect((0, 424, 512, 512), '#fffaf0')
    for i in range(5):                                   # 426-510 clouds
        x = i * 128
        for cx, cy, r, d in ((x + 30, 462, 17, 1), (x + 62, 452, 21, -1), (x + 94, 466, 15, -1)): p.disc(cx, cy, r + 2, B3); p.line(curl(cx, cy, r, 1.57, d, 1.5), B1, 3)
        p.line([(x + 14, 486), (x + 112, 486)], B1, 3); p.line([(x + 40, 495), (x + 134, 495)], B2, 2.4)
    a = p.arr(); g = noise(501, 5); return a * (.95 + .08 * g)[..., None]

def tex_plate():
    p = Pen(512, 512, '#fffaf0'); c = 256
    p.disc(c, c, 254, B1); p.disc(c, c, 243, '#fffaf0')
    for i in range(32):                                  # petal border
        a = i / 32 * TAU; p.poly(petal(c + math.cos(a) * 176, c + math.sin(a) * 176, a, 60, 14), B2 if i % 2 else B3, B1, 2.4)
    p.disc(c, c, 180, B1); p.disc(c, c, 172, '#fffaf0'); p.disc(c, c, 168, '#fffaf0', B2, 2)
    for i in range(8):                                   # cloud scrolls
        a = i / 8 * TAU; x, y = c + math.cos(a) * 138, c + math.sin(a) * 138
        p.line(curl(x, y, 19, a + 1.6, 1, 1.5), B1, 4); p.line(curl(c + math.cos(a + .27) * 128, c + math.sin(a + .27) * 128, 11, a, -1, 1.3), B2, 3.4)
    for k, (n, l, b, col) in enumerate(((8, 104, 30, B3), (8, 82, 24, B2), (8, 54, 17, B3))):
        for i in range(n): p.poly(petal(c, c, (i + .5 * (k % 2)) / n * TAU, l, b), col, B1, 3)
    p.disc(c, c, 20, '#f2b632', B1, 3); [p.disc(c + math.cos(i / 7 * TAU) * 11, c + math.sin(i / 7 * TAU) * 11, 2.6, '#a8641a') for i in range(7)]
    return p.arr() * (.95 + .08 * noise(502, 4))[..., None]

LAB = dict(soy=(0, 0, 150, 210), chili=(154, 0, 304, 150), fu=(308, 0, 408, 100), sugar=(412, 0, 508, 96), n1=(308, 104, 372, 168), n2=(376, 104, 440, 168), n3=(444, 104, 508, 168),
           wine=(154, 154, 304, 304), spice=(308, 172, 404, 268), note=(408, 172, 508, 268), plaque=(0, 308, 256, 404), panel=(0, 408, 256, 508), tray=(264, 308, 508, 508), pap=(0, 214, 150, 304))
def tex_label():
    G, R, C, K = '#f0b429', '#c8161d', '#fff1d0', '#3a1208'
    p = Pen(512, 512, R)
    def fr(k, bg, o, w=5, m=5, r=10): a = LAB[k]; p.rect(a, bg); p.rect((a[0] + m, a[1] + m, a[2] - m, a[3] - m), bg, r, o, w); return (a[0] + a[2]) / 2, (a[1] + a[3]) / 2
    x, y = fr('soy', C, R, 6); p.disc(x, y - 38, 44, R); p.text(x, y - 38, '醬', 62, '#fff6dc', 2); p.text(x, y + 38, '油', 56, K, 2)
    p.line([(18, 186), (132, 186)], G, 5); p.line([(30, 194), (120, 194)], R, 3)
    x, y = fr('chili', '#ffcf3f', R, 7, 4, 14); p.text(x, y + 2, '辣', 104, R, 4)
    x, y = fr('fu', R, G, 4, 5, 45); p.disc(x, y, 38, G); p.disc(x, y, 34, R); p.text(x, y, '福', 50, '#ffd25a', 2)
    x, y = fr('sugar', '#fff7ea', '#e0424a', 5, 4, 12); p.text(x, y, '糖', 62, '#d11f22', 2.6)
    for k, t, c in (('n1', '1', '#ffcf3f'), ('n2', '2', '#e6edf5'), ('n3', '3', '#ef9a52')):
        a = LAB[k]; p.rect(a, '#b3131a'); x, y = (a[0] + a[2]) / 2, (a[1] + a[3]) / 2; p.disc(x, y, 30, '#7d0a0c'); p.disc(x, y, 28, c); p.disc(x, y, 23, c, '#7d0a0c', 2); p.text(x, y - 1, t, 40, '#7d0a0c', 2.4)
    a = LAB['wine']; x, y = 229, 229; p.rect(a, '#fffaf0'); p.poly([(x, 158), (300, y), (x, 300), (158, y)], R); p.poly([(x, 168), (290, y), (x, 290), (168, y)], R, G, 4); p.text(x, y, '醋', 74, '#ffe9b0', 2.6)
    a = LAB['spice']; x, y = 356, 220; p.rect(a, '#fff4dc'); p.rect((312, 176, 400, 264), '#fff4dc', 8, '#c8161d', 4); [p.poly(petal(x, y, i / 6 * TAU, 32, 9), '#f0b429' if i % 2 else '#e0424a') for i in range(6)]; p.disc(x, y, 8, '#7a2a10')
    a = LAB['note']; p.rect(a, '#fff6a8'); [p.line([(420, 192 + i * 13), (420 + w, 192 + i * 13)], '#5b6a86', 3.2) for i, w in enumerate((62, 74, 48, 70))]; p.line(curl(478, 250, 8, 0, 1), '#d11f22', 3)
    a = LAB['plaque']; p.rect(a, '#8a0b0e'); p.rect((6, 314, 250, 398), '#a10f14', 10, G, 6); p.text(72, 355, '鑊', 72, '#ffd75e', 3); p.text(184, 355, '戰', 72, '#ffd75e', 3); p.disc(128, 355, 7, '#ffd75e')
    a = LAB['panel']; p.rect(a, '#d11f22'); p.rect((8, 416, 248, 500), '#a8141a', 14, '#ffd75e', 4); p.rect((24, 430, 116, 486), '#16262a', 8); p.text(70, 458, '88', 44, '#7dffd0', 1.6)
    [p.disc(x, y, 12, c) for x, y, c in ((144, 444, '#ffd75e'), (180, 444, '#fff4dc'), (216, 444, '#7ad06a'), (144, 476, '#fff4dc'), (180, 476, '#ff8a3c'), (216, 476, '#fff4dc'))]
    a = LAB['pap']; p.rect(a, '#d11f22'); [p.line(curl(18 + i * 38, 259 + (i % 2) * 14 - 7, 15, 0, 1 if i % 2 else -1), G, 3.4) for i in range(4)]; p.line([(0, 222), (150, 222)], G, 4); p.line([(0, 296), (150, 296)], G, 4)
    a = LAB['tray']; x, y = 386, 408; p.rect(a, '#b3131a'); p.rect((272, 316, 500, 500), '#b3131a', 20, G, 3.4); p.rect((280, 324, 492, 492), '#b3131a', 14, G, 1.6)
    for sx in (-1, 1):
        for sy in (-1, 1): p.line(curl(x + sx * 82, y + sy * 58, 17, 0, sx * sy, 1.6), G, 3.4); p.line(curl(x + sx * 54, y + sy * 66, 10, 0, -sx * sy, 1.4), G, 2.8)
    for k, (l, b) in enumerate(((58, 15), (40, 11))):
        for i in range(10): p.poly(petal(x, y, (i + k * .5) / 10 * TAU, l, b), '#d8262b' if k else '#c81a20', G, 2.4)
    p.disc(x, y, 12, G)
    return p.arr()

def tex_contents():
    a = np.zeros((512, 512, 3)); r = rs(601)
    def balls(y0, y1, cols, rad, dens, bg, x0=0, x1=512):
        im = Image.new('RGB', (512 * 2, 512 * 2), 0); d = ImageDraw.Draw(im); d.rectangle((x0 * 2, y0 * 2, x1 * 2, y1 * 2), fill=bg)
        for _ in range(int(dens)):
            x, y, q = r.uniform(x0, x1), r.uniform(y0, y1), r.uniform(.8, 1.2) * rad; c = hexc(cols[r.integers(len(cols))]) * r.uniform(.8, 1.08)
            for ox in (0, 512, -512) if x1 - x0 == 512 else (0,):
                X, Y = (x + ox) * 2, y * 2; Q = q * 2
                for k, (s, m) in enumerate(((1.12, .45), (1, 1), (.42, 1.35))):
                    o = -Q * .28 * (k == 2); d.ellipse((X - Q * s + o, Y - Q * s + o, X + Q * s + o, Y + Q * s + o), fill=tuple(int(np.clip(v * m, 0, 1) * 255) for v in c))
        im = np.asarray(im.resize((512, 512), Image.LANCZOS), float) / 255; a[y0:y1, x0:x1] = im[y0:y1, x0:x1]
    # 0-128: a layered storage jar
    a[0:14] = hexc('#dff3ee'); balls(14, 44, ('#d3201f', '#b01218', '#ee4a2a'), 6.5, 420, '#5a0a0a'); balls(44, 72, ('#f7e7b8', '#fff4d2', '#ecd08a'), 4.6, 800, '#a88a4a')
    balls(72, 98, ('#4f9a3a', '#74bb48', '#3a7a30'), 5.5, 560, '#1c3c16'); balls(98, 128, ('#8a4a22', '#6a3216', '#a5622e'), 7, 400, '#2a1208')
    for y in (44, 72, 98):
        w = 2.5 * np.sin(np.arange(512) / 512 * TAU * 5) + 1.5 * np.sin(np.arange(512) / 512 * TAU * 11)
        for x in range(512): q = int(y + w[x]); a[min(q, y):max(q, y), x] = a[min(y + 4, 127) if q < y else y - 4, x]
    # 128-256: chilli oil
    t = np.linspace(0, 1, 128)[:, None] * np.ones((1, 512)); n = noise(602, 6)[128:256]; c = ramp(np.clip(t + (n - .5) * .16, 0, 1), (0, '#ff9a2e'), (.3, '#f2551c'), (.6, '#c81e14'), (1, '#7a0c0c')); a[128:256] = c
    keep = a[176:256].copy(); balls(176, 256, ('#d9241c', '#a80f12', '#f7d27a', '#ee5a24'), 4.2, 1500, '#7a0c0c'); m = sstep(0, .5, np.linspace(0, 1, 80))[:, None, None]; a[176:256] = keep * (1 - m) + a[176:256] * m
    # 256-384: eight spices, 64 px each
    for i, (cs, bg, q) in enumerate(((('#e8431f', '#c92a14'), '#7a140a', 2.2), (('#f6b21c', '#e0920c'), '#9a5a06', 1.8), (('#3b2a24', '#5a4236'), '#17100d', 4), (('#5fae3c', '#3f8a2e'), '#1f4a18', 3.4),
                                      (('#f7ead0', '#fff8ea'), '#c0a676', 2.6), (('#a5402a', '#7a2a1c'), '#3a120c', 5), (('#d98a3a', '#b86a24'), '#6a3a10', 3), (('#c43a78', '#96265a'), '#4a0f2c', 3.6))):
        balls(256, 384, cs, q, 128 * 64 / (q * q) * .8, bg, i * 64, i * 64 + 64)
    # 384-512: sesame and peppercorn mix
    balls(384, 512, ('#fff0c8', '#2e2420', '#fff0c8', '#e2b45c'), 5, 1900, '#8a6a34')
    sh = np.clip(1 - np.abs(((XX / 512 * 2 + .12) % 1) - .5) / .05, 0, 1) ** 2 * .30          # a painted reflection
    return np.clip(a + (sh * (YY < 512))[..., None], 0, 1)

def tex_wok():
    r = np.hypot(XX - 256, YY - 256) / 256; n = noise(701, 4, hard=True) * .7 + noise(704, 9, beta=2.4) * .3; n2 = noise(702, 40, beta=1.2); t = r + (n - .5) * .22
    c = ramp(t, (0, '#50505e'), (.24, '#665c66'), (.40, '#a0673c'), (.52, '#dd9c42'), (.61, '#c0608a'), (.70, '#666fd0'), (.79, '#63b2cc'), (.89, '#b8b6b0'), (1, '#d6d2ca'))
    sc = lines(703, 160, 14, 80, .8, .9, 2); c = c * (.9 + (n2 - .5) * .25 + sc * .35)[..., None]
    ro = np.clip(.30 + (n - .5) * .5 + (n2 - .5) * .2, .15, .7); return c, ro
def tex_hammer():
    d1, d2, _ = worley(711, 34, n=N); h = -np.clip(1 - d1 / 62, 0, 1) ** 1.4 * 16; return normal(blur(h, 2.5), .55)

def tex_board():
    dx, dy = XX - 262, YY - 246; a = np.arctan2(dy, dx); r = np.hypot(dx, dy); w = noise(721, 3, hard=True); f = noise(722, 90, beta=1.1); f2 = noise(723, 26, beta=1.4)
    q = r + (w - .5) * 46 + 4 * np.sin(a * 5 + 1) + 3 * np.sin(a * 9); fr = (q / 17 + (w - .5) * 2) % 1; ring = np.where(fr < .82, fr / .82, (1 - fr) / .18)
    v = np.clip(.86 - ring * .45 + (f - .5) * .30 + (f2 - .5) * .35 - r / 256 * .10, 0, 1); c = ramp(v, (0, '#8a4a1c'), (.5, '#d08a44'), (1, '#f4c67e'))
    im = Image.new('L', (1024, 1024), 0); d = ImageDraw.Draw(im); rr = rs(724)
    for _ in range(14):                                   # drying cracks from the heart
        an = rr.uniform(0, TAU); l0, l1 = rr.uniform(10, 120), rr.uniform(130, 400); p = [(524 + math.cos(an + rr.normal(0, .012)) * l, 492 + math.sin(an + rr.normal(0, .012)) * l) for l in np.linspace(l0, l1, 9)]; d.line(p, fill=200, width=3)
    cr = np.asarray(im.resize((512, 512), Image.BOX), float) / 255
    im = Image.new('L', (1024, 1024), 0); d = ImageDraw.Draw(im)
    for _ in range(90): x, y = rr.normal(512, 170, 2); an = rr.normal(.7, .28) + (rr.random() < .3) * 1.5; l = rr.uniform(40, 150); d.line((x - math.cos(an) * l, y - math.sin(an) * l, x + math.cos(an) * l, y + math.sin(an) * l), fill=int(rr.uniform(90, 230)), width=2)
    kn = np.asarray(im.resize((512, 512), Image.BOX), float) / 255; gv = np.exp(-((np.hypot(XX - 256, YY - 256) - 221) / 8) ** 2)
    c = mix(c, hexc('#5a2c10'), np.clip(cr * .8 + gv * .35, 0, 1)); c = mix(c, hexc('#fbe0ae'), kn * .55)
    return c, normal(-cr * 4 - kn * 2.2 - ring * .8 + f * .8, 1)

def tex_frost():
    e = np.minimum(np.minimum(XX, 512 - XX), np.minimum(YY, 512 - YY)); n = noise(731, 3, hard=True) * .75 + noise(734, 12, beta=2.2) * .25; n2 = noise(732, 20, beta=1.6); n3 = noise(733, 3, 150, beta=1.2)
    f = sstep(120, -10, e + (n - .5) * 130); f = np.clip(f * (.75 + n2 * .5), 0, 1); v = .86 + (n3 - .5) * .12
    c = mix(np.stack([v * .90, v * 1.02, v * 1.10], -1), (.95, .985, 1), f * .9); return np.clip(c, 0, 1), np.stack([np.ones_like(f), np.clip(.24 + f * .55 + (n3 - .5) * .1, 0, 1), .6 * (1 - f)], -1)

def tex_silk():
    y, x = np.mgrid[0:256, 0:256] / 255.; g = np.exp(-((y - .52) / .30) ** 2); n = noise(741, 40, 3, 256, beta=1.3); c = ramp(np.clip(g + (n - .5) * .16, 0, 1), (0, '#a80c14'), (.4, '#e2231c'), (.75, '#ff5a22'), (1, '#ffa544'))
    p = Pen(256, 256, '#000000'); [p.line(curl(i * 64 + 32 + s * 13, 128, 13, 0 if s > 0 else math.pi, s, 1.5), '#ffffff', 4) for i in range(4) for s in (1, -1)]; [p.line([(0, y0), (256, y0)], '#ffffff', 3.6) for y0 in (34, 222)]
    m = p.arr()[..., 0]; return mix(c, hexc('#ffd75e'), m * .85), mix(c * c * (.35 + .75 * g)[..., None], hexc('#ffc04a'), m * .5)
def tex_flame():
    y, x = np.mgrid[0:128, 0:32] / np.array([127., 31.])[:, None, None]; return ramp(y, (0, '#ffd23c'), (.22, '#ff8a1e'), (.45, '#ff5a3c'), (.6, '#8a5af0'), (.8, '#2f8cff'), (1, '#1450ff'))
def tex_pane():
    p = Pen(256, 320, '#ffb24a', 2); a = np.asarray(p.im, float) / 255; H, W = a.shape[:2]; y = np.linspace(0, 1, H)[:, None] * np.ones((1, W)); a = ramp(y, (0, '#ff8a3a'), (.45, '#ffc25a'), (.8, '#ffe59a'), (1, '#ffd27a')); p.im = img(a); p.d = ImageDraw.Draw(p.im)
    p.disc(168, 96, 40, '#fff6cc'); xs = np.linspace(0, 256, 60)
    for k, (b, am, c) in enumerate(((210, 34, '#f59a4a'), (246, 26, '#dd7038'), (282, 18, '#b84a2c'))): p.poly([(x, b - am * (math.sin(x / 41 + k * 2) + .5 * math.sin(x / 17 + k))) for x in xs] + [(256, 320), (0, 320)], c)
    for x, y0, s in ((60, 200, 1), (84, 214, .8)): p.poly([(x - 22 * s, y0), (x, y0 - 16 * s), (x + 22 * s, y0)], '#8a2a20'); p.poly([(x - 16 * s, y0 + 18 * s), (x, y0 + 4 * s), (x + 16 * s, y0 + 18 * s)], '#8a2a20'); p.rect((x - 9 * s, y0, x + 9 * s, y0 + 44 * s), '#8a2a20')
    return p.arr()

# =====================================================================
#  SHAPES: a small numpy modelling kit (Y up)
# =====================================================================
def tri(t): t = np.asarray(t) % 1; return 1 - np.abs(t * 2 - 1)
def rot(ax, d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], float)

class Part:
    """V: points, F: faces (4 indices, -1 closes a triangle), Q: 0..1 surface coordinates per corner."""
    def __init__(s, V, F, Q, L=1., closed=True, sharp=52):
        s.V = np.asarray(V, float); s.F = np.asarray(F, int); s.Q = np.asarray(Q, float); s.L = L; s.sharp = sharp; s.N = None; s.UV = None
        s._weld(); (closed and s._orient())
    def _weld(s):
        k = np.round(s.V * 2e4).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); s.V = s.V[i]
        F = np.where(s.F >= 0, inv[s.F], -1); Q = s.Q
        for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):      # collapsed edges make triangles
            m = (F[:, 3] >= 0) & (F[:, a] == F[:, b])
            if m.any():
                d = b if b else 3; keep = [x for x in range(4) if x != d]; F[m] = np.concatenate([F[m][:, keep], np.full((m.sum(), 1), -1)], 1); Q = Q.copy(); Q[m] = np.concatenate([Q[m][:, keep], Q[m][:, :1]], 1)
        ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0]); s.F, s.Q = F[ok], Q[ok]
    def fn(s):
        a, b, c = (s.V[s.F[:, i]] for i in range(3)); d = np.where((s.F[:, 3] >= 0)[:, None], s.V[s.F[:, 3]], a); return .5 * (np.cross(b - a, c - a) + np.cross(c - a, d - a))
    def _orient(s):
        c = s.V.mean(0); m = s.V[np.where(s.F >= 0, s.F, s.F[:, :1])].mean(1)
        if ((m - c) * s.fn()).sum() < 0: s.flip()
    def _ord(s):
        t = s.F[:, 3] < 0
        for k in ('F', 'Q', 'UV', 'N'):
            A = getattr(s, k)
            if A is not None: B = A[:, ::-1].copy(); B[t] = A[t][:, [2, 1, 0, 3]]; setattr(s, k, B)
        return s
    def flip(s):
        s._ord()
        if s.N is not None: s.N = -s.N
        return s
    def normals(s):
        """Area weighted corner normals that keep edges sharper than `sharp` degrees."""
        if s.N is not None: return s.N
        fn = s.fn(); ar = np.linalg.norm(fn, axis=1) + 1e-12; u = fn / ar[:, None]; m = s.F >= 0; fi, ci = np.nonzero(m); vi = s.F[fi, ci]; o = np.argsort(vi, kind='stable'); vs = vi[o]; fs = fi[o]
        n = len(s.V); st = np.searchsorted(vs, np.arange(n)); en = np.searchsorted(vs, np.arange(n), 'right'); k = (en - st).max(); adj = np.full((n, k), -1); 
        adj[vs, np.arange(len(vs)) - st[vs]] = fs
        A = adj[vi]; ok = A >= 0; w = (u[A] * u[fi][:, None]).sum(-1) > math.cos(math.radians(s.sharp)); nn = (fn[A] * (ok & w)[..., None]).sum(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
        N = np.zeros((len(s.F), 4, 3)); N[fi, ci] = nn; s.N = N; return N
    def cut(s, fn):
        """Split by a test on the face centres; the shading stays continuous."""
        s.normals(); c = s.V[np.where(s.F >= 0, s.F, s.F[:, :1])].mean(1); m = fn(c[:, 0], c[:, 1], c[:, 2]); r = []
        for q in (m, ~m):
            p = object.__new__(Part); p.V, p.F, p.Q, p.N, p.L, p.sharp, p.UV = s.V, s.F[q], s.Q[q], s.N[q], s.L, s.sharp, None; r.append(p)
        return r
    def cutq(s, v):
        """Split at a place along the profile."""
        s.normals(); m = s.Q[..., 1].mean(1) < v; r = []
        for q in (m, ~m): p = object.__new__(Part); p.V, p.F, p.Q, p.N, p.L, p.sharp, p.UV = s.V, s.F[q], s.Q[q], s.N[q], s.L, s.sharp, None; r.append(p)
        return r
    # --- transforms
    def _m(s, M, t=(0, 0, 0)):
        s.V = s.V @ np.asarray(M).T + np.asarray(t, float); d = np.linalg.det(M)
        if s.N is not None: s.N = s.N @ np.linalg.inv(M); s.N /= np.linalg.norm(s.N, axis=-1, keepdims=True) + 1e-12
        if d < 0: s._ord()
        return s
    def at(s, x=0, y=0, z=0): s.V = s.V + np.array([x, y, z], float); return s
    def r(s, ax, d): return s._m(rot(ax, d))
    def s_(s, x, y=None, z=None): return s._m(np.diag([x, x if y is None else y, x if z is None else z]).astype(float))
    def warp(s, f): s.V = np.asarray(f(s.V.copy())); s.N = None; return s
    def copy(s): p = object.__new__(Part); p.__dict__.update({k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in s.__dict__.items()}); return p
    # --- texture coordinates
    def ramp(s, name, reps=2, v0=0., v1=1., y=None):
        i = RIDX[name]; u = tri(s.Q[..., 0] * reps); v = s.Q[..., 1]
        if y is not None: v = (s.V[np.where(s.F >= 0, s.F, 0)][..., 1] - y[0]) / (y[1] - y[0])
        v = np.clip(v0 + (v1 - v0) * v, 0, 1); s.UV = np.stack([(i % 8 * 64 + 5 + u * 54) / 512, 1 - (i // 8 * 128 + 4 + v * 120) / 512], -1); return s
    def cell(s, rect, size=512, mu=0, mv=0):
        x0, y0, x1, y1 = rect; s.UV = np.stack([(x0 + mu + s.Q[..., 0] * (x1 - x0 - 2 * mu)) / size, 1 - (y0 + mv + s.Q[..., 1] * (y1 - y0 - 2 * mv)) / size], -1); return s
    def rbx(s, name, v0=0., v1=.8):
        """A colour ramp laid flat on the six sides of a block."""
        i = RIDX[name]; s.box(1); a = s.UV; lo, hi = s.V.min(), s.V.max(); a = (a + max(abs(lo), abs(hi))) / (2 * max(abs(lo), abs(hi))); y = (s.V[np.where(s.F >= 0, s.F, 0)][..., 1]); y = (y.max() - y) / (np.ptp(y) + 1e-9); v = v0 + (v1 - v0) * (.45 * (1 - a[..., 1]) + .55 * y); s.UV = np.stack([(i % 8 * 64 + 5 + np.clip(a[..., 0], 0, 1) * 54) / 512, 1 - (i // 8 * 128 + 4 + np.clip(v, 0, 1) * 120) / 512], -1); return s
    def wrap(s, ur, vm=None, swap=False):
        u, v = s.Q[..., 0] * ur, -s.Q[..., 1] * (s.L * vm if vm else 1); s.UV = np.stack([v, u] if swap else [u, v], -1); return s
    def box(s, k, off=0, turn=False):
        n = np.abs(s.fn()); ax = n.argmax(1)[:, None]; P = s.V[np.where(s.F >= 0, s.F, 0)]; x, y, z = P[..., 0], P[..., 1], P[..., 2]
        u = np.where(ax == 0, z, x); v = np.where(ax == 1, -z, y); s.UV = np.stack([v, u] if turn else [u, v], -1) * k + off; return s
    def planar(s, R, c=(0, 0), ax='y'):
        P = s.V[np.where(s.F >= 0, s.F, 0)]; u = P[..., 0]; v = -P[..., 2] if ax == 'y' else P[..., 1]; s.UV = np.stack([(u - c[0]) / (2 * R) + .5, (v - c[1]) / (2 * R) + .5], -1); return s
    def bands(s, bs, reps=1, size=512):
        """bs: (end of the band along the profile 0..1, top px, bottom px)."""
        v = s.Q[..., 1]; m = v.mean(1); e = np.array([b[0] for b in bs]); k = np.minimum(np.searchsorted(e, m), len(bs) - 1); a = np.array([0] + [b[0] for b in bs[:-1]])[k][:, None]; b = e[k][:, None]
        p0 = np.array([b[1] for b in bs], float)[k][:, None]; p1 = np.array([b[2] for b in bs], float)[k][:, None]; t = np.clip((v - a) / (b - a), 0, 1); s.UV = np.stack([s.Q[..., 0] * reps, 1 - (p0 + (p1 - p0) * t) / size], -1); return s

def grid(P, u=None, v=None, **k):
    P = np.asarray(P, float); a, b = P.shape[:2]; u = np.linspace(0, 1, b) if u is None else np.asarray(u, float); v = np.linspace(0, 1, a) if v is None else np.asarray(v, float)
    i, j = np.mgrid[0:a - 1, 0:b - 1]; i, j = i.ravel(), j.ravel(); f = np.stack([i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j], 1)
    Q = np.stack(np.broadcast_arrays(u[None, :], v[:, None]), -1).reshape(-1, 2); return Part(P.reshape(-1, 3), f, Q[f], **k)

def fil(pts, k=2):
    """Round the corners of a profile: a point (r, y, radius) becomes an arc."""
    o = []; ext = max(abs(v) for p in pts for v in p[:2]); k0 = k
    for i, p in enumerate(pts):
        if len(p) < 3 or i in (0, len(pts) - 1) or not p[2]: o.append(p[:2]); continue
        c = np.array(p[:2], float); a, b = (np.array(pts[q][:2], float) for q in (i - 1, i + 1)); da, db = a - c, b - c; la, lb = np.linalg.norm(da), np.linalg.norm(db); q = min(p[2], la * .49, lb * .49); k = k0 if q > .045 * ext else 1; a, b = c + da / la * q, c + db / lb * q
        for t in np.linspace(0, 1, k + 1): w = .7071 + (1 - .7071) * abs(2 * t - 1); m = (1 - t) ** 2 * a + 2 * t * (1 - t) * .7071 * c + t ** 2 * b; o.append(tuple(m / ((1 - t) ** 2 + 2 * t * (1 - t) * .7071 + t ** 2)))
    return o
def spl(pts, k=4, closed=False):
    """Catmull-Rom through the points."""
    p = np.asarray(pts, float); n = len(p); o = []; g = (lambda i: p[i % n]) if closed else (lambda i: p[min(max(i, 0), n - 1)] if 0 <= i < n else (2 * p[0] - p[1] if i < 0 else 2 * p[-1] - p[-2]))
    for i in range(n if closed else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.arange(k) / k: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: o.append(p[-1])
    return np.array(o)

LS = 1.                                               # how fine the round shapes of the current item are
def qn(n): return n if LS == 1 or n < 14 else max(12, int(round(n * LS / 4)) * 4)
def lathe(prof, n=32, a0=-math.pi, a1=math.pi, mod=None, **k):
    pr = np.asarray(prof, float); n = qn(n) if a1 - a0 > 6 else n; th = np.linspace(a0, a1, n + 1); 
    if abs(a1 - a0 - TAU) < 1e-6: th[-1] = th[0]
    r = pr[:, 0][:, None] * np.ones((1, n + 1)); y = pr[:, 1][:, None] * np.ones((1, n + 1)); T = th[None, :] * np.ones((len(pr), 1))
    if mod: r, y = mod(r, y, T)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); return grid(np.stack([r * np.sin(T), y, r * np.cos(T)], -1), None, s / s[-1], L=s[-1], **k)
def ball(rx, ry=None, rz=None, n=14, m=6, **k):
    t = np.linspace(0, math.pi, m + 1); p = np.stack([np.sin(t), np.cos(t)], 1); p[0, 0] = p[-1, 0] = 0; return lathe(p, n, **k).s_(rx, rx if ry is None else ry, rx if rz is None else rz)
def hoop(r, y, h, t, n=36):
    return outward(lathe([(r - .01, y + h / 2), (r + t, y + h * .30), (r + t, y - h * .30), (r - .01, y - h / 2)], n, closed=False))
def cube(hx, hy, hz):
    """Twelve triangles for the smallest details."""
    P = np.array([(x, y, z) for x in (-hx, hx) for y in (-hy, hy) for z in (-hz, hz)]); F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; return Part(P, F, np.tile(np.array([[(0, 0), (1, 0), (1, 1), (0, 1)]], float), (6, 1, 1)))
def fix(p, up=True):
    """Point an open cap's faces up (or down)."""
    return p.flip() if (p.fn()[:, 1].sum() > 0) != up else p
def outward(p):
    c = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1); c[:, 1] = 0; return p.flip() if (c * p.fn()).sum() < 0 else p
def torus(R, r, n=36, m=5, y=0):
    n = max(10, int(n * (.8 if LS == 1 else 1))) if n > 14 else n; m = min(m, 5)
    a = np.linspace(0, TAU, m + 1); a[-1] = 0; return lathe(np.stack([R + r * np.cos(a), y + r * np.sin(a)], 1), n, closed=False).fixring(R, y)
def _fixring(s, R, y):
    c = s.V[np.where(s.F >= 0, s.F, s.F[:, :1])].mean(1); q = np.hypot(c[:, 0], c[:, 2]); ctr = np.stack([c[:, 0] / q * R, np.full(len(c), y), c[:, 2] / q * R], 1); return s.flip() if ((c - ctr) * s.fn()).sum() < 0 else s
Part.fixring = _fixring

def tube(path, r, n=8, flat=1., cap=True, up=(0, 1, 0), cup=0., closed=False, phase=0., **k):
    """A tube along a path. r may vary; flat squashes the section, cup bends it (leaves)."""
    n = max(5, round(n * LS)) if n >= 7 else n; p = np.asarray(path, float); m = len(p); r = np.broadcast_to(np.asarray(r, float), (m,)).copy(); flat = np.broadcast_to(np.asarray(flat, float), (m,)).copy()
    d = np.gradient(p, axis=0) if not closed else np.roll(p, -1, 0) - np.roll(p, 1, 0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
    A = np.zeros_like(p); q = np.cross(np.asarray(up, float), d[0]); q = q if np.linalg.norm(q) > 1e-3 else np.cross((1, 0, .01), d[0]); A[0] = q / np.linalg.norm(q)
    for i in range(1, m): q = A[i - 1] - d[i] * (A[i - 1] @ d[i]); A[i] = q / (np.linalg.norm(q) + 1e-12)
    B = np.cross(d, A); f = np.linspace(0, TAU, n + 1) + phase; f[-1] = f[0]
    if cap and not closed:
        e = r[0] * .5, r[-1] * .5; p = np.concatenate([[p[0] - d[0] * e[0]], [p[0] - d[0] * e[0] * .7], p, [p[-1] + d[-1] * e[1] * .7], [p[-1] + d[-1] * e[1]]]); r = np.concatenate([[0, r[0] * .62], r, [r[-1] * .62, 0]])
        A, B, flat = (np.concatenate([x[:1], x[:1], x, x[-1:], x[-1:]]) for x in (A, B, flat))
    if closed: p, r, A, B, flat = (np.concatenate([x, x[:1]]) for x in (p, r, A, B, flat))
    c, s = np.cos(f), np.sin(f); P = p[:, None] + A[:, None] * (c[None] * r[:, None])[..., None] + B[:, None] * ((s[None] * flat[:, None] + cup * c[None] ** 2) * r[:, None])[..., None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); g = grid(P, None, L / L[-1], L=L[-1], closed=not closed and False, **k)
    # the inside is known: orient from the centre line
    F = g.F; c0 = g.V[np.where(F >= 0, F, F[:, :1])].mean(1); j = np.argmin(((c0[:, None] - p[None]) ** 2).sum(-1), 1)
    if ((c0 - p[j]) * g.fn()).sum() < 0: g.flip()
    return g

def rbox(hx, hy, hz, b=.1, k=1, div=1):
    """A box with rounded edges, half sizes. k: bevel steps, div: extra cuts for the occlusion."""
    H = np.array([hx, hy, hz], float); b = min(b, H.min() * .98); div = (div,) * 3 if np.isscalar(div) else div; parts = []
    def ax(h, d): e = np.tan(np.linspace(math.pi / 4, 0, k + 1)) * b; i = np.linspace(-(h - b), h - b, d + 1); return np.concatenate([-(h - b) - e[:-1], i, (h - b) + e[:-1][::-1]])
    S = [ax(H[i], div[i]) for i in range(3)]
    for a in range(3):
        u, v = [(2, 1), (0, 2), (0, 1)][a]
        for sg in (1, -1):
            G = np.zeros((len(S[v]), len(S[u]), 3)); G[..., u] = S[u][None, :]; G[..., v] = S[v][:, None]; G[..., a] = sg * H[a]; I = np.clip(G, -(H - b), H - b); D = G - I; P = I + D / (np.linalg.norm(D, axis=-1, keepdims=True) + 1e-12) * b
            g = grid(P, (S[u] / H[u] + 1) / 2, 1 - (S[v] / H[v] + 1) / 2, closed=False); c = g.V.mean(0); (((g.fn()).sum(0)[a] * sg < 0) and g.flip()); parts.append(g)
    return join(parts)
def join(ps):
    o = 0; V, F, Q = [], [], []
    for p in ps: V.append(p.V); F.append(np.where(p.F >= 0, p.F + o, -1)); Q.append(p.Q); o += len(p.V)
    return Part(np.concatenate(V), np.concatenate(F), np.concatenate(Q), closed=False)

def rrect(a, b, r, k=3, sub=1):
    """A rounded rectangle in x, z, starting at the back middle, so the front is at u = .5."""
    r = min(r, a * .999, b * .999); p = []
    for cx, cz, t0 in ((a - r, -(b - r), -90), (a - r, b - r, 0), (-(a - r), b - r, 90), (-(a - r), -(b - r), 180)):
        for t in np.linspace(0, 90, k + 1): q = math.radians(t0 + t); p.append((cx + r * math.cos(q), cz + r * math.sin(q)))
    p = np.array(p); 
    if sub > 1: p = np.concatenate([np.linspace(p[i], p[(i + 1) % len(p)], sub if (i % (k + 1)) == k else 1, endpoint=False) for i in range(len(p))])
    i0 = np.argmin(np.where(p[:, 1] < 0, np.abs(p[:, 0] - 1e-3), 9e9)); p = np.roll(p, -i0, 0); return np.concatenate([p, p[:1]])
def loft(a, b, r, prof, k=3, sub=1, top=True, bot=True):
    """Sweep a profile [(inset, y)] round a rounded rectangle; closes the ends."""
    rows = []; pr = [tuple(q) for q in prof]; v = [0.]
    for ins, y in pr: q = rrect(a - ins, b - ins, max(r - ins, .02), k, sub); rows.append(np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1))
    L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(pr), axis=0).T))]); per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[0], axis=0), axis=1))]); per /= per[-1]
    if top: rows.insert(0, np.stack([np.zeros(len(per)), np.full(len(per), pr[0][1]), np.zeros(len(per))], 1)); L = np.concatenate([[0], L + min(a, b)])
    if bot: rows.append(np.stack([np.zeros(len(per)), np.full(len(per), pr[-1][1]), np.zeros(len(per))], 1)); L = np.concatenate([L, [L[-1] + min(a, b)]])
    return grid(np.array(rows), per, L / L[-1], L=L[-1])

_ico = None
def ico(f=None, sub=1):
    """An icosphere pushed in and out by f(directions)."""
    t = (1 + 5 ** .5) / 2; V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; V = [np.array(v) / np.linalg.norm(v) for v in V]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        c = {}; G = []
        def md(a, b):
            k = (min(a, b), max(a, b))
            if k not in c: v = V[a] + V[b]; V.append(v / np.linalg.norm(v)); c[k] = len(V) - 1
            return c[k]
        for a, b, d in F: x, y, z = md(a, b), md(b, d), md(d, a); G += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
        F = G
    V = np.array(V); F = np.array([f_ + (-1,) for f_ in F]); r = np.ones(len(V)) if f is None else np.asarray(f(V)); q = np.stack([np.abs(np.arctan2(V[:, 0], V[:, 2])) / math.pi, (1 - V[:, 1]) / 2], 1); return Part(V * r[:, None] if r.ndim == 1 else r, F, q[np.where(F >= 0, F, 0)])

def shape2d(loops, depth, bev=.05, res=1, text=None, size=1.):
    """Blender's own 2D curve fill: extruded and bevelled outlines (with holes) or text."""
    import bpy
    if text:
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 1
    else:
        cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        for lp in loops:
            s = cu.splines.new('POLY'); s.points.add(len(lp) - 1); s.use_cyclic_u = True
            for q, (x, y) in zip(s.points, lp): q.co = (x, y, 0, 1)
    cu.extrude = depth / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = res - 1; cu.offset = -bev; ob = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update()
    me = ob.to_mesh(); V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); F = []
    for p in me.polygons:
        i = list(p.vertices)
        if len(i) <= 4: F.append(i + [-1] * (4 - len(i)))
        else: F += [[i[0], i[j], i[j + 1], -1] for j in range(1, len(i) - 1)]
    F = np.array(F); ob.to_mesh_clear(); bpy.data.objects.remove(ob); lo, hi = V.min(0), V.max(0); q = np.stack([(V[:, 0] - lo[0]) / (hi - lo)[0], 1 - (V[:, 1] - lo[1]) / (hi - lo)[1]], 1); return Part(V, F, q[np.where(F >= 0, F, 0)], closed=True)

class Geo:
    def __init__(s, name): s.name = name; s.parts = []; s.props = {}
    def add(s, p, mat, *at):
        if p.UV is None: p.box(.5)
        if at: p.at(*at)
        p.normals(); s.parts.append((p, mat)); return p
    def xf(s, k, M, t=(0, 0, 0)):
        for p, _ in s.parts[k:]: p._m(M, t)
    def tris(s): return sum(int((p.F[:, 3] >= 0).sum()) + len(p.F) for p, _ in s.parts)
    def bbox(s): V = np.concatenate([p.V[np.unique(p.F[p.F >= 0])] for p, _ in s.parts]); return V.min(0), V.max(0)
ITEMS = {}
def item(name, ground=False, q=1.):
    def d(f):
        def run(g):
            global LS
            LS = q; f(g); LS = 1.
        ITEMS[name] = (run, ground); return f
    return d

# =====================================================================
#  ITEMS: platforms and obstacles (origin = centre of the top)
# =====================================================================
@item('board')
def _(g):
    p = lathe(fil([(0, 0), (1.3, 0), (2.3, 0), (2.70, 0), (2.79, -.05), (2.93, -.05), (3.02, 0), (3.3, 0, .13), (3.3, -.35), (3.3, -.7, .16), (1.6, -.7), (0, -.7)], 2), 48); top, side = p.cut(lambda x, y, z: (y > -.052) & (np.hypot(x, z) < 3.24))
    g.add(top.planar(3.3), 'board'); g.add(side.wrap(9, .5), 'wood'); g.add(hoop(3.3, -.36, .22, .035, 48).ramp('black'), 'iron')
    for i in range(10): g.add(ball(.08, .05, .08, 6, 2).r('x', 90).at(0, -.36, 3.335).r('y', i * 36), 'gold')

@item('dumpling')
def _(g):
    k = 14; pr = spl([(0, -.06), (.13, .0), (.27, -.02), (.40, -.13), (.62, -.16), (1.02, -.23), (1.38, -.43), (1.54, -.70), (1.46, -.93), (1.2, -1.08)], 2)[1:]; pr = np.concatenate([[(0, -.05)], pr[1:], [(0, -1.1)]])
    def mod(r, y, T):                                     # folds that wind up into the knot
        w = np.clip((y + .80) / .45, 0, 1); ph = np.cos(T * k + np.clip(1.5 - r, 0, 1.5) * 2.6); h = np.where(ph > 0, ph, ph * 1.25) * w
        return r * (1 + .042 * h * np.clip(r / .35, 0, 1)), y + .085 * (h - .3 * w) * np.clip(1.45 - r, 0, 1) ** .7 * np.clip(r / .3, 0, 1)
    g.add(lathe(pr, k * 4, mod=mod, sharp=72).ramp('dough', 1, y=(.10, -1.15)), 'satin')
    lf = lathe(fil([(0, -1.0), (1.05, -1.02), (1.50, -.98), (1.52, -1.02), (1.05, -1.1), (0, -1.1)], 1), 30, mod=lambda r, y, T: (r * (1 + .05 * np.sin(T * 5) * (r > 1.2)), y + .05 * np.sin(T * 9 + 1) * (r > 1.2) * (y > -1.09))); g.add(lf.ramp('leaf', 5, .1, .55), 'satin')
    r = rs(5)
    for i in range(9):
        a, q = r.uniform(0, TAU), r.uniform(.42, .62); g.add(cube(.055, .025, .03).ramp('leaf' if i % 2 else 'orange', 1, .1, .5).r('y', r.uniform(0, 360)), 'satin', math.sin(a) * q, -.13, math.cos(a) * q)

@item('wok', q=0.94)
def _(g):
    p = lathe([(0, 0), (4.0, 0), (7.4, 0), (8.7, .005), (9.2, .04), (9.42, .10), (9.5, .07), (9.44, -.02), (8.9, -.33), (7.6, -.74), (5.6, -.98), (0, -1)], 60); g.add(p.planar(9.5), 'wok')
    for s in (0, 180):
        k = len(g.parts); pth = spl([(9.15, -.16, 1.55), (9.75, -.10, 1.5), (10.55, .06, 1.15), (10.85, .11, .45), (10.85, .11, -.45), (10.55, .06, -1.15), (9.75, -.10, -1.5), (9.15, -.16, -1.55)], 2)
        g.add(tube(pth, .17, 8).box(.4), 'iron'); g.add(tube(pth[4:11], .235, 8).ramp('red', 2), 'satin')
        for z in (-1.5, 1.5):
            g.add(rbox(.34, .09, .36, .07).box(.4).r('z', 22).at(9.12, -.17, z), 'iron')
            for dz in (-.18, .18): g.add(ball(.09, .07, .09, 6, 3).ramp('white'), 'gold', 9.17, -.06, z + dz)
        g.xf(k, rot('y', s))

@item('hub', q=0.85)
def _(g):
    p = lathe(fil([(0, 0), (.6, 0), (1.1, 0), (1.30, 0, .09), (1.36, -.17, .06), (1.24, -.23), (1.1, -.23)], 2), 40, closed=False); p = p if p.fn()[:, 1].sum() > 0 else p.flip(); g.add(p.planar(1.36), 'plate')
    body = spl([(1.12, -.22), (1.14, -.30), (1.32, -.42), (1.47, -.62), (1.5, -.82), (1.43, -1.10), (1.24, -1.36), (1.10, -1.52)], 2); pr = np.concatenate([body, [(1.14, -1.60), (1.20, -1.66), (1.18, -1.7), (0, -1.7)]]); q = lathe(pr, 40)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); s /= s[-1]; g.add(q.bands([(s[3], 366, 420), (s[10], 2, 168), (s[14], 248, 292), (s[-3], 368, 418), (1, 310, 350)], 1), 'porc'); g.add(torus(1.15, .055, 40, 6, -.27).ramp('white'), 'gold')
    for i in (0, 1): g.add(torus(.26, .06, 14, 6).r('x', 90).ramp('white').at(0, -.86, 1.52).r('y', 90 + 180 * i), 'gold'); g.add(ball(.13, .13, .08, 8, 4).ramp('white').at(0, -.60, 1.49).r('y', 90 + 180 * i), 'gold')

def steamer_body(g, R, y1, y0, n=44, k=.5):
    g.add(outward(lathe(fil([(R - .12, y1 + .02), (R - .02, y1 + .02, .04), (R - .02, (y0 + y1) / 2), (R - .02, y0, .05), (R * .9, y0), (0, y0)], 1), n, closed=False)).wrap(1, k, True), 'bamboo')
    h = y1 - y0; w = max(.09 * R, .1)
    for y in (y1 - w * .9, y0 + w * .8):
        g.add(hoop(R - .02, y, w, .03 * R, n).wrap(.6, k * 1.6, True), 'bamboo')
        for a in (28, 205): [g.add(cube(.02 * R, w * .62, .022 * R).ramp('cork', 1, .6, 1).at(0, y, R + .022 * R).r('y', a + d), 'matte') for d in (-5, 0, 5)]
@item('steamer', q=0.92)
def _(g):
    R = 1.65; steamer_body(g, R - .03, -.36, -1.3)
    p = lathe(fil([(0, 0), (.7, 0), (1.42, 0), (1.46, .03), (1.6, .03, .05), (R, -.02, .04), (R, -.2), (R, -.35, .05), (1.5, -.35)], 1), 44, closed=False); (p.fn()[:, 1].sum() < 0) and p.flip(); a, b = p.cut(lambda x, y, z: np.hypot(x, z) < 1.41); g.add(a.planar(1.3), 'weave'); g.add(b.wrap(1, .5, True), 'bamboo')
    g.add(hoop(R - .01, -.19, .1, .022, 44).wrap(.6, .8, True), 'bamboo'); [g.add(cube(.03, .10, .03).ramp('cork', 1, .6, 1).at(0, -.18, R + .02).r('y', 118 + d), 'matte') for d in (-6, 0, 6)]

@item('mill', q=0.86)
def _(g):
    pr = fil([(.24, 0), (.68, 0, .1), (.75, -.12, .08), (.72, -.30, .1), (.47, -.46, .08), (.47, -.56, .06), (.60, -.66, .08), (.70, -.98, .2), (.60, -1.34, .15), (.44, -1.62, .2), (.44, -1.9, .2), (.60, -2.35, .3), (.72, -2.62, .08), (.75, -2.72, .06), (.75, -3, .06), (0, -3)], 2)
    g.add(lathe(pr, 28, closed=False).wrap(2, .35), 'wood'); q = g.parts[-1][0]; (q.fn()[:, 1].sum() > 0) and None
    g.add(lathe(fil([(0, .035), (.16, .035, .04), (.25, .01, .02), (.25, -.05)], 1), 16, closed=False).ramp('white'), 'gold'); g.add(hoop(.46, -.51, .12, .05, 28).ramp('white'), 'gold'); g.add(hoop(.735, -2.66, .1, .025, 28).ramp('white'), 'gold')
    g.add(hoop(.69, -.98, .16, .02, 28).ramp('red', 1), 'gloss')

def kernel(seed, s=1.):
    r = rs(seed); L = r.standard_normal((4, 3)) * [1, .8, 1]; L[:, 1] += .35; L /= np.linalg.norm(L, axis=1, keepdims=True); w = r.uniform(.75, 1.1, 4)
    f = lambda V: .52 + .58 * np.max(np.clip(V @ L.T, 0, 1) ** 2.4 * w, 1); p = ico(f, 1); d = np.linalg.norm(p.V, axis=1); q = 1 - np.clip((d - .56) / .36, 0, 1); p.Q[..., 1] = np.where(p.F >= 0, q[p.F], 0); p.sharp = 180; return p.ramp('corn', 1, .0, 1).s_(s)
@item('popcorn')
def _(g):
    g.add(outward(lathe(fil([(1.26, -.03), (1.31, -.08), (1.29, -.25, .08), (1.16, -.4, .08), (0, -.4)], 1), 36, closed=False)).ramp('red', 6), 'gloss'); g.add(torus(1.29, .055, 36, 6, -.045).ramp('white'), 'gold')
    g.add(fix(lathe([(0, -.13), (.7, -.13), (1.28, -.15)], 18, closed=False)).ramp('corn', 5, .8, 1), 'satin')
    for i in range(23): a = i * 2.39996; q = 1.02 * math.sqrt((i + .5) / 23); g.add(kernel(i, .25 + .03 * (i % 3)).at(math.sin(a) * q, -.155 + .02 * (i % 2), math.cos(a) * q), 'satin')
    for s in (90, -90): g.add(tube(spl([(-.3, -.1, 1.28), (-.24, -.09, 1.46), (.24, -.09, 1.46), (.3, -.1, 1.28)], 2), .05, 5).ramp('white').r('y', s), 'gold')
    for y in (-.22,): g.add(hoop(1.292, y, .10, .02, 36).ramp('white'), 'gold')

def corklid(g, R, t=.27):
    g.add(lathe(fil([(0, 0), (R * .55, 0), (R - .02, 0, .07), (R - .03, -t, .06), (R * .75, -t - .01), (0, -t - .01)], 2), 28).ramp('cork', 5), 'matte')
@item('jar')
def _(g):
    corklid(g, .88); pr = spl([(.66, -.26), (.66, -.42), (.74, -.54), (.86, -.68), (.88, -.86)], 2); pr = np.concatenate([pr, fil([(.88, -.9), (.88, -1.7), (.88, -2.5), (.87, -2.7, .12), (0, -2.7)], 2)]); p = outward(lathe(pr, 32, closed=False)); v = p.V[np.where(p.F >= 0, p.F, 0)][..., 1]; p.Q[..., 1] = np.clip((-.30 - v) / 2.4, 0, 1); g.add(p.cell((0, 1, 512, 127)), 'glass')
    g.add(torus(.68, .045, 28, 6, -.36).box(.6), 'steel'); g.add(torus(.885, .03, 32, 5, -2.60).ramp('white'), 'gold')
    q = lathe([(.905, -1.30), (.905, -2.12)], 8, -.62, .62, closed=False); g.add(outward(q).cell(LAB['chili'], mu=0), 'label')
@item('jar2', q=0.9)
def _(g):
    corklid(g, .88); body = spl([(.62, -.26), (.62, -.40), (.76, -.55), (.87, -.80), (.88, -1.10), (.87, -1.70), (.80, -2.25), (.72, -2.52)], 2); pr = np.concatenate([body, [(.76, -2.58), (.76, -2.68), (.73, -2.7), (0, -2.7)]]); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); s /= s[-1]
    g.add(outward(lathe(pr, 32, closed=False)).bands([(s[4], 368, 418), (s[6], 178, 238), (s[10], 2, 168), (s[14], 246, 292), (1, 368, 418)], 1), 'porc')
    cl = lathe(spl([(.86, -.12), (.90, -.24), (.76, -.34), (.68, -.40), (.80, -.50), (.92, -.62)], 2), 36, mod=lambda r, y, T: (r * (1 + .035 * np.sin(T * 9) * (y < -.42)), y + .05 * np.sin(T * 6) * (y < -.5)), closed=False); g.add(outward(cl).ramp('red', 9), 'satin'); g.add(torus(.71, .05, 24, 6, -.40).ramp('cushion', 6), 'satin')
    for s_ in (-1, 1): g.add(tube(spl([(0, -.40, .74), (s_ * .13, -.50, .90), (s_ * .20, -.80, .97)], 2), [.04] * 4 + [.05], 6).ramp('cushion', 1), 'satin')
    g.add(ball(.08, n=8, m=5).ramp('cushion'), 'satin', 0, -.41, .76)

@item('plate')
def _(g):
    g.add(fix(lathe([(0, -.035), (.75, -.035), (1.42, -.035), (1.62, -.02), (1.78, 0), (2.04, .02), (2.09, .012)], 48, closed=False)).planar(2.1), 'plate')
    g.add(outward(lathe([(2.09, .012), (2.1, -.02), (2.06, -.07), (1.7, -.24), (1.42, -.36), (1.24, -.42), (1.24, -.48), (1.2, -.5), (0, -.5)], 48, closed=False)).bands([(.10, 370, 416), (.44, 178, 238), (.62, 370, 416), (1, 310, 350)], 2), 'porc')

def sauce(g, h, b, y, drip, seed, ramp_='soy', t=.03, edge=.09):
    """A glaze that covers the top of a block and runs down its sides."""
    r = rs(seed); base = rrect(h - .02, b - .02, .16, 2, 9); n = len(base) - 1; d = np.clip(blur1(r.standard_normal(n), 1.3) * 1.6 + .45, .08, 1) * drip; d = np.append(d, d[0]); nx = rrect(h - .02 + .1, b - .02 + .1, .26, 2, 9) - base; nx /= np.linalg.norm(nx, axis=1, keepdims=True); rows = []
    for f, yy, o in ((0, 0, 0), (.5, 0, 0), (.92, 0, 0), (1, -.02, .012)): rows.append(np.stack([base[:, 0] * f + nx[:, 0] * o, np.full(n + 1, y + t + yy), base[:, 1] * f + nx[:, 1] * o], 1))
    for q, o in ((.12, .045), (.55, .05), (.86, .068), (1, .05), (1.02, .0)): rows.append(np.stack([base[:, 0] + nx[:, 0] * o, y - q * d, base[:, 1] + nx[:, 1] * o], 1))
    g.add(outward(grid(np.array(rows), closed=False)).ramp(ramp_, 4, .05, .9), 'gloss')
def blur1(a, s): k = np.exp(-.5 * (np.arange(-6, 7) / s) ** 2); return np.convolve(np.concatenate([a[-6:], a, a[:6]]), k / k.sum(), 'valid') * 2
def scallion_bit(g, x, y, z, s=.12, seed=0): r = rs(seed); a = lathe([(.55 * s, -.25 * s), (.55 * s, .3 * s), (s, .3 * s), (s, -.3 * s)], 8, closed=False); a.r('x', r.uniform(-14, 14)).r('z', r.uniform(-14, 14)); g.add(outward_ring(a, .78 * s).ramp('scallion', 2, .2, .75), 'satin', x, y, z)
def outward_ring(p, R): return p.fixring(R, 0)
@item('tofu')
def _(g):
    p = rbox(.7, .55, .7, .11, 2, 3).at(0, -.55, 0); p.warp(lambda V: V * [1, 1, 1] + np.stack([.018 * np.sin(V[:, 1] * 5 + V[:, 2] * 3), 0 * V[:, 0], .018 * np.sin(V[:, 1] * 4 + V[:, 0] * 4)], 1) * np.array([1, 0, 1])); g.add(p.rbx('tofu', 0, 1), 'satin'); sauce(g, .7, .7, -.005, .55, 3)
    for i, (x, z) in enumerate(((.42, .38), (-.40, .44), (.1, -.46), (-.46, -.28), (.47, -.12), (-.1, .1))): scallion_bit(g, x, .028, z, .1, i)
@item('tofuraft')
def _(g):
    p = rbox(1.8, .4, 1.4, .14, 2, (5, 2, 4)).at(0, -.4, 0); p.warp(lambda V: V + np.stack([.02 * np.sin(V[:, 2] * 3 + V[:, 1] * 4), 0 * V[:, 0], .02 * np.sin(V[:, 0] * 2.6)], 1)); g.add(p.rbx('tofu', 0, 1), 'satin')
    s = rrect(.41, 1.415, .12, 2, 4)                      # a seaweed strap round the middle
    P = np.stack([np.stack([np.full(len(s), x), s[:, 0] * k - .4 , s[:, 1] * k2], 1) for x, k, k2 in ((-.40, .985, .996), (-.38, 1.03, 1.012), (0, 1.03, 1.012), (.38, 1.03, 1.012), (.40, .985, .996))]); g.add(axial(grid(P, closed=False), -.4).ramp('nori', 6), 'satin')
    r = rs(8)
    for i in range(16):
        e = i % 4; x, z = [(r.uniform(-1.6, 1.6), 1.22), (1.6, r.uniform(-1.1, 1.1)), (r.uniform(-1.6, 1.6), -1.22), (-1.6, r.uniform(-1.1, 1.1))][e]
        if abs(x) > .55: scallion_bit(g, x + r.uniform(-.06, .06), .004, z + r.uniform(-.06, .06), .13, 20 + i)
def axial(p, cy):
    c = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1); c[:, 0] = 0; c[:, 1] -= cy; return p.flip() if (c * p.fn()).sum() < 0 else p
@item('tray')
def _(g):
    p = loft(2.1, 1.7, .5, [(.30, -.035), (.20, -.03), (.12, .0)], 4, 2, True, False); g.add(fix(p).cellxz(2.1, 1.7, LAB['tray']), 'label')
    g.add(outward(loft(2.1, 1.7, .5, fil([(.03, .0), (0, -.05), (.05, -.2, .1), (.22, -.35, .06), (.4, -.35)], 1), 4, 2, False, True)).box(.3), 'lacquer')
    q = rrect(2.03, 1.63, .45, 4, 2)[:-1]; g.add(tube(np.stack([q[:, 0], np.full(len(q), .0), q[:, 1]], 1), .048, 6, closed=True).ramp('white'), 'gold')
    for s in (-1, 1): g.add(tube(spl([(s * 2.0, -.10, -.55), (s * 2.18, -.08, -.42), (s * 2.24, -.07, 0), (s * 2.18, -.08, .42), (s * 2.0, -.10, .55)], 2), .06, 6).ramp('white'), 'gold')
def _cellxz(s, a, b, rect):
    P = s.V[np.where(s.F >= 0, s.F, 0)]; s.Q = np.stack([(P[..., 0] / a + 1) / 2, (P[..., 2] / b + 1) / 2], -1); return s.cell(rect)
Part.cellxz = _cellxz
@item('sugar')
def _(g):
    r = rs(9)
    for i in range(8):
        x, z, l = (i & 1) * 2 - 1, (i >> 1 & 1) * 2 - 1, i >> 2; j = r.uniform(-.018, .018, 2) * l; p = rbox(.592, .40, .592, .075, 1, 1).r('y', r.uniform(-1.2, 1.2) * l); g.add(p.rbx('sugar', 0, 1), 'matte', x * .605 + j[0], -.40 - .80 * l, z * .605 + j[1])
    s = rrect(1.215, 1.215, .1, 2, 2); P = np.stack([np.stack([s[:, 0] * k, np.full(len(s), y), s[:, 1] * k], 1) for y, k in ((-.98, .99), (-.985, 1.012), (-1.42, 1.012), (-1.425, .99))]); q = outward(grid(P, closed=False)); q.wrap(1); q.Q[..., 0] = (q.Q[..., 0] * 8) % 1.0001; g.add(q.cell(LAB['pap']), 'label')
    for a in (0, 90, 180, 270): g.add(cube(.33, .33, .015).pface(LAB['sugar']).at(0, -1.2, 1.24).r('y', a), 'label')
def _pface(s, rect):
    P = s.V[np.where(s.F >= 0, s.F, 0)]; lo, hi = s.V.min(0), s.V.max(0); s.Q = np.stack([(P[..., 0] - lo[0]) / (hi - lo)[0], 1 - (P[..., 1] - lo[1]) / (hi - lo)[1]], -1); return s.cell(rect, mu=1, mv=1)
Part.pface = _pface
@item('icecube')
def _(g):
    p = rbox(1, .75, 1, .2, 2, 3).at(0, -.75, 0); n = lambda V: .05 * np.stack([np.sin(V[:, 1] * 4 + V[:, 2] * 2.3), 0 * V[:, 0], np.sin(V[:, 1] * 3.1 + V[:, 0] * 2.7 + 1)], 1); p.warp(lambda V: V + n(V) * np.clip(-V[:, 1:2] * 2, 0, 1)); g.add(p.box(.42, .1), 'ice')
    r = rs(4)
    for i in range(7): a = r.uniform(0, TAU); g.add(ico(lambda V: .8 + .2 * np.abs(V[:, 0]), 0).s_(r.uniform(.08, .17)).at(math.sin(a) * .98, r.choice([-.12, -1.42, -1.38]), math.cos(a) * .98).box(.42), 'ice')

# =====================================================================
#  ITEMS: rolling, spinning, collecting (origin in the middle or at the pivot)
# =====================================================================
def onion(g, name):
    t = np.linspace(0, 1, 15); th = t * math.pi; r = np.sin(th) ** .86; x = -np.cos(th) * .97; x = np.where(x > .62, .62 + (x - .62) * 1.35, x); r = np.where(t > .82, r * (1 - .25 * (t - .82) / .18), r); r[0] = r[-1] = 0
    rib = lambda R, y, T: (R * (1 + .018 * np.cos(T * 8) * (R > .2)), y); p = lathe(np.stack([r, -x], 1), 28, mod=rib); g.add(p.ramp(name, 7).r('z', 90), 'satin')
    q = lathe(np.stack([r[4:12] * 1.035 + .012, -x[4:12]], 1), 7, .3, 1.7, closed=False, mod=lambda R, y, T: (R + .10 * np.clip((T - 1.3) / .4, 0, 1) ** 2, y + .10 * np.sin(T * 9) * (np.abs(y) > .45))); q = outward(q); g.add(q.ramp(name, 2, .2, .8).r('z', 90), 'skin')       # a loose layer of skin
    for a in (0, 130, 250): g.add(tube(spl([(.88, 0, 0), (1.02, .02, .03), (1.10, .07, .02), (1.20, .10 + .02, -.04)], 1), [.13, .085, .05, .03], 5).ramp(name, 1, .0, .16).r('x', a), 'satin')
    for i in range(7): a = i / 7 * 360; g.add(tube([(-.90, .03, 0), (-1.0, .08, 0), (-1.08, .16, .03)], [.028, .02, .012], 3, cap=False).ramp('garlic', 1, .8, 1).r('x', a), 'matte')
@item('onion')
def _(g): onion(g, 'onion')
@item('onionred')
def _(g): onion(g, 'purple')
@item('coin')
def _(g):
    n = 20; a = np.linspace(0, TAU, n + 1) + TAU / 8; a[-1] = a[0]; c, s = np.cos(a), np.sin(a); sq = np.maximum(np.abs(c), np.abs(s)); q = np.stack([c / sq, s / sq], 1); ci = np.stack([c, s], 1); rows = []
    pr = [(0, .13, .05), (0, .175, .055), (0, .19, .030), (1, .33, .030), (1, .345, .06), (1, .405, .06), (1, .42, .045)]
    for f, r, z in pr + [(f, r, -z) for f, r, z in pr[::-1]]: xy = (q * (1 - f) + ci * f) * r; rows.append(np.concatenate([xy, np.full((n + 1, 1), z)], 1))
    rows.append(rows[0]); p = grid(np.array(rows), closed=False); c_ = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1); d = c_ * [1, 1, 0]; d /= np.linalg.norm(d, axis=1, keepdims=True); (((c_ - d * .28) * p.fn()).sum() < 0) and p.flip(); g.add(p.ramp('white'), 'gold')
    for z in (1, -1):
        for i in range(4): g.add(cube(.055, .022, .012).ramp('white').at(0, .262, z * .036).r('z', i * 90), 'gold')
@item('powerbox')
def _(g):
    p = loft(.55, .55, .07, [(.13, .40), (.03, .43), (0, .40), (.05, .0), (.12, -.5), (.16, -.55)], 2, 2, False, True); g.add(outward(p).ramp('red', 4, .0, .85), 'satin'); g.add(fix(loft(.55, .55, .07, [(.13, .40), (.2, .405)], 2, 1, True, False)).ramp('red', 2, .3, .5), 'satin')
    for i in range(4): f = np.array([[(-.42, .40, .42), (0, .40, .42), (.42, .40, .42)], [(-.26, .50, .24), (0, .52, .24), (.26, .50, .24)], [(-.02, .54, 0), (0, .55, 0), (.02, .54, 0)]]); g.add(fix(grid(f, closed=False)).ramp('red', 1, .05, .45).r('y', i * 90), 'satin')
    for i in range(4): q = grid(np.array([[(-.25, .20, .520), (.25, .20, .520)], [(-.25, -.30, .474), (.25, -.30, .474)]]), closed=False); q = q.flip() if q.fn()[:, 2].sum() < 0 else q; g.add(q.cell(LAB['fu']).r('y', i * 90), 'label')
    g.add(tube(spl([(-.535, .22, 0), (-.56, .50, 0), (-.42, .74, 0), (0, .84, 0), (.42, .74, 0), (.56, .50, 0), (.535, .22, 0)], 3), .02, 5).box(1), 'steel'); g.add(tube([(-.16, .845, 0), (.16, .845, 0)], .045, 8).ramp('red', 1, 0, .5), 'gloss')
    g.add(lathe(fil([(0, .06), (.10, .06, .03), (.12, 0)], 1), 14, closed=False).r('x', 0).at(0, .53, 0).ramp('white'), 'gold'); [g.add(ball(.035, n=8, m=4).ramp('white'), 'gold', s * .535, .22, 0) for s in (-1, 1)]

def mini_dumpling(g, s, y, x=0, z=0, k=9, f=1):
    pr = spl([(0, .52), (.13, .58), (.24, .46), (.55, .34), (.86, .08), (.90, -.22), (.62, -.46)], f); pr = np.concatenate([pr, [(0, -.48)]]); pr[0, 0] = 0
    w = lambda y: np.clip((y + .15) / .3, 0, 1); p = lathe(pr, k * 3, mod=lambda r, y, T: (r * (1 + .09 * np.cos(T * k + r * 3) * w(y)), y + .06 * np.cos(T * k + r * 3) * w(y) * (r > .05)), sharp=70); g.add(p.ramp('dough', k).s_(s), 'satin', x, y, z)
@item('p_soy')
def _(g):
    pr = np.concatenate([spl([(.085, .22), (.085, .14), (.13, .07), (.215, -.02), (.23, -.12), (.23, -.32)], 2), fil([(.23, -.36), (.21, -.4, .04), (0, -.4)], 1)]); g.add(outward(lathe(pr, 18, closed=False)).ramp('soy', 3, .1, .9), 'gloss')
    g.add(lathe(fil([(0, .40), (.07, .40, .02), (.10, .33), (.105, .20, .02), (0, .20)], 1), 14).ramp('red', 3), 'gloss'); g.add(hoop(.10, .22, .04, .015, 14).ramp('white'), 'gold'); g.add(outward(lathe([(.236, -.06), (.238, -.33)], 7, -.95, .95, closed=False)).cell(LAB['soy']), 'label')
@item('p_shield')
def _(g):
    p = lathe(fil([(0, .10), (.18, .095), (.34, .04), (.36, -.01), (.33, -.03), (.16, .03), (0, .04)], 1), 24); g.add(p.planar(.55).r('x', 90), 'weave'); g.add(torus(.365, .035, 24, 6).ramp('red', 6).r('x', 90), 'gloss'); g.add(lathe(fil([(0, .19), (.06, .18, .02), (.11, .12), (.13, .08), (0, .06)], 1), 12).ramp('white').r('x', 90), 'gold')
    for i in range(4): g.add(tube([(.12, 0, .10), (.24, 0, .085), (.36, 0, .02)], .022, 5).ramp('white').r('z', i * 90 + 45), 'gold')
def chilli(g, pts, rad, k=10, mat='gloss', stem=1.):
    P = spl(pts, k // (len(pts) - 1)); t = np.linspace(0, 1, len(P)); g.add(tube(P, rad * np.clip(1.02 - t ** 2.4, .04, 1) * np.clip(.62 + t * 5, 0, 1), 10, phase=.2).ramp('chili', 2, .1, 1), mat); d = P[0] - P[1]; d /= np.linalg.norm(d)
    s = tube(np.array([P[0] - d * rad * .5, P[0] + d * rad * .05, P[0] + d * rad * .45]), np.array([.98, .92, .42]) * rad * .80, 8); g.add(s.ramp('stem', 2, .3, .9), 'satin'); q = P[0] + d * rad * .3; g.add(tube(spl([q, q + d * rad * .9 * stem, q + d * rad * 1.5 * stem + np.array([0, rad * .7 * stem, 0])], 2), [rad * .2] * 3 + [rad * .17, rad * .24], 6).ramp('stem', 1, 0, .7), 'satin')
@item('p_chili')
def _(g): chilli(g, [(-.24, .20, 0), (-.06, .13, .02), (.14, -.05, .02), (.24, -.30, 0), (.20, -.44, 0)], .145, 8)
@item('p_bounce')
def _(g):
    t = np.linspace(0, 1, 34); a = t * TAU * 3.2; g.add(tube(np.stack([np.cos(a) * .17, -.36 + t * .32, np.sin(a) * .17], 1), .028, 5).box(1), 'steel'); mini_dumpling(g, .36, .14, k=10, f=2); g.add(lathe(fil([(0, -.36), (.23, -.36, .02), (.25, -.42, .02), (0, -.42)], 1), 16).ramp('red', 2), 'gloss')
@item('p_rice')
def _(g):
    s = lambda t: np.stack([.36 * np.sin(t) * (1 + .10 * np.cos(3 * t)), .36 * np.cos(t) * (1 + .10 * np.cos(3 * t))], 1); a = np.linspace(0, TAU, 25); a[-1] = 0; q = s(a); rows = [np.concatenate([q * f, np.full((25, 1), z)], 1) for f, z in ((0, .19), (.45, .19), (.78, .165), (.96, .08), (1, 0), (.96, -.08), (.78, -.165), (.45, -.19), (0, -.19))]
    p = grid(np.array(rows)); r = rs(3); g.add(p.ramp('sugar', 6), 'satin'); [g.add(ball(.022, .022, .042, 5, 3).r('y', r.uniform(0, 180)).r('z', r.uniform(0, 180)).at(math.sin(b) * .30, math.cos(b) * .30 * .95, z * .125).ramp('white', 1), 'satin') for b, z in zip(r.uniform(-1.9, 1.9, 14), r.choice([-1, 1], 14))]
    g.add(rbox(.135, .15, .205, .02).ramp('nori', 1), 'satin', 0, -.235, 0)
    for s_ in (-1, 1): g.add(ball(.034, .045, .02, 8, 4).ramp('black').at(s_ * .10, .03, .185), 'gloss'); g.add(ball(.04, .025, .015, 8, 3).ramp('pink').at(s_ * .175, -.03, .175), 'satin')
@item('p_whirl')
def _(g):
    g.add(lathe(fil([(0, -.12), (.2, -.11), (.36, .02), (.40, .06), (.415, .055), (.38, 0), (.22, -.15), (0, -.17)], 1), 24).planar(.42), 'wok')
    for s in (90, -90): g.add(tube(spl([(-.10, .04, .40), (-.08, .06, .50), (.08, .06, .50), (.10, .04, .40)], 2), .022, 5).ramp('red', 1), 'gloss')
    for k in range(2): t = np.linspace(0, 1, 16); a = t * TAU * .85 + k * math.pi; R = .30 - .20 * t; g.add(tube(np.stack([np.cos(a) * R, -.02 + t * .36, np.sin(a) * R], 1), .045 * np.sin(np.clip(t * 1.05 + .06, 0, 1) * math.pi) ** .7 + .006, 6).ramp('celadon' if k else 'cushion', 1, 0, .7), 'satin')
    for i, c in enumerate(('leaf', 'chili', 'orange')): a = i * 2.1; g.add(rbox(.05, .02, .035, .015).ramp(c, 1, .2, .5).r('y', i * 50).r('x', 20), 'satin', math.cos(a) * .18, -.04, math.sin(a) * .18)
@item('p_dash')
def _(g):
    f = lambda k: (lambda V: 1 + .07 * np.sin(V[:, 0] * 9 + k) + .05 * np.sin(V[:, 1] * 7 + V[:, 2] * 5 + k)); 
    for i, (x, y, z, a, b, c, rz) in enumerate(((0, 0, 0, .26, .17, .15, -12), (-.25, -.10, .02, .17, .13, .12, 30), (.26, .04, 0, .17, .12, .12, 20), (.10, .20, .02, .11, .17, .10, -15), (-.10, -.20, 0, .10, .14, .10, 10), (.33, -.10, .02, .09, .12, .085, 24))): g.add(ball(a, b, c, 12, 7).warp(lambda V, i=i: V * (1 + .05 * np.sin(V[:, :1] * 38 + i))).ramp('ginger', 3).r('z', rz), 'satin', x, y, z)
    g.add(ball(.085, .05, .085, 10, 4).ramp('lemon', 1, .1, .3).r('z', -15), 'satin', .135, .355, .02); g.add(ball(.05, .085, .085, 10, 4).ramp('lemon', 1, .1, .3).r('z', 20), 'satin', .415, .10, .0)

def fortune(g, n, m, open_=0., slip=True, s=1.):
    """Two puffed wings folded round a pinched crease."""
    u = np.linspace(-1, 1, n); a = np.abs(u); x = .40 * np.sign(u) * a ** .80 * (1 - .12 * open_); y = (.30 + .10 * open_) * a ** 1.5 - .17; z = -.10 * a ** 2; rad = .20 * (1 - a ** 4 * .86) * (.44 + .70 * np.clip(a * 2.3, 0, 1) ** .8); rad[0] = rad[-1] = .0
    f = np.linspace(0, TAU, m + 1); f[-1] = 0; P = np.zeros((n, m + 1, 3)); 
    for i in range(n): c, q = np.cos(f), np.sin(f); w = 1 + .34 * np.clip(q, 0, 1) ** 3; P[i] = np.stack([x[i] + np.sign(u[i]) * q * rad[i] * .30, y[i] + q * rad[i] * w, z[i] + c * rad[i] * .92], 1)
    p = grid(P); p.Q = p.Q[..., ::-1].copy(); p.Q[..., 1] = (p.V[np.where(p.F >= 0, p.F, 0)][..., 1] + .38) / .85; p.Q[..., 1] = 1 - np.clip(p.Q[..., 1], 0, 1); g.add(p.ramp('cookie', 2).s_(s), 'satin')
    if slip: q = tube(np.array([(.02, -.02, .10), (.10, -.10, .26), (.20, -.12, .40)]) * s, .055 * s, 4, .12, up=(0, 1, 0), cap=False); g.add(q.ramp('white', 1, 0, .4), 'satin')
@item('p_cookie')
def _(g):
    fortune(g, 23, 14)
    for s in (-1, 1): g.add(tube(spl([(s * .02, -.06, .13), (s * .16, .03, .165), (s * .30, .15, .10), (s * .37, .23, -.03)], 2), [.012, .022, .026, .028, .026, .02, .01], 5).ramp('cookie', 1, .45, .75), 'satin')
@item('cookie')
def _(g): fortune(g, 13, 10, 1.)
@item('bot', ground=True)
def _(g):
    g.add(lathe(fil([(0, .45), (.20, .44), (.38, .36), (.465, .24), (.47, .15), (.42, .13), (0, .13)], 0), 16).ramp('white', 2), 'gloss'); g.add(hoop(.455, .175, .055, .025, 16).ramp('jade', 2, .2, .6), 'gloss')
    g.add(outward(lathe([(.42, .15), (.5, .0)], 24, closed=False, mod=lambda r, y, T: (r * (1 - .07 * (np.round(T / TAU * 24) % 2) * (y < .05)), y))).ramp('cushion', 12), 'matte')
    g.add(outward(lathe([(.445, .335), (.482, .25)], 7, -.80, .80, closed=False)).ramp('black', 1, .5, 1), 'gloss')
    for s in (-1, 1): g.add(outward(lathe([(.459, .316), (.489, .264)], 2, s * .38 - .17, s * .38 + .17, closed=False)).ramp('white'), 'glow')
    g.add(tube([(0, .44, -.05), (0, .54, -.07)], .014, 4, cap=False).ramp('black'), 'gloss'); g.add(ball(.045, n=6, m=4).ramp('red', 1, 0, .4), 'gloss', 0, .56, -.07)
@item('pea')
def _(g): g.add(ball(.35, n=9, m=6).ramp('pea', 1), 'satin')

# --- pivoting: along +X, or hanging
def plate2d(loops, t, bev, res=1): return shape2d(loops, t, bev, res)
def rr2(cx, cy, hx, hy, r, k=3): q = rrect(hx, hy, r, k)[:-1]; return [(cx + a, cy + b) for a, b in q]
@item('spatula')
def _(g):
    x = np.array([0, .4, 1.6, 3.2, 4.8, 6.2, 6.9, 7.1]); g.add(tube(np.stack([x, 0 * x, 0 * x], 1), np.array([.22, .25, .26, .24, .215, .22, .25, .22]), 12).wrap(1, .35), 'wood')
    for a, b, r in ((.35, .62, .285), (6.62, 7.2, .275)): g.add(tube([(a, 0, 0), (a + .04, 0, 0), (b - .04, 0, 0), (b, 0, 0)], [r - .03, r, r, r - .03], 12).ramp('white'), 'gold')
    g.add(tube([(7.15, 0, 0), (7.4, 0, 0), (7.62, .03, 0), (7.80, .03, 0)], [.17, .15, .17, .24], 10, [1, .9, .5, .28]).box(.5), 'steel')
    out = [(7.62, -.30), (7.78, -.52), (8.05, -.70), (8.92, -.80), (9.06, -.76), (9.1, -.66), (9.1, 0), (9.1, .66), (9.06, .76), (8.92, .80), (8.05, .70), (7.78, .52), (7.62, .30)]; p = plate2d([out] + [rr2(8.45, z, .34, .075, .07, 2) for z in (-.42, -.14, .14, .42)], .10, .03, 1)
    p.r('x', 90).warp(lambda V: V + np.stack([0 * V[:, 0], .03 + .10 * np.clip((V[:, 0] - 8.2) / .9, 0, 1) ** 2, 0 * V[:, 0]], 1)); g.add(p.box(.5), 'steel')
@item('chopstick')
def _(g):
    x = np.linspace(0, 6.4, 7); r = lambda x: .20 - .035 * (x / 9.1) ** 1.5; g.add(tube(np.stack([x, 0 * x, 0 * x], 1), r(x), 12).box(.35, turn=True), 'lacquer'); x = np.array([6.3, 7.6, 8.8, 9.02]); g.add(tube(np.stack([x, 0 * x, 0 * x], 1), [r(6.3), r(7.6), r(8.8), .14], 12).ramp('black', 2), 'gloss')
    for a, w in ((.18, .16), (1.2, .07), (1.42, .22), (1.74, .07), (6.30, .22), (6.62, .07)): g.add(tube([(a - w / 2, 0, 0), (a - w / 2 + .02, 0, 0), (a + w / 2 - .02, 0, 0), (a + w / 2, 0, 0)], np.array([.0, .014, .014, 0]) + r(a), 12, cap=False).ramp('white'), 'gold')
@item('ladle')
def _(g):
    g.add(tube(spl([(0, -.30, -.10), (0, -.12, .22), (0, .14, .20), (0, .22, -.02), (0, .10, -.22), (0, -.30, -.26), (0, -.8, -.20)], 2), .075, 8).box(.5), 'steel')
    y = np.array([-.6, -1.2, -2.6, -4.4, -5.6]); g.add(tube(np.stack([0 * y, y, -.20 + 0 * y], 1), [.10, .17, .15, .10, .10], 10, [1, .55, .55, .7, .8], up=(0, 0, 1)).box(.5), 'steel'); y = np.array([-1.0, -1.15, -2.5, -2.62]); g.add(tube(np.stack([0 * y, y, -.20 + 0 * y], 1), [.17, .22, .22, .17], 10, .62, up=(0, 0, 1)).ramp('red', 2), 'gloss')
    g.add(tube(spl([(0, -5.5, -.20), (0, -5.95, -.20), (0, -6.25, -.34), (0, -6.55, -.62)], 2), [.10, .10, .10, .11, .13, .15, .16], 8, .7, up=(0, 0, 1)).box(.5), 'steel')
    t = np.linspace(0, math.pi / 2, 8); o = np.stack([np.sin(t) * .95, -np.cos(t) * .95], 1); i = o[::-1] * .92; p = lathe(np.concatenate([o, [(1.0, .02), (.98, .06), (.90, .03)], i[1:]]), 28); g.add(p.box(.6).r('x', 58).at(0, -7, 0), 'steel')
    g.add(lathe(spl([(0, -.12), (.4, -.14), (.80, -.10), (.88, -.12)], 1), 20, closed=False).ramp('orange', 4).r('x', 58).at(0, -7, 0), 'gloss'); q = g.parts[-1][0]; (q.fn()[:, 2].sum() < 0) and q.flip()

# =====================================================================
#  DECOR (origin = bottom centre, front = +Z)
# =====================================================================
def prof(top, body, k=3): return np.concatenate([top, body])
def arcband(rad, y1, y0, a, rect, n=10, tilt=0): return outward(lathe([(rad + tilt, y1), (rad, y0)] if False else [(rad, y1), (rad + tilt, y0)], n, -a, a, closed=False)).cell(rect)
@item('soybottle', ground=True, q=0.78)
def _(g):
    pr = np.concatenate([spl([(.95, 12.9), (.95, 12.3), (1.05, 11.4), (1.55, 10.2), (2.45, 9.0), (2.85, 7.8), (2.9, 6.6)], 2), fil([(2.9, 6.3), (2.72, 5.9, .2), (2.72, 1.9, .2), (2.9, 1.5, .2), (2.9, .5), (2.75, 0, .35), (0, 0)], 2)]); g.add(outward(lathe(pr, 36, closed=False)).ramp('soy', 6, .0, .85), 'gloss')
    g.add(lathe(fil([(0, 16), (.95, 16, .25), (1.12, 15.4), (1.2, 13.2, .1), (1.2, 12.9), (0, 12.9)], 2), 28, mod=lambda r, y, T: (r * (1 + .02 * np.cos(T * 14) * (y < 15.3)), y)).ramp('red', 7), 'gloss'); g.add(hoop(1.1, 13.0, .5, .22, 28).ramp('white'), 'gold')
    g.add(tube(spl([(0, 15.5, .6), (0, 15.75, 1.3), (0, 15.6, 1.8)], 2), [.42, .38, .34, .30, .27], 8).ramp('red', 2), 'gloss'); g.add(hoop(1.05, 11.9, .8, .10, 28).ramp('red', 4), 'satin'); g.add(torus(1.12, .09, 28, 5, 12.35).ramp('white'), 'gold')
    g.add(arcband(2.755, 5.85, 1.95, 1.05, LAB['soy'], 12), 'label'); [g.add(torus(2.80, .08, 36, 5, y).ramp('white'), 'gold') for y in (6.02, 1.76)]
@item('chilijar', ground=True, q=0.9)
def _(g):
    pr = np.concatenate([spl([(2.45, 7.2), (2.55, 6.7), (3.15, 6.0), (3.4, 5.1)], 2), fil([(3.45, 4.6), (3.45, 2.5), (3.4, .7), (3.05, 0, .5), (0, 0)], 2)]); p = outward(lathe(pr, 34, closed=False)); v = p.V[np.where(p.F >= 0, p.F, 0)][..., 1]; p.Q[..., 1] = np.clip((6.9 - v) / 6.9, 0, 1); p.Q[..., 0] = (p.Q[..., 0] * 2); g.add(p.cell((0, 129, 512, 255)), 'glass')
    g.add(lathe(fil([(0, 8.7), (1.6, 8.7), (2.6, 8.55, .25), (2.75, 8.2), (2.78, 7.1, .12), (2.4, 7.1), (0, 7.1)], 2), 36, mod=lambda r, y, T: (r * (1 + .012 * np.cos(T * 18) * (y < 8.3)), y)).ramp('white'), 'gold')
    cl = lathe(spl([(0, 9.0), (1.7, 8.98), (2.75, 8.75), (3.0, 7.9), (3.25, 7.1)], 2), 40, mod=lambda r, y, T: (r * (1 + .05 * np.sin(T * 10) * (y < 8.3)), y + .22 * np.sin(T * 4 + .8) * (y < 7.6)), closed=False); g.add(fix(cl).ramp('red', 10), 'satin'); g.add(torus(3.0, .13, 32, 6, 7.75).ramp('cushion', 8), 'satin')
    [g.add(tube(spl([(s * .1, 7.75, 3.1), (s * .7, 7.2, 3.5), (s * .9, 6.1, 3.5)], 2), [.13, .12, .12, .13, .2], 6).ramp('cushion', 1), 'satin') for s in (-1, 1)]; g.add(ball(.28, n=10, m=6).ramp('cushion'), 'satin', 0, 7.75, 3.15)
    g.add(arcband(3.51, 5.0, 1.0, .62, LAB['chili'], 9), 'label')
@item('teapot', ground=True, q=0.8)
def _(g):
    pr = np.concatenate([spl([(1.35, 5.35), (1.9, 5.2), (2.9, 4.5), (3.4, 3.2), (3.1, 1.7), (2.2, .75)], 2), fil([(1.75, .5), (1.95, .1, .08), (1.9, 0), (0, 0)], 2)]); p = outward(lathe(pr, 40, closed=False)); a, b = p.cut(lambda x, y, z: (y < 4.35) & (y > 1.9)); g.add(a.ramp('jade', 8, y=(5.4, 0)), 'gloss'); g.add(b.ramp('jade', 8, y=(5.4, 0)), 'gloss')
    g.add(lathe(fil([(0, 6.35), (.35, 6.3), (.6, 6.0), (1.2, 5.75), (1.55, 5.45, .06), (1.5, 5.3), (0, 5.3)], 2), 30).ramp('jade', 6, 0, .7), 'gloss'); g.add(ball(.42, .40, .42, 14, 8).ramp('white'), 'gold', 0, 6.6, 0); g.add(torus(1.52, .10, 36, 6, 5.36).ramp('white'), 'gold'); g.add(torus(1.86, .11, 36, 6, .32).ramp('white'), 'gold')
    pth = spl([(2.7, 2.2, 0), (3.7, 2.7, 0), (4.3, 3.7, 0), (4.95, 4.95, 0)], 2); t = np.linspace(0, 1, len(pth)); g.add(tube(pth, .95 - .62 * t ** .7, 12).ramp('jade', 3, .15, .75), 'gloss'); g.add(tube([(4.72, 4.55, 0), (4.95, 4.95, 0), (5.02, 5.08, 0)], [.40, .42, .38], 12).ramp('white'), 'gold')
    pth = spl([(-2.6, 4.7, 0), (-3.6, 5.2, 0), (-4.6, 4.8, 0), (-4.85, 3.5, 0), (-4.2, 2.2, 0), (-3.0, 1.7, 0)], 2); g.add(tube(pth, .34, 10, 1.35).ramp('jade', 3, .1, .8), 'gloss'); [g.add(tube(pth[i:i + 3], .42, 10, 1.35).ramp('white'), 'gold') for i in (2, 6)]
    for a in (0, 180):                                    # gold cloud scrolls on both sides
        k = len(g.parts)
        for x, y, r, d in ((-.85, 3.0, .62, 1), (.15, 3.55, .72, -1), (1.05, 2.95, .55, -1)): t = np.linspace(0, 1, 16); q = -1.5 * d + d * t * TAU * 1.15; R_ = r * (1 - .72 * t); g.add(tube(np.stack([x + np.cos(q) * R_, y + np.sin(q) * R_, 0 * t], 1), .10, 4, cap=False).warp(lambda V: np.stack([V[:, 0], V[:, 1], 3.40 - .17 * (V[:, 0] ** 2 + (V[:, 1] - 3.0) ** 2 * .9) + V[:, 2]], 1)).ramp('white'), 'gold')
        g.xf(k, rot('y', a))
@item('bowlstack', ground=True, q=0.8)
def _(g):
    y = 0
    for i, (R, bnd, c) in enumerate(((5.0, 'porc', 0), (4.75, 'gloss', 'red'), (4.6, 'porc', 1), (4.4, 'gloss', 'jade'))):
        h = 3.0; b0 = y; pr = np.concatenate([[(R * .96, h - .02)], [(R, h)], spl([(R * 1.0, h - .10), (R * .90, h - .9), (R * .68, h - 1.9), (R * .42, .55)], 2), [(R * .40, .1), (R * .37, 0)]]); p = outward(lathe(pr, 34, closed=False)); r = [(-4, 0), (6, 60), (-5, 200), (7, 310)][i]
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); s /= s[-1]; p = p.bands([(s[2], 370, 380), (s[6], 178, 238) if c == 0 else (s[6], 248, 292), (s[8], 310, 350), (1, 370, 416)], 2) if bnd == 'porc' else p.ramp(c, 6)
        g.add(p, bnd, .12 * (i % 2), y, .1 * (i % 3)); g.add(torus(R * .985, .09, 34, 5, y + h).ramp('white').at(.12 * (i % 2), 0, .1 * (i % 3)), 'gold'); y += 1.95
        if i == 3: g.add(fix(lathe([(R * .96, h - .02), (R * .84, h - .9), (R * .5, h - 1.7), (0, h - 1.9)], 30, closed=False)).ramp('white', 3), 'gloss', .12, b0, 0)
    for x, a in ((-.5, 12), (.5, 5)): g.add(tube([(-6.2, 8.98, x), (-4.0, 8.98, x), (4.4, 8.98, x * .8), (5.4, 8.98, x * .8)], [.17, .19, .15, .11], 8).box(.35, turn=True).r('y', a), 'lacquer'); g.add(tube([(-5.9, 8.98, x), (-5.2, 8.98, x)], .205, 8).ramp('white').r('y', a), 'gold')
@item('steamerstack', ground=True, q=0.8)
def _(g):
    R = 5.6; y = 0
    for i in range(3): k = len(g.parts); steamer_body(g, R, y + 3.2, y, 40, .16); g.xf(k, rot('y', i * 50), (.18 * (i - 1), 0, .12 * (i % 2))); y += 3.3
    for i in range(5): a = -1.3 + i * .65; mini_dumpling(g, 1.55, y + .25, math.sin(a) * 3.5, math.cos(a) * 3.5, k=6)      # the top basket is full
    g.add(fix(lathe([(0, y - .35), (R * .92, y - .35)], 20, closed=False)).ramp('leaf', 3, .1, .5), 'satin')
    k = len(g.parts); p = fix(lathe(spl([(0, 1.95), (1.8, 1.8), (3.6, 1.35), (5.1, .6)], 1), 40, closed=False)); g.add(p.planar(3.4), 'weave'); g.add(outward(lathe([(5.0, .62), (5.3, .72), (5.7, .5), (5.75, -.45), (5.3, -.5)], 40, closed=False)).wrap(1.2, .16, True), 'bamboo'); g.add(fix(lathe([(0, -.1), (5.3, -.5)], 24, closed=False), False).ramp('cork', 4, .3, .6), 'matte')
    for q in (0, 90): g.add(tube([(math.sin(math.radians(q)) * x, float(np.interp(abs(x), [0, 1.8, 3.6, 5.1], [1.95, 1.8, 1.35, .6])) + .03, math.cos(math.radians(q)) * x) for x in (-5.1, -3.6, -1.8, 0, 1.8, 3.6, 5.1)], .26, 4, .45, cap=False).ramp('cork', 1, 0, .5), 'satin')
    g.add(hoop(5.72, .02, .5, .16, 40).wrap(.6, .3, True), 'bamboo'); g.add(tube(spl([(-1.2, 1.75, 0), (-1.0, 2.5, 0), (0, 2.85, 0), (1.0, 2.5, 0), (1.2, 1.75, 0)], 2), .27, 7, .7).ramp('red', 2), 'gloss'); g.xf(k, rot('y', 14) @ rot('x', -13), (.1, y + 1.55, -.75))
@item('ricecooker', ground=True, q=0.8)
def _(g):
    pr = fil([(4.5, 6.3), (4.62, 6.0, .1), (4.75, 3.5), (4.6, .9, .3), (4.2, .35, .2), (0, .35)], 2); g.add(outward(lathe(pr, 40, closed=False)).ramp('white', 6, 0, .9), 'gloss'); g.add(hoop(4.55, 6.15, .32, .12, 40).ramp('white'), 'gold'); g.add(hoop(4.55, .85, .5, .10, 40).ramp('red', 4), 'gloss')
    g.add(lathe(spl([(0, 8.3), (1.4, 8.2), (3.1, 7.6), (4.25, 6.8), (4.5, 6.2)], 2), 40, closed=False).ramp('red', 6, 0, .75), 'gloss'); fix(g.parts[-1][0]); g.add(lathe(fil([(0, 8.75), (.55, 8.75, .15), (.75, 8.4), (.8, 8.05)], 1), 16, closed=False).ramp('black', 2), 'gloss', 0, 0, -1.7); [g.add(ball(.09, .05, .22, 6, 3).ramp('black'), 'satin', x, 8.76, -1.7) for x in (-.25, 0, .25)]
    g.add(tube(spl([(-4.6, 5.6, 0), (-4.75, 7.2, 0), (-3.2, 8.75, 0), (0, 9.0 - .32, 0), (3.2, 8.75, 0), (4.75, 7.2, 0), (4.6, 5.6, 0)], 3), .32, 8, 1.5).ramp('cream', 2), 'gloss'); [g.add(ball(.30, .62, .62, 12, 6).ramp('white'), 'gold', s * 4.72, 5.6, 0) for s in (-1, 1)]
    g.add(arcband(4.80, 4.9, 1.9, .62, LAB['panel'], 12), 'label'); g.add(rbox(1.1, .32, .3, .14, 2).ramp('red', 1, 0, .6), 'gloss', 0, 6.3, 4.55); [g.add(tube([(math.sin(a) * 3.6, 0, math.cos(a) * 3.6), (math.sin(a) * 3.6, .5, math.cos(a) * 3.6)], .5, 8).ramp('black'), 'satin') for a in (.8, 2.4, 3.9, 5.5)]
@item('vinegar', ground=True, q=0.8)
def _(g):                                                # a calabash bottle
    pr = np.concatenate([spl([(.75, 12.7), (.72, 12.2), (1.25, 11.6), (2.05, 10.5), (2.1, 9.3), (1.45, 8.1), (1.40, 7.5), (2.5, 6.4), (3.55, 4.6), (3.6, 2.9), (2.8, 1.1), (2.1, .45)], 2), fil([(2.05, .3), (2.2, 0, .08), (0, 0)], 1)]); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); s /= s[-1]
    g.add(outward(lathe(pr, 36, closed=False)).bands([(s[2], 370, 416), (s[4], 310, 350), (s[8], 178, 238), (s[12], 310, 350), (s[15], 248, 292), (s[19], 310, 350), (s[21], 178, 238), (1, 370, 416)], 2), 'porc')
    p = lathe(spl([(0, 15), (.95, 14.8), (1.35, 13.9), (1.0, 13.0), (.86, 12.5), (1.35, 12.0), (1.75, 11.75)], 2), 32, mod=lambda r, y, T: (r * (1 + .05 * np.cos(T * 8 + y) * (y < 14.6)), y + .12 * np.sin(T * 5) * (y < 12.2)), closed=False); g.add(outward(p).ramp('red', 8), 'satin'); g.add(torus(.95, .14, 24, 6, 12.6).ramp('cushion', 6), 'satin'); g.add(torus(1.55, .17, 28, 6, 7.8).ramp('red', 6), 'satin')
    for s_ in (-1, 1): g.add(tube(spl([(s_ * .1, 7.8, 1.6), (s_ * .5, 7.0, 2.5), (s_ * .75, 5.9, 3.2)], 2), [.15, .14, .14, .15, .28], 6).ramp('red', 1), 'satin')
    g.add(ball(.3, n=10, m=6).ramp('red'), 'satin', 0, 7.8, 1.65); q = grid(np.array([[(x, y, 0) for x in np.linspace(-1.75, 1.75, 7)] for y in np.linspace(1.75, -1.75, 7)]), closed=False)
    prf = lambda y: np.interp(y, pr[::-1, 1], pr[::-1, 0]); q.r('z', 45); q.UV = None; q.Q = np.stack([(q.V[np.where(q.F >= 0, q.F, 0)][..., 0] / 2.475 + 1) / 2, (1 - q.V[np.where(q.F >= 0, q.F, 0)][..., 1] / 2.475) / 2], -1); q.cell(LAB['wine'], mu=4, mv=4); q.warp(lambda V: np.stack([V[:, 0], V[:, 1] + 3.7, np.sqrt(np.maximum((prf(V[:, 1] + 3.7) + .06) ** 2 - V[:, 0] ** 2, 0))], 1)); g.add(q.flip() if q.fn()[:, 2].sum() < 0 else q, 'label')
@item('garlic', ground=True)
def _(g):
    def bulb(R, n, rmod=.09): 
        pr = np.concatenate([[(0, 2.05)], spl([(.11, 2.05), (.13, 1.75), (.22, 1.45), (.60, 1.15), (.96, .72), (.98, .38), (.70, .10), (.30, .03)], 2), [(0, .06)]]) * R
        return lathe(pr, n, mod=lambda r, y, T: (r * (1 + rmod * (np.abs(np.cos(T * 4.5 + .2)) ** .6 - .6) * np.clip((1.7 * R - y) / R, 0, 1) * (r > .15 * R)), y))
    g.add(bulb(2.6, 45).ramp('garlic', 9), 'satin', -.4, 0, 0); [g.add(tube([(math.cos(a) * .2 - .4, .16, math.sin(a) * .2), (math.cos(a) * .7 - .4, .06, math.sin(a) * .7)], [.07, .03], 4, cap=False).ramp('cork', 1), 'matte') for a in np.arange(9) * .7]
    c = lambda s, x, z, a, v: g.add(tube(spl([(0, .55, -1.0), (0, .62, -.4), (0, .58, .3), (0, .5, .9), (0, .5, 1.25)], 2), np.array([.28, .5, .62, .66, .58, .46, .28, .14, .05]), 10, .9).ramp('garlic', 3).s_(s).r('y', a), 'satin', x, 0, z); c(1.15, 2.3, 1.5, 60, 0); c(1.0, .7, 2.6, 130, 0)
@item('chili', ground=True)
def _(g):
    chilli(g, [(-3.1, .85, .25), (-1.6, .95, -.35), (.6, .78, -.45), (2.6, .55, .35), (3.9, .42, 1.3)], .84, 16); chilli(g, [(-1.9, .55, 2.1), (-.6, .6, 1.7), (.9, .5, 1.75), (2.2, .32, 2.4)], .55, 12)
@item('mushroom', ground=True, q=0.86)
def _(g):
    def shroom(s, x, z, ry, tilt, n=28):
        k = len(g.parts); p = lathe(spl([(0, 5.0), (1.2, 4.86), (2.4, 4.25), (3.1, 3.2), (3.0, 2.75), (2.5, 2.75), (1.4, 3.0), (.6, 3.05)], 2 if n > 20 else 1), n, mod=lambda r, y, T: (r * (1 + .03 * np.sin(T * 3 + 1)), y + .08 * np.sin(T * 2) * (r > 1))); a, b = p.cutq(.66 if n > 20 else .655); g.add(a.ramp('cap', 7, y=(5.0, 2.7)), 'satin'); g.add(b.ramp('cream', 14, .1, 1), 'matte')
        g.add(outward(lathe(spl([(.75, 3.1), (.72, 2.2), (.85, 1.0), (1.15, .25), (1.0, 0)], 2), 14, closed=False)).ramp('cream', 3), 'matte')
        for i in range(6):                                # the star cut in the cap
            a_ = i * math.pi / 6; f = lambda t, a_=a_: (lambda q, c: (math.sin(a_ * 2 if 0 else a_) * q, c, math.cos(a_) * q))(t, float(np.interp(abs(t), [0, 1.2, 2.0, 2.4], [5.0, 4.86, 4.52, 4.25])) + .015)
            if i % 2 == 0: g.add(tube([f(t) for t in np.linspace(-2.1, 2.1, 7)], .19 * np.array([.25, .85, 1, .9, 1, .85, .25]), 4, .4, cap=False).ramp('cream', 1, 0, .4), 'satin')
        g.xf(k, rot('y', ry) @ rot('z', tilt) * s, (x, 0, z))
    shroom(1., -.5, 0, 15, 0); shroom(.62, 3.2, 1.3, 60, -9, 24); shroom(.45, 1.4, 2.8, 100, 8, 18)
@item('springonion', ground=True, q=0.8)
def _(g):
    r = rs(12)
    for i, (z, y, dx) in enumerate(((-1.0, .62, 0), (.15, .62, -.5), (1.25, .60, .3), (-.4, 1.45, -.2), (.7, 1.42, .4))):
        P = spl([(-6.3 + dx, y, z), (-5.6 + dx, y, z), (-3 + dx, y, z * .9), (0, y, z * .8), (3 + dx, y + .05, z * 1.1), (5.2 + dx, y + .1, z * 1.7)], 2); rd = np.array([.36, .60, .58, .5, .44, .40, .38, .38, .38, .36, .33]) * 1.0; p = tube(P[::-1], rd[::-1], 8); g.add(p.ramp('scallion', 2, .0, 1), 'satin')
        for k in range(2): s = 1 if k else -1; q = P[-1] - [.5, 0, 0]; g.add(tube(spl([q, q + [1.0, .3 + .3 * k, s * .5], q + [2.2 - .3 * k, .2 + .5 * k, s * (1.0 + .2 * i % 1)]], 2), [.30, .28, .24, .16, .03], 6, .5).ramp('scallion', 1, .35, .0), 'satin')
        for k in range(4): a = r.uniform(0, TAU); g.add(tube([P[0] + [.05, 0, 0], P[0] + [-.45, math.cos(a) * .2, math.sin(a) * .2], P[0] + [-.75, math.cos(a) * .35 - .1, math.sin(a) * .45]], [.05, .04, .02], 3, cap=False).ramp('cork', 1, 0, .4), 'matte')
    t = np.linspace(0, TAU, 25)[:-1]; [g.add(tube(np.stack([np.full(24, x), 1.0 + np.cos(t) * 1.08, .1 + np.sin(t) * 1.75], 1), .15, 6, closed=True).ramp('red', 4), 'satin') for x in (-1.0, -.72)]; g.add(ball(.32, n=10, m=5).ramp('red'), 'satin', -.86, 2.1, .1); [g.add(tube(spl([(-.86, 2.1, .1), (-.86 + s * .9, 2.65, .5), (-.86 + s * 1.3, 2.1, 1.0)], 2), [.13, .2, .22, .2, .1], 6, .5).ramp('red', 1), 'satin') for s in (-1, 1)]
@item('lemon', ground=True)
def _(g):
    p = lathe(spl([(0, 2.62), (.24, 2.52), (.36, 2.2), (1.15, 1.75), (1.85, .7), (1.85, -.7), (1.15, -1.75), (.4, -2.2), (0, -2.35)], 2), 28); g.add(p.ramp('lemon', 5).r('z', 78).r('y', 25), 'satin', -.6, 1.86, -.5); d = rot('y', 25) @ rot('z', 78) @ np.array([0, 2.6, 0]); g.add(ball(.2, n=8, m=4).ramp('stem'), 'satin', -.6 + d[0], 1.86 + d[1], -.5 + d[2])
    k = len(g.parts); g.add(outward(lathe(fil([(1.72, .0), (1.80, -.05), (1.7, -.7, .4), (1.0, -1.5, .4), (.3, -1.95, .1), (0, -2.0)], 2), 28, closed=False)).ramp('lemon', 5), 'satin'); g.add(fix(lathe([(0, .0), (1.45, .0), (1.60, .03), (1.76, .0)], 28, closed=False)).ramp('cream', 4, 0, .3), 'satin')
    for i in range(9):
        a = np.linspace(-.29, .29, 5); f = lambda q, y: [(math.sin(b) * q[0] + 0, y, math.cos(b) * q[0]) for b in a]; pts = np.array([[(0, .0, .20)] * 5, [(math.sin(b) * .5, .10, .12 + math.cos(b) * .5) for b in a], [(math.sin(b) * 1.15, .12, .1 + math.cos(b) * 1.15) for b in a], [(math.sin(b) * 1.34, .0, .08 + math.cos(b) * 1.34) for b in a]]); pts[1:3, 0, 1] = 0; pts[1:3, -1, 1] = 0; g.add(fix(grid(pts, closed=False)).ramp('lemon', 1, .0, .55).r('y', i * 40), 'gloss')
    g.xf(k, rot('y', -18) @ rot('x', 58), (1.7, 1.42, 1.35))
@item('bokchoy', ground=True)
def _(g):
    for ring, (n, R, h, out, w) in enumerate(((5, 1.15, 5.9, 2.5, 1.5), (4, .75, 6.6, 1.5, 1.35), (3, .3, 7.0, .55, 1.0))):
        for i in range(n):
            a = 360 / n * i + ring * 37; k = len(g.parts); P = spl([(0, .1, R * .55), (0, 1.1, R * 1.25), (0, 2.5, R * 1.1), (0, 3.9, R * 1.0 + out * .25), (0, h * .86, R + out * .65), (0, h, R + out)], 2); t = np.linspace(0, 1, 11)
            wd = np.interp(t, [0, .15, .35, .5, .65, .85, 1], [.75, 1.0, .72, .75, 1.35, 1.15, .25]) * w * .85; th = np.interp(t, [0, .3, .5, .65, 1], [.62, .55, .4, .13, .10]); q = tube(P, wd, 8, th, up=(0, 0, 1), cup=-.30, sharp=95); q.Q[..., 1] = 1 - q.Q[..., 1]; q.warp(lambda V: V + np.stack([0 * V[:, 0], .10 * np.sin(V[:, 0] * 5 + i) * (V[:, 1] > h * .55), .10 * np.sin(V[:, 0] * 6 + V[:, 1] * 2) * (V[:, 1] > h * .55)], 1)); g.add(q.ramp('bok', 1), 'satin'); g.xf(k, rot('y', a))
    g.add(ball(1.3, .7, 1.3, 14, 6).ramp('bok', 3, .6, 1), 'satin', 0, .7, 0)
@item('burner', ground=True, q=0.72)
def _(g):
    g.add(lathe(fil([(0, .7), (3.2, .7), (4.9, .62), (5.6, .55), (6.0, .42, .15), (6.0, 0, .05), (0, 0)], 2), 48).box(.25), 'steel'); g.add(torus(5.2, .12, 48, 6, .6).ramp('white'), 'gold')
    g.add(lathe(fil([(0, 1.62), (.9, 1.62), (1.2, 1.5), (2.2, 1.5, .1), (2.45, 1.3), (2.45, .95, .1), (2.0, .7), (0, .7)], 1), 32).ramp('black', 3), 'iron'); g.add(lathe(fil([(0, 1.85), (.85, 1.8, .15), (1.0, 1.55)], 2), 20, closed=False).ramp('white'), 'gold'); [g.add(cube(.13, .16, .12).ramp('black').at(0, 1.2, 2.45).r('y', i * 20), 'iron') for i in range(18)]
    for i in range(5):
        k = len(g.parts); g.add(tube(spl([(0, .55, 5.0), (0, 1.7, 5.05), (0, 2.28, 4.6), (0, 2.32, 3.4), (0, 2.25, 2.9)], 2), [.30, .28, .26, .26, .26, .26, .24, .22, .18], 7).box(.4), 'iron'); g.add(rbox(.4, .14, .45, .08).box(.4), 'iron', 0, .68, 5.0); g.xf(k, rot('y', i * 72 + 36))
    g.add(tube([(0, .45, 5.6), (0, .45, 6.0), (0, .45, 6.3)], [.62, .6, .55], 16).ramp('red', 4), 'gloss'); g.add(rbox(.07, .42, .1, .03).ramp('white'), 'gold', 0, .5, 6.62)
@item('flame', ground=True)
def _(g):
    def tongue(R, a, w, h, lean, n=7): P = np.array([(0, 0, R), (0, h * .16, R + .24 * lean), (0, h * .38, R + .36 * lean), (0, h * .68, R + .32 * lean), (0, h, R + .1 * lean)]); q = tube(P, w * np.array([.5, .95, 1, .55, .02]), 6, .7, cap=False); q.Q[..., 1] = 1 - q.Q[..., 1]; g.add(q.wrap(1).r('y', a), 'flame'); q.UV = np.stack([q.Q[..., 0] * .9 + .05, 1 - (q.Q[..., 1] * .96 + .02)], -1)
    for i in range(14): tongue(2.45, i * 360 / 14, .42, 1.55 + .4 * ((i * 5) % 3) / 2, 1.5)
    for i in range(7): tongue(1.5, i * 360 / 7 + 12, .36, 1.7 + .3 * (i % 2), .5)
@item('spicerack', ground=True)
def _(g):
    for x in (-7.6, 7.6): g.add(shape2d([[(-2, 0), (2, 0), (2, 4.6), (1.5, 5.5), (1.5, 9.4), (.8, 10.9), (0, 11.4), (-2, 11.4)]], .7, .12, 1).r('y', -90).at(x, 0, 0).box(.2), 'wood')
    for y, d in ((.6, 1.95), (5.9, 1.55)): g.add(rbox(7.4, .3, d, .1).box(.2, turn=True), 'wood', 0, y, -.1 if d < 1.9 else 0); g.add(tube([(-7.4, y + 1.35, d - .1), (7.4, y + 1.35, d - .1)], .16, 8).ramp('white'), 'gold')
    g.add(shape2d([[(-7.3, 0), (7.3, 0), (7.3, 1.1), (4.4, 1.5), (2.6, 2.5), (0, 3.1), (-2.6, 2.5), (-4.4, 1.5), (-7.3, 1.1)]], .5, .12, 1).at(0, 9.0, -1.7).box(.2, turn=True), 'wood'); g.add(rbox(7.3, 4.2, .12, .05).box(.16), 'lacquer', 0, 4.9, -1.85); 
    g.add(ball(.62, .62, .2, 16, 6).ramp('white'), 'gold', 0, 10.8, -1.4); r = rs(17)
    for i in range(9):
        up = i >= 5; x = (i - 2) * 2.85 if not up else (i - 5 - 1.5) * 3.4; y0 = 6.2 if up else .9; h = 2.5 if up else 3.6; R = 1.12; z = -.1; j = [0, 1, 3, 7, 2, 6, 4, 5, 1][i]; k = len(g.parts)
        p = outward(lathe(fil([(R * .8, h), (R, h - .35, .2), (R, .2), (R * .9, 0, .1), (0, 0)], 1), 16, closed=False)); p.Q[..., 0] = tri(p.Q[..., 0] * 2) ; g.add(p.cell((j * 64 + 3, 259, j * 64 + 61, 381)), 'glass'); g.add(lathe(fil([(0, h + .6), (R * .85, h + .6, .12), (R * .92, h - .08), (0, h - .08)], 1), 16).ramp('red' if i % 2 else 'white', 4), 'gloss' if i % 2 else 'gold')
        g.add(arcband(R + .03, h * .72, h * .18, .62, LAB['spice'], 4), 'label'); g.xf(k, rot('y', r.uniform(-14, 14)), (x, y0, z))
@item('catstatue', ground=True, q=.8)
def _(g):                                                # the lucky panda dumpling, our own figure
    g.add(lathe(fil([(0, .95), (2.6, .95), (3.5, .85, .3), (3.7, .45, .25), (3.4, 0, .2), (0, 0)], 2), 36).ramp('red', 6), 'satin'); g.add(torus(3.62, .12, 36, 6, .48).ramp('white'), 'gold')
    pr = np.concatenate([[(0, 6.55)], spl([(.5, 6.5), (1.5, 6.15), (2.5, 5.2), (3.0, 3.9), (2.95, 2.6), (2.4, 1.4), (1.6, .9)], 2)]); f = lambda y: np.interp(y, pr[::-1, 1], pr[::-1, 0]); g.add(outward(lathe(pr, 36, closed=False)).ramp('white', 6), 'gloss')
    S = lambda x, y, o=0.: (x, y, math.sqrt(max(f(y) ** 2 - x * x, 0)) + o)
    def patch(rx, ry, x, y, mat, rmp, rz=0, d=.14, o=-.02): nx = math.degrees(math.atan2(x, S(x, y)[2])); sl = math.degrees(math.atan2(f(y + .2) - f(y - .2), .4)); g.add(ball(rx, ry, d, 14, 6).ramp(rmp, 2).r('z', rz).r('x', sl).r('y', nx), mat, *S(x, y, o))
    for s in (-1, 1):
        g.add(ball(.78, .78, .42, 14, 8).ramp('black', 2), 'satin', s * 2.0, 6.15, -.1); patch(.62, .72, s * 1.12, 4.85, 'satin', 'black', s * 28); patch(.42, .24, s * 1.85, 4.05, 'satin', 'pink')
        g.add(tube([np.array(S(s * 1.10 + t * .34, 4.86 + .17 * math.cos(t * 1.45), .13)) for t in np.linspace(-1, 1, 6)], .075, 4).ramp('white', 1, 0, .1), 'gloss'); g.add(ball(1.0, .62, 1.05, 14, 7).ramp('black', 2), 'satin', s * 1.55, 1.35, 1.9); g.add(ball(.42, .30, .16, 10, 5).ramp('pink', 2), 'satin', s * 1.55, 1.42, 2.88)
    patch(.24, .16, 0, 4.35, 'gloss', 'black', o=.05); [g.add(tube([np.array(S(s * (.02 + .30 * t), 4.12 - .22 * math.sin(t * 2.6), .05)) for t in np.linspace(0, 1, 6)], .05, 5).ramp('black'), 'gloss') for s in (-1, 1)]
    t = np.linspace(0, TAU, 25)[:-1]; g.add(tube(np.stack([np.sin(t) * (f(3.35) + .02), 3.35 - .25 * np.cos(t), np.cos(t) * (f(3.35) + .02)], 1), .20, 6, closed=True).ramp('red', 8), 'gloss'); g.add(ball(.46, n=14, m=8).ramp('white'), 'gold', 0, 2.85, 3.25); g.add(rbox(.30, .05, .06, .03).ramp('black'), 'gloss', 0, 2.72, 3.68)
    g.add(tube(spl([(2.45, 3.0, .7), (3.5, 3.6, 1.0), (3.75, 4.9, 1.05), (3.55, 5.9, 1.2)], 2), [.72, .74, .72, .68, .66, .72, .66], 10).ramp('black', 2), 'satin'); g.add(ball(.34, .30, .14, 10, 5).ramp('pink', 2), 'satin', 3.5, 5.95, 1.86); g.add(tube(spl([(-2.35, 3.0, .9), (-2.7, 2.5, 2.0), (-1.6, 2.3, 3.0)], 2), [.66, .68, .66, .62, .58], 10).ramp('black', 2), 'satin')
    g.add(ball(.95, .62, .28, 18, 8).ramp('white').r('y', -18), 'gold', -.95, 2.0, 3.5); g.add(rbox(.5, .32, .05, .03).pface(LAB['fu']).r('y', -18), 'label', -1.04, 2.0, 3.77)
    hb = lathe(fil([(1.32, 6.0), (1.42, 6.05, .05), (1.36, 7.0), (1.3, 7.05)], 1), 24, closed=False); g.add(outward(hb).ramp('white', 4), 'satin', .15, 0, 0); g.add(lathe(spl([(0, 9), (.9, 8.95), (1.75, 8.45), (1.85, 7.75), (1.3, 7.0)], 2), 36, mod=lambda r, y, T: (r * (1 + .07 * np.abs(np.cos(T * 4.5)) * (r > .5)), y + .06 * np.cos(T * 9) * (r > .5) * (r < 1.6)), closed=False).ramp('white', 6), 'satin', .15, 0, 0); fix(g.parts[-1][0]); g.add(torus(1.42, .10, 24, 5, 6.35).ramp('red', 4), 'gloss', .15, 0, 0)
@item('bambooplant', ground=True, q=0.78)
def _(g):
    pr = np.concatenate([fil([(2.5, 4.9), (3.0, 5.0, .15), (3.35, 4.8, .1), (3.3, 4.3, .1), (2.95, 4.2)], 2), spl([(3.1, 3.4), (2.95, 2.2), (2.3, .9)], 2), fil([(2.1, .5), (2.4, .1, .1), (2.35, 0), (0, 0)], 1)]); g.add(outward(lathe(pr, 36, closed=False)).ramp('jade', 6), 'gloss'); g.add(torus(3.33, .10, 36, 6, 4.58).ramp('white'), 'gold'); g.add(torus(2.3, .10, 32, 6, .62).ramp('white'), 'gold'); g.add(ball(2.75, .5, 2.75, 18, 6).ramp('soil', 4), 'matte', 0, 4.4, 0)
    for i in range(6): a = i * 60; g.add(rbox(.5, .5, .1, .08).ramp('white').r('z', 45), 'gold', 0, 2.8, 3.02); g.parts[-1][0].r('y', a)
    r = rs(23)
    for i, (x, z, h, lx, lz) in enumerate(((0, 0, 13.0, .5, .1), (1.2, .5, 10.8, 1.3, .5), (-1.15, .4, 11.6, -1.2, .4), (.5, -1.1, 9.2, .5, -1.3), (-.7, 1.2, 7.4, -.9, 1.5))):
        n = max(4, int(h / 2.0)); P, R = [], []; b = np.array([x, 4.6, z])
        for j in range(n + 1):
            t = j / n; q = b + np.array([lx * t * t, h * t, lz * t * t]); w = .42 * (1 - .4 * t); P += [q - [0, .12, 0], q, q + [0, .12, 0]]; R += [w, w * 1.22, w]
        g.add(tube(P, R, 8).ramp('stalk', 2, 0, 1), 'gloss')
        for j in range(2, n + 1):
            q = P[j * 3 + 1]; 
            for m in range(2 if j < n else 5):
                a = r.uniform(0, TAU); L = r.uniform(2.4, 3.8); d = np.array([math.sin(a), 0, math.cos(a)]); up = r.uniform(.25, .9) + (.5 if j == n else 0); pts = np.array([q, q + d * L * .4 + [0, up, 0], q + d * L * .75 + [0, up * .85, 0], q + d * L + [0, up * .1 - .3, 0]]); g.add(tube(pts, np.array([.07, .42, .34, .02]), 4, .16, cap=False).ramp('leaf', 1, .05, .8), 'satin')

# --- hanging (origin at the top)
@item('lantern')
def _(g):
    k = 16; t = np.linspace(-.5, .5, 9); pr = np.stack([1.60 * np.cos(t * math.pi * .80) ** .62, -1.42 - 2 * .86 * t], 1); p = outward(lathe(pr, k * 2, mod=lambda r, y, T: (r * (1 + .045 * np.abs(np.cos(T * k / 2)) ** 1.0), y), closed=False)); p.wrap(1); p.UV[..., 0] = p.Q[..., 0] * 2; p.UV[..., 1] = 1 - p.Q[..., 1]; g.add(p, 'silk')
    R0 = pr[0, 0]
    for y, s in ((-.56, 1), (-2.28, -1)): g.add(lathe(fil([(0, s * .24), (.42, s * .24), (.5, s * .16), (R0 + .10, s * .06, .05), (R0 + .12, -s * .06, .04), (0, -s * .06)], 1), 24).ramp('white'), 'gold', 0, y, 0)
    g.add(torus(.13, .035, 12, 5).ramp('white').r('x', 90).at(0, -.13, 0), 'gold'); g.add(tube([(0, -.24, 0), (0, -.36, 0)], .05, 6).ramp('red'), 'satin'); g.add(ball(.16, .13, .16, 12, 6).ramp('jade'), 'gloss', 0, -2.66, 0); g.add(tube([(0, -2.5, 0), (0, -2.9, 0)], .04, 5, cap=False).ramp('red'), 'satin'); g.add(ball(.13, .11, .13, 10, 5).ramp('white'), 'gold', 0, -2.86, 0)
    g.add(outward(lathe([(.10, -2.90), (.17, -3.05), (.20, -3.5), (.25, -4.0), (0, -3.94)], 12, closed=False, mod=lambda r, y, T: (r * (1 + .10 * np.cos(T * 6) * (y < -3)), y))).ramp('red', 6), 'satin'); g.add(hoop(.17, -3.10, .07, .02, 14).ramp('white'), 'gold')
@item('panrail', q=.7)
def _(g):
    g.add(tube([(-10, -1.0, 0), (-9.9, -1.0, 0), (9.9, -1.0, 0), (10, -1.0, 0)], .22, 12).box(.3), 'steel'); [g.add(ball(.42, n=12, m=8).ramp('white'), 'gold', s * 9.75, -1.0, 0) for s in (-1, 1)]
    for x in (-7, 0, 7): g.add(tube([(x, 0, 0), (x, -.9, 0)], .11, 8).box(.3), 'steel'); g.add(lathe(fil([(0, 0), (.55, 0, .05), (.55, -.12, .05), (.12, -.2)], 1), 16, closed=False).ramp('white'), 'gold', x, 0, 0)
    def hook(x): g.add(tube(spl([(x, -1.55, .02), (x, -1.25, .26), (x, -.86, .30), (x, -.70, 0), (x, -.9, -.27), (x, -1.4, -.24), (x, -1.9, .02), (x, -2.15, .14)], 1), .055, 5).box(.5), 'steel')
    def pan(x, R, d, mat, inner, L, ry, c='red'):
        hook(x); k = len(g.parts); cy = -2.1 - L - R; o = [(0, -d), (R * .72, -d), (R * .92, -d * .55), (R, 0)]; g.add(lathe(np.concatenate([[(0, -d)], fil([(R * .70, -d), (R * .90, -d * .5, .3), (R, 0)], 2), [(R - .05, .05), (R - .12, -.02)], [(R * .82, -d * .5), (R * .66, -d + .12), (0, -d + .12)]]), 28).box(.25) , mat); g.parts[-1][0].r('x', 90)
        g.add(lathe([(0, -d + .16), (R * .64, -d + .16)], 20, closed=False).ramp(inner, 3).r('x', 90), 'gloss'); q = g.parts[-1][0]; (q.fn()[:, 2].sum() < 0) and q.flip(); g.add(tube([(0, R - .1, -.10), (0, R + .3, .02), (0, R + L * .5, .1), (0, R + L - .1, .1)], [.16, .15, .22, .2], 8, .6, up=(0, 0, 1)).ramp(c, 2), 'gloss'); g.add(torus(.17, .05, 10, 5).box(.5).r('x', 90), 'steel', 0, R + L + .06, .1); g.xf(k, rot('y', ry), (x, cy, 0))
    pan(-7.9, 1.75, .8, 'iron', 'black', 2.2, 10); pan(-3.6, 1.45, 1.3, 'steel', 'white', 2.0, -14, 'black'); pan(4.6, 1.95, .75, 'iron', 'black', 1.9, -8, 'jade'); pan(8.3, 1.2, .7, 'gold', 'orange', 1.8, 12)
    hook(-5.7); g.add(tube([(-5.7, -2.1, .1), (-5.7, -4.5, .1), (-5.7, -5.4, .1)], [.13, .10, .1], 6).box(.5), 'steel'); k = len(g.parts); g.add(lathe(np.concatenate([[(math.sin(t) * .82, -math.cos(t) * .82) for t in np.linspace(0, math.pi / 2, 6)], [(math.sin(t) * .75, -math.cos(t) * .75) for t in np.linspace(math.pi / 2, 0, 6)]]), 18).box(.5).r('x', 62), 'steel'); g.xf(k, np.eye(3), (-5.7, -6.1, .1))   # ladle
    hook(-1.3); g.add(tube([(-1.3, -2.1, .1), (-1.3, -3.8, .1), (-1.3, -4.7, .1)], [.2, .2, .14], 8).wrap(1, .4), 'wood'); k = len(g.parts); g.add(torus(1.15, .09, 24, 6).ramp('white').r('x', 90), 'gold')                                                      # spider strainer
    for a in range(0, 180, 45): g.add(tube([(math.cos(math.radians(a)) * q, math.sin(math.radians(a)) * q, -.42 * (1 - (q / 1.15) ** 2)) for q in (-1.15, -.6, 0, .6, 1.15)], .035, 3, cap=False).ramp('white'), 'gold')
    [g.add(torus(q, .035, 16, 4).ramp('white').r('x', 90), 'gold', 0, 0, -.42 * (1 - (q / 1.15) ** 2)) for q in (.4, .8)]; g.xf(k, np.eye(3), (-1.3, -5.8, .1))
    hook(1.6); g.add(tube([(1.6, -2.1, .1), (1.6, -4.2, .1), (1.6, -5.0, .1)], [.2, .2, .13], 8).wrap(1, .4), 'wood'); g.add(shape2d([[(-.45, 0), (.45, 0), (.85, -.6), (.85, -2.0), (.6, -2.2), (-.6, -2.2), (-.85, -2.0), (-.85, -.6)]] + [rr2(x, -1.2, .1, .5, .09, 2) for x in (-.42, 0, .42)], .14, .04, 1).box(.5).at(1.6, -4.9, .1), 'steel')
    hook(6.55); g.add(tube([(6.55, -2.1, .1), (6.55, -3.4, .1)], .16, 8).ramp('red', 2), 'gloss'); [g.add(tube(spl([(6.55, -3.4, .1), (6.55 + math.cos(a) * .55, -4.6, .1 + math.sin(a) * .55), (6.55 + math.cos(a) * .5, -5.6, .1 + math.sin(a) * .5), (6.55, -6.0, .1)], 2), .04, 4, cap=False).box(.5), 'steel') for a in np.arange(5) * TAU / 5]   # whisk

# =====================================================================
#  SCENE PIECES
# =====================================================================
def cloud(g, x, y, z, s, mat='gold', flipx=1, d=.12, back=False):
    """An auspicious cloud: three carved scrolls on a scalloped plate."""
    k = len(g.parts); cs = ((-.62, 0, .50), (.05, .34, .58), (.70, -.02, .46), (0, -.12, .6)); th = np.linspace(0, TAU, 23)[:-1]; o = []
    for t in th: u = np.array([math.cos(t), math.sin(t)]); q = max((u @ c[:2]) + math.sqrt(max(c[2] ** 2 - (c[0] ** 2 + c[1] ** 2 - (u @ c[:2]) ** 2), 0)) if c[2] ** 2 >= (c[0] ** 2 + c[1] ** 2 - (u @ c[:2]) ** 2) else 0 for c in cs); o.append(u * q)
    o = np.array(o + o[:1]); rows = [np.concatenate([o * f, np.full((23, 1), z)], 1) for f, z in ((0, d), (.92, d), (1, -d))]; p = grid(np.array(rows), closed=False); (p.fn()[:, 2].sum() < 0) and p.flip(); g.add(p.box(.3), 'lacquer')
    if back: g.add(p.copy().s_(1, 1, -1).box(.3), 'lacquer')
    for (cx, cy, r), dr in zip(cs[:3], (1, -1, -1)):
        t = np.linspace(0, 1, 12); a = -1.4 * dr + dr * t * TAU * 1.05; q = r * .80 * (1 - .72 * t); w = tube(np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q, np.full(12, d)], 1), d * .8, 3, cap=False, phase=.5).ramp('white'); g.add(w, mat)
        if back: g.add(w.copy().s_(1, 1, -1), mat)
    g.xf(k, np.diag([s * flipx, s, s]).astype(float), (x, y, z))
@item('gong', ground=True, q=.8)
def _(g):
    for s in (-1, 1):
        g.add(rbox(.36, 3.9, .36, .10, 1, (1, 5, 1)).box(.35), 'lacquer', s * 3.95, 4.1, 0); g.add(rbox(.5, .34, 1.7, .14, 2).box(.35), 'lacquer', s * 3.95, .36, 0); [g.add(hoop(.42, y, .22, .09, 20).ramp('white'), 'gold', s * 3.95, 0, 0) for y in (1.0, 7.3)]; [g.add(ball(.34, n=12, m=6).ramp('white'), 'gold', s * 3.95, .36, z) for z in (-1.7, 1.7)]
        for z in (-1, 1): cloud(g, s * 3.95, 1.0, z * .75, .5, flipx=s) if z > 0 else None
        cloud(g, s * 3.05, 6.75, 0, .72, flipx=s, back=True)
    X = np.linspace(-1, 1, 15); g.add(tube(np.stack([X * 4.45, 8.0 + .55 * np.abs(X) ** 5, 0 * X], 1), .42 + .06 * np.abs(X) ** 3, 8, .85, phase=math.pi / 8).box(.35, turn=True), 'lacquer'); [g.add(ball(.36, n=12, m=8).ramp('white'), 'gold', s * 4.35, 8.62, 0) for s in (-1, 1)]; g.add(rbox(3.6, .2, .22, .07).box(.35, turn=True), 'lacquer', 0, 1.15, 0)
    cloud(g, 0, 8.35, .30, .85); g.add(ball(.24, n=12, m=6).ramp('jade'), 'gloss', 0, 8.45, .5)
    for s in (-1, 1): g.add(tube([(s * 1.5, 7.75, 0), (s * 1.5, 6.75, 0)], .10, 6).ramp('cushion', 1), 'satin'); g.add(torus(.44, .09, 16, 5).ramp('cushion').r('z', 90).at(s * 1.5, 7.95, 0), 'satin')
    g.add(tube([(4.5, 5.9, .3), (4.5, 3.4, .3)], .09, 8).wrap(1, .4), 'wood'); g.add(ball(.42, .5, .42, 12, 8).ramp('red', 4), 'satin', 4.5, 3.1, .3); g.add(hoop(.10, 3.62, .16, .05, 10).ramp('white'), 'gold', 4.5, 0, .3); g.props['disc_at'] = [0, 4.4, 0]
@item('gongdisc', q=0.8)
def _(g):
    f = [(0, .34), (.34, .33), (.62, .24), (.82, .12), (1.35, .12), (1.42, .17), (1.52, .17), (1.6, .11), (2.25, .10), (2.35, .15), (2.75, .13), (2.88, .06), (2.9, -.06), (2.9, -.30), (2.8, -.34), (2.74, -.10), (0, .02)]; g.add(lathe(f, 48).planar(1.2).r('x', 90), 'bronze'); [g.add(torus(q, .05, 48, 5).ramp('white').r('x', 90), 'gold', 0, 0, z) for q, z in ((.86, .13), (2.62, .15))]
    for s in (-1, 1): g.add(torus(.20, .055, 12, 5).ramp('cushion').r('z', 90), 'satin', s * 1.5, 2.42, -.08)
@item('arch', ground=True, q=.8)
def _(g):
    for s in (-1, 1):
        x = s * 7.9; g.add(rbox(1.15, .42, 1.15, .14, 2).ramp('jade', 1), 'gloss', x, .42, 0); g.add(lathe(fil([(.7, 1.35), (.98, 1.15, .1), (1.02, .82), (0, .8)], 2), 24, closed=False).ramp('jade', 4), 'gloss', x, 0, 0); outward(g.parts[-1][0]); 
        p = lathe([(.66, 1.2), (.68, 2.2), (.68, 3.2), (.68, 4.4), (.68, 5.6), (.68, 6.6), (.66, 7.4)], 20, closed=False); outward(p); g.add(p.wrap(1.5, .25), 'lacquer', x, 0, 0); [g.add(hoop(.66, y, w, .10, 24).ramp('white'), 'gold', x, 0, 0) for y, w in ((1.5, .3), (6.3, .26), (6.75, .14))]
        t = np.linspace(0, 1, 21); a = t * TAU * 1.8 + (0 if s > 0 else math.pi); g.add(tube(np.stack([x + np.sin(a) * .74, 2.0 + t * 3.9, np.cos(a) * .74], 1), .13 * np.sin(np.clip(t * .96 + .04, 0, 1) * math.pi) ** .4, 5).ramp('white'), 'gold')       # a cloud dragon winding up
        cloud(g, x - s * 1.30, 6.55, 0, .75, flipx=s, back=True)
        k = len(g.parts); [g.add(ball(.62, .52, .62, 14, 7).wrap(1), 'silk'), g.add(hoop(.26, .50, .12, .05, 12).ramp('white'), 'gold'), g.add(hoop(.26, -.50, .12, .05, 12).ramp('white'), 'gold'), g.add(tube([(0, -.5, 0), (0, -1.15, 0)], [.05, .13], 6).ramp('red'), 'satin'), g.add(tube([(0, .5, 0), (0, 1.5, 0)], .035, 4, cap=False).ramp('cushion'), 'satin')]; g.xf(k, np.eye(3), (s * 5.3, 6.75 + .0, .55)) if 0 else g.xf(k, np.eye(3), (x + s * 1.75, 6.4, 0))
    g.add(rbox(8.9, .32, .42, .09, 1, (5, 1, 1)).box(.25, turn=True), 'lacquer', 0, 7.42, 0); g.add(rbox(9.2, .28, .5, .09, 1, (6, 1, 1)).box(.25, turn=True), 'lacquer', 0, 9.3, 0); [g.add(tube([(-8.8, y, z), (8.8, y, z)], .07, 5).ramp('white'), 'gold') for y in (7.80, 9.0) for z in (.32, -.32)]
    for z in (1, -1): k = len(g.parts); g.add(cube(2.35, .82, .10).pface(LAB['plaque']), 'label', 0, 8.4, .42); q = rrect(2.4, .86, .16, 2)[:-1]; g.add(tube(np.stack([q[:, 0], 8.4 + q[:, 1], np.full(len(q), .50)], 1), .09, 5, closed=True).ramp('white'), 'gold'); g.xf(k, rot('y', 0 if z > 0 else 180))
    g.add(rbox(8.0, .62, .10, .04, 1, (3, 1, 1)).ramp('jade', 4, .4, .8), 'gloss', 0, 8.4, 0); [g.add(cube(.13, .62, .2).box(.3), 'lacquer', x, 8.4, 0) for x in (-6.6, -5.2, -3.8, 3.8, 5.2, 6.6)]
    for x in np.linspace(-7.9, 7.9, 6): g.add(rbox(.28, .2, 1.0, .09).ramp('blue', 1), 'satin', x, 9.75, 0); g.add(cube(.48, .14, .62).ramp('white'), 'gold', x, 9.98, 0)
    X = 10.6; D = 2.5; nx = 63; xs = np.linspace(-1, 1, nx + 1); cor = np.abs(np.cos(np.linspace(0, math.pi * 21, nx + 1))) ** .8; rows = []; v = []
    lift = lambda t: 1.15 * np.abs(xs) ** 4 * t ** 1.3; yy = lambda t: 10.15 + 1.75 * (1 - t) ** 1.45
    for t in (0, .22, .55, 1): rows.append(np.stack([xs * (X - .9 * (1 - t)), yy(t) + lift(t) + .15 * cor, np.full(nx + 1, D * t)], 1)); v.append(t * .8)
    rows.append(np.stack([xs * X * .99, yy(1) + lift(1) - .20 + .04 * cor, np.full(nx + 1, D - .06)], 1)); v.append(1)
    for s in (0, 180): p = grid(np.array(rows), None, v, closed=False, sharp=70); p = fix(p); p.ramp('jade', 21); g.add(p.r('y', s), 'gloss')
    u = np.linspace(-1, 1, 15); P = [np.stack([u * (X - .3 - .6 * (1 - t)), yy(t) + 1.15 * np.abs(u) ** 4 * t ** 1.3 - .22, np.full(15, z)], 1) for t, z in ((1, -D + .16), (.4, -1), (.4, 1), (1, D - .16))]; q = grid(np.array(P), closed=False); g.add(fix(q, False).box(.25), 'lacquer')
    U = np.linspace(-1, 1, 19); g.add(tube(np.stack([U * 9.9, 12.05 + .55 * np.abs(U) ** 6, 0 * U], 1), .30, 8, 1.15).ramp('jade', 1, .4, 1), 'gloss'); g.add(ball(.62, .62, .62, 16, 9).ramp('white'), 'gold', 0, 12.75, 0); cloud(g, -1.25, 12.55, 0, .7, back=True); cloud(g, 1.25, 12.55, 0, .7, flipx=-1, back=True)
    for s in (-1, 1): g.add(tube(spl([(s * 9.6, 12.3, 0), (s * 10.3, 12.8, 0), (s * 10.5, 13.6, 0), (s * 9.9, 13.9, 0), (s * 9.6, 13.4, 0)], 2), [.34, .36, .34, .30, .26, .22, .18, .13, .08], 6).ramp('white'), 'gold'); [g.add(tube(spl([(s * X * .97, 11.2, z * (D - .1)), (s * (X + .35), 11.45, z * (D + .2)), (s * (X + .55), 12.0, z * (D + .3))], 2), [.2, .19, .17, .13, .06], 6).ramp('white'), 'gold') for z in (-1, 1)]
@item('podium', ground=True)
def _(g):
    for x, h, lb in ((0, 1.5, 'n1'), (-2.6, 1.0, 'n2'), (2.6, .65, 'n3')):
        w = 1.295; g.add(outward(loft(w - .10, 1.08, .2, fil([(0, h - .2), (0, .22, .03), (-.06, .16, .02), (-.06, 0)], 1), 3, 1, False, False)).box(.45), 'lacquer', x, 0, 0); p = loft(w, 1.2, .34, [(.30, h - .02), (.16, h - .012), (.07, h), (.02, h - .01), (0, h - .05), (.05, h - .13), (.16, h - .2)], 4, 1, True, False); a, b = p.cut(lambda X, Y, Z: (Y > h - .03) & (np.maximum(np.abs(X) / w, np.abs(Z) / 1.2) < .9)); g.add(a.planar(1.3), 'plate'); g.add(b.bands([(1, 367, 369)], 1), 'porc'); g.parts[-1][0].at(x); g.parts[-2][0].at(x)
        q = rrect(w - .05, 1.15, .3, 4)[:-1]; g.add(tube(np.stack([q[:, 0] + x, np.full(len(q), h - .005), q[:, 1]], 1), .035, 4, closed=True).ramp('white'), 'gold'); q = rrect(w - .08, 1.10, .2, 2)[:-1]; g.add(tube(np.stack([q[:, 0] + x, np.full(len(q), .20), q[:, 1]], 1), .035, 4, closed=True).ramp('white'), 'gold')
        m = min(.36, h * .36); y = h * .5; c = grid(np.array([[(math.sin(a) * m * f, y + math.cos(a) * m * f, 0) for a in np.linspace(0, TAU, 25)] for f in (0, 1)]), closed=False); P = c.V[np.where(c.F >= 0, c.F, 0)]; c.Q = np.stack([P[..., 0] / m * .5 + .5, .5 - (P[..., 1] - y) / m * .5], -1); c.cell(LAB[lb], mu=4, mv=4); g.add(c.flip() if c.fn()[:, 2].sum() < 0 else c, 'label', x, 0, 1.105); g.add(torus(m, .035, 24, 5).ramp('white').r('x', 90), 'gold', x, y, 1.10)
        if h > 1.2: [cloud(g, x + s * .82, h * .42, 1.09, .26, flipx=s, d=.05) for s in (-1, 1)]
@item('window', ground=True)
def _(g):
    q = rrect(6.2, 8.0, 1.6, 4, 2); th = [(-.35, .15), (.0, .55), (.42, .55), (.62, .30), (.62, -.40)]; rows = [np.stack([q[:, 0] * (1 + o / 6.6), q[:, 1] * (1 + o / 8.4) + 9.2, np.full(len(q), z)], 1) for o, z in th[::-1]]; p = grid(np.array(rows), closed=False); (p.fn()[:, 2].sum() < 0) and p.flip(); g.add(p.box(.2), 'lacquer')
    for o, z in ((-.25, .32), (.48, .5)): a = q[:-1]; g.add(tube(np.stack([a[:, 0] * (1 + o / 6.6), a[:, 1] * (1 + o / 8.4) + 9.2, np.full(len(a), z)], 1), .12, 5, closed=True).ramp('white'), 'gold')
    p = rrect(6.1, 7.9, 1.55, 4); P = np.array([np.stack([p[:, 0] * f, p[:, 1] * f + 9.2, 0 * p[:, 0]], 1) for f in (0, 1)]); r = grid(P, closed=False); V = r.V[np.where(r.F >= 0, r.F, 0)]; r.UV = np.stack([V[..., 0] / 12.2 + .5, (V[..., 1] - 9.2) / 15.8 + .5], -1); g.add(r.flip() if r.fn()[:, 2].sum() < 0 else r, 'pane')
    b = lambda x, y, hx, hy: g.add((rbox(hx, hy, .16, .06) if min(hx, hy) > .12 else cube(hx, hy, .13)).box(.3, turn=hx > hy), 'lacquer', x, y, .22)
    b(0, 9.2 + 5.55, .14, 2.3); b(0, 9.2 - 5.55, .14, 2.3); b(-4.6, 9.2, 1.45, .14); b(4.6, 9.2, 1.45, .14)
    for s in (-1, 1): b(s * 3.15, 9.2, .14, 7.4); b(0, 9.2 + s * 3.4, 6.0, .14); b(s * 1.55, 9.2 + s * 5.6, 1.6, .11); b(-s * 1.55, 9.2 + s * 5.0, 1.6, .11); b(s * 4.65, 9.2 + 5.2, 1.5, .11); b(s * 4.65, 9.2 - 5.2, 1.5, .11)
    a = np.linspace(0, TAU, 29)[:-1]; [g.add(tube(np.stack([np.cos(a) * R, 9.2 + np.sin(a) * R, np.full(28, .24)], 1), w, 6, closed=True).box(.3) if m == 'lacquer' else tube(np.stack([np.cos(a) * R, 9.2 + np.sin(a) * R, np.full(28, .34)], 1), w, 6, closed=True).ramp('white'), m) for R, w, m in ((2.75, .22, 'lacquer'), (2.5, .09, 'gold'))]
    for i in range(4):
        c, s = math.cos(i * math.pi / 2 + math.pi / 4), math.sin(i * math.pi / 2 + math.pi / 4); g.add(tube([(c * 1.05, 9.2 + s * 1.05, .22), (c * 2.7, 9.2 + s * 2.7, .22)], .12, 6).box(.3), 'lacquer')
    g.add(tube(np.stack([np.cos(a[::2]) * 1.0, 9.2 + np.sin(a[::2]) * 1.0, np.full(14, .24)], 1), .14, 6, closed=True).ramp('white'), 'gold'); g.add(rbox(7.0, .38, .85, .16, 2, (3, 1, 1)).box(.2, turn=True), 'lacquer', 0, .38, .25); g.add(tube([(-6.7, .78, 1.0), (6.7, .78, 1.0)], .08, 5).ramp('white'), 'gold')
def panel(g, x, y, z, hx, hy, mat='lacquer', k=.12):
    """A raised cabinet door with a gold line and a sunken field."""
    q = lambda i, dz: np.stack([rrect(hx - i, hy - i, .22, 1)[:, 0], rrect(hx - i, hy - i, .22, 1)[:, 1], np.full(9, dz)], 1); rows = np.array([q(i, d) for i, d in ((0, 0), (.02, .26), (.10, .34), (.62, .34), (.74, .18), (1.02, .18), (1.16, .30))] + [np.tile([(0, 0, .30)], (9, 1))]); p = grid(rows, closed=False); (p.fn()[:, 2].sum() < 0) and p.flip(); g.add(p.box(k), mat, x, y, z)
    a = rrect(hx - .87, hy - .87, .2, 1)[:-1]; g.add(tube(np.stack([a[:, 0], a[:, 1], np.full(len(a), .22)], 1), .075, 4, closed=True).ramp('white'), 'gold', x, y, z)
@item('cabinet', ground=True, q=.8)
def _(g):
    k = .12; g.add(rbox(11.6, 11.7, 4.6, .3, 1, (2, 3, 1)).box(k), 'lacquer', 0, 13.0, -.1); g.add(rbox(12, .5, 5.0, .25, 2, (3, 1, 1)).box(k, turn=True), 'lacquer', 0, 25.0, 0); g.add(rbox(11.4, .35, 4.7, .15, 1, (3, 1, 1)).ramp('white'), 'gold', 0, 24.2, 0); g.add(rbox(12, .55, 5.0, .25, 1, (3, 1, 1)).box(k, turn=True), 'lacquer', 0, 1.75, 0)
    X = np.linspace(-1, 1, 13); g.add(shape2d([[(-8, 0), (8, 0), (7.2, .35), (5, .45), (3, .85), (0, 1.0), (-3, .85), (-5, .45), (-7.2, .35)]], 1.0, .1, 1).box(k, turn=True), 'lacquer', 0, 25.0, 3.6) if 0 else None
    for s in (-1, 1): [g.add(rbox(.9, .75, .9, .3, 2).ramp('white') if 0 else rbox(.85, .8, .85, .3, 2).box(k), 'lacquer', s * 10.6, .8, z) for z in (3.7, -3.7)]; g.add(tube([(s * 11.35, 2.6, 4.45), (s * 11.35, 23.8, 4.45)], .22, 6).ramp('white'), 'gold')
    for s in (-1, 1): panel(g, s * 5.55, 17.6, 4.45, 5.4, 6.1); panel(g, s * 5.55, 5.0, 4.45, 5.4, 2.5)
    [panel(g, x, 9.45, 4.45, 3.55, 1.7) for x in (-7.4, 0, 7.4)]; g.add(lathe(fil([(0, .28), (2.5, .28), (2.75, .2, .06), (2.8, 0)], 1), 36, closed=False).ramp('white').r('x', 90), 'gold', 0, 17.6, 4.75); g.add(torus(2.2, .09, 32, 5).ramp('white').r('x', 90), 'gold', 0, 17.6, 5.05); g.add(rbox(.07, 2.6, .05, .02).ramp('black'), 'satin', 0, 17.6, 5.02)
    for s in (-1, 1): g.add(torus(.62, .14, 18, 6).ramp('white').r('x', 90), 'gold', s * .95, 16.9, 5.25); g.add(ball(.3, .3, .25, 10, 6).ramp('white'), 'gold', s * .95, 17.6, 5.15); g.add(rbox(.2, .9, .16, .08).ramp('white'), 'gold', s * .75, 5.0, 4.95); cloud(g, s * 5.6, 17.6, 4.8, 2.1, flipx=s, d=.10); [g.add(rbox(.25, .55, .12, .06).ramp('white'), 'gold', s * 10.95, y, 4.85) for y in (13.0, 22.2)]
    for x in (-7.4, 0, 7.4): g.add(tube(spl([(x - .8, 9.7, 4.75), (x - .75, 9.35, 5.2), (x, 9.0, 5.35), (x + .75, 9.35, 5.2), (x + .8, 9.7, 4.75)], 1), .14, 6).ramp('white'), 'gold'); [g.add(ball(.24, .24, .12, 8, 5).ramp('white'), 'gold', x + s * .8, 9.7, 4.78) for s in (-1, 1)]
@item('fridge', ground=True)
def _(g):
    g.add(rbox(9.8, 16.3, 5.0, .8, 2, (2, 3, 1)).box(.12), 'steel', 0, 17.2, -.8); g.add(rbox(9.3, .6, 4.6, .15).ramp('black'), 'satin', 0, .6, -.8)
    for y, h in ((26.6, 6.9), (10.3, 8.9)):
        p = rbox(10, h, 1.0, .75, 2, (2, 2, 1)); P = p.V[np.where(p.F >= 0, p.F, 0)]; p.UV = np.stack([P[..., 0] / 20.4 + .5, P[..., 1] / (2 * h + .4) + .5], -1); g.add(p, 'frost', 0, y, 5.0); g.add(rbox(9.5, h - .4, .2, .1).ramp('black'), 'satin', 0, y, 4.0)
    for y0, y1 in ((21.2, 27.2), (10.5, 18.0)): g.add(tube(spl([(-8.1, y0, 5.9), (-8.1, y0 + .5, 7.0), (-8.1, y0 + 1.3, 7.2), (-8.1, y1 - 1.3, 7.2), (-8.1, y1 - .5, 7.0), (-8.1, y1, 5.9)], 2), .36, 8).box(.3), 'steel'); [g.add(hoop(.36, 0, .4, .1, 12).ramp('white'), 'gold', -8.1, y, 7.2) for y in (y0 + 1.6, y1 - 1.6)]
    for i in range(6):                                    # a snow star on the freezer
        k = len(g.parts); g.add(cube(.15, 1.2, .10).at(0, 1.4, 0).ramp('white', 1, 0, .2), 'gloss'); [g.add(cube(.12, .5, .09).at(0, .5, 0).r('z', s * 48).at(0, 1.5, 0).ramp('white', 1, 0, .2), 'gloss') for s in (-1, 1)]; g.xf(k, rot('z', i * 60), (4.6, 27.6, 6.05))
    g.add(rbox(1.9, 1.9, .06, .04).pface(LAB['note']).r('z', -6), 'label', 2.4, 13.6, 6.06); g.add(ball(.34, .34, .2, 10, 5).ramp('red'), 'gloss', 2.6, 15.1, 6.15); g.add(rbox(1.5, 1.5, .07, .05).pface(LAB['fu']).r('z', 45), 'label', 6.2, 10.2, 6.07)
    k = len(g.parts); mini_dumpling(g, 1.25, 0, k=8); g.xf(k, rot('x', 12), (-3.2, 13.2, 6.2)); k = len(g.parts); chilli(g, [(-1.2, .5, 0), (-.3, .3, 0), (.6, -.3, 0), (1.0, -1.1, 0)], .42, 9); g.xf(k, np.eye(3), (-2.6, 8.6, 6.3)); g.add(ball(.8, .8, .3, 14, 6).ramp('lemon', 3), 'gloss', 6.4, 15.4, 6.15); g.add(rbox(2.2, .7, .1, .08).ramp('black'), 'gloss', -3.4, 23.0, 6.02); [g.add(cube(.35, .28, .04).ramp('white'), 'glow', -4.4 + i * 1.0, 23.0, 6.12) for i in range(3)]

# =====================================================================
#  BLENDER: materials, baked occlusion, export, contact sheet
# =====================================================================
# name: colour texture, normal (texture, strength, tiling), roughness, metal, emission, both sides
MATS = {
    'steel':   dict(c='steel_c', n=('steel_n', .5, 1), rm='steel_r', rough=.3, metal=1),
    'gold':    dict(col='#ffc247', rough=.24, metal=1),
    'bronze':  dict(col='#e2963c', n=('hammer', .55, 1), rough=.24, metal=1),
    'iron':    dict(col='#4b4a52', rough=.42, metal=.85),
    'wok':     dict(c='wok_c', n=('hammer', .55, 4), rough=.34, metal=.8),
    'board':   dict(c='board_c', n=('board_n', .8, 1), rough=.55),
    'wood':    dict(c='wood_c', n=('wood_n', .6, 1), rough=.45),
    'lacquer': dict(c='lacquer_c', rough=.17),
    'porc':    dict(c='porc_c', rough=.10),
    'plate':   dict(c='plate_c', rough=.10),
    'bamboo':  dict(c='bamboo_c', n=('bamboo_n', .7, 1), rough=.48),
    'weave':   dict(c='weave_c', n=('weave_n', .9, 1), rough=.5),
    'gloss':   dict(c='ramps_c', rough=.13),
    'satin':   dict(c='ramps_c', rough=.42),
    'matte':   dict(c='ramps_c', rough=.85),
    'skin':    dict(c='ramps_c', rough=.35, two=1),
    'label':   dict(c='label_c', rough=.38),
    'glass':   dict(c='contents_c', rough=.07),
    'ice':     dict(c='ice_c', n=('ice_n', .8, 1), rough=.10, em='ice_c', es=.12),
    'frost':   dict(c='frost_c', rm='frost_r', rough=.4, metal=.5),
    'silk':    dict(c='silk_c', rough=.5, em='silk_e', es=1.0),
    'flame':   dict(col='#000000', rough=1, em='flame_c', es=1.6, two=1),
    'pane':    dict(col='#1a0d04', rough=.25, em='pane_c', es=1.0),
    'glow':    dict(col='#04262a', rough=.3, ec='#35f0ff', es=1.5),
}
def atlas():
    """Write the embedded textures (WebP) once per run."""
    os.makedirs(WORK, exist_ok=True); d = {}
    def put(k, a, q=82, s=None):
        im = img(a); im = im.resize((s, s if im.width == im.height else s * im.height // im.width), Image.LANCZOS) if s else im; p = os.path.join(WORK, k + '.webp'); im.save(p, quality=q, method=6); d[k] = p
    for n, src, s in (('steel', 'steel', 256), ('wood', 'walnut', 512), ('bamboo', 'bamboo', 384), ('weave', 'weave', 384), ('ice', 'ice', 384), ('lacquer', 'lacquer', 512)):
        c, nm, r = texset(src); c = np.clip(c * [1.12, 1.08, 1.0], 0, 1) if n == 'wood' else c; put(n + '_c', c, 80, s)
        if n != 'lacquer': put(n + '_n', nm, 76, 256 if n == 'steel' else 384)
        if n == 'steel': put('steel_r', r, 70, s)
    put('ramps_c', tex_ramps(), 88); put('porc_c', tex_porc(), 84); put('plate_c', tex_plate(), 84); put('label_c', tex_label(), 86); put('contents_c', tex_contents(), 78)
    c, r = tex_wok(); put('wok_c', c, 80); put('hammer', tex_hammer(), 84, 256); c, n = tex_board(); put('board_c', c, 80); put('board_n', n, 74); c, r = tex_frost(); put('frost_c', c, 80); put('frost_r', r, 70, 256)
    a, e = tex_silk(); put('silk_c', a, 82); put('silk_e', e, 82); put('flame_c', tex_flame(), 85); put('pane_c', tex_pane(), 84); return d

def lin(h): c = hexc(h); return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1.,)
def make_mats(tex):
    import bpy
    im = lambda k, data=False: (lambda i: (setattr(i.colorspace_settings, 'name', 'Non-Color' if data else 'sRGB'), i)[1])(bpy.data.images.load(tex[k], check_existing=True)); R = {}
    for k, m in MATS.items():
        M = bpy.data.materials.new(k); M.use_nodes = True; t = M.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs; M.use_backface_culling = not m.get('two')
        def T(key, data=False, tile=1):
            n = t.nodes.new('ShaderNodeTexImage'); n.image = im(key, data)
            if tile != 1: mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (tile, tile, 1); uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'; t.links.new(uv.outputs[0], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs[0])
            return n
        I['Roughness'].default_value = m['rough']; I['Metallic'].default_value = m.get('metal', 0)
        if 'col' in m: I['Base Color'].default_value = lin(m['col'])
        if 'c' in m: t.links.new(T(m['c']).outputs[0], I['Base Color'])
        if 'n' in m: q, s, tl = m['n']; nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = s; t.links.new(T(q, True, tl).outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], I['Normal'])
        if 'rm' in m: s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(T(m['rm'], True).outputs[0], s.inputs[0]); t.links.new(s.outputs['Green'], I['Roughness']); t.links.new(s.outputs['Blue'], I['Metallic'])
        if 'es' in m:
            I['Emission Strength'].default_value = m['es']
            if 'em' in m: t.links.new(T(m['em']).outputs[0], I['Emission Color'])
            else: I['Emission Color'].default_value = lin(m['ec'])
        R[k] = M
    return R

def reset():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2; return s

HEIGHT = dict(bambooplant=18., fridge=34., cabinet=26.)
def tidy(g, ground):
    """Exact heights, nothing below the floor, and every part facing the side it is seen from (the browser hides backs)."""
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    f = HEIGHT[g.name] / g.bbox()[1][1] if g.name in HEIGHT else 1.; seen = set()
    for p, _ in g.parts:
        if id(p) in seen: continue
        seen.add(id(p)); p.V = p.V * [1, f, 1]
        if ground or g.name == 'flame': p.V[:, 1] = np.maximum(p.V[:, 1], 0)
    V, F, S, o = [], [], [], 0
    for i, (p, m) in enumerate(g.parts): V += p.V.tolist(); q = [[int(a) + o for a in f if a >= 0] for f in p.F]; F += q; S += [i] * len(q); o += len(p.V)
    t = BVHTree.FromPolygons(V, F); VA = np.array(V); eps = np.ptp(VA, 0).max() * 3e-4; D = rs(3).standard_normal((36, 3)); D = [Vector(d / np.linalg.norm(d)) for d in D]; n = np.zeros((len(g.parts), 2))
    for f, i in zip(F, S):
        q = VA[f]; k = np.cross(q[1] - q[0], q[2] - q[0]) if len(f) == 3 else np.cross(q[2] - q[0], q[3] - q[1]); l = np.linalg.norm(k)
        if l < 1e-12 or g.parts[i][1] in ('skin', 'flame'): continue
        k = Vector(k / l); c = Vector(q.mean(0)); a = sum(t.ray_cast(c + k * eps, d if d.dot(k) > 0 else -d)[0] is None for d in D); b = sum(t.ray_cast(c - k * eps, -d if d.dot(k) > 0 else d)[0] is None for d in D); n[i] += (a > b + 3, b > a + 3)
    for i, (a, b) in enumerate(n):
        if b > a and b > 2: g.parts[i][0].flip(); print('turned', g.name, i, g.parts[i][1], int(a), int(b))

def build(names=None, mats=None):
    import bpy
    obs = {}
    for name, (fn, ground) in ITEMS.items():
        if names and name not in names: continue
        g = Geo(name); fn(g); tidy(g, ground); used = list(dict.fromkeys(m for _, m in g.parts)); PI = []; me = bpy.data.meshes.new(name); V, F, UV, N, MI = [], [], [], [], []; o = 0
        for p, m in g.parts:
            u = np.unique(p.F[p.F >= 0]); mp = np.zeros(len(p.V), int); mp[u] = np.arange(len(u)) + o; o += len(u); V.append(p.V[u]); F.append(np.where(p.F >= 0, mp[p.F], -1)); UV.append(p.UV); N.append(p.N); MI += [used.index(m)] * len(p.F); PI += [len(V) - 1] * len(p.F)
        V, F, UV, N = (np.concatenate(x) for x in (V, F, UV, N)); V = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); N = np.stack([N[..., 0], -N[..., 2], N[..., 1]], -1); k = F >= 0
        me.from_pydata(V.tolist(), [], [[i for i in f if i >= 0] for f in F.tolist()]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', UV[k].astype(np.float32).ravel()); me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(F))
        me.attributes.new('part', 'INT', 'FACE').data.foreach_set('value', PI); nn = np.round(N[k], 3); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; me.normals_split_custom_set(nn.tolist()); [me.materials.append(mats[m]) for m in used] if mats else None
        c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.ones(len(V) * 4, np.float32)); me.color_attributes.active_color = c; ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob['ground'] = ground
        for a, v in g.props.items(): ob[a] = v
        lo, hi = g.bbox(); obs[name] = (ob, g); print(f'{name:14s} {g.tris():5d} tris  x {lo[0]:6.2f} {hi[0]:6.2f}  y {lo[1]:6.2f} {hi[1]:6.2f}  z {lo[2]:6.2f} {hi[2]:6.2f}  {" ".join(used)}')
    print('TOTAL', sum(g.tris() for _, g in obs.values())); return obs

def bake(obs, samples=40):
    """Ambient occlusion per point: only the object itself, plus the floor for things that stand on one."""
    import bpy
    s = bpy.context.scene; s.cycles.samples = samples; s.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); s.world = w; s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.02)); fl = bpy.context.object
    for ob, _ in obs.values(): ob.hide_render = True
    for n, (ob, g) in obs.items():
        if n in ('flame', 'gongdisc'): continue
        fl.hide_render = not ob['ground']; ob.hide_render = False; lo, hi = g.bbox(); w.light_settings.distance = float(np.linalg.norm(hi - lo)) * .30; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO'); ob.hide_render = True
        me = ob.data; a = np.zeros(len(me.vertices) * 4, np.float32); d = me.color_attributes['Color'].data; d.foreach_get('color', a); v = a.reshape(-1, 4)[:, 0]
        E = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); sm = v.copy(); cn = np.ones(len(v))        # one smoothing step hides the noise
        np.add.at(sm, E[:, 0], v[E[:, 1]] * .35); np.add.at(sm, E[:, 1], v[E[:, 0]] * .35); np.add.at(cn, E.ravel(), .35); v = np.clip(sm / cn, 0, 1); v = .46 + .54 * np.clip(v * 1.06, 0, 1) ** 1.05
        a = np.stack([v, v, v, np.ones_like(v)], 1).astype(np.float32); d.foreach_set('color', a.ravel())
    for ob, _ in obs.values(): ob.hide_render = False
    bpy.data.objects.remove(fl)

def prune(obs):
    """Drop the faces nobody can ever see: inside other parts, or flat on the floor."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    import bmesh
    r = rs(1); D = r.standard_normal((40, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); n0 = n1 = 0
    for n, (ob, g) in obs.items():
        if n in ('flame', 'bot', 'coin', 'cookie', 'pea'): continue
        me = ob.data; bm = bmesh.new(); bm.from_mesh(me); tree = BVHTree.FromBMesh(bm); bm.free(); a = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes['Color'].data.foreach_get('color', a); a = a[::4]; dead = []; eps = max(ob.dimensions) * 2e-4
        for p in me.polygons:
            n0 += len(p.vertices) - 2; vs = list(p.vertices)
            if ob['ground'] and p.normal.z < -.9 and max(me.vertices[v].co.z for v in vs) < .03: dead.append(p.index); n1 += len(vs) - 2; continue
            if a[vs].max() > .60: continue
            c = p.center; ok = False
            for q in [c] + [c.lerp(me.vertices[v].co, .85) for v in vs] + [c.lerp(me.vertices[v].co, .45) for v in vs]:
                o = q + p.normal * eps
                for d in D:
                    d = Vector(d if np.dot(d, p.normal) > 0 else -d); h = tree.ray_cast(o, d)
                    if h[0] is None and not (ob['ground'] and d.z < 0 and o.z + d.z * 4 * abs(o.z) < 0 and False): ok = True; break
                if ok: break
            if not ok: dead.append(p.index); n1 += len(vs) - 2
        if dead:                                          # rebuild without them, keeping the custom normals
            L = np.zeros(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', L); L = L.reshape(-1, 3); s = set(dead); keep = np.concatenate([np.arange(p.loop_start, p.loop_start + p.loop_total) for p in me.polygons if p.index not in s])
            bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dead], context='FACES'); bm.to_mesh(me); bm.free(); assert len(me.loops) == len(keep), n; me.normals_split_custom_set(L[keep].tolist())
    print(f'pruned {n1} hidden of {n0}, left {n0 - n1}')

def renormal(me, sharp=50):
    """Area weighted normals for a mesh that Blender changed."""
    P = object.__new__(Part); V = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); k = np.round(V * 2e4).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = np.array([list(p.vertices) + [-1] * (4 - len(p.vertices)) for p in me.polygons]); P.V = V[i]; P.F = np.where(F >= 0, inv[F], -1); P.N = None; P.sharp = sharp; nn = np.round(P.normals()[F >= 0], 3); L = np.linalg.norm(nn, axis=1, keepdims=True); fn = P.fn(); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12; fl = np.repeat(fn[:, None], 4, 1)[F >= 0]; nn = np.where(L > .1, nn / (L + 1e-9), fl); me.normals_split_custom_set(nn.tolist())

def reduce(ob, tris, name=None, drop=0.):
    """Decimate to a number of triangles; colours and texture coordinates come along. With drop, parts smaller than that share of the model go first."""
    import bpy, bmesh
    o = ob
    if name: o = ob.copy(); o.data = ob.data.copy(); o.name = o.data.name = name; bpy.context.scene.collection.objects.link(o)
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); la = bm.faces.layers.int['part']; pts = {}; size = max(1e-9, (Vec(ob.dimensions)).length)
    for f in bm.faces: q = pts.setdefault(f[la], [[], []]); q[0].append(f); q[1] += [v.co for v in f.verts]
    Z = [v.co.z for v in bm.verts]; tol = .012 * size; ends = lambda vs: min(v[2] for v in vs) < min(Z) + tol or max(v[2] for v in vs) > max(Z) - tol      # feet and hooks stay
    dead = [f for fs, vs in pts.values() if np.linalg.norm(np.ptp(np.array(vs), 0)) < drop * size and not (ob.name in ('cabinet', 'panrail', 'lantern', 'ricecooker') and ends(vs)) for f in fs]
    if dead and len(dead) < .7 * len(bm.faces): bmesh.ops.delete(bm, geom=dead, context='FACES')
    bmesh.ops.triangulate(bm, faces=bm.faces); n = len(bm.faces); bm.to_mesh(me); bm.free()
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); new = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = new; bpy.data.meshes.remove(me); new.name = o.name; me = new
    me.color_attributes.active_color = me.color_attributes['Color']; renormal(me, 55 if name is None else 62); me.shade_smooth() if False else None; return o
def Vec(v):
    from mathutils import Vector
    return Vector(v)
CAP = dict(arch=7200)                                    # the most triangles for the full models
LIGHT = dict(p_soy=.34, p_whirl=.3, p_rice=.28, p_dash=.28, ricecooker=.28, mill=.25, onion=.27, onionred=.27, burner=.25, lantern=.25, p_bounce=.28)
def lod(obs):
    """Caps the heavy decor and adds <name>_lo with about a fifth of the triangles."""
    cnt = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); T = {}
    for n, (ob, g) in list(obs.items()):
        if cnt(ob) > CAP.get(n, 4000): reduce(ob, CAP.get(n, 4000))
        T[n] = [cnt(ob), 0]
        if T[n][0] > 700 and n not in ('flame', 'gongdisc'): o = reduce(ob, int(T[n][0] * LIGHT.get(n, .22)), n + '_lo', .05 if n in ('burner', 'catstatue', 'ricecooker', 'mushroom', 'p_rice') else .09); T[n][1] = cnt(o); obs[n + '_lo'] = (o, g)
    print('full', sum(t[0] for t in T.values()), 'light', sum(t[1] for t in T.values())); print('LOD', ' · '.join(f'{n} {a}' + (f'/{b}' if b else '') for n, (a, b) in T.items()))

def export(obs, path):
    import bpy
    for ob, _ in obs.values(): a = ob.data.attributes.get('part'); a and ob.data.attributes.remove(a); ob.pop('ground', None)
    raw = os.path.join(WORK, 'raw.glb'); bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_yup=True, export_apply=False, export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False, export_extras=True, export_cameras=False, export_lights=False, export_normals=True, export_tangents=False, export_texcoords=True)
    slim(raw, path); print('GLB', os.path.getsize(path) // 1024, 'KB')

def slim(src, dst):
    """Vertex colours to bytes, everything else untouched."""
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[20 + n + 8:]; col = {p['attributes']['COLOR_0'] for m in J['meshes'] for p in m['primitives'] if 'COLOR_0' in p['attributes']}; out = bytearray(); done = {}
    for i, a in enumerate(J['accessors']):
        v = J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0); raw = B[o:o + v['byteLength']]
        if i in col and a['componentType'] != 5121:
            nc = 4 if a['type'] == 'VEC4' else 3; f = np.frombuffer(raw, {5126: '<f4', 5123: '<u2'}[a['componentType']]).reshape(-1, nc).astype(float); f = f / 65535 if a['componentType'] == 5123 else f; f = np.concatenate([f[:, :3], np.ones((len(f), 1))], 1); raw = (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8).tobytes(); a.update(componentType=5121, type='VEC4', normalized=True); a.pop('min', None); a.pop('max', None)
        done[a['bufferView']] = raw
    for i, v in enumerate(J['bufferViews']):
        o = v.get('byteOffset', 0); raw = done.get(i, B[o:o + v['byteLength']]); out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(raw); out += raw
    out += b'\0' * (-len(out) % 4); J['buffers'][0]['byteLength'] = len(out); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out))

def sheet(obs, path, cols=8, W=1600, samples=20, tilt=24, ao=False):
    import bpy
    s = bpy.context.scene; n = len(obs); rows = -(-n // cols); H = int(W / cols * 1.06 * rows); a = math.radians(tilt)
    w = bpy.data.worlds.new('env'); w.use_nodes = True; s.world = w; y, x = np.mgrid[0:128, 0:256] / np.array([128., 256.])[:, None, None]; e = .55 + .5 * y; box = lambda x0, x1, y0, y1: ((x > x0) & (x < x1) & (y > y0) & (y < y1)); e = e + 7 * box(.30, .42, .62, .86) + 5 * box(.80, .95, .55, .8) + 3 * box(.55, .7, .7, .95) - .3 * box(0, 1, .40, .47)
    im = bpy.data.images.new('env', 256, 128, float_buffer=True); im.pixels.foreach_set(np.stack([e * 1.02, e, e * .95, np.ones_like(e)], -1).astype(np.float32).ravel()); tn = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); tn.image = im; w.node_tree.links.new(tn.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .5
    up = np.array([0, math.sin(a), math.cos(a)]); C = bpy.data.collections.new('s'); s.collection.children.link(C)
    for i, (nm, (ob, g)) in enumerate(obs.items()):
        lo, hi = g.bbox(); d = hi - lo; c = (lo + hi) / 2; vh = d[1] * math.cos(a) + max(d[0], d[2]) * math.sin(a); k = .90 / max(np.hypot(d[0], d[2] * .6) * .96, vh); p = np.array([(i % cols - (cols - 1) / 2), 0, 0]) + up * ((rows - 1) / 2 - i // cols) * 1.06; R = math.radians(-24); cb = np.array([c[0], -c[2], c[1]]) * k; ob.rotation_euler = (0, 0, R); ob.scale = (k,) * 3; ob.location = p - np.array([cb[0] * math.cos(R) - cb[1] * math.sin(R), cb[0] * math.sin(R) + cb[1] * math.cos(R), cb[2]])
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(cols, rows * 1.06); cam.location = np.array([0, -math.cos(a), math.sin(a)]) * 40; cam.rotation_euler = (math.pi / 2 - a, 0, 0); cam.data.clip_end = 200
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 2.3; l.data.angle = .2; l.rotation_euler = (.75, .35, .3); s.collection.objects.link(l)
    if ao:
        m = bpy.data.materials.new('ao'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeEmission'); vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; t.links.new(vc.outputs[0], em.inputs[0]); t.links.new(em.outputs[0], o.inputs[0]); bpy.context.view_layer.material_override = m; samples = 4
    s.render.resolution_x, s.render.resolution_y = W, H; s.cycles.samples = samples; s.cycles.use_denoising = not ao; s.cycles.max_bounces = 4; s.view_settings.view_transform = 'Standard' if ao else 'Khronos PBR Neutral'; s.view_settings.exposure = 0 if ao else -.25; s.render.film_transparent = False; s.render.filepath = path; bpy.ops.render.render(write_still=True)
    im = Image.open(path).convert('RGB'); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 15); [d.text((i % cols * W / cols + 6, i // cols * H / rows + 4), nm, fill='#102030', font=f) for i, nm in enumerate(obs)]; im.save(path)

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(WORK, exist_ok=True)
    if a[0] == 'tex': make_textures()
    elif a[0] == 'glb': reset(); o = build(mats=make_mats(atlas())); '--fast' in a or (bake(o), prune(o)); lod(o); export(o, os.path.join(OUT, 'kitchen.glb'))
    elif a[0] == 'view':                                  # a contact sheet of the finished GLB itself
        import bpy
        reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'kitchen.glb')); ao = '--ao' in a; lo = '--lo' in a; a = [x for x in a if x[:2] != '--']; al = {o.name: o for o in bpy.context.scene.objects if o.type == 'MESH'}; pick = [n for n in ITEMS if n in al and (not a[2:] or n in a[2:])]; pick = [n + '_lo' for n in pick if n + '_lo' in al] if lo else pick; keep = {}
        for n in pick:
            o = al[n]; o.rotation_mode = 'XYZ'; V = np.array([v.co for v in o.data.vertices]); V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); G = Geo(n); G.bbox = lambda V=V: (V.min(0), V.max(0)); keep[n] = (o, G)
        for n, o in al.items(): o.hide_render = n not in keep
        sheet(keep, a[1], min(10, max(3, round(len(keep) ** .5 * 1.25))), 1600, ao=ao)
    elif a[0] == 'sheet': ao = '--ao' in a; a = [x for x in a if x != '--ao']; reset(); o = build(a[2:] or None, make_mats(atlas())); ao and bake(o, 24); sheet(o, a[1], min(8, max(3, len(o) // 3 if len(o) < 24 else 8)), 1600, ao=ao)
