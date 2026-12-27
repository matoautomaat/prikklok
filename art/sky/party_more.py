"""PARTY PLAZA, three more games built on places of our own park: the mine cart of the Cinder Run, the little train of the Shellring Railway, the cups of the Seedpod Cups.
   python3 art/sky/party_more.py <out folder> [duck train cups] [--fast]   -> party_<game>.pack        Same rules of a piece as party.py: what moves has its turning point in the origin, floors have their top at y 0.
Like party.py this needs the castle's tools next to it (demon.py, demon2.py, demon3.py, demon_tex.py: branch of the demon castle, commit df82c142) and bpy."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import party; globals().update({k: v for k, v in vars(party).items() if not k.startswith('__')}); OLD = set(GAMES)
ROCK, ROCK2, EMBER, GLOWC, STEEL = hue('#8a6a72'), hue('#6d5564'), hue('#e8803a'), hue('#7fe0e8'), hue('#9aa3b5')
def rail(p, z, x0, x1, y=.10, tint=STEEL): p.box(((x0 + x1) / 2, y, z), (x1 - x0, .10, .09), 'plaster', b=.02, tint=tint)
def wheel(p, x, y, z, r, tint, w=.12, hub=GOLD):
    with p.at(x, y, z, rx=PI / 2): p.lathe([(0, w / 2 + .02), (r * .35, w / 2 + .02, 'plaster', {'tint': hub}), (r * .4, w / 2, 'plaster', {'tint': tint}), (r, w / 2, 'plaster', {'tint': tint}), (r, -w / 2), (0, -w / 2)], 14, 'plaster', b=0, tint=tint)
def crystal(p, x, y, z, h, lean, tint, r=.22):
    n = 5; A = np.arange(n) * TAU / n
    with p.at(x, y, z, rz=lean):
        for i in range(n):
            a, b = A[i], A[(i + 1) % n]; m = (a + b) / 2; q = lambda t, k, u: (cos(t) * r * k, u * h, sin(t) * r * k); N = [(cos(m), .15, sin(m))] * 4; p.put('lamp', [q(a, .75, 0), q(b, .75, 0), q(b, 1, .62), q(a, 1, .62)], N, uv('lamp', [.1, .15, .15, .1], [.1, .1, .3, .3]), BASE * tint * (.78 + .22 * (i % 2)) * np.ones((4, 3)), [[0, 2, 1], [0, 3, 2]]); p.put('lamp', [q(a, 1, .62), q(b, 1, .62), (0, h, 0)], [(cos(m) * .7, .7, sin(m) * .7)] * 3, uv('lamp', [.1, .15, .12], [.1, .1, .3]), BASE * tint * (.9 + .2 * (i % 2)) * np.ones((3, 3)), [[0, 2, 1]])

# ================================================================== 13: DUCK!, four carts through the mine
LANE = [-2.7, -.9, .9, 2.7]
@part('duck')
def pt_mine(p): # what does not run by: the bed of the four tracks with the rails, top y 0, x -12.5 .. 16.5
    p.box((2, -.16, 0), (29, .32, 8.6), 'stone', b=.02, n=(8, 1, 2), tint=V3(.98, .86, .80))
    for z in LANE: [rail(p, z + s * .42, -12.4, 16.4) for s in (-1, 1)]
@part('duck', reach=.3)
def pt_ties(p): # a row of sleepers under the four tracks, they run by
    for z in LANE: p.box((0, .03, z), (.26, .07, 1.35), 'plaster', b=.015, tint=BARK)
@part('duck', reach=.8)
def pt_rock(p): # 7 m of the mine's wall, behind (z -4.6) and the low edge in front (z 4.6); laid end to end they run by. x 0 .. 7
    n, m = (9, 5) if p.lo else (20, 10); h = 5.4
    p.skin(lambda a, b: (7 * a, -.3 + h * b, -4.75 - .55 * b - .34 * np.sin(a * TAU * 2 + b * 4.4) - .26 * np.cos(a * TAU * 3 - b * 6) - .3 * np.sin(b * 9 + a * TAU)), n, m, 'stone', lambda a, b: (a * 1.6, b * 1.2), tint=lambda a, b: ROCK[None, None] * (1.05 - .25 * b[..., None]) + (EMBER * .22)[None, None] * (1 - b[..., None]) ** 2)
    p.skin(lambda a, b: (7 * a, h - .75 + (.55 + .25 * np.sin(a * TAU)) * np.sqrt(b), -4.55 - 7 * b), 8 if p.lo else 14, 2, 'stone', lambda a, b: (a * 1.6, b * 1.2), tint=ROCK2 * 1.05)
    for x, y, k, c in ((1.1, 0, 1.0, GLOWC), (1.5, 0, .65, hue('#c69bf0')), (.75, 0, .55, GLOWC), (5.2, 3.5, .7, hue('#ffb0d0')), (5.5, 3.4, .5, hue('#c69bf0'))): crystal(p, x, y, -4.45, 1.25 * k, (x - 1.1) * -.7 if y == 0 else .5 - (x - 5) * .8, c, .24 * k)
    with p.at(3.6, 0, -4.35): # a prop of the mine with a lantern
        for s in (-1, 1): p.box((s * 1.0, 1.7, 0), (.26, 3.4, .28), 'plaster', b=.05, tint=HONEY * .9)
        p.box((0, 3.45, 0), (2.7, .30, .34), 'plaster', b=.06, tint=HONEY); lantern(p, 0, 2.85, .15, .30)
    for x, r, z in ((.6, .42, 4.75), (1.5, .30, 4.85), (3.3, .48, 4.95), (4.4, .32, 4.75), (6.1, .40, 4.9)): blob(p, (x, .05, z), (r, r * .75, r * .8), (ROCK, ROCK2 * 1.15)[int(x) % 2], 8, 'stone', 4)
    p.skin(lambda a, b: (7 * a, -.12 - 2.6 * b ** 1.5 - .25 * np.sin(a * TAU) * b, 4.4 + 7 * b), 8 if p.lo else 14, 3, 'stone', lambda a, b: (a * 1.6, b * 1.4), tint=ROCK2 * 1.2, flip=True)
    crystal(p, 2.4, 0, 4.8, .42, .3, GLOWC, .13); crystal(p, 2.6, 0, 4.85, .3, -.3, hue('#c69bf0'), .1)
def cart(p, c): # stand in it at y .34; looks to +x; 1.75 long, 1.25 wide, its edge .98 high
    for s in (-1, 1):
        p.box((0, .64, s * .56), (1.62, .60, .10), 'plaster', b=.04, tint=c, taper=(.88, 1)); p.box((0, .97, s * .57), (1.80, .10, .17), 'plaster', b=.035, tint=GOLD); [wheel(p, x, .22, s * .46, .22, INK * 1.7, .10) for x in (-.45, .45)]; blob(p, (0, .64, s * .62), (.13, .13, .03), WHITE, 9, n=4)
        p.box((s * .78, .64, 0), (.10, .60, 1.12), 'plaster', b=.04, tint=c * .93); p.box((s * .86, .97, 0), (.12, .10, 1.28), 'plaster', b=.035, tint=GOLD)
    p.box((0, .36, 0), (1.45, .10, 1.10), 'plaster', b=.02, tint=BARK); blob(p, (.92, .66, 0), (.09, .16, .16), GOLD, 9, 'lamp', 5)
for _i, _c in enumerate(P4):
    def _f(p, c=_c): cart(p, c)
    _f.__name__ = f'pt_cart_{_i}'; part('duck', reach=.5)(_f)
@part('duck', reach=.6)
def pt_beam(p): # it comes at x 0, over all four tracks: its middle 2.0 high, .5 thick, a sleepy face for every track, looking to -x
    n = 9
    for i in range(n): p.box((0, 2.0, (i - 4) * .92), (.46, .50, .93), 'plaster', b=.06, tint=(RED, WHITE)[i % 2])
    for s in (-1, 1): p.box((0, 1.15, s * 4.0), (.32, 2.4, .32), 'plaster', b=.06, tint=HONEY); blob(p, (0, 2.42, s * 4.0), (.27, .27, .27), GOLD, 8, 'lamp', 4); p.box((0, .08, s * 4.0), (.75, .18, .55), 'plaster', b=.05, tint=BARK)
    for z in LANE:
        with p.at(-.235, 2.02, z, ry=-PI / 2): face(p, .05, 0, .78, cheeks=False)
@part('duck', reach=.3)
def pt_line(p): # the string the coins hang on
    for s in (-1, 1): p.box((0, 1.45, s * 4.0), (.16, 2.9, .16), 'plaster', b=.03, tint=JADE); blob(p, (0, 2.95, s * 4.0), (.16, .16, .16), GOLD, 7, n=4)
    p.sweep([(0, 2.85 - .30 * (1 - (z / 4) ** 2), z) for z in np.linspace(-4, 4, 7 if p.lo else 11)], [(-.03, -.03), (.03, -.03), (0, .03)], 'plaster', cap=False, soft=80, tint=RED)
@part('duck', lo=False, reach=.1)
def pt_goldcoin(p): # r .34, hangs at y 2.05 before your nose, its flat side to -x
    with p.at(rz=PI / 2): p.lathe([(0, .05), (.20, .05, 'lamp', {'tint': GOLD * 1.05}), (.22, .08, 'plaster', {'tint': hue('#ffe27a')}), (.31, .08, 'plaster', {'tint': hue('#ffe27a')}), (.34, .04, 'plaster', {'tint': GOLD}), (.34, -.04, 'plaster', {'tint': GOLD}), (.31, -.08, 'plaster', {'tint': GOLD}), (0, -.08, 'plaster', {'tint': GOLD * .9})], 18, 'plaster', b=0, soft=30, tint=1.); p.box((0, .06, 0), (.13, .05, .13), 'plaster', b=0, tint=hue('#a8620c'))

# ================================================================== 14: LAST SEAT, a small station and a train with five doors
DOOR = [(k - 2) * 2.4 for k in range(5)]
SHELL, SEA = hue('#ffb7a0'), hue('#2f9fb0')
@part('train')
def pt_station(p): # platform 15 x 7.4, top y 0, its edge at z -2.7; the track at y -.75, z -4.3
    p.box((0, -.42, .95), (15.4, .84, 7.3), 'plaster', b=.05, n=(7, 1, 3), tint=CREAM * 1.02)
    for i in range(7):
        for j in range(3): (i + j) % 2 and p.box((-6.6 + i * 2.2, .006, .35 + j * 1.9), (2.16, .012, 1.86), 'plaster', b=0, faces='Y', tint=hue('#ffd2b0'))
    p.box((0, .012, -2.32), (15.4, .024, .5), 'plaster', b=0, faces='Y', tint=GOLD); p.box((0, -.1, -2.68), (15.5, .24, .12), 'plaster', b=.03, tint=RED)
    for x in DOOR: p.put('plaster', [(x - .42, .03, -1.45), (x + .42, .03, -1.45), (x, .03, -1.98)], [(0, 1, 0)] * 3, uv('plaster', [.1, .15, .12], [.1, .1, .3]), BASE * WHITE * np.ones((3, 3)), [[0, 1, 2]])
    p.box((0, -.95, -5.4), (30, .3, 5.6), 'stone', b=0, n=(8, 1, 1), tint=V3(.92, .9, .86)); [rail(p, z, -15, 15, -.72) for z in (-3.75, -4.85)]; [p.box((x, -.79, -4.3), (.30, .08, 1.9), 'plaster', b=0, tint=BARK) for x in np.arange(-14.6, 15, 1.4 if p.lo else 1.0)]
    p.skin(lambda a, b: (-15 + 30 * a, -.9 + 2.0 * np.sin(b * 1.5) + .4 * np.sin(a * 21) * b, -7.8 - 7 * b), 22 if not p.lo else 12, 4, 'plaster', lambda a, b: (a * 3, b * .5), tint=lambda a, b: LEAF[None, None] * (.86 + .2 * b[..., None]))
    for x, z, y, r, c, sd in ((-10, -9.5, .9, 1.1, MOSS * 1.2, 1), (-6.2, -9, .7, .9, LEAF, 2), (6.4, -9.2, .8, 1.0, MOSS * 1.15, 3), (10.4, -9.6, .9, 1.2, ROSE, 4), (-13.5, -9.4, .8, 1.2, ROSE, 5), (14, -9.3, .8, 1.1, LEAF, 6)): bush(p, x, y, z, r, c, sd, 120)
    for s in (-1, 1): # a lamp with two shells, and a bench on each side
        pole(p, (s * 7.0, 0, -.6), (s * 7.0, 3.6, -.6), .12, 'plaster', 8, tint=SEA); blob(p, (s * 7.0, 3.75, -.6), (.36, .36, .36), hue('#fff0c0'), 10, 'lamp', 5); p.box((s * 7.0, .12, -.6), (.6, .24, .6), 'plaster', b=.05, tint=SEA)
        p.box((s * 6.9, .52, 2.3), (.8, .12, 2.2), 'plaster', b=.04, tint=HONEY); p.box((s * 7.3, 1.0, 2.3), (.10, .7, 2.2), 'plaster', b=.03, tint=HONEY * .95); [p.box((s * 6.9, .24, 2.3 + q * .85), (.6, .48, .14), 'plaster', b=.03, tint=BARK) for q in (-1, 1)]
    for x, c in ((5.9, P4[1]), (-5.7, P4[0])): p.box((x, .32, 4.0), (1.0, .64, .5), 'plaster', b=.07, tint=c); p.box((x, .32, 4.0), (.14, .68, .54), 'plaster', b=.03, tint=GOLD) # trunks somebody forgot
@part('train')
def pt_train(p): # one long carriage with an engine at the right end; foot of its body y -.35, the side with the doors at z -2.95; it moves along x, middle in the origin
    zf, zb, y0, y1 = -2.98, -5.5, -.38, 2.75; X = [-6.7] + [v for d in DOOR for v in (d - .72, d + .72)] + [6.7]
    p.box((0, -.44, -4.25), (13.6, .22, 2.5), 'plaster', b=.05, tint=INK * 1.6); p.box((0, y0 + .10, -4.25), (13.4, .12, 2.5), 'plaster', b=0, faces='Y', tint=HONEY)
    for a, b in zip(X[::2], X[1::2]): p.box(((a + b) / 2, (y0 + 2.35) / 2, zf), (b - a, 2.35 - y0, .16), 'plaster', b=.03, tint=SHELL); p.box(((a + b) / 2, .28, zf + .07), (b - a + .02, .22, .06), 'plaster', b=.01, tint=WHITE); b - a > .8 and p.box(((a + b) / 2, 1.35, zf + .06), (b - a - .32, .85, .08), 'plaster', b=.03, tint=hue('#bfeaf2'))
    for x in DOOR: [p.box((x + s * .75, .95, zf + .03), (.10, 2.7, .22), 'plaster', b=.02, tint=GOLD) for s in (-1, 1)]; p.box((x, 1.0, zb + .22), (1.5, 2.6, .06), 'plaster', b=0, faces='Z', tint=hue('#ffe9b8') * .96); p.box((x, .10, zb + .75), (1.25, .5, .7), 'plaster', b=.08, tint=RED); p.box((x, .72, zb + .42), (1.25, .95, .2), 'plaster', b=.08, tint=RED * .95)
    p.box((0, 1.0, zb + .1), (13.4, 2.8, .12), 'plaster', b=0, tint=SHELL * .9); p.box((0, 2.52, zf + .02), (13.5, .40, .22), 'plaster', b=.05, tint=SEA)
    for s in (-1, 1): p.box((s * 6.7, 1.0, -4.25), (.14, 2.8, 2.5), 'plaster', b=.02, tint=SHELL * .95)
    p.box((0, 2.44, zb + .1), (13.7, .26, .34), 'plaster', b=.06, tint=SEA); [p.box((s * 6.72, 2.44, -4.25), (.30, .26, 2.6), 'plaster', b=.06, tint=SEA) for s in (-1, 1)] # no roof: from above you see who sits in it
    for i in range(12): q = -6.05 + i * 1.1; blob(p, (q, 2.58, zb + .1), (.46, .34, .14), (SHELL * 1.03, WHITE)[i % 2], 9, n=5) # a row of shells
    with p.at(8.35, 0, -4.25): # the engine: a round snail with a face
        p.box((0, -.40, 0), (3.2, .30, 2.3), 'plaster', b=.06, tint=INK * 1.6); blob(p, (-.2, 1.10, 0), (1.55, 1.45, 1.15), SEA, 18, n=9)
        for r, t in ((.95, GOLD), (.62, WHITE), (.30, GOLD)):
            with p.at(-.25, 1.2, 1.12, rx=PI / 2): p.lathe([(0, .02 + (1 - r) * .12), (r, .02 + (1 - r) * .12), (r, -.2)], 18, 'plaster', b=0, tint=t)
        blob(p, (1.35, .55, 0), (.72, .72, .80), SHELL, 14, n=7)
        with p.at(1.30, .55, .30, ry=.55): face(p, .16, .60, 1.05)
        for s in (-1, 1): pole(p, (1.35, 1.1, s * .3), (1.6, 1.75, s * .42), .07, 'plaster', 6, tint=SHELL); blob(p, (1.62, 1.85, s * .43), (.17, .17, .17), hue('#fff0c0'), 8, 'lamp', 5)
        p.lathe([(.30, 2.95), (.34, 2.85), (.20, 2.4), (.24, 2.2)], 10, 'plaster', b=0, tint=GOLD)
    for x in list(np.arange(-5.8, 6, 2.3)) + [7.5, 9.1]: wheel(p, x, -.42, -3.12, .36, RED, .12)
@part('train', reach=.2)
def pt_door(p): # a door that is shut: middle of its foot in the origin, 1.42 wide, 2.65 high; lift it up to open
    p.box((0, 1.30, 0), (1.42, 2.62, .10), 'plaster', b=.02, tint=SEA * 1.05); p.box((0, 1.70, .05), (1.0, .95, .05), 'plaster', b=.02, tint=hue('#8fd4e0')); p.box((0, .66, .05), (1.0, .62, .05), 'plaster', b=.02, tint=SEA * .85); blob(p, (.54, 1.05, .08), (.07, .07, .05), GOLD, 7, n=4)
for _n, _c in (('go', hue('#5ce06a')), ('no', hue('#ff5a48')), ('gold', hue('#ffd23a'))):
    def _f(p, c=_c): blob(p, (0, 0, 0), (.27, .27, .16), c, 12, 'lamp', 5); hoop_z(p, .29, c)
    _f.__name__ = f'pt_dlamp_{_n}'; part('train', lo=False, reach=.1)(_f)
def hoop_z(p, r, c):
    with p.at(0, 0, -.02, rx=PI / 2): hoop(p, r, 0, .05, .07, WHITE, n=16)

# ================================================================== 15: DIZZY CUPS, four cups round a tea pot
POD = [hue('#f0604a'), hue('#4aa0ea'), hue('#ffd04a'), hue('#5cc46c')]
@part('cups')
def pt_tearound(p): # a round floor of petals, r 6.6, top y 0, with a hedge, trees in flower and a gate of seedpods behind it
    n = 8
    p.lathe([(0, 0), (6.4, 0), (6.6, -.05), (6.6, -.5)], 56, 'plaster', b=0, soft=25, tint=hue('#fff0dc'))
    for i in range(n):
        a = i * TAU / n + TAU / 16
        with p.at(0, .012, 0, ry=-a): p.skin(lambda u, v: (1.7 + 4.3 * u, .0 + 0 * u, (v - .5) * 2.0 * np.sin(np.clip(u * .92 + .06, 0, 1) * PI) ** .7 * (1 + .55 * u)), 8, 2, 'plaster', lambda u, v: (u * .8, v * .4), tint=(ROSE * 1.08, hue('#ffcf9a'))[i % 2], flip=True)
    hoop(p, 6.35, .02, .10, .05, GOLD, n=56); disc(p, 15, -.5, LEAF * .95, 'plaster', n=28, r0=6.5)
    for i in range(11): # a hedge behind it
        a = PI + (i + .5) * PI / 11; x, z = cos(a) * 8.6, sin(a) * 8.6; bush(p, x, .25, z, 1.15, (MOSS * 1.2, LEAF)[i % 2], 30 + i, 110)
    for x, z, h, c, sd in ((-8.6, -8.0, 3.3, ROSE * 1.05, 1), (8.8, -7.6, 3.5, hue('#ffd0dc'), 2), (-4.4, -11.2, 3.8, hue('#ffd0dc'), 3), (4.6, -11.4, 3.9, ROSE * 1.05, 4)): pole(p, (x, -.5, z), (x + .25, h, z), .26, 'plaster', 7, tint=BARK); [bush(p, x + dx, h + dy, z + dz, r, c * (1, .92)[k % 2], sd * 9 + k, 130) for k, (dx, dy, dz, r) in enumerate(((.2, .5, 0, 1.7), (-1.1, -.1, .4, 1.1), (1.4, .0, .3, 1.15)))]
    for s in (-1, 1): # two giant pods on stalks, a string of lanterns between them
        p.sweep(bend((s * 5.0, -.4, -8.2), (s * 5.4, 1.8, -8.2), (s * 4.6, 3.6, -8.0), (s * 3.6, 4.4, -7.6), 7), [(-.14, -.14), (.14, -.14), (.14, .14), (-.14, .14)], 'plaster', soft=80, tint=MOSS * 1.2); blob(p, (s * 3.5, 4.3, -7.5), (.8, .6, .7), POD[s > 0], 12, n=6); [blob(p, (s * 3.5 + cos(t) * .5, 4.75, -7.5 + sin(t) * .45), (.12, .20, .12), GOLD, 6, n=4) for t in np.arange(5) * TAU / 5]
    garland(p, (-3.4, 4.0, -7.2), (3.4, 4.0, -7.2), 5, .5, .30)
@part('cups', reach=.5)
def pt_teapot(p): # in the middle, 1.5 high, r .8; it turns round y the way you have to turn
    p.lathe([(0, 1.18), (.42, 1.14), (.78, .82), (.88, .52), (.72, .16), (.55, .06), (.60, 0)], 22, 'plaster', b=0, soft=70, tint=WHITE); p.lathe([(0, 1.42), (.12, 1.40), (.10, 1.28), (.40, 1.20), (.46, 1.12)], 16, 'plaster', b=0, soft=60, tint=JADE); blob(p, (0, 1.46, 0), (.12, .12, .12), GOLD, 8, n=5); hoop(p, .885, .52, .015, .09, JADE, n=24)
    p.sweep([(.75, .42, 0), (1.05, .55, 0), (1.18, .85, 0), (1.34, 1.02, 0)], [(-.13, -.13), (.13, -.13), (.13, .13), (-.13, .13)], 'plaster', up=(0, 0, 1), scale=[1.2, .9, .65, .6], soft=80, tint=WHITE); p.sweep([(-.62, .95, 0), (-1.1, .98, 0), (-1.2, .55, 0), (-.80, .30, 0)], [(-.07, -.07), (.07, -.07), (.07, .07), (-.07, .07)], 'plaster', up=(0, 0, 1), soft=80, tint=JADE)
    for s in (-1, 1):
        with p.at(0, .56, 0, ry=0 if s > 0 else PI): face(p, .10, .84, 1.0)
def way(p, d): # three arrows round the pot, r 1.25 .. 1.75, flat on the floor; d 1: the way of the clock, seen from above
    for i in range(3):
        a0 = i * TAU / 3; t = np.linspace(0, 1.45, 6 if p.lo else 10); q = lambda r, a: (r * cos(d * a), .03, r * sin(d * a)); P = [q(r, a0 + u) for u in t for r in (1.32, 1.68)]; T = []
        for k in range(len(t) - 1): j = k * 2; T += [[j, j + 1, j + 2], [j + 1, j + 3, j + 2]]
        P += [q(1.08, a0 + 1.45), q(1.92, a0 + 1.45), q(1.5, a0 + 1.93)]; m = len(P); T.append([m - 3, m - 2, m - 1]); T += [x[::-1] for x in T]; p.put('lamp', P, [(0, 1, 0)] * m, uv('lamp', [.1 + .01 * (k % 5) for k in range(m)], [.1 + .1 * (k % 2) for k in range(m)]), BASE * JADE * 1.05 * np.ones((m, 3)), T)
@part('cups', lo=False, reach=.1)
def pt_way_r(p): way(p, 1)
@part('cups', lo=False, reach=.1)
def pt_way_l(p): way(p, -1)
def cup(p, c): # sit in it at y .30; r 1.12, its edge .95 high, one ear
    p.lathe([(0, .05), (.9, .07), (1.34, .16, 'plaster', {'tint': GOLD}), (1.38, .10, 'plaster', {'tint': GOLD}), (.8, 0)], 24, 'plaster', b=0, soft=40, tint=WHITE)
    p.lathe([(0, .30), (.72, .30, 'plaster', {'tint': CREAM * .92}), (.98, .60, 'plaster', {'tint': CREAM}), (1.04, .95, 'plaster', {'tint': CREAM}), (1.13, .97, 'plaster', {'tint': GOLD}), (1.12, .88, 'plaster', {'tint': GOLD}), (1.02, .50, 'plaster', {'tint': c}), (.76, .16, 'plaster', {'tint': c}), (.62, .10, 'plaster', {'tint': c})], 26, 'plaster', b=0, soft=45, tint=c)
    p.sweep([(1.02, .78, 0), (1.42, .80, 0), (1.46, .50, 0), (.92, .34, 0)], [(-.08, -.08), (.08, -.08), (.08, .08), (-.08, .08)], 'plaster', up=(0, 0, 1), soft=80, tint=GOLD)
    for k in range(5): a = k * TAU / 5 + .6; blob(p, (cos(a) * 1.045, .62, sin(a) * 1.045), (.11, .11, .11), WHITE, 7, n=4)
for _i, _c in enumerate(POD):
    def _f(p, c=_c): cup(p, c)
    _f.__name__ = f'pt_cup_{_i}'; part('cups', reach=.4)(_f)
@part('cups', lo=False, reach=.1)
def pt_twirl(p): star(p, 0, 0, 0, .20, GOLD); star(p, 0, 0, -.08, .20, GOLD) # it flies round a dizzy head
if __name__ == '__main__':
    A = sys.argv[1:]; fast = ['--fast'] if '--fast' in A else []; A = [a for a in A if a != '--fast']; os.makedirs(A[0], exist_ok=True)
    for g in A[1:] or [g for g in GAMES if g not in OLD]: print('----', g); make([os.path.join(A[0], f'party_{g}.pack'), '--only', ','.join(GAMES[g]), *fast])
