"""SABLE (apple): apple red around plum and gold. An upper wing with the dimple of an apple, its core in the heart with five seeds; seven small lamps."""
from .kit import *
from .kit import W, curl
def draw(px):
    U = Sheet([(0, 0, 1), (.15, .36), (.37, .80), (.62, 1.12), (.90, 1.13), (1.03, .99, 1), (1.16, 1.12), (1.38, 1.05), (1.53, .78), (1.48, .46), (1.27, .21), (.94, .08), (.48, .03)], px, .15)
    L = Sheet([(0, .02, 1), (.40, .03), (.82, -.06), (1.06, -.32), (1.00, -.64), (.76, -.86), (.52, -.93), (.40, -.99), (.33, -1.10, 1), (.25, -.86), (.12, -.46), (.03, -.16)], px, .16)
    for i, (s, (x, y), turn) in enumerate(((U, (.84, .60), .3), (L, (.60, -.42), -.5))):
        t = s.r / s.far; u = 1 - np.clip(s.D / .36, 0, 1); n = noise(s.X, s.Y, 4, 7 + i)
        s.put(s.inn, ramp(t * .45 + u * .52 + .08 * (n - .5), ('#6a1f63', '#7c2168', '#96246a', '#c02a58', '#e8333f', '#ff5a48')), .20, .03, .68)
        s.flower(x, y, turn, 5, ((.62, ('#ffe9a6', '#ffbe55', '#c8465a', '#7c1f62')), (.42, ('#fffbe0', '#ffe38c', '#ffb23e'))), .30, .76, '#ffe6a0', .42)
        s.arms(x, y, turn + math.pi / 5, 5, '#ffd98c', .0075 if i == 0 else .0062, -.14, .95, 1, .05 if i == 0 else .038)
        for k in range(5): # the seeds: in every room of the core one
            a = turn - math.pi / 5 + k * 2 * math.pi / 5; h = s.reach(x, y, a); c, q = math.cos(a), math.sin(a); l = min(.17, h * .24) * (1 if i == 0 else .85); z = min(.09, h * .13); A, B = (x + c * z, y + q * z), (x + c * (z + l), y + q * (z + l)); s.line([A, B], .002, .004, '#fff0b0', .9, .2, 1, None, 0, l * .27); s.line([A, B], .001, .002, '#4a1038', .1, 0, 1, None, 0, l * .21); s.line([(A[0] + c * l * .35 - q * l * .07, A[1] + q * l * .35 + c * l * .07), (A[0] + c * l * .72 - q * l * .07, A[1] + q * l * .72 + c * l * .07)], .004, .002, '#ff9a8a', .8, .3)
        s.dot(x, y, .026, '#fffbe0', 1, .4, 1, .01); s.veins((.16, .30) if i == 0 else (.88, .80), '#ffc27a', .005, .10, 2, .5, .6, .95, len_=.11, seed=4 + i)
        s.edge(.029, ('#d3122c', '#ff4a4a', '#ffd9b8', '#ff7a5c'), 1, None, .058, '#ff5a4a', 1 + .2 * np.sin(s.S * s.len * 9), corek=.9); s.dust(230, 5 + i, (W, '#ffe7a8', '#ffc0b0'), .16, (.0016, .006))
    U.line(smooth([(1.03, .99), (1.03, 1.10), (1.09, 1.20)]), .011, .006, '#ffcf6a', .7, .1, 1, False); U.line([(1.04, 1.10), (.88, 1.225)], .003, .001, '#6fce5a', .6, .1, 1, False, 0, .030); U.line([(1.04, 1.10), (.90, 1.215)], .002, .001, '#e6ffb0', .8, 0, 1, False)
    G = ('#8c0f2a', '#ff4a55', '#ffe2c8')
    for s, k, r in ((U, (.60, 1.095), .024), (U, (1.515, .78), .028), (U, (1.03, .965), .026), (L, (1.045, -.40), .024), (L, (.335, -1.075), .024)): s.stone(*k, r, *G, .6)
    for s, H in ((U, ((1.44, .385, .085), (1.24, .185, .095), (.98, .085, .080), (.68, .045, .068))), (L, ((1.01, -.62, .080), (.79, -.84, .095), (.55, -.92, .080)))):
        for x, y, l in H: s.lamp(x, y, l, '#ffc04a')
    return U, L
