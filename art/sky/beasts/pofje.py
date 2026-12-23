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
    b.skin('paper', '#D2A468', deep='#8E5E34', light='#F6D9A4', brush=.07, grain=9, shade=.55, edge=.9); b.skin('nut', '#6E3020', deep='#38140F', light='#D98F5C', brush=.06, grain=18, shade=.55, edge=.8); b.skin('cloth', '#F6EBD2', deep='#C2A076', light='#FFFFFF', brush=.06, shade=.5); b.skin('nose', '#3A1E22', deep='#1E0E14', light='#9A7068', brush=.02)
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
def crease(b, k, z, y0, y1, on, fold): b.patch(lambda p, n, q: (1-smooth(np.abs(((np.arctan2(p[:, 0], p[:, 2]-z)/TAU*k) % 1)-.5), .02, .10))*smooth(p[:, 1], y0, y0+.03)*(1-smooth(p[:, 1], y1-.03, y1)), fold, on=on, much=.6)
def face(b, c, k, eye, look):
    """The face of a red panda: white brows, white cheeks, a dark-red stripe from the eye to the mouth, lips that blow. c = middle of the head, k = its size."""
    c = np.array(c, float); P = lambda x, y, z: tuple(c+np.array([x, y, z])*k)
    b.ball(P(.46, -.24, .50), (.34*k, .27*k, .32*k), 'white', .06*k, both=True); b.ball(P(0, -.24, .74), (.32*k, .25*k, .34*k), 'white', .07*k); b.eye(P(.40, .10, .60), eye, look, iris='#8A5224', size=.88, dot=.62, ring='#2A1418', lash='#2A1418')
    b.patch(lambda p, n, q: (lambda d: (1-smooth(np.linalg.norm(d/[.17, .085, .5], axis=1), .7, 1.1)))((side(p)-c)/k @ np.array([[.94, .34, 0], [-.34, .94, 0], [0, 0, 1]])-np.array([.40*.94-.50*.34, .40*.34+.50*.94, .62])), '#FFF4E2', on='flesh', much=.95)
    a, e = np.array([.44, -.10]), np.array([.30, -.52]); 
    def tear(p, n, q): d = (side(p)-c)/k; t = np.clip(((d[:, :2]-a) @ (e-a))/((e-a) @ (e-a)), 0, 1); return (1-smooth(np.linalg.norm(d[:, :2]-a-t[:, None]*(e-a), axis=1), .045, .085))*(d[:, 2] > .2)*(d[:, 1] < -.05)
    b.patch(tear, '#8E3420', on='flesh', much=.9)
    b.ball(P(0, -.10, 1.055), (.095*k, .068*k, .060*k), 'nose', .008*k)
    b.ball(P(0, -.335, 1.02), (.105*k, .085*k, .085*k), 'white', .035*k); b.patch(lambda p, n, q: (lambda d: (1-smooth(np.hypot(d[:, 0]/.062, (d[:, 1]+.340)/.054), .7, 1.1))*(d[:, 2] > .95))((p-c)/k), '#7A2C2A', on='flesh', much=1); b.line([P(0, -.17, 1.09), P(0, -.25, 1.085)], .010*k*2, '#5A2C2C', fade=False)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(((side(p)-c)/k-[.62, -.20, .62])/[.17, .12, .25], axis=1), .3, 1.1), '#F0A080', on='flesh', much=.6)
def ear(b, c, k):
    """Wide apart, round at the top, a white edge, dark inside."""
    c = np.array(c, float); P = lambda x, y, z: tuple(c+np.array([x, y, z])*k); b.ball(P(.70, .80, -.06), (.26*k, .30*k, .13*k), 'white', .07*k, turn=(0, 0, -30), both=True); b.ball(P(.70, .84, .05), (.155*k, .185*k, .085*k), 'dark', .012*k, turn=(0, 0, -30), both=True)
    b.patch(lambda p, n, q: (lambda d: smooth(-n[:, 2], -.1, .3)*(1-smooth(np.linalg.norm((d-[.68, .78, -.12])/[.17, .20, .2], axis=1), .8, 1.1)))((side(p)-c)/k), '#A8482A', on='flesh', much=.9)
# ---------------------------------------------------------------- young: in his bag up to the armpits, about to jump
TAIL = [(0, .25, -.12), (0, .235, -.31), (.015, .27, -.44), (.03, .42, -.53), (.03, .60, -.54), (.015, .78, -.48), (-.01, .90, -.40)]
def bag(b, name, at, R, y, folds, n=60, deep=.014, roll=.024):
    """A paper bag: (radius, height) of its wall, soft pleats, the rim rolled outward."""
    w = lambda t, u: 1+deep/R*np.sin(t*TAU*folds)*smooth(u, .06, .2)*(1-smooth(u, .52, .70)); r = roll; H = y
    b.lathe(name, [(0, 0), (R*.80, 0), (R*.90, .014), (R*.98, H*.22), (R*1.03, H*.5), (R*.97, H*.80), (R*.94, H-r*1.2), (R*.95+r*.9, H-r*1.5), (R*.95+r*2.0, H-r*.6), (R*.95+r*1.9, H+r*.7), (R*.95+r*.6, H+r*1.3), (R*.95-r*.6, H+r*.6), (R*.90, H-r*2), (R*.88, H*.62), (0, H*.60)], 'paper', at, n=n, more=2, wave=w)
def young(b):
    clothes(b); c, k = (0, .745, .020), .235
    b.ball((0, .46, -.005), (.185, .20, .165), 'dark'); b.ball((0, .60, .0), (.135, .10, .12), 'fur', .05); b.ball(c, (.268, .205, .222), 'fur', .05); face(b, c, k, .072, (.34, .04, 1)); ear(b, c, k)
    ringed(b, TAIL, [.070, .078, .092, .108, .114, .106, .075], 4, .20)
    # arms over the rim, feet under the bag
    b.limb([(.150, .545, .03), (.245, .560, .085), (.262, .535, .185)], [.062, .054, .050], 'dark', .03, both=True); b.ball((.252, .512, .232), (.054, .048, .048), 'dark', .02, both=True)
    b.ball((.120, .044, .150), (.078, .046, .115), 'dark', .02, both=True); b.limb([(.115, .16, .03), (.120, .07, .09)], [.055, .058], 'dark', .02, both=True)
    bag(b, 'bag', (0, .062, 0), .292, .405, 9); crease(b, 9, 0, .09, .40, 'bag', '#9A6A3A')
    dia = lambda p: np.abs(p[:, 0])/.105+np.abs(p[:, 1]-.262)/.125
    b.patch(lambda p, n, q: (1-smooth(dia(p), .94, 1.02))*(p[:, 2] > .15)*(q[:, 1] < .6), '#C7423A', on='bag'); b.patch(lambda p, n, q: smooth(dia(p), .66, .72)*(1-smooth(dia(p), .78, .84))*(p[:, 2] > .15)*(q[:, 1] < .6), '#F3D9A8', on='bag', much=.9)
    b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.105, (p[:, 1]-.24)/.105), .92, 1.06))*(p[:, 2] < -.1)*(q[:, 1] < .6), '#5A3420', on='bag'); sq = lambda p: np.maximum(np.abs(p[:, 0]-.19), np.abs(p[:, 1]-.29)); b.patch(lambda p, n, q: (1-smooth(sq(p), .046, .052))*(p[:, 2] < -.1)*(q[:, 1] < .6), '#C7423A', on='bag', much=.9); b.patch(lambda p, n, q: (np.abs(sq(p)-.060) < .006)*(np.sin((p[:, 0]+p[:, 1])*180) > -.2)*(p[:, 2] < -.1)*(q[:, 1] < .6), '#FFF1DC', on='bag', much=.9)
    for i, w in enumerate((12, -30, 64, -72, 108, -112, 152, -152)): w = np.radians(w); chestnut(b, (np.sin(w)*.208, .505+.012*(i % 2), np.cos(w)*.205), .058, (np.sin(w)*.45, 1, np.cos(w)*.45), n=10)
raw('pofje_a', young, flesh=11000)
hang('pofje_a', 'nut', ('x_nuts', 1), ('x_nuts', 0))
if __name__ == '__main__':
    make('pofje',
      a=dict(tall=.60, mid=-.03, near=6300, shine=lambda p, c: .75*part('pofje_a', 'nut')(p, c)+.12*part('pofje_a', 'bag')(p, c), stiff={'hips': part('pofje_a', 'bag')}, eye=(0, 0, 0), fat={'head': 1.3, 'chest': 1.1}, lift=0, light=1, vivid=1, bones='''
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
        hl2 hl1   .12 .06 .10      > .12 .035 .25'''))
