"""The head of a man: one net with the nose, the lips and the jaw in it. y is measured from the chin, z from the middle of the skull.
The picture of the face lies on it as seen from the front; past the cheek it is unrolled."""
from kit import *
CHIN = 1.592; ZH = .004; FU, FV0, FV1 = .095, -.012, .210 # the picture of the face: that far to both sides, from below the chin to the hair
STD = [(0, .0135, .0800, .050), (.010, .0255, .0818, .055), (.022, .0372, .0800, .062), (.040, .0502, .0785, .072), (.062, .0586, .0795, .085), (.085, .0652, .0815, .095), (.110, .0698, .0830, .101), (.135, .0718, .0850, .105), (.165, .0730, .0850, .104), (.195, .0690, .0740, .094), (.220, .0560, .0530, .074), (.238, .0340, .0280, .044), (.246, .0010, .0010, .001)]
def final(V): # drawn first with a long face; here the lower half becomes shorter and the head sinks a little into the collar
    V = np.array(V, float); y = V[..., 1]; Y = np.maximum(y - CHIN, 0); V[..., 1] = y - .021 * step(1.50, 1.59, y) - np.minimum(Y, .115) * .155; return V
def section(o={}): return table([(y, w * o.get('wide', 1) * (1 + o.get('jaw', 0) * max(0, 1 - y / .07)), f, b) for y, w, f, b in STD])
g = lambda x, s: np.exp(-(x / s) ** 2)
def relief(x, y, o={}):
    n = o.get('nose', 1); t = np.clip((.122 - y) / .056, 0, 1); ridge = (.0035 + .0165 * t ** 1.25) * np.clip((y - .0585) / .0065, 0, 1) * np.clip((.134 - y) / .014, 0, 1); z = n * ridge * g(x, .0052 + .0034 * t); z += .0045 * g(np.abs(x) - .0095, .0048) * g(y - .0645, .0055)
    z += .0022 * g(y - .1375, .007) * g(np.abs(x) - .028, .022) - .0062 * g(y - .1165, .0095) * g(np.abs(x) - .0325, .0135); z += .0030 * g(y - .0485, .0036) * g(x, .015) - .0020 * g(y - .0446, .0022) * g(x, .019) + .0038 * g(y - .0400, .0042) * g(x, .013) - .0026 * g(y - .0300, .006) * g(x, .015); z += .0036 * g(y - .012, .010) * g(x, .016); z += .0040 * g(y - .087, .014) * g(np.abs(x) - .050, .015) - .0022 * g(y - .058, .013) * g(np.abs(x) - .050, .012); return z
rise = lambda a: .0042 * step(.05, .75, np.abs(a)) + .056 * step(.35, 1.75, np.abs(a)) + .012 * step(1.7, 3.1, np.abs(a))
def point(a, y, S, o={}): # a: how far round from the front; y from the chin
    w, f, b = np.moveaxis(S(y), -1, 0); s, c = np.sin(a), np.cos(a); p = 2 / 2.25; x = w * np.sign(s) * np.abs(s) ** p; z = np.where(c > 0, f * np.abs(c) ** p, -b * np.abs(c) ** p); return np.stack([x, y, z + relief(x, y, o) * (c > 0)], -1)
def scalp(o={}): S = section(o); return lambda a, y, d=0.: (lambda P: P + (lambda n: n / np.linalg.norm(n, axis=-1, keepdims=True))(P - A(0, .125, -.008)) * np.asarray(d)[..., None] + A(0, CHIN, ZH))(point(np.asarray(a, float), np.asarray(y, float), S))
def faceuv(x, y): return uv('face', x / FU / 2 + .5, (FV1 - y) / (FV1 - FV0))
def head(s, lo, o={}):
    S = section(o); d = [0, 9, 20, 34, 52, 76, 100, 140, 180] if lo else [0, 2.6, 5.4, 8.6, 12.4, 17, 22, 28, 35, 43, 53, 66, 84, 110, 145, 180]; a = np.radians(np.r_[-np.array(d[:0:-1]), d]); y = A(0, .012, .030, .044, .060, .067, .090, .116, .138, .17, .21, .246) if lo else A(0, .006, .013, .021, .0300, .0360, .0405, .0446, .0486, .0525, .0560, .0595, .063, .067, .072, .079, .087, .096, .105, .112, .118, .125, .132, .139, .148, .160, .175, .195, .220, .246)
    r = rise(a)[None]; Y = r + y[:, None] * (.246 - r) / .246; P = point(a[None], Y, S, o); mid = len(a) // 2; ds = np.linalg.norm(np.diff(P[..., [0, 2]], axis=1), axis=-1); dx = np.abs(np.diff(P[..., 0], axis=1)); am = np.abs(a[1:] + a[:-1]) / 2; k = step(.75, 1.05, am); du = dx * (1 - k) + ds * .72 * k; U = np.zeros(P.shape[:2]); U[:, mid + 1:] = np.cumsum(du[:, mid:], 1); U[:, :mid] = -np.cumsum(du[:, :mid][:, ::-1], 1)[:, ::-1]
    under = P[:1].copy(); rows = [] # below the jaw, to the neck
    for t in ((.55,) if lo else (.3, .7)): q = under.copy(); q[..., 0] *= 1 - .45 * t; q[..., 2] = q[..., 2] * (1 - .62 * t) - .012 * t; q[..., 1] += .012 * t * np.maximum(np.cos(a), 0) - .004 * (1 - t) * t; rows.append(q)
    P = np.concatenate(rows[::-1] + [P]); U = np.concatenate([U[:1]] * len(rows) + [U]); Yv = P[..., 1].copy(); Yv[:len(rows)] = FV0 + .002; T = faceuv(np.clip(U, -FU, FU), Yv)
    V = P + A(0, CHIN, ZH); s.sheet(V, T, hold(head=1), .6, flip=True, tag='face') # wound to the outside, or the ink line covers it
    # lit as one round egg, with a little of the real shape: what is painted does the rest
    n = s.N[-1]; Q = P.reshape(-1, 3); egg = Q * [1 / .066, 1 / .26, 1 / .085] - [0, .30, -.38]; egg /= np.linalg.norm(egg, axis=1, keepdims=True); low = np.repeat(np.arange(len(P)) < len(rows), P.shape[1])[:, None]; n = n * .16 + egg * .84; n = np.where(low, n * .4 + A(0, -.45, .5), n); s.N[-1] = n / np.linalg.norm(n, axis=1, keepdims=True); return s
def front(o={}): # how far forward the face is at a place of the picture
    S = section(o)
    def z(x, y): w, f, _ = np.moveaxis(S(np.asarray(y, float)), -1, 0); q = np.clip(np.abs(x) / w, 0, .99); return f * (1 - q ** 2.25) ** (1 / 2.25) + relief(np.asarray(x, float), y, o)
    return z
def ears(s, lo, o={}):
    n = 6 if lo else 11; a = np.linspace(0, 2 * math.pi, n + 1)
    for m in (1, -1):
        c = A(.0675 * o.get('wide', 1) * m, CHIN + .098, ZH - .012); R = []
        for k, h in ((1.02, -.006), (1.0, .006), (.72, .0085), (.38, .003), (0, .002)) if not lo else ((1, 0), (.8, .008), (0, .003)): # rim, then the shell
            y = np.cos(a) * .0285 * k * (1 + .10 * np.cos(a)); z = np.sin(a) * .0165 * k * (1 + .28 * np.cos(a)); out = h * .7 + .006 * step(-.004, -.02, z) + .003 * k - .003; R.append(np.stack([c[0] + m * out, c[1] + y, c[2] + z - y * .22], -1))
        P = np.array(R); U = np.stack([(P[..., 2] - c[2]) / .05 + .5, .5 - (P[..., 1] - c[1]) / .074], -1); s.sheet(P, uv('ear', U[..., 0], U[..., 1]), hold(head=1), .6, flip=m > 0, tag='ear')
def lids(s, eyes, z0): # a painted, closed eye before each open one; and the open mouth
    for m in (1, -1):
        cx, cy, w, h = eyes; X = np.linspace(-1.12, 1.12, 13); Y = np.linspace(1.15, -1.15, 6); gx, gy = np.meshgrid(X, Y); x = m * cx + gx * w * m; y = cy + gy * h; z = z0(x, y); z = np.maximum(z, z0(m * cx, cy) - np.abs(gx) * w * .5) + .0017; e = np.maximum(np.abs(gx), np.abs(gy)) / 1.12; P = np.stack([x, y + CHIN, z + ZH - .0010 * step(.8, 1, e)], -1); s.sheet(P, uv('lid', gx / 2.24 + .5, .5 - gy / 2.3), hold(eyes=1), .6, flip=m < 0, N=np.broadcast_to(A(m * .28, .12, .95), P.shape), tag='lid')
def mouth(s, y, z0): # the open mouth on a patch of his own skin (paint.js: talk); it is only there while he speaks. who.py: lay() puts it on the skin
    gx, gy = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(1, -1, 5)); x = gx * .0366; q = .0416 + gy * .0163; P = np.stack([x, q + CHIN, z0(x, q) + ZH + .002], -1); s.sheet(P, uv('talk', gx / 2 + .5, .5 - gy / 2), hold(talk=1), .6, N=np.broadcast_to(A(0, 0, 1), P.shape), tag='mouth')
