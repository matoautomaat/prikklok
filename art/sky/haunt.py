"""WOLKENTUIN, the haunted house: the house, its rooms, the garden and what stands in them, in real size, made from the plan in places/haunt.js.

    <python with bpy numpy scipy pillow> haunt.py [quick]      -> web/sky/assets/haunt.pack, haunt.webp, haunt_s.webp
x east, z south, y up, metres. Walls are one-sided: from behind you look into the room. One painted sheet (haunt_tex.py).
Colour of a point: red = how open it lies, green = moonlight that comes in through the windows (outside: whether the moon sees it), blue = the lamps of the
room when a candle brought it back to life; alpha: below a half how it shines, above a half how much light it gives itself (green 1: the moon, blue 1: a lamp).
Meshes: in_<room>, ext (the house from outside), fx_<room> (moonlight, seen through), and loose things that echo/haunt.js puts down and moves."""
import os, sys, json, subprocess, time, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = f'{HERE}/../../web/sky'; QUICK = 'quick' in sys.argv
import haunt_tex as T
from haunt_tex import R, flat
from pack3d import pack
from PIL import Image
P = json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/haunt.js').then(m=>console.log(JSON.stringify({{...m}})))"]))
ROOMS, DOORS, WINDOWS, STAIRS, LEV = P['ROOMS'], P['DOORS'], P['WINDOWS'], {s['id']: s for s in P['STAIRS']}, P['LEVEL']; G, F1, AT, B = LEV['ground'], LEV['first'], LEV['attic'], LEV['cellar']
SHEET, TAU = (T.N, T.NH), np.pi*2; A3 = lambda *p: np.array(p, float); rng = np.random.default_rng(5)
NX, NY, NZ = A3(1, 0, 0), A3(0, 1, 0), A3(0, 0, 1)

# ------------------------------------------------------------------ the kit
class Pile:
    def __init__(self, name): self.name, self.V, self.N, self.U, self.F, self.A, self.G, self.n = name, [], [], [], [], [], [], 0
    def add(self, V, N, U, F_, a=0., g=-1.):                                    # a: shine or glow; g: what kind of light it gives (1 moon, 0 lamp)
        V = np.asarray(V, float); self.V.append(V); self.N.append(np.asarray(N, float)); self.U.append(np.asarray(U, float)); self.F.append(np.asarray(F_, int).reshape(-1, 3)+self.n); self.A.append(np.broadcast_to(np.asarray(a, float), (len(V),)).copy()); self.G.append(np.full(len(V), float(g))); self.n += len(V)
    def done(self): return dict(name=self.name, V=np.concatenate(self.V), N=np.concatenate(self.N), U=np.concatenate(self.U), F=np.concatenate(self.F), A=np.concatenate(self.A), G=np.concatenate(self.G))
piles = {}
def pile(name): return piles.setdefault(name, Pile(name))
shiny = lambda g: g*.49
glow = lambda e: .51+e*.49
def reg(r): return R[r] if r in R else flat(r)
def part(r, x0, y0, x1, y1): q = reg(r); w, h = q[2]-q[0], q[3]-q[1]; return (q[0]+x0*w, q[1]+y0*h, q[0]+x1*w, q[1]+y1*h)
def uvs(r, s, t, inset=1.): x0, y0, x1, y1 = reg(r) if isinstance(r, str) else r; s, t = np.asarray(s, float), np.asarray(t, float); return np.stack([(x0+inset+s*(x1-x0-2*inset))/SHEET[0], (y1-inset-t*(y1-y0-2*inset))/SHEET[1]], -1)   # s right, t up
def quad(p, o, u, v, r, a=0., nu=1, nv=1, s=(0, 1), t=(0, 1), g=-1., two=False):
    o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); i, j = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1)); i, j = i.ravel(), j.ravel(); V = o+i[:, None]*u+j[:, None]*v
    k = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3); U = uvs(r, s[0]+i*(s[1]-s[0]), t[0]+j*(t[1]-t[0])); p.add(V, np.tile(n, (len(V), 1)), U, q, a, g)
    if two: p.add(V, np.tile(-n, (len(V), 1)), U, q[:, ::-1], a, g)
def cover(p, o, u, v, L, H, r, tw, th, holes=(), a=0., step=1.6, u0=0., v0=0., turn=False, whole=False):
    """a flat piece L x H from o along the unit directions u and v, covered with a piece of the sheet that repeats every tw x th metres; holes: [a0, a1, b0, b1]"""
    o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v)
    if len(holes) and not whole: # one strip per window or door, and the plain wall between them: far fewer points
        sp = []
        for a0, a1 in sorted((max(0., h[0]), min(L, h[1])) for h in holes if h[1] > 0 and h[0] < L):
            if sp and a0 <= sp[-1][1]+.05: sp[-1][1] = max(sp[-1][1], a1)
            else: sp.append([a0, a1])
        x = 0.
        for a0, a1 in sp+[[L, L]]:
            if a0-x > 1e-3: cover(p, o+u*x, u, v, a0-x, H, r, tw, th, (), a, step, u0+x, v0, turn)
            if a1-a0 > 1e-3: cover(p, o+u*a0, u, v, a1-a0, H, r, tw, th, [[h[0]-a0, h[1]-a0, h[2], h[3]] for h in holes if h[1] > a0 and h[0] < a1], a, step, u0+a0, v0, turn, True)
            x = a1
        return
    def cuts(L, t0, tt, hs): c = {0., L} | {np.clip(q, 0, L) for h in hs for q in h} | {k*tt-t0 for k in range(int(np.ceil((L+t0)/tt))+1) if 0 < k*tt-t0 < L}; c = sorted(c); c = [c[0]]+[q for i, q in enumerate(c[1:]) if q-c[i] > 1e-4]; out = []; [out.extend(np.linspace(x, y, max(1, int(np.ceil((y-x)/step-.15)))+1)[:-1]) for x, y in zip(c[:-1], c[1:])]; return out+[c[-1]]
    xs, ys = cuts(L, u0 % tw, tw, [h[:2] for h in holes]), cuts(H, v0 % th, th, [h[2:] for h in holes]); V, U, F_ = [], [], []
    for x0, x1 in zip(xs[:-1], xs[1:]):
        for y0, y1 in zip(ys[:-1], ys[1:]):
            if x1-x0 < 1e-4 or y1-y0 < 1e-4 or any(h[0]-1e-3 < (x0+x1)/2 < h[1]+1e-3 and h[2]-1e-3 < (y0+y1)/2 < h[3]+1e-3 for h in holes): continue
            k = len(V); s0, t0 = ((x0+u0)/tw) % 1, ((y0+v0)/th) % 1; s0, t0 = (0 if s0 > .9999 else s0), (0 if t0 > .9999 else t0); s1, t1 = s0+(x1-x0)/tw, t0+(y1-y0)/th
            for x, y, s, t in ((x0, y0, s0, t0), (x1, y0, s1, t0), (x1, y1, s1, t1), (x0, y1, s0, t1)): V.append(o+u*x+v*y); U.append((t, s) if turn else (s, t))
            F_ += [[k, k+1, k+2], [k, k+2, k+3]]
    if V: U = np.array(U); p.add(V, np.tile(n, (len(V), 1)), uvs(r, U[:, 0], U[:, 1]), F_, a)
def rot(yaw): c, s = np.cos(yaw), np.sin(yaw); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def tip(ax, a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) if ax == 'x' else np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def box(p, c, h, r, a=0., M=None, faces='xXyYzZ', rs=None, st=None, g=-1.):      # c middle, h half sizes; small letter = the low side; st: how much of the piece (s, t) a face takes, so grain does not stretch
    M = np.eye(3) if M is None else M; c = A3(*c); hx, hy, hz = h; rs = rs or {}
    D = dict(X=((hx, -hy, hz), (0, 0, -2*hz), (0, 2*hy, 0)), x=((-hx, -hy, -hz), (0, 0, 2*hz), (0, 2*hy, 0)), Z=((-hx, -hy, hz), (2*hx, 0, 0), (0, 2*hy, 0)), z=((hx, -hy, -hz), (-2*hx, 0, 0), (0, 2*hy, 0)), Y=((-hx, hy, hz), (2*hx, 0, 0), (0, 0, -2*hz)), y=((-hx, -hy, -hz), (2*hx, 0, 0), (0, 0, 2*hz)))
    for f in faces:
        o, u, v = D[f]; q = rs.get(f, r); s = t = (0, 1)
        if q in ('wood', 'panel') and q == 'wood': lu, lv = np.linalg.norm(u), np.linalg.norm(v); k = (hx*7.3+hy*3.1+c[0]) % .3; s, t = (k, min(1, k+lu/1.4)), (0, min(1, lv/1.4))
        quad(p, c+M@A3(*o), M@A3(*u), M@A3(*v), q, a, s=s, t=t, g=g)
def plump(p, c, h, r, a=0., M=None, e=5., nx=8, ny=4, g=-1.):                     # a cushion: a squeezed ball with flat sides
    M = np.eye(3) if M is None else M; u = (np.arange(nx)+.5)/nx*TAU; v = np.linspace(-np.pi/2, np.pi/2, ny+1); sp = lambda x: np.sign(x)*np.abs(x)**(2/e); S = np.array([[sp(np.cos(q))*sp(np.cos(w)), sp(np.sin(q)), sp(np.cos(q))*sp(np.sin(w))] for q in v for w in u]); V = S*A3(*h); N_ = np.sign(S)*np.abs(S)**(e-1)/A3(*h); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-6); F_ = []
    for i in range(ny):
        for j in range(nx): o, q, w, z = i*nx+j, i*nx+(j+1) % nx, (i+1)*nx+j, (i+1)*nx+(j+1) % nx; F_ += [[o, w, q], [q, w, z]]
    p.add(V@M.T+A3(*c), N_@M.T, uvs(r, S[:, 0]*.5+.5, S[:, 1]*.5+.5), F_, a, g)
def lathe(p, prof, seg, at, r, a=0., M=None, s=(0, 1), arc=TAU, start=0., v=None, plan=None, squash=(1, 1), g=-1.): # prof: [radius, height] from below to above, seen from outside; plan: the picture lies on it from above, so wide
    M = np.eye(3) if M is None else M; q = np.array(prof, float); m = seg+1; w = start+np.arange(m)/seg*arc; d = np.gradient(q, axis=0) if len(q) > 1 else np.zeros_like(q); nr, ny = d[:, 1], -d[:, 0]; l = np.maximum(np.hypot(nr, ny), 1e-6); nr, ny = nr/l, ny/l
    V = np.stack([np.outer(q[:, 0], np.sin(w))*squash[0], np.repeat(q[:, 1:2], m, 1), np.outer(q[:, 0], np.cos(w))*squash[1]], -1).reshape(-1, 3); N_ = np.stack([np.outer(nr, np.sin(w)), np.repeat(ny[:, None], m, 1), np.outer(nr, np.cos(w))], -1).reshape(-1, 3); F_ = []
    for i in range(len(q)-1):
        for j in range(seg):
            o, k, e, z = i*m+j, i*m+j+1, (i+1)*m+j, (i+1)*m+j+1
            if q[i, 0] > 1e-6: F_.append([o, k, z])
            if q[i+1, 0] > 1e-6: F_.append([o, z, e])
    h = q[:, 1]; vv = (h-h.min())/max(np.ptp(h), 1e-6) if v is None else np.array(v, float); U = uvs(r, s[0]+np.tile(np.arange(m)/seg, len(q))*(s[1]-s[0]), np.repeat(vv, m)) if plan is None else uvs(r, .5+V[:, 0]/plan, .5-V[:, 2]/plan)
    p.add(V@M.T+A3(*at), N_@M.T, U, F_, np.repeat(np.broadcast_to(np.asarray(a, float), (len(q),)), m), g)
def tube(p, pts, rad, seg, r, a=0., s=(0, 1), t=None, g=-1.):                     # along points; rad one number or one for every point
    pts = np.array(pts, float); n = len(pts); rad = np.broadcast_to(np.asarray(rad, float), (n,)); d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = NY if abs(d[0][1]) < .9 else NX; V, N_, U = [], [], []; t = t or (0, 1)
    for i in range(n):
        x = np.cross(up, d[i]); x /= max(np.linalg.norm(x), 1e-9); y = np.cross(d[i], x); up = y
        for j in range(seg+1): w = j/seg*TAU; q = np.cos(w)*x+np.sin(w)*y; V.append(pts[i]+q*rad[i]); N_.append(q); U.append((s[0]+j/seg*(s[1]-s[0]), t[0]+i/(n-1)*(t[1]-t[0])))
    F_ = []; m = seg+1
    for i in range(n-1):
        for j in range(seg): o = i*m+j; F_ += [[o, o+1, o+m+1], [o, o+m+1, o+m]]
    U = np.array(U); p.add(V, N_, uvs(r, U[:, 0], U[:, 1]), F_, a, g)
def sheet3(p, f, nu, nv, r, a=0., s=(0, 1), t=(0, 1), two=False, g=-1.):          # a bent surface: f(i, j) -> point, i and j 0..1
    i, j = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1)); V = np.array([f(x, y) for x, y in zip(i.ravel(), j.ravel())], float).reshape(nv+1, nu+1, 3); du, dv = np.gradient(V, axis=1), np.gradient(V, axis=0); n = np.cross(du, dv); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    k = np.arange((nu+1)*(nv+1)).reshape(nv+1, nu+1); q = np.stack([k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[:-1, :-1], k[1:, 1:], k[1:, :-1]], -1).reshape(-1, 3); U = uvs(r, s[0]+i.ravel()*(s[1]-s[0]), t[0]+j.ravel()*(t[1]-t[0])); p.add(V.reshape(-1, 3), n.reshape(-1, 3), U, q, a, g)
    if two: p.add(V.reshape(-1, 3), -n.reshape(-1, 3), U, q[:, ::-1], a, g)

# ------------------------------------------------------------------ the rooms: walls, floor, ceiling, doors, windows
LOOK = { # wallpaper, how high the wood goes, floor, ceiling
    'hall': ('papG', 1.05, 'checker', 'plaster'), 'dining': ('papR', 1.05, 'boards', 'plaster'), 'kitchen': ('plaster', 0, 'flag', 'wood'), 'library': ('panel', 0, 'boards', 'wood'), 'music': ('papP', .9, 'boards', 'plaster'), 'back': ('papG', 1.05, 'flag', 'plaster'), 'west': ('papG', 0, None, None),
    'run1': ('papG', .95, 'boards', 'plaster'), 'run2': ('papG', .87, 'boards', 'plaster'), 'run3': ('papG', .79, 'boards', 'plaster'), 'run4': ('papG', .71, 'boards', 'plaster'), 'child': ('papB', .8, 'boards', 'plaster'), 'jars': ('stone', 0, 'flag', 'stone'), 'vault': ('stone', 0, 'flag', 'stone'), 'down': ('stone', 0, None, None), 'trench': ('stone', 0, None, None)}
MESH = lambda n: 'in_run' if n.startswith('run') else 'in_attic' if n in ('attic', 'nook') else 'in_jars' if n == 'down' else 'in_vault' if n == 'trench' else 'in_'+n
PAPER = dict(papG=(2.3, 2.3), papR=(2.3, 2.3), papB=(2.1, 2.1), papP=(2.4, 2.4), plaster=(3., 3.), panel=(1.25, 1.2), stone=(3.2, 1.6), wood=(1.9, 1.9), boards=(2.7, 1.35), checker=(2.2, 2.2), flag=(2.1, 2.1), brick=(3.2, 1.6))
panes = []                                                                    # the glass: what the light comes through
def side(r, s):                                                               # start, direction to the right as seen from inside, normal into the room, length
    x0, x1, z0, z1 = r['x0'], r['x1'], r['z0'], r['z1']; return dict(n=(A3(x0, 0, z0), NX, NZ, x1-x0), s=(A3(x1, 0, z1), -NX, -NZ, x1-x0), e=(A3(x1, 0, z0), NZ, -NX, z1-z0), w=(A3(x0, 0, z1), -NZ, NX, z1-z0))[s]
def along(r, s, q): return q-r['x0'] if s == 'n' else r['x1']-q if s == 's' else q-r['z0'] if s == 'e' else r['z1']-q
def moonpane(p, o, u, n, w, y0, y1, deep=.2):                                  # a window: glass in a deep hole, stone round it
    a = o+A3(0, y0, 0); H = y1-y0; c = a-n*deep; quad(p, c, u*w, NY*H, 'pane', glow(.62), 1, 1, g=1); panes.append((c+n*.02, u*w, NY*H, n))
    quad(p, a, -n*deep, NY*H, 'stoned', 0, t=(0, 1)); quad(p, a+u*w-n*deep, n*deep, NY*H, 'stoned', 0); quad(p, c, n*deep*1.0, u*w, 'stone', 0) if False else quad(p, a-n*deep, u*w*0+n*deep*0+u*w, n*0+n*deep, 'stone', shiny(.3)) if False else None
    quad(p, a+NZ*0, u*w, -n*deep, 'stone', shiny(.3)); quad(p, c+NY*H, u*w, n*deep, 'stoned', 0)
    for x, l, v in ((-.07, .07, 0), (w, .07, 0)): box_(p, a+u*(x+l/2)+NY*H/2+n*.03, u, NY, n, (l/2+.02, H/2+.09, .035), 'woodd')
    box_(p, a+u*w/2+NY*(H+.05)+n*.05, u, NY, n, (w/2+.16, .07, .06), 'woodd'); box_(p, a+u*w/2-NY*.04+n*.07, u, NY, n, (w/2+.16, .045, .09), 'woodd', shiny(.4))
def box_(p, c, u, v, n, h, r, a=0., faces='xXyYZ', **o): box(p, c, h, r, a, M=np.stack([u, v, n], 1), faces=faces, **o)
def curtain(p, o, u, n, x, w, y0, y1, r='cloth'):                                 # a cloth that hangs in folds
    H = y1-y0; sheet3(p, lambda i, j: o+u*(x+w*i)+NY*(y0+H*j)+n*(.10+.045*np.sin(i*19+j*1.7)), 9, 3, r, s=(0, .9))
for name, r in ROOMS.items():
    if name in ('attic', 'nook'): continue
    p = pile(MESH(name)); pap, dado, flo, cei = LOOK[name]; y0, y1 = r['y0'], r['y1']; H = y1-y0
    for s in 'nsew':
        if s in r.get('free', ''): continue
        o, u, n, L = side(r, s); ns = s in 'ns'; at = r['z0'] if s == 'n' else r['z1'] if s == 's' else r['x1'] if s == 'e' else r['x0']; holes = []; dh = []
        for d in DOORS:
            if (d['ax'] == 'z') == ns and name in (d['a'], d['b']) and abs((d['z'] if ns else d['x'])-at) < d['deep']/2+.2:
                m = along(r, s, d['x'] if ns else d['z']); q = [m-d['w']/2, m+d['w']/2, d['y']-y0, d['y']-y0+d['h']]; holes.append(q); dh.append(q)
        if name == 'jars' and s == 'e': holes.append([0., 2., 0., H])         # the foot of the cellar stairs is open
        for w in WINDOWS:
            if w[0] == name and w[1] == s: m = along(r, s, w[2]); q = [m-w[3]/2, m+w[3]/2, w[4], w[5]]; holes.append(q); moonpane(p, o+u*q[0]+A3(0, y0, 0), u, n, w[3], w[4], w[5])
        o = o+A3(0, y0, 0); tw, th = PAPER[pap]; lo = 0
        if dado: cover(p, o, u, NY, L, dado, 'panel', 1.25, dado, holes, shiny(.35)); lo = dado
        band = .32 if pap.startswith('pap') else 0; hs = [[h[0], h[1], h[2]-lo, h[3]-lo] for h in holes]; low = r['y1'] if name != 'west' else LEV['attic']-.0
        cover(p, o+NY*lo, u, NY, L, H-lo-band, pap, tw, th, hs, shiny(.3) if pap == 'panel' else 0., v0=0 if pap != 'stone' else y0 % 1.5)
        if band: cover(p, o+NY*(H-band), u, NY, L, band, 'frieze', 1.3, band, [[h[0], h[1], h[2]-H+band, h[3]-H+band] for h in holes])
        if dado: # rail and plinth, not in the doorways
            x = 0.
            for a, b in sorted([(h[0]-.13, h[1]+.13) for h in holes if h[2] < dado])+[(L, L)]:
                if a-x > .05: m = o+u*(x+a)/2; box_(p, m+NY*(dado+.02)+n*.025, u, NY, n, ((a-x)/2, .035, .028), 'woodl', shiny(.4), 'yYZ'); box_(p, m+NY*.08+n*.012, u, NY, n, ((a-x)/2, .08, .014), 'woodd', shiny(.3), 'YZ')
                x = b
        elif pap == 'stone': pass
        for h in dh: # the frame round a doorway
            w, y = h[1]-h[0], h[2]; m = o+u*(h[0]+h[1])/2; H_ = h[3]-h[2]; c = 'stone' if pap == 'stone' else 'wood'; box_(p, m-u*(w/2+.06)+NY*(y+H_/2)+n*.02, u, NY, n, (.08, H_/2+.01, .045), c, shiny(.3), 'xXZ'); box_(p, m+u*(w/2+.06)+NY*(y+H_/2)+n*.02, u, NY, n, (.08, H_/2+.01, .045), c, shiny(.3), 'xXZ'); box_(p, m+NY*(y+H_+.10)+n*.03, u, NY, n, (w/2+.22, .10, .06), c, shiny(.3))
            (quad(p, m-u*.36+NY*(y+H_+.2)+n*.06, u*.72, NY*.36, 'gold', shiny(.5)) if y+H_+.6 < H and pap != 'stone' else None)
    X, Z = r['x1']-r['x0'], r['z1']-r['z0']
    if flo: # the floor, with the hole of the cellar stairs
        hol = [[3.2-7.8-r['x0'], 3.2-r['x0'], 0, 2.0]] if name == 'back' else []; tw, th = PAPER[flo]; o = (r['x0'], y0, r['z1']); hs = [[h[0], h[1], Z-h[3], Z-h[2]] for h in hol]; cover(p, o, NX, -NZ, X, Z, flo, tw, th, hs, shiny(.45) if flo == 'checker' else shiny(.25), step=1.3)
    if cei: cover(p, (r['x0'], y1, r['z0']), NX, NZ, X, Z, cei, *PAPER[cei], (), 0., step=1.6)
for d in DOORS: # the thickness of the wall in a doorway, and its threshold
    a = d['a'] if d['a'] not in ('garden',) else d['b']; b = d['b'] if d['b'] != 'garden' else d['a']; ax = d['ax'] == 'x'; u, w = (NZ, NX) if ax else (NX, NZ); c = A3(d['x'], d['y'], d['z']); dp, hw, h = d['deep']/2+.04, d['w']/2, d['h']; r = 'stone' if 'cellar' in (a,) or d['y'] < 0 else 'wood'
    for q, sg in ((a, -1), (b, 1)):
        p = pile(MESH(q)); e = w*sg*dp; o = c+e if sg > 0 else c
        for k in (-1, 1): quad(p, c-u*k*hw+(e if k*sg*(1 if ax else -1) > 0 else 0*e), (0*e-e if k*sg*(1 if ax else -1) > 0 else e), NY*h, r, shiny(.2), s=(0, .3), two=True)
        quad(p, c-u*hw+NY*h, u*2*hw, e, r, 0, t=(0, .3), two=True); quad(p, c-u*hw+NY*.004, u*2*hw, e, 'stoned' if r == 'stone' else 'woodd', shiny(.3), two=True)
# the corridor: a frame where every piece gets smaller
for i in (1, 2, 3):
    a, b = ROOMS[f'run{i}'], ROOMS[f'run{i+1}']; p = pile('in_run'); x = b['x0']; w0, w1 = (a['z1']-a['z0'])/2, (b['z1']-b['z0'])/2
    for s in (-1, 1): z = -19+s*(w0+w1)/2; box(p, (x+.02, (F1+a['y1'])/2, z), (.09, (a['y1']-F1)/2, (w0-w1)/2+.04), 'wood', shiny(.35), faces='xXzZ')
    box(p, (x+.02, (a['y1']+b['y1'])/2-.02, -19), (.09, (a['y1']-b['y1'])/2+.05, w0), 'wood', shiny(.35), faces='xXyzZ')

# ------------------------------------------------------------------ stairs
def steps(p, st, r='wood', carpet=None, closed=True, top=None):
    a, b = A3(st['a'][0], st['a'][2], st['a'][1]), A3(st['b'][0], st['b'][2], st['b'][1]); d = b-a; rise = d[1]; d[1] = 0; L = np.linalg.norm(d); d /= L; w = np.cross(NY, d)*-1; n = max(2, round(rise/.2)); h, l, hw = rise/n, L/n, st['w']; w = np.cross(d, NY)
    for i in range(n):
        o = a+d*l*i+NY*h*i; q = o-w*hw
        for lo, hi, m in (((-hw, -hw*.62, r), (-hw*.62, hw*.62, carpet), (hw*.62, hw, r)) if carpet else ((-hw, hw, r),)):
            c = ({'s': (0, 1), 't': ((i % 5)/5, (i % 5+.55)/5)} if m == 'runner' else dict(s=(0, 1), t=(.1, .3))); 
            if m == 'runner': sheet_t(p, o+w*lo, w*(hi-lo), NY*h, i*.5, .2); sheet_t(p, o+w*lo+NY*h-d*.02, w*(hi-lo), d*(l+.02), i*.5+.2, .3)
            else: quad(p, o+w*lo, w*(hi-lo), NY*h, m, 0, s=(0, min(1, (hi-lo)/1.5)), t=(.1, .25)); quad(p, o+w*lo+NY*h-d*.02, w*(hi-lo), d*(l+.02), m, shiny(.35), s=(0, min(1, (hi-lo)/1.5)), t=(.3, .5))
    return a, d, w, L, rise, n
def sheet_t(p, o, u, v, t0, dt): quad(p, o, u, v, part('runner', 0, 0, 1, 1), 0, s=(0, 1), t=(0, 1)) if False else runner_(p, o, u, v, t0, dt)
def runner_(p, o, u, v, t0, dt): # the carpet lies along the stairs: its length is the long side of the picture
    q = R['runner']; o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); s0 = (t0/2.6) % 1; s1 = min(1, s0+dt/2.6); V = [o, o+u, o+u+v, o+v]; U = [(q[0]+2+s*(q[2]-q[0]-4), q[1]+2+t*(q[3]-q[1]-4)) for s, t in ((s0, 0), (s0, 1), (s1, 1), (s1, 0))]; p.add(V, np.tile(n, (4, 1)), np.array(U)/SHEET, [[0, 1, 2], [0, 2, 3]], 0.)
def balusters(p, a, b, y0, y1, n, h=.95, r='woodd', post=True):                  # a railing from a to b (x, z), its foot from y0 to y1
    a, b = A3(a[0], y0, a[1]), A3(b[0], y1, b[1]); d = b-a
    for i in range(n+1): q = a+d*i/n; k = post and i in (0, n); (lathe(p, [(.075, 0), (.05, .1), (.05, .5), (.08, .62), (.05, .75), (.055, h+.02), (.09, h+.10), (.07, h+.2), (0, h+.25)], 6, q, 'wood', shiny(.4)) if k else tube(p, [q, q+NY*.32, q+NY*.42, q+NY*h], [.018, .034, .018, .018], 4, r, shiny(.3)))
    tube(p, [a+NY*h, b+NY*h], .045, 5, 'woodl', shiny(.5))
p = pile('in_hall'); a, d, w, L, rise, n = steps(p, STAIRS['main'], 'wood', 'runner')
for s in (-1, 1): # the closed side of the big stairs, in panels
    for i in range(7): x0, x1 = L*i/7, L*(i+1)/7; y0, y1 = rise*i/7, rise*(i+1)/7; o = a+w*s*1.5; V = [o+d*x0, o+d*x1, o+d*x1+NY*y1, o+d*x0+NY*max(y0, .001)]; U = uvs('panel', [0, 1, 1, 0], [0, 0, min(1, y1/1.0) if y1 < 1 else 1, min(1, y0) if y0 < 1 else 1]); (p.add(V, np.tile(w*s, (4, 1)), U, [[0, 1, 2], [0, 2, 3]] if s > 0 else [[0, 2, 1], [0, 3, 2]], shiny(.3)))
    balusters(p, (s*1.5, -11.3), (s*1.5, -17.9), G+.15, F1+.05, 16)
    balusters(p, (s*1.62, -18.0), (s*4.95, -18.0), F1, F1, 8)
quad(p, (-1.5, G, -18), (0, 0, 0.001), (0, 4, 0), 'woodd') if False else None
cover(p, (5, F1-.36, -20), -NX, NZ, 10, 2, 'plaster', 2.4, 2.4, ()) ; cover(p, (-5, F1, -18), NX, -NZ, 10, 2, 'boards', 2.7, 1.35, [], shiny(.3)); quad(p, (-5, F1-.36, -18), (10, 0, 0), (0, .37, 0), 'frieze', 0, 6, 1); box(p, (0, F1-1.6, -18.02), (1.5, 1.6, .02), 'panel', faces='z')
quad(p, (-4.9, F1+.012, -19.6), (9.8, 0, 0), (0, 0, -.0001), 'red') if False else None
runner_(p, (4.9, F1+.012, -18.45), (0, 0, -1.1), (-2.6, 0, 0), 0, 2.6); runner_(p, (2.3, F1+.012, -18.45), (0, 0, -1.1), (-2.6, 0, 0), 0, 2.6); runner_(p, (-.3, F1+.012, -18.45), (0, 0, -1.1), (-2.6, 0, 0), 0, 2.6); runner_(p, (-2.9, F1+.012, -18.45), (0, 0, -1.1), (-2.1, 0, 0), 0, 2.1)
p = pile('in_west'); a, d, w, L, rise, n = steps(p, STAIRS['attic'], 'wood', None)
cover(p, (-6.3, F1, -18), NX, -NZ, 1.0, 2, 'boards', 2.7, 1.35, [], shiny(.3))
p = pile('in_jars'); steps(p, STAIRS['cellar'], 'stoned'); p = pile('in_vault'); steps(p, STAIRS['out'], 'stoned')
p = pile('in_back'); balusters(p, (3.1, -24), (-4.6, -24), G, G, 16); 
for o, u, L in (((3.2, B, -26), None, 0),): pass
cover(pile('in_jars'), (3.2, .2, -24), -NX, NY, 7.8, .4, 'stone', 3., 1.5); cover(pile('in_jars'), (3.2, .2, -26), -NX, NY, 7.8, .4, 'stone', 3., 1.5) if False else None
cover(pile('in_jars'), (-4.6, .2, -26), NX, NY, 7.8, .4, 'stone', 3., 1.5); cover(pile('in_jars'), (-4.6, .2, -24), -NZ, NY, 2., .4, 'stone', 3., 1.5)

# ------------------------------------------------------------------ furniture. Each at its place of THINGS, made round 0, 0 with its face to +z
class At: # puts everything that is made inside it at a place
    def __init__(self, name, x, y, z, yaw=0., k=1.): self.p, self.o, self.M, self.k = pile(name), A3(x, y, z), rot(yaw), k
    def __enter__(self): self.i = len(self.p.V); return self.p
    def __exit__(self, *e):
        for j in range(self.i, len(self.p.V)): self.p.V[j] = (self.p.V[j]*self.k)@self.M.T+self.o; self.p.N[j] = self.p.N[j]@self.M.T
def legs(p, x, z, h, r=.035, c='wood', a=shiny(.4)): [lathe(p, [(r*.7, 0), (r, .06), (r*.7, h*.3), (r*1.2, h*.55), (r*.8, h*.8), (r*1.3, h)], 6, (sx*x, 0, sz*z), c, a) for sx in (-1, 1) for sz in (-1, 1)]
def candlestick(p, x, y, z, k=1., lit=True, arms=0): # brass, with a stump of candle; it comes on with the room
    lathe(p, [(.06*k, 0), (.055*k, .012*k), (.014*k, .03*k), (.02*k, .10*k), (.012*k, .16*k), (.035*k, .2*k), (.03*k, .205*k)], 7, (x, y, z), 'brass', shiny(.8)); lathe(p, [(.017*k, .2*k), (.016*k, .32*k), (0, .325*k)], 6, (x, y, z), 'wax', glow(.15), g=0); flame(p, x, y+.32*k, z, k)
def flame(p, x, y, z, k=1.): lathe(p, [(0, 0), (.014*k, .026*k), (0, .088*k)], 4, (x, y, z), 'flame', glow(1.), g=0)
def chair(p, c='rose', arms=False, back=.62):
    for sx in (-1, 1): tube(p, [(sx*.2, 0, .2), (sx*.19, .2, .21), (sx*.2, .44, .19)], [.018, .022, .03], 5, 'woodd', shiny(.4)); tube(p, [(sx*.19, 0, -.24), (sx*.18, .25, -.19), (sx*.185, .46, -.2), (sx*.19, .46+back, -.27)], [.018, .022, .024, .02], 5, 'woodd', shiny(.4)); lathe(p, [(.028, 0), (.034, .03), (0, .07)], 6, (sx*.19, .46+back, -.27), 'woodl', shiny(.5))
    plump(p, (0, .47, 0), (.23, .045, .22), c, 0, e=5, nx=10, ny=3); box(p, (0, .43, 0), (.21, .03, .20), 'woodd', shiny(.4)); M = tip('x', -.11); plump(p, (0, .82, -.235), (.165, .19, .025), c, 0, M, e=5, nx=10, ny=3); box(p, (0, 1.05, -.262), (.19, .035, .018), 'woodl', shiny(.5), M); box(p, (0, .60, -.212), (.18, .02, .014), 'woodd', shiny(.5), M)
def things(p, name, room):
    if name == 'table':
        box(p, (0, .75, 0), (3.1, .03, .72), 'wood', shiny(.4)); quad(p, (-3.16, .785, .77), (6.32, 0, 0), (0, 0, -1.54), 'table', 0, 8, 2)
        for s in (-1, 1): sheet3(p, lambda i, j, s=s: (-3.16*s+6.32*i*s, .785-.34*(1-j)-.03*np.sin(i*40)*(1-j), s*(.77+.05*(1-j)+.02*np.sin(i*31)*(1-j))), 20, 1, part('table', 0, 0, 1, .3)); sheet3(p, lambda i, j, s=s: (s*(3.16+.04*(1-j)), .785-.34*(1-j), s*(.77-1.54*i)), 6, 1, part('table', 0, 0, .3, .3))
        for x in (-2.2, 2.2): lathe(p, [(.30, 0), (.28, .05), (.09, .12), (.12, .4), (.08, .6), (.2, .73)], 8, (x, 0, 0), 'wood', shiny(.3))
        for x in (-2.3, 0, 2.3): # three-armed candle holders
            lathe(p, [(.12, .785), (.10, .81), (.025, .84), (.035, .98), (.02, 1.1), (.028, 1.24), (.02, 1.26)], 8, (x, 0, 0), 'brass', shiny(.8)); lathe(p, [(.017, 1.25), (.016, 1.42), (0, 1.425)], 6, (x, 0, 0), 'wax', glow(.15), g=0); flame(p, x, 1.42, 0)
            for s in (-1, 1): tube(p, [(x, 1.0, 0), (x+s*.09, .98, 0), (x+s*.17, 1.03, 0), (x+s*.18, 1.14, 0)], .011, 5, 'brass', shiny(.8)); lathe(p, [(.03, 1.14), (.034, 1.16), (.017, 1.16), (.016, 1.30), (0, 1.305)], 6, (x+s*.18, 0, 0), 'wax', glow(.15), g=0); flame(p, x+s*.18, 1.30, 0)
        for s in P['SEATS']: # a plate, a bowl, a glass, sticks and a spoon
            d = A3(np.sin(s['yaw']), 0, np.cos(s['yaw'])); e = A3(d[2], 0, -d[0]); c = A3(s['x']-P['TABLE']['x'], 0, s['z']-P['TABLE']['z']); q = (A3(np.sign(c[0])*2.80, 0, 0) if abs(d[0]) > .5 else A3(c[0], 0, np.sign(c[2])*.48)); lathe(p, [(.08, .787), (.145, .803), (0, .796)], 10, q, 'round', shiny(.6), plan=.29); lathe(p, [(.03, .797), (.065, .84), (0, .815)], 8, q, 'round', shiny(.6), plan=.3)
            g_ = q+d*.2+e*.17; lathe(p, [(.032, .787), (.006, .80), (.005, .87), (.034, .91), (.03, .97), (0, .885)], 6, g_, 'silver', shiny(1.)); [box(p, q-e*(.19+.022*k)+NY*.795, (.005, .004, .11), 'woodd', shiny(.5), rot(s['yaw']), faces='Y') for k in (0, 1)]; box(p, q+e*.18+NY*.793, (.012, .003, .08), 'silver', shiny(1.), rot(s['yaw']), faces='Y')
        for x, r_, h, c in ((-1.15, .17, .09, 'green'), (1.15, .17, .09, 'jar')): lathe(p, [(.07, .787), (.10, .80), (r_, .80+h), (r_*.95, .80+h), (.0, .83)], 12, (x, 0, 0), c, shiny(.7))
        [plump(p, (1.15+.07*np.cos(k*1.3), .90+.02*(k % 2), .07*np.sin(k*1.3)), (.05, .045, .05), ('red', 'leaf', 'brass')[k % 3], shiny(.4), e=2, nx=7, ny=4) for k in range(5)]; [plump(p, (-1.15+.06*np.cos(k*1.6), .90, .06*np.sin(k*1.6)), (.05, .035, .05), 'cream', shiny(.2), e=2.2, nx=7, ny=4) for k in range(5)]
    elif name == 'chair': chair(p, 'red')
    elif name in ('sideboard', 'dresser'):
        w = 1.1; box(p, (0, .5, 0), (w, .46, .34), 'panel', shiny(.35), rs={'Z': part('chest', 0, 0, 1, 1) if False else 'panel'}); box(p, (0, .98, .01), (w+.04, .025, .38), 'woodl', shiny(.5)); [quad(p, (-w+.02+k*w*2/3, .08, .345), (w*2/3-.04, 0, 0), (0, .84, 0), 'panel', shiny(.35)) for k in range(3)]; [lathe(p, [(.022, 0), (.022, .02), (0, .03)], 6, (-w+w/3+k*w*2/3+.24, .52, .345), 'brass', shiny(.8), tip('x', 1.571)) for k in range(3)]
        if name == 'dresser':
            for y in (1.35, 1.75, 2.15): box(p, (0, y, -.12), (w, .02, .18), 'woodl', shiny(.4)); [lathe(p, [(.12, .01), (0, .02)], 9, (-w+.2+k*.36, y+.14, -.22), 'round', shiny(.6), tip('x', 1.25), plan=.25) for k in range(6)] if y < 2 else [lathe(p, [(.05, 0), (.09, .08), (.06, .16), (.0, .18)], 6, (-w+.25+k*.5, y+.02, -.12), 'jar', shiny(.6)) for k in range(5)]
            [box(p, (s*w, 1.55, -.12), (.03, .62, .2), 'wood', shiny(.3)) for s in (-1, 1)]; quad(p, (-w, .98, -.30), (2*w, 0, 0), (0, 1.2, 0), 'woodd')
        else: candlestick(p, -.7, 1.0, 0, 1.2); candlestick(p, .7, 1.0, 0, 1.2); lathe(p, [(.08, 1.0), (.16, 1.1), (.13, 1.28), (.05, 1.36), (.07, 1.42)], 10, (0, 0, 0), 'jar', shiny(.7)); [tube(p, [(0, 1.4, 0), (.05*np.cos(k), 1.62, .05*np.sin(k)), (.16*np.cos(k), 1.8+.05*(k % 2), .12*np.sin(k))], [.006, .005, .003], 3, 'soot') for k in range(6)]
    elif name == 'hearth':
        for s in (-1, 1): box(p, (s*1.1, .62, 0), (.25, .62, .32), 'stone', 0); lathe(p, [(.14, 0), (.11, .06), (.09, .5), (.13, 1.1), (.16, 1.18)], 8, (s*1.1, 0, .30), 'stone', shiny(.3))
        box(p, (0, 1.32, .06), (1.5, .10, .40), 'stone', shiny(.2)); box(p, (0, 1.9, -.1), (1.15, .5, .2), 'plaster'); quad(p, (-.7, 1.5, .115), (1.4, 0, 0), (0, .85, 0), 'pic1', 0); quad(p, (-.85, 0, -.28), (1.7, 0, 0), (0, 1.24, 0), 'soot'); [quad(p, (s*.85, 0, -.28 if s < 0 else .3), (0, 0, .58*(1 if s < 0 else -1)), (0, 1.24, 0), 'soot') for s in (-1, 1)]
        for k in range(4): tube(p, [(-.4+.1*k, .1+.07*(k % 2), -.05+.05*k), (.45-.08*k, .14+.06*(k % 2), .05-.05*k)], .055, 5, 'bark'); 
        for k in range(5): sheet3(p, lambda i, j, k=k: (-.4+.2*k+(i-.5)*.22*(1-j), .1+.5*j*(.6+.4*((k*7) % 3)/2), -.02+.03*k), 1, 2, 'flame', glow(.9), g=0, two=True)
        candlestick(p, -1.1, 1.42, .1, 1.3); candlestick(p, 1.1, 1.42, .1, 1.3)
    elif name == 'clock':
        box(p, (0, .3, 0), (.34, .3, .26), 'panel', shiny(.4)); box(p, (0, 1.15, 0), (.25, .58, .2), 'wood', shiny(.4)); quad(p, (-.17, .68, .205), (.34, 0, 0), (0, .95, 0), 'soot', shiny(1.)); box(p, (0, 2.03, 0), (.33, .32, .25), 'wood', shiny(.4)); quad(p, (-.27, 1.76, .255), (.54, 0, 0), (0, .54, 0), 'clock', shiny(.3)); box(p, (0, 2.38, .02), (.38, .035, .30), 'woodl', shiny(.5)); sheet3(p, lambda i, j: (-.45+.9*i, 2.42+.22*(1-j)*(1-.0)+.16*abs(2*i-1)**3, .36-.72*j if False else .34*(1-2*j)), 8, 2, 'jade', shiny(.3), two=True)
        [lathe(p, [(.0, -.06), (.055, -.04), (.055, .04), (0, .06)], 8, (0, .95, .2), 'brass', shiny(.9))]; tube(p, [(0, 1.55, .21), (0, .98, .21)], .008, 4, 'brass', shiny(.8))
    elif name == 'armour': box(p, (0, .05, 0), (.4, .05, .4), 'stone', shiny(.2))
    elif name == 'shelf':
        w = 1.5; [box(p, (s*(w-.03), 1.5, 0), (.05, 1.5, .28), 'wood', shiny(.35)) for s in (-1, 1)]; box(p, (0, 3.02, .02), (w+.06, .05, .32), 'woodl', shiny(.4)); box(p, (0, .16, 0), (w, .16, .28), 'panel', shiny(.3)); quad(p, (-w+.05, .32, .20), (w-.05, 0, 0), (0, 1.34, 0), 'books', 0, 1, 2); quad(p, (0, .32, .20), (w-.05, 0, 0), (0, 1.34, 0), 'books', 0, 1, 2, s=(.02, 1)); quad(p, (-w+.05, 1.66, .20), (w-.05, 0, 0), (0, 1.32, 0), part('books', .1, 0, 1, 1), 0, 1, 2); quad(p, (0, 1.66, .20), (w-.05, 0, 0), (0, 1.32, 0), part('books', 0, 0, .9, 1), 0, 1, 2)
        [box(p, (0, y, .10), (w-.06, .02, .18), 'woodl', shiny(.4), faces='YZy') for y in (.32, .98, 1.66, 2.32)]
    elif name == 'desk': box(p, (0, .76, 0), (.95, .035, .5), 'woodl', shiny(.5)); [box(p, (s*.68, .37, 0), (.22, .37, .44), 'panel', shiny(.35)) for s in (-1, 1)]; quad(p, (-.5, .797, .4), (1.0, 0, 0), (0, 0, -.7), 'greend', shiny(.2)); [box(p, (-.55+.03*k, .81+.045*k, -.1), (.16, .022, .12), ('redd', 'blued', 'plum', 'greend')[k], 0, rot(.2*k)) for k in range(4)]; quad(p, (-.2, .80, .25), (.34, 0, -.05), (.05, 0, -.42), 'ivory'); quad(p, (.16, .80, .22), (.34, 0, .05), (-.05, 0, -.42), 'ivory'); lathe(p, [(.03, .80), (.035, .85), (.02, .86)], 6, (.6, 0, -.25), 'ink', shiny(.8)); tube(p, [(.6, .85, -.25), (.68, 1.05, -.3)], [.004, .012], 3, 'white')
    elif name == 'armchair': plump(p, (0, .34, .02), (.36, .13, .36), 'plum', 0, e=5, nx=10); plump(p, (0, .78, -.32), (.38, .46, .11), 'plum', 0, tip('x', -.12), e=5, nx=10); [plump(p, (s*.38, .48, .02), (.09, .16, .38), 'plum', 0, e=4, nx=8) for s in (-1, 1)]; legs(p, .32, .3, .2, .03)
    elif name == 'globe': lathe(p, [(.02, .42), (.22, .52), (.32, .76), (.22, 1.0), (0, 1.08)], 14, (0, 0, 0), 'jade', shiny(.4)); lathe(p, [(.30, 0), (.26, .05), (.05, .1), (.05, .4), (.12, .43)], 8, (0, 0, 0), 'wood', shiny(.4)); lathe(p, [(.40, .74), (.42, .76), (.40, .78)], 18, (0, 0, 0), 'brass', shiny(.8))
    elif name == 'stove':
        box(p, (0, .45, 0), (1.3, .45, .4), 'delft', shiny(.4), faces='xX'); [quad(p, (-1.3+k*.65, 0, .4), (.65, 0, 0), (0, .9, 0), 'delft', shiny(.4)) for k in range(4)]; box(p, (0, .92, 0), (1.34, .035, .44), 'iron', shiny(.4)); [quad(p, (-1.0+k*1.1, .18, .41), (.6, 0, 0), (0, .45, 0), 'iron', shiny(.3)) for k in (0, 1)]; [quad(p, (-.92+k*1.1, .24, .415), (.44, 0, 0), (0, .16, 0), 'flame', glow(.7), g=0) for k in (0, 1)]
        lathe(p, [(.05, .95), (.30, 1.05), (.36, 1.16), (.33, 1.16), (0, 1.04)], 12, (-.65, 0, .02), 'iron', shiny(.5)); lathe(p, [(.20, .955), (.23, 1.0), (.22, 1.28), (.24, 1.30), (.2, 1.33), (.03, 1.38), (.04, 1.42), (0, 1.44)], 12, (.55, 0, 0), 'brassd', shiny(.7)); sheet3(p, lambda i, j: (-1.4+2.8*i, 1.95+.75*j, .55-.75*j**.7), 6, 3, 'delft', shiny(.2)); [sheet3(p, lambda i, j, s=s: (s*(1.4), 1.95+.75*j, (-.35+.9*i*(1-j**.7*.83)) if s < 0 else (-.35+.9*(1-i)*(1-j**.7*.83))), 2, 3, 'plaster') for s in (-1, 1)]; box(p, (0, 1.93, .1), (1.45, .04, .5), 'wood', shiny(.3))
    elif name == 'worktop': box(p, (0, .86, 0), (1.3, .05, .6), 'woodl', shiny(.3)); legs(p, 1.15, .48, .82, .06); box(p, (0, .28, 0), (1.15, .02, .5), 'wood'); [lathe(p, [(.10, .30), (.17, .42), (.12, .62), (.08, .64)], 9, (x, 0, .05), 'jar', shiny(.5)) for x in (-.8, -.3, .75)]; box(p, (-.6, .93, .05), (.26, .02, .18), 'cream'); lathe(p, [(.0, .95), (.10, .96), (.13, 1.0), (.09, 1.06), (0, 1.08)], 9, (-.62, 0, .05), 'bread', 0, squash=(1.3, 1)); lathe(p, [(.10, .91), (.20, 1.02), (.19, 1.02), (0, .93)], 11, (.3, 0, -.1), 'round', shiny(.5), plan=.44); [plump(p, (.3+.07*np.cos(k*2.1), 1.0, -.1+.07*np.sin(k*2.1)), (.055, .05, .055), ('leaf', 'red', 'plum')[k], shiny(.4), e=2, nx=7) for k in range(3)]; candlestick(p, .9, .91, .15, 1.2)
    elif name == 'sink': box(p, (0, .42, 0), (.8, .42, .33), 'delft', shiny(.4)); box(p, (0, .87, 0), (.82, .04, .35), 'stone', shiny(.3)); quad(p, (-.5, .915, .2), (1.0, 0, 0), (0, 0, -.42), 'soot', shiny(1.)); tube(p, [(0, .9, -.26), (0, 1.25, -.26), (0, 1.3, -.15), (0, 1.22, -.08)], .025, 6, 'brass', shiny(.8))
    elif name == 'piano':
        box(p, (0, .52, .55), (1.15, .06, .3), 'woodd', shiny(.7)); box(p, (0, .72, -.1), (1.15, .16, .6), 'wood', shiny(.7)); quad(p, (-1.0, .60, .83), (2.0, 0, 0), (0, .012, -.3), 'keys', shiny(.4), 2, 1); box(p, (0, .97, -.66 if False else -.1), (1.17, .02, .62), 'woodl', shiny(.8), faces='xXyzZ' if False else 'xXyYzZ'); box(p, (0, 1.12, .12), (.5, .17, .015), 'woodl', shiny(.5), tip('x', -.22)); quad(p, (-.3, .98, .14), (.29, 0, 0), (0, .27, -.05), 'ivory'); quad(p, (.01, .98, .14), (.29, 0, 0), (0, .27, -.05), 'white'); [legs(p, 1.0, .6, .5, .07)]; box(p, (0, .2, .2), (.12, .2, .03), 'wood')
        box(p, (0, .46, 1.35), (.42, .05, .19), 'plum', 0); [tube(p, [(sx*.36, 0, 1.35+sz*.14), (sx*.34, .44, 1.35+sz*.12)], .022, 5, 'woodd', shiny(.4)) for sx in (-1, 1) for sz in (-1, 1)]; candlestick(p, -.95, .99, .1, 1.1)
    elif name == 'harp':
        tube(p, [(-.35, .1, 0), (-.38, 1.0, 0), (-.3, 1.65, 0), (-.05, 1.72, 0), (.2, 1.45, 0), (.42, 1.35, 0)], [.05, .045, .05, .055, .05, .04], 7, 'brass', shiny(.7)); tube(p, [(-.35, .1, 0), (.05, .55, 0), (.42, 1.35, 0)], [.10, .08, .05], 7, 'woodl', shiny(.5)); box(p, (-.2, .06, 0), (.32, .06, .22), 'woodl', shiny(.4)); [tube(p, [(-.28+.07*k, .2+.105*k, 0), (-.28+.07*k, 1.66-.035*max(0, k-3)*1.6, 0)], .004, 3, 'silver', shiny(1.)) for k in range(9)]
    elif name == 'sofa': plump(p, (0, .36, .05), (1.05, .12, .36), 'green', 0, e=6, nx=14); plump(p, (0, .72, -.27), (1.05, .28, .09), 'green', 0, tip('x', -.12), e=5, nx=14); [plump(p, (s*1.0, .52, .05), (.10, .17, .36), 'green', 0, e=3.5, nx=8) for s in (-1, 1)]; legs(p, .92, .28, .25, .035); [plump(p, (x, .58, -.1), (.18, .17, .07), c, 0, tip('x', -.3), e=4) for x, c in ((-.7, 'rose'), (.65, 'brass'))]
    elif name == 'bed':
        box(p, (0, .25, 0), (1.05, .12, .66), 'wood', shiny(.3)); plump(p, (0, .46, 0), (1.0, .15, .63), 'white', 0, e=7, nx=14); sheet3(p, lambda i, j: (-.95+1.45*i, .62+.03*np.sin(i*9)*np.sin(j*7)-.35*max(0, abs(j-.5)-.42)/.08, .72-1.44*j), 7, 8, 'quilt'); plump(p, (.76, .68, 0), (.2, .10, .42), 'white', 0, tip('z', .25), e=4, nx=9); [box(p, (s*1.05, .55, 0), (.035, .35 if s < 0 else .5, .68), 'wood', shiny(.4)) for s in (-1, 1)]; [lathe(p, [(.05, 0), (.04, .5), (.05, .95 if s < 0 else 1.1), (.07, 1.0 if s < 0 else 1.16), (0, 1.06 if s < 0 else 1.24)], 7, (s*1.05, 0, z), 'wood', shiny(.4)) for s in (-1, 1) for z in (-.66, .66)]
    elif name == 'dollhouse': box(p, (0, .14, 0), (.66, .14, .42), 'panel'); quad(p, (-.6, .28, .30), (1.2, 0, 0), (0, .66 if False else .64, 0), part('doll', 0, .34, 1, 1)); [quad(p, (s*.6, .28, .3 if s > 0 else -.4), (0, 0, -.7 if s > 0 else .7), (0, .64, 0), 'brick') for s in (-1, 1)]; [sheet3(p, lambda i, j, s=s: (s*(.68*(1-j)), .90+.42*j, (.36-.8*i) if s > 0 else (-.44+.8*i)), 1, 2, 'jade', two=True) for s in (-1, 1)]; V = [(-.6, .92, .3), (.6, .92, .3), (0, 1.30, .3)]; p.add(V, np.tile(NZ, (3, 1)), uvs(part('doll', 0, 0, 1, .34), [0, 1, .5], [0, 0, 1]), [[0, 1, 2]], 0.)
    elif name == 'toybox': box(p, (0, .24, 0), (.6, .22, .38), 'toys', 0); box(p, (0, .50, -.36), (.62, .30, .03), 'toys', 0, tip('x', -.35)); [plump(p, (x, .50, z), (r_, r_, r_), c, 0, e=2, nx=8) for x, z, r_, c in ((-.3, .05, .15, 'blue'), (.05, -.05, .13, 'red'), (.3, .1, .12, 'brass'))]; plump(p, (.32, .74, -.05), (.11, .13, .10), 'bread', 0, e=2, nx=8); [plump(p, (.32+s*.08, .86, -.05), (.04, .04, .03), 'bread', 0, e=2, nx=6, ny=3) for s in (-1, 1)]
    elif name == 'horse':
        [tube(p, [(s*.17, .10-.0, -.62), (s*.17, .02, -.3), (s*.17, 0, 0), (s*.17, .02, .3), (s*.17, .12, .62)], .03, 5, 'red', shiny(.4)) for s in (-1, 1)]; [tube(p, [(s*.17, .03, z), (s*.12, .5, z*.8)], .035, 5, 'ivory') for s in (-1, 1) for z in (-.32, .32)]; plump(p, (0, .58, 0), (.15, .15, .36), 'ivory', 0, e=2.6, nx=9); tube(p, [(0, .62, .25), (0, .85, .42), (0, .98, .44)], [.12, .09, .08], 7, 'ivory'); plump(p, (0, .98, .53), (.07, .08, .16), 'ivory', 0, tip('x', .5), e=2.4); [tube(p, [(s*.04, 1.05, .45), (s*.05, 1.14, .43)], [.022, .006], 4, 'ivory') for s in (-1, 1)]; sheet3(p, lambda i, j: (0, .72+.36*j, .16+.26*j-.10*i), 2, 4, 'redd', two=True); plump(p, (0, .74, -.03), (.13, .04, .16), 'blue', 0, e=3); tube(p, [(0, .6, -.34), (0, .5, -.5), (0, .3, -.52)], [.05, .04, .01], 5, 'redd')
    elif name == 'trunk': box(p, (0, .24, 0), (.65, .22, .42), 'chest', shiny(.25), faces='xXyzZ', rs={'y': 'woodd'}); quad(p, (-.60, .05 if False else .30, .38), (1.2, 0, 0), (0, 0, -.76), 'soot'); [quad(p, o, u, (0, .17, 0), 'woodd') for o, u in (((.62, .30, .39), (-1.24, 0, 0)), ((-.62, .30, -.39), (1.24, 0, 0)), ((-.62, .30, .39), (0, 0, -.78)), ((.62, .30, -.39), (0, 0, .78)))]
    elif name == 'mannequin': lathe(p, [(.22, 0), (.18, .04), (.03, .08), (.03, .72)], 8, (0, 0, 0), 'wood', shiny(.4)); lathe(p, [(.05, .7), (.19, .74), (.20, .92), (.14, 1.08), (.20, 1.30), (.17, 1.42), (.06, 1.48), (.055, 1.56), (0, 1.58)], 12, (0, 0, 0), 'cream', 0, squash=(1, .72)); sheet3(p, lambda i, j: (.24*np.sin((i-.5)*4.6), 1.40-.75*(1-j), .17*np.cos((i-.5)*4.6)+.06*(1-j)*np.cos(i*14)), 10, 3, 'plum', two=True)
    elif name == 'mirror': box(p, (0, .98, 0), (.62, .95, .04), 'gold', shiny(.6), tip('x', -.08), faces='xXyYz'); M = tip('x', -.08); quad(p, M@A3(-.62, -.95, .041)+A3(0, .98, 0), M@A3(1.24, 0, 0), M@A3(0, 1.9, 0), 'gold', shiny(.6)); quad(p, M@A3(-.5, -.82, .05)+A3(0, .98, 0), M@A3(1.0, 0, 0), M@A3(0, 1.64, 0), 'moon', shiny(1.)*0+glow(.07), g=1)
    elif name == 'stool': lathe(p, [(.27, .52), (.30, .55), (.28, .58), (0, .585)], 12, (0, 0, 0), 'woodl', shiny(.4)); [tube(p, [(.2*np.cos(k*2.1), 0, .2*np.sin(k*2.1)), (.14*np.cos(k*2.1), .54, .14*np.sin(k*2.1))], .025, 5, 'wood') for k in range(3)]
    elif name == 'rack':
        w = 2.6 if room == 'jars' else 2.0; [box(p, (x, 1.1, 0), (.05, 1.1, .38), 'wood', shiny(.1)) for x in (-w+.05, 0, w-.05)]; [box(p, (0, y, 0), (w, .025, .38), 'woodl', shiny(.1), faces='xXyYZ') for y in (.35, 1.0, 1.65)]; q = np.random.default_rng(int(w*10)+len(p.V))
        for y in (.375, 1.025, 1.675):
            x = -w+.3
            while x < w-.25:
                k = q.uniform(.75, 1.15); c = ('jar', 'green', 'brassd', 'jar', 'blued', 'stone')[q.integers(6)]; h = .42*k
                if q.random() < .84 and abs(x) > .17: lathe(p, [(.10*k, 0), (.17*k, h*.38), (.155*k, h*.64), (.08*k, h*.86), (.105*k, h*.95), (0, h*1.0)], 6, (x, y, q.uniform(-.06, .12)), c, shiny(.6))
                x += .36*k+.05
    elif name == 'bigjar': lathe(p, [(.30, 0), (.52, .45), (.50, .75), (.30, 1.02), (.33, 1.10), (.28, 1.12), (.26, 1.14), (.36, 1.16), (.30, 1.24), (0, 1.28)], 14, (0, 0, 0), 'jar', shiny(.6))
    elif name == 'barrel': lathe(p, [(.38, 0), (.47, .3), (.48, .48), (.46, .68), (.40, .93), (0, .92)], 9, (0, 0, 0), 'wood', shiny(.1)); [lathe(p, [(r_+.012, y), (r_+.012, y+.06)], 9, (0, 0, 0), 'iron', shiny(.4)) for r_, y in ((.425, .12), (.478, .33), (.475, .58), (.43, .80))]
    elif name == 'pier': [quad(p, rot(k*1.571)@A3(-.42, 0, .42), rot(k*1.571)@A3(.84, 0, 0), (0, 3.8, 0), part('stone', .1+.2*(k % 2), 0, .4+.2*(k % 2), 1), 0, 1, 4) for k in range(4)]; box(p, (0, 3.5, 0), (.56, .3, .56), 'stone', faces='xXyzZ'); box(p, (0, .12, 0), (.52, .12, .52), 'stoned')
def room_at(x, z, y):
    for n, r in ROOMS.items():
        if r['x0']-.2 <= x <= r['x1']+.2 and r['z0']-.2 <= z <= r['z1']+.2 and r['y0']-.4 < y < r['y0']+1: return n
    raise ValueError((x, z, y))
COUNT = {}
for t in P['THINGS']:
    n, x, z, hx, hz, y, h = t[:7]; yaw = t[7] if len(t) > 7 else 0.; room = room_at(x, z, y)
    if n == 'rocker': continue
    with At(MESH(room), x, y, z, yaw) as p: k0 = p.n; things(p, n, room); COUNT[n] = COUNT.get(n, 0)+p.n-k0
for s in P['SEATS']: 
    with At('in_dining', s['x'], s['y'], s['z'], s['yaw']) as p: things(p, 'chair', 'dining')

# ---- on the walls and the ceilings
def hang(room, s, q, y, w, h, r, a=0., gap=.03, frm=True): # a picture on a wall: side, middle along it
    R_ = ROOMS[room]; o, u, n, L = side(R_, s); p = pile(MESH(room)); c = o+u*along(R_, s, q)+NY*(R_['y0']+y)+n*gap; quad(p, c-u*w/2-NY*h/2+n*.03, u*w, NY*h, r, a)
    if frm: [box_(p, c+u*k*(w/2+.045), u, NY, n, (.05, h/2+.095, .045), 'gold', shiny(.6)) for k in (-1, 1)]; [box_(p, c+NY*k*(h/2+.045), u, NY, n, (w/2, .05, .045), 'gold', shiny(.6)) for k in (-1, 1)]
def sconce(room, s, q, y=1.95): # two candles on the wall
    R_ = ROOMS[room]; o, u, n, L = side(R_, s); p = pile(MESH(room)); c = o+u*along(R_, s, q)+NY*(R_['y0']+y); M = np.stack([u, NY, n], 1); lathe(p, [(.0, -.16), (.07, -.05), (.07, .08), (0, .18)], 6, c+n*.01, 'brass', shiny(.8), M, squash=(1, .3)); LAMPS.append((*(c+n*.24+NY*.2), .55))
    for k in (-1, 1): tube(p, [c+n*.02, c+n*.1+u*k*.05-NY*.04, c+n*.15+u*k*.11, c+n*.15+u*k*.12+NY*.05], .011, 3, 'brass', shiny(.8)); e = c+n*.15+u*k*.12+NY*.05; lathe(p, [(.03, 0), (.018, .02), (.016, .14), (0, .145)], 5, e, 'wax', glow(.15), g=0); flame(p, *(e+NY*.14), 1.)
LAMPS = []; hang('hall', 's', 0, 0, .1, .1, 'soot') if False else None
def web(room, x, y, z, u, v, k=.9): p = pile('fx_'+MESH(room)[3:]); quad(p, A3(x, y, z), A3(*u)*k, A3(*v)*k, part('web', 0, 1, 1, 0), 0., two=True, g=.5)
PORTRAITS = [['hall', -3.3, F1+2.05, -19.93, 0.]]                                        # the lady hangs on the landing: loose, because she can leave
hang('hall', 'n', 3.3, 4.4+2.0, .9, .9, 'pic2'); hang('hall', 'w', -10.4, 2.3, .8, .8, 'pic3'); hang('hall', 'e', -15.4, 2.3, .8, .8, 'pic1'); hang('hall', 'w', -15.6, 2.4, .7, .7, 'pic2'); hang('dining', 'n', -5.95, 2.2, .7, .7, 'pic2'); hang('dining', 'w', -15.0, 2.3, .8, .8, 'pic3'); hang('dining', 'e', -9.3, 2.3, .8, .8, 'pic1')
hang('music', 'n', 13.2, 2.4, 1.0, 1.0, 'pic1'); hang('music', 'w', -18.6, 2.2, .7, .7, 'pic3'); hang('back', 's', -2, 2.3, .9, .9, 'pic3'); hang('back', 's', 0.4, 2.2, .7, .7, 'pic2'); hang('child', 'n', 6.5 if False else 12.6, 2.5, .8, .8, 'pic2'); hang('child', 'e', -9.8, 2.2, .6, .6, 'pic1')
for i, (r, x) in enumerate((('run1', 6.5), ('run2', 9.6), ('run3', 11.3), ('run4', 13.7))): k = 1-.13*i; hang(r, 'n', x, 1.95*k, .62*k, .62*k, ('pic1', 'pic2', 'pic3', 'pic1')[i]); (hang(r, 's', x, 1.95*k, .62*k, .62*k, ('pic3', 'pic1', 'pic2', 'pic3')[i]) if i != 1 else None)
hang('run4', 'e', -19, 1.42, .78, 1.75, 'soot', shiny(1.))
for a in (('hall', 'w', -9.2 if False else -17.2), ('hall', 'e', -17.2), ('hall', 'w', -10.4 if False else -14.2, ), ('hall', 'e', -10.2), ('dining', 'w', -10.4), ('dining', 'w', -14.2 if False else -16.2), ('dining', 'e', -15.6), ('kitchen', 'e', -19.2), ('kitchen', 's', -7), ('library', 'w', -15.4 if False else -14.6), ('library', 'n', 10.2), ('music', 's', 7), ('music', 'n', 8.0), ('music', 'e', -19), ('back', 'w', -24.6 if False else -20.9), ('back', 'e', -20.9), ('child', 'w', -12.4), ('child', 'e', -14.4), ('run1', 'n', 5.9), ('run3', 'n', 10.6), ('run4', 's', 12.95), ('jars', 'n', -5.6), ('jars', 's', -13), ('vault', 'n', -7), ('vault', 's', -12.6), ('west', 'n', -6.6)): sconce(*a)
def chandelier(room, x, z, y, r=.75, n=8, drop=1.):
    p = pile(MESH(room)); tube(p, [(x, y+drop, z), (x, y+.25, z)], .02, 4, 'iron'); lathe(p, [(0, y-.28), (.10, y-.18), (.06, y-.05), (.12, y+.1), (.05, y+.28)], 8, (x, 0, z), 'brass', shiny(.8)); LAMPS.append((x, y+.1, z, 2.2)); LAMPS.append((x, y-.9, z, 1.2))
    for k in range(n): a = k/n*TAU; c, s = np.cos(a), np.sin(a); tube(p, [(x+.06*c, y, z+.06*s), (x+r*.5*c, y-.16, z+r*.5*s), (x+r*.9*c, y-.08, z+r*.9*s), (x+r*c, y+.06, z+r*s)], .015, 4, 'brass', shiny(.8)); lathe(p, [(.045, 0), (.022, .025), (.019, .17), (0, .175)], 5, (x+r*c, y+.06, z+r*s), 'wax', glow(.15), g=0); flame(p, x+r*c, y+.23, z+r*s, 1.2); lathe(p, [(0, 0), (.018, .03), (0, .07)], 4, (x+r*.5*c, y-.27, z+r*.5*s), 'moon', shiny(1.))
chandelier('hall', 0, -11.5, 5.4, 1.0, 10, 3.4); chandelier('dining', -10.2, -12.7, 3.2, .8, 8, 1.4)
def lampion(p, x, y, z, k=1., drop=.4, on=.75): tube(p, [(x, y+drop, z), (x, y+.2*k, z)], .008, 3, 'ink'); lathe(p, [(.07*k, -.24*k), (.09*k, -.21*k), (.20*k, -.10*k), (.23*k, 0), (.20*k, .10*k), (.09*k, .21*k), (.07*k, .24*k)], 10, (x, y, z), 'paper', glow(on), g=0); lathe(p, [(.075*k, -.27*k), (.08*k, -.22*k)], 8, (x, y, z), 'red'); lathe(p, [(.08*k, .21*k), (.075*k, .26*k)], 8, (x, y, z), 'red'); tube(p, [(x, y-.26*k, z), (x, y-.5*k, z)], [.012*k, .03*k], 4, 'red')
for room, x, z, y in (('library', 10, -12.5, 3.3), ('music', 10, -21.6, 3.2), ('kitchen', -10, -21.4, 3.1), ('child', 10, -12.5, 7.6), ('back', 0, -22, 3.5)): lampion(pile(MESH(room)), x, y, z, 1.5, 1.2); LAMPS.append((x, y-.1, z, 2.6))
for z in (-22, -13.2): LAMPS.append((-9.6, -1.2, z+1.6, 1.4)); lampion(pile('in_jars' if z < -18 else 'in_vault'), -8.4, -1.1, z+.6, .9, 1.3)
LAMPS += [(-9, AT+2.2, -17, 2.2), (1, AT+2.3, -17, 2.2), (0, AT+1.6, -11, 1.4), (-10, 7.6, -19, 1.2), (10, 7.2, -19, 1.2)]
# rugs, books on the floor, sheets over the chairs, webs
def flat_(room, x, z, y, w, l, r, yaw=0., k=.012): # a round rug
    M = rot(yaw); n = 28; q = np.arange(n)/n*TAU; V = np.concatenate([[(0, 0, 0)], np.stack([np.sin(q)*w/2, 0*q, np.cos(q)*l/2], -1), np.stack([np.sin(q)*w/4, 0*q, np.cos(q)*l/4], -1)]); F_ = []
    for i in range(n): j = (i+1) % n; F_ += [[0, 1+n+i, 1+n+j], [1+n+i, 1+i, 1+j], [1+n+i, 1+j, 1+n+j]]
    pile(MESH(room)).add(V@M.T+A3(x, y+k, z), np.tile(NY, (len(V), 1)), uvs(r, .5+V[:, 0]/w*.955, .5+V[:, 2]/l*.955), F_, 0.)
flat_('library', 9.4, -12.2, G, 3.4, 3.4, 'rug', .4); flat_('music', 9.4, -21.6, G, 3.6, 3.6, 'rug', .2); flat_('child', 9.6, -12.4, F1, 3.0, 3.0, 'rug', .9); flat_('attic', -7.5, -14.6, AT, 2.6, 2.6, 'rug', .3)
p = pile('in_hall'); [runner_(p, (.66, G+.012, -8.4-k*1.4), (-1.32, 0, 0), (0, 0, -1.4), k*1.4, 1.4) for k in range(2)]
p = pile('in_run'); [runner_(p, (ROOMS[f'run{k+1}']['x0']+.02, F1+.012, -19-.52*(1-.13*k)), (0, 0, 1.04*(1-.13*k)), (2.38, 0, 0), 0, 2.4) for k in range(4)]
for x, z, y, room in ((7.0, -13.6, G, 'library'), (13.4, -11.6, G, 'library'), (-5.2, -14, AT, 'attic')):
    for k in range(5): box(pile(MESH(room)), (x+.03*np.sin(k*3), y+.03+.05*k, z+.03*np.cos(k*5)), (.15, .025, .11), ('redd', 'blued', 'plum', 'greend', 'brassd')[(k+int(x)) % 5], 0, rot(k*.7+x))
def ghostsheet(room, x, z, y, w, h, l): p = pile(MESH(room)); sheet3(p, lambda i, j: A3(x, y, z)+A3((w+.10*(1-j)**2+.03*np.cos(i*50)*(1-j))*np.cos(-i*TAU)*(.55+.45*min(1, (1-j)*2.4)), h*(j**.8)*(1-.12*np.sin(i*13)*(j > .6)), (l+.10*(1-j)**2+.03*np.sin(i*44)*(1-j))*np.sin(-i*TAU)*(.55+.45*min(1, (1-j)*2.4))), 16, 5, 'cloth', two=True)
ghostsheet('attic', -9.5, -21.4, AT, .7, 1.15, .6); ghostsheet('attic', -12.6, -13.2, AT, .9, .9, .7); ghostsheet('music', 6.6, -19.4, G, .5, 1.0, .5)
for a in (('hall', -5, 8.7, -19.9, NX, -NY, 1.3), ('hall', 5, 8.7, -8.1, -NX, -NY, 1.2), ('library', 15, 4.5, -8.1, -NX, -NY, 1.1), ('kitchen', -15, 4.5, -25.9, NX, -NY, 1.2), ('music', 15, 4.5, -25.9, -NX, -NY, 1.2), ('jars', -15, .1, -25.9, NX, -NY, 1.3), ('vault', -4.7, .1, -17.8, -NX, -NY, 1.2), ('child', 5.4, 8.7, -8.1, NX, -NY, 1.0), ('dining', -15, 4.5, -8.1, NX, -NY, 1.1), ('back', -4.9, 4.5, -25.9, NX, -NY, 1.1), ('nook', 3.3, AT+1.9, -8.4, -NX, -NY, .9)): web(*a)

# ------------------------------------------------------------------ the attic: under the roof
p = pile('in_attic'); r = ROOMS['attic']; n_ = ROOMS['nook']; kn, top = r['knee'], r['y1']-AT; X0, X1 = r['x0'], r['x1']; hole = [-13.7-X0, -6.0-X0]
cover(p, (X0, AT, -10.5), NX, -NZ, X1-X0, 13, 'boards', 2.7, 1.35, [[hole[0], hole[1], 7.5, 9.5]], shiny(.15), step=1.4); cover(p, (-3.4, AT, -8.3), NX, -NZ, 6.8, 2.2, 'boards', 2.7, 1.35, [], shiny(.15))
cover(p, (X0, AT, r['z0']), NX, NY, X1-X0, kn, 'wood', 1.6, 1.6); cover(p, (X1, AT, r['z1']), -NX, NY, X1-X0, kn, 'wood', 1.6, 1.6, [[X1-3.4, X1+3.4, 0, kn]])
sl = np.hypot(6.5, top-kn); vN, vS = A3(0, (top-kn)/sl, 6.5/sl), A3(0, (top-kn)/sl, -6.5/sl); half = sl*2.5/6.5
cover(p, (X0, AT+kn, r['z0']), NX, vN, X1-X0, sl, 'boards', 2.7, 1.35, step=1.5); nookcut = (n_['y1']-AT-kn)/((top-kn)/sl)
def patch(p, a0, a1, b0, b1, n, name='boards', tw=2.7, th=1.35): # planks on any four corners: a0 -> a1 below, b0 -> b1 above
    a0, a1, b0, b1 = map(A3v, (a0, a1, b0, b1)); lu, lv = max(np.linalg.norm(a1-a0), np.linalg.norm(b1-b0)), max(np.linalg.norm(b0-a0), np.linalg.norm(b1-a1)); nu, nv = max(1, int(np.ceil(lu/tw-.02))), max(1, int(np.ceil(lv/th-.02))); f = lambda u, v: (a0*(1-u)+a1*u)*(1-v)+(b0*(1-u)+b1*u)*v
    for i in range(nu):
        for j in range(nv):
            V = np.array([f(i/nu, j/nv), f((i+1)/nu, j/nv), f((i+1)/nu, (j+1)/nv), f(i/nu, (j+1)/nv)]); F_ = [[0, 1, 2], [0, 2, 3]]; F_ = F_ if np.cross(V[2]-V[0], V[3]-V[1])@n > 0 else [q[::-1] for q in F_]; p.add(V, np.tile(n, (4, 1)), uvs(name, [0, lu/nu/tw, lu/nu/tw, 0], [0, 0, lv/nv/th, lv/nv/th]), F_, 0.)
A3v = lambda q: np.asarray(q, float)
W = 3.4; hv = lambda x: n_['y1']-AT-abs(x)/W*(n_['y1']-AT-n_['knee']); zv = lambda h: r['z1']-(h-kn)/(top-kn)*6.5; vy = lambda x: A3(x, AT+hv(x), zv(hv(x)))   # the valley: where the roof of the gable meets the big roof
for x0, x1 in ((X0, -W), (W, X1)): cover(p, (x1, AT+kn, r['z1']), -NX, vS, x1-x0, sl, 'boards', 2.7, 1.35, step=1.5)
for i in range(6): x0, x1 = -W+i*W/3, -W+(i+1)*W/3; patch(p, vy(x1), vy(x0), (x1, AT+top, -17), (x0, AT+top, -17), A3(0, -6.5/sl, (kn-top)/sl))
for x, n in ((X0, NX), (X1, -NX)): # the ends: planks up to the ridge
    u = np.cross(NY, n); m = 10
    for i in range(m):
        a, b = -6.5+13*i/m, -6.5+13*(i+1)/m; f = lambda q: kn+(top-kn)*(1-abs(q)/6.5); o = A3(x, AT, -17); V = [o+u*a, o+u*b, o+u*b+NY*f(b), o+u*a+NY*f(a)]; h = max(f(a), f(b)); s0 = (i*.37) % .4; p.add(V+[(V[0]+V[3])/2, (V[1]+V[2])/2], np.tile(n, (6, 1)), uvs('wood', [s0, s0+.6, s0+.6, s0, s0, s0+.6], [0, 0, 1, 1, .5, .5]), [[0, 1, 5], [0, 5, 4], [4, 5, 2], [4, 2, 3]], 0.)
for x in np.linspace(X0+.3, X1-.3, 8): # beams
    if abs(x) > 3.6: box(p, (x, AT+kn/2, r['z1']-.06), (.09, kn/2, .07), 'woodd', faces='xXz')
    box(p, (x, AT+kn/2, r['z0']+.06), (.09, kn/2, .07), 'woodd', faces='xXZ')
    for s, on in ((-1, True), (1, abs(x) > 3.6)): a, b = A3(x, AT+kn if on else AT+kn+(top-kn)*.62, -17+s*(6.5 if on else 2.5)), A3(x, AT+top, -17); d = b-a; l = np.linalg.norm(d); M = np.stack([NX, d/l, np.cross(NX, d/l)], 1); box(p, (a+b)/2-NY*.10, (.08, l/2, .10), 'woodd', 0, M, faces='xXzZ')
    box(p, (x, AT+top-1.35, -17), (.08, .10, 2.4), 'woodd', faces='xXyY')
nk = n_['knee']; nt = n_['y1']-AT; W = 3.4; sn = np.hypot(W, nt-nk)
for s in (-1, 1): # the nook of the gable
    n = A3(-s, 0, 0); cover(p, (s*W, AT, -10.5 if s > 0 else -8.3), A3(0, 0, s), NY, 2.2, nk, 'wood', 1.6, 1.6); v = A3(-s*W/sn, (nt-nk)/sn, 0); nn_ = A3(-s*(nt-nk)/sn, -W/sn, 0); [patch(p, (s*x0, AT+hv(x0), -8.3), vy(s*x0), (s*x1, AT+hv(x1), -8.3), vy(s*x1), nn_) for x0, x1 in ((W, W*2/3), (W*2/3, W/3), (W/3, 0))]; p.add([(s*W, AT+kn, -10.5), (s*W, AT+nk, -10.5), (s*W, AT+nk, zv(nk))], np.tile(n, (3, 1)), uvs('woodd', [.1, .1, .5], [.1, .4, .4]), [[0, 1, 2]] if s < 0 else [[0, 2, 1]], 0.)
RO = P['ROUND']; ry = RO['y']-AT; m = 24
AN = sorted([i/m*TAU for i in range(m)]+[np.arctan2(y_, -x_) % TAU for x_, y_ in ((-W, -ry), (W, -ry), (-W, nk-ry), (W, nk-ry), (0., nt-ry))]); AN = [q for i, q in enumerate(AN) if i == 0 or q-AN[i-1] > 1e-4]+[TAU] # through the corners too, else a piece of the wall is missing there
for a0, a1 in zip(AN[:-1], AN[1:]): # the wall with the round window
    def rim(a): # from the window outwards to the edge of the wall
        c, s = -np.cos(a), np.sin(a); t = 9.
        for nx_, ny_, d in ((1, 0, W), (-1, 0, W), (0, -1, ry), ((nt-nk)/sn, W/sn, (W*nt-W*ry)/sn), (-(nt-nk)/sn, W/sn, (W*nt-W*ry)/sn)):
            q = c*nx_+s*ny_; t = min(t, d/q) if q > 1e-6 else t
        return A3(c*t, RO['y']+s*t, n_['z1'])
    c0, c1 = [A3(-np.cos(a)*RO['r'], RO['y']+np.sin(a)*RO['r'], n_['z1']) for a in (a0, a1)]; e0, e1 = rim(a0), rim(a1); V = np.array([c0, c1, e1, e0]); uv = lambda q: (((q[0]+3.4)/3.) % 1.0001*.5+.2, np.clip((q[1]-AT)/5.4, 0, 1)); q = np.array([uv(v) for v in V]); F_ = [[0, 1, 2], [0, 2, 3]]; nn = np.cross(V[1]-V[0], V[2]-V[0]); p.add(V, np.tile(-NZ, (4, 1)), uvs('plaster', q[:, 0], q[:, 1]), F_ if nn[2] < 0 else [f[::-1] for f in F_], 0.)
def ring(p, c, r0, r1, z0, z1, out, col, a=0., seg=24): # a stone ring round the round window
    prof = [(r0, z0), (r0, z1), (r1, z1), (r1, z0)]; M = np.stack([NX, A3(0, 0, out), NY*-out if False else NY], 1)
    for (ra, za), (rb, zb) in zip(prof[:-1], prof[1:]):
        w = np.arange(seg+1)/seg*TAU; V = np.concatenate([[(c[0]+ra*np.cos(q), c[1]+ra*np.sin(q), c[2]+out*za) for q in w], [(c[0]+rb*np.cos(q), c[1]+rb*np.sin(q), c[2]+out*zb) for q in w]]); F_ = []
        for j in range(seg): F_ += [[j, j+1, seg+2+j], [j, seg+2+j, seg+1+j]]
        n = A3(0, 0, out) if za == zb else None; N_ = np.array([(n if n is not None else (-A3(np.cos(q), np.sin(q), 0) if ra == r0 else A3(np.cos(q), np.sin(q), 0))) for q in list(w)*2]); t = np.cross(V[1]-V[0], V[seg+2]-V[0]); F_ = F_ if t@N_[0] > 0 else [f[::-1] for f in F_]; p.add(V, N_, uvs(col, np.tile(np.arange(seg+1)/seg, 2), np.repeat([0, 1], seg+1)), F_, a)
def disc(p, c, r, out, reg_, a, g, seg=24): w = np.arange(seg)/seg*TAU; V = [A3(*c)]+[(c[0]+r*np.cos(q), c[1]+r*np.sin(q), c[2]) for q in w]; U = uvs(reg_, [.5]+[.5+out*np.cos(q)*.5 for q in w], [.5]+[.5+np.sin(q)*.5 for q in w]); F_ = [[0, 1+j, 1+(j+1) % seg] for j in range(seg)]; p.add(V, np.tile(A3(0, 0, out), (seg+1, 1)), U, F_ if out > 0 else [f[::-1] for f in F_], a, g)
ring(p, (0, RO['y'], -8.3), RO['r'], RO['r']+.16, -.22, .06, -1, 'woodd'); disc(p, (0, RO['y'], -8.1), RO['r'], -1, 'pane', glow(.75), 1); panes.append((A3(1.1, RO['y']-1.1, -8.12), A3(-2.2, 0, 0), A3(0, 2.2, 0), A3(0, 0, -1)))
balusters(p, (-13.7, -20), (-6, -20), AT, AT, 12, .9); balusters(p, (-13.7, -18), (-6, -18), AT, AT, 12, .9); balusters(p, (-6, -20), (-6, -18), AT, AT, 4, .9, post=False)
cover(p, (-6, AT-.36, -18), -NX, NY, 7.7, .36, 'wood', 1.6, .36); cover(p, (-13.7, AT-.36, -20), NX, NY, 7.7, .36, 'wood', 1.6, .36)

# ------------------------------------------------------------------ moonlight you can see: the window on the floor, and the beam to it
def beam(room, c, u, v, n, k=1.):
    p = pile('fx_'+MESH(room)[3:]); r = ROOMS[room]; w, h = np.linalg.norm(u), np.linalg.norm(v); s = A3(*u)/w; d = n*1.0+s*.28-NY*.95; d /= np.linalg.norm(d); fl = r['y0']+.015; deep = {'hall': 11.}.get(room, 8.)
    a, b = c, c+v; ta, tb = (a[1]-fl)/-d[1], (b[1]-fl)/-d[1]; pa, pb = a+d*ta, b+d*tb
    lim = lambda q: np.array([np.clip(q[0], r['x0']+.05, r['x1']-.05), q[1], np.clip(q[2], r['z0']+.05, r['z1']-.05)])
    quad(p, lim(pa)+NY*0, u, lim(pb)-lim(pa), 'patch', 0., 2, 3, g=0)                                             # on the floor
    for i in range(3): o = c+u*(.18+.32*i); q = d*min(tb, deep); V = [o, o+v, o+v+q, o+q*min(1, ta/tb+.15)]; e = np.cross(v, q); e /= np.linalg.norm(e); U = uvs('shaft', [.2, .8, .8, .2], [1, 1, 0, 0]); [p.add(V, np.tile(e*s_, (4, 1)), U, [[0, 1, 2], [0, 2, 3]][::1] if s_ > 0 else [[0, 2, 1], [0, 3, 2]], .30*k, 0) for s_ in (1, -1)]
for w in WINDOWS:
    r = ROOMS[w[0]]; o, u, n, L = side(r, w[1]); q = along(r, w[1], w[2]); beam(w[0], o+u*(q-w[3]/2)+NY*(r['y0']+w[4]), u*w[3], NY*(w[5]-w[4]), n)
beam('nook', A3(1.0, RO['y']-1.0, -8.35), A3(-2.0, 0, 0), A3(0, 2.0, 0), A3(0, 0, -1), 1.3)

# ------------------------------------------------------------------ the house from outside
p = pile('ext'); X, ZF, ZB, EH = 15.3, -7.7, -26.3, 8.9
def facade(o, u, L, H, n, wins, holes=(), base=True):
    hs = [list(h) for h in holes]+[[w[0]-w[2]/2, w[0]+w[2]/2, w[1], w[1]+w[3]] for w in wins]; cover(p, o, u, NY, L, H, 'brick', 3.2, 1.6, hs, step=2.6)
    for x, y, w, h, lit in wins:
        c = o+u*(x-w/2)+NY*y; quad(p, c-n*.16, u*w, NY*h, 'pane', glow(.26 if not lit else .30), g=1 if not lit else 0); [quad(p, c+u*e-n*(.16 if f else 0), n*(.16 if f else -.16), NY*h, 'stoned') for e, f in ((0, False), (w, True))]; box_(p, c+u*w/2-NY*.09+n*.05, u, NY, n, (w/2+.15, .09, .12), 'stone'); box_(p, c+u*w/2+NY*(h+.13)+n*.03, u, NY, n, (w/2+.2, .13, .08), 'stone')
        for s in (-1, 1): # shutters, one hangs crooked
            k = ((x*7.3+y) % 1 < .3) and s > 0; e = c+u*(w/2+s*(w/2+w*.26+.05))+NY*(h/2-(.06 if k else 0))+n*.06; M = np.stack([u, NY, n], 1)@tip('z', .09 if k else 0); box(p, e, (w*.25, h/2, .03), 'greend', 0, M, faces='xXZ'); [quad(p, e+M@A3(-w*.19, h*(-.42+.29*j), .032), M@A3(w*.38, 0, 0), M@A3(0, h*.24, .012), 'green') for j in range(3)]
    if base: cover(p, o-NY*.0+n*.06, u, NY, L, .62, 'stone', 3., 1.5, [[h[0], h[1], -1, h[3]] for h in holes], step=3.)
fx = lambda x: x+X
facade(A3(-X, 0, ZF), NX, 2*X, EH, NZ, [(fx(x), G+.9, 1.5, 2.4, i in (0, 3)) for i, x in enumerate((-12.6, -8, 8, 12.6))]+[(fx(x), F1+.8, 1.5, 2.1, i == 2) for i, x in enumerate((-12.6, -8, 8, 12.6))]+[(fx(x), G+1.0, 1.2, 2.3, False) for x in (-4.2, 4.2)]+[(fx(0), G+4.6, 3.4, 2.7, True)], [[fx(-1.15), fx(1.15), G, G+3.1]])
facade(A3(X, 0, ZF), -NZ, ZF-ZB, EH, NX, [(4.8, G+.9, 1.5, 2.4, False), (13.9, G+.5, 2.4, 3.0, False), (4.8, F1+.8, 1.5, 2.1, False), (13.9, F1+.8, 1.5, 2.1, False)]); facade(A3(-X, 0, ZB), NZ, ZF-ZB, EH, -NX, [(4.8, G+1.1, 1.5, 1.9, False), (13.8, G+.9, 1.7, 2.4, False), (4.8, F1+.8, 1.5, 2.1, False), (13.8, F1+.8, 1.5, 2.1, False)]); facade(A3(X, 0, ZB), -NX, 2*X, EH, -NZ, [(5.3, G+.9, 1.5, 2.4, False), (15.3, G+1.4, 1.5, 2.0, False), (25.3, G+1.3, 1.5, 1.7, False), (5.3, F1+.8, 1.5, 2.1, False), (15.3, F1+.8, 1.5, 2.1, False), (25.3, F1+.8, 1.5, 2.1, False)])
for sx in (-1, 1): # corner stones
    for z, sz in ((ZF, 1), (ZB, -1)):
        for i in range(11): k = .34 if i % 2 else .22; box(p, (sx*(X-.0), .42+i*.8, z), (k*.5+.06, .36, (.56-k)*.5+.06), 'stone', faces=('X' if sx > 0 else 'x')+('Z' if sz > 0 else 'z'))
ED, RY = 10.4, 15.9
def roofy(x, t, e=X+1.3): return 9.0+(RY-9.0)*(.62*t+.38*t*t)+.95*abs(x/e)**7*(1-t)**2+.35*abs(x/e)**5*t
for s in (-1, 1): sheet3(p, lambda i, j, s=s: (s*(-X-1.3+2*(X+1.3)*i), roofy(-X-1.3+2*(X+1.3)*i, j), -17+s*ED*(1-j)), 1, 1, 'roof') if False else None
def tiles(f, nu, nv, tu, tv, r, two=False): # a curved roof in pieces of one tile picture each
    for a in range(nu):
        for b in range(nv): sheet3(p, lambda i, j: f((a+i)/nu, (b+j)/nv), tu, tv, r, two=two)
for s in (-1, 1): tiles(lambda i, j, s=s: A3(s*(-X-1.3+2*(X+1.3)*i), roofy(-X-1.3+2*(X+1.3)*i, j), -17+s*ED*(1-j)), 12, 5, 1, 1, 'roof'); sheet3(p, lambda i, j, s=s: (s*(-X-1.3+2*(X+1.3)*i), roofy(-X-1.3+2*(X+1.3)*i, 0)-.02-.24*(1-j), -17+s*ED), 14, 1, 'redd'); sheet3(p, lambda i, j, s=s: (s*(X+1.3-2*(X+1.3)*i), roofy(X+1.3-2*(X+1.3)*i, 0)-.26+.25*j*0, -17+s*(ED-(1.35)*(j))), 14, 1, 'woodd')
tube(p, [(x, roofy(x, 1)+.12, -17) for x in np.linspace(-X-1.3, X+1.3, 13)], .24, 6, 'stoned', shiny(.2))
for sx in (-1, 1): # gable ends, ridge ends that curl up
    m = 12
    for i in range(m): a, b = -9.3+18.6*i/m, -9.3+18.6*(i+1)/m; f = lambda q: roofy(X, 1-abs(q)/ED)-.1; u = NZ*-sx; o = A3(sx*X, EH, -17); V = [o+u*a, o+u*b, A3(sx*X, f(b), -17)+u*b, A3(sx*X, f(a), -17)+u*a]; p.add(V, np.tile(A3(sx, 0, 0), (4, 1)), uvs('brick', [(i % 3)/3, (i % 3+1)/3]*1+[(i % 3+1)/3, (i % 3)/3], [0, 0, min(1, (f(b)-EH)/5), min(1, (f(a)-EH)/5)]), [[0, 1, 2], [0, 2, 3]], 0.)
    e = sx*(X+1.3); tube(p, [(e, roofy(X+1.3, 1)+.1, -17), (e+sx*.5, roofy(X+1.3, 1)+.35, -17), (e+sx*.75, roofy(X+1.3, 1)+.95, -17)], [.24, .17, .04], 6, 'stoned')
    for s in (-1, 1): tube(p, [(sx*(X+1.3), roofy(X+1.3, t), -17+s*ED*(1-t)) for t in np.linspace(0, 1, 6)], .13, 5, 'stoned')
    for z in (-12.4, -21.4): h = 17.2 if z > -17 else 16.6; box(p, (sx*11.2, (12+h)/2, z), (.62, (h-12)/2, .5), part('brick', 0, 0, .5, 1), faces='xXzZ'); box(p, (sx*11.2, h, z), (.74, .12, .62), 'stone'); [lathe(p, [(.16, 0), (.13, .5), (.17, .55)], 7, (sx*11.2+k*.28, h+.1, z), 'redd') for k in (-1, 1)]
# the stepped gable in the middle, with the round window: Flemish below, a jade cap on every step
GZ, WID = -7.45, [(5.1, 8.9, 10.5), (4.25, 10.5, 12.0), (3.35, 12.0, 13.5), (2.4, 13.5, 15.0), (1.4, 15.0, 16.4)]
cover(p, (-5.1, 0, GZ), NX, NY, 10.2, 8.9, 'brick', 3.2, 1.6, [[5.1-1.15, 5.1+1.15, 0, G+3.1], [5.1-1.7, 5.1+1.7, G+4.6, G+7.3], [5.1-4.8, 5.1-3.6, G+1.0, G+3.3], [5.1+3.6, 5.1+4.8, G+1.0, G+3.3]], step=2.6); [cover(p, (s*5.1, 0, GZ-.25 if s < 0 else GZ), A3(0, 0, 1 if s < 0 else -1), NY, .25, 8.9, 'brick', 2.6, 1.3) for s in (-1, 1)]
for s, e in ((-4.2, 1), (4.2, 1)): [quad(p, (s+k*.6, G+1.0, GZ if k > 0 else GZ-.25), (0, 0, -.25 if k > 0 else .25), (0, 2.3, 0), 'stoned', two=True) for k in (-1, 1)]
[quad(p, (k*1.7, G+4.6, GZ), (0, 0, -.25), (0, 2.7, 0), 'stoned', two=True) for k in (-1, 1)]
for w, y0, y1 in WID:
    hol = []; q = RO['r']+.05; rr = [w-q, w+q, max(0, RO['y']-q-y0), min(y1-y0, RO['y']+q-y0)]; hol = [rr] if rr[3] > rr[2]+.01 else []
    cover(p, (-w, y0, GZ), NX, NY, 2*w, y1-y0, 'brick', 3.2, 1.6, hol, step=2.6); cover(p, (w, y0, GZ-.5), -NX, NY, 2*w, y1-y0, 'brick', 3.2, 1.6, step=2.6)
    for s in (-1, 1): quad(p, (s*w, y0, GZ if s > 0 else GZ-.5), (0, 0, -.5 if s > 0 else .5), (0, y1-y0, 0), part('brick', 0, 0, .2, 1)); nx_ = [q_[0] for q_ in WID if q_[0] < w]; i_ = nx_[0] if nx_ else 0; c = s*(w+i_)/2; hw = (w-i_)/2+.10; box(p, (c, y1+.06, GZ-.25), (hw, .07, .36), 'stone'); sheet3(p, lambda i, j: (c-hw-.1+(2*hw+.2)*i, y1+.13+.26*(1-abs(2*j-1))+.10*abs(2*i-1)**3, GZ-.25+.46*(1-2*j)), 4, 2, 'jade')
sq = RO['r']+.05 # the corners between the square hole and the ring
for i in range(24):
    a0, a1 = i/24*TAU, (i+1)/24*TAU; c = [A3(np.cos(a)*RO['r'], RO['y']+np.sin(a)*RO['r'], GZ+.005) for a in (a0, a1)]; e = [A3(np.cos(a)*sq/max(abs(np.cos(a)), abs(np.sin(a))), RO['y']+np.sin(a)*sq/max(abs(np.cos(a)), abs(np.sin(a))), GZ+.005) for a in (a0, a1)]; p.add([c[0], e[0], e[1], c[1]], np.tile(NZ, (4, 1)), uvs('brick', [.1, .3, .3, .1], [.1, .1, .2, .2]), [[0, 1, 2], [0, 2, 3]], 0.)
ring(p, (0, RO['y'], GZ), RO['r'], RO['r']+.24, -.3, .1, 1, 'stone'); disc(p, (0, RO['y'], GZ-.28), RO['r'], 1, 'pane', glow(.42), 0)
lathe(p, [(.12, 0), (.18, .2), (.07, .35), (.13, .6), (.05, .8), (.02, 1.5), (0, 1.7)], 7, (0, 16.5, GZ-.25), 'brass', shiny(.7))
for s in (-1, 1): tiles(lambda i, j, s=s: A3(s*5.4*(1-j), 9.2+5.6*(.8*j+.2*j*j), (GZ-.4-7.6*i) if s < 0 else (GZ-8.0+7.6*i)) if False else A3(s*5.4*(1-j), 9.2+5.6*(.8*j+.2*j*j), (GZ-.45-8.5*(1-i)) if s > 0 else (GZ-.45-8.5*i)), 3, 3, 1, 1, 'roof')
# the porch: red columns and a roof that swings up at its corners
PO = P['PORCH']; cover(p, (PO['x0'], G, PO['z1']), NX, -NZ, 6.8, 2.8, 'flag', 1.7, 1.7, [], shiny(.2)); [cover(p, (s*3.4, 0, PO['z1'] if s > 0 else PO['z0']), A3(0, 0, -s), NY, 2.8, G, 'stone', 3., 1.5) for s in (-1, 1)]; [quad(p, (s*3.0-.4, 0, PO['z1']), (.8, 0, 0), (0, G, 0), 'stone') for s in (-1, 1)]
def porch_steps():
    for i in range(3): z = PO['z1']+.5*(2-i)+.5; y = G*(i+1)/3; quad(p, (-2.6, y-G/3, z), (5.2, 0, 0), (0, G/3, 0), 'stone', 0, 3, 1); quad(p, (-2.6, y, z), (5.2, 0, 0), (0, 0, -.5), 'stone', shiny(.2), 3, 1); [quad(p, (s*2.6, 0, z if s > 0 else z-.5), (0, 0, -.5*s), (0, y, 0), 'stoned') for s in (-1, 1)]
porch_steps()
for s in (-1, 1):
    for z in (-7.2, -5.2): lathe(p, [(.30, 0), (.30, .12), (.22, .2), (.18, .35), (.17, 3.2), (.24, 3.35), (.24, 3.4)], 10, (s*3.0, G, z), 'lacquer', shiny(.4)); box(p, (s*3.0, G+3.5, z), (.34, .10, .34), 'gold', shiny(.5))
    box(p, (s*3.0, G+3.72, -6.2), (.13, .14, 1.6), 'lacquer', shiny(.4))
box(p, (0, G+3.72, -5.2), (3.6, .17, .13), 'gold', shiny(.5)); quad(p, (-2.8, G+2.95, -5.2), (5.6, 0, 0), (0, .6, 0), 'lattice', 0, 1, 1, two=True)
def pr(i, j, s=1): x = -4.3+8.6*i; return A3(x, G+3.95+1.35*(.55*j+.45*j*j)+.62*abs(x/4.3)**5*(1-j)**1.5, -4.3-3.2*j)
tiles(lambda i, j: pr(i, j), 5, 2, 2, 2, 'jade'); sheet3(p, lambda i, j: pr(i, 0)-NY*(.02+.18*(1-j)), 12, 1, 'redd'); sheet3(p, lambda i, j: pr(1-i, j)-NY*.16, 10, 3, 'woodd'); [tube(p, [pr(0 if s < 0 else 1, j)+A3(0, .05, 0) for j in np.linspace(0, 1, 5)], .10, 5, 'stoned') for s in (-1, 1)]
for x in (-2.0, 2.0): lampion(p, x, G+2.75, -4.7, 1.35, .9, .8)
box(p, (0, G+3.36, ZF+.35 if False else -7.38), (1.5, .24, .06), 'gold', shiny(.5)); [box(p, (s*1.27, G+1.6, -7.42), (.12, 1.6, .08), 'stone') for s in (-1, 1)]
for x0, y0, w, h, z in ((-15.3, 3.2, 4.4, 4.6, ZF+.05), (-11.5, 5.6, 3.2, 3.0, ZF+.06), (10.6, 0, 4.6, 4.4, ZF+.07), (13.2, 3.6, 2.1, 3.8, ZF+.05), (-5.1, 6.6, 2.4, 4.2, GZ+.04), (2.9, 9, 1.8, 2.8, GZ+.05)): [quad(p, (x0+a*w/2, y0+b*h/2, z+.012*(a+b)), (w/2, 0, 0), (0, h/2, 0), 'ivy', 0) for a in (0, 1) for b in (0, 1)]
# the hatch: a stone rim round the stairs that come up out of the cellar
for s in (-1, 1): box(p, (-9+s*1.12, .16, -4.2), (.13, .22, 3.5), 'stone')
box(p, (-9, .12, -.35), (1.25, .02, .3), 'stone', shiny(.2))

# ------------------------------------------------------------------ the garden
def tree(name, seed, h=6.5, r=.32):
    g = np.random.default_rng(seed); p = pile(name)
    def go(o, d, l, r, n, seg):
        pts, rs = [o], [r]; m = 4 if n > 2 else 3
        for k in range(m): d = d+g.normal(size=3)*.17+NY*(.04 if n < 4 else 0); d /= np.linalg.norm(d); o = o+d*l/m; pts.append(o); rs.append(r*(1-.45*(k+1)/m))
        tube(p, pts, rs, seg, 'bark', 0, t=(0, min(1, l/3.)))
        if n == 0:
            q = l*2.3; a = g.uniform(0, 6.28)
            for k in (0, 1): u = A3(np.cos(a+k*1.6), 0, np.sin(a+k*1.6)); quad(p, o-u*q*.65-NY*.15, u*q*1.3, NY*q*.85+d*.2, 'twigs', 0, two=True)
            return
        for k in range(3 if n > 1 and g.random() < .7 else 2):
            a = g.uniform(0, TAU); s = A3(np.cos(a), 0, np.sin(a)); e = d*.75+s*g.uniform(.5, .95)+NY*.12; e /= np.linalg.norm(e); go(o, e, l*g.uniform(.62, .8), rs[-1]*.82, n-1, max(3, seg-1))
    for k in range(5): a = k*1.257+g.random(); tube(p, [(0, .5, 0), (np.cos(a)*r*1.5, .14, np.sin(a)*r*1.5), (np.cos(a)*r*3.6, -.12, np.sin(a)*r*3.6)], [r*.75, r*.42, r*.12], 5, 'bark')
    go(A3(0, -.1, 0), A3(.10, 1, .05), h*.42, r, 3, 7)
    q = p.done(); c = q['V'][:, 1].max(); return c
tree('tree_a', 3); tree('tree_b', 11, 5.6, .30)
p = pile('gate')
for s in (-1, 1): # two brick posts that lean a little, a beam with a roof that hangs askew, two iron leaves half open
    M = tip('z', -.035*s if s > 0 else -.02); q = At('gate', s*2.35, 0, 0)
    with q as p_: [quad(p_, M@(rot(k*1.571)@A3(-.42, -.2, .42)), M@(rot(k*1.571)@A3(.84, 0, 0)), M@A3(0, 3.0, 0), part('brick', .1, 0, .42, 1) if True else 'brick', 0, 1, 2) for k in range(4)]; box(p_, M@A3(0, .12, 0), (.52, .22, .52), 'stone', 0, M); box(p_, M@A3(0, 2.88, 0), (.52, .10, .52), 'stone', 0, M); lathe(p_, [(.2, 2.98), (.24, 3.1), (.16, 3.3)], 8, (0, 0, 0), 'stone', 0, M)
    y = np.linspace(0, 1, 7); hinge = A3(s*1.88, 0, 0); a = 1.05*s+(.25 if s > 0 else -.1); d = A3(-s*np.cos(a), -.04*(s > 0), -abs(np.sin(a))); tw = .0
    for i in range(7): x = i/6*1.75; o = hinge+d*x; tube(p, [o+NY*.12, o+NY*(1.9+.45*np.sin(i/6*np.pi))], .022, 4, 'iron', shiny(.3)); lathe(p, [(.0, 0), (.035, .05), (0, .18)], 4, o+NY*(1.88+.45*np.sin(i/6*np.pi)), 'iron')
    for y_ in (.3, 1.2, 1.75): tube(p, [hinge+NY*y_, hinge+d*1.75+NY*y_], .026, 4, 'iron', shiny(.3))
    for k in range(2): c = hinge+d*(.5+.75*k)+NY*.75; tube(p, [c+d*.28*np.cos(t)*(1-t/9)+NY*.28*np.sin(t)*(1-t/9) for t in np.linspace(0, 7, 14)], .016, 3, 'iron', shiny(.3))
M = tip('z', .055); box(p, (0, 3.42, 0), (3.3, .13, .16), 'lacquer', shiny(.3), M)
def gr(i, j, s): x = -3.7+7.4*i; return M@A3(x, .10+.55*(.6*j+.4*j*j)+.42*abs(x/3.7)**5*(1-j), s*.85*(1-j))+NY*3.5
for s in (-1, 1): [sheet3(p, lambda i, j, k=k, s=s: gr((k+i)/5 if s > 0 else 1-(k+i)/5, j, s), 2, 2, 'jade') for k in range(5)]; sheet3(p, lambda i, j, s=s: gr(i if s > 0 else 1-i, 0, s)-NY*.10*(1-j), 10, 1, 'redd'); sheet3(p, lambda i, j, s=s: gr(1-i if s > 0 else i, j, s)-NY*.09, 8, 1, 'woodd')
box(p, (0, 3.05, .05), (.75, .24, .04), 'gold', shiny(.4), tip('z', .10)); [tube(p, [(x, 3.38, .05), (x*1.0, 3.25, .05)], .01, 3, 'iron') for x in (-.6, .6)]
p = pile('fence') # one piece of iron fence on a low wall, 2.4 m
box(p, (0, .16, 0), (1.2, .22, .16), 'stone'); [tube(p, [(-1.05+i*.35, .38, 0), (-1.05+i*.35+.02*np.sin(i*4), 1.55, .02*np.cos(i*5))], .02, 4, 'iron', shiny(.3)) for i in range(7)]; [lathe(p, [(0, 0), (.032, .05), (0, .17)], 4, (-1.05+i*.35, 1.54, 0), 'iron') for i in range(7)]; [box(p, (0, y, 0), (1.2, .02, .016), 'iron', shiny(.3), faces='yYzZ') for y in (.55, 1.35)]
p = pile('stonelamp') # a stone lantern, Chinese roof, a light inside
lathe(p, [(.34, 0), (.32, .12), (.16, .2), (.12, .5), (.14, .72), (.30, .80), (.31, .88)], 8, (0, 0, 0), 'stone'); [box(p, rot(k*1.571)@A3(.17, 1.04, .17), (.045, .17, .045), 'stone', 0, rot(k*1.571)) for k in range(4)]; box(p, (0, 1.04, 0), (.15, .15, .15), 'lamp', glow(.8), g=0, faces='xXzZ'); lathe(p, [(.30, 1.22), (.50, 1.30), (.47, 1.34), (.22, 1.48), (.09, 1.58), (.11, 1.66), (.05, 1.74), (0, 1.80)], 8, (0, 0, 0), 'stoned')
p = pile('signpost'); tube(p, [(0, -.2, 0), (.03, 1.1, 0), (0, 1.5, 0)], [.06, .05, .05], 6, 'wood'); box(p, (0, 1.18, .07), (.34, .5, .03), 'woodd', 0, tip('z', .06)); quad(p, tip('z', .06)@A3(-.31, -.46, .035)+A3(0, 1.18, .07), tip('z', .06)@A3(.62, 0, 0), tip('z', .06)@A3(0, .92, 0), 'sign')

# ------------------------------------------------------------------ loose things
p = pile('leaf'); box(p, (.5, .5, 0), (.5, .5, .028), 'door', shiny(.3), rs={'x': 'woodd', 'X': 'woodd', 'y': 'woodd', 'Y': 'woodd'})                    # half a door, 1 x 1: the hinge at x = 0
p = pile('bookleaf'); box(p, (0, .5, 0), (.5, .5, .12), 'books', 0, rs={'x': 'woodd', 'X': 'woodd', 'y': 'woodd', 'Y': 'woodl'})
p = pile('candle'); lathe(p, [(.13, 0), (.12, .015), (.045, .03), (.03, .05), (.045, .09), (.06, .10), (.058, .105)], 12, (0, 0, 0), 'brass', shiny(.8)); tube(p, [(.045, .05, 0), (.10, .06, 0), (.11, .10, 0), (.055, .10, 0)], .008, 5, 'brass', shiny(.8)); lathe(p, [(.045, .10), (.044, .33), (.036, .345), (0, .338)], 12, (0, 0, 0), 'wax', 0.); [lathe(p, [(.0, 0), (.012, .02), (.008, .08), (0, .1)], 5, (.043*np.cos(k*2.2), .22-.03*k, .043*np.sin(k*2.2)), 'wax') for k in range(3)]; tube(p, [(0, .335, 0), (.003, .37, 0)], .004, 3, 'ink')
p = pile('flame'); lathe(p, [(0, -.01), (.022, .025), (.026, .05), (.017, .09), (.007, .13), (0, .165)], 7, (0, 0, 0), 'flame', glow(1.), g=0)
p = pile('handlamp') # the lantern you carry: a little house of brass and paper, its ring at 0
tube(p, [(-.05, -.05, 0), (-.035, -.01, 0), (0, 0, 0), (.035, -.01, 0), (.05, -.05, 0)], .007, 4, 'brass', shiny(.8)); lathe(p, [(.10, -.15), (.13, -.13), (.05, -.07), (.02, -.05)], 6, (0, 0, 0), 'brassd', shiny(.7)); lathe(p, [(.085, -.36), (.095, -.15)], 6, (0, 0, 0), 'paper', glow(1.), g=0); lathe(p, [(.0, -.40), (.12, -.39), (.12, -.36), (.09, -.355)], 6, (0, 0, 0), 'brassd', shiny(.7)); [tube(p, [(.1*np.sin(k*TAU/6), -.37, .1*np.cos(k*TAU/6)), (.105*np.sin(k*TAU/6), -.14, .105*np.cos(k*TAU/6))], .008, 3, 'brass', shiny(.8)) for k in range(6)]
p = pile('rocker')
[tube(p, [(s*.24, .13, -.50), (s*.24, .03, -.25), (s*.24, 0, 0), (s*.24, .03, .25), (s*.24, .12, .48)], .02, 5, 'wood', shiny(.4)) for s in (-1, 1)]; [tube(p, [(s*.23, .02, .2), (s*.22, .42, .22)], .022, 5, 'wood', shiny(.4)) for s in (-1, 1)]; [tube(p, [(s*.23, .03, -.2), (s*.21, .42, -.2), (s*.2, 1.12, -.36)], .024, 5, 'wood', shiny(.4)) for s in (-1, 1)]; plump(p, (0, .44, 0), (.24, .04, .24), 'rose', 0, e=5, nx=10, ny=3); [box(p, (-.14+.07*k, .80, -.285), (.018, .32, .008), 'woodl', shiny(.4), tip('x', -.22)) for k in range(5)]; box(p, (0, 1.12, -.36), (.22, .05, .018), 'woodl', shiny(.4), tip('x', -.22)); [tube(p, [(s*.225, .64, .2), (s*.235, .68, 0), (s*.21, .70, -.24)], .02, 5, 'woodl', shiny(.4)) for s in (-1, 1)]; [tube(p, [(s*.225, .44, .19), (s*.225, .65, .2)], .016, 4, 'wood') for s in (-1, 1)]
p = pile('lid'); sheet3(p, lambda i, j: (-.67+1.34*i, .16*np.sin(np.pi*j), .84-.86*j+0), 2, 6, 'chest', shiny(.25)); sheet3(p, lambda i, j: (.65-1.3*i, .14*np.sin(np.pi*j)-.01, .82-.82*j), 2, 5, 'woodd'); [sheet3(p, lambda i, j, s=s: (s*.67, .16*np.sin(np.pi*i)*j, (.84-.86*i) if s > 0 else (-.02+.86*i)), 6, 1, 'woodd', two=True) for s in (-1, 1)]; box(p, (0, -.03, .85), (.07, .06, .015), 'brass', shiny(.8))
p = pile('hand') # an arm out of the water, long fingers; the wrist at 1 m
tube(p, [(0, -.35, 0), (.02, .3, .01), (0, .72, 0), (0, .95, .01)], [.075, .06, .045, .04], 7, 'skin', shiny(.5)); plump(p, (0, 1.05, .01), (.075, .11, .035), 'skin', shiny(.5), e=3, nx=9)
for k, (x, l, a) in enumerate(((-.062, .19, -.22), (-.022, .23, -.07), (.020, .22, .06), (.060, .18, .2))): b = A3(x, 1.13, .01); d1, d2, d3 = A3(np.sin(a), np.cos(a), .05), A3(np.sin(a*1.3), .85, .45), A3(np.sin(a), .45, .85); q1 = b+d1*l*.45; q2 = q1+d2*l*.36; tube(p, [b, q1, q2, q2+d3*l*.28], [.021, .019, .016, .006], 5, 'skin', shiny(.5)); tube(p, [q2+d3*l*.12, q2+d3*l*.38], [.012, .002], 4, 'skind', shiny(.8))
tube(p, [(-.06, .98, .01), (-.14, 1.05, .04), (-.17, 1.13, .08), (-.165, 1.18, .11)], [.028, .022, .018, .005], 5, 'skin', shiny(.5))
p = pile('mask'); m = 14; sheet3(p, lambda i, j: (-1+2*i, -1+2*j, .55*np.sqrt(max(0, 1-(2*i-1)**2*.98))*np.sqrt(max(0, 1-(2*j-1)**2*.98))-.10*np.exp(-(((abs(2*i-1)-.37)/.18)**2+((2*j-1-.12)/.18)**2))+.10*np.exp(-(((2*i-1)/.09)**2+((2*j-1+.06)/.2)**2))), m, m, 'face', glow(.20), g=1)  # the big face: 2 x 2, bulging to +z, deep where the eyes are
p = pile('eyeball'); disc(p, (0, 0, 0), 1., 1, 'eye', glow(.55), 1, 14)
p = pile('lady'); quad(p, (-.5, -.75, 0), (1.0, 0, 0), (0, 1.5, 0), 'lady', 0, 2, 2); p2 = pile('ladyless'); quad(p2, (-.5, -.75, 0), (1.0, 0, 0), (0, 1.5, 0), 'empty', 0, 2, 2)
p = pile('goldframe'); [box(p, (k*.55, 0, .03), (.06, .86, .06), 'gold', shiny(.6)) for k in (-1, 1)]; [box(p, (0, k*.80, .03), (.55, .06, .06), 'gold', shiny(.6)) for k in (-1, 1)]; [lathe(p, [(0, 0), (.09, .04), (0, .10)], 8, (0, .86, .04), 'brass', shiny(.8))]
p = pile('ball'); lathe(p, [(0, -.16), (.11, -.115), (.155, -.04), (.155, .04), (.11, .115), (0, .16)], 12, (0, 0, 0), 'quilt', shiny(.2))
p = pile('musicbox'); box(p, (0, .07, 0), (.16, .07, .11), 'gold', shiny(.6)); box(p, (0, .19, -.10), (.16, .09, .012), 'gold', shiny(.6), tip('x', -.3)); lathe(p, [(.0, 0), (.09, .004), (.09, .012), (0, .014)], 10, (0, .14, 0), 'red', shiny(.4)); lathe(p, [(.035, 0), (.012, .06), (.018, .09), (0, .13)], 7, (0, .155, 0), 'moon', shiny(.4)); tube(p, [(.16, .07, 0), (.21, .07, 0), (.21, .11, 0)], .008, 4, 'brass', shiny(.8))
p = pile('fan'); [quad(p, (0, 0, .001*k), (.16*np.cos(.5+k*.32), .16*np.sin(.5+k*.32), 0), (.16*np.cos(.82+k*.32)-.0*np.cos(.5), .16*np.sin(.82+k*.32), 0), 'brass', shiny(.4), two=True) for k in range(6)]
p = pile('duck'); plump(p, (0, .05, 0), (.10, .07, .14), 'brass', 0, e=2.2, nx=9); plump(p, (0, .16, .08), (.06, .06, .06), 'brass', 0, e=2, nx=8); plump(p, (0, .15, .16), (.03, .015, .04), 'red', 0, e=2, nx=6, ny=3)

# ------------------------------------------------------------------ the light that lies in the points
if 'count' in sys.argv: print({k: v.n for k, v in sorted(piles.items(), key=lambda q: -q[1].n)}, sum(v.n for v in piles.values())); print(COUNT); sys.exit()
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
t0 = time.time(); parts = {k: v.done() for k, v in piles.items() if v.n}; IN = [k for k in parts if k.startswith('in_')]
def tree_of(ks, extra=()): 
    Vs, Fs, n = [], [], 0
    for k in ks: q = parts[k]; Vs.append(q['V']); Fs.append(q['F']); Fs[-1] = Fs[-1]+n; n += len(q['V'])
    m = sum(len(f) for f in Fs)
    for V, F_ in extra: Vs.append(np.array(V, float)); Fs.append(np.array(F_)+n); n += len(V)
    return BVHTree.FromPolygons(np.concatenate(Vs).tolist(), np.concatenate(Fs).tolist()), m
glass = [([o, o+u, o+u+v, o+v], [[0, 1, 2], [0, 2, 3]]) for o, u, v, n in panes]; K = 14 if QUICK else 40; gi = np.arange(K)+.5; ph = gi*2.399963; ct = np.sqrt(1-gi/K); hemi = np.stack([np.sqrt(1-ct**2)*np.cos(ph), np.sqrt(1-ct**2)*np.sin(ph), ct], -1); MOON = Vector((-.45, .62, .64)).normalized(); INF = 1e9
def bake(V, N_, tree, m, lamps, reach, sky=False):
    ray = tree.ray_cast; out = np.zeros((len(V), 3)); up = np.where(np.abs(N_[:, 1:2]) < .9, NY[None], NX[None]); X_ = np.cross(up, N_); X_ /= np.linalg.norm(X_, axis=1, keepdims=True); Y_ = np.cross(N_, X_); L = np.array(lamps) if lamps else np.zeros((0, 4))
    for i in range(len(V)):
        o = Vector(V[i]+N_[i]*.03); D = hemi[:, :1]*X_[i]+hemi[:, 1:2]*Y_[i]+hemi[:, 2:]*N_[i]; ao = day = lamp = 0.
        for d in D:
            r_ = ray(o, Vector(d), 40.)
            if r_[0] is None: ao += 1
            else: day += r_[2] >= m; ao += 1. if r_[2] >= m else min(1., r_[3]/reach)**.7
        if sky: day = K*.5*(ray(o, MOON, 80.)[0] is None)
        for lx, ly, lz, lw in L:
            q = A3(lx, ly, lz)-V[i]; l2 = q@q
            if l2 > 60: continue
            l_ = np.sqrt(l2); q /= max(l_, 1e-6); c = max(0., (q@N_[i]+.3)/1.3)
            if c > 0 and (l_ < .35 or ray(o, Vector(q), l_-.3)[0] is None): lamp += lw*c/(.5+l2*.45)
        out[i] = ao/K, day/K, lamp
    return out
tr, m = tree_of(IN, glass); ground = ([(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60)], [[0, 2, 1], [0, 3, 2]])
for k, q in parts.items():
    N_ = q['N']; l = np.linalg.norm(N_, axis=1); N_[l < .5] = NY; q['N'] = N_/np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-6); y_ = q['V'][:, 1]
    if k.startswith('in_'): b = bake(q['V'], q['N'], tr, m, LAMPS+[(*[c['x'], c['y']+.45, c['z']], 1.3) for c in P['CANDLES']], 1.1); q['L'] = np.stack([np.clip(b[:, 0], 0, 1)**1.1, np.clip(1-np.exp(-b[:, 1]*6.5), 0, 1), np.clip(1-np.exp(-b[:, 2]*.85), 0, 1)], -1)
    elif k in ('ext', 'gate', 'tree_a', 'tree_b', 'fence', 'stonelamp'): t_, m_ = tree_of([k], [ground]); b = bake(q['V'], q['N'], t_, m_+9, [], 1.6, True); q['L'] = np.stack([np.clip(b[:, 0]*1.1, 0, 1), np.clip(b[:, 1]*2, 0, 1), np.zeros(len(b))], -1)
    elif k.startswith('fx_'): q['L'] = np.ones((len(y_), 3))
    else: t_, m_ = tree_of([k]); b = bake(q['V'], q['N'], t_, m_, [], .25); q['L'] = np.stack([np.clip(b[:, 0]*1.05, 0, 1), np.full(len(b), .35), np.full(len(b), .5)], -1)
    own = q['G'] >= 0; gl = own & (q['A'] > .5); q['L'][gl, 1] = q['G'][gl]; q['L'][gl, 2] = 1-q['G'][gl]
    if k.startswith('fx_'): q['L'][:, 0] = np.where(q['G'] > .3, 0, 1)                      # red 0: a cobweb, lies over; 1: light, comes on top
print('light', round(time.time()-t0), 's')

# ------------------------------------------------------------------ write it down
DST = f'{WEB}/assets'; A = T.paint(); im = Image.fromarray((np.clip(A, 0, 1)*255).astype('u1'), 'RGBA')
im.save(f'{DST}/haunt.webp', 'WEBP', quality=66, method=6, exact=True, alpha_quality=80); sm = Image.merge('RGBA', [c.resize((SHEET[0]//2, SHEET[1]//2), Image.LANCZOS) for c in im.split()]); sm.save(f'{DST}/haunt_s.webp', 'WEBP', quality=80, method=6, exact=True, alpha_quality=80)
def weld(q): k = np.c_[np.round(q['V']*2000), np.round(q['N']*24), np.round(q['U']*9000), np.round(q['A']*250), np.round(q['L']*32)].astype(int); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); F_ = inv.ravel()[q['F']]; ok = (F_[:, 0] != F_[:, 1]) & (F_[:, 1] != F_[:, 2]) & (F_[:, 0] != F_[:, 2]); return {**{a: q[a][i] for a in 'VNUAL'}, 'F': F_[ok], 'name': q['name']}
out, place = [], {}
for k, q in parts.items():
    q = weld(q); lo, hi = q['V'].min(0), q['V'].max(0); o = np.round((lo+hi)/2, 2) if k.startswith(('in_', 'ext', 'fx_')) else np.zeros(3); s = 2.**np.ceil(np.log2(np.abs(q['V']-o).max()/3.99)); V = (q['V']-o)/s; step = s/8192; V = np.round(V*s/.004)*.004/s if k.startswith(('in_', 'ext')) else V
    place[k] = [*o.tolist(), float(s)]; out.append(dict(name=k, V=V, N=np.round(q['N']*24)/24, U=np.round(q['U']*8192)/8192, F=q['F'], C=np.c_[np.round(q['L']*32)/32, q['A']]))
def close(o): # points in the order in which they are first used, and the triangles as 'how far below the highest so far': gzip likes that three times better (echo/haunt_house.js turns it back)
    F = o['F']; q = np.round(o['V'][F].mean(1)*2); f = F.ravel(); _, first = np.unique(f, return_index=True); order = f[np.sort(first)]; new = np.full(len(o['V']), -1); new[order] = np.arange(len(order)); f = new[f]; hi = np.maximum.accumulate(np.concatenate([[-1], f]))[:-1]+1
    for a in 'VNUC': o[a] = o[a][order]
    o['F'] = (hi-f).reshape(-1, 3); assert o['F'].min() >= 0; return o
[close(o) for o in out]
pack(out, dict(coded=1, place=place, size=SHEET, regions={k: R[k] for k in ('halo', 'puff', 'shaft', 'pane', 'eye', 'face', 'web')}), f'{DST}/haunt.pack')
c = {o['name']: len(o['F']) for o in out}; print('in', sum(v for k, v in c.items() if k.startswith('in_')), 'all', sum(c.values()), 'points', sum(len(o['V']) for o in out), {o['name']: len(o['V']) for o in out if len(o['V']) > 900}, {k: os.path.getsize(f'{DST}/haunt{k}')//1000 for k in ('.pack', '.webp', '_s.webp')}, 'kB', round(time.time()-t0), 's')
