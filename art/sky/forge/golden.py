#!/usr/bin/env python3
"""GOLDEN: the celestial figure of the ultimate Summon Enlightenment, all of it our own work: no generator, no library part, no outside picture.
A calm golden Buddha on a lotus after the general tradition of thousand-armed temple sculpture (nobody's film or game figure), one arm to be drawn
a hundred times, and one open hand for the strike from above. Three packs, one picture.
    /home/user/tools/paintenv/bin/python art/sky/forge/golden.py [shape|paint|pack|clay ...]       no word = shape, paint and pack
    GOLDEN_ONLY=head,arm ... golden.py shape clay                                                   only those groups, to look at the clay
    NODE_PATH=/opt/node22/lib/node_modules node art/sky/forge/golden_see.cjs <folder for the pictures>
  golden_body.pack   1 high, y 0 = underside of the lotus, looks to +z. ranges: near, light, light. Bones: root head al1 al2 al3 ar1 ar2 ar3 x_halo
  golden_arm.pack    shoulder at 0, along +y, palm to +z, 1 long. Same three ranges. No bones (one, at 0)
  golden_palm.pack   a RIGHT hand: palm to -y, fingers to +z, longest side 1, 0 = middle of the palm on its skin. Same three ranges
The arm is a LEFT one: draw the half of the wheel at the figure's right (x below 0) with a mirrored copy (x of places and normals negated, the order of the
corners turned round); golden_see.cjs shows how.
The format is that of ../beasts/kit.py (EIB2), read with readPack of web/sky/echo/beasts.js. Every pack holds the same picture, byte for byte
(`paint` in its words is the name of it), so whoever loads more than one uploads it once."""
import os, sys, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from solid import *
SEED, CELL, SIZE = 3, .0034, 1024
WORK = os.environ.get('GOLDEN_WORK') or os.path.join(os.environ.get('FORGE_OUT') or __import__('tempfile').gettempdir(), 'golden'); ONLY = [x for x in os.environ.get('GOLDEN_ONLY', '').split(',') if x]
AT = dict(arm=arr([1.25, 0, 0]), palm=arr([-1.9, .2, 0]), lite_arm=arr([1.25, 0, 1.5]), lite_palm=arr([-1.9, .2, 1.5]))   # where each lies while it is made
X, Y, Z = np.eye(3)
smooth = lambda a, b, x: step(a, b, x); bump = lambda q, at, r: np.exp(-(((q-arr(at))/arr(r))**2).sum(1))
# ================================================================== the head, in its own measure: 1 = chin to top of the skull, z = to the nose
HC, HH, HT = arr([0, .762, .014]), .206, spin(X, 8)                                              # it bows a little: whoever looks up meets the face
to_head = lambda P: (P-HC) @ HT/HH
from_head = lambda q: arr(q)*HH @ HT.T+HC
LID = [(.062, -.030), (.105, -.052), (.160, -.061), (.220, -.048), (.284, -.012)]               # the edge of the upper lid: a soft bow downward
LOW = [(.062, -.030), (.110, -.076), (.162, -.090), (.220, -.072), (.284, -.012)]
CREASE = [(.056, -.004), (.105, .026), (.162, .034), (.226, .022), (.292, .002)]
BROW = [(.040, .080), (.082, .140), (.150, .172), (.235, .152), (.312, .080)]
LIPS = [(0, -.268), (.028, -.262), (.062, -.268), (.098, -.258), (.126, -.240)]
line = lambda pts, n=40: smooth_line(arr(pts), n)
def near_line(q, pts, end=1e9):
    """How far a place of the face is from a line of it, seen from the front; and whether it lies above it."""
    L = line(pts); p = np.c_[np.abs(q[:, 0]), q[:, 1]]; d = Tree(np.concatenate([L[:-1]+(L[1:]-L[:-1])*t for t in np.linspace(0, 1, 12)])).query(p)[0]; return d, p[:, 1]-np.interp(p[:, 0], L[:, 0], L[:, 1])
def face_clay():
    b = lambda at, r: both(ball(at, r), .02) if at[0] else ball(at, r)
    o = [ball((0, .10, -.05), (.365, .40, .44)), ball((0, -.10, .06), (.312, .36, .325)), limb([(0, -.14, .10), (0, -.30, .125), (0, -.375, .165)], [.27, .215, .135]), b((.165, -.185, .215), (.140, .150, .130))]
    m = melt(.12, *o)
    nose = melt(.022, limb([(0, .10, .352), (0, .0, .392), (0, -.10, .452), (0, -.138, .462)], [.026, .029, .034, .040], n=12), both(ball((.041, -.143, .415), (.033, .029, .040)), .01))
    m = melt(.05, m, nose)
    lid = both(ball((.163, -.030, .268), (.128, .078, .108), [(1, .06, -.30), (0, 1, 0), (.30, 0, 1)]), .001); m = melt(.022, m, lid)
    lips = melt(.012, limb([(-.118, -.244, .340), (-.045, -.240, .399), (0, -.250, .408), (.045, -.240, .399), (.118, -.244, .340)], [.011, .022, .021, .022, .011], n=13), limb([(-.098, -.262, .350), (0, -.292, .392), (.098, -.262, .350)], [.011, .0255, .011], n=11))
    m = melt(.030, m, lips, ball((0, -.385, .268), (.105, .085, .066)))
    def f(q):                                                                                     # hollows: under the brow, beside the mouth, under the lip, between nose and lip
        a = q*[1, 1, 1]; a[:, 0] = np.abs(a[:, 0]); front = step(.05, .2, q[:, 2]); d = m(q)
        h = .030*bump(a[:, :2], (.165, .068), (.10, .034))+.022*bump(a[:, :2], (.066, .012), (.026, .045))+.012*bump(a[:, :2], (.140, -.246), (.022, .026))+.016*bump(a[:, :2], (0, -.345), (.075, .024))+.009*bump(a[:, :2], (0, -.198), (.017, .026))+.010*bump(a[:, :2], (.10, -.150), (.02, .05))
        bd, up = near_line(q, BROW); h = h-.012*np.exp(-(bd/.026)**2)*np.where(up < 0, np.exp(-(up/.02)**2), 1)
        return d+h*front
    return Solid(f, m.lo-.02, m.hi+.02)
def face_lines(q):
    """The fine lines of the face, only on the fine copy and in the paint: raised above 0."""
    front = step(.08, .2, q[:, 2]); d1, up1 = near_line(q, LID); d3, _ = near_line(q, CREASE); d4, _ = near_line(q, LIPS); slit = open_eye(q)
    return front*(-.003*slit+.007*np.exp(-(d1/.012)**2)*(up1 > 0)-.010*np.exp(-(d3/.008)**2)-.014*np.exp(-(d4/.0085)**2))
def open_eye(q):
    a, b = line(LID), line(LOW); x = np.abs(q[:, 0]); hi, lo = np.interp(x, a[:, 0], a[:, 1]), np.interp(x, b[:, 0], b[:, 1]); return step(-.011, .011, hi-q[:, 1])*step(-.011, .011, q[:, 1]-lo)*(x > .062)*(x < .280)*(q[:, 2] > .1)
hairline = lambda q: q[:, 1]-(.045+.72*q[:, 2])-.03*step(.2, .36, np.abs(q[:, 0]))*(q[:, 2] > 0)    # above 0: hair
HALO, HR = arr([0, .815, -.090]), .196
KNOT = arr([0, .60, -.10])
def hair_clay():
    cap = ball((0, .115, -.055), (.402, .432, .472)); head = Solid(lambda q: np.maximum(cap(q), -hairline(q)*.8)+.006, cap.lo, cap.hi)
    head = Solid(lambda q: (lambda x, y: np.maximum(x, y)+np.maximum(.035-np.abs(x-y), 0)**2/.14)(cap(q), -hairline(q)*.8), cap.lo, cap.hi)
    knot = melt(.03, ball(KNOT+[0, .045, 0], (.170, .175, .170)), ball(KNOT+[0, .20, 0], (.085, .09, .085)), limb([(0, .46, -.09), KNOT], [.13, .12], n=3)); return melt(.02, head, knot)
def hair_lines(q):
    """Locks that all run up to the knot, and go round in the knot."""
    c = arr([0, .50, -.09]); d = q-c; a = np.arctan2(d[:, 0], d[:, 2]); up = q[:, 1] > .49; s = np.abs(np.sin(a*11+.35*np.sin(q[:, 1]*9))); k = np.abs(np.sin(a*6+(q[:, 1]-.49)*5)); return np.where(up, .013*(k**.6-.6), .011*(s**.6-.6))
def nape_clay():
    """The back of the head below the hair, down into the neck: the face stops behind the ears."""
    m = melt(.10, ball((0, .10, -.05), (.360, .394, .432)), limb([(0, -.08, -.11), (0, -.38, -.030), (0, -.60, -.020), (0, -.80, -.030)], [.245, .228, .212, .200], n=12)); return Solid(lambda q: np.maximum.reduce([m(q), hairline(q)-.07, q[:, 2]+.03, -.74-q[:, 1]]), m.lo, m.hi)
def ear_clay():
    c = lambda x, y, z: arr([x, y, z]); t = [(1, 0, .55), (0, 1, 0), (-.55, 0, 1)]
    shell = melt(.02, ball((.375, .0, -.035), (.030, .125, .085), t), limb([(.372, -.05, .0), (.374, -.19, .015), (.360, -.330, .022)], [.050, .046, .056], .60, (1, 0, .25), 9))
    rim = limb([(.372, -.035, .055), (.392, .07, .052), (.405, .122, -.02), (.402, .06, -.10), (.392, -.05, -.095), (.385, -.17, -.030)], [.014, .017, .019, .018, .016, .012], n=22)
    return melt(.012, cut(shell, ball((.425, -.005, -.018), (.034, .085, .05), t), .012), rim, ball((.392, -.02, .035), (.016, .024, .016)))
roomy = lambda S, k=.02: Solid(lambda P: S(P), S.lo-k, S.hi+k)                                       # else a finger tip is cut off flat at the edge of its box
head_solid = lambda S: moved(S, HC, HT, HH)
def face_mesh():
    """The light face is not reduced but woven: its rows lie on the brow, the lids, the mouth, so few triangles hold the expression, and it is one piece on the picture."""
    S = face_clay(); O = arr([0, -.20, .02]); half = arr([0, 2.2, 4.6, 7.2, 10, 13, 16.5, 20, 23.5, 27, 30.5, 34, 38, 43, 50, 60, 74, 92, 112]); ph = np.radians(np.r_[-half[:0:-1], half]); th = np.radians(np.linspace(84, -84, 700)); A, B = np.meshgrid(ph, th, indexing='ij'); D = np.stack([np.sin(A)*np.cos(B), np.sin(B), np.cos(A)*np.cos(B)], -1).reshape(-1, 3); r = np.full(len(D), .75)
    for _ in range(26): r = r-np.clip(S(O+D*r[:, None]), -.2, .2)*.75
    P = (O+D*r[:, None]).reshape(*A.shape, 3); x, y = np.abs(P[..., 0]), P[..., 1]; far = lambda L, end: (lambda l: np.interp(x, np.r_[l[:, 0], .36], np.r_[l[:, 1], end]))(line(L))
    lips, lid, low = far(LIPS, -.235), far(LID, .010), far(LOW, -.010); K = [(y-(.045+.72*P[..., 2])-.055, 0), (y-far(BROW, .07)-.030, 3), (y-far(BROW, .07), 2), (y-far(BROW, .07)+.032, 2), (y-far(CREASE, .0)-.004, 2), (y-lid, 3), (y-low, 2), (y-low+.045, 2), (y+.135, 2), (y+.172, 1), (y+.200, 1), (y-lips-.034, 1), (y-lips, 2), (y-lips+.050, 2), (y+.352, 1), (y+.40, 2)]
    rows = [arr([th[np.argmax(k[i] < 0)] for i in range(len(ph))]) for k, _ in K]; calm = lambda r, n=2: r if not n else calm(np.convolve(np.pad(r, 1, 'edge'), [.25, .5, .25], 'valid'), n-1); rows = [r if i < 8 else calm(r, 9 if i > 13 else 2) for i, r in enumerate(rows)]; T = [rows[0]]
    for a, b, (_, n) in zip(rows[:-1], rows[1:], K[1:]): b = np.minimum(b, a-.004*n); T += [a+(b-a)*t for t in np.linspace(0, 1, n+1)[1:]]
    for t in (.16, .34, .55, .78, 1.): T.append(rows[-1]+(np.radians(-78)-rows[-1])*t)
    T = np.stack(T, 1); Q = np.stack([np.stack([np.interp(-T[i], -th, P[i, :, k]) for k in range(3)], -1) for i in range(len(ph))]); Q[[0, -1]] = Q[[0, -1]]*[.84, 1, 1]; g = np.r_[0, np.cumsum(np.diff(ph))]-ph.max(); U = np.stack([np.sign(g)[:, None]*np.abs(g)[:, None]*.40*np.clip(np.cos(T*.8), .3, 1), T*.45], -1)*HH; V, F, C = grid(from_head(Q), U, half=len(ph)//2); G = solid_out((V, F, C), lambda q: np.broadcast_to(HC, q.shape)); return G
# ================================================================== a graceful open hand, 1 = wrist to finger tip, fingers +y, palm +z, thumb to -x
CURL = (-.04, .14, .24, .08)
def fingers(curl=CURL, splay=1., thumb=0., close=0.):
    """Every finger as a line with its thickness: long, tapering, each bent a little more than the one before."""
    F = []
    for x, y, L, r, a, k in zip((-.150, -.051, .051, .146), (.440, .470, .455, .405), (.500, .560, .515, .405), (.0455, .0475, .0455, .040), (-.13, -.030, .070, .200), curl):
        a = a*splay; p = [arr([x*(1-.10*close), y-.07, .004])]; b = 0; d0 = arr([np.sin(a), np.cos(a), 0]); p.append(p[0]+d0*.07)
        for m, w in ((.46, .5), (.31, 1.), (.23, .9)): b += k*w; p.append(p[-1]+(d0*np.cos(b)+Z*np.sin(b))*L*m)
        p.append(p[-1]+unit(p[-1]-p[-2])*L*.045); F.append((arr(p), arr([r*1.08, r*1.08, r*1.0, r*.92, r*.66, r*.30])))
    q = [(-.085, .10, .026), (-.195, .245, .064), (-.262, .385, .080+.05*thumb), (-.279, .535, .063+.09*thumb), (-.279, .562, .062+.095*thumb)]; F.append((arr([arr(p)*[1-.35*close, 1, 1] for p in q]), arr([.066, .058, .050, .035, .016]))); return F
def fair_hand(curl=CURL, splay=1., thumb=0., close=0.):
    hy = melt(.05, limb([(0, -.20 if not close else .0, 0), (0, -.03 if not close else .05, 0), (0, .16, -.004), (0, .33, -.004), (0, .43, -.004)], [.100, .096, .155, .196, .188], .43, Z, 26), ball((-.120, .205, .040), (.080, .150, .068), [(1, .35, 0), (-.35, 1, 0), (0, 0, 1)]), ball((.128, .20, .026), (.060, .165, .056)), limb([(-.145, .425, .022), (0, .455, .024), (.145, .410, .022)], [.054, .057, .050], n=9))
    hy = Solid((lambda g: lambda P: g(P)+.030*np.exp(-((P-[.02, .29, .10])/[.075, .11, .09])**2 @ np.ones(3)))(hy), hy.lo, hy.hi)                  # the cup of the palm
    return melt(.045, hy, melt(.010, *[limb(p, r_, n=18) for p, r_ in fingers(curl, splay, thumb, close)]))
ARM = [(0, .0, 0), (.036, .17, -.014), (.066, .385, -.040), (.040, .58, -.010), (.004, .765, .0)]; ARMR = [.041, .046, .035, .036, .0245]; on_arm = lambda *y: arr([(lambda c: [np.interp(v, c[:, 1], c[:, i]) for i in range(3)])(smooth_line(ARM, 200)) for v in y])
ARM_T = spin(X, -5) @ spin(Z, -3); HAND_L = .218; HAND_AT = arr([.003, .772, .0]); PALM_L = .42
def arm_clay():
    hand = moved(fair_hand(), HAND_AT, ARM_T, HAND_L); body = melt(.02, limb(ARM, ARMR, n=22), ball(on_arm(.50)[0], (.026, .075, .030)), ball((0, .012, 0), .038)); return melt(.018, body, hand)
PALM_HOW = ((.02, .07, .10, .05), 1.25, -.2, 0.); PRAY_HOW = ((-.02, .0, .02, .0), .10, -.3, 1.)
def palm_clay(): return moved(melt(.03, fair_hand(*PALM_HOW), limb([(0, -.42, -.01), (0, -.12, 0)], [.122, .098], .88, Z, 9)), (0, 0, 0), None, PALM_L)
# ================================================================== the body
TOP = .170                                                                                        # the seat of the lotus
SH, EL, WR = arr([.166, .545, -.016]), arr([.232, .372, .020]), arr([.024, .438, .156]); PRAY, PRAY_AT = .150, arr([.0185, .440, .160])
def torso_clay():
    return melt(.035, limb([(0, .22, -.03), (0, .33, -.016), (0, .45, -.012), (0, .525, -.02)], [.112, .100, .124, .104], .74, Z, 14), limb([(-.140, .548, -.020), (0, .572, -.022), (.140, .548, -.020)], [.050, .054, .050], n=7), both(ball((.060, .478, .052), (.066, .050, .034)), .02), ball((0, .345, .050), (.075, .062, .040)), limb([(0, .55, -.018), (0, .60, -.014), (0, .68, .004)], [.056, .047, .046], n=7), both(ball((.155, .548, -.018), (.050, .050, .048)), .001))
def sash_way(P): return P[:, 0]-(.135-.10*(.60-P[:, 1])*(P[:, 1] < .60)-.10*np.maximum(.60-P[:, 1], 0)*(P[:, 2] < 0))   # the folded end of the robe that lies over its left shoulder
def fold(x, sharp=1.5): s = np.abs(np.sin(x*np.pi)); return s**(1/sharp)                          # broad soft backs, narrow valleys: 0 in the valley
neckline = lambda P: (P[:, 1]-(.572+.86*P[:, 0]+1.1*P[:, 0]**2))*.76                             # below 0: under the robe that comes from its left shoulder
def robe_folds(P, N=None):
    Q = arr([.205, .640]); d = P[:, :2]-Q; r = np.hypot(*d.T); a = np.arctan2(-d[:, 1], -d[:, 0]); s = step(-.004, -.030, neckline(P)); return (fold((p := a*6.6+.55*np.sin(r*9)+.32*np.sin(a*5+1+r*6)+np.where(P[:, 2] < 0, .5, 0)), 1.45)-.62)*.0078*(.68+.32*np.cos(p*2*np.pi/3))*s*step(.03, .12, r)
def legs_clay():
    leg = lambda: melt(.04, limb([(.070, .235, -.035), (.180, .238, .050), (.258, .222, .108)], [.080, .072, .054], n=9), limb([(.270, .212, .105), (.160, .212, .185), (.0, .212, .205)], [.054, .050, .046], n=9), ball((.274, .214, .100), (.050, .045, .054)))
    m = melt(.05, both(leg(), .05), ball((0, .245, -.045), (.150, .085, .115)), ball((0, .222, .10), (.18, .040, .11)))
    flare = melt(.03, limb([(-.285, .178, .10), (-.17, .176, .20), (0, .175, .235), (.17, .176, .20), (.285, .178, .10)], [.030, .034, .034, .034, .030], .7, Y, 17), limb([(-.285, .178, .10), (-.22, .178, -.06), (0, .178, -.15), (.22, .178, -.06), (.285, .178, .10)], [.030]*5, .7, Y, 17))
    m = melt(.03, m, flare); return keep(m, box((0, .3, 0), (.6, .3-.168+.0, .6), .004), .008)
def leg_folds(P, N=None):
    x = np.abs(P[:, 0]); r = np.sqrt((P[:, 0]*.62)**2+((P[:, 1]-.36)*1.25)**2+((P[:, 2]-.02)*.55)**2); a = np.arctan2(P[:, 2]-.02, x-.24); knee = step(.20, .28, x); u = r*27+.35*np.sin(r*40+x*7)+.25*np.sin(x*13); v = a*3.0+P[:, 1]*13+.3*np.sin(P[:, 1]*31); front = (fold(u, 1.45)-.6)*(.66+.34*np.cos(u*2*np.pi/3)); side = (fold(v, 1.45)-.6)*(.6+.4*np.cos(v*2*np.pi/3)); return (front*(1-knee)+side*knee*step(.33, .24, x))*.0100
MOUTH, FORE = (EL+WR)/2, unit(WR-EL)                                                              # where the forearm comes out of the sleeve, and which way
def sleeve_clay(mouth=True):
    m = melt(.03, limb([SH+[-.03, .012, 0], SH+[.012, .002, 0], EL+[.010, .0, 0], MOUTH+[.01, -.006, 0]], [.052, .056, .056, .045], n=17), limb([EL+[.012, -.01, .0], (.215, .300, .055), (.206, .262, .080)], [.047, .046, .042], .92, (1, 0, .3), 9), limb([MOUTH+[.01, -.02, 0], (.160, .32, .085), (.176, .268, .092)], [.041, .038, .034], .80, (1, 0, .6), 9))
    if not mouth: return m
    m = melt(.012, m, limb([MOUTH-FORE*.02, MOUTH+FORE*.05], [.044, .053], n=5)); m = keep(m, Solid(lambda P: (P-MOUTH) @ FORE-.026, m.lo, m.hi), .004); return cut(m, limb([MOUTH-FORE*.012, MOUTH+FORE*.09], [.034, .050], n=5), .003)      # an open end, so the arm comes out of the cloth and not through it
def sleeve_folds(P, N=None):
    u = unit(EL-SH); d = P-SH; t = d @ u; a = np.arctan2(d @ unit(np.cross(u, Z)), d @ Z); return (fold(a*2.3+t*13+.4*np.sin(t*30), 1.5)-.6)*.0062*step(.0, .06, t)
# ------------------------------------------------------------------ rows of points: rings, tubes, leaves, all with their own place on the picture
def grid(P, U, wrap=False, turn=False, half=0):
    """P: n x m places, U: n x m (or n x m+1 when it goes round) places on the picture -> V, F, uv for every corner."""
    n, m = P.shape[:2]; F, C = [], []; J = m if wrap else m-1; U = arr(U)
    for i in range(n-1):
        for j in range(J):
            a, b, c, d = (i, j), (i+1, j), (i+1, j+1), (i, j+1)
            for t in ((a, b, d), (b, c, d)) if i < half else ((a, b, c), (a, c, d)): F.append([p[0]*m+p[1] % m for p in t]); C.append([U[p] for p in t])
    F, C = np.array(F), np.array(C); return (P.reshape(-1, 3), F[:, ::-1], C[:, ::-1]) if turn else (P.reshape(-1, 3), F, C)
def join(*G):
    V, F, C, n, x = [], [], [], 0, 0.
    for v, f, c in G: V.append(v); F.append(f+n); c = c-c.reshape(-1, 2).min(0); C.append(c+[x, 0]); x += np.ptp(c.reshape(-1, 2)[:, 0])+.02; n += len(v)
    return np.concatenate(V), np.concatenate(F), np.concatenate(C)
def solid_out(G, mid=None):
    """The skin looks outward, seen from its middle."""
    V, F, C = G; n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V[F].mean(1)-(V.mean(0) if mid is None else mid(V[F].mean(1))); return G if (n*c).sum() > 0 else (V, F[:, ::-1], C[:, ::-1])
def band(at, R, rx, rz, profile, n, raised=None, fine=False):
    """A ring that goes round an egg-shaped arm or head: profile = [(out, up), ...] from below to above. R: rows = its own x, y (axis), z."""
    p = arr(profile)
    if fine: t = np.linspace(0, len(p)-1, 40); p = np.c_[[np.interp(t, np.arange(len(p)), p[:, i]) for i in (0, 1)]].T
    N = n*(16 if fine else 1); a = np.arange(N+1)*2*np.pi/N; o = p[:, 0][:, None]+(raised(a[None], p[:, 1][:, None]) if fine and raised else 0); l = np.broadcast_to(p[:, 1][:, None], o.shape)
    if np.ndim(o) == 1 or o.shape[1] == 1: o = np.broadcast_to(o, (len(p), N+1)); l = np.broadcast_to(p[:, 1][:, None], o.shape)
    W = np.stack([(rx+o)*np.cos(a), l, (rz+o)*np.sin(a)], -1) @ arr(R)+arr(at); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; U = np.stack(np.broadcast_arrays(a[None]*(rx+rz)/2, s[:, None]), -1)
    A = arr(R)[1]; c = lambda q: arr(at)+((q-arr(at)) @ A)[:, None]*A; return solid_out(grid(W[:, :-1], U, True), c)
def tube(path, rx, rz=None, sides=4, up=Z, tip=0., root=False, spinby=.5, uvk=1.):
    """Rows round a line, for the light copies: rx to its side, rz in the direction `up`; closed with a point at the end (and at the root)."""
    C = arr(path); n = len(C); rx = np.broadcast_to(arr(rx), n); rz = rx if rz is None else np.broadcast_to(arr(rz), n); T = unit(np.gradient(C, axis=0)); a = (np.arange(sides)+spinby)*2*np.pi/sides; W = []
    for i in range(n): w = unit(arr(up)-T[i]*(T[i] @ arr(up))); o = np.cross(w, T[i]); W.append(C[i]+np.cos(a)[:, None]*o*rx[i]+np.sin(a)[:, None]*w*rz[i])
    if tip is not None: W.append(np.broadcast_to(C[-1]+T[-1]*tip, (sides, 3)))
    if root: W.insert(0, np.broadcast_to(C[0], (sides, 3)))
    W = arr(W); m = W.mean(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(m, axis=0), axis=1)+1e-4)]; r = np.linalg.norm(W-np.roll(W, 1, 1), axis=2).mean(1); r = np.maximum(r, r.max()*.35); U = np.stack([(np.arange(sides+1)[None]-sides/2)*r[:, None], np.broadcast_to(s[:, None], (len(W), sides+1))], -1)*uvk; V, F, c = grid(W, U, True)
    k = lambda q: C[np.argmin(np.linalg.norm(q[:, None]-C[None], axis=2), 1)]; V, F, c = solid_out((V, F, c), k); g = np.linalg.norm(np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]), axis=1) > 1e-10; F, c = F[g], c[g]; key = np.unique(np.round(V*1e6).astype(int), axis=0, return_index=True, return_inverse=True); return V[key[1]], key[2].ravel()[F], c
def leaf(f, nu=4, nv=4, thick=.004, back=True, raised=None):
    """A petal: f(u -1..1, v 0..1) -> places. Its front, and its back `thick` behind it, sewn along the rim. Light and fine copy at once."""
    def make(nu, nv, fine):
        u, v = np.linspace(-1, 1, nu+1), np.linspace(0, 1, nv+1)**(1 if fine else .74); A, B = np.meshgrid(u, v, indexing='ij'); g = lambda a, b: f(a.ravel(), np.clip(b.ravel(), 0, 1)).reshape(*a.shape, 3); P = g(A, B); e = 1e-3; n = unit(np.cross(g(A+e, B)-g(A-e, B), g(A, B+e)-g(A, B-e)))
        if fine and raised is not None: P = P+n*raised(A, B)[..., None]
        w = np.linalg.norm(P[-1]-P[0], axis=1).max()*.5; L = np.linalg.norm(np.diff(P[nu//2], axis=0), axis=1).sum(); w = max(w, np.linalg.norm(np.diff(P, axis=0), axis=2).sum(0).max()/2); wide = np.linalg.norm(np.diff(P, axis=0), axis=2).sum(0)/2; U = np.stack([A*wide[None], B*L], -1); G = grid(P, U); 
        if not back: return G
        Q = P-n*(thick*(1-A*A)*np.minimum(B*4, 1)*(1-B**6))[..., None]; Q[[0, -1]] = P[[0, -1]]; Q[:, [0, -1]] = P[:, [0, -1]]; return join(G, grid(Q, U*[-1, 1], turn=True))
    return make(nu, nv, False), make(nu*8, nv*10, True)
def petal(R0, y0, L, W, rise, flip=1., cup=.35, tipin=.0, a=0.):
    """One lotus petal at the angle 0 (to +z), root on a circle R0 at height y0. rise: list of angles (degrees up) along its length."""
    ang = np.radians(smooth_line(arr(rise, ), 60)); s = np.linspace(0, 1, 60); cz = np.r_[0, np.cumsum(np.cos(ang)[:-1])]/59*L; cy = np.r_[0, np.cumsum(np.sin(ang)[:-1])]/59*L; c, sn = np.cos(a), np.sin(a)
    def f(u, v):
        w = W*np.where(v < .55, .62+.38*np.sin(np.pi/2*np.clip(v/.55, 0, 1)), np.sqrt(np.maximum(1-((v-.55)/.45)**2.0, 0))**.92*(1-.10*step(.7, 1, v))); w = np.maximum(w, .0015); z, y, an = np.interp(v, s, cz), np.interp(v, s, cy), np.interp(v, s, ang); x = u*w; dip = cup*w*u*u; ny, nz = np.cos(an), -np.sin(an)
        p = np.c_[x, y0+y+ny*dip*flip, R0+z+nz*dip*flip-.55*x*x/max(R0, .05)]; return np.c_[p[:, 0]*c+p[:, 2]*sn, p[:, 1], -p[:, 0]*sn+p[:, 2]*c]
    return f
# ================================================================== everything handed to the smith
def quick(s, out, *_):
    """In place of the measuring, when only the clay is looked at."""
    import json; P = s.P; put = lambda w: (np.concatenate([p[w][0] for p in P]), np.concatenate([p[w][1]+n for p, n in zip(P, np.cumsum([0]+[len(p[w][0]) for p in P]))])); V, F = put('hi'); np.savez(f'{out}/fine.npz', V=V, F=F); from smithy import normals; V, F = put('lo')
    assert np.isfinite(V).all() and all(p['uv'] is None or np.isfinite(p['uv']).all() for p in P); np.savez(f'{out}/bare.npz', V=V, F=F, N=np.concatenate([normals(*p['lo']) for p in P])); json.dump([{'name': p['name'], 'tris': len(p['lo'][1])} for p in P], open(f'{out}/pieces.json', 'w'))
def shape(s):
    if ONLY: s.finish = lambda *a: quick(s, *a)
    from smithy import normals; note = []; want = lambda g: not ONLY or g in ONLY
    def clay(name, stuff, S, tris, detail=None, **k):
        """A solid that also remembers which way its true skin looks, for the light copy."""
        p = s.solid(name, stuff, S, tris, detail, **k); V = p['lo'][0]; e = .0012; n = unit(np.stack([S(V+d*e)-S(V-d*e) for d in np.eye(3)], 1)); note.append((V, n)); k.get('both') and note.append((V*[-1, 1, 1], n*[-1, 1, 1])); return p
    def handy(name, S, tris, at, turn, k, cell, apart=1., how=(CURL, 1., 0., 0.), **o):
        """A hand in one piece, without a seam at the fingers. It is reduced while its fingers are spread and thick, so that they keep their triangles; then every point goes back to its place on the slender hand."""
        from smithy import polygonize; V, F = polygonize(S, cell); N = normals(V, F); q = (V-at) @ turn/k; w = 1+1.05*apart*step(.26, .66, q[:, 1]); x = q[:, 0]+.205; w = np.where(x > 0, w, 1+.3*apart); fat = np.c_[x*w, q[:, 1], q[:, 2]*(1+(w-1)*1.5*step(-.03, .03, x))]; v, f = s.light(fat*k, F, tris, lambda P: np.clip(.10+.72*step(-.02, .10, P[:, 1]/k)+.18*step(.80, .96, P[:, 1]/k), 0, 1))
        i = Tree(fat).query(v/k)[1]; v, n = V[i].copy(), N[i].copy()
        for p, w in fingers(*how): d = unit(p[-1]-p[-2]); top = (p[-1]+d*w[-1]) @ turn.T*k+at; j = np.linalg.norm(v-top, axis=1).argmin(); v[j], n[j] = top, unit(d @ turn.T)      # every finger ends in a point of its own, not in a flat cut
        note.append((v, n)); return s.put(name, 'skin', (V, F), (v, f), **o)
    def rows(name, stuff, lo, hi, **k): return s.put(name, stuff, (hi[0], hi[1]), (lo[0], lo[1]), uv=lo[2], **k)
    T = torso_clay()                                                                              # the raised arms: made first, because chest and shoulder share the direction of their skin, so no seam is seen there
    th = spin(X, 7) @ spin(Z, 5.5) @ np.c_[Z, Y, -X]; pray = moved(fair_hand(*PRAY_HOW), PRAY_AT, th, PRAY)
    fore = limb([EL, (EL+WR)/2+[.004, -.006, -.004], WR+[.002, 0, -.004], PRAY_AT+[0, .01, 0]], [.037, .034, .0205, .0165], n=16); upper = limb([SH, (SH+EL)/2+[.006, 0, .004], EL], [.045, .043, .037], n=9)
    hand = keep(pray, box((.30, .5, .15), (.2994, .5, .5), .0004), .0015); whole = melt(.018, upper, fore, hand); m = arr([-1, 1, 1])
    near_all = melt(.030, T, mirror(whole)); sew = lambda A=near_all: note.append((note[-1][0], unit(np.stack([A(note[-1][0]+d*.003)-A(note[-1][0]-d*.003) for d in np.eye(3)], 1)))) or note.pop(-2)
    head = lambda f: (lambda P, N: f(to_head(P))*HH); put = lambda G, at: (G[0]+at, G[1], G[2])
    if want('head'):
        hold = lambda P: (lambda q: np.maximum(.95*step(.12, .24, q[:, 2])*step(.34, .24, np.abs(q[:, 0]))*step(-.46, -.36, q[:, 1])*step(.24, .16, q[:, 1]), .25))(to_head(P))
        F = head_solid(face_clay()); F = keep(F, Solid(lambda P: (lambda q: np.maximum(hairline(q)-.05, .0*q[:, 0]-9))(to_head(P))*HH, F.lo, F.hi), .002)
        from smithy import polygonize; V, Fv = polygonize(F, .0013); hi = V+normals(V, Fv)*(face_lines(to_head(V))*HH)[:, None]; G = face_mesh(); true = head_solid(face_clay()); e = .0030; note.append((G[0], unit(np.stack([true(G[0]+d*e)-true(G[0]-d*e) for d in np.eye(3)], 1)))); rows('face', 'skin', G, (hi, Fv), bone='head', dense=2.7)
        clay('hair', 'hair', head_solid(hair_clay()), 620, head(hair_lines), cell=.0020, bone='head', dense=1.15)
        clay('ear', 'skin', head_solid(ear_clay()), 160, cell=.0014, both=True, bone='head', dense=1.3, twin=True)
        clay('urna', 'pearl', head_solid(ball((0, .186, .378), (.027, .027, .020))), 40, cell=.0012, bone='head', crumbs=10, dense=1.6)
        tilt = unit(arr([0, 1, -.72])); Rb = np.array([X, tilt, np.cross(X, tilt)]) @ HT.T; bead = lambda a, h: .0011*np.sin(a*46)*np.exp(-((h-.004)/.0035)**2); c0 = from_head((0, .030, -.030)); pr = [(-.003, -.0085), (.0030, -.0065), (.0042, .003), (.0022, .0085), (-.004, .0095)]
        crowned = head_solid(melt(.03, hair_clay(), face_clay()))
        def girth(a):                                                                             # how far the head reaches from the middle of the crown: the band lies on it all round
            d = np.stack([np.cos(a), 0*a, np.sin(a)], -1) @ Rb; r = np.full(len(d), .62*HH)
            for _ in range(40): r = r-np.clip(crowned(c0+d*r[:, None]), -.02, .02)*.8
            return r+.0012
        rows('crownband', 'gold', *(band(c0, Rb, g, g, pr, 22, *f) for g, f in ((girth(np.arange(23)*2*np.pi/22), ()), (girth(np.arange(22*16+1)*2*np.pi/22/16), (bead, True)))), bone='head', dense=1.2)
        c1 = from_head((0, .478, -.095)); pr2 = [(-.004, -.004), (.004, -.003), (.004, .005), (-.004, .006)]; rows('tie', 'gold', band(c1, HT.T, .142*HH, .142*HH, pr2, 12), band(c1, HT.T, .142*HH, .142*HH, pr2, 12, None, True), bone='head')
        # five leaves of the crown, the middle one the highest; they stand on the band and lean along the hair
        for i, (a, L, W) in enumerate(((0, .052, .0205), (.62, .040, .0165), (-.62, .040, .0165), (1.18, .030, .0135), (-1.18, .030, .0135))):
            base = c0+np.array([np.sin(a), 0, np.cos(a)]) @ Rb*(girth(arr([np.pi/2-a]))[0]+.0035); out = unit(np.array([np.sin(a), 0, np.cos(a)]) @ Rb); side = unit(np.cross(tilt @ HT.T, out)); up = unit(np.cross(out, side)*1.); up = unit(unit(Y*.95-Z*.12+0*out)-out*(unit(Y*.95-Z*.12) @ out)*.55); out = unit(np.cross(side, up)); out = out*np.sign(out @ (base-c0))
            def f(u, v, base=base, side=side, up=up, out=out, L=L, W=W): w = np.maximum(W*(.55+.75*np.sin(np.pi*np.clip(v*1.05+.12, 0, 1))**1.1)*np.sqrt(np.maximum(1-v**3.2, 0)), .0006); return base+(np.outer(u*w, side)+np.outer(v*L-.004, up)+np.outer(.0035-.16*u*u*w+.10*L*v*v, out))*1.1
            if i == 0: gem_at = f(arr([0.]), arr([.42]))[0]-out*.0012
            wave = lambda A, B: .0012*np.exp(-((np.hypot(A, (B-.42)*2.2)-.52)/.12)**2)+.0010*np.exp(-(A/.10)**2)*step(.62, .72, B); lo, hi = leaf(f, 4, 4, .0030, True, wave)
            V, Fv, C = lo; n = np.cross(V[Fv[0, 1]]-V[Fv[0, 0]], V[Fv[0, 2]]-V[Fv[0, 0]]) @ out
            if n < 0: lo, hi = ((g[0], g[1][:, ::-1], g[2][:, ::-1]) for g in (lo, hi))
            rows(f'leaf{i}', 'gold', lo, hi, bone='head', dense=1.5 if i == 0 else 1.2, same=None if i == 0 else 'leaf'+str((i-1)//2))
        clay('jewels', 'gem', melt(.0002, ball(from_head((0, .925, -.10)), arr([.052, .072, .052])*HH), ball(gem_at, (.0074, .0100, .0046))) , 90, cell=.0014, bone='head', crumbs=10, dense=1.4)
        hc = HALO
        def ring_(n, m): b = np.linspace(0, 2*np.pi, n+1); return grid(np.stack([hc+np.cos(b)[:, None]*(HR+np.cos(t)*.0062)*X+np.sin(b)[:, None]*(HR+np.cos(t)*.0062)*Y+np.sin(t)*.0045*Z for t in np.arange(m)*2*np.pi/m], 1), np.stack(np.meshgrid(b*HR, np.arange(m+1)*.009, indexing='ij'), -1), True)
        cen = lambda q: hc+unit((q-hc)*[1, 1, 0])*HR; rows('halo', 'light', solid_out(ring_(48, 3), cen), solid_out(ring_(200, 16), cen), bone='x_halo', dense=.55)
    if want('hands'):
        half_ = melt(.018, limb([(EL+WR)/2+[.03, -.012, -.02], (EL+WR)/2+[.004, -.006, -.004], WR+[.002, 0, -.004], PRAY_AT+[0, .01, 0]], [.030, .034, .0205, .0165], n=12), hand)
        handy('armr', roomy(mirror(whole), .01), 760, PRAY_AT*m, th*m[:, None], PRAY, .0019, 0., PRAY_HOW, dense=1.3); sew(); handy('arml', roomy(half_, .01), 580, PRAY_AT, th, PRAY, .0019, 0., PRAY_HOW, dense=1.3)
        for g in (1, -1):
            d = unit(WR+[.002, 0, -.004]-EL)*[g, 1, 1]; x_ = unit(np.cross(d, Y)); R = np.array([x_, d, np.cross(x_, d)]); p = [(-.002, -.006), (.0035, -.0045), (.0035, .0045), (-.002, .006)]; at = (WR*.86+EL*.14)*[g, 1, 1]; bead = lambda a, h: .0010*np.sin(a*18)*np.exp(-(h/.003)**2)
            rows(f'cuff{g}', 'gold', band(at, R, .0245, .0245, p, 10), band(at, R, .0245, .0245, p, 10, bead, True))
        d = unit(EL-SH)*[-1, 1, 1]; x_ = unit(np.cross(d, Z)); R = np.array([x_, d, np.cross(x_, d)]); at = (SH*.55+EL*.45)*[-1, 1, 1]+[-.005, 0, .003]; p = [(-.003, -.010), (.0045, -.008), (.0045, .008), (-.003, .010)]; rows('armlet', 'gold', band(at, R, .0425, .0425, p, 12), band(at, R, .0425, .0425, p, 12, lambda a, h: .0016*np.cos(a*8)*np.cos(h*300), True))
    if want('body'):
        rings = lambda P, N: -.0022*sum(np.exp(-((P[:, 1]-y-.12*P[:, 2])/.0022)**2) for y in (.612, .628, .644))*step(.09, .06, np.abs(P[:, 0]))
        clay('torso', 'skin', melt(.006, keep(T, box((0, .56, 0), (.30, .135, .3), .002), .003), head_solid(nape_clay())), 510, rings, dense=1.05); sew(melt(.006, near_all, head_solid(nape_clay())))     # with the back of the head in one piece
        where = Solid(lambda P: np.maximum(neckline(P), np.maximum(P[:, 1]-.66, .20-P[:, 1])), T.lo, T.hi*[1, 0, 1]+[0, .66, 0]); robe = crust(T, where, .002, .010, .0045, .012, .006)
        clay('robe', 'cloth', robe, 930, robe_folds, dense=1.05, hold=lambda P: np.maximum(.8*step(-.03, -.008, neckline(P)), .3))
        clay('legs', 'cloth', legs_clay(), 870, leg_folds, dense=.95, hold=lambda P: step(.0, .12, P[:, 2])*.7+.1)
        clay('sleeve', 'cloth', sleeve_clay(), 470, sleeve_folds, dense=.95)
        under_ = melt(.026, robe, sleeve_clay(False)); over = Solid(lambda P: np.maximum(np.abs(sash_way(P))-.042, .470-.095*(P[:, 2] < 0)-P[:, 1]), arr([0, .3, -.3]), arr([.3, .75, .3])); clay('sash', 'cloth', crust(under_, over, .0005, .0065, .003, .010, .004), 270, lambda P, N: (fold(sash_way(P)/.0210+.5, 1.5)-.6)*.0050, dense=1.0)
        ft = lambda x, y, z: arr([x, y, z]); foot_ = melt(.012, limb([ft(-.012, .247, .190), ft(.060, .262, .186), ft(.118, .268, .166)], [.019, .021, .024], .72, Y, 9), limb([ft(.112, .270, .182), ft(.128, .268, .146)], [.017, .015], n=3), melt(.002, *[ball(ft(.134+.004*np.sin(i), .270, .187-.0118*i), arr([.0135, .0092, .0072])*(1.18 if i == 0 else 1-.05*i)) for i in range(5)])); clay('foot', 'skin', foot_, 170, cell=.0018, dense=1.0)
        # the necklace lies on the chest: two strands, with drops
        on = lambda P: T(P)-.0130*step(.014, .002, neckline(P))                                  # the skin, and over it the thickness of the robe
        def round_neck(a, y1, w, off):                                                            # a: the way round the neck, 0 = in front. A leaning loop, each point then settles on the nearest skin or robe
            a = arr(a); c = np.cos(a); P = np.c_[np.sin(a)*w, np.where(c > 0, .608-(.608-y1)*np.maximum(c, 0), .608-.026*c), -.012+np.where(c > 0, .085, .052)*c]; e = .001
            for _ in range(30): P = P-unit(np.stack([on(P+d*e)-on(P-d*e) for d in np.eye(3)], 1))*np.clip(on(P)-off, -.01, .01)[:, None]*.8
            return P
        for i, (y1, p, r) in enumerate(((.532, .060, .0050), (.488, .080, .0040))):
            P = round_neck(np.linspace(-np.pi, np.pi, 45), y1, p, .0040); P[1:-1] = (P[:-2]+2*P[1:-1]+P[2:])/4; s.sweep(f'chain{i}', 'gold', P, r, 4, 23, detail=lambda t, a, i=i: .16*np.sin(t*(190, 230)[i]), up=Z, dense=.9)
            if i == 0: k = np.linspace(-1.05, 1.05, 7); q = round_neck(k, y1-.0005, p, .0045)-[0, .0115, 0]; clay('drops', 'gem', melt(.0002, *[ball(p, arr([.0055, .0078, .0042])*(1.35 if j == 3 else 1)) for j, p in enumerate(q)]), 120, cell=.0014, crumbs=10, dense=1.1)
    if want('lotus'):
        prof = [(0, TOP), (.290, TOP), (.312, TOP-.012), (.280, .100), (.232, .078), (.240, .052), (.288, .030), (.288, .012), (.262, .006), (.228, .016), (.10, .016), (0, .016)]
        def under(r, a, P): f = P[:, 2] < .0165; return np.where(f & (r < .228), .0050*(np.abs(np.cos(a*8))**1.2*step(.045, .07, r)*step(.222, .19, r)-.4)-.004*np.exp(-((r-.05)/.006)**2), 0)
        s.wheel('seat', 'pod', prof, (0, 0, 0), Y, 1., 22, None, under, dense=.62)
        veins = lambda A, B: .0016*np.abs(np.cos(A*np.pi*2.5))**.7*step(.02, .2, B)*step(1, .7, B)+.0030*np.exp(-((np.abs(A)-.93)/.07)**2)
        for row, (n, spec) in enumerate(((12, dict(R0=.225, y0=.074, L=.182, W=.0760, rise=(0, 16, 40, 60, 54), cup=.34)), (12, dict(R0=.222, y0=.052, L=.164, W=.0720, rise=(-8, 6, 34, 52, 30), cup=.30)), (14, dict(R0=.225, y0=.062, L=.118, W=.063, rise=(8, -10, -34, -46, -20), cup=.26, flip=-1.)))):
            for i in range(n):
                lo, hi = leaf(petal(a=(i+(.5 if row == 1 else 0))*2*np.pi/n, **spec), 4, 4, .006, row < 2, veins); up = row < 2
                fix = []                                                                          # the outside of a petal looks away from the middle and down (up for the row that hangs)
                for V, Fv, C in (lo, hi): k = len(Fv)//(2 if up else 1)//2; c = V[Fv[:k*1]].mean(1); n_ = np.cross(V[Fv[:k, 1]]-V[Fv[:k, 0]], V[Fv[:k, 2]]-V[Fv[:k, 0]]).sum(0); o = V.mean(0)*[1, 0, 1]; o = unit(o)*.6+[0, -.8 if up else .8, 0]; fix.append((V, Fv, C) if n_ @ o > 0 else (V, Fv[:, ::-1], C[:, ::-1]))
                rows(f'petal{row}_{i}', 'petal', *fix, same=f'petal{row}', dense=1.0 if row < 2 else .8)
    ornament = lambda a, h: .0014*np.cos(a*7)*np.exp(-(h/.006)**2)
    def rings(k, at, scale, where, stuff='gold', n=12):
        C, r = where; C = arr(C)*scale; d = unit(C[1]-C[0]); x_ = unit(np.cross(d, Z)); R = np.array([x_, d, np.cross(x_, d)]); r = arr(r)*scale; p = arr([(-.004, -.011), (.0045, -.009), (.0068, 0), (.0045, .009), (-.004, .011)])*k; return [put(band(C.mean(0), R, r[0], r[1], p, n, (lambda a, h: ornament(a, h/k)*k), f), at) for f in (False, True)]
    if want('arm'):
        A = arm_clay(); mv = roomy(moved(A, AT['arm']))
        p = handy('arm', mv, 536, HAND_AT+AT['arm'], ARM_T, HAND_L, .0021, dense=.95)
        rows('arm_let', 'gold', *rings(1.25, AT['arm'], 1, (on_arm(.175, .235), (.0465, .0465)), n=10), dense=.9)
        rows('arm_cuff', 'gold', *rings(.95, AT['arm'], 1, (on_arm(.735, .765), (.0275, .0265)), n=8), dense=.9)
        # the light copy: 4-sided arm, a flat palm, five three-sided fingers
        L = lambda P: HAND_AT+arr(P)*HAND_L @ ARM_T.T; G = [tube([ARM[0], ARM[1], ARM[2], ARM[3], ARM[4]], [.036, .053, .041, .042, .030], sides=4, tip=None), tube([L((0, -.03, 0)), L((0, .24, 0)), L((0, .47, 0))], [.030, .047, .054], [.026, .024, .018], 4, tip=.004)]
        for x, y, l, a, k in ((-.157, .43, .47, -.15, -.02), (-.053, .46, .53, -.035, .22), (.053, .445, .48, .075, .36), (.152, .40, .38, .215, .14)): b = arr([x, y, 0]); d = arr([np.sin(a), np.cos(a), 0]); G.append(tube([L(b), L(b+d*l*.55+Z*k*.12*l)], [.0125, .0125], [.0125, .0125], 3, tip=l*.46*HAND_L))
        G.append(tube([L((-.10, .13, .02)), L((-.25, .36, .075))], [.017, .015], sides=3, tip=.2*HAND_L)); V, Fv, C = join(*G); s.put('lite_arm', 'skin', (p['hi'][0]-AT['arm']+AT['lite_arm'], p['hi'][1]), (V+AT['lite_arm'], Fv), uv=C, dense=.55)
    if want('palm'):
        A = palm_clay(); mv = roomy(moved(A, AT['palm'])); p = handy('palm', mv, 780, AT['palm'], np.eye(3), PALM_L, .0030, 1., PALM_HOW, dense=1.05)
        rows('palm_cuff', 'gold', *rings(2.0, AT['palm'], 1, (((0, -.128, -.002), (0, -.103, -.002)), (.0455, .0410)), n=14), dense=.8)
        L = lambda P: arr(P)*PALM_L; G = [tube([L((0, -.42, -.01)), L((0, -.16, 0)), L((0, .24, 0)), L((0, .47, 0))], arr([.140, .128, .205, .235])*PALM_L, arr([.12, .11, .105, .078])*PALM_L, 5, tip=.006, spinby=.25)]
        for x, y, l, a, k in ((-.157, .43, .47, -.19, .02), (-.053, .46, .53, -.044, .07), (.053, .445, .48, .094, .10), (.152, .40, .38, .27, .06)): b = arr([x, y, 0]); d = arr([np.sin(a), np.cos(a), 0]); G.append(tube([L(b), L(b+d*l*.55+Z*k*.1*l)], .052*PALM_L, .052*PALM_L, 4, tip=l*.46*PALM_L))
        G.append(tube([L((-.10, .12, .02)), L((-.24, .33, .068))], [.072*PALM_L, .060*PALM_L], sides=4, tip=.21*PALM_L)); V, Fv, C = join(*G); s.put('lite_palm', 'skin', (p['hi'][0]-AT['palm']+AT['lite_palm'], p['hi'][1]), (V+AT['lite_palm'], Fv), uv=C, dense=.5)
    np.savez(f'{WORK}/normals.npz', V=np.concatenate([a for a, _ in note]) if note else np.zeros((0, 3)), N=np.concatenate([b for _, b in note]) if note else np.zeros((0, 3)))

# ================================================================== the paint: warm deep shade, a calm middle, bright rims, a little patina
def paint(B):
    from coat import hexa, mix, ss, ramp, np; P = B.P*B.h; nm = lambda *n: np.isin(B.piece, [i for i, p in enumerate(B.pieces) if p['name'] in n]); st = lambda n: np.isin(B.piece, [i for i, p in enumerate(B.pieces) if p['stuff'] == n]); C = np.zeros((len(P), 3)); H = hexa
    # the measured shadow is false in the outer three dots of every cut-out part (dark hairlines on legs and shoulder): they borrow from the dots further in
    import scipy.ndimage as nd; whole = np.full(B.m.shape, -1); whole[B.m] = B.piece; deep = np.zeros(B.m.shape, bool); a = nd.minimum_filter(whole, 7); b = nd.maximum_filter(whole, 7); deep = (a == b) & (whole >= 0); d, (iy, ix) = nd.distance_transform_edt(~deep, return_indices=True); ok = B.m & ~deep & (d < 7) & (whole[iy, ix] == whole)
    for k in ('near', 'wide'): v = np.zeros(B.m.shape); v[B.m] = getattr(B, k); v[ok] = np.maximum(v[ok], v[iy, ix][ok]); setattr(B, k, v[B.m])
    shut = np.clip(.60*(1-B.near)+.50*np.clip(.75-B.wide, 0, 1), 0, 1); up = np.clip(B.n[:, 1], -1, 1); cloud = B.fbm(7, 4)-.5; fine = B.fbm(26, 9)-.5
    def ground(m, cols, mid=.58, soft=1., brush=.0065, long=2.6): v = mid+.30*cloud[m]+.14*fine[m]+.26*np.clip(B.slope[m], -1, 1)*soft+.06*up[m]-.62*shut[m]*np.where(nm('armr', 'arml'), .22, 1)[m]*np.where(st('skin') | st('gold'), .45, np.where(st('petal'), .4, .8))[m]; c = np.zeros((len(P), 3)); c[m] = ramp(v, *cols); return B.strokes(c, brush, long, .45, seed=2, mask=m)[m]
    skin, robe, hair, gold_, pet, pod, gem, pearl, light = (st(k) for k in ('skin', 'cloth', 'hair', 'gold', 'petal', 'pod', 'gem', 'pearl', 'light'))
    C[skin] = ground(skin, ('#5e2108', '#b9620f', '#f4ae28', '#ffd65a', '#fff2b4'), .60); C[robe] = ground(robe, ('#4d140a', '#9c3d0c', '#dd8119', '#fcbd42', '#fff0a6'), .57, 1.35, .0075, 3.4); C[hair] = ground(hair, ('#26110f', '#532a12', '#8c581a', '#cf973a'), .50, 1.3, .0045, 5)
    C[gold_] = ground(gold_, ('#6a2c08', '#c87a12', '#ffc437', '#fff0a4'), .66, 1.3, .004); C[pod] = ground(pod, ('#43200f', '#8a4e16', '#cb8c30', '#f0c76a'), .52, 1.3)
    t = np.zeros(len(P)); a = nm('petal0_0', 'petal1_0'); t[a] = ss(.050, .195, P[a, 1]); b = nm('petal2_0'); t[b] = ss(.225, .315, np.hypot(P[b, 0], P[b, 2])); v = .20+.62*t+.24*cloud+.16*fine+.30*np.clip(B.slope, -1, 1)-.16*shut; c = np.zeros((len(P), 3)); c[pet] = ramp(v[pet], '#6a2410', '#b9571b', '#eca035', '#ffd772', '#fff6cf'); C[pet] = B.strokes(c, .0065, 4., .45, seed=5, mask=pet)[pet]
    # patina: only in hollows of the lotus, the seat and the hems
    pat = (pet | pod)*ss(.52, .66, B.fbm(11, 21))*np.clip(1.15-t, .2, 1)*.60+gold_*B.hollow*ss(.5, .62, B.fbm(20, 23))*.45; C = mix(C, H('#5f9a86'), np.clip(pat*np.where(gold_, 1, ss(.95, .45, B.near)+.45), 0, .62))
    C = mix(C, H('#fff3c2'), np.clip(B.wear*np.where(hair, .45, np.where(nm('face'), .20, np.where(skin, .50, np.where(robe, .42, .80))))+.55*ss(.0035, .0008, B.edge)*(pet | gold_), 0, .88))
    C = mix(C, H('#fff4c8'), pet*ss(.80, 1.02, t)*.62)                                            # the tips of the petals catch the light
    for n, w in ((('arm', 'arm_let'), 'arm'), (('lite_arm',), 'lite_arm')): u = P[:, 1]-AT[w][1]; C = mix(C, H('#7a3610'), nm(*n)*ss(.70, .06, u)*.84)      # a wheel of them is dark round the head and shines at its rim
    C[gem] = mix(ramp(.45+.5*B.slope[gem]+.35*up[gem], '#0b3f42', '#1f8d84', '#7be0c8'), H('#f2fff6'), ss(.55, .8, B.fine[gem] @ np.array([-.35, .75, .56]))*.9); C[pearl] = ramp(.7+.4*up[pearl], '#e8b064', '#fff4d6', '#ffffff'); C[light] = ramp(.55+.3*fine[light]+.25*B.n[light, 2], '#f0b13e', '#ffe08c', '#fff9dc')
    # the hem of the robe: a light band between two lines, with little diamonds in it
    r = nm('robe'); k = neckline(P); along = (P[:, 0]*.76+P[:, 1]*.65)/.016; dia = np.abs((along % 1)-.5)*2+np.abs((k+.0125)/.0060); C = mix(C, H('#ffe08a'), r*ss(-.0225, -.0205, k)*.70); C = mix(C, H('#7d2f0f'), r*np.exp(-((k+.0215)/.0014)**2)*.85); C = mix(C, H('#8f3a12'), r*ss(1.0, .8, dia)*.75)
    r = nm('sash'); k = .042-np.abs(sash_way(P)); C = mix(C, H('#ffe08a'), r*ss(.0085, .0060, k)*.62); C = mix(C, H('#7d2f0f'), r*np.exp(-((k-.0088)/.0011)**2)*.75)
    r = nm('sleeve'); k = np.where(P[:, 1] < .30, P[:, 1]-(.268+.10*np.maximum(P[:, 0]-.19, 0)), .018-(P-MOUTH) @ FORE); C = mix(C, H('#ffe08a'), r*ss(.0, -.004, k)*.55); C = mix(C, H('#7d2f0f'), r*np.exp(-(k/.0014)**2)*.7)
    r = nm('foot')*ss(.116, .124, P[:, 0]); z = (.187-P[:, 2])/.0118; C = mix(C, H('#7a3410'), r*np.exp(-((z-.5-np.clip(np.round(z-.5), 0, 3))/.13)**2)*.85)
    r = nm('crownband'); A = np.array([X, unit(arr([0, 1, -.72])), np.cross(X, unit(arr([0, 1, -.72])))]) @ HT.T; e = (P-from_head((0, .030, -.030))) @ A.T; h = e[:, 1]; bead = np.hypot(((np.arctan2(e[:, 0], e[:, 2])*27/np.pi) % 1-.5)*.0098, h+.0002)      # two dark lines and a row of pearls between them
    C = mix(C, H('#8a3f0c'), r*ss(.0072, .0050, np.abs(h))*.55); C = mix(C, H('#fff2bd'), r*ss(.0040, .0026, bead)*.95); C = mix(C, H('#5e2408'), r*np.exp(-((np.abs(h+.0005)-.0066)/.0011)**2)*.70)
    # ---------------------------------------------------------- the face, by hand
    face = nm('face'); q = to_head(P); f = face*ss(.10, .22, q[:, 2]); ax = np.abs(q[:, 0]); L = lambda pts, w: np.exp(-(near_line(q, pts)[0]/w)**2); inside = lambda pts, a, b: (ax > a)*(ax < b)
    C = mix(C, H('#f08c4a'), f*.16*bump(np.c_[ax, q[:, 1]], (.19, -.17), (.09, .075))); C = mix(C, H('#a65a1c'), f*.30*L(CREASE, .012)); d, _ = near_line(q, LOW); C = mix(C, H('#8f4a18'), f*.24*np.exp(-(d/.010)**2))
    o = open_eye(q)*f; o = o*ss(.075, .11, ax)*ss(.262, .225, ax); C = mix(C, H('#ffe9b4'), np.clip(o*1.3, 0, 1)*.66); C = mix(C, H('#5a2a12'), np.clip(o*1.3, 0, 1)*ss(.047, .027, np.hypot(ax-.168, (q[:, 1]+.050)*1.05))*.80)
    d, u = near_line(q, LID); w = (.0085+.0045*ss(.06, .16, ax))*(1-.42*ss(.20, .285, ax)); C = mix(C, H('#46190c'), f*np.exp(-(d/w)**2)*.93)
    d, _ = near_line(q, BROW); w = .0105*ss(.02, .10, ax)*(1-.55*ss(.20, .32, ax))+.0035; C = mix(C, H('#6e300d'), f*np.exp(-(d/w)**2)*.84)
    m_ = line(LIPS); top = np.interp(ax, [0, .030, .070, .124], [-.224, -.212, -.228, -.244]); low = np.interp(ax, [0, .05, .09, .124], [-.320, -.313, -.288, -.248]); low = -.248-.072*np.sqrt(np.clip(1-(ax/.124)**2, 0, 1)); lips = f*ss(.010, -.008, q[:, 1]-top)*ss(.024, -.020, low-q[:, 1])*ss(.128, .112, ax); C = mix(C, H('#d86a34'), lips*.50); C = mix(C, H('#ffd9a0'), f*.35*bump(q[:, :2], (0, -.292), (.045, .016))); d, _ = near_line(q, LIPS); C = mix(C, H('#54190e'), f*np.exp(-(d/(.0098-.003*ss(.05, .125, ax)))**2)*ss(.134, .122, ax)*.86); C = mix(C, H('#6b2c10'), f*.55*bump(np.c_[ax, q[:, 1]], (.030, -.176), (.013, .008))); C = mix(C, H('#a85a1e'), f*.35*bump(q[:, :2], (0, -.205), (.010, .014)))
    # ---------------------------------------------------------- the wheel of the teaching in every open palm
    for names, at, R, k in ((('arm',), AT['arm']+HAND_AT, ARM_T, HAND_L), (('lite_arm',), AT['lite_arm']+HAND_AT, ARM_T, HAND_L), (('palm',), AT['palm'], np.eye(3), PALM_L), (('lite_palm',), AT['lite_palm'], np.eye(3), PALM_L)):
        h = (P-at) @ R/k; on = nm(*names)*ss(.25, .55, B.n @ R[:, 2]); x, y = h[:, 0]-.004, h[:, 1]-.265; r = np.hypot(x, y); a = np.arctan2(y, x); spoke = np.abs(np.sin(a*4))*r/4; big = 1.35 if 'arm' in names[0] else 1.; g = np.maximum.reduce([np.exp(-((r-.118)/(.0085*big))**2), np.exp(-((r-.032)/(.0085*big))**2), np.exp(-(spoke/(.0062*big))**2)*(r > .03)*(r < .118)]); C = mix(C, H('#fff0b4'), on*ss(.140, .118, r)*.30); C = mix(C, H('#9a4414'), on*g*(.42 if 'arm' in names[0] else .74))
        for p, w in fingers(*(PALM_HOW if 'palm' in names[0] else (CURL, 1., 0., 0.))): e = h-p[-1]; C = mix(C, H('#e88a48'), nm(*names)*.22*np.exp(-(e**2).sum(1)/.05**2))                       # warm finger tips
    B.glow[:] = np.select([light, pearl, gem, hair, skin | gold_], [1., .8, .5, .24, .60], .50); B.shine[gold_ | gem] = .8; B.shine[skin] = .4; k = np.where(nm('face'), .22, 1.)[:, None]; return B.lit(C, .24, .24, .20)*k+B.lit(C, .12, .10, .10)*(1-k)
# ================================================================== into the game
BONES = [('root', -1, (0, .2, 0)), ('head', 0, (0, .665, -.004)), ('al1', 0, SH), ('al2', 2, EL), ('al3', 3, WR), ('ar1', 0, SH*[-1, 1, 1]), ('ar2', 5, EL*[-1, 1, 1]), ('ar3', 6, WR*[-1, 1, 1]), ('x_halo', 0, HALO)]
def write(path, P, N, UV, J, W, L, web, words):
    import json, struct, gzip; sys.path.insert(0, f'{HERE}/../beasts'); os.environ.setdefault('EI_OUT', WORK); from kit import small, large; I = np.concatenate(L).ravel(); used, first = np.unique(I, return_index=True); order = used[np.argsort(first)]; new = np.zeros(len(P), int); new[order] = np.arange(len(order)); I = new[I]; P, N, UV, J, W = (x[order] for x in (P, N, UV, J, W)); step_ = 1/4000; low = P.min(0); Q = np.round((P-low)/step_).astype(int)
    a = np.maximum(np.abs(N).sum(1, keepdims=True), 1e-9); o = N[:, :2]/a; o = np.where(N[:, 2:] < 0, (1-np.abs(o[:, ::-1]))*np.where(o < 0, -1, 1), o); o = np.round((o+1)*127.5).astype(int); uv = np.clip(np.round(UV*4096-.5), 0, 4095).astype(int); g = words.pop('_glow')[order], words.pop('_shine')[order]; w8 = np.minimum(np.round(W[:, 1:]*32).astype(int)*8, 255); R, at = [], 0
    for l in L: R.append([at, l.size]); at += l.size
    while len(R) < 3: R.append(R[-1])                                                             # a third level costs nothing: it is the second again
    B = words.pop('bones'); js = json.dumps({'forms': [None, {'points': len(P), 'index': len(I), 'step': step_, 'low': [round(float(x), 5) for x in low], 'ranges': R, 'h': round(float(np.ptp(P[:, 1])), 4), 'bones': [[n, p, *[round(float(x), 4) for x in v]] for n, p, v in B], 'tips': {}, 'pad': {}, 'face': {}, 'unit': 1, 'picture': len(web), **words}]}, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    data = b''.join([*(large(Q[:, i]) for i in range(3)), small(o[:, 0]), small(o[:, 1]), large(uv[:, 0]), large(uv[:, 1]), *(small(np.round(x*255)) for x in g), *(small(J[:, i]) for i in range(3)), small(w8[:, 0]), small(w8[:, 1]), large(I)]); z = gzip.compress(b'EIB2'+struct.pack('<I', len(js))+js+data+web, 9, mtime=0); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(z); print(f'{os.path.basename(path):18} triangles {[l.size//3 for l in L]}  points {len(P)}  {len(z)/1024:.0f} kB (picture {len(web)/1024:.0f})  size {np.round(np.ptp(P, axis=0), 3)}'); return len(z)
def pack():
    import json, io, hashlib, types; from PIL import Image; z = np.load(f'{WORK}/bare.npz'); q = np.load(f'{WORK}/points.npz'); m = np.load(f'{WORK}/normals.npz'); pieces = json.load(open(f'{WORK}/pieces.json')); V, N, U, F, of = z['V'].astype(float), z['N'].astype(float), z['U'], z['F'].astype(int), z['of']; d, i = Tree(m['V']).query(V); N = np.where((d < 1e-5)[:, None], m['N'][i], N)      # the light copy borrows the direction of the true skin: that is why few triangles look round
    b = io.BytesIO(); Image.open(f'{WORK}/paint.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(b, 'WEBP', quality=84, method=6); web = b.getvalue(); word = {'paint': 'golden-'+hashlib.sha256(web).hexdigest()[:8]}; dst = os.path.abspath(f'{HERE}/../../../web/sky/assets/spells'); name = [p['name'] for p in pieces]; G = {'arm': ['arm', 'arm_let', 'arm_cuff'], 'lite_arm': ['lite_arm'], 'palm': ['palm', 'palm_cuff'], 'lite_palm': ['lite_palm']}; other = sum(G.values(), []); tri = lambda ns: F[np.isin(of, [i for i, n in enumerate(name) if n in ns])]; total = 0
    # the body and who moves what
    body = F[~np.isin(of, [i for i, n in enumerate(name) if n in other])]; pc = np.zeros(len(V), int); pc[F.ravel()] = np.repeat(of, 3); W = np.zeros((len(V), len(BONES))); W[:, 0] = 1
    def give(k, w): W[k] = w
    for n, p in enumerate(pieces):
        k = pc == n; nm = p['name']; w = np.zeros((k.sum(), len(BONES))); X_ = V[k]
        if p['bone'] == 'head': w[:, 1] = 1
        elif p['bone'] == 'x_halo': w[:, 8] = 1
        elif nm == 'torso': t = step(.605, .665, X_[:, 1]); w[:, 1] = t; w[:, 0] = 1-t
        elif nm in ('armr', 'arml', 'sleeve', 'armlet', 'cuff1', 'cuff-1'):
            g = arr([-1 if nm in ('armr', 'armlet', 'cuff-1') else 1, 1, 1]); o = 5 if g[0] < 0 else 2; x = X_*g; u, f = unit(EL-SH), unit(WR-EL); reach = lambda *q: np.min([np.linalg.norm(x-a_-np.clip(((x-a_) @ (b_-a_))/((b_-a_) @ (b_-a_)), 0, 1)[:, None]*(b_-a_), axis=1) for a_, b_ in zip(q[:-1], q[1:])], 0)
            c = step(-.022, .022, reach(SH, EL)-reach(EL, WR, PRAY_AT+[0, .2, 0])); a = np.maximum(step(-.03, .025, (x-SH) @ u), c); h = step(-.018, .018, (x-WR) @ unit(f+Y)) if nm != 'sleeve' else 0*c      # by the nearest limb: a raised hand lies above its own elbow
            if nm == 'sleeve': c = c*(.30+.70*step(.31, .37, x[:, 1]))                              # the hanging end does not swing out with the forearm
            if nm.startswith('cuff'): a, c, h = a*0+1, a*0+1, a*0
            if nm == 'armlet': a, c, h = a*0+1, a*0, a*0
            w[:, 0] = 1-a; w[:, o] = a*(1-c); w[:, o+1] = a*c*(1-h); w[:, o+2] = a*c*h
        else: w[:, 0] = 1
        W[k] = w
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True); J[w == 0] = 0; low_ = V[np.unique(body), 1].min(); top = V[np.unique(body), 1].max(); k = 1/(top-low_); down = arr([0, low_, 0]); key, wid = np.unique(np.round(V*8192).astype(int), axis=0, return_inverse=True)[:2]; sys.path.insert(0, f'{HERE}/../beasts'); from kit import levels
    # the light body: what nobody sees from afar goes first, the head and the hands keep theirs
    small_ = np.isin(of, [i for i, n in enumerate(name) if n in ('urna', 'tie', 'drops', 'chain1', 'foot') or n.startswith('cuff')]); sub = F[~np.isin(of, [i for i, n in enumerate(name) if n in other]) & ~small_]
    mid_ = V[sub].mean(1); sub = sub[~(np.isin(pc[sub[:, 0]], [name.index('robe')]) & (np.abs(sash_way(mid_)) < .036) & (mid_[:, 1] > .485-.095*(mid_[:, 2] < 0)))]      # the robe under the sash would come through it
    parts = [(('halo',), 132, 1.), (('face',), 560, .02), ([n for n in name if n.startswith('petal')], 520, .01), (('hair', 'crownband', 'ear', "ear'", 'jewels', *(f'leaf{i}' for i in range(5))), 330, .03), (('armr', 'arml', 'armlet'), 440, .03), (('torso',), 200, .03), (('sash',), 130, .01)]; done = sum((list(q[0]) for q in parts), []); parts.append(([n for n in name if n not in done], 2940-sum(q[1] for q in parts), .03)); light = []
    for ns, t, far in parts: sub_ = sub[np.isin(pc[sub[:, 0]], [i for i, n in enumerate(name) if n in ns])]; u_, f_ = np.unique(sub_, return_inverse=True); sh = types.SimpleNamespace(V=V[u_]*[1, 1, 1], U=U[u_], N=N[u_], W=np.arange(len(u_)), F=f_.reshape(-1, 3)); light.append(u_[levels(sh, (t,), far)[0].reshape(-1, 3)]); print(ns[0], len(sub_), '->', len(light[-1]))
    light = np.concatenate(light); print('light body', len(light))
    total += write(f'{dst}/golden_body.pack', (V-down)*k, N, U, J, w, [body, light], web, {**word, 'bones': [(n, p, (arr(v)-down)*k) for n, p, v in BONES], '_glow': q['glow'], '_shine': q['shine']})
    one = np.zeros((len(V), 3), int), np.tile([1., 0, 0], (len(V), 1)); A = V.copy(); LA = np.unique(tri(['lite_arm'])); A[LA] -= AT['lite_arm']; IA = np.unique(tri(G['arm'])); A[IA] -= AT['arm']; k = 1/A[IA, 1].max(); total += write(f'{dst}/golden_arm.pack', A*k, N, U, *one, [tri(G['arm']), tri(['lite_arm'])], web, {**word, 'bones': [('root', -1, (0, 0, 0))], '_glow': q['glow'], '_shine': q['shine']})
    A = V.copy(); IA, LA = np.unique(tri(G['palm'])), np.unique(tri(['lite_palm'])); A[LA] -= AT['lite_palm']; A[IA] -= AT['palm']; c = arr([0, .27, .035])*PALM_L; k = 1/np.ptp(A[IA], axis=0).max(); T_ = lambda v: np.c_[-v[:, 0], -v[:, 2], v[:, 1]]; total += write(f'{dst}/golden_palm.pack', T_((A-c)*k), T_(N), U, *one, [tri(G['palm'])[:, ::-1], tri(['lite_palm'])[:, ::-1]], web, {**word, 'bones': [('root', -1, (0, 0, 0))], '_glow': q['glow'], '_shine': q['shine']}); print(f'together {total/1024:.0f} kB')

def clay_look():
    """Grey clay without a browser: the fine and the light copy, whole and close."""
    from paint_clay import draw; from PIL import Image; import json; a, b = np.load(f'{WORK}/fine.npz'), np.load(f'{WORK}/bare.npz'); m = np.load(f'{WORK}/normals.npz'); N = b['N'].copy()
    if len(m['V']): d, i = Tree(m['V']).query(b['V']); N = np.where((d < 1e-5)[:, None], m['N'][i], N)
    views = dict(whole=(0, (-.55, -.03, 1.1), AT['arm']*0), side=(.7, (-.55, -.03, 1.1), AT['arm']*0), face=(0, (-.14, .62, .28), AT['arm']*0), face3=(.65, (-.14, .62, .28), AT['arm']*0), hands=(0, (-.16, .36, .28), AT['arm']*0), hands3=(.9, (-.16, .36, .28), AT['arm']*0), arm=(0, (-.55, -.05, 1.1), AT['arm']), hand=(0, (-.17, .72, .34), AT['arm']), hand3=(.9, (-.17, .72, .34), AT['arm']), palm=(0, (-.3, -.22, .75), AT['palm']), palm3=(.9, (-.3, -.22, .75), AT['palm']))
    only = [k for k in views if not ONLY or any(k.rstrip('3') == o for o in {'head': ('face',), 'arm': ('arm', 'hand'), 'palm': ('palm',), 'hands': ('hands',), 'body': ('whole', 'side', 'hands'), 'lotus': ('whole', 'side')}[ONLY[0]])]
    S = 560; sheet = Image.new('RGB', (S*len(only), S*2))
    for i, k in enumerate(only):
        t, box, at = views[k]
        at = arr(at)
        for j, (V, F, n) in enumerate(((a['V'], a['F'], None), (b['V'], b['F'], N))): c = V[F[:, 0]]-at; g = (np.abs(c) < [.62, 1.3, .62]).all(1); sheet.paste(draw(V-at, F[g], -t, box, S, own=n), (i*S, j*S))
    sheet.save(f'{WORK}/clay.jpg', quality=88); print({p['name']: p['tris'] for p in json.load(open(f'{WORK}/pieces.json')) if not p['name'].startswith('petal') or p['name'].endswith('_0')}, len(b['F']))
def build():
    import subprocess, scipy, PIL; os.makedirs(WORK, exist_ok=True); libs = ':'.join(dict.fromkeys(os.path.dirname(os.path.dirname(m.__file__)) for m in (scipy, PIL)))
    subprocess.run(['nice', '-n', '10', os.environ.get('BLENDER', '/home/user/tools/blender/blender'), '-b', '--factory-startup', '--python-exit-code', '1', '-P', f'{HERE}/build.py', '--', os.path.abspath(__file__), WORK, '512' if ONLY else str(SIZE), '4' if ONLY else '16', '0'], check=True, env={**os.environ, 'FORGE_LIBS': libs, 'GOLDEN_WORK': WORK})
if __name__ == '__main__':
    todo = sys.argv[1:] or ['shape', 'paint', 'pack']
    if 'shape' in todo: build()
    if 'clay' in todo: clay_look()
    if 'paint' in todo: from coat import Coat; B = Coat(WORK, SIZE); B.done(paint(B))
    if 'pack' in todo: pack()
