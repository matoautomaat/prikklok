"""WOK WARS: the dangers (boulder, snowball, ram, sweeper, plank, lotus, post, icicle, piston ...).

Every model is made of patches. A patch is a formula: give it (u, v) and it
returns a point in space. The same formula is used twice: finely, with the
grain of a scanned photo in it, to paint the picture (colour, normals,
occlusion), and coarsely to make the few triangles the game draws. All
patches share one picture of 1024 x 1024.

  python art/wok/dangers.py fetch                get the scans (CC0, see sources-dangers.md) into $WOK_SCANS
  python art/wok/dangers.py glb OUT.glb          everything; needs bpy for the occlusion
  python art/wok/dangers.py glb OUT.glb --fast   the same without occlusion
  python art/wok/pack.py OUT.glb web/wok/assets/dangers.pack

Shapes are in game space: Y up, 1 unit = 1 m. The size and the origin of each
model is what world.js (BASE) and dangers.js expect.
"""
import io, json, math, os, struct, sys, urllib.request, zipfile
import numpy as np
from PIL import Image

SRC = os.environ.get('WOK_SCANS', '/tmp/wok-scans')
TAU, PI = math.pi * 2, math.pi
SIZE, GUT = 1024, 4
AGENT = {'User-Agent': 'Mozilla/5.0'}
ACG = ['Rock030', 'Moss002', 'Bark012', 'Rope001', 'Metal022', 'Ice004', 'Snow010A', 'TreeEnd005']     # ambientcg.com
PH = ['rough_wood', 'rock_boulder_dry', 'granular_concrete', 'brown_planks_03', 'bamboo_veneer', 'rough_linen']     # polyhaven.com


def fetch():
    os.makedirs(SRC, exist_ok=True)
    get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=AGENT)).read()
    for a in ACG:
        z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={a}_1K-JPG.zip')))
        for k in ('Color', 'Displacement'):
            n = f'{a}_1K-JPG_{k}.jpg'
            if n in z.namelist(): os.makedirs(f'{SRC}/{a}', exist_ok=True); open(f'{SRC}/{a}/{n}', 'wb').write(z.read(n))
    for a in PH:
        d = json.loads(get(f'https://api.polyhaven.com/files/{a}'))
        for k, s in (('Diffuse', 'diff'), ('Displacement', 'disp')): open(f'{SRC}/{a}_{s}.jpg', 'wb').write(get(d[k]['1k']['jpg']['url']))


# =====================================================================
#  THE SCANS
# =====================================================================
_scan = {}
def scan(a, kind='c'):
    if (a, kind) not in _scan:
        f = f'{SRC}/{a}/{a}_1K-JPG_{"Color" if kind == "c" else "Displacement"}.jpg' if a in ACG else f'{SRC}/{a}_{"diff" if kind == "c" else "disp"}.jpg'
        im = np.asarray(Image.open(f).convert('RGB'), np.float32) / 255
        if kind == 'd': im = im[..., 0]; im = (im - np.percentile(im, 2)) / (np.percentile(im, 98) - np.percentile(im, 2) + 1e-6) - .5
        _scan[a, kind] = im
    return _scan[a, kind]
def blur(a, s, ax=(0, 1)):
    k = np.exp(-.5 * (np.arange(-int(3 * s) - 1, int(3 * s) + 2) / s) ** 2); k /= k.sum(); r = len(k) // 2
    for x in ax: b = np.concatenate([np.take(a, range(a.shape[x] - r, a.shape[x]), x), a, np.take(a, range(r), x)], x) if a.shape[x] > r else np.pad(a, [(r, r) if i == x else (0, 0) for i in range(a.ndim)], 'edge'); a = np.apply_along_axis(lambda q: np.convolve(q, k, 'valid'), x, b).astype(np.float32)
    return a
def even(a, s=90):
    """Take the large light and dark patches out of a scan, so it can repeat."""
    key = ('even', a, s)
    if key not in _scan: im = scan(a); q = np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((128, 128), 3), np.float32) / 255; q = blur(q, s / 8); q = np.asarray(Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).resize(im.shape[1::-1], 3), np.float32) / 255; _scan[key] = np.clip(im / (q + .02) * im.mean((0, 1)), 0, 1.6)
    return _scan[key]
def pic(im, u, v):
    """The picture at (u, v), which repeats; v goes up."""
    h, w = im.shape[:2]; x = (u % 1) * w - .5; y = (1 - v % 1) * h - .5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx, fy = x - x0, y - y0
    if im.ndim == 3: fx, fy = fx[..., None], fy[..., None]
    g = lambda i, j: im[j % h, i % w]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
def tri(im, P, N, size, sharp=6):
    """The picture projected from three sides."""
    w = np.abs(N) ** sharp; w = w / (w.sum(-1, keepdims=True) + 1e-9); q = P / size; a, b, c = pic(im, q[..., 2] + .37, q[..., 1]), pic(im, q[..., 0], q[..., 2] + .61), pic(im, q[..., 0] + .13, q[..., 1])
    if im.ndim == 2: return a * w[..., 0] + b * w[..., 1] + c * w[..., 2]
    return a * w[..., :1] + b * w[..., 1:2] + c * w[..., 2:]
def grade(c, to, k=1.):
    """Give a scan another mean colour and keep its grain; k: contrast."""
    m = c.reshape(-1, 3).mean(0); g = c @ np.array([.3, .59, .11], np.float32); g0 = g.mean(); t = np.asarray(hexc(to))
    return np.clip(t * (.5 * c / (m + 1e-3) + .5 * (g / g0)[..., None]) ** k, 0, 1)
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def mix(a, b, t): return a + (b - a) * t[..., None]
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(P, f=1., seed=0, oct=3, gain=.5):
    """Smooth noise in space, about -1..1."""
    out = 0; amp = 1; tot = 0
    for o in range(oct):
        q = P * f * 2 ** o + 17.3 * (seed + 1) + o * 5.7; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * t * (t * (t * 6 - 15) + 10)
        def h(a, b, c): n = (i[..., 0] + a) * 374761393 + (i[..., 1] + b) * 668265263 + (i[..., 2] + c) * 2147483647 + (seed + o * 13) * 1274126177; n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
        x, y, z = t[..., 0], t[..., 1], t[..., 2]; l = lambda a, b, k: a + (b - a) * k
        out = out + amp * l(l(l(h(0, 0, 0), h(1, 0, 0), x), l(h(0, 1, 0), h(1, 1, 0), x), y), l(l(h(0, 0, 1), h(1, 0, 1), x), l(h(0, 1, 1), h(1, 1, 1), x), y), z); tot += amp; amp *= gain
    return out / tot * 1.6
def st(*a): return np.stack(np.broadcast_arrays(*a), -1).astype(np.float64)
def unit(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


# =====================================================================
#  PATCHES
# =====================================================================
class Patch:
    """f(U, V, fine) -> points. col(P, N, U, V) -> colour. px: its size in the picture.
    low: (uv points, triangles) of the full and the light model."""
    def __init__(s, f, px, low, lo, col=None, mat='scan', like=None, xf=None, sky=.25, ao=1., soft=1.):
        s.f, s.px, s.low, s.lo, s.col, s.mat, s.like, s.xf, s.sky, s.ao, s.soft = f, px, low, lo, col, mat, like, xf, sky, ao, soft; s.rect = None
def knots(us, vs):
    us, vs = np.asarray(us, float), np.asarray(vs, float); U, V = np.meshgrid(us, vs); n = len(us); T = []
    for j in range(len(vs) - 1):
        for i in range(n - 1): a = j * n + i; T += [(a, a + 1, a + n + 1), (a, a + n + 1, a + n)]
    return np.stack([U.ravel(), V.ravel()], 1), np.array(T)
def quads(nu, nv): return knots(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1))
def rings(n, rs, turn=0.):
    """A round piece out of a square picture: rings of n points, rs from the middle (0) to the edge (1)."""
    uv = [(.5, .5)] if rs[0] == 0 else []; T = []; rs = rs[1:] if rs[0] == 0 else rs; c = len(uv)
    for k, r in enumerate(rs):
        for i in range(n): a = (i + turn) * TAU / n; uv.append((.5 + .5 * r * math.sin(a), .5 - .5 * r * math.cos(a)))
        for i in range(n):
            j = (i + 1) % n; o = c + k * n
            if k == 0 and c: T.append((0, o + i, o + j))
            elif k: T += [(o - n + i, o + i, o + j), (o - n + i, o + j, o - n + j)]
    return np.array(uv), np.array(T)
def point(p, U, V, fine): r = p.f(U, V, fine); return r @ p.xf[:3, :3].T + p.xf[:3, 3] if p.xf is not None else r
def normals(p, U, V, fine, e=2e-3):
    n = lambda V: np.cross(point(p, U + e, V, fine) - point(p, U - e, V, fine), point(p, U, V + e, fine) - point(p, U, V - e, fine))
    a = n(V); return unit(np.where(np.linalg.norm(a, axis=-1, keepdims=True) < 3e-8, n(np.clip(V, .04, .96)), a))                # at the point of a cone: a little beside it
def at(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
    m = np.eye(4); a, b, c = ry, rx, rz
    Y = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); X = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    m[:3, :3] = Y @ X @ Z * s; m[:3, 3] = x, y, z; return m

# ---- shapes of patches
def around(prof, bump=lambda P, d: 0 * d[..., 0]):
    """Turned on a wheel: prof(V) -> r, y from the bottom up; bump pushes outwards."""
    def f(U, V, fine):
        a = U * TAU; r, y = prof(V); d = st(np.sin(a), 0 * a, np.cos(a)); P = d * r[..., None] + st(0 * y, y, 0 * y); return P + d * np.asarray(bump(P, d, U, V, fine))[..., None]
    return f
def line(pts):
    """A profile through points (at, r, y)."""
    p = np.array(pts, float); return lambda V: (np.interp(V, p[:, 0], p[:, 1]), np.interp(V, p[:, 0], p[:, 2]))
def curve(pts):
    """The same, but soft at the corners."""
    p = np.array(pts, float); x = np.linspace(-.1, 1.1, 481); g = [blur(np.interp(x, p[:, 0], p[:, i])[:, None], 6, (0,))[:, 0] for i in (1, 2)]; return lambda V: (np.interp(V, x, g[0]), np.interp(V, x, g[1]))
def flat(hx, hz, y=0, bump=None):
    """A face that looks up."""
    def f(U, V, fine): x, z = (U * 2 - 1) * hx, (1 - V * 2) * hz; h = np.full_like(x, y) if bump is None else y + bump(x, z, fine); return st(x, h, z)
    return f
FACE = [((0, 0, -1), (0, 1, 0), (1, 0, 0)), ((0, 0, 1), (0, 1, 0), (-1, 0, 0)), ((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((1, 0, 0), (0, 0, 1), (0, -1, 0)), ((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 1, 0), (0, 0, -1))]
def globe(k, radius):
    """One of six sides of a ball."""
    a, b, c = (np.array(q, float) for q in FACE[k])
    def f(U, V, fine): x, y = np.tan((U - .5) * PI / 2), np.tan((V - .5) * PI / 2); d = unit(x[..., None] * a + y[..., None] * b + c); return d * radius(d, fine)[..., None]
    return f
def pipe(path, r, bump=None, flatten=1.):
    """A tube along points; U goes round, V along."""
    p = np.array(path, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L /= L[-1]
    def mid(V): return st(*[np.interp(V, L, p[:, i]) for i in range(3)]) + np.minimum(V, 0)[..., None] * (p[1] - p[0]) / L[1] + np.maximum(V - 1, 0)[..., None] * (p[-1] - p[-2]) / (1 - L[-2])
    def f(U, V, fine):
        c = mid(V); W = np.clip(V, .02, .98); t = unit(mid(W + .02) - mid(W - .02)); ref = np.where(np.abs(t[..., 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); s = unit(np.cross(ref, t)); n = np.cross(t, s); a = U * TAU; h = r if bump is None else r + bump(U, V, fine)
        return c + (s * np.cos(a)[..., None] * flatten + n * np.sin(a)[..., None]) * np.asarray(h)[..., None]
    return f

# =====================================================================
#  STONE, WOOD, ROPE: colour and relief from the scans
# =====================================================================
def rockd(P, N, size=1.7, a='Rock030'): return tri(scan(a, 'd'), P, N, size)
def mossy(c, P, N, amount, seed=0, up=.6):
    """Moss where it is damp: what faces up, and in patches."""
    m = noise(P, 1.7, seed + 40, 4) * .55 + noise(P, 9, seed + 41, 2) * .25 + (N[..., 1] * up) + amount; k = step(.25, .6, m)
    g = grade(tri(scan('Moss002'), P, N, .8), '#5d6a2c', 1.25); return mix(c, g, k * .92)
def wet(c, P, N, seed=0): return c * (1 + .2 * noise(P, .9, seed + 3, 3))[..., None]
def stonecol(P, N, to='#8d867a', seed=0, moss=-.2, a='rock_boulder_dry', size=1.6, k=1.15, deep=None):
    c = grade(tri(even(a), P, N, size), to, k); c = wet(c, P, N, seed); g = tri(even('granular_concrete'), P, N, .7) @ np.array([.3, .59, .11]); c = c * (g / g.mean())[..., None] ** .8
    if deep is not None: c = mix(c, c * [.60, .57, .51], np.clip(deep, 0, 1)); c = mossy(c, P, N, moss + deep * .5, seed)
    else: c = mossy(c, P, N, moss, seed)
    return c
def ropebump(turns, r, k=.22): return lambda U, V, fine: r * k * (np.abs(np.sin((U * 3 + V * turns) * PI)) - .6) if fine else 0 * U
def ropecol(turns, len_=1.):
    def col(P, N, U, V): g = np.abs(np.sin((U * 3 + V * turns) * PI)); im = scan('Rope001')[:512]; c = grade(pic(im, U * .5, V * len_), '#a68a5c', 1.1); return c * (.42 + .66 * g ** .6)[..., None] * (1 + .12 * noise(P, 14, 5, 2))[..., None]
    return col
def iron(P, N, U, V): c = tri(scan('Metal022'), P, N, .9); r = step(.12, .3, c[..., 0] - c[..., 2]); return mix(grade(c, '#4b4a4a', .8), grade(c, '#6b4128', 1.1), r * .75) * (1 + .2 * noise(P, 6, 9, 2))[..., None]
def endgrain(P, r, cx=0., cz=0., axes=(0, 2)):
    """The sawn end of a trunk of radius r."""
    u, v = (P[..., axes[0]] - cx) / r, (P[..., axes[1]] - cz) / r; return pic(scan('TreeEnd005'), .5 + u * .455, .47 - v * .4)

# ---- carvings: height in metres at a place on a flat face
def bump(x, y, cx, cy, rx, ry=None, h=1., p=2.): q = ((x - cx) / rx) ** 2 + ((y - cy) / (ry or rx)) ** 2; return h * np.clip(1 - q ** (p / 2), 0, 1) ** .5
def curl(x, y, cx, cy, r, h, turns=1.75, dir=1, a0=0.):
    """A cloud curl: a round boss with a groove that winds inwards."""
    dx, dy = x - cx, y - cy; q = np.hypot(dx, dy) / r; a = np.arctan2(dy, dx) * dir + a0; w = np.abs(((q * turns - a / TAU) % 1) - .5) * 2
    return np.where(q < 1, h * (np.clip(1 - q ** 4, 0, 1) ** .5 * .55 + .45 * step(.12, .55, w)), 0)
def stroke(x, y, pts, w, h, taper=.35):
    """A raised line through points, thinner at its ends."""
    p = np.array(pts, float); t = np.linspace(0, 1, len(p)); tt = np.linspace(0, 1, 40); q = np.stack([blur(np.interp(tt, t, p[:, i])[:, None], 2.2, (0,))[:, 0] for i in (0, 1)], 1); out = 0 * x
    for i in range(len(q) - 1):
        a, b = q[i], q[i + 1]; d = b - a; l = d @ d + 1e-12; k = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / l, 0, 1); e = np.hypot(x - a[0] - d[0] * k, y - a[1] - d[1] * k); ww = w * (1 - taper * abs(2 * (i + k) / (len(q) - 1) - 1) ** 2); out = np.maximum(out, h * np.clip(1 - (e / ww) ** 2, 0, 1) ** .5)
    return out
def fret(x, w): t = (x / w) % 1; return t
def lion(x, y, W, H):
    """The guardian lion on the pushing face; x -W..W, y -H..H."""
    s = min(W, H); X, Y = x / s / 1.13, y / s / 1.06; A = np.abs(X); h = 0 * X; m = np.maximum
    edge = np.minimum(W - np.abs(x), H - np.abs(y)) / s; h = m(h, .1 * step(0, .05, edge) * step(.19, .15, edge)); h = m(h, .035 * step(.22, .3, edge))
    for cx, cy, r, d in ((0, .73, .17, 1), (.33, .7, .16, -1), (.6, .5, .17, 1), (.72, .2, .16, -1), (.73, -.12, .15, 1), (.66, -.42, .15, -1)): h = m(h, curl(A if cx else X, Y, cx, cy, r, .15, 1.8, d))
    h = m(h, bump(A, Y, .0, .08, .56, .58, .16, 3)); h = m(h, .1 + stroke(A, Y, [(.06, .24), (.2, .36), (.42, .4), (.56, .52)], .1, .15) * (1 + .15 * np.sin(A * 60)))        # brows
    h = np.where(np.hypot(A - .27, Y - .14) < .15, m(.09, .06 + bump(A, Y, .27, .14, .13, .115, .17)), h); h = h - .05 * step(.055, .03, np.hypot(A - .26, Y - .13)); h = m(h, .12 + stroke(A, Y, [(.1, .1), (.18, .24), (.32, .27), (.44, .15)], .035, .09, 0))
    h = m(h, .1 + bump(A, Y, 0, .12, .09, .2, .12)); h = m(h, .08 + bump(X, Y, 0, -.06, .2, .12, .24)); h = m(h, .08 + bump(A, Y, .14, -.09, .1, .085, .2)); h = h - .12 * step(.055, .02, np.hypot((A - .1), (Y + .13) * 1.4))      # nose
    h = m(h, .08 + bump(A, Y, .26, -.2, .22, .13, .18) * (1 - .12 * step(.4, .9, np.sin((A * .5 - Y) * 70))))                                                   # cheeks with whiskers
    mouth = step(1.05, .92, np.hypot(A / .36, (Y + .41) / .15)); h = h * (1 - mouth) - .06 * mouth; h = m(h, stroke(A, Y, [(0, -.27), (.2, -.3), (.36, -.33), (.4, -.45), (.3, -.56), (0, -.59)], .045, .17, 0))
    for cx, w, l in ((.05, .055, .075), (.155, .05, .07), (.255, .055, .17)): h = m(h, np.where(Y < -.27, bump(A, Y, cx, -.3, w, l, .13, 4), 0))                                   # teeth, fangs
    h = m(h, np.where(Y < -.44, bump(A, Y, 0, -.56, .17, .1, .1), 0)); h = m(h, .02 + curl(A, Y, .2, -.76, .13, .12, 1.6, -1)); h = m(h, curl(X, Y, 0, -.72, .1, .12, 1.4)); return h * s
def clouds(x, y, W, H, frame=True):
    """Lucky clouds that drift past; x repeats at 2W when there is no frame."""
    s = H; X, Y = x / s / 1.2, y / s / 1.13; w = W / s / 1.2; h = 0 * X; m = np.maximum
    for k in (-1, 0, 1) if not frame else (0,):
        q = X - k * 2 * w
        for a, b, r, d, a0 in ((-.12, .2, .34, 1, 0), (.36, .0, .27, -1, 2.6), (-.62, -.06, .27, 1, .7), (.1, -.3, .22, -1, 1.2), (.78, .3, .2, 1, 0), (-.86, .42, .18, -1, 2), (.74, -.42, .18, 1, 3)): h = m(h, curl(q, Y, a, b, r, .15, 1.9, d, a0))
        for i, o in enumerate((0, .1, .2)): h = m(h, stroke(q, Y, [(-1.15 * min(1, w), -.52 + o * .6), (-.5, -.42 - o * .5), (0, -.55 - o * .4), (.5, -.3 - o), (1.15 * min(1, w), -.12 - o)], .045, .09, .5))
        h = m(h, stroke(q, Y, [(-.4, .62), (0, .56), (.5, .64), (1, .5)], .045, .08, .6)); h = m(h, stroke(q, Y, [(-.3, .74), (.1, .69), (.55, .76)], .04, .07, .6))
    if frame: edge = np.minimum(W - np.abs(x), H - np.abs(y)) / s; h = h * step(.16, .24, edge); h = m(h, .1 * step(0, .05, edge) * step(.19, .15, edge))
    return h * s


# =====================================================================
#  THE MODELS
# =====================================================================
MODELS = {}
def model(f): MODELS[f.__name__.rstrip('_')] = f; return f

@model
def boulder():
    r = np.random.default_rng(4); cuts = unit(r.standard_normal((22, 3))); dep = r.uniform(.93, 1.03, 22)
    def radius(d, fine):
        q = 1.035 + .035 * noise(d, 1.6, 3, 2)
        for n, k in zip(cuts, dep): q = -np.log(np.exp(-q * 26) + np.exp(-np.clip(k / np.maximum(d @ n, .2), 0, 3) * 26)) / 26        # flat sides, a little rounded
        q = q + .018 * noise(d, 3.6, 8, 2)
        if fine: q = q + .06 * rockd(d, d, 1.5) + .012 * noise(d, 16, 2, 3) - .035 * step(.045, .0, np.abs(noise(d + .05 * noise(d, 7, 2, 2)[..., None], 1.5, 21, 3))) * step(-.1, .3, noise(d, 1.9, 33, 2))
        return q
    def col(P, N, U, V):
        d = unit(P); c = grade(tri(even('Rock030'), d, d, 1.15), '#877c6d', 1.35); h = np.linalg.norm(P, axis=-1) - radius(d, False); c = c * (.92 + 3.2 * h)[..., None]; c = mix(c, c * [1.12, 1.02, .86], step(-.3, .7, noise(d, 1.1, 6, 3)))
        c = mix(c, grade(tri(even('rock_boulder_dry'), d, d, .9), '#a79b88', 1.1), step(.15, .75, noise(d, 2.3, 12, 4)) * .55); return mossy(c, d, d, -.02, 3, 0)
    return [Patch(globe(k, radius), (150, 150), quads(9, 9), quads(4, 4), col, sky=0, ao=.8) for k in range(6)]

@model
def snowball():
    def radius(d, fine):
        q = .985 + .035 * noise(d, 2.2, 5, 2)
        if fine: q = q + .03 * noise(d, 5, 15, 4) + .035 * tri(scan('Snow010A', 'd'), d, d, 1.1) - .02 * step(.2, 0, np.abs(noise(d + .06 * noise(d, 6, 4, 2)[..., None], 1.6, 9, 3))) * step(0, .4, noise(d, 1.8, 14, 2))
        return q
    def col(P, N, U, V):
        d = unit(P); h = np.linalg.norm(P, axis=-1) - radius(d, False); c = grade(tri(scan('Snow010A'), d, d, 1.), '#e6edf4', 1.5); c = mix(c, c * [.70, .80, .90], step(.02, -.04, h) * .7); c = mix(c, c * [.88, .92, .96], step(-.2, .7, noise(d, 2.2, 51, 3)))
        return mix(c, grade(tri(even('Rock030'), d, d, 1.4), '#6d5f4c'), step(.7, .95, noise(d, 7.5, 31, 4)) * .7)       # some earth it took along
    return [Patch(globe(k, radius), (92, 92), quads(7, 7), quads(3, 3), col, sky=0, ao=.8) for k in range(6)]

@model
def plank():
    """Four old boards on two bearers, tied with rope. Half a metre each, across the bridge."""
    out = []; rnd = np.random.default_rng(3); T, B = 0, -.11; wood = even('brown_planks_03')
    L, W = 1.9, .262; zs = [-.825, -.275, .275, .825]; tilt = [(.018, -.01), (-.02, .012), (.012, .016), (-.012, -.014)]; ends = rnd.uniform(-.09, .0, (4, 2)); bow = [.0, -.03, -.018, .01]
    def height(i, x, z): return -.012 + tilt[i][0] * x / L + tilt[i][1] * z / W + bow[i] * np.cos(x / L * PI / 2)
    def crackd(i, x, z, seed): m = [.55, .1, -.25, -.7][i]; e = np.abs(x - m - .13 * noise(st(z * 6, i + 0 * x, 0 * x), 1, 7, 3) * 1.2); return step(.035, .0, e) * step(-.1, .25, noise(st(x * 0, z * 3, 0 * x + i), 1, 4, 2) + .35)
    def board(i):
        def f(U, V, fine):
            x, z = (U * 2 - 1) * L, (1 - V * 2) * W; e = np.where(x < 0, ends[i][0], ends[i][1]); x = x * (1 + e / L * np.abs(x / L) ** 6); w = np.maximum(np.abs(z) - W + .03, 0); h = height(i, x, z) - w * w * 9
            if fine: h = h + .02 * (pic(scan('brown_planks_03', 'd'), (V - .5) * .098 + .173 + i * .1106, U * 1.8 + i * .37)) - .035 * crackd(i, x, z, i) + .006 * noise(st(x * 3, z * 40, 0 * x + i), 1, 3, 2)
            return st(x, h, z + zs[i])
        return f
    def col(i):
        def c(P, N, U, V):
            q = grade(pic(wood, (V - .5) * .098 + .173 + i * .1106, U * 1.8 + i * .37), ['#8d7a63', '#7d6b57', '#93806a', '#83705a'][i], 1.45); x, z = (U * 2 - 1) * L, (1 - V * 2) * W; q = q * (1 - .75 * crackd(i, x, z, i))[..., None]
            q = q * (.78 + .22 * step(1., .93, np.abs(U * 2 - 1)) * step(1., .8, np.abs(V * 2 - 1)))[..., None]; q = mix(q, hexc('#b09a7c') * q / q.mean(), step(.55, .0, np.abs(x + .1)) * .25)       # worn where they walk
            return mossy(q, P * [1, 1, 1], N, -.98 + .35 * step(.7, 1, np.abs(U * 2 - 1)), i)
        return c
    side = lambda i, s: lambda U, V, fine: st((U * 2 - 1) * (L + .5 * (ends[i][0] + ends[i][1])) * s, B + (V * (T - B)) + bow[i] * np.cos((U * 2 - 1) * PI / 2) - .012 * V + tilt[i][0] * (U * 2 - 1) * s - .01 * V, zs[i] + s * (W + .004 - .012 * V + (.01 * pic(scan('rough_wood', 'd'), V * .2, U * 3) if fine else 0)))
    end = lambda i, s: lambda U, V, fine: st(s * (L + ends[i][int(s > 0)] - .006), B + V * (T - B) - .012 + tilt[i][0] * s, zs[i] - s * (U * 2 - 1) * W + 0 * V)
    first = Patch(side(0, 1), (440, 14), quads(4, 1), quads(1, 1), lambda P, N, U, V: grade(pic(even('rough_wood'), V * .15 + .3, U * 2.6), '#5f4f3e', 1.4) * (.6 + .4 * V)[..., None])
    e0 = Patch(end(0, 1), (60, 14), quads(1, 1), quads(1, 1), lambda P, N, U, V: grade(pic(even('rough_wood'), U, V * .1 + .4), '#776450', 1.2) * (.65 + .35 * V)[..., None])
    for i in range(4):
        out.append(Patch(board(i), (440, 60), quads(5, 1) if i in (1, 2) else quads(4, 1), quads(2, 1), col(i)))
        for s in (1, -1):
            out.append(first if (i, s) == (0, 1) else Patch(side(i, s), None, quads(4, 1), quads(1, 1), like=first)); out.append(e0 if (i, s) == (0, 1) else Patch(end(i, s), None, quads(1, 1), quads(1, 1), like=e0))
    def under(x): return lambda U, V, fine: st(x + .1 * np.interp(U, [0, .3, .7, 1], [-1, -1, 1, 1]), np.interp(U, [0, .3, .7, 1], [B, B - .19, B - .19, B]), 1.08 * (1 - 2 * V))
    for x in (-1.25, 1.25): out.append(Patch(under(x), None, knots([0, .3, .7, 1], [0, 1]), knots([0, .3, .7, 1], [0, 1]), like=first))
    gap = [-1.1, -.55, 0, .55, 1.1]; path = lambda x, d: [(x, -.2, -1.16)] + sum([[(x + d * .05, .035 + bow[i] * .4, z - .2), (x - d * .05, .035 + bow[i] * .4, z + .2)] + ([(x, -.05, z + .275)] if i < 3 else []) for i, z in enumerate(zs)], []) + [(x, -.2, 1.16)]
    rope = None
    for x, d in ((-1.25, 1), (1.25, -1)):
        p = Patch(pipe(path(x, d), .036, ropebump(22, .036)), (24, 232), quads(4, 13), quads(3, 9), ropecol(22, 3.), like=rope); rope = rope or p; out.append(p)
    for a in out: a.sky = .15
    return out

@model
def lotus():
    R, n = 1.7, 16
    def pet(a, k=n, o=0.): return np.abs(((a / TAU * k + o) % 1) - .5) * 2           # 0 in the middle of a petal, 1 between two
    def relief(x, z, fine):
        r, a = np.hypot(x, z), np.arctan2(x, z); h = -.05 * step(R - .1, R, r) ** 2 * 1.4
        h = h + .012 * step(.52, .47, r) - .01 * step(.47, .5, r) * step(.6, .55, r)
        if fine:
            t = pet(a); w = step(.96, .8, t) * 1.; tip = 1.62 - .26 * t ** 2.4; groove = np.minimum(step(0, .05, np.abs(r - tip)), step(0, .035, np.abs(t - 1) * r * TAU / n / 2)); inn = pet(a, 8, .5); tip2 = 1.08 - .24 * inn ** 2.2
            g2 = np.where(r < 1.13, np.minimum(step(0, .05, np.abs(r - tip2)), np.where(r < tip2, step(0, .04, np.abs(inn - 1) * r * TAU / 16), 1)), 1); g = np.where(r < tip2 + .02, g2, groove * np.where(r < tip2 + .02, 1, 1)); up = np.where(r < tip2, .02 * (1 - inn ** 2) + .02, .022 * (1 - t ** 2) * step(.95, 1.4, r))
            h = h + np.where(r > .55, up - .045 * (1 - g), 0); h = h - .008 * np.where((r > .62) & (r < tip2 - .05), step(.6, 1, np.sin(inn * 14)), 0)
            for cx, cz in [(0, 0)] + [(.29 * math.sin(i * TAU / 6), .29 * math.cos(i * TAU / 6)) for i in range(6)]: q = np.hypot(x - cx, z - cz); h = h - .045 * step(.085, .06, q) + .012 * np.exp(-((q - .105) / .02) ** 2)
            P = st(x, 0 * x, z); h = h + .016 * tri(scan('rock_boulder_dry', 'd'), P, st(0 * x, 0 * x + 1, 0 * x), 1.3) - .03 * step(.45, .8, noise(P, 2.7, 6, 4))
        return h
    top = flat(R, R, -.012, relief)
    def col(P, N, U, V):
        x, z = P[..., 0], P[..., 2]; r = np.hypot(x, z); d = np.clip(-(P[..., 1] + .012 - .012) / .05, 0, 1) * step(1.68, 1.6, r); c = stonecol(P, N, '#99958a', 2, -.72, deep=d * 1.2); c = mix(c, c * [1.1, 1.08, 1.02], step(1.1, .3, r)); return mix(c, c * [.86, .95, .84], step(1.2, 1.65, r + .1 * noise(P, 2, 3)))
    def rim(P, d, U, V, fine): t = pet(U * TAU); b = .0 + .075 * (1 - t ** 2.2) * np.sin(np.clip(V, 0, 1) * PI) ** .7; return b - .055 + (0 if not fine else -.05 * step(.86, 1, t) + .02 * tri(scan('rock_boulder_dry', 'd'), P, d, 1.3) + .012 * step(.6, 1, np.sin(t * 9)) * step(.2, .5, V))
    prof = curve([(0, 1.12, -.5), (.25, 1.42, -.4), (.6, 1.66, -.22), (1, 1.7, -.055)])
    sidecol = lambda P, N, U, V: stonecol(P, N, '#837e70', 5, -.42, deep=step(.8, 1, pet(U * TAU)) * .8 + .35 * (1 - V)) * (.55 + .45 * step(0, .5, V))[..., None]
    U = np.linspace(0, 1, 33)
    return [Patch(top, (280, 280), rings(32, [0, .3, .62, .94, 1.]), rings(12, [0, 1.]), col), Patch(around(prof, rim), (400, 60), knots(U, [0, .4, .75, 1]), knots(np.linspace(0, 1, 13), [0, .55, 1]), sidecol)]

@model
def post():
    """A plum blossom training post: a thick old trunk, an iron band, a rope to hold, a worn top."""
    R, band = .75, (-.46, -.2)
    y = lambda V: np.interp(V, [0, .2, .55, 1], [-6, -3.6, -1.6, -.05]); back = lambda Y: np.interp(Y, [-6, -3.6, -1.6, -.05], [0, .2, .55, 1])
    def prof(V): Y = y(V); return .7 + .02 * step(-3, -6, Y) - .035 * step(-.14, -.03, Y), Y
    def rough(P, d, U, V, fine):
        q = .02 * noise(P * [1, .3, 1], 1.6, 3, 2)
        if fine: q = q + .055 * pic(scan('rough_wood', 'd'), U * 3, P[..., 1] * .32) - .05 * step(.09, 0, np.abs(noise(P * [1, .12, 1], 2.4, 11, 2))) * step(-.1, .3, noise(P, .8, 4, 2))
        return q
    def col(P, N, U, V):
        c = grade(pic(even('rough_wood'), U * 3, P[..., 1] * .32), '#7f6a52', 1.35); Y = P[..., 1]; paint = step(-1.13, -1.09, Y + .03 * noise(P, 5, 2)) * step(-.5, -.54, Y) * step(.55, .1, noise(P * [1, .5, 1], 3.2, 17, 4)); c = mix(c, grade(pic(scan('rough_wood'), U * 3, Y * .32), '#74392c', 1.2), paint * .66 * step(-.6, .1, noise(P * [1, .25, 1], 7, 19, 3)))
        c = c * (1 - .3 * step(-2.2, -5.5, Y))[..., None]; return mossy(c, P, N, -.55 + .5 * step(-1.9, -4, Y), 8)
    def cap(x, z, fine):
        r = np.hypot(x, z) / .715; h = -.05 * np.clip(r, 0, 1) ** 5
        if fine: a = np.arctan2(x, z); h = h - .03 * step(.045, 0, np.abs(np.sin(a * 2.5 + .9 * noise(st(x, 0 * x, z), 2, 3)))) * step(.1, .5, r) - .012 * step(.2, 1, noise(st(x, 0 * x, z), 3.5, 5, 3)) + .004 * np.sin(r * 90 + 3 * noise(st(x, 0 * x, z), 2, 9))
        return h
    capcol = lambda P, N, U, V: mossy(grade(endgrain(P, .72), '#a08a6a', 1.5) * (.72 + .28 * step(1.02, .8, np.hypot(P[..., 0], P[..., 2]) / .72))[..., None], P, N, -1.02, 2)
    bp = curve([(0, .725, band[0]), (.08, .765, band[0] + .015), (.92, .765, band[1] - .015), (1, .72, band[1])])
    def nails(P, d, U, V, fine): a = np.abs(((U * 10) % 1) - .5) * TAU * .76 / 10; q = np.hypot(a - .0, (V - .5) * .26); return .03 * np.clip(1 - (q / .045) ** 2, 0, 1) ** .5 + .004 * noise(P, 20, 4, 2) - .006 * step(.1, .06, np.minimum(V, 1 - V)) if fine else 0 * U
    rp = lambda V: (.755 + 0 * V, -1.72 + .44 * V); hank = lambda P, d, U, V, fine: (.05 * np.abs(np.sin(V * PI * 5)) ** .6 + .012 * np.abs(np.sin((U * 46 + V * 5) * PI)) if fine else .036 * np.clip(np.sin(np.clip(V, 0, 1) * PI) * 4, 0, 1))
    hcol = lambda P, N, U, V: grade(pic(scan('Rope001')[:512], U * 6, V * .8), '#a3875a', 1.1) * (.35 + .7 * np.abs(np.sin(V * PI * 5)) ** .5)[..., None] * (.8 + .25 * np.abs(np.sin((U * 46 + V * 5) * PI)))[..., None]
    U = np.linspace(0, 1, 15); lo = np.linspace(0, 1, 9)
    return [Patch(around(prof, rough), (256, 250), knots(U, [0, .2, .55, back(-.5), back(-.12), 1]), knots(lo, [0, .55, 1]), col), Patch(flat(.715, .715, 0, cap), (112, 112), rings(14, [0, .6, 1.]), rings(8, [0, 1.]), capcol),
            Patch(around(bp, nails), (256, 26), knots(U, [0, .08, .92, 1]), knots(lo, [0, .5, 1]), iron), Patch(around(rp, hank), (256, 40), knots(U, [0, .12, .5, .88, 1]), knots(lo, [0, .5, 1]), hcol)]

@model
def icicle():
    r = np.random.default_rng(7); spikes = [(0, 0, .47, 2.98, 0, 0)] + [(q * math.sin(a), q * math.cos(a), w, l, .2 * math.sin(a) * -1., .2 * math.cos(a) * -1.) for q, a, w, l in ((.34, .5, .25, 1.85), (.36, 1.9, .22, 1.35), (.34, 3.2, .24, 2.1), (.37, 4.3, .21, 1.2), (.35, 5.4, .23, 1.6))]
    def spike(x, z, w, l, dx, dz, seed):
        def f(U, V, fine):                                            # V 0 is the point
            a = U * TAU; k = np.clip(V, -.02, 1.02); rr = w * (np.maximum(k, .0) ** .82 * .96 + .012) * (1 + .07 * np.sin(k * 13 + seed)); d = st(np.sin(a), 0 * a, np.cos(a)); c = st(x - dx * (1 - k) * 1.2 + .05 * np.sin(k * 5 + seed), -.24 - (l - .24) * (1 - k), z - dz * (1 - k) * 1.2); rr = rr * (1 + .12 * noise(st(np.sin(a), k * 1.5, np.cos(a)), 1.3, seed, 2))
            if fine: rr = rr * (1 + .022 * np.sin(k * l * 21 + 2.4 * noise(st(np.sin(a), k * 4, np.cos(a)), 1.2, 3, 2)) + .05 * noise(st(np.sin(a) * 2, k * 6, np.cos(a) * 2), 1.5, 5, 3))
            return c + d * rr[..., None]
        return f
    def col(P, N, U, V):
        c = grade(pic(even('Ice004'), U * 1.0, V * 1.1), '#a5cfe3', 1.15); k = np.clip(V, 0, 1); milk = step(-.3, .7, noise(st(np.sin(U * TAU) * 1.6, V * 2.2, np.cos(U * TAU) * 1.6), 1.6, 8, 4)); c = mix(c, hexc('#e9f5fb') + 0 * c, milk * .75); c = mix(c, hexc('#cfeaf6') + 0 * c, step(.35, .0, k) * .6)
        c = mix(c, hexc('#6fa9cb') + 0 * c, step(.55, .8, k) * step(1.05, .85, k) * .35 * (1 - milk)); return mix(c, hexc('#f4f8fc') + 0 * c, step(.86, .98, k + .06 * noise(P, 5, 2)))
    def lump(d, fine): q = .88 + .05 * noise(d, 2, 3, 2); return q + (.03 * noise(d, 5, 9, 3) if fine else 0)
    def root(U, V, fine):
        a = U * TAU; k = np.clip(V, 0, 1); d = st(np.sin(a), 0 * a, np.cos(a)); rr, yy = np.interp(k, [0, .2, .5, .75, 1], [.4, .6, .72, .62, .0]), np.interp(k, [0, .2, .5, .75, 1], [-.85, -.55, -.26, -.04, 0]) + .1 * noise(d + 3, 1.7, 4, 2) * np.interp(k, [0, .5, .75, 1], [1, .6, .3, 0]); return d * (rr * lump(d + [0, 1, 0] * (k - .5)[..., None], fine) / .88)[..., None] + st(0 * a, yy, 0 * a)
    snowc = lambda P, N, U, V: mix(grade(pic(even('Ice004'), U * 2, V * .4), '#b9dcec', 1.1), grade(tri(scan('Snow010A'), P, N, 1.), '#eef3f8', 1.3), step(-.5, -.12, P[..., 1] + .14 * noise(P, 3, 2, 3)))
    out = []; m = None
    for i, q in enumerate(spikes):
        big = i == 0; p = Patch(spike(*q, i), (128, 256), knots(np.linspace(0, 1, 10 if big else 7), [0, .12, .35, .6, .82, 1] if big else [0, .3, .65, 1]), knots(np.linspace(0, 1, 6 if big else 4), [0, .5, 1] if big else [0, 1]), col, 'ice', like=m, ao=.4, sky=.1); m = m or p; out.append(p)
    out.append(Patch(root, (192, 56), knots(np.linspace(0, 1, 13), [0, .2, .5, .75, 1]), knots(np.linspace(0, 1, 9), [0, .5, 1]), snowc, 'ice', ao=.6, sky=.1)); return out

@model
def piston():
    hx, hy, hz, b = 1.2, .9, 1.1, .05
    def face(W, H, carve):
        def rel(U, V, fine): x, y = (U * 2 - 1) * W, (V * 2 - 1) * H; h = carve(x, y, W, H) if fine else blurred(carve, W, H)(x, y); k = step(0, .06, np.minimum(W - np.abs(x), H - np.abs(y))); return x, y, h * k + (dip - .012 - .02 * fine) * (1 - k)
        return rel
    memo = {}
    def blurred(carve, W, H):
        if carve not in memo: q = np.linspace(-1, 1, 97); X, Y = np.meshgrid(q * W, q * H); memo[carve] = blur(np.pad(carve(X, Y, W, H), 10), 2.6)[10:-10, 10:-10]
        return lambda x, y: pic(np.pad(memo[carve], 1, 'edge')[::-1], ((x / W + 1) / 2 * 96 + 1.5) / 99, ((y / H + 1) / 2 * 96 + 1.5) / 99)
    wear = lambda P, N, fine: 0 if not fine else .014 * tri(scan('rock_boulder_dry', 'd'), P, N, 1.2) - .03 * step(.5, .85, noise(P, 3.1, 6, 4))
    dip = .07
    def pushside(s):
        rel = face(hz, hy, clouds)
        def f(U, V, fine): x, y, h = rel(U, V, fine); N = st(s + 0 * x, 0 * x, 0 * x); q = st(0 * x, y, x); return st(s * (hx - dip + h + wear(q, N, fine)), np.minimum(y, hy - .045) - hy, -s * x * (1 - .012 / hz))
        return f
    def frontside(s):
        rel = face(hx, hy, lion)
        def f(U, V, fine): x, y, h = rel(U, V, fine); N = st(0 * x, 0 * x, s + 0 * x); q = st(x, y, 0 * x); return st(s * x * (1 - .012 / hx), np.minimum(y, hy - .045) - hy, s * (hz - dip + h + wear(q, N, fine)))
        return f
    def topf(x, z, fine):
        e = np.minimum(hx - np.abs(x), hz - np.abs(z)); h = -.045 * step(.07, 0, e) ** 1.5
        if fine: P = st(x, 0 * x, z); h = h - .025 * step(.16, .19, e) * step(.26, .23, e) + wear(P, st(0 * x, 0 * x + 1, 0 * x), True) + .0
        return h
    def col(depth):
        def c(P, N, U, V): h = depth(P); return stonecol(P, N, '#96897a', 4, -.62, deep=step(.1, .01, h) * 1.15) * (.96 + 1.5 * np.clip(h - .05, -.05, .14))[..., None] * (.8 + .2 * step(-1.8, -1.2, P[..., 1]))[..., None]
        return c
    xd = col(lambda P: np.abs(P[..., 0]) - hx + dip); zd = col(lambda P: np.abs(P[..., 2]) - hz + dip); yd = col(lambda P: .09 + P[..., 1] * 2)
    l = Patch(pushside(1), (216, 176), quads(9, 6), quads(2, 2), xd, sky=.6); c = Patch(frontside(1), (232, 180), quads(13, 11), quads(3, 3), zd, sky=.6)
    t = Patch(flat(hx - .012, hz - .012, 0, topf), (128, 118), knots([0, .06, .94, 1], [0, .06, .94, 1]), quads(1, 1), yd)
    return [l, Patch(pushside(-1), None, l.low, l.lo, like=l), c, Patch(frontside(-1), None, c.low, c.lo, like=c), t, Patch(lambda U, V, fine: t.f(U, 1 - V, False) * [1, -1, 1] + [0, -2 * hy, 0], None, quads(1, 1), quads(1, 1), like=t)]

@model
def ram():
    """Hangs from the origin; the trunk lies along x, its middle 7 m lower."""
    y0, R, L = -7., .55, 1.3; turn = lambda P: st(P[..., 1], P[..., 2] * 0 + P[..., 0] * 1, P[..., 2])
    def lie(f): return lambda U, V, fine: (lambda q: st(q[..., 1], y0 - q[..., 0], q[..., 2]))(f(U, V, fine))                # an upright shape on its side
    def bark(P, d, U, V, fine):
        q = .025 * noise(P, 1.5, 3, 2)
        if fine: q = q + .07 * pic(scan('Bark012', 'd'), U * 2, P[..., 1] * .55) - .05 * step(.1, 0, np.abs(noise(P * [1, .3, 1], 1.7, 5, 2)))
        return q
    pf = lambda V: (.5 + .015 * np.cos(V * 9), -1.04 + 2.08 * V)
    def barkcol(P, N, U, V): X = P[..., 0]; bare = step(.15, .5, noise(st(np.sin(U * TAU), V * 1.6, np.cos(U * TAU)), 1.6, 12, 4)); c = grade(pic(even('Bark012'), U * 2, V * 1.14), '#7d654c', 1.5); c = mix(c, grade(pic(even('rough_wood'), U * 3, V * .7), '#a58a69', 1.3), bare * .9); return mossy(c, P, N, -.5, 5) * (.9 + .1 * N[..., 1])[..., None]
    trunk = Patch(lie(around(pf, bark)), (240, 170), knots(np.linspace(0, 1, 15), [0, .33, .66, 1]), knots(np.linspace(0, 1, 9), [0, 1]), barkcol)
    shoe = curve([(0, .56, .98), (.06, .585, 1.0), (.4, .575, 1.16), (.62, .5, 1.24), (.82, .3, 1.29), (1, .0, 1.31)])
    def rivet(P, d, U, V, fine): a = np.abs(((U * 9) % 1) - .5) * TAU * .57 / 9; q = np.hypot(a, (V - .22) * .42); return (.035 * np.clip(1 - (q / .055) ** 2, 0, 1) ** .5 + .006 * noise(P, 14, 3, 3) - .02 * step(.04, .0, np.abs(V - .42)) * (V < .6)) if fine else 0 * U
    ironc = lambda P, N, U, V: iron(P, N, U, V) * (.85 + .75 * step(.6, 1, V))[..., None]
    sh = Patch(lie(around(shoe, rivet)), (240, 60), knots(np.linspace(0, 1, 15), [0, .06, .42, .64, .84, 1]), knots(np.linspace(0, 1, 9), [0, .4, .75, 1]), ironc); other = Patch(sh.f, None, sh.low, sh.lo, like=sh); other.xf = at(0, 0, 0, PI); out = [trunk, sh, other]
    sling = None
    for x in (-.62, .62):
        for o in (-.05, .05):
            loop = [(x + o, y0 + .555 * math.cos(a), .555 * math.sin(a)) for a in np.linspace(0, TAU, 25)]; p = Patch(pipe(loop, .055, ropebump(26, .055)), (24, 150), quads(4, 12), quads(3, 7), ropecol(26, 3), like=sling); sling = sling or p; out.append(p)
    rope = None
    for x in (-.62, .62):
        for k in range(5): a, b = y0 + .52 + (-y0 - .52) * k / 5, y0 + .52 + (-y0 - .52) * (k + 1) / 5; p = Patch(pipe([(x, a, 0), (x, (a + b) / 2, 0), (x, b, 0)], .06, ropebump(9, .06)), (24, 120), quads(5, 1), quads(3, 1), ropecol(9, 1.4), 'rope', like=rope, ao=0); rope = rope or p; out.append(p)
    return out

@model
def sweeper():
    """A heavy bamboo pole along +x, with a red cloth round its end."""
    n, L = 8, 7.9; seg = L / n; R = .22
    def pole(i, kind):
        def f(U, V, fine):
            a = U * TAU; k = V * seg; e = np.minimum(np.abs(k), np.abs(k - seg)); r = R - .012 * i / n + .012 * np.exp(-(e / .05) ** 2) + (.0 if not fine else .014 * np.exp(-((e - .018) / .01) ** 2) - .02 * np.exp(-(e / .008) ** 2) + .003 * noise(st(np.sin(a) * 14, k * .8, np.cos(a) * 14), 1, kind, 2)); sag = -.05 * ((i + V) / n) ** 2
            return st(.0 + (i + V) * seg, r * np.cos(a) * 1. + sag, -r * np.sin(a) * -1.)
        return f
    def col(kind):
        def c(P, N, U, V):
            k = V * seg; e = np.minimum(np.abs(k), np.abs(k - seg)); w = st(np.sin(U * TAU), V * 1.2, np.cos(U * TAU)); q = grade(pic(scan('bamboo_veneer'), U * 1.4 + kind * .3, V * .7) ** 1.6, ['#a5854f', '#9a7f49', '#ab8c55'][kind], 1.3); q = mix(q, q * [.84, .9, .74], step(-.2, .7, noise(w, 1.4, kind + 3, 3))); q = q * (1 + .1 * np.sin(U * TAU * 11 + 2 * noise(w, 2, 4)))[..., None]
            q = q * (1 - .55 * np.exp(-(e / .022) ** 2))[..., None]; q = mix(q, hexc('#d8c894') + 0 * q, np.exp(-((e - .05) / .022) ** 2) * .4); return mix(q, q * .45, step(.55, .95, noise(w * [2, 1, 2], 2.2, kind + 9, 4)) * .7)
        return c
    ms = [Patch(pole(i, i), (110, 120), quads(9, 2), quads(5, 1), col(i), sky=0) for i in range(3)]; out = list(ms)
    for i in range(3, n): m = ms[(i * 2) % 3]; out.append(Patch(pole(i, i % 3), None, quads(9, 2), quads(5, 1), like=m))
    def wrap(U, V, fine):
        a = U * TAU; x = 7.75 + V * 1.35; r = np.interp(np.clip(V, 0, 1), [0, .04, .5, .9, 1], [.215, .245, .245, .25, .205])
        if fine: r = r + .02 * np.sin((V * 7.5 + U) * TAU) ** 2 * step(0, .05, V) + .006 * noise(st(np.sin(a) * 3, V * 9, np.cos(a) * 3), 1, 4, 3)
        return st(x, r * np.cos(a) - .05, r * np.sin(a))
    red = lambda P, N, U, V: grade(pic(scan('rough_linen'), U * 2, V * 2), '#a32a22', .8) * (.55 + .5 * np.sin((V * 7.5 + U) * TAU) ** 2)[..., None] * (1 + .15 * noise(P, 3, 7, 3))[..., None]
    w = Patch(wrap, (110, 110), knots(np.linspace(0, 1, 10), [0, .04, .5, 1]), quads(5, 1), red, sky=0); out.append(w)
    tip = lambda U, V, fine: st(9.1 + .02 * np.sqrt(np.clip(1 - (U * 2 - 1) ** 2 - (V * 2 - 1) ** 2, 0, 1)), (V * 2 - 1) * .205 - .05, -(U * 2 - 1) * .205); uv, t = rings(9, [0, 1.]); out.append(Patch(tip, None, (uv, t), rings(5, [0, 1.]), like=w))
    def tail(x, s, l):
        def f(U, V, fine): k = 1 - V; return st(x + (U - .5) * .17 + .05 * k * np.sin(s * 3), -.24 - l * k, s * .03 + .05 * np.sin(k * 5 + s) + .0 * U)
        return f
    for x, s, l in ((7.95, 1, .62), (8.12, -1, .5)):
        out.append(Patch(tail(x, s, l), None, quads(1, 3), quads(1, 1), like=w)); q = quads(1, 3); out.append(Patch(tail(x, s, l), None, (q[0], q[1][:, ::-1]), (quads(1, 1)[0], quads(1, 1)[1][:, ::-1]), like=w)); out[-1].back = True
    loop = [(7.86, -.045 + .262 * math.cos(a), .262 * math.sin(a)) for a in np.linspace(0, TAU, 19)]; r0 = Patch(pipe(loop, .035, ropebump(14, .035)), (24, 90), quads(4, 9), quads(3, 5), ropecol(14, 2), sky=0); out.append(r0); out.append(Patch(pipe([(x + 1.1, y, z) for x, y, z in loop], .035), None, quads(4, 9), quads(3, 5), like=r0))
    return out

@model
def sweephub():
    """The stone turntable the sweeper turns on."""
    pf = curve([(0, .9, 0), (.14, .9, .3), (.17, .74, .38), (.24, .7, .46), (.72, .7, 1.4), (.78, .82, 1.5), (.82, .86, 1.58), (.95, .86, 1.93), (1, .8, 2.)]); W = TAU * .7 / 8
    def carve(P, d, U, V, fine):
        r, y = pf(V)
        if not fine: return 0 * U
        h = .7 * step(.5, .56, y) * step(1.36, 1.3, y) * (clouds(((U * 4) % 1 - .5) * W * 2, y - .93, W, .43, False) - .06); a = (U * 18) % 1; p = np.abs(a - .5) * 2; h = h + np.where((y > .02) & (y < .32), .045 * (1 - p ** 2) ** .5 * step(.33, .26, y + .1 * p ** 2) - .02, 0); k = (U * 24) % 1; yy = (y - 1.6) / .3
        key = np.maximum(step(.1, .04, np.abs(yy - .12)), step(.1, .04, np.abs(yy - .9))); key = np.maximum(key, step(.12, .07, np.abs(k - .15)) * (yy > .1) * (yy < .9)); key = np.maximum(key, step(.1, .04, np.abs(yy - .62)) * (k > .15) * (k < .7)); key = np.maximum(key, step(.1, .05, np.abs(k - .68)) * (yy > .34) * (yy < .64)); h = h + np.where((yy > 0) & (yy < 1), .03 * key - .015, 0)
        return h + .014 * tri(scan('rock_boulder_dry', 'd'), P, d, 1.2) - .025 * step(.5, .85, noise(P, 3, 16, 4))
    def col(P, N, U, V): r, y = pf(V); h = np.hypot(P[..., 0], P[..., 2]) - r; return stonecol(P, N, '#94897b', 11, -.66 + .25 * step(.5, 0, y), deep=step(.015, -.05, h)) * (1 + 1.5 * np.clip(h, -.04, .06))[..., None]
    def cap(x, z, fine): r = np.hypot(x, z); h = 2 - .012 * step(.72, .8, r); return h + (0 if not fine else .03 * step(.36, .33, r) - .02 * step(.05, .02, np.abs(r - .55)) + .012 * tri(scan('rock_boulder_dry', 'd'), st(x, 0 * x, z), st(0 * x, 0 * x + 1, 0 * x), 1.2))
    ccol = lambda P, N, U, V: stonecol(P, N, '#a29788', 6, -.95, deep=step(1.99, 1.96, P[..., 1]) * step(.7, .6, np.hypot(P[..., 0], P[..., 2])))
    return [Patch(around(pf, carve), (340, 160), knots(np.linspace(0, 1, 19), [0, .14, .18, .25, .72, .79, .84, .95, 1]), knots(np.linspace(0, 1, 9), [0, .15, .2, .75, .85, 1]), col, sky=.45), Patch(flat(.825, .825, 0, cap), (100, 100), rings(18, [0, 1.]), rings(8, [0, 1.]), ccol)]

@model
def timber():
    """An old squared beam along x, 4 m, 0.5 m thick: the gate a ram hangs from."""
    def side(k):
        c, s = math.cos(k * PI / 2), math.sin(k * PI / 2)
        def f(U, V, fine):
            x, y = (U * 2 - 1) * 2, (V * 2 - 1) * .25; e = np.maximum(np.abs(y) - .2, 0); z = .25 - e * e * 9 + .012 * noise(st(x, y * 0 + k, 0 * x), .9, 3, 2) * 0
            if fine: z = z + .03 * pic(scan('rough_wood', 'd'), V * .5 + k * .5, U * 3) - .03 * step(.08, 0, np.abs(noise(st(x * .5, y * 5, 0 * x + k), 1.2, 5, 2)))
            return st(x, y * c + z * s, z * c - y * s)
        return f
    def col(k): return lambda P, N, U, V: grade(pic(even('rough_wood'), V * .5 + k * .5, U * 3), '#6f5a45', 1.45) * (.75 + .25 * step(1, .7, np.abs(V * 2 - 1)))[..., None]
    a, b = Patch(side(0), (300, 40), quads(2, 1), quads(1, 1), col(0)), Patch(side(1), (300, 40), quads(2, 1), quads(1, 1), col(1)); out = [a, b, Patch(side(2), None, a.low, a.lo, like=a), Patch(side(3), None, b.low, b.lo, like=b)]
    e = Patch(lambda U, V, fine: st(2 + 0 * U, (V * 2 - 1) * .24, (1 - U * 2) * .24), (40, 40), quads(1, 1), quads(1, 1), lambda P, N, U, V: grade(endgrain(P, .4, axes=(1, 2)), '#8a7354', 1.4)); out += [e, Patch(e.f, None, e.low, e.lo, like=e, xf=at(ry=PI))]
    return out

@model
def icebeam():
    """A beam deep in ice and snow, 4 m along x, with a fringe of small icicles; the origin is its underside."""
    def body(U, V, fine):                                             # U along, V over the top from front to back
        x = (U * 2 - 1) * 2; a = V * TAU; p = st(x * PI / 2, 0 * x, 0 * x); w = noise(st(np.sin(x * PI / 2) * 1.3, np.cos(x * PI / 2) * 1.3, np.sin(a)), 1.2, 6, 2); d = .3 + .04 * w; up = np.cos(a); r = d * (1 + .25 * np.clip(up, 0, 1) ** 2)
        if fine: r = r + .02 * noise(st(np.sin(x * PI / 2) * 4, np.cos(x * PI / 2) * 4 + np.cos(a) * 2, np.sin(a) * 2), 1.3, 3, 3)
        return st(x, .26 - r * np.cos(a + PI) * -1. * -1., r * np.sin(a + PI) * 1.2)
    col = lambda P, N, U, V: mix(grade(pic(even('Ice004'), U * 3, V * 1), '#9cc6dc', 1.2), grade(tri(scan('Snow010A'), P, N, 1.2), '#eef3f8', 1.3), step(-.1, .25, N[..., 1] + .25 * noise(P * [1, 1, 1], 3, 4, 3)))
    b = Patch(body, (200, 80), quads(6, 8), quads(1, 5), col, 'ice', ao=.4, sky=.1); out = [b]; r = np.random.default_rng(5); m = None
    for i in range(9):
        x, l, w = -1.8 + i * .45 + r.uniform(-.1, .1), r.uniform(.25, .8), r.uniform(.06, .1); f = (lambda x, l, w, z: lambda U, V, fine: st(x + w * (np.clip(V, 0, 1) ** .8 + .03) * np.sin(U * TAU), .1 - (l + .1) * (1 - V), z + w * (np.clip(V, 0, 1) ** .8 + .03) * np.cos(U * TAU)))(x, l, w, r.uniform(-.15, .15))
        p = Patch(f, (32, 64), quads(4, 2), quads(3, 1), lambda P, N, U, V: mix(grade(pic(even('Ice004'), U, V * .7), '#b5dcee', 1.1), hexc('#e8f5fb') + 0 * P, .4 + .3 * np.sin(V * 9)), 'ice', like=m, ao=.4, sky=.1); m = m or p; out.append(p)
    return out


# =====================================================================
#  THE PICTURE
# =====================================================================
def places(ps):
    """Give every patch a place in the picture; all a little smaller when it is full."""
    size = [p.px for p in ps]
    for k in np.arange(1.2, .7, -.01):
        for p, s in zip(ps, size): p.px = tuple(max(12, int(q * k)) for q in s)
        for way in range(6):
            if fits(ps, way): print('scale', round(k, 2)); return
def fits(ps, way):
    free = [(0, 0, SIZE, SIZE)]; todo = sorted(ps, key=[lambda p: -max(p.px) * 4 - min(p.px), lambda p: -p.px[0] * p.px[1], lambda p: -p.px[1] * 9 - p.px[0]][way % 3]); need = lambda p: (p.px[0] + 2 * GUT, p.px[1] + 2 * GUT)
    for p in todo:
        w, h = need(p); fit = [((min(f[2] - w, f[3] - h), max(f[2] - w, f[3] - h)) if way < 3 else (f[1] + h, f[0]), f) for f in free if f[2] >= w and f[3] >= h]
        if not fit: return False
        x, y = min(fit)[1][:2]; p.rect = (x + GUT, y + GUT); out = []
        for a, b, c, d in free:
            if x >= a + c or x + w <= a or y >= b + d or y + h <= b: out.append((a, b, c, d)); continue
            out += [q for q in ((a, b, x - a, d), (x + w, b, a + c - x - w, d), (a, b, c, y - b), (a, y + h, c, b + d - y - h)) if q[2] > 0 and q[3] > 0]
        free = [q for i, q in enumerate(out) if not any(i != j and r[0] <= q[0] and r[1] <= q[1] and r[0] + r[2] >= q[0] + q[2] and r[1] + r[3] >= q[1] + q[3] and (r != q or j < i) for j, r in enumerate(out))]
    return True

def paint(p, ao, C, M):
    """Colour and normals of one patch, computed at twice the size with a border around it."""
    (w, h), (x0, y0), S = p.px, p.rect, 2; q = GUT
    us = (np.arange(-q * S, (w + q) * S) + .5) / S / w; vs = 1 - (np.arange(-q * S, (h + q) * S) + .5) / S / h; U, V = np.meshgrid(us, vs); half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, *a.shape[2:]).mean((1, 3))
    P = point(p, U, V, True); du = np.gradient(P, axis=1); dv = -np.gradient(P, axis=0); N = unit(np.cross(du, dv)); c = p.col(P, N, U, V); a = np.ones(c.shape[:2]) if ao is None else pic2(ao, U, V)
    a = 1 - p.ao * (1 - np.clip(a * 1.12, 0, 1)) ** .9 * .85; sky = 1 - p.sky * (1 - np.clip(N[..., 1] * .5 + .62, 0, 1)); c = c * (a * sky)[..., None]; c = half(np.clip(c, 0, 1)); N = unit(half(N))
    ys, xs = slice(y0 - q, y0 + h + q), slice(x0 - q, x0 + w + q); C[ys, xs] = c; m = tangent(p, N, U[::2, ::2] + .25 / w, V[::2, ::2] - .25 / h); M[ys, xs] = m
def pic2(a, U, V): h, w = a.shape; x = np.clip(U * w - .5, 0, w - 1.001); y = np.clip(V * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); f, g = x - i, y - j; return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
def tangent(p, N, U, V):
    """The fine normals as seen from the coarse triangles, the way three.js works them out."""
    uv, T = p.low; P, Nl = point(p, uv[:, 0], uv[:, 1], False), normals(p, uv[:, 0], uv[:, 1], False); out = np.zeros(N.shape); out[..., 2] = 1; got = np.zeros(U.shape, bool); w, h = p.px; Q = uv * [w, h]
    for pas in (0, 1):                                                 # first inside the triangles, then a little beyond them
        for t in T:
            a, b, c = Q[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(d) < 1e-9: continue
            X, Y = U * w, V * h; k = .02 if pas == 0 else 1.5; box = (X > min(Q[t, 0]) - 6) & (X < max(Q[t, 0]) + 6) & (Y > min(Q[t, 1]) - 6) & (Y < max(Q[t, 1]) + 6) & ~got
            if not box.any(): continue
            x, y = X[box], Y[box]; l1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; l2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; l0 = 1 - l1 - l2; ok = np.minimum(np.minimum(l0, l1), l2) > -k
            if not ok.any(): continue
            L = np.clip(np.stack([l0, l1, l2], 1)[ok], 0, 1); n = unit(L @ Nl[t]); e1, e2 = P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]; s1, s2 = Q[t[1]] - Q[t[0]], Q[t[2]] - Q[t[0]]; Pu, Pv = (e1 * s2[1] - e2 * s1[1]) / d, (e2 * s1[0] - e1 * s2[0]) / d; A, B = np.cross(Pv, n), np.cross(n, Pu); s = np.sqrt(np.maximum((A * A).sum(1), (B * B).sum(1)))[:, None] + 1e-12
            f = np.stack([A / s, B / s, n], 2); idx = np.argwhere(box)[ok]; hi = N[idx[:, 0], idx[:, 1]]; m = np.linalg.solve(f + 1e-6 * np.eye(3), hi[..., None])[..., 0]; m[:, 2] = np.maximum(m[:, 2], .15); out[idx[:, 0], idx[:, 1]] = unit(m); got[idx[:, 0], idx[:, 1]] = True
    return out

def occlusion(ps, samples=24):
    """How much sky every point sees, worked out by Blender for the whole model at once."""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = False; s.render.bake.target = 'VERTEX_COLORS'; w = bpy.data.worlds.new('w'); s.world = w; V = []; F = []; at0 = {}; n = 0
    for p in ps:
        if getattr(p, 'back', False): continue
        k = p.px if p.px and not p.like else None; nu, nv = (max(4, int(k[0] * .8)), max(4, int(k[1] * .8))) if k else (24, 12); U, W = np.meshgrid((np.arange(nu) + .5) / nu, (np.arange(nv) + .5) / nv)
        if not k: uv, T = p.low; q = point(p, uv[:, 0], uv[:, 1], False); V.append(q); F += (T + n).tolist(); n += len(q); continue
        q = point(p, U, W, True).reshape(-1, 3); i = np.arange(nu * nv).reshape(nv, nu); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
        if p.low[0].shape[0] and abs(p.low[0][0] - .5).max() < 1e-9: r = np.hypot(U - .5, W - .5).ravel(); f = f[(r[f] < .5).all(1)]
        at0[id(p)] = (n, nv, nu); V.append(q); F += (f + n).tolist(); n += len(q)
    V = np.concatenate(V); me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], F); me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ob = bpy.data.objects.new('m', me); s.collection.objects.link(ob); w.light_settings.distance = .35 * min(3., float(np.linalg.norm(np.ptp(V, 0))))
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO'); a = np.zeros(len(V) * 4, np.float32); me.color_attributes['Color'].data.foreach_get('color', a); a = a[::4]
    return {k: blur(np.pad(a[o:o + nv * nu].reshape(nv, nu), 3, 'edge'), .9)[3:-3, 3:-3] for k, (o, nv, nu) in at0.items()}


# =====================================================================
#  THE FILE
# =====================================================================
def mesh(ps, lo):
    """The triangles of a model, per material."""
    out = {}
    for p in ps:
        m = p.like or p; uv, T = p.lo if lo else p.low; P = point(p, uv[:, 0], uv[:, 1], False); N = normals(p, uv[:, 0], uv[:, 1], False)
        if getattr(p, 'back', False): N = -N
        X = np.stack([(m.rect[0] + uv[:, 0] * m.px[0]) / SIZE, (m.rect[1] + (1 - uv[:, 1]) * m.px[1]) / SIZE], 1); T = T[np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) > 1e-7]
        q = out.setdefault(p.mat, [[], [], [], [], 0]); q[0].append(P); q[1].append(N); q[2].append(X); q[3].append(T + q[4]); q[4] += len(P)
    return {k: [np.concatenate(a) for a in v[:4]] for k, v in out.items()}
MATS = {'scan': dict(name='danger', rough=.9), 'rope': dict(name='danger rope', rough=.95), 'ice': dict(name='danger ice', rough=.16, glow=(.03, .06, .08))}
def glb(models, C, M, path):
    J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp']); B = bytearray()
    def view(b, t=None):
        B.extend(b'\0' * (-len(B) % 4)); v = dict(buffer=0, byteOffset=len(B), byteLength=len(b)); t and v.update(target=t); B.extend(b); J['bufferViews'].append(v); return len(J['bufferViews']) - 1
    def acc(a, typ, ct, t, mm=False): d = dict(bufferView=view(a.tobytes(), t), componentType=ct, count=len(a) if typ != 'SCALAR' else a.size, type=typ); mm and d.update(min=[float(x) for x in a.min(0)], max=[float(x) for x in a.max(0)]); J['accessors'].append(d); return len(J['accessors']) - 1
    for im, q in ((C, 84), (M, 88)): b = io.BytesIO(); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6); J['images'].append(dict(bufferView=view(b.getvalue()), mimeType='image/webp')); J['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(J['images']) - 1)))); print('webp', len(b.getvalue()) // 1024, 'KB')
    ids = {}
    for k, m in MATS.items(): ids[k] = len(J['materials']); d = dict(name=m['name'], pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=m['rough']), normalTexture=dict(index=1)); 'glow' in m and d.update(emissiveFactor=list(m['glow'])); J['materials'].append(d)
    for n, ms in models.items():
        pr = []
        for k, (P, N, X, T) in ms.items(): pr.append(dict(attributes=dict(POSITION=acc(P.astype('<f4'), 'VEC3', 5126, 34962, True), NORMAL=acc(N.astype('<f4'), 'VEC3', 5126, 34962), TEXCOORD_0=acc(X.astype('<f4'), 'VEC2', 5126, 34962)), indices=acc(T.astype('<u2').ravel(), 'SCALAR', 5123, 34963), material=ids[k]))
        J['meshes'].append(dict(name=n, primitives=pr)); J['nodes'].append(dict(name=n, mesh=len(J['meshes']) - 1)); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    B.extend(b'\0' * (-len(B) % 4)); J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print('GLB', os.path.getsize(path) // 1024, 'KB')

def main():
    a = sys.argv[1:]
    if a[0] == 'fetch': return fetch()
    fast = '--fast' in a; a = [x for x in a if x[:2] != '--']; pick = a[2:] or list(MODELS); built = {n: MODELS[n]() for n in pick}; own = [p for ps in built.values() for p in dict.fromkeys(ps) if not p.like]; places(own); C = np.full((SIZE, SIZE, 3), .4); M = np.zeros((SIZE, SIZE, 3)); M[..., 2] = 1
    for n, ps in built.items():
        ao = {} if fast else occlusion(ps)
        for p in ps:
            if not p.like: paint(p, ao.get(id(p)), C, M)
        print(n, 'painted', flush=True)
    out = {}
    for n, ps in built.items():
        for lo in (False, True): out[n + ('_lo' if lo else '')] = mesh(ps, lo)
    print(' '.join(f'{n} {sum(len(q[3]) for q in m.values())}' for n, m in out.items())); M = M * .5 + .5; pre = os.path.splitext(a[1])[0]; [Image.fromarray((np.clip(i, 0, 1) * 255).astype(np.uint8)).save(f'{pre}_{k}.png') for i, k in ((C, 'c'), (M, 'n'))]; glb(out, C, M, a[1])
if __name__ == '__main__': main()
