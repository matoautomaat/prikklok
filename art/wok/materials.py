"""WOK WARS: the photo-scanned materials the runners stand on.

    python materials.py get  <scratch>            download the CC0 sources
    python materials.py make <scratch> <out> [set ...]   grade them and write <set>_c/_n/_r.webp

A set is three tiling pictures: _c colour, _n normal map (green up, as three.js
wants it), _r roughness in green and metalness in blue. Needs PIL and numpy.
"""
import io, json, os, sys, urllib.request, zipfile

import numpy as np
from PIL import Image

PH = {  # Poly Haven: id -> size
    'rock_boulder_dry': '2k', 'rock_08': '1k', 'mossy_rock': '1k', 'rock_face_03': '1k', 'weathered_brown_planks': '2k', 'rough_wood': '1k',
    'fabric_pattern_07': '1k', 'wood_cabinet_worn_long': '1k', 'wood_table_worn': '1k', 'rock_tile_floor': '2k', 'white_plaster_02': '1k',
    'kitchen_wood': '1k', 'dark_wooden_planks': '1k',
}
ACG = {  # ambientCG: id -> size
    'Tiles098': '2K', 'Tiles032': '1K', 'Ice002': '1K', 'Ice003': '1K', 'Ice004': '1K', 'Rubber004': '1K', 'Wicker008A': '1K', 'Bamboo001B': '1K',
    'Metal038': '1K', 'Metal046A': '1K', 'Carpet015': '1K', 'Wood050': '1K', 'Wood026': '1K', 'Snow006': '1K', 'Wood096': '1K',
}


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()


def get(root):
    os.makedirs(root, exist_ok=True)
    for name, size in PH.items():
        d = os.path.join(root, name)
        if os.path.isdir(d):
            continue
        f = json.loads(fetch(f'https://api.polyhaven.com/files/{name}'))
        os.makedirs(d)
        for key, out in [('Diffuse', 'c'), ('nor_gl', 'n'), ('Rough', 'r'), ('AO', 'a'), ('Displacement', 'h'), ('col_1', 'c')]:
            if key in f:
                open(os.path.join(d, out + '.jpg'), 'wb').write(fetch(f[key][size]['jpg']['url']))
        print(name)
    for name, size in ACG.items():
        d = os.path.join(root, name)
        if os.path.isdir(d):
            continue
        z = zipfile.ZipFile(io.BytesIO(fetch(f'https://ambientcg.com/get?file={name}_{size}-JPG.zip')))
        os.makedirs(d)
        for n in z.namelist():
            for key, out in [('Color', 'c'), ('NormalGL', 'n'), ('Roughness', 'r'), ('AmbientOcclusion', 'a'), ('Displacement', 'h'), ('Metalness', 'm')]:
                if n.endswith(f'_{key}.jpg'):
                    open(os.path.join(d, out + '.jpg'), 'wb').write(z.read(n))
        print(name)


# ---------------------------------------------------------------- pictures as numbers
SRC = ''


def load(name, k, n, turn=0, rep=1):
    """One source map, n pixels wide, 0..1; turned by quarter turns, repeated rep times."""
    im = Image.open(os.path.join(SRC, name, k + '.jpg'))
    im = im.convert('RGB' if k in 'cn' else 'L').resize((n // rep, n // rep), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    if turn:
        a = np.rot90(a, turn).copy()
        if k == 'n':  # turn the arrows too
            for _ in range(turn % 4):
                a = np.stack([1 - a[..., 1], a[..., 0], a[..., 2]], -1)
    if rep > 1:
        a = np.tile(a, (rep, rep, 1)[:a.ndim])
    return a


def blur(a, r):
    """A soft blur that wraps around, so tiles stay tiles."""
    if a.ndim == 3:
        return np.stack([blur(a[..., i], r) for i in range(a.shape[2])], -1)
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (fx * fx + fy * fy)), a.shape).astype(np.float32)


def noise(n, scale, seed=0, stretch=1.0, power=1.6):
    """Tiling cloudy noise, 0..1. scale: how many blobs across; stretch > 1: long in y."""
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.standard_normal((n, n)))
    fy, fx = np.fft.fftfreq(n)[:, None] * n * stretch, np.fft.rfftfreq(n)[None] * n
    q = np.hypot(fx, fy)
    a = np.fft.irfft2(f * (q > 0) / (1 + (q / scale) ** 2) ** power, (n, n))
    a = a.argsort(None).argsort().reshape(n, n) / (n * n - 1)  # every grey equally often
    return a.astype(np.float32)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = t[..., None] if isinstance(t, np.ndarray) and t.ndim == 2 and np.ndim(a) == 3 else t
    return a * (1 - t) + b * t


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def grey(a):
    return a @ np.array([0.3, 0.59, 0.11], np.float32)


def norm(a, r=0):
    """Take the light spots of the photo out (blur r) and spread to 0..1 around 0.5."""
    if r:
        a = a - blur(a, r)
    return np.clip((a - a.mean()) / (a.std() * 5) + 0.5, 0, 1)


def even(c, r, k=0.8):
    """Take out large light and dark areas: they would show the repeat."""
    l = blur(grey(c), r)
    return np.clip(c * (1 + k * (l.mean() / np.maximum(l, 0.05) - 1))[..., None], 0, 1)


def ramp(t, *cols):
    """Paint a grey picture with a row of colours."""
    cs = np.stack([rgb(c) for c in cols])
    x = np.clip(t, 0, 1) * (len(cs) - 1)
    i = np.minimum(x.astype(int), len(cs) - 2)
    return mix(cs[i], cs[i + 1], (x - i)[..., None])


def toward(c, target, sat=1.0, con=1.0):
    """Shift the average to a colour, with this much saturation and contrast."""
    l = grey(c)[..., None]
    c = l + (c - l) * sat
    m = c.reshape(-1, 3).mean(0)
    return np.clip(rgb(target) * (1 + (c / np.maximum(m, 0.02) - 1) * con), 0, 1)


def bump(h, k):
    """Normal map from a height picture (1 = k pixels high)."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k / 2
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k / 2
    v = np.stack([-dx, -dy, np.ones_like(h)], -1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True) / 2 + 0.5


def bumps(*l):
    """Several normal maps on top of each other: (map, strength), ..."""
    x = sum((m[..., 0] - 0.5) * 2 / np.maximum(m[..., 2] * 2 - 1, 0.2) * k for m, k in l)
    y = sum((m[..., 1] - 0.5) * 2 / np.maximum(m[..., 2] * 2 - 1, 0.2) * k for m, k in l)
    v = np.stack([x, y, np.ones_like(x)], -1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True) / 2 + 0.5


def cave(c, h, r=6, k=0.9):
    """Darker in the crevices, a little lighter on the ridges: relief for the simple shading."""
    d = h - blur(h, r)
    d = d / (d.std() * 3 + 1e-6)
    return np.clip(c * (1 + np.clip(d, -1, 0.6) * 0.45 * k)[..., None], 0, 1)


def moss(n, seed, a='#3E4A1E', b='#7C8A3A'):
    g = noise(n, n / 6, seed, power=1.1)
    return ramp(g, a, b)


def rough(g, metal=0.0):
    """Roughness in green, metalness in blue."""
    g = np.clip(g, 0.04, 1)
    m = np.broadcast_to(np.asarray(metal, np.float32), g.shape)
    return np.stack([np.zeros_like(g), g, m], -1)


# ---------------------------------------------------------------- the sets
# each returns colour, normal map, roughness
def granite(n=1024):
    """Hewn stone without joints: the blocks themselves are shapes (route.js)."""
    c, h = even(load('rock_boulder_dry', 'c', n), n / 24, 0.8), load('rock_boulder_dry', 'h', n)
    c = mix(c, even(load('rock_08', 'c', n), n / 10, 0.8) * 1.3, 0.5 * np.ones((n, n), np.float32))
    t = load('rock_tile_floor', 'c', n)
    j = blur(1 - step(0.25, 0.45, load('rock_tile_floor', 'h', n)), 5)
    grain = norm(grey(even(t, n / 40, 1)), 8)  # the pecked surface of real granite setts
    grain = mix(grain, np.full((n, n), 0.5, np.float32), np.clip(j * 2.2, 0, 1))  # but not their joints
    c = toward(c, '#B9B0A2', 0.45, 0.62)
    c = c * (0.78 + 0.44 * grain)[..., None]
    c = cave(c, h, 10, 0.55)
    lich = step(0.80, 0.97, noise(n, 14, 3, power=1.2)) * step(0.35, 0.6, noise(n, 90, 4, power=1))
    c = mix(c, ramp(noise(n, 60, 5), '#9A9880', '#C4C0A4'), lich * 0.5)
    dirt = step(0.62, 0.95, noise(n, 6, 6)) * 0.35
    c = c * (1 - 0.34 * dirt)[..., None] * (1 - np.array([0, 0.02, 0.07], np.float32) * dirt[..., None])
    return c, bumps((load('rock_boulder_dry', 'n', n), 0.55), (bump(blur(grain, 0.8), 3.4), 0.8)), rough(0.8 + 0.12 * (1 - grain))


def flag(n=1024):
    """Large weathered flagstones, moss in the joints, worn smooth in the middle."""
    c, h, ao = load('Tiles098', 'c', n), load('Tiles098', 'h', n), load('Tiles098', 'a', n)
    c = toward(even(c, n / 7, 0.6), '#A79F8D', 0.8, 1.15)
    grain = norm(grey(even(load('rock_boulder_dry', 'c', n), n / 20, 1)), 14)
    c = c * (0.84 + 0.32 * grain)[..., None] * (0.84 + 0.3 * noise(n, 4, 12, power=1.4))[..., None]
    low = 1 - step(0.0, 0.5, (h - h.min()) / (np.percentile(h, 60) - h.min()))
    joint = np.clip(np.maximum(low, step(0.25, 0.6, 1 - ao)), 0, 1)
    c = mix(c, moss(n, 11, '#39401F', '#6E7738'), blur(joint, 1.2) * 0.85)
    c = c * (1 - 0.35 * step(0.3, 1, blur(joint, 5)))[..., None]
    return cave(c, h, 8, 0.7), bumps((load('Tiles098', 'n', n), 0.9), (bump(blur(grain, 1), 3), 0.5)), rough(0.78 + 0.16 * joint - 0.1 * (1 - joint) * noise(n, 9, 2))


def planks(name, n, tone, sat, con, turn=0, dirt=0.35, seed=1):
    c, h, ao = load(name, 'c', n, turn), load(name, 'h', n, turn), load(name, 'a', n, turn)
    c = toward(even(c, n / 5, 0.5), tone, sat, con)
    c = cave(c, h, 5, 0.8) * (0.45 + 0.55 * step(0.1, 0.75, ao))[..., None]
    d = step(0.55, 0.95, noise(n, 7, seed)) * dirt
    c = mix(c, c * rgb('#8A8068'), d)
    return c, load(name, 'n', n, turn), load(name, 'r', n, turn), h


def timber(n=1024):
    c, nm, r, h = planks('weathered_brown_planks', n, '#94714F', 1.05, 1.15)
    return c, bumps((nm, 1.1)), rough(0.55 + 0.4 * r)


def cloth(n=512):
    """A woven red and white table cloth that has been folded and slept on."""
    c, nm = load('fabric_pattern_07', 'c', n), load('fabric_pattern_07', 'n', n)
    l = grey(c)
    red = np.clip((c[..., 0] - np.minimum(c[..., 1], c[..., 2])) * 2.6 - 0.1, 0, 1)
    thread = norm(l + 0.25 * red, 5)
    c = mix(rgb('#E4DAC4') * np.ones((n, n, 1), np.float32), rgb('#8E1A1C') * np.ones((n, n, 1), np.float32), red)
    c = c * (0.62 + 0.62 * thread)[..., None]
    fold = blur(1 - np.abs(noise(n, 3.2, 21, power=2.2) * 2 - 1), 3) + 0.5 * blur(1 - np.abs(noise(n, 5, 22, power=2) * 2 - 1), 3)
    fb = bump(blur(fold, 5), 20)
    side = (fb[..., 0] - 0.5) * 0.5 + (fb[..., 1] - 0.5) * 0.65
    c = c * (1 + side)[..., None] * (0.92 + 0.12 * noise(n, 5, 23))[..., None]
    return np.clip(c, 0, 1), bumps((nm, 0.8), (fb, 0.8)), rough(0.86 + 0.08 * thread)


def cracks(n, rep, seed=0):
    """Fine crackle, 1 in the crack: the seams of real cracked ice, thinned out."""
    a = grey(load('Ice002', 'c', n, seed % 4, rep))
    a = a - blur(a, 4)
    return step(0.7, 2.4, a / a.std())


def jade(n=512):
    c, h = load('Tiles032', 'c', n), load('Tiles032', 'h', n)
    l = grey(c)
    joint = 1 - step(0.12, 0.42, (h - h.min()) / (h.max() - h.min()))
    pool = noise(n, 9, 31, power=1.2)  # the glaze is thick here, thin there
    g = ramp(0.55 * step(0.12, 0.42, blur(l, 2)) + 0.45 * pool, '#0F4A3B', '#22705A', '#4B9A7F', '#86BFA3')
    cr = np.maximum(cracks(n, 2, 0), 0.5 * cracks(n, 1, 1)) * (0.25 + 0.75 * step(0.2, 0.8, noise(n, 5, 32)))
    g = g * (1 - 0.30 * cr)[..., None]
    edge = np.clip(blur(joint, 2.2) - joint, 0, 1)
    g = mix(g, rgb('#A8CDB4') * np.ones_like(g), edge * 0.55)  # the glaze runs off the corners
    chip = step(0.86, 0.93, noise(n, 60, 33, power=1)) * step(0.05, 0.3, blur(joint, 2.5))
    dirt = ramp(noise(n, 70, 34, power=1), '#3A3426', '#6B6048')
    g = mix(mix(g, dirt, joint * 0.95), rgb('#A5937A') * np.ones_like(g), chip * 0.8)
    g = g * (1 - 0.28 * blur(joint, 6) * noise(n, 8, 35))[..., None]
    r = mix(0.16 + 0.1 * pool + 0.25 * cr, np.full((n, n), 0.92, np.float32), np.maximum(joint, chip))
    return np.clip(g, 0, 1), bumps((load('Tiles032', 'n', n), 1.3), (bump(blur(pool, 4), 6), 0.6), (bump(-cr, 0.8), 0.7)), rough(r)


def ice(n=512):
    a, b, h = grey(load('Ice004', 'c', n)), load('Ice003', 'c', n, 1), load('Ice004', 'h', n)
    deep = grey(even(b, n / 6, 0.6))
    t = 0.62 * step(0.12, 0.95, a) + 0.38 * step(0.1, 0.65, deep) + 0.12 * (noise(n, 4, 41) - 0.5)
    c = ramp(t, '#1B5674', '#33809F', '#6DB0C8', '#B9DBE5', '#F1F9FB')
    air = step(0.90, 0.985, noise(n, 120, 42, power=0.9)) * step(0.5, 0.85, noise(n, 6, 43))
    c = mix(c, rgb('#F2FBFF') * np.ones_like(c), air * 0.8)
    scr = step(0.93, 0.99, noise(n, 110, 44, 0.06, 0.9)) * step(0.4, 0.8, noise(n, 5, 45))  # scratches of many feet
    c = mix(c, rgb('#EAF6FB') * np.ones_like(c), scr * 0.35)
    return np.clip(c, 0, 1), bumps((load('Ice004', 'n', n), 0.55), (load('Ice003', 'n', n, 1), 0.3), (bump(scr, 0.6), 0.6)), rough(0.09 + 0.34 * step(0.6, 1, t) + 0.3 * np.maximum(air, scr))


def flour(n=512):
    c, nm, r, h = planks('dark_wooden_planks', n, '#8A6647', 1.2, 1.1, 1, 0.2, 51)
    lie = 0.62 * noise(n, 4, 52, 0.7, 1.7) + 0.2 * noise(n, 26, 53, power=1.1) + 0.18 * (1 - (h - h.min()) / (h.max() - h.min()))
    m = step(0.22, 0.86, lie)
    wipe = step(0.55, 0.9, noise(n, 30, 54, 0.12, 1.1)) * step(0.5, 0.8, noise(n, 4, 55))
    m = m * (1 - 0.55 * wipe)
    snow = toward(load('Snow006', 'c', n), '#EDE4D3', 0.25, 1.4) * (0.9 + 0.12 * noise(n, 70, 56, power=0.9))[..., None]
    fh = blur(m, 2) * 1.0 + 0.25 * noise(n, 60, 57, power=1)
    c = mix(c, snow, 0.22 + 0.74 * m)
    return np.clip(c, 0, 1), bumps((nm, 0.9 * 0.7), (bump(fh, 5), 0.6)), rough(0.62 + 0.32 * m)


def steel(n=512):
    """A wok that has seen years of fire: blue-black, brown where it burnt, thousands of fine scratches."""
    a = 0.5 * norm(grey(load('Metal038', 'c', n)), 0) + 0.5 * norm(grey(load('Metal046A', 'c', n)), 0)
    p = 0.6 * a + 0.4 * noise(n, 5, 61)
    c = ramp(p, '#2C2D31', '#3D4046', '#4C4F54', '#5B5C5E', '#6B6965')
    s = np.zeros((n, n), np.float32)
    for k in range(4): # long thin ones, in four directions
        s = np.maximum(s, np.rot90(step(0.72, 0.98, noise(n, 170, 62 + k, 0.04 + 0.02 * k, 0.9)), k) * step(0.4, 0.75, noise(n, 6, 66 + k)))
    c = c * (0.9 + 0.2 * noise(n, 120, 75))[..., None]
    c = mix(c, rgb('#A9A59E') * np.ones_like(c), s * 0.42)
    burnt = step(0.55, 0.95, 0.6 * noise(n, 8, 70, power=1.7) + 0.4 * a)
    c = mix(c, rgb('#33241B') * np.ones_like(c), burnt * 0.5)
    r = 0.38 + 0.22 * (1 - a) + 0.35 * burnt - 0.1 * s
    return np.clip(c, 0, 1), bumps((load('Metal038', 'n', n), 1), (bump(blur(noise(n, 11, 71), 2), 5), 0.8), (bump(-s, 0.7), 0.6)), rough(r, 0.9 - 0.75 * burnt)


def belt(n=512):
    """Worn rubber with painted arrows, one per tile, pointing up in the picture."""
    c, h = load('Rubber004', 'c', n), load('Rubber004', 'h', n)
    c = toward(c, '#3B3936', 0.4, 1.0) * (0.8 + 0.4 * noise(n, 5, 81))[..., None]
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    rib = step(0.75, 1, np.sin(y * np.pi * 2 * 12) * 0.5 + 0.5)
    wide = np.abs(x - 0.5)
    v = (y - 0.30 - wide * 0.75) % 1
    arrow = step(0.0, 0.012, v) * step(0.17, 0.158, v) * step(0.36, 0.348, wide)
    worn = 0.55 * norm(grey(load('rock_08', 'c', n)), 0) + 0.45 * noise(n, 20, 82, power=1.1)
    paint = arrow * step(0.36, 0.52, worn)
    c = mix(c, rgb('#D39A2E') * (0.75 + 0.4 * worn)[..., None], paint * 0.95)
    dust = step(0.5, 0.95, noise(n, 8, 83)) * 0.5
    c = mix(c, rgb('#8C7F6C') * np.ones_like(c), dust * (0.45 + 0.4 * rib))
    c = c * (0.86 + 0.22 * rib)[..., None]
    return np.clip(c, 0, 1), bumps((load('Rubber004', 'n', n), 0.8), (bump(rib, 5), 0.8), (bump(blur(paint, 0.8), 1.2), 1)), rough(0.72 + 0.2 * dust - 0.1 * paint)


def strands(n, count, width, seed, sway):
    """Height, tone and place along of strands lying over each other, running along y."""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    H, T, E = np.zeros((n, n), np.float32), np.zeros((n, n), np.float32), np.zeros((n, n), np.float32)
    for i in range(count):
        a, b, p, q = r.uniform(-sway, sway), r.uniform(-sway, sway) * 0.6, r.uniform(0, 7), r.uniform(0, 7)
        cx = (i * 0.618 % 1) + a * np.sin(2 * np.pi * y + p) + b * np.sin(4 * np.pi * y + q)
        w = width * r.uniform(0.85, 1.12)
        d = ((x - cx + 0.5) % 1 - 0.5) / w
        z = i / count * 0.75 + 0.18 * np.sin(2 * np.pi * (y * r.integers(1, 3)) + r.uniform(0, 7))
        h = np.where(np.abs(d) < 1, z + 0.55 * np.sqrt(np.maximum(0, 1 - np.abs(d) ** 2.6)), -9)
        m = h > H
        H[m], E[m] = h[m], np.abs(d)[m]
        T[m] = r.uniform(0, 1)
    return H, T, E


def noodle(n=512):
    """Fresh egg noodles, hanging down."""
    H, T, E = strands(n * 2, 64, 0.021, 5, 0.035)
    im = lambda a: np.asarray(Image.fromarray(a).resize((n, n), Image.BOX), np.float32)
    H, T, E = im(H), im(T), im(E)
    g = norm(grey(load('white_plaster_02', 'c', n)), 20)
    deep = np.clip((blur(H, 9) - H) * 2.2, 0, 1)
    c = ramp(0.35 * T + 0.3 * noise(n, 9, 91, 0.3) + 0.35 * step(0.2, 1.3, H), '#D9A94E', '#E9C574', '#F2D995', '#F8E7B8')
    c = c * (0.9 + 0.2 * g)[..., None] * (1 - 0.30 * step(0.55, 1.0, E))[..., None]
    c = mix(c, c * rgb('#8F5418'), deep)
    dust = step(0.72, 0.98, noise(n, 40, 92, power=1)) * step(0.4, 0.9, 1 - E)
    c = mix(c, rgb('#FFF6E2') * np.ones_like(c), dust * 0.5)
    return np.clip(c, 0, 1), bump(blur(H, 0.7), 9), rough(0.48 + 0.25 * dust + 0.2 * deep)


def wood(name, n, tone, sat, con, turn, r0, r1, seed, wear=0.0, worn='#D8B98C', bend=0.6, rep=1):
    c = toward(even(load(name, 'c', n, turn, rep), n / 5, 0.6), tone, sat, con)
    c = c * (0.86 + 0.24 * noise(n, 5, seed, 4))[..., None]
    w = step(0.62, 0.9, noise(n, 9, seed + 1, 5, 1.2)) * wear
    c = mix(c, rgb(worn) * np.ones_like(c), w * 0.5)
    nick = step(0.99, 0.999, noise(n, 50, seed + 2, 2.5, 1.2))
    c = c * (1 - 0.4 * nick)[..., None]
    g = norm(grey(c), 6)
    return np.clip(c, 0, 1), bumps((load(name, 'n', n, turn, rep), bend), (bump(-blur(nick, 0.8), 1.5), 0.6)), rough(r0 + (r1 - r0) * (0.6 * g + 0.4 * noise(n, 12, seed + 3)) + 0.2 * w)


def pin(n=512):
    return wood('Wood050', n, '#CDA06B', 0.75, 0.75, 1, 0.24, 0.42, 101, 0.45, '#E3C594', 0.35)


def chop(n=512):
    c, nm, r = wood('Wood026', n, '#5E1712', 1.0, 0.9, 1, 0.14, 0.3, 111, 0.5, '#8A4A2E', 0.35)
    return c, nm, r


def walnut(n=512):
    return wood('wood_table_worn', n, '#7A5233', 1.0, 1.15, 0, 0.42, 0.75, 121, 0.4, '#A9845A', 0.8)


def oldwood(n=512):
    """The skin of an old squared trunk, grey where the rain gets to it."""
    c, h, ao = load('rough_wood', 'c', n), load('rough_wood', 'h', n), load('rough_wood', 'a', n)
    c = even(c, n / 5, 0.7)
    l = grey(c)[..., None]
    warm = noise(n, 5, 131, 3)
    c = mix(toward(c, '#8D7F6C', 1.2, 1.15), toward(l * rgb('#B98A58') * 1.2, '#8A6240', 1.0, 1.25), 0.35 + 0.5 * warm)
    c = cave(c, h, 6, 1.0) * (0.4 + 0.6 * step(0.2, 0.85, ao))[..., None]
    return c, load('rough_wood', 'n', n), rough(0.82 + 0.12 * (1 - warm))


def lacquer(n=512):
    """Old Chinese red lacquer: deep, brushed on along the grain, worn to dark wood."""
    grain = norm(grey(even(load('rough_wood', 'c', n), n / 12, 1)), 12)  # the wood under the paint still shows
    fine = norm(grey(load('kitchen_wood', 'c', n)), 8)
    g = 0.6 * grain + 0.4 * fine
    tone = 0.35 * noise(n, 5, 141, 3) + 0.65 * g
    c = ramp(tone, '#5E1712', '#932217', '#B32D1F', '#C03A26', '#C64E33')
    lie = 0.42 * noise(n, 5, 142, 2, 1.3) + 0.22 * noise(n, 38, 143, 4, 1.0) + 0.36 * grain
    bare = step(0.625, 0.70, lie)
    w = toward(load('rough_wood', 'c', n), '#7D5F48', 0.9, 1.2)
    rim = np.clip(blur(bare, 1.5) - bare, 0, 1)
    c = mix(c, w, bare * 0.9) * (1 - 0.7 * rim)[..., None]
    c = mix(c, c * rgb('#7A6A58'), blur(noise(n, 4, 144), n / 24) * 0.4)  # dust and soot
    r = mix(0.36 + 0.3 * (1 - g), np.full((n, n), 0.88, np.float32), bare)
    return np.clip(c, 0, 1), bumps((load('rough_wood', 'n', n), 0.38), (load('kitchen_wood', 'n', n), 0.5), (bump(blur(1 - bare, 0.8), 1.8), 0.9)), rough(r)


def temple(n=512):
    """Dark red boards of the last terrace, running towards the temple."""
    c, nm, r, h = planks('wood_cabinet_worn_long', n, '#6E2A1C', 0.8, 1.15, 0, 0.3, 151)
    l = grey(c)[..., None]
    worn = step(0.62, 0.95, noise(n, 7, 152, 3, 1.3))
    c = mix(mix(c, l * rgb('#BC3A20') * 1.7, 0.45), toward(c, '#7A4C33', 0.8, 1.1), worn * 0.7)
    return np.clip(c, 0, 1), nm, rough(0.38 + 0.3 * r + 0.15 * worn)


def carpet(n=512):
    """A woven runner: once across in x, repeats in y. Gold key pattern along both sides."""
    w = norm(grey(load('Carpet015', 'c', n, 0, 1)), 6)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    e = np.minimum(x, 1 - x)
    c = ramp(0.5 * w + 0.5 * noise(n, 5, 161), '#5E0F12', '#7E1618', '#96201D') * np.ones((n, n, 1), np.float32)
    gold = np.zeros((n, n), np.float32)
    for a, b in [(0.035, 0.05), (0.15, 0.163)]:
        gold = np.maximum(gold, ((e > a) & (e < b)).astype(np.float32))
    k, u = 8, np.clip((e - 0.062) / 0.076, 0, 1)  # the key pattern between the two lines
    v = (y * k) % 1
    box = lambda x0, x1, y0, y1: ((u >= x0) & (u < x1) & (v >= y0) & (v < y1)).astype(np.float32)
    in_ = ((e > 0.062) & (e < 0.138)).astype(np.float32)
    key = np.max([box(0, .16, 0, 1), box(0, .95, 0, .13), box(.8, .95, 0, .8), box(.36, .95, .67, .8), box(.36, .52, .36, .8)], 0) * in_
    gold = np.maximum(gold, key)
    d = np.hypot((x - 0.5) * 1.0, ((y * 2) % 1 - 0.5) * 0.5)  # medallions down the middle
    a = np.arctan2(((y * 2) % 1 - 0.5) * 0.5, x - 0.5)
    ring = np.maximum(step(0.008, 0.004, np.abs(d - 0.17)), step(0.010, 0.005, np.abs(d - 0.105 - 0.03 * np.cos(a * 8))))
    gold = np.maximum(gold, ring)
    gold = np.maximum(gold, step(0.045, 0.040, d))
    c = mix(c, ramp(w, '#7A5520', '#B98B3C', '#D9B565'), blur(gold, 0.6) * 0.92)
    c = mix(c, rgb('#2B0B0C') * np.ones_like(c), (e < 0.028) * 0.6)
    walk = step(0.33, 0.1, np.abs(x - 0.5)) * noise(n, 9, 162)
    c = c * (0.78 + 0.4 * w)[..., None]
    c = mix(c, grey(c)[..., None] * rgb('#D9B9A0') * 1.35, walk * 0.4)
    return np.clip(c, 0, 1), bumps((load('Carpet015', 'n', n), 1)), rough(0.88 + 0.08 * w)


def bamboo(n=512):
    """The skin of one stem: once around in x, four joints in y."""
    c = load('Bamboo001B', 'c', n * 2)[:, 6:6 + n * 2 // 26]  # one cane of the photo
    c = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC), np.float32) / 255
    l = norm(grey(load('Wood096', 'c', n)), 12)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n
    q = (y * 4 + 0.012 * np.sin(x * 2 * np.pi)) % 1
    d = np.minimum(q, 1 - q)
    t = 0.45 * noise(n, 5, 171, 3) + 0.25 * noise(n, 60, 172, 14, 0.9) + 0.3 * l
    c = ramp(t, '#8A7A34', '#B59A4C', '#CDB46A', '#DDC98C')
    green = step(0.45, 0.9, noise(n, 3, 173, 2)) * 0.6
    c = mix(c, c * rgb('#A8C070') * 1.15, green)
    c = c * (1 - 0.30 * step(0.10, 0.0, d))[..., None]
    c = mix(c, rgb('#EDE3BE') * np.ones_like(c), step(0.035, 0.02, np.abs(d - 0.035)) * 0.6)  # the pale ring under a joint
    c = mix(c, rgb('#4A3A1E') * np.ones_like(c), step(0.014, 0.004, d) * 0.85)
    spot = step(0.985, 0.998, noise(n, 45, 174, 1.2, 1.1))
    c = c * (1 - 0.4 * spot)[..., None]
    h = step(0.05, 0.02, d) - 1.4 * step(0.012, 0.004, d)
    return np.clip(c, 0, 1), bumps((bump(blur(h, 1.5), 9), 1), (bump(blur(t, 0.7), 3), 0.5)), rough(0.36 + 0.25 * (1 - t) + 0.3 * step(0.02, 0.0, d))


def weave(n=512):
    c, h, ao = load('Wicker008A', 'c', n), load('Wicker008A', 'h', n), load('Wicker008A', 'a', n)
    c = toward(c, '#B08A57', 1.1, 1.15) * (0.9 + 0.18 * noise(n, 6, 181))[..., None]
    c = cave(c, h, 6, 0.9) * (0.35 + 0.65 * step(0.15, 0.85, ao))[..., None]
    return np.clip(c, 0, 1), load('Wicker008A', 'n', n), rough(0.55 + 0.3 * (1 - ao))


def rock(n=512):
    c, h, ao = load('rock_face_03', 'c', n), load('rock_face_03', 'h', n), load('rock_face_03', 'a', n)
    c = toward(even(c, n / 5, 0.8), '#968B7C', 0.35, 1.2)
    m = load('mossy_rock', 'c', n)
    c = mix(c, toward(even(m, n / 5, 0.8), '#8B8A78', 0.55, 1.0), 0.35)
    g = step(0.62, 0.86, 0.7 * noise(n, 6, 191, power=1.3) + 0.3 * noise(n, 40, 192, power=1))
    c = mix(c, moss(n, 193, '#4A5226', '#828B48'), g * 0.7)
    return cave(c, h, 9, 1.0) * (0.5 + 0.5 * step(0.1, 0.8, ao))[..., None], bumps((load('rock_face_03', 'n', n), 1)), rough(0.86 + 0.08 * g)


BIG = ['granite', 'flag', 'timber']  # what fills the screen
SETS = BIG + ['cloth', 'jade', 'ice', 'flour', 'steel', 'belt', 'noodle', 'pin', 'chop', 'temple', 'carpet', 'lacquer', 'bamboo', 'weave', 'walnut', 'oldwood', 'rock']


def make(out, names):
    os.makedirs(out, exist_ok=True)
    total = 0
    for name in names or SETS:
        c, nm, r = globals()[name]()
        big = name in BIG
        for k, a, q in [('c', c, 82), ('n', nm, 80 if big else 84), ('r', r, 74)]:
            im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
            if k == 'r':
                im = im.resize((im.width // 2, im.height // 2), Image.BOX)
            f = os.path.join(out, f'{name}_{k}.webp')
            im.save(f, quality=q, method=6)
            total += os.path.getsize(f)
        print(name, *(os.path.getsize(os.path.join(out, f'{name}_{k}.webp')) // 1024 for k in 'cnr'), 'kB', flush=True)
    print('together', total // 1024, 'kB')


if __name__ == '__main__':
    if sys.argv[1] == 'get':
        get(sys.argv[2])
    else:
        SRC = sys.argv[2]
        make(sys.argv[3], sys.argv[4:])
