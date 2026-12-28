"""LIN SHUO (soldier): long and narrow, swept back like the banners of her army, crimson to violet; gold clouds, small bells."""
from .kit import *
from .kit import W, curl
def draw(px):
    U = Sheet([(0, 0, 1), (.16, .35), (.41, .74), (.77, 1.07), (1.24, 1.23), (1.68, 1.29, 1), (1.60, 1.10), (1.47, .965, 1), (1.62, .88), (1.70, .69, 1), (1.47, .54), (1.18, .36), (.84, .17), (.44, .03)], px, .10)
    L = Sheet([(0, .02, 1), (.30, -.01), (.62, -.15), (.87, -.41), (1.02, -.72), (1.09, -1.05, 1), (.95, -.95), (.815, -.90, 1), (.80, -1.04), (.71, -1.20, 1), (.55, -.93), (.37, -.62), (.18, -.33), (.05, -.12)], px, .12)
    for i, (s, X0, (x, y), ax) in enumerate(((U, [(.02, .01), (.45, .42), (.95, .77), (1.47, .965)], (.86, .66), .62), (L, [(.03, 0), (.36, -.30), (.62, -.62), (.815, -.90)], (.58, -.50), -1.0))):
        t = s.r / s.far; n = noise(s.X, s.Y, 4, 3 + i); cross = (s.X - x) * -math.sin(ax) + (s.Y - y) * math.cos(ax)
        s.put(s.inn, ramp(t * .95 + .10 * (n - .5) - cross * .35, ('#ffd98a', '#ff7a4e', '#ec2f48', '#c81f5c', '#8f2fa8', '#7a4fe0')), .20, .03, .72)
        for l, b, c, g in ((.50, .158, '#ffe39a', .7), (.485, .150, '#7d2596', .15), (.40, .112, '#d92c50', .25), (.29, .078, '#ff7d44', .35), (.18, .046, '#ffd873', .6)): # one long flame along the banner
            l *= 1 if i == 0 else .82; b *= 1 if i == 0 else .86; k = np.array([math.cos(ax), math.sin(ax)]); m = np.array([-k[1], k[0]]); s.line(smooth([np.array([x, y]) - k * l * .75, np.array([x, y]) + m * l * .06, np.array([x, y]) + k * l]), .002, .001, c, g, .04, .72, None, .006, b)
        s.line(smooth(X0), .010, .0030, '#ffe9a8', .85, .1, .95)
        P = smooth(X0) # clouds roll off the middle line, larger and smaller, up and down
        for k, z in enumerate(np.linspace(.20, .90, 7 if i == 0 else 6)):
            j = int(z * (len(P) - 2)); p = P[j]; v = P[j + 1] - p; v = v / np.hypot(*v); g = 1 if k % 2 else -1; m = np.array([-v[1], v[0]]) * g; d = min(.17, s.reach(*p, math.atan2(m[1], m[0])) * .52); r = d * .42; c = p + m * d + v * .05; C = curl(c[0], c[1], r, math.atan2(-m[1], -m[0]) - g * .5, g * 1.35); s.line(np.vstack([smooth([p - v * .05, p + m * d * .25, C[0]]), C]), .0080, .0026, '#ffe08a', .8, .12, .95)
            q = p + m * d * 1.35 + v * .15; s.line([p + v * .02, p + v * .02 + (q - p) * 1.0], .0040, .0012, '#ffd9a0', .6, 0, .6)
        s.put(s.inn * sm(.10, 0, s.D), '#b04ae0', .25, 0, .26); s.edge(.027, ('#c98a18', '#ffc94a', '#fffbe0', '#ff9a5a'), 1, None, .056, '#ff7a6a', corek=.9); s.dust(230, 5 + i, (W, '#ffe9a8', '#ffc4d8'), .16, (.0016, .006))
        for k in (np.arange(.10, .36, .043) if i == 0 else np.arange(.62, .92, .05)): p, m = s.at(k); s.shape(*(p + m * .055), .015, star(4, .35), '#ffe9a0', .4, .9, .7)
    G = ('#8a1040', '#ff3f62', '#ffe6d0')
    for s, k, r in ((U, (1.655, 1.265), .028), (U, (1.675, .705), .024), (U, (.77, 1.05), .024), (U, (1.455, .965), .022), (L, (1.075, -1.02), .024), (L, (.71, -1.17), .024)): s.stone(*k, r, *G, .7)
    for s, H in ((U, ((1.70, .685, .060), (1.33, .445, .070), (1.01, .255, .062))), (L, ((1.09, -1.05, .062), (.71, -1.205, .066)))):
        for x, y, l in H: s.bell(x, y, l)
    return U, L
