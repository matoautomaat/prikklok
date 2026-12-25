"""ECHO ISLES - Pofje, a red panda in a paper bag of hot chestnuts from the night market, and Pofpanda, who ties the bag to his belly and
blows on every chestnut before you get it. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import hang, make, np, part, path, raw, smooth, unit
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """Where two triangles fall onto each other when there are fewer, both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def clothes(b):
    b.skin('fur', '#B8562C', deep='#6E2A1E', light='#F0A565', brush=.13, grain=22, shade=.62); b.skin('dark', '#46292F', deep='#22121E', light='#8A5A55', brush=.10, grain=20, shade=.5); b.skin('white', '#FFF1DC', deep='#D0A07E', light='#FFFFFF', brush=.06, shade=.5)
    b.skin('paper', '#D8B78A', deep='#8E6844', light='#F8E8C8', brush=.05, grain=9, shade=.55, edge=.9); b.skin('nut', '#6E3020', deep='#38140F', light='#D98F5C', brush=.06, grain=18, shade=.55, edge=.8); b.skin('cloth', '#F6EBD2', deep='#C2A076', light='#FFFFFF', brush=.06, shade=.5); b.skin('nose', '#3A1E22', deep='#1E0E14', light='#9A7068', brush=.02)
side = lambda p: p*np.where(p[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]])
def along(P, n=120):
    """How far along the line P every point is, 0..1, and how far from it."""
    C = path(np.array(P, float), 1, 24)[0]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; L = L/L[-1]
    def f(p): d = np.linalg.norm(p[:, None]-C[None], axis=2); i = d.argmin(1); return L[i], d[np.arange(len(p)), i]
    return f
def ringed(b, P, r, k, first, last=.98):
    """A thick tail with k pale rings; the end is dark."""
    f = along(P); b.limb(P, r, 'fur', .05); R = max(r)*1.6
    def far(p): t, d = f(p); return t, (d < R)*(t > first)
    b.patch(lambda p, n, q: (lambda t, ok: ok*smooth(np.sin((t-first)/(1-first)*TAU*k-1.2), .05, .35)*(t < .93))(*far(p)), '#F2BC80', on='flesh', much=.95); b.patch(lambda p, n, q: (lambda t, ok: ok*smooth(t, .91, .95))(*far(p)), '#4A2430', on='flesh', much=.95)
def chestnut(b, at, r, up=(0, 1, 0), split=False, name='nut', n=11):
    k = r; b.lathe(name, [(0, -.80*k), (.55*k, -.78*k), (.92*k, -.42*k), (1.0*k, .06*k), (.76*k, .58*k), (.30*k, .92*k), (0, 1.12*k)], 'nut', at, up, n=n, more=2); at, up = np.array(at, float), unit(np.array(up, float)); own = lambda p: np.linalg.norm(p-at, axis=1) < r*1.35; h = lambda p: ((p-at) @ up)/r
    b.patch(lambda p, m, q: own(p)*(1-smooth(h(p), -.50, -.36)), '#E3BE8E', on=name, much=.95); b.patch(lambda p, m, q: own(p)*(1-smooth(np.linalg.norm((p-at)/r-unit(up+np.array([-.35, .25, .75]))*.92, axis=1), .10, .34)), '#F3B884', on=name, much=.8)
    if split:
        s = unit(np.cross(up, [0, .3, 1])); w = np.cross(up, s); b.patch(lambda p, m, q: own(p)*smooth(h(p), .25, .5)*(1-smooth(np.minimum(np.abs((p-at) @ s), np.abs((p-at) @ w))/r, .10, .22)), '#FBE2A0', on=name, much=1)
def crease(b, k, z, y0, y1, on, fold):
    """Folds of paper: a dark line in every valley, a light one on every edge, two that run across."""
    a = lambda p: np.arctan2(p[:, 0], p[:, 2]-z)/TAU*k; ok = lambda p, q: smooth(p[:, 1], y0, y0+.03)*(1-smooth(p[:, 1], y1-.02, y1))*(q[:, 1] < .55)
    b.patch(lambda p, n, q: (1-smooth(np.abs(a(p)-np.round(a(p))), .02, .07))*ok(p, q), fold, on=on, much=.75); b.patch(lambda p, n, q: (1-smooth(np.abs((a(p) % 1)-.5), .015, .05))*ok(p, q), '#FFF2D6', on=on, much=.8)
    for h, t in ((.30, .05), (.68, -.04)): b.patch(lambda p, n, q, h=h, t=t: (1-smooth(np.abs(p[:, 1]-y0-(y1-y0)*(h+t*np.sin(a(p)/k*TAU*2+h*9))), .002, .006))*ok(p, q)*(np.sin(a(p)*2.2+h*20) > -.3), fold, on=on, much=.5)
def face(b, c, k, eye, look, brow=0):
    """The face of a red panda: white brows, white cheeks, a dark-red stripe from the eye to the mouth, lips that blow. c = middle of the head, k = its size."""
    c = np.array(c, float); P = lambda x, y, z: tuple(c+np.array([x, y, z])*k)
    b.ball(P(.46, -.24, .50), (.34*k, .27*k, .32*k), 'white', .06*k, both=True); b.ball(P(0, -.24, .74), (.32*k, .25*k, .34*k), 'white', .07*k); b.eye(P(.425, .07, .555), eye, look, iris='#6B381C', white='#4A2218', size=.96, dot=.76, ring='#4A2418', lash='#4A2218')
    b.patch(lambda p, n, q: (lambda d: (1-smooth(np.linalg.norm(d/[.17, .085, .5], axis=1), .7, 1.1)))((side(p)-c)/k @ np.array([[.94, .34, 0], [-.34, .94, 0], [0, 0, 1]])-np.array([.40*.94-.50*.34, .40*.34+.50*.94+brow, .62])), '#FFF4E2', on='flesh', much=.95)
    a, e = np.array([.50, -.12]), np.array([.36, -.60]); 
    def tear(p, n, q): d = (side(p)-c)/k; t = np.clip(((d[:, :2]-a) @ (e-a))/((e-a) @ (e-a)), 0, 1); return (1-smooth(np.linalg.norm(d[:, :2]-a-t[:, None]*(e-a), axis=1), .030+.035*(1-t), .11))*(d[:, 2] > .2)*(d[:, 1] < -.05)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(((side(p)-c)/k-[.70, -.27, .50])/[.34, .27, .55], axis=1), .72, 1.05), '#FFF0DC', on='flesh', much=.9)
    b.patch(tear, '#8E3420', on='flesh', much=.9)
    b.ball(P(0, -.10, 1.055), (.095*k, .068*k, .060*k), 'nose', .008*k)
    b.ball(P(0, -.335, 1.02), (.105*k, .085*k, .085*k), 'white', .035*k); b.patch(lambda p, n, q: (lambda d: (1-smooth(np.hypot(d[:, 0]/.062, (d[:, 1]+.340)/.054), .7, 1.1))*(d[:, 2] > .95))((p-c)/k), '#7A2C2A', on='flesh', much=1); b.line([P(0, -.17, 1.09), P(0, -.25, 1.085)], .010*k*2, '#5A2C2C', fade=False)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(((side(p)-c)/k-[.62, -.20, .62])/[.17, .12, .25], axis=1), .3, 1.1), '#F0A080', on='flesh', much=.6)
def ear(b, c, k):
    """Wide apart, round at the top, a white edge, dark inside."""
    c = np.array(c, float); P = lambda x, y, z: tuple(c+np.array([x, y, z])*k); b.ball(P(.70, .80, -.06), (.26*k, .30*k, .13*k), 'white', .07*k, turn=(0, 0, -30), both=True); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(((side(p)-c)/k-[.70, .56, -.02])/[.30, .22, .36], axis=1), .78, 1.08), '#F7E0C0', on='flesh', much=.85); b.ball(P(.70, .84, .05), (.155*k, .185*k, .085*k), 'dark', .012*k, turn=(0, 0, -30), both=True)
    b.patch(lambda p, n, q: (lambda d: smooth(-n[:, 2], -.1, .3)*(1-smooth(np.linalg.norm((d-[.68, .78, -.12])/[.17, .20, .2], axis=1), .8, 1.1)))((side(p)-c)/k), '#A8482A', on='flesh', much=.9)
# ---------------------------------------------------------------- young: in his bag up to the armpits, about to jump
TAIL = [(0, .25, -.12), (0, .235, -.31), (.015, .27, -.44), (.03, .42, -.53), (.03, .60, -.54), (.015, .78, -.48), (-.01, .90, -.40)]
def square(t, e=4.2): return (np.abs(np.cos(t*TAU))**e+np.abs(np.sin(t*TAU))**e)**(-1/e)           # seen from above a bag is a square with round corners
def bag(b, name, at, R, y, cuff, n=64, teeth=22, e=4.2, uv=1.3):
    """A paper bag: a square with round corners, folded sides, the top turned down over itself, its edge cut in a zigzag. R = half a side."""
    zig = lambda x: 2*np.abs(x-np.floor(x+.5)); C = cuff; H = y; prof = [(0, 0), (R*.86, 0), (R*.95, .012), (R*.99, H*.2), (R*1.02, H*.45), (R*.99, H*.70), (R*.97, H-C*1.05), (R*.97, H-C*.96), (R*1.035, H-C), (R*1.055, H-C*.9), (R*1.05, H-C*.45), (R*1.035, H-.012), (R*1.0, H), (R*.95, H-.014), (R*.92, H-C), (R*.89, H*.62), (0, H*.60)]
    fold = lambda t, u: 1-.040*np.exp(-((((t*4+.5) % 1)-.5)/.075)**2)*(np.floor(t*4+.5) % 2 == 0)*smooth(u, .08, .2)*(1-smooth(u, .40, .46))+.012*np.sin(t*TAU*5+u*9)*smooth(u, .08, .2)*(1-smooth(u, .8, .9))
    b.lathe(name, prof, 'paper', at, n=n, more=2, uv=uv, wave=lambda t, u: square(t, e)*fold(t, u)); q = b.parts[-1]; V, U = q['V'], np.array(q['uv'] if 'uv' in q else q['Q']); y0 = at[1]+H-C; w = np.arctan2(V[:, 0]-at[0], V[:, 2]-at[2])/TAU; edge = (1-smooth(np.abs(V[:, 1]-y0), .0, C*.16))*(np.maximum(np.abs(V[:, 0]-at[0]), np.abs(V[:, 2]-at[2])) > R*1.005); V[:, 1] += edge*(zig(w*teeth)-.5)*C*.42
def crease(b, at, R, y, cuff, on, fold):
    """What makes it paper: a sharp fold on every corner, one down the middle of the sides, crinkles that run every which way, a pale zigzag edge."""
    x = lambda p: (p-np.array(at))/[R, y, R]; low = lambda p, q: smooth(x(p)[:, 1], .03, .06)*(x(p)[:, 1] < 1-cuff/y*.95)*(q[:, 1] < .62)
    b.patch(lambda p, n, q: (1-smooth(np.abs(np.abs(x(p)[:, 0])-np.abs(x(p)[:, 2])), .015, .05))*low(p, q), '#FFF4DC', on=on, much=.75); b.patch(lambda p, n, q: (1-smooth(np.abs(x(p)[:, 2]), .02, .06))*(np.abs(x(p)[:, 0]) > .6)*low(p, q), fold, on=on, much=.8)
    rng = np.random.default_rng(5); L = [(rng.uniform(0, 1), rng.uniform(.10, .72), rng.uniform(-1.1, 1.1), rng.uniform(.035, .075)) for _ in range(26)]
    def crinkle(p, n, q):
        X = x(p); w = np.arctan2(X[:, 0], X[:, 2])/TAU % 1; o = np.zeros(len(p))
        for c, h, t, l in L: dx = ((w-c+.5) % 1-.5); dy = (X[:, 1]-h)*.32; u = dx*np.cos(t)+dy*np.sin(t); v = dy*np.cos(t)-dx*np.sin(t); o = np.maximum(o, (1-smooth(np.abs(v), .0015, .0045))*(1-smooth(np.abs(u), l*.6, l)))
        return o*low(p, q)
    b.patch(crinkle, fold, on=on, much=.55); b.patch(lambda p, n, q: smooth(x(p)[:, 1], 1-cuff/y*1.02, 1-cuff/y*.9)*(q[:, 1] > .42), '#F2DDB6', on=on, much=.7); b.patch(lambda p, n, q: smooth(x(p)[:, 1], .975, .995), '#FFF6E0', on=on, much=.8)
def young(b):
    clothes(b); c, k = (0, .745, .020), .235
    b.ball((0, .46, -.005), (.185, .20, .165), 'dark'); b.ball((0, .60, .0), (.135, .10, .12), 'fur', .05); b.ball(c, (.268, .205, .222), 'fur', .05); face(b, c, k, .096, (.36, .03, 1)); ear(b, c, k)
    ringed(b, TAIL, [.070, .078, .092, .108, .114, .106, .075], 4, .20)
    b.patch(lambda p, n, q: 1-smooth(p[:, 1]+9*np.maximum(0, np.abs(p[:, 2])-.20), .60, .63), '#46292F', on='flesh', much=.0+.6)
    # arms over the rim, feet under the bag
    b.limb([(.150, .545, .03), (.245, .560, .085), (.262, .535, .185)], [.062, .054, .050], 'dark', .03, both=True); b.ball((.252, .512, .232), (.054, .048, .048), 'dark', .02, both=True)
    b.ball((.120, .044, .150), (.078, .046, .115), 'dark', .02, both=True); b.limb([(.115, .16, .03), (.120, .07, .09)], [.055, .058], 'dark', .02, both=True)
    B0 = (0, .058, 0); bag(b, 'bag', B0, .262, .415, .085); crease(b, B0, .262, .415, .085, 'bag', '#A5794C')
    dia = lambda p: np.abs(p[:, 0])/.112+np.abs(p[:, 1]-.225)/.118
    b.patch(lambda p, n, q: (1-smooth(dia(p), .94, 1.02))*(p[:, 2] > .15)*(q[:, 1] < .6), '#C7423A', on='bag'); b.patch(lambda p, n, q: smooth(dia(p), .60, .68)*(1-smooth(dia(p), .74, .82))*(p[:, 2] > .15)*(q[:, 1] < .6), '#FFE9BE', on='bag', much=.95)
    b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.105, (p[:, 1]-.24)/.105), .92, 1.06))*(p[:, 2] < -.1)*(q[:, 1] < .6), '#5A3420', on='bag'); sq = lambda p: np.maximum(np.abs(p[:, 0]-.19), np.abs(p[:, 1]-.29)); b.patch(lambda p, n, q: (1-smooth(sq(p), .046, .052))*(p[:, 2] < -.1)*(q[:, 1] < .6), '#C7423A', on='bag', much=.9); b.patch(lambda p, n, q: (np.abs(sq(p)-.060) < .006)*(np.sin((p[:, 0]+p[:, 1])*180) > -.2)*(p[:, 2] < -.1)*(q[:, 1] < .6), '#FFF1DC', on='bag', much=.9)
    for i, w in enumerate((12, -30, 64, -72, 108, -112, 152, -152)): w = np.radians(w); chestnut(b, (np.sin(w)*.208, .505+.012*(i % 2), np.cos(w)*.205), .058, (np.sin(w)*.45, 1, np.cos(w)*.45), n=10)
# ---------------------------------------------------------------- grown: upright on one leg, the bag tied to his belly, a cone held out
TAIL2 = [(-.01, .245, -.15), (.02, .185, -.30), (.17, .140, -.40), (.345, .128, -.30), (.425, .135, -.10), (.405, .175, .095), (.335, .265, .180)]
def belt(b, name, y, h, cy, seed=0):
    """A cloth band round the hips and the bag together: the hull of both, seen from above."""
    from scipy.spatial import ConvexHull
    a = np.linspace(0, TAU, 90, endpoint=False); P = np.r_[np.c_[.226*np.sin(a), .203*np.cos(a)-.012], np.c_[.163*np.sin(a)*square(a/TAU, 2.75), .163*np.cos(a)*square(a/TAU, 2.75)+.212]]; H = P[ConvexHull(P).vertices]-[0, cy]; w = np.arctan2(H[:, 0], H[:, 1]); o = np.argsort(w); w, R = w[o], np.linalg.norm(H[o], axis=1); w, R = np.r_[w-TAU, w, w+TAU], np.r_[R, R, R]
    def rad(t): i = np.searchsorted(w, t)-1; p, q = R[i]*np.array([np.sin(w[i]), np.cos(w[i])]), R[i+1]*np.array([np.sin(w[i+1]), np.cos(w[i+1])]); d = np.array([np.sin(t), np.cos(t)]); n = np.array([q[1]-p[1], p[0]-q[0]]); return (p @ n)/(d @ n)
    f = lambda u, v: (lambda t: np.array([np.sin(t)*(rad(t)+.010+.006*np.sin(v*np.pi)), y+(v-.5)*h*(1+.10*np.sin(t*3+1))+.012*np.cos(t), np.cos(t)*(rad(t)+.010+.006*np.sin(v*np.pi))+cy]))((u-.5)*TAU*.99999)
    b.sheet(name, f, 40, 4, .018, 'cloth', round_=True); b.patch(lambda p, n, q: smooth(q[:, 1], .66, .72)*(1-smooth(q[:, 1], .88, .94)), '#C7423A', on=name, much=.95)
def bow(b, name, at, k):
    at = np.array(at, float)
    for m in (1, -1):
        def loop(u, v, m=m): t = v*TAU; r = np.sin(t/2)**.8; return at+np.array([m*(.020+.150*np.sin(t/2)**1.1), .028+.050*np.sin(t)*1.15+.030*np.sin(t/2), -.012-.020*np.sin(t/2)])*k+np.array([0, 0, 1])*(u-.5)*.070*k*(.55+.45*r)*-1+np.array([0, .25, 0])*(u-.5)*.07*k
        b.sheet(name, loop, 3, 18, .014, 'cloth', fine=True)
        def end(u, v, m=m): return at+np.array([m*(.012+.105*v+.02*np.sin(v*5)), -.02-.185*v, -.022-.050*v+.014*np.sin(v*6+m)])*k+np.array([.92, m*.35, 0])*(u-.5)*(.040+.052*v)*k*m
        b.sheet(name, end, 3, 8, .014, 'cloth', fine=True)
    b.lathe(name, [(0, -.030*k), (.026*k, -.026*k), (.037*k, 0), (.026*k, .026*k), (0, .030*k)], 'cloth', at+[0, 0, -.022*k], (0, .2, 1), n=12, more=2, fine=True)
    b.patch(lambda p, n, q: ((q[:, 0] > .66) & (q[:, 0] < .90))*1., '#C7423A', on=name, much=.95)
def grown(b):
    clothes(b); c, k = (.0, .775, .015), .205
    b.ball((0, .285, -.012), (.226, .222, .198), 'fur'); b.ball((0, .505, -.010), (.158, .170, .135), 'fur', .08); b.ball((0, .315, .072), (.182, .215, .158), 'dark', .03); b.ball((0, .520, .052), (.128, .150, .104), 'dark', .04)
    # weight on his left leg, the other a step out
    b.limb([(.105, .20, .0), (.118, .10, .005), (.118, .045, .03)], [.092, .078, .064], 'dark', .05); b.ball((.120, .037, .085), (.064, .037, .108), 'dark', .03); b.limb([(-.110, .21, .0), (-.165, .11, .055), (-.182, .045, .085)], [.090, .076, .062], 'dark', .05); b.ball((-.194, .036, .140), (.062, .036, .104), 'dark', .03, turn=(0, -18, 0))
    b.ball((0, .645, -.005), (.105, .08, .09), 'fur', .05); b.ball(c, (.222, .172, .186), 'fur', .05); face(b, c, k, .079, (.36, .04, 1), .055); ear(b, c, k)
    ringed(b, TAIL2, [.055, .068, .084, .092, .092, .088, .066], 6, .12)
    # left hand holds a paper cone out to you, the right one is lifted: careful, hot
    b.limb([(.140, .555, .01), (.232, .475, .070), (.243, .455, .175), (.222, .480, .245)], [.060, .053, .046, .040], 'dark', .035); b.ball((.216, .490, .272), (.043, .036, .040), 'dark', .02); b.limb([(-.140, .555, .01), (-.255, .490, .060), (-.300, .560, .140), (-.300, .640, .175)], [.060, .053, .045, .038], 'dark', .035); b.ball((-.300, .655, .180), (.046, .040, .030), 'dark', .02)
    for x, y in ((-.045, .055), (-.012, .078), (.026, .066)): b.limb([(-.300+x*.6, .670, .183), (-.300+x, .670+y, .196)], [.017, .016], 'dark', .012)
    from_, to = np.array([.216, .405, .318]), np.array([.222, .585, .345]); up = unit(to-from_); L = np.linalg.norm(to-from_)
    b.lathe('cone', [(0, 0), (.012, .004), (.034, L*.5), (.060, L*.96), (.066, L), (.060, L*1.02), (.052, L*.93), (0, L*.80)], 'paper', from_, up, n=20, more=2, wave=lambda t, u: 1+.05*np.sin(t*TAU*1+.6)*u); b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 0]*2 % 1)-.5-(q[:, 1]-.3)*.5), .02, .07))*(q[:, 1] < .6), '#96683A', on='cone', much=.7); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 1]-.42), .03, .05)), '#C7423A', on='cone', much=.85)
    chestnut(b, to+[-.020, .006, .012], .036, (-.3, 1, .4), True, 'treat', 10); b.parts[-1]['fine'] = True; chestnut(b, to+[.024, .012, -.012], .035, (.35, 1, -.1), False, 'treat', 10); b.parts[-1]['fine'] = True
    # one real round bag on his belly, the rim rolled over twice, full to the top
    Z = .212; B0 = (0, .200, Z); bag(b, 'bag', B0, .156, .275, .056, 48, 18, 2.75, 1.7); crease(b, B0, .156, .275, .056, 'bag', '#A5794C')
    dia = lambda p: np.abs(p[:, 0])/.062+np.abs(p[:, 1]-.258)/.052
    b.patch(lambda p, n, q: (1-smooth(dia(p), .94, 1.02))*(p[:, 2] > Z)*(q[:, 1] < .6), '#C7423A', on='bag'); b.patch(lambda p, n, q: smooth(dia(p), .50, .58)*(1-smooth(dia(p), .70, .78))*(p[:, 2] > Z)*(q[:, 1] < .6), '#FFE9BE', on='bag', much=.95)
    for i, (w, r, h) in enumerate([(j*TAU/6+.2, .096, .468) for j in range(6)]+[(j*TAU/3+.5, .043, .512) for j in range(3)]): chestnut(b, (np.sin(w)*r, h, Z+np.cos(w)*r), .049, (np.sin(w)*.6, 1, np.cos(w)*.6), i in (0, 3, 7), n=9); b.parts[-1]['fine'] = i in (1, 3, 5, 6)
    belt(b, 'band', .345, .062, .09); bow(b, 'bow', (0, .352, -.222), .98)
raw('pofje_a', young, flesh=11000)
raw('pofje_b', grown, flesh=10000)
hang('pofje_a', 'nut', ('x_nuts', 1), ('x_nuts', 0))
if __name__ == '__main__':
    make('pofje',
      a=dict(tall=.60, mid=-.03, near=6000, quality=78, shine=lambda p, c: .75*part('pofje_a', 'nut')(p, c)+.12*part('pofje_a', 'bag')(p, c), stiff={'hips': part('pofje_a', 'bag')}, eye=(0, 0, 0), fat={'head': 1.3, 'chest': 1.1}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .20 0
        chest hips   0 .42 0
        neck  chest  0 .59 0
        head  neck   0 .70 .02     > 0 .72 .28
        x_nuts hips  0 .46 0       > 0 .54 0
        tail1 hips   0 .24 -.22
        tail2 tail1  .02 .32 -.48
        tail3 tail2  .03 .56 -.545 > -.01 .93 -.38
        pl1 chest .15 .545 .03
        pl2 pl1   .245 .56 .09
        pl3 pl2   .262 .53 .19     > .252 .51 .26
        hl1 hips  .115 .13 .04
        hl2 hl1   .12 .06 .10      > .12 .035 .25'''),
      b=dict(tall=1.20, near=6500, far=985, quality=76, shine=lambda p, c: .75*part('pofje_b', 'nut', 'treat')(p, c)+.12*part('pofje_b', 'bag', 'cone')(p, c), stiff={'hips': part('pofje_b', 'bag', 'band', 'nut'), 'x_bow': part('pofje_b', 'bow'), 'pl3': part('pofje_b', 'cone', 'treat')}, eye=(0, 0, 0), fat={'head': 1.2, 'hips': 1.3}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .27 -.01
        chest hips   0 .47 -.01
        neck  chest  0 .625 -.005
        head  neck   0 .72 .01      > 0 .76 .25
        x_bow hips   0 .352 -.205   > 0 .352 -.27
        tail1 hips   0 .22 -.17
        tail2 tail1  .10 .135 -.37
        tail3 tail2  .345 .105 -.30
        tail4 tail3  .425 .118 -.06 > .335 .235 .185
        pl1 chest .140 .555 .01
        pl2 pl1   .235 .475 .070
        pl3 pl2   .243 .458 .185    > .216 .492 .29
        pr1 chest -.140 .555 .01
        pr2 pr1   -.255 .490 .060
        pr3 pr2   -.300 .575 .148   > -.300 .72 .20
        hl1 hips  .108 .19 0
        hl2 hl1   .118 .10 .005
        hl3 hl2   .118 .045 .03     > .12 .035 .18
        hr1 hips  -.112 .20 0
        hr2 hr1   -.165 .11 .055
        hr3 hr2   -.182 .045 .085   > -.21 .035 .23'''))
