"""The Mooguard, 牛头卫: an upright cow that guards something it no longer remembers. Our own creature, after the ox-headed guard of the old Chinese stories.
It works in a kitchen by the look of it: a blue butcher's apron over a leather skirt, a rope for a belt, the iron lid of a wok on its left shoulder, and on a
bamboo pole the largest kitchen cleaver there is, with the red tassel of a real spear. A dented bell at its throat, a brass ring in its nose, one horn broken
and mended with a red cord. Funny from afar, not from near: heavy neck, big fists with nails like hooves, tired angry eyes, lower teeth that stick out.
The cleaver is a piece of its own on a bone of its own (x_club, as with the Ash Halberdier and the Bell Warden), so it can swing, drop or be left out.
Everything is made here; nothing from the library or from outside. The jaw, the ears, the tail, the bell and the apron have bones too.
    /home/user/tools/paintenv/bin/python art/sky/forge/forge.py art/sky/forge/mooguard.py --light --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 9, .0038, 1024
X, Y, Z = np.eye(3)
# its left side; the right arm (POSE, written as if it were a left one) is bent, the fist in front, round the pole
SK = dict(hips=(0, .455, -.030), waist=(0, .540, -.012), chest=(0, .655, -.012), neck=(0, .790, .020), head=(0, .815, .115), shoulder=(.196, .722, -.004), elbow=(.292, .568, -.036), wrist=(.318, .420, .052), hand=(.312, .350, .086),
          hip=(.080, .442, -.025), knee=(.132, .312, .062), hock=(.142, .176, -.080), fetlock=(.144, .064, -.024), hoof=(.150, .012, .052))
POSE = dict(elbow=(.300, .572, -.030), wrist=(.306, .512, .118), hand=(.300, .506, .186))
L_, R_ = {k: arr(v) for k, v in SK.items()}, {k: arr(v)*[-1, 1, 1] for k, v in {**SK, **POSE}.items()}; t = lambda v: ' '.join(f'{x:.4f}' for x in v)
# ---- the head has directions of its own: u along the face from the poll to the nose, v out of the face
HO, HL, HN, HS = arr([0, .940, .150]), unit(arr([0, -.66, .75])), unit(arr([0, .75, .66])), 1.18
h = lambda x, u, v: HO+HS*(arr([x, 0, 0])+u*HL+v*HN); HT = np.array([X, HL, HN]); hb = lambda x, u, v, r: ball(h(x, u, v), arr(r)*HS, HT); hl = lambda P, r, **k: limb([h(*p) for p in P], arr(r)*HS, **k)
face = lambda P: (arr(P)-HO) @ HT.T/HS                                                       # a place -> (x, u, v)
EYE, ER = arr([.0590, .110, -.0165]), .0215
# ---- the pole and its cleaver: GRIP = where it goes through the fist, UP along the pole, OUT = the way the edge looks
UP = unit(arr([-.15, 1, -.035])); GRIP = arr([-.262, .508, .196]); OUT = arr([-.86, 0, .50]); OUT = unit(OUT-UP*(OUT @ UP)); FLAT = np.cross(OUT, UP); BASE = .485; HEAD = GRIP+UP*BASE
def pack_hold(u):
    """The flat blade and the apron would be the first things the reducer throws away, and they are what you see from far."""
    import kit, json; z = np.load(f'{kit.OUT}/bare.npz'); k = [i for i, p in enumerate(json.load(open(f'{kit.OUT}/pieces.json'))) if p['name'] in ('blade', 'apron')]; on = np.zeros(len(z['V']), bool); on[z['F'][np.isin(z['of'], k)]] = True; d, i = Tree(z['U']).query(u); return on[i] & (d < 1e-3)
EAR = [h(.050, .036, -.056), h(.050, .036, -.056)+[.074, -.010, -.006], h(.050, .036, -.056)+[.146, -.050, .010]]
TAIL = arr([[0, .500, -.110], [.006, .485, -.180], [.030, .350, -.225], [.062, .230, -.232], [.100, .150, -.262]])
PACK = dict(tall=3.35, near=8900, middle=4100, far=2300, size=1024, quality=78, small=dict(near=2900, middle=1800, far=1200), hold=pack_hold, bones=f"""
    hips - {t(L_['hips'])}\nspine hips {t(L_['waist'])}\nchest spine {t(L_['chest'])}\nneck chest {t(L_['neck'])}\nhead neck {t(h(0, .02, -.075))} > {t(h(0, .20, -.05))}
    jaw head {t(h(0, .070, -.090))} > {t(h(0, .22, -.10))}\near_l head {t(EAR[0])} > {t(EAR[2])}
    pl1 chest {t(L_['shoulder'])}\npl2 pl1 {t(L_['elbow'])}\npl3 pl2 {t(L_['wrist'])} > {t(L_['hand'])}
    pr1 chest {t(R_['shoulder'])}\npr2 pr1 {t(R_['elbow'])}\npr3 pr2 {t(R_['wrist'])} > {t(R_['hand'])}
    x_club pr3 {t(GRIP)} > {t(GRIP+UP*.45)}
    hl1 hips {t(L_['hip'])}\nhl2 hl1 {t(L_['knee'])}\nhl3 hl2 {t(L_['hock'])} > {t(L_['hoof'])}
    tail1 hips {t(TAIL[0])}\ntail2 tail1 {t(TAIL[2])} > {t(TAIL[4])}
    x_bell chest 0 .685 .215 > 0 .54 .245
    x_apron hips 0 .460 .125\nx_apron2 x_apron 0 .345 .160 > 0 .22 .17""")

# ------------------------------------------------------------------ the body: a cow that stood up
def limbs(K, hip=True):
    """One arm and one leg, muscle by muscle."""
    S, E, W = K['shoulder'], K['elbow'], K['wrist']; u, f = unit(E-S), unit(W-E); fr = unit(Z-u*(u @ Z)); o = []
    o += [ball(S+[.010, .006, 0], (.066, .074, .078)), muscle(S+fr*.022, E+fr*.012, .050, .56, bow=fr*.012), muscle(S-fr*.030, E-fr*.006, .054, .42, bow=-fr*.012), limb([S, E, W], [.046, .040, .031])]
    ff = unit(Z-f*(f @ Z)) if abs(f @ Z) < .8 else unit(Y-f*(f @ Y)); fo = np.cross(f, ff); fo = fo*(1 if fo[0] > 0 else -1); o += [muscle(E-u*.030+fo*.014, W, .048, .36, bow=fo*.012), muscle(E-fo*.014, W-fo*.002, .044, .32, bow=-fo*.008), ball(E-fr*.018, .026)]
    c = K['chest']; o += [muscle(c+[.010, .028, .098], S+[-.006, -.026, .034], .074, .46, .60, Z, (0, -.008, .012)), muscle(c+[.020, .078, .070], S+[-.006, .010, .024], .050, .5, .7, Z), muscle([.070, .500, -.060], S+[-.020, -.050, -.040], .070, .66, .62, unit(arr([.6, 0, -.8])), (.022, 0, -.014)), muscle([.012, .850, -.010], S+[-.006, .040, -.012], .060, .45, .9, Y, (0, .012, -.006)), muscle([.040, .790, -.090], S+[-.030, -.03, -.050], .058, .5, .7, Z)]
    if hip:
        H, N, A, F = K['hip'], K['knee'], K['hock'], K['fetlock']; o += [limb([H+[0, .02, 0], N, A, F], [.060, .044, .0215, .0205]), muscle(H+[.018, .045, -.008], N+[.010, .006, .004], .064, .44, bow=(.008, 0, .012)), muscle(H+[-.020, .015, .010], N+[-.014, .004, .004], .058, .48, bow=(-.004, 0, .010)), muscle(H+[.004, .030, -.045], N+[.002, -.010, -.028], .066, .42, bow=(0, 0, -.026)), ball(N+[0, .002, .012], (.038, .042, .035))]
        o += [muscle(N+[.012, -.004, -.020], A+[.004, .020, .006], .050, .34, bow=(.010, 0, -.016)), muscle(N+[-.016, -.006, -.016], A+[-.004, .026, .004], .046, .38, bow=(-.008, 0, -.012)), limb([A+[0, .090, .002], A+[0, .012, -.022], A+[0, -.020, -.012]], [.012, .019, .013]), ball(A+[0, .002, .004], (.029, .034, .033)), ball(F, (.030, .028, .030))]
    return o
def flesh():
    mid = [ball((0, .640, -.008), (.158, .140, .132)), ball((0, .535, .018), (.126, .108, .116)), ball((0, .452, -.024), (.116, .070, .098)), limb([[0, .56, -.105], [0, .690, -.094], [0, .800, -.074], [0, .846, -.010], [0, .868, .085]], [.040, .068, .088, .084, .070], n=17), limb([[0, .735, -.010], [0, .785, .075], [0, .845, .145]], [.116, .098, .080], n=9),
           limb([[0, .775, .185], [0, .700, .160], [0, .625, .130]], [.040, .046, .020], .62, X, 9)]                 # the loose skin under the throat
    L, R = limbs(L_), limbs({**L_, **{k: arr(v) for k, v in POSE.items()}}); return melt(.020, *mid, *L, *[mirror(q) for q in R])
def hide(P, N):
    """Ribs under the skin, creases at the throat and the groin, short hair."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; ribs = step(.045, .085, x)*step(.19, .155, x)*step(.535, .565, y)*step(.700, .665, y); creases = step(.05, .10, z)*step(.12, .07, x)*step(.60, .64, y)*step(.80, .76, y); belly = step(.06, .10, z)*step(.46, .48, y)*step(.60, .57, y)*step(.10, .04, x)
    d = -.0036*ribs*(.5+.5*np.cos((y+.42*x+.10*z)*2*np.pi/.030))**2-.0040*creases*np.clip(np.sin((y-.9*x*x*8+.004*noise(P, 20, 3))*2*np.pi/.023), 0, 1)-.0030*belly*step(.8, 1, np.cos((y+1.2*x*x)*2*np.pi/.040)); spine = -.0045*np.exp(-(P[:, 0]/.010)**2)*step(-.06, -.10, z)*step(.50, .54, y)*step(.80, .76, y)
    return d+spine+.0010*fbm(P*[1, .35, 1], 70, 3)+.0010*fbm(P, 22, 5)
# ------------------------------------------------------------------ the head
def lids(k):
    """Heavy lids: the upper one hangs over half of the eye and slants down to the nose; a bag under it."""
    e = h(*EYE); r = ER*HS; m = unit(HL*1.0+X*.62-HN*.10); up = keep(ball(e, r*1.20), Solid(lambda P: (P-e) @ m+.0058, e-.1, e+.1), .002); m2 = unit(HL-X*.10+HN*.15); low = keep(ball(e, r*1.17), Solid(lambda P: .0150-(P-e) @ m2, e-.1, e+.1), .002); return both(melt(.002, up, low), 0)
def skull_():
    o = [hb(0, .050, -.050, (.064, .060, .050)), hb(0, .066, -.030, (.056, .080, .030)), hl([(0, .03, -.060), (0, -.05, -.100)], [.066, .078], n=5), both(hb(.053, .110, -.038, (.030, .034, .030)), .01), hl([(0, .070, -.045), (0, .150, -.040), (0, .215, -.042)], [.052, .042, .042], n=9), both(hl([(.060, .110, -.058), (.044, .180, -.052)], [.019, .015], n=4), .01), both(hb(.043, .088, -.086, (.030, .054, .044)), .01)]
    o += [hb(0, .232, -.048, (.066, .042, .038)), both(hb(.034, .240, -.058, (.036, .034, .030)), .008), both(hl([(.018, .266, -.022), (.042, .256, -.018), (.056, .234, -.036)], [.012, .0165, .013], n=9), .01), hb(0, .256, -.036, (.032, .022, .026)), both(hb(.050, .014, -.030, (.030, .030, .028)), .01)]
    b = melt(.018, *o); b = cut(b, both(hb(EYE[0]+.004, EYE[1], EYE[2], (ER*1.02,)*3), 0), .008); nose = both(hl([(.022, .284, -.040), (.037, .280, -.028), (.052, .262, -.030)], [.006, .0110, .0070], n=9), 0)
    brow = both(hl([(.013, .134, -.012), (.032, .108, .001), (.056, .092, -.002), (.076, .098, -.024)], [.0090, .0140, .0150, .0100], n=13), .008)
    return cut(melt(.006, melt(.012, b, brow), lids(1)), nose, .006)
def on_head(P, N):
    x, u, v = face(P).T; a = np.abs(x); mouth = np.exp(-((v+.082-.006*np.cos(a*60))/.0030)**2)*step(.17, .20, u); wr = step(.10, .12, u)*step(.21, .19, u)*step(.0, .3, N @ HN); crease = np.clip(np.sin((u+a*.7)*2*np.pi/.017), 0, 1)**2*step(.10, .13, u)*step(.19, .16, u)*step(.052, .030, a)*step(-.05, -.02, v)
    frown = np.exp(-((a-.007)/.0035)**2)*step(.080, .100, u)*step(.145, .125, u)*step(-.03, -.01, v); wet = step(.225, .25, u)*step(-.065, -.05, v)
    return -.0050*mouth-.0022*crease-.0050*frown+.0008*fbm(P*[1, .5, 1], 80, 3)*(1-wet)+.0012*wet*(dents(P, 95, 6)-.4)
def jaw(): return melt(.014, both(hl([(.045, .080, -.108), (.042, .145, -.114), (.022, .222, -.106)], [.026, .026, .023], n=9), .01), hb(0, .252, -.096, (.042, .036, .021)), hb(0, .15, -.108, (.038, .075, .026)))
# ------------------------------------------------------------------ hands: three thick fingers and a thumb, each with a nail like a small hoof
def fist(W, H, palm, bend, r=.034, spread=.5, long=1.):
    d = unit(H-W); p = unit(arr(palm)-d*(arr(palm) @ d)); s = np.cross(d, p); L = np.linalg.norm(H-W)*long; o, c = [limb([W-d*.01, W+(H-W)*.5, H+d*r*.2], [r*.95, r*1.20, r*1.22], .72, p, 7)], []
    for x, l in ((-1, .94), (0, 1.04), (1, .90)):
        g = unit(d+s*x*.22*spread); q = [H+s*x*r*.98+d*r*.05-p*r*.15]; a = 0
        for k, m in enumerate((.46, .36, .26)): a += bend*(.65+.45*k); q.append(q[-1]+(g*np.cos(a)+p*np.sin(a))*L*l*m)
        f = r*.56; o.append(limb(q, [f*1.12, f*1.08, f, f*.92], n=10)); e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.55, q[-1]+e*f*.35, q[-1]+e*f*.85], [f*1.04, f*1.12, f*.72], n=7))
    g = unit(d*.60-s*.80+p*.55); b = W+(H-W)*.40-s*r*.75; q = [b, b-s*r*.55+g*L*.36, b-s*r*.55+g*L*.36+unit(g+d*.7+p*.5)*L*.34]; f = r*.62; o.append(limb(q, [f*1.3, f*1.10, f*.92], n=9)); e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.5, q[-1]+e*f*.35, q[-1]+e*f*.8], [f*1.02, f*1.08, f*.7], n=7)); return melt(r*.30, *o), melt(.0005, *c)
def hoof(K):
    """Cloven: two toes, each a wedge that is flat below and steep in front; two small ones behind."""
    F, T = K['fetlock'], K['hoof']; g = unit((T-F)*[1, 0, 1]); s = np.cross(Y, g); c = arr([F[0], 0, F[2]]); at = lambda a, y, b: c+g*a+s*b+Y*y; o = []
    for x in (-1, 1): o.append(melt(.010, limb([at(.012, .040, x*.020), at(.034, .026, x*.024), at(.074, .010, x*.021)], [.026, .029, .012], n=9), limb([at(-.008, .014, x*.023), at(.050, .012, x*.026)], [.024, .023], n=4)))
    return keep(melt(.002, *o), Solid(lambda P: -P[:, 1], (-.4, 0, -.4), (.4, .3, .4)), .003), melt(.001, *[limb([at(-.026, .056, x*.018), at(-.044, .044, x*.021), at(-.048, .034, x*.021)], [.012, .012, .005], n=6) for x in (-1, 1)])
def wound(P, a, b, n):
    """Strips wound round the line a-b: goes up by one with every turn."""
    d = b-a; q = P-a; f = (q @ d)/(d @ d); g = np.cross(unit(d), Z if abs(unit(d) @ Z) < .8 else X); return f*n+np.arctan2(q @ np.cross(unit(d), g), q @ g)/(2*np.pi)
# ------------------------------------------------------------------ what it wears
def bell(at, tilt):
    """A big flat cowbell: beaten out of one sheet, wider below, dented."""
    O = [(0, .0), (.020, -.001), (.034, -.010), (.039, -.030), (.046, -.074), (.054, -.094), (.058, -.104), (.053, -.106), (.044, -.092), (0, -.088)]; b = turned(O, round=.002); sq = lambda P: np.c_[P[:, 0], P[:, 1], P[:, 2]/.70]
    return moved(Solid(lambda P: b(sq(P))*.72, b.lo, b.hi), at, spin(Z, tilt), 1.24)
LID_AT, LID_AX, LID_K = arr([.224, .772, .024]), unit(arr([.68, .56, .48])), 1.20
def lid(): return turned([(a*LID_K, b*LID_K) for a, b in [(0, .052), (.030, .050), (.062, .040), (.094, .020), (.112, .004), (.122, .002), (.124, -.006), (.110, -.007), (.090, .008), (.060, .027), (.030, .037), (0, .039)]], LID_AT, LID_AX, round=.0012)
def on_lid(P, N): q = P-LID_AT; r = np.linalg.norm(q-(q @ LID_AX)[:, None]*LID_AX, axis=1)/LID_K; return -.0026*dents(P, 34, 6)+.0030*np.exp(-((r-.106)/.0035)**2)+.0016*np.exp(-((r-.050)/.003)**2)
WAIST = lambda a, k=0.: np.c_[np.sin(a)*(.128+k), np.zeros(len(a)), np.where(np.cos(a) > 0, .142, .122)*np.cos(a)*(1+k*7)-.010]
BLADE = [(-.026, -.004), (-.034, .020), (-.036, .322), (-.030, .334), (.060, .332), (.150, .314), (.196, .288), (.214, .250), (.226, .190), (.2150, .180), (.2275, .166), (.229, .120), (.2190, .109), (.2265, .096), (.218, .050), (.198, .018), (.168, .002), (.060, -.004), (.024, -.018)]
HOLE = (.012, .290, .0170)
def around(body, at, n, a, most, gap):
    """A line round the body in the plane through `at` with direction n: from the middle outward until the skin is passed."""
    n = unit(arr(n)); e1 = unit(np.cross(Y, n)); e2 = np.cross(n, e1); D = np.cos(a)[:, None]*e1+np.sin(a)[:, None]*e2; r = np.linspace(.05, most, 160); P = arr(at)+D[:, None]*r[None, :, None]; d = body(P.reshape(-1, 3)).reshape(len(a), -1); k = np.where((d > 0).any(1), (d > 0).argmax(1), len(r)-1); return arr(at)+D*(r[k]+gap)[:, None]
def strip(s, name, stuff, path, n, wide, thick, **k):
    """A strap that goes round: outer side and two edges only, clean rows."""
    n = unit(arr(n)); c = path.mean(0)
    def make(L, prof, fine):
        q = L-c; o = unit(q-(q @ n)[:, None]*n); T = unit(np.roll(L, -1, 0)-np.roll(L, 1, 0)); o = unit(np.cross(T, n)); o = o*np.sign((o*q).sum(1))[:, None]; V = L[:, None]+prof[None, :, :1]*wide*n+prof[None, :, 1:]*thick*o[:, None]; N, m = V.shape[:2]; V = V.reshape(-1, 3)
        if fine: V = V+np.repeat(o, m, 0)*(.0007*fbm(V, 60, 1)+.0010*(np.tile(np.abs(np.abs(prof[:, 0])-.40) < .05, N)))[:, None]
        i, j = np.meshgrid(np.arange(N), np.arange(m-1), indexing='ij'); A = (i*m+j).ravel(); B = (((i+1) % N)*m+j).ravel(); return s.out(V, np.r_[np.c_[A, B, A+1], np.c_[B, B+1, A+1]])
    P = lambda *q: arr(q); L = np.r_[path, path[:1]]; fine = smooth_line(np.r_[path[-1:], path, path[:2]], (len(path)+2)*10+1)[10:-20]; u = np.linspace(-.5, .5, 21); s.put(name, stuff, make(fine, np.c_[np.r_[-.5, u, .5], np.r_[-.3, .5+.5*np.minimum(1, (.5-np.abs(u))*8)**.5, -.3]], True), make(path, P((-.5, -.3), (-.5, .8), (.5, .8), (.5, -.3)), False), **k)
def cleaver(s, own=False):
    """Drawn by hand: a thick back, a bevel that runs out to the edge. The face is one true plane (own: with corners of its own, so it shades flat)."""
    O = arr(BLADE); T = np.interp(O[:, 0], [-.03, .02, .135, .226], [.0085, .0085, .0075, .0062]); I = O.copy(); I[:, 0] = np.interp(O[:, 0], [-.035, .02, .13, .228], [-.028, .02, .115, .160]); I[:, 1] = np.clip(O[:, 1], .012, .318); t2 = np.full(len(O), .0092); n = len(O)
    at = lambda q, z: HEAD+q[:, :1]*OUT+q[:, 1:2]*UP+arr(z)[:, None]*FLAT; V = np.r_[at(O, T*.55), at(O, -T*.55), at(I, t2), at(I, -t2)]; j = np.arange(n); k = np.roll(j, -1); quad = lambda a, b, c, d: np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    from mathutils.geometry import tessellate_polygon; from mathutils import Vector; cap = arr(tessellate_polygon([[Vector((*q, 0)) for q in I]])).astype(int); m = np.cross(I[cap[:, 1]]-I[cap[:, 0]], I[cap[:, 2]]-I[cap[:, 0]]) > 0; cap[~m] = cap[~m][:, ::-1]; F = np.r_[quad(j, k, k+2*n, j+2*n), quad(k+n, j+n, j+3*n, k+3*n), quad(j+n, k+n, k, j), cap+2*n, cap[:, ::-1]+3*n]; V, F = s.out(V, F)
    if own: F[-2*len(cap):] += 2*n; V = np.r_[V, V[2*n:]]
    return V, F
def weapon(s):
    from smithy import normals; V, F = cleaver(s); W, T = V, F
    for _ in range(4): e = np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]], 1); u, k = np.unique(e, axis=0, return_inverse=True); k = k.ravel().reshape(3, -1)+len(W); W = np.r_[W, W[u].mean(1)]; T = np.r_[np.c_[T[:, 0], k[0], k[2]], np.c_[k[0], T[:, 1], k[1]], np.c_[k[2], k[1], T[:, 2]], k.T]
    q = (W-HEAD) @ OUT; s.put('blade', 'steel', (W+normals(W, T)*(-.0016*dents(W, 30, 4)*step(.12, .05, q)+.0006*fbm(W, 60, 2))[:, None], T), cleaver(s, True), bone='x_club', dense=1.15)
    at = lambda k: GRIP+UP*k; s.solid('socket', 'brass', melt(.003, limb([at(BASE-.050), at(BASE-.035), at(BASE+.004), at(BASE+.016)], [.0190, .0225, .0250, .0170], n=7), ring(at(BASE-.040), .020, .006, UP)), 120, lambda P, N: -.0010*dents(P, 60, 2), bone='x_club', cell=.003)
    knots = arr([-.38, -.20, .02, .22, .37]); b_ = lambda t_, a: sum(.16*np.exp(-((t_-(k+.47)/(BASE+.44))/.008)**2) for k in knots); s.sweep('pole', 'bamboo', [at(k) for k in (-.455, -.20, .02, .24, BASE-.03)], [.0142, .0146, .0142, .0138, .0134], 7, 6, detail=b_, bone='x_club')
    s.solid('butt', 'iron', limb([at(-.474), at(-.462), at(-.430), at(-.418)], [.010, .0185, .0195, .0150], n=7), 56, bone='x_club', cell=.003)
    r = np.random.default_rng(4); a = np.linspace(0, 2*np.pi, 8, endpoint=False); e1, e2 = OUT, FLAT; ways = np.cos(a)[:, None]*e1+np.sin(a)[:, None]*e2; s.mane('tassel', 'tassel', at(BASE-.056)+ways*.012, ways*.75-UP*.8, size=.0165, long=.120, fall=.9, wave=.10, sides=4, rows=4, flat=.6, seed=6, bone='x_club')

def shape(s):
    S = lambda *a, **k: s.solid(*a, **k); body = flesh(); K, KR = L_, {**L_, **{k: arr(v) for k, v in POSE.items()}}
    joint = [(K['knee'], .05), (K['hock'], .035), (K['elbow'], .05), (KR['elbow'], .05), (K['shoulder'], .07)]
    S('body', 'hide', body, 2150, hide, hold=lambda P: np.max([step(r*1.6, r*.7, np.linalg.norm(np.abs(P)*[1, 1, 0]+P*[0, 0, 1]-j, axis=1)) for j, r in joint]+[.3*step(.62, .70, P[:, 1])], 0), cell=.0042)
    # ---- the head
    S('head', 'hide', skull_(), 1020, on_head, bone='head', dense=1.55, cell=.0024, hold=lambda P: np.maximum(.8*step(.02, .09, face(P)[:, 1]), step(.040, .024, np.linalg.norm(np.abs(P)*[1, 0, 0]+P*[0, 1, 1]-h(*EYE), axis=1))))
    S('jaw', 'hide', jaw(), 200, lambda P, N: .0008*fbm(P, 80, 3), bone='jaw', dense=1.3, cell=.003)
    S('eyes', 'gem', both(ball(h(*EYE), ER*HS), 0), 96, bone='head', cell=.0026, crumbs=20, dense=1.8)
    th = [hl([(x, .279, -.092), (x*1.02, .287+k, -.066+k)], [.0092, .0084], flat=.75, up=HL, n=3) for x, k in ((-.0270, .000), (-.0085, .004), (.0265, .002))]; S('teeth', 'tooth', melt(.0005, *th), 60, bone='jaw', cell=.0022, crumbs=10)
    sep = h(0, .272, -.046); S('ring', 'brass', ring(sep+[0, -.027, .016], .0265, .0064, (0, .28, 1)), 104, bone='head', cell=.0026)
    r0 = h(.052, .010, -.032); way = [r0-[.030, .002, 0], r0+[.050, .004, .000], r0+[.120, .020, .010], r0+[.178, .080, .030], r0+[.170, .172, .046]]; ribs = lambda t_, a: .07*np.sin(t_*62)*(1-t_)**1.5+.03*np.sin(a*3); s.sweep('horn', 'horn', way, [.038, .0365, .0315, .0205, .0025], 9, 9, detail=ribs, bone='head')
    m = arr([-1, 1, 1]); q = [arr(p)*m for p in way]; q[3] = q[2]*.35+q[3]*.65; stump = limb(q[:4], [.038, .0365, .0325, .0270], n=17); tip = q[3]; ax = unit(q[3]-q[2]); rag = Solid(lambda P: (P-tip) @ ax+.002+.010*noise(P, 55, 3)-.35*((P-tip) @ X), tip-.25, tip+.25); S('stump', 'horn', keep(stump, rag, .002), 140, lambda P, N: .0012*np.sin(((P-q[0]) @ ax)*420)*step(.95, .7, N @ ax), bone='head', cell=.003)
    c = smooth_line(q[:4], 40); wind = [ring(c[k], .0325-.0006*i, .0056, unit(c[k+1]-c[k-1])+arr([0, .10*(-1)**i, .12*(-1)**i])) for i, k in enumerate((24, 27, 30))]; S('cord', 'cord', melt(.001, *wind, ball(c[27]+[-.004, -.004, .036], .0110)), 140, bone='head', cell=.0028)
    for i, e in enumerate(([-.026, -.092, .006], [.016, -.066, .010])): p = c[27]+arr([-.004, -.006, .040]); s.sweep(f'end{i}', 'cord', [p, p+arr(e)*.4+[0, .004, .010], p+e], [.0050, .0066, .0076], 4, 4, .5, detail=None, bone='head')
    ear = cut(limb(EAR[:1]+[(EAR[0]+EAR[1])/2, EAR[1], (EAR[1]*.45+EAR[2]*.55), EAR[2]], [.014, .024, .035, .031, .004], .46, unit(arr([.05, .35, .93])), 13), ball((EAR[1]+EAR[2])/2+[-.012, .012, .024], (.058, .021, .022), spin(Z, -28).T), .004); S('ear', 'hide', ear, 96, lambda P, N: .0008*fbm(P, 60, 2), bone='ear_l', both=True, cell=.003, dense=1.2)
    r = np.random.default_rng(3); a = np.linspace(-1, 1, 9); roots = arr([h(x*.040, -.004+.016*(i % 2), .006-.010*abs(x)) for i, x in enumerate(a)]); ways = arr([X*x*.60+HL*.9+HN*.42 for x in a]); s.mane('fringe', 'hair', roots, ways, size=.0200, long=.104, fall=.10, wave=.24, sides=4, rows=5, flat=.5, seed=5, bone='head')
    # ---- hands, nails, hooves
    for side, k, put, p, b, sp, lo in (('l', K, lambda q: q, (-.80, .05, .30), .62, .6, 1.15), ('r', KR, mirror, (-1, 0, .06), .78, .25, 1.12)): f, n = fist(k['wrist'], k['hand'], p, b, spread=sp, long=lo); S('hand_'+side, 'hide', put(f), 280, lambda P, N: -.0010*dents(P, 60, 4)+.0008*fbm(P, 60, 2), bone=f'p{side}3', dense=1.05, cell=.0032); S('nails_'+side, 'hoof', put(n), 84, bone=f'p{side}3', cell=.003, crumbs=12)
    toes, back = hoof(K); S('hoof', 'hoof', toes, 150, lambda P, N: .0008*np.sin(P[:, 1]*620), bone='hl3', both=True, cell=.0032); S('spur', 'hoof', back, 40, bone='hl3', both=True, cell=.003, crumbs=12)
    # ---- wrapped shins and forearms: strips of cloth, wound round
    F_, A_ = K['fetlock'], K['hock']; coil = lambda a, b, n: lambda P, N: .0026*(wound(P, a, b, n) % 1)**.6+.0006*fbm(P, 80, 2)
    S('wrap_leg', 'cloth', limb([A_+(F_-A_)*.22, A_+(F_-A_)*.55, F_-[0, .004, 0]], [.0290, .0275, .0325], n=9), 104, coil(A_, F_, 5), bone='hl3', both=True, cell=.0032)
    for side, k, put in (('l', K, lambda q: q), ('r', KR, mirror)): E, W = k['elbow'], k['wrist']; m_ = arr([1 if side == 'l' else -1, 1, 1]); S('wrap_'+side, 'cloth', put(limb([E+(W-E)*.52, E+(W-E)*.78, W+(W-E)*.05], [.0485, .0420, .0385], n=9)), 104, coil(E*m_, W*m_, 7), bone=f'p{side}2', cell=.0034)
    # ---- collar and bell
    a = np.linspace(0, 2*np.pi, 16, endpoint=False); cx = unit(arr([0, .55, .84])); strip(s, 'collar', 'leather', around(body, (0, .775, .075), cx, a, .150, .006), cx, .040, .013, bone='chest')
    B0 = arr([.004, .664, .242]); S('bell', 'brass', bell(B0, 5), 190, lambda P, N: -.0050*dents(P, 15, 3)-.0010*dents(P, 50, 6)+.0026*(np.exp(-((P[:, 1]-B0[1]+.096)/.0035)**2)+np.exp(-((P[:, 1]-B0[1]+.040)/.0035)**2)), bone='x_bell', cell=.003, dense=1.25); S('loop', 'iron', melt(.002, ring(B0+[0, .010, 0], .0150, .0046, Z), ball(B0+[-.012, -.131, 0], (.017, .019, .017))), 70, bone='x_bell', cell=.0028, crumbs=12)
    # ---- the lid of a wok, and the strap that holds it
    S('lid', 'iron', lid(), 220, on_lid, bone='pl1', cell=.0032, hold=lambda P: step(.110, .134, np.linalg.norm(np.cross(P-LID_AT, LID_AX), axis=1)), dense=1.1); S('knob', 'wood', turned([(0, .048), (.011, .048), (.010, .062), (.020, .070), (.022, .082), (.014, .092), (0, .094)], LID_AT, LID_AX, round=.001), 70, bone='pl1', cell=.0028)
    n_ = unit(arr([-.62, .78, 0])); a = np.linspace(0, 2*np.pi, 18, endpoint=False); strip(s, 'strap', 'leather', around(body, (0, .665, 0), n_, a, .26, .002), n_, .030, .008, bone='chest')
    # ---- rope, skirt, apron
    a = .43+np.linspace(0, 2*np.pi, 25); rope = WAIST(a, .012)+Y*(.474-.012*np.cos(a))[:, None]; tw = lambda t_, b: .22*np.abs(np.sin(b*1.5+t_*150))-.08; s.sweep('rope', 'rope', rope, .0165, 5, 23, detail=tw, bone='hips')
    k0 = arr([.070, .470, .152]); S('knot', 'rope', melt(.004, ball(k0, (.026, .024, .019)), ring(k0+[.004, .0, .004], .017, .011, (.5, .5, .7))), 84, lambda P, N: .0024*np.abs(np.sin((P @ arr([260, 260, 90])))), bone='hips', cell=.003)
    for i, e in enumerate(([.022, -.120, .010], [-.012, -.090, .016])): s.sweep(f'rope{i}', 'rope', [k0, k0+arr(e)*.5+[.004, 0, .008], k0+e], [.0110, .0112, .0150], 5, 4, detail=tw, bone='x_apron')
    r = np.random.default_rng(8); teeth = r.uniform(.74, 1., 15); hem = lambda u: np.interp(u*14, np.arange(15), teeth)
    def round_(u, v): a = np.radians(20+320*u); w = WAIST(a, .010+.068*step(-.06, .52, v)+.026*v); return w+np.c_[np.zeros(len(u)),   .477-.185*v+.012*np.cos(a), -.012*v]
    s.cloth('skirt', 'leather', round_, (100, 30), 400, hem, folds=lambda u, v: .009*np.sin(u*2*np.pi*12+1.1*np.sin(v*3))*step(.05, .5, v), detail=lambda P, N: .0007*noise(P, 60, 2))
    e2 = r.uniform(.90, 1., 9); s.cloth('apron', 'apron', lambda u, v: np.c_[(u-.5)*(.176+.030*v), .477-.262*v-.010*np.cos((u-.5)*3), .146+.040*np.sin(np.minimum(v*1.4, 1)*1.6)-.090*(u-.5)**2*(1-.3*v)*4*.5], (34, 44), 180, lambda u: np.interp(u*8, np.arange(9), e2), folds=lambda u, v: .0055*np.sin(u*13+.8*np.sin(v*4))*step(.05, .6, v), detail=lambda P, N: .0006*noise(P, 70, 2))
    # ---- tail
    s.sweep('tail', 'hide', TAIL, [.026, .019, .0135, .0115, .0105], 6, 9, detail=lambda t_, a: .06*np.sin(t_*60)); e = TAIL[-1]; a = np.linspace(0, 2*np.pi, 6, endpoint=False); d = unit(TAIL[-1]-TAIL[-2]); u1 = unit(np.cross(d, X)); u2 = np.cross(d, u1); w = np.cos(a)[:, None]*u1+np.sin(a)[:, None]*u2; s.mane('tuft', 'hair', e-d*.010+w*.006, w*.42+d*.9, size=.0170, long=.105, fall=.35, wave=.14, sides=4, rows=5, flat=.6, seed=9, bone='tail2')
    weapon(s)

# ------------------------------------------------------------------ paint
PATCH = [((0, .84, -.06), .185), ((0, .915, .070), .135), ((-.235, .70, -.01), .125), ((.135, .60, -.07), .110), ((-.085, .625, .105), .085), ((.300, .555, -.03), .085), ((-.115, .47, -.05), .120), ((.150, .345, .05), .080), ((.085, .535, .110), .062), ((-.150, .20, -.06), .060), ((-.300, .50, .190), .055), ((.150, .300, -.05), .050)]
def black(P):
    """Its patches: above 0 = black. Large, laid by hand, each side different; the rim wanders a little."""
    f = np.max([1-np.linalg.norm((P-arr(c))/r, axis=1) for c, r in PATCH], 0)+.34*fbm(P, 9, 4)+.10*fbm(P, 38, 6); x, u, v = face(P).T; blaze = .012+.036*step(.10, .19, u)+.022*step(.06, .0, u); g = np.maximum((np.abs(x-.004)-blaze)*14, (.040-u)*14)+.30*fbm(P, 16, 8)+.10*fbm(P, 60, 3); return f, np.minimum(g, (.205-u)*14+.3*fbm(P, 18, 2))
def paint(B):
    from coat import hexa, mix, ramp, ss, gold, leather, cloth, wood, iron, horn, hair, shut, SCAN; P = B.P*B.h; N = B.fine; n = B.n; x, u, v = face(P).T; ax = np.abs(x); on_face = B.on('head', 'jaw')
    f, g = black(P); dark = ss(-.025, .035, np.where(B.on('head'), g, f)); dark[B.on('jaw')] = 0; dark[B.on('ear')] = np.where(P[B.on('ear'), 0] > 0, 1, ss(.4, .55, B.fbm(9, 3, m=B.on('ear')))); dark[B.on('tail')] = ss(.33, .28, P[B.on('tail'), 1]); dark[B.on('hand_l')] = ss(.03, -.02, P[B.on('hand_l'), 1]-.36-.03*(B.fbm(20, 3, m=B.on('hand_l'))-.5))
    def hide_(B, m):
        down = np.clip(-n[m, 1], 0, 1); hairs = B.P[m]*[210, 34, 210]; import paint as pt; s_ = pt.noise(hairs, 1, 4)-.5; soft = B.fbm(8, 5, m=m)-.5; sl = np.clip(B.slope[m], -1, 1); v_ = .62+.50*soft+.16*s_+.30*sl+.10*n[m, 1]-.24*down+.16*(B.wide[m]-.6); w = np.zeros((len(P), 3)); w[m] = ramp(v_, '#7a5648', '#c09a7c', '#ecdcbc', '#fff7e2'); w = B.strokes(w, .010, 3., .5, seed=3, mask=m)[m]
        w = mix(w, hexa('#b9785f'), .50*ss(.35, .9, down)+.35*B.hollow[m]); w = mix(w, hexa('#8d6a4a'), .45*ss(.55, .74, B.fbm(13, 17, m=m))*ss(.45, .1, P[m, 1]))   # warm in the shade, dusty at the shins
        v_ = .30+.42*soft+.18*s_+.42*sl+.16*n[m, 1]+.10*(B.wide[m]-.6); b = np.zeros((len(P), 3)); b[m] = ramp(v_, '#0c090d', '#221a1f', '#463a3c', '#8d7a70'); b = B.strokes(b, .010, 3., .5, seed=8, mask=m)[m]; return mix(w, b, dark[m])*shut(B, m, .36)
    def steel(B, m): r = B.scan(f'{SCAN}/rust.jpg', .22, 8, m=m); v_ = .42+.6*(B.fbm(12, 6, m=m)-.5)+.16*r+.40*B.slope[m]; c = ramp(v_, '#2b2c31', '#5a5d64', '#8d9299', '#cbd0d2'); return mix(c, ramp(.5+.4*r, '#3c1d12', '#7a4020', '#b0713a'), .55*ss(.56, .72, B.fbm(17, 9, m=m)+.10*r))*shut(B, m, .3)
    def bamboo(B, m): k = (P[m]-GRIP) @ UP; v_ = .52+.6*(B.fbm(11, 2, m=m)-.5)+.25*B.slope[m]+.05*np.sin(np.arctan2((P[m]-GRIP) @ FLAT, (P[m]-GRIP) @ OUT)*7+k*30); c = ramp(v_, '#4a3412', '#8f6a26', '#c79f48', '#f0d890'); d = np.min([np.abs(k-q) for q in (-.38, -.20, .02, .22, .37)], 0); c = mix(c, hexa('#3a2410'), .8*ss(.0055, .0022, np.abs(d-.004))); return mix(c, hexa('#f3e2a6'), .5*ss(.006, .002, np.abs(d-.013)))*shut(B, m, .3)
    def rope(B, m): return ramp(.46+.75*B.slope[m]+.5*(B.fbm(30, 3, m=m)-.5)-.35*B.hollow[m], '#3a2616', '#7d5c36', '#b8935c', '#ead09a')*shut(B, m, .35)
    def gem(B, m):
        p = P[m]*[1, 1, 1]; sd = np.sign(p[:, 0]); e = h(*EYE); q = unit(p*np.c_[sd, np.ones(len(p)), np.ones(len(p))]-e); look = unit(arr([.50, .20, .84])); a = unit(np.cross(Y, look)); b = np.cross(look, a); s_, t_ = q @ a, q @ b; d = np.where(q @ look > 0, np.hypot(s_, t_), 2.); c = ramp(.75-.35*ss(.62, .95, d)+.3*(B.fbm(40, 3, m=m)-.5), '#8a4034', '#d9a58c', '#f3e2cc'); c = mix(c, ramp(.95-1.0*d+.25*(t_ < 0), '#7a3208', '#d9801c', '#ffc648', '#fff0a8'), ss(.80, .72, d)); c = mix(c, hexa('#1a0c08'), ss(.09, .02, np.abs(d-.77))*.8); c = mix(c, hexa('#0c0708'), ss(1.06, .92, np.hypot(s_/.44, t_/.24))*(d < 1)); return mix(c, np.ones(3), ss(.17, .11, np.hypot(s_+.28*sd, t_-.30)))
    # the horns: pale at the root, dark at the point
    far = np.linalg.norm(P*[1, 0, 0]+[0, 0, 0], axis=1); hornt = ss(.27, .10, far)*.8+.1; hornt = np.where((P[:, 0] > 0) & (P[:, 1] > .99), hornt*ss(1.10, .99, P[:, 1]), hornt)
    C = B.base(hide=hide_, steel=steel, bamboo=bamboo, rope=rope, gem=gem, horn=lambda B, m: horn(B, m, hornt, ('#1c1516', '#57463d', '#a98f70', '#e6d3a8')), hoof=lambda B, m: horn(B, m, np.full(len(P), .45), ('#0f0c0e', '#2c2322', '#574740', '#9c8672')), tooth=lambda B, m: ramp(.55+.8*(B.fbm(30, 3, m=m)-.5)+.3*B.slope[m], '#7a5a34', '#c9ab72', '#efe0b4'),
               brass=dict(like='gold', cols=('#3d2210', '#8c5c20', '#cf9a3a', '#ffe7a0')), cloth=dict(cols=('#4a3524', '#8a6d49', '#b89a6c', '#e6d0a2')), apron=dict(like='cloth', cols=('#0f1830', '#22375f', '#446694', '#9db4c8')), leather=dict(cols=('#1c0f0c', '#432419', '#74432a', '#b07a4c')), cord=dict(like='cloth', cols=('#4a0c10', '#9c1c1c', '#d23a2a', '#f58a60')),
               tassel=dict(like='hair', cols=('#3c0a10', '#8f1a1a', '#d0392a', '#ff8f62'), way=-UP, fine=260), hair=dict(cols=('#0f0b0e', '#2a2023', '#54443f', '#a08a72'), fine=300), wood=dict(cols=('#2a120c', '#5a2a1a', '#8c4a2c', '#c58452')), iron=dict(cols=('#17161a', '#37363a', '#63605f', '#a49c90')), seed=3)
    # ---- the muzzle: pink, wet, freckled grey; the mouth a dark line that hangs at the corners
    m = B.on('head', 'jaw'); wob = .010*(B.fbm(22, 4, m=m)-.5); k = np.where(B.on('jaw')[m], ss(.165, .215, u[m]+wob), ss(.196, .222, u[m]+wob)); pink = ramp(.52+.7*(B.fbm(15, 5, m=m)-.5)+.35*B.slope[m]-.20*np.clip(-n[m, 1], 0, 1), '#5a3a40', '#a0706c', '#cd9d92', '#f3cfc0'); pink = mix(pink, hexa('#6e565a'), .66*ss(.54, .66, B.fbm(34, 12, 2, m=m))); C[m] = mix(C[m], pink*shut(B, m, .3), k)
    m = B.on('head'); mouth = np.exp(-((v[m]+.082-.006*np.cos(ax[m]*60))/.0030)**2)*ss(.17, .20, u[m]); C[m] = mix(C[m], hexa('#2c1216'), .85*mouth); d, w, _ = lines_near([arr([h(.021, .284, -.041), h(.037, .281, -.028), h(.054, .262, -.029)])], [[.008, .0135, .009]])(np.abs(P[m])*[1, 0, 0]+P[m]*[0, 1, 1]); q = d/w; C[m] = mix(C[m], hexa('#230c12'), .92*ss(1.45, 1.0, q)); C[m] = mix(C[m], hexa('#8e4a4c'), .5*ss(1.8, 1.25, q)*ss(.85, 1.2, q))
    e = np.linalg.norm(np.abs(P[m])*[1, 0, 0]+P[m]*[0, 1, 1]-h(*EYE), axis=1)/(ER*HS); lidc = ss(1.60, 1.25, e); C[m] = mix(C[m], ramp(.45+.6*B.slope[m], '#3a2024', '#7d5450', '#b98a7c'), .72*lidc); C[m] = mix(C[m], hexa('#120a0c'), .85*ss(1.16, 1.04, e))
    m = B.on('ear'); inside = ss(.35, .62, n[m, 2]); C[m] = mix(C[m], ramp(.5+.6*(B.fbm(24, 3, m=m)-.5)+.4*B.slope[m], '#6b3a3c', '#b8786c', '#e8b49c'), .80*inside*ss(.75, .45, B.fbm(26, 6, m=m)))
    # ---- the broken horn: a fresh pale break
    m = B.on('stump'); r0 = h(.052, .010, -.032); out = -P[m][:, 0]-r0[0]; C[m] = mix(C[m], ramp(.5+.9*(B.fbm(50, 3, m=m)-.5)+.3*B.slope[m], '#8a6a44', '#d6bd8c', '#fff0c8'), ss(.55, .75, n[m] @ unit(arr([-.75, .65, .2])))*ss(.09, .11, out))
    # ---- the cleaver: black from the fire, ground bright to the edge, chips; a hole to hang it up, a stamp
    m = B.on('blade'); a, b = (P[m]-HEAD) @ OUT, (P[m]-HEAD) @ UP; w = a+.016*(B.fbm(15, 3, m=m)-.5); bright = ramp(.50+.7*(B.fbm(20, 5, m=m)-.5)+.05*(B.fbm(60, 7, m=m)-.5)+.25*B.slope[m], '#6d747c', '#a9b0b6', '#dfe4e4', '#ffffff'); C[m] = mix(C[m], bright, .92*ss(.138, .152, w)); C[m] = mix(C[m], hexa('#17161a'), .6*ss(.007, .002, np.abs(w-.136))); C[m] = mix(C[m], np.ones(3), .8*ss(.212, .224, a)); scr = ss(.90, .97, np.sin((a*.5+b)*310+7*np.sin(b*31)))*ss(.55, .68, B.fbm(16, 21, m=m)); C[m] = mix(C[m], hexa('#8e9298'), .45*scr)
    d = np.hypot(a-HOLE[0], b-HOLE[1]); C[m] = mix(C[m], hexa('#8b8f94'), .7*ss(HOLE[2]+.006, HOLE[2]+.003, d)); C[m] = mix(C[m], hexa('#08070a'), ss(HOLE[2]+.0015, HOLE[2]-.001, d)); sq = np.maximum(np.abs(a-.045), np.abs(b-.075)); cut_ = np.minimum.reduce([np.abs(sq-.026), np.where(sq < .026, np.abs(a-.045), 9), np.where((sq < .026) & (np.abs(a-.045) < .019), np.minimum(np.abs(b-.088), np.abs(b-.068)), 9), np.where(sq < .026, np.hypot(np.abs(a-.030), np.abs(b-.080)*.3), 9)]); C[m] = mix(C[m], hexa('#cf9a3a'), .85*ss(.0032, .0018, cut_))
    # ---- the strips of cloth: a dark line under each turn, a pale edge on it
    F_, A_, m1 = SK['fetlock'], SK['hock'], arr([-1, 1, 1]); K, KR = L_, {**L_, **{k: arr(q) for k, q in POSE.items()}}
    for q, W_ in (('wrap_leg', lambda m: wound(np.abs(P[m])*[1, 0, 0]+P[m]*[0, 1, 1], arr(A_), arr(F_), 5)), ('wrap_l', lambda m: wound(P[m], K['elbow'], K['wrist'], 7)), ('wrap_r', lambda m: wound(P[m], KR['elbow']*m1, KR['wrist']*m1, 7))): m = B.on(q); w = W_(m) % 1; C[m] = mix(C[m]*(.80+.35*w)[:, None], hexa('#24160f'), .80*np.maximum(ss(.13, .03, w), ss(.97, 1., w))); C[m] = mix(C[m], hexa('#f0dcae'), .55*ss(.80, .86, w)*ss(.97, .92, w))
    # ---- the lid: rings of the hammer, a bright rim, rust that runs down
    m = B.on('lid'); q = P[m]-LID_AT; r = np.linalg.norm(q-(q @ LID_AX)[:, None]*LID_AX, axis=1)/LID_K; C[m] = mix(C[m], hexa('#0f0e11'), .55*ss(.004, .0012, np.abs(r-.099))); C[m] = mix(C[m], ramp(.5+.6*(B.fbm(24, 3, m=m)-.5)+.3*B.slope[m], '#55504e', '#938b84', '#dcd2c2'), .85*ss(.103, .108, r)); C[m] = C[m]*(1+.10*np.sin(r*520)*(r < .098))[:, None]
    # ---- the apron: washed out, a patch sewn on, flour; a double hem
    m = B.on('apron'); X_, Y_ = P[m, 0], P[m, 1]; C[m] = mix(C[m], hexa('#8fa6b8'), .50*ss(.50, .72, B.fbm(8, 5, m=m))); C[m] = mix(C[m], hexa('#0d1426'), .5*ss(.0030, .0012, np.abs(np.abs(X_)-.076-.03*(.477-Y_)))); a, b = (X_+.034)*.98+(Y_-.330)*.17, (Y_-.330)*.98-(X_+.034)*.17; sq = np.maximum(np.abs(a)/.030, np.abs(b)/.036); C[m] = mix(C[m], ramp(.5+.7*(B.fbm(26, 9, m=m)-.5)+.3*B.slope[m], '#5b2a1c', '#a25a34', '#d99a5e'), .95*ss(1.03, .97, sq)); st = (np.abs(sq-.84) < .055) & (np.sin((a+b*1.0)*620) > -.1); C[m] = mix(C[m], hexa('#f0dfb4'), .9*st); C[m] = mix(C[m], hexa('#e9e4d6'), .55*ss(.60, .70, B.fbm(19, 14, m=m))*ss(.30, .40, Y_))
    m = B.on('skirt'); low = ss(.36, .30, P[m, 1]); C[m] = mix(C[m], hexa('#170c0a'), .45*low); C[m] = mix(C[m], hexa('#c89a5c'), .55*ss(.0035, .001, np.abs(P[m, 1]-.415-.004*np.sin(P[m, 0]*40)))*(np.sin(np.arctan2(P[m, 0], P[m, 2])*90) > 0))
    for q, w in (('strap', None), ('collar', None)): m = B.on(q); d = B.seam(B.tris(q))[0][m]*B.h; C[m] = mix(C[m], hexa('#d9a868'), .55*ss(.0022, .0008, np.abs(d-.0050)))
    m = B.on('collar'); q = P[m]-arr([0, .775, .075]); cx = unit(arr([0, .55, .84])); e1 = np.cross(Y, cx); e1 = unit(e1); e2 = np.cross(cx, e1); a = np.arctan2(q @ e2, q @ e1)/(2*np.pi)*18; R_ = np.linalg.norm(q-(q @ cx)[:, None]*cx, axis=1); d = np.hypot((a-np.round(a))*2*np.pi*R_/18, q @ cx); C[m] = mix(C[m], hexa('#150a08'), .7*ss(.0125, .0100, d)); C[m] = mix(C[m], ramp(1-d/.011, '#8c5c20', '#dca94a', '#fff0b4'), ss(.0098, .0082, d))
    m = B.on('brass'); C[m] = mix(C[m], ramp(.3+.6*B.fbm(20, 3, m=m), '#1d3a34', '#3f7566', '#7fb39c'), .55*ss(.55, .70, B.fbm(10, 14, m=m)+.20*B.hollow[m]-.10*B.slope[m]))
    B.shine[B.on('brass')] = .65; B.shine[B.on('steel')] = .45; m = B.on('blade'); B.shine[m] = np.where((P[m]-HEAD) @ OUT > .14, .85, .30); B.shine[B.on('iron')] = .30; m = B.on('head'); B.shine[m] = .55*ss(.225, .25, u[m]); B.shine[B.on('gem')] = .8; B.glow[B.on('gem')] = .22; return B.lit(C)
