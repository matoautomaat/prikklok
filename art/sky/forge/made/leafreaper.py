"""The Leafreaper of the Maple Grove: a mantis as tall as a man that dresses in fallen maple leaves. Two long sickles, folded as if it prays, a heart-shaped face that turns
all the way after you, and wings of scarlet leaf that open when it is angry. In the red of the wood you see it late."""
import numpy as np
from solid import *
SEED, CELL, SIZE = 51, .0050, 1024
t = lambda v: ' '.join(f'{x:.4f}' for x in arr(v)); HEAD = arr([0, .880, .225])
FL = [arr(p) for p in ([.040, .470, .060], [.215, .560, .150], [.265, .045, .250])]; HL = [arr(p) for p in ([.040, .440, -.060], [.225, .580, -.150], [.290, .045, -.330])]
SH, EL, WR, TI = arr([.050, .735, .170]), arr([.115, .560, .300]), arr([.125, .800, .415]), arr([.110, .545, .560])
PACK = dict(tall=1.95, near=3100, middle=1550, far=780, size=512, quality=76, bones=f"""
    hips - 0 .455 -.020\nspine hips 0 .540 .050\nchest spine 0 .700 .140\nneck chest 0 .800 .185\nhead neck 0 .845 .205 > 0 .880 .300
    fl1 hips {t(FL[0])}\nfl2 fl1 {t(FL[1])}\nfl3 fl2 {t(FL[2])} > .270 .005 .290\nhl1 hips {t(HL[0])}\nhl2 hl1 {t(HL[1])}\nhl3 hl2 {t(HL[2])} > .300 .005 -.370
    pl1 chest {t(SH)}\npl2 pl1 {t(EL)}\npl3 pl2 {t(WR)} > {t(TI)}\nwl1 spine .030 .600 .020 > .160 .420 -.330\ntail1 hips 0 .430 -.130 > 0 .350 -.480""")
def rough(P, N): return .0012*fbm(P, 50, 3)
def leaf(w, l, tip=5):
    """The outline of a maple leaf: half width at v (0 root .. 1 tip), with lobes."""
    V = [0, .07, .16, .20, .30, .36, .44, .50, .62, .67, .74, .82, .90, 1.]; W = [.02, .30, .66, .50, 1., .62, .92, .50, .74, .44, .50, .22, .14, 0]; return lambda v: np.interp(v, V, W)*w
def shape(s):
    thorax = melt(.016, limb([[0, .455, -.010], [0, .560, .055], [0, .690, .125], [0, .790, .180], [0, .840, .200]], [.050, .036, .034, .032, .016], .9, n=20), ball([0, .735, .150], (.046, .066, .044)), ball([0, .455, -.020], (.052, .050, .070)))
    belly = limb([[0, .445, -.050], [0, .425, -.180], [0, .375, -.330], [0, .345, -.460], [0, .370, -.540]], [.046, .066, .062, .040, .006], .86, n=24)
    s.solid('body', 'chitin', melt(.02, thorax, *[both(limb([[.030, .640+.040*i, .130+.022*i], [.050, .650+.042*i, .105+.022*i]], [.010, .0015], n=3), 0) for i in range(4)]), 330, rough, cell=.0050)
    s.solid('belly', 'chitin', belly, 210, lambda P, N: -.0075*np.maximum(0, np.cos(P[:, 2]*105))**6+.0010*fbm(P, 50, 2), bone='tail1', cell=.0055)
    leg = lambda a, k, f: melt(.006, limb([a, (a+k)/2+[0, .020, 0], k], [.022, .0165, .0105], n=9), ball(k, .0135), limb([k, (k+f)/2+[.018, .010, 0], f, f+[.008, -.038, .020*np.sign(f[2])]], [.0105, .0085, .0065, .0035], n=12), *[limb([k*(1-u)+f*u, k*(1-u)+f*u+[.030, .016, 0]], [.006, .001], n=3) for u in (.25, .45, .65)])
    s.solid('legs', 'chitin', both(melt(.001, leg(*FL), leg(*HL)), 0), 640, cell=.0046)
    # the sickles: a thick thigh with a row of thorns, a blade that folds back on it
    arm = melt(.008, limb([SH, (SH+EL)/2+[.014, 0, -.006], EL], [.021, .019, .015], n=9), ball(EL, .020), limb([EL, EL+(WR-EL)*.45+[.004, 0, .020], WR], [.020, .0265, .0140], .8, up=(0, 0, 1), n=12), ball(WR, .0165)); u = unit(WR-EL); f = unit(np.cross([1, 0, 0], u))*-1; f = f if f[2] > 0 else -f
    thorn = [limb([EL+(WR-EL)*k+f*.016, EL+(WR-EL)*k+f*(.046+.014*(i % 2))+u*.010], [.0060, .0008], n=3) for i, k in enumerate((.22, .36, .50, .64, .78))]; s.solid('arms', 'chitin', both(arm, 0), 330, rough, cell=.0045); s.solid('thorns', 'blade', both(melt(.0003, *thorn), 0), 90, cell=.0034, crumbs=5, bone=None, far=())
    c = [WR-[0, .006, .004], WR+(TI-WR)*.18+[0, .046, .018], WR+(TI-WR)*.45+[0, .070, .040], WR+(TI-WR)*.78+[0, .040, .036], TI]; s.sweep('blade', 'blade', c, [.0125, .0225, .0235, .0160, .0010], 4, 9, .26, up=(1, 0, 0), bone='pl3', both=True, far=[0, 2, 5, 8], detail=lambda t_, a: .05*np.sin(t_*60), dense=1.6)
    # the face: a heart with two great eyes at its corners, and mandibles below
    j = lambda x, y, z: HEAD+arr([x, y, z]); face = melt(.010, ball(j(0, .006, .010), (.046, .034, .030)), both(ball(j(.050, .030, .004), (.030, .034, .028)), .01), limb([j(0, 0, .020), j(0, -.040, .034), j(0, -.066, .030)], [.030, .020, .009], n=7), both(limb([j(.016, .040, .018), j(.022, .078, .010)], [.010, .002], n=3), 0))
    s.solid('face', 'chitin', face, 250, rough, hold=lambda P: np.ones(len(P))*.6, cell=.0038, bone='head', dense=2.); s.solid('eyes', 'gleam', both(ball(j(.0600, .0340, .0150), (.0235, .0285, .0215)), 0), 120, cell=.0042, bone='head', crumbs=6, far=True, dense=1.4)
    s.solid('mouth', 'blade', both(limb([j(.012, -.058, .034), j(.020, -.082, .044), j(.004, -.098, .042)], [.0075, .0060, .0010], n=8), 0), 60, cell=.0032, bone='head', crumbs=5, far=())
    s.sweep('feel', 'chitin', [j(.014, .050, .020), j(.040, .120, .060), j(.090, .150, .130), j(.130, .130, .190)], [.0045, .0036, .0026, .0008], 3, 5, bone='head', both=True, far=[0, 4])
    # the leaves: one great one on each side as a wing, a smaller one over it, a collar of three behind the head
    def wing(w, l, root, d, side, bow):
        g = leaf(w, l); root, d = arr(root), unit(arr(d)); side = unit(arr(side)); nn = np.cross(d, side)
        return lambda u, v: root+d*(v*l)[:, None]+side*((u-.5)*2*g(v))[:, None]+nn*(bow*np.sin(np.pi*v)*l-.9*np.abs(u-.5)*g(v)*.5)[:, None]
    for nm, (w, l, r, d, sd, b) in dict(wing=(.185, .600, [.030, .600, .010], [.20, -.36, -1], [.62, .80, -.10], .05), over=(.120, .400, [.040, .640, .040], [.42, -.20, -1], [.50, .86, .0], .05)).items():
        for sgn, e in ((1, 'l'), (-1, 'r')): m = arr([sgn, 1, 1]); s.cloth(f'{nm}_{e}', 'leaf', (lambda g: lambda u, v: g(u, v)*m)(wing(w, l, r, d, sd, b)), (22, 40), 150 if nm == 'wing' else 90, folds=lambda u, v: .0035*np.cos(v*24-np.abs(u-.5)*26), bone=f'w{e}1', turn=sgn < 0)
    for i, (x, y, z, l, w) in enumerate(((0, .9, -.9, .230, .080), (.75, .75, -.7, .190, .070), (-.75, .75, -.7, .190, .070))): s.cloth(f'collar{i}', 'leaf', wing(w, l, [x*.03, .770, .140], [x, y, z], [1, -x*.4, 0], -.06), (18, 30), 70, folds=lambda u, v: .004*np.cos(v*26-np.abs(u-.5)*22), bone='chest', turn=True)
def paint(B):
    from coat import hexa, mix, ramp, ss, shut, np; P = B.P*B.h; n = B.n
    def chitin(B, m): v = .42+.45*(B.fbm(14, 3, m=m)-.5)+.40*B.slope[m]+.16*n[m, 1]; c = ramp(v, '#160b10', '#3c1620', '#7c2a24', '#d2733c'); return mix(c, hexa('#0e070b'), .55*ss(.30, .05, P[m][:, 1]))*shut(B, m, .5)
    def blade(B, m): a = np.abs(P[m])-TI*[1, 1, 1]; v = .62+.4*(B.fbm(20, 4, m=m)-.5)+.3*B.slope[m]; c = ramp(v, '#4a2c1c', '#a8783c', '#ecd08a', '#fffbe2'); return mix(c, hexa('#a5121b'), .8*ss(.16, .03, np.linalg.norm(a, axis=1)))
    def leaf_(B, m): d = np.linalg.norm(P[m]*[.6, 1, 1]-[0, .62, .03], axis=1); v = .16+1.15*d+.45*(B.fbm(6, 6, m=m)-.5)+.14*B.slope[m]; c = ramp(v, '#7a0f18', '#c3241c', '#ea5a1e', '#ffb53e'); return mix(c, hexa('#4a0c14'), .55*ss(.64, .74, B.fbm(26, 9, m=m)))
    def eye(B, m): v = .45+.6*((P[m][:, 1]-HEAD[1])/.06)+.3*(n[m, 1]); return ramp(v, '#2a6b2a', '#8fd944', '#e6ff8a', '#ffffe0')
    C = B.base(chitin=chitin, blade=blade, leaf=leaf_, gleam=eye, seed=7); B.glow[B.on('gleam')] = .75; B.shine[B.on('chitin')] = .6; B.shine[B.on('blade')] = .5; return B.lit(C)
