"""ECHO ISLES - Parelsnuit, a small anteater that is a cup of pearl milk tea with a straw for a nose, and Pareleter, the long one with a
loop in its straw and a tail of milk foam. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
import _raw, kit
from _raw import make, noise, np, part, path, raw, smooth, unit
import _raw; from scipy import sparse as _sp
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
def colours(b, tea, deep, light, fur, furdeep, straw):
    b.skin('fur', fur, deep=furdeep, light='#FFF0D4', brush=.09, grain=26, shade=.6, edge=.7); b.skin('cup', tea, deep=deep, light=light, brush=.05, grain=12, shade=.55, edge=.5); b.skin('foam', '#FFF1D8', deep='#D9AE7E', light='#FFFFF8', brush=.05, grain=16, shade=.75, edge=.6)
    b.skin('lid', '#FBEBCB', deep='#C99E6C', light='#FFFFF6', brush=.03, shade=.55, edge=1); b.skin('pearl', '#33201E', deep='#140C10', light='#A07A68', brush=.02, shade=.5, edge=.6); b.skin('claw', '#4A3029', deep='#1F1316', light='#B58E70', brush=.04, shade=.5, edge=1)
    b.skin('straw', straw, deep='#1C5C62', light='#A8E8DC', brush=.03, shade=.5, edge=.7); b.skin('hole', '#4A2E26', deep='#22141A', light='#7A5040')
def frames(P, start=(1, 0, 0)):
    """Sides for a line that may go round: the frame is carried along, so nothing twists."""
    T = unit(np.gradient(P, axis=0)); s = np.array(start, float); S = []
    for t in T: s = unit(s-t*(s @ t)); S.append(s)
    return np.array(S), np.cross(T, np.array(S)), T
def straw(b, P, r, turns, steps=5, n=10, cut=.8):
    """A drinking straw along a line: a stripe that goes round, the end cut slantwise with the hole in it."""
    P, _, _ = path(np.array(P, float), 1, steps, calm=True); m = len(P); S, U, T = frames(P); a = np.arange(n)/n*2*np.pi; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L /= L[-1]; V, Q, F = [], [], []
    for j in range(m):
        for w in a: V.append(P[j]+r*(S[j]*np.cos(w)+U[j]*np.sin(w))+(T[j]*r*cut*(np.sin(w) if U[-1][1] > 0 else -np.sin(w)) if j == m-1 else 0)); Q.append((w/2/np.pi, L[j]))
    for j in range(m-1):
        for i in range(n): x, y = j*n+i, j*n+(i+1) % n; F += [[x, y, x+n], [y, y+n, x+n]]
    c = len(V); V.append(P[0]); Q.append((0, 0)); F += [[c, (i+1) % n, i] for i in range(n)]; e = len(V); d = 1 if U[-1][1] > 0 else -1
    for k, back in ((.74, .0), (.70, r*1.3)):
        for w in a: V.append(P[-1]+r*k*(S[-1]*np.cos(w)+U[-1]*np.sin(w))+T[-1]*(r*cut*d*np.sin(w)*(1 if back == 0 else .3)-back)); Q.append((w/2/np.pi, 1.2 if back == 0 else 1.5))
    for i in range(n): x, y = (m-1)*n+i, (m-1)*n+(i+1) % n; F += [[x, y, e+i], [y, e+(i+1) % n, e+i], [e+i, e+(i+1) % n, e+n+i], [e+(i+1) % n, e+n+(i+1) % n, e+n+i]]
    c = len(V); V.append(P[-1]-T[-1]*r*1.3); Q.append((0, 1.5)); F += [[c, e+n+i, e+n+(i+1) % n] for i in range(n)]; b.piece('straw', V, F, Q, 'straw')
    b.patch(lambda p, n_, q: (np.abs((q[:, 0]+q[:, 1]*turns) % 1-.5) < .23)*(q[:, 1] < 1.1), '#FFF3DC', on='straw', much=.95); b.patch(lambda p, n_, q: smooth(q[:, 1], 1.05, 1.3), '#3A2420', on='straw')
def pearls(b, name, B, X, rad, rows, r, cap=.62, legs=()):
    """Half sunk round the cup: rows of (how high, how many, where the first one is)."""
    Z = np.cross([1, 0, 0], X)
    for k, (h, n, off) in enumerate(rows):
        for i in range(n):
            w = (i+off)/n*2*np.pi; o = np.array([1, 0, 0])*np.sin(w)+Z*np.cos(w); c = B+X*h+o*(rad(h)-r*(1-cap)*.9)
            if any(np.hypot(abs(c[0])-x, c[2]-z) < q for x, z, q in legs): continue      # none on a knee
            b.lathe(name, [(0, -r*.2), (r*.92, 0), (r*.94, r*.35), (r*.62, r*.78), (0, r)], 'pearl', c, unit(o), n=10, more=1, fine=(i+k) % 2 == 1)
    b.patch(lambda p, n_, q: 1-smooth(np.linalg.norm(n_-unit(np.array([.35, .85, .25])), axis=1), .25, .5), '#C9A490', on=name, much=.75)
def band(b, name, B, X, rad, top, low, thick, seed, n=8, nu=64, nv=5):
    """Milk foam that hangs over an edge: soft drips, each as long as it likes."""
    Z = np.cross([1, 0, 0], X); rng = np.random.default_rng(seed); long = .45+.75*rng.random(n); wide = .8+.4*rng.random(n)
    def f(u, v):
        w = u*2*np.pi; k = u*n % n; i = int(k); d = (1-np.abs(2*(k-i)-1)**2.6)*long[i]*low; h = top-v*(low*.42+d); o = np.array([1, 0, 0])*np.sin(w)+Z*np.cos(w); return B+X*h+o*(rad(h)+thick*(.35+.65*np.sin(np.pi*min(1, .25+.72*v))))
    b.sheet(name, f, nu, nv, thick, 'foam', round_=True)
def claws(b, at, to, r, both=True):
    """Two thick round claws side by side that turn inwards."""
    for s in ((1, -1) if both else (1,)):
        for x in (.034, -.028): A = np.array(at, float)+[x, 0, 0]; T = np.array(to, float)+[x*.6, 0, 0]; M = (A+T)/2+[0, r*1.0, .012]; b.tube('claw_l' if s > 0 else 'claw_r', [A*[s, 1, 1], M*[s, 1, 1], T*[s, 1, 1]], [r, r*.92, r*.38], 'claw', 7, 3)
blush = lambda b, at, r, c='#F08C6A', k=.55: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((half(p)-np.array(at))/np.array(r), axis=1), .45, 1.1), c, on='flesh', much=k)
def tea(b, B, X, H, dark, milk):
    """What is in the cup: dark below, milk that swirls down from above, and a light that runs along the side."""
    Z = np.cross([1, 0, 0], X); h = lambda p: ((p-B) @ X)/H; ang = lambda p: np.arctan2(p[:, 0], (p-B) @ Z)
    b.patch(lambda p, n, q: (1-smooth(h(p), .02, .42)), dark, on='cup', much=.75); b.patch(lambda p, n, q: smooth(h(p)+.10*np.sin(ang(p)*3+h(p)*7)+.05*np.sin(ang(p)*7-h(p)*9), .66, .76), milk, on='cup', much=.8)
    b.patch(lambda p, n, q: (1-smooth(np.abs(h(p)+.09*np.sin(ang(p)*3+h(p)*7+.9)-.56), .012, .035)), milk, on='cup', much=.55); b.patch(lambda p, n, q: (1-smooth(np.abs(np.abs(ang(p))-1.05), .05, .10))*smooth(h(p), .30, .40)*(1-smooth(h(p), .80, .90)), '#FFF9EA', on='cup', much=.7)
def whip(b, pts, rad, turns, back):
    """Cream from the piping bag: four ropes that go round each other along a line, a little caramel in the folds."""
    C, W, T_ = path(pts, rad, 5, calm=True); S_, U_, _ = frames(C); b.limb(C[::3], W[::3]*.72, 'foam', .03, n=2)
    for k in range(4): a = k*np.pi/2+T_*2*np.pi*turns; b.limb((C+(S_*np.cos(a)[:, None]+U_*np.sin(a)[:, None])*(W*.52)[:, None])[1:], np.maximum(W[1:]*.50, .010), 'foam', .010, n=1)
    def valley(p):                                                         # how deep between two ropes
        g = np.linspace(0, len(C)-1, 600); k = np.arange(len(C)); C2, S2, U2 = [np.stack([np.interp(g, k, V[:, j]) for j in range(3)], 1) for V in (C, S_, U_)]; T2 = np.interp(g, k, T_)
        i = np.concatenate([np.argmin(((q[:, None]-C2[None])**2).sum(2), 1) for q in np.array_split(p, max(1, len(p)//4000))]); d = p-C2[i]; t = T2[i]; w = np.arctan2((d*U2[i]).sum(1), (d*S2[i]).sum(1))-t*2*np.pi*turns; return smooth(-np.cos(4*w), .55, 1.)*smooth(t, .06, .16)*(1-smooth(t, .90, .99))
    b.patch(lambda p, n, q: valley(p)*(p[:, 2] < back)*(np.abs(p[:, 0]) < .24), '#E2BC8C', on='flesh', much=.7)
# ---------------------------------------------------------------- young: a round cup that sniffs
def young(b):
    colours(b, '#C99463', '#7C4C30', '#F6D3A4', '#E6C296', '#9C6A44', '#38A39B'); B, X, H = np.array([0, .165, .010]), unit(np.array([0, .99, -.150])), .47; rad = lambda h: np.interp(h, [0, .05, H], [.205, .232, .290])
    b.lathe('cup', [(0, -.005), (.12, -.005), (.195, .0), (.222, .022), (.234, .06), (.262, .27), (.288, H), (.20, H+.005), (0, H+.005)], 'cup', B, X, n=40, more=2); tea(b, B, X, H, '#6E4028', '#FFE9C8'); pearls(b, 'pearls', B, X, rad, ((.075, 12, .5), (.155, 12, 0)), .038, legs=((.155, .150, .085), (.165, -.150, .085)))
    T = B+X*H; b.lathe('lid', [(0, -.01), (.28, -.012), (.318, -.004), (.326, .018), (.314, .042), (.262, .052), (.250, .066), (.225, .070), (.210, .054), (.12, .050), (.095, .054), (.088, .078), (.055, .082), (.046, .060), (0, .058)], 'lid', T, X, n=40, more=2); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(p-(T+X*.06), axis=1), .035, .052), '#6E4028', on='lid', much=.85)
    b.patch(lambda p, n, q: np.maximum(1-smooth(np.abs(np.linalg.norm(p-(T+X*.055), axis=1)-.165), .006, .014), 1-smooth(np.abs(np.linalg.norm(p-(T+X*.055), axis=1)-.208), .004, .012))*(n[:, 1] > .5), '#D9AE78', on='lid', much=.7)
    b.limb([(0, .40, .14), (0, .455, .30)], [.125, .118], 'fur', .05); b.ball((0, .505, .355), (.178, .158, .165), 'fur', .06); b.ball((.092, .465, .410), (.082, .072, .080), 'fur', .05, both=True); b.limb([(0, .455, .42), (0, .400, .510), (0, .374, .550)], [.105, .074, .058], 'fur', .05)
    b.eye((.100, .546, .447), .063, (.28, .08, 1), iris='#C07C3A', ring='#8A5226', pupil='#22120E', size=.90, dot=.64, lash='#5E3A22', open=(48, 48)); blush(b, (.140, .452, .440), (.044, .030, .06))
    b.ball((.132, .652, .318), (.062, .062, .030), 'fur', .016, both=True, turn=(-12, 22, 0)); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((half(p)-[.142, .656, .350])/[.038, .040, .022], axis=1), .7, 1.05), '#D98A66', on='flesh', much=.8)
    b.patch(lambda p, n, q: (1-smooth(np.abs(p[:, 0]), .020, .050))*smooth(p[:, 1], .56, .62)*smooth(p[:, 2], .10, .22), '#B98558', on='flesh', much=.7)
    straw(b, [(0, .385, .530), (0, .315, .620), (0, .215, .725), (0, .105, .835)], .052, 3.1, steps=6, n=12); b.lathe('collar', [(.044, -.034), (.070, -.028), (.078, 0), (.070, .026), (.046, .032)], 'lid', (0, .348, .582), unit(np.array([0, -.60, .80])), n=18, more=1)
    for z, x in ((.150, .150), (-.150, .160)): b.limb([(x, .27, z*.85), (x+.012, .15, z), (x+.014, .060, z+.012)], [.096, .068, .060], 'fur', .03, both=True); b.ball((x+.014, .048, z+.030), (.080, .050, .088), 'fur', .03, both=True)
    claws(b, (.160, .036, .222), (.140, .014, .292), .027); b.toes((.174, .030, -.070), (.176, .022, -.030), .026, 'claw', n=3, fan=34, tip=.8, flat=.9)
    whip(b, [(0, .28, -.20), (0, .335, -.340), (0, .47, -.440), (0, .64, -.470), (0, .80, -.440), (0, .905, -.350), (0, .915, -.262), (0, .965, -.215)], [.060, .100, .142, .138, .112, .076, .044, .012], 1.5, -.20)
# ---------------------------------------------------------------- grown
R, YAW, CY = .160, np.radians(24), .902   # the loop runs from nose to tail: a full ring from the side, narrow from the front, so that the face stays free
LOOP = [(0, .547, .455), (.003, .541, .530), (.010, .590, .598), (.018, .665, .650)]+[(R*np.sin(t)*np.sin(YAW)+d, CY-R*np.cos(t), .655+R*np.sin(t)*np.cos(YAW)) for t, d in zip(np.radians(np.linspace(28, 345, 14)), np.linspace(.004, -.012, 14))]+[(-.030, .722, .690), (-.034, .672, .762), (-.040, .580, .812), (-.052, .470, .846), (-.066, .350, .876), (-.078, .240, .908)]
def grown(b):
    colours(b, '#BC8455', '#68402C', '#EDC493', '#D9B286', '#8E5E3E', '#2F938D'); B, X, H = np.array([0, .275, -.020]), unit(np.array([0, .995, -.10])), .46; rad = lambda h: np.interp(h, [0, .05, H], [.168, .196, .240])
    b.lathe('cup', [(0, -.005), (.10, -.005), (.160, .0), (.186, .020), (.197, .055), (.218, .26), (.240, H), (.16, H+.005), (0, H+.005)], 'cup', B, X, n=40, more=2); tea(b, B, X, H, '#5A3322', '#F6DDB6'); pearls(b, 'pearls', B, X, rad, ((.060, 12, 0), (.118, 12, .5), (.176, 12, 0)), .029, legs=((.130, .115, .072), (.135, -.155, .072)))
    T = B+X*H; b.lathe('lid', [(0, -.01), (.235, -.014), (.270, -.004), (.278, .014), (.268, .032), (.228, .038), (.218, .050), (.205, .085), (.172, .125), (.120, .152), (.070, .160), (.064, .150), (0, .148)], 'lid', T, X, n=40, more=2)
    b.lathe('swirl', [(0, .13), (.062, .140), (.072, .160), (.058, .178), (.048, .182), (.050, .196), (.036, .210), (.026, .214), (.020, .234), (0, .250)], 'foam', T, X, n=16, more=2); b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 0]*2+((p-T) @ X)*14) % 1-.5), .06, .16))*smooth((p-T) @ X, .055, .07)*(1-smooth((p-T) @ X, .14, .155)), '#D9AE78', on='lid', much=.6)
    band(b, 'foam', B, X, rad, H-.004, .125, .024, 5)
    b.limb([(0, .52, .12), (0, .560, .270), (0, .565, .330)], [.118, .098, .092], 'fur', .05); b.ball((0, .586, .350), (.140, .118, .128), 'fur', .05); b.ball((.070, .546, .384), (.074, .058, .068), 'fur', .04, both=True); b.limb([(0, .562, .42), (0, .548, .475)], [.066, .044], 'fur', .04)
    b.eye((.094, .624, .412), .051, (.40, .06, .95), iris='#C07C3A', ring='#8A5226', pupil='#22120E', size=.90, dot=.62, lash='#5E3A22', open=(48, 47)); blush(b, (.112, .545, .390), (.03, .022, .045))
    b.ball((.114, .692, .300), (.047, .048, .023), 'fur', .012, both=True, turn=(-12, 25, 0)); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((half(p)-[.122, .694, .325])/[.029, .031, .018], axis=1), .7, 1.05), '#D98A66', on='flesh', much=.8)
    b.patch(lambda p, n, q: np.maximum((1-smooth(np.abs(p[:, 0]), .016, .042))*smooth(p[:, 1], .60, .65), (1-smooth(np.abs(p[:, 1]-.500-.30*(p[:, 2]-.20)), .020, .034))*smooth(np.abs(p[:, 0]), .03, .06))*smooth(p[:, 2], .06, .16)*(1-smooth(p[:, 2], .36, .44)), '#7C4C30', on='flesh', much=.75)
    straw(b, path(LOOP, 1, 3)[0], .026, 7.5, steps=1, n=9); b.lathe('collar', [(.026, -.018), (.046, -.015), (.050, 0), (.046, .015), (.026, .018)], 'lid', (0, .528, .488), unit(np.array([0, -.50, .85])), n=14, more=1); b.lathe('luck', [(0, -.034), (.026, -.022), (.035, 0), (.026, .024), (0, .036)], 'pearl', (0, CY+R+.050, .655), (0, 1, 0), n=12, more=2); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm(p-[.015, CY+R+.065, .675], axis=1), .008, .016), '#E8D0C0', on='luck', much=.9)
    for z, x, k in ((.120, .125, 1.0), (-.150, .130, 1.06)): b.limb([(x, .37, z*.85), (x+.012, .22, z+(.012 if z > 0 else -.022)), (x+.012, .065, z+.006)], [.092*k, .064*k, .052], 'fur', .035, both=True); b.ball((x+.012, .050, z+.020), (.070, .052, .078), 'fur', .03, both=True)
    b.patch(lambda p, n, q: (1-smooth(np.abs(p[:, 1]-.135), .018, .032))*(p[:, 1] < .25)*(np.abs(p[:, 0]) > .05)*(p[:, 2] > -.27), '#7C4C30', on='flesh', much=.7)
    claws(b, (.134, .042, .185), (.108, .016, .262), .027); b.toes((.142, .030, -.080), (.144, .022, -.045), .022, 'claw', n=3, fan=34, tip=.8, flat=.9)
    whip(b, [(0, .47, -.215), (0, .600, -.310), (0, .665, -.440), (0, .620, -.590), (0, .490, -.700), (0, .345, -.765), (0, .225, -.825), (0, .190, -.900), (0, .240, -.950)], [.070, .112, .150, .164, .154, .126, .088, .048, .012], 1.75, -.275)      # the tail: the same cream as when it was small, now a heavy plume
_fewer = _raw.fewer
def fewer(V, F, n):
    """Two triangles back to back on the same three points (a crumb without an inside) go: Blender would drop one of them."""
    V, F = _fewer(V, F, n); _, at, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); F = F[c[at.ravel()] == 1]; u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(F.shape)
_raw.fewer = fewer
_levels = kit.levels
def levels(sh, targets):
    """Where the eye goes first (the face, the straw) more triangles stay: its bends count for more."""
    N, k = sh.N, 1+1.2*smooth(sh.P[:, 2], .30, .36)*(sh.P[:, 1] > .30)+1.2*smooth(sh.P[:, 2], .48, .52)*(sh.P[:, 1] > .20)+2.8*(part(sh.name, 'pearls', 'claw_l', 'claw_r')(sh.P, None) > 0)
    sh.N = N*k[:, None]
    try: return _levels(sh, targets)
    finally: sh.N = N
kit.levels = levels
raw('parelsnuit_a', young, flesh=13000); raw('parelsnuit_b', grown, flesh=13000); P_ = lambda f, *w: part('parelsnuit_'+f, *w); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
make('parelsnuit',
  a=dict(tall=.66, mid=.0, near=6800, shine=lambda p, c: .75*P_('a', 'cup', 'pearls')(p, c)+.45*P_('a', 'lid', 'straw', 'collar')(p, c)+.5*P_('a', 'claw_l', 'claw_r')(p, c), stiff={'chest': P_('a', 'cup', 'pearls', 'lid'), 'head': P_('a', 'straw', 'collar'), 'fl3': P_('a', 'claw_l'), 'fr3': P_('a', 'claw_r')}, fat={'head': 1.3}, **K, bones='''
    hips  -      0 .27 -.13
    chest hips   0 .30 .06
    neck  chest  0 .42 .21
    head  neck   0 .465 .31    > 0 .50 .46
    ear_l head   .105 .630 .315 > .15 .70 .30
    tail1 hips   0 .32 -.29
    tail2 tail1  0 .46 -.445
    tail3 tail2  0 .66 -.485
    tail4 tail3  0 .83 -.445   > 0 .88 -.30
    fl1 chest .152 .26 .135
    fl2 fl1   .162 .155 .150
    fl3 fl2   .164 .055 .162   > .160 .02 .26
    hl1 hips  .160 .26 -.135
    hl2 hl1   .172 .155 -.150
    hl3 hl2   .174 .055 -.138  > .175 .02 -.05'''),
  b=dict(tall=1.76, mid=.0, near=6900, quality=76, shine=lambda p, c: .7*P_('b', 'cup', 'pearls', 'luck')(p, c)+.4*P_('b', 'lid', 'straw', 'collar')(p, c)+.45*P_('b', 'claw_l', 'claw_r')(p, c), stiff={'chest': P_('b', 'cup', 'pearls', 'lid', 'swirl', 'foam'), 'head': lambda p, c: np.maximum(P_('b', 'collar', 'luck')(p, c), P_('b', 'straw')(p, c)*((p[:, 1] > .60) | (p[:, 2] < .70))), 'fl3': P_('b', 'claw_l'), 'fr3': P_('b', 'claw_r')}, fat={'head': 1.2}, **K, bones='''
    hips  -      0 .38 -.14
    chest hips   0 .42 .04
    neck  chest  0 .535 .18
    head  neck   0 .56 .29     > 0 .575 .42
    x_straw1 head -.040 .580 .812
    x_straw2 x_straw1 -.055 .440 .853 > -.078 .240 .908
    ear_l head   .084 .656 .30 > .120 .71 .285
    tail1 hips   0 .54 -.25
    tail2 tail1  0 .64 -.42
    tail3 tail2  0 .59 -.61
    tail4 tail3  0 .40 -.735   > 0 .20 -.86
    fl1 chest .126 .36 .10
    fl2 fl1   .137 .22 .128
    fl3 fl2   .137 .055 .126   > .125 .02 .23
    hl1 hips  .130 .36 -.13
    hl2 hl1   .142 .22 -.17
    hl3 hl2   .142 .055 -.145  > .144 .02 -.06'''))
