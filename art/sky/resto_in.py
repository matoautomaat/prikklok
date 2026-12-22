"""CHEN'S GARDEN, the rooms inside: entrance, front room, south room, veranda and bar room, in real size, made from the plan (resto_plan.js).

    <python with bpy numpy scipy pillow> resto_in.py [quick]      -> web/sky/assets/resto_in.pack, resto_in.webp, resto_in_s.webp
Metres of the site: x east, z south, y up. Every wall is one-sided: from behind you look into the room. One painted sheet (resto_in_tex.py).
What a point carries as colour: red = how open it lies (corners are darker), green = light that comes in through the windows, blue = light of the lamps,
alpha: below a half = how it shines (0 dull .. 1 polished), above a half = how much light it gives itself.  resto_in.js puts day and night together.
Meshes: room_* (merged per part of the house, so what is behind you is not drawn), ceil_*, glass, chair, armchair, napkin, plate_<kind> and food_<kind>."""
import os, sys, json, subprocess, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = f'{HERE}/../../web/sky'; QUICK = 'quick' in sys.argv
import resto_in_tex as T
from resto_in_tex import R, flat, srgb
from pack3d import pack
from PIL import Image
P = json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/resto_plan.js').then(m=>console.log(JSON.stringify({{...m}})))"]))
F, C, TAU = P['FLOOR'], P['CEIL'], np.pi*2; TOP, SEAT = F+P['TABLE_H'], F+P['SEAT_H']; SHEET = (T.N, 1856); rng = np.random.default_rng(3)
A3 = lambda *p: np.array(p, float)

# ------------------------------------------------------------------ the kit: everything ends up in one of these piles
class Pile:
    count = {}
    def __init__(self, name): self.name, self.V, self.N, self.U, self.F, self.A, self.B, self.n = name, [], [], [], [], [], [], 0
    def add(self, V, N, U, F_, a=0., B=None):
        f = sys._getframe(1)
        while f.f_code.co_name != '<module>': f = f.f_back
        k = self.name, f.f_lineno; Pile.count[k] = Pile.count.get(k, 0)+np.size(F_)//3; V = np.asarray(V, float); self.V.append(V); self.B.append(V if B is None else B); self.N.append(np.asarray(N, float)); self.U.append(np.asarray(U, float)); self.F.append(np.asarray(F_, int).reshape(-1, 3)+self.n); self.A.append(np.broadcast_to(np.asarray(a, float), (len(V),)).copy()); self.n += len(V)
    def done(self): return dict(name=self.name, V=np.concatenate(self.V), N=np.concatenate(self.N), B=np.concatenate(self.B), U=np.concatenate(self.U), F=np.concatenate(self.F), A=np.concatenate(self.A))
piles = {}
def pile(name): return piles.setdefault(name, Pile(name))
shiny = lambda g: g*.49
glow = lambda e: .51+e*.49
def reg(r): return R[r] if r in R else flat(r)
def uvs(r, s, t, inset=1.5):                                     # s to the right, t up, 0..1 in the piece of the sheet
    x0, y0, x1, y1 = reg(r) if isinstance(r, str) else r; s, t = np.asarray(s, float), np.asarray(t, float); return np.stack([(x0+inset+s*(x1-x0-2*inset))/SHEET[0], (y1-inset-t*(y1-y0-2*inset))/SHEET[1]], -1)
def quad(p, o, u, v, r, a=0., nu=1, nv=1, s=(0, 1), t=(0, 1), B=None):
    B_ = B; o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); i, j = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1)); i, j = i.ravel(), j.ravel(); V = o+i[:, None]*u+j[:, None]*v
    k = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3); e = [min(.4, .13/max(np.linalg.norm(w), 1e-6)) for w in (u, v)]; B = o+np.clip(i, e[0], 1-e[0])[:, None]*u+np.clip(j, e[1], 1-e[1])[:, None]*v   # the light is measured a little away from the edge, so a corner does not throw a dark flag over the whole piece
    p.add(V, np.tile(n, (len(V), 1)), uvs(r, s[0]+i*(s[1]-s[0]), t[0]+j*(t[1]-t[0])), q, a, B if B_ is None else B_)
def turn(yaw): c, s = np.cos(yaw), np.sin(yaw); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def box(p, c, h, r, a=0., yaw=0., faces='xXyYzZ', rs=None):      # c middle, h half sizes; faces: small letter = the low side
    M = turn(yaw); c = A3(*c); hx, hy, hz = h; rs = rs or {}
    D = dict(X=((hx, -hy, hz), (0, 0, -2*hz), (0, 2*hy, 0)), x=((-hx, -hy, -hz), (0, 0, 2*hz), (0, 2*hy, 0)), Z=((-hx, -hy, hz), (2*hx, 0, 0), (0, 2*hy, 0)), z=((hx, -hy, -hz), (-2*hx, 0, 0), (0, 2*hy, 0)), Y=((-hx, hy, hz), (2*hx, 0, 0), (0, 0, -2*hz)), y=((-hx, -hy, -hz), (2*hx, 0, 0), (0, 0, 2*hz)))
    for f in faces: o, u, v = D[f]; quad(p, c+M@A3(*o), M@A3(*u), M@A3(*v), rs.get(f, r), a)
def round_(p, c, h, b, r, a=0., M=np.eye(3), lean=0., omit=(), curve=0.):  # a box with round edges, 24 points: every flat side keeps its own direction, the edge between them looks round
    h = A3(*h); S = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); V = np.array([[s_[k]*(h[k]-(0 if k == ax else b)) for k in range(3)] for s_ in S for ax in range(3)]); N_ = np.array([[s_[k]*(1. if k == ax else .0) for k in range(3)] for s_ in S for ax in range(3)]); at = lambda s_, ax: int((s_[0] > 0)*4+(s_[1] > 0)*2+(s_[2] > 0))*3+ax; F_ = []
    def poly(ids, out): q = V[ids]; n = np.cross(q[1]-q[0], q[2]-q[0]); ids = ids if n@out > 0 else ids[::-1]; F_.extend([[ids[0], ids[k], ids[k+1]] for k in range(1, len(ids)-1)])
    for ax in range(3):
        for sg in (-1, 1):
            u, v = [k for k in range(3) if k != ax]; o = np.zeros(3); o[ax] = sg; k4 = []
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = o.copy(); q[u], q[v] = x, y; k4.append(at(q, ax))
            if (ax, sg) not in omit: poly(k4, o)
        u, v = [k for k in range(3) if k != ax]
        for x in (-1, 1):
            for y in (-1, 1): q0 = np.zeros(3); q0[u], q0[v] = x, y; q1 = q0.copy(); q0[ax], q1[ax] = -1, 1; o = q0+q1; poly([at(q0, u), at(q1, u), at(q1, v), at(q0, v)], o) if (u, x) not in omit and (v, y) not in omit else None
    for s_ in S: poly([at(s_, 0), at(s_, 1), at(s_, 2)], s_) if not any((k, int(s_[k])) in omit for k in range(3)) else None
    U = uvs(r, .5+V[:, 0]/h[0]*.45, .5+V[:, 1]/h[1]*.45); V[:, 2] += lean*(V[:, 1]+h[1])+curve*(V[:, 1]/h[1])**2; V[:, 0] *= 1-.04*(V[:, 1]/h[1]); p.add(V@M.T+A3(*c), N_@M.T, U, F_, a)
def plump(p, c, h, r, a=0., M=np.eye(3), lean=0., e=5., nx=6, ny=3): # cheaper cushion: a rounded shape of nx x ny (a squeezed ball with flat sides), 2*nx*(ny) triangles
    u = (np.arange(nx)+.5)/nx*TAU; v = np.linspace(-np.pi/2, np.pi/2, ny+1); sp = lambda x: np.sign(x)*np.abs(x)**(2/e); S = np.array([[sp(np.cos(q))*sp(np.cos(w)), sp(np.sin(q)), sp(np.cos(q))*sp(np.sin(w))] for q in v for w in u]); V = S*A3(*h); N_ = np.sign(S)*np.abs(S)**(e-1)/A3(*h); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-6); F_ = []
    for i in range(ny):
        for j in range(nx): o, q, w, z = i*nx+j, i*nx+(j+1) % nx, (i+1)*nx+j, (i+1)*nx+(j+1) % nx; F_ += [[o, w, q], [q, w, z]]
    V[:, 2] += lean*(V[:, 1]+h[1]); p.add(V@M.T+A3(*c), N_@M.T, uvs(r, S[:, 0]*.5+.5, S[:, 1]*.5+.5), F_, a)
def lathe(p, prof, seg, at, r, a=0., span=None, squash=(1, 1), M=np.eye(3), flatn=False, s=(0, 1), start=0., arc=TAU, v=None, plan=None):
    """prof: [radius, height] from below to above, seen from outside; plan: the picture lies on it from above, so wide (m)"""
    q = np.array(prof, float); full = arc > 6.28; m = seg+1; w = start+np.arange(m)/seg*arc; d = np.gradient(q, axis=0) if len(q) > 1 else np.zeros_like(q); nr, ny = d[:, 1], -d[:, 0]; l = np.maximum(np.hypot(nr, ny), 1e-6); nr, ny = nr/l, ny/l
    V = np.stack([np.outer(q[:, 0], np.sin(w))*squash[0], np.repeat(q[:, 1:2], m, 1), np.outer(q[:, 0], np.cos(w))*squash[1]], -1).reshape(-1, 3); N_ = np.stack([np.outer(nr, np.sin(w)), np.repeat(ny[:, None], m, 1), np.outer(nr, np.cos(w))], -1).reshape(-1, 3); F_ = []
    for i in range(len(q)-1):
        for j in range(seg):
            o, k, e, z = i*m+j, i*m+j+1, (i+1)*m+j, (i+1)*m+j+1
            if q[i, 0] > 1e-6: F_.append([o, k, z])
            if q[i+1, 0] > 1e-6: F_.append([o, z, e])
    h = q[:, 1]; vv = (h-h.min())/max(np.ptp(h), 1e-6) if v is None else np.array(v, float); U = uvs(r, s[0]+np.tile(np.arange(m)/seg, len(q))*(s[1]-s[0]), np.repeat(vv, m)) if plan is None else uvs(r, .5+V[:, 0]/plan, .5-V[:, 2]/plan)
    aa = np.repeat(np.broadcast_to(np.asarray(a, float), (len(q),)), m); p.add(V@M.T+A3(*at), N_@M.T, U, F_, aa)
def tube(p, pts, rad, seg, r, a=0., s=(0, 1), cap=False):        # along points; rad one number or one for every point
    pts = np.array(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), (n,)); d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = A3(0, 1, 0) if abs(d[0][1]) < .9 else A3(1, 0, 0); V, N_, U = [], [], []
    for i in range(n):
        x = np.cross(up, d[i]); x /= np.linalg.norm(x); y = np.cross(d[i], x); up = y
        for j in range(seg+1): w = j/seg*TAU; q = np.cos(w)*x+np.sin(w)*y; V.append(pts[i]+q*rad[i]); N_.append(q); U.append((s[0]+j/seg*(s[1]-s[0]), i/(n-1)))
    F_ = []; m = seg+1
    for i in range(n-1):
        for j in range(seg): o = i*m+j; F_ += [[o, o+1, o+m+1], [o, o+m+1, o+m]]
    U = np.array(U); p.add(V, N_, uvs(r, U[:, 0], U[:, 1]), F_, a)

# ------------------------------------------------------------------ walls: walk round a room with the clock and the good side looks into the room
DADO, TH = F+.95, .08
def wall(p, x0, z0, x1, z1, holes=(), kind='wall', dado=True, y0=F, y1=C, rail=True, step=.95):
    """holes: [from, to, bottom, top] in metres along x or z of the site"""
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; n = A3(-d[2], 0, d[0]); ax = 0 if abs(d[0]) > abs(d[2])-1e-6 else 2; base = x0 if ax == 0 else z0; sg = np.sign(d[ax]); H = [(min((a-base)*sg, (b-base)*sg)/abs(d[ax]), max((a-base)*sg, (b-base)*sg)/abs(d[ax]), lo, hi) for a, b, lo, hi in holes]
    cut = {0., L}; [cut.update((max(0, a), min(L, b))) for a, b, _, _ in H]; cut = sorted(c for c in cut if -1e-6 <= c <= L+1e-6); xs = []
    for a, b in zip(cut[:-1], cut[1:]):
        if b-a > 1e-4: xs += list(np.linspace(a, b, max(1, int(np.ceil((b-a)/step-.3)))+1)[:-1])
    if kind == 'stone': xs += [4.25]
    xs = sorted(set(round(x, 4) for x in xs+[L] if x <= L)); ys = sorted({y0, y1} | ({DADO} if dado and y0 < DADO < y1 else set()) | {np.clip(q, y0, y1) for h in H for q in h[2:]} | ({(max(y0, DADO)+y1)/2} if y1-y0 > 1.5 else set()))
    for a, b in zip(xs[:-1], xs[1:]):
        for lo, hi in zip(ys[:-1], ys[1:]):
            if hi-lo < 1e-3 or any(h[0]-1e-3 < (a+b)/2 < h[1]+1e-3 and h[2]-1e-3 < (lo+hi)/2 < h[3]+1e-3 for h in H): continue
            o = A3(x0, 0, z0)+d*a+A3(0, lo, 0); r, s, t, g = kind, (0, 1), (0, 1), 0.
            if dado and hi <= DADO+1e-3: r, t, g = 'wains', ((lo-y0)/(DADO-y0), (hi-y0)/(DADO-y0)), shiny(.35)
            elif kind == 'stone': s, t = ((a % 4.25)/4.25, (a % 4.25+b-a)/4.25), ((lo-F)/2.85, (hi-F)/2.85)
            elif kind == 'wood': s, t, g = (0, (b-a)/.95), ((lo-F)/2.85, (hi-F)/2.85), shiny(.35)
            cx_, cy_ = lambda q: min(max(q, .14), L-.14), lambda q: q+(.10 if q < y0+.05 or q == lo == DADO else -.10 if q > y1-.05 or q == hi == DADO else 0); quad(p, o, d*(b-a), A3(0, hi-lo, 0), r, g, s=s, t=t, B=np.array([A3(x0, 0, z0)+d*cx_(e)+A3(0, cy_(y), 0) for y in (lo, hi) for e in (a, b)]))
    if dado and rail: # the rail on top of the dado, and the plinth
        for a, b in span(L, [h for h in H if h[2] < DADO+.02]): m = A3(x0, 0, z0)+d*(a+b)/2; yaw = np.arctan2(-d[2], d[0]); l = d*(b-a); o = m-l/2+n*.042+A3(0, DADO-.022, 0); quad(p, o, l, (0, .034, 0), 'wood', shiny(.4), s=(0, 1), t=(.3, .5)); quad(p, o+A3(0, .034, 0), l, A3(0, .06, 0)-n*.042, 'wood', shiny(.4), s=(0, 1), t=(.5, .8))   # steep on top, so it does not show as a stick when you look over the wall from behind
def span(L, H):
    out, x = [], 0.
    for a, b, *_ in sorted(H): out.append((x, a)); x = max(x, b)
    return [(a, b) for a, b in out+[(x, L)] if b-a > .02]
def jamb(p, axis, at, a, b, lo, hi, w=TH, r='white', sill=None, dado=True):    # the inner sides of a hole through a wall that stands at `at` (x or z), from a to b
    f = lambda u, y, k: (at+k, y, u) if axis == 'x' else (u, y, at+k)
    def face(u, sg):
        for y0, y1, q, g in ([(lo, DADO, 'wood', shiny(.35)), (DADO, hi, r, 0.)] if dado and lo < DADO else [(lo, hi, r, 0.)]):
            o, e = f(u, y0, -w*sg), f(u, y0, w*sg); quad(p, o, A3(*e)-o, (0, y1-y0, 0), q, g)
    s = 1 if axis == 'x' else -1; face(a, s); face(b, -s)
    o = A3(*f(a, hi, w*s)); quad(p, o, A3(*f(b, hi, w*s))-o, A3(*f(a, hi, -w*s))-o, r)
    if sill: m = A3(*f((a+b)/2, lo+.0, 0)); h = (sill[1], .025, (b-a)/2+.03) if axis == 'x' else ((b-a)/2+.03, .025, sill[1]); box(p, m, h, sill[0], shiny(.7), faces='xXyYzZ')
PANES = json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/resto_front.js').then(m=>console.log(JSON.stringify(m.PANES)))"]))
def window(p, key, lo, hi, x0, z0, x1, z1, blind=.42):          # frame and blinds, the posts where the house has them; same direction as the wall it is in
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; nn = A3(-d[2], 0, d[0]); o = A3(x0, 0, z0)-nn*.07; yaw = np.arctan2(-d[2], d[0]); T_ = sorted(sorted(float((A3(q[k], 0, q[k+1])-A3(x0, 0, z0))@d) for k in (0, 2)) for q in PANES[key]); ends = [0]+[e for q in T_ for e in q]+[L]
    for a, b in zip(ends[::2], ends[1::2]): a, b = (a, b) if b-a > .07 else ((a, a+.07) if a < .01 else (b-.07, b) if b > L-.01 else ((a+b)/2-.04, (a+b)/2+.04)); box(p, o+d*(a+b)/2+A3(0, (lo+hi)/2, 0), ((b-a)/2, (hi-lo)/2, .04), 'frame', shiny(.3), yaw, 'xXZ')
    for y in (lo+.04, hi-.03): box(p, o+d*L/2+A3(0, y, 0), (L/2, .04, .035), 'frame', shiny(.3), yaw, 'YyZ')
    for q, w in ((A3(*o), 1), (A3(*o)+d*L, -1)): quad(p, q+A3(0, lo, 0) if w > 0 else q+nn*.07+A3(0, lo, 0), nn*.07*w, (0, hi-lo, 0), 'white')
    quad(p, o+A3(0, hi, 0)+nn*.07, d*L, -nn*.07, 'white')
    for a, b in T_: a, b = a-.02, b+.02; e = o+nn*.05+d*a+A3(0, hi-blind, 0); quad(p, e, d*(b-a), (0, blind, 0), 'blind', .001); box(p, e+d*(b-a)/2, ((b-a)/2, .012, .012), 'white', 0, yaw, 'Z'); box(p, e+d*(b-a)/2+A3(0, blind, 0), ((b-a)/2, .035, .035), 'white', 0, yaw, 'Zy') # roller blind; the daylight comes through it
W, D, I, RM = P['WINDOWS'], P['DOORS'], P['INNER'], {k: v['box'] for k, v in P['ROOMS'].items()}
fN, fS, fB, fV, fE = pile('room_north'), pile('room_south'), pile('room_bar'), pile('room_veranda'), pile('room_north')
MX, WW = -4.2, P['WALL_W']; eN, eS = RM['entry'][1], RM['entry'][3]; z0, z1 = RM['front'][1], RM['south'][3]; bz = RM['bar'][1]; vz0, vz1, vx0 = RM['veranda'][1], RM['veranda'][3], RM['veranda'][0]; SY = 1.0
hole = lambda q, k: [min(q[k], q[k+2]), max(q[k], q[k+2]), q[4] if len(q) > 5 and not isinstance(q[5], str) else F, q[5] if not isinstance(q[5], str) else F+q[4]]
hx = lambda q: hole(q, 0); hz = lambda q: hole(q, 1)
# front room north
wall(fN, -4.2+TH, z0, -.9, z0, [hx(W['north'])]); wall(fN, -.9, z0, 0, z0+.9, [[-.88, -.02, W['corner'][4], W['corner'][5]]]); wall(fN, 0, z0+.9, 0, eN-TH, [hz(W['eastN'])]); wall(fN, 0, eN-TH, MX, eN-TH, [hx(D['north']), hx(I['goldN'])], 'wood', dado=False); wall(fN, MX+TH, eN-TH, MX+TH, z0, [hz(D['archN'])])
# entrance: all wood
wall(fE, MX, eN+TH, 0, eN+TH, [hx(D['north']), hx(I['goldN'])], 'wood', dado=False); wall(fE, 0, eN+TH, 0, eS-TH, [hz(D['street'])], 'wood', dado=False); wall(fE, 0, eS-TH, MX, eS-TH, [hx(I['hall'])], 'wood', dado=False); wall(fE, MX+TH, eS-TH, MX+TH, eN+TH, [hz(I['hero'])], 'wood', dado=False)
# south room
wall(fS, MX, eS+TH, 0, eS+TH, [hx(I['hall'])], 'wood', dado=False); wall(fS, 0, eS+TH, 0, z1, [hz(W['eastS'])]); wall(fS, 0, z1, MX, z1, [hx(W['south'])]); wall(fS, MX+TH, z1, MX+TH, eS+TH, [hz(D['archS']), hz(I['ledge'])])
# veranda
wall(fV, vx0, vz0+TH, MX, vz0+TH, [hx(D['stone'])], 'stone', dado=False); wall(fV, MX-TH, vz0, MX-TH, vz1, [hz(D['archS'])]); wall(fV, MX, vz1, vx0, vz1, [hx(W['gardenE']), hx(D['garden']), hx(W['gardenW'])]); wall(fV, vx0, vz1, vx0, vz0, [hz(W['west'])])
# bar room; beside the bar its west wall stands further into the room
sv = D['service']; b0, b1 = P['BAR']['box'], P['BAR']['h']+F
wall(fB, -11.5, bz, MX, bz, [[-6.05, -5.15, F, F+2.12]]); wall(fB, MX-TH, bz, MX-TH, vz0, [hz(D['archN']), hz(I['hero']), hz(I['ledge'])]); wall(fB, MX, vz0-TH, WW, vz0-TH, [hx(D['stone'])]); wall(fB, WW, vz0, WW, sv[3], [[2.85, 4.1, F, F+2.15]])
wall(fB, WW-.02, sv[3], WW-1.2, sv[3], [], 'wood', dado=False); wall(fB, WW-1.2, sv[3], WW-1.2, sv[1]-.3, [], 'wood', dado=False); wall(fB, -11.5, b0[1], -11.5, bz, [], 'wall')                  # the service passage, the passage north of the bar
for q, pl, ax in ((D['north'], fN, 'z'), (D['archN'], fN, 'x'), (D['archS'], fV, 'x'), (D['stone'], fV, 'z')): h = hx(q) if ax == 'z' else hz(q); jamb(pl, ax, q[1] if ax == 'z' else MX, h[0], h[1], h[2], h[3], TH, 'wood' if q is D['north'] else 'white', dado=q is not D['north'])
for q, pl, ax, w in ((I['goldN'], fN, 'z', TH), (I['hall'], fS, 'z', TH), (I['ledge'], fB, 'x', TH), (I['hero'], fB, 'x', TH)): h = hx(q) if ax == 'z' else hz(q); jamb(pl, ax, q[1] if ax == 'z' else MX, h[0], h[1], h[2], h[3], w, 'wood' if pl is not fB else 'white', sill=('front', .20) if q is I['ledge'] else (('wood', .12) if q is not I['hero'] else ('wood', .26)), dado=False)
# windows, the wide marble sill along the street side with radiators below
def win(p, key, back=False, **o): a = W[key]; window(p, key, a[4], a[5], *(a[2:4]+a[:2] if back else a[:4]), **o)
win(fN, 'north'); window(fN, 'corner', *W['corner'][4:], -.9, z0, 0, z0+.9); win(fN, 'eastN'); win(fS, 'eastS'); win(fS, 'south', True, blind=.95); win(fV, 'gardenE', True); win(fV, 'gardenW', True); win(fV, 'west', True, blind=.3)
def sill(p, x0, za, x1, zb, y=SY): box(p, ((x0+x1)/2, y-.03, (za+zb)/2), (abs(x1-x0)/2, .03, abs(zb-za)/2), 'front', shiny(.8), faces='xYzZ' if abs(x1) < .01 else 'xXYzZ')
sill(fN, -.36, z0+.6, 0, eN-TH-.02); sill(fS, -.36, eS+TH+.02, 0, z1-.02); sill(fN, W['north'][0]-.1, z0, -.8, z0+.2); sill(fS, -3.9, z1-.2, -.3, z1); sill(fV, -10.5, vz1-.24, -4.4, vz1); sill(fV, vx0, 4.7, vx0+.2, 9.1, W['west'][4])
def radiator(p, x, z, L, yaw=0.):
    M = turn(yaw); box(p, (x, F+.42, z), (L/2, .27, .045), 'frame', shiny(.2), yaw, 'xXYZ'); n = int(L/.12)
    for i in range(n): c = M@A3(-L/2+(i+.5)*L/n, 0, .05); quad(p, A3(x, F+.17, z)+c-M@A3(.010, 0, 0), M@A3(.020, 0, 0), (0, .50, 0), 'steel', 0)
for z in (-1.9, -4.3, -6.6): radiator(fN, -.07, z, 1.7, -np.pi/2)
for z in (3.6, 5.6, 7.5): radiator(fS, -.07, z, 1.5, -np.pi/2)
for x in (-6.2, -8.6): radiator(fV, x, vz1-.07, 1.4, np.pi)
radiator(fB, -11.44, -4.95, .8, np.pi/2)

# ------------------------------------------------------------------ floors (their light lies in the sheet) and ceilings
def floor(red, x0, z0_, x1, z1_, n=1.6): quad(pile('floor'), (x0, F, z1_), (x1-x0, 0, 0), (0, 0, z0_-z1_), 'white', red, max(1, round((x1-x0)/n)), max(1, round((z1_-z0_)/n)))
floor(0, MX, z0, 0, z1); floor(0, vx0, vz0, MX, vz1); floor(1, -11.6, bz, MX, vz0)
cl = pile('ceil')
def ceil(x0, z0_, x1, z1_, y=C, n=1.1): quad(cl, (x0, y, z0_), (x1-x0, 0, 0), (0, 0, z1_-z0_), 'white', glow(.0)*0, max(1, round((x1-x0)/n)), max(1, round((z1_-z0_)/n)))
ceil(MX, z0, 0, eN); ceil(MX, eN, 0, eS); ceil(MX, eS, 0, z1); ceil(vx0, vz0, MX, vz1)
HANG = []                                                        # where the cloth is held up: the small spots hang there
def cloth(x0, z0_, x1, z1_, inn=1.55, long=3, short=2, yw=2.52, y=C-.05, ns=5, nt=7): # white cloth: from points in the middle of the ceiling every sail hangs down to the wall, with a hollow edge between two points
    ix0, ix1, iz0, iz1 = x0+inn, x1-inn, z0_+inn, z1_-inn; L = lambda a, b, n: [a+(b-a)*k/n for k in range(n+1)]; ring = lambda X0, Z0, X1, Z1: [(X1, z) for z in L(Z0, Z1, long)]+[(x, Z1) for x in L(X1, X0, short)[1:]]+[(X0, z) for z in L(Z1, Z0, long)[1:]]+[(x, Z0) for x in L(X0, X1, short)[1:-1]]
    I_, O = [np.array(q) for q in (ring(ix0, iz0, ix1, iz1), ring(x0, z0_, x1, z1_))]; n = len(I_); HANG.extend(map(tuple, I_)); s_, t_ = np.meshgrid(np.linspace(0, 1, ns+1), np.linspace(0, 1, nt+1)); q = 4*t_*(1-t_)
    for k in range(n):
        a, b, c, d = I_[k], I_[(k+1) % n], O[k], O[(k+1) % n]; s2 = s_+(1-s_)*q*.34; P_ = ((a*(1-t_[..., None])+b*t_[..., None])*(1-s2[..., None])+(c*(1-t_[..., None])+d*t_[..., None])*s2[..., None]); yy = y+(yw-y)*s_**1.15-q*(.03+.20*np.sin(np.pi*np.clip(s_, 0, 1))**.9*(1-.25*s_)); V = np.stack([P_[..., 0], yy, P_[..., 1]], -1)
        N_ = np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0)); N_ /= np.linalg.norm(N_, axis=-1, keepdims=True); N_ *= -np.sign(N_[..., 1:2]+1e-9); g = np.arange((ns+1)*(nt+1)).reshape(nt+1, ns+1); F_ = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[:-1, :-1], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 3); W_ = V.reshape(-1, 3)
        if np.cross(W_[F_[0, 1]]-W_[F_[0, 0]], W_[F_[0, 2]]-W_[F_[0, 0]])[1] > 0: F_ = F_[:, ::-1]
        cl.add(W_, N_.reshape(-1, 3), uvs('white', s_.ravel(), t_.ravel()), F_)
cloth(WW-.05, bz, MX, vz0); ceil(WW-.1, bz, MX, vz0, C, 1.6); ceil(-11.6, bz, WW-.1, vz0, C-.02)
def spot(x, z, y=C): lathe(cl, [(0, y-.008), (.062, y-.004)], 8, (x, 0, z), 'steel', shiny(.6)); lathe(cl, [(0, y-.012), (.036, y-.011)], 6, (x, 0, z), 'glow', glow(1))
for x, z in [(-1.2, -1.2), (-1.2, -5.4), (-3.1, -2.4), (-3.1, -6.6), (-2.1, 1.0), (-1.2, 4.5), (-3.1, 3.1), (-2.6, 6.6), (-5.6, 6.9), (-7.4, 5.6), (-9.0, 7.2), (-11, 7.6), (-11.8, 5)]: spot(x, z)

# ------------------------------------------------------------------ furniture
def table(p, kind, x, z, yaw):
    K = P['KINDS'][kind]; M = turn(yaw); at = A3(x, 0, z); y = TOP
    if 'r' in K:
        r = K['r']; n = 28 if r > .7 else 20; lathe(p, [(r-.03, y-.055), (r, y-.04), (r, y-.014), (r-.018, y), (0, y)], n, (x, 0, z), 'table', shiny(.9), plan=2.3*r)
        if r > .7: lathe(p, [(.44, y), (.45, y+.012), (.44, y+.03), (0, y+.032)], 24, (x, 0, z), 'table', shiny(.9), plan=1.2)
        feet(p, at, M, .46 if r > .7 else .34, 6, .10 if r > .7 else .075); return
    hx, hz = K['hx'], K['hz']; n = 2 if hx > 1 else 1
    for i in range(n): # a long table is two tables side by side
        c = at+M@A3((i-(n-1)/2)*2*hx/n, 0, 0); w = hx/n-.002; ring = [(w-.03, hz-.03, y-.055), (w, hz, y-.040), (w, hz, y-.012), (w-.014, hz-.014, y)]; V, N_, U, F_ = [], [], [], []
        for a_, b_, yy in ring:
            for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1)): V.append((sx*a_, yy, sz*b_)); N_.append(A3(sx*.55, .62 if yy > y-.02 else .1, sz*.55)); U.append((sx*.5+.5, sz*.5+.5))
        for k in range(3):
            for j in range(4): o = k*4+j; e = k*4+(j+1) % 4; F_ += [[o, e, e+4], [o, e+4, o+4]]
        U = np.array(U); N_ = np.array(N_); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); p.add(np.array(V)@M.T+A3(c[0], 0, c[2]), N_@M.T, uvs('wood', U[:, 0]*.9, U[:, 1]*.05+.4), F_, shiny(.6))
        q = A3(-w+.014, y, hz-.014); quad(p, c*A3(1, 0, 1)+M@q, M@A3(2*w-.028, 0, 0), M@A3(0, 0, -2*hz+.028), 'table', shiny(.95), s=(0, 1), t=(0, .62))
        for e in ((-w*.55, w*.55) if kind == 'four' or n > 1 else (0,)): feet(p, c+M@A3(e if n == 1 else 0, 0, 0), M, .28, 5, .055, 2 if kind == 'four' else 4) if n == 1 or e < 0 else None
def feet(p, at, M, reach, seg, rad, n=4):                       # a turned column on curved feet
    lathe(p, [(rad*1.5, F+.16), (rad*1.1, F+.24), (rad*.75, F+.34), (rad*1.25, F+.48), (rad*.8, F+.58), (rad*1.6, TOP-.05)], seg, (at[0], 0, at[2]), 'cherryd', shiny(.6))
    for i in range(n): a = (i+.5)*TAU/4 if n == 4 else (0 if i else np.pi); d = M@A3(np.sin(a), 0, np.cos(a)); q = lambda r, y: (at[0]+d[0]*r, F+y, at[2]+d[2]*r); tube(p, [q(rad*.6, .22), q(reach*.5, .15), q(reach*.85, .045), q(reach*1.12, .035)], [.036, .034, .026, .022], 4, 'cherryd', shiny(.6))
def chair(p, arms):                                             # cream leather, dark legs; it looks to +z, the seat's point is where you sit
    w = .245 if arms else .225; round_(p, (0, .398, .005), (w, .072, .235), .028, 'cream', shiny(.22), omit=((1, -1),)); round_(p, (0, .635, -.222), (w, .315, .036), .024, 'cream', shiny(.22), lean=-.12, omit=((1, -1),))
    if arms:
        for s in (-1, 1): round_(p, (s*.275, .495, -.01), (.034, .165, .235), .022, 'cream', shiny(.22), omit=((1, -1),))
    for sx in (-1, 1):
        for sz in (-1, 1): tube(p, [(sx*.195, .345, sz*.195), (sx*.205, 0, sz*.225)], [.026, .017], 4 if arms else 3, 'leg', shiny(.35))
chair(pile('chair'), 0); chair(pile('armchair'), 1); n0 = pile('napkin'); box(n0, (0, .008, 0), (.052, .009, .105), 'white', faces='xXYzZ', rs={'Y': 'napkin'}); box(n0, (.006, .022, .002), (.044, .006, .103), 'white', faces='xXYzZ', rs={'Y': 'napkin'})
SPOT = {} # which room every table is in
ROOM = dict(front=fN, south=fS, veranda=fV, bar=fB); gl = pile('glass')
def wineglass(x, y, z, s=1.): lathe(gl, [(.033*s, y+.003), (.005, y+.012), (.004, y+.105*s)], 5, (x, 0, z), 'glass', [.22, .3, .45]); lathe(gl, [(.004, y+.105*s), (.040*s, y+.155*s), (.031*s, y+.23*s)], 8, (x, 0, z), 'glass', [.5, .32, .8])
def cruet(p, x, z, yaw, y=TOP):                                 # blue and white: a scalloped dish with oil, vinegar, salt and pepper, and a small glass with green
    M = turn(yaw); q = lambda a, b: (x+(M@A3(a, 0, b))[0], 0, z+(M@A3(a, 0, b))[2]); lathe(p, [(.05, y+.002), (.088, y+.017), (0, y+.009)], 9, q(0, 0), 'porcelain', shiny(.6), squash=(1.25, .8), M=M)
    for a, h, c in ((-.045, .085, 'porcelain'), (.0, .098, 'porcelain'), (.045, .08, 'blue')): lathe(p, [(.017, y+.012), (.022, y+.032), (.012, y+h*.72), (0, y+h)], 5, q(a, 0), 'porcelain', shiny(.6)); lathe(p, [(.014, y+h*.70), (.0, y+h*1.03)], 4, q(a, 0), c, shiny(.6))
    lathe(gl, [(.024, y+.002), (.031, y+.035), (.022, y+.075)], 6, q(.115, .02), 'glass', .5); g_ = A3(*q(.115, .02))+A3(0, y, 0)
    for i in range(4): e = A3(np.cos(i*1.6), 0, np.sin(i*1.6)); w = A3(-e[2], 0, e[0])*.016; a_, b_, t_ = g_+A3(0, .03, 0)-w, g_+A3(0, .03, 0)+w, g_+e*.045+A3(0, .105+.02*(i % 2), 0); p.add([a_+e*.01+A3(0, .03, 0), b_+e*.01+A3(0, .03, 0), t_, g_], [(e[0], .6, e[2])]*4, uvs('leaf', [0, 0, 1, 0], [0, 1, .5, .5]), [[0, 1, 2], [1, 0, 2], [3, 1, 0]], 0)
ARMS = {'round', 'round4'}; seats = []
for id_, room, x, z, t, kind in P['TABLES']: p = ROOM[room]; table(p, kind, x, z, t); SPOT[id_] = (p, x, z, t, kind)
for s in P['SEATS']:
    p, x, z, t, kind = SPOT[s['table']]; seats.append((s['x'], s['z'], s['yaw'], kind in ARMS)); yaw = s['yaw']; f = A3(np.sin(yaw), 0, np.cos(yaw)); r = A3(-f[2], 0, f[0]); K = P['KINDS'][kind]; hz_ = np.hypot(s['x']-x, s['z']-z)-K['r'] if 'r' in K else .72-K['hz']; m = A3(s['x'], 0, s['z'])+f*(hz_+.045+.15)   # the middle of the mat
    y = TOP+.004; quad(p, m-r*.205-f*.15+A3(0, y, 0), r*.41, f*.30, 'mat', shiny(.1), s=(0, 1), t=(0, 1)); s_ = m+r*.165+f*.155; wineglass(s_[0], TOP+.002, s_[2])
for id_, (p, x, z, t, kind) in SPOT.items():                    # the cruet stands at the wall end, on the turning plate, or in the middle
    M = turn(t); K = P['KINDS'][kind]
    if 'r' in K: cruet(p, x+.05, z, .4, TOP+(.032 if kind == 'round' else 0)); 
    else: e = (1 if x > -2 or id_ == 'b4' else -1)*(K['hx']-.12) if abs(np.sin(t)) < .5 else (1 if z > 8 else -1 if id_ in ('v3', 'v5') else 0)*(-(K['hx']-.12)); c = M@A3(e if kind != 'small' else 0, 0, 0); cruet(p, x+c[0], z+c[2], t+np.pi/2)
lathe(fB, [(.03, TOP+.034), (.075, TOP+.06), (.085, TOP+.10), (.04, TOP+.15), (.05, TOP+.17)], 14, (-6.93, 0, -3.36), 'jade', shiny(.9))   # the green glass vase on the turning plate
def cooler(p, x, z):                                            # brass wine cooler on its stand
    lathe(p, [(.15, F), (.14, F+.03), (.03, F+.08), (.026, F+.34), (.034, F+.42), (.024, F+.60), (.092, F+.64), (.112, F+.86), (.126, F+.872), (.10, F+.70)], 8, (x, 0, z), 'brass', shiny(1))
    for s in (-1, 1): tube(p, [(x+s*.10, F+.73, z), (x+s*.155, F+.77, z), (x+s*.112, F+.83, z)], .009, 3, 'brass', shiny(1))
for x, z in P['COOLERS']: cooler((fN if z < 0 else fS) if x > MX else fV if z > vz0 else fB, x, z)

# ------------------------------------------------------------------ lamps
LAMPS = []                                                       # what gives light in the evening: x, y, z, how much
def hatlamp(p, x, z, y=1.78):                                    # small hanging lamp with a bamboo hat
    lathe(p, [(0, C-.036), (.10, C-.035), (.10, C-.005)], 8, (x, 0, z), 'mud', shiny(.3)); tube(p, [(x, C-.03, z), (x, y+.33, z)], .006, 3, 'dark')
    lathe(p, [(.215, y+.17), (.10, y+.265), (0, y+.355)], 12, (x, 0, z), 'hat', shiny(.2)); lathe(p, [(.05, y+.24), (.213, y+.168)], 8, (x, 0, z), 'hat', glow(.12)); lathe(p, [(0, y), (.060, y+.004), (.064, y+.18)], 8, (x, 0, z), 'shade', [glow(1), glow(.95), glow(.66)]); LAMPS.append((x, y+.05, z, .55))
for x, z, p in ((-1.0, -1.75, fN), (-1.0, -4.15, fN), (-1.0, -6.6, fN), (-1.0, 3.5, fS), (-1.0, 5.52, fS), (-1.0, 7.54, fS), (-6.2, 8.45, fV), (-8.5, 8.45, fV), (-11.9, 5.2, fV), (-11.9, 6.5, fV)): hatlamp(p, x, z)
def drum(p, x, y, z, on, r=.088, h=.24, e=.8): lathe(p, [(0, y), (r, y+.012), (r, y+h)], 8, (x, 0, z), 'shade', [glow(on*e), glow(on*e), glow(on*e*.75)] if on > .3 else [glow(.18)]*3, v=[0, .04, 1]); lathe(p, [(r*1.22, y+h-.025), (r*1.24, y+h+.03), (0, y+h+.035)], 8, (x, 0, z), 'dark', shiny(.3))
def biglamp(p, x, z):                                            # carved beams with nine drums and four carved boxes
    y = C-.42; b = lambda cx, cz, hx, hz, yy=y+.27, hy=.022: box(p, (x+cx, yy, z+cz), (hx, hy, hz), 'dark', shiny(.3), faces='xXyzZ')
    for k in (-.62, 0, .62): b(k, 0, .022, .80); b(0, k*1.1, .72, .022)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box(p, (x+sx*.31, y+.20, z+sz*.35), (.20, .085, .22), 'carve', shiny(.4), faces='xXyzZ'); box(p, (x+sx*.31, y+.09, z+sz*.35), (.155, .03, .17), 'carve', shiny(.4), faces='xXyzZ')
        for q in (-.52, -.18, .18, .52): b(sx*.52, q, .008, .008, y+.33, .05)
    b(0, 0, .09, .09, C-.06, .06); ons = [1, .2, .9, .2, 1, .2, .2, 1, .2]
    for i, (dx, dz) in enumerate((a, b_) for a in (-.62, 0, .62) for b_ in (-.68, 0, .68)): drum(p, x+dx, y-.02 if (dx or dz) else y-.08, z+dz, ons[i])
    LAMPS.append((x, y, z, 2.4))
biglamp(fB, -7.1, -2.5); biglamp(fB, -7.1, 1.9)
for z in (2.78, 3.08, 3.42, 3.72): drum(fB, MX, 1.88, z, 1, .06, .20); tube(fB, [(MX, 2.1, z), (MX, 2.3, z)], .005, 3, 'dark')      # four hanging lamps above the ledge
box(fB, (MX, 2.2, 3.25), (.02, .045, .62), 'carve', shiny(.4), faces='xXyYzZ'); LAMPS.append((MX, 1.95, 3.25, .4))
for x, z in HANG: tube(fB, [(x, C-.03, z), (x, C-.40, z)], .006, 3, 'steel', shiny(1)); lathe(fB, [(0, C-.485), (.028, C-.483)], 6, (x, 0, z), 'glow', glow(1)); lathe(fB, [(.029, C-.485), (.022, C-.40), (0, C-.39)], 6, (x, 0, z), 'steel', shiny(1)); LAMPS.append((x, C-.5, z, .3))
LAMPS += [(-2.1, 2.8, 1., 1.), (-1.8, 2.8, -4.4, .7), (-2.6, 2.8, 5.2, .7), (-7.2, 2.8, 6.6, .7), (-10.4, 2.8, 6.8, .7), (-11.2, 2.4, -2.3, 1.1), (-10.9, 2.4, .4, .7)]

# ------------------------------------------------------------------ the bar
bx0, bz0, bx1, bz1 = b0; y = b1
quad(fB, (bx1, F, bz1), (0, 0, bz0-bz1), (0, y-.42-F, 0), 'front', shiny(.5), 5, 1, s=(0, 1), t=(0, .62)); box(fB, (bx1+.0, y-.235, (bz0+bz1)/2), (.09, .185, (bz1-bz0)/2+.04), 'front', shiny(.6), faces='XzZ'); quad(fB, (bx1, y-.42, bz1), (0, 0, bz0-bz1), (.09, 0, 0), 'glow', glow(1)) # the light under the top
quad(fB, (bx1+.004, F+.50, bz1), (0, 0, bz0-bz1), (0, y-.42-F-.50, 0), 'glow', glow(.35), 4, 1); 
for i in range(4): # frames of plaster
    a, b = bz0+.1+i*(bz1-bz0)/4, bz0-.1+(i+1)*(bz1-bz0)/4; m = (a+b)/2
    for yy, h, za, zb in ((F+.09, .02, a, b), (y-.47, .02, a, b), (F+.24, .014, m-.2, m+.2), (F+.56, .014, m-.2, m+.2)): box(fB, (bx1+.014, yy, (za+zb)/2), (.016, h, (zb-za)/2), 'front', shiny(.4), faces='XyY')
    for zz, ya, yb in ((a, F+.09, y-.47), (b, F+.09, y-.47), (m-.2, F+.24, F+.56), (m+.2, F+.24, F+.56)): box(fB, (bx1+.014, (ya+yb)/2, zz), (.016, (yb-ya)/2, .016), 'front', shiny(.4), faces='XzZ')
box(fB, ((bx0+bx1)/2+.03, y-.025, (bz0+bz1)/2), ((bx1-bx0)/2+.12, .025, (bz1-bz0)/2+.07), 'table', shiny(.95), faces='xXYyzZ'); box(fB, ((bx0+bx1)/2, (F+y)/2-.03, bz1), ((bx1-bx0)/2, (y-F)/2-.03, .01), 'front', shiny(.5), faces='Z'); box(fB, ((bx0+bx1)/2, (F+y)/2-.03, bz0), ((bx1-bx0)/2, (y-F)/2-.03, .01), 'wood', shiny(.4), faces='z'); quad(fB, (bx0, F, bz0), (0, 0, bz1-bz0), (0, y-F-.05, 0), 'wood', shiny(.3), 3, 1)
kx = -11.95; quad(fB, (-11.55, F, bz1+.06), (0, 0, bz0-bz1-.06), (0, C-F, 0), 'wood', shiny(.3), 4, 3, s=(0, 1)); box(fB, (-11.35, F+.45, (bz0+bz1)/2), (.2, .45, (bz1-bz0)/2), 'wood', shiny(.4), faces='XYzZ', rs={'Y': 'steel'})
wall(fB, WW-1.2, bz0, bx1+.02, bz0, [[bx0-.05, bx1+.1, F, y+.0], [-11.2, bx0-.05, F, F+2.2]], 'wall') if False else None
cy0, cy1 = 1.98, 2.58; cx = -10.86; hz_ = (bz1-bz0)/2; mz = (bz0+bz1)/2                                                         # the cupboard above the bar: four bays with bottles, white light posts between, one of them green
quad(fB, (cx-.02, cy0, bz1), (0, 0, bz0-bz1), (0, cy1-cy0, 0), 'cherryd', shiny(.2)); box(fB, (cx+.14, cy0-.015, mz), (.18, .015, hz_), 'wood', shiny(.5), faces='XyYzZ'); box(fB, (cx+.14, cy1+.10, mz+.55), (.20, .12, hz_+.60), 'wood', shiny(.4), faces='XyzZ')
quad(fB, (cx-.03, cy0-.03, bz0), (0, 0, bz1-bz0), (0, cy1-cy0+.2, 0), 'wood', shiny(.3), 3, 1); quad(fB, (cx+.345, cy1+.22, bz1+1.15), (0, 0, bz0-bz1-1.2), (0, C-cy1-.22, 0), 'white', 0, 4, 1)
for i in range(5):
    zz = bz0+.03+i*(bz1-bz0-.06)/4; box(fB, (cx+.14, (cy0+cy1)/2, zz), (.17, (cy1-cy0)/2, .02), 'wood', shiny(.4), faces='XzZ'); box(fB, (cx+.325, (cy0+cy1)/2, zz), (.012, (cy1-cy0)/2, .028), 'green' if i == 3 else 'ice', glow(1 if i == 3 else .45), faces='XzZ')
    if i < 4: # bottles, and a thin steel rail before them
        for k in range(7 if i else 5): b_ = int(rng.integers(8)); h = rng.uniform(.24, .33); w = .036*rng.uniform(.85, 1.2); lathe(fB, [(w, cy0), (w, cy0+h*.58), (w*.42, cy0+h*.72), (w*.38, cy0+h), (0, cy0+h)], 6, (cx+.13+rng.uniform(-.04, .05), 0, zz+.13+k*(.86/(7 if i else 5))), 'bottle', shiny(.9), s=(b_/8+.004, (b_+1)/8-.004), v=[0, .52, .66, .98, 1], start=-1.2)
        tube(fB, [(cx+.30, cy0+.10, zz), (cx+.30, cy0+.10, zz+(bz1-bz0)/4)], .005, 3, 'steel', shiny(.9))
for i in range(24): zz, yy = bz0+.25+i*(bz1-bz0-.5)/23, cy0-.235; lathe(gl, [(.033, yy), (.045, yy+.06), (.005, yy+.11), (.005, yy+.19), (.033, yy+.20)], 5, (cx+.22, 0, zz), 'glass', [.8, .38, .4, .5, .6]) # hanging glasses
for yy in (F+1.15, F+1.42): # shelves at the back with cups and bottles
    box(fB, (-11.43, yy, mz), (.10, .012, hz_-.1), 'wood', shiny(.5), faces='XYy')
    for i in range(16): zz = bz0+.3+i*(bz1-bz0-.6)/15; k = (i*5+int(yy*10)) % 8; lathe(fB, [(.032, yy+.012), (.034, yy+.12), (.014, yy+.17), (.013, yy+.22), (0, yy+.22)], 4, (-11.43, 0, zz), 'bottle', shiny(.9), s=(k/8+.004, (k+1)/8-.004), v=[0, .52, .66, .98, 1]) if i % 3 else lathe(fB, [(.03, yy+.012), (.045, yy+.07), (0, yy+.05)], 6, (-11.43, 0, zz), 'porcelain', shiny(.6))
drum(fB, cx+.33, cy0-.30, bz1-.02, 1, .07, .24); box(fB, (cx+.14, (F+cy1)/2, bz1+1.13), (.19, (cy1-F)/2+.1, .035), 'wood', shiny(.4), faces='XxzZ'); LAMPS.append((-9.75, y-.45, mz-1, .6)); LAMPS.append((-9.75, y-.45, mz+1, .6))
# on the bar: bowls with napkins, a tray with bottles, lemons, two beer taps, plates, the bell
for i in range(3): zz = mz-.35+i*.27; lathe(fB, [(.05, y), (.10, y+.06), (.105, y+.065), (.09, y+.055), (0, y+.05)], 10, (bx1-.28-.05*(i % 2), 0, zz), 'yellow', shiny(.4)); plump(fB, (bx1-.28-.05*(i % 2), y+.075, zz), (.075, .035, .075), 'napkin', e=2.4, nx=7, ny=3)
lathe(fB, [(.19, y+.002), (.20, y+.02), (.19, y+.012), (0, y+.012)], 14, (bx1-.32, 0, bz1-.95), 'steeld', shiny(1))
for a, k in ((0, 0), (1.3, 2), (2.6, 4), (3.9, 6), (5.2, 7)): lathe(fB, [(.036, y+.012), (.036, y+.17), (.015, y+.21), (.014, y+.29), (0, y+.29)], 7, (bx1-.32+.10*np.sin(a), 0, bz1-.95+.10*np.cos(a)), 'bottle', shiny(.9), s=(k/8+.004, (k+1)/8-.004), v=[0, .52, .66, .98, 1])
for zz in (bz0+1.05, bz0+1.23): # beer taps
    lathe(fB, [(.05, y), (.03, y+.03), (.028, y+.30), (.035, y+.33), (0, y+.36)], 8, (bx0+.22, 0, zz), 'brass', shiny(1)); tube(fB, [(bx0+.22, y+.26, zz), (bx0+.12, y+.27, zz), (bx0+.11, y+.20, zz)], .012, 4, 'steel', shiny(1)); tube(fB, [(bx0+.22, y+.34, zz), (bx0+.24, y+.47, zz)], [.010, .017], 5, 'red', shiny(.8))
for i in range(8): a = i*2.4; r = .05*np.sqrt(i); plump(fB, (bx1-.3+r*np.sin(a), y+.07+.02*(i < 3), bz0+.72+r*np.cos(a)), (.032, .026, .026), 'gold', shiny(.4), e=2.2, nx=6, ny=3)
lathe(fB, [(.05, y), (.12, y+.05), (.125, y+.07), (.11, y+.05), (0, y+.03)], 12, (bx1-.3, 0, bz0+.72), 'steel', shiny(1)); lathe(fB, [(.11, y), (.13, y+.01), (.13, y+.05), (0, y+.055)], 14, (bx1-.3, 0, bz0+.36), 'steeld', shiny(.5))
bl = P['THINGS']['bell']; lathe(fB, [(.055, y), (.055, y+.012), (.05, y+.016), (.045, y+.04), (.02, y+.058), (.006, y+.062), (.006, y+.074), (.011, y+.08), (0, y+.086)], 12, (bl[0], 0, bl[1]), 'brass', shiny(1))
plump(fB, (bx1-.24, y+.075, bz1-.42), (.075, .062, .09), 'porcelain', shiny(.6), e=2.3, nx=9, ny=5)                                                      # the dotted piggy
for a in range(9): d = A3(np.sin(a*2.4)*np.sqrt(1-(a/9*1.6-.8)**2), a/9*1.6-.8, np.cos(a*2.4)*np.sqrt(1-(a/9*1.6-.8)**2)); plump(fB, A3(bx1-.24, y+.075, bz1-.42)+d*A3(.07, .058, .084), (.012, .012, .012), ['red', 'blue', 'green', 'orange', 'pink'][a % 5], shiny(.5), e=2, nx=5, ny=2)

# ------------------------------------------------------------------ doors, passages, what hangs on the walls
def leafdoor(p, o, u, h, r, a=shiny(.5)): quad(p, o, u, (0, h, 0), r, a)
quad(fB, (-6.05, F, bz+.001-.06), (.9, 0, 0), (0, 2.12, 0), 'wood', shiny(.4)); jamb(fB, 'z', bz, -6.05, -5.15, F, F+2.12, .06, 'wood', dado=False); quad(fB, (-5.82, F+1.05, bz-.05), (.44, 0, 0), (0, .8, 0), 'black', shiny(1)); box(fB, (-5.98, F+1.03, bz-.03), (.05, .012, .02), 'brass', shiny(1), faces='XxYyZ')
for a in (-6.09, -5.11): box(fB, (a, F+1.08, bz+.015), (.05, 1.08, .02), 'wood', shiny(.4), faces='xXZ')
box(fB, (-5.6, F+2.17, bz+.015), (.54, .05, .02), 'wood', shiny(.4), faces='yYZ'); quad(fB, (-7.95, F+1.42, bz+.03), (1.34, 0, 0), (0, .62, 0), 'paint'); box(fB, (-7.28, F+1.73, bz+.014), (.68, .32, .014), 'white', 0, faces='xXyY')
quad(fB, (WW-1.19, F, sv[3]-.12), (0, 0, -.85), (0, 2.05, 0), 'door', shiny(.2)); box(fB, (WW-1.17, F+1.02, sv[3]-.88), (.02, .012, .05), 'steel', shiny(1), faces='XYyzZ')                                                            # the white kitchen door
quad(fB, (-11.49, F, bz+.1), (0, 0, -.001-.0), (0, .01, 0), 'dark') if False else None
sl = lambda z, w, x: (quad(fB, (x, F, z+w), (0, 0, -w), (0, 2.13, 0), 'dark', shiny(.7)), quad(fB, (x+.004, F+.12, z+w-.08), (0, 0, -w+.16), (0, 1.9, 0), 'panelwood', shiny(.9)))   # dark sliding doors
sl(2.85, .66, WW-.05); sl(3.46, .64, WW-.09); jamb(fB, 'x', WW-.04, 2.85, 4.1, F, F+2.15, .07, 'dark', dado=False); box(fB, (WW+.02, F+2.2, 3.47), (.03, .06, .70), 'dark', shiny(.6), faces='XyYzZ')
for zz in (3.36, 3.56): box(fB, (WW+.0-.03, F+1.0, zz), (.012, .16, .012), 'brass', shiny(1), faces='XzZ')
for z, w in ((-.72, .34), (1.62, .34), (4.12, .16)): box(fB, (MX-TH-.02, F+1.60, z), (.022, .46, w/2+.045), 'frame', shiny(.3), faces='xyYzZ'); quad(fB, (MX-TH-.045, F+1.20, z-w/2), (0, 0, w), (0, .80, 0), 'panel', glow(.75))                    # red and white light panels
def aircon(p, x, y, z, yaw): M = turn(yaw); round_(p, A3(x, y, z)+M@A3(0, 0, .10), (.42, .15, .11), .05, 'cream', shiny(.3), M=M, lean=.12); quad(p, A3(x, y-.10, z)+M@A3(-.36, -.02, .172), M@A3(.72, 0, 0), M@A3(0, .03, .05), 'steeld')
aircon(fN, MX+TH, 2.45, -5.6, np.pi/2); aircon(fS, MX+TH, 2.6, 3.25, np.pi/2); aircon(fB, -9.2, 2.35, vz0-TH, np.pi); aircon(fV, -9.0, 2.45, vz0+TH, 0)
quad(fV, (-11.35, F, vz0+TH+.012), (.85, 0, 0), (0, 2.1, 0), 'dark', shiny(.5)); box(fV, (-10.92, F+2.13, vz0+TH+.02), (.5, .05, .03), 'wood', shiny(.4), faces='xXyYZ'); [box(fV, (x, F+1.05, vz0+TH+.02), (.05, 1.05, .03), 'wood', shiny(.4), faces='xXZ') for x in (-11.4, -10.44)]
# the open inner door of the entrance: glass with frosted flowers and a long brass handle, turned against the wall
dq = D['north']; quad(gl, (dq[0]+.02, F+.05, eN-TH-.02), (0, 0, -.95), (0, 2.1, 0), 'etch2', 0.); quad(gl, (dq[0]+.021, F+.05, eN-TH-.97), (0, 0, .95), (0, 2.1, 0), 'etch2', 0.)
for s in (-1, 1): lathe(fN, [(.012, F+.85), (.022, F+.9), (.014, F+1.0), (.022, F+1.15), (.014, F+1.3), (.022, F+1.4), (.012, F+1.45)], 6, (dq[0]+.02+s*.05, 0, eN-TH-.85), 'brass', shiny(1))
def pane(q, ax, r, a, s=(0, 1)): # glass in a hole: two sides
    if ax == 'z': o, u = A3(q[0], q[4], q[1]), A3(q[2]-q[0], 0, 0)
    else: o, u = A3(MX+.02, q[4], q[3]), A3(0, 0, q[1]-q[3])
    h = q[5]-q[4]; quad(gl, o, u, (0, h, 0), r, a, s=s); quad(gl, o+u, -u, (0, h, 0), r, a, s=s[::-1])
pane(I['goldN'], 'z', 'etch', glow(.25), (0, .52)); pane(I['hero'], 'x', 'etch', glow(.25), (.5, 1)); pane(I['hall'], 'z', 'etch2', 0.)

# ------------------------------------------------------------------ orchids, stones on the sill, trolley, buffet, small things
def orchid(p, x, y, z, yaw=0., c=1):
    lathe(p, [(.045, y), (.065, y+.09), (.07, y+.10), (.055, y+.09), (0, y+.085)], 8, (x, 0, z), 'porcelain', shiny(.6)); d = lambda a, r, h: (x+np.sin(a+yaw)*r, y+h, z+np.cos(a+yaw)*r)
    for i in range(5): a = i*1.3; w = A3(np.cos(a+yaw), 0, -np.sin(a+yaw))*.022; b, m, e = A3(*d(a, .01, .09)), A3(*d(a, .10, .16)), A3(*d(a, .19, .10)); p.add([b-w, b+w, m-w*1.3, m+w*1.3, e], [(0, 1, 0)]*5, uvs('leaf', [0, 0, .5, .5, 1], [0, 1, 0, 1, .5]), [[0, 1, 3], [0, 3, 2], [2, 3, 4], [1, 0, 3], [3, 0, 2], [3, 2, 4]], 0)
    for s in (0, 1):
        st = [d(s*2.6, .0, .09), d(s*2.6, .02, .28), d(s*2.6, .07, .42), d(s*2.6, .16, .47), d(s*2.6, .23, .44)]; tube(p, st, .004, 3, 'stem')
        for i in range(5): q = A3(*d(s*2.6, .06+.045*i, .43+.03*np.sin(i*1.2)-.012*i)); a = i*1.9+yaw+s; u, v = A3(np.cos(a), .15, -np.sin(a))*.034, A3(.1, .95, .1)*.034; [quad(p, q-k*u-v, 2*k*u, 2*v, 'petal', glow(.06)) for k in (1, -1)]
for x in (-5.0, -7.35, -9.9): orchid(fV, x, SY, vz1-.12, x)
for i, (p, x, z, y) in enumerate(((fN, -2.9, z0+.1, SY), (fN, -1.5, z0+.1, SY), (fV, vx0+.1, 5.6, W['west'][4]), (fV, vx0+.1, 7.1, W['west'][4]), (fV, vx0+.1, 8.4, W['west'][4]))): plump(p, (x, y+.07, z), (.13 if i < 2 else .08, .08, .05), 'mud' if i < 2 else 'blue', shiny(.3), e=2.2, nx=7, ny=4)
tx, tz, _ = P['THINGS']['trolley']; Y = 'yellow'; g = shiny(.4)                                                                 # the yellow trolley with its roof
box(fB, (tx, F+.46, tz), (.36, .32, .56), Y, g); box(fB, (tx, F+.81, tz), (.42, .035, .64), Y, g); box(fB, (tx, F+.85, tz), (.33, .012, .54), 'steel', shiny(1), faces='Y'); box(fB, (tx+.41, F+.66, tz), (.02, .10, .64), Y, g); box(fB, (tx+.365, F+.40, tz-.2), (.006, .2, .22), 'mud', faces='X')
for i in range(5): box(fB, (tx+.367, F+.26+i*.07, tz+.28), (.012, .022, .2), Y, g, faces='XYy')
for s in (-1, 1): tube(fB, [(tx-.2, F+.84, tz+s*.5), (tx-.2, F+1.3, tz+s*.5)], .022, 6, 'steel', shiny(1)); box(fB, (tx, F+1.31, tz+s*.60), (.32, .055, .02), Y, g); [lathe(fB, [(0, F), (.045, F+.01), (.045, F+.09), (0, F+.10)], 6, (tx+k*.28, 0, tz+s*.45), 'black') for k in (-1, 1)]
quad(fB, (tx-.05, F+1.40, tz+.62), (.40, -.12, 0), (0, 0, -1.24), Y, g); quad(fB, (tx-.35, F+1.28, tz+.62), (.30, .12, 0), (0, 0, -1.24), Y, g); quad(fB, (tx-.35, F+1.27, tz-.62), (.70, .0, 0), (0, 0, 1.24), Y, glow(.15))
for i in range(4): box(fB, (tx-.02, F+.875+i*.012, tz-.12+.01*(i % 2)), (.15, .006, .2), 'cream' if i % 2 else 'porcelain'); 
for i in range(6): box(fB, (tx+.1, F+.875+i*.014, tz+.36+.008*(i % 3)), (.17, .007, .12), 'steeld' if i % 2 else 'black', .1, .05*(i % 3))
for k, c in ((-.1, 0), (0, 4), (.1, 2)): lathe(fB, [(.032, F+1.38), (.032, F+1.54), (.013, F+1.60), (.012, F+1.68), (0, F+1.68)], 6, (tx-.05, 0, tz-.2+k), 'bottle', shiny(.9), s=(c/8+.004, (c+1)/8-.004), v=[0, .52, .66, .98, 1]); plump(fB, (tx-.04, F+1.40, tz-.2+k), (.05, .03, .05), 'red', shiny(.5), e=2.2, nx=6, ny=3)
B = P['BUFFET']; bx, by, bw = (B['box'][0]+B['box'][2])/2, F+B['h'], (B['box'][3]-B['box'][1])/2; bm = (B['box'][1]+B['box'][3])/2; hw = (B['box'][2]-B['box'][0])/2   # the buffet: grey cloth to the floor, steel pans with half a lid, food in it, plates with spoons before it
box(fB, (bx, by-.01, bm), (hw+.035, .01, bw), 'grey', shiny(.1), faces='xXYzZ'); n = 16
for i in range(n): za = bm-bw+i*2*bw/n; k = .03*(i % 2); quad(fB, (B['box'][0]-k, F+.01, za), (-.03+.06*(i % 2), 0, 2*bw/n), (0, by-F-.02, 0), 'grey', 0)
box(fB, (bx, (F+by)/2, bm), (hw, (by-F)/2, bw), 'grey', faces='zZ'); FOODS = ['noodle', 'curry', 'rice', 'wok', 'babi', 'crisp', 'broth', 'duck']
for i in range(B['pans']):
    zc = B['box'][1]+.34+i*(2*bw-.68)/(B['pans']-1); xc = bx+.12; box(fB, (xc, by+.17, zc), (.23, .05, .26), 'steel', shiny(1), faces='xXzZ'); lathe(fB, [(0, by+.01), (.03, by+.012), (.03, by+.05), (0, by+.055)], 6, (xc, 0, zc), 'blue', glow(.4))
    for sx in (-1, 1):
        for sz in (-1, 1): tube(fB, [(xc+sx*.20, by+.13, zc+sz*.23), (xc+sx*.22, by, zc+sz*.24)], .012, 4, 'steel', shiny(1))
    for s in (-1, 1): # two dishes in every pan, with a little hill of food
        V = []; nn = 5; q = np.linspace(-1, 1, nn+1); X, Z = np.meshgrid(q, q); r_ = np.random.default_rng(i*2+s+3); h = .035*(1-X**2)*(1-Z**2)+.012*r_.uniform(-1, 1, X.shape)*(np.abs(X) < .9)*(np.abs(Z) < .9); V = np.stack([xc+X*.185, by+.205+h, zc+s*.128+Z*.108], -1).reshape(-1, 3); k = np.arange((nn+1)**2).reshape(nn+1, nn+1)
        fB.add(V, np.stack([(X*.3).ravel(), np.ones(X.size), (Z*.3).ravel()], -1)/1.05, uvs(FOODS[(i*2+(s > 0)) % 8], X.ravel()*.42+.5, (-Z.ravel())*.3+.5), np.stack([k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[:-1, 1:]], -1).reshape(-1, 3), shiny(.35))
    for x0, w, zz in ((xc-.2, .02, zc), (xc+.2, .02, zc)): box(fB, (x0, by+.222, zz), (w, .006, .25), 'steel', shiny(1), faces='XxYzZ')
    for zz in (zc-.243, zc, zc+.243): box(fB, (xc, by+.222, zz), (.22, .006, .012), 'steel', shiny(1), faces='zZY')
    w = np.linspace(-.1, 1.75, 7); V = np.array([(xc+.055+.165*np.cos(t), by+.225+.165*np.sin(t), zc+s*.255) for t in w for s in (-1, 1)]); N_ = np.array([(np.cos(t), np.sin(t), 0) for t in w for s in (-1, 1)]); F_ = np.array([[[2*k, 2*k+2, 2*k+3], [2*k, 2*k+3, 2*k+1]] for k in range(6)]).reshape(-1, 3); F_ = np.r_[F_, F_[:, ::-1]]; fB.add(V, N_, uvs('steel', V[:, 0]*0+.5, V[:, 0]*0+.5), F_, shiny(1)) # the lid, rolled open to the wall
    tube(fB, [(xc+.025, by+.385, zc-.06), (xc+.0, by+.43, zc-.05), (xc+.0, by+.43, zc+.05), (xc+.025, by+.385, zc+.06)], .009, 4, 'steel', shiny(1)); lathe(fB, [(.05, by+.004), (.09, by+.016), (.085, by+.014), (0, by+.008)], 12, (bx-.27, 0, zc), 'plate', shiny(.6), plan=.18); tube(fB, [(bx-.27, by+.02, zc+.03), (bx-.31, by+.03, zc-.10)], [.02, .006], 4, 'steel', shiny(1))
mt = P['THINGS']['menutable']; lathe(fB, [(.24, F), (.22, F+.03), (.06, F+.07), (.07, F+.40), (.05, F+.55), (.12, F+.70), (.30, F+.715), (.30, F+.745), (0, F+.75)], 14, (mt[0], 0, mt[1]), 'table', shiny(.8)); lathe(fB, [(.06, F+.752), (.12, F+.775), (.11, F+.77), (0, F+.76)], 12, (mt[0]-.05, 0, mt[1]-.08), 'porcelain', shiny(.6))
for i in range(16): a = i*2.4; r = .022*np.sqrt(i); plump(fB, (mt[0]-.05+r*np.sin(a), F+.785+.012*(i < 6), mt[1]-.08+r*np.cos(a)), (.016, .010, .012), ['red', 'blue', 'green', 'gold', 'pink', 'orange', 'white'][i % 7], shiny(.5), e=2.4, nx=4, ny=2)
for i, c in enumerate(('cream', 'blue', 'red')): box(fB, (mt[0]+.05+i*.035, F+.85, mt[1]+.14), (.004, .10, .07), c, .1, .3, faces='xXYzZ')
ws = P['THINGS']['wardrobe']; q = A3(ws[0], 0, ws[1])                                                                             # the carved lamp stand: a bent post with fretwork and a lantern
box(fN, q+A3(0, F+.04, 0), (.14, .04, .14), 'carve', shiny(.5)); tube(fN, [q+A3(-.05, F+.06, 0), q+A3(-.05, F+1.35, 0), q+A3(-.05, F+1.62, 0), q+A3(-.10, F+1.74, 0), q+A3(-.22, F+1.82, 0)], [.026, .024, .024, .022, .016], 6, 'cherryd', shiny(.6)); tube(fN, [q+A3(.09, F+.06, 0), q+A3(.10, F+.8, 0), q+A3(.12, F+1.0, 0), q+A3(.12, F+1.35, 0), q+A3(.05, F+1.47, 0), q+A3(-.05, F+1.46, 0)], .018, 5, 'cherryd', shiny(.6))
for a, b, h, w in ((-.05, .10, .25, 0), (-.05, .10, .42, 0), (-.05, .10, .60, 0), (-.05, .10, .80, 0), (-.05, .08, 1.0, 0), (0, .12, 1.10, 0), (-.05, .06, 1.20, 0), (0, .12, 1.30, 0)): box(fN, q+A3((a+b)/2, F+h, 0), (abs(b-a)/2, .011, .012), 'cherryd', shiny(.5), faces='yYzZ')
for x, a, b in ((.02, 1.0, 1.12), (.06, 1.08, 1.2), (.02, 1.18, 1.32), (.07, 1.22, 1.3)): box(fN, q+A3(x, F+(a+b)/2, 0), (.011, (b-a)/2, .012), 'cherryd', shiny(.5), faces='xXzZ')
tube(fN, [q+A3(-.21, F+1.81, 0), q+A3(-.21, F+1.70, 0)], .005, 3, 'dark'); drum(fN, ws[0]-.21, F+1.40, ws[1], 1, .068, .26); LAMPS.append((ws[0]-.21, F+1.5, ws[1], .6))

# ------------------------------------------------------------------ the statues: soft shapes that grow together, then made light
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ball = [(np.cos(b)*np.sin(a), np.sin(b), np.cos(b)*np.cos(a)) for b in np.linspace(-np.pi/2, np.pi/2, 9) for a in np.linspace(0, TAU, 15)[:-1]]
class Clay:
    def __init__(self): self.b = bmesh.new()
    def hull(self, pts): v = [self.b.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(self.b, input=v); bmesh.ops.delete(self.b, geom=list({g for g in r['geom_interior'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS')
    def egg(self, c, r, M=np.eye(3)): self.hull([A3(*c)+M@(A3(*p)*A3(*(np.broadcast_to(r, 3)))) for p in ball])
    def limb(self, p, q, r, s): self.hull([A3(*p)+A3(*b)*np.broadcast_to(r, 3) for b in ball]+[A3(*q)+A3(*b)*np.broadcast_to(s, 3) for b in ball])
    def stack(self, rings, n=26):                                 # [y, half width, half depth, forward]
        L = [[self.b.verts.new((rx*np.sin(a), y, rz*np.cos(a)+(o[0] if o else 0))) for a in np.arange(n)/n*TAU] for y, rx, rz, *o in rings]
        for a, b in zip(L[:-1], L[1:]): [self.b.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i])) for i in range(n)]
        self.b.faces.new(L[0][::-1]); self.b.faces.new(L[-1])
    def done(self, voxel, faces, smooth=4):
        bmesh.ops.recalc_face_normals(self.b, faces=self.b.faces); me = bpy.data.meshes.new('c'); self.b.to_mesh(me); o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = smooth; m.factor = .5; dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons)*2; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces/n); m.use_collapse_triangulate = True; dg.update(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
        V = np.array([v.co for v in e.vertices]); N_ = np.array([v.normal for v in e.vertices]); F_ = np.array([t.vertices for t in e.loop_triangles]); bpy.data.objects.remove(o); return V, N_, F_
def stand(p, clay, r, w, h, at, yaw, scale, voxel, faces, a, smooth=4):  # the picture from the front lies on the front, the other half of it on the back
    V, N_, F_ = clay.done(voxel, faces, smooth); fn = np.cross(V[F_[:, 1]]-V[F_[:, 0]], V[F_[:, 2]]-V[F_[:, 0]]); M = turn(yaw)
    for back in (0, 1):
        f = F_[(fn[:, 2] < 0) == bool(back)]; k, i = np.unique(f, return_inverse=True); v = V[k]; s = v[:, 0]/w*(-1 if back else 1)+.5; p.add(v*scale@M.T+A3(*at), N_[k]@M.T, uvs(r, np.clip(s, .02, .98)*.5+.5*back, np.clip(v[:, 1]/h, .01, .99)), i.reshape(-1, 3), a)
w = Clay()                                                       # the clay warrior, as tall as a man, his hands behind his back
w.stack([(0, .30, .24), (.05, .30, .24), (.055, .275, .215), (.30, .262, .205), (.62, .238, .185), (.93, .205, .162), (1.0, .20, .158), (1.10, .216, .165), (1.27, .236, .172), (1.40, .222, .150), (1.475, .13, .105), (1.53, .078, .078)]); w.stack([(.955, .222, .176), (.97, .226, .18), (1.045, .222, .176), (1.055, .20, .16)])
w.stack([(1.40, .155, .14, .01), (1.47, .13, .122, .005), (1.525, .108, .102, -.01), (1.53, .08, .08)])
for s in (-1, 1): w.egg((s*.215, 1.385, 0), (.085, .075, .10)); w.limb((s*.25, 1.35, 0), (s*.335, 1.08, -.035), (.080, .08, .092), (.092, .09, .105)); w.limb((s*.335, 1.07, -.035), (s*.13, .93, -.19), (.088, .10, .095), (.06, .09, .055)); w.egg((s*.105, .03, .235), (.062, .035, .075)); w.limb((s*.10, .92, .13), (s*.14, .10, .195), .022, .034)
w.egg((0, .93, -.205), (.10, .055, .045)); tw = P['THINGS']['warrior']; stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .016, 900 if QUICK else 1200, shiny(.12), 3)
w = Clay(); w.stack([(1.49, .07, .072), (1.60, .058, .062)]); w.egg((0, 1.655, .004), (.086, .118, .102)); w.egg((0, 1.578, .040), (.062, .050, .064)); w.egg((0, 1.62, .066), (.066, .035, .040)) # his head apart, so it gets more points: brows, nose, cheeks, moustache, beard
w.limb((0, 1.672, .104), (0, 1.628, .122), (.010, .012, .012), (.019, .012, .014)); [w.egg((s*.090, 1.642, .0), (.015, .038, .022)) for s in (-1, 1)]; w.limb((0, 1.560, .096), (0, 1.478, .100), (.030, .02, .020), (.010, .012, .010))
for s in (-1, 1): w.limb((s*.014, 1.684, .104), (s*.062, 1.694, .080), (.012, .009, .012), (.010, .008, .012)); w.egg((s*.036, 1.662, .088), (.020, .009, .014)); w.limb((s*.008, 1.606, .114), (s*.052, 1.578, .090), (.012, .009, .010), (.008, .007, .008)); w.egg((s*.052, 1.625, .072), (.024, .024, .022))
w.egg((0, 1.592, .098), (.024, .008, .012)); w.stack([(1.712, .088, .100), (1.722, .092, .104), (1.745, .090, .102), (1.755, .074, .082), (1.785, .05, .06, -.01)]); w.egg((0, 1.81, -.012), (.056, .036, .056)); w.stack([(1.815, .040, .044, -.012), (1.885, .054, .056, -.012), (1.90, .046, .048, -.012), (1.905, .03, .03, -.012)])
stand(fV, w, 'warrior', .93, 1.90, (tw[0], F, tw[1]), tw[2], .98, .0065, 500 if QUICK else 600, shiny(.12), 2)
h_ = Clay()                                                      # the hero: a carved bearded warrior with a long blade, on rocks
rg = np.random.default_rng(4)
for i in range(13): a = i*2.39; r_ = .05+.13*np.sqrt(i/13); h_.egg((r_*np.cos(a)*1.25, .035+.02*rg.random(), r_*np.sin(a)*.8), (.07, .055+.03*rg.random(), .06))
for x, y, r_ in ((-.17, .13, .075), (-.19, .22, .06), (-.15, .29, .05), (-.20, .33, .035)): h_.egg((x, y, -.02), (r_*1.1, r_, r_))
h_.stack([(.06, .135, .10), (.12, .125, .095), (.27, .095, .078), (.36, .083, .070), (.40, .088, .074), (.47, .105, .078), (.545, .098, .066), (.575, .05, .045), (.60, .035, .035)]); h_.stack([(.345, .096, .084), (.36, .10, .087), (.385, .094, .08)])
for s in (-1, 1): h_.egg((s*.115, .525, 0), (.045, .042, .052)); h_.limb((s*.05, .22, .04), (s*.085, .075, .075), (.048, .05, .05), (.045, .03, .05))
h_.limb((.125, .51, 0), (.185, .41, .035), .038, .034); h_.limb((.185, .41, .035), (.175, .45, .115), .032, .024); h_.limb((-.125, .51, 0), (-.165, .40, .04), .038, .035); h_.limb((-.165, .40, .04), (-.045, .445, .115), .033, .022); h_.limb((-.17, .39, .02), (-.20, .24, -.01), (.03, .03, .03), (.05, .02, .018)); h_.limb((.18, .39, .02), (.215, .22, -.02), (.03, .03, .03), (.05, .02, .018))
h_.limb((.178, .06, .125), (.172, .80, .115), .009, .009); h_.hull([(.172+dx, y, .115+dz) for dx, y in ((-.012, .66), (-.05, .73), (-.055, .80), (-.02, .87), (.012, .90), (.012, .68)) for dz in (-.008, .008)]); h_.limb((.06, .10, -.05), (.0, .34, -.085), (.09, .03, .02), (.08, .03, .02))
th = P['THINGS']['hero']; hy = 1.165; box(fB, (th[0]-.03, hy-.07, th[1]), (.20, .07, .30), 'carve', shiny(.5), faces='xzZY'); stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], 1.12, .0085, 1000 if QUICK else 1200, shiny(.4), 2)
h_ = Clay(); h_.stack([(.575, .036, .036), (.62, .030, .032)]); h_.egg((0, .652, .010), (.043, .056, .050)); h_.limb((0, .656, .056), (0, .640, .064), (.006, .008, .006), (.010, .007, .008)); h_.limb((0, .622, .048), (.012, .43, .098), (.036, .03, .022), (.014, .03, .012)); h_.limb((.0, .60, .05), (-.03, .47, .085), (.03, .02, .018), (.008, .02, .008)) # head, helmet and the long beard
for s in (-1, 1): h_.limb((s*.008, .634, .058), (s*.036, .585, .055), (.007, .006, .006), (.005, .006, .005)); h_.limb((s*.008, .670, .055), (s*.032, .679, .042), (.006, .005, .006), .005); h_.egg((s*.028, .643, .036), (.014, .014, .014)); h_.limb((s*.036, .705, -.02), (s*.080, .742, -.045), (.012, .008, .008), .005); h_.limb((s*.040, .69, -.03), (s*.062, .57, -.05), (.012, .02, .012), (.018, .02, .010))
h_.stack([(.678, .049, .056), (.690, .053, .060), (.705, .050, .056), (.722, .043, .048), (.742, .026, .030)]); h_.egg((0, .752, -.006), (.018, .026, .018)); h_.egg((0, .700, .052), (.012, .014, .010))
stand(fB, h_, 'hero', .62, .90, (th[0]-.03, hy, th[1]), th[2], 1.12, .0042, 400 if QUICK else 520, shiny(.4), 1)

# ------------------------------------------------------------------ the dishes: plate_<kind> stays, food_<kind> gets less while you eat. Middle at 0,0,0 on the table, the eater sits on the +z side
def plate(k, r=.135): lathe(pile('plate_'+k), [(r*.55, 0), (r*.96, .016), (r, .020), (r*.97, .021), (r*.66, .008), (0, .007)], 18, (0, 0, 0), 'plate', shiny(.7), plan=2*r)
def bowl(k, r=.095, h=.065, c='porcelain', band='blue'): p = pile('plate_'+k); lathe(p, [(r*.45, 0), (r*.5, .008), (r*.82, h*.5), (r, h), (r*.965, h+.002), (r*.90, h*.72), (r*.6, h*.4)], 16, (0, 0, 0), c, shiny(.7)); lathe(p, [(r*.93, h*.78), (r*.985, h*.92)], 16, (0, 0, 0), band, shiny(.7))
def heap(k, r, h, y, tex, zoom=.9, seed=1, n=14, rings=4, rough=.22, p=None, at=(0, 0), a=shiny(.35), gl=1):   # a hill of food, uneven, the picture lies over it
    g = np.random.default_rng(seed); p = p or pile('food_'+k); V, U = [(at[0], y+h, at[1])], [(.5, .5)]
    for i in range(1, rings+1):
        for j in range(n): t = i/rings; w_ = j/n*TAU+(i % 2)*.5*TAU/n; q = r*t*(1+(.08 if i == rings else .02)*g.uniform(-1, 1)); hh = y+h*(1-t**2.2)*(1+rough*g.uniform(-1, 1)); V.append((at[0]+q*np.sin(w_), max(y, hh) if i < rings else y, at[1]+q*np.cos(w_))); U.append((.5+.5*zoom*t*np.sin(w_), .5-.5*zoom*t*np.cos(w_)))
    F_ = [[0, 1+j, 1+(j+1) % n] for j in range(n)]
    for i in range(rings-1):
        for j in range(n): o = 1+i*n; F_ += [[o+j, o+n+j, o+n+(j+1) % n], [o+j, o+n+(j+1) % n, o+(j+1) % n]]
    V, F_, U = np.array(V), np.array(F_), np.array(U); N_ = np.zeros_like(V); c = np.cross(V[F_[:, 1]]-V[F_[:, 0]], V[F_[:, 2]]-V[F_[:, 0]]); [np.add.at(N_, F_[:, i], c) for i in range(3)]; N_ /= np.linalg.norm(N_, axis=1, keepdims=True); p.add(V, N_, uvs(tex, U[:, 0], U[:, 1]), F_, a)
def bit(k, c, h, r, a=.0, yaw=0., e=2.6, nx=6, ny=3, s=None): p = pile('food_'+k); plump(p, c, h, r if s is None else s, shiny(.4), turn(yaw), e=e, nx=nx, ny=ny)
def part(r, x0, y0, x1, y1): q = reg(r); w_, h = q[2]-q[0], q[3]-q[1]; return (q[0]+x0*w_, q[1]+y0*h, q[0]+x1*w_, q[1]+y1*h)
def curl(k, x, y, z, yaw, r=.022, t=.009, c='orange'):            # a shrimp: a curved body, thin at the tail
    w_ = np.linspace(-.3, 3.9, 7); M = turn(yaw); pts = [M@A3(r*np.cos(q), 0, r*np.sin(q))+A3(x, y+.006*np.sin(q), z) for q in w_]; tube(pile('food_'+k), pts, [t*.5, t*1.05, t*1.1, t, t*.8, t*.55, t*.25], 6, c, shiny(.6)); e = pts[-1]; plump(pile('food_'+k), e, (.010, .003, .006), 'tomato', shiny(.5), turn(yaw), e=2, nx=5, ny=2)
g = np.random.default_rng(8)
plate('noodles'); heap('noodles', .098, .042, .009, 'noodle', seed=2)
for i in range(9): a = i*.7+.3; r0 = .028+.05*g.random(); w_ = np.linspace(a, a+1.9, 6); tube(pile('food_noodles'), [(r0*np.sin(q)*(1+.2*np.sin(q*3)), .012+.044*(1-(r0/.1)**2)+.006*np.sin(q*4+i), r0*np.cos(q)) for q in w_], .0036, 3, part('noodle', .40, .40, .60, .60), shiny(.5))
for i in range(5): a = i*1.26; bit('noodles', (.052*np.sin(a), .044, .052*np.cos(a)), (.015, .007, .010), part('crisp', .1, .6, .4, .9), yaw=a)
for i in range(6): a = i*1.05+.5; bit('noodles', (.036*np.sin(a), .052, .036*np.cos(a)), (.014, .003, .003), ['orange', 'stem', 'orange', 'stem', 'tomato', 'stem'][i], yaw=a*2, nx=4, ny=2)
bowl('curry', .105, .055); heap('curry', .092, .012, .036, 'curry', seed=3, rough=.6)
for i in range(6): a = i*1.05; bit('curry', (.048*np.sin(a), .048, .048*np.cos(a)), (.019, .010, .014), part('curry', .32, .30, .55, .45), yaw=a)
for i in range(6): a = i*1.05+.5; bit('curry', (.036*np.sin(a), .052, .036*np.cos(a)), (.016, .004, .005), ['red', 'stem', 'orange', 'red', 'stem', 'cream'][i], yaw=a*2.2, nx=4, ny=2)
plate('rice'); heap('rice', .090, .050, .009, 'rice', seed=4, rough=.12)
for i in range(4): a = i*1.57+.4; curl('rice', .040*np.sin(a), .054, .040*np.cos(a), a, .014, .006)
for i in range(7): a = i*.9; bit('rice', (.055*np.sin(a), .042, .055*np.cos(a)), (.005, .005, .005), ['stem', 'orange', 'stem', 'gold', 'stem', 'red', 'gold'][i], nx=5, ny=2)
plate('babi'); lathe(pile('food_babi'), [(.092, .0095), (.0, .0125)], 16, (0, 0, 0), 'babi', shiny(.8), plan=.4)
for i in range(7): x = -.060+i*.020; pp = pile('food_babi'); M = turn(.08*(i % 3-1))@np.array([[np.cos(.5), np.sin(.5), 0], [-np.sin(.5), np.cos(.5), 0], [0, 0, 1]]); plump(pp, (x, .026, .004*(i % 2)), (.0085, .016, .044), part('babi', .24+i*.07, .30, .31+i*.07, .70), shiny(.75), M, e=5, nx=8, ny=3)
for i in range(5): bit('babi', (-.05+i*.025, .043, .03-.015*(i % 3)), (.006, .002, .003), 'stem', yaw=i, nx=4, ny=2)
plate('scampi'); heap('scampi', .094, .022, .009, 'wok', seed=5, rough=.4)
for i in range(6): a = i*1.047; curl('scampi', .054*np.sin(a), .032, .054*np.cos(a), a+1.6, .022, .0098)
curl('scampi', 0, .042, 0, .6, .022, .0098)
for i in range(5): a = i*1.26+.5; bit('scampi', (.028*np.sin(a), .036, .028*np.cos(a)), (.012, .008, .010), ['dkgreen', 'orange', 'stem', 'red', 'dkgreen'][i], yaw=a, e=2.2)
p = pile('plate_dumplings'); lathe(p, [(.098, 0), (.10, .002), (.10, .043), (.093, .045), (.092, .018), (0, .018)], 18, (0, 0, 0), 'yellow', shiny(.3), s=(0, 1)); [lathe(p, [(.1015, y_), (.1015, y_+.007)], 18, (0, 0, 0), 'mud', shiny(.2)) for y_ in (.004, .034)]; lathe(p, [(.086, .019), (0, .0205)], 12, (0, 0, 0), 'stem', 0)
for i in range(6): # steamed dumplings with pleats
    a = i*TAU/5; c = (.056*np.sin(a), 0, .056*np.cos(a)) if i < 5 else (0, 0, 0); n = 10; prof = [(.019, .020), (.026, .030), (.023, .043), (.010, .053), (.004, .058), (0, .054)]; pl = pile('food_dumplings'); k0 = len(pl.V); lathe(pl, prof, n, c, part('crisp', 0, .52, 1, .98), shiny(.5)); V = pl.V[k0]; m = V-A3(*c); w_ = np.arctan2(m[:, 0], m[:, 2]); pl.V[k0] = A3(*c)+m*np.stack([1+.13*np.cos(w_*5)*(m[:, 1] > .035), np.ones(len(m)), 1+.13*np.cos(w_*5)*(m[:, 1] > .035)], -1)
bowl('soup', .090, .068, 'porcelain', 'red'); lathe(pile('food_soup'), [(.080, .050), (0, .0505)], 16, (0, 0, 0), 'broth', shiny(1), plan=.17); p = pile('plate_soup'); tube(p, [(.035, .062, .01), (.075, .078, .03), (.115, .098, .05)], [.012, .006, .006], 5, 'porcelain', shiny(.7))
for i in range(3): a = i*2.1; pl = pile('food_soup'); plump(pl, (.034*np.sin(a), .053, .034*np.cos(a)), (.020, .009, .014), part('crisp', .1, .55, .9, .95), shiny(.6), turn(a), e=2.2, nx=8, ny=3)
for i in range(6): a = i*1.05+.4; bit('soup', (.055*np.sin(a), .0525, .055*np.cos(a)), (.008, .002, .005), ['stem', 'orange', 'stem', 'dkgreen', 'stem', 'orange'][i], yaw=a, nx=6, ny=2)
plate('duck'); lathe(pile('food_duck'), [(.093, .0095), (0, .0115)], 16, (0, 0, 0), 'duck', shiny(.8), plan=.55); heap('duck', .064, .026, .010, part('duck', .1, .05, .9, .4), seed=6, rough=.3)
for i in range(4): pl = pile('food_duck'); M = turn(.1*i)@np.array([[np.cos(.30), np.sin(.30), 0], [-np.sin(.30), np.cos(.30), 0], [0, 0, 1]]); lathe(pl, [(.030, -.003), (.031, .002), (0, .003)], 14, (-.034+i*.023, .040+.003*(i % 2), 0), part('duck', .24, .32, .60, .68), shiny(.6), M=M, plan=.068)
plate('rolls'); 
for i in range(5): # spring rolls, two on top; salad and a little bowl of red sauce
    y_, z_ = (.020, -.030+i*.026) if i < 3 else (.041, -.017+(i-3)*.026); w_ = .3 if i > 2 else .1; tube(pile('food_rolls'), [(-.054*np.cos(w_)-.018, y_, z_+.054*np.sin(w_)), (-.05*np.cos(w_)-.018, y_, z_+.05*np.sin(w_)), (.05*np.cos(w_)-.018, y_, z_-.05*np.sin(w_)), (.054*np.cos(w_)-.018, y_, z_-.054*np.sin(w_))], [.003, .0125, .0125, .003], 8, part('crisp', .05, .02, .9, .46), shiny(.4))
lathe(pile('plate_rolls'), [(.016, .010), (.026, .030), (.023, .029), (.0, .024)], 10, (.072, 0, .020), 'porcelain', shiny(.6)); lathe(pile('food_rolls'), [(.022, .0275), (0, .028)], 10, (.072, 0, .020), 'red', shiny(1))
for i in range(6): a = i*1.05; bit('rolls', (.070+.016*np.sin(a), .017, -.044+.014*np.cos(a)), (.014, .008, .010), ['dkgreen', 'stem', 'stem', 'orange', 'dkgreen', 'tomato'][i], yaw=a, e=2.2)
p = pile('plate_drink'); lathe(p, [(.028, 0), (.030, .004), (.034, .135), (.032, .136)], 12, (0, 0, 0), 'ice', [shiny(1), shiny(1), shiny(1), glow(.3)]); lathe(pile('food_drink'), [(.0295, .006), (.0345, .112), (0, .113)], 12, (0, 0, 0), 'orange', [glow(.10), glow(.22), glow(.18)]); tube(p, [(.008, .02, 0), (.022, .19, -.01), (.036, .205, -.012)], .0032, 4, 'red', shiny(.6)); lathe(p, [(0, -.003), (.024, -.002), (.024, .002), (0, .003)], 12, (.034, .137, 0), 'gold', shiny(.5), M=np.array([[0, 1, 0], [1, 0, 0], [0, 0, 1.]])@turn(0)); bit('drink', (-.008, .115, .008), (.011, .009, .010), 'ice', e=4)

# the same dishes with few triangles, for tables further away
def far(k, tex, r=.135, h=.03, bowl=0, y=.009, rr=.092): p = pile('far_'+k); lathe(p, [(r*.5, 0), (r, bowl), (r*.9, bowl*.7)] if bowl else [(r*.6, 0), (r, .02), (0, .008)], 9, (0, 0, 0), 'yellow' if k == 'dumplings' else 'porcelain' if bowl else 'plate', shiny(.6), plan=None if bowl else 2*r); heap(k, rr, h, y, tex, n=8, rings=2, rough=.1, p=p)
far('noodles', 'noodle', h=.04); far('curry', 'curry', .105, .014, .055, .036); far('rice', 'rice', h=.048); far('babi', 'babi'); far('scampi', 'wok', h=.035); far('dumplings', part('crisp', 0, .52, 1, .98), .10, .02, .044, .03); far('soup', 'broth', .09, .004, .068, .048, .08); far('duck', 'duck'); far('rolls', 'crisp', h=.035)
p = pile('far_drink'); lathe(p, [(.028, 0), (.0335, .112), (0, .113)], 6, (0, 0, 0), 'orange', glow(.15)); lathe(p, [(.0335, .112), (.034, .136)], 6, (0, 0, 0), 'ice', shiny(1))

# ------------------------------------------------------------------ the light: from every point rays go out; what reaches a window sees daylight
ROOMS_ = [k for k in piles if k.startswith(('room_', 'floor', 'ceil'))]; parts = {k: v.done() for k, v in piles.items()}
def world(): # everything that stands in the rooms, also the chairs
    Vs, Fs, n = [], [], 0
    for k in ROOMS_: Vs.append(parts[k]['V']); Fs.append(parts[k]['F']+n); n += len(Vs[-1])
    for x, z, yaw, arm in seats: q = parts['armchair' if arm else 'chair']; Vs.append(q['V']@turn(yaw).T+A3(x, F, z)); Fs.append(q['F']+n); n += len(Vs[-1])
    return BVHTree.FromPolygons(np.concatenate(Vs).tolist(), np.concatenate(Fs).tolist())
tree = world(); K = 20 if QUICK else 72; gi = np.arange(K)+.5; ph = gi*2.399963; ct = np.sqrt(1-gi/K); hemi = np.stack([np.sqrt(1-ct**2)*np.cos(ph), np.sqrt(1-ct**2)*np.sin(ph), ct], -1); SUN = Vector((-.42, .72, .56)).normalized(); ray = tree.ray_cast
def bake(V, N_, sun=False, off=.012):
    out = np.zeros((len(V), 3)); up = np.where(np.abs(N_[:, 1:2]) < .9, A3(0, 1, 0)[None], A3(1, 0, 0)[None]); X = np.cross(up, N_); X /= np.linalg.norm(X, axis=1, keepdims=True); Y_ = np.cross(N_, X)
    for i in range(len(V)):
        o = Vector(V[i]+N_[i]*off); D_ = hemi[:, :1]*X[i]+hemi[:, 1:2]*Y_[i]+hemi[:, 2:]*N_[i]; ao = day = 0.
        for d in D_:
            r_ = ray(o, Vector(d), 40.)
            if r_[0] is None: ao += 1; day += 1. if d[1] > 0 else .6
            else: ao += min(1., r_[3]/1.1)**.7
        lamp = 0.
        for lx, ly, lz, lw in LAMPS:
            q = A3(lx, ly, lz)-V[i]; l2 = q@q
            if l2 > 64: continue
            l_ = np.sqrt(l2); q /= l_; c = max(0., (q@N_[i]+.25)/1.25)
            if c > 0 and (l_ < .3 or ray(o, Vector(q), l_-.24)[0] is None): lamp += lw*c/(.5+l2*.55)
        if sun and ray(o, SUN, 60.)[0] is None: day += K*.55
        out[i] = ao/K, day/K, lamp
    return out
def tone(b): return np.stack([np.clip(b[:, 0], 0, 1)**1.15, np.clip(1-np.exp(-b[:, 1]*3.2), 0, 1), np.clip(1-np.exp(-b[:, 2]*.62), 0, 1)], -1)
import time; t0 = time.time(); np.random.seed(1)
for k, q in parts.items():
    bad = np.linalg.norm(q['N'], axis=1) < .5; q['N'][bad] = (0, 1, 0); e = q['V'][q['F']]; l = np.linalg.norm(e-np.roll(e, 1, 1), axis=2).max(1); [print('LONG', k, e[i].round(2).tolist()) for i in np.where((l > 8.5) | (e[..., 0].max(1) > .4))[0][:4]]
    if k in ROOMS_ and not k.startswith('floor'): q['L'] = tone(bake(q['B'], q['N'])); thin = np.isclose(q['A'], .001); q['L'][thin, 1] = .8; q['A'][thin] = 0
    elif k in ('chair', 'armchair'): # darker where seat, back and floor come close to each other
        t2 = BVHTree.FromPolygons(np.r_[q['V'], [[-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]]].tolist(), q['F'].tolist()+[[len(q['V'])+a for a in f] for f in ((0, 2, 1), (0, 3, 2))]); tree_, ray = ray, t2.ray_cast; b = np.clip(bake(q['V'], q['N'])[:, 0]*1.12, .25, 1)**1.3; ray = tree_; q['L'] = np.stack([b, np.ones_like(b), np.ones_like(b)], -1)
    else: y_ = q['V'][:, 1]; b = np.clip(.72+.28*(y_-y_.min())/max(np.ptp(y_), .001)*1.4, 0, 1) if k != 'glass' else np.ones(len(y_)); q['L'] = np.stack([b, np.ones_like(b), np.ones_like(b)], -1)
sit = tone(bake(A3(*[0]*3)+np.array([[s[0], TOP+.12, s[1]] for s in seats]), np.tile(A3(0, 1, 0), (len(seats), 1)))); print('light on the points', round(time.time()-t0), 's')
LX, LZ, LW, LH = -13.2, -9., 13.6, 18.8; st = .16 if QUICK else .06; nx, nz = round(LW/st), round(LH/st); lm = np.zeros((nz, nx, 3)); inr = lambda x, z: any(b[0]-.12 < x < b[2]+.12 and b[1]-.12 < z < b[3]+.12 for b in RM.values()); pts = [(j, i) for j in range(nz) for i in range(nx) if inr(LX+(i+.5)*st, LZ+(j+.5)*st)]
L_ = tone(bake(np.array([[LX+(i+.5)*st, F+.002, LZ+(j+.5)*st] for j, i in pts]), np.tile(A3(0, 1, 0), (len(pts), 1)), True)); have = np.zeros((nz, nx), bool)
for (j, i), v in zip(pts, L_): lm[j, i] = v; have[j, i] = True
from scipy import ndimage as nd
near = nd.distance_transform_edt(~have, return_distances=False, return_indices=True); lm = lm[tuple(near)]; lm = np.stack([nd.gaussian_filter(lm[..., c], .7) for c in range(3)], -1); print('light on the floor', round(time.time()-t0), 's')

# ------------------------------------------------------------------ write it down
enc = lambda x: np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)                                            # the sheet is read as colour, the light in it must come out as it went in
DST = f'{WEB}/assets'; A = T.paint(enc(lm))[:SHEET[1]]; im = Image.fromarray((np.clip(A, 0, 1)*255).astype('u1'), 'RGBA')
im.save(f'{DST}/resto_in.webp', 'WEBP', quality=77, method=6, exact=True, alpha_quality=70); sm = Image.merge('RGBA', [c.resize((SHEET[0]//2, SHEET[1]//2), Image.LANCZOS) for c in im.split()]); sm.save(f'{DST}/resto_in_s.webp', 'WEBP', quality=82, method=6, exact=True, alpha_quality=70)
def weld(q): # points that are the same become one
    k = np.c_[np.round(q['V']*4000), np.round(q['N']*60), np.round(q['U']*9000), np.round(q['A']*250), np.round(q['L']*250)].astype(int); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); F_ = inv.ravel()[q['F']]; ok = (F_[:, 0] != F_[:, 1]) & (F_[:, 1] != F_[:, 2]) & (F_[:, 0] != F_[:, 2]); return {**{a: q[a][i] for a in 'VNUAL'}, 'F': F_[ok], 'name': q['name']}
out = []
for k, q in parts.items(): q = weld(q) if not k.startswith('floor') else {**q, 'L': np.ones((len(q['V']), 3))}; big = k.startswith(('room_', 'floor', 'ceil')) or k == 'glass'; out.append(dict(name=k, V=(np.round(q['V'], 3) if k.startswith('room') else q['V'])/(4 if big else 1/4), N=q['N'], U=q['U'], F=q['F'], C=np.c_[q['L'], q['A']]))
pack(out, dict(seats=[[*np.round(s[:3], 4).tolist(), int(s[3]), *np.round(l[1:], 3).tolist()] for s, l in zip(seats, sit)], light=[LX, LZ, LW, LH], size=SHEET, regions={k: R[k] for k in ('light', 'marble')}), f'{DST}/resto_in.pack')
c = {k: len(q['F']) for k, q in ((o['name'], o) for o in out)}; print(c); print('rooms', sum(v for k, v in c.items() if k.startswith(('room', 'floor', 'ceil'))), 'glass', c['glass'], 'chairs', sum(c['armchair' if s[3] else 'chair'] for s in seats), {k: os.path.getsize(f'{DST}/resto_in{k}')//1000 for k in ('.pack', '.webp', '_s.webp')}, 'kB')
if 'count' in sys.argv: src = open(__file__).read().split('\n'); [print(n, *k, src[k[1]-1][:110]) for k, n in sorted(Pile.count.items(), key=lambda q: -q[1])[:40]]
