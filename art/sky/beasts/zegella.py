"""ECHO ISLES - Zegella, the slug with a jade seal on her back, and Pagodella, who carries a jade pagoda with twelve little bells.
Made from nothing: how that works is on top of _raw.py, the bones on top of kit.py. The sole is a second root bone (`foot`): it stays flat
on the ground whatever the body above it does. The eyes ride on the stalks (ear_l2)."""
from _raw import cKDTree, hang, make, noise, np, part, raw, smooth, unit
def frame(at, up): up = unit(np.array(up, float)); a = unit(np.cross(up, [.02, .05, 1])); return np.array(at, float), np.stack([a, up, np.cross(a, up)])
corner = lambda w, n: (np.abs(np.cos(w*2*np.pi))**n+np.abs(np.sin(w*2*np.pi))**n)**(-1/n)          # a square instead of a circle: 1 in the middle of a side
sharp = lambda w, n=9: np.clip((corner(w, n)-1)/(2**(.5-1/n)-1), 0, 1)
def colours(b, skin, deep, light):
    b.skin('skin', skin, deep=deep, light=light, brush=.10, grain=24, shade=.62); b.skin('jade', '#93CDB0', deep='#4C8C78', light='#DDF8E6', brush=.08, grain=9, shade=.55, edge=.55); b.skin('red', '#B4262A', deep='#6A1420', light='#E0604A', brush=.12, grain=18, shade=.45, edge=.35)
    b.skin('cord', '#C4262A', deep='#7A1420', light='#FF8A70', brush=.14, grain=40); b.skin('gold', '#D9A23A', deep='#8A5420', light='#FFF0A6', brush=.06, shade=.6, edge=1)
def paint(b, low, front, chin, blush, at):
    """Cream below and in front, the red sole, warm cheeks."""
    edge = lambda p: low+.012*np.sin(p[:, 2]*17+1)+.008*np.sin(p[:, 2]*39)+(noise(p, 30)-.5)*.02
    def cream(p, n, q):
        f = np.clip(smooth(n[:, 2]+(noise(p, 26)-.5)*.22, .34, .50)*(p[:, 2] > front)*(1-smooth(p[:, 1]-.10*np.abs(p[:, 0])+(noise(p, 30)-.5)*.02, chin-.012, chin+.012)), 0, 1); return np.maximum(f, 1-smooth(p[:, 1]-edge(p)-.5*low*smooth(p[:, 2], front-.12, front+.08), -.006, .010))
    b.patch(cream, '#F6E3BE', on='flesh'); b.patch(lambda p, n, q: smooth(p[:, 1]-edge(p), -.030, -.004)*(1-smooth(p[:, 1]-edge(p), .0, .02))*(p[:, 2] < front+.02), '#FFF4D6', on='flesh', much=.5)
    b.patch(lambda p, n, q: 1-smooth(p[:, 1]-.006*np.sin(p[:, 2]*23+2), .022, .030), '#B92A26', on='flesh')
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)*[1, 1, 1]-at)/[.052, .046, .07], axis=1), .35, 1.25), blush, on='flesh', much=.85)
def carved(b, on, at, up, half, y, strokes, wide, colour='#5FA08A'):
    """Lines cut into the four sides of a block: a dark groove with a light edge under it. strokes: lists of (-1..1, -1..1) on a side."""
    o, M = frame(at, up); more = lambda s: np.stack([np.interp(np.linspace(0, 1, 300), np.linspace(0, 1, len(s)), np.array(s)[:, i]) for i in (0, 1)], 1); T = cKDTree(np.concatenate([more(s) for s in strokes])*[half, (y[1]-y[0])/2])
    def far(p, dy=0): q = (p-o) @ M.T; u = np.where(np.abs(q[:, 0]) > np.abs(q[:, 2]), q[:, 2]*np.sign(q[:, 0]), q[:, 0]); return T.query(np.c_[u, q[:, 1]-(y[0]+y[1])/2+dy])[0]
    side = lambda n: np.abs(n @ M[1]) < .6
    b.patch(lambda p, n, q: (1-smooth(far(p, wide*.9), wide*.5, wide*1.2))*side(n), '#F2FFF4', on=on, much=.75); b.patch(lambda p, n, q: (1-smooth(far(p), wide*.6, wide*1.15))*side(n), colour, on=on, much=.9)
def scroll(x, y, r, turn=1.6, start=0, way=1, tail=()):
    """A curl from the inside out, then off along its tail."""
    a = np.linspace(0, turn*2*np.pi, 26); k = r*(.16+.84*a/a[-1]); return [(x+way*c*np.cos(t+start), y+c*np.sin(t+start)*1.0) for c, t in zip(k, a)]+[*tail]
def veins(b, on, seed=0):
    b.patch(lambda p, n, q: smooth(noise(p+seed, np.array([6., 5, 6]))+.35*noise(p+seed+3, 17), .74, 1.0), '#74B296', on=on, much=.75); b.patch(lambda p, n, q: smooth(noise(p+seed+7, np.array([7., 4, 7])), .60, .86), '#E4F4E4', on=on, much=.7); b.patch(lambda p, n, q: 1-smooth(np.abs(noise(p+seed+1, 8)-.5), .008, .022), '#F4FFF6', on=on, much=.4)
# ---------------------------------------------------------------- young
UP = (0, 1, -.13); AT = (0, .205, -.165)
def young(b):
    colours(b, '#E58E78', '#A84A50', '#FFD6BC'); o, M = frame(AT, UP); W = lambda x, y, z: o+np.array([x, y, z]) @ M
    b.limb([(0, .030, -.60), (0, .060, -.42), (0, .095, -.16), (0, .11, .06), (0, .11, .20)], [.028, .085, .15, .165, .165], 'skin', .06); b.limb([(0, .015, -.60), (0, .020, -.40), (0, .022, -.12), (0, .022, .20)], [.040, .130, .195, .195], 'skin', .04, flat=.32)
    b.limb([(0, .13, .16), (0, .24, .215), (0, .35, .25)], [.17, .145, .140], 'skin', .06); b.ball((0, .385, .262), (.158, .138, .140), 'skin', .06); b.ball((.085, .355, .30), (.075, .07, .075), 'skin', .05, both=True)
    b.limb([(.062, .47, .255), (.082, .545, .262), (.100, .61, .268)], [.040, .030, .040], 'skin', .045, both=True); b.ball((.107, .655, .262), .090, 'skin', .03, both=True); b.eye((.110, .656, .285), .0825, (.20, .03, 1), iris='#5A2C86', pupil='#120A20', ring='#2A1046', white='#FFFBF2', size=.84, dot=.66)
    paint(b, .085, .08, .318, '#F4714E', np.array([.112, .372, .335]))
    b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.044, (p[:, 1]-.352)/.046), .92, 1.05))*(p[:, 1] < .352+.10*p[:, 0]**2/.05)*(p[:, 2] > .3), '#5E1420', on='flesh'); b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.027, (p[:, 1]-.318)/.016), .85, 1.1))*(p[:, 2] > .3), '#EF7F78', on='flesh')
    b.line([(.062, .366, .37), (.040, .353, .39), (0, .350, .40), (-.040, .353, .39), (-.062, .366, .37)], .0075, '#6A2028')
    b.spots('skin', 30, .011, '#FFD9C4', 4, lambda p, n: (p[:, 1] > .10) & (n[:, 1] > .1) & (p[:, 1] < .55), much=.6); b.spots('skin', 22, .018, '#CF6A5E', 9, lambda p, n: (p[:, 2] < .16) & (p[:, 1] > .10), much=.45)
    sq = lambda w, t: corner(w, 9)
    b.lathe('base', [(0, -.045), (.195, -.045), (.212, -.035), (.216, 0), (.212, .030), (.198, .040), (0, .040)], 'red', o, UP, n=48, more=4, wave=sq)
    b.lathe('seal', [(0, .035), (.180, .035), (.196, .055), (.203, .15), (.206, .30), (.204, .405), (.192, .432), (.168, .446), (0, .455)], 'jade', o, UP, n=56, more=2, wave=sq); veins(b, ['seal', 'knob']); H = .206
    carved(b, 'seal', o, UP, H, (.05, .44), [scroll(-.28, -.05, .46, 1.7, .3, 1, [(.30, -.32), (.62, -.10), (.84, -.38)]), scroll(.42, .34, .27, 1.4, 2.6, -1, [(.0, .52), (-.30, .66), (-.72, .60)]), [(-.86, -.52), (-.55, -.70), (-.15, -.62), (.25, -.72), (.80, -.62)], [(-.82, .30), (-.70, .46), (-.80, .62)]], .0085)
    b.patch(lambda p, n, q: smooth((p-o) @ M[1], .395, .425)*.8, '#E6FAEA', on='seal', much=.6)
    b.lathe('knob', [(0, .44), (.092, .44), (.100, .452), (.094, .468), (0, .47)], 'jade', o, UP, n=24, more=1); b.tube('knob', [W(-.058, .455, 0), W(-.062, .520, 0), W(-.040, .565, 0), W(0, .582, 0), W(.040, .565, 0), W(.062, .520, 0), W(.058, .455, 0)], [.037, .035, .034, .034, .034, .035, .037], 'jade', 12, 2, flat=1.35)
    b.tube('cord', [W(.0, .492, .056), W(0, .520, .0), W(0, .512, -.07), W(0, .478, -.17), W(.004, .455, -.235), W(.004, .37, -.268), W(.004, .315, -.272)], [.0135, .013, .013, .013, .013, .012, .012], 'cord', 8, 3); b.lathe('cord', [(0, -.022), (.022, -.012), (.024, .008), (0, .022)], 'cord', W(0, .497, .062), UP, n=10, more=1, fine=True)
    t = W(.004, .30, -.275); b.lathe('tassel', [(0, .022), (.022, .014), (.026, 0), (.018, -.014), (.026, -.026), (.040, -.075), (.050, -.135), (0, -.130)], 'cord', t, (0, 1, .02), n=16, more=2, wave=lambda w, t: 1+.09*np.sin(w*2*np.pi*8)*(t > .5)); b.patch(lambda p, n, q: smooth(np.sin(q[:, 0]*2*np.pi*9), .55, .9)*(q[:, 1] > .45), '#7E1420', on='tassel', much=.7); b.patch(lambda p, n, q: (np.abs(q[:, 1]-.36) < .05)*1., '#E8B24A', on='tassel')
# ---------------------------------------------------------------- grown
UPB = (0, 1, -.035); ATB = (0, .225, -.185); TIERS = ((.385, .395, .145, .245, .060), (.545, .150, .120, .212, .052), (.695, .140, .098, .180, .050))
BELLS = [(j, sx, sz) for j in range(3) for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1))]; HALF = (.222, .196, .170); EAVE = (.247, .387, .518)
def roof(b, name, at, up, r0, r1, y0, y1, lift, thick, skin, n=56):
    """A square roof with a soft hollow slope and corners that curl up."""
    o, M = frame(at, up); V, F, Q = [], [], []; top = [(t, 0) for t in np.linspace(0, 1, 8)]+[(1.0, .5), (.985, 1), (.8, 1), (.45, 1)]; m = len(top)
    for j, (t, d) in enumerate(top):
        for i in range(n+1): w = i/n; c = sharp(w)**1.6; r = (r0+(r1-r0)*t)*corner(w, 9)*(1+.05*c*t**3); y = y1+(y0-y1)*(1-t)**1.75+lift*c*t**3-thick*d; a = w*2*np.pi; V.append(o+np.array([r*np.cos(a), y, r*np.sin(a)]) @ M); Q.append((w, j/(m-1)))
    for j in range(m-1):
        for i in range(n): x = j*(n+1)+i; F += [[x, x+n+1, x+1], [x+1, x+n+1, x+n+2]]
    b.piece(name, V, F, Q, skin)
    def rows(p, n_, q): v = (p-o) @ M.T; u = np.where(np.abs(v[:, 0]) > np.abs(v[:, 2]), v[:, 2], v[:, 0]); return u
    b.patch(lambda p, n_, q: smooth(np.cos(rows(p, n_, q)*2*np.pi/.030), .35, .9)*(q[:, 1] < .60), '#5FA48C', on=name, much=.62); b.patch(lambda p, n_, q: smooth(-np.cos(rows(p, n_, q)*2*np.pi/.030), .5, .95)*(q[:, 1] < .60), '#E2F6E6', on=name, much=.55)
    b.patch(lambda p, n_, q: smooth(q[:, 1], .56, .62)*(1-smooth(q[:, 1], .80, .86)), '#D6F2DE', on=name, much=.85); b.patch(lambda p, n_, q: smooth(sharp(q[:, 0]), .80, .96)*(q[:, 1] < .62), '#DDF5E2', on=name, much=.7)
def corner_at(j, sx, sz): o, M = frame(ATB, UPB); h = HALF[j]*.985; return o+np.array([sx*h, EAVE[j]+.020, sz*h]) @ M
def grown(b):
    colours(b, '#7E6C94', '#473C66', '#C9B4DA'); o, M = frame(ATB, UPB); W = lambda x, y, z: o+np.array([x, y, z]) @ M; sq = lambda w, t: corner(w, 11)
    b.limb([(0, .026, -.60), (0, .055, -.44), (0, .100, -.20), (0, .115, .04), (0, .115, .17)], [.024, .070, .130, .145, .145], 'skin', .06); b.limb([(0, .013, -.61), (0, .018, -.42), (0, .020, -.12), (0, .020, .17)], [.032, .105, .165, .168], 'skin', .04, flat=.32)
    b.limb([(0, .13, .12), (0, .25, .165), (0, .36, .195), (0, .42, .20)], [.150, .128, .116, .114], 'skin', .06); b.ball((0, .430, .205), (.124, .112, .114), 'skin', .06); b.ball((.066, .400, .235), (.060, .056, .058), 'skin', .05, both=True)
    b.limb([(.045, .505, .195), (.060, .575, .200), (.072, .625, .203)], [.030, .023, .030], 'skin', .035, both=True); b.ball((.078, .668, .198), .066, 'skin', .025, both=True); b.eye((.080, .669, .215), .0605, (.22, .02, 1), iris='#5A2C86', pupil='#120A20', ring='#2A1046', white='#FFFBF2', size=.84, dot=.66)
    paint(b, .080, .06, .372, '#F0835A', np.array([.088, .412, .272]))
    b.line([(.062, .408, .28), (.040, .392, .305), (0, .386, .316), (-.040, .392, .305), (-.062, .408, .28)], .0065, '#5A2230')
    b.spots('skin', 46, .010, '#C3B0D6', 4, lambda p, n: (p[:, 1] > .11) & (n[:, 1] > .0) & (p[:, 1] < .52), much=.65); b.spots('skin', 26, .020, '#5C4C7C', 9, lambda p, n: (p[:, 2] < .12) & (p[:, 1] > .10), much=.5)
    b.lathe('base', [(0, -.055), (.170, -.055), (.186, -.045), (.190, -.010), (.186, .018), (.172, .026), (0, .026)], 'red', o, UPB, n=48, more=4, wave=sq)
    b.lathe('tower', [(0, .02), (.150, .02), (.153, .03), (.150, .235), (0, .24)], 'jade', o, UPB, n=48, more=2, wave=sq, soft=False); carved(b, 'tower', o, UPB, .151, (.03, .225), [[(-.84, -.84), (.84, -.84), (.84, .84), (-.84, .84), (-.84, -.84)], scroll(-.24, .02, .46, 1.6, .4, 1, [(.30, -.42), (.62, -.30)]), scroll(.42, .18, .25, 1.3, 2.4, -1, [(.05, .55), (-.4, .62)])], .0062)
    for name, r, y in (('floor2', .124, (.285, .380)), ('floor3', .102, (.425, .512))):
        b.lathe(name, [(0, y[0]), (r, y[0]), (r, y[1]), (0, y[1])], 'jade', o, UPB, n=44, more=3, wave=sq, soft=False); b.lathe('band', [(0, y[0]-.004), (r+.020, y[0]-.004), (r+.024, y[0]+.006), (r+.020, y[0]+.020), (0, y[0]+.022)], 'red', o, UPB, n=44, more=1, wave=sq)
        def arch(p, n, q, y=y): v = (p-o) @ M.T; u = np.abs(np.where(np.abs(v[:, 0]) > np.abs(v[:, 2]), v[:, 2], v[:, 0])); h = v[:, 1]-y[0]-.022; return u, h
        def door(p, n, q, f=arch): u, h = f(p, n, q); d = np.where(h < .030, u, np.hypot(u, h-.030)); return (1-smooth(d, .017, .0195))*(np.abs(n @ M[1]) < .5)*(h > 0)
        def rim(p, n, q, f=arch): u, h = f(p, n, q); d = np.where(h < .030, u, np.hypot(u, h-.030)); return (1-smooth(d, .023, .026))*(np.abs(n @ M[1]) < .5)*(h > 0)
        b.patch(rim, '#EAFBEA', on=name, much=.9); b.patch(door, '#3E7466', on=name, much=.95); b.patch(lambda p, n, q, f=arch, r=r: (1-smooth(np.abs(f(p, n, q)[0]-r*.70), .003, .006))*(np.abs(n @ M[1]) < .5), '#6CA892', on=name, much=.7)
    roof(b, 'roof1', o, UPB, .118, HALF[0], .300, EAVE[0]-.012, .034, .017, 'jade'); roof(b, 'roof2', o, UPB, .096, HALF[1], .436, EAVE[1]-.012, .032, .016, 'jade'); roof(b, 'roof3', o, UPB, .016, HALF[2], .632, EAVE[2]-.012, .034, .016, 'jade'); veins(b, ['tower', 'floor2', 'floor3'])
    b.lathe('top', [(0, .615), (.034, .615), (.040, .630), (.030, .640), (.026, .648), (.040, .668), (.036, .688), (.017, .698), (.016, .702), (.024, .716), (.018, .732), (.008, .740), (0, .752)], 'gold', o, UPB, n=16, more=1)
    for i, (j, sx, sz) in enumerate(BELLS): c = corner_at(j, sx, sz); k = .88 if j else 1; b.lathe(f'bell{i}', [(0, .004), (.0045, .002), (.0045, -.014), (.010, -.017), (.0165, -.028), (.0195, -.045), (.0275, -.058), (.0265, -.062), (0, -.056)], 'gold', c-np.array([0, .018, 0]), (0, 1, 0), n=10, more=1, fine=True) if k else 0
raw('zegella_a', young); raw('zegella_b', grown); hang('zegella_a', 'cord', ('x_shell', .72), ('x_cord', .60), ('x_cord', 0)); eye = lambda s, x, y: (lambda p, c: (p[:, 1] > y) & (p[:, 0]*s > x) & (p[:, 2] > .09)); jade = lambda form, *w: (lambda p, c: .55*part(form, *w)(p, c)+.20*part(form, 'flesh')(p, c))
make('zegella',
  a=dict(tall=.68, mid=-.06, lid='#DE8A74', near=5400, quality=80, shine=jade('zegella_a', 'seal', 'knob', 'base'), stiff={'x_shell': part('zegella_a', 'seal', 'knob', 'base'), 'x_cord': part('zegella_a', 'tassel'), 'ear_l2': eye(1, 0, .60), 'ear_r2': eye(-1, 0, .60)}, eye=(0, 0, 0), fat={'foot': .8, 'head': 1.2}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .13 -.12
    foot  -      0 .015 -.40    > 0 .015 .28
    chest hips   0 .17 .13
    neck  chest  0 .27 .21
    head  neck   0 .37 .25     > 0 .40 .36
    ear_l head   .066 .48 .255
    ear_l2 ear_l .098 .60 .265 > .108 .68 .265
    tail1 foot   0 .035 -.42
    tail2 tail1  0 .025 -.52   > 0 .02 -.62
    x_shell hips 0 .19 -.165   > 0 .66 -.225
    x_cord x_shell 0 .625 -.44 > 0 .36 -.48'''),
  b=dict(tall=1.55, mid=-.10, lid='#7B6992', near=6900, quality=74, shine=lambda p, c: jade('zegella_b', 'tower', 'floor2', 'floor3', 'roof1', 'roof2', 'roof3', 'base')(p, c)+.7*part('zegella_b', 'top', *[f'bell{i}' for i in range(12)])(p, c), stiff={'x_shell': part('zegella_b', 'tower', 'floor2', 'floor3', 'roof1', 'roof2', 'roof3', 'base', 'band', 'top'), 'ear_l2': eye(1, 0, .625), 'ear_r2': eye(-1, 0, .625)} | {f'x_bell{i}': part('zegella_b', f'bell{i}') for i in range(12)}, eye=(0, 0, 0), fat={'foot': .8, 'head': 1.2}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .13 -.14
    foot  -      0 .015 -.42    > 0 .015 .25
    chest hips   0 .18 .10
    neck  chest  0 .30 .17
    head  neck   0 .41 .20     > 0 .43 .29
    ear_l head   .048 .51 .197
    ear_l2 ear_l .070 .615 .202 > .08 .69 .202
    tail1 foot   0 .035 -.42
    tail2 tail1  0 .025 -.52   > 0 .02 -.62
    x_shell hips 0 .22 -.185   > 0 .90 -.21
'''+'\n'.join('    x_bell%d x_shell %.3f %.3f %.3f > %.3f %.3f %.3f' % (i, *corner_at(*q), *(corner_at(*q)-[0, .08, 0])) for i, q in enumerate(BELLS))))
