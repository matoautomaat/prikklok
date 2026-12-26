"""CLOUD GARDEN - Iron Courier (spell 59): the old delivery van of this world, which is also a machine that stands up.
One set of rigid parts, each part one joint: web/sky/combat/courier_body.js knows where a part sits in the van and where in the
figure, and how it travels between the two. Our own design: jade and cream sheet metal, a red bumper, a paper lantern, brass
pipes and the head of a guardian lion. No name, sign, face or shape of anybody else's machine.
   python3 art/sky/build_courier.py        writes web/sky/assets/courier.pack
Looks along +z, its left is +x, metres. The skin of the van is drawn where it sits in the van (HOME = its middle there); the limbs
inside are drawn as they hang in the figure, from their joint down. Two meshes: `body` (painted by the light of the world, colour in
the points) and `glow` (lantern, eyes, lamps; the colour says which: red = lantern, green = eyes, blue = lamps)."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pack3d import pack
NAMES = ['pelvis', 'core', 'head', 'jaw', 'thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r', 'arm_l', 'arm_r', 'fist_l', 'breech', 'barrel', 'hood_l', 'hood_r', 'door_l', 'door_r',
         'cab', 'screen', 'lantern', 'roof', 'side_l', 'side_r', 'sill_l', 'sill_r', 'back_l', 'back_r', 'arch_l', 'arch_r', 'bump_l', 'bump_r', 'wheel_fl', 'wheel_fr', 'wheel_bl', 'wheel_br']
HOME = {'hood': (.42, 1.2, 1.62), 'door': (.97, 1.35, .72), 'cab': (0, 2.12, .72), 'screen': (0, 1.71, 1.19), 'lantern': (0, 2.52, .62), 'roof': (0, 2.2, -.95), 'side': (.97, 1.62, -.92), 'sill': (.99, .82, -.05), 'arch': (.95, .44, -1.32), 'back': (.47, 1.45, -1.98), 'bump': (.55, .6, 2.2), 'wheel_f': (.9, .44, 1.38), 'wheel_b': (.9, .44, -1.32), 'barrel': (-1.0, .52, -.05)}
C = {k: np.array([int(v[i:i+2], 16) for i in (0, 2, 4)])/255 for k, v in dict(jade='2f9c7a', leaf='58c39d', deep='1d6a56', cream='f1e2c0', sand='d9c396', red='97222e', rose='c4434a', brass='cf9a3c', gold='f0c768', iron='4a5160', steel='7f8a99', dark='2b2f3a', tyre='2a2b33', rim='b9a27a', glass='37596e', sky='7fa9bb', bone='fff4dc').items()}
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
class Part:
    def __init__(s): s.V, s.N, s.F, s.C, s.n = [], [], [], [], 0
    def add(s, V, N, F, col):
        V, N, F = np.asarray(V, float), np.asarray(N, float), np.asarray(F, int); col = np.broadcast_to(C[col] if isinstance(col, str) else np.asarray(col, float), (len(V), 3))
        s.V.append(V); s.N.append(N); s.F.append(F+s.n); s.C.append(col); s.n += len(V)
P = {n: Part() for n in NAMES}; G = {n: Part() for n in NAMES}
def rot(r):
    x, y, z = np.radians(r); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])@np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])@np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def flat(polys, cols):
    V, N, F, K = [], [], [], []
    for q, c in zip(polys, cols):
        q = np.array(q); n = np.cross(q[1]-q[0], q[2]-q[0]); l = np.linalg.norm(n)
        if l < 1e-9: continue
        i = len(V); V += list(q); N += [n/l]*len(q); F += [(i, i+k, i+k+1) for k in range(1, len(q)-1)]; K += [C[c] if isinstance(c, str) else c]*len(q)
    return np.array(V), np.array(N), np.array(F), np.array(K)
light = lambda c, k=.32: C[c]*(1-k)+np.array([1, .98, .9])*k if isinstance(c, str) else c
def box(p, at, size, col, r=(0, 0, 0), b=.035, taper=(1, 1), edge=None, to=P):
    """A box with cut edges, the cuts lighter: worn sheet metal. taper: how wide (x, z) its top is."""
    h = np.array(size)/2; b = min(b, *(h*.8)); small = sorted(size)[1] < .19 or b < .021; b = 0 if small else b; polys, cols = [], []; pt = lambda sx, sy, sz, a: np.array([sx*(h[0]-(0 if a == 0 else b)), sy*(h[1]-(0 if a == 1 else b)), sz*(h[2]-(0 if a == 2 else b))])
    for a in range(3):
        u, v = (a+1) % 3, (a+2) % 3
        for s in (1, -1):
            q = []
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                k = [0, 0, 0]; k[a] = s; k[u] = su; k[v] = sv; q.append(pt(*k, a))
            polys.append(q if s > 0 else q[::-1]); cols.append(col)
        for su in () if small else (1, -1):
            for sv in (1, -1):          # the cut along axis a
                e = []
                for f, w in ((-1, u), (1, u), (1, v), (-1, v)):
                    k = [0, 0, 0]; k[a] = f; k[u] = su; k[v] = sv; e.append(pt(*k, w))
                n = np.cross(e[1]-e[0], e[2]-e[0]); m = np.zeros(3); m[u] = su; m[v] = sv; polys.append(e if n@m > 0 else e[::-1]); cols.append(edge if edge is not None else light(col))
    for sx in () if small else (1, -1):
        for sy in (1, -1):
            for sz in (1, -1):
                q = [pt(sx, sy, sz, a) for a in range(3)]; n = np.cross(q[1]-q[0], q[2]-q[0]); polys.append(q if n@[sx, sy, sz] > 0 else q[::-1]); cols.append(light(col))
    V, _, F, K = flat(polys, cols); t = (V[:, 1]/h[1]+1)/2; V[:, 0] *= 1+(taper[0]-1)*t; V[:, 2] *= 1+(taper[1]-1)*t
    N = np.zeros_like(V); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    for i in range(3): np.add.at(N, F[:, i], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-12; R = rot(r); to[p].add(V@R.T+at, N@R.T, F, K)
def lathe(p, at, prof, col, r=(0, 0, 0), n=14, to=P):
    """Turned round its y: prof = [(radius, height[, colour])]; every step its own band, so an edge stays an edge."""
    n = min(n, 7 if max(q[0] for q in prof) < .16 else 8 if max(q[0] for q in prof) < .26 else 12); a = np.arange(n+1)/n*2*np.pi; X, Z = np.sin(a), np.cos(a); R = rot(r)
    for i in range(len(prof)-1):
        (r0, y0), (r1, y1) = prof[i][:2], prof[i+1][:2]; c = prof[i][2] if len(prof[i]) > 2 else col; d = np.array([y0-y1, r1-r0]); d = d/(np.hypot(*d)+1e-9); d = -d
        V = np.r_[np.c_[X*r0, 0*a+y0, Z*r0], np.c_[X*r1, 0*a+y1, Z*r1]]; N = np.r_[np.c_[X*d[0], 0*a+d[1], Z*d[0]], np.c_[X*d[0], 0*a+d[1], Z*d[0]]]; F = []
        for k in range(n):
            if r0 > 1e-6: F.append((k, k+1, n+1+k))
            if r1 > 1e-6: F.append((k+1, n+2+k, n+1+k))
        F = np.array(F); fn = np.cross(V[F[0, 1]]-V[F[0, 0]], V[F[0, 2]]-V[F[0, 0]]); f = F if fn@(N[F[0]].sum(0)) > 0 else F[:, ::-1]
        to[p].add(V@R.T+at, N@R.T, f, c)
def ball(p, at, size, col, n=10, m=6, r=(0, 0, 0), to=P):
    a = np.linspace(0, np.pi, m+1); V, N, F = [], [], []; s = np.array(size)
    for i in a:
        for k in range(n+1): w = k/n*2*np.pi; d = np.array([np.sin(i)*np.sin(w), np.cos(i), np.sin(i)*np.cos(w)]); V.append(d*s); q = d/s; N.append(q/np.linalg.norm(q))
    for i in range(m):
        for k in range(n):
            j = i*(n+1)+k; q = j+n+1
            if i < m-1: F.append((j, q, q+1))
            if i: F.append((j, q+1, j+1))
    R = rot(r); to[p].add(np.array(V)@R.T+at, np.array(N)@R.T, F, col)
def tube(p, pts, rad, col, n=8, to=P):
    n = min(n, 5 if np.max(rad) > .05 else 3)
    pts = np.array(pts, float); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t[0], [0, 1, 0] if abs(t[0][1]) < .9 else [1, 0, 0]); V, N, F = [], [], []; m = n+1
    for i, q in enumerate(pts):
        u = u-(u@t[i])*t[i]; u /= np.linalg.norm(u); w = np.cross(t[i], u)
        for k in range(m): a = k/n*2*np.pi; d = np.cos(a)*u+np.sin(a)*w; V.append(q+d*(rad if np.isscalar(rad) else rad[i])); N.append(d)
    for i in range(len(pts)-1):
        for k in range(n): a, b = i*m+k, (i+1)*m+k; F += [(a, a+1, b), (a+1, b+1, b)]
    to[p].add(V, N, F, col)
def rivets(p, pts, size=.022, col='gold'):
    for q in pts: box(p, q, (size*2,)*3, col, b=size*.8)
def mirror(a, b, to=None):                                 # b is a in the glass; what is drawn in the van goes round its own middle
    for S in ([P, G] if to is None else [to]):
        s, d = S[a], S[b]
        for V, N, F, K in zip(s.V, s.N, s.F, s.C): d.V.append(V*[-1, 1, 1]); d.N.append(N*[-1, 1, 1]); d.F.append(F[:, ::-1]); d.C.append(K); d.n += len(V)
here = lambda k, *p: np.array(p)-np.array(HOME[k])         # a place in the van -> in the part

# ---------------------------------------------------------------- the skin of the van
# bonnet: two halves, round to the front and to the outside
def hood():
    k, xs, zs = 'hood', [0, .3, .62, .8, .86], [1.2, 1.55, 1.85, 2.08, 2.16]
    top = lambda i, j: here(k, xs[i], [1.33, 1.32, 1.26, 1.13, .96][i]-[0, .02, .06, .15, .3][j]*(1 if i < 4 else .5), zs[j]-[0, 0, .02, .07, .16][i])
    g = np.array([[top(i, j) for j in range(5)] for i in range(5)]); V = g.reshape(-1, 3); F = [(i*5+j, i*5+j+1, i*5+j+6) for i in range(4) for j in range(4)]+[(i*5+j, i*5+j+6, i*5+j+5) for i in range(4) for j in range(4)]; F = np.array(F)
    fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); F = F if fn[:, 1].sum() > 0 else F[:, ::-1]; N = np.zeros_like(V); fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
    for i in range(3): np.add.at(N, F[:, i], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True); K = np.array([C['leaf']*.35+C['jade']*.65 if i < 3 else C['jade'] for i in range(5) for _ in range(5)])
    P['hood_l'].add(V, N, F, K); P['hood_l'].add(V-N*.05, -N, F[:, ::-1], 'deep')
    e = [g[0, j] for j in range(5)]; tube('hood_l', [q+[.03, .012, 0] for q in e], .025, 'gold', 6)          # a brass line along the seam
    for z in (1.42, 1.54, 1.66): box('hood_l', here(k, .56, 1.302-(z-1.4)*.06, z), (.3, .03, .05), 'deep', (6, 0, -9), .01)
def sign(p, at, k, ground='cream', r=(0, 0, -90)):         # our own mark, no word and no letter: a paper lantern in a ring
    lathe(p, at, [(k, -.03, 'red'), (k*.97, .02, 'red'), (k*.8, .025, ground), (0, .025)], 'red', r, 14); R = rot(r); R0 = R@rot((0, 90, 0)) if r[2] else R
    for y, z, h, w, c in ((0, 0, .5, .72, 'red'), (.42, 0, .16, .3, 'brass'), (-.42, 0, .16, .3, 'brass'), (-.6, 0, .24, .07, 'red')): box(p, np.array(at)+R@np.array([(-y*k if r[2] else 0), .035, (z*k if r[2] else -y*k)]), ((h*k, .02, w*k) if r[2] else (w*k, .02, h*k)), c, r, 0)
hood(); mirror('hood_l', 'hood_r')
# doors: a big round shoulder later. Window, handle, a line of brass, a round sign without a word
box('door_l', here('door', .965, 1.03, .72), (.1, .74, .98), 'jade', b=.04); box('door_l', here('door', .93, 1.76, .66), (.09, .74, .9), 'jade', (0, 0, 6), .04)
box('door_l', here('door', .975, 1.75, .66), (.05, .5, .68), 'glass', (0, 0, 6), .02, edge=C['sky']); box('door_l', here('door', 1.0, 1.36, .72), (.07, .09, 1.0), 'brass', b=.02); box('door_l', here('door', 1.03, 1.2, .36), (.04, .05, .2), 'steel', b=.015)
sign('door_l', here('door', 1.02, .98, .74), .25)
mirror('door_l', 'door_r')
# front of the cab: windscreen, peak and the front of the roof in one piece
box('cab', here('cab', 0, 2.17, .62), (1.84, .13, 1.12), 'jade', b=.055, edge=C['leaf']); box('cab', here('cab', 0, 2.09, 1.16), (1.8, .07, .16), 'red', (14, 0, 0), .025)
box('screen', here('screen', 0, 1.7, 1.17), (1.7, .78, .07), 'jade', (-15, 0, 0), .03)
for x in (.41, -.41): box('screen', here('screen', x, 1.71, 1.205), (.74, .6, .06), 'glass', (-15, 0, 0), .02, edge=C['sky'])
for x in (.5, -.5): box('cab', here('cab', x, 2.245, .5), (.06, .04, .8), 'brass', b=.015)
lathe('cab', here('cab', 0, 2.2, .62), [(.2, 0), (.2, .06, 'gold'), (.12, .08)], 'brass', n=12)
# the lantern: paper on ribs, brass caps, a tassel
n = 16; prof = [(.12, -.24)]+[(.335*np.cos(a)**.6, .24*np.sin(a)) for a in np.linspace(-1.1, 1.1, 8)]+[(.12, .24)]
lathe('lantern', (0, 0, 0), prof, (1, 0, 0), n=n, to=G); lathe('lantern', (0, 0, 0), [(0, -.3), (.13, -.29), (.15, -.22), (.1, -.2)], 'brass', n=12); lathe('lantern', (0, 0, 0), [(.1, .2), (.15, .22), (.13, .29), (0, .32)], 'gold', n=12)
for i in range(6):
    a = i*np.pi/3+.2; tube('lantern', [(np.sin(a)*(.35*np.cos(t)**.6), .25*np.sin(t), np.cos(a)*(.35*np.cos(t)**.6)) for t in np.linspace(-1.05, 1.05, 5)], .013, 'red', 3)
# cargo: roof, two high sides, two low sides with the arch of the wheel, two doors at the back
box('roof', here('roof', 0, 2.2, -.95), (1.88, .12, 2.06), 'cream', b=.05); 
for x in (.62, .21, -.21, -.62): box('roof', here('roof', x, 2.27, -.95), (.1, .045, 1.9), 'sand', b=.015)
sign('roof', here('roof', 0, 2.3, -.95), .52, 'cream', (0, 0, 0))
for z in (-.2, -1.7): box('roof', here('roof', 0, 2.3, z), (1.5, .05, .07), 'iron', b=.015)
box('side_l', here('side', .96, 1.63, -.92), (.09, 1.06, 1.98), 'jade', b=.04); box('side_l', here('side', 1.0, 1.72, -.92), (.05, .5, 1.6), 'cream', b=.02); box('side_l', here('side', 1.0, 1.16, -.92), (.07, .08, 1.98), 'brass', b=.02)
sign('side_l', here('side', 1.02, 1.72, -.92), .24, 'cream')
for z in (-.42, -.6, -1.24, -1.42): box('side_l', here('side', 1.03, 1.72, z), (.02, .06, .13), 'rose', b=.008)
for y in (1.25, 1.55, 1.95): box('side_l', here('side', 1.0, y, -1.93), (.09, .1, .06), 'iron', b=.02)
tube('side_l', [here('side', 1.06, 1.05, -1.72), here('side', 1.09, 1.3, -1.76), here('side', 1.09, 1.95, -1.76), here('side', 1.09, 2.3, -1.78), here('side', 1.12, 2.44, -1.88)], [.055, .055, .055, .06, .075], 'brass', 8)
for i in range(7):                                         # the arch over the back wheel
    a = np.radians(8+i*27.5); box('arch_l', here('arch', .99, .47+.57*np.sin(a), -1.32+.57*np.cos(a)), (.2, .1, .3), 'jade', (-(np.degrees(a)-90), 0, 0), .03)
mirror('side_l', 'side_r'); mirror('arch_l', 'arch_r')
box('sill_l', here('sill', .97, .93, .0), (.1, .38, .8), 'cream', b=.04); box('sill_l', here('sill', .97, .97, -.42), (.1, .3, .16), 'cream', b=.03); box('sill_l', here('sill', .98, .66, -.0), (.13, .13, .8), 'brass', b=.04)
mirror('sill_l', 'sill_r')
box('back_l', here('back', .47, 1.45, -1.98), (.9, 1.42, .09), 'jade', b=.04); box('back_l', here('back', .47, 1.75, -2.03), (.56, .46, .05), 'glass', b=.02, edge=C['sky']); box('back_l', here('back', .47, 1.18, -2.03), (.66, .34, .04), 'cream', b=.015)
box('back_l', here('back', .1, 1.4, -2.05), (.05, .34, .05), 'steel', b=.015); rivets('back_l', [here('back', x, y, -2.03) for x in (.12, .82) for y in (.84, 2.06)]); lathe('back_l', here('back', .8, .92, -2.02), [(0, -.05, 'rose'), (.07, -.05, 'rose'), (.08, 0)], 'red', (90, 0, 0), 10)
mirror('back_l', 'back_r')
box('bump_l', here('bump', .5, .6, 2.24), (1.0, .27, .2), 'red', b=.06, edge=C['rose']); box('bump_l', here('bump', 1.0, .62, 2.05), (.18, .25, .42), 'red', (0, -14, 0), .05, edge=C['rose']); box('bump_l', here('bump', .52, .6, 2.36), (.7, .07, .05), 'brass', b=.015)
mirror('bump_l', 'bump_r')
def wheel(p):
    lathe(p, (0, 0, 0), [(.1, -.12), (.36, -.17), (.44, -.11, 'iron'), (.44, .11), (.36, .17, 'cream'), (.24, .1, 'rim'), (.12, .12, 'brass'), (.09, .2, 'gold'), (0, .2)], 'tyre', (0, 0, -90), 18)
    for i in range(4): a = i*np.pi*.5; box(p, (.14, .17*np.cos(a), .17*np.sin(a)), (.05, .05, .05), 'iron', b=.015)
for f in ('wheel_f', 'wheel_b'): wheel(f+'l'); mirror(f+'l', f+'r')

# ---------------------------------------------------------------- the limbs inside (from the joint down, as they hang in the figure)
# pelvis: the engine, with the grille in front of it: a belt later
box('pelvis', (0, 0, 0), (.9, .42, .56), 'iron', b=.07); box('pelvis', (0, .02, .32), (1.46, .46, .12), 'cream', b=.05)
for i in range(4): box('pelvis', (0, -.12+i*.085, .39), (.86, .04, .07), 'steel', b=.02)
box('pelvis', (0, .01, .41), (.12, .36, .07), 'red', b=.02)
box('pelvis', (0, .23, .39), (.98, .07, .08), 'brass', b=.02); box('pelvis', (0, -.2, .39), (.98, .07, .08), 'brass', b=.02)
for x in (.6, -.6): lathe('pelvis', (x, .03, .38), [(.17, -.05), (.17, .06, 'gold'), (.13, .07)], 'brass', (90, 0, 0), 14); ball('pelvis', (x, .03, .43), (.135, .135, .06), (0, 0, 1), 10, 4, to=G)
box('pelvis', (0, -.3, .05), (.34, .3, .4), 'dark', b=.06); 
for x in (.36, -.36): lathe('pelvis', (x, -.12, 0), [(.2, -.12), (.23, -.06, 'brass'), (.23, .06), (.2, .12), (0, .13)], 'iron', (0, 0, 90 if x > 0 else -90), 12)
for y, w in ((.08, .56), (.25, .62), (.42, .7)): box('core', (0, y-.96, 0), (w, .15, .46), 'iron' if y != .25 else 'steel', b=.05)
for x in (.2, -.2): tube('core', [(x, -.96, .24), (x*1.3, -.76, .3), (x*1.2, -.46, .26)], .04, 'brass', 6)
# breast: a round boiler with a hollow for the lantern
box('core', (0, .02, -.06), (1.36, .98, .72), 'iron', b=.13, taper=(1.12, 1.05)); box('core', (0, .52, -.05), (1.2, .16, .62), 'deep', b=.06); box('core', (0, -.44, .1), (.86, .18, .62), 'brass', b=.05)
lathe('core', (0, .02, .27), [(.44, -.05), (.46, .1, 'gold'), (.4, .13, 'dark'), (.36, .0, 'dark'), (0, -.02)], 'brass', (90, 0, 0), 18)
for x in (.72, -.72): lathe('core', (x, .3, 0), [(.24, -.14), (.27, -.05, 'brass'), (.27, .05), (.24, .14), (0, .15)], 'iron', (0, 0, -90 if x > 0 else 90), 12); tube('core', [(x*.5, .1, -.42), (x*.62, .45, -.5), (x*.6, .8, -.52)], [.08, .08, .1], 'brass', 8)
lathe('core', (0, .62, 0), [(.26, -.06), (.24, .08, 'steel'), (.2, .16, 'iron'), (.17, .26)], 'iron', n=12)
# head: a guardian lion of metal, ours: broad muzzle, heavy brow, a crown of brass curls, no helmet and no mask
box('head', (0, .36, -.02), (.66, .56, .6), 'leaf', b=.12, taper=(.9, .9)); box('head', (0, .23, .37), (.46, .27, .36), 'cream', b=.09, taper=(.82, .85)); box('head', (0, .385, .5), (.24, .12, .14), 'red', b=.045, taper=(.8, .8), edge=C['rose'])
for s in (1, -1):
    box('head', (s*.17, .515, .34), (.32, .1, .2), 'brass', (12, s*8, s*-17), .035, edge=C['gold']); ball('head', (s*.175, .385, .37), (.12, .075, .06), (0, 1, 0), 8, 4, (0, s*18, s*-12), G); box('head', (s*.17, .395, .3), (.25, .17, .06), 'dark', (0, s*16, 0), .02)
    box('head', (s*.13, .1, .49), (.05, .13, .06), 'bone', b=.02, taper=(1.7, 1.5)); box('head', (s*.05, .115, .53), (.06, .07, .05), 'bone', b=.015); box('head', (s*.24, .24, .3), (.09, .13, .26), 'brass', (0, s*10, 0), .035)
    box('head', (s*.31, .7, -.06), (.17, .24, .12), 'jade', (0, 0, s*-24), .04, taper=(.55, .7)); box('head', (s*.31, .69, .0), (.09, .15, .04), 'red', (0, 0, s*-24), .015, taper=(.5, 1))
    for y, z, k in ((.16, .06, .125), (.4, .05, .14), (.6, -.12, .12), (.26, -.2, .15), (.5, -.3, .14), (.08, -.14, .12)): lathe('head', (s*(.36 if y > .55 else .4), y, z), [(k, -.03, 'brass'), (k*.8, .06, 'gold'), (0, .11)], 'brass', (0, 0, s*-90), 10)
for x, y, k in ((0, .74, .13), (.2, .7, .1), (-.2, .7, .1)): lathe('head', (x, y, .16), [(k, -.05, 'brass'), (k*.8, .05, 'gold'), (0, .1)], 'brass', (60, 0, 0), 10)
box('head', (0, .4, -.34), (.5, .5, .16), 'brass', b=.06)
box('jaw', (0, -.04, .2), (.42, .12, .44), 'cream', b=.045, taper=(1.08, 1.02)); box('jaw', (0, .03, .22), (.3, .05, .34), 'red', b=.015); box('jaw', (0, -.13, .36), (.2, .14, .14), 'brass', b=.045, taper=(1.4, 1.2))
for x in (.15, .05, -.05, -.15): box('jaw', (x, .06, .38), (.055, .09, .05), 'bone', b=.015, taper=(.5, .6))
for s in (1, -1): lathe('jaw', (s*.24, .0, 0), [(.09, -.03), (.09, .04), (0, .05)], 'brass', (0, 0, s*-90), 10)
# legs: short, wide, on big feet
box('thigh_l', (0, -.42, 0), (.46, .72, .5), 'iron', b=.08, taper=(1.15, 1.1)); box('thigh_l', (.02, -.4, .24), (.42, .56, .13), 'jade', b=.05, edge=C['leaf']); box('thigh_l', (.2, -.4, -.02), (.08, .5, .3), 'cream', b=.03); tube('thigh_l', [(-.1, -.15, -.24), (-.12, -.45, -.3), (-.08, -.75, -.24)], .045, 'brass', 6)
lathe('shin_l', (0, 0, 0), [(.2, -.25), (.24, -.2, 'brass'), (.24, .2, 'brass'), (.2, .25), (0, .26)], 'iron', (0, 0, 90), 12); lathe('shin_l', (0, 0, 0), [(0, -.26), (.2, -.25)], 'iron', (0, 0, 90), 12)
box('shin_l', (0, -.42, -.02), (.54, .66, .56), 'iron', b=.08, taper=(.86, .86)); box('shin_l', (0, -.36, .28), (.58, .7, .16), 'jade', b=.06, taper=(.8, 1), edge=C['leaf']); box('shin_l', (0, .04, .33), (.42, .28, .16), 'brass', b=.05, taper=(.7, .8), edge=C['gold']); box('shin_l', (0, -.44, .37), (.16, .4, .05), 'cream', b=.02)
box('foot_l', (0, .13, .08), (.5, .24, .74), 'iron', b=.07, taper=(.8, .8)); box('foot_l', (0, .04, .05), (.66, .1, .92), 'dark', b=.03); lathe('foot_l', (0, .27, -.05), [(.16, -.24), (.18, -.18, 'brass'), (.18, .18, 'brass'), (.16, .24), (0, .25)], 'iron', (0, 0, 90), 10); box('foot_l', (0, .14, -.36), (.34, .2, .2), 'brass', b=.05)
for a in ('thigh', 'shin', 'foot'): mirror(a+'_l', a+'_r')
# arms: left a big fist, right the breech of the cannon
ball('arm_l', (0, 0, 0), (.28, .28, .28), 'iron', 12, 8); box('arm_l', (0, -.42, 0), (.34, .56, .38), 'iron', b=.07); box('arm_l', (.13, -.4, 0), (.14, .44, .4), 'jade', b=.04, edge=C['leaf']); tube('arm_l', [(-.02, -.1, -.24), (0, -.45, -.27), (0, -.72, -.18)], .05, 'brass', 6); mirror('arm_l', 'arm_r')
lathe('fist_l', (0, 0, 0), [(0, -.24), (.17, -.23), (.2, -.17, 'brass'), (.2, .17, 'brass'), (.17, .23), (0, .24)], 'iron', (0, 0, 90), 12); box('fist_l', (0, -.36, 0), (.4, .52, .44), 'cream', b=.07, taper=(.85, .85)); box('fist_l', (0, -.62, 0), (.46, .1, .5), 'brass', b=.035)
box('fist_l', (0, -.84, .02), (.34, .32, .44), 'iron', b=.08)
for i in range(4): box('fist_l', (.13, -.86, -.15+i*.115), (.2, .3, .1), 'steel', b=.03); box('fist_l', (.05, -1.0, -.15+i*.115), (.24, .1, .1), 'steel', b=.03)
box('fist_l', (-.12, -.86, .26), (.14, .24, .12), 'steel', (0, 0, 18), .035)
lathe('breech', (0, 0, 0), [(0, -.26), (.2, -.25), (.23, -.18, 'brass'), (.23, .18, 'brass'), (.2, .25), (0, .26)], 'iron', (0, 0, 90), 12)
lathe('breech', (0, -.36, 0), [(0, .3), (.26, .28), (.34, .18, 'brass'), (.36, .12, 'iron'), (.36, -.14, 'brass'), (.39, -.17, 'brass'), (.39, -.26, 'iron'), (.3, -.28), (0, -.28)], 'iron', n=16)
for i in range(6): a = i*np.pi/3; box('breech', (.36*np.sin(a), -.35, .36*np.cos(a)), (.1, .22, .07), 'red', (0, np.degrees(a), 0), .025, edge=C['rose'])
# the barrel: the big exhaust of the van. In the van it lies along the right sill with its mouth to the back
lathe('barrel', (0, 0, 0), [(0, .52), (.2, .5), (.24, .42, 'gold'), (.27, .36, 'brass'), (.27, .05, 'red'), (.285, .04, 'red'), (.285, -.1, 'red'), (.27, -.11, 'brass'), (.27, -.42, 'gold'), (.33, -.5, 'gold'), (.355, -.62, 'gold'), (.33, -.7, 'dark'), (.235, -.68, 'dark'), (.2, -.35, 'dark'), (0, -.33)], 'brass', n=18)
for i in range(3): a = i*2*np.pi/3+.5; tube('barrel', [(.29*np.sin(a), .4, .29*np.cos(a)), (.33*np.sin(a), .2, .33*np.cos(a)), (.33*np.sin(a), -.25, .33*np.cos(a)), (.29*np.sin(a), -.42, .29*np.cos(a))], .03, 'iron', 6)

# ---------------------------------------------------------------- dust, dark corners and the file
for S in (P, G):
    for k in ('head', 'jaw'): S[k].V = [v*1.28 for v in S[k].V]
def put(S, name):
    V, N, F, K, J, n = [], [], [], [], [], 0
    for j, k in enumerate(NAMES):
        s = S[k]
        if not s.n: continue
        v, c = np.concatenate(s.V), np.concatenate(s.C).copy()
        if S is P:
            h = HOME.get(k.rsplit('_', 1)[0] if k[-2:] in ('_l', '_r') else k[:-1] if k.startswith('wheel') else k)
            if h: y = v[:, 1]+h[1]; w = np.clip(1.05-y, 0, 1)[:, None]*.42; c = c*(1-w)+np.array([.66, .55, .4])*w   # the road stays on it
            else: y = v[:, 1]; c *= 1-.16*np.clip((y.max()-y)/(np.ptp(y)+1e-6), 0, 1)[:, None]
            c = lin(np.clip(c, 0, 1))
        V.append(v); N.append(np.concatenate(s.N)); F.append(np.concatenate(s.F)+n); K.append(c); J.append(np.full(len(v), j)); n += len(v)
    V, N, F, K, J = map(np.concatenate, (V, N, F, K, J))
    a = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); F = F[np.linalg.norm(a, axis=1) > 1e-7]
    q = np.unique(np.c_[np.round(V*8192), np.round(N*127), np.round(K*255), J].astype(int), axis=0, return_index=True, return_inverse=True); i, inv = q[1], q[2].ravel(); order = np.argsort(i); back = np.empty(len(i), int); back[order] = np.arange(len(i)); i = i[order]
    J4 = np.zeros((len(i), 4), int); J4[:, 0] = J[i]; W = np.zeros((len(i), 4)); W[:, 0] = 1
    return {'name': name, 'V': V[i], 'N': N[i], 'U': np.zeros((len(i), 2)), 'F': back[inv][F], 'J': J4, 'W': W, 'C': np.c_[K[i], np.ones(len(i))]}
parts = [put(P, 'body'), put(G, 'glow')]
print({k: sum(len(f) for f in P[k].F) for k in NAMES}); print('parts', len(NAMES), 'points', [len(p['V']) for p in parts], 'triangles', sum(len(p['F']) for p in parts))
home = {k+s: [m*h[0], h[1], h[2]] for k, h in HOME.items() if k in ('hood', 'door', 'side', 'sill', 'arch', 'back', 'bump', 'wheel_f', 'wheel_b') for s, m in ((('_l', 1), ('_r', -1)) if not k.startswith('wheel') else (('l', 1), ('r', -1)))}; home.update({k: list(HOME[k]) for k in ('cab', 'screen', 'lantern', 'roof', 'barrel')})
pack(parts, {'names': NAMES, 'home': home}, os.path.join(HERE, '../../web/sky/assets/courier.pack'))
