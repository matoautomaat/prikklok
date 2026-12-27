"""The Mooguard, 牛头卫: an upright cow that guards something it no longer remembers. Our own creature, after the ox-headed guard of the old Chinese stories.
It works in a kitchen by the look of it: a blue butcher's apron over a leather skirt, a rope for a belt, the iron lid of a wok on its left shoulder, and on a
bamboo pole the largest kitchen cleaver there is, with the red tassel of a real spear. A dented bell at its throat, a brass ring in its nose, one horn broken
and mended with a red cord. Not funny from near: a heavy neck, fists with nails like hooves, a brow like a roof that slants down to the nose, two slits of ember under it, a snarl over clenched teeth.
The cleaver is a piece of its own on a bone of its own (x_club, as with the Ash Halberdier and the Bell Warden), so it can swing, drop or be left out.
Everything is made here; nothing from the library or from outside. The jaw, the ears, the tail, the bell and the apron have bones too.
    /home/user/tools/paintenv/bin/python art/sky/forge/forge.py art/sky/forge/mooguard.py --light --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 9, .0038, 1024
X, Y, Z = np.eye(3)
# its left side; the right arm (POSE, written as if it were a left one) is bent, the fist in front, round the pole
SK = dict(hips=(0, .455, -.030), waist=(0, .540, -.012), chest=(0, .655, -.012), neck=(0, .790, .020), head=(0, .815, .115), shoulder=(.196, .722, -.004), elbow=(.292, .568, -.036), wrist=(.318, .420, .052), hand=(.312, .350, .086),
          hip=(.088, .446, -.025), knee=(.158, .318, .072), hock=(.174, .188, -.104), fetlock=(.180, .078, -.030), hoof=(.192, .012, .060))
POSE = dict(elbow=(.300, .572, -.030), wrist=(.306, .512, .118), hand=(.300, .506, .186))
L_, R_ = {k: arr(v) for k, v in SK.items()}, {k: arr(v)*[-1, 1, 1] for k, v in {**SK, **POSE}.items()}; t = lambda v: ' '.join(f'{x:.4f}' for x in v)
# ---- the head has directions of its own: u along the face from the poll to the nose, v out of the face
HO, HL, HN, HS = arr([0, .955, .156]), unit(arr([0, -.66, .75])), unit(arr([0, .75, .66])), 1.18
h = lambda x, u, v: HO+HS*(arr([x, 0, 0])+u*HL+v*HN); HT = np.array([X, HL, HN]); hb = lambda x, u, v, r: ball(h(x, u, v), arr(r)*HS, HT); hl = lambda P, r, **k: limb([h(*p) for p in P], arr(r)*HS, **k)
face = lambda P: (arr(P)-HO) @ HT.T/HS                                                       # a place -> (x, u, v)
# an eye is a slit: EL along it (from the horn down to the nose), EU to the brow above it, EN the way it looks; ES = half its length, height, depth
fd = lambda x, u, v: unit(arr([x, 0, 0])+u*HL+v*HN); EYE, EN = arr([.0520, .1095, -.0135]), fd(.32, .10, .94); EL = fd(-.69, .74, .14); EL = unit(EL-EN*(EL @ EN)); EU = np.cross(EN, EL); EU = EU*np.sign(EU @ -HL); ES = arr([.0350, .0124, .0130])*HS; EC = h(*EYE); half = lambda P: np.abs(P)*[1, 0, 0]+P*[0, 1, 1]
# ---- the pole and its cleaver: GRIP = where it goes through the fist, UP along the pole, OUT = the way the edge looks
UP = unit(arr([-.075, 1, -.035])); GRIP = arr([-.262, .508, .196]); OUT = arr([-.86, 0, .50]); OUT = unit(OUT-UP*(OUT @ UP)); FLAT = np.cross(OUT, UP); BASE = .485; HEAD = GRIP+UP*BASE
def pack_hold(u):
    """The flat blade and the apron would be the first things the reducer throws away, and they are what you see from far."""
    import kit, json; z = np.load(f'{kit.OUT}/bare.npz'); k = [i for i, p in enumerate(json.load(open(f'{kit.OUT}/pieces.json'))) if p['name'] in ('blade', 'apron', 'eyes', "eyes'", 'teeth', 'horn')]; on = np.zeros(len(z['V']), bool); on[z['F'][np.isin(z['of'], k)]] = True; d, i = Tree(z['U']).query(u); return on[i] & (d < 1e-3)
EAR = [h(.050, .036, -.060), h(.050, .036, -.060)+[.074, -.006, -.018], h(.050, .036, -.060)+[.144, -.038, -.030]]            # laid back: it is angry
TAIL = arr([[0, .496, -.088], [.006, .485, -.180], [.030, .350, -.225], [.062, .230, -.232], [.100, .150, -.262]])
PACK = dict(tall=3.35, near=8900, middle=4100, far=2300, size=1024, quality=78, small=dict(near=3000, middle=1800, far=1200), hold=pack_hold, bones=f"""
    hips - {t(L_['hips'])}\nspine hips {t(L_['waist'])}\nchest spine {t(L_['chest'])}\nneck chest {t(L_['neck'])}\nhead neck {t(h(0, .02, -.075))} > {t(h(0, .20, -.05))}
    jaw head {t(h(0, .070, -.090))} > {t(h(0, .22, -.10))}\near_l head {t(EAR[0])} > {t(EAR[2])}
    pl1 chest {t(L_['shoulder'])}\npl2 pl1 {t(L_['elbow'])}\npl3 pl2 {t(L_['wrist'])} > {t(L_['hand'])}
    pr1 chest {t(R_['shoulder'])}\npr2 pr1 {t(R_['elbow'])}\npr3 pr2 {t(R_['wrist'])} > {t(R_['hand'])}
    x_club pr3 {t(GRIP)} > {t(GRIP+UP*.45)}
    hl1 hips {t(L_['hip'])}\nhl2 hl1 {t(L_['knee'])}\nhl3 hl2 {t(L_['hock'])} > {t(L_['hoof'])}
    tail1 hips {t(TAIL[0])}\ntail2 tail1 {t(TAIL[2])} > {t(TAIL[4])}
    x_bell chest 0 .650 .225 > 0 .51 .255
    x_apron hips 0 .460 .125 > 0 .22 .17\nx_apron2 hips 0 .450 -.150 > 0 .30 -.21""")

# ------------------------------------------------------------------ the body: a cow that stood up
def limbs(K, hip=True):
    """One arm and one leg, muscle by muscle."""
    S, E, W = K['shoulder'], K['elbow'], K['wrist']; u, f = unit(E-S), unit(W-E); fr = unit(Z-u*(u @ Z)); o = []
    o += [ball(S+[.010, .006, 0], (.066, .074, .078)), muscle(S+fr*.022, E+fr*.012, .050, .56, bow=fr*.012), muscle(S-fr*.030, E-fr*.006, .054, .42, bow=-fr*.012), limb([S, E, W], [.046, .040, .031])]
    ff = unit(Z-f*(f @ Z)) if abs(f @ Z) < .8 else unit(Y-f*(f @ Y)); fo = np.cross(f, ff); fo = fo*(1 if fo[0] > 0 else -1); o += [muscle(E-u*.030+fo*.014, W, .048, .36, bow=fo*.012), muscle(E-fo*.014, W-fo*.002, .044, .32, bow=-fo*.008), ball(E-fr*.018, .026)]
    c = K['chest']; o += [muscle(c+[.010, .028, .098], S+[-.006, -.026, .034], .074, .46, .60, Z, (0, -.008, .012)), muscle(c+[.020, .078, .070], S+[-.006, .010, .024], .050, .5, .7, Z), muscle([.070, .500, -.060], S+[-.020, -.050, -.040], .070, .66, .62, unit(arr([.6, 0, -.8])), (.022, 0, -.014)), muscle([.012, .850, -.010], S+[-.006, .040, -.012], .060, .45, .9, Y, (0, .012, -.006)), muscle([.040, .790, -.090], S+[-.030, -.03, -.050], .058, .5, .7, Z)]
    if hip:
        H, N, A, F = K['hip'], K['knee'], K['hock'], K['fetlock']; o += [limb([H+[0, .02, 0], N, A, F], [.062, .053, .0265, .0265]), muscle(H+[.004, .012, -.008], N+[.012, .008, .004], .072, .52, bow=(.010, 0, .014)), muscle(H+[-.020, .015, .010], N+[-.016, .006, .004], .068, .48, bow=(-.002, 0, .012)), muscle(H+[-.004, .012, -.042], N+[.002, -.006, -.032], .076, .46, bow=(0, 0, -.034)), ball(N+[0, .002, .014], (.046, .049, .041))]
        o += [muscle(N+[.014, -.002, -.024], A+[.006, .022, .004], .060, .34, bow=(.012, 0, -.020)), muscle(N+[-.018, -.004, -.018], A+[-.005, .028, .002], .055, .38, bow=(-.009, 0, -.014)), limb([A+[0, .100, .000], A+[0, .020, -.028], A+[0, -.022, -.016]], [.014, .024, .017]), ball(A+[0, .008, -.016], (.027, .030, .032)), ball(A+[0, .000, .006], (.034, .040, .036)), ball(F, (.037, .034, .037))]
    return o
def middle():
    """Barrel, hump, neck and the loose skin at the throat; three pairs of belly blocks."""
    return [ball((0, .640, -.008), (.158, .140, .132)), ball((0, .535, .018), (.126, .108, .116)), ball((0, .452, -.024), (.116, .070, .098)), limb([[0, .56, -.105], [0, .690, -.094], [0, .800, -.074], [0, .846, -.010], [0, .868, .085]], [.040, .068, .088, .084, .070], n=17), limb([[0, .735, -.010], [0, .785, .075], [0, .845, .145]], [.116, .098, .080], n=9),
           limb([[0, .775, .185], [0, .700, .160], [0, .625, .130]], [.040, .046, .020], .62, X, 9), *[both(ball((x, y, z), q), .004) for x, y, z, q in ((.043, .606, .101, (.040, .029, .026)), (.040, .552, .110, (.037, .026, .027)), (.036, .505, .106, (.033, .024, .026)))]]
def trunk(): L = limbs(L_, False); return melt(.020, *middle(), *L[6:], *[mirror(q) for q in L[6:]], L[0])       # what a strap lies on: no arms, only the left shoulder
def flesh():
    mid = middle(); L, R = limbs(L_), limbs({**L_, **{k: arr(v) for k, v in POSE.items()}}); return melt(.020, *mid, *L, *[mirror(q) for q in R])
def hide(P, N):
    """Four ribs that show at the side, each its own width; loose folds at the throat; short hair. Nothing regular: even waves look like a washboard."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; g = lambda q, w: np.exp(-(q/w)**2); wob = .007*noise(P, 13, 3); side = step(.085, .125, x)*step(.20, .165, x)*step(.545, .575, y)*step(.705, .670, y); k = y+.42*x+.10*z+wob; ribs = sum(a*g(k-c, w) for c, w, a in ((.606, .0070, .7), (.643, .0085, 1.), (.686, .0075, .9), (.720, .0060, .5)))
    q = y-3.2*x*x+.010*noise(P, 16, 7); throat = step(.05, .10, z)*step(.13, .07, x)*step(.62, .66, y)*step(.80, .76, y)*sum(a*g(q-c, w) for c, w, a in ((.652, .006, .8), (.688, .008, 1.), (.741, .006, .6))); spine = g(P[:, 0], .010)*step(-.06, -.10, z)*step(.50, .54, y)*step(.80, .76, y)
    return -.0042*ribs*side-.0045*throat-.0045*spine+.0016*fbm(P*[1, .7, 1], 24, 11)+.0010*fbm(P*[1, .35, 1], 70, 3)+.0008*fbm(P, 22, 5)
# ------------------------------------------------------------------ the head
LIP = lambda x: -.079+.0190*np.exp(-((np.abs(x)-.035)/.0135)**2)-.014*step(.046, .066, np.abs(x))     # the edge of the upper lip: a snarl, pulled up below each nostril; the corners hang, or it would smile
BROW = [(.000, .166, .000), (.020, .138, .014), (.044, .108, .021), (.068, .078, .015), (.092, .050, -.006)]
NOSE = [(.018, .280, -.044), (.037, .272, -.032), (.056, .250, -.026)]
def skull_():
    o = [hb(0, .050, -.050, (.064, .060, .050)), hb(0, .066, -.030, (.056, .080, .030)), hl([(0, .03, -.060), (0, -.05, -.100)], [.066, .078], n=5), both(hb(.053, .110, -.038, (.032, .036, .030)), .01), hl([(0, .070, -.045), (0, .150, -.040), (0, .215, -.042)], [.052, .043, .042], n=9), both(hl([(.066, .124, -.060), (.046, .186, -.054)], [.021, .015], n=4), .01), both(hb(.045, .088, -.086, (.032, .054, .044)), .01)]
    o += [hb(0, .232, -.048, (.066, .042, .038)), both(hb(.036, .240, -.056, (.038, .034, .030)), .008), both(hl([(.012, .272, -.020), (.038, .260, -.004), (.066, .234, -.018), (.069, .240, -.044)], [.010, .0125, .0115, .010], n=9), .008), hb(0, .258, -.036, (.030, .022, .026)), both(hl([(.000, .272, -.070), (.034, .270, -.056), (.060, .244, -.078)], [.014, .0155, .016], n=9), .006), both(hb(.050, .014, -.030, (.030, .030, .028)), .01), both(hl([(.046, .090, -.090), (.048, .180, -.090), (.052, .236, -.084)], [.026, .020, .016], n=7), .006)]
    b = melt(.018, *o); c = EC+EN*.0085*HS; b = cut(b, both(limb([c-EL*.036*HS, c, c+EL*.034*HS], arr([.008, .0155, .0110])*HS, n=9), 0), .005)
    low = EC-EU*.0165*HS+EN*.0005*HS; brow = melt(.020, both(hl(BROW, [.0120, .0165, .0185, .0170, .0110], n=13), .004), both(hl([(.012, .112, .000), (.038, .078, .006), (.066, .046, -.006)], [.018, .026, .022], n=7), .004)); cheek = both(limb([low-EL*.034*HS-EN*.012, low, low+EL*.034*HS], arr([.0060, .0080, .0060])*HS, n=7), 0); b = melt(.005, melt(.022, b, cheek), brow)
    nose = both(hl(NOSE, [.0080, .0165, .0100], n=9), 0); b = cut(b, nose, .005)
    snarl = Solid(lambda P: (lambda q: np.maximum(q[:, 2]-LIP(q[:, 0]), .172-q[:, 1])*HS*.9)(face(P)), HO-.5, HO+.5); return cut(b, snarl, .007)
FROWN = ((.000, .150, .0038, 1.), (.0125, .142, .0034, .9), (-.0118, .146, .0034, .85))      # the deep folds between the brows: x, middle, width, how deep
def on_head(P, N):
    x, u, v = face(P).T; a = np.abs(x); top = step(-.04, -.015, v); g = lambda q, w: np.exp(-(q/w)**2); frown = sum(k*g(x-c-.05*(u-m)*np.sign(c), w)*step(m-.052, m-.030, u)*step(m+.030, m+.012, u) for c, m, w, k in FROWN)*top
    wr = sum(k*g(u-.9*a-c+.007*noise(P, 34, 5), w) for c, w, k in ((.176, .0034, 1.), (.192, .0030, .8), (.203, .0024, .5)))*step(.050, .030, a)*top; wet = step(.225, .25, u)*step(-.065, -.05, v)
    return -.0075*frown-.0038*wr+.0008*fbm(P*[1, .5, 1], 80, 3)*(1-wet)+.0012*wet*(dents(P, 95, 6)-.4)
def jaw(): return melt(.014, both(hl([(.047, .080, -.108), (.047, .150, -.114), (.046, .232, -.113)], [.028, .028, .026], n=9), .01), hb(0, .256, -.118, (.064, .042, .022)), both(hl([(0, .288, -.099), (.034, .284, -.101), (.060, .256, -.111)], [.0105, .0115, .0125], n=9), .004), hb(0, .15, -.110, (.040, .075, .028)))
def grin():
    """Eight blunt teeth in a closed row, clenched against the lip; the two below the snarl are the big ones."""
    o = []
    for x, k, w_, e in ((-.0545, .002, .0066, .7), (-.0390, .006, .0084, .55), (-.0232, .001, .0070, .8), (-.0080, .003, .0076, .8), (.0075, .005, .0074, .8), (.0225, .002, .0070, .8), (.0385, .005, .0086, .55), (.0545, .001, .0068, .7)):
        b = .55*x/.05; w = unit(X-HL*b*.55); top = LIP(x)+k; c = h(x, .2795-.013*(x/.05)**2, (top-.112)/2); t2 = (top+.112)/2*HS; q = box((0, 0, 0), (w_*HS, .0062*HS, t2), .0030); R = arr([w, unit(HL+X*b*.55), HN]); o.append(Solid(lambda P, c=c, R=R, q=q, t2=t2, e=e: (lambda a: q(a*np.c_[1/(1-(1-e)*step(0, t2, a[:, 2])), np.ones(len(a)), np.ones(len(a))])*e)((P-c) @ R.T), c-.04, c+.04))
    return melt(.0002, *o)
GROOVE = ((.07, .010, .09), (.145, .013, .11), (.20, .008, .07), (.30, .014, .10), (.41, .010, .06), (.47, .008, .05), (.60, .012, .04))     # the rings of a horn: broad, uneven
# ------------------------------------------------------------------ hands: three thick fingers and a thumb, each with a nail like a small hoof
def fist(W, H, palm, bend, r=.034, spread=.5, long=1.):
    d = unit(H-W); p = unit(arr(palm)-d*(arr(palm) @ d)); s = np.cross(d, p); L = np.linalg.norm(H-W)*long; o, c = [limb([W-d*.01, W+(H-W)*.5, H+d*r*.2], [r*.95, r*1.20, r*1.22], .72, p, 7)], []
    for x, l in ((-1, .94), (0, 1.04), (1, .90)):
        g = unit(d+s*x*.22*spread); q = [H+s*x*r*.98+d*r*.05-p*r*.15]; a = 0
        for k, m in enumerate((.46, .36, .26)): a += bend*(.65+.45*k); q.append(q[-1]+(g*np.cos(a)+p*np.sin(a))*L*l*m)
        f = r*.56; o.append(limb(q, [f*1.12, f*1.08, f, f*.92], n=10)); e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.55, q[-1]+e*f*.35, q[-1]+e*f*.85], [f*1.04, f*1.12, f*.72], n=7))
    g = unit(d*.60-s*.80+p*.55); b = W+(H-W)*.40-s*r*.75; q = [b, b-s*r*.55+g*L*.36, b-s*r*.55+g*L*.36+unit(g+d*.7+p*.5)*L*.34]; f = r*.62; o.append(limb(q, [f*1.3, f*1.10, f*.92], n=9)); e = unit(q[-1]-q[-2]); c.append(limb([q[-1]-e*f*.5, q[-1]+e*f*.35, q[-1]+e*f*.8], [f*1.02, f*1.08, f*.7], n=7)); return melt(r*.30, *o), melt(.0005, *c)
def hoof(K):
    """Cloven: two toes, each a wedge that is flat below and steep in front, with an open gap between them; two small ones behind."""
    F, T = K['fetlock'], K['hoof']; g = unit((T-F)*[1, 0, 1]); s = np.cross(Y, g); c = arr([F[0], 0, F[2]]); k = 1.30; at = lambda a, y, b: c+(g*a+s*b+Y*y)*k; r = lambda *q: arr(q)*k; o = []
    for x in (-1, 1): o.append(melt(.010, limb([at(.010, .042, x*.021), at(.034, .028, x*.027), at(.076, .010, x*.028)], r(.027, .029, .013), n=9), limb([at(-.010, .014, x*.024), at(.050, .012, x*.029)], r(.025, .024), n=4)))
    gap = Solid(lambda P: np.abs((P-c) @ s)-.0010-.13*np.maximum((P-c) @ g-.014, 0), c-.3, c+.3); return keep(cut(melt(.002, *o), gap, .004), Solid(lambda P: -P[:, 1], (-.4, 0, -.4), (.4, .3, .4)), .003), melt(.001, *[limb([at(-.028, .058, x*.018), at(-.046, .046, x*.021), at(-.050, .034, x*.021)], r(.013, .013, .006), n=6) for x in (-1, 1)])
def wound(P, a, b, n):
    """Strips wound round the line a-b: goes up by one with every turn."""
    d = b-a; q = P-a; f = (q @ d)/(d @ d); g = np.cross(unit(d), Z if abs(unit(d) @ Z) < .8 else X); return f*n+np.arctan2(q @ np.cross(unit(d), g), q @ g)/(2*np.pi)
# ------------------------------------------------------------------ what it wears
def bell(at, tilt):
    """A big flat cowbell: beaten out of one sheet, wider below, dented."""
    O = [(0, .0), (.020, -.001), (.034, -.010), (.039, -.030), (.046, -.074), (.054, -.094), (.058, -.104), (.053, -.106), (.044, -.092), (0, -.088)]; b = turned(O, round=.002); sq = lambda P: np.c_[P[:, 0], P[:, 1], P[:, 2]/.70]
    return moved(Solid(lambda P: b(sq(P))*.72, b.lo, b.hi), at, spin(Z, tilt), 1.12)
LID_AT, LID_AX, LID_K = arr([.224, .772, .024]), unit(arr([.68, .56, .48])), 1.20
def lid(): return turned([(a*LID_K, b*LID_K) for a, b in [(0, .052), (.030, .050), (.062, .040), (.094, .020), (.112, .004), (.122, .002), (.124, -.006), (.110, -.007), (.090, .008), (.060, .027), (.030, .037), (0, .039)]], LID_AT, LID_AX, round=.0012)
def on_lid(P, N): q = P-LID_AT; r = np.linalg.norm(q-(q @ LID_AX)[:, None]*LID_AX, axis=1)/LID_K; return -.0026*dents(P, 34, 6)+.0030*np.exp(-((r-.106)/.0035)**2)+.0016*np.exp(-((r-.050)/.003)**2)
WAIST = lambda a, k=0.: np.c_[np.sin(a)*(.148+k), np.zeros(len(a)), np.where(np.cos(a) > 0, .142, .134)*np.cos(a)*(1+k*7)-.010]
BLADE = [(-.026, -.004), (-.034, .020), (-.036, .322), (-.030, .334), (.060, .332), (.150, .314), (.196, .288), (.214, .250), (.226, .190), (.2150, .180), (.2275, .166), (.229, .120), (.2190, .109), (.2265, .096), (.218, .050), (.198, .018), (.168, .002), (.060, -.004), (.024, -.018)]
HOLE = (.012, .290, .0170)
def around(body, at, n, a, most, gap):
    """A line round the body in the plane through `at` with direction n: from the middle outward until the skin is passed."""
    n = unit(arr(n)); e1 = unit(np.cross(Y, n)); e2 = np.cross(n, e1); D = np.cos(a)[:, None]*e1+np.sin(a)[:, None]*e2; r = np.linspace(.05, most, 160); P = arr(at)+D[:, None]*r[None, :, None]; d = body(P.reshape(-1, 3)).reshape(len(a), -1); k = np.where((d > 0).any(1), (d > 0).argmax(1), len(r)-1); return arr(at)+D*(r[k]+gap)[:, None]
def strip(s, name, stuff, path, n, wide, thick, skin, **k):
    """A strap that goes round: outer side and two edges only, clean rows. It lies flat on the skin below it, so no edge stands off."""
    n = unit(arr(n)); path = (np.roll(path, 1, 0)+4*path+np.roll(path, -1, 0))/6; c = path.mean(0); g = np.stack([skin(path+e*.014)-skin(path-e*.014) for e in np.eye(3)], 1); g = unit(g)
    for _ in range(6): g = unit(np.roll(g, 1, 0)+2*g+np.roll(g, -1, 0))
    def make(L, prof, fine):
        q = L-c; o = unit(q-(q @ n)[:, None]*n); T = unit(np.roll(L, -1, 0)-np.roll(L, 1, 0)); o = unit(np.cross(T, n)); o = o*np.sign((o*q).sum(1))[:, None]; own = g[Tree(path).query(L, 3)[1]].mean(1); o = unit(o*.25+own-T*(own*T).sum(1)[:, None]); w = np.cross(o, T); w = w*np.sign((w @ n))[:, None]; V = L[:, None]+prof[None, :, :1]*wide*w[:, None]+prof[None, :, 1:]*thick*o[:, None]; N, m = V.shape[:2]; V = V.reshape(-1, 3)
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
    S('body', 'hide', body, 2020, hide, hold=lambda P: np.max([step(r*1.6, r*.7, np.linalg.norm(np.abs(P)*[1, 1, 0]+P*[0, 0, 1]-j, axis=1)) for j, r in joint]+[.3*step(.62, .70, P[:, 1])], 0), cell=.0042)
    # ---- the head
    slit = lambda P: np.linalg.norm((half(P)-EC)*1., axis=1); S('head', 'hide', skull_(), 1180, on_head, bone='head', dense=1.75, cell=.0022, hold=lambda P: np.maximum(.75*step(.02, .09, face(P)[:, 1]), step(.070, .045, slit(P))))
    S('jaw', 'hide', jaw(), 190, lambda P, N: .0008*fbm(P, 80, 3), bone='jaw', dense=1.3, cell=.003)
    S('eyes', 'gem', both(ball(EC, ES, [EL, EU, EN]), 0), 100, bone='head', cell=.0022, crumbs=20, dense=2.6); S('teeth', 'tooth', grin(), 190, bone='jaw', cell=.0019, crumbs=10, dense=1.3)
    sep = h(0, .280, -.044); S('ring', 'brass', ring(sep+[0, -.005, .012], .0165, .0052, (0, .30, 1)), 96, bone='head', cell=.0024)
    r0 = h(.052, .010, -.032); way = [r0-[.030, .002, 0], r0+[.050, .004, .000], r0+[.120, .020, .010], r0+[.178, .080, .030], r0+[.170, .172, .046]]; s.sweep('horn', 'horn', way, [.038, .0365, .0315, .0205, .0025], 9, 9, detail=lambda t_, a: -sum(d*np.exp(-((t_+.010*np.sin(a+3*c)+.006*np.sin(a*2+20*c)-c)/w)**2) for c, w, d in GROOVE)+.03*np.sin(a*3), bone='head')
    m = arr([-1, 1, 1]); q = [arr(p)*m for p in way]; q[3] = q[2]*.35+q[3]*.65; stump = limb(q[:4], [.038, .0365, .0325, .0270], n=17); tip = q[3]; ax = unit(q[3]-q[2]); rag = Solid(lambda P: (P-tip) @ ax+.002+.010*noise(P, 55, 3)-.35*((P-tip) @ X), tip-.25, tip+.25); S('stump', 'horn', keep(stump, rag, .002), 130, lambda P, N: -.0030*sum(np.exp(-((-P[:, 0]-c+.006*noise(P, 30, 4))/w)**2) for c, w in ((.095, .004), (.118, .003), (.176, .005)))+.0008*fbm(P*[.3, 1, 1], 70, 3), bone='head', cell=.003)
    c = smooth_line(q[:4], 40); wind = [ring(c[k], .0325-.0006*i, .0056, unit(c[k+1]-c[k-1])+arr([0, .10*(-1)**i, .12*(-1)**i])) for i, k in enumerate((24, 27, 30))]; S('cord', 'cord', melt(.001, *wind, ball(c[27]+[-.004, -.004, .036], .0110)), 140, bone='head', cell=.0028)
    for i, e in enumerate(([-.030, -.094, -.004], [.022, -.064, .012])): p = c[27]+arr([-.004, -.006, .040]); s.sweep(f'end{i}', 'cord', [p, p+arr(e)*.30+[.008*(-1)**i, .006, .014], p+arr(e)*.68+[-.010*(-1)**i, 0, .004], p+e], [.0050, .0062, .0070, .0052], 4, 5, .6, detail=None, bone='head')
    ear = cut(limb(EAR[:1]+[(EAR[0]+EAR[1])/2, EAR[1], (EAR[1]*.45+EAR[2]*.55), EAR[2]], [.014, .024, .035, .031, .004], .46, unit(arr([.05, .35, .93])), 13), ball((EAR[1]+EAR[2])/2+[-.012, .012, .024], (.058, .021, .022), spin(Z, -28).T), .004); S('ear', 'hide', ear, 96, lambda P, N: .0008*fbm(P, 60, 2), bone='ear_l', both=True, cell=.003, dense=1.2)
    r = np.random.default_rng(3); a = np.linspace(-1, 1, 7); roots = arr([h(x*.036, -.012+.020*(i % 2), .002-.010*abs(x)) for i, x in enumerate(a)]); ways = arr([X*x*.62-HL*.66-HN*.42 for x in a]); s.mane('fringe', 'hair', roots, ways, size=.0240, long=.100, fall=.25, wave=.18, sides=4, rows=5, flat=.5, seed=5, bone='head')              # it stands up and back, so the brow stays a clean line
    # ---- hands, nails, hooves
    for side, k, put, p, b, sp, lo in (('l', K, lambda q: q, (-.86, .05, .22), .80, .34, 1.14), ('r', KR, mirror, (-1, 0, .06), .78, .25, 1.12)): f, n = fist(k['wrist'], k['hand'], p, b, r=.036, spread=sp, long=lo); S('hand_'+side, 'hide', put(f), 280, lambda P, N: -.0010*dents(P, 60, 4)+.0008*fbm(P, 60, 2), bone=f'p{side}3', dense=1.05, cell=.0032); S('nails_'+side, 'hoof', put(n), 84, bone=f'p{side}3', cell=.003, crumbs=12)
    toes, back = hoof(K); S('hoof', 'hoof', toes, 150, lambda P, N: -.0016*sum(np.exp(-((P[:, 1]-c+.004*noise(P, 22, 6))/w)**2) for c, w in ((.021, .0026), (.043, .0020)))+.0010*fbm(P*[1, .4, 1], 60, 2), bone='hl3', both=True, cell=.0032); S('spur', 'hoof', back, 40, bone='hl3', both=True, cell=.003, crumbs=12)
    # ---- wrapped shins and forearms: strips of cloth, wound round
    F_, A_ = K['fetlock'], K['hock']; coil = lambda a, b, n: lambda P, N: .0026*(wound(P, a, b, n) % 1)**.6+.0006*fbm(P, 80, 2)
    S('wrap_leg', 'cloth', limb([A_+(F_-A_)*.22, A_+(F_-A_)*.55, F_-[0, .004, 0]], [.0350, .0330, .0390], n=9), 104, coil(A_, F_, 5), bone='hl3', both=True, cell=.0032)
    for side, k, put in (('l', K, lambda q: q), ('r', KR, mirror)): E, W = k['elbow'], k['wrist']; m_ = arr([1 if side == 'l' else -1, 1, 1]); S('wrap_'+side, 'cloth', put(limb([E+(W-E)*.52, E+(W-E)*.78, W+(W-E)*.05], [.0485, .0420, .0385], n=9)), 104, coil(E*m_, W*m_, 7), bone=f'p{side}2', cell=.0034)
    # ---- collar and bell
    a = np.linspace(0, 2*np.pi, 16, endpoint=False); cx = unit(arr([0, .55, .84])); strip(s, 'collar', 'leather', around(body, (0, .775, .075), cx, a, .150, .006), cx, .040, .013, body, bone='chest')
    B0 = arr([.004, .632, .252]); S('bell', 'brass', bell(B0, 5), 190, lambda P, N: -.0050*dents(P, 15, 3)-.0010*dents(P, 50, 6)+.0026*(np.exp(-((P[:, 1]-B0[1]+.096)/.0035)**2)+np.exp(-((P[:, 1]-B0[1]+.040)/.0035)**2)), bone='x_bell', cell=.003, dense=1.25); S('loop', 'iron', melt(.002, ring(B0+[0, .010, 0], .0150, .0046, Z), ball(B0+[-.012, -.131, 0], (.017, .019, .017))), 70, bone='x_bell', cell=.0028, crumbs=12)
    # ---- the lid of a wok, and the strap that holds it
    S('lid', 'iron', lid(), 220, on_lid, bone='pl1', cell=.0032, hold=lambda P: step(.110, .134, np.linalg.norm(np.cross(P-LID_AT, LID_AX), axis=1)), dense=1.1); S('knob', 'wood', turned([(0, .048), (.011, .048), (.010, .062), (.020, .070), (.022, .082), (.014, .092), (0, .094)], LID_AT, LID_AX, round=.001), 70, bone='pl1', cell=.0028)
    n_ = unit(arr([-1.50, 1., 0])); a = np.linspace(0, 2*np.pi, 26, endpoint=False); strip(s, 'strap', 'leather', around(trunk(), (0, .672, 0), n_, a, .34, .005), n_, .030, .009, trunk(), bone='chest')       # from the neck down into the belt
    # ---- rope, skirt, apron
    a = .43+np.linspace(0, 2*np.pi, 25); rope = WAIST(a, .012)+Y*(.474-.012*np.cos(a))[:, None]; tw = lambda t_, b: .22*np.abs(np.sin(b*1.5+t_*150))-.08; s.sweep('rope', 'rope', rope, .0165, 5, 23, detail=tw, bone='hips')
    k0 = arr([.070, .470, .152]); S('knot', 'rope', melt(.004, ball(k0, (.026, .024, .019)), ring(k0+[.004, .0, .004], .017, .011, (.5, .5, .7))), 84, lambda P, N: .0024*np.abs(np.sin((P @ arr([260, 260, 90])))), bone='hips', cell=.003)
    for i, e in enumerate(([.022, -.120, .010], [-.012, -.090, .016])): s.sweep(f'rope{i}', 'rope', [k0, k0+arr(e)*.5+[.004, 0, .008], k0+e], [.0110, .0112, .0150], 5, 4, detail=tw, bone='x_apron')
    r = np.random.default_rng(8); teeth = r.uniform(.74, 1., 15); hem = lambda u: np.interp(u*14, np.arange(15), teeth)
    def round_(u, v): a = np.radians(20+320*u); w = WAIST(a, .015+.063*step(-.06, .42, v)+.026*v); return w+np.c_[np.zeros(len(u)),   .477-.185*v+.012*np.cos(a), -.012*v]
    s.cloth('skirt', 'leather', round_, (100, 30), 390, hem, folds=lambda u, v: .009*np.sin(u*2*np.pi*12+1.1*np.sin(v*3))*step(.05, .5, v), detail=lambda P, N: .0007*noise(P, 60, 2))
    e2 = r.uniform(.90, 1., 9); s.cloth('apron', 'apron', lambda u, v: np.c_[(u-.5)*(.176+.030*v), .477-.262*v-.010*np.cos((u-.5)*3), .146+.040*np.sin(np.minimum(v*1.4, 1)*1.6)-.090*(u-.5)**2*(1-.3*v)*4*.5], (34, 44), 180, lambda u: np.interp(u*8, np.arange(9), e2), folds=lambda u, v: .0055*np.sin(u*13+.8*np.sin(v*4))*step(.05, .6, v), detail=lambda P, N: .0006*noise(P, 70, 2))
    # ---- tail
    s.sweep('tail', 'hide', TAIL, [.026, .019, .0135, .0115, .0105], 6, 9, detail=lambda t_, a: .06*np.sin(t_*60)); e = TAIL[-1]; a = np.linspace(0, 2*np.pi, 6, endpoint=False); d = unit(TAIL[-1]-TAIL[-2]); u1 = unit(np.cross(d, X)); u2 = np.cross(d, u1); w = np.cos(a)[:, None]*u1+np.sin(a)[:, None]*u2; s.mane('tuft', 'hair', e-d*.010+w*.006, w*.42+d*.9, size=.0170, long=.105, fall=.35, wave=.14, sides=4, rows=5, flat=.6, seed=9, bone='tail2')
    weapon(s)

# ------------------------------------------------------------------ paint
PATCH = [((0, .84, -.06), .185), ((0, .915, .070), .135), ((-.235, .70, -.01), .125), ((.135, .60, -.07), .110), ((-.085, .625, .105), .085), ((.300, .555, -.03), .085), ((-.115, .47, -.05), .120), ((.150, .345, .05), .080), ((.085, .535, .110), .062), ((-.150, .20, -.06), .060), ((-.300, .50, .190), .055), ((.150, .300, -.05), .050)]
def black(P):
    """Its patches: above 0 = black. Large, laid by hand, each side different; the rim wanders a little."""
    f = np.max([1-np.linalg.norm((P-arr(c))/r, axis=1) for c, r in PATCH], 0)+.34*fbm(P, 9, 4)+.10*fbm(P, 38, 6); x, u, v = face(P).T; blaze = .004+.044*step(.140, .20, u); g = np.maximum((np.abs(x-.003)-blaze)*14, (.158+.5*np.abs(x)-u)*14)+.30*fbm(P, 16, 8)+.10*fbm(P, 60, 3); return f, np.minimum(g, (.205-u)*14+.3*fbm(P, 18, 2))
def paint(B):
    from coat import hexa, mix, ramp, ss, gold, leather, cloth, wood, iron, horn, hair, shut, SCAN; P = B.P*B.h; N = B.fine; n = B.n; x, u, v = face(P).T; ax = np.abs(x); on_face = B.on('head', 'jaw')
    f, g = black(P); dark = ss(-.025, .035, np.where(B.on('head'), g, f)); dark[B.on('jaw')] = 0; dark[B.on('hand_l')] = ss(.62, .70, B.fbm(12, 5, m=B.on('hand_l'))); dark[B.on('ear')] = np.where(P[B.on('ear'), 0] > 0, 1, ss(.4, .55, B.fbm(9, 3, m=B.on('ear')))); dark[B.on('tail')] = ss(.33, .28, P[B.on('tail'), 1]);
    def hide_(B, m):
        down = np.clip(-n[m, 1], 0, 1); hairs = B.P[m]*[210, 34, 210]; import paint as pt; s_ = pt.noise(hairs, 1, 4)-.5; soft = B.fbm(8, 5, m=m)-.5; sl = np.clip(B.slope[m], -1, 1); v_ = .62+.50*soft+.16*s_+.30*sl+.10*n[m, 1]-.24*down+.16*(B.wide[m]-.6); w = np.zeros((len(P), 3)); w[m] = ramp(v_, '#7a5648', '#c09a7c', '#ecdcbc', '#fff7e2'); w = B.strokes(w, .010, 3., .5, seed=3, mask=m)[m]
        w = mix(w, hexa('#b9785f'), .50*ss(.35, .9, down)+.35*B.hollow[m]); w = mix(w, hexa('#8d6a4a'), .45*ss(.55, .74, B.fbm(13, 17, m=m))*ss(.45, .1, P[m, 1]))   # warm in the shade, dusty at the shins
        v_ = .30+.42*soft+.18*s_+.42*sl+.16*n[m, 1]+.10*(B.wide[m]-.6); b = np.zeros((len(P), 3)); b[m] = ramp(v_, '#0c090d', '#221a1f', '#463a3c', '#8d7a70'); b = B.strokes(b, .010, 3., .5, seed=8, mask=m)[m]; return mix(w, b, dark[m])*shut(B, m, .36)
    def steel(B, m): r = B.scan(f'{SCAN}/rust.jpg', .22, 8, m=m); v_ = .42+.6*(B.fbm(12, 6, m=m)-.5)+.16*r+.40*B.slope[m]; c = ramp(v_, '#2b2c31', '#5a5d64', '#8d9299', '#cbd0d2'); return mix(c, ramp(.5+.4*r, '#3c1d12', '#7a4020', '#b0713a'), .55*ss(.56, .72, B.fbm(17, 9, m=m)+.10*r))*shut(B, m, .3)
    def bamboo(B, m): k = (P[m]-GRIP) @ UP; v_ = .52+.6*(B.fbm(11, 2, m=m)-.5)+.25*B.slope[m]+.05*np.sin(np.arctan2((P[m]-GRIP) @ FLAT, (P[m]-GRIP) @ OUT)*7+k*30); c = ramp(v_, '#4a3412', '#8f6a26', '#c79f48', '#f0d890'); d = np.min([np.abs(k-q) for q in (-.38, -.20, .02, .22, .37)], 0); c = mix(c, hexa('#3a2410'), .8*ss(.0055, .0022, np.abs(d-.004))); return mix(c, hexa('#f3e2a6'), .5*ss(.006, .002, np.abs(d-.013)))*shut(B, m, .3)
    def rope(B, m): return ramp(.46+.75*B.slope[m]+.5*(B.fbm(30, 3, m=m)-.5)-.35*B.hollow[m], '#3a2616', '#7d5c36', '#b8935c', '#ead09a')*shut(B, m, .35)
    def gem(B, m):
        """Ember: bright round a narrow pupil that stands upright, red to the corners, black where the lids are. No white."""
        q = half(P[m])-EC; s_, t_ = q @ EL/ES[0], q @ EU/ES[1]; w = unit(X-EN*(X @ EN)); a = np.abs(q @ w-(EL @ w)*.05*ES[0])/HS; e = np.hypot(s_*.94, t_); c = ramp(1.02-a/.030+.22*(B.fbm(60, 3, m=m)-.5), '#b01604', '#f4300a', '#ff5212', '#ffa034'); c = mix(c, hexa('#4a0603'), ss(.88, 1.04, e)); return mix(c, hexa('#0a0304'), ss(.0040, .0028, a+.0016*np.abs(t_)))
    def horn_(B, m): t_ = hornt[m]; v_ = .20+.50*t_+.55*(B.fbm(14, 6, m=m)-.5)+.40*B.slope[m]+.30*(B.fbm(40, 2, 3, m=m)-.5); return mix(ramp(v_, '#e2cfa4', '#a98f70', '#57463d', '#1c1516'), hexa('#2a1c18'), .55*B.hollow[m])*shut(B, m, .3)
    # the horns: pale at the root, dark at the point
    far = np.linalg.norm(P*[1, 0, 0]+[0, 0, 0], axis=1); hornt = ss(.27, .10, far)*.8+.1; hornt = np.where((P[:, 0] > 0) & (P[:, 1] > .99), hornt*ss(1.10, .99, P[:, 1]), hornt)
    C = B.base(hide=hide_, steel=steel, bamboo=bamboo, rope=rope, gem=gem, horn=horn_, hoof=lambda B, m: horn(B, m, np.full(len(P), .45), ('#0f0c0e', '#2c2322', '#574740', '#9c8672')), tooth=lambda B, m: ramp(.50+.8*(B.fbm(30, 3, m=m)-.5)+.45*B.slope[m]-.4*B.hollow[m], '#4a321d', '#a8895a', '#e0ca96', '#f5eaca'),
               brass=dict(like='gold', cols=('#3d2210', '#8c5c20', '#cf9a3a', '#ffe7a0')), cloth=dict(cols=('#4a3524', '#8a6d49', '#b89a6c', '#e6d0a2')), apron=dict(like='cloth', cols=('#0f1830', '#22375f', '#446694', '#9db4c8')), leather=dict(cols=('#1c0f0c', '#432419', '#74432a', '#b07a4c')), cord=dict(like='cloth', cols=('#4a0c10', '#9c1c1c', '#d23a2a', '#f58a60')),
               tassel=dict(like='hair', cols=('#3c0a10', '#8f1a1a', '#d0392a', '#ff8f62'), way=-UP, fine=260), hair=dict(cols=('#0f0b0e', '#2a2023', '#54443f', '#a08a72'), fine=300), wood=dict(cols=('#2a120c', '#5a2a1a', '#8c4a2c', '#c58452')), iron=dict(cols=('#17161a', '#37363a', '#63605f', '#a49c90')), seed=3)
    # ---- the muzzle: pink, wet, freckled grey; the mouth a dark line that hangs at the corners
    m = B.on('head', 'jaw'); wob = .010*(B.fbm(22, 4, m=m)-.5); k = np.where(B.on('jaw')[m], ss(.165, .215, u[m]+wob), ss(.196, .222, u[m]+wob)); pink = ramp(.52+.7*(B.fbm(15, 5, m=m)-.5)+.35*B.slope[m]-.20*np.clip(-n[m, 1], 0, 1), '#5a3a40', '#a0706c', '#cd9d92', '#f3cfc0'); pink = mix(pink, hexa('#6e565a'), .66*ss(.54, .66, B.fbm(34, 12, 2, m=m))); C[m] = mix(C[m], pink*shut(B, m, .3), k)
    # ---- inside the mouth: dark; the gum a red line at the root of the teeth
    m = B.on('head'); q = v[m]-LIP(x[m]); C[m] = mix(C[m], hexa('#1c070a'), ss(.0035, -.0005, q)*ss(.165, .180, u[m])); m = B.on('jaw'); up = ss(.35, .75, n[m] @ HN); r_ = ss(.262, .285, u[m]+.024*(x[m]/.05)**2+.002); C[m] = mix(C[m], hexa('#1c070a'), .95*up*(1-r_)*ss(.16, .18, u[m])); C[m] = mix(C[m], hexa('#5e1c20'), .22*up*r_); m = B.on('teeth'); C[m] = mix(C[m], hexa('#4c1a14'), .75*ss(-.090, -.102, v[m]))
    # ---- the nostrils: black holes with a raised, raw rim
    m = B.on('head'); d, w, _ = lines_near([arr([h(*p) for p in NOSE])], [[.0124, .0208, .0152]])(half(P[m])); q = d/w; C[m] = mix(C[m], hexa('#14070a'), .97*ss(1.10, .90, q)); C[m] = mix(C[m], hexa('#e0a294'), .55*ss(1.45, 1.25, q)*ss(1.06, 1.18, q))
    # ---- round the eyes: black, deep; a thin line of ember where the lower lid catches the light of the eye; the ridge of the brow is rubbed grey, the folds are black
    q = half(P[m])-EC; s_, t_ = q @ EL/HS, q @ EU/HS; d = np.hypot(np.maximum(np.abs(s_)-.026, 0), t_+.002); C[m] = mix(C[m], hexa('#0b0507'), .96*ss(.034, .022, d)); a = np.abs(half(P[m]) @ X); rim = ss(.0030, .0012, np.abs(t_+.0158))*ss(.034, .024, np.abs(s_)); C[m] = mix(C[m], hexa('#ff4a12'), .85*rim); glow = .95*ss(.0060, .0030, np.abs(t_+.0158))*ss(.036, .026, np.abs(s_))
    d, w, _ = lines_near([arr([h(*p) for p in BROW])], [[.0120, .0165, .0180, .0165, .0110]])(half(P[m])); top = ss(.55, .95, n[m] @ unit(HN-HL*.35))*ss(1.25, 1.02, d/w); C[m] = mix(C[m], ramp(.45+.9*(B.fbm(30, 4, m=m)-.5)+.3*B.slope[m], '#241c20', '#54474a', '#94827c'), .62*top)
    xx, uu = x[m], u[m]; fold = np.max([k*np.exp(-((xx-c-.05*(uu-q)*np.sign(c))/(w*.85))**2)*ss(q-.052, q-.034, uu)*ss(q+.032, q+.014, uu) for c, q, w, k in FROWN], 0)*ss(-.04, -.015, v[m]); C[m] = mix(C[m], hexa('#080406'), .95*fold); wr = np.max([np.exp(-((uu-.9*np.abs(xx)-c)/.0026)**2) for c in (.176, .192)], 0)*ss(.050, .030, np.abs(xx))*ss(-.045, -.02, v[m]); C[m] = mix(C[m], hexa('#5a3436'), .55*wr)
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
    B.shine[B.on('brass')] = .65; B.shine[B.on('steel')] = .45; m = B.on('blade'); B.shine[m] = np.where((P[m]-HEAD) @ OUT > .14, .85, .30); B.shine[B.on('iron')] = .30; m = B.on('head'); B.shine[m] = .55*ss(.225, .25, u[m]); B.shine[B.on('gem')] = .8; B.glow[B.on('head')] = glow; B.glow[B.on('gem')] = 1.; return B.lit(C)
