# Film 2, recorded: our own garden, as in the game (land.cjs takes the models and the places out of it), with real grass, leaves and flowers. The game's x, y, z are x, -y, z here: the gate at y -23, the house at y 8, the pond at 17, -5.
import json, os
from stage import *
from water import petal
LAND = os.environ.get('FILM2_LAND', '/tmp/land'); D = json.load(open(os.path.join(LAND, 'land.json'))); PO = D['pond']; WATER = PO['y']; hyp = math.hypot; ALPHA = __import__('PIL.Image').Image.open(os.path.join(LAND, 'haunt.webp')).getchannel('A')
HILLS = [(PO['x'], PO['z'], PO['r'] + 2.6, -.95), (-30, 14, 13, 1.7), (33, -20, 14, 1.9), (-28, -26, 12, 1.4), (28, 24, 10, 1.1)]
inland = lambda x, z: min(hyp(x - a, z - b) - r for a, b, r in D['land'])
nz = lambda x, y, s=0.: noise.noise(Vector((x, y, s)))
def top(x, z):  # as in the game; the pond has a bed
    y = sum(h * ease(1 - hyp(x - a, z - b) / r) for a, b, r, h in HILLS); d = inland(x, z); y -= min(9, d * d * .02) if d > 0 else 0; p = hyp(x - PO['x'], z - PO['z']) / PO['r']; return y - 1.35 * ease((1.0 - p) / .55) + .05 * nz(x * .8, z * .8, 4) * clamp(p * 2 - 1)
way = lambda z: 1.1 * sin(z * .16) * ease((22 - z) / 10) * ease((z + 4) / 9)
path = lambda x, z: 0. if z < -5 or z > 46 else ease((1.55 + .25 * sin(z * 1.7) - abs(x - way(z))) / .7)
house = lambda x, z: abs(x) < 16.6 and -28 < z < -6.4
drift = lambda x, z: .5 + .5 * sin(x * .23 + 1.7 * sin(z * .15)) * cos(z * .21 + 1.3 * sin(x * .11))
free = lambda x, z, e=.3: inland(x, z) < -.5 and not house(x, z) and hyp(x - PO['x'], z - PO['z']) > PO['r'] + e and path(x, z) < .3
MOVE = []  # everything that moves in the wind or the air: f(T)
def swing(o, x, z, k=.05, k2=0.):  # a plant sways round the way it stands
    a, b = o.rotation_euler.x, o.rotation_euler.y
    def f(T): o.rotation_euler.x = a + k * (sin(T * 1.5 + x * .5 + z * .3) + .5 * sin(T * 2.7 + x * 1.3)); o.rotation_euler.y = b + k2 * (sin(T * 1.7 + z * .5 + x * .3) + .5 * sin(T * 2.9 + z * 1.3)) if k2 else b
    MOVE.append(f)
def move(T):
    for f in MOVE: f(T)
L3 = lambda x, z, h=0.: (x, -z, top(x, z) + h)
vc = lambda n: n('VertexColor', layer_name='col').outputs[0]; per = lambda n: n('ObjectInfo').outputs['Random']; mixc = lambda a, b, k: tuple(mix(x, y, k) for x, y in zip(a, b))

class View:  # what the lens sees, with a little more round it: nothing is planted outside
    def __init__(s, eye, to, mm, wide=1.25): s.e = Vector((eye[0], -eye[2])); d = Vector((to[0], -to[2])) - s.e; s.d = d.normalized(); s.k = 18. / mm * wide
    def sees(s, x, z): v = Vector((x, -z)) - s.e; f = v.dot(s.d); return f > -1.5 and abs(v.x * s.d.y - v.y * s.d.x) < f * s.k + 2.2
    def far(s, x, z): return hyp(x - s.e.x, -z - s.e.y)

def game_mat(name, bark=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = Net(m.node_tree); im = n('TexImage', {'Vector': n('UVMap')}); im.image = bpy.data.images.load(os.path.join(LAND, 'haunt.webp'), check_existing=True); c = im.outputs['Color']; q = n('VertexColor', layer_name='q'); r = n('SeparateColor', {0: q.outputs['Color']}); g3 = n('NewGeometry').outputs['Position']
    lum = n('RGBToBW', {0: c}).outputs[0]
    if bark: c = n.ramp(n.math('ADD', n.math('MULTIPLY', lum, 1.6), n.math('MULTIPLY', n.noise(n('VectorMath', {0: g3, 1: (6, 6, 1.1)}, operation='MULTIPLY').outputs[0], 1.6, 6.), .55)), [(.25, lin('#3b2a1e')), (.75, lin('#a88663'))]); up = n('SeparateXYZ', {0: n('NewGeometry').outputs['Normal']}).outputs[2]; c = n.col(n.math('MULTIPLY', n.math('SUBTRACT', n.math('ADD', n.math('MULTIPLY', up, .55), n.noise(g3, 2.2, 4.)), .62), 4., clamp=True), c, lin('#7d9a3a'))
    else: c = n('HueSaturation', {'Saturation': 1.08, 'Value': 2.35, 'Color': c}).outputs[0]; c = n.col(.35, c, n.ramp(n.noise(g3, 1.3, 5.), [(.3, (.62, .60, .58)), (.7, (1.25, 1.2, 1.12))]), 'MULTIPLY')
    c, k = awake(n, c); glass = n.math('GREATER_THAN', q.outputs['Alpha'], .503) if not bark else 0.; gl2 = n.math('MULTIPLY', glass, n.math('LESS_THAN', r.outputs[2], n.math('ADD', r.outputs[1], .002))) if not bark else 0.
    raw = n('SeparateColor', {0: im.outputs['Color']}); lamp = n.math('MULTIPLY', n.math('MULTIPLY', n.math('SUBTRACT', raw.outputs[0], .55), 5., clamp=True), n.math('LESS_THAN', raw.outputs[2], .26)); glow = n.math('ADD', n.math('MULTIPLY', lamp, 2.4), n.math('MULTIPLY', gl2, n.math('MULTIPLY', n.math('SUBTRACT', n.noise(g3, .33, 1.), .40), 3.2, clamp=True)))
    b = n('BsdfPrincipled', {'Emission Color': (1., .66, .30), 'Emission Strength': n.math('MULTIPLY', k, glow), 'Base Color': n.col(gl2, c, (.02, .035, .05)), 'Roughness': n.math('SUBTRACT', .78, n.math('MULTIPLY', gl2, .72)), 'Normal': n('Bump', {'Strength': n.math('SUBTRACT', .55, n.math('MULTIPLY', gl2, .55)), 'Distance': .035, 'Height': n.math('ADD', lum, n.math('MULTIPLY', n.noise(g3, 26., 3.), .10))})}); a = im.outputs['Alpha']
    n('OutputMaterial', {'Surface': n('MixShader', {0: 1. if bark else n.math('GREATER_THAN', a, .42), 1: n('BsdfTransparent'), 2: b})}); return m
def card(uv, t):  # a flat card with painted twigs: real leaves grow there now
    A = ALPHA; w, h = A.size; q = [(uv[i * 2] * w, uv[i * 2 + 1] * h) for i in t]; return any(A.getpixel((int(clamp(sum(a * p[0] for a, p in zip(b, q)), 0, w - 1)), int(clamp(sum(a * p[1] for a, p in zip(b, q)), 0, h - 1)))) < 108 for b in BARY)
BARY = [(i / 6, j / 6, 1 - (i + j) / 6) for i in range(7) for j in range(7 - i)]
def game_mesh(k, m):
    g = D['geo'][k]; s = D['at'][k][3] / 8192; p = g['p']; v = [(p[i] * s, -p[i + 2] * s, p[i + 1] * s) for i in range(0, len(p), 3)]; f = [tuple(g['i'][i:i + 3]) for i in range(0, len(g['i']), 3)]; f = [t for t in f if len(set(t)) == 3 and not (k.startswith('tree') and card(g['uv'], t))]; d = mesh(k, v, f, m, smooth=k.startswith('tree')); l = d.uv_layers.new(name='UVMap'); ix = [0] * len(d.loops); d.loops.foreach_get('vertex_index', ix); l.data.foreach_set('uv', [x for i in ix for x in (g['uv'][i * 2], 1 - g['uv'][i * 2 + 1])]); a = d.color_attributes.new('q', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', g['q']); return d

# ---- small things that are planted by the thousand
def blades(m, n, h0, h1, w, spread, bend, seed, lo='#4a7a20', hi='#bcd45c', seg=5):
    Q = random.Random(seed); P = []; lo, hi = lin(lo), lin(hi)
    for i in range(n):
        a, h = Q.uniform(0, 6.3), Q.uniform(h0, h1); b = Q.uniform(.15, 1.) * bend * h; W = w * Q.uniform(.7, 1.25); s = Q.uniform(.72, 1.22)
        P.append(moved(grid(2, seg, lambda p, v: (((p - .5) * 2 * W * (1 - v ** 2.2), b * v * v + abs(p - .5) * W * .8, h * v * (1 - .18 * v * b / h)), tuple(s * x for x in mixc(lo, hi, v ** 1.2))))[:3], Matrix.Translation((Q.gauss(0, spread), Q.gauss(0, spread), 0)) @ Matrix.Rotation(a, 4, 'Z')))
    v, f, c = join(P); return mesh('blades', v, f, m, col=c)
def stem(h, r=.004, lean=.0, col='#5d8a2c'): c = lin(col); return grid(5, 4, lambda u, v: ((r * cos(u * 2 * pi) + lean * v * v, r * sin(u * 2 * pi), h * v), c))[:3]
def leaf(L, W, col, fold=.3, droop=.25): c = lin(col); return grid(2, 5, lambda s, v: (((s - .5) * 2 * W * sin(pi * clamp(v * .92 + .06)), L * v, abs(s - .5) * 2 * W * fold - droop * L * v * v), mixc(c, lin('#c3d36a'), .25 * v)))[:3]
def head(at, n, L, W, tilt, a, b, eye=None, er=.25, cup=.4, lean=(0, 0)):  # an open flower: n petals round a heart
    M = Matrix.Translation(at) @ Euler((lean[0], lean[1], 0)).to_matrix().to_4x4(); P = [moved(petal(L, L * W, cup, .05, lin(a), lin(b), 4, 5), M @ Matrix.Rotation(i / n * 2 * pi + .1 * sin(i * 5), 4, 'Z') @ Matrix.Translation((0, L * er * .6, 0)) @ Matrix.Rotation(tilt + .10 * sin(i * 3), 4, 'X')) for i in range(n)]
    if eye: e0, e1 = lin(eye[0]), lin(eye[1]); P.append(moved(grid(12, 4, lambda u, v: ((L * er * v * cos(u * 6.2832), L * er * v * sin(u * 6.2832), L * er * .7 * (1 - v * v)), mixc(e1, e0, v)))[:3], M))
    return P
def flower(kind, m, seed=0):  # metres, foot at 0
    Q = random.Random(seed); P = []; u = Q.uniform
    if kind == 'daisy':
        for i in range(3): h = u(.20, .38); x, y, l = u(-.07, .07), u(-.07, .07), u(-.04, .04); P += [moved(q, Matrix.Translation((x, y, 0))) for q in [stem(h, .0022, l)] + head((l, 0, h), 15, .030, .19, .10 + u(0, .25), '#ffffff', '#fffaf4', ('#d98a0c', '#ffce2b'), .34, .3, (u(-.6, .1), u(-.4, .4)))]
    elif kind == 'buttercup':
        for i in range(4): h = u(.18, .34); x, y, l = u(-.08, .08), u(-.08, .08), u(-.05, .05); P += [moved(q, Matrix.Translation((x, y, 0))) for q in [stem(h, .002, l)] + head((l, 0, h), 5, .021, .52, .75, '#ffb800', '#ffe04a', ('#c98a00', '#ffd21c'), .3, .9, (u(-.5, .2), u(-.4, .4)))]
    elif kind == 'corn':
        for i in range(3): h = u(.28, .46); x, y, l = u(-.07, .07), u(-.07, .07), u(-.05, .05); P += [moved(q, Matrix.Translation((x, y, 0))) for q in [stem(h, .0025, l, '#7f9a63')] + head((l, 0, h), 9, .030, .34, .42, '#5a55e0', '#86a4ff', None, .2, .8, (u(-.5, .1), u(-.4, .4))) + head((l, 0, h + .003), 6, .016, .3, 1.0, '#7a2fc0', '#b067f0', None, .1, .5)]
    elif kind == 'lupin':
        for i in range(2):
            h = u(.55, .85); x, y = u(-.06, .06), u(-.06, .06); a, b = [('#6a3fd0', '#c9a5ff'), ('#e2558f', '#ffc2d8'), ('#4a56d8', '#a8bcff')][seed % 3]; P.append(moved(stem(h, .004), Matrix.Translation((x, y, 0))))
            for j in range(96):  # rings of small bells, thinner and paler to the tip
                k = (j // 8) / 12; an = j * .7854 + (j // 8) * .39 + Q.uniform(-.1, .1); r = .034 * (1 - k) ** .8 + .003; z = h * (.42 + .58 * k ** .92); q = Q.uniform(.75, 1.25); top_ = lin('#cfe0a0') if k > .85 else lin(b)
                P.append(moved(petal(.030 * (1.12 - .75 * k), .0125 * (1.1 - .6 * k), .5, .5, tuple(q * w for w in lin(a)), tuple(q * w for w in top_), 3, 4), Matrix.Translation((x + r * .25 * cos(an), y + r * .25 * sin(an), z)) @ Matrix.Rotation(an, 4, 'Z') @ Matrix.Rotation(-.15 + 1.0 * k, 4, 'X')))
            for j in range(5):
                an = j * 1.3 + u(0, 1); z = h * (.08 + .07 * j)
                for w in range(7): P.append(moved(leaf(.09, .011, '#4d8a35', .4, .3), Matrix.Translation((x + .09 * cos(an), y + .09 * sin(an), z + .06)) @ Matrix.Rotation(w * .9, 4, 'Z') @ Matrix.Rotation(.25, 4, 'X')))
    elif kind == 'rose':  # a low wild rose
        for i in range(7): a = i * .9; r = u(.06, .22); h = u(.22, .48); P += head((r * cos(a), r * sin(a), h), 5, .038, .52, .35, '#ffd9e4', '#f58fb2', ('#e0a01a', '#ffe06a'), .28, .7, (u(-.7, .2), u(-.6, .6)))
        for i in range(60): a, r, h = u(0, 6.3), .27 * u(0, 1) ** .5, u(.03, .44); P.append(moved(leaf(u(.05, .075), .019, '#3f7a2c'), Matrix.Translation((r * cos(a), r * sin(a), h)) @ Euler((u(-.6, .5), u(-.5, .5), u(0, 6.3))).to_matrix().to_4x4()))
    elif kind == 'poppy':
        for i in range(2): h = u(.32, .5); x, y, l = u(-.08, .08), u(-.08, .08), u(-.06, .06); P += [moved(q, Matrix.Translation((x, y, 0))) for q in [stem(h, .0025, l)] + head((l, 0, h), 5, .044, .62, .55, '#ff8a3c', '#ff6a55', ('#54320e', '#f0c040'), .2, 1., (u(-.6, .1), u(-.4, .4)))]
    if kind != 'rose':
        for i in range(7): a = u(0, 6.3); P.append(moved(leaf(u(.07, .13), .010, '#4f8a2e', .4, .5), Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, .01, .01)) @ Matrix.Rotation(u(.6, 1.2), 4, 'X')))
    v, f, c = join(P); return mesh(kind, v, f, m, col=c)
def spray(m, seed, n=46, L=(.07, .13), size=.24, blossom=False):  # the end of a twig, full of leaves with a fold, or of blossom
    Q = random.Random(seed); P = []; u = Q.uniform
    for i in range(n):
        p = Vector((Q.gauss(0, size), Q.gauss(0, size), Q.gauss(0, size * .62)))
        if blossom and i % 4: P += head(p, 5, u(.026, .036) * 1.5, .5, .4, '#f6a9c4', mixh('#fffafb', '#ffdde8', u(0, 1)), None, .16, .7, (u(-1.2, 1.2), u(-1.2, 1.2)))
        else: l = u(*L); P.append(moved(leaf(l, l * .31, ['#4f8322', '#6f9c2b', '#93b53a'][i % 3] if not blossom else '#9a7a3a', .5, .22), Matrix.Translation(p) @ Euler((u(-1.1, .5), u(-.7, .7), u(0, 6.3))).to_matrix().to_4x4()))
    v, f, c = join(P); return mesh('spray', v, f, m, col=c)
def mixh(a, b, k): c = [round(mix(int(a[i:i + 2], 16), int(b[i:i + 2], 16), k)) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(c)
def tone_by_object(n): c = vc(n); r = per(n); return n('HueSaturation', {'Hue': n.math('ADD', .485, n.math('MULTIPLY', r, .03)), 'Saturation': 1.05, 'Value': n.math('ADD', .74, n.math('MULTIPLY', r, .55)), 'Color': c}).outputs[0]

def lay(V, T=0., seed=5, grass=1., flowers=1., leaves=1., house_on=True, wind=1., skip=None, kinds=None):
    """V: what the lens sees (View). T: the second, for the wind"""
    R = random.Random(seed); u = R.uniform; bend = lambda *a: 0.
    LEVEL[0] = WATER; pos = lambda n: n('NewGeometry').outputs['Position']
    def soil(n): earth = n.col(n('SeparateColor', {0: vc(n)}).outputs[0], n.ramp(n.noise(pos(n), 1.4, 6.), [(.3, lin('#4f7424')), (.7, lin('#86a63a'))]), n.ramp(n.noise(pos(n), 3.5, 7.), [(.3, lin('#a98c62')), (.7, lin('#e3cfa4'))])); return n.col(n.math('MULTIPLY', n.math('SUBTRACT', WATER + .06, n('SeparateXYZ', {0: pos(n)}).outputs[2]), 12., clamp=True), earth, n.ramp(n.noise(pos(n), 2.2, 5.), [(.3, lin('#c4b088')), (.7, lin('#f6e8c4'))]))
    lawn = mat('lawn', rough=.95, bump=(30, .6), wet=True, make=soil)
    N = 230; v, q, c, _ = grid(N, N, lambda a, b: ((mix(-75, 75, a), mix(-60, 90, b), top(mix(-75, 75, a), -mix(-60, 90, b))), (path(mix(-75, 75, a), -mix(-60, 90, b)),) * 3)); put(mesh('ground', v, q, lawn, col=c))
    st, bk = game_mat('stone'), game_mat('bark', True)
    if house_on: a = D['at']['ext']; put(game_mesh('ext', st), (a[0], -a[2], a[1]))
    g = D['gate']; put(game_mesh('gate', st), (g['x'], -g['z'], 0)); fe = game_mesh('fence', st); la = game_mesh('stonelamp', st)
    for f in D['fence']: put(fe, (f['x'], -f['z'], 0))
    for i, (x, z) in enumerate(D['stones']): put(la, L3(x, z), (0, 0, i * 1.7))
    lm = mat('leaf', rough=.42, thin=.5, spec=.35, make=tone_by_object); bm = mat('blossom', rough=.5, thin=.5, make=tone_by_object); gm = mat('grass', rough=.5, thin=.48, spec=.25, make=tone_by_object); fm = mat('flowers', rough=.5, thin=.42, spec=.2, make=vc)
    green = [spray(lm, i, 60) for i in range(6)]; pink = [spray(bm, 20 + i, 40, blossom=True) for i in range(5)]; tm = {k: game_mesh(k, bk) for k in ('tree_a', 'tree_b')}
    for i, (k, x, z, yaw, s) in enumerate(D['grove']):  # the trees of the game, in blossom where they are in the game
        if skip and skip(k, x, z): continue
        near = V.sees(x, z) or V.sees(x - 4, z) or V.sees(x + 4, z); y0 = top(x, z); put(tm[k], (x, -z, y0), (0, 0, yaw), s)
        if not near: continue
        d = V.far(x, z); P = pink if D['pink'][i] else green; Q = random.Random(i); c, w = cos(yaw), sin(yaw); per_tip = max(3, int((26 if d < 30 else 15) * leaves))
        for t in D['tips'][k[-1]]:
            X, Z, Y = x + (t[0] * c + t[2] * w) * s, z + (t[2] * c - t[0] * w) * s, y0 + t[1] * s
            for j in range(per_tip): r = 1.05 * s * Q.random() ** .45; a, h = Q.uniform(0, 6.3), Q.uniform(-1, 1); o = put(Q.choice(P), (X + r * cos(a) * (1 - h * h) ** .5, -Z + r * sin(a) * (1 - h * h) ** .5, Y + r * h * .75), (Q.uniform(-.5, .5) + bend(X, Z), Q.uniform(-.5, .5), Q.uniform(0, 6.3)), Q.uniform(.95, 1.55) * s * (1.25 if d > 30 else 1.)); swing(o, X, Z, .06 * wind, .04 * wind)
    tuft = [blades(gm, 46, .10, .34, .0050, .13, .75, i) for i in range(7)]; tall = [blades(gm, 30, .25, .55, .0048, .12, .6, 30 + i, '#578426', '#d3dc7c') for i in range(4)]; wide = [blades(gm, 40, .12, .36, .011, .24, .7, 50 + i, seg=3) for i in range(5)]
    def spots(n, near, far):  # places in front of the lens, as many near as far on the picture
        o = 0; e, dd = V.e, V.d
        for _ in range(n * 6):
            f = near + (far - near) * R.random() ** 1.35; s = u(-1, 1) * (f * V.k + 1.5); x, z = e.x + dd.x * f - dd.y * s, -(e.y + dd.y * f + dd.x * s)
            if free(x, z, -.1): yield x, z, f; o += 1
            if o >= n: return
    for x, z, f in spots(int(21000 * grass), .6, 17): k = .75 + .55 * nz(x * .5, z * .5, 3); swing(put(R.choice(tall if nz(x * .35, z * .35, 8) > .22 else tuft), L3(x, z, -.015), (bend(x, z), bend(z, x, .03), u(0, 6.3)), k * u(.75, 1.25)), x, z, .07 * wind, .04 * wind)
    for x, z, f in spots(int(24000 * grass), 14, 62): put(R.choice(wide), L3(x, z, -.02), (bend(x, z), 0, u(0, 6.3)), u(.8, 1.4) * (.8 + .4 * nz(x * .4, z * .4, 3)))
    K = {k: [flower(k, fm, i) for i in range(3)] for k in ('daisy', 'buttercup', 'corn', 'lupin', 'rose', 'poppy')}
    def kind(x, z): a, b = nz(x * .16, z * .16, 21), nz(x * .22, z * .22, 47); w = [('daisy', .9 + a), ('buttercup', .55 - a * 1.6), ('corn', .5 + b * 1.8), ('lupin', .30 - b * 1.7), ('rose', .22 + a * b * 6), ('poppy', .25 - a * 1.1)]; w = [(k, max(0, q)) for k, q in w]; t = u(0, sum(q for _, q in w)); 
    def pick(x, z):
        a, b = nz(x * .16, z * .16, 21), nz(x * .22, z * .22, 47); w = [('daisy', .8 + a), ('buttercup', .45 - a * 1.8), ('corn', .45 + b * 2.), ('lupin', .30 - b * 2.), ('rose', .14 + a * 1.1), ('poppy', .22 - a * 1.2)]; w = [(k, max(0, q) ** 1.6) for k, q in w if not kinds or k in kinds]; t = u(0, sum(q for _, q in w))
        for k, q in w:
            t -= q
            if t <= 0: return k
        return kinds[0] if kinds else 'daisy'
    for x, z, f in list(spots(int(3600 * flowers), .9, 20)) + list(spots(int(5200 * flowers), 14, 58)):
        if nz(x * .45, z * .45, 60) < -.16: continue
        k = pick(x, z); k = 'daisy' if k == 'lupin' and hyp(x - 12, z - 11) < 9 else k; swing(put(K[k][R.randrange(3)], L3(x, z, -.01), (bend(x, z, .06), bend(z, x, .04), u(0, 6.3)), u(.85, 1.3) * (1.0 if f < 14 else 1.35 if f < 28 else 1.8)), x, z, .07 * wind, .05 * wind)
    return R

def petals(n, box, T, m, seed=3, size=.035, fall=.28):  # blossom leaves in the air: box = (x0, x1, y0, y1, z0, z1) of the game
    Q = random.Random(seed); v, q, c = petal(1., .42, .8, .25, lin('#ffc3d6'), lin('#fff0f4'), 4, 5); d = mesh('petal', v, q, m, col=c); x0, x1, y0, y1, z0, z1 = box
    for i in range(n):
        def f(T, o=put(d), a=Q.random(), b=Q.random(), c=Q.random(), s=Q.uniform(.7, 1.3), w=Q.uniform(0, 6.3)): y = y1 - ((y1 - y0) * b + fall * s * T) % (y1 - y0); x = x0 + ((x1 - x0) * a + .35 * T * s) % (x1 - x0) + .25 * sin(T * 1.3 + w); z = mix(z0, z1, c); k = min(1., (y - y0) * 4, (y1 - y) * 4, (x - x0 + .25) * 4, (x1 + .25 - x) * 4); o.location = (x, -z, y); o.rotation_euler = (T * 1.7 * s + w, T * 1.1 + w * 2, w * 3); o.scale = (size * s * max(.001, k),) * 3
        f(T); MOVE.append(f)
def butterflies(n, at, T, seed=8, size=.075, cols=(('#ff9a2e', '#ffd36a'), ('#5c8dff', '#c4d8ff'), ('#ffffff', '#fff1c8'))):  # at(i, T) -> x, y, z of the game
    m = mat('wing', rough=.5, thin=.5, night=False, make=vc)
    for i in range(n):
        a, b = map(lin, cols[i % len(cols)])
        for s in (1, -1):
            parts = []
            for L, W, an in ((1., .55, .75), (.72, .50, 2.0)): v, q, c = petal(L, W, .1, 0, a, b, 5, 7); M = Matrix.Rotation(-s * an, 4, 'Z'); parts.append(moved((v, q, [tuple(k * (.12 if (j // 6) >= 7 or j % 6 in (0, 5) else 1) for k in e) for j, e in enumerate(c)]), M))
            v, q, c = join(parts)
            def f(T, o=put(mesh('fly', v, q, m, col=c)), i=i, s=s): x, y, z = at(i, T); w = .25 + .95 * abs(sin(T * 11 + i * 2.1)); o.matrix_world = Matrix.Translation((x, -z, y)) @ Euler((.5 * sin(i), .3, i * 2.2 + .6 * sin(T + i))).to_matrix().to_4x4() @ Matrix.Rotation(-s * w, 4, 'Y') @ Matrix.Scale(size, 4)
            f(T); MOVE.append(f)
