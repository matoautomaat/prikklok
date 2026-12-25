"""ECHO ISLES - Paksoe, a small whale that is a bok choy (the grooves of its throat are the ribs of the stalk, flippers and tail are leaves),
and Kropvis, a broad old whale who wears the whole cabbage as a cloak. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import hang, make, np, part, path, raw, smooth, unit
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """Where two triangles fall onto each other when there are fewer, both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def clothes(b):
    b.skin('back', '#E9EFCB', deep='#8FAE6C', light='#FDFFEA', brush=.08, grain=16, shade=.62, edge=.6); b.skin('stalk', '#F7F6E6', deep='#A9BC84', light='#FFFFF8', brush=.05, grain=18, shade=.6, edge=.5); b.skin('leaf', '#4F9F40', deep='#1F5C38', light='#B4DD74', brush=.11, grain=13, shade=.55, edge=.7)
    b.skin('under', '#79B955', deep='#2F7040', light='#CBE88E', brush=.08, grain=14, shade=.5); b.skin('rib', '#FAFAEE', deep='#B3C592', light='#FFFFFF', brush=.04, shade=.5, edge=.6); b.skin('young', '#9ACB4C', deep='#4C8B3A', light='#E2F49A', brush=.08, shade=.45)
SPOON = ((0, .16), (.18, .15), (.32, .42), (.52, .92), (.70, 1), (.86, .80), (.95, .48), (1, .06)); HEART = ((0, .30), (.15, .42), (.40, .85), (.65, 1), (.85, .82), (.95, .5), (1, .08))
def leaf(b, name, P, side, wide, shape=SPOON, cup=.10, ruff=.012, waves=3.2, rib=.034, seed=0, skin='leaf', under='under', nu=10, nv=14, thick=.018, ribend=.80, flat=.75):
    """A bok choy leaf along the line P: a thick white rib in the middle, a green blade that is cupped up and waves at its edge. side = which way it is wide."""
    C, _, T = path(P, 1, 6); n = len(C)-1; xs, ys = np.array(shape).T; from scipy.interpolate import PchipInterpolator; form = PchipInterpolator(xs, ys); side = np.array(side, float)
    def at(v): t = v*n; i = min(int(t), n-1); k = t-i; p = C[i]*(1-k)+C[i+1]*k; d = unit(C[min(i+1, n)]-C[max(i-1, 0)]+(C[min(i+2, n)]-C[i])*.5); s = unit(side-d*(side @ d)); return p, d, s, np.cross(d, s)
    sg = 1 if at(.5)[3][1] >= 0 else -1
    def f(u, v): p, d, s, up = at(v); x = (u-.5)*2; w = wide*float(form(v)); e = abs(x)**2.2*min(1, v*2); return p+s*x*w+up*sg*(cup*wide*x*x*float(form(v))+ruff*e*np.sin(v*waves*TAU+seed+(x > 0)*1.7))
    b.sheet(name, f, nu, nv, thick, skin, under=under); R = [(at(v)[0]+at(v)[3]*sg*rib*.10, rib*k) for v, k in ((0, 1), (.2, .92), (.45, .70), (.65, .44), (ribend, .14))]; b.tube(name+'_rib', [x[0] for x in R], [x[1] for x in R], 'rib', 8, 3, flat=flat)
    if b.parts[-1]['V'][:, 1].size and True: pass
    vein = lambda p, m, q: (1-smooth(np.abs((q[:, 1]*7-np.abs(q[:, 0]-.5)*5.0+.5) % 1-.5), .035, .10))*smooth(np.abs(q[:, 0]-.5), .03, .07)*(1-smooth(np.abs(q[:, 0]-.5), .36, .46))*smooth(q[:, 1], .2, .35)*(1-smooth(q[:, 1], .82, .95))
    b.patch(vein, '#C2E08C', on=name, much=.6); b.patch(lambda p, m, q: 1-smooth(np.minimum(np.minimum(q[:, 0], 1-q[:, 0])*2.2, 1-q[:, 1]), .02, .11), '#B2DB70', on=name, much=.7); b.patch(lambda p, m, q: (1-smooth(np.abs(q[:, 0]-.5)*(1+q[:, 1]*2.2), .05, .16)), '#E4F0BE', on=name, much=.75)
def blush(b, at, r, much=.7, colour='#EE9C86'): b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((p*np.where(p[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]])-np.array(at))/np.array(r), axis=1), .3, 1.15), colour, on='flesh', much=much)
def ribbed(b, at, r, skin, axis, k, deep, where, melt=.03, tip=0, smile=0, paint=None, lip=None):
    """An egg with soft ridges along it, round the line from tail to nose: the grooves of a whale's throat = the ribs of a stalk."""
    at, r = np.array(at, float), np.array(r, float); lip = at[1] if lip is None else lip
    ring = lambda p: np.arctan2(p[:, 0], -(p[:, 1]-at[1]-(lip-at[1])*smooth(p[:, 2], at[2], at[2]+r[2]*.92)))   # the folds all begin at the lip and run under him to the tail
    def f(p): q = p-at; q = q+np.c_[q[:, 0]*0, q[:, 2]*tip-smile*np.minimum(1.3, (q[:, 0]/r[0])**2)*smooth(q[:, 1], -.06, .10), q[:, 0]*0]; a = np.linalg.norm(q/r, axis=1); g = np.maximum(np.linalg.norm(q/r**2, axis=1), 1e-6); w = ring(p); return a*(a-1)/g-deep*(np.abs(np.cos(w*k))**.7-.6)*where(p, w), np.zeros(len(p))
    b.mass(f, at-r-[.03, .03+abs(tip)*r[2], .03], at+r+[.03, .03+abs(tip)*r[2]+smile, .03], skin, melt, False, False)
    b.patch(lambda p, n, q: (lambda w: (1-smooth(np.abs(np.cos(w*k)), .10, .40))*(paint or where)(p, w))(ring(p)), '#8DAE62', on='flesh', much=.85)
def veins(b, k, where, much=.55):
    """The fine pale veins of a stalk run over his back from the tail to the head."""
    b.patch(lambda p, n, q: (lambda w: (1-smooth(np.abs((w*k/TAU) % 1-.5), .035, .13))*where(p))(np.arctan2(p[:, 0], p[:, 1]-.36)), '#DDF0AE', on='flesh', much=much)
def crease(b, up, low, reach, y0, y1, n=15, lift=.05, end=.03, bend=2.4):
    """The mouth of a whale lies where the lower jaw meets the head: found on the shape itself. Rises softly at its corners."""
    P = []
    for a in np.radians(np.linspace(-reach, reach, n)):
        d = np.array([np.sin(a), 0, np.cos(a)]); ys = np.linspace(y0, y1, 40); r = np.arange(.05, .8, .004)
        def out(m, y): e = m['f'](np.array([0, y, low[2]*.6])+d*r[:, None])[0]; i = np.nonzero(e < 0)[0]; return r[i[-1]] if len(i) else 0
        w = [(abs(out(up, y)-out(low_, y)), y, max(out(up, y), out(low_, y))) for low_ in (low[0],) for y in ys]; _, y, R = min(w); P.append([a, y, R])
    A, Y, R = np.array(P).T; Y = np.polyval(np.polyfit(A**2, Y, 2), A**2); k = np.abs(A)/np.radians(reach); return [np.array([0, y+end*x**bend, low[2]*.6])+np.array([np.sin(a), 0, np.cos(a)])*q for a, y, q, x in zip(A, Y, R, k)]
def groove(b, at, r, k, where, colour='#A3BC7C', much=.8):
    b.patch(lambda p, n, q: (lambda w: (1-smooth(np.abs(np.cos(w*k)), .12, .40))*where(p, w))(np.arctan2(p[:, 0]-at[0], -(p[:, 1]-at[1]))), colour, on='flesh', much=much)
def frill(b, name, way, cy, z0, z1, off, flare, wide, seed, swap=False, fine=False, nu=10, nv=13, thick=.020, back=.05):
    """A leaf of cabbage that lies on him from the tail to the head: a broad raised white rib, a yellow-green blade, and in front it opens in a frill."""
    from scipy.interpolate import PchipInterpolator; W = PchipInterpolator([0, .2, .5, .82, 1], [.50, .82, 1, 1.02, .52]); rr = np.arange(.04, .62, .004); memo = {}
    def skin(a, z):
        k = (round(a, 3), round(z, 3))
        if k not in memo: i = np.nonzero(b.field(np.array([0, cy(z), z])+np.array([np.sin(a), np.cos(a), 0])*rr[:, None]) < 0)[0]; memo[k] = rr[i[-1]] if len(i) else .06
        return memo[k]
    def f(u, v):
        x = (u-.5)*2; a = way+x*wide*float(W(v)); k = max(0, v-.52)/.48; z = z0+(z1-z0)*v-back*k**3-.055*x*x*k; r = skin(a, min(z, z1-.10))-.014+(off+.014)*float(smooth(np.array(v), 0, .13))+.052*np.sin(np.pi*min(1, v*1.12))**1.2+.020*(1-smooth(np.array(abs(x)), .16, .46))*(1-.8*k)+flare*k**1.7*(1-.12*x*x)+k**1.2*.020*np.sin(x*8.6+seed)*(.35+abs(x))-.008*abs(x)*(1-k)
        return np.array([np.sin(a)*r, cy(z)+np.cos(a)*r, z+k**1.5*.016*np.sin(x*9+seed*1.7+1)])
    f.up = lambda u, v: float(np.linalg.norm(f(u, v)*[1, 1, 0]-[0, cy(f(u, v)[2]), 0]))
    b.sheet(name, f, nu, nv, thick, *(('heart', 1, fine, False, 'napa') if swap else ('napa', 1, fine, False, 'heart'))); E = lambda q: np.abs(q[:, 0]-.5)*2
    b.patch(lambda p, m, q: (1-smooth(E(q)*(1+q[:, 1]*1.7), .34, .66))*(1-smooth(q[:, 1], .42, .80)), '#FDFCF2', on=name, much=.95); b.patch(lambda p, m, q: (1-smooth(q[:, 1], .02, .30))*.9, '#F7F6E2', on=name, much=.9); b.patch(lambda p, m, q: smooth(np.maximum(E(q)*.90, q[:, 1]), .72, .97), '#58A340', on=name, much=.9)
    b.patch(lambda p, m, q: (1-smooth(np.abs((q[:, 1]*6-E(q)*2.0+.5) % 1-.5), .04, .12))*smooth(E(q), .16, .3)*(1-smooth(E(q), .78, .95))*smooth(q[:, 1], .2, .35), '#F4F8D6', on=name, much=.6)
    return f
# ---------------------------------------------------------------- young: a small fat whale, a bok choy with a heart on its head
def young(b):
    clothes(b)
    b.ball((0, .470, .080), (.262, .250, .400), 'back'); b.ball((0, .515, .185), (.252, .228, .285), 'back', .09); up = b.masses[-1]
    b.limb([(0, .435, -.14), (0, .420, -.34), (0, .450, -.52), (0, .525, -.68)], [.232, .148, .098, .076], 'back>stalk', .08)
    throat = lambda p, w: (1-smooth(np.abs(w), 1.22, 1.50))*smooth(p[:, 2], -.36, -.16)*(1-smooth(p[:, 2], .43, .535))
    J, R = (0, .375, .110), (.308, .232, .425); ribbed(b, J, R, 'stalk', 'z', 8, .021, throat, .014, .17, .022, lambda p, w: (1-smooth(np.abs(w), 1.24, 1.42))*smooth(p[:, 2], -.40, -.20)*(1-smooth(p[:, 2], .485, .530)), .452); low = b.masses[-1]
    b.patch(lambda p, n, q: smooth(p[:, 1]-.52+(p[:, 2]+.2)*.05, 0, .16)*smooth(n[:, 1], .05, .65)*(1-smooth(p[:, 2], .28, .46)*.7)*smooth(p[:, 2], -.62, -.25), '#86BE4A', on='flesh', much=.85)
    b.patch(lambda p, n, q: (1-smooth(p[:, 2], -.70, -.54))*.8, '#CBE09A', on='flesh', much=.7)
    b.eye((.208, .522, .246), .088, (.64, .03, .80), iris='#7A4E22', size=.92, dot=.60, ring='#2A1A10', lash='#3A2A1C')
    M = crease(b, up, (low, 0, .11), 42, .32, .56, end=.036); b.line(M, .0120, '#66774A'); blush(b, (.285, .430, .235), (.050, .034, .06)); veins(b, 22, lambda p: smooth(p[:, 1], .52, .62)*smooth(p[:, 2], -.55, -.30)*(1-smooth(p[:, 2], .10, .36)))
    # the heart of the cabbage where a whale blows: a small tight bud, short leaves round it that curl away
    b.lathe('bud', [(0, -.03), (.050, -.02), (.066, .030), (.058, .085), (.030, .128), (0, .142)], 'young', (0, .735, .090), (0, 1, -.08), n=16, more=3, wave=lambda w, t: 1+.07*np.sin(w*TAU*3+t*4.5))
    b.patch(lambda p, m, q: 1-smooth(np.abs(((q[:, 0]*3+q[:, 1]*.72) % 1)-.5), .03, .13), '#5E9A3C', on='bud', much=.75)
    for i in range(3, 7):
        a = i*TAU/4+.25; d = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([np.cos(a), 0, -np.sin(a)]); at = lambda o, y, d=d: tuple(np.array([0, y, .090])+d*o); leaf(b, f'new{i}', [at(.030, .702), at(.078, .748), at(.122, .792), at(.180, .794)], t, .074, HEART, cup=.25, ruff=.006, rib=.016, nu=4, nv=7, thick=.014, seed=i)
    # flippers and tail: leaves of bok choy; the tail is lifted, two leaves wide apart
    for m, s in ((1, 'l'), (-1, 'r')):
        leaf(b, 'fin_'+s, [(.175*m, .350, .105), (.310*m, .285, .070), (.460*m, .245, -.010), (.610*m, .260, -.095), (.715*m, .305, -.150)], (-.25*m, 0, 1), .150, cup=.30, ruff=.016, rib=.050, seed=1.2)
        leaf(b, 'tail_'+s, [(.010*m, .505, -.640), (.085*m, .565, -.730), (.200*m, .625, -.800), (.330*m, .690, -.850), (.430*m, .770, -.865)], (.45*m, -.55, .75), .172, cup=.20, ruff=.018, rib=.052, seed=2.4)
# ---------------------------------------------------------------- grown: a real whale, and the whole cabbage is his cloak
def grown(b):
    clothes(b); b.skin('napa', '#A9CF62', deep='#4E8C3E', light='#EDF7B4', brush=.09, grain=14, shade=.5, edge=.7); b.skin('heart', '#F4F0B8', deep='#DDE394', light='#FFFDE0', brush=.06, shade=.25); b.skin('dew', '#D2F0EE', deep='#6FB4C0', light='#FFFFFF', brush=.02, shade=.4, edge=.6)
    # a long broad head, a lower jaw that is wider than it, a body that runs out into a lifted tail
    b.ball((0, .530, .060), (.305, .285, .460), 'back'); b.ball((0, .585, .370), (.268, .205, .345), 'back', .10); up = b.masses[-1]
    b.limb([(0, .520, -.12), (0, .505, -.38), (0, .530, -.62), (0, .610, -.82), (0, .725, -.965)], [.275, .212, .138, .096, .080], 'back>stalk', .08)
    throat = lambda p, w: (1-smooth(np.abs(w), 1.24, 1.52))*smooth(p[:, 2], -.42, -.20)*(1-smooth(p[:, 2], .64, .765))
    J, R = (0, .435, .270), (.338, .238, .500); ribbed(b, J, R, 'stalk', 'z', 8, .025, throat, .014, .19, .055, lambda p, w: (1-smooth(np.abs(w), 1.26, 1.44))*smooth(p[:, 2], -.42, -.20)*(1-smooth(p[:, 2], .680, .755)), .545); low = b.masses[-1]
    b.patch(lambda p, n, q: smooth(p[:, 1]-.60, 0, .17)*smooth(n[:, 1], .05, .65)*(1-smooth(p[:, 2], .46, .70)*.6), '#86BE4A', on='flesh', much=.85); b.patch(lambda p, n, q: (1-smooth(p[:, 2], -.98, -.80))*.8, '#CBE09A', on='flesh', much=.7)
    b.eye((.236, .592, .385), .094, (.68, .03, .74), iris='#6A421E', size=.96, dot=.66, ring='#3A2416', lash='#3A2A1C')
    M = crease(b, up, (low, 0, .27), 54, .34, .64, n=21, end=.135, bend=1.8); b.line(M, .0125, '#5C6C3C'); blush(b, (.325, .448, .375), (.070, .042, .085), .85, '#F79C8C'); veins(b, 24, lambda p: smooth(p[:, 1], .62, .72)*(1-smooth(p[:, 2], .26, .52)), .45)
    # the blow of the whale: a fountain of young leaves
    for i in range(5):
        a = i*TAU/5+.63; d = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([np.cos(a), 0, -np.sin(a)]); at = lambda o, y, d=d: tuple(np.array([0, y, .270])+d*o); leaf(b, f'new{i}', [at(.006, .760), at(.024, .865), at(.075, .955), at(.150, .975), at(.200, .920)], t, .062, HEART, cup=.22, ruff=.006, rib=.018, skin='young', under='young', nu=5, nv=9, thick=.014, seed=i)
    # the cloak: leaves like roof tiles from the tail to the head, that open round it in a frill
    cy = lambda z: float(np.interp(z, [-.96, -.82, -.62, -.38, -.12, .5], [.72, .61, .53, .505, .52, .53]))
    for i, w in enumerate((46, -46, 118, -118)): frill(b, f'in{i}', np.radians(w), cy, -.66, .13, .012, .085, .56, i*2.1, swap=abs(w) > 100, fine=abs(w) > 100, nu=9)
    L = [frill(b, f'out{i}', np.radians(w), cy, -.60, .20, .050, .125, .60, i*1.7+.6) for i, w in enumerate((0, 86, -86))]
    # three drops of dew on the frill
    for i, (k, u, v, r) in enumerate(((0, .80, .84, .036), (1, .34, .86, .034), (2, .30, .80, .040))):
        p = L[k](u, v); e = np.array([p[0], p[1]-cy(p[2]), 0]); at = p+unit(e)*r*.75; b.lathe('dew', [(0, -r), (r*.70, -r*.72), (r, 0), (r*.72, r*.68), (0, r)], 'dew', at, n=12, more=2, fine=True)
    # long flippers of leaf, and the tail of a whale: two leaves spread and lifted
    for m, s in ((1, 'l'), (-1, 'r')):
        leaf(b, 'fin_'+s, [(.210*m, .370, .300), (.360*m, .275, .270), (.520*m, .205, .180), (.680*m, .190, .060), (.790*m, .225, -.030)], (-.30*m, 0, 1), .150, cup=.26, ruff=.016, rib=.052, seed=1.2, nu=8, nv=12)
        leaf(b, 'tail_'+s, [(.010*m, .690, -.930), (.095*m, .765, -1.010), (.230*m, .840, -1.070), (.380*m, .920, -1.110), (.500*m, 1.020, -1.110)], (.45*m, -.55, .75), .200, cup=.18, ruff=.018, rib=.054, seed=2.4, nu=8, nv=12)
raw('paksoe_a', young, flesh=9000)
raw('paksoe_b', grown, flesh=8000)
fins = lambda *k: [x+y for x in k for y in ('', '_rib')]
ALONG = [('out0', 'x_cb'), ('out1', 'x_cl_l'), ('out2', 'x_cl_r'), ('in0', 'x_cl_l'), ('in1', 'x_cl_r'), ('in2', 'x_cl_l'), ('in3', 'x_cl_r')]; _weights = _raw.kit.weights
def weights(sh, B, *a, **k):
    """The cloak goes along with him from the tail to the head; only its frill swings."""
    J, w, W = _weights(sh, B, *a, **k)
    if sh.name != 'paksoe_b': return J, w, W
    by = {b[0]: i for i, b in enumerate(B)}; Z = [-.66, -.46, -.22, .0, .16]
    for piece, tip in ALONG:
        m = part(sh.name, piece)(sh.P, None) > 0; z = sh.P[m, 2]; X = np.zeros((m.sum(), len(B)))
        for bone, ks in (('tail1', (.45, .15, 0, 0, 0)), ('hips', (.55, .85, .6, 0, 0)), ('chest', (0, 0, .4, .8, .2)), (tip, (0, 0, 0, .2, .8))): X[:, by[bone]] += np.interp(z, Z, ks)
        W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
_raw.kit.weights = weights
NEW = ['bud']+fins(*[f'new{i}' for i in range(3, 7)]); BLOW = fins(*[f'new{i}' for i in range(5)])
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
    ground('paksoe',
      a=dict(tall=.58, mid=-.05, near=6300, far=1080, quality=74, shine=lambda p, c: .32*part('paksoe_a', 'flesh')(p, c)+.25*part('paksoe_a', *fins('fin_l', 'fin_r', 'tail_l', 'tail_r'), *NEW)(p, c), stiff={'x_new': part('paksoe_a', *NEW)}, eye=(0, 0, 0), lid='#E3EBBC', fat={'head': 1.5, 'chest': 1.2}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .43 -.08
        chest hips   0 .44 .05
        head  chest  0 .46 .14     > 0 .47 .46
        x_new head   0 .72 .09     > 0 .86 .08
        tail1 hips   0 .425 -.28
        tail2 tail1  0 .445 -.46
        tail3 tail2  0 .50 -.60    > 0 .54 -.68
        x_tl_l tail3 .05 .54 -.69
        x_tl2_l x_tl_l .20 .625 -.80 > .42 .76 -.865
        wl1 chest    .235 .32 .09
        wl2 wl1      .43 .255 .01  > .69 .29 -.13'''),
      b=dict(tall=.92, mid=-.10, near=6700, far=1030, quality=73, shine=lambda p, c: .30*part('paksoe_b', 'flesh')(p, c)+.22*part('paksoe_b', *fins('fin_l', 'fin_r', 'tail_l', 'tail_r'), *BLOW, *[f'in{i}' for i in range(4)], *[f'out{i}' for i in range(3)])(p, c)+.95*part('paksoe_b', 'dew')(p, c), stiff={'x_new': part('paksoe_b', *BLOW)}, eye=(0, 0, 0), lid='#E3EBBC', fat={'head': 1.5, 'chest': 1.2}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .51 -.15
        chest hips   0 .52 .02
        head  chest  0 .53 .20     > 0 .54 .68
        x_new head   0 .76 .27     > 0 .95 .27
        x_cl_l chest .33 .56 .0    > .44 .58 .16
        x_cb   chest 0 .82 .0      > 0 .96 .16
        tail1 hips   0 .51 -.50
        tail2 tail1  0 .56 -.70
        tail3 tail2  0 .65 -.86    > 0 .73 -.97
        x_tl_l tail3 .05 .74 -.98
        x_tl2_l x_tl_l .23 .84 -1.07 > .49 1.01 -1.11
        wl1 chest    .28 .33 .28
        wl2 wl1      .48 .225 .20   > .77 .22 -.01'''))
