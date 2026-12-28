# Test pictures of flora_close.py: python flora_close_test.py <out.png> <trunk|twig|crown> [samples] [scale]
import sys, time; from flora_close import *
OUT, WHAT, N, SC = sys.argv[1], sys.argv[2], int((sys.argv + [32] * 9)[3]), float((sys.argv + [1] * 9)[4]); T0 = time.time(); begin(samples=N, scale=SC); R = random.Random(2); u = R.uniform
SUN = light(elev=30, az=-62 if WHAT != 'twig' else -28, power=8., warm='#ffd59a', soft=1.2, sky=1.); soil = mat('soil', rough=.95, bump=(60., .6), make=lambda n: n.ramp(n.noise(n('NewGeometry').outputs['Position'], 9., 6.), [(.35, lin('#2b2416')), (.65, lin('#55562a'))])); hill = lambda x, y: .10 * noise.noise(Vector((x * .7, y * .7, 3))); v, q, c, _ = grid(90, 90, lambda a, b: ((mix(-14, 14, a), mix(-4, 26, b), hill(mix(-14, 14, a), mix(-4, 26, b))), (0, 0, 0))); put(mesh('ground', v, q, soil))
G = [grass('meadow', i) for i in range(6)]; scatter(G, [(x, y, hill(x, y) - .01, u(0, 6.3), u(.5, 1.)) for x, y in [(u(-9, 9), 1.2 + 14 * R.random() ** 1.4) for _ in range(5200)] if math.hypot(x, y - 1.) > .95 or WHAT != 'trunk'], 1)
if WHAT != 'crown':
    for i, (x, y, s) in enumerate([(-6, 13, 1.1), (5, 15, 1.2), (0, 20, 1.3), (9, 21, 1.4), (-11, 20, 1.4)]): put(tree('oak', i % 2).data, (x, y, 0), (0, 0, i * 1.3), s)
if WHAT == 'trunk':
    t = trunk(1); print('trunk', [len(o.data.polygons) for o in t], round(time.time() - T0, 1)); [put(o.data, (.12, 1., hill(.12, 1.))) for o in t]; Q = [cushion(i, .10 + .035 * i) for i in range(4)]; Fe = [fernlet(i) for i in range(4)]; print('cushion', len(Q[2].data.polygons), 'fernlet', len(Fe[0].data.polygons))
    for i in range(46): a = u(-3.3, .2); d = u(.50, 1.25); x, y = .12 + d * cos(a), 1. + d * sin(a); put(R.choice(Q).data, (x, y, hill(x, y) - .012), (0, 0, u(0, 6.3)), u(.6, 1.35))
    for x, y, s in [(-.42, .36, 1.1), (.55, .42, 1.2), (.86, .78, 1.4), (-.70, .75, 1.3), (.18, .28, .75), (-.95, .3, 1.), (1.2, .5, 1.1), (-.2, .1, .6)]: put(R.choice(Fe).data, (x, y, hill(x, y) + .02), (0, 0, u(0, 6.3)), s)
    for x, y, k in [(.95, .15, 'daisy'), (-1.05, .72, 'foxglove'), (1.25, .95, 'foxglove'), (.70, .05, 'daisy'), (-.78, .12, 'daisy')]: put(flower(k, 1).data, (x, y, hill(x, y)), (0, 0, u(0, 6)), .8)
    lens((-.45, -1.35, .62), (.12, .8, .52), 28, focus=1.75, stop=3.2); K = dict(expo=1.5, haze=(3., 40., .22), ray=.5)
elif WHAT == 'twig':
    for i, (spot, turn, s) in enumerate([((-.22, .42, 1.10), (.15, .05, -.10), 1.), ((.30, .62, 1.16), (0, .25, 2.7), 1.1), ((-.55, .95, 1.22), (.1, .1, .4), 1.2)]): [put(o.data, spot, turn, s) for o in twig(i, 7)]
    lens((0, -.10, 1.06), (.02, .5, 1.075), 42, focus=.52, stop=4.5); K = dict(expo=1.35, haze=(3., 40., .22), ray=.5)
else:  # crowns on the trunks of the game: FILM2_LAND is the folder that land.cjs filled
    import garden as g; bk = g.game_mat('bark', True)
    for i, (x, y, yaw, k, kind) in enumerate([(-3.6, 11, .5, 'a', 'oak'), (4.6, 12, 2., 'b', 'oak'), (-13, 20, 1., 'b', 'blossom'), (14, 22, 3., 'a', 'blossom')]): o = crown(from_land(g.D['tips'][k]), i, kind); print(kind, len(o.data.polygons)); [put(d, (x, y, 0), (0, 0, yaw)) for d in (g.game_mesh('tree_' + k, bk), o.data)]
    lens((0, -4.5, 2.2), (.4, 11, 4.9), 27); K = dict(expo=1.4, haze=(9., 60., .25), ray=.5)
front(0, 0, 0, 9999, 3.); at(33.); T1 = time.time(); shoot(OUT, sun=SUN, **K); print('built %.0f s, picture %.0f s' % (T1 - T0, time.time() - T1))
