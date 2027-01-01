"""The Shearlynx: a gardener once clipped a lynx out of box and left. It has grown out of its shape since: ragged dark leaf on a rusty wire frame,
bare stems for legs, and it took the shears: their blades are its claws. On both flanks the leaf has died, and you see the frame, and that there is nothing in it but a pale light."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 91, .0066, 1024
SH, EL, WR, FT = arr([.130, .560, .230]), arr([.150, .370, .165]), arr([.140, .130, .225]), arr([.140, .030, .250])
HI, KN, HK, HF = arr([.120, .530, -.330]), arr([.160, .370, -.215]), arr([.145, .190, -.390]), arr([.145, .030, -.335])
HEAD = arr([0, .800, .400]); t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v)); TAIL = arr([[0, .600, -.420], [0, .570, -.570], [0, .590, -.740], [0, .690, -.880]])
PACK = dict(tall=1.45, near=3200, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .560 -.320\nspine hips 0 .590 -.110\nchest spine 0 .600 .110\nneck chest 0 .660 .250\nhead neck 0 .750 .340 > 0 .760 .610\njaw head 0 .715 .420 > 0 .680 .560
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(FT)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(HK)} > {t(HF)}
    tail1 hips {t(TAIL[0])}\ntail2 tail1 {t(TAIL[1])}\ntail3 tail2 {t(TAIL[2])} > {t(TAIL[3])}\near_l head .075 .880 .375 > .115 1.02 .350""")
def leafy(P, N): return .0115*fbm(P, 46, 3)+.0080*np.abs(fbm(P, 88, 2))-.0060*np.maximum(0, fbm(P, 20, 2)-.1)*3
def bark(P, N): return .0022*fbm(P, 40, 3)-.0030*ridge(P*[1, .35, 1], 34, 5)
def shape(s):
    hole = both(ball([.165, .560, -.090], (.115, .125, .170)), 0)                        # where the leaf has died, on its flanks
    trunk = melt(.022, ball([0, .590, .160], (.145, .170, .185)), limb([[0, .640, .10], [0, .600, -.10], [0, .610, -.32]], [.120, .098, .112], n=12), ball([0, .575, -.300], (.120, .140, .170)), both(limb([[.085, .680, .170], [.115, .580, .225], [.125, .430, .190]], [.050, .078, .036], n=9), 0), both(limb([[.080, .640, -.320], [.112, .530, -.300], [.140, .400, -.230]], [.060, .092, .038], n=9), 0), limb([[0, .670, .220], [0, .740, .330]], [.105, .088], n=6))
    inner = ball([0, .560, -.085], (.090, .100, .170)); s.solid('body', 'leaf', cut(cut(trunk, hole, .012), inner, .006), 980, leafy, cell=.0068)
    # the frame: hoops and lengths of wire, seen through the hole, and a light in the middle
    wire = [limb([[np.sin(a)*.122, .575+np.cos(a)*.128, z] for a in np.linspace(.35, 2*np.pi-.35, 17)], [.0080], n=34) for z in (-.215, -.150, -.085, -.020, .045)]+[limb([[x, y, -.24], [x*1.10, y, -.085], [x, y, .08]], [.0068], n=9) for x, y in ((.112, .610), (.108, .520), (-.112, .610), (-.108, .520), (0, .452))]
    s.solid('wire', 'rust', melt(.001, *wire), 330, cell=.0046, crumbs=10, far=True); s.solid('heart', 'gleam', ball([0, .565, -.085], (.050, .050, .075)), 60, cell=.0066, far=True)
    stem = lambda a, b, r0, r1, k: limb([a, (arr(a)+b)/2+k, b], [r0, (r0+r1)/2*.86, r1], n=10)
    fore = melt(.010, stem(SH+[0, -.06, 0], EL, .042, .030, [.008, 0, .006]), ball(EL, .034), stem(EL, WR, .028, .024, [0, 0, .010]), ball(WR, .032), limb([WR, FT+[0, .022, .0]], [.028, .032], n=6), limb([EL+[.02, .01, 0], EL+[.060, .045, -.030]], [.012, .005], n=4)); hind = melt(.010, stem(HI+[0, -.05, 0], KN, .050, .034, [.008, 0, .016]), ball(KN, .038), stem(KN, HK, .030, .024, [0, .008, 0]), ball(HK, .031), stem(HK, HF+[0, .020, 0], .026, .030, [0, 0, 0]), limb([HK+[0, .01, -.01], HK+[.012, .030, -.065]], [.012, .005], n=4))
    s.solid('stems', 'wood', melt(0, both(fore, 0), both(hind, 0)), 430, bark, cell=.0058)
    # the shears: two long blades on each front foot, a ring for a knuckle; short ones behind
    bl = lambda f, x, l: melt(0, limb([f+[x*.022, .030, .010], f+[x*.040, .085, .040+l*.35], f+[x*.036, .060, .040+l*.80], f+[x*.022, -.018, .045+l]], [.022, .027, .019, .0012], .42, up=(1, 0, 0), n=12), ring(f+[x*.030, .052, -.002], .020, .0070, (1, 0, 0)))
    s.solid('shears', 'iron', both(melt(0, bl(FT, 1, .250), bl(FT, -1, .215)), 0), 300, cell=.0042, crumbs=8, dense=1.3); s.solid('spurs', 'iron', both(melt(0, bl(HF, 1, .070), bl(HF, -1, .060)), 0), 130, cell=.0044, crumbs=8, far=())
    j = lambda x, y, z: HEAD+arr([x, y, z]); top = melt(.014, ball(j(0, .0, -.010), (.104, .092, .118)), limb([j(0, .006, .05), j(0, -.022, .125), j(0, -.038, .185)], [.066, .050, .034], n=9), both(limb([j(.080, -.020, .030), j(.112, -.095, .000), j(.120, -.170, -.045)], [.040, .030, .003], n=9), 0), both(limb([j(.014, .036, .120), j(.060, .062, .088), j(.112, .096, .020)], [.018, .024, .010], n=8), 0))
    eyes = both(ball(j(.056, .020, .100), (.031, .022, .040)), 0); s.solid('head', 'leaf', cut(top, eyes, .005), 520, lambda P, N: .62*leafy(P, N), hold=lambda P: step(.44, .52, P[:, 2]), cell=.0054, bone='head', dense=1.7)
    s.solid('eyes', 'gleam', both(ball(j(.052, .018, .088), (.0215, .0130, .0250)), 0), 52, cell=.0042, bone='head', crumbs=6, far=True); s.solid('jaw', 'wood', melt(.006, limb([j(.058, -.085, .010), j(.044, -.135, .095), j(0, -.145, .175), j(-.044, -.135, .095), j(-.058, -.085, .010)], [.021, .019, .018, .019, .021], n=20)), 110, bark, cell=.0050, bone='jaw')
    th = [limb([j(x, -.048, z), j(x*1.1, -.056-l, z+.006)], [.0095, .0008], n=4) for z, x, l in ((.182, .022, .088), (.150, .038, .048), (.118, .048, .060), (.086, .054, .040))]; tl = [limb([j(x, -.130, z), j(x*1.1, -.126+l, z+.004)], [.0090, .0008], n=4) for z, x, l in ((.160, .022, .070), (.122, .036, .044), (.086, .046, .050))]
    s.solid('fangs', 'bone', both(melt(0, *th), 0), 80, cell=.0038, bone='head', crumbs=6, far=()); s.solid('teeth', 'bone', both(melt(0, *tl), 0), 50, cell=.0038, bone='jaw', crumbs=6, far=())
    cone = lambda a, b, r: limb([a, (arr(a)+b)/2, b], [r, r*.60, .006], n=8); s.solid('ear_l', 'leaf', cone(j(.074, .070, -.020), j(.116, .215, -.050), .046), 80, lambda P, N: .5*leafy(P, N), cell=.0056, bone='ear_l'); s.solid('ear_r', 'leaf', mirror(cone(j(.074, .070, -.020), j(.116, .215, -.050), .046)), 80, lambda P, N: .5*leafy(P, N), cell=.0056, bone='ear_r')
    for e, sg in (('l', 1), ('r', -1)):
        for k, d in enumerate(([.022, .085, -.020], [-.012, .080, -.030])): s.sweep(f'tuft_{e}{k}', 'wood', [j(.114*sg, .205, -.050), j(.114*sg+d[0]*sg*.6, .205+d[1]*.6, -.050+d[2]*.5), j(.114*sg+d[0]*sg, .205+d[1], -.050+d[2])], [.0068, .0045, .0008], 4, 3, bone=f'ear_{e}', far=())
        for k in range(3): s.sweep(f'whisk_{e}{k}', 'wood', [j(.050*sg, -.040-.012*k, .135), j(.110*sg, -.035-.020*k, .155), j(.170*sg, -.050-.032*k, .120)], [.0042, .0030, .0006], 3, 4, bone='head', far=())
    s.sweep('tailstem', 'wood', [[0, .590, -.420], *TAIL[1:]], [.022, .017, .014, .004], 5, 8, far=[0, 3, 5, 7]); s.mane('tailleaf', 'leaf', [TAIL[1]*.5+TAIL[2]*.5, TAIL[2], TAIL[2]*.5+TAIL[3]*.5, TAIL[3]-[0, .02, 0]], [[.6, .5, -1], [-.6, .6, -1], [.5, .8, -.9], [0, 1, -.5]], size=.030, long=.130, fall=.2, wave=.2, sides=4, rows=4, flat=.28, seed=3)
    # nobody has clipped it for years: shoots and hard leaves stand out along its back, its elbows and its cheeks
    r = np.random.default_rng(6); b_, w_ = [], []
    for k in range(26): z = .33-.74*k/25; a = (-1)**k*r.uniform(.05, .75); R = np.interp(z, [-.42, -.1, .15, .33], [.100, .098, .140, .100]); b_.append([np.sin(a)*R, np.interp(z, [-.42, -.1, .15, .33], [.620, .605, .625, .735])+np.cos(a)*R, z]); w_.append([np.sin(a)*.9, .9, -.75+r.uniform(-.2, .2)])
    s.mane('shoots', 'leaf', b_, w_, size=.030, long=.135, fall=.12, wave=.15, sides=4, rows=3, flat=.26, seed=7); hb = [[.085, .600, .330], [.095, .560, .300], [.155, .460, .170], [.150, .440, -.260], [.060, .880, .320]]; hw = [[.7, -.6, -.6], [.6, -1, -.4], [.5, .2, -1], [.5, .1, -1], [.5, .6, -1]]
    s.mane('shoots_l', 'leaf', hb, hw, size=.028, long=.115, fall=.3, sides=4, rows=3, flat=.26, seed=8); s.mane('shoots_r', 'leaf', [arr(q)*[-1, 1, 1] for q in hb], [arr(q)*[-1, 1, 1] for q in hw], size=.028, long=.115, fall=.3, sides=4, rows=3, flat=.26, seed=8)
    for k in range(7): a = r.uniform(-1., 1.); z = r.uniform(-.40, .26); p = arr([np.sin(a)*.11, .620+np.cos(a)*.11, z]); d = unit(arr([np.sin(a), np.cos(a), -.5])); s.sweep(f'twig{k}', 'wood', [p, p+d*.060, p+d*r.uniform(.12, .20)+[0, 0, -.02]], [.0080, .0060, .0008], 4, 3, far=())
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def leaf(B, m):
        v = .38+.70*(B.fbm(22, 3, m=m)-.5)+.60*B.slope[m]+.20*n[m, 1]; c = ramp(v, '#07120d', '#16331f', '#37622f', '#9ab45a'); d = np.linalg.norm((np.abs(P[m])*[1, 1, 0]+P[m]*[0, 0, 1]-[.165, .560, -.090])/[1, 1, 1.25], axis=1)
        c = mix(c, ramp(v, '#1a0f0a', '#4f3018', '#93622c', '#d3a45a'), .95*ss(.215, .125, d+.05*(B.fbm(14, 9, m=m)-.5))); return mix(c, ramp(v, '#1a130c', '#54401c', '#8f7a30', '#cdb95a'), .55*ss(.60, .74, B.fbm(5, 12, m=m)))*shut(B, m, .45)
    def wood(B, m): v = .42+.5*(B.fbm(16, 3, m=m)-.5)+.45*B.slope[m]+.15*n[m, 1]; return ramp(v, '#15100e', '#3f3027', '#7a6450', '#bfa887')
    def iron(B, m): v = .46+.40*(B.fbm(14, 5, m=m)-.5)+.45*B.slope[m]+.35*n[m, 1]; c = ramp(v, '#1c1f26', '#4f5862', '#a6b2ba', '#f4f8fa'); return mix(c, ramp(v, '#2c120a', '#6e2f14', '#b15a24', '#e09a50'), .75*ss(.54, .66, B.fbm(9, 11, m=m)))
    def rust(B, m): v = .45+.5*(B.fbm(20, 5, m=m)-.5)+.3*n[m, 1]; return ramp(v, '#1f0d08', '#5a2410', '#9c4b1e', '#d98a48')
    def bone(B, m): return ramp(.6+.3*n[m, 1], '#5a4a34', '#b7a67e', '#efe4bf', '#fffaf0')
    def eye(B, m): return ramp(.5+.6*n[m, 1], '#5d7a1a', '#c4e04a', '#f2ffb0', '#ffffff')
    C = B.base(leaf=leaf, wood=wood, iron=iron, rust=rust, bone=bone, gleam=eye, seed=5); B.glow[B.on('gleam')] = .9; B.shine[B.on('iron')] = .6; return B.lit(C)
