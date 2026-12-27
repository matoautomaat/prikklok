"""The Uninvited, of Elowen's hundred-year night: an old lady nobody gave a chair, grown into a giant of her own mending thread. Stooped, small tired head, a party
hat that went mouldy in a hundred years of waiting, half her face behind a veil the spiders made. Her dress is hanging thread held by thorn branches; more of them stand
up behind her shoulders. No hands: each forearm ends in one long needle, with its eye. In her chest, behind the grey, a ball of thread that is still gold.
Everything is made here; nothing from the library or from outside. Movements: web/sky/echo/beasts/uninvited.js. Real legs under the skirt (hl, hr), for she kneels and sits.
    python art/sky/forge/forge.py art/sky/forge/uninvited.py --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 11, .0036, 1024
t = lambda v: ' '.join(f'{x:.4f}' for x in v); sin, cos, pi = np.sin, np.cos, np.pi
HIPS, WAIST, CHEST, NECK, HC = (0, .520, -.010), (0, .590, -.018), (0, .690, -.026), (0, .785, .022), arr([0, .852, .092])
SH, EL, WR, TIP = arr([.098, .748, -.018]), arr([.196, .592, -.058]), arr([.236, .420, .030]), arr([.262, .142, .076])
HIP, KNEE, ANKLE, TOE = arr([.046, .500, -.008]), arr([.054, .275, .018]), arr([.058, .046, -.012]), arr([.064, .012, .070])
TIPPED = spin((1, 0, 0), 4); inhead = lambda q: HC+arr(q) @ TIPPED.T                                 # her head hangs a little
HAT, HATWAY = inhead([.012, .044, -.004]), unit(arr([.30, .92, -.10]))
CORE = arr([0, .694, .030])
BONES = f'''hips - {t(HIPS)}
spine hips {t(WAIST)}
chest spine {t(CHEST)}
neck chest {t(NECK)}
head neck {t(HC-[0, .030, .030])} > {t(HC+[0, .05, 0])}
''' + '\n'.join(f'''h{s}1 hips {t(HIP*m)}
h{s}2 h{s}1 {t(KNEE*m)}
h{s}3 h{s}2 {t(ANKLE*m)} > {t(TOE*m)}
p{s}1 chest {t(SH*m)}
p{s}2 p{s}1 {t(EL*m)}
p{s}3 p{s}2 {t(WR*m)} > {t(TIP*m)}
x_shawl_{s} chest {t(arr([.052, .742, .050])*m)} > {t(arr([.064, .520, .096])*m)}
x_thread_{s} p{s}2 {t(arr([.212, .530, -.040])*m)} > {t(arr([.206, .330, -.050])*m)}''' for s, m in (('l', arr([1, 1, 1])), ('r', arr([-1, 1, 1])))) + f'''
x_hair1 head {t(inhead([.034, -.004, -.014]))}
x_hair2 x_hair1 {t(inhead([.050, -.080, .000]))} > {t(inhead([.048, -.170, .020]))}
x_hem_f hips 0 .270 .125 > 0 .020 .175
x_hem_b hips 0 .270 -.150 > 0 .020 -.225'''
PACK = dict(tall=8.4, near=7000, middle=3800, far=1700, size=512, quality=80, soft=6, bones=BONES)
# ---- the skirt: one function, so the thorn branches can lie on it. a = round her (0 in front, + to her left), y = height
def skirt(a, y, off=0.):
    a, y = np.broadcast_arrays(arr(a), arr(y)); k = np.clip((.600-y)/.585, 0, 1); r = .052+.034*step(0, .20, k)+.046*k+.086*k**3.6; back = .5-.5*cos(a); fold = .015*k**.7*sin(a*9+1.6*sin(y*9)+.8*sin(a*2))+.006*k*sin(a*17+y*14)
    r = r+fold+off; return np.stack([sin(a)*r*1.02, y, cos(a)*r*.92-.016-.070*back*k**2.6], -1)
def wound(P, f, tilt=0., seed=0):
    """Thread wound round something: rounded strands with dark lines between them, not one like the next."""
    h = P[:, 1]+tilt*np.arctan2(P[:, 0], P[:, 2]+.02)+.006*noise(P, 9, seed); return .5+.5*cos(2*pi*(f*h+.35*noise(P, 16, seed+1)))
strand = lambda P, N: .0017*wound(P, 88, .010)+.0011*wound(P, 61, -.026, 5)-.0016*step(.45, .75, fbm(P, 24, 8))
def face():
    """In sizes of her head (.05 of her height); looks along z."""
    b = [ball((0, .18, -.12), (.80, .86, .90)), ball((0, -.36, .20), (.52, .62, .56)), ball((0, -.86, .44), (.20, .17, .20)), limb([(0, .16, .72), (0, -.12, .98), (0, -.30, 1.10)], [.10, .125, .13]), ball((0, -.34, 1.00), (.17, .10, .13))]
    for x in (1, -1):
        b += [ball((.46*x, -.14, .52), (.19, .15, .18)), limb([(.12*x, .36, .80), (.36*x, .27, .74), (.60*x, .06, .50)], [.085, .085, .06]), ball((.28*x, .10, .62), (.18, .125, .17)), limb([(.13*x, -.36, .86), (.27*x, -.60, .70), (.27*x, -.84, .50)], [.055, .06, .04])]     # cheek, sad brow, the lid, the fold beside her mouth
    f = melt(.10, *b); f = cut(f, limb([(-.27, -.70, .76), (-.12, -.625, .88), (0, -.61, .92), (.12, -.625, .88), (.27, -.70, .76)], [.02, .032, .034, .032, .02]), .03)          # her mouth: thin, its corners hang
    for x in (1, -1): f = cut(f, limb([(.14*x, .075, .80), (.29*x, .035, .82), (.44*x, -.02, .72)], [.022, .052, .022]), .03); f = cut(f, ball((.42*x, -.44, .62), (.17, .26, .14)), .14)
    return f
H = .055
def shape(s):
    V = arr
    # ---- her body: thin, bent, all wound thread; a hollow in her chest
    body = melt(.018, limb([HIPS, WAIST, CHEST, (0, .765, -.034), NECK], [.064, .050, .066, .056, .030], .86, n=14), ball((0, .752, -.052), (.088, .050, .056)), limb([SH*[-1, 1, 1], (0, .762, -.030), SH], [.034, .044, .034], n=10), limb([NECK, inhead([0, -.030, -.012])], [.026, .024], n=6))
    body = cut(body, ball(CORE+[0, 0, .026], (.040, .050, .050)), .008); s.solid('body', 'thread', body, 1000, strand, hold=lambda P: step(.10, .05, np.linalg.norm(P-CORE, axis=1)))
    s.solid('core', 'goldthread', ball(CORE+[0, -.002, -.004], (.036, .042, .030)), 170, lambda P, N: .0016*wound(P-CORE, 105, .030)+.001*wound((P-CORE)[:, [1, 0, 2]], 90, .02, 3), cell=.0026, bone='chest', dense=1.6)
    for i, (y0, y1, z) in enumerate(((.030, .012, .058), (.004, .020, .062), (-.020, -.034, .058), (.044, -.040, .062))): s.sweep(f'rib{i}', 'thread', [CORE+[-.046, y0, .012], CORE+[-.018, y0*.7+y1*.3, z-.008], CORE+[.018, y1*.7+y0*.3, z-.008], CORE+[.046, y1, .012]], [.0040, .0046, .0046, .0040], 4, 6, bone='chest', far=())
    arm = lambda k: melt(.010, limb([SH, SH*.45+EL*.55+[.006, 0, -.006], EL], [.031, .0235, .0205], n=10), limb([EL, EL*.55+WR*.45+[.004, 0, -.004], WR], [.0215, .0205, .0165], n=10), ball(EL+[.002, 0, -.004], .0235), ball(WR, .0185))
    s.solid('arm', 'thread', arm(0), 400, lambda P, N: .0017*wound(P, 92, .003, 2)+.0010*wound(P, 60, -.008, 6)-.0014*step(.5, .75, fbm(P, 26, 9)), both=True, twin=True)
    # ---- the needle, with its eye; thread still goes through it
    d = unit(TIP-WR); up = unit(np.cross(d, (1, 0, 0))); s.sweep('needle', 'steel', [WR-d*.022, WR+d*.02, WR+d*.10, WR+d*.20, TIP], [.0100, .0135, .0112, .0078, .0008], 7, 8, bone='pl3', both=True, twin=True, dense=1.3, middle=[0, 1, 3, 5, 7], far=[0, 3, 7])
    s.sweep('knot', 'goldthread', [WR+d*.012+q for q in (up*.017, V([.017, 0, 0]), -up*.017, V([-.017, 0, 0]), up*.0165+d*.007)], [.0042]*5, 4, 9, bone='pl3', both=True, twin=True, far=())
    # ---- head, hat, veil, hair
    s.solid('face', 'skin', moved(face(), HC, TIPPED, H), 1000, lambda P, N: -.0006*ridge(P, 95, 4)*step(.0, .4, fbm(P, 30, 2)), cell=.0016, bone='head', hold=lambda P: step(.010, .035, ((P-HC) @ TIPPED)[:, 2]), dense=2.6)
    e1 = unit(np.cross(HATWAY, (0, 0, 1))); s.wheel('hat', 'felt', [(0, 1), (.03, .985), (.10, .80), (.21, .50), (.33, .20), (.40, .02), (.37, -.02), (0, -.02)], HAT, HATWAY, R=.118, sides=12, rows=[0, 1, 3, 5, 6, 7], detail=lambda r, a, P: .012*sin(a*3+P[:, 2]*7), bone='head', dense=1.5, far=(6, [1, 5]))
    s.solid('pompon', 'wool', ball(HAT+HATWAY*.119, .0125), 70, lambda P, N: .002*noise(P, 260, 3), cell=.003, bone='head', far=())
    def veil(u, v): a = np.radians(4-262*u); y = 1.02-1.02*v**.9; R = .93+.10*v; top = np.sqrt(np.clip(1-np.clip(y, 0, 1)**2, 0, 1)); w = np.where(y > 0, top, 1.); fall = np.clip(v-.55, 0, 1); front = np.clip(cos(a), 0, 1); q = np.c_[sin(a)*(w*R+fall*.75), .20+y*.90-2.3*fall*(1-.25*front), cos(a)*(w*(R+.14*front)+fall*(.55-.75*(cos(a) < 0)*0))-.10]; return HC+(q*H) @ TIPPED.T
    r = np.random.default_rng(4); teeth = r.uniform(.70, 1., 15); s.cloth('veil', 'web', veil, (70, 40), 620, lambda u: np.interp(u*14, np.arange(15), teeth), folds=lambda u, v: .0045*sin(u*2*pi*8+2*v)*step(.35, .8, v), detail=lambda P, N: .0005*noise(P, 150, 2), bone='head', dense=1.3)
    s.mane('hair', 'hair', [inhead([.030+.006*i, .006-.004*i, .010-.012*i]) for i in range(4)], [(.35, -1, .25-.15*i) for i in range(4)], size=.0088, long=.175, fall=.8, wave=.16, sides=4, rows=6, seed=5)
    # ---- a shawl round her shoulders, two ends that hang
    def shawl(u, v): a = np.radians(28+304*u); k = v; r0 = .040+.092*k**.8; x = sin(a)*r0*(1+.28*k); z = cos(a)*r0*.86-.004-.034*(1-k)*0-.016; return np.c_[x, .800-.012*cos(a)*(1-k)-.135*k**1.5-.010*k*(np.abs(sin(a))), z+.022*(1-k)]
    teeth2 = r.uniform(.74, 1., 19); s.cloth('shawl', 'shawl', shawl, (80, 26), 620, lambda u: np.interp(u*18, np.arange(19), teeth2), folds=lambda u, v: .006*sin(u*2*pi*9+v*2)*step(.1, .7, v), detail=lambda P, N: .0010*wound(P, 80, .05))
    def end(u, v): return np.c_[.040+.040*u+.012*v+.004*sin(v*7), .765-.240*v, .052+.046*v**.8+.008*sin(u*pi)+.004*sin(v*9)-.022*u]
    s.cloth('end', 'shawl', end, (14, 40), 90, lambda u: .84+.16*sin(u*9)**2, detail=lambda P, N: .0010*wound(P, 80, .05), bone='x_shawl_l', both=True, twin=True)
    # ---- the skirt of hanging thread, torn at the hem; strands that hang over it
    n = 34; teeth3 = r.uniform(.80, 1., n)*np.where(np.arange(n) % 2, 1, .93); teeth3[-1] = teeth3[0]
    s.cloth('skirt', 'strands', lambda u, v: skirt(pi+2*pi*u, .604-.592*v), (170, 60), 1250, lambda u: np.interp(u*(n-1), np.arange(n), teeth3), detail=lambda P, N: .0019*(.5+.5*cos(np.arctan2(P[:, 0], P[:, 2]+.03)*96+5*noise(P*[1, .22, 1], 26, 4))))
    teeth4 = r.uniform(.50, 1., 23); teeth4[-1] = teeth4[0]; s.cloth('over', 'tatter', lambda u, v: skirt(pi*.8+2*pi*u, .612-.300*v, .0075+.010*v), (140, 40), 640, lambda u: np.interp(u*22, np.arange(23), teeth4), detail=lambda P, N: .0017*(.5+.5*cos(np.arctan2(P[:, 0], P[:, 2]+.03)*88+5*noise(P*[1, .25, 1], 24, 9))))
    a = np.linspace(0, 2*pi, 16, endpoint=False)+r.uniform(-.12, .12, 16); y = r.uniform(.225, .36, 16); s.mane('locks', 'strands', skirt(a, y, .001), np.c_[sin(a)*.32, -np.ones(16), cos(a)*.30], size=.0105, long=.17, fall=.35, wave=.10, sides=3, rows=5, seed=7, far=())
    # ---- thorn: two branches that climb round the skirt, five that stand up behind her shoulders
    s.sweep('girdle', 'thorn', skirt(np.linspace(-.2, 2*pi+.5, 14), .596+.010*sin(np.linspace(0, 9, 14)), .006), [.0085, .0090, .0085, .0060], 5, 14, detail=lambda q, b: .16*sin(q*60+b*2))
    def branch(name, path, radii, rows, every, size, seed, **k):
        s.sweep(name, 'thorn', path, radii, 5, rows, detail=lambda q, b: .16*sin(q*60+b*2)+.08*sin(b*3), **k); C = smooth_line(path, 60); q = np.random.default_rng(seed)
        for i in range(3, 57, every): d_ = unit(np.gradient(C, axis=0)[i]); o = unit(np.cross(d_, q.normal(size=3))); rad = np.interp(i/59, np.linspace(0, 1, len(radii)), radii); z = size*q.uniform(.75, 1.25); s.sweep(f'{name}_{i}', 'spike', [C[i]+o*rad*.4, C[i]+o*(rad+z*.55)+d_*z*.10, C[i]+o*(rad+z)-d_*z*.30], [z*.24, z*.13, z*.01], 3, 3, same='spike', **{**k, 'middle': None, 'far': ()})
    for j, (a0, a1, y0, y1) in enumerate(((-.5, 4.6, .055, .520), (2.7, 7.4, .030, .430))): q = np.linspace(0, 1, 13); branch(f'vine{j}', skirt(a0+(a1-a0)*q, y0+(y1-y0)*q**.85, .0065), [.0100, .0095, .0080, .0062, .0030], 20, 6, .026, 20+j, middle=None)
    for j, (x, h, z, w) in enumerate(((-.165, .905, -.085, .0080), (-.092, .975, -.125, .0092), (.012, .945, -.150, .0078), (.104, .990, -.120, .0092), (.186, .890, -.080, .0078))):
        root = V([x*.34, .760-.010*abs(j-2), -.080]); branch(f'crown{j}', [root, root*.55+V([x*.75, .830, z-.030])*.45, V([x*.92, .5*h+.42, z-.018]), V([x, h, z+.020]), V([x*.86, h+.018, z+.052])], [w*1.15, w, w*.72, w*.40, w*.10], 8, 9, .026, 40+j, bone='chest', far=[0, 3, 5, 7])
    # ---- threads from her forearms, and old house shoes
    s.mane('loose', 'strands', [EL*(1-q)+WR*q+[-.004, -.016, -.006] for q in (.10, .28, .46, .62)], [(-.05, -1, -.08)]*4, size=.0062, long=.19, fall=.5, wave=.16, sides=3, rows=5, seed=9, bone='x_thread_l', both=True, twin=True, far=())
    s.solid('shoe', 'wool', melt(.008, ball(ANKLE*.5+TOE*.5+[0, .002, .012], (.024, .018, .046)), ball(ANKLE+[0, -.014, .0], (.020, .026, .026))), 70, cell=.004, bone='hl3', both=True, twin=True)
def paint(B):
    from coat import hexa, mix, ramp, ss, cloth, hair, shut; P = B.P*B.h; n = B.n; lift = lambda c, k: c*k
    def thread(B, m, cols=('#241f2e', '#4d4359', '#82768a', '#beb2ba'), seed=1, much=0.): v = .40+.55*(B.fbm(8, seed, m=m)-.5)+.55*B.slope[m]+.10*n[m, 1]+much; c = ramp(v, *cols); c = mix(c, hexa('#8a7a55'), .30*ss(.55, .72, B.fbm(13, seed+7, m=m))); return mix(c, hexa(cols[0]), .55*B.hollow[m])*shut(B, m, .34)
    def strands(B, m):
        y = P[m][:, 1]; f = np.arctan2(P[m][:, 0], P[m][:, 2]+.02); w = B.fbm(5, 3, m=m); g = .5+.5*np.sin(f*84+7*w+3*np.sin(y*5)); v = .33+.26*g+.40*(w-.5)+.45*B.slope[m]+.16*(y-.25); c = ramp(v, '#1c1826', '#443a52', '#786b80', '#b5a8b0'); c = mix(c, hexa('#0f0c14'), .55*ss(.16, .02, y)); return mix(c, hexa('#a08a58'), .55*ss(.80, .97, g)*ss(.50, .66, B.fbm(7, 12, m=m)))*shut(B, m, .3)
    def tatter(B, m):
        y = P[m][:, 1]; f = np.arctan2(P[m][:, 0], P[m][:, 2]+.02); w = B.fbm(6, 13, m=m); g = .5+.5*np.sin(f*76+6*w); v = .42+.24*g+.40*(w-.5)+.45*B.slope[m]-.5*(.60-y)*.6; c = ramp(v, '#2c2638', '#584d68', '#887c94', '#c2b8c6'); return mix(c, hexa('#c9a258'), .70*ss(.86, .98, g)*ss(.48, .62, B.fbm(7, 22, m=m)))*shut(B, m, .3)
    def goldthread(B, m): v = .52+.5*(B.fbm(16, 2, m=m)-.5)+.6*B.slope[m]; return mix(ramp(v, '#5a2c08', '#b8741a', '#f0b840', '#fff2bc'), hexa('#4a2206'), .75*B.hollow[m])
    def steel(B, m): k = np.clip((WR[1]-P[m][:, 1])/.28, 0, 1); v = .40+.45*(B.fbm(11, 6, m=m)-.5)+.45*B.slope[m]+.35*k+.14*n[m, 0]; c = ramp(v, '#1b1c26', '#4a4d5e', '#8d92a2', '#e4e6ea'); return mix(c, hexa('#6e4630'), .55*ss(.55, .72, B.fbm(17, 9, m=m))*(1-k))
    def thorn(B, m): v = .38+.6*(B.fbm(15, 4, m=m)-.5)+.45*B.slope[m]+.14*n[m, 1]; c = ramp(v, '#120d10', '#2c1f22', '#54403a', '#8c7460'); return mix(c, hexa('#4c5a3c'), .35*ss(.52, .7, B.fbm(10, 14, m=m)))*shut(B, m, .3)
    def spike(B, m): return ramp(.45+.5*B.slope[m]+.4*(B.fbm(20, 3, m=m)-.5), '#3a2426', '#74504a', '#b08e7c', '#dcc6ae')
    def web(B, m): v = .55+.6*(B.fbm(9, 5, m=m)-.5)+.45*B.slope[m]; c = ramp(v, '#4e4a5a', '#8b8796', '#bdb9c0', '#e6e2e2'); q = P[m]-HC; a = np.arctan2(q[:, 0], q[:, 2]); l = np.abs(((a*4.5+.6*np.sin(q[:, 1]*70)) % 1)-.5); h = np.abs(((q[:, 1]*52+.35*np.cos(a*4.5*2*pi)) % 1)-.5); return mix(mix(c, hexa('#5a5566'), .30), hexa('#f4f0ee'), .65*np.maximum(ss(.10, .03, l), ss(.10, .03, h)))*shut(B, m, .25)
    def shawl(B, m): v = .42+.55*(B.fbm(10, 8, m=m)-.5)+.5*B.slope[m]; c = ramp(v, '#231a2e', '#46364f', '#745c74', '#a88f9c'); g = np.abs(((P[m][:, 1]*22+P[m][:, 0]*9) % 1)-.5); return mix(c, hexa('#b98f88'), .38*ss(.16, .06, g))*shut(B, m, .3)
    def felt(B, m):
        q = P[m]-HAT; h = q @ HATWAY; w = np.arctan2(q @ unit(np.cross(HATWAY, (0, 0, 1))), q[:, 2]); band = ((h*26+w*.32) % 1) < .5; c = np.where(band[:, None], hexa('#9c5a66'), hexa('#b9ab8c'))*(.76+.5*(B.fbm(14, 6, m=m)-.35)+.25*B.slope[m])[:, None]; mould = ss(.40, .60, B.fbm(17, 21, m=m)+.12*ss(.05, 0, h)); return mix(c, ramp(.3+.8*(B.fbm(46, 2, m=m)-.2), '#3b4a42', '#6f8372', '#a9b7a0'), .80*mould)*shut(B, m, .3)
    def wool(B, m): return mix(ramp(.5+B.fbm(60, 3, m=m)-.5, '#6c7a68', '#a4a88f', '#d8ceb0'), hexa('#4a4152'), 1.*(P[m][:, 1] < .5)*.85)
    def skin(B, m):
        q = ((P[m]-HC) @ TIPPED)/H; v = .56+.40*(B.fbm(16, 7, m=m)-.5)+.40*B.slope[m]+.10*n[m, 1]; c = ramp(v, '#5a4654', '#947c86', '#c4aeac', '#e8d8cc'); x = np.abs(q[:, 0]); front = ss(.2, .5, q[:, 2])
        c = mix(c, hexa('#5b3f56'), .62*front*np.exp(-((x-.30)/.20)**2-((q[:, 1]-.02)/.17)**2)); c = mix(c, hexa('#a8666a'), .32*front*np.exp(-((x-.46)/.16)**2-((q[:, 1]+.22)/.15)**2)); c = mix(c, hexa('#a8666a'), .30*np.exp(-(x/.16)**2-((q[:, 1]+.32)/.14)**2)*front)
        lid = q[:, 1]-(.085-.24*(x-.12)*(x > .12)-.02); e = front*ss(.046, .016, np.abs(lid+.020))*ss(.10, .16, x)*ss(.48, .42, x); c = mix(c, hexa('#2a1420'), front*ss(.062, .030, np.abs(lid))*ss(.09, .14, x)*ss(.52, .44, x)); c = mix(c, hexa('#ffd98a'), e); mouth = front*ss(.045, .018, np.abs(q[:, 1]+.615+1.1*x*x))*ss(.30, .22, x); c = mix(c, hexa('#3c2230'), .85*mouth); eyes[m] = e; return c*shut(B, m, .25)
    eyes = np.zeros(len(P)); C = B.base(thread=thread, strands=strands, tatter=tatter, goldthread=goldthread, steel=steel, thorn=thorn, spike=spike, web=web, shawl=shawl, felt=felt, wool=wool, skin=skin, hair=dict(cols=('#4c4654', '#837c88', '#b9b2b6', '#e4dedc')), seed=3)
    # gold shines through round the hollow of her chest
    m = B.on('body'); d = np.linalg.norm((P[m]-CORE-[0, 0, .02])/[1, 1, .8], axis=1); warm = ss(.085, .045, d)*(P[m][:, 2] > .0); g = warm*ss(.52, .70, B.fbm(22, 31, m=m)+.25*B.slope[m]); C[m] = mix(C[m], hexa('#7a4c1c'), .35*warm); C[m] = mix(C[m], hexa('#f0b848'), .8*g); C = B.lit(C)
    B.glow[m] = .6*g; k = B.on('core'); B.glow[k] = .30+.45*np.clip(C[k].max(1)-.35, 0, 1); B.glow[B.on('knot')] = .35; B.glow = np.maximum(B.glow, .9*eyes); B.shine[B.on('needle')] = .5; return C
