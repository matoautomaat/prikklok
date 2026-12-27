"""The old lady who was The Uninvited, when somebody has brought her a chair: small, warm, kind, sitting, her hands in her lap round the last bit of thread. Her party hat has
its colours back, bent as it always was. She sits on the chair of uninvited_things.py (seat .46 m); the chair is not in this pack. Metres, y up, +z = where she looks, 0 = the floor under the chair.
    python art/sky/forge/forge.py art/sky/forge/uninvited_lady.py       then the pack goes to web/sky/assets/rose/ (rose/figure.js reads it)
THING=hat: her hat alone, dark underneath, its rim round 0, its point up (hat.pack). In her own pack the hat hangs on x_hat and the thread in her lap on x_ball, so either can be put away."""
import os, numpy as np
from solid import *
LOOSE = os.environ.get('THING') == 'hat'; SEED, CELL, SIZE = 3, .0024 if LOOSE else .0042, 1024
sin, cos, pi = np.sin, np.cos, np.pi
HC, H = arr([0, 1.095, .070]), .118; TIPPED = spin((1, 0, 0), 5); inhead = lambda q: HC+arr(q)*H @ TIPPED.T
HAT, HATWAY = (arr([0, 0, 0]), arr([0, 1., 0])) if LOOSE else (inhead([.10, .86, -.16]), unit(arr([.16, .97, -.14])))
BENT = arr([HAT, HAT+HATWAY*.052, HAT+HATWAY*.100+[.008, 0, 0], HAT+HATWAY*.138+[.036, 0, .008], HAT+HATWAY*.148+[.074, -.014, .016]])
BONES = """hips - 0 .54 -.03
chest hips 0 .72 -.045
head chest 0 .955 .010 > 0 1.20 .05
pl1 chest .150 .870 -.030
pl2 pl1 .205 .690 .020 > .045 .625 .235
hl1 hips .075 .545 .02
hl2 hl1 .085 .535 .33
hl3 hl2 .085 .090 .35 > .085 .03 .46
x_hat head .012 1.196 .050 > .026 1.30 .035
x_ball chest 0 .672 .262 > 0 .71 .262"""
PACK = dict(tall=1.40, near=3600, middle=1700, far=700, size=512, quality=82, soft=5, bones=BONES, only={'skirt': ['hips', 'hl', 'hr'], 'shawl': ['chest'], 'body': ['hips', 'chest']})
if LOOSE: PACK = dict(tall=.165, near=900, middle=480, far=220, size=512, quality=84, bones='hips - 0 .03 0\nchest hips 0 .07 0\nhead chest 0 .11 0 > 0 .15 0')
def face():
    """In sizes of her head: round cheeks that smile."""
    b = [ball((0, .18, -.12), (.82, .84, .88)), ball((0, -.34, .18), (.62, .56, .58)), ball((0, -.74, .42), (.20, .15, .19)), limb([(0, .10, .74), (0, -.10, .94), (0, -.22, 1.02)], [.09, .11, .125]), ball((0, -.24, .97), (.15, .10, .12))]
    for x in (1, -1): b += [ball((.40*x, -.26, .58), (.24, .20, .20)), limb([(.13*x, .47, .76), (.34*x, .45, .73), (.58*x, .30, .52)], [.05, .06, .05]), ball((.30*x, .12, .60), (.18, .13, .17)), ball((.82*x, .02, -.02), (.08, .17, .12))]
    f = melt(.12, *b); f = cut(f, limb([(-.30, -.44, .78), (-.16, -.535, .88), (0, -.56, .92), (.16, -.535, .88), (.30, -.44, .78)], [.016, .030, .032, .030, .016]), .03)
    for x in (1, -1): f = cut(f, limb([(.15*x, .10, .82), (.29*x, .135, .82), (.44*x, .085, .72)], [.018, .042, .018]), .035)
    return f
knit = lambda P, N: .0016*(.5+.5*sin(P[:, 1]*330+2.5*sin(P[:, 0]*260)))
def lap(u, v):
    """Her skirt: over her knees and down to her shoes. u round her (0 at the back), v from the waist down."""
    a = pi+2*pi*u; d = np.clip(v/.42, 0, 1); f = np.clip((v-.42)/.58, 0, 1); front = np.clip(cos(a), 0, 1)**.7; back = np.clip(-cos(a), 0, 1); wide = .135+.122*d-.004*f; deep = np.where(cos(a) > 0, .115+.300*d**.9+.035*f, .115+.065*d)
    x = sin(a)*wide; z = cos(a)*deep-.035; y = .665-.070*d-.012*front*d-(.50*f)*(.35+.65*np.clip(cos(a)+.55, 0, 1)); return np.c_[x*(1+.05*sin(a*7)*f), y-.04*back*d, z+.010*sin(a*11)*f]
def hat(s):
    way = {} if LOOSE else dict(bone='x_hat'); cone = limb(BENT, [.074, .058, .041, .0256, .010], n=20)
    if LOOSE: cone = cut(keep(cone, box(HAT+[0, .5, 0], (.5, .5, .5), .001), .003), ball(HAT, (.062, .036, .062)), .003)        # not a shell: a thin one falls apart in the lighter copies
    s.solid('hat', 'felt', cone, 760 if LOOSE else 300, lambda P, N: .0010*noise(P, 90, 4)-.0012*step(.55, .8, ridge(P, 40, 8)), cell=.0022 if LOOSE else .0030, dense=1.5, **way)
    s.solid('pompon', 'gold', ball(BENT[-1]+[.008, -.003, .005], .024), 120, lambda P, N: .003*noise(P, 170, 3), **way)
def shape(s):
    if LOOSE: return hat(s)
    s.solid('body', 'wool', melt(.03, ball((0, .60, -.040), (.135, .11, .115)), ball((0, .735, -.040), (.125, .13, .105)), ball((0, .845, -.030), (.135, .085, .090)), limb([(0, .87, -.03), (0, .945, .010)], [.055, .046], n=5)), 420, knit)
    s.solid('neck', 'skin', limb([(0, .93, .002), (0, .985, .030), inhead([0, -.18, -.18])], [.038, .040, .050], n=6), 60, bone='head')
    s.solid('arm', 'wool', melt(.016, limb([(.128, .872, -.030), (.185, .775, -.018), (.205, .690, .025)], [.056, .050, .046], n=9), limb([(.205, .690, .025), (.140, .640, .140), (.078, .628, .205)], [.046, .041, .034], n=9)), 260, knit, both=True, twin=True)
    s.solid('cuff', 'lace', limb([(.088, .629, .195), (.070, .627, .213)], [.040, .037], n=4), 60, bone='pl2', both=True, twin=True)
    s.solid('hand', 'skin', melt(.010, limb([(.070, .627, .212), (.030, .622, .245)], [.026, .028], .72, n=6), *[limb([(.036+.004*i, .632-.013*i, .250+.006*i), (-.002, .636-.014*i, .276+.004*i), (-.026, .626-.014*i, .268)], [.0115, .0110, .0085], n=6) for i in range(4)]), 260, bone='pl2', cell=.0026, both=True, twin=True)
    s.solid('ball', 'gold', ball((0, .672, .262), (.040, .036, .038)), 130, lambda P, N: .0014*sin(P[:, 1]*620+260*P[:, 0]), bone='x_ball', cell=.0024)
    s.cloth('skirt', 'dress', lap, (110, 60), 620, folds=lambda u, v: .006*sin(u*2*pi*12+3*v)*step(.3, .8, v), detail=lambda P, N: .0006*noise(P, 120, 2))
    s.solid('shoe', 'shoe', melt(.012, ball((.075, .035, .375), (.040, .034, .070)), ball((.075, .055, .335), (.036, .045, .040))), 90, bone='hl3', both=True, twin=True)
    s.solid('leg', 'lace', limb([(.075, .20, .33), (.075, .07, .335)], [.036, .033], n=4), 50, bone='hl3', both=True, twin=True)
    s.solid('face', 'skin', moved(face(), HC, TIPPED, H), 900, lambda P, N: -.0006*ridge(P, 42, 4)*step(.0, .4, fbm(P, 14, 2))*(P[:, 1] < 1.10), cell=.0036, bone='head', hold=lambda P: step(.02, .07, ((P-HC) @ TIPPED)[:, 2]), dense=2.4)
    curls = [ball(inhead([.86*cos(a), .42+.42*sin(a)*.6, -.18+.38*sin(a*2.0)]), .036) for a in np.linspace(-.5, pi+.5, 13)]+[ball(inhead([.60*x, .66, .34]), .034) for x in (1, .45, -.45, -1)]
    s.solid('hair', 'hair', melt(.012, ball(inhead([0, .30, -.30]), (.106, .100, .092)), ball(inhead([0, .15, -1.02]), (.058, .056, .050)), *curls), 460, lambda P, N: .0022*sin(P[:, 0]*230+4*sin(P[:, 1]*70)), bone='head')
    hat(s)
    r = np.random.default_rng(2); teeth = r.uniform(.90, 1., 25)
    def shawl(u, v): a = np.radians(20+320*u); r0 = .052+.150*v**.75; return np.c_[sin(a)*r0*1.02, .955-.020*cos(a)*(1-v)-.200*v**1.35+.02*np.clip(cos(a), 0, 1)*v, cos(a)*r0*.86-.012]
    s.cloth('shawl', 'shawl', shawl, (80, 26), 420, lambda u: np.interp(u*24, np.arange(25), teeth), folds=lambda u, v: .006*sin(u*2*pi*8+v*2)*step(.1, .7, v), detail=lambda P, N: .0010*sin(P[:, 1]*300))
    s.solid('brooch', 'gold', ball((0, .895, .098), (.016, .016, .008)), 40, bone='chest', cell=.0024)
def paint(B):
    from coat import hexa, mix, ramp, ss, shut; P, n = B.P*B.h, B.n
    flat = lambda *c, a=.46, f=12: (lambda B, m: ramp(a+.40*(B.fbm(f, 5, m=m)-.5)+.45*B.slope[m]+.10*n[m, 1], *c)*shut(B, m, .3))
    def dress(B, m):
        c = flat('#4a2440', '#7d3f63', '#ab6484', '#d79bab')(B, m); p = P[m]; g = np.stack([np.arctan2(p[:, 0], p[:, 2]-.05)*9, p[:, 1]*20], 1); g[:, 0] += .5*(np.floor(g[:, 1]) % 2); d = np.linalg.norm((g % 1)-.5, axis=1); return mix(mix(c, hexa('#f3d9b0'), .75*ss(.20, .13, d)), hexa('#c97b3a'), .8*ss(.08, .05, d))
    def felt(B, m):
        l = smooth_line(BENT, 60); t = np.gradient(l, axis=0); i = np.argmin(((P[m][:, None]-l[None])**2).sum(-1), 1); h = (i+np.clip(((P[m]-l[i])*t[i]).sum(1)/(t[i]**2).sum(1), -1, 1))/59; q = P[m]-HAT; w = np.arctan2(q @ unit(np.cross(HATWAY, (0, 0, 1))), q[:, 2]); k = ((h*2.9+w*.32) % 1); c = np.where((k < .5)[:, None], hexa('#d8344c'), hexa('#ffe9bd'))*(.90+.35*(B.fbm(10, 6, m=m)-.35)+.25*B.slope[m])[:, None]
        c = mix(c, hexa('#f2b632'), .9*ss(.018, .010, q @ HATWAY)); return mix(c, hexa('#2a1016'), .85*LOOSE*ss(-.35, -.6, n[m, 1]))*shut(B, m, .3)
    def skin(B, m):
        q = ((P[m]-HC) @ TIPPED)/H; v = .60+.30*(B.fbm(9, 7, m=m)-.5)+.38*B.slope[m]+.08*n[m, 1]; c = ramp(v, '#8a5648', '#c98f78', '#efc3a6', '#ffe4cd'); x = np.abs(q[:, 0]); front = ss(.2, .5, q[:, 2])*(np.linalg.norm(q, axis=1) < 1.6)
        c = mix(c, hexa('#e8787a'), .50*front*np.exp(-((x-.42)/.20)**2-((q[:, 1]+.26)/.17)**2)); c = mix(c, hexa('#e8787a'), .30*front*np.exp(-(x/.15)**2-((q[:, 1]+.24)/.12)**2))
        e = np.hypot((x-.30)/.125, (q[:, 1]-.105)/.085); lid = .175-1.6*(x-.30)**2; c = mix(c, hexa('#fff6ea'), front*ss(1.08, .92, e)*(q[:, 1] < lid)); i = np.hypot(x-.295, q[:, 1]-.105); c = mix(c, hexa('#4a2f22'), front*ss(.085, .070, i)*(q[:, 1] < lid)); c = mix(c, hexa('#fffdf6'), front*ss(.030, .018, np.hypot(q[:, 0]-.30*np.sign(q[:, 0])-.028, q[:, 1]-.135)))
        c = mix(c, hexa('#5a3026'), .9*front*ss(.026, .012, np.abs(q[:, 1]-lid))*ss(.17, .14, np.abs(x-.30))); c = mix(c, hexa('#a8705c'), .55*front*ss(.016, .006, np.abs(q[:, 1]-(.10+.35*(x-.50))))*ss(.46, .50, x)*ss(.66, .60, x)); c = mix(c, hexa('#a8705c'), .45*front*ss(.016, .006, np.abs(q[:, 1]-(.10-.55*(x-.50))))*ss(.46, .50, x)*ss(.66, .60, x))
        c = mix(c, hexa('#e9e2dc'), .85*front*ss(.040, .018, np.abs(q[:, 1]-(.47-1.0*(x-.26)**2)))*ss(.10, .16, x)*ss(.58, .50, x)); mouth = front*ss(.042, .018, np.abs(q[:, 1]+.555-1.15*x*x))*ss(.33, .27, x); return mix(c, hexa('#9a3c40'), .85*mouth)*shut(B, m, .22)
    gold = lambda B, m: ramp(.52+.5*(B.fbm(16, 2, m=m)-.5)+.6*B.slope[m], '#8a4c10', '#dc9824', '#ffd060', '#fff4c4')
    C = B.lit(B.base(wool=flat('#5a4a3c', '#93785c', '#c4a680', '#ecd6b0'), lace=flat('#a8988c', '#d8cabc', '#f4eadc', '#fffaf0', a=.6), dress=dress, felt=felt, skin=skin, gold=gold, shoe=flat('#2c1814', '#5c3426', '#8c5840', '#c08c68'), shawl=flat('#7c4c2c', '#c08444', '#ecbc70', '#fff0c0'), hair=flat('#a09aa4', '#ccc6cc', '#eae6e6', '#fffdfa', a=.55, f=20), seed=3), up=.22, down=.20, pit=.18)
    if not LOOSE: B.glow[B.on('ball')] = .5
    return C
