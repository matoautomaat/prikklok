"""WOLKENTUIN, the shell of the great lion turtle seen from near (its form and its paint are in carapace.py) and what the land lets grow over its edge:
roots that look for the grooves, stones that lie half in the earth, ferns, grass and vines that hang down over the old horn.

    python scute.py <assets folder> [--shape]    ->  shellnear.pack (lt_shell, lt_growth), scute.webp scute_n.webp (+ _s); --shape: only the pack
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carapace as K
from softbody import grain
from turtle import A, PI, TAU, unit, sm, mix, HX, HZ
def weld(P, N, U, C, t):
    """points that are the same become one: then the land may bend the shell and it stays smooth"""
    q = np.round(np.concatenate([P * 400, U * 4000, C * 40], 1)).astype(np.int64); _, i, j = np.unique(q, axis=0, return_index=True, return_inverse=True); return P[i], N[i], U[i], C[i], j.reshape(-1)[t]
def rim(): P, N, U, C, t = K.near(); P, N, U, C, t = weld(P, N, U, C, t); return P / 8, N, U, C, t

def growth():
    r = np.random.default_rng(31); S, F_ = [], []; v0, vh = K.PATCH            # S: stones and roots (scute sheet), F_: leaves (mane sheet)
    def on(th, s, up=0.):
        """a point on the shell on either side, with the way out of it and the way down along it"""
        a, z = np.array([abs(th)]), 1 if th >= 0 else -1; s = np.array([s]); p, n = K.face(a, s)[0], K.out_of(a, s)[0]; d = unit(K.base(a, s + .02)[0] - K.base(a, np.maximum(s - .02, 0))[0]); m = A(1, 1, z); return p * m + n * m * up, n * m, d * m
    def patch(k, u, v): return np.stack([(k + .04 + .92 * np.clip(u, 0, 1)) / 4, v0 + vh * (.04 + .92 * np.clip(v, 0, 1))], -1)
    def card(p, up, side, l, wd, strip, tint, bend=A(0, 0, 0), segs=2, out=A(0, 1, 0)):
        P, N, U, C, t = [], [], [], [], []; up, side = unit(up), unit(side)
        for j in range(segs + 1):
            a = j / segs
            for e in (-1, 1): P.append(p + up * l * a + side * e * wd / 2 + bend * l * a * a); N.append(unit(out + side * e * .3)); U.append(((strip + (.03 if e < 0 else .97)) / 8, a * .98 + .01)); C.append([tint * mix(.70, 1, a)] * 3)
            if j: b = 2 * j; t += [(b - 2, b - 1, b), (b - 1, b + 1, b)]
        F_.append([np.array(P), np.array(N), np.array(U), np.array(C), np.array(t)])
    def rock(p, s, sq, up):
        g = (1 + 5 ** .5) / 2; V = unit(A(-1, g, 0, 1, g, 0, -1, -g, 0, 1, -g, 0, 0, -1, g, 0, 1, g, 0, -1, -g, 0, 1, -g, g, 0, -1, g, 0, 1, -g, 0, -1, -g, 0, 1).reshape(-1, 3)); t = np.array([0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]).reshape(-1, 3); k = {}; V = list(V)
        def half(a, b):
            q = (min(a, b), max(a, b))
            if q not in k: V.append(unit(V[a] + V[b])); k[q] = len(V) - 1
            return k[q]
        t = np.array([x for a, b, c in t for x in ((a, half(a, b), half(c, a)), (half(a, b), b, half(b, c)), (half(c, a), half(b, c), c), (half(a, b), half(b, c), half(c, a)))]); V = np.array(V); se = r.uniform(0, 50); V = V * (1 + .26 * grain(V[:, 0] * 1.3 + se, V[:, 1] * 1.3, V[:, 2] * 1.3))[:, None]
        for q in unit(r.normal(size=(4, 3)) + [0, .4, 0]): d = V @ q; V = V - q * np.clip(d - .74, 0, 9)[:, None]
        c, s_ = math.cos(se), math.sin(se); V = V * A(*sq) @ A(c, 0, s_, 0, 1, 0, -s_, 0, c).reshape(3, 3); f = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); smo = np.zeros_like(V); [np.add.at(smo, t[:, i], f) for i in range(3)]; low = V[t][..., 1].max(1) > -.40; t, f = t[low], unit(f[low]); smo = unit(smo); i = t.reshape(-1); N = unit(np.repeat(f, 3, 0) * .35 + smo[i]); q = V[i]    # what lies in the earth is left out
        ax = np.argmax(np.abs(np.repeat(f, 3, 0)), 1); uv = np.stack([np.where(ax == 0, q[:, 2], q[:, 0]), np.where(ax == 1, q[:, 2], -q[:, 1])], 1) * s / 9 + r.uniform(.3, .7, 2); top = sm(.1, .8, N[:, 1])[:, None]; C = mix(A(.74, .74, .76), A(.86, .92, .68), top) * sm(-.75, .2, q[:, 1:2]) ** .7; S.append([p + V[i] * s + up * 0, N, patch(r.integers(0, 2), uv[:, 0], uv[:, 1]), C, np.arange(len(i)).reshape(-1, 3)])
    def tube(Q, R, nn, tint=1.):
        """a root: round, along the points Q, lying on the shell"""
        n = 4; P, N, U, C, t = [], [], [], [], []; Q = np.array(Q); D = unit(np.gradient(Q, axis=0)); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; o = r.uniform(0, max(.01, 1 - l[-1] / 9.5))
        for j, c in enumerate(Q):
            e2 = nn[j]; e1 = unit(np.cross(D[j], e2)); e2 = np.cross(e1, D[j])
            for i in range(n + 1): a = i / n * TAU - PI / 2; w = e1 * math.cos(a) + e2 * math.sin(a); P.append(c + w * R[j]); N.append(w); U.append(patch(2, np.array(i / n * .55), np.array(o + l[j] / 9.5))); C.append([tint * mix(.62, 1, .5 + .5 * math.sin(a))] * 3)
            if j: b = j * (n + 1); t += [x for i in range(n) for x in ((b - n - 1 + i, b + i, b + i + 1), (b - n - 1 + i, b + i + 1, b - n + i))]
        S.append([np.array(P), np.array(N), np.array(U), np.array(C), np.array(t)])
    def root(th, s0, l, w, side=0., fork=True):
        k = 6; Q, nn, R = [], [], []; a, s = th, s0; ph = r.uniform(0, 6)
        for j in range(k):
            u = j / (k - 1); p, n, _ = on(a, s, .30 * w * (1 - .5 * u) - (.55 if j == k - 1 else .6 * w * (j == 0))); Q.append(p); nn.append(n); R.append(w * mix(1, .22, u ** .8) * (1 + .12 * r.normal())); s += l / 21 / (k - 1) * r.uniform(.8, 1.2); a += (math.sin(ph + j * 1.5) * .008 + side * .009 + r.normal() * .003)
            if fork and j in (2, 3) and r.random() < .6: root(a, s, l * r.uniform(.30, .5), w * .55, (1 if r.random() < .5 else -1) * 1.4, False)
        Q = np.array(Q)
        for _ in range(2): Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25                              # it bends, it does not break
        Q[:, 1] = np.minimum(Q[:, 1], .30); tube(Q, R, nn, r.uniform(.8, 1.))
    seams = [q for t in K.BIG[1:-1] for q in (t, -t)]
    for th in seams:                                                            # in every groove between the large plates some roots go down, next to each other
        for i in range(2): root(th + r.normal() * .012, r.uniform(.0, .03), r.uniform(5, 10), r.uniform(.24, .42), r.normal() * .3)
    for i in range(20): root(r.uniform(.12, 3.0) * r.choice([-1, 1]), r.uniform(0, .04), r.uniform(2.4, 5.5), r.uniform(.14, .30), r.normal() * .5)
    for i in range(26):
        th = r.uniform(.2, 3.06) * r.choice([-1, 1]); k = r.uniform(.45, 1.5) * (1 if i > 5 else 1.35); p, n, _ = on(th, r.uniform(.03, .13)); rock(p - n * k * .06, k, (r.uniform(.9, 1.3), r.uniform(.6, .8), r.uniform(.8, 1.1)), n)
    for i in range(150):                                                        # grass and ferns on the broken edge: they bow outwards and down
        th = r.uniform(.03, PI - .03) * r.choice([-1, 1]); s = r.uniform(.03, .15) ; p, n, d = on(th, s, -.08); side = np.cross(n, d); o = unit(d * r.uniform(.3, 1.) + n * r.uniform(.5, 1.0) + side * r.normal() * .5 + A(0, .25, 0)); l = r.uniform(.8, 1.9); card(p, o, side + n * r.normal() * .3, l, l * r.uniform(.45, .7), 6, r.uniform(.72, 1.), A(0, -.30, 0) + d * .2, 2, n * .8 + A(0, .5, 0))
    for i in range(30):                                                         # vines that lie over the plates, most of them near a groove
        th = (seams[r.integers(len(seams))] + r.normal() * .05) if i % 3 else r.uniform(.1, 3.0) * r.choice([-1, 1]); l = r.uniform(2.6, 7); w = r.uniform(.8, 1.4); s = r.uniform(.02, .08); P, N, U, C, t = [], [], [], [], []; a = th; g = r.uniform(.85, 1)
        for j in range(5):
            u = j / 4; p, n, d = on(a, s + u * l / 21, .16); side = np.cross(n, d); a += r.normal() * .004
            for e in (-1, 1): P.append(p + side * e * w / 2 * mix(1, .75, u)); N.append(unit(n + side * e * .25)); U.append(((7 + (.03 if e < 0 else .97)) / 8, .01 + .97 * u)); C.append(A(1, .90, .66) * g * mix(.8, 1, u))
            if j: b = 2 * j; t += [(b - 2, b - 1, b), (b - 1, b + 1, b)]
        F_.append([np.array(P), np.array(N), np.array(U), np.array(C), np.array(t)])
    for i in range(22):                                                         # a few thin roots that hang from under the rim
        th = r.uniform(.35, 2.95) * r.choice([-1, 1]); q = K.ring_row(np.array([abs(th)]), 2)[0] * A(1, 1, 1 if th > 0 else -1); o = unit(q * A(1 / HX ** 2, 0, 1 / HZ ** 2)); card(q + o * 1.2 + A(0, 1.0, 0), A(0, -1, 0) + o * .06, np.cross(o, A(0, 1, 0)) + r.normal(size=3) * .3, r.uniform(3, 7.5), r.uniform(.8, 1.7), 5, r.uniform(.55, .85), A(0, 0, 0), 2, o)
    def one(l):
        o = 0; q = []
        for p in l: q.append(p[4] + o); o += len(p[0])
        P, N, U, C = [np.concatenate([p[i] for p in l]) for i in range(4)]; return P, unit(N), U, C, np.concatenate(q)
    s, f = weld(*one(S)), one(F_)
    for P in (s[0], f[0]): e = np.hypot(P[:, 0] / HX, P[:, 2] / HZ); k = np.maximum(1, 1.004 / e); k = np.where(P[:, 1] < -2, 1, k); P[:, 0] *= k; P[:, 2] *= k        # nothing over the ground people walk on
    return (s[0] / 8, *s[1:]), (f[0] / 8, *f[1:])
def picture(a, dst, size, q):
    from PIL import Image; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); im = im if im.size[0] == size else im.resize((size, size), Image.LANCZOS); im.save(dst, quality=q, method=6); print(dst, os.path.getsize(dst) // 1000, 'kB')
if __name__ == '__main__':
    import garden as G; dst = sys.argv[1]
    if '--shape' not in sys.argv: col, nm = K.sheet(); picture(col, dst + '/scute.webp', 2048, 58); picture(col, dst + '/scute_s.webp', 1024, 64); picture(nm * .5 + .5, dst + '/scute_n.webp', 1024, 62)
    s, f = growth(); m = rim(); b = G.glb([('lt_shell', {'scute': m}), ('lt_growth', {'scute': s, 'leaf': f})], {}); g = gzip.compress(b, 9, mtime=0); open(dst + '/shellnear.pack', 'wb').write(g); print(len(g) // 1000, 'kB', 'shell', len(m[4]), len(m[0]), 'growth', len(s[4]), len(f[4]))
