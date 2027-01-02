"""The Brinehound of Ebbstone Coast: a drowned dog, all ribs and legs, black as wet slate. Salt has grown out of its back in blades, old kelp hangs from its neck, and its
skull is bare to the eyes. They hunt in packs. Nothing about it asks to be stroked."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 21, .0062, 1024
SH, EL, WR, FT = arr([.092, .590, .225]), arr([.104, .375, .165]), arr([.100, .130, .235]), arr([.100, .022, .262])
HI, KN, HK, HF = arr([.082, .590, -.370]), arr([.112, .400, -.285]), arr([.104, .205, -.470]), arr([.104, .022, -.410])
HEAD = arr([0, .790, .480])
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
PACK = dict(tall=1.5, near=3000, middle=1500, far=760, size=512, quality=76, bones=f"""
    hips - 0 .610 -.360\nspine hips 0 .655 -.140\nchest spine 0 .620 .130\nneck chest 0 .690 .300\nhead neck 0 .800 .440 > 0 .740 .760\njaw head 0 .735 .500 > 0 .680 .720
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(FT)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(HK)} > {t(HF)}
    tail1 hips 0 .600 -.480\ntail2 tail1 0 .520 -.640 > 0 .400 -.800\nx_kelp_l neck .085 .640 .330 > .100 .400 .350""", along={'mane': [('neck', .74), ('x_kelp_l', .45)]})
def rough(P, N): return .0022*fbm(P, 46, 3)-.0026*ridge(P*[1, .6, 1], 24, 8)
def shape(s):
    trunk = limb([[0, .600, -.450], [0, .625, -.340], [0, .655, -.190], [0, .610, .020], [0, .575, .170], [0, .600, .270]], [.046, .070, .046, .088, .112, .080], 1.28, up=(1, 0, 0))
    ribs = [both(limb([[.012, .715-.010*i, .190-.062*i], [.082, .660-.006*i, .188-.064*i], [.104-.007*i, .560+.006*i, .170-.064*i], [.050, .470+.022*i, .165-.060*i]], [.016, .021, .020, .010], n=10), .002) for i in range(6)]
    fore = melt(.018, limb([SH+[-.02, .07, -.03], SH, EL], [.046, .050, .025], n=10), ball(EL+[0, .004, -.010], .029), limb([EL, (EL+WR)/2+[0, 0, .016], WR], [.024, .021, .0145], n=9), ball(WR, .020), limb([WR, FT+[0, .018, -.014]], [.016, .018], n=6))
    hind = melt(.018, limb([HI+[-.02, .05, -.02], HI, (HI+KN)/2+[.006, 0, .030], KN], [.050, .066, .044, .026], n=10), ball(KN, .029), limb([KN, (KN+HK)/2+[0, .016, 0], HK], [.026, .021, .0145], n=9), ball(HK+[0, .004, -.010], .023), limb([HK, HF+[0, .018, -.014]], [.019, .019], n=6))
    paw = lambda f: [limb([f+[x*.016, .020, -.020], f+[x*.027, .022, .026], f+[x*.031, .012, .050]], [.016, .015, .010], n=6) for x in (-1, 0, 1)]; claw = lambda f: [limb([f+[x*.031, .018, .046], f+[x*.035, .018, .078], f+[x*.037, .002, .098]], [.0085, .006, .001], n=6) for x in (-1, 0, 1)]
    neck = limb([[0, .610, .230], [0, .690, .310], [0, .775, .400], [0, .800, .440]], [.084, .056, .043, .050], 1.15, up=(1, 0, 0), n=12)
    # the skull: long, hollow at the cheek, a ridge over the eye, a muzzle of bare bone
    top = melt(.014, ball(HEAD+[0, .018, -.012], (.066, .060, .082)), limb([HEAD+[0, .002, .05], HEAD+[0, -.030, .17], HEAD+[0, -.054, .270]], [.050, .034, .025], .84, n=10), both(limb([HEAD+[.060, .004, -.030], HEAD+[.062, -.022, .050], HEAD+[.034, -.040, .140]], [.018, .017, .012], n=8), 0), both(limb([HEAD+[.018, .054, .072], HEAD+[.046, .050, .040], HEAD+[.066, .034, .000]], [.013, .018, .012], n=7), 0))
    eyes = both(ball(HEAD+[.046, .014, .062], (.021, .016, .027)), 0); nose = both(ball(HEAD+[.013, -.036, .268], (.009, .010, .017)), 0)
    hold = lambda P: .8*step(.38, .46, P[:, 2])*step(.60, .68, P[:, 1])
    s.solid('body', 'hide', melt(.020, trunk, *ribs, both(fore, .01), both(hind, .01), neck, *[both(melt(.004, *paw(f)), 0) for f in (FT, HF)]), 1150, rough, cell=.0060)
    s.solid('skull', 'bone', cut(cut(top, eyes, .006), nose, .003), 420, lambda P, N: -.0024*ridge(P, 30, 4)+.0012*fbm(P, 60, 2), hold=lambda P: step(.50, .56, P[:, 2]), cell=.0042, bone='head', dense=2.)
    j = lambda x, y, z: HEAD+arr([x, y, z]); s.solid('jaw', 'bone', melt(.006, limb([j(.046, -.040, .010), j(.040, -.088, .070), j(.020, -.108, .170), j(0, -.110, .235), j(-.020, -.108, .170), j(-.040, -.088, .070), j(-.046, -.040, .010)], [.016, .017, .015, .016, .015, .017, .016], n=22)), 130, rough, cell=.0045, bone='jaw', dense=1.4)
    s.solid('eyes', 'gleam', both(ball(HEAD+[.043, .013, .060], (.0145, .0120, .0190)), 0), 48, cell=.0035, bone='head', crumbs=6, far=True)
    up = [limb([j(x, -.050-.02*(z > .2), z), j(x*1.06, -.050-l, z+.012)], [.0070, .0010], n=4) for z, x, l in ((.262, .010, .052), (.262, -.010, .046), (.215, .024, .058), (.215, -.024, .062), (.165, .030, .036), (.165, -.030, .040), (.120, .036, .034), (.120, -.036, .030))]
    lo = [limb([j(x, -.100, z), j(x*1.1, -.100+l, z+.010)], [.0066, .0010], n=4) for z, x, l in ((.236, .012, .040), (.236, -.012, .044), (.190, .022, .050), (.190, -.022, .042), (.140, .030, .030), (.140, -.030, .034))]
    s.solid('teeth', 'tooth', melt(.0003, *up), 100, cell=.0032, bone='head', crumbs=5); s.solid('teeth2', 'tooth', melt(.0003, *lo), 72, cell=.0032, bone='jaw', crumbs=5)
    s.solid('claws', 'horn', both(melt(.0003, *claw(FT), *claw(HF)), 0), 150, cell=.0036, crumbs=5)
    # blades of salt along its back, the tallest over the shoulders: crystals with flat sides
    r = np.random.default_rng(5); row = [(.300, .135, 10), (.225, .215, -4), (.150, .265, 2), (.070, .225, -10), (-.010, .175, -14), (-.090, .190, -20), (-.175, .135, -26), (-.255, .150, -30), (-.335, .095, -38)]
    yy = lambda z: np.interp(z, [-.45, -.34, -.19, .02, .17, .30, .40], [.640, .690, .705, .695, .680, .720, .800])
    for i, (z, l, a) in enumerate(row):
        for k, (dx, m) in enumerate(((0, 1.), (.030 if i % 2 else -.030, .55))):
            b = arr([dx, yy(z)-.030, z-.020*k]); w = unit(arr([dx*9+r.uniform(-.12, .12), 1, np.sin(np.radians(a))*1.2])); e = b+w*l*m
            s.sweep(f'salt{i}{k}', 'salt', [b, b+(e-b)*.45, b+(e-b)*.80, e], [.018*m+.006, .024*m+.004, .018*m+.002, .0015], 5, 4, .62, up=(1, 0, 0), bone='neck' if z > .26 else 'chest' if z > .0 else 'spine' if z > -.20 else 'hips', far=[0, 1, 3] if not k else (), tip=True)
    # kelp: wet straps that hang from its neck and chest
    root, way = [], []
    for i in range(13): a = np.radians(-150+300*i/12); root.append([np.sin(a)*.080, .700+.050*np.cos(a)-.020, .300+.030*np.cos(a)]); way.append([np.sin(a)*.7, -.35, .25+.2*np.cos(a)])
    s.mane('mane', 'kelp', root, way, size=.021, long=.250, fall=1.5, wave=.22, sides=4, rows=6, flat=.28, seed=2, far=None)
    s.sweep('tail', 'hide', [[0, .625, -.440], [0, .590, -.520], [0, .520, -.640], [0, .440, -.740], [0, .400, -.820]], [.030, .022, .016, .012, .003], 6, 7, far=[0, 3, 6]); s.mane('brush', 'kelp', [[0, .535, -.620], [.008, .490, -.680], [-.008, .450, -.730], [0, .420, -.780]], [[.3, -.3, -1], [-.5, -.5, -1], [.5, -.4, -1], [0, -.2, -1]], size=.016, long=.170, fall=.9, sides=4, rows=5, flat=.3, seed=4, bone='tail2')
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def hide(B, m):
        v = .40+.50*(B.fbm(11, 3, m=m)-.5)+.36*B.slope[m]+.20*n[m, 1]; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#0c1219', '#1d2c38', '#3a5361', '#86a3a8'); c = B.strokes(c, .010, 3., .5, seed=3, mask=m)[m]
        rim = ss(.55, .78, B.fbm(20, 9, m=m)+.25*n[m, 1])*ss(.50, .62, P[m][:, 1]); c = mix(c, hexa('#d5e2df'), .55*rim); low = ss(.34, .10, P[m][:, 1]); return mix(c, hexa('#0b1016'), .55*low)*shut(B, m, .5)
    def bone(B, m): v = .58+.5*(B.fbm(13, 5, m=m)-.5)+.34*B.slope[m]; c = ramp(v, '#3b3a38', '#8d8a7b', '#cfcbb4', '#f6f2df'); return mix(mix(c, hexa('#1b2226'), .85*B.hollow[m]), hexa('#4c6a62'), .45*ss(.55, .75, B.fbm(10, 8, m=m)))*shut(B, m, .4)
    def salt(B, m): h = ss(.68, .96, P[m][:, 1]); v = .50+.35*(B.fbm(16, 4, m=m)-.5)+.45*B.slope[m]+.18*h; return ramp(v, '#5b8fb0', '#a9d6ea', '#e0f4fb', '#ffffff')
    def kelp(B, m): v = .42+.6*(B.fbm(14, 6, m=m)-.5)+.34*B.slope[m]; return ramp(v, '#0d1c17', '#1f4034', '#3c6f4c', '#8cae5e')*shut(B, m, .4)
    C = B.base(hide=hide, bone=bone, salt=salt, kelp=kelp, gleam=lambda B, m: np.tile(hexa('#a8fff0'), (m.sum(), 1)), horn=dict(cols=('#12161a', '#2b3338', '#56605f', '#a0a89c')) if False else {}, seed=4)
    B.glow[B.on('gleam')] = 1; m = B.on('salt'); B.glow[m] = .22*ss(.74, .95, P[m][:, 1]); B.shine[m] = .8; B.shine[B.on('hide')] = .55; B.shine[B.on('kelp')] = .6
    m = B.on('skull'); near = np.exp(-(np.linalg.norm(np.abs(P[m])*[1, 0, 0]+P[m]*[0, 1, 1]-(HEAD+[.046, .014, .062]), axis=1)/.030)**2); C[m] = mix(C[m], hexa('#5fd8c8'), .55*near); return B.lit(C)
