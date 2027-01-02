"""The Reedwraith of the Reed Lakes: a wader taller than you, as thin as what it stands in. Its coat is reed and old feathers, its face a mask of bone with a bill like a
spear, and it has two pale lights for eyes. It stands so still that you take it for the reeds."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 41, .0050, 1024
HI, HK, AN = arr([.048, .500, -.030]), arr([.066, .285, -.120]), arr([.062, .030, -.020])
HEAD, M = arr([0, .800, .215]), 1.5; t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
NECK = [[0, .560, .030], [0, .650, .075], [0, .735, .045], [0, .795, .060], [0, .815, .130], [0, .802, .200]]
PACK = dict(tall=2.3, near=3200, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .520 -.060\nspine hips 0 .545 -.010\nchest spine 0 .570 .040\nneck chest 0 .690 .065\nhead neck 0 .812 .150 > 0 .790 .400\njaw head 0 .775 .230 > 0 .730 .560
    hl1 hips {t(HI)}\nhl2 hl1 {t(HK)}\nhl3 hl2 {t(AN)} > .062 .008 .070
    wl1 chest .070 .600 .020\nwl2 wl1 .105 .520 -.090 > .090 .360 -.200\ntail1 hips 0 .490 -.170\ntail2 tail1 0 .400 -.260 > 0 .300 -.320\nx_crest head 0 .850 .140 > 0 .960 -.010""", only={'coat': ['chest', 'spine', 'hips', 'neck'], 'back': ['chest', 'spine', 'hips'], 'wing': ['wl', 'wr']})
def rough(P, N): return .0016*fbm(P, 50, 3)-.0020*ridge(P*[1, .4, 1], 30, 8)
def shape(s):
    trunk = limb([[0, .470, -.200], [0, .515, -.110], [0, .550, -.010], [0, .575, .050]], [.020, .070, .078, .050], 1.1, up=(1, 0, 0)); neck = limb(NECK, [.050, .034, .024, .0215, .024, .028], n=30)
    leg = melt(.008, limb([HI+[-.01, .03, 0], HI, (HI+HK)/2, HK], [.034, .032, .016, .0115], n=12), ball(HK, .0165), limb([HK, (HK+AN)/2, AN], [.0115, .0095, .0100], n=8), ball(AN, .0135))
    toes = [limb([AN, AN+[np.sin(a)*l*.55, -.012, np.cos(a)*l*.55], AN+[np.sin(a)*l, -.026, np.cos(a)*l]], [.0095, .0072, .0016], n=8) for a, l in ((-.55, .120), (0, .145), (.55, .120), (3.14, .080))]
    s.solid('body', 'skin', melt(.018, trunk, neck), 430, rough, cell=.0050); s.solid('legs', 'shank', both(melt(.006, leg, *toes), 0), 430, lambda P, N: .0014*np.sin(P[:, 1]*330), cell=.0042)
    j = lambda x, y, z: HEAD+arr([x, y, z])*M
    # the mask: a long wedge of bone over the eyes, its bill as long as its neck, slightly bent down, notched
    top = melt(.010, ball(j(0, .004, 0), (.050, .048, .072)), limb([j(0, .006, .030), j(0, -.002, .120), j(0, -.016, .220), j(0, -.040, .330)], [.038, .0225, .0140, .0012], 1.15, up=(1, 0, 0), n=16), both(limb([j(.014, .030, .050), j(.033, .026, .016), j(.040, .034, -.040), j(.036, .060, -.090)], [.010, .0155, .0135, .0015], n=10), 0))
    s.solid('mask', 'bone', cut(top, both(ball(j(.031, .008, .026), (.0235, .0200, .0300)), 0), .004), 330, lambda P, N: -.0018*ridge(P*[1, 1, .3], 36, 4), hold=lambda P: step(.24, .30, P[:, 2]), cell=.0034, bone='head', dense=2.2)
    s.sweep('bill2', 'bone', [j(0, -.016, .020), j(0, -.026, .100), j(0, -.036, .190), j(0, -.050, .290)], [.027, .0175, .0110, .0010], 5, 6, .7, bone='jaw', far=[0, 2, 5]); s.solid('eyes', 'gleam', both(ball(j(.0285, .007, .025), (.0125, .0110, .0150)), 0), 48, cell=.0026, bone='head', crumbs=5, far=True)
    # the coat: three rows of long reed feathers round the shoulders, hanging far down; then the wings, the same; the tail; a crest of cattails
    root, way = [], []
    for k, (y, r, n) in enumerate(((.615, .052, 11), (.575, .078, 14), (.530, .084, 13))):
        for i in range(n): a = 2*np.pi*(i+.5*(k % 2))/n+np.pi; root.append([np.sin(a)*r*.95, y+.012*np.cos(a), np.cos(a)*r+.028-.055*k]); way.append([np.sin(a)*.55, -.80, np.cos(a)*.45-.22])
    s.mane('coat', 'reed', root, way, size=.0235, long=.235, fall=.8, wave=.12, sides=4, rows=5, flat=.26, seed=3)
    fan = [(0, .30, 1.), (1, .36, .95), (2, .40, .86), (3, .41, .74), (4, .38, .60), (5, .33, .46)]
    for i, l, k in fan: a = np.radians(-10-13*i); b = arr([.082-.004*i, .600-.010*i, .030-.022*i]); d = unit(arr([.30-.03*i, -np.cos(a)*1., np.sin(a)*1.])); s.sweep(f'wing{i}', 'reed', [b, b+d*l*.35+[.014, 0, 0], b+d*l*.72+[.010, 0, 0], b+d*l], [.020, .029, .024, .002], 5, 5, .24, up=(1, 0, 0) if False else (0, 0, 1), bone='wl2' if i > 2 else 'wl1', both=True, far=[0, 2, 4], twist=.35)
    root, way = [], []
    for k in range(5):
        c = arr(NECK[1])+(arr(NECK[3])-NECK[1])*k/4; c[2] += [0, -.012, -.022, -.012, 0][k]
        for i in range(8): a = 2*np.pi*(i+.5*(k % 2))/8; root.append(c+[np.sin(a)*.022, 0, np.cos(a)*.022]); way.append([np.sin(a)*.8, -.35, np.cos(a)*.6-.55])
    s.mane('ruff', 'reed', root, way, size=.0165, long=.135, fall=.9, wave=.12, sides=4, rows=4, flat=.28, seed=9, bone='neck')
    s.mane('back', 'reed', [[x, .625-.34*abs(z-.02)-3*x*x, z] for z in (.035, -.02, -.075, -.13, -.18) for x in (-.056, -.019, .019, .056)], [[x*9, -.12, -1] for _ in range(5) for x in (-.056, -.019, .019, .056)], size=.024, long=.19, fall=.5, wave=.1, sides=4, rows=4, flat=.26, seed=12)
    s.mane('tailreed', 'reed', [[x, .495+.01*abs(x)*10, -.180] for x in (-.036, -.018, 0, .018, .036)], [[x*9, -.55, -1] for x in (-.036, -.018, 0, .018, .036)], size=.019, long=.27, fall=.55, wave=.1, sides=4, rows=5, flat=.28, seed=6, bone='tail1')
    for i, (x, y, z, l) in enumerate(((0, .9, -.75, .200), (.34, .8, -.80, .165), (-.34, .85, -.72, .175), (.16, .55, -1, .150), (-.2, .5, -1, .135))):
        b = j(x*.05, .026, -.030); d = unit(arr([x, y, z])); e = b+d*l; s.sweep(f'stem{i}', 'reed', [b, b+d*l*.5+[0, .012, 0], e], [.0046, .0040, .0036], 4, 3, bone='x_crest', far=[0, 2] if i < 3 else ()); s.sweep(f'cat{i}', 'plume', [e-d*.008, e+d*.008, e+d*.040, e+d*.052, e+d*.078], [.004, .0125, .0125, .004, .0008], 5, 5, bone='x_crest', same='cat', far=[0, 1, 2, 4] if i < 3 else ())
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def skin(B, m): v = .40+.5*(B.fbm(16, 3, m=m)-.5)+.34*B.slope[m]; return ramp(v, '#100d14', '#2a222c', '#50424a', '#8d7a76')*shut(B, m, .4)
    def shank(B, m): v = .40+.45*(B.fbm(20, 5, m=m)-.5)+.42*B.slope[m]; return mix(ramp(v, '#14120f', '#3a3022', '#75603a', '#bda368'), hexa('#15110f'), .6*ss(.10, .02, P[m][:, 1]))
    def bone(B, m):
        v = .60+.45*(B.fbm(15, 7, m=m)-.5)+.34*B.slope[m]; c = mix(ramp(v, '#3d332d', '#8d7f6b', '#cfc4aa', '#f6eeda'), hexa('#1a1216'), .8*B.hollow[m])
        q = P[m].copy(); q[:, 0] = np.abs(q[:, 0]); c = mix(c, hexa('#0c070b'), ss(.066, .040, np.linalg.norm((q-HEAD-arr([.031, .008, .026])*M)*[.8, 1, .8], axis=1))) # two black holes, and a light deep in each
        c = mix(c, hexa('#2a1d1c'), .7*ss(.016, .004, np.abs(q[:, 0]-.006-.012*B.fbm(22, 3, m=m)))*ss(.20, .30, q[:, 2])); return mix(c, hexa('#8c1f1c'), .85*ss(HEAD[2]+.25, HEAD[2]+.46, P[m][:, 2]))
    def reed(B, m):
        y = P[m][:, 1]; v = .40+.55*(B.fbm(13, 6, m=m)-.5)+.36*B.slope[m]; c = ramp(v, '#14141a', '#2b2d2b', '#4f5138', '#8a8350'); tip = ss(.42, .24, y+.10*(B.fbm(18, 2, m=m)-.5)); c = mix(c, ramp(v+.15, '#6b5a2c', '#a98f47', '#dcc678', '#fbeeb0'), .85*tip); return c*shut(B, m, .45)
    C = B.base(skin=skin, shank=shank, bone=bone, reed=reed, plume=lambda B, m: ramp(.45+.5*(B.fbm(40, 2, m=m)-.5)+.3*B.slope[m], '#2a1410', '#5d2c1a', '#934f28', '#c98a4c'), gleam=lambda B, m: np.tile(hexa('#c8f25a'), (m.sum(), 1)), seed=2)
    B.glow[B.on('gleam')] = 1; B.shine[B.on('bone')] = .4; return B.lit(C)
