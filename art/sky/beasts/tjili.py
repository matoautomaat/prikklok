"""ECHO ISLES - Tjili, a cockatoo chick in a fat lantern pepper with a crest of chillies, and Pepertoe, a slim dancer with a fan of seven
chillies on his head and a string of dried ones for a tail. Made here from nothing, like kwaki.py: see _raw.py and kit.py."""
from _raw import hang, kit, make, noise, np, part, path, raw, smooth, unit
def colours(b):
    b.skin('cream', '#FFF0D2', deep='#D9A878', light='#FFFFF4', brush=.06, grain=26, shade=.55); b.skin('red', '#DB3522', deep='#8E1A1C', light='#FF9A66', brush=.07, grain=16, shade=.7, edge=.9); b.skin('pod', '#D62E1E', deep='#8A161B', light='#FF8A5A', brush=.05, grain=20, shade=.6, edge=1); b.skin('dry', '#A3231D', deep='#5A1018', light='#E8663F', brush=.12, grain=30, shade=.6, edge=1)
    b.skin('green', '#5E9A3C', deep='#2C5A2A', light='#B9E07A', brush=.10, grain=18, shade=.6, edge=.8); b.skin('leaf', '#69A646', deep='#2F6432', light='#CFE98E', brush=.08, grain=16, shade=.55); b.skin('under', '#8DBE5C', deep='#457A38', light='#DDF0A0', brush=.06, shade=.5); b.skin('orange', '#F08A35', deep='#B4431F', light='#FFD07E', brush=.08, shade=.55)
    b.skin('beak', '#5A3326', deep='#2C1816', light='#B07A58', brush=.05, shade=.5, edge=1); b.skin('foot', '#8A7440', deep='#4E3E26', light='#CDB878', brush=.08, shade=.6); b.skin('straw', '#C9A24F', deep='#80602A', light='#F6DE96', brush=.12, shade=.55)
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
def chilli(b, name, at, to, r, bend=(0, 0, 0), skin='pod', cap=True, fine=False, n=8, more=2, fat=(.62, 1, .92, .62, .10)):
    """A pepper from its stem to its point; bend = how far the middle hangs out."""
    at, to, bend = (np.array(x, float) for x in (at, to, bend)); L = np.linalg.norm(to-at); d = unit(to-at); P = [at+(to-at)*t+bend*np.sin(t*np.pi)*L+unit(to-at+1e-9)*0 for t in (0, .22, .5, .78, 1)]
    b.tube(name, P, [r*k for k in fat], skin, n, more, fine=fine)
    if cap: e = unit(P[1]-P[0]); b.lathe(name+'_cap', [(0, -r*.95), (r*.20, -r*.90), (r*.24, -r*.45), (r*.80, -r*.20), (r*.92, r*.28), (r*.70, r*.30), (0, r*.10)], 'green', at, e, n=max(6, n-1), more=1, wave=lambda w, t: 1+.10*np.cos(w*2*np.pi*5), fine=fine)
def peppers(b, *on): b.patch(lambda p, n, q: smooth(q[:, 1], .62, 1), '#8E1A1C', on=on, much=.55); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 1]-.32), .10, .30))*smooth(n[:, 1], .1, .8), '#FF8A5A', on=on, much=.45)
def blade(b, name, at, to, up, wide, skin, curl=0, cup=.25, thick=.013, nu=4, nv=6, tip=.62, fine=False, under=None, start=.25):
    """A leaf for a feather, from its root to its point; `up` is the side it shows."""
    at, to = np.array(at, float), np.array(to, float); L = np.linalg.norm(to-at); d = (to-at)/L; u_ = np.array(up, float); u_ = unit(u_-d*(u_ @ d)); s = np.cross(d, u_)
    f = lambda u, v: at+d*L*v+u_*(curl*L*v*v-cup*wide*(2*u-1)**2)+s*(2*u-1)*wide*np.sin(np.pi*min(1, start+(1-start)*v)**(1/tip*.62))**.75*(1 if v < .99 else .2); b.sheet(name, f, nu, nv, thick, skin, fine=fine, under=under)
def veins(b, on, colour, edge=None, k=5):
    b.patch(lambda p, n, q: np.maximum(1-smooth(np.abs(q[:, 0]-.5), .025, .07), .75*(1-smooth(np.abs((q[:, 1]*k-np.abs(q[:, 0]-.5)*2.2) % 1-.5), .05, .13))*smooth(q[:, 1], .08, .2))*(1-smooth(q[:, 1], .84, .96)), colour, on=on, much=.65)
    if edge: b.patch(lambda p, n, q: smooth(q[:, 1], .60, .98), edge, on=on, much=.8)
def claw(b, at, r, long, back=.6, fan=30):
    """A thin foot: three toes to the front and one behind."""
    x, y, z = at; b.toes((x, y+.004, z), (x+.010, y-.006, z+long), r, 'foot', n=3, fan=fan, tip=1.1, flat=.9); b.limb([(x, y+.004, z), (x-.004, y-.006, z-long*back)], [r, r*.95], 'foot', .01, both=True, flat=.9)
blush = lambda b, at, r, c='#F27A4A', k=.6: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .45, 1.1), c, on='flesh', much=k)
D = np.pi/180
# ---------------------------------------------------------------- young: a pepper with a head
def young(b):
    colours(b); Y = .15; lobe = lambda w, t: .87+.13*np.abs(np.sin(6*np.pi*w))**.65
    b.lathe('pepper', [(0, .035), (.045, .022), (.095, .0), (.150, .012), (.205, .070), (.248, .165), (.268, .275), (.262, .370), (.225, .440), (.160, .478), (.080, .490), (0, .485)], 'red', (0, Y, 0), n=60, more=3, wave=lobe)
    b.patch(lambda p, n, q: 1-smooth(np.abs(np.sin(6*np.pi*q[:, 0])), .06, .34), '#8E1A1C', on='pepper', much=.72); b.patch(lambda p, n, q: smooth(np.abs(np.sin(6*np.pi*q[:, 0])), .80, .98)*smooth(q[:, 1], .50, .66)*(1-smooth(q[:, 1], .74, .84)), '#FF9A68', on='pepper', much=.6); b.patch(lambda p, n, q: 1-smooth(p[:, 1], Y, Y+.14), '#A81F1C', on='pepper', much=.5)
    b.ball((0, .760, .025), (.200, .185, .190), 'cream'); b.ball((.085, .715, .105), (.112, .095, .100), 'cream', .05, both=True); b.limb([(0, .60, .0), (0, .70, .01)], [.13, .15], 'cream', .05)
    b.eye((.102, .775, .128), .083, (.55, .04, 1), iris='#EDA62A', ring='#5A2A12', pupil='#22120E', size=.88, dot=.54); blush(b, (.150, .706, .150), (.045, .036, .060))
    hook(b, 'beak', [(.735, .185, .052, .050, 0), (.738, .235, .050, .046, 18), (.716, .272, .038, .034, 48), (.682, .284, .021, .020, 80), (.655, .276, .006, .006, 95)]); hook(b, 'low', [(.680, .180, .036, .022, 0), (.676, .222, .030, .018, -10), (.680, .248, .014, .010, -25)])
    for i in range(6):                                                     # the green star of the stem: his collar
        w = (i+.5)/6*2*np.pi; o = np.array([np.sin(w), 0, np.cos(w)]); f = lambda u, v, o=o: (lambda r, h, x: np.array([0, h, 0])+o*r+np.cross([0, 1, 0], o)*x)(.125+.155*np.sin(v*1.35), .650+.030*np.sin(v*3)-.125*v**2.0, (2*u-1)*(.082*(1-v**1.6)+.006)*(1+.25*np.sin(v*np.pi)))
        b.sheet('collar', f, 6, 7, .026, 'green')
    b.lathe('collar', [(.10, -.02), (.150, -.012), (.158, .010), (.135, .026), (.10, .02)], 'green', (0, .648, .0), n=24, more=1, wave=lambda w, t: 1+.03*np.cos(w*12*np.pi)); b.patch(lambda p, n, q: (1-smooth(np.abs(q[:, 0]-.5), .03, .09))*(1-smooth(q[:, 1], .8, .95)), '#A9D66A', on='collar', much=.6); b.patch(lambda p, n, q: smooth(q[:, 1], .75, 1), '#3F7A34', on='collar', much=.5)
    chilli(b, 'crest_m', (0, .925, .030), (0, 1.135, -.075), .043, (0, .06, .16), n=9); chilli(b, 'crest_l', (.075, .912, .005), (.200, 1.035, -.120), .039, (.05, .12, .10), n=9); chilli(b, 'crest_r', (-.075, .912, .005), (-.200, 1.035, -.120), .039, (-.05, .12, .10), n=9); peppers(b, 'crest_m', 'crest_l', 'crest_r')
    for s in (1, -1):
        nm = 'wing_l' if s > 0 else 'wing_r'
        for row, L, z0, y0 in ((1, .230, .0, -.020), (0, .150, .0, .0)):
            for i in range(3): a = (-14+i*25)*D; r = np.array([.243+.010*(1-row)+.004*i, .545+y0, .045-.045*i]); d = np.array([.30-.05*i, -np.cos(a), -np.sin(a)]); blade(b, nm, r*[s, 1, 1], (r+unit(d)*L)*[s, 1, 1], (s, .15, 0), .056 if row else .050, 'leaf', curl=.12, fine=False, under='under')
    veins(b, ['wing_l', 'wing_r'], '#CFE39A')
    for x in (.052, -.052): chilli(b, 'tail', (x, .245, -.205), (x*2.1, .150, -.430), .046, (x*.4, .16, -.05), n=9)
    peppers(b, 'tail')
    b.limb([(.085, .215, -.005), (.092, .11, -.012), (.094, .030, .0)], [.030, .0185, .0195], 'foot', .01, both=True); claw(b, (.094, .024, .0), .0175, .125)
# ---------------------------------------------------------------- grown
CORD = [(0, .345, -.120), (0, .315, -.205), (0, .245, -.270), (0, .160, -.315), (0, .085, -.355), (0, .045, -.400)]
def grown(b):
    colours(b)
    b.limb([(0, .335, -.060), (0, .42, -.020), (0, .50, .010), (0, .57, .020)], [.092, .118, .122, .098], 'red', .05); b.ball((0, .475, .055), (.098, .125, .092), 'cream', .03); b.limb([(0, .55, .035), (0, .64, .045), (0, .70, .055)], [.085, .070, .078], 'cream', .05); b.limb([(0, .33, -.08), (0, .325, -.14)], [.070, .035], 'red', .04)
    b.ball((0, .715, .060), (.103, .095, .105), 'cream', .05); b.ball((.045, .695, .105), (.055, .050, .055), 'cream', .03, both=True); b.limb([(.018, .765, .148), (.060, .772, .125), (.098, .765, .062)], [.012, .018, .012], 'cream', .015, both=True)
    b.eye((.060, .724, .108), .048, (.72, .0, 1), iris='#EDA62A', ring='#5A2A12', pupil='#22120E', size=.88, dot=.50); blush(b, (.090, .686, .100), (.030, .025, .040))
    hook(b, 'beak', [(.712, .140, .034, .034, 0), (.714, .180, .033, .032, 18), (.696, .214, .026, .025, 48), (.664, .226, .015, .015, 80), (.636, .218, .004, .004, 95)]); hook(b, 'low', [(.672, .135, .024, .016, 0), (.668, .172, .020, .013, -10), (.670, .194, .009, .007, -25)])
    for i, (a, L, r) in enumerate(((0, .275, .031), (20, .262, .029), (40, .232, .027), (60, .190, .025))):   # the fan
        for s in ((1, -1) if a else (1,)):
            nm = 'crest_m' if not a else 'crest_l' if s > 0 else 'crest_r'; g = a*D; k = i/3; at = np.array([s*.070*np.sin(g*1.25), .772+.028*np.cos(g*1.4), .075-.070*k]); d = unit(np.array([s*np.sin(g), np.cos(g), -.16-.55*k])); chilli(b, nm, at, at+d*L, r, (s*np.cos(g)*-.10, np.sin(g)*.14, .10), n=8, more=2)
    peppers(b, 'crest_m', 'crest_l', 'crest_r')
    for s in (1, -1):                                                      # wings: green, orange, red pods
        nm = lambda k: k+('_l' if s > 0 else '_r'); S = np.array([.120, .560, .010])
        def feather(name, i, n, L, w, skin, out, y0, z0, a0, a1, **k): a = (a0+(a1-a0)*i/(n-1))*D; r = S+[out, y0-.012*i, z0-.022*i]; d = unit(np.array([.10, -np.cos(a), -np.sin(a)])); blade(b, nm(name), r*[s, 1, 1], (r+d*L)*[s, 1, 1], (s, .10, 0), w, skin, **k)
        for i in range(4):
            a = (10+15*i)*D; r = S+[.006, -.085-.010*i, .000-.024*i]; d = unit(np.array([.07, -np.cos(a), -np.sin(a)])); chilli(b, nm('long'), r*[s, 1, 1], (r+d*(.285-.018*(3-i)))*[s, 1, 1], .0235, (s*.05, -.02, .06), cap=False, n=7, more=2, fat=(.5, .95, 1, .75, .10))
        for i in range(4): feather('mid', i, 4, .195, .036, 'orange', .024, -.045, .012, 6, 52, curl=.06, nu=3, nv=5, thick=.011)
        for i in range(4): feather('top', i, 4, .115, .036, 'leaf', .034, .012, .022, 0, 58, curl=.10, nu=3, nv=5, thick=.011)
        b.ball((.105*s, .560, .005), (.045, .045, .055), 'green', .02)
    peppers(b, 'long_l', 'long_r'); veins(b, ['mid_l', 'mid_r'], '#FFD27A', '#D8401F', 4); veins(b, ['top_l', 'top_r'], '#CFE39A', None, 4)
    P, _, T = path(CORD, 1, 8); b.tube('string', CORD, [.017, .015, .014, .013, .012, .011], 'straw', 7, 4)   # the tail: a string of dried chillies
    for i in range(7):
        j = int(3+i*(len(P)-8)/6.3); p = P[j]; d = unit(P[min(j+1, len(P)-1)]-P[j-1]); L = .150-.011*i; nrm = np.cross([1, 0, 0], d)
        for s in (1, -1): o = unit(np.array([s*.80, 0, 0])+d*.75-nrm*.10*(-1 if i % 2 else 1)); chilli(b, 'string', p+[s*.010, 0, 0], p+o*L, .0265-.0016*i, tuple(d*.16), 'dry', cap=True, n=7, more=1)
    e = P[-1]; b.lathe('string', [(0, -.018), (.020, -.012), (.022, .006), (.012, .018), (0, .018)], 'straw', e, unit(P[-1]-P[-2]), n=9, more=1)
    for x in (-.035, 0, .035): blade(b, 'string', e, e+[x*1.3, -.022, -.105+abs(x)*.4], (0, 1, 0), .017, 'straw', nu=2, nv=3, thick=.009, fine=False)
    b.patch(lambda p, n, q: smooth(q[:, 1], .5, 1)*(p[:, 1] < .3), '#5A1018', on='string', much=.25)
    b.limb([(.062, .345, -.035), (.074, .265, -.012), (.078, .200, -.022)], [.066, .044, .024], 'red', .04, both=True); b.limb([(.078, .215, -.022), (.080, .115, -.030), (.082, .028, -.010)], [.018, .0145, .0155], 'foot', .008, both=True); claw(b, (.082, .022, -.010), .0145, .115)
    for s in (1, -1):
        for i in range(6): w = i/6*2*np.pi; o = np.array([np.sin(w), 0, np.cos(w)]); c = np.array([s*.0785, .208, -.022]); blade(b, 'cuff_l' if s > 0 else 'cuff_r', c+o*.016+[0, .012, 0], c+o*.046+[0, -.036, 0], o+[0, .6, 0], .019, 'green', nu=2, nv=3, thick=.009, curl=-.2)
raw('tjili_a', young, flesh=13000); raw('tjili_b', grown); P_ = lambda f, *w: part('tjili_'+f, *w); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); hang('tjili_b', 'string', ('tail1', .335), ('tail2', .235), ('tail3', .145), ('tail4', .06))
_weights = kit.weights
def weights(sh, B, *a, **k):
    """The middle chilli of the crest goes with both ears, half and half: so it comes up with the others."""
    J, w, W = _weights(sh, B, *a, **k)
    if not sh.name.startswith('tjili'): return J, w, W
    by = {b[0]: i for i, b in enumerate(B)}; m = part(sh.name, 'crest_m', 'crest_m_cap')(sh.P, None) > 0; X = np.zeros((m.sum(), len(B))); X[:, by['ear_l']] = X[:, by['ear_r']] = .5; W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
kit.weights = weights
crest = lambda f: {'ear_l': P_(f, 'crest_l', 'crest_l_cap'), 'ear_r': P_(f, 'crest_r', 'crest_r_cap'), 'head': P_(f, 'beak'), 'jaw': P_(f, 'low')}
make('tjili',
  a=dict(tall=.55, mid=-.02, near=6000, shine=lambda p, c: .85*P_('a', 'pepper', 'crest_l', 'crest_r', 'crest_m', 'tail')(p, c)+.5*P_('a', 'beak', 'low')(p, c)+.2*P_('a', 'collar', 'wing_l', 'wing_r')(p, c), stiff={**crest('a'), 'chest': P_('a', 'pepper', 'collar'), 'tail1': P_('a', 'tail', 'tail_cap'), 'wl1': P_('a', 'wing_l'), 'wr1': P_('a', 'wing_r')}, fat={'head': 1.4}, **K, bones='''
    hips  -      0 .30 .0
    chest hips   0 .42 .0
    neck  chest  0 .63 .0
    head  neck   0 .69 .010    > 0 .76 .16
    jaw   head   0 .690 .175   > 0 .678 .245
    ear_l head   .075 .905 .008 > .200 1.02 -.115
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
    wl1 chest .112 .565 .008   > .15 .40 -.06
    wl2 wl1   .122 .480 -.02   > .15 .25 -.14
    hl1 hips  .062 .335 -.035
    hl2 hl1   .076 .210 -.012
    hl3 hl2   .082 .030 -.010  > .090 .010 .10'''))
