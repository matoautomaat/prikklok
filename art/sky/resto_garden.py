"""CHEN'S GARDEN - everything south and west of the house: terrace, timber bar, lounge, pond, lawn with playground.

    <python with bpy numpy pillow> resto_garden.py          -> web/sky/assets/resto_garden.pack   (the sheet: resto_garden_tex.py)
Where everything stands is read from web/sky/places/resto_yard.js, so nothing is written down twice. Metres of the site, y up.
Every point has a colour (with painted shade in the corners) and, as fourth number, how much it gives light by itself.
Parts: east (terrace, bar, lounge, pond), west (lawn), leaves (cards),
cast (few boxes: they throw the shadow, nobody sees them; they lie at the end of east), far (all of it in few triangles), seat (one swing seat, hangs from 0,0,0), mat (the trampoline), koi (one fish, 1 long, nose to +z).
"""
import os, sys, math, json, subprocess, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = f'{HERE}/../../web/sky'
import bpy  # brings mathutils along
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from resto_garden_tex import REG, W, H
from pack3d import pack
Y = json.loads(subprocess.run(['node', '-e', f"Promise.all(['resto_yard','resto_plan'].map(n=>import('{WEB}/places/'+n+'.js'))).then(([m,p])=>console.log(JSON.stringify({{...m,KINDS:p.KINDS,TABLE_H:p.TABLE_H}})))"], capture_output=True, text=True, check=True).stdout)
SCALE = 12.                                                                   # the pack keeps places between -4 and 4: divided by this
R = np.random.default_rng(5); TAU = math.pi * 2; pi = math.pi
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
NEW = '#eaedf2'; OAK, DARK, GOLD, PALE, INK, GREY, STEEL = '#cbc7bf', '#5d4940', '#f0c890', '#f3d9ae', '#26272b', '#5b5f64', '#c9ced2'

def rot(ax, a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def mv(x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1.): m = np.eye(4); m[:3, 3] = x, y, z; m = m @ rot('y', ry) @ rot('x', rx) @ rot('z', rz); return m @ np.diag([*(k if np.ndim(k) else (k, k, k)), 1])
def uv(tile, a, b):
    """a: metres along a row (or 0..1 in a single picture), b: metres down (or 0..1)"""
    x, y, w, h, mu, mv_ = REG[tile]; e = 2.
    if w == W: return np.stack([np.asarray(a, float) / mu, (y + e + np.clip(np.asarray(b, float) / mv_, 0, 1) * (h - 2 * e)) / H], -1)
    return np.stack([(x + e + np.clip(a, 0, 1) * (w - 2 * e)) / W, (y + e + np.clip(b, 0, 1) * (h - 2 * e)) / H], -1)

class Part:
    def __init__(s, name): s.name, s.l, s.M = name, [], [np.eye(4)]
    def at(s, *a, **k):
        class _:
            def __enter__(q): s.M.append(s.M[-1] @ mv(*a, **k))
            def __exit__(q, *e): s.M.pop()
        return _()
    def put(s, V, N, U, F, c='#ffffff', glow=0.):
        V, N, F = np.asarray(V, float), np.asarray(N, float), np.asarray(F, int).reshape(-1, 3); m = s.M[-1]; c = np.asarray(hexc(c) if isinstance(c, str) else c, float) * np.ones((len(V), 3))
        g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); f = (g * N[F].sum(1)).sum(1) < 0; F = F.copy(); F[f] = F[f][:, ::-1]
        if np.linalg.det(m[:3, :3]) < 0: F = F[:, ::-1]
        s.l.append((V @ m[:3, :3].T + m[:3, 3], unit(N @ np.linalg.inv(m[:3, :3])), np.asarray(U, float), np.c_[c, np.full(len(V), glow) if np.ndim(glow) == 0 else glow], F))
    def quad(s, a, b, c, d, tile, u=(0, 1), v=(0, 1), col='#ffffff', glow=0., n=(1, 1), both=False):
        """a b above from left to right, d c below them; n: cut in so many pieces"""
        a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]; i, j = np.meshgrid(np.linspace(0, 1, n[0] + 1), np.linspace(0, 1, n[1] + 1), indexing='ij'); I, J = i[..., None], j[..., None]; P = (a * (1 - I) + b * I) * (1 - J) + (d * (1 - I) + c * I) * J; k = np.arange(i.size).reshape(i.shape); F = np.concatenate([np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:]], -1).reshape(-1, 3), np.stack([k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3)])
        N = unit(np.cross(c - a, b - d)); U = uv(tile, u[0] + (u[1] - u[0]) * i, v[0] + (v[1] - v[0]) * j).reshape(-1, 2)
        for q in ((1, -1) if both else (1,)): s.put(P.reshape(-1, 3), np.tile(N * q, (i.size, 1)), U, F, col, glow)
    def box(s, c, z, tile='plain', col='#ffffff', b=0., glow=0., skip='', grain=None, taper=1.):
        """c middle, z size; the picture runs along the longest side. b: a worn edge. skip: faces nobody sees (x X y Y z Z = low and high)"""
        c, h = np.asarray(c, float), np.asarray(z, float) / 2; g = int(np.argmax(h)) if grain is None else grain; row = REG[tile][2] == W; o = R.uniform(0, 1, 2); mv_ = REG[tile][5]; C = hexc(col) if isinstance(col, str) else np.asarray(col, float)
        def face(k, sg):
            a, d = [i for i in range(3) if i != k]
            if g == d: a, d = d, a
            P = []; Q = []
            for sa, sd in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
                p = np.zeros(3); p[k] = sg * h[k]; p[a] = sa * (h[a] - b); p[d] = sd * (h[d] - b)
                if p[1] < 0: p[0] *= taper; p[2] *= taper
                P.append(p + c); y = min(1, mv_ / (2 * h[d])); Q.append(uv(tile, o[0] * 8 + sa * h[a], (h[d] - sd * h[d]) * y + o[1] * max(0, mv_ - 2 * h[d])) if row else uv(tile, (sa + 1) / 2, (1 - sd) / 2))
            n = np.zeros(3); n[k] = sg; return P, n, Q
        for k in range(3):
            for sg in (-1, 1):
                if 'xXyYzZ'[k * 2 + (sg > 0)] in skip: continue
                P, n, Q = face(k, sg); s.put(P, [n] * 4, Q, [[0, 1, 2], [0, 2, 3]], C * .93 if b else C, glow)
        if b:
            for a in range(3):                                                # twelve light edges
                k, d = [i for i in range(3) if i != a]
                for s1 in (-1, 1):
                    for s2 in (-1, 1):
                        if 'xXyYzZ'[k * 2 + (s1 > 0)] in skip or 'xXyYzZ'[d * 2 + (s2 > 0)] in skip: continue
                        P = np.zeros((4, 3)); P[:, a] = [-h[a] + b, h[a] - b, h[a] - b, -h[a] + b]; P[:2, k] = s1 * h[k]; P[:2, d] = s2 * (h[d] - b); P[2:, k] = s1 * (h[k] - b); P[2:, d] = s2 * h[d]; low = P[:, 1] < 0; P[low, 0] *= taper; P[low, 2] *= taper; N = np.zeros((4, 3)); N[:, k] = s1; N[:, d] = s2; x = np.array([0, 2 * h[a], 2 * h[a], 0]); s.put(P + c, N, uv(tile, o[0] * 8 + x, np.full(4, .3 * mv_)) if row else uv(tile, x * 0 + .5, x * 0 + .5), [[0, 1, 2], [0, 2, 3]], np.minimum(C * 1.08, 1), glow)
    def lathe(s, prof, seg=10, tile='plain', col='#ffffff', at=(0, 0, 0), glow=0., u=(0, 1), v=None, squash=(1, 1), cols=None, rep=None, a=(0, TAU), soft=True):
        """prof: [radius, height] from the top down; rep = metres of a row that go round"""
        p = np.asarray(prof, float); A = np.linspace(a[0], a[1], seg + 1); n = len(p); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = ln / max(ln[-1], 1e-6); d = np.gradient(p, axis=0) if soft or n < 3 else np.diff(p, axis=0, append=p[-1:] * 2 - p[-2:-1]); nr = unit(np.stack([-d[:, 1], d[:, 0]], 1))
        V = np.stack([np.outer(p[:, 0], np.sin(A)) * squash[0], np.repeat(p[:, 1:2], seg + 1, 1), np.outer(p[:, 0], np.cos(A)) * squash[1]], -1); N = np.stack([np.outer(nr[:, 0], np.sin(A)) / squash[0], np.repeat(nr[:, 1:2], seg + 1, 1), np.outer(nr[:, 0], np.cos(A)) / squash[1]], -1); f = np.linspace(0, 1, seg + 1)[None].repeat(n, 0); vv = (t if v is None else np.asarray(v, float))[:, None].repeat(seg + 1, 1)
        U = uv(tile, f * (rep or 1), vv * min(REG[tile][5], ln[-1])) if REG[tile][2] == W else uv(tile, u[0] + (u[1] - u[0]) * f, vv); k = np.arange(n * (seg + 1)).reshape(n, seg + 1); F = np.concatenate([np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:]], -1).reshape(-1, 3), np.stack([k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3)])
        V = V.reshape(-1, 3) + at; ok = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-9; s.put(V, N.reshape(-1, 3), U.reshape(-1, 2), F[ok], col if cols is None else np.stack([hexc(c) for c in cols]).repeat(seg + 1, 0), glow)
    def ball(s, c, r, seg=8, rings=5, **k):
        """r: one number or three"""
        r = np.ones(3) * r; a = np.linspace(0, pi, rings + 1)
        with s.at(*c, k=tuple(r)): s.lathe([[math.sin(q), math.cos(q)] for q in a], seg, **k)
    def tube(s, path, r, seg=6, tile='plain', col='#ffffff', glow=0., cap=False, us=1.):
        X = np.asarray(path, float); n = len(X); t = unit(np.gradient(X, axis=0)); up = np.array([0, 1., 0]) if abs(t[:, 1]).mean() < .8 else np.array([1., 0, 0]); sd = unit(np.cross(t, up)); u = np.cross(sd, t); A = np.arange(seg + 1) / seg * TAU + pi / 4; r = np.ones(n) * r; D = np.cos(A)[None, :, None] * sd[:, None] + np.sin(A)[None, :, None] * u[:, None]; V = X[:, None] + D * r[:, None, None]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
        f, l = np.meshgrid(np.linspace(0, 1, seg + 1), ln * us + R.uniform(0, 3)); U = uv(tile, l, f * min(REG[tile][5], r.mean() * TAU)) if REG[tile][2] == W else uv(tile, f, l * 0 + .5); k = np.arange(n * (seg + 1)).reshape(n, seg + 1); F = np.concatenate([np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:]], -1).reshape(-1, 3), np.stack([k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3)]); s.put(V.reshape(-1, 3), D.reshape(-1, 3), U.reshape(-1, 2), F, col, glow)
        if cap:
            for i, q in ((0, -1), (n - 1, 1)): P = np.r_[[X[i]], V[i]]; s.put(P, np.tile(t[i] * q, (len(P), 1)), uv(tile, np.full(len(P), .3), np.full(len(P), .3 * REG[tile][5])), [[0, j, j + 1] for j in range(1, seg + 1)], col, glow)
    def boards(s, a, b, y0, y1, tile='plank', col='#ffffff', step=1.6, both=False, k=1., glow=0.):
        """a wall of planks from a to b (x, z), you see it with a at your left hand: from north to south it looks west; k: how high a strip of four boards is"""
        a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); st = REG[tile][5] * k; m = max(1, round(L / step)); o = R.uniform(0, 5); y = y1
        while y > y0 + 1e-6:
            q = max(y0, y - st); s.quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], q, b[1]), (a[0], q, a[1]), tile, (o, o + L), (0, (y - q) / k), col, glow, n=(m, 1), both=both); y = q; o += 2.7
    def floor(s, x0, z0, x1, z1, y, tile='tile', col='#ffffff', step=1.2, hole=None):
        st = REG[tile][5]; z = z0; o = 0
        while z < z1 - 1e-6:
            e = min(z1, z + st); o = R.uniform(0, 6) if tile == 'soil' else 0; n = max(1, round((x1 - x0) / step)); xs = np.linspace(x0, x1, n + 1)
            for a, b in zip(xs[:-1], xs[1:]):
                if hole and a > hole[0] - .01 and b < hole[2] + .01 and z > hole[1] - .01 and e < hole[3] + .01: continue
                s.quad((a, y, z), (b, y, z), (b, y, e), (a, y, e), tile, (a + o, b + o), (0, e - z), col)
            z = e
    def card(s, x, y, z, w, h, tile, yaw=0, lean=0, col='#ffffff', cross=1, base=0., u=(0, 1), glow=.12):
        """leaves on a card that stands on (x, y, z); its light is that of the bush it belongs to: up and out"""
        for i in range(cross):
            with s.at(x, y, z, ry=yaw + i * pi / cross):
                P = np.array([[-w / 2, h * (1 - base), 0], [w / 2, h * (1 - base), 0], [w / 2, -h * base, 0], [-w / 2, -h * base, 0]]); P[:2, 2] += math.sin(lean) * h; P[:2, 1] *= math.cos(lean); c = np.minimum(1, np.outer([1.08, 1.08, .62, .62], hexc(col) if isinstance(col, str) else col)); s.put(P, unit(np.array([[-.4, 1, .5], [.4, 1, .5], [.5, .5, .7], [-.5, .5, .7]])), uv(tile, [u[0], u[1], u[1], u[0]], [0, 0, 1, 1]), [[0, 1, 2], [0, 2, 3]], c, glow)
    def done(s, shade=None):
        o = np.cumsum([0] + [len(q[0]) for q in s.l]); V, N, U, C = [np.concatenate([q[i] for q in s.l]) for i in range(4)]; F = np.concatenate([q[4] + o[i] for i, q in enumerate(s.l)])
        if shade is not None: C = C.copy(); C[:, :3] *= shade(V, N, C[:, 3])
        f = np.floor(U[F].min(1)[:, 0]); k = np.stack([F.ravel(), np.repeat(f, 3)], 1); key, i, inv = np.unique(np.c_[np.round(V[F.ravel()] * 1000), np.round(N[F.ravel()] * 60), np.round((U[F.ravel()] - np.c_[k[:, 1], k[:, 1] * 0]) * 9000), np.round(C[F.ravel()] * 90)].astype(int), axis=0, return_index=True, return_inverse=True)
        j = F.ravel()[i]; F2 = inv.reshape(-1, 3); U2 = U[j] - np.c_[k[i, 1], k[i, 1] * 0]; big = U2[:, 0].max(); U2 = U2 * [.25, 1]; assert big <= 4, (s.name, big)
        return dict(name=s.name, V=V[j], N=N[j], U=U2, C=C[j], F=F2)            # u goes to 4 rounds of the sheet: the game multiplies it by 4
def shader(parts, ground=0., rays=28, reach=1.3):
    """painted shade: how much of the sky every point sees; computed for all parts together"""
    V, F = [], []
    for p in parts: 
        for q in p.l: n = len(V); V += q[0].tolist(); F += (q[4] + n).tolist()
    n = len(V); V += [(-60, ground - .04, -40), (60, ground - .04, -40), (60, ground - .04, 40), (-60, ground - .04, 40)]; F += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    tree = BVHTree.FromPolygons(V, F, all_triangles=True); i = np.arange(rays) + .5; ph = i * 2.399963; ct = np.sqrt(1 - i / rays); st = np.sqrt(1 - ct * ct); L = np.stack([st * np.cos(ph), st * np.sin(ph), ct], 1)
    def f(P, N, glow):
        key, inv = np.unique(np.round(np.c_[P * 100, N * 4]).astype(int), axis=0, return_index=True, return_inverse=True)[1:]; inv = inv.reshape(-1); ao = np.ones(len(key))
        for q, i in enumerate(key):
            if glow[i] > .5: continue
            n = N[i]; t = unit(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t); D = L[:, :1] * t + L[:, 1:2] * b + L[:, 2:] * n; O = Vector(P[i] + n * .012); a = 0.
            for d in D.tolist():
                h = tree.ray_cast(O, d, reach)[3]
                if h is not None: a += (1 - h / reach) ** 1.2
            ao[q] = 1 - a / rays
        a = np.clip((ao[inv] - .12) / .72, 0, 1)[:, None]; sh = np.array([.50, .44, .52]); return sh + (1 - sh) * a
    return f

# ================================================================ furniture
def chair(p, x, z, yaw, c='#7d8186'):
    """a woven terrace chair with arms; the seat looks to +z"""
    with p.at(x, 0, z, ry=yaw):
        for a in (-1, 1):
            for b in (-1, 1): p.box((a * .25, .21, b * .24 - .01), (.045, .42, .045), 'weave', c, skip='yY', taper=.8)
            p.box((a * .27, .645, .02), (.05, .035, .46), 'weave', c); p.box((a * .27, .52, .22), (.04, .22, .04), 'weave', c, skip='yY')
        p.box((0, .43, .0), (.52, .07, .5), 'weave', c, grain=0)
        with p.at(0, .66, -.25, rx=-.16): p.box((0, 0, 0), (.52, .46, .045), 'weave', c, grain=0, skip='y')
def table(p, x, z, turn, kind, h, top='#d9dcda'):
    k = Y['KINDS'][kind]; hx, hz = k['hx'], k['hz']
    with p.at(x, 0, z, ry=turn):
        p.box((0, h - .02, 0), (hx * 2, .04, hz * 2), 'plain', top, b=.012); p.box((0, h - .065, 0), (hx * 2 - .1, .05, hz * 2 - .1), 'plain', GREY, skip='Y')
        for a in (-1, 1):
            for b in (-1, 1): p.box((a * (hx - .07), h / 2 - .03, b * (hz - .07)), (.05, h - .06, .05), 'plain', GREY, skip='yY')
        p.lathe([[.03, .10], [.036, .085], [.036, 0]], 7, 'plain', '#f4f1ea', (hx * .45, h, .05)); p.lathe([[0, .07], [.028, .068]], 7, 'plain', '#fff1c8', (hx * .45, h + .034, .05), .5); p.box((hx * .45 + .13, h + .075, -.02), (.10, .15, .012), 'plain', '#f6f3ea')
def stack(p, w, d, h, c=NEW, n=2):
    """n pallets above each other: boards, blocks, air between them. The middle of the front is at +z"""
    e = h / n
    for i in range(n):
        y = i * e
        for z in np.linspace(-d / 2 + .06, d / 2 - .06, 4 if i == n - 1 else 3): p.box((0, y + e - .013, z), (w, .026, .13), 'plank', c)
        for z in (-d / 2 + .06, d / 2 - .06): p.box((0, y + .013, z), (w, .026, .12), 'plank', c, skip='y')
        for x in np.linspace(-w / 2 + .08, w / 2 - .08, 4 if w > 1.6 else 3):
            for z in (-d / 2 + .07, d / 2 - .07): p.box((x, y + e / 2, z), (.15, e - .05, .13), 'plank', '#e8c79c', skip='yY')
def cushion(p, c, s, rx=0, ry=0, col='#fff3dd', n=4):
    """a soft cushion: s = width, thickness, depth"""
    with p.at(*c, ry=ry, rx=rx):
        a, b = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(-1, 1, n + 1), indexing='ij'); q = (1 - np.abs(a) ** 3.2) * (1 - np.abs(b) ** 3.2); r = np.clip(q, 0, 1) ** .55; k = np.arange(a.size).reshape(a.shape); F = np.concatenate([np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:]], -1).reshape(-1, 3), np.stack([k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3)])
        for sg in (1, -1): X = np.stack([a * s[0] / 2, sg * s[1] / 2 * (.30 + .70 * r), b * s[2] / 2], -1); N = unit(np.stack([a ** 3 * 1.2, sg * (np.ones_like(a) * .55 + .45 * q), b ** 3 * 1.2], -1)); p.put(X.reshape(-1, 3), N.reshape(-1, 3), uv('cloth', (a + 1) / 2, (b + 1) / 2).reshape(-1, 2), F, col)
        P = [(-1, -1), (1, -1), (1, 1), (-1, 1)]                               # the seam round it
        for i in range(4): (x0, z0), (x1, z1) = P[i], P[(i + 1) % 4]; e = .30 * s[1] / 2; n_ = np.array([(x0 + x1) / 2, 0, (z0 + z1) / 2]); p.put([[x0 * s[0] / 2, e, z0 * s[2] / 2], [x1 * s[0] / 2, e, z1 * s[2] / 2], [x1 * s[0] / 2, -e, z1 * s[2] / 2], [x0 * s[0] / 2, -e, z0 * s[2] / 2]], [n_] * 4, uv('cloth', [0, 1, 1, 0], [.4, .4, .6, .6]), [[0, 1, 2], [0, 2, 3]], np.asarray(hexc(col)) * .92)
def panda(p, x, y, z, yaw, k, baby=False):
    """a soft toy that sits: black arms, legs and ears, white head and belly"""
    b, w = '#26262b', '#ffffff'
    with p.at(x, y, z, ry=yaw, k=k):
        p.ball((0, .30, 0), (.28, .32, .22), 9, 6, tile='fur', col=b); p.ball((0, .24, .07), (.21, .21, .18), 8, 5, tile='fur', col=w); p.ball((0, .70, .03), (.235, .19, .19), 10, 7, tile='fur', col=w)
        a = np.linspace(-.80, .80, 6); q = np.linspace(-.72, .62, 6); A, B = np.meshgrid(a, q, indexing='ij'); V = np.stack([np.sin(A) * np.cos(B) * .242, .70 + np.sin(B) * .197, .03 + np.cos(A) * np.cos(B) * .198], -1); g = np.arange(36).reshape(6, 6); F = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]); p.put(V.reshape(-1, 3), (V - [0, .70, .03]).reshape(-1, 3), uv('panda', (A + .8) / 1.6, 1 - (B + .72) / 1.34).reshape(-1, 2), F, w)
        p.ball((0, .645, .205), (.075, .055, .055), 7, 4, tile='fur', col=w); p.ball((0, .668, .255), (.028, .018, .016), 6, 3, tile='fur', col=b)
        for s in (-1, 1):
            p.ball((s * .155, .875, .0), (.072, .072, .04), 7, 4, tile='fur', col=b)
            with p.at(s * .25, .42, .10, rz=s * .5, rx=-.7): p.ball((0, -.11, 0), (.09, .20, .095), 7, 5, tile='fur', col=b)
            with p.at(s * .19, .10, .20, ry=s * .42): p.ball((0, 0, .06), (.11, .105, .22), 7, 5, tile='fur', col=b)
def parasol(p, x, z, s=1.62, h=2.95, seg=6):
    """a big square one, black, with a loose border of round flaps and nothing written on it. p: the part for the cloth"""
    rows = 3; fall = .66; low = h-fall; tt = np.linspace(-1, 1, seg+1); vv = np.linspace(0, 1, rows+1)
    def cloth(t, v): # t along the edge, v from the top to the edge; between the ribs it hangs a little
        v = np.maximum(v, 0); k = np.maximum(v, .03); q = np.abs(np.sin(t*pi)); return np.stack([t*s*k, h-fall*v**.92-.055*q*v+.04*np.abs(t)**3*v*0, s*k-.03*q*v], -1)
    tg, vg = np.meshgrid(tt, vv, indexing='xy'); A = cloth(tg, vg); e = 1e-3; N = unit(np.cross(cloth(tg, np.minimum(vg+e, 1))-cloth(tg, vg-e), cloth(tg+e, vg)-cloth(tg-e, vg))); N[N[..., 1] < 0] *= -1; g = np.arange(tg.size).reshape(tg.shape); F = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]); U = uv('plain', (tg+1)/2, vg).reshape(-1, 2)
    rib = .82+.30*np.abs(np.sin(tg*pi))**.7; top = np.array(hexc('#4b4c52'))*(rib*(.86+.22*(1-vg)))[..., None]; under = np.array(hexc('#4a453f'))*(.75+.35*np.abs(np.sin(tg*pi)))[..., None]
    n = 15; u = np.linspace(-1, 1, n+1); f = np.abs(np.sin(u*pi*2.5+pi/2*0)); E = cloth(u, np.ones(n+1))+[0, .0, .012]; D = E.copy(); D[:, 1] = low-.15-.10*f; D[:, 2] += .012+.02*np.sin(u*8); D[:, 0] *= 1.004
    for q in range(4):
        with p.at(x, 0, z, ry=q*pi/2):
            p.put(A.reshape(-1, 3), N.reshape(-1, 3), U, F, top.reshape(-1, 3)); k = np.r_[0:seg+1, rows*(seg+1):(rows+1)*(seg+1)]; p.put(A.reshape(-1, 3)[k]-[0, .03, 0], -N.reshape(-1, 3)[k], U[k], [q_ for i in range(seg) for q_ in ([i, i+1, i+seg+2], [i, i+seg+2, i+seg+1])], under.reshape(-1, 3)[k], .10)
            for a in (1, -1): p.put(np.concatenate([E, D]), np.tile([0, .25, a], (2*(n+1), 1)), uv('plain', np.tile((u+1)/2, 2), np.repeat([.2, .8], n+1)), [k for i in range(n) for k in ([i, i+1, i+n+2], [i, i+n+2, i+n+1])], np.concatenate([np.tile(hexc('#4c4c52'), (n+1, 1)), np.tile(hexc('#5c5c62'), (n+1, 1))])*(1 if a > 0 else .75))
def pole(p, x, z, h=2.95, s=1.62):
    p.lathe([[.03, h + .06], [.032, 0]], 7, 'plain', '#2b2c30', (x, 0, z)); p.box((x, .05, z), (.62, .10, .62), 'plain', '#4b4e52', b=.02, skip='y'); p.lathe([[.05, .12], [.05, 0]], 7, 'plain', '#2b2c30', (x, h - .95, z))
    for q in range(4):
        a = q * pi / 2 + pi / 4; d = np.array([math.sin(a), 0, math.cos(a)]); p.tube([np.array([x, h - .04, z]), np.array([x, h - .69, z]) + d * s * 1.38], .015, 4, col='#6b665e'); p.tube([np.array([x, h - .88, z]), np.array([x, h - .40, z]) + d * s * .78], .012, 4, col='#6b665e')
def bulbs(p, a, b, n, sag=.3, warm='#ffe2a4', r=.036, wire='#2a2a2c', first=.5):
    """a string with bulbs from a to b"""
    a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, max(4, n // 2 + 2)); X = a + (b - a) * t[:, None]; X[:, 1] -= sag * 4 * t * (1 - t); p.tube(X, .008, 3, col=wire)
    for i in range(n):
        q = (i + first) / n; c = a + (b - a) * q; c[1] -= sag * 4 * q * (1 - q) + .05; p.lathe([[.013, .058], [r, .004], [r * .74, -.032], [0, -.05]], 5, at=c, cols=['#3a3026', warm, warm, warm], glow=np.repeat([.1, 1., 1., 1.], 6))
def lamp(p, x, z, q):
    """a black square post with two round spots, one high, one low"""
    with p.at(x, 0, z, ry=q * pi / 2):
        p.box((0, .62, 0), (.11, 1.24, .11), 'plain', '#3b3e44', b=.012, skip='y')
        for y, s in ((1.16, -1), (.84, 1)): p.lathe([[0, .151], [.038, .151], [.046, .145], [.046, .0], [.038, -.001], [0, -.001]], 7, at=(s * .115, y, 0), cols=['#ffe9b8', '#ffe9b8', '#33363b', '#33363b', '#ffe9b8', '#ffe9b8'], glow=np.repeat([1., 1., 0, 0, 1., 1.], 8))

# ================================================================ the timber bar and the lounge
def beam(p, a, b, w=.16, h=.2, col=OAK, **k):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.linalg.norm(d); ry = math.atan2(d[0], d[2]); rx = -math.asin(d[1] / L)
    with p.at(*((a + b) / 2), ry=ry, rx=rx): p.box((0, 0, 0), (w, h, L), 'oak', col, b=.014, **k)
def bar(p, c, lf):
    V = Y['PAVILION']; x0, z0, x1, z1, top = V['bar']; cx0, cz0, cx1, cz1, ch = V['counter']; back = V['back']; X = x0 + .14; wall = '#e6d8c4'
    for z in (z0 + .14, z1): p.box((X, top / 2 - .1, z), (.26, top - .2, .26), 'oak', OAK, b=.02, skip='yY')                     # heavy grey posts
    beam(p, (X, top - .13, z0 - .05), (X, top - .13, z1 + .1), .2, .26); beam(p, (X, 2.05, z0 + .2), (X, 2.75, z0 + .95), .13, .16); beam(p, (X, 2.05, z1 - .2), (X, 2.75, z1 - .95), .13, .16)
    for z in np.linspace(z0 + .5, z1 - .4, 5): beam(p, (x0 + .2, top - .14, z), (back, top - .22, z), .10, .16, '#cfae86', skip='Y')                               # rafters
    c.quad((x0 - .44, top - .03, z1), (back + .1, top - .12, z1), (back + .1, top - .12, z0 - .1), (x0 - .44, top - .03, z0 - .1), 'plank', (0, 3.2), (0, .87), '#cdb08c', glow=.26, n=(3, 5))              # the ceiling you see from below
    p.boards((back, z0), (back, z1), .0, top - .1, col=wall, step=.9, glow=.24); p.boards((x0 + .3, z0 + .02), (back + .06, z0 + .02), 0, top - .1, col=wall, step=.9, glow=.24); p.boards((back + .06, z1 - .06), (x0 + .3, z1 - .06), 0, top - .1, col=wall, step=.9, glow=.24)         # inside: golden planks
    p.boards((x1, z1), (x1, z0), 0, top - .15, 'oak', '#b9bfc6', step=2.2); p.boards((x1, z0 - .02), (x0 + .02, z0 - .02), 0, top - .1, 'oak', '#b9bfc6', step=1.6)                          # outside
    p.floor(cx1, z0 + .05, back, z1 - .05, .012, 'oak', '#8d7a68', 1.2)
    # the counter: grey rough planks, a brown board with letters of light, a pale top
    L = cz1 - cz0; m = (cz0 + cz1) / 2; p.boards((cx0, cz0), (cx0, cz1), 0, ch - .05, 'oak', '#b9a996', step=.8, k=.9); p.quad((cx0, ch, cz0), (cx1, ch, cz0), (cx1, 0, cz0), (cx0, 0, cz0), 'oak', (0, .6), (0, .28), '#b9a996'); p.box(((cx0 + cx1) / 2 - .03, ch, m), (cx1 - cx0 + .14, .06, L + .1), 'oak', '#f1d2a4', b=.014)
    lw = L - .5; lh = .56; p.box((cx0 - .02, .55, m + .04), (.03, lh + .04, lw + .04), 'plain', '#3a2419', skip='X'); p.quad((cx0 - .047, .55 + lh / 2, m + .04 - lw / 2), (cx0 - .047, .55 + lh / 2, m + .04 + lw / 2), (cx0 - .047, .55 - lh / 2, m + .04 + lw / 2), (cx0 - .047, .55 - lh / 2, m + .04 - lw / 2), 'letters', glow=.95, n=(1, 1))
    # behind it: shelves with bottles, fridges, a screen, the light that lies askew under the ceiling
    for y, a, b in ((1.42, z0 + .35, z1 - .3), (1.86, z0 + .35, z0 + 2.35), (1.86, z1 - .95, z1 - .3)): p.box((back - .14, y, (a + b) / 2), (.26, .035, b - a), 'oak', '#e0b27a')
    for y in (1.445, 1.885):
        for z in np.arange(z0 + .5, z1 - .4, .115):
            if y > 1.5 and z0 + 2.3 < z < z1 - .9: continue
            if y < 1.5 and R.random() < .12: continue
            i = int(R.integers(0, 8)); h = R.uniform(.25, .34); w = R.uniform(.034, .044); p.lathe([[.0, h], [.013, h * .99], [.014, h * .70], [w, h * .54], [w, 0]], 5, 'bottles', '#ffffff', (back - .14 + R.uniform(-.05, .05), y, z + R.uniform(-.015, .015)), .22, u=(i / 8 + .004, (i + 1) / 8 - .004), v=(0, .02, .30, .48, 1), a=(-pi / 2 - pi, -pi / 2 + pi))
    p.box((back - .05, 2.22, z0 + 3.0), (.05, .52, .92), 'plain', '#17181b', skip='X'); p.quad((back - .077, 2.46, z0 + 2.56), (back - .077, 2.46, z0 + 3.44), (back - .077, 1.98, z0 + 3.44), (back - .077, 1.98, z0 + 2.56), 'tv')
    for a in (z0 + 1.45, z0 + 2.85): p.box((back - .27, .46, a), (.5, .88, 1.3), 'plain', '#2b2f34', skip='yX'); p.quad((back - .525, .86, a - .6), (back - .525, .86, a + .6), (back - .525, .10, a + .6), (back - .525, .10, a - .6), 'fridge', glow=.55)
    p.box((back - .3, .925, z0 + 2.15), (.58, .05, 2.8), 'oak', '#e8c493'); p.box((back - .25, 1.02, z0 + .75), (.3, .16, .3), 'plain', '#d9dcdf', b=.02); p.box((back - .28, 1.96, z1 - .5), (.22, .1, .3), 'plain', '#34363c'); p.box((back - .395, 1.96, z1 - .5), (.01, .02, .22), 'plain', '#63b4ff', glow=1.)
    p.lathe([[.02, .30], [.05, .26], [.055, .02], [.06, 0]], 8, 'plain', '#dfe9ec', (cx0 + .28, ch + .03, m + .75)); p.box((cx0 + .2, ch + .11, m - 1.25), (.03, .16, .24), 'oak', '#edd0a2')
    beam(p, (x0 + .52, top - .30, z0 + .3), (x0 + .52, top - .30, z1 - .2), .05, .05, '#2a2a2d')
    for z in np.linspace(z0 + .8, z1 - .7, 4): p.lathe([[.052, .24], [.055, .23], [.055, 0], [.046, 0], [.040, .03], [0, .03]], 9, 'plain', at=(x0 + .52, top - .56, z), cols=['#2a2a2d'] * 3 + ['#5a4636', '#ffd8a0', '#fff3da'], glow=np.repeat([0, 0, 0, .3, 1, 1], 10))
    for i, z in enumerate(np.linspace(z0 + .65, z1 - .75, 5)): a, b = np.array([x0 + .95, top - .245, z - .22 + .12 * (i % 2)]), np.array([back - .55, top - .285, z + .34 - .18 * (i % 2)]); p.tube([a, b], .017, 4, col='#fff6df', glow=1.)
    p.box((x0 - .02, 2.06, z0 + .16), (.28, .52, .3), 'plain', '#1f2023', b=.03)                                                # the loudspeaker on the first post
    c.quad((x0 - .45, top + .03, z0 - .3), (x1 + .2, top - .12, z0 - .3), (x1 + .2, top - .12, z1), (x0 - .45, top + .03, z1), 'plain', col='#5c6066', n=(4, 3)); c.boards((x0 - .45, z0 - .3), (x0 - .45, z1), top - .15, top + .03, 'oak', '#8d8377', both=True); c.boards((x1 + .2, z0 - .3), (x0 - .45, z0 - .3), top - .2, top + .0, 'oak', '#8d8377')
def lounge(p, c, lf):
    V = Y['PAVILION']; x0, z0, x1, z1, top = V['lounge']; X = x0 + .14; brown = DARK
    p.box((X, top / 2 - .1, z1 - .02), (.28, top - .2, .28), 'oak', OAK, b=.022, skip='yY'); p.box((x1 - .1, top / 2 - .1, z0 + .2), (.2, top - .2, .2), 'oak', OAK, skip='yY')
    beam(p, (X, top - .12, z0), (X, top - .12, z1 + .15), .2, .24); beam(p, (X, 1.95, z1 - .2), (X, 2.68, z1 - 1.0), .14, .17); beam(p, (X, 1.95, z0 + .16), (X, 2.68, z0 + .95), .14, .17); beam(p, (X + .16, 1.95, z1 - .02), (X + .95, 2.68, z1 - .02), .14, .17)
    for x in np.linspace(x0 + 1.1, x1 - .5, 5): beam(p, (x, top - .19, z0 + .05), (x, top - .19, z1), .11, .18, '#7b5a45', skip='Y')
    p.boards((x1 - .02, z1), (X, z1), 0, top - .05, col=brown, step=.9, glow=.12); p.boards((x1 - .02, z0), (x1 - .02, z1), 0, top - .05, col=brown, step=.9, glow=.12); p.boards((X, z0 + .05), (x1, z0 + .05), 0, top - .05, col=brown, step=.9, glow=.12)
    p.boards((x0 + .1, z1 + .06), (x1, z1 + .06), 0, top - .1, 'oak', '#b2b8be', step=2.2); p.boards((x1 + .02, z1 + .06), (x1 + .02, z0), 0, top - .1, 'oak', '#b2b8be', step=2.2)
    c.quad((x0 - .34, top - .02, z1), (x1, top - .08, z1), (x1, top - .08, z0), (x0 - .34, top - .02, z0), 'plank', (0, 6.4), (0, .87), '#7f6250', glow=.12, n=(5, 4))
    c.quad((x0 - .35, top + .04, z0), (x1 + .2, top - .06, z0), (x1 + .2, top - .06, z1 + .3), (x0 - .35, top + .04, z1 + .3), 'plain', col='#6a6f76', n=(4, 3)); c.boards((x0 - .35, z0), (x0 - .35, z1 + .3), top - .14, top + .04, 'oak', '#8d8377', both=True); c.boards((x0 - .35, z1 + .3), (x1 + .2, z1 + .3), top - .16, top + .0, 'oak', '#8d8377', both=True)
    # bamboo behind the sofa, in a planter clad with canes
    a0, b0, a1, b1, ph = V['planter']; p.quad((a1, ph, b0), (a0, ph, b0), (a0, 0, b0), (a1, 0, b0), 'cane', (0, a1 - a0), (0, .55), n=(4, 1)); p.quad((a0, ph, b0), (a0, ph, b1), (a0, 0, b1), (a0, 0, b0), 'cane', (1, 1 + b1 - b0), (0, .55)); p.quad((a1, ph, b1), (a1, ph, b0), (a1, 0, b0), (a1, 0, b1), 'cane', (2, 2 + b1 - b0), (0, .55)); p.quad((a0, ph - .05, b0), (a1, ph - .05, b0), (a1, ph - .05, b1), (a0, ph - .05, b1), 'soil', (0, a1 - a0), (0, .28))
    for i, x in enumerate(np.arange(a0 + .03, a1, .16)): p.lathe([[0, .012], [.034, .0], [.034, -.16]], 6, 'cane', '#ffffff', (x, ph + R.uniform(0, .03), b0 - .012), rep=.05)
    for i in range(13): x, z, h = a0 + .12 + (a1 - a0 - .24) * (i + .5) / 13, R.uniform(b0 + .1, b1 - .1), R.uniform(.9, 1.7); p.tube([(x, ph - .05, z), (x + R.uniform(-.06, .06), ph + h, z + R.uniform(-.05, .02))], (.013, .008), 5, 'cane', '#d8c98a'); [lf.card(x + R.uniform(-.12, .12), ph + h * t, z - R.uniform(0, .10), R.uniform(.5, .72), R.uniform(.5, .72), 'bamboo', R.uniform(-.7, .7) + pi, R.uniform(-.1, .5), np.array([.94, 1, .58]) * R.uniform(.75, 1), base=.4, glow=.3) for t in np.linspace(.08, 1.0, 4)]
    # pallet sofas with white cushions, the toy pandas, the pallet table
    for n, (x, z, yaw) in enumerate(Y['SOFAS']):
        with p.at(x, 0, z, ry=yaw):
            stack(p, 2.4, .82, .30); p.box((0, .56, -.41), (2.4, .10, .03), 'plank', NEW); p.box((0, .74, -.41), (2.4, .10, .03), 'plank', NEW)
            for s in (-1, 0, 1): p.box((s * 1.1, .54, -.44), (.09, .5, .04), 'plank', NEW)
            for s in (-1, 1): cushion(p, (s * .6, .375, .03), (1.18, .16, .80)); cushion(p, (s * .6, .66, -.27), (1.12, .17, .52), rx=pi / 2 - .22, n=4)
    x, z, yaw = Y['SOFAS'][0]
    with p.at(x, 0, z, ry=yaw): panda(p, .76, .44, -.06, -.12, .80); panda(p, .70, .47, .19, .02, .50)
    x, z, w, d, h = V['table']
    with p.at(x, 0, z):
        for i in range(7): p.box((-w / 2 + w * (i + .5) / 7, h - .012, 0), (w / 7 - .012, .024, d), 'plank', NEW)
        for y in (.09, .26): [p.box((0, y, s * (d / 2 - .012)), (w, .10, .024), 'plank', NEW) for s in (-1, 1)]; [p.box((s * (w / 2 - .012), y, 0), (.024, .10, d), 'plank', NEW) for s in (-1, 1)]
        for a in (-1, 1): [p.box((a * (w / 2 - .06), h / 2 - .02, b * (d / 2 - .06)), (.08, h - .05, .08), 'plank', '#e8c79c', skip='yY') for b in (-1, 1)]
        p.lathe([[.045, .13], [.052, .12], [.050, .01], [.03, 0]], 9, 'plain', '#fbf8f0', (.12, h, -.1)); p.lathe([[0, .121], [.044, .121]], 8, 'plain', '#ffe0a0', (.12, h, -.1), .7); p.box((.32, h + .12, -.16), (.11, .24, .012), 'plain', '#f7f3ea'); p.box((.40, h + .04, .02), (.09, .08, .07), 'plain', '#4b4038', b=.01)
        p.ball((-.18, h + .05, .12), (.085, .055, .065), 9, 5, tile='fur'); p.ball((-.23, h + .10, .12), (.018, .018, .018), 5, 3, col='#26262b'); p.ball((-.13, h + .10, .12), (.018, .018, .018), 5, 3, col='#26262b')
    # warm bulbs under the ceiling
    for a, b, n in (((x0 + .3, top - .28, z0 + .5), (x1 - .3, top - .28, z0 + 1.6), 5), ((x0 + .3, top - .28, z1 - .5), (x1 - .3, top - .28, z1 - 1.2), 5)): bulbs(p, a, b, n, .16, '#ffb068', .042)

# ================================================================ the pond
def pond(p, lf):
    q = Y['POND']; x0, z0, x1, z1 = q['box']; wl, rl, e = q['wall'], q['rail'], .36
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))): p.boards(b, a, 0, wl - .05, 'wall', '#eef0ea', step=.8, k=.58); 
    ix0, iz0, ix1, iz1 = x0 + .3, z0 + .3, x1 - .3, z1 - .3
    for a, b in (((ix0, iz0), (ix1, iz0)), ((ix1, iz0), (ix1, iz1)), ((ix1, iz1), (ix0, iz1)), ((ix0, iz1), (ix0, iz0))): p.boards(a, b, .0, wl - .05, 'wall', '#465044', step=1.2)
    p.quad((ix0, .015, iz0), (ix1, .015, iz0), (ix1, .015, iz1), (ix0, .015, iz1), 'soil', (0, 4), (0, .28), '#1f2a20', n=(4, 4))
    def edge(a, b, along):                                                    # wide slabs with small joints
        L = b - a; n = max(1, round(L / .62))
        for i in range(n): u = a + L * (i + .5) / n; yield u, L / n - .012
    for z, sgn in ((z0, -1), (z1, 1)):
        for u, w in edge(x0 - .06, x1 + .06, 0): p.box((u, wl - .02, z - sgn * (e / 2 - .06)), (w, .06, e), 'tile', np.array(hexc('#c3cbc4')) * R.uniform(.86, 1.04), b=.012, skip='y')
    for x, sgn in ((x0, -1), (x1, 1)):
        for u, w in edge(z0 + e - .06, z1 - e + .06, 2): p.box((x - sgn * (e / 2 - .06), wl - .02, u), (e, .06, w), 'tile', np.array(hexc('#c3cbc4')) * R.uniform(.86, 1.04), b=.012, skip='y')
    r = .13; C = [(x0 + r, z0 + r), (x1 - r, z0 + r), (x1 - r, z1 - r), (x0 + r, z1 - r)]
    for i in range(4):                                                        # steel: a rail on top, two thin bars, posts with a foot
        a, b = np.array(C[i]), np.array(C[(i + 1) % 4]); n = 3; P = lambda t, y: (a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t)
        p.tube([P(0, rl), P(1, rl)], .027, 8, col=STEEL); p.ball(P(0, rl), (.032, .032, .032), 7, 5, col=STEEL); [p.tube([P(0, y), P(1, y)], .009, 5, col=STEEL) for y in (wl + .16, wl + .30, wl + .44)]
        for j in range(n): t = j / n; x, _, z = P(t, 0); p.box((x, (wl + rl) / 2, z), (.06, rl - wl, .06), 'plain', STEEL, skip='yY'); p.box((x, wl + .016, z), (.12, .012, .12), 'plain', STEEL, skip='y')
    sx, sz = q['spout']; p.tube([(sx, wl - .02, z0 + .1), (sx, wl + .06, z0 + .34), (sx, wl + .03, z0 + .52)], .034, 7, col='#3b3e42', cap=True); p.box((sx + .02, wl + .02, z0 + .16), (.26, .08, .2), 'wall', '#cfd2c6', b=.015)
    for x, z in ((x1 - .02, z1 - .30), (x0 + .2, z1 - .12)): p.lathe([[.125, .20], [.135, .185], [.12, .17], [.09, 0]], 9, 'plain', '#c9a98a', (x, wl + .01, z)); lf.card(x, wl + .17, z, .46, .36, 'bloom', .3, 0, '#ff9a86', 3)
    a0, b0, a1, b1, h = q['bench']; p.box(((a0 + a1) / 2, h - .03, (b0 + b1) / 2), (a1 - a0, .06, b1 - b0), 'oak', '#a9a69c', b=.012)
    for z in np.linspace(b0 + .1, b1 - .1, 3): p.box(((a0 + a1) / 2, h / 2 - .03, z), (a1 - a0 - .06, h - .06, .09), 'oak', '#8f8b80', skip='yY')

# ================================================================ what grows
def hedge(p, lf, x0, z0, x1, z1, h, step=1.05, sprigs=2.4, tip=(1.25, 1.15, .72)):
    """clipped tight: straight, only a breath uneven; loose twigs on its edge"""
    lx, lz = x1 - x0, z1 - z0; along = lx > lz; L = max(lx, lz); w = min(lx, lz); n = max(2, round(L / step)); u = np.linspace(0, L, n + 1); prof = [(0, 0), (-.03, h * .5), (.0, h - .16), (.10, h), (w / 2, h + .02), (w - .10, h), (w, h - .16), (w + .03, h * .5), (w, 0)]; nr = [(-1, .1), (-1, .1), (-1, .35), (-.5, 1), (0, 1), (.5, 1), (1, .35), (1, .1), (1, .1)]; run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(prof), axis=0), axis=1))]; V, N, U, C = [], [], [], []
    j = R.normal(0, .05, (n + 1, len(prof), 2)); P = lambda a, b, y: (x0 + a, y, z0 + b) if along else (x0 + b, y, z0 + a); mv_ = REG['hedge'][5]
    for i, a in enumerate(u):
        for k, (b, y) in enumerate(prof): V.append(P(a, b + j[i, k, 0], y + (j[i, k, 1] if y > 0 else 0))); q = nr[k]; N.append(P(0, q[0], q[1]) if False else ((0, q[1], q[0]) if along else (q[0], q[1], 0))); t = min(1, y / h); C.append(np.array([.52, .56, .60]) * (1 - t ** .8) + (np.array(tip) if y > h - .2 else np.array([1, .97, .86]) * .94) * t ** .8)
    m = len(prof); V = np.array(V); C = np.array(C); N = np.array(N, float)
    for i in range(n):
        for k in range(m - 1): ids = [i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1]; s = (run[k + 1] - run[k]) / mv_; o = (k * .37) % 1 * max(0, 1 - s); f = min(1, s); U = uv('hedge', [u[i], u[i + 1], u[i + 1], u[i]], np.array([o + f, o + f, o, o]) * mv_); p.put(V[ids], N[ids], U, [[0, 1, 2], [0, 2, 3]], C[ids])
    if lf:
        for a in np.arange(.3, L, 1 / sprigs): b = R.choice([.04, w - .04, w * R.uniform(.2, .8)]); x, y, z = P(a + R.uniform(-.2, .2), b, h - R.uniform(-.02, .10)); lf.card(x, y, z, R.uniform(.35, .5), R.uniform(.26, .4), 'twig', (0 if along else pi / 2) + R.uniform(-.5, .5), 0, np.minimum(np.array(tip) * R.uniform(.78, 1), 1), base=.5)
def crown(p, lf, c, r, seg=9, rings=6, n=40, tile='twig', size=.8, col='#ffffff', core='#7f9a72'):
    """a round head of leaves: a dark ball and cards round it"""
    c, r = np.asarray(c, float), np.ones(3) * r; p.ball(c, r * .84, seg, rings, tile='hedge', col=core, rep=min(8, r[0] * 5))
    for i in range(n): y = 1 - 1.75 * (i + .5) / n; a = i * 2.399963; q = math.sqrt(max(0, 1 - y * y)); d = np.array([math.cos(a) * q, y, math.sin(a) * q]); w = size * R.uniform(.8, 1.2); light = np.clip(.72 + .32 * y, .45, 1.0); le = -.95 * math.asin(y) + R.uniform(-.22, .22); ya = math.atan2(d[0], d[2]) + R.uniform(-.4, .4); lf.card(*(c + d * r * .93 + np.array([-math.sin(ya) * math.sin(le), .5 * (1 - math.cos(le)), -math.cos(ya) * math.sin(le)]) * w * .5), w, w, tile, ya, le, hexc(col) * light, base=.5)   # the cards lie round the ball like a skin, from every side leaves
def tree(p, lf, kind, x, z, h, lo=False):
    if kind == 'round':
        p.tube([(x, 0, z), (x + .05, h * .3, z), (x, h * .55, z + .05)], (.16, .12, .09), 7, 'oak', '#8a6f58')
        for dx, dy, dz, r in ((0, .68, 0, .30), (.22, .58, .1, .22), (-.2, .55, -.12, .23), (.02, .56, -.24, .2), (-.05, .52, .24, .2)): crown(p, None if lo else lf, (x + dx * h, h * dy, z + dz * h), (r * h, r * h * .82, r * h), 8, 5, 26, size=.9, col='#eef6dc') if not lo else p.ball((x + dx * h, h * dy, z + dz * h), (r * h, r * h * .85, r * h), 6, 4, tile='hedge', col='#a9bf96', rep=4)
    elif kind in ('column', 'poplar'):
        w, c, m = ((h * .17, '#7f9478', 44) if kind == 'column' else (h * .13, '#9bb07f', 64)); p.lathe([[0, h], [w * .4, h * .92], [w * .8, h * .7], [w, h * .4], [w * .85, h * .1], [w * .25, .02]], 6 if lo else 9, 'hedge', c, (x, 0, z), rep=5)
        if not lo: [lf.card(x + math.sin(a) * q, y, z + math.cos(a) * q, .8 * k_, 1.0 * k_, 'needle' if kind == 'column' else 'twig', a, -.12, np.array([1, 1, .9] if kind == 'poplar' else [1, 1, 1]) * R.uniform(.72, 1), base=.35) for a, q, y, k_ in ((i * 2.4, w * (.95 - .65 * max(0, i / m - .5)), .5 + (h - 1.1) * i / m, 1 if kind == 'column' else 1.5) for i in range(m))]
    elif kind == 'big':                                                       # tall round ones behind the beech hedge
        p.tube([(x, 0, z), (x + .1, h * .3, z), (x, h * .6, z)], (.26, .2, .12), 7, 'oak', '#8a7a68')
        for dx, dy, dz, q in ((0, .78, 0, .24), (.2, .62, .05, .22), (-.22, .6, -.05, .23), (.05, .48, .16, .21), (-.08, .5, -.16, .2), (.26, .42, -.04, .16), (-.27, .4, .06, .17)): crown(p, None if lo else lf, (x + dx * h, h * dy, z + dz * h), (q * h, q * h * .86, q * h), 7, 5, 18, size=1.6, col='#e6f0cc', core='#7d9a62') if not lo else p.ball((x + dx * h, h * dy, z + dz * h), (q * h, q * h * .85, q * h), 5, 3, tile='hedge', col='#a3ba86', rep=4)
    elif kind == 'conifer':                                                   # the big yew you see from the car park: broad, many tops straight up, low arms far out
        p.tube([(x, 0, z), (x, h * .35, z)], (.3, .2), 7, 'oak', '#7a6350'); T = [(0, 0, 1, .62)] + [(math.sin(a) * d, math.cos(a) * d * .8, k, w) for i in range(15) for a, d, k, w in [(i * 2.399963 + .4, .55 + 2.55 * ((i + .5) / 15) ** .62, .94 - .56 * ((i + .5) / 15) ** .8 + .07 * math.sin(i * 2.7), .56 - .008 * i)]]
        for i, (dx, dz, k, w) in enumerate(T[:7] if lo else T):
            q = h * k; b = h * (.10 if i < 6 else .05); lean = .12 * i / 15; X, Z = x + dx * .72, z + dz * .72; w = w * (1.7 if lo else 1); p.lathe([[0, q], [w * .36, q - .5], [w * .85, q * .66], [w * 1.12, q * .42], [w * .9, b + .3], [w * .2, b]], 5 if lo else 6, 'hedge', '#64805f' if i % 3 else '#738c62', (x + dx, 0, z + dz), rep=3)
            if not lo:
                for j in range(13): a = j * 2.4 + i; f = j / 12; y = b + .25 + (q - b - .75) * f; rr = w * (1.12 if f < .45 else 1.12 - 1.05 * (f - .45) / .6); lf.card(x + dx + math.sin(a) * rr, y, z + dz + math.cos(a) * rr, .72, 1.05, 'needle', a, .10, np.array([.96, 1.0, .84]) * (.58 + .42 * f) * R.uniform(.82, 1.05), base=.3)
        if not lo: [lf.card(x + math.sin(a) * q, y, z + math.cos(a) * q * .85, 1.5, 1.0, 'needle', a, 1.0, np.array([.9, .98, .8]) * R.uniform(.62, .85), base=.3) for a, q, y in ((i * 2.4, R.uniform(2.3, 3.2), R.uniform(.5, 1.7)) for i in range(26))]
    elif kind == 'palm':
        t = h * .55; p.tube([(x + .08 * math.sin(q * pi), t * q, z + .03 * q) for q in np.linspace(0, 1, 3 if lo else 9)], (.15, .13, .11) if lo else [(.155 - .045 * k / 8) * (1.10 if k % 2 else .93) for k in range(9)], 7, 'oak', '#a48c70'); n = 5 if lo else 14
        for i in range(n):
            a = i * 2.399963; L = h * R.uniform(.40, .52); el = 1.15 - 1.35 * (i / n); w = L * .42; Q = []; pt = np.array([x + .04, t, z + .03]); d = np.array([math.sin(a), 0, math.cos(a)]); s = np.array([d[2], 0, -d[0]]); m = 2 if lo else 4
            for k in range(m + 1): Q.append(pt.copy()); e = el - 1.5 * (k / m) ** 1.2; pt = pt + (d * math.cos(e) + np.array([0, math.sin(e), 0])) * L / m
            Q = np.array(Q); u = np.linspace(0, 1, m + 1); wk = (w * np.interp(u, [0, .25, .6, 1], [.16, .8, 1, .45]))[:, None]; V = np.concatenate([Q + s * wk / 2 - wk * [0, .22, 0], Q, Q - s * wk / 2 - wk * [0, .22, 0]]); c = np.concatenate([np.outer(np.full(m + 1, .9), [1, 1, 1])] * 3) * np.tile(.62 + .4 * u, 3)[:, None] * (.8 if i > n * .6 else 1); F = [f for g in range(2) for k in range(m) for f in ([g * (m + 1) + k, g * (m + 1) + k + 1, (g + 1) * (m + 1) + k + 1], [g * (m + 1) + k, (g + 1) * (m + 1) + k + 1, (g + 1) * (m + 1) + k])]; (p if lo else lf).put(V, np.tile([d[0] * .3, 1, d[2] * .3], (len(V), 1)), uv('hedge' if lo else 'frond', np.tile(u, 3), np.repeat([0, .5, 1], m + 1)), F, np.minimum(c, 1))
def plant(p, lf, k, x, z, s=1., tint=1.):
    """hosta: a dome of broad leaves; tuft: a fountain of grass; bloom: a cushion with flowers; palm: a fan; twig: a round bush"""
    w, h = {'bloom': (.62, .5), 'tuft': (.8, .72), 'hosta': (.62, .5), 'palm': (1.1, 1.05), 'twig': (.6, .6)}[k]; w, h, y0 = w * s, h * s, R.uniform(0, 6); c = np.array([1, 1, 1]) * tint
    if k == 'twig': crown(p, lf, (x, .40 * s, z), (.46 * s, .40 * s, .46 * s), 7, 4, 12, size=.62 * s, col='#f0f6da', core='#7f9a68'); return
    if k == 'bloom': p.ball((x, .10 * s, z), (.26 * s, .22 * s, .26 * s), 6, 3, tile='hedge', col='#8aa56c', rep=2)
    n, d, lean = {'bloom': (4, .14, -.35), 'tuft': (4, .05, -.42), 'hosta': (6, .10, -.75), 'palm': (4, .02, -.35)}[k]
    for i in range(n): a = y0 + i * TAU / n; lf.card(x + math.sin(a) * d * s, .0, z + math.cos(a) * d * s, w, h, k, a, -lean, c * R.uniform(.84, 1), base=0)
    lf.card(x, .02, z, w * .9, h * 1.08, k, y0 + .4, 0, c, 1 if k == 'hosta' else 2)
def bed(p, lf, x0, z0, x1, z1, n, kinds, floor=True, size=1., free=()):
    """earth with plants in it, low ones in front; free: places where something else stands"""
    if floor: p.floor(x0, z0, x1, z1, .015, 'soil', '#d8cbb8', 2.4)
    got = []
    for i in range(n * 3):
        if len(got) >= n: break
        x, z = R.uniform(x0 + .3, x1 - .3), R.uniform(z0 + .3, z1 - .3); k = kinds[int(R.integers(0, len(kinds)))]; s = R.uniform(.85, 1.25) * size
        if any(a - .5 < x < c + .5 and b - .5 < z < d + .5 for a, b, c, d in free) or any(math.hypot(x - a, z - b) < .62 * size for a, b in got): continue
        got.append((x, z)); plant(p, lf, k, x, z, s)
def pot(p, lf, x, z, k='palm', s=1.):
    p.lathe([[.17 * s, .36 * s], [.19 * s, .35 * s], [.19 * s, .31 * s], [.13 * s, 0]], 10, 'plain', '#4a4d52', (x, 0, z)); p.lathe([[0, .33 * s], [.17 * s, .33 * s]], 10, 'plain', '#4b3526', (x, 0, z)); lf.card(x, .3 * s, z, .95 * s, .95 * s, k, R.uniform(0, 3), 0, '#f4ffe8', 3); k == 'palm' or [lf.card(x, .3 * s, z, .7 * s, .7 * s, k, a, .5, '#e6f2d6') for a in (0, 2.1, 4.2)]

# ================================================================ the lawn
def toys(p, mat, seat):
    g = Y['PLAY']; x, z, _ = g['trampoline']['at']; r, y = g['trampoline']['r'], g['trampoline']['y']
    p.lathe([[r - .02, y + .02], [r + .06, y + .055], [r + .30, y + .045], [r + .36, y + .01], [r + .36, y - .03], [r + .2, y - .05]], 28, 'plain', '#eceef0', (x, 0, z), soft=False); p.lathe([[r - .005, y + .022], [r + .07, y + .054]], 28, 'plain', '#4d79b8', (x, .003, z))
    for i in range(6):
        a = i * TAU / 6 + .3; s, c = math.sin(a), math.cos(a); q = r + .26; p.tube([(x + s * q, 0.02, z + c * q), (x + s * q, y - .04, z + c * q)], .028, 6, col=STEEL)
    p.tube([(x + math.sin(a) * (r + .26), .03, z + math.cos(a) * (r + .26)) for a in np.linspace(0, TAU, 19)], .025, 5, col=STEEL)
    for i, q in enumerate(np.linspace(0, r, 6)[1:]):                            # the mat: rings, so it can sink
        o = np.linspace(0, r, 6)[i]; mat.lathe([[o, 0], [q, 0]], 20, 'weave', '#33343a', rep=2.0)
    # the swing: two A frames, a round beam, two seats of their own
    x, z, yaw = g['swing']['at']; top, half = g['swing']['top'], g['swing']['half']; w = half + .75
    with p.at(x, 0, z, ry=yaw):
        p.tube([(-w - .15, top, 0), (w + .15, top, 0)], .065, 8, 'oak', '#d9b283', cap=True)
        for s in (-1, 1):
            for b in (-1, 1): p.tube([(s * (w + .12), 0, b * 1.0), (s * (w - .02), top + .06, b * .03)], .055, 7, 'oak', '#d9b283', cap=True)
            p.tube([(s * (w + .05), .95, -.58), (s * (w + .05), .95, .58)], .04, 6, 'oak', '#d9b283')
    seat.box((0, -top + .48, 0), (.46, .035, .2), 'plain', '#d8402e', b=.01)
    for s in (-1, 1): seat.tube([(s * .19, 0, 0), (s * .21, -top + .50, 0)], .012, 4, col='#e9dcc0')
    # the slide: ladder, platform, a yellow gutter that runs out flat
    x, z, yaw = g['slide']['at']; h = g['slide']['h']
    with p.at(x, 0, z, ry=yaw), p.at(0, 0, .62):                               # 0 = the edge where you sit down
        for s in (-1, 1):
            p.tube([(s * .27, 0, -1.55), (s * .27, h + .55, -1.02)], .032, 6, col='#3b86c9', cap=True); p.tube([(s * .27, 0, -.55), (s * .27, h + .55, -.62)], .032, 6, col='#3b86c9', cap=True); p.tube([(s * .27, h + .55, -1.02), (s * .27, h + .55, -.62), (s * .27, h + .1, -.35)], .032, 6, col='#3b86c9')
        for i in range(5): t = (i + .7) / 5.4; p.box((0, h * t, -1.55 + .43 * t * h / h), (.54, .035, .09), 'plain', '#e9ecee')
        p.box((0, h - .02, -.83), (.56, .04, .46), 'plain', '#e9ecee'); t = np.linspace(0, 1, 9); Z = -.62 + 2.75 * t; YY = (h - .02) * (1 - t) ** 1.25 * (1 - .12 * np.sin(t * pi)) + .44 * t ** .7 * (1 - .25 * t); K = [(-.27, .16), (-.25, .02), (0, 0), (.25, .02), (.27, .16)]; V = np.array([[a, y + b, q] for y, q in zip(YY, Z) for a, b in K]); n = 5; F = [f for i in range(8) for k in range(4) for f in ([i * n + k, i * n + k + 1, (i + 1) * n + k + 1], [i * n + k, (i + 1) * n + k + 1, (i + 1) * n + k])]; N = np.tile([[1, .3, .3], [.4, 1, .4], [0, 1, .4], [-.4, 1, .4], [-1, .3, .3]], (9, 1)); U = uv('plain', np.tile(np.linspace(0, 1, 5), 9), np.repeat(t, 5))
        p.put(V, N, U, F, '#ffc93a'); p.put(V - [0, .015, 0], -N, U, F, '#d99a1f')
        for s in (-1, 1): p.tube([(s * .2, 0, 1.75), (s * .2, .36, 1.75)], .025, 5, col='#3b86c9')
    # table tennis
    x, z, yaw = g['pingpong']['at']
    with p.at(x, 0, z, ry=yaw):
        p.box((0, .74, 0), (2.74, .04, 1.525), 'plain', '#2c6e6b', b=.008); [p.box((0, .7615, s * .745), (2.74, .003, .025), 'plain', '#ffffff', skip='y') for s in (-1, 1)]; [p.box((s * 1.352, .7615, 0), (.025, .003, 1.52), 'plain', '#ffffff', skip='y') for s in (-1, 1)]; p.box((0, .7612, 0), (2.7, .003, .012), 'plain', '#ffffff', skip='y')
        p.quad((0, .915, -.83), (0, .915, .83), (0, .765, .83), (0, .765, -.83), 'weave', (0, 1.6), (0, .09), '#eef2f2', both=True); p.box((0, .92, 0), (.012, .02, 1.68), 'plain', '#ffffff')
        for a in (-1, 1): [p.box((a * .95, .36, b * .55), (.07, .72, .07), 'plain', '#3b4046', skip='yY') for b in (-1, 1)]; p.box((a * .95, .1, 0), (.06, .06, 1.1), 'plain', '#3b4046')
        for s, c in ((-1, '#d23b30'), (1, '#26262a')): p.lathe([[0, .012], [.078, .012], [.08, 0]], 10, 'plain', c, (s * 1.1, .765, s * .35)); p.box((s * 1.1, .772, s * .35 + .12), (.028, .02, .10), 'plain', '#dcb27c')
        p.ball((.35, .785, -.2), .02, 6, 4, col='#ffffff')
    x, z, yaw = g['basket']['at']
    with p.at(x, g['basket']['ring'] - 2.66, z, ry=yaw), p.at(0, 0, g['basket']['out'] - .24):
        p.box((0, .12, -.35), (.8, .12, .6), 'plain', '#2d3036', b=.03); p.tube([(0, .1, -.3), (0, 2.75, -.22)], .045, 7, col='#3d4147'); p.box((0, 2.95, -.05), (1.12, .75, .035), 'plain', '#ffffff', b=.01); [p.box((0, 2.87 + b, -.029), (.46, .03, .006), 'plain', '#d23b30', skip='z') for b in (-.16, .16)]; [p.box((a, 2.87, -.029), (.03, .35, .006), 'plain', '#d23b30', skip='z') for a in (-.215, .215)]
        p.tube([(math.sin(a) * .225, 2.66, .24 + math.cos(a) * .225) for a in np.linspace(0, TAU, 13)], .013, 4, col='#f0642a'); p.box((0, 2.66, -.0), (.1, .03, .06), 'plain', '#f0642a')
def koi():
    """one fish, 1 long, from above; the tail and side fins lie flat"""
    p = Part('koi'); S = [(.50, .0, .0), (.42, .062, .05), (.28, .115, .10), (.08, .125, .11), (-.12, .09, .085), (-.30, .04, .045), (-.38, .025, .035)]; n = 8; V, N, U = [], [], []
    for z, w, h in S:
        for k in range(n): a = k / (n - 1) * TAU; V.append((math.sin(a) * w, math.cos(a) * h, z)); N.append((math.sin(a) / max(w, .02) * .1, math.cos(a) / max(h, .02) * .1, .6 if z > .4 else 0)); v = .5 + .5 * math.sin(a) * (.9 if math.cos(a) > 0 else .98); U.append((.5 - z * .98, .01 + .23 * v))
    F = [f for i in range(len(S) - 1) for k in range(n - 1) for f in ([i * n + k, i * n + k + 1, (i + 1) * n + k + 1], [i * n + k, (i + 1) * n + k + 1, (i + 1) * n + k])]; U = np.array(U); p.put(V, np.array(N), uv('koi', U[:, 0], U[:, 1]), F, np.where(np.array(V)[:, 1:2] > -.02, 1., .75))
    for P, u in (([(0, 0, -.34), (.10, .01, -.50), (.0, .01, -.44), (-.10, .01, -.50)], .9), ([(.09, -.03, .22), (.24, -.04, .10), (.15, -.04, .06), (.09, -.03, .12)], .5), ([(-.09, -.03, .22), (-.24, -.04, .10), (-.15, -.04, .06), (-.09, -.03, .12)], .5)):
        for s in (1, -1): p.put(np.array(P) + [0, s * .002, 0], [[0, s, 0]] * 4, uv('koi', np.full(4, u), [.10, .15, .125, .11]), [[0, 1, 2], [0, 2, 3]], '#fff6ea')
    return p

# ================================================================ all together
def build():
    east, west, leaves, mat, seat = [Part(n) for n in ('east', 'west', 'leaves', 'mat', 'seat')]; cover = east; G = Y['GROUND']; P = Y['POND']['box']; V = Y['PAVILION']
    x0, z0, x1, z1 = G['terrace']; east.floor(x0, z0, x1, z1, 0., 'tile', '#f4ede2', 1.2, hole=(P[0] + .1, P[1] + .1, P[2] - .1, P[3] - .1)); east.boards((x0, z0), (x0, z1), -.14, 0, 'tile', '#b9bcb8', 3); east.boards((x0, z1), (x1, z1), -.14, 0, 'tile', '#b9bcb8', 3)
    bar(east, cover, leaves); lounge(east, cover, leaves); pond(east, leaves); h = Y['TABLE_H']
    for id_, x, z, turn, kind, par in Y['OUT_TABLES']:
        table(east, x, z, turn, kind, h, '#cfd3d2' if int(id_[1]) % 2 else '#e3e3de'); c, s = math.cos(turn), math.sin(turn)
        for a, b, _ in Y['KINDS'][kind]['seats']: b *= 1.06; chair(east, x + a * c + b * s, z - a * s + b * c, turn + (pi if b > 0 else 0), '#6d7177' if int(id_[1]) % 2 else '#c3c5c4')
        if par: pole(east, x, z); parasol(cover, x, z)
    top = 2.42; T = {t[0]: t for t in Y['OUT_TABLES']}; q = lambda i, a, b: (T[i][1] + a * 1.6, top, T[i][2] + b * 1.6)         # strings from parasol to parasol
    for a, b, n in ((q('t1', 1, 1), q('t2', -1, -1), 2), (q('t2', 1, 1), q('t3', -1, 1), 4), (q('t3', 1, -1), (V['bar'][0] + .1, 2.7, V['bar'][1] + .2), 4), (q('t4', 1, -1), q('t2', -1, 1), 3), (q('t4', 1, 1), q('t5', -1, -1), 3), (q('t5', 1, 1), (V['lounge'][0], 2.6, V['lounge'][3] - .1), 11), (q('t5', 1, -1), (V['bar'][0] + .1, 2.65, V['bar'][3]), 12), (q('t1', -1, 1), q('t4', -1, -1), 2)): bulbs(east, a, b, n, .06 + .014 * n * 2)
    for i in ('t1', 't2', 't3', 't4', 't5'): [bulbs(east, q(i, a, b), q(i, c, d), 3, .10, r=.03) for a, b, c, d in ((-.9, .9, .9, .9), (-.9, -.9, .9, -.9))]
    z1 = G['terrace'][3]; bulbs(east, (-18.8, 2.08, z1 - .07), (-12.6, 2.08, z1 - .07), 7, .10, '#fff4dc', .045); bulbs(east, (-12.6, 2.08, z1 - .07), (-6.2, 2.08, z1 - .07), 7, .10, '#fff4dc', .045)
    x, z = -18.35, 15.4; east.tube([(x, 0, z), (x, 2.75, z)], .03, 6, col='#2b2c30'); east.lathe([[0, 2.7], [.10, 2.5], [.17, 1.9], [.24, 1.2], [.26, 1.12], [.12, 1.10]], 9, 'plain', '#4c4c52', (x, 0, z)); east.box((x, .05, z), (.6, .1, .6), 'plain', '#4b4e52', b=.02)        # one that is closed
    for x, z, k in Y['LAMPS']: lamp(east if x > -19 else west, x, z, k)
    for x, z, k, s in Y['POTS']: pot(east, leaves, x, z, k, s)
    for i, (a, b, c, d, h, leaf) in enumerate(Y['HEDGES']):
        if leaf != 'green': continue
        if c - a > 40: m = -19.; hedge(west, leaves, a, b, m, d, h); hedge(east, leaves, m, b, c, d, h)
        else: hedge(west if a < -19 else east, leaves, a, b, c, d, h)
    toys(west, mat, seat)
    for i, (x, z) in enumerate(Y['STEPS']): west.lathe([[0, .035], [.26, .035], [.30, .015], [.31, -.05]], 8, 'plain', '#b9bdb6', (x, 0, z), squash=(1, .82 + .1 * (i % 2)))
    for k, x, z, h in Y['TREES']: tree(west if x < -19 else east, leaves, k, x, z, h)
    b0, b1 = G['beds']; bed(west, leaves, *b0, 74, ['hosta', 'tuft', 'bloom', 'palm', 'twig', 'bloom', 'hosta'], size=1.15); mx, mz, _ = Y['SIGNS']['machines']; tx, tz, _ = Y['SIGNS']['tower']; q = [t for t in Y['TREES'] if t[0] == 'conifer'][0]
    bed(east, leaves, *b1, 46, ['hosta', 'tuft', 'twig', 'twig', 'bloom', 'palm'], free=[(mx - 1.6, mz - 1, mx + 1.6, mz + .8), (tx - 1, tz - 1, tx + 1, tz + 1), (q[1] - 2, q[2] - 1.6, q[1] + 2, q[2] + 1.6)])
    bed(west, leaves, -44.2, 3.6, -36.6, 5.2, 14, ['hosta', 'bloom', 'twig', 'tuft']); bed(west, leaves, -20.6, 18, -19.1, 23.4, 9, ['hosta', 'tuft', 'bloom', 'palm']); bed(west, leaves, -44.2, 22.4, -21, 23.4, 26, ['bloom', 'hosta', 'tuft', 'twig'], size=.85)
    for x, z, q in Y['BUSHES']: crown(west if x < -16 else east, leaves, (x, q * .8, z), (q, q * .85, q), 8, 5, 24, size=.75, col='#f2f8e0')
    return east, west, leaves, mat, seat
def cast():
    """what throws the shadow of the garden: boxes and sheets, a hand smaller than the things themselves"""
    p = Part('cast'); V = Y['PAVILION']; b = lambda x0, y0, z0, x1, y1, z1, **k: p.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), **k)
    for x0, z0, x1, z1, h, leaf in Y['HEDGES']:
        if leaf == 'green': b(x0 + .1, 0, z0 + .1, x1 - .1, h - .1, z1 - .1, skip='y')
    for k in ('bar', 'lounge'): x0, z0, x1, z1, h = V[k]; b(x0 - .3, h - .1, z0, x1 + .1, h, z1); b(x0 + .05, 0, z1 - .15, x0 + .2, h - .1, z1); b(x0 + .05, 0, z0 + .05, x0 + .2, h - .1, z0 + .2)
    x0, z0, x1, z1, h = V['bar']; b(V['back'], 0, z0, x1 - .05, h - .1, z1); b(x0 + .3, 0, z0, V['back'], h - .1, z0 + .08); b(x0 + .3, 0, z1 - .08, V['back'], h - .1, z1); c = V['counter']; b(c[0], 0, c[1], c[2], c[4], c[3], skip='y'); x0, z0, x1, z1, h = V['lounge']; b(x1 - .1, 0, z0, x1, h - .1, z1); b(x0 + .1, 0, z1 - .05, x1, h - .1, z1 + .03)
    for x, z, yaw in Y['SOFAS']:
        with p.at(x, 0, z, ry=yaw): b(-1.18, 0, -.36, 1.18, .40, .40, skip='y'); b(-1.18, .4, -.42, 1.18, .84, -.2)
    q = Y['POND']; x0, z0, x1, z1 = q['box']; w = q['wall']; [b(*k, skip='y') for k in ((x0, 0, z0, x1, w, z0 + .3), (x0, 0, z1 - .3, x1, w, z1), (x0, 0, z0 + .3, x0 + .3, w, z1 - .3), (x1 - .3, 0, z0 + .3, x1, w, z1 - .3))]; r = .13; C = [(x0 + r, z0 + r), (x1 - r, z0 + r), (x1 - r, z1 - r), (x0 + r, z1 - r)]; [p.tube([(C[i][0], q['rail'], C[i][1]), (C[(i + 1) % 4][0], q['rail'], C[(i + 1) % 4][1])], .025, 3) for i in range(4)]
    for id_, x, z, turn, kind, par in Y['OUT_TABLES']:
        k = Y['KINDS'][kind]; c, s = math.cos(turn), math.sin(turn)
        with p.at(x, 0, z, ry=turn): b(-k['hx'], Y['TABLE_H'] - .06, -k['hz'], k['hx'], Y['TABLE_H'], k['hz'])
        for a, e, _ in k['seats']:
            e *= 1.06; f = -1 if e > 0 else 1
            with p.at(x + a * c + e * s, 0, z - a * s + e * c, ry=turn): b(-.25, .40, -.23, .25, .45, .23); b(-.25, .45, -.27 * f - .02, .25, .88, -.27 * f + .02); [p.tube([(u, 0, v), (u, .6, v)], .03, 3) for u in (-.24, .24) for v in (-.22, .22)]
        if par:
            s, h = 1.6, 2.95; P = [(x - s, h - .7, z - s), (x + s, h - .7, z - s), (x + s, h - .7, z + s), (x - s, h - .7, z + s)]
            for i in range(4):
                for n in (1, -1): p.put([P[i], P[(i + 1) % 4], (x, h - .05, z)], [[0, n, 0]] * 3, uv('plain', [0, 1, .5], [1, 1, 0]), [[0, 1, 2]])
            p.tube([(x, 0, z), (x, h - .1, z)], .035, 4)
    for k, x, z, h in Y['TREES']: [p.lathe([[0, h * j], [w * h, h * j * .5], [w * h * .8, h * .06]], 6, at=(x + u * h, 0, z + v * h)) for u, v, j, w in {'conifer': ((0, 0, 1, .16), (.22, .1, .74, .15), (-.22, .08, .78, .15), (.05, -.2, .7, .15), (0, .24, .6, .14)), 'column': ((0, 0, 1, .16),), 'poplar': ((0, 0, 1, .14),)}[k]] if k in ('conifer', 'column', 'poplar') else (p.tube([(x, 0, z), (x, h * .5, z)], .012 * h + .06, 4), [p.ball((x + u * h, h * v, z), (h * .3, h * .22, h * .32), 6, 4) for u, v in ((-.14, .55), (.14, .62))]) if k != 'palm' else (p.tube([(x, 0, z), (x, h * .55, z)], .1, 4), p.ball((x, h * .6, z), (h * .38, h * .12, h * .38), 6, 3))
    for x, z, k in Y['LAMPS']: b(x - .05, 0, z - .05, x + .05, 1.24, z + .05, skip='y')
    for x, z, q in Y['BUSHES']: p.ball((x, q * .8, z), (q * .95, q * .8, q * .95), 6, 4)
    for x, z, k, s in Y['POTS']: p.ball((x, .5 * s, z), (.32 * s, .5 * s, .32 * s), 5, 4)
    x, z, _ = Y['PLAY']['trampoline']['at']; q = Y['PLAY']['trampoline']; p.lathe([[0, q['y']], [q['r'] + .3, q['y']], [q['r'] + .3, q['y'] - .06]], 12, at=(x, 0, z)); x, z, yaw = Y['PLAY']['swing']['at']; top, w = Y['PLAY']['swing']['top'], Y['PLAY']['swing']['half'] + .75
    with p.at(x, 0, z, ry=yaw): p.tube([(-w, top, 0), (w, top, 0)], .065, 4); [p.tube([(s * (w + .12), 0, e), (s * (w - .02), top, 0)], .055, 4) for s in (-1, 1) for e in (-1, 1)]
    x, z, yaw = Y['PLAY']['pingpong']['at']
    with p.at(x, 0, z, ry=yaw): b(-1.36, .70, -.75, 1.36, .76, .75)
    x, z, yaw = Y['PLAY']['slide']['at']; h = Y['PLAY']['slide']['h']
    with p.at(x, 0, z, ry=yaw), p.at(0, 0, .62): b(-.27, h - .1, -1.1, .27, h, -.6); p.quad((-.27, h, -.6), (.27, h, -.6), (.27, .4, 1.9), (-.27, .4, 1.9), 'plain', both=True); [p.tube([(s * .27, 0, e), (s * .27, h + .5, -.8)], .035, 4) for s in (-1, 1) for e in (-1.5, -.6)]
    x, z, yaw = Y['PLAY']['basket']['at']
    with p.at(x, 0, z, ry=yaw): b(-.05, 0, -.05, .05, 2.8, .05, skip='y'); b(-.5, 2.6, .1, .5, 3.3, .14)
    return p
def far():
    """the garden from the next isle: hedges, roofs, parasols, pond, trees"""
    p = Part('far'); G = Y['GROUND']; V = Y['PAVILION']; x0, z0, x1, z1 = G['terrace']; p.floor(x0, z0, x1, z1, 0., 'tile', '#e2e2de', 19)
    for a, b, c, d, h, leaf in Y['HEDGES']:
        if leaf == 'green': hedge(p, None, a, b, c, d, h, 8)
    for k, c in (('bar', '#8d6a4e'), ('lounge', '#6b4535')): a, b, c0, d, h = V[k]; p.box(((a + c0) / 2 + .5, h / 2 - .1, (b + d) / 2), (c0 - a - 1, h - .2, d - b), 'plank', c, skip='y'); p.box(((a + c0) / 2 - .1, h, (b + d) / 2), (c0 - a + .6, .14, d - b + .2), 'plain', '#5c6066')
    a, b, c, d = Y['POND']['box']; p.box(((a + c) / 2, .25, (b + d) / 2), (c - a, .5, d - b), 'wall', '#c3cbc4', skip='yY'); p.quad((a, .5, b), (c, .5, b), (c, .5, d), (a, .5, d), 'plain', col='#3b6b66')
    for id_, x, z, turn, kind, par in Y['OUT_TABLES']:
        p.box((x, .4, z), (1.3, .7, 1.7), 'plain', '#85898c', skip='y')
        if par: s, t = 1.62, 2.95; V4 = [(x - s, t - .62, z - s), (x + s, t - .62, z - s), (x + s, t - .62, z + s), (x - s, t - .62, z + s)]; [p.put([V4[i], V4[(i + 1) % 4], (x, t, z)], [unit(np.array([(V4[i][0] + V4[(i + 1) % 4][0]) / 2 - x, 2.4, (V4[i][2] + V4[(i + 1) % 4][2]) / 2 - z]))] * 3, uv('plain', [0, 1, .5], [1, 1, 0]), [[0, 1, 2]], '#4a4b51') for i in range(4)]; p.box((x, t - .75, z), (3.24, .26, 3.24), 'plain', '#33343a', skip='Y')
    x, z, _ = Y['PLAY']['trampoline']['at']; p.lathe([[0, .64], [1.66, .64], [2.0, .62], [2.0, .5]], 12, 'plain', at=(x, 0, z), cols=['#2f3036', '#2f3036', '#2f6fd0', '#2f6fd0'])
    for k, x, z, h in Y['TREES']: tree(p, p, k, x, z, h, True)
    return p
if __name__ == '__main__':
    P = build(); fr, ko = far(), koi(); f = shader(P[:2]); out = []; ca = cast(); ca.l = [(V, np.tile([0, 1., 0], (len(V), 1)), U * 0 + .5, C * 0 + 1, F) for V, N, U, C, F in ca.l]; ca = ca.done()
    for p in P: out.append(p.done(f if p.name in ('east', 'west') else None))
    q = out[0]; n = len(q['V']); solid = len(q['F']) * 3; print('cast', len(ca['F']), 'triangles'); [q.__setitem__(k, np.concatenate([q[k], ca[k] + (n if k == 'F' else 0)])) for k in 'VNUCF']; out += [fr.done(shader([fr], rays=16, reach=2.5)), ko.done()]
    for q in out: # numbers without needless tails: the pack gets a third smaller
        k = 4 if q['name'] not in ('koi', 'mat', 'seat') else 1; q['V'] = np.round(q['V'] / SCALE * 8192 / k) * k / 8192 * SCALE; q['N'] = np.round(unit(q['N']) * 12) / 12; q['C'] = np.round(q['C'] * 40) / 40; q['U'] = np.round(q['U'] * 8192) / 8192
        u, i = np.unique(q['F'].ravel(), return_index=True); o = u[np.argsort(i)]; back = np.empty(len(q['V']), int); back[o] = np.arange(len(o)); q['F'] = back[q['F']]; [q.__setitem__(n, q[n][o]) for n in 'VNUC']
        q['V'] = q['V'] / SCALE; print(q['name'], len(q['F']), 'triangles', len(q['V']), 'points', 'below', round(q['V'].min() * SCALE, 1))
    pack(out, {'scale': SCALE, 'turns': 4, 'solid': solid}, f'{WEB}/assets/resto_garden.pack')
