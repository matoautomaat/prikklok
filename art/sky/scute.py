"""WOLKENTUIN, the shell of the great lion turtle seen from near: its rim of 26 old plates with rings of growth, cracks, moss and lichen, and what has
grown on it in all those years: rocks, small trees, ferns and hanging roots. Same shape as shell() in turtle.py (so nothing you stand on moves).

    python scute.py <assets folder>      ->  shellnear.pack (lt_shell, lt_growth), scute.webp scute_n.webp (+ _s): four plates next to each other
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import turtle as T, lion as L
from turtle import A, PI, TAU, unit, sm, mix, hexc, HX, HZ, PLATES
from lion import grain, cells, W1, picture
SPLIT = .70                                                                     # above it the plate, under it the belly
def sheet(size=2048):
    w = size // 4; col, H = np.zeros((size, size, 3)), np.zeros((size, size)); V, U = np.meshgrid((np.arange(size) + .5) / size, (np.arange(w) + .5) / w, indexing='ij'); st, st2, dk, ol = hexc('#75674F'), hexc('#AD9C76'), hexc('#372C24'), hexc('#6A7156'); mo, li, lc = hexc('#4C6B38'), hexc('#8FA655'), hexc('#D9DCB4')
    for k in range(4):
        x, y = U * 2 - 1, V / SPLIT; X, Y = U * 12.5 + k * 40, V / SPLIT * 40; n1, n2, n3 = grain(X * .28, Y * .28, k * 9., 3), grain(X * .10, Y * .10, k * 5. + 2, 2), grain(X * 1.9, Y * 1.9, k * 3. + 7, 2)
        # each plate is two scutes, a high one and a low one, as at the edge of a real shell: rings of growth that follow the outline, all as wide in the middle as at the sides
        cut = [.50, .56, .47, .53][k] + .035 * x * [1, -1, .6, -.8][k] + .008 * n2; lowr = y > cut; y0, y1 = np.where(lowr, cut, .08), np.where(lowr, 1.0, cut); cx, cy = np.where(lowr, [.12, -.20, .16, -.10][k], [-.14, .10, -.08, .18][k]), .40
        yy = (y - y0) / (y1 - y0); ex, ey = (x - cx) / np.where(x > cx, 1 - cx, 1 + cx), (yy - cy) / np.where(yy > cy, 1 - cy, cy); near = np.minimum(1 - np.abs(x), np.minimum(yy, 1 - yy) * 2.0); rho = (np.abs(ex) ** 5 + np.abs(ey) ** 5) ** .2 + .020 * n1 + .012 * n2
        q = 8 * np.clip(rho, 0, 2) ** 1.25 + .10 * n1; ring = q - np.floor(q); step = 1 - np.exp(-((ring - .5) / .075) ** 2) * sm(-1.3, .1, n1 + .3 * n3) * sm(.10, .3, rho); lip_ = sm(.52, .66, ring) * sm(1, .7, ring) * sm(.1, .3, rho); tone = L.DICE[(np.floor(q).astype(int) + 11 * lowr) & 63, k * 7, 3]; edge = sm(.0, .10, near); dome = 1; join = sm(.018, .004, np.abs(y - cut)) 
        a = np.arctan2(ey, ex); ray = sm(.1, .75, grain(np.cos(a) * 5 + k * 7, np.sin(a) * 5, rho * .8, 2) + .35 * grain(np.cos(a) * 16 + k * 7, np.sin(a) * 16, rho * 1.1)); c = mix(st, st2, W(.5 + .45 * n1 + .25 * tone)); c = mix(c, dk * 1.35, W(ray * sm(.10, .4, rho) * .88)); c = mix(c, ol, W(sm(-.1, .8, n2) * .42)); c = mix(c, hexc('#D8C79C'), W(sm(.22, .0, rho) * .45 + sm(.86, 1.0, rho) * .40 * sm(.2, -.4, n1))); c = c * W(mix(.74, 1.0, step) * (1 + .09 * lip_ + .10 * tone + .09 * n2) * (1 + .10 * n3)); h = .13 * step + .05 * lip_ + .05 * n3 + .20 * n1 * .6 + .55 * edge
        e, _, _ = cells(X * .34 + 3 * n2, Y * .34 + 2 * n1, k * 5); crack = sm(.050, .012, e) * sm(.05, .45, n2 + .25 * n1); c = mix(c, dk * .55, W(crack * .85)); h -= .22 * crack
        s = np.abs(x) > .93; seam = np.maximum(sm(.92, 1.0, np.abs(x)), join * .62); h = h - .5 * join; c = mix(c, dk * .50, W(seam * .92)); lic = sm(.46, .66, grain(X * .75, Y * .75, k * 4. + 30, 2) + .25 * n2); c = mix(c, lc * W(.9 + .15 * n3), W(lic * .72 * sm(.95, .8, np.abs(x)))); h += .05 * lic
        bl = .35 * grain(X * 2.8, Y * 2.8, 5. + k, 2) + .75 * grain(X * 8.5, Y * 8.5, 9. + k, 2); m = sm(.10, .42, sm(.36, .02, y) * 1.15 + .55 * n1 + .35 * n2 + .45 * seam * sm(.75, .2, y) - .16); mc = mix(mo, li, W(np.clip(.45 + .55 * bl + .2 * n1, 0, 1))) * W(.75 + .35 * sm(-.5, .5, bl)); c = mix(c, mc, W(m * .96)); h = h * (1 - .55 * m) + m * (.30 + .16 * bl); rag = sm(.30, .75, grain(X * .30 + 9, Y * .30, k * 3. + 21, 2) * sm(.93, .84, np.abs(x)) + .25 * sm(.55, .95, y)) * sm(.38, .6, y) * sm(1.02, .97, np.maximum(np.abs(x), y)); QQ = np.stack([X, Y, 0 * X + k * 9.], -1).reshape(-1, 3); on, bc, bh = L.shellfish(QQ, 1.0, rag.ravel(), k); on2, bc2, bh2 = L.shellfish(QQ, 1.9, np.clip(rag * 1.15, 0, 1).ravel(), k + 5); c = mix(c, bc2.reshape(c.shape), W(on2.reshape(x.shape))); c = mix(c, bc.reshape(c.shape), W(on.reshape(x.shape))); h = h + bh.reshape(x.shape) + .6 * bh2.reshape(x.shape); run = sm(.35, .75, grain(X * .9, Y * .07, k * 8. + 50, 2)) * sm(.2, .45, y) * sm(1.0, .6, y); c = mix(c, c * hexc('#6E7A5A'), W(run * .55)); low = sm(.80, 1.0, y); c = c * W(mix(1, .62, low))
        # the belly: pale plates, stained, with grooves
        X2, Y2 = U * 12.5 + k * 40, (V - SPLIT) / (1 - SPLIT) * 45; e, t2, _ = cells(X2 * .16 + .5 * n1, Y2 * .11 + .35 * n2, 9 + k); g = sm(.02, .10, e); b = mix(hexc('#C9B98E'), hexc('#8C8A68'), W(np.clip(.4 + .3 * t2 + .5 * n2, 0, 1))) * W(mix(.45, 1.0, g) * (1 + .08 * n3)); hb = .3 * g + .06 * n3; be = sm(SPLIT - .004, SPLIT + .004, V); c = mix(c, b * .86, W(be)); h = mix(h, hb, be)
        col[:, k * w:(k + 1) * w] = c; H[:, k * w:(k + 1) * w] = h
    from scipy.ndimage import gaussian_filter as blur
    cav = H - blur(H, 7 * size / 2048); col = np.clip(col * (1 + np.clip(cav * 1.6, -.35, .2))[..., None], 0, 1); dx = np.gradient(H, axis=1) * w / 12.5; dy = np.gradient(H, axis=0) * size * SPLIT / 40; return col, unit(np.stack([-np.clip(dx, -2, 2) * .8, -np.clip(dy, -2, 2) * .8, np.ones_like(H)], -1))
W = lambda a: np.asarray(a)[..., None]
def rim():
    """the points of shell(), but every plate gets its own picture"""
    keep = {}; put = T.put; T.put = lambda n, k, P, N, C, F, **o: keep.update(P=P, N=N, F=F, uv=o['uv']); T.shell(old=True); T.put = put; P, N, F, uv = keep['P'], keep['N'], keep['F'], keep['uv']; u = uv[:, 0] / 34 * PLATES; n = PLATES * 8 + 1; m = len(P) // n; row = np.repeat(np.arange(m), n); R = P.reshape(m, n, 3); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R[:, n // 8 + 4], axis=0), axis=1))]; v = np.where(np.arange(m) < 15, ln / ln[14] * SPLIT, SPLIT + (ln - ln[14]) / (ln[-1] - ln[14]) * (1 - SPLIT)); v[14] = SPLIT - .002
    mid = u[F].mean(1); p = np.clip(np.floor(mid), 0, PLATES - 1).astype(int); r = np.random.default_rng(12); pick = r.integers(0, 4, PLATES); [pick.__setitem__(i, (pick[i] + 1) % 4) for i in range(1, PLATES) if pick[i] == pick[i - 1]]; flip = r.random(PLATES) < .5; tone = r.uniform(.84, 1.0, PLATES); i = F.reshape(-1); pp = np.repeat(p, 3); x = np.clip(u[i] - pp, .004, .996); x = np.where(flip[pp], 1 - x, x); U = np.stack([(pick[pp] + x) / 4, v[row[i]]], 1); deep = np.interp(row[i], [0, 1, 2, 3, 11, 13, 15, 21], [.35, .55, .85, 1, 1, .72, .78, .66]); C = np.stack([tone[pp] * deep] * 3, 1) ** 1.0
    return P[i] / 8, N[i], U, C, np.arange(len(i)).reshape(-1, 3)
def growth():
    r = np.random.default_rng(31); S, F_ = [], []                              # S: stone (scute sheet), F_: leaves and roots (mane sheet)
    edge = lambda th, d, y=0.: A(HX * math.cos(th), y, HZ * math.sin(th)) + unit(A(math.cos(th) / HX, 0, math.sin(th) / HZ)) * d
    lie = lambda d: float(np.interp(d, [0, 3, 6, 9, 12], [1.8, 3.4, 3.1, 1.6, -.4]))   # how high the rim is, d metres out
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
        rock(edge(th + .03, 5.5, 3.2), r.uniform(1.4, 2.6)); [card(edge(th + r.uniform(-.09, .09), 4.5, 2.7), A(r.normal() * .5, 1, r.normal() * .5), A(r.normal(), 0, r.normal()), r.uniform(1.4, 2.6), r.uniform(.8, 1.3), 6, r.uniform(.7, 1), -.3) for _ in range(5)]
    for i in range(64):                                                         # roots and vines that hang over the edge and under it
        th = r.uniform(0, TAU); d = r.uniform(11.4, 13.0); o = unit(A(math.cos(th) / HX, 0, math.sin(th) / HZ)); card(edge(th, d + .9, r.uniform(-5.5, -3.0)), A(0, -1, 0) + o * .10, np.cross(o, A(0, 1, 0)), r.uniform(5, 13), r.uniform(1.6, 3.4), r.choice([5, 5, 7]), r.uniform(.6, .95), .06, 3)
    def one(l):
        o = 0; q = []
        for p in l: q.append(p[4] + o); o += len(p[0])
        P, N, U, C = [np.concatenate([p[i] for p in l]) for i in range(4)]; return P / 8, unit(N), U, C, np.concatenate(q)
    return one(S), one(F_)
if __name__ == '__main__':
    import garden as G; dst = sys.argv[1]; col, nm = sheet(); picture(col, dst + '/scute.webp', 2048, 66); picture(col, dst + '/scute_s.webp', 1024, 68); picture(nm * .5 + .5, dst + '/scute_n.webp', 1024, 72)
    s, f = growth(); b = G.glb([('lt_shell', {'scute': rim()}), ('lt_growth', {'scute': s, 'leaf': f})], {}); g = gzip.compress(b, 9, mtime=0); open(dst + '/shellnear.pack', 'wb').write(g); print(len(g) // 1000, 'kB', 'growth', len(s[4]), len(f[4]))
