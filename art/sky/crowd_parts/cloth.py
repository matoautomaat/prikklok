"""WOLKENTUIN - what clothes are made of: the body below, sleeves, trouser legs, skirts, collars, hoods, shoes, hands, and the folds
painted on them. cloth_who.py puts them together for every guest. Same rest pose and same words as in body_kit.py."""
from body_kit import *

# ------------------------------------------------------------------ the body below the clothes: y, half width, front, back, how far to the front it lies
def build(sex, shoulder=1., waist=1., hip=1., belly=0., bust=1.):
    F = [(.780, .121, .088, .104, 0), (.860, .124, .090, .107, 0), (.920, .108, .083, .090, .002), (.975, .096, .078, .076, .004), (1.030, .103, .086, .077, .003), (1.075, .112, .099, .081, 0), (1.110, .113, .095, .084, -.002), (1.145, .099, .076, .079, -.005), (1.172, .072, .056, .066, -.006), (1.202, .047, .045, .051, -.006)]
    M = [(.780, .124, .094, .102, 0), (.860, .125, .095, .104, 0), (.920, .119, .094, .094, .002), (.975, .119, .094, .089, .003), (1.030, .128, .098, .092, .002), (1.075, .138, .102, .096, 0), (1.110, .139, .099, .098, -.002), (1.145, .121, .080, .091, -.005), (1.172, .087, .060, .075, -.006), (1.202, .055, .050, .058, -.006)]
    C = [(.780, .120, .096, .102, 0), (.860, .120, .100, .102, 0), (.920, .112, .100, .092, .002), (.975, .106, .096, .084, .003), (1.030, .107, .093, .080, .002), (1.075, .108, .088, .080, 0), (1.110, .106, .080, .080, -.002), (1.150, .097, .066, .074, -.005), (1.178, .076, .052, .062, -.006), (1.202, .048, .043, .050, -.006)]
    o = []
    for y, w, f, b, c in dict(f=F, m=M, k=C)[sex]:
        w = w * (1 - .05 * math.exp(-((y - .965) / .045) ** 2)) # a waist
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
    def f(V): e = step(-.045, .045, (V - E) @ d); h = step(-.022, .018, (V - W) @ d); c = step(.028, -.030, (V - S) @ d) * .92; return {'chest': c, 'ua' + side: (1 - c) * (1 - e), 'fa' + side: e * (1 - h), 'ha' + side: e * h}
    return f
def w_leg(side):
    def f(V): y = V[:, 1]; h = step(.77, .88, y); k = step(.515, .400, y); a = step(.105, .055, y); return {'hips': h, 'th' + side: (1 - h) * (1 - k), 'sh' + side: k * (1 - a), 'ft' + side: k * a}
    return f
def w_skirt(s, wide=.075, hem=.30):
    """over both legs. Who sits: the cloth in front lies down on the thighs (and does not stand off like a bell), what hangs below the knee goes with
    the shins; hem above .48: the cloth behind lies on the seat"""
    H, K = s.at['thl'][1], s.at['shl'][1]
    def f(V):
        y, z = V[:, 1], V[:, 2]; h = step(.755, .905, y); k = step(.52, .40, y); l = step(-wide, wide, V[:, 0]); d = np.maximum(H - y, 0); fr = step(-.09, .08, z)
        w = np.clip((.076 + d) / (np.maximum(z, .02) + d + 1e-6), .45, 1); t = (1 - h) * (1 - k) * (1 - fr * (1 - w)); u = (1 - h) * k; g = 1 - t - u
        if hem > .48: b = np.clip((d - .07) / (H - K), 0, .6) * (1 - h); u = u * fr + b * (1 - fr); t = t * fr; g = 1 - t - u
        return dict(hips=g, thl=t * l, thr=t * (1 - l), shl=u * l, shr=u * (1 - l))
    return f

# ------------------------------------------------------------------ hands
def hands(s, uv, k=1., frm=None, r=(.030, .021)):
    """hands with four fingers and a thumb; frm: from where the arm is bare (metres along the arm). uv: skin (x, y, w, h)"""
    x0, y_, w_, h_ = uv; ARM = s.at['hal']; k = k * 1.13; n0 = PALM; Zf = A(0, 0, 1); L = .426 * s.arm
    for side, m in (('l', 1), ('r', -1)):
        M = A(m, 1, 1)
        if frm is not None:
            if frm < 0:
                r0 = [(-.050, .031, .024, .022), (-.012, .0375, .034, .010), (.045, .0385, .0375, .001)] + ([(L * .30, .034, .034, 0)] if not s.lo else []) + [(L * .52, .0285, .027, 0), (L * .68, .031, .029, 0)] + ([(L * .84, .0245, .0235, 0)] if not s.lo else []) + [(L + .012, .0205, .0195, 0)]
                s.tube(side, [(a, b * k, c * k, d) for a, b, c, d in r0], (x0, y_, w_ * .5, h_), 5 if s.lo else 8, w_arm(s, side), 'skin', lip=0)
            t = np.array([max(frm, 0), L * .38, L * .52, L * .66, L * .82, L, L + .012]) if not s.lo else np.array([frm, L * .52, L * .72, L + .012]); t = np.unique(np.round(t[t >= frm - 1e-6], 4)); q = np.interp(t / L, [0, .28, .52, .68, .88, 1, 1.03], A(.036, .033, .0285, .031, .024, .0205, .0205)) * k
            if frm >= 0: s.tube(side, [(a, b, b * .94) for a, b in zip(t, q)], (x0, y_, w_ * .5, h_), 5 if s.lo else 8, w_arm(s, side), 'skin', lip=0)
        o = ARM; g = lambda t, b, h, c, n: np.stack([o + D * t + n0 * c + Zf * (math.sin(q) * b * k) + n0 * (math.cos(q) * h * k) for q in np.linspace(0, TAU, n + 1)])
        W = lambda V, M=M, side=side: (lambda f, b: {'ha' + side: 1 - f, 'fi' + side: f * (1 - b), **({'f2' + side: f * b} if HD.FINE else {})})(step(.045, .085, (V * M - o) @ D), step(.086, .106, (V * M - o) @ D) if HD.FINE else 0.)
        rows = [(-.004, .0205, .0195, 0), (.034, .0315, .0175, 0), (.074, .0350, .0145, .004)] if not s.lo else [(-.004, .020, .018, 0), (.045, .034, .016, .001), (.098, .031, .012, .009), (.136, .018, .008, .026)]
        G = np.stack([g(*q, 4 if s.lo else 6) for q in rows]); v = np.linspace(.15, .55 if not s.lo else 1, len(G))[:, None] * np.ones(G.shape[1]); u = np.tile(np.abs(np.linspace(-1, 1, G.shape[1])), (len(G), 1)); G = np.concatenate([G, np.repeat(G[-1:].mean(1, keepdims=True), G.shape[1], 1)]); u, v = np.r_[u, u[-1:]], np.r_[v, v[-1:]]
        s.grid(G * M, np.stack([x0 + w_ * .52 + u * w_ * .46, y_ + .5 + v * (h_ - 1)], -1), W, 'skin', np.array([o, o + D * .1]) * M)
        if HD.FINE and not s.lo: HD.fine(s, side, M, o, D, n0, Zf, k, W, (x0 + w_ * .75, y_ + h_ * .8), (x0 + w_ * .75, y_ + h_ * .7))
        elif not s.lo:
            for i, (z, l, r_) in enumerate(((.0255, .058, .0088), (.0088, .064, .0094), (-.0085, .060, .0090), (-.0250, .048, .0078))): # the fingers, a little bent
                a = o + D * .066 + Zf * z * k + n0 * .003; e = Zf * (z * .10 - .0012 * (i - 1)); P = np.array([a, a + D * l * .42 + n0 * .003 + e * .5, a + D * l * .76 + n0 * .012 + e * .7, a + D * l * 1.02 + n0 * .026 + e * .6]); s.rod(P * M, A(.98, 1.04, .92, .66) * r_ * k, (x0 + w_ * .75, y_ + h_ * .8), W, 4, 'skin', cap=2, up=n0 * M)
        if HD.FINE and not s.lo: continue
        a = o + D * .014 + Zf * .018 * k; P = np.array([a, a + D * .018 + Zf * .015 + n0 * .006, a + D * .038 + Zf * .022 + n0 * .013, a + D * .056 + Zf * .023 + n0 * .021]); s.rod(P * M, A(.0140, .0122, .0105, .0072) * k, (x0 + w_ * .75, y_ + h_ * .7), 'ha' + side, 4, 'skin', cap=2, up=n0 * M)

# ------------------------------------------------------------------ shoes: rings from the sole to the ankle
SHOE = { # half width at the ball, length before and behind the ankle, sole, height of the toes, height of the edge, half width of the edge
    'sneaker': (.0430, .126, -.062, .022, .046, .104, .034), 'chunky': (.0500, .136, -.068, .032, .056, .112, .040), 'loafer': (.0395, .128, -.056, .012, .036, .072, .033), 'brogue': (.0405, .136, -.060, .015, .040, .082, .035),
    'boot': (.0405, .124, -.060, .020, .044, .170, .036), 'flat': (.0370, .118, -.054, .008, .030, .056, .032), 'clog': (.0420, .124, -.056, .018, .044, .078, .034), 'pump': (.0340, .118, -.050, .005, .026, .058, .029), 'kid': (.0470, .118, -.060, .022, .050, .098, .038),
}
def shoes(s, kind, rect, k=1.):
    """rect: u from the toe (left) round to the heel (right), v from the edge above down to the sole"""
    w, fr, bk, sole, toe, top, r = SHOE[kind]; n = 6 if s.lo else 9; a = np.linspace(-math.pi, math.pi, n + 1); x0, y_, w_, h_ = rect; pump = kind == 'pump'; heel = .034 if pump else .0
    f = lambda c: (np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .85 * w * np.where(np.cos(a) > 0, 1, .80), np.where(np.cos(a) > 0, np.abs(np.cos(a)) ** .9 * fr, -np.abs(np.cos(a)) ** .9 * -bk)); X, Z_ = f(0); front = np.clip(Z_ / fr, 0, 1); back = np.clip(-Z_ / -bk, 0, 1)
    for side, m in (('l', 1), ('r', -1)):
        c = s.at['ftl'] * A(m, 0, 1); rows, vs = [], []
        L = [(0, 0., .96, 1.), (0, sole, 1.02, .80), (.16, toe * .92, .955, .58), (.50, toe * 1.10, .92, .38), (1., top, 1., 0)] if not s.lo else [(0, 0., .98, 1.), (.25, toe * .95, .96, .5), (1., top, 1., 0)]
        for q, y, e, v in L: # q: from the outline of the sole to the ring round the ankle
            k_ = k * 1.10; ax, az = np.sin(a) * r, np.cos(a) * r * 1.12 - .004; x, z = (X * e) * (1 - q) + ax * q, (Z_ * e) * (1 - q) + az * q; yy = np.full(n + 1, y) + (0 if q == 0 else (1 - q) * (.006 * back)); lift = .008 * front ** 2 * (q < .5) + heel * (1 - front) * step(-.3, .35, -Z_ / fr + .3) if pump else .007 * front ** 3 * (q < .3); rows.append(np.stack([c[0] + (x * 1.10 + z * .20 * m) * k_, yy + lift, c[2] + (z * .98 - x * .20 * m) * k_], -1)); vs.append(v)
        P = np.stack(rows); u = np.abs(a) / math.pi; uv = np.stack([np.tile(x0 + .5 + u * (w_ - 1), (len(P), 1)), np.tile((y_ + .5 + np.array(vs) * (h_ - 1))[:, None], (1, n + 1))], -1); s.grid(P, uv, 'ft' + side, 'shine' if kind in ('loafer', 'brogue', 'boot', 'pump', 'flat') else 'cloth', np.array([c + A(0, .02, -.03), c + A(0, .02, .08)]))
        if pump: h = c + A(0, 0, bk * .72); s.rod([h + A(0, .042, .004), h + A(0, .02, .0), h], A(.013, .008, .007), (x0 + w_ * .9, y_ + h_ * .3), 'ft' + side, 4, 'shine')

# ------------------------------------------------------------------ pieces
def dense(lo, a, b): return b if lo else a
def both(s, near, k=1):
    """the last k pieces are seen from the inside too, where near(points) says so"""
    for i in range(1, k + 1): f = s.F[-i]; V = s.V[-i]; g = f - f.min(); m = near(V[g].mean(1)); s.F[-i] = np.r_[f, f[m][:, ::-1]]
def torso(s, rect, prof, y0, y1=1.200, gap=None, n=None, ys=None, off=0., W=None, lip=(.012, .010), half=False, tilt=None, wave=None, under=None):
    if under is not None: s.calm = s.n # what lies under this piece does not come through it with its folds
    s.torso = prof if off == 0 else (lambda y: (lambda q: np.concatenate([q[..., :3] + off, q[..., 3:]], -1))(prof(y))); n = n or dense(s.lo, 18, 8 if gap else 7); far_ = .008 if s.lo and under is not None else 0. ; base = [1.200, 1.178, 1.150, 1.110, 1.065, 1.02, .975, .93, .885, .835] if not s.lo else [1.200, 1.165, 1.10, .985, .87]
    ys = np.array(ys if ys is not None else [y0] + [y for y in base[::-1] if y0 + .022 < y < y1 - .008] + [y1]); return s.wrap(ys, prof, rect, n, W or w_body(s), off + far_ if not callable(off) else off, gap, half, lip=lip if not s.lo else (0, 0), tilt=tilt, wave=wave, under=under)
def front(s, rect, prof, y0, y1, wide, off, W=None, n=None, dip=.0, lift=0.):
    """what you see of a shirt in an open jacket: a piece round the front, half the angle `wide`; dip: how deep the neck is cut"""
    off -= .012 * s.lo # few sides far away: the layers stay further apart, or the shirt comes through the jacket
    n = n or dense(s.lo, 4, 3); ys = np.array([y0, .875, .97, 1.075, 1.14, y1] if not s.lo else [y0, 1.0, 1.10, y1]); ys = np.unique(ys[(ys >= y0) & (ys <= y1)]); a = np.linspace(-wide, wide, n + 1); x0, y_, w_, h_ = rect; q = np.linspace(0, 1, len(ys)); G, U = [], []
    for y in ys: k = step(1.10, y1, y); yy = y - dip * k * np.cos(a / wide * math.pi / 2) ** 2; G.append(s.on(a, yy, off, prof)); U.append(np.stack([x0 + .5 + (a / wide * .5 + .5) * (w_ - 1), y_ + .5 + (y1 - yy) / (y1 - y0) * (h_ - 1)], -1))
    return s.grid(np.stack(G), np.stack(U), W or w_body(s), out=A(0, 1., -.4))
def sleeves(s, rect, T, n=None, lip=.007, made='cloth'):
    """T: rows (part of the arm 0..1, radius front/back, radius up/down)"""
    n = n or dense(s.lo, 10, 5); L = .426 * s.arm; T = [(q[0] * L, q[1], q[2] if len(q) > 2 else q[1], q[3] if len(q) > 3 else 0.) for q in T]
    if s.lo: T = [T[0], T[2], *[q for q in T[3:-1] if abs(q[0] / L - .53) < .02], T[-1]] if len(T) > 6 else [q for i, q in enumerate(T) if i in (1, len(T) - 1) or i % 3 == 0]
    for side in 'lr': s.tube(side, T, rect, n, w_arm(s, side), made, lip if not s.lo else 0)
def sleeve(r, end=1., wide=None, cuff=None, puff=.0, top=1.):
    """a table for sleeves(): r radius of the upper arm, wide radius at the elbow and lower, cuff radius at the end. The arm has a shape: round over the shoulder, narrower above the elbow, cloth pushed together in the bend and above the cuff"""
    r = r * .80; wide = wide * .80 if wide else r * .92; cuff = cuff or wide * .8; o = [(-.095, r * .80, r * .54, r * .54 + .023), (-.035, r * .95, r * .72, r * .72 + .010), (.035, r * 1.03, r * .84, r * .84 - .010 * top), (.135, r * 1.02, r * .94, r * .94 - .030 * top), (.24, r * .97, r * .97), (.34, r * .5 + wide * .47, r * .5 + wide * .47)]
    if end > .45: o += [(.43, wide * .99, wide * 1.00), (.485, wide * 1.07, wide * 1.05), (.53, wide * .96, wide * .97), (.585, wide * 1.08 + puff * wide * .3, wide * 1.05 + puff * wide * .3)]
    if end > .8: o += [(.68, wide * (.99 + puff * .5), wide * (.98 + puff * .5)), (.78, (wide * .7 + cuff * .3) * (1 + puff), (wide * .7 + cuff * .3) * (1 + puff)), (end - .095, (wide * .45 + cuff * .55) * 1.03 + puff * wide * .5, (wide * .45 + cuff * .55) * 1.03 + puff * wide * .5), (end - .055, cuff * 1.02 + puff * wide * .3, cuff * 1.02 + puff * wide * .3), (end - .028, cuff * 1.14 + puff * wide * .5, cuff * 1.12 + puff * wide * .5)]
    return [q for q in o if q[0] < end - .02] + [(end, cuff, cuff)]
def legs(s, rect, T, n=None, made='cloth', lip=.01):
    """T: rows (y, middle x, half width, front, back)"""
    n = n or dense(s.lo, 10, 5)
    if s.lo: T = [T[0], T[2], *[q for q in T[3:-1] if abs(q[0] - .46) < .045][-1:], T[-1]]
    for side in 'lr': s.tube(side, T, rect, n, w_leg(side), made, lip if not s.lo else 0, 'leg')
def leg(top=.066, knee=.052, hem=.045, end=.078, stack=0., x=0., deep=1., back=0.):
    """a table for legs(): half widths on the thigh, at the knee, at the hem; stack: how much the cloth piles up on the shoe. A thigh, a knee that stands out in front, a calf behind"""
    o = []; ys = [.825, .765, .70, .62, .545, .49, .45, .40, .33, .24] + [y for y in ((.175, .14, .11) if stack else (.16,)) if y > end + .02] + [end]
    for i, y in enumerate(ys):
        w = np.interp(-y, [-.835, -.775, -.70, -.56, -.458, -.40, -.33, -.20, -end], [top * .93, top * 1.03, top * .99, top * .45 + knee * .52, knee * .97, knee * .93, knee * .60 + hem * .40, knee * .22 + hem * .78, hem]); w = w * (1 + stack * (.12 if i % 2 else -.05) * step(.22, .12, y)); cx = np.interp(-y, [-.835, -.458, -.086], [H0[0] - .010, K0[0], F0[0]]) + x; cz = np.interp(-y, [-.835, -.60, -.47, -.36, -.25, -.086], [0, .013, .020, -.004, -.014, -.012]) + back; cx = max(cx, w + .0025)
        kn = math.exp(-((y - .475) / .045) ** 2) * .05; ca = math.exp(-((y - .335) / .07) ** 2) * .07; o.append((y, cx, w, w * (1.10 + kn) * deep, w * ((1.22 if y > .7 else 1.05) + ca) * deep, cz))
    return o
def pelvis(s, rect, prof, y1=.985, y0=.772, off=.004, n=None):
    """the upper part of trousers; it closes between the legs. rect: half (front left, back right)"""
    n = n or dense(s.lo, 12, 7); q = prof(np.array([y0, .80, .855, .92, y1])); T = curve([(y0, .098, .060, .080, 0), (.796, q[1, 0] * .985, q[1, 1] * .92, q[1, 2] * .97, 0), (.855, *q[2, :4]), (.92, *q[3, :4]), (y1, *q[4, :4])]); W = lambda V: (lambda k, l: dict(hips=1 - k, thl=k * l, thr=k * (1 - l)))(step(.83, .76, V[:, 1]), step(-.03, .03, V[:, 0]))
    ys = [y0, .796, .855, .92, y1] if not s.lo else [y0, .81, .90, y1]; s.wrap(ys, T, rect, n, W, off if not s.lo else (lambda y: off - .022 * float(step(.83, .90, y))), half=True, lip=(0, .008) if not s.lo else (0, 0)); a = np.linspace(-math.pi, math.pi, n + 1); w, f, b, cz = T(y0); x, z = oval(a, w + off, f + off, b + off); G = np.stack([np.stack([x, np.full(n + 1, y0), z], -1), np.tile(A(0, y0 - .004, 0), (n + 1, 1))]); s.grid(G, np.tile(A(rect[0] + rect[2] / 2, rect[1] + rect[3] - 1), (2, n + 1, 1)), W, out=A(0, 1, 0))
def skirt(s, rect, T, n=None, half=True, wave=None, wide=.075, lip=.010, W=None, gap=None):
    """T: rows (y, half width, front, back, middle z) from the hem up"""
    P = curve([q if len(q) > 4 else (*q, 0) for q in T]); ys = sorted(q[0] for q in T); ys = np.array(ys) if not s.lo else np.array([ys[0]] + ys[2:-1:2] + [ys[-1]]); r = s.wrap(ys, P, rect, n or dense(s.lo, 18, 10), W or w_skirt(s, wide, ys[0]), 0, gap, half, 2.1, lip=(lip, 0) if not s.lo else (0, 0), wave=wave); s.lo or both(s, lambda V: V[:, 1] < ys[0] + (.13 if ys[0] > .48 else .06)); return r
def collar(s, rect, r=.054, h=.024, wide=.030, gap=.20, point=.034, y=1.197, n=None):
    """a shirt collar that is folded over: up along the neck, and down on the shoulders with two points in front"""
    n = n or dense(s.lo, 12, 8); a = np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)[1:]]; c = np.clip(np.cos(a), 0, 1) ** 2; k = np.exp(-((np.abs(a) - gap) / .36) ** 2); x0, y_, w_, h_ = rect; G = []
    o = r + wide * (1 + k * .35) + k * .004; ys = np.linspace(1.203, 1.06, 60); d = np.stack([np.hypot(*(lambda q: (q[..., 0], q[..., 2]))(s.on(a, np.full_like(a, q), .006))) for q in ys]); land = np.array([ys[np.argmax(d[:, i] >= o[i])] if (d[:, i] >= o[i]).any() else 1.10 for i in range(len(a))]); low = np.where(k > .5, np.minimum(land, y - point), land)
    for e, yy in ((0. * a, y - .014 - .022 * c), (.003 + 0 * a, y + h - .014 * c), (.009 + 0 * a, y + h - .002 - .015 * c)): x, z = oval(a, r + e, r * .95 + e, r * 1.02 + e, 2.); G.append(np.stack([x, yy, z - .006], -1))
    P = s.on(a, low, .010); G.append(P); u = np.abs(a) / math.pi; uv = np.stack([np.tile(x0 + .5 + u * (w_ - 1), (4, 1)), np.tile((y_ + .5 + A(.0, .35, .45, 1)[:, None] * (h_ - 1)), (1, len(a)))], -1); s.grid(np.stack(G), uv, 'chest', out=None)
def ankles(s, uv, y=.15, r=.027, made='skin', to=.05):
    """what you see between trousers and shoes"""
    for side in 'lr': s.tube(side, [(y, F0[0], r * 1.1, r * 1.2, r * 1.25, -.012), (to, F0[0], r, r * 1.1, r * 1.1, -.014)], (*uv, 2, 2), dense(s.lo, 6, 4), w_leg(side), made, lip=0, frm='leg')
def rib(s, rect, r0, r1, y0, y1, fold=False, W='chest', tilt=.012, n=None, wob=0., wz=.93, zc=-.006, lean=0.):
    """a round collar: the band of a tee, a roll neck, a stand-up collar"""
    n = n or dense(s.lo, 12, 7); a = np.linspace(-math.pi, math.pi, n + 1); L = [(r0, y0), ((r0 + r1) / 2 + .003, (y0 + y1) / 2), (r1, y1), (r1 - .008, y1 - .004)] if not fold else [(r0 - .002, y0 + .02), (r1 + .009, y0 + .004), (r1 + .010, (y0 + y1) / 2), (r1 + .003, y1), (r1 - .009, y1 - .006)]
    if s.lo: L = [L[0], L[-2]]
    x0, y_, w_, h_ = rect; G = [np.stack([oval(a, r, r * wz, r, 2.)[0], y - tilt * np.cos(a) + wob * np.sin(a * 3 + 1), oval(a, r, r * wz, r, 2.)[1] + zc + lean * (y - y0)], -1) for r, y in L]; v = np.linspace(1, 0, len(L)); s.grid(np.stack(G), np.stack([np.tile(x0 + .5 + np.abs(a) / math.pi * (w_ - 1), (len(L), 1)), np.tile((y_ + .5 + v * (h_ - 1))[:, None], (1, n + 1))], -1), W)
def hood(s, rect, big=1., gap=.5, y=1.150, front_low=.045):
    """a hood that lies on the back and round the neck"""
    n = dense(s.lo, 12, 7); a = np.linspace(-math.pi + 0, math.pi, n + 1) if gap <= 0 else np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)[1:]]; bk = np.clip(-np.cos(a), 0, 1); ft = np.clip(np.cos(a), 0, 1); G = []
    #        width, back, front, height, extra height behind
    for w, b, f, yy, up in ((.092, .098, .074, y - .012, -.045 * big), (.112, .138 * big, .088, y + .012, -.035 * big), (.104, .146 * big, .086, y + .052, -.004), (.084, .120 * big, .072, y + .078, .004), (.066, .078, .058, y + .066, -.012), (.060, .064, .052, y + .034, 0)) if not s.lo else ((.092, .10, .074, y - .01, -.045), (.110, .142 * big, .088, y + .03, -.01), (.070, .09, .062, y + .072, 0)):
        x, z = oval(a, w, f, b, 2.); G.append(np.stack([x, yy + up * bk ** 1.5 - front_low * ft ** 2, z - .008], -1))
    x0, y_, w_, h_ = rect; v = np.linspace(1, 0, len(G)); s.grid(np.stack(G), np.stack([np.tile(x0 + .5 + np.abs(a) / math.pi * (w_ - 1), (len(G), 1)), np.tile((y_ + .5 + v * (h_ - 1))[:, None], (1, len(a)))], -1), 'chest', out=None)
def cuffs(s, rect, t0, t1, r, n=None, lip=.006):
    for side in 'lr': s.tube(side, [(t0 * .426 * s.arm, r, r), (t1 * .426 * s.arm, r, r)], rect, n or dense(s.lo, 7, 4), w_arm(s, side), lip=lip if not s.lo else 0)
def belt(s, rect, prof, y0, y1, off=.006, n=None, W=None, half=True): s.wrap([y0, y1], prof, rect, n or dense(s.lo, 14, 8), W or w_body(s), off, half=half, lip=(.007, .007) if not s.lo else (0, 0))
def stand(s, rect, r0, r1, y0, y1, gap=.0, tilt=.014, zc=-.006, W='chest', n=None, wz=.95):
    """a collar that stands up, open in front"""
    n = n or dense(s.lo, 10, 6); a = np.r_[np.linspace(gap, math.pi, n // 2 + 1), np.linspace(-math.pi, -gap, n // 2 + 1)[1:]] if gap > 0 else np.linspace(-math.pi, math.pi, n + 1); L = [(r0, y0), (r1, y1), (r1 - .007, y1 - .003), (r0 - .006, y0 + .012)] if not s.lo else [(r0, y0), (r1, y1)]
    x0, y_, w_, h_ = rect; G = [np.stack([oval(a, r, r * wz, r, 2.)[0], y - tilt * np.cos(a), oval(a, r, r * wz, r, 2.)[1] + zc], -1) for r, y in L]; v = [1, 0, 0, .5][:len(L)]; s.grid(np.stack(G), np.stack([np.tile(x0 + .5 + np.abs(a) / math.pi * (w_ - 1), (len(L), 1)), np.tile((y_ + .5 + np.array(v) * (h_ - 1))[:, None], (1, len(a)))], -1), W)
def lapels(s, rect, prof, y0, y1, g0, g1, wide=.42, notch=.62, off=.010):
    """the turned-over edges of a jacket or coat: from the button (y0) to the neck (y1); g0, g1: half the opening there"""
    for m in (1, -1):
        G = []
        for q in ((0, .30, .62, 1) if not s.lo else (0, .62, 1)): g = g0 + (g1 - g0) * q; w = wide * np.interp(q, [0, .30, notch, 1], [.10, .62, 1.0, .72]); y = y0 + (y1 - y0) * q; G.append([(m * (g + w * k), y + .010 * k * (q > .5)) for k in ((0, .5, 1) if not s.lo else (0, 1))])
        s.patch(G[::-1], rect, w_body(s), off, prof)
def apron(s, rect, T, wide=1.5, n=None, W=None):
    """a cloth before the legs, tied behind. T: rows (y, half width, front, back, z) from the hem up"""
    P = curve([q if len(q) > 4 else (*q, 0) for q in T]); ys = np.array(sorted(q[0] for q in T)); ys = ys if not s.lo else np.r_[ys[:1], ys[2:-1:2], ys[-1:]]; n = n or dense(s.lo, 8, 5); a = np.linspace(-wide, wide, n + 1); x0, y_, w_, h_ = rect; G, U = [], []
    for y in ys: w, f, b, c = P(y); x, z = oval(a, w, f, b, 2.2); G.append(np.stack([x, np.full(n + 1, y), z + c], -1)); U.append(np.stack([x0 + .5 + np.linspace(0, 1, n + 1) * (w_ - 1), np.full(n + 1, y_ + .5 + (ys[-1] - y) / (ys[-1] - ys[0]) * (h_ - 1))], -1))
    s.grid(np.stack(G), np.stack(U), W or w_skirt(s), out=A(0, .7, -.3)); f = s.F[-1]; low = P is not None and s.V[-1][:, 1][f - (s.n - len(s.V[-1]))].min(1) < .62; s.F[-1] = np.r_[f, f[low][:, ::-1]] if not s.lo else f
def shins(s, rect, y1=.60, end=.05, k=1., made='skin', sock=None):
    """bare legs or tights. sock (rect, height, radius): a sock that comes out of the shoe"""
    ys = [.80, .70, .58, .50, .458, .41, .34, .27, .18, .11, .05]; w = lambda y: np.interp(-y, [-.80, -.70, -.58, -.458, -.41, -.33, -.27, -.18, -.11, -.05], [.066, .062, .053, .0425, .040, .0425, .040, .031, .0265, .0265]) * k; ys = [y1] + [y for y in ys if y < y1 - .02 and y >= end] if not s.lo else [y for y in (y1, .458, .33, .06) if y <= y1 and y >= end]
    T = [(y, np.interp(-y, [-.835, -.458, -.086], [H0[0] - .006, K0[0], F0[0]]), w(y), w(y) * 1.12, w(y) * (1.12 + .16 * math.exp(-((y - .34) / .08) ** 2)), np.interp(-y, [-.80, -.458, -.34, -.086], [0, .006, -.004, -.012])) for y in ys]
    for side in 'lr': s.tube(side, T, rect, dense(s.lo, 8, 5), w_leg(side), made, 0, 'leg')
    if sock: r, y, q = sock; [s.tube(side, [(y - .012, F0[0], q * .97, q * 1.10, q * 1.16, -.012), (y, F0[0], q * 1.06, q * 1.18, q * 1.24, -.012), (y - .02, F0[0], q * 1.02, q * 1.14, q * 1.2, -.012), (.06, F0[0], q, q * 1.1, q * 1.16, -.012)][s.lo:], r, dense(s.lo, 8, 5), w_leg(side), 'cloth', 0, 'leg') for side in 'lr']
def pocket(s, side, a, y, w, h, d, rect, T):
    """a pocket that stands out, on the outside of a trouser leg. a: angle round the leg"""
    m = 1 if side == 'l' else -1; q = curve([(r[0], *r[1:]) for r in T])(y); x, z = oval(np.array(a), q[1] + .002, q[2] + .002, q[3] + .002, 2.15); c = A((q[0] + x) * m, y, z + q[4]); out = unit(A(math.sin(a) * m, 0, math.cos(a))); X = A(out[2], 0, -out[0]) * m; s.box(c, X * w / 2, A(0, h / 2, 0), out * d, rect, w_leg(side), .10)
def bow(s, c, rect, uv, k=1., W=None, back=False, tails=True):
    """a bow with two loops and two ends"""
    if s.lo: return
    W = W or w_skirt(s); z = -1 if back else 1
    for m in (1, -1):
        s.rod([c, c + A(m * .030, .022, .012 * z) * k, c + A(m * .064, .012, .010 * z) * k, c + A(m * .062, -.012, .008 * z) * k, c + A(m * .028, -.012, .008 * z) * k, c], A(.008, .013, .016, .013, .011, .007) * k, uv, W, 3, up=A(0, 0, 1), flat=.6)
        if tails: s.band([c + A(m * .004, -.004, .006 * z) * k, c + A(m * .018, -.07, .012 * z) * k, c + A(m * .026, -.15, .022 * z) * k], .030 * k, rect, W)
    s.rod([c + A(0, .014, .004 * z) * k, c + A(0, -.014, .006 * z) * k], .012 * k, uv, W, 5)
def ribs(s, r, n, col=None, k=.30, w=1.1):
    """knitted ribs: thin upright lines"""
    [s.ink(r, [((i + .5) / n, 0), ((i + .5) / n, 1)], w, k, col) for i in range(n)]
def button(s, a, y, r, uv, prof=None, off=.004, W=None):
    if s.lo: return
    c = s.on(a, y, off, prof); e = unit(s.on(a, y, off + .01, prof) - c); X = unit(np.cross(A(0, 1, 0), e)); Y = np.cross(e, X); t = np.linspace(0, TAU, 6); s.grid(np.stack([np.stack([c + X * r * math.cos(q) + Y * r * math.sin(q) for q in t]), np.tile(c + e * .005, (6, 1))]), np.tile(A(*uv), (2, 6, 1)), W or w_body(s), 'shine', out=c - e * .05)

# ------------------------------------------------------------------ folds: ridges with height (Body.fold), laid as cloth falls: from where it is pulled, crossing where it is pressed together
def f_torso(s, r, k=.26, loose=.5, hem=.0, n=1.):
    """front in the middle (u .5), armpits near u .27 and .73, v .28; the back at u 0 and 1. What you see between the arms is u .36 to .64: the best folds end there"""
    R = s.rng; J = lambda a: R.uniform(-a, a); q = k / .26; H = 3.1 * q * (.75 + .5 * loose); W = 4.8 + 2.4 * loose; s.drape(r, 1.5 * q, 26)
    for m in (1, -1):
        U = lambda u: .5 + (u - .5) * m; v0 = .20 if m > 0 else .23
        for a, b, v, h in ((.715, .575, .335, 1.), (.72, .560, .52, 1.05), (.735, .620, .72, .9), (.75, .685, .98, .8)): # pulled from the armpit over the chest
            b += J(.022); v += J(.04); s.fold(r, [(U(a), v0 + J(.02)), (U(a + (b - a) * .5 + .010), v0 + (v - v0) * .38 + J(.02)), (U(b), v)][::1 if m > 0 else 1], W * R.uniform(.7, 1.05), H * h * R.uniform(.8, 1.1), (.12, .75))
        for b, v in ((.93, .50), (.875, .80)): s.fold(r, [(U(.765), .24 + J(.02)), (U(.82), .33 + J(.03)), (U(b + J(.02)), v + J(.04))], W * .9, H * .8, (.10, .7)) # and to the back
        y = .56 + J(.04)
        for i in range(3 + (loose > .5)): # pressed together in the side of the waist, running out towards the middle
            e = (.565, .625, .545, .60)[i % 4] + J(.02); s.fold(r, [(U(.80), y + .045 + J(.015)), (U(.70), y + .030), (U((.70 + e) / 2), y + .004 + J(.012)), (U(e), y - .030 + J(.02))], W * R.uniform(.55, .85), H * R.uniform(.8, 1.05), (.35, .7)); y += .105 + J(.018)
        u = R.uniform(.575, .625); s.fold(r, [(U(u), .46 + J(.06)), (U(u + .012 + J(.015)), .72), (U(u + J(.03)), 1.02)], W * 1.15, H * .85, (.55, .06)) # hanging
        u = R.uniform(.88, .95); s.fold(r, [(U(u), .38 + J(.05)), (U(u - .02), .66), (U(u + J(.03)), 1.02)], W * 1.3, H * .7, (.6, .08))
    u = .5 + J(.03); s.fold(r, [(u - .035, .58 + J(.05)), (u + .004, .80), (u - .012 + J(.02), 1.02)], W, H * (.45 + .4 * loose), (.6, .06))
    s.fold(r, [(.56, .055), (.60, .12), (.66, .16)], W * .6, H * .6, (.3, .6)); s.fold(r, [(.44, .055), (.40, .12), (.34, .16)], W * .6, H * .6, (.3, .6)) # from the neck to the shoulder
    if hem:
        for i in range(int(13 * n)): u = (i + .5 + J(.4)) / (13 * n); s.fold(r, [(u, 1.02), (u + J(.014), 1 - hem * R.uniform(.5, 1.))], 3.2, H * .8, (.02, .85))
def f_sleeve(s, r, k=.28, cuff=.0, elbow=.52, loose=.5, end=1.):
    """u: 0 and 1 behind, .25 at the body, .5 in front, .75 outside"""
    R = s.rng; J = lambda a: R.uniform(-a, a); q = k / .28; H = 2.7 * q * (.8 + .4 * loose); W = 3.8 + 1.7 * loose; s.drape(r, 1.2 * q, 18)
    for a, b, c in (((.22, .06), (.38, .13), (.60, .15)), ((.24, .13), (.41, .22), (.64, .27)), ((.27, .20), (.40, .31), (.55, .40)), ((.26, .10), (.12, .18), (-.04, .22))): s.fold(r, [a, (b[0], b[1] + J(.02)), (c[0], c[1] + J(.03))], W * R.uniform(.75, 1.), H * R.uniform(.8, 1.), (.08, .7)) # from the armpit round the front
    if end > .5: # the bend: rings that meet inside and run out in front and outside
        for d, h in ((-.125, .75), (-.055, 1.), (.020, 1.1), (.095, .85)): a = J(.03); s.fold(r, [(.18 + a, elbow + d + .01), (.36, elbow + d * 1.2 + J(.012)), (.52, elbow + d * 1.45), (.72 + J(.06), elbow + d * 1.9 + .03)], W * .72, H * h, (.12, .65)); s.fold(r, [(.22 + a, elbow + d + .02), (.08, elbow + d * 1.3 + .02), (-.10 + J(.03), elbow + d * 1.9 + .03)], W * .7, H * h * .8, (.12, .6))
        s.fold(r, [(.80, .14), (.77 + J(.02), .30), (.70, elbow - .05)], W * 1.2, H * .8, (.4, .5)); s.fold(r, [(.56, elbow + .10), (.60 + J(.02), elbow + .23), (.55, min(1., elbow + .40))], W * 1.05, H * .8, (.3, .4)); y = min(.97, end) - .045
        for i in range(2 + (loose > .5)): a = (.62, .40, .86)[i] + J(.08); s.fold(r, [(a - .30, y - .022), (a, y + .012), (a + .28, y - .020)], W * .72, H * .95, (.35, .35)); s.fold(r, [(a + .24, y + .004), (a + .5, y + .016), (a + .74, y - .008)], W * .65, H * .8, (.35, .35)); y -= .062 + J(.01) # pushed up above the cuff
    if cuff:
        for i in range(8): u = (i + .5 + J(.35)) / 8; s.fold(r, [(u, 1.), (u + J(.03), 1 - cuff * R.uniform(.5, 1))], 3., H * .8, (.02, .85))
def f_leg(s, r, k=.28, stack=0., knee=.50, crease=False, loose=.4):
    """inside u .25, front .5, outside .75"""
    R = s.rng; J = lambda a: R.uniform(-a, a); q = k / .28; H = 2.9 * q * (.8 + .5 * loose); W = 4.3 + 2. * loose; s.drape(r, 1.3 * q, 22)
    for a, b, c in (((.24, .02), (.40, .060), (.66, .055)), ((.24, .05), (.40, .125), (.68, .175 + J(.02))), ((.25, .08), (.37, .195), (.58, .31 + J(.03))), ((.26, .12), (.33, .26), (.42, .40)), ((.26, .03), (.12, .08), (-.06, .09)), ((.25, .07), (.15, .17), (.06, .26 + J(.03)))): s.fold(r, [a, b, c], W * R.uniform(.7, 1.), H * R.uniform(.8, 1.05), (.06, .7)) # from the crotch
    s.fold(r, [(.72, .10), (.68 + J(.02), .25), (.60 + J(.03), .42)], W * 1.4, H * .7, (.4, .5))
    for d, h in ((-.060, .85), (-.012, 1.), (.042, 1.), (.095, .7)): a = J(.02); s.fold(r, [(.80 + a, knee + d * 1.3 - .01), (1.0, knee + d), (1.20 + J(.04), knee + d * 1.4 + .015)], W * .62, H * h, (.3, .5)); s.fold(r, [(.22, knee + d + J(.01)), (.36, knee + d * 1.5 + .010), (.56 + J(.06), knee + d * 2.2 + .030)], W * .72, H * h * .9, (.12, .7)) # behind the knee, and round to the front
    s.fold(r, [(.80, knee - .075), (.68, knee - .025), (.52, knee + .012 + J(.01))], W * .75, H * .9, (.1, .7)); s.fold(r, [(.82, knee + .04), (.70, knee + .06), (.58, knee + .11 + J(.01))], W * .7, H * .75, (.1, .7)); s.fold(r, [(.47 + J(.03), knee + .09), (.44, knee + .22), (.50 + J(.03), knee + .40)], W * 1.3, H * .8, (.4, .4)); s.fold(r, [(.80, knee + .10), (.84, knee + .24), (.78, knee + .42)], W * 1.3, H * .6, (.4, .4))
    y = .958
    for i in range(int(2 + stack * 5)): # what lies on the shoe
        a = (.52, .30, .70, .45, .6)[i % 5] + J(.06); g = 1 - i * .10
        for b in (a, a + .5): s.fold(r, [(b - .27, y - .018 + J(.006)), (b, y + .012), (b + .25, y - .014 + J(.008))], W * (.60 + .3 * stack), H * g * (.65 + .6 * min(1, stack * 2)), (.3, .3))
        y -= .040 + .012 * R.random()
    if crease: s.ink(r, [(.5, .03), (.5, .97)], 1., .30); s.ink(r, [(.52, .03), (.52, .97)], 1.2, .30, np.minimum(1, s.area(r).mean((0, 1)) * 1.3)); s.ink(r, [(.01, .05), (.01, .97)], 1., .3)
def f_skirt(s, r, k=.28, n=7, start=.02, wide=7., sway=.02):
    """long folds from the waist, wider and higher to the hem, a shorter one between them here and there"""
    R = s.rng; J = lambda a: R.uniform(-a, a); q = k / .28
    for i in range(n):
        u = (i + .5 + J(.20)) / n; s.fold(r, [(u + J(.008), start + R.uniform(0, .08)), (u + J(sway), .5), (u + J(sway) * 1.6, 1.06)], wide * R.uniform(.55, .85), 2.6 * q * R.uniform(.8, 1.2), (.75, .02), .35)
        if R.random() < .6: v = R.uniform(.35, .6); s.fold(r, [(u + .5 / n, v), (u + .5 / n + J(.01), (v + 1) / 2), (u + .5 / n + J(sway), 1.05)], wide * .5, 1.8 * q, (.8, .02), .4)
def hemline(s, r, v=.965, col=None, u0=0., u1=1., k=.42):
    s.ink(r, [(u0, v), (u1, v)], .9, k)
    if col is not None: s.stitch(r, [(u0, v - .018), (u1, v - .018)], col, 2.4, .7, .7)
