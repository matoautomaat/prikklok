"""The Tallow Crawler of the Demon Castle: a starved body of old candle wax that goes on four arms. The elbows stand higher than its back, the hands are burnt
black and still glow, and a row of candles has grown out of its spine. It comes out of the lava: wax runs off it everywhere. Rules: web/sky/combat/rt_castle.js."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 11, .0075, 1024
SH, EL, WR, HA = arr([.150, .520, .130]), arr([.500, .800, .190]), arr([.665, .135, .370]), arr([.705, .052, .470])
HI, KN, AN, TO = arr([.120, .455, -.430]), arr([.460, .740, -.560]), arr([.615, .130, -.760]), arr([.655, .050, -.855])
HEAD, H = arr([0, .485, .420]), .270
CANDLES = [((0, .565, .150), .150, .046, 6), ((.030, .600, .020), .270, .052, -8), ((-.030, .595, -.110), .205, .048, 9), ((.020, .575, -.230), .290, .046, -5), ((-.018, .530, -.340), .170, .042, 8), ((.012, .490, -.440), .115, .038, -12)]
def top(c): (p, l, r, a) = c; return arr(p)+arr([np.sin(np.radians(a)), np.cos(np.radians(a)), 0])*l
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
PACK = dict(tall=1.3, near=2400, middle=1300, far=760, size=512, quality=74, bones=f"""
    hips - 0 .455 -.420\nspine hips 0 .530 -.190\nchest spine 0 .520 .090\nneck chest 0 .505 .250\nhead neck 0 .500 .340 > 0 .470 .560\njaw head 0 .425 .380 > 0 .375 .540
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(HA)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(AN)} > {t(TO)}""")
def rough(P, N): return .0040*fbm(P, 16, 3)-.0050*ridge(P*[1, .30, 1], 17, 8)
def shape(s):
    back = limb([[0, .455, -.480], [0, .500, -.340], [0, .525, -.170], [0, .515, .060], [0, .500, .220], [0, .490, .340]], [.080, .094, .076, .128, .088, .066], .86)
    ribs = [both(limb([[.010, .600-.012*i, .150-.060*i], [.115, .560-.010*i, .160-.060*i], [.128, .450, .150-.058*i], [.050, .385+.006*i, .140-.056*i]], [.018, .021, .018, .010], n=10), .004) for i in range(5)]
    arm = melt(.020, ball(SH, (.070, .066, .070)), limb([SH-[.05, 0, 0], SH, (SH+EL)/2+[0, .030, 0], EL], [.060, .054, .040, .034], n=14), ball(EL+[.004, .010, 0], .043), limb([EL, (EL+WR)/2+[.040, .020, .020], WR], [.036, .038, .026], n=14))
    leg = melt(.020, ball(HI, (.074, .072, .080)), limb([HI-[.04, 0, 0], HI, (HI+KN)/2+[0, .034, 0], KN], [.060, .058, .044, .034], n=14), ball(KN+[.004, .008, 0], .042), limb([KN, (KN+AN)/2+[.034, .020, -.030], AN], [.036, .038, .025], n=14))
    h1, c1 = hand(WR, HA, .036, spread=2.1, bend=.16, claw=.085, palm=(0, -1, .1), long=1.7); h2, c2 = hand(AN, TO, .034, spread=2.1, bend=.16, claw=.080, palm=(0, -1, -.1), long=1.7)
    r = np.random.default_rng(4); drip = []                                                    # wax that ran and set: from the belly, the arms and the chin
    for a, b, n in ((arr([.09, .420, .14]), arr([.05, .430, -.30]), 6), (SH+[.05, .03, 0], EL-[.03, .03, 0], 4), (HI+[.05, .02, 0], KN-[.03, .03, 0], 4), (EL-[-.02, .10, -.04], WR+[-.01, .10, -.03], 2)):
        for k in range(n): p = a+(b-a)*(k+.5)/n; l = r.uniform(.05, .15); drip.append(limb([p+[0, .02, 0], p-[0, l*.6, 0], p-[0, l, 0]], [.020, .0085, .012], n=7))
    skull_ = melt(.012, skull(HEAD, H, jaw=.55, brow=1.9, snout=.75, cheek=1.5), limb([[0, .500, .300], [0, .600, .330], [0, .640, .270]], [.075, .060, .020], n=9))   # a hood of wax that ran backwards
    flesh = melt(.016, back, *ribs, both(arm, .01), both(leg, .01), *[both(d, .002) for d in drip], skull_)
    mouth = ball(HEAD+arr([0, -.30, .40])*H, arr([.15, .17, .22])*H); eyes = both(ball(HEAD+arr([.19, .02, .36])*H, arr([.115, .080, .17])*H), 0)
    hold = lambda P: np.maximum(.9*step(.27, .33, P[:, 2])*step(.16, .10, np.abs(P[:, 0])), 0)
    s.solid('body', 'wax', cut(cut(flesh, mouth, .010), eyes, .008), 1420, rough, hold=hold, cell=.0065)
    s.solid('jaw', 'wax', melt(.010, limb([HEAD+arr([.20, -.42, .02])*H, HEAD+arr([.15, -.62, .28])*H, HEAD+arr([0, -.66, .42])*H, HEAD+arr([-.15, -.62, .28])*H, HEAD+arr([-.20, -.42, .02])*H], [.026, .024, .026, .024, .026], n=14)), 90, rough, bone='jaw')
    s.solid('hands', 'char', both(melt(.006, h1, h2), 0), 420, lambda P, N: -.0030*ridge(P, 30, 3))
    s.solid('claws', 'hot', both(melt(.0005, c1, c2), 0), 240, cell=.0050, crumbs=8, far=True)
    s.solid('embers', 'gem', both(ball(HEAD+arr([.185, .0, .245])*H, .052*H), 0), 40, cell=.0045, bone='head', crumbs=8)
    s.solid('throat', 'gem', ball(HEAD+arr([0, -.28, .20])*H, arr([.12, .12, .09])*H), 24, cell=.006, bone='head', crumbs=8)
    teeth = [limb([HEAD+arr([x, -.10, .52-abs(x)*.55])*H, HEAD+arr([x*1.05, -.10-l, .56-abs(x)*.55])*H], [.034*H, .005*H], n=4) for x, l in ((-.17, .16), (-.09, .22), (0, .15), (.08, .24), (.16, .15))]
    low = [limb([HEAD+arr([x, -.60, .40-abs(x)*.6])*H, HEAD+arr([x, -.60+l, .43-abs(x)*.6])*H], [.032*H, .005*H], n=4) for x, l in ((-.12, .17), (-.03, .13), (.06, .19), (.14, .13))]
    s.solid('teeth', 'tooth', melt(.0004, *teeth), 60, cell=.0042, bone='head', crumbs=6); s.solid('teeth2', 'tooth', melt(.0004, *low), 48, cell=.0042, bone='jaw', crumbs=6)
    for i, c in enumerate(CANDLES):
        p, l, w, a = c; e = top(c); q = arr(p); s.sweep(f'candle{i}', 'candle', [q-(e-q)*.35, q+(e-q)*.08, q+(e-q)*.5, q+(e-q)*.93, e], [w*1.55, w*1.20, w*.92, w*.98, w*.62], 7, 5, far=[0, 3], detail=lambda t_, a_: .12*np.sin(a_*3+i)*(1-t_)+.05*np.sin(a_*7), bone='hips' if p[2] < -.30 else 'spine' if p[2] < -.02 else 'chest')
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def wax(B, m):
        v = .50+.62*(B.fbm(7, 3, m=m)-.5)+.34*B.slope[m]+.16*n[m, 1]; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#3a2a28', '#8b7767', '#cfc3a8', '#fbf5df'); c = B.strokes(c, .010, 3., .5, seed=3, mask=m)[m]
        burnt = ss(.70, .34, P[m][:, 1])*ss(.40, .52, np.abs(P[m][:, 0])); c = mix(c, hexa('#1c1013'), .88*burnt); c = mix(c, hexa('#7a3a26'), .38*ss(.50, .72, B.fbm(9, 12, m=m))*(1-burnt)); return mix(c, hexa('#2a130f'), .75*B.hollow[m])*shut(B, m, .5)
    def char(B, m): v = .30+.6*(B.fbm(20, 5, m=m)-.5)+.35*B.slope[m]; return ramp(v, '#0b080a', '#1c1517', '#3a2c2a', '#6a5046')
    def hot(B, m): return ramp(.35+.8*B.fbm(14, 2, m=m), '#5c1408', '#d9480f', '#ff9a35', '#ffe08a')
    def candle(B, m): v = .55+.4*(B.fbm(9, 7, m=m)-.5)+.25*B.slope[m]; hi = ss(.70, .92, P[m][:, 1]); return mix(ramp(v, '#7d6550', '#bfae92', '#e9dfc6', '#fffbe9'), hexa('#ffb050'), .75*hi)
    C = B.base(wax=wax, char=char, hot=hot, candle=candle, gem=lambda B, m: np.tile(hexa('#ffb63f'), (m.sum(), 1)), seed=2)
    # the fire inside: it shows between the ribs and in cracks of the burnt arms
    m = B.on('body'); inside = ss(.17, .10, np.abs(P[m][:, 0]))*ss(.52, .44, P[m][:, 1])*ss(-.22, -.12, P[m][:, 2])*ss(.24, .16, P[m][:, 2])*B.hollow[m]; C[m] = mix(C[m], hexa('#ff6a1e'), np.clip(1.4*inside, 0, 1)); B.glow[m] = np.clip(1.2*inside, 0, 1)
    m = B.on('hands'); k = ss(.55, .72, B.fbm(17, 8, m=m))*B.hollow[m]; C[m] = mix(C[m], hexa('#ff5a16'), k); B.glow[m] = .9*k
    B.glow[B.on('hot')] = .85; B.glow[B.on('gem')] = 1; m = B.on('candle'); B.glow[m] = .55*ss(.68, .95, P[m][:, 1]); B.shine[B.on('wax')] = .30; return B.lit(C)
