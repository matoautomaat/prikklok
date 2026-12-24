"""ECHO ISLES - Mopje, the pug whose curly tail is a paper pinwheel, and Mopsmolen, a broad old gentleman with three of them on a red
pole, like the stick of a pinwheel seller at the new-year fair. Made here from nothing (_raw.py)."""
from _raw import make, np, part, raw, smooth, unit, noise
from capibak import lay, look
def colours(b, fur='#E3BC86', belly='#F6E4C2', dark='#4F3743'):
    b.skin('fur', fur, deep='#9C6248', light='#FFE9BE', brush=.10, grain=22, shade=.62); b.skin('belly', belly, deep='#C99A74', light='#FFFBEC', brush=.05, shade=.5); b.skin('mask', '#8C6A58', deep='#4E3438', light='#D8B088', brush=.08, shade=.5); b.skin('dark', dark, deep='#271A28', light='#8D6A74', brush=.09, shade=.55, edge=.45); b.skin('nose', '#2B1D26', deep='#140C14', light='#8A7484', brush=.02)
    b.skin('tongue', '#EF8F8A', deep='#B8545C', light='#FFD0C4', brush=.03); b.skin('red', '#E04A38', deep='#96262C', light='#FF9C78', brush=.05, shade=.45, edge=.5); b.skin('yellow', '#F4C043', deep='#C77E2C', light='#FFEB9C', brush=.05, shade=.4, edge=.5); b.skin('green', '#4BA477', deep='#24604E', light='#A2DDAE', brush=.05, shade=.45, edge=.5); b.skin('red2', '#F79A6E', deep='#C9583E', light='#FFD9B8', brush=.04, shade=.4, edge=.4); b.skin('yellow2', '#FFDD7A', deep='#D99C3E', light='#FFF6CC', brush=.04, shade=.4, edge=.4); b.skin('green2', '#9BD6A0', deep='#4F9874', light='#E0F8D8', brush=.04, shade=.4, edge=.4); b.skin('wood', '#8A5530', deep='#4C2A1E', light='#D29A62', brush=.12, grain=30)
def wheel(b, name, at, R, cols, n=4, deep=.21, back=-1, turn=20, fine=False, hub=.15):
    """A pinwheel of paper: every sail lies flat along one edge, curls round and has its other corner pinned on the axle. It looks to -z."""
    at = np.array(at, float); h = R*deep; pol = lambda r, a, z: np.array([r*np.sin(a), r*np.cos(a), back*z])
    for i in range(n):
        a1 = np.radians(turn+i*360/n); a0 = a1+2*np.pi/n
        def f(u, v, a1=a1, a0=a0):
            C, B, T = pol(R, a1, 0), pol(R*1.02, a1+(a0-a1)*.60, h*.95), pol(R*.10, a0, h); E = (1-u)**2*C+2*u*(1-u)*B+u*u*T; K = pol(R*.5, a1, 0)*(1-u)+pol(R*.80, a0-.12, h*.42)*u; O = pol(R*.05, a1, 0); return at+(1-v)**2*O+2*v*(1-v)*K+v*v*E
        for ua, ub in ((.004, .50), (.506, 1)):                                    # folded paper: two calm faces with a crease between them, so light never crumbles over it
            g = lambda u, v, ua=ua, ub=ub: f(ua+(ub-ua)*u, v); G = np.array([[g(u, v) for v in np.linspace(0, 1, 6)] for u in (0, 1)]); ny = unit(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)))[..., 1].mean(); c = cols[i % len(cols)]; two = (c, c+'2') if ny < -.1 else (c+'2', c)     # sheet() turns a thing that hangs upside down: then the colours change places
            b.sheet(name, g, 1, 5, R*.05, two[0], uv=1.3, under=two[1]); V = b.parts[-1]['V']; m = len(V)//2; M, d = (V[:m]+V[m:])/2, unit(V[:m]-V[m:])*R*.022; b.parts[-1]['V'] = np.r_[M+d, M-d]     # as thick at the edge as in the middle: a clean ink line
    r = R*hub; b.lathe(name, [(0, h+R*.10), (r*.6, h+R*.09), (r, h+R*.04), (r, h-R*.01), (r*.8, h-R*.04), (0, h-R*.04)], 'wood', at, (0, 0, back), n=14, more=1); b.lathe(name, [(0, h+R*.17), (r*.40, h+R*.145), (r*.42, h+R*.08), (0, h+R*.08)], 'yellow', at, (0, 0, back), n=10, more=1, fine=True)
def ear(b, s, root0, root1, crest, tip, wide, name):
    """A small folded ear: up from the head, over and down to its tip."""
    f_ = np.array([s, 1, 1.]); r0, r1, crest, tip = (np.array(x, float)*f_ for x in (root0, root1, crest, tip)); w = unit(r1-r0)
    def f(u, v): p = r0+(r1-r0)*u; q = p+crest-(r0+r1)/2; t = tip+w*(u-.5)*wide; return (1-v)**2*p+2*v*(1-v)*q+v*v*t+np.array([0, .012, .008])*np.sin(np.pi*u)*(1-v)
    b.sheet(name, f, 5, 6, .026, 'dark')
def face(b, y, z, k, old=0):
    """The flat face of a pug round (0, y, z): dark mask, two folds over the nose, a wide mouth."""
    P = lambda x, yy, zz: (x*k, y+yy*k, z+zz*k)
    b.ball(P(.052, -.068, .160), (.072*k, .056*k, .058*k), 'dark', .022, both=True); b.ball(P(0, -.108, .140), (.066*k, .040*k, .056*k), 'dark', .02); b.ball(P(0, -.026, .200), (.040*k, .028*k, .030*k), 'nose', .003)
    for pts, r, m in (((P(-.072, .000, .168), P(-.040, .026, .185), P(0, .036, .190), P(.040, .026, .185), P(.072, .000, .168)), .0175*k, .010), ((P(-.112, .070, .140), P(-.054, .098, .160), P(0, .092, .172), P(.054, .098, .160), P(.112, .070, .140)), .0120*k, .012)):      # folds that lie ON the brow, half sunk
        q = lay(b, pts)[::4]; b.limb(q, r*(.45+.55*np.sin(np.pi*np.linspace(.04, .96, len(q)))), 'fur', m, n=2)
    e = (-.074, .180, .096) if old else (-.066, .165, .110); b.line(lay(b, [P(-e[2], e[0], e[1]), P(-.070, -.104, .195), P(-.018, -.100, .215), P(0, -.078, .215), P(.018, -.100, .215), P(.070, -.104, .195), P(e[2], e[0], e[1])]), .0082*k, '#1E121A'); b.line(lay(b, [P(0, -.045, .215), P(0, -.080, .215)]), .0055*k, '#1E121A', fade=False)
    m = np.array(P(0, 0, 0)); b.patch(lambda p, n, q: (1-smooth(np.minimum(np.linalg.norm((np.abs(p)*[1, 1, 1]-[.105*k, m[1]+.002*k, m[2]+.115*k])/[.098*k, .088*k, .10*k], axis=1), np.linalg.norm((p-[0, m[1]-.045*k, m[2]+.15*k])/[.115*k, .070*k, .09*k], axis=1)), .72, 1.12)), '#5A4048', on='flesh', much=.72)
    # the nose: black, wet, with a clear light on it. Without it the face of a pug is one dark stain. And two folds as soft lines over the forehead.
    at = lambda p, c, e: np.linalg.norm((p-np.array(P(*c)))/(np.array(e)*k), axis=1)
    b.patch(lambda p, n, q: 1-smooth(at(p, (0, -.026, .205), (.040, .029, .036)), .92, 1.06), '#1A1016', on='flesh', much=.96); b.patch(lambda p, n, q: 1-smooth(at(p, (-.010, -.008, .222), (.016, .0065, .02)), .6, 1.1), '#B9A6B4', on='flesh', much=.85)
    for y_, w_, d_, m_ in ((.112, .088, .016, .62), (.146, .066, .012, .45)):      # soft folds: a line of shade with light under it
        def crease(p, o=0): x, yy = p[:, 0]/k, (p[:, 1]-y)/k-y_-o; return (1-smooth(np.abs(yy-d_*(np.abs(x)/w_*2.2-1.2*(x/w_)**2-.5)), .0022, .0085))*(1-smooth(np.abs(x), w_*.6, w_))*(p[:, 2] > z+.04*k)
        b.patch(lambda p, n, q, f=crease: f(p, -.010), '#FFEBC4', on='flesh', much=m_*.7); b.patch(lambda p, n, q, f=crease: f(p), '#A87448', on='flesh', much=m_)
def fold(b, c, n, r, span, skin='fur', sink=.45):
    """A roll of skin that lies ON the neck, from one side over the top to the other: every point is looked up, so it never spans a hole."""
    c, n = np.array(c, float), unit(np.array(n, float)); e = np.cross([1, 0, 0], n); e = e if e[1] > 0 else -e; P = []; T = np.radians(np.linspace(-span, span, 11))
    for t in T: d = np.array([np.sin(t), 0, 0])+e*np.cos(t); q = np.linspace(.03, .32, 140); i = np.nonzero(b.field(c+q[:, None]*d) < 0)[0]; P.append(c+d*(q[i[-1]]-r*sink))
    b.limb(P, r*(.35+.65*np.cos(T/np.radians(span)*np.pi/2)**.6), skin, .012)
def paws(b, x, z, r, both=True):
    b.ball((x, r*.80, z+r*.5), (r*1.12, r*.80, r*1.25), 'fur>fur', .02, both=True); b.toes((x, r*.62, z+r*.75), (x*1.02, r*.42, z+r*1.95), r*.40, 'belly', 3, 28)
    for dx in (-.36, .36): b.line(lay(b, [(x+dx*r, r*1.15, z+r*1.55), (x+dx*r*1.08, r*.85, z+r*1.95), (x+dx*r*1.12, r*.35, z+r*2.15)]), r*.075, '#8A5A48', both=True)
def coat(b, y0, y1, zf, zb):
    """A real coat: dark saddle over the back that thins out down the flanks, pale inside of the legs, pale rump and throat, warm shoulders."""
    s = lambda p: (p[:, 1]-y0)/(y1-y0)+.22*(noise(p*[1, 1, .55], 9)-.5)+.16*(noise(p*[1.6, 1, .5], 46)-.5); on = lambda p: smooth(zf-p[:, 2], -.02, .10)
    b.patch(lambda p, n, q: smooth(s(p), .45, .95)*on(p), '#BE8650', on='flesh', much=.8); b.patch(lambda p, n, q: np.maximum(smooth(s(p), .90, 1.35)*.55, (1-smooth(np.abs(p[:, 0])+.02*(noise(p, 14)-.5), .018, .050))*smooth(s(p), .75, .9))*on(p), '#7E5034', on='flesh', much=.75)
    b.patch(lambda p, n, q: 1-smooth(s(p), -.25, .22), '#F6E2BC', on='flesh', much=.6)
    b.patch(lambda p, n, q: smooth(-n[:, 2], .35, .8)*(p[:, 2] < zb)*(1-smooth(s(p), .35, .75))*(np.abs(p[:, 0]) < .12), '#F8E9C8', on='flesh', much=.8)
def young(b):
    colours(b)
    b.ball((0, .315, -.045), (.165, .150, .215), 'fur'); b.ball((0, .330, .085), (.160, .165, .125), 'fur', .06); b.ball((0, .325, -.185), (.158, .150, .125), 'fur', .06); b.ball((0, .225, -.03), (.125, .090, .185), 'belly', .04); b.ball((0, .300, .150), (.118, .135, .085), 'belly', .04)
    b.ball((0, .605, .165), (.208, .178, .175), 'fur', .07); b.ball((.108, .545, .205), (.100, .088, .100), 'fur', .05, both=True); b.ball((0, .690, .13), (.150, .100, .130), 'fur', .05)
    fold(b, (0, .40, .035), (0, .62, .78), .034, 88); fold(b, (0, .36, -.035), (0, .50, .86), .030, 80)
    face(b, .605, .165, 1.); look(b, (.112, .606, .268), .071, (.40, .14, .90), 'mask', 44, 55, iris='#A65A28', lash='#3E2A30', dot=.78)
    b.ball((.026, .478, .335), (.024, .030, .011), 'tongue', .003, (18, 0, 0)); b.line([(.026, .498, .36), (.026, .462, .36)], .004, '#C25F66', fade=False)
    for s, k in ((1, 'l'), (-1, 'r')): ear(b, s, (.090, .765, .125), (.195, .690, .105), (.185, .815, .165), (.205, .640, .235), .055, 'ear_'+k)
    b.limb([(.086, .27, .095), (.090, .16, .100), (.090, .055, .105)], [.070, .054, .048], 'fur', .035, both=True); paws(b, .090, .105, .050)
    b.ball((.108, .245, -.195), (.078, .110, .100), 'fur', .04, both=True); b.limb([(.112, .18, -.215), (.106, .055, -.215)], [.058, .048], 'fur', .03, both=True); paws(b, .106, -.215, .050)
    b.limb([(0, .400, -.250), (0, .465, -.340), (0, .560, -.385), (0, .650, -.362), (0, .715, -.336)], [.054, .045, .037, .033, .029], 'fur', .05)     # an S, like a tail that wants to curl
    coat(b, .16, .455, .11, -.20)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.170, .545, .255])/[.05, .035, .05], axis=1), .3, 1.15), '#F09A7C', on='flesh', much=.4)
    b.lathe('axle', [(0, -.093), (.026, -.084), (.042, -.060), (.042, -.038), (.028, -.014), (.018, -.006), (.018, .050), (0, .050)], 'wood', (0, .722, -.385), (0, 0, -1), n=12, more=1)     # a bead of wood holds the tip of the tail
    wheel(b, 'wheel', (0, .722, -.425), .272, ('red', 'yellow'))
def grown(b):
    colours(b, '#D3A56C', '#F0DBB4', '#43303E'); b.skin('lips', '#BDB0B4', deep='#6E5C68', light='#F2EAE6', brush=.08, shade=.5); b.skin('pole', '#C4342C', deep='#7A1E26', light='#F58A6A', brush=.07, edge=.8)
    b.ball((0, .415, .100), (.190, .190, .165), 'fur'); b.ball((0, .410, -.07), (.146, .140, .180), 'fur', .06); b.ball((0, .400, -.215), (.158, .145, .115), 'fur', .05); b.ball((0, .315, -.05), (.105, .070, .17), 'belly', .04); b.ball((0, .380, .190), (.135, .150, .085), 'belly', .045)
    b.limb([(0, .47, .13), (0, .56, .205)], [.142, .122], 'fur', .05); b.ball((0, .635, .245), (.158, .142, .140), 'fur', .05); b.ball((.086, .580, .275), (.080, .080, .082), 'fur', .04, both=True); b.ball((0, .705, .220), (.118, .080, .105), 'fur', .04)
    fold(b, (0, .600, .185), (0, .45, .89), .026, 95); fold(b, (0, .560, .150), (0, .62, .78), .026, 92)
    face(b, .632, .243, .80, 1); b.ball((.046, .562, .372), (.046, .026, .030), 'lips', .016, both=True); b.ball((0, .538, .348), (.040, .026, .032), 'lips', .016)
    b.limb([(.018, .574, .405), (.060, .556, .400), (.106, .566, .360)], [.013, .016, .007], 'lips', .008, both=True)
    b.lines[:2] = [(lay(b, l[0][::48]), *l[1:]) for l in b.lines[:2]]     # the mouth again, now over the lips
    look(b, (.086, .640, .322), .058, (.38, .13, .90), 'mask', 40, 54, iris='#A65A28', lash='#352430', dot=.76); b.limb([(.038, .716, .345), (.082, .718, .335), (.128, .690, .295)], [.008, .013, .007], 'lips', .008, both=True)
    for s, k in ((1, 'l'), (-1, 'r')): ear(b, s, (.070, .765, .205), (.152, .705, .190), (.150, .800, .235), (.162, .650, .290), .045, 'ear_'+k)
    b.limb([(.112, .37, .115), (.120, .20, .125), (.120, .055, .130)], [.092, .066, .056], 'fur', .04, both=True); paws(b, .120, .130, .056)
    b.ball((.108, .330, -.215), (.080, .125, .105), 'fur', .04, both=True); b.limb([(.114, .24, -.200), (.118, .160, -.255), (.118, .055, -.240)], [.070, .056, .052], 'fur', .03, both=True); paws(b, .118, -.240, .054)
    coat(b, .20, .545, .14, -.22)
    # the cord with its button, the pole with its yoke
    T = np.linspace(0, 2*np.pi, 29); c, n_ = np.array([0, .492, .150]), unit(np.array([0, .80, .62])); e = np.cross([1, 0, 0], n_); ring = []
    for t in T: d = np.array([1, 0, 0])*np.sin(t)+e*-np.cos(t); q = np.linspace(.05, .3, 120); g = b.field(c+q[:, None]*d); i = np.nonzero(g < 0)[0]; ring.append(c+d*((q[i[-1]] if len(i) else .1)+.012))
    b.tube('cord', ring, .025, 'pole', n=8, more=1); b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 1]*26+q[:, 0]) % 1-.5), .10, .22)), '#7A1E26', on='cord', much=.75)
    k = min(ring, key=lambda p: p[1]-p[2]); o = unit(np.array([0, -.10, 1.])); b.lathe('button', [(0, -.01), (.040, -.01), (.046, .004), (.040, .018), (.018, .022), (0, .022)], 'wood', np.array(k)+o*.020, o, n=16, more=2); b.lathe('button', [(0, .018), (.014, .020), (.015, .032), (0, .036)], 'yellow', np.array(k)+o*.020, o, n=9, more=1, fine=True)
    b.limb([(0, .485, -.265), (0, .530, -.315)], [.046, .030], 'fur', .04); b.tube('pole', [(0, .510, -.295), (0, .62, -.360), (0, .74, -.378), (0, .885, -.378)], [.021, .020, .019, .018], 'pole', 9, 3); b.tube('pole', [(-.305, .735, -.378), (-.16, .700, -.378), (0, .690, -.378), (.16, .700, -.378), (.305, .735, -.378)], [.015, .018, .021, .018, .015], 'pole', 8, 3)
    b.tube('pole', [(-.03, .672, -.398), (.03, .708, -.398)], [.009, .009], 'yellow', 6, 1, fine=True); b.tube('pole', [(.03, .672, -.398), (-.03, .708, -.398)], [.009, .009], 'yellow', 6, 1, fine=True)
    for i, (x, y, r, col, tu) in enumerate(((0, .850, .182, 'red', 20), (.300, .735, .145, 'green', 5), (-.300, .735, .145, 'yellow', 50))):
        b.lathe('pole', [(0, -.024), (.024, -.022), (.026, 0), (.024, .022), (0, .024)], 'wood', (x, y, -.378), (0, 0, -1), n=10, more=1); b.lathe('pole', [(0, 0), (.012, 0), (.012, .055), (0, .055)], 'wood', (x, y, -.378), (0, 0, -1), n=7, more=1, fine=True); wheel(b, f'wheel{i}', (x, y, -.422), r, (col,), turn=tu)
if __name__ == '__main__':
    raw('mopje_a', young, face=1.8); raw('mopje_b', grown, face=2.1); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w: part('mopje_'+f, *w)
    make('mopje', a=dict(tall=.55, lid='#8E6A56', mid=-.05, near=6000, stiff={'x_wheel': S('a', 'wheel'), 'tail2': S('a', 'axle'), 'ear_l': S('a', 'ear_l'), 'ear_r': S('a', 'ear_r')}, fat={'head': 1.3}, **K, bones="""
        hips  -      0 .33 -.19
        spine hips   0 .33 -.05
        chest spine  0 .34 .07
        neck  chest  0 .47 .11
        head  neck   0 .57 .14     > 0 .59 .36
        ear_l head   .145 .735 .125 > .205 .64 .235
        tail1 hips   0 .43 -.275
        tail2 tail1  0 .56 -.380   > 0 .72 -.335
        x_wheel tail2 0 .722 -.425 > 0 .722 -.50
        fl1 chest .086 .28 .095
        fl2 fl1   .090 .17 .095
        fl3 fl2   .090 .050 .105   > .092 .02 .20
        hl1 hips  .105 .27 -.195
        hl2 hl1   .112 .165 -.205
        hl3 hl2   .106 .050 -.215  > .108 .02 -.12"""),
      b=dict(tall=1.25, lid='#84604E', mid=-.05, near=6900, shine=lambda p, c: .45*S('b', 'pole')(p, c), stiff={**{f'x_wheel{i}': S('b', f'wheel{i}') for i in range(3)}, 'tail1': S('b', 'pole'), 'chest': S('b', 'cord', 'button'), 'ear_l': S('b', 'ear_l'), 'ear_r': S('b', 'ear_r')}, fat={'head': 1.2}, **K, bones="""
        hips  -      0 .43 -.21
        spine hips   0 .43 -.06
        chest spine  0 .44 .09
        neck  chest  0 .54 .175
        head  neck   0 .62 .22     > 0 .63 .40
        ear_l head   .11 .745 .20  > .16 .65 .29
        tail1 hips   0 .515 -.30   > 0 .88 -.378
        x_wheel0 tail1 0 .850 -.422 > 0 .85 -.50
        x_wheel1 tail1 .300 .735 -.422 > .30 .735 -.50
        x_wheel2 tail1 -.300 .735 -.422 > -.30 .735 -.50
        fl1 chest .114 .37 .120
        fl2 fl1   .120 .21 .120
        fl3 fl2   .120 .055 .130   > .122 .02 .24
        hl1 hips  .110 .34 -.210
        hl2 hl1   .117 .19 -.235
        hl3 hl2   .118 .055 -.240  > .120 .02 -.13"""))
