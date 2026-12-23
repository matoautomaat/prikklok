"""ECHO ISLES - Snippo, the little lion of folded paper, and Snipperleeuw with a mane of paper flames, scales with a gold edge and bells.
Made here from nothing (_raw.py). Folded paper = masses with flat sides (`fold`, `bar`) and leaves with a crease in the middle (`leaf`)."""
from _raw import hang, make, np, part, raw, smooth, path, unit
def sides(n, seed, tip=0):
    """Directions of the flat sides, the left the mirror of the right."""
    i = np.arange(n)+.5; h = 1-2*i/n; a = np.pi*(1+5**.5)*i+seed; d = np.c_[np.sqrt(1-h*h)*np.cos(a), h, np.sqrt(1-h*h)*np.sin(a)]; d = d[d[:, 0] > -.12]; d[np.abs(d[:, 0]) < .14, 0] = 0; d = unit(d); return np.r_[d, d*[-1, 1, 1]]
def fold(b, at, r, skin, melt=.012, n=34, seed=0, both=False, one=False):
    """An egg cut from paper: flat sides, sharp folds."""
    at, r = np.array(at, float), np.broadcast_to(np.array(r, float), (3,)); U = sides(n, seed); G = np.linalg.norm(U/r, axis=1)
    def f(p): a = (p-at)/r @ U.T; k = a.argmax(1); return (a[np.arange(len(p)), k]-.955)/G[k], np.zeros(len(p))
    b.mass(f, at-r*1.15, at+r*1.15, skin, melt, False, both)
def bar(b, pts, rad, skin, melt=.012, both=True, n=26, seed=1, steps=1):
    """A leg or a tail of folded paper: thick line through points, flat all round."""
    P, R, T = path(pts, rad, steps, calm=True); U = sides(n, seed)
    def f(p):
        d = np.full(len(p), 9.); w = np.zeros(len(p))
        for a, c, ra, rc, ta, tc in zip(P[:-1], P[1:], R[:-1], R[1:], T[:-1], T[1:]):
            v = c-a; q = p-a; t = np.clip(q @ v/max(v @ v, 1e-9), 0, 1); e = ((q-t[:, None]*v) @ U.T).max(1)-(ra+(rc-ra)*t)*.96; m = e < d; d[m] = e[m]; w[m] = (ta+(tc-ta)*t)[m]
        return d, w
    b.mass(f, (P-R[:, None]*1.2).min(0), (P+R[:, None]*1.2).max(0), skin, melt, False, both)
LEAF = ((0, .50), (.22, .92), (.45, 1), (.72, .62), (1, 0)); STUB = ((0, .7), (.5, .9), (1, 0)); FLAME = ((0, .35), (.25, .95), (.5, 1), (.75, .55), (1, 0)); SCALE = ((0, .8), (.45, 1), (.8, .74), (1, .30))
def leaf(b, name, at, to, up, wide, skin, curl=0, sway=0, crease=.35, form=LEAF, thick=.10, fine=False):
    """A pointed leaf from `at` towards `to`, creased along the middle; curl: how far the tip bends towards `up`, sway: aside."""
    at, to = np.array(at, float), np.array(to, float); L = np.linalg.norm(to-at); d = (to-at)/L; up = np.array(up, float); up = unit(up-d*(up @ d)); s = np.cross(up, d); V, F, Q = [], [], []
    for t, w in form:
        c = at+d*L*t+up*curl*L*t*t+s*sway*L*np.sin(t*2.4)*t; h = wide*w; V += [c+s*h-up*h*crease, c, c-s*h-up*h*crease, c-up*(wide*thick+h*crease*.6)]; Q += [(0, t), (.5, t), (1, t), (.5, t)]
    for j in range(len(form)-1):
        a = j*4; c = a+4
        for x, y in ((0, 1), (1, 2), (2, 3), (3, 0)): F += [[a+x, c+x, a+y], [a+y, c+x, c+y]]
    n = len(V)-4; V.append(at); Q.append((.5, 0)); F += [[len(V)-1, y, x] for x, y in ((0, 1), (1, 2), (2, 3), (3, 0))]
    if form[-1][1] > 0: V.append(np.mean(V[n:n+4], 0)); Q.append((.5, 1)); F += [[len(V)-1, n+x, n+y] for x, y in ((0, 1), (1, 2), (2, 3), (3, 0))]
    b.piece(name, V, F, Q, skin, fine=fine)
def skin_at(b, o, d, far=.6):
    """Where the line from o along d comes out of the flesh."""
    t = np.linspace(0, far, 240); d = unit(np.array(d, float)); p = np.array(o)+t[:, None]*d; e = b.field(p); i = np.nonzero(e < 0)[0]; return p[i[-1]] if len(i) else p[0]
def colours(b):
    b.skin('red', '#CC3A2B', deep='#7C1B26', light='#F58A5E', brush=.07, grain=20, shade=.7, edge=.75); b.skin('cream', '#F7E8C6', deep='#D29C74', light='#FFFDF0', brush=.05, shade=.5); b.skin('dark', '#6B1F22', deep='#3C1218', light='#B0503C', brush=.05)
    b.skin('orange', '#EE6E2B', deep='#A8301F', light='#FFB25A', brush=.08, shade=.55); b.skin('yellow', '#F9B43C', deep='#D8682A', light='#FFE68C', brush=.07, shade=.5); b.skin('flame', '#DB4527', deep='#8E1F24', light='#FF9350', brush=.08, shade=.6); b.skin('gold', '#D9A23A', deep='#7E4A1C', light='#FFF0A0', brush=.05, edge=1, shade=.7); b.skin('scale', '#B02A24', deep='#7E1A22', light='#D9532F', brush=.05, shade=.55)
    cell = lambda n, p, s: (np.sin(np.floor(n[:, 0]*3.2+s)*12.99+np.floor(n[:, 1]*3.2+s)*78.2+np.floor(n[:, 2]*3.2)*37.7+np.floor(p[:, 1]*5)*4.1)*43758.5) % 1     # every flat side its own tint, as if cut from another sheet
    body = lambda p: (p[:, 1] < (.52 if b.name.endswith('a') else .56))*(1-smooth(np.abs(p[:, 0]), .10, .07)*smooth(p[:, 2], .12, .2))*(1-smooth(np.abs(p[:, 0]), .13, .09)*smooth(.34-p[:, 1], 0, .05)*(np.abs(p[:, 2]) < .24)); b.patch(lambda p, n, q: (cell(n, p, .3) > .62)*body(p), '#EA6547', on='flesh', much=.45); b.patch(lambda p, n, q: (cell(n, p, .3) < .22)*body(p), '#A92A28', on='flesh', much=.35)
    for g in ('mane', 'tuft'): b.patch(lambda p, n, q: smooth(q[:, 1], .55, 1), '#FFD770', on=g, much=.40); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 0]-.5), .02, .07))*smooth(q[:, 1], .05, .2)*(1-smooth(q[:, 1], .7, .95)), '#8E2A1E', on=g, much=.28)
    b.patch(lambda p, n, q: smooth(q[:, 1], .4, 1), '#FFE58E', on='fire', much=.7)
def round_head(b, name, c, R, rings, skip=None):
    """A mane: rings of leaves round the face. A ring: (how many, z of the root, radius of the root, length(turn), back, width, colours, seed); turn 0 = on top, 180 = under the chin."""
    c = np.array(c, float)
    for n, z, rr, long, back, wide, cols, seed, *more in rings:
        rnd = np.random.default_rng(seed)
        for i in range(n):
            t = (i+.5*(seed % 2))/n*360; a = np.radians(t); o = np.array([np.sin(a), np.cos(a), 0]); m = min(t, 360-t)
            if skip and skip(t, z): continue
            l = long(m)*(1+.16*(rnd.random()-.5)); root = c+[o[0]*R[0]*rr, o[1]*R[1]*rr, z]; d = unit(o+[0, 0, -back]); w = wide*(1+.2*(rnd.random()-.5)); k = cols[int(rnd.integers(len(cols)))] if not callable(cols) else cols(m)
            leaf(b, name, root, root+d*l, [0, 0, 1], w, k, curl=(more[0] if more else -.10), sway=(.16 if o[0] >= 0 else -.16)*(1 if m < 120 else -.6), crease=.40, fine=bool(i % 2) or rr < .7)
def cuff(b, x, y, z, r, n=8, l=.055):
    for s in (1, -1):
        b.lathe('cuff', [(r*.98, -.020), (r*1.30, -.030), (r*1.48, -.018), (r*1.20, .030), (r*.98, .034)], 'cream', (s*x, y, z), (0, 1, 0), n=11, more=1)
        for i in range(n): a = i/n*2*np.pi; o = np.array([np.sin(a), 0, np.cos(a)]); p = np.array([s*x, y, z])+o*r; leaf(b, 'cuff', p+[0, .022, 0]-o*.012, p+o*l*.72+[0, -.026+.018*(i % 2), 0], o*.3+[0, 1, 0], r*.52, 'cream', form=STUB, crease=.22, thick=.35, fine=True)
def fire(b, at, h, r, lean=(0, 0, 0)):
    """The flame at the end of the tail: paper leaves round a heart, open like a tulip, the tips blown one way."""
    at, lean = np.array(at, float), np.array(lean, float)
    for n, k, w, out, c, s in ((6, .70, .62, 1, ('flame', 'orange'), 0), (5, 1, .60, .52, ('orange', 'yellow'), 1), (3, .74, .46, .18, ('cream', 'yellow'), 0)):
        for i in range(n): a = (i+.5*s)/n*2*np.pi+.3; o = np.array([np.sin(a), 0, np.cos(a)]); kk = k*(1+.16*np.sin(i*2.4+s)); leaf(b, 'fire', at+o*r*.16*out, at+o*r*out*.95+np.array([0, h*kk, 0])+lean*kk, o, r*w, c[i % len(c)], curl=-.42*out, sway=.22, crease=.45, form=FLAME, fine=s == 1)
def young(b):
    colours(b)
    fold(b, (0, .335, .10), (.205, .20, .20), 'red', .02, 40, 2); fold(b, (0, .335, -.08), (.185, .175, .22), 'red', .02, 36, 5); fold(b, (0, .335, -.235), (.20, .185, .155), 'red', .02, 36, 9); fold(b, (0, .245, -.05), (.14, .10, .20), 'cream', .01, 26, 3); fold(b, (0, .36, .205), (.125, .155, .125), 'cream', .01, 30, 4)
    fold(b, (0, .735, .165), (.275, .215, .215), 'red', .02, 52, 1); fold(b, (0, .725, .325), (.058, .080, .115), 'red', .025, 26, 6); fold(b, (0, .600, .300), (.165, .085, .165), 'cream', .02, 40, 3); fold(b, (.170, .622, .225), (.118, .098, .128), 'cream', .02, 34, 7, both=True)
    fold(b, (.225, .895, .10), (.092, .092, .052), 'red', .012, 26, 4, both=True); fold(b, (.226, .893, .152), (.058, .058, .024), 'dark', .006, 22, 2, both=True)
    b.eye((.135, .724, .272), .098, (.30, .03, 1), iris='#D9691F', ring='#5E1F14', pupil='#3A1512', size=.93, dot=.70, open=(45, 48))
    b.limb([(.055, .822, .368), (.105, .862, .355), (.185, .868, .305), (.262, .835, .225)], [.020, .033, .034, .012], 'cream', .012, both=True); b.limb([(.060, .845, .368), (.052, .800, .385), (.088, .795, .378)], [.020, .019, .010], 'cream', .012, both=True)
    b.line([(.10, .875, .40), (.128, .853, .40), (.112, .834, .40), (.094, .845, .40), (.102, .858, .40)], .0070, '#E0B384', both=True, fade=False)
    b.lathe('gold', [(0, .024), (.030, .020), (.040, .004), (.041, -.012), (0, -.02)][::-1], 'gold', (0, .872, .362), (0, .35, 1), n=16, more=2)
    fold(b, (0, .662, .434), (.042, .026, .030), 'dark', .006, 24, 2); b.line([(0, .645, .47), (0, .605, .47)], .007, '#5A1C20', fade=False); b.line([(-.185, .632, .33), (-.135, .596, .39), (-.06, .583, .45), (0, .603, .47), (.06, .583, .45), (.135, .596, .39), (.185, .632, .33)], .0100, '#5A1C20')
    b.spots('cream', 9, .0055, '#B4694A', 4, lambda p, n: (p[:, 2] > .36) & (np.abs(p[:, 0]) > .06) & (p[:, 1] > .59), much=.6)
    bar(b, [(.135, .31, .125), (.142, .17, .135), (.142, .06, .14)], [.095, .078, .068], 'red', .015); fold(b, (.142, .052, .170), (.083, .056, .098), 'red', .012, 30, 8, both=True)
    fold(b, (.135, .30, -.235), (.105, .150, .135), 'red', .018, 32, 6, both=True); bar(b, [(.148, .22, -.25), (.150, .06, -.265)], [.082, .066], 'red', .015); fold(b, (.150, .052, -.235), (.082, .056, .098), 'red', .012, 30, 8, both=True)
    for z in (.262, -.142): 
        for x in (-.028, .028): b.line([(.146+x, .075, z-.005), (.146+x, .035, z+.008)], .0055, '#6E1820', both=True, fade=False)
    cuff(b, .142, .112, .138, .066, 8, .06); cuff(b, .150, .112, -.262, .064, 8, .06)
    bar(b, [(0, .40, -.34), (0, .385, -.43), (0, .43, -.495), (0, .52, -.49)], [.042, .032, .028, .024], 'red', .02, both=False, steps=3); fire(b, (0, .495, -.49), .225, .115, (0, 0, .05))
    ear = lambda t, z: z > .03 and (32 < t < 58 or 302 < t < 328)
    round_head(b, 'mane', (0, .70, .10), (.27, .245), (
        (15, .10, .88, lambda m: .13+.05*(m > 120)+.04*(m < 20), .60, .062, lambda m: 'yellow' if m > 60 else 'orange', 1), (16, .04, .86, lambda m: .175+.04*(m > 140), 1.0, .074, lambda m: 'orange' if m > 40 else 'yellow', 2), (15, -.03, .80, lambda m: .195, 1.55, .088, lambda m: 'flame' if m > 25 else 'orange', 3), (10, -.09, .62, lambda m: .20, 2.7, .095, lambda m: 'flame', 4), (5, -.13, .28, lambda m: .17, 4, .10, lambda m: 'flame' if m > 40 else 'orange', 6)), ear)
    for q in b.parts: # the back of the mane lies closer, so that a hand can reach his forehead and neck (tests/sky/touch.test.mjs)
        if q['name'] == 'mane': V = q['V']; r = np.hypot(V[:, 0], V[:, 1]-1.09); k = np.where((V[:, 2] < 0) & (V[:, 1] < 1.09), 1-.2*np.clip((r-.344)/.156, 0, 1), 1); V[:, 0] *= k; V[:, 1] = 1.09+(V[:, 1]-1.09)*k
    for x, y, l, c in ((0, .50, .17, 'cream'), (.06, .50, .15, 'cream'), (-.06, .50, .15, 'cream'), (.105, .52, .13, 'yellow'), (-.105, .52, .13, 'yellow')): leaf(b, 'tuft', (x, y, .285), (x*1.25, y-l, .355-abs(x)*.3), (0, 0, 1), .046, c, curl=-.15)
def grown(b):
    colours(b)
    fold(b, (0, .425, .125), (.185, .195, .185), 'red', .02, 40, 2); fold(b, (0, .425, -.08), (.160, .150, .22), 'red', .02, 36, 5); fold(b, (0, .430, -.25), (.165, .165, .155), 'red', .02, 36, 9); fold(b, (0, .325, -.06), (.115, .075, .20), 'cream', .01, 26, 3); fold(b, (0, .60, .15), (.13, .16, .14), 'red', .03, 32, 3)
    fold(b, (0, .775, .235), (.172, .155, .170), 'red', .02, 48, 1); fold(b, (0, .755, .375), (.050, .055, .115), 'red', .02, 26, 6); fold(b, (0, .668, .385), (.100, .070, .110), 'cream', .02, 40, 3); fold(b, (0, .618, .365), (.072, .045, .085), 'cream', .015, 30, 5); fold(b, (.112, .690, .285), (.072, .072, .10), 'red', .02, 30, 7, both=True)
    fold(b, (.150, .905, .150), (.062, .068, .036), 'red', .012, 26, 4, both=True); fold(b, (.150, .903, .187), (.038, .042, .018), 'dark', .006, 22, 2, both=True)
    b.eye((.093, .774, .318), .076, (.34, .02, 1), iris='#E58A2C', ring='#5E1F14', pupil='#3A1512', size=.90, dot=.56, open=(43, 35), high=.05)
    b.limb([(.028, .815, .402), (.070, .842, .392), (.125, .860, .350), (.195, .895, .255)], [.017, .026, .025, .006], 'cream', .010, both=True); b.limb([(.105, .846, .37), (.165, .838, .31), (.215, .848, .235)], [.018, .015, .004], 'cream', .010, both=True)
    b.lathe('gold', [(0, .020), (.024, .017), (.033, .004), (.034, -.010), (0, -.016)][::-1], 'gold', (0, .878, .375), (0, .45, 1), n=16, more=2)
    fold(b, (0, .725, .482), (.036, .024, .022), 'dark', .006, 24, 2); b.line([(0, .705, .50), (0, .665, .50)], .0050, '#5A1C20', fade=False); b.line([(-.100, .668, .40), (-.055, .645, .46), (0, .658, .49), (.055, .645, .46), (.100, .668, .40)], .0085, '#5A1C20')
    b.spots('cream', 10, .0042, '#8A3B2E', 4, lambda p, n: (p[:, 2] > .40) & (np.abs(p[:, 0]) > .035) & (p[:, 1] > .66), much=.7)
    bar(b, [(.125, .42, .125), (.140, .24, .150), (.142, .07, .145)], [.092, .070, .060], 'red', .015); fold(b, (.142, .048, .175), (.074, .052, .092), 'red', .012, 30, 8, both=True)
    fold(b, (.120, .375, -.255), (.092, .150, .130), 'red', .018, 32, 6, both=True); bar(b, [(.135, .28, -.22), (.145, .175, -.320), (.145, .06, -.305)], [.070, .050, .052], 'red', .015); fold(b, (.145, .048, -.275), (.072, .052, .090), 'red', .012, 30, 8, both=True)
    for z in (.262, -.190):
        for x in (-.044, 0, .044):
            for s in (1, -1): leaf(b, 'claw', (s*(.143+x), .036, z-.040-abs(x)*.25), (s*(.143+x), .010, z-.004-abs(x)*.25), (0, 1, .1), .013, 'gold', form=STUB, crease=.1, thick=1.2, fine=True)
    cuff(b, .142, .120, .146, .058, 8, .06); cuff(b, .145, .120, -.306, .050, 8, .06)
    for s in (1, -1): leaf(b, 'cuff', (s*.145, .15, -.345), (s*.15, .245, -.405), (0, .3, -1), .032, 'yellow', curl=.2)
    bar(b, [(0, .49, -.37), (0, .455, -.455), (0, .50, -.525), (0, .61, -.515), (0, .67, -.485)], [.036, .030, .028, .026, .022], 'red', .02, both=False, steps=3); fire(b, (0, .640, -.485), .27, .135, (0, 0, -.06))
    for j in range(6):                                                     # scales over the back, the tail end first
        z = -.335+j*.075; m = 8 if j % 2 else 9
        for i in range(m):
            a = np.radians((i-(m-1)/2)*(23 if j < 4 else 20)); o = np.array([0, .43, z]); d = np.array([np.sin(a), np.cos(a), 0]); p = skin_at(b, o, d); n = unit(b.slope(p[None])[0]*.5+d); e = unit(np.array([0, -.10, -1.])-n*(np.array([0, -.10, -1.]) @ n)); leaf(b, 'scales', p-e*.03+n*.004, p+e*.078+n*.020, n, .062, 'scale', form=SCALE, crease=.12, thick=.22, fine=True)
    b.patch(lambda p, n, q: np.maximum(smooth(np.abs(q[:, 0]-.5), .28, .35)*smooth(q[:, 1], .15, .3), smooth(q[:, 1], .72, .80)), '#F6B32C', on='scales', much=1); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 1]-.60), .03, .07))*(np.abs(q[:, 0]-.5) < .3), '#8E1F24', on='scales', much=.35)
    T = np.linspace(0, 2*np.pi, 33); ring = lambda t, out: (lambda o, d: skin_at(b, o, d)+unit(d)*out)(np.array([0, .47-.02*np.cos(t), .13]), np.array([np.sin(t), -.42*np.cos(t), np.cos(t)])); P = np.array([ring(t, .012) for t in T]); P = np.array([.25*P[i-1]+.5*P[i]+.25*P[(i+1) % 32] for i in range(32)]); P = np.r_[P, P[:1]]
    b.tube('band', P, .024, 'dark', n=8, more=1, flat=.4); b.patch(lambda p, n, q: (np.abs(np.abs(((q[:, 0]*2) % 1)-.5)-.5) < .16)*1., '#E8B548', on='band', much=.9)
    for t in (0, .52, -.52, 1.05, -1.05, 1.62, -1.62, 2.2, -2.2):
        p = P[int(round((t % (2*np.pi))/(2*np.pi)*32)) % 32]; o = unit(np.array([np.sin(t), 0, np.cos(t)])); b.lathe('bell', [(0, -.040), (.022, -.035), (.036, -.012), (.036, .008), (.022, .028), (.010, .034), (.010, .046), (0, .048)], 'gold', p+o*.034+[0, -.045, 0], (o[0]*.15, 1, o[2]*.15), n=10, more=1, fine=abs(t) > 1.1)
    b.patch(lambda p, n, q: 1-smooth(np.abs(q[:, 1]-.36), .02, .04), '#6A3A14', on='bell', much=.8)
    ear = lambda t, z: z > .06 and (30 < t < 52 or 308 < t < 330)
    round_head(b, 'mane', (0, .755, .10), (.205, .215), (
        (13, .135, .92, lambda m: .12+.05*(m > 60), .60, .056, lambda m: 'yellow' if m < 30 else 'orange' if m < 60 else 'cream' if m < 135 else 'orange', 1), (16, .08, .95, lambda m: .165+.08*(m > 130), .90, .068, lambda m: 'orange' if m < 30 else 'yellow' if m < 110 else 'orange' if m < 150 else 'yellow', 2), (16, .02, .92, lambda m: .20+.08*(m > 130), 1.35, .080, lambda m: 'orange' if m < 90 else 'flame', 3), (13, -.05, .86, lambda m: .23, 1.9, .088, lambda m: 'flame', 5), (9, -.10, .60, lambda m: .24, 3.0, .10, lambda m: 'flame' if m > 40 else 'orange', 4), (5, -.13, .26, lambda m: .21, 5, .10, lambda m: 'flame', 6)), ear, )
    for x, l in ((0, .155), (.042, .115), (-.042, .115)): leaf(b, 'beard', (x, .632, .408), (x*1.35, .625-l, .435-abs(x)), (0, 0, 1), .044, 'cream', curl=-.15)
    for x, y, l, c in ((0, .56, .24, 'yellow'), (.07, .57, .22, 'orange'), (-.07, .57, .22, 'orange')): leaf(b, 'tuft', (x, y, .30), (x*1.15, y-l, .345-abs(x)*.3), (0, 0, 1), .055, c, curl=-.10)
raw('snippo_a', young); raw('snippo_b', grown, flesh=12000); mane = lambda f: part(f, 'mane'); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
make('snippo',
  a=dict(tall=.66, mid=-.05, near=5600, glow=part('snippo_a', 'fire', k=.55), shine=part('snippo_a', 'gold', k=.8), stiff={'x_ruff': mane('snippo_a'), 'x_flame': part('snippo_a', 'fire'), 'head': part('snippo_a', 'gold'), 'chest': part('snippo_a', 'tuft')}, **K, bones='''
    hips  -      0 .35 -.22
    spine hips   0 .35 -.08
    chest spine  0 .36 .08
    neck  chest  0 .50 .11
    head  neck   0 .62 .14     > 0 .68 .42
    x_ruff head  0 .70 .06     > 0 .70 -.16
    ear_l head   .20 .85 .10   > .245 .95 .10
    tail1 hips   0 .395 -.36
    tail2 tail1  0 .39 -.44
    tail3 tail2  0 .45 -.495
    x_flame tail3 0 .51 -.49   > 0 .68 -.47
    fl1 chest .135 .30 .125
    fl2 fl1   .142 .18 .125
    fl3 fl2   .142 .065 .14    > .142 .03 .25
    hl1 hips  .14 .30 -.24
    hl2 hl1   .150 .17 -.23
    hl3 hl2   .150 .065 -.265  > .150 .03 -.15'''),
  b=dict(tall=1.42, mid=-.07, near=6900, quality=76, glow=part('snippo_b', 'fire', k=.55), shine=lambda p, c: .85*part('snippo_b', 'gold', 'bell', 'claw')(p, c)+.25*part('snippo_b', 'scales')(p, c), stiff={'x_ruff': mane('snippo_b'), 'x_flame': part('snippo_b', 'fire'), 'head': part('snippo_b', 'gold', 'beard'), 'chest': part('snippo_b', 'tuft', 'band', 'bell')}, **K, bones='''
    hips  -      0 .44 -.25
    spine hips   0 .44 -.08
    chest spine  0 .45 .10
    neck  chest  0 .58 .13
    head  neck   0 .70 .19     > 0 .72 .46
    x_ruff head  0 .75 .10     > 0 .74 -.16
    ear_l head   .135 .875 .15 > .165 .95 .15
    tail1 hips   0 .485 -.38
    tail2 tail1  0 .46 -.47
    tail3 tail2  0 .54 -.525
    tail4 tail3  0 .62 -.51
    x_flame tail4 0 .665 -.485 > 0 .88 -.52
    fl1 chest .125 .42 .125
    fl2 fl1   .140 .24 .145
    fl3 fl2   .142 .065 .145   > .142 .03 .25
    hl1 hips  .120 .39 -.26
    hl2 hl1   .142 .20 -.29
    hl3 hl2   .145 .065 -.305  > .145 .03 -.19'''))
