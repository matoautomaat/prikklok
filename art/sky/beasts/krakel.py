"""ECHO ISLES - Krakel, the second giant: a centipede of old roof tiles, more than twenty metres of it. Its head is the gate of a temple: a roof with
corners that curl up, a row of lamps for eyes in the dark under it, and hooks for a jaw. The front stands up, the rest goes round behind it in a hoop."""
from scipy.interpolate import CubicSpline
from _deep import CARE, Crust, known, make, mirror, noise, np, part, raw, smooth, unit
#      place on the line of the body      which way its back is       how thick
LINE = [((0, .860, .235), (0, .75, -.7), .070), ((0, .790, .125), (0, .35, -1), .088), ((0, .640, .055), (0, .05, -1), .108), ((0, .430, .000), (0, .10, -1), .112), ((0, .235, -.080), (0, .55, -1), .110), ((-.050, .135, -.250), (0, 1, -.15), .108),
    ((-.260, .130, -.440), (.1, 1, .1), .104), ((-.530, .190, -.560), (-.35, .9, .35), .102), ((-.700, .420, -.640), (-.95, .15, .5), .100), ((-.640, .710, -.720), (-.75, .60, .5), .098), ((-.400, .930, -.790), (-.35, .9, .5), .096), ((-.050, 1.010, -.830), (0, 1, .5), .094),
    ((.310, .930, -.800), (.35, .9, .5), .090), ((.590, .690, -.720), (.8, .5, .5), .086), ((.700, .390, -.610), (.95, .1, .5), .080), ((.640, .170, -.440), (.5, .85, .3), .073), ((.520, .110, -.240), (.1, 1, .1), .064), ((.500, .125, -.040), (0, 1, -.1), .054), ((.560, .200, .110), (0, .8, -.6), .042)]
P0 = np.array([x[0] for x in LINE], float); at0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P0, axis=0), axis=1))]; LONG = at0[-1]; _p, _d, _r = CubicSpline(at0, P0), CubicSpline(at0, [unit(np.array(x[1], float)) for x in LINE]), CubicSpline(at0, [x[2] for x in LINE])
def on(s):
    """At s along the body: its middle, forwards (to the head), its back, its left, how thick."""
    p, t = _p(s), unit(-_p(s, 1)); d = _d(s); d = unit(d-t*(d @ t)); return p, t, d, np.cross(d, t), float(_r(s))
N = 27; AT = np.linspace(.10, LONG-.10, N); KEEP = 7                       # the first seven pairs of legs have bones of their own
ROOFS = ['slate', 'slate', 'moss', 'slate', 'red', 'slate', 'jade', 'slate', 'ochre', 'moss', 'slate', 'slate', 'red', 'moss']
SEAT = lambda p: np.interp(cKD(p), np.arange(len(SS)), SS)
from scipy.spatial import cKDTree
SS = np.linspace(0, LONG, 400); _T = cKDTree(_p(SS)); cKD = lambda p: _T.query(p)[1]
def seam(p): s = SEAT(p); w = (AT[1]-AT[0]); return np.abs(((s-AT[0])/w) % 1-.5)*w     # 0 = between two segments
def tiles(b, i):
    s0, w = AT[i], AT[1]-AT[0]; L = w*1.42
    def f(u, v):
        s = np.clip(s0-w*.62+L*v, 0, LONG); p, t, d, l, r = on(s); a = (u-.5)*2; q = a*1.72; ridge = np.abs(np.cos(u*np.pi*7)); R = r*(1.20+.20*v)+.013*ridge+.055*r/.1*np.clip(abs(a)-.72, 0, 1)/.28*(.5+.5*v)
        return p+d*np.cos(q)*R*.94+l*np.sin(q)*R*1.12+d*(.045*(np.clip(abs(a)-.70, 0, 1)/.3)**2)*(r/.1)
    b.sheet('tile', f, 21, 3, .020, ROOFS[i % len(ROOFS)], under='dark', uv=1.0)
    c = [on(s0-w*.55+L*x) for x in (0, .45, .95, 1.04)]; b.tube('ridge', [p+d*r*(1.20+.20*k)*.99 for (p, t, d, l, r), k in zip(c, (0, .45, .95, 1.0))], [.017, .019, .022, .010], 'ridge', 7, 2)
    b.lathe('ridge', [(0, -.012), (.024, -.010), (.027, .002), (.018, .012), (0, .013)], 'ridge', c[2][0]+c[2][2]*c[2][4]*1.42, c[2][2], n=9, more=1)
def leg(b, i, m):
    s0 = AT[i]; p, t, d, l, r = on(s0); up = i < KEEP; big = .245*(r/.1)**.6*(1 if i > 1 else .8); w = np.sin(i*1.05)*.25; l = l*m
    a = p+l*r*.80-d*r*.35; k = a+l*big*.52+d*big*(.30+.05*w)+t*big*(.10+.3*w); e = k+l*big*.42-d*big*.42+t*big*(.05+.35*w); f = e+l*big*.04-d*big*.55+t*big*(-.02+.2*w)
    if up: k = a+l*big*.62+np.array([0, big*(.34+.12*w), .02]); e = k+l*big*.45+np.array([0, -big*(.30-.1*w), big*.22]); f = e+l*big*.02+np.array([0, -big*.62, big*.16])
    for q in (k, e, f): q[1] = max(q[1], .012)
    b.tube(f'leg{i}_{"l" if m > 0 else "r"}' if up else 'legs', [a, k, e, f], [.027, .022, .016, .002], 'leg', 6, 3, uv=.55)
def roof(b):
    """The gate it has for a head: a hollow roof, corners high, tiles in rows, and a beast at each end of the ridge."""
    W, Z = .325, .200; mid = np.array([0, .962, .225])
    def f(u, v):
        a, s = (u-.5)*2, (v-.5)*2; k = 1-abs(s); h = .165*k**1.45; c = abs(a)**3.2*abs(s)**1.6; g = .010*np.abs(np.cos(u*np.pi*12))*min(1, abs(s)*3); w = W*(1-.24*k**.7)
        return mid+np.array([a*w*(1+.10*c), h+.120*c+g-.020*(1-abs(a)**2)*abs(s), s*Z*(1+.20*c)])
    b.sheet('roof', f, 38, 13, .026, 'slate', under='wood', uv=1.25)
    b.tube('roofridge', [mid+[x, .172+.030*abs(x/.23)**2, 0] for x in (-.235, -.12, 0, .12, .235)], [.026, .024, .023, .024, .026], 'ridge', 8, 3)
    for m in (1, -1):                                                       # the two beasts on the ridge bite into it and throw their tails up
        b.tube('roofridge', [mid+[x*m, y, z] for x, y, z in ((.200, .185, 0), (.262, .215, 0), (.300, .285, 0), (.268, .345, 0), (.222, .335, 0), (.228, .300, 0))], [.034, .036, .028, .021, .013, .003], 'ridge', 8, 4)
        for z in (1, -1): b.tube('roofridge', [f(.5+m*x*.5, .5+z*y*.5)+[0, .014, 0] for x, y in ((.80, .10), (.90, .45), (.965, .80), (1.0, 1.0))]+[f(.5+m*.5, .5+z*.5)+np.array([m*.045, .060, z*.030])], [.016, .017, .017, .015, .003], 'ridge', 7, 3)
    b.lathe('roofridge', [(0, -.01), (.030, 0), (.034, .022), (.018, .036), (.026, .056), (.012, .082), (0, .098)], 'jade', mid+[0, .180, 0], n=10, more=2)
def grown(b):
    b.skin('clay', '#5A4038', deep='#22161A', light='#B08A6E', brush=.14, grain=16, edge=.7, shade=.85); b.skin('dark', '#2A2026', deep='#0E0A10', light='#6A5A60', brush=.10, shade=.9); b.skin('belly', '#7A5C48', deep='#2E1E1E', light='#C9A47E', brush=.12, grain=20, edge=.6, shade=.8)
    b.skin('slate', '#48505A', deep='#1A1E28', light='#9FAEB2', brush=.18, grain=22, edge=.85); b.skin('moss', '#55603F', deep='#1E2A20', light='#A8B478', brush=.18, grain=18, edge=.7); b.skin('red', '#6E3A30', deep='#2A1418', light='#C08468', brush=.18, grain=22, edge=.8); b.skin('jade', '#3E6A5E', deep='#142C2C', light='#9AD0B4', brush=.14, grain=20, edge=.8); b.skin('ochre', '#7C6434', deep='#2E2018', light='#D0B26A', brush=.18, grain=22, edge=.8)
    b.skin('ridge', '#3A3F48', deep='#14161E', light='#9AA6AC', brush=.12, edge=.9); b.skin('wood', '#33201F', deep='#120A0E', light='#7A4C38', brush=.14, grain=30); b.skin('leg', '#33262A', deep='#120C10', light='#A07A66', brush=.10, edge=.9); b.skin('hook', '#6B5236', deep='#241A16', light='#E0C080', brush=.10, edge=.9); b.skin('lamp', '#7BF0AC', deep='#38C08A', light='#D4FFD0', brush=.03, shade=.1); b.skin('light', '#54E09C', deep='#1F9A78', light='#A8FFB8', brush=.18, grain=16, shade=.2); b.skin('lattice', '#6A4030', deep='#26141A', light='#C08A60', brush=.14, grain=30, edge=.8)
    n = 60; ss = np.linspace(.0, LONG, n); P = [on(s) for s in ss]; w = lambda s: 1-.16*np.exp(-(seam(_p(s)[None])[0]/.022)**2)
    for a in range(0, n-1, 10): q = slice(a, min(n, a+11)); b.limb([p[0] for p in P[q]], [p[4]*w(s) for p, s in zip(P[q], ss[q])], 'clay', .02, n=1)
    for i, s in enumerate(AT[:16]): p, t, d, l, r = on(s); b.ball(p-d*r*.42, (r*.80, r*.62, r*.80), 'belly', .03)
    for i in range(N): tiles(b, i); [leg(b, i, m) for m in (1, -1)]
    # the tail: two long feelers like a fork that rattles
    p, t, d, l, r = on(LONG-.02); mirror(lambda f, m: b.tube('fork', [p, p-t*.10+l*m*.05+d*.06, p-t*.22+l*m*.10+d*.18, p-t*.24+l*m*.13+d*.34], [.026, .024, .016, .002], 'leg', 7, 4)); [b.lathe('fork', [(0, -.016), (.030, -.010), (.034, .004), (.018, .016), (0, .018)], 'ochre', p-t*(.10+.05*j)+l*m*(.05+.02*j)+d*(.06+.055*j), t, n=9, more=1) for m in (1, -1) for j in range(3)]
    # the face, in the dark under the roof
    b.ball((0, .905, .245), (.170, .085, .130), 'dark', .05); b.ball((0, .860, .300), (.125, .070, .085), 'dark', .04); b.limb([(-.16, .955, .335), (0, .968, .372), (.16, .955, .335)], [.030, .034, .030], 'wood', .012)
    b.eye((.128, .905, .345), .036, (.42, -.05, 1), iris='#3CD890', white='#8CF7B8', pupil='#04140F', ring='#1C8A68', size=.98, dot=.60, slit=.34)
    b.limb([(.040, .946, .400), (.105, .950, .392), (.165, .924, .352), (.178, .895, .300)], [.012, .020, .020, .012], 'dark', .008, both=True)
    for x, y, z, r in ((.078, .912, .368, .019), (.038, .915, .382, .016), (0, .917, .386, .013), (.103, .868, .352, .012), (.066, .872, .372, .010)): mirror(lambda f, m: b.lathe('lamp', [(0, -r), (r*.75, -r*.62), (r, 0), (r*.75, r*.62), (0, r)], 'lamp', f(x, y, z), n=10, more=1, uv=1.6)) if x or 1 else 0
    b.ball((0, .818, .318), (.050, .014, .030), 'light', .004); b.limb([(.075, .800, .300), (.050, .770, .365), (0, .760, .385)], [.030, .026, .024], 'dark', .015, both=True)
    mirror(lambda f, m: [b.tube('fang', [f(x, .845, z), f(x*.95, .815, z+.012), f(x*.8, .785-h, z+.006)], [.010, .008, .001], 'hook', 6, 2) for x, z, h in ((.020, .375, .0), (.050, .362, .012), (.078, .338, .0))])
    # the hooks: as long as a man, from the corners of the gate round to the middle
    mirror(lambda f, m: (b.tube('hook_l' if m > 0 else 'hook_r', [f(.140, .860, .290), f(.215, .850, .350), f(.255, .765, .415), f(.215, .655, .455), f(.110, .590, .465), f(.020, .585, .455)], [.034, .033, .029, .023, .015, .002], 'hook', 9, 4), [b.tube('hook_l' if m > 0 else 'hook_r', [f(x, y, z), f(x-.032, y+.014, z+.006), f(x-.058, y+.018, z+.008)], [.013, .008, .001], 'hook', 6, 1) for x, y, z in ((.236, .780, .405), (.226, .715, .435), (.190, .655, .452), (.140, .618, .460))]))
    roof(b); mirror(lambda f, m: b.tube('feeler_l' if m > 0 else 'feeler_r', [f(.095, 1.02, .39), f(.165, 1.18, .46), f(.300, 1.335, .44), f(.480, 1.375, .34), f(.660, 1.300, .24), f(.760, 1.170, .22)], [.017, .014, .011, .009, .006, .001], 'leg', 6, 4))
    # the shutters on its breast: a window of lattice, one half opens up, the other down; behind it a green light
    b.ball((0, .600, .135), (.076, .135, .034), 'light', .004)
    for nm, y0, y1 in (('shut_u', .605, .735), ('shut_d', .465, .600)):
        g = lambda u, v: np.array([(u-.5)*.178, y0+(y1-y0)*v, .196-.030*((u-.5)*2)**2+(.735-(y0+(y1-y0)*v))*-.10+.030*0]); b.sheet(nm, g, 8, 6, .022, 'lattice', uv=1.9)
        b.patch(lambda p, n, q: np.maximum((np.abs((q[:, 0]*5) % 1-.5) < .33)*(np.abs((q[:, 1]*3) % 1-.5) < .33), 0)*(q[:, 0] > .1)*(q[:, 0] < .9)*(q[:, 1] > .08)*(q[:, 1] < .92), '#7FE8AC', on=nm, much=.9)
    G.paint(b, .010, '#D8FFD0', '#58D098', '#1A1418'); b.patch(lambda p, n, q: (1-smooth(seam(p), .008, .020))*(SEAT(p) < AT[-2])*(SEAT(p) > AT[1])*smooth(noise(p, 6), .35, .55), '#63D8A0', on='flesh', much=.85)
    b.patch(lambda p, n, q: smooth(.085-np.abs(p[:, 0]), 0, .02)*smooth(.145-np.abs(p[:, 1]-.60), 0, .03)*smooth(p[:, 2], .105, .125)*(.72+.28*noise(p, 14)), '#4CDC96', on='flesh', much=.95)   # what the window guards
    b.patch(lambda p, n, q: smooth(q[:, 1], .72, 1), '#8A5A34', on=['legs', 'fork']+[f'leg{i}_{m}' for i in range(KEEP) for m in 'lr'], much=.8)
    b.patch(lambda p, n, q: smooth(noise(p, 8)*.6+noise(p, 21)*.4, .56, .66)*smooth(n[:, 1], -.1, .5), '#6B7A48', on=['tile', 'roof', 'ridge', 'roofridge'], much=.55); b.patch(lambda p, n, q: (np.abs(np.cos(q[:, 0]*np.pi*(7))) < .18)*1., '#171A22', on='tile', much=.75); b.patch(lambda p, n, q: (np.abs(np.cos(q[:, 0]*np.pi*12)) < .20)*1., '#171A22', on='roof', much=.75); b.patch(lambda p, n, q: (n[:, 1] < -.05)*(np.abs(((q[:, 0]*17) % 1)-.5) < .22), '#7E4A34', on='roof', much=.9); b.patch(lambda p, n, q: (n[:, 1] < -.05)*(np.abs(np.abs(q[:, 1]-.5)-.30) < .035), '#A0603C', on='roof', much=.9)
G = Crust(6, 50, (-.2, .1, -.3), (.2, .8, .3), lambda p: smooth(p[:, 2], .02, .08)*(1-smooth(p[:, 1], .70, .78))*(np.abs(p[:, 0]) < .2)*.9)
raw('krakel_b', grown, size=2048, flesh=9000, face=1.8)
CARE['krakel_b'] = (('eye', 'lamp'), 1500); S = lambda *n, k=1.0: part('krakel_b', *n, k=k); legs = {f'w{m}{i+1}': S(f'leg{i}_{m}') for i in range(KEEP) for m in 'lr'}
def glow(p, c): return np.clip(S('lamp', 'eye')(p, c)+smooth(c[:, 1]-c[:, 0], .10, .24)*smooth(c[:, 1], .42, .68)*(1-S('shut_u', 'shut_d')(p, c))+.7*S('shut_u', 'shut_d')(p, c)+(1-S('shut_u', 'shut_d')(p, c))*(np.abs(p[:, 0]) < .078)*(np.abs(p[:, 1]-.60) < .13)*smooth(p[:, 2], .115, .135), 0, 1)
h = lambda s: ' '.join(f'{x:.3f}' for x in _p(s)); B = np.linspace(at0[5]+.02, LONG-.16, 10)
make('krakel', b=dict(tall=6.0*1.375, mid=.0, near=13500, middle=5600, far=2200, quality=56, glow=glow, shine=lambda p, c: .34*S('tile', 'roof', 'ridge', 'roofridge')(p, c)+.3*S('hook_l', 'hook_r')(p, c), eye=(0, 0, 0), lid='#2A2026', lift=0, light=1, vivid=1, fat={'chest': 1.2, 'hips': 1.2},
  stiff={**legs, 'head': S('roof', 'roofridge', 'lamp', 'fang'), 'ear_l': S('hook_l'), 'ear_r': S('hook_r'), 'pl1': S('shut_u'), 'pr1': S('shut_d')}, bones=f'''
    hips  -     {h(at0[5])}
    spine hips  {h(at0[4])}
    chest spine {h(at0[3])}
    neck  chest {h(at0[1])}
    head  neck  0 .880 .220      > 0 .880 .380
    jaw   head  0 .810 .270      > 0 .760 .390
    ear_l head  .150 .865 .290   > .200 .640 .430
    pl1   chest 0 .735 .165      > 0 .610 .185
    pr1   chest 0 .465 .160      > 0 .600 .185
    x_f_l  head .095 1.02 .39    > .230 1.27 .45
    x_f2_l x_f_l .230 1.27 .45   > .480 1.375 .34
    x_f3_l x_f2_l .480 1.375 .34 > .760 1.170 .22
'''+''.join(f'    wl{i+1} {"chest" if _p(AT[i])[1] > .42 else "spine"} {" ".join(f"{x:.3f}" for x in on(AT[i])[0]+on(AT[i])[3]*on(AT[i])[4]*.6)}\n' for i in range(KEEP))+''.join(f'    b{i+1} {f"b{i}" if i else "hips"} {h(s)}\n' for i, s in enumerate(B[:9]))+f'    tail1 b9 {h(B[9])}\n    tail2 tail1 {h(LONG-.02)} > {" ".join(f"{x:.3f}" for x in _p(LONG)+on(LONG)[2]*.2)}\n'))
