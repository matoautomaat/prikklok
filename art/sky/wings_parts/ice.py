"""EIRA (ice): one long sweep to a frosted tip, a hem like soft snow; the wing itself is a snow flower: its arms are the veins, they run to the edge."""
from .kit import *
from .kit import W
def flake(s, x, y, turn, col, w, seed): # six arms from the heart to the edge, each with its own side arms, all of them veins
    rng = np.random.default_rng(seed); ends = []
    for i in range(6):
        a = turn + i * math.pi / 3; l = s.reach(x, y, a) * .97; e = np.array([x + math.cos(a) * l, y + math.sin(a) * l]); n = np.array([-math.sin(a), math.cos(a)]); t = np.linspace(0, 1, 24)[:, None]; P = np.array([x, y]) * (1 - t) + e * t + n * np.sin(t * math.pi) * l * .035 * (1 if i % 2 else -1); s.line(P, w, w * .30, col, .75, .05, .9); ends.append((a, l))
        for k in (.24, .40, .56, .71, .84):
            q = P[int(23 * k)]
            for d in (-1, 1):
                b = a + d * 1.02; m = min(l * .34 * math.sin(math.pi * (.16 + k * .80)), s.reach(*q, b) * .92); z = q + np.array([math.cos(b), math.sin(b)]) * m; s.line([q, z], w * .55, w * .15, col, .6, .05, .72)
                if m > .11: v = q + (z - q) * .55; s.line([v, v + np.array([math.cos(a), math.sin(a)]) * m * .30], w * .34, w * .1, col, .5, 0, .6)
    return ends
def draw(px):
    up = closed([(0, 0, 1), (.09, .27), (.30, .60), (.62, .90), (1.02, 1.10), (1.52, 1.24, 1), (1.455, 1.05), (1.475, .90), (1.53, .745, 1), (1.455, .60), (1.36, .42), (1.18, .25), (.92, .145), (.60, .085), (.28, .03)])
    low = closed([(0, .02, 1), (.26, .035), (.56, .02), (.86, -.075), (1.05, -.27), (1.05, -.50), (.92, -.70), (.76, -.84), (.63, -1.06, 1), (.50, -.86), (.33, -.62), (.17, -.36), (.06, -.13)])
    U = Sheet(scallop(up, .545, .86, 9, .030), px, .11); L = Sheet(scallop(low, .13, .555, 8, .028), px, .12)
    for i, (s, (x, y), turn) in enumerate(((U, (.78, .62), .56), (L, (.60, -.38), -.42))):
        t = s.r / s.far; h, a = s.heart(x, y); n = noise(s.X, s.Y, 4, 3 + i); u = 1 - np.clip(s.D / (.42 if i == 0 else .34), 0, 1) # u: 1 at the edge
        s.put(s.inn, ramp(t * .55 + u * .42 + .08 * (n - .5), ('#ffffff', '#d3f3ff', '#8fdcfb', '#58b4f4', '#5f86ec', '#9a8cf2')), .30, .03, .62)
        c = np.abs(np.cos(3 * (a - turn))); big = .34 + .36 * c ** .75; mid = .20 + .24 * c ** .8 # six petals between the middle and the edge: deeper blue, then clear again
        s.put(s.inn * sm(.035, -.035, h - big), ramp(h / big, ('#e4f9ff', '#86cbff', '#4377da', '#5a63cf')), .32, .04, .52); s.put(s.inn * np.exp(-((h - big) / .012) ** 2), '#dff6ff', .8, .1, .75)
        s.put(s.inn * sm(.03, -.03, h - mid), ramp(h / mid, ('#ffffff', '#c9f1ff', '#74bdf9')), .45, .05, .60); s.put(s.inn * np.exp(-((h - mid) / .009) ** 2), W, .8, .1, .5)
        s.put(s.inn * sm(.17, .0, s.D), '#a9a2ff', .3, 0, .30)
        s.veins((.16, .24, .33) if i == 0 else (.10, .80, .88), '#eefbff', .0052, .10, 2, .6, .55, .95, len_=.12, seed=4 + i); flake(s, x, y, turn, '#f4fdff', .0085 if i == 0 else .0072, 3); s.dot(x, y, .030, W, 1, .5, 1, .012)
        for k in np.arange(.02, .985, .026 / s.len * 1.9): # frost: fine needles grow in from the rim, in tufts
            p, m = s.at(k); b = math.atan2(m[1], m[0]); z = .035 + .075 * (np.modf(k * 977.3)[0]) ** 2 * (1 + .8 * math.sin(k * s.len * 9))
            for d in (-.45, 0, .45): e = z * (1 if d == 0 else .6); s.line([p + m * .018, p + m * .018 + np.array([math.cos(b + d), math.sin(b + d)]) * e], .0036, .0006, '#f6feff', .8, .15, .75)
        s.edge(.027, ('#2f86ea', '#7cc8ff', '#ffffff', '#c4ecff'), 1, None, .060, '#6cc3ff', 1 + .22 * np.sin(s.S * s.len * 21) * (s.S > .05), corek=.9)
        s.dust(260, 5 + i, (W, '#dff4ff', '#cfd2ff'), .16, (.0016, .0062))
    for s, x, y, r in ((U, 1.24, .80, .040), (U, 1.05, .40, .032), (U, 1.13, .98, .030), (U, .42, .50, .024), (L, .86, -.30, .030), (L, .64, -.74, .030)): s.shape(x, y, r, star(6, .22), W, .3, 1, .9) # snow that lies in it
    G = ('#1c57c8', '#58b8ff', '#e9fbff')
    for s, k, r in ((U, (1.505, 1.225), .030), (U, (1.505, .745), .024), (U, (.62, .885), .021), (L, (.63, -1.035), .029), (L, (1.052, -.385), .022)): s.stone(*k, r, *G, .6 if s is U else -1.57)
    for s, H in ((U, ((1.30, .345, .080), (1.10, .200, .060))), (L, ((1.035, -.565, .060), (.86, -.785, .070), (.63, -1.07, .085)))):
        for x, y, l in H: s.drop(x, y, l, l * .34, '#4aa8ee', '#f2fcff', 1, '#e8f8ff', .024)
    return U, L
