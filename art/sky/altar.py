"""CLOUD GARDEN - the Altar of Still Water (spell 63): a narrow tower of five curved black roofs that stands in the water, bronze bells, violet candles,
a broad stair that goes down INTO the water, and in its middle a stone fox with closed eyes; and the two hands that make the sign. Own design, no pictures used.
    python3 art/sky/altar.py                 writes web/sky/assets/ult/altar.pack (gzip: one line of json, then the numbers)
Every point has: place, direction, and four bytes: material, how open it lies (shadow in the corners), how much candle light falls on it, and a number of its own.
Front is +z, the water is y = 0, metres. Nothing but numpy. Read by web/sky/combat/finale_63_stage.js."""
import json, gzip, os, numpy as np
from math import pi, cos, sin
LACQ, GOLD, STONE, TILE, PANE, WAX, BRONZE, RED, SKIN, SILK = range(10)
rng = np.random.default_rng(63)
# ---------------------------------------------------------------- building with plates, tubes and turned shapes
class Shape:
    def __init__(s): s.V, s.N, s.M, s.X, s.F, s.n = [], [], [], [], [], 0
    def add(s, V, F, N=None, mat=0, x=0):
        V = np.asarray(V, float); F = np.asarray(F, int)
        if N is None:                                                       # every face its own points: hard edges
            V = V[F].reshape(-1, 3); F = np.arange(len(V)).reshape(-1, 3); N = np.cross(V[1::3]-V[0::3], V[2::3]-V[0::3]); N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-9; N = np.repeat(N, 3, 0)
        s.V.append(V); s.N.append(N); s.M.append(np.full(len(V), mat)); s.X.append(np.broadcast_to(x, len(V)).astype(float)); s.F.append(F+s.n); s.n += len(V)
    def box(s, c, h, mat, x=0, top=1., skip=()):
        c, h = np.array(c, float), np.array(h, float); v = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], float); v[v[:, 1] > 0] *= [top, 1, top]
        Q = {'x-': (0, 1, 3, 2), 'x+': (4, 6, 7, 5), 'y-': (0, 4, 5, 1), 'y+': (2, 3, 7, 6), 'z-': (0, 2, 6, 4), 'z+': (1, 5, 7, 3)}; F = [t for k, q in Q.items() if k not in skip for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]; s.add(v*h+c, F, None, mat, x)
    def grid(s, P, mat, x=0, flip=False, N=None):
        h, w = P.shape[:2]; I = np.arange(h*w).reshape(h, w); a, b, c, d = I[:-1, :-1].ravel(), I[:-1, 1:].ravel(), I[1:, 1:].ravel(), I[1:, :-1].ravel(); F = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; F = F[:, ::-1] if flip else F
        if N is None: du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); N = np.cross(du, dv)*(-1 if flip else 1); N /= np.linalg.norm(N, axis=2, keepdims=True)+1e-9
        s.add(P.reshape(-1, 3), F, N.reshape(-1, 3), mat, np.asarray(x).ravel() if np.ndim(x) else x)
    def lathe(s, at, rows, mat, n=10, x=0): r = np.array(rows, float); a = np.linspace(0, 2*pi, n+1); s.grid(np.stack([np.outer(r[:, 0], np.sin(a))+at[0], np.repeat(r[:, 1:], n+1, 1)+at[1], np.outer(r[:, 0], np.cos(a))+at[2]], 2), mat, x)
    def tube(s, P, r, mat, n=6, x=0):
        P = np.array(P, float); r = np.broadcast_to(r, len(P)); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, [0.13, 1, .21]); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(d, u); a = np.linspace(0, 2*pi, n+1)
        N = np.cos(a)[None, :, None]*u[:, None]+np.sin(a)[None, :, None]*v[:, None]; s.grid(P[:, None]+N*r[:, None, None], mat, x, N=N)
    def done(s): return [np.concatenate(q) for q in (s.V, s.N, s.M, s.X, s.F)]
# ---------------------------------------------------------------- soft shapes: a field of distances, and a net of points over it
def ell(p, c, r, turn=None):
    q = p-np.array(c); q = q@turn if turn is not None else q; r = np.array(r); k0 = np.linalg.norm(q/r, axis=-1); k1 = np.linalg.norm(q/(r*r), axis=-1)+1e-9; return k0*(k0-1)/k1
def rod(p, a, b, ra, rb): a, b = np.array(a, float), np.array(b, float); d = b-a; t = np.clip(((p-a)@d)/(d@d), 0, 1); return np.linalg.norm(p-a-t[..., None]*d, axis=-1)-(ra+(rb-ra)*t)
def join(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def cutout(a, b, k): return -join(-a, b, k)
def Rz(a): return np.array([[cos(a), -sin(a), 0], [sin(a), cos(a), 0], [0, 0, 1]])
def net(f, lo, hi, step):
    ax = [np.arange(l, h+step, step) for l, h in zip(lo, hi)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(G); S = D < 0; nx, ny, nz = D.shape
    c = np.zeros((nx-1, ny-1, nz-1)); acc = np.zeros((nx-1, ny-1, nz-1, 3)); off = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; at = lambda A, o: A[o[0]:nx-1+o[0], o[1]:ny-1+o[1], o[2]:nz-1+o[2]]
    for a in off:
        for d in range(3):
            if a[d]: continue
            b = list(a); b[d] = 1; da, db = at(D, a), at(D, b); m = (da < 0) != (db < 0); t = np.where(m, da/np.where(m, da-db, 1), 0); acc += m[..., None]*(np.array(a)+t[..., None]*(np.array(b)-np.array(a))); c += m
    m = c > 0; I = np.full(c.shape, -1); I[m] = np.arange(m.sum()); V = (np.argwhere(m)+acc[m]/c[m][:, None])*step+np.array(lo); F = []
    for d in range(3):
        u, v = (d+1) % 3, (d+2) % 3; s0 = [slice(1, -1)]*3; s0[d] = slice(0, -1); s1 = list(s0); s1[d] = slice(1, None); A, B = S[tuple(s0)], S[tuple(s1)]; w = np.argwhere(A != B); w += [0 if i == d else 1 for i in range(3)]; q = []
        for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)): e = w.copy(); e[:, u] -= du; e[:, v] -= dv; q.append(I[tuple(e.T)])
        q = np.stack(q, 1); inside = S[tuple(w.T)]; q[~inside] = q[~inside][:, ::-1]; F += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    F = np.concatenate(F); e = 1e-3; N = np.stack([f(V+np.eye(3)[i]*e)-f(V-np.eye(3)[i]*e) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-9
    n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); bad = (n*N[F].mean(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]; return V, F, N
# ---------------------------------------------------------------- the stone fox: broad brow, long narrow muzzle, tall ears, eyes shut. Its eyes are painted by the shader (EYE below)
EYE = dict(x=1.62, y=.62, w=1.02, h=.44, turn=.42)
def fox(p):
    x = np.abs(p[..., 0]); q = np.stack([x, p[..., 1], p[..., 2]], -1); y, z = p[..., 1], p[..., 2]
    d = ell(q, (0, .35, 0), (3.25, 2.75, 2.3)); d = join(d, ell(q, (2.0, -.7, .15), (1.75, 1.75, 1.45)), .8); d = join(d, rod(q, (2.7, -.6, -.1), (4.5, -2.0, -.7), 1.0, .1), .5); d = join(d, rod(q, (2.1, -1.5, .1), (3.1, -3.4, -.5), .9, .08), .5); d = join(d, rod(q, (3.0, .5, -.2), (4.9, -.4, -.9), .9, .08), .5)   # the cheeks end in three points of fur
    d = join(d, rod(q, (0, -.35, 1.7), (0, -1.55, 4.5), 1.28, .56), .75); d = join(d, rod(q, (0, .9, 2.05), (0, -.9, 4.3), .42, .3), .35); d = join(d, rod(q, (0, -1.9, 1.3), (0, -2.25, 3.5), .8, .38), .3)                                                                      # muzzle, its ridge, the jaw
    d = join(d, rod(q, (.55, .95, 2.2), (2.75, 2.0, 1.1), .34, .24), .3); d = join(d, ell(q, (0, -1.28, 4.95), (.5, .36, .34)), .08)                                                                                                                                      # brows, nose
    d = cutout(d, ell(q, (EYE['x'], EYE['y'], 2.35), (1.08, .52, .62), Rz(EYE['turn'])), .22); d = join(d, ell(q, (EYE['x'], EYE['y'], 1.72), (1.0, .5, .5), Rz(EYE['turn'])), .06)                                                                                              # the hollow and the closed lid
    ear = np.maximum(rod(q, (1.95, 2.2, -.35), (3.05, 6.6, -.6), 1.35, .05), np.abs(z+.35-(y-2)*.02)-.62); ear = cutout(ear, rod(q, (2.05, 2.6, .55), (2.95, 5.6, .15), .82, .05), .12); d = join(d, ear, .35)
    side = np.abs(y+1.72+.1*np.clip(z-1.5, 0, 3)-.34*np.clip(x-.35, 0, 2)); d = cutout(d, np.maximum(side-.06, np.maximum(1.4-z, z-4.9)), .1)                                                                                                                                  # the line of the mouth, a little smile
    d = d+.05*np.sin((x*1.1-y*1.6)*4.2)*np.clip((x-1.9)*1.2, 0, 1)*np.clip((1.2-y), 0, 1)                                                                                                                                                                                      # combed fur
    m = rod(q, (0, 1.75, 2.45), (0, 3.0, 1.75), .3, .04); m = np.minimum(m, rod(q, (.5, 2.15, 2.2), (.85, 2.95, 1.7), .17, .03)); return np.maximum(cutout(d, m, .06), -1.3-z)                                                                                                 # a flame of three tongues cut into the forehead
# ---------------------------------------------------------------- the sign: fingertips together, ring fingers folded in, thumbs crossed. The right hand; the left is its mirror
def hand(p):
    d = ell(p, (1.72, .1, 0), (.42, 1.12, 1.02), Rz(-.16)); d = join(d, rod(p, (1.8, -.7, -.05), (2.35, -2.5, -.15), .66, .56), .5)
    for z, (a, b), r in ((.82, ((1.22, 2.18, .74), (.15, 3.2, .42)), .27), (.28, ((1.24, 2.42, .26), (.15, 3.52, .14)), .28), (-.78, ((1.2, 1.95, -.72), (.14, 2.75, -.42)), .22)):
        k = (1.64, 1.0, z); d = join(d, rod(p, k, a, r*1.18, r*1.02), .16); m = [(a[i]+b[i])/2+(.12 if i == 0 else .1 if i == 1 else 0) for i in range(3)]; d = join(d, np.minimum(rod(p, a, m, r*1.04, r*.92), rod(p, m, b, r*.92, r*.72)), .07)
    d = join(d, rod(p, (1.64, .95, -.27), (.86, 1.62, -.27), .31, .28), .12); d = join(d, rod(p, (.86, 1.62, -.27), (.62, .82, -.2), .28, .25), .05); d = join(d, rod(p, (.62, .82, -.2), (1.15, .45, -.16), .25, .22), .05)
    d = join(d, rod(p, (1.75, -.35, .72), (.95, .42, 1.34), .42, .31), .3); return join(d, rod(p, (.95, .42, 1.34), (-.42, 1.22, 1.32), .31, .2), .08)
# ---------------------------------------------------------------- the tower
S = Shape(); candles, bells = [], []
ROOF = [(13.2, 14.6, 5.2), (10.6, 21.9, 4.4), (8.5, 28.2, 3.8), (6.7, 33.7, 3.4), (5.1, 38.6, 5.4)]                   # half its width at the eaves, height of the eaves, how high it climbs
def roof(R, y0, H, inner, level):
    nu, nv = 9, 21; u = np.linspace(0, 1, nu)[:, None]; v = np.linspace(-1, 1, nv)[None]; v = np.sign(v)*np.abs(v)**.8
    lift = R*.2*np.abs(v)**3.2*(1-u)**2; r = R+(inner-R)*u; out = r*(1+.1*np.abs(v)**4*(1-u)**2); y = y0+H*(.32*u+.68*u**2.3)+lift
    for i in range(4):
        a = i*pi/2; turn = lambda X, Y, Z: np.stack([X*cos(a)+Z*sin(a), np.broadcast_to(Y, X.shape), -X*sin(a)+Z*cos(a)], 2)
        S.grid(turn(np.broadcast_to(out*v, y.shape)+0, y, np.broadcast_to(out, y.shape)+0), TILE, x=np.broadcast_to(v*r*2 % 256, y.shape)*0+i % 2); S.grid(turn(out*v*.985, y-.5-.1*R*.1, np.broadcast_to(out*.985, y.shape)+0), RED, x=i % 2, flip=True)
        e = np.stack([np.concatenate([out[:1]*v*q for q in (1, 1)]), np.concatenate([y[:1]+.05, y[:1]-.55]), np.concatenate([out[:1]+np.zeros_like(v)]*2)], 2); S.grid(turn(*(e[..., j] for j in range(3))), GOLD, flip=True)                                                                                  # the golden rim
        h = np.array([[out[j, -1], y[j, -1]+.16, out[j, -1]] for j in range(nu)]); tip = [h[0]+[R*.055, R*.085, R*.055], h[0]+[R*.075, R*.17, R*.075]]; P = np.array([tip[1], tip[0], *h]); P = np.c_[P[:, 0]*cos(a)+P[:, 2]*sin(a), P[:, 1], -P[:, 0]*sin(a)+P[:, 2]*cos(a)]; S.tube(P, np.r_[.05, .16, np.full(nu, .26)]*(.55+R/26), LACQ if level % 2 else GOLD)
        bells.append([*(P[2]*[.97, 1, .97]-[0, .7, 0]), .5+R*.055])
        for j in range(-3, 4):                                                                                                                              # brackets under the eaves
            c = turn(np.array([[j*R*.24]]), np.array([[y0-.75]]), np.array([[R*.8]]))[0, 0]; S.box(c, (.16, .34, R*.17) if i % 2 == 0 else (R*.17, .34, .16), RED)
for lv, (R, y0, H) in enumerate(ROOF):
    top = lv == 4; inner = .35 if top else R*.5; roof(R, y0, H, inner, lv)
    if top: continue
    R2, y2, _ = ROOF[lv+1]; b = R2*.56; lo = y0+H-.5; S.box((0, (lo+y2)/2, 0), (b, (y2-lo)/2+.6, b), LACQ, skip=('y-', 'y+')); S.box((0, lo+.35, 0), (b+.95, .22, b+.95), GOLD); S.box((0, lo+1.35, 0), (b+.9, .09, b+.9), GOLD, skip=())
    for i in range(4):
        a = i*pi/2; at = lambda x, y, z: (x*cos(a)+z*sin(a), y, -x*sin(a)+z*cos(a)); w = lambda a_, b_, c_: (a_, b_, c_) if i % 2 == 0 else (c_, b_, a_)
        for j in (-1, 0, 1): S.box(at(j*b*.62, (lo+y2)/2+.4, b+.03), w(b*.22, (y2-lo)*.3, .05), PANE, x=lv)
        for j in (-1, 1): S.lathe(at(j*b, lo, b), [(.42, 0), (.36, .3), (.32, y2-lo+.3)], RED, 8); 
        for j in range(-4, 5): S.box(at(j*(b+.85)/4, lo+.85, b+.86), (.07, .5, .07), GOLD)
        for j in (-2, 2) if lv > 1 else (-3, -1, 1, 3): candles.append([*at(j*(b+.8)/4, lo+1.55, b+.9), .8+.2*rng.random()])
S.lathe((0, 43.3, 0), [(.9, 0), (1.0, .4), (.35, .9), (.3, 1.5), (.75, 1.7), (.3, 1.95), (.26, 2.5), (.62, 2.7), (.24, 2.95), (.2, 3.5), (.5, 3.7), (.18, 3.95), (.14, 4.7), (.42, 5.1), (.5, 5.5), (.3, 5.95), (.02, 7.2)], GOLD, 12)
# the hall of the fox: four thick pillars, a dark back, a frame of gold
W, D0, floor = 8.6, 8.2, 3.2
S.box((0, 1., 0), (12.2, 2.2, 11.2), STONE, skip=('y-',)); S.box((0, floor+.12, 0), (12.6, .22, 11.6), GOLD, skip=()); S.box((0, floor+.4, 0), (12.3, .2, 11.3), LACQ)
for x in (-1, 1):
    for z in (D0, 2.0, -D0): S.lathe((x*W, floor+.5, z), [(1.35, 0), (1.35, .45), (1.0, .8), (.98, 9.2), (1.35, 9.8), (1.5, 10.6), (1.5, 11.2)], RED, 14); S.lathe((x*W, floor+2.4, z), [(1.04, 0), (1.1, .15), (1.1, .5), (1.04, .65)], GOLD, 14); S.lathe((x*W, floor+7.9, z), [(1.04, 0), (1.1, .15), (1.1, .5), (1.04, .65)], GOLD, 14)
    S.box((x*(W-.1), floor+5.6, -3), (.35, 5.6, 5.4), LACQ)
S.box((0, floor+5.6, -2.4), (W, 5.8, .5), LACQ); S.box((0, 13.6, 0), (W+1.6, .7, D0+1.4), LACQ); S.box((0, 12.7, D0+.2), (W+.8, .35, .5), GOLD)
for j in range(-5, 6): S.box((j*1.45, 12.0-.35*(abs(j) % 2), D0+.25), (.09, .55, .09), GOLD)
# the stair: broad steps down into the water, walls beside it, and the same steps go on under the surface
STEPS = 15
for i in range(STEPS): y = floor-.2-i*.42; S.box((0, y-1.2, 11.6+i*1.0), (7.6-.0*i, 1.2, .52), STONE, skip=('y-', 'z-'), x=i)
for x in (-1, 1):
    P = np.array([[x*8.5, floor+.9-i*.42*1.55, 11+i*1.55] for i in range(9)]); 
    for a, b in zip(P[:-1], P[1:]): v = np.array([[q[0]+dx*.62, y, q[2]] for q in (a, b) for dx in (-1, 1) for y in (q[1], -3.2)]); S.add(v, [(0, 4, 2), (2, 4, 6), (0, 1, 4), (1, 5, 4), (2, 6, 3), (3, 6, 7)] if True else [], None, STONE)
    for i in (0, 2, 4, 6, 8): q = P[i]; S.box((q[0], q[1]+.75, q[2]), (.62, .95, .62), LACQ, top=.86); S.box((q[0], q[1]+1.75, q[2]), (.74, .12, .74), GOLD); candles.append([q[0], q[1]+2.35, q[2], 1.25])
for x in (-5.8, -4.4, -3.2, 3.2, 4.4, 5.8):
    for z in (9.6, 8.2): h = .5+rng.random()*.9; candles.append([x+rng.random()*.5, floor+.6+h, z+rng.random()*.5, .85])
for x in (-11.4, 11.4):
    for z in (-9, -4, 1, 6, 10.3): candles.append([x, floor+1.5, z, 1.])
candles = np.array(candles)
for c in candles: S.lathe((c[0], 0, c[2]), [(.17*c[3], c[1]-1.0*c[3]), (.16*c[3], c[1]-.1), (.09*c[3], c[1])], WAX, 6)
# ---------------------------------------------------------------- how open every point lies: from seventy sides, who stands in front of whom
def openness(V, N, tris, n=72, size=300, bias=.25):
    A, B, C = tris[:, 0], tris[:, 1], tris[:, 2]; area = np.linalg.norm(np.cross(B-A, C-A), axis=1); pick = rng.choice(len(A), 420000, p=area/area.sum()); r1, r2 = np.sqrt(rng.random(len(pick))), rng.random(len(pick)); P = (1-r1)[:, None]*A[pick]+(r1*(1-r2))[:, None]*B[pick]+(r1*r2)[:, None]*C[pick]; P = np.r_[P, V]
    lo, hi = P.min(0), P.max(0); mid, rad = (lo+hi)/2, np.linalg.norm(hi-lo)/2; seen, tot = np.zeros(len(V)), np.full(len(V), 1e-6)
    for i in range(n):
        y = 1-(i+.5)/n*1.45; a = i*2.39996; r = max(0, 1-y*y)**.5; d = np.array([cos(a)*r, y, sin(a)*r]); u = np.cross(d, [.3, .1, 1]); u /= np.linalg.norm(u); v = np.cross(d, u); q = lambda X: ((((X-mid)@u)/rad*.5+.5)*(size-1)).astype(int)*size+((((X-mid)@v)/rad*.5+.5)*(size-1)).astype(int)
        Z = np.full(size*size, -1e9); np.maximum.at(Z, q(P), P@d); w = np.clip(N@d, 0, 1); seen += w*(Z[q(V+N*bias)] < (V+N*bias)@d+bias*1.6); tot += w
    return np.clip(seen/tot, 0, 1)
def light(V, N):                                                          # what the candles give, when they burn
    o = np.zeros(len(V))
    for c in candles: d = c[:3]+[0, .35, 0]-V; r = np.linalg.norm(d, axis=1); o += c[3]*np.clip((d*N).sum(1)/(r+1e-6)*.75+.25, 0, 1)/(1+(r/1.5)**2)
    return 1-np.exp(-o*1.15)
parts = {}
def part(name, V, N, M, X, F, ao, glow): parts[name] = (V, N, np.c_[M, np.round(ao*255), np.round(glow*255), np.clip(np.round(X), 0, 255)].astype('u1'), F)
V, N, M, X, F = S.done(); fv, ff, fn = net(fox, (-5.2, -3.9, -1.5), (5.2, 6.9, 5.5), .185); at = lambda v: v*[1.02, .93, 1.0]*.98+[0, floor+4.35, 2.2]; fV = at(fv)
allT = np.r_[V[F], fV[ff]]; ao = openness(V, N, allT); fa = openness(fV, fn, allT, bias=.12); part('tower', V, N, M, X, F, ao, light(V, N)); part('fox', fV, fn, np.full(len(fV), STONE), 0*fV[:, 0]+99, ff, fa, light(fV, fn))
hv, hf, hn = net(hand, (-1., -2.7, -1.5), (2.9, 4.0, 2.0), .085); ha = openness(np.r_[hv, hv*[-1, 1, 1]], np.r_[hn, hn*[-1, 1, 1]], np.r_[hv[hf], (hv*[-1, 1, 1])[hf]], bias=.06)[:len(hv)]; part('hand', hv, hn, np.full(len(hv), SKIN), 0*hv[:, 0], hf, ha, 0*ha)
Q = Shape(); a = np.linspace(0, 2*pi, 33); t = np.linspace(0, 1, 9); P = np.array([[[1.95+1.9*k+(.75+1.0*k**.7+.09*sin(7*b)*k)*cos(b)*.62, -1.35-3.4*k-.3*cos(b)*(1-k), -.1+(.85+1.1*k**.7+.1*sin(5*b)*k)*sin(b)] for b in a] for k in t]); Q.grid(P, SILK, x=np.repeat((t*255)[:, None], 33, 1)); v, n, m, x, f = Q.done(); part('sleeve', v, n, m, x, f, np.ones(len(v)), 0*x)
B = Shape(); B.lathe((0, 0, 0), [(.02, .12), (.2, .1), (.34, -.06), (.4, -.3), (.42, -.75), (.5, -1.05), (.62, -1.25), (.55, -1.25), (.38, -.9), (.3, -.3)], BRONZE, 12); B.tube([(0, .1, 0), (0, .7, 0)], .04, BRONZE, 4); B.lathe((0, -1.0, 0), [(.02, .25), (.14, .1), (.14, -.1), (.02, -.25)], GOLD, 6); v, n, m, x, f = B.done(); part('bell', v, n, m, x, f, np.ones(len(v)), 0*x)
head, blob = {'parts': {}, 'candles': np.round(candles, 2).tolist(), 'bells': np.round(np.array(bells), 2).tolist(), 'eye': EYE, 'fox': [0, floor+4.35, 2.2]}, b''
for k, (V, N, A, F) in parts.items():
    q = 32000/np.abs(V).max(); assert len(V) < 65536, (k, len(V)); arr = [np.round(V*q).astype('<i2'), np.clip(np.round(N*127), -127, 127).astype('i1'), A, F.astype('<u2')]; head['parts'][k] = {'v': len(V), 'i': F.size, 'q': 1/q, 'at': len(blob)}
    for z in arr: blob += z.tobytes(); blob += b'\0'*(-len(blob) % 4)
js = json.dumps(head, separators=(',', ':')).encode(); js += b' '*(-(len(js)+1) % 4)+b'\n'; dst = os.path.join(os.path.dirname(__file__), '../../web/sky/assets/ult/altar.pack'); g = gzip.compress(js+blob, 9, mtime=0); open(dst, 'wb').write(g)
print('altar.pack', len(g), 'bytes', {k: (p[3].size//3, len(p[0])) for k, p in parts.items()}, len(candles), 'candles', len(bells), 'bells')
