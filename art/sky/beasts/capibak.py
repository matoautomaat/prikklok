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
    b.skin('brick', '#A64F35', deep='#5E2426', light='#D8805A', brush=.16, grain=18, edge=.7, shade=.65); b.skin('joint', '#EBDDC2', deep='#B08E74', light='#FFFBEA', brush=.06, shade=.6); b.skin('stone', '#8C9296', deep='#4C5060', light='#DCE4E4', brush=.08, edge=.7); b.skin('leaf', '#7FB24A', deep='#3B7440', light='#D6EE8C', brush=.08, shade=.5)
def sprout(b, name, at, h, size, n=2, seed=0, lean=0):
    x, y, z = at; b.tube(name, [(x, y, z), (x+lean*.4, y+h*.6, z), (x+lean, y+h, z)], [.007, .006, .005], 'leaf', 6, 2)
    for i in range(n):
        a = i/n*2*np.pi+seed; o = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([o[2], 0, -o[0]]); c = np.array([x+lean, y+h-.004, z])
        b.sheet(name, lambda u, v, o=o, t=t, c=c: c+o*size*v+np.array([0, 1, 0])*size*(.62*v-.55*v*v)+t*(u-.5)*2*size*.36*np.sin(np.pi*min(1, .1+.9*v)**.8)**.8-np.array([0, 1, 0])*(1-abs(u-.5)*2)*size*.10, 4, 5, .010, 'leaf')
def young(b):
    colours(b)
    block(b, (0, .355, -.135), (.215, .205, .315), .105, 'fur', .03, taper=.03); b.ball((0, .235, -.13), (.18, .115, .27), 'pale', .05); b.ball((0, .34, .10), (.17, .17, .14), 'fur', .06); b.ball((0, .275, .140), (.115, .125, .115), 'pale', .045)
    block(b, (0, .515, .235), (.158, .152, .195), .085, 'fur', .05); block(b, (0, .452, .392), (.134, .106, .112), .068, 'pale', .035); b.ball((.092, .405, .285), (.082, .070, .115), 'pale', .035, both=True)
    block(b, (0, .532, .455), (.066, .034, .050), .030, 'dark', .014)
    b.eye((.098, .566, .345), .080, (.46, .10, .90), iris='#8A4A22', ring='#3A1C12', pupil='#22120E', size=.95, dot=.62, open=(52, 47)); b.limb([(.040, .634, .408), (.098, .652, .392), (.158, .622, .320)], [.012, .021, .014], 'fur', .018, both=True)
    b.ball((.122, .678, .150), (.050, .054, .030), 'fur', .015, (0, 25, -14), both=True); b.ball((.128, .679, .175), (.030, .033, .014), 'dark', .005, (0, 25, -14), both=True)
    for z, x in ((.085, .135), (-.365, .140)): b.limb([(x, .27, z), (x+.008, .15, z), (x+.008, .06, z+.01)], [.088, .076, .066], 'fur', .04, both=True); b.ball((x+.008, .040, z+.040), (.070, .042, .078), 'dark', .02, both=True); b.toes((x+.008, .036, z+.065), (x+.012, .024, z+.135), .021, 'dark', 3, 30)
    b.line([(.030, .545, .50), (.040, .530, .505)], .0095, '#1E0F0E', both=True, fade=False); b.line([(0, .500, .505), (0, .432, .50)], .0065, '#7A4630', fade=False); b.line([(-.130, .470, .43), (-.085, .423, .485), (-.035, .415, .505), (0, .434, .505), (.035, .415, .505), (.085, .423, .485), (.130, .470, .43)], .0085, '#6A3826')
    b.spots('pale', 12, .0055, '#B07A50', 4, lambda p, n: (p[:, 2] > .43) & (np.abs(p[:, 0]) > .05) & (p[:, 1] > .43), much=.7)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.135, .47, .33])/[.05, .032, .05], axis=1), .3, 1.15), '#E08A62', on='flesh', much=.5)
    # the wall on his sides and behind
    def wall(p, n):
        side = np.abs(n[:, 0]) > np.abs(n[:, 2])*1.05; u = np.where(side, p[:, 2]+.445, p[:, 0]+.09); j, k = joints(u, p[:, 1]-.032, .172, .092, .0085, wob=p); m = smooth(p[:, 1]+.05*noise(p, 9), .235, .30)*smooth(.10-p[:, 2]+.05*noise(p+5, 8), .0, .05)*(n[:, 1] > -.5); return j, k, m
    b.patch(lambda p, n, q: wall(p, n)[2]*(1-smooth(p[:, 1], .60, .62)), '#B0593B', on='flesh', much=.92); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) > .66))(wall(p, n)), '#C97048', on='flesh', much=.7); b.patch(lambda p, n, q: (lambda w: w[2]*(tint(w[1]) < .28))(wall(p, n)), '#8E4436', on='flesh', much=.55)
    b.patch(lambda p, n, q: (lambda w: w[0]*w[2])(wall(p, n)), '#EBDDC2', on='flesh', much=.95)
    # three bricks on his back, each in its own bed
    for i, (z, w, t) in enumerate(((-.350, .190, 2.5), (-.158, .196, -2), (.032, .186, 1.5))):
        brick(b, f'bed{i}', (0, .560, z), (w-.012, .026, .094), 'joint', (0, 0, 0), .03, .010, i+7, 1); brick(b, f'brick{i}', (0, .636, z), (w, .058, .087), 'brick', (0, t, 0), .026, .017, i, 3, hollow=.030 if i == 1 else 0)
    b.patch(lambda p, n, q: smooth(noise(p, 30), .62, .72)*.5, '#8E4436', on=['brick0', 'brick1', 'brick2'], much=.6)
    b.lathe('pebble', [(0, -.020), (.026, -.017), (.040, 0), (.030, .017), (0, .022)], 'stone', (.034, .688, -.158), (.1, 1, .05), n=12, more=2, wave=lambda w, t: 1+.12*np.cos(w*2*np.pi)+.05*np.cos(w*6*np.pi+1))
    sprout(b, 'sprout', (-.105, .655, -.254), .075, .072, 2, .8, -.012)
def side_wall(p, n, z0=-.60, y0=.335, long=.118, high=.0680):
    """The old wall: along its sides and round its ends. -> joints upright, which brick"""
    s = np.abs(n[:, 0]) > np.abs(n[:, 2])*1.05; u = np.where(s, p[:, 2]-z0, p[:, 0]+.055+.0295); row = np.floor((p[:, 1]-y0)/high); a = u/long+.5*(row % 2)+.10*np.sin(row*2.3); f = a % 1; return 1-smooth(np.minimum(f, 1-f)*long, .0040, .0085), row*7.3+np.floor(a)*3.1+s*1.7
def grown(b):
    colours(b); b.skin('fur', '#8E5A3A', deep='#4E2A26', light='#C98F5E', brush=.16, grain=22, shade=.62); b.skin('pale', '#DDB585', deep='#97643F', light='#FFE6BC', brush=.08, shade=.55); b.skin('grey', '#8F877C', deep='#4C4650', light='#CFC8B8', brush=.15, grain=18, edge=.75, shade=.65); b.skin('joint', '#D9CBB0', deep='#94806E', light='#FFF6E0', brush=.06, shade=.6)
    b.skin('moss', '#7F9A55', deep='#40603C', light='#C6D884', brush=.16, grain=30, shade=.55); b.skin('pot', '#3F78A8', deep='#234470', light='#A9D4E8', brush=.06, edge=.9); b.skin('earth', '#5B3A2A'); b.skin('fern', '#6FA04A', deep='#33643A', light='#C6E080', brush=.08, shade=.5)
    block(b, (0, .270, -.215), (.225, .135, .385), .115, 'fur', .03); b.ball((0, .175, -.20), (.18, .085, .32), 'pale', .05); b.ball((0, .285, .165), (.185, .165, .150), 'fur', .07); b.ball((0, .215, .235), (.115, .105, .085), 'pale', .05)
    b.limb([(0, .33, .20), (0, .385, .34)], [.150, .130], 'fur', .06); block(b, (0, .415, .395), (.132, .120, .165), .078, 'fur', .05); block(b, (0, .372, .525), (.116, .098, .095), .060, 'pale', .035); b.ball((.090, .312, .420), (.068, .070, .105), 'pale', .035, both=True); b.ball((0, .275, .45), (.07, .04, .09), 'pale', .04)
    block(b, (0, .436, .578), (.060, .031, .046), .028, 'dark', .014); b.line([(.026, .450, .62), (.036, .436, .625)], .009, '#1E0F0E', both=True, fade=False)
    b.eye((.088, .464, .470), .060, (.50, .06, .88), iris='#7A4424', ring='#2A1410', pupil='#1E100E', size=.96, dot=.62, open=(54, 46)); b.limb([(.036, .512, .515), (.090, .536, .490), (.140, .504, .415)], [.013, .024, .015], 'fur', .016, both=True)
    b.ball((.108, .545, .300), (.038, .042, .024), 'fur', .012, (0, 25, -18), both=True); b.ball((.112, .546, .320), (.023, .026, .011), 'dark', .005, (0, 25, -18), both=True)
    for z, x in ((.115, .155), (-.480, .160)): b.limb([(x, .26, z), (x+.012, .15, z), (x+.012, .06, z+.01)], [.112, .094, .082], 'fur', .05, both=True); b.ball((x+.012, .043, z+.045), (.086, .046, .088), 'pale', .025, both=True); b.toes((x+.012, .038, z+.07), (x+.018, .027, z+.150), .025, 'pale>dark', 4, 34)
    b.line([(0, .410, .625), (0, .345, .62)], .0055, '#6E4230', fade=False); b.line([(-.118, .372, .55), (-.080, .330, .605), (-.032, .325, .622), (0, .343, .622), (.032, .325, .622), (.080, .330, .605), (.118, .372, .55)], .0075, '#5E3426'); b.spots('pale', 12, .005, '#A56C46', 4, lambda p, n: (p[:, 2] > .55) & (np.abs(p[:, 0]) > .045) & (p[:, 1] > .33), much=.7)
    # the wall: five courses, three pieces that slide into each other
    SEG = (('hips', -.595, -.345, .000), ('spine', -.365, -.095, .004), ('chest', -.115, .150, -.001)); H = .0680
    for i, (_, z0, z1, wide) in enumerate(SEG):
        zc, hz = (z0+z1)/2, (z1-z0)/2; block_ = lambda y, hy, w, s, sk, bev, dz=0: brick(b, f'wall{i}', (0, y, zc), (w, hy, hz+dz), sk, (0, 0, 0), .016, bev, s, 1, rough=.003)
        block_(.335+H*2.45, H*2.45, .196+wide*.5, i+30, 'joint', .012, -.010)
        for r in range(5): block_(.335+H*(r+.5), H*.5-.0045, .222-.0042*r+wide+(.004 if r % 2 else 0), i*7+r, 'grey', .009, .002*((r+i) % 2))
    W = ['wall0', 'wall1', 'wall2']; rust = lambda p, n: (tint(side_wall(p, n)[1]+2.2) > .72)*1.
    b.patch(lambda p, n, q: rust(p, n), '#A0573D', on=W, much=.85); b.patch(lambda p, n, q: (tint(side_wall(p, n)[1]) < .25)*1., '#746C6A', on=W, much=.65); b.patch(lambda p, n, q: (tint(side_wall(p, n)[1]+5.1) > .78)*1., '#AAA08E', on=W, much=.65)
    def arch(p):                                                           # an old gate, bricked up long ago
        z, y = (p[:, 2]+.225), p[:, 1]-.345; r = np.where(y > .115, np.hypot(z, y-.115), np.abs(z)); a = np.where(y > .115, np.arctan2(z, y-.115)*.135/.040, y/.040); return r, a
    b.patch(lambda p, n, q: (lambda r, a: (r > .105)*(r < .155)*(np.abs(n[:, 0]) > .6))(*arch(p)), '#9A4F38', on=W, much=.95); b.patch(lambda p, n, q: (lambda r, a: (1-smooth(r, .095, .105))*(np.abs(n[:, 0]) > .6))(*arch(p)), '#5E5558', on=W, much=.62)
    b.patch(lambda p, n, q: (lambda r, a: np.maximum(np.maximum(1-smooth(np.abs(r-.105), .003, .007), 1-smooth(np.abs(r-.157), .003, .007)), (r > .105)*(r < .155)*(1-smooth(np.minimum(a % 1, 1-a % 1), .08, .17)))*(np.abs(n[:, 0]) > .6))(*arch(p)), '#D9CBB0', on=W, much=.9)
    b.patch(lambda p, n, q: side_wall(p, n)[0]*(np.abs(n[:, 1]) < .7)*(lambda r, a: 1-(r > .098)*(r < .165)*(np.abs(n[:, 0]) > .6))(*arch(p)), '#D9CBB0', on=W, much=.9)
    def road(p, n): u, v = p[:, 0]+.2, p[:, 2]+.6; j, k = joints(v, u, .125, .100, .0055, wob=p); return j*(n[:, 1] > .7)
    b.patch(lambda p, n, q: (n[:, 1] > .7)*(p[:, 1] > .66)*(1-smooth(np.abs(p[:, 0]), .07, .15)), '#C2B49A', on=W, much=.75); b.patch(lambda p, n, q: road(p, n)*(p[:, 1] > .66), '#6E655F', on=W, much=.65)
    b.patch(lambda p, n, q: (n[:, 1] > .5)*(1-smooth(np.hypot(p[:, 0]/.085, (p[:, 2]+.005)/.075)+(noise(p, 22)-.5)*.3, .55, 1.1)), '#EAD9B4', on=W, much=.9)
    top = .335+5*H
    for i, (z, sg) in enumerate(((-.530, 0), (-.340, 0), (-.140, 1), (.055, 2))):   # the teeth
        nm = f'tooth{sg}'
        for s in (1, -1): brick(b, nm, (s*.166, top+.034, z), (.041, .040, .053), 'grey', (0, s*(i*3-4), 0), .012, .009, i+s*9+20, 1, top=.03); brick(b, nm, (s*.166, top+.081, z), (.050, .014, .062), 'joint' if (i+s) % 3 else 'grey', (0, s*(i*3-4)+2, 0), .012, .007, i+s*9+60, 1)
    for i, (y, z, w) in enumerate(((.560, .180, .140), (.492, .232, .128), (.430, .275, .112))): brick(b, 'stair', (0, y, z), (w, .036, .052), 'brick' if i % 2 else 'grey', (4*i, (2, -3, 2)[i], 0), .014, .010, i+80, 2)
    for i, (z, y, s, c) in enumerate(((-.47, .505, 1, 'brick'), (-.03, .640, 1, 'grey'), (.085, .435, 1, 'brick'), (-.41, .640, -1, 'grey'), (.02, .505, -1, 'brick'), (-.535, .437, -1, 'brick'))): brick(b, f'wall{0 if z < -.35 else 2}', (s*.212, y, z), (.030, .0305, .050), c, (0, s*3, 0), .010, .008, i+90, 1)
    for i, (x, y, c) in enumerate(((.07, .437, 'brick'), (-.10, .573, 'brick'))): brick(b, 'wall0', (x, y, -.585), (.052, .0305, .030), c, (0, 2, 0), .010, .008, i+110, 1)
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
    raw('capibak_a', young); raw('capibak_b', grown, flesh=12500); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w: part('capibak_'+f, *w)
    make('capibak', a=dict(tall=.42, mid=-.13, near=4600, stiff={**{f'x_t{i}': S('a', f'bed{i}', f'brick{i}', *(['pebble'] if i == 1 else [])) for i in range(3)}, 'x_leaf': S('a', 'sprout')}, **K, bones="""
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
      b=dict(tall=.95, mid=-.18, near=6800, far=1150, shine=lambda p, c: .7*S('b', 'pot')(p, c), stiff={'hips': S('b', 'wall0', 'tooth0', 'moss'), 'spine': S('b', 'wall1', 'tooth1'), 'chest': S('b', 'wall2', 'tooth2', 'stair'), 'x_pot': S('b', 'pot', 'earth', 'plant')}, **K, bones="""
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
