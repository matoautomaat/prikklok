"""ECHO ISLES - Kriebelstok, a caterpillar that is a feather duster from nose to tail, with the wooden handle at the end; and Plumerups, who
stands up in a cape of dark cock feathers with a gold collar and a red lacquered handle. Made here from nothing: see _raw.py and kit.py.
Every ring of feathers is ONE round sheet with deep lobes that lies over the next one like a bell."""
from _raw import make, noise, np, part, path, raw, smooth, unit
PI = np.pi
def frame(axis): d = unit(np.array(axis, float)); a = unit(np.array([1., 0, 0])-d*d[0]); return d, a, np.cross(d, a)
def lobe(u, n, ph): w = u*n+ph; return (w-np.floor(w)-.5)*2                                    # -1..1 over one feather, 0 on its shaft
def skirt(b, name, at, axis, r0, r1, L, n, skin, tip, point=0, notch=.52, ph=0, open_=.55, floor=.010, curl=.0, thick=.024, nv=6, shaft='#FFF3D2', dark=None, per=4, shine=None):
    """A ring of feathers round `axis` (to the nose): from r0 it opens to r1 and sweeps back over L. point 0 = round tips, 1 = sharp ones."""
    d, a, c = frame(axis); at = np.array(at, float)
    def f(u, v):
        x = lobe(u, n, ph); g = (1-point)*np.sqrt(max(0, 1-x*x))**.85+point*(1-abs(x))**.80; l = notch+(1-notch)*g; q = v*l; t = u*2*PI; r = r0+(r1-r0)*(1-(1-min(1, q/open_))**2.0)+curl*max(0, q-.62)*L+.055*r1*np.cos(x*PI/2)*min(1, q*2.2); p = at+(a*np.sin(t)+c*np.cos(t))*r-d*L*q**1.25; p[1] = max(p[1], floor+.012*(1-abs(x))); return p
    b.sheet(name, f, n*per, nv, thick, skin, uv=1, round_=True); X = lambda q: lobe(q[:, 0], n, ph)
    b.patch(lambda p, m, q: smooth(q[:, 1], .50, .98), tip, on=name, much=.92)
    if shine: b.patch(lambda p, m, q: smooth(q[:, 1], .28, .5)*(1-smooth(q[:, 1], .66, .92))*(1-.6*np.abs(X(q))), shine, on=name, much=.85)
    b.patch(lambda p, m, q: (1-smooth(np.abs(((q[:, 1]*7+np.abs(X(q))*1.3) % 1)-.5), .10, .26))*smooth(np.abs(X(q)), .10, .2)*smooth(q[:, 1], .2, .4), dark or tip, on=name, much=.34)             # the barbs
    b.patch(lambda p, m, q: smooth(np.abs(X(q)), .80, .98), dark or tip, on=name, much=.55); b.patch(lambda p, m, q: (1-smooth(np.abs(X(q)), .045+.02*(1-q[:, 1]), .12))*(1-smooth(q[:, 1], .84, .95)), shaft, on=name, much=.75)
def feather(b, name, pts, wide, side, skin, tip, thick=.016, nu=4, nv=8, shaft='#FFF3D2', cup=.25, sharp=.0, dark=None, fine=False, shine=None):
    """One loose feather along a soft line; side: the way its width goes."""
    P, _, T = path(pts, 1, 6); S = np.array(side, float); at = lambda v: np.array([np.interp(v, T, P[:, i]) for i in range(3)]); w = lambda v: wide*(np.sin(PI*min(1, .07+.93*v)**(.72+sharp*.2))**.75 if v < .985 else .22*(1-sharp))
    def f(u, v): x = (u-.5)*2; p = at(v); t = unit(at(min(1, v+.03))-at(max(0, v-.03))); s = unit(S-t*(S @ t)); m = np.cross(t, s); return p+s*x*w(v)-m*(x*x)*w(v)*cup
    b.sheet(name, f, nu, nv, thick, skin, fine=fine); b.patch(lambda p, m, q: smooth(q[:, 1], .45, .95), tip, on=name, much=.9) if tip else 0
    if shine: b.patch(lambda p, m, q: smooth(q[:, 1], .15, .35)*(1-smooth(q[:, 1], .55, .8))*smooth(np.abs(q[:, 0]-.5), .10, .2), shine, on=name, much=.7)
    b.patch(lambda p, m, q: 1-smooth(np.abs(q[:, 0]-.5), .045, .10), shaft, on=name, much=.75); b.patch(lambda p, m, q: (1-smooth(np.abs(((q[:, 1]*9+np.abs(q[:, 0]-.5)*3) % 1)-.5), .10, .26))*smooth(np.abs(q[:, 0]-.5), .08, .16), dark or '#8A4630', on=name, much=.25)
blush = lambda b, at, r, c='#F0957C', k=.6: b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-np.array(at))/np.array(r), axis=1), .3, 1.15), c, on='flesh', much=k)
# ---------------------------------------------------------------- young: a row of soft bells
def young(b):
    b.skin('cream', '#F8E6C2', deep='#C28E62', light='#FFFBEA', brush=.06, grain=24, shade=.6, edge=.6); b.skin('body', '#D9A45C', deep='#8A5230', light='#FBE0A8', brush=.1, shade=.7); b.skin('foot', '#8A5236', deep='#4A281E', light='#D79A6A', brush=.08, shade=.6); b.skin('bead', '#D9743A', deep='#8A3A22', light='#FFC98A', brush=.05, edge=.9)
    b.skin('a', '#FBEBC4', deep='#C99A62', light='#FFFDF0', brush=.07, grain=26, shade=.65, edge=.5); b.skin('b', '#F0B84E', deep='#A8662A', light='#FFE9A8', brush=.08, grain=26, shade=.65, edge=.5); b.skin('c', '#D27B3E', deep='#7E3A24', light='#F9BE86', brush=.08, grain=26, shade=.65, edge=.5)
    b.skin('wood', '#B5673A', deep='#5E2C1C', light='#EDB07A', brush=.16, grain=14, shade=.6, edge=.8); b.skin('red', '#D2382F', deep='#7E1A22', light='#FF9A84', brush=.05, shade=.55, edge=.8); b.skin('gold', '#E5AE45', deep='#9A5E22', light='#FFF0AE', brush=.08, shade=.6, edge=.9)
    b.limb([(0, .25, .30), (0, .225, .10), (0, .215, -.15), (0, .205, -.38)], [.150, .155, .145, .110], 'body', .05); b.ball((0, .375, .405), (.200, .190, .185), 'cream', .05); b.ball((0, .300, .440), (.135, .105, .135), 'cream', .06)
    for z, x, r in ((.440, .080, .046), (.345, .102, .050), (.245, .110, .050)): b.limb([(x*.85, .14, z-.02), (x, .045, z)], [r*.85, r], 'foot', .02, both=True); b.ball((x, .026, z+.022), (r*1.05, .028, r*1.15), 'foot', .012, both=True)
    b.eye((.098, .398, .520), .083, (.46, .06, 1), iris='#2E8C86', ring='#144848', pupil='#1E1614', size=.92, dot=.60, lash='#5A3426')
    b.line([(.062, .300, .60), (.034, .283, .61), (0, .278, .61), (-.034, .283, .61), (-.062, .300, .60)], .0085, '#8A3E30'); b.line([(.010, .330, .61), (.016, .327, .61)], .006, '#B26A4C', both=True, fade=False); blush(b, (.150, .325, .520), (.044, .034, .06))
    b.limb([(.080, .530, .440), (.120, .605, .470), (.175, .640, .505)], [.022, .019, .018], 'bead', .012, both=True); b.ball((.188, .646, .515), .034, 'bead', .012, both=True)
    R = [(.255, .245, .150, .262, .240, 'b', '#8A4630', 0), (.115, .238, .150, .275, .240, 'a', '#D08A44', .5), (-.030, .230, .145, .268, .235, 'c', '#7A3A28', 0), (-.170, .222, .135, .248, .230, 'b', '#8A4630', .5), (-.305, .212, .115, .215, .215, 'a', '#D08A44', 0)]
    for i, (z, y, r0, r1, L, sk, tip, ph) in enumerate(R): skirt(b, f'ring{i}', (0, y, z), (0, -.03*i/4, 1), r0, r1, L, 12, sk, tip, ph=ph, dark={'a': '#B9783C', 'b': '#9A5A2C', 'c': '#6A2E22'}[sk])
    for x, z1, h, sk, s in ((0, .20, .335, 'b', 1), (.075, .22, .25, 'c', .95), (-.075, .22, .25, 'c', .95)): feather(b, 'tuft', [(x*.35, .545, .400), (x*.9, .545+h*.62, .425), (x*1.7, .545+h, z1+.11), (x*2.1, .545+h*.93, z1+.035)], .058*s, (1, 0, x*3), sk, '#8A4630')
    A, B = np.array([0, .205, -.40]), np.array([0, .400, -.815]); d = unit(B-A); b.lathe('collar', [(.052, -.03), (.078, -.02), (.084, .02), (.072, .05), (.050, .058)], 'red', A+d*.115, d, n=16, more=2); b.tube('handle', [A, A+(B-A)*.35, A+(B-A)*.7, B], [.050, .046, .050, .044], 'wood', 12, 3)
    b.lathe('knob', [(0, -.075), (.040, -.066), (.050, -.045), (.074, -.028), (.090, .012), (.076, .050), (.040, .072), (0, .078)], 'wood', B+d*.05, d, n=18, more=2); b.lathe('knob', [(.052, -.012), (.060, -.008), (.060, .008), (.052, .012)], 'gold', B-d*.012, d, n=14, more=1)
    t = B+d*.055; b.tube('cord', [t+[.0, .070, -.02], t+[.0, .085, -.09], t+[.030, -.02, -.155], t+[.036, -.155, -.150], t+[0, -.215, -.135], t+[-.036, -.155, -.120], t+[-.030, -.02, -.120], t+[0, .076, -.05]], .0135, 'red', 7, 3); b.lathe('cord', [(0, -.026), (.022, -.018), (.026, 0), (.022, .018), (0, .026)], 'gold', t+[0, -.215, -.135], n=10, more=1)
# ---------------------------------------------------------------- grown: he stands up in his cape
def grown(b):
    b.skin('cream', '#F6E4C0', deep='#B98A62', light='#FFFAE6', brush=.06, grain=24, shade=.6, edge=.6); b.skin('body', '#7E3E30', deep='#3E1C1E', light='#C98A62', brush=.1, shade=.7); b.skin('foot', '#6B3A2C', deep='#3A1C1A', light='#B97E58', brush=.08, shade=.6); b.skin('bead', '#C98A35', deep='#7A4A1E', light='#FFE29A', brush=.05, edge=.9)
    b.skin('cape', '#2C6A60', deep='#123438', light='#8FD6B0', brush=.09, grain=26, shade=.65, edge=.45); b.skin('rust', '#C05A34', deep='#6A2620', light='#F6A878', brush=.09, grain=26, shade=.65, edge=.45); b.skin('wine', '#7A3440', deep='#3A1424', light='#C97C7C', brush=.09, grain=26, shade=.65, edge=.45)
    b.skin('sun', '#EFAE45', deep='#A4602A', light='#FFF0B0', brush=.08, grain=24, shade=.6, edge=.6); b.skin('plume', '#2A5A76', deep='#12283C', light='#8CC6D8', brush=.09, grain=26, shade=.6, edge=.5); b.skin('red', '#C8332C', deep='#741820', light='#FF9C82', brush=.05, shade=.55, edge=.9); b.skin('gold', '#E8B84E', deep='#9A5E22', light='#FFF4B8', brush=.06, shade=.6, edge=1)
    b.limb([(0, .115, -.46), (0, .125, -.26), (0, .140, -.06), (0, .245, .055), (0, .385, .075), (0, .520, .050), (0, .640, .085)], [.062, .080, .100, .108, .095, .080, .075], 'body', .05)
    b.ball((0, .735, .130), (.118, .115, .120), 'cream', .04); b.ball((0, .690, .170), (.086, .062, .090), 'cream', .05)
    for z, x, r in ((.175, .050, .034), (.105, .085, .038), (.020, .105, .038)): b.limb([(x*.7, .13, z-.05), (x, .04, z)], [r*.9, r], 'foot', .02, both=True); b.ball((x, .022, z+.020), (r*1.05, .024, r*1.2), 'foot', .01, both=True)
    b.eye((.062, .752, .205), .050, (.50, .02, 1), iris='#2E8C86', ring='#123C40', pupil='#181214', size=.95, dot=.58, lash='#4A2A24', high=-.08); b.limb([(.024, .790, .232), (.066, .800, .222), (.105, .778, .185)], [.009, .015, .009], 'cream', .014, both=True)
    b.line([(.040, .684, .255), (.020, .676, .262), (0, .678, .264), (-.020, .676, .262), (-.040, .684, .255)], .0062, '#7A362C'); blush(b, (.092, .708, .205), (.03, .024, .04), '#E98E72', .5)
    b.limb([(.028, .705, .245), (.085, .672, .275), (.145, .690, .275), (.168, .735, .255), (.140, .758, .245)], [.013, .015, .013, .011, .010], 'bead', .008, both=True); b.ball((.134, .757, .243), .017, 'bead', .008, both=True)   # feelers curled as a moustache
    for i, (z, r0, r1, L, sk, tip, ph) in enumerate([(-.020, .098, .180, .200, 'rust', '#5E1F2A', 0), (-.140, .092, .172, .200, 'wine', '#E09A45', .5), (-.255, .080, .152, .195, 'rust', '#5E1F2A', 0), (-.360, .066, .128, .185, 'wine', '#E09A45', .5)]): skirt(b, f'low{i}', (0, .128-.004*i, z), (0, .04, 1), r0, r1, L, 12, sk, tip, point=.75, notch=.46, ph=ph, curl=-.10, dark='#4A1820', per=3, shaft='#F6C98A')
    for i, (y, z, ax, r0, r1, L) in enumerate([(.375, .078, (0, 1, .06), .090, .225, .300), (.480, .062, (0, 1, -.10), .078, .195, .255), (.590, .062, (0, 1, .12), .064, .160, .215)]): skirt(b, f'cape{i}', (0, y, z), ax, r0, r1, L, 12, 'cape', '#173A44', point=.8, notch=.44, ph=.5*(i % 2), curl=.06, dark='#0E2A30', per=3, nv=7, shaft='#BFE6C0', shine='#57B08A')
    for i in range(10): w = (i+.5)/10*2*PI; o = np.array([np.sin(w), 0, np.cos(w)]); s = np.cross([0, 1, 0], o); c = np.array([0, .628, .082]); feather(b, 'sun', [c+o*.050, c+o*.105+[0, .024, 0], c+o*.165+[0, .012, 0], c+o*.205+[0, -.026, 0]], .036, s, 'sun', '#C4662A', thick=.015, nu=3, nv=5, dark='#A4602A', cup=-.25, shaft='#FFF6CC')
    for x, top, back, low, l in ((0, .245, -.20, -.02, 1), (.040, .215, -.17, -.09, .95), (-.040, .215, -.17, -.09, .95), (.070, .160, -.12, -.14, .9), (-.070, .160, -.12, -.14, .9)): feather(b, 'plume', [(x*.4, .835, .125), (x*.9, .835+top*.72, .105), (x*1.35, .835+top*.86, .02), (x*1.9, .835+top*.35+low*.3, .02+back*.8), (x*2.3, .835+low*.9, back*1.25)], .040*l, (1, 0, 0), 'plume', '#EFA840', thick=.015, nu=3, nv=9, dark='#0E2436', cup=.3, shine='#4E9AA8', sharp=.5)
    A, B = np.array([0, .115, -.465]), np.array([0, .470, -.700]); d = unit(B-A); L = np.linalg.norm(B-A); b.lathe('handle', [(0, 0), (.036, 0), (.036, L*.10), (.024, L*.16), (.026, L*.34), (.034, L*.42), (.026, L*.50), (.023, L*.70), (.030, L*.80), (.030, L*.90), (.022, L*.95), (.036, L*1.0), (.040, L*1.05), (.026, L*1.11), (0, L*1.125)], 'red', A, d, n=14, more=2)
    for k in (.13, .46, .85): b.lathe('rings', [(.026, -.014), (.041, -.011), (.041, .011), (.026, .014)], 'gold', A+d*L*k, d, n=14, more=1)
    t = B+d*L*.10; b.tube('cord', [t, t+[0, .030, -.035], t+[0, -.02, -.070], t+[0, -.055, -.072]], .0085, 'gold', 6, 3); q = t+[0, -.075, -.072]; b.lathe('cord', [(0, -.022), (.020, -.014), (.022, .004), (.012, .020), (0, .024)], 'gold', q, n=10, more=1); b.lathe('cord', [(0, -.175), (.034, -.170), (.036, -.12), (.024, -.03), (.010, -.012), (0, -.010)], 'red', q, n=12, more=2, wave=lambda w, k: 1+.10*np.cos(w*2*PI*6))
if __name__ == '__main__':
    raw('kriebelstok_a', young); raw('kriebelstok_b', grown); P = lambda f, *w: part('kriebelstok_'+f, *w)
    make('kriebelstok',
      a=dict(tall=.60, mid=-.03, near=6700, shine=lambda p, c: .45*P('a', 'handle', 'knob', 'collar')(p, c), stiff={'chest': P('a', 'ring0'), 'hips': P('a', 'ring1'), 'tail1': P('a', 'ring2'), 'tail2': P('a', 'ring3'), 'tail3': P('a', 'ring4'), 'x_handle': P('a', 'handle', 'knob', 'collar'), 'x_cord': P('a', 'cord'), 'x_tuft': P('a', 'tuft')}, eye=(0, 0, 0), lift=0, light=1, vivid=1, fat={'head': 1.4}, bones='''
        hips  -      0 .22 .04
        foot  -      0 .015 .10    > 0 .015 .45
        chest hips   0 .235 .18
        head  chest  0 .33 .33     > 0 .37 .55
        tail1 hips   0 .215 -.06
        tail2 tail1  0 .21 -.19
        tail3 tail2  0 .205 -.31   > 0 .20 -.42
        x_handle tail3 0 .205 -.40 > 0 .40 -.81
        x_cord x_handle 0 .50 -.86 > 0 .26 -.95
        ear_l head   .080 .53 .44  > .188 .646 .515
        x_tuft head  0 .54 .40     > 0 .86 .33'''),
      b=dict(tall=1.30, mid=-.08, near=6900, quality=78, shine=lambda p, c: .8*P('b', 'handle', 'rings')(p, c)+.18*P('b', 'cape0', 'cape1', 'cape2', 'plume')(p, c), stiff={'spine': P('b', 'cape0'), 'chest': P('b', 'cape1'), 'neck': P('b', 'cape2', 'sun'), 'hips': P('b', 'low0'), 'tail1': P('b', 'low1'), 'tail2': P('b', 'low2'), 'tail3': P('b', 'low3'), 'x_handle': P('b', 'handle', 'rings'), 'x_cord': P('b', 'cord'), 'x_plume': P('b', 'plume')}, eye=(0, 0, 0), lift=0, light=1, vivid=1, bones='''
        hips  -      0 .13 -.03
        foot  -      0 .015 -.05   > 0 .015 .20
        spine hips   0 .26 .06
        chest spine  0 .42 .07
        neck  chest  0 .57 .06
        head  neck   0 .68 .10     > 0 .74 .24
        tail1 hips   0 .125 -.15
        tail2 tail1  0 .122 -.26
        tail3 tail2  0 .118 -.37   > 0 .115 -.46
        x_handle tail3 0 .12 -.46  > 0 .47 -.70
        x_cord x_handle 0 .50 -.75 > 0 .30 -.80
        ear_l head   .028 .705 .245 > .168 .735 .255
        x_plume head 0 .835 .12    > 0 1.0 -.05'''))
