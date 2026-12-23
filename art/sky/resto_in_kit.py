"""CHEN'S GARDEN, the rooms inside: the kit. Metres of the site (resto_plan.js): x east, z south, y up. Every wall is one-sided: its good side looks into the room.
Two kinds of things: SHELL = walls, floors, ceilings, table tops: big flat pieces, their paint repeats in metres (the shader does that), their light lies in a picture
of its own (resto_light.webp). PILE = everything else: own place on the painted sheet, light in the points."""
import os, sys, json, subprocess, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); WEB = os.environ.get('ROOMS_WEB', f'{HERE}/../../web')+'/sky'; QUICK = 'quick' in sys.argv
import resto_in_tex as T
from resto_in_tex import R, flat, srgb
js = lambda f, w: json.loads(subprocess.check_output(['node', '-e', f"import('{WEB}/places/{f}').then(m=>console.log(JSON.stringify({w})))"]))
P = js('resto_plan.js', '{...m}'); PANES = js('resto_front.js', 'm.PANES')
F, C, TAU = P['FLOOR'], P['CEIL'], np.pi*2; TOP, SEAT = F+P['TABLE_H'], F+P['SEAT_H']; SHEET = (T.N, T.N); rng = np.random.default_rng(3); DADO, TH = F+.90, .08
A3 = lambda *p: np.array(p, float)

class Pile:
    count = {}
    def __init__(self, name): self.name, self.V, self.N, self.U, self.F, self.A, self.B, self.n = name, [], [], [], [], [], [], 0
    def add(self, V, N, U, F_, a=0., B=None):
        f = sys._getframe(1)
        while f.f_code.co_name != '<module>': f = f.f_back
        k = self.name, os.path.basename(f.f_code.co_filename), f.f_lineno; Pile.count[k] = Pile.count.get(k, 0)+np.size(F_)//3; V = np.asarray(V, float); self.V.append(V); self.B.append(V if B is None else B); self.N.append(np.asarray(N, float)); self.U.append(np.asarray(U, float)); self.F.append(np.asarray(F_, int).reshape(-1, 3)+self.n); self.A.append(np.broadcast_to(np.asarray(a, float), (len(V),)).copy()); self.n += len(V)
    def done(self): return dict(name=self.name, V=np.concatenate(self.V), N=np.concatenate(self.N), B=np.concatenate(self.B), U=np.concatenate(self.U), F=np.concatenate(self.F), A=np.concatenate(self.A))
piles = {}
def pile(name): return piles.setdefault(name, Pile(name))
COPY = []                                                        # things that are there more than once lie in the pack one time; resto_in.js puts the copies in the rooms
def proto(name, make): make(pile('u_'+name)) if 'u_'+name not in piles else None
def copy(name, to, x, y, z, yaw=0., s=1., du=0): COPY.append((name, to, x, y, z, yaw, s, du))   # du: so many dots of the sheet further to the right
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

# ------------------------------------------------------------------ the shell: flat pieces with their paint in metres and their light in a picture
# how big one picture of the sheet is on the wall: wide, high, where it starts; index = its number in the shader
TILES = dict(plaster=(2.2, 2.2, 0), dado=(2.16, DADO-F, F), woodwall=(2.7, C-F, F), stone=(4.5, 2.32, F), marble=(2.4, 2.4, 0), white=(1, 1, 0), tile=(1, 1, 0), ceil=(2.2, 2.2, 0), rail=(.9, .09, DADO-.04), front=(1.66, 1.02, F), table=(1.1, 1.1, 0), panelwood=(1.3, 1.3, 0), linen=(1.3, F+.85, 0), beam=(1.15, .29, 0), leather=(1, 1, 0), carve=(.8, .8, 0))
NR = {k: i for i, k in enumerate(TILES)}
class Shell:
    def __init__(self, name): self.name, self.Q = name, []
rects, shells = [], {}
def shell_of(name): return shells.setdefault(name, Shell(name))
def rect(w, h, dens=None): rects.append([w, h, dens]); return len(rects)-1
def piece(s, V, n, F_, r, rc, lo, a=0., phase=0., fit=1.):        # V corners, n direction, lo: the corners in metres inside their piece of the light
    b = round((np.clip(fit, .5, 1.5)-.5)*255); s.Q.append(dict(V=np.asarray(V, float), N=np.tile(np.asarray(n, float), (len(V), 1)), F=np.asarray(F_, int).reshape(-1, 3), r=NR[r], rc=rc, lo=np.asarray(lo, float), a=a, ph=phase % 1, b=b))
def fits(x, W, n0=1): k = max(1, round(x/W*n0)); return x/(k*W/n0)   # so many whole panels fit in x metres: how much wider or smaller they get
def flatp(s, o, u, v, r, a=0., dens=None, fit=None, rc=None, at=(0, 0)): # one flat four-sided piece
    o, u, v = A3(*o), A3(*u), A3(*v); n = np.cross(u, v); n /= np.linalg.norm(n); lu, lv = np.linalg.norm(u), np.linalg.norm(v); rc = rect(lu, lv, dens) if rc is None else rc
    along = 2 if abs(n[0]) > abs(n[2]) else 0; f = 1. if fit is None else fit; b = .5+round((np.clip(f, .5, 1.5)-.5)*255)/255; ph = -min(o[along], (o+u)[along])/(TILES[r][0]*b) if fit is not None else 0.
    piece(s, [o, o+u, o+u+v, o+v], n, [[0, 1, 2], [0, 2, 3]], r, rc, [(at[0], at[1]), (at[0]+lu, at[1]), (at[0]+lu, at[1]+lv), (at[0], at[1]+lv)], a, ph, f)
def disc(s, x, y, z, r, reg, a=0., n=28, dens=None):
    w = np.arange(n)/n*TAU; V = np.c_[x+r*np.sin(w), np.full(n, y), z+r*np.cos(w)]; piece(s, np.r_[V, [[x, y, z]]], (0, 1, 0), [[n, i, (i+1) % n] for i in range(n)], reg, rect(2*r, 2*r, dens), np.r_[np.c_[r+r*np.sin(w), r+r*np.cos(w)], [[r, r]]], a)
def span(L, H):
    out, x = [], 0.
    for a, b, *_ in sorted(H): out.append((x, a)); x = max(x, b)
    return [(a, b) for a, b in out+[(x, L)] if b-a > .02]
def wall(s, x0, z0, x1, z1, holes=(), kind='plaster', dado=True, y0=F, y1=C, crown=True, plinth=True): # walk round a room with the clock; holes: [from, to, bottom, top] along x or z of the site
    d = A3(x1-x0, 0, z1-z0); L = np.linalg.norm(d); d /= L; n = A3(-d[2], 0, d[0]); ax = 0 if abs(d[0]) > abs(d[2])-1e-6 else 2; base = x0 if ax == 0 else z0; sg = np.sign(d[ax]); o0 = A3(x0, 0, z0)
    H = [(min((a-base)*sg, (b-base)*sg)/abs(d[ax]), max((a-base)*sg, (b-base)*sg)/abs(d[ax]), lo, hi) for a, b, lo, hi in holes]; H = [(max(a, 0.), min(b, L), lo, hi) for a, b, lo, hi in H if b > 0 and a < L]
    xs = sorted({0., L} | {round(e, 4) for h in H for e in h[:2]}); ys = sorted({y0, y1} | ({DADO} if dado and y0 < DADO < y1 else set()) | {float(np.clip(q, y0, y1)) for h in H for q in h[2:]}); rc = rect(L, y1-y0); runs = span(L, [h for h in H if h[2] < DADO-.02])
    for a, b in zip(xs[:-1], xs[1:]):
        for lo, hi in zip(ys[:-1], ys[1:]):
            if b-a < 1e-3 or hi-lo < 1e-3 or any(h[0]-1e-3 < (a+b)/2 < h[1]+1e-3 and h[2]-1e-3 < (lo+hi)/2 < h[3]+1e-3 for h in H): continue
            o = o0+d*a+A3(0, lo, 0); q = o+d*(b-a); r, f, ph, g = kind, 1., 0., 0.
            if (dado and hi <= DADO+1e-3) or kind == 'woodwall':
                r = 'dado' if dado and hi <= DADO+1e-3 else kind; ra, rb = next((e for e in runs if e[0]-1e-3 <= (a+b)/2 <= e[1]+1e-3), (0, L)); f = fits(rb-ra, TILES[r][0], 2 if r == 'dado' else 3); fb = .5+round((np.clip(f, .5, 1.5)-.5)*255)/255; s0 = min((o0+d*ra)[ax], (o0+d*rb)[ax]); ph = -s0/(TILES[r][0]*fb); g = shiny(.42)
            piece(s, [o, q, q+A3(0, hi-lo, 0), o+A3(0, hi-lo, 0)], n, [[0, 1, 2], [0, 2, 3]], r, rc, [(a, lo-y0), (b, lo-y0), (b, hi-y0), (a, hi-y0)], g, ph, f)
    for a, b in runs if dado else (): # the rail on top of the dado: a light round wood
        p = o0+d*a+A3(0, DADO-.045, 0); l = d*(b-a); r2 = rect(b-a, .16); flatp(s, p+n*.035, l, (0, .055, 0), 'rail', shiny(.5), rc=r2); flatp(s, p+n*.035+A3(0, .055, 0), l, A3(0, .012, 0)-n*.035, 'rail', shiny(.5), rc=r2, at=(0, .06)); flatp(s, p, l, n*.035, 'rail', 0, rc=r2, at=(0, .11))
    if plinth and y0 == F and kind != 'stone':
        for a, b in span(L, [h for h in H if h[2] < F+.05]): p = o0+d*a+A3(0, F, 0); l = d*(b-a); r2 = rect(b-a, .14); flatp(s, p+n*.018, l, (0, .085, 0), 'rail', shiny(.4), rc=r2); flatp(s, p+n*.018+A3(0, .085, 0), l, -n*.018, 'rail', shiny(.4), rc=r2, at=(0, .09))
    if crown and y1 == C: # a small white moulding below the ceiling
        r2 = rect(L, .2); p = o0+A3(0, C-.12, 0); flatp(s, p, d*L, n*.03, 'ceil', rc=r2); flatp(s, p+n*.03, d*L, (0, .035, 0), 'ceil', rc=r2, at=(0, .03)); flatp(s, p+n*.03+A3(0, .035, 0), d*L, A3(0, .085, 0)+n*.075, 'ceil', rc=r2, at=(0, .065))
def place(W_=1024):                                               # all pieces of light on one sheet, tallest first; returns the size and the corner of every piece
    D = 14 if QUICK else 26; S_ = [(int(np.ceil(w*(d or D)))+4, int(np.ceil(h*(d or D)))+4, (d or D)) for w, h, d in rects]; at = [None]*len(S_); turned = [False]*len(S_); skyl = np.zeros(W_, int); order = sorted(range(len(S_)), key=lambda i: -max(S_[i][:2]))
    for i in order:
        w, h, _ = S_[i]; best = None
        for t in (False, True):
            a, b = (h, w) if t else (w, h)
            if a > W_: continue
            m = np.lib.stride_tricks.sliding_window_view(skyl, a).max(1); k = int(np.argmin(m)); best = min(best or (1e9,), (m[k]+b, k, int(m[k]), t, a, b))
        _, x, y, t, a, b = best; at[i] = (x+2, y+2); turned[i] = t; skyl[x:x+a] = y+b
    return (W_, int(np.ceil(skyl.max()/64)*64)), at, turned, [q[2] for q in S_]
def shell_done(name, at, turned, dens, size):                     # points, light places (0..1) and what the shader has to know
    s = shells[name]; V, N_, U, F_, C_, k = [], [], [], [], [], 0
    for q in s.Q: x, y = at[q['rc']]; l = q['lo']*dens[q['rc']]; l = l[:, ::-1] if turned[q['rc']] else l; V.append(q['V']); N_.append(q['N']); U.append((l+(x, y))/size); F_.append(q['F']+k); C_.append(np.tile([q['r']/255, q['ph'], q['b']/255, q['a']], (len(q['V']), 1))); k += len(q['V'])
    return dict(name=name, V=np.concatenate(V), N=np.concatenate(N_), U=np.concatenate(U), F=np.concatenate(F_), C=np.concatenate(C_))
