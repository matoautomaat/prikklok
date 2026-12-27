"""Hair: a smooth, high volume on the skull, and over it locks in layers. y from the chin, angle from the front (minus = his right).
Two ways, same lines of growth: WAY = 'cards' (curved strips with painted strands, cut out at the tips) or 'solid' (closed, sculpted locks)."""
from kit import *; from head import CHIN, ZH
WAY = [os.environ.get('HAIR', 'cards')]
RX, RF, RB, RY, YC, ZC = .0775, .0880, .1040, .1290, .134, -.002 # the round of the skull with the hair that lies on it
STRIP = dict(full=(.01, .25), wide=(.27, .47), soft=(.48, .66), torn=(.67, .84), fine=(.85, .99)) # what lies where in the cell 'hair'
def surf(a, y, d=0.): # a place on the hair: a in degrees
    a = np.radians(np.asarray(a, float)); y = np.asarray(y, float); d = np.asarray(d, float); h = np.clip((y - YC) / (RY + d), 0, 1); r = np.sqrt(np.maximum(1 - h ** 2.15, 0)); low = np.clip((YC - y) / .13, 0, 1); r = r * (1 - .12 * low ** 2); c = np.cos(a); return np.stack([np.sin(a) * (RX + d) * r, np.minimum(y, YC + RY + d) + CHIN, ZH + ZC + c * np.where(c > 0, RF + d, RB + d) * r], -1)
S = lambda *q: np.array([surf(*p) if len(p) == 3 else surf(p[0], p[1], .0) for p in q])
LINE = [(-180, .020), (-140, .022), (-118, .050), (-104, .118), (-92, .136), (-82, .128), (-74, .098), (-69, .115), (-60, .162), (-42, .186), (-20, .197), (0, .195)]
def line(a, up=0.): t = table(LINE)(-np.abs(np.asarray(a, float)))[..., 0]; return t + up * step(100, 60, np.abs(a))
def cap(s, lo, cell='hair', d=.010, up=0., part=0., turn=0.): # the volume: strands run from the hairline to the crown
    n = 24 if lo else 32; a = np.linspace(-180, 180, n + 1); k = np.linspace(0, 1, 6 if lo else 10)[:, None]; b = line(a, up)[None]; y = b + (YC + RY + d - .0005 - b) * (1 - (1 - k) ** 1.6); dd = d * step(0, .22, k) + .0010; P = surf((a[None] + turn * k), y, dd); w = np.abs((a / 180 * 4 + 40) % 2 - 1); s.sheet(P, uv(cell, (.012 + .236 * w)[None].repeat(len(k), 0), (.04 + .62 * (1 - k)).repeat(n + 1, 1)), hold(head=1), .8, flip=True, tag='cap')
def w_hair(V, front=False):
    y = V[:, 1]; b = step(-.045, -.085, V[:, 2]) if not front else np.zeros(len(V)); lv = [1.66, 1.53, 1.35, 1.17, .99]; t = np.interp(-y, [-q for q in lv], [0, 1, 2, 3, 4]); w = np.zeros((len(V), NB)); names = ['head', 'h1', 'h2', 'h3', 'h4']; i = np.clip(t.astype(int), 0, 3); f = step(0, 1, t - i)
    for j in range(len(V)): w[j, I[names[i[j]]]] += (1 - f[j]) * b[j]; w[j, I[names[i[j] + 1]]] += f[j] * b[j]
    c = step(1.62, 1.49, y) * .85; w[:, I['head']] += (1 - b) * (1 - c); w[:, I['chest']] += (1 - b) * c; return w
def lock(s, C, w, out=None, strip='wide', n=8, front=False, Wt=None, cell='hair', bow=.35, v=(0, 1), prof=None, th=.45, tag='lock', solid=None, cols=None):
    """One lock along the points C, half as wide as w. out: where its flat side looks (None: away from the head)."""
    solid = WAY[0] == 'solid' if solid is None else solid; C = curve(np.asarray(C, float), 160); e = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; k = np.linspace(0, 1, n); q = k * e[-1]; q = q if e[-1] < .35 else e[-1] * k ** 1.45; C = np.stack([np.interp(q, e, C[:, j]) for j in range(3)], 1); k = q / e[-1]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; O = C - A(0, CHIN + .10, ZH - .012) if out is None else np.broadcast_to(out, C.shape); O = O - T * (O * T).sum(1, keepdims=True); O /= np.linalg.norm(O, axis=1, keepdims=True) + 1e-9; X = np.cross(T, O)
    if solid and front: # a lock before the face: thick, pointed, four sides
        p = (prof or (lambda t: np.minimum(1, .12 + t * 3.4) * (1 - t ** 2.2) ** .85 + .015))(k); x = A(-1, .1, 1, 0, -1); z = A(0, 1, 0, -.6, 0) * th; q = X[:, None] * (x[None] * w * .92 * p[:, None])[..., None] + O[:, None] * (z[None] * w * p[:, None])[..., None]; uu = A(0, .5, 1, .5, 0)
    elif solid: p = (prof or (lambda t: np.minimum(1, .40 + t * 3) * (1 - t ** 2.4) ** .9 + .02))(k); x = A(-1, -.55, 0, .55, 1, 0, -1); z = A(-.1, .75, 1.0, .75, -.1, -.7, -.1) * th; q = X[:, None] * (x[None] * w * p[:, None])[..., None] + O[:, None] * (z[None] * w * np.minimum(1, p * 1.2)[:, None])[..., None]; uu = A(0, .22, .5, .78, 1, .5, 0)
    else: p = (prof or (lambda t: np.minimum(1, .55 + t * 2.2) * (1 - .22 * t)))(k); x = A(-1, 0, 1) if (cols or (3 if w < .012 or n < 7 else 4)) == 3 else A(-1, -.38, .38, 1); q = X[:, None] * (x[None] * w * p[:, None])[..., None] + O[:, None] * ((-bow * x[None] ** 2) * w * p[:, None])[..., None]; uu = x * .5 + .5
    P = C[:, None] + q; a, b = STRIP['full' if solid and cell == 'hair' else strip] if cell == 'hair' else (0, 1); h = abs(math.sin(C[0] @ A(371, 117, 511) + C[-1] @ A(97, 31, 71)))
    if solid and cell == 'hair': a = a + (b - a) * .55 * h; b = a + .108
    elif h > .5: uu = 1 - uu
    U = uv(cell, (a + (b - a) * uu)[None].repeat(n, 0), (v[0] + (v[1] - v[0]) * k)[:, None].repeat(len(uu), 1)); m = 1; vol = np.einsum('ij,ij->i', np.cross(P[:-1, m + 1] - P[:-1, m], P[1:, m] - P[:-1, m]), O[:-1]).sum(); s.sheet(P, U, Wt or (lambda V: w_hair(V, front)), .8, flip=vol > 0, tag=tag)
def back(s, lo, y1=1.0, wide=.112, seed=1, n=11, layers=3, wave=.012, top=.15, d0=0.): # the long hair down his back: a few wavy layers to the waist, loose locks over them
    R = np.random.default_rng(seed); solid = WAY[0] == 'solid'; layers = 2 if lo else layers
    for j in range(layers):
        f = j / max(1, layers - 1); m = 6 if lo else 11; c = 9 if lo else 13; a = np.linspace(-1, 1, c); Y = np.linspace(CHIN + top - .02 * f, y1 + .13 * f + .02, m); P = []; ph = R.random(3) * 6.28; wd = wide * (1.02 - .20 * f)
        for i, y in enumerate(Y): t = i / (m - 1); g = np.radians(118 - 16 * f) * a; w = .064 + (wd - .064) * step(0, .42, t) - .022 * t ** 3; x = np.sin(g) * w + wave * step(.1, .6, t) * np.sin(t * 7.5 + ph[0] + a * 1.8); z = -d0 * (1 - step(.15, .6, t)) - .070 - .046 * step(0, .3, t) - .010 * f - np.maximum(np.cos(g), 0) * .036 - wave * .6 * step(.1, .6, t) * np.sin(t * 6.8 + ph[1] + a * 2.6) - .0035 * np.cos(a * 17 + ph[2]) * step(.05, .3, t); P.append(np.stack([x, y - .02 * np.abs(a) * -t, z], -1))
        P = np.array(P); u = STRIP['full'][0] + (STRIP['full'][1] - STRIP['full'][0]) * np.abs(np.linspace(-1.9, 1.9, c) % 2 - 1) if solid else np.linspace(.27, .84, c) if j % 2 else np.linspace(.84, .27, c)
        s.sheet(P, uv('hair', u[None].repeat(m, 0), np.linspace(.06, 1, m)[:, None].repeat(c, 1)), w_hair, .8, tag='curtain')
        if solid: s.sheet(P + A(0, 0, .012), uv('hair', u[None].repeat(m, 0), np.linspace(.06, 1, m)[:, None].repeat(c, 1)), w_hair, .8, flip=True, tag='curtain')
    n = n // 2 if lo or solid else n
    for i in range(n):
        k = (i + .5) / n * 2 - 1 + .05 * (R.random() - .5); j = R.random(6) - .5; x = k * wide * .98; z = -.140 - .016 * (1 - k * k) - .008 * R.random(); e = y1 + .03 + .20 * R.random() * (.4 + abs(k)); C = [surf(180 - k * 74, .222 + .02 * R.random(), .012 + d0), surf(180 - k * 82, .150, .017 + d0), surf(180 - k * 84, .06, .019 + d0 * .8), A(x * .90, CHIN - .06, z + .016), A(x + wave * 1.3 * j[0], 1.40, z), A(x + wave * 2.4 * j[1], 1.27, z - .006), A(x - wave * 2.2 * j[1], 1.15, z - .002), A(x * .92 + .05 * j[2], e, z - .004)]
        lock(s, C, (.024 if solid else .021) * (.8 + .5 * R.random()), A(k * .6, .05, -1), ('wide', 'soft', 'torn')[i % 3], 8 if lo else 13, th=.34)
STRIP |= dict(one=(.012, .128), two=(.132, .248)) # two whole locks, painted with their own light and dark edges
def blade(s, C, w, side=0., end=1., n=11, cell='hair', strip='one', bow=.42, Wt=None, up=0., v=(.03, .97), wave=0., ph=0., root=.30, face=.9, tag='lock'):
    """One drawn lock: narrow at the root, widest in the middle, running out in a point. side: how far it leaves the line of its tuft, end: where on that line it stops."""
    C = curve(np.asarray(C, float), 200); e = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; k = np.linspace(0, 1, n); q = k * e[-1] * end; C = np.stack([np.interp(q, e, C[:, j]) for j in range(3)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    O = C - A(0, CHIN + .10, ZH - .012); O[:, 1] *= .5; O /= np.linalg.norm(O, axis=1, keepdims=True) + 1e-9; O = O + A(0, 0, face); O = O - T * (O * T).sum(1, keepdims=True); O /= np.linalg.norm(O, axis=1, keepdims=True) + 1e-9; X = np.cross(T, O); C = C + X * (w * (side * k ** 1.25 + wave * np.sin(k * 7 + ph) * k))[:, None] + O * up
    p = (root + (1 - root) * step(0, .42, k)) * np.maximum(1 - k ** 2.6, 0) ** .85 + .012; x = A(-1, 0, 1); P = C[:, None] + X[:, None] * (x[None] * w * p[:, None])[..., None] + O[:, None] * ((-bow * x[None] ** 2) * w * p[:, None])[..., None]
    a, b = STRIP[strip] if cell == 'hair' else (.12, .88); U = uv(cell, (a + (b - a) * (x * .5 + .5))[None].repeat(n, 0), (v[0] + (v[1] - v[0]) * k)[:, None].repeat(3, 1)); vol = np.einsum('ij,ij->i', np.cross(P[:-1, 2] - P[:-1, 1], P[1:, 1] - P[:-1, 1]), O[:-1]).sum(); s.sheet(P, U, Wt or (lambda V: w_hair(V, True)), .8, flip=vol > 0, tag=tag)
def tuft(s, C, w, k=3, lo=False, n=11, seed=1, fan=.62, **o): # a few of them from one root, that part towards their ends
    q = np.random.default_rng(seed); k = 1 if lo else k
    for j in range(k): f = j - (k - 1) / 2; blade(s, C, w * (1.15 if k == 1 else .74 - .06 * abs(f)), side=f * fan * 1.5, end=1 - .11 * abs(f) - .12 * q.random() * (k > 1), n=6 if lo else n, strip=('one', 'two')[j % 2], up=.0011 * j, wave=.16 * (k > 1), ph=q.random() * 6, **o)
def sweep(s, E0, E1, strip='wide', n=15, m=4, cell='hair', bulge=.22, v=(.03, .97), Wt=None, tag='lock'):
    """One broad group of hair between two edges (E0 towards the face): it rises from the parting, turns over and runs out in thin ends, cut out of the picture."""
    E = []; k = np.linspace(0, 1, n) ** 1.25
    for C in (E0, E1): C = curve(np.asarray(C, float), 240); e = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))] ; E.append(np.stack([np.interp(k * e[-1], e, C[:, j]) for j in range(3)], 1))
    u = np.linspace(0, 1, m); P = E[0][:, None] * (1 - u)[None, :, None] + E[1][:, None] * u[None, :, None]; w = np.linalg.norm(E[1] - E[0], axis=1); T = np.gradient((E[0] + E[1]) / 2, axis=0); O = np.cross(T, E[1] - E[0]); O /= np.linalg.norm(O, axis=1, keepdims=True) + 1e-9; c = (E[0] + E[1]) / 2 - A(0, CHIN + .10, ZH - .012); O *= np.sign((O * c).sum(1, keepdims=True)); P = P + O[:, None] * (w[:, None] * bulge * 4 * (u * (1 - u))[None])[..., None]
    a, b = STRIP[strip] if cell == 'hair' else (0, 1); U = uv(cell, (a + (b - a) * u)[None].repeat(n, 0), (v[0] + (v[1] - v[0]) * k)[:, None].repeat(m, 1)); vol = np.einsum('ij,ij->i', np.cross(P[:-1, 2] - P[:-1, 1], P[1:, 1] - P[:-1, 1]), O[:-1]).sum(); s.sheet(P, U, Wt or (lambda V: w_hair(V, True)), .8, flip=vol > 0, tag=tag)
