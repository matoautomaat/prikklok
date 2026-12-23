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
    c, h = A3(*c), A3(*h); b = min(b, *(h*.9)); rs = rs or {}; thin = np.sort(h)[1] < .021; D = {'X': (0, 1), 'x': (0, -1), 'Y': (1, 1), 'y': (1, -1), 'Z': (2, 1), 'z': (2, -1)}; q = {}
    for f, (ax, sg) in D.items():
        if f in omit: continue
        u, v = [(2, 1), (0, 2), (0, 1)][ax]; n = np.zeros(3); n[ax] = sg; V = []; S = []
        for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): w = np.zeros(3); w[ax] = sg*h[ax]; w[u] = a*(h[u]-b); w[v] = e*(h[v]-b); V.append(w); S.append((a*.5+.5, e*.5+.5))
        S = np.array(S); r_ = rs.get(f, r); lu, lv = 2*h[u], 2*h[v]
        if m: S = S*np.minimum(1, [lu/m[0], lv/m[1]])
        if r_ in ('beam', 'plank', 'maple') and lu > lv: S = np.stack([S[:, 1]*min(1, lv/.3 if not m else 1), S[:, 0]], -1)
        elif r_ in ('beam', 'plank', 'maple') and not m: S = S*[min(1, lu/.3 if r_ == 'beam' else lu/.9), 1]
        F_ = [[0, 1, 2], [0, 2, 3]] if np.cross(V[1]-V[0], V[2]-V[0])@n > 0 else [[0, 2, 1], [0, 3, 2]]; V = np.array(V); p.add(V+c, np.tile(n, (4, 1)), uvs(r_, S[:, 0], S[:, 1]), F_, k, tint, V*.94+c+n*.008); q[f] = 1
    if thin: return
    for ax in range(3): # the slanted edges: a clear stroke
        u, v = [i for i in range(3) if i != ax]
        for a in (-1, 1):
            for e in (-1, 1):
                if 'xyz'[u] in omit and a < 0 or 'XYZ'[u] in omit and a > 0 or 'xyz'[v] in omit and e < 0 or 'XYZ'[v] in omit and e > 0: continue
                V = np.zeros((4, 3)); V[:, ax] = [-(h[ax]-b), h[ax]-b, h[ax]-b, -(h[ax]-b)]; V[:2, u] = a*h[u]; V[:2, v] = e*(h[v]-b); V[2:, u] = a*(h[u]-b); V[2:, v] = e*h[v]; n = np.zeros(3); n[u], n[v] = a, e; F_ = [[0, 1, 2], [0, 2, 3]] if np.cross(V[1]-V[0], V[2]-V[0])@n > 0 else [[0, 2, 1], [0, 3, 2]]
                p.add(V+c, np.tile(n, (4, 1)), uvs(er or r, [.3, .7, .7, .3] if h[ax] < .2 else [.5]*4, [.4, .6, .6, .4] if h[ax] < .2 else [.05, .95, .95, .05]), F_, k, np.asarray(tint)*(edge if n[1] >= 0 else .8), V*.97+c+n*.012)
def panel(p, w, h, d, b, r, k=(SATIN, .6), edge=1.5):            # the front of a cupboard: at 0, 0, 0, looks along +z, stands out d
    quad(p, (-w/2+b, -h/2+b, d), (w-2*b, 0, 0), (0, h-2*b, 0), r, k); a = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)])*[w/2, h/2]
    for i in range(4): o, q = a[i], a[(i+1) % 4]; l = lambda v: v-np.sign(v)*b; n = A3(*(o+q)/np.linalg.norm(o+q), 1); p.add([(*o, 0), (*q, 0), (*l(q), d), (*l(o), d)], [n]*4, uvs(r, [.3, .7, .7, .3], [.02, .02, .05, .05]), [[0, 1, 2], [0, 2, 3]], k, edge if i > 0 else .7, [(*l(o)*.98, d+.01), (*l(q)*.98, d+.01), (*l(q)*.98, d+.01), (*l(o)*.98, d+.01)])
def slab(p, cx, cz, hx, hz, rad, y0, y1, rt, rs, k=(SATIN, .5), b=.014, n=4, edge=1.25, under=False): # a top with round corners
    ring = lambda q: np.array([(cx+sx*(hx-rad)+(rad-q)*np.cos(a), cz+sz*(hz-rad)+(rad-q)*np.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, np.pi/2), (-1, -1, np.pi), (1, -1, 1.5*np.pi)) for a in a0+np.linspace(0, np.pi/2, n+1)]); o, i = ring(0), ring(b); m = len(o); out = o-[cx, cz]; nn = np.array([(np.cos(a), np.sin(a)) for a0 in (0, np.pi/2, np.pi, 1.5*np.pi) for a in a0+np.linspace(0, np.pi/2, n+1)])
    V = np.c_[i[:, 0], np.full(m, y1), i[:, 1]]; U = uvs(rt, (i[:, 0]-cx)/hx*.5+.5, .5-(i[:, 1]-cz)/hz*.5); p.add(np.r_[V, [[cx, y1, cz]]], np.tile(A3(0, 1, 0), (m+1, 1)), np.r_[U, uvs(rt, [.5], [.5])], [[m, (j+1) % m, j] for j in range(m)], k, 1., np.r_[V*.97+A3(cx, y1, cz)*.03, [[cx, y1, cz]]]+A3(0, .008, 0))
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[o, o[:1]], axis=0), axis=1))]/1.2; N_ = np.c_[nn[:, 0], np.zeros(m), nn[:, 1]]
    for a, ya, na, c_, yc, nc, ti in ((o, y0, 0, o, y1-b, 0, 1.), (o, y1-b, .7, i, y1, 1.2, edge)):
        id_ = np.r_[np.arange(m), 0]; V = np.r_[np.c_[a[id_, 0], np.full(m+1, ya), a[id_, 1]], np.c_[c_[id_, 0], np.full(m+1, yc), c_[id_, 1]]]; N2 = np.r_[N_[id_]+A3(0, na, 0), N_[id_]+A3(0, nc, 0)]; s = np.abs((l % 2)-1); s = np.r_[s, s]; t = np.repeat([.2, .8], m+1); p.add(V, N2, uvs(rs, t if rs in ('beam', 'maple') else s, s if rs in ('beam', 'maple') else t), [q for j in range(m) for q in ([j, m+1+j, j+1], [j+1, m+1+j, m+2+j])], k, ti, V+N2*.012)
    if under: p.add(np.c_[o[:, 0], np.full(m, y0), o[:, 1]], np.tile(A3(0, -1, 0), (m, 1)), uvs('woodd', o[:, 0]*0+.5, o[:, 0]*0+.5), [[0, j, j+1] for j in range(1, m-1)], (MATT, 0))
def lathe(p, prof, seg, r, k=(MATT, 0), c=(0, 0, 0), s=(0, 1), v=None, plan=None, sq=(1, 1), start=0., arc=TAU, e=2., tint=1., M=None, warp=None, flip=False):
    """prof: [radius, height] from below up, seen from outside; plan: the picture lies on it from above, so wide (m); e > 2: squarer; kinds and tints may differ per ring"""
    q = np.array(prof, float); R_ = q[:, 0].max(); seg = min(seg, 5 if R_ < .035 else 6 if R_ < .065 else 8 if R_ < .13 else 11 if R_ < .3 else 99); m = seg+1; w = start+np.arange(m)/seg*arc; sp = lambda x: np.sign(x)*np.abs(x)**(2/e); d = np.gradient(q, axis=0); nr, ny = d[:, 1], -d[:, 0]; l = np.maximum(np.hypot(nr, ny), 1e-6); nr, ny = nr/l*(-1 if flip else 1), ny/l*(-1 if flip else 1)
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
    pts = np.array(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), (n,)); seg = min(seg, 3 if rad.max() < .0135 else 4 if rad.max() < .02 else 5 if rad.max() < .03 else 8); d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = A3(0, 1, 0) if abs(d[0][1]) < .9 else A3(1, 0, 0); V, N_, U = [], [], []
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
    xs = sorted({0., round(L, 4)} | {round(max(0, min(L, e)), 4) for h in H for e in h[:2]} | {round(e, 4) for e in np.arange(S_*0+.6, L-.05, .6)}); xs = [x for i, x in enumerate(xs) if i == 0 or x-xs[i-1] > .02]; ys = sorted({F, F+.12, F+1.32, RAIL, RAIL+.09, RAIL+.55, 2.97, C} | {float(np.clip(q, F, C)) for h in H for q in h[2:]})
    for a, b in zip(xs[:-1], xs[1:]):
        for lo, hi in zip(ys[:-1], ys[1:]):
            m, q = (a+b)/2, (lo+hi)/2
            if hi-lo < .004 or any(h[0] < m < h[1] and h[2] < q < h[3] for h in H): continue
            o = A3(x0, 0, z0)+d*a+A3(0, lo, 0); r, k, s, t, ti = 'plaster', (MATT, 0), ((a % 2.4)/2.4, (a % 2.4+b-a)/2.4), ((lo-RAIL)/2, (hi-RAIL)/2), 1.
            if q < F+.12: r, s, t = 'woodd', (0, 1), (0, 1)
            elif q < RAIL: u, y = a % 1.2, lo-F-.12; f = int(y/1.2+1e-6); y -= f*1.2; r, k, s, t = 'tile', (GLAZE, .5), (u/1.2, (u+b-a)/1.2), (y/1.2, (y+hi-lo)/1.2); s = tuple(np.minimum(np.array(s), 1))
            quad(p, o, d*(b-a), A3(0, hi-lo, 0), r, k, s=s, t=t, tint=ti); p.B[-1][:, 1] = np.clip(p.B[-1][:, 1], *((F+.03, F+.10) if q < F+.12 else (F+.17, RAIL-.03) if q < RAIL else (RAIL+.14, C-.23))) # never measured inside a rail
    n = A3(-d[2], 0, d[0]); yaw = np.arctan2(-d[2], d[0]); x = 0. # the wooden rail over the tiles and the one under the ceiling
    for y, g in ((RAIL+.045, .045), (C-.09, .09)):
        x = 0.
        for h in sorted(H)+[(L, L, 0, 9)]:
            if h[2] < y < h[3] or h[0] == L:
                if h[0]-x > .05: m = A3(x0, 0, z0)+d*(x+h[0])/2+n*.02; [rbox(p, (0, 0, 0), ((h[0]-x)/2, g, .035), .012, 'beam', (SATIN, .4), 'xXz') for _ in [0] if not CTX.append((turn(yaw), m+A3(0, y, 0)))]; CTX.pop()
                x = h[1]
wall(room, X0, Z0, X1, Z0)
wall(room, X1, Z0, X1, Z1, [[HATCH[0], HATCH[1], HATCH[2], HATCH[3]], [MOON[0]-MOON[2], MOON[0]+MOON[2], MOON[1]-MOON[2], MOON[1]+MOON[2]], [DOOR[1], DOOR[3], F, F+DOOR[4]]])
wall(room, X1, Z1, X0, Z1, [[HERB[0], HERB[1], HERB[2], HERB[3]], [BACK[0], BACK[2], F, F+BACK[4]]]); wall(room, X0, Z1, X0, Z0)
quad(room, (X0, F, Z1), (X1-X0, 0, 0), (0, 0, Z0-Z1), 'floor', (15, 1)); quad(room, (X0, C, Z0), (X1-X0, 0, 0), (0, 0, Z1-Z0), 'plaster', nu=8, nv=6, s=(0, 1), t=(0, 1), tint=1.05)
BEAMS = [X0+.16, -23.2, -20.65, -18.0, X1-.12]; L_ = (Z1-Z0)/2; MZ = (Z0+Z1)/2
for x in BEAMS:
    rbox(room, (x, C-.13, MZ), (.13, .13, L_), .025, 'beam', (SATIN, .3), 'YzZ')
for i, (a, b) in enumerate(zip(BEAMS[:-1], BEAMS[1:])):
    for z in (-3.4, -2.1, -.9, .3): rbox(room, ((a+b)/2, C-.05, z), ((b-a)/2-.12, .05, .05), .012, 'beam', (SATIN, .2), 'YxX', tint=1.15)
for x in BEAMS[1:-1]: # posts with a bracket under the beam
    rbox(room, (x, (F+C)/2, Z0+.055), (.09, (C-F)/2, .055), .02, 'beam', (SATIN, .4), 'yYz')
    for z, s in ((Z0+.11, 1),): room.add([(x-.05, C-.26, z), (x+.05, C-.26, z), (x+.05, C-.66, z), (x-.05, C-.66, z), (x-.05, C-.26, z+.4), (x+.05, C-.26, z+.4)], [(0, -.5, .8)]*6, uvs('beam', [.2, .8, .8, .2, .2, .8], [0, 0, .5, .5, .9, .9]), [[2, 3, 4], [2, 4, 5], [0, 3, 4][::-1], [1, 5, 2][::-1]], (SATIN, .3))

# ------------------------------------------------------------------ the hearths under two copper hoods
SX, SZ0, SZ1 = -24.05, Z0+.02, .35; BAY = (SZ1+4.55)/4; WOKS = [(-24.30 if i == 0 else -24.50, -4.55+BAY*(i+.5)) for i in range(4)]; HT = F+.86
def arch(z, w=.29, y0=F+.10, y1=F+.40, n=8):                     # the mouth of the fire: an arch in the brick, a deep dark hole with embers
    a = np.linspace(np.pi, 0, n); P_ = np.r_[[[-w, y0]], np.c_[w*np.cos(a), y1+(w*.62)*np.sin(a)], [[w, y0]]]; m = len(P_); hb = BAY/2; out = np.array([[np.sign(x)*hb if abs(x) > w*.72 else x/w*hb, (y if abs(x) > w*.98 and y <= y1+.01 else HT-.07) if abs(x) > w*.72 else HT-.07] for x, y in P_]); out[0], out[-1] = (-hb, y0), (hb, y0); to = lambda q, x=SX: np.c_[np.full(len(q), x), q[:, 1], z-q[:, 0]]; u = lambda q: uvs('hearth', .5+q[:, 0]/BAY, (q[:, 1]-F)/(HT-F))
    room.add(np.r_[to(P_), to(out)], [(1, 0, 0)]*2*m, np.r_[u(P_), u(out)], [q for j in range(m-1) for q in ([j, j+1, m+j], [j+1, m+j+1, m+j])], (MATT, 0), 1., np.r_[to(P_), to(out)]*[1, 1, 1]+A3(.02, 0, 0))
    b = np.array([[-hb, F], [hb, F], [hb, y0], [-hb, y0]]); room.add(to(b), [(1, 0, 0)]*4, u(b), [[0, 1, 2], [0, 2, 3]], (MATT, 0), 1., to(b)+A3(.02, .03, 0))
    ring = np.r_[[[-w-.07, y0-.02]], np.c_[(w+.07)*np.cos(a), y1+(w*.62+.07)*np.sin(a)], [[w+.07, y0-.02]]] # a stone rim round it
    room.add(np.r_[to(P_, SX+.045), to(ring, SX+.03), to(ring, SX-.01)], np.r_[[(1, 0, 0)]*m, [(1, .1, 0)]*m, np.c_[np.zeros(m), ring[:, 1]-y1+.05, -ring[:, 0]]], np.r_[uvs('slab', np.linspace(0, 1, m), [.3]*m), uvs('slab', np.linspace(0, 1, m), [.7]*m), uvs('slab', np.linspace(0, 1, m), [.95]*m)], [q for r_ in (0, m) for j in range(m-1) for q in ([r_+j, r_+j+1, r_+m+j], [r_+j+1, r_+m+j+1, r_+m+j])], (MATT, 0), np.r_[np.full((m, 3), 1.05), np.full((m, 3), 1.3), np.full((m, 3), .8)])
    room.add(np.r_[to(P_, SX+.045), to(P_, SX-.34)], np.r_[np.c_[np.zeros(m), y1-P_[:, 1]+.01, P_[:, 0]], np.c_[np.zeros(m), y1-P_[:, 1]+.01, P_[:, 0]]], np.r_[uvs('ember', np.linspace(0, 1, m), [.55]*m), uvs('ember', np.linspace(0, 1, m), [.12]*m)], [q for j in range(m-1) for q in ([j, m+j, j+1], [j+1, m+j, m+j+1])], (EMBER, .35))
    quad(room, (SX-.33, y0, z+w), (0, 0, -2*w), (0, y1-y0+w*.62, 0), 'ember', (EMBER, 1)); quad(room, (SX-.33, y0+.03, z+w), (.36, .0, 0), (0, 0, -2*w), 'ember', (EMBER, .8), s=(0, 1), t=(0, .5), swap=True)
for x, z in WOKS: arch(z)
quad(room, (X0, F, SZ1), (SX-X0, 0, 0), (0, HT-F-.07, 0), 'hearth', nu=2, nv=2, s=(0, .76)); slab(room, (X0+SX+.05)/2-.02, (SZ0+SZ1+.05)/2, (SX-X0+.05)/2+.02, (SZ1-SZ0+.05)/2, .07, HT-.07, HT, 'counter', 'counter', (GLAZE, .35), .02, 3)
def ringstand(x, z, r=.40): lathe(room, [(r+.07, 0), (r+.06, .045), (r+.01, .055), (r-.05, .01)], 14, 'iron', (METAL, .3), (x, HT, z), tint=[1.3]*3)
def bowl(p, c, r=.40, d=.15, k=(METAL, .35), seg=16):            # an iron pan: inside with the painted fire marks, two ears
    lathe(p, [(r*.42, .015), (r*.75, d*.36), (r+.012, d+.004)], seg, 'iron', k, c, tint=[1.15]*3); lathe(p, [(r+.012, d+.008), (r-.012, d+.004), (r*.80, d*.48), (r*.45, .045), (0, .022)], seg, 'wok', k, c, plan=2*r)
    for s in (-1, 1): tube(p, [A3(*c)+(s*(r-.0), d-.01, -.075), A3(*c)+(s*(r+.065), d+.035, -.05), A3(*c)+(s*(r+.065), d+.035, .05), A3(*c)+(s*(r-.0), d-.01, .075)], .013, 5, 'iron', (METAL, .4), tint=1.6)
def heap(p, c, r, h, tex, seed=1, n=16, rings=3, rough=.16, k=(GLAZE, .3), tint=1.15): # food that lies in a hill, seen from above
    g = np.random.default_rng(seed); V, N_, F_ = [(0, h, 0)], [(0, 1, 0)], []
    for i in range(1, rings+1):
        u = i/rings
        for j in range(n): a = j/n*TAU+i*.4; q = r*u*(1+.05*g.normal()); V.append((q*np.sin(a), h*(1-u**2)*(1+rough*g.normal()), q*np.cos(a))); N_.append((np.sin(a)*u*h/r*2+g.normal()*rough, 1, np.cos(a)*u*h/r*2+g.normal()*rough))
    for j in range(n): F_.append([0, 1+j, 1+(j+1) % n])
    for i in range(rings-1):
        for j in range(n): a, b, e, f = 1+i*n+j, 1+i*n+(j+1) % n, 1+(i+1)*n+j, 1+(i+1)*n+(j+1) % n; F_ += [[a, e, f], [a, f, b]]
    V = np.array(V); p.add(V+A3(*c), N_, uvs(tex, .5+V[:, 0]/r*.46, .5-V[:, 2]/r*.46), F_, k, tint)
for i, (x, z) in enumerate(WOKS):
    ringstand(x, z, .22 if i == 0 else .36)
    if i == 0: [tube(room, [(x+.25*np.cos(a), HT+.045, z+.25*np.sin(a)), (x, HT+.03, z), (x-.25*np.cos(a), HT+.045, z-.25*np.sin(a))], .012, 4, 'iron', (METAL, .4), tint=1.5) for a in (.4, 1.97)]
bowl(room, (WOKS[1][0], HT+.045, WOKS[1][1])); heap(room, (WOKS[1][0], HT+.08, WOKS[1][1]), .31, .075, 'stir', 2)
bowl(room, (WOKS[2][0], HT+.045, WOKS[2][1])); lathe(room, [(.35, 0), (0, .002)], 16, 'orange', (GLAZE, 1), (WOKS[2][0], HT+.155, WOKS[2][1]), plan=1.2, tint=(.95, .82, .62))
for i in range(9): a = i*2.4; r = .08+.024*i; plump(room, (WOKS[2][0]+r*np.cos(a), HT+.158, WOKS[2][1]+r*np.sin(a)), (.045, .022, .032), ['dough', 'scal', 'carrot'][i % 3], (GLAZE, .6), turn(a), nx=5, ny=2)
tube(room, [(WOKS[2][0]+.10, HT+.13, WOKS[2][1]+.12), (WOKS[2][0]+.30, HT+.34, WOKS[2][1]+.20), (WOKS[2][0]+.44, HT+.50, WOKS[2][1]+.26)], [.016, .011, .014], 5, 'maple')
with at(WOKS[3][0], HT+.045, WOKS[3][1]):
    with moves(0, .02, 0, -1): bowl(move, (0, 0, 0))             # the wok you throw with yourself
    with moves(0, .03, 0, -2): heap(move, (0, .035, 0), .31, .07, 'stir', 4)
def hood(z, hz=1.16, hx=1.20):                                   # beaten copper: half a bell against the wall, a pipe that goes up
    x = X0+.015; q = [(1., 1., 2.24), (1.02, 1.015, 2.31), (.97, .97, 2.35), (.88, .87, 2.53), (.68, .66, 2.71), (.47, .44, 2.94), (.32, .28, 3.22), (.27, .235, 3.62)]; m = 14; w = np.linspace(-.02, np.pi+.02, m); e = np.linspace(3.4, 2.1, len(q)); V, N_, U = [], [], []; yv = [0, .075, .1, .31, .49, .70, .88, 1]
    for i, (a, b, y) in enumerate(q):
        c_, s_ = np.cos(w), np.maximum(np.sin(w), 0); sp = lambda v: np.sign(v)*np.abs(v)**(2/e[i]); V.append(np.c_[x+hx*a*sp(s_), np.full(m, F+y-.15+.0), z+hz*b*sp(c_)]); U.append(uvs('hood', np.arange(m)/(m-1), np.full(m, yv[i])))
    G = np.array(V); du = np.gradient(G, axis=1); dv = np.gradient(G, axis=0); n = np.cross(dv, du); n *= np.sign((n*(G-A3(x, 0, z))*[1, 0, 1]).sum(-1, keepdims=True)+1e-9); idx = np.arange(len(q)*m).reshape(len(q), m); F_ = [t_ for i in range(len(q)-1) for j in range(m-1) for t_ in ([idx[i, j], idx[i, j+1], idx[i+1, j]], [idx[i, j+1], idx[i+1, j+1], idx[i+1, j]])]
    room.add(G.reshape(-1, 3), n.reshape(-1, 3), np.concatenate(U), F_, (METAL, .85), 1., G.reshape(-1, 3)+.02*(n/np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)).reshape(-1, 3))
    a = G[0]*[1, 1, 1]; b = a.copy(); b[:, 0] = x+(a[:, 0]-x)*.55; b[:, 2] = z+(a[:, 2]-z)*.6; b[:, 1] += .34; room.add(np.r_[a, b, [[x+.2, b[0, 1], z]]], np.r_[[(0, -1, 0)]*(2*m+1)]+np.r_[(A3(x, 0, z)-a)*[1, 0, 1]*.8, (A3(x, 0, z)-b)*[1, 0, 1]*.4, [[0, 0, 0]]], uvs('copperd', [.5]*(2*m+1), [.5]*(2*m+1)), [t_ for j in range(m-1) for t_ in ([j, j+1, m+j], [j+1, m+j+1, m+j])]+[[m+j, m+j+1, 2*m] for j in range(m-1)], (METAL, .4))
    for d in (-.5, .5): lathe(room, [(0, -.05), (.05, -.035), (.06, 0), (.03, .03)], 8, 'glow', (GIVE, 1), (x+.55, F+2.38, z+d))
HOODS = [(WOKS[0][1]+WOKS[1][1])/2, (WOKS[2][1]+WOKS[3][1])/2]
for z in HOODS: hood(z)
for z in HOODS: # a tap that turns over two woks
    tube(room, [(X0+.03, HT+.30, z), (X0+.12, HT+.42, z), (X0+.22, HT+.46, z+.02), (X0+.36, HT+.44, z+.06), (X0+.42, HT+.36, z+.07)], [.02, .017, .015, .015, .018], 6, 'copper', (METAL, .9)); lathe(room, [(.045, 0), (.04, .02), (.02, .04)], 8, 'brass', (METAL, .9), (X0+.02, HT+.30, z), M=tiltz(-np.pi/2))
rbox(room, (X0+.10, HT+.62, (SZ1-4.5)/2), (.10, .018, 2.3), .008, 'maple', (SATIN, .3)); g = np.random.default_rng(4)
def jar(p, c, r, h, k, seg=9, lid='blue'):                       # blue-white jar with a lid, k 0..3
    lathe(p, [(r*.64, 0), (r*.96, h*.34), (r, h*.56), (r*.62, h*.88)], seg, part('jars', k/4, 0, (k+1)/4, 1), (GLAZE, .9), c, v=[0, .36, .6, 1]); lathe(p, [(r*.66, h*.87), (r*.62, h*.95), (r*.16, h*1.03), (0, h*1.10)], seg-1, lid, (GLAZE, .9), c)
def bottle(p, c, r, h, col, cap='brass'): lathe(p, [(r, 0), (r, h*.55), (r*.42, h*.72), (r*.36, h*.92)], 7, col, (GLAZE, .8), c); lathe(p, [(r*.45, h*.90), (0, h*1.02)], 5, cap, (SATIN, .5), c)
z = -4.35
while z < .15:
    k = g.integers(5); y = HT+.638
    if k < 2: jar(room, (X0+.11, y, z), .062, .17, int(g.integers(4)), 7); z += .23
    elif k < 4: bottle(room, (X0+.11, y, z), .034, .22, ['soy', 'redd', 'green', 'orange'][g.integers(4)]); z += .15
    else: lathe(room, [(.05, 0), (.062, .10), (.058, .105)], 8, ['red', 'jade', 'cream'][g.integers(3)], (GLAZE, .8), (X0+.11, y, z)); z += .19

# ------------------------------------------------------------------ what hangs and sways: ladles and pans, chillies and garlic
def ladle(p, k, l=.44, M=None):                                  # hangs at 0, 0, 0
    tube(p, [(0, .02, 0), (0, -.03, 0), (0, -l+.05, .0)], [.007, .009, .006], 5, 'maple' if k % 2 else 'steel', (SATIN, .4) if k % 2 else (METAL, .8))
    if k % 3 == 2: lathe(p, [(.062, 0), (.066, .01), (0, .012)], 9, 'brass', (METAL, .9), (0, -l, .0), M=tiltx(1.3)); lathe(p, [(.062, 0), (0, -.012)], 9, 'brass', (METAL, .7), (0, -l, .0), M=tiltx(1.3), flip=True)
    else: r = .052; c = 'copper' if k % 3 else 'steel'; lathe(p, [(0, -.045), (r*.7, -.034), (r, 0)], 9, c, (METAL, .9), (0, -l, .03), M=tiltx(1.1)); lathe(p, [(r, 0), (r*.7, -.028), (0, -.038)], 9, c, (METAL, .7), (0, -l, .03), M=tiltx(1.1), tint=.8, flip=False)
def pan(p, r, c, l=.24): tube(p, [(0, .02, 0), (0, -.05, .0), (0, -l, .012)], [.012, .014, .011], 5, 'iron' if c == 'iron' else 'brass', (METAL, .7), tint=1.3); M = tiltx(np.pi/2-.06); lathe(p, [(0, 0), (r*.82, .0), (r, .062)], 11, c, (METAL, .9), (0, -l-r+.01, -.02), plan=2*r if c == 'wok' else None, M=M, flip=False); lathe(p, [(r, .062), (r*.80, .014), (0, .010)], 11, 'wok' if c != 'steel' else 'steel', (METAL, .5), (0, -l-r+.01, -.02), plan=2*r, M=M)
for i in range(7): # on the wall behind the fire
    z = -4.1+i*.66
    with at(X0+.05, HT+.56, z, np.pi/2):
        with moves(0, 0, 0, .05): ladle(move, i, .30+.05*(i % 3))
RK = (-19.55, 2.98, -1.5)                                        # the rack over the table: an oval of iron on four chains
with at(*RK):
    t = np.linspace(0, TAU, 21); tube(room, np.c_[.95*np.cos(t), 0*t, .34*np.sin(t)], .017, 5, 'iron', (METAL, .6), tint=1.4); [tube(room, [(x, 0, z), (x*.8, C-RK[1], z*.8)], .008, 3, 'brass', (METAL, .7)) for x in (-.72, .72) for z in (-.24, .24)]; tube(room, [(-.95, 0, 0), (.95, 0, 0)], .013, 4, 'iron', (METAL, .6), tint=1.4)
    for i, (a, k) in enumerate(((.2, 'p'), (.75, 'l'), (1.25, 'q'), (1.8, 'l'), (2.35, 'p'), (2.9, 'l'), (3.45, 'q'), (4.0, 'l'), (4.6, 'w'), (5.2, 'l'), (5.75, 'p'))):
        x, z = .95*np.cos(a), .34*np.sin(a)
        with at(x, 0, z, np.pi/2-a if k != 'l' else a):
            with moves(0, 0, 0, .07): ladle(move, i, .36) if k == 'l' else pan(move, .13 if k == 'p' else .155 if k == 'q' else .17, 'copper' if k != 'w' else 'wok', .20)
def string_(p, l, kind, seed=1):                                 # a rope with chillies, garlic or corn from 0, 0, 0 down
    g = np.random.default_rng(seed); tube(p, [(0, .04, 0), (0, -l*.5, 0), (0, -l, 0)], .009, 4, 'rope'); n = 15 if kind == 'chilli' else 6
    for i in range(n):
        y, a = -l*(i+.6)/n, i*2.4+g.uniform(-.3, .3); q = A3(np.sin(a), 0, np.cos(a))
        if kind == 'chilli': b = q*(.055+.012*g.random())+A3(0, y-.085, 0); m = q*.040+A3(0, y-.02, 0); tube(p, [q*.006+A3(0, y+.012, 0), m*.6+b*.4+q*.008, b], [.006, .022, .002], 3, 'chilli', (GLAZE, .8), t=(0, 1), tint=.85+.35*g.random())
        else: lathe(p, [(0, -.040), (.050, -.008), (.006, .056)], 6, 'garlic', (SATIN, .4), q*.042+A3(0, y, 0), M=turn(a)@tiltx(.5), v=[0, .45, 1])
for x, z, yaw, kind, l, y in ((-23.2, Z0+.16, 0, 'chilli', .72, 2.95), (-20.65, Z0+.16, 0, 'garlic', .66, 2.95), (-18.0, Z0+.16, 0, 'chilli', .72, 2.95), (X0+.08, .72, np.pi/2, 'garlic', .62, 2.75), (X0+.08, 1.02, np.pi/2, 'chilli', .78, 2.75), (X0+.08, 1.32, np.pi/2, 'garlic', .5, 2.75), (X1-.08, -.32, -np.pi/2, 'chilli', .7, 2.72)):
    with at(x, y, z, yaw):
        with moves(0, .04, 0, .035): string_(move, l, kind, int(-x*7+z*3) % 50)

# ------------------------------------------------------------------ counters
def counter(p, x0, z0, x1, z1, front, doors='lacquer', w=.64):   # cupboards with a stone top; front: +1 looks south, -1 looks north
    z = z1 if front > 0 else z0; n = max(1, round((x1-x0)/w)); dw = (x1-x0)/n; slab(p, (x0+x1)/2, (z0+z1)/2+front*.015, (x1-x0)/2+.02, (z1-z0)/2+.015, .05, TOP-.06, TOP, 'counter', 'counter', (GLAZE, .4), .016, 2); quad(p, (x0 if front > 0 else x1, F, z-front*.05), ((x1-x0)*front, 0, 0), (0, .10, 0), 'woodd')
    for i in range(n):
        a = x0+i*dw if front > 0 else x1-i*dw; 
        with at(a+front*dw/2, F+.46, z-front*.02, 0 if front > 0 else np.pi): panel(p, dw-.016, .71, .02, .02, doors); lathe(p, [(.030, .02), (.020, .042), (0, .048)], 4, 'brass', (METAL, 1), (.19 if i % 2 else -.19, .04, 0), M=tiltx(np.pi/2))
    for x in (x0, x1): quad(p, (x, F+.05, z1 if x == x1 else z0), (0, 0, (z0-z1) if x == x1 else (z1-z0)), (0, .79, 0), 'plank', (SATIN, .3))
NF = Z0+.65; counter(room, SX+.03, Z0, X1-.12, NF, 1); SF, CX0, CX1 = Z1-.65, -21.8, -16.62; counter(room, CX0, SF, CX1, Z1, -1, 'lacquer')

# steamers: two copper kettles with towers of bamboo baskets
def basket(p, c, r, h=.115, seg=14, turn_=0., tint=1.): lathe(p, [(r*.96, 0), (r, h*.08), (r, h*.92), (r*.96, h)], seg, 'basket', (SATIN, .25), c, s=(turn_, 1+turn_) if turn_ == 0 else (1, 0), v=[0, .08, .92, 1], tint=tint)
def lid(p, c, r, seg=14): lathe(p, [(r*1.03, 0), (r*1.03, .035), (r*.85, .062), (0, .092)], seg, 'lid', (SATIN, .3), c, plan=2.1*r); tube(p, [A3(*c)+(-.05, .083, 0), A3(*c)+(-.03, .118, 0), A3(*c)+(.03, .118, 0), A3(*c)+(.05, .083, 0)], .009, 4, 'woodl')
STEAM = []
for x, z, r, n, s in ((-22.75, -4.76, .27, 5, 1), (-22.10, -4.72, .27, 3, 2), (-21.47, -4.76, .27, 4, 3)):
    lathe(room, [(r*.9, 0), (r*1.14, .06), (r*1.16, .15), (r*1.06, .20), (r*.98, .205)], 12, 'copper', (METAL, .95), (x, TOP, z), tint=[1.05]*3); [tube(room, [(x+q*r*1.1, TOP+.13, z-.05), (x+q*(r*1.1+.05), TOP+.15, z-.04), (x+q*(r*1.1+.05), TOP+.15, z+.04), (x+q*r*1.1, TOP+.13, z+.05)], .01, 4, 'brass', (METAL, .9)) for q in (-1, 1)]
    g = np.random.default_rng(s); y = TOP+.195
    for i in range(n): o = g.normal(0, .008, 2); basket(room, (x+o[0], y, z+o[1]), r, .118, 14, i % 2, .92+.2*g.random()); y += .118
    lid(room, (x, y, z), r); STEAM.append([x, round(y, 3), z])
for i in range(3): # small baskets with dumplings to take along
    x = -23.45+.0*i; y = TOP+i*.09; basket(room, (x, y, -4.74), .15, .09, 9, i % 2)
    if i == 2: [plump(room, (x+.07*np.cos(a), y+.08, -4.74+.07*np.sin(a)), (.036, .026, .036), 'dough', (SATIN, .5), nx=6, ny=3) for a in np.arange(5)*1.257]
def shelf(p, x0, x1, y, z, d=.13, br=True):
    rbox(p, ((x0+x1)/2, y-.018, z+d), ((x1-x0)/2, .018, d), .008, 'maple', (SATIN, .35), 'z')
    if br: [p.add([(x-.015, y-.036, z), (x+.015, y-.036, z), (x+.015, y-.20, z), (x-.015, y-.20, z), (x-.015, y-.036, z+d*1.7), (x+.015, y-.036, z+d*1.7)], [(0, -.6, .8)]*6, uvs('beam', [.3, .6, .6, .3, .3, .6], [0, 0, .4, .4, .4, .4]), [[2, 3, 4], [2, 4, 5], [0, 4, 3], [1, 2, 5]], (SATIN, .3)) for x in (x0+.12, x1-.12)]
def bowls(p, c, r, n, k, seg=11): # a pile of bowls
    for i in range(n): y = c[1]+i*r*.30; lathe(p, [(r*.45, y), (r, y+r*.62)], seg, part('jars', k/4, .05, (k+1)/4, .95), (GLAZE, 1), (c[0], 0, c[2]))
    y = c[1]+(n-1)*r*.30; lathe(p, [(r, y+r*.62), (r*.6, y+r*.26), (0, y+r*.2)], seg, 'porc', (GLAZE, 1), (c[0], 0, c[2]))
shelf(room, -23.05, -20.85, F+1.98, Z0+.02)
for i, x in enumerate((-22.85, -22.52, -22.2, -21.87, -21.55, -21.2)): bowls(room, (x, F+1.98, Z0+.16), .105, [2, 1, 3, 2, 1, 2][i], i % 4, 8)

# the ducks behind glass, a lamp over them
DX0, DX1, DZ, DY = -20.35, -18.30, Z0+.56, F+2.42; mx, hw = (DX0+DX1)/2, (DX1-DX0)/2
quad(room, (DX0, TOP, Z0+.03), (2*hw, 0, 0), (0, DY-TOP, 0), 'lamp', (GIVE, .62), nu=3, nv=3, s=(.02, .98), t=(.1, .9), tint=(1.2, .95, .62)); quad(room, (DX0+.02, TOP+.03, DZ-.02), (2*hw-.04, 0, 0), (0, 0, -.48), 'steel', (METAL, .7), nu=3)
rbox(room, (mx, TOP+.025, Z0+.29), (hw+.03, .028, .29), .01, 'lacquer', (SATIN, .7), 'yz', {f: 'beam' for f in 'xXY'}, er='brass'); 
for x in (DX0, mx, DX1): rbox(room, (x, (TOP+DY)/2, DZ), (.026, (DY-TOP)/2, .026), .008, 'redd', (SATIN, .8), 'yY', edge=1.6)
for x in (DX0, DX1): rbox(room, (x, (TOP+DY)/2, Z0+.05), (.026, (DY-TOP)/2, .03), .008, 'redd', (SATIN, .8), 'yYz')
def roof(p, x0, x1, z0, z1, y, up=.16, h=.24):                   # a small swept roof with green tiles and golden ends
    n = 9; xs = np.linspace(0, 1, n); c = np.abs(xs*2-1)**3; X = x0-.12+xs*(x1-x0+.24); V, U, N_ = [], [], []
    for t in np.linspace(0, 1, 4): y_ = y+h*(1-t)**1.0*(1-.45*t)+c*up*t**1.5; V += list(np.c_[X*(1-.0*t), y_+.0, np.full(n, z0+(z1+.10-z0)*t)]); N_ += [(0, .8, .7)]*n; U += list(uvs('dgreen', xs*0+.5, xs*0+.5))
    i = np.arange(4*n).reshape(4, n); F_ = [q for a in range(3) for b in range(n-1) for q in ([i[a, b], i[a+1, b], i[a+1, b+1]], [i[a, b], i[a+1, b+1], i[a, b+1]])]; p.add(V, N_, U, F_, (GLAZE, .8), (1.1, 1.35, 1.15)); e = np.array(V[3*n:]); m = e-A3(0, .055, 0.004); p.add(np.r_[e, m], [(0, 0, 1)]*2*n, uvs('gold', [.5]*2*n, [.5]*2*n), [q for b in range(n-1) for q in ([b, n+b, n+b+1], [b, n+b+1, b+1])], (METAL, .8)); b_ = m*[1, 1, 0]+[0, .02, z0]; p.add(np.r_[m, b_], [(0, -1, .2)]*2*n, uvs('redd', [.5]*2*n, [.5]*2*n), [q for b in range(n-1) for q in ([b, n+b, n+b+1], [b, n+b+1, b+1])], (SATIN, .4))
    for j in range(1, 10): x = x0-.12+j/10*(x1-x0+.24); q = abs(j/5-1)**3; tube(p, [(x, y+h+.012, z0+.02), (x, y+h*.60*.85+q*up*.35+.018, z0+(z1+.1-z0)*.5), (x, y+q*up+.014, z1+.115)], .021, 4, 'dgreen', (GLAZE, .8), tint=(1.25, 1.6, 1.3))
roof(room, DX0, DX1, Z0+.02, DZ+.03, DY)
DT, DW = (.86, .56, .42), (.70, .42, .32)
def duck(p, c, yaw, s=1.):
    with at(*c, 0, turn(yaw)*s):
        prof = [(0, -.03), (.070, .0), (.118, .085), (.126, .165), (.092, .27), (.036, .345), (.021, .42), (.022, .49), (.034, .53), (0, .57)]; bend = lambda x, y, z: (x, y, z+(.05*np.sin((y-.36)*9) if y > .36 else 0)+(.03 if .04 < y < .2 else 0)); lathe(p, prof, 11, 'duck', (GLAZE, 1), sq=(1, .84), v=[0, .07, .22, .38, .60, .74, .84, .9, .95, 1], start=np.pi, tint=DT, warp=bend)
        for q in (-1, 1): plump(p, (q*.122, .165, .01), (.028, .088, .052), 'duck', (GLAZE, .9), tiltz(q*.22), nx=5, ny=2, tint=DW); plump(p, (q*.062, -.03, .045), (.030, .066, .032), 'duck', (GLAZE, .9), tiltz(-q*.42), nx=5, ny=2, tint=DW)
        plump(p, (0, .528, .070), (.011, .008, .030), 'orange', (GLAZE, .5), nx=4, ny=2); tube(p, [(0, .52, 0), (.0, .66, .02), (.0, .70, 0)], .005, 3, 'steel', (METAL, .9))
tube(room, [(DX0, TOP+1.36, Z0+.30), (DX1, TOP+1.36, Z0+.30)], .012, 5, 'steel', (METAL, .9))
for i in range(5): duck(room, (DX0+.23+i*.40, TOP+.62+.03*(i % 2), Z0+.30), (-.25, .2, .05, -.15, .3)[i], 1.12)
for i in range(5): plump(room, (DX0+.28+i*.36, TOP+.085, Z0+.33), (.13, .045, .07), 'duck', (GLAZE, 1), turn(.2*i), nx=7, ny=3) if i % 2 == 0 else [plump(room, (DX0+.20+i*.36+j*.055, TOP+.075, Z0+.33), (.024, .032, .10), 'redd', (GLAZE, 1), nx=5, ny=2, tint=1.7) for j in range(4)]
for a, b, c_, d in (((DX0, TOP+.05, DZ+.004), (hw, 0, 0), (0, DY-TOP-.05, 0), 1), ((mx, TOP+.05, DZ+.004), (hw, 0, 0), (0, DY-TOP-.05, 0), 1), ((DX1+.004, TOP+.05, DZ), (0, 0, Z0-DZ), (0, DY-TOP-.05, 0), 1), ((DX0-.004, TOP+.05, Z0), (0, 0, DZ-Z0), (0, DY-TOP-.05, 0), 1)): quad(glass, a, b, c_, 'white', (GLAZE, 1))

# the dresser: ginger jars, tea tins, spices
QX0, QX1 = -17.80, -15.45
for x in (QX0, QX1): rbox(room, (x, TOP+.88, Z0+.15), (.025, .88, .15), .008, 'beam', (SATIN, .4), 'yz')
quad(room, (QX0, TOP, Z0+.025), (QX1-QX0, 0, 0), (0, 1.76, 0), 'plank', (SATIN, .2), nu=3, nv=3, tint=1.1); rbox(room, ((QX0+QX1)/2, TOP+1.79, Z0+.17), ((QX1-QX0)/2+.07, .045, .19), .016, 'beam', (SATIN, .5), 'z', edge=1.5)
YS = [TOP+.42, TOP+.84, TOP+1.28]; [rbox(room, ((QX0+QX1)/2, y-.015, Z0+.15), ((QX1-QX0)/2-.02, .015, .145), .007, 'maple', (SATIN, .35), 'zxX') for y in YS]
g = np.random.default_rng(12)
for i in range(6): x = QX0+.24+i*.375; jar(room, (x, YS[2], Z0+.16), .115 if i % 2 == 0 else .09, .31 if i % 2 == 0 else .24, [0, 2, 1, 3, 0, 2][i], 8)
def tin(p, c, r, h, k, seg=9): lathe(p, [(r, 0), (r, h)], seg, part('tins', k/5, 0, (k+1)/5, 1), (SATIN, .9), c, start=np.pi); lathe(p, [(r*1.04, h-.005), (r*1.0, h+.022), (0, h+.028)], seg, 'gold', (METAL, .8), c)
for i in range(10): x = QX0+.17+i*.223; tin(room, (x, YS[1], Z0+.16), .075, .19 if i % 3 else .23, int([0, 1, 2, 3, 4, 0, 3, 1, 4, 2][i]))
for i in range(10): x = QX0+.17+i*.223; c = ['redd', 'orange', 'gold', 'green', 'soy', 'cream', 'red', 'mush', 'scal', 'carrot', 'copperd', 'dgreen'][i]; lathe(room, [(.05, 0), (.047, .125)], 6, c, (GLAZE, .9), (x, YS[0], Z0+.15), tint=[1.2]*3); lathe(room, [(.05, .12), (.04, .155), (0, .16)], 6, 'maple', (SATIN, .3), (x, YS[0], Z0+.15))
bowls(room, (-17.42, TOP, -4.75), .13, 4, 1, 9); jar(room, (-16.62, TOP, -4.78), .15, .34, 3, 12); jar(room, (-15.72, TOP, -4.78), .16, .36, 1, 12)
with at(-16.18, TOP, -4.76): # scales
    lathe(room, [(.10, 0), (.085, .03), (.03, .05), (.02, .28), (.035, .30), (0, .32)], 10, 'brass', (METAL, 1)); tube(room, [(-.17, .27, 0), (0, .29, 0), (.17, .31, 0)], .008, 4, 'brass', (METAL, 1))
    for q, y in ((-.17, .10), (.17, .14)): lathe(room, [(0, y), (.05, y+.008), (.078, y+.03)], 9, 'brass', (METAL, 1), (q, 0, 0)); lathe(room, [(.078, y+.03), (.045, y+.014), (0, y+.010)], 9, 'brassd', (METAL, .8), (q, 0, 0)); [tube(room, [(q+.06*np.cos(a), y+.03, .06*np.sin(a)), (q, y+.17, 0)], .003, 3, 'brass', (METAL, 1)) for a in (0, 2.1, 4.2)]

# ------------------------------------------------------------------ under the window: the sink, the chopping block, pots with herbs
x0, x1, y0, y1 = HERB; cx = (x0+x1)/2
for z, g_ in ((Z1, 1), (Z1+.12, 0)):
    if g_: [rbox(room, (x, (y0+y1)/2, z), (.05, (y1-y0)/2+.05, .045), .014, 'redd', (SATIN, .7), 'Z', edge=1.5) for x in (x0, x1)]; [rbox(room, (cx, y, z), ((x1-x0)/2+.05, .05, .055), .014, 'redd', (SATIN, .7), 'Z', edge=1.5) for y in (y0, y1)]
for a, b in (((x0, y0), (0, y1-y0)), ((x1, y0), (0, y1-y0))): quad(room, (a[0], a[1], Z1 if a[0] == x0 else Z1+.14), (0, 0, .14 if a[0] == x0 else -.14), (0, b[1], 0), 'white')
quad(room, (x0, y0, Z1+.14), (x1-x0, 0, 0), (0, 0, -.14), 'counter', (GLAZE, .4), nu=3); quad(room, (x0, y1, Z1), (x1-x0, 0, 0), (0, 0, .14), 'white')
def lattice(p, bars, z, w=.013, r='redd'): # old window: thin bars
    for (a, b), (c_, d) in bars: l = abs(c_-a)/2+abs(d-b)/2; rbox(p, ((a+c_)/2, (b+d)/2, z), (abs(c_-a)/2+w, abs(d-b)/2+w, .016), .006, r, (SATIN, .7), '', edge=1.5)
W_ = x1-x0; Y_ = y1-y0; lattice(room, [((x0+W_*k/3, y0), (x0+W_*k/3, y1)) for k in (1, 2)]+[((x0, y0+Y_*.72), (x1, y0+Y_*.72))]+[((x0+W_*(k+.5)/3, y0+Y_*.72), (x0+W_*(k+.5)/3, y1)) for k in range(3)]+[((x0+W_*(k+.25)/3, y0+Y_*.86), (x0+W_*(k+.75)/3, y0+Y_*.86)) for k in range(3)], Z1+.07); quad(glass, (x1, y0, Z1+.08), (x0-x1, 0, 0), (0, y1-y0, 0), 'white', (GLAZE, 1))
HERBS_IN = [(-21.45, 0), (-21.05, 2), (-20.62, 1), (-20.18, 3), (-19.75, 4), (-19.35, 0)]
for i, (x, k) in enumerate(HERBS_IN): lathe(room, [(.052, 0), (.074, .105), (.086, .112), (.084, .135), (.07, .13), (0, .12)], 7, ['terra', 'terra', 'blue', 'terra', 'jade', 'terra'][i], (GLAZE, .5 if i in (2, 4) else .1), (x, y0+.002, Z1+.045)); card(room, (x, y0+.105, Z1+.045), .24, .27, (k % 4, k//4), .4+i, tint=1.1)
with at(-21.0, TOP, 1.56): # the sink
    for sx, sz, hx, hz in ((0, -.23, .34, .035), (0, .23, .34, .035), (-.31, 0, .035, .20), (.31, 0, .035, .20)): rbox(room, (sx, .018, sz), (hx, .03, hz), .014, 'porc', (GLAZE, 1), 'y')
    quad(room, (-.28, .012, .2), (.56, 0, 0), (0, 0, -.4), 'water', (GLAZE, 1), nu=2, tint=.85); tube(room, [(0, .02, .25), (0, .27, .25), (0, .34, .20), (0, .34, .10), (0, .28, .05)], [.02, .016, .015, .015, .018], 7, 'brass', (METAL, 1)); [tube(room, [(q*.09, .02, .25), (q*.09, .09, .25), (q*.13, .10, .25)], .013, 5, 'brass', (METAL, 1)) for q in (-1, 1)]
    for i, a in enumerate((.3, 2, 4)): plump(room, (.12*np.cos(a), .035, .09*np.sin(a)), (.075, .04, .05), 'scal' if i else 'red', (GLAZE, .7), turn(a), nx=7, ny=4)
with at(-19.6, TOP, 1.52): # the chopping block
    lathe(room, [(.235, 0), (.245, .02), (.245, .055), (.235, .07)], 16, 'beam', (SATIN, .3), s=(0, 3), tint=[1.7]*3, v=[0, .2, .3, .4]); lathe(room, [(.235, .07), (.0, .072)], 16, 'maple', (SATIN, .3), plan=.52); rbox(room, (.05, .085, .03), (.10, .004, .045), .002, 'steel', (METAL, 1)); tube(room, [(.15, .087, .03), (.27, .092, .035)], [.012, .015], 5, 'woodd', (SATIN, .5))
    for i in range(7): lathe(room, [(.018, 0), (.017, .012), (0, .013)], 5, 'carrot' if i < 5 else 'scal', (GLAZE, .5), (-.14+.032*(i % 5), .072, -.10+.05*(i//5)))
    [tube(room, [(-.62+i*.035, .02+.012*(i % 2), .12), (-.60+i*.035, .025, -.05), (-.61+i*.04, .025, -.2)], [.016, .011, .008], 5, 'scal' if i % 2 else 'green', (GLAZE, .4), tint=1.2) for i in range(6)]
with at(-18.55, TOP, 1.60): # bok choy, tomatoes, carrots in a flat basket
    lathe(room, [(.19, 0), (.26, .075), (.18, .02), (0, .02)], 11, 'basket', (SATIN, .2), v=[0, .9, .5, .4])
    for i in range(4): a = i*1.5; plump(room, (.10*np.cos(a), .08, .10*np.sin(a)), (.05, .05, .05), 'red' if i % 2 else 'orange', (GLAZE, .9), nx=7, ny=4)
    for i in range(3): tube(room, [(-.16+.09*i, .11, .14), (-.13+.09*i, .125, .0), (-.10+.09*i, .11, -.13)], [.024, .019, .004], 6, 'carrot', (GLAZE, .4))
shelf(room, -18.75, -16.75, F+1.92, Z1-.28, .13, False)
for i, x in enumerate((-18.5, -18.2, -17.9, -17.55, -17.2, -16.95)): (jar(room, (x, F+1.92, Z1-.15), .10, .26, [2, 0, 3][i//2], 10) if i % 2 == 0 else tin(room, (x, F+1.92, Z1-.15), .075, .2, i % 5))
with at(-17.65, F+1.42, Z1-.02, np.pi): # knives on the wall, 福, a clock
    rbox(room, (0, 0, 0), (.62, .035, .018), .008, 'maple', (SATIN, .4), 'z'); 
    for i in range(5): x = -.48+i*.24; h = .16+.03*(i % 3); rbox(room, (x, -.02-h/2, .024), (.028+.014*(i == 2), h/2, .003), .002, 'steel', (METAL, 1), 'yz'); rbox(room, (x-.01, .06, .024), (.012, .065, .010), .004, 'woodd', (SATIN, .5), 'z')
def disc(p, r, tex, k, c, M, seg=18): lathe(p, [(r, 0), (0, .001)], seg, tex, k, c, plan=2*r, M=M)
disc(room, .19, 'scale', (GLAZE, .6), (-17.65, F+2.62, Z1-.05), tiltx(-np.pi/2)@turn(0)); lathe(room, [(.19, -.02), (.215, 0), (.21, .03), (.185, .035)], 18, 'redd', (SATIN, .8), (-17.65, F+2.62, Z1-.04), M=tiltx(-np.pi/2), tint=[1.3]*3)
with at(X1-.012, F+2.42, -1.33, -np.pi/2, turn(-np.pi/2)@tiltz(np.pi/4)): quad(room, (-.2, -.2, 0), (.4, 0, 0), (0, .4, 0), 'fu', (SATIN, .3))
# a big jar for rice and sacks in the corner beside the door
jar(room, (-16.18, F, 1.52), .27, .74, 2, 14)
with at(-15.62, F, 1.68): plump(room, (0, .20, 0), (.20, .22, .15), 'cream', (MATT, 0), nx=9, ny=5, e=3); lathe(room, [(.05, .40), (.09, .47), (.07, .46), (0, .43)], 8, 'cream'); 

# ------------------------------------------------------------------ the dumpling table
IX, IZ, IHX, IHZ = -19.6, -1.5, 1.30, .55
slab(room, IX, IZ, IHX, IHZ, .16, TOP-.07, TOP, 'top', 'maple', (SATIN, .2), .018, 5, .82); rbox(room, (IX, F+.10, IZ), (IHX-.12, .025, IHZ-.10), .01, 'maple', (SATIN, .2), 'y'); rbox(room, (IX, TOP-.13, IZ), (IHX-.09, .055, IHZ-.08), .012, 'beam', (SATIN, .4), 'yY')
for sx in (-1, 1):
    for sz in (-1, 1): lathe(room, [(.055, 0), (.06, .06), (.04, .12), (.055, .4), (.045, .66), (.065, TOP-F-.07)], 6, 'beam', (SATIN, .5), (IX+sx*(IHX-.17), F, IZ+sz*(IHZ-.15)))
quad(room, (IX-IHX+.2, F+.12, IZ), (2*IHX-.4, 0, 0), (0, .66, 0), 'plank', (SATIN, .2), nu=3, nv=2, tint=1.15); quad(room, (IX+IHX-.2, F+.12, IZ), (-2*IHX+.4, 0, 0), (0, .66, 0), 'plank', (SATIN, .2), nu=3, nv=2, tint=1.15)
for sz, l in ((1, ((-.85, 'b'), (-.38, 's'), (.08, 'j'), (.55, 'c'))), (-1, ((-.8, 'c'), (-.3, 'j'), (.1, 'b'), (.55, 's'), (.95, 'c')))): # what stands under it
    for x, k in l:
        c = (IX+x, F+.125, IZ+sz*.24)
        if k == 'b': [basket(room, (c[0], c[1]+i*.10, c[2]), .19, .10, 9, i % 2) for i in range(2)]
        elif k == 's': plump(room, (c[0], c[1]+.19, c[2]), (.17, .20, .15), 'cream', nx=8, ny=5, e=3); disc(room, .06, 'red', (MATT, 0), (c[0], c[1]+.2, c[2]+sz*.151), tiltx(np.pi/2*sz), 8)
        elif k == 'j': jar(room, c, .15, .42, 0 if sz > 0 else 3, 10)
        else: rbox(room, (c[0], c[1]+.11, c[2]), (.19, .11, .16), .008, 'veg', (MATT, 0), 'yY'); [plump(room, (c[0]-.12+.08*i, c[1]+.23, c[2]+.05*(-1)**i), (.06, .06, .06), ['green', 'scal', 'dgreen', 'orange'][i], (GLAZE, .4), nx=5, ny=3, tint=1.2) for i in range(4)]
with at(IX, TOP, IZ): # on it; the west end (x < -.75) stays free: there you fold
    tube(room, [(.02, .035, -.30), (.10, .035, -.27), (.12, .035, -.265), (.44, .035, -.15), (.46, .035, -.145), (.54, .035, -.115)], [.014, .017, .034, .034, .017, .014], 9, 'maple', (SATIN, .5), tint=1.1)
    lathe(room, [(.07, 0), (.10, .05), (.13, .10), (.135, .105)], 13, part('jars', 0, .05, .25, .95), (GLAZE, 1), (-.22, 0, -.33)); lathe(room, [(.135, .105), (.122, .10), (.10, .06)], 13, 'porc', (GLAZE, 1), (-.22, 0, -.33)); heap(room, (-.22, .07, -.33), .115, .05, 'stir', 7, 10, 2, k=(GLAZE, .2), tint=(.95, .85, .7))
    plump(room, (.42, .055, .22), (.12, .075, .10), 'dough', (SATIN, .3), nx=10, ny=5, tint=1.08); rbox(room, (.93, .012, .02), (.27, .012, .36), .008, 'maple', (SATIN, .3), 'y')
def dumpling(p, c, yaw, s=1., n=6): # a half moon with a pleated edge
    u = np.linspace(-1, 1, n); V, N_, F_ = [], [], []; w = 1-np.abs(u)**2.6
    for j, (a, y, d) in enumerate(ROWS := ((-.030, 0, -1), (-.034, .014, -.7), (-.012, .036, -.1), (.012, .044, .2), (.026, .034, .8), (.032, .012, 1.), (.024, 0, 1)) if n > 6 else ((-.034, 0, -1), (-.014, .036, -.1), (.014, .044, .2), (.032, 0, 1))):
        for i in range(n): q = (1+.10*np.cos(i*np.pi)*(.02 < y > .035)); V.append((u[i]*.052+.0, y*(.25+.75*w[i])*q, a*(.12+.88*w[i])-.026*(1-u[i]**2)+.018)); N_.append((u[i]*.6, .3+y*22, d))
    for j in range(len(ROWS)-1):
        for i in range(n-1): o = j*n+i; F_ += [[o, o+n, o+1], [o+1, o+n, o+n+1]]
    V = np.array(V)*s; N_ = np.array(N_); f = np.array(F_); nn = np.cross(V[f[:, 1]]-V[f[:, 0]], V[f[:, 2]]-V[f[:, 0]]); F_ = f if (nn*N_[f[:, 0]]).sum() > 0 else f[:, ::-1]; M = turn(yaw); p.add(V@M.T+A3(*c), N_@M.T, uvs('dough', V[:, 0]/s/.12+.5, V[:, 1]/s*9+.3), F_, (SATIN, .5), 1.05)
for i in range(3):
    for j in range(4): dumpling(room, (IX+.80+i*.13, TOP+.024, IZ-.23+j*.165), 1.57+.12*np.sin(i*5+j*3), 1.08)

# ------------------------------------------------------------------ the hatch, the round window, the doors, lamps
hz0, hz1, hy0, hy1 = HATCH; mz = (hz0+hz1)/2; hw_ = (hz1-hz0)/2
slab(room, X1-.05, mz, .27, hw_+.12, .06, hy0-.06, hy0, 'counter', 'counter', (GLAZE, .5), .016, 3, under=True)
for x, o in ((X1-.02, 'X'), (X1+.10, 'x')):
    [rbox(room, (x, (hy0+hy1)/2, z), (.04, (hy1-hy0)/2+.1, .06), .014, 'redd', (SATIN, .7), o, edge=1.5) for z in (hz0-.03, hz1+.03)]; rbox(room, (x, hy1+.05, mz), (.05, .075, hw_+.12), .016, 'redd', (SATIN, .7), o, edge=1.5)
quad(room, (X1, hy0, hz0), (.12, 0, 0), (0, hy1-hy0, 0), 'white'); quad(room, (X1+.12, hy0, hz1), (-.12, 0, 0), (0, hy1-hy0, 0), 'white'); quad(room, (X1, hy1, hz0), (.12, 0, 0), (0, 0, hz1-hz0), 'white')
for z in (hz0+.28, mz, hz1-.28): tube(room, [(X1-.10, hy1+.12, z), (X1-.14, hy1-.02, z), (X1-.16, hy1-.14, z)], .008, 4, 'copper', (METAL, .9)); lathe(room, [(.105, -.10), (.085, -.05), (.03, -.0), (0, .005)], 11, 'copper', (METAL, 1), (X1-.16, hy1-.12, z)); lathe(room, [(0, -.085), (.088, -.088), (.105, -.10)], 9, 'glow', (GIVE, 1), (X1-.16, hy1-.12, z))
for i in range(3): lathe(room, [(.10, 0), (.137, .015), (.09, .012)], 10, 'porc', (GLAZE, 1), (X1-.13, hy0+i*.013, hz0+.24))
def dish(p, c, tex, s=1.): lathe(p, [(.075*s, 0), (.135*s, .018), (.138*s, .024), (.10*s, .014), (0, .012)], 14, part('jars', .5, .03, .75, .10) if s < 0 else 'porc', (GLAZE, 1), c); heap(p, A3(*c)+(0, .012, 0), .098*s, .042, tex, 5, 11, 2, .2)
dish(room, (X1-.14, hy0, mz-.02), 'stir'); lathe(room, [(.055, 0), (.06, .01), (.05, .035), (.02, .055), (.008, .06), (.010, .075), (0, .08)], 11, 'brass', (METAL, 1), (X1-.16, hy0, hz1-.18))
z_, y_, r_ = MOON
for x, sg in ((X1, -1), (X1+.12, 1)): lathe(room, [(r_+.30, 0), (r_+.28, .05), (r_+.18, .055), (r_+.13, .08), (r_, .06), (r_-.005, -.01)], 24, 'redd', (SATIN, .8), (x, y_, z_), M=tiltz(np.pi/2 if sg < 0 else -np.pi/2), tint=(1.25, 1.2, 1.2))
lathe(room, [(r_, -.13), (r_, .01)], 24, 'white', (MATT, 0), (X1, y_, z_), M=tiltz(np.pi/2), flip=True)
t = np.linspace(0, TAU, 25); tube(room, np.c_[np.full(25, X1-.055), y_+(r_+.105)*np.sin(t), z_+(r_+.105)*np.cos(t)], .013, 3, 'gold', (METAL, .9))
lathe(glass, [(r_, 0), (0, .001)], 24, 'white', (GLAZE, 1), (X1+.06, y_, z_), M=tiltz(np.pi/2)); lathe(glass, [(r_, 0), (0, .001)], 24, 'white', (GLAZE, 1), (X1+.062, y_, z_), M=tiltz(-np.pi/2))
dz0, dz1, dh = DOOR[1], DOOR[3], F+DOOR[4]; dm = (dz0+dz1)/2 # the swing door: two leaves that give way, over it a short curtain
for x, o in ((X1-.02, 'X'), (X1+.12, 'x')): [rbox(room, (x, (F+dh)/2, z), (.05, (dh-F)/2, .05), .014, 'beam', (SATIN, .5), o+'yY', edge=1.5) for z in (dz0-.03, dz1+.03)]; rbox(room, (x, dh+.06, dm), (.06, .08, (dz1-dz0)/2+.12), .016, 'beam', (SATIN, .5), o, edge=1.5)
for q, z in ((0, dz0+.02), (1, dz1-.02)):
    w = (dz1-dz0)/2-.03; s = 1-2*q
    with at(X1+.05, F, z):
        with moves(0, 0, 0, -3-q):
            rbox(move, (0, 1.02, s*w/2), (.024, .84, w/2), .012, 'door', (SATIN, .8), '', {k: 'redd' for k in 'yYzZ'}, edge=1.5); c = (0, 1.42, s*w/2)
            for d in (-1, 1): lathe(move, [(.165, 0), (.15, .02), (.12, .004)], 12, 'brass', (METAL, 1), (d*.024, *c[1:]), M=tiltz(-d*np.pi/2)); disc(move, .125, 'wall', (GIVE, .35), (d*.027, *c[1:]), tiltz(-d*np.pi/2), 12)
            for d in (-1, 1): tube(move, [(d*.03, .86, s*(w-.09)), (d*.06, .90, s*(w-.09)), (d*.06, 1.10, s*(w-.09)), (d*.03, 1.14, s*(w-.09))], .012, 5, 'brass', (METAL, 1))
tube(room, [(X1+.05, dh-.03, dz0), (X1+.05, dh-.03, dz1)], .013, 5, 'brass', (METAL, .9))
for i in range(4):
    w = (dz1-dz0)/4
    with at(X1+.05, dh-.04, dz0+w*(i+.5)):
        with moves(0, 0, 0, .06):
            for d in (-1, 1): quad(move, (d*.004, -.46, d*(w/2-.008)), (0, 0, -d*(w-.016)), (0, .46, 0), 'noren', (MATT, 0), nv=2, s=(i/4, (i+1)/4), tint=1.15)
with at(X1+.135, dh+.36, dm, np.pi/2): rbox(room, (0, 0, 0), (.42, .20, .022), .012, 'sign', (SATIN, .7), 'z', {k: 'beam' for k in 'xXyY'})
bx0, bx1, bh = BACK[0], BACK[2], F+BACK[4]
for z, o in ((Z1-.01, 'Z'), (Z1+.13, 'z')): [rbox(room, (x, (F+bh)/2, z), (.055, (bh-F)/2, .045), .014, 'beam', (SATIN, .5), o+'yY', edge=1.5) for x in (bx0-.03, bx1+.03)]; rbox(room, ((bx0+bx1)/2, bh+.055, z), ((bx1-bx0)/2+.13, .075, .055), .016, 'beam', (SATIN, .5), o, edge=1.5)
for x, d in ((bx0, .14), (bx1, -.14)): quad(room, (x, F, Z1 if d > 0 else Z1+.14), (0, 0, d), (0, bh-F, 0), 'white')
quad(room, (bx0, bh, Z1), (bx1-bx0, 0, 0), (0, 0, .14), 'white'); quad(room, (bx0, F, Z1+.16), (bx1-bx0, 0, 0), (0, 0, -.16), 'slab', nu=2)
LAMPS = [(-21.9, 2.78, 1.02), (-17.3, 2.78, 1.02), (-16.6, 2.78, -3.95), (-21.6, 2.78, -3.75)]
for i, (x, y, z) in enumerate(LAMPS): # paper lamps
    lathe(room, [(.09, -.19), (.20, -.13), (.255, .01), (.20, .14), (.09, .19)], 12, 'lamp', (GIVE, 1), (x, y, z), v=[0, .15, .52, .87, 1]); lathe(room, [(.10, .185), (.03, .225)], 8, 'redd', (SATIN, .6), (x, y, z)); lathe(room, [(.03, -.225), (.10, -.185)], 8, 'redd', (SATIN, .6), (x, y, z)); tube(room, [(x, y+.21, z), (x, C-.05, z)], .008, 3, 'ink')
    with at(x, y-.22, z):
        with moves(0, 0, 0, .06): lathe(move, [(.022, -.05), (.016, -.03), (.008, 0)], 6, 'gold', (METAL, .8)); lathe(move, [(.028, -.25), (.024, -.12), (.018, -.05)], 7, 'red', (MATT, 0), tint=1.1)

# ------------------------------------------------------------------ the herb garden
def slabs(pts): # stepping stones
    g = np.random.default_rng(5)
    for i, (x, z) in enumerate(pts):
        n = 8; a = np.arange(n)/n*TAU+g.uniform(0, .5); r = g.uniform(.33, .42, n); o = np.c_[x+r*np.cos(a)*1.12, np.full(n, .045), z+r*np.sin(a)*.9]; herbs.add(np.r_[o, [[x, .05, z]]], [(0, 1, 0)]*(n+1), np.r_[uvs('slab', .5+(o[:, 0]-x), .5+(o[:, 2]-z)), uvs('slab', [.5], [.5])], [[n, (j+1) % n, j] for j in range(n)], (MATT, 0), g.uniform(.95, 1.2))
way = np.array([(-23.2, 2.45), (-23.15, 3.2), (-23.0, 4.0), (-22.35, 4.45), (-21.5, 4.55), (-20.65, 4.55), (-19.8, 4.65), (-19.0, 5.0), (-18.4, 5.7), (-18.0, 6.5), (-17.75, 7.35), (-17.6, 8.2), (-17.5, 9.05), (-17.45, 9.9), (-17.4, 10.75), (-17.35, 11.6)]); slabs(way)
def bed(x0, z0, x1, z1, rows, h=.34): # a bed of planks with herbs in rows
    cx, cz, hx, hz = (x0+x1)/2, (z0+z1)/2, (x1-x0)/2, (z1-z0)/2
    for z in (z0, z1): rbox(herbs, (cx, h/2, z), (hx+.04, h/2, .035), .012, 'veg', (MATT, 0), 'y', edge=1.3)
    for x in (x0, x1): rbox(herbs, (x, h/2, cz), (.035, h/2, hz), .012, 'veg', (MATT, 0), 'yzZ', edge=1.3)
    for x in (x0, x1):
        for z in (z0, z1): lathe(herbs, [(.065, 0), (.065, h+.05), (0, h+.07)], 4, 'beam', c=(x, 0, z), start=np.pi/4, tint=[1.5]*3)
    quad(herbs, (x0, h-.05, z1), (x1-x0, 0, 0), (0, 0, z0-z1), 'soil', nu=3, nv=2); g = np.random.default_rng(int(abs(x0*10)))
    long = hx > hz; n = int((2*max(hx, hz)-.2)/.30)
    for r, k in enumerate(rows):
        for i in range(n): a = -max(hx, hz)+.22+i*(2*max(hx, hz)-.44)/(n-1); b = (-min(hx, hz)+.2)+r*(2*min(hx, hz)-.4)/max(1, len(rows)-1); x, z = (cx+a, cz+b) if long else (cx+b, cz+a); s = g.uniform(.85, 1.2)*(1.35 if k == 5 else 1); card(herbs, (x+g.normal(0, .02), h-.07, z+g.normal(0, .02)), .40*s, .40*s, (k % 4, k//4), g.uniform(0, 3), g.normal(0, .03), g.uniform(.9, 1.15))
bed(-21.9, 2.75, -19.2, 3.75, [0, 2, 1]); bed(-25.0, 2.6, -24.25, 5.9, [3, 4]); bed(-22.0, 5.35, -19.9, 6.15, [5, 6])
for x, z in ((-24.62, 6.55), (-23.7, 6.5), (-22.75, 6.55)): # beans on sticks
    [tube(herbs, [(x+.26*np.cos(a), 0, z+.26*np.sin(a)), (x, 1.75, z)], .014, 4, 'maple', tint=.8) for a in (0, 2.1, 4.2)]; [card(herbs, (x+(.2-.04*j)*np.cos(j*2.2), .12+j*.27, z+(.2-.04*j)*np.sin(j*2.2)), .44, .44, (3 if j % 2 else 0, 1 if j % 2 == 1 else 1), j*1.1) for j in range(5)]
for i in range(13): x = -25.35; z = 2.65+i*.36; tube(herbs, [(x, 0, z), (x, 1.15+.06*(i % 3), z)], .026, 5, 'maple', (SATIN, .3), tint=(.85, 1.0, .6))
[tube(herbs, [(-25.32, y, 2.55), (-25.32, y, 7.05)], .02, 4, 'maple', (SATIN, .3), tint=(.75, .9, .5)) for y in (.42, .92)]
lathe(herbs, [(.24, 0), (.36, .10), (.42, .34), (.38, .50), (.41, .56), (.35, .57), (.34, .50)], 13, 'blued', (GLAZE, .8), (-19.55, 0, 2.42), tint=[1.5]*3); lathe(herbs, [(.335, .515), (0, .516)], 14, 'water', (GLAZE, 1), (-19.55, 0, 2.42), tint=.6)
for a in (.4, 2.2, 3.9): lathe(herbs, [(.10, .522), (0, .524)], 8, 'green', (LEAF, .5), (-19.55+.17*np.cos(a), 0, 2.42+.17*np.sin(a)))
with at(-22.25, 0, 2.5, .6): # the watering can
    lathe(herbs, [(.13, 0), (.125, .22), (.11, .24), (0, .235)], 10, 'copper', (METAL, .7)); tube(herbs, [(.11, .06, 0), (.22, .18, 0), (.30, .28, 0), (.34, .30, 0)], [.025, .018, .016, .034], 6, 'copper', (METAL, .7)); tube(herbs, [(-.12, .06, 0), (-.21, .14, 0), (-.18, .28, 0), (-.05, .33, 0), (.06, .24, 0)], .011, 5, 'brass', (METAL, .7))
with at(bx0+.02, F, Z1+.17, 0, turn(-3.03)): rbox(herbs, (.85, BACK[4]/2, .0), (.85, BACK[4]/2-.02, .03), .012, 'plank', (SATIN, .4), 'y', edge=1.4, tint=(1.6, .75, .65)); [rbox(herbs, (.85, y, d*.036), (.80, .045, .012), .006, 'iron', (METAL, .5), 'zZ'[0 if d > 0 else 1]) for y in (.45, 2.2) for d in (-1, 1)]; tube(herbs, [(1.55, 1.15, .035), (1.55, 1.13, .08), (1.55, 1.0, .08), (1.55, .98, .035)], .012, 5, 'brass', (METAL, .9))

# ------------------------------------------------------------------ small parts in their own middle: what flies out of the wok, and the dumpling you fold
def own(n): return pile('p_'+n)
tube(own('noodle'), [(-.06, 0, 0), (-.03, .014, .02), (0, .0, .0), (.03, -.012, .018), (.06, .006, -.006)], [.004, .009, .009, .009, .004], 5, 'noodle', (GLAZE, .5), tint=1.1); plump(own('pepper'), (0, 0, 0), (.028, .010, .013), 'red', (GLAZE, .9), nx=6, ny=3, tint=1.15); plump(own('green'), (0, 0, 0), (.032, .009, .014), 'scal', (GLAZE, .7), nx=6, ny=3, tint=1.1); plump(own('carrot'), (0, 0, 0), (.022, .009, .022), 'carrot', (GLAZE, .7), nx=7, ny=3, tint=1.1); plump(own('mush'), (0, 0, 0), (.026, .013, .022), 'mush', (GLAZE, .6), nx=6, ny=3, tint=1.3)
w = np.linspace(-.5, 3.7, 6); tube(own('shrimp'), np.c_[.026*np.cos(w), .004*np.sin(w*2), .026*np.sin(w)], [.006, .013, .015, .013, .010, .004], 6, 'shrimp', (GLAZE, .9), tint=1.15)
def fold(done): # the sheet with filling: u along the edge, v from the back over the top to the front; done 0 = still open, 1 = pleated
    n, m = 25, 9; u = np.linspace(0, 1, n); a = np.pi*u; V, N_, U = [], [], []
    for j in range(m):
        v = j/(m-1)
        for i in range(n):
            c, s = np.cos(a[i]), np.sin(a[i]); e = max(s, 1e-3)**.62
            if not done: # a round sheet laid double, its two edges a little apart
                x, y, z = [(-c, .05*e*np.sin(np.pi*q)**.8*(1 if q > .5 else 1)+(.012 if q in (0, 1) else 0)*e, (1-2*q)*.0) for q in (v,)][0]; f = abs(v-.5)*2; r = .165; x = -c*r*(1-.08*(1-f)); y = (.012+.058*np.sin(min(1, (1-f)*1.6)*np.pi/2))*e*(1-.25*f)+(.020*f**6)*e; z = (s*r*.92)*(f) if v < .5 else (s*r*.92)*f; y += .004+(.034*f**3*e if v > .5 else 0); z -= .055
            else: # plump, the edge stands up in pleats
                f = v; r = .150; px = -c*r; w_ = e; pl = .5+.5*np.cos(u[i]*TAU*7); z0_ = .072*w_; q = v*np.pi
                if v < .62: k = v/.62*np.pi/2; z = z0_*np.cos(k)*1.05; y = .078*w_*np.sin(k)
                elif v < .80: k = (v-.62)/.18; z = -.004-.010*k*pl; y = (.078+.040*k+.006*pl*k)*w_
                else: k = (v-.80)/.20; z = -.012-.050*np.sin(k*np.pi/2)*w_; y = (.118*(1-k)+.006*pl*(1-k))*w_
                x, z = px*(1-.10*(v > .62)*(v < .8)), z-.0
            V.append((x, y, z)); U.append((u[i], v))
    V = np.array(V); G = V.reshape(m, n, 3); du, dv = np.gradient(G, axis=1), np.gradient(G, axis=0); N_ = np.cross(du, dv).reshape(-1, 3); N_ *= np.sign(N_[:, 1:2]+.35*np.sign(V[:, 2:]-.0)*0+1e-6); F_ = [t_ for j in range(m-1) for i in range(n-1) for t_ in ([j*n+i, (j+1)*n+i, j*n+i+1], [j*n+i+1, (j+1)*n+i, (j+1)*n+i+1])]; return V, N_, np.array(U), F_
for k in (0, 1): V, N_, U, F_ = fold(k); own('fold%d' % k).add(V, N_, uvs('dough', U[:, 0], U[:, 1]), F_, (SATIN, .55), 1.06)
heap(own('fill'), (0, .012, .0), .075, .045, 'stir', 9, 9, 2, k=(GLAZE, .4)); dumpling(own('small'), (0, 0, 0), 0, 1.15, 9); basket(own('basket'), (0, 0, 0), .24, .10, 16); lathe(own('basket'), [(.235, .10), (.225, .10), (.222, .03), (0, .03)], 16, 'lid', (SATIN, .2), plan=.5, tint=.95); lid(own('lid'), (0, 0, 0), .24, 16); dish(own('dish'), (0, 0, 0), 'stir', 1.15)

# ------------------------------------------------------------------ the light: Cycles works it out for every point (a tiny triangle just off it) and for the floor
import bpy
from scipy.ndimage import gaussian_filter, zoom
D = {k: q.done() for k, q in piles.items()}; SHAPES = ['room', 'move', 'herbs', 'glass']; NAIVE = T.paint(); small = np.stack([gaussian_filter(NAIVE[..., i], 7) for i in range(3)], -1)
if 'count' in sys.argv: # how many triangles each line makes, the most first
    print({k: len(d['F']) for k, d in D.items()}, 'together', sum(len(D[k]['F']) for k in SHAPES)); src = open(__file__).read().split('\n'); [print(v, *k, src[k[1]-1].strip()[:90]) for k, v in sorted(Pile.count.items(), key=lambda q: -q[1])[:80]]; sys.exit()
albedo = lambda U: small[np.clip((U[:, 1]*T.H).astype(int), 0, T.H-1), np.clip((U[:, 0]*T.W).astype(int), 0, T.W-1)]**2.2*.85
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = 24 if QUICK else 160; cy.max_bounces = 5; cy.diffuse_bounces = 4; cy.glossy_bounces = 0; cy.transmission_bounces = 0; cy.sample_clamp_indirect = 4; cy.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
up_ = lambda V: np.c_[V[:, 0], -V[:, 2], V[:, 1]]                 # y up -> z up
def mesh(n, V, F_, mat=None): m = bpy.data.meshes.new(n); m.from_pydata(up_(np.asarray(V, float)).tolist(), [], np.asarray(F_).tolist()); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); (m.materials.append(mat) if mat else None); return o
def matter(n, vert=None, col=(.6, .5, .4), give=0): # a plain matt material, its colour from the points
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    if give: e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = give; t.links.new(e.outputs[0], o.inputs[0]); return m
    b = t.nodes.new('ShaderNodeBsdfDiffuse'); t.links.new(b.outputs[0], o.inputs[0])
    if vert: a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = vert; t.links.new(a.outputs[0], b.inputs[0])
    else: b.inputs[0].default_value = (*col, 1)
    return m
M0 = matter('paint', 'alb')
for k in ('room', 'move', 'herbs'):
    d = D[k]; F_ = d['F']; leaf = (d['K'][F_[:, 0]]//16 == LEAF) | (k == 'move')*(np.isin(d['G'][F_[:, 0]], [i for i, q in enumerate(PIV) if q[3] <= -3])); F_ = F_[~leaf]; o = mesh(k, d['V'], F_, M0); a = o.data.attributes.new('alb', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(albedo(d['U'])*d['T'], 0, .9), np.ones(len(d['V']))].astype('f4').ravel())
mesh('lawn', [(-60, -.01, 60), (30, -.01, 60), (30, -.01, 2.05), (-60, -.01, 2.05)], [[0, 1, 2, 3]], matter('grass', col=(.22, .36, .10))); W_ = matter('beyond', col=(.62, .50, .36)); XB, XC = X1+.13, X1+5
mesh('bar', [(XB, F, -5.6), (XC, F, -5.6), (XC, F, 2), (XB, F, 2), (XB, C, -5.6), (XC, C, -5.6), (XC, C, 2), (XB, C, 2)], [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3]], W_); mesh('roof', [(X0-.4, C+.02, Z0-.4), (XC, C+.02, Z0-.4), (XC, C+.02, Z1+.75), (X0-.4, C+.02, Z1+.75)], [[0, 1, 2, 3]], W_)
mesh('back', [(X0-.05, 0, Z0-.05), (X0-.05, C, Z0-.05), (X0-.05, C, Z1), (X0-.05, 0, Z1), (XC, 0, Z0-.05), (XC, C, Z0-.05)], [[0, 1, 2, 3], [0, 4, 5, 1]], W_)
def lamp(kind, p, col, power, size=.1, to=None, group='day'):
    l = bpy.data.lights.new(kind, kind); l.color = col; l.energy = power; o = bpy.data.objects.new(kind, l); o.location = up_(np.array([p]))[0]; sc.collection.objects.link(o); o['g'] = group
    if kind == 'AREA': l.size = size
    elif kind == 'SUN': l.angle = .03
    else: l.shadow_soft_size = size
    if to is not None: import mathutils; o.rotation_euler = mathutils.Vector(up_(np.array([to], float))[0]).to_track_quat('-Z', 'Y').to_euler()
    return o
lamp('SUN', (0, 9, 0), (1, .86, .64), 5.6, to=(-.30, -.80, -.62)); lamp('AREA', (-20.1, C-.25, -1.6), (.95, .97, 1), 235, 5.5, to=(0, -1, 0)); lamp('AREA', (-20.1, .5, -1.6), (1, .93, .82), 60, 5, to=(0, 1, 0)); lamp('AREA', (X1+1.6, 2.4, -1.4), (1, .93, .82), 60, 1.6, to=(-1, -.2, 0)) # day: the sun through window and door, and a soft room light as in a painting
for x, y, z in LAMPS: lamp('POINT', (x, y-.28, z), (1, .66, .34), 62, .2, group='night'); lamp('POINT', (x, y+.36, z), (1, .66, .34), 10, .1, group='night')
for z in (hz0+.28, mz, hz1-.28): lamp('POINT', (X1-.17, hy1-.28, z), (1, .72, .42), 9, .06, group='night')
lamp('AREA', ((DX0+DX1)/2, DY-.10, Z0+.34), (1, .70, .38), 30, .9, to=(0, -1, 0), group='night'); lamp('AREA', ((DX0+DX1)/2, DY-.10, Z0+.34), (1, .80, .55), 26, .9, to=(0, -1, 0)); [lamp('POINT', (X0+.6, F+2.26, z), (1, .74, .44), 26, .08, group='night') for z in HOODS]; lamp('AREA', (X1+1.6, 2.4, -1.4), (1, .68, .36), 45, 1.6, to=(-1, -.2, 0), group='night')
for i, (x, z) in enumerate(WOKS): lamp('POINT', (x+.05, HT+.34, z), (1, 1, 1), 24 if i in (0, 3) else 12, .16, group='fire'); lamp('POINT', (SX+.12, F+.30, z), (1, 1, 1), 15, .12, group='fire')
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']
# the points: where, which way
GW, GH = (112, 80) if QUICK else (224, 160); gx, gz = np.meshgrid(X0+(np.arange(GW)+.5)/GW*(X1-X0), Z0+(np.arange(GH)+.5)/GH*(Z1-Z0)); FL = np.c_[gx.ravel(), np.full(GW*GH, F+.012), gz.ravel()]
Bs = [D[k]['B'] for k in SHAPES]+[FL]; Ns = [D[k]['N'] for k in SHAPES]+[np.tile([0., 1., 0.], (len(FL), 1))]; B, N = np.concatenate(Bs), np.concatenate(Ns); leaf = np.concatenate([D[k]['K']//16 == LEAF for k in SHAPES]+[np.zeros(len(FL), bool)]); B = B+N*.004
u = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(N, u); r = .004; n = len(B); V = np.stack([B+u*r, B-u*r*.5+v*r*.87, B-u*r*.5-v*r*.87], 1).reshape(-1, 3); O = mesh('dots', V, np.arange(3*n).reshape(n, 3), matter('white', col=(.8, .8, .8)))
O.visible_camera = O.visible_diffuse = O.visible_glossy = O.visible_shadow = O.visible_transmission = False; a = O.data.attributes.new('L', 'FLOAT_COLOR', 'CORNER'); O.data.attributes.active_color = a
for o in sc.objects: o.select_set(o is O)
bpy.context.view_layer.objects.active = O; light = {}
for g in ('day', 'night', 'fire'):
    t0 = time.time()
    for o in sc.objects:
        if o.type == 'LIGHT': o.hide_render = o['g'] != g
    bg.inputs[0].default_value = {'day': (.55, .76, 1, 1), 'night': (.10, .16, .36, 1), 'fire': (0, 0, 0, 1)}[g]; bg.inputs[1].default_value = {'day': 1.5, 'night': .5, 'fire': 0}[g]
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True, margin=0); q = np.empty(3*n*4, 'f4'); O.data.attributes['L'].data.foreach_get('color', q); light[g] = q.reshape(n, 3, 4)[..., :3].mean(1); print(g, 'light', round(time.time()-t0), 's', 'mean', light[g].mean(0).round(3), 'top', np.percentile(light[g], 98, axis=0).round(2), flush=True)


# ------------------------------------------------------------------ out: pack and sheets
root = lambda x, top=2.: np.sqrt(np.clip(x/top, 0, 1)); lights = {}; nf = n-len(FL)
for g in light: a = light[g][nf:].reshape(GH, GW, 3); a = np.stack([gaussian_filter(a[..., i], .8 if QUICK else .7) for i in range(3)], -1); x0, y0, x1, y1 = R[g]; lights[g] = root(np.clip(np.stack([zoom(a[..., i], ((y1-y0)/GH, (x1-x0)/GW), order=1) for i in range(3)], -1), 0, None))
A = T.paint(lights); im = Image.fromarray((A*255+.5).astype('u1'), 'RGBA'); OUT = f'{WEB}/assets/resto_kitchen'; im.save(OUT+'.webp', quality=80, alpha_quality=70, method=6); im.resize((T.W//2, T.H//2), Image.LANCZOS).save(OUT+'_s.webp', quality=84, alpha_quality=70, method=6)
key = np.round(np.c_[B*50, N*1.5]).astype(int); _, inv, cnt = np.unique(key[:nf], axis=0, return_inverse=True, return_counts=True); inv = inv.ravel()   # points at the same place, looking the same way, share their light
for g in light: light[g][:nf] = np.stack([np.bincount(inv, light[g][:nf, c])/cnt for c in range(3)], 1)[inv]
# a point that was measured inside something else (a post, a joint, behind the hood) knows nothing: it takes the light of its neighbours
from scipy.spatial import cKDTree
Vs, Us = np.concatenate([D[k]['V'] for k in SHAPES]), np.concatenate([D[k]['U'] for k in SHAPES]); Nu = N[:nf]/np.maximum(np.linalg.norm(N[:nf], axis=1, keepdims=True), 1e-9)
lum = light['day'][:nf].mean(1)+light['night'][:nf].mean(1); tree = cKDTree(Vs); near = tree.query(Vs, 40)[1]; mid = np.median(lum[near], 1); blind = (lum < .05) | (lum < .22*mid); see = ~blind; good = cKDTree(Vs[see]); gi = np.flatnonzero(see); d_, j = good.query(Vs[blind], 24); j = gi[j]
w = np.exp(-d_/.35)*(np.maximum((Nu[j]*Nu[blind][:, None]).sum(-1), 0)+.02); w /= w.sum(1, keepdims=True)
for g in light: q = light[g][:nf]; q[blind] = (q[j]*w[..., None]).sum(1)*.9
print('healed', int(blind.sum()), 'of', nf)
# large plain faces (plaster, tiles, beams): no squares, the light goes on over the seams
for name, sig in (('plaster', .42), ('tile', .28), ('beam', .5)):
    x0, y0, x1, y1 = R[name]; m = np.flatnonzero((Us[:, 0]*T.W >= x0) & (Us[:, 0]*T.W <= x1) & (Us[:, 1]*T.H >= y0) & (Us[:, 1]*T.H <= y1) & (np.concatenate([np.full(len(D[k]['V']), k == 'room') for k in SHAPES]))); t = cKDTree(np.c_[Vs[m], Nu[m]*3]); new = {g: np.empty((len(m), 3)) for g in light}
    for a, l in enumerate(t.query_ball_point(np.c_[Vs[m], Nu[m]*3], sig*2.4)): l = np.array(l); q = np.exp(-((Vs[m[l]]-Vs[m[a]])**2).sum(1)/(2*sig*sig)); q /= q.sum(); [new[g].__setitem__(a, q@light[g][m[l]]) for g in light]
    for g in light: light[g][m] = new[g]
parts, i = [], 0; BIG, OFF = 4., A3(-20, 0, 0)       # places are kept as small numbers round OFF (pack3d: at most 4)
for k in SHAPES:
    d = D[k]; m = len(d['V']); l = {g: light[g][i:i+m].copy() for g in light}; i += m; t = d['T']
    for g in ('day', 'night'): l[g] = l[g]*t
    fire = l['fire'].mean(1)*t.mean(1); G = d['G']/255; parts.append(dict(name=k, V=(d['V']-OFF)/BIG, N=d['N'], U=d['U'], F=d['F'], C=np.c_[root(l['day']), root(fire)], J=np.c_[np.round(root(l['night'])*255), d['K']].astype('u1'), W=np.c_[G, 1-G, 0*G, 0*G]))
for k in sorted(D):
    if k[:2] != 'p_': continue
    d = D[k]; m = len(d['V']); s = .75+.25*d['N'][:, 1:2]/np.maximum(np.linalg.norm(d['N'], axis=1, keepdims=True), 1e-9); parts.append(dict(name=k, V=d['V']*4, N=d['N'], U=d['U'], F=d['F'], C=np.c_[root(s*d['T']), root(s[:, 0]*.5)], J=np.c_[np.round(root(s*d['T'])*255), d['K']].astype('u1'), W=np.c_[np.zeros(m), np.ones(m), np.zeros((m, 2))]))
pack(parts, dict(size=[T.W, T.H], regions={k: list(R[k]) for k in ('floor', 'day', 'night', 'fire')}, box=[X0, Z0, X1, Z1], off=OFF.tolist(), pivots=[[round(q[0]-OFF[0], 3), *q[1:]] for q in PIV], woks=[[round(x, 3), round(HT, 3), round(z, 3)] for x, z in WOKS], mouths=[[SX, F+.12, round(z, 3)] for _, z in WOKS], steam=STEAM, lamps=[list(q) for q in LAMPS], rack=list(RK), way=way.tolist()), OUT+'.pack')
print({k: len(D[k]['F']) for k in D}, 'together', sum(len(D[k]['F']) for k in SHAPES), 'points', {k: len(D[k]['V']) for k in SHAPES}); print({e: os.path.getsize(OUT+e)//1024 for e in ('.pack', '.webp', '_s.webp')}, 'kB')
