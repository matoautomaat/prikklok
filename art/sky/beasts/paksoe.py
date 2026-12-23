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
    b.skin('back', '#C3DA8E', deep='#5F8A52', light='#F0F7C8', brush=.08, grain=16, shade=.62, edge=.6); b.skin('stalk', '#F7F6E6', deep='#A9BC84', light='#FFFFF8', brush=.05, grain=18, shade=.6, edge=.5); b.skin('leaf', '#4F9F40', deep='#1F5C38', light='#B4DD74', brush=.11, grain=13, shade=.55, edge=.7)
    b.skin('under', '#79B955', deep='#2F7040', light='#CBE88E', brush=.08, grain=14, shade=.5); b.skin('rib', '#FAFAEE', deep='#B3C592', light='#FFFFFF', brush=.04, shade=.5, edge=.6); b.skin('young', '#9ACB4C', deep='#4C8B3A', light='#E2F49A', brush=.08, shade=.45)
SPOON = ((0, .16), (.18, .15), (.32, .42), (.52, .92), (.70, 1), (.86, .80), (.95, .48), (1, .06)); HEART = ((0, .30), (.15, .42), (.40, .85), (.65, 1), (.85, .82), (.95, .5), (1, .08))
def leaf(b, name, P, side, wide, shape=SPOON, cup=.10, ruff=.012, waves=5, rib=.034, seed=0, skin='leaf', under='under', nu=10, nv=14, thick=.018, ribend=.80, flat=.75):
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
    throat = lambda p, w: (1-smooth(np.abs(w), 1.05, 1.45))*smooth(p[:, 2], -.42, -.24)*(1-smooth(p[:, 2], .34, .44))
    ribbed(b, (0, .365, .075), (.290, .262, .412), 'stalk', 'z', 7.5, .014, throat)
    b.limb([(0, .400, -.12), (0, .395, -.32), (0, .405, -.47), (0, .420, -.60)], [.235, .150, .100, .082], 'stalk', .07)
    b.patch(lambda p, n, q: smooth(p[:, 1]-.40+(p[:, 2]+.2)*.10, 0, .16)*smooth(n[:, 1], -.1, .5)*(1-smooth(p[:, 2], .28, .46)*.75)*smooth(p[:, 2], -.50, -.15), '#A9CC6E', on='flesh', much=.65)
    b.patch(lambda p, n, q: (1-smooth(p[:, 2], -.62, -.48))*.8, '#CBE09A', on='flesh', much=.7)
    b.eye((.212, .452, .262), .086, (.74, .06, .85), iris='#5A3A1C', size=.92, dot=.62, ring='#2A1A10', lash='#3A2A1C')
    b.line([(.292, .468, .055), (.283, .412, .150), (.250, .366, .270), (.170, .338, .395), (.075, .330, .462), (0, .334, .480), (-.075, .330, .462), (-.170, .338, .395), (-.250, .366, .270), (-.283, .412, .150), (-.292, .468, .055)], .0105, '#4C5A32'); blush(b, (.232, .395, .305), (.052, .036, .06))
    b.line([(.030, .470, .455), (.038, .463, .452)], .008, '#7C9458', both=True, fade=False)
    # small new leaves where a whale blows
    for m, s in ((1, 'l'), (-1, 'r')): leaf(b, 'new_'+s, [(.010*m, .690, .10), (.030*m, .760, .095), (.075*m, .830, .07), (.150*m, .872, .03)], (0, .35, 1), .062, HEART, cup=.35, ruff=.004, rib=.013, skin='young', under='young', nu=6, nv=8, thick=.014, seed=m)
    # flippers and tail: leaves of bok choy
    for m, s in ((1, 'l'), (-1, 'r')):
        leaf(b, 'fin_'+s, [(.225*m, .315, .115), (.330*m, .275, .075), (.470*m, .255, .000), (.620*m, .290, -.075), (.735*m, .350, -.115)], (-.25*m, 0, 1), .150, cup=.30, ruff=.016, rib=.046, seed=1.2)
        leaf(b, 'tail_'+s, [(.030*m, .420, -.585), (.095*m, .425, -.690), (.200*m, .440, -.800), (.330*m, .475, -.880), (.440*m, .530, -.915)], (.62*m, 0, 1), .165, cup=.22, ruff=.018, rib=.050, seed=2.4)
raw('paksoe_a', young, flesh=9000)
fins = lambda *k: [x+y for x in k for y in ('', '_rib')]
if __name__ == '__main__':
    make('paksoe',
      a=dict(tall=.68, mid=-.12, near=5400, shine=lambda p, c: .32*part('paksoe_a', 'flesh')(p, c)+.25*part('paksoe_a', *fins('fin_l', 'fin_r', 'tail_l', 'tail_r', 'new_l', 'new_r'))(p, c), stiff={f'x_new_{s}': part('paksoe_a', *fins('new_'+s)) for s in 'lr'}, eye=(0, 0, 0), fat={'head': 1.5, 'chest': 1.2}, lift=0, light=1, vivid=1, bones='''
        hips  -      0 .40 -.10
        chest hips   0 .41 .05
        head  chest  0 .43 .14     > 0 .44 .44
        x_new_l head .01 .69 .10   > .13 .86 .04
        tail1 hips   0 .395 -.28
        tail2 tail1  0 .405 -.44
        tail3 tail2  0 .42 -.57    > 0 .43 -.66
        x_tl_l tail3 .06 .425 -.64 
        x_tl2_l x_tl_l .22 .445 -.81 > .42 .52 -.91
        wl1 chest    .235 .31 .11
        wl2 wl1      .43 .26 .02   > .70 .33 -.10'''))
