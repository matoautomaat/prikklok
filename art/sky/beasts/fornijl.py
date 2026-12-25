"""ECHO ISLES - Fornijl, the hippo who is a village kitchen stove: his mouth is the fire door, his lower jaw the iron flap of it, a wok sits
in his back; and Smulpaard with two woks, steamed buns and a chimney. Made here from nothing (_raw.py); block and brick come from capibak.py."""
from _raw import make, np, part, raw, smooth, unit, noise
from capibak import block, brick, joints, look
def colours(b, plaster='#EBDDC4'):
    b.skin('plaster', plaster, deep='#B08568', light='#FFFBEC', brush=.07, grain=18, shade=.55, edge=.5); b.skin('brick', '#B0523A', deep='#66282A', light='#EC9A74', brush=.12, grain=20, shade=.6, edge=.7); b.skin('joint', '#E2CDAA', deep='#A98468', light='#FFF6DE', brush=.05); b.skin('mouth', '#8A2A1C', deep='#4A1418', light='#C9583A', brush=.05, shade=.5)
    b.skin('iron', '#3E4048', deep='#1E2028', light='#9298A6', brush=.09, grain=22, edge=.9, shade=.6); b.skin('wood', '#C08A4E', deep='#74452A', light='#F2C98A', brush=.16, grain=30, shade=.55); b.skin('coal', '#F27A2A', deep='#A62A18', light='#FFD98A', brush=.34, grain=16, edge=.9, shade=.75); b.skin('tooth', '#FFF6E0', deep='#D2B08C', light='#FFFFFF', brush=.02); b.skin('log', '#8A5A3A', deep='#4A2C22', light='#C9925E', brush=.18, grain=34); b.skin('cut', '#E8C48C', deep='#A97848', light='#FFEBC0', brush=.05); b.skin('soup', '#F6E4B8', deep='#D2A468', light='#FFFBE4', brush=.06, shade=.3)
def gate(b, at, w, spring, deep, cut=True, back=1, skin='mouth'):
    """An arched hole: at = middle of the sill, w = half its width, spring = where the bow begins above the sill. back=-1: in his behind."""
    at = np.array(at, float)
    def f(p):
        q = (p-at)*[1, 1, back]; x, y = np.abs(q[:, 0]), q[:, 1]; d = np.where(y > spring, np.hypot(x, y-spring)-w, np.maximum(x-w, -y)); z = np.maximum(-q[:, 2]-deep, q[:, 2]-.2); return np.maximum(d, z), np.zeros(len(p))
    b.mass(f, at-[w, 0, max(deep, .2)], at+[w, spring+w, max(deep, .2)], skin, .012, cut, False)
def bow(b, at, w, spring, n, thick, deep, face_z, low=.02):
    """The bricks round the hole, soft and thick, in a bed of mortar. face_z(x, y) = where the skin is there."""
    x0, y0 = at; R = w+thick*.62; pts = []; L = spring-low+np.pi*R/2                # half of the way: straight up, then the quarter
    def place(s):
        if s < spring-low: return np.array([R, y0+low+s]), np.array([1., 0])
        a = (s-(spring-low))/R; return np.array([R*np.cos(a), y0+spring+R*np.sin(a)]), np.array([np.cos(a), np.sin(a)])
    way = [(place(s), 1) for s in np.linspace(0, L, 9)]; P = [(p[0], p[1], face_z(*p)-.006) for (p, _), _ in way]; b.limb(P, [thick*.42]*9, 'joint', .012); b.limb([(-x, y, z) for x, y, z in P], [thick*.42]*9, 'joint', .012)
    step = 2*L/n; boxes = []
    for i in range(n):
        s = -L+step*(i+.5); (p, o), m = place(L-abs(s)), 1 if s >= 0 else -1; p, o = p*[m, 1], o*[m, 1]; tilt = -np.degrees(np.arctan2(o[0], o[1])); block(b, (p[0], p[1], face_z(*p)+.009), (step*.5-.0065, thick*.5, deep), .011, 'brick', .002, (0, 0, tilt)); boxes.append((p, np.radians(tilt)))
    # every brick keeps its own sharp colour, with a pale line of mortar round it: no brick melts into the plaster
    def away(p):
        d = np.full(len(p), 9.)
        for c, t in boxes: x, y = p[:, 0]-c[0], p[:, 1]-c[1]; u, v = np.abs(x*np.cos(t)+y*np.sin(t))-(step*.5-.0065), np.abs(-x*np.sin(t)+y*np.cos(t))-thick*.5; d = np.minimum(d, np.hypot(np.maximum(u, 0), np.maximum(v, 0))+np.minimum(np.maximum(u, v), 0))
        return d
    front = lambda p: p[:, 2] > face_z(0, y0)-.075
    b.patch(lambda p, n, q: front(p)*(1-smooth(away(p), .006, .010)), '#E6D2AE', on='flesh', much=.9); b.patch(lambda p, n, q: front(p)*(1-smooth(away(p), .0005, .0025)), '#B0523A', on='flesh', much=.92)
def coals(b, at, r, n=3):
    for i, (x, y, z, k) in enumerate(((-1.0, 0, .1, .95), (1.0, .05, .05, .9), (.05, .95, -.25, 1.05), (.1, -.1, .75, .7))[:n+1]): b.lathe('coals', [(0, -r*k), (r*k*.75, -r*k*.72), (r*k, 0), (r*k*.78, r*k*.66), (0, r*k*.95)], 'coal', (at[0]+x*r, at[1]+y*r, at[2]+z*r), (x*.4+.1, 1, .3), n=9, more=1, wave=lambda w, t, i=i: 1+.10*np.sin(w*6*np.pi+i))
    b.patch(lambda p, n, q: smooth(np.abs(noise(p, 34)-.5), .035, .085)*smooth(n[:, 1]*.35+noise(p+4, 20), .30, .62), '#481E1E', on='coals', much=.92); b.patch(lambda p, n, q: 1-smooth(np.abs(noise(p, 34)-.5), .015, .05), '#FFC25A', on='coals', much=.9)     # a dark crust, fire in the cracks
def flap(b, sill, w, long, down, teeth, tr):
    """The lower jaw: an iron oven door that hangs open; its inside is his tongue, two teeth stand on it."""
    a = np.radians(down); o, u = np.array([0, -np.sin(a), np.cos(a)]), np.array([0, np.cos(a), np.sin(a)]); sill = np.array(sill, float); wide = lambda v: np.where(v < .4, 1, np.sqrt(1-(.80*(np.maximum(v, .4)-.4)/.6)**2))
    f = lambda k, h: (lambda uu, v: sill+o*long*v*k+u*(h-.012*np.sin(np.pi*uu)*(h > 0))+np.array([1, 0, 0])*(uu-.5)*2*w*wide(v)*k)
    b.sheet('jaw', f(1, 0), 8, 7, .024, 'iron'); brick(b, 'jaw', sill+o*long*.49-u*.030, (w*.90, .026, long*.46), 'iron', (down, 0, 0), r=w*.62, bev=.016, m=3, top=-.10, bottom=True, rough=.001)     # a real chin, not a plate
    b.tube('jaw', [sill+[-w*1.04, -.002, -.008], sill+[0, -.002, -.008], sill+[w*1.04, -.002, -.008]], .0165, 'iron', n=8, more=1)     # the hinge: nothing to look through between door and wall
    b.sheet('tongue', f(.88, .030), 6, 6, .016, 'mouth'); ring = [f(1, .004)(x, v) for x, v in [(0, .02), (0, .3), (0, .55), (0, .78), (.02, .93), (.14, 1), (.5, 1.02), (.86, 1), (.98, .93), (1, .78), (1, .55), (1, .3), (1, .02)]]; b.tube('jaw', ring, .0135, 'iron', n=6, more=1)
    for s in (1, -1): x, v = teeth; c = sill+o*long*v+[s*x, 0, 0]; b.lathe('teeth', [(0, -.01), (tr, -.005), (tr*1.02, tr*.9), (tr*.78, tr*1.55), (0, tr*1.8)], 'tooth', c+u*.014, u, n=10, more=1); b.lathe('jaw', [(0, 0), (w*.09, 0), (w*.09, .012), (0, .016)], 'iron', sill+o*long*.30+[s*w*.75, 0, 0]-u*.008, -u, n=8, more=1, fine=True)
def wok(b, name, at, R, handles=True, turn=0):
    x, y, z = at; b.lathe(name, [(0, -R*.42), (R*.5, -R*.34), (R*.92, 0), (R*1.0, R*.10), (R*1.06, R*.115), (R*1.06, R*.15), (R*.97, R*.15), (R*.90, R*.02), (R*.62, -R*.16), (0, -R*.24)], 'iron', at, n=28, more=1)
    if handles:
        for s in (1, -1): b.tube(name, [(x+s*R*1.02, y+R*.10, z-R*.30), (x+s*R*1.26, y+R*.20, z-R*.22), (x+s*R*1.30, y+R*.22, z+R*.22), (x+s*R*1.02, y+R*.10, z+R*.30)], R*.055, 'iron', n=7, more=3)
def lid(b, name, at, R, h):
    b.lathe(name, [(0, .004), (R*.97, .004), (R, .012), (R*.98, h*.24), (R*.82, h*.62), (R*.50, h*.90), (0, h)], 'wood', at, n=26, more=1); b.patch(lambda p, n, q: (1-smooth(np.abs((p[:, 0]/R*2.6) % 1-.5), .035, .075))*(n[:, 1] > .1), '#7A4A2A', on=name, much=.6); k = R*.20; b.lathe(name, [(0, 0), (k*.72, 0), (k*.6, k*.45), (k, k*.95), (k*.85, k*1.5), (0, k*1.7)], 'wood', np.array(at)+[0, h-.004, 0], n=12, more=1)
    b.lathe(name, [(R*.99, h*.10), (R*1.015, h*.13), (R*1.015, h*.25), (R*.98, h*.28)], 'cut', at, n=24, more=1)
def log(b, name, a, c, r, seed=0):
    a, c = np.array(a, float), np.array(c, float); b.tube(name, [a, (a+c)/2+[.004, .003, 0], c], [r*.96, r, r*1.02], 'log', 9, 2); o = unit(c-a); b.lathe(name, [(0, r*.10), (r*.94, r*.06), (r*.99, -r*.05)][::-1], 'cut', c, o, n=9, more=1); b.patch(lambda p, n, q: (np.abs(np.hypot(*(p-c-o*((p-c) @ o)[:, None]).T[:2])-r*.5) < r*.10)*((p-c) @ o > -.004), '#B98450', on=name, much=.8)
def bare(p, at, r, seed=0):
    """Where the plaster fell off: 1 inside."""
    return 1-smooth(np.linalg.norm((p-np.array(at))/np.array(r), axis=1)+(noise(p+seed, 16)-.5)*.55, .80, .90)
def bricks(b, at, r, seed=0):
    u = lambda p, n: np.where(np.abs(n[:, 0]) > np.abs(n[:, 2]), p[:, 2], p[:, 0]); m = lambda p: bare(p, at, r, seed); b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((p-np.array(at))/np.array(r), axis=1)+(noise(p+seed, 16)-.5)*.55, .92, 1.04), '#C9A27C', on='flesh', much=.8); b.patch(lambda p, n, q: m(p), '#B0593E', on='flesh', much=.95); b.patch(lambda p, n, q: m(p)*joints(u(p, n)+.5, p[:, 1], .105, .052, .006, wob=p)[0], '#E6D2AE', on='flesh', much=.95)
def lived(b, wok, arch, cracks):
    """A stove that is used: soot under the rim of the wok and above the fire door, fine cracks in the plaster."""
    b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]-wok[0], p[:, 2]-wok[2])+.05*(noise(p, 11)-.5), wok[3], wok[3]+.075))*smooth(p[:, 1], wok[1]-.11, wok[1]-.02), '#8C6A58', on='flesh', much=.55)
    b.patch(lambda p, n, q: (p[:, 2] > arch[2])*(1-smooth(np.hypot(p[:, 0]/(arch[3]*.9), (p[:, 1]-arch[1])/arch[3])+.5*(noise(p, 13)-.5), .5, 1.15)), '#94705C', on='flesh', much=.5)
    for c in cracks: b.line(c, .0042, '#A88468', both=False, fade=True)
def skirt(b, low, col='#B0523A'): b.patch(lambda p, n, q: 1-smooth(p[:, 1]+.006*np.sin(p[:, 0]*40+p[:, 2]*31), low-.004, low+.004), col, on='flesh', much=.92); b.patch(lambda p, n, q: 1-smooth(np.abs(p[:, 1]+.006*np.sin(p[:, 0]*40+p[:, 2]*31)-low-.004), .003, .006), '#7A3028', on='flesh', much=.6)
def head(b, y, z, k, w=1., lid=38):
    """Eyes on two bumps, ears, nostrils on top of the broad muzzle. (y, z) = the middle of the muzzle."""
    for s in (1,): b.ball((.118*k*w, y+.235*k, z-.150*k), (.080*k, .080*k, .080*k), 'plaster', .05, both=True)
    look(b, (.122*k*w, y+.246*k, z-.108*k), .066*k, (.36, .28, .90), 'plaster', lid, 55, high=-.07, iris='#A9622A', ring='#54270F', lash='#6E4430')
    b.ball((.178*k*w, y+.305*k, z-.235*k), (.044*k, .046*k, .026*k), 'plaster', .014, (0, 22, -26), both=True); b.ball((.183*k*w, y+.308*k, z-.214*k), (.026*k, .028*k, .012*k), 'brick', .005, (0, 22, -26), both=True)
    b.ball((.098*k*w, y+.140*k, z+.055*k), (.055*k, .040*k, .055*k), 'plaster', .035, both=True); b.line([(.092*k*w, y+.172*k, z+.080*k), (.106*k*w, y+.158*k, z+.106*k)], .0125*k, '#6A3C34', both=True, fade=False)
def young(b):
    colours(b)
    block(b, (0, .325, -.175), (.275, .205, .295), .150, 'plaster', .04, taper=.05); b.ball((0, .200, -.16), (.23, .115, .27), 'plaster', .05)
    for z, x in ((.055, .178), (-.375, .178)): b.limb([(x, .25, z), (x, .12, z), (x, .055, z)], [.108, .097, .092], 'plaster', .05, both=True); b.ball((x, .040, z+.018), (.104, .046, .108), 'plaster', .02, both=True)
    Y, Z = .335, .360; block(b, (0, Y+.10, Z-.17), (.170, .135, .150), .105, 'plaster', .07); block(b, (0, Y, Z), (.212, .152, .155), .088, 'plaster', .05); b.ball((.150, Y-.045, Z-.02), (.085, .090, .11), 'plaster', .05, both=True)
    head(b, Y, Z, 1); sk = lambda x, y: Z+.150-.10*max(0, abs(x)-.11)-.55*max(0, y-Y-.075)**1.0
    gate(b, (0, .232, Z+.10), .100, .070, .15); bow(b, (0, .232), .100, .070, 7, .062, .030, sk); b.patch(lambda p, n, q: (np.abs(p[:, 0]) < .112)*(p[:, 1] > .225)*(p[:, 1] < .41)*(p[:, 2] > .28)*(p[:, 2] < Z+.143)*(np.hypot(p[:, 0], np.maximum(p[:, 1]-.302, 0)) < .106), '#8A2A1C', on='flesh', much=1); b.patch(lambda p, n, q: (np.abs(p[:, 0]) < .10)*(p[:, 1] > .225)*(p[:, 1] < .40)*(p[:, 2] > .30)*(1-smooth(p[:, 2], .36, .44))*(np.hypot(p[:, 0], np.maximum(p[:, 1]-.302, 0)) < .106), '#F0702A', on='flesh', much=.65)
    coals(b, (0, .262, Z+.035), .036); flap(b, (0, .226, Z+.158), .108, .150, 20, (.058, .60), .021)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.205, .325, .39])/[.05, .042, .062], axis=1), .3, 1.15), '#F0A084', on='flesh', much=.6)
    skirt(b, .062); bricks(b, (.27, .36, -.33), (.09, .085, .105)); bricks(b, (-.27, .33, -.12), (.09, .075, .105), 3)
    W = (0, .515, -.185); wok(b, 'wok', W, .215); b.lathe('soup', [(0, .012), (.196, .010), (.196, 0)][::-1], 'soup', np.array(W)+[0, -.004, 0], n=20, more=1); lid(b, 'lid', np.array(W)+[0, .034, 0], .200, .092)
    b.patch(lambda p, n, q: smooth(noise(p, 7), .55, .75)*(p[:, 1] < .5), '#D9C2A2', on='flesh', much=.5)
    stoke(b, .165, .056, .075); lived(b, (0, .52, -.185, .225), (0, Y+.125, Z+.02, .10), [])
    log(b, 'tail', (0, .375, -.44), (.012, .455, -.575), .030); b.tube('tail', [(.004, .435, -.525), (.030, .475, -.535), (.045, .487, -.540)], [.013, .011, .010], 'log', 6, 1)
def stoke(b, y, w, sp):
    """The hole for the wood, painted on his behind: seven bricks round the dark and a glow at the bottom."""
    r = w+.021
    arch = lambda p, w, y0, sp: np.where(p[:, 1] > y0+sp, np.hypot(p[:, 0], p[:, 1]-y0-sp), np.abs(p[:, 0]))-w
    B = lambda p, n: (n[:, 2] < -.2)*(p[:, 2] < -.30)*(p[:, 1] > y-.005); b.patch(lambda p, n, q: B(p, n)*(1-smooth(arch(p, w, y, sp), .040, .046)), '#B0523A', on='flesh', much=.95); b.patch(lambda p, n, q: B(p, n)*(1-smooth(arch(p, w, y, sp), .036, .042))*(1-smooth(np.minimum((t := np.where(p[:, 1] > y+sp, np.arctan2(p[:, 0], p[:, 1]-y-sp)*r, (np.pi/2*r+y+sp-p[:, 1])*np.sign(p[:, 0]))/.050+.5) % 1, 1-t % 1), .06, .13)), '#E6D2AE', on='flesh', much=.9); b.patch(lambda p, n, q: B(p, n)*(1-smooth(arch(p, w, y, sp), -.004, .004)), '#3A1C1C', on='flesh', much=1); b.patch(lambda p, n, q: B(p, n)*(1-smooth(np.hypot(p[:, 0]/(w*.8), (p[:, 1]-y-.015)/.06), .3, 1.1)), '#F0702A', on='flesh', much=.9)
def curls(b, y, z0, z1, n, r, x, col='#C23B2A', width=.0085):
    """A painted band of simple cloud curls along both sides."""
    for i in range(n):
        z = z0+(z1-z0)*(i+.5)/n; t = np.linspace(0, 2.6*np.pi, 22); k = r*(.22+.78*t/t[-1]); sg = 1 if i % 2 == 0 else -1; b.line([(x, y+sg*k_*np.cos(a), z-k_*np.sin(a)) for a, k_ in zip(t, k)], width, col, both=True, fade=False, n=2)
        b.line([(x, y-sg*r*.9, z-(z1-z0)/n*.5), (x, y-sg*r*1.15, z), (x, y-sg*r*.9, z+(z1-z0)/n*.5)], width*.8, col, both=True, n=8)
def grown(b):
    colours(b, '#E7D9BF'); b.skin('bun', '#FFF6E2', deep='#D9B690', light='#FFFFFF', brush=.03, shade=.45); b.skin('tile', '#5B4A4A', deep='#30262E', light='#A28C88', brush=.12); b.skin('smoke', '#F2EEE8', deep='#B9AEB8', light='#FFFFFF', brush=.05, shade=.45); b.skin('cord', '#C4342C', deep='#7A1E26', light='#F58A6A'); b.skin('top', '#D8C7A6', deep='#94765C', light='#FFF6DC', brush=.08, shade=.5)
    block(b, (0, .345, -.085), (.245, .235, .345), .105, 'plaster', .04, taper=.02); b.ball((0, .205, -.07), (.235, .125, .32), 'plaster', .05)
    for z, x in ((.140, .158), (-.315, .162)): b.limb([(x, .25, z), (x+.006, .12, z), (x+.006, .06, z)], [.118, .106, .100], 'plaster', .05, both=True); b.ball((x+.006, .044, z+.018), (.112, .050, .114), 'plaster', .02, both=True)
    Y, Z = .385, .455; block(b, (0, Y+.09, Z-.17), (.165, .150, .150), .10, 'plaster', .07); block(b, (0, Y, Z), (.215, .165, .150), .090, 'plaster', .05); b.ball((.160, Y-.070, Z-.02), (.080, .110, .11), 'plaster', .05, both=True)
    head(b, Y+.010, Z-.015, .97, 1.03, 35); sk = lambda x, y: Z+.146-.10*max(0, abs(x)-.12)-.55*max(0, y-Y-.085)
    gate(b, (0, .262, Z+.10), .112, .078, .16); bow(b, (0, .262), .112, .078, 9, .060, .030, sk); b.patch(lambda p, n, q: (np.abs(p[:, 0]) < .125)*(p[:, 1] > .255)*(p[:, 1] < .46)*(p[:, 2] > .36)*(p[:, 2] < Z+.139)*(np.hypot(p[:, 0], np.maximum(p[:, 1]-.340, 0)) < .118), '#8A2A1C', on='flesh', much=1); b.patch(lambda p, n, q: (np.abs(p[:, 0]) < .115)*(p[:, 1] > .255)*(p[:, 1] < .45)*(p[:, 2] > .38)*(1-smooth(p[:, 2], .45, .54))*(np.hypot(p[:, 0], np.maximum(p[:, 1]-.340, 0)) < .118), '#F0702A', on='flesh', much=.65)
    ar = lambda p: (np.where(p[:, 1] > .340, np.hypot(p[:, 0], p[:, 1]-.340), np.abs(p[:, 0])), np.where(p[:, 1] > .340, np.arctan2(p[:, 0], p[:, 1]-.340)*.20, (np.pi/2*.20+.340-p[:, 1])*np.sign(p[:, 0]))/.066+.5)
    F_ = lambda p, n: (p[:, 2] > Z+.02)*(n[:, 2] > .25)*(p[:, 1] > .27); b.patch(lambda p, n, q: F_(p, n)*(ar(p)[0] > .174)*(1-smooth(ar(p)[0], .205, .211)), '#B0523A', on='flesh', much=.85); b.patch(lambda p, n, q: F_(p, n)*(ar(p)[0] > .174)*(ar(p)[0] < .206)*(1-smooth(np.minimum(ar(p)[1] % 1, 1-ar(p)[1] % 1), .05, .11)), '#E6D2AE', on='flesh', much=.9)
    coals(b, (0, .296, Z+.030), .042); flap(b, (0, .256, Z+.155), .118, .160, 22, (.064, .60), .025)
    skirt(b, .072); curls(b, .375, -.345, .225, 5, .040, .25); bricks(b, (.25, .22, -.22), (.09, .055, .100), 2); bricks(b, (-.25, .235, .06), (.09, .060, .085), 5); bricks(b, (.13, .46, -.43), (.09, .060, .06), 8); b.patch(lambda p, n, q: smooth(noise(p, 7), .55, .75), '#D3BC9A', on='flesh', much=.45)
    # the top of the stove: a slab of worn stone with a brick edge, two woks, buns, the chimney
    brick(b, 'slab', (0, .590, -.080), (.262, .026, .350), 'brick', r=.07, bev=.012, seed=3, m=3, rough=.002, bottom=True); brick(b, 'slab', (0, .612, -.080), (.246, .012, .334), 'top', r=.06, bev=.008, seed=4, m=3, rough=.001); b.patch(lambda p, n, q: (p[:, 1] < .612)*(np.abs(n[:, 1]) < .6)*joints(np.where(np.abs(n[:, 0]) > .5, p[:, 2], p[:, 0])+.51, p[:, 1]-.4, .100, .5, .005)[0], '#E2C9A8', on='slab', much=.9)
    W1, W2 = (0, .612, -.045), (.0, .612, .180); wok(b, 'wok', W1, .172, True); b.lathe('soup', [(0, .012), (.150, .008), (.150, 0)][::-1], 'soup', np.array(W1)+[0, -.016, 0], n=18, more=1); wok(b, 'wok', W2, .078, False); lid(b, 'lid', np.array(W2)+[0, .013, 0], .073, .042)
    for i, (x, z) in enumerate(((-.066, -.082), (.070, -.070), (.002, .035))): b.lathe('buns', [(0, -.03), (.052, -.026), (.070, .004), (.060, .036), (.030, .056), (.010, .058), (.006, .068), (0, .070)], 'bun', (x, .632, W1[2]+z*1.0+.02), (x*.4, 1, z*.3), n=16, more=1, wave=lambda w, t: 1+.045*np.cos(w*2*np.pi*8)*smooth(np.array(t), .45, .8)*(t < .97)); 
    C = -.350
    for i in range(4): w = .092-.008*i; brick(b, 'chimney', (0, .662+i*.074, C), (w, .035, w*.92), 'brick', (0, (-1) ** i*1.5, 0), .018, .010, i+20, 2, rough=.003); brick(b, 'chimney', (0, .624+i*.074, C), (w-.010, .012, w*.92-.010), 'joint', r=.012, bev=.003, seed=i+30, m=1)
    b.patch(lambda p, n, q: (np.abs(n[:, 1]) < .6)*(1-smooth(np.abs(np.where(np.abs(n[:, 0]) > .5, p[:, 2]-C, p[:, 0])-.030*np.where(np.floor((p[:, 1]-.625)/.074) % 2 > .5, 1, -1)), .003, .0065)), '#E2C9A8', on='chimney', much=.9)
    for sx in (1, -1):
        for sz in (1, -1): b.tube('chimney', [(sx*.042, .905, C+sz*.038), (sx*.042, .955, C+sz*.038)], .012, 'brick', 6, 1)
        b.sheet('cap', lambda u, v, s=sx: np.array([s*(-.006+.112*v), .990-.050*v-.012*np.sin(np.pi*v), C+(u-.5)*.205]), 6, 4, .018, 'tile')
    b.tube('cap', [(0, .992, C-.105), (0, .996, C), (0, .992, C+.105)], .013, 'tile', 7, 1); b.patch(lambda p, n, q: 1-smooth(np.abs((p[:, 2]*24) % 1-.5), .08, .2), '#2E242C', on='cap', much=.55); b.lathe('chimney', [(0, .001), (.050, .001)][::-1], 'iron', (0, .919, C), n=8, more=1)
    for x, y, z, r in ((.035, 1.035, C-.01, .040), (.075, 1.085, C-.02, .056), (.020, 1.115, C-.02, .044)): b.lathe('smoke', [(0, -r), (r*.75, -r*.7), (r, 0), (r*.75, r*.7), (0, r)], 'smoke', (x, y, z), n=12, more=1)
    # behind: the door for the wood, and the firewood he wears as a tail
    stoke(b, .165, .060, .080)
    for i, (x, y) in enumerate(((-.030, 0), (.030, .002), (0, .050))): log(b, 'tail', (x*.9, .385+y, -.40), (x*1.25, .465+y*1.15, -.565), .030, i)
    b.tube('cord', [(-.068, .418, -.470), (-.052, .478, -.505), (0, .510, -.522), (.052, .478, -.505), (.068, .418, -.470), (0, .385, -.455), (-.068, .418, -.470)], .010, 'cord', 7, 3); b.tube('cord', [(0, .508, -.525), (.030, .530, -.535), (.045, .500, -.555)], [.009, .009, .006], 'cord', 6, 2, fine=True); b.tube('cord', [(0, .508, -.525), (-.030, .532, -.535), (-.042, .502, -.558)], [.009, .009, .006], 'cord', 6, 2, fine=True)
if __name__ == '__main__':
    raw('fornijl_a', young, face=1.6); raw('fornijl_b', grown, face=1.8); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w: part('fornijl_'+f, *w); hot = lambda f, y, z: lambda p, c: np.maximum(np.clip(.25+1.1*(c[:, 1]-.28), .15, .85)*S(f, 'coals')(p, c), .75*S(f, 'flesh')(p, c)*(c[:, 0]-c[:, 2] > .45)*(np.abs(p[:, 0]) < .12)*(np.abs(p[:, 1]-y) < .13)*(np.abs(p[:, 2]-z) < .10)+.6*S(f, 'flesh')(p, c)*(p[:, 2] < -.3)*(p[:, 1] < .28)*(np.abs(p[:, 0]) < .08)*(c[:, 0]-c[:, 2] > .5))
    make('fornijl', a=dict(tall=.62, lid='#E0CDB2', mid=-.10, near=6400, glow=hot('a', .30, .40), shine=lambda p, c: .7*S('a', 'wok', 'jaw')(p, c)+.25*S('a', 'lid')(p, c), stiff={'spine': S('a', 'wok', 'soup'), 'x_lid': S('a', 'lid'), 'jaw': S('a', 'jaw', 'tongue', 'teeth'), 'head': S('a', 'coals'), 'tail1': S('a', 'tail')}, fat={'head': 1.3}, **K, bones="""
        hips  -      0 .33 -.32
        spine hips   0 .34 -.17
        chest spine  0 .34 .00
        neck  chest  0 .38 .11
        head  neck   0 .40 .20     > 0 .38 .50
        jaw   head   0 .226 .518   > 0 .184 .688
        ear_l head   .165 .60 .13  > .19 .68 .125
        x_lid spine  0 .55 -.185   > 0 .69 -.185
        tail1 hips   0 .375 -.45   > .012 .455 -.575
        fl1 chest .178 .24 .055
        fl2 fl1   .178 .15 .055
        fl3 fl2   .178 .06 .055    > .178 .03 .16
        hl1 hips  .178 .24 -.375
        hl2 hl1   .178 .15 -.375
        hl3 hl2   .178 .06 -.375   > .178 .03 -.27"""),
      b=dict(tall=1.75, mid=-.02, near=6800, far=1150, quality=78, glow=hot('b', .34, .49), shine=lambda p, c: .7*S('b', 'wok', 'jaw')(p, c)+.2*S('b', 'lid', 'chimney')(p, c), stiff={'spine': S('b', 'wok', 'soup', 'slab', 'buns', 'chimney', 'cap'), 'x_lid': S('b', 'lid'), 'x_smoke': S('b', 'smoke'), 'jaw': S('b', 'jaw', 'tongue', 'teeth'), 'head': S('b', 'coals'), 'tail1': S('b', 'tail', 'cord')}, fat={'head': 1.3}, **K, bones="""
        hips  -      0 .34 -.28
        spine hips   0 .35 -.09
        chest spine  0 .35 .10
        neck  chest  0 .40 .20
        head  neck   0 .43 .29     > 0 .42 .60
        jaw   head   0 .256 .610   > 0 .205 .79
        ear_l head   .165 .66 .20  > .19 .74 .195
        x_lid spine  0 .625 .180   > 0 .69 .180
        x_smoke spine .02 .985 -.36 > .05 1.12 -.37
        tail1 hips   0 .40 -.41    > 0 .48 -.565
        fl1 chest .158 .24 .140
        fl2 fl1   .164 .15 .140
        fl3 fl2   .164 .065 .140   > .164 .03 .25
        hl1 hips  .162 .24 -.315
        hl2 hl1   .168 .15 -.315
        hl3 hl2   .168 .065 -.315  > .168 .03 -.20"""))
