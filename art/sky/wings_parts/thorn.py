"""ELOWEN (thorn): a rose that opens at night. Round petals from night violet to rose, one long edge that ends in a curl, a tail that curls too; the rose is the wing itself:
its petals follow the outline and turn like a rose does, the veins turn with them. Thorns only as fine points on the outer edge."""
from .kit import *
from .kit import W, curl
def rose(s, x, y, turn, rings, line, twist=.9): # rings from outside to inside: [how far out, petals, [middle .. tip], solid]; each ring turns further, and one side of every petal lies over the next
    A = np.linspace(-np.pi, np.pi, 361)[:-1]; R = np.array([s.reach(x, y, a) for a in A]); w = np.exp(-(np.arange(-40, 41) / 15) ** 2); R = np.minimum(np.convolve(np.concatenate([R[-40:], R, R[:40]]), w / w.sum(), 'valid'), R * 1.12) # the outline as the rose sees it, without its corners
    a = np.arctan2(s.Y - y, s.X - x); h = np.hypot(s.X - x, s.Y - y) / np.interp(a, A, R, period=2 * np.pi)
    for i, (far, n, cols, solid) in enumerate(rings):
        q = np.modf((a - turn - i * 1.9 + twist * h) / (2 * math.pi) * n + 50)[0]; e = far * (.74 + .26 * np.sin(math.pi * q ** .80) ** .62)
        s.put(s.inn * sm(.02, -.02, h - e), ramp(h / np.maximum(e, 1e-6), cols), .16 + .12 * (i > 1), .05, solid); s.put(s.inn * sm(.22, 0, q) * sm(e, e * .90, h) * sm(far * .3, far * .6, h), cols[0], .05, 0, .55) # the shadow where one lies under the other
        s.put(s.inn * np.exp(-((h - e) / .008) ** 2), line, .85, .15, .9 if i else .7)
def draw(px):
    U = Sheet([(0, 0, 1), (.09, .30), (.30, .68), (.60, .98), (.94, 1.18), (1.26, 1.26), (1.50, 1.20), (1.585, 1.045), (1.50, .945), (1.395, .985), (1.41, 1.065, 1), (1.352, 1.015), (1.36, .925), (1.435, .865, 1), (1.525, .74), (1.50, .57), (1.355, .485, 1), (1.40, .36), (1.29, .215), (1.08, .155), (.70, .105), (.32, .035)], px, .13)
    L = Sheet([(0, .02, 1), (.28, .035), (.62, .025), (.93, -.07), (1.09, -.25), (1.05, -.43), (.92, -.51, 1), (.945, -.64), (.84, -.77), (.68, -.775), (.585, -.83), (.60, -.97), (.72, -1.02), (.80, -.95), (.765, -.875, 1), (.875, -.93), (.86, -1.08), (.70, -1.155), (.51, -1.09), (.42, -.90), (.31, -.64), (.16, -.37), (.05, -.14)], px, .13)
    for i, (s, (x, y), turn) in enumerate(((U, (.86, .66), .5), (L, (.62, -.34), -.6))):
        t = s.r / s.far; u = 1 - np.clip(s.D / (.40 if i == 0 else .32), 0, 1); n = noise(s.X, s.Y, 3.4, 5 + i)
        s.put(s.inn, ramp(t * .50 + u * .50 + .10 * (n - .5), ('#140d52', '#221a86', '#3f28b4', '#6a34cc', '#b04cd0', '#ff86bc')), .16, .03, .78)
        s.put(s.inn * sm(.50, .80, noise(s.X * 1.2 - s.Y * .7, s.Y + s.X * .5, 3.2, 9 + i, 4)) * sm(.02, .2, s.D), '#5f7bff', .35, .06, .34) # a drift of night sky
        rose(s, x, y, turn, ((.93, 5, ('#170f5c', '#24188c', '#4a2cc0', '#8f5cf0'), .70), (.68, 5, ('#24147a', '#45209e', '#7e34c8', '#d07af0'), .80), (.48, 5, ('#3a1482', '#8a2aa8', '#ec5cb4'), .85), (.31, 4, ('#7a1a7c', '#e04a98', '#ffa6c2'), .85), (.17, 3, ('#ffd6a8', '#ff9fae', '#ffe0d4'), .9)), '#ffc2e4')
        for k in range(5): # veins from the rose to the edge, between its petals, each with a curl at its side
            a = turn + k * 2 * math.pi / 5; l = s.reach(x, y, a); q = np.linspace(.50, .965, 20)[:, None]; m = np.array([-math.sin(a), math.cos(a)]); P = np.array([x, y]) + np.array([math.cos(a), math.sin(a)]) * l * q + m * np.sin((q - .5) / .465 * math.pi) * min(.05, l * .10); s.line(P, .0070, .0022, '#ffc6e2', .7, .05, .9)
            if l > .34: v = P[8]; g = 1 if k % 2 else -1; r = min(.05, l * .085); c = v + m * g * r * 1.1; s.line(curl(c[0], c[1], r, a - g * math.pi / 2, g * 1.25), .0050, .0018, '#ffd9ec', .7, .05, .9)
        s.veins((.13, .22) if i == 0 else (.12, .86, .92), '#e7a8ff', .0062, .12, 2, .6, .7, .95, len_=.13, seed=12 + i)
        s.dot(x, y, .022, '#fff3d0', 1, .5, 1, .012)
    rng = np.random.default_rng(3)
    for s, n in ((U, 20), (L, 12)): # stars, few, only where the wing is dark
        j = 0
        while j < n:
            k = rng.random(2); x, y = s.x0 + k[0] * s.size, s.y0 + k[1] * s.size; d = s.D[int((s.y0 + s.size - y) / s.q), int((x - s.x0) / s.q)]
            if d < .05 or np.hypot(x, y) > .72 * s.far: continue
            r = .008 + .014 * rng.random() ** 2; s.dot(x, y, r * .5, '#dfe4ff', .5, 0, .35, r * .9); s.shape(x, y, r, star(4, .16), '#f3f0ff', .3 * rng.random(), 1, .7); j += 1
        s.edge(.027, ('#7a3cf0', '#c070ff', '#ffe2ee', '#ff86bc'), .85, None, .058, '#a868ff', 1 + .16 * np.sin(s.S * s.len * 11), corek=.9)
        s.dust(230, 6, (W, '#ffe2c0', '#ffc8ea', '#d8ccff'), .16, (.0016, .006))
        for k in np.arange(.02, .98, .030): # the thorns: fine points, on the convex outer side only
            p, m = s.at(k); f = np.arctan2(p[1], p[0]); far = np.hypot(*p) / s.far
            if far < .60 or (s is U and p[1] > .93) or (s is L and p[1] < -.70) or (s is U and p[1] < .2) or (s is L and p[1] > -.03): continue
            q, _ = s.at(k + .010); e = p - m * .034 + (q - p) * .55; s.line([p + m * .008, e], .0070, .0006, '#ffd0de', .9, .1, 1, False)
    G = ('#5a139e', '#ff4fa6', '#ffe0ee')
    for s, k, r, a in ((U, (.92, 1.150), .024, .5), (U, (1.445, .862), .025, 1.6), (U, (1.345, .490), .025, 1.2), (L, (.912, -.512), .025, .6), (L, (.60, -.815), .022, 1.4)): s.stone(*k, r, *G, a)
    for s, H in ((U, ((1.41, 1.05, .070), (1.24, .195, .062))), (L, ((.765, -.885, .062), (.70, -1.15, .070), (.90, -.72, .055)))):
        for x, y, l in H: s.drop(x, y, l, l * .34, '#d63fa8', '#ffe9f4', 1, '#ffd9ea', .024)
    return U, L
