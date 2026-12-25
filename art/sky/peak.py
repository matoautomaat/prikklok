"""WOLKENTUIN, the mountain of the giants: the rock, the caves, the paths and what lies in them, in real size, made from the plan in places/peak.js.

    <python with numpy scipy> peak.py [quick]      -> web/sky/assets/peak.pack
x east, z south, y up, metres. The rock is a field of distances (inside the rock below zero) with a skin round it (surface nets); what you walk
on is laid on top as pieces of its own, exactly where the rules have it. No pictures: the paint comes from the cliff and the rock of the isles.
Colour of a point: red = how open it lies; green = light of crystals (cold), blue = light of mushrooms or embers (living), both baked;
Mushrooms and crystals stand in the pack once each (g_...) and in `grow` where they stand; the game draws them as many as there are.
alpha = what it is: 0 rock, .25 hewn stone, .5 wood, .75 bone and claw, 1 it gives light itself (then green : blue says which)."""
import os, sys, json, subprocess, numpy as np
from scipy import ndimage as nd
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = f'{HERE}/../../web/sky'; QUICK = 'quick' in sys.argv
from pack3d import pack
JS = f"""import('{WEB}/places/peak.js').then(m => {{ const C = m.makeCourse({{ level: 1 }}); C.late(); const A = 180, Y = 80, r = []; for (let j = 0; j < Y; j++) for (let i = 0; i < A; i++) r.push(+m.R(i / A * m.TAU, -14 + j * 2).toFixed(3)); console.log(JSON.stringify({{ ...C.plan, R: r, A, Y, M: m.M, go: C.roads.down.filter(q => q.walk).map(q => q.walk), guards: C.guards }})); }})"""
P = json.loads(subprocess.check_output(['node', '-e', JS])); ROOM, WAYS, M = P['ROOM'], P['WAYS'], P['M']; TAU = np.pi*2; rng = np.random.default_rng(9)
RT = np.array(P['R']).reshape(P['Y'], P['A']); RT = np.c_[RT, RT[:, :1]]
def R(a, y): a, y = np.broadcast_arrays(a, y); return nd.map_coordinates(RT, [np.clip((y+14)/2, 0, P['Y']-1), (a % TAU)/TAU*P['A']], order=1, mode='nearest')
G3 = [np.random.default_rng(s).random((32, 32, 32)).astype('f4') for s in range(4)]
def noise(x, y, z, size, k=0, octaves=3):                                       # soft 0..1, goes round
    out = 0.; s = 0.
    for o in range(octaves): f = 2**o/size; out = out+nd.map_coordinates(G3[(k+o) % 4], [(x*f+7*o) % 32, (y*f) % 32, (z*f+3*o) % 32], order=1, mode='grid-wrap')/2**o; s += 1/2**o
    return out/s
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
smin = lambda a, b, k: np.minimum(a, b)-np.maximum(k-np.abs(a-b), 0)**2/(4*k)
def way(x, z, pts):                                                             # distance to a line in the plan, and how high the line is there
    d, h = np.full(np.broadcast(x, z).shape, 1e6, 'f4'), np.zeros(np.broadcast(x, z).shape, 'f4')
    for (ax, ay, az), (bx, by, bz) in zip(pts[:-1], pts[1:]): dx, dz = bx-ax, bz-az; u = np.clip(((x-ax)*dx+(z-az)*dz)/max(dx*dx+dz*dz, 1e-9), 0, 1); e = np.hypot(x-ax-dx*u, z-az-dz*u); m = e < d; d = np.where(m, e, d); h = np.where(m, ay+(by-ay)*u, h)
    return d, h

# ------------------------------------------------------------------ the caves: empty inside below zero
def room(x, y, z, q, out=.35, amp=1.5, k=0):
    r = q['r']+out; d = np.hypot(x-q['x'], z-q['z']); n = noise(x, y, z, 5.5, k); up = np.clip((y-q['y'])/q['h'], 0, 1.4); wall = r*(1-.04*up)+amp*n*ss(y-q['y'], .2, 3)
    dome = (((d/wall)**2.6+(np.maximum(y-q['y'], 0)/(q['h']+1.5*n))**2.6)**(1/2.6)-1)*min(r, q['h']); return np.maximum(dome, q['y']-y)
def tube(x, y, z, q, out=.3, amp=.9, k=1):
    d, f = way(x, z, q['p']); n = noise(x, y, z, 3.6, k); w = q['w']+out+amp*n*ss(y-f, .2, 2); return np.maximum((((d/w)**2.6+(np.maximum(y-f, 0)/(q['h']+n))**2.6)**(1/2.6)-1)*q['w'], f-y)
def hall(x, y, z, q): n = noise(x, y, z, 6, 2); a, b = np.abs(x-q['x'])-q['hx']-.25-.9*n*ss(y-q['y'], .2, 3), np.abs(z-q['z'])-q['hz']-.25-.9*n*ss(y-q['y'], .2, 3); return np.maximum(np.maximum(a, b), np.maximum(y-q['y']-q['h']-1.6*n, q['y']-y))
SLA, SLB = dict(WAYS['slide_a']), dict(WAYS['slide_b'])
def lake(x, y, z):                                                              # the black lake: the floor goes down under the water
    q = dict(ROOM['lake']); d = np.hypot(x-q['x'], z-q['z']); f = room(x, y, z, {**q, 'y': q['y']-6, 'h': q['h']+6}, amp=3.0, k=3); s = P['shore']; i = P['isle']; land = lambda c, r: np.maximum(np.hypot(x-c['x'], z-c['z'])-r-(q['y']-y)*.55, y-q['y']); return np.maximum(np.maximum(f, -land(s, s['r']+.25)), -land(i, i['r']+.25))
CAVES = {
    'a': ([-34, 48, -20, 11, -54, 24], lambda x, y, z: [*[np.sqrt((x-a)**2+(y-b)**2+(z-d)**2)-e for a, b, d, e in EYES_IN], tube(x, y, z, WAYS['crack'], amp=.6), room(x, y, z, ROOM['hall_a']), tube(x, y, z, WAYS['gap']), room(x, y, z, ROOM['hall_b'], k=2), tube(x, y, z, WAYS['down_a']), room(x, y, z, ROOM['heart'], amp=2.4), gapfloor(x, y, z), tube(x, y, z, WAYS['descent']), np.maximum(np.maximum(np.abs(x)-3.35, z+48), np.maximum(-12-y, y+2.7))]),
    'b': ([-80, -10, -25, -4, -114, -20.4], lambda x, y, z: [tube(x, y, z, WAYS['descent']), hall(x, y, z, ROOM['maze']), tube(x, y, z, WAYS['den']), room(x, y, z, ROOM['krakel'], amp=2), tube(x, y, z, WAYS['slide_0']), tube(x, y, z, SLA)]),
    'h': ([-24, 24, -28, -1, -118, -49], lambda x, y, z: [tube(x, y, z, WAYS['stairs'], out=.2, amp=.5), room(x, y, z, ROOM['holle'], amp=2)]),
    'c': ([-52, 60, -54, -12, -32, 48], lambda x, y, z: [tube(x, y, z, SLA), room(x, y, z, ROOM['bowl']), tube(x, y, z, SLB), lake(x, y, z)]),
}
def gapfloor(x, y, z): d, f = way(x, z, WAYS['gap']['p']); w = WAYS['gap']['w']; e = (x-WAYS['gap']['p'][0][0])*-.8+(z-WAYS['gap']['p'][0][2])*-.6; return np.maximum(np.maximum(d-w-.4, np.abs(x+4.7)-3.1), np.maximum(y+4, -14-y)) # between the pillars it goes down into the dark
def cave(k, x, y, z):
    l = CAVES[k][1](x, y, z); f = l[0]
    for q in l[1:]: f = np.minimum(f, q)
    return -f

# ------------------------------------------------------------------ the mountain
RIB = [r for r in P['ribbons'] if not r['inside']]
EYES = [(-20.5, 48.4, 6.0, 1.0), (-15.8, 53.8, 13.7, 1.6), (-5.7, 117.8, -.4, 1.2), (27.2, 5.8, 19.6, 1.4), (28.5, 5.8, 18, 1.8), (36.9, 13.7, .1, 1.4), (30.4, 21.8, -33.6, 1.2), (-26.9, 45.4, .4, .9), (-20.5, 50, 11.3, 1.1), (.6, 61.8, 9.9, 1), (-2.6, 69.7, 7.2, 1), (10.1, 77.8, 5.8, 1)]; EYES_IN = [(-17.3, -13.3, -40.4, 1.1)] # here the lens stood in the rock (measured in the browser): a hollow of its own
def along(x, z, r):                                                             # a piece of the long way: its own outline, but the height knows a little more of the way on both sides (hi)
    d, h = way(x, z, r['pts']); return (d, way(x, z, r['hi'])[1]) if 'hi' in r else (d, h)
def clear(x, y, z):                                                             # above every path, stone, bridge and climb there is air: below zero = keep free
    c = np.full(np.broadcast(x, y, z).shape, 1e3, 'f4')
    for r in RIB: d, f = along(x, z, r); c = np.minimum(c, np.maximum((((d/(r['w']+.35))**3+(np.maximum(y-f, 0)/5.2)**3)**(1/3)-1)*r['w'], f-.05-y))
    for a, b, d, e in EYES: c = np.minimum(c, np.sqrt((x-a)**2+(y-b)**2+(z-d)**2)-e)
    for t in P['teeth']:
        if t['y'] > 5: c = np.minimum(c, np.maximum(np.hypot(x-t['x'], z-t['z'])-t['r']-.7, np.maximum(t['y']-1.9-y, y-t['y']-5)))
    for b in P['bridges']: c = np.minimum(c, np.maximum(np.maximum(np.abs(x-b['x'])-b['w']-1.1, np.abs(z-(b['z0']+b['z1'])/2)-abs(b['z1']-b['z0'])/2), np.maximum(b['y0']-3-y, y-b['y1']-5)))
    for q in P['climbs']: c = np.minimum(c, np.maximum(np.maximum(np.abs(x-q['x'])-q['w']-1.2, q['z']+.05-z), np.maximum(q['y0']-.05-y, y-q['y1']-3)))
    for s in P['slabs']: c = np.minimum(c, np.maximum(np.maximum(s['x0']-.1-x, x-s['x1']-.1), np.maximum(np.maximum(s['z0']-.4-z, z-s['z1']-3), np.maximum(s['y']-.05-y, y-s['y']-5))))
    q = P['crackUp']; d, f = way(x, z, q['pts']); return np.minimum(c, np.maximum((((d/(q['w']+.25))**3+(np.maximum(y-f, 0)/7.5)**3)**(1/3)-1)*q['w'], f-.05-y))
def rockface(x, y, z):
    dx, dz = x-M[0], z-M[1]; d = np.hypot(dx, dz); a = np.arctan2(dx, dz); big = noise(x, y*.55, z, 13, 0, 2)-.5; mid = noise(x, y*.7, z, 5, 1, 2)-.42; ridge = 1-np.abs(2*noise(x, y*.35, z, 9, 2, 2)-1); r = R(a, y)-.55+3.6*np.maximum(big, -.1)+2.6*np.maximum(mid, -.12)+2.2*(ridge-.75); f = d-r; f = np.maximum(f*.86, y-125.86); f = np.maximum(f, -3.5-y)
    q = ROOM['quarry']; e = np.hypot(x-q['x'], z-q['z']); n = noise(x, y, z, 6, 3); low = np.maximum(46-y, 0); ring = np.maximum(np.maximum(e-(q['wall']-.3+2.4*n-low*.28), y-(57+7*n)), np.minimum(q['r']+.35+1.2*n*ss(y, 46, 49)-e, y-45.5)); ring = np.maximum(ring, -y+8+10*n); base = np.maximum(e-q['r']+low*.3-2, y-45.86); f = smin(f, np.minimum(ring, base), 1.2)
    for r in RIB+P['fill']:                                                     # a shelf under every path
        w, h = along(x, z, r); f = np.minimum(f, np.maximum(w-r['w']-.05+(h-y)*.42-.5*noise(x, y, z, 2.5, 1, 1)*ss(h-y, .2, 1.4), np.maximum(y-h+.10, h-5.5-y)))
    for s in P['slabs']: h = s['y']; f = np.minimum(f, np.maximum(np.maximum(np.maximum(s['x0']-x, x-s['x1']), z-s['z1'])+(h-y)*(.25 if s.get('spur') else .45)-.35*n, np.maximum(np.maximum(y-h+.08, h-7-y), s['z0']-4-z)))
    for q in P['climbs']: f = np.minimum(f, np.maximum(np.maximum(np.abs(x-q['x'])-q['w']-.9-.5*n, np.abs(z-q['z']+2.4)-2.32), np.maximum(y-q['y1']+.08, q['y0']-1-y)))
    f = np.maximum(f, -clear(x, y, z)); return np.maximum(f, -tube(x, y, z, WAYS['crack'], amp=.6))

# ------------------------------------------------------------------ a skin round a field
def skin(fn, box, h):
    x0, x1, y0, y1, z0, z1 = box; X, Y, Z = np.arange(x0, x1+h, h, 'f4'), np.arange(y0, y1+h, h, 'f4'), np.arange(z0, z1+h, h, 'f4'); F = np.empty((len(X), len(Y), len(Z)), 'f4')
    for i in range(0, len(X), 16): F[i:i+16] = fn(*np.meshgrid(X[i:i+16], Y, Z, indexing='ij'))
    S = F < 0; c = np.zeros([n-1 for n in F.shape], 'u1')
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1): c += S[a:F.shape[0]-1+a, b:F.shape[1]-1+b, d:F.shape[2]-1+d]
    act = (c > 0) & (c < 8); idx = np.full(act.shape, -1, 'i4'); I = np.argwhere(act); idx[act] = np.arange(len(I)); acc = np.zeros((len(I), 3)); cnt = np.zeros(len(I)); I0, I1, I2 = I.T
    C = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]
    for p in C:
        for ax in range(3):
            if p[ax]: continue
            q = list(p); q[ax] = 1; f0, f1 = F[I0+p[0], I1+p[1], I2+p[2]], F[I0+q[0], I1+q[1], I2+q[2]]; m = (f0 < 0) != (f1 < 0); t = np.where(m, f0/np.where(m, f0-f1, 1), 0); v = np.zeros((len(I), 3)); v[:] = p; v[:, ax] += t; acc[m] += v[m]; cnt[m] += 1
    V = I+acc/cnt[:, None]; T = []
    for ax in range(3):                                                         # every edge that goes through the skin: four cells round it, two triangles
        s0 = [slice(None)]*3; s1 = [slice(None)]*3; s0[ax] = slice(0, -1); s1[ax] = slice(1, None); m = S[tuple(s0)] != S[tuple(s1)]; e = np.argwhere(m); b, d = (ax+1) % 3, (ax+2) % 3; e = e[(e[:, b] > 0) & (e[:, d] > 0) & (e[:, b] < F.shape[b]-1) & (e[:, d] < F.shape[d]-1)]
        def at(i, j): q = e.copy(); q[:, b] -= i; q[:, d] -= j; return idx[q[:, 0], q[:, 1], q[:, 2]]
        A, B, Cc, D = at(1, 1), at(0, 1), at(0, 0), at(1, 0); fl = S[tuple(e.T)]; T.append(np.where(fl[:, None], np.c_[A, B, Cc], np.c_[A, Cc, B])); T.append(np.where(fl[:, None], np.c_[A, Cc, D], np.c_[A, D, Cc]))
    T = np.concatenate(T); T = T[(T >= 0).all(1)]; V = V*h+np.array([x0, y0, z0]); return V, T, (F, (x0, y0, z0), h)
def normals(V, T): n = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]]); N = np.zeros_like(V); [np.add.at(N, T[:, i], n) for i in range(3)]; return N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def field(g, V): F, o, h = g; return nd.map_coordinates(F, ((V-np.array(o))/h).T, order=1, mode='nearest')
def openness(g, V, N): o = np.ones(len(V)); [o.__isub__(k*np.clip(1-field(g, V+N*d)/d/.86, 0, 1.3)) for d, k in ((.8, .22), (2., .30), (4.5, .32))]; return np.clip(o, .1, 1)

# ------------------------------------------------------------------ loose pieces: everything ends up in piles
class Pile:
    def __init__(s): s.V, s.N, s.C, s.F, s.n = [], [], [], [], 0
    def add(s, V, T, C, N=None): V = np.asarray(V, float); T = np.asarray(T, int); s.V.append(V); s.N.append(normals(V, T) if N is None else N); s.C.append(np.broadcast_to(np.asarray(C, float), (len(V), 4)).copy()); s.F.append(T+s.n); s.n += len(V)
    def done(s, name): return name, np.concatenate(s.V), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.F)
def flat(V, T): return V[T].reshape(-1, 3), np.arange(len(T)*3).reshape(-1, 3)
BV = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); BF = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
def roty(V, a): c, s = np.cos(a), np.sin(a); return np.c_[V[:, 0]*c+V[:, 2]*s, V[:, 1], -V[:, 0]*s+V[:, 2]*c]
def box(p, c, h, C, yaw=0, jit=0., tip=None):                                   # c = middle, h = half sizes
    V = BV*np.array(h)+(rng.random((8, 3))-.5)*2*jit; V = roty(V, yaw) if yaw else V
    if tip is not None: V = V@tip.T
    p.add(*flat(V+np.array(c), BF), C)
def ring(p, prof, at, C, seg=10, wob=0., squash=1., yaw=0., close=True):         # profile (radius, height) from below to above, round
    q = np.array(prof, float); a = np.arange(seg)/seg*TAU; w = 1+wob*(rng.random((len(q), seg))-.5)*2; V = np.stack([q[:, :1]*np.sin(a)*w, np.repeat(q[:, 1:2], seg, 1), q[:, :1]*np.cos(a)*w*squash], -1).reshape(-1, 3); T = []
    for i in range(len(q)-1):
        for j in range(seg): o, k, e, z = i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+j, (i+1)*seg+(j+1) % seg; T += [[o, k, z], [o, z, e]]
    if close: n = len(V); V = np.r_[V, [[0, q[-1, 1], 0]]]; b = (len(q)-1)*seg; T += [[b+j, b+(j+1) % seg, n] for j in range(seg)]
    V = roty(V, yaw) if yaw else V; p.add(V+np.array(at), T, C)
def horn(p, pts, rad, C, seg=7):                                                # along points, thinner towards the end
    pts = np.array(pts, float); rad = np.broadcast_to(np.asarray(rad, float), (len(pts),)); d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = np.array([0, 1, 0.]) if abs(d[0, 1]) < .9 else np.array([1, 0, 0.]); V = []
    for i in range(len(pts)): s = np.cross(up, d[i]); s /= max(np.linalg.norm(s), 1e-9); u = np.cross(d[i], s); up = u; a = np.arange(seg)/seg*TAU; V.append(pts[i]+rad[i]*(np.cos(a)[:, None]*s+np.sin(a)[:, None]*u))
    V = np.concatenate(V); T = []
    for i in range(len(pts)-1):
        for j in range(seg): o, k, e, z = i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+j, (i+1)*seg+(j+1) % seg; T += [[o, k, z], [o, z, e]]
    n = len(V); V = np.r_[V, [pts[-1]], [pts[0]]]; b = (len(pts)-1)*seg; T += [[b+j, b+(j+1) % seg, n] for j in range(seg)]+[[(j+1) % seg, j, n+1] for j in range(seg)]; p.add(V, T, C)
ROCK, HEWN, WOOD, BONE = [1, 0, 0, 0], [1, 0, 0, .25], [1, 0, 0, .5], [1, 0, 0, .75]; COLD, LIVE, EMBER = [1, 1, .0, 1], [1, .0, 1, 1], [1, .6, .6, 1]
def disc(p, x, y, z, r, h, C=ROCK, seg=11):                                     # a stone to stand on: flat on top, broken off below
    k = 1+.10*(rng.random(seg)-.35); a = np.arange(seg)/seg*TAU+rng.random(); L = [(1.0, 0), (1.03, -.22), (.86, -.55*h), (.42, -h), (.12, -h*1.25)]; V = np.concatenate([np.c_[r*q*k*np.sin(a), np.full(seg, v)+(0 if v == 0 else (rng.random(seg)-.5)*.16*h), r*q*k*np.cos(a)] for q, v in L]); T = []
    for i in range(len(L)-1):
        for j in range(seg): o, q, e, w = i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+j, (i+1)*seg+(j+1) % seg; T += [[o, w, q], [o, e, w]]
    V, T = flat(V, np.array(T)); p.add(V+[x, y, z], T, C); t = np.r_[[[0, 0, 0]], np.c_[r*k*np.sin(a), np.zeros(seg), r*k*np.cos(a)]]; p.add(t+[x, y, z], [[0, 1+j, 1+(j+1) % seg] for j in range(seg)], C)
def strip(p, pts, w, C=ROCK, dy=0., edge=.12, hi=None):                                  # the path itself, exactly as high as the rules say
    q = np.array(pts, float); L = [q[0]]
    for a, b in zip(q[:-1], q[1:]): n = max(1, int(np.linalg.norm(b-a)/.9)); L += [a+(b-a)*i/n for i in range(1, n+1)]
    q = np.array(L); d = np.gradient(q, axis=0)
    if hi is not None:                                                          # a piece of the long way: at both ends across the bend, not across the piece, so two pieces share one edge and no wedge stays open
        h = np.array(hi, float); a, b = (int(np.argmin(np.linalg.norm(h-e, axis=1))) for e in (q[0], q[-1])); unit = lambda v: v/max(np.linalg.norm(v[[0, 2]]), 1e-9)
        if a > 0: d[0] = unit(h[a]-h[a-1])+unit(h[a+1]-h[a])
        if b < len(h)-1: d[-1] = unit(h[b]-h[b-1])+unit(h[b+1]-h[b])
        for k, e, on in ((0, -1, a > 0), (-1, 1, b < len(h)-1)):                # and it goes on for a bit under the next one: no slit where the bend or the width changes
            if on: n = q[k]+unit(d[k])*[e*.7, 0, e*.7]; n[1] = way(n[0], n[2], hi)[1]-.04; q = np.r_[[n], q] if k == 0 else np.r_[q, [n]]; d = np.r_[[d[0]], d] if k == 0 else np.r_[d, [d[-1]]]
    s = np.c_[d[:, 2], 0*d[:, 0], -d[:, 0]]; s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); V, T = [], []; n = len(q)
    if hi is not None: s[0] *= .68 if a > 0 else 1; s[-1] *= .68 if b < len(h)-1 else 1 # what goes under the next piece is narrower: it never sticks out from under the wall
    for i, o in enumerate((-1, -.96, 0, .96, 1)): e = 1+(edge*(rng.random(n)-.3) if i in (0, 1, 3, 4) else 0); V.append(q+s*(o*w*e if np.ndim(e) else o*w)[:, None] if np.ndim(e) else q+s*o*w); V[-1][:, 1] += dy-(.34 if i in (0, 4) else 0)
    V = np.concatenate(V)
    for i in range(4):
        for j in range(n-1): o = i*n+j; T += [[o, o+1, o+n], [o+1, o+n+1, o+n]]
    p.add(V, T, C)
LIGHTS = {'cold': [], 'live': [], 'ember': []}; GROW = {}
def grow(name, x, y, z, s, yaw=None): GROW.setdefault(name, []).append([round(float(v), 2) for v in (x, y, z, s, rng.random()*TAU if yaw is None else yaw)])
def crystals(x, y, z, s, up=True, lamp=True, kind='cold'):
    grow(('g_cry' if up else 'g_drop')+str(int(rng.random()*3)), x, y, z, s)
    if lamp: LIGHTS[kind].append((x, y+s*.7*(1 if up else -1), z, s))
def shrooms(x, y, z, s, lamp=True):
    k = int(rng.random()*3); grow('g_mush'+str(k), x, y, z, s)
    if lamp: LIGHTS['live'].append((x, y+s*.92, z, s))
def crystal(p, x, y, z, s, n=5, tip=None, kind='cold', lamp=True):
    for i in range(n):
        a, l, r = rng.random()*TAU, s*(.6+.9*rng.random())*(1.5 if i == 0 else 1), s*.17*(1+.5*rng.random()); lean = 0.05 if i == 0 else .35+.4*rng.random(); d = np.array([np.sin(a)*lean, 1, np.cos(a)*lean]); d /= np.linalg.norm(d); b = np.array([x+np.sin(a)*s*.25*(i > 0), y-.15, z+np.cos(a)*s*.25*(i > 0)]); d = d*(tip or 1)
        u = np.cross(d, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(d, u); g = np.arange(5)/5*TAU; R0 = np.cos(g)[:, None]*u+np.sin(g)[:, None]*v; V = np.r_[b+R0*r*.8, b+d*l*.72+R0*r, [b+d*l]]; T = []
        for j in range(5): T += [[j, (j+1) % 5, 5+(j+1) % 5], [j, 5+(j+1) % 5, 5+j], [5+j, 5+(j+1) % 5, 10]]
        V, T = flat(V, np.array(T)); Cc = np.array(COLD if kind == 'cold' else EMBER)*np.array([1, 1, 1, 1.]); t = np.clip(((V-b)@d)/l/(1 if tip != -1 else 1), 0, 1); Cc = np.repeat(Cc[None], len(V), 0); Cc[:, 0] = .35+.65*t; p.add(V, T, Cc)
    if lamp: LIGHTS[kind].append((x, y+s*.7*(tip or 1), z, s))
def shroom(p, x, y, z, s, lamp=True):
    a = rng.random()*TAU; lean = np.array([np.sin(a), 0, np.cos(a)])*s*.18; horn(p, [[x, y-.1, z], np.array([x, y+s*.5, z])+lean*.4, np.array([x, y+s, z])+lean], [s*.10, s*.075, s*.07], [.7, 0, .25, .75], 6); r = s*(.42+.2*rng.random()); at = np.array([x, y+s*.92, z])+lean
    ring(p, [(r*.96, -.02*s), (r, .06*s), (r*.80, .22*s), (r*.42, .33*s)], at, LIVE, 9, .05); ring(p, [(r*.10, .02*s), (r*.95, -.03*s)], at, [.5, 0, .7, 1], 9, 0, close=False)
    if lamp: LIGHTS['live'].append((*at, s))
def heap(p, x, y, z, n, s, C=ROCK):                                             # blocks that fell
    for i in range(n): a, d = rng.random()*TAU, s*1.6*rng.random()**.6; k = s*(.25+.5*rng.random()); box(p, (x+np.sin(a)*d, y+k*.35, z+np.cos(a)*d), (k, k*.7, k*.8), C, rng.random()*3, k*.22)

OUT = {}; H0, H1 = (6, 5) if 'dry' in sys.argv else (2.2, 1.8) if QUICK else (1.6, 1.35)   # dry: only to see whether this file runs; writes beside the pack
# ------------------------------------------------------------------ outside
V, T, g = skin(rockface, [-62, 52, -4.5, 129, -62, 46], H0); 
def sweep(V):                                                                   # the net of the rock is coarse (1.6 m): what of it stands on the path is pushed to the edge, what lies under it goes a bit lower. So you walk on what you see
    V = V.copy(); n = 0
    for r in RIB:
        if not r.get('way'): continue
        q, w = np.array(r['pts'], float), r['w']+.12; d, h = along(V[:, 0], V[:, 2], r); on = (d < w) & (V[:, 1] > h-.6) & (V[:, 1] < h+4.5); low = on & (V[:, 1] < h+.35); V[low, 1] = np.minimum(V[low, 1], h[low]-.45); side = (d >= w) & (d < w+1) & (V[:, 1] > h-.12) & (V[:, 1] < h+.5); V[side, 1] = h[side]-.12; high = np.where(on & ~low)[0]; n += len(high)
        for i in high:
            x, z = V[i, 0], V[i, 2]; best = (1e9, x, z)
            for a, b in zip(q[:-1], q[1:]): e = b[[0, 2]]-a[[0, 2]]; u = np.clip(((x-a[0])*e[0]+(z-a[2])*e[1])/max(e@e, 1e-9), 0, 1); f = a[[0, 2]]+e*u; k = np.hypot(x-f[0], z-f[1]); best = min(best, (k, f[0], f[1]))
            k, fx, fz = best
            if k > 1e-3: V[i, 0], V[i, 2] = fx+(x-fx)/k*w, fz+(z-fz)/k*w
    print('swept', n); return V
V = sweep(V); o = openness(g, V, normals(V, T)); C = np.c_[o, np.zeros((len(V), 3))]; print('mountain', len(V), len(T))
out = Pile(); out.add(V, T, C); walk = Pile(); rng = np.random.default_rng(4)
PATH = [1, 0, 0, .75]                                                           # worn pale stone: you see from afar where the way goes
for r in RIB: strip(walk, r['pts'], r['w']+.1, PATH if r.get('way') else ROCK, edge=.03 if r.get('way') else .12, hi=r['hi'] if r.get('way') else None)
def wall(p, pts, n0=[0]):                                                       # the low wall on the outside: rough blocks close together, now and then a taller one with a small light in it
    q = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q[:, ::2], axis=0), axis=1))]; n = max(1, int(round(L[-1]/1.15))); st = L[-1]/n
    for i in range(n):
        u = (i+.5)*st; x, y, z = (np.interp(u, L, q[:, k]) for k in range(3)); a, b = (np.array([np.interp(u+e, L, q[:, k]) for k in range(3)]) for e in (-.4, .4)); d = b-a; yaw = np.arctan2(d[0], d[2]); n0[0] += 1; mark = n0[0] % 11 == 0; h = 1.15 if mark else .56+.14*rng.random()
        box(p, (x, y+h/2-.25, z), (.24 if mark else .17+.06*rng.random(), h/2+.25, .30 if mark else st*.47), HEWN, yaw+(rng.random()-.5)*.09, .045)
        if mark: ring(p, [(.15, 0), (.19, .14), (.03, .42)], (x, y+h-.02, z), EMBER, 6)
for e in P['edges']: wall(walk, e)
strip(walk, P['crackUp']['pts'], P['crackUp']['w']+.4, dy=.01); strip(walk, WAYS['crack']['p'], 2.0, dy=.01)
for s in P['slabs']: box(walk, ((s['x0']+s['x1'])/2, s['y']-.3, (s['z0']+s['z1'])/2), ((s['x1']-s['x0'])/2+.04, .3, (s['z1']-s['z0'])/2+.04), HEWN)
for t in P['teeth']:
    if not t['live'] and t['y'] > 5: disc(walk, t['x'], t['y'], t['z'], t['r']+.06, 2.2)
def shelf(p, s): ring(p, [(s['r']*1.3, -s['h']), (s['r']*.92, -s['h']*.6), (s['r']*.9, -.7), (s['r']*1.05, -.25), (s['r']*1.03, 0)], (s['x'], s['y'], s['z']), ROCK, 10, .05)
def pad(p, s, lamp=True):                                                       # a fat mushroom you bounce on
    at = (s['x'], s['y'], s['z']); r = s['r']; ring(p, [(r*.42, -.75), (r*.34, -.3), (r*.5, -.2)], at, [.7, 0, .25, .75], 9); ring(p, [(r*1.02, -.26), (r*1.08, -.12), (r*.92, -.02), (r*.5, .03)], at, LIVE, 13, .02); ring(p, [(r*.2, -.22), (r*1.0, -.27)], at, [.5, 0, .7, 1], 11, 0, close=False)
    if lamp: LIGHTS['live'].append((s['x'], s['y']+.4, s['z'], .95))
for s in P['shelves']:
    if not s['inn']: shelf(walk, s)
for s in P['pads']:
    if not s['inn']: pad(walk, s, False)
def floor(p, x, y, z, r, col, n=44, m=9):                                       # a round floor with rings, col(radius 0..1, angle) = its light
    a = np.arange(n)/n*TAU; V, C = [[x, y, z]], [col(np.zeros(1), np.zeros(1))[0]]; T = [[0, 1+j, 1+(j+1) % n] for j in range(n)]
    for i in range(1, m+1): k = i/m; V += list(np.c_[x+r*k*np.sin(a), np.full(n, y), z+r*k*np.cos(a)]); C += list(col(np.full(n, k), a))
    for i in range(m-1):
        for j in range(n): o, e, u, w = 1+i*n+j, 1+i*n+(j+1) % n, 1+(i+1)*n+j, 1+(i+1)*n+(j+1) % n; T += [[o, u, w], [o, w, e]]
    p.add(V, T, np.array(C))
q = ROOM['quarry']; floor(walk, q['x'], 46, q['z'], q['r']+1.6, lambda k, a: np.c_[.95-.45*ss(.42-k+.10*np.sin(a*5), 0, .3)-.3*ss(k, .8, 1), np.clip(1.1*np.exp(-(k/.24)**2)+.5*np.exp(-((k-.34)/.07)**2)*(np.sin(a*7+k*20) > .2), 0, 1), 0*k, 0*k])
q = P['nest']; floor(walk, q['x'], 126.01, q['z'], q['r']+1.1, lambda k, a: np.c_[np.clip(1-.62*np.exp(-(k/.16)**2)-.55*(np.sin(a*9+3*np.sin(a*2)) > .55)*np.exp(-(k/.42)**2)-.35*ss(k, .78, 1), .1, 1), 0*k, 0*k, 0*k])
for s in P['talus']:                                                            # what came down: great blocks at the foot
    ring(walk, [(s['r']*.9, -s['h']-1.2), (s['r']*1.08, -s['h']*.5), (s['r']*1.0, -.35), (s['r']*.7, 0)], (s['x'], s['y'], s['z']), ROCK, 7, .16)
for c in P['climbs']:                                                           # bars and ropes over the wall, so you see that you can climb there
    for y in np.arange(c['y0']+.5, c['y1']-.1, .62): box(walk, (c['x']+(rng.random()-.5)*.1, y, c['z']+.10), (c['w']*.82, .06, .07), WOOD, 0, .03)
    for s in (-1, 1): horn(walk, [[c['x']+s*c['w']*.72, c['y0']+.1, c['z']+.16], [c['x']+s*c['w']*.72, (c['y0']+c['y1'])/2, c['z']+.13], [c['x']+s*c['w']*.72, c['y1']+.05, c['z']+.10], [c['x']+s*c['w']*.66, c['y1']+.1, c['z']-.9]], .055, WOOD, 5)
# posts at both ends of a bridge
for b in P['bridges']:
    for zz, yy in ((b['z0']-.1, b['y0']), (b['z1']+.1, b['y1'])):
        for s in (-1, 1): horn(walk, [[b['x']+s*(b['w']+.25), yy-1.2, zz], [b['x']+s*(b['w']+.28), yy+.5, zz], [b['x']+s*(b['w']+.36), yy+1.5, zz]], [.17, .15, .12], WOOD, 6)
# claw marks as tall as a house: four grooves, dark, on the skin of the rock
marks = Pile(); tree = None
from scipy.spatial import cKDTree
def onrock(a, y):                                                               # where the rock is in this direction
    r = np.linspace(R(np.array([a]), np.array([y]))[0]-4, R(np.array([a]), np.array([y]))[0]+7, 60)[::-1]; X = np.c_[M[0]+r*np.sin(a), np.full(60, y), M[1]+r*np.cos(a)]; f = field(g, X); i = np.argmax(f < 0); return X[i]
for c in P['claws']:
    for k in range(4):
        L = []
        for u in np.linspace(0, 1, 9): rr = RAD = R(np.array([c['a']]), np.array([c['y']]))[0]; aa = c['a']+((k-1.5)*1.25+.9*(u-.5)*2-.8*(u-.5)**2)*c['s']/rr; L.append(onrock(aa, c['y']+9.2*c['s']*u*(1-.10*abs(k-1.5))))
        L = np.array(L); L[1:-1] = (L[:-2]+L[1:-1]*2+L[2:])/4; o = np.array([np.sin(c['a']), .1, np.cos(c['a'])]); s = np.array([np.cos(c['a']), 0, -np.sin(c['a'])]); w = .36*c['s']*np.sin(np.linspace(.12, 1, 9)*np.pi*.93)**.6
        V = np.concatenate([L+o*.16-s*w[:, None], L+o*.05, L+o*.16+s*w[:, None]]); T = [];
        for i in range(2):
            for j in range(8): e = i*9+j; T += [[e, e+9, e+1], [e+1, e+9, e+10]]
        marks.add(V, T, np.r_[np.full((9, 4), [.55, 0, 0, .75]), np.full((9, 4), [.02, 0, 0, 0]), np.full((9, 4), [.55, 0, 0, .75])])
OUT['mark'] = marks.done('mark')
# the nest: whole trees woven into a ring, claws of stone round it, feathers like ship's planks
nest = Pile(); c = P['nest']
for a, h in c['claw']:
    r = c['r']+.4; k = np.array([np.sin(a), 0, np.cos(a)]); s = np.array([np.cos(a), 0, -np.sin(a)]); o = np.array([c['x'], 126, c['z']]); horn(nest, [o+k*(r+.6)+[0, -2.5, 0], o+k*(r+1.0)+[0, h*.35, 0], o+k*(r+.5)+[0, h*.75, 0]+s*.3, o+k*(r-.9)+[0, h*1.12, 0]+s*.7], [1.7, 1.45, .85, .08], ROCK if rng.random() < .6 else BONE, 8)
for i in range(54):
    a = rng.random()*TAU
    if abs((a+np.pi) % TAU-np.pi) < .26: continue
    r = c['r']-.2+rng.random()*1.5; b = a+.34+.2*rng.random()
    if abs((b+np.pi) % TAU-np.pi) < .2 or abs(((a+b)/2+np.pi) % TAU-np.pi) < .2: continue
    y = 126+.3+2.1*rng.random(); f = lambda q, e: [c['x']+(r+e)*np.sin(q), y+(rng.random()-.5)*1.4, c['z']+(r+e)*np.cos(q)]; horn(nest, [f(a, .3), f((a+b)/2, .75), f(b, .2)], [.30, .24, .1], WOOD, 6)
OUT['nest'] = nest.done('nest')
# the quarry: bones of trees, cut blocks, a cold hearth that still smokes
qu = Pile(); q = ROOM['quarry']
for b in P['bones']:
    s = b['s']; at = np.array([b['x'], 46, b['z']]); k = roty(np.array([[1, 0, 0.]]), b['yaw'])[0]; horn(qu, [at, at+[0, 2.4*s, 0]+k*.2, at+[0, 4.6*s, 0]-k*.3, at+[0, 6.6*s, 0]+k*.5], [.5, .36, .24, .05], BONE, 7)
    for i in range(4): w = roty(np.array([[1, 0, 0.]]), b['yaw']+i*1.7+.4)[0]; y = (2.2+i*.95)*s; horn(qu, [at+[0, y, 0], at+[0, y+.9*s, 0]+w*1.1*s, at+[0, y+2.1*s, 0]+w*1.9*s], [.17, .11, .02], BONE, 5)
for i in range(16): a = i*2.4+.3; r = 13.9+1.4*rng.random(); (abs((a-np.arctan2(P['crackUp']['pts'][-1][0]-q['x'], P['crackUp']['pts'][-1][2]-q['z'])+np.pi) % TAU-np.pi) > .45) and box(qu, (q['x']+r*np.sin(a), 46.5, q['z']+r*np.cos(a)), (.9, .6, .65), HEWN, a*2, .09)
for i in range(9): a = i*.7; r = 3+2.2*rng.random(); shard = crystal(qu, q['x']+r*np.sin(a), 46, q['z']+r*np.cos(a), .16+.12*rng.random(), 2, kind='ember', lamp=False)
OUT['quarry'] = qu.done('quarry'); OUT['rock'] = out.done('rock'); OUT['walk'] = walk.done('walk')

# ------------------------------------------------------------------ inside
def spots(k, V, N, n, lo, hi, away=1.2):                                        # places on floor or wall of a cave, near a wall, not in the way
    m = np.flatnonzero((N[:, 1] > lo) & (N[:, 1] < hi)); return m[rng.permutation(len(m))[:n]]
def inroom(V, r, k=0.): q = ROOM[r]; return np.hypot(V[:, 0]-q['x'], V[:, 2]-q['z']) < q['r']+2.5+k
hang = {}; plants = {}; CUT = dict(a=lambda x, y, z: (x < -24.5) & (z < -36), b=lambda x, y, z: (x > -23.3) & (z < -33), c=lambda x, y, z: (x < -35) & (z < -21.4)) # where one piece of the caves goes over into the next there is no wall
GOL = [np.array(l, float) for l in P['go']]+[np.array(w['p'], float) for w in WAYS.values()]; TREES = [(q['x'], q['y'], q['z'], q['r']) for q in P['teeth'] if q['y'] < 5]+[(q['x'], q['y'], q['z'], q['r']) for q in P['shelves']+P['pads'] if q['inn']]+[(q['x'], q['y'], q['z'], 1.) for q in P['lifts'].values()]
ROUND = [(ROOM['krakel']['x'], ROOM['krakel']['z'], -20, 14.2), (ROOM['holle']['x'], ROOM['holle']['z'], -24, 14), (P['isle']['x'], P['isle']['z'], -44, 9.6), (37, 8, -44, 8), (ROOM['heart']['x'], ROOM['heart']['z'], -12, 7), (0, -47, -12, 6)]
def free(v, m=2.0):                                                             # the giants need their floor, and you your way
    if any(np.hypot(v[0]-x, v[2]-z) < r and abs(v[1]-y) < 4 for x, z, y, r in ROUND) or any(np.hypot(v[0]-x, v[2]-z) < r+.9 and abs(v[1]-y) < 4 for x, y, z, r in TREES): return False
    for l in GOL:
        d, h = way(np.array([v[0]], 'f4'), np.array([v[2]], 'f4'), l)
        if d[0] < m and abs(h[0]-v[1]) < 3: return False
    return True
for key in CAVES:
    GROW = {}; LIGHTS = {'cold': [], 'live': [], 'ember': []}; rng = np.random.default_rng(ord(key)); V, T, g = skin(lambda x, y, z: cave(key, x, y, z), CAVES[key][0], H1); N = normals(V, T); T2 = T; T = T[~CUT[key](*V[T].mean(1).T)] if key in CUT else T; T2 = T; print('cave', key, len(V), len(T)); p = Pile(); lamps = Pile(); hewn = Pile()
    edge = np.array([0, 0]);
    def near_wall(X, d0, d1): f = field(g, X+[0, .9, 0]); return (f > d0) & (f < d1)
    fl = np.flatnonzero((N[:, 1] > .85) & near_wall(V, .15, 1.7)); fl = fl[rng.permutation(len(fl))]; ce = np.flatnonzero(N[:, 1] < -.55); ce = ce[rng.permutation(len(ce))]; wa = np.flatnonzero(np.abs(N[:, 1]) < .4); wa = wa[rng.permutation(len(wa))]; used = []
    def pick(l, n, gap, ok=lambda v: True):
        o = []
        for i in l:
            if len(o) >= n: break
            v = V[i]
            if any((v[0]-u[0])**2+(v[1]-u[1])**2+(v[2]-u[2])**2 < gap*gap for u in used) or not ok(v): continue
            used.append(v); o.append(i)
        return o
    dry = lambda v, m=2.0: (key != 'c' or v[1] > -44.4) and free(v, m); big = lambda v: dry(v, 3.0); num = dict(a=(20, 11), b=(20, 8), h=(2, 9), c=(14, 12))[key]
    for i in pick(fl, num[0], 4.6, dry):                                        # families of mushrooms at the foot of the wall
        v = V[i]
        for j in range(int(3+rng.random()*4)): a = rng.random()*TAU; r = .35+.8*rng.random(); s = (.35+1.5*rng.random()**2.2)*(1.5 if j == 0 else 1)*(1 if key != 'c' and free(v, 4.4) else .42); shrooms(v[0]+np.sin(a)*r*(j > 0), v[1]-.02, v[2]+np.cos(a)*r*(j > 0), s, lamp=j == 0)
    for i in pick(fl, num[1], 5.5, big): crystals(*V[i], .9+1.2*rng.random())
    for i in pick(ce, 14, 5): crystals(*V[i], .8+1.1*rng.random(), up=False, lamp=rng.random() < .5)
    for i in pick(ce, 34, 2.4): v = V[i]; l = 1.2+3.2*rng.random()**2; horn(p, [v+[0, .6, 0], v+[.1, -l*.4, 0], v+[0, -l, .05]], [.55+.2*l*.3, .28, .03], [.7, 0, 0, 0], 7)
    for i in pick(fl, 16, 2.2, big): v = V[i]; (rng.random() < .5) and heap(p, v[0], v[1], v[2], 4, .8) or horn(p, [v-[0, .3, 0], v+[0, .9, 0], v+[.05, 1.9+rng.random(), 0]], [.5, .26, .04], [.8, 0, 0, 0], 7)
    for i in pick(wa, 10, 7): v, n = V[i], N[i]; crystals(*(v+n*.1), .7+.5*rng.random())
    for s in P['shelves']:
        if s['inn'] and (s['y'] < -30) == (key == 'c') and key in 'ac': shelf(p, s)
    for s in P['pads']:
        if s['inn'] and key == 'a': pad(lamps, s)
    if key == 'a':
        for t in P['teeth']:
            if -11 < t['y'] < 0: ring(p, [(t['r']*1.25, -9), (t['r']*.86, -4), (t['r']*.9, -.8), (t['r']*1.06, -.25), (t['r']*1.03, 0)], (t['x'], t['y'], t['z']), ROCK, 10, .05)
        ring(p, [(2., -6), (1.5, -2), (1.55, -.3), (1.48, 0)], (-8.8, -8.6, -5.6), ROCK, 11, .04)
        d = P['door']; x0, y0, z0 = d['x'], d['y'], d['z']                      # round the great door: pillars, steps, a lintel with a dragon's brow
        for s in (-1, 1): box(hewn, (s*4.7, y0+5.2, z0+.6), (1.0, 5.2, 1.1), HEWN, 0, .05); box(hewn, (s*4.7, y0+.5, z0+.75), (1.35, .5, 1.4), HEWN, 0, .05); box(hewn, (s*4.7, y0+10.6, z0+.65), (1.4, .45, 1.45), HEWN, 0, .05); horn(hewn, [[s*3.2, y0+12, z0+1.4], [s*5.4, y0+13.2, z0+2.2], [s*7.4, y0+15.6, z0+2.0], [s*8, y0+18, z0+1]], [.9, .75, .45, .08], BONE, 8)
        box(hewn, (0, y0+11.7, z0+.6), (6.6, .75, 1.4), HEWN, 0, .06)
        for i in range(12):                                                     # broken pillars round the heart
            a = i/12*TAU+.26; X, Z = 14.2*np.sin(a), -34+14.2*np.cos(a)
            if abs(X) < 5.4 and Z < -40 or min(np.hypot(X-w[0], Z-w[2]) for w in WAYS['down_a']['p']+WAYS['descent']['p']) < 4.4: continue
            h = 3+9*rng.random(); ring(hewn, [(1.25, 0), (1.25, .5), (.86, .7), (.8, h)], (X, y0, Z), HEWN, 9, .035); (rng.random() < .5) and ring(hewn, [(1.1, 0), (1.15, .6)], (X, y0+h, Z), HEWN, 9, .06)
        for r in (5.2, 8.4, 11.6): n = 48; a = np.arange(n+1)/n*TAU; V2 = np.concatenate([np.c_[(r+q)*np.sin(a), np.full(n+1, y0+.02), -34+(r+q)*np.cos(a)] for q in (-.22, .22)]); hewn.add(V2, [t for j in range(n) for t in ([j, n+1+j, j+1], [j+1, n+1+j, n+2+j])], [.30, 0, 0, .25])
    if key == 'h':
        s = WAYS['stairs']['p']; n = 36
        for i in range(n): u0, u1 = i/n, (i+1)/n; z = s[1][2]+(s[2][2]-s[1][2])*u1; y = s[1][1]+(s[2][1]-s[1][1])*(u0+u1)/2; box(hewn, (0, y-.5+.02, s[1][2]+(s[2][2]-s[1][2])*(u0+u1)/2), (3.5, .5, abs(s[2][2]-s[1][2])/n/2+.02), HEWN, 0, .02)
        q = ROOM['holle']
        for i in range(10):                                                     # ten rows of empty armour stands along the wall: pillars with a cold crystal on top
            a = i/10*TAU+TAU/20; X, Z = q['x']+15.6*np.sin(a), q['z']+15.6*np.cos(a)
            if abs(X) < 4.6 and Z > q['z']: continue
            ring(hewn, [(1.3, 0), (1.3, .6), (.8, .9), (.72, 7.4), (1.15, 8), (1.15, 8.5)], (X, q['y'], Z), HEWN, 10, .02); crystals(X, q['y']+8.5, Z, .8)
    if key == 'b':
        for w in P['maze']['walls']:                                            # walls of big blocks, the top broken
            lx, lz, n = w['hx'], w['hz'], 3 if max(w['hx'], w['hz']) > 1 else 1; longx = lx > lz
            for r in range(4):
                e = 0 if r % 2 else .5
                for j in np.arange(-e, 3): a0, a1 = max(-1, -1+j*2/3+e*0), min(1, -1+(j+1)*2/3); hh = 1.35; y = -19+hh*(r+.5); (a1-a0 > .1) and not (r == 3 and rng.random() < .45) and box(hewn, (w['x']+(lx*(a0+a1)/2 if longx else 0), y, w['z']+(0 if longx else lz*(a0+a1)/2)), ((lx*(a1-a0)/2-.02 if longx else lx+.03*(r % 2)), hh/2-.015, (lz+.03*(r % 2) if longx else lz*(a1-a0)/2-.02)), HEWN, 0, .05)
        for i in range(8):
            for j in range(8): X, Z = ROOM['maze']['x']-21+6*i, ROOM['maze']['z']-21+6*j; (0 < i < 7 and 0 < j < 7) and (h := 5.6+(3.9 if rng.random() < .35 else 1.2*rng.random())) and ring(hewn, [(.98, 0), (.98, .5), (.78, .7), (.74, h), (.95, h+.35)], (X, -19, Z), HEWN, 8, .02)
    if key == 'c':
        q = ROOM['lake']
        for i in range(17):                                                     # great crystals stand in the black water along the walls: it is their light you see the monster against
            a = i/17*TAU+.35*rng.random(); r = 26.5+4*rng.random(); X, Z = q['x']+r*np.sin(a), q['z']+r*np.cos(a)
            if np.hypot(X-P['shore']['x'], Z-P['shore']['z']) > 8 and np.hypot(X-24, Z+15) > 5: crystals(X, -45.4, Z, 1.6+2.2*rng.random()**2)
        for i in range(12): a = i/12*TAU+.3; X, Z = P['isle']['x']+8.7*np.sin(a), P['isle']['z']+8.7*np.cos(a); (np.hypot(X-16, Z-8.5) > 5) and shrooms(X, -44.05, Z, .22+.25*rng.random(), lamp=i % 2 == 0)
        for f in P['fins']: horn(p, [[f[0], f[1]-1, f[2]], [f[0]+.1, f[1]+.7, f[2]], [f[0], f[1]+1.9, f[2]+.1]], [.8, .55, .05], ROCK, 7)
        i = P['isle']
        for j in range(7): a = j/7*TAU+.5; X, Z = i['x']+8*np.sin(a), i['z']+8*np.cos(a); (np.hypot(X-16, Z-8.5) > 4 and np.hypot(X-24, Z) > 4.5 and X < 30) and horn(hewn, [[X, -45, Z], [X, -43.6, Z], [X+.2, -43+.6*rng.random(), Z]], [.7, .5, .1], ROCK, 7)
    # the light of what shines, on everything
    B = Pile(); B.add(V, T, np.c_[openness(g, V, N), np.zeros((len(V), 3))])
    for q in (p, hewn):
        if q.n: n_, V_, N_, C_, T_ = q.done(''); C_[:, 0] *= openness(g, V_+N_*.15, N_); B.add(V_, T_, C_, N_)
    n_, V_, N_, C_, T_ = B.done(key)
    for ch, kind in ((1, 'cold'), (2, 'live')):
        L = np.array(LIGHTS[kind]) if LIGHTS[kind] else np.zeros((0, 4)); acc = np.zeros(len(V_))
        for x, y, z, s in L: d = np.array([x, y, z])-V_; r = np.linalg.norm(d, axis=1); hl = np.clip((d*N_).sum(1)/np.maximum(r, .01)*.6+.4, 0, 1); acc += s*hl/(1+.35*r*r)*ss(r, 13, 6)
        C_[:, ch] = np.maximum(C_[:, ch], (1-np.exp(-acc*.95))*(.35+.65*C_[:, 0]))
    if key == 'b':                                                              # cold light all round the round of the beast on the ceiling
        for i in range(11): a = (i+.5)/11*TAU; q = ROOM['krakel']; X, Z = q['x']+(q['r']-1.1)*np.sin(a), q['z']+(q['r']-1.1)*np.cos(a); free([X, q['y'], Z], 3) and crystals(X, q['y']-.1, Z, (2.1 if np.cos(a) < 0 else 1.2)+1.4*rng.random())
    OUT['in_'+key] = (key, V_, N_, C_, T_); plants[key] = GROW; lamps.n and OUT.__setitem__('gl_'+key, lamps.done('')); hang[key] = {k: [[round(float(v), 2) for v in q] for q in LIGHTS[k]] for k in LIGHTS}
# ------------------------------------------------------------------ loose pieces the living part moves
def one(name, f): global rng; rng = np.random.default_rng(3); p = Pile(); f(p); OUT[name] = p.done(name)
one('stone', lambda p: disc(p, 0, 0, 0, 1, 1.5)); one('plank', lambda p: [box(p, (x, -.05, 0), (.305, .05, 1), WOOD, 0, .02) for x in (-.96, -.32, .32, .96)])
one('tile', lambda p: (box(p, (0, 0, 0), (1, .28, 1), HEWN, 0, .1), box(p, (.2, .4, .1), (.6, .16, .7), HEWN, .5, .08)))
def leaf(p):                                                                    # one half of the great door, its hinge at x = 0: bronze plates, a big half ring in the middle
    box(p, (1.6, 4.5, 0), (1.6, 4.5, .28), HEWN); [box(p, (1.6, .7+i*1.55, .3), (1.45, .12, .1), BONE, 0, .02) for i in range(6)]
    for i in range(5):
        for j in range(3): ring(p, [(.17, 0), (.15, .1), (.05, .17)], (0, 0, 0), BONE, 7); V, N, C, F = p.V[-1], p.N[-1], p.C[-1], p.F[-1]; p.V[-1] = np.c_[V[:, 0], V[:, 2]*-1, V[:, 1]]+[.5+j*1.1, 1.45+i*1.55, .27]; p.N[-1] = np.c_[N[:, 0], -N[:, 2], N[:, 1]]
one('leaf', leaf)
def lampf(p): ring(p, [(.5, 0), (.6, .2), (.34, .4), (.28, 1.2), (.62, 1.5), (.7, 1.75)], (0, 0, 0), HEWN, 9); 
one('lamp', lampf); one('flame', lambda p: ring(p, [(.30, 1.7), (.42, 2.0), (.30, 2.5), (.04, 3.3)], (0, 0, 0), [1, .5, .5, 1], 8, .06))
for k in range(3): one(f'g_mush{k}', lambda p: ([rng.random() for _ in range(5*k+1)], shroom(p, 0, 0, 0, 1, False))); one(f'g_cry{k}', lambda p: ([rng.random() for _ in range(3*k)], crystal(p, 0, 0, 0, 1, 4+k, lamp=False))); one(f'g_drop{k}', lambda p: ([rng.random() for _ in range(3*k)], crystal(p, 0, 0, 0, 1, 2+k, tip=-1, lamp=False)))
def lift(p): [horn(p, [[s*.55, 0, .02], [s*.55, 3.6, 0]], .035, WOOD, 5) for s in (-1, 1)]; [box(p, (0, .3+i*.42, 0), (.56, .04, .05), WOOD, 0, .01) for i in range(8)]; [horn(p, [[s*.8, -.2, -.15], [s*.72, 3.9, -.1]], [.11, .09], WOOD, 6) for s in (-1, 1)]; box(p, (0, 3.75, -.1), (1.05, .10, .12), WOOD, 0, .02)
one('lift', lift)

# ------------------------------------------------------------------ to the pack: every piece in steps of 1/8192 of its own size; long pieces cut in parts for the lens
parts, place = [], {}
def put(name, V, N, C, F):
    if len(V) > 65000: c = V[F].mean(1); ax = int(np.argmax(np.ptp(c, axis=0))); m = c[:, ax] < np.median(c[:, ax]); [put(name+s, *cut(V, N, C, F[q])) for s, q in (('_0', m), ('_1', ~m))]; return
    lo, hi = V.min(0), V.max(0); mid = (lo+hi)/2; k = float(np.max(hi-lo)/2/3.98); big = k > 2; st = max(1, 2**int(np.log2(max(1, .018*8192/k)))); q3 = lambda A, n: np.round(A*n)/n
    parts.append(dict(name=name, V=np.round((V-mid)/k*8192/st)*st/8192 if big else (V-mid)/k, N=q3(N, 21) if big else N, U=np.zeros((len(V), 2)), F=F, C=np.c_[q3(np.clip(C[:, :3], 0, 1), 42), np.clip(C[:, 3], 0, 1)])); place[name] = [round(float(v), 3) for v in mid]+[round(k, 6)]
def cut(V, N, C, F): u, i = np.unique(F, return_inverse=True); return V[u], N[u], C[u], i.reshape(-1, 3)
def split(name, V, N, C, F, size):                                              # so that what lies outside the picture is not drawn
    c = V[F].mean(1); lo = c.min(0); key = ((c-lo)//size).astype(int); u, i = np.unique(key, axis=0, return_inverse=True); i = i.ravel(); [put(f'{name}_{j}', *cut(V, N, C, F[i == j])) for j in range(len(u))]
for n, (_, V, N, C, F) in OUT.items(): V, N, C, F = V, N, C, F; (split(n, V, N, C, F, np.array([200, 46, 200])) if n == 'rock' else split(n, V, N, C, F, np.array([45, 90, 45])) if n.startswith('in_') and len(F) > 9000 else put(n, *cut(V, N, C, F)))
pack(parts, {'place': place, 'lights': hang, 'grow': plants}, os.environ.get('OUT') or f'{WEB}/assets/peak.pack')
print('triangles', sum(len(p['F']) for p in parts), {k: sum(len(p['F']) for p in parts if p['name'].startswith(k)) for k in ('rock', 'walk', 'in_a', 'in_b', 'in_h', 'in_c', 'gl_', 'g_', 'nest', 'quarry')}, 'grown', {k: sum(map(len, v.values())) for k, v in plants.items()})
