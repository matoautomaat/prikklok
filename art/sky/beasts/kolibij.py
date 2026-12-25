"""ECHO ISLES - Kolibij, a fat bumblebee whose behind is a round coal briquette (fengwomei, "bee-nest coal") with twelve holes that glow,
and Gloeihommel, who has become the whole little tin stove: tray, coal, kettle on top and fire tongs for arms. Made here from nothing,
like kwaki.py: see _raw.py and kit.py. The holes are real: a plate with holes, a wall in each, a glowing heart below."""
import _raw
from _raw import make, np, part, raw, smooth, unit, path
from scipy.spatial import Delaunay
from scipy.interpolate import PchipInterpolator as Pchip
def colours(b, fur, fdeep, flight, face, coal, cdeep, clight):
    b.skin('fur', fur, deep=fdeep, light=flight, brush=.11, grain=30, shade=.6, edge=.8); b.skin('face', face, deep='#B98A5C', light='#FFF9E6', brush=.07, grain=28, shade=.55, edge=.8); b.skin('ruff', '#FBEBC6', deep='#C2925A', light='#FFFDF0', brush=.10, grain=32, shade=.65, edge=1)
    b.skin('band', '#5E4034', deep='#2E1E22', light='#A87A5C', brush=.11, grain=30, shade=.6, edge=.8); b.skin('sock', '#4A3A3A', deep='#241C22', light='#94807A', brush=.07, shade=.6, edge=.9)
    b.skin('coal', coal, deep=cdeep, light=clight, brush=.16, grain=40, shade=.75, edge=1); b.skin('wall', '#8E3A1E', deep='#6A2414', light='#E07A3A', brush=.06, shade=.1, edge=.3); b.skin('ember', '#FF8E2E', deep='#F0661C', light='#FFD98A', brush=.10, grain=50, shade=.05, edge=.6)
    b.skin('wing', '#EFE6D8', deep='#B7A391', light='#FFFFFF', brush=.05, grain=20, shade=.35, edge=.8); b.skin('under', '#E2D3BE', deep='#A58E7A', light='#FBF2E2', brush=.05, grain=20, shade=.35, edge=.7)
def coals(b, C, up, R, n, holes, rh, deep, fine=True):
    """The flat end of a briquette, lying in C, looking to `up`, with holes (x, y) in it: the plate, the wall of each hole, the fire in it."""
    up = unit(np.array(up, float)); a = unit(np.cross(up, [0.02, 0.05, 1])); s = np.cross(a, up); C = np.array(C, float); H = np.array(holes, float); w = np.arange(n)/n*2*np.pi; k = 12; t = np.arange(k)/k*2*np.pi
    at = lambda q, h=0.: C+np.outer(np.atleast_2d(q)[:, 0], a)+np.outer(np.atleast_2d(q)[:, 1], s)+up*h; rim = np.c_[np.cos(w), np.sin(w)]*R; rings = np.concatenate([h+np.c_[np.cos(t), np.sin(t)]*rh*1.13 for h in H]); g = R/5.2
    fill = np.array([(x*g+(y % 2)*g/2, y*g*.87) for x in range(-7, 8) for y in range(-7, 8)]); fill = fill[(np.hypot(*fill.T) < R*.90) & (np.linalg.norm(fill[:, None]-H, axis=2).min(1) > rh*1.65)]; P = np.r_[rim, rings, fill]
    F = Delaunay(P).simplices; c = P[F].mean(1); F = F[np.linalg.norm(c[:, None]-H, axis=2).min(1) > rh*1.02]; V = at(P); q = P/R; x = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]) @ up; F = np.where(x[:, None] < 0, F[:, ::-1], F)
    b.piece('plate', V, F, q, 'coal', turn=False)
    for h in H:
        c = np.c_[np.cos(t), np.sin(t)]; L = [at(h+c*rh*1.13), at(h+c*rh, -.007), at(h+c*rh*.95, -deep)]; V = np.concatenate(L); F = []
        for j in range(2):
            for i in range(k): p, q = j*k+i, j*k+(i+1) % k; F += [[p, q, p+k], [q, q+k, p+k]]
        F = np.array(F); m = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); mid = at(h)[0]-V[F].mean(1); mid = mid-np.outer(mid @ up, up); F = np.where(((m*mid).sum(1) < 0)[:, None], F[:, ::-1], F); b.piece('wall', V, F, np.c_[np.tile(t/6.29, 3), np.repeat([0, .3, 1], k)], 'wall', turn=False, fine=fine)
        V = np.r_[at(h, -deep*.80), L[2]]; F = np.array([[0, 1+i, 1+(i+1) % k] for i in range(k)]); m = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]) @ up; b.piece('ember', V, np.where(m[:, None] < 0, F[:, ::-1], F), np.r_[[[0, 0]], np.c_[t/6.29, np.ones(k)]], 'ember', turn=False)
    b.patch(lambda p, n_, q: (1-smooth(np.linalg.norm(q[:, None]*R-H, axis=2).min(1)/rh, 1.1, 1.75))*.8, '#A6512A', on='plate'); b.patch(lambda p, n_, q: smooth(q[:, 1], .55, 1.), '#D9481A', on='ember', much=.75); b.patch(lambda p, n_, q: 1-smooth(q[:, 1], .1, .55), '#FFE08A', on='ember', much=.9)
def briquette(b, C, up, R, h, ribs, hole):
    """The round coal itself: ribs round the side, open on top where the plate comes, black inside."""
    e = .045; g, side = R-e*1.3, h-2.2*e; tot = g+side+4*.046; mid, half = (g+.092+side/2)/tot, side/2/tot; end = lambda t: 1-smooth(np.abs(np.asarray(t, float)-mid), half*.86, half*1.22); wave = lambda w, t: 1-.075*(np.clip(np.cos(ribs*2*np.pi*w), 0, 1)**2)*float(end(t)); n = ribs*4
    b.lathe('drum', [(0, 0), (R-e*1.3, 0), (R-e*.35, .014), (R, e*1.1), (R, h*.5), (R, h-e*1.1), (R-e*.35, h-.014), (R-e*1.3, h)], 'coal', C, up, n=n, more=2, wave=wave, uv=.75)
    b.patch(lambda p, n_, q: smooth(np.cos(ribs*2*np.pi*q[:, 0]), .35, .9)*end(q[:, 1]), '#0E0C12', on='drum', much=.85); b.patch(lambda p, n_, q: (1-smooth(np.abs(np.cos(ribs*np.pi*q[:, 0])), .0, .4))*end(q[:, 1]), '#6A5F62', on='drum', much=.40)
    coals(b, np.array(C, float)+unit(np.array(up, float))*h, up, R-e*1.3, n, *hole)
KW = Pchip([0, .10, .28, .48, .68, .82, .92, 1], [.14, .26, .62, .92, 1, .94, .76, .46])
def wing(b, s, root, d, chord, long, wide, name, cup=.10, bow=.10, nu=8, nv=12, thick=.016):
    """One leaf of paper wing, from the shoulder to a round end; `chord` = to its front edge."""
    d = unit(np.array(d, float)); c = np.array(chord, float); c = unit(c-d*(c @ d)); n = np.cross(d, c); n = n*np.sign(n[1]); root = np.array(root, float)
    def f(u, v): x = 2*u-1; p = root+d*long*(v-.13*x*x*v**3)+c*wide*x*.5*KW(v)+n*(cup*wide*x*x*KW(v)-bow*long*v*v+.012*np.sin(v*9+u*5)*v); return p*[s, 1, 1]
    b.sheet(name, f, nu, nv, thick, 'wing', under='under', uv=1.25)
def veins(b, name, c, w=.045):
    def f(p, n, q): x, v = 2*q[:, 0]-1, q[:, 1]; a = np.min([np.abs(x-k*np.clip(v*1.5, 0, 1)*(1.0-.12*v)) for k in (-.62, -.22, .22, .62)], 0); r = np.abs(v-.74-.10*np.cos(x*3)); return np.maximum((1-smooth(a, w*.5, w*1.5))*(v < .80), (1-smooth(r, w*.25, w*.7))*(np.abs(x) < .84))
    b.patch(f, c, on=name, much=.75); b.patch(lambda p, n, q: np.maximum(smooth(np.abs(2*q[:, 0]-1), .84, .98), smooth(q[:, 1], .93, .99)), '#C9A986', on=name, much=.55); b.patch(lambda p, n, q: 1-smooth(q[:, 1], .02, .30), '#E8A860', on=name, much=.55)
def feeler(b, s, pts, r, ball, name):
    P = [np.array(p, float)*[s, 1, 1] for p in pts]; b.tube(name, P, [r*1.15, r, r*.9], 'sock', 8, 3); b.lathe(name, [(0, -ball), (ball*.72, -ball*.7), (ball, 0), (ball*.72, ball*.7), (0, ball)], 'coal', P[-1]+unit(P[-1]-P[-2])*ball*.7, unit(P[-1]-P[-2]), n=12, more=2)
blush = lambda b, at, r, c='#F08A5A', k=.6: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), c, on='flesh', much=k)
# ---------------------------------------------------------------- young
A = unit(np.array([0, .574, -.819])); C0 = np.array([0, .345, -.105])
def young(b):
    colours(b, '#EDB25A', '#9A5A2C', '#FFE6A8', '#FBE9C6', '#2C292D', '#121016', '#7A6E70')
    b.ball((0, .405, .02), (.185, .18, .18), 'band'); b.ball((0, .480, .235), (.225, .205, .200), 'fur', .05); b.ball((0, .425, .300), (.165, .125, .155), 'face', .05); b.ball((.105, .405, .315), (.080, .070, .080), 'face', .04, both=True)
    P0 = np.array([0, .425, .055]); u = unit(np.array([0, -.30, .954])); e1 = np.array([1., 0, 0]); e2 = np.cross(u, e1)
    for i in range(11): w = i/11*2*np.pi+.28; d = e1*np.cos(w)+e2*np.sin(w); k = 1+.10*np.sin(i*2.4); b.limb([P0+d*.120, P0+d*.205*k-u*.012, P0+d*.262*k-u*.052], [.060, .052, .018], 'ruff', .022)
    for x, h in ((0, .055), (.050, .035), (-.050, .035)): b.limb([(x, .655, .235), (x*1.3, .685+h*.4, .215), (x*1.9, .688+h, .175)], [.034, .026, .009], 'fur', .02)
    b.patch(lambda p, n, q: smooth(p[:, 1]-.35*(p[:, 2]-.24)-.35*np.abs(p[:, 0]), .575, .635)*(p[:, 2] > .02)*(p[:, 1] > .5), '#C07A34', on='flesh', much=.62)
    b.eye((.126, .480, .352), .073, (.60, .03, 1), iris='#C8722C', ring='#5A2A16', pupil='#24120E', size=.95, dot=.72, lash='#6A4228', high=.02)
    b.ball((0, .432, .452), (.021, .015, .014), 'sock', .004)
    b.line([(-.040, .392, .45), (-.022, .374, .46), (0, .368, .465), (.022, .374, .46), (.040, .392, .45)], .0070, '#6A3A2A'); blush(b, (.165, .400, .375), (.05, .036, .06))
    for s in (1, -1): feeler(b, s, [(.062, .650, .290), (.095, .745, .335), (.150, .800, .410)], .015, .038, 'feel_l' if s > 0 else 'feel_r')
    briquette(b, C0, A, .310, .400, 14, ([(0, 0)]+[(.098*np.cos(a), .098*np.sin(a)) for a in np.arange(4)*np.pi/2+.4]+[(.196*np.cos(a), .196*np.sin(a)) for a in np.arange(7)*2*np.pi/7+.2], .0315, .045))
    for s in (1, -1):
        n = 'wing_l' if s > 0 else 'wing_r'; wing(b, s, (.060, .565, .060), (.74, .70, -.10), (.10, .10, 1), .66, .37, n); wing(b, s, (.070, .535, .015), (.92, .30, -.30), (.25, .0, 1), .44, .25, n, nu=6, nv=9)
    veins(b, ['wing_l', 'wing_r'], '#B08E6C')
    for i, (x, z, o) in enumerate(((.085, .135, .05), (.115, .045, .0), (.105, -.045, -.05))): b.limb([(x, .285, z), (x*1.40, .205, z+o*.5+.012), (x*1.45, .150, z+o+.018)], [.040, .032, .036], 'sock', .02, both=True)
# ---------------------------------------------------------------- grown
def tin(b): b.skin('tin', '#7E868C', deep='#3A404A', light='#D5DCE0', brush=.09, grain=18, shade=.7, edge=1); b.skin('iron', '#474B54', deep='#20222A', light='#A3AAB6', brush=.08, grain=20, shade=.6, edge=1); b.skin('brass', '#C98A3C', deep='#7A4A20', light='#FFDF9A', brush=.06, shade=.6, edge=1)
def grown(b):
    colours(b, '#D99A48', '#7E4726', '#FFDC98', '#F1DFC4', '#343136', '#16141A', '#857A7A'); tin(b); Z = -.215
    b.ball((0, .375, .200), (.215, .175, .150), 'band', .05); b.ball((0, .395, .275), (.235, .180, .085), 'ruff', .035); b.ball((0, .380, .425), (.225, .170, .165), 'fur', .035); b.ball((0, .335, .480), (.170, .110, .130), 'face', .045); b.ball((.105, .318, .480), (.080, .066, .080), 'face', .04, both=True)
    b.patch(lambda p, n, q: smooth(p[:, 1]-.30*(p[:, 2]-.42)-.30*np.abs(p[:, 0]), .455, .515)*(p[:, 2] > .335), '#8A5230', on='flesh', much=.70)
    b.ball((.108, .462, .505), (.074, .026, .056), 'fur', .018, turn=(8, 18, -8), both=True)
    b.eye((.112, .402, .508), .076, (.52, .02, 1), iris='#B8602C', ring='#54281A', pupil='#24120E', size=.95, dot=.68, lash='#5E3C28', high=.02)
    b.ball((0, .352, .604), (.024, .016, .014), 'sock', .004); b.line([(-.062, .306, .58), (-.034, .286, .60), (0, .279, .608), (.034, .286, .60), (.062, .306, .58)], .0075, '#5E3426'); blush(b, (.160, .330, .535), (.05, .034, .06), k=.5)
    for s in (1, -1): feeler(b, s, [(.070, .525, .440), (.100, .590, .490), (.165, .610, .550)], .019, .036, 'feel_l' if s > 0 else 'feel_r')
    briquette(b, (0, .170, Z), (0, 1, 0), .400, .350, 16, ([(.262*np.cos(a), .262*np.sin(a)) for a in np.arange(10)*2*np.pi/10+.31], .0400, .050))
    b.lathe('tray', [(0, .105), (.38, .105), (.440, .118), (.462, .150), (.470, .245), (.484, .258), (.482, .272), (.462, .272), (.450, .255), (.440, .165), (.36, .150)], 'tin', (0, 0, Z), n=56, more=2, uv=.7, wave=lambda w, t: 1+.006*np.sin(w*2*np.pi*5+1)+.004*np.sin(w*2*np.pi*11))
    b.patch(lambda p, n, q: np.maximum(1-smooth(np.abs(p[:, 1]-.185), .004, .010), 1-smooth(np.abs(p[:, 1]-.232), .004, .010))*(q[:, 1] < .5), '#767A7E', on='tray', much=.7); b.patch(lambda p, n, q: smooth(_raw.noise(p, 9.), .62, .74)*(q[:, 1] < .55), '#8C6A50', on='tray', much=.40)
    arc = lambda a, r, y: np.array([r*np.sin(a), y, Z-r*np.cos(a)])
    b.sheet('door', lambda u, v: arc((u-.5)*.46, .488, .130+.122*v), 10, 4, .024, 'iron'); b.sheet('fire', lambda u, v: arc((u-.5)*.32, .506, .150+.066*v), 8, 2, .010, 'ember'); b.patch(lambda p, n, q: smooth(np.abs(2*q[:, 0]-1), .3, 1), '#E0531E', on='fire', much=.8)
    for x in (-.075, -.025, .025, .075): b.tube('bars', [arc(x*2.05, .516, .140), arc(x*2.05, .516, .228)], .0085, 'iron', 6, 1, fine=True)
    for x, z in ((.300, .02), (.300, -.45)):
        for s in (1, -1): b.lathe('feet', [(0, 0), (.046, .0), (.054, .012), (.044, .034), (.036, .075), (.050, .122), (0, .126)], 'iron', (s*x, 0, z), n=14, more=2)
    K = np.array([0, .522, Z]); b.lathe('kettle', [(0, 0), (.130, 0), (.158, .016), (.170, .060), (.160, .115), (.118, .152), (.088, .160), (.084, .172), (0, .172)], 'tin', K, n=32, more=2, wave=lambda w, t: 1-.05*np.exp(-((w-.62)/.05)**2-((t-.5)/.12)**2)-.04*np.exp(-((w-.20)/.04)**2-((t-.4)/.10)**2))
    b.lathe('lid', [(.084, .168), (.092, .172), (.088, .184), (.050, .198), (.016, .203), (.014, .214), (.026, .228), (.020, .244), (0, .250)], 'tin', K, n=24, more=2); b.patch(lambda p, n, q: p[:, 1] > K[1]+.206, '#C98A3C', on='lid', much=.95)
    b.tube('kettle', [K+[.130, .060, 0], K+[.205, .080, 0], K+[.232, .135, .0], K+[.268, .165, 0]], [.042, .034, .025, .024], 'tin', 12, 3, hollow=.03); b.tube('handle', [K+[0, .130, .125], K+[0, .245, .160], K+[0, .355, .095], K+[0, .380, 0], K+[0, .355, -.095], K+[0, .245, -.160], K+[0, .130, -.125]], [.013, .013, .014, .021, .014, .013, .013], 'iron', 8, 3)
    b.patch(lambda p, n, q: np.abs(p[:, 2]-Z) < .055, '#8A4A2C', on='handle', much=.95); b.patch(lambda p, n, q: 1-smooth(p[:, 1], K[1]+.005, K[1]+.055), '#4A4244', on='kettle', much=.75); b.patch(lambda p, n, q: smooth(_raw.noise(p, 14.), .60, .72), '#878B8E', on=['kettle', 'lid'], much=.35)
    for s in (1, -1):
        n = 'wing_l' if s > 0 else 'wing_r'; wing(b, s, (.110, .500, .215), (.955, .270, .02), (0, .10, 1), .60, .30, n, bow=.16, thick=.022); wing(b, s, (.115, .488, .130), (.925, .24, -.30), (.30, .05, 1), .40, .21, n, nu=6, nv=8, bow=.10, thick=.020)
        t = 'arm_l' if s > 0 else 'arm_r'; b.tube(t, [np.array(p)*[s, 1, 1] for p in ((.135, .275, .330), (.215, .200, .420), (.250, .165, .560), (.205, .150, .690), (.110, .148, .745), (.050, .165, .735), (.055, .195, .705))], [.026, .024, .021, .020, .019, .018, .014], 'iron', 9, 3); b.lathe(t, [(0, -.034), (.030, -.030), (.034, 0), (.030, .030), (0, .034)], 'brass', (s*.215, .200, .420), (s*.6, 0, .8), n=12, more=2)
    veins(b, ['wing_l', 'wing_r'], '#A08A78')
raw('kolibij_a', young, face=1.9); raw('kolibij_b', grown, face=2.3); P = lambda f, *w, k=1.: part('kolibij_'+f, *w, k=k); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
glow = lambda f: lambda p, c: np.maximum(P(f, 'ember', *(['fire'] if f == 'b' else []))(p, c), .35*P(f, 'wall')(p, c)*(c[:, 0] > .3))
def ground(id, **forms):
    """The lowest point on y = 0: the shape, its eyes and its bones go down together (a flyer is modelled a little too high)."""
    for f, way in forms.items():
        at = f'{_raw.RAW}/{id}_{f}.npz'; d = dict(np.load(at)); down = float(d['down']) if 'down' in d else None
        if down is None:
            down = float(d['lo'][1]); E = _raw.json.loads(str(d['eyes']))
            for e in E: e['at'][1] -= down
            for k, v in d.items():
                if v.dtype.kind == 'f' and v.ndim and v.shape[-1] == 3: v = d[k] = v.copy(); v[..., 1] -= down
            np.savez(at, **{**d, 'eyes': _raw.json.dumps(E), 'down': down})
        def low(line): w = line.split(); return ' '.join(f'{float(x)-down:.4f}' if i in (3, 7) else x for i, x in enumerate(w))
        way['bones'] = '\n'.join(low(l) for l in way['bones'].splitlines())
    make(id, **forms)
ground('kolibij',
  a=dict(tall=.62, mid=-.06, near=6700, glow=glow('a'), shine=lambda p, c: .22*P('a', 'drum', 'plate')(p, c)+.3*P('a', 'feel_l', 'feel_r')(p, c), stiff={'tail1': P('a', 'drum', 'plate', 'wall', 'ember'), 'wl1': P('a', 'wing_l'), 'wr1': P('a', 'wing_r'), 'ear_l': P('a', 'feel_l'), 'ear_r': P('a', 'feel_r')}, bones='''
    hips  -      0 .40 -.02
    chest hips   0 .41 .06
    head  chest  0 .45 .13     > 0 .47 .42
    tail1 hips   0 .40 -.10    > 0 .60 -.42
    ear_l head   .062 .650 .290 > .150 .80 .41
    wl1   chest  .055 .555 .04 > .45 .87 -.06
    x_fa_l chest .085 .290 .135 > .12 .14 .20
    x_fb_l chest .115 .290 .045 > .165 .14 .06
    x_fc_l chest .105 .290 -.045 > .15 .14 -.08'''),
  b=dict(tall=1.12, mid=-.02, near=6900, quality=78, glow=glow('b'), shine=lambda p, c: .20*P('b', 'drum', 'plate')(p, c)+.55*P('b', 'tray', 'kettle', 'lid')(p, c)+.5*P('b', 'arm_l', 'arm_r', 'handle', 'door', 'feet')(p, c), stiff={'hips': P('b', 'drum', 'plate', 'wall', 'ember', 'tray', 'door', 'fire', 'bars', 'feet'), 'tail1': P('b', 'kettle', 'handle'), 'tail2': P('b', 'lid'), 'wl1': P('b', 'wing_l'), 'wr1': P('b', 'wing_r'), 'ear_l': P('b', 'feel_l'), 'ear_r': P('b', 'feel_r'), 'pl1': P('b', 'arm_l'), 'pr1': P('b', 'arm_r')}, bones='''
    hips  -      0 .30 -.18
    chest hips   0 .36 .16
    head  chest  0 .37 .30     > 0 .37 .58
    tail1 hips   0 .525 -.215  > 0 .69 -.215
    tail2 tail1  0 .695 -.215  > 0 .775 -.215
    ear_l head   .070 .525 .44 > .165 .61 .55
    wl1   chest  .110 .495 .20 > .70 .60 .2
    pl1   chest  .135 .275 .33 > .20 .15 .69'''))
