"""WOK WARS: the picture sheets of the giant food and the props (art/wok/kitchen.py).

One sheet per family: colour, normal, and roughness + metal. They are painted
from CC0 photo materials (Poly Haven, ambientCG; see sources-props.md), graded
to one palette, with wear, stains and patterns added in numpy.

  python art/wok/props_tex.py get            downloads the photos into WOK_SRC
  python art/wok/props_tex.py show OUT.jpg [names...]   the sheets side by side

The photos stay out of the repo (WOK_SRC, by default /tmp/wok-src).
"""
import math, os, sys, json, subprocess, zipfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitchen import noise, blur, sstep, mix, hexc, ramp, rs, TAU, FONT, WORK, worley

SRC = os.environ.get('WOK_SRC', '/tmp/wok-src')
HAVEN = ['walnut_veneer', 'ash_veneer', 'bamboo_veneer', 'rough_wood', 'wood_cabinet_worn_long', 'olive_veneer', 'ceramic_roof_01', 'crepe_satin']
SCANS = ['yellow_onion']
AMBIENT = ['Bamboo001B', 'Metal008', 'Ice003', 'Ice004', 'Cork002', 'Paper001', 'PaintedWood001']

def fetch():
    os.makedirs(SRC, exist_ok=True)
    def curl(u, o): os.path.exists(o) or subprocess.run(['curl', '-sSL', '-A', 'Mozilla/5.0', u, '-o', o], check=True)
    for a in HAVEN:
        j = f'{SRC}/{a}.json'; curl('https://api.polyhaven.com/files/' + a, j); f = json.load(open(j)); curl(f['Diffuse']['1k']['jpg']['url'], f'{SRC}/{a}_Diffuse.jpg')
    for a in SCANS:
        d = f'{SRC}/{a}'; os.makedirs(d + '/textures', exist_ok=True); curl('https://api.polyhaven.com/files/' + a, d + '/f.json'); g = json.load(open(d + '/f.json'))['gltf']['1k']['gltf']; curl(g['url'], d + '/m.gltf')
        for k, v in g['include'].items(): assert '..' not in k; curl(v['url'], f'{d}/{k}')
    for a in AMBIENT:
        z = f'{SRC}/{a}.zip'; curl(f'https://ambientcg.com/get?file={a}_1K-JPG.zip', z)
        with zipfile.ZipFile(z) as q: open(f'{SRC}/{a}_1K-JPG_Color.jpg', 'wb').write(q.read(f'{a}_1K-JPG_Color.jpg'))

# ---------------------------------------------------------------- tools
_c = {}
def photo(n):
    if n not in _c:
        p = f'{SRC}/{n}_Diffuse.jpg'; p = p if os.path.exists(p) else f'{SRC}/{n}_1K-JPG_Color.jpg'
        _c[n] = np.asarray(Image.open(p).convert('RGB').resize((1024, 1024), Image.LANCZOS), float) / 255
    return _c[n]
def size(a, w, h):
    if a.ndim == 2: return np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.LANCZOS), float)
    return np.stack([size(a[..., k], w, h) for k in range(a.shape[2])], -1)
def lum(c): return c @ np.array([.3, .59, .11])
def cut(n, w, h, reps=1, turn=False, off=0):
    """A piece of a photo, w wide and h high, that repeats sideways. reps: photo widths over w."""
    a = photo(n); a = a.transpose(1, 0, 2) if turn else a; q = w // reps; a = size(a, q, q); a = np.roll(a, -int(off * q), 0); return np.tile(a, (-(-h // q), reps, 1))[:h, :w]
def level(a, lo=2, hi=98): p, q = np.percentile(a, (lo, hi)); return np.clip((a - p) / (q - p + 1e-9), 0, 1)
def tone(c, *stops, keep=.25):
    """The light and dark of a photo on our own colours."""
    l = level(lum(c)); g = ramp(l, *stops); o = c / (c.mean((0, 1)) + 1e-9) * g.mean((0, 1)); return np.clip(g * (1 - keep) + o * keep, 0, 1)
def nz(seed, w, h, cx, cy=None, beta=1.6, hard=False):
    """Noise for a piece of w by h; cx, cy: the coarsest waves over it. Repeats sideways."""
    n = 512; return size(noise(seed, cx, cy, n, beta, hard), w, h)
def grid2(w, h): y, x = np.mgrid[0:h, 0:w].astype(float) + .5; return x, y
class Ink:
    """Drawing at three times the size: a coverage mask 0..1."""
    def __init__(s, w, h, k=3): s.w, s.h, s.k = w, h, k; s.im = Image.new('L', (w * k, h * k), 0); s.d = ImageDraw.Draw(s.im)
    def q(s, p): return [(x * s.k, y * s.k) for x, y in p]
    def line(s, p, w=3, v=255, wrap=False):
        for o in ((-s.w, 0, s.w) if wrap else (0,)): z = s.q([(x + o, y) for x, y in p]); s.d.line(z, fill=v, width=max(1, int(w * s.k)), joint='curve'); [s.d.ellipse((x - w * s.k / 2, y - w * s.k / 2, x + w * s.k / 2, y + w * s.k / 2), fill=v) for x, y in (z[0], z[-1])]
        return s
    def poly(s, p, v=255, wrap=False):
        for o in ((-s.w, 0, s.w) if wrap else (0,)): s.d.polygon(s.q([(x + o, y) for x, y in p]), fill=v)
        return s
    def disc(s, x, y, r, v=255): r *= s.k; s.d.ellipse((x * s.k - r, y * s.k - r, x * s.k + r, y * s.k + r), fill=v); return s
    def brush(s, p, w, v=255, a=.35, wrap=False):
        """A stroke that swells in the middle and ends in a point."""
        p = np.asarray(p, float); n = len(p); t = np.linspace(0, 1, n); b = w * (a + (1 - a) * np.sin(np.clip(t * .94 + .06, 0, 1) * math.pi) ** .6)
        for o in ((-s.w, 0, s.w) if wrap else (0,)):
            for i in range(n - 1): x0, y0 = p[i] + [o, 0]; x1, y1 = p[i + 1] + [o, 0]; s.d.line((x0 * s.k, y0 * s.k, x1 * s.k, y1 * s.k), fill=v, width=max(1, int((b[i] + b[i + 1]) / 2 * s.k))); q = b[i] / 2 * s.k; s.d.ellipse((x0 * s.k - q, y0 * s.k - q, x0 * s.k + q, y0 * s.k + q), fill=v)
        return s
    def text(s, x, y, t, z, v=255, fat=0): f = ImageFont.truetype(FONT, int(z * s.k)); s.d.text((x * s.k, y * s.k), t, font=f, fill=v, anchor='mm', stroke_width=int(fat * s.k), stroke_fill=v); return s
    def get(s): return np.asarray(s.im.resize((s.w, s.h), Image.BOX), float) / 255
def scratches(w, h, seed, n, cx, cy, sx, sy, l0, l1, angs, wid=.7):
    r = rs(seed); k = Ink(w, h, 2)
    for _ in range(n): x, y = r.normal(cx, sx), r.normal(cy, sy); a = angs[r.integers(len(angs))] + r.normal(0, .12); l = r.uniform(l0, l1); b = r.normal(0, .04) * l; k.line([(x - math.cos(a) * l, y - math.sin(a) * l), (x + b, y + b), (x + math.cos(a) * l, y + math.sin(a) * l)], wid * r.uniform(.6, 1.5), int(r.uniform(70, 255)))
    return k.get()
def wob(m, seed, amp=1.6, cx=14):
    """Push a drawing about a little, so it looks done by hand."""
    h, w = m.shape; x, y = grid2(w, h); a = (nz(seed, w, h, cx, cx * h / w) - .5) * amp * 5; b = (nz(seed + 1, w, h, cx, cx * h / w) - .5) * amp * 5; X = (x + a).astype(int) % w; Y = np.clip(y + b, 0, h - 1).astype(int); return m[Y, X]
def curl(x, y, r, a0, d, turns=1.4, k=30, end=.15): t = np.linspace(0, turns * TAU, k); q = r * (1 - (1 - end) * t / t[-1]); return np.stack([x + np.cos(a0 + d * t) * q, y + np.sin(a0 + d * t) * q], 1)
def petal(x, y, a, l, b, k=14, tip=.35):
    o = []
    for sd in (1, -1):
        for i in range(k + 1): t = i / k if sd > 0 else 1 - i / k; w = math.sin(math.pi * t ** (1 - tip * .5)) ** .9 * b; o.append((x + math.cos(a) * l * t - math.sin(a) * w * sd, y + math.sin(a) * l * t + math.cos(a) * w * sd))
    return o

class Sheet:
    def __init__(s, w, h): s.w, s.h = w, h; s.C = np.zeros((h, w, 3)) + .5; s.N = np.zeros((h, w, 3)) + (.5, .5, 1); s.R = np.zeros((h, w)) + .6; s.M = np.zeros((h, w)); s.E = None
    def put(s, x, y, c, h=None, r=.6, m=0., k=1., ao=.0, pad=3):
        """c: colour, h: height in pixels, r: roughness, m: metal. A piece as wide as the sheet repeats."""
        H, W = c.shape[:2]; full = W == s.w; c = np.clip(c, 0, 1); hh = np.zeros((H, W)) if h is None else h
        if ao: b = blur(np.pad(hh, ((0, W - H), (0, 0)), 'edge'), 5)[:H] if W >= H else hh; c = c * np.clip(1 - ao * np.maximum(0, b - hh), .35, 1)[..., None]
        dx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) * .5; dy = np.gradient(hh, axis=0)
        if not full: dx[:, 0] = dx[:, -1] = 0
        n = np.stack([-dx * k, dy * k, np.ones_like(hh)], -1); n = n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
        for A, v in ((s.C, c), (s.N, n), (s.R, r), (s.M, m)):
            A[y:y + H, x:x + W] = v
            for q in range(1, pad + 1):                    # a border, so the smaller pictures do not mix
                if y + H - 1 + q < s.h: A[y + H - 1 + q, x:x + W] = A[y + H - 1, x:x + W]
                if y - q >= 0 and not s_used(s, x, y - q, W): A[y - q, x:x + W] = A[y, x:x + W]
        return s
    def save(s, name, half=2, qc=80, qn=85, qr=70):
        im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); p = os.path.join(WORK, name); im(s.C).save(p + '_c.webp', quality=qc, method=6)
        n = im(s.N); n = n.resize((s.w // half, s.h // half), Image.BOX) if half > 1 else n; n.save(p + '_n.webp', quality=qn, method=6)
        im(np.stack([np.ones_like(s.R), s.R, s.M], -1)).resize((s.w // 2, s.h // 2), Image.BOX).save(p + '_r.webp', quality=qr, method=6)
        if s.E is not None: im(s.E).resize((s.w // 2, s.h // 2), Image.BOX).save(p + '_e.webp', quality=80, method=6)
        return sum(os.path.getsize(p + k) for k in ('_c.webp', '_n.webp', '_r.webp') + (('_e.webp',) if s.E is not None else ()))
def s_used(s, x, y, W): return not np.allclose(s.C[y, x:x + W], .5)

# ---------------------------------------------------------------- shared strips (as wide as the sheet)
def metal(w, h, seed, cols, dirt, rough=.35, brushed=True):
    b = nz(seed, w, h, 3, 40 if brushed else 6, 1.3); p = level(lum(cut('Metal008', w, h, 1, off=.2))); g = nz(seed + 1, w, h, 5, 2)
    c = ramp(np.clip(.5 + (b - .5) * .9 + (p - .5) * .5, 0, 1), *cols); d = sstep(.55, .85, g * .6 + (1 - p) * .5); c = mix(c, hexc(dirt), d * .75); sc = scratches(w, h, seed + 2, w // 9, w / 2, h / 2, w / 3, h / 3, 5, 40, [.0, .3, -.4]); c = np.clip(c + sc[..., None] * .10, 0, 1)
    return c, (b - .5) * 1.2 - d * .8 - sc * .6, np.clip(rough + d * .4 + (b - .5) * .2 + sc * .1, .08, 1), 1 - d * .45
IRON = ((0, '#23211f'), (.5, '#4a4541'), (1, '#7d766d')); BRASS = ((0, '#7a5220'), (.5, '#b98a3c'), (1, '#e6c274')); GILD = ((0, '#8a5a1a'), (.5, '#cf9a38'), (1, '#f3d283'))
STEEL = ((0, '#6d6c69'), (.5, '#a3a19b'), (1, '#d3d0c8')); BRONZE = ((0, '#4d3216'), (.5, '#96672e'), (1, '#cf9c55'))
def lacquer(w, h, seed, wear=.5, reps=1):
    """Old red lacquer on wood: grain under the paint, chips and dull places."""
    p = level(lum(cut('PaintedWood001', w, h, reps, off=.1 + seed * .13))); q = photo('PaintedWood001'); chip = np.clip((q[..., 0] - .10) * 3 - (q[..., 2] - .6) * 1.2, 0, 1); a = w // reps; chip = np.tile(size(np.roll(chip, -int((.1 + seed * .13) * a / a * 1024), 0), a, a), (-(-h // a), reps))[:h, :w]
    g = level(lum(cut('wood_cabinet_worn_long', w, h, reps, True, .3))); d = nz(seed + 7, w, h, 5); c = ramp(np.clip(.30 + p * .45 + (d - .5) * .7, 0, 1), (0, '#4d0d0b'), (.45, '#8c1a14'), (.8, '#a92a1d'), (1, '#bb4630'))
    wood = ramp(g, (0, '#2b170d'), (1, '#80552f')); m = np.clip(chip * 2.2 * wear * 2 * sstep(.35, .7, d), 0, 1); c = c * (1 - m[..., None]) + wood * m[..., None]; return c, p * 1.3 + g * .4 - m * 1.8, np.clip(.30 + (1 - p) * .2 + m * .4 + (d - .5) * .25, .1, 1), np.zeros_like(p)

# ---------------------------------------------------------------- the sheets
SHEETS = {}
def sheet(f): SHEETS[f.__name__[3:]] = f; return f

@sheet
def sh_wood():
    """board: 0,0 728 the top; mill: 736,0 288x728; rim 736+160, iron 900+48, brass 952+32, dark 988+36."""
    S = Sheet(1024, 1024); n = 728; x, y = grid2(n, n); cx, cy = 364., 364.; hx, hy = 382., 350.; r = np.hypot(x - cx, y - cy) / 356; w1, w2, w3 = (nz(s, n, n, c, hard=True) * 2 - 1 for s, c in ((1, 2), (2, 5), (3, 12)))
    q = np.hypot(x - hx, y - hy) * (1 + .10 * w1) + 9 * w2 + 2 * w3; a = np.arctan2(y - hy, x - hx) + .03 * w2; ash = level(lum(photo('ash_veneer'))); at = lambda A, v, u: A[(v % 1024).astype(int), (u % 1024).astype(int)]
    ring = at(ash, q * 1.45, a / TAU * 1024) * .6 + at(ash, q * .8 + 300, a / TAU * 1024 * 2) * .4; big = .5 + .5 * np.sin(q * .21 + 4 * w1); ray = level(at(level(lum(photo('olive_veneer'))), a / TAU * 5120, q * .6)); por = nz(5, n, n, 120, beta=.8)
    v = np.clip(.12 + ring * .55 + big * .16 + (ray - .5) * .10 + (por - .5) * .35 + w2 * .10, 0, 1); c = ramp(v, (0, '#4e2f1a'), (.35, '#8b5b33'), (.7, '#bd8a55'), (1, '#dab383'))
    heart = sstep(.62, .40, q / 356 + .06 * w2); c = c * (1 - heart[..., None] * (.22, .32, .36)); wear = np.exp(-(r / .58) ** 2 * 1.6); c = mix(c, c * .62 + np.array(hexc('#d9b78b')) * .42, wear * .8)      # worn pale where the knife lands
    R = rs(7); k = Ink(n, n)                               # drying cracks, from the heart and from the rim
    for i in range(20):
        an = R.uniform(0, TAU); l0, l1 = ((R.uniform(4, 40), R.uniform(80, 250)) if i < 9 else (R.uniform(230, 320), 372)); t = np.linspace(l0, l1, 12); b = an + np.cumsum(R.normal(0, .012, 12)); k.brush(np.stack([hx + np.cos(b) * t, hy + np.sin(b) * t], 1), R.uniform(1.8, 4.5), a=.1)
    cr = k.get(); kn = scratches(n, n, 8, 520, 372, 352, 105, 95, 14, 78, [.55, .62, .7, 2.1, .1], .75); kd = scratches(n, n, 9, 260, 364, 364, 130, 120, 12, 60, [.6, .5, 2.0], .8)
    c = mix(c, hexc('#ead2ab'), kn * .55); c = mix(c, hexc('#4a2c18'), kd * .5); c = mix(c, hexc('#1d100a'), np.clip(cr * 1.2, 0, 1) * .92)
    st = sstep(.60, .78, nz(11, n, n, 3)); c = c * (1 - st[..., None] * (.18, .24, .32)); gr = sstep(.63, .8, nz(12, n, n, 4)); c = mix(c, c * (.80, .92, .62), gr * .6)                  # soy and scallion stains
    c = c * (1 - (sstep(.80, 1.02, r) * .34)[..., None]); b = wob(Ink(n, n).disc(364, 594, 38).get() - Ink(n, n).disc(364, 594, 34).get() + Ink(n, n).text(364, 593, '廚', 50, fat=.8).get(), 13, .8); c = mix(c, hexc('#26140a'), np.clip(b, 0, 1) * (.65 + .3 * por))    # the burnt mark of the kitchen
    S.put(0, 0, c, ring * 1.0 - cr * 5 - kn * 1.3 - kd * 1.5 - b * 1.4 + por * .8, np.clip(.62 + st * .12 - wear * .12 + (por - .5) * .3, .3, 1), k=1.1)
    # the pepper mill: dark walnut from the lathe, grain upright, varnish worn off
    w, h = 288, 728; g = cut('walnut_veneer', w, h, 1); d = nz(21, w, h, 3, 5); l = level(lum(cut('wood_cabinet_worn_long', w, h, 1))); c = ramp(np.clip(level(lum(g)) * .6 + l * .5 + (d - .5) * .5 - .1, 0, 1), (0, '#351a0d'), (.4, '#6f3b1f'), (.75, '#a36538'), (1, '#d09a62')); X, Y = grid2(w, h); tr = (nz(22, w, h, 2, 90, 1.2) - .5)
    S.put(736, 0, c * (1 + tr[..., None] * .12), l * 1.1 + tr * 2, np.clip(.34 + (1 - l) * .14 + (d - .5) * .5, .15, .9))
    # the side of the block: rough bark side of a trunk, upright grain
    w, h = 1024, 160; g = level(lum(cut('rough_wood', w, h, 1, off=.52))); d = nz(23, w, h, 7, 2); yy = np.linspace(0, 1, h)[:, None]; c = ramp(np.clip(g * .85 + (d - .5) * .4 + .06, 0, 1), (0, '#24140b'), (.4, '#6a4528'), (.75, '#9c7247'), (1, '#c8a274')) * (1 - .35 * sstep(.6, 1, yy) - .1 * sstep(.12, 0, yy))[..., None]; S.put(0, 736, c, g * 5, np.clip(.85 - g * .2, 0, 1), k=.8)
    c, hh, ro, me = metal(1024, 48, 31, IRON, '#5b2f18', .5, False); Y = np.linspace(-1, 1, 48)[:, None]; S.put(0, 900, c * (1 - .35 * Y ** 8)[..., None], hh * 1.5, ro, me)
    c, hh, ro, me = metal(1024, 32, 34, BRASS, '#3b2a12', .32); S.put(0, 952, c, hh, ro, me); S.put(0, 988, ramp(level(lum(cut('rough_wood', 1024, 36, 1))), (0, '#1a0f08'), (1, '#54351d')), None, .9); return S

@sheet
def sh_bamboo():
    """steamers: the woven lid 0,0 640; slats 656,0 368x368; cane 656,384 368x256; wall 656+168, hoop 832+72, rim 912+48, lashing 968+52."""
    S = Sheet(1024, 1024); n = 640; x, y = grid2(n, n); s = 20.; bv = lum(photo('bamboo_veneer')); bv = level(bv); by = level(lum(photo('Bamboo001B')))
    ca, sa = math.cos(.785), math.sin(.785); X = (x - 320) * ca + (y - 320) * sa + 1000; Y = -(x - 320) * sa + (y - 320) * ca + 1000; X += (nz(40, n, n, 3) - .5) * 9; Y += (nz(41, n, n, 3) - .5) * 9
    i, j = np.floor(X / s).astype(int), np.floor(Y / s).astype(int); fx, fy = X / s - i, Y / s - j; over = ((i - j) % 4) < 2; r1, r2 = rs(42).uniform(0, 1, 400), rs(43).uniform(0, 1, 400)
    at = lambda u, v: bv[(v % 1024).astype(int), (u % 1024).astype(int)]; g = np.where(over, at(Y * 2.2 + i * 97, X * 3 + i * 131), at(X * 2.2 + j * 77, Y * 3 + j * 171)); id_ = np.where(over, r1[i % 400], r2[j % 400]); f = np.where(over, fx, fy); al = np.where(over, ((Y / s - i) % 4), ((X / s - j - 2) % 4)); al = np.where(over, (Y / s - i + 2) % 4, (X / s - j) % 4)
    q = np.where(over, (i - j) % 4, 0); edge = np.clip(1 - np.abs(f * 2 - 1) ** 6, 0, 1); lo = np.where(over, np.minimum(fy + 1 * (((i - j) % 4) == 0), 2), 1); run = np.where(over, ((i - j) % 4) + 1 - fy, ((j - i - 1) % 4) + 1 - fx) / 2; arch = np.sin(np.clip(run, 0, 1) * math.pi) ** .5
    v = np.clip(.30 + g * .42 + (id_ - .5) * .40 + .16, 0, 1); c = ramp(v, (0, '#6a4420'), (.35, '#a67638'), (.7, '#cfa35c'), (1, '#e6cb90')); gr = (id_ > .86); c = c * np.where(gr[..., None], (.88, 1.0, .74), 1.); c = c * (.50 + .50 * edge * (.45 + .55 * arch))[..., None]
    r = np.hypot(x - 320, y - 320) / 320; st = sstep(.5, .78, nz(44, n, n, 3)); c = c * (1 - (sstep(.80, 1.02, r) * .30 + st * .13)[..., None] * (.7, .95, 1.2)); wm = np.exp(-((r - .46 - .05 * (nz(45, n, n, 3) - .5) * 6) / .022) ** 2); c = c * (1 - wm[..., None] * .22)       # steam stains and the ring a pot left
    S.put(0, 0, c, edge * arch * 5 + g * .8, np.clip(.50 + st * .2 + (g - .5) * .2, 0, 1), k=.9)
    w, h = 368, 368; x, y = grid2(w, h); p = 46.; i = np.floor(x / p).astype(int); f = x / p - i; d = np.clip((.5 - np.abs(f - .5)) * p / 5, 0, 1); g = at(y * 1.3 + i * 200, x * 2.6 + i * 90); c = ramp(np.clip(g * .7 + (r1[i] - .5) * .35 + .1, 0, 1), (0, '#573618'), (.5, '#a4763c'), (1, '#d6b070')) * (.10 + .90 * d)[..., None] * (1 - .35 * nz(46, w, h, 2, hard=True))[..., None]; S.put(656, 0, c, d * 5 + g, .6)
    w, h = 368, 256; x, y = grid2(w, h); f = x / 23 % 1; g = at(y * 1.2 + np.floor(x / 23) * 150, x * 2); d = np.sin(f * math.pi) ** .6; S.put(656, 384, ramp(g * .8 + .1, (0, '#6e4a24'), (.6, '#b98d50'), (1, '#dcbd84')) * (.35 + .65 * d)[..., None], d * 5, .5)
    w, h = 1024, 168; x, y = grid2(w, h); g = size(np.roll(bv, 200, 0), w, 1024)[:h * 2:2]; d = nz(47, w, h, 4, 1); d2 = nz(48, w, h, 12, 3); yy = y / h; c = ramp(np.clip(g * .55 + (d - .5) * .6 + .30, 0, 1), (0, '#7a4c22'), (.4, '#b98544'), (.75, '#d9ad68'), (1, '#ecd19a'))
    dirt = np.clip(sstep(.75, 1, yy) * .6 + sstep(.12, 0, yy) * .35 + sstep(.60, .78, d2) * .22, 0, 1); c = mix(c, c * (.56, .46, .36), dirt); k = Ink(w, h); k.line([(520, 0), (512, 168)], 2.5); m = k.get(); k = Ink(w, h); [k.brush([(498 + dx, yy_), (532 + dx, yy_ + 10)], 7, a=.8) for yy_ in (18, 40, 62, 96, 118, 140) for dx in (0,)]; z = k.get(); c = mix(c, hexc('#2c1a0c'), m * .9); c = mix(c, ramp(g[:, ::-1], (0, '#a88448'), (1, '#ecd9a8')), z); hh = g * 1.1 - m * 4 + z * 4 + (d2 - .5) * 2; S.put(0, 656, c, hh, np.clip(.42 + dirt * .3 + (g - .5) * .15, 0, 1), ao=.10)
    h = 72; x, y = grid2(w, h); g = size(np.roll(bv, 520, 0), w, 1024)[:h]; pr = np.sin(np.clip(y / h, 0, 1) * math.pi) ** .5; c = ramp(np.clip(g * .45 + pr * .35 + (nz(49, w, h, 6, 1) - .5) * .5 + .02, 0, 1), (0, '#5e3b1c'), (.4, '#ae7f3c'), (.75, '#d6ab5c'), (1, '#edd294')); nd = np.zeros_like(g)
    for q in (118, 470, 790): nd += np.exp(-((x - q - 3 * np.sin(y * .1)) / 4) ** 2)
    c = mix(c, hexc('#4a2f14'), np.clip(nd, 0, 1) * .75) * (.55 + .45 * pr)[..., None]; S.put(0, 832, c, pr * 6 + g * .7 + nd * 2.5, .34)
    h = 48; x, y = grid2(w, h); g = size(np.roll(bv, 700, 0), w, 1024)[:h * 3:3]; c = ramp(np.clip(g * .8 + .1 + (nz(50, w, h, 9, 1) - .5) * .4, 0, 1), (0, '#5e3c1b'), (.5, '#a87c42'), (1, '#dabb7c')); l = (np.abs((y / 12) % 1 - .5) > .42); S.put(0, 912, c * np.where(l, .55, 1)[..., None], g * 1.5 - l * 2., .55)
    h = 52; x, y = grid2(w, h); f = (x + y * .35) / 12.8 % 1; d = np.sin(f * math.pi) ** .6; g = nz(51, w, h, 40, 3); S.put(0, 968, ramp(g, (0, '#6e4a24'), (.6, '#c09758'), (1, '#e6cb94')) * (.3 + .7 * d)[..., None], d * 4, .5); return S

@sheet
def sh_dough():
    """dumplings: the skin 0+336 (u: seven pleats, v: knot to bottom), the leaf below it 344+168 (u around, v from the middle to the rim)."""
    S = Sheet(512, 512); w, h = 512, 336; x, y = grid2(w, h); u, v = x / w, y / h; ph = np.cos(u * TAU * 7); up = sstep(.80, .30, v); rid = np.clip(ph, 0, 1) ** 1.5; cre = np.exp(-((ph + 1) / .10) ** 2)
    n1, n2, n3, n4 = nz(60, w, h, 5, 4), nz(61, w, h, 14, 10), nz(62, w, h, 60, 45, .9), nz(63, w, h, 3, 2); fill = sstep(.40, .75, n1 * .6 + n2 * .4) * sstep(.30, .55, v) * sstep(1.02, .75, v)
    c = ramp(np.clip(v + (n4 - .5) * .15, 0, 1), (0, '#efdfc2'), (.3, '#eddab8'), (.62, '#e6c899'), (.86, '#d5aa75'), (1, '#b07f4e')); c = mix(c, hexc('#cf9a72'), blur3(fill, 5) * .42); c = mix(c, hexc('#9aa468'), blur3(sstep(.64, .72, n2), 3) * sstep(.45, .6, v) * .32)       # the filling shows through the thin skin
    c = mix(c, hexc('#fbf3e2'), rid * up * .55); c = mix(c, hexc('#b27c50'), cre * up * .75); fl = sstep(.55, .85, n3) * sstep(.62, .1, v) * (.35 + .65 * rid) * .8 + sstep(.72, .9, n3) * .25; c = mix(c, hexc('#fffdf6'), fl * .6)
    b = np.zeros_like(u); R = rs(64)
    for _ in range(60): bx, by, q = R.uniform(0, w), R.uniform(h * .35, h * .95), R.uniform(1.2, 3.4); b = np.maximum(b, np.exp(-(((np.abs(x - bx) + 0) ** 2 + (y - by) ** 2) / q ** 2)))
    c = np.clip(c + b[..., None] * .05, 0, 1); S.put(0, 0, c, rid * up * 7 - cre * up * 4 + (n2 - .5) * 3 + b * 1.4 + (n3 - .5) * .5, np.clip(.36 + fl * .45 + up * .12 + (n2 - .5) * .15, .2, 1), k=.6)
    h = 168; x, y = grid2(w, h); u, v = x / w, y / h; k = Ink(w, h)
    for i in range(8):
        X = (i + .5) * 64; k.brush([(X, -4), (X + 3, h * .5), (X - 2, h + 4)], 5, a=.5, wrap=True)
        for j in range(7): t = .10 + j * .125; [k.brush([(X, h * t), (X + s_ * 14, h * (t + .07)), (X + s_ * 33, h * (t + .19))], 1.9, 200, a=.3, wrap=True) for s_ in (-1, 1)]
    m = wob(k.get(), 65, 1.2); d = nz(66, w, h, 7, 3); fi = nz(67, w, h, 50, 16, 1); c = ramp(np.clip(.25 + v * .3 + (d - .5) * .7 + (fi - .5) * .3, 0, 1), (0, '#1f3f1a'), (.4, '#3d6a29'), (.75, '#648b38'), (1, '#93a651')); c = mix(c, hexc('#a9b978'), m * .7); br = sstep(.86, 1.0, v + (d - .5) * .2); c = mix(c, hexc('#8a7a3a'), br * .55)
    S.put(0, 344, c, m * 2.5 + (d - .5) * 6 + fi, np.clip(.34 + (fi - .5) * .3 + br * .3, 0, 1)); return S

@sheet
def sh_tofu():
    """crust 0,0 512; flesh 520,0 504x248; sauce 520,256 +88; seaweed +352 56; scallion +416 40; red pepper +464 40."""
    S = Sheet(1024, 512); n = 512; x, y = grid2(n, n); e = np.minimum(np.minimum(x, n - x), np.minimum(y, n - y)) / n; n1, n2, n3, n4 = nz(70, n, n, 4), nz(71, n, n, 14), nz(72, n, n, 50, beta=1.1), nz(73, n, n, 26, beta=1.2); cro = level(lum(photo('Cork002')))[:n, :n]
    br = np.clip(n1 * .75 + n2 * .35 + sstep(.13, .0, e) * .55 - .22, 0, 1); c = ramp(br, (0, '#f2dca9'), (.3, '#e3b466'), (.55, '#c98a3a'), (.8, '#96551f'), (1, '#5c2e12')); bl = sstep(.60, .74, n4); c = mix(c, c * (.72, .60, .45), bl * .75); c = np.clip(c * (.86 + .28 * n3)[..., None], 0, 1)
    S.put(0, 0, c, n2 * 5 + bl * 3.5 + n3 * 1.6 + cro * .5, np.clip(.42 + (n3 - .5) * .5 - bl * .1, .2, 1), k=.8)
    w, h = 504, 248; x, y = grid2(w, h); n1, n2 = nz(74, w, h, 5), nz(75, w, h, 60, 30, 1); v = y / h; po = np.zeros((h, w)); R = rs(76)
    for _ in range(260): bx, by, q = R.uniform(0, w), R.uniform(0, h), R.gamma(2, .9) + .8; po = np.maximum(po, np.clip(1.4 - np.hypot((x - bx) * .8, y - by) / q, 0, 1))
    c = ramp(np.clip(.5 + (n1 - .5) * .9 + (n2 - .5) * .3, 0, 1), (0, '#dcc394'), (.5, '#eedfbd'), (1, '#f7eed8')); c = mix(c, hexc('#b98f56'), po * .65); q = np.clip(sstep(.10 + .06 * n1, 0, v) + sstep(.90 - .06 * n1, 1, v), 0, 1); c = mix(c, ramp(n1, (0, '#9a5a22'), (1, '#d8a050')), q); S.put(520, 0, c, -po * 4 + n1 * 3 + q * 2 + n2 * .6, np.clip(.55 + (n2 - .5) * .3, 0, 1))
    w, h = 504, 88; x, y = grid2(w, h); n1, n2 = nz(77, w, h, 12, 2.2, 2.2), nz(78, w, h, 90, 16, 1); v = y / h; c = ramp(np.clip(v * .35 + (n1 - .5) * .6 + .22, 0, 1), (0, '#3a1608'), (.5, '#74300c'), (.8, '#a85214'), (1, '#cf7c28')); sp = sstep(.74, .82, n2); c = mix(c, hexc('#dfb060'), sp * .6); S.put(520, 256, c, n1 * 5 + sp * 2, np.clip(.12 + sp * .3, 0, 1))
    h = 56; n1, n2 = nz(79, w, h, 9, 2), nz(80, w, h, 90, 9, 1); c = ramp(np.clip(n1 * .6 + n2 * .5 - .05, 0, 1), (0, '#0b120d'), (.5, '#1c2b1c'), (1, '#46563a')); S.put(520, 352, c, n2 * 2.4 + n1 * 3, .42)
    h = 40; x, y = grid2(w, h); g = nz(81, w, h, 90, 2, 1); c = ramp(np.clip(y / h * .8 + (g - .5) * .5 + .1, 0, 1), (0, '#1f5c22'), (.4, '#4d8a34'), (.75, '#a9c46f'), (1, '#e9efcb')); S.put(520, 416, c, g * 2, .35); g = nz(82, w, h, 30, 6); S.put(520, 464, ramp(g, (0, '#5e0d08'), (.5, '#a81f12'), (1, '#d9502a')), g * 2, .3); return S

@sheet
def sh_snack():
    """popcorn 0+168 (v: the foam to the hull); sugar 0,176 256; red paper 264,176 248x120; its label 264,304 128; the copper pan 440+40, enamel 484+26."""
    S = Sheet(512, 512); w, h = 512, 168; x, y = grid2(w, h); v = y / h; n1, n2, n3 = nz(90, w, h, 12, 5), nz(91, w, h, 46, 18, 1.1), nz(92, w, h, 5, 2); c = ramp(np.clip(v + (n1 - .5) * .45 + (n3 - .5) * .12, 0, 1), (0, '#fbf3df'), (.42, '#f5e3b8'), (.68, '#e8bd66'), (.86, '#c07a30'), (1, '#6a3414')); bt = sstep(.62, .8, n1) * sstep(.7, .2, v); c = mix(c, hexc('#efc262'), bt * .5); S.put(0, 0, c, n1 * 6 + n2 * 2.4, np.clip(.62 - bt * .25 + (n2 - .5) * .2, 0, 1))
    n = 256; x, y = grid2(n, n); n1, n2, n3 = nz(95, n, n, 5), nz(94, n, n, 80, beta=.7), nz(93, n, n, 40, beta=1.0); t = (np.random.default_rng(93).random((128, 128)) > .90).astype(float); t = np.repeat(np.repeat(t, 2, 0), 2, 1); pit = sstep(.66, .80, n3); e = np.minimum(np.minimum(x, n - x), np.minimum(y, n - y)); c = ramp(np.clip(.45 + (n1 - .5) * .7 + (n2 - .5) * .8, 0, 1), (0, '#d6c8ae'), (.45, '#f0e8d9'), (1, '#fffdf8')); c = mix(c, hexc('#ffffff'), t * .8); c = c * (1 - .22 * pit)[..., None]; c = mix(c, hexc('#fffdf7'), sstep(16, 0, e + (n1 - .5) * 14) * .6); S.put(0, 176, c, n2 * 2.6 + n3 * 2 - pit * 3 + t * 1.2, np.clip(.62 - t * .45 + (n2 - .5) * .3, .08, 1))
    w, h = 248, 120; pa = level(lum(photo('Paper001')))[:h * 2:2, :w * 2:2]; k = Ink(w, h); [k.brush(curl(22 + i * 41, 60 + (i % 2) * 16 - 8, 17, 0, 1 if i % 2 else -1), 4) for i in range(6)]; k.line([(0, 10), (w, 10)], 3).line([(0, 110), (w, 110)], 3); m = wob(k.get(), 96, .6); n1 = nz(97, w, h, 6); f = np.abs(nz(98, w, h, 5, 3) - .5); cr = sstep(.03, .0, f); c = ramp(np.clip(n1 * .8 + pa * .3, 0, 1), (0, '#7d140f'), (1, '#b3261b')); c = mix(c, hexc('#d9a441'), m * .9); c = mix(c, hexc('#d88a78'), cr * .3); S.put(264, 176, c, pa * .8 + cr * 2, .62)
    n = 128; k = Ink(n, n); k.line([(8, 8), (120, 8), (120, 120), (8, 120), (8, 8)], 4); k.text(64, 40, '方', 46, fat=1.2).text(64, 88, '糖', 46, fat=1.2); m = wob(k.get(), 99, .7); pa = level(lum(photo('Paper001')))[:n, :n]; n1 = nz(100, n, n, 3); c = ramp(np.clip(n1 * .8 + pa * .2, 0, 1), (0, '#cfb78a'), (1, '#efe3c8')); c = mix(c, hexc('#a81f16'), m * .9); S.put(264, 304, c, pa, .75)
    c, hh, ro, me = metal(512, 40, 101, ((0, '#5a2c18'), (.5, '#a85f38'), (1, '#dc9c70')), '#2c1a14', .28); S.put(0, 440, c, hh, ro, me); n1 = nz(102, 512, 26, 8, 1); S.put(0, 484, ramp(n1, (0, '#6e100c'), (1, '#b02318')), None, .2); return S

@sheet
def sh_ice():
    """One face of the cube, edge to edge."""
    S = Sheet(512, 512); n = 512; x, y = grid2(n, n); e = np.minimum(np.minimum(x, n - x), np.minimum(y, n - y)) / n; a = level(lum(photo('Ice004'))); a = size(a, n, n); b = size(level(lum(photo('Ice003'))), n, n); d = np.hypot(x - 256, y - 262) / 256; an = np.arctan2(y - 262, x - 256); n1, n2 = nz(110, n, n, 4), nz(111, n, n, 60, beta=1); sp = nz(112, n, n, 90, 3, 1.2); st = sp[(np.clip(d, 0, 1) * 180).astype(int), ((an / TAU + .5) * 511).astype(int)]
    v = np.clip(.18 + a * .38 + b * .24, 0, 1); c = ramp(v, (0, '#4f8ba6'), (.35, '#83b6ca'), (.65, '#b5d6e0'), (1, '#f2fafb')); co = np.clip(sstep(.72, .10, d + (n1 - .5) * .35) * (.55 + .6 * st), 0, 1); c = mix(c, hexc('#f4fafb'), co * .72); fr = np.clip(sstep(.10, .0, e + (n1 - .5) * .07) * (.6 + .6 * n2), 0, 1); c = mix(c, hexc('#eef7fa'), fr * .7)
    k = Ink(n, n, 2); R = rs(113)
    for i in range(7): X, Y, q = *R.uniform(40, 470, 2), R.uniform(0, TAU); p = [(X, Y)]; [p.append((p[-1][0] + math.cos(q + R.normal(0, .35)) * 22, p[-1][1] + math.sin(q + R.normal(0, .35)) * 22)) for _ in range(R.integers(5, 12))]; k.brush(p, 3.2, a=.1)
    cr = k.get(); g = np.clip(blur(np.roll(cr, 5, 1), 5) * 3, 0, 1); c = mix(c, hexc('#ffffff'), np.clip(cr * .8 + g * .28, 0, 1)); S.put(0, 0, c, a * 3 - cr * 5 + n2 * fr * 3, np.clip(.07 + fr * .5 + cr * .3 + (n1 - .5) * .1, .04, 1), k=.7); return S

def scan(name, w, h, root):
    """A photo scan unrolled: u around, v from the stem to the roots. root: where the roots are in its picture."""
    k = f'{WORK}/{name}_{w}.npy'
    if os.path.exists(k): return np.load(k)
    import bpy; from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    d = f'{SRC}/{name}'; J = json.load(open(d + '/m.gltf')); B = open(f"{d}/{J['buffers'][0]['uri']}", 'rb').read(); p = J['meshes'][0]['primitives'][0]
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    V, U, F = acc(p['attributes']['POSITION']).astype(float), acc(p['attributes']['TEXCOORD_0']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int); T = np.asarray(Image.open(f'{d}/textures/{name}_diff_1k.jpg').convert('RGB'), float) / 255; tr = BVHTree.FromPolygons(V.tolist(), F.tolist()); q = w // 2, h
    A3 = V[F]; ar = np.linalg.norm(np.cross(A3[:, 1] - A3[:, 0], A3[:, 2] - A3[:, 0]), axis=1); c = (A3.mean(1) * ar[:, None]).sum(0) / ar.sum(); ax = c - V[np.argmin(np.hypot(*(U - root).T))]; ax /= np.linalg.norm(ax); e1 = np.cross(ax, (0, 1, .3)); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
    uv = np.zeros((q[1], q[0], 2)); 
    for j in range(q[1]):
        th = (j + .5) / q[1] * math.pi
        for i in range(q[0]):
            a = i / q[0] * TAU; D = Vector(ax * math.cos(th) + (e1 * math.sin(a) + e2 * math.cos(a)) * math.sin(th)); o, _, f, _ = tr.ray_cast(Vector(c) + D * .5, -D)
            if f is None: uv[j, i] = uv[j, i - 1]; continue
            A, b, e = V[F[f]]; P = np.array(o); m = np.linalg.lstsq(np.stack([b - A, e - A], 1), P - A, rcond=None)[0]; uv[j, i] = U[F[f][0]] * (1 - m.sum()) + U[F[f][1]] * m[0] + U[F[f][2]] * m[1]
    X = np.clip(uv[..., 0] * 1024, 0, 1023).astype(int); Y = np.clip(uv[..., 1] * 1024, 0, 1023).astype(int); o = size(T[Y, X], w, h); np.save(k, o); return o
@sheet
def sh_onion():
    """The skin of a real onion, unrolled: yellow 0+248, red 256+248 (u around, v from the stem to the roots)."""
    S = Sheet(1024, 512); w, h = 1024, 248; o = np.clip(scan('yellow_onion', w, h, (.79, .895)), 0, 1); x, y = grid2(w, h); v = y / h; f = nz(120, w, h, 70, 1.5, 1.1); n1 = nz(121, w, h, 6, 2); l = lum(o); ve = np.exp(-((nz(122, w, h, 26, .8, 1.6) - .5) / .035) ** 2) * sstep(0, .2, v) * sstep(1, .8, v)
    c = o / (blur3(l, 60)[..., None] + .05) * .38; c = np.clip(c * (.74, .80, .85) + mix(hexc('#a8622a'), hexc('#f0c078'), n1) * .52, 0, 1); c = c * (.78 + .44 * f)[..., None]; c = mix(c, hexc('#f3d6a0'), sstep(.60, .85, nz(124, w, h, 9, 3)) * .35); c = mix(c, hexc('#6a3414'), ve * .4); e = np.clip(sstep(.10, .0, v) + sstep(.93, 1, v), 0, 1); c = mix(c, ramp(f, (0, '#5b3a1c'), (1, '#c9a26a')), e * .8); hh = (l - blur3(l, 12)) * 14 + f * 1.6 + ve * 1.5
    S.put(0, 0, c, hh, np.clip(.30 + (1 - f) * .15 + e * .4 + (n1 - .5) * .2, .1, 1)); g = level(lum(c)); r = ramp(np.clip(.46 + (g - .5) * .30 + (n1 - .5) * .32 + (f - .5) * .26, 0, 1), (0, '#3a1420'), (.35, '#6a2739'), (.6, '#8f4152'), (.82, '#b5727a'), (1, '#dfbcae')); r = mix(r, hexc('#efd6d0'), np.exp(-((nz(123, w, h, 34, .8, 1.6) - .5) / .02) ** 2) * .28 * sstep(0, .2, v)); r = mix(r, ramp(f, (0, '#5b3a2a'), (1, '#cdae84')), e * .8); S.put(0, 256, r, hh, np.clip(.26 + (1 - f) * .15 + e * .4 + (n1 - .5) * .2, .1, 1)); return S
def blur3(a, s):
    h, w = a.shape; n = max(h, w); p = np.pad(a, ((0, 0), (0, 0))) if h == w else np.concatenate([a, a[::-1]] * (n // h // 2 + 1))[:n, :n] if h * 2 <= n else np.concatenate([a, a[::-1]])[:n]; return blur(p, s)[:h, :w]

def cobalt(line, wash, w, h, seed, base=None):
    """Blue brush work under a glaze: line and wash 0..1. The ink pools and thins, the glaze is a little green."""
    n1, n2, n3 = nz(seed, w, h, 5, 5 * h / w), nz(seed + 1, w, h, 40, 40 * h / w, 1.3), nz(seed + 2, w, h, 3, 3 * h / w); g = ramp(np.clip(.5 + (n3 - .5) * .9, 0, 1), (0, '#dfe4dc'), (.5, '#ecebe1'), (1, '#f4f1e8')) if base is None else base
    t = np.clip(wash * (.32 + .55 * n1) + line * (.72 + .45 * (n1 - .3) + .25 * (n2 - .5)), 0, 1); c = ramp(t, (0, '#ffffff'), (.18, '#b9cbe2'), (.42, '#6f92c4'), (.7, '#2c559c'), (.9, '#173470'), (1, '#0f2148')); return g * (1 - np.clip(t * 6, 0, 1)[..., None] * 1) + np.clip(t * 6, 0, 1)[..., None] * c * g.mean((0, 1)) ** .3
def fish(L, W, cx, cy, R, a0, a1, w):
    """A carp swimming on an arc: body, scales, fins."""
    t = np.linspace(0, 1, 40); a = a0 + (a1 - a0) * t; q = R + w * .35 * np.sin(t * 5.5); X, Y = cx + np.cos(a) * q, cy + np.sin(a) * q; dx, dy = np.gradient(X), np.gradient(Y); l = np.hypot(dx, dy); nx, ny = -dy / l, dx / l; b = w * np.sin(np.clip(t * .93 + .05, 0, 1) * math.pi) ** .62 * (1 - .42 * t)
    out = np.concatenate([np.stack([X + nx * b, Y + ny * b], 1), np.stack([X - nx * b, Y - ny * b], 1)[::-1]]); W.poly(out, 150); L.line(np.concatenate([out, out[:1]]), 3)
    for i in range(9, 36, 3):
        for k in np.linspace(-.72, .72, 5): k = k + (.18 if i % 2 else -.0); px, py = X[i] + nx[i] * b[i] * k, Y[i] + ny[i] * b[i] * k; r = b[i] * .20; an = math.atan2(dy[i], dx[i]); L.line([(px + math.cos(an + z) * r, py + math.sin(an + z) * r) for z in np.linspace(-1.5, 1.5, 7)], 1.8)
    for s in (-1, 1): e = np.array([X[-1], Y[-1]]); d = np.array([dx[-1], dy[-1]]) / l[-1]; nn = np.array([nx[-1], ny[-1]]) * s; [L.brush([e, e + d * w * .7 + nn * w * (.2 + .3 * k), e + d * w * 1.7 + nn * w * (.35 + .55 * k)], 6 - k, a=.2) for k in range(3)]; W.poly([e, e + d * w * 1.9 + nn * w * 1.3, e + d * w * 1.1], 140); i = 12; f = np.array([X[i] + nx[i] * b[i] * s, Y[i] + ny[i] * b[i] * s]); nn = np.array([nx[i], ny[i]]) * s; dd = np.array([dx[i], dy[i]]) / l[i]; [L.brush([f, f + nn * w * .5 + dd * w * (.3 + .2 * k), f + nn * w * (.75 - .1 * k) + dd * w * (.7 + .3 * k)], 4, a=.2) for k in range(3)]
    i = 3; L.disc(X[i] + nx[i] * b[i] * .35, Y[i] + ny[i] * b[i] * .35, w * .13); j = 8; L.line([(X[j] + nx[j] * b[j] * z, Y[j] + ny[j] * b[j] * z) for z in np.linspace(-1, 1, 9)], 2.4)
def lotus(L, W, x, y, r, a=-math.pi / 2):
    for d in (-1.35, 1.35, -.75, .75, 0): p = petal(x, y, a + d, r * (1 - .12 * abs(d)), r * .27); W.poly(p, 170 if d else 90, True); L.line(p, r * .07, wrap=True)
    L.disc(x, y, r * .12)
@sheet
def sh_porc():
    """plate face 0,0 680; numbers 688,0 3 x 160 below each other; blank glaze 856,0 168x480; scroll 688+148; waves 840+76; fret 920+44; blue 968+24; white 996+28."""
    S = Sheet(1024, 1024); n = 680; c0 = 340; L, W = Ink(n, n), Ink(n, n)
    for r, w in ((331, 7), (318, 2.5), (232, 5), (222, 2)): L.d.ellipse([(c0 - r) * 3, (c0 - r) * 3, (c0 + r) * 3, (c0 + r) * 3], outline=255, width=int(w * 3))
    for i in range(8):                                     # the rim: lotus and leaves on a vine
        a = i / 8 * TAU; lotus(L, W, c0 + math.cos(a) * 262, c0 + math.sin(a) * 262, 42, a); b = a + TAU / 16; t = np.linspace(-1, 1, 24); L.brush(np.stack([c0 + np.cos(b + t * .30) * (275 + 22 * np.sin(t * 3.1)), c0 + np.sin(b + t * .30) * (275 + 22 * np.sin(t * 3.1))], 1), 5, a=.4); L.brush(curl(c0 + math.cos(b) * 262, c0 + math.sin(b) * 262, 17, a, 1, 1.2), 4.5); L.brush(curl(c0 + math.cos(b + .12) * 296, c0 + math.sin(b + .12) * 296, 13, a + 2, -1, 1.2), 4)
        for d in (-.13, .13): p = petal(c0 + math.cos(b) * 278, c0 + math.sin(b) * 278, b + d * 12, 30, 7); W.poly(p, 230); L.line(p, 1.6)
    fish(L, W, c0, c0, 112, .3, 2.75, 42); fish(L, W, c0, c0, 112, .3 + math.pi, 2.75 + math.pi, 42)
    for a in np.linspace(0, TAU, 15)[:-1]:                 # water plants and waves round the carp
        x, y = c0 + math.cos(a) * 190, c0 + math.sin(a) * 190; [L.line([(x + math.cos(q) * r, y + math.sin(q) * r * .8) for q in np.linspace(math.pi, TAU, 9)], 2) for r in (20, 13, 6)]
    [L.brush([(c0 + x, c0 + 26), (c0 + x * .7 + 4, c0), (c0 + x * 1.5, c0 - 30)], 4.5, a=.2) for x in (-16, -7, 2, 11, 19)]; m, ws = wob(L.get(), 200, 1.1), wob(W.get(), 200, 1.1); x, y = grid2(n, n); r = np.hypot(x - c0, y - c0) / c0; c = cobalt(m, ws, n, n, 202); c = c * (1 - .10 * sstep(.62, .68, r) * sstep(.74, .68, r))[..., None]; c = mix(c, hexc('#8a5a2c'), sstep(.975, .99, r) * .8)          # the brown mouth rim
    sc = scratches(n, n, 206, 90, 340, 340, 130, 130, 10, 50, [.4, 1.2, 2.3], .5); c = mix(c, hexc('#a9a698'), sc * .30); S.put(0, 0, c, m * -.6 + (nz(207, n, n, 6) - .5) * 5, np.clip(.10 + sc * .3 + m * .04, 0, 1), k=.35)
    for i, t in enumerate('123'):
        L, W = Ink(160, 160), Ink(160, 160); L.d.ellipse([18, 18, 462, 462], outline=255, width=18); L.d.ellipse([48, 48, 432, 432], outline=255, width=6); [L.brush(curl(80 + math.cos(a) * 58, 80 + math.sin(a) * 58, 8, a, 1, 1), 2.6) for a in np.linspace(0, TAU, 11)[:-1]]; L.text(80, 78, '一二三'[i], 78, fat=2.4) if 0 else L.text(80, 78, t, 92, fat=3); S.put(688, i * 164, cobalt(wob(L.get(), 210 + i, .9), W.get(), 160, 160, 214 + i), None, .12)
    S.put(856, 0, cobalt(np.zeros((480, 168)), np.zeros((480, 168)), 168, 480, 220), (nz(221, 168, 480, 3) - .5) * 4, .1, k=.3)
    w, h = 1024, 148; L, W = Ink(w, h), Ink(w, h); L.line([(0, 6), (w, 6)], 3.5).line([(0, 142), (w, 142)], 3.5); X = np.linspace(-20, w + 20, 200); L.line(np.stack([X, 74 + 34 * np.sin(X / 256 * TAU)], 1), 5)
    for i in range(8):
        x = i * 128 + 64; u = 1 if i % 2 else -1; lotus(L, W, x, 74 + u * 24, 38, -math.pi / 2 * u); L.brush(curl(x + 44, 74 - u * 30, 17, 1.5 * u, u, 1.3), 4.5, wrap=True); L.brush(curl(x - 42, 74 - u * 34, 13, 1.5, -u, 1.2), 4, wrap=True)
        for d in (-.9, .2, 1.2): p = petal(x + 62, 74 + 6 * d, d * u, 32, 7); W.poly(p, 230, True); L.line(p, 1.6, wrap=True)
    S.put(0, 688, cobalt(wob(L.get(), 230, 1.), wob(W.get(), 230, 1.), w, h, 232), (nz(233, w, h, 9, 2) - .5) * 4, .11, k=.35)
    h = 76; L, W = Ink(w, h), Ink(w, h)
    for r_ in range(4):
        for i in range(-1, 33): x = i * 32 + (r_ % 2) * 16; y = 22 + r_ * 18; [L.d.ellipse([(x - q) * 3, (y - q) * 3, (x + q) * 3, (y + q) * 3], fill=v) for q, v in ((16, 255), (13.4, 0), (10, 255), (7.6, 0), (4, 255))]
    S.put(0, 840, cobalt(wob(L.get(), 240, .8), W.get(), w, h, 242), None, .11); h = 44; L, W = Ink(w, h), Ink(w, h)
    for i in range(32): x = i * 32; L.line([(x + 2, 38), (x + 2, 6), (x + 26, 6), (x + 26, 29), (x + 11, 29), (x + 11, 16), (x + 18, 16)], 3.4); L.line([(x + 2, 38), (x + 34, 38)], 3.4)
    S.put(0, 920, cobalt(wob(L.get(), 250, .7), W.get(), w, h, 252), None, .11); S.put(0, 968, cobalt(np.ones((24, w)) * .9, np.ones((24, w)), w, 24, 253), None, .1); S.put(0, 996, cobalt(np.zeros((28, w)), np.zeros((28, w)), w, 28, 256), None, .12); return S

def paper(w, h, seed, cols, dirt='#6b4a2a'):
    p = level(lum(photo('Paper001')))[:h, :w]; n1, n2 = nz(seed, w, h, 4), nz(seed + 1, w, h, 12); x, y = grid2(w, h); e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); c = ramp(np.clip(.5 + (n1 - .5) * .9 + (p - .5) * .25, 0, 1), *cols); return mix(c, hexc(dirt), np.clip(sstep(9, 0, e + (n2 - .5) * 10) * .5 + sstep(.68, .8, n2) * .25, 0, 1)), p
@sheet
def sh_jar():
    """brown jar 0+232 (u once round, the label is at the front; v from the neck to the foot); green jar 236+168; red cloth 408+56; rope 468+20; cork 492+20; the two lids seen from above 0,516 and 192,516, 188 square."""
    S = Sheet(1024, 704); w, h = 1024, 232; x, y = grid2(w, h); v = y / h; n1, n2, n3 = nz(300, w, h, 6, 2), nz(301, w, h, 60, 14, 1.1), nz(302, w, h, 24, .6, 1.3); drip = .80 + (nz(303, w, h, 9, .3, 2.4) - .5) * .30; gl = sstep(drip + .008, drip - .008, v); roll = np.exp(-((v - drip + .02) / .018) ** 2) * gl
    t = np.clip(.42 + (n1 - .5) * .7 + (n3 - .5) * .75 + (n2 - .5) * .25 - v * .12, 0, 1); g = ramp(t, (0, '#0e0705'), (.35, '#2f150a'), (.6, '#6e3312'), (.82, '#a9602a'), (1, '#d79a52')); g = mix(g, hexc('#b9743a'), sstep(.07, .0, v) * .8); g = mix(g, hexc('#130a07'), roll * .7); hare = sstep(.62, .75, n3) * sstep(.1, .3, v) * sstep(.8, .6, v); g = mix(g, hexc('#c98f4a'), hare * .35)
    clay = ramp(np.clip(n1 * .5 + n2 * .6, 0, 1), (0, '#6d4a34'), (.5, '#a37a58'), (1, '#c9a684')); clay = clay * (1 - .3 * sstep(.95, 1, v))[..., None]; c = mix(clay, g, gl); hh = gl * 4 + roll * 5 + (n2 - .5) * (2.4 - 2 * gl); ro = .75 - gl * .62 + (n2 - .5) * .15 * (1 - gl); hh += 1.2 * np.sin(v * 150) * .6
    pw = 210; ph = 150; pc, pp = paper(pw, ph, 305, ((0, '#8e1a12'), (.5, '#b32a1c'), (1, '#c94a30'))); k = Ink(pw, ph); k.line([(9, 9), (pw - 9, 9), (pw - 9, ph - 9), (9, ph - 9), (9, 9)], 3); k.text(62, ph / 2, '老', 74, fat=2.2).text(146, ph / 2, '酒', 74, fat=2.2); m = wob(k.get(), 306, .9); pc = mix(pc, hexc('#1a0d0a'), m[..., None][..., 0] * (.80 + .2 * pp)); tear = sstep(.0, .08, np.minimum(np.minimum(*np.meshgrid(np.minimum(np.arange(pw), pw - np.arange(pw)), np.minimum(np.arange(ph), ph - np.arange(ph)))) / 50., 1) - .06 * nz(307, pw, ph, 14)); x0, y0 = 512 - pw // 2, 28
    q = tear[..., None]; c[y0:y0 + ph, x0:x0 + pw] = c[y0:y0 + ph, x0:x0 + pw] * (1 - q) + pc * q; hh[y0:y0 + ph, x0:x0 + pw] = hh[y0:y0 + ph, x0:x0 + pw] * (1 - tear) + (6 + pp) * tear; ro[y0:y0 + ph, x0:x0 + pw] = ro[y0:y0 + ph, x0:x0 + pw] * (1 - tear) + .8 * tear; S.put(0, 0, c, hh, np.clip(ro, .08, 1), k=.7)
    h = 168; x, y = grid2(w, h); v = y / h; d1 = np.zeros((h, w)); D1, D2, _ = worley(310, 420); d = np.tile(D2 - D1, (1, 2))[:h, :w]; D1, D2, _ = worley(311, 70); d_ = np.tile(D2 - D1, (1, 2))[:h, :w]; cr = np.clip(np.exp(-(d / .8) ** 2) * .5 + np.exp(-(d_ / 1.1) ** 2), 0, 1); n1, n3 = nz(312, w, h, 5, 1), nz(313, w, h, 20, .7, 1.3)
    t = np.clip(.35 + v * .35 + (n1 - .5) * .6 + (n3 - .5) * .35, 0, 1); c = ramp(t, (0, '#cfdcc2'), (.35, '#9cba9d'), (.7, '#5f8f7c'), (1, '#2f5f55')); c = mix(c, hexc('#4d3a22'), cr * .42); c = mix(c, hexc('#a5835a'), sstep(.06, 0, v) * .7); k = Ink(w, h)
    for i in range(6):                                     # lotus cut into the clay under the glaze
        X = i * 170.6 + 85; [k.brush(petal(X, 96, -math.pi / 2 + a, 62 - abs(a) * 9, 16), 2.6, a=.5) for a in (-1.2, 1.2, -.6, .6, 0)]; k.brush(curl(X + 85, 70, 22, 1.5, 1, 1.3), 3.4, wrap=True)
    m = wob(k.get(), 315, 1); c = mix(c, hexc('#2f5f52'), m * .55); foot = sstep(.93, .95, v + (n3 - .5) * .04); c = mix(c, hexc('#8a5e40'), foot); S.put(0, 236, c, -m * 3 - cr * .8 + (n1 - .5) * 3, np.clip(.12 + cr * .15 + foot * .6, 0, 1), k=.6)
    h = 56; cl = photo('crepe_satin'); cl = level(lum(np.tile(size(cl, 256, 256), (1, 4, 1))[:h])); n1 = nz(316, w, h, 12, 1); c = ramp(np.clip(n1 * .6 + cl * .4, 0, 1), (0, '#4e0d0b'), (.5, '#8f1d16'), (1, '#c4402c')); S.put(0, 408, c, cl * 1.5 + n1 * 3, .8)
    h = 20; x, y = grid2(w, h); f = (x + y * .6) / 16 % 1; d = np.sin(f * math.pi) ** .6; S.put(0, 468, ramp(nz(317, w, h, 60, 3), (0, '#7a5a32'), (1, '#d3b27c')) * (.3 + .7 * d)[..., None], d * 3, .8); co = cut('Cork002', w, 20, 4); S.put(0, 492, tone(co, (0, '#5e3f24'), (.5, '#a87d50'), (1, '#d3ad7c')), level(lum(co)) * 2, .85)
    n = 188; x, y = grid2(n, n); r = np.hypot(x - 94, y - 94) / 94; a = np.arctan2(y - 94, x - 94); co = size(photo('Cork002')[:512, :512], n, n); c = tone(co, (0, '#5e3f24'), (.45, '#a87d50'), (1, '#dab988')); st = sstep(.55, .7, nz(320, n, n, 3)); c = c * (1 - st[..., None] * (.15, .22, .3)) * (1 - .35 * sstep(.86, 1, r))[..., None]; k = Ink(n, n); k.d.ellipse([54 * 3, 54 * 3, 134 * 3, 134 * 3], outline=255, width=9); k.text(94, 93, '封', 52, fat=1); m = wob(k.get(), 321, .7); c = mix(c, hexc('#3a1a10'), m * .8); S.put(0, 516, c, level(lum(co)) * 2.5 - m * 1.5, .82)
    n1, n2 = nz(323, n, n, 4), nz(324, n, n, 12); fo = np.sin(a * 11 + (n1 - .5) * 6) * sstep(.35, .95, r) + np.sin(a * 23 + n2 * 4) * .4 * sstep(.6, 1, r); cl = level(lum(size(photo('crepe_satin'), n, n))); c = ramp(np.clip(.52 + fo * .16 + (n1 - .5) * .35 + (cl - .5) * .25, 0, 1), (0, '#4e0d0b'), (.5, '#95201a'), (1, '#cf4c36')); k = Ink(n, n); [k.brush(curl(94 + math.cos(q) * 52, 94 + math.sin(q) * 52, 13, q, 1, 1.2), 3) for q in np.linspace(0, TAU, 7)[:-1]]; k.d.ellipse([72 * 3, 72 * 3, 116 * 3, 116 * 3], outline=255, width=7); m = wob(k.get(), 325, .7); c = mix(c, hexc('#cf9a48'), m * .7); S.put(192, 516, c, fo * 3 + cl * 1.5, .78); return S

@sheet
def sh_metal():
    """gong 0,0 512; coin 520,0 240; bamboo grip 768,0 256x240; steel 520,248 504x72; burnt steel 324+72; gilt 400+44; iron 448+28; red grip 480+32."""
    S = Sheet(1024, 512); n = 512; x, y = grid2(n, n); r = np.hypot(x - 256, y - 256) / 256; an = np.arctan2(y - 256, x - 256); R = rs(400); P = []; 
    for q, k in ((.10, 6), (.20, 12), (.33, 20), (.45, 28), (.57, 36), (.70, 44), (.82, 52), (.94, 58)): P += [(256 + math.cos(a) * q * 256 + R.normal(0, 3), 256 + math.sin(a) * q * 256 + R.normal(0, 3)) for a in np.linspace(0, TAU, k + 1)[:-1] + R.uniform(0, 1)]
    d = np.full((n, n), 1e9); 
    for px, py in P: d = np.minimum(d, np.hypot(x - px, y - py))
    dent = np.clip(1 - d / 15, 0, 1) ** 1.2; pol = np.exp(-(r / .24) ** 4); n1, n2 = nz(401, n, n, 5), nz(402, n, n, 24); ph = level(lum(photo('Metal008')))[:n, :n]; tn = (nz(403, n, n, 3, 90, 1.2)[(np.clip(r, 0, 1) * 511).astype(int), ((an / TAU + .5) * 511).astype(int)] - .5)
    t = np.clip(.50 + (n1 - .5) * .3 + pol * .30 + tn * .35 + dent * .16 + (ph - .5) * .25, 0, 1); c = ramp(t, (0, '#57371a'), (.35, '#8d5d2a'), (.65, '#bd8842'), (1, '#ecc278')); pat = sstep(.56, .86, n1 * .50 + n2 * .12 + .42 * sstep(.72, 1, r) + .22 * np.exp(-((r - .315) / .025) ** 2) + .16 * np.exp(-((r - .50) / .02) ** 2)); c = mix(c, ramp(n2, (0, '#2e4a40'), (.6, '#54806c'), (1, '#8db59c')), pat * .72); gr = sum(np.exp(-((r - q) / .008) ** 2) for q in (.30, .50, .80, .90)); c = c * (1 - .5 * np.clip(gr, 0, 1))[..., None]
    S.put(0, 0, c, -dent * 7 - gr * 3 + tn * 2, np.clip(.30 + pat * .45 - pol * .12 + (n2 - .5) * .15, .1, 1), 1 - pat * .7, k=.8)
    n = 240; x, y = grid2(n, n); r = np.hypot(x - 120, y - 120) / 120; L = Ink(n, n); L.text(120, 43, '開', 46, fat=1.6).text(120, 197, '元', 46, fat=1.6).text(197, 120, '通', 46, fat=1.6).text(43, 120, '寶', 46, fat=1.6); m = blur(np.pad(L.get(), ((0, 16), (0, 16))), .8)[:n, :n]; rim = sstep(.86, .89, r); sq = np.maximum(np.abs(x - 120), np.abs(y - 120)); rim = np.maximum(rim, sstep(46, 43, sq)); up = np.maximum(rim, m); n1, n2 = nz(410, n, n, 4), nz(411, n, n, 16); w = np.clip(up * 1.1 + (n2 - .5) * .7, 0, 1)
    c = ramp(np.clip(w * .62 + (n1 - .5) * .35 + .26, 0, 1), (0, '#4a2d12'), (.35, '#9a6826'), (.65, '#dca540'), (1, '#ffe08a')); pat = sstep(.62, .78, n2 * .6 + n1 * .5) * (1 - up * .8); c = mix(c, hexc('#5c8a70'), pat * .55); S.put(520, 0, c, up * 6 + n2 * 1.2, np.clip(.32 + pat * .5 + (1 - w) * .2, .1, 1), 1 - pat * .6, k=.8)
    w, h = 256, 240; b = cut('wood_cabinet_worn_long', w, h, 1); l = level(lum(b)); d = nz(415, w, h, 3, 4); S.put(768, 0, ramp(np.clip(l * .7 + (d - .5) * .5 + .15, 0, 1), (0, '#2a1409'), (.5, '#6d3d1f'), (1, '#b07a48')), l * 2, np.clip(.35 + (d - .5) * .4, .1, 1))
    c, hh, ro, me = metal(504, 72, 420, STEEL, '#5c5148', .30); S.put(520, 248, c, hh, ro, me); c, hh, ro, me = metal(504, 72, 423, STEEL, '#3b2a1c', .34); w, h = 504, 72; v = np.linspace(0, 1, h)[:, None]; n1, n2 = nz(425, w, h, 8, 1), nz(426, w, h, 30, 5); bu = np.clip(sstep(.25, 1.05, v + (n1 - .5) * .6), 0, 1); c = c * ramp(bu, (0, '#ffffff'), (.35, '#e2b98a'), (.6, '#9a6a5a'), (.8, '#5d5f78'), (1, '#2d2624')); sp = sstep(.66, .74, n2); c = mix(c, hexc('#3a1c0c'), sp * .8 * sstep(.1, .5, v)); S.put(520, 324, c, hh + sp * 2, np.clip(ro + sp * .3 + bu * .15, 0, 1), me * (1 - sp * .7))
    c, hh, ro, me = metal(504, 44, 430, GILD, '#5a2a14', .30, False); S.put(520, 400, c, hh, ro, me); c, hh, ro, me = metal(504, 28, 433, IRON, '#5b2f18', .5, False); S.put(520, 448, c, hh, ro, me); c, hh, ro, me = lacquer(504, 32, 0, .5); S.put(520, 480, c, hh, ro, me); return S

@sheet
def sh_lacquer():
    """red wood 0+256; roof tiles 260+176; carved clouds 440+92; gilt 536+36; painted beam 576+64; stone 644+40; then tray 0,692 440x332; name board 448,692 376x150; luck 832,692 192; gold star 448,850 170; brown lacquer 626,892 398x132."""
    S = Sheet(1024, 1024); w, h = 1024, 256; c, hh, ro, me = lacquer(w, h, 1, .55, 2); S.put(0, 0, c, hh, ro, me)
    h = 176; x, y = grid2(w, h); ro_ = 16; f = x / 64 % 1; tube_ = np.clip(1 - np.abs(f - .5) / .24, 0, 1); T = np.sqrt(tube_); pan = 1 - T; row = y / 44; fr = row % 1; id_ = rs(500).uniform(0, 1, (8, 40))[np.floor(row).astype(int) % 8, np.floor(x / 64 + .0).astype(int)]; ph = level(lum(size(photo('ceramic_roof_01'), 512, 512)))[:h]; ph = np.tile(ph, (1, 2)); n1, n2 = nz(501, w, h, 8, 2), nz(502, w, h, 50, 9, 1.2); on = tube_ > 0
    t = np.clip(.25 + T * .35 + (id_ - .5) * .35 + (n1 - .5) * .45 + fr * .12 + (ph - .5) * .25, 0, 1); c = ramp(t, (0, '#0c2a22'), (.35, '#1c5a45'), (.65, '#3b8a68'), (.88, '#79b48c'), (1, '#c4dcb4')); c = c * (.35 + .65 * np.maximum(T, pan * .55 * sstep(.0, .25, np.abs(f - .5) - .24)))[..., None]; jn = np.exp(-((fr - .02) / .05) ** 2); c = c * (1 - .55 * jn)[..., None]; ms = sstep(.58, .74, n1 * .5 + n2 * .35 + (1 - T) * .28); c = mix(c, ramp(n2, (0, '#2c3a16'), (1, '#7c8a3c')), ms * .75); dr = sstep(.68, .8, n2) * T; c = mix(c, hexc('#8b7a5c'), dr * .5); S.put(0, 260, c, T * 13 - jn * 4 + ms * 2 + n2, np.clip(.16 + ms * .6 + dr * .4, 0, 1), k=.8, ao=.05)
    h = 92; L = Ink(w, h); L.line([(0, 5), (w, 5)], 5).line([(0, 87), (w, 87)], 5)
    for i in range(8):                                     # clouds cut out of the wood and gilded
        X = i * 128; [L.line(curl(X + a, b, q, s, d, 1.45), 6.5, wrap=True) for a, b, q, s, d in ((34, 50, 21, 1.6, 1), (76, 40, 24, 1.6, -1), (112, 58, 16, 1.6, -1))]; L.line([(X + 10, 74), (X + 60, 76), (X + 118, 74)], 6, wrap=True)
    m = L.get(); H = blur(np.pad(m, ((0, w - h), (0, 0))), 1.6)[:h]; c0, h0, r0, _ = lacquer(w, h, 3, .5, 2); g, gh, gr, gm = metal(w, h, 510, GILD, '#5a2414', .3, False); c = c0 * .55 * (1 - m[..., None]) + g * (.75 + .35 * H)[..., None] * m[..., None]; S.put(0, 440, c, H * 8 + gh * .3, r0 * (1 - m) + gr * m, gm * m, k=.8, ao=.08)
    c, hh, ro, me = metal(w, 36, 513, GILD, '#5a2414', .3, False); S.put(0, 536, c, hh, ro, me)
    h = 64; L, M, Q = Ink(w, h), Ink(w, h), Ink(w, h)
    for i in range(8): X = i * 128 + 64; M.poly([(X - 58, 32), (X - 40, 8), (X + 40, 8), (X + 58, 32), (X + 40, 56), (X - 40, 56)]); L.line([(X - 58, 32), (X - 40, 8), (X + 40, 8), (X + 58, 32), (X + 40, 56), (X - 40, 56), (X - 58, 32)], 2.6); [Q.poly(petal(X, 32, a, 20, 7)) for a in np.linspace(0, TAU, 9)[:-1]]; L.disc(X, 32, 5); [L.brush(curl(X + s * 36, 32, 9, 0, s, 1.2), 2.6) for s in (-1, 1)]
    n1 = nz(520, w, h, 9, 1); fl = level(lum(cut('PaintedWood001', w, h, 2))); a = ramp(n1, (0, '#123a34'), (1, '#2f7160')); b = ramp(n1, (0, '#142a55'), (1, '#33589a')); c = mix(mix(a * (1 - M.get()[..., None]) + b * M.get()[..., None], hexc('#d9cfae'), Q.get() * .9), hexc('#c99a44'), L.get()); wr = sstep(.62, .8, 1 - fl) * .8; c = mix(c, hexc('#5a3a24'), wr); S.put(0, 576, c, L.get() * 2 - wr * 2, np.clip(.45 + wr * .3, 0, 1))
    h = 40; n1, n2 = nz(525, w, h, 8, 1), nz(526, w, h, 90, 6, 1); S.put(0, 644, mix(ramp(np.clip(n1 * .6 + n2 * .4, 0, 1), (0, '#5f5c52'), (.5, '#8f8b7e'), (1, '#bdb8a8')), hexc('#5c6b3a'), sstep(.6, .75, n1) * .6), n2 * 3, .8)
    # the tray: dark lacquer, a worn gold lotus pond
    w, h = 440, 332; x, y = grid2(w, h); L, W = Ink(w, h), Ink(w, h); [L.line([(a, a), (w - a, a), (w - a, h - a), (a, h - a), (a, a)], b) for a, b in ((26, 3), (34, 1.4))]
    for X, Y, r, a in ((140, 190, 52, -1.75), (300, 130, 44, -1.35), (225, 250, 30, -1.6)): [(W.poly(p, 200 if abs(d) > .5 else 120), L.line(p, 2.2)) for d in (-1.35, 1.35, -.75, .75, 0) for p in [petal(X, Y, a + d, r * (1 - .1 * abs(d)), r * .27)]]; L.brush([(X, Y + 4), (X + 10, Y + 44), (X - 4, h - 38)], 4, a=.5)
    for X, Y, r in ((330, 238, 46), (76, 104, 36), (232, 84, 28), (390, 150, 22)): p = [(X + math.cos(a) * r, Y + math.sin(a) * r * .55) for a in np.linspace(.25, TAU - .15, 30)] + [(X, Y)]; W.poly(p, 150); L.line(p + [p[0]], 2); [L.line([(X, Y), (X + math.cos(a) * r * .9, Y + math.sin(a) * r * .5)], 1.2) for a in np.linspace(.4, 5.9, 9)]
    for i in range(9): X = 50 + i * 42; [L.line([(X + math.cos(q) * r, h - 48 + math.sin(q) * r * .5) for q in np.linspace(math.pi, TAU, 9)], 1.5) for r in (17, 11)]
    m, ws = wob(L.get(), 530, .8), wob(W.get(), 530, .8); wear = sstep(.50, .78, nz(531, w, h, 5)); sc = scratches(w, h, 532, 160, 220, 166, 110, 80, 10, 70, [.3, .9, 2.4, 0], .6); gd = np.clip(m + ws * .45, 0, 1) * (1 - .45 * wear); c0, h0, r0, _ = lacquer(w, h, 2, .35); dk = c0 * (.86, .62, .60) + .01; g, gh, gr, gm = metal(w, h, 533, GILD, '#4a2010', .32, False); c = dk * (1 - gd[..., None]) + g * gd[..., None]; c = mix(c, hexc('#8c5a42'), sc * .35); S.put(0, 692, c, m * 1.4 + h0 * .4 - sc, np.clip(.14 + wear * .10 + sc * .3 + gd * .12, 0, 1), gd * .8)
    w, h = 376, 150; c0, h0, r0, _ = lacquer(w, h, 4, .5); L = Ink(w, h); L.text(108, 76, '鑊', 108, fat=2.6).text(268, 76, '戰', 108, fat=2.6); m = wob(L.get(), 540, .7); L = Ink(w, h); L.line([(8, 8), (w - 8, 8), (w - 8, h - 8), (8, h - 8), (8, 8)], 6); b = L.get(); H = blur(np.pad(m, ((0, w - h), (0, 0))), 1.4)[:h]; g, gh, gr, gm = metal(w, h, 541, GILD, '#6a3216', .28, False); a = np.maximum(m, b); c = c0 * (.32, .26, .28) * (1 - a[..., None]) + g * 1.08 * a[..., None]; S.put(448, 692, c, H * 6 + b * 4 + h0 * .3, r0 * (1 - a) + gr * a, gm * a, k=.8)
    n = 192; pc, pp = paper(n, n, 550, ((0, '#8f1710'), (.5, '#b8291b'), (1, '#cf4a31'))); L = Ink(n, n); L.text(96, 94, '福', 118, fat=2.6); L.line([(10, 10), (182, 10), (182, 182), (10, 182), (10, 10)], 4); [L.line(curl(x_, y_, 13, a, d, 1.2), 3) for x_, y_, a, d in ((30, 30, 0, 1), (162, 30, 3.1, -1), (30, 162, 0, -1), (162, 162, 3.1, 1))]; m = wob(L.get(), 552, .8); g, gh, gr, gm = metal(n, n, 553, GILD, '#6a2a14', .3, False); S.put(832, 692, pc * (1 - m[..., None]) + g * m[..., None], pp + m * 2, .6 - .3 * m, gm * m)
    n = 170; L = Ink(n, n); L.d.ellipse([15, 15, 495, 495], outline=255, width=16); [L.poly(petal(85, 85, a, 62, 14)) for a in np.linspace(0, TAU, 9)[:-1]]; L.disc(85, 85, 14); m = wob(L.get(), 560, .7); H = blur(np.pad(m, ((0, 6), (0, 6))), 1.4)[:n, :n]; c0, h0, r0, _ = lacquer(n, n, 5, .5); g, gh, gr, gm = metal(n, n, 561, GILD, '#5a2414', .3, False); S.put(448, 850, c0 * .88 * (1 - m[..., None]) + g * (.75 + .35 * H)[..., None] * m[..., None], H * 7, r0 * (1 - m) + gr * m, gm * m, k=.8)
    c0, h0, r0, _ = lacquer(398, 132, 6, .4); S.put(626, 892, c0 * (.50, .36, .34) + .012, h0, r0); return S

@sheet
def sh_lantern():
    """silk 0+184 (top to bottom, four panels with a flower); tassel 188+36; gilt 228+28. The light inside is in its own picture."""
    S = Sheet(512, 256); w, h = 512, 184; x, y = grid2(w, h); v = y / h; cl = level(lum(np.tile(size(photo('crepe_satin'), 256, 256), (1, 2, 1))[:h])); n1, n2 = nz(600, w, h, 5, 2), nz(601, w, h, 50, 18, 1.1); g = np.exp(-((v - .55) / .27) ** 2); L = Ink(w, h)
    for i in range(4):
        X = i * 128 + 64; [L.poly(petal(X, 104, -math.pi / 2 + a, 34 - abs(a) * 5, 9), 210) for a in (-1.3, 1.3, -.65, .65, 0)]; [L.brush(curl(X + s * 30, 128, 13, 1.5, s, 1.2), 3.4) for s in (-1, 1)]; L.brush([(X - 40, 142), (X, 134), (X + 40, 142)], 4)
    [L.line([(0, q), (w, q)], b) for q, b in ((20, 3), (27, 1.4), (164, 3), (157, 1.4))]; m = wob(L.get(), 602, .8); rib = np.exp(-(((x / 32 + .0) % 1 - .5) * 32 / 1.6) ** 2); rib2 = np.exp(-(((y / 11.5) % 1 - .5) * 11.5 / .9) ** 2)
    c = ramp(np.clip(.34 + g * .30 + (n1 - .5) * .35 + (cl - .5) * .12 + (n2 - .5) * .12, 0, 1), (0, '#4f0c0a'), (.35, '#8e1a12'), (.7, '#c23a20'), (1, '#e0703a')); c = mix(c, hexc('#d2a04a'), m * .75) * (1 - .55 * rib - .16 * rib2)[..., None]; S.put(0, 0, c, rib * 4 + rib2 * 1.2 + cl * .5, .62)
    S.E = np.zeros((256, 512, 3)); e = np.clip(g * (.75 + .5 * (n1 - .5) + .2 * (cl - .5)), 0, 1); E = ramp(e, (0, '#1a0201'), (.3, '#5e0f06'), (.65, '#c4451a'), (1, '#ffac54')) * (1 - .72 * rib - .22 * rib2 - .45 * m)[..., None]; S.E[:h] = E
    h = 36; x, y = grid2(w, h); f = nz(605, w, h, 90, .8, 1.1); S.put(0, 188, ramp(np.clip(f * .9 + .05, 0, 1), (0, '#3d0a08'), (.5, '#8f1d14'), (1, '#c9482c')), f * 5, .7); c, hh, ro, me = metal(512, 28, 606, GILD, '#5a2414', .3, False); S.put(0, 228, c, hh, ro, me); return S

@sheet
def sh_chili():
    """red skin 0+116 (u round, v from the stem to the tip); green stem 120+44; ginger 168+88."""
    S = Sheet(512, 256); w, h = 512, 116; x, y = grid2(w, h); v = y / h; n1, n2, n3 = nz(620, w, h, 4, 2), nz(621, w, h, 14, .8, 1.4), nz(622, w, h, 60, 14, 1); c = ramp(np.clip(.34 + (n1 - .5) * .55 + (n2 - .5) * .45 + (n3 - .5) * .08 + .22 * sstep(.2, 0, v), 0, 1), (0, '#430605'), (.35, '#8f0f0b'), (.65, '#bf2413'), (.88, '#d9502a'), (1, '#e58a45')); wr = np.exp(-((n2 - .5) / .03) ** 2); c = c * (1 - .28 * wr)[..., None]; S.put(0, 0, c, (n2 - .5) * 9 - wr * 1.5 + n3 * .6, np.clip(.17 + (n3 - .5) * .12 + wr * .08, 0, 1), k=.7)
    h = 44; g = nz(625, w, h, 40, 1, 1.2); S.put(0, 120, ramp(g, (0, '#2c4416'), (.5, '#5d7f2c'), (1, '#a3b35a')), g * 4, .45); h = 88; x, y = grid2(w, h); n1, n2 = nz(626, w, h, 6, 1), nz(627, w, h, 50, 6, 1.1); ri = np.exp(-((((y + 5 * n1) / 22) % 1 - .5) / .06) ** 2); c = ramp(np.clip(n1 * .6 + n2 * .4, 0, 1), (0, '#7d5a30'), (.5, '#b88e55'), (1, '#e0c08a')); S.put(0, 168, c * (1 - .4 * ri)[..., None], n2 * 2 - ri * 3, .6); return S

def show(out, names):
    ims = []
    for n in names or SHEETS:
        s = SHEETS[n](); print(n, s.w, s.h, s.save(n) // 1024, 'KB'); im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); k = im(np.concatenate([s.C, s.N, np.repeat(np.stack([s.R, s.M], -1).mean(-1, keepdims=True), 3, -1)], 1)); ims.append(k.resize((1800, 1800 * k.height // k.width), Image.LANCZOS))
    t = Image.new('RGB', (1800, sum(i.height for i in ims))); y = 0
    for i in ims: t.paste(i, (0, y)); y += i.height
    t.save(out, quality=88)

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(WORK, exist_ok=True)
    fetch() if a[0] == 'get' else show(a[1], a[2:])
