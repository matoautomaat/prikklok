"""THE HERD, 牛群: everybody of the Horned Kingdom out of one body, that of the Mooguard (mooguard.py). The body is bent as a whole (lean, broad, tall) and its bones with it, so all of them
can use the same clips (web/sky/echo/beasts/mooguard.js); what it wears, its weapon, its hide and its face are its own. A recipe of a rank is a few lines: hornlance.py, ironyoke.py, horncaptain.py.
    globals().update(rank(build=..., size=..., drop={pieces of the Mooguard that go}, wear=f(s), weapon=f(s) -> how far it reaches over the fist, hide='brown|black|white|grey', dress={piece: colours}, more=f(B, C, P)))
Everything a recipe adds is placed on the body of the Mooguard as it stands in its own recipe; the bending comes after it. A weapon is never bent, only moved along with the fist."""
import numpy as np, mooguard as M
from solid import *
from solid import arr, unit, step, spin
X, Y, Z = np.eye(3); GRIP, UP, OUT, FLAT, BASE, L_, R_, h, face, HS = M.GRIP, M.UP, M.OUT, M.FLAT, M.BASE, M.L_, M.R_, M.h, M.face, M.HS
at = lambda k, o=0., f=0.: GRIP+UP*k+OUT*o+FLAT*f
own = lambda P, k: (P-at(k)) @ np.stack([OUT, UP, FLAT], 1)                                              # a place -> along the edge, along the pole, across, from a point of the pole
def tool(a, k): R = np.stack([OUT, UP, FLAT], 1); r = np.abs(np.r_[a.lo, a.hi]).max()*1.8; return Solid(lambda P: a((P-at(k)) @ R), at(k)-r, at(k)+r)     # a solid drawn in x = edge, y = pole, z = across
def region(f, lo, hi): return Solid(f, arr(lo), arr(hi))
def scales(P, tall=.034, wide=.030, c=(0, 0, 0)):
    """Rows of small plates laced over each other: how high the skin is, 0..1, and how far from an edge."""
    y = P[:, 1]/tall; i = np.floor(y); u = np.arctan2(P[:, 0]-c[0], P[:, 2]-c[2])*.15/wide+.5*(i % 2); j = u-np.floor(u)-.5; t = y-i; e = np.minimum(.5-np.abs(j), np.where(t < .25, t+(.25-4*(np.abs(j)-.0)**2*.25)*0, t)); return (1-t)*.75+.25*(1-4*j*j), e

# ------------------------------------------------------------------ bending
class Bend:
    """y: pairs (where it was, where it goes); x, z: pairs (height before, how wide)."""
    def __init__(s, y=((0, 0), (1, 1)), x=((0, 1),), z=((0, 1),)): s.y, s.x, s.z = (arr(sorted(q)).astype(float) for q in (y, x, z))
    def up(s, y): a, b = s.y.T; return np.where(y < a[0], b[0]+(y-a[0]), np.where(y > a[-1], b[-1]+(y-a[-1]), np.interp(y, a, b)))
    def down(s, y): a, b = s.y.T; return np.where(y < b[0], a[0]+(y-b[0]), np.where(y > b[-1], a[-1]+(y-b[-1]), np.interp(y, b, a)))
    def __call__(s, P): P = arr(P).astype(float); y = P[..., 1]; return np.stack([P[..., 0]*np.interp(y, *s.x.T), s.up(y), P[..., 2]*np.interp(y, *s.z.T)], -1)
    def back(s, Q): y = s.down(Q[..., 1]); return np.stack([Q[..., 0]/np.interp(y, *s.x.T), y, Q[..., 2]/np.interp(y, *s.z.T)], -1)
LEAN = Bend(((0, 0), (.20, .225), (.455, .535), (.72, .815), (.80, .890), (1.2, 1.290)), ((0, .95), (.45, .88), (.60, .80), (.72, .86), (.82, .90), (1.2, .92)), ((0, 1), (.45, .88), (.65, .86), (.85, .95), (1.2, .96)))
BROAD = Bend(((0, 0), (.20, .18), (.455, .415), (.72, .690), (.80, .765), (1.2, 1.150)), ((0, 1.18), (.30, 1.20), (.50, 1.22), (.66, 1.27), (.78, 1.16), (.90, 1.06), (1.2, 1.08)), ((0, 1.10), (.45, 1.22), (.65, 1.20), (.82, 1.06), (1.2, 1.04)))
TALL = Bend(((0, 0), (.20, .215), (.455, .500), (.72, .790), (.80, .870), (1.2, 1.270)), ((0, 1.02), (.45, .98), (.68, 1.06), (.80, .98), (1.2, 1.)), ((0, 1), (1.2, 1.)))

# ------------------------------------------------------------------ weapons
def pole(s, a, b, stuff='wood', r=.0142, **k): s.sweep('pole', stuff, [at(x) for x in np.linspace(a, b, 5)], [r, r*1.03, r, r*.97, r*.94], 7, 6, detail=lambda t, q: .05*np.sin(t*40+q*2), bone='x_club', **k); s.solid('butt', 'iron', limb([at(a-.02), at(a-.008), at(a+.026), at(a+.036)], [.010, r*1.35, r*1.4, r*1.05], n=7), 56, bone='x_club', cell=.003)
def tuft(s, k, long=.13, down=.8): a = np.linspace(0, 2*np.pi, 8, endpoint=False); w = np.cos(a)[:, None]*OUT+np.sin(a)[:, None]*FLAT; s.mane('tassel', 'tassel', at(k)+w*.012, w*.75-UP*down, size=.0170, long=long, fall=.9, wave=.10, sides=4, rows=4, flat=.6, seed=6, bone='x_club')
def spear(s):
    """A leaf of steel between two horns: the sign of the herd on a stick."""
    K = .60; pole(s, -.46, K-.02, 'wood', .0135); leaf = tool(keep(prism([(0, .275), (.026, .190), (.034, .120), (.022, .045), (.012, .010), (-.012, .010), (-.022, .045), (-.034, .120), (-.026, .190)], 'xy', (-.02, .02)), region(lambda P: np.abs(P[:, 2])*3.2+np.abs(P[:, 0])*.34-.0135, [-.1, -.1, -.05], [.1, .4, .05]), .001), K); s.solid('blade', 'steel', leaf, 150, lambda P, N: -.0006*dents(P, 40, 3), bone='x_club', cell=.0026, dense=1.3)
    for i, x in enumerate((-1, 1)): s.sweep(f'prong{i}', 'horn', [at(K+.004, x*.010), at(K+.000, x*.055), at(K+.030, x*.092), at(K+.095, x*.100)], [.016, .0155, .011, .002], 6, 6, bone='x_club')
    s.solid('socket', 'brass', melt(.003, limb([at(K-.05), at(K-.03), at(K+.012), at(K+.026)], [.0170, .0215, .0235, .0140], n=7), ring(at(K-.036), .019, .006, UP)), 110, bone='x_club', cell=.003); tuft(s, K-.05); return K+.275
def hammer(s):
    """A block of black iron as large as its own head, a bull's face on the side that strikes."""
    K = .60; pole(s, -.42, K-.06, 'wood', .0185); b = box((0, 0, 0), (.150, .088, .084), .012); face_ = melt(.006, b, box((.150, 0, 0), (.022, .098, .094), .010), box((-.150, 0, 0), (.018, .096, .092), .010)); eyes_ = melt(.001, *[box((.172, .028, z), (.012, .009, .020), .002, spin(X, 24*np.sign(z))) for z in (-.040, .040)])
    s.solid('blade', 'iron', tool(cut(face_, eyes_, .003), K), 300, lambda P, N: -.0026*dents(P, 20, 3)-.0010*dents(P, 50, 5), bone='x_club', cell=.0038, dense=1.35); s.solid('band', 'brass', tool(melt(.002, *[box((x, 0, 0), (.013, .094, .090), .006) for x in (-.07, .07)]), K), 110, bone='x_club', cell=.0035)
    for i, z in enumerate((-1, 1)): s.sweep(f'prong{i}', 'horn', [at(K+.055, .125, z*.060), at(K+.075, .135, z*.120), at(K+.130, .150, z*.140), at(K+.190, .165, z*.118)], [.024, .021, .014, .002], 7, 6, bone='x_club')
    s.solid('socket', 'brass', limb([at(K-.13), at(K-.10), at(K-.086)], [.0215, .0290, .0270], n=6), 70, bone='x_club', cell=.003); return K+.19
def moon(s):
    """A crescent glaive: one great curved edge, like the moon between two horns."""
    K = .50; pole(s, -.48, K-.02, 'wood', .0140); O = [(-.030, .000), (-.044, .060), (-.052, .140), (-.046, .230), (-.020, .320), (.030, .395), (.100, .440), (.082, .372), (.066, .330), (.112, .330), (.150, .300), (.176, .240), (.184, .170), (.172, .100), (.140, .045), (.098, .018), (.120, .070), (.108, .086), (.060, .040), (.024, .004)]
    s.solid('blade', 'steel', tool(keep(prism(O, 'xy', (-.02, .02)), region(lambda P: np.abs(P[:, 2])*2.4+(P[:, 0]-.02)*.06-.0160, [-.1, -.1, -.05], [.3, .5, .05]), .001), K), 340, lambda P, N: -.0007*dents(P, 34, 3), bone='x_club', cell=.0030, dense=1.3)
    s.solid('socket', 'brass', melt(.004, limb([at(K-.06), at(K-.03), at(K+.010), at(K+.030)], [.0180, .0240, .0260, .0150], n=7), ring(at(K-.04), .022, .007, UP), tool(ball((-.012, .010, 0), (.034, .026, .024)), K)), 140, bone='x_club', cell=.003); tuft(s, K-.055, .17); return K+.44

# ------------------------------------------------------------------ armour
def cuirass(s, lo=.478, hi=.735, wide=.168, gap=.006, thick=.014, tris=620, name='plate', stuff='iron', detail=None):
    t = M.trunk(); dip = lambda P: hi-.050*step(.09, .0, np.abs(P[:, 0]))*(P[:, 2] > 0); w = region(lambda P: np.maximum(np.maximum(P[:, 1]-dip(P), lo-.02*np.cos(np.arctan2(P[:, 0], P[:, 2]))-P[:, 1]), np.abs(P[:, 0])-wide), [-.3, .40, -.3], [.3, .80, .3]); s.solid(name, stuff, crust(t, w, gap, thick, .004, .012), tris, detail or (lambda P, N: .0060*scales(P)[0]-.003), cell=.0042, dense=1.5)
def shoulders(s, r=(.098, .084, .106), up=.012, out=.014, tris=170, rows=3, stuff='iron', name='pauldron'):
    """Plates over each other on both shoulders."""
    c = L_['shoulder']+[out, up, 0]
    for i in range(rows): k = 1-.07*i; q = c+arr([.022*i, -.030*i, 0]); n = unit(arr([.62, .78, 0])); s.solid(f'{name}{i}', stuff, crust(ball(q, arr(r)*k), region(lambda P, q=q, n=n: .018+.010*i-(P-q) @ n, q-.16, q+.16), .002, .011, .003), tris-30*i, lambda P, N: -.0016*dents(P, 26, 3), bone='pl1', both=True, cell=.0036, dense=.9)
def helm(s, reach=.075, low=-.075, holes=False, tris=420, stuff='iron'):
    """Over the skull; the horns and ears go through it. reach: how far down the nose; holes: it covers the face and leaves slits for the eyes."""
    b = M.skull_(); slit = lambda P: np.linalg.norm(((M.half(P)-M.EC) @ np.stack([M.EL, M.EU], 1))/[.050, .0185], axis=1)-1
    def w(P): x, u, v = face(P).T; a = np.maximum(u-reach+(0 if holes else 1.4*np.maximum(np.abs(x)-.030, -.0)), low-v)*HS; return np.maximum(a, -slit(P)*.018) if holes else a
    s.solid('helm', stuff, crust(b, region(w, b.lo-.03, b.hi+.03), .004, .010, .0035, .010), tris, lambda P, N: -.0018*dents(P, 26, 3)+.004*np.exp(-(face(P)[:, 0]/.007)**2), bone='head', cell=.0030, dense=1.3)
def greaves(s, stuff='iron'): A, F, N = L_['hock'], L_['fetlock'], L_['knee']; s.solid('greave', stuff, crust(limb([A+(F-A)*.10, A+(F-A)*.55, F], [.036, .035, .040], n=9), region(lambda P: np.maximum(np.maximum(P[:, 1]-.170, .070-P[:, 1]), A[2]-.035-P[:, 2]), [.08, 0, -.25], [.3, .22, .1]), .003, .009, .003), 110, lambda P, N: -.0014*dents(P, 30, 3), bone='hl3', both=True, cell=.0036); s.solid('kneecap', stuff, crust(ball(N+[0, .004, .010], (.056, .060, .052)), region(lambda P: N[2]+.006-P[:, 2], N-.1, N+.1), .002, .010, .003), 90, lambda P, N: -.0014*dents(P, 30, 4), bone='hl2', both=True, cell=.0036)
def shield(s, r=.165, at_=(.395, .470, .030)):
    """A round one on the left arm: wood, an iron rim, a bull's head in the middle."""
    c = arr(at_); n = unit(arr([1, .10, .30])); e1 = unit(np.cross(Y, n)); e2 = np.cross(n, e1); O = [(0, .030), (r*.35, .027), (r*.75, .013), (r*.95, .002), (r, -.004), (r*.98, -.012), (r*.90, -.008), (r*.4, .012), (0, .016)]
    s.solid('shield', 'wood', turned(O, c, n, round=.001), 240, lambda P, N: -.0020*dents(P, 20, 3)+.003*np.exp(-((np.linalg.norm((P-c)-((P-c) @ n)[:, None]*n, axis=1)-r*.93)/.007)**2), bone='pl2', cell=.0034, dense=1.5)
    s.solid('boss', 'brass', melt(.004, ball(c+n*.030, .034), *[limb([c+n*.034+e1*t*.018+e2*.012, c+n*.046+e1*t*.060+e2*.022, c+n*.040+e1*t*.080+e2*.066], [.013, .011, .003], n=8) for t in (-1, 1)], limb([c+n*.044, c+n*.050-e2*.040], [.020, .012], n=4)), 150, bone='pl2', cell=.0032, dense=1.1)
    return c, n
def cape(s, wide=.20, top=.775, low=.135, stuff='cloth'):
    r = np.random.default_rng(12); teeth = r.uniform(.90, 1., 13); hem = lambda u: np.interp(u*12, np.arange(13), teeth); s.cloth('cape', stuff, lambda u, v: np.c_[(u-.5)*2*(wide*(.84+.55*v)), top-(top-low)*v+.03*np.cos((u-.5)*3)*(1-v), -.140-.085*np.sin(np.minimum(v*1.7, 1)*1.57)-.090*v+.10*(np.abs(u-.5)*2)**2.2*(1-.5*v)], (70, 70), 300, hem, folds=lambda u, v: .014*np.sin(u*2*np.pi*4.2+.9*np.sin(v*3))*step(.04, .6, v), detail=lambda P, N: .0007*noise(P, 60, 2), turn=True, bone='x_cape')
    s.solid('clasp', 'brass', both(ball((.118, .792, .060), (.030, .030, .020)), 0), 110, bone='chest', cell=.0034)
CAPE = 'x_cape chest 0 .760 -.140 > 0 .30 -.26'
def flags(s):
    """Two small banners on its back, as the old generals wore them."""
    for i, x in enumerate((-1, 1)):
        a, b = arr([x*.060, .640, -.150]), arr([x*.215, 1.255, -.245]); s.sweep(f'staff{i}', 'wood', [a, (a+b)/2, b], [.0100, .0095, .0080], 6, 3, bone='chest'); d = unit(b-a); side = unit(arr([x*1., .05, -.35])); s.cloth(f'flag{i}', 'cloth', lambda u, v, b=b, d=d, side=side: b-d*(.010+.25*v)[:, None]+side*(.006+u*(.205-.175*v))[:, None], (30, 30), 64, folds=lambda u, v: .012*np.sin(u*9+2*v)*u, turn=x > 0, bone='chest'); s.cloth(f'flagb{i}', 'cloth', lambda u, v, b=b, d=d, side=side: b-d*(.010+.25*v)[:, None]+side*(.006+u*(.205-.175*v))[:, None], (30, 30), 64, folds=lambda u, v: -.012*np.sin(u*9+2*v)*u, turn=x < 0, bone='chest'); s.solid(f'tip{i}', 'brass', limb([b, b+d*.030], [.013, .004], n=4), 30, bone='chest', cell=.003, crumbs=10)
def horns(s, way, r, name='horn'):
    """A pair, both whole. way: from the head outward, as of the left one."""
    r0 = h(.052, .010, -.032); s.sweep(name, 'horn', [r0-[.030, .002, 0], *[r0+arr(q) for q in way]], r, 9, 10, detail=lambda t_, a: -sum(d*np.exp(-((t_+.010*np.sin(a+3*c)-c)/w)**2) for c, w, d in M.GROOVE)+.03*np.sin(a*3), bone='head', both=True)
FORWARD, WIDE, CROWN = [(.050, .004, .010), (.110, .030, .050), (.130, .085, .130), (.105, .165, .205)], [(.050, .004, 0), (.140, -.010, .005), (.215, .040, .025), (.225, .135, .050)], [(.045, .010, 0), (.105, .070, -.005), (.125, .180, -.020), (.085, .300, -.005)]

# ------------------------------------------------------------------ the recipe of one of them
HIDES = dict(black=('#0c090d', '#221a1f', '#463a3c', '#8d7a70'), brown=('#1d0f0a', '#5a2d18', '#9a5a30', '#dba468'), white=('#6d5a52', '#b9a594', '#e9dcc6', '#fffaf0'), grey=('#1b1b22', '#454650', '#7d7f88', '#c4c4c6'), cream=('#6a4a34', '#b98f66', '#e6c798', '#fff0d0'), red=('#240d0a', '#6d2a1a', '#ae5634', '#e6a678'))
SKIN = ('body', 'head', 'jaw', 'ear', 'tail', 'hand_l', 'hand_r')
def rank(build=None, size=1., drop=(), wear=None, weapon=None, hide='black', hair=None, dress=None, more=None, extra='', without=(), quality=78, near=8900, middle=4100, far=2300, hold=(), patches=False, top=1.19, seed=9, **pack):
    W = build or Bend(); drop = set(drop)|({'blade', 'socket', 'pole', 'butt', 'tassel'} if weapon or weapon is False else set()); shift = W(GRIP)-GRIP
    def shape(s):
        raw, first, added = {n: getattr(s, n) for n in ('put', 'solid', 'sweep', 'cloth', 'mane')}, [True], set()
        def put(name, stuff, hi, lo, bone=None, **k):
            if first[0] and name in drop: return None
            f = (lambda V: arr(V)+shift) if bone == 'x_club' else W; g = lambda q: (f(q[0]), q[1]); return raw['put'](name, stuff, g(hi), g(lo), bone=bone, **k)
        skip = lambda n: (lambda name, *a, **k: None if first[0] and name in drop else raw[n](name, *a, **k)); s.put = put; [setattr(s, n, skip(n)) for n in ('solid', 'sweep', 'cloth', 'mane')]
        keep_ = M.weapon; M.weapon = (lambda s: None) if weapon or weapon is False else keep_; M.shape(s); M.weapon = keep_; first[0] = False
        if weapon: weapon(s)
        if wear: wear(s)
    def paint(B):
        from coat import mix, ramp, ss
        Q = B.P*B.h; w = B.on(*{p['name'] for p in B.pieces if p['bone'] == 'x_club'}) if any(p['bone'] == 'x_club' for p in B.pieces) else np.zeros(len(Q), bool); P = np.where(w[:, None], Q-shift, W.back(Q)); B.P = P/B.h
        old = M.black; M.black = old if patches else (lambda P, v=-9. if hide in ('white', 'cream') else 9.: (np.full(len(P), v), np.full(len(P), v))); C = M.paint(B); M.black = old; lum = C @ [.35, .5, .15]; x, u, v = face(P).T
        if weapon: m = B.on('blade'); q = .46+.55*(B.fbm(14, 5, m=m)-.5)+.45*B.slope[m]+.35*B.wear[m]; C[m] = ramp(q, *(DARK if weapon is hammer else IRON))*(1 if weapon is hammer else ss(.0, .5, B.pit[m])[:, None]*.25+.75); lum[m] = C[m] @ [.35, .5, .15]; B.glow[m] = 0; B.shine[m] = .5      # nothing is left of the paint of the cleaver
        def dye(m, cols, lo=.02, hi=.80): C[m] = ramp((lum[m]-lo)/(hi-lo), *cols)
        if not patches: pale = hide in ('white', 'cream'); lo, hi = (.30, .95) if pale else (.01, .42); skin = B.on(*SKIN); lum = np.where(skin & (lum > .40), .12+(lum-.40)*.45, lum) if not pale else np.where(skin & (lum < .30), .42+lum*.9, lum); m = B.on(*SKIN); soft = np.where(B.on('head', 'jaw'), ss(.215, .190, u), 1.); eye = np.linalg.norm(M.half(P)-M.EC, axis=1); m2 = m & ~(B.on('head') & (eye < .034)); c = ramp((lum[m2]-lo)/(hi-lo), *HIDES[hide]); C[m2] = mix(C[m2], c, soft[m2])
        for n, cols in {**({'fringe': hair, 'tuft': hair} if hair else {}), **(dress or {})}.items():
            m = B.on(n)
            if n == 'apron': lum[m] = .40+.34*(B.fbm(9, 6, m=m)-.5)+.34*B.slope[m]      # no patch and no flour: it is a tabard here
            dye(m, cols)
        if more: more(B, C, P)
        return C
    lines = []; import re
    for l in (M.PACK['bones']+'\n'+extra).split('\n'):
        q = l.split()
        if not q or q[0] in without: continue
        f = (lambda p: p+shift) if q[0] == 'x_club' else W; n = [i for i, t in enumerate(q) if re.fullmatch(r'-?\d*\.?\d+', t)]
        for a, b, c in zip(n[::3], n[1::3], n[2::3]): p = f(arr([float(q[a]), float(q[b]), float(q[c])])); q[a], q[b], q[c] = (f'{t:.4f}' for t in p)
        lines.append(' '.join(q))
    names = ('blade', 'apron', 'eyes', "eyes'", 'teeth', 'horn', "horn'", 'shield', 'cape', 'flag0', 'flag1', 'flagb0', 'flagb1', *hold)
    def stay(u):
        import kit, json; z = np.load(f'{kit.OUT}/bare.npz'); k = [i for i, p in enumerate(json.load(open(f'{kit.OUT}/pieces.json'))) if p['name'] in names]; on = np.zeros(len(z['V']), bool); on[z['F'][np.isin(z['of'], k)]] = True; d, i = Tree(z['U']).query(u); return on[i] & (d < 1e-3)
    reach = {spear: .875, hammer: .79, moon: .94, None: .82}.get(weapon, 0); high = max(float(W(arr([0, top, 0]))[1]), float((GRIP+shift+UP*reach)[1]) if weapon is not False else 0)
    return dict(SEED=seed, CELL=M.CELL, SIZE=1024, shape=shape, paint=paint, PACK=dict(tall=2.524*size*high, near=near, middle=middle, far=far, size=1024, quality=quality, small=dict(near=3000, middle=1800, far=1200), hold=stay, bones='\n'.join(lines), **pack))
GOLD, IRON, DARK, RED, BLUE, BONE = ('#3d2210', '#8c5c20', '#cf9a3a', '#ffe7a0'), ('#1b1c22', '#4a4d57', '#8b9099', '#e2e6ea'), ('#0c0b0f', '#26242b', '#504c55', '#a09aa0'), ('#3a0a0c', '#8a1c1c', '#c63a2a', '#ff9a66'), ('#0d1a30', '#1f4366', '#3f7f9c', '#a6d6da'), ('#4a3a2a', '#9c8460', '#d8c49a', '#fff4d8')
def laced(B, C, P, name='plate', cord=(.55, .12, .10), trim=True, lo=.495, hi=.722):
    """The plates of a cuirass: a dark line under each, a red lace, a gold border."""
    from coat import mix, ss, ramp; m = B.on(name); t, e = scales(P[m]); C[m] = mix(C[m], arr([.03, .025, .03]), .75*ss(.14, .03, e)); y = P[m, 1]/.034; f = y-np.floor(y); C[m] = mix(C[m], arr(cord), .8*(np.abs(f-.72) < .09)*ss(.16, .22, e)); lum = C[m] @ [.35, .5, .15]
    if trim: C[m] = mix(C[m], ramp(.35+lum, *GOLD), np.maximum(ss(lo, lo-.006, P[m, 1]), ss(hi, hi+.006, P[m, 1]-0*lum)))
