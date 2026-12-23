"""ECHO ISLES - Lampio, a young carp that is a paper lantern, and Karpion, the long festival lantern he becomes: bamboo hoops, fins of
folded paper, a candle in the belly. He swims through the air. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
from _raw import hang, make, np, part, raw, smooth, unit
def paper(b):
    b.skin('paper', '#FFF1D6', deep='#E3A26A', light='#FFFDF2', brush=.05, grain=22, shade=.5); b.skin('fin', '#F2643C', deep='#B4302C', light='#FFD9A0', brush=.08, grain=20, shade=.4, edge=.5); b.skin('gold', '#E5AE45', deep='#9A5E22', light='#FFF0AE', brush=.10, shade=.6, edge=.9)
    b.skin('red', '#D9402F', deep='#8C1F27', light='#FFA77C', brush=.08, shade=.55); b.skin('bamboo', '#D9A85C', deep='#8F5C2A', light='#FBE4A6', brush=.12, shade=.6)
def ring(b, z, yc, name, r, skin, tip=0, out=.002, n=34, z2=None):
    """A bamboo hoop right on the paper, at z, round the height yc."""
    a = np.linspace(0, 2*np.pi, n+1); d = np.c_[np.sin(a), np.cos(a), np.zeros(n+1)]; k = np.tan(np.radians(tip)); lo, hi = np.zeros(n+1), np.full(n+1, .5); o = np.array([0, yc, z]); at = lambda t: o+d*t[:, None]+np.c_[np.zeros((n+1, 2)), d[:, 1]*t*k]
    for _ in range(22): m = (lo+hi)/2; ins = b.field(at(m)) < 0; lo = np.where(ins, m, lo); hi = np.where(ins, hi, m)
    b.tube(name, at(lo+out), r, skin, 5, 1)
def scales(z0, z1, yc, step, turns, width):
    """Drawn scales: rows of arcs, open to the tail."""
    def f(p, n, q):
        s = (p[:, 2]-z0)/step; a = np.arctan2(p[:, 0], p[:, 1]-yc)/(2*np.pi)*turns; o = np.zeros(len(p))
        for i in (0, 1): row = np.floor(s)+i; u = (a+.5*(row % 2)) % 1-.5; w = s-row; d = np.hypot(u*1.15, w); o = np.maximum(o, (1-smooth(np.abs(d-.60), width*.4, width))*(w < .02))
        return o*smooth(p[:, 2], z0, z0+step)*(1-smooth(p[:, 2], z1-step, z1))
    return f
def fan(b, name, root, out, wide, R, half, n, notch=0, pleat=.010, skin='fin', curl=.0, thick=.012, nu=26, side=None, long=None):
    """Folded paper: from the root it opens to `half` degrees on both sides, in the plane of out and wide."""
    root, o, w = np.array(root, float), unit(np.array(out, float)), unit(np.array(wide, float)); s = np.cross(o, w) if side is None else np.array(side, float)
    def f(u, v): a = (u-.5)*2; g = np.radians(half*a); r = R*(1-notch*np.exp(-(a/.42)**2))*(1+.05*np.cos(a*np.pi*n))*(1 if long is None else long(a)); return root+(o*np.cos(g)+w*np.sin(g))*r*(.06+.94*v)+s*(pleat*np.sin(a*np.pi*n)*v+curl*v*v*R)
    b.sheet(name, f, nu, 7, thick, skin); b.patch(lambda p, n_, q, n=n: (1-smooth(np.abs((q[:, 0]*n+.5) % 1-.5), .05, .11))*smooth(q[:, 1], .02, .1), '#F6C65C', on=name, much=.75); b.patch(lambda p, n_, q: smooth(q[:, 1], .52, .98), '#FFE9C4', on=name, much=.8); b.patch(lambda p, n_, q: smooth(q[:, 1], .93, .985), '#E9A03E', on=name, much=.8)
def tassel(b, top, h, r, name='tassel', knot='gold'):
    x, y, z = top; b.tube(name, [(x, y, z), (x, y-h*.30, z)], [r*.22, r*.22], knot, 6, 1); b.lathe(name, [(0, -r*.8), (r*.62, -r*.5), (r*.72, 0), (r*.5, r*.55), (0, r*.8)], knot, (x, y-h*.34, z), n=9, more=1); b.lathe(name, [(0, -h*.52), (r*.98, -h*.50), (r*.86, -h*.2), (r*.55, -r*.35), (0, -r*.2)], 'red', (x, y-h*.40, z), n=12, more=2, wave=lambda w, t: 1+.10*np.cos(w*2*np.pi*6))
def blush(b, at, r): b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), '#F58A78', on='flesh', much=.7)
def koi(b, spots, colour='#E8502F'):
    """The red of a carp: a few big spots with a soft wavy edge."""
    from _raw import noise
    for at, r in spots: b.patch(lambda p, n, q, at=np.array(at), r=np.array(r): 1-smooth(np.linalg.norm((p-at)/r, axis=1)+(noise(p, 13)-.5)*.35, .92, 1.02), colour, on='flesh', much=.95)
# ---------------------------------------------------------------- young: round as a lantern
def young(b):
    paper(b); Y = .40
    b.ball((0, Y, .10), (.225, .245, .265), 'paper'); b.ball((0, Y+.005, .245), (.172, .175, .150), 'paper', .08); b.limb([(0, Y, -.02), (0, Y+.01, -.20), (0, Y+.02, -.345)], [.175, .098, .052], 'paper', .08)
    b.eye((.092, Y+.045, .285), .108, (.82, .06, .92), iris='#3E2A78', size=.88, dot=.62, ring='#231544')
    koi(b, (((.02, Y+.23, .24), (.135, .13, .125)), ((-.13, Y+.17, -.02), (.15, .16, .12)), ((.14, Y+.10, -.13), (.12, .13, .10)), ((.02, Y+.05, -.33), (.09, .09, .06)), ((.20, Y-.06, .03), (.05, .07, .06))))
    b.patch(scales(-.30, .13, Y, .062, 15, .13), '#E9A54A', on='flesh', much=.55); b.patch(lambda p, n, q: smooth(Y-.10-p[:, 1], 0, .13)*smooth(n[:, 1]*-1, -.1, .6), '#FFD27A', on='flesh', much=.55)
    b.line([(.088, Y-.026, .37), (.052, Y-.062, .392), (0, Y-.074, .40), (-.052, Y-.062, .392), (-.088, Y-.026, .37)], .0095, '#7A2A28'); b.line([(.026, Y+.012, .40), (.032, Y+.006, .40)], .008, '#A4553A', both=True, fade=False); blush(b, (.150, Y-.045, .335), (.050, .036, .055))
    for z, k in ((.135, 4), (.015, 0), (-.105, -5), (-.215, -7)): ring(b, z, Y, 'hoop', .0078, 'bamboo', k)
    ring(b, -.325, Y+.02, 'cuff', .016, 'gold')
    fan(b, 'tail_up', (0, Y+.025, -.335), (0, .55, -1), (0, 1, .55), .335, 33, 5, pleat=.013, long=lambda a: 1+.10*a); fan(b, 'tail_low', (0, Y+.01, -.335), (0, -.55, -1), (0, 1, -.55), .30, 31, 5, pleat=.013, long=lambda a: 1-.10*a)
    fan(b, 'dorsal', (0, Y+.175, -.06), (0, 1, -.42), (0, .42, 1), .235, 46, 6, pleat=.010, long=lambda a: 1-.12*a)
    for m, s in ((1, 'l'), (-1, 'r')): fan(b, 'fin_'+s, (.188*m, Y-.085, .115), (m*.86, -.30, -.62), (m*.52, .18, .84), .245, 40, 5, pleat=.011, side=(0, 1, 0), curl=.12)
    b.tube('loop', [(0, Y+.236, .115), (0, Y+.285, .125), (0, Y+.325, .115), (0, Y+.29, .10), (0, Y+.245, .10)], [.009]*5, 'gold', 6, 3); tassel(b, (0, Y-.235, .10), .185, .036)
    for m in (1, -1): b.tube('whisk', [(.085*m, Y-.050, .368), (.135*m, Y-.085, .395), (.165*m, Y-.140, .385), (.185*m, Y-.165, .40)], [.0115, .010, .008, .003], 'gold', 6, 3)
# ---------------------------------------------------------------- grown: a festival lantern of four parts, sails and small lanterns
def grown(b):
    paper(b); b.skin('crown', '#F0B63C', deep='#A5601F', light='#FFF4B4', brush=.10, shade=.5, edge=1); b.skin('lamp', '#FF9A4A', deep='#D9482E', light='#FFE9A8', brush=.06, shade=.3); Y = .56
    b.ball((0, Y, .50), (.158, .162, .190), 'paper'); b.ball((0, Y-.015, .615), (.112, .100, .110), 'paper', .07)
    for z, y, r, l in ((.285, -.006, .186, .152), (.055, .0, .190, .158), (-.165, .012, .158, .145), (-.355, .028, .112, .125)): b.ball((0, Y+y, z), (r*.94, r, l), 'paper', .030)
    b.limb([(0, Y, .45), (0, Y, .05), (0, Y+.02, -.25), (0, Y+.045, -.50)], [.125, .135, .095, .046], 'paper', .03)
    b.eye((.090, Y+.034, .560), .088, (.80, .06, .84), iris='#3E2A78', size=.82, dot=.58, ring='#231544', high=.05); b.limb([(.060, Y+.118, .625), (.110, Y+.120, .600), (.150, Y+.088, .540)], [.011, .017, .010], 'red', .012, both=True)
    koi(b, (((0, Y+.15, .50), (.125, .11, .17)), ((.09, Y+.15, .27), (.16, .15, .12)), ((-.12, Y+.13, .06), (.16, .17, .15)), ((.10, Y+.12, -.14), (.13, .15, .13)), ((-.05, Y+.10, -.36), (.12, .13, .11)), ((-.17, Y-.05, .29), (.07, .08, .08)), ((.17, Y-.06, .04), (.07, .09, .07))), '#D8402C')
    b.patch(scales(-.46, .40, Y, .058, 17, .12), '#DE9A3C', on='flesh', much=.7); b.patch(lambda p, n, q: smooth(Y-.07-p[:, 1], 0, .12)*smooth(-n[:, 1], -.1, .6), '#FFCF70', on='flesh', much=.6)
    b.line([(.098, Y-.022, .655), (.056, Y-.058, .702), (0, Y-.070, .718), (-.056, Y-.058, .702), (-.098, Y-.022, .655)], .0095, '#6A2226'); b.line([(.026, Y+.010, .710), (.032, Y+.004, .712)], .008, '#8A3A30', both=True, fade=False); blush(b, (.132, Y-.040, .610), (.045, .032, .055))
    for z, y, r in ((.395, 0, .0115), (.170, 0, .0115), (-.055, .005, .0115), (-.262, .02, .0115), (-.445, .038, .014)): ring(b, z, Y+y, 'hoop', r, 'gold', 0, out=.001)
    for z, y in ((.285, -.006), (.055, 0), (-.165, .012)): ring(b, z, Y+y, 'rib', .0055, 'bamboo', 0, out=0)
    fan(b, 'tail_up', (0, Y+.055, -.480), (0, .62, -1), (0, 1, .62), .50, 32, 6, pleat=.016, nu=30, long=lambda a: 1+.22*a); fan(b, 'tail_low', (0, Y+.030, -.480), (0, -.62, -1), (0, 1, -.62), .45, 30, 6, pleat=.016, nu=30, long=lambda a: 1-.22*a)
    fan(b, 'dorsal', (0, Y+.085, .02), (0, 1, -.50), (0, .50, 1), .385, 56, 9, pleat=.012, nu=40, long=lambda a: 1-.16*a-.10*a*a); fan(b, 'anal', (0, Y-.06, -.24), (0, -1, -.75), (0, -.75, 1), .22, 34, 4, pleat=.010, nu=16)
    for m, s in ((1, 'l'), (-1, 'r')):
        fan(b, 'fin_'+s, (.145*m, Y-.075, .300), (m*.92, -.16, -.55), (m*.50, .10, .86), .43, 42, 7, pleat=.014, nu=32, side=(0, 1, 0), curl=.16)
        b.tube('whisk', [(.090*m, Y-.050, .655), (.150*m, Y-.080, .705), (.205*m, Y-.040, .700), (.250*m, Y-.085, .665), (.300*m, Y-.060, .650)], [.013, .0115, .010, .008, .003], 'gold', 6, 4)
        b.tube('crown', [(.045*m, Y+.135, .555), (.070*m, Y+.215, .530), (.120*m, Y+.265, .475), (.125*m, Y+.325, .430)], [.020, .017, .012, .003], 'crown', 7, 3); b.tube('crown', [(.080*m, Y+.232, .515), (.075*m, Y+.285, .510), (.100*m, Y+.320, .505)], [.012, .010, .003], 'crown', 6, 2)
    b.lathe('crown', [(0, -.02), (.026, -.01), (.030, .015), (.018, .045), (0, .075)], 'crown', (0, Y+.155, .555), n=10, more=2)
    for z, y, h, r in ((.285, -.172, .17, .040), (-.055, -.150, .15, .034)):                       # small lanterns under him
        t = Y+y; b.tube('lamp', [(0, t+.02, z), (0, t-.05, z)], [.006, .006], 'gold', 5, 1); b.lathe('lamp', [(0, -r*1.0), (r*.55, -r*.95), (r*1.12, -r*.45), (r*1.18, r*.1), (r*.95, r*.65), (r*.5, r*.95), (0, r*1.0)], 'lamp', (0, t-.05-r, z), n=14, more=2, wave=lambda w, k: 1+.04*np.cos(w*2*np.pi*7)); b.lathe('lamp', [(0, -.010), (r*.55, -.010), (r*.55, .010), (0, .010)], 'gold', (0, t-.05, z), n=9, more=1, soft=False); tassel(b, (0, t-.05-r*2+.004, z), h*.75, r*.55, 'lamp')
fins = ('fin_l', 'fin_r', 'tail_up', 'tail_low', 'dorsal')
light = lambda name, y, z, r: lambda p, c: .62*part(name, 'flesh')(p, c)*np.exp(-(((p[:, 1]-y)/r)**2+((p[:, 2]-z)/(r*2.2))**2))+.22*part(name, 'flesh')(p, c)+.16*part(name, *fins)(p, c)
if __name__ == '__main__':
    raw('lampio_a', young); raw('lampio_b', grown); hang('lampio_a', 'tassel', ('x_tas', .18), ('x_tas', 0)); 
    make('lampio',
      a=dict(tall=.78, mid=.02, near=5200, glow=light('lampio_a', .33, .10, .22), stiff={'x_top': part('lampio_a', 'dorsal'), 'head': part('lampio_a', 'loop'), 'b3': part('lampio_a', 'tail_up', 'tail_low'), 'wl1': part('lampio_a', 'fin_l'), 'wr1': part('lampio_a', 'fin_r')}, eye=(0, 0, 0), fat={'head': 1.4}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .40 .02
        chest hips   0 .40 .10
        head  chest  0 .41 .18     > 0 .41 .40
        b1 hips      0 .40 -.09
        b2 b1        0 .415 -.22
        b3 b2        0 .42 -.335   > 0 .42 -.62
        x_top hips   0 .58 -.04    > 0 .78 -.14
        x_tas hips   0 .17 .10     > 0 0 .10
        wl1 chest    .18 .315 .115 > .36 .24 -.02
        x_wh_l head  .085 .35 .368 > .185 .235 .40'''),
      b=dict(tall=1.55, mid=.0, near=6800, quality=80, glow=lambda p, c: light('lampio_b', .52, .08, .22)(p, c)+.9*part('lampio_b', 'lamp')(p, c)*(c[:, 0] > .75), stiff={'x_top': part('lampio_b', 'dorsal'), 'head': part('lampio_b', 'crown'), 'b5': part('lampio_b', 'tail_up', 'tail_low'), 'b3': part('lampio_b', 'anal')}, eye=(0, 0, 0), fat={'head': 1.4}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .56 .17
        chest hips   0 .56 .30
        head  chest  0 .56 .42     > 0 .56 .70
        b1 hips      0 .56 .05
        b2 b1        0 .565 -.06
        b3 b2        0 .575 -.17
        b4 b3        0 .585 -.32
        b5 b4        0 .60 -.47    > 0 .60 -.95
        x_top hips   0 .74 .02     > 0 1.0 -.14
        x_l1 hips    0 .39 .285    > 0 .15 .285
        x_l2 b2      0 .41 -.055   > 0 .20 -.055
        wl1 chest    .145 .485 .300 > .32 .45 .20
        wl2 wl1      .32 .45 .20   > .52 .42 .05
        x_wh_l head  .09 .51 .655  > .30 .50 .65'''))
