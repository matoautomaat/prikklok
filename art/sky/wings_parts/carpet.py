"""SAMIRA (carpet): her flying carpet as a pair of wings. Saffron that burns to orange, a mosaic of night-blue lozenges that runs out from the back and grows with the wing, a border like the border of a rug,
small lamps that hang under it and tassels at the ends. The outline: the longest wing of all, its tip drawn up and out like a carpet that lifts at the corner."""
from .kit import *
from .kit import W, curl
def mosaic(s, x, y, a0, a1, n, rows, stop): # lozenges between lines that fan out and rings around her back: they get bigger towards the edge, so the pattern grows with the wing
    h, a = np.hypot(s.X - x, s.Y - y) / s.far, np.arctan2(s.Y - y, s.X - x); inside = s.inn * sm(stop - .006, stop + .006, s.D) * sm(.16, .20, h); u = (a - a0) / (a1 - a0) * n; v = np.log(np.maximum(h, 1e-3) / .16) / math.log(1 / .16) * rows
    p, q = u + v, u - v; fp, fq = np.modf(p + 50)[0], np.modf(q + 50)[0]; e = np.minimum(np.minimum(fp, 1 - fp), np.minimum(fq, 1 - fq)) # e: 0 on the threads, .5 in the middle of a tile
    k = (np.floor(p + 50) + 2 * np.floor(q + 50)).astype(int) % 5
    for i, (c0, c1) in enumerate((('#0c1a5e', '#2a49c8'), ('#ff9a1f', '#ffd75e'), ('#101f74', '#3f7be0'), ('#d8401c', '#ff8a3a'), ('#0b154c', '#5a48d0'))): s.put(inside * (k == i), ramp(np.clip(e * 2.2, 0, 1), (c0, c1)), .15 if i % 2 == 0 else .20, .06, .92)
    s.put(inside * sm(.30, .33, e) * (k % 2 == 0), '#ffc64a', .5, .15, .9); s.put(inside * sm(.385, .41, e) * (k % 2 == 0), '#ff6a2a', .4, .2, .95) # a small golden heart in the blue ones
    s.put(inside * sm(.075, .045, e), '#ffe09a', .62, .15, .95)
    return h, a
def tassel(s, x, y, l, col, light): # threads from a golden knot
    s.line([(x, y + .02), (x, y - l * .22)], .0040, .0040, '#ffd98a', .7, .1, 1, False); s.dot(x, y - l * .24, l * .13, '#ffd76a', .8, .5)
    for k in np.linspace(-1, 1, 7): t = np.linspace(0, 1, 8)[:, None]; s.line(np.array([x, y - l * .30]) + np.array([k * l * .17, -l * .70]) * t + np.array([k * l * .05, 0]) * np.sin(t * math.pi), .0050, .0034, light if abs(k) < .4 else col, .45, .05, 1, False)
def draw(px):
    U = Sheet([(0, 0, 1), (.10, .26), (.30, .56), (.60, .80), (.94, .97), (1.26, 1.10), (1.43, 1.225), (1.56, 1.265), (1.615, 1.18), (1.56, 1.105), (1.485, 1.135, 1), (1.55, 1.00), (1.55, .83), (1.465, .70, 1), (1.52, .58), (1.455, .405), (1.31, .315, 1), (1.30, .20), (1.17, .095), (.92, .06), (.60, .05), (.30, .03)], px, .16)
    L = Sheet([(0, .02, 1), (.30, .035), (.66, .02), (.98, -.05), (1.19, -.21), (1.19, -.38), (1.07, -.475, 1), (1.09, -.60), (.99, -.745), (.83, -.785, 1), (.80, -.90), (.67, -1.00), (.51, -.985), (.40, -.86), (.28, -.62), (.15, -.36), (.05, -.14)], px, .16)
    for i, (s, a0, a1, n, rows) in enumerate(((U, -.02, 1.02, 5, 5.6), (L, -1.24, .10, 5, 5.0))):
        s.put(s.inn, ramp(np.clip(s.r / s.far * .9 + .1 * noise(s.X, s.Y, 3, 4 + i), 0, 1), ('#8a1c10', '#e0561a', '#ff9a22', '#ffd152')), .17, .04, .88)
        mosaic(s, .02, 0, a0, a1, n, rows, .150)
        d = s.D; t = s.S * s.len # the border: a blue band with golden steps, between two threads
        s.put(s.inn * sm(.150, .142, d), '#c8301a', .15, .04, .92); s.put(s.inn * sm(.122, .116, d), '#111d6e', .13, .05, .95)
        z = np.abs(np.modf(t / .115 + 50)[0] - .5) * 2; s.put(s.inn * sm(.012, -.004, np.abs(d - .076) - .030 * (1 - z)) * sm(.122, .116, d), '#ffb93a', .42, .12, .95); s.put(s.inn * sm(.006, -.004, np.abs(d - .076) - .013 * (1 - z)), '#e8401c', .3, .1, .95)
        for at in (.150, .120): s.put(s.inn * np.exp(-((d - at) / .0050) ** 2), '#ffe3a0', .75, .15, .95)
    for s in (U, L):
        s.edge(.026, ('#ff7a1c', '#ffc24a', '#fff3cc', '#ffa030'), .88, None, .058, '#ff9a3c', 1 + .13 * np.sin(s.S * s.len * 9), corek=.65); s.dust(200, 6, (W, '#ffe6a8', '#cfe0ff'), .15, (.0016, .006))
    G = ('#0a1a6a', '#3f8cff', '#e4f2ff')
    for s, k, r, a in ((U, (1.475, 1.165), .024, .5), (U, (1.455, .715), .026, .4), (U, (1.295, .335), .024, .9), (L, (1.055, -.485), .025, .7), (L, (.820, -.800), .023, 1.2)): s.stone(*k, r, *G, a)
    for s, H in ((U, ((1.445, .395, .105), (1.215, .115, .090))), (L, ((1.155, -.415, .090), (.955, -.760, .085)))):
        for x, y, l in H: s.lamp(x, y, l, '#ffb03a')
    for s, H in ((U, ((1.585, 1.13, .13),)), (L, ((.735, -.955, .125), (.585, -1.000, .14), (.455, -.930, .115)))):
        for x, y, l in H: tassel(s, x, y, l, '#ff7a20', '#ffd060')
    return U, L
