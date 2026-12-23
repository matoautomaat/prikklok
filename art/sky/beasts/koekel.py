"""ECHO ISLES - Koekel, a beaver whose tail is a wooden moon-cake press, and Koekebaas: long and low, a plank with three moulds for a tail
and his own stack of moon cakes on his back. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import make, noise, np, part, raw, smooth, turned, unit
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """Where two triangles fall onto each other when there are fewer, both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def frame(n, u=(1, 0, 0)):
    n = unit(np.array(n, float)); u = np.array(u, float); u = unit(u-n*(u @ n)); return u, np.cross(n, u), n
def dome(b, name, at, u, v, n, h, skin, k=9, fine=False):
    """A soft raised bump on a flat place: u, v = its half axes, n = away from the place, h high."""
    at, u, v, n = (np.array(x, float) for x in (at, u, v, n)); V, Q = [], []
    for r, y in ((1.06, -.25), (.86, .62)):
        for i in range(k): w = i/k*TAU; V.append(at+(u*np.cos(w)+v*np.sin(w))*r+n*h*y); Q.append((i/k, y))
    V.append(at+n*h); Q.append((0, 1)); F = [f for i in range(k) for j in [(i+1) % k] for f in ([i, j, k+i], [j, k+j, k+i], [k+i, k+j, 2*k])]; F = np.array(F); F = F if np.cross(V[F[0][1]]-V[F[0][0]], V[F[0][2]]-V[F[0][0]]) @ (V[0]-at) > 0 else F[:, ::-1]
    b.piece(name, V, F, Q, skin, fine=fine, turn=False)
def flower(b, name, at, u, v, n, r, h, skin, many=6, heart=None, fine=False, turn=0):
    at, u, v = (np.array(x, float) for x in (at, u, v))
    for i in range(many): w = (i+turn)/many*TAU; o = u*np.cos(w)+v*np.sin(w); t = v*np.cos(w)-u*np.sin(w); dome(b, name, at+o*r*.62, o*r*.36, t*r*min(.30, 1.75/many), n, h, skin, fine=fine)
    dome(b, name, at, u*r*.20, v*r*.20, n, h*1.25, heart or skin, 8, fine)
def box(b, name, at, half, skin, turn=(0, 0, 0), bev=.006, taper=0, fine=False):
    M = turned(turn); h = np.array(half, float); V = []
    for y, i in ((-1, 1), (-1, 0), (1, 0), (1, 1)):
        for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for c in ((0, 1), (1, 0)) if x*z > 0 else ((1, 0), (0, 1)): k = 1-taper*(y*.5+.5); V.append((x*(h[0]-bev*(i+c[0]))*k, y*(h[1]-bev*(1-i)), z*(h[2]-bev*(i+c[1]))))
    F = [f for j in range(3) for i in range(8) for a, c in [(j*8+i, j*8+(i+1) % 8)] for f in ([a, a+8, c], [c, a+8, c+8])]+[[0, i, i+1] for i in range(1, 7)]+[[24, 24+i+1, 24+i] for i in range(1, 7)]
    V = np.array(V); F = np.array(F); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); f = (V[F].mean(1)*C).sum(1) < 0; F[f] = F[f][:, ::-1]; b.piece(name, np.array(at)+V @ M.T, F, V[:, :2]/h[:2]*.5+.5, skin, fine=fine, turn=False)
def block(b, at, half, r, skin, melt=.03, turn=(0, 0, 0), cut=False):
    """A soft box in the flesh."""
    at, h = np.array(at, float), np.array(half, float); M = turned(turn); big = np.abs(M) @ h
    def f(p): q = np.abs((p-at) @ M)-(h-r); return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r, np.zeros(len(p))
    b.mass(f, at-big, at+big, skin, melt, cut, False)
def colours(b, fur, deep, light, belly):
    b.skin('fur', fur, deep=deep, light=light, brush=.13, grain=24, shade=.72, edge=.6); b.skin('belly', belly, deep=deep, light='#C3C8EA', brush=.10, shade=.6); b.skin('muzzle', '#EBDCC0', deep='#B48E7C', light='#FFF8E4', brush=.05, shade=.5); b.skin('dark', '#2E2644', deep='#17122A', light='#8A7FA8', brush=.04, edge=.9)
    b.skin('paw', '#474A7C', deep='#25244C', light='#8A90C4', brush=.08, shade=.6); b.skin('inner', '#D99A7E', deep='#8E5560', light='#F6C9A8', brush=.05); b.skin('tooth', '#FFF6DF', deep='#D9B98E', light='#FFFFFF', brush=.02, shade=.4)
    b.skin('wood', '#C78A4C', deep='#74451F', light='#F2C88A', brush=.13, grain=16, shade=.7, edge=.8); b.skin('hollow', '#A8683A', deep='#6B3C22', light='#D9A060', brush=.10, shade=.6); b.skin('print', '#EFC078', deep='#B0713A', light='#FFE9B8', brush=.05, shade=.6, edge=.9)
    b.skin('cake', '#D8953C', deep='#8E4C1E', light='#FFD184', brush=.10, grain=20, shade=.6, edge=.9); b.skin('fill', '#4A2A2E', deep='#2A151C', light='#7E4C48', brush=.14, grain=40); b.skin('yolk', '#F58A2A', deep='#C2521A', light='#FFC860', brush=.04, edge=.8)
def rings(c, u, v, step, w):
    """The year rings of the wood round a place."""
    c, u, v = (np.array(x, float) for x in (c, u, v))
    def f(p, n, q): d = p-c; r = np.hypot(d @ u, d @ v)+.016*(noise(p, 11)-.5); a = r/step % 1; return 1-smooth(np.minimum(a, 1-a)*step, w*.4, w*1.3)
    return f
def fur_marks(b, top, n=44, seed=3):
    """Short strokes in the fur of the back and the head, darker and lighter."""
    b.spots('fur', n, .010, '#7C83B8', seed, lambda p, m: (p[:, 1] > top)*(m[:, 1] > -.1), much=.35)
# ---------------------------------------------------------------- young
def young(b):
    colours(b, '#5C6296', '#33336A', '#A3A9DC', '#8289BC')
    b.ball((0, .290, -.155), (.205, .195, .215), 'fur', .05); b.ball((0, .300, .040), (.172, .165, .170), 'fur', .08); b.ball((0, .205, -.045), (.150, .110, .205), 'belly', .06)
    b.ball((0, .540, .165), (.205, .185, .190), 'fur', .06); b.ball((.112, .468, .232), (.108, .092, .105), 'fur', .04, both=True); b.ball((.128, .440, .262), (.075, .060, .072), 'belly', .035, both=True)
    b.ball((.046, .468, .345), (.076, .060, .066), 'muzzle', .025, both=True); b.ball((0, .508, .340), (.066, .050, .070), 'muzzle', .03); b.ball((0, .408, .312), (.074, .042, .060), 'muzzle', .025)
    b.ball((0, .548, .398), (.052, .034, .032), 'dark', .010)
    b.eye((.107, .572, .280), .073, (.44, .05, .90), iris='#D08A34', ring='#5A3016', pupil='#22142A', size=.92, dot=.64, lash='#2C2448', open=(50, 49)); b.limb([(.050, .655, .315), (.108, .668, .300), (.170, .622, .235)], [.011, .021, .011], 'fur', .02, both=True)
    b.ball((.150, .700, .110), (.062, .062, .034), 'fur', .018, (0, 20, -18), both=True); b.ball((.156, .702, .136), (.040, .041, .018), 'inner', .006, (0, 20, -18), both=True)
    for x, y, z, r in ((0, .725, .16, .030), (.026, .722, .125, .024), (-.028, .718, .135, .022)): b.limb([(x, y-.03, z), (x*1.3, y+.018, z-.012), (x*2.0, y+.048, z-.045)], [r, r*.8, .006], 'fur', .02)     # a tuft that never lies down
    for s, x in ((1, .017), (-1, -.017)): box(b, 'teeth', (x, .392, .372), (.0155, .036, .012), 'tooth', (-6, 0, 0), .005, .06)
    b.line([(-.108, .470, .39), (-.075, .432, .40), (-.030, .428, .41), (0, .450, .41), (.030, .428, .41), (.075, .432, .40), (.108, .470, .39)], .0085, '#6B4258'); b.line([(0, .520, .42), (0, .452, .42)], .0065, '#6B4258', fade=False)
    b.spots('muzzle', 12, .0052, '#A97C78', 4, lambda p, n: (p[:, 2] > .37) & (np.abs(p[:, 0]) > .045) & (p[:, 1] > .45), much=.7)
    b.limb([(.110, .27, .085), (.118, .15, .090), (.120, .06, .105)], [.080, .066, .054], 'fur', .035, both=True); b.ball((.122, .044, .132), (.060, .044, .070), 'paw', .02, both=True); b.toes((.122, .036, .150), (.126, .022, .218), .020, 'paw', 4, 26)
    b.ball((.142, .215, -.190), (.100, .135, .130), 'fur', .04, both=True); b.ball((.156, .040, -.130), (.072, .040, .105), 'paw', .02, both=True); b.toes((.156, .032, -.090), (.166, .020, .008), .022, 'paw', 4, 30, flat=.7)
    # the press: a round paddle that he holds straight up, the mould looks backwards, where he slaps it down
    up = np.array([0, .10, -1.]); U, W, N = frame(up); c = np.array([0, .735, -.405]); b.limb([(0, .33, -.30), (0, .355, -.375), (0, .43, -.415)], [.090, .062, .046], 'fur', .05)
    b.lathe('press', [(0, 0), (.034, 0), (.040, .015), (.038, .14), (.034, .17)], 'wood', (0, .415, -.417), (0, 1, .06), n=14, more=2); b.lathe('ring', [(.034, -.016), (.050, -.012), (.054, 0), (.050, .012), (.034, .016)], 'hollow', (0, .468, -.414), (0, 1, .06), n=14, more=1)
    P = np.array([(0, -.030), (.200, -.030), (.226, -.022), (.236, 0), (.226, .024), (.206, .032), (.172, .032), (.158, .012), (.150, -.004), (0, -.004)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t0 = s[6]/s[-1]
    b.lathe('press', P, 'wood', c, up, n=48, more=2, soft=False, wave=lambda w, t: 1+(.055*np.cos(w*TAU*8) if t0-1e-6 <= t < .999 else 0)*min(1, (1-t)*3.2))
    flower(b, 'print', c-N*.004, U, W, N, .125, .024, 'print', 6, turn=.25)
    r = lambda p: np.hypot((p-c) @ U, (p-c) @ W); front = lambda p: smooth(-(p-c) @ N, .012, .026)
    b.patch(rings(c+U*.05-W*.03, U, W, .040, .0055), '#8E5A2E', on='press', much=.75); b.patch(lambda p, n, q: (1-smooth(r(p), .150, .166))*(1-front(p))*((p-c) @ N < .022)*(p[:, 1] > .55), '#9A5C33', on='press', much=.85)
    a = lambda p: np.arctan2((p-c) @ W, (p-c) @ U); b.patch(lambda p, n, q: front(p)*(1-smooth(np.abs(r(p)-.150*(1+.055*np.cos(a(p)*8))), .006, .011)), '#7A4522', on='press', much=.9); b.patch(lambda p, n, q: front(p)*(1-smooth(r(p)-.105*(.62+.38*np.abs(np.cos((a(p)-.4)*3))), -.004, .004)), '#EFC078', on='press', much=.85)
    b.patch(lambda p, n, q: smooth(noise(p, 26), .60, .74)*.7*smooth(p[:, 1], .6, .7), '#FFF3DC', on=['press', 'print'], much=.35)            # flour that stayed behind
    # a golden print of his own between the shoulders, flour on his hands
    def seal(p): x, z = p[:, 0], p[:, 2]+.085; w = np.arctan2(z, x); return np.hypot(x, z)/(1+.075*np.cos(w*8)), w
    back = lambda p, n: (n[:, 1] > .25)*(p[:, 1] > .36)*(p[:, 2] < .12)
    b.patch(lambda p, n, q: back(p, n)*(1-smooth(seal(p)[0], .098, .107)), '#E0A04A', on='flesh', much=.95); b.patch(lambda p, n, q: back(p, n)*(1-smooth(np.abs(seal(p)[0]-.082), .004, .009)), '#A8622C', on='flesh', much=.8); b.patch(lambda p, n, q: back(p, n)*(1-smooth(seal(p)[0]-.060*(.45+.55*np.abs(np.cos(seal(p)[1]*3))), -.004, .004)), '#FFD98C', on='flesh', much=.95)
    b.patch(lambda p, n, q: (1-smooth(p[:, 1], .03, .085))*(p[:, 2] > .08)*(.45+.55*smooth(noise(p, 30), .35, .6)), '#F3EAD8', on='flesh', much=.75)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.150, .487, .290])/[.050, .034, .05], axis=1), .3, 1.15), '#C78AAE', on='flesh', much=.45); fur_marks(b, .30)
# ---------------------------------------------------------------- grown
def cake(b, name, at, r, h, turn=0, bumps=12, cut=0, tip=(0, 0)):
    """A moon cake with a scalloped edge and a raised rim; cut = how many bumps are eaten: there you see the filling."""
    at = np.array(at, float); n = np.array([tip[0], 1, tip[1]]); u, v, n = frame(n); K = 3; m = (bumps-cut)*K; V, Q, F = [], [], []; way = [(.94, 0), (1, .14), (1, .84), (.94, 1), (.80, 1), (.75, .86), (0, .86)]
    for i in range(m+1):
        w = turn+i/(bumps*K)*TAU; k = 1+.050*np.cos(i/K*TAU+np.pi); o = u*np.cos(w)+v*np.sin(w)
        for j, (x, y) in enumerate(way): V.append(at+o*r*x*(k if j < 5 else 1)+n*h*y); Q.append((i/(bumps*K), y if j < 4 else 1+(1-x)))
    L = len(way)
    for i in range(m):
        for j in range(L-1): a = i*L+j; F += [[a, a+1, a+L], [a+L, a+1, a+L+1]]
    V, F = np.array(V), np.array(F); C = np.linalg.norm(np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]), axis=1); F = F[C > 1e-10]; c = np.cross(V[F[0][1]]-V[F[0][0]], V[F[0][2]]-V[F[0][0]]); F = F if c @ (V[F[0][0]]-at) > 0 else F[:, ::-1]; b.piece(name, V, F, Q, 'cake', turn=False)
    if cut:
        for i, s in ((0, 1), (m, -1)):
            W = np.r_[V[i*L:i*L+L], [at]]; o = unit(W[1]-at); q = np.c_[(W-at) @ o/r, (W-at) @ n/h]; T = np.array([[7, j, j+1] for j in range(6)]); side = np.cross(n, o)*-s; c = np.cross(W[T[0][1]]-W[7], W[T[0][2]]-W[7]); b.piece(name+'_in', W, T if c @ side > 0 else T[:, ::-1], q, 'fill', turn=False)
    return u, v, n
TAIL = np.array([0, .425, -.560]), unit(np.array([0, -.30, -1.])), .600                                                  # where the plank begins, where it goes, how long
def grown(b):
    colours(b, '#474C82', '#26285A', '#8C93CC', '#6E75AA')
    b.ball((0, .345, -.300), (.232, .222, .245), 'fur', .05); b.ball((0, .350, -.070), (.222, .208, .270), 'fur', .08); b.ball((0, .355, .140), (.222, .212, .190), 'fur', .08); b.ball((0, .235, -.08), (.170, .110, .330), 'belly', .07)
    b.limb([(0, .40, .20), (0, .400, .34)], [.175, .160], 'fur', .07); b.ball((0, .390, .400), (.190, .150, .185), 'fur', .05); block(b, (0, .478, .400), (.142, .050, .120), .048, 'fur', .05)
    b.ball((.118, .300, .440), (.112, .108, .120), 'fur', .045, both=True); b.ball((.134, .262, .468), (.080, .076, .086), 'belly', .04, both=True)
    b.ball((.054, .322, .572), (.088, .066, .070), 'muzzle', .025, both=True); b.ball((0, .366, .555), (.074, .052, .078), 'muzzle', .03); b.ball((0, .252, .528), (.084, .044, .064), 'muzzle', .025); b.ball((0, .404, .624), (.062, .037, .036), 'dark', .010)
    b.eye((.106, .446, .508), .062, (.44, .06, .90), iris='#C98330', ring='#54290F', pupil='#1E1228', size=.94, dot=.64, lash='#241E40', open=(50, 45)); b.limb([(.044, .518, .535), (.108, .524, .520), (.172, .474, .448)], [.013, .023, .012], 'fur', .018, both=True)
    b.ball((.152, .545, .345), (.050, .050, .030), 'fur', .016, (0, 20, -28), both=True); b.ball((.157, .546, .367), (.031, .032, .015), 'inner', .006, (0, 20, -28), both=True)
    for s in (1, -1): box(b, 'teeth', (s*.0200, .236, .598), (.0185, .044, .014), 'tooth', (-6, 0, 0), .006, .06)
    b.line([(-.128, .325, .60), (-.090, .280, .62), (-.036, .276, .64), (0, .300, .64), (.036, .276, .64), (.090, .280, .62), (.128, .325, .60)], .0095, '#573650'); b.line([(0, .372, .65), (0, .302, .65)], .0070, '#573650', fade=False); b.spots('muzzle', 14, .0058, '#9A6E70', 4, lambda p, n: (p[:, 2] > .59) & (np.abs(p[:, 0]) > .050) & (p[:, 1] > .30), much=.7)
    for s in (1, -1):
        for i, (dy, l) in enumerate(((.012, .062), (-.012, .070), (-.036, .058))): b.limb([(s*.196, .300+dy, .440), (s*.225, .288+dy*1.6, .425), (s*(.232+l*.35), .268+dy*2.4, .400)], [.028, .018, .005], 'fur', .02)              # whiskers of fur on his cheeks
    b.limb([(.150, .30, .140), (.164, .17, .145), (.166, .07, .155)], [.112, .092, .078], 'fur', .05, both=True); b.ball((.168, .052, .190), (.082, .052, .090), 'paw', .025, both=True); b.toes((.168, .042, .215), (.174, .026, .300), .026, 'paw', 4, 28)
    b.ball((.170, .250, -.330), (.120, .165, .155), 'fur', .05, both=True); b.limb([(.178, .16, -.36), (.182, .07, -.35)], [.090, .076], 'fur', .04, both=True); b.ball((.186, .040, -.280), (.084, .038, .110), 'paw', .02, both=True); b.toes((.186, .030, -.235), (.200, .018, -.105), .024, 'paw', 5, 34, flat=.65)
    for s in (1, -1): b.ball((s*.194, .020, -.175), (.082, .016, .070), 'paw', .012)                                         # the skin between his toes
    b.limb([(.19*np.sin(w), .548-.022*np.cos(w*2)-.010*np.cos(w), -.075+.19*np.cos(w)) for w in np.linspace(0, TAU, 17)], [.034+.006*np.sin(i*2.4) for i in range(17)], 'fur', .03, n=2)             # a collar of fur round the cakes
    # the plank: three moulds in a row, sunk in the oak, on the side you see from behind and from above
    P0, D, L = TAIL; U, W, N = np.array([1., 0, 0]), D, np.cross(np.array([1., 0, 0]), D); N = N if N[1] > 0 else -N; tilt = -np.degrees(np.arctan2(D[1], -D[2])); mid = P0+D*L*.5
    b.limb([(0, .37, -.44), (0, .415, -.53), P0+D*.05], [.120, .078, .060], 'fur', .06)
    def plank(p): d = p-P0; x, z, y = np.abs(d @ U), d @ D, d @ N; wide = .108+.040*smooth(z, .0, .16); e = np.maximum(np.hypot(np.maximum(x-(wide-.10), 0), np.maximum(np.abs(z-L*.5-.01)-(L*.5-.10), 0))-.10, 0*x-9); f = np.abs(y)-.034; q = np.c_[np.maximum(e+.012, 0), np.maximum(f+.012, 0)]; return np.hypot(q[:, 0], q[:, 1])+np.minimum(np.maximum(e, f)+.012, 0)-.012, np.zeros(len(p))
    ends = np.array([P0-D*.05, P0+D*(L+.06)]); b.mass(plank, ends.min(0)-[.17, .06, .05], ends.max(0)+[.17, .06, .05], 'wood', .010, False, False)
    holes = [P0+D*z+N*.034 for z in (.150, .318, .486)]; R = (.074, .080, .080); hollow_at = lambda p, i: np.hypot((p-holes[i]) @ U, (p-holes[i]) @ D)/(1+.05*np.cos(np.arctan2((p-holes[i]) @ D, (p-holes[i]) @ U)*8))
    for i in range(3):
        def f(p, i=i): e = hollow_at(p, i)-R[i]; y = np.abs((p-holes[i]) @ N)-.024; return np.maximum(e, y)*.9, np.zeros(len(p))
        b.mass(f, holes[i]-.11, holes[i]+.11, 'hollow', .008, True, False)
    fl = [h-N*.024 for h in holes]; flower(b, 'print', fl[0], U, D, N, .064, .017, 'print', 6)
    a = np.linspace(-2.2, 2.2, 7); b.tube('print', [fl[1]+U*(.046*np.sin(x))+D*(-.046*np.cos(x)+.010) for x in a], [.004, .015, .021, .024, .021, .015, .004], 'print', 7, 1, flat=.65); dome(b, 'print', fl[1]+D*.022, U*.013, D*.013, N, .014, 'print', 8)
    for k, z in enumerate((-.036, .002, .040)): b.tube('print', [fl[2]+U*x+D*(z+.014*np.sin(x*62+k*1.2)) for x in np.linspace(-.056+.012*abs(k-1), .056-.012*abs(k-1), 9)], [.004]+[.0105]*7+[.004], 'print', 6, 1)
    on = lambda p: ((p-P0) @ D > .004)*(np.abs((p-P0) @ N) < .06)*(p[:, 2] < -.55)
    b.patch(lambda p, n, q: on(p)*(lambda s: 1-smooth(np.minimum(s, 1-s), .05, .17))(((p @ U)*(1+.35*np.sin(((p-P0) @ D)*7))+.055*(noise(p*[1, 1, .18], 16)-.5))/.034 % 1), '#7A4A24', on='flesh', much=.60)
    for i in range(3): b.patch(lambda p, n, q, i=i: on(p)*(1-smooth(hollow_at(p, i), R[i]-.004, R[i]+.004))*((p-holes[i]) @ N > -.05), '#8E5228', on='flesh', much=.85); b.patch(lambda p, n, q, i=i: on(p)*(1-smooth(np.abs(hollow_at(p, i)-R[i]-.009), .004, .009))*(n @ N > .6), '#E3B06A', on='flesh', much=.8)
    b.patch(lambda p, n, q: on(p)*(n @ N < -.5)*(1-smooth(np.abs(((p-P0) @ D/.12) % 1-.5), .03, .07)), '#7A4A24', on='flesh', much=.5)
    B = np.array([0, .548, -.075]); up = np.array([0, 1, 0]); cake(b, 'cake0', B, .196, .098, .1, tip=(.02, -.02)); cake(b, 'cake1', B+[.012, .100, .006], .170, .094, .5, tip=(-.03, .02)); at = B+[-.008, .195, -.004]; u, v, n = cake(b, 'cake2', at, .145, .088, -2.62, cut=2, tip=(.03, -.03))
    b.lathe('yolk', [(0, -.040), (.028, -.028), (.040, 0), (.028, .028), (0, .040)], 'yolk', at+n*.046+unit(u*np.cos(-2.88)+v*np.sin(-2.88))*.030, (0, 1, 0), n=12, more=2)
    flower(b, 'top', at+n*.074, u, v, n, .098, .012, 'print', 6, fine=False, turn=.5)
    b.patch(lambda p, n, q: smooth(q[:, 1], .9, 1)*(1-smooth(q[:, 1], 1.10, 1.24)), '#F0C270', on=['cake0', 'cake1', 'cake2'], much=.75); b.patch(lambda p, n, q: (1-smooth(q[:, 1], .0, .22)), '#A65E24', on=['cake0', 'cake1', 'cake2'], much=.6); b.patch(lambda p, n, q: smooth(noise(p, 13), .55, .72)*(q[:, 1] < 1), '#B8702A', on=['cake0', 'cake1', 'cake2'], much=.4)
    b.patch(lambda p, n, q: np.maximum(smooth(q[:, 0], .84, .90), np.maximum(1-smooth(q[:, 1], .06, .12), smooth(q[:, 1], .74, .80))), '#E3A650', on='cake2_in', much=1)
    b.patch(lambda p, n, q: smooth(np.linalg.norm((p-[0, .35, -.07])/[.20, .30, .62], axis=1), 0, 1)*smooth(n[:, 1], .55, .95)*(p[:, 2] > -.5)*(p[:, 2] < .30), '#33366E', on='flesh', much=.35)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.176, .335, .500])/[.050, .036, .055], axis=1), .3, 1.15), '#B47AA4', on='flesh', much=.38); b.spots('fur', 60, .011, '#666DA8', 3, lambda p, m: (p[:, 1] > .30)*(m[:, 1] > -.2)*(p[:, 2] > -.5), much=.4)
if __name__ == '__main__':
    raw('koekel_a', young); raw('koekel_b', grown, flesh=14000); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w: part('koekel_'+f, *w); P0, D, L = TAIL
    make('koekel', a=dict(tall=.60, mid=-.03, near=6000, shine=S('a', 'print', k=.35), stiff={'tail2': S('a', 'press', 'print', 'ring'), 'head': S('a', 'teeth')}, **K, bones="""
        hips  -      0 .30 -.19
        spine hips   0 .31 -.07
        chest spine  0 .32 .06
        neck  chest  0 .40 .10
        head  neck   0 .47 .14     > 0 .50 .38
        ear_l head   .140 .665 .11 > .165 .755 .11
        tail1 hips   0 .345 -.33
        tail2 tail1  0 .420 -.415  > 0 .95 -.385
        fl1 chest .110 .27 .085
        fl2 fl1   .118 .15 .088
        fl3 fl2   .121 .055 .110   > .125 .025 .20
        hl1 hips  .140 .25 -.200
        hl2 hl1   .154 .14 -.215
        hl3 hl2   .156 .050 -.170  > .165 .025 -.01"""),
      b=dict(tall=1.02, mid=-.09, near=6900, far=1200, shine=lambda p, c: .45*S('b', 'cake0', 'cake1', 'cake2', 'top')(p, c)+.7*S('b', 'yolk')(p, c), stiff={'tail2': lambda p, c: ((p-P0) @ D > .03)*(p[:, 2] < -.57)*1., 'head': S('b', 'teeth'), 'x_c0': S('b', 'cake0'), 'x_c1': S('b', 'cake1'), 'x_c2': S('b', 'cake2', 'cake2_in', 'yolk', 'top')}, **K, bones="""
        hips  -      0 .35 -.33
        spine hips   0 .36 -.10
        chest spine  0 .36 .12
        neck  chest  0 .39 .24
        head  neck   0 .39 .34     > 0 .36 .62
        ear_l head   .140 .520 .345 > .165 .590 .345
        x_c0 spine   0 .555 -.075  > 0 .64 -.075
        x_c1 x_c0    .01 .650 -.069 > .01 .74 -.069
        x_c2 x_c1    0 .745 -.079  > 0 .83 -.079
        tail1 hips   0 .390 -.47
        tail2 tail1  0 .415 -.585  > 0 .245 -1.15
        fl1 chest .150 .29 .140
        fl2 fl1   .164 .17 .145
        fl3 fl2   .167 .065 .165   > .173 .03 .28
        hl1 hips  .170 .28 -.340
        hl2 hl1   .180 .17 -.365
        hl3 hl2   .183 .055 -.330  > .197 .025 -.13"""))
