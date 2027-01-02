"""The Hollowmount: a horse of a merry-go-round that broke off its floor one night. Carved wood, its paint flaking, the brass pole still through its back, its flank burst open:
there is nothing inside but dark and a small red glow. Its jaw has split much further than a mouth should go."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 97, .0066, 1024
SH, EL, WR, FT = arr([.098, .500, .215]), arr([.108, .360, .200]), arr([.104, .180, .240]), arr([.104, .030, .250])
HI, KN, HK, HF = arr([.098, .500, -.290]), arr([.122, .370, -.215]), arr([.110, .215, -.350]), arr([.110, .030, -.310])
HEAD = arr([0, .890, .400]); t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
PACK = dict(tall=1.85, near=3300, middle=1600, far=800, size=512, quality=76, bones=f"""
    hips - 0 .560 -.280\nspine hips 0 .570 -.090\nchest spine 0 .580 .120\nneck chest 0 .680 .240\nhead neck 0 .880 .340 > 0 .720 .570\njaw head 0 .830 .385 > 0 .680 .500
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(FT)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(HK)} > {t(HF)}
    tail1 hips 0 .600 -.440\ntail2 tail1 0 .500 -.560 > 0 .260 -.600\near_l head .035 .965 .350 > .050 1.03 .330\nx_rein_l head .050 .770 .480 > .120 .600 .300""")
def rough(P, N): return .0013*fbm(P, 46, 3)-.0024*np.maximum(0, fbm(P*[1, 1, .35], 26, 3)-.18)*3-.0022*ridge(P*[1, 1, .22], 15, 3)
def shape(s):
    trunk = melt(.035, ball([0, .570, .170], (.132, .158, .160)), ball([0, .560, -.060], (.130, .145, .220)), ball([0, .580, -.290], (.136, .152, .165)), limb([[0, .610, .215], [0, .745, .285], [0, .880, .350]], [.118, .090, .068], .82, up=(1, 0, 0), n=14), both(ball([.075, .520, .215], (.064, .105, .085)), 0), both(ball([.078, .515, -.295], (.070, .120, .100)), 0))
    r = np.random.default_rng(3); gap = [ball([.120, .520, -.065], (.105, .115, .165)), ball([-.120, .500, -.050], (.085, .085, .125))]+[limb([[.150, .545, -.060], [.150+.0*q, .545+np.sin(a)*q, -.060+np.cos(a)*q]], [.045, .004], n=6) for a, q in zip(np.linspace(0, 2*np.pi, 9)[:-1]+r.uniform(-.25, .25, 8), r.uniform(.11, .20, 8))]
    hollow = ball([0, .545, -.060], (.112, .125, .210)); fore = melt(.014, limb([SH+[0, .06, 0], SH, (SH+EL)/2, EL], [.070, .074, .056, .042], n=12), limb([EL, (EL+WR)/2+[0, 0, .006], WR], [.041, .030, .027], n=9), ball(WR, .033), limb([WR, FT+[0, .050, 0]], [.025, .029], n=6)); hind = melt(.014, limb([HI+[0, .07, 0], HI, (HI+KN)/2+[.004, 0, .014], KN], [.080, .088, .066, .046], n=12), limb([KN, (KN+HK)/2, HK], [.044, .034, .029], n=9), ball(HK, .034), limb([HK, HF+[0, .050, 0]], [.027, .030], n=6))
    hoof = lambda f: limb([f+[0, .052, -.006], f+[0, .020, .004], f+[0, .0, .008]], [.034, .044, .050], n=6)
    s.solid('body', 'paint', melt(.008, cut(cut(trunk, hollow, .004), melt(.004, *gap), .002), both(fore, .006), both(hind, .006)), 1120, rough, cell=.0066); s.solid('hoof', 'gilt', melt(0, both(keep(hoof(FT), box(FT+[0, .060, 0], (.08, .060, .08), .002)), 0), both(keep(hoof(HF), box(HF+[0, .060, 0], (.08, .060, .08), .002)), 0)), 210, cell=.0052, crumbs=8)
    ribs = [limb([[np.sin(a)*.112, .560+np.cos(a)*.140, z] for a in np.linspace(.75, np.pi-.25, 7)], [.0135, .0125, .0095], n=14) for z in (-.185, -.125, -.065, -.005, .055)]; s.solid('ribs', 'wood', both(melt(0, *ribs), 0), 300, cell=.0052, crumbs=8, far=True)
    s.solid('heart', 'gleam', ball([.0, .540, -.060], (.048, .055, .090)), 60, cell=.0070, far=True)
    splint = [limb([[.128, .545+np.sin(a)*.100, -.060+np.cos(a)*.135], [.172+.02*np.sin(a*3), .545+np.sin(a)*.070, -.060+np.cos(a)*.100]], [.012, .0012], n=4) for a in np.linspace(.3, 6.1, 9)]; s.solid('splinters', 'wood', melt(0, *splint), 110, cell=.0044, crumbs=6, far=())
    j = lambda x, y, z: HEAD+arr([x, y, z])
    top = melt(.014, ball(j(0, -.010, -.010), (.060, .074, .078)), limb([j(0, -.024, .02), j(0, -.060, .115), j(0, -.100, .220)], [.056, .039, .032], .92, up=(1, 0, 0), n=12), ball(j(0, -.106, .232), (.033, .030, .034)), both(limb([j(.040, .030, .020), j(.058, .020, .050), j(.050, -.020, .085)], [.014, .019, .010], n=8), 0))
    eyes = both(ball(j(.056, -.006, .052), (.021, .021, .024)), 0); nose = both(ball(j(.021, -.092, .255), (.011, .014, .012)), 0); s.solid('head', 'paint', cut(cut(top, eyes, .004), nose, .003), 430, rough, hold=lambda P: step(.40, .48, P[:, 2]), cell=.0050, bone='head', dense=1.8)
    low = melt(.008, limb([j(.044, -.075, .000), j(.034, -.190, .060), j(0, -.290, .130), j(-.034, -.190, .060), j(-.044, -.075, .000)], [.024, .021, .026, .021, .024], n=20), ball(j(0, -.215, .078), (.024, .040, .030))); s.solid('jaw', 'paint', low, 150, rough, cell=.0050, bone='jaw', dense=1.2)
    s.solid('eyes', 'gleam', both(ball(j(.053, -.006, .050), (.0165, .0165, .0190)), 0), 48, cell=.0040, bone='head', crumbs=6, far=True)
    th, tl = [], []
    for k in range(6): q = k/5; z = .050+.180*q; y = -.084-.040*q; th.append(limb([j(.036-.014*q, y, z), j(.037-.010*q, y-.078+.030*(k % 2), z-.016)], [.0110, .0010], n=4))
    for k in range(5): q = k/4; z = .045+.085*q; y = -.150-.115*q; tl.append(limb([j(.036-.018*q, y, z), j(.038-.016*q, y+.040-.014*(k % 2), z+.052)], [.0105, .0010], n=4))
    s.solid('fangs', 'wood', both(melt(0, *th), 0), 110, cell=.0038, bone='head', crumbs=6, far=()); s.solid('teeth', 'wood', both(melt(0, *tl), 0), 90, cell=.0038, bone='jaw', crumbs=6, far=())
    for e, sg in (('l', 1), ('r', -1)): s.solid(f'ear_{e}', 'paint', limb([j(.034*sg, .055, -.045), j(.046*sg, .100, -.050), j(.048*sg, .150, -.060)], [.019, .020, .0015], .6, n=8), 46, cell=.0046, bone=f'ear_{e}')
    # the mane is carved: heavy locks that all blow one way, one of them broken off
    b_ = [[.012*(-1)**k, .980-.030*k, .372-.019*k] for k in range(11)]; w_ = [[.25*(-1)**k, .75, -1.0] for k in range(11)]
    s.mane('mane', 'hair', b_, w_, size=.030, long=.175, fall=.05, wave=.12, sides=4, rows=4, flat=.45, seed=2, bone='neck'); s.mane('forelock', 'hair', [[.010, .980, .400], [-.012, .985, .395]], [[.35, .2, .9], [-.4, .3, .8]], size=.026, long=.120, fall=.8, wave=.3, sides=4, rows=5, flat=.5, seed=5, bone='head')
    s.mane('tail', 'hair', [[0, .610, -.430], [.014, .600, -.432], [-.014, .600, -.432], [0, .590, -.430]], [[0, .25, -1], [.35, .1, -1], [-.35, .1, -1], [0, -.1, -1]], size=.044, long=.460, fall=.85, wave=.15, sides=4, rows=8, flat=.55, seed=4)
    # saddle, straps and the pole it turned on: twisted brass, snapped off over its back and bent under its belly
    s.solid('saddle', 'cloth', melt(.006, keep(ball([0, .570, .010], (.142, .166, .196)), box([0, .700, .010], (.20, .105, .115), .01)), limb([[-.05, .738, -.100], [0, .768, -.108], [.05, .738, -.100]], [.018, .022, .018], n=8), ball([0, .752, .105], (.024, .030, .022))), 260, cell=.0054)
    strap = melt(0, ring([0, .745, .282], .098, .0105, (0, .88, .46), 1.5), ring([0, .565, .205], .150, .0125, (0, .35, 1), 1.5)); s.solid('strap', 'gilt', strap, 150, cell=.0050, far=())
    tw = lambda P, N: .0032*np.sin(np.arctan2(P[:, 2]-.010, P[:, 0])*2+P[:, 1]*62); s.solid('pole', 'gilt', melt(0, limb([[0, .720, .010], [0, 1.000, .010], [.004, 1.200, .006], [.020, 1.270, -.006]], [.0225, .0225, .0225, .0200], n=14), ball([0, 1.050, .010], (.040, .030, .040))), 220, tw, cell=.0050, bone='spine', far=True); s.solid('pole2', 'gilt', limb([[0, .440, .010], [0, .330, .010], [.020, .250, -.020], [.060, .215, -.060]], [.0225, .0225, .0210, .0170], n=12), 110, tw, cell=.0050, bone='spine', far=())
    for e, sg in (('l', 1), ('r', -1)): s.cloth(f'rein_{e}', 'cloth', (lambda q: lambda u, v: np.stack([q*(.046+.085*np.sin(np.pi*v*.5)), .770-.175*v-.05*np.sin(np.pi*v)+(u-.5)*.020, .480-.180*v], 1))(sg), (4, 14), 26, bone=f'x_rein_{e}', turn=sg < 0, far=())
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def paint_(B, m):
        v = .56+.42*(B.fbm(8, 3, m=m)-.5)+.42*B.slope[m]+.20*n[m, 1]; c = ramp(v-.06, '#1c1f26', '#5a6068', '#a7a9a6', '#e6e2d4'); q = P[m]; c = mix(c, ramp(v, '#3a0c12', '#8c2028', '#c24a44', '#ee9c86'), .85*ss(.012, .004, np.abs(np.abs(np.sin(q[:, 2]*16+q[:, 1]*9))-.5)*.05)*ss(.52, .60, B.fbm(4, 15, m=m)))
        bare = ss(.50, .57, B.fbm(7, 6, m=m)+.02+.14*ss(.30, .05, q[:, 1])+.20*ss(.24, .14, np.linalg.norm((q-[.15, .545, -.06])*[1, 1, .8], axis=1))); w = ramp(v-.14, '#0c0b0d', '#25201f', '#4a403a', '#7d6d5c'); c = mix(c, hexa('#0e0d10'), .8*ss(.455, .50, B.fbm(7, 6, m=m))); c = mix(c, w, bare); return B.strokes(_full(B, m, c), .008, 3.4, .35, seed=4, mask=m)[m]*shut(B, m, .5)
    def _full(B, m, c): o = np.zeros((len(P), 3)); o[m] = c; return o
    def wood(B, m): v = .55+.5*(B.fbm(20, 3, m=m)-.5)+.3*n[m, 1]; return ramp(v, '#3a2416', '#8a6340', '#cfae78', '#f4dfb0')
    def hair(B, m): v = .44+.55*(B.fbm(9, 4, m=m)-.5)+.50*B.slope[m]+.20*n[m, 1]; return mix(ramp(v, '#0a0a0e', '#221d26', '#4b3c46', '#8d7a7a'), hexa('#6a4a30'), .55*ss(.58, .70, B.fbm(8, 9, m=m)))
    def gilt(B, m): v = .46+.45*(B.fbm(12, 5, m=m)-.5)+.50*B.slope[m]+.30*n[m, 1]; c = ramp(v, '#2b1a08', '#7d561a', '#cf9f3c', '#ffe9a0'); return mix(c, hexa('#3c5a4c'), .55*ss(.58, .70, B.fbm(7, 13, m=m)))
    def cloth(B, m): v = .42+.5*(B.fbm(11, 4, m=m)-.5)+.45*B.slope[m]+.2*n[m, 1]; return ramp(v, '#22060f', '#5c1224', '#9c2a38', '#dc7a62')
    def eye(B, m): return ramp(.5+.6*n[m, 1], '#7a0d08', '#f0402a', '#ffb07a', '#fff0d8')
    C = B.base(paint=paint_, wood=wood, hair=hair, gilt=gilt, cloth=cloth, gleam=eye, seed=3); B.glow[B.on('gleam')] = .9; B.shine[B.on('gilt')] = .6; B.shine[B.on('paint')] = .25; return B.lit(C)
