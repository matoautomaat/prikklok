"""ECHO ISLES - Waggelboot, a gosling in his own small river boat, and Admigans, the long white goose with three black awnings and an
oar for a tail. The boats with black roofs (wupeng) of the canals round Shaoxing. Made here from nothing, like kwaki.py: see _raw.py and kit.py.
The two halves of the (middle) awning are the wings: they hinge at the ridge and clap."""
import _raw, kit
from _raw import make, noise, np, part, raw, smooth, unit, path
from scipy import sparse as _sp
def _loose(flat):
    """Pieces that only touch (the folds of an ear, a sail, a ring) were packed as ONE island in one huge, mostly empty box: half of the sheet was lost.
    Here every loose piece is an island of its own, so the same small picture holds almost twice the dots."""
    def f(P, FW, V, F, own, scale, face_at, face, isl, k, fi):
        n = len(F); E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); key = E[:, 0].astype(np.int64)*len(V)+E[:, 1]; o = np.argsort(key, kind='stable'); m = key[o][1:] == key[o][:-1]; a, b = fi[o][1:][m], fi[o][:-1][m]
        # a piece that is closed all round has no edge to open it by: Blender gives up and drops it as single triangles. It is cut in a front and a back.
        cc = lambda isl: _sp.csgraph.connected_components(_sp.coo_matrix((np.ones((j := isl[a] == isl[b]).sum()), (a[j], b[j])), (n, n)), False); k, isl = cc(isl); j = isl[a] == isl[b]; whole = np.bincount(isl[a[j]], minlength=k)*2 >= np.bincount(isl, minlength=k)*3; c = np.cross(P[FW[:, 1]]-P[FW[:, 0]], P[FW[:, 2]]-P[FW[:, 0]])
        for i in np.nonzero(whole)[0]: m = isl == i; v = np.linalg.eigh((c[m].T/np.maximum(np.linalg.norm(c[m], axis=1), 1e-12)) @ c[m])[1][:, -1]; isl[np.nonzero(m)[0][c[m] @ v > 0]] = k; k += 1
        k, isl = cc(isl); return flat(P, FW, V, F, own, scale, face_at, face, isl, k, fi)
    return f
if not hasattr(_raw, 'loose'): _raw.flat, _raw.loose = _loose(_raw.flat), True
half = lambda p: np.c_[np.abs(p[:, 0]), p[:, 1:]]   # the same on both sides, never on the back
def colours(b, down, deep, light):
    b.skin('down', down, deep=deep, light=light, brush=.10, grain=30, shade=.6, edge=.8); b.skin('beak', '#F08A2C', deep='#B4501E', light='#FFD07A', brush=.05, grain=18, shade=.6, edge=.8); b.skin('mouth', '#A8402E', deep='#5E1C20')
    b.skin('wood', '#A05F34', deep='#54291A', light='#E3A565', brush=.16, grain=15, shade=.7, edge=.8); b.skin('rim', '#CB8A4E', deep='#7A4526', light='#FFDDA0', brush=.10, grain=16, shade=.6, edge=1); b.skin('deck', '#8E5630', deep='#4A2718', light='#C98A52', brush=.10, shade=.8)
    b.skin('roof', '#343A42', deep='#1A1D25', light='#7C8896', brush=.10, grain=24, shade=.6, edge=.7); b.skin('mat', '#A97C46', deep='#54351F', light='#D9AE6C', brush=.12, shade=.8); b.skin('rib', '#6D737C', deep='#3A3E48', light='#BFC8D0', brush=.08, edge=1); b.skin('red', '#C93A34', deep='#7A1D28', light='#FF9A78', brush=.05); b.skin('pole', '#C99A55', deep='#7E5328', light='#FFE2A0', brush=.10, edge=.9)
def rings(b, name, L, skin, fine=False, **k):
    """Closed rings of points, one after the other, with both ends shut."""
    L = np.array(L, float); m, n = L.shape[:2]; V = [*L.reshape(-1, 3)]; Q = [(i/n, j/(m-1)) for j in range(m) for i in range(n)]; F = []
    for j in range(m-1):
        for i in range(n): a, c = j*n+i, j*n+(i+1) % n; F += [[a, c, a+n], [c, c+n, a+n]]
    for j, o in ((0, 1), (m-1, -1)): c = len(V); V.append(L[j].mean(0)); Q.append((.5, j/(m-1))); F += [[c, j*n+(i+1) % n, j*n+i][::o] for i in range(n)]
    b.piece(name, V, F, Q, skin, fine=fine, **k)
def bill(b, name, S, skin, n=14, e=.8):
    """A beak: rows of (y, z, half width, up, down)."""
    a = np.arange(n)/n*2*np.pi; p = lambda v: np.sign(v)*np.abs(v)**e; S = np.array(S, float); P, _, _ = path(S[:, [0, 1, 2]], 1, 3, calm=True); H, _, _ = path(np.c_[S[:, 1], S[:, 3], S[:, 4]], 1, 3, calm=True)
    rings(b, name, [[(w*p(np.sin(t)), y+(u if np.cos(t) > 0 else d)*p(np.cos(t)), z) for t in a] for (y, z, w), (_, u, d) in zip(P, H)], skin)
STEP = (.27, .52, .77)
def boat(b, S, thick, deck, m=22):
    """A hull from the stern to the bow: rows of (z, half width, height of the edge, height of the bottom), planks that lie over each other like
    tiles, a deck inside. q = (0 left edge .. 1 right edge, 2 = inside; along)."""
    S = np.array(S, float); from scipy.interpolate import PchipInterpolator as I; t = np.linspace(0, 1, len(S)); T = np.linspace(0, 1, m); Z, W, U, D = (I(t, S[:, i])(T) for i in range(4)); L, q = [], []
    h = sorted([0, .10, .20, .36, .44, .61, .70, .88, 1]+[x+o for x in STEP for o in (-.012, .012)]); dep = np.array(h+h[-2::-1]); sd = np.r_[np.ones(len(h)-1), 0, -np.ones(len(h)-1)]; n = len(dep); uu = np.where(sd > 0, dep/2, 1-dep/2)
    ext = sum((dep < x)*1. for x in STEP)*.0085                             # every plank a little further out than the one below it
    for j, (z, w, u, d) in enumerate(zip(Z, W, U, D)):
        k = max(w-thick, w*.3); y = max(min(deck, u-.02), d+.012); a = dep*np.pi/2; f = min(1, w/.12); g_ = np.arcsin(np.clip((u-y)/(u-d), 0, 1)**1.25); low = max(w*np.cos(g_)**.62-.020*f-thick*min(1, w/.05), .002); k = max(min(k, w-.004), .002); L.append([(sg*(w*np.cos(g)**.62+(e-.017)*f), u-(u-d)*np.sin(g)**.80, z) for g, sg, e in zip(np.minimum(a, np.pi/2), sd, ext)]+[(-k, u, z), (-min(low, k), y, z), (0, y+.004, z), (min(low, k), y, z), (k, u, z)]); q += [(x, T[j]) for x in uu]+[(2, T[j])]*5
    L = np.array(L); N = n+5; rings(b, 'hull', L, 'wood', uv=1.3); b.parts[-1]['Q'][:m*N] = q; j = [i for i in range(m) if D[i] > D.min()+.03 and Z[i] > 0]; b.tube('rim', [(0, D[i]-.002, Z[i]) for i in j]+[(0, U[-1]+.012, Z[-1]+.008)], [.004]+[thick*.5]*(len(j)-1)+[thick*.62], 'rim', 7, 1)
    for s in (1, -1): b.tube('rim', [(s*(w-thick*.45), u+.004, z) for z, w, u in zip(Z, W, U)]+[(0, U[-1]+.004, Z[-1]+.004)], thick*.62, 'rim', 7, 1)
    w, u, d, z = W[0]+.006, U[0], D[0], Z[0]; b.tube('rim', [((w-thick*.5)*x, u+.004+.010*(1-x*x), z-.004) for x in (1, .5, 0, -.5, -1)], thick*.70, 'rim', 7, 1)
    def end(x, y): g = y*np.pi/2; k = (2*x-1); return np.array([k*w*np.cos(g*.97)**.62, u-(u-d)*np.sin(g)**.8-.0*k, z-.010])
    b.sheet('stern', end, 10, 8, .018, 'wood'); b.patch(lambda p, n_, q: 1-smooth(np.min([np.abs(q[:, 1]-x) for x in (.27, .52)], 0), .018, .035), '#4E2918', on='stern', much=.9)
    de = lambda q: 1-np.abs(2*q[:, 0]-1); out = lambda q: q[:, 0] < 1.02; b.patch(lambda p, n_, q: (q[:, 0] > 1.5)*1., '#8A5430', on='hull', much=.75)
    for x in STEP: b.patch(lambda p, n_, q, x=x: out(q)*smooth(de(q), x-.022, x-.008)*(1-smooth(de(q), x+.012, x+.045)), '#43221A', on='hull', much=.85); b.patch(lambda p, n_, q, x=x: out(q)*(1-smooth(np.abs(de(q)-x+.055), .010, .030)), '#D08C52', on='hull', much=.45)
    b.patch(lambda p, n_, q: out(q)*np.max([(1-smooth(np.hypot((q[:, 1]*11+.5*i) % 1-.5, (de(q)-x)*8), .08, .15)) for i, x in ((0, .17), (1, .40), (0, .65))], 0), '#4A261A', on='hull', much=.75)
def awning(b, name, Y, z0, z1, half, high, thick, ribs, both=(1, -1), nu=11, nv=5, lean=0, r=.011):
    """A roof like half a barrel; `both` halves are two pieces that meet at the ridge."""
    for m in both:
        s = name+('_l' if m > 0 else '_r'); at = lambda u, z, o=0: (m*(half+o)*np.sin(u*np.pi/2)**.86, Y+(high+o)*np.cos(u*np.pi/2)**.78 if u < .999 else Y, z+lean*(1-u)*(1 if z > (z0+z1)/2 else -1))
        b.sheet(s, lambda u, v: at(u, z0+(z1-z0)*v), nu, nv, thick, 'roof', under='mat'); w = 14/max(half, .01)*.2
        b.patch(lambda p, n_, q: (np.floor(q[:, 0]*16) % 2 == np.floor(q[:, 1]*(z1-z0)/.022) % 2)*1., '#4D555F', on=s, much=.40); b.patch(lambda p, n_, q: smooth(q[:, 0], .86, .97), '#20242B', on=s, much=.6)
        for k in ribs: b.tube(s, [at(u, z0+(z1-z0)*k, .004) for u in np.linspace(0, 1, 9)], r, 'rib', 6, 1)
def webfoot(b, s, at, long, wide, thick):
    """Three toes with skin between them."""
    x, y, z = at; name = 'foot_l' if s > 0 else 'foot_r'; f = lambda u, v: (s*(x+(u-.5)*2*wide*(.16+.84*v**.8)+.10*long*v), y+.014*(1-v)-.004+.30*thick*np.cos((u-.5)*4*np.pi)*(1-.3*v), z+long*v*(1-.26*np.abs(u-.5)*2-.10*(1-np.cos((u-.5)*4*np.pi))*.5*v)); b.sheet(name, f, 12, 6, thick, 'beak'); b.patch(lambda p, n, q: smooth(np.cos((q[:, 0]-.5)*4*np.pi), .55, .95), '#FFB04E', on=name, much=.55); b.patch(lambda p, n, q: smooth(-np.cos((q[:, 0]-.5)*4*np.pi), .2, .9)*smooth(q[:, 1], .1, .4), '#D26A20', on=name, much=.6)
    b.tube(name, [(s*x, y+.016, z-.045), (s*x, y+.018, z+.03)], [.014, .022], 'beak', 7, 1)
blush = lambda b, at, r, c='#F59A6A', k=.55: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((half(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), c, on='flesh', much=k)
# ---------------------------------------------------------------- young
def young(b):
    colours(b, '#E3CE86', '#9C7C44', '#FFF6CC'); b.skin('bill', '#4E4D4D', deep='#232329', light='#A9ABB0', brush=.05, grain=18, shade=.6, edge=.9); b.skin('cap', '#8E8A5C', deep='#4E4A34', light='#C4C08C', brush=.10, grain=26, shade=.55, edge=.8)
    b.ball((0, .45, .135), (.205, .195, .195), 'down'); b.ball((0, .430, -.07), (.200, .125, .185), 'down', .08); b.limb([(0, .46, .13), (0, .60, .165), (0, .73, .165)], [.150, .108, .104], 'down', .07)
    b.ball((0, .865, .180), (.180, .158, .182), 'down', .06); b.ball((.084, .822, .235), (.088, .074, .084), 'down', .05, both=True)
    for x, z, h, l in ((0, .10, .06, .0), (.040, .075, .040, .04), (-.040, .075, .040, -.04)): b.limb([(x, .995, z+.03), (x*1.3, 1.015+h*.3, z-.02), (x*1.6+l*.4, 1.005+h, z-.080)], [.032, .024, .009], 'down', .02)
    b.patch(lambda p, n, q: np.maximum(smooth(p[:, 1]+.42*(.20-p[:, 2])-.9*np.maximum(np.abs(p[:, 0])-.05, 0), .915, .955), smooth(.125-p[:, 2]-.55*np.abs(p[:, 0]), -.012, .03)*smooth(p[:, 1], .55, .66))*(p[:, 1] > .5), '#8E8A5C', on='flesh', much=.95)
    b.patch(lambda p, n, q: (1-smooth(np.abs(p[:, 1]-.80-.45*(.26-p[:, 2])), .010, .026))*smooth(p[:, 2], .24, .30)*smooth(np.abs(p[:, 0]), .03, .06)*(p[:, 1] > .7)*(p[:, 1] < .87), '#8E8A5C', on='flesh', much=.0)
    for x in (0, .062, -.062): b.limb([(x*.8, .455, -.19), (x, .515, -.265), (x*1.35, .600-abs(x)*.6, -.300)], [.060, .046, .014], 'down', .02)
    b.eye((.096, .889, .284), .068, (.27, .02, 1), iris='#C07A2E', ring='#8A5222', pupil='#24120E', size=.90, dot=.64, lash='#54361E', open=(46, 48))
    bill(b, 'beak', [(.850, .300, .068, .088, .028), (.843, .345, .077, .074, .025), (.833, .385, .086, .058, .021), (.826, .418, .086, .045, .018), (.822, .442, .070, .033, .014), (.820, .457, .038, .018, .010)], 'bill')
    bill(b, 'under', [(.820, .300, .058, .010, .028), (.810, .350, .066, .009, .028), (.802, .395, .067, .008, .022), (.799, .428, .044, .005, .011)], 'bill'); b.patch(lambda p, n, q: smooth(n[:, 1], .5, .8), '#B4584C', on='under', much=.9)
    b.patch(lambda p, n, q: smooth(p[:, 2], .416, .432), '#E8D6B4', on='beak', much=.95); b.patch(lambda p, n, q: (1-smooth(np.linalg.norm((half(p)-[.036, .872, .366])/[.012, .018, .020], axis=1), .7, 1.1)), '#1C1C22', on='beak'); blush(b, (.128, .826, .275), (.040, .028, .05), '#EE9A5E', .5)
    boat(b, [(-.450, .175, .440, .245), (-.350, .235, .400, .170), (-.180, .285, .372, .140), (.02, .295, .365, .135), (.200, .262, .385, .150), (.330, .180, .430, .205), (.425, .080, .490, .320), (.480, .016, .540, .450)], .026, .335)
    b.lathe('cushion', [(0, -.035), (.12, -.032), (.150, -.012), (.150, .012), (.12, .034), (0, .040)], 'red', (0, .405, -.265), n=24, more=2); b.patch(lambda p, n, q: 1-smooth(np.abs(q[:, 1]-.5), .03, .06), '#F2C04E', on='cushion')
    awning(b, 'roof', .375, -.365, .055, .312, .285, .026, (.035, .27, .5, .73, .965), nu=12, nv=6, lean=.018); b.tube('ridge', [(0, .668, -.405), (0, .672, -.15), (0, .668, .095)], [.017, .020, .017], 'pole', 8, 2)
    for z in (-.30, -.15, 0): b.tube('ridge', [(.026, .662, z), (0, .698, z), (-.026, .662, z)], .009, 'red', 5, 2, fine=True)
    b.limb([(.125, .215, -.005), (.130, .11, -.012), (.132, .045, .0)], [.050, .034, .028], 'beak', .02, both=True)
    for s in (1, -1): webfoot(b, s, (.132, .020, .0), .215, .105, .030)
# ---------------------------------------------------------------- grown
def grown(b):
    colours(b, '#F8F3E4', '#B9A58E', '#FFFFFF')
    b.ball((0, .470, .225), (.150, .130, .150), 'down'); b.ball((0, .400, -.05), (.150, .10, .30), 'down', .08); b.limb([(0, .47, .25), (0, .570, .345), (0, .680, .335), (0, .780, .270), (0, .870, .270), (0, .905, .315)], [.120, .092, .068, .058, .060, .068], 'down', .06)
    b.ball((0, .912, .335), (.088, .082, .105), 'down', .04); b.ball((.036, .885, .365), (.056, .050, .070), 'down', .03, both=True)
    b.ball((0, .962, .424), (.041, .044, .042), 'beak', .012)
    for x, h, l in ((0, .13, .06), (.055, .09, .05), (-.055, .09, .05)): b.limb([(x*.6, .43, -.36), (x, .485, -.45), (x*1.5, .47+h, -.50-l*.3)], [.055, .042, .012], 'down', .02)
    b.eye((.055, .933, .390), .041, (.42, .01, .95), iris='#62AEE2', ring='#3C7CB4', pupil='#141420', size=.90, dot=.58, lash='#5C6488', open=(48, 47))
    bill(b, 'beak', [(.905, .410, .050, .048, .018), (.896, .460, .050, .036, .014), (.880, .515, .052, .022, .012), (.868, .560, .046, .014, .010), (.862, .582, .022, .008, .006)], 'beak')
    bill(b, 'under', [(.884, .410, .042, .010, .018), (.874, .475, .042, .008, .016), (.860, .530, .040, .006, .012), (.854, .558, .024, .004, .006)], 'beak'); b.patch(lambda p, n, q: smooth(n[:, 1], .5, .8), '#8E2F2C', on='under', much=.9)
    b.patch(lambda p, n, q: (1-smooth(np.linalg.norm((half(p)-[.022, .912, .478])/[.012, .014, .020], axis=1), .7, 1.1)), '#8A3A16', on='beak'); blush(b, (.085, .885, .355), (.03, .024, .04), '#F2B08A', .5)
    boat(b, [(-.560, .070, .520, .420), (-.470, .125, .455, .290), (-.300, .185, .395, .200), (-.08, .205, .372, .180), (.140, .195, .378, .185), (.320, .140, .420, .235), (.450, .068, .490, .350), (.555, .014, .575, .490)], .022, .345, m=26)
    b.patch(lambda p, n, q: (q[:, 0] < 1.02)*(1-smooth(np.abs(1-np.abs(2*q[:, 0]-1)-.135), .085, .100)), '#3479A6', on='hull', much=.9)
    awning(b, 'front', .380, -.030, .125, .195, .165, .020, (.04, .5, .96), nu=10, nv=4, r=.0095); awning(b, 'back', .385, -.430, -.245, .190, .165, .020, (.04, .5, .96), nu=10, nv=4, r=.0095)
    awning(b, 'roof', .385, -.275, .010, .222, .235, .022, (.035, .27, .5, .73, .965), nu=12, nv=5, lean=.014, r=.0105); b.tube('ridge', [(0, .626, -.305), (0, .629, -.13), (0, .626, .040)], [.014, .016, .014], 'pole', 8, 2)
    for z in (-.235, -.13, -.025): b.tube('ridge', [(.020, .622, z), (0, .651, z), (-.020, .622, z)], .0075, 'red', 5, 2, fine=True)
    A, B = np.array([0, .47, -.455]), np.array([0, .770, -.590]); d = unit(B-A); C = B+d*.225; side = unit(np.array([.94, .20, .27])); b.tube('oar', [A-d*.05, A+(B-A)*.5, B+d*.03], [.0165, .0165, .0150], 'pole', 8, 3); b.sheet('oar', lambda u, v: B+(C-B)*v+side*(u-.5)*2*.066*np.sin(np.pi*min(1, .22+.66*v))**.7*(1 if v < .97 else .8), 6, 7, .024, 'rim'); b.patch(lambda p, n, q: (p[:, 1] > .8)*(1-smooth(np.abs(p[:, 1]-.925), .012, .02)), '#3E86B0', on='oar', much=.9); b.lathe('knot', [(.018, -.022), (.031, -.018), (.031, .018), (.018, .022)], 'red', A+(B-A)*.95, d, n=10, more=1)
    b.limb([(.088, .245, -.03), (.098, .135, -.045), (.100, .045, -.01)], [.056, .034, .026], 'beak', .02, both=True)
    for s in (1, -1): webfoot(b, s, (.100, .018, -.01), .190, .090, .025)
_sky = _raw.sky
def sky(P, *a, **k):
    """What lies under the roof comes to light when it claps open: so nothing there is thrown away as never seen."""
    light, seen = _sky(P, *a, **k); seen[(P[:, 1] > .37) & (P[:, 1] < .66) & (np.abs(P[:, 0]) < .23) & (P[:, 2] > -.40) & (P[:, 2] < .10)] = 1; return light, seen
_raw.sky = sky
_levels = kit.levels
def levels(sh, targets):
    """Where the eye goes first (the face) more triangles stay: its bends count for more."""
    N, k = sh.N, 1+1.6*smooth(sh.P[:, 1], .70, .78)*(sh.P[:, 2] > 0)+.6*(part(sh.name, 'hull', 'rim')(sh.P, None) > 0)
    sh.N = N*k[:, None]
    try: return _levels(sh, targets)
    finally: sh.N = N
kit.levels = levels
raw('waggelboot_a', young); raw('waggelboot_b', grown); P = lambda f, *w: part('waggelboot_'+f, *w); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
shine = lambda f: lambda p, c: .40*P(f, 'roof_l', 'roof_r', *(('front_l', 'front_r', 'back_l', 'back_r') if f == 'b' else ()))(p, c)+.5*P(f, 'beak', 'under')(p, c)+.22*P(f, 'hull', 'rim')(p, c)
make('waggelboot',
  a=dict(tall=.62, mid=.0, near=6700, shine=shine('a'), stiff={'chest': P('a', 'hull', 'stern', 'rim', 'cushion', 'ridge'), 'wl1': P('a', 'roof_l'), 'wr1': P('a', 'roof_r'), 'head': P('a', 'beak'), 'jaw': P('a', 'under'), 'hl3': P('a', 'foot_l'), 'hr3': P('a', 'foot_r')}, fat={'head': 1.3, 'chest': 1.3}, **K, bones='''
    hips  -      0 .27 -.02
    chest hips   0 .38 -.02
    neck  chest  0 .57 .155
    head  neck   0 .76 .165    > 0 .87 .33
    jaw   head   0 .818 .30    > 0 .795 .45
    tail1 chest  0 .43 -.22    > 0 .54 -.33
    wl1 chest .014 .662 -.155  > .30 .40 -.155
    hl1 hips  .125 .215 -.005
    hl2 hl1   .130 .125 -.004
    hl3 hl2   .132 .045 .0     > .134 .012 .17'''),
  b=dict(tall=1.42, mid=-.02, near=6900, quality=78, shine=shine('b'), stiff={'chest': P('b', 'hull', 'stern', 'rim', 'ridge', 'front_l', 'front_r', 'back_l', 'back_r'), 'wl1': P('b', 'roof_l'), 'wr1': P('b', 'roof_r'), 'tail1': P('b', 'oar', 'knot'), 'head': P('b', 'beak'), 'jaw': P('b', 'under'), 'hl3': P('b', 'foot_l'), 'hr3': P('b', 'foot_r')}, fat={'chest': 1.2}, **K, bones='''
    hips  -      0 .29 -.03
    chest hips   0 .40 -.03
    neck  chest  0 .535 .33
    head  neck   0 .84 .285    > 0 .915 .42
    jaw   head   0 .888 .41    > 0 .862 .55
    tail1 chest  0 .47 -.455   > 0 .95 -.68
    wl1 chest .010 .620 -.13   > .22 .41 -.13
    hl1 hips  .088 .245 -.03
    hl2 hl1   .098 .140 -.040
    hl3 hl2   .100 .045 -.01   > .102 .010 .15'''))
