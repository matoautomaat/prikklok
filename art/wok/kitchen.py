"""WOK WARS: the giant food and the props (web/wok/assets/kitchen.pack).

The shapes are made here with numpy, the picture sheets by props_tex.py from
CC0 photos (sources-props.md). Blender (as a Python module) bakes the shade in
the corners, makes the far versions (<name>_lo) and writes the glTF.

  python art/wok/props_tex.py get          the photos, once (WOK_SRC)
  python art/wok/kitchen.py glb            web/wok/assets/kitchen.glb
  python art/wok/kitchen.py glb --fast     the same without the baked shade
  python art/wok/pack.py web/wok/assets/kitchen.glb web/wok/assets/kitchen.pack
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
#  NOISE AND COLOUR: for the picture sheets of props_tex.py too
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
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(c0, c1, t): return np.asarray(c0, float) + (np.asarray(c1, float) - np.asarray(c0, float)) * t[..., None]
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def ramp(t, *stops):
    """stops: (position, '#hex')"""
    p = [s[0] for s in stops]; c = np.array([hexc(s[1]) for s in stops])
    return np.stack([np.interp(t, p, c[:, k]) for k in range(3)], -1)
def worley(seed, count, warp=0, n=N):
    """Cells round random points: distance to the nearest, to the second, and which one."""
    p = rs(seed).uniform(0, n, (count, 2)); y, x = np.mgrid[0:n, 0:n].astype(float); w = lambda a: (a + n / 2) % n - n / 2
    if warp: x = x + (noise(seed + 1, 5, hard=True) - .5) * warp; y = y + (noise(seed + 2, 5, hard=True) - .5) * warp
    d1 = np.full((n, n), 1e9); d2 = d1.copy(); idx = np.zeros((n, n), int)
    for i, (px, py) in enumerate(p):
        d = np.hypot(w(x - px), w(y - py)); m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); idx = np.where(m, i, idx); d1 = np.where(m, d, d1)
    return d1, d2, idx

# =====================================================================
#  SHAPES: a small numpy modelling kit (Y up)
# =====================================================================
def tri(t): t = np.asarray(t) % 1; return 1 - np.abs(t * 2 - 1)
def rot(ax, d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], float)

# the picture sheets of props_tex.py: width, height
SHEET = dict(wood=(1024, 1024), bamboo=(1024, 1024), dough=(512, 512), tofu=(1024, 512), snack=(512, 512), ice=(512, 512), onion=(1024, 512), porc=(1024, 1024), jar=(1024, 704), metal=(1024, 512), lacquer=(1024, 1024), lantern=(512, 256), chili=(512, 256))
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
    tint = None                                           # colour per point, times the baked shade
    def _v(s, by): return s.Q[..., 1] if by is None else np.clip((by[0] - s.V[np.where(s.F >= 0, s.F, 0)][..., 1]) / (by[0] - by[1]), 0, 1)
    def strip(s, m, y, h, reps=1., v=(0, 1), by=None, off=0., turn=False):
        """A band as wide as sheet m, wound round the part, or laid along it with turn. by: the heights of its top and bottom."""
        a, b = s.Q[..., 0], s._v(by); a, b = (s.Q[..., 1], tri(a)) if turn else (a, b); s.UV = np.stack([a * reps + off, 1 - (y + 1.5 + (v[0] + (v[1] - v[0]) * b) * (h - 3)) / SHEET[m][1]], -1); return s
    def cellm(s, m, c, ur=.5, v=(0, 1), by=None, turn=False):
        """A piece of sheet m (x, y, w, h), laid there and back ur times round the part."""
        a, b = s.Q[..., 0], s._v(by); a, b = (s.Q[..., 1], tri(a)) if turn else (a, b); s._cell(m, c, tri(a * ur), v[0] + (v[1] - v[0]) * b); return s
    def _cell(s, m, c, a, b): W, H = SHEET[m]; s.UV = np.stack([(c[0] + 1.5 + a * (c[2] - 3)) / W, 1 - (c[1] + 1.5 + b * (c[3] - 3)) / H], -1); return s
    def flat(s, m, c, R, ax='y'):
        """A piece of sheet m seen from above (y) or from the front (z); R: half of what it covers."""
        P = s.V[np.where(s.F >= 0, s.F, 0)]; R = (R, R) if np.isscalar(R) else R; return s._cell(m, c, P[..., 0] / R[0] * .5 + .5, (P[..., 2] if ax == 'y' else -P[..., 1]) / R[1] * .5 + .5)
    def block(s, m, side, top=None):
        """Every side of a block gets the whole piece; the top and the bottom may have their own."""
        lo, hi = s.V[s.F[s.F >= 0]].min(0), s.V[s.F[s.F >= 0]].max(0); n = np.abs(s.fn()); ax = n.argmax(1); P = np.clip((s.V[np.where(s.F >= 0, s.F, 0)] - lo) / (hi - lo), 0, 1); a = np.where((ax == 0)[:, None], P[..., 2], P[..., 0]); b = np.where((ax == 1)[:, None], P[..., 2], 1 - P[..., 1]); s._cell(m, side, a, b); U = s.UV.copy(); s._cell(m, top or side, a, b); s.UV[ax != 1] = U[ax != 1]; return s
    def beam(s, m, y, h, k, ax='x'):
        """A band along a beam, k widths of the sheet per unit of length; it fills every long side."""
        i = 'xyz'.index(ax); lo, hi = s.V.min(0), s.V.max(0); n = np.abs(s.fn()); d = n.argmax(1)[:, None]; P = s.V[np.where(s.F >= 0, s.F, 0)]; Q = (P - lo) / (hi - lo); j, l = [q for q in (0, 1, 2) if q != i]; o = np.where(d == j, Q[..., l], Q[..., j]); o = 1 - o if j == 1 or l == 1 else o; u = np.where(d == i, P[..., j], P[..., i]) * k; s.UV = np.stack([u, 1 - (y + 1.5 + o * (h - 3)) / SHEET[m][1]], -1); return s
    def box(s, k, off=0, turn=False):
        n = np.abs(s.fn()); ax = n.argmax(1)[:, None]; P = s.V[np.where(s.F >= 0, s.F, 0)]; x, y, z = P[..., 0], P[..., 1], P[..., 2]
        u = np.where(ax == 0, z, x); v = np.where(ax == 1, -z, y); s.UV = np.stack([v, u] if turn else [u, v], -1) * k + off; return s
    def bands(s, m, bs, reps=1):
        """bs: (end of the band along the profile 0..1, top px, height px)."""
        v = s.Q[..., 1]; c = v.mean(1); e = np.array([b[0] for b in bs]); k = np.minimum(np.searchsorted(e, c), len(bs) - 1); a = np.array([0] + [b[0] for b in bs[:-1]])[k][:, None]; b = e[k][:, None]
        p0 = np.array([b[1] for b in bs], float)[k][:, None] + 1.5; h = np.array([b[2] for b in bs], float)[k][:, None] - 3; s.UV = np.stack([s.Q[..., 0] * reps, 1 - (p0 + h * np.clip((v - a) / (b - a), 0, 1)) / SHEET[m][1]], -1); return s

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
def shade(*c): return lambda V: np.tile(np.array(c, float), (len(V), 1))
def rad(V): return np.hypot(V[:, 0], V[:, 2])
def grey(a): return np.repeat(np.asarray(a, float)[:, None], 3, 1)

# =====================================================================
#  ITEMS: platforms and obstacles (origin = centre of the top)
# =====================================================================
@item('board')
def _(g):
    j = lambda r, y, T: (r * (.993 + (.007 * np.sin(T * 3 + 1) + .005 * np.sin(T * 7) + .003 * np.sin(T * 13 + 2)) * (r > 2.5)), y)
    p = lathe(fil([(0, 0), (1.3, 0), (2.3, 0), (2.70, 0), (2.79, -.05), (2.93, -.05), (3.02, 0), (3.3, 0, .15), (3.3, -.35), (3.3, -.7, .2), (1.6, -.7), (0, -.7)], 2), 48, mod=j); top, side = p.cut(lambda x, y, z: (y > -.052) & (np.hypot(x, z) < 3.2))
    top.tint = lambda V: grey(1 - .5 * np.exp(-((rad(V) - 2.86) / .10) ** 2)); g.add(top.flat('wood', (0, 0, 728, 728), 3.374), 'wood'); g.add(side.strip('wood', 736, 160, 4, by=(0, -.7)), 'wood'); g.add(hoop(3.285, -.37, .20, .04, 48).strip('wood', 900, 48, 6), 'wood')
    for i in range(10): g.add(ball(.075, .05, .075, 6, 2).r('x', 90).at(0, -.37, 3.325).r('y', i * 36).strip('wood', 900, 48, .05), 'wood')

@item('dumpling')
def _(g):
    k = 14; pr = spl([(0, -.06), (.13, .0), (.27, -.02), (.40, -.13), (.62, -.16), (1.02, -.23), (1.38, -.43), (1.54, -.70), (1.46, -.93), (1.2, -1.08)], 2)[1:]; pr = np.concatenate([[(0, -.05)], pr[1:], [(0, -1.1)]])
    def mod(r, y, T):                                     # folds that wind up into the knot
        w = np.clip((y + .80) / .45, 0, 1); q = T * k + np.clip(1.5 - r, 0, 1.5) * 2.6; ph = np.cos(q) + .22 * np.sin(q); h = np.where(ph > 0, ph, ph * 1.35) * w
        return r * (1 + .050 * h * np.clip(r / .35, 0, 1)), y + .095 * (h - .3 * w) * np.clip(1.45 - r, 0, 1) ** .7 * np.clip(r / .3, 0, 1)
    p = lathe(pr, k * 4, mod=mod, sharp=78).strip('dough', 0, 336, 2, by=(.05, -1.12)); P = p.V[np.where(p.F >= 0, p.F, 0)]; p.UV[..., 0] += np.clip(1.5 - np.hypot(P[..., 0], P[..., 2]), 0, 1.5) * 2.6 / (TAU * 7)
    p.tint = lambda V: 1 - np.clip((-.35 - V[:, 1:2]) / .75, 0, 1) * np.array([.0, .10, .22]) - np.clip((.35 - rad(V)[:, None]) / .35, 0, 1) * np.array([.0, .05, .10]); g.add(p, 'dough')
    lf = lathe(fil([(0, -1.0), (1.05, -1.02), (1.36, -1.03), (1.52, -.95), (1.545, -.985), (1.05, -1.1), (0, -1.1)], 1), 32, mod=lambda r, y, T: (r * (1 + .035 * np.sin(T * 5) * (r > 1.2) + .012 * np.sin(T * 16) * (r > 1.4)), y + .05 * np.sin(T * 8 + 1) * (r > 1.4))); Q = np.hypot(*(lambda P: (P[..., 0], P[..., 2]))(lf.V[np.where(lf.F >= 0, lf.F, 0)])); lf.Q[..., 1] = np.clip(Q / 1.56, 0, 1); g.add(lf.strip('dough', 344, 168, 1), 'dough')
    r = rs(5)
    for i in range(9): a, q = r.uniform(0, TAU), r.uniform(.42, .62); g.add(cube(.055, .022, .028).strip('dough', 380 + i * 6, 14, .06, off=i * .13).r('y', r.uniform(0, 360)), 'dough', math.sin(a) * q, -.125, math.cos(a) * q)

def steamer_body(g, R, y1, y0, n=44, reps=2):
    a, b = outward(lathe(fil([(R - .12, y1 + .02), (R - .02, y1 + .02, .04), (R - .02, (y0 + y1) / 2), (R - .02, y0, .05), (R * .9, y0), (0, y0)], 1), n, closed=False)).cut(lambda x, y, z: (y < y0 + .002) & (np.hypot(x, z) < R * .8))
    g.add(a.flat('bamboo', (656, 0, 368, 368), R * .92), 'bamboo'); g.add(b.strip('bamboo', 656, 168, reps, by=(y1 + .02, y0)), 'bamboo')      # slats below: some hang over your head
    h = y1 - y0; w = max(.10 * R, .1)
    for i, y in enumerate((y1 - w * .9, y0 + w * .8)):
        g.add(hoop(R - .02, y, w, .03 * R, n).strip('bamboo', 832, 72, 2 * reps, off=.31 * i), 'bamboo')
        for a in (28, 205): [g.add(cube(.02 * R, w * .62, .022 * R).strip('bamboo', 968, 52, .04).at(0, y, R + .022 * R).r('y', a + d), 'bamboo') for d in (-5, 0, 5)]
@item('steamer', q=0.92)
def _(g):
    R = 1.65; steamer_body(g, R - .03, -.36, -1.3)
    p = lathe(fil([(0, 0), (.7, 0), (1.42, 0), (1.46, .03), (1.6, .03, .05), (R, -.02, .04), (R, -.2), (R, -.35, .05), (1.5, -.35)], 1), 44, closed=False); (p.fn()[:, 1].sum() < 0) and p.flip(); a, b = p.cut(lambda x, y, z: np.hypot(x, z) < 1.41); g.add(a.flat('bamboo', (0, 0, 640, 640), 1.45), 'bamboo'); b.Q[..., 1] = np.clip((b.Q[..., 1] - .69) / .31, 0, 1); g.add(b.strip('bamboo', 832, 72, 3), 'bamboo')
    g.add(hoop(R - .01, -.19, .1, .022, 44).strip('bamboo', 912, 48, 4), 'bamboo'); [g.add(cube(.03, .10, .03).strip('bamboo', 968, 52, .04).at(0, -.18, R + .02).r('y', 118 + d), 'bamboo') for d in (-6, 0, 6)]

@item('mill', q=0.86)
def _(g):
    pr = fil([(.24, 0), (.68, 0, .1), (.75, -.12, .08), (.72, -.30, .1), (.47, -.46, .08), (.47, -.56, .06), (.60, -.66, .08), (.70, -.98, .2), (.60, -1.34, .15), (.44, -1.62, .2), (.44, -1.9, .2), (.60, -2.35, .3), (.72, -2.62, .08), (.75, -2.72, .06), (.75, -3, .06), (0, -3)], 2)
    p = lathe(pr, 28, closed=False).cellm('wood', (736, 0, 288, 728), 2, by=(.12, -3)); p.tint = lambda V: 1 - (np.exp(-((V[:, 1:2] + .96) / .10) ** 2) * .42 + np.exp(-((V[:, 1:2] + 1.76) / .5) ** 2) * -.0) * np.array([.7, 1, 1]); g.add(p, 'wood')
    g.add(lathe(fil([(0, .035), (.16, .035, .04), (.25, .01, .02), (.25, -.05)], 1), 16, closed=False).strip('wood', 952, 32, .5), 'wood'); g.add(hoop(.46, -.51, .12, .05, 28).strip('wood', 952, 32, 1), 'wood'); g.add(hoop(.735, -2.66, .1, .025, 28).strip('wood', 952, 32, 1), 'wood')
    g.add(hoop(.69, -.98, .05, .012, 28).strip('wood', 952, 32, 1), 'wood')

def kernel(seed, s=1.):
    """A popped kernel: a few white puffs round the torn hull."""
    r = rs(seed); L = r.standard_normal((4, 3)) * [1, .8, 1]; L[:, 1] += .45; L /= np.linalg.norm(L, axis=1, keepdims=True); w = r.uniform(.80, 1.08, 4)
    f = lambda V: .40 + .66 * (np.clip(V @ L.T, 0, 1) ** 9 * w).sum(1) ** .28; p = ico(f, 1); d = np.linalg.norm(p.V, axis=1); q = 1 - np.clip((d - .46) / .46, 0, 1); p.Q[..., 1] = np.where(p.F >= 0, q[p.F], 0); p.sharp = 180; w3 = np.array([.0, .035, .13]) + np.array([.01, .04, .09]) * (seed % 3); c = 1 - w3 - q[:, None] * np.array([.14, .30, .52]); p.tint = lambda V: c; return p.strip('snack', 0, 168, .5, off=seed * .37).s_(s)
@item('popcorn')
def _(g):
    g.add(outward(lathe(fil([(1.26, -.03), (1.31, -.08), (1.29, -.25, .08), (1.16, -.4, .08), (0, -.4)], 1), 36, closed=False)).strip('snack', 440, 40, 3, by=(-.02, -.42)), 'snack'); g.add(torus(1.29, .055, 36, 6, -.045).strip('snack', 440, 40, 3), 'snack')
    g.add(fix(lathe([(0, -.13), (.7, -.13), (1.28, -.15)], 18, closed=False)).strip('snack', 60, 80, 1), 'snack')
    for i in range(23): a = i * 2.39996; q = 1.02 * math.sqrt((i + .5) / 23); g.add(kernel(i, .27 + .03 * (i % 3)).r('y', i * 77).at(math.sin(a) * q, -.165 + .02 * (i % 2), math.cos(a) * q), 'snack')
    for s in (90, -90): g.add(tube(spl([(-.3, -.1, 1.28), (-.24, -.09, 1.46), (.24, -.09, 1.46), (.3, -.1, 1.28)], 2), .05, 5).strip('snack', 440, 40, .2, turn=True).r('y', s), 'snack')
    g.add(hoop(1.292, -.22, .10, .02, 36).strip('snack', 484, 26, 4), 'snack')

@item('jar')
def _(g):
    R = .88; a, b = lathe(fil([(0, 0), (R * .55, 0), (R - .02, 0, .07), (R - .03, -.27, .06), (R * .75, -.28), (0, -.28)], 2), 28).cut(lambda x, y, z: (y > -.01) & (np.hypot(x, z) < R - .05)); g.add(a.flat('jar', (0, 516, 188, 188), .9), 'jar'); g.add(b.strip('jar', 492, 20, 2, by=(.02, -.3)), 'jar')
    pr = spl([(.66, -.26), (.66, -.42), (.74, -.54), (.86, -.68), (.88, -.86)], 2); pr = np.concatenate([pr, fil([(.89, -1.0), (.885, -1.5), (.84, -2.1), (.76, -2.55), (.75, -2.7, .05), (0, -2.7)], 2)]); g.add(outward(lathe(pr, 32, closed=False)).strip('jar', 0, 232, 1, by=(-.40, -2.7)), 'jar')
    g.add(torus(.68, .05, 28, 6, -.36).strip('jar', 468, 20, 3), 'jar')
    for s in (90, -90, 180): g.add(tube(spl([(-.16, -.70, .77), (-.13, -.62, .87), (.13, -.62, .87), (.16, -.70, .77)], 2), .05, 5).strip('jar', 10, 60, .1, turn=True, off=.05).r('y', s), 'jar')
@item('jar2', q=0.9)
def _(g):
    body = spl([(.62, -.26), (.62, -.40), (.76, -.55), (.87, -.80), (.89, -1.10), (.87, -1.70), (.80, -2.25), (.72, -2.52)], 2); pr = np.concatenate([body, [(.76, -2.58), (.76, -2.68), (.73, -2.7), (0, -2.7)]]); g.add(outward(lathe(pr, 32, closed=False)).strip('jar', 236, 168, 1, by=(-.5, -2.7)), 'jar')
    cl = lathe(np.concatenate([[(0, 0), (.6, 0), (.80, 0)], spl([(.86, -.03), (.89, -.16), (.75, -.33), (.68, -.40), (.80, -.50), (.92, -.64)], 2)]), 36, mod=lambda r, y, T: (r * (1 + .045 * np.sin(T * 9) * (y < -.2)), y + .05 * np.sin(T * 6) * (y < -.5)), closed=False); cl = fix(cl); a, b = cl.cut(lambda x, y, z: (y > -.02) & (np.hypot(x, z) < .82)); g.add(a.flat('jar', (192, 516, 188, 188), .84), 'jar'); g.add(b.strip('jar', 408, 56, 2, by=(0, -.68)), 'jar'); g.add(torus(.71, .055, 24, 6, -.40).strip('jar', 468, 20, 3), 'jar')
    for s_ in (-1, 1): g.add(tube(spl([(0, -.40, .74), (s_ * .13, -.50, .84), (s_ * .20, -.80, .90)], 2), [.04] * 4 + [.05], 6).strip('jar', 468, 20, .3, turn=True), 'jar')
    g.add(ball(.085, n=8, m=5).strip('jar', 468, 20, .3), 'jar', 0, -.41, .76)

@item('plate')
def _(g):
    p = fix(lathe([(0, -.035), (.75, -.035), (1.36, -.035), (1.46, -.03), (1.62, -.012), (1.80, .005), (2.04, .02), (2.09, .012)], 48, closed=False)).flat('porc', (0, 0, 680, 680), 2.115); p.tint = lambda V: 1 - .16 * np.exp(-((rad(V)[:, None] - 1.46) / .10) ** 2) * np.array([1, .8, .6]); g.add(p, 'porc')
    g.add(outward(lathe([(2.09, .012), (2.1, -.02), (2.06, -.07), (1.7, -.24), (1.42, -.36), (1.24, -.42), (1.24, -.48), (1.2, -.5), (0, -.5)], 48, closed=False)).bands('porc', [(.10, 968, 24), (.44, 688, 148), (.62, 996, 28), (1, 996, 28)], 2), 'porc')

def sauce(g, h, b_, y, drip, seed, t=.03):
    """A glaze that covers the top of a block and runs down its sides."""
    r = rs(seed); base = rrect(h - .02, b_ - .02, .16, 2, 9); n = len(base) - 1; d = np.clip(blur1(r.standard_normal(n), 1.3) * 1.6 + .45, .08, 1) * drip; d = np.append(d, d[0]); nx = rrect(h - .02 + .1, b_ - .02 + .1, .26, 2, 9) - base; nx /= np.linalg.norm(nx, axis=1, keepdims=True); rows = []
    for f, yy, o in ((0, 0, 0), (.5, 0, 0), (.92, 0, 0), (1, -.02, .012)): rows.append(np.stack([base[:, 0] * f + nx[:, 0] * o, np.full(n + 1, y + t + yy), base[:, 1] * f + nx[:, 1] * o], 1))
    for q, o in ((.12, .045), (.55, .05), (.86, .068), (1, .05), (1.02, .0)): rows.append(np.stack([base[:, 0] + nx[:, 0] * o, y - q * d, base[:, 1] + nx[:, 1] * o], 1))
    a, b = outward(grid(np.array(rows), closed=False)).cut(lambda X, Y, Z: Y > y + t - .021); g.add(a.flat('tofu', (520, 256, 150, 88), (h, b_)), 'tofu'); g.add(b.cellm('tofu', (520, 256, 504, 88), 2, v=(.15, 1)), 'tofu')
def blur1(a, s): k = np.exp(-.5 * (np.arange(-6, 7) / s) ** 2); return np.convolve(np.concatenate([a[-6:], a, a[:6]]), k / k.sum(), 'valid') * 2
def scallion_bit(g, x, y, z, s=.12, seed=0): r = rs(seed); a = lathe([(.55 * s, -.25 * s), (.55 * s, .3 * s), (s, .3 * s), (s, -.3 * s)], 8, closed=False); a.r('x', r.uniform(-14, 14)).r('z', r.uniform(-14, 14)); red = seed % 4 == 3; g.add(outward_ring(a, .78 * s).cellm('tofu', (520, 464 if red else 416, 504, 40), 1, v=(.15, .8)), 'tofu', x, y, z)
def outward_ring(p, R): return p.fixring(R, 0)
@item('tofu')
def _(g):
    p = rbox(.7, .55, .7, .11, 2, 3).at(0, -.55, 0); p.warp(lambda V: V + np.stack([.018 * np.sin(V[:, 1] * 5 + V[:, 2] * 3), 0 * V[:, 0], .018 * np.sin(V[:, 1] * 4 + V[:, 0] * 4)], 1)); g.add(p.block('tofu', (520, 0, 504, 248), (0, 0, 512, 512)), 'tofu'); sauce(g, .7, .7, -.005, .62, 3)
    for i, (x, z) in enumerate(((.42, .38), (-.40, .44), (.1, -.46), (-.46, -.28), (.47, -.12), (-.1, .1))): scallion_bit(g, x, .028, z, .1, i)
@item('tofuraft')
def _(g):
    p = rbox(1.8, .4, 1.4, .14, 2, (5, 2, 4)).at(0, -.4, 0); p.warp(lambda V: V + np.stack([.02 * np.sin(V[:, 2] * 3 + V[:, 1] * 4), 0 * V[:, 0], .02 * np.sin(V[:, 0] * 2.6)], 1)); g.add(p.block('tofu', (520, 0, 504, 248), (0, 0, 512, 512)), 'tofu')
    s = rrect(.41, 1.415, .12, 2, 4)                      # a seaweed strap round the middle
    P = np.stack([np.stack([np.full(len(s), x), s[:, 0] * k - .4 , s[:, 1] * k2], 1) for x, k, k2 in ((-.40, .985, .996), (-.38, 1.03, 1.012), (0, 1.03, 1.012), (.38, 1.03, 1.012), (.40, .985, .996))]); g.add(axial(grid(P, closed=False), -.4).cellm('tofu', (520, 352, 504, 56), 2), 'tofu')
    r = rs(8)
    for i in range(16):
        e = i % 4; x, z = [(r.uniform(-1.6, 1.6), 1.22), (1.6, r.uniform(-1.1, 1.1)), (r.uniform(-1.6, 1.6), -1.22), (-1.6, r.uniform(-1.1, 1.1))][e]
        if abs(x) > .55: scallion_bit(g, x + r.uniform(-.06, .06), .004, z + r.uniform(-.06, .06), .13, 20 + i)
def axial(p, cy):
    c = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1); c[:, 0] = 0; c[:, 1] -= cy; return p.flip() if (c * p.fn()).sum() < 0 else p

@item('tray')
def _(g):
    dark = shade(.30, .24, .26); p = loft(2.1, 1.7, .5, [(.30, -.035), (.20, -.03), (.12, .0)], 4, 2, True, False); g.add(fix(p).flat('lacquer', (0, 692, 440, 332), (2.1, 1.7)), 'lacquer')
    p = outward(loft(2.1, 1.7, .5, fil([(.03, .0), (0, -.05), (.05, -.2, .1), (.22, -.35, .06), (.4, -.35)], 1), 4, 2, False, True)).strip('lacquer', 0, 256, 2); p.tint = dark; g.add(p, 'lacquer')
    q = rrect(2.03, 1.63, .45, 4, 2)[:-1]; g.add(tube(np.stack([q[:, 0], np.full(len(q), .0), q[:, 1]], 1), .048, 6, closed=True).strip('lacquer', 536, 36, 2, turn=True), 'lacquer')
    for s in (-1, 1): g.add(tube(spl([(s * 2.0, -.10, -.55), (s * 2.18, -.08, -.42), (s * 2.24, -.07, 0), (s * 2.18, -.08, .42), (s * 2.0, -.10, .55)], 2), .06, 6).strip('lacquer', 536, 36, .2, turn=True), 'lacquer')

@item('sugar')
def _(g):
    r = rs(9)
    for i in range(8):
        x, z, l = (i & 1) * 2 - 1, (i >> 1 & 1) * 2 - 1, i >> 2; j = r.uniform(-.018, .018, 2) * l; p = rbox(.592, .40, .592, .085, 1, 1).r('y', r.uniform(-1.2, 1.2) * l); p.block('snack', (0, 176, 256, 256)); t = 1 - .05 * (i % 3); p.tint = shade(1, .985 * t ** .5, .95 * t); g.add(p, 'snack', x * .605 + j[0], -.40 - .80 * l, z * .605 + j[1])
    s = rrect(1.215, 1.215, .1, 2, 2); P = np.stack([np.stack([s[:, 0] * k, np.full(len(s), y), s[:, 1] * k], 1) for y, k in ((-.98, .99), (-.985, 1.012), (-1.42, 1.012), (-1.425, .99))]); g.add(outward(grid(P, closed=False)).cellm('snack', (264, 176, 248, 120), 2), 'snack')
    for a in (0, 90, 180, 270): g.add(cube(.33, .33, .015).flat('snack', (264, 304, 128, 128), .33, 'z').at(0, -1.2, 1.24).r('y', a), 'snack')

@item('icecube')
def _(g):
    p = rbox(1, .75, 1, .2, 2, 3).at(0, -.75, 0); n = lambda V: .05 * np.stack([np.sin(V[:, 1] * 4 + V[:, 2] * 2.3), 0 * V[:, 0], np.sin(V[:, 1] * 3.1 + V[:, 0] * 2.7 + 1)], 1); p.warp(lambda V: V + n(V) * np.clip(-V[:, 1:2] * 2, 0, 1)); p.block('ice', (0, 0, 512, 512)); p.tint = lambda V: 1 - np.clip(-V[:, 1:2] / 1.5, 0, 1) * np.array([.26, .12, .04]); g.add(p, 'ice')
    r = rs(4)
    for i in range(7): a = r.uniform(0, TAU); g.add(ico(lambda V: .8 + .2 * np.abs(V[:, 0]), 0).s_(r.uniform(.08, .17)).at(math.sin(a) * .98, r.choice([-.12, -1.42, -1.38]), math.cos(a) * .98).block('ice', (20, 20, 160, 160)), 'ice')

# =====================================================================
#  ITEMS: rolling, spinning, collecting (origin in the middle or at the pivot)
# =====================================================================
def onion(g, row):
    t = np.linspace(0, 1, 15); th = t * math.pi; r = np.sin(th) ** .86; x = -np.cos(th) * .97; x = np.where(x > .62, .62 + (x - .62) * 1.35, x); r = np.where(t > .82, r * (1 - .25 * (t - .82) / .18), r); r[0] = r[-1] = 0; up = lambda p: setattr(p, 'Q', np.stack([p.Q[..., 0], 1 - p.Q[..., 1]], -1)) or p
    rib = lambda R, y, T: (R * (1 + .018 * np.cos(T * 8) * (R > .2) + .012 * np.sin(T * 3 + 1)), y); p = lathe(np.stack([r, -x], 1), 28, mod=rib); g.add(up(p).strip('onion', row, 248, 1).r('z', 90), 'onion')
    q = lathe(np.stack([r[4:12] * 1.035 + .012, -x[4:12]], 1), 7, .3, 1.7, closed=False, mod=lambda R, y, T: (R + .10 * np.clip((T - 1.3) / .4, 0, 1) ** 2, y + .10 * np.sin(T * 9) * (np.abs(y) > .45))); q = outward(q); q.tint = shade(1, .96, .9); g.add(up(q).strip('onion', row, 248, .24, v=(.24, .82), off=.66).r('z', 90), 'onion'); b = q.copy().flip(); b.tint = shade(.8, .7, .6); g.add(b, 'onion')       # a loose layer of skin
    for a in (0, 130, 250): g.add(tube(spl([(.88, 0, 0), (1.02, .02, .03), (1.10, .07, .02), (1.20, .10 + .02, -.04)], 1), [.13, .085, .05, .03], 5).strip('onion', row, 14, 1).r('x', a), 'onion')
    for i in range(9): a = i / 9 * 360 + (i % 2) * 14; l = 1 + .25 * (i % 3); g.add(tube([(-.90, .05, 0), (-1.0, .09 * l, 0), (-1.08, .17 * l, .03)], [.026, .018, .010], 3, cap=False).strip('onion', row + 234, 14, .3, off=i * .11).r('x', a), 'onion')
@item('onion')
def _(g): onion(g, 0)
@item('onionred')
def _(g): onion(g, 256)
@item('coin')
def _(g):
    n = 20; a = np.linspace(0, TAU, n + 1) + TAU / 8; a[-1] = a[0]; c, s = np.cos(a), np.sin(a); sq = np.maximum(np.abs(c), np.abs(s)); q = np.stack([c / sq, s / sq], 1); ci = np.stack([c, s], 1); rows = []
    pr = [(0, .13, .05), (0, .175, .055), (0, .19, .030), (1, .33, .030), (1, .345, .06), (1, .405, .06), (1, .42, .045)]
    for f, r, z in pr + [(f, r, -z) for f, r, z in pr[::-1]]: xy = (q * (1 - f) + ci * f) * r; rows.append(np.concatenate([xy, np.full((n + 1, 1), z)], 1))
    rows.append(rows[0]); p = grid(np.array(rows), closed=False); c_ = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1); d = c_ * [1, 1, 0]; d /= np.linalg.norm(d, axis=1, keepdims=True); (((c_ - d * .28) * p.fn()).sum() < 0) and p.flip(); g.add(p.flat('metal', (520, 0, 240, 240), .425, 'z'), 'metal')

@item('powerbox')
def _(g):
    p = loft(.55, .55, .07, [(.0, .38), (.03, .0), (.09, -.5), (.12, -.55)], 2, 2, False, True); g.add(outward(p).strip('lacquer', 0, 256, 1, v=(.1, .6)), 'lacquer')
    for i in range(4): q = grid(np.array([[(-.42, .33, .556), (.42, .33, .556)], [(-.405, .0, .530), (.405, .0, .530)], [(-.385, -.47, .474), (.385, -.47, .474)]]), None, [0, .41, 1], closed=False); q = q.flip() if q.fn()[:, 2].sum() < 0 else q; g.add(q.cellm('lacquer', (832, 692, 192, 192), .5).r('y', i * 90), 'lacquer')
    p = loft(.58, .58, .09, fil([(.0, .60), (0, .40), (.05, .37)], 1), 2, 2, True, False); a, b = fix(p, False).cut(lambda x, y, z: y > .595); b = outward(b); g.add(fix(a).flat('lacquer', (448, 850, 170, 170), .59), 'lacquer'); g.add(b.strip('lacquer', 440, 92, .5, by=(.61, .38)), 'lacquer')
    for y in (.60, .385): q = rrect(.565, .565, .09, 2)[:-1]; g.add(tube(np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1), .026, 4, closed=True).strip('lacquer', 536, 36, 1, turn=True), 'lacquer')
    for sx in (-1, 1):
        for sz in (-1, 1): g.add(tube([(sx * .53, .36, sz * .53), (sx * .44, -.53, sz * .44)], .035, 5).strip('lacquer', 536, 36, .2, turn=True), 'lacquer'); 
    g.add(tube(spl([(-.17, .60, 0), (-.18, .78, 0), (0, .855, 0), (.18, .78, 0), (.17, .60, 0)], 2), .035, 6).strip('lacquer', 536, 36, .2, turn=True), 'lacquer')

def mini_dumpling(g, s, y, x=0, z=0, k=9, f=1):
    pr = spl([(0, .52), (.13, .58), (.24, .46), (.55, .34), (.86, .08), (.90, -.22), (.62, -.46)], f); pr = np.concatenate([pr, [(0, -.48)]]); pr[0, 0] = 0
    w = lambda y: np.clip((y + .15) / .3, 0, 1); p = lathe(pr, k * 3, mod=lambda r, y, T: (r * (1 + .09 * np.cos(T * k + r * 3) * w(y)), y + .06 * np.cos(T * k + r * 3) * w(y) * (r > .05)), sharp=70); p.strip('dough', 0, 336, 1, by=(.6, -.5)); g.add(p.s_(s), 'dough', x, y, z)
@item('p_soy')
def _(g):
    pr = np.concatenate([spl([(.085, .22), (.085, .14), (.13, .07), (.215, -.02), (.23, -.12), (.23, -.32)], 2), fil([(.23, -.36), (.21, -.4, .04), (0, -.4)], 1)]); g.add(outward(lathe(pr, 18, closed=False)).strip('jar', 0, 232, 1, by=(.2, -.42)), 'jar')
    g.add(lathe(fil([(0, .40), (.07, .40, .02), (.10, .33), (.105, .20, .02), (0, .20)], 1), 14).strip('jar', 408, 56, 1), 'jar'); g.add(hoop(.10, .22, .04, .015, 14).strip('jar', 468, 20, 1), 'jar')
@item('p_shield')
def _(g):
    p = lathe(fil([(0, .10), (.18, .095), (.34, .04), (.36, -.01), (.33, -.03), (.16, .03), (0, .04)], 1), 24); g.add(p.flat('bamboo', (120, 120, 400, 400), .37).r('x', 90), 'bamboo'); g.add(torus(.365, .035, 24, 6).strip('bamboo', 832, 72, 2).r('x', 90), 'bamboo'); g.add(lathe(fil([(0, .19), (.06, .18, .02), (.11, .12), (.13, .08), (0, .06)], 1), 12).strip('bamboo', 968, 52, 1).r('x', 90), 'bamboo')
def chilli(g, pts, rad, k=10, stem=1.):
    P = spl(pts, k // (len(pts) - 1)); t = np.linspace(0, 1, len(P)); R = rad * np.clip(1.02 - t ** 2.4, .04, 1) * np.clip(.62 + t * 5, 0, 1) * (1 + .05 * np.sin(t * 17)); g.add(tube(P, R, 10, 1 - .14 * np.sin(t * 9) ** 2, phase=.2).strip('chili', 0, 116, 1), 'chili'); d = P[0] - P[1]; d /= np.linalg.norm(d)
    s = tube(np.array([P[0] - d * rad * .5, P[0] + d * rad * .05, P[0] + d * rad * .45]), np.array([.98, .92, .42]) * rad * .80, 8); g.add(s.strip('chili', 120, 44, 1), 'chili'); q = P[0] + d * rad * .3; g.add(tube(spl([q, q + d * rad * .9 * stem, q + d * rad * 1.5 * stem + np.array([0, rad * .7 * stem, 0])], 2), [rad * .2] * 3 + [rad * .17, rad * .24], 6).strip('chili', 120, 44, .4), 'chili')
@item('p_chili')
def _(g): chilli(g, [(-.24, .20, 0), (-.06, .13, .02), (.14, -.05, .02), (.24, -.30, 0), (.20, -.44, 0)], .145, 8)
@item('p_bounce')
def _(g):
    t = np.linspace(0, 1, 34); a = t * TAU * 3.2; g.add(tube(np.stack([np.cos(a) * .17, -.36 + t * .32, np.sin(a) * .17], 1), .028, 5).cellm('metal', (520, 248, 504, 72), .5, turn=True), 'metal'); mini_dumpling(g, .36, .14, k=7, f=2); g.add(lathe(fil([(0, -.36), (.23, -.36, .02), (.25, -.42, .02), (0, -.42)], 1), 16).cellm('metal', (520, 400, 504, 44), 1), 'metal')
@item('p_rice')
def _(g):
    s = lambda t: np.stack([.36 * np.sin(t) * (1 + .10 * np.cos(3 * t)), .36 * np.cos(t) * (1 + .10 * np.cos(3 * t))], 1); a = np.linspace(0, TAU, 25); a[-1] = 0; q = s(a); rows = [np.concatenate([q * f, np.full((25, 1), z)], 1) for f, z in ((0, .19), (.45, .19), (.78, .165), (.96, .08), (1, 0), (.96, -.08), (.78, -.165), (.45, -.19), (0, -.19))]
    r = rs(3); g.add(grid(np.array(rows)).flat('snack', (0, 176, 256, 256), .42, 'z'), 'snack'); [g.add(ball(.022, .022, .042, 5, 3).r('y', r.uniform(0, 180)).r('z', r.uniform(0, 180)).at(math.sin(b) * .30, math.cos(b) * .30 * .95, z * .125).block('snack', (10, 190, 40, 40)), 'snack') for b, z in zip(r.uniform(-1.9, 1.9, 14), r.choice([-1, 1], 14))]; g.add(rbox(.135, .15, .205, .02).block('tofu', (520, 352, 504, 56)), 'tofu', 0, -.235, 0)
@item('p_whirl')
def _(g):
    g.add(lathe(fil([(0, -.12), (.2, -.11), (.36, .02), (.40, .06), (.415, .055), (.38, 0), (.22, -.15), (0, -.17)], 1), 24).flat('metal', (40, 40, 432, 432), .42), 'metal')
    for s in (90, -90): g.add(tube(spl([(-.10, .04, .40), (-.08, .06, .50), (.08, .06, .50), (.10, .04, .40)], 2), .022, 5).cellm('metal', (520, 480, 504, 32), .5, turn=True).r('y', s), 'metal')
    for k in range(2): t = np.linspace(0, 1, 16); a = t * TAU * .85 + k * math.pi; R = .30 - .20 * t; g.add(tube(np.stack([np.cos(a) * R, -.02 + t * .36, np.sin(a) * R], 1), .045 * np.sin(np.clip(t * 1.05 + .06, 0, 1) * math.pi) ** .7 + .006, 6).cellm('metal', (520, 400 if k else 248, 504, 44), .5, turn=True), 'metal')
@item('p_dash')
def _(g):
    for i, (x, y, z, a, b, c, rz) in enumerate(((0, 0, 0, .26, .17, .15, -12), (-.25, -.10, .02, .17, .13, .12, 30), (.26, .04, 0, .17, .12, .12, 20), (.10, .20, .02, .11, .17, .10, -15), (-.10, -.20, 0, .10, .14, .10, 10), (.33, -.10, .02, .09, .12, .085, 24))): g.add(ball(a, b, c, 12, 7).warp(lambda V, i=i: V * (1 + .05 * np.sin(V[:, :1] * 38 + i))).strip('chili', 168, 88, 1, off=i * .17).r('z', rz), 'chili', x, y, z)
def fortune(g, n, m, open_=0., s=1.):
    """Two puffed wings folded round a pinched crease."""
    u = np.linspace(-1, 1, n); a = np.abs(u); x = .40 * np.sign(u) * a ** .80 * (1 - .12 * open_); y = (.30 + .10 * open_) * a ** 1.5 - .17; z = -.10 * a ** 2; rad = .20 * (1 - a ** 4 * .86) * (.44 + .70 * np.clip(a * 2.3, 0, 1) ** .8); rad[0] = rad[-1] = .0
    f = np.linspace(0, TAU, m + 1); f[-1] = 0; P = np.zeros((n, m + 1, 3)); 
    for i in range(n): c, q = np.cos(f), np.sin(f); w = 1 + .34 * np.clip(q, 0, 1) ** 3; P[i] = np.stack([x[i] + np.sign(u[i]) * q * rad[i] * .30, y[i] + q * rad[i] * w, z[i] + c * rad[i] * .92], 1)
    p = grid(P).flat('tofu', (10, 10, 490, 490), .46, 'z'); g.add(p.s_(s), 'tofu'); g.add(tube(np.array([(.02, -.02, .10), (.10, -.10, .26), (.20, -.12, .40)]) * s, .055 * s, 4, .12, up=(0, 1, 0), cap=False).cellm('tofu', (540, 60, 200, 100), .5), 'tofu')
@item('p_cookie')
def _(g): fortune(g, 19, 12)
@item('cookie')
def _(g): fortune(g, 13, 10, 1.)
@item('ladle')
def _(g):
    st, bu, grip = (520, 248, 504, 72), (520, 324, 504, 72), (768, 0, 256, 240)
    g.add(tube(spl([(0, -.30, -.10), (0, -.12, .22), (0, .14, .20), (0, .22, -.02), (0, .10, -.22), (0, -.30, -.26), (0, -.8, -.20)], 2), .075, 8).cellm('metal', st, .5, turn=True), 'metal')
    y = np.array([-.6, -1.2, -2.6, -4.4, -5.6]); g.add(tube(np.stack([0 * y, y, -.20 + 0 * y], 1), [.10, .17, .15, .10, .10], 10, [1, .55, .55, .7, .8], up=(0, 0, 1)).cellm('metal', st, .5, turn=True), 'metal'); y = np.array([-1.0, -1.15, -1.8, -2.5, -2.62]); g.add(tube(np.stack([0 * y, y, -.20 + 0 * y], 1), [.17, .22, .20, .23, .17], 10, .62, up=(0, 0, 1)).cellm('metal', grip, 1), 'metal'); [g.add(ball(.05, .05, .03, 6, 3).cellm('metal', (520, 400, 504, 44), .5), 'metal', 0, q, -.055) for q in (-1.35, -2.3)]
    g.add(tube(spl([(0, -5.5, -.20), (0, -5.95, -.20), (0, -6.25, -.34), (0, -6.55, -.62)], 2), [.10, .10, .10, .11, .13, .15, .16], 8, .7, up=(0, 0, 1)).cellm('metal', st, .5, turn=True), 'metal')
    t = np.linspace(0, math.pi / 2, 8); o = np.stack([np.sin(t) * .95, -np.cos(t) * .95], 1); i = o[::-1] * .92; p = lathe(np.concatenate([o, [(1.0, .02), (.98, .06), (.90, .03)], i[1:]]), 28); P = p.V[np.where(p.F >= 0, p.F, 0)]; g.add(p.cellm('metal', bu, 2, by=(.10, -.95)).r('x', 58).at(0, -7, 0), 'metal')

# =====================================================================
#  ITEMS: big scenery (they stand on the floor)
# =====================================================================
@item('teapot', ground=True, q=0.8)
def _(g):
    G = (856, 0, 168, 480); pr = np.concatenate([spl([(1.35, 5.35), (1.9, 5.2), (2.9, 4.5), (3.4, 3.2), (3.1, 1.7), (2.2, .75)], 2), fil([(1.75, .5), (1.95, .1, .08), (1.9, 0), (0, 0)], 2)]); p = outward(lathe(pr, 40, closed=False)); y = p.V[np.where(p.F >= 0, p.F, 0)][..., 1]; m = p.V[np.where(p.F >= 0, p.F, p.F[:, :1])].mean(1)[:, 1]; p.strip('porc', 996, 28, 2)
    for y1, y0, t, h in ((4.65, 2.2, 688, 148), (2.25, .74, 840, 76), (6, 4.65, 920, 44)): q = (m < y1) & (m > y0); p.UV[q] = np.stack([p.Q[q][..., 0] * 2, 1 - (t + 2 + np.clip((y1 - y[q]) / (y1 - y0), 0, 1) * (h - 4)) / 1024], -1)
    g.add(p, 'porc'); g.add(lathe(fil([(0, 6.35), (.35, 6.3), (.6, 6.0), (1.2, 5.75), (1.55, 5.45, .06), (1.5, 5.3), (0, 5.3)], 2), 30).strip('porc', 840, 76, 1), 'porc'); g.add(ball(.42, .40, .42, 14, 8).strip('porc', 968, 24, 1), 'porc', 0, 6.6, 0); g.add(torus(1.52, .10, 36, 6, 5.36).strip('porc', 968, 24, 1), 'porc'); g.add(torus(1.86, .11, 36, 6, .32).strip('porc', 968, 24, 1), 'porc')
    pth = spl([(2.7, 2.2, 0), (3.7, 2.7, 0), (4.3, 3.7, 0), (4.95, 4.95, 0)], 2); t = np.linspace(0, 1, len(pth)); g.add(tube(pth, .95 - .62 * t ** .7, 12).cellm('porc', G, 1), 'porc'); g.add(tube([(4.72, 4.55, 0), (4.95, 4.95, 0), (5.02, 5.08, 0)], [.40, .42, .38], 12).strip('porc', 968, 24, 1), 'porc')
    pth = spl([(-2.6, 4.7, 0), (-3.6, 5.2, 0), (-4.6, 4.8, 0), (-4.85, 3.5, 0), (-4.2, 2.2, 0), (-3.0, 1.7, 0)], 2); g.add(tube(pth, .34, 10, 1.35).strip('porc', 920, 44, 1, turn=True), 'porc')
@item('steamerstack', ground=True, q=0.8)
def _(g):
    R = 5.6; y = 0
    for i in range(3): k = len(g.parts); steamer_body(g, R, y + 3.2, y, 40, 2); g.xf(k, rot('y', i * 50), (.18 * (i - 1), 0, .12 * (i % 2))); y += 3.3
    for i in range(5): a = -1.3 + i * .65; mini_dumpling(g, 1.55, y + .25, math.sin(a) * 3.5, math.cos(a) * 3.5, k=7)      # the top basket is full
    g.add(fix(lathe([(0, y - .35), (R * .92, y - .35)], 20, closed=False)).strip('dough', 344, 168, 2), 'dough')
    k = len(g.parts); p = fix(lathe(spl([(0, 1.95), (1.8, 1.8), (3.6, 1.35), (5.1, .6)], 1), 40, closed=False)); g.add(p.flat('bamboo', (0, 0, 640, 640), 5.3), 'bamboo'); g.add(outward(lathe([(5.0, .62), (5.3, .72), (5.7, .5), (5.75, -.45), (5.3, -.5)], 40, closed=False)).strip('bamboo', 656, 168, 2), 'bamboo'); g.add(fix(lathe([(0, -.1), (5.3, -.5)], 24, closed=False), False).flat('bamboo', (656, 0, 368, 368), 5.4), 'bamboo')
    for q in (0, 90): g.add(tube([(math.sin(math.radians(q)) * x, float(np.interp(abs(x), [0, 1.8, 3.6, 5.1], [1.95, 1.8, 1.35, .6])) + .03, math.cos(math.radians(q)) * x) for x in (-5.1, -3.6, -1.8, 0, 1.8, 3.6, 5.1)], .30, 4, .45, cap=False).strip('bamboo', 832, 72, 1, turn=True), 'bamboo')
    g.add(hoop(5.72, .02, .5, .16, 40).strip('bamboo', 832, 72, 4), 'bamboo'); g.add(tube(spl([(-1.2, 1.75, 0), (-1.0, 2.5, 0), (0, 2.85, 0), (1.0, 2.5, 0), (1.2, 1.75, 0)], 2), .27, 7, .7).strip('bamboo', 968, 52, .3, turn=True), 'bamboo'); g.xf(k, rot('y', 14) @ rot('x', -13), (.1, y + 1.55, -.75))
@item('chili', ground=True)
def _(g):
    chilli(g, [(-3.1, .85, .25), (-1.6, .95, -.35), (.6, .78, -.45), (2.6, .55, .35), (3.9, .42, 1.3)], .84, 16); chilli(g, [(-1.9, .55, 2.1), (-.6, .6, 1.7), (.9, .5, 1.75), (2.2, .32, 2.4)], .55, 12)

@item('lantern')
def _(g):
    k = 16; t = np.linspace(-.5, .5, 9); pr = np.stack([1.60 * np.cos(t * math.pi * .80) ** .62, -1.42 - 2 * .86 * t], 1); gilt = lambda p, r=1, turn=False: p.strip('lantern', 228, 28, r, turn=turn)
    p = outward(lathe(pr, k * 2, mod=lambda r, y, T: (r * (1 + .050 * np.abs(np.cos(T * k / 2)) ** 1.0), y), closed=False)).strip('lantern', 0, 184, 1, by=(pr[0, 1], pr[-1, 1]), off=.5 / 16); g.add(p, 'lantern'); R0 = pr[0, 0]
    for y, s in ((-.56, 1), (-2.28, -1)): g.add(gilt(lathe(fil([(0, s * .24), (.42, s * .24), (.5, s * .16), (R0 + .10, s * .06, .05), (R0 + .12, -s * .06, .04), (0, -s * .06)], 1), 24), 2), 'lantern', 0, y, 0)
    g.add(gilt(torus(.13, .035, 12, 5)).r('x', 90).at(0, -.13, 0), 'lantern'); g.add(tube([(0, -.24, 0), (0, -.36, 0)], .05, 6).strip('lantern', 188, 36, 1), 'lantern'); g.add(gilt(ball(.16, .13, .16, 12, 6)), 'lantern', 0, -2.66, 0); g.add(tube([(0, -2.5, 0), (0, -2.9, 0)], .04, 5, cap=False).strip('lantern', 188, 36, 1), 'lantern'); g.add(gilt(ball(.13, .11, .13, 10, 5)), 'lantern', 0, -2.86, 0)
    g.add(outward(lathe([(.10, -2.90), (.17, -3.05), (.20, -3.5), (.25, -4.0), (0, -3.94)], 12, closed=False, mod=lambda r, y, T: (r * (1 + .10 * np.cos(T * 6) * (y < -3)), y))).strip('lantern', 188, 36, 1), 'lantern'); g.add(gilt(hoop(.17, -3.10, .07, .02, 14)), 'lantern')

RED, TILES, CLOUDS, GILT, BEAM, STONE = (0, 256), (260, 176), (440, 92), (536, 36), (576, 64), (644, 40)
def lac(p, s, reps=1., **k): return p.strip('lacquer', *s, reps, **k)
def cloud(g, x, y, z, s, flipx=1, d=.12, back=False):
    """An auspicious cloud: three carved scrolls on a scalloped plate."""
    k = len(g.parts); cs = ((-.62, 0, .50), (.05, .34, .58), (.70, -.02, .46), (0, -.12, .6)); th = np.linspace(0, TAU, 23)[:-1]; o = []
    for t in th: u = np.array([math.cos(t), math.sin(t)]); q = max((u @ c[:2]) + math.sqrt(max(c[2] ** 2 - (c[0] ** 2 + c[1] ** 2 - (u @ c[:2]) ** 2), 0)) if c[2] ** 2 >= (c[0] ** 2 + c[1] ** 2 - (u @ c[:2]) ** 2) else 0 for c in cs); o.append(u * q)
    o = np.array(o + o[:1]); rows = [np.concatenate([o * f, np.full((23, 1), z)], 1) for f, z in ((0, d), (.92, d), (1, -d))]; p = grid(np.array(rows), closed=False); (p.fn()[:, 2].sum() < 0) and p.flip(); p.flat('lacquer', (20, 20, 300, 220), 1.3, 'z'); p.tint = shade(.62, .55, .55); g.add(p, 'lacquer')
    if back: g.add(p.copy().s_(1, 1, -1), 'lacquer')
    for (cx, cy, r), dr in zip(cs[:3], (1, -1, -1)):
        t = np.linspace(0, 1, 12); a = -1.4 * dr + dr * t * TAU * 1.05; q = r * .80 * (1 - .72 * t); w = lac(tube(np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q, np.full(12, d)], 1), d * .8, 3, cap=False, phase=.5), GILT, .3, turn=True); g.add(w, 'lacquer')
        if back: g.add(w.copy().s_(1, 1, -1), 'lacquer')
    g.xf(k, np.diag([s * flipx, s, s]).astype(float), (x, y, z))
@item('gong', ground=True, q=.8)
def _(g):
    for s in (-1, 1):
        g.add(rbox(.36, 3.9, .36, .10, 1, (1, 5, 1)).beam('lacquer', *RED, .09, 'y'), 'lacquer', s * 3.95, 4.1, 0); g.add(rbox(.5, .34, 1.7, .14, 2).beam('lacquer', *STONE, .1, 'z'), 'lacquer', s * 3.95, .36, 0); [g.add(lac(hoop(.42, y, .22, .09, 20), GILT), 'lacquer', s * 3.95, 0, 0) for y in (1.0, 7.3)]; [g.add(lac(ball(.34, n=12, m=6), GILT, .5), 'lacquer', s * 3.95, .36, z) for z in (-1.7, 1.7)]
        cloud(g, s * 3.95, 1.0, .75, .5, flipx=s); cloud(g, s * 3.05, 6.75, 0, .72, flipx=s, back=True)
    X = np.linspace(-1, 1, 15); g.add(lac(tube(np.stack([X * 4.45, 8.0 + .55 * np.abs(X) ** 5, 0 * X], 1), .42 + .06 * np.abs(X) ** 3, 8, .85, phase=math.pi / 8), RED, .9, turn=True), 'lacquer'); [g.add(lac(ball(.36, n=12, m=8), GILT), 'lacquer', s * 4.35, 8.62, 0) for s in (-1, 1)]; g.add(rbox(3.6, .2, .22, .07).beam('lacquer', *BEAM, .09), 'lacquer', 0, 1.15, 0)
    cloud(g, 0, 8.35, .30, .85); g.add(lac(ball(.24, n=12, m=6), GILT), 'lacquer', 0, 8.45, .5)
    for s in (-1, 1): g.add(lac(tube([(s * 1.5, 7.75, 0), (s * 1.5, 6.75, 0)], .10, 6), GILT, .1, turn=True), 'lacquer'); g.add(lac(torus(.44, .09, 16, 5), GILT, .5).r('z', 90).at(s * 1.5, 7.95, 0), 'lacquer')
    w = lac(tube([(4.5, 5.9, .3), (4.5, 3.4, .3)], .09, 8), RED, .3, turn=True); w.tint = shade(.7, .75, .7); g.add(w, 'lacquer'); g.add(lac(ball(.42, .5, .42, 12, 8), RED, .3), 'lacquer', 4.5, 3.1, .3); g.add(lac(hoop(.10, 3.62, .16, .05, 10), GILT), 'lacquer', 4.5, 0, .3); g.props['disc_at'] = [0, 4.4, 0]
@item('gongdisc', q=0.8)
def _(g):
    f = [(0, .34), (.34, .33), (.62, .24), (.82, .12), (1.35, .12), (1.42, .17), (1.52, .17), (1.6, .11), (2.25, .10), (2.35, .15), (2.75, .13), (2.88, .06), (2.9, -.06), (2.9, -.30), (2.8, -.34), (2.74, -.10), (0, .02)]; g.add(lathe(f, 48).flat('metal', (0, 0, 512, 512), 2.95).r('x', 90), 'metal')
    for s in (-1, 1): g.add(torus(.20, .055, 12, 5).cellm('metal', (520, 400, 504, 44), 1).r('z', 90), 'metal', s * 1.5, 2.42, -.08)
@item('arch', ground=True, q=.8)
def _(g):
    L = 'lacquer'
    for s in (-1, 1):
        x = s * 7.9; g.add(rbox(1.15, .42, 1.15, .14, 2).beam(L, *STONE, .12), L, x, .42, 0); g.add(lac(lathe(fil([(.7, 1.35), (.98, 1.15, .1), (1.02, .82), (0, .8)], 2), 24, closed=False), STONE, 1), L, x, 0, 0); outward(g.parts[-1][0]); 
        p = lathe([(.66, 1.2), (.68, 2.2), (.68, 3.2), (.68, 4.4), (.68, 5.6), (.68, 6.6), (.66, 7.4)], 20, closed=False); outward(p); p.tint = lambda V: grey(1 - .35 * np.clip((2.4 - V[:, 1]) / 1.4, 0, 1)); g.add(lac(p, RED, .5, turn=True, off=.3 * s), L, x, 0, 0); [g.add(lac(hoop(.66, y, w, .10, 24), GILT, 2), L, x, 0, 0) for y, w in ((1.5, .3), (6.75, .14))]; g.add(lac(hoop(.66, 6.25, .55, .06, 24), BEAM, .5), L, x, 0, 0)
        t = np.linspace(0, 1, 21); a = t * TAU * 1.8 + (0 if s > 0 else math.pi); g.add(lac(tube(np.stack([x + np.sin(a) * .74, 2.0 + t * 3.9, np.cos(a) * .74], 1), .13 * np.sin(np.clip(t * .96 + .04, 0, 1) * math.pi) ** .4, 5), GILT, 1.4, turn=True), L)       # a cloud dragon winding up
        cloud(g, x - s * 1.30, 6.55, 0, .75, flipx=s, back=True)
        k = len(g.parts); g.add(ball(.62, .52, .62, 16, 7).strip('lantern', 0, 184, 1, v=(.05, .95), off=.5 / 16), 'lantern'); [g.add(hoop(.26, y, .12, .05, 12).strip('lantern', 228, 28, 1), 'lantern') for y in (.5, -.5)]; g.add(tube([(0, -.5, 0), (0, -1.15, 0)], [.05, .13], 6).strip('lantern', 188, 36, 1), 'lantern'); g.add(tube([(0, .5, 0), (0, 1.5, 0)], .035, 4, cap=False).strip('lantern', 188, 36, 1), 'lantern'); g.xf(k, np.eye(3), (x + s * 1.75, 6.4, 0))
    g.add(rbox(8.9, .32, .42, .09, 1, (5, 1, 1)).beam(L, *BEAM, .125), L, 0, 7.42, 0); g.add(rbox(9.2, .28, .5, .09, 1, (6, 1, 1)).beam(L, *BEAM, .14), L, 0, 9.3, 0); [g.add(lac(tube([(-8.8, y, z), (8.8, y, z)], .07, 5), GILT, 1.5, turn=True), L) for y in (7.80, 9.0) for z in (.32, -.32)]
    for z in (1, -1): k = len(g.parts); g.add(cube(2.35, .82, .10).flat(L, (448, 692, 376, 150), (2.35, .82), 'z'), L, 0, 8.4, .42); q = rrect(2.4, .86, .16, 2)[:-1]; g.add(lac(tube(np.stack([q[:, 0], 8.4 + q[:, 1], np.full(len(q), .50)], 1), .09, 5, closed=True), GILT, 1, turn=True), L); g.xf(k, rot('y', 0 if z > 0 else 180))
    g.add(rbox(8.0, .62, .10, .04, 1, (3, 1, 1)).beam(L, *CLOUDS, .14), L, 0, 8.4, 0); [g.add(cube(.13, .62, .2).beam(L, *RED, .1, 'y'), L, x, 8.4, 0) for x in (-6.6, -5.2, -3.8, 3.8, 5.2, 6.6)]
    for x in np.linspace(-7.9, 7.9, 6): g.add(rbox(.28, .2, 1.0, .09).beam(L, *BEAM, .12, 'z'), L, x, 9.75, 0); g.add(cube(.48, .14, .62).beam(L, *CLOUDS, .2), L, x, 9.98, 0)
    X = 10.6; D = 2.5; nx = 63; xs = np.linspace(-1, 1, nx + 1); cor = np.abs(np.cos(np.linspace(0, math.pi * 21, nx + 1))) ** .8; rows = []; v = []
    lift = lambda t: 1.15 * np.abs(xs) ** 4 * t ** 1.3; yy = lambda t: 10.15 + 1.75 * (1 - t) ** 1.45
    for t in (0, .22, .55, 1): rows.append(np.stack([xs * (X - .9 * (1 - t)), yy(t) + lift(t) + .15 * cor, np.full(nx + 1, D * t)], 1)); v.append(t * .97)
    rows.append(np.stack([xs * X * .99, yy(1) + lift(1) - .20 + .04 * cor, np.full(nx + 1, D - .06)], 1)); v.append(1)
    for s in (0, 180): p = grid(np.array(rows), None, v, closed=False, sharp=70); p = fix(p); g.add(lac(p, TILES, 21 / 16, off=.5 / 16).r('y', s), L)
    u = np.linspace(-1, 1, 15); P = [np.stack([u * (X - .3 - .6 * (1 - t)), yy(t) + 1.15 * np.abs(u) ** 4 * t ** 1.3 - .22, np.full(15, z)], 1) for t, z in ((1, -D + .16), (.4, -1), (.4, 1), (1, D - .16))]; q = fix(grid(np.array(P), closed=False), False); q.tint = shade(.6, .5, .5); g.add(lac(q, RED, 2), L)
    U = np.linspace(-1, 1, 19); g.add(lac(tube(np.stack([U * 9.9, 12.05 + .55 * np.abs(U) ** 6, 0 * U], 1), .30, 8, 1.15), CLOUDS, 2, turn=True), L); g.add(lac(ball(.62, .62, .62, 16, 9), GILT, 2), L, 0, 12.75, 0); cloud(g, -1.25, 12.55, 0, .7, back=True); cloud(g, 1.25, 12.55, 0, .7, flipx=-1, back=True)
    for s in (-1, 1): g.add(lac(tube(spl([(s * 9.6, 12.3, 0), (s * 10.3, 12.8, 0), (s * 10.5, 13.6, 0), (s * 9.9, 13.9, 0), (s * 9.6, 13.4, 0)], 2), [.34, .36, .34, .30, .26, .22, .18, .13, .08], 6), GILT, .5, turn=True), L); [g.add(lac(tube(spl([(s * X * .97, 11.2, z * (D - .1)), (s * (X + .35), 11.45, z * (D + .2)), (s * (X + .55), 12.0, z * (D + .3))], 2), [.2, .19, .17, .13, .06], 6), GILT, .3, turn=True), L) for z in (-1, 1)]
@item('podium', ground=True)
def _(g):
    L = 'lacquer'
    for i, (x, h) in enumerate(((0, 1.5), (-2.6, 1.0), (2.6, .65))):
        w = 1.295; p = outward(loft(w - .10, 1.08, .2, fil([(0, h - .2), (0, .22, .03), (-.06, .16, .02), (-.06, 0)], 1), 3, 1, False, False)); g.add(lac(p, RED, 1, by=(h, 0), v=(.1, .1 + .4 * h)), L, x, 0, 0); p = loft(w, 1.2, .34, [(.30, h - .02), (.16, h - .012), (.07, h), (.02, h - .01), (0, h - .05), (.05, h - .13), (.16, h - .2)], 4, 1, True, False); a, b = p.cut(lambda X, Y, Z: (Y > h - .03) & (np.maximum(np.abs(X) / w, np.abs(Z) / 1.2) < .9)); g.add(a.flat('porc', (0, 0, 680, 680), 2.06), 'porc'); g.add(b.strip('porc', 920, 44, 1, by=(h, h - .2)), 'porc'); g.parts[-1][0].at(x); g.parts[-2][0].at(x)
        for q, y in ((rrect(w - .05, 1.15, .3, 4)[:-1], h - .005), (rrect(w - .08, 1.10, .2, 2)[:-1], .20)): g.add(lac(tube(np.stack([q[:, 0] + x, np.full(len(q), y), q[:, 1]], 1), .035, 4, closed=True), GILT, 1, turn=True), L)
        m = min(.40, h * .37); y = h * .5; c = grid(np.array([[(math.sin(a) * m * f, math.cos(a) * m * f, 0) for a in np.linspace(0, TAU, 25)] for f in (0, 1)]), closed=False).flat('porc', (688, 164 * i, 160, 160), m * 1.08, 'z'); g.add(c.flip() if c.fn()[:, 2].sum() < 0 else c, 'porc', x, y, 1.105); g.add(lac(torus(m, .04, 24, 5), GILT, 1).r('x', 90), L, x, y, 1.10)
        if h > 1.2: [cloud(g, x + s * .82, h * .42, 1.09, .26, flipx=s, d=.05) for s in (-1, 1)]

# =====================================================================
#  BLENDER: materials, baked occlusion, export, contact sheet
# =====================================================================
BUMP = dict(porc=.5, dough=.8, onion=.8); GLOW = dict(ice=('c', .10), lantern=('e', 1.15))   # how strong the relief is, what shines by itself
def make_mats():
    """One material per picture sheet (props_tex.py paints them)."""
    import bpy, props_tex
    R = {}
    for k in SHEET:
        if not os.path.exists(f := os.path.join(WORK, k + '_r.webp')) or os.path.getmtime(f) < os.path.getmtime(props_tex.__file__): S = props_tex.SHEETS[k](); assert (S.w, S.h) == SHEET[k], k; print(f'{k} {S.save(k) // 1024}K', end='  ')
        M = bpy.data.materials.new(k); M.use_nodes = True; t = M.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs; M.use_backface_culling = True
        def T(q, data): n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(WORK, f'{k}_{q}.webp'), check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return n
        c = T('c', False); t.links.new(c.outputs[0], I['Base Color']); nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = BUMP.get(k, 1); t.links.new(T('n', True).outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], I['Normal']); s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(T('r', True).outputs[0], s.inputs[0]); t.links.new(s.outputs['Green'], I['Roughness']); t.links.new(s.outputs['Blue'], I['Metallic'])
        if k in GLOW: I['Emission Strength'].default_value = GLOW[k][1]; t.links.new((c if GLOW[k][0] == 'c' else T(GLOW[k][0], False)).outputs[0], I['Emission Color'])
        R[k] = M
    print(); return R

def reset():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2; return s

def tidy(g, ground):
    """Exact heights, nothing below the floor, and every part facing the side it is seen from (the browser hides backs)."""
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    seen = set()
    for p, _ in g.parts:
        if id(p) in seen: continue
        seen.add(id(p))
        if ground: p.V[:, 1] = np.maximum(p.V[:, 1], 0)
    V, F, S, o = [], [], [], 0
    for i, (p, m) in enumerate(g.parts): V += p.V.tolist(); q = [[int(a) + o for a in f if a >= 0] for f in p.F]; F += q; S += [i] * len(q); o += len(p.V)
    t = BVHTree.FromPolygons(V, F); VA = np.array(V); eps = np.ptp(VA, 0).max() * 3e-4; D = rs(3).standard_normal((36, 3)); D = [Vector(d / np.linalg.norm(d)) for d in D]; n = np.zeros((len(g.parts), 2))
    for f, i in zip(F, S):
        q = VA[f]; k = np.cross(q[1] - q[0], q[2] - q[0]) if len(f) == 3 else np.cross(q[2] - q[0], q[3] - q[1]); l = np.linalg.norm(k)
        if l < 1e-12: continue
        k = Vector(k / l); c = Vector(q.mean(0)); a = sum(t.ray_cast(c + k * eps, d if d.dot(k) > 0 else -d)[0] is None for d in D); b = sum(t.ray_cast(c - k * eps, -d if d.dot(k) > 0 else d)[0] is None for d in D); n[i] += (a > b + 3, b > a + 3)
    for i, (a, b) in enumerate(n):
        if b > a and b > 2: g.parts[i][0].flip(); print('turned', g.name, i, g.parts[i][1], int(a), int(b))

def build(names=None, mats=None):
    import bpy
    obs = {}
    for name, (fn, ground) in ITEMS.items():
        if names and name not in names: continue
        g = Geo(name); fn(g); tidy(g, ground); used = list(dict.fromkeys(m for _, m in g.parts)); PI = []; me = bpy.data.meshes.new(name); V, F, UV, N, MI, TI = [], [], [], [], [], []; o = 0
        for p, m in g.parts:
            u = np.unique(p.F[p.F >= 0]); mp = np.zeros(len(p.V), int); mp[u] = np.arange(len(u)) + o; o += len(u); V.append(p.V[u]); TI.append(np.ones((len(u), 3)) if p.tint is None else np.clip(p.tint(p.V[u]), 0, 1)); F.append(np.where(p.F >= 0, mp[p.F], -1)); UV.append(p.UV); N.append(p.N); MI += [used.index(m)] * len(p.F); PI += [len(V) - 1] * len(p.F)
        V, F, UV, N = (np.concatenate(x) for x in (V, F, UV, N)); V = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); N = np.stack([N[..., 0], -N[..., 2], N[..., 1]], -1); k = F >= 0
        me.from_pydata(V.tolist(), [], [[i for i in f if i >= 0] for f in F.tolist()]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', UV[k].astype(np.float32).ravel()); me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(F))
        me.attributes.new('part', 'INT', 'FACE').data.foreach_set('value', PI); nn = np.round(N[k], 3); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; me.normals_split_custom_set(nn.tolist()); [me.materials.append(mats[m]) for m in used] if mats else None
        t = me.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', np.concatenate([np.concatenate(TI), np.ones((o, 1))], 1).astype(np.float32).ravel()); c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.ones(len(V) * 4, np.float32)); me.color_attributes.active_color = c; ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob['ground'] = ground
        for a, v in g.props.items(): ob[a] = v
        lo, hi = g.bbox(); obs[name] = (ob, g); print(f'{name:14s} {g.tris():5d} tris  x {lo[0]:6.2f} {hi[0]:6.2f}  y {lo[1]:6.2f} {hi[1]:6.2f}  z {lo[2]:6.2f} {hi[2]:6.2f}  {" ".join(used)}')
    print('TOTAL', sum(g.tris() for _, g in obs.values())); return obs

def bake(obs, samples=40):
    """Ambient occlusion per point: only the object itself, plus the floor for things that stand on one."""
    import bpy
    s = bpy.context.scene; s.cycles.samples = samples; s.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); s.world = w; s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.02)); fl = bpy.context.object
    for ob, _ in obs.values(): ob.hide_render = True
    for n, (ob, g) in obs.items():
        if n == 'gongdisc': continue
        fl.hide_render = not ob['ground']; ob.hide_render = False; lo, hi = g.bbox(); w.light_settings.distance = float(np.linalg.norm(hi - lo)) * .30; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO'); ob.hide_render = True
        me = ob.data; a = np.zeros(len(me.vertices) * 4, np.float32); d = me.color_attributes['Color'].data; d.foreach_get('color', a); v = a.reshape(-1, 4)[:, 0]
        E = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); sm = v.copy(); cn = np.ones(len(v))        # one smoothing step hides the noise
        np.add.at(sm, E[:, 0], v[E[:, 1]] * .35); np.add.at(sm, E[:, 1], v[E[:, 0]] * .35); np.add.at(cn, E.ravel(), .35); v = np.clip(sm / cn, 0, 1); v = .34 + .66 * np.clip(v * 1.06, 0, 1) ** 1.05
        a = np.stack([v, v, v, np.ones_like(v)], 1).astype(np.float32); d.foreach_set('color', a.ravel())
    for ob, _ in obs.values(): ob.hide_render = False
    bpy.data.objects.remove(fl)

def paint(obs):
    """The baked shade, a little warm in the corners, times the tint of the parts."""
    for ob, _ in obs.values():
        me = ob.data; A = {}
        for k in ('Color', 'Tint'): a = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes[k].data.foreach_get('color', a); A[k] = a.reshape(-1, 4)
        v = A['Color'][:, :1]; c = np.concatenate([v ** np.array([.86, 1.0, 1.10]) * A['Tint'][:, :3], np.ones_like(v)], 1); me.color_attributes['Color'].data.foreach_set('color', c.astype(np.float32).ravel()); me.color_attributes.remove(me.color_attributes['Tint']); me.color_attributes.active_color = me.color_attributes['Color']

def prune(obs):
    """Drop the faces nobody can ever see: inside other parts, or flat on the floor."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    import bmesh
    r = rs(1); D = r.standard_normal((40, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); n0 = n1 = 0
    for n, (ob, g) in obs.items():
        if n in ('coin', 'cookie'): continue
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
    dead = [f for fs, vs in pts.values() if np.linalg.norm(np.ptp(np.array(vs), 0)) < drop * size and not (ob.name == 'lantern' and ends(vs)) for f in fs]
    if dead and len(dead) < .7 * len(bm.faces): bmesh.ops.delete(bm, geom=dead, context='FACES')
    bmesh.ops.triangulate(bm, faces=bm.faces); n = len(bm.faces); bm.to_mesh(me); bm.free()
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); dg.update(); new = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = new; bpy.data.meshes.remove(me); new.name = o.name; me = new
    me.color_attributes.active_color = me.color_attributes['Color']; renormal(me, 55 if name is None else 62); me.shade_smooth() if False else None; return o
def Vec(v):
    from mathutils import Vector
    return Vector(v)
CAP = dict(arch=7200)                                    # the most triangles for the full models
LIGHT = dict(mill=.25, onion=.27, onionred=.27, lantern=.25)
def lod(obs):
    """Caps the heavy decor and adds <name>_lo with about a fifth of the triangles."""
    cnt = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); T = {}
    for n, (ob, g) in list(obs.items()):
        if cnt(ob) > CAP.get(n, 4000): reduce(ob, CAP.get(n, 4000))
        T[n] = [cnt(ob), 0]
        if T[n][0] > 640 and n != 'gongdisc' and n[:2] != 'p_': o = reduce(ob, int(T[n][0] * LIGHT.get(n, .22)), n + '_lo', .09); T[n][1] = cnt(o); obs[n + '_lo'] = (o, g)
    print('full', sum(t[0] for t in T.values()), 'light', sum(t[1] for t in T.values())); print('LOD', ' · '.join(f'{n} {a}' + (f'/{b}' if b else '') for n, (a, b) in T.items()))

def export(obs, path):
    import bpy
    for ob, _ in obs.values(): a = ob.data.attributes.get('part'); a and ob.data.attributes.remove(a); ob.pop('ground', None)
    raw = os.path.join(WORK, 'raw.glb'); bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_yup=True, export_apply=False, export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False, export_extras=True, export_cameras=False, export_lights=False, export_normals=True, export_tangents=False, export_texcoords=True)
    slim(raw, path); print('GLB', os.path.getsize(path) // 1024, 'KB')

def slim(src, dst):
    """Vertex colours to bytes, everything else untouched (pack.py rounds the rest)."""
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
    if a[0] == 'glb': reset(); o = build(mats=make_mats()); '--fast' in a or (bake(o, 24), prune(o)); paint(o); lod(o); export(o, os.path.join(OUT, 'kitchen.glb'))
    elif a[0] == 'view':                                  # a contact sheet of the finished GLB itself
        import bpy
        reset(); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'kitchen.glb')); ao = '--ao' in a; lo = '--lo' in a; a = [x for x in a if x[:2] != '--']; al = {o.name: o for o in bpy.context.scene.objects if o.type == 'MESH'}; pick = [n for n in ITEMS if n in al and (not a[2:] or n in a[2:])]; pick = [n + '_lo' for n in pick if n + '_lo' in al] if lo else pick; keep = {}
        for n in pick:
            o = al[n]; o.rotation_mode = 'XYZ'; V = np.array([v.co for v in o.data.vertices]); V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); G = Geo(n); G.bbox = lambda V=V: (V.min(0), V.max(0)); keep[n] = (o, G)
        for n, o in al.items(): o.hide_render = n not in keep
        sheet(keep, a[1], min(10, max(3, round(len(keep) ** .5 * 1.25))), 1600, ao=ao)
    elif a[0] == 'sheet': ao = '--ao' in a; a = [x for x in a if x != '--ao']; reset(); o = build(a[2:] or None, make_mats()); bake(o, 8); paint(o); sheet(o, a[1], min(8, max(3, len(o) // 3 if len(o) < 24 else 8)), 1600, ao=ao)
