"""ECHO ISLES - Bellhart, the stag of Bellwater Reach: a tall pale hart with a mane of maple leaves, a rope of the old belfry round its neck and
antlers of dark bronze. Its two bells are not in here: echo/beasts/bellhart_bells.js hangs them in the antlers, because they can come loose."""
from _deep import CARE, known, make, mirror, noise, np, part, raw, smooth
def antler(b, m):
    f = lambda *p: (p[0]*m, *p[1:]); n = 'antler_l' if m > 0 else 'antler_r'; T = lambda pts, r, k=9: b.tube(n, [f(*p) for p in pts], r, 'bronze', k, 5)
    T([(.045, 1.055, .505), (.115, 1.155, .455), (.235, 1.235, .400), (.330, 1.345, .390), (.345, 1.475, .430), (.300, 1.580, .470)], [.030, .028, .026, .023, .017, .003], 10)
    T([(.075, 1.095, .490), (.110, 1.120, .580), (.130, 1.200, .650), (.120, 1.270, .660)], [.021, .018, .012, .002]); T([(.170, 1.195, .430), (.185, 1.310, .480), (.170, 1.420, .500)], [.020, .015, .002])
    T([(.260, 1.255, .397), (.375, 1.275, .400), (.455, 1.345, .430), (.480, 1.430, .450)], [.020, .017, .012, .002]); T([(.335, 1.390, .400), (.420, 1.470, .350), (.440, 1.560, .330)], [.017, .012, .002]); T([(.340, 1.450, .420), (.262, 1.520, .400), (.235, 1.600, .390)], [.014, .010, .002])
def leaves(b):
    R = np.random.default_rng(12); rows = []
    for i in range(46):
        t = (i % 23)/22; side = 1 if i < 23 else -1; a = R.uniform(.05, 1.5)*side; c = np.array([0, .62+.30*t, .19+.185*t]); r = .165-.055*t; rows.append((c+np.array([np.sin(a)*r, np.cos(a)*-.02-.03*abs(a), .07*np.cos(a*.6)+.01]), a, R.uniform(.085, .13)*(1.1-.25*t), i))
    for at, a, s, i in rows:
        d = np.array([np.sin(a)*.62, -.78, .30*np.cos(a)]); d /= np.linalg.norm(d); w = np.cross(d, [np.sin(a), .2, np.cos(a)]); w /= np.linalg.norm(w); o = np.cross(w, d)
        def f(u, v, at=at, d=d, w=w, o=o, s=s): q = (v-.5)*2; k = np.sin(np.pi*min(1, u*.92+.08))**.7*(1-.35*u); return at+d*s*1.35*u+w*s*.62*q*k*(1+.25*np.cos(u*13))+o*s*(.20*np.sin(u*2.6)-.10*q*q)
        b.sheet('leaf', f, 5, 4, .010, ('maple', 'amber', 'rust')[i % 3])
def grown(b):
    b.skin('coat', '#D9BE98', deep='#8E6A55', light='#FFF1D2', brush=.12, grain=22, edge=.6); b.skin('back', '#A9714C', deep='#5F3A33', light='#E8B987', brush=.14, grain=20, edge=.6); b.skin('sock', '#5B4240', deep='#2C2024', light='#A4826F', brush=.10, grain=26, edge=.6)
    b.skin('bronze', '#6E5A45', deep='#2F2A2C', light='#E2BE7A', brush=.10, grain=24, edge=.85); b.skin('hoof', '#2E272C', deep='#151216', light='#8D7A74', brush=.05); b.skin('rope', '#C9973F', deep='#7A4F25', light='#FFE09A', brush=.14, grain=40)
    b.skin('maple', '#D8622C', deep='#8E2F22', light='#FFB45C', brush=.12); b.skin('amber', '#EFA437', deep='#B25E22', light='#FFE08E', brush=.12); b.skin('rust', '#A83E2A', deep='#62211F', light='#F08850', brush=.12); b.skin('nose', '#3A2B30', deep='#1C1519', light='#8A747A', brush=.04)
    # trunk: deep chest, tucked belly, high withers
    b.ball((0, .575, .135), (.150, .185, .185), 'coat'); b.ball((0, .590, -.10), (.132, .140, .240), 'coat', .09); b.ball((0, .600, -.325), (.142, .155, .160), 'coat', .09); b.ball((0, .715, .02), (.075, .055, .19), 'back', .06); b.ball((0, .705, -.24), (.080, .050, .19), 'back', .06)
    b.limb([(0, .64, .205), (0, .775, .300), (0, .900, .375), (0, .985, .425)], [.135, .105, .080, .072], 'coat', .06); b.limb([(0, .77, .14), (0, .90, .285), (0, 1.0, .372)], [.045, .042, .032], 'back', .04)
    # head: long, fine, with a dark nose
    b.ball((0, 1.005, .455), (.072, .072, .085), 'coat', .04); b.limb([(0, .995, .490), (0, .955, .590), (0, .915, .680)], [.062, .047, .036], 'coat', .03); b.ball((0, .912, .705), (.030, .024, .022), 'nose', .015); b.limb([(0, .945, .530), (0, .905, .605), (0, .884, .668)], [.036, .027, .020], 'coat', .016)
    b.eye((.054, 1.000, .520), .021, (.93, .06, .34), iris='#F2B23A', white='#3A2424', pupil='#140C10', ring='#4A2A20', size=.95, dot=.62, slit=.55)
    b.ball((.012, .915, .722), (.008, .006, .008), melt=.004, both=True, cut=True)
    mirror(lambda f, m: b.sheet('ear_l' if m > 0 else 'ear_r', lambda u, v: np.array(f(.060+.175*u, 1.030+.045*u+.052*(v-.5)*2*np.sin(np.pi*min(1, u*.88+.10))**.8, .425-.030*u+.022*((v-.5)*2)**2)), 9, 7, .012, 'coat'))
    # legs: thin and high
    b.limb([(.090, .520, .175), (.108, .375, .165), (.105, .215, .190), (.105, .060, .185)], [.080, .050, .031, .029], 'coat>sock', .04, both=True); b.ball((.107, .300, .172), (.040, .045, .040), 'coat', .03, both=True)
    b.limb([(.085, .565, -.330), (.112, .420, -.285), (.108, .255, -.420), (.106, .060, -.385)], [.110, .066, .034, .030], 'coat>sock', .04, both=True); b.ball((.108, .262, -.415), (.034, .045, .036), 'sock', .02, both=True)
    for z in (.200, -.370): mirror(lambda f, m: [b.lathe('hoof', [(.004, .064), (.030, .062), (.034, .040), (.041, .010), (.036, .000), (.004, .000)], 'hoof', f(.105+i*.019, .001, z+.004), (0, 1, 0), n=10, more=1) for i in (-1, 1)])
    b.limb([(0, .660, -.455), (0, .640, -.520), (0, .580, -.550)], [.036, .034, .012], 'back>coat', .03)
    mirror(lambda f, m: antler(b, m)); leaves(b)
    ring = [(np.sin(a)*.152, .735+.030*np.cos(a), .262+np.cos(a)*.118) for a in np.linspace(0, 2*np.pi, 15)]; b.tube('rope', ring, [.021]*15, 'rope', 7, 2)
    b.patch(lambda p, n, q: smooth(noise(p, 16), .60, .72)*smooth(p[:, 1], .60, .68)*(p[:, 2] < .2), '#FFF0CF', on='flesh', much=.75)     # light spots along the back
    b.patch(lambda p, n, q: smooth(-n[:, 1], .1, .8)*(p[:, 1] > .38), '#FBE9C8', on='flesh', much=.5)
    for n in ('antler_l', 'antler_r'): b.patch(lambda p, n_, q: smooth(noise(p, 13), .55, .70)*smooth(n_[:, 1], -.1, .6), '#6FA58F', on=n, much=.65)   # old bronze goes green
raw('bellhart_b', grown, size=2048, flesh=15000, face=1.7)
CARE['bellhart_b'] = (('eye',), 260); S = lambda *n: part('bellhart_b', *n)
make('bellhart', b=dict(tall=8, mid=-.10, near=9500, middle=4200, far=1600, quality=60, glow=lambda p, c: .55*S('eye')(p, c), shine=lambda p, c: .45*S('antler_l', 'antler_r')(p, c)+.2*S('hoof')(p, c), eye=(0, 0, 0), lid='#B08E70', lift=0, light=1.02, vivid=1.05, fat={'spine': 1.3, 'chest': 1.2},
  stiff={'head': S('antler_l', 'antler_r'), 'ear_l': S('ear_l'), 'ear_r': S('ear_r'), 'chest': S('rope')}, bones='''
    hips  -      0 .600 -.330
    spine hips   0 .610 -.130
    chest spine  0 .620 .080
    neck  chest  0 .690 .225
    x_neck neck  0 .840 .335
    head  x_neck 0 .985 .430   > 0 .912 .715
    jaw   head   0 .940 .520   > 0 .884 .670
    ear_l head   .055 1.025 .428 > .235 1.075 .395
    tail1 hips   0 .660 -.455  > 0 .570 -.555
    fl1 chest .092 .520 .172
    fl2 fl1   .107 .300 .168
    fl3 fl2   .105 .060 .186   > .105 .015 .235
    hl1 hips  .090 .540 -.320
    hl2 hl1   .110 .400 -.290
    hl3 hl2   .106 .060 -.385  > .106 .015 -.335'''))
