# A test picture of flora.py. python flora_test.py <out.png> <wide|tree|near> [samples] [scale]
import sys, time; from flora import *
OUT, WHAT, N, SC = sys.argv[1], sys.argv[2], int((sys.argv + [16] * 9)[3]), float((sys.argv + [1] * 9)[4]); T0 = time.time()
S = begin(samples=N, scale=SC); R = random.Random(4); u = R.uniform; ground_at = lambda x, y: .16 * noise.noise(Vector((x * .13, y * .13, 0))) + (.9 * ease((math.hypot(x, y - 14) - 16) / 22))
SUN = light(elev=26, az=-58, power=8.5, warm='#ffd59a', soft=1.4, sky=1.0); soil = mat('soil', rough=.95, make=lambda n: n.ramp(n.noise(n('NewGeometry').outputs['Position'], 1.7, 5.), [(.35, lin('#2f4218')), (.65, lin('#5d7430'))])); path = lambda y: 1.1 * sin(y * .16)
v, q, c, uv = grid(120, 120, lambda a, b: ((mix(-45, 45, a), mix(-8, 75, b), ground_at(mix(-45, 45, a), mix(-8, 75, b))), (0, 0, 0))); put(mesh('ground', v, q, soil))
look = lambda eye, to, mm, focus=None, stop=4.: lens(eye, to, mm, focus, stop)
def field(things, n, box, keep=lambda x, y: True, size=(.8, 1.25), seed=1):
    Q = random.Random(seed); l = []
    while len(l) < n:
        x, y = Q.uniform(box[0], box[1]), box[2] + (box[3] - box[2]) * Q.random() ** 1.35
        if keep(x, y) > Q.random(): l.append((x, y, ground_at(x, y) - .01, Q.uniform(0, 6.3), Q.uniform(*size)))
    return scatter(things, l, seed)
drift = lambda sc, off, lo=.02: (lambda x, y: clamp((noise.noise(Vector((x * sc, y * sc, off))) - lo) * 5) * (abs(x - path(y)) > 1.25)); off_path = lambda x, y: 1. if abs(x - path(y)) > .95 else .06
if WHAT == 'tree':
    for i, k in enumerate(('oak', 'blossom', 'old')): o = tree(k, i); print(k, len(o.data.polygons), round(time.time() - T0, 1)); put(o.data, ((i - 1) * 10.5, 16, ground_at((i - 1) * 10.5, 16)))
    field([grass('meadow', i) for i in range(6)], 9000, (-17, 17, 5, 26)); look((0, -4, 2.6), (0, 16, 4.6), 26)
elif WHAT == 'near':
    X = [flower(k, i) for i, k in enumerate(('daisy', 'buttercup', 'cornflower', 'lupin', 'foxglove', 'rose'))] + [grass('fern', 0), grass('tall', 0), grass('meadow', 0)]; [print(o.name, len(o.data.polygons)) for o in X]
    for i, o in enumerate(X): put(o.data, ((i - 4) * .55, 1.6 + .25 * (i % 2), ground_at(0, 1.6)))
    field([grass('meadow', i) for i in range(6)], 5200, (-5, 5, 1.0, 12), size=(.35, .7)); look((0, -1.5, .85), (0, 1.8, .42), 30, 3.4, 5.6)
else:
    G = [grass('meadow', i) for i in range(8)]; TL = [grass('tall', i) for i in range(4)]; field(G, 34000, (-24, 24, .5, 46), off_path, (.75, 1.3)); field(TL, 1500, (-24, 24, 1.5, 40), drift(.16, 7, .12), (.6, .95), 2)
    for k, n, sc, z in [('daisy', 7500, .20, 1), ('buttercup', 6000, .17, 11), ('cornflower', 2600, .19, 21), ('lupin', 900, .15, 31), ('foxglove', 130, .2, 41)]: field([flower(k, i) for i in range(5)], n, (-22, 22, 2, 42), drift(sc, z, .10), (.9, 1.35), 3 + z)
    field([flower('rose', i) for i in range(3)], 46, (-14, 14, 33.2, 34.2), size=(1., 1.5), seed=9)
    OK, BL = [tree('oak', i) for i in range(3)], [tree('blossom', i) for i in range(2)]; print('grown', round(time.time() - T0, 1), [len(o.data.polygons) for o in OK + BL])
    for x, y, s, a in [(-13, 15, 1., 0), (15, 21, 1.1, 2), (-17, 30, 1.2, 1), (20, 38, 1.2, 4), (-27, 44, 1.3, 3), (30, 52, 1.4, 5), (-9, 52, 1.3, 1), (10, 54, 1.4, 2), (-36, 58, 1.5, 0), (1, 60, 1.5, 3), (22, 62, 1.5, 1), (-20, 62, 1.5, 5), (-28, 24, 1.1, 2), (29, 27, 1.1, 1), (40, 45, 1.4, 2), (-42, 40, 1.4, 4)]: put(OK[a % 3].data, (x, y, ground_at(x, y) - .1), (0, 0, a), s)
    for x, y, s, a in [(7.6, 11.5, 1., .6), (-8.5, 26, 1., 2), (11, 30, 1., 4)]: put(BL[int(a) % 2].data, (x, y, ground_at(x, y) - .05), (0, 0, a), s)
    brick = mat('brick', lin('#8c4a34'), .9); roof = mat('roof', lin('#3d4148'), .7); b = lambda x, y, z, w, d, h, m: put(mesh('box', [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, -d, h), (w, -d, h), (w, d, h), (-w, d, h)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], m, smooth=False), (x, y, z)); b(0, 41, 0, 9, 6, 7, brick); put(mesh('gable', [(-9.5, -6.5, 0), (9.5, -6.5, 0), (9.5, 6.5, 0), (-9.5, 6.5, 0), (-8, 0, 4), (8, 0, 4)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], roof, smooth=False), (0, 41, 7)) # a stand-in for the house
    look((0, -5.5, 4.0), (0, 24, 2.4), 25)
front(0, 0, 0, float((sys.argv + [9999] * 9)[5]), 3.); at(33.); T1 = time.time(); shoot(OUT, sun=SUN, expo=1.45, haze=(22., 120., .34) if WHAT == 'wide' else (14., 70., .25), ray=.6); print('built %.0f s, picture %.0f s' % (T1 - T0, time.time() - T1))
