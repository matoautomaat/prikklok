"""WOLKENTUIN - who is not quite of this world: the paper lantern, the lady of mist, the cheeky small one, the butler, the one who follows, the dragon
at the tower door; and one piece of the princess's long braid. For ghosts the last number of a point's colour is how thick the mist is there."""
from body import *
from folks import T8, finish
GHOSTS = ('butler', 'lantern', 'lady', 'imp', 'follower')
TAIL = ('hips', 't1', 't2', 't3')
def low(y0=.95, y1=.12, top='chest'): # what hangs: from the body down along the tail
    return chain((top,) + TAIL, (y0 + .16, y0, y0 - (y0 - y1) * .33, y0 - (y0 - y1) * .66, y1))
def faded(p, y0, y1, a=1.): p.L[-1][5][:, 3] = np.clip(a * step(y1, y0, p.L[-1][0][:, 1]), 0, 1); return p # the last thing gets thinner from y0 to y1
def square(name, V, s, cy): # a flat picture from the front; what is behind takes the edge
    x, y, w, h = CELLS_[name]; u = np.clip(V[:, 0] / s + .5, .03, .97); u = np.where(V[:, 2] < -.02, np.where(V[:, 0] > 0, .97, .03), u); v = np.clip(.5 - (V[:, 1] - cy) / s, .03, .97); return np.stack([(x + u * w / 2) / 2048, (y + v * h / 2) / 2048], -1)
import paint; CELLS_ = paint.CELLS

def lantern(lo):
    p = Figure(); c, H, R = 1.30, .25, .27; rows = 5 if lo else 13; T = []
    for i in range(rows): # ribs of bamboo: the paper bulges between them
        t = i / (rows - 1); a = (t - .5) * math.pi * .86; r = R * math.cos(a) ** .55; r = max(r, .11); T.append((c + math.sin(a) / math.sin(.43 * math.pi) * H, r * (1. if i % 2 else .945)))
    R_ = np.stack([ring((0, y, 0), r, r * .96, -r * .96, 8 if lo else 18, 2) for y, r in T]); V, F, u, v = loft(R_); w = lambda V: (lambda k: dict(chest=1 - k, head=k))(step(1.12, 1.42, V[:, 1])); p.add(V, F, square('f_lantern', V, .46, 1.30), w, 2, 'cloth', flag=1., mist=.86)
    for y0, y1, r in ((c + H - .006, c + H + .042, .135), (c - H - .042, c - H + .006, .130)): V, F, u, v = loft(np.stack([ring((0, y, 0), q, q, -q, 7 if lo else 12, 2) for y, q in (((y0, r), (y1, r)) if lo else ((y0, r), (y0 + .012, r + .012), (y1 - .012, r + .012), (y1, r)))]), (True, True)); p.add(V, F, np.tile(flat('red'), (len(V), 1)) if y0 > c else np.tile(flat('red'), (len(V), 1)), w, 6, 'shine', mist=.96)
    0 if lo else lump(p, lambda P: (rod(P, curve([(-.06, 1.585, 0), (-.05, 1.66, 0), (0, 1.69, 0), (.05, 1.66, 0), (.06, 1.585, 0)], 7), .012)), (-.10, 1.57, -.04), (.10, 1.72, .04), T8(lo, 60, 18), only('head'), 6, 'shine', 40, flat('gold'), mist=.98)
    # tufts of paper flame on top, like hair in the wind
    for x, z, h, q in ((0, .03, .20, .0), (.05, -.03, .16, .35), (-.055, -.02, .14, -.4)): pth = curve([(x, 1.58, z), (x + q * .1, 1.58 + h * .55, z - .02), (x + q * .32 + .03, 1.58 + h, z - .07)], 4 if lo else 6); V, F, u, v = loft(tube(pth, np.interp(np.linspace(0, 1, len(pth)), [0, .35, 1], [.022, .034, .003]), 5), (False, True)); p.add(V, F, WHITE(len(V)), lambda V: (lambda k: {'head': 1 - k, 'h1': k})(step(1.58, 1.75, V[:, 1])), 3, mist=.8, flag=.5)
    n = 4 if lo else 8 # ragged ribbons of paper below, that get thin
    for i in range(n):
        a = i / n * TAU + .3; r = .11; L = .62 + .20 * math.sin(i * 2.4); x, z = math.sin(a), math.cos(a); ribbon(p, [(x * r, 1.05, z * r), (x * r * 1.5, .85, z * r * 1.5), (x * r * 1.2, .66, z * r * 1.2), (x * r * .8, 1.05 - L - .15, z * r * .7 - .04)], [.075, .100, .080, .012], 4 if i % 3 else 3, low(1.0, .25), lo, 6, (x, 0, z), 'mist', True); [q[5].__setitem__((slice(None), 3), .85 * step(.22, .95, q[0][:, 1])) for q in p.L[-2:]]
    arm(p, [(.13, .010, 0), (.22, .017, 0), (.30, .021, 0), (.41, .026, 0)], None, 2, lo, 6, mist=.75, cap=False); hands(p, lo, 2, 70, 1.12, 'cloth', mist=.9)
    for s in (1, -1): # tassels
        p.add(*(lambda V, F, u, v: (V, F, np.tile(flat('red'), (len(V), 1))))(*loft(np.stack([ring((s * .20, y, .06), r, r, -r, 5, 2) for y, r in ((1.02, .004), (.985, .016), (.965, .012), (.86, .020))]), (True, True))), low(1.0, .25), 6, mist=.92)
    return finish(p, dict(leg=.75, hand=1.1, ua=(1.0,) * 3))
def gown(p, T, pic, tone, lo, seg, flute, y0, y1, a=1., W=None, flag=0.): trunk(p, T, pic, tone, lo, seg, W, 'cloth', flute=flute, mist=1., flag=flag); return faded(p, y0, y1, a)
def lady(lo):
    p = Figure(); head(p, 'f', 'f_lady', lo, 260, ears=False, mist=.92)
    L = [([(.004, 1.560, .045), (.070, 1.505, .092), (.112, 1.40, .076), (.122, 1.25, .050), (.128, 1.05, .055), (.118, .88, .07)], [.02, .030, .030, .030, .026, .006], .016, True), ([(.03, 1.54, -.05), (.10, 1.40, -.075), (.11, 1.18, -.095), (.12, .95, -.10), (.09, .72, -.10)], [.05, .056, .056, .046, .008], .035, True), ([(0, 1.52, -.09), (0, 1.30, -.130), (0, 1.05, -.14), (0, .78, -.13), (.01, .60, -.12)], [.05, .060, .064, .050, .008], .035)]
    hair(p, 'f', L, lo, 460, n=88, lob=(-.22, .55, -.27), hib=(.22, 1.66, .20), low=1.24, w=chain(('head', 'h1', 'h2', 'h3', 'h4'), (1.42, 1.30, 1.10, .92, .72)), mist=.9); p.L[-1][5][:, 3] = .92 * step(.55, 1.0, p.L[-1][0][:, 1])
    if not lo: # a comb with three small lights
        for i, x in enumerate((-.045, .0, .045)): lump(p, lambda P, x=x, i=i: both(ball(P, (x, 1.60 + (.022 if i == 1 else 0), .052), (.016, .024, .016)), rod(P, [(x, 1.55, .055), (x, 1.60, .052)], .005)), (x - .03, 1.54, .02), (x + .03, 1.66, .09), 36, only('head'), 3, 'cloth', 22, flat('white'), flag=.5, mist=1.)
    gown(p, [(-.06, .30, .24, -.36), (.10, .33, .27, -.38), (.32, .29, .24, -.32), (.56, .215, .18, -.225), (.78, .150, .125, -.140), (.92, .108, .090, -.092), (1.02, .106, .094, -.084), (1.08, .116, .104, -.088), (1.13, .120, .092, -.088), (1.165, .086, .066, -.074), (1.205, .054, .050, -.060)], 'mist', 2, lo, 26, (9, .10, .80), .75, .0, .95, chain(('chest', 'spine', 'hips', 't1', 't2', 't3'), (1.12, 1.0, .88, .66, .36, .10)))
    gown(p, [(.10, .20, .16, -.24), (.40, .17, .13, -.18), (.80, .11, .09, -.10)], None, 4, lo, 10, None, .7, .2, .55, low(.9, .1, 'spine'), .5) # light inside her
    V, F, u, v = loft(around([(1.105, .150, .118, -.108), (1.150, .110, .086, -.092), (1.205, .062, .056, -.066)], 8 if lo else 18)); p.add(V, F, WHITE(len(V)), w_body, 3, mist=.9)
    arm(p, [(-.026, .034, 0), (.0, .050, 0), (.08, .054, .006), (.20, .056, .05), (.32, .068, .22), (.41, .082, .44)], 'mist', 2, lo, 12, .42, mist=1.)
    for q in p.L[-4:]: q[5][:, 3] = .92 * step(.42, .85, q[0][:, 1])
    hands(p, lo, 0, 100, 1.0, mist=.92, long=1.18)
    return finish(p, dict(leg=1.42, t1=(1, 1.4, 1), spine=(.98, 1.22, .98), hips=(1, 1.15, 1), chest=(1.0, 1.16, .98), head=(.95, .97, .95), ua=(1.18,) * 3, fa=(1.24,) * 3, h1=(1, 1.35, 1)))
def imp(lo):
    p = Figure(); c = 1.24
    def f(P): d = ball(P, (0, c, 0), (.235, .225, .205)); d = mix(d, ball(P, (0, c - .20, -.02), (.130, .130, .115)), .10); s = sidey(P); d = mix(d, rod(P, curve([(0, c + .16, .0), (-.02, c + .30, -.02), (.03, c + .40, -.05), (.10, c + .42, -.05)], 8), [.07, .045, .026, .008]), .06); d = mix(d, rod(s, curve([(.12, c + .15, -.02), (.21, c + .25, -.03), (.29, c + .25, -.05)], 6), [.06, .034, .007]), .04); return mix(d, rod(P, curve([(0, c - .26, -.02), (0, c - .46, .0), (.03, c - .66, -.05), (.12, c - .80, -.02), (.20, c - .80, .04)], 9), [.105, .080, .052, .026, .006]), .06)
    V, F, N = sculpt(f, (-.33, .38, -.25), (.33, 1.72, .25), T8(lo, 620, 170), 64); w = lambda V: (lambda k, t: {'head': (1 - t) * k + 0 * t, 'h1': t, 'chest': (1 - k) * (V[:, 1] > .98) * 1., **{n: q * (V[:, 1] <= .98) for n, q in chain(('chest', 't1', 't2', 't3'), (.98, .82, .62, .46))(V).items() if n != 'chest'}, 'spine': chain(('chest', 't1'), (.98, .82))(V)['chest'] * (V[:, 1] <= .98)})(step(1.0, 1.12, V[:, 1]), step(c + .22, c + .36, V[:, 1])); p.add(V, F, square('f_imp', V, .46, c - .01), w, 2, 'cloth', N, flag=1.); faded(p, .95, .46, .88)
    arm(p, [(.05, .034, 0), (.15, .032, 0), (.26, .030, 0), (.42, .032, 0)], None, 2, lo, 7, mist=.8, cap=False); hands(p, lo, 2, 80, 1.10, 'cloth', mist=.88)
    lump(p, lambda P: ball(P, (0, c - .05, -.03), (.10, .12, .08)), (-.14, c - .2, -.14), (.14, c + .1, .08), T8(lo, 40, 14), only('chest'), 4, 'cloth', 20, flat('white'), flag=.5, mist=.8) # its small heart glows through
    return finish(p, dict(leg=.55, chest=(.9, .75, .9), ua=(.72,) * 3, fa=(.72,) * 3, hand=.95, head=(1.0,) * 3))
def butler(lo):
    p = Figure(); head(p, 'm', 'f_butler', lo, 290, mist=.95)
    hair(p, 'm', [([(-.03, 1.57, .05), (.04, 1.575, .07), (.095, 1.50, .05)], [.022, .026, .010], .014), ([(-.03, 1.57, .05), (-.075, 1.54, .05), (-.10, 1.48, .03)], [.020, .022, .010], .012), ([(.085, 1.44, .045), (.108, 1.36, .050)], [.016, .006], .008, True)], lo, 260, up=.011, open_=((0, 1.305, .130), (.094, .150, .112)), low=1.275, mist=.95)
    lump(p, lambda P: rod(sidey(P), curve([(.003, 1.288, .112), (.028, 1.285, .106), (.052, 1.293, .092), (.066, 1.312, .080)], 6), [.0065, .0075, .005, .0015]), (-.09, 1.26, .05), (.09, 1.33, .13), T8(lo, 60, 16), only('head'), 1, 'shine', 60, lambda V: UV('hair', .5, .5), mist=.98)
    trunk(p, [(.84, .118, .100, -.100), (.93, .108, .096, -.090), (1.02, .118, .108, -.094), (1.09, .128, .108, -.094), (1.135, .124, .086, -.088), (1.165, .092, .066, -.074), (1.195, .060, .054, -.062)], 'coat', 2, lo, 18, mist=.95); trunk(p, [(1.165, .066, .060, -.068), (1.225, .054, .052, -.060)], None, 6, lo, 12, mist=.97)
    lump(p, lambda P: (lambda s: mix(ball(s, (.030, 1.185, .070), (.028, .017, .010)), ball(s, (0, 1.185, .074), (.011, .011, .011)), .004))(sidey(P)), (-.07, 1.16, .05), (.07, 1.21, .10), T8(lo, 70, 20), only('chest'), 4, 'cloth', 50, mist=1.)
    if not lo: lump(p, lambda P: both(*[ball(P, (0, y, .106 - abs(y - .99) * .06), .0075) for y in (.93, .99, 1.05)]), (-.02, .91, .08), (.02, 1.07, .13), 40, w_body, 6, 'shine', 60, flat('gold'), mist=1.)
    gown(p, [(-.02, .10, .08, -.20), (.20, .15, .12, -.20), (.45, .155, .13, -.165), (.68, .140, .120, -.130), (.86, .112, .098, -.098)], 'mist', 5, lo, 18, (6, .07, .8), .72, .02, .80, low(.86, .05, 'spine'))
    for s in (1, -1): ribbon(p, [(s * .055, .92, -.100), (s * .075, .72, -.155), (s * .085, .52, -.185), (s * .070, .34, -.19)], [.085, .110, .105, .016], 2, w_skirt(.92, .10), lo, 5, (0, 0, 1)); [q[5].__setitem__((slice(None), 3), .95 * step(.28, .5, q[0][:, 1])) for q in p.L[-2:]] # the tails of his coat
    arm(p, [(-.01, .052, 0), (.07, .054, .004), (.18, .047, .006), (.28, .044, .004), (.385, .042, .002), (.40, .040, 0)], 'tee', 2, lo, 9, mist=.95); arm(p, [(.392, .034, 0), (.425, .031, 0)], None, 6, lo, 8, mist=.97, cap=False); hands(p, lo, 6, 110, 1.04, 'cloth', mist=.97)
    # the tray on his left hand, with a pot of tea and a cup
    c = FIST + PALM * .025; X, Y = PALM, D; q = lambda P: np.stack([(P - c) @ X, (P - c) @ Y, P[:, 2] - c[2]], 1); ribbon(p, [c - Y * .18, c, c + Y * .18], [.20, .36, .20], 6, only('prl'), lo, 3, X, 'steel', mist=1.) if lo else lump(p, lambda P: (lambda s: ball(s, (.0, 0, 0), (.018, .19, .19)) if lo else mix(ball(s, (.0, 0, 0), (.010, .19, .19)), np.maximum(np.abs(np.linalg.norm(s[:, 1:], axis=1) - .185) - .008, np.abs(s[:, 0] - .008) - .012), .006))(q(P)), c - A(.24, .24, .24), c + A(.24, .24, .24), T8(lo, 110, 24), only('prl'), 6, 'shine', T8(lo, 60, 24), flat('silver'), mist=1.)
    lump(p, lambda P: (lambda s: both(mix(mix(ball(s, (.075, 0, -.04), (.060, .068, .068)), rod(s, [(.06, 0, .02), (.10, 0, .085)], [.020, .010]), .02), ball(s, (.142, 0, -.04), .014), .008), np.abs(rod(s, [(.03, 0, -.10), (.09, 0, -.145), (.12, 0, -.09)], .012)), np.maximum(ball(s, (.040, .085, .09), (.040, .034, .034)), s[:, 0] - .05)))(q(P)), c - A(.24, .24, .2), c + A(.24, .24, .2), T8(lo, 130, 30), only('prl'), 6, 'shine', T8(lo, 70, 30), flat('white'), mist=1.)
    return finish(p, dict(leg=1.12, spine=(1.0, 1.14, .98), chest=(1.05, 1.10, 1.0), hips=(1, 1.05, 1), ua=(1.10,) * 3, fa=(1.12,) * 3, head=(.98, 1.0, .98)))
def follower(lo):
    p = Figure()
    lump(p, lambda P: mix(ball(P, (0, 1.415, .012), (.088, .125, .098)), ball(P, (0, 1.32, .03), (.060, .085, .060)), .04), (-.12, 1.2, -.12), (.12, 1.57, .14), T8(lo, 150, 60), only('head'), 0, 'skin', 34, mist=1.) # a smooth pale oval without a face
    def hood(P): d = np.abs(ball(P, (0, 1.43, -.03), (.138, .180, .150))) - .010; d = np.maximum(d, -ball(P, (0, 1.38, .16), (.092, .150, .12))); d = np.maximum(d, 1.23 - P[:, 1]); return mix(d, rod(P, curve([(0, 1.58, -.05), (.02, 1.66, -.12), (.05, 1.66, -.22), (.05, 1.58, -.29)], 7), [.05, .042, .026, .006]), .04)
    V, F, N = sculpt(hood, (-.18, 1.19, -.33), (.18, 1.72, .16), T8(lo, 360, 110), 60); p.add(V, F, UV('mist', np.abs(V[:, 0]) * 4, 1.6 - V[:, 1]), lambda V: (lambda t: {'head': 1 - t, 'h1': t})(step(-.16, -.27, V[:, 2])), 2, 'cloth', N, mist=1.)
    gown(p, [(-.03, .27, .23, -.33), (.06, .29, .25, -.33), (.25, .25, .21, -.27), (.50, .195, .165, -.195), (.75, .150, .130, -.145), (.95, .120, .105, -.108), (1.08, .130, .100, -.096), (1.15, .112, .080, -.090), (1.22, .070, .066, -.080), (1.26, .072, .070, -.086)], 'mist', 2, lo, 24, (8, .12, .95), .22, -.02, 1., chain(('chest', 'spine', 'hips', 't1', 't2', 't3'), (1.12, 1.0, .88, .66, .36, .10)))
    n = 6 if lo else 11 # rags of smoke round the hem
    for i in range(n): a = i / n * TAU; x, z = math.sin(a), math.cos(a); r = .25; ribbon(p, [(x * r * .9, .26, z * r), (x * r * 1.12, .08, z * r * 1.15), (x * r * 1.35 + .05 * math.sin(i * 3), -.05, z * r * 1.4 - .04)], [.10, .085, .004], 2, chain(('t1', 't2', 't3'), (.5, .3, .05)), lo, 4, (x, .2, z)); [q[5].__setitem__((slice(None), 3), .95 * step(-.06, .16, q[0][:, 1])) for q in p.L[-2:]]
    arm(p, [(-.026, .032, 0), (.0, .046, 0), (.10, .043, .008), (.22, .039, .03), (.34, .043, .10), (.41, .050, .17)], 'mist', 2, lo, 10, .22, mist=1.); hands(p, lo, 3, 130, .95, mist=1., long=1.75)
    return finish(p, dict(leg=1.42, spine=(.95, 1.25, .92), hips=(1, 1.2, 1), chest=(.98, 1.25, .92), ua=(1.0, 1.38, 1.0), fa=(1.0, 1.42, 1.0), hand=1.1, head=(1.0, 1.08, 1.0)))

# ------------------------------------------------------------------ the dragon: 22 joints from the neck to the tail, a head with a jaw, four legs, two long whiskers
NS, SEG = 22, .52
_b = [(f'b{i}', i - 1, A(0, 0, -i * SEG)) for i in range(NS)]; _leg = []
for _n, _i, _x in (('fl', 4, 1), ('fr', 4, -1), ('bl', 12, 1), ('br', 12, -1)): _k = len(_b) + 6 + len(_leg); _leg += [(_n + '1', _i, A(_x * .30, -.08, -_i * SEG)), (_n + '2', _k, A(_x * .52, -.40, -_i * SEG - .10))]
DRAGON = _b + [('head', 0, A(0, .02, .14)), ('jaw', NS, A(0, -.10, .30)), ('wl1', NS, A(.20, .02, .95)), ('wl2', NS + 2, A(.62, .10, .70)), ('wr1', NS, A(-.20, .02, .95)), ('wr2', NS + 4, A(-.62, .10, .70))] + _leg
def fat(z): s = np.clip(-np.asarray(z, float) / (SEG * (NS - 1)), 0, 1); return np.interp(s, [0, .06, .2, .42, .62, .82, .95, 1.], [.25, .275, .355, .345, .27, .17, .095, .06])
def w_spine(V): t = np.clip(-V[:, 2] / SEG, 0, NS - 1); return {f'b{i}': np.clip(1 - np.abs(t - i), 0, 1) for i in range(NS)}
def dragon(lo):
    p = Figure([b[0] for b in DRAGON]); L = SEG * (NS - 1); seg = 7 if lo else 10; per = 1 if lo else 2; n = (NS - 1) * per; cells = 7; a = np.linspace(0, TAU, seg + 1); rows = 3 if lo else 5
    for c in range(cells): # the body in seven lengths of scales
        z = np.linspace(.16 if c == 0 else -c / cells * L, -(c + 1) / cells * L, rows + 1); r = fat(z); R = np.stack([np.stack([np.sin(a) * q, np.cos(a) * q * 1.08 - .0, np.full(seg + 1, y)], -1) for y, q in zip(z, r)]); V, F, u, v = loft(R[:, ::-1] if False else R); N = unit(np.c_[V[:, :2], np.zeros(len(V))]); p.add(V, F[:, ::-1], UV('scales', u, v), w_spine, 2, 'shine', N)
    def skull_(P):
        s = sidey(P); d = ball(s, (0, .12, .38), (.24, .22, .32)); d = mix(d, ball(s, (0, .05, .74), (.165, .125, .34)), .12); d = mix(d, ball(s, (.085, .09, 1.02), (.082, .070, .080)), .05); d = mix(d, ball(s, (.150, .22, .52), (.095, .070, .150)), .05); d = mix(d, ball(s, (.20, .02, .30), (.10, .15, .16)), .06); d = cut(d, ball(s, (.095, .115, 1.105), (.028, .022, .030)), .01); d = mix(d, rod(s, curve([(.165, -.045, .55), (.155, -.040, .80), (.09, -.030, 1.04), (.0, -.030, 1.09)], 8), .028), .02); return np.maximum(d, -.055 - P[:, 1] + np.clip(.32 - P[:, 2], 0, .2) * .0)
    col = lambda V: np.where((V[:, 1] < -.01) & (V[:, 2] > .45), 3, 2); W = lambda V: (lambda k: {'head': k, 'b0': 1 - k})(step(.02, .22, V[:, 2]))
    lump(p, skull_, (-.36, -.26, .02), (.36, .42, 1.22), T8(lo, 560, 170), W, col, 'shine', 78, lambda V: UV('scales', np.abs(np.arctan2(V[:, 0], V[:, 1])) / TAU * .62, V[:, 2] * .55 + .1), sym=True)
    jaw = lambda P: (lambda s: np.maximum(mix(ball(s, (0, -.12, .62), (.135, .055, .40)), ball(s, (.12, -.09, .32), (.055, .075, .15)), .06), P[:, 1] + .062))(sidey(P)); lump(p, jaw, (-.24, -.28, .1), (.24, -.02, 1.1), T8(lo, 130, 40), only('jaw'), 3, 'shine', 60, lambda V: UV('scales', .5 + V[:, 0] * .5, V[:, 2] * .8), sym=True)
    if not lo: lump(p, lambda P: ball(P, (0, -.062, .64), (.082, .016, .30)), (-.12, -.10, .3), (.12, -.02, 1.), 60, only('jaw'), 5, 'skin', 40, flat('white')) # his tongue
    f = [(.125, .60, .050), (.125, .74, .045), (.115, .88, .060), (.06, 1.02, .040)]; T = lambda P, y, s: both(*[rod(sidey(P), [(x, y, z), (x * .96, y - s * h, z)], [.020, .003]) for x, z, h in f]); lump(p, lambda P: T(P, -.05, 1), (-.16, -.14, .55), (.16, -.02, 1.08), T8(lo, 90, 24), only('head'), 6, 'shine', T8(lo, 60, 60), flat('white')); 
    if not lo: lump(p, lambda P: T(P, -.075, -.8), (-.16, -.10, .55), (.16, .0, 1.08), 80, only('jaw'), 6, 'shine', 60, flat('white'))
    lump(p, lambda P: ball(sidey(P), (.178, .195, .575), (.046, .052, .062)), (-.25, .12, .50), (.25, .27, .66), T8(lo, 80, 24), only('head'), 1, 'shine', 40, flat('white'), flag=.5) # eyes that glow (a tone of their own: they close by taking the colour of the skin)
    if not lo: lump(p, lambda P: ball(sidey(P), (.212, .197, .607), (.018, .036, .022)), (-.25, .14, .56), (.25, .25, .66), 36, only('head'), 0, 'shine', 60, flat('white'))
    lump(p, lambda P: rod(sidey(P), curve([(.055, .265, .60), (.14, .292, .56), (.225, .285, .47), (.29, .32, .40)], 7), [.022, .036, .030, .006]), (-.33, .22, .36), (.33, .36, .66), T8(lo, 110, 30), only('head'), 4, 'cloth', 50, lambda V: UV('fur', V[:, 2] * 2, .5)) # brows
    ant = lambda P: (lambda s: mix(mix(rod(s, curve([(.10, .27, .32), (.17, .46, .20), (.20, .66, .02), (.30, .82, -.10)], 9), [.050, .040, .030, .010]), rod(s, curve([(.175, .50, .16), (.28, .60, .14), (.34, .72, .16)], 5), [.032, .022, .007]), .02), rod(s, curve([(.20, .66, .03), (.13, .78, -.02), (.13, .90, -.02)], 5), [.026, .018, .006]), .02))(sidey(P)); lump(p, ant, (-.4, .22, -.2), (.4, .96, .42), T8(lo, 240, 70), only('head'), 7, 'shine', 76, flat('white'))
    # whiskers, beard, and a mane like flames down his back
    for s, q in ((1, 'l'), (-1, 'r')): pt = curve([(s * .13, .03, 1.05), (s * .32, .07, 1.05), (s * .55, .13, .80), (s * .80, .07, .40), (s * 1.0, -.10, .10)], 5 if lo else 10); V, F, u, v = loft(tube(pt, np.linspace(.022, .005, len(pt)), 4 if lo else 5), (True, True)); p.add(V, F, np.tile(flat('gold'), (len(V), 1)), (lambda q: lambda V: (lambda t: {'head': np.clip(1 - t, 0, 1), f'w{q}1': np.clip(1 - np.abs(t - 1), 0, 1), f'w{q}2': np.clip(t - 1, 0, 1)})(np.interp(np.abs(V[:, 0]), [.14, .30, .60], [0, 1, 2])))(q), 4, 'shine')
    def tuft(c, d, up, l, r, W, tone=4): # one flame of hair
        d, up = unit(A(*d)), unit(A(*up)); c = A(*c); pt = curve([c, c + d * l * .45 + up * l * .18, c + d * l * .8 + up * l * .20, c + d * l + up * l * .34], 3 if lo else 4); V, F, u, v = loft(tube(pt, np.interp(np.linspace(0, 1, len(pt)), [0, .3, 1], [r * .8, r, r * .06]), 3 if lo else 4, up), (False, True)); p.add(V, F, UV('fur', u, v), W, tone, 'cloth')
    H = only('head'); 
    for s in (1, -1): [tuft((s * x, y, z), (s * .9, dy, -1), (0, 1, 0), l, r, H) for x, y, z, dy, l, r in (((.20, .22, .22, .55, .50, .075), (.25, .05, .20, -.05, .56, .080), (.20, -.10, .24, -.55, .46, .070)) if not lo else ((.24, .10, .2, .1, .55, .10),))]; tuft((s * .05, -.13, .84), (s * .25, -1, -.35), (0, 0, 1), .26, .04, only('jaw'))
    tuft((0, .30, .26), (0, .5, -1), (0, 1, 0), .55, .09, H); tuft((0, -.14, .92), (0, -1, -.2), (0, 0, 1), .30, .045, only('jaw'))
    m = 12 if lo else 22
    for i in range(m): z = -.08 - (L - .25) * i / (m - 1); r = float(fat(z)); tuft((0, r * 1.0, z), (.12 * (-1) ** i, .62, -1), (0, 1, 0), .30 + r * .55, .045 + r * .13, (lambda z: lambda V: w_spine(np.tile(A(0, 0, z), (len(V), 1))))(z))
    for i, (x, y) in enumerate(((0, .5), (.42, .15), (-.42, .15), (.25, -.35), (-.25, -.35))): tuft((0, 0, -L + .05), (x, y, -1), (0, 1, 0), .95 if i == 0 else .72, .085, only(f'b{NS - 1}')) # the end of his tail
    # legs with cloud curls at the heel, four claws
    for n_, i, z0 in (('f', 4, -4 * SEG), ('b', 12, -12 * SEG)):
        k = 1. if n_ == 'f' else 1.08
        def leg(P): w = P - A(0, 0, z0); d = rod(w, curve([(.16, .02, .04), (.34, -.08, .0), (.52, -.36, -.10), (.46, -.66, .02), (.46, -.80, .07)], 9) , np.array([.17, .17, .120, .082, .075]) * k); d = mix(d, ball(w, (.46, -.84, .12), (.105, .055, .12)), .04); return both(d, *[mix(rod(w, curve([(.46 + x * .055, -.84, .18), (.46 + x * .095, -.80, .27), (.46 + x * .115, -.88, .34)], 5), [.038, .034, .024]), np.full(len(w), 9.), .01) for x in (-1, 0, 1)])
        def claw(P): w = P - A(0, 0, z0); return both(*[rod(w, [(.46 + x * .113, -.865, .325), (.46 + x * .12, -.925, .405)], [.024, .003]) for x in (-1, 0, 1)], rod(w, [(.46, -.85, -.0), (.46, -.92, -.09)], [.026, .003]))
        W = lambda q, n_=n_, i=i: (lambda V: (lambda t, s: {f'b{i}': 1 - s, n_ + q + '1': s * (1 - t), n_ + q + '2': s * t})(step(-.30, -.46, V[:, 1]), step(.18, .34, np.abs(V[:, 0]) + np.clip(-V[:, 1], 0, 1) * .3)))
        V, F, N = sculpt(leg, (.0, -.93, z0 - .26), (.74, .22, z0 + .42), T8(lo, 230, 64), 44); p.both(lambda q, m: (lambda X: p.add(X[0], X[1], UV('scales', np.clip((X[0][:, 1] + .9) * .3, 0, .34), X[0][:, 2] * .8 % 1 * .9), W(q), 2, 'shine', X[2]))((V, F, N) if m > 0 else flip(V, F, N)))
        V, F, N = sculpt(claw, (.28, -.95, z0 - .12), (.64, -.80, z0 + .43), T8(lo, 70, 20), 44); p.both(lambda q, m: (lambda X: p.add(X[0], X[1], np.tile(flat('white'), (len(X[0]), 1)), only(n_ + q + '2'), 7, 'shine', X[2]))((V, F, N) if m > 0 else flip(V, F, N)))
        for s, q in ((1, 'l'), (-1, 'r')): tuft((s * .55, -.42, z0 - .16), (s * .35, .35, -1), (0, 1, 0), .42, .065, only(n_ + q + '1'))
    P = shade(p.done(), dist=.6, rays=24, strong=.55); return P, [b[2] for b in DRAGON]
def plait(lo): # half a metre of the long braid: three strands that go round each other once. y from 0 down to -.5
    p = Figure(['plait']); n = 7 if lo else 13; h = .5; t = np.linspace(0, 1, n)
    for i in range(3): f = TAU * (t + i / 3); pt = np.stack([.062 * np.sin(f), -t * h, .036 * np.sin(2 * f)], -1); R = tube(np.r_[[pt[0] - (pt[1] - pt[0])], pt, [pt[-1] + (pt[-1] - pt[-2])]], .046, 5 if lo else 7, A(0, 0, 1), .92)[1:-1]; V, F, u, v = loft(R); q = (V - pt[np.repeat(np.arange(n), R.shape[1])]); p.add(V, F, UV('braid', u, v * .98), only('plait'), 1, 'shine', unit(q), ao=.62 + .38 * np.clip(np.linalg.norm(V[:, [0, 2]], axis=1) / .1, 0, 1))
    return p.done(), [A(0, 0, 0)]
