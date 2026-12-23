"""ECHO ISLES - Paksoe, a small whale that is a bok choy (the grooves of its throat are the ribs of the stalk, flippers and tail are leaves),
and Kropvis, who hangs upright in the air in a robe of cabbage leaves. Made here from nothing (_raw.py), like kwaki.py."""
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
def blush(b, at, r, much=.7): b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((p*np.where(p[:, :1] < 0, [[-1, 1, 1]], [[1, 1, 1]])-np.array(at))/np.array(r), axis=1), .3, 1.15), '#EE9C86', on='flesh', much=much)
def ribbed(b, at, r, skin, axis, k, deep, where, melt=.03):
    """An egg with soft ridges along it, round the line from tail to nose: the grooves of a whale's throat = the ribs of a stalk."""
    at, r = np.array(at, float), np.array(r, float)
    def f(p): q = p-at; a = np.linalg.norm(q/r, axis=1); g = np.maximum(np.linalg.norm(q/r**2, axis=1), 1e-6); w = np.arctan2(q[:, 0], -q[:, 1] if axis == 'z' else q[:, 2]); return a*(a-1)/g-deep*(np.abs(np.cos(w*k))**.7-.6)*where(p, w), np.zeros(len(p))
    b.mass(f, at-r-.03, at+r+.03, skin, melt, False, False)
    b.patch(lambda p, n, q: (lambda w: (1-smooth(np.abs(np.cos(w*k)), .10, .36))*where(p, w))(np.arctan2(p[:, 0]-at[0], -(p[:, 1]-at[1]) if axis == 'z' else p[:, 2]-at[2])), '#9DB878', on='flesh', much=.75)
# ---------------------------------------------------------------- young: a fat white drop with leaves
def young(b):
    clothes(b)
    b.ball((0, .420, .060), (.300, .285, .390), 'back'); b.ball((0, .490, .190), (.262, .232, .262), 'back', .09)
    throat = lambda p, w: (1-smooth(np.abs(w), 1.22, 1.52))*smooth(p[:, 2], -.42, -.24)*(1-smooth(p[:, 2], .34, .44))
    ribbed(b, (0, .365, .075), (.290, .262, .412), 'stalk', 'z', 8.5, .018, throat)
    b.limb([(0, .400, -.12), (0, .395, -.32), (0, .405, -.47), (0, .420, -.60)], [.235, .150, .100, .082], 'stalk', .07)
    b.patch(lambda p, n, q: smooth(p[:, 1]-.50+(p[:, 2]+.2)*.06, 0, .17)*smooth(n[:, 1], .1, .7)*(1-smooth(p[:, 2], .28, .46)*.75)*smooth(p[:, 2], -.50, -.15), '#A3CC62', on='flesh', much=.62)
    b.patch(lambda p, n, q: (1-smooth(p[:, 2], -.62, -.48))*.8, '#CBE09A', on='flesh', much=.7)
    b.eye((.196, .462, .292), .090, (.52, .05, .95), iris='#5A3A1C', size=.92, dot=.62, ring='#2A1A10', lash='#3A2A1C')
    b.line([(.292, .468, .055), (.283, .412, .150), (.250, .366, .270), (.170, .338, .395), (.075, .330, .462), (0, .334, .480), (-.075, .330, .462), (-.170, .338, .395), (-.250, .366, .270), (-.283, .412, .150), (-.292, .468, .055)], .0105, '#4C5A32'); blush(b, (.232, .395, .305), (.052, .036, .06))
    b.line([(.030, .470, .455), (.038, .463, .452)], .008, '#7C9458', both=True, fade=False)
    # the heart of the cabbage where a whale blows: a small tight bud, short leaves round it that curl away
    for i in range(7):
        a = (i*TAU/3+.5) if i < 3 else (i*TAU/4+.25); d = np.array([np.sin(a), 0, np.cos(a)]); t = np.array([np.cos(a), 0, -np.sin(a)]); at = lambda o, y, d=d: tuple(np.array([0, y, .10])+d*o)
        if i < 3: leaf(b, f'new{i}', [at(.012, .680), at(.046, .738), at(.050, .800), at(.022, .846)], t, .058, HEART, cup=-.30, ruff=.004, rib=.013, skin='young', under='young', nu=4, nv=7, thick=.013, seed=i)
        else: leaf(b, f'new{i}', [at(.030, .672), at(.072, .720), at(.112, .764), at(.168, .770)], t, .066, HEART, cup=.25, ruff=.006, rib=.015, nu=4, nv=7, thick=.013, seed=i)
    # flippers and tail: leaves of bok choy
    for m, s in ((1, 'l'), (-1, 'r')):
        leaf(b, 'fin_'+s, [(.225*m, .315, .115), (.330*m, .275, .075), (.470*m, .255, .000), (.620*m, .290, -.075), (.735*m, .350, -.115)], (-.25*m, 0, 1), .150, cup=.30, ruff=.016, rib=.046, seed=1.2)
        leaf(b, 'tail_'+s, [(.030*m, .420, -.585), (.095*m, .425, -.690), (.200*m, .440, -.800), (.330*m, .475, -.880), (.440*m, .530, -.915)], (.62*m, 0, 1), .165, cup=.22, ruff=.018, rib=.050, seed=2.4)
# ---------------------------------------------------------------- grown: hangs upright in the air, a pear of a belly in a robe of cabbage leaves
def napa(b, name, way, foot, y0, mid, y1, top, curl, wide, seed, thick=.020, nu=8, nv=12):
    """A leaf of cabbage that stands round him: a broad white rib below, a yellow-green blade above that curls outward to a frill."""
    d = np.array([np.sin(way), 0, np.cos(way)]); t = np.array([np.cos(way), 0, -np.sin(way)]); C = np.array([.05, .0, -.045]); from scipy.interpolate import PchipInterpolator
    R = PchipInterpolator([0, .3, .62, .84, 1], [foot, mid, top, top+curl*.55, top+curl]); Y = PchipInterpolator([0, .3, .62, .84, 1], [y0, y0+(y1-y0)*.38, y0+(y1-y0)*.80, y1, y1-curl*.45]); W = PchipInterpolator([0, .25, .6, .85, 1], [.42, .72, 1, .96, .55])
    def f(u, v): x = (u-.5)*2; w = wide*float(W(v)); a = way+x*w; k = max(0, v-.45)/.55; r = float(R(v))+k**1.3*.020*np.sin(x*8.5+seed)*(.4+abs(x))-.012*x*x; return np.array([np.sin(a)*r, float(Y(v))+k**2*.018*np.sin(x*10+seed*1.7+1)-.035*k*x*x, np.cos(a)*r-.045+.045*(1-v)])
    b.sheet(name, f, nu, nv, thick, 'napa', under='heart'); E = lambda q: np.abs(q[:, 0]-.5)*2
    b.patch(lambda p, m, q: (1-smooth(E(q)*(1+q[:, 1]*1.6), .34, .72))*(1-smooth(q[:, 1], .40, .74)), '#FBFBF0', on=name, much=.92); b.patch(lambda p, m, q: smooth(np.maximum(E(q)*.92, q[:, 1]), .74, .96), '#4F9A3C', on=name, much=.85)
    b.patch(lambda p, m, q: (1-smooth(np.abs((q[:, 1]*6-E(q)*2.0+.5) % 1-.5), .04, .12))*smooth(E(q), .10, .2)*(1-smooth(E(q), .8, .95))*smooth(q[:, 1], .15, .3), '#F2F6D2', on=name, much=.55)
def grown(b):
    clothes(b); b.skin('napa', '#A9CF62', deep='#4E8C3E', light='#EDF7B4', brush=.09, grain=14, shade=.5, edge=.7); b.skin('heart', '#F0EBAE', deep='#B4BE68', light='#FFFDE0', brush=.06, shade=.45); b.skin('dew', '#D2F0EE', deep='#6FB4C0', light='#FFFFFF', brush=.02, shade=.4, edge=.6)
    # the pear: a broad belly below, one with the head
    b.ball((0, .885, -.030), (.262, .222, .250), 'back'); b.ball((0, .885, .140), (.258, .142, .300), 'back', .10); b.ball((0, .620, -.010), (.262, .300, .250), 'stalk', .12)
    groove = lambda p, w: (1-smooth(np.abs(w), 1.0, 1.4))*(1-smooth(p[:, 1], .775, .800))*smooth(p[:, 1], .30, .42)
    ribbed(b, (0, .600, .035), (.292, .310, .272), 'stalk', 'y', 8, .016, groove, .05)
    chin = lambda p, w: (1-smooth(np.abs(w), 1.10, 1.45))*smooth(p[:, 2], -.02, .10)*(1-smooth(p[:, 2], .34, .43))
    ribbed(b, (0, .845, .125), (.246, .165, .300), 'stalk', 'z', 8.5, .015, chin, .05)
    b.limb([(0, .40, -.02), (0, .27, -.04), (0, .175, -.12), (0, .135, -.225), (0, .150, -.335)], [.200, .130, .096, .080, .068], 'stalk', .07)
    b.patch(lambda p, n, q: smooth(p[:, 1], .90, 1.06)*smooth(n[:, 1]-n[:, 2]*.35, -.15, .55), '#A3CC62', on='flesh', much=.60)
    # heavy eyelids, a long calm mouth
    b.eye((.212, .905, .165), .084, (.80, .03, .80), iris='#5A3A1C', size=.90, dot=.62, ring='#2A1A10', lash='#8A9A5C')
    b.line([(.272, .925, .000), (.264, .868, .085), (.246, .835, .180), (.200, .818, .290), (.110, .810, .390), (0, .808, .428), (-.110, .810, .390), (-.200, .818, .290), (-.246, .835, .180), (-.264, .868, .085), (-.272, .925, .000)], .0105, '#4C5A32'); blush(b, (.236, .858, .215), (.034, .026, .05)); b.line([(.028, .945, .405), (.036, .938, .403)], .008, '#7C9458', both=True, fade=False)
    # the two leaves on his head have grown and lie back
    for m, s in ((1, 'l'), (-1, 'r')): leaf(b, 'new_'+s, [(.012*m, 1.085, -.02), (.040*m, 1.170, -.045), (.095*m, 1.235, -.120), (.150*m, 1.235, -.225), (.180*m, 1.170, -.310)], (1, .25*m, .1), .092, HEART, cup=.20, ruff=.010, rib=.020, skin='young', under='young', nu=8, nv=10, thick=.016, seed=m)
    # the robe: an inner ring that wraps, an outer ring that opens in a frill; open in front
    for i, w in enumerate((62, 180, -62)): napa(b, f'in{i}', np.radians(w), .150, .275, .300, .770, .300, .055, .80, i*2.1)
    for i, w in enumerate((80, 130, 180, -130, -80)): napa(b, f'out{i}', np.radians(w), .190, .245, .350, .735+.060*(i == 2)+.03*(i in (1, 3)), .360, .165, .52, i*1.7+.6)
    # three drops of dew on the collar
    for i, (w, y, r) in enumerate(((66, .772, .032), (152, .828, .036), (-100, .790, .034))): w = np.radians(w); b.lathe('dew', [(0, -r), (r*.70, -r*.72), (r, 0), (r*.72, r*.68), (0, r)], 'dew', (np.sin(w)*.432, y, np.cos(w)*.432-.045), n=12, more=2)
    # hands of leaf folded on the belly; the tail of a whale behind him: two leaves spread and lifted
    for m, s in ((1, 'l'), (-1, 'r')):
        leaf(b, 'fin_'+s, [(.250*m, .680, .130), (.325*m, .600, .215), (.285*m, .510, .325), (.160*m, .465, .392), (.030*m, .490, .420)], (.1*m, 1, .1), .108, cup=.10, ruff=.010, rib=.034, seed=1.2, nu=8, nv=11)
        leaf(b, 'tail_'+s, [(.022*m, .152, -.325), (.100*m, .180, -.420), (.225*m, .255, -.500), (.360*m, .365, -.530), (.450*m, .480, -.500)], (.35*m, -.5, .8), .165, cup=.14, ruff=.014, rib=.040, seed=2.4, nu=8, nv=11)
raw('paksoe_a', young, flesh=9000)
raw('paksoe_b', grown, flesh=7000)
fins = lambda *k: [x+y for x in k for y in ('', '_rib')]
for i in range(3): hang('paksoe_b', f'in{i}', ('hips', .30), ('chest', .62), ('chest', .82))
for n, k in (('out0', 'x_cl_l'), ('out1', 'x_cl_l'), ('out2', 'x_cb'), ('out3', 'x_cl_r'), ('out4', 'x_cl_r')): hang('paksoe_b', n, (k, .80), (k, .66), ('chest', .48), ('hips', .30))
NEW = fins(*[f'new{i}' for i in range(7)])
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
      a=dict(tall=.68, mid=-.12, near=6700, shine=lambda p, c: .32*part('paksoe_a', 'flesh')(p, c)+.25*part('paksoe_a', *fins('fin_l', 'fin_r', 'tail_l', 'tail_r'), *NEW)(p, c), stiff={'x_new': part('paksoe_a', *NEW)}, eye=(0, 0, 0), fat={'head': 1.5, 'chest': 1.2}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .40 -.10
        chest hips   0 .41 .05
        head  chest  0 .43 .14     > 0 .44 .44
        x_new head   0 .685 .10     > 0 .84 .10
        tail1 hips   0 .395 -.28
        tail2 tail1  0 .405 -.44
        tail3 tail2  0 .42 -.57    > 0 .43 -.66
        x_tl_l tail3 .06 .425 -.64 
        x_tl2_l x_tl_l .22 .445 -.81 > .42 .52 -.91
        wl1 chest    .235 .31 .11
        wl2 wl1      .43 .26 .02   > .70 .33 -.10'''),
      b=dict(tall=1.22, near=6950, far=1080, quality=80, shine=lambda p, c: .30*part('paksoe_b', 'flesh')(p, c)+.22*part('paksoe_b', *fins('fin_l', 'fin_r', 'tail_l', 'tail_r', 'new_l', 'new_r'), *[f'in{i}' for i in range(3)], *[f'out{i}' for i in range(5)])(p, c)+.95*part('paksoe_b', 'dew')(p, c), stiff={f'x_new_{s}': part('paksoe_b', *fins('new_'+s)) for s in 'lr'}, eye=(0, 0, 0), lift=0, light=1, vivid=1, bones='''
        hips  -      0 .42 -.01
        chest hips   0 .56 -.01
        head  chest  0 .79 -.01     > 0 1.08 0
        x_new_l head .012 1.09 -.02  > .16 1.22 -.25
        x_cl_l chest .24 .60 -.10   > .40 .79 -.14
        x_cb   chest 0 .60 -.27     > 0 .80 -.42
        tail1 hips   0 .33 -.02
        tail2 tail1  0 .19 -.10     > 0 .14 -.32
        x_tl_l tail2 .03 .152 -.32
        x_tl2_l x_tl_l .20 .24 -.485 > .43 .45 -.51
        wl1 chest    .255 .68 .14
        wl2 wl1      .27 .56 .28    > .03 .51 .39'''))
