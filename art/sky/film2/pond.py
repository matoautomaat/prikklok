# Film 2, recorded: the pond (12.9 to 20.9), in our own garden: from the south bank, the house and the trees behind. python pond.py <out.png> <second of the song> [samples] [scale] [how far the colour has come, metres]
import sys; from garden import *; from water import *
OUT, T, N, SC = sys.argv[1], float(sys.argv[2]), int((sys.argv + [8] * 9)[3]), float((sys.argv + [1] * 9)[4])
S = begin(samples=N, scale=SC); R = random.Random(7); u = R.uniform; LEVEL[0] = WATER; WX, WY = PO['x'], -PO['z'] - 1.6; Q0 = put  # this shot has its own measure: 0,0 lies here in the garden, z 0 is the water
def put(d, at=(0, 0, 0), turn=(0, 0, 0), size=1., **k): return Q0(d, (at[0] + WX, at[1] + WY, at[2] + WATER), turn, size, **k)
def bed(x, y): return top(x + WX, -(y + WY)) - WATER
SUN = light(elev=32, az=-80, power=8.5, sky=1.15, soft=1.2, top='#2f7fe8', low='#dfe9f2', clouds=.7)
k = (T - 12.9) / 8.; E3, L3_ = (mix(-.15, .15, k), mix(-3.35, -3.05, k), mix(1.50, 1.62, k)), (mix(-.05, .05, k), 2.5, mix(-.02, .06, k)); MM = 23
V = View((E3[0] + WX, 0, -(E3[1] + WY)), (L3_[0] + WX, 0, -(L3_[1] + WY)), MM); lay(V, T, grass=.75, flowers=.9)
# ---- under the water
rocks = [mat('rock%d' % i, rough=.55, wet=True, bump=(9, .55), make=lambda n, a=a, b=b: n.ramp(n.noise(n('TexCoord').outputs['Object'], 3.4, 6.), [(.32, lin(a)), (.68, lin(b))])) for i, (a, b) in enumerate([('#6f6a62', '#b6ab98'), ('#8a7460', '#d9c3a3'), ('#5d6a6b', '#a3b0a8'), ('#94705c', '#e0b69a')])]
kinds = [stone_mesh(rocks[i % 4], i, u(.45, .75), 3) for i in range(12)]
for i in range(1900):
    x, y = u(-7, 7), u(-3.5, 6.2); s = u(.02, .07) if i % 9 else u(.09, .24); z = bed(x, y)
    if z < -.02 and hyp(x, y - 1.6) < 6: put(R.choice(kinds), (x, y, z + s * .12), (u(-.2, .2), u(-.2, .2), u(0, 6.3)), s)
weed = mat('weed', lin('#4d8a35'), .5, thin=.4, wet=True)
for i in range(150):
    x, y = u(-6, 6), u(-1, 5.6); z = bed(x, y)
    if z > -.35 or noise.noise(Vector((x * .5, y * .5, 5))) < .12: continue
    P = []
    for j in range(7): a = u(0, 6.3); L = u(.18, .5); w = u(.008, .016); P.append(moved(grid(1, 7, lambda p, v: (((p - .5) * w * 2 * (1 - v * .8), .16 * v * v + .02 * sin(v * 6 + T * 1.2 + i), L * v), (1, 1, 1)))[:3], Matrix.Rotation(a, 4, 'Z')))
    p, f, k = join(P); put(mesh('weed', p, f, weed), (x, y, z))
DX, DY = .45, .35  # where the drops fall
# ---- the skin of the water, pads, lilies
w_ = surface(size=PO['r'] + 1.2, calm=.55, rings=[(.15 + WX, .9 + WY, 9.4, .5), (DX + WX, DY + WY, 14.6, .8), (DX + WX, DY + WY, 15.75, .7)]); w_.location = (PO['x'], -PO['z'], WATER)
vc = lambda n: n('VertexColor', layer_name='col').outputs[0]
pm = mat('padm', spec=.12, rough=.6, thin=.12, coat=.08, bump=(26, .10), make=vc); pads = [pad_mesh(pm, i) for i in range(5)]
lm = mat('lilym', rough=.42, thin=.62, sheen=.2, make=vc); lil = [lily_mesh(lm, i, o, *k) for i, (o, k) in enumerate([(1., ('#fffafc', '#f493c4')), (.86, ('#fffafc', '#f3b4d8')), (.55, ('#fff0f6', '#ea78b4')), (1., ('#fffdf4', '#fbe9c4'))])]
bead = bpy.data.materials.new('bead'); bead.use_nodes = True; n = Net(bead.node_tree); n('OutputMaterial', {'Surface': n('MixShader', {0: n('LightPath').outputs['Is Shadow Ray'], 1: n('BsdfGlass', {'Color': (1, 1, 1), 'IOR': 1.33, 'Roughness': 0.}), 2: n('BsdfTransparent', {'Color': (1.1, 1.1, 1.1)})})}); drop = stone_mesh(bead, 3, .62, 3)
def pad(x, y, s, a, tilt=0.):
    z = .006 + .004 * sin(T * 1.1 + x * 3 + y); o = put(R.choice(pads), (x, y, z), (.02 * sin(T + x) + tilt, .02 * cos(T * .9 + y), a), s)
    for i in range(int(3 + s * 14)):
        r, b = s * u(.15, .85), u(0, 6.3); k = u(.004, .013) * (1.5 if i == 0 else 1); put(drop, (x + r * cos(b), y + r * sin(b), z + k * .4 + .008), (0, 0, u(0, 6)), k)
for x, y, s, a in [(-1.55, -.55, .30, .4), (-1.05, -.10, .22, 2.), (-2.0, .15, .26, 4.), (-1.55, .62, .19, 1.), (1.75, .25, .28, 3.4), (2.25, .75, .24, .5), (1.62, .98, .17, 5.), (2.6, .15, .22, 2.2), (.95, 3.0, .24, 1.2), (1.45, 3.35, .28, 3.), (.55, 3.5, .2, 5.), (-2.3, 2.6, .28, .2), (-2.8, 3.2, .30, 2.6), (-1.9, 3.2, .22, 4.2), (-3.4, 2.5, .25, 1.5), (3.3, 2.6, .28, .8), (3.9, 3.1, .3, 4.), (2.9, 3.4, .2, 2.), (-.6, 4.4, .24, 3.), (-1.2, 4.8, .26, 1.), (.1, 4.9, .25, 5.5), (2.2, 4.7, .27, .4), (3.1, 4.9, .3, 2.), (2.45, -.35, .27, 1.), (2.95, -.05, .21, 3.), (-2.75, .55, .24, 5.), (-2.45, 1.3, .2, 2.), (.2, 3.9, .21, .4), (2.05, 1.7, .22, 4.4), (2.5, 1.95, .26, .3), (-3.6, 4.5, .3, 3.3)]: pad(x, y, s, a)
for x, y, s, i, a in [(-1.28, -.42, .165, 0, .3), (2.02, .50, .155, 1, 1.), (1.12, 3.22, .16, 0, 2.), (-2.55, 2.95, .17, 3, .4), (3.55, 2.86, .17, 1, 3.), (-.85, 4.62, .17, 2, 1.), (2.66, 4.8, .17, 0, 1.), (-1.72, .36, .10, 2, 2.), (2.7, -.22, .15, 0, 1.), (2.28, 1.84, .14, 3, .5)]: put(lil[i], (x, y, .035 + .004 * sin(T + x)), (.12 * sin(x * 7), .12 * cos(y * 5), a), s)
# ---- koi: each swims on a bow of its own
finm = mat('fin', lin('#ffd9c2'), .3, thin=.62, wet=True, make=lambda n: n.col(1., vc(n), lin('#ffcbaa'), 'MULTIPLY'))
for i, (x, y, z, s, a, sp, tu, col) in enumerate([(-.45, .55, -.16, .74, -.95, .22, .10, ('#fff4ea', '#ee4a16', .50, 1.)), (.62, 1.05, -.20, .68, .75, .20, -.12, ('#fff6ea', '#f58a1c', .42, 5.)), (-.75, 1.85, -.22, .62, -2.0, .18, .10, ('#ffe9d0', '#f7a21f', .36, 9.)), (.35, 2.35, -.22, .66, -1.35, .16, .12, ('#fffaf2', '#e8380f', .52, 13.)), (1.65, 1.95, -.26, .55, 2.3, .2, -.1, ('#fff2e4', '#2b2622', .56, 3.))]):
    m = koi_paint('koi%d' % i, *col); t = T - 16.; b, f = koi_mesh(m, finm, 1.05 * sin(T * 2.6 + i * 1.9), phase=T * 2.6 + i * 1.9 - 1.); an = a + tu * t; h = an + pi / 2; px, py = x + cos(h) * sp * t, y + sin(h) * sp * t
    for d in (b, f): put(d, (px, py, z), (0, 0, an), s)
# ---- the bank: stones with moss and reed at the edge of the water
moss = mat('moss', rough=.95, bump=(40, .9), sheen=.4, make=lambda n: n.col(n.math('MULTIPLY', n('SeparateXYZ', {0: n('NewGeometry').outputs['Normal']}).outputs[2], n.math('MULTIPLY', n.noise(n('TexCoord').outputs['Object'], 2.6, 5.), 2.1), clamp=True), n.ramp(n.noise(n('TexCoord').outputs['Object'], 5., 6.), [(.3, lin('#7b746a')), (.7, lin('#bfb39d'))]), n.ramp(n.noise(n('TexCoord').outputs['Object'], 9., 4.), [(.3, lin('#5b8a28')), (.7, lin('#b3d04e'))])))
big = [stone_mesh(moss, 40 + i, u(.55, .8), 4) for i in range(6)]; gm = mat('reed', rough=.45, thin=.5, make=tone_by_object); reed = [blades(gm, 16, .45, 1.05, .010, .07, .28, 20 + i) for i in range(4)]
for i in range(74):
    a = i / 74 * 2 * pi + u(-.03, .03); r = PO['r'] - u(-.12, .35); x, y = r * sin(a), 1.6 + r * cos(a); s = u(.10, .34)
    if y < -1.2: continue
    put(R.choice(big), (x, y, max(-.05, bed(x, y)) + s * .1), (u(-.2, .2), u(-.2, .2), u(0, 6)), s)
    if nz(a * 2.2, 3, 9) > .05: put(R.choice(reed), (x * .97, y * .97, max(-.2, bed(x, y))), (.04 * sin(T * 1.3 + x), .03 * sin(T + y), u(0, 6.3)), u(.7, 1.1))
# ---- before the lens: a twig, with drops that hang and fall
lf = mat('twig', rough=.3, thin=.55, coat=.3, make=vc); Z0 = E3[2]
def big_leaf(L, tone): a, b = lin(tone), lin('#d6e58a'); return mesh('big', *(lambda g: (g[0], g[1], lf, True, g[2]))(grid(12, 18, lambda s, v: (((s - .5) * L * .62 * sin(pi * clamp(v * .93 + .05)) ** .8, L * v, abs(s - .5) * L * .26 - .30 * L * v * v + .006 * sin(v * 40 - abs(s - .5) * 26) * L), mixc(a, b, clamp(.18 + max(0, 1 - abs(s - .5) * 30) * .8 + max(0, sin(v * 40 - abs(s - .5) * 26) - .86) * 2.5))))))
bl_ = [big_leaf(1., c) for c in ('#4f8d28', '#6ba232', '#83b53c')]
for i in range(9): k = i / 8; put(bl_[i % 3], (-1.42 + .84 * k, -1.95 + .10 * sin(i * 2.3), Z0 + .03 - .10 * k + .10 * sin(i * 1.7) * (1 - k) + .008 * sin(T * 1.4 + i)), (-.25 + .35 * sin(i * 2.1), .3 * sin(i * 1.3), -1.5 + .8 * sin(i * 2.9)), .27 - .07 * k)
for t0 in (14.6, 15.75, 16.18):  # the second it reaches the water
    h = 4.9 * (t0 - T) ** 2 if T < t0 else -1
    if 0 < h < 1.2: put(drop, (DX, DY, h + .012), (0, 0, 0), (.017, .017, .030))
    q = T - t0
    if 0 < q < .34:  # the crown it throws up
        for i in range(11): a = i * .571; put(drop, (DX + (.03 + .34 * q) * cos(a), DY + (.03 + .34 * q) * sin(a), max(.004, 1.25 * q - 4.2 * q * q)), (0, 0, 0), .0075 * (1 - q))
        put(drop, (DX, DY, .10 * sin(q / .34 * pi)), (0, 0, 0), (.012, .012, .035))
o = lens(tuple(a + b for a, b in zip(E3, (WX, WY, WATER))), tuple(a + b for a, b in zip(L3_, (WX, WY, WATER))), MM, focus=3.9, stop=1.6)
r = float(sys.argv[5]) if len(sys.argv) > 5 else 99; front(.15 + WX, .9 + WY, WATER, r, 1.1); at(T); import time; t0 = time.time(); shoot(OUT, sun=SUN, expo=1.6, haze=(9., 62., .42), ray=.9, night=1 - ease((r - 5) / 12)); print('seconds', round(time.time() - t0, 1))
