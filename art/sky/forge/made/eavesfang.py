"""The Eavesfang of the sky castle: a beast of weathered stone that sat on the gutter of the keep for a few hundred years. Two swept horns, a mouth that was a rain spout,
bat wings folded over its back, and light in the cracks. It sits like a statue, until you have walked by."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 71, .0062, 1024
SH, EL, WR, FT = arr([.120, .545, .165]), arr([.160, .330, .095]), arr([.145, .110, .185]), arr([.145, .022, .215])
HI, KN, HK, HF = arr([.105, .360, -.215]), arr([.190, .330, -.030]), arr([.165, .130, -.230]), arr([.165, .022, -.170])
HEAD = arr([0, .760, .275]); t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v)); W0, W1, W2 = arr([.070, .640, .010]), arr([.255, .860, -.160]), arr([.235, .360, -.380])
PACK = dict(tall=1.8, near=3200, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .380 -.220\nspine hips 0 .470 -.080\nchest spine 0 .560 .080\nneck chest 0 .655 .175\nhead neck 0 .745 .225 > 0 .700 .470\njaw head 0 .680 .290 > 0 .630 .440
    fl1 chest {t(SH)}\nfl2 fl1 {t(EL)}\nfl3 fl2 {t(WR)} > {t(FT)}\nhl1 hips {t(HI)}\nhl2 hl1 {t(KN)}\nhl3 hl2 {t(HK)} > {t(HF)}
    wl1 chest {t(W0)}\nwl2 wl1 {t(W1)} > {t(W2)}\ntail1 hips 0 .300 -.330\ntail2 tail1 0 .130 -.500 > 0 .060 -.740""")
def rough(P, N): return .0022*fbm(P, 40, 3)-.0030*np.maximum(0, fbm(P, 13, 5, 2)-.15)*3+.0022*dents(P, 34, 2)
def shape(s):
    trunk = melt(.04, limb([[0, .320, -.300], [0, .375, -.210], [0, .460, -.080], [0, .560, .060], [0, .600, .150]], [.070, .112, .098, .130, .100], 1.1, up=(1, 0, 0), n=22), both(ball([.070, .575, .130], (.075, .085, .070)), .02), limb([[0, .300, -.200], [0, .380, -.060], [0, .480, .080]], [.090, .105, .110], n=10))
    ribs = [both(limb([[.015, .560-.060*i, .190-.045*i], [.085, .560-.062*i, .150-.055*i], [.108-.008*i, .600-.066*i, .060-.055*i]], [.014, .018, .008], n=9), .002) for i in range(2)]
    fore = melt(.018, limb([SH+[-.02, .05, -.02], SH, (SH+EL)/2+[.012, 0, 0], EL], [.066, .072, .050, .034], n=12), ball(EL+[0, 0, -.012], .038), limb([EL, (EL+WR)/2+[.010, 0, .012], WR], [.036, .037, .026], n=10), ball(WR, .029))
    hind = melt(.018, limb([HI, (HI+KN)/2+[.02, .035, 0], KN], [.095, .078, .044], n=12), ball(KN, .045), limb([KN, (KN+HK)/2+[0, .02, -.02], HK], [.040, .032, .025], n=10), ball(HK, .029), limb([HK, HF+[0, .016, 0]], [.026, .026], n=6))
    paw = lambda f: [limb([f+[x*.022, .030, -.03], f+[x*.040, .036, .030], f+[x*.048, .016, .072]], [.024, .023, .014], n=8) for x in (-1, 0, 1)]; claw = lambda f: [limb([f+[x*.048, .022, .066], f+[x*.054, .026, .100], f+[x*.056, -.008, .128]], [.0125, .0095, .001], n=7) for x in (-1, 0, 1)]
    neck = limb([[0, .580, .120], [0, .660, .180], [0, .740, .225]], [.100, .078, .068], 1.1, up=(1, 0, 0), n=9); plates = [limb([[0, .690-.085*i+.02*(i > 3), .085-.075*i], [0, .752-.085*i+.02*(i > 3), .045-.082*i]], [.024-.002*i, .003], 1.7, up=(1, 0, 0), n=4) for i in range(5)]
    s.solid('body', 'stone', melt(.012, trunk, *ribs, both(fore, .01), both(hind, .01), neck, *plates, *[both(melt(.006, *paw(f)), 0) for f in (FT, HF)]), 1300, rough, cell=.0062)
    s.solid('claws', 'tooth', both(melt(.0003, *claw(FT), *claw(HF)), 0), 170, cell=.0042, crumbs=5, far=())
    # a broad cat's skull with a beak of a muzzle, a mouth cut wide, heavy brows that run out into the horns
    j = lambda x, y, z: HEAD+arr([x, y, z]); top = melt(.014, ball(j(0, .010, -.010), (.088, .078, .092)), limb([j(0, .004, .05), j(0, -.016, .13), j(0, -.050, .190)], [.060, .046, .026], 1.2, up=(1, 0, 0), n=10), both(limb([j(.010, .034, .112), j(.050, .050, .076), j(.096, .086, .006)], [.019, .027, .024], n=8), 0), both(limb([j(.062, -.030, .010), j(.064, -.040, .080), j(.030, -.040, .140)], [.028, .024, .012], n=8), 0), both(limb([j(.018, .012, .130), j(.030, -.010, .168)], [.014, .012], n=4), 0))
    eyes = both(ball(j(.050, .018, .078), (.024, .016, .026)), 0)
    s.solid('head', 'stone', cut(top, eyes, .005), 520, rough, hold=lambda P: step(.26, .34, P[:, 2]), cell=.0050, bone='head', dense=2.); s.solid('eyes', 'gleam', both(ball(j(.046, .017, .075), (.0200, .0105, .0205)), 0), 52, cell=.0038, bone='head', crumbs=6, far=True)
    s.solid('jaw', 'stone', melt(.008, limb([j(.060, -.062, .010), j(.050, -.092, .085), j(0, -.104, .155), j(-.050, -.092, .085), j(-.060, -.062, .010)], [.022, .020, .020, .020, .022], n=20), limb([j(0, -.108, .140), j(0, -.150, .125)], [.020, .003], n=5), ball(j(0, -.090, .070), (.040, .012, .060))), 170, rough, cell=.0050, bone='jaw', dense=1.4)
    up = [limb([j(x, -.050, z), j(x*1.05, -.050-l, z+.006)], [.0100, .0010], n=4) for z, x, l in ((.158, .024, .064), (.158, -.024, .064), (.115, .036, .026), (.115, -.036, .026), (.075, .046, .022), (.075, -.046, .022))]; lo = [limb([j(x, -.090, z), j(x*1.05, -.090+l, z+.004)], [.0095, .0010], n=4) for z, x, l in ((.135, .030, .046), (.135, -.030, .046), (.095, .042, .024), (.095, -.042, .024))]
    s.solid('teeth', 'tooth', melt(.0003, *up), 76, cell=.0038, bone='head', crumbs=5); s.solid('teeth2', 'tooth', melt(.0003, *lo), 50, cell=.0038, bone='jaw', crumbs=5)
    s.sweep('horn', 'tooth', [j(.066, .066, -.010), j(.115, .130, -.060), j(.135, .175, -.150), j(.110, .195, -.245), j(.080, .255, -.300)], [.029, .026, .020, .012, .001], 7, 10, bone='head', both=True, far=[0, 3, 6, 9], detail=lambda t_, a: .09*np.maximum(0, np.sin(t_*70)), dense=1.3)
    for e, sg in (('l', 1), ('r', -1)): s.cloth(f'ear_{e}', 'stone', (lambda q: lambda u, v: (j(.078, .030, -.020)+np.stack([.120*v, .030*v+(u-.5)*.060*np.sin(np.pi*np.clip(v*.84+.16, 0, 1)), -.060*v+.010*np.cos((u-.5)*3)], 1))*[q, 1, 1])(sg), (10, 14), 30, bone='head', turn=sg < 0)
    # the wings: an arm up and out, three fingers down from its wrist, thin stone skin between them with holes worn in it
    F = [arr([.345, .440, -.300]), arr([.275, .300, -.420]), arr([.150, .300, -.400])]
    s.sweep('arm', 'stone', [W0, (W0+W1)/2+[.035, -.01, .020], W1], [.036, .027, .024], 6, 6, bone='wl1', both=True, far=[0, 2, 5]); s.sweep('spur', 'tooth', [W1-[0, .01, 0], W1+[.020, .050, .030], W1+[.010, .095, .045]], [.019, .012, .001], 5, 4, bone='wl2', both=True, far=[0, 3])
    for i, f in enumerate(F): s.sweep(f'finger{i}', 'stone', [W1, W1+(f-W1)*.5+[.045-.030*i, .010, -.040], f], [.0185, .0125, .0030], 5, 6, bone='wl2', both=True, far=[0, 2, 5])
    edge = [W0+[-.005, -.03, -.02], *F[::-1], W1]
    rib = lambda f, i: (lambda v: W1+(f-W1)*v[:, None]+arr([.045-.030*i, .010, -.040])*(np.sin(np.pi*v))[:, None])
    fan = [rib(F[0], 0), rib(F[1], 1), rib(F[2], 2), lambda v: W1+(W0+[0, -.06, -.05]-W1)*v[:, None]+arr([.02, 0, -.02])*np.sin(np.pi*v)[:, None]]
    def web(u, v):
        k = np.clip((u*3).astype(int), 0, 2); q = u*3-k; A = np.stack([f(v) for f in fan]); i = np.arange(len(u)); a, b = A[k, i], A[k+1, i]; w = np.sin(np.pi*q)
        return a+(b-a)*q[:, None]-(a+b-2*W1)*(.5*.20*w*v*v)[:, None]+arr([-.030, 0, .012])*(w*v)[:, None]
    hole = lambda u, v: np.minimum(np.hypot((u-.20)*3.2, (v-.66)*1.1), np.hypot((u-.55)*3.4, (v-.52)*1.2)) < .085
    s.cloth('web', 'skin', web, (40, 30), 210, holes=hole, turn=False, bone='wl2'); s.cloth('web_r', 'skin', lambda u, v: web(u, v)*[-1, 1, 1], (40, 30), 210, holes=hole, turn=True, bone='wr2')
    s.sweep('tail', 'stone', [[0, .330, -.290], [0, .220, -.400], [0, .110, -.500], [.04, .050, -.600], [0, .050, -.700], [-.02, .075, -.770]], [.055, .040, .030, .023, .017, .012], 6, 9, far=[0, 3, 5, 8]); s.solid('spade', 'tooth', limb([[-.02, .070, -.755], [-.022, .090, -.810], [-.022, .120, -.880]], [.012, .040, .001], .30, up=(0, 1, 0), n=9), 50, cell=.0045, bone='tail2')
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def stone(B, m):
        v = .44+.42*(B.fbm(7, 3, m=m)-.5)+.50*B.slope[m]+.24*n[m, 1]; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#14161f', '#3d4354', '#7c8494', '#c9cdd0'); c = B.strokes(c, .012, 2.2, .4, seed=3, mask=m)[m]
        rain = ss(.50, .74, B.fbm(5, 8, m=m, flat=(4, .5, 4)) if False else B.fbm(6, 8, m=m))*ss(.3, -.4, n[m, 1]); c = mix(c, hexa('#23232d'), .45*rain); moss = ss(.72, .90, B.fbm(9, 5, m=m)+.36*n[m, 1]); c = mix(c, ramp(v, '#2c3320', '#5d6a3a', '#a2a55c', '#dcd48c'), .55*moss); k = np.abs(B.fbm(5, 11, m=m)-.5); c = mix(c, hexa('#0b0a10'), .85*ss(.020, .008, k)); return mix(c, hexa('#ffb347'), .95*ss(.0048, .0018, k)*ss(.52, .60, B.fbm(3.2, 14, m=m))*(np.linalg.norm(P[m]-HEAD, axis=1) > .17))*np.maximum(shut(B, m, .5), .0)
    def tooth(B, m): v = .55+.4*(B.fbm(18, 3, m=m)-.5)+.42*B.slope[m]+.2*n[m, 1]; return ramp(v, '#20212a', '#5f626e', '#a7a8ac', '#eceae4')
    def skin(B, m): d = np.linalg.norm(P[m]*[0, 1, 1]-[0, W1[1], W1[2]], axis=1); v = .30+.50*d+.40*(B.fbm(8, 6, m=m)-.5)+.2*B.slope[m]; c = ramp(v, '#22202e', '#4c4a62', '#7c7a92', '#b5aeb8'); return mix(c, hexa('#4f5a34'), .5*ss(.60, .75, B.fbm(10, 9, m=m)))
    def eye(B, m): return ramp(.5+.6*n[m, 1], '#7a3a08', '#ffa02a', '#ffe07a', '#fffbe0')
    C = B.base(stone=stone, tooth=tooth, skin=skin, gleam=eye, seed=5); B.glow[B.on('gleam')] = .9; m = B.on('body'); B.glow[m] = .85*ss(.0048, .0018, np.abs(B.fbm(5, 11, m=m)-.5))*ss(.52, .60, B.fbm(3.2, 14, m=m)); return B.lit(C)
