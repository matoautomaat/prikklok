"""ECHO ISLES - Capibak, the capybara who is as square and as calm as a brick, and Capibarricade, a piece of old garden wall that walks:
teeth along both sides, a path between them, moss, a pot with a plant and a worn place to sit. Made here from nothing (_raw.py)."""
from _raw import make, np, part, raw, smooth, turned, unit, noise
def block(b, at, half, r, skin, melt=.03, turn=(0, 0, 0), both=False, cut=False, taper=0):
    """A soft box: half sizes, r = how round the corners; taper > 0: narrower towards the top."""
    at, h = np.array(at, float), np.array(half, float); M = turned(turn); r = min(r, h.min()*.98); big = np.abs(M) @ (h*(1+abs(taper)))
    def f(p): q = (p-at) @ M; k = 1-taper*np.clip(q[:, 1]/h[1], -1, 1); q = np.abs(q/np.c_[k, np.ones(len(q)), k])-(h-r); return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r, np.zeros(len(p))
    b.mass(f, at-big, at+big, skin, melt, cut, both)
def brick(b, name, at, half, skin, turn=(0, 0, 0), r=.022, bev=.016, seed=0, m=2, hollow=0, fine=False, rough=.004, top=0, both=False):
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
    for j, o in ((0, 1), (len(rings)-1, -1)):
        V.append((0, rings[j][1], 0)); Q.append((.5, j/(len(rings)-1))); F += [[len(V)-1, j*n+i, j*n+(i+1) % n][::o] for i in range(n)]
    V = np.array(V); V += (noise(V*1.0+rnd.random(3)*9+5, 14)[:, None]-.5)*unit(V)*rough*2; F = np.array(F); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    if (V[F].mean(1)*C)[:2*n].sum() < 0: F = F[:, ::-1]
    b.piece(name, np.array(at)+V @ M.T, F, Q, skin, fine=fine, turn=False)
def joints(u, v, long, high, w=.007, shift=.5, wob=None):
    """Where the pale lines of a wall are: 1 on a joint; u along, v up."""
    if wob is not None: u, v = u+.006*(noise(wob, 9)-.5), v+.008*(noise(wob+3, 7)-.5)
    row = np.floor(v/high); a = (u/long+shift*(row % 2)) % 1; return np.maximum(1-smooth(np.minimum(a, 1-a)*long, w*.55, w*1.25), 1-smooth(np.minimum(v/high % 1, 1-v/high % 1)*high, w*.55, w*1.25)), row*7.3+np.floor(u/long+shift*(row % 2))*3.1
tint = lambda k: (np.sin(k*12.9898+4.1)*43758.5453) % 1
def colours(b):
    b.skin('fur', '#B9774A', deep='#6E3A2A', light='#EDBB82', brush=.15, grain=24, shade=.62); b.skin('pale', '#E3BE8E', deep='#A9714C', light='#FFEFC8', brush=.07, shade=.55); b.skin('dark', '#5A3426', deep='#2C1818', light='#A06A4C', brush=.08)
    b.skin('brick', '#B5583A', deep='#6A2A26', light='#F0A074', brush=.13, grain=18, edge=.8, shade=.6); b.skin('joint', '#EBDDC2', deep='#B08E74', light='#FFFBEA', brush=.06, shade=.6); b.skin('stone', '#8C9296', deep='#4C5060', light='#DCE4E4', brush=.08, edge=.7); b.skin('leaf', '#7FB24A', deep='#3B7440', light='#D6EE8C', brush=.08, shade=.5)
def sprout(b, name, at, h, size, n=2, seed=0, lean=0):
    x, y, z = at; b.tube(name, [(x, y, z), (x+lean*.4, y+h*.6, z), (x+lean, y+h, z)], [.007, .006, .005], 'leaf', 6, 2)
    for i in range(n):
        a = i/n*2*np.pi+seed; o = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([o[2], 0, -o[0]]); c = np.array([x+lean, y+h-.004, z])
        b.sheet(name, lambda u, v, o=o, t=t, c=c: c+o*size*v+np.array([0, 1, 0])*size*(.62*v-.55*v*v)+t*(u-.5)*2*size*.36*np.sin(np.pi*min(1, .1+.9*v)**.8)**.8-np.array([0, 1, 0])*(1-abs(u-.5)*2)*size*.10, 4, 5, .010, 'leaf')
def young(b):
    colours(b)
    block(b, (0, .355, -.135), (.215, .205, .315), .105, 'fur', .03, taper=.03); b.ball((0, .235, -.13), (.18, .115, .27), 'pale', .05); b.ball((0, .34, .10), (.17, .17, .14), 'fur', .06)
    block(b, (0, .515, .235), (.158, .152, .195), .085, 'fur', .05); block(b, (0, .468, .385), (.132, .118, .115), .070, 'pale', .035); b.ball((.092, .405, .285), (.082, .070, .115), 'pale', .035, both=True)
    block(b, (0, .555, .440), (.078, .045, .060), .036, 'dark', .012)
    b.eye((.108, .568, .312), .078, (.62, .10, .78), iris='#8A4A22', ring='#3A1C12', pupil='#22120E', size=.95, dot=.62, open=(52, 47)); b.limb([(.060, .640, .368), (.120, .652, .330), (.168, .618, .250)], [.014, .022, .014], 'fur', .018, both=True)
    b.ball((.118, .672, .135), (.046, .050, .028), 'fur', .015, (0, 25, -14), both=True); b.ball((.124, .672, .158), (.027, .030, .014), 'dark', .005, (0, 25, -14), both=True)
    for z, x in ((.085, .135), (-.365, .140)): b.limb([(x, .27, z), (x+.008, .15, z), (x+.008, .06, z+.01)], [.088, .076, .066], 'fur', .04, both=True); b.ball((x+.008, .040, z+.040), (.070, .042, .078), 'dark', .02, both=True); b.toes((x+.008, .036, z+.065), (x+.012, .024, z+.135), .021, 'dark', 3, 30)
    b.line([(.026, .572, .50), (.034, .556, .505)], .010, '#1E0F0E', both=True, fade=False); b.line([(0, .520, .505), (0, .448, .50)], .0065, '#7A4630', fade=False); b.line([(-.118, .440, .40), (-.075, .410, .475), (0, .445, .505), (.075, .410, .475), (.118, .440, .40)], .0085, '#6A3826')
    b.spots('pale', 12, .0055, '#B07A50', 4, lambda p, n: (p[:, 2] > .43) & (np.abs(p[:, 0]) > .05) & (p[:, 1] > .43), much=.7)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.135, .47, .33])/[.05, .032, .05], axis=1), .3, 1.15), '#E08A62', on='flesh', much=.5)
    # the wall on his sides and behind
    def wall(p, n):
        side = np.abs(n[:, 0]) > np.abs(n[:, 2])*1.05; u = np.where(side, p[:, 2]+.445, p[:, 0]+.09); j, k = joints(u, p[:, 1]-.032, .172, .092, .0085, wob=p); m = smooth(p[:, 1]+.05*noise(p, 9), .235, .30)*smooth(.10-p[:, 2]+.05*noise(p+5, 8), .0, .05)*(n[:, 1] > -.5); return j, k, m
    b.patch(lambda p, n, q: wall(p, n)[2]*(1-smooth(p[:, 1], .60, .62)), '#B0593B', on='flesh', much=.92); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) > .66))(wall(p, n)), '#C97048', on='flesh', much=.7); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) < .28))(wall(p, n)), '#8E4436', on='flesh', much=.55)
    b.patch(lambda p, n, q: (lambda w: w[0]*w[2])(wall(p, n)), '#EBDDC2', on='flesh', much=.95)
    # three bricks on his back, each in its own bed
    for i, (z, w, t) in enumerate(((-.342, .190, 2.5), (-.140, .196, -2), (.060, .186, 1.5))):
        brick(b, f'bed{i}', (0, .560, z), (w-.012, .026, .099), 'joint', (0, 0, 0), .03, .010, i+7, 1); brick(b, f'brick{i}', (0, .636, z), (w, .060, .091), 'brick', (0, t, 0), .026, .017, i, 3, hollow=.030 if i == 1 else 0)
    b.patch(lambda p, n, q: smooth(noise(p, 30), .62, .72)*.5, '#8E4436', on=['brick0', 'brick1', 'brick2'], much=.6)
    b.lathe('pebble', [(0, -.020), (.026, -.017), (.040, 0), (.030, .017), (0, .022)], 'stone', (.030, .690, -.140), (.1, 1, .05), n=12, more=2, wave=lambda w, t: 1+.12*np.cos(w*2*np.pi)+.05*np.cos(w*6*np.pi+1))
    sprout(b, 'sprout', (-.105, .660, -.242), .075, .072, 2, .8, -.012)
def grown(b): young(b)
if __name__ == '__main__':
    raw('capibak_a', young); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
    make('capibak', a=dict(tall=.42, mid=-.13, near=5200, shine=lambda p, c: 0*p[:, 0], stiff={f'x_t{i}': part('capibak_a', f'bed{i}', f'brick{i}', *(['pebble'] if i == 1 else [])) for i in range(3)}, **K, bones=''''''))
