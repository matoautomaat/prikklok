"""ECHO ISLES - IJskoe, a sea cow lying on her belly with a heap of shaved ice on her back, syrup and red beans on top; and Zeekoelte,
who carries a whole range of ice mountains in a long glazed dish. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
import _raw
from _raw import hang, make, noise, np, part, path, raw, smooth, turned
def colours(b, skin, deep, light, pale, pdeep, plight):
    b.skin('skin', skin, deep=deep, light=light, brush=.10, grain=20, shade=.75, edge=.6); b.skin('pale', pale, deep=pdeep, light=plight, brush=.07, grain=20, shade=.6, edge=.55)
    b.skin('ice', '#F1F9FC', deep='#86BDDA', light='#FFFFFF', brush=.05, grain=34, shade=.85, edge=.9); b.skin('syrup', '#A32B40', deep='#5C1226', light='#F27C78', brush=.04, grain=16, shade=.55, edge=.9); b.skin('bean', '#6A1F2C', deep='#2E0C18', light='#D8807A', brush=.05, shade=.6, edge=1)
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
def ice(b, f, lo, hi): b.mass(lambda p: (f(p), np.zeros(len(p))), np.array(lo, float), np.array(hi, float), 'ice', .035, False, False); b.patch(lambda p, n, q: smooth(noise(p, 30), .60, .72)*(f(p) < .012), '#BFE0F0', on='flesh', much=.55); b.patch(lambda p, n, q: smooth(noise(p+7, 62), .74, .80)*(f(p) < .012), '#FFFFFF', on='flesh')
def cap(b, f, y0, lo, hi, thick=.020, wave=.02, n=5, at=(0, 0)):
    """Syrup over the top of the ice, down to about y0."""
    def g(p): a = np.arctan2(p[:, 0]-at[0], p[:, 2]-at[1]); d, e = f(p)-thick, (y0+wave*np.sin(a*n+.7)-p[:, 1])*.9; k = .05; h = np.maximum(k-np.abs(d-e), 0)/k; return np.maximum(d, e)+h*h*k/4, np.zeros(len(p))
    b.mass(g, np.array(lo, float), np.array(hi, float), 'syrup', .012, False, False)
def drip(b, f, axis, a, ys, r, turn=0, end=1.25, sink=.35):
    """A thick drip that runs down over the lumps: heights ys, round the axis at angle a (degrees, 0 = to the nose)."""
    P = []
    for i, y in enumerate(ys): w = np.radians(a+turn*i/max(1, len(ys)-1)); d = np.array([np.sin(w), 0, np.cos(w)]); P.append(on(f, (axis[0], y, axis[1]), d)-d*r*sink)
    b.limb(P, [r]*(len(P)-1)+[r*end], 'syrup', .018)
def beans(b, L, r):
    for x, y, z, t in L: b.lathe('beans', [(0, -r), (r*.62, -r*.80), (r*.98, -r*.2), (r*.98, r*.25), (r*.6, r*.82), (0, r)], 'bean', (x, y, z), (np.sin(t), .75, np.cos(t)), n=12, more=2, fine=False); 
blush = lambda b, at, r, c='#E79A92', k=.5: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), c, on='flesh', much=k)
nail = lambda b, L, r: [b.patch(lambda p, n, q, a=np.array(a): 1-smooth(np.linalg.norm((np.abs(p)-a)/np.array(r), axis=1), .75, 1.05), '#F3E7D6', on='flesh', much=.95) for a in L]
def tailrays(z0, y0, up):
    """Soft folds that fan out over the round tail."""
    def f(p, n, q): d = p-np.array([0, y0, z0]); l = np.abs(d @ np.array(up, float)); a = np.arctan2(d[:, 0], l); return (1-smooth(np.abs((a*3.2/np.pi*2+.5) % 1-.5), .05, .16))*smooth(l, .05, .12)
    return f
# ---------------------------------------------------------------- young: a bean with a heap of ice
def young(b):
    colours(b, '#8FAFC2', '#4C6480', '#D5EAF0', '#EADFD2', '#B08F86', '#FFF8EA')
    b.ball((0, .175, -.04), (.232, .185, .345), 'skin'); b.ball((0, .195, .285), (.178, .172, .185), 'skin', .10); b.limb([(0, .16, -.28), (0, .095, -.45), (0, .050, -.56)], [.135, .078, .048], 'skin', .09)
    b.ball((0, .034, -.690), (.205, .036, .172), 'skin', .035)
    b.ball((0, .050, .02), (.185, .055, .30), 'pale', .05)                                                                                      # belly
    b.ball((0, .150, .432), (.142, .098, .078), 'pale', .05); b.ball((.074, .118, .452), (.080, .088, .068), 'pale', .035, both=True); b.ball((0, .070, .405), (.082, .046, .060), 'pale', .03)  # the pillow
    b.limb([(.165, .105, .170), (.262, .052, .235), (.335, .040, .300)], [.050, .062, .066], 'skin', .04, both=True, flat=.50)
    nail(b, [(.300, .066, .362), (.342, .064, .352), (.378, .062, .325)], (.015, .020, .017))
    b.eye((.112, .252, .398), .058, (.52, .10, 1), iris='#3C6C8C', ring='#22384E', pupil='#141A26', size=.93, dot=.62, lash='#3A3E52')
    b.limb([(.070, .316, .430), (.112, .330, .420), (.156, .312, .385)], [.010, .015, .009], 'skin', .016, both=True)                             # soft lids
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
if __name__ == '__main__':
    raw('ijskoe_a', young); red = lambda p, c: ((c[:, 0] > .30) & (c[:, 0] > 1.75*c[:, 1]) & (p[:, 1] > .30))*1.
    icy = lambda f, y: lambda p, c: part('ijskoe_'+f, 'flesh')(p, c)*(p[:, 1] > y)
    make('ijskoe', a=dict(tall=.60, mid=-.05, near=6300, shine=lambda p, c: .8*red(p, c)+.7*part('ijskoe_a', 'beans')(p, c), stiff={'x_ice3': part('ijskoe_a', 'beans')}, eye=(0, 0, 0), lift=0, light=1, vivid=1, fat={'foot': .8, 'head': 1.2}, bones='''
        foot  -      0 .012 -.30   > 0 .012 .30
        hips  foot   0 .17 -.12
        chest hips   0 .18 .06
        head  chest  0 .19 .22     > 0 .17 .46
        pl1   chest  .165 .105 .170 > .345 .04 .31
        tail1 foot   0 .09 -.42
        tail2 tail1  0 .045 -.55   > 0 .035 -.85
        x_ice1 hips  .0 .33 -.06
        x_ice2 x_ice1 .015 .45 -.06
        x_ice3 x_ice2 .035 .57 -.06 > .05 .70 -.06'''))
