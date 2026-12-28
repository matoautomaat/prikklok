"""WOLKENTUIN, the edge of the great lion turtle's back, seen from near: a thick overhanging brink of earth and rock on an old shell, moss over its shoulder,
roots and vines that hang from it all round like a curtain, and what grew on it: rocks, small trees, ferns. Where you stand and land it is as it always was.

    python scute.py <assets folder>      ->  shellnear.pack (lt_shell, lt_growth), scute.webp scute_n.webp (+ _s): four pieces of the brink next to each other
"""
import sys, os, math, gzip, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]   # the ones beside it first, the rest from art/sky
import turtle as T, lion as L
from turtle import A, PI, TAU, unit, sm, mix, hexc, HX, HZ, PLATES
from lion import grain, cells, W1, picture
SPLIT = .86                                                                     # above it the brink from the lawn to its lowest lip, under it the dark side that lies on the shell
W = lambda a: np.asarray(a)[..., None]
def sheet(size=2048):
    """four pieces side by side: turf that hangs over, layers of rock with ledges, wet earth with roots"""
    w = size // 4; col, H = np.zeros((size, size, 3)), np.zeros((size, size)); V, U = np.meshgrid((np.arange(size) + .5) / size, (np.arange(w) + .5) / w, indexing='ij'); st, st2, dk, wet, earth = [hexc(q) for q in ('#7B715D', '#A69A80', '#2E261F', '#5B5547', '#5E4430')]; mo, li, lc = hexc('#3F6230'), hexc('#93AC55'), hexc('#CFD3AE')
    X = U * 14; Y = V / SPLIT * 40
    for k in range(4):
        wrap = lambda f: f(X) * W(1 - U)[..., 0] + f(X - 14) * U                # the left side goes on where the right one ends
        g = lambda sx, sy, o=2, e=0: wrap(lambda x: grain(x * sx, Y * sy, k * 9. + e, o)); n1, n2, n3 = g(.28, .28, 3), g(.10, .10, 2, 2), g(1.7, 1.7, 2, 7)
        bed = Y * .24 + 1.5 * g(.12, .06, 2, 4) + .30 * n1; ly = np.floor(bed); f = bed - ly; tone = L.DICE[ly.astype(int) & 63, k * 7, 3]; ledge = sm(.0, .16, f) * sm(1.0, .80, f); e, t2, _ = cells(X * .15 + .37 * ly + .9 * n1, bed * .9 + .5 * n2, k * 5 + 3); joint = sm(.015, .10, e)
        c = mix(st, st2, W(np.clip(.45 + .30 * tone + .30 * t2 + .35 * n1, 0, 1))); c = c * W(mix(.44, 1.0, ledge) * mix(.62, 1.0, joint) * (1 + .14 * n3 + .10 * n2)); h = .75 * ledge * (.7 + .3 * tone) + .45 * joint + .10 * n3 + .25 * n1
        c = mix(c, c * hexc('#8E9A78') * 1.1, W(sm(.0, .7, g(.7, .06, 2, 50)) * .55)); lic = sm(.42, .64, g(.75, .75, 2, 30) + .25 * n2); c = mix(c, lc * W(.85 + .15 * n3), W(lic * .5 * ledge))
        low = sm(.70, .92, V / SPLIT + .10 * n1); c = mix(c, mix(earth * .62, earth * 1.1, W(np.clip(.5 + .5 * n1 + .3 * n3, 0, 1))), W(low * .9)); h = mix(h, .25 * n1 + .12 * n3, low * .8)
        for j in range(5):                                                      # roots that run down over the rock
            r = L.DICE[j, k, :4]; x0 = (r[0] * .5 + .5) * 14; line = x0 + 1.3 * np.sin(Y * (.16 + .06 * r[1]) + r[2] * 6) + .5 * g(.0001, .25, 1, 60 + j); d = np.abs((X - line + 7) % 14 - 7); th = (.16 + .10 * (r[3] + 1)) * sm(6, 12, Y) * (.6 + .4 * V); m = sm(1.0, .55, d / np.maximum(th, .02)) * (Y > 6); c = mix(c, mix(hexc('#4E3B29'), hexc('#8A714F'), W(np.clip(1 - d / np.maximum(th, .02), 0, 1))) * W(1 + .15 * n3), W(m)); h = np.maximum(h, m * (.7 + .5 * (1 - np.clip(d / np.maximum(th, .02), 0, 1) ** 2))); c = c * W(1 - .35 * sm(2.6, 1.0, d / np.maximum(th, .02)) * (1 - m) * (Y > 6))
        bl = .35 * g(2.8, 2.8, 2, 5) + .75 * g(8.5, 8.5, 2, 9); hangs = sm(.62, .34, V / SPLIT - .22 * g(.55, .02, 2, 80) - .10 * n1) ; m = np.clip(np.maximum(hangs, sm(.35, .75, n2 + .35 * n1 + .5 * sm(.7, .95, f)) * sm(.95, .7, V / SPLIT) * .9), 0, 1); mc = mix(mo, li, W(np.clip(.42 + .55 * bl + .25 * n1, 0, 1))) * W(.72 + .38 * sm(-.5, .5, bl)); edge = sm(.05, .5, m) * sm(.98, .6, m); c = mix(c, mc * W(1 - .35 * edge), W(sm(.25, .55, m) * .97)); h = h * (1 - .6 * m) + m * (.55 + .20 * bl)
        be = sm(SPLIT - .004, SPLIT + .004, V); b = mix(earth * .42, wet * .7, W(np.clip(.5 + .6 * n1 + .3 * n3, 0, 1))); c = mix(c, b, W(be)); h = mix(h, .2 * n1 + .1 * n3, be); col[:, k * w:(k + 1) * w] = c; H[:, k * w:(k + 1) * w] = h
    from scipy.ndimage import gaussian_filter as blur
    cav = H - blur(H, 7 * size / 2048); col = np.clip(col * (1 + np.clip(cav * 1.3, -.35, .25) + np.clip(-np.gradient(blur(H, 1), axis=0) * 2.4, -.2, .2))[..., None], 0, 1); dx = np.gradient(H, axis=1) * w / 14; dy = np.gradient(H, axis=0) * size * SPLIT / 40; return col, unit(np.stack([-np.clip(dx, -2, 2) * .8, -np.clip(dy, -2, 2) * .8, np.ones_like(H)], -1))
BRINK = A((-6, -4.5), (-2.4, -2.6), (-.5, -.5), (.8, .85), (2.4, 1.7), (4.8, 1.8), (7.8, 1.0), (10.6, -.9), (12.6, -3.6), (13.8, -7.4), (14.0, -11.6), (12.9, -15.6), (10.0, -18.2), (5.0, -18.6), (-1.5, -16.0)).reshape(-1, 2)   # metres out from the edge of the lawn, and height
def brink(cols, prof=BRINK, rough=1.35):
    """rows of points round the oval: a lip of rock that leans out, broken into ledges, with tongues of earth below. Answer: [rows, columns, 3], how far round (0..1)"""
    n = 720; th = np.linspace(0, TAU, n + 1); e = np.stack([HX * np.cos(th), 0 * th, HZ * np.sin(th)], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]; s /= s[-1]; u = np.linspace(0, 1, cols + 1); th = np.interp(u, s, th); e = np.stack([HX * np.cos(th), 0 * th, HZ * np.sin(th)], 1); nn = unit(np.stack([np.cos(th) / HX, 0 * th, np.sin(th) / HZ], 1)); R = []; cx, cz = np.cos(th) * 8, np.sin(th) * 8
    for i, (d, y) in enumerate(prof):
        k = sm(4.0, 10.0, d) * rough if y > -14 or d > 6 else 0; big = grain(cx * .55, cz * .55, 3. + y * .05, 2); fine = grain(cx * 1.9, cz * 1.9, y * .34 + 9, 2); hang = sm(-9, -14, y) * (d > 6); o = d + k * (2.6 * big + 1.8 * fine); yy = y + k * (1.4 * grain(cx * .8, cz * .8, y * .1 + 40, 2)) - hang * rough * 3.4 * np.clip(grain(cx * 1.5, cz * 1.5, 70., 2) + .25, 0, 1); R.append(e + nn * o[:, None] + np.stack([0 * th, yy, 0 * th], 1)); R[-1][-1] = R[-1][0]
    return np.array(R), u, th, nn
def rim(cols=PLATES * 7):
    """the brink with its picture, and hanging tongues of moss and root that every phone sees"""
    R, s, th, nn = brink(cols); m, n = R.shape[:2]; a = np.gradient(R, axis=0); b = np.gradient(R, axis=1); b[:, 0] = b[:, -1] = (R[:, 1] - R[:, -2]) / 2; N = unit(np.cross(a, b)); N = N * np.sign((N[8] * nn).sum()); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R.mean(1) * 0 + R[:, n // 8], axis=0), axis=1))]; low = 12; v = np.where(np.arange(m) <= low, ln / ln[low] * (SPLIT - .004), SPLIT + .004 + (ln - ln[low]) / (ln[-1] - ln[low]) * (1 - SPLIT - .01)); I = np.arange(m * n).reshape(m, n)
    t = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); X, NN = R.reshape(-1, 3), N.reshape(-1, 3); w3 = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); t = np.where((np.einsum('ij,ij->i', w3, NN[t].sum(1)) < 0)[:, None], t[:, ::-1], t); i = t.reshape(-1); u = np.tile(s, m) * PLATES; mid = u[t].mean(1); p = np.repeat(np.floor(mid).astype(int), 3); x = np.clip(u[i] - p, .003, .997); row = np.repeat(np.arange(m), n)[i]; U = np.stack([(p % 4 + x) / 4, v[row]], 1); deep = np.interp(row, [0, 1, 2, 3, 9, 12, 14], [.45, .65, .9, 1, .95, .62, .40]); P, N_, C = X[i], NN[i], np.stack([deep] * 3, 1); F = np.arange(len(i)).reshape(-1, 3)
    r = np.random.default_rng(77); VP, VN, VU, VC, VT = [], [], [], [], []
    for q in range(118):                                                        # a tongue: narrow, a little turned, ending in a point
        c = r.integers(0, cols); j = r.choice([10, 11, 11, 12]); at = R[j, c]; o = nn[c]; side = unit(np.cross(o, A(0, 1, 0))); l = r.uniform(6, 17) * (1.25 if r.random() < .2 else 1); wd = r.uniform(.7, 1.9); u0 = r.integers(0, 4) / 4 + r.uniform(.03, .15); k0 = len(VP); bend = r.normal() * 1.2
        for g_, ww in ((0, 1.), (.45, .72), (.8, .36), (1., 0.)):
            mid_ = at - o * (.9 * g_) + A(0, -l * g_ + .8, 0) + side * bend * math.sin(g_ * 3)
            for z_ in ((-1, 1) if ww else (0,)): VP.append(mid_ + side * z_ * wd * ww); VN.append(unit(o + side * z_ * .5)); VU.append((u0 + .05 * (z_ + 1) * .5, .02 + .13 * g_)); VC.append([mix(.95, .62, g_)] * 3)
        for x_ in ((0, 2, 1), (1, 2, 3), (2, 4, 3), (3, 4, 5), (4, 6, 5)): VT.append([k0 + y_ for y_ in x_])
    VP, VN, VT = np.array(VP), np.array(VN), np.array(VT); w3 = np.cross(VP[VT[:, 1]] - VP[VT[:, 0]], VP[VT[:, 2]] - VP[VT[:, 0]]); VT = np.where((np.einsum('ij,ij->i', w3, VN[VT].sum(1)) < 0)[:, None], VT[:, ::-1], VT)
    BV, BN, BU, BC, BT = [P, VP], [N_, VN], [U, np.array(VU)], [C, np.array(VC)], [F, VT + len(P)]; k = len(P) + len(VP)
    for q in range(82):                                                         # the forest that has grown over its shoulder: round crowns against the outer slope, not higher than you can look over
        a = r.uniform(0, TAU); front = min(abs((a + PI) % TAU - PI), 9) < .34; d = r.uniform(7.5, 13.5); z_ = r.uniform(3.0, 5.6) * (.6 if front else 1); y = float(np.interp(d, [4.8, 7.8, 10.6, 12.6, 14], [1.8, 1.0, -.9, -3.6, -8])) - z_ * (.62 if front else .30) ; o = unit(A(math.cos(a) / HX, 0, math.sin(a) / HZ)); at = A(HX * math.cos(a), y, HZ * math.sin(a)) + o * d; m_ = 7; hh = r.uniform(.75, 1.0); rows = ((.62, -.55), (1.0, -.05), (.86, .45), (.45, .82)); V = [at + A(math.cos(t) * w_ * z_, h_ * z_ * hh, math.sin(t) * w_ * z_) * r.uniform(.88, 1.12) for w_, h_ in rows for t in np.arange(m_ + 1) / m_ * TAU]; 
        for w_ in range(4): V[w_ * (m_ + 1) + m_] = V[w_ * (m_ + 1)]
        V = np.array(V + [at + A(0, z_ * hh, 0)]); n_ = unit(V - at + A(0, .2, 0)); f = [x for w_ in range(3) for g_ in range(m_) for x in ((w_ * (m_ + 1) + g_, (w_ + 1) * (m_ + 1) + g_, (w_ + 1) * (m_ + 1) + g_ + 1), (w_ * (m_ + 1) + g_, (w_ + 1) * (m_ + 1) + g_ + 1, w_ * (m_ + 1) + g_ + 1))] + [(3 * (m_ + 1) + g_, 4 * (m_ + 1), 3 * (m_ + 1) + g_ + 1) for g_ in range(m_)]; u0 = r.integers(0, 4) / 4; uu = np.r_[[(u0 + .02 + .21 * (g_ / m_), .03 + .24 * (1 - w_ / 4)) for w_ in range(4) for g_ in range(m_ + 1)], [(u0 + .125, .02)]]; sh = r.uniform(.8, 1); BV.append(V); BN.append(n_); BU.append(uu); BC.append(np.stack([np.r_[np.repeat([.34, .66, .92, 1.0], m_ + 1), 1.0] * sh] * 3, 1)); BT.append(np.array(f) + k); k += len(V)
    return np.concatenate(BV) / 8, np.concatenate(BN), np.concatenate(BU), np.concatenate(BC), np.concatenate(BT)
def crown(cols=11, rows=6):
    """one tree crown, half-width 1 (kept as 1/8), made of lobes: drawn many times by echo/turtle_forest.js. The turf of the sheet as leaves"""
    r = np.random.default_rng(12); lobes = [(unit(A(math.cos(a), h, math.sin(a))), q) for a, h, q in [(i * 1.256 + r.uniform(-.2, .2), r.uniform(-.1, .35), r.uniform(.44, .56)) for i in range(5)] + [(.5, 1.6, .5), (2.7, 1.3, .54), (4.4, 1.5, .5)]]; V, U, C = [], [], []
    for j in range(rows):
        e = math.radians(np.interp(j, [0, rows - 1], [-42, 90]))
        for i in range(cols + 1):
            a = (i % cols + .5 * (j % 2)) / cols * TAU; d = A(math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)); R = .52
            for c, q in lobes: b = d @ c * .52; k = q * q - (.52 ** 2 - b * b); R = max(R, b + math.sqrt(k)) if k > 0 else R
            V.append(d * R * A(1, .82, 1)); U.append((.02 + .21 * i / cols, .03 + .22 * (1 - j / (rows - 1)))); C.append([(.36 + .64 * j / (rows - 1)) * mix(.62, 1.12, min(1, max(0, (R - .6) / .42)))] * 3)
    V = np.array(V); w = cols + 1; f = [x for j in range(rows - 1) for i in range(cols) for x in ((j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1), (j * w + i, (j + 1) * w + i + 1, j * w + i + 1))]; f = [t for t in f if len({tuple(np.round(V[q], 4)) for q in t}) == 3]; f = np.array(f); n = np.zeros_like(V); g = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); [np.add.at(n, f[:, q], g) for q in range(3)]
    for j in range(rows): n[j * w] = n[j * w + cols] = n[j * w] + n[j * w + cols]
    n[-w:] = A(0, 1, 0); n = unit(n * np.sign((n * V).sum())); return V / 8, unit(n * .7 + unit(V) * .5), np.array(U), np.clip(np.array(C), 0, 1), f
def growth():
    r = np.random.default_rng(31); S, F_ = [], []                              # S: stone (scute sheet), F_: leaves and roots (mane sheet)
    edge = lambda th, d, y=0.: A(HX * math.cos(th), y, HZ * math.sin(th)) + unit(A(math.cos(th) / HX, 0, math.sin(th) / HZ)) * d
    lie = lambda d: float(np.interp(d, [0, 2.4, 4.8, 7.8, 10.6, 12.6], [.2, 1.7, 1.8, 1.0, -.9, -3.6]))   # how high the rim is, d metres out
    def card(p, up, side, l, wd, strip, tint, bend=0., segs=2):
        P, N, U, C, t = [], [], [], [], []; up, side = unit(up), unit(side); n = unit(np.cross(side, up))
        for j in range(segs + 1):
            a = j / segs
            for e in (-1, 1): P.append(p + up * l * a + side * e * wd / 2 + n * bend * l * a * a); N.append(unit(n * .4 + A(0, .9, 0) + side * e * .3)); U.append(((strip + (.03 if e < 0 else .97)) / 8, a * .98 + .01)); C.append([tint * mix(.75, 1, a)] * 3)
            if j: b = 2 * j; t += [(b - 2, b - 1, b), (b - 1, b + 1, b)]
        F_.append([np.array(P), np.array(N), np.array(U), np.array(C), np.array(t)])
    def rock(p, s, sq=(1, .75, 1)):
        g = (1 + 5 ** .5) / 2; V = unit(A(-1, g, 0, 1, g, 0, -1, -g, 0, 1, -g, 0, 0, -1, g, 0, 1, g, 0, -1, -g, 0, 1, -g, g, 0, -1, g, 0, 1, -g, 0, -1, -g, 0, 1).reshape(-1, 3)); t = np.array([0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]).reshape(-1, 3); k = {}; V = list(V)
        def half(a, b):
            q = (min(a, b), max(a, b))
            if q not in k: V.append(unit(V[a] + V[b])); k[q] = len(V) - 1
            return k[q]
        t = np.array([x for a, b, c in t for x in ((a, half(a, b), half(c, a)), (half(a, b), b, half(b, c)), (half(c, a), half(b, c), c), (half(a, b), half(b, c), half(c, a)))]); V = np.array(V); se = r.uniform(0, 50); V = V * (1 + .30 * grain(V[:, 0] * 1.3 + se, V[:, 1] * 1.3, V[:, 2] * 1.3))[:, None]; cut = unit(r.normal(size=(3, 3)) + [0, .4, 0])
        for q in cut: d = V @ q; V = V - q * np.clip(d - .72, 0, 9)[:, None]
        c, s_ = math.cos(se), math.sin(se); V = V * A(*sq); V = V @ A(c, 0, s_, 0, 1, 0, -s_, 0, c).reshape(3, 3); f = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); flat = unit(f); smo = np.zeros_like(V); [np.add.at(smo, t[:, i], f) for i in range(3)]; smo = unit(smo); i = t.reshape(-1); N = unit(np.repeat(flat, 3, 0) * .5 + smo[i]); q = V[i]; ax = np.argmax(np.abs(np.repeat(flat, 3, 0)), 1); uv = np.stack([np.where(ax == 0, q[:, 2], q[:, 0]), np.where(ax == 1, q[:, 2], -q[:, 1])], 1); uv = uv * .075 * min(s / 2, 1.3) + [r.integers(0, 4) / 4 + .125, .36]; top = sm(.2, .8, N[:, 1])[:, None]; C = mix(A(.74, .82, .92), A(.74, .96, .60), top) * sm(-1.0, .3, q[:, 1:2]) ** .5; S.append([p + q * s, N, uv, np.clip(C, .15, 1), np.arange(len(i)).reshape(-1, 3)])
    def tree(p, h, lean):
        """a small crooked tree: a trunk of a few pieces and leaves as crossed ferns and vines"""
        q = [p]; d = unit(A(0, 1, 0) + lean * .5)
        for j in range(4): d = unit(d + r.normal(size=3) * .22 + A(0, .12, 0) + lean * .10 * (j - 1)); q.append(q[-1] + d * h / 4)
        n = 6; P, N, U, C, t = [], [], [], [], []
        for j, c in enumerate(q):
            rr = h * mix(.055, .018, j / 4) * (1.6 if j == 0 else 1)
            for i in range(n + 1): a = i / n * TAU; o = A(math.cos(a), 0, math.sin(a)); P.append(c + o * rr); N.append(o); U.append((.02 + .2 * i / n, .45 + .06 * j)); C.append((.52, .40, .30))
            if j: b = j * (n + 1); t += [x for i in range(n) for x in ((b - n - 1 + i, b + i, b + i + 1), (b - n - 1 + i, b + i + 1, b - n + i))]
        S.append([np.array(P), np.array(N), np.array(U), np.array(C), np.array(t)])
        for c, k in ((q[4], 13), (q[3], 10), (q[2] + (q[2] - q[1]) * .3, 6)):
            for i in range(k): a = r.uniform(0, TAU); e = r.uniform(-.15, 1.1); o = unit(A(math.cos(a), e, math.sin(a))); card(c + o * .2, o, np.cross(o, A(.2, 1, .1)), h * r.uniform(.36, .56), h * r.uniform(.32, .46), r.choice([6, 7, 7, 7]), r.uniform(.9, 1), -.32, 2)
    away = lambda th: min(abs((th + PI) % TAU - PI), 9) > .42                    # not before the face
    for i in range(34):
        th = r.uniform(0, TAU)
        d = r.uniform(3.0, 9.0)
        if away(th): k = r.uniform(.8, 2.4); rock(edge(th, d, lie(d) + k * .12), k, (1, r.uniform(.6, 1.1), 1))
    for th in (.62, 1.18, 1.95, 2.42, 2.95, 3.5, 4.05, 4.62, 5.2, 5.66):
        for k in range(r.integers(1, 3)): a = th + r.uniform(-.05, .05); o = unit(A(math.cos(a) / HX, 0, math.sin(a) / HZ)); d = r.uniform(3.5, 7.5); tree(edge(a, d, lie(d) - .5), r.uniform(3.2, 5.6), o)
        rock(edge(th + .03, 5.5, 1.8), r.uniform(1.4, 2.6)); [card(edge(th + r.uniform(-.09, .09), 4.5, 1.7), A(r.normal() * .5, 1, r.normal() * .5), A(r.normal(), 0, r.normal()), r.uniform(1.4, 2.6), r.uniform(.8, 1.3), 6, r.uniform(.7, 1), -.3) for _ in range(5)]
    for i in range(26):                                                         # trees that hang on to the outer slope, crowns no higher than the lawn's hedge
        a = r.uniform(0, TAU)
        if away(a): d = r.uniform(8.5, 12.0); tree(edge(a, d, lie(d) - .6), r.uniform(4.0, 6.5), unit(A(math.cos(a) / HX, 0, math.sin(a) / HZ)) * 1.5)
    for i in range(120):                                                        # the curtain: roots and vines that hang over the edge all round
        th = r.uniform(0, TAU); o = unit(A(math.cos(th) / HX, 0, math.sin(th) / HZ)); up = r.random() < .45; d = r.uniform(12.6, 14.8) if up else r.uniform(9.5, 13.6); front = not away(th); card(edge(th, d, r.uniform(-6.5, -3.0) if up else r.uniform(-15.5, -12.0)), A(0, -1, 0) + o * .06, np.cross(o, A(0, 1, 0)), r.uniform(8, 20) * (.6 if front else 1), r.uniform(2.0, 4.2), r.choice([5, 7, 7]), r.uniform(.6, .98), .02, 3)
    def one(l):
        o = 0; q = []
        for p in l: q.append(p[4] + o); o += len(p[0])
        P, N, U, C = [np.concatenate([p[i] for p in l]) for i in range(4)]; return P / 8, unit(N), U, C, np.concatenate(q)
    return one(S), one(F_)
if __name__ == '__main__':
    import garden as G; dst = sys.argv[1]; col, nm = sheet(); picture(col, dst + '/stone_scute.webp', 2048, 66); picture(col, dst + '/stone_scute_s.webp', 1024, 68); picture(nm * .5 + .5, dst + '/stone_scute_n.webp', 1024, 72)
    s, f = growth(); b = G.glb([('lt_shell', {'scute': rim()}), ('lt_growth', {'scute': s, 'leaf': f}), ('lt_crown', {'scute': crown()})], {}).replace(b'"lt_', b'"ls_').replace(b'"lb_', b'"sb_'); g = gzip.compress(b, 9, mtime=0); open(dst + '/stone_shellnear.pack', 'wb').write(g); print(len(g) // 1000, 'kB', 'growth', len(s[4]), len(f[4]))
