"""ECHO ISLES - Tjili, a cockatoo chick in a fat lantern pepper with a crest of chillies, and Pepertoe, a slim dancer with a fan of seven
chillies on his head and a string of dried ones for a tail. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
from _raw import hang, kit, make, noise, np, part, path, raw, smooth, unit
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
def colours(b):
    b.skin('cream', '#FFF0D2', deep='#D9A878', light='#FFFFF4', brush=.06, grain=26, shade=.55); b.skin('red', '#DB3522', deep='#8E1A1C', light='#FF9A66', brush=.07, grain=16, shade=.7, edge=.9); b.skin('pod', '#B5131B', deep='#5E0A18', light='#F0705C', brush=.04, grain=20, shade=.6, edge=.7); b.skin('dry', '#A3231D', deep='#5A1018', light='#E8663F', brush=.12, grain=30, shade=.6, edge=1)
    b.skin('green', '#5E9A3C', deep='#2C5A2A', light='#B9E07A', brush=.10, grain=18, shade=.6, edge=.8); b.skin('leaf', '#69A646', deep='#2F6432', light='#CFE98E', brush=.08, grain=16, shade=.55); b.skin('under', '#8DBE5C', deep='#457A38', light='#DDF0A0', brush=.06, shade=.5); b.skin('orange', '#F27F1E', deep='#B53A12', light='#FFC860', brush=.08, shade=.55)
    b.skin('beak', '#5A3326', deep='#2C1816', light='#B07A58', brush=.05, shade=.5, edge=1); b.skin('foot', '#A58A48', deep='#5E4826', light='#E0CB86', brush=.08, shade=.6); b.skin('straw', '#C9A24F', deep='#80602A', light='#F6DE96', brush=.12, shade=.55)
def rings(b, name, L, skin, fine=False, **k):
    """Closed rings of points, one after the other, with both ends shut."""
    L = np.array(L, float); m, n = L.shape[:2]; V = [*L.reshape(-1, 3)]; Q = [(i/n, j/(m-1)) for j in range(m) for i in range(n)]; F = []
    for j in range(m-1):
        for i in range(n): a, c = j*n+i, j*n+(i+1) % n; F += [[a, c, a+n], [c, c+n, a+n]]
    for j, o in ((0, 1), (m-1, -1)): c = len(V); V.append(L[j].mean(0)); Q.append((.5, j/(m-1))); F += [[c, j*n+(i+1) % n, j*n+i][::o] for i in range(n)]
    b.piece(name, V, F, Q, skin, fine=fine, **k)
def hook(b, name, S, n=12):
    """A beak that bends down: rows of (y, z, half width, half height, how far the ring leans forward in degrees)."""
    S = np.array(S, float); P, _, _ = path(S[:, :3], 1, 3, calm=True); H, _, _ = path(np.c_[S[:, 3:], np.zeros(len(S))], 1, 3, calm=True); a = np.arange(n)/n*2*np.pi
    rings(b, name, [[(w*np.sin(t)*(1-.25*max(0, np.cos(t))), y+h*np.cos(t)*np.cos(np.radians(g)), z+h*np.cos(t)*np.sin(np.radians(g))) for t in a] for (y, z, w), (h, g, _) in zip(P, H)], 'beak')
def halves(b):
    """The last thing made, cut along its length in two pieces: a small closed tube has no seam of its own and would not lie flat on the sheet."""
    p = b.parts.pop(); V, F, Q = np.array(p['V']), np.array(p['F']), np.array(p['Q']); m = Q[F, 0].mean(1) < .5
    for k in (m, ~m): u, i = np.unique(F[k], return_inverse=True); b.parts.append({**p, 'V': V[u], 'F': i.reshape(-1, 3), 'Q': Q[u]})
def chilli(b, name, at, to, r, bend=(0, 0, 0), skin='pod', cap=True, fine=False, n=8, more=2, fat=(.70, 1, .86, .54, .08)):
    """A pepper from its stem to its point; bend = how far the middle hangs out."""
    at, to, bend = (np.array(x, float) for x in (at, to, bend)); L = np.linalg.norm(to-at); d = unit(to-at); P = [at+(to-at)*t+bend*np.sin(t*np.pi)*L+unit(to-at+1e-9)*0 for t in (0, .22, .5, .78, 1)]
    b.tube(name, P, [r*k for k in fat], skin, n, more, fine=fine); halves(b)
    if cap: e = unit(P[1]-P[0]); b.lathe(name+'_cap', [(0, -r*.98), (r*.20, -r*.95), (r*.24, -r*.45), (r*.78, -r*.22), (r*1.0, r*.38)], 'green', at, e, n=max(6, n-1), more=1, wave=lambda w, t: 1+.10*np.cos(w*2*np.pi*5), close=False, fine=True)
def peppers(b, *on): b.patch(lambda p, n, q: smooth(q[:, 1], .62, 1), '#8E1A1C', on=on, much=.6); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 1]-.40), .10, .26))*smooth(n[:, 1]+.35*n[:, 2], .72, 1.0), '#FF9C88', on=on, much=.45)
def leaf(b, name, f, nu, nv, thick, skin, under=None, fine=False):
    """A leaf as a lens: a front and a back that meet in a sharp edge. Two pieces, so that each lies flat on the sheet of paint. f(u, v) -> place."""
    U, W = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1), indexing='ij'); P = np.array([[f(u, v) for v in W[0]] for u in U[:, 0]], float); n = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); e = (np.minimum(1, 4*U*(1-U)*1.15)*np.minimum(1, 5*W+.0)*np.minimum(1, 4*(1-W)))[..., None]**.6; e = np.maximum(e, .03); I = np.arange((nu+1)*(nv+1)).reshape(nu+1, nv+1); a, c, d, g = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F = np.r_[np.c_[a, c, d], np.c_[a, d, g]]; Q = np.c_[U.ravel(), W.ravel()]
    for k, sk in ((1, skin), (-1, under or skin)): b.piece(name, (P+n*thick*.5*e*k).reshape(-1, 3), F[:, ::k], Q, sk, fine=fine, turn=False)
def blade(b, name, at, to, up, wide, skin, curl=0, cup=.25, thick=.020, nu=4, nv=6, tip=.62, fine=False, under=None, start=.25):
    """A leaf for a feather, from its root to its point; `up` is the side it shows."""
    at, to = np.array(at, float), np.array(to, float); L = np.linalg.norm(to-at); d = (to-at)/L; u_ = np.array(up, float); u_ = unit(u_-d*(u_ @ d)); s = np.cross(d, u_)
    f = lambda u, v: at+d*L*v+u_*(curl*L*v*v-cup*wide*(2*u-1)**2)+s*(2*u-1)*wide*max(.05, np.sin(np.pi*min(1, start+(1-start)*v)**(1/tip*.62))**.95); m = np.cross(f(.6, .5)-f(.4, .5), f(.5, .6)-f(.5, .4)) @ u_
    leaf(b, name, f if m > 0 else (lambda u, v: f(1-u, v)), nu, nv, thick, skin, under, fine)
def veins(b, on, colour, edge=None, k=5):
    b.patch(lambda p, n, q: np.maximum(1-smooth(np.abs(q[:, 0]-.5), .025, .07), .75*(1-smooth(np.abs((q[:, 1]*k-np.abs(q[:, 0]-.5)*2.2) % 1-.5), .05, .13))*smooth(q[:, 1], .08, .2))*(1-smooth(q[:, 1], .84, .96)), colour, on=on, much=.65)
    if edge: b.patch(lambda p, n, q: smooth(q[:, 1], .60, .98), edge, on=on, much=.8)
def claw(b, at, r, long, back=.6, fan=30):
    """A thin foot: three toes to the front and one behind."""
    x, y, z = at; b.toes((x, y+.004, z), (x+.010, y-.006, z+long), r, 'foot', n=3, fan=fan, tip=1.1, flat=.9); b.limb([(x, y+.004, z), (x-.004, y-.006, z-long*back)], [r, r*.95], 'foot', .01, both=True, flat=.9)
def scales(b, row, wide, dark, light, where, much=.55):
    """Small feathers painted on the body: rows of round tips that lie over each other, a thin shade under every tip and light on it."""
    def tip(p):
        v = p[:, 1]/row; a = np.arctan2(p[:, 0], p[:, 2]+.02)*.12/wide; best = np.full(len(p), 9.)
        for o in (-1, 0, 1): j = np.floor(v)+o; w = a+.5*(j % 2); u = (w-np.floor(w))*2-1; d = v-j-.95*(1-np.sqrt(np.clip(1-u*u, 0, 1))); best = np.where(np.abs(d) < np.abs(best), d, best)
        return best                                                         # > 0 on the feather, < 0 just under its tip
    b.patch(lambda p, n, q: smooth(tip(p), -.34, -.05)*(tip(p) < .02)*where(p), dark, on='flesh', much=much); b.patch(lambda p, n, q: (1-smooth(np.abs(tip(p)-.10), .04, .13))*where(p), light, on='flesh', much=much*.8)
blush = lambda b, at, r, c='#F27A4A', k=.6: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((half(p)-np.array(at))/np.array(r), axis=1), .45, 1.1), c, on='flesh', much=k)
D = np.pi/180
# ---------------------------------------------------------------- young: a pepper with a head
def young(b):
    colours(b); Y = .15; lobe = lambda w, t: .87+.13*np.abs(np.sin(6*np.pi*w))**.65
    b.lathe('pepper', [(0, .035), (.045, .022), (.095, .0), (.150, .012), (.205, .070), (.248, .165), (.268, .275), (.262, .370), (.225, .440), (.160, .478), (.080, .490), (0, .485)], 'red', (0, Y, 0), n=60, more=3, wave=lobe)
    b.patch(lambda p, n, q: 1-smooth(np.abs(np.sin(6*np.pi*q[:, 0])), .06, .34), '#8E1A1C', on='pepper', much=.72); b.patch(lambda p, n, q: smooth(np.abs(np.sin(6*np.pi*q[:, 0])), .80, .98)*smooth(q[:, 1], .50, .66)*(1-smooth(q[:, 1], .74, .84)), '#FF9A68', on='pepper', much=.6); b.patch(lambda p, n, q: 1-smooth(p[:, 1], Y, Y+.14), '#A81F1C', on='pepper', much=.5)
    b.ball((0, .760, .025), (.200, .185, .190), 'cream'); b.ball((.085, .715, .105), (.112, .095, .100), 'cream', .05, both=True); b.limb([(0, .60, .0), (0, .70, .01)], [.13, .15], 'cream', .05)
    b.eye((.090, .788, .150), .076, (.22, .05, 1), iris='#F7B437', ring='#CB7D1E', pupil='#22120E', size=.90, dot=.62, lash='#6A4024', open=(49, 47)); blush(b, (.150, .694, .160), (.045, .036, .060))
    hook(b, 'beak', [(.735, .185, .052, .050, 0), (.738, .235, .050, .046, 18), (.716, .272, .038, .034, 48), (.682, .284, .021, .020, 80), (.655, .276, .006, .006, 95)]); hook(b, 'low', [(.680, .180, .036, .022, 0), (.676, .222, .030, .018, -10), (.680, .248, .014, .010, -25)])
    for i in range(6):                                                     # the green star of the stem: his collar
        w = i/6*2*np.pi; o = np.array([np.sin(w), 0, np.cos(w)]); f = lambda u, v, o=o: (lambda r, h, x: np.array([0, h, 0])+o*r+np.cross([0, 1, 0], o)*x)(.122+.182*np.sin(v*1.35), .656+.034*np.sin(v*3)-.140*v**2.0, (2*u-1)*(.092*(1-v**1.6)+.006)*(1+.25*np.sin(v*np.pi)))
        leaf(b, 'collar', lambda u, v: f(1-u, v), 6, 6, .030, 'green')
    b.lathe('collar', [(.136, -.030), (.156, -.010), (.158, .012), (.136, .028), (.112, .020)], 'green', (0, .648, .0), n=24, more=1, close=False, wave=lambda w, t: 1+.03*np.cos(w*12*np.pi)); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 0]-.5), .03, .09))*(1-smooth(q[:, 1], .8, .95)), '#A9D66A', on='collar', much=.6); b.patch(lambda p, n, q: smooth(q[:, 1], .75, 1), '#3F7A34', on='collar', much=.5)
    chilli(b, 'crest_m', (0, .945, .030), (0, 1.165, -.205), .041, (0, .20, .20), n=9, more=3); chilli(b, 'crest_l', (.082, .930, .000), (.250, 1.070, -.215), .037, (.03, .22, .14), n=9, more=3); chilli(b, 'crest_r', (-.082, .930, .000), (-.250, 1.070, -.215), .037, (-.03, .22, .14), n=9, more=3)
    scales(b, .044, .036, '#D9A878', '#FFFFF4', lambda p: smooth(p[:, 1], .66, .70)*(1-smooth(p[:, 1], .88, .94))*(1-smooth(p[:, 2]+.25*np.abs(p[:, 0]), .0, .06)), .5); peppers(b, 'crest_m', 'crest_l', 'crest_r')
    for s in (1, -1):
        nm = 'wing_l' if s > 0 else 'wing_r'
        for row, L, z0, y0 in ((1, .285, .0, -.020), (0, .190, .0, .0)):
            for i in range(3): a = (-14+i*25)*D; r = np.array([.243+.010*(1-row)+.004*i, .545+y0, .045-.045*i]); d = np.array([.17-.03*i, -np.cos(a), -np.sin(a)]); blade(b, nm, r*[s, 1, 1], (r+unit(d)*L)*[s, 1, 1], (s, .15, 0), .078 if row else .070, 'leaf', curl=.16, fine=row == 0, under='under')
    veins(b, ['wing_l', 'wing_r'], '#CFE39A')
    for x in (.052, -.052): chilli(b, 'tail', (x, .245, -.205), (x*2.1, .150, -.430), .046, (x*.4, .16, -.05), n=9)
    peppers(b, 'tail')
    b.limb([(.085, .215, -.005), (.092, .11, -.012), (.094, .030, .0)], [.030, .0185, .0195], 'foot', .01, both=True); claw(b, (.094, .024, .0), .0175, .125)
# ---------------------------------------------------------------- grown
CORD = [(0, .345, -.120), (0, .315, -.205), (0, .245, -.270), (0, .160, -.315), (0, .085, -.355), (0, .045, -.400)]
def grown(b):
    colours(b)
    b.limb([(0, .325, -.150), (0, .375, -.075), (0, .455, -.005), (0, .555, .022)], [.066, .104, .132, .088], 'red', .05); b.ball((0, .372, .000), (.118, .105, .118), 'red', .05); b.ball((0, .298, -.028), (.114, .098, .112), 'red', .05); b.limb([(0, .485, .082), (0, .545, .074), (0, .600, .060)], [.062, .070, .066], 'cream', .035); b.limb([(0, .54, .032), (0, .62, .043), (0, .70, .055)], [.080, .064, .074], 'cream', .05); b.limb([(0, .325, -.10), (0, .325, -.17)], [.058, .032], 'red', .04)
    front = lambda p: smooth(p[:, 2]-.55*np.abs(p[:, 0]), .045, .075)*smooth(p[:, 1]-.25*np.abs(p[:, 0]), .41, .45); scales(b, .046, .034, '#8E1A1C', '#FF8A52', lambda p: smooth(p[:, 1], .27, .31)*(1-smooth(p[:, 1], .56, .60))*(1-front(p))*(np.abs(p[:, 0]) < .13)); scales(b, .040, .030, '#D9A878', '#FFFFF4', lambda p: smooth(p[:, 1], .30, .34)*(1-smooth(p[:, 1], .60, .64))*front(p), .35)
    b.ball((0, .715, .060), (.108, .098, .108), 'cream', .05); b.ball((.045, .695, .105), (.055, .050, .055), 'cream', .03, both=True)
    b.eye((.055, .736, .127), .046, (.24, .03, 1), iris='#F7B437', ring='#CB7D1E', pupil='#22120E', size=.90, dot=.58, lash='#6A4024', open=(49, 46)); blush(b, (.088, .678, .108), (.030, .025, .040))
    hook(b, 'beak', [(.712, .140, .034, .034, 0), (.714, .180, .033, .032, 18), (.696, .214, .026, .025, 48), (.664, .226, .015, .015, 80), (.636, .218, .004, .004, 95)]); hook(b, 'low', [(.672, .135, .024, .016, 0), (.668, .172, .020, .013, -10), (.670, .194, .009, .007, -25)])
    for i, (a, L, r) in enumerate(((0, .275, .031), (20, .262, .029), (40, .232, .027), (60, .190, .025))):   # the fan
        for s in ((1, -1) if a else (1,)):
            nm = 'crest_m' if not a else 'crest_l' if s > 0 else 'crest_r'; g = a*D; k = i/3; at = np.array([s*.070*np.sin(g*1.25), .772+.028*np.cos(g*1.4), .075-.070*k]); d = unit(np.array([s*np.sin(g), np.cos(g), -.16-.55*k])); chilli(b, nm, at, at+d*L, r, (s*np.cos(g)*-.10, np.sin(g)*.14, .10), n=8, more=2)
    peppers(b, 'crest_m', 'crest_l', 'crest_r')
    for s in (1, -1):                                                      # wings: green, orange, red pods
        nm = lambda k: k+('_l' if s > 0 else '_r'); S = np.array([.126, .545, -.004])
        def lay(i, n, out, y0, a0, a1, g0, g1):                             # laid round the flank like a cloak: the first one looks forward, the last one back
            a, g = (a0+(a1-a0)*i/(n-1))*D, (g0+(g1-g0)*i/(n-1))*D; o = np.array([np.sin(g), 0, np.cos(g)]); R = .112+out; return np.array([R*o[0], .545+y0-.012*i, .006+R*o[2]*.85]), unit(np.array([np.cos(g)*np.sin(a), -np.cos(a), -np.sin(g)*np.sin(a)])+o*.13), o
        def feather(name, i, n, L, w, skin, out, y0, a0, a1, g0, g1, **k): r, d, o = lay(i, n, out, y0, a0, a1, g0, g1); blade(b, nm(name), r*[s, 1, 1], (r+d*L)*[s, 1, 1], (o+[0, .1, 0])*[s, 1, 1], w, skin, **k)
        for i in range(4):
            r, d, o = lay(i, 4, .008, -.075, 14, 44, 70, 104); chilli(b, nm('long'), r*[s, 1, 1], (r+d*(.310-.020*(3-i)))*[s, 1, 1], .0235, tuple(o*[s*.05, 0, .05]+[0, -.02, 0]), cap=False, n=7, more=2, fat=(.5, .95, 1, .75, .10))
        for i in range(4): feather('mid', i, 4, .200, .042, 'orange', .024, -.040, 14, 48, 54, 108, curl=.06, nu=3, nv=5, thick=.017, fine=i % 2 == 1)
        for i in range(4): feather('top', i, 4, .122, .044, 'leaf', .034, .014, 10, 60, 46, 118, curl=.10, nu=3, nv=5, thick=.017, fine=i % 2 == 1)
        b.ball((.100*s, .548, .002), (.032, .040, .062), 'green', .03)
    peppers(b, 'long_l', 'long_r'); veins(b, ['mid_l', 'mid_r'], '#FFD27A', '#D8401F', 4); veins(b, ['top_l', 'top_r'], '#CFE39A', None, 4)
    P, _, T = path(CORD, 1, 8); b.tube('string', CORD, [.017, .015, .014, .013, .012, .011], 'straw', 7, 4)   # the tail: a string of dried chillies
    for i in range(7):
        j = int(3+i*(len(P)-8)/6.3); p = P[j]; d = unit(P[min(j+1, len(P)-1)]-P[j-1]); L = .150-.011*i; nrm = np.cross([1, 0, 0], d)
        for s in (1, -1): o = unit(np.array([s*.80, 0, 0])+d*.75-nrm*.10*(-1 if i % 2 else 1)); chilli(b, 'string', p+[s*.010, 0, 0], p+o*L, .0265-.0016*i, tuple(d*.16), 'dry', cap=True, n=7, more=1, fine=i % 2 == 1)
    e = P[-1]; b.lathe('string', [(0, -.018), (.020, -.012), (.022, .006), (.012, .018), (0, .018)], 'straw', e, unit(P[-1]-P[-2]), n=9, more=1)
    for x in (-.035, 0, .035): blade(b, 'string', e, e+[x*1.3, -.022, -.105+abs(x)*.4], (0, 1, 0), .017, 'straw', nu=2, nv=3, thick=.014, fine=True)
    b.patch(lambda p, n, q: smooth(q[:, 1], .5, 1)*(p[:, 1] < .3), '#5A1018', on='string', much=.25)
    b.limb([(.052, .325, -.030), (.068, .268, -.018), (.077, .214, -.022)], [.070, .050, .026], 'red', .03, both=True); b.limb([(.078, .215, -.022), (.080, .115, -.030), (.082, .028, -.010)], [.018, .0145, .0155], 'foot', .008, both=True); claw(b, (.082, .022, -.010), .0145, .115)
    for s in (1, -1):
        for i in range(6): w = i/6*2*np.pi; o = np.array([np.sin(w), 0, np.cos(w)]); c = np.array([s*.0785, .208, -.022]); blade(b, 'cuff_l' if s > 0 else 'cuff_r', c+o*.016+[0, .012, 0], c+o*.046+[0, -.036, 0], o+[0, .6, 0], .019, 'green', nu=2, nv=3, thick=.014, curl=-.2, fine=True)
raw('tjili_a', young, flesh=13000); raw('tjili_b', grown); P_ = lambda f, *w: part('tjili_'+f, *w); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); hang('tjili_b', 'string', ('tail1', .335), ('tail2', .235), ('tail3', .145), ('tail4', .06))
_weights = kit.weights
def weights(sh, B, *a, **k):
    """The middle chilli of the crest goes with both ears, half and half: so it comes up with the others."""
    J, w, W = _weights(sh, B, *a, **k)
    if not sh.name.startswith('tjili'): return J, w, W
    by = {b[0]: i for i, b in enumerate(B)}; m = part(sh.name, 'crest_m', 'crest_m_cap')(sh.P, None) > 0; X = np.zeros((m.sum(), len(B))); X[:, by['ear_l']] = X[:, by['ear_r']] = .5; W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
kit.weights = weights
_levels = kit.levels
def levels(sh, targets):
    """Where the eye goes first (the face, the crest) more triangles stay: its bends count for more."""
    N, k = sh.N, 1+1.4*smooth(sh.P[:, 1], .58, .68)
    sh.N = N*k[:, None]
    try: return _levels(sh, targets)
    finally: sh.N = N
kit.levels = levels
crest = lambda f: {'ear_l': P_(f, 'crest_l', 'crest_l_cap'), 'ear_r': P_(f, 'crest_r', 'crest_r_cap'), 'head': P_(f, 'beak'), 'jaw': P_(f, 'low')}
make('tjili',
  a=dict(tall=.55, mid=-.02, near=6800, shine=lambda p, c: .85*P_('a', 'pepper', 'crest_l', 'crest_r', 'crest_m', 'tail')(p, c)+.5*P_('a', 'beak', 'low')(p, c)+.2*P_('a', 'collar', 'wing_l', 'wing_r')(p, c), stiff={**crest('a'), 'chest': P_('a', 'pepper', 'collar'), 'tail1': P_('a', 'tail', 'tail_cap'), 'wl1': P_('a', 'wing_l'), 'wr1': P_('a', 'wing_r')}, fat={'head': 1.4}, **K, bones='''
    hips  -      0 .30 .0
    chest hips   0 .42 .0
    neck  chest  0 .63 .0
    head  neck   0 .69 .010    > 0 .76 .16
    jaw   head   0 .690 .175   > 0 .678 .245
    ear_l head   .078 .915 .008 > .20 1.02 -.175
    tail1 hips   0 .265 -.190  > 0 .17 -.42
    wl1 chest .235 .560 .015   > .30 .33 -.05
    hl1 hips  .085 .205 -.005
    hl2 hl1   .092 .115 -.006
    hl3 hl2   .094 .030 .0     > .102 .012 .12'''),
  b=dict(tall=1.36, mid=-.03, near=6900, quality=76, shine=lambda p, c: .8*P_('b', 'long_l', 'long_r', 'crest_l', 'crest_r', 'crest_m')(p, c)+.5*P_('b', 'beak', 'low')(p, c)+.35*P_('b', 'string')(p, c), stiff={**crest('b'), 'wl1': P_('b', 'top_l', 'mid_l'), 'wr1': P_('b', 'top_r', 'mid_r'), 'wl2': P_('b', 'long_l'), 'wr2': P_('b', 'long_r'), 'hl2': P_('b', 'cuff_l'), 'hr2': P_('b', 'cuff_r')}, fat={'head': 1.2}, **K, bones='''
    hips  -      0 .355 -.055
    chest hips   0 .46 -.005
    neck  chest  0 .580 .025
    head  neck   0 .665 .048   > 0 .72 .15
    jaw   head   0 .680 .130   > 0 .669 .19
    ear_l head   .048 .775 .045 > .155 .93 -.02
    tail1 hips   0 .340 -.125
    tail2 tail1  0 .285 -.240
    tail3 tail2  0 .185 -.300
    tail4 tail3  0 .100 -.345  > 0 .035 -.46
    wl1 chest .106 .555 .000   > .13 .42 -.10
    wl2 wl1   .118 .472 -.03   > .12 .27 -.24
    hl1 hips  .056 .325 -.030
    hl2 hl1   .076 .210 -.012
    hl3 hl2   .082 .030 -.010  > .090 .010 .10'''))
