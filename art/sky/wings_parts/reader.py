"""MAUD (reader): a book that opens. Broad cream leaves that lie over each other like pages, their hems wine red, lines of ink that run out from the back and end in curls,
as if somebody wrote on the wing; gold on the outside like the cut of an old book. The outline: a high round shoulder, soft page corners, one curled tip below."""
from .kit import *
from .kit import W, curl
def pages(s, x, y, a0, a1, n, cols, line): # leaves that fan out from the back, each lying over the next one
    h, a = s.way(x, y); q = (a - a0) / (a1 - a0) * n
    for k in range(n):
        u = q - k; m = s.inn * sm(-.10, .04, u); f = np.clip(u, 0, 1.2)
        s.put(m, ramp(np.clip(h * .72 + f * .30, 0, 1), cols[k % len(cols)]), .13, .03, .86); s.put(m * sm(.20, .0, np.abs(u - .02)) * sm(.1, .35, h), '#5a1230', .02, 0, .42); s.put(m * np.exp(-((u + .03) / .030) ** 2) * sm(.08, .25, h), line, .7, .12, .85)
    return h, a
def draw(px):
    U = Sheet([(0, 0, 1), (.13, .33), (.33, .69), (.55, 1.03), (.82, 1.24), (1.08, 1.245), (1.33, 1.10), (1.40, .925), (1.335, .80, 1), (1.47, .70), (1.485, .52), (1.375, .40, 1), (1.42, .28), (1.33, .135), (1.12, .07), (.72, .05), (.32, .03)], px, .13)
    L = Sheet([(0, .02, 1), (.28, .03), (.64, .01), (.96, -.09), (1.12, -.27), (1.09, -.45), (.965, -.53, 1), (1.02, -.67), (.94, -.83), (.78, -.90), (.67, -.885, 1), (.70, -1.02), (.61, -1.15), (.46, -1.19), (.335, -1.11), (.345, -.99), (.44, -.965), (.475, -1.035, 1), (.40, -.82), (.29, -.56), (.15, -.32), (.05, -.13)], px, .13)
    C = (('#6e1238', '#c07a72', '#f6dfc0', '#fff4dc'), ('#7a1a3e', '#d39a84', '#fbe8cc', '#fff8e8'), ('#5c0e32', '#b0606a', '#efcfae', '#fff0d2'))
    for i, (s, a0, a1, n) in enumerate(((U, .02, 1.50, 5), (L, -1.32, .06, 4))):
        s.put(s.inn, ramp(np.clip(s.r / s.far, 0, 1), ('#6e1238', '#d8a08a', '#fff0d6')), .13, .03, .86); h, a = pages(s, .02, .0, a0, a1, n, C, '#ffd27a')
        s.put(s.inn * sm(.150, .055, s.D + .020 * np.sin(s.S * s.len * 4.5 + i)), '#6c0f36', .12, .05, .92); s.put(s.inn * sm(.080, .035, s.D + .012 * np.sin(s.S * s.len * 4.5 + i)), '#a81a46', .15, .06, .85) # the wine red hem
        s.put(s.inn * np.exp(-((s.D + .020 * np.sin(s.S * s.len * 4.5 + i) - .128) / .006) ** 2), '#ffd27a', .75, .2, .9)
        for k in range(n): # ink: a long stroke on every page, thick in the middle, with curls that turn away from it
            b = a0 + (a1 - a0) * (k + .56) / n; l = s.reach(.02, 0, b); t = np.linspace(.26, .80, 40)[:, None]; d = np.array([math.cos(b), math.sin(b)]); m = np.array([-d[1], d[0]]); P = np.array([.02, 0]) + d * l * t + m * np.sin((t - .26) / .54 * math.pi * 1.0) * .035 * (1 if k % 2 else -1)
            s.line(P, .0080, .0056, '#4a0e36', .10, 0, .94, belly=.007)
            g = 1 if (k + i) % 2 else -1; e = P[-1]; r = .052 + .012 * (k % 2); c = e + m * g * r; s.line(curl(c[0], c[1], r, b - g * math.pi / 2, g * 1.6), .0062, .0040, '#4a0e36', .10, 0, .92)
            for j, (at, rr) in enumerate(((14, .040), (24, .046), (32, .034))): g2 = g * (1 if j % 2 else -1); v = P[at]; c = v + m * g2 * rr; s.line(curl(c[0], c[1], rr, b - g2 * math.pi / 2, g2 * 1.35), .0056, .0030, '#6a1a4a', .10, 0, .92); s.dot(c[0], c[1], .0062, '#ffcf70', .8, .4)
            w0 = b + (a1 - a0) / n * .27; t2 = np.linspace(.40, .80, 150); z = .0125 * np.sin(t2 * l * 150) * (.55 + .45 * np.sin(t2 * l * 41 + k)); d2 = np.array([math.cos(w0), math.sin(w0)]); W2 = np.array([.02, 0]) + d2 * (l * .98 * t2)[:, None] + np.array([-d2[1], d2[0]]) * z[:, None] # a line of writing between them, word for word
            for f, u in ((0, 38), (44, 70), (77, 116), (122, 150)): s.line(W2[f:u], .0032, .0026, '#8a3456', .06, 0, .85)
    for s in (U, L):
        s.edge(.027, ('#e8a23c', '#ffd98a', '#fff6dc', '#d23c60'), .88, None, .056, '#ffc060', 1 + .13 * np.sin(s.S * s.len * 8), corek=.75); s.dust(210, 6, (W, '#ffe6b0', '#ffd0c0'), .15, (.0016, .006))
    G = ('#6a0a2c', '#e8305a', '#ffe0d8')
    for s, k, r, a in ((U, (1.325, .835), .026, .6), (U, (1.36, .425), .024, 1.2), (U, (.735, 1.215), .024, 0), (L, (.945, -.555), .025, .6), (L, (.665, -.915), .022, 1.3)): s.stone(*k, r, *G, a)
    for s, H in ((U, ((1.27, .11, .066),)), (L, ((1.00, -.72, .058), (.46, -1.185, .062)))):
        for x, y, l in H: s.drop(x, y, l, l * .34, '#c8264e', '#ffe9d0', 1, '#ffd27a', .024)
    return U, L
