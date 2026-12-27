"""Bodies, clothes and hands of the three men. m = 1: his left side (+x)."""
from kit import *; from head import CHIN, ZH
D0 = A(.643, -.766, 0); D0 /= np.linalg.norm(D0); LA, LB = .290, .262; SH = A(.152, 1.430, -.012)
AT = dict(hips=(0, 1.000, 0), spine=(0, 1.110, 0), chest=(0, 1.250, 0), head=(0, 1.560, -.010), ual=SH, fal=SH + D0 * LA, hal=SH + D0 * (LA + LB), fil=SH + D0 * (LA + LB + .092), thl=(.088, .975, 0), shl=(.092, .530, .010), ftl=(.096, .098, -.022), skf=(0, 1.04, .105), skb=(0, 1.04, -.105), skl=(.140, 1.04, 0), skr=(-.140, 1.04, 0), sll=SH + D0 * (LA + LB * .62), h1=(0, 1.625, -.100), h2=(0, 1.440, -.135), h3=(0, 1.260, -.140), h4=(0, 1.080, -.140), eyes=(0, CHIN + .115, .080), joy=(0, CHIN + .118, 0), brow=(0, CHIN + .150, 0), smile=(0, CHIN + .041, .078), talk=(0, CHIN + .041, .080), vis=(0, CHIN + .12, 0))
def rest():
    ky = 1.0 / FR[0][1]; at = {k: A(*v) for k, v in AT.items()}; at |= {k[:-1] + 'r': v * [-1, 1, 1] for k, v in list(at.items()) if k[-1] == 'l' and k[:-1] + 'r' in FB and k not in ('skl', 'skr')}; R = np.zeros((NB, 3))
    for i, b in enumerate(FB): R[i] = at[b] if b in at else R[UP[i]] + (A(*FR[i]) - A(*FR[UP[i]])) * ky
    return R
TOR = [(.960, .152, .104, .110), (1.06, .124, .090, .090), (1.16, .134, .098, .094), (1.28, .158, .115, .107), (1.37, .171, .116, .115), (1.43, .172, .104, .113), (1.472, .156, .086, .100), (1.503, .118, .070, .084), (1.525, .080, .060, .070), (1.548, .060, .053, .062)]
ring = lambda a, w, f, b, p=2 / 2.3: (np.sign(np.sin(a)) * np.abs(np.sin(a)) ** p * w, np.where(np.cos(a) > 0, f, -b) * np.abs(np.cos(a)) ** p)
def wrap(s, P, U, Wt, made=1., tag='', inside=False): # a sheet that goes round: outside is outside
    c = P.mean(1, keepdims=True); d = P - c; j, k = P.shape[0] // 2 - 1, P.shape[1] // 3; n = np.cross(P[j + 1, k] - P[j, k], P[j, k + 1] - P[j, k]); s.sheet(P, U, Wt, made, flip=(n @ d[j, k] < 0) != inside, tag=tag); return s
def w_trunk(V):
    y = V[:, 1]; h = step(1.10, 1.00, y); c = step(1.12, 1.27, y); sp = np.maximum(1 - h - c, 0); q = step(.115, .20, np.abs(V[:, 0])) * step(1.33, 1.44, y) * .55; hd = step(1.535, 1.575, y) * .5; return mixw(len(V), hips=h, spine=sp, chest=c * (1 - q) * (1 - hd), ual=c * q * (V[:, 0] > 0), uar=c * q * (V[:, 0] < 0), head=c * hd)
def torso(s, lo, big=1.):
    n = 20 if lo else 32; a = np.linspace(-math.pi, math.pi, n + 1); y = np.linspace(.985, 1.548, 9 if lo else 14); T = table(TOR)(y); x, z = ring(a[None], T[:, :1] * big, T[:, 1:2] * big, T[:, 2:] * big); z = z + .006 * np.exp(-((np.abs(x) - .075) / .05) ** 2) * np.exp(-((y[:, None] - 1.36) / .06) ** 2) * (np.cos(a) > 0); P = np.stack([x, np.broadcast_to(y[:, None], x.shape), z], -1); v = np.clip((1.548 - y) / (1.548 - 1.06), 0, 1); wrap(s, P, uv('torso', (.5 + a / 2 / math.pi)[None].repeat(len(y), 0), v[:, None].repeat(n + 1, 1)), w_trunk, tag='torso')
def neck(s, lo):
    n = 10 if lo else 18; a = np.linspace(-math.pi, math.pi, n + 1); y = A(1.505, 1.55, 1.60, 1.69); x, z = ring(a[None], A(.060, .0515, .0490, .0490)[:, None], A(.054, .047, .034, .002)[:, None], A(.064, .057, .058, .066)[:, None], .98); P = np.stack([x, y[:, None] + 0 * x + .0, z - A(0, .004, .008, .010)[:, None]], -1); wrap(s, P, uv('skin', (.5 + a / 2 / math.pi)[None].repeat(4, 0), A(.72, .80, .95, .99)[:, None].repeat(n + 1, 1)), lambda V: mixw(len(V), chest=step(1.575, 1.52, V[:, 1]), head=step(1.52, 1.575, V[:, 1])), .6, tag='neck')
    # the two cords of the throat and the hollow are only light: normals bend a little
SK = [(.03, .262, .232, .275), (.20, .246, .214, .246), (.50, .212, .172, .192), (.80, .184, .138, .148), (.95, .163, .118, .122), (1.045, .136, .100, .101), (1.09, .127, .095, .095)]
def w_skirt(V):
    a = np.arctan2(V[:, 0] / .30, V[:, 2] / .27); t = step(1.045, .80, V[:, 1]); f, b, l, r = np.maximum(np.cos(a), 0) ** 2, np.maximum(-np.cos(a), 0) ** 2, np.maximum(np.sin(a), 0) ** 2, np.maximum(-np.sin(a), 0) ** 2; return mixw(len(V), hips=1 - t, skf=t * f, skb=t * b, skl=t * l, skr=t * r)
def skirt(s, lo, a0=0., wide=1., gap=(.02, .20), folds=13, inside=True, seed=2, y0=.032):
    R = np.random.default_rng(seed); ph = R.random(4) * 6.28; tab = table(SK)
    def net(n, m, off=0.):
        u = np.linspace(0, 1, n + 1); y = y0 + (1.085 - y0) * (1 - np.linspace(0, 1, m)) ** 1.0; t = np.clip((1.02 - y) / 1.0, 0, 1)[:, None]; g = gap[0] + gap[1] * t ** 1.6; a = a0 + g + u[None] * (2 * math.pi - 2 * g); q = tab(y); k = 1 + (wide - 1) * t; edge = np.minimum(u, 1 - u)[None]; fd = np.sin(folds * a + ph[0] + .8 * np.sin(2 * a + ph[1])); fd = np.sign(fd) * np.abs(fd) ** .8; am = (.004 + .026 * t ** 1.1) * (.7 + .3 * np.sin(3 * a + ph[2])) * np.clip(edge * 14, .15, 1); x, z = ring(a, q[:, :1] * k + fd * am + off, q[:, 1:2] * k + fd * am + off, q[:, 2:] * k + fd * am + off, 2 / 2.1); yy = y[:, None] + .012 * t * np.sin(folds * a + 1.3); return np.stack([x, yy, z], -1), u, y
    P, u, y = net(26 if lo else 60, 6 if lo else 10); wrap(s, P, uv('skirt', u[None].repeat(len(y), 0), ((1.085 - y) / (1.085 - y0))[:, None].repeat(len(u), 1)), w_skirt, tag='skirt')
    if inside: P, u, y = net(26 if lo else 39, 4 if lo else 6, -.007); wrap(s, P[1:] if not lo else P[1:], uv('inner', (u * 4 % 1.0001)[None].repeat(len(y) - 1, 0), ((1.085 - y) / 1.05)[1:, None].repeat(len(u), 1)), w_skirt, tag='lining', inside=True)
def legs(s, lo, cell='boot', cloth='boot'):
    n = 7 if lo else 12
    for m in (1, -1):
        q = 'l' if m > 0 else 'r'; wl = lambda V: (lambda k, f: mixw(len(V), **{'th' + q: 1 - k, 'sh' + q: k * (1 - f), 'ft' + q: f}))(step(.60, .46, V[:, 1]), step(.135, .075, V[:, 1])); X = m * A(.074, .086, .092, .094, .095, .096); Y = A(.96, .74, .53, .40, .22, .085); Z = A(0, .006, .010, -.004, -.016, -.020)
        tube(s, np.stack([X, Y, Z], 1), A(.066, .066, .056, .056, .046, .044), A(0, 0, 1), n, cell, wl, .9 if cell == 'boot' else 1., caps=False, tag='leg')
        C = A((0, .058, -.060), (0, .056, -.045), (0, .054, -.010), (0, .044, .045), (0, .034, .095), (0, .028, .130), (0, .024, .148)) + [m * .096, 0, 0]; C[:, 0] += m * np.linspace(0, .020, 7); tube(s, C, A((.026, .040), (.036, .052), (.041, .054), (.045, .043), (.045, .033), (.036, .026), (.018, .016)), A(0, 1, 0), n, 'boot', hold(**{'ft' + q: 1}), .85, tag='foot', v0=.5)
def w_arm(q, hang=None):
    def f(V):
        m = 1 if q == 'l' else -1; Q = V * [m, 1, 1]; t = (Q - SH) @ D0; e = step(LA - .06, LA + .06, t); c = step(.035, -.055, t); w = mixw(len(V), chest=c * .75, **{'ua' + q: (1 - e) * (1 - c * .75), 'fa' + q: e}); 
        if hang is not None: h = np.clip(hang(Q), 0, 1); w = w * (1 - h)[:, None]; w[:, I['sl' + q]] += h
        return w
    return f
UPN = A(.766, .643, 0)
def sleeve(s, lo, rows, cell='sleeve', drop=None, inner=True, tag='sleeve'): # rows: (along, radius, how far the cloth hangs)
    n = 10 if lo else 16; T = np.array(rows, float); t = np.linspace(-math.pi, math.pi, n + 1); up = np.cos(t); si = np.sin(t); L = T[-1, 0]
    for m in (1, -1):
        q = 'l' if m > 0 else 'r'; P = []
        for a, r, h in T: hang = np.where(up < 0, np.abs(up) ** 1.4 * h, 0); P.append(SH + D0 * a + UPN * (up * r)[:, None] + A(0, 0, 1) * (si * r * (1 - .25 * np.clip(hang * 3, 0, 1)))[:, None] + A(0, -1, 0) * hang[:, None])
        P = np.array(P); base = SH[None, None] + D0 * T[:, :1, None]; low = np.where(up[None] < 0, np.abs(up[None]) ** 1.4 * T[:, 2:], 0) # how much hangs here
        wv = low.reshape(-1); H = (lambda Q, h=np.clip(wv / .16, 0, .92): h) if T[:, 2].max() > .02 else None; X = P * [m, 1, 1]; U = uv(cell, (.5 + t / 2 / math.pi * m)[None].repeat(len(T), 0), np.clip(T[:, :1] / L, 0, 1).repeat(n + 1, 1)); wrap(s, X, U, w_arm(q, H), tag=tag)
        if inner: k = slice(-3, None) if T[:, 2].max() > .02 else slice(-2, None); Y = X[k].copy(); mid = (SH + D0 * T[k, :1]) * [m, 1, 1]; Y = Y + (mid[:, None] - Y) * .06; h2 = np.clip(low[k].reshape(-1) / .16, 0, .92); wrap(s, Y, uv('inner', (.5 + t / 2 / math.pi)[None].repeat(len(Y), 0), np.linspace(0, .8, len(Y))[:, None].repeat(n + 1, 1)), w_arm(q, lambda Q: h2), tag='sleeve in', inside=True)
def hands(s, lo):
    PALM = A(-.766, -.643, 0); Z = A(0, 0, 1)
    for m in (1, -1):
        q = 'l' if m > 0 else 'r'; W0 = SH + D0 * (LA + LB); at = lambda a, n, z: (W0 + D0 * a + PALM * n + Z * z) * [m, 1, 1]; bend = lambda V: (lambda k: mixw(len(V), **{'ha' + q: 1 - k, 'fi' + q: k}))(step(.080, .108, (V * [m, 1, 1] - W0) @ D0)); up = -Z * m; side = 6 if lo else 8
        a = A(-.055, -.012, .012, .040, .070, .094, .104); C = np.array([at(x, y, z) for x, y, z in zip(a, A(0, 0, .001, .003, .003, .003, .003), A(0, 0, .002, .004, .002, 0, 0))]); tube(s, C, A((.0195, .025), (.0170, .025), (.0165, .031), (.0165, .040), (.0150, .0405), (.0120, .038), (.007, .034)), up, side, 'skin', lambda V: (lambda w, k: w * (1 - k)[:, None] + mixw(len(V), **{'fa' + q: 1}) * k[:, None])(bend(V), step(.0, -.045, (V * [m, 1, 1] - W0) @ D0)), .6, v0=.92, v1=.55, tag='hand')
        for z, l, r in ((.0290, .072, .0088), (.0100, .082, .0092), (-.0095, .076, .0088), (-.0270, .060, .0078)):
            k = A(0, .30, .55, .80, 1) if not lo else A(0, .5, 1); C = np.array([at(.090 + l * x, .003 + .017 * x ** 1.8, z * (1 + .07 * x)) for x in k]); rr = np.interp(k, [0, .3, .55, .8, 1], [1.02, .98, .92, .80, .52]) * r; tube(s, C, rr, up, 5 if lo else 6, 'skin', bend, .6, v0=.42, v1=.02, tag='hand')
        C = np.array([at(*p) for p in ((.012, .004, .020), (.034, .012, .041), (.058, .019, .054), (.078, .022, .060), (.090, .022, .062))]); tube(s, C, A(.0150, .0135, .0108, .0098, .0062), -A(m * .5, 0, .8), 5 if lo else 6, 'skin', hold(**{'ha' + q: 1}), .6, v0=.42, v1=.02, tag='hand')
def belt(s, lo, y=1.045, h=.066, off=.010):
    n = 20 if lo else 38; a = np.linspace(-math.pi, math.pi, n + 1); yy = y + h * A(-.5, -.42, 0, .42, .5); q = table(SK)(yy); T = table(TOR)(yy); q = np.maximum(q, T); o = off * A(.1, .9, 1.1, .9, .1); x, z = ring(a[None], q[:, :1] + o[:, None], q[:, 1:2] + o[:, None], q[:, 2:] + o[:, None], 2 / 2.1); wrap(s, np.stack([x, yy[:, None] + 0 * x, z], -1), uv('sash', (a / 2 / math.pi + .5)[None].repeat(5, 0), A(1, .9, .5, .1, 0)[:, None].repeat(n + 1, 1)), hold(hips=1), .9, tag='sash')
def on_skirt(a, y, d=0.): q = table(SK)(np.atleast_1d(y)); x, z = ring(np.atleast_1d(a), q[:, 0] + d, q[:, 1] + d, q[:, 2] + d, 2 / 2.1); return np.stack([x, np.atleast_1d(y) + 0 * x, z], -1)
def strip(s, C, w, across, cell, Wt, made=1., u=(0, 1), v=(0, 1), th=.004, tag=''): # a flat band with two sides
    C = np.asarray(C, float); n = len(C); w = np.broadcast_to(w, n); across = np.broadcast_to(across, C.shape); T = np.gradient(C, axis=0); N = np.cross(across, T); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; t = np.linspace(v[0], v[1], n)
    for sg in (1, -1): x = A(-1, 0, 1); P = C[:, None] + across[:, None] * (w[:, None] * x)[..., None] + N[:, None] * (sg * th * A(.1, 1, .1))[None, :, None]; s.sheet(P, uv(cell, (u[0] + (u[1] - u[0]) * (x * .5 + .5))[None].repeat(n, 0), t[:, None].repeat(3, 1)), Wt, made, flip=sg > 0, tag=tag)
def tails(s, lo, a, cell='sash', L=(.52, .44), w=.030, tassel=False, y=1.03): # a knot and two hanging ends
    p = on_skirt(a, y, .024)[0]; o = A(p[0], 0, p[2]); o /= np.linalg.norm(o); t = A(o[2], 0, -o[0])
    for k, l in zip((-1, 1), L):
        Y = np.linspace(y - .01, y - l, 4 if lo else 7); r = (y - Y) / l; C = on_skirt(a + k * (.03 + .13 * r), Y, .018 + .014 * np.sin(r * 5 + k)); strip(s, C, w * (.55 + .55 * r ** .7), t, cell, w_skirt, .9, u=(.1, .4), v=(.05, .95), tag='tail')
        if tassel: e = C[-1]; tube(s, A(e, e - [0, .018, 0], e - [0, .030, 0], e - [0, .10, 0]) + 0, A(.007, .013, .009, .014), A(0, 0, 1), 6, 'sash', w_skirt, .85, tag='tassel')
    for k in (1, -1): c = p + t * k * .030 + A(0, .006, 0); tube(s, A(p, p + t * k * .02 + A(0, .012, 0) + o * .012, c + t * k * .022 + o * .006, p + t * k * .024 - A(0, .016, 0) + o * .006, p), A((.006, .012), (.008, .017), (.008, .019), (.008, .016), (.006, .012)), o, 6, cell, hold(hips=1), .9, tag='knot')
    tube(s, A(p + A(0, .020, 0), p + o * .014 + A(0, .008, 0), p + o * .014 - A(0, .010, 0), p - A(0, .022, 0)), A(.008, .017, .017, .008), t, 7, cell, hold(hips=1), .9, tag='knot')
