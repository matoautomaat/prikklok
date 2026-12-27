"""JUNO (frog): the pond she lived in. Four round lily leaves, the roundest wings of all: each has the slit of a real one, a pink hem that curls up, veins that run out from where the stem was,
and a lotus that opens in that same place. Between them the water: rings that repeat the hem, drops that roll on the leaf."""
from .kit import *
from .kit import W, curl
def leaf(s, x, y, slit, cols, n, seed): # the leaf: from its stem to its hem, darker in the folds between the veins
    h, a = s.heart(x, y); f = noise(s.X, s.Y, 3.0, seed); q = (a - slit) / (2 * math.pi) * n; v = np.abs(np.modf(q + 50)[0] - .5) * 2 # 1 on a vein
    s.put(s.inn, ramp(np.clip(h ** 1.15 * .95 + .10 * (f - .5) + .06 * (v - .5), 0, 1), cols), .16, .03, .80)
    s.put(s.inn * sm(.55, .05, v) * sm(.25, .6, h) * sm(1, .8, h), cols[0], .05, 0, .34); s.put(s.inn * sm(.86, 1, v) * sm(.2, .5, h), cols[-1], .22, .05, .20)
    return h, a
def lotus(s, x, y, turn, n, rings, line): # pointed petals, ring in ring; the outer ones are still leaf and only their tips are pink, so the flower grows out of the wing
    A = np.linspace(-np.pi, np.pi, 361)[:-1]; R = np.array([s.reach(x, y, a) for a in A]); w = np.exp(-(np.arange(-40, 41) / 17) ** 2); R = np.minimum(np.convolve(np.concatenate([R[-40:], R, R[:40]]), w / w.sum(), 'valid'), R * 1.06)
    a = np.arctan2(s.Y - y, s.X - x); h = np.hypot(s.X - x, s.Y - y) / np.interp(a, A, R, period=2 * np.pi)
    for i, (far, cols, solid) in enumerate(rings):
        q = np.abs(np.modf((a - turn - i * math.pi / n) / (2 * math.pi) * n + 50)[0] - .5) * 2; e = far * (.52 + .48 * (.86 * (1 - (1 - q) ** 1.75) + .14 * q ** 3)); u = h / np.maximum(e, 1e-6) # q: 1 on the middle of a petal
        s.put(s.inn * sm(.02, -.02, h - e), ramp(np.clip(u ** 1.25, 0, 1), cols), .15 + .04 * i, .05, solid); s.put(s.inn * sm(.30, 0, q) * sm(e, e * .85, h) * sm(far * .3, far * .6, h), cols[0], .04, 0, .55)
        s.put(s.inn * np.exp(-((h - e) / .008) ** 2), line if i > 1 else '#d4ffd0', .7, .12, .85 if i else .5); s.put(s.inn * sm(.92, 1, q) * sm(e, e * .7, h) * sm(far * .25, far * .5, h), cols[-1], .3, .05, .35) # its fold
def draw(px):
    U = Sheet([(0, 0, 1), (.06, .30), (.20, .66), (.46, .99), (.80, 1.20), (1.14, 1.235), (1.41, 1.09), (1.555, .85), (1.545, .655), (1.40, .565, 1), (1.525, .47), (1.47, .27), (1.28, .11), (1.00, .035), (.66, .045), (.30, .03)], px, .13)
    L = Sheet([(0, .02, 1), (.28, .03), (.60, .0), (.90, -.10), (1.10, -.32), (1.13, -.60), (1.02, -.80), (.90, -.815, 1), (.90, -.95), (.76, -1.10), (.56, -1.175), (.385, -1.13), (.335, -1.00), (.42, -.925), (.50, -.985, 1), (.455, -.86), (.36, -.64), (.19, -.38), (.05, -.14)], px, .13)
    for i, (s, (x, y), (ex, ey), n) in enumerate(((U, (.80, .62), (1.40, .565), 13), (L, (.66, -.47), (.90, -.815), 11))):
        slit = math.atan2(ey - y, ex - x); h, a = leaf(s, x, y, slit, ('#052a58', '#085a70', '#0f8a6c', '#34b868', '#a6e070'), n, 4 + i)
        for r, w, k in ((.60, .010, .5), (.745, .007, .7), (.865, .005, .9)): s.put(s.inn * np.exp(-((h - r - .012 * np.sin(a * 5 + r * 20)) / w) ** 2), '#bff7ec', .5, .15, k * .55) # rings on the water
        q = np.linspace(.42, .985, 24)[:, None]; P = np.array([x, y]) + (np.array([ex, ey]) - np.array([x, y])) * q; s.line(P, .004, .017, '#06304f', .05, 0, .75); s.line(P + np.array([math.sin(slit), -math.cos(slit)]) * .016, .002, .005, '#ffc1dc', .7, .05, .8) # the slit
        for k in range(n): # every vein forks before the hem
            b = slit + (k + .5) * 2 * math.pi / n; l = s.reach(x, y, b); t = np.linspace(.34, .93, 22)[:, None]; d = np.array([math.cos(b), math.sin(b)]); m = np.array([-d[1], d[0]]); g = 1 if k % 2 else -1
            C = np.array([x, y]) + d * l * t + m * np.sin((t - .34) / .59 * math.pi) * .022 * g; s.line(C, .0066, .0024, '#d8ffb8', .55, .04, .85)
            for z in (-1, 1): u = np.linspace(0, 1, 10)[:, None]; s.line(C[14] + d * l * .235 * u + m * z * .060 * u ** 1.4, .0034, .0014, '#d8ffb8', .5, .03, .7)
        lotus(s, x, y, slit + math.pi / 8, 8, ((.97, ('#07566a', '#0f8f70', '#54d07a', '#c4f08c'), .55), (.74, ('#0a6070', '#17a078', '#a8dc9a', '#ff9ac8'), .78), (.54, ('#6a1c74', '#e04c9a', '#ff9ecb', '#ffd6e6'), .92), (.38, ('#b82a80', '#ff7cb6', '#ffd0e0'), .93), (.23, ('#ff9a7a', '#ffc0d2', '#fff4ee'), .95)), '#ffe0ee')
        s.put(s.inn * sm(.080, .035, s.D + .014 * np.sin(s.S * s.len * 5 + i)), '#ff6fb0', .2, .05, .88); s.put(s.inn * sm(.14, .07, s.D), '#ffb0a8', .12, 0, .28) # the hem that curls up
        s.dot(x, y, .040, '#ffd65e', .5, .1, 1, .010); [s.dot(x + .023 * math.cos(k), y + .023 * math.sin(k), .0055, '#fff6c8', 1, .4) for k in np.arange(0, 6.2, .9)]
    for s, l in ((U, ((.42, .74, .026), (.60, 1.00, .017), (1.10, .98, .030), (1.30, .82, .016), (1.18, .28, .024), (.52, .26, .018), (.95, 1.10, .013), (1.36, .40, .013))), (L, ((.92, -.30, .024), (.40, -.22, .015), (.98, -.58, .015), (.62, -.86, .022), (.44, -.62, .014)))): # drops that roll on the leaf: dark at the top, light gathers below
        for x, y, r in l: s.dot(x + r * .15, y - r * .3, r * 1.12, '#063a44', 0, 0, .45, r * .4); s.dot(x, y, r, '#3cb6b0', .3, .2, .9); s.dot(x + r * .10, y - r * .28, r * .62, '#d6fff4', .6, .3, .8, r * .3); s.dot(x - r * .34, y + r * .38, r * .24, '#ffffff', 1, 1)
    for s in (U, L):
        s.edge(.026, ('#ff5fa8', '#ff9cc8', '#fff0d8', '#9cf5c4'), .85, None, .056, '#ff8cc4', 1 + .14 * np.sin(s.S * s.len * 9), corek=.62); s.dust(210, 6, (W, '#d8ffe0', '#ffd0e6', '#c8fff4'), .16, (.0016, .006))
    G = ('#0a5a50', '#38e0a8', '#e8fff0')
    for s, k, r, a in ((U, (1.405, .600), .024, .2), (U, (.98, 1.175), .024, 0), (U, (.215, .60), .020, 1.0), (L, (.895, -.845), .023, .8), (L, (1.075, -.40), .022, 1.4)): s.stone(*k, r, *G, a)
    for s, H in ((U, ((1.36, .165, .078), (1.12, .055, .060))), (L, ((.985, -.86, .070), (.60, -1.165, .060)))):
        for x, y, l in H: s.drop(x, y, l, l * .36, '#2fb8b4', '#eafff8', 1, '#d8fff0', .020)
    return U, L
