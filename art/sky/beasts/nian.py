"""ECHO ISLES - De Oude Nian, the first of the giants: a beast of burnt stone with coal under its crust. A broad low head with a mouth like
an oven, crescent horns of which one broke long ago, a mane of smoke that ends in curls, and in its chest two slabs of crust that can open."""
from _deep import Crust, hang, known, make, mirror, noise, np, part, raw, smooth, spiral
body = lambda p: smooth(p[:, 1], .02, .2)*(1-smooth(p[:, 1]-.10*smooth(-p[:, 2], .1, .6), .60, .74))*(1-smooth(p[:, 2], .30, .42))
C = Crust(4, 130, (-.5, 0, -.8), (.5, .9, .6), body); F = Crust(9, 40, (-.3, .3, .4), (.3, .8, .95), lambda p: smooth(p[:, 2], .46, .56)*(1-smooth(p[:, 1], .60, .70))*(1-smooth(p[:, 2], .74, .84))*.9)
PLUMES = [  # a curl of the mane: where it leaves the body, its bend, the middle of the curl, how large, turned (1: winds backwards)
    ((0, .80, .16), (0, .98, .13), (0, 1.045, .00), .078, 1), ((0, .84, -.04), (0, 1.00, -.10), (0, 1.035, -.24), .072, 1), ((0, .76, -.24), (0, .90, -.34), (0, .92, -.47), .062, 1),
    ((.17, .74, .16), (.25, .90, .12), (.29, .955, .00), .068, 1), ((.20, .74, -.05), (.30, .86, -.13), (.33, .885, -.25), .062, 1), ((.27, .60, .20), (.39, .70, .14), (.425, .735, .03), .060, 1), ((.17, .66, -.26), (.24, .76, -.37), (.25, .77, -.48), .052, 1)]
def curl(b, p0, p1, c, r, s, both):
    out = np.array([c[0]*.25, 0, -1.]); out /= np.linalg.norm(out); w = spiral(c, r, 90, .95, out, (0, 1, 0), 8, .22); b.limb([p0, np.array(p1)*.5+np.array(p0)*.5+[0, .01, .01], *w], [r*1.35, r*1.2, r*.92, r*.72, r*.62, r*.55, r*.48, r*.42, r*.36, r*.26], 'smoke>ash', .035, both=both, n=3)
def grown(b):
    b.skin('coal', '#3D3439', deep='#160F14', light='#8E7C7A', brush=.16, grain=15, edge=.75, shade=.85); b.skin('smoke', '#4B4350', deep='#1D1722', light='#9A8C98', brush=.14, grain=9, edge=.7, shade=.8); b.skin('ash', '#8B7F88', deep='#3C3340', light='#D6C9C6', brush=.10, grain=12, edge=.6, shade=.6)
    b.skin('horn', '#4A3D3C', deep='#1C1518', light='#C2A98E', brush=.16, grain=30, edge=.8); b.skin('tooth', '#D9C6A2', deep='#7A5A48', light='#FFF3D6', brush=.06); b.skin('claw', '#231C22', deep='#0E0A0E', light='#8F8088', brush=.05); b.skin('fire', '#FF9A34', deep='#E8481A', light='#FFE08A', brush=.16, grain=12, shade=.55); b.skin('slab', '#4A3F43', deep='#1B1418', light='#A08D88', brush=.16, grain=14, edge=.85)
    # the trunk: shoulders like a wall, the back falls away
    b.ball((0, .60, .02), (.285, .27, .27), 'coal'); b.ball((0, .74, -.03), (.22, .16, .24), 'smoke', .09); b.ball((0, .50, -.27), (.235, .225, .27), 'coal', .10); b.ball((0, .47, -.50), (.21, .20, .19), 'coal', .08); b.ball((0, .62, -.30), (.16, .12, .26), 'smoke', .06)
    b.limb([(0, .62, .20), (0, .60, .36), (0, .59, .50)], [.21, .19, .17], 'coal', .08)
    # legs like pillars, the hind ones shorter
    b.limb([(.24, .58, .04), (.325, .40, .00), (.315, .22, .06), (.315, .09, .08)], [.155, .125, .100, .105], 'coal', .07, both=True); b.ball((.318, .055, .135), (.118, .070, .125), 'coal', .04, both=True)
    b.limb([(.17, .46, -.50), (.265, .30, -.40), (.25, .165, -.56), (.25, .07, -.53)], [.145, .115, .072, .078], 'coal', .06, both=True); b.ball((.252, .045, -.475), (.090, .055, .10), 'coal', .04, both=True)
    for x, z, r, k in ((.318, .235, .030, .088), (.252, -.395, .023, .066)):
        for i in (-1, 0, 1): b.ball((x+i*k, .045, z-abs(i)*.022-.01), (r*1.35, r*1.3, r*1.6), 'coal', .02, both=True); mirror(lambda f, m: b.tube('claw', [f(x+i*k, .055, z-abs(i)*.022), f(x+i*k*1.1, .06, z+.055-abs(i)*.022), f(x+i*k*1.15, .008, z+.105-abs(i)*.022)], [r*.82, r*.62, .002], 'claw', 7, 2))
    # the head: broad, low, a brow like a cliff; the eyes far back under it
    b.ball((0, .60, .58), (.200, .135, .17), 'coal', .07); b.ball((0, .545, .74), (.150, .082, .145), 'coal', .06); b.ball((0, .555, .855), (.095, .062, .060), 'coal', .035); b.limb([(0, .66, .52), (0, .645, .66), (0, .615, .78)], [.07, .055, .035], 'coal', .04)
    b.eye((.108, .598, .700), .034, (.62, .02, 1), iris='#FF8A1E', white='#FFC24A', pupil='#1A0808', ring='#E8481A', size=.98, dot=.60, slit=.36)
    b.limb([(.030, .612, .775), (.085, .632, .765), (.145, .662, .715), (.190, .705, .640)], [.026, .036, .038, .024], 'coal', .018, both=True); b.limb([(.055, .555, .80), (.115, .548, .755), (.165, .575, .67)], [.022, .030, .028], 'coal', .02, both=True)
    b.ball((.045, .575, .905), (.024, .017, .020), melt=.012, both=True, cut=True)
    # the jaw hangs a little open: behind it the oven
    b.limb([(.150, .505, .55), (.145, .425, .63), (.105, .385, .74), (0, .375, .815)], [.062, .046, .040, .040], 'coal', .025, both=True); b.ball((0, .375, .68), (.115, .036, .13), 'coal', .03); b.limb([(0, .36, .80), (0, .325, .84)], [.034, .016], 'smoke', .02)
    b.ball((0, .462, .640), (.108, .046, .150), 'fire', .004); b.ball((0, .455, .56), (.10, .06, .08), 'fire', .004)
    mirror(lambda f, m: [b.tube('tooth_l', [f(x, y, z), f(x*1.02, y+h*.55, z+.012), f(x*.97, y+h, z+.004)], [r, r*.72, .002], 'tooth', 7, 2) for x, y, z, h, r in ((.030, .398, .838, .048, .012), (.078, .400, .805, .125, .021), (.112, .410, .745, .062, .014), (.133, .424, .685, .050, .013))])
    mirror(lambda f, m: [b.tube('tooth_u', [f(x, y, z), f(x*1.03, y-h*.55, z+.010), f(x*1.0, y-h, z-.004)], [r, r*.72, .002], 'tooth', 7, 2) for x, y, z, h, r in ((.026, .515, .882, .044, .011), (.062, .512, .862, .058, .013), (.118, .502, .805, .105, .020), (.140, .505, .735, .055, .013), (.145, .510, .675, .046, .012))])
    # horns: a crescent forwards and up; the right one broke
    R = lambda n, a: [a*(1-(i/(n-1))**1.6*.93)*(1+.075*(i % 2)) for i in range(n)]; L = [(.135, .700, .560), (.235, .740, .555), (.335, .735, .600), (.400, .730, .690), (.415, .775, .790), (.375, .865, .850), (.315, .960, .855)]
    b.tube('horn', L, [.074, .070, .062, .053, .042, .028, .003], 'horn', 14, 7); b.tube('horn', [(-x, y, z) for x, y, z in L[:4]]+[(-.413, .755, .745)], [.074, .070, .062, .054, .050], 'horn', 14, 7, hollow=.045)
    mirror(lambda f, m: [b.lathe('horn', [(r*.80, -.013), (r*1.0, -.006), (r*1.10, 0), (r*1.0, .006), (r*.80, .013)], 'horn', f(*np.array(L[i])*(1-t)+np.array(L[i+1])*t), np.array(f(*L[i+1]))-np.array(f(*L[i])), n=14, more=1) for i, t, r in ((0, .35, .079), (0, .85, .077), (1, .45, .073), (1, .95, .068), (2, .5, .063))])
    b.tube('horn', [(0, .690, .62), (0, .740, .67), (0, .775, .70)], [.040, .026, .002], 'horn', 8, 3); mirror(lambda f, m: b.tube('horn', [f(.075, .700, .60), f(.092, .755, .62), f(.098, .795, .60)], [.030, .020, .002], 'horn', 8, 3))
    # the mane: smoke that ends in curls, and a tail that burns
    for q in PLUMES: curl(b, *q, both=q[0][0] > 0)
    b.limb([(.13, .53, .36), (.24, .44, .34), (.27, .36, .30), (.255, .29, .25)], [.085, .070, .045, .012], 'smoke>ash', .04, both=True); b.limb([(0, .50, .33), (0, .40, .36), (0, .30, .33), (0, .23, .28)], [.10, .085, .05, .012], 'smoke>ash', .04)
    b.limb([(0, .54, -.62), (0, .60, -.78), (0, .55, -.93), (0, .60, -1.05)], [.075, .055, .055, .06], 'coal>smoke', .05); w = spiral((0, .68, -1.10), .10, 230, .9, (0, 0, 1), (0, 1, 0), 8, .25); b.limb([(0, .58, -1.0), *w[1:]], [.07, .075, .068, .058, .048, .040, .030, .018], 'smoke>ash', .03, n=3)
    # the furnace in the chest, and its two doors of crust
    b.ball((0, .555, .262), (.155, .150, .055), 'fire', .004)
    def slab(m):
        def f(u, v): a = (u-.5)*2; x = .002+.172*u; y = .555+(v-.5)*.345*(1-.30*u**2)+.012*np.sin(u*9+m); return np.array([x*m, y+.010*np.sin(v*11), .338-.055*u**2-.020*(v*2-1)**2+.006*np.sin(u*13+v*7+m)])
        return f
    for m, n in ((1, 'door_l'), (-1, 'door_r')): b.sheet(n, slab(m), 9, 10, .034, 'slab')
    C.paint(b, .030, '#FFD98A', '#FF7A22', '#1A0F12'); F.paint(b, .017, '#FFC870', '#F2641C', '#1A0F12'); D = Crust(3, 22, (-.2, .35, .2), (.2, .75, .4), lambda p: np.full(len(p), .62), .03); [D.paint(b, .018, '#FFD98A', '#FF7A22', '#1A0F12', on=n) for n in ('door_l', 'door_r')]
    b.patch(lambda p, n, q: smooth(q[:, 1], .0, .5)*.0+(1-smooth(np.linalg.norm(p-[-.413, .755, .745], axis=1), .04, .075)), '#FF8A34', on='horn', much=.9)
    b.patch(lambda p, n, q: smooth(noise(p, 9)*.6+noise(p, 19)*.4, .55, .68)*smooth(n[:, 1], .1, .7), '#7C6E6E', on='flesh', much=.35)
raw('nian_b', grown, size=1536, flesh=17000, face=1.7)
fire = part('nian_b', 'eye')
def glow(p, c):
    hot = smooth(c[:, 0]-c[:, 2], .30, .62)*smooth(c[:, 0], .5, .8); return np.clip(np.maximum(hot, .85*C.glow(p, .030))+fire(p, c)+.8*F.glow(p, .02), 0, 1)
S = lambda *n: part('nian_b', *n)
make('nian', b=dict(tall=6.5, mid=-.03, near=12500, middle=5200, far=2000, quality=62, glow=glow, shine=lambda p, c: .30*S('horn', 'claw')(p, c)+.25*S('tooth_l', 'tooth_u')(p, c), eye=(0, 0, 0), lid='#241B20', lift=0, light=1, vivid=1, fat={'spine': 1.3, 'head': 1.2, 'chest': 1.2},
  stiff={'wl1': S('door_l'), 'wr1': S('door_r'), 'head': S('horn', 'tooth_u'), 'jaw': S('tooth_l')}, bones='''
    hips  -      0 .47 -.50
    spine hips   0 .52 -.26
    chest spine  0 .60 -.02
    neck  chest  0 .61 .26
    head  neck   0 .60 .50     > 0 .57 .86
    jaw   head   0 .480 .545   > 0 .375 .80
    wl1   chest  .172 .555 .285 > .02 .555 .335
    x_m1  chest  0 .82 .10     > 0 1.05 .04
    x_m2  chest  0 .80 -.08    > 0 1.05 -.20
    x_m3  spine  0 .68 -.26    > 0 .94 -.46
    x_ma_l chest .18 .74 .14   > .29 .97 .03
    x_mb_l chest .21 .72 -.06  > .33 .90 -.23
    x_mc_l chest .29 .60 .18   > .43 .75 .05
    x_beard neck 0 .46 .34     > 0 .24 .29
    tail1 hips   0 .54 -.66
    tail2 tail1  0 .57 -.84
    tail3 tail2  0 .58 -1.0    > 0 .72 -1.12
    fl1 chest .25 .56 .04
    fl2 fl1   .322 .36 .00
    fl3 fl2   .316 .085 .085   > .318 .045 .24
    hl1 hips  .18 .44 -.49
    hl2 hl1   .262 .27 -.42
    hl3 hl2   .25 .075 -.53    > .252 .04 -.38'''))
