"""WOLKENTUIN - who lives in the new lands: the princess, the round knight, the empty armour, the butler, those of the stalls and those who stroll. See body.py.
Tones: 0 skin, 1 hair, 2 main cloth, 3 its trim, 4 second cloth, 5 shoes or leather, 6 as painted (white), 7 metal."""
from body import *
def T8(lo, a, b): return b if lo else a
def finish(p, size=None, **o):
    P = p.done(); own = [(a, b, P['C'][a:b, 0].copy()) for a, b in getattr(p, 'kit', [])]; shade(P, **o)
    for a, b, c in own: P['C'][a:b, 0] = np.maximum(P['C'][a:b, 0], c * .80) # a head of the kit has its own shade already
    return shape(P, size)

def princess(lo):
    p = Figure(); kithead(p, 'princess', lo)
    L = [([(.004, 1.560, .052), (.062, 1.512, .098), (.104, 1.42, .088), (.112, 1.32, .066), (.098, 1.215, .060)], [.018, .026, .022, .017, .003], .012, True), # two waves along the face
         ([(.012, 1.556, .060), (.050, 1.520, .110), (.086, 1.462, .112), (.100, 1.40, .098)], [.012, .018, .013, .003], .010, True),
         ([(.02, 1.55, -.02), (.09, 1.50, -.05), (.112, 1.40, -.06), (.07, 1.29, -.10)], [.03, .034, .030, .012], .02, True),
         ([(0, 1.56, -.05), (0, 1.60, -.10), (0, 1.54, -.17), (0, 1.44, -.155), (0, 1.36, -.135)], [.034, .050, .050, .044, .030], .018), # the knot from which the braid falls
         ([(.03, 1.575, -.04), (.075, 1.665, -.045), (.118, 1.655, -.055), (.098, 1.565, -.06), (.05, 1.54, -.06)], [.017, .020, .019, .017, .014], .008, True)] # two loops like the ears of a cloud
    hair(p, 'f', L, lo, 370, n=84)
    # the braid down her back, with ribbon and gold
    def br(P): d = np.full(len(P), 9.); t = np.clip((1.38 - P[:, 1]) / .62, 0, 1); z = -.150 - .02 * np.sin(t * 3); r = .034 * (1 - .35 * t)
    n = 6 if lo else 15; y = np.linspace(1.385, .72, n); R = []; k = np.abs(np.sin(np.linspace(0, math.pi * 6.5, n))); rr = np.interp(y, [.72, .78, 1.0, 1.385], [.012, .034, .040, .046]) * (.80 + .28 * k)
    R = np.stack([ring((0, q, -.155 - .012 * math.sin((1.385 - q) * 5)), r, r * .85, -r * .85, 4 if lo else 7, 2) for q, r in zip(y, rr)])[::-1]; V, F, u, v = loft(R, (True, True)); p.add(V, F, UV('braid', u, v * 6 % 1.0001), chain(('head', 'h1', 'h2', 'h3', 'h4'), (1.42, 1.32, 1.16, 1.0, .86)), 1, 'shine')
    for q, r in () if lo else ((1.36, .050), (.785, .040)): V, F, u, v = loft(np.stack([ring((0, q + h, -.155 - .012 * math.sin((1.385 - q) * 5)), r, r * .9, -r * .9, 5 if lo else 8, 2) for h in (-.016, .016)])); p.add(V, F, np.tile(flat('gold'), (len(V), 1)), chain(('head', 'h1', 'h2', 'h3', 'h4'), (1.42, 1.32, 1.16, 1.0, .86)), 6, 'shine')
    if not lo: [ribbon(p, [(s * .012, .79, -.17), (s * .045, .72, -.19), (s * .035, .62, -.18)], [.030, .034, .016], 4, only('h4'), lo, 4, (0, 0, 1)) for s in (1, -1)]
    # a small crown: one gold cloud
    def crown(P): s = sidey(P); q = lambda x, y, r: ball(s, (x, y, .068 - x * .25), (r, r, .012)); d = mix(q(0, 1.618, .030), q(.034, 1.592, .022), .008); d = mix(d, q(.064, 1.580, .015), .006); return mix(d, rod(s, [(0, 1.572, .074), (.05, 1.570, .062), (.095, 1.556, .025)], [.009, .008, .006]), .006)
    lump(p, crown, (-.12, 1.54, .0), (.12, 1.665, .11), T8(lo, 110, 24), only('head'), 6, 'shine', T8(lo, 60, 24), flat('gold')); 
    if not lo: lump(p, lambda P: both(ball(P, (0, 1.612, .086), .0115), *[ball(P, (s * .1, 1.558 - i * .022, .026), .0065) for s in (1, -1) for i in range(1, 4)]), (-.12, 1.47, .01), (.12, 1.64, .11), 64, only('head'), 6, 'shine', 90, flat('red'))
    # the robe: jacket, collar of clouds, sash, skirt to the floor
    trunk(p, [(.90, .118, .092, -.092), (.96, .100, .082, -.080), (1.02, .104, .092, -.082), (1.08, .118, .106, -.088), (1.13, .124, .094, -.088), (1.165, .088, .066, -.074), (1.205, .054, .048, -.058)], 'jacket', 2, lo, 18)
    m = 8 if lo else 24; a = np.linspace(0, TAU, m + 1) + math.pi; sc = 1 + .10 * np.abs(np.sin(a * 4)); G = [] # four and four lobes
    for y, r, z in ((1.092, 1.0, .0), (1.118, .93, .0), (1.150, .72, -.002), (1.200, .42, -.005)): k = r * .176 * (sc if r > .9 else 1); G.append(np.stack([np.sin(a) * k, y - .016 * (np.abs(np.sin(a)) ** 3) * (r > .5) * (1 if r < .95 else 1.8), np.cos(a) * k * .74 + z], -1))
    V, F, u, v = loft(np.stack(G)); w = lambda V: (lambda k: dict(chest=1 - k, ual=k * (V[:, 0] > 0), uar=k * (V[:, 0] <= 0)))(step(.10, .19, np.abs(V[:, 0])) * .45); p.add(V, F, UV('sleeve', u * .999, 1 - v * .62), w, 4)
    V, F, u, v = loft(np.stack([ring((0, y, -.006), r, r * .95, -r * .95, 6 if lo else 12, 2) for y, r in ((1.186, .062), (1.236, .050))])); p.add(V, F, WHITE(len(V)), lambda V: (lambda k: dict(chest=1 - k, head=k))(step(1.19, 1.26, V[:, 1])), 3)
    trunk(p, [(.905, .122, .097, -.097), (.935, .112, .093, -.090), (.995, .108, .091, -.086)], None, 3, lo, 14); V, F, u, v = loft(around([(.942, .1145, .0955, -.0925), (.962, .1130, .0950, -.0915)], 8 if lo else 14)); p.add(V, F, np.tile(flat('gold'), (len(V), 1)), w_body, 6, 'shine')
    if not lo: lump(p, lambda P: (lambda s: both(rod(s, curve([(0, .952, .108), (.045, .975, .112), (.062, .945, .110), (.0, .945, .112)]), .0085), ball(s, (0, .950, .112), .014)))(sidey(P)), (-.08, .92, .08), (.08, 1.0, .14), 80, only('hips'), 4, 'cloth', 50)
    for s in (1, -1): ribbon(p, [(s * .010, .945, .118), (s * .030, .80, .165), (s * .050, .60, .215), (s * .052, .46, .238)], [.030, .038, .046, .050], 4, w_skirt(.95, .12), lo, 6)
    trunk(p, [(.020, .345, .325, -.350), (.055, .330, .310, -.335), (.25, .272, .255, -.272), (.50, .212, .198, -.205), (.72, .160, .144, -.150), (.86, .128, .106, -.112), (.93, .108, .090, -.088)], 'robe', 2, lo, 24, w_skirt(.94, .16), pow_=2.05, flute=(12, .030, .85)); V, F, u, v = loft(np.stack([ring((0, .020, 0), .345, .325, -.350, 10, 2), ring((0, .10, 0), .05, .05, -.05, 10, 2)])); p.add(V, F, WHITE(len(V)), w_skirt(.94, .16), 3, ao=.45)
    arm(p, [(-.028, .034, 0), (.0, .050, 0), (.06, .056, .002), (.15, .053, .010), (.24, .055, .040), (.32, .062, .120), (.40, .070, .215)], 'sleeve', 2, lo, 10, .26); hands(p, lo); 0 if lo else shoes(p, lo, 3, .9, tris=36, curl=.02)
    return finish(p, dict(leg=1.10, th=(1, 1.10, 1), sh=(1, 1.10, 1), hips=(1, 1.0, 1), sk=(1, 1.10, 1), spine=(.97, 1.04, .97), chest=(.96, 1.03, .96), head=(.93, .93, .93), ua=(.97,) * 3, fa=(1.0,) * 3))

def knight1(lo): return knight(lo, 1)
def knight2(lo): return knight(lo, 2)
def knight(lo, kind=0): # 0 the round one with the moustache, 1 tall and old, with a white beard, 2 a woman with long hair
    p = Figure(); kithead(p, ('knight', 'knight1', 'knight2')[kind], lo, keep=lambda V, t: ~((t == 1) & ((V[:, 1] > 1.36) | ((kind > 0) & (V[:, 1] > 1.25) & (V[:, 2] < .06))))) # no hair where the helmet is
    st = np.linspace(0, 1, 6) # his moustache, broad and proud
    if kind == 0: lump(p, lambda P: rod(sidey(P), curve([(.002, 1.287, .116), (.030, 1.283, .113), (.058, 1.286, .096), (.078, 1.306, .080)], 7), [.0115, .0135, .0095, .0025]), (-.10, 1.25, .04), (.10, 1.33, .14), T8(lo, 64, 20), only('head'), 1, 'shine', 56, lambda V: UV('hair', np.abs(V[:, 0]) * 6, .5))
    def helm(P): s = sidey(P); d = skull(P, 'r', False, .024); d = np.maximum(d, -ball(s, (0, 1.325, .150), (.094, .094, .110))); d = np.maximum(d, 1.225 - P[:, 1]); d = mix(d, rod(s, curve([(0, 1.435, .150), (.060, 1.425, .135), (.112, 1.36, .085), (.118, 1.275, .062), (.085, 1.222, .085)], 9), .0135), .008); d = mix(d, rod(s, curve([(.10, 1.255, -.06), (.150, 1.235, -.075), (.0, 1.215, -.185)], 7), .012), .03); d = mix(d, ball(s, (0, 1.578, -.02), (.030, .024, .030)), .012); return mix(d, rod(s, [(0, 1.59, -.02), (0, 1.625, -.02)], [.014, .020]), .008)
    lump(p, helm, (-.19, 1.19, -.24), (.19, 1.67, .20), T8(lo, 420, 82), only('head'), 7, 'shine', T8(lo, 80, 36), lambda V: UV('plate', np.arctan2(V[:, 0], V[:, 2]) / TAU + .5, np.clip(.02 + (1.6 - V[:, 1]) * .2, 0, .26)))
    if not lo: lump(p, lambda P: (lambda s: mix(mix(ball(s, (0, 1.468, .150), (.024, .026, .012)), ball(s, (.026, 1.452, .144), (.018, .018, .010)), .006), ball(s, (.048, 1.444, .134), (.011, .011, .009)), .005))(sidey(P)), (-.07, 1.42, .11), (.07, 1.51, .18), 54, only('head'), 6, 'shine', 44, flat('gold'))
    # the red plume
    pl = curve([(0, 1.625, -.02), (0, 1.735, -.055), (0, 1.72, -.17), (0, 1.58, -.245), (0, 1.42, -.255)], 4 if lo else 8); r = np.interp(np.linspace(0, 1, len(pl)), [0, .2, .6, 1], [.014, .045, .052, .006]); V, F, u, v = loft(tube(pl, r, 4 if lo else 7, A(1, 0, 0), .75), (True, True)); p.add(V, F, UV('fur', u, v), lambda V: (lambda t: {'head': np.clip(1 - t, 0, 1), 'h1': np.clip(1 - np.abs(t - 1), 0, 1), 'h2': np.clip(t - 1, 0, 1)})(np.interp(-V[:, 2], [.02, .09, .20, .26], [0, .5, 1.4, 2])), 3, 'cloth')
    # a barrel of bright steel over red cloth
    trunk(p, [(.800, .148, .128, -.120), (.86, .150, .138, -.124), (.92, .146, .142, -.118), (.99, .146, .140, -.116), (1.06, .142, .122, -.108), (1.12, .124, .096, -.092), (1.165, .086, .066, -.074), (1.19, .064, .060, -.068)], 'plate', 7, lo, 16, made='shine')
    trunk(p, [(1.150, .092, .086, -.090), (1.185, .078, .078, -.084), (1.225, .070, .074, -.080)], None, 3, lo, 14) # a red scarf
    trunk(p, [(.600, .176, .160, -.156), (.70, .168, .150, -.146), (.84, .148, .130, -.126)], 'flower', 3, lo, 16, w_skirt(.86, .10), flute=(8, .05, .84)); 
    for i in range(1 if lo else 2): trunk(p, [(.700 + i * .055, .180 - i * .010, .164 - i * .012, -.158 + i * .012), (.775 + i * .055, .158, .142, -.136)], 'steel', 7, lo, 18, w_skirt(.88, .06), made='shine')
    lion(p, lo, (0, .872, .150), .066, (-.09, .78, .09), (.09, .97, .23), 420, 'hips', 'gold')
    Q = rig_turn(50, 0); lion(p, lo, (.176, 1.158, .012), .088, (.06, 1.03, -.12), (.31, 1.30, .14), 300, lambda q: {'ua' + q: .6 * np.ones(1), 'chest': .4 * np.ones(1)}, 'gold', Q)
    arm(p, [(.0, .058, 0), (.08, .066, .004), (.17, .060, .006), (.235, .052, 0)], 'flower', 3, lo, 8, cap=False); arm(p, [(.215, .046, 0), (.235, .062, 0), (.32, .056, 0), (.40, .050, 0), (.430, .062, 0), (.456, .054, 0)] if not lo else [(.215, .056, 0), (.450, .056, 0)], 'steel', 7, lo, 8, made='shine', cap=not lo); hands(p, lo, 7, 90, (1.20, 1.14, 1.04)[kind], 'shine')
    legs(p, [(.24, .070, .072, -.074), (.34, .084, .088, -.086), (.50, .090, .094, -.088), (.66, .098, .102, -.096), (.80, .092, .096, -.096)], 'tee', 4, lo, 8); legs(p, [(.09, .056, .060, -.062), (.16, .060, .064, -.064), (.28, .070, .080, -.070), (.42, .072, .094, -.066), (.45, .064, .080, -.05)] if not lo else [(.09, .058, .062, -.062), (.45, .070, .084, -.062)], 'steel', 7, lo, 8, 'shine'); shoes(p, lo, 7, 1.22, curl=.02, tris=230)
    halberd(p, lo)
    if kind == 1: return finish(p, dict(leg=1.0, th=(1.06, 1.0, 1.06), sh=(1.06, 1.0, 1.06), ft=(1.04, 1, 1.04), hips=(1.20, 1.0, 1.20), sk=(1.20, 1.0, 1.22), spine=(1.20, 1.10, 1.18), chest=(1.28, 1.10, 1.20), ua=(1.10,) * 3, fa=(1.08,) * 3, head=(1.03,) * 3))
    if kind == 2: return finish(p, dict(leg=1.0, th=(.94, 1.0, .94), sh=(.94, 1.0, .94), ft=(.92, 1, .92), hips=(1.02, 1.0, 1.02), sk=(1.06, 1.0, 1.06), spine=(.98, 1.06, .98), chest=(1.04, 1.04, 1.0), ua=(.96,) * 3, fa=(.96,) * 3, head=(.98,) * 3))
    return finish(p, dict(leg=.80, th=(1.12, .80, 1.12), sh=(1.10, .80, 1.10), ft=(1.08, 1, 1.08), hips=(1.42, 1.0, 1.44), sk=(1.42, .80, 1.44), spine=(1.42, 1.05, 1.42), chest=(1.42, 1.02, 1.36), ua=(1.15,) * 3, fa=(1.12,) * 3, head=(1.10,) * 3))
def lion(p, lo, c, r, a, b, tris, W, col, turn=None): # a lion's head of metal; from far away only a boss
    f = (lambda P: ball(P, c, (r * .95, r * .95, r * .55))) if lo else (lambda P: lionhead(P, c, r, turn)); lump(p, f, a, b, T8(lo, tris, 16), W if callable(W) else only(W), 6, 'shine', T8(lo, 56, 16), flat(col), sides=callable(W))
def rig_turn(a, b): # a: down to the side; so the thing looks out along the shoulder
    a = math.radians(a); X = unit(A(math.sin(a), math.cos(a), 0) * 1.); Z = A(math.cos(a) * .72, -math.sin(a) * .35 + .25, .62); Z = unit(Z); X = unit(np.cross(A(0, 1, 0), Z)); Y = np.cross(Z, X); return np.stack([X, Y, Z], 1)
def halberd(p, lo): # in his right hand, upright when he holds the hand as a fist: along z in this pose
    c = mir(FIST) + mir(PALM) * .022; q = lambda z, x=0, y=0: c + A(0, 0, z) + mir(PALM) * x + mir(D) * y; V, F, u, v = loft(tube(np.array([q(-.80), q(0), q(.98)]), .0165, 5 if lo else 7, A(0, 1, 0)), (True, True)); p.add(V, F, UV('wood', u, v), only('prr'), 6)
    X, Y = mir(PALM), mir(D)
    moon = [(.095, .93), (.140, .965), (.172, 1.01), (.182, 1.06), (.172, 1.11), (.140, 1.155), (.095, 1.19), (.088, 1.125), (.012, 1.09), (.012, 1.03), (.088, .995)]; tip = [(-.018, 1.00), (.018, 1.00), (.034, 1.17), (0, 1.40), (-.034, 1.17)]; hook = [(-.010, 1.03), (-.010, 1.09), (-.060, 1.085), (-.100, 1.13), (-.090, 1.06), (-.050, 1.03)] # flat pieces with a sharp edge: a moon, a point and a small cloud
    for out, mid, t in ((moon, (.118, 1.06), .011), (tip, (0, 1.16), .013), (hook, (-.052, 1.062), .010)):
        for m in (1, -1): V = np.array([c + X * mid[0] + A(0, 0, mid[1]) + Y * t * m] + [c + X * a + A(0, 0, b) for a, b in out]); n = len(out); F = np.array([(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]); w = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) @ Y * m; F = np.where((w < 0)[:, None], F[:, ::-1], F); p.add(V, F, flat('silver'), only('prr'), 6, 'shine')
    lump(p, lambda P: (lambda w: both(ball(w, (0, 0, .955), .024), rod(w, [(0, 0, .95), tuple(X * -.05 + A(0, 0, .80))], [.012, .030])))(P - c), c + A(-.12, -.12, .74), c + A(.12, .12, 1.0), T8(lo, 60, 14), only('prr'), 3, 'cloth', 34)

def armour(lo):
    p = Figure(); O = lambda V: UV('steel', np.arctan2(V[:, 0], V[:, 2]) / TAU + .5, np.clip((1.62 - V[:, 1]) * .25 + .02, 0, .22))
    # the helmet: a hollow with two lights in it
    def helm(P):
        s = sidey(P); d = np.abs(ball(s, (0, 1.420, -.008), (.128, .148, .140))) - .008; d = np.maximum(d, 1.262 - P[:, 1]); d = np.maximum(d, -box(s, (0, 1.385, .14), (.082, .036, .10), .02)); d = mix(d, rod(s, curve([(0, 1.437, .140), (.055, 1.430, .125), (.100, 1.415, .085)], 7), .011), .006); d = mix(d, rod(s, [(0, 1.44, .150), (0, 1.56, .100), (0, 1.60, -.02), (0, 1.55, -.13)], [.010, .016, .017, .010]), .008)
        d = mix(d, rod(s, curve([(.112, 1.475, .02), (.185, 1.53, .015), (.215, 1.62, -.02), (.165, 1.690, -.03), (.128, 1.655, -.02), (.150, 1.62, -.015)], 12), [.024, .024, .020, .016, .013, .010]), .012) # horns that roll in like clouds
        for i, y in enumerate((1.30, 1.255)): d = mix(d, np.maximum(np.abs(ball(s, (0, y + .06, -.03), (.150 + i * .02, .11, .165 + i * .02))) - .007, np.maximum(P[:, 1] - y - .035, np.maximum(y - .035 - P[:, 1], P[:, 2] - .06))), .004)
        return d
    if lo: helm = lambda P: (lambda s: mix(np.maximum(ball(s, (0, 1.420, -.008), (.136, .156, .148)), np.maximum(1.262 - P[:, 1], -box(s, (0, 1.385, .16), (.082, .036, .10), .02))), rod(s, [(.112, 1.475, .02), (.200, 1.55, .0), (.165, 1.69, -.03)], [.026, .026, .010]), .012))(sidey(P))
    lump(p, helm, (-.25, 1.19, -.24), (.25, 1.73, .19), T8(lo, 620, 100), only('head'), 7, 'shine', T8(lo, 84, 44), O)
    V, F, u, v = loft(np.stack([ring((0, y, -.010), r, r, -r, 5 if lo else 7, 2) for y, r in ((1.24, .07), (1.32, .112), (1.42, .116), (1.52, .08))]), (True, True)); p.add(V, F, np.tile(flat('ink'), (len(V), 1)), only('head'), 6, ao=.4)
    # the mask that drops down: cheeks and teeth of a lion, on its own hinge
    lump(p, lambda P: (lambda s: cut(mix(mix(np.maximum(np.abs(ball(s, (0, 1.36, .0), (.136, .15, .150))) - .008, np.maximum(P[:, 1] - 1.352, 1.268 - P[:, 1])), ball(s, (0, 1.332, .150), (.030, .022, .022)), .012), ball(s, (.036, 1.312, .140), (.032, .024, .022)), .012), box(s, (0, 1.283, .150), (.048, .007, .03), .004), .003))(sidey(P)), (-.16, 1.25, .02), (.16, 1.37, .20), T8(lo, 240, 36), only('vis'), 6, 'shine', 60, flat('brass'))
    lump(p, lambda P: ball(sidey(P), (.047, 1.388, .108), (.021, .0125, .012)), (-.08, 1.36, .08), (.08, 1.42, .14), T8(lo, 36, 16), only('head'), 4, 'cloth', 40, flat('white'), flag=.5)
    # inside him there is only blue light
    for a, b, r, w in ((1.16, 1.27, .052, 'chest'),): lump(p, lambda P: rod(P, [(0, a, -.01), (0, b, -.01)], [r, r * .8]), (-.09, a - .07, -.09), (.09, b + .07, .08), T8(lo, 36, 14), only(w), 4, 'cloth', 26, flat('white'), flag=.5)
    if not lo: lump(p, lambda P: both(ball(P, E0, .040), ball(P, S0 + A(.01, .0, 0), .046)), (.05, .86, -.08), (.35, 1.24, .08), 36, lambda q: {'fa' + q: .5 * np.ones(1), 'ua' + q: .5 * np.ones(1)}, 4, 'cloth', 34, flat('white'), flag=.5, sides=True); lump(p, lambda P: ball(P, K0, .048), (.02, .38, -.08), (.15, .53, .08), 20, lambda q: {'sh' + q: np.ones(1)}, 4, 'cloth', 26, flat('white'), flag=.5, sides=True)
    trunk(p, [(.86, .118, .098, -.094), (.92, .108, .092, -.086), (.98, .118, .104, -.092), (1.05, .134, .122, -.104), (1.11, .138, .112, -.104), (1.155, .112, .080, -.086), (1.180, .082, .070, -.076)], 'steel', 7, lo, 16, made='shine'); V, F, u, v = loft(around([(1.172, .080, .068, -.074), (1.13, .05, .05, -.05)], 8)); p.add(V, F, np.tile(flat('ink'), (len(V), 1)), only('chest'), 6)
    trunk(p, [(.40, .150, .110, -.190), (.60, .140, .120, -.165), (.86, .112, .096, -.10)], 'coat', 3, lo, 16, w_skirt(.90, .12), flute=(9, .06, .86)); 
    for i in range(1 if lo else 3): trunk(p, [(.600 + i * .085, .174 - i * .014, .152 - i * .014, -.156 + i * .014), (.700 + i * .085, .150 - i * .012, .130 - i * .012, -.132 + i * .012)], 'steel', 7, lo, 16, w_skirt(.90, .06), made='shine')
    lion(p, lo, (0, 1.06, .128), .052, (-.08, .98, .07), (.08, 1.14, .20), 420, 'chest', 'brass')
    def pad(P): d = np.full(len(P), 9.); return both(*[np.maximum(ball(P, S0 + D * (.018 + i * .045) + A(.004, .012, 0), (.098 - i * .008, .094 - i * .010, .102 - i * .008)), -(P - S0 - D * (-.028 + i * .045)) @ A(.55, .83, 0)) for i in ((0, 2) if lo else (0, 1, 2))])
    lump(p, pad, (.05, .98, -.12), (.31, 1.29, .12), T8(lo, 210, 24), lambda q: {'ua' + q: .7 * np.ones(1), 'chest': .3 * np.ones(1)}, 7, 'shine', 60, lambda V: UV('steel', V[:, 2] * 3 + .5, (V[:, 1] - 1.0) * .8), sides=True)
    arm(p, [(.075, .040, 0), (.09, .052, 0), (.18, .046, 0), (.195, .040, 0)], 'steel', 7, lo, 7, made='shine', cap=not lo); arm(p, [(.24, .040, 0), (.255, .056, 0), (.33, .050, 0), (.40, .046, 0), (.428, .060, 0)] if not lo else [(.24, .052, 0), (.42, .054, 0)], 'steel', 7, lo, 8, made='shine', cap=not lo); hands(p, lo, 7, 100, 1.22, 'shine')
    legs(p, [(.50, .056, .060, -.058), (.60, .070, .076, -.070), (.80, .078, .084, -.082)], 'steel', 7, lo, 8, 'shine'); legs(p, [(.09, .050, .054, -.056), (.16, .054, .060, -.058), (.30, .060, .074, -.064), (.42, .062, .086, -.060), (.455, .054, .096, -.04)] if not lo else [(.09, .052, .056, -.056), (.455, .062, .086, -.05)], 'steel', 7, lo, 8, 'shine'); shoes(p, lo, 7, 1.12, tris=200, curl=.015)
    sword(p, lo)
    return finish(p, dict(leg=1.10, th=(1.12, 1.10, 1.12), sh=(1.12, 1.10, 1.12), ft=(1.1, 1.1, 1.15), hips=(1.18, 1.0, 1.18), sk=(1.18, 1.05, 1.18), spine=(1.18, 1.10, 1.18), chest=(1.24, 1.12, 1.20), ua=(1.16,) * 3, fa=(1.16,) * 3, head=(1.04,) * 3))
def sword(p, lo):
    c = mir(FIST) + mir(PALM) * .020; X, Y = mir(PALM), mir(D)
    def f(P): w = P - c; s = np.stack([w @ X, w @ Y, w[:, 2]], 1); d = rod(s, [(0, 0, .09), (0, 0, 1.05), (0, 0, 1.22)], [.048, .054, .004], ((0, 1, 0), 4.2)); return d
    (ribbon(p, [c + A(0, 0, .08), c + A(0, 0, .9), c + A(0, 0, 1.22)], [.095, .108, .008], 6, only('prr'), lo, 2, Y, 'steel') if lo else lump(p, f, c - A(.10, .10, -.05), c + A(.10, .10, 1.26), 70, only('prr'), 6, 'shine', 90, flat('silver')))
    lump(p, lambda P: (lambda s: both(rod(s, [(0, 0, -.20), (0, 0, .07)], .017), ball(s, (0, 0, -.215), .030), mix(ball(np.abs(s) * A(1, 1, 0) + s * A(0, 0, 1), (.045, 0, .085), (.055, .022, .022)), ball(np.abs(s) * A(1, 1, 0) + s * A(0, 0, 1), (.105, 0, .068), .024), .01)))(np.stack([(P - c) @ X, (P - c) @ Y, P[:, 2] - c[2]], 1)), c - A(.15, .15, .27), c + A(.15, .15, .14), T8(lo, 120, 24), only('prr'), 6, 'shine', 54, flat('brass'))

# ------------------------------------------------------------------ those of the stalls and those who stroll: whole people from the wardrobe of the village (folk_people.py)
def visitor(lo, who): return ready('visitor%d' % who, lo)
def keeper(lo): return ready('keeper', lo)
def keeper1(lo): return ready('keeper1', lo)
def keeper2(lo): return ready('keeper2', lo)
def ready(who, lo):
    r = made('whole_' + who); q = r['~' if lo else '']; P = {k: q[k] for k in 'VFUWNC'}; U = P['U']; P['U'] = cellv(q['cell'], U)
    if q.get('face'): h = U[:, 0] * 680 < 296; P['U'][h] = cellv(q['face'], U[h])
    return P, [A(*b) for b in r['rest']]
