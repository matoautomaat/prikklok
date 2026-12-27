# Film 2, recorded: the bark that wakes, 37.6 to 40.9 s. A still: python bark.py <out.png> [second 37.6..40.9] [samples] [scale]
# The colour climbs up the grey trunk; behind it moss grows, small ferns roll open, two mushrooms stand by, a drop runs down and hangs.
import sys, time; from flora_close import *
OUT = sys.argv[1]; T, N, SC = (float((sys.argv + [d] * 9)[i]) for i, d in ((2, 39.6), (3, 48), (4, 1))); T0 = time.time(); begin(samples=int(N), scale=SC); R = random.Random(5); u = R.uniform
SUN = light(elev=20, az=-104, power=9., warm='#ffc67e', soft=1.4, sky=1.25); FX, FY, FZ = -.16, .52, .02; reach = lambda t: -.05 + .80 * ease((t - 37.7) / 3.0)  # how far the front has come, from the foot of the trunk
ago = lambda x, y, z, slow=.30: ease((reach(T) - .03 - math.dist((x, y, z), (FX, FY, FZ))) / slow)
hill = lambda x, y: .05 * noise.noise(Vector((x * 1.3, y * 1.3, 3))); v, q, c, _ = grid(80, 80, lambda a, b: ((mix(-9, 9, a), mix(-2, 16, b), hill(mix(-9, 9, a), mix(-2, 16, b))), (0, 0, 0))); put(mesh('ground', v, q, mat('soil', rough=.95, bump=(60., .6), make=lambda n: n.ramp(n.noise(n('NewGeometry').outputs['Position'], 9., 6.), [(.35, lin('#2b2416')), (.65, lin('#55562a'))]))))
AT = (.08, 1., 0.)
for o in trunk(4, h=1.35, r=.40, moss=.40, fine=2., much=2.6, grow=lambda x, y, z: ago(x + AT[0], y + AT[1], z)): put(o.data, AT)
print('trunk %.0f s' % (time.time() - T0)); C = [cushion(i, .07 + .02 * i) for i in range(5)]
for i in range(34): a = u(-2.7, -.35); d = u(.50, .72); x, y = AT[0] + d * cos(a), AT[1] + d * sin(a); s = u(.6, 1.2) * (.25 + .75 * ago(x, y, 0)); put(R.choice(C).data, (x, y, hill(x, y) - .008), (0, 0, u(0, 6.3)), s)
for i, (x, y, s) in enumerate([(-.36, .44, .95), (.33, .40, 1.05), (.02, .33, .62), (-.52, .60, 1.1), (.55, .56, 1.15)]): put(fernlet(i, 1 - ago(x, y, .10, .45)).data, (x, y, hill(x, y) + .015), (0, 0, u(0, 6.3)), s)
for i, (x, y, h) in enumerate([(-.20, .385, .075), (-.155, .37, .050), (.20, .37, .045)]): put(mushroom(i, h, h * .46).data, (x, y, hill(x, y) + .035), (u(-.12, .12), u(-.1, .1), 0))
bg = [flower(k, i) for i, k in enumerate(('foxglove', 'lupin', 'rose', 'buttercup', 'cornflower', 'daisy'))]; gr = [grass('meadow', i) for i in range(5)]  # soft colour far behind
for i in range(900): y = u(2.4, 11.); x = u(-1, 1) * (1 + y * .8); put(R.choice(gr).data, (x, y, hill(x, y)), (0, 0, u(0, 6.3)), u(.8, 1.3))
for i in range(230): y = u(2.6, 10.); x = u(-1, 1) * (1 + y * .8); put(R.choice(bg).data, (x, y, hill(x, y)), (0, 0, u(0, 6.3)), u(.9, 1.4))
for i, (x, y, s) in enumerate([(-5.5, 12, 1.), (4.6, 13, 1.1), (-1., 17, 1.2), (9, 17, 1.2)]): put(tree('blossom' if i == 1 else 'oak', i % 2, .5).data, (x, y, 0), (0, 0, i * 1.3), s)
lens((-.30, -.42, .235), (.035, .60, .235), 40, focus=.86, stop=4.5); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene; D, M = [], []
for x, z, s in [(-.045, .335, .0052), (-.045, .352, .0022), (-.044, .368, .0014), (.07, .27, .0030), (.13, .37, .0024), (-.12, .29, .0026), (.03, .20, .0028)]:  # drops: laid on what the ray meets
    ok, p, n, *_ = sc.ray_cast(dg, Vector((x, .0, z)), Vector((0, 1, 0)))
    if ok: D.append((p.x, p.y - .002, p.z, s)); M.append((n.x, n.y - .4, n.z))
EYE = Vector((-.30, -.42, .235))  # beads on the hats of the two mushrooms in front, laid where the lens sees them, and one that is about to fall
for i in range(60):
    x, y, z, w = (-.20, .385, .115, .034) if i % 3 else (-.155, .37, .092, .022); ok, p, n, _, o, _ = sc.ray_cast(dg, EYE, (Vector((x + u(-w, w), y, hill(x, y) + z + u(-.02, .012))) - EYE).normalized())
    if ok and o.name.startswith('mushroom') and n.z > .05: D.append((*p, .0008 + .0024 * R.random() ** 2.5)); M.append(tuple(n))
put(dew([(0, 0, 0, .0036)], [(0, 0, -1.)]).data, (-.196, .3495, hill(-.20, .385) + .1032), (0, 0, 0), (1, 1, 1.7))
put(dew(D, M).data); front(FX, FY, FZ, reach(T), .10); at(T); T1 = time.time(); shoot(OUT, sun=SUN, haze=(3., 40., .22), expo=1.55, ray=.5); print('built %.0f s, picture %.0f s' % (T1 - T0, time.time() - T1))
