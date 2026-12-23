"""ECHO ISLES - De Oude Nian, the first of the giants: a beast of burnt stone with coal under its crust. A broad low head with a mouth like
an oven, crescent horns of which one broke long ago, a mane of smoke that ends in curls, and in its chest two slabs of crust that can open."""
from _deep import CARE, Crust, At, known, make, mirror, noise, np, part, raw, smooth, spiral
body = lambda p: smooth(p[:, 1], .02, .2)*(1-smooth(p[:, 1]-.10*smooth(-p[:, 2], .1, .6), .60, .74))*(1-smooth(p[:, 2], .30, .42))
C = Crust(4, 130, (-.5, 0, -.8), (.5, .9, .6), body); F = Crust(9, 40, (-.3, .3, .4), (.3, .95, 1.0), lambda p: smooth(p[:, 2], .46, .56)*smooth(p[:, 1], .46, .54)*(1-smooth(p[:, 1], .70, .80))*(1-smooth(p[:, 2], .74, .84)))
PLUMES = [  # the mane: where a curl leaves the body, its bend, the middle of the curl, how large it winds, how thick at the root
    ((0, .84, .20), (0, 1.02, .20), (0, 1.075, .085), .078, .105), ((0, .88, -.02), (0, 1.07, -.06), (0, 1.09, -.20), .085, .115), ((0, .80, -.24), (0, .95, -.34), (0, .95, -.48), .075, .10), ((0, .70, -.42), (0, .79, -.55), (0, .78, -.66), .055, .075),
    ((.15, .80, .20), (.27, .97, .20), (.335, 1.00, .10), .066, .09), ((.18, .82, -.02), (.32, .97, -.07), (.38, .98, -.19), .072, .10), ((.18, .72, -.24), (.30, .83, -.34), (.33, .82, -.46), .062, .085),
    ((.23, .68, .24), (.38, .80, .24), (.45, .80, .14), .060, .085), ((.27, .66, .02), (.41, .74, -.03), (.465, .72, -.14), .058, .08), ((.22, .56, .30), (.35, .60, .32), (.425, .575, .25), .048, .070)]
def curl(b, p0, p1, c, r, w0, both):
    out = np.array([c[0]*.35, 0, -1.]); out /= np.linalg.norm(out); w = spiral(c, r*1.22, 100, 1.1, out, (0, 1, 0), 9, .20); mid = np.array(p0)*.45+np.array(p1)*.55
    b.limb([p0, mid, *w], [w0*1.05, w0*.70, *(w0*.46*(1-i/8)**.75+.008 for i in range(9))], 'smoke>ash', .030, both=both, n=3)
def head(b):
    b.ball((0, .60, .58), (.205, .135, .17), 'coal', .07); b.ball((0, .555, .71), (.172, .076, .125), 'coal', .05); b.ball((0, .578, .815), (.100, .060, .050), 'coal', .035); b.limb([(0, .675, .52), (0, .655, .64), (0, .625, .75)], [.075, .055, .035], 'coal', .04)
    b.eye((.112, .608, .735), .040, (.50, .0, 1), iris='#FF8A1E', white='#FFC24A', pupil='#1A0808', ring='#E8481A', size=.98, dot=.62, slit=.34)
    b.limb([(.020, .612, .790), (.075, .646, .785), (.140, .682, .730), (.205, .725, .640)], [.026, .034, .038, .022], 'coal', .014, both=True); b.limb([(.070, .562, .79), (.130, .560, .735), (.180, .590, .64)], [.018, .026, .028], 'coal', .02, both=True)
    b.ball((.050, .580, .860), (.026, .017, .022), melt=.012, both=True, cut=True)
    # the jaw is broader than what is above it, and hangs a little open: behind it the oven
    b.limb([(.172, .515, .54), (.180, .425, .60), (.150, .378, .72), (0, .368, .795)], [.066, .054, .046, .042], 'coal', .025, both=True); b.ball((0, .372, .66), (.150, .036, .13), 'coal', .03); b.limb([(0, .35, .78), (0, .30, .815)], [.036, .012], 'smoke', .02)
    b.ball((0, .462, .625), (.150, .052, .135), 'fire', .004); b.ball((0, .490, .575), (.105, .030, .05), 'fire', .004)
    mirror(lambda f, m: [b.tube('tooth_l', [f(x, y, z), f(x*1.04, y+h*.55, z+.014), f(x*.96, y+h, z+.002)], [r*1.05, r*.62, .001], 'tooth', 7, 3) for x, y, z, h, r in ((.024, .388, .815, .062, .014), (.074, .392, .800, .090, .017), (.122, .398, .765, .160, .027), (.158, .410, .690, .085, .016), (.170, .425, .625, .062, .014))])
    mirror(lambda f, m: [b.tube('tooth_u', [f(x, y, z), f(x*1.03, y-h*.55, z+.010), f(x*1.0, y-h, z-.004)], [r*1.05, r*.62, .001], 'tooth', 7, 3) for x, y, z, h, r in ((.030, .528, .838, .050, .013), (.080, .526, .822, .115, .021), (.152, .515, .735, .070, .017), (.166, .515, .665, .050, .013))])
    # horns: a crescent forwards and up; the right one broke
    R = lambda n, a: [a*(1-(i/(n-1))**1.6*.93)*(1+.075*(i % 2)) for i in range(n)]; L = [(.135, .705, .550), (.245, .755, .535), (.345, .755, .575), (.410, .755, .665), (.425, .805, .765), (.385, .900, .825), (.325, .995, .825)]
    b.tube('horn', L, [.076, .073, .066, .056, .044, .029, .003], 'horn', 14, 7); b.tube('horn', [(-x, y, z) for x, y, z in L[:4]]+[(-.424, .782, .722)], [.076, .073, .066, .057, .053], 'horn', 14, 7, hollow=.045)
    mirror(lambda f, m: [b.lathe('horn', [(r*.80, -.013), (r*1.0, -.006), (r*1.10, 0), (r*1.0, .006), (r*.80, .013)], 'horn', f(*np.array(L[i])*(1-t)+np.array(L[i+1])*t), np.array(f(*L[i+1]))-np.array(f(*L[i])), n=14, more=1) for i, t, r in ((0, .35, .081), (0, .85, .080), (1, .45, .076), (1, .95, .071), (2, .5, .066))])
    b.tube('horn', [(0, .700, .60), (0, .755, .655), (0, .795, .69)], [.042, .028, .002], 'horn', 8, 3); mirror(lambda f, m: b.tube('horn', [f(.075, .715, .58), f(.094, .775, .60), f(.102, .820, .58)], [.032, .021, .002], 'horn', 8, 3))
def grown(b):
    b.skin('coal', '#3D3439', deep='#160F14', light='#8E7C7A', brush=.16, grain=15, edge=.75, shade=.85); b.skin('smoke', '#453C4B', deep='#1A141F', light='#8D7F8C', brush=.14, grain=9, edge=.7, shade=.8); b.skin('ash', '#8B7F88', deep='#3C3340', light='#D6C9C6', brush=.10, grain=12, edge=.6, shade=.6)
    b.skin('horn', '#4A3D3C', deep='#1C1518', light='#C2A98E', brush=.16, grain=30, edge=.8); b.skin('tooth', '#D9C6A2', deep='#7A5A48', light='#FFF3D6', brush=.06); b.skin('claw', '#231C22', deep='#0E0A0E', light='#8F8088', brush=.05); b.skin('fire', '#FF9A34', deep='#F2641C', light='#FFE08A', brush=.2, grain=12, shade=.4); b.skin('slab', '#4A3F43', deep='#1B1418', light='#A08D88', brush=.16, grain=14, edge=.85)
    # the trunk: shoulders like a wall, the back falls away; the chest hangs deep
    b.ball((0, .66, .02), (.285, .24, .26), 'coal'); b.ball((0, .47, .09), (.215, .215, .205), 'coal', .09); b.ball((0, .80, -.02), (.21, .15, .24), 'smoke', .09); b.ball((0, .53, -.27), (.225, .215, .27), 'coal', .10); b.ball((0, .49, -.50), (.21, .19, .19), 'coal', .08); b.ball((0, .66, -.30), (.16, .12, .26), 'smoke', .06)
    b.limb([(0, .70, .16), (0, .72, .33), (0, .70, .47)], [.20, .19, .18], 'coal', .08)
    # legs like pillars, the hind ones shorter
    b.limb([(.25, .64, .02), (.335, .44, -.02), (.325, .24, .05), (.325, .09, .07)], [.155, .130, .100, .105], 'coal', .07, both=True); b.ball((.328, .055, .125), (.122, .070, .130), 'coal', .04, both=True)
    b.limb([(.17, .48, -.50), (.27, .31, -.40), (.255, .165, -.57), (.255, .07, -.54)], [.145, .118, .070, .078], 'coal', .06, both=True); b.ball((.257, .045, -.485), (.092, .055, .10), 'coal', .04, both=True)
    for x, z, r, k in ((.328, .230, .031, .090), (.257, -.405, .023, .066)):
        for i in (-1, 0, 1): b.ball((x+i*k, .045, z-abs(i)*.022-.01), (r*1.35, r*1.3, r*1.6), 'coal', .02, both=True); mirror(lambda f, m: b.tube('claw', [f(x+i*k, .055, z-abs(i)*.022), f(x+i*k*1.1, .06, z+.055-abs(i)*.022), f(x+i*k*1.15, .008, z+.105-abs(i)*.022)], [r*.82, r*.62, .002], 'claw', 7, 2))
    head(At(b, (0, .60, .50), 1.24, (0, .085, -.02)))
    for q in PLUMES: curl(b, *q, both=q[0][0] > 0)
    b.limb([(0, .56, -.62), (0, .60, -.80), (0, .54, -.95), (0, .57, -1.08)], [.075, .055, .055, .062], 'coal>smoke', .05); w = spiral((0, .70, -1.16), .125, 240, 1.05, (0, 0, 1), (0, 1, 0), 9, .16); b.limb([(0, .55, -1.02), *w[1:]], [.068, .072, .066, .056, .046, .036, .027, .019, .012], 'smoke>ash', .025, n=3)
    # the furnace deep in the chest, and its two doors of crust
    b.ball((0, .425, .275), (.150, .135, .045), 'fire', .004)
    def slab(m):
        def f(u, v): a = (v-.5)*2; x = .003+.185*u*(1-.16*a*a); y = .425+a*.165*(1-.22*u**2)+.012*np.sin(u*9+m); return np.array([x*m, y+.008*np.sin(v*11), .342-.050*u**2-.030*a*a+.006*np.sin(u*13+v*7+m)])
        return f
    for m, n in ((1, 'door_l'), (-1, 'door_r')): b.sheet(n, slab(m), 9, 10, .036, 'slab')
    C.paint(b, .017, '#FFD98A', '#FF7A22', '#1A0F12'); F.paint(b, .010, '#FFC870', '#F2641C', '#1A0F12'); [D.paint(b, .015, '#FFD98A', '#FF7A22', '#1A0F12', on=n) for n in ('door_l', 'door_r')]
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(p-HB, axis=1), .05, .10), '#FF8A34', on='horn', much=.9); b.patch(lambda p, n, q: smooth(-n[:, 2]*0+np.exp(-np.abs(p[:, 1]-.80)/.09)*noise(p, 6)*(p[:, 2] < .25), .42, .7), '#B8431C', on='flesh', much=.55)
    b.patch(lambda p, n, q: smooth(noise(p, 9)*.6+noise(p, 19)*.4, .55, .68)*smooth(n[:, 1], .1, .7), '#7C6E6E', on='flesh', much=.35)
HB = np.array([-.424*1.24, (.782-.60)*1.24+.685, (.722-.50)*1.24+.48]); D = Crust(3, 26, (-.2, .22, .2), (.2, .62, .4), lambda p: np.full(len(p), .95), .03)
raw("nian_b", grown, size=2048, flesh=17000, face=1.7)
fire = part('nian_b', 'eye')
def glow(p, c):
    hot = smooth(c[:, 0]-c[:, 2], .30, .62)*smooth(c[:, 0], .5, .8); return np.clip(np.maximum(hot, .6*C.glow(p, .018)*smooth(c[:, 0]-c[:, 2], .08, .30))+fire(p, c)+.8*F.glow(p, .015), 0, 1)
CARE['nian_b'] = (('eye',), 500); S = lambda *n: part('nian_b', *n)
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
