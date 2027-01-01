"""The Thornboar of the home isles: a wild boar that an old hedge grew into. Its flesh is twisted root, briar canes stand along its back with thorns as long as a finger,
two of them have grown long and hang over its shoulders, and its tusks are bare pale wood. It scrapes the ground before it comes."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 61, .0066, 1024
SH, EL, WR, FT = arr([.118, .500, .215]), arr([.132, .320, .165]), arr([.124, .120, .215]), arr([.124, .020, .228])
HI, KN, HK, HF = arr([.105, .490, -.390]), arr([.135, .335, -.300]), arr([.122, .170, -.440]), arr([.122, .020, -.400])
HEAD = arr([0, .560, .470]); t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
PACK = dict(tall=1.45, near=3200, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .520 -.360\nspine hips 0 .570 -.130\nchest spine 0 .580 .120\nneck chest 0 .600 .290\nhead neck 0 .580 .410 > 0 .470 .760\njaw head 0 .450 .500 > 0 .400 .700
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(FT)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(HK)} > {t(HF)}
    tail1 hips 0 .560 -.510 > 0 .430 -.640\near_l head .070 .655 .430 > .150 .700 .370\nx_cane_l chest .070 .800 .120 > .255 .650 .060""")
def rough(P, N): return .0030*fbm(P, 30, 3)-.0045*ridge(P*[1, 1, .45], 17, 8)
def shape(s):
    trunk = melt(.05, limb([[0, .430, -.420], [0, .440, -.200], [0, .430, .040], [0, .450, .220]], [.085, .120, .128, .095], 1.1, up=(1, 0, 0), n=18), limb([[0, .490, -.500], [0, .525, -.380], [0, .545, -.190], [0, .560, .020], [0, .570, .170], [0, .575, .310]], [.060, .130, .150, .172, .182, .125], 1.22, up=(1, 0, 0), n=26))
    # roots wind over the body, from the rump to the shoulder, and lift off it in places
    r = np.random.default_rng(4); roots = []
    for i in range(9):
        a0, w = 2*np.pi*i/9+.3, (1 if i % 2 else -1)*(1.1+.5*r.random()); z = np.linspace(-.46, .30, 12); R = np.interp(z, [-.5, -.38, -.19, .02, .17, .31], [.062, .130, .152, .174, .184, .124])*1.01; a = a0+w*(z+.46)*1.7+.12*np.sin(z*22+i)
        roots.append(limb(np.stack([np.sin(a)*R*1.20, .555+np.cos(a)*R*np.where(np.cos(a) < 0, 1.28, 1.02), z], 1), np.interp(np.arange(12), [0, 2, 9, 11], [.010, .034, .029, .008])*(1+.25*r.random()), n=26))
    fore = melt(.02, limb([SH+[-.02, .10, -.02], SH, (SH+EL)/2, EL], [.092, .100, .070, .046], n=12), limb([EL, (EL+WR)/2+[0, 0, .012], WR], [.046, .037, .029], n=9), ball(WR, .034), limb([WR, FT+[0, .030, 0]], [.030, .032], n=6), limb([SH+[.05, .05, .03], SH+[.055, -.08, .05], EL+[.030, .02, .02], WR+[.022, .05, .02]], [.016, .020, .016, .006], n=14))
    hind = melt(.02, limb([HI+[-.02, .08, 0], HI, (HI+KN)/2+[.006, 0, .02], KN], [.100, .115, .082, .047], n=12), limb([KN, (KN+HK)/2+[0, .01, 0], HK], [.047, .036, .028], n=9), ball(HK, .034), limb([HK, HF+[0, .030, 0]], [.030, .032], n=6), limb([HI+[.07, .05, -.02], HI+[.075, -.06, .05], KN+[.030, 0, .01], HK+[.022, .05, .01]], [.015, .021, .016, .006], n=14))
    hoof = lambda f: both(melt(.001, *[limb([f+[x*.017, .036, -.008], f+[x*.021, .004, .020]], [.021, .019], n=5) for x in (-1, 1)], *[limb([f+[x*.020, .050, -.030], f+[x*.030, .030, -.052]], [.011, .004], n=4) for x in (-1, 1)]), 0)
    s.solid('body', 'root', melt(.014, trunk, *roots, both(fore, .01), both(hind, .01)), 1250, rough, cell=.0066); s.solid('hoof', 'horn', melt(0, hoof(FT), hoof(HF)), 230, cell=.0050, crumbs=8)
    # the head: a long wedge, a heavy brow, a flat round snout, jaws of split wood
    j = lambda x, y, z: HEAD+arr([x, y, z]); top = melt(.018, ball(j(0, .020, -.040), (.100, .110, .120)), limb([j(0, .010, .03), j(0, -.040, .15), j(0, -.082, .262)], [.084, .058, .046], 1.05, up=(1, 0, 0), n=12), both(limb([j(.022, .100, .070), j(.062, .086, .040), j(.092, .040, -.010)], [.018, .029, .018], n=8), 0), both(limb([j(.070, -.040, .0), j(.072, -.064, .09), j(.040, -.082, .19)], [.036, .030, .014], n=8), 0), limb([j(0, -.078, .256), j(0, -.084, .290)], [.051, .047], n=4))
    eyes = both(ball(j(.066, .040, .068), (.024, .019, .030)), 0); nose = both(ball(j(.019, -.084, .294), (.0115, .0150, .012)), 0)
    s.solid('head', 'root', cut(cut(top, eyes, .006), nose, .004), 520, rough, hold=lambda P: step(.50, .58, P[:, 2]), cell=.0052, bone='head', dense=1.9)
    s.solid('jaw', 'root', melt(.01, limb([j(.056, -.100, .030), j(.040, -.132, .110), j(0, -.138, .215), j(-.040, -.132, .110), j(-.056, -.100, .030)], [.026, .024, .024, .024, .026], n=20), ball(j(0, -.128, .10), (.040, .018, .080))), 170, rough, cell=.0055, bone='jaw', dense=1.3)
    s.solid('eyes', 'gleam', both(ball(j(.061, .038, .066), (.0175, .0135, .0215)), 0), 52, cell=.0040, bone='head', crumbs=6, far=True)
    for nm, p, rr in (('tusk', [j(.046, -.112, .165), j(.088, -.100, .205), j(.112, -.020, .225), j(.094, .060, .215)], [.0190, .0180, .0125, .0010]), ('tusk2', [j(.040, -.126, .125), j(.084, -.126, .135), j(.110, -.078, .130), j(.108, -.030, .110)], [.0150, .0135, .0085, .0010])): s.sweep(nm, 'bone', p, rr, 6, 7, bone='jaw', both=True, far=[0, 3, 6] if nm == 'tusk' else ())
    s.cloth('ear_l', 'leaf', lambda u, v: j(.070, .090, -.035)+np.stack([.115*v+.006*np.cos((u-.5)*3), .075*v-.045*v*v, -.075*v+(u-.5)*.095*np.sin(np.pi*np.clip(v*.86+.14, 0, 1))], 1), (12, 16), 34, bone='ear_l', turn=False); s.cloth('ear_r', 'leaf', lambda u, v: (j(.070, .090, -.035)+np.stack([.115*v+.006*np.cos((u-.5)*3), .075*v-.045*v*v, -.075*v+(u-.5)*.095*np.sin(np.pi*np.clip(v*.86+.14, 0, 1))], 1))*[-1, 1, 1], (12, 16), 34, bone='ear_r', turn=True)
    # briar canes: a crest of them from brow to rump, high over the shoulders, each with its thorns; the longest bend over and hang
    yy = lambda z: np.interp(z, [-.50, -.38, -.19, .02, .17, .31, .44], [.560, .680, .730, .770, .792, .730, .670]); thorn = []; k = 0
    for i, z in enumerate(np.linspace(.42, -.42, 15)):
        for dx in ((-.035, .035) if i % 2 else (0,)):
            l = np.interp(z, [-.42, -.2, .10, .22, .42], [.15, .21, .330, .300, .13])*(1+.16*r.uniform(-1, 1)); b = arr([dx, yy(z)-.035, z]); w = unit(arr([dx*9+r.uniform(-.15, .15), 1, -.55+r.uniform(-.12, .12)])); e = b+w*l; m = b+w*l*.55+[0, .012, .020]
            s.sweep(f'cane{k}', 'cane', [b, m, e], [.0165, .0125, .0012], 4, 4, bone='neck' if z > .28 else 'chest' if z > .0 else 'spine' if z > -.22 else 'hips', far=[0, 1, 3] if k % 2 == 0 else (), same='cane')
            for q in (.35, .55, .74): p = b+(e-b)*q+[0, .012*np.sin(np.pi*q), .020*np.sin(np.pi*q)]; d = unit(arr([r.uniform(-1, 1), .15, r.uniform(-1, .6)])); thorn.append((k, limb([p, p+d*.046], [.0085, .0008], n=3)))
            k += 1
    s.solid('thorns', 'bone', melt(.0002, *[q for _, q in thorn]), 300, cell=.0036, crumbs=4, far=())
    for e, sg in (('l', 1), ('r', -1)):
        p = [[.050*sg, .740, .130], [.140*sg, .860, .120], [.235*sg, .800, .090], [.275*sg, .640, .060]]; s.sweep(f'branch_{e}', 'cane', p, [.0170, .0140, .0105, .0015], 4, 7, bone=f'x_cane_{e}', far=[0, 2, 4, 6])
        s.solid(f'hooks_{e}', 'bone', melt(.0002, *[limb([arr(q), arr(q)+arr([.030*sg, -.006, .030*w])], [.0085, .0008], n=3) for q, w in zip(p[1:]+[(arr(p[1])+arr(p[2]))/2], (1, -1, 1, -1))]), 40, cell=.0036, bone=f'x_cane_{e}', crumbs=4, far=())
    s.sweep('tail', 'cane', [[0, .565, -.500], [0, .560, -.565], [0, .500, -.620], [0, .415, -.640]], [.018, .012, .0095, .005], 5, 6, far=[0, 3, 5]); s.mane('brush', 'leaf', [[0, .430, -.640], [.006, .420, -.640], [-.006, .415, -.638]], [[.4, -1, -.3], [-.4, -1, -.2], [0, -1, -.6]], size=.022, long=.105, fall=.3, sides=4, rows=4, flat=.24, seed=4, bone='tail1')
    b_, w_ = [], []
    for i in range(16): a = np.radians(-100+200*i/15); b_.append([np.sin(a)*.118, .600-.110*np.cos(a), .320+.01*np.cos(a)]); w_.append([np.sin(a)*.8, -.5*np.cos(a)-.25, .35])
    s.mane('beard', 'leaf', b_, w_, size=.026, long=.120, fall=.7, wave=.2, sides=4, rows=4, flat=.24, seed=8, bone='neck')
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def root(B, m):
        v = .40+.55*(B.fbm(9, 3, m=m)-.5)+.52*B.slope[m]+.16*n[m, 1]; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#140d0c', '#36241b', '#6a4a30', '#b08a58'); c = B.strokes(c, .010, 3.2, .5, seed=3, mask=m)[m]
        moss = ss(.52, .74, B.fbm(8, 5, m=m)+.34*n[m, 1])*ss(.42, .60, P[m][:, 1]); c = mix(c, ramp(v+.1, '#1c2a14', '#3f5a24', '#7f9a3e', '#c3cf74'), .78*moss); return mix(c, hexa('#0d0908'), .55*ss(.30, .06, P[m][:, 1]))*shut(B, m, .5)
    def bone(B, m): v = .58+.4*(B.fbm(24, 3, m=m)-.5)+.35*B.slope[m]+.2*n[m, 1]; return mix(ramp(v, '#4b3a28', '#a08a62', '#e2d3a6', '#fff8e0'), hexa('#3a2b1e'), .3*ss(.55, .72, B.fbm(30, 8, m=m)))
    def cane(B, m): v = .42+.5*(B.fbm(16, 4, m=m)-.5)+.3*B.slope[m]+.2*n[m, 1]; return ramp(v, '#1d1213', '#4a2422', '#7b4331', '#a9803f')
    def leaf(B, m): v = .44+.55*(B.fbm(10, 7, m=m)-.5)+.25*n[m, 1]; return ramp(v, '#1a2213', '#3b4a20', '#71773a', '#b7a75c')
    def eye(B, m): return ramp(.5+.6*n[m, 1], '#7a1c08', '#f0661a', '#ffc247', '#fff0b0')
    C = B.base(root=root, bone=bone, cane=cane, leaf=leaf, gleam=eye, seed=9); B.glow[B.on('gleam')] = .85; B.shine[B.on('bone')] = .35; return B.lit(C)
