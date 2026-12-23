"""CLOUD GARDEN: the painted pictures and the models of everything that grows. All made here, nothing downloaded.

  python art/sky/nature.py paint [name ...]   web/sky/assets/nature/*.webp   (grass stone rock cliff leaves)
  python art/sky/nature.py models             web/sky/assets/nature.pack     (needs bpy; reads the height of the cliff again)
  python art/sky/nature.py all

Models are in metres, y up, their foot at the origin. COLOR_0 is light and dark (baked by hand here), _CARD says how far a corner
of a leaf card lies from the middle of the card (nature.js turns the cards to the camera), _SWAY how loose something hangs.
"""
import gzip, json, math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../web/sky/assets'); PIC = os.path.join(OUT, 'nature')
F = np.float32

# ---------------------------------------------------------------- small tools
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], F)
def ss(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, sx, sy=None):
    """Gaussian blur that wraps round, so a tile stays a tile."""
    n, m = a.shape[:2]; sy = sx if sy is None else sy; f = np.exp(-2 * np.pi ** 2 * ((sy * np.fft.fftfreq(n)[:, None]) ** 2 + (sx * np.fft.fftfreq(m)[None]) ** 2)); f = f[..., None] if a.ndim == 3 else f
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * f, axes=(0, 1))).astype(F)
def noise(h, w, seed, lo, hi, beta=1.4, ax=1., ay=1.):
    """Tiling cloudy noise 0..1; ax, ay > 1 draws it out in that direction."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(h)[:, None] * h * ay, np.fft.fftfreq(w)[None] * w * ax); k = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** beta, 0)
    a = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((h, w))) * k)); a = (a - a.mean()) / a.std(); return np.clip(a * .22 + .5, 0, 1).astype(F)
def ramp(t, *stops):
    """Colours along 0..1."""
    x = [s[0] for s in stops]; c = np.stack([rgb(s[1]) for s in stops]); return np.stack([np.interp(t, x, c[:, i]) for i in range(3)], -1).astype(F)
def save(a, name, q=84, **k): os.makedirs(PIC, exist_ok=True); p = os.path.join(PIC, name); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6, **k); print(name, a.shape, os.path.getsize(p) // 1000, 'kB')
def cells(h, w, pts, sx=1., sy=1., warp=None):
    """Nearest and second nearest point (wrapping): distance 1, distance 2, which one. pts in 0..1; sx, sy stretch the cells."""
    Y, X = np.mgrid[0:h, 0:w].astype(F); X = X / w; Y = Y / h
    if warp is not None: X = X + warp[0]; Y = Y + warp[1]
    d1 = np.full((h, w), 9., F); d2 = d1.copy(); who = np.zeros((h, w), np.int32)
    for i, (px, py) in enumerate(pts):
        dx = X - px; dx -= np.round(dx); dy = Y - py; dy -= np.round(dy); d = np.hypot(dx * sx, dy * sy); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); who = np.where(n, i, who); d1 = np.where(n, d, d1)
    return d1, d2, who
def spread(n, seed, asp=1.):
    """Points that keep away from each other, on a tile."""
    r = np.random.default_rng(seed); out = [r.random(2)]
    while len(out) < n:
        c = r.random((12, 2)); d = c[:, None] - np.array(out)[None]; d -= np.round(d); d[..., 0] *= asp; out.append(c[np.argmax(np.min(np.hypot(d[..., 0], d[..., 1]), 1))])
    return np.array(out, F)

# ---------------------------------------------------------------- the ground
def strokes(n, count, seed, ln, wd, tones, bend=.5, up=None):
    """Brush strokes that taper, laid over each other on a tile, dark ones first. Gives a grey picture."""
    r = np.random.default_rng(seed); S = 2; im = Image.new('L', (n * S, n * S), int(tones[0] * 255)); d = ImageDraw.Draw(im); N = n * S
    order = np.sort(r.random(count)); flow = noise(n, n, seed + 1, 1, 4)
    for o in order:
        x, y = r.random(2) * N; a = (up if up is not None else 0) + (flow[int(y / S) % n, int(x / S) % n] - .5) * 6.3 + r.normal() * bend; l = ln * N * (.6 + .8 * r.random()); w = wd * N * (.6 + .8 * r.random()); k = r.normal() * .5; tone = tones[0] + (tones[1] - tones[0]) * np.clip(o * .85 + r.normal() * .12, 0, 1); L, Rr = [], []
        for t in np.linspace(0, 1, 6): b = a + k * t; px, py = x + math.cos(b) * l * t, y + math.sin(b) * l * t; h = w * math.sin(math.pi * min(1, .25 + .75 * t)) * .5; L.append((px - math.sin(b) * h, py + math.cos(b) * h)); Rr.append((px + math.sin(b) * h, py - math.cos(b) * h))
        q = L + Rr[::-1]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if all(p[0] + ox < 0 for p in q) or all(p[0] + ox > N for p in q) or all(p[1] + oy < 0 for p in q) or all(p[1] + oy > N for p in q): continue
                d.polygon([(p[0] + ox, p[1] + oy) for p in q], fill=int(np.clip(tone, 0, 1) * 255))
    return np.asarray(im.resize((n, n), Image.LANCZOS), F) / 255
def grass():
    """green: the meadow in brush strokes; red: bare earth with small stones. nature.js gives the colours."""
    n = 512; g = strokes(n, 5200, 3, .050, .0085, (.26, .78)); g = g * .8 + .2 * noise(n, n, 5, 2, 9); g = np.clip((g - g.mean()) * 1.05 + .5, 0, 1)
    e = strokes(n, 1500, 8, .045, .022, (.36, .62), 1.5) * .7 + .3 * noise(n, n, 9, 3, 30); p = spread(90, 4); d1, d2, who = cells(n, n, p, 1, 1.25, (noise(n, n, 11, 4, 20) * .03, noise(n, n, 12, 4, 20) * .03)); r = np.random.default_rng(2).random(90) * .017 + .004; s = r[who] - d1; m = ss(0, .003, s); e = e * (1 - .25 * ss(-.008, .002, s)) * (1 - m) + m * (.70 + .22 * ss(0, .010, s) + .1 * noise(n, n, 13, 8, 40))
    e = np.clip((e - e.mean()) + .5, 0, 1); save(np.stack([e, g, g * .5 + e * .5], -1), 'grass.webp', 82)
def cracks(h, w, seed, n, length, up=1.57, wander=.5, wide=1.6):
    """A few broken lines that thin out, on a tile."""
    r = np.random.default_rng(seed); im = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random() * w * 2, r.random() * h * 2; a = up + r.normal() * .35 + (3.1416 if r.random() < .5 else 0); L = length * r.uniform(.4, 1.3) * w * 2; k = r.integers(5, 10); lw = wide * 2 * r.uniform(.6, 1.3)
        for i in range(k):
            b = a + r.normal() * wander; u, v = x + math.cos(b) * L / k, y + math.sin(b) * L / k; [d.line([(x + ox, y + oy), (u + ox, v + oy)], fill=int(255 * (1 - .75 * i / k)), width=max(1, int(lw * (1 - .7 * i / k)))) for ox in (-w * 2, 0, w * 2) for oy in (-h * 2, 0, h * 2)]
            if r.random() < .25: c = b + r.choice((-1, 1)) * r.uniform(.6, 1.2); d.line([(x, y), (x + math.cos(c) * L * .16, y + math.sin(c) * L * .16)], fill=150, width=1)
            x, y = u, v
    return np.asarray(im.resize((w, h), Image.LANCZOS), F) / 255
def stone():
    """The top of a flagstone: pale and worn, broad strokes, a hair crack here and there."""
    n = 512; v = noise(n, n, 21, 2, 6) * .42 + strokes(n, 520, 22, .20, .050, (.42, .62), .22, up=.5) * .40 + strokes(n, 700, 27, .07, .014, (.40, .66), .3, up=.5) * .18; crack = cracks(n, n, 24, 7, .16, .6, .55, 1.3)
    v = (v - v.mean()) * 1.25 + .56; c = ramp(np.clip(v, 0, 1), (.2, '#A2968A'), (.45, '#C9BDA6'), (.62, '#DED3BA'), (.85, '#F4ECD6')); lo = blur(crack, 2.5); c = c * (1 - .42 * crack[..., None]) * (1 - .22 * lo[..., None]); c += (np.roll(crack, (2, 2), (0, 1)) * .06)[..., None]
    moss = ss(.62, .76, noise(n, n, 29, 2, 10)) * .28; c = c * (1 - moss[..., None]) + rgb('#A9AE74') * moss[..., None] * (.8 + .4 * np.clip(v, 0, 1)[..., None]); save(c, 'stone.webp', 82)

# ---------------------------------------------------------------- rock
def facets(h, w, n, seed, asp, sx, sy, soft=.02):
    """Broken planes: every cell is a tilted flat face. Gives height, tone of the cell, distance to its border and its turn."""
    r = np.random.default_rng(seed); p = spread(n, seed, asp); W = (noise(h, w, seed + 1, 2, 12) - .5) * soft * 3, (noise(h, w, seed + 2, 2, 12) - .5) * soft * 3
    d1, d2, who = cells(h, w, p, sx, sy, W); Y, X = np.mgrid[0:h, 0:w].astype(F); X /= w; Y /= h; dx = X - p[who, 0]; dx -= np.round(dx); dy = Y - p[who, 1]; dy -= np.round(dy); t = r.normal(size=(n, 2)) * .5
    return t[who, 0] * dx + t[who, 1] * dy + r.random(n)[who] * .05, r.random(n).astype(F)[who], (d2 - d1).astype(F), who
def lay(tone, warm, dark='#6A6266', mid='#857D76', light='#C3B498', top='#E9DCBE', cool='#979B9C'):   # warm sandstone and cool grey, mixed by warm
    c = ramp(tone, (0, '#4A4650'), (.22, dark), (.50, mid), (.74, light), (1, top)); g = ramp(tone, (0, '#454A58'), (.22, '#666D78'), (.50, cool), (.74, '#C4C8BF'), (1, '#ECEBDD')); return c * warm[..., None] + g * (1 - warm[..., None])
def drybrush(h, w, seed, up=1.35, many=900):
    """Broad strokes of a flat brush, mostly one way, with the hairs of the brush in them."""
    n = max(h, w); a = strokes(n, many, seed, .16, .034, (.25, .75), .30, up=up); b = strokes(n, many * 2, seed + 9, .075, .010, (.25, .75), .35, up=up); v = a * .62 + b * .38; v = np.asarray(Image.fromarray((v * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), F) / 255; return np.clip((v - v.mean()) * 1.5 + .5, 0, 1)
def rock():
    """For loose stones: laid on from three sides, so without a direction of its own. Broad flat dabs, no pattern of stones."""
    n = 512; h, tone, e, who = facets(n, n, 40, 41, 1, 1, 1, .05); b = drybrush(n, n, 43, .7, 700) * .6 + drybrush(n, n, 53, 2.2, 700) * .4; crack = cracks(n, n, 48, 9, .20, .8, .5, 1.6); rim = blur(ss(0, .012, e), 1.2)
    v = .56 + (tone - .5) * .20 * rim + (b - .5) * .40 + (noise(n, n, 45, 1, 5) - .5) * .26; v = v - crack * .30 + np.roll(crack, (3, 2), (0, 1)) * .10; q = np.round(v * 8) / 8; v = v * .6 + q * .4; v = v - v.mean() + .63
    c = lay(np.clip(v, 0, 1), ss(.15, .55, noise(n, n, 46, 1, 4) * .8 + tone * .2), '#7A6C66', '#A2947F', '#D3C4A4', '#F2E7CC', '#ABA89F'); save(c, 'rock.webp', 82)

CW, CH, CX, CY = 1024, 768, 12.0, 9.0          # the cliff: pixels and metres
def cliff_height():
    """The front of a cliff as height in metres, 12 m wide (it goes round) and 9 m high: big blocks with flat faces and slanted sides, straighter near the top."""
    r = np.random.default_rng(77); Y, X = np.mgrid[0:CH, 0:CW].astype(F); X = X / CW * CX; Y = Y / CH * CY; wob = (noise(CH, CW, 71, 1, 7) - .5) * .34; X2, Y2 = X + wob, Y + (noise(CH, CW, 72, 1, 7) - .5) * .30; D = np.full((CH, CW), -9., F); T = np.zeros((CH, CW), F); U = T.copy(); k = 0
    def block(cx, cy, hx, hy, h, tx, ty, a, steep):
        nonlocal D, T, U, k; dx = X2 - cx; dx -= CX * np.round(dx / CX); dy = Y2 - cy; u, v = dx * math.cos(a) + dy * math.sin(a), dy * math.cos(a) - dx * math.sin(a); out = np.maximum(np.maximum(np.abs(u) - hx, np.abs(v) - hy), 0) + .35 * np.maximum(np.minimum(np.abs(u) - hx, np.abs(v) - hy), 0); f = h + tx * u + ty * v - steep * out; m = f > D; D = np.where(m, f, D); T = np.where(m, k, T); U = np.where(m, a * 3 + tx, U); k += 1
    x = 0.
    while x < CX - .8:                          # columns, cut into blocks of uneven height
        w = min(r.uniform(1.5, 2.9), CX - x); y = r.uniform(-1.5, 0.)
        while y < CY + .5: hh = r.uniform(1.5, 3.8); amp = .20 + .42 * ss(2.4, 5.5, y + hh / 2); block(x + w / 2 + r.normal() * .1, y + hh / 2, w / 2 - .10, hh / 2 - .08, r.uniform(-.8, .8) * amp, r.normal() * .13, r.normal() * .10 + .04, r.normal() * .07, 1.15); y += hh
        x += w
    for _ in range(26): y = r.uniform(.4, CY); s = r.uniform(.25, .62); amp = .16 + .34 * ss(2.4, 5.5, y); block(r.uniform(0, CX), y, s * r.uniform(.7, 1.3), s * r.uniform(.7, 1.5), r.uniform(.2, .9) * amp, r.normal() * .2, r.normal() * .2, r.normal() * .4, 1.3)
    D = np.maximum(D, -.75 - .2 * ss(3, 6, Y)); return D, T.astype(int), U
def cliff():
    D, T, U = cliff_height(); h, w = CH, CW; px = CX / CW; r = np.random.default_rng(3); chip = facets(h, w, 420, 61, .75, 1.33, 1, .010); d = D + chip[0] * .12
    b = drybrush(h, w, 63, 1.45, 1000); gx = (np.roll(d, -1, 1) - np.roll(d, 1, 1)) / (2 * px); gy = np.gradient(d, px, axis=0); l = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); L = np.array([-.42, .62, .66]); lit = (-gx * L[0] + gy * -L[1] * -1 * 1 + L[2]) * l if False else (gx * .42 * 1 + gy * .62 + .66) * l
    # gy > 0: the face comes forward on the way down, so it looks up into the light
    cav = blur(D, 26) - D; edge = D - blur(D, 5); fine = D - blur(D, 2.2); tone = r.random(T.max() + 1)[T]; warm = r.random(T.max() + 1)[T]; strat = noise(h, w, 66, 2, 40, .9, ax=6, ay=.6)
    v = .30 + .34 * np.clip(lit, 0, 1) + (tone - .5) * .16 + (b - .5) * .26 + (strat - .5) * .10 - np.clip(cav, 0, .5) * .62 + (chip[1] - .5) * .05
    ridge = ss(.010, .034, fine) * ss(.36, .60, b); v += ridge * .24; v -= ss(.008, .040, -fine) * .30; crack = cracks(h, w, 67, 26, .11, 1.45, .45, 2.0); v += np.roll(crack, (2, 3), (0, 1)) * .10 - crack * .30
    q = np.round(v * 9) / 9; v = np.clip(v * .6 + q * .4, 0, 1); v = v - v.mean() + .50; c = lay(np.clip(v, 0, 1), ss(.15, .75, warm * .75 + noise(h, w, 68, 1, 4) * .35), mid='#8A7C6C', light='#C9B391', top='#F0DFBB')
    Y = np.mgrid[0:h, 0:w][0] / h * CY; up = ss(.10, .60, gy); moss = np.clip(up * ss(.40, .58, noise(h, w, 69, 2, 14)) + (1 - ss(.1, 1.6, Y + (b - .5) * 1.8 + (noise(h, w, 70, 2, 12) - .5) * 2.2)) * .75, 0, 1) * ss(.30, .52, b + .1); m = ramp(np.clip(v + .06, 0, 1), (.2, '#3C5B33'), (.5, '#6C8E3B'), (.8, '#A9BE57')); c = c * (1 - moss[..., None] * .85) + m * moss[..., None] * .85; save(c, 'cliff.webp', 80)

# ---------------------------------------------------------------- leaves: one picture of 1024 with 16 squares of 256
S = 4                                            # drawn four times as large
def shape(kind):
    """Outline of one leaf, its stalk at (0, 0), its tip at (1, 0)."""
    if kind == 'round': t = np.linspace(0, math.pi, 9); a = [(.5 - .5 * math.cos(q), .30 * math.sin(q) ** .8 * (1.1 - .25 * (.5 - .5 * math.cos(q)))) for q in t]; return a + [(x, -y) for x, y in a[-2:0:-1]]
    if kind == 'ginkgo': p = [(0, 0), (.30, .06)]; e = [(math.cos(q) * r + .10, math.sin(q) * r) for q, r in zip(np.linspace(1.12, .10, 6), (.72, .84, .92, .96, .95, .88))]; return p + e + [(.70, .0)] + [(x, -y) for x, y in e[::-1]] + [(.30, -.06)]
    if kind == 'maple': o = []; [o.extend([(math.cos(q) * r + .30, math.sin(q) * r), (math.cos(q - .30) * r * .46 + .30, math.sin(q - .30) * r * .46)]) for q, r in ((2.05, .48), (1.10, .66), (.0 + .52, .52), (0, .72), (-.52, .52), (-1.10, .66), (-2.05, .48))]; return [(0, .02)] + o + [(0, -.02)]
    if kind == 'long': t = np.linspace(0, 1, 7); a = [(q, .085 * math.sin(math.pi * q ** .7)) for q in t]; return a + [(x, -y) for x, y in a[-2:0:-1]]
    if kind == 'petal': return [(0, .03), (.35, .22), (.75, .27), (1, .10), (.94, 0), (1, -.10), (.75, -.27), (.35, -.22), (0, -.03)]
def leaf(d, kind, x, y, size, a, lo, hi, flat=1., fold=.10, vein=True):
    """One painted leaf: two halves in slightly different tones. flat < 1: seen from the side."""
    ca, sa = math.cos(a), math.sin(a); P = [(px * size, py * size * flat) for px, py in shape(kind)]; Q = [(x + u * ca - v * sa, y + u * sa + v * ca) for u, v in P]; c = lambda k: tuple(int(255 * q) for q in np.clip(k, 0, 1)) + (255,)
    d.polygon(Q, fill=c(lo)); h = len(Q) // 2 + 1; d.polygon(Q[:h], fill=c(hi)); 
    if vein: d.line([Q[0], (x + size * .86 * ca, y + size * .86 * sa)], fill=c(lo * .82), width=max(1, int(size * .022)))
def clump(kind, seed, tones, n, size, fill=.80, flat=.0, grow=None, droop=0., n2=0):
    """A clump of leaves: dark ones behind and below, light ones in front and at the top, loose tips round the outline."""
    r = np.random.default_rng(seed); N = 256 * S; im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [rgb(t) for t in tones]; M = N / 2; items = []
    for i in range(n):
        q = i / n; rad = math.sqrt(r.random()) * fill * (1 - .22 * q); th = r.random() * 6.283; x, y = math.cos(th) * rad, math.sin(th) * rad * .92; z = q + r.normal() * .10; items.append((z, x, y))
    for z, x, y in sorted(items):
        a = math.atan2(y - .15, x) + r.normal() * .55 + droop * (.6 - (math.atan2(y, x) == 0)); light = np.clip(.18 + .58 * z - y * .42 + r.normal() * .10, 0, 1) * (len(C) - 1.001); k = int(light); c = C[k] * (1 - light + k) + C[k + 1] * (light - k); s = size * M * (.78 + .44 * r.random()); leaf(d, kind, M + x * M - math.cos(a) * s * .4, M + y * M - math.sin(a) * s * .4, s, a, c * (.90 + .04 * r.random()), c * (1.06 + .06 * r.random()), r.uniform(.55, 1.05))
    return im
def cell(at, im, i, j): at.paste(im.resize((256, 256), Image.LANCZOS).convert('RGBA'), (i * 256, j * 256))
def blades(w, h, n, seed, tones, down, long=(.5, 1.), wide=.03, curl=.25, bunch=None):
    """A row (down: hanging) or a bunch of grass blades."""
    r = np.random.default_rng(seed); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [rgb(t) for t in tones]
    for i in range(n):
        q = i / n; x = r.random() if bunch is None else .5 + r.normal() * bunch; l = r.uniform(*long) * (1 - .25 * q if down else 1) * h * .97; k = r.normal() * curl if bunch is None else (x - .5) * 2.4 + r.normal() * .22; a = np.clip(q + r.normal() * .1, 0, 1) * (len(C) - 1.001); c = C[int(a)] * (1 - a % 1) + C[int(a) + 1] * (a % 1); L, Rr = [], []; ww = wide * w * r.uniform(.7, 1.3)
        for t in np.linspace(0, 1, 9): px = x * w + k * t * t * h * .42; py = t * l if down else h - t * l; b = ww * (1 - t ** 1.7) * .5 * (1 if down else min(1, .55 + t)); L.append((px - b, py)); Rr.append((px + b, py))
        for ox in ((-w, 0, w) if bunch is None and down else (0,)): d.polygon([(p + ox, y) for p, y in L + Rr[::-1]], fill=tuple(int(255 * v) for v in np.clip(c * .93, 0, 1)) + (255,)); d.polygon([(p + ox, y) for p, y in L + [((a_[0] + b_[0]) / 2, a_[1]) for a_, b_ in zip(L, Rr)][::-1]], fill=tuple(int(255 * v) for v in np.clip(c * 1.08, 0, 1)) + (255,))
    return im
GREEN = ('#2B5F3C', '#3F8440', '#69AE43', '#9ED14F', '#C6E46A'); GOLD = ('#B06A18', '#DE8F1C', '#F6B52C', '#FFD24C', '#FFEA8C'); RED = ('#7E2526', '#B9382A', '#E0572E', '#F98645', '#FFB571'); BUSH = ('#24553A', '#35763C', '#569C40', '#86C04A', '#B2DA62'); TURF = ('#3E7A34', '#5E9A36', '#8ABB3E', '#B4D04C')
def leaves():
    at = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); N = 256 * S
    for i in range(2): cell(at, clump('round', 100 + i, GREEN, 135, .30), i, 0); cell(at, clump('ginkgo', 110 + i, GOLD, 92, .34), 2 + i, 0); cell(at, clump('maple', 120 + i, RED, 95, .36), i, 1)
    # bamboo: a spray of long leaves that hang from thin twigs
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(6); C = [rgb(t) for t in ('#2F7A3C', '#4D9D41', '#7CC04C', '#B0DB63')]
    for z in np.sort(r.random(46)): f = r.integers(0, 7); a0 = -2.75 + f * .42; t = r.uniform(.12, .62); x = N * (.5 + math.cos(a0) * t * .62); y = N * (.55 + math.sin(a0) * t * .62); a = (.35 if math.cos(a0) > 0 else 2.79) + r.normal() * .42 + (.25 if math.cos(a0) > 0 else -.25); k = z * 2.99; c = C[int(k)] * (1 - k % 1) + C[int(k) + 1] * (k % 1); leaf(d, 'long', x, y, N * r.uniform(.26, .42), a, c * .92, c * 1.08, r.uniform(.8, 1.3))
    cell(at, im, 2, 1); cell(at, clump('round', 131, BUSH, 210, .21, .84), 3, 1)
    for i in range(2): cell(at, blades(N, N, 70, 140 + i, TURF, True, (.35, 1.), .055, .22), i, 2)
    # a creeper: leaves along hanging stalks
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [rgb(t) for t in GREEN]
    for x0, l in ((.28, .80), (.52, .98), (.76, .68)):
        pts = [(N * (x0 + .05 * math.sin(t * 7 + x0 * 9)), N * t * l) for t in np.linspace(0, 1, 18)]; d.line(pts, fill=(70, 92, 48, 255), width=int(N * .008))
        for j, (x, y) in enumerate(pts): [leaf(d, 'round', x, y, N * r.uniform(.10, .15) * (1.15 - .5 * j / 18), (1.57 + s * r.uniform(.5, 1.2)), C[1 + (j + q) % 2] * .95, C[2 + (j + q) % 2] * 1.0, r.uniform(.9, 1.3)) for q, s in enumerate((-1, 1, 0))]
    cell(at, im, 2, 2)
    # single things for the wind: ginkgo leaf, petal, green leaf, maple leaf (each 128)
    for i, (k, lo, hi) in enumerate((('ginkgo', '#EFA324', '#FFD052'), ('petal', '#F7A9BC', '#FFD9E0'), ('round', '#7DB843', '#B4DB5C'), ('maple', '#D8502C', '#F5813E'))): q = Image.new('RGBA', (128 * S, 128 * S), (0, 0, 0, 0)); leaf(ImageDraw.Draw(q), k, 14 * S, 64 * S, 96 * S, 0, rgb(lo), rgb(hi), 1.0 if k == 'ginkgo' else 1.2); at.paste(q.resize((128, 128), Image.LANCZOS), (768 + 128 * (i % 2), 512 + 128 * (i // 2)))
    # bark: drawn from the foot up, turned and torn
    n = 256; Y, X = np.mgrid[0:n, 0:n] / n; w = (noise(n, n, 150, 1, 5) - .5) * .16; g = noise(n, n, 151, 3, 60, .7, ax=1, ay=6); g = np.take_along_axis(g, ((X + w) * n).astype(int) % n, 1); v = .5 + (g - .5) * .85 + (noise(n, n, 152, 2, 8) - .5) * .4; q = np.round(v * 6) / 6; v = np.clip(v * .5 + q * .5, 0, 1); c = ramp(v, (0, '#4A332E'), (.3, '#62463A'), (.55, '#80604A'), (.8, '#A07C5E'), (1, '#C4A27C')); at.paste(Image.fromarray((c * 255).astype(np.uint8)).convert('RGBA'), (0, 768))
    # lotus pad from above; reeds; fern
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); M = N / 2; R = lambda t: M * (.90 + .045 * math.sin(t * 9) + .02 * math.sin(t * 17)); pt = [(M + math.cos(t) * R(t), M + math.sin(t) * R(t)) for t in np.linspace(.12, 6.16, 90)] + [(M, M)]; d.polygon(pt, fill=(104, 176, 74, 255))
    for i in range(17): t0 = .12 + i * 6.04 / 17; t1 = t0 + 6.04 / 17; tm = (t0 + t1) / 2; d.polygon([(M, M), (M + math.cos(t0) * R(t0) * .97, M + math.sin(t0) * R(t0) * .97), (M + math.cos(tm) * R(tm) * .97, M + math.sin(tm) * R(tm) * .97)], fill=(128, 200, 84, 255)); d.line([(M, M), (M + math.cos(t0) * R(t0) * .95, M + math.sin(t0) * R(t0) * .95)], fill=(176, 224, 116, 255), width=S * 2)
    d.line(pt[:-1], fill=(70, 140, 62, 255), width=S * 4); d.ellipse([M - 16 * S / 2, M - 16 * S / 2, M + 16 * S / 2, M + 16 * S / 2], fill=(196, 232, 140, 255)); cell(at, im.filter(ImageFilter.GaussianBlur(1.5)), 1, 3)
    cell(at, blades(N, N, 26, 160, ('#3D7A3C', '#64A045', '#9CC552', '#CFE07A'), False, (.55, 1.), .040, .3, .10), 2, 3)
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C = [rgb(t) for t in BUSH]
    for z, a0 in sorted((r.random(), a) for a in np.linspace(-2.95, -.19, 9)):
        l = N * r.uniform(.44, .56); x, y = N / 2, N * .96
        for j in range(15): t = j / 14; a = a0 + (1 if math.cos(a0) > 0 else -1) * t * .55; x += math.cos(a) * l / 15; y += math.sin(a) * l / 15; k = z * 1.9 + 1; c = C[int(k)] * (1 - k % 1) + C[int(k) + 1] * (k % 1); [leaf(d, 'long', x, y, N * .135 * math.sin(math.pi * (.18 + .8 * t)), a + s * 1.0, c * .92, c * 1.06, 1.9, vein=False) for s in (-1, 1)]
    cell(at, im, 3, 3)
    Y, X = np.mgrid[0:56, 0:256].astype(F); v = 1 - np.abs(Y / 56 - .40) * 1.5 + (noise(56, 256, 170, 2, 30, .8, ax=6, ay=1) - .5) * .25; v = v - .45 * np.exp(-((X - 6) / 5) ** 2) + .25 * np.exp(-((X - 16) / 5) ** 2); at.paste(Image.fromarray((ramp(np.clip(v, 0, 1), (.1, '#2F6B38'), (.5, '#5FA043'), (.85, '#A3CB58'), (1, '#CDE487')) * 255).astype(np.uint8)).convert('RGBA'), (768, 768))
    at.paste((255, 255, 255, 255), (768, 832, 800, 864)); q = Image.new('RGBA', (64 * S, 64 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(q)
    for i in range(5): a = i * 1.2566 - 1.57; leaf(d, 'petal', 32 * S + math.cos(a) * 3 * S, 32 * S + math.sin(a) * 3 * S, 28 * S, a, rgb('#F391AE'), rgb('#FFC4D3'), 1.35, vein=False)
    d.ellipse([27 * S, 27 * S, 37 * S, 37 * S], fill=(255, 226, 120, 255)); at.paste(q.resize((64, 64), Image.LANCZOS), (832, 832))
    a = np.asarray(at, F) / 255; p = os.path.join(PIC, 'leaves.webp'); os.makedirs(PIC, exist_ok=True)
    # what is clear gets the colour of what is near it, so an edge never turns dark
    c, k = a[..., :3], a[..., 3:]; f = c * k; w = k.copy(); g, u = f, w
    for s in (1.5, 4, 10, 24): g = g + blur(f, s) * 1e-3 ** (s > 99); u = u + blur(w, s)
    fill = g / np.maximum(u, 1e-4); c = c * (k > .02) + fill * (k <= .02); Image.fromarray((np.clip(np.concatenate([c, k], -1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(p, quality=86, method=6, exact=True, alpha_quality=88); print('leaves.webp', os.path.getsize(p) // 1000, 'kB')

# ---------------------------------------------------------------- models: a small mesh to put together by hand
class Mesh:
    def __init__(m): m.p, m.n, m.t, m.c, m.k, m.w, m.i = [], [], [], [], [], [], []
    def v(m, p, n, t=(0, 0), c=(1, 1, 1), k=(0, 0), w=0.): m.p.append(p); m.n.append(n); m.t.append(t); m.c.append(c); m.k.append(k); m.w.append(w); return len(m.p) - 1
    def add(m, o, at=(0, 0, 0), s=1., yaw=0., tone=1.):
        b, c, d = len(m.p), math.cos(yaw), math.sin(yaw); R = lambda q: (q[0] * c + q[2] * d, q[1], q[2] * c - q[0] * d)
        for j in range(len(o.p)): q = R(o.p[j]); m.v((q[0] * s + at[0], q[1] * s + at[1], q[2] * s + at[2]), R(o.n[j]), o.t[j], tuple(x * tone for x in o.c[j]), (o.k[j][0] * s, o.k[j][1] * s), o.w[j])
        m.i += [q + b for q in o.i]; return m
unit = lambda a: np.asarray(a, float) / max(1e-9, float(np.linalg.norm(a)))
def uv(i, j, x, y, n=4): return ((i + .006 + .988 * x) / n, 1 - (j + .006 + .988 * y) / n)        # square (i, j) of leaves.webp, x and y 0..1 from its upper left corner
def fold(t): t = t % 2; return t if t < 1 else 2 - t
def tube(m, pts, rad, sides, tint, sway, turn=0., close=True, span=1., grain=1.0, cell_=None):
    """A bent round bar. The bark goes up and down its square and up again, so there is no seam."""
    pts = [np.asarray(p, float) for p in pts]; b = len(m.p); up = np.array([.13, 0, 1.]); L = 0.
    for r, p in enumerate(pts):
        d = unit(pts[min(r + 1, len(pts) - 1)] - pts[max(r - 1, 0)]); x = unit(np.cross(d, up)); y = np.cross(d, x); L += float(np.linalg.norm(p - pts[r - 1])) if r else 0
        for k in range(sides + 1):
            a = turn + k / sides * 6.28318; n = x * math.cos(a) + y * math.sin(a); q = p + n * rad[r]; t = uv(0, 3, fold(k / sides * 2 * span), fold(L * grain)) if cell_ is None else cell_(k / sides, L); m.v(tuple(q), tuple(n), t, tint(q, n), (0, 0), sway(q))
    for r in range(len(pts) - 1):
        for k in range(sides): a = b + r * (sides + 1) + k; c = a + sides + 1; m.i += [a, a + 1, c, a + 1, c + 1, c]
    return m
def curve(P, n):
    """A soft line through points."""
    P = [np.asarray(p, float) for p in P]; Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for j in range(n):
        t = j / (n - 1) * (len(P) - 1); i = min(int(t), len(P) - 2); t -= i; a, b, c, d = Q[i:i + 4]; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def ico(sub):
    g = (1 + 5 ** .5) / 2; V = [unit(v) for v in ((-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1))]; T = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(sub):
        N, mid = [], {}
        def half(a, b):
            k = (min(a, b), max(a, b)); 
            if k not in mid: V.append(unit(V[a] + V[b])); mid[k] = len(V) - 1
            return mid[k]
        for a, b, c in T: x, y, z = half(a, b), half(b, c), half(c, a); N += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        T = N
    return V, T
def card(m, p, n, cell_, w, h, a, c, sway, y0=0.):
    """A leaf card: all four corners sit in the middle; _CARD tells where they go when it faces the camera."""
    ca, sa = math.cos(a), math.sin(a); b = len(m.p)
    for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): X, Y = x * w, y * h + y0; m.v(tuple(p), tuple(n), uv(*cell_, (x + 1) / 2, (1 - y) / 2), c, (X * ca - Y * sa, X * sa + Y * ca), sway)
    m.i += [b, b + 1, b + 2, b, b + 2, b + 3]
CALM = {(0, 0): (.285, .655), (1, 0): (.70, .73), (2, 0): (.525, .332), (3, 0): (.637, .457), (0, 1): (.34, .285), (1, 1): (.405, .613), (3, 1): (.395, .54)}  # a spot of one colour in every leaf picture: the ball inside takes only its colour there, never a stretched leaf
def crown(m, blobs, cells_, seed, many, size, tone, top, core=1, spin=.6, inner=.45, dark=.40):
    """Balls of leaves. Every card is lit as a piece of its ball and of the whole crown, so it shades like one soft volume."""
    r = np.random.default_rng(seed); C = np.mean([b[0] for b in blobs], 0); lo = min(b[0][1] - b[1][1] for b in blobs); hi = max(b[0][1] + b[1][1] for b in blobs); V, T = ico(core)
    for (c, e) in blobs:
        c, e = np.asarray(c, float), np.asarray(e, float); b = len(m.p); cell_ = cells_[0]
        for v in V: q = c + v * e * (.60 if core else .70); t = (CALM[cell_][0] + v[0] * .012, CALM[cell_][1] - v[1] * .012); k = dark + .20 * v[1]; m.v(tuple(q), tuple(v), uv(*cell_, *t), (k * tone[0], k * tone[1], k * tone[2]), (0, 0), .3)
        for t in T: m.i += [b + q for q in t]
        n = max(4, int(many * (e[0] * e[1]) ** .8)); g = r.random() * 6; deep = max(3, int(n * .32)) if core else 0
        for i in range(deep):                           # a loose layer halfway in closes the gaps between the outer cards
            y = 1 - 2 * (i + .5) / deep; a = i * 2.39996 + g + 2.1; q = math.sqrt(max(0, 1 - y * y)); d = np.array([math.cos(a) * q, y * .9, math.sin(a) * q]); p = c + d * e * .66; k = .50 + .22 * (p[1] - lo) / (hi - lo) + .14 * d[1]; s = size * 1.25; card(m, p, unit(d), cells_[i % len(cells_)], s, s, r.normal() * spin, (k * tone[0], k * tone[1], k * tone[2]), .3)
        for i in range(n):                              # even over the ball, a few more on top than below
            y = 1 - 2 * (i + .5) / n; y = max(-.86, y * .96 + .06); a = i * 2.39996 + g; q = math.sqrt(max(0, 1 - y * y)); d = np.array([math.cos(a) * q, y, math.sin(a) * q]) + r.normal(size=3) * .10; p = c + d * e * r.uniform(.80, 1.0); out = unit((p - C) * np.array([1, 1.25, 1]))
            nn = unit(unit(d) * .62 + out * .55 + np.array([0, .10, 0])); h = (p[1] - lo) / (hi - lo); inside = max(0, 1 - np.linalg.norm((p - C) / (np.array([hi - lo, hi - lo, hi - lo]) * .6))); k = (.58 + .30 * h + .20 * d[1] - .22 * inside + r.normal() * .045); s = size * r.uniform(.82, 1.2); warm = .06 * (h - .5) + r.normal() * .025
            card(m, p, nn, cells_[r.integers(len(cells_))], s, s, r.normal() * spin, (max(.2, k) * tone[0] * (1 + warm), max(.2, k) * tone[1], max(.2, k) * tone[2] * (1 - warm)), .30 + .35 * h)
    return m
def bark(moss=.5, base=(1., 1., 1.)):
    def f(q, n): k = .50 + .42 * ss(0, .5, q[1]) - .28 * ss(1.4, 2.8, q[1]) + .10 * n[1]; g = moss * (1 - ss(.05, .65, q[1] + .3 * math.sin(q[0] * 9 + q[2] * 7))) ; return (k * base[0] * (1 - .42 * g), k * base[1] * (1 + .10 * g), k * base[2] * (1 - .45 * g))
    return f
bend = lambda q: .05 * (max(0, q[1]) / 3) ** 2
def tree(name, line, rad, blobs, cells_, seed, many, size, tone=(1, 1, 1), roots=6, base=(1, 1, 1), out={}):
    r = np.random.default_rng(seed); near, far = Mesh(), Mesh(); P = curve(line, 11); q = np.linspace(0, 1, 11); R = [rad * (1.42 - 1.42 * ss(0, .16, t) * .32 - .52 * t) for t in q]; tube(near, P, R, 8, bark(.6, base), bend); tube(far, P[::3] + [P[-1]], R[::3] + [R[-1]], 4, bark(.6, base), bend)
    for k in range(roots): a = k / roots * 6.283 + r.normal() * .25; l = rad * r.uniform(2.6, 4.2); d = np.array([math.cos(a), 0, math.sin(a)]); s = np.array([-d[2], 0, d[0]]) * r.normal() * .25; tube(near, curve([P[0] + np.array([0, rad * 1.5, 0]) + d * rad * .45, d * rad * 1.35 + [0, rad * .55, 0], d * l * .62 + s * l + [0, rad * .12, 0], d * l + s * l * 1.6 + [0, -.10, 0]], 5), [rad * .46, rad * .40, rad * .27, rad * .17, rad * .06], 5, bark(.8, base), lambda q: 0, span=.5)
    for i, (c, e) in enumerate(blobs):                  # a bough to every ball of leaves
        c = np.asarray(c, float); t = float(np.clip(.52 + .42 * (c[1] - line[-1][1] * .7) / line[-1][1] + r.normal() * .05, .50, .98)); s = P[int(round(t * 10))]; m1 = s * .55 + c * .45 + np.array([0, -.10 - .10 * abs(c[0]), 0]); tube(near, curve([s, m1, c + np.array([0, -.2 * e[1], 0])], 5), [rad * .42, rad * .36, rad * .27, rad * .19, rad * .10], 5, bark(0, base), lambda q: .10 + bend(q), span=.5)
        if i % 2 == 0: tube(far, [s, m1, c], [rad * .42, rad * .3, rad * .12], 3, bark(0, base), lambda q: .10 + bend(q), span=.5)
    crown(near, blobs, cells_, seed + 1, many, size, tone, 1); crown(far, blobs, cells_, seed + 1, many * .24, size * 1.75, tone, 1, core=0, dark=.52); out[name] = near; out[name + '_lo'] = far

def trees(out):
    B = lambda x, y, z, r, f=.78: ((x, y, z), (r, r * f, r))
    tree('tree_round', [(0, -.15, 0), (.10, .5, .03), (-.10, 1.1, 0), (.16, 1.75, .05), (.05, 2.6, 0)], .20, [B(.05, 3.55, 0, 1.15, .82), B(-1.15, 2.72, .25, .92), B(1.22, 2.80, .10, .95), B(.15, 2.75, 1.10, .92), B(-.10, 2.86, -1.12, .92), B(-.80, 3.25, -.65, .80), B(.85, 3.32, .70, .78), B(-.62, 2.30, 1.02, .55), B(1.55, 2.25, -.65, .58)], [(0, 0), (1, 0)], 11, 24, .50, out=out)
    tree('tree_gold', [(0, -.15, 0), (-.16, .55, .04), (-.34, 1.15, 0), (.10, 1.85, -.04), (.42, 2.6, .05), (.36, 3.3, 0)], .25, [B(.35, 4.15, 0, 1.05, .74), B(-.95, 3.35, .30, .95, .62), B(1.55, 3.45, -.15, .98, .62), B(.25, 3.15, 1.15, .88, .62), B(.45, 3.35, -1.25, .92, .62), B(-1.55, 2.55, -.35, .72, .60), B(2.05, 2.62, .60, .66, .60), B(-.65, 3.75, -.75, .70, .66), B(1.20, 2.20, 1.10, .50, .60)], [(2, 0), (3, 0)], 23, 22, .52, base=(.82, .80, .84), out=out)
    tree('tree_maple', [(0, -.15, 0), (.20, .45, 0), (.42, .95, .06), (.18, 1.55, .02), (-.24, 2.1, 0), (-.10, 2.75, 0)], .19, [B(-.10, 3.40, 0, 1.02, .60), B(-1.35, 2.62, .20, .98, .48), B(1.05, 2.75, .25, 1.00, .50), B(-.25, 2.55, 1.15, .92, .48), B(.10, 2.80, -1.15, .95, .50), B(1.75, 2.05, -.25, .72, .46), B(-1.75, 1.95, -.55, .62, .46), B(.70, 2.10, 1.35, .60, .46)], [(0, 1), (1, 1)], 37, 25, .50, base=(.92, .84, .86), out=out)
def bamboo(out):
    r = np.random.default_rng(5); near, far = Mesh(), Mesh(); stalk = lambda k, L: ((768 + 3 + 250 * fold(L * 1.9)) / 1024, 1 - (768 + 3 + 50 * fold(k * 2)) / 1024)
    for i in range(9):
        a = i * 2.4 + .4; d = .12 + .50 * math.sqrt(i / 9); x, z = math.cos(a) * d, math.sin(a) * d; H = r.uniform(3.9, 6.2) * (1 - .15 * d); lx, lz = math.cos(a) * (.10 + d * .9) + r.normal() * .15, math.sin(a) * (.10 + d * .9) + r.normal() * .15; P = [(x + lx * t ** 2.2, H * t - .1, z + lz * t ** 2.2) for t in np.linspace(0, 1, 7)]; R = [.052 * (1 - .62 * t) for t in np.linspace(0, 1, 7)]; tint = lambda q, n: tuple((.55 + .45 * ss(0, 1.2, q[1])) * v for v in (1, 1, 1)); sway = lambda q: .9 * (max(0, q[1]) / 6) ** 2
        tube(near, P, R, 5, tint, sway, cell_=stalk); (i % 2 == 0) and tube(far, P[::3], [R[0] * 1.5, R[3] * 1.5, R[6] * 1.5], 3, tint, sway, cell_=stalk)
        for j in range(9):
            t = r.uniform(.40, 1.0) if j else 1.0; b = r.random() * 6.283; q = np.array(P[0]) * (1 - t) + np.array(P[-1]) * t; q = np.array([x + lx * t ** 2.2, H * t - .1, z + lz * t ** 2.2]) + np.array([math.cos(b), .1, math.sin(b)]) * r.uniform(.12, .42) * (1.25 - .7 * t); n = unit([q[0] * .6, .75, q[2] * .6]); k = .62 + .42 * t + r.normal() * .06; s = r.uniform(.40, .60); card(near, q, n, (2, 1), s, s, r.normal() * .35, (k, k, k * .96), .9 * (q[1] / 6) ** 2 + .25)
            if j % 3 == 0: card(far, q, n, (2, 1), s * 1.7, s * 1.7, r.normal() * .3, (k * .95, k * .95, k * .9), .9 * (q[1] / 6) ** 2 + .2)
    out['bamboo'] = near; out['bamboo_lo'] = far
def bush(out):
    B = [((0, .48, 0), (.70, .52, .66)), ((.58, .34, .18), (.46, .36, .44)), ((-.52, .36, -.14), (.50, .40, .46)), ((.05, .30, .50), (.42, .32, .38))]; near, far = Mesh(), Mesh(); crown(near, B, [(3, 1)], 51, 46, .30, (1, 1, 1), 1); crown(far, B[:3], [(3, 1)], 51, 8, .56, (1, 1, 1), 1, core=0, dark=.5); r = np.random.default_rng(8)
    for i in range(9): a = r.random() * 6.283; y = r.uniform(.25, 1); p = np.array([math.cos(a) * .82 * math.sqrt(1 - y * y * .6), .15 + y * .86, math.sin(a) * .78 * math.sqrt(1 - y * y * .6)]); b = len(near.p); [near.v(tuple(p), tuple(unit(p)), ((834 + 60 * (x + 1) / 2) / 1024, 1 - (834 + 60 * (1 - h) / 2) / 1024), (1, 1, 1), (x * .085, h * .085), .4) for x, h in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; near.i += [b, b + 1, b + 2, b, b + 2, b + 3]
    out['bush'] = near; out['bush_lo'] = far
def upright(m, x, z, w, h, cell_, a, k, sway, flip=False):
    top = .44 if cell_ == (3, 3) else 0.          # the fern has only the lower part of its square
    c, s = math.cos(a) * w / 2, math.sin(a) * w / 2; b = len(m.p)
    for u, y in ((-1, 0), (1, 0), (1, 1), (-1, 1)): m.v((x + c * u, y * h - .04, z + s * u), (0, 1, 0), uv(*cell_, (1 - u if flip else 1 + u) / 2, 1 - y * (1 - top)), tuple((k * (.55 + .5 * y)) for _ in range(3)), (0, 0), y * sway)
    m.i += [b, b + 1, b + 2, b, b + 2, b + 3]
def reeds(out):
    r = np.random.default_rng(9); m, f = Mesh(), Mesh()
    for i in range(9): a = i * 2.4; d = .34 * math.sqrt(i / 9); upright(m, math.cos(a) * d, math.sin(a) * d, r.uniform(.6, .85), r.uniform(.75, 1.35), (2, 3), a * 1.3, r.uniform(.85, 1.1), .5, i % 2)
    for i in range(3): upright(f, 0, 0, 1.2, 1.15, (2, 3), i * 1.05, .95, .5)
    out['reeds'] = m; out['reeds_lo'] = f
def lotus(out):
    r = np.random.default_rng(12); m = Mesh(); W = ((784) / 1024, 1 - 848 / 1024)
    for x, z, s, a in ((0, 0, .46, .3), (.78, .22, .36, 2), (-.52, .62, .40, 4), (.20, -.72, .30, 5.2), (-.70, -.38, .26, 1.2)):
        b = len(m.p); y = .025 + r.random() * .015; m.v((x, y - .01, z), (0, 1, 0), uv(1, 3, .5, .5), (.86, .9, .86)); N = 12
        for k in range(N + 1): t = a + k / N * 6.283; w = .018 * math.sin(k * 2.1) + .022; ox, oz = math.cos(t), math.sin(t); m.v((x + ox * s, y + w, z + oz * s), tuple(unit([-ox * .25, 1, -oz * .25])), uv(1, 3, .5 + .47 * math.cos(t - a), .5 + .47 * math.sin(t - a)), (1.04, 1.04, 1.0))
        for k in range(N): m.i += [b, b + k + 2, b + k + 1]
    def bloom(x, y, z, s, open_):
        tube(m, [(x, -.1, z), (x + .02, y, z)], [.014, .012], 3, lambda q, n: (.40, .60, .24), lambda q: .1 * max(0, q[1]), cell_=lambda k, L: W)
        for ring, (n, l, el, wd) in enumerate(((8, 1., .42 + .5 * (1 - open_), .30), (7, .90, .80 + .4 * (1 - open_), .28), (5, .72, 1.16, .24))):
            for k in range(n):
                a = k / n * 6.283 + ring * .4; d = np.array([math.cos(a), 0, math.sin(a)]); q = np.array([-d[2], 0, d[0]]); u = d * math.cos(el) + np.array([0, math.sin(el), 0]); nn = unit(np.array([0, 1, 0]) * .8 + d * .5); b = len(m.p); o = np.array([x + .02, y, z])
                for (t, w_, c) in ((0, 0, (.98, .80, .62)), (.55, -wd, (1, .70, .80)), (.55, wd, (1, .76, .84)), (1, 0, (.98, .42, .62))): p = o + u * l * s * t + q * w_ * s + np.array([0, .16 * s * t * t, 0]); m.v(tuple(p), tuple(nn), W, c, (0, 0), .08)
                m.i += [b, b + 1, b + 3, b, b + 3, b + 2]
    bloom(.34, .42, .42, .20, 1); bloom(-.34, .30, -.05, .15, .3); out['lotus_small'] = m

# ---------------------------------------------------------------- stones, cut out of blocks (bpy)
def boulder(seed, hx, h, hz, cuts, bev=.05, lean=0., flat=.75):
    """A block, sliced by planes; its edges a little broken so they catch the light. Gives [(points, normals, colour)] per triangle."""
    import bpy, bmesh; from mathutils import Vector
    r = np.random.default_rng(seed); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for v in bm.verts: v.co = Vector((v.co.x * hx, v.co.y * hz, (v.co.z + 1) / 2 * h * 1.06 - .12))
    for i in range(cuts):
        a = i / cuts * 6.283 + r.normal() * .35; t = r.uniform(-.10, .62) if i % 3 else r.uniform(.5, 1.0); n = Vector((math.cos(a) * math.cos(t), math.sin(a) * math.cos(t), math.sin(t))); d = r.uniform(.66, .90) * (abs(n.x) * hx + abs(n.y) * hz) * (1 if n.z < .5 else .8) ; c = Vector((0, 0, h * (.50 if n.z < .5 else flat))); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c + n * d * (1 - .25 * max(0, n.z)), plane_no=n, clear_outer=True); e = [x for x in bm.edges if x.is_boundary]; e and bmesh.ops.holes_fill(bm, edges=e)
    n = Vector((r.normal() * .16, r.normal() * .16, 1)).normalized(); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector((0, 0, h * .97)), plane_no=n, clear_outer=True); e = [x for x in bm.edges if x.is_boundary]; e and bmesh.ops.holes_fill(bm, edges=e)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.05); bmesh.ops.dissolve_limit(bm, angle_limit=.08, verts=bm.verts, edges=bm.edges); bm.normal_update(); res = {'faces': []} if not bev else bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2], offset=bev, segments=1, profile=.5, affect='EDGES', clamp_overlap=True); bm.normal_update(); small = set(f for f in res['faces']); T = []
    for f in bm.faces:
        N = []
        for l in f.loops: q = f.normal if f not in small else next((g.normal for g in l.vert.link_faces if g not in small), f.normal); q = q.lerp(f.normal, .35 if f in small else 0).normalized(); N.append((q.x, q.z, -q.y))
        P = [(l.vert.co.x + lean * l.vert.co.z, l.vert.co.z, -l.vert.co.y) for l in f.loops]
        for k in range(1, len(P) - 1): T.append(((P[0], P[k], P[k + 1]), (N[0], N[k], N[k + 1]), f in small, f.normal.z))
    bm.free(); return T
def stones(name, spec, out, size, bevel=True):
    parts = [(boulder(*(a if bevel else a[:5] + (0,) + a[6:])), at) for a, at in spec]; bevel and stones(name + '_lo', spec, out, size, False); m = Mesh(); A = []; P = np.array([np.array(p) + at for T, at in parts for t in T for p in t[0]]); lo = P.min(0); hi = P.max(0); k = np.array([2 * size[0] / (hi[0] - lo[0]), size[1] / hi[1], 2 * size[2] / (hi[2] - lo[2])]); mid = np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2]); r = np.random.default_rng(len(name) + 4)
    for i, (T, at) in enumerate(parts):
        warm = r.normal() * .04; tone = r.uniform(.94, 1.06)
        for p, n, small, up in T:
            b = len(m.p)
            for q, nn in zip(p, n):
                w = (np.array(q) + at - mid) * k; ao = .56 + .44 * ss(-.05, .34 * size[1], w[1]); near = min([1] + [ss(0, .5, abs(float(np.linalg.norm((np.array(q) + at - a2)[[0, 2]])) - .5) + .25) for j, (_, a2) in enumerate(parts) if j != i]); c = tone * ao * (.86 + .14 * near) * (1.17 if small and up > -.1 else 1.); m.v(tuple(w), tuple(unit(np.array(nn) / k)), (0, 0), (c * (1 + warm), c, c * (1 - warm)))
            m.i += [b, b + 1, b + 2]
    out[name] = m
def rocks(out):
    O = lambda *a: np.array(a, float)
    stones('rock_a', [((3, .95, 1.35, .80, 9, .055), O(-.05, 0, -.1)), ((8, .60, .78, .55, 7, .045), O(1.0, -.02, .28)), ((12, .42, .52, .42, 7, .04), O(-.98, -.02, .42))], out, (1.5, 1.35, 1.2)); stones('rock_b', [((21, .72, 1.9, .66, 9, .055, .08), O(0, 0, 0)), ((24, .50, .95, .46, 7, .045), O(.58, -.02, .36))], out, (1.0, 1.9, .9)); stones('rock_c', [((31, .72, .55, .56, 8, .04), O(0, 0, 0))], out, (.8, .55, .65))
    r = np.random.default_rng(4)                       # ferns and grass that grow against them
    for n, spots in (('rock_a', ((-1.35, .85), (1.45, .95), (.25, 1.05), (-1.45, -.35))), ('rock_b', ((-.75, .75), (.95, .85), (.75, -.75)))):
        m, f = Mesh(), Mesh()
        for i, (x, z) in enumerate(spots): [upright(m, x + r.normal() * .06, z + r.normal() * .06, .78, .50, (3, 3) if i % 2 == 0 else (2, 3), j * 1.05 + i, r.uniform(.85, 1.05), .3) for j in range(3)]; upright(f, x, z, .78, .5, (3, 3) if i % 2 == 0 else (2, 3), 0, .95, .3)
        out[n + '_leaf'] = m; out[n + '_leaf_lo'] = f

# ---------------------------------------------------------------- the cliff as a cloth of 12 x 9 metres that nature.js hangs round an island
def cloth(D, want, first=.5):
    """The fewest triangles that follow the height D: put a point where it is most wrong, again and again. It goes on round the side."""
    import bpy; from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector
    h, w = D.shape; at = lambda x, y: float(D[min(h - 1, max(0, int(round(y / CY * (h - 1))))), int(round(x / CX * w)) % w]); pts = [(x, y) for y in (0., CY) for x in np.arange(0, CX, 1.5)] + [(x + .7, y) for y in (2.2, 5., 7.4) for x in np.arange(0, CX, 2.)]; r = np.random.default_rng(1)
    def mesh():
        P = [(x + o, y) for o in (-CX, 0, CX) for x, y in pts if -3 < x + o < CX + 3]; q = delaunay_2d_cdt([Vector(p) for p in P], [], [], 0, 1e-5); V = np.array([(v.x, v.y) for v in q[0]]); T = np.array([t for t in q[2] if len(t) == 3]); return V, T
    gy, gx = np.mgrid[0:h:4, 0:w:4]; X = gx / w * CX; Y = gy / (h - 1) * CY; G = D[::4, ::4]
    while len(pts) < want:
        V, T = mesh(); Z = np.array([at(*v) for v in V]); E = np.zeros_like(G)
        for t in T:
            a, b, c = V[t]; x0, x1 = min(a[0], b[0], c[0]), max(a[0], b[0], c[0])
            if x1 < 0 or x0 > CX: continue
            j0, j1 = np.searchsorted(Y[:, 0], [min(a[1], b[1], c[1]), max(a[1], b[1], c[1]) + 1e-6]); i0, i1 = np.searchsorted(X[0], [x0, x1 + 1e-6]); 
            if i1 <= i0 or j1 <= j0: continue
            xx, yy = X[j0:j1, i0:i1], Y[j0:j1, i0:i1]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); u = ((xx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (yy - a[1])) / d; v = ((b[0] - a[0]) * (yy - a[1]) - (xx - a[0]) * (b[1] - a[1])) / d; k = (u > -1e-6) & (v > -1e-6) & (u + v < 1 + 1e-6); z = Z[t[0]] + u * (Z[t[1]] - Z[t[0]]) + v * (Z[t[2]] - Z[t[0]]); E[j0:j1, i0:i1] = np.where(k, np.abs(z - G[j0:j1, i0:i1]), E[j0:j1, i0:i1])
        for _ in range(14):
            j, i = np.unravel_index(np.argmax(E), E.shape); 
            if E[j, i] < .02: break
            pts.append((float(X[j, i]), float(Y[j, i]))); m = np.minimum(np.abs(X - X[j, i]), CX - np.abs(X - X[j, i])) ** 2 + (Y - Y[j, i]) ** 2 < .30 ** 2; E = np.where(m, 0, E)
    V, T = mesh(); keep = [t for t in T if 0 <= V[t][:, 0].mean() < CX]; return V, np.array([at(*v) for v in V]), keep
def cliffs(out):
    D = blur(cliff_height()[0], 2.5); B = blur(cliff_height()[0], 60, 60)
    for name, n in (('cliff', 330), ('cliff_lo', 78), ('tiny', 60)):
        V, Z, T = cloth(D, n); m = Mesh(); ids = {}
        for t in T:
            for q in t[::-1]:
                if q not in ids: x, y = V[q]; ids[q] = m.v((x, -y, Z[q]), (0, 0, 1), (x / CX, 1 - min(.999, y / CY)), (1, 1, 1))
                m.i.append(ids[q])
        out[name] = m
def islet(out):
    """A small island far away: round top, broken sides, a point below, and trees."""
    r = np.random.default_rng(66); m, C = Mesh(), out.pop('tiny'); R = lambda a: 6.2 * (1 + .16 * math.sin(a * 2 + 1) + .10 * math.sin(a * 3 + 2) + .06 * math.sin(a * 5)); H = 11.5; top = lambda x, z: .9 * math.exp(-((x + 1.5) ** 2 + z * z) / 9) + .25 * math.sin(x * .7) * math.cos(z * .8); N = 3
    def at(u, y, h): a = u / (CX * N) * 6.28318; d = -y / CY; e = R(a) * max(.02, 1 - .97 * ss(.12, 1.0, d) ** 1.15 - .02) + h * .75 * (1 - .6 * d) - .12; return np.array([math.cos(a) * e, (top(math.cos(a) * e, math.sin(a) * e) if d < .01 else 0) - H * d * (1 + .10 * math.sin(a * 3)), -math.sin(a) * e])
    P = np.array(C.p); 
    for k in range(N):
        for j in range(0, len(C.i), 3):
            q = [at(P[i][0] + k * CX, P[i][1], P[i][2]) for i in C.i[j:j + 3]]; n = np.cross(q[1] - q[0], q[2] - q[0])
            if np.linalg.norm(n) < 1e-5: continue
            n = unit(n); b = len(m.p)
            for v in q: c = 1.0 - .38 * ss(0, H, -v[1]) - .15 * (1 - ss(0, .8, -v[1])); m.v(tuple(v), tuple(n), (0, 0), (c * 1.02, c, c * (.96 + .08 * ss(0, H, -v[1]))))
            m.i += [b, b + 1, b + 2]
    b = len(m.p); m.v((0, top(0, 0) + .1, 0), (0, 1, 0), (0, 0), (1, 1, 1)); rings, seg = 3, 24
    for i in range(1, rings + 1):
        for k in range(seg): a = k / seg * 6.28318; e = R(a) * i / rings * (1.03 if i == rings else 1); x, z = math.cos(a) * e, -math.sin(a) * e; m.v((x, top(x, z) + (.10 if i < rings else -.05), z), (0, 1, 0), (0, 0), (1, 1, 1))
    for k in range(seg): k2 = (k + 1) % seg; m.i += [b, b + 1 + k, b + 1 + k2]; [m.i.extend([b + 1 + i * seg + k, b + 1 + (i + 1) * seg + k, b + 1 + i * seg + k2, b + 1 + i * seg + k2, b + 1 + (i + 1) * seg + k, b + 1 + (i + 1) * seg + k2]) for i in range(rings - 1)]
    out['islet_far'] = m; l = Mesh()
    B = lambda x, y, z, r: ((x, y, z), (r, r * .75, r))      # trees of a few cards are enough so far away
    for cell_, x, z, s, tint in (((0, 0), -2.2, .4, 1.25, 1), ((2, 0), 1.6, -1.2, 1.1, 1), ((0, 0), -.3, -2.6, 1.0, .95)):
        t = Mesh(); tube(t, [(0, -.2, 0), (.12, 1.3, 0), (-.05, 2.6, 0)], [.24, .17, .10], 3, bark(0), lambda q: 0); crown(t, [B(0, 3.3, 0, 1.2), B(-1.1, 2.7, .3, .9), B(1.1, 2.75, -.2, .95), B(.1, 2.6, 1.0, .8)], [cell_], 5, 7, .85, (1, 1, 1), 1, core=0, dark=.5); l.add(t, (x, top(x, z) - .05, z), s, x, tint)
    for x, z, s in ((2.9, 1.6, 1.6), (-3.9, 1.6, 1.5), (.5, 3.4, 1.6), (-3.2, -2.8, 1.4), (4.3, -.8, 1.3)): t = Mesh(); crown(t, [((0, .4, 0), (.8, .55, .8))], [(3, 1)], 3, 12, .55, (1, 1, 1), 1, core=0, dark=.5); l.add(t, (x, top(x, z) - .05, z), s, x)
    out['islet_far_leaf'] = l

# ---------------------------------------------------------------- to the game: one GLB, squeezed
def pack(out, path):
    bufs, views, acc, meshes, nodes = [], [], [], [], []; at = 0
    def put(a, typ, comp, norm=False, mm=False, target=34962):
        nonlocal at; b = a.tobytes(); b += b'\0' * (-len(b) % 4); bufs.append(b); views.append(dict(buffer=0, byteOffset=at, byteLength=len(b), target=target)); at += len(b); d = dict(bufferView=len(views) - 1, componentType=comp, count=len(a) if a.ndim == 1 else a.shape[0], type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'] = [float(v) for v in a.min(0)]; d['max'] = [float(v) for v in a.max(0)]
        acc.append(d); return len(acc) - 1
    snap = lambda a, k: (np.round(np.asarray(a, np.float64) * k) / k).astype(F)
    for name, m in out.items():
        P = snap(m.p, 1024); N = np.array([unit(n) for n in m.n]); n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(N * 127); c8 = np.full((len(N), 4), 255, np.uint8); c8[:, :3] = np.clip(np.asarray(m.c) * 160, 0, 255)     # 160: light tones up to 1.6 (nature.js multiplies)
        A = dict(POSITION=put(P, 'VEC3', 5126, mm=True), NORMAL=put(n8, 'VEC4', 5120, True), COLOR_0=put(c8, 'VEC4', 5121, True)); 
        if any(t != (0, 0) for t in m.t): A['TEXCOORD_0'] = put(snap(m.t, 8192), 'VEC2', 5126)
        if any(k != (0, 0) for k in m.k) or any(m.w): A['_CARD'] = put(snap(m.k, 1024), 'VEC2', 5126); A['_SWAY'] = put(snap(m.w, 256), 'SCALAR', 5126)
        I = np.array(m.i, np.uint16 if len(m.p) < 65536 else np.uint32); ix = put(I, 'SCALAR', 5123 if I.dtype == np.uint16 else 5125, target=34963); meshes.append(dict(name=name, primitives=[dict(attributes=A, indices=ix)])); nodes.append(dict(name=name, mesh=len(meshes) - 1)); print(f'{name:18s} {len(m.i) // 3:5d} triangles {len(m.p):5d} points')
    J = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=at)]), separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); B = b''.join(bufs); g = struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(B)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x004E4942) + B; z = gzip.compress(g, 9, mtime=0); open(path, 'wb').write(z); print('nature.pack', len(z) // 1000, 'kB')
def models():
    out = {}; trees(out); bamboo(out); bush(out); reeds(out); lotus(out); rocks(out); cliffs(out); islet(out); pack(out, os.path.join(OUT, 'nature.pack'))

if __name__ == '__main__':
    what, names = (sys.argv[1:2] or ['all'])[0], sys.argv[2:]
    if what in ('paint', 'all'): [f() for n, f in dict(grass=grass, stone=stone, rock=rock, cliff=cliff, leaves=leaves).items() if not names or n in names]
    if what in ('models', 'all'): models()
