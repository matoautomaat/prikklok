"""CLOUD GARDEN - the tools garden.py builds with: boxes with worn edges, turned and swept shapes, tiled roofs, painted light in the creases.
Metres, y up, the picture's V goes down. Every shape hands over its own points, so a light edge stays crisp."""
import math, contextlib, numpy as np
import bpy  # brings mathutils along
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon
from garden_tex import REG, W, H
KIND = dict(stone='stone', mossy='stone', plaster='stone', frieze='stone', petals='stone', fret='stone', medal='stone', ginkgo='stone', panel='stone',
            wood='wood', plank='wood', lacquer='wood', lacgold='wood', beam='wood', bamboo='wood', rope='wood', pane='glow', tile='roof', pan='roof', rows='roof', cap='roof', jade='roof', jar='roof',
            bronze='metal', engr='metal', gold='metal', coin='gold', face='metal', dough='gold', paper='glow', teal='inlay', banner='cloth', skin='cloth', lily='leaf')
UNITS = dict(frieze=4, petals=16, fret=16, engr=10, lacgold=8, beam=8, paper=1, jar=1, bamboo=8)   # how many figures one round of the picture has
BASE, EDGE = .87, 1.0                      # flat faces a bit darker, so the worn edges light up
V3 = lambda *a: np.array(a, float)
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def uv(tile, a, b):
    """a, b: 0..1 inside the picture of this tile (a may go on for ever in a row)"""
    x, y, w, h = REG[tile][:4]; e = 2.5; full = w == W
    return np.stack([(x + np.asarray(a, float) * w) / W if full else (x + e + np.clip(a, 0, 1) * (w - 2 * e)) / W, (y + e + np.clip(b, 0, 1) * (h - 2 * e)) / H], -1)
def rot(ax, a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4)
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def move(x, y, z): m = np.eye(4); m[:3, 3] = x, y, z; return m

class Piece:
    def __init__(s, name, lo=False, ground=None, remap=None, reach=.9, dark=1.0):
        s.name, s.lo, s.M, s.f, s.ground, s.remap, s.reach, s.dark = name, lo, np.eye(4), [], ground, remap or {}, reach, dark; s.r = np.random.default_rng(sum(map(ord, name)) * 7)
    @contextlib.contextmanager
    def at(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1.0):
        o = s.M; m = move(x, y, z)
        if ry: m = m @ rot('y', ry)
        if rx: m = m @ rot('x', rx)
        if rz: m = m @ rot('z', rz)
        if np.ndim(k) or k != 1: m = m @ np.diag([*(k if np.ndim(k) else (k, k, k)), 1])
        s.M = o @ m; yield; s.M = o
    def put(s, tile, P, N, U, C, T, mat=None):
        P, N, U, T = np.asarray(P, float), unit(np.asarray(N, float)), np.asarray(U, float), np.asarray(T, int).reshape(-1, 3)
        if not len(T): return
        if REG[tile][2] == W: U = U - [math.floor(U[:, 0].min()), 0]                       # small numbers pack better; the rows repeat
        C = np.asarray(C, float); C = np.ones((len(P), 3)) * (C if C.ndim != 1 or len(C) == 3 else C[:, None]); g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-9; T, g = T[ok], g[ok]
        f = (g * N[T].sum(1)).sum(1) < 0; T[f] = T[f][:, ::-1]; m = s.M[:3, :3]; k = mat or KIND[tile]; k = s.remap.get(k, k)
        if np.linalg.det(m) < 0: T = T[:, ::-1]
        s.f.append((k, P @ m.T + s.M[:3, 3], unit(N @ np.linalg.inv(m)), U, C, T))
    # ------------------------------------------------------------ a box; edges are bevelled, wear eats them
    def box(p, c, s, tile='stone', b=.03, n=(1, 1, 1), wear=0., tint=1., grain=None, top=False, faces='xXyYzZ', side=None, scale=1., edge=1., fit=None, off=None, taper=None):
        """c middle, s full size; n = pieces along each axis; grain = axis the picture runs along; top: the picture hangs from the top edge (moss, bands); side: other tile for the four sides;
        fit = figures per side: the picture's height covers the whole side; taper = (x, z) factor of the bottom"""
        c, h, r = V3(*c), V3(*s) / 2, p.r; n = [n] * 3 if np.isscalar(n) else list(n)
        if p.lo: n, wear = [1, 1, 1], 0
        b = min(b, .45 * min(s)); L = [np.concatenate([[-(h[k] - b)], np.linspace(-(h[k] - b), h[k] - b, n[k] + 1)[1:-1], [h[k] - b]]) for k in range(3)] if b > 0 else [np.linspace(-h[k], h[k], n[k] + 1) for k in range(3)]
        g = grain if grain is not None else int(np.argmax(h)); J = {}
        def ins(k, sa, sb, i):
            key = (k, sa, sb, i)
            if key not in J: J[key] = 1 + (wear * (abs(r.normal(0, 1)) + (r.random() < .18) * r.uniform(1.5, 4)) if wear else 0)
            return J[key]
        def tap(P):
            if taper is not None: t = (P[..., 1] + h[1]) / (2 * h[1]); P = P.copy(); P[..., 0] *= taper[0] + (1 - taper[0]) * t; P[..., 2] *= taper[1] + (1 - taper[1]) * t
            return P
        jit = r.uniform(0, 1, (6, 2)); rows = {}
        def mapper(k, q, tl):
            a, d = [i for i in range(3) if i != k]
            if k != 1 and top: a, d = (2 if k == 0 else 0), 1                          # hangs from the top
            elif g == d: a, d = d, a
            elif k != 1 and g == 1: a, d = 1, (2 if k == 0 else 0)
            elif k != 1: a, d = (2 if k == 0 else 0), 1
            _, _, _, _, Lu, Lv = REG[tl]; sc = min(1 / scale, .97 * Lv / max(2 * h[d], 1e-6)) if Lu > 1.01 else 1; o = jit[q] if off is None else off
            def f(P):
                x, y = P[..., a] + h[a], h[d] - P[..., d]
                if fit and k != 1: return uv(tl, x / (2 * h[a]) * (fit if np.isscalar(fit) else fit[0 if k == 2 else 1]) / UNITS.get(tl, 1), y / (2 * h[d]))
                if REG[tl][2] != W: return uv(tl, x / (2 * h[a]), y / (2 * h[d]))
                return uv(tl, o[0] * 8 + x * sc / Lu, (0 if top and k != 1 else o[1] * (1 - 2 * h[d] * sc / Lv)) + y * sc / Lv)
            return f
        for k in range(3):
            a, d = [i for i in range(3) if i != k]
            for s_ in (-1, 1):
                q = k * 2 + (s_ > 0); na, nd = len(L[a]), len(L[d]); P = np.zeros((na, nd, 3)); P[..., k] = s_ * h[k]; P[..., a] = L[a][:, None]; P[..., d] = L[d][None]
                if b > 0 and wear:
                    for i in range(na):
                        for j, sd in ((0, -1), (nd - 1, 1)): P[i, j, d] = sd * (h[d] - b * ins(a, *((s_, sd) if k < d else (sd, s_)), i))
                    for j in range(nd):
                        for i, sa in ((0, -1), (na - 1, 1)): P[i, j, a] = sa * (h[a] - b * ins(d, *((s_, sa) if k < a else (sa, s_)), j))
                rows[(k, s_)] = P
                if 'xXyYzZ'[q] not in faces: continue
                tl = side if side and k != 1 else tile; N = np.zeros_like(P); N[..., k] = s_
                if taper is not None and k != 1: N[..., 1] = -(1 - taper[0 if k == 0 else 1]) * h[k] / (2 * h[1])
                I = np.arange(na * nd).reshape(na, nd); T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)])
                p.put(tl, (tap(P) + c).reshape(-1, 3), N.reshape(-1, 3), mapper(k, q, tl)(P).reshape(-1, 2), BASE * np.asarray(tint, float) * np.ones((na * nd, 3)), T)
        if b <= 0 or p.lo: return
        et = BASE * np.asarray(tint, float) + (EDGE - BASE) * np.asarray(tint, float) * edge
        for a in range(3):                                                       # the twelve bevels
            k, d = [i for i in range(3) if i != a]
            for s1 in (-1, 1):
                for s2 in (-1, 1):
                    n1, n2 = 'xXyYzZ'[k * 2 + (s1 > 0)], 'xXyYzZ'[d * 2 + (s2 > 0)]
                    if n1 not in faces and n2 not in faces: continue
                    A, B = rows[(k, s1)], rows[(d, s2)]; ja, jb = (-1 if s2 > 0 else 0), (-1 if s1 > 0 else 0)
                    ra = A[:, ja] if a < d else A[ja, :]; rb = B[:, jb] if a < k else B[jb, :]; m = len(ra); tl = side if side and k != 1 else tile; f = mapper(k, k * 2 + (s1 > 0), tl); P = np.concatenate([ra, rb]); N = np.zeros((2 * m, 3)); N[:m, k] = s1; N[m:, d] = s2; i = np.arange(m - 1)
                    p.put(tl, tap(P) + c, N, f(P), et * np.ones((2 * m, 3)), np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)]))
        for q in range(8):
            s_ = [1 if q >> i & 1 else -1 for i in range(3)]; e = [-1 if v > 0 else 0 for v in s_]; P = np.stack([rows[(0, s_[0])][e[1], e[2]], rows[(1, s_[1])][e[0], e[2]], rows[(2, s_[2])][e[0], e[1]]])
            if any('xXyYzZ'[i * 2 + (s_[i] > 0)] in faces for i in range(3)): p.put(tile, tap(P) + c, np.diag(s_).astype(float), mapper(1, 3, tile)(P), et * np.ones((3, 3)), [[0, 1, 2]])
    # ------------------------------------------------------------ turned on the wheel
    def lathe(p, prof, seg=16, tile='stone', a0=0., a1=2 * math.pi, b=.025, soft=38, tint=1., ph=0., edge=1., squash=(1, 1), u0=None):
        """prof: points (r, y[, tile[, dict]]) from the top down (or outside round); a tile at a point is for the stretch that ends there.
        dict: n = figures round (the picture's height covers the stretch), flat = metres of the picture's width (seen from above), tint, uvv = (v0, v1)"""
        pt = [(q[0], q[1], q[2] if len(q) > 2 and q[2] else tile, q[3] if len(q) > 3 else {}) for q in prof]; seg = max(5, int(seg * .55)) if p.lo else seg; S = []
        X = [V3(q[0], q[1]) for q in pt]; n = len(pt); D = [unit(X[i + 1] - X[i]) if np.linalg.norm(X[i + 1] - X[i]) > 1e-9 else V3(1, 0) for i in range(n - 1)]; out = lambda d: V3(-d[1], d[0])
        st, en = [x.copy() for x in X[:-1]], [x.copy() for x in X[1:]]; bev = {}
        for i in range(1, n - 1):
            cr = D[i - 1][0] * D[i][1] - D[i - 1][1] * D[i][0]; ang = math.degrees(math.acos(np.clip(D[i - 1] @ D[i], -1, 1)))
            if ang > soft and cr < 0 and b > 0 and not p.lo: q = min(b, .4 * np.linalg.norm(X[i] - X[i - 1]), .4 * np.linalg.norm(X[i + 1] - X[i])); en[i - 1] = X[i] - D[i - 1] * q; st[i] = X[i] + D[i] * q; bev[i] = 1
            elif ang > soft: bev[i] = 0
        for i in range(n - 1):
            na = out(D[i]); q = pt[i + 1]; n0 = na if i == 0 or i in bev else unit(out(D[i - 1]) + na); n1 = na if i == n - 2 or i + 1 in bev else unit(out(D[i + 1]) + na); S.append((st[i], en[i], n0, n1, q[2], q[3], BASE))
            if bev.get(i + 1): S.append((en[i], st[i + 1], na, out(D[i + 1]), q[2] if REG[q[2]][2] == W and not q[3].get('n') else tile, {}, BASE + (EDGE - BASE) * edge))
        A = np.linspace(a0, a1, seg + 1) + ph + (math.pi if a1 - a0 > 6.28 else 0); ca, sa = np.sin(A), np.cos(A); run = 0; o = p.r.uniform(0, 1) if u0 is None else u0
        for x0, x1, n0, n1, tl, o_, col in S:
            ln = np.linalg.norm(x1 - x0)
            if ln < 1e-6: continue
            P = np.concatenate([np.stack([ca * x[0] * squash[0], np.full(seg + 1, x[1]), sa * x[0] * squash[1]], 1) for x in (x0, x1)]); N = np.concatenate([np.stack([ca * m[0] / squash[0], np.full(seg + 1, m[1]), sa * m[0] / squash[1]], 1) for m in (n0, n1)]); fr = (A - A[0]) / (2 * math.pi)
            Lu, Lv = REG[tl][4:6]
            if o_.get('flat'): f = o_['flat']; Q = P[:, [0, 2]] / f + .5; U = uv(tl, Q[:, 0], Q[:, 1] * (1 if REG[tl][2] != W else 1)) if REG[tl][2] != W else uv(tl, o + P[:, 0] / Lu, .5 + P[:, 2] / Lv * min(1, Lv * .97 / f))
            else:
                v0, v1 = o_.get('uvv', (0, 1)); rr = max(x0[0], x1[0])
                if o_.get('n'): U = np.concatenate([uv(tl, fr * o_['n'] / UNITS.get(tl, 1), np.full(seg + 1, v)) for v in (v0, v1)])
                elif REG[tl][2] != W: U = np.concatenate([uv(tl, fr, np.full(seg + 1, v)) for v in (v0, v1)])
                else: sc = min(1, .95 * Lv / ln); w = 2 * math.pi * rr * sc / Lu; a = o_.get('v', (run * .37) % 1 * (1 - ln * sc / Lv)); U = np.concatenate([uv(tl, o + fr * w, np.full(seg + 1, v)) for v in (a, a + ln * sc / Lv)])
            i = np.arange(seg); m = seg + 1; T = np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)]); run += ln + .21
            p.put(tl, P, N, U, col * np.asarray(tint, float) * np.asarray(o_.get('tint', 1.), float) * np.ones((2 * m, 3)), T)
    # ------------------------------------------------------------ a flat outline with thickness: (x, z) points, top at y1
    def prism(p, poly, y1, y0, tile='stone', side=None, b=.02, bottom=False, tint=1., flat=None, soft=30, edge=1., sides=True, sideopt=None, grain=0):
        Q = np.asarray(poly, float); m = len(Q)
        if (np.cross(np.c_[Q, np.zeros(m)], np.c_[np.roll(Q, -1, 0), np.zeros(m)])[:, 2].sum()) < 0: Q = Q[::-1]
        e = unit(np.roll(Q, -1, 0) - Q); nr = np.stack([e[:, 1], -e[:, 0]], 1); pr = np.roll(nr, 1, 0); d = unit(pr + nr); k = np.clip(1 / np.maximum((d * nr).sum(1), .35), 1, 2.2)[:, None]; side = side or tile
        def cap(pts, y, up):
            tri = tessellate_polygon([[Vector((a, c, 0)) for a, c in pts]]); P = np.c_[pts[:, 0], np.full(m, y), pts[:, 1]]
            if flat: U = uv(tile, (pts[:, 0] - flat[0]) / flat[2] + .5, (pts[:, 1] - flat[1]) / flat[2] + .5)
            else:
                lo_, hi = pts.min(0), pts.max(0); sz = hi - lo_; a, c = (0, 1) if grain == 0 else (1, 0); Lu, Lv = REG[tile][4:6]; sc = min(1, .96 * Lv / max(sz[c], 1e-6)); o = p.r.uniform(0, 1, 2); U = uv(tile, o[0] + (pts[:, a] - lo_[a]) * sc / Lu, o[1] * (1 - sz[c] * sc / Lv) + (pts[:, c] - lo_[c]) * sc / Lv)
            p.put(tile, P, np.tile([0, up, 0], (m, 1)), U, BASE * np.asarray(tint, float) * np.ones((m, 3)), np.array(tri).reshape(-1, 3))
        b = 0 if p.lo else b; I = Q - d * k * b; cap(I, y1, 1)
        if bottom: cap(I if b else Q, y0, -1)
        ln = np.linalg.norm(np.roll(Q, -1, 0) - Q, axis=1); s = np.r_[0, np.cumsum(ln)]; Lu, Lv = REG[side][4:6]; tt = p.r.uniform(0, 1, 2); lay = [(I, y1, 1, Q, y1 - b, 0, 1)] if b else []
        if sides: lay.append((Q, y1 - b, 0, Q, y0 + (b if bottom else 0), 0, 0))
        if bottom and b: lay.append((Q, y0 + b, 0, I, y0, -1, 1))
        for A, ya, na, B, yb, nb, ed in lay:
            h = abs(ya - yb); sc = min(1, .95 * Lv / max(h, 1e-6)); Ps, Ns, Us, Ts = [], [], [], []
            for i in range(m):
                j = (i + 1) % m; f = nr[i]; c0 = f if (pr[i] @ f) < math.cos(math.radians(soft)) else d[i]; c1 = f if (nr[j] @ f) < math.cos(math.radians(soft)) else d[j]; o = len(Ps)
                for pt, y, nn, u, v in ((A[i], ya, (c0, na), s[i], 0), (A[j], ya, (c1, na), s[i + 1], 0), (B[j], yb, (c1, nb), s[i + 1], 1), (B[i], yb, (c0, nb), s[i], 1)):
                    Ps.append((pt[0], y, pt[1])); q, up = nn; Ns.append((q[0] * (1 - abs(up) * .999), up, q[1] * (1 - abs(up) * .999)))
                    Us.append(uv(side, tt[0] + u * sc / Lu, tt[1] * .3 + v * h * sc / Lv) if not (sideopt and not ed) else uv(side, u / s[-1] * sideopt / UNITS.get(side, 1), v))
                Ts += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
            t = BASE + (EDGE - BASE) * edge if ed else BASE; p.put(side, Ps, Ns, np.array(Us), t * np.asarray(tint, float) * np.ones((len(Ps), 3)), Ts)
    # ------------------------------------------------------------ an outline pulled along a line
    def sweep(p, path, prof, tile='wood', up=(0, 1, 0), closed=False, scale=None, cap=True, tint=1., soft=40, fit=None, v=(0, 1), shut=True, u0=None, lit=None, us=1.):
        """prof: (side, up) points round; scale: one number (or pair) per point of the path; lit: extra light per point of prof; fit: figures along the whole line; u of the picture runs along the line"""
        X = np.asarray(path, float); m = len(X); K = np.asarray(prof, float); k = len(K); t = np.gradient(X, axis=0)
        if closed: t = np.roll(X, -1, 0) - np.roll(X, 1, 0)
        t = unit(t); u = np.asarray(up, float); u = np.tile(u, (m, 1)) if u.ndim == 1 else u; sd = unit(np.cross(t, u)); u = np.cross(sd, t); sc = np.ones((m, 2)) if scale is None else np.asarray(scale, float).reshape(m, -1) * np.ones((1, 2))
        if (np.cross(np.c_[K, np.zeros(k)], np.c_[np.roll(K, -1, 0), np.zeros(k)])[:, 2].sum()) < 0: K = K[::-1]; lit = lit[::-1] if lit is not None else None
        e = unit(np.roll(K, -1, 0) - K); nr = np.stack([e[:, 1], -e[:, 0]], 1); per = np.r_[0, np.cumsum(np.linalg.norm(np.roll(K, -1, 0) - K, axis=1))]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; tot = ln[-1] + (np.linalg.norm(X[0] - X[-1]) if closed else 0)
        if closed: X, sd, u, sc, ln, m = np.r_[X, X[:1]], np.r_[sd, sd[:1]], np.r_[u, u[:1]], np.r_[sc, sc[:1]], np.r_[ln, tot], m + 1
        Lu, Lv = REG[tile][4:6]; o = p.r.uniform(0, 1, 2) if u0 is None else (u0, 0); vs = min(1, .95 * Lv / per[-1]); cs = math.cos(math.radians(soft)); L = np.ones(k) if lit is None else np.asarray(lit, float)
        for j in range(k if shut else k - 1):
            a, b = j, (j + 1) % k; n0 = nr[j] if nr[j - 1] @ nr[j] < cs or (not shut and j == 0) else unit(nr[j - 1] + nr[j]); n1 = nr[j] if nr[b] @ nr[j] < cs or (not shut and j == k - 2) else unit(nr[b] + nr[j]); P, N, U = [], [], []
            for q, nn, vv in ((a, n0, per[j]), (b, n1, per[j + 1])):
                P.append(X + sd * (K[q, 0] * sc[:, :1]) + u * (K[q, 1] * sc[:, 1:])); N.append(sd * nn[0] + u * nn[1])
                U.append(uv(tile, ln / tot * fit / UNITS.get(tile, 1), np.full(m, v[0] + (v[1] - v[0]) * vv / per[-1 if shut else -2])) if fit else uv(tile, o[0] + ln * us / Lu, np.full(m, (o[1] * (1 - per[-1] * vs / Lv) + vv * vs / Lv) if v == (0, 1) else v[0] + (v[1] - v[0]) * vv / per[-1 if shut else -2])))
            i = np.arange(m - 1); C = np.r_[np.full(m, L[a]), np.full(m, L[b])][:, None] * BASE * np.asarray(tint, float) * np.ones((2 * m, 3)); p.put(tile, np.concatenate(P), np.concatenate(N), np.concatenate(U), np.minimum(C, 1), np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)]))
        if cap and not closed and shut:
            tri = np.array(tessellate_polygon([[Vector((a, b, 0)) for a, b in K]])).reshape(-1, 3)
            for i, sg in ((0, -1), (m - 1, 1)):
                if min(sc[i]) < .02: continue
                P = X[i] + sd[i] * (K[:, :1] * sc[i, 0]) + u[i] * (K[:, 1:] * sc[i, 1]); q = K - K.min(0); ss = min(1, .9 * Lv / max(q[:, 1].max(), 1e-6)); p.put(tile, P, np.tile(t[min(i, len(t) - 1)] * sg, (k, 1)), uv(tile, o[0] + q[:, 0] * ss / Lu, q[:, 1] * ss / Lv), BASE * np.asarray(tint, float) * np.ones((k, 3)), tri)
    def tube(p, path, r, tile='wood', seg=8, **k): seg = max(4, seg // 2) if p.lo else seg; p.sweep(path, [(r * math.cos(a), r * math.sin(a)) for a in np.arange(seg) * 2 * math.pi / seg], tile, soft=80, **k)
    # ------------------------------------------------------------ any surface f(u, v) -> point, u, v 0..1
    def skin(p, f, nu, nv, tile, U, tint=1., both=False, mat=None, flip=False):
        a, b = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); g = lambda x, y: np.stack(f(np.clip(x, 0, 1), np.clip(y, 0, 1)), -1); e = 1e-3; P = g(a, b); N = np.cross(g(a + e, b) - g(a - e, b), g(a, b + e) - g(a, b - e)); N = unit(N) * (-1 if flip else 1); I = np.arange(a.size).reshape(a.shape)
        T = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); ua, ub = U(a, b); c = tint(a, b) if callable(tint) else tint; C = (np.asarray(c, float)[..., None] if np.ndim(c) == 2 else np.asarray(c, float)) * np.ones(a.shape + (3,)) * BASE
        for s in ((1, -1) if both else (1,)): p.put(tile, P.reshape(-1, 3), N.reshape(-1, 3) * s, uv(tile, ua, ub).reshape(-1, 2), np.minimum(C, 1).reshape(-1, 3), T, mat)
    # ------------------------------------------------------------ rows of roof tiles on a surface S(x, t): x along the eave, t 0 (top) .. 1 (eave)
    def tiles(p, S, cols, w, t0=lambda x: 0., nt=4, hb=.07, cap=True, drip=True, len_=None, flip=False, unit_=.30, tint=1.):
        """cols: where the rows lie; w = distance between them"""
        Sx = lambda x, t: np.asarray(S(x, t), float)
        def frame(x, t): d = Sx(x + .01, t) - Sx(x - .01, t); g = Sx(x, min(1, t + .01)) - Sx(x, max(0, t - .01)); d = unit(d); n = unit(np.cross(g, d)); return d, n if n[1] > 0 else -n, unit(g)
        if p.lo:
            k = len(cols); cut = [0, 2, 4, *range(8, k - 5, 4), k - 4, k - 2, k] if k > 11 else [*range(0, k, 4), k]   # short strips where the corners sweep up
            for i, j_ in zip(cut[:-1], cut[1:]):
                q = cols[i:j_]; xa, xb = q[0] - w / 2, q[-1] + w / 2; m = max(1, nt // 2); P, N, U = [], [], []; ta, tb = t0(xa), t0(xb); le = np.linalg.norm(Sx((xa + xb) / 2, 1) - Sx((xa + xb) / 2, min(ta, tb)))
                for x, v, s0 in ((xa, 0, ta), (xb, len(q) / 4, tb)):
                    for t in np.linspace(s0, 1, m + 1): P.append(Sx(x, t)); N.append(frame(x, t)[1]); U.append(uv('rows', t * le / 4.8, v))
                I = np.arange(m); p.put('rows', P, N, np.array(U), tint * .97, np.concatenate([np.stack([I, I + 1, I + m + 1], 1), np.stack([I + 1, I + m + 2, I + m + 1], 1)]))
            return
        for x in cols:
            t = np.linspace(min(t0(x), .98), 1, nt + 1); P = [Sx(x, a) for a in t]; F = [frame(x, a) for a in t]; ln = np.r_[0, np.cumsum([np.linalg.norm(P[i + 1] - P[i]) for i in range(nt)])]; ln = ln - ln[-1]; j = p.r.uniform(.9, 1.06) * tint
            pr = [(-.30, 0, -.9, .45), (-.17, hb, -.42, .9), (.17, hb, .42, .9), (.30, 0, .9, .45)]; Ps, Ns, Us, C, Ts = [], [], [], [], []
            for k, (a, h, nx, ny) in enumerate(pr):
                for i in range(nt + 1): d, n, g = F[i]; Ps.append(P[i] + d * a * w + n * h); Ns.append(d * nx + n * ny); Us.append(uv('tile', ln[i] / unit_ / 16, k / 3)); C.append(BASE * j * (1.12 if 0 < k < 3 else .9))
            m = nt + 1
            for k in range(3):
                for i in range(nt): o = k * m + i; Ts += [[o, o + 1, o + m], [o + 1, o + m + 1, o + m]]
            p.put('tile', Ps, Ns, np.array(Us), np.minimum(np.array(C), 1)[:, None], Ts)
            Q = [(Sx(x + w * .30, a), Sx(x + w * .70, a)) for a in np.linspace(min(max(t0(x + w * .3), t0(x + w * .7)), .98), 1, nt + 1)]
            p.put('pan', [q[0] - F[i][1] * .012 for i, q in enumerate(Q)] + [q[1] - F[i][1] * .012 for i, q in enumerate(Q)], [f[1] for f in F] * 2, np.concatenate([uv('pan', ln / unit_ / 16, np.full(m, v)) for v in (0, 1)]), BASE * .9 * j, [[i, i + 1, i + m] for i in range(nt)] + [[i + 1, i + m + 1, i + m] for i in range(nt)])
            d, n, g = F[-1]; c = P[-1] + n * hb * .35 + g * .012; r = w * .31
            if cap:                                                               # the round face at the end of the row
                an = np.linspace(0, 2 * math.pi, 8)[:-1]; R = [c + d * r * math.cos(q) + n * r * math.sin(q) for q in an]; p.put('cap', R, [g] * 7, uv('cap', .5 + .49 * np.cos(an), .5 - .49 * np.sin(an)), 1., [[0, i, i + 1] for i in range(1, 6)])
            if drip:
                a, b = Sx(x + w * .30, 1), Sx(x + w * .70, 1); e = Sx(x + w * .5, 1) - V3(0, .12, 0) * (w / .27) + g * .01; p.put('cap', [a + g * .005, b + g * .005, e], [g] * 3, uv('cap', [.2, .8, .5], [.25, .25, .8]), .95, [[0, 1, 2]])

    # ------------------------------------------------------------ painted shade where things meet
    def bake(s, rays=40):
        by = {}
        for k, P, N, U, C, T in s.f: by.setdefault(k, []).append((P, N, U, C, T))
        out = {}
        for k, l in by.items():
            o = np.cumsum([0] + [len(q[0]) for q in l]); out[k] = [np.concatenate([q[i] for q in l]) for i in range(4)] + [np.concatenate([q[4] + o[i] for i, q in enumerate(l)])]
        A = np.concatenate([v[0] for v in out.values()]); o = np.cumsum([0] + [len(v[0]) for v in out.values()]); T = np.concatenate([v[4] + o[i] for i, v in enumerate(out.values())]); V, F = A.tolist(), T.tolist()
        if s.ground is not None: q = len(V); g = s.ground; V += [(-30, g, -30), (30, g, -30), (30, g, 30), (-30, g, 30)]; F += [(q, q + 1, q + 2), (q, q + 2, q + 3)]
        tree = BVHTree.FromPolygons(V, F, all_triangles=True); r = np.random.default_rng(3); i = np.arange(rays) + .5; ph = i * 2.399963; ct = np.sqrt(1 - i / rays); st = np.sqrt(1 - ct * ct); L = np.stack([st * np.cos(ph), st * np.sin(ph), ct], 1); R_ = s.reach; cast = tree.ray_cast
        for k, v in out.items():
            if k in ('glow', 'inlay'): continue
            P, N, C = v[0], v[1], v[3]; key, inv = np.unique(np.round(np.c_[P * 200, N * 6]).astype(int), axis=0, return_index=True, return_inverse=True)[1:]; inv = inv.reshape(-1); ao = np.zeros(len(key))
            mid = np.zeros((len(key), 3)); cnt = np.zeros(len(key)); tm = P[v[4]].mean(1)                       # look from a little inside the face: a corner sees only its own crack
            for q in range(3): np.add.at(mid, inv[v[4][:, q]], tm); np.add.at(cnt, inv[v[4][:, q]], 1)
            go = mid / np.maximum(cnt, 1)[:, None] - P[key]; go -= N[key] * (go * N[key]).sum(1, keepdims=True); go *= np.minimum(.35, (.45 if s.lo else .11) / np.maximum(np.linalg.norm(go, axis=1), 1e-6))[:, None]
            for q, i in enumerate(key):
                n = N[i]; t = unit(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t); D = L[:, :1] * t + L[:, 1:2] * b + L[:, 2:] * n; O = Vector(P[i] + go[q] + n * .008); a = 0.
                for d in D.tolist():
                    h = cast(O, d, R_)[3]
                    if h is not None: a += (1 - h / R_) ** 1.3
                ao[q] = 1 - a / rays
            a = np.clip(ao[inv], 0, 1); a = np.clip((a - .10) / .74, 0, 1); sh = np.array([.54, .47, .56]) ** s.dark; v[3] = np.clip(C, 0, 1) * (sh + (1 - sh) * a[:, None])
        return out
