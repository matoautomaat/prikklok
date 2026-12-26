"""ECHO ISLES - everything you can put on: seven hats, two things for the face, five for the back, for web/sky/wear.js.

    python wear.py                 writes web/sky/assets/wear.pack (shapes, places) and wear.webp (one painted sheet)
    python wear.py --see out.png   the same, and a quick drawing of all of it on everybody (no browser needed)
Only numpy, Pillow and scipy. Everything is built from round forms here, nothing comes from outside.
Hats are made for a head of the size of HEAD; `fit` measures the skull, hair and back of everybody in PACKS and says where
a hat sits, how wide it is and which hair has to go under it. A new character only needs a line in PACKS and one in EYE.
"""
import gzip, json, math, os, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial import Delaunay, cKDTree
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); A_ = os.path.join(HERE, '../../web/sky/assets/')
import wear_tex as tex
from pack3d import pack
PI, TAU, sin, cos = math.pi, math.tau, np.sin, np.cos
PACKS = {'lan': 'people.pack', 'bo': 'people.pack', 'xin': 'xin.pack', 'asami': 'asami.pack', 'noor': 'noor.pack', 'elias': 'elias.pack', 'masker': 'masker.pack'} # who is not there yet is left out
EYE = {'lan': 1.3455, 'bo': 1.3635, 'xin': 1.3941} # how high the eyes are; unknown: worked out from the head
R0, H0 = .145, .125 # the head hats are made for: half as wide, and how high from the rim to the top of the skull
lin = lambda h: np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)])
A = lambda *v: np.array(v, float)
def stack3(L, ax=0): return np.stack(np.broadcast_arrays(*L), ax)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def rot(ax, a):
    c, s = math.cos(a), math.sin(a); return {'x': A([1, 0, 0], [0, c, -s], [0, s, c]), 'y': A([c, 0, s], [0, 1, 0], [-s, 0, c]), 'z': A([c, -s, 0], [s, c, 0], [0, 0, 1])}[ax]
def spline(P, n):
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1))]; T = np.linspace(0, t[-1], n); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; i = np.clip(np.searchsorted(t, T, 'right') - 1, 0, len(P) - 2); u = ((T - t[i]) / (t[i + 1] - t[i]))[:, None]
    a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)

class Thing:
    """parts, each smooth in itself. C: tint on the sheet; J: 0 the bone it sits on, 1 and 2 loose parts that move (lantern, breath)"""
    def __init__(s): s.p, s.M, s.o, s.bone = [], np.eye(3), np.zeros(3), 0
    def at(s, x=0, y=0, z=0, r=None, k=1.):
        t = Thing(); t.p = s.p; t.M = s.M @ (r if r is not None else np.eye(3)) * k; t.o = s.o + s.M @ A(x, y, z); t.bone = s.bone; return t
    def on(s, b): t = s.at(); t.bone = b; return t
    def put(s, P, F, U, tile, tint='#ffffff', out=None):
        P = np.array(P, float).reshape(-1, 3); F = np.array(F, int); U = np.array(U, float).reshape(-1, 2); C = tint(P) if callable(tint) else np.tile(lin(tint), (len(P), 1)) if isinstance(tint, str) else np.array(tint, float).reshape(-1, 3)
        P = P @ s.M.T + s.o; a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); F = F[a > 1e-10]
        if out is not None: # which way is outside: away from this point
            o = s.M @ np.array(out, float) + s.o; c = P[F].mean(1) - o; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
            if (c * n).sum() < 0: F = F[:, ::-1]
        x, y, w, h = tex.CELL[tile]; e = 2.; U = np.c_[x + e + np.clip(U[:, 0], 0, 1) * (w - 2 * e), y + e + np.clip(U[:, 1], 0, 1) * (h - 2 * e)] / tex.SIZE
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); _, w_ = np.unique(np.round(P * 20000).astype(int), axis=0, return_inverse=True); w_ = w_.ravel(); N = np.zeros((w_.max() + 1, 3)) # one normal per place
        for k in range(3): np.add.at(N, w_[F[:, k]], n)
        s.p.append(dict(V=P, F=F, U=U, C=C, N=unit(N)[w_], B=np.full(len(P), s.bone)))
    def grid(s, P, tile, tint='#ffffff', uv=(0, 0, 1, 1), out=None, flip=False, turn=False):
        P = np.array(P, float); m, n = P.shape[:2]; i = np.arange(m * n).reshape(m, n); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); F = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; F = F[:, ::-1] if flip else F
        v, u = np.mgrid[0:m, 0:n]; v, u = v / max(1, m - 1), u / max(1, n - 1); u, v = (v, u) if turn else (u, v); s.put(P, F, np.stack([uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1])], -1), tile, tint, out)
    def lathe(s, pr, seg, tile, tint='#ffffff', uv=(0, 0, 1, 1), wave=None, sx=1., sz=1., out=None, arc=(0, TAU), flip=False):
        pr = np.array(pr, float); a = np.linspace(arc[0], arc[1], seg + 1); P = np.stack([pr[:, :1] * sin(a) * sx, pr[:, 1:2] * np.ones(seg + 1), pr[:, :1] * cos(a) * sz], -1); P = wave(P, a, pr) if wave else P; s.grid(P, tile, tint, uv, out, flip)
    def ball(s, r, tile, tint='#ffffff', seg=12, rows=8, uv=(0, 0, 1, 1), lo=0., hi=1.):
        r = np.broadcast_to(np.array(r, float), 3); t = np.linspace(lo, hi, rows + 1) * PI; a = np.linspace(0, TAU, seg + 1); P = np.stack([sin(t)[:, None] * sin(a) * r[0], cos(t)[:, None] * np.ones(seg + 1) * r[1], sin(t)[:, None] * cos(a) * r[2]], -1); s.grid(P, tile, tint, uv, (0, 0, 0))
    def tube(s, P, r, tile, tint='#ffffff', seg=6, uv=(0, 0, 1, 1), flat=1., up=None, close=True):
        P = np.array(P, float); r = np.broadcast_to(r, len(P)).astype(float); T = unit(np.gradient(P, axis=0)); u = unit(np.cross(T[0], A(0, 0, 1) if up is None else up)); L = []
        if np.linalg.norm(u) < .5: u = unit(np.cross(T[0], A(1, 0, .1)))
        for t in T: u = unit(u - t * (u @ t)); L.append((u, np.cross(t, u)))
        a = np.linspace(0, TAU, seg + 1); G = np.array([p + q * (cos(a)[:, None] * e[0] + sin(a)[:, None] * e[1] * flat) for p, q, e in zip(P, r, L)])
        if close: G = np.r_[np.repeat(P[:1, None], seg + 1, 1), G, np.repeat(P[-1:, None], seg + 1, 1)]
        i = len(P) // 2; s.grid(G, tile, tint, uv, None, turn=True); q = s.p[-1]; c = np.repeat(np.r_[P[:1], P, P[-1:]] if close else P, seg + 1, 0) @ s.M.T + s.o; f = q['F']; n = np.cross(q['V'][f[:, 1]] - q['V'][f[:, 0]], q['V'][f[:, 2]] - q['V'][f[:, 0]]) # the right way round
        if ((q['V'][f].mean(1) - c[f].mean(1)) * n).sum() < 0: q['F'] = f[:, ::-1]; q['N'] = -q['N']
    def sheet(s, poly, tile, tint='#ffffff', holes=(), z=None, thick=.004, step=.02, box=None, back=None, edge='#ffffff'):
        """a flat thing cut out of paper, felt or metal: front, back and rim. z(x, y): how it bends"""
        dense = lambda q: np.concatenate([np.linspace(a, b, max(2, int(np.ceil(np.linalg.norm(b - a) / step)) + 1))[:-1] for a, b in zip(q, np.roll(q, -1, 0))]); L = [dense(np.array(q, float)) for q in (poly, *holes)]; lo, hi = L[0].min(0), L[0].max(0)
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0], step), np.arange(lo[1], hi[1], step)); G = np.c_[gx.ravel() + (np.round(gy.ravel() / step) % 2) * step / 2, gy.ravel()]; E = np.concatenate(L); G = G[inside(G, L[0]) & ~np.any([inside(G, h) for h in L[1:]] or [np.zeros(len(G), bool)], 0)]; G = G[cKDTree(E).query(G)[0] > step * .55]
        Q = np.r_[E, G]; T = Delaunay(Q).simplices; c = Q[T].mean(1); T = T[inside(c, L[0]) & ~np.any([inside(c, h) for h in L[1:]] or [np.zeros(len(c), bool)], 0)]; ab, ac = Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]; cr = ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0]; T[cr < 0] = T[cr < 0][:, ::-1]
        f = z or (lambda x, y: x * 0); Z = f(Q[:, 0], Q[:, 1]); b0, b1 = box or (lo, hi); U = (Q - b0) / (np.array(b1) - b0); U[:, 1] = 1 - U[:, 1]; s.put(np.c_[Q, Z + thick / 2], T, U, tile, tint); s.put(np.c_[Q, Z - thick / 2], T[:, ::-1], U, tile if back is None else back[0], tint if back is None else back[1]); k = 0
        for j, l in enumerate(L):
            n = len(l); q = np.r_[np.arange(n), 0]; g = np.stack([np.c_[Q[k + q], Z[k + q] + thick / 2], np.c_[Q[k + q], Z[k + q] - thick / 2]]); area = ((l[:, 0] * np.roll(l[:, 1], -1)) - np.roll(l[:, 0], -1) * l[:, 1]).sum(); s.grid(g, 'felt', edge, flip=(area > 0) != (j > 0)); k += n
    def done(s, ao=True):
        o = {}; n = np.cumsum([0] + [len(q['V']) for q in s.p]); [o.__setitem__(k, np.concatenate([q[k] for q in s.p])) for k in 'VNUCB']; o['F'] = np.concatenate([q['F'] + a for q, a in zip(s.p, n)])
        if ao: o['C'] = o['C'] * shade(o)[:, None]
        return o
def inside(P, q):
    q = np.array(q, float); r = np.roll(q, -1, 0); x, y = P[:, :1], P[:, 1:2]; h = (q[:, 1] > y) != (r[:, 1] > y); return (h & (x < (r[:, 0] - q[:, 0]) * (y - q[:, 1]) / np.where(h, r[:, 1] - q[:, 1], 1) + q[:, 0])).sum(1) % 2 == 1
def samples(o, n, seed=0):
    V, F = o['V'], o['F']; r = np.random.RandomState(seed); a = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); f = r.choice(len(F), n, p=a / a.sum()); u, v = np.sqrt(r.rand(n)), r.rand(n); return f, np.c_[1 - u, u * (1 - v), u * v]
def shade(o):
    """soft light and dark, painted in: how much of the thing itself stands close before a point"""
    f, b = samples(o, 9000); P = (o['V'][o['F'][f]] * b[..., None]).sum(1); T = cKDTree(P); size = np.linalg.norm(np.ptp(o['V'], axis=0)); q = np.zeros(len(o['V'])); area = np.linalg.norm(np.cross(o['V'][o['F'][:, 1]] - o['V'][o['F'][:, 0]], o['V'][o['F'][:, 2]] - o['V'][o['F'][:, 0]]), axis=1).sum() / 2 / len(P)
    for i, near in enumerate(T.query_ball_point(o['V'] + o['N'] * .002, min(.05, size * .18))): d = P[near] - o['V'][i]; l = np.linalg.norm(d, axis=1) + .004; c = np.clip((d @ o['N'][i]) / l - .12, 0, 1); q[i] = (c * area / (l * l)).sum()
    return (1 - .52 * np.clip(q / 2.2, 0, 1)) * (.93 + .09 * o['N'][:, 1])
def fuzz(c, k=.12, seed=1): # a tint that is never quite even
    c = lin(c) if isinstance(c, str) else c; r = np.random.RandomState(seed); d = r.normal(size=(5, 3)) * 26; p = r.rand(5) * 6; return lambda P: c * (1 + k * np.mean([sin(P @ a + b) for a, b in zip(d, p)], 0))[:, None]
def drop(top, low, y0, y1): a, b = lin(top), lin(low); return lambda P: b + (a - b) * np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1)[:, None] ** .8

# ================================================================ the hats. y = 0: the rim, z: forward
def dome(H, n=9, r=1., k=2.3): t = np.linspace(0, 1, n); return [(R0 * r * (1 - q ** k) ** (1 / k), H * q) for q in t] # round shoulders, not a cone
def straw():
    t = Thing(); w = lambda P, a, pr: P + stack3([0 * P[..., 0], np.clip((pr[:, :1] - .16) / .12, 0, 1) ** 1.3 * (.016 * sin(a * 2 + .7) + .008 * sin(a * 3)), 0 * P[..., 0]], -1)
    top = [(0, .139), (.045, .137), (.085, .128), (.112, .110), (.128, .080), (.139, .040), (.149, .010), (.160, .000), (.195, -.007), (.232, -.016), (.268, -.027), (.273, -.031)]; low = [(.273, -.031), (.266, -.034), (.225, -.024), (.180, -.012), (.150, -.006), (.141, .010), (.128, .06), (.10, .105), (0, .128)]
    t.lathe(top, 36, 'straw', '#ffffff', wave=w, out=(0, -.3, 0)); t.lathe(low, 30, 'straw', '#c9a878', wave=w, flip=False, out=(0, .6, 0)); P = [(.1385, .046), (.1455, .043), (.1525, .014), (.1520, .008)]
    t.lathe(P, 30, 'felt', '#c23a2c', out=(0, 0, 0)); t.lathe([(.1395, .0475), (.1435, .0465), (.1450, .0425)], 30, 'gold', '#ffffff', out=(0, 0, 0))
    b = t.at(0, .030, -.150)
    for s in (-1, 1): # the bow and its two ends, lying on the brim
        c = spline([(0, 0, 0), (s * .030, .012, -.012), (s * .054, .008, -.010), (s * .050, -.010, -.012), (s * .022, -.008, -.010), (0, 0, 0)], 11); b.tube(c, .013, 'felt', '#cf4636', 6, flat=.32, up=A(0, 1, 0)); b.tube(spline([(0, -.004, -.004), (s * .022, -.028, -.026), (s * .040, -.046, -.066), (s * .062, -.058, -.104)], 7), [.010, .012, .013, .014, .014, .013, .003], 'felt', '#b83427', 6, flat=.25, up=A(0, 1, 0))
    b.ball((.013, .012, .009), 'felt', '#d9523f', 8, 6); f = t.at(.098, .030, .112, rot('y', .72)); bloom(f.at(0, 0, .008), .026, '#fff3e6', '#f0b23c'); bloom(f.at(-.036, -.006, .004, k=.72), .026, '#f7c9c4', '#f0b23c'); leaf(f.at(.030, -.004, .002, rot('z', -1.2)), .034); return t
def bloom(t, r, c, heart, n=5, cup=.35):
    for i in range(n):
        a = i / n * TAU; u, v = np.meshgrid(np.linspace(-1, 1, 4), np.linspace(0, 1, 4)); w = r * .62 * np.array([.16, .72, 1., .62])[:, None]; l = r * (.12 + 1.0 * v); x = u * w; l = l - r * .10 * (1 - u * u) * (v > .9); z = cup * r * v ** 1.5 + .16 * r * u * u; P = stack3([x * cos(a) + l * sin(a), -x * sin(a) + l * cos(a), z], -1); t.grid(P, 'petal', c, flip=True); t.grid(P - [0, 0, .0012], 'petal', np.asarray(lin(c)) * .72 * np.ones((16, 1)))
    t.at(0, 0, r * .10).ball((r * .24, r * .24, r * .17), 'felt', heart, 7, 5)
def leaf(t, l, c='#6f9f4e'):
    u, v = np.meshgrid(np.linspace(-1, 1, 3), np.linspace(0, 1, 5)); w = l * .27 * sin(np.clip(v * 1.02, 0, 1) ** .8 * PI) ** .8; P = stack3([u * w, l * v, .22 * l * v * (1 - v) * 2 + abs(u) * l * .07], -1); t.grid(P, 'leaf', c, flip=True); t.grid(P - [0, 0, .001], 'leaf', lin(c) * .7 * np.ones((15, 1)))
def panda():
    t = Thing(); low = lambda a: -.020 - .034 * np.clip(-cos(a) * .4 + abs(sin(a)) ** 1.5 * .9, 0, 1) # lower at the sides and behind
    def body(k, H, d=0.): a = np.linspace(0, TAU, 33); q = np.linspace(0, 1, 11)[:, None]; y0 = low(a); y = y0 + (H - y0) * q; h = np.clip(y / H, 0, 1); r = R0 * k * (1 - h ** 2.3) ** (1 / 2.3); r = np.where(y < 0, R0 * k * (1 + .25 * y), r); return stack3([r * sin(a), y + d, r * cos(a)], -1)
    P = body(1.115, .152); q = P.reshape(-1, 3); X = stack3([.5 + P[..., 0] / .30, .60 - (P[..., 1] - .01) / .24], -1); fr = P[..., 2] > 0; i = np.arange(P.shape[0] * 33).reshape(-1, 33); t.grid(P[:, :], 'fur', '#f6f0e4', out=(0, 0, 0), uv=(0, 0, 1, 1)) # the white fur
    t.grid(body(1.02, .136)[:, ::-1], 'felt', '#b9ad9c', out=(0, .5, 0)); a = np.linspace(0, TAU, 33); y0 = low(a); L = [(1.03, -.002), (1.11, -.010), (1.165, .001), (1.155, .016), (1.115, .024)]; t.grid(stack3([stack3([R0 * r * sin(a), y0 + d, R0 * r * cos(a)], -1) for r, d in L]), 'fur', '#efe6d6', out=None, flip=True)
    for s in (-1, 1): # ears, eyes in their patches
        e = t.at(s * .098, .133, -.006, rot('z', -s * .62) @ rot('x', -.1)); e.ball((.045, .043, .022), 'fur', '#38343a', 14, 8); e.at(0, -.002, .012).ball((.028, .027, .014), 'felt', '#6a5a5e', 12, 7)
        skin = lambda x, y: math.sqrt(max(0, (R0 * 1.115) ** 2 * (1 - max(0, y / .152) ** 2.3) ** (2 / 2.3) - x * x)); x, y = s * .050, .050; z = skin(x, y); g = t.at(x, y, z - .002, rot('y', s * .33) @ rot('x', -.32)); g.at(0, 0, 0, rot('z', s * .55)).ball((.021, .027, .010), 'fur', '#3a363c', 14, 8); g.at(-s * .002, .003, .007).ball((.0105, .0115, .0055), 'lens', '#5a4a48', 10, 7); g.at(-s * .005, .008, .0122).ball((.0032, .0034, .0015), 'felt', '#ffffff', 6, 4)
        t.at(s * .083, .022, skin(s * .083, .022) - .004, rot('y', s * .6)).ball((.014, .009, .005), 'felt', '#f2a79a', 10, 6)
    z = math.sqrt((R0 * 1.115) ** 2 * (1 - (.03 / .152) ** 2.3) ** (2 / 2.3)); t.at(0, .024, z - .002, rot('x', -.12)).ball((.024, .017, .013), 'fur', '#fffaf0', 12, 8); t.at(0, .032, z + .010).ball((.0092, .0062, .0052), 'lens', '#4a3c3c', 10, 6)
    m = [(-.009, .0195), (-.0045, .0165), (0, .0205), (.0045, .0165), (.009, .0195)]; t.tube(spline([(x, y, z + .0110) for x, y in m], 9), .0013, 'felt', '#54444a', 4); return t
def draco():
    t = Thing(); g1, g2 = '#4fa07c', '#2f7a63'; low = lambda a: -.012 - .040 * np.clip(abs(sin(a)) ** 1.4 - .1, 0, 1) - .030 * np.clip(-cos(a), 0, 1)
    def body(k, H): a = np.linspace(0, TAU, 33); q = np.linspace(0, 1, 11)[:, None]; y0 = low(a); y = y0 + (H - y0) * q; h = np.clip(y / H, 0, 1); r = R0 * k * (1 - h ** 2.3) ** (1 / 2.3); r = np.where(y < 0, R0 * k * (1 + .2 * y), r); return stack3([r * sin(a), y, r * cos(a)], -1)
    skin = lambda x, y, k=1.10, H=.150: math.sqrt(max(0, (R0 * k) ** 2 * (1 - max(0, y / H) ** 2.3) ** (2 / 2.3) - x * x)); P = body(1.10, .150); t.grid(P, 'scale', fuzz(g1, .10), out=(0, 0, 0)); t.grid(body(1.02, .136)[:, ::-1], 'felt', '#a8483a', out=(0, .5, 0))
    a = np.linspace(0, TAU, 33); y0 = low(a); L = [(1.03, -.002), (1.10, -.010), (1.150, .000), (1.140, .012), (1.10, .019)]; t.grid(stack3([stack3([R0 * r * sin(a), y0 + d, R0 * r * cos(a)], -1) for r, d in L]), 'felt', '#e3b04a', flip=True)
    s_ = t.at(0, .036, skin(0, .036) + .012, rot('x', .10)); s_.ball((.056, .026, .042), 'scale', fuzz('#5fb08a', .08), 16, 9) # the snout over the forehead
    s_.at(0, -.012, .006).ball((.050, .016, .036), 'felt', '#f0dcae', 14, 7)
    for s in (-1, 1):
        s_.at(s * .021, .017, .030, rot('z', s * .5)).ball((.013, .009, .010), 'felt', '#74c29a', 9, 6); s_.at(s * .023, .0195, .038).ball((.0045, .0032, .003), 'felt', '#24443c', 6, 4)
        e = t.at(s * .050, .082, skin(s * .050, .082) + .002, rot('y', s * .36)); e.ball((.027, .025, .019), 'scale', g2, 12, 8); e.at(0, -.001, .009).ball((.0195, .0185, .014), 'felt', '#fff6dc', 12, 8); e.at(-s * .003, -.001, .0190).ball((.0095, .0125, .0050), 'lens', '#3c2a24', 10, 7); e.at(-s * .006, .005, .0236).ball((.0032, .0034, .0014), 'felt', '#ffffff', 6, 4)
        e.tube(spline([(-s * .024, .013, .012), (0, .027, .013), (s * .026, .024, .004)], 7), [.003, .006, .007, .007, .006, .005, .002], 'felt', '#e2563c', 6)
        h = [(s * .050, .118, -.012), (s * .070, .158, -.026), (s * .080, .196, -.050)]; t.tube(spline(h, 9), np.linspace(.0135, .0035, 9), 'gold', '#fff2cf', 8); t.tube(spline([(s * .066, .150, -.022), (s * .092, .168, -.012), (s * .106, .190, -.014)], 6), np.linspace(.0085, .0025, 6), 'gold', '#fff2cf', 7)
        P = [(0, 0), (.030, .012), (.058, .036), (.066, .060), (.044, .052), (.024, .040), (.006, .024)]; t.at(s * .148, .052, -.010, (rot('y', PI) if s < 0 else np.eye(3)) @ rot('y', .6)).sheet(P, 'felt', '#5fb08a', thick=.008, step=.02, edge='#e3b04a') # the ears
        for k in range(3): x = s * (.016 + .017 * k); z = skin(x, -.012) + .013; t.at(x, -.013, z, rot('y', s * .1 * k)).tube([(0, .004, 0), (0, -.006, .001), (0, -.0145, 0)], [.0058, .0045, .0008], 'felt', '#fffaf0', 6)
        t.tube(spline([(s * .046, .030, .182), (s * .078, .020, .196), (s * .104, .030, .190), (s * .124, .052, .176)], 9), np.linspace(.0042, .0012, 9), 'gold', '#ffffff', 5) # whiskers
    for i in range(7): # the mane from the crown down the back
        q = i / 6; an = .15 + q * 1.75; y, z = .150 * cos(an) ** 1 if an < PI / 2 else .150 * cos(an) * .55, -R0 * 1.06 * sin(min(an, PI / 2)) * (1 if an < PI / 2 else 1); d = unit(A(0, y + .012, z)); r = .030 * (1 - .28 * q); b = A(0, y, z); t.tube([b - d * .008, b + d * .016 + A(0, .004, 0), b + d * .034 + A(0, .018 * (1 - q) - .002, -.006 - .014 * q)], [r * .62, r * .56, r * .06], 'felt', ('#e2563c', '#ee7a42')[i % 2], 7, flat=.62, up=A(1, 0, 0))
    return t
def cook():
    t = Thing(); w = '#fbf7ee'; t.lathe([(.140, -.012), (.149, -.014), (.1525, -.008), (.1535, .046), (.1500, .054), (.143, .052)], 32, 'felt', w, out=(0, 0, 0)); t.lathe([(.141, .05), (.139, -.012)], 32, 'felt', '#c9c0b4', out=(0, .02, .0), flip=False); q = t.p[-1]; q['F'] = q['F'][:, ::-1] if (q['N'] * q['V']).sum() > 0 else q['F']; q['N'] = -unit(q['V'] * A(1, 0, 1))
    def puff(P, a, pr): u = np.clip((pr[:, 1:2] - .05) / .07, 0, 1); k = u * (1 - .55 * np.clip((pr[:, 1:2] - .16) / .06, 0, 1)); f = 1 + k * (.055 * sin(a * 11) + .035 * sin(a * 5 + 1) + .03 * sin(a * 2 + .4)); return P * stack3([f, 1 + 0 * f, f], -1) + stack3([.020 * u * u * np.ones(len(a)), .012 * u * sin(a * 3 + 1) + 0 * a - .012 * u * sin(a), -.020 * u * u * np.ones(len(a))], -1)
    t.lathe([(.1455, .046), (.150, .062), (.170, .092), (.190, .130), (.193, .165), (.172, .196), (.120, .214), (.055, .216), (0, .210)], 44, 'fold', w, wave=puff, out=(0, .1, 0)); t.lathe([(.1540, .012), (.1562, .015), (.1562, .024), (.1540, .027)], 32, 'felt', '#cc4433', out=(0, 0, 0)); return t
def flowers():
    t = Thing(); a = np.linspace(0, TAU, 41); y = lambda q: .004 + .010 * sin(q * 3); P = stack3([R0 * 1.06 * sin(a), y(a), R0 * 1.06 * cos(a)], -1); t.tube(P, .0075, 'leaf', '#7a8f4a', 6, close=False); t.tube(P + stack3([.006 * sin(a * 9), .007 * cos(a * 9), .006 * sin(a * 9 + 1)], -1), .0045, 'wood', '#a58a5a', 5, close=False); r = np.random.RandomState(5); C = ('#fff4ea', '#f3a8a4', '#ffd98a', '#f7cdd6', '#e8776a', '#fff4ea', '#b9a4dc', '#f3a8a4', '#ffe7b0'); n = 13
    for i in range(n):
        q = (i + .5) / n * TAU + .06 * r.normal() + PI / n; big = .034 * (1, .72, .86, .62)[i % 4] * (1.12 if cos(q) > .3 else 1); f = t.at(R0 * 1.10 * sin(q), y(q) + .006, R0 * 1.10 * cos(q), rot('y', q) @ rot('x', -.38)); bloom(f.at(0, 0, .003, rot('z', r.rand() * 6)), big, C[i % 9], ('#f0b23c', '#c9702e')[i % 2]); leaf(f.at(.012, -.004, -.004, rot('z', -1.5 + .5 * r.normal())), .040, ('#6f9f4e', '#8ab35c')[i % 2]); leaf(f.at(-.012, .002, -.004, rot('z', 1.1 + .4 * r.normal())), .036, '#5d8c4a')
    for s in (-1, 1): t.tube(spline([(s * .010, 0, -R0 * 1.09), (s * .022, -.045, -R0 * 1.24), (s * .016, -.10, -R0 * 1.24), (s * .034, -.145, -R0 * 1.30)], 9), [.006, .008, .009, .0095, .0095, .0095, .0095, .009, .003], 'felt', '#ec9a90', 6, flat=.22, up=A(0, 1, .2)) # two ribbons behind
    return t
def winter():
    t = Thing(); c = '#48685c'; f = '#c79c6c'; t.lathe([(R0 * 1.09, -.022)] + [(r * 1.095, y) for r, y in dome(.150)], 34, 'quilt', fuzz(c, .06), out=(0, 0, 0)); t.lathe([(R0 * 1.02, -.02)] + [(r * 1.02, y) for r, y in dome(.137)], 24, 'fur', '#a07a50', out=(0, .5, 0)); q = t.p[-1]; q['F'] = q['F'][:, ::-1]; q['N'] = -q['N']
    def pad(a0, a1, y0, y1, k0, k1, tile, tint, d=.012, n=11, bend=None, rnd=.3): # a padded flap round the hat
        u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, 6)); e = (1 - (2 * abs(u - .5)) ** 6); L = []
        for sgn in (1, -1): th = d * sgn * np.clip(e, 0, 1) ** .5 * (1 - (2 * abs(v - .5)) ** 4 * .9) * .5; a = a0 + (a1 - a0) * u; sh = (2 * abs(u - .5)) ** 2.6 * rnd; yy = y0 + (y1 - y0) * (v * (1 - sh * (1 if bend is None else bend))); r = R0 * (k0 + (k1 - k0) * v) + th; L.append(stack3([r * sin(a), yy, r * cos(a)], -1))
        t.grid(L[0], tile[0], tint[0], out=(0, (y0 + y1) / 2, 0)); t.grid(L[1][:, ::-1], tile[1], tint[1]); q = t.p[-1]; o = q['V'] * A(1, 0, 1); 
        if (q['N'] * o).sum() > 0: q['F'] = q['F'][:, ::-1]; q['N'] = -q['N']
    pad(-1.02, 1.02, -.014, .066, 1.15, 1.23, ('fur', 'quilt'), (fuzz(f, .10), c), .026, 15, rnd=.35) # up at the front
    for s in (-1, 1):
        pad(s * PI / 2 - .56, s * PI / 2 + .56, -.012, -.142, 1.12, 1.05, ('quilt', 'fur'), (fuzz(c, .06), f), .020, 11, rnd=.42); a = s * PI / 2; t.tube(spline([(R0 * 1.12 * s, -.128, 0), (R0 * 1.10 * s, -.160, .012), (R0 * 1.02 * s, -.195, .020)], 7), .0045, 'felt', '#8a5a3a', 5); t.at(R0 * 1.02 * s, -.198, .020).ball(.0115, 'fur', f, 8, 6)
        u, v = np.meshgrid(np.linspace(0, TAU, 9), np.linspace(0, 1, 13)); aa = (s * PI / 2 - .56) + 1.12 * v; sh = (2 * abs(v - .5)) ** 2.6 * .42; yy = -.012 - .130 * (1 - sh); r = R0 * 1.075; t.grid(stack3([(r + .011 * cos(u)) * sin(aa), yy + .012 * sin(u), (r + .011 * cos(u)) * cos(aa)], -1), 'fur', fuzz(f, .10), out=None); q = t.p[-1]; m = stack3([r * sin(aa), yy, r * cos(aa)], -1).reshape(-1, 3); 
        if (q['N'] * (q['V'] - m)).sum() < 0: q['F'] = q['F'][:, ::-1]; q['N'] = -q['N']
    pad(PI - .98, PI + .98, -.010, -.070, 1.12, 1.10, ('quilt', 'fur'), (fuzz(c, .06), f), .018, 13, rnd=.3); t.at(0, .152, 0).ball((.013, .009, .013), 'felt', '#e0b050', 8, 5); return t
def crown(): # stands on the hair (or round a knot of hair): a small one, for the very end
    t = Thing(); r = .058; a = np.linspace(0, TAU, 41); t.lathe([(r * .94, 0), (r * 1.06, .001), (r * 1.09, .008), (r * 1.03, .014), (r * .95, .013)], 30, 'gold', out=(0, .006, 0))
    def ring(P, a_, pr): h = np.clip((pr[:, 1:2] - .010) / .03, 0, 1); f = .5 + .5 * cos(a_ * 5); y = P[..., 1] + h * (.036 * f ** 1.6 + .008 * f); k = 1 + h * .16 * f; return stack3([P[..., 0] * k, y, P[..., 2] * k], -1)
    t.lathe([(r * 1.0, .010), (r * 1.02, .024), (r * 1.05, .040)], 50, 'gold', wave=ring, out=(0, 0, 0)); t.lathe([(r * 1.02, .040), (r * .985, .024), (r * .97, .010)], 50, 'gold', '#d8b98a', wave=ring); q = t.p[-1]
    if (q['N'] * q['V'] * A(1, 0, 1)).sum() > 0: q['F'] = q['F'][:, ::-1]; q['N'] = -q['N']
    for i in range(5): # a cloud curl in every point, a pearl on top, jade between them
        an = i / 5 * TAU; f = t.at(r * 1.10 * sin(an), 0, r * 1.10 * cos(an), rot('y', an)); th = np.linspace(0, 4.6, 14)
        for s in (-1, 1): f.tube(stack3([s * (.011 - (.010 * (1 - th / 5.6)) * cos(th)), .036 + (.0105 * (1 - th / 5.6)) * sin(th) * 1., .003 + 0 * th + .002], -1), .0024, 'gold', '#ffffff', 5)
        f.at(0, .095, .012).ball(.0088, 'lens', '#f3e9ff' if i else '#e8452e', 10, 7); f.at(0, .058, .009).ball((.0062, .0085, .004), 'lens', '#5fd0a4', 8, 6); t.at(r * 1.09 * sin(an + PI / 5), .012, r * 1.09 * cos(an + PI / 5)).ball(.0052, 'lens', '#e8452e', 7, 5)
    return t
# ================================================================ for the face. 0,0,0: between the eyes, z forward
def shades():
    t = Thing(); 
    for s in (-1, 1):
        e = t.at(s * .0435, -.004, 0, rot('y', s * .16)); a = np.linspace(0, TAU, 25); e.tube(stack3([.0355 * cos(a), .0335 * sin(a), 0 * a], -1), .0032, 'gold', seg=6, close=False); u = np.linspace(0, 1, 5)[:, None]; P = stack3([.035 * u * sin(a), .033 * u * cos(a), .007 * (1 - u * u) * np.ones(25)], -1); q = P.reshape(-1, 3); F = np.arange(125).reshape(5, 25); f = np.r_[np.c_[F[:-1, :-1].ravel(), F[1:, :-1].ravel(), F[1:, 1:].ravel()], np.c_[F[:-1, :-1].ravel(), F[1:, 1:].ravel(), F[:-1, 1:].ravel()]]
        e.put(q, f, np.c_[.5 + q[:, 0] / .074, .5 - q[:, 1] / .070], 'lens', '#ffffff', (0, 0, -1)); e.put(q - [0, 0, .003], f, np.c_[.5 + q[:, 0] / .074, .5 - q[:, 1] / .070], 'felt', '#3a2c2c', (0, 0, 1)); t.tube(spline([(s * .077, .006, -.006), (s * .104, .008, -.022), (s * .118, .006, -.060), (s * .117, .000, -.115)], 9), .0030, 'gold', seg=5)
    t.tube(spline([(-.0105, .003, .001), (0, .010, .005), (.0105, .003, .001)], 7), .0030, 'gold', seg=5); return t
MASK = None
def fox(z=None): # half a mask: ears, forehead, eyes and the nose; the mouth stays free
    t = Thing(); half = [(0, .070), (.018, .073), (.036, .078), (.052, .118), (.066, .134), (.080, .118), (.094, .074), (.103, .036), (.104, .008), (.096, -.016), (.078, -.030), (.056, -.034), (.036, -.036), (.022, -.046), (.012, -.058), (0, -.062)]; P = np.array(half + [(-x, y) for x, y in half[-2:0:-1]])[:, :2]; P = spline(np.r_[P, P[:1]], 90)[:-1]
    eye = [spline([(s * .018, -.010), (s * .030, .012), (s * .052, .020), (s * .072, .016), (s * .070, -.002), (s * .052, -.018), (s * .032, -.020), (s * .018, -.010)], 22)[:-1] for s in (1, -1)]; bump = lambda x, y: .030 * np.exp(-(x / .020) ** 2 - ((y + .040) / .030) ** 2) + .012 * np.exp(-(x / .05) ** 2 - ((y - .05) / .035) ** 2)
    f = z or (lambda x, y: -4.6 * x * x - 1.2 * (y - .01) ** 2); t.sheet(P, 'mask', holes=eye, z=lambda x, y: f(x, y) + bump(x, y), thick=.0045, step=.0115, box=((-.112, -.075), (.112, .149)), back=('felt', '#b9a48c'), edge='#e0b050'); n = t.at(0, -.050, float(f(np.zeros(1), np.full(1, -.05))[0]) + .032); n.ball((.0085, .0062, .0058), 'lens', '#3a2a2c', 9, 6)
    for s in (-1, 1): x = s * .102; w = float(f(np.array([x]), np.array([.012]))[0]); t.tube(spline([(x, .012, w), (s * .120, .012, w - .030), (s * .127, .010, w - .075)], 6), .0032, 'felt', '#c23a2c', 5)
    for s in (1,): # a red cord with a tassel at one side
        w = float(f(np.array([.1]), np.array([.012]))[0]); q = spline([(.104, .010, w), (.118, -.020, w - .006), (.121, -.050, w - .010)], 6); t.tube(q, .0022, 'felt', '#c23a2c', 5); t.at(*q[-1]).ball(.0062, 'gold', seg=7, rows=5); t.at(*q[-1]).lathe([(.003, -.004), (.006, -.012), (.0085, -.040), (0, -.041)], 8, 'fold', '#d2453a', out=(0, -.02, 0))
    return t
# ================================================================ for the back. 0,0,0: on the back, z: away from you (turned round when it is put on), x to the left hand
def basket():
    t = Thing(); w = '#ffffff'; sq = lambda P, a, pr: P * stack3([1 + .06 * abs(sin(2 * a)) ** 1, 1 + 0 * P[..., 0], 1 + .06 * abs(sin(2 * a))], -1); b = t.at(0, -.03, .088)
    b.lathe([(0, -.165), (.078, -.165), (.090, -.158), (.104, -.08), (.116, .02), (.121, .062)], 28, 'weave', w, wave=sq, sz=.80, out=(0, 0, 0)); b.lathe([(.115, .066), (.108, .02), (0, .016)], 24, 'weave', '#8a6a48', wave=sq, sz=.80, out=(0, .4, 0)); a = np.linspace(0, TAU, 33); k = 1 + .06 * abs(sin(2 * a))
    for y, r, q, c in ((.064, .119, .0085, '#d9ab63'), (-.158, .089, .0070, '#c2924e')): b.tube(stack3([r * k * sin(a), y + 0 * a, r * k * cos(a) * .80], -1), q, 'wood', c, 6, close=False)
    a2 = np.linspace(0, TAU, 33); b.tube(stack3([.1105 * k * sin(a2), -.050 + 0 * a2, .1105 * k * cos(a2) * .80], -1), .0045, 'felt', '#c23a2c', 5, close=False)
    for x, z, y, s, q in ((-.052, .022, .066, 1., .3), (.050, .030, .068, 1.04, 2.1), (.004, -.038, .070, 1.0, 4.2), (-.004, .034, .098, .98, 5.0)): dumpling(b.at(x, y, z, rot('y', q), s))
    l = b.at(0, .035, .094); l.sheet([(-.022, -.026), (.022, -.026), (.022, .020), (0, .032), (-.022, .020)], 'felt', '#f6e6c4', thick=.004, step=.02, edge='#c23a2c'); l.at(0, -.002, .004).ball((.010, .010, .003), 'felt', '#c23a2c', 9, 5); return t
def dumpling(t, r=.050):
    a = np.linspace(0, TAU, 25); pr = np.array([(0, -.016), (.030, -.016), (.044, -.006), (.050, .008), (.045, .022), (.031, .034), (.015, .042), (.008, .050), (.0, .046)]); k = np.clip((pr[:, 1:2] - .0) / .035, 0, 1); f = 1 + .085 * k * sin(a * 9 + pr[:, 1:2] * 45); P = stack3([pr[:, :1] * f * sin(a), pr[:, 1:2] * np.ones(25), pr[:, :1] * f * cos(a)], -1); t.grid(P, 'dump', out=(0, .01, 0))
def lamp(): # on a bent bamboo rod over the left shoulder
    t = Thing(); P = spline([(-.055, -.13, .028), (-.085, .02, .040), (-.140, .20, .066), (-.205, .335, .096), (-.268, .395, .112), (-.318, .385, .116)], 17); t.tube(P, np.linspace(.0085, .0050, 17), 'wood', '#c9b06a', 7)
    for i in (4, 8, 12): t.tube(P[i - 1:i + 1] * 1., [.0098, .0098], 'wood', '#a88a4a', 7)
    t.at(-.070, -.05, .026).ball((.030, .040, .015), 'felt', '#8a5a3a', 10, 6); e = P[-1]; l = t.on(1).at(*e); l.tube([(0, .004, 0), (0, -.024, 0)], .0020, 'felt', '#c23a2c', 5); l.tube(stack3([.006 * sin(np.linspace(0, TAU, 9)), .000 + .006 * cos(np.linspace(0, TAU, 9)), 0 * np.arange(9.)], -1), .0016, 'gold', seg=4, close=False)
    l.lathe([(0, -.022), (.018, -.022), (.021, -.026), (.021, -.034), (.012, -.036)], 14, 'wood', '#7a4a34', out=(0, -.03, 0)); l.lathe([(.020, -.034), (.042, -.045), (.056, -.066), (.060, -.088), (.056, -.110), (.042, -.131), (.020, -.142)], 20, 'lant', out=(0, -.088, 0)); l.lathe([(.012, -.140), (.021, -.142), (.021, -.150), (.018, -.154), (0, -.154)], 14, 'wood', '#7a4a34', out=(0, -.14, 0))
    l.at(0, -.160, 0).ball(.0068, 'gold', seg=7, rows=5); l.lathe([(.003, -.164), (.007, -.172), (.0105, -.212), (0, -.213)], 9, 'fold', '#d2453a', out=(0, -.19, 0)); return t
LAMP = (-.318, .385, .116)
def wings(): # the id is old; what it is now: a painted scroll for on the way, rolled up, slanted over the back
    t = Thing().at(0, .015, .052, rot('z', .42)); H, r = .168, .043
    t.lathe([(r, -H), (r + .0016, -H + .004), (r, -H + .010), (r, H - .010), (r + .0016, H - .004), (r, H)], 26, 'scroll', out=(0, 0, 0))
    for s in (1, -1):
        e = t.at(0, s * H, 0, None if s > 0 else rot('x', math.pi)); a = np.linspace(0, 3.2 * TAU, 60); e.lathe([(r, 0), (r * .5, -.004), (.012, -.006)], 24, 'felt', '#f3e6c8', out=(0, -1, 0)); e.tube(stack3([(.014 + .0072 * a / TAU) * sin(a), -.0025 + 0 * a, (.014 + .0072 * a / TAU) * cos(a)], -1), .0014, 'felt', '#b9925e', 4) # you see how it is rolled
        e.lathe([(.013, -.01), (.013, .014), (.021, .018), (.024, .028), (.018, .040), (.008, .046), (0, .047)], 14, 'wood', '#6d3b30', out=(0, .02, 0)); e.lathe([(.0145, .010), (.0175, .013), (.0145, .016)], 14, 'gold', out=(0, .013, 0))
    t.tube(stack3([(r + .0022) * sin(.9) + 0 * np.linspace(0, 1, 7), np.linspace(-H + .004, H - .004, 7), (r + .0022) * cos(.9) + 0 * np.linspace(0, 1, 7)], -1), .0026, 'felt', '#efdcb2', 5) # the free edge of the paper
    a = np.linspace(0, TAU, 27)
    for y in (-.014, .0, .014): t.tube(stack3([(r + .0035) * sin(a), y + .0025 * sin(a * 2), (r + .0035) * cos(a)], -1), .0056, 'felt', '#c8392c', 5, close=False)
    k = t.at(0, 0, r + .008); k.ball((.013, .012, .009), 'felt', '#d2453a', 10, 7)
    for s in (1, -1): k.tube(spline([(0, 0, .002), (s * .026, .020, .007), (s * .046, .012, .004), (s * .034, -.008, .005), (0, 0, .004)], 15), .0052, 'felt', '#d2453a', 5); k.tube(spline([(0, 0, .003), (s * .012, -.030, .004), (s * .020, -.062, .000)], 9), .0045, 'felt', '#c8392c', 5); f = k.at(s * .020, -.062, 0); f.lathe([(.003, 0), (.007, -.006), (.0095, -.040), (0, -.041)], 9, 'fold', '#e0a23a', out=(0, -.02, 0))
    return t
def sundown(): # the trophy of Bellhart: a broad fan of amber feathers, dusk at the root and light at the tips, a tiny bell under each side
    t = Thing(); t.at(0, .02, .014).sheet([(-.028, -.055), (.028, -.055), (.034, 0), (.026, .062), (0, .078), (-.026, .062), (-.034, 0)], 'wood', '#7a3b22', thick=.012, step=.03, edge='#5a2a1c'); t.at(0, .012, .024).ball((.017, .022, .010), 'gold', seg=10, rows=6)
    F = [(14, .335, .046), (34, .395, .054), (55, .420, .058), (77, .395, .056), (99, .335, .050), (121, .255, .042)]
    for s, b in ((1, 1), (-1, 2)):
        w = t.on(b).at(s * .024, .02, .028, rot('y', -s * .30))
        for i, (deg, l, r) in enumerate(F):
            f = w.at(0, 0, .0045 * i, rot('z', -s * deg * PI / 180)); P = spline([(.006, .0), (r * .55, l * .34), (r * .98, l * .70), (r * .74, l * .92), (0, l), (-r * .74, l * .92), (-r * .98, l * .70), (-r * .55, l * .34), (-.006, .0), (.006, .0)], 34)[:-1]
            def dusk(P, o=f.o, l=l): k = np.clip(np.linalg.norm(P - 0, axis=1) / l, 0, 1)[:, None]; return np.where(k < .5, lin('#c4502a') + (lin('#f2a050') - lin('#c4502a')) * k * 2, lin('#f2a050') + (lin('#ffeebc') - lin('#f2a050')) * (k * 2 - 1))
            f.sheet(P, 'gold', dusk, z=lambda x, y, l=l: .10 * y * (y / l) - 1.6 * x * x, thick=.003, step=.034, edge='#c8641e'); f.at(0, 0, .003).tube(spline([(0, .01, 0), (0, l * .4, .020 * l), (0, l * .86, .078 * l)], 7), np.linspace(.0046, .0020, 7), 'gold', '#c06a30', seg=4)
        w.at(0, 0, .016).ball((.022, .030, .016), 'gold', seg=10, rows=6); c = 121 * PI / 180; e = w.at(s * sin(c) * .243, cos(c) * .243, .040); e.tube([(0, .004, 0), (0, -.022, 0)], .0016, 'gold', seg=4); e.at(0, -.058, 0).lathe([(.024, 0), (.0215, .006), (.016, .018), (.0125, .030), (.006, .037), (0, .038)], 12, 'gold', out=(0, .015, 0)); e.at(0, -.060, 0).ball(.0065, 'gold', '#c08a3a', seg=7, rows=5)
    return t
def drum():
    t = Thing(); d = t.at(.0, -.01, .012, rot('x', PI / 2)); d = d.at(0, 0, 0, rot('z', 0)) # its axis points away from you
    d.lathe([(.088, .000), (.103, .014), (.110, .038), (.110, .052), (.103, .076), (.088, .090)], 30, 'wood', '#c8392c', out=(0, .045, 0))
    for y in (.0, .090): a = np.linspace(0, TAU, 31); d.tube(stack3([.089 * sin(a), y + 0 * a, .089 * cos(a)], -1), .0055, 'gold', seg=6, close=False)
    for y, f, k in ((.0925, 1, 'drumhead'), (-.0025, -1, 'felt')): a = np.linspace(0, TAU, 31); u = np.linspace(0, 1, 4)[:, None]; P = stack3([.088 * u * sin(a), y + .004 * f * (1 - u * u) * np.ones(31), .088 * u * cos(a)], -1); q = P.reshape(-1, 3); F = np.arange(124).reshape(4, 31); g = np.r_[np.c_[F[:-1, :-1].ravel(), F[1:, :-1].ravel(), F[1:, 1:].ravel()], np.c_[F[:-1, :-1].ravel(), F[1:, 1:].ravel(), F[:-1, 1:].ravel()]]; d.put(q, g, np.c_[.5 + q[:, 0] / .18, .5 + q[:, 2] / .18], k, '#ffffff' if f > 0 else '#e8d8b4', (0, .045, 0))
    for i in range(14): a = i / 14 * TAU; [d.at(r * sin(a), y, r * cos(a)).ball(.0052, 'gold', seg=6, rows=4) for r, y in ((.1015, .012), (.1015, .078))]
    for s in (-1, 1): q = t.at(s * .052, .062, .062, rot('z', -s * .62)); q.tube([(0, -.09, 0), (0, .02, 0), (0, .115, 0)], [.0055, .0052, .0045], 'wood', '#d9ab63', 6); q.at(0, .122, 0).ball((.0125, .015, .0125), 'felt', '#e2563c', 9, 6)
    for s in (-1, 1): a = np.linspace(0, TAU, 13); t.at(s * .115, .005, .055).tube(stack3([.010 * sin(a), .013 * cos(a), 0 * a], -1), .0024, 'gold', seg=5, close=False)
    return t
def kitten():
    t = Thing(); c, c2 = '#56789c', '#3c5a7c'; b = t.at(0, -.055, .070); sq = lambda P, a, pr: P * stack3([1.10 + .06 * abs(sin(2 * a)), 1 + 0 * P[..., 0], 1 + .05 * abs(sin(2 * a))], -1) + stack3([0 * P[..., 0], np.clip((pr[:, 1:2] - .03) / .04, 0, 1) * (.008 * sin(a * 2 + .5) - .010 * cos(a)), 0 * P[..., 0]], -1)
    b.lathe([(0, -.112), (.060, -.112), (.090, -.100), (.106, -.060), (.108, -.010), (.100, .040), (.0985, .066), (.105, .072), (.104, .080), (.094, .080)], 30, 'quilt', fuzz(c, .07), wave=sq, sz=.70, out=(0, 0, 0)); b.lathe([(.095, .080), (.090, .05), (0, .045)], 24, 'felt', c2, wave=sq, sz=.70, out=(0, .4, 0)); b.at(0, -.040, .074, rot('x', .06)).sheet([(-.046, -.040), (.046, -.040), (.050, .020), (.040, .030), (-.040, .030), (-.050, .020)], 'quilt', '#6f94b8', thick=.010, step=.03, edge='#e9d6a8'); bloom(b.at(0, -.040, .082), .017, '#fff3e6', '#f0b23c')
    o, w = '#eda45c', '#fff6ea'; k = b.on(1).at(.012, .096, .012, rot('z', -.24) @ rot('x', .22)) # the kitten, asleep with its chin on the rim
    k.at(-.010, -.020, -.014).ball((.066, .040, .046), 'fur', fuzz(o, .10), 14, 8); h = k.at(0, .016, .032); a = np.linspace(0, TAU, 25); t_ = np.linspace(0, PI, 15)[:, None]; r = A(.0600, .0480, .0500); P = stack3([sin(t_) * sin(a) * r[0], cos(t_) * np.ones(25) * r[1], sin(t_) * cos(a) * r[2]], -1); P[..., 0] *= 1 + .10 * np.clip(-P[..., 1] / .04, 0, 1) * (1 - np.clip(-P[..., 1] / .04 - .6, 0, 1)); q = P.reshape(-1, 3)
    U = np.c_[.5 + q[:, 0] / .150, .5 - q[:, 1] / .125]; F = np.arange(375).reshape(15, 25); g = np.r_[np.c_[F[:-1, :-1].ravel(), F[:-1, 1:].ravel(), F[1:, 1:].ravel()], np.c_[F[:-1, :-1].ravel(), F[1:, 1:].ravel(), F[1:, :-1].ravel()]]; fr = q[g].mean(1)[:, 2] > -.012; h.put(q, g[fr], U, 'cat', '#ffffff', (0, 0, 0)); h.put(q, g[~fr], np.c_[.5 + q[:, 0] / .13, .5 - q[:, 1] / .11], 'fur', o, (0, 0, 0)); h.at(0, -.014, .045).ball((.0200, .0125, .0110), 'felt', w, 12, 7); h.at(0, -.0065, .0552).ball((.0046, .0034, .0030), 'felt', '#e88a86', 7, 5)
    for s in (-1, 1):
        h.at(s * .036, .040, .004, rot('z', -s * .42)).sheet([(-.020, -.008), (.020, -.008), (.004, .034), (-.002, .034)], 'fur', o, thick=.012, step=.02, edge=o); h.at(s * .036, .040, .0112, rot('z', -s * .42)).sheet([(-.011, -.003), (.012, -.003), (.002, .022)], 'felt', '#f5b8ac', thick=.002, step=.02, edge='#f5b8ac'); k.at(s * .044, -.022, .052, rot('x', .5)).ball((.0165, .0135, .0220), 'fur', w, 10, 7)
        for j in (-1, 0, 1): h.tube([(s * .020, -.014 + .001 * j, .050), (s * .048, -.013 + .006 * j, .046)], [.0009, .0004], 'felt', '#fffaf0', 3)
    b.on(1).tube(spline([(-.066, .070, -.010), (-.098, .094, .004), (-.112, .070, .030), (-.112, .030, .046), (-.104, .002, .058)], 11), [.012, .0125, .012, .0115, .011, .011, .0105, .0105, .010, .009, .003], 'fur', fuzz(o, .10), 8); return t

# what is inside a hat: [height, how wide] in the size of the head it is made for. Hair above the rim is pressed into it
HATS = {'straw': [(0, .97), (.04, .93), (.08, .84), (.11, .68), (.125, .3)], 'panda': [(-.05, .98), (0, 1.), (.05, .97), (.09, .85), (.12, .62), (.134, .3)], 'draco': [(-.05, .98), (0, 1.), (.05, .97), (.09, .85), (.12, .62), (.134, .3)], 'cook': [(0, .94), (.05, .94), (.10, .90), (.15, .8), (.18, .5)], 'winter': [(-.02, .99), (0, 1.), (.05, .97), (.09, .85), (.12, .62), (.134, .3)], 'flowers': [(-.012, 1.03), (.022, 1.03)], 'crown': None}
HEAD, FACE, BACK = ('straw', 'panda', 'draco', 'cook', 'flowers', 'winter', 'crown'), ('shades', 'fox'), ('basket', 'lamp', 'wings', 'drum', 'kitten', 'sundown')
# where a thing on the back sits (from the middle of the back: x, y, away), and where its loose part turns
SEAT = {'basket': (-.022, -.005, .008), 'lamp': (0, 0, .0), 'wings': (0, .01, .008), 'sundown': (0, .02, .010), 'drum': (-.022, -.015, .012), 'kitten': (-.022, .0, .010)}
HINGE = {'lamp': [LAMP], 'sundown': [(.024, .02, .028), (-.024, .02, .028)], 'kitten': [(.012, -.02, .08)]}

# ================================================================ who wears it
def read(p):
    b = gzip.decompress(open(p, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; out = {}; CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); w = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', t.itemsize * w); r = np.frombuffer(B, np.uint8, st * (a['count'] - 1) + t.itemsize * w, o); return np.lib.stride_tricks.as_strided(r, (a['count'], t.itemsize * w), (st, 1)).copy().view(t).reshape(a['count'], w)
    for nd in J['nodes']:
        if 'mesh' not in nd: continue
        pr = J['meshes'][nd['mesh']]['primitives'][0]; q = pr['attributes']; out[nd['name']] = dict(V=acc(q['POSITION'])[:, :3] / 8192., N=acc(q['NORMAL'])[:, :3] / 127., U=acc(q['TEXCOORD_0'])[:, :2] / 65535., F=acc(pr['indices']).reshape(-1, 3).astype(int), **({'J': acc(q['JOINTS_0']), 'W': acc(q['WEIGHTS_0']) / 255.} if 'JOINTS_0' in q else {}))
    return out, J['scenes'][0].get('extras', {})
def dense(o, n=60000): f, b = samples(o, n); return (o['V'][o['F'][f]] * b[..., None]).sum(1)
def fit(who, g, bones):
    names = [b[0] for b in bones]; at = {b[0]: A(*b[2:5]) for b in bones}; skull, hair, body = (dense(g[f'{who}_{k}']) for k in ('head', 'hair', 'body')); eye = EYE.get(who, at['head'][1] + .108); y = eye + (.070 if skull[:, 1].max() < 1.53 else .060); z0 = .02
    def far(P, y, a, b, q=99): r = np.hypot(P[:, 0], P[:, 2] - z0); t = np.degrees(np.arctan2(abs(P[:, 0]), P[:, 2] - z0)); m = (abs(P[:, 1] - y) < .012) & (t >= a) & (t <= b); return np.percentile(r[m], q) if m.sum() > 5 else 0
    def wide(a, b): s, h = far(skull, y, a, b), far(hair, y, a, b, 92); return min(max((s + h) / 2, s + .030), s + .050)
    side, front, back = wide(65, 115), wide(0, 30), wide(150, 180); b = (front + back) / 2; side = max(side, b * .90); H = skull[:, 1].max() + .024 - y; top = hair[(abs(hair[:, 0]) < .05) & (abs(hair[:, 2] - z0) < .06)][:, 1]; o = {'hat': [round(float(v), 4) for v in (0, y, z0 + (front - back) / 2, side / R0, max(.92, H / H0), b / R0)], 'tilt': -.10}
    s = lambda x, y_, d=.014: skull[(abs(skull[:, 0] - x) < d) & (abs(skull[:, 1] - y_) < d)][:, 2].max(); zf = max(s(.043, eye - .02), s(.043, eye + .022), s(0, eye) - .004); o['face'] = [0., round(eye + .002, 4), round(float(zf) + .010, 4)]; bun = 'x_bun' in names; k = hair[:, 1].max()
    o['crown'] = [0., round(float(at['x_bun'][1] - .004), 4), round(float(at['x_bun'][2]), 4), 1.06] if bun else [.012, round(float(np.percentile(top, 97)) - .018, 4), -.004, 1.]; m = (abs(body[:, 0]) < .055) & (body[:, 1] > 1.06) & (body[:, 1] < 1.22); w = np.array([g[f'{who}_body']['J'][i][g[f'{who}_body']['W'][i].argmax()] for i in range(len(g[f'{who}_body']['V']))]) # the body without what hangs on it
    loose = [i for i, q in enumerate(names) if q == 'x_lid']; keep = ~np.isin(w[g[f'{who}_body']['F']], loose).any(1); bd = {**g[f'{who}_body'], 'F': g[f'{who}_body']['F'][keep]}; body = dense(bd); m = (abs(body[:, 0]) < .06) & (body[:, 1] > 1.05) & (body[:, 1] < 1.20) & (body[:, 2] < 0); o['back'] = [0., 1.115, round(float(np.percentile(body[m, 2], 3)), 4)]
    gx = np.arange(-.15, .1501, .006); gy = np.arange(eye - .09, eye + .16, .006); Z = np.full((len(gy), len(gx)), -9.); i, j = np.round((skull[:, 1] - gy[0]) / .006).astype(int), np.round((skull[:, 0] - gx[0]) / .006).astype(int); ok = (i >= 0) & (i < len(gy)) & (j >= 0) & (j < len(gx)) & (skull[:, 2] > -.03); np.maximum.at(Z, (i[ok], j[ok]), skull[ok, 2]) # the face as a relief, for the mask
    for _ in range(40): h = Z < -5; Z[h] = np.maximum.reduce([np.roll(Z, d, x) for d in (1, -1) for x in (0, 1)])[h] - .007
    Z = np.maximum(Z, -.02); nose = np.exp(-(gx / .022) ** 2)[None] * np.exp(-((gy - eye + .035) / .04) ** 2)[:, None]; Z = gaussian_filter(np.maximum(Z, gaussian_filter(Z, 2)), 2.2) + .009 + .0 * nose
    def face(x, y_): return bil(Z, (y_ + eye - gy[0]) / .006, (x - gx[0]) / .006)
    return o, face, bd
def bil(Z, i, j): i, j = np.clip(i, 0, Z.shape[0] - 1.001), np.clip(j, 0, Z.shape[1] - 1.001); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; return Z[a, b] * (1 - u) * (1 - v) + Z[a + 1, b] * u * (1 - v) + Z[a, b + 1] * (1 - u) * v + Z[a + 1, b + 1] * u * v
def straps(who, bd, back, names):
    """two bands over the shoulders, close to the neck, laid on the clothes; they bend with the body as the cloth under them does"""
    P = dense(bd, 160000); t = Thing(); T = cKDTree(bd['V'])
    for s in (-1, 1):
        L = []; O = A(s * .082, 1.13, .01)
        for a in np.linspace(-2.25, 1.75, 25): # round the shoulder from the back over the top to the front
            d = A(0, cos(a), sin(a)); q = P[(abs(P[:, 0] - O[0]) < .014) & (((P - O) @ d) > .02)] - O; u = q @ d; off = np.linalg.norm(q[:, 1:] - u[:, None] * d[1:], axis=1); m = off < .014; L.append(np.percentile(u[m], 96) if m.sum() > 3 else np.nan)
        L = np.array(L); ok = ~np.isnan(L); a = np.linspace(-2.25, 1.75, 25); L = np.interp(a, a[ok], L[ok]); L = gaussian_filter(np.maximum(L, gaussian_filter(L, 1.5)), 1.2) + .009; C = np.stack([O[0] + s * .006 * (a > 0) * a, O[1] + cos(a) * L, O[2] + sin(a) * L], -1); t.tube(C, .0155, 'felt', '#ffffff', 6, flat=.26, up=A(0, 0, 1) if False else unit(np.cross(C[1] - C[0], A(1, 0, 0))))
    o = t.done(); d, i = T.query(o['V'], k=4); w = 1 / (d + .003); w /= w.sum(1, keepdims=True); W = np.zeros((len(o['V']), len(names))); 
    for k in range(4): 
        for c in range(4): np.add.at(W, (np.arange(len(i)), bd['J'][i[:, k], c]), w[:, k] * bd['W'][i[:, k], c])
    j = np.argsort(-W, 1)[:, :4]; q = np.take_along_axis(W, j, 1); o['J'], o['W'] = j, q / q.sum(1, keepdims=True); return o

# ---------------------------------------------------------------- how it is put on (web/sky/wear.js does the same)
def place_hat(k, V, N, f):
    if k == 'crown': x, y, z, s = f['crown']; r = rot('x', f['tilt']); return (V * s) @ r.T + [x, y, z], N @ r.T
    x, y, z, sx, sy, sz = f['hat']; S = A(sx, sy, sz); r = rot('x', f['tilt']); return (V * S) @ r.T + [x, y, z], unit(N / S) @ r.T
def place_back(k, V, N, f): return V + f['back'], N
def press(k, V, f): # hair that would come through the hat is pressed flat under it; below the rim it slowly gets its own shape back
    if not HATS[k]: return V
    x, y, z, sx, sy, sz = f['hat']; r = rot('x', f['tilt']); S = A(sx, sy, sz); q = ((V - [x, y, z]) @ r) / S; h, w = np.array(HATS[k]).T; low = h[0]; m = np.interp(q[:, 1], h, w) * R0 * .965; d = np.hypot(q[:, 0], q[:, 2]); m = np.where(q[:, 1] < low, m + (low - q[:, 1]) * 1.1, m)
    if k != 'flowers': top = h[-1] * .97; c = np.interp(np.minimum(d, m) / R0, w[::-1], h[::-1]) - .006; q[:, 1] = np.minimum(q[:, 1], np.minimum(c, top))
    else: m = np.where(q[:, 1] > h[-1], m + (q[:, 1] - h[-1]) * 1.4, m)
    m = np.where(q[:, 1] < low, m, np.interp(np.maximum(q[:, 1], low), h, w) * R0 * .965) if k != 'flowers' else m; t = np.minimum(1, m / np.maximum(d, 1e-6)); q[:, 0] *= t; q[:, 2] *= t; return (q * S) @ r.T + [x, y, z]

def build(only=None):
    fits = {}; make = globals(); got = {}
    for k in HEAD + FACE[:1] + BACK:
        if only and k not in only: continue
        o = got[k] = make[k]().done()
        if k in BACK: o['V'] = (o['V'] + SEAT[k]) * [-1, 1, -1]; o['N'] = o['N'] * [-1, 1, -1] # from now on in the axes of who wears it
    for who, f in PACKS.items():
        if not os.path.exists(A_ + f): continue
        g, x = read(A_ + f); b = x[who]['bones']; o, face, bd = fit(who, g, b); fits[who] = o; got['fox_' + who] = fox(face).done(); got['straps_' + who] = straps(who, bd, o['back'], [q[0] for q in b])
    return got, fits
def steps(dst): # keeps every number as the step from the one before it: that packs twice as small (undone in web/sky/wear.js)
    r = gzip.open(dst).read(); n = struct.unpack('<I', r[12:16])[0]; J = json.loads(r[20:20 + n]); B = bytearray(r[28 + n:])
    for m in J['meshes']:
        p = m['primitives'][0]
        for k, i in [*p['attributes'].items(), ('I', p['indices'])]:
            if k in ('JOINTS_0', 'WEIGHTS_0'): continue
            v = J['bufferViews'][J['accessors'][i]['bufferView']]; o, l = v['byteOffset'], v['byteLength']; t = 'u1' if k in ('COLOR_0', 'NORMAL') else '<u2'; a = np.frombuffer(bytes(B[o:o + l]), t).reshape(-1, 1 if k == 'I' else v['byteStride'] // np.dtype(t).itemsize); d = a.copy(); d[1:] = a[1:] - a[:-1]; B[o:o + l] = d.tobytes()
    g = gzip.compress(r[:28 + n] + bytes(B), 9, mtime=0); open(dst, 'wb').write(g); print('in steps', len(g))
def main():
    got, fits = build(); parts = []
    for k, o in got.items():
        coarse = lambda x, n: np.round(np.asarray(x) * n) / n # no finer than the eye sees: the file gets half as big
        R = np.c_[coarse(o['V'], 2048), coarse(o['N'], 127 / 8), coarse(o['U'], 65535 / 32), coarse(np.clip(o['C'], 0, 1), 255 / 6), o['B'] / 2.]
        if 'J' in o: R = np.c_[R, o['J'], coarse(o['W'], 255 / 5)]
        R, to = np.unique(R, axis=0, return_inverse=True); F = to.reshape(-1)[o['F']]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; first = np.full(len(R), 1 << 30); np.minimum.at(first, F.ravel(), np.arange(F.size)); order = np.argsort(first); order = order[first[order] < 1 << 30]; new = np.zeros(len(R), int); new[order] = np.arange(len(order)); R = R[order]; F = new[F]
        q = dict(name=k, V=R[:, :3], N=R[:, 3:6], U=R[:, 6:8], F=F, C=R[:, 8:12])
        if 'J' in o: q['J'], q['W'] = R[:, 12:16], R[:, 16:20]
        parts.append(q)
    info = dict(fits=fits, r=R0, h=H0, hats=HATS, hinge={k: [[round(float(-(a + c)), 4) if i != 1 else round(float(a + c), 4) for i, (a, c) in enumerate(zip(q, SEAT[k]))] for q in v] for k, v in HINGE.items()}); tex.write(A_); pack(parts, info, A_ + 'wear.pack'); steps(A_ + 'wear.pack'); return got, fits
if __name__ == '__main__':
    got, fits = main(); print(json.dumps(fits))
    if '--see' in sys.argv: import wear_see; wear_see.draw(sys.argv[sys.argv.index('--see') + 1], got, fits, sys.modules[__name__])
