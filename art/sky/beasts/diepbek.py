"""ECHO ISLES - Diepbek, the third giant: what lives under the black lake. You see a friendly paper lantern first. Behind it, a mouth as wide as a gate with
teeth like glass needles, and through the thin skin of its belly the lights of everything it swallowed. It stands in the water: below y = 0 there is nothing."""
from _deep import CARE, Crust, known, make, mirror, noise, np, part, raw, smooth, unit
O = np.array([0, .50, .30])                                                    # the middle of the mouth
def rim(a, up):
    """The edge of the mouth: a = -1 .. 1 from one corner to the other; the upper or the lower jaw."""
    q = a*1.45; x = np.sin(q)*.345; z = .30+np.cos(q)*.315
    return np.array([x, (.655+.055*np.cos(q*1.0)-.10*abs(a)**3) if up else (.340-.085*np.cos(q)+.155*abs(a)**3), z-.03*(not up)*0+(.0 if up else .035)])
def grown(b):
    b.skin('wet', '#1B2430', deep='#070B14', light='#5C7C8C', brush=.10, grain=11, edge=.7, shade=.85); b.skin('back', '#141A26', deep='#05070E', light='#4A6474', brush=.12, grain=16, edge=.8, shade=.9); b.skin('belly', '#3A5A68', deep='#142634', light='#A8DCE0', brush=.10, grain=8, edge=.5, shade=.6)
    b.skin('gum', '#5E2C44', deep='#1E0C1C', light='#A86078', brush=.12, grain=14, shade=.9); b.skin('throat', '#12070F', deep='#050208', light='#3A1428', brush=.08, shade=.9); b.skin('needle', '#CFE6E0', deep='#5A7C84', light='#FFFFFF', brush=.05, edge=.6, shade=.5); b.skin('fin', '#22384A', deep='#0A121E', light='#7FB8C4', brush=.14, grain=14, edge=.8, shade=.6)
    b.skin('stalk', '#1A2230', deep='#080B14', light='#5A7484', brush=.08, edge=.7); b.skin('paper', '#FFD48A', deep='#F09A48', light='#FFF3CE', brush=.06, grain=10, edge=.3, shade=.25); b.skin('cap', '#5A2430', deep='#240E16', light='#B06860', brush=.08); b.skin('tassel', '#C8483C', deep='#5E1C20', light='#F0906A', brush=.08); b.skin('light', '#BFF4FF', deep='#6FCBE8', light='#FFFFFF', brush=.10, grain=10, shade=.2)
    # the skull: broad, low, more gate than head; the back a wall that runs down into the water
    b.ball((0, .74, .16), (.335, .165, .34), 'back', .08); b.ball((0, .765, .34), (.315, .105, .275), 'back', .06); b.ball((0, .60, -.02), (.355, .30, .30), 'back', .08); b.ball((0, .84, -.06), (.22, .13, .25), 'back', .08)
    b.ball((0, .30, -.22), (.335, .36, .34), 'wet', .10); b.ball((0, .12, .02), (.33, .30, .33), 'belly', .09); b.ball((0, .08, -.45), (.24, .27, .26), 'wet', .09); b.limb([(0, .28, -.42), (0, .20, -.68), (0, .10, -.88), (0, -.06, -1.04)], [.20, .14, .10, .07], 'back', .08)
    # the lower jaw: a trough that sticks out before the upper one
    b.limb([rim(a, False)*[1, 1, 1]+np.array([0, -.075, -.01]) for a in np.linspace(-1, 1, 11)], [.070, .078, .082, .080, .076, .074, .076, .080, .082, .078, .070], 'wet', .05); b.ball((0, .175, .30), (.27, .10, .27), 'belly', .07)
    b.limb([rim(a, True)+np.array([0, .050, -.012]) for a in np.linspace(-1, 1, 11)], [.055, .062, .066, .064, .062, .060, .062, .064, .066, .062, .055], 'back', .05)
    # the hole itself
    b.ball((0, .495, .36), (.275, .150, .285), 'throat', .02, cut=True); b.ball((0, .47, .16), (.20, .13, .22), 'throat', .02, cut=True)
    # the cheeks: a skin from lip to lip, that stretches when it opens
    for m in (1, -1): b.sheet('cheek', lambda u, v, m=m: np.array([(.342+.012*np.sin(v*np.pi)-.02*u)*m, .625-.255*v, .335-.30*u-.075*np.sin(v*np.pi)*(1-u)]), 7, 8, .016, *(('wet', 1, False, False, 'gum') if m < 0 else ('gum', 1, False, False, 'wet')))
    b.limb([rim(a, True)+np.array([0, .008, -.022]) for a in np.linspace(-.96, .96, 11)], [.024]*11, 'gum', .012); b.limb([rim(a, False)+np.array([0, -.012, -.022]) for a in np.linspace(-.96, .96, 11)], [.026]*11, 'gum', .012); b.ball((0, .345, .34), (.17, .045, .20), 'gum', .02)
    # eyes: small, pale, far apart, blind to everything but light
    b.ball((.236, .812, .425), (.060, .046, .062), 'back', .04, both=True); b.eye((.262, .816, .470), .031, (.55, .02, 1), iris='#A8F0EE', white='#4C98A8', pupil='#050B12', ring='#1E4A5A', size=.98, dot=.74, slit=.30)
    b.limb([(.165, .835, .505), (.235, .850, .492), (.300, .846, .440), (.330, .815, .37)], [.020, .026, .026, .018], 'back', .014, both=True)
    for x, y, z, r in ((.085, .905, .250, .026), (.180, .870, .180, .034), (.250, .790, .080, .030), (.130, .940, .020, .032), (.300, .640, -.040, .036), (.230, .840, -.150, .030), (.330, .420, -.150, .036), (.285, .600, -.250, .030)): b.ball((x, y, z), (r, r, r), 'back', .025, both=True)
    # needles: long and short through each other, never straight
    R = np.random.default_rng(12)
    for up, n in ((True, 17), (False, 19)):
        for i in range(n):
            a = (i+.5)/n*2-1; a += R.normal()*.012; p = rim(a, up)+[0, .012 if up else -.018, -.014]; big = (.055+.155*(i % 3 == 1)+.055*(i % 3 == 2))*(1-.45*abs(a)**2)*(1 if up else 1.12); s = -1 if up else 1; o = np.array([np.sin(a*1.45), 0, np.cos(a*1.45)]); q = R.normal(size=3)*.018
            b.tube('needle_u' if up else 'needle_d', [p, p+[0, s*big*.5, 0]+o*(.030 if not up else .022)+q*.5, p+[0, s*big, 0]+o*(.004 if not up else -.012)+q], [.0105+big*.035, .0085+big*.022, .001], 'needle', 6, 3)
    # the stalk: out of its forehead, up, over, and down before its mouth, and there it hangs, small and warm
    b.tube('stalk', [(0, .90, .16), (0, 1.09, .19), (0, 1.235, .33), (0, 1.27, .53), (0, 1.19, .70), (0, 1.06, .775), (0, 1.005, .780)], [.040, .027, .020, .016, .013, .010, .008], 'stalk', 8, 5); [b.lathe('stalk', [(0, -.016), (r, -.006), (r*.9, .006), (0, .016)], 'stalk', p, d, n=8, more=1) for r, p, d in ((.040, (0, 1.05, .175), (0, 1, .2)), (.032, (0, 1.20, .28), (0, .7, 1)), (.027, (0, 1.272, .50), (0, 0, 1)))]
    c = np.array([0, .895, .780]); H = .098
    b.lathe('paper', [(.030, -H), (.062, -H*.80), (.092, -H*.42), (.104, 0), (.092, H*.42), (.062, H*.80), (.030, H)], 'paper', c, (0, 1, 0), n=16, more=3); b.lathe('cap', [(0, -.016), (.042, -.014), (.046, 0), (.034, .014), (0, .018)], 'cap', c+[0, H, 0], (0, 1, 0), n=12, more=1); b.lathe('cap', [(0, -.014), (.034, -.010), (.042, .004), (.036, .014), (0, .016)], 'cap', c-[0, H, 0], (0, 1, 0), n=12, more=1)
    for i in range(5): t = i*2*np.pi/5; b.tube('tassel', [c+[np.cos(t)*.010, -H-.01, np.sin(t)*.010], c+[np.cos(t)*.018, -H-.07, np.sin(t)*.018], c+[np.cos(t)*.022, -H-.135, np.sin(t)*.022]], [.009, .008, .003], 'tassel', 5, 2)
    # what it swallowed: lamps under the skin of the belly, in the dark behind two flaps
    b.ball((0, .175, .345), (.115, .060, .05), 'belly', .02)
    # gills: on each side three slits with light behind, and one great cover over them that can lift
    for i in range(3): b.limb([(.338-.02*i, .52-.03*i, -.065-.085*i), (.372-.02*i, .36, -.095-.085*i), (.345-.02*i, .20+.03*i, -.075-.085*i)], [.014, .022, .014], 'light', .006, both=True)
    def cover(m):
        def f(u, v): a = (v-.5)*2; r = np.sqrt(max(0, 1-a*a*.92)); return np.array([(.352+.052*np.sin(u*2.6)*r)*m, .365+a*.225+.02*np.sin(u*3), .035-u*.36*r+.012*np.sin(v*17)*u])
        return f
    for m, n in ((1, 'gill_l'), (-1, 'gill_r')): b.sheet(n, cover(m), 9, 10, .020, *(('wet', 1, False, False, 'gum') if m > 0 else ('gum', 1, False, False, 'wet')))
    # fins like torn sails: one along the back, two great hands that lean on the water
    def back(u, v): z = .06-u*.92; base = np.interp(-z, [-.1, .15, .4, .7, .95], [.93, .88, .60, .30, .06]); tip = (.30*np.sin(u*2.9)**.7+.05)*(1+.22*np.sin(u*31))*v; return np.array([.016*np.sin(u*9+v*3)*v, base-.02+tip, z-.18*v*v-.03*v*np.sin(u*31)])
    b.sheet('sail', back, 26, 6, .012, 'fin'); [b.tube('ray', [back(u, 0), back(u, .5), back(u, 1.04)], [.017, .011, .002], 'stalk', 5, 3) for u in (.06, .20, .34, .48, .62, .76, .90)]
    def hand(m):
        def f(u, v): t = -.35+v*1.75; L = .11+u*(.46+.05*np.cos(v*np.pi*8)); return np.array([(.30+L*np.cos(t*.62)*.92)*m, .30+.20*np.sin(u*2.2)-u*u*.30+.02*np.sin(v*9), .16+L*np.sin(-t*.95+.75)*.95])
        return f
    for m, n in ((1, 'fin_l'), (-1, 'fin_r')): g = hand(m); b.sheet(n, g, 12, 16, .013, 'fin'); [b.tube(n, [g(0, v), g(.35, v), g(.7, v), g(1.04, v)], [.028, .021, .014, .002], 'stalk', 6, 3) for v in (.0, .25, .5, .75, 1.)]
    # paint: wet spots, the lamps shining through the belly, dots of light along the side
    for x, y, z, r, c in LAMPS: b.patch(lambda p, n, q, o=np.array([x, y, z]), r=r: 1-smooth(np.linalg.norm(p-o, axis=1), r*.35, r*1.5), '#2F6E7C', on='flesh', much=.7); b.patch(lambda p, n, q, o=np.array([x, y, z]), r=r: 1-smooth(np.linalg.norm(p-o, axis=1), r*.25, r*.95), c, on='flesh', much=.95)
    b.patch(lambda p, n, q: (1-smooth(DOT(p), .007, .013)), '#A6F0FF', on='flesh', much=.95); b.patch(lambda p, n, q: smooth(noise(p, 7)*.55+noise(p, 17)*.45, .56, .66), '#34495A', on='flesh', much=.55); b.patch(lambda p, n, q: 1-smooth(p[:, 1], .0, .10), '#0A0F18', on='flesh', much=.5)
    b.patch(lambda p, n, q: smooth(np.abs(((q[:, 1]*7) % 1)-.5), .36, .46), '#D8843C', on='paper', much=.7); b.patch(lambda p, n, q: smooth(q[:, 0], .6, 1)*.8, '#6FB8C8', on=['sail', 'fin_l', 'fin_r'], much=.5)
    b.patch(lambda p, n, q: (p[:, 2] > .02)*(np.abs(p[:, 0]) < .30)*(p[:, 1] > .32)*(p[:, 1] < .66)*(1-smooth(p[:, 2], .16, .40))*.8, '#050208', on='flesh', much=.8)
LAMPS = [(x*m, y, z, r, c) for x, y, z, r, c in ((.150, .100, .335, .050, '#FFC870'), (.262, .130, .185, .042, '#BFF4FF'), (.055, .060, .372, .036, '#BFF4FF'), (.300, .060, .030, .046, '#FFC870'), (.215, .055, .285, .030, '#D8F8C8'), (.318, .200, .055, .032, '#D8F8C8')) for m in (1, -1)]
_q = lambda x, y, z: np.array([0, .12, .02])+(np.array([x, y, z])-[0, .12, .02])/np.linalg.norm((np.array([x, y, z])-[0, .12, .02])/[.33, .30, .33])*1.03; LAMPS = [(*_q(x, y, z), r*1.35, c) for x, y, z, r, c in LAMPS]      # on the skin of the belly
LINE = np.array([(np.interp(t, [0, .3, .6, 1], [.300, .372, .345, .090]), np.interp(t, [0, .3, .6, 1], [.62, .62, .46, .22]), np.interp(t, [0, .3, .6, 1], [.18, -.06, -.36, -.88])) for t in np.linspace(0, 1, 15)])
def DOT(p): return np.min([np.hypot(p[:, 1]-y, p[:, 2]-z) for _, y, z in LINE], axis=0)+(np.abs(p[:, 0]) < .05)*1.
raw('diepbek_b', grown, size=2048, flesh=13000, face=1.7)
CARE['diepbek_b'] = (('eye', 'paper'), 1100); S = lambda *n, k=1.0: part('diepbek_b', *n, k=k)
def glow(p, c):
    g = np.clip(S('paper')(p, c)+S('eye')(p, c)*.8, 0, 1)
    for x, y, z, r, _ in LAMPS: g = np.maximum(g, np.exp(-(np.linalg.norm(p-[x, y, z], axis=1)/(r*.9))**2))
    return np.maximum(g, smooth(c.min(1), .50, .74)*smooth(c[:, 2]-c[:, 0], .06, .2)*(1-S('needle_u', 'needle_d', 'sail', 'fin_l', 'fin_r')(p, c)))+S('needle_u', 'needle_d')(p, c)*.20*smooth(p[:, 2], .30, .55)
make('diepbek', b=dict(tall=6.6*1.29, mid=-.02, near=13000, middle=5400, far=2100, quality=62, glow=glow, shine=lambda p, c: .55*S('flesh', 'gill_l', 'gill_r')(p, c)+.6*S('needle_u', 'needle_d')(p, c), eye=(0, 0, 0), lid='#141A26', lift=0, light=1, vivid=1, fat={'wl1': .12, 'wr1': .12},
  stiff={'jaw': S('needle_d'), 'head': S('needle_u'), 'wl1': S('gill_l'), 'wr1': S('gill_r'), 'x_lamp': S('paper', 'cap', 'tassel')}, bones='''
    hips  -     0 .200 -.200
    spine hips  0 .330 -.150
    chest spine 0 .450 -.080
    head  chest 0 .600 -.020   > 0 .740 .350
    jaw   head  0 .400 .020    > 0 .270 .560
    x_s1  head  0 .90 .16      > 0 1.16 .24
    x_s2  x_s1  0 1.16 .24     > 0 1.27 .53
    x_s3  x_s2  0 1.27 .53     > 0 1.06 .775
    x_lamp x_s3 0 1.04 .776    > 0 .84 .780
    wl1   chest .365 .365 -.310 > .400 .365 -.33
    pl1   hips  .300 .300 .160 > .560 .320 .160
    pl2   pl1   .560 .320 .160 > .820 .120 .160
    tail1 hips  0 .240 -.500
    tail2 tail1 0 .150 -.760   > 0 -.04 -1.02
    x_b1  chest 0 .900 -.05    > 0 1.12 -.20
    x_b2  hips  0 .600 -.38    > 0 .900 -.55
'''))
