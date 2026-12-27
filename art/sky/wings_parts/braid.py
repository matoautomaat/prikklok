"""THE PRINCESS OF THE TOWER (braid): broad and round, honey and rose; the rim is her braid, a flower opens in every wing, the lower one ends in a ribbon."""
from .kit import *
from .kit import W, curl
def draw(px):
    U = Sheet([(0, 0, 1), (.13, .31), (.31, .69), (.54, 1.05), (.95, 1.19), (1.32, 1.10), (1.52, .82), (1.50, .50), (1.28, .26), (.92, .12), (.48, .04)], px, .09)
    L = Sheet([(0, .02, 1), (.34, .03), (.74, -.02), (1.02, -.22), (1.05, -.50), (.88, -.71), (.67, -.80), (.60, -.93), (.70, -1.06), (.86, -1.07), (.93, -.98, 1), (.95, -1.12), (.80, -1.22), (.58, -1.17), (.43, -1.00), (.39, -.80), (.29, -.60), (.14, -.34), (.04, -.13)], px, .09)
    for i, (s, (x, y), turn) in enumerate(((U, (.80, .64), .5), (L, (.60, -.36), -.3))):
        t = s.r / s.far; u = 1 - np.clip(s.D / .40, 0, 1); n = noise(s.X, s.Y, 4, 3 + i)
        s.put(s.inn, ramp(t * .55 + u * .42 + .08 * (n - .5), ('#fff6d8', '#ffe39a', '#ffc75e', '#ffa06a', '#f27a9a', '#e0659f')), .26, .03, .76)
        s.flower(x, y, turn, 5, ((.60, ('#fff2c4', '#ffd98a', '#f58fa6', '#e2588f')), (.44, ('#fff6d6', '#ffe0a0', '#ffb27a')), (.29, ('#fff0f2', '#ffb9c6', '#ea6c98')), (.15, (W, '#fff2b8', '#ffcf5e'))), .18, .66, '#fff7dc')
        s.arms(x, y, turn + math.pi / 5, 5, '#fff8e0', .0072 if i == 0 else .006, .12, .93, 1 if i else 2, .05 if i == 0 else .038); s.put(s.inn * sm(.15, 0, s.D), '#ff9db4', .25, 0, .30); s.dust(230, 5 + i, (W, '#fff0b8', '#ffd4e0'), .16, (.0016, .006))
        s.plait(.040, .021, ('#ffd45e', '#ffeaa0', '#ffb04e'), '#fffbe4', '#a8582a', .0155, .20); s.edge(.0125, ('#ff6f9c', '#ffe3b0', '#fffdf0'), 1, None, .058, '#ffb47e', corek=.5)
    for s, x, y, r in ((U, .352, .772, .052), (U, 1.17, 1.155, .060), (U, 1.49, .56, .050), (U, .74, 1.12, .036), (L, .98, -.20, .046), (L, .92, -.66, .040)): s.bloom(x, y, r, '#f6749a', '#ffe9ee', '#ffd44f')
    G = ('#b8442e', '#ff9a4a', '#fff2b0')
    for s, k, r in ((U, (1.50, .84), .026), (U, (1.10, .185), .022), (U, (.52, 1.02), .020), (L, (1.035, -.46), .022), (L, (.60, -.93), .020)): s.stone(*k, r, *G, .6)
    for s, H in ((U, ((1.34, .30, .060), (.90, .115, .048))), (L, ((.80, -1.215, .062),))):
        for x, y, l in H: s.drop(x, y, l, l * .34, '#f0688f', '#fff0d0', 1, '#fff2c8', .022)
    return U, L
