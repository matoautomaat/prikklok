"""ECHO ISLES - IJskoe, a sea cow lying on her belly with a heap of shaved ice on her back, syrup and red beans on top; and Zeekoelte,
who carries a whole range of ice mountains in a long glazed dish. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
import _raw
from _raw import hang, make, noise, np, part, path, raw, smooth, turned
def colours(b, skin, deep, light, pale, pdeep, plight):
    b.skin('skin', skin, deep=deep, light=light, brush=.10, grain=20, shade=.75, edge=.6); b.skin('pale', pale, deep=pdeep, light=plight, brush=.07, grain=20, shade=.6, edge=.55)
    b.skin('ice', '#F1F9FC', deep='#86BDDA', light='#FFFFFF', brush=.05, grain=34, shade=.85, edge=.9); b.skin('syrup', '#A32B40', deep='#5C1226', light='#E0605F', brush=.04, grain=16, shade=.5, edge=.7); b.skin('bean', '#6A1F2C', deep='#2E0C18', light='#A84A4A', brush=.05, shade=.6, edge=.5)
egg = lambda p, at, r: (lambda q: (lambda a: a*(a-1)/np.maximum(np.linalg.norm(q/np.array(r)**2, axis=1), 1e-6))(np.linalg.norm(q/np.array(r), axis=1)))(p-np.array(at))
def heap_of(balls, k=.03):
    """How far from the ice: soft lumps that melt into each other."""
    def f(p):
        d = np.full(len(p), 9.)
        for at, r in balls: e = egg(p, at, np.broadcast_to(np.array(r, float), (3,))); h = np.maximum(k-np.abs(d-e), 0)/k; d = np.minimum(d, e)-h*h*k/4
        return d-.010*(noise(p, 21)-.5)-.005*(noise(p+3, 44)-.5)                # flakes
    return f
def on(f, at, way):
    """Where the skin of f is, from `at` outwards."""
    at, w = np.array(at, float), np.array(way, float); w = w/np.linalg.norm(w); t = np.linspace(0, .6, 600); d = f(at+w*t[:, None]); i = np.nonzero(d < 0)[0]; return at+w*t[i[-1] if len(i) else 0]
def ice(b, f, lo, hi): b.mass(lambda p: (f(p), np.zeros(len(p))), np.array(lo, float), np.array(hi, float), 'ice', .035, False, False); b.spots('ice', 70, .014, '#B4DBEE', 3, soft=.5, much=.6); b.spots('ice', 90, .0065, '#FFFFFF', 8, soft=.3, much=1)
def cap(b, f, y0, lo, hi, thick=.020, wave=.02, n=5, at=(0, 0)):
    """Syrup over the top of the ice, down to about y0."""
    def g(p): a = np.arctan2(p[:, 0]-at[0], p[:, 2]-at[1]); d, e = f(p)-thick, (y0+wave*np.sin(a*n+.7)-p[:, 1])*.9; k = .05; h = np.maximum(k-np.abs(d-e), 0)/k; return np.maximum(d, e)+h*h*k/4, np.zeros(len(p))
    b.mass(g, np.array(lo, float), np.array(hi, float), 'syrup', .012, False, False)
def drip(b, f, axis, a, ys, r, turn=0, end=1.25, sink=.05):
    """A thick drip that runs down over the lumps: heights ys, round the axis at angle a (degrees, 0 = to the nose)."""
    P = []
    for i, y in enumerate(ys): w = np.radians(a+turn*i/max(1, len(ys)-1)); d = np.array([np.sin(w), 0, np.cos(w)]); P.append(on(f, (axis[0], y, axis[1]), d)-d*r*sink)
    b.limb(P, [r]*(len(P)-1)+[r*end], 'syrup', .018)
def beans(b, L, r):
    for x, y, z, t in L: b.lathe('beans', [(0, -r*1.25), (r*.62, -r*.98), (r*.98, -r*.35), (r*.98, r*.35), (r*.62, r*.98), (0, r*1.25)], 'bean', (x, y, z), (np.sin(t), .22, np.cos(t)), n=12, more=2, fine=False); 
blush = lambda b, at, r, c='#E79A92', k=.5: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), c, on='flesh', much=k)
nail = lambda b, L, r: [b.patch(lambda p, n, q, a=np.array(a): 1-smooth(np.linalg.norm((np.abs(p)-a)/np.array(r), axis=1), .75, 1.05), '#F3E7D6', on='flesh', much=.95) for a in L]
def tailrays(z0, y0, up):
    """Soft folds that fan out over the round tail."""
    def f(p, n, q): d = p-np.array([0, y0, z0]); l = np.abs(d @ np.array(up, float)); a = np.arctan2(d[:, 0], l); return (1-smooth(np.abs((a*3.2/np.pi*2+.5) % 1-.5), .05, .16))*smooth(l, .05, .12)
    return f
# ---------------------------------------------------------------- young: a bean with a heap of ice
def young(b):
    colours(b, '#7F9FB6', '#435A78', '#C6DEE8', '#EADFD2', '#B08F86', '#FFF8EA')
    b.ball((0, .175, -.04), (.232, .185, .345), 'skin'); b.ball((0, .195, .285), (.178, .172, .185), 'skin', .10); b.limb([(0, .16, -.28), (0, .095, -.45), (0, .050, -.56)], [.135, .078, .048], 'skin', .09)
    b.ball((0, .034, -.690), (.205, .036, .172), 'skin', .035)
    b.ball((0, .050, .02), (.185, .055, .30), 'pale', .05)                                                                                      # belly
    b.ball((0, .150, .432), (.142, .098, .078), 'pale', .05); b.ball((.074, .118, .452), (.080, .088, .068), 'pale', .035, both=True); b.ball((0, .070, .405), (.082, .046, .060), 'pale', .03)  # the pillow
    b.limb([(.165, .105, .170), (.262, .052, .235), (.335, .040, .300)], [.050, .062, .066], 'skin', .04, both=True, flat=.50)
    nail(b, [(.300, .066, .362), (.342, .064, .352), (.378, .062, .325)], (.015, .020, .017))
    b.eye((.112, .252, .398), .058, (.52, .10, 1), iris='#3C6C8C', ring='#22384E', pupil='#141A26', size=.93, dot=.62, lash='#3A3E52')
    b.limb([(.072, .300, .438), (.114, .312, .432), (.158, .290, .398)], [.012, .019, .012], 'skin', .02, both=True)                             # soft lids
    b.line([(.050, .212, .50), (.060, .224, .495), (.074, .214, .485)], .010, '#5A4656', both=True, fade=False); b.line([(0, .180, .52), (0, .125, .53), (0, .094, .525)], .006, '#8A6468', much=.7)
    b.line([(0, .092, .53), (.040, .060, .515), (.088, .058, .495), (.128, .080, .47)], .0085, '#6E4650', both=True); blush(b, (.150, .165, .405), (.045, .034, .05))
    b.patch(lambda p, n, q: np.max([1-smooth(np.linalg.norm((np.abs(p)-np.array(a))/.0085, axis=1), .6, 1.05) for a in ((.050, .150, .508), (.078, .162, .506), (.104, .148, .498), (.064, .124, .518), (.094, .118, .512), (.122, .124, .490))], 0), '#8A6A6C', on='flesh', much=.8)
    b.patch(tailrays(-.56, .04, (0, 0, -1)), '#5C7A94', on='flesh', much=0); b.patch(lambda p, n, q: tailrays(-.54, .04, (0, 0, -1))(p, n, q)*(p[:, 2] < -.60), '#5F7F98', on='flesh', much=.65)
    b.patch(lambda p, n, q: smooth(noise(p, 9), .56, .70)*(p[:, 1] > .16)*(p[:, 2] < .30), '#7B9DB4', on='flesh', much=.55); b.patch(lambda p, n, q: smooth(noise(p+2, 15), .66, .74)*(p[:, 1] > .10), '#B9D3DC', on='flesh', much=.4)
    H = []; ax = (0, -.06)
    for n, r, y, s, o in ((8, .150, .335, .088, 0), (7, .118, .420, .082, .5), (5, .080, .500, .074, .2), (3, .036, .575, .066, .4)):
        for i in range(n): a = (i+o)/n*2*np.pi; k = 1+.10*np.sin(i*2.3+y*9); H.append(((np.sin(a)*r*.98+(y-.33)*.16, y+.012*np.sin(i*1.7), ax[1]+np.cos(a)*r*1.22), s*k))
    H += [((.02, .40, ax[1]), (.13, .15, .16)), ((.045, .628, ax[1]-.005), .052)]; f = heap_of(H); lo, hi = (-.30, .22, -.36), (.34, .72, .26); ice(b, f, lo, hi)
    cap(b, f, .525, lo, hi); A = (.022, ax[1])
    for a, ys, t in ((12, (.55, .47, .40, .345), 8), (82, (.55, .48, .42), -6), (150, (.55, .47, .39, .325), 10), (222, (.55, .48, .435), 6), (292, (.55, .46, .38, .33), -8)): drip(b, f, A, a, ys, .034, t)
    beans(b, [(.075, .690, .010, .4), (.006, .694, -.055, 3.6), (.086, .688, -.085, 1.9)], .036)
# ---------------------------------------------------------------- grown: a dish of mountains
def paddle(b, at, R, thick, tip, skin):
    """The round tail as a standing screen with a wavy edge."""
    at = np.array(at, float); M = turned((tip, 0, 0))
    def f(p): q = (p-at) @ M; a = np.arctan2(q[:, 0], q[:, 1]); k = R*(1+.035*np.cos(a*9)*smooth(np.hypot(q[:, 0], q[:, 1]), R*.6, R)); r = np.c_[k*1.04, k, np.full(len(p), thick)]; d = np.linalg.norm(q/r, axis=1); return d*(d-1)/np.maximum(np.linalg.norm(q/r**2, axis=1), 1e-6), np.zeros(len(p))
    b.mass(f, at-R*1.12, at+R*1.12, skin, .035, False, False); return lambda p: (p-at) @ M
def grown(b):
    colours(b, '#5F7D94', '#33455F', '#A9C6D4', '#DCD0C2', '#A08078', '#FFF4E2'); b.skin('dish', '#F6F2E4', deep='#A9B4C4', light='#FFFFFF', brush=.03, grain=18, shade=.6, edge=.7)
    b.ball((0, .315, .285), (.200, .200, .215), 'skin'); b.ball((0, .195, .02), (.222, .165, .300), 'skin', .11); b.ball((0, .180, -.270), (.165, .140, .190), 'skin', .10); b.limb([(0, .165, -.36), (0, .175, -.50), (0, .270, -.585), (0, .380, -.605)], [.125, .092, .070, .058], 'skin', .06)
    Q = paddle(b, (0, .590, -.625), .215, .034, -8, 'skin'); b.ball((0, .070, .02), (.180, .070, .26), 'pale', .05); b.ball((0, .270, .420), (.140, .160, .10), 'pale', .06)
    b.limb([(0, .38, .34), (0, .52, .440), (0, .580, .490)], [.170, .145, .130], 'skin', .06); b.ball((0, .620, .520), (.150, .138, .155), 'skin', .06)
    for y, z, r in ((.425, .345, .186), (.480, .395, .170), (.533, .440, .157)): b.limb([(np.sin(a)*r, y+.055*np.cos(a)*1.0, z-.075*np.cos(a)*-1.0*-1) for a in np.radians((-105, -60, 0, 60, 105))], [.010, .022, .026, .022, .010], 'skin', .022)        # folds in the neck
    b.ball((0, .575, .635), (.120, .090, .078), 'pale', .045); b.ball((.066, .520, .655), (.072, .105, .068), 'pale', .035, both=True); b.ball((0, .470, .610), (.070, .042, .055), 'pale', .025)
    b.limb([(.165, .230, .330), (.235, .135, .400), (.262, .045, .470), (.270, .032, .560)], [.068, .064, .062, .070], 'skin', .05, both=True, flat=.75); nail(b, [(.225, .058, .612), (.268, .060, .625), (.312, .058, .605)], (.017, .022, .02))
    b.eye((.104, .650, .618), .050, (.60, .06, 1), iris='#3C6C8C', ring='#1E3348', pupil='#12161F', size=.95, dot=.60, lash='#2C3044', high=-.05)
    b.limb([(.062, .688, .650), (.105, .700, .640), (.150, .680, .598)], [.013, .021, .014], 'skin', .02, both=True); b.limb([(.070, .602, .655), (.110, .598, .645), (.146, .615, .605)], [.007, .011, .007], 'skin', .016, both=True)
    b.line([(.044, .630, .70), (.054, .641, .695), (.067, .632, .688)], .010, '#4E3E4E', both=True, fade=False); b.line([(0, .600, .72), (0, .540, .73), (0, .500, .71)], .006, '#7E5C5E', much=.7); b.line([(0, .505, .71), (.040, .470, .71), (.085, .448, .70), (.125, .462, .68)], .0075, '#5E3C46', both=True)
    b.patch(lambda p, n, q: np.max([1-smooth(np.linalg.norm((np.abs(p)-np.array(a))/.009, axis=1), .6, 1.05) for a in ((.040, .560, .715), (.070, .572, .710), (.100, .560, .690), (.052, .525, .722), (.084, .530, .715), (.112, .520, .695), (.068, .492, .715), (.098, .490, .700))], 0), '#7E5E62', on='flesh', much=.85); blush(b, (.150, .560, .610), (.04, .034, .05), '#D98A86', .45)
    b.patch(lambda p, n, q: smooth(noise(p, 8), .56, .70)*(p[:, 1] > .14), '#4E6B84', on='flesh', much=.5); b.patch(lambda p, n, q: smooth(noise(p+2, 14), .66, .74)*(p[:, 1] > .10), '#8FB0C0', on='flesh', much=.4)
    def rays(p, n, q): d = Q(p); y = d[:, 1]+.20; a = np.arctan2(d[:, 0], y); l = np.hypot(d[:, 0], y); return (1-smooth(np.abs((a*3.6/np.pi*2+.5) % 1-.5), .05, .15))*smooth(l, .10, .18)*(np.abs(d[:, 2]) < .06)*(p[:, 1] > .42)*(p[:, 2] < -.5)
    b.patch(rays, '#3F5A74', on='flesh', much=.7)
    # the dish: long, glazed, higher at both ends, a blue edge
    Z, hw, hl = -.105, .245, .345; rim = lambda c: .400+.075*c**2*(c > 0)+.055*c**2*(c < 0)
    def dish(u, v): a = u*2*np.pi; c, s = np.cos(a), np.sin(a); k = min(1, v/.80); e = max(0, (v-.80)/.20); r = k*.90+e*.10; return np.array([s*hw*r, .345+(rim(c)-.345)*(k**2.6)*.86+e*.022+(rim(c)-.345)*.14*e, Z+c*hl*r])
    b.sheet('dish', dish, 40, 9, .026, 'dish', round_=True); b.patch(lambda p, n, q: smooth(q[:, 1], .90, .935), '#2C6BAE', on='dish'); b.patch(lambda p, n, q: 1-smooth(np.abs(q[:, 1]-.80), .010, .022), '#2C6BAE', on='dish', much=.9)
    b.patch(lambda p, n, q: (1-smooth(np.abs(np.abs((q[:, 0]*22) % 1-.5)*.17+.565-q[:, 1]), .008, .024))*(n[:, 1] < .35), '#3F7FC0', on='dish', much=.85)
    P = [((.0, .135), .400, .170), ((-.030, -.120), .275, .140), ((.030, -.310), .165, .100)]; H = []; y0 = .365
    for j, ((x, z), h, r) in enumerate(P):
        for n, rr, y, s, o in ((7, .74, .10, .50, 0), (6, .52, .36, .44, .5), (4, .30, .62, .36, .3), (1, .0, .86, .24, 0)):
            for i in range(n): a = (i+o)/n*2*np.pi+j; H.append(((x+np.sin(a)*r*rr+(y-.1)*.06*(1 if j % 2 else -1), y0+h*y+.012*np.sin(i*2+j), z+np.cos(a)*r*rr*.95), s*r*(1+.10*np.sin(i*2.7+j))))
        H.append(((x, y0+h*.30, z), (r*.72, h*.42, r*.72)))
    H.append(((0, .375, Z), (hw*.80, .045, hl*.82))); f = heap_of(H, .035); lo, hi = (-.27, .345, -.47), (.27, .82, .32); b.mass(lambda p: (f(p), np.zeros(len(p))), np.array(lo), np.array(hi), 'ice', .004, False, False); b.spots('ice', 80, .013, '#A6D2E8', 3, soft=.5, much=.6); b.spots('ice', 110, .006, '#FFFFFF', 8, soft=.3, much=1)
    for j, ((x, z), h, r) in enumerate(P):
        b_ = np.array([x, z]); top = y0+h*.70; cap(b, lambda p, b_=b_, r=r: np.maximum(f(p), np.hypot(p[:, 0]-b_[0], p[:, 2]-b_[1])-r*.9), top, (x-r, top-.05, z-r), (x+r, y0+h*1.2, z+r), .017, .014, 5, (x, z))
        for a, d, t in (((75, .30, 20), (285, .22, -14), (190, .36, 10)), ((100, .30, -16), (250, .24, 14), (0, .44, 6)), ((60, .42, 10), (300, .34, -10)))[j]: drip(b, f, (x, z), a, [y0+h*q for q in np.linspace(.76, d, 4)], .024+.004*(j == 0), t)
    b.ball((0, .405, -.405), (.110, .022, .055), 'syrup', .02)
    beans(b, [(0, y0+.405*1.07, .128, .5), (-.075, .440, -.395, 1.2), (.080, .440, -.390, 2.6), (.0, .436, -.425, .2), (.150, .430, -.03, .3)], .026)
if __name__ == '__main__':
    raw('ijskoe_a', young); raw('ijskoe_b', grown); red = lambda p, c: ((c[:, 0] > .30) & (c[:, 0] > 1.75*c[:, 1]) & (p[:, 1] > .30))*1.
    icy = lambda f, y: lambda p, c: part('ijskoe_'+f, 'flesh')(p, c)*(p[:, 1] > y)
    B = part('ijskoe_b', 'beans', 'dish'); ices = lambda p, c: np.maximum(B(p, c), (p[:, 1] > .372)*(np.abs(p[:, 0]) < .235)*(np.abs((p[:, 2]+.105)/.34) < 1)*(part('ijskoe_b', 'flesh')(p, c) > 0)*((c.min(1) > .60) | ((c[:, 0] > 1.7*c[:, 1]) & (c[:, 2] < c[:, 0]*.75))))
    make('ijskoe', a=dict(tall=.60, mid=-.05, near=6300, shine=lambda p, c: .8*red(p, c)+.7*part('ijskoe_a', 'beans')(p, c), stiff={'x_ice3': part('ijskoe_a', 'beans')}, eye=(0, 0, 0), lift=0, light=1, vivid=1, fat={'foot': .8, 'head': 1.2}, bones='''
        hips  -      0 .17 -.12
        foot  -      0 .012 -.30   > 0 .012 .30
        chest hips   0 .18 .06
        head  chest  0 .19 .22     > 0 .17 .46
        pl1   chest  .165 .105 .170 > .345 .04 .31
        tail1 foot   0 .09 -.42
        tail2 tail1  0 .045 -.55   > 0 .035 -.85
        x_ice1 hips  .0 .33 -.06
        x_ice2 x_ice1 .015 .45 -.06
        x_ice3 x_ice2 .035 .57 -.06 > .05 .70 -.06'''),
      b=dict(tall=1.25, mid=-.02, near=6900, quality=78, shine=lambda p, c: .8*red(p, c)+.7*part('ijskoe_b', 'beans', 'dish')(p, c), stiff={'x_dish': ices}, eye=(0, 0, 0), lift=0, light=1, vivid=1, fat={'foot': .8, 'head': 1.2}, bones='''
        hips  -      0 .19 -.10
        foot  -      0 .012 -.30   > 0 .012 .25
        chest hips   0 .27 .20
        neck  chest  0 .42 .37
        head  neck   0 .56 .47     > 0 .56 .68
        pl1   chest  .165 .230 .330
        pl2   pl1    .245 .110 .430 > .270 .030 .600
        tail1 foot   0 .17 -.40
        tail2 tail1  0 .21 -.54
        tail3 tail2  0 .40 -.605   > 0 .78 -.65
        x_dish hips  0 .36 -.105   > 0 .60 -.105'''))
