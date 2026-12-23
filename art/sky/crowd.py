"""WOLKENTUIN - the guests and the servers of the restaurant, for web/sky/echo/crowd.js.

    <python with numpy, pillow and bpy (only for its ray tree)> crowd.py [folder for a picture of the sheet]
Out: web/sky/assets/crowd.pack (heads, hair, clothes, hands, things to hold; every part twice: full and light, light has a ~ after
its name) and crowd.webp / crowd_s.webp (the painted sheet). Nobody in here exists: all shapes are sums, all faces are painted here.
crowd.js puts somebody together from the parts, gives every part its colour and moves everybody with one list of bones.
The bones are those of rig.py, fewer of them; the pose at rest is the same (arms 50 degrees down). Metres, +Z is where they look.
COLOR_0: how light it is there (shade baked in), what it is (KIND: which colour it takes), what it is made of (cloth, shine, skin).
"""
import math, os, sys, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from PIL import Image, ImageDraw, ImageFilter
from pack3d import pack
import rig
DST = f'{HERE}/../../web/sky/assets'; TAU = math.pi * 2; A = lambda *a: np.array(a, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ------------------------------------------------------------------ bones
D, S0, E0, W0 = A(*rig.D), A(*rig.SHOULDER), A(*rig.ELBOW), A(*rig.WRIST); H0, K0, F0 = A(*rig.HIP), A(*rig.KNEE), A(*rig.ANKLE)
EYE = 1.352; MOUTH = 1.262; mir = lambda p: A(-p[0], p[1], p[2])
BONES = [('hips', -1, A(0, .865, 0)), ('spine', 0, A(0, .955, 0)), ('chest', 1, A(0, 1.06, 0)), ('head', 2, A(0, 1.225, -.006)),
         ('ual', 2, S0), ('fal', 4, E0), ('hal', 5, W0), ('uar', 2, mir(S0)), ('far', 7, mir(E0)), ('har', 8, mir(W0)),
         ('thl', 0, H0), ('shl', 10, K0), ('ftl', 11, F0), ('thr', 0, mir(H0)), ('shr', 13, mir(K0)), ('ftr', 14, mir(F0)),
         ('eyes', 3, A(0, EYE - .004, .098)), ('joy', 3, A(0, EYE - .004, .098)), ('smile', 3, A(0, MOUTH, .1)), ('talk', 3, A(0, MOUTH + .006, .1)), ('brow', 3, A(0, EYE + .045, .1)),
         ('pr', 9, mir(W0 + D * .078)), ('pl', 6, W0 + D * .078), ('tail', 3, A(0, 1.47, -.118)), ('gl', 9, mir(W0 + D * .078)), ('dish', -1, A(0, 0, 0)), ('fil', 6, W0 + D * .060), ('fir', 9, mir(W0 + D * .060))]
B = {n: i for i, (n, _, _) in enumerate(BONES)}; NB = len(BONES)
KIND = dict(skin=0, hair=1, top=2, trim=3, legs=4, shoes=5, own=6, apron=7); MADE = dict(cloth=1., shine=.8, skin=.6)

# ------------------------------------------------------------------ the sheet: 4 x 4 cells of 256
def cell(c, r, w=1, h=1, m=.02): return (lambda u, v: np.stack([(c + m + np.clip(u, 0, 1) * (w - 2 * m)) / 4, (r + m + np.clip(v, 0, 1) * (h - 2 * m)) / 4], -1))
TILE = dict(face_f=cell(0, 0), face_m=cell(1, 0), face_o=cell(2, 0), face_k=cell(3, 0), tee=cell(0, 1), shirt=cell(1, 1), stripe=cell(2, 1), knit=cell(3, 1), flower=cell(0, 2), chef=cell(1, 2), hood=cell(2, 2), legs=cell(3, 2),
            hair=cell(2, 3), hand=cell(3.5, 3.5, .5, .25), white=cell(3.8, 3.8, .1, .1), wood=cell(3, 3.5, .25, .25), food=cell(3.25, 3.5, .25, .25), glass=cell(3, 3.75, .25, .25), dark=cell(3.25, 3.75, .25, .25), stick=cell(3, 3.5, .25, .25))
for i in range(8): TILE[f'eye{i}'] = cell((i % 4) * .5, 3 + (i // 4) * .5, .5, .5)
for i in range(4): TILE[f'mouth{i}'] = cell(3 + (i % 2) * .5, 3 + (i // 2) * .25, .5, .25)

# ------------------------------------------------------------------ shapes
class Part:
    def __init__(s): s.V, s.F, s.U, s.K, s.M, s.W, s.N, s.n = [], [], [], [], [], [], [], 0
    def add(s, V, F, U, W, kind, made='cloth', N=None):
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); m = len(V); w = np.zeros((m, NB))
        for b, k in W(V).items(): w[:, B[b]] += k
        if N is None: N = normals(V, F)
        for l, q in zip((s.V, s.F, s.U, s.K, s.M, s.W, s.N), (V, F + s.n, np.asarray(U, float).reshape(-1, 2), np.full(m, KIND[kind]), np.full(m, MADE[made]), w, N)): l.append(q)
        s.n += m; return s
    def done(s): return [np.concatenate(x) for x in (s.V, s.F, s.U, s.K, s.M, s.W, s.N)]
def normals(V, F):
    """smooth, also over the seam where the picture begins and ends"""
    key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.zeros((key.max() + 1, 3)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, key[F[:, i]], c)
    return unit(n)[key]
def loft(R, cap=(False, False)):
    """R: rows x (around + 1) x 3, going round to the left seen from above when the rows go up -> points, triangles, u, v"""
    r, m = R.shape[:2]; V = R.reshape(-1, 3); i = np.arange(r - 1)[:, None] * m + np.arange(m - 1); a, b, c, d = i, i + 1, i + m, i + m + 1; F = np.stack([a, b, c, b, d, c], -1).reshape(-1, 3)
    u, v = np.tile(np.linspace(0, 1, m), r), np.repeat(np.linspace(0, 1, r), m)
    for e, row in ((0, 0), (1, r - 1)):
        if cap[e]: q = len(V); V = np.r_[V, R[row, :-1].mean(0)[None]]; j = row * m + np.arange(m - 1); F = np.r_[F, np.stack([j + 1, j, np.full(m - 1, q)] if e == 0 else [j, j + 1, np.full(m - 1, q)], -1)]; u, v = np.r_[u, .5], np.r_[v, float(e)]
    return V, F, u, v
def ring(c, w, f, b, seg, p=2.3, turn=0):
    """a round, flattened: half width w, front f and back b; it starts at the back, so the seam is there"""
    t = np.linspace(0, TAU, seg + 1) + math.pi; s, k = np.sin(t), np.cos(t); q = 2 / p; x = np.sign(s) * np.abs(s) ** q * w; z = np.sign(k) * np.abs(k) ** q; z = np.where(z > 0, z * f, z * -b); return np.stack([c[0] + x, np.full_like(x, c[1]), c[2] + z], -1)
def tube(path, r, seg, up=A(0, 0, 1), flat=1.):
    """round a path; the seam lies at the side away from up"""
    P = np.asarray(path, float); T = unit(np.gradient(P, axis=0)); r = np.broadcast_to(np.asarray(r, float), (len(P),)); t = np.linspace(0, TAU, seg + 1) + math.pi; X = unit(np.cross(T, up)); Y = np.cross(X, T)
    return np.stack([P + X * (r * -math.sin(a))[:, None] + Y * (r * math.cos(a) * flat)[:, None] for a in t], 1)
grow = lambda T, y: np.stack([np.interp(y, [q[0] for q in T], [q[i] for q in T]) for i in range(1, len(T[0]))], -1)

# weights: how a point goes with the bones
def w_body(V):
    y, x = V[:, 1], np.abs(V[:, 0]); s = step(.90, .97, y); c = step(1.0, 1.09, y); arm = step(.095, .155, x) * step(1.06, 1.13, y) * .55; L = V[:, 0] > 0; leg = step(.86, .79, y) * .45
    lr = step(-.05, .05, V[:, 0]); return dict(hips=(1 - s) * (1 - leg), thl=leg * lr * (1 - s), thr=leg * (1 - lr) * (1 - s), spine=s * (1 - c), chest=c * s * (1 - arm), ual=c * s * arm * L, uar=c * s * arm * ~L)
def w_arm(side):
    m = 1 if side == 'l' else -1; s0, e0, w0 = [A(p[0] * m, p[1], p[2]) for p in (S0, E0, W0)]; d = A(D[0] * m, D[1], 0)
    def f(V):
        a = (V - e0) @ d; b = (V - w0) @ d; q = (V - s0) @ d; e = step(-.045, .045, a); h = step(-.02, .02, b); c = step(.0, -.045, q) * .35; return {'chest': c, 'ua' + side: (1 - c) * (1 - e), 'fa' + side: e * (1 - h), 'ha' + side: e * h}
    return f
def w_leg(side):
    def f(V): y = V[:, 1]; h = step(.77, .88, y); k = step(.51, .405, y); a = step(.115, .07, y); return {'hips': h, 'th' + side: (1 - h) * (1 - k), 'sh' + side: k * (1 - a), 'ft' + side: k * a}
    return f
def w_skirt(V): y = V[:, 1]; h = step(.74, .90, y); l = step(-.07, .07, V[:, 0]); return dict(hips=h, thl=(1 - h) * l, thr=(1 - h) * (1 - l))
only = lambda b: lambda V: {b: np.ones(len(V))}

# ------------------------------------------------------------------ heads: lumps that flow together, seen from the middle of the head
MID = A(0, 1.392, -.006)
LUMPS = { # middle, half sizes, how softly it joins
    'f': [((0, 1.438, -.014), (.113, .119, .123), 0), ((0, 1.345, .018), (.094, .108, .088), .035), ((0, 1.247, .062), (.028, .026, .032), .05), ((.05, 1.292, .052), (.036, .034, .036), .03)],
    'm': [((0, 1.438, -.014), (.114, .120, .124), 0), ((0, 1.342, .018), (.098, .110, .090), .035), ((0, 1.243, .058), (.042, .030, .036), .045), ((.05, 1.275, .042), (.042, .036, .040), .03)],
    'k': [((0, 1.436, -.012), (.117, .121, .124), 0), ((0, 1.350, .016), (.102, .102, .088), .035), ((0, 1.258, .058), (.028, .024, .030), .05), ((.053, 1.300, .050), (.042, .038, .038), .035)],
}
def lump(P, c, r): q = (P - A(*c)) / A(*r); k = np.linalg.norm(q, axis=-1); return (k - 1) * min(r) * .5 + (k - 1) * np.linalg.norm((P - A(*c)), axis=-1) / np.maximum(k, 1e-6) * .5
def field(P, who, nose=True):
    P = np.c_[np.abs(P[:, 0]), P[:, 1:]]; d = None
    for c, r, k in LUMPS[who]:
        q = lump(P, c, r); d = q if d is None else (lambda h: q * h + d * (1 - h) - k * h * (1 - h))(np.clip(.5 + .5 * (d - q) / k, 0, 1))
    if nose: # a small nose with a bridge, and the hollow of the eyes
        n = lump(P, (0, 1.306, .100), (.011, .012, .016) if who != 'k' else (.010, .010, .012)); h = np.clip(.5 + .5 * (d - n) / .014, 0, 1); d = n * h + d * (1 - h) - .014 * h * (1 - h); d = d + .0045 * np.exp(-(((P[:, 0] - .046) / .026) ** 2 + ((P[:, 1] - EYE) / .022) ** 2)) * (P[:, 2] > 0)
    return d
def hit(U, who, nose=True, o=MID):
    """how far from the middle of the head its skin is, in the directions U"""
    a, b = np.zeros(len(U)), np.full(len(U), .3)
    for _ in range(26): m = (a + b) / 2; i = field(o + U * m[:, None], who, nose) < 0; a, b = np.where(i, m, a), np.where(i, b, m)
    return a
def slope(P, who): e = .004; return unit(np.stack([field(P + A(*(e if i == j else 0 for j in range(3))), who, False) - field(P - A(*(e if i == j else 0 for j in range(3))), who, False) for i in range(3)], -1))
def face_uv(P, t): return TILE[t](.5 + P[:, 0] / .25, (1.505 - P[:, 1]) / .29)
def head(who, lo):
    p = Part(); m, rows = (12, 9) if lo else (22, 15); a = np.linspace(-1, 1, m + 1); a = np.sign(a) * np.abs(a) ** 1.22 * math.pi; t = np.linspace(0, 1, rows); e = np.interp(t, [0, .25, .5, .8, 1], [-1.5, -.86, -.20, .42, 1.5]) # more points in front
    U = np.stack([np.cos(e)[:, None] * np.sin(a), np.repeat(np.sin(e)[:, None], m + 1, 1), np.cos(e)[:, None] * np.cos(a)], -1); u = U.reshape(-1, 3); P = MID + u * hit(u, who)[:, None]; V, F, _, _ = loft(P.reshape(rows, m + 1, 3)); back = V[:, 2] < .0
    uv = face_uv(V, f'face_{who}'); uv[back] = face_uv(np.c_[np.sign(V[back, 0]) * .115, V[back, 1:]], f'face_{who}'); N = unit(slope(V, who) + A(0, 0, .15)); p.add(V, F, uv, only('head'), 'skin', 'skin', N)
    nk = .043 if who == 'f' else .054 if who == 'm' else .041; R = np.stack([ring((0, y, z), r, r, r * -1, 7 if lo else 10, 2) for y, z, r in ((1.165, -.014, nk * 1.35), (1.2, -.012, nk * 1.02), (1.275, -.006, nk))])
    V, F, a, b = loft(R); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), lambda V: (lambda k: dict(chest=1 - k, head=k))(step(1.17, 1.25, V[:, 1])), 'skin', 'skin')
    if not lo:
        for s in (1, -1): # ears
            c = A(.106 * s, 1.342, -.004); R = np.stack([ring((0, 0, 0), .0 + r, r * .62, r * -.62, 6, 2) for r in (.021, .023, .008)]); Q = np.stack([np.stack([c[0] + np.full(7, x) * s, c[1] + R[i, :, 0] * 1.25, c[2] - .004 * i + R[i, :, 2] * s * -1], -1) for i, x in enumerate((-.012, .010, .015))]); V, F, _, _ = loft(Q, (False, True)); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), only('head'), 'skin', 'skin')
    return p
def on_face(X, Y, who, up=.0016): # from the front onto the face
    n = len(X); a, b = np.full(n, .0), np.full(n, .2)
    for _ in range(24): m = (a + b) / 2; i = field(np.c_[X, Y, m], who, False) < 0; a, b = np.where(i, m, a), np.where(i, b, m)
    P = np.c_[X, Y, a]; N = slope(P, who); return P + N * up, N
def patch(p, who, X, Y, F, uv, bone, kind='own', up=.0016): P, N = on_face(np.asarray(X), np.asarray(Y), who, up); P[:, 2] = np.maximum(P[:, 2], on_face(np.zeros(1), A(EYE), who)[0][0, 2] - .03); p.add(P, F, uv, only(bone), kind, 'cloth', unit(N + A(0, .15, .4)))
def features(who, lo):
    """eyes, happy eyes, brows, two mouths: small shapes on the face, each on its own bone. The eyes take their picture from cell 0, crowd.js moves them to another colour"""
    p = Part(); w, h = dict(f=(.0265, .0245), m=(.0235, .0185), k=(.0270, .0275))[who]; dx = .0465 if who != 'k' else .049; ey = EYE - (.003 if who == 'k' else 0); n = 8 if lo else 14; t = np.linspace(0, TAU, n, endpoint=False)
    for s in (1, -1):
        c, k = np.cos(t), np.sin(t); x = np.sign(c) * np.abs(c) ** .86 * w; y = np.where(k > 0, np.abs(k) ** .74, -np.abs(k) ** .92 * .92) * h + c * h * .10; X, Y = np.r_[0, x] , np.r_[0, y]; F = [(0, i + 1, (i + 1) % n + 1) if s > 0 else (0, (i + 1) % n + 1, i + 1) for i in range(n)]
        patch(p, who, dx * s + X * s, ey + Y, F, TILE['eye0' if who != 'm' else 'eye4'](.5 + X / w * .47, .5 - Y / h * .43), 'eyes', up=.0019)
        def strip(X, Y, T, bone, kind, uv, up=.002): # a painted stroke: middle line and thickness
            m = len(X); X2, Y2 = np.r_[X, X], np.r_[Y + T, Y - T]; F = [q for i in range(m - 1) for q in ((i, i + m, i + 1), (i + 1, i + m, i + m + 1))]; F = [(a, b, c) if s > 0 else (a, c, b) for a, b, c in F]; patch(p, who, np.asarray(X2) * s + dx * s, Y2, F, np.tile(TILE[uv](.5, .5), (2 * m, 1)), bone, kind, up)
        q = np.linspace(-1, 1, 5 if lo else 8); strip(q * w * .98, ey - .004 + h * .62 * (1 - q * q) - .002, .0028 * (1.05 - np.abs(q)) + .0007, 'joy', 'own', 'dark')
        q = np.linspace(-1, 1, 3 if lo else 6); th = (.0024 if who == 'f' else .0040 if who == 'm' else .0022) * (1.15 - np.abs(q - (-.4)) * .6); strip(q * w * 1.02 + .001, EYE + h + (.0155 if who != 'm' else .0145) + .0045 * (1 - q * q) + q * (.0005 if who != 'm' else .002), np.maximum(th, .0007), 'brow', 'hair', 'white', .0026)
    s = 1; dx = 0; mw = .021 if who != 'k' else .018; q = np.linspace(-1, 1, 5 if lo else 9); my = MOUTH + (.006 if who == 'k' else 0); strip(q * mw, my + .0062 * q * q - .001, .0017 * (1.1 - np.abs(q)) + .0006, 'smile', 'own', 'mouth3', .0022)
    n = 6 if lo else 12; t = np.linspace(0, TAU, n, endpoint=False); x, y = np.cos(t) * mw * .86, np.where(np.sin(t) > 0, np.sin(t) * .0035, np.sin(t) * .0165); X, Y = np.r_[0, x], np.r_[-.004, y]; patch(p, who, X, my + .004 + Y, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], TILE['mouth0'](.5 + X / mw * .5, .20 - Y / .0165 * .72), 'talk', up=.0024)
    return p

# ------------------------------------------------------------------ hair: from the crown down along the head, and further down when it is long
def hair(who, style, lo):
    p = Part(); S = dict(cols=26, rows=6, thick=.017, clump=.35, zig=.16, front=.62, side=1.45, back=1.95, sweep=.0, drop=0., droop=(2.2, 3.2), flare=.0, start=0., curl=0., top=.0, lean=-.10); S.update(STYLES[style]); n = S['cols'] // (2 if lo else 1); n += n % 2; rows = max(3, S['rows'] - (2 if lo else 0)) + (3 if S['drop'] and not lo else 1 if S['drop'] else 0)
    a = np.linspace(-math.pi, math.pi, n + 1); a = a - .16 * np.sin(a * 2) * (S['front'] < 1.36); f = np.abs(a) / math.pi # denser in front
    end = np.interp(f, [0, .20, .36, .50, .66, 1], [S['front'], S['front'] * 1.10 + .02, (S['front'] + S['side']) / 2 + S.get('temple', .12), S['side'], (S['side'] + S['back']) / 2 + .1, S['back']]); odd = np.arange(n + 1) % 2; end = end - S['zig'] * odd * (1 if S['zig'] < .3 else 1)
    long = step(*[q / math.pi for q in S['droop']], np.abs(a)) if S['drop'] else np.zeros(n + 1); axis = unit(A(0, 1, S['lean'])); q0 = unit(np.cross(A(1, 0, 0), axis)); H, UV = [], []
    for r in range(rows):
        t = r / (rows - 1); th = a + S['sweep'] * t * np.cos(a * .5) ** 2; ext = None
        if S['drop']: k = min(1, t / .55); ext = max(0, (t - .55) / .45)
        else: k = t
        phi = S['start'] + (end - S['start']) * k ** .92; phi = np.maximum(phi, .03 + S['start']); U = np.cos(phi)[:, None] * axis + np.sin(phi)[:, None] * (np.sin(th)[:, None] * A(1, 0, 0) + np.cos(th)[:, None] * q0)
        R = hit(U, who, False); bulk = S['thick'] * (.75 + .5 * math.sin(math.pi * min(1, k * .8 + .1))) * (1 - .30 * S['clump'] * odd * 2 * k) + S['top'] * math.exp(-(phi.mean() / .7) ** 2)
        if S['curl']: bulk = bulk + S['curl'] * np.sin(a * 9 + r * 2.4) * np.sin(r * 1.9 + a * 4)
        if S['side'] > 1.55: bulk = bulk + .013 * np.exp(-((np.abs(a) - 1.62) / .30) ** 2) * step(.45, .75, k)
        P = MID + U * (R + bulk)[:, None]
        if ext: d = S['drop'] * long * ext; o = unit(np.c_[P[:, 0], np.zeros(n + 1), P[:, 2] + .02]); P = P - A(0, 1, 0) * (d * (1 - .08 * odd))[:, None] + o * (S['flare'] * ext * long - .012 * ext * odd * long)[:, None]; P[:, 2] = np.where(P[:, 1] < 1.2, np.minimum(P[:, 2], np.where(np.abs(P[:, 0]) < .13, -.085, P[:, 2])), P[:, 2]) if S.get('behind') else P[:, 2]
        H.append(P); UV.append(np.c_[np.linspace(0, 1, n + 1) * 3 % 1.0001, np.full(n + 1, t)])
    P = H[-1]; o = MID + (P - MID) * (1 - (S['thick'] * .95 / np.linalg.norm(P - MID, axis=1)))[:, None]; o[:, 1] += .004; H.append(o); UV.append(UV[-1] * A(1, 0) + A(0, 1)); G = np.stack(H[::-1]); V, F, _, _ = loft(G); uv = np.concatenate(UV[::-1]); u = np.abs((np.tile(np.linspace(0, 1, n + 1), len(H)) * (n / 4)) % 2 - 1)
    p.add(V, F, TILE['hair'](u, uv[:, 1]), (lambda V: (lambda k: dict(head=1 - k * .5, chest=k * .5))(step(1.24, 1.10, V[:, 1]))) if S['drop'] else only('head'), 'hair', 'shine')
    for kind, *q in S.get('more', ()): # a tail, a knot, a bow
        if kind == 'ball': c, r = A(*q[0]), q[1]; m = 6 if lo else 9; R = np.stack([ring((c[0], c[1] + math.sin(e) * r, c[2]), math.cos(e) * r * 1.06, math.cos(e) * r, -math.cos(e) * r, m, 2) for e in np.linspace(-1.45, 1.45, 4 if lo else 6)]); V, F, u, v = loft(R); p.add(V, F, TILE['hair'](u, v), only('head'), 'hair', 'shine')
        if kind == 'tail': pts, r, b = np.array(q[0], float), q[1], q[2]; m = 5 if lo else 7; t = np.linspace(0, 1, 4 if lo else 7); s = np.linspace(0, 1, len(pts)); path = np.stack([np.interp(t, s, pts[:, i]) for i in range(3)], -1); V, F, u, v = loft(tube(path, np.interp(t, [0, .12, .45, .8, 1], [r * .55, r * .8, r, r * .72, r * .12]), m, up=A(0, .2, 1)), (True, True)); p.add(V, F, TILE['hair'](np.abs(u * 2 - 1), v), only(b), 'hair', 'shine')
        if kind == 'band': c, r = A(*q[0]), q[1]; V, F, u, v = loft(tube(np.array([c - A(*q[2]) * .009, c + A(*q[2]) * .009]), r, 5 if lo else 8), (True, True)); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), only('head'), 'trim')
    return p
STYLES = {
    'short': dict(front=1.04, side=1.42, back=1.92, thick=.018, zig=.17, sweep=.35, top=.008, clump=.5), # a man, combed to the side
    'crop': dict(front=1.06, side=1.42, back=1.80, thick=.011, zig=.07, cols=22, rows=5, clump=.3),
    'messy': dict(front=1.24, side=1.5, back=2.02, thick=.026, zig=.28, sweep=-.25, clump=.8, top=.012),
    'grey': dict(front=0.92, side=1.42, back=1.90, thick=.013, zig=.08, sweep=.5, cols=22, rows=5, top=.006),
    'bald': dict(start=1.05, front=1.06, side=1.34, back=1.92, thick=.012, zig=.05, cols=20, rows=4, temple=.0),
    'bob': dict(front=1.3, side=1.62, back=2.0, thick=.021, zig=.10, drop=.075, droop=(1.15, 1.55), flare=.012, clump=.35, cols=28),
    'long': dict(front=1.06, side=1.6, back=1.85, thick=.020, zig=.10, drop=.235, droop=(1.45, 1.95), flare=.004, sweep=.12, behind=True, cols=28, temple=.02),
    'tail': dict(front=1.1, side=1.5, back=1.95, thick=.015, zig=.10, sweep=.22, more=[('tail', [(0, 1.475, -.122), (0, 1.50, -.175), (0, 1.43, -.212), (0, 1.32, -.20), (0, 1.20, -.175)], .036, 'tail'), ('band', (0, 1.482, -.140), .021, (0, .35, -.94))]),
    'bun': dict(front=1.0, side=1.5, back=1.95, thick=.014, zig=.06, sweep=-.3, more=[('ball', (0, 1.525, -.105), .046)]),
    'pigs': dict(front=1.24, side=1.5, back=1.95, thick=.017, zig=.13, more=[('tail', [(s * .105, 1.455, -.045), (s * .15, 1.465, -.055), (s * .178, 1.40, -.055), (s * .172, 1.31, -.045)], .029, 'head') for s in (1, -1)] + [('band', (s * .118, 1.458, -.048), .018, (s * .96, .2, 0)) for s in (1, -1)]),
    'bowl': dict(front=1.34, side=1.52, back=1.90, thick=.022, zig=.09, clump=.3, cols=26),
    'curls': dict(front=1.1, side=1.58, back=2.0, thick=.036, zig=.12, curl=.0085, cols=30, rows=8, clump=.0, top=.012),
    'pixie': dict(front=1.2, side=1.5, back=1.98, thick=.020, zig=.2, sweep=.4, clump=.6, top=.006),
}
def scarf(who, lo):
    """a head scarf, close round the face and loose over the shoulders"""
    p = Part(); n, rows = (14, 5) if lo else (26, 9); a = np.linspace(-math.pi, math.pi, n + 1); f = np.abs(a) / math.pi; end = np.interp(f, [0, .16, .27, .35, .45, 1], [.92, .98, 1.16, 1.62, 2.1, 2.15]); axis = unit(A(0, 1, -.10)); q0 = unit(np.cross(A(1, 0, 0), axis)); H = []
    for r in range(rows): t = r / (rows - 1); phi = np.maximum(.03, end * t); U = np.cos(phi)[:, None] * axis + np.sin(phi)[:, None] * (np.sin(a)[:, None] * A(1, 0, 0) + np.cos(a)[:, None] * q0); H.append(MID + U * (hit(U, who, False) + .009 + .006 * math.sin(t * 3) + .016 * np.exp(-((np.abs(a) - 1.62) / .34) ** 2) * step(.35, .7, t))[:, None])
    H.append(MID + (H[-1] - MID) * .95); V, F, u, v = loft(np.stack(H[::-1])); p.add(V, F, TILE['knit'](u, v * .6), only('head'), 'trim')
    T = [(1.120, .118, .104, -.104), (1.150, .112, .098, -.100), (1.185, .080, .084, -.082), (1.225, .070, .088, -.078), (1.262, .078, .084, -.090), (1.305, .102, .064, -.104)]; R = np.stack([ring((0, y - .012 * (i == 0), 0), w, f_, b_, 9 if lo else 16, 2.1) for i, (y, w, f_, b_) in enumerate(T)]); V, F, u, v = loft(R); p.add(V, F, TILE['knit'](u, 1 - v), lambda V: (lambda k: dict(chest=1 - k, head=k))(step(1.18, 1.29, V[:, 1])), 'trim'); return p
def glasses(lo):
    p = Part(); 
    for s in (1, -1):
        n = 8 if lo else 12; t = np.linspace(0, TAU, n + 1); X, Y = s * .0475 + np.cos(t) * .031, EYE - .004 + np.sin(t) * .027; X2, Y2 = s * .0475 + np.cos(t) * .0275, EYE - .004 + np.sin(t) * .0235; P = np.c_[np.r_[X, X2], np.r_[Y, Y2], np.r_[X * 0, X2 * 0] + .1085 - np.abs(np.r_[X, X2] - s * .0475) * .15]; F = [q for i in range(n) for q in ((i, i + 1, i + n + 1), (i + 1, i + n + 2, i + n + 1))]; p.add(P, F, np.tile(TILE['dark'](.5, .5), (len(P), 1)), only('head'), 'own')
        a, b = A(s * .078, EYE + .004, .096), A(s * .112, EYE + .002, -.005); P = np.stack([a + A(0, .003, 0), a - A(0, .003, 0), b + A(0, .003, 0), b - A(0, .003, 0)]); p.add(P, [(0, 1, 2), (2, 1, 3)] if s < 0 else [(0, 2, 1), (2, 3, 1)], np.tile(TILE['dark'](.5, .5), (4, 1)), only('head'), 'own')
    P = np.array([(-.017, EYE + .006, .111), (-.017, EYE + .001, .111), (.017, EYE + .006, .111), (.017, EYE + .001, .111)]); p.add(P, [(0, 1, 2), (2, 1, 3)], np.tile(TILE['dark'](.5, .5), (4, 1)), only('head'), 'own'); return p
def beard(lo):
    """along the jaw, over the skin of a man"""
    p = Part(); n, r = (8, 3) if lo else (14, 5); a = np.linspace(-1.5, 1.5, n + 1); top = np.interp(np.abs(a), [0, .30, .42, .8, 1.5], [-1.10, -1.06, -.90, -.72, -.32]); G = [] # from under the chin up
    for i in range(r): t = i / (r - 1); e = -1.32 + (top + 1.32) * t; U = np.stack([np.cos(e) * np.sin(a), np.sin(e), np.cos(e) * np.cos(a)], -1); G.append(MID + U * (hit(U, 'm', False) + (.010 * (1 - t ** 3) - .001))[:, None])
    V, F, u, v = loft(np.stack(G)); p.add(V, F, TILE['hair'](np.abs(u * 6 % 2 - 1), v * .5 + .4), only('head'), 'hair', 'shine')
    q = np.linspace(-1, 1, 7); m = len(q); X, Y, T = q * .027, MOUTH + .0155 - .010 * q * q, .0042 * (1.1 - np.abs(q)); patch(p, 'm', np.r_[X, X], np.r_[Y + T, Y - T], [w for i in range(m - 1) for w in ((i, i + m, i + 1), (i + 1, i + m, i + m + 1))], np.tile(TILE['hair'](.4, .6), (2 * m, 1)), 'head', 'hair', .004); return p

# ------------------------------------------------------------------ clothes
TORSO = { # y, half width, front, back
    'f': [(.790, .121, .092, -.104), (.860, .123, .090, -.106), (.920, .106, .082, -.088), (.975, .094, .078, -.076), (1.030, .102, .088, -.077), (1.075, .112, .106, -.080), (1.110, .117, .101, -.082), (1.150, .115, .078, -.078), (1.178, .088, .057, -.068), (1.200, .052, .046, -.056)],
    'm': [(.790, .124, .095, -.102), (.860, .125, .095, -.103), (.920, .118, .094, -.094), (.975, .117, .094, -.088), (1.030, .124, .098, -.090), (1.075, .135, .103, -.094), (1.110, .142, .101, -.096), (1.150, .138, .080, -.090), (1.178, .104, .060, -.076), (1.200, .061, .050, -.062)],
}
def torso(p, who, tile, lo, hem=.800, off=.006, seg=None, rows=None):
    seg = seg or (9 if lo else 16); ys = np.array([1.200, 1.178, 1.150, 1.110, 1.060, .985, .920, .860, hem] if not lo else [1.200, 1.165, 1.10, .985, .87, hem])[::-1]; T = grow(TORSO[who], ys); R = np.stack([ring((0, y, 0), w + off, f + off, b - off, seg, 2.35 if y < 1.16 else 2.1) for y, (w, f, b) in zip(ys, T)]); R[-1, :, 1] += np.where(R[-1, :, 2] > 0, -.012, .006) # lower in front, at the neck
    lip = R[:1].copy(); lip[..., 0] *= .93; lip[..., 2] *= .93; lip[..., 1] += .012; V, F, u, v = loft(np.concatenate([lip, R])); y = V[:, 1]; p.add(V, F, TILE[tile](u, (1.205 - y) / (1.205 - .79)), w_body, 'top')
def sleeves(p, who, tile, lo, to, off=0., cuff=None):
    r = A(.049, .046, .042, .037, .031) if who == 'f' else A(.056, .053, .048, .042, .034); L = .426; seg = 6 if lo else 10
    for s, m in (('l', 1), ('r', -1)):
        ts = np.array([-.038, -.031, -.014, .018, .055, .10, .19, .222, .255, .34, L] if not lo else [-.034, -.012, .045, .15, .222, .29, L]); ts = np.r_[ts[ts < to - .02], to]; ts = np.unique(np.round(ts, 4)); P = np.array([S0 + D * t for t in ts]) * A(m, 1, 1); rr = np.interp(ts, [0, .10, .22, .33, .426], r) + off + (.008 if to < .3 else 0) * step(.02, to, ts); b = .041 if who == 'f' else .045; i = ts < .03; rr[i] = np.where(ts[i] < 0, np.sqrt(np.maximum(b * b - np.minimum(ts[i], 0) ** 2, 1e-5)), b * 1.02) + off * .6
        R = tube(P, rr, seg, up=A(0, 0, 1)); q = R[-1:] * 1; q = P[-1] + (q - P[-1]) * .82; q = q - A(D[0] * m, D[1], 0) * .008; V, F, u, v = loft(np.concatenate([R, q]) [::-1] if False else np.concatenate([R, q])); F = F[:, ::-1] if flipped(V, F, P) else F
        t = ((V - S0 * A(m, 1, 1)) @ A(D[0] * m, D[1], 0)) / L; p.add(V, F, TILE[tile](.04 + np.abs(u * 2 - 1) * .24, .42 + t * .5), w_arm(s), 'top')
        if cuff: k = np.array([to - cuff, to + .004]); V, F, u, v = loft(tube(np.array([S0 + D * t for t in k]) * A(m, 1, 1), np.interp(k, [0, .10, .22, .33, .426], r) + off + .005, seg)); F = F[:, ::-1] if flipped(V, F, P) else F; p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), w_arm(s), 'trim')
def flipped(V, F, path): # do the triangles look at the path instead of away from it?
    c = V[F].mean(1); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); a, b = path[0], path[-1]; t = np.clip(((c - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return (n * (c - (a + t[:, None] * (b - a)))).sum() < 0
def collar(p, who, lo, kind='trim'):
    r = .058 if who == 'f' else .068; seg = 8 if lo else 14; R = np.stack([ring((0, y, -.004), w, f, -b, seg, 2) for y, w, f, b in ((1.186, r * 1.14, r * 1.02, r * 1.06), (1.216, r * .92, r * .86, r * .94), (1.214, r * .84, r * .78, r * .86))]); R[:, :, 1] -= np.maximum(0, R[:, :, 2] / r) ** 2 * .020; V, F, u, v = loft(R); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), w_body, kind)
    if not lo: # two points
        for s in (1, -1): P = np.array([(s * .010, 1.183, r * .90), (s * .046, 1.196, r * .58), (s * .044, 1.155, r * 1.36), (s * .018, 1.146, r * 1.56)]); p.add(P, [(0, 1, 2), (0, 2, 3)] if s < 0 else [(0, 2, 1), (0, 3, 2)], np.tile(TILE['white'](.5, .5), (4, 1)), w_body, kind)
def arms(who, lo, frm):
    """what is bare of the arms, and the hands"""
    p = Part(); k = 1 if who == 'f' else 1.16 if who == 'm' else .96; seg = 5 if lo else 8
    for s, m in (('l', 1), ('r', -1)):
        M = A(m, 1, 1); ts = np.array([frm, .16, .222, .28, .35, .426, .436]) if not lo else np.array([frm, .222, .33, .436]); ts = np.unique(ts[ts >= frm]); P = np.array([S0 + D * t for t in ts]) * M; R = tube(P, np.interp(ts, [0, .12, .222, .29, .426], A(.036, .032, .0285, .031, .021)) * k, seg); V, F, u, v = loft(R); F = F[:, ::-1] if flipped(V, F, P) else F; p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), w_arm(s), 'skin', 'skin')
        n0 = A(-.766, -.643, 0); rows = [(0, .021, .017, 0), (.030, .031, .0165, .0), (.066, .036, .0150, .002), (.094, .0345, .0125, .008), (.122, .030, .0105, .019), (.140, .019, .0075, .029)]; rows = rows if not lo else rows[::2] + rows[-1:]; G = [] # palm and fingers: how far, how broad, how thick, how curled
        for t, b, h, c in rows: a = np.linspace(0, TAU, seg + 1); o = W0 + D * t + n0 * c; G.append(np.stack([o + A(0, 0, 1) * (math.sin(q) * b * k) + n0 * (math.cos(q) * h * k) for q in a]))
        V, F, u, v = loft(np.stack(G), (False, True)); V = V * M; P = np.array([W0, W0 + D * .14]) * M; F = F[:, ::-1] if flipped(V, F, P) else F; z = (V[:, 2] - W0[2]) / (.036 * k) * .5 + .5; p.add(V, F, TILE['hand'](z, ((V * M - W0) @ D) / .15), (lambda V, s=s, M=M: (lambda k: {'ha' + s: 1 - k, 'fi' + s: k})(step(.040, .082, (V * M - W0) @ D))), 'skin', 'skin')
        a = W0 + D * .018 + A(0, 0, .018); path = np.array([a, a + D * .024 + A(0, 0, .017) + n0 * .008, a + D * .050 + A(0, 0, .020) + n0 * .019]) * M; V, F, u, v = loft(tube(path, A(.0125, .0115, .0070) * k, 4 if lo else 6, up=n0 * M), (False, True)); F = F[:, ::-1] if flipped(V, F, path) else F; p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), only('ha' + s), 'skin', 'skin')
    return p
def top(who, kind, lo):
    p = Part()
    if kind == 'tee': torso(p, who, 'tee', lo); sleeves(p, who, 'tee', lo, .135)
    if kind == 'stripe': torso(p, who, 'stripe', lo); sleeves(p, who, 'stripe', lo, .15)
    if kind == 'shirt': torso(p, who, 'shirt', lo, hem=.812); sleeves(p, who, 'shirt', lo, .41, cuff=.03); collar(p, who, lo, 'top')
    if kind == 'rolled': torso(p, who, 'shirt', lo, hem=.812); sleeves(p, who, 'shirt', lo, .20, off=.002, cuff=.034); collar(p, who, lo, 'trim')
    if kind == 'knit': torso(p, who, 'knit', lo, off=.013); sleeves(p, who, 'knit', lo, .405, off=.006); collar(p, who, True, 'trim')
    if kind == 'hood':
        torso(p, who, 'hood', lo, off=.016); sleeves(p, who, 'knit', lo, .405, off=.009); T = [(1.150, .098, .040, -.112), (1.185, .092, .052, -.128), (1.222, .082, .058, -.118), (1.215, .068, .044, -.092)]; V, F, u, v = loft(np.stack([ring((0, y, 0), w, f, b, 8 if lo else 14, 2.1) for y, w, f, b in T])); p.add(V, F, TILE['knit'](u, v), w_body, 'top')
    if kind == 'dress': torso(p, who, 'flower', lo, hem=.86, off=.007); sleeves(p, who, 'flower', lo, .115, off=.004); skirt(p, lo, 'flower', 'top', .55, .170)
    if kind == 'chef': torso(p, who, 'chef', lo, off=.010, hem=.76); sleeves(p, who, 'tee', lo, .41, off=.005, cuff=.04); collar(p, who, True, 'top')
    return p
def skirt(p, lo, tile, kind, y1, wide):
    ys = np.linspace(y1, .90, 5 if lo else 7); f = (ys[-1] - ys) / (ys[-1] - y1); base = grow(TORSO['f'], np.maximum(ys, .86)); n = 10 if lo else 20; a = np.linspace(0, TAU, n + 1); R = np.stack([ring((0, y, 0), w + .012 + (wide - .125) * t ** .8, fr + .012 + (wide - .11) * t ** .8 * .35, b * (1 - .42 * t) - .008, n, 2.05) * (1 + .035 * t * np.cos(a * n / 2 * .5)[:, None] * A(1, 0, 1)) for y, t, (w, fr, b) in zip(ys, f, base)]); q = R[:1] * A(.94, 1, .94) + A(0, .02, 0); V, F, u, v = loft(np.concatenate([q, R])); p.add(V, F, TILE[tile](u, np.clip(1 - v, 0, 1)), w_skirt, kind)
def legs(who, kind, lo):
    p = Part(); m = who == 'm'; seg = 6 if lo else 10; to = .105 if kind == 'long' else .40 if kind == 'short' else .60; T = [(1.00, .110 if m else .092, .088 if m else .074, -.084 if m else -.074), (.920, .114 if m else .104, .088 if m else .080, -.090), (.860, .121, .087, -.100), (.800, .119, .082, -.098), (.765, .098, .066, -.086)]
    if kind not in ('bare', 'nude'):
        V, F, u, v = loft(np.stack([ring((0, y, 0), w, f, b, 9 if lo else 14, 2.3) for y, w, f, b in T[::-1]]), (True, False)); p.add(V, F, TILE['legs'](u, .22 - v * .2), lambda V: (lambda k: {'hips': k, 'thl': (1 - k) * step(-.03, .03, V[:, 0]), 'thr': (1 - k) * step(.03, -.03, V[:, 0])})(step(.75, .83, V[:, 1])), 'legs')
    for s, q in (('l', 1), ('r', -1)):
        M = A(q, 1, 1); ys = np.array([.845, .80, .70, .58, .50, .458, .41, .30, .19, .075]) if not lo else np.array([.845, .72, .52, .458, .39, .22, .075]); C = np.stack([np.interp(-ys, [-.845, -.458, -.086], [a[i] for a in (H0 - A(.012, 0, 0), K0, F0 + A(0, 0, .006))]) for i in range(3)], -1) * M
        fat = 1.08 if m else 1.; r = np.interp(-ys, [-.845, -.70, -.50, -.458, -.36, -.19, -.075], A(.070, .068, .053, .050, .050, .043, .043)) * fat
        if kind in ('bare', 'nude') or to > .2: # skin under shorts or a skirt
            i = ys <= to + .12; V, F, u, v = loft(tube(C[i], np.interp(-ys[i], [-.70, -.50, -.458, -.34, -.075], A(.056, .044, .040, .042, .025)), seg)); F = F[:, ::-1] if flipped(V, F, C[i]) else F; p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), w_leg(s), 'skin', 'skin')
        if kind not in ('bare', 'nude'): i = ys > to + .01; P = np.r_[C[i], [A(*[np.interp(-to, -ys, C[:, j]) for j in range(3)])]] if kind != 'long' else C; rr = np.r_[r[i], [np.interp(-to, -ys, r) * 1.12]] if kind != 'long' else r; R = tube(P, rr, seg); e = P[-1] + (R[-1:] - P[-1]) * .8 + A(0, .012, 0); V, F, u, v = loft(np.concatenate([R, e])); F = F[:, ::-1] if flipped(V, F, P) else F; p.add(V, F, TILE['legs'](u, .22 + (.845 - V[:, 1]) / .80 * .76), w_leg(s), 'legs')
        # shoe: from heel to toe
        o = F0 * M; zs = [(-.052, .024, .062), (-.030, .034, .092), (.010, .036, .090), (.055, .039, .060), (.100, .037, .046), (.128, .022, .036)]; zs = zs if not lo else zs[::2] + zs[-1:]; G = np.stack([np.stack([np.stack([o[0] + q * .004 + math.sin(a) * w, .004 + h * .5 + (math.copysign(abs(math.cos(a)) ** .7, math.cos(a))) * h * .5, o[2] + z]) for a in np.linspace(0, TAU, (5 if lo else 8) + 1)]) for z, w, h in zs]); V, F, u, v = loft(G, (True, True)); P = np.array([o + A(0, -.045, -.05), o + A(0, -.05, .13)]); F = F[:, ::-1] if flipped(V, F, P) else F; p.add(V, F, np.where((V[:, 1] < .018)[:, None], TILE['white'](.5, .5), TILE['white'](.5, .5)), only('ft' + s), 'shoes')
    if kind == 'bare': skirt(p, lo, 'legs', 'legs', .545, .165)
    return p
def apron(lo):
    """the short apron of a server: a sheet before the lap, with a band round the waist"""
    p = Part(); n, r = (5, 4) if lo else (9, 6); a = np.linspace(-1.35, 1.35, n + 1); ys = np.linspace(.60, .925, r); T = grow(TORSO['m'], np.maximum(ys, .86)); G = np.stack([np.stack([np.sin(a) * (w + .016 + (.925 - y) * .05), np.full(n + 1, y), np.cos(a) * (f + .018 + (.925 - y) * .08)], -1) for y, (w, f, b) in zip(ys, T)]); V, F, u, v = loft(G); p.add(V, F, TILE['legs'](u, .3 + (1 - v) * .5), w_skirt, 'apron')
    V, F, u, v = loft(np.stack([ring((0, y, 0), .131, .110, -.106, 9 if lo else 16, 2.3) for y in (.905, .940)])); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), w_body, 'apron'); return p
def toque(lo):
    p = Part(); n = 10 if lo else 18; a = np.linspace(0, TAU, n + 1); R = [ring((0, y, z), w, w * 1.05, -w * 1.05, n, 2) for y, z, w in ((1.475, -.012, .121), (1.555, -.020, .119), (1.60, -.026, .136), (1.655, -.034, .142), (1.69, -.036, .118), (1.70, -.036, .05))]; R = [r_ if i < 2 else r_ * A(1, 1, 1) + (r_ - r_.mean(0)) * (.035 * np.cos(a * n / 2))[:, None] for i, r_ in enumerate(R)]; V, F, u, v = loft(np.stack(R), (False, True)); p.add(V, F, np.tile(TILE['white'](.5, .5), (len(V), 1)), only('head'), 'own'); return p

# ------------------------------------------------------------------ what they hold. pr, gl (right) and pl (left): the middle of the fist. At rest the fingers
# point along D, the thumb to +z and the palm looks at PALM: a glass stands along the thumb, a bowl and a tray lie on the palm, sticks hang down.
PALM = A(-.766, -.643, 0)
THINGS = ('sticks', 'fork', 'glass', 'cup', 'bowl', 'tray', 'plate', 'bat', 'pan', 'towel')
def thing(name, lo):
    p = Part(); seg = 6 if lo else 12; bone = {'tray': 'pl', 'bowl': 'pl', 'towel': 'pl', 'glass': 'gl', 'cup': 'gl', 'plate': 'dish'}.get(name, 'pr'); at = BONES[B[bone]][2].copy(); X, Y, Z_ = np.eye(3)
    if bone == 'gl': X, Y, Z_ = A(1, 0, 0), A(0, 0, 1), A(0, -1, 0); at = at + mir(PALM) * .042
    if bone == 'pl': Y = PALM; Z_ = A(0, 0, 1); X = np.cross(Y, Z_); at = at + PALM * .030
    turn = lambda V: at + V @ np.stack([X, Y, Z_])
    def put(V, F, tile, made='cloth', kind='own'): p.add(turn(np.asarray(V, float)), F, np.tile(TILE[tile](.5, .5), (len(V), 1)), only(bone), kind, made)
    def lathe(prof, tile, made='cloth', c=(0, 0, 0), kind='own'): V, F, u, v = loft(np.stack([ring((c[0], c[1] + y, c[2]), r, r, -r, seg, 2) for y, r in prof])); put(V, F, tile, made, kind)
    def rod(a, b, r, tile, made='cloth', n=4): V, F, u, v = loft(tube(np.array([A(*a), (A(*a) + A(*b)) / 2, A(*b)]), r, n), (True, True)); put(V, F if not flipped(V, F, np.array([A(*a), A(*b)])) else F[:, ::-1], tile, made)
    if name == 'sticks': [rod((.0035 * k, .085, 0), (.0015 * k, -.125, 0), A(.0034, .0030, .0018), 'wood') for k in (-1, 1)]
    if name == 'fork': rod((0, .07, 0), (0, -.075, .003), A(.0042, .003, .0026), 'glass', 'shine'); P = [(-.010, -.072, .003), (.010, -.072, .003), (-.0095, -.125, .008), (.0095, -.125, .008)]; put(P + P, [(0, 2, 1), (1, 2, 3), (4, 5, 6), (5, 7, 6)], 'glass', 'shine')
    if name == 'glass': lathe([(-.050, .001), (-.050, .026), (.050, .031), (.050, .028), (.024, .027), (.022, .001)], 'glass', 'shine'); lathe([(-.044, .0268), (.020, .0303)], 'food')
    if name == 'cup': lathe([(-.030, .001), (-.030, .018), (.0, .030), (.024, .033), (.024, .030), (.008, .026), (.006, .001)], 'white')
    if name == 'bowl': lathe([(.0, .001), (.0, .026), (.028, .052), (.052, .062), (.052, .057), (.034, .048), (.036, .001)], 'white'); lathe([(.038, .049), (.050, .030), (.054, .001)], 'white')
    if name == 'tray':
        lathe([(-.004, .001), (-.004, .165), (.012, .178), (.012, .172), (.003, .162), (.003, .001)], 'dark')
        for x, z, r in ((-.065, .02, .078), (.085, .045, .056), (.05, -.085, .05)): lathe([(.004, .001), (.004, r * .5), (.022 + r * .1, r), (.019 + r * .1, r * .9), (.012, .001)], 'white', c=(x, 0, z)); lathe([(.014, r * .74), (.030, r * .5), (.038, .001)], 'food', c=(x, 0, z))
    if name == 'plate': lathe([(0, .001), (0, .062), (.018, .118), (.0165, .108), (.007, .06), (.007, .001)], 'white'); lathe([(.008, .082), (.026, .060), (.038, .026), (.040, .001)], 'food')
    if name == 'bat': rod((0, 0, -.05), (0, 0, .055), .013, 'stick', n=5); V, F, u, v = loft(np.stack([ring((0, y, .125), .010 * 0 + r * .98, r, -r, seg, 2) for y, r in ((-.007, .001), (-.007, .078), (.007, .078), (.007, .001))])); V = np.c_[V[:, 1], V[:, 0], V[:, 2]] * A(1, 1, 1); q = mir(PALM); W = np.outer(V[:, 0], q) + np.outer(V[:, 1], np.cross(A(0, 0, 1), q)) + np.outer(V[:, 2], A(0, 0, 1)); F = F if (np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]]) * (W[F].mean(1) - W.mean(0))).sum() > 0 else F[:, ::-1]; put(W, F, 'wood')
    if name == 'pan': rod((0, 0, -.06), (0, 0, .13), .012, 'stick', n=5); X, Y, Z_ = A(1, 0, 0), A(0, 1, 0), A(0, 0, 1); lathe([(-.045, .001), (-.045, .06), (.010, .150), (.030, .172), (.030, .165), (.008, .142), (-.030, .06), (-.030, .001)], 'dark', c=(0, .01, .29)); lathe([(-.012, .118), (.014, .08), (.024, .001)], 'food', c=(0, .01, .29))
    if name == 'towel': V = np.array([(-.052, .012, -.075), (.050, .014, -.085), (-.045, -.024, -.050), (.040, -.026, -.055), (-.040, .008, .045), (.046, .010, .040), (-.034, -.022, .034), (.036, -.020, .030)]); put(V, [(0, 1, 2), (1, 3, 2), (4, 6, 5), (5, 6, 7), (0, 4, 1), (1, 4, 5), (0, 2, 4), (4, 2, 6), (1, 5, 3), (5, 7, 3)], 'white')
    return p

# ------------------------------------------------------------------ shade: how much of the sky a point sees, with the others on
def shade(P, others, rays=48):
    import bpy  # brings mathutils along
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    V = np.concatenate([o[0] for o in others]); n = np.cumsum([0] + [len(o[0]) for o in others]); F = np.concatenate([o[1] + k for o, k in zip(others, n)]); T = BVHTree.FromPolygons(V.tolist(), F.tolist()); R = np.random.default_rng(5); d = unit(R.normal(size=(rays, 3))); out = np.zeros(len(P[0]))
    for i, (v, q) in enumerate(zip(P[0], P[6])):
        k = d[d @ q > .12]; s = 0
        for r in k: h = T.ray_cast(Vector(v + q * .006), Vector(r), .22); s += 1 if h[0] is None else min(1, h[3] / .22) ** 1.4
        out[i] = s / max(1, len(k))
    return np.clip(.40 + .66 * out, 0, 1)

def build():
    L = {}
    for lo in (False, True):
        e = '~' if lo else ''
        for w in 'fmk': L[f'head_{w}{e}'] = head(w, lo).done(); L[f'look_{w}{e}'] = features(w, lo).done()
        for s, w in dict(short='m', crop='m', messy='m', grey='m', bald='m', bob='f', long='f', tail='f', bun='f', pigs='k', bowl='k', curls='f', pixie='f').items(): L[f'hair_{s}{e}'] = hair(w, s, lo).done()
        L[f'scarf{e}'] = scarf('f', lo).done(); L[f'glasses{e}'] = glasses(lo).done(); L[f'beard{e}'] = beard(lo).done(); L[f'apron{e}'] = apron(lo).done(); L[f'toque{e}'] = toque(lo).done()
        for w in 'fm':
            for k in ('tee', 'stripe', 'shirt', 'rolled', 'knit', 'hood', 'dress', 'chef'):
                if (w, k) not in (('m', 'dress'), ('f', 'chef')): L[f'{k}_{w}{e}'] = top(w, k, lo).done()
            for k in ('long', 'short', 'bare', 'nude'):
                if (w, k) not in (('m', 'bare'), ('m', 'nude')): L[f'{k}_{w}{e}'] = legs(w, k, lo).done()
            L[f'arms_{w}{e}'] = arms(w, lo, .10).done(); L[f'hands_{w}{e}'] = arms(w, lo, .36).done()
        for t in THINGS: L[f'{t}{e}'] = thing(t, lo).done()
    out = []; hull = {w: [L[f'head_{w}'], L[f'long_{"f" if w == "k" else w}'], L[f'tee_{"f" if w == "k" else w}'], L[f'arms_{"f" if w == "k" else w}']] for w in 'fmk'}
    for n, P in L.items():
        base = n.rstrip('~'); w = base[-1] if base[-2:-1] == '_' else {'short': 'm', 'crop': 'm', 'messy': 'm', 'grey': 'm', 'bald': 'm', 'pigs': 'k', 'bowl': 'k'}.get(base[5:], 'm' if base in ('beard', 'apron', 'toque') else 'f'); flat = base.startswith('look') or base in THINGS + ('glasses',)
        o = [q for q in hull[w]]; own = {'head': 0, 'long': 1, 'short': 1, 'bare': 1, 'nude': 1, 'arms': 3, 'hands': 3}.get(base.split('_')[0], None if base.split('_')[0] in ('hair', 'scarf', 'beard', 'apron', 'toque') else 2)
        if own is not None: o[own] = P
        else: o = o + [P]
        if base.startswith('head'): o.append(L['hair_pixie' if w == 'f' else 'hair_crop' if w == 'm' else 'hair_bowl'])
        V, F, U, K, M, W, N = P; C = np.ones(len(V)) if flat else shade(P, o)
        if base.startswith('head'): C = np.maximum(C, .82) * step(1.17, 1.26, V[:, 1]) + C * (1 - step(1.17, 1.26, V[:, 1]))
        i = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i, 1); w4[w4 < .02] = 0; out.append(dict(name=n, V=V, N=N, U=U, F=F, J=i * (w4 > 0), W=w4, C=np.c_[C, K / 255, np.zeros(len(V)), M]))
    os.makedirs(DST, exist_ok=True); print('triangles', {k: len(v[1]) for k, v in L.items()} if '-v' in sys.argv else len(L))
    pack(out, dict(bones=[[n, p, *np.round(q, 5).tolist()] for n, p, q in BONES]), f'{DST}/crowd.pack')

# ------------------------------------------------------------------ the painted sheet, four times as large and then made small
Z = 4
def sheet():
    n = 1024; im = Image.new('RGB', (n, n), '#ffffff'); R = np.random.default_rng(11)
    def soft(size, marks, blur, base='#ffffff'): a = Image.new('RGB', size, base); d = ImageDraw.Draw(a); [m(d) for m in marks]; return a.filter(ImageFilter.GaussianBlur(blur))
    def mul(a, b): return Image.fromarray((np.asarray(a, float) * np.asarray(b, float) / 255).astype('u1'))
    def face(kind): # white = the colour of the skin itself; what is painted here makes it warmer or darker
        s = 256; k = .25 / .96 / s; X = lambda x: s / 2 + x / k; Y = lambda y: ((1.505 - y) / .29 * .96 + .02) * s; el = lambda d, x, y, a, b, c: d.ellipse([X(x) - a / k, Y(y) - b / k, X(x) + a / k, Y(y) + b / k], fill=c)
        blush = {'face_f': '#FFC2B4', 'face_m': '#FFD8CC', 'face_o': '#FBCFC2', 'face_k': '#FFB3A6'}[kind]; a = soft((s, s), [lambda d: [el(d, q * .066, 1.302, .027, .015, blush) for q in (1, -1)]], 7)
        a = mul(a, soft((s, s), [lambda d: [el(d, q * .046, EYE + .010, .030, .020, '#F0CFC4') for q in (1, -1)], lambda d: el(d, 0, 1.2925, .013, .0035, '#D99C8C'), lambda d: el(d, 0, MOUTH - .013, .013, .003, '#EBB4A6')], 3)); a = mul(a, soft((s, s), [lambda d: el(d, 0, 1.3075, .008, .006, '#FFD9CE'), lambda d: el(d, 0, 1.2285, .10, .008, '#E3B4A6')], 4))
        if kind == 'face_m': a = mul(a, soft((s, s), [lambda d: d.polygon([(X(x), Y(y)) for x, y in ((-.095, 1.31), (-.05, 1.275), (0, 1.285), (.05, 1.275), (.095, 1.31), (.06, 1.22), (0, 1.205), (-.06, 1.22))], fill='#EFE3E0')], 6))
        if kind == 'face_o': # lines of a long, good life
            def lines(d):
                for q in (1, -1):
                    d.line([(X(q * .020), Y(1.303)), (X(q * .030), Y(1.285)), (X(q * .033), Y(1.266))], fill='#D79A88', width=3)
                    for j in range(3): d.line([(X(q * .078), Y(EYE - .004 + j * .006)), (X(q * .090), Y(EYE - .012 + j * .010))], fill='#DDA595', width=2)
                    d.arc([X(q * .046) - 26, Y(EYE - .010) - 8, X(q * .046) + 26, Y(EYE - .036) + 2], 20, 160, fill='#DFA898', width=3)
                for j in range(3): d.line([(X(-.04), Y(1.425 + j * .013)), (X(0), Y(1.428 + j * .013)), (X(.04), Y(1.425 + j * .013))], fill='#E4B4A6', width=2)
            a = mul(a, soft((s, s), [lines], 1.1))
        return a
    def folds(seed, dark='#C9C2D2', lines=(), blur=5, amount=14, down=True):
        r = np.random.default_rng(seed); s = 256; m = []
        for _ in range(amount): x, y, l, w = r.uniform(0, s), r.uniform(0, s), r.uniform(30, 90), r.uniform(4, 12); g = r.uniform(-.5, .5); m.append(lambda d, x=x, y=y, l=l, w=w, g=g: d.line([(x, y), (x + g * l * .5, y + l * .5), (x + g * l * 1.3, y + l)] if down else [(x, y), (x + l * .5, y + g * l * .3), (x + l, y + g * l)], fill=dark, width=int(w)))
        return soft((s, s), m, blur)
    body = lambda seed, **k: mul(folds(seed, **k), soft((256, 256), [lambda d: [d.polygon([(x, 150), (x + 10, 100), (x + 26, 172)], fill='#D2CADA') for x in (52, 178)], lambda d: d.rectangle([0, 236, 256, 256], fill='#C8C0D0'), lambda d: d.ellipse([92, 62, 164, 96], fill='#ffffff')], 8)) # the front is in the middle, u .5
    put = lambda c, r, t: im.paste(t, (int(c * 256), int(r * 256)))
    for i, k in enumerate(('face_f', 'face_m', 'face_o', 'face_k')): put(i, 0, face(k))
    t = body(1); d = ImageDraw.Draw(t); d.line([(0, 7), (256, 7)], fill='#CFC8D6', width=3); d.line([(0, 243), (256, 243)], fill='#D5CEDB', width=2); put(0, 1, t)
    t = body(2, amount=18); d = ImageDraw.Draw(t); d.rectangle([122, 0, 134, 256], fill='#EFEAF2'); d.line([(121, 0), (121, 256)], fill='#B9B0C4', width=2); d.line([(135, 0), (135, 256)], fill='#CFC7D6', width=1); [d.ellipse([125, y, 131, y + 6], fill='#FFFFFF', outline='#8E8598') for y in range(26, 240, 32)]; d.line([(150, 78), (176, 78), (176, 104), (150, 104), (150, 78)], fill='#CBC3D2', width=1); put(1, 1, t)
    t = Image.new('RGB', (256, 256), '#ffffff'); d = ImageDraw.Draw(t); [d.rectangle([0, y, 256, y + 9], fill='#44587E') for y in range(34, 250, 24)]; put(2, 1, mul(t, body(3)))
    t = Image.new('RGB', (256, 256), '#ffffff'); d = ImageDraw.Draw(t); [d.line([(x, y), (x + 4, y + 5), (x + 8, y)], fill='#DAD3E0', width=1) for x in range(0, 256, 8) for y in range(0, 256, 7)]; d.rectangle([0, 236, 256, 256], fill='#D8D0DE'); put(3, 1, mul(t, folds(4, amount=10)))
    t = Image.new('RGB', (256, 256), '#ffffff'); d = ImageDraw.Draw(t); r = np.random.default_rng(21)
    for gx in range(8):
        for gy in range(8):
            x, y = gx * 32 + 16 + (gy % 2) * 16 + r.uniform(-4, 4), gy * 32 + 16 + r.uniform(-4, 4); c = ('#F7D3C4', '#FFF2D8', '#F3B9B4')[int(r.integers(3))]
            for j in range(5): a = j * TAU / 5 + r.uniform(0, 1); d.ellipse([x + math.cos(a) * 5 - 4, y + math.sin(a) * 5 - 4, x + math.cos(a) * 5 + 4, y + math.sin(a) * 5 + 4], fill=c)
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill='#E2A34A')
    put(0, 2, mul(t, folds(5, amount=8)))
    t = body(6); d = ImageDraw.Draw(t); d.line([(150, 0), (146, 256)], fill='#C2BACB', width=2); [d.ellipse([x, y, x + 8, y + 8], fill='#F4F1F6', outline='#8F879A') for x in (112, 138) for y in range(30, 210, 34)]; put(1, 2, t)
    t = body(7); d = ImageDraw.Draw(t); d.line([(128, 0), (128, 256)], fill='#BDB5C6', width=2); d.polygon([(84, 160), (172, 160), (184, 214), (72, 214)], outline='#BDB5C6'); [d.line([(x, 14), (x + q, 62)], fill='#F4F0F6', width=4) for x, q in ((116, -4), (140, 4))]; [d.line([(x + 3, 16), (x + 3 + q, 62)], fill='#AAA2B4', width=1) for x, q in ((116, -4), (140, 4))]; put(2, 2, t)
    t = folds(8, amount=16); t = mul(t, soft((256, 256), [lambda d: [d.line([(x, 60), (x + 3, 256)], fill='#E3DDE8', width=5) for x in (60, 190)], lambda d: [d.line([(0, 118 + j * 9), (256, 124 + j * 9)], fill='#D3CBDA', width=4) for j in range(3)]], 3)); put(3, 2, t)
    # hair: strands of light and dark, darker at the ends
    s = 256; a = np.ones((s, s)); r = np.random.default_rng(9)
    for _ in range(230): x = r.uniform(0, s); w = r.uniform(1, 6); k = r.uniform(-.16, .16); xs = np.arange(s); a += k * np.exp(-((xs - x) / w) ** 2)[None] * (.5 + .5 * np.sin(np.linspace(0, 3.1, s) + r.uniform(0, 2)))[:, None]
    v = np.linspace(0, 1, s)[:, None]; a = a * (.90 + .10 * np.sin(v * math.pi)) + .26 * np.exp(-((v - .42 - .02 * np.sin(np.arange(s) * .4)[None]) / .055) ** 2); a -= .25 * step(.8, 1, v); a = np.clip(a * .86, 0, 1.0); t = np.stack([a, a * (.97 + .02 * v), a * (.95 + .05 * v)], -1); put(2, 3, Image.fromarray((np.clip(t, 0, 1) * 255).astype('u1')))
    # eyes: four colours, for a woman or child above, for a man below (thinner lashes)
    for i in range(8):
        s = 128 * Z; e = Image.new('RGB', (s, s), '#F7F1EC'); d = ImageDraw.Draw(e); lash = '#2A1B1C'; q = s / 128; c = [('#3A2217', '#8A5530'), ('#22140F', '#5E3A26'), ('#23425E', '#6FA6C4'), ('#2F4A2C', '#86A35A')][i % 4]; man = i > 3
        cx, cy, rx, ry = 64, 64 if not man else 60, 31 if not man else 27, 40 if not man else 38
        g = np.zeros((s, s, 3)); yy = np.linspace(0, 1, s)[:, None, None]; a, b = [np.array([int(h[j:j + 2], 16) for j in (1, 3, 5)], float) for h in c]; g[:] = a + (b - a) * step(.32, .88, yy); iris = Image.fromarray(g.astype('u1')); m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).ellipse([(cx - rx) * q, (cy - ry) * q, (cx + rx) * q, (cy + ry) * q], fill=255); d.rectangle([0, 0, s, s * .34], fill='#D9CBD0'); e = e.filter(ImageFilter.GaussianBlur(6 * q)); e.paste(iris, (0, 0), m); d = ImageDraw.Draw(e)
        d.ellipse([(cx - rx) * q, (cy - ry) * q, (cx + rx) * q, (cy + ry) * q], outline=c[0], width=int(4 * q)); d.ellipse([(cx - 12) * q, (cy - 17) * q, (cx + 12) * q, (cy + 15) * q], fill='#160D0C'); d.ellipse([(cx - 22) * q, (cy - 28) * q, (cx - 3) * q, (cy - 6) * q], fill='#FFFFFF'); d.ellipse([(cx + 8) * q, (cy + 12) * q, (cx + 18) * q, (cy + 23) * q], fill='#FFF3E4')
        # the upper lid: a thick line that gets thicker to the outside (the right of the cell)
        t = np.linspace(0, math.pi, 40); out = [(64 - math.cos(k) * 66, 64 - abs(math.sin(k)) ** .74 * 60 - (1 - math.cos(k)) * -.5 * 0) for k in t]; th = 13 if not man else 10; inn = [(64 - math.cos(k) * 58, 66 - abs(math.sin(k)) ** .8 * (60 - th - 3 * -math.cos(k) * -1)) for k in t]; d.polygon([(x * q, y * q) for x, y in [(-10, 60), (-10, -10), (138, -10), (138, 60)] + inn[::-1]], fill=lash); d.polygon([(104 * q, 40 * q), (140 * q, 34 * q), (140 * q, 66 * q), (116 * q, 66 * q)], fill=lash)
        t = np.linspace(.15, math.pi - .15, 24); d.line([((64 + math.cos(k) * 60) * q, (66 + math.sin(k) ** .92 * 53) * q) for k in t], fill='#A8786C', width=int(4 * q)); put((i % 4) * .5, 3 + (i // 4) * .5, e.resize((128, 128), Image.LANCZOS))
    # mouths: open with teeth and tongue; the last: the colour of the line of a smile
    for i in range(4):
        w, h = 128 * Z, 64 * Z; e = Image.new('RGB', (w, h), '#7E2A2C' if i < 3 else '#8A3F3C'); d = ImageDraw.Draw(e)
        if i < 3: d.rectangle([w * .06, 0, w * .94, h * .30], fill='#FFF8F0'); d.ellipse([w * .22, h * .60, w * .78, h * 1.35], fill='#E0716C')
        put(3 + (i % 2) * .5, 3 + (i // 2) * .25, e.resize((128, 64), Image.LANCZOS))
    # small colours: wood, food, glass, dark, the hand with its fingers
    for (c, r_, w, h), col in {(3, 3.5, .25, .25): '#8C3B2C', (3.25, 3.5, .25, .25): '#D8913C', (3, 3.75, .25, .25): '#CFE3EA', (3.25, 3.75, .25, .25): '#33262A'}.items(): im.paste(Image.new('RGB', (int(w * 256), int(h * 256)), col), (int(c * 256), int(r_ * 256)))
    e = Image.new('RGB', (128, 64), '#ffffff'); d = ImageDraw.Draw(e); [d.line([(x, 34), (x, 64)], fill='#C98B7C', width=2) for x in (38, 64, 90)]; d.rectangle([0, 30, 128, 33], fill='#F6DCD2'); im.paste(e.filter(ImageFilter.GaussianBlur(.8)), (int(3.5 * 256), int(3.5 * 256))); im.paste(Image.new('RGB', (128, 64), '#ffffff'), (int(3.5 * 256), int(3.75 * 256)))
    im.save(f'{DST}/crowd.webp', 'WEBP', quality=88, method=6); im.resize((512, 512), Image.LANCZOS).save(f'{DST}/crowd_s.webp', 'WEBP', quality=88, method=6); print({k: os.path.getsize(f'{DST}/{k}') // 1000 for k in ('crowd.webp', 'crowd_s.webp')})
    if len(sys.argv) > 1: im.save(f'{sys.argv[1]}/sheet.png')
if __name__ == '__main__': sheet(); build()
