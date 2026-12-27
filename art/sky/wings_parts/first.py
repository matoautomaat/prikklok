"""Eira (frost), Elowen (night garden), Una (an open knot of leaf)."""
import math, numpy as np
from .kit import Sheet, sm, ramp, hexc, mix, noise, star, petals, smooth
W = '#ffffff'
def curl(x, y, r, a0, turns, grow=.12, n=40): # a spiral that ends in (x, y)
    t = np.linspace(0, 1, n); a = a0 + turns * 2 * math.pi * (1 - t); R = r * (grow + (1 - grow) * (1 - t)); return np.stack([x + R * np.cos(a), y + R * np.sin(a)], 1)

# ---------------------------------------------------------------- EIRA: broken like frost, a dark blue snow flower in the heart, drops of ice
def snow(s, x, y, r, col, line, glow=.35):
    for i in range(6):
        a = i * math.pi / 3 + .26; c, q = math.cos(a), math.sin(a); s.line([(x, y), (x + c * r, y + q * r)], r * .075, r * .03, col, glow)
        for k, l in ((.42, .30), (.66, .24), (.86, .13)):
            for d in (-1, 1): b = a + d * .95; s.line([(x + c * r * k, y + q * r * k), (x + c * r * k + math.cos(b) * r * l, y + q * r * k + math.sin(b) * r * l)], r * .05, r * .018, col, glow)
        s.shape(x + c * r * 1.02, y + q * r * 1.02, r * .11, star(4, .3), line, a, .8, .5)
    s.shape(x, y, r * .30, petals(6, .5, .6), col, .26, glow); s.shape(x, y, r * .15, star(6, .4), line, .26, .9, .6)
def ice(px):
    U = Sheet([(0, 0, 1), (.10, .22), (.34, .60), (.70, .93), (1.22, 1.22, 1), (1.10, .98), (.98, .83, 1), (1.24, .86), (1.56, .80, 1), (1.32, .66), (1.10, .56, 1), (1.27, .47), (1.42, .30, 1), (1.18, .28), (.92, .22, 1), (.62, .08), (.28, -.02)], px)
    L = Sheet([(0, .02, 1), (.26, .02), (.62, -.04), (1.03, -.10, 1), (.92, -.22), (.76, -.30, 1), (.90, -.43), (.98, -.66, 1), (.80, -.60), (.62, -.55, 1), (.66, -.76), (.60, -1.06, 1), (.45, -.84), (.35, -.62, 1), (.27, -.66), (.20, -.76, 1), (.12, -.45), (.04, -.16)], px)
    for i, s in enumerate((U, L)):
        t = s.r / s.far; f = np.zeros_like(t); best = np.full(t.shape, 9.); sec = best.copy(); rng = np.random.default_rng(8 + i) # facets, longer away from the back
        for k in range(46):
            a, r = -1.9 + rng.random() * 3.4, .1 + 1.6 * rng.random(); d = np.hypot((s.r - r) * .55, (s.th - a) * s.r); w = d < best; sec = np.where(w, best, np.minimum(sec, d)); best = np.where(w, d, best); f = np.where(w, rng.random(), f)
        g = ramp(t * .92 + .10 * (f - .5) + .05 * noise(s.X, s.Y, 5, 3), ('#f4fcff', '#c3ebff', '#6fc4f6', '#3f97e8', '#6a8df0', '#b9c8ff')); g = g * (.90 + .20 * f)[..., None]
        s.put(s.inn, g, .16, .02, .60); s.put(s.inn * sm(.012, 0, sec - best) * sm(.03, .1, s.D), '#eafaff', .4, 0, .32); s.put(s.inn * sm(.16, .0, s.D), '#dff6ff', .35, 0, .38)
        s.put(s.inn * np.exp(-((s.r - .52 * s.far) / (.16 * s.far)) ** 2) * sm(.02, .16, s.D), '#1c4fb4', .1, 0, .34)
        s.veins((.13, .185, .30, .44, .58, .70, .80) if i == 0 else (.20, .33, .42, .52, .66, .80, .90), '#eefaff', .0075, .10, 4, .7, .8, .97, len_=.15, seed=4 + i)
    snow(U, .60, .47, .235, '#12357f', W); snow(L, .47, -.34, .165, '#12357f', W); snow(U, 1.12, .70, .075, W, W, .8); snow(U, .95, .93, .05, W, W, .8); snow(U, 1.12, .385, .055, W, W, .8); snow(L, .78, -.16, .05, W, W, .8); snow(L, .54, -.72, .06, W, W, .8)
    for s in (U, L):
        wob = .75 + .8 * np.abs(np.modf(s.S * s.len / .085 + .25)[0] * 2 - 1) ** 1.6; s.edge(.030, ('#ffffff', '#dff5ff', '#8fd6ff', '#3f8fe6'), 1, '#123a86', .055, '#9adcff', wob, corek=.75)
        for k in np.arange(.02, .98, .085 / s.len * 1.02): # little crystals grow in from the rim
            p, n = s.at(k); a = math.atan2(n[1], n[0]); l = .035 + .035 * ((k * 977) % 1); s.line([p + n * .012, p + n * (.02 + l)], .0085, .0008, '#f2fcff', .8, .2)
        s.dust(150, 5)
    for (x, y, l) in ((1.24, .86, 0),): pass
    for s, L_ in ((U, ((1.42, .30, .085), (1.18, .275, .055), (.92, .215, .07))), (L, ((1.02, -.115, .06), (.98, -.66, .08), (.80, -.60, .05), (.595, -1.05, .085), (.20, -.75, .055)))):
        for x, y, l in L_: s.drop(x, y + .008, l * .8, l * .27, '#4aa8ee', '#f2fcff', 1, '#e8f8ff', .022)
    return U, L

# ---------------------------------------------------------------- ELOWEN: a garden at night. Long tips that curl like thorns, a rose in the heart, stars, petals that fall
def rose(s, x, y, r, dark, mid, light):
    s.shape(x, y, r, petals(5, .80, .7), dark, .3, .25)
    for k, (q, n, c) in enumerate(((.92, 5, mid), (.70, 5, dark), (.64, 4, light), (.44, 4, dark), (.39, 3, mid), (.20, 3, dark), (.15, 3, light))): s.shape(x, y, r * q, petals(n, .78, .7), c, .3 + k * .75, .42 if c != dark else .1)
def fallen(s, x, y, r, a, c, only=False):
    f = lambda q, t: .5 + .45 * np.cos(t) - .13 * np.abs(np.sin(2 * t)) - q; s.shape(x, y, r, f, c, a, .55, .2, .95, None if only is False else only); s.line([(x, y), (x + math.cos(a) * r * .7, y + math.sin(a) * r * .7)], r * .05, .001, '#ffe3f2', .6, 0, .7, False)
def night(px):
    U = Sheet([(0, 0, 1), (.06, .26), (.26, .62), (.56, .95), (.93, 1.16), (1.27, 1.21), (1.49, 1.10), (1.52, .93), (1.41, .85), (1.33, .91, 1), (1.385, .955), (1.35, 1.03), (1.23, 1.03), (1.13, .93), (1.13, .80), (1.23, .70), (1.45, .64, 1), (1.33, .56), (1.17, .52), (1.10, .43), (1.13, .33), (1.27, .20, 1), (1.05, .20), (.72, .16), (.36, .03)], px, .13)
    L = Sheet([(0, .02, 1), (.28, .03), (.60, .02), (.86, -.08), (.99, -.26), (.96, -.42), (.85, -.45), (.80, -.37, 1), (.865, -.36), (.87, -.28), (.78, -.25), (.69, -.33), (.69, -.47), (.80, -.66, 1), (.66, -.62), (.54, -.63), (.49, -.74), (.53, -.92), (.50, -1.09), (.38, -1.15), (.31, -1.07), (.35, -1.01, 1), (.385, -1.06), (.415, -.99), (.36, -.83), (.25, -.62), (.12, -.34), (.04, -.12)], px, .16)
    for i, s in enumerate((U, L)):
        t = s.r / s.far + .05 * (noise(s.X, s.Y, 4, 5) - .5); s.put(s.inn, ramp(t, ('#2a1458', '#3d1c86', '#6a2bb0', '#b03db4', '#f06bb0', '#ffb3cf')), .16, .02, .70)
        w = noise(s.X * 1.2 - s.Y * .7, s.Y + s.X * .5, 3.2, 9 + i, 4); s.put(s.inn * sm(.50, .78, w) * sm(.02, .2, s.D), '#5a49e0', .3, .05, .42); s.put(s.inn * sm(.13, 0, s.D), '#ff9ccb', .35, 0, .42) # a drift of stars
        s.veins((.10, .20, .30, .46, .62, .74, .84) if i == 0 else (.14, .25, .40, .50, .63, .80, .90), '#e9a4ea', .0070, .20, 3, .6, .72, .96, len_=.17, seed=12 + i)
    E = '#ffc4de'
    for P in (curl(.80, .30, .085, .4, 1.25), curl(.36, .30, .06, 3.2, -1.2), curl(.92, .62, .07, -1.8, 1.2), curl(.70, .86, .075, 2.4, 1.2)): U.line(P, .0060, .0025, E, .8)
    for P in (curl(.55, -.17, .06, .2, 1.2), curl(.24, -.46, .05, 2.6, 1.2), curl(.60, -.50, .045, -1.2, -1.2)): L.line(P, .0055, .0022, E, .8)
    rose(U, .60, .54, .165, '#4a1160', '#e2518f', '#ffa9c8'); rose(L, .40, -.30, .115, '#4a1160', '#e2518f', '#ffa9c8')
    for s, x, y, a, r in ((U, .60, .54, 2.7, .11), (U, .60, .54, -.55, .12), (U, .60, .54, .9, .09), (L, .40, -.30, -2.2, .08), (L, .40, -.30, .6, .08)): # leaves at the rose
        c, q = math.cos(a), math.sin(a); R0 = .165 if s is U else .115; s.line([(x + c * R0 * .86, y + q * R0 * .86), (x + c * (R0 + r), y + q * (R0 + r))], .004, .0005, '#8fe0b8', .4, belly=.019); s.line([(x + c * R0 * .86, y + q * R0 * .86), (x + c * (R0 + r), y + q * (R0 + r))], .002, .0005, '#d9ffe9', .6)
    rng = np.random.default_rng(3)
    for s, n in ((U, 26), (L, 15)):
        j = 0
        while j < n:
            k = rng.random(2); x, y = s.x0 + k[0] * s.size, s.y0 + k[1] * s.size; d = s.D[int((s.y0 + s.size - y) / s.q), int((x - s.x0) / s.q)]
            if d < .045 or (s is U and np.hypot(x - .6, y - .54) < .26) or (s is L and np.hypot(x - .4, y + .3) < .18): continue
            r = .010 + .021 * rng.random() ** 2; s.dot(x, y, r * .5, '#fff3c8', .4, 0, .35, r * .9); s.shape(x, y, r, star(4 if r > .017 else 5, .16), '#fff6d6', .35 * rng.random(), 1, .6); j += 1
        s.edge(.025, ('#ffe9c9', '#ffb6c6', '#f573b2', '#a63fc0'), 1, '#2a0d4c', .055, '#ff8fcf', corek=.8); s.dust(110, 6, ('#ffffff', '#ffe2b8', '#ffc8ea'))
        for k in np.arange(.045, .40 if s is U else .20, .052): # thorns along the front
            p, n = s.at(k); q, _ = s.at(k + .018); e = p - n * .036 + (q - p) * .55; s.line([p + n * .010, e], .0100, .0008, '#ffc0d8', .9, .1, 1, False)
    for x, y, r, a in ((1.30, .135, .042, -1.9), (1.245, .045, .032, -.9)): fallen(U, x, y, r, a, '#ff8fbe')
    U.line([(1.27, .20), (1.275, .15)], .0022, .0018, '#ffd9ea', .5, only=False)
    for x, y, r, a in ((.815, -.725, .038, -1.8), (.76, -.80, .028, -.7), (.62, -1.19, .034, -1.2), (.15, -.76, .028, -2.1)): fallen(L, x, y, r, a, '#ff8fbe')
    return U, L

# ---------------------------------------------------------------- UNA: no sheet but two loops of living wood and leaf that cross like a knot, a breath of clear film, lines of wind
def leaf(s, x, y, l, a, dark='#4fae5a', light='#d6ff9c'):
    P = [(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)]; s.line(P, .002, .0004, dark, .3, 0, 1, False, belly=l * .20); s.line(P, .001, .0004, light, .8, 0, 1, False, belly=l * .035)
def loop(P): return smooth(P)
def knot(s, loops, w):
    """the loops lie over and under each other in turn"""
    A = [smooth(p) for p in loops]; hit = []
    for i in range(len(A)):
        for j in range(i, len(A)):
            a, b = A[i], A[j]
            for m in range(len(a) - 1):
                p, r = a[m], a[m + 1] - a[m]; q = b[:-1]; t_ = b[1:] - b[:-1]; den = r[0] * t_[:, 1] - r[1] * t_[:, 0]; den = np.where(np.abs(den) < 1e-12, 1e-12, den); o = q - p; u = (o[:, 0] * t_[:, 1] - o[:, 1] * t_[:, 0]) / den; v = (o[:, 0] * r[1] - o[:, 1] * r[0]) / den
                for n in np.nonzero((u >= 0) & (u < 1) & (v >= 0) & (v < 1))[0]:
                    if i == j and abs(n - m) < 6 or (i == j and n < m): continue
                    if np.hypot(*a[m]) > .10: hit.append((i, m, j, int(n)))
    def rope(L, k=1): s.line(L, w * 1.55 * k, w * 1.55 * k, '#123f2c', .05, 0, .9, False); s.line(L, w * k, w * k, '#3fa85c', .45, .05, 1, False); s.line(L + [-.0016, .002], w * .56 * k, w * .56 * k, '#9df07c', .8, .1, 1, False, .003); s.line(L + [-.0028, .004], w * .16, w * .16, '#fbffd8', 1, .3, .9, False)
    for L in A: rope(L)
    seq = {}
    for h, (i, m, j, n) in enumerate(hit): seq.setdefault(i, []).append((m, h, 0)); seq.setdefault(j, []).append((n, h, 1))
    top = {}
    for i in seq:
        for c, (m, h, side) in enumerate(sorted(seq[i])): top.setdefault(h, (i, m) if (c + i) % 2 == 0 else None); top[h] = top[h] or (i, m) if (c + i) % 2 == 0 else top[h]
    for h, (i, m, j, n) in enumerate(hit): a, b = top[h] or (j, n); c = A[a][max(0, b - 6):b + 7]; rope(c)
    return A
def leafy(px):
    U = Sheet([(0, 0, 1), (.10, .34), (.40, .80), (.86, 1.15), (1.30, 1.23), (1.52, 1.00), (1.45, .70), (1.30, .50), (1.33, .30), (1.20, .12), (.90, .06), (.45, .08)], px, .12)
    L = Sheet([(0, .02, 1), (.30, .01), (.66, -.01), (.92, -.14), (.95, -.38), (.80, -.55), (.68, -.72), (.62, -.98), (.42, -1.08), (.22, -.90), (.12, -.55), (.04, -.20)], px, .13)
    for i, s in enumerate((U, L)):
        t = s.r / s.far; s.put(s.inn, ramp(t + .1 * (noise(s.X, s.Y, 4, 2) - .5), ('#e9ffd8', '#b9f5c0', '#8fe8d2', '#c9f7ff', '#eaffc4')), .10, .02, .20); s.put(s.inn * sm(.10, 0, s.D), '#d9ffc0', .3, 0, .26)
    lU = [[(0, 0), (.16, .46), (.55, .95), (1.05, 1.21), (1.42, 1.16), (1.50, .88), (1.26, .62), (.92, .46), (.52, .27), (0, 0)], [(0, 0), (.42, .06), (.92, .06), (1.27, .20), (1.30, .44), (1.06, .60), (.86, .80), (.62, .86), (.46, .66), (.30, .34), (0, 0)]]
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
PAIRS = {'ice': ice, 'night': night, 'leaf': leafy}
