"""WOLKENTUIN - what clothes are made of: the body below, sleeves, trouser legs, skirts, collars, hoods, shoes, hands, and the folds
painted on them. cloth_who.py puts them together for every guest. Same rest pose and same words as in body_kit.py."""
from body_kit import *

# ------------------------------------------------------------------ the body below the clothes: y, half width, front, back, how far to the front it lies
def build(sex, shoulder=1., waist=1., hip=1., belly=0., bust=1.):
    F = [(.780, .121, .088, .104, 0), (.860, .124, .090, .107, 0), (.920, .108, .083, .090, .002), (.975, .096, .078, .076, .004), (1.030, .103, .086, .077, .003), (1.075, .112, .099, .081, 0), (1.110, .116, .095, .084, -.002), (1.150, .110, .074, .080, -.005), (1.178, .083, .056, .067, -.006), (1.202, .050, .045, .052, -.006)]
    M = [(.780, .124, .094, .102, 0), (.860, .125, .095, .104, 0), (.920, .119, .094, .094, .002), (.975, .119, .094, .089, .003), (1.030, .128, .098, .092, .002), (1.075, .138, .102, .096, 0), (1.110, .143, .099, .098, -.002), (1.150, .136, .079, .092, -.005), (1.178, .102, .060, .076, -.006), (1.202, .059, .050, .060, -.006)]
    C = [(.780, .120, .096, .102, 0), (.860, .120, .100, .102, 0), (.920, .112, .100, .092, .002), (.975, .106, .096, .084, .003), (1.030, .107, .093, .080, .002), (1.075, .108, .088, .080, 0), (1.110, .106, .080, .080, -.002), (1.150, .097, .066, .074, -.005), (1.178, .076, .052, .062, -.006), (1.202, .048, .043, .050, -.006)]
    o = []
    for y, w, f, b, c in dict(f=F, m=M, k=C)[sex]:
        s = step(1.03, 1.10, y); n = step(1.13, 1.20, y); k = hip + (waist - hip) * step(.86, .97, y); k = k + (shoulder - k) * s; k = k + (1 - k) * n * .8; g = math.exp(-((y - .95) / .075) ** 2) * belly; o.append((y, w * k + g * .5, f * (1 + (k - 1) * .6) * (1 + (bust - 1) * math.exp(-((y - 1.085) / .04) ** 2)) + g, b * (1 + (k - 1) * .5), c))
    return curve(o)
def loose(prof, T):
    """the same body with more room: T = rows (y, more width, more in front, more behind)"""
    g = curve(T); return lambda y: (lambda p, q: np.concatenate([p[..., :3] + q, p[..., 3:]], -1))(prof(y), g(y))

# ------------------------------------------------------------------ weights
def w_body(s, stiff=.45):
    sh = s.at['ual'][0]
    def f(V):
        y, x = V[:, 1], np.abs(V[:, 0]); p = step(.90, .97, y); c = step(1.0, 1.09, y); arm = step(sh - .040, sh + .024, x) * step(1.06, 1.13, y) * .55; L = V[:, 0] > 0; leg = step(.87, .78, y) * stiff; lr = step(-.05, .05, V[:, 0])
        return dict(hips=(1 - p) * (1 - leg), thl=leg * lr * (1 - p), thr=leg * (1 - lr) * (1 - p), spine=p * (1 - c), chest=c * p * (1 - arm), ual=c * p * arm * L, uar=c * p * arm * ~L)
    return f
def w_arm(s, side):
    m = 1 if side == 'l' else -1; S, E, W = [s.at[n] * A(m, 1, 1) for n in ('ual', 'fal', 'hal')]; d = D * A(m, 1, 1)
    def f(V): e = step(-.045, .045, (V - E) @ d); h = step(-.022, .018, (V - W) @ d); c = step(.0, -.045, (V - S) @ d) * .5; return {'chest': c, 'ua' + side: (1 - c) * (1 - e), 'fa' + side: e * (1 - h), 'ha' + side: e * h}
    return f
def w_leg(side):
    def f(V): y = V[:, 1]; h = step(.77, .88, y); k = step(.515, .400, y); a = step(.105, .055, y); return {'hips': h, 'th' + side: (1 - h) * (1 - k), 'sh' + side: k * (1 - a), 'ft' + side: k * a}
    return f
def w_skirt(s, wide=.075):
    """over both legs: what hangs below the knee goes with the shins, so a long skirt falls over the knees of who sits"""
    def f(V): y = V[:, 1]; h = step(.755, .905, y); k = step(.52, .40, y); l = step(-wide, wide, V[:, 0]); return dict(hips=h, thl=(1 - h) * (1 - k) * l, thr=(1 - h) * (1 - k) * (1 - l), shl=(1 - h) * k * l, shr=(1 - h) * k * (1 - l))
    return f

# ------------------------------------------------------------------ hands
def hands(s, uv, k=1., frm=None, r=(.030, .021)):
    """hands with four fingers and a thumb; frm: from where the arm is bare (metres along the arm). uv: skin (x, y, w, h)"""
    x0, y_, w_, h_ = uv; ARM = s.at['hal']; n0 = PALM; Zf = A(0, 0, 1); L = .426 * s.arm
    for side, m in (('l', 1), ('r', -1)):
        M = A(m, 1, 1)
        if frm is not None:
            t = np.array([frm, L * .38, L * .52, L * .66, L * .82, L, L + .012]) if not s.lo else np.array([frm, L * .52, L * .72, L + .012]); t = np.unique(np.round(t[t >= frm - 1e-6], 4)); q = np.interp(t / L, [0, .28, .52, .68, .88, 1, 1.03], A(.036, .033, .0285, .031, .024, .0205, .0205)) * k
            s.tube(side, [(a, b, b * .94) for a, b in zip(t, q)], (x0, y_, w_ * .5, h_), 5 if s.lo else 8, w_arm(s, side), 'skin', lip=0)
        o = ARM; g = lambda t, b, h, c, n: np.stack([o + D * t + n0 * c + Zf * (math.sin(q) * b * k) + n0 * (math.cos(q) * h * k) for q in np.linspace(0, TAU, n + 1)])
        W = lambda V, M=M, side=side: (lambda f: {'ha' + side: 1 - f, 'fi' + side: f})(step(.045, .085, (V * M - o) @ D))
        rows = [(-.004, .0205, .0195, 0), (.020, .0275, .0180, 0), (.048, .0345, .0165, .001), (.074, .0350, .0145, .004)] if not s.lo else [(-.004, .020, .018, 0), (.045, .034, .016, .001), (.098, .031, .012, .009), (.136, .018, .008, .026)]
        G = np.stack([g(*q, 5 if s.lo else 8) for q in rows]); v = np.linspace(.15, .55 if not s.lo else 1, len(G))[:, None] * np.ones(G.shape[1]); u = np.tile(np.abs(np.linspace(-1, 1, G.shape[1])), (len(G), 1)); G = np.concatenate([G, np.repeat(G[-1:].mean(1, keepdims=True), G.shape[1], 1)]); u, v = np.r_[u, u[-1:]], np.r_[v, v[-1:]]
        s.grid(G * M, np.stack([x0 + w_ * .52 + u * w_ * .46, y_ + .5 + v * (h_ - 1)], -1), W, 'skin', np.array([o, o + D * .1]) * M)
        if not s.lo:
            for i, (z, l, r_) in enumerate(((.0255, .058, .0088), (.0088, .064, .0094), (-.0085, .060, .0090), (-.0250, .048, .0078))): # the fingers, a little bent
                a = o + D * .070 + Zf * z * k + n0 * .003; P = np.array([a, a + D * l * .45 + n0 * .004, a + D * l * .80 + n0 * .013, a + D * l + n0 * .021]); s.rod(P * M, A(1, .98, .88, .55) * r_ * k, (x0 + w_ * .75, y_ + h_ * .8), W, 4, 'skin', cap=True, up=n0 * M)
        a = o + D * .014 + Zf * .018 * k; P = np.array([a, a + D * .022 + Zf * .018 + n0 * .008, a + D * .046 + Zf * .023 + n0 * .017]); s.rod(P * M, A(.0125, .0115, .0070) * k, (x0 + w_ * .75, y_ + h_ * .7), 'ha' + side, 3 if s.lo else 5, 'skin', up=n0 * M)

# ------------------------------------------------------------------ shoes: rings from the sole to the ankle
SHOE = { # half width at the ball, length before and behind the ankle, sole, height of the toes, height of the edge, half width of the edge
    'sneaker': (.0430, .126, -.062, .022, .046, .104, .034), 'chunky': (.0500, .136, -.068, .032, .056, .112, .040), 'loafer': (.0395, .128, -.056, .012, .036, .072, .033), 'brogue': (.0405, .136, -.060, .015, .040, .082, .035),
    'boot': (.0405, .124, -.060, .020, .044, .170, .036), 'flat': (.0370, .118, -.054, .008, .030, .056, .032), 'clog': (.0420, .124, -.056, .018, .044, .078, .034), 'pump': (.0340, .118, -.050, .005, .026, .058, .029), 'kid': (.0470, .118, -.060, .022, .050, .098, .038),
}
def shoes(s, kind, rect, k=1.):
    """rect: u from the toe (left) round to the heel (right), v from the edge above down to the sole"""
    w, fr, bk, sole, toe, top, r = SHOE[kind]; n = 8 if s.lo else 12; a = np.linspace(-math.pi, math.pi, n + 1); x0, y_, w_, h_ = rect; pump = kind == 'pump'; heel = .034 if pump else .0
    f = lambda c: (np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .85 * w * np.where(np.cos(a) > 0, 1, .80), np.where(np.cos(a) > 0, np.abs(np.cos(a)) ** .9 * fr, -np.abs(np.cos(a)) ** .9 * -bk)); X, Z_ = f(0); front = np.clip(Z_ / fr, 0, 1); back = np.clip(-Z_ / -bk, 0, 1)
    for side, m in (('l', 1), ('r', -1)):
        c = s.at['ftl'] * A(m, 0, 1); rows, vs = [], []
        L = [(0, 0., .96, 1.), (0, sole, 1.02, .80), (0, sole + .001, .955, .78), (.10, toe * .78, .955, .60), (.42, toe * 1.04, .90, .42), (.80, toe + (top - toe) * .55, 1., .20), (1., top, 1., 0)] if not s.lo else [(0, 0., .98, 1.), (0, sole, 1., .8), (.22, toe * .95, .94, .5), (1., top, 1., 0)]
        for q, y, e, v in L: # q: from the outline of the sole to the ring round the ankle
            ax, az = np.sin(a) * r, np.cos(a) * r * 1.12 - .004; x, z = (X * e) * (1 - q) + ax * q, (Z_ * e) * (1 - q) + az * q; yy = np.full(n + 1, y) + (0 if q == 0 else (1 - q) * (.006 * back)); lift = .008 * front ** 2 * (q < .5) + heel * (1 - front) * step(-.3, .35, -Z_ / fr + .3) if pump else .007 * front ** 3 * (q < .3); rows.append(np.stack([c[0] + x * k * 1. + m * .003, yy * (1 if q or not pump else 1) + lift, c[2] + z * k], -1)); vs.append(v)
        P = np.stack(rows); u = np.abs(a) / math.pi; uv = np.stack([np.tile(x0 + .5 + u * (w_ - 1), (len(P), 1)), np.tile((y_ + .5 + np.array(vs) * (h_ - 1))[:, None], (1, n + 1))], -1); s.grid(P, uv, 'ft' + side, 'shine' if kind in ('loafer', 'brogue', 'boot', 'pump', 'flat') else 'cloth', np.array([c + A(0, .02, -.03), c + A(0, .02, .08)]))
        if pump: h = c + A(0, 0, bk * .72); s.rod([h + A(0, .042, .004), h + A(0, .02, .0), h], A(.013, .008, .007), (x0 + w_ * .9, y_ + h_ * .3), 'ft' + side, 4, 'shine')

# ------------------------------------------------------------------ pieces
def dense(lo, a, b): return b if lo else a
def torso(s, rect, prof, y0, y1=1.200, gap=None, n=None, ys=None, off=0., W=None, lip=(.012, .010), half=False, tilt=None, wave=None):
    s.torso = prof if off == 0 else (lambda y: (lambda q: np.concatenate([q[..., :3] + off, q[..., 3:]], -1))(prof(y))); n = n or dense(s.lo, 18, 10); base = [1.200, 1.180, 1.152, 1.110, 1.065, 1.01, .955, .905, .855] if not s.lo else [1.200, 1.165, 1.10, .985, .87]
    ys = np.array(ys if ys is not None else [y0] + [y for y in base[::-1] if y0 + .022 < y < y1 - .008] + [y1]); return s.wrap(ys, prof, rect, n, W or w_body(s), off, gap, half, lip=lip if not s.lo else (0, 0), tilt=tilt, wave=wave)
def front(s, rect, prof, y0, y1, wide, off, W=None, n=None, dip=.0, lift=0.):
    """what you see of a shirt in an open jacket: a piece round the front, half the angle `wide`; dip: how deep the neck is cut"""
    n = n or dense(s.lo, 6, 4); ys = np.array([y0, .92, 1.01, 1.08, 1.14, y1] if not s.lo else [y0, 1.0, 1.10, y1]); ys = np.unique(ys[(ys >= y0) & (ys <= y1)]); a = np.linspace(-wide, wide, n + 1); x0, y_, w_, h_ = rect; q = np.linspace(0, 1, len(ys)); G, U = [], []
    for y in ys: k = step(1.10, y1, y); yy = y - dip * k * np.cos(a / wide * math.pi / 2) ** 2; G.append(s.on(a, yy, off, prof)); U.append(np.stack([x0 + .5 + (a / wide * .5 + .5) * (w_ - 1), y_ + .5 + (y1 - yy) / (y1 - y0) * (h_ - 1)], -1))
    return s.grid(np.stack(G), np.stack(U), W or w_body(s), out=A(0, 1., -.4))
def sleeves(s, rect, T, n=None, lip=.007, made='cloth'):
    """T: rows (part of the arm 0..1, radius front/back, radius up/down)"""
    n = n or dense(s.lo, 10, 6); L = .426 * s.arm; T = [(q[0] * L, q[1], q[2] if len(q) > 2 else q[1]) for q in T]
    if s.lo: T = [q for i, q in enumerate(T) if i in (1, len(T) - 1) or i % 3 == 0]
    for side in 'lr': s.tube(side, T, rect, n, w_arm(s, side), made, lip if not s.lo else 0)
def sleeve(r, end=1., wide=None, cuff=None, puff=.0, top=1.):
    """a table for sleeves(): r radius of the upper arm, wide radius at the elbow and lower, cuff radius at the end"""
    wide = wide or r * .86; cuff = cuff or wide * .8; o = [(-.10, r * .42 * top, r * .40 * top), (-.055, r * .82 * top, r * .74 * top), (.0, r * 1.0 * top, r * .96 * top), (.09, r * 1.03, r * 1.02), (.24, r * .97, r * .98)]
    if end > .45: o += [(.42, (r * .4 + wide * .6), (r * .4 + wide * .6)), (.52, wide * 1.02, wide * 1.0), (.62, wide * (1 + puff * .5), wide * (1 + puff * .4))]
    if end > .8: o += [(.80, wide * (.96 + puff), wide * (.96 + puff)), (end - .045, (wide + cuff) / 2 + puff * wide * .9, (wide + cuff) / 2 + puff * wide * .9)]
    return [q for q in o if q[0] < end - .02] + [(end, cuff, cuff)]
def legs(s, rect, T, n=None, made='cloth', lip=.01):
    """T: rows (y, middle x, half width, front, back)"""
    n = n or dense(s.lo, 10, 6)
    if s.lo: T = [q for i, q in enumerate(T) if i in (0, len(T) - 1) or i % 2 == 0]
    for side in 'lr': s.tube(side, T, rect, n, w_leg(side), made, lip if not s.lo else 0, 'leg')
def leg(top=.066, knee=.052, hem=.045, end=.078, stack=0., x=0., deep=1., back=0.):
    """a table for legs(): half widths on the thigh, at the knee, at the hem; stack: how much the cloth piles up on the shoe"""
    o = []; ys = [.835, .775, .70, .60, .50, .458, .41, .32, .22, .15, .11, end] if stack else [.835, .775, .70, .60, .50, .458, .41, .30, .18, end]
    for i, y in enumerate(ys):
        w = np.interp(-y, [-.835, -.775, -.70, -.458, -.25, -end], [top * .93, top, top * .98, knee, (knee + hem) / 2, hem]); w = w * (1 + stack * (.10 if i % 2 else -.05) * step(.30, .16, y)); cx = np.interp(-y, [-.835, -.458, -.086], [H0[0] - .010, K0[0], F0[0]]) + x; cz = np.interp(-y, [-.835, -.60, -.458, -.25, -.086], [0, .010, .012, -.008, -.010]) + back; cx = max(cx, w + .0025); o.append((y, cx, w, w * 1.10 * deep, w * (1.22 if y > .7 else 1.05) * deep, cz))
    return o
def pelvis(s, rect, prof, y1=.985, y0=.772, off=.004, n=None):
    """the upper part of trousers; it closes between the legs. rect: half (front left, back right)"""
    n = n or dense(s.lo, 14, 9); q = prof(np.array([y0, .80, .855, .92, y1])); T = curve([(y0, .098, .060, .080, 0), (.796, q[1, 0] * .985, q[1, 1] * .92, q[1, 2] * .97, 0), (.855, *q[2, :4]), (.92, *q[3, :4]), (y1, *q[4, :4])]); W = lambda V: (lambda k, l: dict(hips=1 - k, thl=k * l, thr=k * (1 - l)))(step(.83, .76, V[:, 1]), step(-.03, .03, V[:, 0]))
    ys = [y0, .796, .855, .92, y1] if not s.lo else [y0, .81, .90, y1]; s.wrap(ys, T, rect, n, W, off, half=True, lip=(0, .008) if not s.lo else (0, 0)); a = np.linspace(-math.pi, math.pi, n + 1); w, f, b, cz = T(y0); x, z = oval(a, w + off, f + off, b + off); G = np.stack([np.stack([x, np.full(n + 1, y0), z], -1), np.tile(A(0, y0 - .004, 0), (n + 1, 1))]); s.grid(G, np.tile(A(rect[0] + rect[2] / 2, rect[1] + rect[3] - 1), (2, n + 1, 1)), W, out=A(0, 1, 0))
def skirt(s, rect, T, n=None, half=True, wave=None, wide=.075, lip=.010, W=None, gap=None):
    """T: rows (y, half width, front, back, middle z) from the hem up"""
    P = curve([q if len(q) > 4 else (*q, 0) for q in T]); ys = sorted(q[0] for q in T); ys = np.array(ys) if not s.lo else np.array([ys[0]] + ys[2:-1:2] + [ys[-1]]); return s.wrap(ys, P, rect, n or dense(s.lo, 20, 10), W or w_skirt(s, wide), 0, gap, half, 2.1, lip=(lip, 0) if not s.lo else (0, 0), wave=wave)
def collar(s, rect, r=.056, h=.036, fall=.044, gap=.22, point=.030, y=1.178, spread=.021, n=None):
    """a shirt collar that is folded over: up along the neck and down outside, with two points in front"""
    n = n or dense(s.lo, 12, 8); a = np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)[1:]]; c = np.clip(np.cos(a), 0, 1) ** 2; k = np.exp(-((np.abs(a) - gap) / .32) ** 2); x0, y_, w_, h_ = rect; G = []
    for q, (e, yy, drop) in enumerate(((0., y, .010), (.002, y + h, .018), (.007, y + h + .001, .020), (spread, y + h - fall, .024 + 0))): x, z = oval(a, r + e, r * .92 + e, r * 1.0 + e, 2.); G.append(np.stack([x * (1 + (q == 3) * k * .10), yy - drop * c - (q == 3) * k * point + 0 * a, z - .006 + (q == 3) * k * .012], -1))
    u = (a / TAU + .5); u = np.abs(a) / math.pi; uv = np.stack([np.tile(x0 + .5 + u * (w_ - 1), (4, 1)), np.tile((y_ + .5 + A(1, .55, .5, 0)[:, None] * (h_ - 1)), (1, len(a)))], -1); s.grid(np.stack(G), uv, 'chest', out=None)
def rib(s, rect, r0, r1, y0, y1, fold=False, W='chest', tilt=.012, n=None, wob=0., wz=.93, zc=-.006, lean=0.):
    """a round collar: the band of a tee, a roll neck, a stand-up collar"""
    n = n or dense(s.lo, 14, 8); a = np.linspace(-math.pi, math.pi, n + 1); L = [(r0, y0), ((r0 + r1) / 2 + .003, (y0 + y1) / 2), (r1, y1), (r1 - .008, y1 - .004)] if not fold else [(r0 - .002, y0 + .02), (r1 + .009, y0 + .004), (r1 + .010, (y0 + y1) / 2), (r1 + .003, y1), (r1 - .009, y1 - .006)]
    if s.lo: L = [L[0], L[-2]]
    x0, y_, w_, h_ = rect; G = [np.stack([oval(a, r, r * wz, r, 2.)[0], y - tilt * np.cos(a) + wob * np.sin(a * 3 + 1), oval(a, r, r * wz, r, 2.)[1] + zc + lean * (y - y0)], -1) for r, y in L]; v = np.linspace(1, 0, len(L)); s.grid(np.stack(G), np.stack([np.tile(x0 + .5 + np.abs(a) / math.pi * (w_ - 1), (len(L), 1)), np.tile((y_ + .5 + v * (h_ - 1))[:, None], (1, n + 1))], -1), W)
def hood(s, rect, big=1., gap=.5, y=1.150, front_low=.045):
    """a hood that lies on the back and round the neck"""
    n = dense(s.lo, 14, 8); a = np.linspace(-math.pi + 0, math.pi, n + 1) if gap <= 0 else np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)[1:]]; bk = np.clip(-np.cos(a), 0, 1); ft = np.clip(np.cos(a), 0, 1); G = []
    #        width, back, front, height, extra height behind
    for w, b, f, yy, up in ((.092, .098, .074, y - .012, -.045 * big), (.112, .138 * big, .088, y + .012, -.035 * big), (.104, .146 * big, .086, y + .052, -.004), (.084, .120 * big, .072, y + .078, .004), (.066, .078, .058, y + .066, -.012), (.060, .064, .052, y + .034, 0)) if not s.lo else ((.092, .10, .074, y - .01, -.045), (.110, .142 * big, .088, y + .03, -.01), (.070, .09, .062, y + .072, 0)):
        x, z = oval(a, w, f, b, 2.); G.append(np.stack([x, yy + up * bk ** 1.5 - front_low * ft ** 2, z - .008], -1))
    x0, y_, w_, h_ = rect; v = np.linspace(1, 0, len(G)); s.grid(np.stack(G), np.stack([np.tile(x0 + .5 + np.abs(a) / math.pi * (w_ - 1), (len(G), 1)), np.tile((y_ + .5 + v * (h_ - 1))[:, None], (1, len(a)))], -1), 'chest', out=None)
def cuffs(s, rect, t0, t1, r, n=None, lip=.006):
    for side in 'lr': s.tube(side, [(t0 * .426 * s.arm, r * .97, r * .97), (t0 * .426 * s.arm + .004, r, r), (t1 * .426 * s.arm, r, r)], rect, n or dense(s.lo, 9, 6), w_arm(s, side), lip=lip if not s.lo else 0)
def belt(s, rect, prof, y0, y1, off=.006, n=None, W=None, half=True): s.wrap([y0, y1], prof, rect, n or dense(s.lo, 16, 9), W or w_body(s), off, half=half, lip=(.007, .007) if not s.lo else (0, 0))
def button(s, a, y, r, uv, prof=None, off=.004, W=None):
    if s.lo: return
    c = s.on(a, y, off, prof); e = s.on(a, y, off + .01, prof) - c; e = unit(e); X = unit(np.cross(A(0, 1, 0), e)); Y = np.cross(e, X); t = np.linspace(0, TAU, 7); s.grid(np.stack([np.stack([c + X * r * math.cos(q) + Y * r * math.sin(q) for q in t]), np.stack([c + (X * math.cos(q) + Y * math.sin(q)) * r * .7 + e * .005 for q in t]), np.tile(c + e * .005, (7, 1))]), np.tile(A(*uv), (3, 7, 1)), W or w_body(s), 'shine', out=c - e * .05)

# ------------------------------------------------------------------ folds
def f_torso(s, r, k=.26, loose=.5, hem=.0, n=1.):
    """front in the middle (u .5), armpits near u .27 and .73, v .28"""
    R = s.rng; J = lambda a: R.uniform(-a, a)
    for m in (1, -1):
        U = lambda u: .5 + (u - .5) * m
        s.stroke(r, [(U(.735), .27), (U(.68), .36 + J(.03)), (U(.61 + J(.02)), .41)], 5 + 3 * loose, k, (.05, .5)); s.stroke(r, [(U(.745), .33), (U(.70), .47), (U(.665 + J(.02)), .62 + J(.05))], 6 + 3 * loose, k * .9, (.05, .5))
        s.stroke(r, [(U(.80), .30), (U(.84), .42), (U(.90 + J(.02)), .52)], 6, k * .8, (.05, .5)); s.stroke(r, [(U(.755), .55 + J(.05)), (U(.70), .66), (U(.62), .73 + J(.04))], 5 + 3 * loose, k * .85, (.1, .5)); s.stroke(r, [(U(.76), .72 + J(.04)), (U(.81), .80), (U(.90), .86 + J(.03))], 5 + 2 * loose, k * .7, (.1, .5))
        if loose > .6: s.stroke(r, [(U(.60 + J(.03)), .50), (U(.585), .68), (U(.61), .90)], 7, k * .6, (.4, .3)); s.stroke(r, [(U(.93), .30), (U(.95), .5), (U(.93), .72)], 8, k * .55, (.4, .4))
    if hem:
        for i in range(int(18 * n)): u = (i + .5 + J(.35)) / (18 * n); s.stroke(r, [(u, 1.0), (u + J(.012), 1 - hem * R.uniform(.5, 1.))], 3.6, k * .75, (.02, .8))
def f_sleeve(s, r, k=.28, cuff=.0, elbow=.52, loose=.5, end=1.):
    R = s.rng; J = lambda a: R.uniform(-a, a)
    s.stroke(r, [(.22, .10), (.36, .17), (.55, .20)], 6, k, (.05, .5)); s.stroke(r, [(.28, .12), (.42, .27), (.52, .34)], 5, k * .8, (.05, .6)); s.stroke(r, [(.18, .12), (.06, .22), (.0, .30)], 6, k * .8, (.05, .6))
    if end > .5:
        for d, l in ((-.10, .9), (-.03, 1.1), (.05, 1.), (.12, .7)): s.stroke(r, [(.40 - .10 * l, elbow + d), (.52, elbow + d * .6 + .015), (.68 + .06 * l, elbow + d * 1.5 - .03 + J(.015))], 4.5 + 2 * loose, k * l, (.12, .5))
        s.stroke(r, [(.98, elbow - .10), (.86, elbow - .02), (.80, elbow + .09)], 6, k * .6, (.2, .5)); s.stroke(r, [(.62, .24), (.70, .36), (.74, .46)], 7, k * .55, (.3, .5)); s.stroke(r, [(.70, elbow + .16), (.60, elbow + .26), (.58, elbow + .36)], 6, k * .6, (.3, .5))
    if cuff:
        for i in range(9): u = (i + .5 + J(.3)) / 9; s.stroke(r, [(u, 1.), (u + J(.03), 1 - cuff * R.uniform(.5, 1))], 3.6, k * .85, (.02, .8))
        s.stroke(r, [(.15, 1 - cuff * .9), (.45, 1 - cuff * .55), (.8, 1 - cuff * 1.0)], 5, k * .8, (.2, .3), both=False)
def f_leg(s, r, k=.28, stack=0., knee=.50, crease=False, loose=.4):
    """inside u .25, front .5, outside .75"""
    R = s.rng; J = lambda a: R.uniform(-a, a)
    for a, b, c in (((.27, .03), (.40, .085), (.60, .10)), ((.27, .05), (.38, .13), (.50, .19)), ((.24, .04), (.12, .10), (.0, .12)), ((.25, .07), (.16, .17), (.10, .26))): s.stroke(r, [a, b, c], 5, k, (.05, .55))
    s.stroke(r, [(.72, .10), (.66, .22), (.64, .34 + J(.04))], 7 + 4 * loose, k * .5, (.3, .5))
    for d, l in ((-.045, 1.), (.0, .8), (.05, 1.)): s.stroke(r, [(.30, knee + d + J(.01)), (.45, knee + d * 1.3 + .015), (.62, knee + d * 1.6)], 4 + 3 * loose, k * .75 * l, (.15, .5))
    for d in (-.03, .02, .06): s.stroke(r, [(.88, knee + d), (.98, knee + d + .012)], 5, k * .8, (.1, .4)); s.stroke(r, [(.12, knee + d), (.01, knee + d + .012)], 5, k * .8, (.1, .4))
    s.stroke(r, [(.36, knee + .10), (.33, knee + .22), (.36, knee + .36)], 6 + 3 * loose, k * .5, (.3, .5)); s.stroke(r, [(.70, knee + .08), (.73, knee + .22), (.70, knee + .34)], 7 + 4 * loose, k * .55, (.3, .5))
    if stack:
        for i in range(int(4 + stack * 3)): v = 1 - .02 - i * (.043 + .012 * R.uniform()); a = R.uniform(0, 1); s.stroke(r, [(a - .42, v - .012), (a - .1, v + .012), (a + .3, v - .016 + J(.01))], 5 + 2.5 * stack, k * 1.0, (.2, .3)); s.stroke(r, [(a - 1.2, v - .02), (a - .95, v + .004), (a - .6, v - .016)], 5, k * .8, (.2, .3)); s.stroke(r, [(a + .5, v - .02), (a + .8, v + .004), (a + 1.1, v - .016)], 5, k * .8, (.2, .3))
    if crease: s.ink(r, [(.5, .03), (.5, .97)], 1., .34); s.ink(r, [(.515, .03), (.515, .97)], 1., .35, s.area(r).mean((0, 1)) * 1.22); s.ink(r, [(.01, .05), (.01, .97)], 1., .3)
def f_skirt(s, r, k=.28, n=7, start=.02, wide=7., sway=.02):
    R = s.rng; J = lambda a: R.uniform(-a, a)
    for i in range(n): u = (i + .5 + J(.22)) / n; e = R.uniform(.72, 1.03); s.stroke(r, [(u + J(.01), start + R.uniform(0, .10)), (u + J(sway), .45), (u + J(sway) * 1.5, e)], wide * R.uniform(.7, 1.3), k * R.uniform(.7, 1.05), (.35, .12))
def seam(s, r, pts, col=None, k=.5): s.ink(r, pts, 1.0, k)
def hemline(s, r, v=.965, col=None, u0=0., u1=1., k=.42):
    s.ink(r, [(u0, v), (u1, v)], .9, k)
    if col is not None: s.stitch(r, [(u0, v - .018), (u1, v - .018)], col, 2.4, .7, .7)
def edge(s, r, v=1., k=.6): s.ink(r, [(0, v), (1, v)], 1.6, k)
