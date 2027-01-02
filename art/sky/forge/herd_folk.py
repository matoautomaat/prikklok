"""THE PEACEFUL ONES of the Horned Kingdom 牛角王国: who forges, cooks, sells and sweeps there. The body of the herd (herd.py), but another face: round dark eyes with a light in them, no frown, a closed mouth; and
fully dressed: a shirt to the neck, sleeves to the wrist, a skirt or a gown, a scarf. Recipes: hornsmith.py, horncook.py.
    globals().update(folk(build, size, wear=f(s), tool=f(s) or False, ...))      the rest as in herd.rank"""
from herd import *
import herd
from types import SimpleNamespace as NS
# ------------------------------------------------------------------ the face: these are words of mooguard.py, said again before it draws
def calm():
    M.LIP = lambda x: -.0905+.0035*np.cos(np.clip(np.abs(x)/.055, 0, 1)*np.pi)*-1+.004*step(.046, .066, np.abs(x))      # closed, the corners a little up
    M.FROWN = tuple((c, m, w, 0.) for c, m, w, _ in M.FROWN); M.BROW = [(.000, .150, -.012), (.022, .118, .000), (.046, .080, .006), (.070, .056, .002), (.092, .052, -.012)]
    M.EL = unit(M.fd(-.90, .30, .06)); M.EL = unit(M.EL-M.EN*(M.EL @ M.EN)); M.EU = np.cross(M.EN, M.EL); M.EU = M.EU*np.sign(M.EU @ -M.HL); M.ES = arr([.0265, .0250, .0165])*HS; M.EC = h(*M.EYE)+M.EN*.0105+M.EU*.003
def eyes(B, C, P):
    """Dark brown, a light above, a soft rim; nothing of the ember is left."""
    from coat import mix, ss, hexa, ramp
    m = B.on('eyes'); q = M.half(P[m])-M.EC; s_, t_ = q @ M.EL/M.ES[0], q @ M.EU/M.ES[1]; e = np.hypot(s_, t_); c = mix(hexa('#150a08')*np.ones((len(e), 1)), hexa('#6a3a1e'), ss(.35, .85, e)*ss(.3, -.5, t_)); c = mix(c, hexa('#241310'), ss(.86, 1., e)); light = ss(.30, .20, np.hypot(s_+.22, t_-.34)); C[m] = mix(c, np.ones(3), .95*light); B.glow[m] = .25*light; B.shine[m] = .9
    m = B.on('head'); q = M.half(P[m])-M.EC; d = np.hypot(q @ M.EL/M.ES[0], q @ M.EU/M.ES[1]); lum = C[m] @ [.35, .5, .15]; B.glow[m] = np.where(d < 3.4, 0, B.glow[m]); C[m] = mix(C[m], FOLK.skin*(.75+.5*lum[:, None]), ss(3.3, 2.2, d)); C[m] = mix(C[m], hexa('#2a1712'), .85*ss(1.26, 1.08, d))
herd.HIDES['chestnut'] = ('#1c0d0a', '#4f241a', '#84483a', '#b48470')
FOLK = NS(skin=arr([.5, .3, .2]))
# ------------------------------------------------------------------ clothes
def shirt(s, lo=.455, hi=.800, wide=.215, stuff='cloth', tris=560): M_ = M.trunk(); w = region(lambda P: np.maximum(np.maximum(P[:, 1]-hi+.030*step(.09, 0, np.abs(P[:, 0]))*(P[:, 2] > 0), lo-P[:, 1]), np.abs(P[:, 0])-wide), [-.32, .40, -.3], [.32, .86, .3]); s.solid('shirt', stuff, crust(M_, w, .009, .011, .004, .012), tris, lambda P, N: .0035*noise(P*[1, .45, 1], 20, 4)+.0008*noise(P, 70, 2), cell=.0042, dense=1.3)
def sleeves(s, stuff='cloth'):
    for side, k, put in (('l', L_, lambda q: q), ('r', {**L_, **{k: arr(v) for k, v in M.POSE.items()}}, mirror)):
        A, E, W = k['shoulder'], k['elbow'], k['wrist']; lim = lambda p, r, n: put(limb(p, r, n=n)); fold = lambda P, N: .0035*noise(P*[1, .6, 1], 26, 5)
        s.solid(f'sleeve{side}1', stuff, lim([A+[.004, .020, 0], A+(E-A)*.5, E+(A-E)*.02], [.101, .088, .074], 9), 150, fold, bone=f'p{side}1', cell=.0038); s.solid(f'sleeve{side}2', stuff, lim([E, E+(W-E)*.5, W-(W-E)*.02], [.074, .068, .063], 9), 120, fold, bone=f'p{side}2', cell=.0036); s.solid(f'cuff{side}', 'cloth', lim([E+(W-E)*.84, W], [.0675, .0670], 5), 70, bone=f'p{side}2', cell=.0034)
def under(B, C, P, lo=.44, hi=.79, cloth='shirt'):
    """The skin below the clothes has the colour of the clothes: from far, with few triangles, it never shows through."""
    c = np.median(C[B.on(cloth)], 0)*.82; b = B.on('body'); arm = np.zeros(len(P), bool)
    for k, m_ in ((L_, 1), ({**L_, **{q: arr(v) for q, v in M.POSE.items()}}, -1)):
        for a, e in (('shoulder', 'elbow'), ('elbow', 'wrist')): A, E = k[a]*[m_, 1, 1], k[e]*[m_, 1, 1]; t = np.clip((P-A) @ (E-A)/((E-A) @ (E-A)), 0, .97 if e == 'wrist' else 1); arm |= np.linalg.norm(P-A-t[:, None]*(E-A), axis=1) < .088
    C[b & (arm | (P[:, 1] > lo) & (P[:, 1] < hi))] = c
def gown(s, low=.120, flare=.120, stuff='cloth', name='gown'):
    r = np.random.default_rng(5); teeth = r.uniform(.965, 1., 15); hem = lambda u: np.interp(u*14, np.arange(15), teeth)
    def round_(u, v): a = np.radians(-180+360*u); w = M.WAIST(a, .018+.060*step(-.06, .35, v)+flare*v); return w+np.c_[np.zeros(len(u)), .480-(.480-low)*v, -.012*v]
    s.cloth(name, stuff, round_, (110, 50), 620, hem, folds=lambda u, v: .011*np.sin(u*2*np.pi*13+1.2*np.sin(v*3))*step(.05, .5, v), detail=lambda P, N: .0007*noise(P, 60, 2))
def pinafore(s, low=.17, stuff='apron', name='front'):
    """A white apron over a gown."""
    r = np.random.default_rng(4); e = r.uniform(.94, 1., 9)
    def sheet(u, v): a = np.radians((u-.5)*(62+10*v)); w = M.WAIST(a, .046+.064*step(-.06, .35, v)+.124*v*(.480-low)/.360); return w+np.c_[np.zeros(len(u)), .486-(.486-low)*v, -.012*v]
    s.cloth(name, stuff, sheet, (40, 50), 200, lambda u: np.interp(u*8, np.arange(9), e), folds=lambda u, v: .006*np.sin(u*15+.8*np.sin(v*4))*step(.05, .6, v), detail=lambda P, N: .0006*noise(P, 70, 2))
def scarf(s, stuff='cloth', name='scarf'):
    """Round the neck, the knot in front."""
    a = np.linspace(0, 2*np.pi, 21); c = arr([0, .800, .055]); ring_ = c+np.c_[.128*np.sin(a), .020*np.cos(a)*-1, .118*np.cos(a)]; s.sweep(name, stuff, ring_, .030, 6, 20, .8, detail=lambda t, b: .14*np.sin(t*70+b*2), bone='chest')
    for i, e in enumerate(([.040, -.150, .030], [-.034, -.110, .034])): k = c+arr([.006, -.018, .124]); s.sweep(f'scarfend{i}', stuff, [k, k+arr(e)*.5+[0, 0, .014], k+e], [.020, .024, .016], 5, 5, .45, bone='chest')
def cap(s, reach=.030, stuff='cloth', name='cap', thick=.010, tris=260):
    """A cloth over the top of the head, between the horns and behind the ears."""
    b = M.skull_(); w = region(lambda P: (lambda q: np.maximum(q[:, 1]-reach+.9*np.maximum(np.abs(q[:, 0])-.030, 0), -.062-q[:, 2])*HS)(face(P)), M.HO-.3, M.HO+.3); s.solid(name, stuff, crust(b, w, .004, thick, .004, .010), tris, lambda P, N: .0026*noise(P, 34, 4), bone='head', cell=.0032, dense=1.2)
SMALL = [(.046, .004, .006), (.092, .030, .012), (.112, .085, .016), (.096, .135, .010)]
def folk(build, size, wear, tool=False, drop=(), skin='#6b4028', more=None, near=7600, middle=3400, far=1900, **k):
    from coat import hexa
    calm(); FOLK.skin = hexa(skin)
    def more_(B, C, P): eyes(B, C, P); under(B, C, P, lo=.20 if any(p['name'] == 'gown' for p in B.pieces) else .44); more and more(B, C, P)
    return rank(build, size, drop=('lid', 'knob', 'rope0', 'rope1', 'horn', 'stump', 'cord', 'end0', 'end1', 'strap', 'knot', 'teeth', 'ring', 'wrap_l', 'wrap_r', *drop), wear=wear, weapon=tool, more=more_, near=near, middle=middle, far=far, quality=k.pop('quality', 72), **k)
