"""WOK WARS: the pictures of the landscape (ground, sky, leaves, water), made from CC0 photos.

The sources are listed in art/wok/sources-nature.md and are not in the repo:
  python art/wok/nature.py fetch  SRC            download them into the folder SRC
  python art/wok/nature.py ground SRC            ground_c.webp, ground_n.webp   eight layers of 512, one below the other
  python art/wok/nature.py leaves SRC            SRC/leaf.webp: sixteen cards of leaves and grass; mountain.py puts it in mountain.pack
  python art/wok/nature.py water                 water.webp                     ripples (red, green) and foam (blue)
  python art/wok/nature.py sky    SRC            sky.webp                       the upper half of the sky, the sun at SUN (needs bpy)
  python art/wok/nature.py puffs  SRC            puffs.webp                     four clouds out of the same photo (needs bpy)
  python art/wok/nature.py peaks  SRC            peaks.webp                     misty mountains round the horizon (needs bpy, a few minutes)
"""
import glob, json, math, os, subprocess, sys, urllib.request, zipfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../web/wok/assets/nature')
SUN_AZ, SUN_EL = 118., 48.      # degrees: to the right of the route (behind the right shoulder), and above the horizon
SKYMAX = 1.7                    # the light that white in sky.webp stands for
UA = {'User-Agent': 'Mozilla/5.0'}
ACG = ['Grass007', 'Moss001', 'Ground068', 'Rock044', 'Rock021', 'Snow010A', 'LeafSet027', 'LeafSet028', 'LeafSet013']
PHT = ['forest_leaves_02', 'leaves_forest_ground', 'grass_path_2', 'chinese_cedar_bark', 'trident_maple_bark', 'sakura_bark', 'mossy_rock', 'japanese_stone_wall']
PHM = ['fir_tree_01', 'pine_tree_01', 'fern_02', 'grass_medium_01', 'jacaranda_tree', 'island_tree_01']
SCAN = ['rock_moss_set_01', 'rock_moss_set_02', 'namaqualand_boulder_04']      # the rocks, for mountain.py

# ---------------------------------------------------------------- helpers
def get(url, to):
    if os.path.exists(to) and os.path.getsize(to): return
    os.makedirs(os.path.dirname(to), exist_ok=True); r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read(); open(to, 'wb').write(r); print(to, len(r) // 1000, 'kB')
def api(n): return json.loads(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + n, headers=UA), timeout=60).read())
def fetch(S):
    for a in ACG:
        z = f'{S}/az/{a}.zip'; get(f'https://ambientcg.com/get?file={a}_1K-JPG.zip', z); d = f'{S}/az/{a}'
        if not os.path.isdir(d):
            with zipfile.ZipFile(z) as f: [f.extract(n, d) for n in f.namelist() if n.endswith('.jpg') and '/' not in n and '..' not in n]
    for t in PHT:
        d = api(t)
        for k in ('Diffuse', 'nor_gl', 'Displacement', 'AO'): get(d[k]['1k']['jpg']['url'], f'{S}/tx/{t}_{k}.jpg')
    for m in PHM:
        for k, v in api(m).items():
            if isinstance(v, dict) and '1k' in v and any(w in k.lower() for w in ('twig', 'leaves', 'alpha', 'diffuse')) and not any(w in k.lower() for w in ('arm', 'rough', 'nor', 'disp', 'mask')): f = v['1k']; q = (f.get('png') if 'alpha' in k.lower() else f.get('jpg')) or f.get('png') or f.get('jpg'); get(q['url'], f"{S}/tw/{q['url'].split('/')[-1]}")
    for m in SCAN:
        g = api(m)['gltf']['1k']['gltf']; get(g['url'], f"{S}/mdl/{m}/{g['url'].split('/')[-1]}")
        for k, v in g['include'].items():
            if '..' not in k and ('.bin' in k or 'diff' in k): get(v['url'], f'{S}/mdl/{m}/{k}')
    get(api('kloofendal_48d_partly_cloudy_puresky')['hdri']['4k']['hdr']['url'], f'{S}/sky/k48.hdr')
def load(p, n=None, mode='RGB'): i = Image.open(p).convert(mode); i = i.resize((n, n), Image.LANCZOS) if n else i; return np.asarray(i, np.float32) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def lum(a): return a @ np.array([.3, .59, .11], np.float32)
def blur(a, s):
    """Gaussian blur that wraps round, so a tile stays a tile."""
    n, m = a.shape[:2]; f = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(m)[None] ** 2)); g = f[..., None] if a.ndim == 3 else f
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * g, axes=(0, 1))).astype(np.float32)
def noise(n, seed, lo=2, hi=24, beta=1.6):
    """Tiling cloudy noise, 0..1."""
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * n; w = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** beta, 0)
    a = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * w)); a = (a - a.mean()) / a.std(); return np.clip(a * .22 + .5, 0, 1).astype(np.float32)
def sat(a, k): l = lum(a)[..., None]; return l + (a - l) * k
def tint(a, c, k):
    """Pull a picture towards a colour but keep its light and dark."""
    c = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32); l = lum(a)[..., None]; return a + (l / max(1e-3, float(lum(c))) * c - a) * k
def level(a, mean, con=1.): l = a.mean(); return np.clip((a - l) * con + mean, 0, 1)
def flat(a, s, k): b = blur(a, s); return np.clip(a - (b - b.mean((0, 1))) * k, 0, 1)        # take out large stains that show the tile
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a) == 3 else t)
def save(im, name, q, **k): p = os.path.join(OUT, name); im.save(p, 'WEBP', quality=q, method=6, **k); print(name, im.size, os.path.getsize(p) // 1000, 'kB')

# ---------------------------------------------------------------- the ground
N = 512
def leafcut(S, name, boxes, rgb=None):
    """The single leaves of a leaf set, upright, as RGBA."""
    c = load(f'{S}/az/{name}/{name}_1K-JPG_Color.jpg'); a = load(f'{S}/az/{name}/{name}_1K-JPG_Opacity.jpg', mode='L'); h, w = a.shape; from_ = []
    for x0, y0, x1, y1, turn in boxes: from_.append(Image.fromarray((np.dstack([c, a])[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] * 255).astype(np.uint8), 'RGBA').rotate(turn, expand=True))
    return from_
def maples(S):
    g = lambda nx, ny, t: [(i / nx, j / ny, (i + 1) / nx, (j + 1) / ny, t) for j in range(ny) for i in range(nx)]
    return leafcut(S, 'LeafSet027', g(3, 3, 0)), leafcut(S, 'LeafSet028', g(4, 4, -90))
def grade(im, f): a = np.asarray(im, np.float32) / 255; a[..., :3] = np.clip(f(a[..., :3]), 0, 1); return Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA')
def stick(base, im, x, y, size, ang, wrap=0):
    """Put a leaf on a picture (RGBA); wrap: the size of a tile that goes round."""
    k = size / max(im.size); q = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS).rotate(ang, expand=True, resample=Image.BICUBIC); px, py = int(x - q.width / 2), int(y - q.height / 2)
    for dx in ((0, -wrap, wrap) if wrap else (0,)):
        for dy in ((0, -wrap, wrap) if wrap else (0,)):
            if px + dx < base.width and py + dy < base.height and px + dx + q.width > 0 and py + dy + q.height > 0: base.alpha_composite(crop0(q, px + dx, py + dy), (max(0, px + dx), max(0, py + dy)))
def crop0(q, x, y): return q.crop((max(0, -x), max(0, -y), q.width, q.height)) if x < 0 or y < 0 else q
def shadow(q, k=.55): a = np.asarray(q, np.float32).copy(); a[..., :3] = 0; a[..., 3] *= k; return Image.fromarray(a.astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(q.width * .03))
def red(R):
    """Autumn: from deep red to orange, a few gold."""
    c = ['#a8281a', '#c23a1c', '#8c1f1c', '#d0561e', '#b8301c', '#d98426'][R.integers(6)]; b = R.uniform(.62, .95); return lambda a: tint(level(a, .44, .55), c, .82) * b

def ground(S):
    ph = lambda t: (load(f'{S}/tx/{t}_Diffuse.jpg', N), load(f'{S}/tx/{t}_nor_gl.jpg', N), load(f'{S}/tx/{t}_Displacement.jpg', N, 'L'), load(f'{S}/tx/{t}_AO.jpg', N, 'L'))
    ac = lambda t: (load(f'{S}/az/{t}/{t}_1K-JPG_Color.jpg', N), load(f'{S}/az/{t}/{t}_1K-JPG_NormalGL.jpg', N), load(f'{S}/az/{t}/{t}_1K-JPG_Displacement.jpg', N, 'L'), load(f'{S}/az/{t}/{t}_1K-JPG_AmbientOcclusion.jpg', N, 'L') if os.path.exists(f'{S}/az/{t}/{t}_1K-JPG_AmbientOcclusion.jpg') else np.ones((N, N), np.float32))
    norm = lambda h: (h - h.min()) / max(1e-4, h.max() - h.min())
    def cav(h, s, k): return np.clip(1 + k * (h - blur(h, s)), .25, 1.35)           # crevices dark, edges light: simple shading has no bumps
    L = []
    def add(c, n, h, ao, k=1.2, s=5): h = norm(h); c = c * (.45 + .55 * ao[..., None]) * cav(h, s, k)[..., None]; L.append((c, n, h))
    # 0 meadow: a photo of real grass with moss in it, over the denser green one
    g, gn, gh, ga = ac('Grass007'); m, mn, mh, ma = ac('Moss001'); t = sstep(.42, .62, noise(N, 3, 2, 9))
    add(mix(tint(level(flat(g, 30, .8), .37, .9), '#718a35', .55), tint(level(flat(m, 30, .8), .37, .85), '#73893c', .5), t * .85), mix(gn, mn, t), mix(norm(gh), norm(mh), t), np.minimum(ga, ma * .4 + .6), 1.0)
    # 1 forest floor
    c, n, h, a = ph('forest_leaves_02'); add(sat(tint(flat(c, 40, .7), '#7a6a35', .25), .82) * .86, n, h, a, 1.3)
    # 2 earth with moss: the sides of the terraces, the banks
    c, n, h, a = ac('Ground068'); add(sat(tint(flat(c, 40, .5), '#6d5a32', .3), .8) * .95, n, h, a, 1.4)
    # 3 rock
    c, n, h, a = ac('Rock044'); add(sat(flat(c, 60, .6), .72) * 1.02, n, h, a, 1.5, 7)
    # 4 maple leaves on dark earth
    c, n, h, a = ph('leaves_forest_ground'); R = np.random.default_rng(5); base = Image.fromarray((np.dstack([np.clip(tint(c, '#6b3a20', .5) * .55, 0, 1), np.ones((N, N))]) * 255).astype(np.uint8), 'RGBA')
    A, B = maples(S); deep = np.zeros((N, N), np.float32)
    for i in range(1000): q = grade((A + B)[R.integers(len(A + B))], red(R)); x, y = R.uniform(0, N, 2); s = R.uniform(30, 52); r = R.uniform(0, 360); stick(base, shadow(q), x + 2, y + 3, s, r, N); stick(base, q, x, y, s, r, N)
    c = np.asarray(base, np.float32)[..., :3] / 255; h = norm(blur(lum(c), .8)); gx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * 1.1; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 1.1; z = np.ones_like(gx); l = np.sqrt(gx * gx + gy * gy + 1); add(c, np.dstack([gx / l, gy / l, z / l]) * .5 + .5, h, np.ones((N, N), np.float32), .5)
    # 5 snow
    c, n, h, a = ac('Snow010A'); add(tint(level(c, .86, .5), '#e6edf6', .7), n, h, a * .5 + .5, .55, 9)
    # 6 pale limestone of the hot springs
    c, n, h, a = ac('Rock021'); c = level(sat(tint(np.rot90(c), '#d9cdb0', .55), .8), .70, .95); r90 = np.rot90(n).copy(); r90[..., 0], r90[..., 1] = 1 - np.rot90(n)[..., 1], np.rot90(n)[..., 0]; add(c, r90, np.rot90(h), np.rot90(a), 1.0, 8)
    # 7 dry golden grass with gravel: the summit
    c, n, h, a = ph('grass_path_2'); q = tint(level(flat(m, 30, .8), .42, .9), '#b08a42', .75); t = sstep(.4, .6, noise(N, 8, 2, 10)) * .8; add(mix(tint(c, '#b39a6a', .35) * 1.0, q, t), mix(n, mn, t), mix(norm(h), norm(mh), t), a, 1.1)
    C = np.concatenate([np.clip(c, 0, 1) for c, _, _ in L]); M = np.concatenate([np.dstack([n[..., 0], n[..., 1], h]) for _, n, h in L])
    save(img(C), 'ground_c.webp', 80); save(img(M), 'ground_n.webp', 80); img(np.concatenate([np.concatenate([L[i][0] for i in r], 1) for r in ((0, 1, 2, 3), (4, 5, 6, 7))])).save(os.path.join(S, 'ground.jpg'), quality=90)

# ---------------------------------------------------------------- leaves
Q = 640            # a card is drawn at this size, and becomes 256
def cutout(S, name, box, turn=0, dark=0):
    c = load(f'{S}/tw/{name}_diff_1k.jpg'); a = load(f'{S}/tw/{name}_alpha_1k.png', 1024, 'L'); x0, y0, x1, y1 = box
    if dark: a = a * sstep(dark, dark * 1.7, lum(c))
    return Image.fromarray((np.dstack([c, a])[y0:y1, x0:x1] * 255).astype(np.uint8), 'RGBA').rotate(turn, expand=True)
def card(): return Image.new('RGBA', (Q, Q), (0, 0, 0, 0))
def stem(im, pts, w0, w1, col):
    """A twig: a line that gets thinner."""
    d = ImageDraw.Draw(im); n = len(pts) - 1
    for i in range(n):
        w = w0 + (w1 - w0) * i / n; k = 1 + .25 * math.sin(i * 2.1); d.line([pts[i], pts[i + 1]], fill=tuple(int(v * k) for v in col) + (255,), width=max(1, int(w))); x, y = pts[i + 1]; d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=tuple(int(v * k) for v in col) + (255,))
def curve(a, b, c, n=14): return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]) for t in np.linspace(0, 1, n)]
def heap(pics, colour, n, size, seed, R0=.40, sy=.9, twig=(70, 45, 35), lay=5):
    """A bunch of leaves: dark ones at the back, light ones on top."""
    R = np.random.default_rng(seed); im = card()
    for k in range(9): a = R.uniform(0, 6.28); r = R.uniform(.5, .95) * R0 * Q; stem(im, curve((Q * .5, Q * .55), (Q * .5 + math.cos(a) * r * .5, Q * .5 + math.sin(a) * r * .3), (Q * .5 + math.cos(a) * r, Q * .5 + math.sin(a) * r * sy)), 7, 2, twig)
    for l in range(lay):
        u = l / (lay - 1); light = .42 + .66 * u ** .8
        for i in range(int(n / lay)):
            a = R.uniform(0, 6.28); r = math.sqrt(R.uniform(0, 1)) * R0 * (1.02 - .22 * u) * (1 + .16 * math.sin(a * 3 + seed) + .1 * math.sin(a * 7)); x, y = Q * (.5 + math.cos(a) * r), Q * (.5 + math.sin(a) * r * sy - .03 * u)
            top = 1.12 - .32 * (y / Q); f = colour(R); q = grade(pics[R.integers(len(pics))], lambda c: f(c) * light * top); ang = math.degrees(math.atan2(-(math.sin(a)), math.cos(a))) - 90 + R.uniform(-50, 50); s = size * R.uniform(.75, 1.2); stick(im, shadow(q, .45), x + 3, y + 6, s, ang); stick(im, q, x, y, s, ang)
    return im
def flower(R):
    """A plum blossom, painted: five petals, light at the edge, deeper at the heart."""
    n = 120; y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1 + 1 / n; r = np.hypot(x, y); t = np.arctan2(y, x); a = np.zeros((n, n)); c = np.zeros((n, n, 3)); sh = R.uniform(.9, 1.); e, h = np.array([1., .90, .925]) * sh, np.array([.90, .50, .62]) * sh; sq = R.uniform(.55, 1)
    for k in range(5):
        p = k * 6.283 / 5 + R.uniform(-.1, .1); u = x * math.cos(p) + y * math.sin(p); v = -x * math.sin(p) + y * math.cos(p); d = np.hypot((u - .52) / .46, v / .40); m = d < 1; w = np.clip(u / .95, 0, 1)[..., None]; sd = 1 - .16 * np.clip((d[..., None] - .55) / .45, 0, 1) ** 2 - .10 * (k % 2); c[m] = ((h + (e - h) * w ** .75) * sd)[m]; a[m] = 1
    m = r < .13; c[m] = (.78, .30, .38)
    for k in range(9): p = R.uniform(0, 6.28); q = R.uniform(.18, .34); m = np.hypot(x - math.cos(p) * q, y - math.sin(p) * q) < .045; c[m] = (.98, .80, .35)
    return Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255).astype(np.uint8), 'RGBA').resize((n, int(n * sq)), Image.LANCZOS)
def blades(seed, n, h, col, spread=.36, w=9, bend=.5, tips=None, base=None):
    """Tall grass: bent blades from one foot, dark below and light at the tips."""
    R = np.random.default_rng(seed); im = card(); d = ImageDraw.Draw(im)
    if base is not None: [stick(im, base, Q * (.5 + R.uniform(-.24, .24)), Q * .95, Q * R.uniform(.25, .4), R.uniform(-12, 12)) for _ in range(5)]
    for i in range(n):
        u = i / n; x0 = Q * (.5 + R.uniform(-1, 1) * spread * .55); H = Q * h * R.uniform(.55, 1.) ; lean = (x0 / Q - .5) * 1.5 + R.uniform(-.32, .32); p = curve((x0, Q - 2), (x0 + lean * H * .3, Q - H * .75), (x0 + lean * H * (.5 + bend * .6), Q - H * (1 - bend * R.uniform(0, .45))), 16); c0 = np.array(col[R.integers(len(col))], float) * (.55 + .5 * u); W = w * R.uniform(.7, 1.25)
        if tips and R.uniform() < .3: q = tips[R.integers(len(tips))]; stem(im, p, 4, 2, tuple(c0 * .9)); stick(im, q, p[-1][0], max(q.height * .1, p[-1][1]), Q * .24, -math.degrees(math.atan2(p[-1][0] - p[-4][0], p[-4][1] - p[-1][1]))); continue
        for k in range(15): t = k / 15; ww = W * (1 - t) ** .6 * (.6 + .8 * min(1, t * 4)); (ax, ay), (bx, by) = p[k], p[k + 1]; g = c0 * (.38 + .82 * t); d.polygon([(ax - ww / 2, ay), (ax, ay), (bx, by), (bx - ww * .45, by)], fill=tuple(int(min(255, v * .82)) for v in g) + (255,)); d.polygon([(ax, ay), (ax + ww / 2, ay), (bx + ww * .45, by), (bx, by)], fill=tuple(int(min(255, v * 1.08)) for v in g) + (255,))
    return im
def bough(pics, f, seed, n=8, size=.62, w=.40):
    """A branch of needles from the foot of the card to its top, twigs to both sides."""
    R = np.random.default_rng(seed); im = card(); stem(im, curve((Q * .5, Q - 2), (Q * (.5 + R.uniform(-.04, .04)), Q * .5), (Q * .5, Q * .1)), 13, 3, (74, 54, 40))
    for l in range(2):
        for i in range(n):
            t = i / (n - 1); y = Q * (.90 - .66 * t); L = Q * size * (1 - .52 * t) * (.95 if l else 1.05)
            for s in (-1, 1): a = 62 - 30 * t + R.uniform(-9, 9); k = L * .42; q = grade(pics[R.integers(len(pics))], lambda c: f(c) * (.62 + .46 * l) * R.uniform(.86, 1.12)); stick(im, q, Q * .5 + s * math.sin(math.radians(a)) * k, y - math.cos(math.radians(a)) * k, L, -s * a)
    q = grade(pics[0], f); stick(im, q, Q * .5, Q * .2, Q * .36, 0); return im
def tufts(pics, f, n, size, seed):
    """Needles that all point up and out, as on the crown of an old pine."""
    R = np.random.default_rng(seed); im = card(); P = []
    for i in range(n): u = R.uniform(-1, 1); v = R.uniform(0, 1); P.append((v, u))
    for k in range(6): a = math.radians(-70 + 28 * k); stem(im, curve((Q * .5, Q * .96), (Q * (.5 + math.sin(a) * .2), Q * .74), (Q * (.5 + math.sin(a) * .42), Q * (.62 - .2 * math.cos(a)))), 10, 3, (78, 56, 42))
    for v, u in sorted(P): x = Q * (.5 + u * .40 * (1 - .25 * v)); y = Q * (.36 + .44 * v + .14 * u * u); q = grade(pics[R.integers(len(pics))], lambda c: f(c) * (.60 + .55 * v) * R.uniform(.88, 1.1)); stick(im, q, x, y, Q * size * R.uniform(.8, 1.15), -u * 48 + R.uniform(-22, 22))
    return im
def snowy(im, seed, k=.62):
    """Snow on what faces up: thick on top, broken below."""
    a = np.asarray(im, np.float32) / 255; al = a[..., 3]; n = noise(Q, seed, 5, 60, 1.1); b = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), np.float32) / 255; sh = np.roll(b, 14, 0); up = np.clip(b - .55 * sh + .35, 0, 1); m = sstep(1 - k - .14, 1 - k + .12, n * .55 + up * .5 + lum(a[..., :3]) * .55)
    w = np.array([.90, .93, .98]) * (.80 + .22 * n)[..., None]; a[..., :3] = a[..., :3] * (1 - m[..., None]) + w * m[..., None]; a[..., 3] = np.maximum(al, sstep(.45, .62, b) * m); return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGBA')
def leaves(S):
    A, B = maples(S); up = lambda v, s=.8, c='#6c8c36', k=.4: (lambda a: np.clip(tint(sat(a, s) * v, c, k), 0, 1))
    fir = [cutout(S, 'fir_tree_01_twig', b) for b in ((320, 411, 658, 795), (653, 457, 978, 850), (667, 36, 960, 380))]; pin = [cutout(S, 'pine_tree_01_twig', (30, 40, 225, 455)), cutout(S, 'pine_tree_01_twig', (660, 340, 965, 535), 75)]
    nar = [q.resize((int(q.width * .44), q.height), Image.LANCZOS) for q in leafcut(S, 'LeafSet013', [(.20 + .0, .06, .27, .84, 0), (.32, .06, .42, .88, 0), (.49, .08, .60, .88, 0)])]; jac = [cutout(S, 'jacaranda_tree_leaves', (160, 30, 1012, 510), 100), cutout(S, 'jacaranda_tree_leaves', (240, 600, 1023, 1010), 262)]
    frond = [cutout(S, 'fern_02', (80, 100, 240, 975)), cutout(S, 'fern_02', (315, 20, 465, 790)), cutout(S, 'fern_02', (725, 105, 865, 920))]; seed = [cutout(S, 'grass_medium_01', (506, 290, 606, 630), 0, .16), cutout(S, 'grass_medium_01', (670, 290, 735, 580), 0, .16)]; foot = cutout(S, 'grass_medium_01', (200, 755, 515, 905), 0, .10)
    R = np.random.default_rng(2); F = [flower(R) for _ in range(6)]; pink = lambda R: (lambda b, k: (lambda c: tint(c, '#eaa9bd', k) * b))(R.uniform(.84, 1.02), R.uniform(0, .5))
    def bam(sd):
        R = np.random.default_rng(sd); im = card(); G = ['#5f8436', '#4f7a32', '#7d9640', '#416c2e']
        for l in range(3):
            for b in range(6):
                a0 = math.radians(-78 + 31 * b + R.uniform(-9, 9)); r = Q * R.uniform(.24, .34); e = (Q * .5 + math.sin(a0) * r, Q * .62 - math.cos(a0) * r * 1.15); stem(im, curve((Q * .5, Q * .98), (Q * .5 + math.sin(a0) * r * .3, Q * .7), e), 5, 2, (96, 112, 52))
                for j in range(5): t = R.choice([-1, 1]) * R.uniform(48, 165) * (.75 if j else .2) + math.degrees(a0) * .35; q = grade(nar[R.integers(3)], (lambda c, g=G[R.integers(4)], v=(.46 + .19 * l) * R.uniform(.85, 1.15): tint(level(c, .46, .6), g, .85) * v)); s = Q * R.uniform(.26, .38); stick(im, q, e[0] + math.sin(math.radians(t)) * s * .42, e[1] - math.cos(math.radians(t)) * s * .42 + 6, s, -t)
        return im
    def fan(sd):
        R = np.random.default_rng(sd); im = card()
        for i, t in enumerate((-74, 74, -56, 58, -36, 38, -16, 20, 2)): u = i / 8; q = grade(frond[R.integers(3)], lambda c: tint(c, '#6d8a36', .45) * (.78 + .75 * u)); s = Q * (.62 + .24 * (1 - abs(t) / 80)); a = math.radians(t); stick(im, q, Q * .5 + math.sin(a) * s * .45, Q * .97 - math.cos(a) * s * .47, s, -t)
        return im
    needle, bough_c = up(1.2, .85, '#46683a', .6), up(1.15, .85, '#3f6a3a', .5)
    leaf_c = lambda R: (lambda b, g: (lambda c: tint(level(c, .42, .7), g, .7) * b))(R.uniform(.72, 1.05), ['#6f8f36', '#557b30', '#86a044'][R.integers(3)])
    pA, pB = bough(fir, bough_c, 4), tufts(pin, needle, 46, .46, 6)
    C = [heap(A + B, red, 150, Q * .20, 11), heap(A + B, red, 90, Q * .22, 12, .38), heap(F, pink, 260, Q * .105, 13, .41, .85, (72, 48, 46)), heap(F, pink, 150, Q * .11, 14, .40, .7, (72, 48, 46)),
         pA, pB, snowy(pA, 3, .17), snowy(pB, 5, .20), bam(21), bam(22), heap([cutout(S, 'island_tree_01_leaves', (10, 20, 150, 400)), cutout(S, 'island_tree_01_leaves', (165, 20, 345, 400))] if os.path.exists(f'{S}/tw/island_tree_01_leaves_diff_1k.jpg') else A, leaf_c, 170, Q * .17, 15), heap(jac, leaf_c, 34, Q * .42, 16, .27),
         fan(31), blades(41, 74, .95, [(122, 146, 58), (104, 134, 50), (146, 156, 74)], .34, 11, .55, None, foot), blades(42, 90, .97, [(126, 164, 52), (148, 176, 66), (104, 148, 46)], .26, 9, .22), blades(43, 60, .98, [(150, 150, 84), (128, 142, 66), (170, 158, 98)], .34, 8, .5, seed)]
    W = Image.new('RGBA', (1024, 1024))
    for i, c in enumerate(C):
        a = np.asarray(c, np.float32) / 255; al = a[..., 3:]; pm = Image.fromarray((np.dstack([a[..., :3] * al, al]) * 255).astype(np.uint8), 'RGBA').resize((256, 256), Image.LANCZOS); p = np.asarray(pm, np.float32) / 255; al = p[..., 3]; rgb = p[..., :3] / np.maximum(al, 1e-3)[..., None]
        al[[0, -1], :] = 0; al[:, [0, -1]] = 0; w = np.where(al > .3, 1., 0.)[..., None]; col = rgb * w                       # colour runs on under the clear part, or the edges turn dark
        for s in (1, 2, 4, 8, 16, 40): b = blur(np.dstack([col, w]), s); f = (w[..., 0] < .5) & (b[..., 3] > .02); col[f] = (b[..., :3] / np.maximum(b[..., 3:], 1e-4))[f]; w[f] = 1
        al = sstep(.18, .72, al); W.paste(Image.fromarray((np.clip(np.dstack([col, al]), 0, 1) * 255).astype(np.uint8), 'RGBA'), (i % 4 * 256, i // 4 * 256))
    W.save(os.path.join(S, 'leaf.webp'), 'WEBP', quality=82, method=6, exact=True); g = Image.new('RGBA', W.size, (86, 120, 150, 255)); g.alpha_composite(W); g.convert('RGB').save(os.path.join(S, 'leaf.jpg'), quality=92)

# ---------------------------------------------------------------- water
def water():
    """Ripples as a normal (red, green) and a web of foam (blue); everything goes round."""
    n = 512; y, x = np.mgrid[0:n, 0:n] / n * 2 * np.pi; R = np.random.default_rng(3); h = np.zeros((n, n))
    for i in range(70): kx, ky = R.integers(-13, 14), R.integers(2, 16); k = math.hypot(kx, ky); h += np.sin(kx * x + ky * y + R.uniform(0, 6.28)) / k ** 1.25
    h = h / h.std(); h = np.sign(h) * np.abs(h) ** .9 + .35 * (noise(n, 4, 12, 90, .9) - .5) * 4; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.6; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.6; l = np.sqrt(gx ** 2 + gy ** 2 + 1)
    def web(cells, seed, warp):
        R = np.random.default_rng(seed); p = R.uniform(0, 1, (cells, 2)); q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); wx, wy = noise(n, seed + 1, 2, 9) - .5, noise(n, seed + 2, 2, 9) - .5; X, Y = x / 6.2832 + wx * warp, y / 6.2832 + wy * warp; d = np.full((2, n, n), 9.)
        for a, b in q: e = np.hypot(X - a, Y - b); d[1] = np.where(e < d[0], d[0], np.minimum(d[1], e)); d[0] = np.minimum(d[0], e)
        return (d[1] - d[0]) * math.sqrt(cells)
    a, b = web(46, 5, .16), web(190, 9, .08); f = np.clip(1 - a / .34, 0, 1) ** 1.3 * (.45 + .55 * np.clip(1 - b / .5, 0, 1)) + .55 * np.clip(1 - b / .3, 0, 1) * noise(n, 8, 2, 7) ; f = np.clip(f * (.5 + 1.0 * noise(n, 12, 2, 6)), 0, 1); f = blur(f, .7)
    save(img(np.dstack([-gx / l * .5 + .5, gy / l * .5 + .5, f])), 'water.webp', 84)

# ---------------------------------------------------------------- the sky
def aces(c, ex=.92):
    """What the game's renderer makes of a light value: only to look at the result here."""
    a = np.array([[.59719, .35458, .04823], [.07600, .90834, .01566], [.02840, .13383, .83777]]); b = np.array([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]]); v = (c * ex / .6) @ a.T; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); return srgb(np.clip(v @ b.T, 0, 1))
def srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def hdr(p):
    import bpy
    i = bpy.data.images.load(os.path.abspath(p)); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def shrink(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((w, h), Image.BOX)) for k in range(3)], -1)
def sky(S):
    a = hdr(f'{S}/sky/k48.hdr'); h, w = a.shape[:2]; l = lum(a); y, x = np.unravel_index(np.argmax(np.asarray(Image.fromarray(l).filter(ImageFilter.BoxBlur(4))) if 0 else l), l.shape); az, el = x / w * 360 - 180, 90 - y / h * 180
    print('the sun in the photo: %.1f degrees round, %.1f up' % (az, el)); a = np.roll(a, int(round((SUN_AZ - az) / 360 * w)), 1)[:h // 2]                 # the middle of the picture is straight ahead (-z), the right half is +x
    W, H = 3072, 768; s = shrink(np.minimum(a, 40), W, H); s = s * (.30 / np.median(lum(s))); ll = lum(s)[..., None]
    s = ll + (s - ll) * .92; s = s * np.array([1.02, 1., .95]); k = 1.05; t = lum(s)[..., None]; s = np.where(t > k, s / t * (k + (SKYMAX - k) * (1 - np.exp(-(t - k) / 1.6))), s)          # bright clouds bend towards white
    q = srgb(np.clip(s / SKYMAX, 0, 1)); r = np.random.default_rng(1).uniform(-.5, .5, q.shape) / 255; save(img(q + r), 'sky.webp', 82); img(aces(s)).save(os.path.join(S, 'sky.jpg'), quality=92); print('average of the sky', np.round(s.mean((0, 1)), 3), 'near the horizon', np.round(s[-40:].mean((0, 1)), 3))

def puffs(S):
    """Four clouds cut out of the same photo: how light they are, and how thick (alpha). They float in the sea of clouds."""
    a = hdr(f'{S}/sky/k48.hdr'); h, w = a.shape[:2]; l = lum(a); az = np.unravel_index(np.argmax(l), l.shape)[1] / w * 360 - 180; a = np.roll(a, int(round((SUN_AZ - az) / 360 * w)), 1)[:h // 2]; k = w / 3072; W = np.zeros((256, 512, 4), np.float32)
    for i, (x0, y0, x1, y1) in enumerate(((1800, 440, 2095, 606), (135, 518, 402, 626), (2130, 560, 2266, 660), (1240, 436, 1590, 580))):
        c = a[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]; m = sstep(.56, .84, c[..., 0] / np.maximum(c[..., 2], 1e-3)); v = lum(c); v = np.clip((v - np.percentile(v[m > .8], 3)) / np.ptp(np.percentile(v[m > .8], (3, 97))), 0, 1); v = np.where(m > .5, v, .75); q = np.asarray(img(np.dstack([v, m, m])).resize((252, 124), Image.LANCZOS), np.float32) / 255; Y, X = np.mgrid[0:124, 0:252]; e = np.clip(np.minimum(np.minimum(X, 251 - X) / 26, np.minimum(Y / 12, (123 - Y) / 46)), 0, 1); e = e * e * (3 - 2 * e); y, x = i // 2 * 128 + 2, i % 2 * 256 + 2; W[y:y + 124, x:x + 252] = np.dstack([q[..., 0]] * 3 + [blur(q[..., 1:2], 1.2)[..., 0] * e])
    W[W[..., 3] < .004, :3] = .75; save(Image.fromarray((np.clip(W, 0, 1) * 255).astype(np.uint8), 'RGBA'), 'puffs.webp', 72, exact=True); q = Image.new('RGBA', (512, 256), (90, 120, 160, 255)); q.alpha_composite(Image.open(os.path.join(OUT, 'puffs.webp'))); q.convert('RGB').save(os.path.join(S, 'puffs.jpg'))

# ---------------------------------------------------------------- the mountains far away
def fbm(p, seed, oct=4):
    """Smooth noise in space, about -1..1, for many points at once."""
    out = np.zeros(len(p)); amp = 1.
    for o in range(oct):
        q = p * 2 ** o + seed * 17.3 + o * 5.1; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); v = np.zeros(len(p))
        for c in range(8):
            d = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); k = i + d; h = (k[:, 0] * 73856093 ^ k[:, 1] * 19349663 ^ k[:, 2] * 83492791 ^ (seed * 7919 + o)) & 0x7fffffff; h = (h * 1103515245 + 12345) & 0x7fffffff; h = ((h ^ h >> 13) * 1274126177) & 0x7fffffff
            v += (h / 0x3fffffff - 1) * np.prod(np.where(d, f, 1 - f), 1)
        out += v * amp; amp *= .5
    return out
def pillar(seed, slim):
    """One rock tower 1 high: upright cracks, ledges, trees on top and on the ledges."""
    import bpy
    R = np.random.default_rng(seed); nu, nv = 200, 230; u = np.arange(nu) / nu * 2 * np.pi; v = np.concatenate([np.linspace(0, 1, nv - 34), 1 + np.arange(1, 35) / 34]); U, V = np.meshgrid(u, v); y = np.minimum(V, 1); cap = np.clip(V - 1, 0, 1)
    ox, oy = R.uniform(-9, 9, 2); q = np.dstack([np.cos(U), np.sin(U), y * .35 + ox]).reshape(-1, 3); big = fbm(q * 1.3 + oy, seed, 3); crack = fbm(np.dstack([np.cos(U) * 5, np.sin(U) * 5, y * 1.6]).reshape(-1, 3), seed + 1, 4); ledge = fbm(np.dstack([np.cos(U) * 1.2, np.sin(U) * 1.2, y * 9]).reshape(-1, 3), seed + 2, 3)
    y = y.ravel(); cap = cap.ravel(); w = 1.25 - .55 * y ** 1.4 if not slim else 1.05 - .28 * y ** 2; w = w + .10 * np.sin(y * 9 + ox); r = w * (1 + .34 * big + .15 * np.sign(crack) * np.abs(crack) ** .7 + .09 * ledge) * np.cos(cap * np.pi / 2) ** (.55 if slim else .8)
    top = 1 + .07 * fbm(np.dstack([np.cos(U) * 2, np.sin(U) * 2, U * 0 + oy]).reshape(-1, 3), seed + 3, 2) * (1 - cap) ; H = 1. if slim else .72; rad = (.115 if slim else .27); a = U.ravel(); P = np.stack([np.cos(a) * r * rad, np.sin(a) * r * rad, y * H * top + np.sin(cap * np.pi / 2) * (.035 if slim else .20) * H], 1)
    P[:, 0] += .05 * np.sin(y * 3 + ox) * y; i = np.arange(nv * nu).reshape(nv, nu); f = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    n = np.zeros_like(P); fn = np.cross(P[f[:, 2]] - P[f[:, 0]], P[f[:, 3]] - P[f[:, 1]]); [np.add.at(n, f[:, k], fn) for k in range(4)]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    g = sstep(.16, .50, n[:, 2] + .42 * fbm(P * [22, 22, 13], seed + 4, 3) + .20 * (1 - y) + .22 * sstep(.86, 1, y) + (0 if slim else .22) - .03); P += n * (g * (.009 + .016 * np.abs(fbm(P * 95, seed + 5, 2))))[:, None]
    st = fbm(P * [30, 30, 3.5], seed + 6, 4); t = np.clip(.5 + .55 * st, 0, 1)[:, None]; rock = np.array([.20, .185, .16]) * (1 - t) + np.array([.50, .455, .37]) * t; rock *= (1 - .45 * np.clip(-crack, 0, 1))[:, None]; tree = np.array([.030, .062, .020]) * (1 + 1.0 * np.clip(fbm(P * 60, seed + 7, 2), -.6, 1))[:, None] + np.array([.03, .028, .0]) * np.clip(fbm(P * 9, seed + 8, 2), 0, 1)[:, None]
    c = rock * (1 - g[:, None]) + tree * g[:, None]; m = bpy.data.meshes.new('p'); m.vertices.add(len(P)); m.vertices.foreach_set('co', P.astype(np.float32).ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); m.update(calc_edges=True)
    at = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([np.clip(c, 0, 1), np.ones((len(c), 1))], 1).astype(np.float32).ravel()); m.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); return m
LOW, HIGH = -9., 21.            # degrees that peaks.webp covers
def peaks(S, samples='14', width='4096'):
    import bpy
    W = int(width); H = int(W * (HIGH - LOW) / 360 / 2) * 2; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; R = np.random.default_rng(12)
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color'])
    slim = [pillar(i, 1) for i in range(7)]; dome = [pillar(20 + i, 0) for i in range(5)]; [m.materials.append(mat) for m in slim + dome]
    def put(m, az, d, h, wide, base): o = bpy.data.objects.new('o', m); t = math.radians(az); o.location = (math.sin(t) * d, math.cos(t) * d, base); o.scale = (h * wide, h * wide * R.uniform(.8, 1.2), h); o.rotation_euler[2] = R.uniform(0, 6.28); sc.collection.objects.link(o)
    for d, n, el, spread, kind in ((620, 34, 15.5, 5, slim), (900, 52, 13, 5, slim), (1350, 60, 11, 4, slim + dome), (2100, 70, 9, 3.5, dome), (3300, 80, 7.5, 2.5, dome)):
        heart = R.uniform(0, 360, 7 if d < 1300 else 12)
        for i in range(n):
            az = (heart[i % len(heart)] + R.normal(0, 13)) % 360; f = abs((az + 180) % 360 - 180); e = el * R.uniform(.45, 1.) ** 1.2 + R.normal(0, .4) * spread * .3; e = min(e, 3.5 + f * .16) if f < 45 else e; base = -d * .26; h = d * math.tan(math.radians(max(1.2, e))) - base
            if f < 20 and d < 1300: continue
            put(kind[R.integers(len(kind))], az, d * R.uniform(.86, 1.16), h, R.uniform(.62, 1.05) * (1 if d < 1300 else .8), base)
    su = bpy.data.lights.new('s', 'SUN'); su.energy = 3.4; su.color = (1, .93, .80); su.angle = .02; so = bpy.data.objects.new('s', su); t, e = math.radians(SUN_AZ), math.radians(SUN_EL)
    import mathutils
    so.rotation_euler = mathutils.Vector((-math.sin(t) * math.cos(e), -math.cos(t) * math.cos(e), -math.sin(e))).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(so)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .55, .80, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.15
    cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; cam.latitude_min, cam.latitude_max = math.radians(LOW), math.radians(HIGH); cam.clip_end = 1e5; co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 2; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'Raw'; vl = sc.view_layers[0]; vl.use_pass_z = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
    sc.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if 0 else 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; f = os.path.abspath(f'{S}/sky/peaks'); sc.render.filepath = f + '.exr'; bpy.ops.render.render(write_still=True)
    # how far away: the same picture again with the distance as its light
    e = nt.nodes.new('ShaderNodeEmission'); g = nt.nodes.new('ShaderNodeCameraData'); nt.links.new(g.outputs['View Distance'], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0]); sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.image_settings.color_depth = '32'; sc.render.filepath = f + '_d.exr'; bpy.ops.render.render(write_still=True); mist(S)
def mist(S):
    """Mountains, distance and mist together: the colour, and in alpha how much of it is seen."""
    import bpy
    def ex(p): i = bpy.data.images.load(os.path.abspath(p)); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1].copy()
    c, d = ex(f'{S}/sky/peaks.exr'), ex(f'{S}/sky/peaks_d.exr'); H, W = c.shape[:2]; c, d = np.nan_to_num(c), np.nan_to_num(d); al = c[..., 3]; rgb = c[..., :3] / np.maximum(al, .02)[..., None]; dist = np.maximum(1, d[..., 0] / np.maximum(d[..., 3], .02)); el = HIGH - (np.arange(H)[:, None] + .5) / H * (HIGH - LOW)
    n = np.concatenate([noise(1024, 21 + k, 1, 40, 1.3)[:H, :] for k in range(1)], 1); n = np.asarray(Image.fromarray(n).resize((W, H), Image.BICUBIC)); yy = dist * np.tan(np.radians(el))
    far = np.exp(-np.maximum(0, dist - 300) / 1900); low = sstep(-.075, .085, (yy / dist) + (n - .5) * .10); a = al * far * low; k = 1.0; q = srgb(np.clip(rgb * k, 0, 1)); hole = al < .02; ok = (~hole).astype(np.float32); col = q * ok[..., None]
    for s in (2, 8, 30): b = blur(np.dstack([col, ok]), s); f = (ok < .5) & (b[..., 3] > .01); col[f] = (b[..., :3] / np.maximum(b[..., 3:], 1e-4))[f]; ok[f] = 1
    o = Image.fromarray((np.clip(np.dstack([col, a]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((min(W, 4096), int(H * min(W, 4096) / W)), Image.LANCZOS); save(o, 'peaks.webp', 78, alpha_quality=70, exact=True)
    haze = np.array([.62, .72, .84]); v = np.asarray(o, np.float32) / 255; bg = haze * (np.linspace(.75, 1., o.height)[:, None, None]); img(aces(v[..., :3] ** 2.2 * v[..., 3:] + bg * (1 - v[..., 3:]))).save(os.path.join(S, 'peaks.jpg'), quality=92)

if __name__ == '__main__':
    a = sys.argv[1:]; os.makedirs(OUT, exist_ok=True); globals()[a[0]](*a[1:])
