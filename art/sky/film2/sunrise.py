# Film 2, recorded: the pond at sunrise, 40 cm above the water: dark wood, burning rims, sparkles, she small on the far bank. python sunrise.py <out.png> <second> <folder with her.png, glow.png> [samples] [scale]
import sys, time; import garden as G; from garden import *; from water import *; import flora, flora_close, numpy as np; from PIL import Image
A = sys.argv + [None] * 6; OUT, T, HER, N, SC = A[1], float(A[2]), A[3], int(A[4] or 12), float(A[5] or .25); t0 = time.time()
S = begin(samples=N, scale=SC); R = random.Random(11); u = R.uniform; LEVEL[0] = WATER; px, py = PO['x'], -PO['z']
AZ = -95; OFF = 11.; EYE = (px + 4.9, py - 1.2, WATER + .40); MM = 38; rad = math.radians; way2 = lambda az, d: (EYE[0] + d * sin(rad(az + OFF)), EYE[1] + d * cos(rad(az + OFF)))  # a place, seen from the lens
SA, SE = -98., 12.5; SUN = light(elev=SE, az=SA + OFF, power=8.5, warm='#ffdcaa', sky=.75, soft=.9, top='#1f62d0', low='#ffd9a6', ground='#16352f', clouds=.4); S.cycles.transparent_max_bounces = 40
q = way2(AZ, 10); LOOK = (q[0], q[1], EYE[2] + 10 * math.tan(rad(3.6))); V = View((EYE[0], 0, -EYE[1]), (LOOK[0], 0, -LOOK[1]), MM, 1.35)
lay(V, T, grass=1., flowers=.45, kinds=('daisy', 'lupin'))
for o in bpy.data.objects:  # what stands in the way of the sun lets it through
    x, y = o.location.x - EYE[0], o.location.y - EYE[1]; o.location.z > .7 and o.data.name[:5] in ('tree_', 'spray') and abs((math.degrees(math.atan2(x, y)) - SA - OFF + 180) % 360 - 180) < 17 and setattr(o, 'visible_shadow', False)
# ---- the wood: dark masses that stand before the sun, with a gap where it breaks through
oak = [flora.tree('oak', i).data for i in range(3)] + [flora.tree('old', 1).data]; bl = [flora.tree('blossom', i, rich=.6).data for i in range(2)]
def tree_at(az, d, s, k): x, y = way2(az, d); o = put(k, (x, y, top(x, -y) - .05), (0, 0, u(0, 6.3)), s); o.visible_shadow = abs(az - SA) > 15  # the light of the sun comes through where the trees leave a gap
for az, d, s in [(-128, 14, 1.05), (-121, 17.5, 1.2), (-113.5, 15.5, 1.0), (-107.5, 21, 1.2), (-87, 21, 1.15), (-84, 19, 1.0), (-66.5, 14, 1.05), (-61, 19, 1.2), (-124, 25, 1.5), (-116, 28, 1.6), (-109, 31, 1.7), (-91.5, 36, 1.4), (-86, 30, 1.6), (-65, 30, 1.5)]: tree_at(az, d, s, R.choice(oak))
for az, d, s in [(-117.5, 13.2, .8), (-86, 15.5, .8)]: tree_at(az, d, s, bl[int(d) % 2])
for i in range(70):  # far hills of trees, only shape
    az = u(-135, -52); d = u(56, 80); x, y = way2(az, d); o = put(R.choice(oak), (x, y, max(-3, top(x, -y)) - 1.), (0, 0, u(0, 6.3)), u(1.1, 1.7) * (.62 if abs(az - SA) < 8 else 1)); o.visible_shadow = False
# ---- water, bed, bank
w_ = surface(size=PO['r'] + 1.2, calm=.85, glint=0., blue=.5, deep=(.002, .13, .36), rings=[(way2(-97, 2.6)[0], way2(-97, 2.6)[1], T - 1.1, .8)]); w_.location = (px, py, WATER)
rock = [mat('rock%d' % i, rough=.5, wet=True, bump=(9, .55), make=lambda n, a=a, b=b: n.ramp(n.noise(n('TexCoord').outputs['Object'], 3.4, 6.), [(.32, lin(a)), (.68, lin(b))])) for i, (a, b) in enumerate([('#5d6a6b', '#a3b0a8'), ('#6f6a62', '#b6ab98'), ('#8a7460', '#d9c3a3')])]
sm = [stone_mesh(rock[i % 3], i, u(.45, .75), 3) for i in range(9)]; moss = [stone_mesh(flora.mossy(), 40 + i, u(.55, .8), 4) for i in range(6)]
for i in range(1500):
    r, a = PO['r'] * u(0, 1) ** .5, u(0, 6.3); x, y = px + r * cos(a), py + r * sin(a); s = u(.03, .08) if i % 8 else u(.1, .26); z = top(x, -y); z < WATER - .04 and put(R.choice(sm), (x, y, z + s * .1), (u(-.2, .2), u(-.2, .2), u(0, 6.3)), s)
gm = mat('reed', rough=.45, thin=.6, make=tone_by_object); reed = [blades(gm, 15, .5, 1.15, .009, .08, .30, 20 + i, '#3d6a22', '#b9d25a') for i in range(4)]
for i in range(110):
    a = i / 110 * 2 * pi + u(-.03, .03); r = PO['r'] - u(-.15, .35); x, y = px + r * cos(a), py + r * sin(a); s = u(.10, .36)
    if hyp(x - EYE[0], y - EYE[1]) < 2.2: continue
    put(R.choice(moss), (x, y, max(WATER - .05, top(x, -y)) + s * .1), (u(-.2, .2), u(-.2, .2), u(0, 6)), s)
    if nz(a * 2.4, 3, 9) > -.02: put(R.choice(reed), (px + (r - .1) * cos(a), py + (r - .1) * sin(a), WATER - .1), (.04 * sin(T * 1.3 + x), .03 * sin(T + y), u(0, 6.3)), u(.7, 1.1))
pm = mat('padm', spec=.3, rough=.4, thin=.35, make=vc); pads = [pad_mesh(pm, i) for i in range(5)]; lm = mat('lilym', rough=.42, thin=.7, sheen=.2, make=vc); lil = [lily_mesh(lm, i, o, *k) for i, (o, k) in enumerate([(1., ('#fff2ea', '#f58fbf')), (.8, ('#fff2ea', '#f3a6cc')), (.55, ('#fff0f0', '#ea78b4'))])]
for az, d, s, f in [(-108, 1.9, .24, 0), (-112.5, 2.3, .27, None), (-104.5, 2.75, .2, None), (-113, 3.3, .26, 1), (-81, 2.5, .25, None), (-77.5, 2.15, .22, 2), (-83, 3.5, .24, 1), (-78, 4.1, .27, None), (-74, 3.6, .25, None), (-107, 5.2, .27, None), (-111, 5.8, .3, 0), (-103, 6.6, .26, None), (-86, 6.2, .28, None), (-82, 7., .3, 0), (-79, 6.4, .27, None), (-90, 8.2, .28, 1), (-105, 8.3, .3, 0), (-100, 8.8, .27, None), (-94.5, 5.4, .22, None)]:
    x, y = way2(az, d); put(R.choice(pads), (x, y, WATER + .012), (u(-.02, .02), u(-.02, .02), u(0, 6.3)), s)
    if f is not None: put(lil[f], (x + s * .3, y + s * .5, WATER + .05), (u(-.15, .15), u(-.15, .15), u(0, 6)), s * .62)
# ---- before the lens, far out of focus: reed left, blossom right above, flowers at the lower edge
near = lambda az, d, h: (*way2(az, d), WATER + h)
for i in range(4): put(R.choice(reed), near(u(-125, -121.5), u(.75, 1.5), -.12), (u(-.1, .1), u(-.1, .1), u(0, 6)), u(.75, 1.05))
for i in range(2): put(R.choice(reed), near(u(-71, -67), u(.9, 1.5), -.12), (u(-.1, .1), u(-.1, .1), u(0, 6)), u(.6, .8))
bm = mat('hang', rough=.5, thin=.6, make=vc); sp = [spray(bm, 60 + i, 30, size=.10, blossom=True) for i in range(4)]
for i in range(9): k = i / 8; put(R.choice(sp), near(mix(-122, -112, k), .95 + .1 * u(-1, 1), .72 - .10 * sin(k * 1.6) + u(-.04, .04)), (u(-.6, .6), u(-.6, .6), u(0, 6)), u(.42, .7))
fm = mat('fl', rough=.5, thin=.5, make=vc); fl = [flower(k, fm, i) for i, k in enumerate(['rose', 'daisy', 'rose'])]
for i in range(6): put(fl[i % 3], near(-119 + 2.2 * i, .62, -.22 + .03 * (i % 3)), (u(-.2, .2), u(-.2, .2), u(0, 6)), .8)
# ---- leaves that burn: boughs against the sun, over the water
lm2 = mat('burn', rough=.4, thin=.72, make=lambda n: n.col(.75, vc(n), (.34, .62, .05))); lv = [spray(lm2, 80 + i, 46, L=(.05, .10), size=.17) for i in range(5)]; tw = mat('tw', lin('#2a1d16'), .8)
for a0, d0, h0, a1, d1, h1, n_ in [(-118, 5.2, 2.05, -103.5, 4.6, 1.42, 26), (-116, 6.2, 2.7, -99, 5.6, 2.12, 30), (-108, 5., 2.45, -90, 5.2, 2.10, 30), (-76, 6., 2.6, -88, 5.6, 1.95, 22)]:
    for i in range(n_): k = i / (n_ - 1); p = near(mix(a0, a1, k) + u(-.7, .7), mix(d0, d1, k) + u(-.2, .2), mix(h0, h1, k * k) + u(-.12, .12)); put(R.choice(lv), p, (u(-.6, .6), u(-.6, .6), u(0, 6)), u(.7, 1.2) * (1.15 - .5 * k))
# ---- circles of light: drops in the air and suns on the waves, close by and out of focus
spark = bpy.data.materials.new('spark'); spark.use_nodes = True; n = Net(spark.node_tree); n('OutputMaterial', {'Surface': n('Emission', {'Color': (1., .80, .48), 'Strength': n.math('MULTIPLY', per(n), 150.)})}); bit = stone_mesh(spark, 3, 1., 1)
for i in range(520):  # on the water, in the road of the sun
    d = .8 + 9.2 * u(0, 1) ** 1.1; az = SA + R.gauss(0, 3.2 + 8 / d); put(bit, near(az, d, .008), (0, 0, 0), u(.0011, .0026) * (.5 + .20 * d))
for i in range(46): put(bit, near(u(-122, -70), u(.6, 2.6), u(.05, .8)), (0, 0, 0), u(.0006, .0012))
# ---- mist: thin veils that stand over the water and between the trees
def veil(d, h, z, much, col, seed):
    m = bpy.data.materials.new('veil'); m.use_nodes = True; n = Net(m.node_tree); uv = n('UVMap').outputs[0]; q = n('SeparateXYZ', {0: uv}).outputs[1]; x = n('SeparateXYZ', {0: uv}).outputs[0]; g = n('NewGeometry').outputs['Position']; c = n.noise(n('VectorMath', {0: g, 1: (.35, .35, 1.3)}, operation='MULTIPLY').outputs[0], 1., 4., .55, seed + T * .05)
    k = n.math('MULTIPLY', n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1., q, clamp=True), 1.8), n.math('MULTIPLY', q, 9., clamp=True)), n.math('MULTIPLY', n.math('SUBTRACT', c, .30, clamp=True), 2.4 * much), clamp=True); n('OutputMaterial', {'Surface': n('MixShader', {0: k, 1: n('BsdfTransparent'), 2: n('Emission', {'Color': n.col(n.math('POWER', n.math('MAXIMUM', n('VectorMath', {0: n('NewGeometry').outputs['Incoming'], 1: tuple(-SUN)}, operation='DOT_PRODUCT').outputs['Value'], 0.), 30.), (.06, .20, .34), tuple(1.7 * v for v in col)), 'Strength': 1.})})})
    a, b = way2(AZ - 52, d / cos(rad(52)) ** .5), way2(AZ + 52, d / cos(rad(52)) ** .5); me = mesh('veil', [(*a, z), (*b, z), (*b, z + h), (*a, z + h)], [(0, 1, 2, 3)], m, smooth=False); l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', p) for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; o = put(me); o.visible_shadow = False
for d, h, much, c in [(7.5, .35, .3, (1.6, 1.0, .5)), (13.2, 1.3, .4, (1.8, 1.1, .5)), (18, 2.4, .45, (2., 1.25, .6)), (26, 4., .5, (2.2, 1.4, .7)), (38, 7, .6, (2.4, 1.6, .9))]: veil(d, h, WATER - .02 if d < 10 else -.2, much, c, d)
# ---- she: a picture on a plane, dark against the light, with the sun on her edge and in her wings
h = np.asarray(Image.open(HER + '/her.png').convert('RGBA'), np.float32) / 255; g = np.asarray(Image.open(HER + '/glow.png').convert('RGB'), np.float32) / 255; al = h[..., 3]; import grade; yy = np.mgrid[0:len(al), 0:len(al)][0] / len(al)
wing = np.clip((h[..., 2] - np.maximum(h[..., 1], .0) - .10) * 5, 0, 1) * np.clip((h[..., 2] - .30) * 4, 0, 1); rim = np.clip(al - np.roll(grade.blur(al, 3.), (5, 6), (0, 1)), 0, 1) * 2.2; c = h[..., :3] ** 2.2; dark = c * np.array((.62, .55, .60)); lit = c * np.array((1.05, 1.0, 1.65)); c = dark * (1 - wing[..., None]) + lit * wing[..., None] + np.clip(rim, 0, 1)[..., None] * np.array((2.6, 1.5, .62)) * (1 - .6 * wing[..., None]) * np.clip(1.25 - yy, .3, 1)[..., None]
im = bpy.data.images.new('her', al.shape[1], al.shape[0], alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([c, al])[::-1].astype(np.float32).ravel()); im.pack() if False else None
m = bpy.data.materials.new('her'); m.use_nodes = True; n = Net(m.node_tree); x = n('TexImage', {'Vector': n('UVMap').outputs[0]}); x.image = im; n('OutputMaterial', {'Surface': n('MixShader', {0: x.outputs['Alpha'], 1: n('BsdfTransparent'), 2: n('Emission', {'Color': x.outputs['Color'], 'Strength': .8})})})
HA, HD = -89.6, 10.4; hx, hy = way2(HA, HD); W2 = 9 * math.tan(rad(9.5)); hz = top(hx, -hy) + 1.10; sx, sy = cos(rad(HA + OFF)) * W2, -sin(rad(HA + OFF)) * W2; me = mesh('her', [(hx - sx, hy - sy, hz - W2), (hx + sx, hy + sy, hz - W2), (hx + sx, hy + sy, hz + W2), (hx - sx, hy - sy, hz + W2)], [(0, 1, 2, 3)], m, smooth=False); l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', p) for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; put(me)
gm2 = mat('feet', rough=.5, thin=.55, make=tone_by_object); tu = [blades(gm2, 40, .14, .40, .0050, .12, .7, 90 + i) for i in range(4)]; da = [flower('daisy', fm, 30 + i) for i in range(3)]
for i in range(46): x, y = way2(HA + u(-3.4, 3.4), HD - u(.12, .55)); put(R.choice(tu if i % 3 else da), (x, y, top(x, -y) - .01), (u(-.1, .1), u(-.1, .1), u(0, 6)), u(.75, 1.05))  # she stands in the grass
lens(EYE, LOOK, MM, focus=9.6, stop=.85); front(0, 0, 0, 999); at(T); print('built', round(time.time() - t0, 1), len(bpy.data.objects), flush=True); t0 = time.time()
shoot(OUT, sun=SUN, haze=(9., 90., .16), hazecol=(1., .78, .50), expo=1.2, ray=.6, sat=1.14, bloom=.18)
p = np.asarray(Image.open(OUT).convert('RGB'), np.float32) / 255; r_, g_, b_ = p[..., 0], p[..., 1], p[..., 2]; lime = np.clip((np.minimum(r_, g_) - b_) * 1.6, 0, 1) * np.clip((g_ - r_) * 9 + .55, 0, 1) * np.clip((.97 - g_) * 6, 0, 1); pink = np.clip((r_ - np.maximum(g_, b_)) * 2.4, 0, 1) * np.clip((b_ - g_) * 8 + 1., 0, 1)  # families of colour: greens go from lime to leaf, blossom from salmon to rose
p = np.stack([r_ * (1 - .20 * lime), g_ * (1 - .07 * lime) - .02 * pink, b_ + .05 * lime + .30 * pink * (r_ - b_)], -1); Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT); print('seconds', round(time.time() - t0, 1))
