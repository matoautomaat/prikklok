"""CHEN'S GARDEN, the kitchen you can walk into: hearths with living fire under two copper hoods, bamboo steamers, roast ducks behind glass,
the dumpling table, a dresser with jars and tins, the hatch and the round window to the bar, and the herb garden behind the back door.

    <python with bpy numpy scipy pillow> resto_kitchen.py [quick] [count]      -> web/sky/assets/resto_kitchen.pack, .webp, _s.webp
Metres of the site (resto_plan.js): x east, z south, y up. One painted sheet (resto_kitchen_tex.py). The light is worked out by Cycles for every point
and for the floor, apart for the day, the evening and the fire. What a point carries: colour = light by day (root of a half) + light of the fire,
joints = light in the evening + what it is made of (KIND * 16 + how strong), weights = which moving thing it belongs to (0 = none).
Meshes: room (stands still), herbs (outside), move (sways, turns: extras.pivots), glass, and small parts in their own middle for what you do yourself."""
import os, sys, json, subprocess, time, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = f'{HERE}/../../web/sky'; QUICK = 'quick' in sys.argv
import resto_kitchen_tex as T
from resto_kitchen_tex import R, flat, srgb
from pack3d import pack
from PIL import Image
P = json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/resto_plan.js').then(m=>console.log(JSON.stringify({{...m}})))"]))
F, C, TAU, SHEET = P['FLOOR'], P['CEIL'], np.pi*2, (T.W, T.H); X0, Z0, X1, Z1 = P['KITCHEN']['box']; DOOR, BACK = P['DOORS']['kitchen'], [-24.1, 1.9, -22.3, 1.9, 2.7]
HERB, MOON, HATCH = [-21.7, -19.1, 1.2, 2.75], (-3.25, 1.9, .70), [-2.05, -.60, 1.15, 2.15]             # window over the herbs (x, x, y, y); round window (z, y, r); hatch (z, z, y, y)
A3 = lambda *p: np.array(p, float); rng = np.random.default_rng(3); TOP = F+.90
MATT, SATIN, GLAZE, METAL, GIVE, LEAF, EMBER = range(7)

# ------------------------------------------------------------------ the kit
class Pile:
    count = {}
    def __init__(s, name): s.name, s.V, s.N, s.U, s.F, s.K, s.T, s.G, s.B, s.n = name, [], [], [], [], [], [], [], [], 0
    def add(s, V, N, U, F_, k=(MATT, 0), tint=1., B=None):
        f = sys._getframe(1)
        while f.f_code.co_name != '<module>': f = f.f_back
        Pile.count[(s.name, f.f_lineno)] = Pile.count.get((s.name, f.f_lineno), 0)+np.size(F_)//3
        V = np.asarray(V, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); B = V if B is None else np.asarray(B, float); M, t = CTX[-1]; V, N, B = V@M.T+t, N@M.T, B@M.T+t; N = N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        s.V.append(V); s.N.append(N); s.B.append(B); s.U.append(np.asarray(U, float)); s.F.append(np.asarray(F_, int).reshape(-1, 3)+s.n); s.K.append(np.full(len(V), k[0]*16+int(round(np.clip(k[1], 0, 1)*15)))); s.T.append(np.broadcast_to(np.asarray(tint, float) if np.ndim(tint) else np.full(3, float(tint)), (len(V), 3)).copy()); s.G.append(np.full(len(V), GROUP[0])); s.n += len(V)
    def done(s): return dict(name=s.name, **{a: np.concatenate(getattr(s, a)) for a in 'VNUFKTGB'})
piles, CTX, GROUP, PIV = {}, [(np.eye(3), np.zeros(3))], [0], [[0, 0, 0, 0]]
def pile(n): return piles.setdefault(n, Pile(n))
room, herbs, move, glass = pile('room'), pile('herbs'), pile('move'), pile('glass')
def turn(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def tiltx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def tiltz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
class at:                                                        # with at(x, y, z, yaw): everything stands there
    def __init__(s, x=0, y=0, z=0, yaw=0, M=None): s.q = (turn(yaw) if M is None else M, A3(x, y, z))
    def __enter__(s): M, t = CTX[-1]; CTX.append((M@s.q[0], M@s.q[1]+t))
    def __exit__(s, *a): CTX.pop()
class moves:                                                     # with moves(x, y, z, how much): hangs from that point and sways; how much < 0: a thing the game turns itself
    def __init__(s, x, y, z, a): M, t = CTX[-1]; PIV.append([*np.round(M@A3(x, y, z)+t, 3).tolist(), a])
    def __enter__(s): GROUP[0] = len(PIV)-1; return GROUP[0]
    def __exit__(s, *a): GROUP[0] = 0
def reg(r): return (R[r] if r in R else flat(r)) if isinstance(r, str) else r
def part(r, x0, y0, x1, y1): a = reg(r); w, h = a[2]-a[0], a[3]-a[1]; return (a[0]+x0*w, a[1]+y0*h, a[0]+x1*w, a[1]+y1*h) # a piece of a piece, from its top left corner
def uvs(r, s, t, inset=1.5): x0, y0, x1, y1 = reg(r); s, t = np.asarray(s, float), np.asarray(t, float); return np.stack([(x0+inset+s*(x1-x0-2*inset))/SHEET[0], (y1-inset-t*(y1-y0-2*inset))/SHEET[1]], -1)
def quad(p, o, u, v, r, k=(MATT, 0), nu=1, nv=1, s=(0, 1), t=(0, 1), tint=1., swap=False):
    o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); i, j = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1)); i, j = i.ravel(), j.ravel(); V = o+i[:, None]*u+j[:, None]*v; q = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[:-1, :-1], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 3)
    e = [min(.4, .05/max(np.linalg.norm(w), 1e-6)) for w in (u, v)]; B = o+np.clip(i, e[0], 1-e[0])[:, None]*u+np.clip(j, e[1], 1-e[1])[:, None]*v+n*.006; S, Q = s[0]+i*(s[1]-s[0]), t[0]+j*(t[1]-t[0]); p.add(V, np.tile(n, (len(V), 1)), uvs(r, Q, S) if swap else uvs(r, S, Q), q, k, tint, B)
def rbox(p, c, h, b, r, k=(MATT, 0), omit='', rs=None, edge=1.32, m=None, tint=1., er=None):
    """a box with slanted edges that catch the light; faces: x X y Y z Z (small letter = the low side); m: metres that the piece of the sheet is wide and high; wood runs along the long side"""
    c, h = A3(*c), A3(*h); b = min(b, *(h*.9)); rs = rs or {}; D = {'X': (0, 1), 'x': (0, -1), 'Y': (1, 1), 'y': (1, -1), 'Z': (2, 1), 'z': (2, -1)}; q = {}
    for f, (ax, sg) in D.items():
        if f in omit: continue
        u, v = [(2, 1), (0, 2), (0, 1)][ax]; n = np.zeros(3); n[ax] = sg; V = []; S = []
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): w = np.zeros(3); w[ax] = sg*h[ax]; w[u] = a*(h[u]-b); w[v] = e*(h[v]-b); V.append(w); S.append((a*.5+.5, e*.5+.5))
        S = np.array(S); r_ = rs.get(f, r); lu, lv = 2*h[u], 2*h[v]
        if m: S = S*np.minimum(1, [lu/m[0], lv/m[1]])
        if r_ in ('beam', 'plank', 'maple') and lu > lv: S = np.stack([S[:, 1]*min(1, lv/.3 if not m else 1), S[:, 0]], -1)
        elif r_ in ('beam', 'plank', 'maple') and not m: S = S*[min(1, lu/.3 if r_ == 'beam' else lu/.9), 1]
        F_ = [[0, 1, 2], [0, 2, 3]] if np.cross(V[1]-V[0], V[2]-V[0])@n > 0 else [[0, 2, 1], [0, 3, 2]]; V = np.array(V); p.add(V+c, np.tile(n, (4, 1)), uvs(r_, S[:, 0], S[:, 1]), F_, k, tint, V*.94+c+n*.008); q[f] = 1
    for ax in range(3): # the slanted edges: a clear stroke
        u, v = [i for i in range(3) if i != ax]
        for a in (-1, 1):
            for e in (-1, 1):
                if 'xyz'[u] in omit and a < 0 or 'XYZ'[u] in omit and a > 0 or 'xyz'[v] in omit and e < 0 or 'XYZ'[v] in omit and e > 0: continue
                V = np.zeros((4, 3)); V[:, ax] = [-(h[ax]-b), h[ax]-b, h[ax]-b, -(h[ax]-b)]; V[:2, u] = a*h[u]; V[:2, v] = e*(h[v]-b); V[2:, u] = a*(h[u]-b); V[2:, v] = e*h[v]; n = np.zeros(3); n[u], n[v] = a, e; F_ = [[0, 1, 2], [0, 2, 3]] if np.cross(V[1]-V[0], V[2]-V[0])@n > 0 else [[0, 2, 1], [0, 3, 2]]
                p.add(V+c, np.tile(n, (4, 1)), uvs(er or r, [.3, .7, .7, .3] if h[ax] < .2 else [.5]*4, [.4, .6, .6, .4] if h[ax] < .2 else [.05, .95, .95, .05]), F_, k, np.asarray(tint)*(edge if n[1] >= 0 else .8), V*.97+c+n*.012)
def slab(p, cx, cz, hx, hz, rad, y0, y1, rt, rs, k=(SATIN, .5), b=.014, n=4, edge=1.25, under=False): # a top with round corners
    ring = lambda q: np.array([(cx+sx*(hx-rad)+(rad-q)*np.cos(a), cz+sz*(hz-rad)+(rad-q)*np.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, np.pi/2), (-1, -1, np.pi), (1, -1, 1.5*np.pi)) for a in a0+np.linspace(0, np.pi/2, n+1)]); o, i = ring(0), ring(b); m = len(o); out = o-[cx, cz]; nn = np.array([(np.cos(a), np.sin(a)) for a0 in (0, np.pi/2, np.pi, 1.5*np.pi) for a in a0+np.linspace(0, np.pi/2, n+1)])
    V = np.c_[i[:, 0], np.full(m, y1), i[:, 1]]; U = uvs(rt, (i[:, 0]-cx)/hx*.5+.5, .5-(i[:, 1]-cz)/hz*.5); p.add(np.r_[V, [[cx, y1, cz]]], np.tile(A3(0, 1, 0), (m+1, 1)), np.r_[U, uvs(rt, [.5], [.5])], [[m, (j+1) % m, j] for j in range(m)], k, 1., np.r_[V*.97+A3(cx, y1, cz)*.03, [[cx, y1, cz]]]+A3(0, .008, 0))
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[o, o[:1]], axis=0), axis=1))]/1.2; N_ = np.c_[nn[:, 0], np.zeros(m), nn[:, 1]]
    for a, ya, na, c_, yc, nc, ti in ((o, y0, 0, o, y1-b, 0, 1.), (o, y1-b, .7, i, y1, 1.2, edge)):
        id_ = np.r_[np.arange(m), 0]; V = np.r_[np.c_[a[id_, 0], np.full(m+1, ya), a[id_, 1]], np.c_[c_[id_, 0], np.full(m+1, yc), c_[id_, 1]]]; N2 = np.r_[N_[id_]+A3(0, na, 0), N_[id_]+A3(0, nc, 0)]; s = np.abs((l % 2)-1); s = np.r_[s, s]; t = np.repeat([.2, .8], m+1); p.add(V, N2, uvs(rs, t if rs in ('beam', 'maple') else s, s if rs in ('beam', 'maple') else t), [q for j in range(m) for q in ([j, m+1+j, j+1], [j+1, m+1+j, m+2+j])], k, ti, V+N2*.012)
    if under: p.add(np.c_[o[:, 0], np.full(m, y0), o[:, 1]], np.tile(A3(0, -1, 0), (m, 1)), uvs('woodd', o[:, 0]*0+.5, o[:, 0]*0+.5), [[0, j, j+1] for j in range(1, m-1)], (MATT, 0))
def lathe(p, prof, seg, r, k=(MATT, 0), c=(0, 0, 0), s=(0, 1), v=None, plan=None, sq=(1, 1), start=0., arc=TAU, e=2., tint=1., M=None, warp=None, flip=False):
    """prof: [radius, height] from below up, seen from outside; plan: the picture lies on it from above, so wide (m); e > 2: squarer; kinds and tints may differ per ring"""
    q = np.array(prof, float); m = seg+1; w = start+np.arange(m)/seg*arc; sp = lambda x: np.sign(x)*np.abs(x)**(2/e); d = np.gradient(q, axis=0); nr, ny = d[:, 1], -d[:, 0]; l = np.maximum(np.hypot(nr, ny), 1e-6); nr, ny = nr/l*(-1 if flip else 1), ny/l*(-1 if flip else 1)
    V = np.stack([np.outer(q[:, 0], sp(np.sin(w)))*sq[0], np.repeat(q[:, 1:2], m, 1), np.outer(q[:, 0], sp(np.cos(w)))*sq[1]], -1).reshape(-1, 3); N_ = np.stack([np.outer(nr, np.sin(w)/sq[0]), np.repeat(ny[:, None], m, 1), np.outer(nr, np.cos(w)/sq[1])], -1).reshape(-1, 3); F_ = []
    for i in range(len(q)-1):
        for j in range(seg):
            o, a, b, z = i*m+j, i*m+j+1, (i+1)*m+j, (i+1)*m+j+1
            if q[i, 0] > 1e-6: F_.append([o, a, z][::-1 if flip else 1])
            if q[i+1, 0] > 1e-6: F_.append([o, z, b][::-1 if flip else 1])
    h = q[:, 1]; vv = (h-h.min())/max(np.ptp(h), 1e-6) if v is None else np.array(v, float); U = uvs(r, s[0]+np.tile(np.arange(m)/seg, len(q))*(s[1]-s[0]), np.repeat(vv, m)) if plan is None else uvs(r, .5+V[:, 0]/plan, .5-V[:, 2]/plan)
    if warp: V = np.array([warp(*x) for x in V])
    if M is not None: V, N_ = V@M.T, N_@M.T
    p.add(V+A3(*c), N_, U, F_, k, tint, V+A3(*c)+N_*.01)
def tube(p, pts, rad, seg, r, k=(MATT, 0), s=(0, 1), tint=1., t=(0, 1)):
    pts = np.array(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), (n,)); d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = A3(0, 1, 0) if abs(d[0][1]) < .9 else A3(1, 0, 0); V, N_, U = [], [], []
    for i in range(n):
        x = np.cross(up, d[i]); x /= np.linalg.norm(x); y = np.cross(d[i], x); up = y
        for j in range(seg+1): w = j/seg*TAU; q = np.cos(w)*x+np.sin(w)*y; V.append(pts[i]+q*rad[i]); N_.append(q); U.append((s[0]+j/seg*(s[1]-s[0]), t[0]+i/(n-1)*(t[1]-t[0])))
    F_ = []; m = seg+1
    for i in range(n-1):
        for j in range(seg): o = i*m+j; F_ += [[o, o+1, o+m+1], [o, o+m+1, o+m]]
    U = np.array(U); V = np.array(V); N_ = np.array(N_); p.add(V, N_, uvs(r, U[:, 0], U[:, 1]), F_, k, tint, V+N_*.008)
def plump(p, c, h, r, k=(MATT, 0), M=None, e=2.4, nx=7, ny=4, tint=1.):  # a rounded lump, 2 * nx * (ny - 1) triangles
    u = (np.arange(nx+1))/nx*TAU; v = np.linspace(-np.pi/2, np.pi/2, ny+1); sp = lambda x: np.sign(x)*np.abs(x)**(2/e); S = np.array([[sp(np.cos(q))*sp(np.cos(w)), sp(np.sin(q)), sp(np.cos(q))*sp(np.sin(w))] for q in v for w in u]); V = S*A3(*h); N_ = np.sign(S)*np.abs(S)**(e-1)/A3(*h); F_ = []; m = nx+1; M = np.eye(3) if M is None else M
    for i in range(ny):
        for j in range(nx): o, a, b, z = i*m+j, i*m+j+1, (i+1)*m+j, (i+1)*m+j+1; F_ += ([[o, b, z]] if i == 0 else [[o, b, a]] if i == ny-1 else [[o, b, a], [a, b, z]])
    p.add(V@M.T+A3(*c), N_@M.T, uvs(r, np.tile(np.arange(m)/nx, ny+1), np.repeat(np.linspace(0, 1, ny+1), m)), F_, k, tint)
def card(p, c, w, h, cell, yaw=0., lean=0., tint=1.):            # leaves on two crossed sheets
    i, j = cell; r = part('leaf', i/4, j/2, (i+1)/4, (j+1)/2)
    for a in (yaw, yaw+1.57): d = A3(np.cos(a), 0, -np.sin(a)); o = A3(*c)-d*w/2; V = [o, o+d*w, o+d*w+A3(lean, h, 0), o+A3(lean, h, 0)]; m = A3(*c)+A3(0, h*.5, 0); p.add(V, [A3(0, 1, 0)+d*.2]*4, uvs(r, [0, 1, 1, 0], [0, 0, 1, 1]), [[0, 1, 2], [0, 2, 3]], (LEAF, .8), [[.55*tint]*3, [.55*tint]*3, [1.12*tint]*3, [1.12*tint]*3], [m]*4)

# ------------------------------------------------------------------ walls, floor, ceiling
RAIL, S_ = F+1.62, .62
def wall(p, x0, z0, x1, z1, holes=(), tiled=True):               # walk round with the clock, the good side looks into the room; holes: [from, to, bottom, top] along x or z
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; ax = 0 if abs(d[0]) > .5 else 2; b0 = (x0, 0, z0)[ax]; sg = np.sign(d[ax]); H = [(min((a-b0)*sg, (b-b0)*sg), max((a-b0)*sg, (b-b0)*sg), lo, hi) for a, b, lo, hi in holes]
    xs = sorted({0., round(L, 4)} | {round(max(0, min(L, e)), 4) for h in H for e in h[:2]} | {round(e, 4) for e in np.arange(S_*0+.6, L-.05, .6)}); xs = [x for i, x in enumerate(xs) if i == 0 or x-xs[i-1] > .02]; ys = sorted({F, F+.12, F+.72, F+1.32, RAIL, RAIL+.09, (RAIL+C)/2, C} | {float(np.clip(q, F, C)) for h in H for q in h[2:]})
    for a, b in zip(xs[:-1], xs[1:]):
        for lo, hi in zip(ys[:-1], ys[1:]):
            m, q = (a+b)/2, (lo+hi)/2
            if hi-lo < .004 or any(h[0] < m < h[1] and h[2] < q < h[3] for h in H): continue
            o = A3(x0, 0, z0)+d*a+A3(0, lo, 0); r, k, s, t, ti = 'plaster', (MATT, 0), ((a % 2.4)/2.4, (a % 2.4+b-a)/2.4), ((lo-RAIL)/2, (hi-RAIL)/2), 1.
            if q < F+.12: r, s, t = 'woodd', (0, 1), (0, 1)
            elif q < RAIL: u, y = a % 1.2, lo-F-.12; f = int(y/1.2+1e-6); y -= f*1.2; r, k, s, t = 'tile', (GLAZE, .5), (u/1.2, (u+b-a)/1.2), (y/1.2, (y+hi-lo)/1.2); s = tuple(np.minimum(np.array(s), 1))
            quad(p, o, d*(b-a), A3(0, hi-lo, 0), r, k, s=s, t=t, tint=ti)
    n = A3(-d[2], 0, d[0]); yaw = np.arctan2(-d[2], d[0]); x = 0. # the wooden rail over the tiles and the one under the ceiling
    for y, g in ((RAIL+.045, .045), (C-.09, .09)):
        x = 0.
        for h in sorted(H)+[(L, L, 0, 9)]:
            if h[2] < y < h[3] or h[0] == L:
                if h[0]-x > .05: m = A3(x0, 0, z0)+d*(x+h[0])/2+n*.02; [rbox(p, (0, 0, 0), ((h[0]-x)/2, g, .035), .012, 'beam', (SATIN, .4), 'xXz') for _ in [0] if not CTX.append((turn(yaw), m+A3(0, y, 0)))]; CTX.pop()
                x = h[1]
wall(room, X0, Z0, X1, Z0)
