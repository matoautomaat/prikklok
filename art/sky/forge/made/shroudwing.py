"""The Shroudwing of the haunted garden: a moth as wide as a door. Its wings are old funeral cloth, grey and torn, with a great pale eye on each; two long ribbons hang from
them. A collar of white fur, a small bare face, and feelers like ferns. It comes to your lantern without a sound."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 81, .0050, 1024
HEAD = arr([0, .735, .180]); W1, W2, W3 = arr([.060, .665, .060]), arr([.270, .730, .020]), arr([.480, .770, -.040])
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v))
PACK = dict(tall=1.75, near=3000, middle=1500, far=900, size=512, quality=78, bones=f"""
    hips - 0 .590 -.060\nspine hips 0 .620 .010\nchest spine 0 .650 .070\nneck chest 0 .695 .130\nhead neck 0 .725 .160 > 0 .730 .270
    wl1 chest {t(W1)}\nwl2 wl1 {t(W2)}\nwl3 wl2 {t(W3)} > .640 .800 -.080\nvl1 chest .050 .630 .010 > .220 .380 -.200\nx_rib_l vl1 .190 .390 -.190 > .230 .060 -.300
    tail1 hips 0 .570 -.140\ntail2 tail1 0 .480 -.290\ntail3 tail2 0 .380 -.390 > 0 .300 -.440\nx_feel_l head .030 .780 .200 > .200 .960 .240""", only={'fore': ['wl1', 'wl2', 'wl3'], 'fore_r': ['wr1', 'wr2', 'wr3'], 'hind': ['vl1', 'x_rib_l'], 'hind_r': ['vr1', 'x_rib_r']})
def rough(P, N): return .0016*fbm(P, 50, 3)
def shape(s):
    thorax = melt(.02, ball([0, .655, .060], (.066, .070, .095)), ball([0, .615, -.040], (.050, .052, .070))); belly = limb([[0, .600, -.070], [0, .570, -.170], [0, .480, -.300], [0, .375, -.395], [0, .290, -.440]], [.046, .066, .058, .038, .003], n=26)
    s.solid('body', 'down', thorax, 200, rough, cell=.0055); s.solid('belly', 'down', belly, 240, lambda P, N: -.0085*np.maximum(0, np.cos((P[:, 2]-P[:, 1]*.9)*62))**6+.0012*fbm(P, 50, 2), cell=.0052)
    # the face: bare, small, hollow under two large lamps of eyes; no mouth, two little hooks
    j = lambda x, y, z: HEAD+arr([x, y, z]); face = melt(.010, ball(j(0, .006, .010), (.050, .052, .046)), limb([j(0, -.012, .030), j(0, -.040, .036), j(0, -.060, .028)], [.034, .024, .014], n=8), both(limb([j(.008, .034, .050), j(.030, .046, .040), j(.054, .034, .010)], [.009, .013, .010], n=8), 0))
    s.solid('face', 'mask', cut(face, both(ball(j(.033, .010, .048), (.0250, .0230, .0250)), 0), .004), 300, rough, hold=lambda P: np.ones(len(P))*.7, cell=.0036, bone='head', dense=2.2); s.solid('eyes', 'gleam', both(ball(j(.0325, .009, .038), (.0225, .0205, .0235)), 0), 90, cell=.0038, bone='head', crumbs=6, far=True, dense=1.2)
    s.solid('hooks', 'claw', both(limb([j(.014, -.048, .046), j(.030, -.078, .060), j(.008, -.104, .060)], [.0070, .0055, .0008], n=7), 0), 50, cell=.0032, bone='head', crumbs=5, far=())
    for i, (x, y, z, k) in enumerate(((.040, .610, .110, 0), (.046, .590, .040, 1), (.040, .570, -.030, 2))): s.sweep(f'leg{i}', 'claw', [[x, y, z], [x+.075, y-.055, z+.050-.05*k], [x+.060, y-.165, z+.030-.07*k], [x+.030, y-.225, z+.055-.07*k]], [.0125, .0092, .0070, .0010], 5, 7, bone='chest' if k < 2 else 'hips', both=True, far=[0, 2, 4, 6] if k < 1 else ())
    # the feelers: a stem that bends out, combs on both sides of it
    st = [j(.018, .044, .020), j(.050, .110, .060), j(.110, .175, .080), j(.185, .205, .060)]; s.sweep('feel_l', 'claw', st, [.0070, .0058, .0044, .0010], 4, 7, bone='x_feel_l', far=[0, 3, 6]); s.sweep('feel_r', 'claw', [q*[-1, 1, 1] for q in st], [.0070, .0058, .0044, .0010], 4, 7, bone='x_feel_r', far=[0, 3, 6])
    c = smooth_line(arr(st), 30)
    for e, sg in (('l', 1), ('r', -1)):
        comb = lambda u, v, sg=sg: (c[np.clip((v*29).astype(int), 0, 29)]+np.stack([(u-.5)*.3, -(u-.5), (u-.5)*.25], 1)*(.115*np.sin(np.pi*np.clip(.12+v*.88, 0, 1))**.8*(.62+.38*np.cos(v*29*np.pi)))[:, None])*[sg, 1, 1]; s.cloth(f'comb_{e}', 'down', comb, (8, 59), 110, bone=f'x_feel_{e}', turn=sg < 0, far=())
    # the collar: three rows of thick fur round its neck, and a strip down the back
    root, way = [], []
    for k, (y, z, r, n) in enumerate(((.700, .125, .050, 14), (.680, .095, .066, 16), (.655, .060, .070, 14))):
        for i in range(n): a = 2*np.pi*(i+.5*(k % 2))/n; root.append([np.sin(a)*r, y+np.cos(a)*r*.9, z]); way.append([np.sin(a)*1., np.cos(a)*.9-.25, .35-.45*k])
    s.mane('collar', 'fur', root, way, size=.024, long=.088, fall=.5, wave=.1, sides=4, rows=4, flat=.34, seed=3, bone='chest')
    # wings of cloth. fore: broad, its edge bitten; hind: smaller, drawn out into a long ribbon
    def fore(u, v, sg=1):  # v along the wing, u from its front edge to its back edge
        a = W1+(arr([.730, .930, .000])-W1)*v[:, None]+arr([0, .075, .035])*np.sin(np.pi*v)[:, None]; wide = .300*np.interp(v, [0, .12, .35, .62, .84, 1], [.30, .52, .90, 1.12, .78, .03])*(1-.07*np.abs(np.sin(v*19))*u)
        return (a+arr([.10, -.86, -.42])*(wide*u)[:, None]+arr([0, .2, -1])*(.030*np.sin(np.pi*u)*np.sin(np.pi*v))[:, None])*[sg, 1, 1]
    def hind(u, v, sg=1):
        a = arr([.045, .640, .000]); d = unit(arr([.46, -.80, -.38])); side = unit(arr([.80, .50, -.10])); w = np.interp(v, [0, .10, .25, .42, .55, .66, .80, .92, 1], [.03, .095, .165, .165, .085, .034, .026, .030, .003])*(1+.05*np.sin(v*40)); c_ = a+d*(v*.800)[:, None]+arr([.06, .10, -.10])*(v*v)[:, None]-arr([.19, 0, 0])*(np.maximum(0, v-.5)**1.4)[:, None]
        return (c_+side*((u-.38)*2*w)[:, None]+arr([.2, .2, -1])*(.02*np.cos((u-.5)*3)*np.sin(np.pi*v))[:, None])*[sg, 1, 1]
    torn = lambda u, v: (u > .80+.16*np.abs(np.sin(v*23))) | (np.hypot((u-.74)*1.1, (v-.40)*2.2) < .050) | (np.hypot((u-.60)*1.1, (v-.86)*2.4) < .055)
    F = dict(folds=lambda u, v: .0050*np.cos(u*30+v*4)*np.minimum(1, v*3))
    s.cloth('fore', 'shroud', fore, (40, 54), 250, holes=torn, turn=True, far=True, **F); s.cloth('fore_r', 'shroud', lambda u, v: fore(u, v, -1), (40, 54), 250, holes=torn, far=True, **F)
    s.cloth('hind', 'shroud', hind, (20, 60), 250, folds=lambda u, v: .004*np.cos(u*22)); s.cloth('hind_r', 'shroud', lambda u, v: hind(u, v, -1), (20, 60), 250, folds=lambda u, v: .004*np.cos(u*22), turn=True)
    ve = lambda q: fore(np.zeros(len(q)), arr(q)); s.sweep('vein', 'claw', list(ve([0, .25, .5, .75, 1.])), [.0135, .0110, .0090, .0066, .0012], 5, 8, both=True, far=[0, 2, 4, 7])
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n; A = np.abs(P)*[1, 1, 1]
    def shroud(B, m):
        p = A[m]; f = B.fbm(9, 3, m=m); v = .30+.50*(f-.5)+.16*B.slope[m]+.25*ss(.10, .55, p[:, 0]); c = ramp(v, '#22202e', '#4d4a5e', '#8c8794', '#cfc6bd')
        up_ = B.on('fore', 'fore_r')[m]; 
        for cen, r, who in (([.440, .742], .068, up_), ([.215, .415], .060, ~up_)):
            d = np.hypot(p[:, 0]-cen[0], (p[:, 1]-cen[1]))/r*(1+.10*(f-.5)); ringed = mix(c, hexa('#14101c'), ss(1.30, 1.10, d)); ringed = mix(ringed, hexa('#e6dfc8'), ss(1.02, .90, d)); ringed = mix(ringed, hexa('#a9a04e'), .9*ss(.74, .62, d)); ringed = mix(ringed, hexa('#0b0812'), ss(.46, .36, d)); ringed = mix(ringed, hexa('#f7f2dc'), ss(.20, .10, np.hypot(d*.6, .0)+.0*d+np.abs(p[:, 0]-cen[0]+.012)/r*.3)); c = np.where((who & (d < 1.35))[:, None], ringed, c)
        band = ss(.50, .58, np.sin(p[:, 0]*26-p[:, 1]*9+4*f)*.5+.5)*.35; c = mix(c, hexa('#1b1826'), band*(c.mean(1) < .78)); return c
    def down(B, m): v = .46+.5*(B.fbm(20, 4, m=m)-.5)+.45*B.slope[m]+.2*n[m, 1]; return ramp(v, '#25202c', '#5a5160', '#a0949a', '#e2d8cc')*shut(B, m, .4)
    def fur(B, m): v = .62+.4*(B.fbm(18, 4, m=m)-.5)+.3*B.slope[m]+.25*n[m, 1]; return ramp(v, '#4a4450', '#968d92', '#ddd5c8', '#fffaf0')
    def mask(B, m): v = .62+.35*(B.fbm(22, 3, m=m)-.5)+.45*B.slope[m]+.2*n[m, 1]; return ramp(v, '#2a2230', '#8d8084', '#dccfbe', '#fff7e6')*shut(B, m, .6)
    def claw(B, m): return ramp(.45+.4*(B.fbm(20, 4, m=m)-.5)+.3*n[m, 1], '#120d14', '#3a2c32', '#7a5f58', '#b89a80')
    def eye(B, m): return ramp(.5+.5*n[m, 1], '#2f6a4a', '#8fe08a', '#e4ffb0', '#ffffea')
    C = B.base(shroud=shroud, down=down, fur=fur, mask=mask, claw=claw, gleam=eye, seed=7); B.glow[B.on('gleam')] = .9; return B.lit(C)
