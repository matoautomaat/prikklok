# Film 2, recorded: the pond (12.9 to 20.9). python pond.py <out.png> <second of the song> [samples] [scale]
import sys; from water import *
OUT, T, N, SC = sys.argv[1], float(sys.argv[2]), int((sys.argv + [8] * 9)[3]), float((sys.argv + [1] * 9)[4])
S = begin(samples=N, scale=SC); R = random.Random(7); u = R.uniform
SUN = light(elev=33, az=-20, power=8., sky=1.15, soft=1.2, low='#ffd9a4', top='#3f8fe6')
# ---- under the water
sand = mat('sand', rough=.9, wet=True, bump=(14, .5), make=lambda n: n.col(n.math('MULTIPLY', n.math('ADD', n('SeparateXYZ', {0: n('NewGeometry').outputs['Position']}).outputs[2], .06), 14., clamp=True), n.ramp(n.noise(n('NewGeometry').outputs['Position'], 2.2, 5.), [(.3, lin('#c4b088')), (.7, lin('#f6e8c4'))]), n.ramp(n.noise(n('NewGeometry').outputs['Position'], 3., 5.), [(.3, lin('#2f4a16')), (.7, lin('#5f7d2a'))])))
soil = None
def bed(x, y): d = math.hypot(x * .72, y - 1.2); return -1.75 + 2.05 * ease((d - 1.7) / 4.3) + .10 * noise.noise(Vector((x * .7, y * .7, 0))) + .03 * noise.noise(Vector((x * 3, y * 3, 2)))
v, q, c, uv = grid(150, 150, lambda a, b: ((mix(-14, 14, a), mix(-6, 22, b), min(bed(mix(-14, 14, a), mix(-6, 22, b)), .34)), (0, 0, 0))); put(mesh('bed', v, q, sand))
rocks = [mat('rock%d' % i, rough=.55, wet=True, bump=(9, .55), make=lambda n, a=a, b=b: n.ramp(n.noise(n('TexCoord').outputs['Object'], 3.4, 6.), [(.32, lin(a)), (.68, lin(b))])) for i, (a, b) in enumerate([('#6f6a62', '#b6ab98'), ('#8a7460', '#d9c3a3'), ('#5d6a6b', '#a3b0a8'), ('#94705c', '#e0b69a')])]
kinds = [stone_mesh(rocks[i % 4], i, u(.45, .75), 3) for i in range(12)]
for i in range(1500):
    x, y = u(-7, 7), u(-3.5, 6.2); s = u(.02, .07) if i % 9 else u(.09, .24); z = bed(x, y)
    if z < -.02: put(R.choice(kinds), (x, y, z + s * .12), (u(-.2, .2), u(-.2, .2), u(0, 6.3)), s)
weed = mat('weed', lin('#4d8a35'), .5, thin=.4, wet=True)
for i in range(150):
    x, y = u(-6, 6), u(-1, 5.6); z = bed(x, y)
    if z > -.35 or noise.noise(Vector((x * .5, y * .5, 5))) < .12: continue
    P = []
    for j in range(7): a = u(0, 6.3); L = u(.18, .5); w = u(.008, .016); P.append(moved(grid(1, 7, lambda p, v: (((p - .5) * w * 2 * (1 - v * .8), .16 * v * v + .02 * sin(v * 6 + T * 1.2 + i), L * v), (1, 1, 1)))[:3], Matrix.Rotation(a, 4, 'Z')))
    p, f, k = join(P); put(mesh('weed', p, f, weed), (x, y, z))
# ---- the skin of the water, pads, lilies
surface(calm=.6, rings=[(.15, .9, 9.4, .5), (.9, 2.2, 15.1, .55), (-1.3, 1.5, 16.0, .35)])
vc = lambda n: n('VertexColor', layer_name='col').outputs[0]
pm = mat('padm', spec=.12, rough=.6, thin=.12, coat=.08, bump=(26, .10), make=vc); pads = [pad_mesh(pm, i) for i in range(5)]
lm = mat('lilym', rough=.45, thin=.42, sheen=.2, make=vc); lil = [lily_mesh(lm, i, o, *k) for i, (o, k) in enumerate([(1., ('#fffaf6', '#f79bbd')), (.86, ('#fff6f2', '#f5b3cc')), (.55, ('#ffeef2', '#ee7fa8')), (1., ('#fffdf4', '#fbe9c4'))])]
bead = bpy.data.materials.new('bead'); bead.use_nodes = True; n = Net(bead.node_tree); n('OutputMaterial', {'Surface': n('MixShader', {0: n('LightPath').outputs['Is Shadow Ray'], 1: n('BsdfGlass', {'Color': (1, 1, 1), 'IOR': 1.33, 'Roughness': 0.}), 2: n('BsdfTransparent', {'Color': (1.1, 1.1, 1.1)})})}); drop = stone_mesh(bead, 3, .62, 3)
def pad(x, y, s, a, tilt=0.):
    z = .006 + .004 * sin(T * 1.1 + x * 3 + y); o = put(R.choice(pads), (x, y, z), (.02 * sin(T + x) + tilt, .02 * cos(T * .9 + y), a), s)
    for i in range(int(3 + s * 14)):
        r, b = s * u(.15, .85), u(0, 6.3); k = u(.004, .013) * (1.5 if i == 0 else 1); put(drop, (x + r * cos(b), y + r * sin(b), z + k * .4 + .008), (0, 0, u(0, 6)), k)
for x, y, s, a in [(-1.55, -.55, .30, .4), (-1.05, -.10, .22, 2.), (-2.0, .15, .26, 4.), (-1.55, .62, .19, 1.), (1.75, .25, .28, 3.4), (2.25, .75, .24, .5), (1.62, .98, .17, 5.), (2.6, .15, .22, 2.2), (.95, 3.0, .24, 1.2), (1.45, 3.35, .28, 3.), (.55, 3.5, .2, 5.), (-2.3, 2.6, .28, .2), (-2.8, 3.2, .30, 2.6), (-1.9, 3.2, .22, 4.2), (-3.4, 2.5, .25, 1.5), (3.3, 2.6, .28, .8), (3.9, 3.1, .3, 4.), (2.9, 3.4, .2, 2.), (-.6, 4.4, .24, 3.), (-1.2, 4.8, .26, 1.), (.1, 4.9, .25, 5.5), (2.2, 4.7, .27, .4), (3.1, 4.9, .3, 2.), (-3.6, 4.5, .3, 3.3)]: pad(x, y, s, a)
for x, y, s, i, a in [(-1.28, -.42, .165, 0, .3), (2.02, .50, .155, 1, 1.), (1.12, 3.22, .16, 0, 2.), (-2.55, 2.95, .17, 3, .4), (3.55, 2.86, .17, 1, 3.), (-.85, 4.62, .17, 2, 1.), (2.66, 4.8, .17, 0, 1.), (-1.72, .36, .10, 2, 2.)]: put(lil[i], (x, y, .035 + .004 * sin(T + x)), (.12 * sin(x * 7), .12 * cos(y * 5), a), s)
# ---- koi: each swims on a bow of its own
finm = mat('fin', lin('#ffd9c2'), .3, thin=.55, wet=True)
for i, (x, y, z, s, a, sp, tu, col) in enumerate([(-.45, .55, -.16, .74, -.95, .22, .10, ('#fff4ea', '#ee4a16', .50, 1.)), (.62, 1.05, -.20, .68, .75, .20, -.12, ('#fff6ea', '#f58a1c', .42, 5.)), (-.75, 1.85, -.22, .62, -2.0, .18, .10, ('#ffe9d0', '#f7a21f', .36, 9.)), (.35, 2.35, -.22, .66, -1.35, .16, .12, ('#fffaf2', '#e8380f', .52, 13.)), (1.65, 1.95, -.26, .55, 2.3, .2, -.1, ('#fff2e4', '#2b2622', .56, 3.))]):
    m = koi_paint('koi%d' % i, *col); t = T - 16.; b, f = koi_mesh(m, finm, 1.05 * sin(T * 3.0 + i * 1.9)); an = a + tu * t; h = an + pi / 2; px, py = x + cos(h) * sp * t, y + sin(h) * sp * t
    for d in (b, f): put(d, (px, py, z), (0, 0, an), (s * 1.45, s, s * 1.4))
# ---- the far bank: stones with moss, grass, iris, a wood in the haze
moss = mat('moss', rough=.95, bump=(40, .9), sheen=.4, make=lambda n: n.col(n.math('MULTIPLY', n('SeparateXYZ', {0: n('NewGeometry').outputs['Normal']}).outputs[2], n.math('MULTIPLY', n.noise(n('TexCoord').outputs['Object'], 2.6, 5.), 2.1), clamp=True), n.ramp(n.noise(n('TexCoord').outputs['Object'], 5., 6.), [(.3, lin('#6b655c')), (.7, lin('#aea38f'))]), n.ramp(n.noise(n('TexCoord').outputs['Object'], 9., 4.), [(.3, lin('#4f7d22')), (.7, lin('#a5c445'))])))
big = [stone_mesh(moss, 40 + i, u(.55, .8), 4) for i in range(6)]
for i in range(60):
    a = u(-1.25, 1.25); r = u(3.9, 4.8); x, y = sin(a) * r * 1.55, 1.3 + cos(a) * r; s = u(.10, .38); put(R.choice(big), (x, y, max(-.05, bed(x, y)) + s * .1), (u(-.2, .2), u(-.2, .2), u(0, 6)), s)
def blades(m, n, h0, h1, w, spread, bend, seed):
    Q = random.Random(seed); P = []
    for i in range(n): a = Q.uniform(0, 6.3); h = Q.uniform(h0, h1); b = Q.uniform(.1, 1.) * bend * h; W = w * Q.uniform(.7, 1.2); s = Q.uniform(.75, 1.2); P.append(moved(grid(2, 6, lambda p, v: (((p - .5) * 2 * W * (1 - v ** 2.2), b * v * v + abs(p - .5) * W * .8, h * v * (1 - .18 * v * b / h)), tuple(s * x for x in mix_(lin('#3e6d1c'), lin('#a9c653'), v))))[:3], Matrix.Translation((Q.gauss(0, spread), Q.gauss(0, spread), 0)) @ Matrix.Rotation(a, 4, 'Z')))
    v, f, c = join(P); return mesh('blades', v, f, m, col=c)
mix_ = lambda a, b, k: tuple(mix(x, y, k) for x, y in zip(a, b)); gm = mat('grass', rough=.45, thin=.45, make=vc)
tuft = [blades(gm, 60, .12, .42, .0050, .11, .55, i) for i in range(6)]; reed = [blades(gm, 16, .55, 1.25, .010, .07, .28, 20 + i) for i in range(4)]
for i in range(4200):
    x, y = u(-13, 13), u(3.6, 17); z = bed(x, y); w = noise.noise(Vector((x * .55, y * .55, 31)))
    if z > .03: put(R.choice(tuft), (x, y, min(z, .34) - .02), (.05 * sin(T * 1.6 + x + y), 0, u(0, 6.3)), u(.55, .9) * (1 + .75 * w))
for i in range(90):
    a = u(-1.3, 1.3); r = u(3.75, 4.4); x, y = sin(a) * r * 1.55, 1.3 + cos(a) * r
    if noise.noise(Vector((x * .6, y * .6, 9))) > .12: put(R.choice(reed), (x, y, max(-.15, bed(x, y))), (.04 * sin(T * 1.3 + x), .03 * sin(T + y), u(0, 6.3)), u(.7, 1.1))
fm = mat('blooms', rough=.5, thin=.45, make=vc)
def bloom(col, eye, n=9, L=1.): P = [moved(petal(L, .30, .3, .1, lin(col), lin(col), 3, 5), Matrix.Rotation(i / n * 2 * pi, 4, 'Z') @ Matrix.Translation((0, .12, 0)) @ Matrix.Rotation(.18, 4, 'X')) for i in range(n)]; P.append(grid(12, 4, lambda a, b: ((.2 * b * cos(a * 6.283), .2 * b * sin(a * 6.283), .12 * (1 - b * b)), lin(eye)))[:3]); v, f, c = join(P); return mesh('bloom', v, f, fm, col=c)
bl = [bloom('#ffffff', '#ffc21f'), bloom('#ffd23a', '#e09a10', 6), bloom('#7f9bf5', '#dfe6ff', 7), bloom('#f58fb4', '#ffd86a', 6)]
for i in range(3600):
    x, y = u(-12, 12), 4.3 + 9 * R.random() ** 1.7; z = bed(x, y); k = noise.noise(Vector((x * .35, y * .35, 3)))
    if z > .1 and noise.noise(Vector((x * .9, y * .9, 17))) > -.12: put(bl[0 if k > .1 else 1 if k > -.05 else 2 if k > -.22 else 3], (x, y, z + u(.16, .40)), (u(-.7, .1), u(-.4, .4), u(0, 6)), u(.026, .052))
bark = mat('bark', rough=.9, bump=(5, .9), make=lambda n: n.ramp(n.noise(n('VectorMath', {0: n('TexCoord').outputs['Object'], 1: (5, 5, .7)}, operation='MULTIPLY').outputs[0], 1.4, 6.), [(.35, lin('#4a3526')), (.7, lin('#9b7a58'))]))
leafm = mat('leaf', rough=.42, thin=.5, make=lambda n: n.ramp(n('ObjectInfo').outputs['Random'], [(0., lin('#3f7a1f')), (.5, lin('#76a62c')), (1., lin('#b9cc4a'))]))
def spray(seed):  # a twig with leaves with a fold
    Q = random.Random(seed); P = []
    for i in range(46): a = Q.uniform(0, 6.3); L = Q.uniform(.07, .13); p = Vector((Q.gauss(0, .24), Q.gauss(0, .24), Q.gauss(0, .15))); P.append(moved(grid(2, 4, lambda s, v: (((s - .5) * L * .62 * math.sin(pi * clamp(v * .94 + .05)), L * v, abs(s - .5) * L * .3 - .22 * L * v * v), (1, 1, 1)))[:3], Matrix.Translation(p) @ Euler((Q.uniform(-1.1, .5), Q.uniform(-.7, .7), a)).to_matrix().to_4x4()))
    v, f, c = join(P); return mesh('spray', v, f, leafm)
sp = [spray(i) for i in range(6)]
def trunk(x, y, h, r, seed):
    Q = random.Random(seed); a0 = Q.uniform(0, 6)
    def f(p, v): a = p * 2 * pi; w = r * (1 - .55 * v) * (1 + 1.1 * math.exp(-v * h * 2.4) * (1 + .35 * sin(a * 5 + a0))) * (1 + .06 * sin(a * 9 + a0)); return (w * cos(a) + .5 * r * sin(v * 5 + a0) * v * 2, w * sin(a), h * v), (0, 0, 0)
    v, q, c, _ = grid(22, 26, f); o = put(mesh('trunk', v, q, bark), (x, y, .25)); o.visible_shadow = False
for i in range(46):
    x, y = u(-16, 16), u(9.5, 26)
    if abs(x + 1.8 + (y - 9) * -.34) < 1.7: continue   # a lane for the sun
    h = u(6, 9); trunk(x, y, h, u(.16, .34), i)
    for j in range(60): a = u(0, 6.3); rr = u(.2, 2.3); z = u(2.6, h + 1.4); o = put(R.choice(sp), (x + rr * cos(a), y + rr * sin(a), z), (u(-.4, .4) + .03 * sin(T * 1.4 + j), u(-.4, .4), u(0, 6.3)), u(1.1, 2.1)); o.visible_shadow = j % 12 == 0
def bush(x, y, z, r, n, k0, k1):
    for j in range(n): a, b, q = u(0, 6.3), u(-.3, 1.5), u(.55, 1.) * r; o = put(R.choice(sp), (x + q * cos(a) * cos(b), y + q * sin(a) * cos(b), z + q * sin(b) * .8), (u(-.6, .6), u(-.6, .6), u(0, 6.3)), u(k0, k1)); o.visible_shadow = j % 5 == 0
for i in range(34): bush(u(-19, 19), u(11, 22), .3, u(.9, 1.8), 46, 1.1, 1.9)
for i in range(70):
    x, y = u(-34, 34), u(25, 36)
    if abs(x + 1.8 + (y - 9) * -.34 + 3) > 3.: bush(x, y, u(0, 11), u(2., 3.6), 40, 3., 5.)
# ---- close before the lens, out of focus: a branch with leaves and a lily
for i in range(16): put(R.choice(sp), (-1.75 + i * .085 + u(-.05, .05), -1.75 + u(-.12, .12), 1.66 - .020 * i + .05 * sin(i) + .012 * sin(T * 1.5 + i)), (u(-.5, .5), u(-.5, .5), u(0, 6)), u(.38, .6))
# ---- thin mist with the light in it
# the lens
k = (T - 12.9) / 8.; lens((-.10 + .25 * k, -3.05 + .25 * k, 1.16 + .10 * k), (.10, 1.75, .20 + .06 * k), 27, focus=(0, .9, -.1), stop=1.4)
r = float(sys.argv[5]) if len(sys.argv) > 5 else 99; front(.15, .9, 0, r, 1.1); at(T); import time; t0 = time.time(); shoot(OUT, sun=SUN, expo=1.65, haze=(9., 40., .58), ray=.8, night=1 - ease((r - 5) / 12)); print('seconds', round(time.time() - t0, 1))
