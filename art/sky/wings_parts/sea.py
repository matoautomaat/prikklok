"""NERIS (sea): a fan in three bands, sea blue, lilac, turquoise; every band ends in waves with foam, a pearl in every hollow."""
from .kit import *
from .kit import W, curl
def draw(px):
    u_ = closed([(0, 0, 1), (.10, .40), (.34, .82), (.72, 1.10), (1.10, 1.17), (1.38, 1.03), (1.53, .76), (1.52, .46), (1.35, .20), (1.02, .02), (.52, -.03)]); l_ = closed([(0, .02, 1), (.42, -.05), (.82, -.14), (1.06, -.36), (1.05, -.64), (.86, -.86), (.60, -1.01), (.34, -1.04), (.16, -.68), (.05, -.28)])
    U = Sheet(scallop(u_, .27, .80, 7, .060, .62), px, .10); L = Sheet(scallop(l_, .22, .72, 6, .058, .62), px, .11)
    for i, (s, (a0, a1, m)) in enumerate(((U, (-.02, 1.22, 7)), (L, (-1.36, -.10, 6)))):
        w, a = s.way(); v = np.clip((a - a0) / (a1 - a0), 0, 1); wave = np.abs(np.sin(v * math.pi * m)) ** .62; n = noise(s.X, s.Y, 5, 3 + i)
        s.put(s.inn, ramp(np.clip((w - .62) / .4, 0, 1) + .08 * (n - .5), ('#bffaf0', '#6fe9e0', '#2fc4d4', '#2a9fd0')), .20, .03, .66)
        for far, cols, k in ((.70, ('#e6d4ff', '#c6a8fa', '#a084ee', '#7d6ae0'), .045), (.41, ('#9fdcfb', '#6cbcf6', '#3f8fea', '#2f66d6'), .035)):
            e = far + k * (wave - .5) * 2; m0 = s.inn * sm(.010, -.010, w - e); s.tint(s.inn * sm(.10, 0, w - e) * (w > e) * .5, '#1d4aa0'); s.put(m0, ramp((w - far * .45) / (far * .58), cols), .14, .03, .80); s.put(s.inn * np.exp(-((w - e + .012) / .010) ** 2), W, .9, .15, .85); s.put(s.inn * np.exp(-((w - e + .050) / .012) ** 2), '#dffcff', .6, .1, .40)
        for k in range(m + 1): # the ribs of a shell, up to every hollow
            b = a0 + (a1 - a0) * k / m; h = s.reach(.03, 0, b) * .96; q = np.linspace(.04, 1, 24)[:, None]; P = np.array([.03, 0]) + np.array([math.cos(b), math.sin(b)]) * h * q + np.array([-math.sin(b), math.cos(b)]) * np.sin(q * 9) * .008; s.line(P, .0012, .0060, '#f2ffff', .6, .05, .75)
            if k < m: # two fine lines between, and small rings of water
                for g in (.33, .67): c = b + (a1 - a0) / m * g; h2 = s.reach(.03, 0, c); s.line([(.03 + math.cos(c) * h2 * .25, math.sin(c) * h2 * .25), (.03 + math.cos(c) * h2 * .95, math.sin(c) * h2 * .95)], .0014, .0030, '#dffaff', .5, 0, .5)
                c = b + (a1 - a0) / m * .5; h2 = s.reach(.03, 0, c); z = (.03 + math.cos(c) * h2 * .84, math.sin(c) * h2 * .84); s.line(curl(*z, .042, c, 1.3), .0055, .002, W, .8, .1, .85)
            for far, r in ((.655, .0165), (.37, .0125)): c = s.reach(.03, 0, b) * far; s.pearl(.03 + math.cos(b) * c, math.sin(b) * c, r, '#8f86c8', '#fff6fb')
        s.edge(.024, ('#1c8fc4', '#5fe0e6', W, '#c8fff6'), 1, None, .058, '#6fe6ee', corek=.9); s.dust(240, 5 + i, (W, '#d8fff8', '#e6dcff'), .16, (.0016, .006))
        for k in range(1, m): b = a0 + (a1 - a0) * k / m; c = s.reach(.03, 0, b) - .024; s.pearl(.03 + math.cos(b) * c, math.sin(b) * c, .0225, '#8f86c8', '#fff8fc')
    G = ('#1c55b8', '#4fd0ea', '#f0ffff')
    for s, k, r in ((U, (.355, .80), .024), (U, (.76, 1.085), .028), (U, (1.0, .045), .020), (L, (.86, -.17), .020), (L, (.345, -1.0), .024)): s.stone(*k, r, *G, .6)
    for s, H in ((U, ((1.33, .155, .070),)), (L, ((.90, -.865, .060), (.62, -1.04, .070)))):
        for x, y, l in H: s.pearl(x, y - .030, .011, '#8f86c8', '#fff8fc'); s.drop(x, y - .036, l, l * .36, '#3aa8dc', '#f0ffff', 1, '#e8ffff', .012)
    return U, L
