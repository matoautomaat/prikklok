"""ECHO ISLES - Soepbel, a jellyfish whose bell is a pleated soup dumpling on its own broth, and Baldakwal: a canopy of three pleated
skirts, crab roe in the open knot, long noodles and a porcelain spoon held out. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import hang, make, np, part, path, raw, smooth
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """In a sharp valley two triangles can fall onto each other when there are fewer: both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def fold(u): u = u-np.floor(u); return (np.sin(np.pi*u**.72)**2+.012)**.32-.55                # one pleat: a round back that leans over, a sharp valley
def whirl(p, n, y0, h, turns): s = np.clip((p[:, 1]-y0)/h, 0, 1.2); return np.arctan2(p[:, 0], p[:, 2])/TAU*n+turns*s**1.6
def dome(b, y0, R, top, low, n, deep, turns, calm, skin='dough', melt=.03, e=2.35):
    """A full dumpling: round, a little saggy, its pleats turn up to the middle. calm(p) = 1 where the face is: no pleats there."""
    def f(p):
        r = np.hypot(p[:, 0], p[:, 2]); y = p[:, 1]-y0; H = np.where(y > 0, top, low); a, c = np.maximum(r/R, 1e-6), np.maximum(np.abs(y)/H, 1e-6); g = np.maximum((a**e+c**e)**(1/e), 1e-6); G = np.hypot(a**(e-1)/R, c**(e-1)/H)*g**(1-e); d = (g-1)/np.maximum(G, 1e-6)
        return np.maximum(d, -.12)-deep*np.clip(r/(R*.55), 0, 1)*fold(whirl(p, n, y0, top, turns))*(1-calm(p))*smooth(y, -low*.95, -low*.2), np.zeros(len(p))
    b.mass(f, np.array([-R-.05, y0-low-.03, -R-.05]), np.array([R+.05, y0+top+.03, R+.05]), skin, melt, False, False)
def valleys(n, y0, h, turns, calm, w=.07):
    def f(p, m, q): u = whirl(p, n, y0, h, turns); d = np.abs(u-np.round(u)); return (1-smooth(d, w*.35, w*2))*(1-calm(p))
    return f
def clothes(b):
    b.skin('dough', '#F8E9CB', deep='#C98F5C', light='#FFFBEE', brush=.05, grain=16, shade=.62, edge=.7); b.skin('broth', '#E8992F', deep='#B2571C', light='#FFE08A', brush=.06, grain=12, shade=.45, edge=.9); b.skin('noodle', '#F7E4AE', deep='#CF9C55', light='#FFF9DE', brush=.05, grain=20, shade=.6, edge=.6)
    b.skin('onion', '#6FB04A', deep='#33713A', light='#D6EFA0', brush=.08, shade=.5); b.skin('drop', '#F0A02E', deep='#C2661E', light='#FFE9A0', brush=.03, shade=.3, edge=1)
def noodle(b, name, way, root, y, long, wide, out, wave, phase, curl=0, thick=.022, nv=14):
    """A flat broad noodle: from under the broth down, in soft waves, its round end turned up a little."""
    d, t = np.array([np.sin(way), 0, np.cos(way)]), np.array([np.cos(way), 0, -np.sin(way)])
    vs = lambda v: 1-(1-v)**1.35                                          # more rows near the round end
    def f(u, v):
        v = vs(v); x = (u-.5)*2; w = wide*.5*(np.sqrt(max(0, 1-((v-.87)/.13)**2)) if v > .87 else 1)*(.84+.16*min(1, v*4)); r = root+out*v+wave*np.sin(v*TAU*1.15+phase)*min(1, v*3)+curl*max(0, v-.62)**1.6; s = wave*1.1*np.sin(v*TAU*.8+phase*1.7+1)*min(1, v*2.5); h = y-long*v+curl*1.7*max(0, v-.74)**1.5
        return d*r+t*(s+x*w)+np.array([0, h, 0])+d*.012*x*np.sin(v*9+phase)
    b.sheet(name, f, 4, nv, thick, 'noodle'); b.patch(lambda p, n, q: smooth(np.abs(q[:, 0]-.5), .22, .40), '#FFF7D8', on=name, much=.7); b.patch(lambda p, n, q: (1-smooth(np.abs(np.abs(q[:, 0]-.5)-.20), .03, .08))*smooth(q[:, 1], .05, .2)*(1-smooth(q[:, 1], .75, .9)), '#DDB468', on=name, much=.5)
def pool(b, y, R, h, drips, n=60):
    """The broth: a thick round drop that hangs together, its lower edge runs down here and there. drips = (way round, how deep, how wide)."""
    b.lathe('broth', [(0, y-h*.50), (R*.62, y-h*.50), (R*.88, y-h*.46), (R*.985, y-h*.20), (R, y+h*.06), (R*.94, y+h*.40), (R*.76, y+h*.50), (0, y+h*.50)], 'broth', n=n, more=3); V = b.parts[-1]['V']; a = np.arctan2(V[:, 0], V[:, 2]); q = np.hypot(V[:, 0], V[:, 2])/R; low = smooth(y+h*.15-V[:, 1], 0, h*.5)*smooth(q, .55, .85)
    for w, d, k in drips: e = np.exp(-np.abs((a-w+np.pi) % TAU-np.pi)**2.6/k**2.6); V[:, 1] -= low*d*e; V[:, [0, 2]] *= (1+.035*e*smooth(q, .8, 1))[:, None]
    b.patch(lambda p, n_, q: (1-smooth(np.abs(q[:, 1]-.66), .02, .07)), '#FFEAA8', on='broth', much=.75)
def onion(b, at, up, r, name='onion'):
    """A ring of spring onion."""
    b.lathe(name, [(r*.58, -r*.26), (r*.92, -r*.28), (r, 0), (r*.92, r*.28), (r*.58, r*.26), (r*.50, 0), (r*.58, -r*.26)], 'onion', at, up, n=16, more=1, fine=False); b.patch(lambda p, n, q: smooth(np.abs(q[:, 1]-.80), .22, .10), '#EAF6C8', on=name, much=.8)
def blush(b, at, r, much=.75): b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((p*np.where(p[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]])-np.array(at))/np.array(r), axis=1), .3, 1.15), '#F09A84', on='flesh', much=much)
# ---------------------------------------------------------------- young: one fat dumpling, wide and low, open on top
A = [np.radians(x) for x in (33, 57, 123, 147)]                          # the noodles hang in four pairs from the edge of the broth
def twist(b, y, R, r, n, lean, deep, skin='dough', melt=.03):
    """The open knot: a ring of dough, folded round and round."""
    def f(p): q = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); return np.hypot((q-R), (p[:, 1]-y)*1.05)-r-deep*np.sin(a*n+(q-R)*lean-(p[:, 1]-y)*lean*.7), np.zeros(len(p))
    b.mass(f, np.array([-R-r-.03, y-r-.03, -R-r-.03]), np.array([R+r+.03, y+r+.03, R+r+.03]), skin, melt, False, False)
    b.patch(lambda p, m, q: smooth(-np.sin(np.arctan2(p[:, 0], p[:, 2])*n+(np.hypot(p[:, 0], p[:, 2])-R)*lean-(p[:, 1]-y)*lean*.7), .35, .95)*(np.hypot(np.hypot(p[:, 0], p[:, 2])-R, p[:, 1]-y) < r+deep*1.5)*(p[:, 1] > y-r*.5), '#CE9A66', on='flesh', much=.6)
def young(b):
    clothes(b); Y, R, T, L = .535, .500, .262, .160
    face = lambda p: (1-smooth(np.abs(np.arctan2(p[:, 0], p[:, 2])), .74, 1.10))*(1-smooth(p[:, 1], .612, .690))
    dome(b, Y, R, T, L, 13, .028, 2.0, face, e=2.5); b.patch(valleys(13, Y, T, 2.0, face), '#CE9A66', on='flesh', much=.62)
    twist(b, .800, .092, .034, 7, 42, .008); b.ball((0, .835, 0), (.074, .060, .074), '', .012, cut=True); b.lathe('drop', [(0, .760), (.080, .764), (.074, .800), (.045, .812), (0, .816)], 'drop', n=20, more=2); b.patch(lambda p, n, q: 1-smooth(np.hypot(p[:, 0]+.026, p[:, 2]-.022), .010, .020), '#FFF6D0', on='drop', much=.9)
    b.eye((.196, .552, .386), .104, (.32, .02, 1), iris='#9A5626', size=.93, dot=.60, ring='#3A2015', lash='#4A2A1C')
    # a small round mouth, as if it blows on something hot
    a = np.linspace(0, TAU, 13); b.line([(.032*np.sin(t), .476+.030*np.cos(t), .48) for t in a], .0095, '#6E3420', fade=False); b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.028, (p[:, 1]-.476)/.026), .75, 1.05))*(p[:, 2] > .3), '#A5402F', on='flesh'); blush(b, (.318, .462, .372), (.062, .042, .07))
    # its own broth, with spring onion
    pool(b, .362, .418, .092, ((.02, .038, .16), (.98, .022, .15), (1.62, .046, .15), (2.35, .020, .14), (3.1, .040, .17), (-2.2, .026, .15), (-1.55, .044, .15), (-.80, .030, .15)))
    for w, h, r in ((.42, .366, .046), (-1.22, .366, .050), (2.72, .366, .050), (-2.75, .366, .038)): o = np.array([np.sin(w), 0, np.cos(w)]); onion(b, o*.413+[0, h, 0], o+[0, .35, 0], r)
    for i, w in enumerate(A):
        for m, s in ((1, 'l'), (-1, 'r')): noodle(b, f'n{i}{s}', w*m, .335, .345, .350+.004*(i % 2), .098, .070, .030, i*2.1+(m < 0)*1.3, curl=.18)
# ---------------------------------------------------------------- grown: a canopy of three skirts, roe in its open knot, a spoon held out
def skirt(b, name, y0, r0, y1, r1, thick, n, whirl_, lip=.020, wavy=.018, m=4, k=9):
    """A pleated skirt of dough: from (r0, y0) it swings out and hangs over at (r1, y1); a thick round hem that waves with the pleats."""
    N, V, Q = n*m, [], []; way = [(v, 0) for v in np.linspace(0, 1, k)]+[(1.035, .5)]+[(v, 1) for v in np.linspace(1, .45, 4)]
    for i in range(N):
        w = i/N; a = w*TAU
        for j, (v, side) in enumerate(way):
            x = min(v, 1); u = w*n+whirl_*(1-x)**1.4; f = fold(u); r = r0+(r1-r0)*(1-(1-x)**1.7)+f*lip*x**.8*(1-.75*side)+(v-x)*.6-side*thick*.30; y = y0+(y1-y0)*x**2.3+np.sin(TAU*u)*wavy*x**3-side*thick*(.55+.45*x); V.append((np.sin(a)*r, y, np.cos(a)*r)); Q.append((u, v if side < 1 else 2-v))
    M = len(way); F = [t for i in range(N) for j in range(M-1) for t in ([i*M+j, i*M+j+1, (i+1) % N*M+j], [(i+1) % N*M+j, i*M+j+1, (i+1) % N*M+j+1])]; V, F = np.array(V), np.array(F); c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    if c[F[:, 0] % M < 3][:, 1].sum() < 0: F = F[:, ::-1]
    b.piece(name, V, F, Q, 'dough', turn=False); b.patch(lambda p, n_, q: (1-smooth(np.abs(q[:, 0]-np.round(q[:, 0])), .03, .13))*smooth(q[:, 1], .04, .2)*(q[:, 1] < 1.02), '#CB9560', on=name, much=.6); b.patch(lambda p, n_, q: smooth(q[:, 1], .80, .96)*(q[:, 1] < 1.1), '#FFF8E2', on=name, much=.55); b.patch(lambda p, n_, q: smooth(q[:, 1], 1.02, 1.2), '#D59B5E', on=name, much=.6)
B = [np.radians(x) for x in (56, 88, 126, 160)]
def spoon(b, at, tip):
    """A white porcelain soup spoon, the handle to him: a turned bowl made long, a flat handle that goes up; blue rim, broth in it."""
    c, s = np.cos(np.radians(tip)), np.sin(np.radians(tip)); at = np.array(at, float)
    def put(V, sx, sz): x, y, z = V[:, 0]*sx, V[:, 1], V[:, 2]*sz; return np.c_[x, y*c+z*s, z*c-y*s]+at
    b.lathe('spoon', [(0, 0), (.052, 0), (.085, .022), (.104, .060), (.108, .074), (.100, .076), (.090, .060), (.066, .030), (0, .022)], 'china', n=30, more=2); b.parts[-1]['V'] = put(b.parts[-1]['V'], .86, 1.16)
    b.lathe('sip', [(0, .050), (.084, .052), (.080, .058), (0, .060)], 'broth', n=22, more=1); b.parts[-1]['V'] = put(b.parts[-1]['V'], .86, 1.16)
    f = lambda u, v: (lambda x: np.array([x*(.036+.012*v+.018*(1-v)**4), .060+.020*(1-v)+.115*v**1.5+.016*x*x, -.095-.185*v]))((u-.5)*2); b.sheet('grip', f, 6, 8, .022, 'china'); b.parts[-1]['V'] = put(b.parts[-1]['V'], 1, 1)
    b.patch(lambda p, n, q: 1-smooth(np.abs(q[:, 1]-.53), .05, .08), '#3E7FB5', on='spoon', much=.9); b.patch(lambda p, n, q: 1-smooth(np.minimum(np.minimum(q[:, 0], 1-q[:, 0]), 1-q[:, 1]), .05, .13), '#3E7FB5', on='grip', much=.85); return lambda p: put(np.atleast_2d(np.array(p, float)), 1, 1)[0]
def grown(b):
    clothes(b); b.skin('roe', '#F2702C', deep='#B83A1C', light='#FFC98A', brush=.05, grain=14, shade=.5, edge=1); b.skin('china', '#F8F6EE', deep='#A9B4C6', light='#FFFFFF', brush=.03, shade=.5, edge=.6)
    Y, R, T, L = .655, .335, .225, .155; face = lambda p: (1-smooth(np.abs(np.arctan2(p[:, 0], p[:, 2])), 1.0, 1.35))
    dome(b, Y, R, T, L, 14, .024, .8, face, e=2.5); b.patch(valleys(14, Y, T, .8, face), '#CE9A66', on='flesh', much=.55)
    skirt(b, 'hem', .548, .285, .468, .425, .040, 12, 1.0, .036, .017, m=6); skirt(b, 'mid', .880, .165, .765, .372, .042, 10, 1.3, .036, .019, m=6); skirt(b, 'top', .985, .075, .900, .232, .036, 8, 1.2, .028, .014, m=6)
    # the knot has opened: six lips of dough round a heap of roe
    def lips(p): q = np.hypot(p[:, 0], p[:, 2]); a = np.arctan2(p[:, 0], p[:, 2]); h = np.clip((p[:, 1]-.955)/.10, 0, 1); c = .075+.060*h**1.5+.012*np.cos(a*6)*h; top = 1.033+.022*np.cos(a*6); return np.maximum(np.abs(q-c)-.021, np.maximum(p[:, 1]-top, .945-p[:, 1])*.9)-.006, np.zeros(len(p))
    b.mass(lips, np.array([-.20, .925, -.20]), np.array([.20, 1.075, .20]), 'dough', .012, False, False); b.patch(lambda p, n, q: smooth(-np.cos(np.arctan2(p[:, 0], p[:, 2])*6), .55, 1)*(p[:, 1] > .965), '#CE9A66', on='flesh', much=.55)
    for i in range(6): a = i/6*TAU+.3; b.lathe('roe', [(0, -.041), (.029, -.029), (.041, 0), (.029, .029), (0, .041)], 'roe', (np.sin(a)*.066, 1.023, np.cos(a)*.066), n=11, more=2)
    b.lathe('roe', [(0, -.046), (.033, -.033), (.046, 0), (.033, .033), (0, .046)], 'roe', (0, 1.069, 0), n=12, more=2)
    # sleepy, friendly, a little proud
    b.eye((.143, .650, .254), .089, (.42, .02, 1), iris='#9A5626', size=.93, dot=.60, ring='#3A2015', lash='#4A2A1C')
    b.line([(.066, .598, .33), (.038, .580, .34), (0, .574, .34), (-.038, .580, .34), (-.066, .598, .33)], .0095, '#6E3420'); b.line([(.066, .598, .33), (.078, .608, .32)], .008, '#6E3420', both=True, fade=False); blush(b, (.226, .592, .240), (.048, .032, .06))
    pool(b, .432, .322, .082, ((.0, .030, .18), (.72, .020, .16), (1.25, .036, .16), (2.0, .024, .16), (2.75, .036, .18), (-2.75, .020, .16), (-1.9, .036, .16), (-1.1, .024, .16)), n=48)
    for w, h, r in ((.52, .430, .036), (-1.55, .430, .040), (2.4, .430, .040)): o = np.array([np.sin(w), 0, np.cos(w)]); onion(b, o*.318+[0, h, 0], o+[0, .35, 0], r)
    for i, w in enumerate(B):
        for m, s in ((1, 'l'), (-1, 'r')): noodle(b, f'n{i}{s}', w*m, .258, .412, .412-.014*(i % 2), .086, .070+.02*(i > 1), .032, i*2.3+(m < 0)*1.4, curl=.30, nv=16)
    at = (0, .300, .430); o = spoon(b, at, 9); onion(b, o((.020, .062, .020)), (0, 1, .1), .026)
    # two noodles go under the spoon and hold it
    for m, s in ((1, 'l'), (-1, 'r')): 
        P = np.array([(.135*m, .415, .235), (.165*m, .340, .285), (.135*m, .270, .350), (.060*m, .262, .395), (.000*m-.012*m, .272, .425), (-.055*m, .285, .455)]); c = path(P, 1, 4)[0]; K = len(c)-1
        def f(u, v, c=c, K=K, m=m): i = min(int(v*K), K-1); t = v*K-i; p = c[i]*(1-t)+c[i+1]*t; d = c[min(i+2, K)]-c[max(i-1, 0)]; d = d/np.linalg.norm(d); g = np.array([0, 0, 1.]); g = g-d*(g @ d); g = g/np.linalg.norm(g); w = .046*(np.sqrt(max(0, 1-((v-.88)/.12)**2))*.93+.07 if v > .88 else 1); return p+g*(u-.5)*2*w
        b.sheet('hold'+s, f, 4, 18, .024, 'noodle'); b.patch(lambda p, n, q: (1-smooth(np.minimum(q[:, 0], 1-q[:, 0]), .08, .26)), '#FFF0BE', on='hold'+s, much=.6)
raw('soepbel_a', young, flesh=15000)
raw('soepbel_b', grown, flesh=6500)
for i, (n1, n2) in enumerate((('x_nf_*', 'x_nf2_*'), ('w*1', 'w*2'), ('w*1', 'w*2'), ('x_nb_*', 'x_nb2_*'))):
    for s in 'lr': hang('soepbel_a', f'n{i}{s}', ('head', .335), (n1.replace('*', s), .260), (n1.replace('*', s), .205), (n2.replace('*', s), .10), (n2.replace('*', s), 0))
for i in range(4):
    for s in 'lr': n = [f'w{s}{j}' for j in (1, 2, 3)] if i < 2 else [f'x_nb{j}_{s}' for j in ('', 2, 3)]; hang('soepbel_b', f'n{i}{s}', ('head', .412), (n[0], .360), (n[0], .315), (n[1], .235), (n[1], .18), (n[2], .08), (n[2], 0))
for s in 'lr': hang('soepbel_b', 'hold'+s, ('head', .42), ('x_spoon', .35), ('x_spoon', 0))
def ground(id, **forms):
    """The lowest point on y = 0: a floater is modelled a little too high. Shape, eyes, bones and hanging ways go down together."""
    for f, way in forms.items():
        n = f'{id}_{f}'; at = f'{_raw.RAW}/{n}.npz'; d = dict(np.load(at)); down = float(d['down']) if 'down' in d else 0.
        if not down:
            down = float(d['lo'][1]); E = _raw.json.loads(str(d['eyes']))
            for e in E: e['at'][1] -= down
            for k, v in d.items():
                if v.dtype.kind == 'f' and v.ndim and v.shape[-1] == 3: v = d[k] = v.copy(); v[..., 1] -= down
            np.savez(at, **{**d, 'eyes': _raw.json.dumps(E), 'down': down})
        def low(line):
            w = line.split()
            for i in (3, 7):
                if len(w) > i: w[i] = f'{float(w[i])-down:.4f}'
            return ' '.join(w)
        way['bones'] = '\n'.join(low(l) for l in way['bones'].splitlines()); _raw.HANG[n] = [(p, [(b, h-down) for b, h in q]) for p, q in _raw.HANG.get(n, [])]
    make(id, **forms)
if __name__ == '__main__':
    ground('soepbel',
      a=dict(tall=.62, near=6700, shine=lambda p, c: .85*part('soepbel_a', 'broth', 'drop')(p, c)+.30*part('soepbel_a', 'flesh')(p, c)+.25*part('soepbel_a', 'onion')(p, c), glow=part('soepbel_a', 'drop', k=.35), stiff={'head': part('soepbel_a', 'broth', 'onion'), 'chest': part('soepbel_a', 'flesh', 'drop')}, eye=(0, 0, 0), eyebone='chest', lift=0, light=1, vivid=1, bones='''
        hips  -      0 .42 0
        head  hips   0 .44 0
        chest head   0 .46 0       > 0 .78 0
        wl1   head   .34 .32 0
        wl2   wl1    .38 .15 0     > .40 .01 0
        x_nf_l  head   .19 .32 .29
        x_nf2_l x_nf_l .21 .15 .32  > .22 .01 .34
        x_nb_l  head   .19 .32 -.29
        x_nb2_l x_nb_l .21 .15 -.32 > .22 .01 -.34'''),
      b=dict(tall=1.32, near=6900, far=1050, quality=80, lid='#F8E6C4', shine=lambda p, c: .85*part('soepbel_b', 'broth', 'roe', 'spoon', 'grip', 'sip')(p, c)+.28*part('soepbel_b', 'flesh', 'hem', 'mid', 'top')(p, c), glow=part('soepbel_b', 'roe', k=.25), stiff={'head': part('soepbel_b', 'broth'), 'chest': part('soepbel_b', 'flesh', 'hem'), 'x_mid': part('soepbel_b', 'mid'), 'x_top': part('soepbel_b', 'top', 'roe'), 'x_spoon': part('soepbel_b', 'spoon', 'grip', 'sip')}, eye=(0, 0, 0), eyebone='chest', lift=0, light=1, vivid=1, bones='''
        hips  -      0 .48 0
        head  hips   0 .50 0
        chest head   0 .54 0       > 0 .78 0
        x_mid chest  0 .80 0       > 0 .88 0
        x_top x_mid  0 .92 0       > 0 1.05 0
        x_spoon head 0 .44 .24     > 0 .32 .46
        wl1   head   .27 .42 .08
        wl2   wl1    .30 .28 .09
        wl3   wl2    .32 .13 .09   > .34 .01 .09
        x_nb_l  head   .16 .42 -.22
        x_nb2_l x_nb_l .18 .28 -.25
        x_nb3_l x_nb2_l .20 .13 -.27 > .22 .01 -.30'''))
