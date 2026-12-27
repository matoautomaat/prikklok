"""The Uninvited, of Elowen's hundred-year night: an old lady nobody gave a chair, grown into a giant of her own mending thread. A small head on a long bent neck, a party
hat gone grey in a hundred years of waiting, and over more than half her face a veil the spiders made, down to her waist; behind it one eye that is still gold. Her dress is
hanging thread that drags over the ground with the roots of the thorn: no feet. Five thorn branches bend over her like the ribs of an umbrella, cobweb between them. No
hands: each long forearm ends in one needle, with its eye. In her chest, behind the grey, a ball of thread that is still gold; it also runs, dull, round her arms and neck,
and shines there when she unravels. Everything is made here; nothing from the library or from outside. Movements: web/sky/echo/beasts/uninvited.js.
    python art/sky/forge/forge.py art/sky/forge/uninvited.py --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 11, .0036, 1024
t = lambda v: ' '.join(f'{x:.4f}' for x in v); sin, cos, pi = np.sin, np.cos, np.pi
HIPS, WAIST, CHEST, NECK, HC = (0, .520, -.010), (0, .590, -.018), (0, .680, -.026), (0, .768, -.012), arr([0, .868, .102])
SH, EL, WR, TIP = arr([.094, .738, -.020]), arr([.206, .548, -.074]), arr([.250, .330, .020]), arr([.290, .034, .088])
HIP, KNEE, ANKLE, TOE = arr([.046, .500, -.008]), arr([.054, .275, .018]), arr([.058, .046, -.012]), arr([.064, .012, .070])
TIPPED = spin((1, 0, 0), 4); inhead = lambda q: HC+arr(q) @ TIPPED.T                                 # her head hangs a little
HAT, HATWAY = inhead([.010, .038, -.004]), unit(arr([.34, .92, -.12]))
BENT = arr([HAT, HAT+HATWAY*.026, HAT+HATWAY*.050+[.004, 0, 0], HAT+HATWAY*.069+[.018, 0, .004], HAT+HATWAY*.074+[.037, -.007, .008]])       # the party hat of ../uninvited_lady.py, a hundred years on: sat on, its tip bent
CORE = arr([0, .682, .030])
VEIL = arr([[-.034, .835, .100], [-.070, .745, .090], [-.082, .590, .100]])                                 # how the long end of the veil hangs: over her right shoulder, to her waist
BONES = f'''hips - {t(HIPS)}
spine hips {t(WAIST)}
chest spine {t(CHEST)}
neck chest {t(NECK)}
head neck {t(HC-[0, .030, .034])} > {t(HC+[0, .05, 0])}
''' + '\n'.join(f'''h{s}1 hips {t(HIP*m)}
h{s}2 h{s}1 {t(KNEE*m)}
h{s}3 h{s}2 {t(ANKLE*m)} > {t(TOE*m)}
p{s}1 chest {t(SH*m)}
p{s}2 p{s}1 {t(EL*m)}
p{s}3 p{s}2 {t(WR*m)} > {t(TIP*m)}
x_shawl_{s} chest {t(arr([.052, .742, .050])*m)} > {t(arr([.064, .520, .096])*m)}
x_thread_{s} p{s}2 {t(arr([.222, .470, -.050])*m)} > {t(arr([.218, .250, -.060])*m)}''' for s, m in (('l', arr([1, 1, 1])), ('r', arr([-1, 1, 1])))) + f'''
x_hair1 head {t(VEIL[0])}
x_hair2 x_hair1 {t(VEIL[1])} > {t(VEIL[2])}
x_hem_f hips 0 .270 .125 > 0 .020 .175
x_hem_b hips 0 .270 -.150 > 0 .020 -.225'''
PACK = dict(tall=8.4*1.05, near=7000, middle=3800, far=1700, size=512, quality=80, soft=6, only={'skirt': ['hips', 'spine', 'hl', 'hr', 'x_hem'], 'girdle': ['hips', 'spine']}, like={'over': 'skirt', 'drag': 'skirt', 'locks': 'skirt', 'vine': 'skirt', 'over_': 'skirt'}, along={'fall': [('head', .850), ('x_hair1', .775), ('x_hair2', .660)]}, bones=BONES)
# ---- the skirt: one function, so the thorn branches can lie on it. a = round her (0 in front, + to her left), y = height
def skirt(a, y, off=0.):
    a, y = np.broadcast_arrays(arr(a), arr(y)); k = np.clip((.600-y)/.585, 0, 1); r = .052+.034*step(0, .20, k)+.044*k+.120*k**4.2; back = .5-.5*cos(a); fold = .015*k**.7*sin(a*9+1.6*sin(y*9)+.8*sin(a*2))+.006*k*sin(a*17+y*14)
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
H = .046
def shape(s):
    V = arr
    # ---- her body: thin, bent, all wound thread; a hollow in her chest
    body = melt(.018, limb([HIPS, WAIST, CHEST, (0, .752, -.036), NECK], [.064, .050, .066, .056, .030], .86, n=14), ball((0, .742, -.054), (.088, .050, .056)), limb([SH*[-1, 1, 1], (0, .750, -.032), SH], [.034, .044, .034], n=10), limb([(0, .752, -.034), NECK, (0, .806, .026), (0, .834, .064), inhead([0, -.022, -.014])], [.034, .029, .0205, .0185, .021], n=16))
    body = cut(body, ball(CORE+[0, 0, .026], (.040, .050, .050)), .008); s.solid('body', 'thread', body, 1000, strand, hold=lambda P: step(.10, .05, np.linalg.norm(P-CORE, axis=1)))
    s.solid('core', 'goldthread', ball(CORE+[0, -.002, -.004], (.036, .042, .030)), 170, lambda P, N: .0016*wound(P-CORE, 105, .030)+.001*wound((P-CORE)[:, [1, 0, 2]], 90, .02, 3), cell=.0026, bone='chest', dense=1.6)
    for i, (y0, y1, z) in enumerate(((.030, .012, .058), (.004, .020, .062), (-.020, -.034, .058), (.044, -.040, .062))): s.sweep(f'rib{i}', 'thread', [CORE+[-.046, y0, .012], CORE+[-.018, y0*.7+y1*.3, z-.008], CORE+[.018, y1*.7+y0*.3, z-.008], CORE+[.046, y1, .012]], [.0040, .0046, .0046, .0040], 4, 6, bone='chest', far=())
    arm = lambda k: melt(.010, limb([SH, SH*.45+EL*.55+[.006, 0, -.006], EL], [.0260, .0175, .0150], n=10), limb([EL, EL*.55+WR*.45+[.004, 0, -.004], WR], [.0155, .0140, .0120], n=10), ball(EL+[.002, 0, -.004], .0180), ball(WR, .0145))
    s.solid('arm', 'thread', arm(0), 400, lambda P, N: .0017*wound(P, 92, .003, 2)+.0010*wound(P, 60, -.008, 6)-.0014*step(.5, .75, fbm(P, 26, 9)), both=True, twin=True)
    arm_ = smooth_line(arr([SH, SH*.45+EL*.55+[.006, 0, -.006], EL, EL*.55+WR*.45+[.004, 0, -.004], WR]), 60); rad = np.interp(np.linspace(0, 1, 60), [0, .5, 1], [.027, .0178, .0135])
    def round_(name, C, R, i0, i1, turns, off, bone, a0=0., **k):
        i = np.linspace(i0, i1, int(5*turns)+1); c = np.stack([np.interp(i, np.arange(len(C)), C[:, j]) for j in range(3)], 1); D = unit(np.gradient(c, axis=0)); x = unit(np.cross(D, (0, 0, 1))); z = np.cross(D, x); a = a0+np.linspace(0, 2*pi*turns, len(i))[:, None]; b = np.interp(i, np.arange(len(C)), R)+.0022+off*sin(np.linspace(0, pi, len(i)))**2
        s.sweep(name, 'oldgold', c+(x*cos(a)+z*sin(a))*b[:, None], [.0026, .0036, .0036, .0012], 3, len(i)+3, bone=bone, far=(), **k)
    for j, (i0, i1, n, off, b, a0) in enumerate(((3, 25, 2.2, .010, 'pl1', 0), (31, 45, 1.6, .004, 'pl2', 1), (40, 58, 2., .015, 'pl2', 3))): round_(f'wind{j}', arm_, rad, i0, i1, n, off, b, a0, both=True, twin=True)
    neck_ = smooth_line(arr([NECK, (0, .806, .026), (0, .834, .064), inhead([0, -.022, -.014])]), 30); round_('windn', neck_, np.interp(np.arange(30), [0, 12, 29], [.029, .0205, .020]), 1, 26, 2.4, .003, 'neck')
    # ---- the needle, with its eye; thread still goes through it
    d = unit(TIP-WR); up = unit(np.cross(d, (1, 0, 0))); s.sweep('needle', 'steel', [WR-d*.022, WR+d*.02, WR+d*.10, WR+d*.20, TIP], [.0085, .0118, .0096, .0068, .0008], 7, 8, bone='pl3', both=True, twin=True, dense=1.3, middle=[0, 1, 3, 5, 7], far=[0, 3, 7])
    s.sweep('knot', 'goldthread', [WR+d*.012+q for q in (up*.014, V([.014, 0, 0]), -up*.014, V([-.014, 0, 0]), up*.0138+d*.007)], [.0038]*5, 4, 9, bone='pl3', both=True, twin=True, far=())
    # ---- head, hat, veil, hair
    s.solid('face', 'skin', moved(face(), HC, TIPPED, H), 1000, lambda P, N: -.0006*ridge(P, 95, 4)*step(.0, .4, fbm(P, 30, 2)), cell=.0016, bone='head', hold=lambda P: step(.010, .035, ((P-HC) @ TIPPED)[:, 2]), dense=2.6)
    s.solid('hat', 'felt', limb(BENT, [.0370, .0290, .0205, .0128, .0050], n=18), 210, lambda P, N: -.0016*step(.5, .75, ridge(P, 60, 8))+.0012*noise(P, 70, 4), cell=.0026, bone='head', dense=1.6)
    s.solid('pompon', 'wool', ball(BENT[-1]+[.004, -.002, .003], .0125), 80, lambda P, N: .002*noise(P, 260, 3), cell=.003, bone='head', far=())
    s.solid('eye', 'goldthread', ball(HC+(arr([-.31, .03, .93])*H) @ TIPPED.T, .0092), 100, cell=.0018, bone='head', dense=1.2)
    r = np.random.default_rng(4); teeth = r.uniform(.62, 1., 17)
    def veil(u, v): a = np.radians(20-262*u); y = 1.02-1.06*v**.9; R = .95+.12*v; top = np.sqrt(np.clip(1-np.clip(y, 0, 1)**2, 0, 1)); w = np.where(y > 0, top, 1.); fall = np.clip(v-.55, 0, 1); front = np.clip(cos(a), 0, 1); q = np.c_[sin(a)*(w*R+fall*.75), .20+y*.92-2.5*fall*(1-.25*front), cos(a)*(w*(R+.16*front)+fall*.60)-.10]; return HC+(q*H) @ TIPPED.T
    spots = np.c_[r.uniform(.05, .95, 9), r.uniform(.50, .92, 9), r.uniform(.022, .045, 9)]; away = lambda u, v, S, k=1.: np.any([((u-a)*k)**2+((v-b)*.8)**2 < c*c for a, b, c in S], 0)
    s.cloth('veil', 'web', veil, (80, 44), 520, lambda u: np.interp(u*16, np.arange(17), teeth), folds=lambda u, v: .0040*sin(u*2*pi*8+2*v)*step(.35, .8, v), detail=lambda P, N: .0005*noise(P, 150, 2), bone='head', dense=1.3, holes=lambda u, v: away(u, v, spots) | (((u-.155)/.060)**2+((v-.735)/.105)**2 < 1))
    path = smooth_line(arr([inhead([-.040, .012, .004]), VEIL[0]+[-.012, 0, .010], VEIL[1]+[-.012, .010, .008], (VEIL[1]+VEIL[2])/2+[-.004, 0, .010], VEIL[2]+[.004, -.020, .004]]), 60)
    def fall(u, v): c = np.stack([np.interp(v*59, np.arange(60), path[:, j]) for j in range(3)], 1); w = np.interp(v, [0, .25, .5, 1], [.040, .066, .088, .062]); e = (u-.5)*w; return c+np.c_[e*.80, -.012*np.abs(u-.5)*0, -e*.75-.05*(u-.5)**2]
    teeth5 = r.uniform(.66, 1., 12); spots2 = np.c_[r.uniform(.12, .88, 11), r.uniform(.25, .9, 11), r.uniform(.05, .10, 11)]
    s.cloth('fall', 'web', fall, (30, 70), 330, lambda u: np.interp(u*11, np.arange(12), teeth5), folds=lambda u, v: .0055*sin(u*2*pi*2.5+3*v), holes=lambda u, v: np.any([((u-a)*.9)**2+((v-b)*2.6)**2 < c*c for a, b, c in spots2], 0), dense=1.1)
    s.mane('hair', 'hair', [inhead([.028+.005*i, .010-.004*i, .012-.013*i]) for i in range(4)], [(.30, -1, .15-.12*i) for i in range(4)], size=.0070, long=.085, fall=.8, wave=.18, sides=4, rows=5, seed=5, bone='head')
    # ---- a shawl round her shoulders, two ends that hang
    def shawl(u, v): a = np.radians(28+304*u); k = v; r0 = .040+.092*k**.8; x = sin(a)*r0*(1+.28*k); z = cos(a)*r0*.86-.004-.034*(1-k)*0-.016; return np.c_[x, .786-.012*cos(a)*(1-k)-.130*k**1.5-.010*k*(np.abs(sin(a))), z+.022*(1-k)]
    teeth2 = r.uniform(.74, 1., 19); s.cloth('shawl', 'shawl', shawl, (80, 26), 620, lambda u: np.interp(u*18, np.arange(19), teeth2), folds=lambda u, v: .006*sin(u*2*pi*9+v*2)*step(.1, .7, v), detail=lambda P, N: .0010*wound(P, 80, .05))
    def end(u, v): return np.c_[.040+.040*u+.012*v+.004*sin(v*7), .752-.235*v, .052+.046*v**.8+.008*sin(u*pi)+.004*sin(v*9)-.022*u]
    s.cloth('end', 'shawl', end, (14, 40), 90, lambda u: .84+.16*sin(u*9)**2, detail=lambda P, N: .0010*wound(P, 80, .05), bone='x_shawl_l', both=True, twin=True)
    # ---- the skirt of hanging thread, torn at the hem; strands that hang over it
    n = 34; teeth3 = r.uniform(.80, 1., n)*np.where(np.arange(n) % 2, 1, .93); teeth3[-1] = teeth3[0]
    s.cloth('skirt', 'strands', lambda u, v: skirt(pi+2*pi*u, .604-.598*v), (170, 60), 1250, lambda u: np.interp(u*(n-1), np.arange(n), teeth3), detail=lambda P, N: .0019*(.5+.5*cos(np.arctan2(P[:, 0], P[:, 2]+.03)*96+5*noise(P*[1, .22, 1], 26, 4))))
    teeth4 = r.uniform(.50, 1., 23); teeth4[-1] = teeth4[0]; s.cloth('over', 'tatter', lambda u, v: skirt(pi*.8+2*pi*u, .612-.300*v, .0075+.010*v), (140, 40), 640, lambda u: np.interp(u*22, np.arange(23), teeth4), detail=lambda P, N: .0017*(.5+.5*cos(np.arctan2(P[:, 0], P[:, 2]+.03)*88+5*noise(P*[1, .25, 1], 24, 9))))
    a = np.linspace(0, 2*pi, 16, endpoint=False)+r.uniform(-.12, .12, 16); y = r.uniform(.225, .36, 16); s.mane('locks', 'strands', skirt(a, y, .001), np.c_[sin(a)*.32, -np.ones(16), cos(a)*.30], size=.0105, long=.17, fall=.35, wave=.10, sides=3, rows=5, seed=7, far=())
    # ---- thorn: two branches that climb round the skirt, five that stand up behind her shoulders
    s.sweep('girdle', 'thorn', skirt(np.linspace(-.2, 2*pi+.5, 14), .596+.010*sin(np.linspace(0, 9, 14)), .006), [.0085, .0090, .0085, .0060], 5, 14, detail=lambda q, b: .16*sin(q*60+b*2))
    def branch(name, path, radii, rows, every, size, seed, **k):
        s.sweep(name, 'thorn', path, radii, 5, rows, detail=lambda q, b: .16*sin(q*60+b*2)+.08*sin(b*3), **k); C = smooth_line(path, 60); q = np.random.default_rng(seed)
        for i in range(3, 57, every): d_ = unit(np.gradient(C, axis=0)[i]); o = unit(np.cross(d_, q.normal(size=3))); rad = np.interp(i/59, np.linspace(0, 1, len(radii)), radii); z = size*q.uniform(.75, 1.25); s.sweep(f'{name}_{i}', 'spike', [C[i]+o*rad*.4, C[i]+o*(rad+z*.55)+d_*z*.10, C[i]+o*(rad+z)-d_*z*.30], [z*.24, z*.13, z*.01], 3, 3, same='spike', **{**k, 'middle': None, 'far': ()})
    for j, (a0, a1, y0, y1) in enumerate(((-.5, 4.6, .055, .520), (2.7, 7.4, .030, .430))): q = np.linspace(0, 1, 13); branch(f'vine{j}', skirt(a0+(a1-a0)*q, y0+(y1-y0)*q**.85, .0065), [.0100, .0095, .0080, .0062, .0030], 20, 6, .026, 20+j, middle=None)
    ribs = []
    for j, (x, h, z, f, w) in enumerate(((-.250, .930, -.060, .13, .0088), (-.135, 1.030, -.110, .22, .0112), (.006, .985, -.165, .10, .0086), (.120, 1.045, -.105, .25, .0110), (.262, .900, -.055, .16, .0096))):
        root = V([x*.22, .738-.010*abs(j-2), -.080]); p = [root, root*.5+V([x*.62, .820, z-.045])*.5, V([x*.80, .42*h+.44, z-.040]), V([x*.98, h-.012, z+.040]), V([x*1.02, h, z+.55*f]), V([x*.94, h-.050, z+f])]; ribs.append(smooth_line(V(p), 40)); branch(f'crown{j}', p, [w*1.2, w*1.05, w*.85, w*.62, w*.36, w*.08], 10, 11 if j % 2 else 15, .034, 40+j, bone='chest', far=[0, 3, 5, 7, 9])
    for j in range(4):
        for i0, i1, sag in ((17, 19, .022), (25, 23, .030), (33, 34, .034)): p, q = ribs[j][i0], ribs[j+1][i1]; k = np.linspace(0, 1, 5)[:, None]; s.sweep(f'net{j}_{i0}', 'web', p+(q-p)*k-[0, sag, 0]*(4*k*(1-k)), [.0040, .0032, .0040], 3, 4, bone='chest', middle=[0, 3], far=())
    # ---- threads from her forearms, and old house shoes
    s.mane('loose', 'strands', [EL*(1-q)+WR*q+[-.004, -.016, -.006] for q in (.10, .28, .46, .62)], [(-.05, -1, -.08)]*4, size=.0062, long=.19, fall=.5, wave=.16, sides=3, rows=5, seed=9, bone='x_thread_l', both=True, twin=True, far=())
    # ---- what drags: threads out of the hem and roots of the thorn over the ground; loose threads that stand off to the sides
    a = np.linspace(0, 2*pi, 18, endpoint=False)+r.uniform(-.1, .1, 18); y = r.uniform(.05, .11, 18); s.mane('drag', 'strands', skirt(a, y, .002), np.c_[sin(a)*.95, -.55*np.ones(18), cos(a)*.95], size=.0100, long=.115, fall=.14, wave=.22, sides=3, rows=5, seed=13, far=())
    for j, (a, n) in enumerate(((.55, .23), (1.25, .30), (2.1, .26), (2.75, .33), (-.35, .19), (-1.05, .28), (-1.75, .31), (-2.45, .25))):
        q = np.linspace(0, 1, 7); w = a+.35*sin(q*4+j)*q; R = .10+n*q; p = np.c_[sin(w)*R, .016+.075*(1-q)**3+.010*sin(q*8+j)*(1-q), cos(w)*R-.03]; k = dict(bone='hl3' if a > 0 else 'hr3')
        s.sweep(f'root{j}', 'thorn', p, [.0125, .0115, .0090, .0062, .0015], 5, 8, detail=lambda q, b: .20*sin(q*40+b*2), far=[0, 4, 7], **k)
    for sgn, b, ways in ((1, 'l', ((.560, 1.0, -.10, -.5, .24), (.470, .7, -.7, -.7, .17), (.360, 1., -.35, .1, .20))), (-1, 'r', ((.590, .8, -.45, -.8, .20), (.430, 1.0, -.05, -.3, .26), (.300, .9, -.5, -.4, .16)))):
        for i, (y, x, w, z, n) in enumerate(ways): p = skirt(sgn*(1.75+.25*i), y, .002); d = unit(V([sgn*x, w, z])); q = np.linspace(0, 1, 7)[:, None]; u = unit(np.cross(d, (.3, 1, .2))); s.sweep(f'side_{b}{i}', 'strands', p+d*n*q+u*.022*sin(q*7+i*2+sgn)*q-V([0, .11, 0])*q**2.2, [.0045, .0052, .0044, .0034, .0008], 3, 8, bone='x_hem_b', middle=[0, 3, 5, 7], far=())
def paint(B):
    from coat import hexa, mix, ramp, ss, cloth, hair, shut; P = B.P*B.h; n = B.n; lift = lambda c, k: c*k
    def thread(B, m, cols=('#14111e', '#2f2941', '#5a5373', '#a3a6c4'), seed=1, much=0.): v = .40+.55*(B.fbm(8, seed, m=m)-.5)+.55*B.slope[m]+.10*n[m, 1]+much; c = ramp(v, *cols); c = mix(c, hexa('#7a6238'), .22*ss(.58, .74, B.fbm(13, seed+7, m=m))); return mix(c, hexa(cols[0]), .55*B.hollow[m])*shut(B, m, .34)
    def strands(B, m):
        y = P[m][:, 1]; f = np.arctan2(P[m][:, 0], P[m][:, 2]+.02); w = B.fbm(5, 3, m=m); g = .5+.5*np.sin(f*84+7*w+3*np.sin(y*5)); v = .33+.26*g+.40*(w-.5)+.45*B.slope[m]+.16*(y-.25); c = ramp(v, '#0f0d18', '#2a2440', '#544c70', '#9a9cc0'); c = mix(c, hexa('#0f0c14'), .55*ss(.16, .02, y)); return mix(c, hexa('#7d6636'), .45*ss(.80, .97, g)*ss(.50, .66, B.fbm(7, 12, m=m)))*shut(B, m, .3)
    def tatter(B, m):
        y = P[m][:, 1]; f = np.arctan2(P[m][:, 0], P[m][:, 2]+.02); w = B.fbm(6, 13, m=m); g = .5+.5*np.sin(f*76+6*w); v = .42+.24*g+.40*(w-.5)+.45*B.slope[m]-.5*(.60-y)*.6; c = ramp(v, '#1a1628', '#3d3556', '#6d6690', '#b4b8d8'); return mix(c, hexa('#94763c'), .55*ss(.86, .98, g)*ss(.48, .62, B.fbm(7, 22, m=m)))*shut(B, m, .3)
    def oldgold(B, m): v = .45+.5*(B.fbm(20, 2, m=m)-.5)+.5*B.slope[m]; return ramp(v, '#2e1d0c', '#644620', '#96703a', '#c8a45c')
    def goldthread(B, m): v = .52+.5*(B.fbm(16, 2, m=m)-.5)+.6*B.slope[m]; return mix(ramp(v, '#5a2c08', '#b8741a', '#f0b840', '#fff2bc'), hexa('#4a2206'), .75*B.hollow[m])
    def steel(B, m): k = np.clip((WR[1]-P[m][:, 1])/.28, 0, 1); v = .40+.45*(B.fbm(11, 6, m=m)-.5)+.45*B.slope[m]+.35*k+.14*n[m, 0]; c = ramp(v, '#1b1c26', '#4a4d5e', '#8d92a2', '#e4e6ea'); c = mix(c, hexa('#6e4630'), .55*ss(.55, .72, B.fbm(17, 9, m=m))*(1-k)); return mix(c, hexa('#f0b840'), tips(m))
    def tips(m): k = np.clip((WR[1]-P[m][:, 1])/.29, 0, 1); w = np.arctan2(P[m][:, 2]-.05, np.abs(P[m][:, 0])-.27); return np.maximum(ss(.80, .93, k), .9*ss(.36, .42, k)*ss(.66, .80, .5+.5*np.sin(k*46+w)))      # the last of the gold thread, wound round the point: you see the blow coming
    def thorn(B, m): v = .38+.6*(B.fbm(15, 4, m=m)-.5)+.45*B.slope[m]+.14*n[m, 1]; c = ramp(v, '#120d10', '#2c1f22', '#54403a', '#8c7460'); return mix(c, hexa('#4c5a3c'), .35*ss(.52, .7, B.fbm(10, 14, m=m)))*shut(B, m, .3)
    def spike(B, m): return ramp(.45+.5*B.slope[m]+.4*(B.fbm(20, 3, m=m)-.5), '#3a2426', '#74504a', '#b08e7c', '#dcc6ae')
    def sewn(m):
        """Red thread in the veil: a smile sewn far past where a mouth ends, and a long seam down the end that hangs. 0..1"""
        q = ((P[m]-HC) @ TIPPED)/H; a = np.arctan2(-q[:, 0], q[:, 2]); up = q[:, 1]+.52-.20*np.clip(a, 0, 2)**1.6; on = ss(-.35, -.25, a)*ss(1.75, 1.60, a)*(np.linalg.norm(q, axis=1) < 1.7); bar = np.abs(((a*7.5+up*.5) % 1)-.5)
        smile = on*np.maximum(ss(.030, .014, np.abs(up)), ss(.15, .08, bar)*ss(.135, .115, np.abs(up)))
        y = P[m][:, 1]; o = np.argsort(VEIL[:, 1]); d = P[m][:, 0]-np.interp(y, VEIL[o, 1], VEIL[o, 0])+.010; low = ss(HC[1]-.95*H, HC[1]-1.15*H, y); bar = np.abs(((y*46+d*6) % 1)-.5); return np.maximum(smile, low*np.maximum(ss(.0022, .0010, np.abs(d)), ss(.14, .08, bar)*ss(.0125, .0105, np.abs(d))))
    def web(B, m): v = .55+.6*(B.fbm(9, 5, m=m)-.5)+.45*B.slope[m]; c = ramp(v, '#37364a', '#6a6a82', '#9a9cb2', '#cfd2e0'); q = P[m]-HC; a = np.arctan2(q[:, 0], q[:, 2]); l = np.abs(((a*4.5+.6*np.sin(q[:, 1]*70)) % 1)-.5); h = np.abs(((q[:, 1]*52+.35*np.cos(a*4.5*2*pi)) % 1)-.5); return mix(mix(c, hexa('#454560'), .35), hexa('#dfe3f0'), .60*np.maximum(ss(.10, .03, l), ss(.10, .03, h)))*shut(B, m, .25)*(1-sewn(m)[:, None])+hexa('#c41f30')*sewn(m)[:, None]
    def shawl(B, m): v = .42+.55*(B.fbm(10, 8, m=m)-.5)+.5*B.slope[m]; c = ramp(v, '#17111f', '#33263f', '#594763', '#8f86a4'); g = np.abs(((P[m][:, 1]*22+P[m][:, 0]*9) % 1)-.5); return mix(c, hexa('#7f6472'), .34*ss(.16, .06, g))*shut(B, m, .3)
    def felt(B, m):
        l = smooth_line(BENT, 60); h = np.argmin(((P[m][:, None]-l[None])**2).sum(-1), 1)/59*.085; q = P[m]-HAT; w = np.arctan2(q @ unit(np.cross(HATWAY, (0, 0, 1))), q[:, 2]); band = ((h*32+w*.32) % 1) < .5       # the same stripes as hers, faded
        c = np.where(band[:, None], hexa('#a0505c'), hexa('#c2b8a8'))*(.80+.45*(B.fbm(14, 6, m=m)-.35)+.25*B.slope[m])[:, None]; dust = ss(.46, .66, B.fbm(17, 21, m=m)); return mix(c, hexa('#6a6c74'), .50*dust)*(1-.45*ss(.74, .88, B.fbm(9, 33, m=m)+.5*np.abs(((w*2.2+h*9) % 1)-.5)))[:, None]*shut(B, m, .3)
    def wool(B, m): return mix(ramp(.5+B.fbm(60, 3, m=m)-.5, '#5c6068', '#92969a', '#c4c4c0'), hexa('#4a4152'), 0*P[m][:, 1])
    def skin(B, m):
        q = ((P[m]-HC) @ TIPPED)/H; v = .56+.40*(B.fbm(16, 7, m=m)-.5)+.40*B.slope[m]+.10*n[m, 1]; c = ramp(v, '#4a3c4e', '#7f6d7e', '#ab99a2', '#d6cad0'); x = np.abs(q[:, 0]); front = ss(.2, .5, q[:, 2])
        c = mix(c, hexa('#5b3f56'), .62*front*np.exp(-((x-.30)/.20)**2-((q[:, 1]-.02)/.17)**2)); c = mix(c, hexa('#a8666a'), .32*front*np.exp(-((x-.46)/.16)**2-((q[:, 1]+.22)/.15)**2)); c = mix(c, hexa('#a8666a'), .30*np.exp(-(x/.16)**2-((q[:, 1]+.32)/.14)**2)*front)
        lid = q[:, 1]-(.085-.24*(x-.12)*(x > .12)-.02); e = front*ss(.046, .016, np.abs(lid+.020))*ss(.10, .16, x)*ss(.48, .42, x); c = mix(c, hexa('#2a1420'), front*ss(.062, .030, np.abs(lid))*ss(.09, .14, x)*ss(.52, .44, x)); c = mix(c, hexa('#ffd98a'), e); mouth = front*ss(.045, .018, np.abs(q[:, 1]+.615+1.1*x*x))*ss(.30, .22, x); c = mix(c, hexa('#3c2230'), .85*mouth); eyes[m] = e; return c*shut(B, m, .25)
    eyes = np.zeros(len(P)); C = B.base(thread=thread, strands=strands, tatter=tatter, oldgold=oldgold, goldthread=goldthread, steel=steel, thorn=thorn, spike=spike, web=web, shawl=shawl, felt=felt, wool=wool, skin=skin, hair=dict(cols=('#4c4654', '#837c88', '#b9b2b6', '#e4dedc')), seed=3)
    # gold shines through round the hollow of her chest
    m = B.on('body'); d = np.linalg.norm((P[m]-CORE-[0, 0, .02])/[1, 1, .8], axis=1); warm = ss(.085, .045, d)*(P[m][:, 2] > .0); g = warm*ss(.52, .70, B.fbm(22, 31, m=m)+.25*B.slope[m]); C[m] = mix(C[m], hexa('#7a4c1c'), .35*warm); C[m] = mix(C[m], hexa('#f0b848'), .8*g); C = B.lit(C)
    B.glow[m] = .6*g; k = B.on('core'); B.glow[k] = .30+.45*np.clip(C[k].max(1)-.35, 0, 1); B.glow[B.on('knot')] = .35; B.glow[B.on('eye')] = 1.; B.glow[B.on('hat', 'pompon')] = .42; k = B.on('veil', 'fall'); B.glow[k] = .12+.40*sewn(k); B.glow[B.on('wind0', 'wind1', 'wind2', 'windn')] = .22; B.glow = np.maximum(B.glow, .9*eyes); k = B.on('needle'); B.glow[k] = .55*tips(k); B.shine[B.on('needle')] = .5; return C
