"""UNA (archer): wind in a willow. One ribbon, thick and thin like a stroke with a brush, runs from her back around the whole wing, crosses itself once and ends in a loop; between it a clear film from mint to soft gold,
through which you see the sky. Five willow leaves a wing grow from one twig, and wind lines run along with it. The outline: slender and swept back, a long leaf above, a long tail that turns up below."""
from .kit import *
from .kit import W, curl
def ribbon(s, P, w, dark, mid, light): # a brush stroke: swelling and thinning, a dark side and a light side
    C = smooth(P, .012); n = len(C); t = np.linspace(0, 1, n); T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1); f = w * (.42 + .58 * np.sin(t * math.pi * 2.5 + .5) ** 2) * sm(0, .03, t) * sm(1.004, .90, t)
    for lo, hi in ((0, n // 2), (n // 2 - 2, n - 1)): # the second half lies over the first one where they cross
        for add, side, thin, col, glow, gem, solid in ((.010, 0, 1, dark, .05, 0, .60), (0, 0, 1, mid, .30, .06, 1), (0, .34, .46, light, .62, .12, .95)):
            for k in range(lo, hi, 4): e = min(n - 1, k + 5); s.line(C[k:e + 1] + N[k:e + 1] * f[k:e + 1, None] * side, f[k] * thin + add, f[e] * thin + add, col, glow, gem, solid)
def leaf(s, x, y, l, w, a, dark, mid, light): # a willow leaf, long and a little bowed, with its middle vein
    d, m = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); t = np.linspace(0, 1, 22)[:, None]; P = np.array([x, y]) + d * l * t + m * np.sin(t * math.pi) * l * .10
    s.line(P, .004, .002, dark, .05, 0, .8, belly=w + .008); s.line(P, .001, .001, mid, .20, .05, .98, belly=w); s.line(P + m * w * .32, .001, .001, light, .30, .08, .80, belly=w * .50); s.line(P, .0036, .0016, '#f2ffd0', .75, .1, .95)
def draw(px):
    U = Sheet([(0, 0, 1), (.10, .22), (.28, .52), (.54, .80), (.86, 1.02), (1.20, 1.16), (1.46, 1.185), (1.60, 1.09), (1.605, .93), (1.50, .80), (1.385, .73, 1), (1.42, .60), (1.36, .44), (1.21, .30), (1.00, .19), (.72, .10), (.34, .03)], px, .13)
    L = Sheet([(0, .02, 1), (.26, .03), (.54, -.01), (.78, -.12), (.91, -.30), (.90, -.47), (.80, -.585, 1), (.845, -.74), (.89, -.92), (.985, -1.035), (1.075, -1.02), (1.105, -.925, 1), (1.19, -1.03), (1.145, -1.18), (.96, -1.275), (.74, -1.21), (.54, -.98), (.33, -.64), (.17, -.34), (.05, -.13)], px, .13)
    for i, s in enumerate((U, L)): # the film: clear in the middle, more colour at the hem, and a pearl shine that runs over it
        t = np.clip(s.r / s.far, 0, 1); n = noise(s.X * 1.1 - s.Y * .6, s.Y + s.X * .4, 2.6, 7 + i); e = sm(.26, .02, s.D)
        s.put(s.inn, ramp(np.clip(t * .82 + .30 * (n - .5) + .10, 0, 1), ('#1fa890', '#5fe0b4', '#b8f5c0', '#fff0a8', '#ffd27a')), .16, .06, .44); s.put(s.inn * e, ramp(t, ('#0f7f78', '#38c49a', '#a8e078', '#ffd878')), .16, .05, .46)
        s.put(s.inn * sm(.54, .72, n), '#c9b8ff', .22, .10, .26)
    way = (((.05, .05), (.30, .44), (.62, .76), (1.00, .99), (1.36, 1.075), (1.50, .985), (1.40, .86), (1.16, .80), (.98, .90), (1.03, 1.055), (1.22, 1.02), (1.33, .82), (1.30, .56), (1.10, .34), (.76, .19), (.36, .09), (.08, .03)),
           ((.05, -.02), (.34, -.045), (.62, -.10), (.80, -.27), (.78, -.46), (.60, -.54), (.43, -.44), (.46, -.29), (.60, -.29), (.715, -.45), (.73, -.70), (.77, -.96), (.89, -1.12), (1.04, -1.13), (1.12, -1.04)))
    for i, (s, P) in enumerate(((U, way[0]), (L, way[1]))):
        for k in range(7): # wind lines: they run along with the wing, thin and light, some with a curl at the end
            q = np.linspace(0, 1, 40); A = np.array(smooth(P[:5] if i == 0 else P[:3] + P[9:13], .01)); A = A[np.linspace(3, len(A) - 1, 40).astype(int)]; B = np.array(smooth(P[::-1][:4] if i == 0 else ((.05, -.10), (.20, -.38), (.38, -.68), (.58, -1.00), (.76, -1.17)), .01)); B = B[np.linspace(3, len(B) - 1, 40).astype(int)]; f = (k + 1) / 8; C = A * (1 - f) + B * f; z = C[4 + k % 3 * 4:33 + (k * 3) % 7]; s.line(z, .0016, .0044, '#f4fff0', .65, .12, .62)
            if k % 2 == 0: v = z[-1]; d = z[-1] - z[-3]; a = math.atan2(d[1], d[0]); g = -1 if k % 4 else 1; r = .038; c = v + np.array([-math.sin(a), math.cos(a)]) * g * r; s.line(curl(c[0], c[1], r, a - g * math.pi / 2, g * 1.2), .0044, .0018, '#f4fff0', .65, .12, .7)
        T = smooth(((.08, .06), (.38, .30), (.72, .48), (1.12, .66)) if i == 0 else ((.06, -.06), (.24, -.34), (.42, -.66), (.62, -.98)), .01); s.line(T, .0100, .0032, '#5a7a34', .12, 0, .95); s.line(T + np.array([-.002, .003]), .0036, .0012, '#e8ffb0', .6, .05, .8)
        for k in range(5): # the five leaves of the twig
            j = int(len(T) * (.26 + .18 * k)); j = min(j, len(T) - 3); d = T[j + 2] - T[j]; a = math.atan2(d[1], d[0]); g = (1 if k % 2 else -1) if k < 4 else 0; big = (.23, .29, .30, .27, .30)[k] * (1 if i == 0 else .80); leaf(s, *T[j], big, big * .125, a + g * .62, '#0a5a4c', ('#1c9a62', '#38b45a', '#74cc4e')[k % 3], '#d4f57a')
        ribbon(s, P, .032 if i == 0 else .028, '#0c5a50', '#1fae78', '#c6f7a0')
    for s in (U, L):
        s.edge(.020, ('#58e0b0', '#c4ffd0', '#ffffff', '#ffe08a'), .86, None, .055, '#8cf0c4', 1 + .20 * np.sin(s.S * s.len * 5), corek=.6); s.dust(220, 6, (W, '#eaffd8', '#fff0b0', '#e0d8ff'), .2, (.0016, .006))
    G = ('#9a6a08', '#ffc83a', '#fffbe0')
    for s, k, r, a in ((U, (1.375, .755), .024, .3), (U, (1.20, 1.120), .022, 0), (U, (1.575, 1.02), .022, 1.2), (L, (.790, -.610), .023, .4), (L, (.885, -.345), .021, 1.4)): s.stone(*k, r, *G, a)
    for s, H in ((U, ((1.395, .50, .060), (1.12, .245, .070))), (L, ((.865, -.545, .058),))):
        for x, y, l in H: s.drop(x, y, l, l * .34, '#3cc890', '#f4ffd8', 1, '#d8ffc0', .024)
    return U, L
