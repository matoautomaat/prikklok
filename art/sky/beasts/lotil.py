"""ECHO ISLES - Lotil, the little turtle under a lotus leaf with a bud, and Vijveron, the old one who carries a walled pond with a lotus.
Made here from nothing, like kwaki.py: how that works is on top of _raw.py, the bones on top of kit.py."""
from _raw import cKDTree, make, np, part, raw, smooth, turned, unit
def tiles(step, seed, width, where=None, squash=(1, 1, 1)):
    """Scales: thin lines between cells that lie a little irregular; 1 on a line."""
    R = np.random.default_rng(seed); g = np.stack(np.meshgrid(*[np.arange(-1, 1.01, step)]*3, indexing='ij'), -1).reshape(-1, 3); T = cKDTree(g+R.uniform(-.30, .30, g.shape)*step)
    def f(p, n, q): d, _ = T.query(p*np.array(squash), 2); return (1-smooth(d[:, 1]-d[:, 0], width*.4, width))*(1 if where is None else where(p, n))
    return f
def blot(at, r): return lambda p, n=None, q=None: 1-smooth(np.linalg.norm((np.abs(p)*[1, 1, 1]-np.array(at))/np.array(r), axis=1), .3, 1.15)
def lock(b, root, way, curl, r, skin='gold', name='mane'):
    """One lock of the golden mane: thick in the middle, a curl at the end, a point; both sides."""
    root, way, curl = (np.array(x, float) for x in (root, way, curl)); W = [root, root+way*.36-curl*.16, root+way*.72+curl*.18, root+way+curl]
    for m in (1, -1): b.tube(name, [p*[m, 1, 1] for p in W], [r*.62, r, r*.66, r*.05], skin, 7, 3, flat=.6)
def claws(b, at, r, fan=.052, n=4, back=.012):
    """Round nails in a row at the front of a foot."""
    for i in range(n): x = (i/(n-1)-.5)*2; b.ball((at[0]+x*fan, at[1], at[2]-back*x*x), (r*.98, r*1.05, r*1.45), 'nail', .004, both=True)
def clothes(b):
    b.skin('gold', '#EBB04A', deep='#A5602A', light='#FFE9A2', brush=.16, grain=34, shade=.7, edge=.8); b.skin('petal', '#F8B9C6', deep='#D9698D', light='#FFF6F2', brush=.05, shade=.38); b.skin('sepal', '#8FBF5A', deep='#3F7A3E', light='#DDEFA0', brush=.06)
    b.skin('stalk', '#5E9A3C', deep='#2F6A38', light='#C5E07E'); b.skin('heart', '#EFCB4E', light='#FFF3AE')
def bud(b, at, up, h, r, name='bud'):
    """A closed lotus flower: a drop of petals round each other, green leaves under it."""
    up = unit(np.array(up, float)); prof = [(0, 0), (r*.62, h*.10), (r*.98, h*.34), (r*.86, h*.60), (r*.42, h*.86), (0, h)]; b.lathe(name, prof, 'petal', at, up, n=14, more=3, wave=lambda w, t: 1+.07*np.cos(w*2*np.pi*5)*np.sin(np.pi*min(1, t*1.05)))
    b.lathe(name+'_low', [(0, -h*.03), (r*.72, h*.06), (r*1.06, h*.27), (r*.99, h*.33)], 'sepal', at, up, n=15, more=2, wave=lambda w, t: 1+.06*np.cos(w*2*np.pi*3)*t)
    b.patch(lambda p, n, q: smooth(q[:, 1]+.10*np.abs(np.sin(q[:, 0]*np.pi*5)), .55, .95), '#E6708E', on=name, much=.65); b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 0]*5+.5) % 1-.5), .02, .07))*smooth(q[:, 1], .25, .5), '#C9557E', on=name, much=.6)
def veins(n, off=0):
    """Veins of a lotus leaf: straight from the middle, then each goes on in two."""
    def f(p, no, q):
        a, v = q[:, 0]*n+off, q[:, 1]; d = np.abs((a+.5) % 1-.5)*v/n*6.28; s = smooth(v, .46, .9)*.24; e = np.minimum(np.abs((a+.5+s) % 1-.5), np.abs((a+.5-s) % 1-.5))*v/n*6.28
        return (1-smooth(np.where(v < .47, d, e), .008, .019-.007*v))*smooth(v, .04, .09)*(1-smooth(v, .88, .97))
    return f
# ---------------------------------------------------------------- young: a leaf like a coat, a round head, a bud on a stalk
def young(b):
    clothes(b); b.skin('sand', '#EFCB8E', deep='#B97C4B', light='#FFF3CC', brush=.07, grain=18, shade=.72); b.skin('cream', '#F9E8BF', deep='#D3A06F', light='#FFFBE6', brush=.05, shade=.6); b.skin('nail', '#F6E0B2', deep='#A9713F', light='#FFFBE8', shade=.7)
    b.skin('leaf', '#74B84A', deep='#2C7741', light='#CDEB86', brush=.11, grain=12, shade=.5, edge=.7); b.skin('under', '#3E8146', deep='#1D5236', light='#8FC466', brush=.08); b.skin('shell', '#2F7046', deep='#174332', light='#69A95A', brush=.08, grain=16); b.skin('belly', '#C9C878', deep='#7B8748', light='#F1EFB4', brush=.07)
    b.ball((0, .215, -.09), (.245, .125, .325), 'shell'); b.ball((0, .155, -.075), (.225, .085, .30), 'belly', .02)
    b.limb([(0, .20, .15), (0, .27, .27), (0, .38, .335)], [.125, .115, .12], 'cream', .05); b.ball((0, .19, .13), (.17, .10, .13), 'sand', .05)
    b.ball((0, .505, .385), (.222, .205, .205), 'sand', .07); b.ball((0, .435, .435), (.196, .130, .178), 'cream', .06); b.ball((0, .455, .545), (.105, .078, .082), 'cream', .06); b.ball((.115, .425, .465), (.092, .078, .095), 'cream', .05, both=True)
    b.eye((.070, .512, .484), .117, (.60, .02, 1), iris='#CF7622', size=.86, dot=.62, ring='#4A2210')
    b.limb([(.185, .20, .115), (.235, .125, .145), (.245, .06, .165)], [.098, .090, .082], 'sand', .045, both=True); claws(b, (.247, .022, .243), .0205)
    b.limb([(.175, .17, -.315), (.225, .11, -.335), (.235, .055, -.335)], [.092, .084, .076], 'sand', .045, both=True); claws(b, (.237, .021, -.262), .0190, .048)
    b.limb([(0, .165, -.36), (0, .135, -.46), (0, .145, -.545), (0, .20, -.61)], [.062, .044, .027, .009], 'sand', .04)
    # face
    b.line([(.115, .462, .52), (.085, .438, .57), (.04, .432, .61), (0, .440, .62), (-.04, .432, .61), (-.085, .438, .57), (-.115, .462, .52)], .0095, '#6E3420'); b.line([(.030, .508, .60), (.036, .500, .60)], .0085, '#7A4326', both=True, fade=False)
    b.patch(blot((.170, .418, .500), (.066, .044, .075)), '#F07E62', on='flesh', much=.82)
    crown = lambda p, n: smooth(p[:, 1]+(p[:, 2]-.4)*-.22, .565, .64)*(p[:, 1] > .45)
    b.spots('sand', 30, .034, '#D69B55', 3, lambda p, n: (p[:, 1] > .585-(.42-p[:, 2])*.55) & (p[:, 1] > .42) & (p[:, 2] < .53), soft=.25, much=.75); b.spots('sand', 44, .024, '#D8A160', 8, lambda p, n: (p[:, 1] < .27) & (np.abs(p[:, 0]) > .12) & (p[:, 1] > .06), soft=.25, much=.62)
    # mane: three locks behind each cheek, two under the chin side
    b.ball((.150, .370, .325), (.050, .105, .055), 'gold', .03, both=True)
    for q, w, c, k in (((.158, .465, .310), (.045, .050, -.135), (.012, .060, .000), .034), ((.172, .415, .318), (.066, .012, -.160), (.006, .062, -.018), .041), ((.172, .360, .328), (.064, -.040, -.150), (.012, .052, -.030), .042), ((.155, .310, .340), (.044, -.090, -.105), (.016, .034, -.036), .039), ((.118, .280, .356), (.012, -.125, -.050), (.022, .012, -.034), .034), ((.070, .262, .375), (-.010, -.105, -.015), (.012, -.004, -.026), .028)): lock(b, q, w, c, k)
    # the leaf, soft as cloth, its edge up behind
    def leaf(u, v):
        a = u*2*np.pi; s, c = np.sin(a), np.cos(a); w = 1+.035*np.sin(5*a+.6)*v**3; back = smooth(np.array(-c), .45, 1)*1.; x, z = .345*v*s*w, .430*v*c*w; y = .580-.345*v**2.35-.030*np.exp(-(v/.10)**2)+v**7*(.030*np.sin(5*a+1.1)+.018*np.sin(8*a))+.105*back*v**9+.03*smooth(np.array(c), .7, 1)*v**6; k = 1+.05*v**10; return np.array([x*k, y, -.105+z*k])
    b.sheet('leaf', leaf, 48, 14, .024, 'leaf', round_=True, under='under'); b.patch(veins(9, .5), '#CBE78C', on='leaf', much=.8); b.patch(lambda p, n, q: smooth(q[:, 1], .93, .99), '#C3E27A', on='leaf', much=.75); b.patch(lambda p, n, q: (1-smooth(q[:, 1], .02, .16)), '#A9D86A', on='leaf', much=.6)
    b.tube('stalk', [(0, .535, -.105), (.004, .62, -.108), (-.004, .70, -.10), (.002, .765, -.09)], [.019, .0155, .0145, .018], 'stalk', 9, 3); bud(b, (.002, .755, -.09), (.03, 1, .08), .155, .066)
# ---------------------------------------------------------------- grown: a pond in a wall of stones, a lotus, an old kind face
A, B, Z0 = .400, .475, -.10
def oval(p): return np.hypot(p[:, 0]/A, (p[:, 2]-Z0)/B)
def stone(b, name, w, y, l, h, t, out, tip, seed, skin='rock'):
    """A stone of the wall at the way round w: length, height, thickness; its edges round, no two the same."""
    R = np.random.default_rng(seed); at = np.array([np.sin(w)*A*out, y, Z0+np.cos(w)*B*out]); n = unit(np.array([np.sin(w)/A, 0, np.cos(w)/B])); s = np.cross([0, 1, 0], n); k = np.radians(tip); u = np.array([0, 1, 0])*np.cos(k)-n*np.sin(k); d = np.cross(s, u); g = [-1, -.72, .72, 1]; V, F, Q, at_ = [], [], [], {}
    c = R.uniform(-.13, .13, (8, 3))
    def add(i, j, m):
        if (i, j, m) not in at_:
            p = np.array([g[i], g[j], g[m]]); q = p/max(1, (np.abs(p)**5).sum()**(1/5))*1.0; o = sum(c[e]*np.prod([(1+(1 if e >> a & 1 else -1)*q[a])/2 for a in range(3)]) for e in range(8)); q = q+o; at_[(i, j, m)] = len(V); V.append(at+s*q[0]*l/2+u*q[1]*h/2+d*q[2]*t/2); Q.append((R.random()*0+seed/97 % 1, (q[1]+1)/2))
        return at_[(i, j, m)]
    for ax in range(3):
        for e in (0, 3):
            if ax == 2 and e == 0 or ax == 1 and e == 0: continue                        # behind and below nobody looks
            for i in range(3):
                for j in range(3): f = lambda a, c_: (lambda x: (x.insert(ax, e), add(*x))[1])([a, c_]); F += [[f(i, j), f(i+1, j), f(i+1, j+1)], [f(i, j), f(i+1, j+1), f(i, j+1)]]
    V, F = np.array(V), np.array(F); cr = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); flip = ((V[F].mean(1)-at)*cr).sum(1) < 0; F[flip] = F[flip][:, ::-1]; b.piece(name, V, F, Q, skin, turn=False)
def pad(b, x, z, r, y, turn, seed):
    """A lotus leaf that floats: round, with a slit, its edge a little up."""
    f = lambda u, v: np.array([x+r*v*np.sin(turn+.16+u*(2*np.pi-.32)), y+.012+.014*v**4+.007*v**3*np.sin(u*12+seed), z+r*v*np.cos(turn+.16+u*(2*np.pi-.32))]); b.sheet('pad', f, 16, 3, .010, 'pad')
def grown(b):
    clothes(b); b.skin('hide', '#96836E', deep='#524140', light='#D2C2A2', brush=.13, grain=22, shade=.75, edge=.75); b.skin('face', '#C6B08A', deep='#7E614C', light='#F3E6C2', brush=.09, grain=20, shade=.65); b.skin('nail', '#D9C39A', deep='#7A5B42', light='#FFF6DA', shade=.7)
    b.skin('rock', '#8B8980', deep='#4A4B50', light='#CDC6B2', brush=.26, grain=18, edge=.5, shade=.8); b.skin('mossrock', '#6D745A', deep='#333E36', light='#A9AE84', brush=.24, grain=18, edge=.5); b.skin('mortar', '#4F6B40', deep='#26382C', light='#93B060', brush=.16, grain=30); b.skin('shell', '#6F7A4A', deep='#37442F', light='#B9BB7A', brush=.13, grain=14); b.skin('pond', '#38A9A2', deep='#15656E', light='#B8F2E0', brush=.06, grain=8, shade=.3, edge=.3); b.skin('pad', '#7CBB48', deep='#2F7540', light='#D3EC8A', brush=.10, grain=14, shade=.45)
    b.ball((0, .235, Z0), (.345, .135, .425), 'shell'); b.ball((0, .165, Z0+.01), (.29, .085, .37), 'shell', .03)
    b.limb([(0, .235, .22), (0, .275, .36), (0, .330, .46)], [.160, .150, .15], 'hide', .06)
    b.ball((0, .395, .525), (.200, .165, .190), 'hide', .07); b.ball((0, .340, .570), (.184, .108, .172), 'face', .05); b.ball((0, .378, .682), (.118, .088, .090), 'face', .06); b.ball((0, .428, .668), (.092, .062, .090), 'hide', .05)
    b.eye((.092, .428, .594), .106, (.66, .0, 1), iris='#DE8626', size=.80, dot=.54, high=.08, white='#FBF1D2', ring='#5A2A14')
    b.ball((.138, .498, .600), (.078, .042, .080), 'hide', .012, turn=(0, 28, -19), both=True)
    b.limb([(.27, .25, .17), (.345, .165, .215), (.36, .075, .235)], [.128, .118, .102], 'hide', .05, both=True); claws(b, (.362, .028, .334), .0275, .070, back=.018)
    b.limb([(.255, .22, -.40), (.325, .145, -.445), (.345, .07, -.445)], [.118, .108, .094], 'hide', .05, both=True); claws(b, (.347, .026, -.354), .0255, .064, back=.018)
    b.limb([(0, .20, -.47), (0, .165, -.58), (0, .165, -.68), (0, .225, -.765)], [.085, .062, .040, .012], 'hide', .05)
    b.line([(.176, .398, .600), (.145, .355, .665), (.070, .335, .735), (0, .348, .765), (-.070, .335, .735), (-.145, .355, .665), (-.176, .398, .600)], .0105, '#4A2C22'); b.line([(.032, .425, .750), (.040, .416, .750)], .009, '#4A2C22', both=True, fade=False)
    b.patch(blot((.168, .366, .62), (.055, .038, .065)), '#E08A66', on='flesh', much=.5)
    legs = lambda p, n: ((np.abs(p[:, 0]) > .22) & (p[:, 1] < .30) & (p[:, 1] > .055)) | (p[:, 2] < -.52); b.patch(tiles(.052, 4, .009, legs), '#5E4B3E', on='flesh', much=.45); b.patch(tiles(.050, 9, .008, lambda p, n: (p[:, 2] > .36)*smooth(p[:, 1]+(p[:, 2]-.6)*-.35, .47, .51)*(p[:, 1] > .4)), '#64503F', on='flesh', much=.4)
    b.patch(lambda p, n, q: (1-smooth(np.abs((np.arctan2(p[:, 0]/A, (p[:, 2]-Z0)/B)/(2*np.pi)*13+.5) % 1-.5), .015, .05))*(oval(p) < .90)*(np.abs(p[:, 0]) > .0)*(p[:, 1] > .13)*(p[:, 1] < .30)*(p[:, 2] < .24)*(oval(p) > .5), '#3E4A2E', on='flesh', much=.55)
    # beard and mane
    b.ball((.172, .385, .470), (.050, .125, .060), 'gold', .03, both=True); b.ball((0, .268, .600), (.125, .062, .085), 'gold', .03)
    for q, w, c, k in (((.165, .495, .455), (.040, .070, -.125), (.012, .060, .002), .036), ((.186, .450, .462), (.060, .034, -.160), (.010, .066, -.014), .043), ((.192, .392, .470), (.066, -.018, -.165), (.012, .062, -.026), .046), ((.186, .332, .482), (.058, -.070, -.150), (.018, .050, -.036), .046), ((.166, .284, .505), (.036, -.118, -.110), (.026, .032, -.036), .044),
                       ((.135, .262, .550), (.006, -.140, -.060), (.032, .010, -.026), .042), ((.095, .250, .600), (-.014, -.150, -.022), (.030, -.004, -.022), .040), ((.052, .248, .635), (-.022, -.170, -.010), (.016, -.022, -.024), .039), ((.018, .246, .650), (-.012, -.205, -.004), (-.006, -.030, -.034), .036)): lock(b, q, w, c, k)
    # the wall: a mossy core, stones in two rows, the pond in it
    wave = lambda w, t: 1/np.hypot(np.cos(2*np.pi*w)/A, np.sin(2*np.pi*w)/B)
    b.lathe('core', [(.80, .20), (.93, .27), (.985, .37), (.99, .435), (.93, .452), (.83, .440), (.815, .395), (.80, .37)], 'mortar', (0, 0, Z0), n=44, more=2, wave=wave)
    y = .412; b.sheet('pond', lambda u, v: np.array([.83*A*v*np.sin(2*np.pi*u), y+.003*np.sin(v*20)*(1-v), Z0+.83*B*v*np.cos(2*np.pi*u)]), 32, 6, .006, 'pond', round_=True)
    R = np.random.default_rng(6); w = 0; cuts = np.cumsum(R.uniform(.68, 1.35, 15)); cuts = cuts/cuts[-1]*2*np.pi
    size = lambda a, c, o: np.hypot((np.sin(c)-np.sin(a))*A*o, (np.cos(c)-np.cos(a))*B*o)
    for i, (a, c) in enumerate(zip(np.r_[0, cuts[:-1]], cuts)): stone(b, 'wall', (a+c)/2, .425+R.uniform(-.006, .008), size(a, c, .97)*1.03, .116+R.uniform(-.010, .014), .135, .955, 8+R.uniform(-4, 4), i+1)
    cuts = np.cumsum(R.uniform(.68, 1.35, 16)); cuts = cuts/cuts[-1]*2*np.pi+.12
    for i, (a, c) in enumerate(zip(np.r_[.12, cuts[:-1]], cuts)): stone(b, 'low', (a+c)/2, .318+R.uniform(-.005, .005), size(a, c, .97)*1.03, .112, .11, .945, -14+R.uniform(-4, 4), i+31, 'mossrock')
    b.patch(lambda p, n, q: smooth(np.sin(q[:, 0]*61), .2, .9), '#8F9A93', on='wall', much=.55); b.patch(lambda p, n, q: smooth(np.sin(q[:, 0]*133), .3, .9), '#C2B79C', on='wall', much=.5); b.patch(lambda p, n, q: (1-smooth(q[:, 1], .05, .42)), '#74895A', on='wall', much=.55); b.patch(lambda p, n, q: smooth(np.sin(q[:, 0]*61), .1, .9), '#94987C', on='low', much=.6)
    ring = lambda x, z, k: (lambda d: (1-smooth(np.abs((d/k) % 1-.5)*k, .002, .006))*(1-smooth(d, .05, .12)))
    b.patch(lambda p, n, q: smooth(q[:, 1], .70, 1), '#1E7F84', on='pond', much=.75); b.patch(lambda p, n, q: (lambda d: (np.exp(-((d-.055)/.006)**2)+.8*np.exp(-((d-.090)/.006)**2)+.5*np.exp(-((d-.13)/.007)**2)))(np.hypot(p[:, 0]-.0, p[:, 2]-Z0+.02)), '#CFF6E8', on='pond', much=.7)
    for x, z, t, c in ((.16, .10, .8, '#F07A4A'), (-.17, -.02, 2.4, '#F6E9D0')):           # two fish deep down
        k, s = np.cos(t), np.sin(t); b.patch(lambda p, n, q, x=x, z=z, k=k, s=s: (lambda a, e: np.maximum(1-smooth(np.hypot(a/.050, e/.017), .7, 1.05), (1-smooth(np.hypot((a+.058)/.022, e/.018), .6, 1.05))))(k*(p[:, 0]-x)+s*(p[:, 2]-Z0-z), -s*(p[:, 0]-x)+k*(p[:, 2]-Z0-z)), c, on='pond', much=.8)
    for x, z, r, t, i in ((.185, -.045, .092, .7, 1), (-.115, .215, .080, 3.4, 2), (.115, .250, .066, 5.2, 3), (-.215, -.085, .072, 1.6, 4), (.085, -.275, .088, 2.6, 5), (-.10, -.295, .055, 4.3, 6)): pad(b, x, Z0+z, r, y, t, i)
    b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 0]*8+.5) % 1-.5)*q[:, 1], .02, .06))*smooth(q[:, 1], .1, .2)*(1-smooth(q[:, 1], .8, .95)), '#C3E27A', on='pad', much=.65); b.patch(lambda p, n, q: smooth(q[:, 1], .88, .99), '#BFE07A', on='pad', much=.6)
    b.tube('lotus_stalk', [(0, .40, Z0-.02), (.004, .47, Z0-.022), (0, .525, Z0-.015)], [.020, .017, .022], 'stalk', 9, 2); b.petals('lotus', (0, .515, Z0-.015), (0, 1, .12), .205, 'petal', ((9, 2, 1), (8, 27, .94), (6, 50, .78)), wide=.36, cup=.42, heart='heart'); b.patch(lambda p, n, q: smooth(q[:, 1], .60, 1), '#EE7F9C', on='lotus', much=.6); b.patch(lambda p, n, q: 1-smooth(q[:, 1], .05, .35), '#FBE6CF', on='lotus', much=.6)
    x, z = .085, Z0-.275; b.tube('bud_stalk', [(x, .41, z), (x+.012, .52, z-.004), (x+.004, .60, z), (x+.010, .665, z+.006)], [.015, .012, .0115, .014], 'stalk', 8, 3); bud(b, (x+.010, .655, z+.006), (.05, 1, .06), .125, .052)
raw('lotil_a', young); raw('lotil_b', grown)
make('lotil',
  a=dict(tall=.80, mid=-.05, near=5400, shine=lambda p, c: .30*part('lotil_a', 'leaf')(p, c)+.14*part('lotil_a', 'flesh')(p, c), stiff={'spine': part('lotil_a', 'leaf'), 'x_bud': part('lotil_a', 'stalk', 'bud', 'bud_low')}, eye=(0, 0, 0), fat={'spine': 1.3, 'head': 1.3}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .20 -.28
    spine hips   0 .22 -.10
    chest spine  0 .21 .08
    x_bud spine  0 .54 -.105   > 0 .90 -.09
    neck  chest  0 .25 .22
    head  neck   0 .40 .34     > 0 .47 .60
    tail1 hips   0 .16 -.40
    tail2 tail1  0 .14 -.50    > 0 .20 -.61
    fl1 chest .185 .20 .115
    fl2 fl1   .235 .125 .145
    fl3 fl2   .245 .045 .175   > .252 .024 .272
    hl1 hips  .175 .17 -.315
    hl2 hl1   .225 .11 -.335
    hl3 hl2   .235 .042 -.325  > .245 .022 -.232'''),
  b=dict(tall=1.36, mid=-.08, near=6900, quality=78, shine=lambda p, c: .9*part('lotil_b', 'pond')(p, c)+.25*part('lotil_b', 'pad')(p, c)+.1*part('lotil_b', 'flesh')(p, c), stiff={'spine': part('lotil_b', 'wall', 'low', 'core', 'pond', 'pad'), 'x_lotus': part('lotil_b', 'lotus', 'lotus_heart', 'lotus_stalk'), 'x_bud': part('lotil_b', 'bud', 'bud_low', 'bud_stalk')}, eye=(0, 0, 0), fat={'spine': 1.4, 'head': 1.2}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .24 -.36
    spine hips   0 .26 -.12
    chest spine  0 .25 .12
    x_lotus spine 0 .41 -.12   > 0 .62 -.11
    x_bud spine  .085 .41 -.375 > .095 .78 -.37
    neck  chest  0 .27 .32
    head  neck   0 .34 .46     > 0 .37 .72
    tail1 hips   0 .19 -.51
    tail2 tail1  0 .16 -.63    > 0 .225 -.765
    fl1 chest .27 .25 .17
    fl2 fl1   .345 .165 .215
    fl3 fl2   .36 .055 .25     > .372 .030 .372
    hl1 hips  .255 .22 -.40
    hl2 hl1   .325 .145 -.445
    hl3 hl2   .345 .052 -.43   > .358 .028 -.312'''))
