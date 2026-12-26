"""ECHO ISLES - Skerrok, the oldest animal of Ebbstone Coast: a sea reptile as long as a ship, low and broad on four sprawling legs. It slept so
long between the tides that the rock grew into it: six-sided columns of basalt stand in rows on its back, with moss, small pools and barnacles
on them, kelp hangs from its jaw and flanks, and its throat is an amber sac that fills with light before it calls the water."""
from _deep import CARE, known, make, mirror, noise, np, part, raw, smooth
S6 = lambda r, h: [(0, 0), (r, 0), (r, h-.012), (r*.90, h), (0, h-.006)]
# x, z, foot, height, half width, how far it leans outwards and back: highest over the shoulders, lower towards the tail
COLS = [(0, .10, .56, .30, .062, 0, .10), (0, -.03, .57, .37, .070, 0, .16), (0, -.17, .56, .31, .064, 0, .24), (0, -.31, .53, .24, .058, 0, .30), (0, -.44, .48, .18, .050, 0, .36), (0, -.56, .43, .13, .042, 0, .42)]
SIDE = [(.115, .04, .54, .25, .058, .22, .10), (.125, -.10, .54, .30, .062, .24, .18), (.120, -.24, .52, .23, .056, .24, .26), (.110, -.375, .48, .17, .050, .24, .32), (.095, -.50, .43, .12, .042, .24, .38),
        (.215, -.02, .48, .16, .050, .46, .12), (.225, -.16, .47, .19, .053, .48, .20), (.210, -.30, .45, .14, .047, .48, .28), (.185, -.43, .40, .10, .040, .48, .34), (.290, -.09, .40, .10, .042, .74, .16), (.285, -.23, .39, .10, .042, .74, .22)]
def column(b, x, z, y, h, r, out, bk):
    up = np.array([np.sin(out)*(1 if x > 0 else -1 if x < 0 else 0), np.cos(max(abs(out), bk)), -np.sin(bk)]); up /= np.linalg.norm(up)
    b.lathe('column', S6(r, h+.06), 'basalt', np.array([x, y, z])-up*.06, up, n=6, more=2, soft=False)
def kelp(b, name, at, long, wide, skin, sway, k):
    at = np.array(at, float)
    def f(u, v): q = (v-.5)*2; w = wide*np.sin(np.pi*min(1, .16+.80*u))**.6; return at+np.array([np.sin(u*3+k)*.022*sway+q*w*.55, -long*u, q*w*.75+np.cos(u*5+k*2)*.012])
    b.sheet(name, f, 7, 3, .010, skin)
def head(b):
    b.ball((0, .500, .565), (.158, .100, .150), 'hide', .06); b.limb([(0, .505, .60), (0, .478, .72), (0, .448, .825)], [.112, .096, .070], 'hide', .04, flat=.86); b.limb([(0, .565, .50), (0, .558, .62), (0, .520, .74)], [.062, .046, .026], 'hide', .03)
    b.limb([(.052, .552, .690), (.108, .588, .640), (.150, .592, .560), (.168, .560, .470)], [.020, .034, .038, .030], 'back', .014, both=True)     # a heavy brow
    b.eye((.119, .540, .640), .031, (.80, .06, .60), iris='#FFB63E', white='#F2C060', pupil='#1B1210', ring='#6B3A16', size=1.0, dot=.62, slit=.36)
    b.ball((.034, .492, .872), (.014, .010, .012), melt=.006, both=True, cut=True)
    b.tube('beak', [(0, .470, .880), (0, .425, .912), (0, .372, .900)], [.040, .030, .004], 'horn', 9, 4)                                              # one hook in the middle, as a snapping turtle has
    b.limb([(.118, .398, .520), (.122, .360, .610), (.092, .345, .735), (0, .340, .805)], [.046, .042, .036, .034], 'hide>belly', .02, both=True); b.ball((0, .352, .65), (.105, .028, .13), 'belly', .02); b.ball((0, .404, .66), (.108, .030, .150), 'mouth', .004)
    mirror(lambda f, m: [b.tube('tooth_l', [f(x, y, z), f(x*1.06, y+h*.55, z+.010), f(x*1.0, y+h, z+.002)], [r, r*.62, .001], 'horn', 6, 2) for x, y, z, h, r in ((.050, .362, .800, .062, .013), (.092, .366, .745, .094, .017), (.112, .374, .675, .064, .013), (.122, .384, .605, .050, .011))])
    mirror(lambda f, m: [b.tube('tooth_u', [f(x, y, z), f(x*1.05, y-h*.55, z+.006), f(x*1.02, y-h, z)], [r, r*.62, .001], 'horn', 6, 2) for x, y, z, h, r in ((.070, .438, .822, .050, .012), (.102, .436, .720, .058, .013), (.118, .442, .640, .046, .011))])
    # a fan of flat scales behind the jaw, laid back along the neck
    for i, (y, l, a) in enumerate(((.555, .165, .42), (.495, .200, .10), (.430, .175, -.26))):
        def g(u, v, y=y, l=l, a=a, m=1): q = (v-.5)*2; w = .050*(1-u)**.6+.006; return np.array([(.140+.085*np.sin(u*1.5)+.004*q)*m, y+np.sin(a)*l*u+q*w, .470-l*.86*u])
        for m in (1, -1): b.sheet('fan_l' if m > 0 else 'fan_r', lambda u, v, m=m, g=g: g(u, v, m=m), 6, 4, .016, 'back')
def grown(b):
    b.skin('hide', '#4C7472', deep='#1F3A45', light='#A9CDB4', brush=.15, grain=17, edge=.75, shade=.85); b.skin('back', '#37545B', deep='#172A35', light='#86A9A3', brush=.16, grain=15, edge=.7, shade=.85); b.skin('belly', '#D2C39C', deep='#8A7358', light='#FFF0CB', brush=.10, grain=26, edge=.5)
    b.skin('basalt', '#565A68', deep='#262834', light='#BCC1C4', brush=.12, grain=30, edge=.9); b.skin('horn', '#E3D3AC', deep='#8C7050', light='#FFF6DA', brush=.08); b.skin('claw', '#2E3038', deep='#14151B', light='#99A0A4', brush=.05)
    b.skin('amber', '#F6A02E', deep='#C65F18', light='#FFE79C', brush=.12, grain=14, edge=.6, shade=.45); b.skin('mouth', '#A84A3E', deep='#5C2229', light='#E89474', brush=.08); b.skin('kelp', '#6F8A35', deep='#35491F', light='#C6D672', brush=.14); b.skin('rust', '#9A6A2E', deep='#54351B', light='#DDB45E', brush=.14); b.skin('shell', '#E9DFCF', deep='#9C8B80', light='#FFFFFF', brush=.06)
    # the trunk: broad and low, carried just off the ground
    b.ball((0, .43, .07), (.265, .185, .235), 'hide', .06); b.ball((0, .42, -.16), (.285, .190, .260), 'hide', .10); b.ball((0, .39, -.42), (.225, .165, .220), 'hide', .10); b.ball((0, .520, -.10), (.190, .100, .340), 'back', .08); b.ball((0, .455, -.45), (.150, .110, .200), 'back', .07); b.ball((0, .295, -.12), (.205, .085, .340), 'belly', .07)
    b.limb([(0, .45, .20), (0, .475, .34), (0, .495, .47)], [.175, .145, .128], 'hide', .07); b.limb([(0, .56, .16), (0, .575, .32), (0, .575, .47)], [.080, .064, .050], 'back', .05)
    b.ball((0, .352, .365), (.108, .092, .135), 'amber', .035)                                                                                          # the sac under the throat
    # legs to the side, elbows out, broad feet
    b.limb([(.205, .430, .085), (.345, .400, .055), (.385, .225, .115), (.372, .075, .150)], [.125, .098, .078, .080], 'hide', .06, both=True); b.ball((.374, .046, .190), (.100, .050, .105), 'hide', .035, both=True); b.ball((.330, .440, .050), (.090, .070, .085), 'back', .05, both=True)
    b.limb([(.175, .385, -.430), (.310, .345, -.385), (.345, .190, -.480), (.330, .070, -.450)], [.125, .098, .070, .074], 'hide', .06, both=True); b.ball((.332, .043, -.410), (.090, .046, .098), 'hide', .035, both=True)
    for x, z, k in ((.374, .285, .058), (.332, -.322, .052)):
        for i in (-1.5, -.5, .5, 1.5): b.ball((x+i*k, .034, z-abs(i)*.020-.014), (.026, .032, .044), 'hide', .02, both=True); mirror(lambda f, m: b.tube('claw', [f(x+i*k, .042, z-abs(i)*.020+.010), f(x+i*k*1.10, .040, z+.045-abs(i)*.020), f(x+i*k*1.14, .006, z+.075-abs(i)*.020)], [.021, .016, .002], 'claw', 6, 2))
    # the tail is longer than the rest; it ends in a knot of rock
    b.limb([(0, .385, -.56), (0, .330, -.74), (0, .255, -.95), (0, .195, -1.17), (0, .180, -1.40), (0, .205, -1.56)], [.150, .122, .094, .070, .052, .046], 'hide', .07); b.limb([(0, .475, -.60), (0, .425, -.78), (0, .325, -1.00), (0, .240, -1.22)], [.060, .046, .036, .024], 'back', .035); b.limb([(0, .275, -.60), (0, .235, -.76), (0, .180, -.96), (0, .140, -1.17)], [.082, .066, .048, .034], 'belly', .04)
    head(b)
    for c in COLS: column(b, *c)
    for x, *c in SIDE: column(b, x, *c); column(b, -x, *c)
    for z, y, h, r in ((-.70, .395, .085, .034), (-.83, .345, .068, .029), (-.96, .295, .054, .025), (-1.09, .245, .044, .021)): b.lathe('tailstone', S6(r, h+.05), 'basalt', (0, y+.01, z), (0, .86, -.50), n=6, more=2, soft=False)
    for x, y, z, u, r, h in ((0, .215, -1.555, (0, .35, -1), .056, .105), (.050, .215, -1.530, (.75, .35, -.7), .042, .085), (-.050, .215, -1.530, (-.75, .35, -.7), .042, .085), (0, .235, -1.530, (0, 1, -.35), .044, .080), (.030, .180, -1.54, (.5, -.45, -.8), .036, .070), (-.030, .180, -1.54, (-.5, -.45, -.8), .036, .070)): b.lathe('knot', S6(r, h), 'basalt', (x, y, z), u, n=6, more=2, soft=False)
    # what the sea left on it
    for i, (x, z, l, w) in enumerate(((.075, .555, .165, .030), (.105, .490, .130, .026), (.035, .640, .125, .026), (0, .560, .19, .032), (-.040, .625, .135, .026), (-.080, .540, .160, .030), (-.108, .480, .120, .026))): kelp(b, 'beard', (x, .345, z), l, w, ('kelp', 'rust')[i % 2], 1, i)
    for i, (x, y, z, l, w) in enumerate(((.262, .405, -.05, .200, .034), (.282, .405, -.18, .235, .038), (.262, .385, -.30, .190, .032), (.215, .350, -.60, .001, .001))[:3]): mirror(lambda f, m: kelp(b, 'weed_l' if m > 0 else 'weed_r', f(x+.018, y, z), l, w, ('kelp', 'rust', 'kelp')[i], .8, i+m))
    R = np.random.default_rng(4)
    for i, (x, y, z) in enumerate(((.200, .545, .115), (.235, .515, .150), (.180, .575, .160), (-.205, .545, .125), (-.170, .580, .095), (.300, .455, .125), (-.310, .450, .110), (.145, .505, -.52), (-.150, .500, -.50), (.085, .445, -.70), (-.080, .400, -.82))):
        r = R.uniform(.015, .025); b.lathe('shell', [(0, 0), (r*1.2, 0), (r*.62, r*1.15), (r*.42, r*1.15), (r*.30, r*.5), (0, r*.5)], 'shell', (x, y, z), (x*2.2, 1, 0), n=7, more=1)
    top = lambda p, n, q: smooth(n[:, 1], .70, .90)
    b.patch(lambda p, n, q: top(p, n, q)*smooth(noise(p, 11), .36, .52), '#86AC58', on=('column', 'tailstone', 'knot'), much=.95); b.patch(lambda p, n, q: top(p, n, q)*smooth(noise(p+3, 7), .55, .64), '#6FD0CF', on='column', much=.95)   # moss, and here and there a pool
    b.patch(lambda p, n, q: smooth(noise(p, 14), .56, .72)*(1-smooth(p[:, 1], .30, .62)), '#7E8F6A', on='column', much=.6); b.patch(lambda p, n, q: smooth(noise(p, 17)*.6+noise(p, 34)*.4, .54, .64)*smooth(n[:, 1], -.2, .5), '#86AFA0', on='flesh', much=.45)
    b.patch(lambda p, n, q: smooth(-n[:, 1], .25, .85)*(p[:, 1] > .10), '#D8CBA6', on='flesh', much=.55); b.patch(lambda p, n, q: smooth(np.exp(-((p[:, 1]-.10)/.05)**2)*noise(p, 9), .30, .55), '#6E7B46', on='flesh', much=.55)
raw('skerrok_b', grown, size=2048, flesh=16000, face=1.6)
CARE['skerrok_b'] = (('eye',), 260); S = lambda *n: part('skerrok_b', *n)
amber = lambda p, c: smooth(c[:, 0]-c[:, 2], .34, .60)*smooth(c[:, 0], .60, .80)*(np.linalg.norm((p-np.array([0, .34, .37]))/np.array([.15, .13, .18]), axis=1) < 1)
make('skerrok', b=dict(tall=6.4, mid=.13, near=12500, middle=5000, far=1900, quality=60, glow=lambda p, c: np.clip(.6*S('eye')(p, c)+.85*amber(p, c), 0, 1), shine=lambda p, c: .22*S('column', 'tailstone', 'knot')(p, c)+.3*S('beak', 'tooth_l', 'tooth_u', 'claw')(p, c), eye=(0, 0, 0), lid='#3A5B5C', lift=0, light=1.03, vivid=1.04, fat={'spine': 1.4, 'chest': 1.3, 'hips': 1.2},
  stiff={'chest': lambda p, c: S('column')(p, c)*(p[:, 2] > -.075), 'spine': lambda p, c: S('column')(p, c)*(p[:, 2] <= -.075)*(p[:, 2] > -.36), 'hips': lambda p, c: S('column')(p, c)*(p[:, 2] <= -.36), 'head': S('beak', 'tooth_u'), 'jaw': S('tooth_l'), 'tail5': S('knot')}, bones='''
    hips  -      0 .400 -.440
    spine hips   0 .440 -.220
    chest spine  0 .450 .030
    neck  chest  0 .465 .240
    head  neck   0 .495 .470   > 0 .450 .880
    jaw   head   0 .410 .500   > 0 .345 .800
    x_sac neck   0 .400 .330   > 0 .290 .390
    x_beard jaw  0 .345 .580   > 0 .160 .590
    ear_l head   .140 .495 .470 > .225 .500 .290
    ear_r head  -.140 .495 .470 > -.225 .500 .290
    x_weed_l chest .280 .400 -.170 > .300 .200 -.170
    x_weed_r chest -.280 .400 -.170 > -.300 .200 -.170
    tail1 hips   0 .375 -.600
    tail2 tail1  0 .320 -.800
    tail3 tail2  0 .250 -1.000
    tail4 tail3  0 .195 -1.210
    tail5 tail4  0 .185 -1.420 > 0 .215 -1.640
    fl1 chest .210 .430 .080
    fl2 fl1   .372 .330 .072
    fl3 fl2   .374 .080 .145   > .374 .035 .290
    hl1 hips  .180 .385 -.430
    hl2 hl1   .330 .290 -.420
    hl3 hl2   .332 .072 -.450  > .332 .034 -.320'''))
