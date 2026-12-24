"""ECHO ISLES - Capibak, the capybara who is as square and as calm as a brick, and Capibarricade, a piece of old garden wall that walks:
teeth along both sides, a path between them, moss, a pot with a plant and a worn place to sit. Made here from nothing (_raw.py)."""
from _raw import make, np, part, path, raw, smooth, turned, unit, noise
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
def block(b, at, half, r, skin, melt=.03, turn=(0, 0, 0), both=False, cut=False, taper=0):
    """A soft box: half sizes, r = how round the corners; taper > 0: narrower towards the top."""
    at, h = np.array(at, float), np.array(half, float); M = turned(turn); r = min(r, h.min()*.98); big = np.abs(M) @ (h*(1+abs(taper)))
    def f(p): q = (p-at) @ M; k = 1-taper*np.clip(q[:, 1]/h[1], -1, 1); q = np.abs(q/np.c_[k, np.ones(len(q)), k])-(h-r); return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r, np.zeros(len(p))
    b.mass(f, at-big, at+big, skin, melt, cut, both)
def look(b, at, r, dir, skin, lid=36, wide=52, both=True, **paint):
    """An eye that lies IN the head: a soft bump of flesh round it and a calm upper lid over it. lid, wide: how far it is open above and round, in degrees."""
    at, n = np.array(at, float), unit(np.array(dir, float)); up = np.cross(n, unit(np.cross([0, 1, 0], n))); B = 1.30; k = (B*B-1-.42**2)/.84; k += np.cos(np.radians(wide))-k; R = np.sqrt(1+.84*k+.42**2)
    b.ball(at-n*r*.42, r*R, skin, .018, both=both); t = np.tan(np.radians(lid)); L = np.sqrt(1+.30**2+(.30*t)**2); b.ball(at+up*r*.30-n*r*.30*t, r*L*1.004, skin, .010, both=both)
    # the rim is painted ON the ball, a little inside the flesh: a clean line however few triangles there are; under it lies a lower lid
    s = np.radians((wide-lid)/2); n2 = n*np.cos(s)-up*np.sin(s); o = {**dict(size=.95, dot=.68, lash='#5E3826', ring='#4A2418', pupil='#22120E', open=(wide-7, (wide+lid)/2-5)), **paint}
    side = unit(np.cross([0, 1, 0], n2)); u2 = np.cross(n2, side); rx, ry = (r*np.sin(np.radians(a+3.5)) for a in o['open'])
    def free(p): q = p-at; x, y, z = q @ side, q @ u2, q @ n2; return np.maximum((np.hypot(x/rx, y/ry)-1)*min(rx, ry), np.maximum(-z, z-r*2.2)), np.zeros(len(p))
    b.mass(free, at-r*2.4, at+r*2.4, skin, .004, True, both); b.eye(at, r, n2, **o)     # cheek or brow never lies over the rim
def lay(b, pts, n=9):
    """A drawn line laid ON the skin: points between, each pushed to the surface, so a mouth never breaks off."""
    q = path(np.array(pts, float), 1, 8)[0]
    for _ in range(40): d = b.field(q); g = np.c_[tuple((b.field(q+e)-b.field(q-e))/.004 for e in np.eye(3)*.002)]; q = q-g*(d/np.maximum((g*g).sum(1), .5))[:, None]*.6
    return q[np.abs(b.field(q)) < .004]


def brick(b, name, at, half, skin, turn=(0, 0, 0), r=.022, bev=.016, seed=0, m=2, hollow=0, fine=False, rough=.004, top=0, both=False, bottom=False):
    """A real brick with worn edges. hollow: a shallow dish in its top, that deep. top: how much smaller the top is."""
    if both: brick(b, name, np.array(at)*[-1, 1, 1], half, skin, np.array(turn)*[1, -1, -1], r, bev, seed+50, m, hollow, fine, rough, top)
    hx, hy, hz = half; M = turned(turn); rnd = np.random.default_rng(seed); V, F, Q = [], [], []
    rings = [(bev, -hy), (0, -hy+bev), (0, hy-bev), (bev, hy)]+([(bev+.030, hy), (bev+.044, hy-hollow*.75), (bev+.062, hy-hollow)] if hollow else [])
    way = [(np.cos(a), np.sin(a), sx, sz) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(a0+np.linspace(0, 90, m+1))]; n = len(way)
    for j, (i, y) in enumerate(rings):
        k = 1-top*(y/hy*.5+.5)
        for c, s, sx, sz in way: q = max(r-i*.5, .006); V.append((((hx-i-q)*sx+c*q)*k, y, ((hz-i-q)*sz+s*q)*k)); Q.append((len(V) % n/n, j/(len(rings)-1)))
    for j in range(len(rings)-1):
        for i in range(n): x, y = j*n+i, j*n+(i+1) % n; F += [[x, x+n, y], [y, x+n, y+n]]
    j = len(rings)-1; V.append((0, rings[j][1], 0)); Q.append((.5, 1)); F += [[len(V)-1, j*n+(i+1) % n, j*n+i] for i in range(n)]; V.append((0, -hy, 0)); Q.append((.5, 0)); under = np.array([[len(V)-1, i, (i+1) % n] for i in range(n)])
    V = np.array(V); V += (noise(V*1.0+rnd.random(3)*9+5, 14)[:, None]-.5)*unit(V)*rough*2; F = np.array(F); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    if (V[F].mean(1)*C)[:2*n].sum() < 0: F, under = F[:, ::-1], under[:, ::-1]
    V = np.array(at)+V @ M.T; b.piece(name, V, F, Q, skin, fine=fine, turn=False)
    if bottom: b.piece(name, V[[*range(n), -1]], np.where(under == len(V)-1, n, under), np.array(Q)[[*range(n), -1]], skin, uv=.6, fine=True, turn=False)
def face(b, name, at, out, half, skin, deep=.016, bev=.007, seed=0, rough=.0035, far=False):
    """One brick of a wall as you see it: its front and the edge round it. at = middle of the front, out = where it looks, half = (along, up)."""
    rnd = np.random.default_rng(seed); o = unit(np.array(out, float)); a = unit(np.cross([0, 1, 0], o)); u = np.cross(o, a); at = np.array(at, float); c = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]); j = rnd.normal(0, rough, (4, 2)); tip = rnd.normal(0, rough*.5, 4); h = np.array(half); V = []
    for i, (inset, d) in enumerate(((bev, 0), (0, -bev), (0, -deep))): V += [at+a*(c[k, 0]*(h[0]-inset)+j[k, 0])+u*(c[k, 1]*(h[1]-inset)+j[k, 1])+o*(d+(tip[k] if i < 2 else 0)) for k in range(4)]
    F = [[0, 1, 2], [0, 2, 3]]
    for i in (0, 4):
        for k in range(4): x, y = i+k, i+(k+1) % 4; F += [[x, x+4, y], [y, x+4, y+4]]
    V, F = np.array(V), np.array(F); F = F if np.cross(V[1]-V[0], V[2]-V[0]) @ o > 0 else F[:, ::-1]; b.piece(name, V, F, np.r_[c, c, c]*.5+.5, skin, fine=not far, turn=False)
def joints(u, v, long, high, w=.007, shift=.5, wob=None):
    """Where the pale lines of a wall are: 1 on a joint; u along, v up."""
    if wob is not None: u, v = u+.006*(noise(wob, 9)-.5), v+.008*(noise(wob+3, 7)-.5)
    row = np.floor(v/high); a = (u/long+shift*(row % 2)) % 1; return np.maximum(1-smooth(np.minimum(a, 1-a)*long, w*.55, w*1.25), 1-smooth(np.minimum(v/high % 1, 1-v/high % 1)*high, w*.55, w*1.25)), row*7.3+np.floor(u/long+shift*(row % 2))*3.1
tint = lambda k: (np.sin(k*12.9898+4.1)*43758.5453) % 1
def colours(b):
    b.skin('fur', '#A87448', deep='#62382C', light='#E2B27C', brush=.15, grain=24, shade=.62); b.skin('pale', '#E3BE8E', deep='#A9714C', light='#FFEFC8', brush=.07, shade=.55); b.skin('dark', '#5A3426', deep='#2C1818', light='#A06A4C', brush=.08)
    b.skin('brick', '#A64F35', deep='#5E2426', light='#D8805A', brush=.16, grain=18, edge=.7, shade=.65); b.skin('joint', '#EBDDC2', deep='#B08E74', light='#FFFBEA', brush=.06, shade=.6); b.skin('stone', '#8C9296', deep='#4C5060', light='#DCE4E4', brush=.08, edge=.7); b.skin('leaf', '#7FB24A', deep='#3B7440', light='#D6EE8C', brush=.08, shade=.5)
def sprout(b, name, at, h, size, n=2, seed=0, lean=0):
    x, y, z = at; b.tube(name, [(x, y, z), (x+lean*.4, y+h*.6, z), (x+lean, y+h, z)], [.007, .006, .005], 'leaf', 6, 2)
    for i in range(n):
        a = i/n*2*np.pi+seed; o = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([o[2], 0, -o[0]]); c = np.array([x+lean, y+h-.004, z])
        b.sheet(name, lambda u, v, o=o, t=t, c=c: c+o*size*v+np.array([0, 1, 0])*size*(.62*v-.55*v*v)+t*(u-.5)*2*size*.36*np.sin(np.pi*min(1, .1+.9*v)**.8)**.8-np.array([0, 1, 0])*(1-abs(u-.5)*2)*size*.10, 4, 5, .010, 'leaf')
def young(b):
    colours(b)
    block(b, (0, .365, -.135), (.215, .222, .315), .080, 'fur', .03, taper=.03); b.ball((0, .235, -.13), (.18, .115, .27), 'pale', .05); b.ball((0, .34, .10), (.17, .17, .14), 'fur', .06); b.ball((0, .265, .150), (.085, .105, .105), 'pale', .045)
    block(b, (0, .515, .235), (.158, .152, .195), .085, 'fur', .05); block(b, (0, .470, .398), (.132, .124, .124), .066, 'pale', .035); b.ball((.092, .405, .285), (.082, .070, .115), 'pale', .035, both=True)
    block(b, (0, .572, .462), (.074, .036, .060), .030, 'dark', .016)
    look(b, (.132, .612, .335), .060, (.66, .27, .71), 'fur', 37, 55, iris='#9C5A2A', high=-.06)
    b.ball((.122, .678, .150), (.050, .054, .030), 'fur', .015, (0, 25, -14), both=True); b.ball((.128, .679, .175), (.030, .033, .014), 'dark', .005, (0, 25, -14), both=True)
    for z, x in ((.085, .135), (-.365, .140)): b.limb([(x, .27, z), (x+.008, .15, z), (x+.008, .06, z+.01)], [.088, .076, .066], 'fur', .04, both=True); b.ball((x+.008, .040, z+.040), (.070, .042, .078), 'dark', .02, both=True); b.toes((x+.008, .036, z+.065), (x+.012, .024, z+.135), .021, 'dark', 3, 30)
    b.line([(.034, .592, .53), (.044, .572, .535)], .0100, '#1E0F0E', both=True, fade=False); b.line([(0, .535, .53), (0, .432, .53)], .0065, '#7A4630', fade=False); b.line(lay(b, [(-.112, .462, .49), (-.080, .424, .51), (-.035, .413, .53), (0, .434, .53), (.035, .413, .53), (.080, .424, .51), (.112, .462, .49)]), .0085, '#6A3826')
    b.spots('pale', 12, .0055, '#B07A50', 4, lambda p, n: (p[:, 2] > .43) & (np.abs(p[:, 0]) > .05) & (p[:, 1] > .43), much=.7)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.135, .47, .33])/[.05, .032, .05], axis=1), .3, 1.15), '#E08A62', on='flesh', much=.5)
    # the wall on his sides and behind
    def wall(p, n):
        # whole bricks or none: the wall ends in teeth, like where plaster fell off, never in a smear
        side = np.abs(n[:, 0]) > np.abs(n[:, 2])*1.05; u = np.where(side, p[:, 2]+.445, p[:, 0]+.09); j, k = joints(u, p[:, 1]-.032, .172, .092, .0085, wob=p); j = np.maximum(j, ~side*(p[:, 2] > 0)*(np.abs(n[:, 0]) > np.abs(n[:, 2])*.85)*1.); uu, v = u+.006*(noise(p, 9)-.5), p[:, 1]-.032+.008*(noise(p+3, 7)-.5); row = np.floor(v/.092); c = (np.floor(uu/.172+.5*(row % 2))+.5-.5*(row % 2))*.172
        far = np.where(side, c-.445 < np.where(row >= 4, .01, .17-.055*(row % 2)), np.where(p[:, 2] > 0, (np.abs(c-.09) > .115)*(row < 3), True))*(p[:, 2] < .25); low = np.where(row >= 3, 1, np.where(row == 2, tint(k*1.7+side) > .42, 0)); return j, k, far*low*(n[:, 1] > -.55)*1.
    b.patch(lambda p, n, q: wall(p, n)[2]*(1-smooth(p[:, 1], .605, .62)), '#B0593B', on='flesh', much=.92); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) > .66)*(p[:, 1] < .61))(wall(p, n)), '#C97048', on='flesh', much=.7); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) < .28)*(p[:, 1] < .61))(wall(p, n)), '#8E4436', on='flesh', much=.55)
    b.patch(lambda p, n, q: (lambda w: w[0]*w[2]*(p[:, 1] < .612))(wall(p, n)), '#EBDDC2', on='flesh', much=.95)
    # three bricks on his back, each in its own bed
    for i, (z, w, t) in enumerate(((-.350, .190, 2.5), (-.158, .196, -2), (.032, .186, 1.5))):
        brick(b, f'bed{i}', (0, .578, z), (w-.022, .024, .084), 'joint', (0, 0, 0), .03, .008, i+7, 1); brick(b, f'brick{i}', (0, .653, z), (w, .060, .087), 'brick', (0, t, 0), .026, .017, i, 3, hollow=.030 if i == 1 else 0)
    b.patch(lambda p, n, q: smooth(noise(p, 30), .62, .72)*.5, '#8E4436', on=['brick0', 'brick1', 'brick2'], much=.6)
    b.patch(lambda p, n, q: smooth(noise(p+2, 13), .50, .74), '#7E3A30', on=['brick0', 'brick2'], much=.45); b.patch(lambda p, n, q: smooth(noise(p+7, 11), .52, .72), '#D98A60', on='brick1', much=.6); b.patch(lambda p, n, q: smooth(noise(p*[1, 1, 1], 75), .74, .80), '#EDC49A', on=['brick0', 'brick1', 'brick2'], much=.38)
    b.patch(lambda p, n, q: smooth(noise(p+4, 80), .76, .82), '#5E2A28', on=['brick0', 'brick1', 'brick2'], much=.6)
    b.lathe('pebble', [(0, -.020), (.026, -.017), (.040, 0), (.030, .017), (0, .022)], 'stone', (.034, .707, -.158), (.1, 1, .05), n=12, more=2, wave=lambda w, t: 1+.12*np.cos(w*2*np.pi)+.05*np.cos(w*6*np.pi+1))
    sprout(b, 'sprout', (-.105, .675, -.254), .075, .072, 2, .8, -.012)
def side_wall(p, n, z0=-.60, y0=.335, long=.118, high=.0680):
    """The old wall: along its sides and round its ends. -> joints upright, which brick"""
    s = np.abs(n[:, 0]) > np.abs(n[:, 2])*1.05; u = np.where(s, p[:, 2]-z0, p[:, 0]+.055+.0295); row = np.floor((p[:, 1]-y0)/high); a = u/long+.5*(row % 2)+.10*np.sin(row*2.3); f = a % 1; return 1-smooth(np.minimum(f, 1-f)*long, .0040, .0085), row*7.3+np.floor(a)*3.1+s*1.7
def grown(b):
    colours(b); b.skin('fur', '#865A40', deep='#48292A', light='#C39268', brush=.16, grain=22, shade=.62); b.skin('pale', '#DDB585', deep='#97643F', light='#FFE6BC', brush=.08, shade=.55); b.skin('grey', '#85807F', deep='#474552', light='#BDB8AE', brush=.15, grain=18, edge=0.6, shade=.6); b.skin('grey2', '#96908A', deep='#54505A', light='#CCC5B6', brush=.15, grain=18, edge=0.6, shade=.6); b.skin('grey3', '#736F74', deep='#3E3D4C', light='#A9A4A2', brush=.15, grain=18, edge=0.6, shade=.6); b.skin('brick2', '#8A5A4A', deep='#4A2C30', light='#BE8A70', brush=.15, grain=18, edge=0.6, shade=.6); b.skin('dim', '#5C585F', deep='#33303E', light='#858088', brush=.15, grain=18, edge=0.4, shade=.6); b.skin('dim2', '#6A5856', deep='#3A3038', light='#957F78', brush=.15, grain=18, edge=0.4, shade=.6); b.skin('quoin', '#ABA291', deep='#665E62', light='#DDD5C0', brush=.15, grain=18, edge=0.7, shade=.6); b.skin('road', '#A89D8C', deep='#6A6060', light='#D8CDB6', brush=.15, grain=18, edge=0.3, shade=.6); b.skin('joint', '#D9CBB0', deep='#94806E', light='#FFF6E0', brush=.06, shade=.6)
    b.skin('moss', '#7F9A55', deep='#40603C', light='#C6D884', brush=.16, grain=30, shade=.55); b.skin('pot', '#3F78A8', deep='#234470', light='#A9D4E8', brush=.06, edge=.9); b.skin('earth', '#5B3A2A'); b.skin('fern', '#6FA04A', deep='#33643A', light='#C6E080', brush=.08, shade=.5)
    block(b, (0, .270, -.215), (.225, .135, .385), .115, 'fur', .03); b.ball((0, .175, -.20), (.18, .085, .32), 'pale', .05); b.ball((0, .285, .165), (.185, .165, .150), 'fur', .07); b.ball((0, .215, .235), (.115, .105, .085), 'pale', .05)
    b.limb([(0, .33, .20), (0, .385, .34)], [.150, .130], 'fur', .06); block(b, (0, .415, .395), (.132, .120, .165), .078, 'fur', .05); block(b, (0, .378, .528), (.110, .106, .108), .058, 'pale', .035); b.ball((.090, .312, .420), (.068, .070, .105), 'pale', .035, both=True); b.ball((0, .275, .45), (.07, .04, .09), 'pale', .04)
    block(b, (0, .464, .584), (.062, .030, .052), .026, 'dark', .015); b.line([(.028, .482, .65), (.037, .464, .655)], .009, '#1E0F0E', both=True, fade=False)
    look(b, (.108, .490, .468), .058, (.60, .25, .76), 'fur', 40, 55, iris='#9C5A2A', high=-.06)
    b.ball((.108, .550, .320), (.040, .045, .026), 'fur', .012, (0, 25, -18), both=True); b.ball((.113, .551, .341), (.024, .028, .011), 'dark', .005, (0, 25, -18), both=True)
    for z, x in ((.115, .155), (-.480, .160)): b.limb([(x, .26, z), (x+.012, .15, z), (x+.012, .06, z+.01)], [.112, .094, .082], 'fur', .05, both=True); b.ball((x+.012, .043, z+.045), (.086, .046, .088), 'pale', .025, both=True); b.toes((x+.012, .038, z+.07), (x+.018, .027, z+.150), .025, 'pale>dark', 4, 34)
    b.line([(0, .430, .65), (0, .338, .65)], .0055, '#6E4230', fade=False); b.line(lay(b, [(-.084, .345, .592), (-.064, .330, .608), (-.032, .325, .622), (0, .343, .622), (.032, .325, .622), (.064, .330, .608), (.084, .345, .592)]), .0065, '#5E3426', fade=False); b.spots('pale', 12, .005, '#A56C46', 4, lambda p, n: (p[:, 2] > .55) & (np.abs(p[:, 0]) > .045) & (p[:, 1] > .368), much=.7)
    # the wall: a core of old mortar in three pieces that slide into each other, and every brick of it on top
    SEG = ((-.590, -.345, .000), (-.375, -.085, -.006), (-.115, .145, .000)); H = .0680; Y = .335; top = Y+5*H; W = ['wall0', 'wall1', 'wall2']; seg = lambda z: 0 if z < -.355 else 1 if z < -.105 else 2; wide = lambda y: .212-.050*(y-Y)
    for i, (z0, z1, w) in enumerate(SEG):
        for sx in (1, -1): V = [(sx*(wide(y)+w), y, z) for y in (Y-.01, top) for z in (z0, z1)]; b.piece(f'wall{i}', V, [[0, 1, 2], [1, 3, 2]] if sx < 0 else [[0, 2, 1], [1, 2, 3]], [(0, 0), (1, 0), (0, 1), (1, 1)], 'joint', turn=False)
        for z, o in ((z0, -1), (z1, 1)):
            if i != 1 and (o < 0) == (i == 0): V = [(x*(wide(y)+w), y, z) for y in (Y-.01, top) for x in (-1, 1)]; b.piece(f'wall{i}', V, [[0, 2, 1], [1, 2, 3]] if o < 0 else [[0, 1, 2], [1, 3, 2]], [(0, 0), (1, 0), (0, 1), (1, 1)], 'joint', turn=False)
        hollow = lambda x, z: -.020*np.exp(-(x/.085)**2)-.012*np.exp(-(x/.07)**2-((z-.02)/.08)**2)
        b.sheet(f'wall{i}', lambda u, v: np.array([(u-.5)*2*(wide(top)+w), top+hollow((u-.5)*2*.2, z0+(z1-z0)*v)+w*.3, z0+(z1-z0)*v]), 8, 5, .004, 'road')
    pick = lambda k: ('grey', 'grey', 'grey2', 'grey3', 'grey', 'brick2', 'grey2', 'brick', 'grey', 'grey3')[int(tint(np.array(k))*10)]; gate = lambda z, y: (lambda r: 2 if r < .100 else 1 if r < .125 else 0)(np.hypot(z+.225, max(0, y-(Y+.115))))
    for r in range(5):
        y = Y+(r+.5)*H; q = r % 2
        for s in (1, -1):
            z = -.590+(.062 if q else .100); e = .145-(.100 if q else .062); k = 0
            while z < e-.03:
                l = min(.118 if k or not q else .118, e-z); l = e-z if e-z-l < .04 else l; m = z+l/2; g = gate(m, y); ran = tint(np.array(r*17.+k*3+s)); sk = ('dim', 'dim2')[int(ran > .5)] if g == 2 else pick(r*11.3+k*5.7+s); face(b, f'wall{seg(m)}', (s*(wide(y)+(.007 if g == 2 else .013+.011*(ran > .83)+.004*ran)), y, m), (s, .05, 0), (l/2-.0042, H/2-.0042), sk, seed=r*50+k*2+(s > 0)); z += l; k += 1
        for zz, o, i in ((-.590, -1, 0), (.145, 1, 2)):
            x0 = -(wide(y)-(.100 if q else .062)); n = 3 if q else 4; l = -2*x0/n
            for k in range(n): ran = tint(np.array(r*13.+k*7+o)); face(b, f'wall{i}', (x0+l*(k+.5), y, zz+o*(.012+.010*(ran > .85)+.004*ran)), (0, .05, o), (l/2-.0042, H/2-.0042), pick(r*7.1+k*9.3+o*2.), seed=900+r*20+k+o)
            for s in (1, -1): hx, hz = (.050, .032) if q else (.032, .050); w = wide(y)+.018; brick(b, f'wall{i}', (s*(w-hx), y, zz+o*(.018-hz)), (hx, H/2-.003, hz), 'quoin', (0, 0, 0), .010, .008, r*9+s+o*3+10, 1, rough=.0025)   # the corner stones
    for s in (1, -1):                                                      # an old gate in each side, bricked up long ago
        for a in np.linspace(-90, 90, 7): t = np.radians(a); o, u = np.array([0, np.cos(t), np.sin(t)]), np.array([0, -np.sin(t), np.cos(t)]); c = np.array([0, Y+.115, -.225])+o*.123; key = abs(a) < 1; hw, hh = (.031, .036) if key else (.0275, .029); V = np.array([[s*(wide(Y+.2)+x), *(c+o*hh*j*(1.15 if key else 1)+u*hw*i*(1.12 if j > 0 else .88))[1:]] for x, k in ((.037, .80), (.029, 1), (.0, 1)) for i, j in ((-k, -k), (k, -k), (k, k), (-k, k))]); F = [[0, 1, 2], [0, 2, 3]]+[f for i in (0, 4) for k in range(4) for f in ([i+k, i+k+4, i+(k+1) % 4], [i+(k+1) % 4, i+k+4, i+(k+1) % 4+4])]; F = np.array(F); F = F if np.cross(V[1]-V[0], V[2]-V[0])[0]*s > 0 else F[:, ::-1]; b.piece('wall1', V, F, np.zeros((12, 2)), 'quoin' if key else 'brick', fine=not key and False, turn=False)
        for y in (Y+.032, Y+.088):
            for zz in (-.348, -.102): brick(b, 'wall1', (s*(wide(y)+.012), y, zz), (.022, .0265, .028), 'brick', (0, 0, 0), .006, .007, int(y*99), 1, rough=.002)
    b.patch(lambda p, n, q: (np.abs(n[:, 1]) < .5)*(1-joints(np.where(np.abs(n[:, 0]) > .5, p[:, 2], p[:, 0])+.59, p[:, 1]-Y, .118, H, .004)[0])*(q[:, 0] % 1 < 2)*(np.abs(p[:, 0]) < wide(p[:, 1])+.003)*(p[:, 2] > -.594)*(p[:, 2] < .149), '#8B8584', on=W, much=.9)      # far away the core itself is the wall
    road = lambda p, n: joints(p[:, 2]+.6, p[:, 0]+.2, .125, .100, .0055, wob=p)[0]*(n[:, 1] > .6)*(p[:, 1] > top-.045)*(np.abs(p[:, 0]) < .2)
    b.patch(lambda p, n, q: road(p, n), '#6A5F5A', on=W, much=.7)
    b.patch(lambda p, n, q: (n[:, 1] > .5)*(1-smooth(np.hypot(p[:, 0]/.085, (p[:, 2]-.02)/.075)+(noise(p, 22)-.5)*.3, .55, 1.1))*(p[:, 1] > top-.045), '#EFDDB6', on=W, much=.9)
    for i, (z, sg) in enumerate(((-.530, 0), (-.340, 0), (-.140, 1), (.055, 2))):   # the teeth
        nm = f'tooth{sg}'
        for s in (1, -1): brick(b, nm, (s*.158, top+.034, z), (.041, .040, .053), ('grey2', 'grey')[(i+(s > 0)) % 2], (0, s*(i*3-4), 0), .012, .009, i+s*9+20, 1, top=.03); brick(b, nm, (s*.158, top+.081, z), (.050, .014, .062), 'quoin', (0, s*(i*3-4)+2, 0), .012, .007, i+s*9+60, 1)
    for i, (y, z, w) in enumerate(((.560, .180, .140), (.492, .232, .128), (.430, .275, .112))): brick(b, 'stair', (0, y, z), (w, .036, .052), 'brick' if i % 2 else 'grey', (4*i, (2, -3, 2)[i], 0), .014, .010, i+80, 2)
    # what grew on it in three hundred years
    from _raw import path
    for s in (1, -1):
        for i in range(9): z = -.575+i*.085; b.ball((s*(.214+.012*np.sin(i*2.1+s)), .338+.010*np.sin(i*3.3), z), (.030+.007*np.sin(i*1.7+s), .021+.006*np.cos(i*2.7), .052), 'moss', .018)
    b.lathe('moss', [(0, -.01), (.062, -.006), (.074, .010), (.058, .030), (.030, .042), (0, .045)], 'moss', (.030, top-.004, -.245), n=16, more=2, wave=lambda w, t: 1+.13*np.sin(w*4*np.pi+1)+.07*np.sin(w*10*np.pi)); b.lathe('moss', [(0, -.01), (.034, -.004), (.038, .008), (.020, .022), (0, .025)], 'moss', (-.062, top-.004, -.200), n=11, more=1, fine=True)
    P = np.array([-.045, top-.002, -.455]); b.lathe('pot', [(0, 0), (.034, 0), (.040, .008), (.050, .050), (.053, .060), (.062, .064), (.062, .078), (.052, .080), (.046, .070), (0, .066)], 'pot', P, n=18, more=1); b.patch(lambda p, n, q: (1-smooth(np.abs(p[:, 1]-P[1]-.032), .010, .015))*(np.hypot(p[:, 0]-P[0], p[:, 2]-P[2]) > .036), '#E8EEE6', on='pot', much=.85); b.lathe('earth', [(0, 0), (.049, 0), (.030, .008), (0, .010)], 'earth', P+[0, .068, 0], n=10, more=1)
    for i, (a, h, r) in enumerate(((.3, .115, .062), (2.5, .090, .066), (4.4, .100, .058), (1.4, .060, .055), (3.5, .055, .055))):
        o = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([o[2], 0, -o[0]]); c = P+[0, .072, 0]
        b.sheet('plant', lambda u, v, o=o, t=t, c=c, h=h, r=r: c+o*r*(1.25*v**1.5)+np.array([0, 1, 0])*h*(1.35*v-.45*v*v)+t*(u-.5)*2*.024*np.sin(np.pi*min(1, .06+.94*v)**.8)-np.array([0, 1, 0])*(1-abs(u-.5)*2)*.010, 4, 6, .009, 'leaf')
    for i, (x, y, z, a, l) in enumerate(((.235, .345, -.470, 60, .085), (.238, .345, .02, 110, .080), (-.238, .345, -.22, -75, .090), (-.232, .345, .10, -50, .070), (.238, .345, -.27, 85, .060), (.075, .350, -.60, 170, .070))):
        for d in (-34, 6, 42):
            t0 = np.radians(a+d); o = np.array([np.sin(t0), 0, np.cos(t0)]); t = np.array([o[2], 0, -o[0]]); c = np.array([x, y, z]); k = l*(1 if d == 6 else .8)
            b.sheet('fern', lambda u, v, o=o, t=t, c=c, k=k: c+o*k*v*.95+np.array([0, 1, 0])*k*(1.05*v-1.05*v*v)+t*(u-.5)*2*k*.23*np.sin(np.pi*min(1, .10+.9*v)**.7)*(1-.28*(np.sin(v*22) > 0)), 2, 9, .006, 'fern', fine=d != 6)
if __name__ == '__main__':
    raw('capibak_a', young, face=1.7); raw('capibak_b', grown, flesh=12500, face=1.9); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w: part('capibak_'+f, *w)
    make('capibak', a=dict(tall=.42, mid=-.13, near=4600, lid='#A9764B', stiff={**{f'x_t{i}': S('a', f'bed{i}', f'brick{i}', *(['pebble'] if i == 1 else [])) for i in range(3)}, 'x_leaf': S('a', 'sprout')}, **K, bones="""
        hips  -      0 .33 -.32
        spine hips   0 .34 -.14
        chest spine  0 .35 .03
        neck  chest  0 .44 .13
        head  neck   0 .50 .22     > 0 .47 .48
        ear_l head   .115 .64 .15  > .14 .73 .16
        x_t0 hips    0 .56 -.350   > 0 .70 -.350
        x_t1 spine   0 .56 -.158   > 0 .70 -.158
        x_t2 chest   0 .56 .032    > 0 .70 .032
        x_leaf x_t0  -.105 .67 -.254 > -.115 .75 -.254
        fl1 chest .135 .28 .085
        fl2 fl1   .143 .16 .085
        fl3 fl2   .143 .06 .095    > .147 .025 .22
        hl1 hips  .140 .28 -.365
        hl2 hl1   .148 .16 -.365
        hl3 hl2   .148 .06 -.355   > .152 .025 -.23"""),
      b=dict(lid='#8A5E43', tall=.95, mid=-.18, near=6900, far=1150, shine=lambda p, c: .7*S('b', 'pot')(p, c), stiff={'hips': S('b', 'wall0', 'tooth0', 'moss'), 'spine': S('b', 'wall1', 'tooth1'), 'chest': S('b', 'wall2', 'tooth2', 'stair'), 'x_pot': S('b', 'pot', 'earth', 'plant')}, **K, bones="""
        hips  -      0 .29 -.46
        spine hips   0 .30 -.22
        chest spine  0 .30 .03
        neck  chest  0 .34 .20
        head  neck   0 .40 .33     > 0 .39 .60
        ear_l head   .10 .515 .30  > .125 .585 .30
        x_pot hips   -.045 .673 -.455 > -.045 .86 -.455
        fl1 chest .155 .26 .115
        fl2 fl1   .167 .16 .115
        fl3 fl2   .167 .06 .125    > .173 .03 .265
        hl1 hips  .160 .26 -.480
        hl2 hl1   .172 .16 -.480
        hl3 hl2   .172 .06 -.470   > .178 .03 -.33"""))
