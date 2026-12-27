"""UNA (archer): two crossed loops, clear film, lines of wind. FIRST SKETCH, castle art 2 goes on from here."""
import math, numpy as np
from .kit import *
from .kit import W, curl
def leaf(s, x, y, l, a, dark='#4fae5a', light='#d6ff9c'):
    P = [(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)]; s.line(P, .002, .0004, dark, .3, 0, 1, False, belly=l * .20); s.line(P, .001, .0004, light, .8, 0, 1, False, belly=l * .035)
def loop(P): return smooth(P)
def knot(s, loops, w):
    """the loops lie over and under each other in turn"""
    A = [smooth(p, .024) for p in loops]; hit = []
    for i in range(len(A)):
        for j in range(i, len(A)):
            a, b = A[i], A[j]
            for m in range(len(a) - 1):
                p, r = a[m], a[m + 1] - a[m]; q = b[:-1]; t_ = b[1:] - b[:-1]; den = r[0] * t_[:, 1] - r[1] * t_[:, 0]; den = np.where(np.abs(den) < 1e-12, 1e-12, den); o = q - p; u = (o[:, 0] * t_[:, 1] - o[:, 1] * t_[:, 0]) / den; v = (o[:, 0] * r[1] - o[:, 1] * r[0]) / den
                for n in np.nonzero((u >= 0) & (u < 1) & (v >= 0) & (v < 1))[0]:
                    if i == j and abs(n - m) < 4 or (i == j and n < m): continue
                    if np.hypot(*a[m]) > .10: hit.append((i, m, j, int(n)))
    def rope(L, k=1): s.line(L, w * 1.55 * k, w * 1.55 * k, '#123f2c', .05, 0, .9, False); s.line(L, w * k, w * k, '#3fa85c', .45, .05, 1, False); s.line(L + [-.0016, .002], w * .56 * k, w * .56 * k, '#9df07c', .8, .1, 1, False, .003); s.line(L + [-.0028, .004], w * .16, w * .16, '#fbffd8', 1, .3, .9, False)
    for L in A: rope(L)
    seq = {}
    for h, (i, m, j, n) in enumerate(hit): seq.setdefault(i, []).append((m, h, 0)); seq.setdefault(j, []).append((n, h, 1))
    top = {}
    for i in seq:
        for c, (m, h, side) in enumerate(sorted(seq[i])): top.setdefault(h, (i, m) if (c + i) % 2 == 0 else None); top[h] = top[h] or (i, m) if (c + i) % 2 == 0 else top[h]
    for h, (i, m, j, n) in enumerate(hit): a, b = top[h] or (j, n); c = A[a][max(0, b - 3):b + 5]; rope(c)
    return A
def draw(px):
    U = Sheet([(0, 0, 1), (.10, .34), (.40, .80), (.86, 1.15), (1.30, 1.23), (1.52, 1.00), (1.45, .70), (1.30, .50), (1.33, .30), (1.20, .12), (.90, .06), (.45, .08)], px, .12)
    L = Sheet([(0, .02, 1), (.30, .01), (.66, -.01), (.92, -.14), (.95, -.38), (.80, -.55), (.68, -.72), (.62, -.98), (.42, -1.08), (.22, -.90), (.12, -.55), (.04, -.20)], px, .13)
    for i, s in enumerate((U, L)):
        t = s.r / s.far; s.put(s.inn, ramp(t + .1 * (noise(s.X, s.Y, 4, 2) - .5), ('#e9ffd8', '#b9f5c0', '#8fe8d2', '#c9f7ff', '#eaffc4')), .10, .02, .20); s.put(s.inn * sm(.10, 0, s.D), '#d9ffc0', .3, 0, .26)
    lU = [[(0, 0), (.16, .46), (.55, .95), (1.05, 1.21), (1.42, 1.16), (1.50, .88), (1.26, .62), (.92, .46), (.52, .27), (0, 0)], [(0, 0), (.42, .06), (.92, .06), (1.27, .20), (1.31, .46), (1.12, .68), (.86, .80), (.60, .76), (.38, .56), (.18, .28), (0, 0)]]
    lL = [[(0, .02), (.36, .01), (.76, -.05), (.95, -.26), (.84, -.48), (.60, -.50), (.36, -.32), (0, .02)], [(0, .02), (.07, -.38), (.20, -.86), (.42, -1.07), (.62, -.94), (.62, -.68), (.50, -.40), (.32, -.16), (0, .02)]]
    for s, W_ in ((U, (((.25, .28), (.6, .5), (1.0, .72), (1.36, 1.02)), ((.35, .50), (.66, .72), (.98, .98), (1.28, 1.10)), ((.42, .14), (.78, .24), (1.05, .30), (1.2, .38)), ((.5, .36), (.8, .60), (1.12, .82), (1.40, .86)))), (L, (((.2, -.08), (.5, -.14), (.76, -.20), (.86, -.34)), ((.14, -.3), (.26, -.6), (.42, -.82), (.52, -.96)), ((.22, -.2), (.42, -.50), (.52, -.72), (.5, -.86))))):
        for P in W_: s.line(smooth(P), .0050, .0012, '#f2fff0', .7, .1, .62); q = P[-1]; s.line(curl(q[0] - .028, q[1] - .020, .036, .6, 1.1), .0030, .0012, '#f2fff0', .7, .1, .62)
        s.dust(70, 8, ('#ffffff', '#f6ffbf'), .75)
    AU, AL = knot(U, lU, .0215), knot(L, lL, .0185)
    rng = np.random.default_rng(6)
    for s, A in ((U, AU), (L, AL)):
        c = s.L.mean(0)
        for L_ in A:
            R = np.hypot(*np.diff(L_, axis=0).T).cumsum()
            for d in np.arange(.22, R[-1] - .16, .125): i = int(np.searchsorted(R, d)); p = L_[i]; v = L_[i + 1] - p; v = v / np.hypot(*v); n = np.array([-v[1], v[0]]); n = n if n @ (p - c) > 0 else -n; a = math.atan2(v[1] + n[1] * .75, v[0] + n[0] * .75); leaf(s, *(p + n * .012), .062 + .035 * rng.random(), a)
        for L_ in A:
            for d in (.36, .62): p = L_[int(len(L_) * d)]; s.shape(*p, .034, petals(5, .45, .6), '#fffbe6', d * 9, .8, .1, 1, None if 0 else np.ones_like(s.a)); s.dot(*p, .010, '#ffc94d', .8)
        s.a = np.maximum(s.a, 0)
    return U, L
