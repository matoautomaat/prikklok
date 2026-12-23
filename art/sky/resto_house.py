"""WOLKENTUIN, the restaurant in real size: the house from outside and the street side.

    <python with bpy numpy scipy pillow> resto_house.py      -> web/sky/assets/resto_house.pack + .webp + _s.webp, resto_far.pack
Every number comes from web/sky/places/resto_plan.js, resto_yard.js and resto_front.js (node reads them). Metres of the site, y up.
body    everything solid, one mesh. Its triangles stand in this order, so resto_house.js can leave out what must not be seen:
        rooms (a painted stand-in behind the glass) | top (roofs) | shell (outer walls) | yard (the rest: always there)
lit     signs, machines, lamps: they glow at night      shiny   cars      leaves   cards with holes, seen from both sides      glass   thin panes
far     house and garden from far away, colours only"""
import os, sys, json, math, subprocess, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from scipy.spatial import cKDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon
from PIL import Image
import resto_house_tex as T
from pack3d import pack
WEB = f'{HERE}/../../web/sky'; DST = f'{WEB}/assets'
P = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"const o = {{}}; for (const f of ['resto_plan', 'resto_yard', 'resto_front']) Object.assign(o, await import('{WEB}/places/' + f + '.js')); console.log(JSON.stringify(o))"], capture_output=True, text=True, check=True).stdout)
SCALE = 12.0; UK = 8.0      # places are packed in steps of 12/8192 m; the picture's U goes round up to 8 times
R = np.random.default_rng(4); TAU = math.pi*2; rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255; unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
V3 = lambda *a: np.array(a, float)
SIZE = dict(slate=(6.4, 1.0), tar=(10, 1.25), sheet=(8.6, 1.4), plaster=(9, .7), plinth=(8, .25), wood=(4, .30), stack=(5.4, .36), beech=(6.4, .9), green=(5.6, .5))   # metres that one round of a row covers

# ------------------------------------------------------------------ the builder
class Mesh:
    def __init__(self): self.sec, self.T = {}, [np.eye(4)]
    def add(self, sec, V, F, U=None, C=None, N=None):
        V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3); n = len(V); t = self.T[-1]
        if N is None: c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], c) for i in range(3)]; N = unit(N)
        U = np.broadcast_to(WHITE, (n, 2)) if U is None else np.asarray(U, float).reshape(-1, 2); C = np.broadcast_to(V3(1, 1, 1) if C is None else np.asarray(C, float), (n, 3))
        l = self.sec.setdefault(sec, dict(V=[], N=[], U=[], C=[], F=[], n=0)); l['F'].append(F+l['n']); l['V'].append(V @ t[:3, :3].T+t[:3, 3]); l['N'].append(unit(np.asarray(N, float) @ t[:3, :3].T)); l['U'].append(U); l['C'].append(C); l['n'] += n
    def get(self, names):
        out, n = [], 0; q = [self.sec[k] for k in names if k in self.sec]; r = dict(V=np.concatenate([v for l in q for v in l['V']]), N=np.concatenate([v for l in q for v in l['N']]), U=np.concatenate([v for l in q for v in l['U']]), C=np.concatenate([v for l in q for v in l['C']]))
        for l in q: out.append(np.concatenate(l['F'])+n); n += l['n']
        r['F'] = np.concatenate(out); r['parts'] = {k: len(f)*3 for k, f in zip([k for k in names if k in self.sec], out)}; return r
M = Mesh()
class at: # everything inside stands there, turned (yaw as in the game: 0 looks to +z)
    def __init__(self, x, y, z, yaw=0, s=1): c, n = math.cos(yaw), math.sin(yaw); self.m = np.array([[c*s, 0, n*s, x], [0, s, 0, y], [-n*s, 0, c*s, z], [0, 0, 0, 1.]])
    def __enter__(self): M.T.append(M.T[-1] @ self.m)
    def __exit__(self, *a): M.T.pop()
def pic(name, a, b, flip=False): x, y, w, h = T.PICS[name]; e = 1.5; return np.stack([(x+e+(1-np.asarray(a, float) if flip else np.asarray(a, float))*(w-2*e))/T.S, (y+e+np.asarray(b, float)*(h-2*e))/T.S], -1)   # b goes down
WHITE = pic('white', .5, .5)
def grid(n, m): i = (np.arange(m)[:, None]*(n+1)+np.arange(n)[None]).ravel(); return np.concatenate([np.stack([i, i+1, i+n+2], 1), np.stack([i, i+n+2, i+n+1], 1)])
def sheet(sec, o, u, v, col=None, tile=None, pict=None, step=1.6, flip=False, shift=0.0):
    """a flat piece: corner o, one side u (to the right), the other v (up), seen from the front. tile: a row that goes round; pict: one picture"""
    o, u, v = (np.asarray(q, float) for q in (o, u, v)); L, K = np.linalg.norm(u), np.linalg.norm(v)
    if L < 1e-4 or K < 1e-4: return
    n = max(1, math.ceil(L/step-1e-6)); s = np.linspace(0, 1, n+1)
    if tile:
        tw, th = SIZE[tile]; y, h = T.ROWS[tile]; e = 1.2; m = 1e-4; k = 0
        while k*th < K-m: # strips, each as high as the row
            a, b = k*th/K, min(1, (k+1)*th/K); S_, Q = np.meshgrid(s, [a, b]); V = o+S_.ravel()[:, None]*u+Q.ravel()[:, None]*v; fr = (Q.ravel()-a)*K/th; U = np.stack([(S_.ravel()*L/tw+shift+k*.37) % 1000, (y+h-e-fr*(h-2*e))/T.S], 1); U[:, 0] -= math.floor(U[:, 0].min()); M.add(sec, V, grid(n, 1), U, col); k += 1
    else:
        m = max(1, math.ceil(K/step-1e-6)); S_, Q = np.meshgrid(s, np.linspace(0, 1, m+1)); M.add(sec, o+S_.ravel()[:, None]*u+Q.ravel()[:, None]*v, grid(n, m), pic(pict, S_.ravel(), 1-Q.ravel(), flip) if pict else None, col)
SIDES = dict(X=((1, 0, 1), (0, 0, -1)), x=((0, 0, 0), (0, 0, 1)), Z=((0, 0, 1), (1, 0, 0)), z=((1, 0, 0), (-1, 0, 0)), Y=((0, 1, 1), (1, 0, 0)), y=((0, 0, 0), (1, 0, 0)))
def box(sec, lo, hi, col='#FFFFFF', tile=None, faces='XxZzYy', picts={}, step=2.5):
    lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float); d = hi-lo; col = rgb(col) if isinstance(col, str) else col
    for f in faces: a, u = (np.array(q, float) for q in SIDES[f]); v = V3(0, 0, -1) if f == 'Y' else V3(0, 0, 1) if f == 'y' else V3(0, 1, 0); p = picts.get(f); sheet(sec, lo+a*d, u*d, v*d, None if p else col, None if f in 'Yy' and tile not in ('sheet', 'green', 'beech', 'wood') else tile, p, step)
def poly(sec, pts, depth, col, back=True, uv=None):
    """a flat figure in x, y, counter-clockwise from the front, thick to -z"""
    p = np.asarray(pts, float); a = np.roll(p, -1, 0); area = (p[:, 0]*a[:, 1]-a[:, 0]*p[:, 1]).sum(); p = p if area > 0 else p[::-1]; n = len(p); F = np.array(tessellate_polygon([[Vector((x, y, 0)) for x, y in p]])).reshape(-1, 3); c = rgb(col) if isinstance(col, str) else col
    q = p[F]; s = (q[:, 1, 0]-q[:, 0, 0])*(q[:, 2, 1]-q[:, 0, 1])-(q[:, 2, 0]-q[:, 0, 0])*(q[:, 1, 1]-q[:, 0, 1]); F[s < 0] = F[s < 0][:, ::-1]; V = np.c_[p, np.zeros(n)]; U = uv(p) if uv else None
    M.add(sec, V, F, U, None if uv else c)
    if depth: # sides, and the back
        b = np.roll(V, -1, 0); d = V3(0, 0, -depth); q = np.stack([V, V+d, b+d, b], 1).reshape(-1, 3); M.add(sec, q, np.concatenate([[[4*i, 4*i+1, 4*i+2], [4*i, 4*i+2, 4*i+3]] for i in range(n)]), None, c*.8)
        if back: M.add(sec, V+d, F[:, ::-1], uv(p*[-1, 1]) if uv else None, None if uv else c)
def tube(sec, pts, r, seg=6, col='#888888', tile=None, caps=True):
    p = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(p),)); d = unit(np.gradient(p, axis=0)); a = unit(np.cross(d, V3(.13, .31, .94) if abs(d[0][1]) > .7 else V3(0, 1, 0))); b = np.cross(d, a); t = np.arange(seg+1)/seg*TAU; N = a[:, None]*np.cos(t)[None, :, None]+b[:, None]*np.sin(t)[None, :, None]; V = p[:, None]+N*r[:, None, None]; U = None; c = rgb(col) if isinstance(col, str) else col
    if tile: y, h = T.ROWS[tile]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; U = np.stack([np.broadcast_to((l/SIZE[tile][0])[:, None], V.shape[:2]), np.broadcast_to((y+2+t/TAU*(h-4))/T.S, V.shape[:2])], -1)
    F = grid(seg, len(p)-1); M.add(sec, V.reshape(-1, 3), F[:, ::-1], U, c if np.ndim(c) == 1 else np.repeat(c, seg+1, 0), N.reshape(-1, 3))
    if caps:
        for i, s in ((0, -1), (-1, 1)):
            if r[i] > .004: k = np.r_[V[i][:seg], [p[i]]]; f = np.array([[seg, j, (j+1) % seg] for j in range(seg)]); M.add(sec, k, f[:, ::-1] if s > 0 else f, None, c if np.ndim(c) == 1 else c[i])
def card(sec, o, u, v, name, col=None, flip=False): sheet(sec, o, u, v, col, None, name, 9, flip)

# ------------------------------------------------------------------ the house
WHITEP, TRIM, PALE = '#E9EFF8', '#E0E7F0', '#D8DFE8'; H = P['HOUSE']; WIN = [(*q, *P['WINDOWS'][k][4:6]) for k, l in P['PANES'].items() for q in l]
def wall(a, b, h, doors=(), blind=.46, pots=True):
    """an outer wall from a to b (seen from outside: from left to right) with the windows of the plan that lie in it"""
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b-a); d = (b-a)/L; yaw = math.atan2(-d[1], d[0]); W = []
    for w in WIN: # windows of this wall, as pieces of its length
        p, q = (np.dot(np.array(w[i:i+2])-a, d) for i in (0, 2)); e = np.array(w[:2])-a; off = abs(d[0]*e[1]-d[1]*e[0]); W += [(*sorted((p, q)), *w[4:6])] if off < .02 and -.01 < min(p, q) and max(p, q) < L+.01 else []
    W.sort(); D = sorted((*sorted(np.dot(np.asarray(q)-a, d) for q in o[:2]), o[2]) for o in doors); lo, hi = W[0][2:] if W else (1, 1); street = bool(D) and L > 15
    with at(a[0], 0, a[1], yaw):
        cut = [0]+[v for o in D for v in o[:2]]+[L]
        for s, e in zip(cut[::2], cut[1::2]): # below the windows: dark plinth, light grey plaster, a white board
            sheet('shell', (s, 0, .035), (e-s, 0, 0), (0, .26, 0), None, 'plinth'); sheet('shell', (s, .26, .035), (e-s, 0, 0), (0, 0, -.035), rgb('#9A9DA3')); x = [w for w in W if s-.01 <= w[0] < e]
            if not x: sheet('shell', (s, .26, 0), (e-s, 0, 0), (0, h-.26, 0), None, 'plaster', step=1.2); continue
            sheet('shell', (s, .26, 0), (e-s, 0, 0), (0, lo-.10-.26, 0), None, 'plaster', step=1.2); box('shell', (s, lo-.10, -.02), (e, lo-.03, .09), TRIM, faces='ZYy'); box('shell', (s, lo-.03, -.02), (e, lo, .045), WHITEP, faces='ZY'); sheet('shell', (s, hi, .01), (e-s, 0, 0), (0, h-hi, 0), rgb(WHITEP)); box('shell', (s, hi, -.02), (e, hi+.05, .035), WHITEP, faces='Zy')
        for s, e, u in D: # over a door, and its frame
            c = '#33241E' if street else TRIM; sheet('shell', (s, u, .0), (e-s, 0, 0), (0, h-u, 0), rgb(WHITEP)); [box('shell', (x-.05, .0, -.12), (x+.05, u+.03, .05), c) for x in (s, e)]; box('shell', (s, u-.02, -.12), (e, u+.07, .05), c); street and box('shell', (s-.12, u+.07, -.02), (e+.12, u+.13, .10), WHITEP)
        edges = sorted([0, L]+[v for w in W for v in w[:2]]+[v for o in D for v in o[:2]]) if W else []
        for s, e in zip(edges[::2], edges[1::2]): # the white posts; what is wider is wall
            if e-s < .02: continue
            if e-s < .5 or D and e-s < 1.2 and s > .3: box('shell', (s, lo, -.09), (e, hi, .03), WHITEP, faces='XxZ'); e-s > .2 and box('shell', (s+.06, lo+.02, .03), (e-.06, hi, .045), TRIM, faces='XxZ')
            else: sheet('shell', (s, lo-.1, 0), (e-s, 0, 0), (0, hi-lo+.1, 0), None, 'plaster', step=1.2)
        for i, (s, e, *_) in enumerate(W):
            for x0, x1, y0, y1, f in ((s, s+.05, lo, hi, 'XZ'), (e-.05, e, lo, hi, 'xZ'), (s, e, lo, lo+.05, 'YZ'), (s, e, hi-.05, hi, 'yZ')): box('shell', (x0, y0, -.07), (x1, y1, -.005), '#EEF3FB', faces=f)
            low = hi-blind*(hi-lo)/1.55-(.03 if i % 3 == 1 else 0); card('shell', (s+.03, low, -.085), (e-s-.06, 0, 0), (0, hi-low, 0), 'blind'); box('shell', (s+.03, low-.02, -.09), (e-.03, low+.005, -.075), '#CDBF9E', faces='Zy')
            sheet('glass', (s+.04, lo+.04, -.04), (e-s-.08, 0, 0), (0, hi-lo-.08, 0), step=9) # the pane: its light is made in glass()
            if pots and (i % 2 == 0 or i % 5 == 3): # orchids on the window board
                x = s+(e-s)*(.35+.3*R.random()); n = 'orchid2' if i % 3 == 0 else 'orchid'; w = .40
                for t in (0, 1.57): c, q = math.cos(t+.35)*w/2, math.sin(t+.35)*w/2; card('leaves', (x-c, lo+.005, -.24-q), (2*c, 0, 2*q), (0, .60, 0), n)
F0, MA, VE, WI, AN = (H[k] for k in ('front', 'main', 'veranda', 'wing', 'annex')); CUT = P['CUT']; DO = P['DOORS']
def house():
    st, ga = DO['street'], DO['garden']; x0, z0, x1, z1, h = F0
    wall((x1, z1), (x1, z0+CUT), h, [((st[0], st[1]), (st[2], st[3]), st[4])]); wall((x1, z0+CUT), (x1-CUT, z0), h); wall((x1-CUT, z0), (x0, z0), h); wall((x0, z1), (x1, z1), h)
    wall((MA[2], MA[1]), (MA[0], MA[1]), MA[4]); wall((MA[0], MA[1]), (MA[0], WI[1]), MA[4]); wall((MA[0], WI[3]), (MA[0], MA[3]), MA[4]); wall((MA[0], MA[3]), (VE[0], MA[3]), MA[4]); wall((VE[0], VE[1]), (VE[0], VE[3]), VE[4], pots=False); wall((VE[0], VE[3]), (VE[2], VE[3]), VE[4], [((ga[0], ga[1]), (ga[2], ga[3]), ga[4])], pots=False); wall((VE[2], VE[3]), (VE[2], z1), VE[4])
    # the front door: dark glass, always open, turned into the house; the garden door the same
    for (x, z, yaw, w) in ((st[0]-.08, st[3]-.06, 3.1416, 1.45), (ga[0]+.06, ga[1]-.08, 1.571, 1.0)): 
        with at(x, 0, z, yaw): box('yard', (0, .16, -.025), (w, 2.66, .025), '#2E1F1A', faces='XxYy'); card('yard', (0, .16, .025), (w, 0, 0), (0, 2.5, 0), 'door'); card('yard', (w, .16, -.025), (-w, 0, 0), (0, 2.5, 0), 'door', flip=True)
    box('yard', (.04, 1.50, st[1]-.32), (.065, 1.80, st[1]-.08), '#CFE4EF', faces='XZzYy'); box('yard', (.065, 1.70, st[1]-.29), (.067, 1.76, st[1]-.11), '#3F7FA8', faces='X'); box('yard', (.04, 1.36, st[1]-.44), (.13, 1.62, st[1]-.34), '#F2F3F1', faces='XZzYy') # the small notice beside it
    box('yard', (x1-.12, .0, st[1]), (x1+.02, .15, st[3]), '#8E8F92', faces='XY')
    # the painted stand-in behind the glass
    for o, u in (((x0+.25, 0, z1-.2), (0, 0, z0-z1+.4)), ((VE[0]+.2, 0, VE[1]+.5), (VE[2]-VE[0]-.3, 0, 0))): n = max(1, round(np.linalg.norm(u)/9)); [card('rooms', np.array(o)+np.array(u)*i/n+[0, .15, 0], np.array(u)/n, (0, P['CEIL']-.15, 0), 'room') for i in range(n)]
    for a, b, c, d in ((x0+.1, z0+.1, x1-.1, z1-.1), (VE[0]+.1, VE[1]+.4, VE[2], VE[3]-.1)): sheet('rooms', (a, .15, d), (c-a, 0, 0), (0, 0, b-d), rgb('#6B5B50')); sheet('rooms', (a, P['CEIL'], b), (c-a, 0, 0), (0, 0, d-b), rgb('#CFC8BE'))
    # wall lamps between the windows
    for x, y, z, yaw in P['LAMPS']:
        with at(x, y, z, yaw): box('yard', (-.045, -.15, .03), (.045, .15, .12), '#A9AEB4', faces='XxZYy'); box('lit', (-.04, .15, .035), (.04, .165, .115), '#FFE2A6', faces='XxZzY'); box('lit', (-.04, -.165, .035), (.04, -.15, .115), '#FFE2A6', faces='XxZzy')
    with at(MA[2], 0, MA[1], math.pi): # the north wall of the house: two windows, a side door
        for x in (1.8, 9.0): box('shell', (x, 1.35, 0), (x+1.7, 2.75, .05), WHITEP, faces='XxZYy'); [box('shell', (x+q, 1.44, .05), (x+q+.72, 2.66, .055), '#66808F', faces='Z') for q in (.09, .89)]; box('shell', (x-.06, 1.27, 0), (x+1.76, 1.35, .12), TRIM, faces='XxZYy')
        box('shell', (5.6, .0, 0), (6.8, 2.6, .06), WHITEP, faces='XxZY'); box('shell', (5.7, .1, .06), (6.7, 2.5, .065), '#8B9AA0', faces='Z'); tube('shell', [(12.9, 0, .09), (12.9, 3.6, .09)], .045, 8, '#C3C8CB'); box('lit', (6.1, 2.78, 0), (6.3, 2.92, .1), '#FFE2A6')
    wing(); roofs()
def wing(): # kitchen and stores. Where the kitchen is you walk in: a hole for its back door and for the window over the herb garden (their frames and glass belong to the kitchen)
    B, K = DO['back'], P['WINDOWS'].get('herb'); holes = [(B[0], B[2], 0, B[4])]+([(K[0], K[2], K[4], K[5])] if K else [])
    for x0, z0, x1, z1, h in (WI, AN):
        for side, (a, b) in enumerate((((x0, z1), (x1, z1)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1)), ((x1, z1), (x1, z0)))):
            if h == WI[4] and x0 == WI[0] and side == 3: continue                # the wing goes on into the house
            L = math.dist(a, b); d = (np.array(b)-a)/L; yaw = math.atan2(-d[1], d[0]); O = [(p-x0, q-x0, l, u) for p, q, l, u in holes] if side == 0 and x0 == WI[0] else []; tint = rgb('#F4F0E8')
            with at(a[0], 0, a[1], yaw):
                X = sorted({0, L, *(v for o in O for v in o[:2])})
                for s, e in zip(X, X[1:]):
                    q = [o for o in O if o[0] <= s+.01 and o[1] >= e-.01]; lo, up = (q[0][2], q[0][3]) if q else (0, 0)
                    if not q or lo > .3: sheet('shell', (s, 0, .02), (e-s, 0, 0), (0, .3, 0), None, 'plinth')
                    if q: lo and sheet('shell', (s, .3, 0), (e-s, 0, 0), (0, lo-.3, 0), tint, 'plaster', step=2); sheet('shell', (s, up, 0), (e-s, 0, 0), (0, h-up, 0), tint, 'plaster', step=2)
                    else: sheet('shell', (s, .3, 0), (e-s, 0, 0), (0, h-.3, 0), tint, 'plaster', step=2)
                for i in range(int(L/3.7)): # windows that are only painted, a door
                    x = 1.1+i*3.7
                    if any(x < o[1]+.3 and x+1.4 > o[0]-.3 for o in O): continue
                    if i == 1 and side < 2: box('shell', (x, 0, 0), (x+1.1, 2.5, .05), '#C9CED2', faces='XxZY'); box('shell', (x+.09, .1, .05), (x+1.01, 2.4, .055), '#AEB6BC', faces='Z')
                    else: box('shell', (x, 1.45, 0), (x+1.4, 2.65, .05), WHITEP, faces='XxZYy'); box('shell', (x+.08, 1.53, .05), (x+.66, 2.57, .052), '#6E8796', faces='Z'); box('shell', (x+.74, 1.53, .05), (x+1.32, 2.57, .052), '#7C96A4', faces='Z'); box('shell', (x-.05, 1.38, 0), (x+1.45, 1.45, .10), TRIM, faces='XxZYy')
    x0, z0, x1, z1, h = WI; box('top', (x0-.1, h, z0-.1), (x1, h+.16, z1+.1), '#59606B', faces='XxZzy'); sheet('top', (x0-.1, h+.16, z1+.1), (x1-x0+.1, 0, 0), (0, 0, z0-z1-.2), rgb('#6E7682')); [box('top', (x, h+.16, z0), (x+.05, h+.2, z1), '#7E8794', faces='XxY') for x in np.arange(x0+1, x1, 1.6)]
    for u0, w0, u1, w1, n in ((x1-6.6, z0+.3, x1-1.4, z0+3.9, 3), (x1-14.5, z0+.4, x1-8.2, z0+2.0, 4)): # the glass roofs with white bars over the kitchen
        y = h+.16; box('top', (u0, y, w0), (u1, y+.42, w1), WHITEP, faces='XxZz'); sheet('top', (u0+.06, y+.42, w1-.06), (u1-u0-.12, 0, 0), (0, 0, w0-w1+.12), rgb('#A9C0CC')); [box('top', (v-.05, y+.42, w0), (v+.05, y+.48, w1), WHITEP, faces='XxY') for v in np.linspace(u0+.05, u1-.05, n+1)]; [box('top', (u0, y+.42, v-.05), (u1, y+.48, v+.05), WHITEP, faces='ZzY') for v in (w0+.05, (w0+w1)/2, w1-.05)]
    x, z = x0+8.5, z1-1.5; tube('top', [(x, h, z), (x, h+1.4, z)], .24, 10, '#AEB5BB'); tube('top', [(x, h+1.4, z), (x, h+1.58, z)], .34, 10, '#9AA1A8'); box('top', (x-4, h+.1, z-.5), (x-2.8, h+.9, z+.5), '#B9BFC4')
    x0, z0, x1, z1, h = AN; box('top', (x0-.1, h, z0-.1), (x1+.1, h+.2, z1+.1), '#F1EFE8', faces='XxZzYy'); box('shell', (x0+.4, 0, z1), (x1-.2, WI[4]-.25, WI[1]), '#8C9299', faces='XxY')   # between the two a low flat roof
    [box('yard', (-29.2+i*1.1, 0, z0-1.05), (-28.3+i*1.1, 1.15, z0-.25), c) for i, c in enumerate(('#4C5B4A', '#3F4A58', '#4C5B4A'))]; [box('yard', (-29.24+i*1.1, 1.15, z0-1.1), (-28.26+i*1.1, 1.22, z0-.2), '#2F3640') for i in range(3)]
RIDGE, EAVE = tuple(P['RIDGE']), tuple(P['EAVE']); DORM = (MA[3]-2.35, -1.95, MA[1]+3.35); DY, DS = (5.15, 7.4), 1.18 # where the dormers stand, how high, how much bigger than the first ones
lean = (RIDGE[1]-EAVE[1])/(EAVE[0]-RIDGE[0]); on = lambda y: EAVE[0]-(y-EAVE[1])/lean  # x of the front slope at a height
def roofs():
    x0, z0, x1, z1, h = F0; e = x1+.30; y0, y1 = h, h+.26
    # the front room: light sheets with waves; the dark wavy edge is what you see from the car park
    sheet('top', (e, y0+.03, z1+.12), (0, 0, z0-z1-.24), (x0-e, y1-y0, 0), rgb('#F6F2EA'), 'sheet', step=2.2)
    n = 112; z = np.linspace(z1+.13, z0-.13, n*4+1); w = y0+.040*np.cos(np.arange(n*4+1)*math.pi/2)
    V = np.stack([np.stack([np.full_like(z, e+.03), w-.02, z], 1), np.stack([np.full_like(z, e+.03), w+.035, z], 1), np.stack([np.full_like(z, e-.4), w+.05, z], 1)]); q = len(z); F = lambda a, b: np.concatenate([[[a*q+i, a*q+i+1, b*q+i+1], [a*q+i, b*q+i+1, b*q+i]] for i in range(q-1)]); M.add('top', V[:2].reshape(-1, 3), F(0, 1), None, rgb('#474A50')); M.add('top', V[1:].reshape(-1, 3), F(0, 1), None, rgb('#8E8D88'))
    box('top', (x1-.02, h-.20, z0+CUT), (x1+.06, h-.02, z1+.1), WHITEP, faces='XZz'); sheet('top', (x1, h-.10, z0-.1), (e-x1, 0, 0), (0, 0, z1-z0+.2), rgb('#D9DCDE')) # white board, under the edge
    g = [(e+.0, h-.03), (e-.005, h-.12), (e+.05, h-.165), (e+.11, h-.155), (e+.145, h-.03)]; V = np.array([[(x, y, zz) for x, y in g] for zz in (z1+.13, z0-.13)]); k = len(g) # the gutter
    for i in range(k-1): a, b, c, d = V[0][i], V[1][i], V[1][i+1], V[0][i+1]; M.add('top', [a, b, c, d, a, d, c, b], [[0, 1, 2], [0, 2, 3], [4, 5, 6], [4, 6, 7]], None, rgb('#B4BCC2'), None)
    for zz in np.arange(z1-.1, z0, -.82): box('top', (e-.01, h-.175, zz-.02), (e+.155, h-.025, zz+.02), '#98A0A6', faces='XZzy')
    for zz in (z1+.13, z0-.15): box('top', (e-.01, h-.16, zz), (e+.145, h-.03, zz+.02), '#B4BABD', faces='XxZz')
    tube('shell', [(x1+.09, 0, z1-.06), (x1+.09, h-.34, z1-.06), (e+.06, h-.15, z1-.06)], .045, 8, '#C3C8CB')
    [sheet('top', (e, y0-.05, zz), (x0-e, 0, 0), (0, .06, 0), rgb('#8D8F93')) if zz < 0 else sheet('top', (x0, y0-.05, zz), (e-x0, 0, 0), (0, .06, 0), rgb('#8D8F93')) for zz in (z0-.12, z1+.12)]; [M.add('top', [(e, y0, zz), (x0, y0, zz), (x0, y1, zz)] if zz < 0 else [(x0, y0, zz), (e, y0, zz), (x0, y1, zz)], [[0, 1, 2]], None, rgb('#B9BCBE')) for zz in (z0-.12, z1+.12)]
    # the great slate roof; its ridge is a little shorter than its foot
    a, b, i = MA[1]-.22, MA[3]+.22, .42; rx, ry = RIDGE; bx = 2*rx-EAVE[0]
    box('top', (bx-.03, MA[4]-.05, a), (bx+.03, EAVE[1]+.06, b), WHITEP, faces='xXyYzZ'); box('top', (bx, MA[4]-.02, a+.01), (MA[0]+.02, EAVE[1]-.01, b-.01), rgb('#D9DCDE'), faces='yzZ') # the back: a white board, closed below, else you see the sky under the roof
    for x, s in ((EAVE[0], 1), (bx, -1)): # strips, each a little shorter than the one below
        L = math.hypot(ry-EAVE[1], rx-EAVE[0]); th = SIZE['slate'][1]; n = math.ceil(L/th); yy, hh = T.ROWS['slate']
        for k in range(n):
            t0, t1 = k*th/L, min(1, (k+1)*th/L); fr = (t1-t0)*L/th; m = 11; Z = lambda t: np.linspace(b-i*t, a+i*t, m)[::s]; X = lambda t: x+(rx-x)*t; Y = lambda t: EAVE[1]+(ry-EAVE[1])*t
            V = np.r_[np.stack([np.full(m, X(t0)), np.full(m, Y(t0)), Z(t0)], 1), np.stack([np.full(m, X(t1)), np.full(m, Y(t1)), Z(t1)], 1)]; u = np.r_[(b-Z(t0))/SIZE['slate'][0], (b-Z(t1))/SIZE['slate'][0]]*s; u -= math.floor(u.min()); M.add('top', V, grid(m-1, 1), np.stack([u, np.r_[np.full(m, (yy+hh-1.5)/T.S), np.full(m, (yy+hh-1.5-fr*(hh-3))/T.S)]], 1), V3(1, 1, 1))
        d = unit(V3(rx-x, ry-EAVE[1], 0)); o = V3(-d[1], d[0], 0)*(1 if s < 0 else -1)
        for zz, q in ((b, -1), (a, 1)): A, B = V3(x, EAVE[1], zz), V3(rx, ry, zz+q*i); w = V3(0, 0, .09*-q); p = [A, B, B-[0, .16, 0], A-[0, .16, 0]]; p = [v+w*.6 for v in p]; M.add('top', p, [[0, 1, 2], [0, 2, 3]] if (s > 0) == (q > 0) else [[0, 2, 1], [0, 3, 2]], None, rgb('#4B4F57')); p = [A+w*.6, B+w*.6, B-w*.5+[0, .035, 0], A-w*.5+[0, .035, 0]]; M.add('top', p, [[0, 1, 2], [0, 2, 3]] if (s > 0) != (q > 0) else [[0, 2, 1], [0, 3, 2]], None, rgb('#5A5F67'))
    tube('top', [(rx, ry-.02, b-i+.05), (rx, ry-.02, a+i-.05)], .085, 6, '#5E636C')
    for zz, q in ((b-.1, 1), (a+.1, -1)): # the two ends, hung with slates
        L = EAVE[0]-bx; k = 0
        while k < ry-EAVE[1]-.05:
            t0, t1 = k/(ry-EAVE[1]), min(1, (k+1)/(ry-EAVE[1])); f = lambda t: (rx-(1-t)*L/2, rx+(1-t)*L/2); (l0, r0), (l1, r1) = f(t0), f(t1); yy, hh = T.ROWS['slate']; Zz = lambda t: zz-q*i*t; p = [(l0, EAVE[1]+k, Zz(t0)), (r0, EAVE[1]+k, Zz(t0)), (r1, EAVE[1]+(ry-EAVE[1])*t1, Zz(t1)), (l1, EAVE[1]+(ry-EAVE[1])*t1, Zz(t1))]; u = np.array([v[0] for v in p])/6.4; u -= math.floor(u.min()); v = [(yy+hh-2)/T.S]*2+[(yy+hh-2-(t1-t0)*(ry-EAVE[1])*(hh-4))/T.S]*2
            M.add('top', p, [[0, 1, 2], [0, 2, 3]] if q > 0 else [[0, 2, 1], [0, 3, 2]], np.stack([u, v], 1), V3(.94, .94, .96)); k += 1
        box('top', (bx, MA[4]-.02, zz-.03), (EAVE[0], EAVE[1]+.02, zz+.03), WHITEP, faces='XxZzy')
    for back in (0, 1): # dormers with roller shutters, roof windows above them
        for j, zc in enumerate(DORM):
            with (at(2*rx, 0, 2*zc, math.pi) if back else at(0, 0, 0)):
                y0, y1, w = *DY, 1.02*DS; xf = on(y0)+.10; xb = on(y1)
                for s in (-1, 1): z = zc+s*w; p = [(xf-.06, y0-.05, z), (xf-.06, y1, z), (xb-.1, y1, z)]; M.add('top', p, [[0, 1, 2]] if s < 0 else [[0, 2, 1]], np.stack([np.array([.1, .1, .35]), np.array([(T.ROWS['slate'][0]+q)/T.S for q in (250, 6, 6)])], 1), V3(.86, .86, .9))
                box('top', (xb-.3, y1, zc-w-.10), (xf+.10, y1+.09, zc+w+.10), '#3E424A', faces='XZzYy'); box('top', (xf-.1, y1-.20, zc-w-.02), (xf+.06, y1, zc+w+.02), WHITEP, faces='XZz')
                with at(xf, y0, zc, 1.5708, DS): # its front: the case of the shutter, the shutter, below it the window
                    w = 1.02; hh = (y1-y0-.20)/DS; box('top', (-w, -.06, -.12), (w, .05, .05), WHITEP); [box('top', (s*w-.06, .0, -.1), (s*w+.06, hh, .03), WHITEP, faces='XxZ') for s in (-1, 1)]; box('top', (-.05, .05, -.1), (.05, hh, -.01), WHITEP, faces='XxZ'); down = (0.0, .42, .30)[j]*hh
                    if down: [(box('top', (x-.38, .1, -.05), (x+.38, down+.1, -.04), '#8FA9B8' if s > 0 else '#7D98A8', faces='Z'), box('top', (x-.44, .05, -.045), (x-.38, down+.1, -.02), WHITEP, faces='XxZ'), box('top', (x+.38, .05, -.045), (x+.44, down+.1, -.02), WHITEP, faces='XxZ'), box('top', (x-.44, .05, -.045), (x+.44, .12, -.02), WHITEP, faces='ZY')) for s, x in ((-1, -.49), (1, .49))]
                    card('top', (-w+.06, down+.05, 0), (2*w-.12, 0, 0), (0, hh-down-.05, 0), 'shutter'); box('top', (-w+.06, down+.03, -.02), (w-.06, down+.07, .012), '#D9DCDD', faces='ZYy')
                # the roof window: brown frame, light pane; the first two stand open
                ya = 8.75; tilt = (.42, .30, 0)[j]; d = unit(V3(RIDGE[0]-EAVE[0], RIDGE[1]-EAVE[1], 0)); n = V3(d[1], -d[0], 0); A = V3(on(ya), ya, zc); up = d*1.05; W = V3(0, 0, -.62)
                def slab(o, u, v, t, col): # a flat box on the slope
                    q = [o, o+u, o+u+v, o+v]; k = [v_+n*t for v_ in q]; M.add('top', k, [[0, 1, 2], [0, 2, 3]], None, rgb(col)); [M.add('top', [q[i_], q[(i_+1) % 4], k[(i_+1) % 4], k[i_]], [[0, 1, 2], [0, 2, 3]], None, rgb(col)*.8) for i_ in range(4)]
                slab(A-W, 2*W, up, .06, '#3B322E'); slab(A-W*.86+d*.07, 2*W*.86, up*.84, .065, '#1D1B1C' if tilt else '#C9D6DC')
                if tilt: c, s = math.cos(tilt), math.sin(tilt); hinge = A+up*.93+n*.07; dv = -(d*c-n*s)*.98; q = [hinge+dv-W*.92, hinge+dv+W*.92, hinge+W*.92, hinge-W*.92]; M.add('top', q, [[0, 1, 2], [0, 2, 3]], None, rgb('#4A3D36')); M.add('top', q, [[0, 2, 1], [0, 3, 2]], None, rgb('#5B4A40')); m = [v+n*.012*c+(np.mean(q, 0)-v)*.16 for v in q]; M.add('top', m, [[0, 1, 2], [0, 2, 3]], None, rgb('#B7C7CE'))
    # the veranda: glass between white bars
    x0, z0, x1, z1, h = VE; ya, yb = h+.56, h+.06; zb = z1+.25; sheet('top', (x0-.15, yb, zb), (x1-x0+.15, 0, 0), (0, ya-yb, z0-zb), rgb('#8FA6B4')); s = (ya-yb)/(z0-zb)
    for x in np.linspace(x0-.12, x1-.05, 11): M.add('top', [(x-.04, yb+.0, zb), (x+.04, yb, zb), (x+.04, ya+.05, z0), (x-.04, ya+.05, z0), (x-.04, yb+.05, zb), (x+.04, yb+.05, zb)], [[4, 5, 2], [4, 2, 3], [0, 1, 5], [0, 5, 4]], None, rgb(WHITEP))
    for t in (.25, .5, .75): z = zb+(z0-zb)*t; y = yb+(ya-yb)*t; box('top', (x0-.12, y, z-.03), (x1, y+.045, z+.03), WHITEP, faces='ZzY')
    box('top', (x0-.18, yb-.16, zb-.06), (x1, yb+.03, zb+.05), WHITEP, faces='xZzYy'); M.add('top', [(x0-.1, VE[4]-.02, z0), (x0-.1, VE[4]-.02, zb), (x0-.1, yb, zb), (x0-.1, ya, z0)], [[0, 1, 2], [0, 2, 3]], None, rgb(PALE)); M.add('top', [(x1, VE[4], zb), (x1, VE[4], z0), (x1, ya, z0), (x1, yb, zb)], [[0, 1, 2], [0, 2, 3]], None, rgb(PALE)); sheet('top', (x0-.1, VE[4], z1-.05), (x1-x0+.1, 0, 0), (0, 0, .3), rgb('#D9DCDE'))

# ------------------------------------------------------------------ signs
def signs():
    L = P['LETTERS']; pol, w = T.word("CHEN'S GARDEN", (0, 7), .76); k = L['wide']/w; hgt = L['high']; tl = .20
    with at(L['x'], L['y'], L['z'], 1.5708): # letters on their frame, read from the car park
        for g in pol: poly('top', [((a-w/2)*k, b*hgt+(a/w)*tl) for a, b in g], .10, '#0F7F54')
        for y in (.03, .42): tube('top', [(-L['knots']-.05, y, -.16), (L['knots']+.05, y+tl, -.16)], .024, 5, '#C9CED1')
        for x in np.linspace(-L['knots']+.05, L['knots']-.05, 6): t = tl*(x/L['knots']+1)/2; tube('top', [(x, -.82, -.16), (x, .50+t, -.16)], .022, 5, '#C2C7CB'); tube('top', [(x, .36+t, -.16), (x, -.72, -1.0)], .018, 5, '#B4BABE')
        for s in (-1, 1): x = s*L['knots']; card('knots', (x-.50, -.42+tl/2*(1+s), -.06), (1.0, 0, 0), (0, 1.60, 0), 'knot'); card('knots', (x+.50, -.42+tl/2*(1+s), -.09), (-1.0, 0, 0), (0, 1.60, 0), 'knot', flip=True)
    # the tower on the south side
    x, z, _ = P['SIGNS']['tower']
    with at(x, 0, z, math.pi):
        W, a, b = 1.18, 1.35, 4.02; [box('high', (s*(W-.1)-.07, 0, -.15), (s*(W-.1)+.07, 1.5, .0), '#8D949A') for s in (-1, 1)]; box('lit', (-W, a, -.17), (W, b, .0), '#EFEDE7', picts=dict(Z='tower', z='tower'))
        t = [(-W-.02, b-.02), (W+.02, b-.02), (W+.12, b+.08), (W+.55, b+.34), (W+.36, b+.40), (W-.22, b+.62), (W-.34, b+.66), (W-.34, b+.84), (W-.56, b+.80), (W-.60, b+.70), (-W+.60, b+.70), (-W+.56, b+.80), (-W+.34, b+.84), (-W+.34, b+.66), (-W+.22, b+.62), (-W-.36, b+.40), (-W-.55, b+.34), (-W-.12, b+.08)]
        uv = lambda p: pic('pagoda', np.clip(p[:, 0]/3.46+.5, 0, 1), np.clip(1-(p[:, 1]-b+.10)/.94, 0, 1))
        with at(0, 0, .05): poly('lit', t, .27, '#13714B', uv=uv)
    # the shelter with the two machines
    x, z, _ = P['SIGNS']['machines']; K = '#2A2F38'
    with at(x, 0, z, math.pi):
        W, D, Ht = 1.42, .52, 2.25; box('yard', (-W-.05, 0, -D), (W+.05, .10, D+.12), '#B5B3AD'); [box('yard', (s*W-.05, .1, -D), (s*W+.05, Ht, D), K) for s in (-1, 1)]; box('yard', (-.44, .1, -D), (-.34, Ht, D), K); box('yard', (-W, .1, -D), (W, Ht, -D+.05), K, faces='Zz')
        V = [(-W-.12, Ht, -D-.05), (W+.12, Ht, -D-.05), (W+.12, Ht+.14, D+.42), (-W-.12, Ht+.14, D+.42)]; U_ = [np.array(v)+[0, .09, 0] for v in V]; M.add('yard', U_, [[0, 2, 1], [0, 3, 2]], None, rgb('#3A404B')); M.add('yard', V, [[0, 1, 2], [0, 2, 3]], None, rgb('#343A44')); [M.add('yard', [V[i], V[(i+1) % 4], U_[(i+1) % 4], U_[i]], [[0, 2, 1], [0, 3, 2]], None, rgb(K)) for i in range(4)]
        for u0, u1, n in ((-W+.05, -.44, 'mach1'), (-.34, W-.05, 'mach2')): card('lit', (u0, .1, D-.10), (u1-u0, 0, 0), (0, 2.02, 0), n); box('yard', (u0, 2.12, D-.14), (u1, Ht+.1, D-.10), K, faces='Z'); box('yard', (u0, .1, D-.10), (u1, .16, D-.04), '#464D59', faces='ZY') # drinks on the left, narrow; warm meals on the right
        # CHINEES 2 GO AUTOMAAT with the noodle box
        with at(0, Ht+.17, D+.22): 
            box('lit', (-1.18, 0, -.10), (1.18, .92, 0), '#0F7A56', picts=dict(Z='auto')); [tube('yard', [(v, -.1, -.12), (v, .7, -.12)], .02, 5, K) for v in (-.9, .9)]; r = .46; cx, cy = -.18, 1.16
            fl = [(cx+math.cos(q)*r*(1.0+.10*math.cos(q*8)), cy+math.sin(q)*r*(1.0+.10*math.cos(q*8))) for q in np.linspace(0, TAU, 41)[:-1]]
            with at(0, 0, -.12): poly('lit', fl, .10, '#8E1F3A', uv=lambda p: pic('noodle', (p[:, 0]-cx)/1.08+.5, .5-(p[:, 1]-cy)/1.30-.0))
    with at(x-2.05, 0, z-1.5): tube('yard', [(0, 0, 0), (0, .05, 0), (0, .95, 0)], [.40, .37, .35], 16, '#FFFFFF', 'wood', False); tt = np.arange(16)/16*TAU; M.add('yard', np.r_[np.stack([np.cos(tt)*.35, np.full(16, .95), np.sin(tt)*.35], 1), [[0, .95, 0]]], [[16, (i+1) % 16, i] for i in range(16)], pic('ring', np.r_[np.cos(tt)*.48+.5, .5], np.r_[np.sin(tt)*.48+.5, .5]))
    for x, z, yaw in P['SIGNS']['boards']: # GROOT TERRAS EN SPEELTUIN
        with at(x, 0, z, yaw): box('yard', (-1.0, .12, -.05), (1.0, 1.46, .0), '#4FA63C', picts=dict(Z='board', z='board')); [box('yard', (s*.8-.03, 0, -.09), (s*.8+.03, 1.3, -.05), '#7D848A') for s in (-1, 1)]
    # the old sign over the beech hedge
    x, z, _ = P['SIGNS']['old']
    with at(x, 0, z, 0):
        [tube('yard', [(s*.45, 0, -.06), (s*.45, 3.0, -.06)], .05, 6, '#8B8F92') for s in (-1, 1)]; box('lit', (-.78, 2.72, -.16), (.78, 4.55, .10), '#D4823C', faces='XxzYy'); box('lit', (-.80, 2.70, .10), (-.66, 4.6, .13), '#DB9146'); box('lit', (.66, 2.70, .10), (.80, 4.6, .13), '#DB9146'); card('lit', (-.66, 2.72, .112), (1.32, 0, 0), (0, 1.86, 0), 'old'); card('lit', (.66, 2.72, -.165), (-1.32, 0, 0), (0, 1.80, 0), 'old') # both sides: you come over the bridge behind it
        poly('lit', [(-1.02, 4.52), (1.02, 4.52), (.80, 5.26), (-.80, 5.26)], .30, '#B9483B'); [sheet('lit', (q*(-.72+.02*i), 4.93-.34*i, .012 if q > 0 else -.312), (q*1.44, 0, 0), (0, .28, 0), None, None, None, 9) or M.sec['lit']['U'].__setitem__(-1, pic('oldtop', [.05+.5*i, .45+.5*i, .05+.5*i, .45+.5*i] if not i else [.51, .99, .51, .99], [1, 1, 0, 0])) for q in (1, -1) for i in (0, 1)]
    T_ = P['CHARGER']
    with at(T_[0], 0, T_[1], 1.5708): box('yard', (-.13, 0, -.09), (.13, 1.36, .09), '#E9ECEC'); box('yard', (-.10, .98, .09), (.10, 1.26, .10), '#2E343B', faces='XxZYy'); box('lit', (-.13, 1.36, -.09), (.13, 1.40, .09), '#57D08A'); tube('yard', [(.15, .9, .0), (.24, .7, .05), (.24, .3, .06), (.17, .14, .05), (.14, .5, .06)], .016, 5, '#24272C')

# ------------------------------------------------------------------ elephants, cars, ramp
def balls(l, res, tris):
    """round shapes that melt together (Blender's metaballs), as few triangles as asked"""
    mb = bpy.data.metaballs.new('m'); mb.resolution = res; mb.threshold = .3; ob = bpy.data.objects.new('m', mb); bpy.context.scene.collection.objects.link(ob)
    for x, y, z, rx, ry, rz in l: e = mb.elements.new(type='ELLIPSOID'); e.co = (x, y, z); r = max(rx, ry, rz); e.radius = r*1.45; e.size_x, e.size_y, e.size_z = rx/r, ry/r, rz/r; e.stiffness = 4
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); o2 = bpy.data.objects.new('n', me); bpy.context.scene.collection.objects.link(o2); me.calc_loop_triangles(); d = o2.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris/max(1, len(me.loop_triangles))); bpy.context.view_layer.update(); me = o2.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    V = np.array([v.co for v in me.vertices]); F = np.array([t.vertices for t in me.loop_triangles]); bpy.data.objects.remove(ob); bpy.data.objects.remove(o2); return V, F
def elephant():
    """carved of light stone, 0.75 m high, looks to +z"""
    l = [(0, .46, -.06, .19, .20, .28), (0, .50, .10, .17, .18, .16), (0, .56, .27, .135, .15, .14), (0, .64, .27, .09, .07, .09), (0, .47, .38, .06, .08, .06), (0, .36, .41, .05, .09, .05), (0, .25, .41, .045, .08, .045), (0, .16, .39, .04, .06, .05)]
    for s in (-1, 1): l += [(s*.11, .22, .14, .072, .20, .075), (s*.11, .22, -.22, .075, .20, .08), (s*.11, .04, .15, .078, .05, .085), (s*.11, .04, -.21, .08, .05, .09), (s*.145, .53, .20, .035, .14, .10), (s*.13, .42, .17, .025, .06, .07)]
    V, F = balls(l, .030, 1300); return V, F
EK = 1.32 # how much bigger they stand than they were carved
def stones():
    V, F = elephant(); gx, gy, gw, gh = T.PICS['granite']; lo = V.min(0)
    for x, z, yaw in P['ELEPHANTS']:
        box('yard', (x-.50, 0, z-.32), (x+.50, .50, z+.32), '#FFFFFF', 'stack', faces='XxZz', step=1); box('yard', (x-.53, .50, z-.35), (x+.53, .57, z+.35), '#C4C6C6')
        with at(x, .565, z, yaw): W = (V-[0, lo[1], 0])*EK; U = np.stack([(gx+6+np.clip(V[:, 2]+.5, 0, 1)*88)/T.S, (gy+6+np.clip(V[:, 1]*.9+V[:, 0]*.4+.15, 0, 1)*(gh-12))/T.S], 1); M.add('yard', W, F, U, rgb('#E4ECF4')); [M.add('yard', np.array([(s*.075, .53, .35), (s*.115, .53, .40), (s*.095, .485, .385), (s*.07, .40, .52), (s*.09, .40, .53)])*EK, [[0, 2, 3], [2, 1, 4], [2, 4, 3], [1, 0, 3], [1, 3, 4]] if s < 0 else [[0, 3, 2], [2, 4, 1], [2, 3, 4], [1, 3, 0], [1, 4, 3]], None, rgb('#F2E9D6')) for s in (-1, 1)]
    a, z0, b, z1 = P['RAMP']; f = P['FLOOR']; V = [(a, f, z1), (b, .015, z1), (b, .015, z0), (a, f, z0)]; M.add('yard', V, [[0, 1, 2], [0, 2, 3]], None, rgb('#B4B2AE')); M.add('yard', [(a, 0, z1), (b, 0, z1), (b, .015, z1), (a, f, z1)], [[0, 1, 2], [0, 2, 3]], None, rgb('#94928F')); M.add('yard', [(b, 0, z0), (a, 0, z0), (a, f, z0), (b, .015, z0)], [[0, 1, 2], [0, 2, 3]], None, rgb('#94928F'))
    for i in range(1, 6): t = i/6; x = a+(b-a)*t; y = f*(1-t)+.004; box('yard', (x-.012, y, z0+.02), (x+.012, y+.012, z1-.02), '#8F8D8A', faces='XxY')
    z = z1-.06; S_ = '#C4CACF'; tube('yard', [(1.95, .0, z), (1.95, .94, z)], .024, 7, S_); tube('yard', [(.16, .1, z), (.16, 1.05, z)], .024, 7, S_); tube('yard', [(.03, 1.12, z), (.16, 1.10, z), (1.95, .96, z), (2.12, .94, z), (2.14, .84, z)], .026, 7, '#D3D8DC')
def car(x, z, yaw, col, kind):
    """a made-up car: rows of points round it, from its tail to its nose, and a cabin with dark glass. No marks, no plates"""
    L, W, top, bl = dict(suv=(4.5, .93, 1.62, 1.02), wagon=(4.7, .92, 1.48, .95), small=(3.95, .86, 1.50, .95), van=(4.5, .93, 1.76, 1.06))[kind]; h = L/2; c = rgb(col); hi = np.clip(c*1.10+.10, 0, 1); lo = c*.62; clad = rgb('#2C2E32') if kind == 'suv' else c*.7
    st = [(-h, .70, .50, bl-.10), (-h+.03, .82, .40, bl-.05), (-h+.12, .92, .33, bl-.01), (-h+.45, .985, .27, bl+.02), (-.6, 1.0, .24, bl+.01), (.55, 1.0, .24, bl-.02), (h-1.25, .995, .25, bl-.05), (h-.62, .97, .27, bl-.12), (h-.26, .91, .30, bl-.19), (h-.09, .82, .34, bl-.26), (h-.01, .70, .40, bl-.34)]
    prof = [(.82, 0), (.965, .07), (1.0, .30), (1.0, .55), (.975, .80), (.93, .94), (.82, 1.0)]; at_ = at(x, 0, z, yaw)
    with at_:
        V, C = [], []
        for q, w, y0, y1 in st:
            r = [(W*w*a, y0+(y1-y0)*b, q) for a, b in prof]+[(W*w*.42, y1+.030, q), (0, y1+.042, q)]; V.append(r+[(-a, b, d) for a, b, d in r[-2::-1]]); k = [clad, clad, c*.92, c, c, hi, hi, hi, hi]; C.append(k+k[-2::-1])
        V, C = np.array(V), np.array(C); n, m = V.shape[:2]; F = grid(m-1, n-1); M.add('shiny', V.reshape(-1, 3), F, None, C.reshape(-1, 3)); caps = []
        for i, s in ((0, 1), (n-1, -1)): p = np.r_[V[i], [V[i].mean(0)]]; f = np.array([[m, j+1, j][::s] for j in range(m-1)]+[[m, 0, m-1][::s]]); M.add('shiny', p, f, None, np.r_[C[i]*.95, [c]]); caps.append((p, f))
        skin = BVHTree.FromPolygons([tuple(v) for v in V.reshape(-1, 3)]+[tuple(v) for p, _ in caps for v in p], [tuple(int(i) for i in t) for t in F]+[tuple(int(i)+n*m+k*(m+1) for i in t) for k, (_, f) in enumerate(caps) for t in f])
        def stick(pts, side, colour, off=.010): # a thin figure laid on the skin: side 'f' nose, 'r' tail, +1/-1 a flank. pts: x, y (nose, tail) or z, y (flank)
            q = []
            for u, v in pts:
                o, d = ((u, v, h+1), (0, 0, -1)) if side == 'f' else ((u, v, -h-1), (0, 0, 1)) if side == 'r' else ((side*2, v, u), (-side, 0, 0)); g = skin.ray_cast(Vector(o), Vector(d), 4); g = g[0] if g[0] is not None else skin.find_nearest(Vector(o)-Vector(d)*-1.0)[0]; q.append(np.array(g)-np.array(d)*off)
            q = np.array(q); k = len(q); t = np.array([[0, i, i+1] for i in range(1, k-1)]); w = np.cross(q[1]-q[0], q[-1]-q[0]); d = V3(0, 0, 1) if side == 'f' else V3(0, 0, -1) if side == 'r' else V3(side, 0, 0); M.add('shiny', q, t if w @ d > 0 else t[:, ::-1], None, rgb(colour) if isinstance(colour, str) else colour)
        for s in (-1, 1): # lamps; dark lines of doors and sills
            y = bl-.33; stick([(s*.44, y), (s*.60, y-.05), (s*W*.80, y+.02), (s*W*.80, y+.12), (s*W*.70, y+.13), (s*.44, y+.06)], 'f', '#20242A', .006); stick([(s*.48, y+.005), (s*.60, y-.03), (s*W*.76, y+.03), (s*W*.765, y+.105), (s*W*.68, y+.11), (s*.48, y+.05)], 'f', '#F3F6F5', .012); stick([(s*.52, y+.012), (s*.62, y-.01), (s*.64, y+.05), (s*.54, y+.05)], 'f', '#BFD3DD', .016)
            y = bl-.20; stick([(s*.40, y), (s*W*.80, y-.04), (s*W*.82, y+.12), (s*W*.60, y+.13), (s*.40, y+.05)], 'r', '#A3222A', .012); stick([(s*.46, y+.012), (s*.60, y), (s*.60, y+.04), (s*.46, y+.045)], 'r', '#E9A08F', .018); stick([(s*W*.58, .40), (s*W*.72, .41), (s*W*.72, .46), (s*W*.58, .46)], 'f', '#E8ECE8', .014)
            for a in (-.68, .28, 1.12 if kind != 'small' else .98): q_ = np.linspace(.36, bl-.05, 8); g_ = lambda v: a-.05*(a > 1)*(v-.36)/(bl-.41); [stick([(g_(u), u), (g_(u)+.018, u), (g_(w)+.018, w), (g_(w), w)], s, c*.42, .007) for u, w in zip(q_, q_[1:])]
            for a in (-.52, .44): stick([(a, bl-.17), (a+.17, bl-.17), (a+.17, bl-.135), (a, bl-.135)], s, np.clip(c*.7+.12, 0, 1), .02)
        stick([(-.36, bl-.40), (.36, bl-.40), (.42, bl-.27), (-.42, bl-.27)], 'f', '#15171B', .012); [stick([(-.38, bl-.375+i*.036), (.38, bl-.375+i*.036), (.385, bl-.363+i*.036), (-.385, bl-.363+i*.036)], 'f', '#6D737A', .017) for i in range(3)]; stick([(-.50, .37), (.50, .37), (.44, .47), (-.44, .47)], 'f', '#17191D', .012); stick([(-.60, .42), (.60, .42), (.56, .52), (-.56, .52)], 'r', '#24272C', .012); stick([(-.40, bl-.16), (.40, bl-.16), (.40, bl-.14), (-.40, bl-.14)], 'r', '#C9CDD0', .014)
        # the cabin: glass between pillars, a roof on top
        r0, r1, f0, f1 = dict(suv=(-h+.10, -h+.52, h-1.18, h-1.98), wagon=(-h+.10, -h+.46, h-1.22, h-2.08), small=(-h+.10, -h+.42, h-.98, h-1.72), van=(-h+.07, -h+.26, h-.88, h-1.56))[kind]; g, dk = rgb('#1F2931'), rgb('#52656F'); wb, wt = W*.895, W*.70; yb, yt = bl-.03, top-.07
        cab = lambda t, s, e=0: V3(s*(wb+(wt-wb)*t+e), yb+(yt-yb)*t, 0); zs = lambda t: (r0+(r1-r0)*t, f0+(f1-f0)*t)
        for s in (-1, 1):
            cut = np.array([.035, .27, .30, .60, .63, .965])
            for i in range(5):
                q = []
                for t, u in ((.07, cut[i]), (.07, cut[i+1]), (.95, cut[i+1]), (.95, cut[i])): a, b = zs(t); q.append(cab(t, s)+[0, 0, a+(b-a)*u])
                M.add('shiny', q, [[0, 2, 1], [0, 3, 2]] if s > 0 else [[0, 1, 2], [0, 2, 3]], None, rgb('#17191C') if i in (1, 3) else np.array([g, g, dk, dk*.9]))
            for t0, t1, a0, a1 in ((0, 1, -.003, .035), (0, 1, .965, 1.003), (0, .07, 0, 1), (.95, 1, 0, 1)): # the frame in the colour of the car
                q = []
                for t, u in ((t0, a0), (t0, a1), (t1, a1), (t1, a0)): a, b = zs(t); q.append(cab(t, s, .004)+[0, 0, a+(b-a)*u])
                M.add('shiny', q, [[0, 2, 1], [0, 3, 2]] if s > 0 else [[0, 1, 2], [0, 2, 3]], None, c)
        for e, s in ((0, -1), (1, 1)): # rear window and windscreen, a little bent; a streak of sky on them
            X = np.linspace(-1, 1, 7); q = np.array([[cab(t, 1)*[u, 1, 1]+[0, 0, zs(t)[e]+s*.10*(1-u*u)*(1-.4*t)] for u in X] for t in (0, .5, 1)]); f = grid(6, 2); k = np.repeat(np.array([g, g*.6+dk*.4, dk]), 7, 0); M.add('shiny', q.reshape(-1, 3), f if s > 0 else f[:, ::-1], None, k)
            o = lambda u, t: cab(t, 1)*[u, 1, 1]+[0, 0, zs(t)[e]+s*(.10*(1-u*u)*(1-.4*t)+.016)]; t_ = np.linspace(.08, .92, 7); q = np.array([o(-.62+.68*v+d_, v) for v in t_ for d_ in (0, .22)]); f = grid(1, 6); M.add('shiny', q, f if s > 0 else f[:, ::-1], None, rgb('#5E747E'))
        a, b = zs(1); X = np.linspace(-1, 1, 7); Z = np.linspace(a-.10, b+.14, 6); xx, zz = np.meshgrid(X, Z); e = np.abs((zz-(a+b)/2)/((b-a)/2+.12)); yy = yt+.085-.055*np.abs(xx)**3-.06*e**4; zz = zz+.05*(1-xx*xx)*np.sign(zz-(a+b)/2)*(e > .8); f = grid(6, 5); V_ = np.stack([xx*wt*1.03, yy, zz], -1).reshape(-1, 3); M.add('shiny', V_, f[:, ::-1], None, hi)
        e = np.r_[np.arange(7), np.arange(13, 42, 7), np.arange(40, 34, -1), np.arange(28, 0, -7)]; k = len(e); M.add('shiny', np.r_[V_[e], V_[e]*[.985, 0, .985]+[0, yt-.02, V_[:, 2].mean()*.015]], [t for i in range(k) for t in ([i, (i+1) % k, k+(i+1) % k], [i, k+(i+1) % k, k+i])], None, c*.85)
        if kind in ('suv', 'wagon'): [tube('shiny', [(s*wt*.86, yt+.05, a+.15), (s*wt*.86, yt+.10, a+.30), (s*wt*.86, yt+.10, b-.35), (s*wt*.86, yt+.05, b-.2)], .016, 5, '#9CA2A7', None, False) for s in (-1, 1)]
        for q in (-h+.84, h-.86): # wheels in dark arches
            for s in (-1, 1):
                with at(s*(W-.095), .335, q, s*1.5708): t = np.arange(16)/16*TAU; o = np.stack([np.cos(t)*.335, np.sin(t)*.335], 1); M.add('shiny', np.r_[np.c_[o, np.full(16, .115)], [[0, 0, .085]]], [[16, i, (i+1) % 16] for i in range(16)], pic('wheel', np.r_[o[:, 0]/.68+.5, .5], np.r_[.5-o[:, 1]/.68, .5])); M.add('shiny', np.r_[np.c_[o, np.full(16, .115)], np.c_[o, np.full(16, -.12)]], [u for i in range(16) for u in ([i, 16+i, 16+(i+1) % 16], [i, 16+(i+1) % 16, (i+1) % 16])], None, rgb('#232428')); ar = np.linspace(-.16, math.pi+.16, 11); A = np.c_[np.cos(ar), np.sin(ar)]; M.add('shiny', np.r_[np.c_[A*.30, np.full(11, .1005)], np.c_[A*.425, np.full(11, .1005)]], [u for i in range(10) for u in ([i, 11+i, 12+i], [i, 12+i, i+1])], None, clad*.6)
        for s in (-1, 1): box('shiny', (s*W*.78, bl+.0, f0-.46), (s*W*.97, bl+.04, f0-.40), '#1B1D20'); box('shiny', (s*W*.95, bl-.02, f0-.50), (s*(W*.96+.19), bl+.13, f0-.38), col); box('shiny', (s*(W*.96+.02), bl+.0, f0-.505), (s*(W*.96+.17), bl+.11, f0-.50), '#7F949E', faces='z')

# ------------------------------------------------------------------ the ground, hedges, tree, pole
LINE = '#F4F4EF'
def strip(x0, z0, x1, z1, w=.12, y=.034): d = unit(V3(x1-x0, 0, z1-z0)); n = V3(-d[2], 0, d[0])*w/2; a, b = V3(x0, y, z0), V3(x1, y, z1); q = np.array([a+n, b+n, b-n, a-n]); M.add('yard', q, [[0, 1, 2], [0, 2, 3]], None, rgb(LINE)*(.94+.06*R.random()))
SOFT = [(R.uniform(.05, .5), R.uniform(0, TAU), R.uniform(0, TAU)) for _ in range(9)]
def wear(x, z):
    """how light the tar is at a place: driven smooth and pale where cars go, dark where they stand, old patches"""
    v = sum(math.sin(x*f*math.cos(a)+z*f*math.sin(a)+b)*(.05/(1+f*2)) for f, a, b in SOFT); v += .06*math.exp(-((x-7.6)/1.3)**2)*(z > -14)+.05*math.exp(-((z+14.6)/1.5)**2); v -= .07*math.exp(-((x-4.2)/1.1)**2)*(abs(z) < 11)*(.6+.4*math.sin(z*1.96)); return V3(1.0, .995, .985)*(.96+v)
def tarmac(x0, z0, x1, z1, y, k=1., step=2.0):
    tw, th = SIZE['tar']; yy, hh = T.ROWS['tar']; n = max(1, math.ceil((x1-x0)/step)); z = z1; i = 0
    while z > z0+1e-6:
        e = max(z0, z-th); X = np.linspace(x0, x1, n+1); V = np.array([(x, y, q) for q in (z, e) for x in X]); u = X/tw; u -= math.floor(u.min()); va, vb = yy+hh-6, yy+hh-6-(z-e)/th*(hh-12); va, vb = (va, vb) if i % 2 else (2*yy+hh-va, 2*yy+hh-vb); M.add('yard', V, grid(n, 1), np.stack([np.r_[u, u], np.r_[np.full(n+1, va/T.S), np.full(n+1, vb/T.S)]], 1), np.array([wear(v[0], v[2])*k for v in V])); z = e; i += 1
def ground():
    for q in P['GROUND']['tar']: tarmac(*q, .02)
    x0, z0, x1, z1 = P['GROUND']['road']; tarmac(x0+.25, z0, x1, z1, .03, .84); box('yard', (x0-.05, 0, z0), (x0+.25, .07, z1), '#C9C7C0', faces='XxY', step=2); [strip(x1-.55, z, x1-.55, z+1.6, .14, .045) for z in np.arange(z0+1, z1-1, 3.6)]
    c, s = .81, -.59
    for z in (-9.4, -6.2, -3.0, -.2, 3.6, 6.8): strip(4.3-1.8*c, z-1.8*s, 4.3+1.8*c, z+1.8*s)
    for z in np.arange(-15.4, 11, 2.8): strip(9.6, z+.25, 14.2, z-.3)
    for x in np.arange(-31.55, 11, 3.05): strip(x-1.0, -21.6, x+1.2, -17.7)
    for a in ((1.1, 9.6, .7, 14.2), (4.5, 11.9, 4.1, 14.2), (4.5, 11.9, 11.2, 11.9), (11.2, 11.9, 11.5, 14.2)): strip(*a)
    t = np.linspace(0, TAU, 21); q = np.stack([4.1+np.cos(t)*.85, 1.5+np.sin(t)*.85], 1); [strip(*q[i], *q[i+1], .09) for i in range(20)]; strip(4.1-.6, 1.5-.6, 4.1+.6, 1.5+.6, .09)
    card('leaves', (4.8, .04, -1.2), (0, 0, -1.0), (-1.0, 0, 0), 'chair')
def bush(sec, x0, z0, x1, z1, h, tile, seed, tint=V3(1, 1, 1), y0=0.0):
    """a clipped hedge: a box with uneven skin; the light falls on its crown"""
    Q = np.random.default_rng(seed); L, D = x1-x0, z1-z0; along = L > D; th = SIZE[tile][1]*(1 if tile == 'beech' else 1.0); yy, hh = T.ROWS[tile]; n = max(2, round(max(L, D)/.62)); prof = [(0, 0)]; k = max(1, round(h/th)); ring = [(1, i/k) for i in range(k+1)]+[(-1, 1-i/k) for i in range(k+1)]; W = (D if along else L)/2; mid = (z0+z1)/2 if along else (x0+x1)/2
    s = np.linspace(x0 if along else z0, x1 if along else z1, n+1); V, U, C = [], [], []
    for j, (side, t) in enumerate(ring): # up one side, over the crown, down the other
        w = Q.normal(0, .045, n+1)+.05*np.sin(s*1.3+seed+j); o = side*(W-(.10 if t in (1, 0) else 0))+w*side*(t > 0); y = y0+t*h+Q.normal(0, .03, n+1)*(t > 0); a = s.copy(); a[0] += .06*(t > .9); a[-1] -= .06*(t > .9); V.append(np.stack([a, y, mid+o], 1) if along else np.stack([mid-o, y, a], 1)); 
        C.append(np.ones((n+1, 1))*tint*(.62+.42*t))
    V = np.array(V); u = s/SIZE[tile][0]; u -= math.floor(u.min())
    for j in range(len(ring)-1): p = np.r_[V[j], V[j+1]]; top_ = ring[j][0] != ring[j+1][0]; f = (0, W*2/th if top_ else 1); vv = [(yy+hh-2-(q % 1.001)*(hh-4))/T.S for q in (min(f[0], 1), min(f[1], 1))]; M.add(sec, p, grid(n, 1), np.stack([np.r_[u, u]+j*.21, np.r_[np.full(n+1, vv[0]), np.full(n+1, vv[1])]], 1) % [9, 9], np.r_[C[j], C[j+1]]*(1.06 if top_ else 1))
    for e, i in ((0, 0), (1, n)): # the two ends
        p = V[:, i]; m = p.mean(0); c = np.r_[p, [m]]; q = len(p); w = c[:, 2]-mid if along else c[:, 0]-mid; UU = np.stack([(w/SIZE[tile][0]) % 1+.2, (yy+hh-3-np.clip((c[:, 1]-y0)/h, 0, 1)*(hh-6))/T.S], 1); M.add(sec, c, [[q, j, j+1][::(1 if (e == 1) == along else -1)] for j in range(q-1)], UU, np.r_[np.array(C)[:, 0], [tint*.85]])
def mound(x, z, rx, rz, h, n=9, m=3):
    """a low round bush"""
    yy, hh = T.ROWS['green']; t = np.linspace(0, 1, m+1); a = np.linspace(0, TAU, n+1); w = R.uniform(.88, 1.12, (m+1, n+1)); w[:, -1] = w[:, 0]; r = np.cos(t*math.pi/2)**.6; V = np.stack([x+rx*r[:, None]*w*np.sin(a), h*(np.sin(t*math.pi/2)[:, None]*w), z+rz*r[:, None]*w*np.cos(a)], -1); U = np.stack([np.broadcast_to(a/TAU*(rx+rz)*2.2/5.6+R.random(), (m+1, n+1)), np.broadcast_to((yy+hh-4-t[:, None]*(hh-8))/T.S, (m+1, n+1))], -1); M.add('yard', V.reshape(-1, 3), grid(n, m), U, np.repeat((.62+.45*t)[:, None]*V3(1, 1.02, .9), n+1, 0))
def tufts(name, pts, w, h, tones):
    for x, z, y in pts:
        a = R.uniform(-.5, .5); c, s = math.cos(a)*w/2, math.sin(a)*w/2; k = R.uniform(.8, 1.25); card('leaves', (x-c, y, z-s), (2*c, 0, 2*s), (0, h*k, 0), name, rgb(tones[R.integers(len(tones))]))
def green():
    for i, (x0, z0, x1, z1, h, k) in enumerate(P['HEDGES']):
        if k == 'red': bush('yard', x0, z0, x1, z1, h, 'beech', 3); tufts('sprig2', [(x, z1-.02 if R.random() < .5 else (z0+z1)/2+R.uniform(-.4, .4), h-.14) for x in np.arange(x0+.2, x1-.2, .55)], .55, .34, ['#FFFFFF', '#E8D8C8']); [mound(a+1.0+R.uniform(-.2, .2), z1+.42, R.uniform(.95, 1.35), .52, R.uniform(.55, .85)) for a in np.arange(x0, x1-1.5, 2.1)]
    tufts('tuft', [(x, -21.62+R.uniform(-.12, .12), .0) for x in np.arange(-34, 11, .95)], .7, .34, ['#FFFFFF', '#E8F0C8'])
def pole():
    x, z = P['POLE']; T2 = tuple(P['POLE2']); top = 8.6
    for a, b, h in ((x, z, top), (*T2, 7.4)): tube('high', [(a, 0, b), (a+.03, h, b)], [.13, .085], 7, '#E8DCCB', 'wood'); box('high', (a-.03, h-.55, b-.35), (a+.03, h-.47, b+.35), '#7C766C'); [tube('high', [(a, h-.47, b+s*.3), (a, h-.32, b+s*.3)], .03, 5, '#DCE3E2') for s in (-1, 1)]
    def wire(p, q, sag): t = np.linspace(0, 1, 9); w = np.array(p)+(np.array(q)-p)*t[:, None]; w[:, 1] -= sag*4*t*(1-t); tube('high', w, .014, 3, '#33363B', None, False)
    [wire((x, top-.32, z+s*.3), (T2[0], 7.08, T2[1]+s*.3), .9) for s in (-1, 1)]; wire((x, top-.6, z), (EAVE[0]-.4, EAVE[1]+1.0, MA[1]-.2), .5); wire((x, top-.4, z-.2), (16.8, 8.2, -23.9), .1); wire((T2[0], 7.0, T2[1]), (16.8, 7.4, 25), .3)
def lantern(): # the Chinese stone lantern at the road
    with at(P['LANTERN'][0], 0, P['LANTERN'][1], .2): c = '#B7B2A6'; box('yard', (-.28, 0, -.28), (.28, .16, .28), c); tube('yard', [(0, .16, 0), (0, .5, 0), (0, .62, 0), (0, 1.12, 0)], [.13, .10, .16, .12], 8, c); box('yard', (-.27, 1.12, -.27), (.27, 1.2, .27), c); box('yard', (-.2, 1.2, -.2), (.2, 1.56, .2), '#C6C1B4'); [box('lit', (-.12*(1-abs(a))-.205*abs(a)*1, 1.26, -.12*(1-abs(b))-.205*abs(b)), (.12*(1-abs(a))+.205*abs(a), 1.5, .12*(1-abs(b))+.205*abs(b)), '#E9C27A', faces='XxZz') for a, b in ((1, 0), (0, 1))]; V = [(-.42, 1.54, -.42), (.42, 1.54, -.42), (.42, 1.54, .42), (-.42, 1.54, .42), (0, 1.86, 0)]; M.add('yard', np.array([V[i] for t in ((1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)) for i in t]), np.arange(12).reshape(-1, 3), None, rgb('#A9A06E')); box('yard', (-.42, 1.50, -.42), (.42, 1.54, .42), '#9A9264')

# ------------------------------------------------------------------ painted shade
def shade(parts, extra=(), rays=36, reach=2.6, low=.42):
    """how much of the sky every point sees, near by: multiplied into its colour"""
    Vs = np.concatenate([p['V'] for p in parts]); n = 0; Fs = []
    for p in parts: Fs.append(p['F'].reshape(-1, 3)+n); n += len(p['V'])
    tree_ = BVHTree.FromPolygons([tuple(v) for v in Vs], [tuple(int(i) for i in f) for f in np.concatenate(Fs)]); i = np.arange(rays)+.5; ph = np.arccos(1-i/rays*.98); th = math.pi*(1+5**.5)*i; D = np.stack([np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)], 1)
    for p in list(parts)+list(extra):
        f = p['F'].reshape(-1, 3); m = p['V'][f].mean(1); add = np.zeros((len(p['V']), 4)); [np.add.at(add, f[:, i], np.c_[m, np.ones(len(f))]) for i in range(3)]; d = add[:, :3]/np.maximum(add[:, 3:], 1)-p['V']; l = np.linalg.norm(d, axis=1, keepdims=True); look = p['V']+d*np.minimum(.42, .30/np.maximum(l, 1e-6))
        K = np.round(np.c_[look*200, p['N']*8]).astype(int); u, a, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); o = np.ones(len(u))
        for k, j in enumerate(a):
            v, nn = look[j], p['N'][j]; t = unit(np.cross(nn, V3(0, 1, 0) if abs(nn[1]) < .9 else V3(1, 0, 0))); b = np.cross(nn, t); s = v+nn*(.16 if nn[1] > .9 and v[1] < .1 else .03); hit = 0
            for d in D @ np.stack([t, b, nn]):
                h = tree_.ray_cast(Vector(s), Vector(d), reach)
                if h[0] is not None: hit += 1-(h[3]/reach)**.8
            o[k] = 1-hit/rays
        full = o[inv.ravel()]; ix = np.nonzero(np.abs(p['N'][:, 1]) < .3)[0]; way = np.round(p['N']*4).astype(int) # walls: pieces that meet get the same light where they meet, else you see squares
        for key in {tuple(q) for q in way[ix]}:
            w = ix[(way[ix] == key).all(1)]; q = p['V'][w]; at_ = np.c_[q, (q*p['N'][w]).sum(1)*30]; g = full[w]; full[w] = [np.average(g[l], weights=np.exp(-((q[l]-q[k])**2).sum(1)/.18)) for k, l in enumerate(cKDTree(at_).query_ball_point(at_, .9))]
        p['C'] = p['C']*(low+(1-low)*np.clip(full*1.12, 0, 1)**1.15)[:, None]

# ------------------------------------------------------------------ out
def glass():
    g = M.get(['glass']); n = len(g['V'])//4; g['C'] = np.tile(np.array([[.62, .74, .80], [.70, .82, .88], [.98, 1, 1], [.86, .94, .98]]), (n, 1)) if len(g['V']) % 4 == 0 else g['C']; return g
def out(name, p, uv=True): return dict(name=name, V=p['V']/SCALE, N=p['N'], U=np.c_[p['U'][:, 0]/UK, p['U'][:, 1]] if uv else np.zeros((len(p['V']), 2)), F=p['F'], C=np.c_[np.clip(p['C'], 0, 1), np.ones(len(p['V']))])
def build():
    house(); signs(); stones(); ground(); green(); pole(); lantern(); K = ('suv', 'small', 'wagon', 'small', 'small', 'suv'); globals().__setitem__('CARS4', 0); [(i == 4 and globals().__setitem__('CARS4', sum(len(f) for f in M.sec['shiny']['F'])*3), car(x, z, yaw, c, k)) for i, ((x, z, yaw), c, k) in enumerate(zip(P['CARS'], ('#202329', '#59636F', '#4B4F55', '#D9DDDF', '#8E3A34', '#2A3038'), K))]
    order = ['rooms', 'top', 'shell', 'high', 'yard']; body, lit, shiny, leaves, gl = M.get(order), M.get(['lit']), M.get(['shiny']), M.get(['knots', 'leaves']), glass()
    if '--quick' not in sys.argv: shade([body, lit, shiny], [], 30)
    cast(); c = M.get(['cast', 'castroof']); n = len(body['V']); c['N'] = c['N']*0+[0, 1, 0]; c['U'] = c['U']*0; c['C'] = c['C']*0+1; u, i, inv = np.unique(np.round(c['V']*500).astype(int), axis=0, return_index=True, return_inverse=True)
    for k in 'VNUC': body[k] = np.concatenate([body[k], c[k][i]])
    body['F'] = np.concatenate([body['F'], inv.ravel()[c['F']]+n]); body['parts'].update(c['parts']); return body, lit, shiny, leaves, gl
def cast():
    """what throws the shadow: boxes inside the things themselves. 'cast' walls, signs, cars, hedge; 'castroof' the roofs (not when you are indoors)"""
    b = lambda q, y0, y1, faces='XxZzY', sec='cast': box(sec, (q[0], y0, q[1]), (q[2], y1, q[3]), step=60, faces=faces)
    for k, rows in P['PANES'].items():
        if not rows: continue
        a, d, y0, y1 = V3(rows[0][0], 0, rows[0][1]), V3(rows[-1][2], 0, rows[-1][3]), 1.05, 3.1; L = np.linalg.norm(d-a); e = unit(d-a); yaw = math.atan2(-e[2], e[0])
        with at(a[0], 0, a[2], yaw):
            s = [0]+[(np.linalg.norm(V3(w[0], 0, w[1])-a), np.linalg.norm(V3(w[2], 0, w[3])-a)) for w in rows]+[L]
            for u, v in zip(s, s[1:]): u = u if np.ndim(u) == 0 else u[1]; v = v if np.ndim(v) == 0 else v[0]; v-u > .02 and box('cast', (u, y0, -.08), (v, y1, -.04), step=60, faces='XxZz')
    x0, z0, x1, z1, h = F0; st, ga = DO['street'], DO['garden']; T_ = .05; o = lambda q: q[4]-.05
    for a, d, hh, holes in (((x1, z1), (x1, z0+CUT), h, [(st[1], st[3], st[4])]), ((x1, z0+CUT), (x1-CUT, z0), h, []), ((x1-CUT, z0), (x0, z0), h, []), ((x0, z1), (x1, z1), h, []), ((MA[2], MA[1]), (MA[0], MA[1]), MA[4], []), ((MA[0], MA[1]), (MA[0], WI[1]), MA[4], []), ((MA[0], WI[3]), (MA[0], MA[3]), MA[4], []), ((VE[0], VE[1]), (VE[0], VE[3]), VE[4], []), ((VE[0], VE[3]), (VE[2], VE[3]), VE[4], [(ga[0], ga[2], ga[4])]), ((VE[2], VE[3]), (VE[2], z1), VE[4], []), ((WI[0], WI[1]), (WI[2], WI[1]), WI[4], []), ((WI[0], WI[1]), (WI[0], WI[3]), WI[4], []), ((WI[0], WI[3]), (WI[2], WI[3]), WI[4], [(DO['back'][0], DO['back'][2], DO['back'][4]), (P['WINDOWS']['herb'][0], P['WINDOWS']['herb'][2], 2.75)])):
        a, d = V3(a[0], 0, a[1]), V3(d[0], 0, d[1]); L = np.linalg.norm(d-a); e = unit(d-a); al = abs(e[2]) > .9; H_ = sorted(tuple(sorted(abs(v-(a[2] if al else a[0])) for v in q[:2]))+(q[2],) for q in holes); X = [0]+[v for q in H_ for v in q[:2]]+[L]; glass_ = any(abs(w[0]-a[0])+abs(w[2]-a[0]) < .02 and al and min(a[2], d[2])-.1 < w[1] < max(a[2], d[2])+.1 or abs(w[1]-a[2])+abs(w[3]-a[2]) < .02 and not al and min(a[0], d[0])-.1 < w[0] < max(a[0], d[0])+.1 for k in P['PANES'].values() for w in k)
        with at(a[0], 0, a[2], math.atan2(-e[2], e[0])):
            for u, v in zip(X[::2], X[1::2]):
                if v-u > .02: [box('cast', (u, y0, -.09), (v, y1, -.04), step=60, faces='XxZzYy') for y0, y1 in (((0, 1.05), (3.1, hh-.05)) if glass_ else ((0, hh-.05),))]
            for u, v, top in H_: box('cast', (u, top, -.09), (v, hh-.05, -.04), step=60, faces='Zzy')
    b(AN[:4], 0, AN[4]-.05)
    rf = 'castroof'; b((x0, z0, x1+.25, z1), h+.05, h+.2, 'XxZzYy', rf); b((WI[0], WI[1], WI[2], WI[3]), WI[4], WI[4]+.12, 'XxZzYy', rf); b((VE[0], VE[1], VE[2], VE[3]+.15), VE[4]+.05, VE[4]+.2, 'XxZzYy', rf)
    q = [(EAVE[0]-.05, EAVE[1]-.05), (RIDGE[0], RIDGE[1]-.08), (2*RIDGE[0]-EAVE[0]+.05, EAVE[1]-.05)]; A, B = [np.array([(x, y, z) for x, y in q]) for z in (MA[1]-.1, MA[3]+.1)]; M.add(rf, np.r_[A, B], [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [2, 0, 3], [2, 3, 5], [0, 2, 1], [3, 4, 5]])
    for j, z in enumerate(DORM): ya, yb = DY; [b((min(on(yb)-.3, on(ya)) if s > 0 else 2*RIDGE[0]-on(ya), z-1.1, on(ya) if s > 0 else 2*RIDGE[0]-on(yb)+.3, z+1.1), ya, yb-.05, 'XxZzY', rf) for s in (1, -1)]
    for x, z, yaw in P['ELEPHANTS']:
        b((x-.40, z-.25, x+.40, z+.25), 0, .55, 'XxZz')
        with at(x, .57, z, yaw): box('cast', (-.15, .18, -.3), (.15, .62, .32), step=60); [box('cast', (s*.11-.06, 0, k-.06), (s*.11+.06, .2, k+.06), step=60, faces='XxZz') for s in (-1, 1) for k in (.14, -.2)]
    for (x, z, yaw), k in zip(P['CARS'], ('suv', 'small', 'wagon', 'small', 'small', 'suv')):
        L, W, top, bl = dict(suv=(4.5, .93, 1.62, 1.02), wagon=(4.7, .92, 1.48, .95), small=(3.95, .86, 1.50, .95))[k]
        with at(x, 0, z, yaw): box('cast', (-W+.08, .24, -L/2+.12), (W-.08, bl-.1, L/2-.2), step=60); V = np.array([(s*w, y, zz) for y, w, a, c in ((bl-.1, W*.84, -L/2+.2, L/2-1.25), (top-.08, W*.66, -L/2+.6, L/2-2)) for s, zz in ((-1, a), (1, a), (1, c), (-1, c))]); M.add('cast', V, [[0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0], [4, 7, 6], [4, 6, 5]]); [box('cast', (s*(W-.1)-.08, 0, q-.28), (s*(W-.1)+.08, .6, q+.28), step=60, faces='XxZz') for s in (-1, 1) for q in (-L/2+.84, L/2-.86)]
    x, z, _ = P['SIGNS']['tower']; b((x-1.14, z+.02, x+1.14, z+.15), 1.35, 4.6, 'XxZzYy'); [b((x+s*1.08-.06, z, x+s*1.08+.06, z+.14), 0, 1.4, 'XxZz') for s in (-1, 1)]; b((x-1.6, z-.2, x+1.6, z+.2), 4.05, 4.3)
    x, z, _ = P['SIGNS']['machines']; b((x-1.4, z-.4, x+1.4, z+.5), 0, 2.3); b((x-1.5, z-.9, x+1.5, z+.5), 2.3, 2.42, 'XxZzYy'); b((x-1.1, z-.2, x+1.1, z-.14), 2.45, 3.6, 'XxZz')
    for x, z, _ in P['SIGNS']['boards']: b((x-.96, z-.03, x+.96, z+.03), .15, 1.42, 'XxZzYy')
    x, z, _ = P['SIGNS']['old']; b((x-.75, z-.14, x+.75, z+.08), 2.75, 5.1, 'XxZzYy'); [b((x+s*.45-.05, z-.1, x+s*.45+.05, z), 0, 2.8, 'XxZz') for s in (-1, 1)]
    for (x, z), hh in ((P['POLE'], 8.6), (P['POLE2'], 7.4)): b((x-.09, z-.09, x+.09, z+.09), 0, hh)
    x, z = P['LANTERN']; b((x-.12, z-.12, x+.12, z+.12), 0, 1.2, 'XxZz'); b((x-.3, z-.3, x+.3, z+.3), 1.2, 1.7); x, z = P['CHARGER']; b((x-.08, z-.12, x+.08, z+.12), 0, 1.36)
    for x0, z0, x1, z1, hh, k in P['HEDGES']:
        if k == 'red': b((x0+.1, z0+.1, x1-.1, z1-.1), 0, hh-.1)

# ------------------------------------------------------------------ all of it from far away: house and garden, colours only
def far():
    """'far' = everything, 'glow' = what shines at night (windows, signs, bulbs)"""
    F, G = 'far', 'glow'; b = lambda q, y0, y1, c, faces='XxZzY', sec=F, top=None: (box(sec, (q[0], y0, q[1]), (q[2], y1, q[3]), c, faces=faces.replace('Y', '') if top else faces, step=30), top and box(sec, (q[0], y1-.01, q[1]), (q[2], y1, q[3]), top, faces='Y', step=30)); flat = lambda q, y, c: sheet(F, (q[0], y, q[3]), (q[2]-q[0], 0, 0), (0, 0, q[1]-q[3]), rgb(c), step=30)
    Y, PV = P['GROUND'], P['PAVILION']; [flat(q, .05, '#85868A') for q in Y['tar']]; flat(Y['road'], .06, '#6B6E73'); flat(Y['terrace'], .05, '#BDB8AE'); flat([14.8, -24, 15.05, 25.5], .07, '#D9D4C8')
    for z in np.arange(-15.4, 11, 2.8): flat([9.4, z, 14.2, z+.14], .08, '#ECEAE2')
    for x in np.arange(-31.5, 11, 3.05): flat([x, -21, x+.14, -16.4], .08, '#ECEAE2')
    x0, z0, x1, z1, h = F0; b([x0, z0, x1, z1], 0, 1.0, '#D3D3CF'); b([x0, z0, x1, z1], 3.1, h, '#F1F1EC'); b([x0, z0, x1-.10, z1-.1], 1.0, 3.1, '#4D5760', 'XZz') # the front: plaster, dark glass, white
    for w in [*P['PANES']['eastN'], *P['PANES']['eastS']]: sheet(G, (x1-.04, 1.05, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, 1.4, 0), np.array([.50, .47, .42]), step=9); sheet(F, (x1-.03, 2.45, w[3]-.06), (0, 0, w[1]-w[3]+.12), (0, .65, 0), rgb('#E4DAC4'), step=9)
    for z in {round(v, 2) for w in [*P['PANES']['eastN'], *P['PANES']['eastS']] for v in (w[1], w[3])}: b([x1-.05, z-.09, x1+.02, z+.09], 1.0, 3.1, '#F6F6F3', 'XZz')
    st = DO['street']; b([-.06, st[1], .02, st[3]], .1, st[4], '#33241E', 'X'); [b([x1-.12, z-.5, x1+.0, z+.5], 1.0, 3.1, '#D8D8D3', 'XZz') for z in (st[1]-.5, st[3]+.3)]; box(F, (.0, 0, st[1]), (2.2, .12, st[3]), '#A9A8A3', faces='XZzY'); [(b([x-.3, z-.3, x+.3, z+.3], 0, .62, '#B7A27C'), b([x-.18, z-.26, x+.18, z+.26], .62, 1.25, '#C9A878')) for x, z, _ in P['ELEPHANTS']]
    e = x1+.36; sheet(F, (e, h+.03, z1+.12), (0, 0, z0-z1-.24), (x0-e, .26, 0), rgb('#D9D5CC'), step=30); b([e-.05, z0-.12, e, z1+.12], h-.12, h+.06, '#77797D', 'XZz'); sheet(F, (x0, h-.05, z1+.12), (e-x0, 0, 0), (0, .12, 0), rgb('#8D8F93')); sheet(F, (e, h-.05, z0-.12), (x0-e, 0, 0), (0, .12, 0), rgb('#8D8F93'))
    b([MA[0], MA[1], MA[2], MA[3]], 0, MA[4]+.1, '#A9654A'); a, c, i = MA[1]-.22, MA[3]+.22, .42; rx, ry = RIDGE; ex, ey = EAVE; bx = 2*rx-ex; S1, S2, S3 = rgb('#59606B'), rgb('#4B515B'), rgb('#666D78')
    M.add(F, [(ex, ey, c), (ex, ey, a), (rx, ry, a+i), (rx, ry, c-i)], [[0, 1, 2], [0, 2, 3]], None, np.array([S2, S2, S3, S3])); M.add(F, [(bx, ey, a), (bx, ey, c), (rx, ry, c-i), (rx, ry, a+i)], [[0, 1, 2], [0, 2, 3]], None, np.array([S2, S2, S3, S3])); M.add(F, [(bx, ey, c-.1), (ex, ey, c-.1), (rx, ry, c-i)], [[0, 1, 2]], None, S1); M.add(F, [(ex, ey, a+.1), (bx, ey, a+.1), (rx, ry, a+i)], [[0, 1, 2]], None, S1)
    for back in (0, 1):
        for j, zc in enumerate(DORM):
            with (at(2*rx, 0, 2*zc, math.pi) if back else at(0, 0, 0)): ya, yb = DY; b([on(yb)-.2, zc-1.2, on(ya)+.1, zc+1.2], ya, yb, '#E9EAE8', 'XZz', top='#434850'); b([on(ya)+.08, zc-1, on(ya)+.13, zc+1], ya+.1, ya+(.2, 1.0, .75)[j], '#8FA9B8', 'X', G); b([on(9.5)-.05, zc-.6, on(8.75)+.06, zc+.6], 8.72, 9.5, '#3B322E', 'XZzY')
    v = VE; b(v[:4], 0, 1.0, '#D3D3CF', 'xZ'); b([v[0]+.05, v[1], v[2], v[3]-.05], 1.0, 2.95, '#596670', 'xZ'); b(v[:4], 2.95, v[4], '#F1F1EC', 'xZ'); [b([x-.08, v[3]-.08, x+.08, v[3]+.01], 1.0, 2.95, '#F6F6F3', 'xXZ') for x in sorted({round(q, 2) for k in ('gardenE', 'gardenW') for w in P['PANES'][k] for q in (w[0], w[2])})]; sheet(F, (v[0]-.15, v[4]+.06, v[3]+.25), (v[2]-v[0]+.15, 0, 0), (0, .5, v[1]-v[3]-.25), rgb('#A9BDC7'), step=30); b([v[0]-.15, v[3]+.2, v[2], v[3]+.28], v[4]-.08, v[4]+.1, '#F6F6F3', 'xXZ')
    b(WI[:4], 0, WI[4], '#A9654A', top='#6B6E73'); b([WI[0]-.1, WI[1]-.1, WI[2], WI[3]+.1], WI[4]-.25, WI[4]+.06, '#E6E6E2', 'XxZz', top='#6B6E73'); b(AN[:4], 0, AN[4], '#E4E3DC', top='#8B8D90')
    L = P['LETTERS']; pol, w = T.word("CHEN'S GARDEN", (0, 7), .76); k = L['wide']/w
    with at(L['x'], L['y'], L['z'], 1.5708): [poly(G, [((q-w/2)*k, r*L['high']+(q/w)*.2) for q, r in g], 0, '#158A5C') for g in pol]; [poly(G, [(s*L['knots'], -.1), (s*L['knots']+.42, .5), (s*L['knots'], 1.0), (s*L['knots']-.42, .5)], 0, '#C93A3C') for s in (-1, 1)]
    x, z, _ = P['SIGNS']['tower']; R3 = lambda q0, q1, c: [box(G, (q0[0], q0[1], -.17-s*.02), (q1[0], q1[1], .0+s*.02), c, faces='ZzXxY') for s in (0,)]
    with at(x, 0, z, math.pi): R3((-1.18, 1.35), (1.18, 4.0), '#E6E3DB'); box(G, (-1.19, 1.35, -.18), (1.19, 1.62, .01), '#C5303A', faces='ZzXx'); box(G, (-.75, 3.3, -.19), (.75, 3.8, .02), '#CF4650', faces='Zz'); box(G, (-.7, 1.95, -.19), (.7, 2.95, .02), '#2A8F68', faces='Zz'); poly(G, [(-1.7, 4.0), (1.7, 4.0), (1.4, 4.42), (.95, 4.64), (-.95, 4.64), (-1.4, 4.42)], .3, '#13714B')
    x, z, _ = P['SIGNS']['machines']
    with at(x, 0, z, math.pi): box(F, (-1.47, 0, -.52), (1.47, 2.3, .4), '#2A2F38', step=30); [box(G, (s-.55, .3, .40), (s+.55, 1.95, .42), c, faces='Z') for s, c in ((-.71, '#6E7F92'), (.71, '#5E7388'))]; box(G, (-1.18, 2.42, .1), (1.18, 3.34, .22), '#0F7A56'); poly(G, [(-.18+.46*math.cos(q), 3.58+.46*math.sin(q)) for q in np.linspace(0, TAU, 9)[:-1]], .1, '#8E1F3A')
    for x, z, yaw in P['SIGNS']['boards']:
        with at(x, 0, z, yaw): box(F, (-1, .12, -.05), (1, 1.46, 0), '#6FA6C4'); box(F, (-1, .12, 0), (1, .42, .01), '#4FA63C', faces='Z'); box(F, (-.5, .5, 0), (.5, 1.1, .01), '#B07C46', faces='Z')
    with at(P['SIGNS']['old'][0], 0, P['SIGNS']['old'][1]): box(G, (-.8, 2.7, -.16), (.8, 4.55, .12), '#D4823C'); box(G, (-.64, 2.8, .12), (.64, 4.4, .13), '#2C8A5E', faces='Z'); box(G, (-.5, 2.95, .13), (.5, 3.5, .14), '#EDE8DA', faces='Z'); poly(G, [(-1.02, 4.52), (1.02, 4.52), (.8, 5.26), (-.8, 5.26)], .3, '#B9483B')
    for (x, z, yaw), c in zip(P['CARS'], ('#2E3238', '#626C78', '#565A60', '#D9DDDF', '#8E3A34', '#343A42')):
        with at(x, 0, z, yaw): box(F, (-.9, .22, -2.2), (.9, .95, 2.2), c, step=9); V = np.array([[s*w, y, q] for y, w, q0, q1 in ((.95, .84, -2.1, 1.15), (1.5, .68, -1.75, .35)) for s, q in ((-1, q1), (1, q1), (1, q0), (-1, q0))]); M.add(F, V[[0, 1, 5, 4, 1, 2, 6, 5, 2, 3, 7, 6, 3, 0, 4, 7]], [t for n in range(4) for t in ([4*n, 4*n+1, 4*n+2], [4*n, 4*n+2, 4*n+3])], None, rgb('#2A343C')); M.add(F, V[4:]+[0, .01, 0], [[0, 1, 2], [0, 2, 3]], None, rgb(c)*1.08)
    for x0, z0, x1, z1, h, k in P['HEDGES']: b([x0, z0, x1, z1], 0, h, '#7E4632' if k == 'red' else '#4C7A3A', top='#93573B' if k == 'red' else '#5F9147')
    for x, z in (P['POLE'], P['POLE2']): tube(F, [(x, 0, z), (x, 8, z)], [.13, .09], 5, '#8B7355', None, False)
    # the garden
    q = PV['bar']; r = PV['lounge']; full = [min(q[0], r[0]), q[1], max(q[2], r[2]), r[3]]; b([full[2]-.14, full[1], full[2], full[3]], 0, 2.8, '#A9713F'); b([r[0], r[3]-.14, full[2], r[3]], 0, 2.8, '#6B4C36'); b([PV['back'], q[1], PV['back']+.1, q[3]], 0, 2.7, '#7C5638', 'xXZz'); b([full[0]-.3, full[1]-.2, full[2]+.2, full[3]+.2], 2.8, 3.02, '#8A6A48', 'XxZzYy', top='#565A60'); b([*PV['counter'][:4]], 0, PV['counter'][4], '#9A6B41'); b([PV['counter'][0]-.03, PV['counter'][1]+.3, PV['counter'][0], PV['counter'][3]-.3], .35, .8, '#E8D8A4', 'x', G); [b([full[0], z-.08, full[0]+.16, z+.08], 0, 2.8, '#A9713F', 'XxZz') for z in (q[1]+.1, q[3], r[3]-.1)]
    o = P['POND']; b(o['box'], 0, o['wall'], '#9C968A', 'XxZz'); u = o['box']; flat([u[0]+.0, u[1], u[2], u[3]], o['wall'], '#A8A296'); flat([u[0]+.4, u[1]+.4, u[2]-.4, u[3]-.4], o['wall']+.02, '#3F7C82')
    for _, x, z, turn, kind, par in P['OUT_TABLES']:
        b([x-.42, z-.42, x+.42, z+.42], .68, .75, '#5C6066'); b([x-.95, z-.25, x-.6, z+.25], 0, .8, '#6B6F75'); b([x+.6, z-.25, x+.95, z+.25], 0, .8, '#6B6F75')
        if par: t = np.arange(8)/8*TAU; M.add(F, np.r_[np.c_[np.cos(t)*1.5+x, np.full(8, 2.25), np.sin(t)*1.5+z], [[x, 2.75, z]]], [[8, (n+1) % 8, n] for n in range(8)], None, rgb('#34373D')); tube(F, [(x, .7, z), (x, 2.6, z)], .04, 4, '#4A4E55', None, False)
    x, z = P['PLAY']['trampoline']['at'][:2]; t = np.arange(12)/12*TAU; M.add(F, np.r_[np.c_[np.cos(t)*1.7+x, np.full(12, .64), np.sin(t)*1.7+z], [[x, .64, z]]], [[12, (n+1) % 12, n] for n in range(12)], None, rgb('#2C3038')); tube(F, [(x, 0, z), (x, .62, z)], 1.7, 12, '#3F78A8', None, False)
    x, z = P['PLAY']['slide']['at'][:2]; b([x-.35, z-1.3, x+.35, z+1.2], 0, 1.3, '#D24B3E'); x, z = P['PLAY']['pingpong']['at'][:2]; b([x-.76, z-1.37, x+.76, z+1.37], .7, .78, '#3B7FA0'); x, z = P['PLAY']['swing']['at'][:2]; b([x-.06, z-1.3, x+.06, z+1.3], 2.2, 2.32, '#A9713F'); [b([x-.06, z+s*1.3-.06, x+.06, z+s*1.3+.06], 0, 2.3, '#A9713F') for s in (-1, 1)]
    for kind, x, z, h in P['TREES']: # a cone, or a crown on a stem
        if kind in ('conifer', 'column', 'poplar'): [tube(F, [(x+u, h*.04, z+w_), (x+u, h*f*.4, z+w_), (x+u, h*f, z+w_)], [g*.8, g, .03], 7, '#33523C') for u, w_, f, g in (((0, 0, 1, 1.1), (1.0, .4, .8, .9), (-.9, .5, .75, .85), (.2, -.9, .7, .8)) if kind == 'conifer' else ((0, 0, 1, .75 if kind == 'column' else 1.5),))]
        else: tube(F, [(x, 0, z), (x, h*.6, z)], .12, 5, '#7C6248', None, False); big = kind != 'palm'; g = h*(.36 if big else .38); lo = h*.3 if big else h*.72; tube(F, [(x, lo, z), (x, lo+(h-lo)*.35, z), (x, lo+(h-lo)*.75, z), (x, h, z)], [g*.45, g, g*.8, .08], 7, '#5C8F42' if big else '#6B9A48')
def far_pack():
    global M
    M = Mesh(); far(); a, g = M.get(['far']), M.get(['glow'])
    shade([a, g], [], 24, 5, .55); q = [dict(out('far', a, False)), dict(out('glow', g, False))]; pack(q, {'resto_far': 1, 'scale': SCALE}, f'{DST}/resto_far.pack'); print('far', [len(p['F']) for p in q], 'triangles')
if __name__ == '__main__':
    if '--far' in sys.argv: far_pack(); sys.exit()
    body, lit, shiny, leaves, gl = build(); pr = [out('body', body), out('lit', lit), out('shiny', shiny), out('leaves', leaves), out('glass', gl)]
    pack(pr, {'resto_house': 1, 'scale': SCALE, 'uk': UK, 'order': body['parts'], 'knots': leaves['parts']['knots'], 'cars': CARS4}, f'{DST}/resto_house.pack'); print(body['parts'], 'points', [len(p['V']) for p in pr], 'triangles', sum(len(p['F']) for p in pr))
    if '--quick' not in sys.argv or not os.path.exists(f'{DST}/resto_house.webp'):
        im = T.paint(); im.save(f'{DST}/resto_house.webp', quality=74, method=6, alpha_quality=80); im.resize((1024, 1024), Image.LANCZOS).save(f'{DST}/resto_house_s.webp', quality=80, method=6, alpha_quality=80); print({f: os.path.getsize(f'{DST}/{f}')//1024 for f in ('resto_house.webp', 'resto_house_s.webp')}, 'kB')
    far_pack()
