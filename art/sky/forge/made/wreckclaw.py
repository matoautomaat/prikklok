"""The Wreckclaw of Ebbstone Coast: a crab that wears the bow of a lost boat. Ribs and planks stand up from its shell, a lamp still burns in them, and one of its claws is as
large as the rest of it. Half buried it is only another wreck on the sand."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 33, .0068, 1024
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
LEGS = dict(a=([.235, .250, .120], [.480, .395, .215], [.600, .050, .290], [.615, .000, .305]), b=([.255, .245, -.010], [.545, .415, -.010], [.680, .050, -.020], [.700, .000, -.020]), c=([.235, .245, -.140], [.490, .390, -.240], [.610, .050, -.345], [.625, .000, -.365]))
BIG = [arr(p) for p in ([.215, .245, .225], [.395, .330, .330], [.400, .250, .470])]; SMALL = [arr(p) for p in ([-.200, .240, .235], [-.330, .300, .330], [-.290, .215, .450])]
LAMP = arr([.045, .590, .075])
PACK = dict(tall=1.55, near=3300, middle=1650, far=820, size=512, quality=76, bones=f"""
    hips - 0 .250 -.060\nhead hips 0 .265 .200 > 0 .250 .320
    pl1 hips {t(BIG[0])}\npl2 pl1 {t(BIG[1])}\npl3 pl2 {t(BIG[2])} > .290 .220 .720\npr1 hips {t(SMALL[0])}\npr2 pr1 {t(SMALL[1])} > -.200 .190 .580
    """+'\n'.join(f'{k}l1 hips {t(a)}\n{k}l2 {k}l1 {t(b)}\n{k}l3 {k}l2 {t(c)} > {t(d)}' for k, (a, b, c, d) in LEGS.items() if k != 'b')+f"\nbl1 hips {t(LEGS['b'][0])}\nbl2 bl1 {t(LEGS['b'][2])} > {t(LEGS['b'][3])}"+f"\nx_lamp hips {t(LAMP+[0, .115, 0])} > {t(LAMP-[0, .05, 0])}")
def rough(P, N): return .0050*fbm(P, 18, 3)+.0060*dents(P, 15, 6)-.0030*ridge(P, 22, 4)
def claw_(w, size, to, side):
    """A claw: a swollen palm, a fixed finger and one that closes on it, both with teeth."""
    w, d = arr(w), unit(arr(to)); u = arr([0, 1, 0]); o = unit(np.cross(u, d))*side; at = lambda z, y, x=0: w+d*z*size+u*y*size+o*x*size
    palm = melt(.03*size, ball(at(.30, .02), (.20*size, .25*size, .30*size)), limb([at(.0, 0), at(.25, .02)], [.11*size, .19*size], n=6))
    fix = limb([at(.45, -.12), at(.78, -.17), at(1.02, -.08), at(1.13, .03)], [.125*size, .095*size, .055*size, .006*size], .8, n=12); mov = limb([at(.42, .17), at(.72, .27), at(1.0, .20), at(1.14, .05)], [.105*size, .085*size, .055*size, .006*size], .8, n=12)
    tooth = [ball(at(z, y), .034*size) for z, y in ((.66, -.06), (.78, -.075), (.90, -.03), (.70, .17), (.84, .17), (.95, .13))]; knob = [ball(at(z, y, x), .045*size) for z, y, x in ((.10, .20, .05), (.25, .27, .0), (.40, .29, .05), (.20, .10, .17), (.36, .04, .19))]
    return melt(.02*size, palm, fix, mov, *knob), melt(.002, *tooth)
def shape(s):
    shell = cut(melt(.03, ball([0, .250, -.030], (.300, .125, .245)), ball([0, .285, -.080], (.230, .125, .190))), ball([0, .05, -.03], (.40, .145, .36)), .03); brow = [both(limb([[.06+.055*i, .285-.010*i, .205-.022*i], [.066+.062*i, .300-.006*i, .262-.030*i]], [.026, .004], n=5), .002) for i in range(4)]
    face = melt(.014, ball([0, .215, .175], (.150, .070, .075)), both(limb([[.030, .205, .235], [.040, .150, .262], [.022, .105, .250]], [.026, .020, .008], n=7), .004))
    leg = lambda a, b, c, d: melt(.012, limb([a, (arr(a)+b)/2+[0, .03, 0], b], [.044, .040, .029], 1.2, n=9), ball(b, .035), limb([b, (arr(b)+c)/2+[.02, .01, 0], c, d], [.030, .026, .016, .003], 1.2, n=10), *[limb([arr(b)*(1-u)+arr(c)*u+[.018, .012, 0], arr(b)*(1-u)+arr(c)*u+[.060, .038, 0]], [.014, .002], n=3) for u in (.15, .45)])
    big, tb = claw_(BIG[2], .400, [-.42, -.06, 1], 1); small, ts = claw_(SMALL[2], .175, [.30, -.05, 1], -1); arms = melt(.014, limb([BIG[0]-[.03, 0, .03], BIG[0], BIG[1]], [.060, .062, .060], n=8), ball(BIG[1], .070), limb([BIG[1], BIG[2]], [.058, .060], n=6), limb([SMALL[0]-[-.03, 0, .03], SMALL[0], SMALL[1]], [.045, .045, .036], n=8), ball(SMALL[1], .042), limb([SMALL[1], SMALL[2]], [.034, .030], n=6))
    s.solid('shell', 'shell', melt(.012, shell, *brow, face), 700, rough, hold=lambda P: .7*step(.12, .20, P[:, 2]), cell=.0068); s.solid('legs', 'shell', both(melt(.001, *[leg(*q) for q in LEGS.values()]), 0), 560, rough, cell=.0066); s.solid('arms', 'shell', arms, 170, rough, cell=.0066)
    s.solid('claw', 'shell', big, 420, rough, hold=lambda P: .6*step(.50, .70, P[:, 2]), bone='pl3', cell=.0060, dense=1.4); s.solid('claw2', 'shell', small, 150, rough, bone='pr2', cell=.0050); s.solid('bite', 'tooth', tb, 70, cell=.0046, bone='pl3', crumbs=6); s.solid('bite2', 'tooth', ts, 36, cell=.0036, bone='pr2', crumbs=4, far=())
    # its eyes: two coals on short stalks, deep under the planks
    s.solid('stalks', 'shell', both(limb([[.060, .285, .205], [.072, .330, .245], [.074, .345, .262]], [.020, .016, .019], n=6), 0), 70, cell=.0050, bone='head', crumbs=6); s.solid('eyes', 'gleam', both(ball([.075, .352, .274], (.0205, .0205, .0205)), 0), 60, cell=.0042, bone='head', crumbs=6, far=True)
    # the wreck: a keel along its back that rises into a stem, five pairs of ribs, planks that still hold on to them, a broken mast with the lamp
    keel = [[0, .330, -.330], [0, .385, -.180], [0, .400, .000], [0, .450, .130], [0, .600, .225], [0, .820, .262], [0, .990, .235]]; s.sweep('keel', 'plank', keel, [.030, .034, .034, .034, .032, .027, .020], 5, 10, .75, up=(1, 0, 0), bone='hips', far=[0, 3, 6, 9], detail=lambda t_, a: .10*np.sin(a*9+t_*4))
    rib = lambda z, w, h, lean: [[.012, .375, z], [w*.62, .400, z-.01], [w, .400+h*.45, z-.02+lean*.4], [w*.96, .400+h*.85, z-.02+lean*.8], [w*.80, .400+h, z-.02+lean]]
    R_ = [(.130, .150, .300, .070), (.040, .215, .385, .040), (-.060, .240, .350, .000), (-.160, .225, .270, -.040), (-.250, .175, .190, -.070)]
    for i, (z, w, h, l) in enumerate(R_):
        for side in (1, -1): q = arr(rib(z, w, h*(1 if side > 0 or i != 1 else .62), l))*[side, 1, 1]; s.sweep(f'rib{i}{"l" if side > 0 else "r"}', 'plank', q, [.022, .022, .019, .016, .008], 4, 6, .8, bone='hips', far=[0, 2, 5])
    def plank(a, b, w, tw): a, b = arr(a), arr(b); return [a, a+(b-a)*.34+[.012*np.sign(a[0]), 0, 0], a+(b-a)*.68+[.008*np.sign(a[0]), 0, 0], b]
    for i, (a, b) in enumerate((([.236, .520, .090], [.228, .500, -.250]), ([.205, .600, .120], [.246, .590, -.130]), ([.190, .445, .110], [.210, .430, -.280]), ([-.236, .500, .100], [-.215, .480, -.265]), ([-.245, .590, .010], [-.238, .565, -.180]), ([-.190, .425, .100], [-.215, .425, -.200]), ([.030, .700, .235], [.215, .655, .070]), ([-.030, .640, .225], [-.212, .590, .080]))): s.sweep(f'plank{i}', 'plank', plank(a, b, 0, 0), [.034, .036, .035, .026], 4, 4, .30, up=(0, 1, 0), twist=.1, bone='hips', far=[0, 3], tip=False, detail=lambda t_, q: .08*np.sin(q*7+t_*9))
    m = [[-.010, .380, -.060], [.010, .640, -.050], [.030, .860, -.010]]; s.sweep('mast', 'plank', m, [.026, .022, .016], 5, 4, bone='hips', far=[0, 3]); s.sweep('arm', 'plank', [[.022, .760, -.030], [.040, .765, .040], [.046, .740, .085]], [.013, .011, .008], 4, 4, bone='hips', far=())
    s.solid('lamp', 'iron', melt(.0006, ring(LAMP+[0, .055, 0], .030, .0060), ring(LAMP-[0, .045, 0], .038, .0070), ball(LAMP+[0, .078, 0], (.027, .019, .027)), *[limb([LAMP+[np.sin(a)*.036, -.045, np.cos(a)*.036], LAMP+[np.sin(a)*.044, .005, np.cos(a)*.044], LAMP+[np.sin(a)*.029, .055, np.cos(a)*.029]], [.0042]*3, n=5) for a in (.5, 2.07, 3.64, 5.21)], limb([LAMP+[0, .09, 0], LAMP+[0, .135, 0]], [.0045, .0045], n=3)), 150, cell=.0036, bone='x_lamp', crumbs=6)
    s.solid('flame', 'gleam', ball(LAMP+[0, .002, 0], (.030, .042, .030)), 44, cell=.0050, bone='x_lamp', crumbs=6, far=True)
    for i, q in enumerate(([[0, .930, .240], [.10, .800, .130], [.205, .775, .060]], [[0, .930, .240], [-.06, .760, .060], [.010, .800, -.035]], [[-.222, .640, .055], [-.16, .560, -.02], [-.235, .600, -.110]])): s.sweep(f'rope{i}', 'rope', q, [.0075]*3, 4, 6, bone='hips', far=())
    s.mane('weed', 'weed', [[.16, .340, .120], [.235, .320, -.080], [-.15, .340, .130], [-.24, .320, -.060], [.12, .330, -.240], [-.10, .335, -.250]], [[1, -.3, .6], [1, -.4, 0], [-1, -.3, .6], [-1, -.4, .1], [.6, -.3, -1], [-.6, -.3, -1]], size=.024, long=.210, fall=1.3, sides=4, rows=5, flat=.3, seed=3, bone='hips', far=())
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def shell(B, m):
        v = .46+.55*(B.fbm(10, 3, m=m)-.5)+.36*B.slope[m]+.18*n[m, 1]; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#170f1d', '#43263a', '#8a4040', '#dc8a5c'); c = B.strokes(c, .010, 2.5, .5, seed=3, mask=m)[m]
        tip = ss(.55, .68, np.abs(P[m][:, 0]))+ss(.66, .84, P[m][:, 2]); c = mix(c, hexa('#1a1018'), np.clip(.75*tip, 0, .8)); under = ss(.1, -.6, n[m, 1]); c = mix(c, hexa('#d9b694'), .45*under); spot = ss(.66, .74, B.fbm(34, 9, m=m))*ss(0, .5, n[m, 1]); return mix(c, hexa('#e9e2cf'), .7*spot)*shut(B, m, .5)
    def plank(B, m): v = .44+.5*(B.fbm(15, 5, m=m)-.5)+.44*B.slope[m]; c = ramp(v, '#1c1716', '#4b3f38', '#8b7a69', '#cabba0'); return mix(c, hexa('#4c6f55'), .55*ss(.54, .70, B.fbm(9, 11, m=m))*ss(.72, .40, P[m][:, 1]))*shut(B, m, .5)
    def weed(B, m): v = .44+.55*(B.fbm(14, 6, m=m)-.5)+.34*B.slope[m]; return ramp(v, '#12231c', '#2c4c38', '#5b7f4b', '#a5b566')*shut(B, m, .35)
    C = B.base(shell=shell, plank=plank, weed=weed, rope=lambda B, m: ramp(.45+.4*(B.fbm(50, 2, m=m)-.5), '#2a211b', '#5f4c38', '#a58a62', '#d8c090'), gleam=lambda B, m: np.tile(hexa('#ffb948'), (m.sum(), 1)), iron=dict(cols=('#15181a', '#33393a', '#5f6a66', '#a3b0a4')), seed=5)
    k = np.exp(-(np.linalg.norm(P-LAMP, axis=1)/.17)**2); m = B.on('plank', 'lamp'); C[m] = mix(C[m], hexa('#ffab45'), .60*k[m]); B.glow[m] = .35*k[m]; B.glow[B.on('gleam')] = 1; m = B.on('eyes'); C[m] = hexa('#ff6a2a'); B.shine[B.on('shell')] = .45; return B.lit(C)
