"""The Ash Halberdier: elite guard of the open Demon Castle. A tall guard of lava that went cold in the shape of armour: thick slabs, chipped at the rim, and
between the slabs the fire that is still inside. One great seam runs from its left shoulder over the breast to its right hip and splits the closed helmet on
the way. Its crown is slag that set in six-sided columns, as basalt does; the same columns stand on its left shoulder. A cloak of ash, still burning at the hem.
The halberd is a piece of its own on a bone of its own (x_club, as the clapper of the Bell Warden), so it can swing, drop or be left out.
Everything is made here; nothing from the library or from outside. The bones have the names of the Hundred Wicks (hips spine chest neck head, pl1-3, hl1-3).
    /home/user/tools/paintenv/bin/python art/sky/forge/forge.py art/sky/forge/halberdier.py --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 7, .0036, 1024
# its left side; the right arm (POSE, written as if it were a left one) is bent, the fist in front, round an upright shaft
SK = dict(hips=(0, .515, -.004), waist=(0, .600, 0), chest=(0, .712, -.008), neck=(0, .826, -.014), head=(0, .922, .012), shoulder=(.146, .792, -.016), elbow=(.226, .636, -.044), wrist=(.276, .496, .008), hand=(.292, .440, .036),
          hip=(.060, .500, -.004), knee=(.084, .290, .012), ankle=(.102, .056, -.024), toe=(.128, .014, .078))
POSE = dict(elbow=(.232, .640, -.052), wrist=(.268, .545, .066), hand=(.274, .522, .118))
GRIP, OUT = arr([-.262, .520, .136]), unit(arr([-.74, 0, .67]))                               # where the shaft goes through the fist; the way the edge of the blade looks
t = lambda v: ' '.join(f'{x:.4f}' for x in v); L_, R_ = {k: arr(v) for k, v in SK.items()}, {k: arr(v)*[-1, 1, 1] for k, v in {**SK, **POSE}.items()}
def blade_stays(u):
    """The flat blade would be the first thing the reducer throws away, and it is what you see from far."""
    import kit, json; z = np.load(f'{kit.OUT}/bare.npz'); k = [i for i, p in enumerate(json.load(open(f'{kit.OUT}/pieces.json'))) if p['name'] in ('blade', 'hook')]; on = np.zeros(len(z['V']), bool); on[z['F'][np.isin(z['of'], k)]] = True; d, i = Tree(z['U']).query(u); return on[i] & (d < 1e-3)
PACK = dict(tall=3.0, near=8900, middle=4000, far=1700, size=1024, quality=78, hold=blade_stays, bones=f"""
    hips - {t(L_['hips'])}\nspine hips {t(L_['waist'])}\nchest spine {t(L_['chest'])}\nneck chest {t(L_['neck'])}\nhead neck 0 .872 .004 > 0 .97 .01
    pl1 chest {t(L_['shoulder'])}\npl2 pl1 {t(L_['elbow'])}\npl3 pl2 {t(L_['wrist'])} > {t(L_['hand'])}
    pr1 chest {t(R_['shoulder'])}\npr2 pr1 {t(R_['elbow'])}\npr3 pr2 {t(R_['wrist'])} > {t(R_['hand'])}
    x_club pr3 {t(GRIP)} > {t(GRIP+[0, .45, 0])}
    hl1 hips {t(L_['hip'])}\nhl2 hl1 {t(L_['knee'])}\nhl3 hl2 {t(L_['ankle'])} > {t(L_['toe'])}
    x_cloak chest .02 .80 -.075\nx_cloak2 x_cloak .04 .56 -.125\nx_cloak3 x_cloak2 .07 .34 -.165 > .10 .08 -.20
    x_flap hips 0 .47 .085 > 0 .27 .10""")

# ------------------------------------------------------------------ tools of this one
def slab(at, out, outline, thick=.010, curve=0., keel=0., up=(0, 1, 0), sharp=0., r=.0022):
    """A plate: outline = (across, up) round `at`, looking to `out`; curve bends its sides back, keel folds it along the middle, sharp: how wide its rim thins out to an edge."""
    at = arr(at); n = unit(arr(out)); u = unit(np.cross(arr(up), n)); v = np.cross(n, u); O = arr(outline); m = np.abs(O).max(0); e = thick+curve*m[0]**2+abs(keel)*m[0]
    def f(P):
        q = P-at; a, b = q @ u, q @ v; d = flat_far(O, np.c_[a, b]); w = q @ n+curve*a*a+keel*np.abs(a); h = thick/2*(np.clip(-d/sharp, .10, 1) if sharp else 1); x, y = d+r, np.abs(w)-h+r; return np.where((x > 0) & (y > 0), np.hypot(np.maximum(x, 0), np.maximum(y, 0)), np.maximum(x, y))-r
    c = np.array([at+u*a+v*b+n*k for a in (-m[0], m[0]) for b in (-m[1], m[1]) for k in (-e, e)]); return Solid(lambda P: f(P)*.8, c.min(0)-.004, c.max(0)+.004)
def ragged(O, seed, much=.006, step_=.022):
    """The outline of a plate, broken off here and there."""
    r = np.random.default_rng(seed); O = arr(O); o = []
    for a, b in zip(O, np.roll(O, -1, 0)): k = max(1, int(np.linalg.norm(b-a)/step_)); s = np.arange(k)/k; q = a+(b-a)*s[:, None]; e = unit(b-a); q[1:] += np.outer(r.uniform(-1, .35, k-1)*much, [-e[1], e[0]]) if k > 1 else 0; o.append(q)
    return np.concatenate(o)
def hull(planes, k=.006, room=.13, at=(0, 0, 0)):
    """What lies behind all these planes (direction, distance from `at`), its edges a little round: hewn stone."""
    N = unit(arr([p[0] for p in planes])); D = arr([p[1] for p in planes]); at = arr(at)
    def f(P): x = (P-at) @ N.T-D; m = x.max(1); return m+k*np.log(np.exp((x-m[:, None])/k).sum(1))
    return Solid(f, at-room, at+room)
def hewn(points, radii, sides=6, turn=0., up=(0, 0, 1), flat=1., n=None):
    """As limb(), but with flat sides and cut ends, like a shaft of basalt. turn: 0 = a flat side looks to `up`, .5 = an edge does."""
    C = smooth_line(points, n) if n else arr(points); r = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(radii)), radii); A = (np.arange(sides)+turn)*2*np.pi/sides
    def f(P):
        best = np.full(len(P), 9.); last = len(C)-2
        for i, (a, b, ra, rb) in enumerate(zip(C[:-1], C[1:], r[:-1], r[1:])):
            d = b-a; L = np.linalg.norm(d); d = d/L; w = unit(arr(up)-d*(d @ arr(up))); o = np.cross(d, w); q = P-a; h = q @ d; R = ra+(rb-ra)*np.clip(h/L, 0, 1); x, y = q @ w/flat, q @ o; g = np.max([np.cos(k)*x+np.sin(k)*y for k in A], 0)-R; best = np.minimum(best, np.maximum(g, np.maximum(-h-(.004 if i else 0), h-L-(.004 if i < last else 0))))
        return best*.85
    m = r.max()*1.25; return Solid(f, C.min(0)-m, C.max(0)+m)
def band(y0, y1, top, low, vee=.0, z=0., thick=.03):
    """A hoop round the waist from y1 down to y0; top, low = its half widths (x, z) there; vee: how far it comes down in front."""
    def f(P):
        y = P[:, 1]+vee*(np.abs(P[:, 0])/.1)*step(-.02, .03, P[:, 2]-z); k = np.clip((y1-y)/(y1-y0), 0, 1)[:, None]; r = arr(top)*(1-k)+arr(low)*k; q = np.c_[P[:, 0], P[:, 2]-z]; d = (np.linalg.norm(q/r, axis=1)-1)*r.min(1); return np.maximum(d, np.maximum(y0-y, y-y1))*.85
    m = np.maximum(top, low); return Solid(f, (-m[0]-.01, y0-.03, z-m[1]-.01), (m[0]+.01, y1+.03, z+m[1]+.01))
def cells(P, f, seed=0):
    """Broken crust: how far to the nearest crack (0 = in it), and a number 0..1 for each slab."""
    q = arr(P)*f+100+.35*np.stack([noise(P, f*1.3, seed+k) for k in (5, 6, 7)], 1); i = np.floor(q).astype(np.int64); a = np.full(len(q), 9.); b = a.copy(); who = np.zeros(len(q))
    for k in range(27): c = i+np.array([k % 3, k//3 % 3, k//9])-1; p = c+np.stack([hashes(c, seed+j) for j in range(3)], 1); d = np.linalg.norm(q-p, axis=1); n = d < a; b = np.where(n, a, np.minimum(b, d)); who = np.where(n, hashes(c, seed+9), who); a = np.minimum(a, d)
    return (b-a)/f, who
def rough(P, N): e, w = cells(P, 17, 2); return .0010*fbm(P, 45, 3)-.0016*dents(P, 34, 4)**2+.0014*(w-.5)-.0030*step(.0050, .0008, e)*step(-.1, .25, fbm(P, 7, 8))
def column(at, way, r, long, seed, lean=.35):
    """One six-sided column of slag, broken off askew on top: exactly 28 triangles. -> points, triangles"""
    g = np.random.default_rng(seed); w = unit(arr(way)); u = unit(np.cross(w, [.3, .2, 1])); v = np.cross(w, u); a = np.linspace(0, 2*np.pi, 6, endpoint=False)+g.uniform(0, 1); k = g.uniform(.84, 1.16, 6)[:, None]; C = (np.cos(a)[:, None]*u+np.sin(a)[:, None]*v)*k*r; s = unit(g.normal(size=2)); z = (np.cos(a)*s[0]+np.sin(a)*s[1])[:, None]*r*lean*2
    V = np.r_[arr(at)+C*1.08, arr(at)+C*.98+w*(long+z-r*.30), arr(at)+C*.74+w*(long+z)]; F = [f for q in (0, 6) for i in range(6) for f in ((q+i, q+(i+1) % 6, q+6+i), (q+(i+1) % 6, q+6+(i+1) % 6, q+6+i))]+[(12, 12+i, 13+i) for i in range(1, 5)]; return V, np.array(F)
def columns(s, name, L, bone):
    V, F, n = [], [], 0
    for i, c in enumerate(L): v, f = column(*c, seed=i+11); V.append(v); F.append(f+n); n += len(v)
    V, F = np.concatenate(V), np.concatenate(F); W, T = V, F
    for _ in range(4): e = np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]], 1); u, k = np.unique(e, axis=0, return_inverse=True); k = k.ravel().reshape(3, -1)+len(W); W = np.r_[W, W[u].mean(1)]; T = np.r_[np.c_[T[:, 0], k[0], k[2]], np.c_[k[0], T[:, 1], k[1]], np.c_[k[2], k[1], T[:, 2]], k.T]
    from smithy import normals; N = normals(W, T); s.put(name, 'slag', (W+N*(.0011*fbm(W, 60, 3)-.0016*step(.4, .8, dents(W, 45, 5)))[:, None], T), (V, F), bone=bone)

# ------------------------------------------------------------------ the great seam, and the slits of the helmet (used by the clay and by the paint)
SEAM = arr([[.128, .842], [.108, .806], [.084, .790], [.076, .762], [.040, .742], [.030, .712], [.000, .698], [-.012, .668], [-.044, .652], [-.052, .620], [-.078, .604], [-.066, .580], [-.088, .556], [-.080, .530]])
ARMS = [arr([[.076, .762], [.098, .738], [.094, .712]]), arr([[.030, .712], [.052, .690], [.050, .668]]), arr([[.000, .698], [-.030, .704], [-.052, .726], [-.080, .730]]), arr([[.040, .742], [.018, .762], [.020, .786]])]
near_seam = lines_near([SEAM, *ARMS], [[.0066, .0070, .0078, .0070, .0050], [.0034, .0008], [.0034, .0008], [.0036, .0022, .0008], [.0030, .0008]])
CRACK = arr([[.030, 1.000], [.038, .974], [.026, .954], [.034, .930], [.020, .900], [.030, .878], [.012, .866], [.015, .838]]); near_crack = lines_near([CRACK, arr([[.031, .936], [.046, .944], [.056, .960]]), arr([[.021, .906], [.004, .896], [-.006, .880]])], [[.0052, .0056, .0050, .0044, .0026], [.0034, .0008], [.0034, .0008]])
def slit(P):
    """The eyes: how far to the slit (below 0 = in it); a flat wedge on each side, low at the nose."""
    a = np.abs(P[:, 0]); y = .9270+.24*(a-.010); w = np.interp(a, [.005, .012, .040, .056], [.0004, .0050, .0066, .0008]); return np.maximum(np.abs(P[:, 1]-y)-w, np.maximum(.004-a, a-.056))
gills = lambda P: np.maximum(np.minimum.reduce([np.maximum(np.abs(P[:, 1]-y+.55*(-P[:, 0]-.030))-.0024, np.abs(P[:, 0]+x)-w) for y, x, w in ((.902, .033, .0170), (.890, .030, .0135), (.878, .027, .0100))]), P[:, 0])   # three slanting slits to breathe, only on its right cheek
HC = arr([0, .922, .012])
def helmet():
    m = lambda n, d: [(n, d), ((-n[0], *n[1:]), d)]
    H = hull([*m((.72, .06, .69), .0660), *m((.95, .16, .06), .0625), *m((.85, -.50, .20), .0590), *m((.60, .02, -.80), .0680), ((0, 0, -1), .0740), *m((.42, .80, .42), .0700), *m((.40, .84, -.40), .0720), *m((.62, -.34, .70), .0640), ((0, -1, .10), .0820), ((0, 1, 0), .0720)], .0022, at=HC)
    visor = keep(hull([*m((.70, .12, .70), .0745), *m((.93, .10, -.10), .0690), ((0, 1, .1), .058), *m((.10, -1, .10), -.0145)], .002, at=HC), Solid(lambda P: .006-P[:, 2]-.25*np.abs(P[:, 0]), (-.1, .91, -.03), (.1, 1.01, .13)), .003)      # a hood over the eyes
    tail = keep(hull([((0, 1, .25), -.026), ((0, -1, -.35), .098), *m((.80, -.35, -.45), .0820), ((0, -.35, -1), .118), ((0, 0, 1), -.004), *m((1, -.1, 0), .074)], .003, at=HC), Solid(lambda P: P[:, 2]-.012, (-.1, .78, -.14), (.1, .93, .03)), .003)
    return melt(.003, H, visor, tail)
BREAST = [(-.2, .90), (.2, .90), (.2, .690), (.112, .656), (.064, .646), (.022, .610), (-.022, .610), (-.064, .646), (-.112, .656), (-.2, .690)]             # its lower rim comes to a blunt point
def on_helmet(P, N):
    front = step(.0, .4, N[:, 2]); d, w, _ = near_crack(P[:, :2]); return .5*rough(P, N)-.010*step(.002, -.001, slit(P))*front-.006*step(.0012, -.0010, gills(P))*front-.008*step(w*1.3, w*.6, d)*front
# ------------------------------------------------------------------ the halberd: drawn flat (across = to the edge, up), then turned to OUT
BY = 1.020                                                                                    # height of the middle of the blade
BLADE = [(.004, .052), (.028, .060), (.060, .092), (.088, .150), (.104, .126), (.120, .086), (.1275, .046), (.112, .038), (.126, .020), (.1275, -.020), (.119, -.064), (.102, -.106), (.080, -.140), (.070, -.092), (.048, -.058), (.024, -.044), (.004, -.040)]
HOOK = [(.004, .034), (-.030, .032), (-.060, .012), (-.092, -.036), (-.066, -.016), (-.040, -.014), (-.026, -.026), (.004, -.026)]
SPIKE = [(-.013, .050), (-.020, .080), (-.011, .100), (0, .215), (.011, .100), (.020, .080), (.013, .050)]
BLADE, HOOK = [(a*1.34, b*1.26) for a, b in BLADE], [(a*1.35, b*1.35) for a, b in HOOK]
FLAT = np.cross(OUT, [0, 1, 0]); HEAD = arr([GRIP[0], BY, GRIP[2]])
def halberd(s):
    P = lambda O, th, sh, **k: slab(HEAD, FLAT, O, th, sharp=sh, r=.0010, **k); hot = lambda P, N: -.0012*dents(P, 40, 4)+.0008*fbm(P, 60, 2)
    edge = lambda P: step(.055, .09, (P-HEAD) @ OUT)
    s.solid('blade', 'edge', P(BLADE, .017, .045), 170, hot, bone='x_club', hold=edge, dense=1.15, cell=.0028); s.solid('hook', 'edge', P(HOOK, .015, .016), 56, hot, bone='x_club', cell=.0028); s.solid('spike', 'edge', P(SPIKE, .016, .011), 90, hot, bone='x_club', cell=.0028)
    s.solid('socket', 'slag', melt(.003, limb([HEAD-[0, .085, 0], HEAD-[0, .05, 0], HEAD+[0, .056, 0], HEAD+[0, .070, 0]], [.0115, .0165, .0165, .010], n=7), ball(HEAD+[0, .002, 0], (.021, .021, .021))), 130, lambda P, N: .0010*fbm(P, 60, 2), bone='x_club', cell=.003)
    x = [GRIP[0], 0, GRIP[2]]; s.sweep('shaft', 'wood', [arr(x)+[0, y, 0] for y in (.035, .28, .52, .76, .93)], [.0086, .0092, .0095, .0092, .0090], 6, 6, detail=lambda t, a: .10*np.sin(t*90+a), bone='x_club')
    s.solid('butt', 'slag', melt(.003, limb([arr(x)+[0, y, 0] for y in (.000, .030, .052, .070)], [.002, .0130, .0165, .0100], n=8)), 60, bone='x_club', cell=.003)
def shape(s):
    flesh, _, K = human(SK, bulk=1.0, hands=None, feet=None, pose=POSE); S = lambda *a, **k: s.solid(*a, **k); grow = lambda V, by, w, k=.004: keep(grown(V, by), w, k)
    joints = [ball(K['knee']+[0, 0, -.02], .045), ball(K['elbow'], .035), ball(arr(POSE['elbow']), .035), ball(K['shoulder']-[.03, .05, 0], .045)]
    S('body', 'core', melt(.01, flesh, limb([[0, .82, -.012], [0, .87, 0]], .034, n=3)), 960, lambda P, N: -.0022*step(.0045, .0008, cells(P, 15, 6)[0]), cell=.0045, hold=lambda P: np.max([step(.02, -.005, j(np.abs(P)*[1, 1, 0]+P*[0, 0, 1])) for j in joints]+[.35*step(.52, .49, P[:, 1])], 0))
    # ---- helmet and crown
    S('helmet', 'plate', helmet(), 640, on_helmet, bone='head', dense=1.6, cell=.0019, hold=lambda P: step(.02, .06, P[:, 2]))
    r = np.random.default_rng(3); L = []
    for i, (a, l, w) in enumerate(((-128, .050, .016), (-92, .092, .0195), (-60, .058, .017), (-24, .016, .0165), (6, .030, .0150), (36, .098, .0205), (68, .158, .0235), (102, .084, .0185), (138, .046, .017), (178, .064, .018))):   # degrees from the front to its left
        q = np.radians(a); o = arr([np.sin(q), 0, np.cos(q)]); L.append((HC+[0, .034, -.002]+o*[.053, 0, .062], o*(.34+.16*r.random())+[0, 1, .0], w, l+.030))
    columns(s, 'crown', L, 'head')
    # ---- the breast: one hewn block, front and back
    m = lambda n, d: [(n, d), ((-n[0], *n[1:]), d)]; C = arr([0, .722, -.004])
    chest = melt(.012, hull([*m((.42, .10, .90), .104), *m((.95, -.12, .22), .118), *m((.40, -.55, .74), .100), *m((.62, -.55, -.10), .112), *m((.45, .05, -.89), .092), ((0, .1, -1), .084), *m((.46, .86, .22), .112), *m((.40, .84, -.36), .112)], .005, .16, C), both(limb([[.012, .770, .083], [.062, .778, .074], [.110, .776, .040]], [.018, .024, .018], n=7), .004))
    plate = keep(cut(chest, both(ball((.178, .765, -.010), (.050, .062, .070)), 0), .006), prism(BREAST, 'xy', (-.3, .3)), .005); hole = ball((0, .860, .004), (.052, .062, .052))
    def on_breast(P, N): d, w, _ = near_seam(P[:, :2]); return rough(P, N)-.009*step(w*1.25, w*.6, d)*step(.1, .5, N[:, 2])
    S('breast', 'plate', cut(plate, hole, .006), 700, on_breast, bone='chest', cell=.0032, dense=1.2, hold=lambda P: .8*step(.03, .06, P[:, 2]))
    gorget = cut(band(.818, .872, (.070, .074), (.086, .086), .10, -.004), band(.78, .94, (.061, .065), (.064, .068), 0, -.004), .003); chip = [ball((-.058, .874, .040), .018), ball((.026, .882, -.074), .018)]; S('gorget', 'plate', cut(cut(gorget, chip[0]), chip[1]), 180, rough, bone='chest', cell=.0034)
    # ---- the waist: three hoops, each under the one above; the belt
    for i, (y0, y1, a, b) in enumerate(((.598, .650, (.086, .071), (.093, .078)), (.562, .606, (.079, .067), (.089, .076)), (.526, .570, (.080, .069), (.097, .082)))): S(f'hoop{i}', 'plate', band(y0, y1, a, b, .012), 130, rough, bone='spine')
    S('belt', 'leather', band(.500, .531, (.098, .081), (.102, .085), .0), 120, lambda P, N: .0006*fbm(P, 70, 1), bone='hips')
    S('buckle', 'slag', melt(.002, slab((0, .512, .089), (0, 0, 1), [(.030*np.cos(a), .030*np.sin(a)) for a in np.linspace(0, 2*np.pi, 6, endpoint=False)], .016, r=.003), ball((0, .512, .094), (.014, .014, .012))), 70, bone='hips', cell=.003)
    # ---- plates that hang from the belt: on its left long and whole, on its right one is broken off
    T = [(.0, .012), (.034, .0), (.046, -.050), (.034, -.112), (.0, -.160), (-.034, -.112), (-.046, -.050), (-.034, .0)]; short = [(.0, .012), (.034, .0), (.046, -.046), (.030, -.066), (.010, -.100), (-.014, -.076), (-.030, -.092), (-.046, -.052), (-.034, .0)]
    for n, a, o, y, k, b in (('tasset_a', 46, T, .515, 1.05, 'hl1'), ('tasset_b', 92, T, .515, 1.22, 'hl1'), ('tasset_c', 146, T, .512, 1.10, 'hips'), ('tasset_d', -46, T, .515, 1.0, 'hr1'), ('tasset_e', -92, short, .515, 1.22, 'hr1'), ('tasset_f', -146, T, .512, 1.0, 'hips')):
        q = np.radians(a); d = arr([np.sin(q), 0, np.cos(q)]); S(n, 'plate', slab(arr([0, y-.012, 0])+d*[.106, 0, .090], d+[0, .30, 0], ragged(arr(o)*k, abs(a), .005), .012, 5., .16), 118, rough, bone=b, cell=.0034)
    # ---- shoulders: on its right three domes over each other, on its left one slab with columns grown out of it
    for i, (at, r_, y) in enumerate((((.166, .752, -.014), (.052, .058, .058), .722), ((.166, .776, -.014), (.063, .060, .068), .752), ((.156, .802, -.014), (.074, .056, .080), .784))):
        d = unit(arr([.42, -1, 0])); w = lambda P, y=y: ((P-arr([.166, y, 0])) @ d); S(f'dome{i}', 'plate', mirror(keep(melt(.004, ball(at, arr(r_)*.95), hull([((1, .25, .25), r_[0]*.97), ((1, .25, -.45), r_[0]*.97), ((.55, 1, .10), r_[1]*1.02), ((.1, .4, 1), r_[2]*.99), ((.1, .4, -1), r_[2]*.99), ((-.4, 1, 0), r_[1]*.98), ((-1, 0, 0), r_[0])], .003, .1, at)), Solid(w, (0, .6, -.2), (.3, .95, .2)), .005)), (120, 130, 190)[i], rough, bone='pr1', cell=.0036)
    block = hull([((1, .15, .1), .072), ((.70, .75, .1), .062), ((.05, 1, 0), .052), ((.45, .25, .85), .078), ((.45, .25, -.85), .078), ((.1, .3, 1), .080), ((.1, .3, -1), .080), ((-1, .5, 0), .062), ((.2, -1, 0), .036), ((.8, -.6, .4), .068), ((.8, -.6, -.4), .068)], .004, .14, (.166, .788, -.014)); S('block', 'plate', block, 210, rough, bone='pl1', cell=.0034)
    S('block2', 'plate', keep(ball((.170, .748, -.014), (.056, .064, .060)), Solid(lambda P: (P-arr([.166, .716, 0])) @ unit(arr([.42, -1, 0])), (0, .6, -.2), (.3, .95, .2)), .005), 110, rough, bone='pl1')
    q = [((.140, .820, .020), .048, .0170), ((.148, .826, -.018), .088, .0190), ((.150, .820, -.056), .050, .0165), ((.180, .812, .004), .060, .0180), ((.184, .808, -.040), .072, .0170), ((.208, .794, -.012), .040, .0165), ((.202, .792, .030), .026, .0150), ((.120, .824, -.040), .030, .0140)]; columns(s, 'columns', [(a, (.30+3*(a[0]-.14), 1, 2.2*(a[2]+.016)), r_, l+.02) for a, l, r_ in q], 'pl1')
    # ---- arms: a plate on the forearm that flares to the elbow, a hooked spur there, a heavy glove
    from smithy import SPACE
    for side, k, X in (('l', K, 1), ('r', {**K, **{a: arr(b) for a, b in POSE.items()}}, -1)):
        E, W, H = k['elbow'], k['wrist'], k['hand']; f = unit(W-E); o = unit(arr([.9, 0, -.45])-f*(f @ arr([.9, 0, -.45]))); put = (lambda Q: Q) if X > 0 else mirror
        S('brace_'+side, 'plate', put(melt(.004, hewn([E+f*.010, E+f*.045, E+f*.095, W+f*.010], [.0430, .0385, .0300, .0285], 6, .5, o), limb([E+f*.03+o*.030, E+f*.004+o*.052, E-f*.052+o*.074], [.0170, .0120, .0015], .6, f, 7))), 200, rough, bone=f'p{side}2', cell=.0034)
        u = unit(E-K['shoulder']); S('upper_'+side, 'plate', put(hewn([K['shoulder']+u*.060+o*.004, K['shoulder']+u*.110+o*.005, E-u*.024+o*.004], [.0360, .0360, .0300], 6, .5, o)), 90, rough, bone=f'p{side}1')
        grip = side == 'r'; p = arr([-1, 0, .10]) if grip else arr([-.75, 0, .45]); fl, cl = hand(W, H, r=.0232, spread=.35 if grip else .9, bend=.86 if grip else .40, claw=.012 if grip else .024, palm=p, long=1.30 if grip else 1.35); S('glove_'+side, 'plate', put(melt(.003, fl, ball(H-unit(p)*.014-unit(H-W)*.012, (.024, .024, .024)))), 330, lambda P, N: -.0012*dents(P, 60, 4), bone=f'p{side}3', dense=1.1, cell=.0030, hold=lambda P: np.full(len(P), .5)); S('claws_'+side, 'slag', put(cl), 70, bone=f'p{side}3', cell=.0024, crumbs=12)
    # ---- legs: thigh, knee with a point, shin that swells to the calf, a pointed shoe in two pieces
    H, N_, A, O_ = K['hip'], K['knee'], K['ankle'], K['toe']; d = unit(A-N_); front = lambda z: Solid(lambda P: z-P[:, 2], (-.3, 0, z), (.3, .6, .3))
    S('thigh', 'plate', keep(hewn([H+[.014, -.040, .006], H+[.020, -.110, .016], N_+[.004, .034, .010]], [.0520, .0480, .0360], 8, .5), front(-.016), .003), 130, rough, bone='hl1', both=True)
    S('knee', 'plate', melt(.004, slab(N_+[.002, .004, .036], (.12, .12, 1), [(0, .046), (.026, .022), (.030, -.004), (.016, -.030), (0, -.040), (-.016, -.030), (-.030, -.004), (-.026, .022)], .016, 9., .30, r=.004), limb([N_+[.002, .006, .038], N_+[.003, .020, .060], N_+[.004, .044, .070]], [.014, .009, .0015], n=6)), 150, rough, bone='hl2', both=True, cell=.0034)
    S('shin', 'plate', melt(.003, hewn([N_+[.002, -.030, .004], N_+[.004, -.080, -.004], N_+[.006, -.140, -.004], A+[0, .020, .004]], [.0350, .0430, .0325, .0270], 6, .5), hewn([N_+[.002, -.016, .036], N_+[.004, -.090, .044], A+[0, .036, .034]], [.012, .011, .007], 4, .5), limb([N_+[.036, -.060, -.018], N_+[.066, -.036, -.040], N_+[.082, .016, -.052]], [.016, .010, .0015], n=6)), 230, rough, bone='hl2', both=True, cell=.0032)
    g = unit((O_-A)*[1, 0, 1]); side = np.cross([0, 1, 0], g); F_ = lambda a, y, b=0: arr([A[0], y, A[2]])+g*a+side*b
    shoe = keep(melt(.006, hewn([F_(-.050, .024), F_(.020, .030), F_(.082, .022), F_(.162, .006)], [.027, .032, .028, .005], 6, .5, (0, 1, 0)), hewn([F_(.026, .044), F_(.086, .036)], [.031, .025], 6, .5, (0, 1, 0)), hewn([A+[0, .048, .000], F_(.004, .022)], [.029, .034], 6, .5)), Solid(lambda P: -P[:, 1], (-.3, 0, -.3), (.3, .3, .3)), .003); S('shoe', 'plate', shoe, 180, rough, bone='hl3', both=True, cell=.0036)
    # ---- cloth
    r = np.random.default_rng(12); K_ = 10; tips = r.uniform(.80, 1., K_); tips[[1, 4, 7]] = 1., .97, .84; cutsy = r.uniform(.58, .80, K_+1); at = np.linspace(0, 1, 2*K_+1)+np.r_[0, r.uniform(-.012, .012, 2*K_-1), 0]; vals = np.empty(2*K_+1); vals[0::2] = cutsy; vals[1::2] = tips; hem = lambda u: np.interp(u, at, vals)*(1-.30*step(.60, 1., u))
    def cloak(u, v): a = np.radians(112-160*u); w = .5+.5*np.cos(a); return np.c_[np.sin(a)*(.122+.120*v**.8)+.150*v**1.3, .838-.022*np.abs(np.sin(a))-.795*v, -.030-(.062+.120*v)*(.25+.75*w)+.050*np.abs(np.sin(a))*(1-v)]
    s.cloth('cloak', 'cloth', cloak, (150, 74), 860, hem, folds=lambda u, v: .022*np.sin(u*2*np.pi*6.5+1.3*np.sin(v*2.6))*step(.02, .55, v), detail=lambda P, N: .0008*noise(P, 70, 2))
    teeth2 = r.uniform(.72, 1., 7); s.cloth('flap', 'cloth', lambda u, v: np.c_[(u-.5)*(.072-.012*v)+.012*v**2, .506-.260*v, .094+.016*v-.030*(2*u-1)**2*(1-v*.5)], (24, 34), 110, lambda u: np.interp(u*6, np.arange(7), teeth2), folds=lambda u, v: .005*np.sin(u*15)*v)
    halberd(s)

def paint(B):
    from coat import hexa, mix, ramp, ss, cloth, leather, wood, shut, Tree, SCAN; P = B.P*B.h; N = B.fine; n = B.n; FIRE = ('#6e1206', '#cf3a0e', '#ff8424', '#ffdc80'); Z = lambda: np.zeros(len(P)); heat = Z()     # heat: 0..1, how much fire a dot is; it is laid on last
    def fire(d, w, m, soft=.013, much=1.):
        """A glowing line: d = how far from its middle, w = how wide. Burnt black beside it, a red shine round that."""
        k = np.zeros(len(P)); k[m] = np.clip(1.15-d/np.maximum(w, 1e-5), 0, 1)*much; heat[m] = np.maximum(heat[m], k[m]); C[m] = mix(C[m], hexa('#0b0708'), .75*ss(w*2.1, w*1.2, d)); C[m] = C[m]+hexa('#d2380f')*(.42*much*np.exp(-(np.maximum(d-w, 0)/soft)**2))[:, None]
    seam_d, seam_w, _ = near_seam(P[:, :2]); warm = np.exp(-(seam_d/.055)**2)*(P[:, 2] > 0)*(P[:, 1] > .5)*(P[:, 1] < .86)
    def plate(B, m, dark=0.):                                                                  # cold lava: slabs of their own grey, chipped rims, ash where it lies flat
        e, who = cells(P[m], 17, 2); q = B.scan(f'{SCAN}/rust.jpg', .26, 4, m=m); v = .43+.30*(who-.5)+.55*(B.fbm(10, 3, m=m)-.5)+.12*q+.30*B.slope[m]+.10*n[m, 1]-dark; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#0e0d11', '#232228', '#494548', '#8a827d'); c = B.strokes(c, .008, 2.0, .5, seed=4, mask=m)[m]
        c = mix(c, hexa('#4a2a22'), .45*ss(.55, .72, B.fbm(8, 21, m=m))); c = mix(c, hexa('#0c0b0f'), .75*ss(.0040, .0010, e)*ss(.30, .55, B.fbm(7, 8, m=m))+.4*B.hollow[m]*.6)
        ash = ss(.25, .80, .62*N[m, 1]+.38*n[m, 1]+.9*(B.fbm(22, 7, m=m)-.5)); c = mix(c, ramp(.45+.5*(B.fbm(30, 9, m=m)-.5)+.25*B.slope[m], '#6f6a6c', '#a39b97', '#d8cfc4'), .70*ash); return mix(c, hexa('#c9b9a6'), .75*B.wear[m])*shut(B, m, .34)
    def core(B, m): v = .34+.7*(B.fbm(14, 5, m=m)-.5)+.25*B.slope[m]; return ramp(v, '#100a0c', '#2a1514', '#54241b', '#8a3a22')*shut(B, m, .3)
    def steel(B, m): q = B.scan(f'{SCAN}/rust.jpg', .22, 8, m=m); v = .42+.6*(B.fbm(13, 6, m=m)-.5)+.16*q+.42*B.slope[m]; c = ramp(v, '#15161d', '#343845', '#697080', '#b9bec4'); return mix(c, hexa('#e6dccb'), .7*B.wear[m])*shut(B, m, .3)
    C = B.base(plate=plate, core=core, edge=steel, slag=lambda B, m: plate(B, m, -.06), leather={}, wood=dict(cols=('#120c0b', '#2c1d18', '#51392c', '#80604a')), cloth=dict(cols=('#1d1819', '#3a3030', '#63524e', '#a08d84')), seed=3)
    C[B.on('cloak', 'flap')] *= .94
    # ---- every plate has a rim: beaten thin, worn pale, a dark line inside it
    own = ['breast', 'gorget', 'hoop0', 'hoop1', 'hoop2', 'dome0', 'dome1', 'dome2', 'block', 'block2', 'brace_l', 'brace_r', 'upper_l', 'upper_r', 'thigh', 'knee', 'shin', 'shoe', 'helmet', *['tasset_'+q for q in 'abcdef']]
    for q in own:
        d = B.seam(B.tris(q))[0]*B.h if q != 'breast' else np.minimum(-flat_far(BREAST, P[:, :2]), np.linalg.norm(P-[0, .860, .004], axis=1)*.5-.026+9*(P[:, 1] < .80)); d = np.abs(d); m = B.on(q); big = q[:3] in ('tas', 'dom', 'hoo', 'bre', 'blo', 'gor'); w = (.0064 if big else .0036)*(.65+.8*B.fbm(20, 8, m=m)); d = d[m]; rim = ramp(.35+.9*(B.fbm(26, 6, m=m)-.35)+.35*B.slope[m], '#5a4a44', '#94806f', '#d3bfa4'); C[m] = mix(C[m], hexa('#0c0b0f'), (.70 if big else .35)*ss(w+.0060, w+.0012, d)); C[m] = mix(C[m], rim, (.88 if big else .6)*ss(w+.0008, w-.0012, d))
    # ---- the fire
    m = B.on('core'); e, _ = cells(P[m], 15, 6); fire(e, .0034*ss(.40, .60, B.fbm(6, 2, m=m)), m, .009, .80)
    m = B.on('plate') & ~B.on('helmet'); e, _ = cells(P[m], 17, 2); on = 1.1*np.exp(-(seam_d[m]/.024)**2)*(P[m][:, 2] > .02)*(P[m][:, 1] > .5)*(P[m][:, 1] < .86)+ss(.67, .74, B.fbm(5.5, 31, m=m)); k = np.nonzero(m)[0][on > .30]; z = np.zeros(len(P), bool); z[k] = True; fire(e[on > .30], .0030*np.minimum(on[on > .30], 1)+.0012, z, .007, .75)
    m = (B.on('breast') | (B.on('hoop0', 'hoop1', 'hoop2'))) & (n[:, 2] > .05) & (seam_d < .05); fire(seam_d[m], seam_w[m]*1.25, m, .016)
    m = B.on('helmet') & (n[:, 2] > .12); d, w, _ = near_crack(P[m][:, :2]); fire(d, w*.95, m, .006); g = gills(P[m]); fire(np.maximum(g+.0026, 0), np.full(len(g), .0030), m, .003, .70); q = slit(P[m]); fire(np.maximum(q+.0075, 0)*.75, np.full(len(q), .0062), m, .005)
    m = B.on('crown'); y = (P[m][:, 1]-(HC[1]+.036))/.050+1.5*(B.fbm(16, 4, m=m)-.42)+.5*(B.fbm(50, 5, m=m)-.5); C[m] = mix(C[m], hexa('#140a0a'), .7*ss(1.1, .5, y)); heat[m] = np.maximum(heat[m], .78*ss(.50, -.15, y)); m = B.on('columns'); y = (P[m][:, 1]-.838+.35*np.maximum(P[m][:, 0]-.15, 0))/.040+1.5*(B.fbm(16, 4, m=m)-.42)+.5*(B.fbm(50, 5, m=m)-.5); C[m] = mix(C[m], hexa('#140a0a'), .7*ss(1.1, .5, y)); heat[m] = np.maximum(heat[m], .72*ss(.45, -.2, y))
    m = B.on('buckle'); d = np.linalg.norm((P[m]-[0, .512, .10])[:, :2], axis=1); heat[m] = np.maximum(heat[m], ss(.016, .006, d)*(n[m, 2] > .2))
    # ---- the halberd: forged cold, its edge never cooled
    q = P-HEAD; a, b = q @ OUT, q[:, 1]
    for name, O, wide in (('blade', BLADE, .013), ('hook', HOOK, .008), ('spike', SPIKE, .006)):
        m = B.on(name); d = -flat_far(O, np.c_[a[m], b[m]]); far = ss(.055, .115, a[m]) if name == 'blade' else ss(.045, .11, -a[m]) if name == 'hook' else ss(.12, .20, b[m]); d = d+.006*(B.fbm(26, 3, m=m)-.5); C[m] = mix(C[m], hexa('#241016'), .8*far*ss(wide*2.6, wide*1.1, d)); C[m] = C[m]+hexa('#b8300e')*(.55*far*np.exp(-(np.maximum(d-wide*.6, 0)/(wide*1.1))**2))[:, None]; heat[m] = np.maximum(heat[m], .98*far*ss(wide*1.15, wide*.15, d))
    m = B.on('blade'); d, w, _ = lines_near([arr([[.172, .052], [.140, .040], [.112, .056], [.080, .030], [.052, .036]]), arr([[.112, .056], [.100, .092], [.106, .120]]), arr([[.140, -.075], [.108, -.060], [.086, -.030], [.080, .030]])], [[.0050, .0010], [.0030, .0008], [.0036, .0010]])(np.c_[a[m], b[m]]); fire(d, w, m, .007, .85)
    m = B.on('shaft') & (np.abs(P[:, 1]-.52) < .115) | B.on('shaft') & (np.abs(P[:, 1]-.80) < .035); u = (P[m][:, 1]*120+np.arctan2(P[m][:, 2]-GRIP[2], P[m][:, 0]-GRIP[0])/6.283) % 1; C[m] = ramp(.25+.55*np.sin(np.pi*u)+.3*(B.fbm(40, 2, m=m)-.5), '#120a0a', '#4a2a20', '#8a5a3e')
    # ---- the cloth burns at its hem
    for name, top in (('cloak', .54), ('flap', .47)):
        T = B.F[B.tri_piece == [p['name'] for p in B.pieces].index(name)]; _, W = np.unique(np.round(B.V*9000).astype(int), axis=0, return_inverse=True); W = W.ravel(); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); key = np.sort(W[E], 1); _, i, k = np.unique(key, axis=0, return_index=True, return_counts=True); E = E[i[k == 1]]; L = np.maximum(2, np.linalg.norm(B.V[E[:, 0]]-B.V[E[:, 1]], axis=1)/.0008).astype(int); i = np.repeat(np.arange(len(E)), L); x = ((np.arange(len(i))-np.repeat(np.cumsum(L)-L, L)+.5)/L[i])[:, None]; Q = B.V[E[i, 0]]*(1-x)+B.V[E[i, 1]]*x; Q = Q[Q[:, 1] < top]; m = B.on(name); d = Tree(Q).query(P[m])[0]*(1+.9*(B.fbm(30, 6, m=m)-.5)); low = ss(top, top-.12, P[m][:, 1])
        C[m] = mix(C[m], hexa('#170d10'), .88*low*ss(.050, .012, d)); C[m] = mix(C[m], hexa('#b9aca6'), .45*ss(.62, .84, P[m][:, 1])*ss(.4, .6, B.fbm(18, 3, m=m))); C[m] = C[m]+hexa('#c23410')*(.50*low*np.exp(-(d/.015)**2))[:, None]; heat[m] = np.maximum(heat[m], .92*low*ss(.0085, .0012, d)); sp = B.fbm(55, 14, 2, m=m); heat[m] = np.maximum(heat[m], .7*low*ss(.085, .02, d)*ss(.70, .76, sp))
    C = B.lit(C); k = heat > .02; C[k] = mix(C[k], ramp(.12+.88*heat[k], *FIRE), ss(.02, .30, heat[k])); B.glow[:] = np.clip(.10+1.25*heat, 0, 1); B.shine[B.on('edge')] = .45; B.shine[B.on('plate')] = .10; return C
