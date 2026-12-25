"""ECHO ISLES - Vijzo, a small kangaroo with a stone mortar in his pouch and the pestle for a tail, and Stampoeroe: tall, bent forward over
his ribbed bowl, the heavy pestle high behind him. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import make, noise, np, part, path, raw, smooth, turned, unit
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """Where two triangles fall onto each other when there are fewer, both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def block(b, at, half, r, skin, melt=.03, turn=(0, 0, 0), both=False):
    """A soft box in the flesh."""
    at, h = np.array(at, float), np.array(half, float); M = turned(turn); big = np.abs(M) @ h
    def f(p): q = np.abs((p-at) @ M)-(h-r); return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r, np.zeros(len(p))
    b.mass(f, at-big, at+big, skin, melt, False, both)
def ear(b, foot, tip, wide, look, notch=False):
    """A long upright ear: a leaf of fur, hollow in front, with a pale inside. look = where the hollow looks."""
    foot, tip = np.array(foot, float), np.array(tip, float); d = tip-foot; L = np.linalg.norm(d); d = d/L; n = np.array(look, float); n = unit(n-d*(n @ d)); s = np.cross(d, n)
    for m in (1, -1):
        F = np.array([m, 1, 1.]); f0, D, N, S = foot*F, d*F, n*F, s*F
        def shape(p, k=1., back=0., f0=f0, D=D, N=N, S=S, m=m):
            q = p-f0; t = q @ D/L; x = np.abs(q @ S)/(wide*k); y = q @ N+back-.022*(1-np.clip(x, 0, 1.4)**2)*-1; w = np.maximum(np.sin(np.pi*np.clip(.16+.84*t, 0, 1)**.92), .02)**.75; e = (x/np.maximum(w, .05)-1)*wide*k*w
            if notch and m > 0: e = np.maximum(e, .028-np.hypot(q @ S*np.sign(m)-wide*.95, (t-.66)*L))
            f = np.abs(y)-.016*np.maximum(1-np.clip(t, 0, 1)**3, .45); g = np.maximum((-t)*L, (t-1.0)*L); return np.maximum(np.maximum(e, f), g)*.8, np.zeros(len(p))
        lo, hi = np.minimum(f0, f0+D*L)-wide-.05, np.maximum(f0, f0+D*L)+wide+.05; b.mass(shape, lo, hi, 'fur', .014, False, False); b.mass(lambda p, sh=shape: (lambda e: (e[0]+.013, e[1]))(sh(p, .82, -.012)), lo, hi, 'inner', .006, False, False)
def bowl(b, name, at, up, prof, skin='stone', n=44, ribs=0, deep=.05, top=(0, 1)):
    """A stone mortar turned round its axis; ribs: thick ones on the outside between top = (from, to) along the profile."""
    b.lathe(name, prof, skin, at, up, n=n, more=2, wave=(lambda w, t: 1+deep*(np.abs(np.cos(w*np.pi*ribs))**.8-.35)*float(smooth(np.array(t), top[0]-.05, top[0]+.03))*float(1-smooth(np.array(t), top[1]-.03, top[1]+.03))) if ribs else None)
def lump(b, name, at, r, skin, up=(0, 1, 0), n=8, fine=True):
    b.lathe(name, [(0, -r[1]), (r[0]*.8, -r[1]*.6), (r[0], 0), (r[0]*.62, r[1]*.7), (0, r[1])], skin, at, up, n=n, more=1, soft=False, fine=fine)
def colours(b, fur, deep, light, belly, stone, rim):
    b.skin('fur', fur, deep=deep, light=light, brush=.14, grain=24, shade=.66, edge=.6); b.skin('belly', belly, deep='#B07C52', light='#FFF6DC', brush=.08, shade=.55); b.skin('inner', '#EBB493', deep='#A8644E', light='#FFDCC0', brush=.05, shade=.5); b.skin('dark', '#4A2A22', deep='#24121A', light='#A87A68', brush=.05, edge=.9); b.skin('paw', '#7E4C2E', deep='#3E2222', light='#C08A5C', brush=.08, shade=.6)
    b.skin('stone', stone, deep='#474F5E', light=rim, brush=.12, grain=30, shade=.72, edge=.95); b.skin('rim', rim, deep='#6E7884', light='#EEF3EE', brush=.08, grain=30, shade=.6, edge=.9); b.skin('hole', '#5E6974', deep='#343B4A', light='#98A4A8', brush=.10, shade=.7)
    b.skin('paste', '#C9CF8A', deep='#7E8C48', light='#F2F5C0', brush=.16, grain=60, shade=.5, edge=.8); b.skin('clove', '#FBF3E4', deep='#C9A8A0', light='#FFFFFF', brush=.04, shade=.4); b.skin('chilli', '#C8402E', deep='#7E1A22', light='#FF9A78', brush=.04, shade=.4)
def grit(b, on):
    """Granite: small dark and pale grains, and a few chips on the edge."""
    b.patch(lambda p, n, q: smooth(noise(p, 95), .66, .76), '#4E5866', on=on, much=.38); b.patch(lambda p, n, q: smooth(noise(p+3, 80), .70, .80), '#E6ECE8', on=on, much=.42); b.patch(lambda p, n, q: smooth(noise(p+7, 12), .55, .8), '#5E6C70', on=on, much=.30)
def young(b):
    colours(b, '#C98F56', '#6E3F2A', '#F5CB92', '#F0D9AE', '#7F8B92', '#B9C2C4')
    b.ball((0, .235, -.045), (.190, .185, .180), 'fur', .05); b.ball((0, .455, .010), (.135, .150, .125), 'fur', .11); b.ball((0, .400, .060), (.100, .130, .095), 'belly', .04); b.ball((0, .235, .075), (.150, .140, .100), 'belly', .05); b.limb([(0, .52, .015), (0, .60, .045)], [.095, .088], 'fur', .05)
    b.ball((0, .690, .075), (.150, .134, .150), 'fur', .04); b.ball((.074, .640, .125), (.080, .070, .085), 'fur', .035, both=True); block(b, (0, .640, .222), (.066, .054, .076), .042, 'belly', .035); b.ball((0, .598, .190), (.054, .034, .062), 'belly', .025); b.ball((0, .676, .290), (.036, .025, .022), 'dark', .010); b.limb([(0, .735, .19), (0, .700, .26)], [.040, .032], 'fur', .025)
    b.eye((.086, .712, .158), .061, (.54, .06, .84), iris='#9A5A2C', ring='#42200F', pupil='#1C0F0C', size=.92, dot=.64, lash='#3A2016', open=(52, 51)); b.limb([(.038, .778, .186), (.088, .788, .170), (.136, .756, .112)], [.009, .017, .009], 'fur', .016, both=True)
    ear(b, (.066, .785, .040), (.140, 1.000, .000), .060, (.25, 0, 1)); b.limb([(0, .81, .10), (.004, .838, .085), (.012, .860, .055)], [.026, .018, .005], 'fur', .02); b.limb([(.02, .81, .09), (.034, .832, .07), (.052, .846, .045)], [.020, .014, .005], 'fur', .02)
    b.line([(-.054, .628, .27), (-.032, .607, .28), (-.012, .608, .29), (0, .622, .29), (.012, .608, .29), (.032, .607, .28), (.054, .628, .27)], .0066, '#7A4630'); b.line([(0, .660, .31), (0, .624, .31)], .0052, '#7A4630', fade=False); b.spots('belly', 10, .0045, '#A06C46', 4, lambda p, n: (p[:, 2] > .24) & (np.abs(p[:, 0]) > .030) & (p[:, 1] > .62), much=.7)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.112, .652, .168])/[.036, .026, .042], axis=1), .3, 1.15), '#E08A62', on='flesh', much=.55)
    # the hind legs: thick thighs, long flat feet
    b.ball((.155, .195, -.030), (.092, .135, .140), 'fur', .035, both=True); b.limb([(.172, .13, .045), (.176, .075, -.055)], [.066, .048], 'fur', .03, both=True); b.limb([(.176, .038, -.085), (.180, .036, .05), (.186, .032, .175)], [.040, .046, .044], 'fur>paw', .02, both=True, flat=.80); b.toes((.186, .034, .150), (.190, .024, .255), .024, 'paw', 3, 20, melt=.006)
    # the bowl in his pouch, tipped a little so that you can look into it
    A, UP = np.array([0, .118, .205]), unit(np.array([0, 1, .24])); P = [(0, .0), (.092, .0), (.104, .012), (.112, .035), (.142, .085), (.163, .140), (.170, .176), (.182, .190), (.184, .210), (.176, .222), (.158, .223), (.146, .212), (.134, .170), (.108, .115), (.060, .080), (0, .072)]
    bowl(b, 'bowl', A, UP, P); grit(b, ['bowl', 'pestle']); b.patch(lambda p, n, q: smooth((p-A) @ UP, .180, .188), '#B9C2C4', on='bowl', much=.85); b.patch(lambda p, n, q: smooth(q[:, 1], .70, .78), '#626E78', on='bowl', much=.7); b.patch(lambda p, n, q: (1-smooth(np.abs((p-A) @ UP-.150), .004, .009))*(q[:, 1] < .5), '#4E5866', on='bowl', much=.8); b.patch(lambda p, n, q: (1-smooth(np.abs((p-A) @ UP-.166), .003, .006))*(q[:, 1] < .5), '#C6CECE', on='bowl', much=.6)
    pool(b, A, UP, .140, .163, .042, 5)
    for s in (1,): b.limb([(.185, .285, .115), (.186, .205, .210), (.118, .165, .335), (0, .152, .378), (-.118, .165, .335), (-.186, .205, .210), (-.185, .285, .115)], [.022, .028, .031, .032, .031, .028, .022], 'belly', .02)
    # arms: his hands lie on the rim
    b.limb([(.104, .510, .020), (.198, .425, .070), (.176, .385, .175)], [.056, .040, .032], 'fur', .03, both=True); b.ball((.166, .372, .206), (.036, .026, .036), 'paw', .012, both=True); b.toes((.166, .368, .210), (.142, .345, .262), .0135, 'paw', 3, 26, melt=.004, flat=1)
    # the tail goes over into the pestle he sits on
    b.limb([(0, .175, -.17), (0, .125, -.265), (0, .105, -.325)], [.098, .066, .050], 'fur', .05); pestle(b, (0, .112, -.300), (0, .070, -.560), .046, .076, 2)
    b.patch(lambda p, n, q: smooth(p[:, 1], .2, .6)*smooth(-n[:, 2], .3, .9)*(p[:, 1] < .66)*(1-smooth(np.abs(p[:, 0]), .03, .085)), '#9A6238', on='flesh', much=.45); b.spots('fur', 46, .009, '#E8B47C', 3, lambda p, m: (p[:, 1] > .15), much=.35)
def pool(b, A, UP, h, R, high, seed, n=22):
    """Garlic paste in the bowl, with a few cloves that still have to go."""
    b.lathe('paste', [(R*.86, h-.03), (R*.90, h-.008), (R*.70, h+high*.28), (R*.42, h+high*.72), (R*.18, h+high*.98), (0, h+high)], 'paste', A, UP, n=n, more=1, wave=lambda w, t: 1+.035*np.sin(w*TAU*3+seed)+.025*np.sin(w*TAU*7))
    u = unit(np.cross(UP, [0, 0, 1.])); v = np.cross(u, UP); rnd = np.random.default_rng(seed)
    for a, r, k in ((1.2, .52, 1), (2.6, .42, .9), (4.6, .50, 1.05), (3.6, .66, .8)): c = A+UP*(h+high*(1-r)*1.05+.006)+(u*np.cos(a)+v*np.sin(a))*R*r; lump(b, 'clove', c, (.017*k*R/.163, .030*k*R/.163), 'clove', unit(u*np.sin(a*2.3)+v*np.cos(a*2.3)+UP*.45), 7)
    b.spots('paste', 26, .0060, '#C8402E', seed, much=.95, soft=.2); b.spots('paste', 30, .0065, '#5E9A3E', seed+3, much=.8, soft=.2)
def pestle(b, a, z, thin, thick, rings, name='pestle'):
    a, z = np.array(a, float), np.array(z, float); d = z-a; L = np.linalg.norm(d); d = d/L; P = [(thin*.7, -.02), (thin*1.16, -.012), (thin*1.24, .006), (thin*1.12, .022)]; e = L*.62
    for i in range(rings): y = .05+i*.040*thin/.046; P += [(thin*1.0, y-.012), (thin*1.20, y), (thin*1.0, y+.012)]
    P += [(thin*1.02, max(y+.03, e*.8)), (thick*.86, L*.76), (thick, L*.90), (thick*.97, L*1.0), (thick*.72, L+thick*.62), (thick*.30, L+thick*.84), (0, L+thick*.88)]; b.lathe(name, P, 'stone', a, d, n=22, more=1)
    b.patch(lambda p, n, q: smooth((p-a) @ d, L+thick*.05, L+thick*.55), '#B9C2C4', on=name, much=.75); ys = [.05+i*.040*thin/.046 for i in range(rings)]; b.patch(lambda p, n, q: sum(np.exp(-(((p-a) @ d-y)/.007)**2) for y in ys), '#C6CECE', on=name, much=.75); b.patch(lambda p, n, q: sum(np.exp(-((np.abs((p-a) @ d-y)-.014)/.004)**2) for y in ys), '#4E5866', on=name, much=.6)
# ---------------------------------------------------------------- grown
def grown(b):
    colours(b, '#AE7040', '#532B24', '#E6AE76', '#EBCF9E', '#6E7B84', '#AEB9BC')
    b.ball((0, .350, -.085), (.140, .150, .160), 'fur', .05); b.ball((0, .480, -.040), (.108, .130, .110), 'fur', .08); b.ball((0, .635, .040), (.158, .130, .122), 'fur', .08); b.ball((0, .610, .092), (.108, .110, .085), 'belly', .04); b.ball((0, .470, .035), (.082, .150, .070), 'belly', .05); b.ball((0, .365, .040), (.115, .110, .085), 'belly', .05)
    b.limb([(0, .690, .050), (0, .775, .105)], [.094, .072], 'fur', .05); b.ball((0, .705, .115), (.060, .070, .045), 'belly', .03); b.ball((0, .840, .150), (.102, .092, .108), 'fur', .04); b.ball((.050, .802, .185), (.056, .048, .064), 'fur', .03, both=True); block(b, (0, .802, .272), (.049, .041, .066), .034, 'belly', .03); b.ball((0, .771, .245), (.040, .024, .050), 'belly', .02); b.ball((0, .831, .330), (.029, .020, .018), 'dark', .008); b.limb([(0, .872, .232), (0, .848, .298)], [.032, .025], 'fur', .02)
    b.eye((.061, .854, .206), .042, (.54, .06, .84), iris='#93521F', ring='#3A1B0C', pupil='#180C0A', size=.94, dot=.64, lash='#331A12', open=(52, 46)); b.limb([(.026, .899, .230), (.062, .904, .214), (.100, .876, .172)], [.008, .014, .007], 'fur', .012, both=True)
    ear(b, (.046, .900, .115), (.118, 1.105, .050), .047, (.25, 0, 1), notch=True)
    b.line([(-.040, .794, .315), (-.024, .779, .325), (-.009, .780, .33), (0, .791, .33), (.009, .780, .33), (.024, .779, .325), (.040, .794, .315)], .0052, '#5E3222'); b.line([(0, .818, .345), (0, .792, .34)], .0042, '#5E3222', fade=False); b.spots('belly', 10, .0036, '#8E5C3A', 4, lambda p, n: (p[:, 2] > .28) & (np.abs(p[:, 0]) > .022) & (p[:, 1] > .785), much=.7)
    # legs: he stands on his toes
    b.ball((.118, .330, -.075), (.082, .145, .140), 'fur', .04, both=True); b.limb([(.132, .255, .025), (.136, .165, -.045), (.138, .095, -.115)], [.072, .050, .036], 'fur', .03, both=True); b.limb([(.138, .072, -.130), (.140, .044, -.03), (.144, .034, .105)], [.033, .038, .040], 'fur>paw', .02, both=True, flat=.82); b.toes((.144, .034, .085), (.150, .022, .195), .022, 'paw', 3, 20, melt=.005)
    # the bowl: low and wide, eight thick ribs, a square lug on each side
    A, UP = np.array([0, .330, .175]), unit(np.array([0, 1, .20])); P = [(0, .0), (.108, .0), (.122, .010), (.142, .032), (.170, .070), (.184, .110), (.190, .124), (.198, .134), (.200, .152), (.192, .163), (.174, .164), (.162, .153), (.150, .120), (.120, .080), (.066, .055), (0, .050)]
    bowl(b, 'bowl', A, UP, P, n=48, ribs=8, deep=.10, top=(.10, .44)); grit(b, ['bowl', 'pestle', 'cuff']); b.patch(lambda p, n, q: smooth((p-A) @ UP, .126, .134), '#AEB9BC', on='bowl', much=.85); b.patch(lambda p, n, q: smooth(q[:, 1], .70, .78), '#525E68', on='bowl', much=.7)
    b.patch(lambda p, n, q: smooth(np.abs(np.cos(q[:, 0]*np.pi*8)), .30, .12)*(q[:, 1] > .12)*(q[:, 1] < .40), '#3F4956', on='bowl', much=.75); b.patch(lambda p, n, q: smooth(np.abs(np.cos(q[:, 0]*np.pi*8)), .86, .98)*(q[:, 1] > .14)*(q[:, 1] < .40), '#A3AFB4', on='bowl', much=.55); pool(b, A, UP, .112, .172, .040, 8, 24)
    for s in (1, -1): c = A+UP*.140+np.array([s*.222, 0, 0]); hard_box(b, 'bowl', c, (.036, .017, .042), 'stone', UP)
    b.limb([(.150, .400, .035), (.165, .345, .110), (.110, .300, .255), (0, .290, .300), (-.110, .300, .255), (-.165, .345, .110), (-.150, .400, .035)], [.020, .026, .029, .030, .029, .026, .020], 'belly', .02)
    # strong arms, open round hands on the lugs, a stone ring round each wrist
    b.ball((.142, .672, .035), (.070, .068, .070), 'fur', .04, both=True); b.limb([(.158, .660, .030), (.248, .565, .040), (.246, .520, .150)], [.062, .049, .037], 'fur', .03, both=True); b.ball((.236, .498, .195), (.040, .030, .042), 'paw', .012, both=True); b.toes((.236, .492, .200), (.216, .470, .262), .0150, 'paw', 3, 26, melt=.004, flat=1)
    for s in (1, -1): d = unit(np.array([-.004*s, -.055, .110])); b.lathe('cuff', [(.036, -.020), (.049, -.017), (.054, 0), (.049, .017), (.036, .020)], 'stone', (s*.246, .530, .125), d, n=16, more=1)
    # the tail: high behind him in a bow, the heavy pestle hangs over his back
    T = [(0, .310, -.185), (0, .285, -.300), (0, .345, -.430), (0, .490, -.520), (0, .660, -.545), (0, .790, -.500)]; b.limb(T, [.092, .070, .055, .047, .042, .038], 'fur', .05); pestle(b, (0, .772, -.512), (0, .905, -.335), .040, .078, 3)
    b.patch(lambda p, n, q: smooth(p[:, 1], .3, .6)*smooth(-n[:, 2], .3, .9)*(p[:, 1] < .82)*(p[:, 2] > -.22)*(1-smooth(np.abs(p[:, 0]), .03, .085)), '#7E4C2C', on='flesh', much=.5); b.spots('fur', 60, .0085, '#CE9058', 3, lambda p, m: (p[:, 1] > .15), much=.38)
    b.patch(lambda p, n, q: (p[:, 2] < -.30)*(1-smooth(np.abs((np.arctan2(p[:, 1]-.52, -(p[:, 2]+.30))/.30) % 1-.5), .10, .22))*smooth(n @ np.array([0, .2, -1.]), -.2, .3), '#7E4C2C', on='flesh', much=.45)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.080, .812, .212])/[.026, .019, .032], axis=1), .3, 1.15), '#C8683F', on='flesh', much=.45)
def hard_box(b, name, at, half, skin, up=(0, 1, 0), bev=.009):
    up = unit(np.array(up, float)); u = unit(np.cross(up, [0, 0, 1.])); v = np.cross(u, up); hx, hy, hz = half; V = []
    for y, i in ((-hy, bev), (-hy+bev, 0), (hy-bev, 0), (hy, bev)):
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for a in ((0, 1), (1, 0)) if sx*sz > 0 else ((1, 0), (0, 1)): V.append(np.array(at)+u*sx*(hx-i-a[0]*bev)+v*sz*(hz-i-a[1]*bev)+up*y)
    F = [f for j in range(3) for i in range(8) for a, c in [(j*8+i, j*8+(i+1) % 8)] for f in ([a, a+8, c], [c, a+8, c+8])]+[[0, i, i+1] for i in range(1, 7)]+[[24, 24+i+1, 24+i] for i in range(1, 7)]
    V, F = np.array(V), np.array(F); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); f = ((V[F].mean(1)-np.array(at))*C).sum(1) < 0; F[f] = F[f][:, ::-1]; b.piece(name, V, F, np.zeros((32, 2)), skin, turn=False)
if __name__ == '__main__':
    raw('vijzo_a', young, flesh=13000); raw('vijzo_b', grown, flesh=13500, cell=.0065); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w, **k: part('vijzo_'+f, *w, **k)
    make('vijzo', a=dict(tall=.62, mid=-.02, near=6400, shine=S('a', 'bowl', 'pestle', k=.18), stiff={'hips': S('a', 'bowl', 'paste', 'clove'), 'tail2': S('a', 'pestle')}, **K, bones="""
        hips  -      0 .27 -.05
        chest hips   0 .42 0
        neck  chest  0 .55 .02
        head  neck   0 .62 .05     > 0 .66 .27
        ear_l head   .070 .785 .040 > .140 1.0 0
        tail1 hips   0 .185 -.17
        tail2 tail1  0 .115 -.295  > 0 .07 -.60
        pl1 chest .108 .505 .02
        pl2 pl1   .198 .425 .070
        pl3 pl2   .174 .382 .185   > .145 .35 .26
        hl1 hips  .150 .235 -.040
        hl2 hl1   .172 .150 .060
        hl3 hl2   .176 .062 -.065  > .188 .028 .23"""),
      b=dict(tall=1.62, mid=-.03, near=6900, far=1200, shine=S('b', 'bowl', 'pestle', 'cuff', k=.18), stiff={'hips': S('b', 'bowl', 'paste', 'clove'), 'tail4': S('b', 'pestle'), 'pl3': lambda p, c: S('b', 'cuff')(p, c)*(p[:, 0] > 0), 'pr3': lambda p, c: S('b', 'cuff')(p, c)*(p[:, 0] < 0)}, **K, bones="""
        hips  -      0 .37 -.09
        spine hips   0 .47 -.045
        chest spine  0 .58 .01
        neck  chest  0 .71 .065
        head  neck   0 .795 .125   > 0 .82 .32
        ear_l head   .050 .905 .110 > .118 1.10 .05
        tail1 hips   0 .315 -.200
        tail2 tail1  0 .300 -.350
        tail3 tail2  0 .470 -.510
        tail4 tail3  0 .745 -.525  > 0 .95 -.28
        pl1 chest .150 .665 .032
        pl2 pl1   .246 .567 .042
        pl3 pl2   .246 .525 .135   > .22 .475 .26
        hl1 hips  .115 .350 -.080
        hl2 hl1   .134 .245 .025
        hl3 hl2   .139 .085 -.120  > .148 .028 .17"""))
