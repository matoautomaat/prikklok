"""ECHO ISLES - the raw shape of a creature, made here: soft masses melted into each other, hard things beside them, and a painted sheet.
Everything is ours: numbers in, <raw>/<id>_a.glb and _b.glb out, in the form kit.py reads. A creature is one file: <id>.py. Look at kwaki.py.

 PLACES are those of kit.py: x = its left, y = up from the ground, z = to the nose, the whole creature about 1 high or long. The numbers
 you write for bones and eyes later are the same as here: nothing is moved.
 1. SKINS    b.skin('green', '#3F8F6A', deep='#1F5A55', light='#9FD8A0')      a colour, its shade, its edge light
 2. FLESH    b.ball(at, r or (rx, ry, rz), skin, melt=.05, turn=(x, y, z), both=True)      an egg; melt = how far it flows into the rest
             b.limb([p, p, ..], [r, r, ..], 'green>lime', melt, both=True)     a leg, neck, tail: thick line through points; > = goes over
             cut=True takes away instead (a mouth, a socket).               both=True makes the right one too
 3. EYES     b.eye(at, r, look, iris='#E9A92E')      a ball in the flesh (both sides); how far it is open is measured
 4. HARD     b.lathe('bowl', profile, skin, at, up)  b.tube(name, pts, radii, skin)  b.sheet(name, f(u, v), nu, nv, thick, skin)
             b.petals(name, at, up, ...)             profile = [(radius, height), ..] from the inside or bottom to the top
 5. PAINT    b.spots('green', 40, .02, '#2F6F5A')  b.patch(lambda p, n, q: 0..1, colour, on='bowl')  b.line(points, width, colour)
             q = where on a hard thing: lathe (turn 0..1, along 0..1), tube (round, along), sheet (u, v)
 6. from _raw import raw, part, make, hang: raw('x_a', young) builds it (only when something changed), part('x_a', 'bowl') is for stiff / shine / glow,
    hang('x_a', 'water', ('x_hat', .8), ('x_water', .4)) lets a thing hang softly between bones.
    P <id>.py look   -> <id>_look.jpg, big, with the grid.   P <id>.py -> the pack."""
import os, sys, io, json, struct, inspect, hashlib, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd, sparse as sp
from scipy.spatial import cKDTree
import _shape, kit
RAW, OUT = kit.RAW, kit.OUT; unit = kit.unit; smooth = _shape.smooth; os.makedirs(RAW, exist_ok=True)
rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)/255 if isinstance(h, str) else np.array(h, float)
FLIP = np.array([-1., 1, 1]); mixc = lambda a, b, k: a+(b-a)*np.asarray(k)[..., None]
def turned(t):
    x, y, z = np.radians(t); c, s = np.cos, np.sin; X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]]); return Y @ X @ Z
def path(pts, rad, n=5, calm=False):
    """More points on a soft line through these; calm = it never swings outside them."""
    from scipy.interpolate import PchipInterpolator, CubicSpline
    p = np.array(pts, float); r = np.broadcast_to(np.array(rad, float), (len(p),)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.unique(np.concatenate([np.linspace(a, b, n+1) for a, b in zip(s[:-1], s[1:])])); return (PchipInterpolator(s, p)(t) if calm else CubicSpline(s, p)(t) if len(p) > 2 else np.array([np.interp(t, s, p[:, i]) for i in range(3)]).T), PchipInterpolator(s, r)(t), t/s[-1]
_R = np.random.default_rng(5).random((48, 48, 48))
def noise(p, f):
    """Soft noise in space, 0..1; f = how many a unit (one number or three)."""
    q = p*f; i = np.floor(q).astype(int); t = q-i; t = t*t*(3-2*t); o = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): o = o+_R[(i[:, 0]+dx) % 48, (i[:, 1]+dy) % 48, (i[:, 2]+dz) % 48]*np.abs(1-dx-t[:, 0])*np.abs(1-dy-t[:, 1])*np.abs(1-dz-t[:, 2])
    return o

class Beast:
    def __init__(s, name, cell=.0075):
        s.name, s.cell = name, cell; s.skins, s.masses, s.eyes, s.parts, s.ops, s.lines = {}, [], [], [], [], []; s.big = {}
    # ---------------------------------------------------------------- what it is made of
    def skin(s, k, base, deep=None, light=None, brush=.09, grain=26, edge=.55, shade=.8):
        """brush: how much the strokes show; grain: how fine; edge: how much light on ridges; shade: how dark in the folds."""
        b = rgb(base); s.skins[k] = dict(base=b, deep=rgb(deep) if deep else b*[.52, .50, .60], light=rgb(light) if light else np.clip(b*.62+np.array([1, .95, .8])*.40, 0, 1), brush=brush, grain=grain, edge=edge, shade=shade)
    def mass(s, f, lo, hi, skin, melt, cut, both):
        for m in (1, -1) if both else (1,):
            F = f if m > 0 else (lambda p, f=f: f(p*FLIP)); a, b = (lo, hi) if m > 0 else (np.array([-hi[0], *lo[1:]]), np.array([-lo[0], *hi[1:]])); s.masses.append(dict(f=F, lo=a, hi=b, skin=skin.split('>'), k=melt, cut=cut))
    def ball(s, at, r, skin='', melt=.05, turn=(0, 0, 0), both=False, cut=False):
        at = np.array(at, float); r = np.broadcast_to(np.array(r, float), (3,)); M = turned(turn); big = np.abs(M) @ r
        def f(p): q = (p-at) @ M; a = np.linalg.norm(q/r, axis=1); b = np.maximum(np.linalg.norm(q/r**2, axis=1), 1e-6); return a*(a-1)/b, np.zeros(len(p))
        s.mass(f, at-big, at+big, skin, melt, cut, both)
    def limb(s, pts, rad, skin='', melt=.04, both=False, cut=False, flat=1, n=5):
        """flat < 1: pressed flat from above (a foot, a fin)."""
        P, R, T = path(pts, rad, n); g = np.array([1, 1/flat, 1])
        def f(p):
            d = np.full(len(p), 9.); w = np.zeros(len(p))
            for a, b, ra, rb, ta, tb in zip(P[:-1], P[1:], R[:-1], R[1:], T[:-1], T[1:]):
                v = (b-a)*g; q = (p-a)*g; t = np.clip(q @ v/max(v @ v, 1e-9), 0, 1); e = (np.linalg.norm(q-t[:, None]*v, axis=1)-(ra+(rb-ra)*t))*(flat if flat < 1 else 1); m = e < d; d[m] = e[m]; w[m] = (ta+(tb-ta)*t)[m]
            return d, w
        s.mass(f, (P-R[:, None]).min(0), (P+R[:, None]).max(0), skin, melt, cut, both)
    def toes(s, at, to, r, skin, n=4, fan=24, long=1, melt=.008, both=True, flat=.85, tip=1.45):
        """Toes from the ankle `at` towards `to` (the longest one), spread; round tips."""
        at, to = np.array(at, float), np.array(to, float); v = to-at
        for i in range(n): x = (i/(n-1)-.5)*2 if n > 1 else 0; a = np.radians(x*fan); l = long*(1-.16*abs(x)); d = np.array([v[0]*np.cos(a)+v[2]*np.sin(a), v[1], v[2]*np.cos(a)-v[0]*np.sin(a)])*l; s.limb([at+d*.25, at+d*.7+[0, r*.25, 0], at+d], [r*.95, r*.85, r*tip], skin, melt, both, flat=flat, n=3)
    def eye(s, at, r, look, iris='#E9A92E', white='#FBF6E8', pupil='#2A1712', ring='#4A2A16', size=.80, dot=.50, slit=1, high=0, both=True, open=None, lash=None):
        """size: the iris in the eye; dot: the pupil in the iris; slit > 1: a wide one; high: the iris sits so much higher (behind a lid)."""
        for m in (1, -1) if both else (1,):
            f = np.array([m, 1, 1.]); at_, n = np.array(at, float)*f, unit(np.array(look, float)*f); side = unit(np.cross([0, 1, 0], n))*m; up = np.cross(n, side*m); s.eyes.append(dict(at=at_, r=r, n=n, side=side, up=up, open=open, paint=dict(iris=rgb(iris), white=rgb(white), pupil=rgb(pupil), ring=rgb(ring), size=size, dot=dot, slit=slit, high=high, lash=rgb(lash or pupil))))
    # hard things: V places, F triangles, Q where on it
    def piece(s, name, V, F, Q, skin, uv=1, fine=False, turn=True):
        V, F, Q = np.array(V, float), np.array(F, int), np.array(Q, float); c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
        if turn and ((V[F].mean(1)-V.mean(0))*c).sum() < 0: F = F[:, ::-1]
        s.parts.append(dict(name=name, V=V, F=F, Q=Q, skin=skin, uv=uv, fine=fine))
    def lathe(s, name, profile, skin, at=(0, 0, 0), up=(0, 1, 0), n=40, more=4, wave=None, close=True, uv=1, fine=False, soft=True):
        """Turned round an axis. The profile goes from the axis along the outside (bottom first) and, for something open, back inside.
        wave(turn, along) -> times the radius. soft=False keeps the corners."""
        p = np.array(profile, float); up = unit(np.array(up, float)); a = unit(np.cross(up, [0.02, 0.05, 1])); b = np.cross(a, up); P3 = np.c_[p, np.zeros(len(p))]; P, _, T = path(P3, 1, more, calm=True) if soft else (P3, 0, np.linspace(0, 1, len(p))); P[:, 0] = np.maximum(P[:, 0], 0); m = len(P); V, F, Q = [], [], []
        for (r, h, _), t in zip(P, T):
            for i in range(n+1): w = i/n; k = 1 if wave is None else wave(w, t); V.append(np.array(at)+up*h+(a*np.cos(w*2*np.pi)+b*np.sin(w*2*np.pi))*r*k); Q.append((w, t))
        for j in range(m-1):
            for i in range(n): x = j*(n+1)+i; F += [[x, x+n+1, x+1], [x+1, x+n+1, x+n+2]]
        V = np.array(V); F = np.array(F); A = np.linalg.norm(np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]), axis=1); F = F[A > 1e-9]; g = (p[1]-p[0] if p[0][0] < 1e-6 else p[-1]-p[0]); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); f0 = np.arange(len(F)) < 2*n*max(2, (m-1)//3); c = V[F].mean(1); mid = np.array(at)+up*p[:, 1].mean()
        if ((c-mid)*C)[f0].sum() < 0: F = F[:, ::-1]
        s.piece(name, V, F, Q, skin, uv, fine, turn=False)
    def tube(s, name, pts, rad, skin, n=10, more=4, flat=1, uv=1, fine=False, hollow=0):
        """A round thing along a line: spout, handle, stalk, water. hollow > 0: open at the end, that deep. flat: pressed in its own width."""
        P, R, T = path(pts, rad, more)
        if hollow: k = np.linspace(1, 0, 4); e = P[-1]-P[-2]; P = np.r_[P, [P[-1]-unit(e)*hollow*(1-x) for x in k]]; R = np.r_[R, np.full(4, R[-1]*.68)]; T = np.r_[T, [1]*4]
        D = unit(np.gradient(P[:len(T)-(4 if hollow else 0)], axis=0)); D = np.r_[D, np.repeat(D[-1:], 4, 0)] if hollow else D; a = unit(np.cross(D[0], [.3, .2, .9])); V, F, Q = [], [], []
        for p, d, r, t in zip(P, D, R, T):
            a = unit(a-d*(a @ d)); b = np.cross(d, a)
            for i in range(n+1): w = i/n*2*np.pi; V.append(p+(a*np.cos(w)+b*np.sin(w)*flat)*r); Q.append((i/n, t))
        for j in range(len(P)-1):
            for i in range(n): x = j*(n+1)+i; F += [[x, x+1, x+n+1], [x+1, x+n+2, x+n+1]]
        for j, o in ((0, 1), (len(P)-1, -1)):                              # closed ends
            c = len(V); V.append(P[j]); Q.append((.5, T[j])); F += [[c, j*(n+1)+i+1, j*(n+1)+i][::o] for i in range(n)]
        s.piece(name, V, F, Q, skin, uv, fine, turn=False)
    def sheet(s, name, f, nu, nv, thick, skin, uv=1, fine=False, round_=False, under=None):
        """A thin thing: f(u, v) -> place, u and v 0..1; `thick` through the middle, thin at the edge. round_: u goes all the way round. under: skin of the other side."""
        U, W = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1), indexing='ij'); P = np.array([[f(u, v) for v in W[0]] for u in U[:, 0]], float); gu = np.gradient(P, axis=0); gv = np.gradient(P, axis=1)
        if round_: gu[0] = gu[-1] = P[1]-P[-2]
        n = unit(np.cross(gu, gv)); n = n*np.where(n[..., 1:2].mean() < 0, -1, 1) if abs(n[..., 1].mean()) > .1 else n; e = (np.minimum(1, 5*(1-W)) if round_ else np.minimum(1, 5*np.minimum(np.minimum(U, 1-U)+.02, np.minimum(W, 1-W)+.02)))[..., None]; A, B = P+n*thick*.5*np.maximum(e, .25), P-n*thick*.5*np.maximum(e, .25)
        I = np.arange((nu+1)*(nv+1)).reshape(nu+1, nv+1); a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F1 = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; c0 = np.cross(A.reshape(-1, 3)[F1[:, 1]]-A.reshape(-1, 3)[F1[:, 0]], A.reshape(-1, 3)[F1[:, 2]]-A.reshape(-1, 3)[F1[:, 0]])
        if (c0*n.reshape(-1, 3)[F1[:, 0]]).sum() < 0: F1 = F1[:, ::-1]
        m = I.size; Q = np.c_[U.ravel(), W.ravel()]; ring = np.r_[I[:, -1]] if round_ else np.r_[I[:-1, 0], I[-1, :-1], I[1:, -1][::-1], I[0, 1:][::-1], I[0, 0]]; E = []
        for x, y in zip(ring[:-1], ring[1:]): E += [[x, y, x+m], [y, y+m, x+m]]
        E = np.array(E); V = np.r_[A.reshape(-1, 3), B.reshape(-1, 3)]; ec = np.cross(V[E[:, 1]]-V[E[:, 0]], V[E[:, 2]]-V[E[:, 0]]); mid = V[E].mean(1)-V.mean(0)
        if (ec*mid).sum() < 0: E = E[:, ::-1]
        s.parts.append(dict(name=name, V=V, F=np.r_[F1, E], Q=np.r_[Q, Q], skin=skin, uv=uv, fine=fine, side=None)); s.parts[-1]['V2'] = None
        s.parts[-1] = dict(name=name, V=V[:], F=np.r_[F1, E, F1[:, ::-1]+m], Q=np.r_[Q, Q], skin=skin, uv=uv, fine=fine, under=(m, under) if under else None)
    def petals(s, name, at, up, r, skin, rings=((8, 25, 1), (6, 55, .8), (4, 78, .55)), wide=.42, cup=.35, heart=None):
        """A flower: rings of (how many, how far up in degrees, how long); a petal is a small cupped sheet."""
        up = unit(np.array(up, float)); a = unit(np.cross(up, [.1, .2, .9])); b = np.cross(a, up); at = np.array(at, float)
        for j, (n, high, l) in enumerate(rings):
            for i in range(n):
                w = (i+.5*(j % 2))/n*2*np.pi; o = a*np.cos(w)+b*np.sin(w); t = np.cross(up, o); h = np.radians(high)
                def f(u, v, o=o, t=t, h=h, l=l): x = (u-.5)*2; k = np.sin(np.pi*min(1, .12+.88*v)**.75)**.8*(1 if v < .98 else .25); g = h+(v-.3)*cup*1.6; return at+(o*np.cos(g)+up*np.sin(g))*r*l*v+t*x*k*r*l*wide+up*(x*x)*k*r*l*cup*.5
                s.sheet(name, f, 4, 5, r*.035, skin, fine=j > 0)
        if heart: s.lathe(name+'_heart', [(0, 0), (r*.2, r*.02), (r*.24, r*.14), (0, r*.2)], heart, at+up*r*.05, up, n=10, more=2, fine=True)
    # ---------------------------------------------------------------- what is painted on it
    def spots(s, skin, n, r, colour, seed=1, where=None, soft=.35, much=.8): s.ops.append(('spots', skin, n, r, rgb(colour), seed, where, soft, much))
    def patch(s, f, colour, on=None, much=1): s.ops.append(('patch', f, rgb(colour), on, much))
    def line(s, pts, width, colour, much=.9, both=False, n=14, fade=True):
        for m in (1, -1) if both else (1,): s.lines.append((path(np.array(pts, float)*[m, 1, 1], 1, n)[0], width, rgb(colour), much, fade))

    # ---------------------------------------------------------------- the flesh: how far from the skin (inside below 0), and which mass is near
    def field(s, p, who=False):
        d = np.full(len(p), 9.); W = np.zeros((len(p), len(s.skins))) if who else None; near = np.full(len(p), 9.); names = list(s.skins); keep = []
        for m in s.masses:
            g = m['k']+(.05 if who else .03); i = np.nonzero(((p > m['lo']-g) & (p < m['hi']+g)).all(1))[0]
            if not len(i): continue
            e, t = m['f'](p[i]); k = max(m['k'], 1e-4); a = d[i]
            if m['cut']: h = np.maximum(k-np.abs(a+e), 0)/k; d[i] = np.maximum(a, -e)+h*h*k/4
            else: h = np.maximum(k-np.abs(a-e), 0)/k; d[i] = np.minimum(a, e)-h*h*k/4
            if who and not m['cut']: keep.append((i, e, t, m['skin'])); near[i] = np.minimum(near[i], e)
        if not who: return d
        for i, e, t, k in keep:
            w = np.exp(-(e-near[i])/.007); a, b = names.index(k[0]), names.index(k[-1]); g = smooth(t, .45, .9) if len(k) > 1 else np.zeros(len(t)); W[i, a] += w*(1-g); W[i, b] += w*g
        return d, W/np.maximum(W.sum(1, keepdims=True), 1e-9)
    def surface(s):
        """The skin of the flesh as triangles: one point in every small cube the skin goes through, then pulled exactly onto it."""
        c = s.cell; B = 5; lo = np.min([m['lo'] for m in s.masses if not m['cut']], 0)-3*B*c; hi = np.max([m['hi'] for m in s.masses if not m['cut']], 0)+3*B*c; n = np.ceil((hi-lo)/(B*c)).astype(int); grid = lambda n, st, o: np.stack(np.meshgrid(*(np.arange(k)*st+o for k in n), indexing='ij'), -1).reshape(-1, 3)
        C = s.field(lo+grid(n, B*c, (B-1)/2*c)).reshape(n); D = np.repeat(np.repeat(np.repeat(C, B, 0), B, 1), B, 2).astype('f4'); near = np.argwhere(np.abs(C) < B*c*1.9); sub = grid((B, B, B), 1, 0).astype(int); I = (near[:, None]*B+sub).reshape(-1, 3); D[tuple(I.T)] = s.field(lo+I*c)
        S = D < 0; box = [tuple(slice(o, k-1+o) for o, k in zip(q, S.shape)) for q in ((x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1))]; k = sum(S[b].astype('i1') for b in box); cells = np.argwhere((k > 0) & (k < 8)); num = np.full(k.shape, -1); num[tuple(cells.T)] = np.arange(len(cells)); acc = np.zeros((len(cells), 3)); cnt = np.zeros(len(cells))
        for ax in range(3):
            for u in (0, 1):
                for v in (0, 1):
                    a = np.zeros(3, int); a[(ax+1) % 3], a[(ax+2) % 3] = u, v; b = a.copy(); b[ax] = 1; da, db = D[tuple((cells+a).T)], D[tuple((cells+b).T)]; m = (da < 0) != (db < 0); t = np.where(m, da/np.where(m, da-db, 1), 0); acc[m] += a+(b-a)*t[m, None]; cnt[m] += 1
        V = lo+(cells+acc/cnt[:, None])*c; F = []
        for ax in range(3):
            e = np.zeros(3, int); e[ax] = 1; a, b = S[tuple(slice(0, S.shape[i]-e[i]) for i in range(3))], S[tuple(slice(e[i], None) for i in range(3))]; E = np.argwhere(a != b); u, v = np.zeros(3, int), np.zeros(3, int); u[(ax+1) % 3] = 1; v[(ax+2) % 3] = 1; E = E[((E[:, (ax+1) % 3] > 0) & (E[:, (ax+2) % 3] > 0))]; q = [num[tuple((E-x).T)] for x in (u*0, u, u+v, v)]; inside = S[tuple(E.T)]
            Q = np.stack(q, 1); Q[~inside] = Q[~inside][:, ::-1]; F += [Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]
        F = np.concatenate(F); F = F[(F >= 0).all(1)]
        for i in range(3): g = s.slope(V); V = V-g*s.field(V)[:, None]*.9
        A = net(len(V), F)
        for i in range(2): V = V*.5+(A @ V)*.5; g = s.slope(V); V = V-g*s.field(V)[:, None]
        c0 = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); return V, F if (c0*s.slope(V[F].mean(1))).sum() > 0 else F[:, ::-1]
    def slope(s, p, h=.002): return unit(np.stack([s.field(p+np.eye(3)[i]*h)-s.field(p-np.eye(3)[i]*h) for i in range(3)], 1))
    def around(s, e):
        """The colour of the skin beside an eye."""
        if not s.masses: return e['paint']['pupil']
        p = e['at']+e['r']*1.02*(e['up']*.8-e['n']*.6); W = s.field(p[None], True)[1][0]; b = np.array([k['base'] for k in s.skins.values()]); return (W[:, None]*b).sum(0)/W.sum()*.86 if W.sum() > 0 else e['paint']['pupil']
    def eyeball(s, e):
        """A ball; how far it is open = where the flesh begins."""
        w = []
        for ax in (e['side'], e['up'], -e['side'], -e['up']):
            t = np.radians(np.arange(4, 100, 2)); p = e['at']+e['r']*(np.cos(t)[:, None]*e['n']+np.sin(t)[:, None]*ax); i = np.nonzero(s.field(p) < 0)[0]; w.append(t[i[0]] if len(i) else np.radians(96))
        x, y = e['open'] or ((w[0]+w[2])/2, (w[1]+w[3])/2); dx, dy = (w[0]-w[2])/2, (w[1]-w[3])/2
        if e['open']: x, y, dx, dy = np.radians(x), np.radians(y), 0, 0
        n = unit(e['n']+e['side']*np.tan(dx*.8)+e['up']*np.tan(dy*.8)); m = np.sign(e['side'][0]) or 1; e['side'] = unit(np.cross([0, 1, 0], n))*m; e['up'] = np.cross(n, e['side']*m); e['n'] = n; e['w'], e['h'] = e['r']*np.sin(min(x, 1.45)), e['r']*np.sin(min(y, 1.45)); nr, k = 22, 36; V, Q, F = [], [], []; far = min(np.pi*.8, max(x, y)+.3)
        for j in range(nr+1):
            for i in range(k): a = j/nr*far; q = i/k*2*np.pi; d = np.sin(a)*np.cos(q)*e['side']+np.sin(a)*np.sin(q)*e['up']; V.append(e['at']+e['r']*(np.cos(a)*n+d)); Q.append((e['r']*np.sin(a)*np.cos(q)/e['w'] if a < 1.5 else 3*np.cos(q), e['r']*np.sin(a)*np.sin(q)/e['h'] if a < 1.5 else 3*np.sin(q)))
        for j in range(nr):
            for i in range(k): a, b = j*k+i, j*k+(i+1) % k; F += [[a, a+k, b], [b, a+k, b+k]]
        V, F = np.array(V), np.array(F); keep = np.linalg.norm(np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]), axis=1) > 1e-10; F = F[keep]; s.piece('eye', V, F, Q, 'eye', uv=2.6)

    # ---------------------------------------------------------------- everything together, unwrapped, painted and written down
    def save(s, size=1024, flesh=15000, face=1.5):
        parts = []
        if s.masses: V, F = s.surface(); V, F = fewer(V, F, flesh); parts.append(dict(name='flesh', V=V, F=F, Q=np.zeros((len(V), 2)), skin=None, uv=1, fine=False))
        for e in s.eyes: s.eyeball(e)
        parts += s.parts; at = np.cumsum([0]+[len(p['V']) for p in parts]); V = np.concatenate([p['V'] for p in parts]); F = np.concatenate([p['F']+a for p, a in zip(parts, at)]); Q = np.concatenate([p['Q'] for p in parts]); own = np.repeat(np.arange(len(parts)), [len(p['F']) for p in parts])
        V[:, 1] = np.maximum(V[:, 1], 0); W, P, FW = same(V, F); ok = (FW[:, 0] != FW[:, 1]) & (FW[:, 1] != FW[:, 2]) & (FW[:, 0] != FW[:, 2]); F, FW, own = F[ok], FW[ok], own[ok]; N = normals(P, FW); A = net(len(P), FW); light, seen = sky(P, FW, N)
        see = seen > 0
        for _ in range(3): see = (A @ see.astype(float) > 0) | see                                  # what nobody can ever see goes
        ok = see[FW].any(1); print(f'{s.name}: {len(F)} triangles, {(~ok).sum()} hidden'); F, FW, own = F[ok], FW[ok], own[ok]; light = .5*light+.5*(A @ light); soft = P.copy()
        for _ in range(10): soft = .4*soft+.6*(A @ soft)
        bend = ((P-soft)*N).sum(1); bend /= max(np.percentile(np.abs(bend), 92), 1e-6); bend = np.clip(.5*bend+.5*(A @ bend), -1.5, 1.5)
        UV, FU, VI = unwrap(P, FW, V, F, own, [p['uv'] for p in parts], s.eyes and np.mean([e['at'] for e in s.eyes], 0), face); Vn = V[VI]; img = s.sheet_of(size, UV, FU, VI, W, P, N, V, Q, light, bend, own, parts, at)
        put = {}; new_own = np.zeros(len(VI), int); new_own[FU.ravel()] = np.repeat(own, 3)
        for i, p in enumerate(parts): put.setdefault(p['name'], []).append(Vn[new_own == i])
        put = {k: np.concatenate(v).astype('f4') for k, v in put.items()}; put['_fine'] = np.concatenate([Vn[new_own == i] for i, p in enumerate(parts) if p['fine']] or [np.zeros((0, 3))]).astype('f4'); glb(f'{RAW}/{s.name}.glb', Vn, UV, FU, img)
        g = 1/84; lo, hi = Vn.min(0), Vn.max(0); X = np.stack(np.meshgrid(*(np.arange(a, b, g) for a, b in zip(lo, hi)), indexing='ij'), -1).reshape(-1, 3); put['_in'] = X[s.field(X) < 0].astype('f4') if s.masses else np.zeros((0, 3), 'f4')
        eyes = [dict(at=(e['at']+e['n']*e['r']*.8).tolist(), n=e['n'].tolist(), side=e['side'].tolist(), up=e['up'].tolist(), w=float(e['w']), h=float(e['h'])) for e in s.eyes]; np.savez(f'{RAW}/{s.name}.npz', eyes=json.dumps(eyes), lo=Vn.min(0), hi=Vn.max(0), **put); img.save(f'{OUT}/{s.name}_sheet.png'); print(f'   {len(FU)} triangles, {len(Vn)} points, eyes {[(np.round(e["at"], 3).tolist(), round(e["w"], 3), round(e["h"], 3)) for e in eyes][:1]}')
    def sheet_of(s, S, UV, FU, VI, W, P, N, V, Q, light, bend, own, parts, at):
        """Every dot of the picture knows its place on the creature; the colour is worked out there, so no seam ever shows."""
        im = Image.new('I', (S, S)); d = ImageDraw.Draw(im); X = UV*S
        for i, t in enumerate(FU): d.polygon([tuple(X[j]) for j in t], fill=i+1, outline=i+1)
        T = np.asarray(im)-1; ys, xs = np.nonzero(T >= 0); f = T[ys, xs]; a, b, c = (X[FU[f, i]] for i in range(3)); p = np.c_[xs+.5, ys+.5]; v0, v1, v2 = b-a, c-a, p-a; den = v0[:, 0]*v1[:, 1]-v1[:, 0]*v0[:, 1]; den = np.where(np.abs(den) < 1e-9, 1e-9, den); w1 = (v2[:, 0]*v1[:, 1]-v1[:, 0]*v2[:, 1])/den; w2 = (v0[:, 0]*v2[:, 1]-v2[:, 0]*v0[:, 1])/den; B = np.clip(np.c_[1-w1-w2, w1, w2], 0, 1); B /= B.sum(1, keepdims=True)
        I = VI[FU[f]]; mix = lambda A, J: (A[J]*(B[..., None] if A.ndim > 1 else B)).sum(1); p, n, q, li, be, o = mix(V, I), unit(mix(N, W[I])), mix(Q, I), mix(light, W[I]), mix(bend, W[I]), own[f]; names = list(s.skins); K = np.zeros((len(p), len(names)))
        for i, pt in enumerate(parts):                                   # which colours where
            m = o == i
            if not m.any(): continue
            if pt['name'] == 'flesh':
                for k in np.array_split(np.nonzero(m)[0], max(1, m.sum()//60000)): K[k] = s.field(p[k], True)[1]
            elif pt['skin'] != 'eye':
                K[m, names.index(pt['skin'])] = 1
                if pt.get('under'): lim, un = pt['under']; j = np.nonzero(m)[0]; j = j[(I[j]-at[i]).min(1) >= lim]; K[j] = 0; K[j, names.index(un)] = 1
        get = lambda k: K @ np.array([s.skins[x][k] for x in names]); C, deep, lit, brush, edge, shade = (get(k) for k in ('base', 'deep', 'light', 'brush', 'edge', 'shade')); grain = K @ np.array([s.skins[x]['grain'] for x in names], float); who = np.array([x['name'] for x in parts])[o]; base0 = C.copy()
        for op in s.ops:
            if op[0] == 'patch': _, fn, col, on, much = op; m = np.ones(len(p), bool) if on is None else np.isin(who, on if isinstance(on, (list, tuple)) else [on]); m &= who != 'eye'; k = np.clip(fn(p[m], n[m], q[m]), 0, 1)*much; C[m] = mixc(C[m], col, k); deep[m] = mixc(deep[m], col*[.55, .52, .60], k); lit[m] = mixc(lit[m], np.clip(col*.6+.4, 0, 1), k)
            else:
                _, sk, cnt, r, col, seed, where, so, much = op; R = np.random.default_rng(seed); i = np.nonzero(K[:, names.index(sk)] > .8)[0]
                if where is not None: i = i[where(p[i], n[i]) > .5]
                if not len(i): continue
                pick = p[R.choice(i, min(len(i), cnt*14))]; at_ = []; rr = []
                for x in pick:
                    y = r*(.55+.9*R.random())
                    if len(at_) < cnt and all(np.linalg.norm(x-z) > (y+t)*1.25 for z, t in zip(at_, rr)): at_.append(x); rr.append(y)
                D, j = cKDTree(at_).query(p[i]); D = D/np.array(rr)[j]+(noise(p[i], 1.1/r)-.5)*.7; k = (1-smooth(D, 1-so, 1+so*.4))*much; C[i] = mixc(C[i], col, k)
        # strokes of a brush: noise drawn out along the body, in a few steps, as if laid beside each other
        e = 0
        for f_, st in ((1, (1, 1, .32)), (2.1, (.42, 1, 1)), (3.7, (1, .5, .8))): z = noise(p+f_, grain[:, None]*f_*np.array(st)); e = e+(np.floor(z*5+(noise(p, grain[:, None]*3)-.5)*.5)/4-.5)/f_
        C = C*(1+(e*brush)[:, None]*np.array([1.05, 1, .9])); dark = np.clip(smooth(1-li, .22, .92)*.75+np.clip(-be-.15, 0, 1)*.45+smooth(-n[:, 1], .15, .95)*.25, 0, 1)*shade; C = mixc(C, deep, dark)
        C = mixc(C, lit, np.clip(smooth(be, .35, 1.25)*edge*(.35+.65*li)+smooth(n[:, 1]*li, .45, 1)*edge*.42, 0, 1)); C += (np.clip(n @ unit(np.array([.45, .55, .7])), 0, 1)**2*.05*edge)[:, None]*np.array([1, .85, .5])
        for L, wd, col, much, fade in s.lines:
            for _ in range(5): L = L-s.slope(L)*s.field(L)[:, None] if s.masses else L
            i = np.nonzero((who != 'eye') & (p > L.min(0)-4*wd).all(1) & (p < L.max(0)+4*wd).all(1))[0]
            if len(i): D, j = cKDTree(L).query(p[i]); w = wd*(np.sin(np.pi*np.clip(j/(len(L)-1), .06, .94))**.5 if fade else 1); C[i] = mixc(C[i], col, (1-smooth(D/w, .65, 1.15))*much)
        m = who == 'eye'
        if m.any():
            j = o[m]-(len(parts)-len(s.eyes)) if parts[-1]['name'] == 'eye' else None; first = next(i for i, x in enumerate(parts) if x['name'] == 'eye'); C[m] = eyes_of(q[m], [dict(e['paint'], fit=np.array([e['w'], e['h']])/max(e['w'], e['h']), round=s.around(e)) for e in s.eyes], o[m]-first, [np.sign(e['side'][0]) for e in s.eyes])
        out = np.zeros((S, S, 3)); out[ys, xs] = np.clip(C, 0, 1); near = nd.distance_transform_edt(T < 0, return_distances=False, return_indices=True); return Image.fromarray((out[tuple(near)]*255).astype('u1'))

def eyes_of(q, paint, which, sides):
    r = np.hypot(q[:, 0], q[:, 1]); C = np.zeros((len(q), 3))
    for k, (e, sd) in enumerate(zip(paint, sides)):
        m = which == k; x, y, R = q[m, 0]*sd*e['fit'][0], q[m, 1]*e['fit'][1]-e.get('high', 0), r[m]; I = np.hypot(x, y)/e['size']; c = mixc(np.broadcast_to(e['white'], (m.sum(), 3)), e['white']*[.70, .66, .72], smooth(y, .15, .95)*.8); iris = mixc(np.broadcast_to(np.clip(e['iris']*1.18+.05, 0, 1), c.shape), e['iris']*[.72, .50, .42], smooth(y+.25*np.sin(np.arctan2(y, x)*9)*.25, -.35, .7)); iris = mixc(iris, e['ring'], smooth(I, .80, .97)); c = mixc(c, iris, 1-smooth(I, .97, 1.03))
        D = np.hypot(x/e['slit'], y)/(e['size']*e['dot']); c = mixc(c, e['pupil'], 1-smooth(D, .93, 1.06)); g = e['size']*.5
        for a, b, w in ((-.42*g, .52*g, .30*g), (.40*g, -.42*g, .13*g)): c = mixc(c, np.ones(3), 1-smooth(np.hypot(x-a, y-b)/w, .85, 1.1))
        C[m] = mixc(mixc(c, e['lash'], smooth(R, .90, .97)*.9), e['round'], smooth(R, 1.06, 1.16)) # past the lashes: the colour of the skin there
    return C

# ------------------------------------------------------------------ small tools for triangles
def same(V, F): _, at, W = np.unique(np.round(V*8192).astype(int), axis=0, return_index=True, return_inverse=True); W = W.ravel(); return W, V[at], W[F]
def net(n, F): E = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; A = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def normals(P, F):
    N = np.zeros_like(P); c = np.cross(P[F[:, 1]]-P[F[:, 0]], P[F[:, 2]]-P[F[:, 0]])
    for i in range(3): np.add.at(N, F[:, i], c)
    return unit(N)
def fewer(V, F, target):
    import ctypes as ct; from meshoptimizer.simplifier import lib
    run = lib.meshopt_simplifyWithAttributes; z, vp = ct.c_size_t, ct.c_void_p; run.restype = z; run.argtypes = [vp, vp, z, vp, z, z, vp, z, vp, z, vp, z, ct.c_float, ct.c_uint, vp]; P = np.ascontiguousarray(V, 'f4'); A = np.ascontiguousarray(normals(V, F), 'f4'); w = np.array([.25]*3, 'f4'); I = np.ascontiguousarray(F.ravel(), 'u4'); d = np.zeros(len(I), 'u4')
    n = run(d.ctypes.data, I.ctypes.data, len(I), P.ctypes.data, len(P), 12, A.ctypes.data, 12, w.ctypes.data, 3, None, target*3, 1.0, 0, None); F = d[:n].reshape(-1, 3).astype(int); k = np.unique(F); new = np.zeros(len(V), int); new[k] = np.arange(len(k)); return V[k], new[F]
def sky(P, F, N, dirs=72, cell=.009):
    """How much sky every point sees (1 = all of it; the ground gives a little), and from how many sides it can be seen at all."""
    step = cell*.55; n = np.ceil(np.max([np.linalg.norm(P[F[:, i]]-P[F[:, (i+1) % 3]], axis=1) for i in range(3)], 0)/step).astype(int).clip(1, 40); D = [P]
    for k in np.unique(n): i, j = np.meshgrid(np.arange(k+1), np.arange(k+1)); m = i+j <= k; b = np.c_[i[m], j[m], k-i[m]-j[m]]/k; D.append(np.einsum('tcx,bc->tbx', P[F[n == k]], b).reshape(-1, 3))
    D = np.concatenate(D); i = np.arange(dirs)+.5; h = 1-2*i/dirs; a = np.pi*(1+5**.5)*i; d = np.c_[np.sqrt(1-h*h)*np.cos(a), h, np.sqrt(1-h*h)*np.sin(a)]; got = np.zeros(len(P)); full = np.zeros(len(P)); seen = np.zeros(len(P)); lo = P.min()-.05; q = P+N*.006
    for v in d:
        s = unit(np.cross(v, [.3, .9, .2] if abs(v[1]) < .8 else [1, 0, 0])); u = np.cross(v, s); k = int(4/cell); at = lambda p: (np.floor((p @ s)/cell).astype(int) % k)*k+np.floor((p @ u)/cell).astype(int) % k; Z = np.full(k*k, -9.); np.maximum.at(Z, at(D), D @ v); open_ = (q @ v)+.010 > Z[at(q)]; c = np.clip(N @ v, 0, 1); w = c*(.35+.65*max(v[1], 0)**.7 if v[1] > 0 else .16); got += w*open_; full += w; seen += open_ & (c > .02)
    return got/np.maximum(full, 1e-6)*smooth(P[:, 1]+N[:, 1]*.05, -.08, .16)**.5, seen
def unwrap(P, FW, V, F, own, scale, face_at, face):
    """Blender lays it flat: pieces by the side they look at, few and calm; the face and the eyes get more room."""
    import bpy
    n = len(F); fn = unit(np.cross(P[FW[:, 1]]-P[FW[:, 0]], P[FW[:, 2]]-P[FW[:, 0]])); E = np.sort(np.r_[FW[:, [0, 1]], FW[:, [1, 2]], FW[:, [2, 0]]], 1); fi = np.tile(np.arange(n), 3); key = E[:, 0].astype(np.int64)*len(P)+E[:, 1]; o = np.argsort(key, kind='stable'); m = (key[o][1:] == key[o][:-1]) & (own[fi[o][1:]] == own[fi[o][:-1]]); a, b = fi[o][1:][m], fi[o][:-1][m]; G = sp.coo_matrix((np.ones(2*len(a)), (np.r_[a, b], np.r_[b, a])), (n, n)).tocsr()
    s = fn.copy()
    for _ in range(12): s = unit(s*.5+G @ s)
    ax = np.array([[1, .25, 0], [-1, .25, 0], [0, 1, .1], [0, -1, 0], [0, .2, 1], [0, .2, -1.]]); lab = (s @ unit(ax).T).argmax(1); eye = np.array(scale)[own] > 2; lab[eye] = 9
    for _ in range(14): c = np.stack([G @ (lab == k).astype(float) for k in range(10)], 1); c[np.arange(n), lab] += 1.2; lab = np.where(eye, 9, c.argmax(1))
    def islands(): return sp.csgraph.connected_components(sp.coo_matrix((np.ones(j.sum()), (a[j], b[j])), (n, n)), False) if (j := lab[a] == lab[b]).any() else (n, np.arange(n))
    for _ in range(4):                                                     # crumbs join their neighbour
        k, isl = islands(); size = np.bincount(isl); small = size[isl] < 40; j = small[a] & (isl[a] != isl[b]) | small[b] & (isl[a] != isl[b])
        if not j.any(): break
        for x, y in zip(np.r_[a[j], b[j]], np.r_[b[j], a[j]]):
            if small[x] and size[isl[y]] > size[isl[x]]: lab[isl == isl[x]] = lab[y]; small[isl == isl[x]] = False
    for turn in range(4):
        k, isl = islands(); got = flat(P, FW, V, F, own, scale, face_at, face, isl, k, fi); bad = folded(*got[:2], S=1024); print(f'   {k} islands, {got[3]:.0f}% of the sheet, {bad.sum()} triangles fold')
        if bad.sum() < 12 or turn == 3: return got[:3]
        bad &= ~eye; bad |= (G @ bad.astype(float) > 0) & ~eye; lab = np.where(bad, 20+turn*10+(s @ unit(ax).T).argmax(1), lab)
def folded(UV, FU, S):
    """Which triangles lie on top of another one in the picture."""
    im = Image.new('I', (S, S)); d = ImageDraw.Draw(im); X = UV*S
    for i, t in enumerate(FU): d.polygon([tuple(X[j]) for j in t], fill=i+1)
    c = X[FU].mean(1); T = np.asarray(im)[np.clip(c[:, 1].astype(int), 0, S-1), np.clip(c[:, 0].astype(int), 0, S-1)]-1; ok = T >= 0; a, b, e = (X[FU[np.maximum(T, 0), i]] for i in range(3)); x = lambda p, q, r: (q[:, 0]-p[:, 0])*(r[:, 1]-p[:, 1])-(r[:, 0]-p[:, 0])*(q[:, 1]-p[:, 1]); full = x(a, b, e); full = np.where(np.abs(full) < 1e-9, 1e-9, full); w = np.stack([x(b, e, c), x(e, a, c), x(a, b, c)])/full; return ok & (T != np.arange(len(FU))) & (w.min(0) > .04)
def flat(P, FW, V, F, own, scale, face_at, face, isl, k, fi):
    import bpy
    n = len(F); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); me.validate(); assert len(me.polygons) == n, 'a triangle was lost'; me.update(); ob = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    ev = np.zeros(len(me.edges)*2, int); me.edges.foreach_get('vertices', ev); ev = ev.reshape(-1, 2); ek = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); kk = ek[:, 0].astype(np.int64)*len(V)+ek[:, 1]; lo = {}; seam = set()
    for x, i in zip(kk.tolist(), fi.tolist()):
        if x in lo:
            if isl[lo[x]] != isl[i]: seam.add(x)
        else: lo[x] = i
    ekey = np.sort(ev, 1); ekey = ekey[:, 0].astype(np.int64)*len(V)+ekey[:, 1]; me.edges.foreach_set('use_seam', np.array([x in seam for x in ekey.tolist()])); me.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.002); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(n*6); me.uv_layers['uv'].data.foreach_get('uv', uv); uv = uv.reshape(n, 3, 2); area = lambda u: np.abs((u[:, 1, 0]-u[:, 0, 0])*(u[:, 2, 1]-u[:, 0, 1])-(u[:, 2, 0]-u[:, 0, 0])*(u[:, 1, 1]-u[:, 0, 1])); real = np.linalg.norm(np.cross(P[FW[:, 1]]-P[FW[:, 0]], P[FW[:, 2]]-P[FW[:, 0]]), axis=1); ua = np.bincount(isl, area(uv)); ra = np.bincount(isl, real); mid = np.stack([np.bincount(isl, P[FW].mean(1)[:, i]*real) for i in range(3)], 1)/np.maximum(ra, 1e-12)[:, None]; k2 = np.sqrt(ra/np.maximum(ua, 1e-12)); k2 *= np.array([np.array(scale)[own[np.argmax(isl == i)]] for i in range(k)])
    if face_at is not None and len(np.shape(face_at)): k2 *= 1+(face-1)*np.exp(-(np.linalg.norm(mid-face_at, axis=1)/.22)**2)*(ra < ra.sum()*.4)
    return pack(uv*k2[isl][:, None, None], F, isl, k)
def pack(uv, F, isl, k, gap=.006):
    """Every island in its smallest box, tall ones first, side by side on shelves; then as large as the sheet lets them."""
    box = []
    for i in range(k):
        m = isl == i; p = uv[m].reshape(-1, 2); best = None
        for a in np.radians(np.arange(0, 90, 6)): R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); q = p @ R; w = np.ptp(q, axis=0); best = min(best or (9e9,), (w[0]*w[1], a), key=lambda x: x[0])
        a = best[1]; R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); q = p @ R; w = np.ptp(q, axis=0)
        if w[0] > w[1]: q = q[:, ::-1]*[1, -1]
        q = q-q.min(0); uv[m] = q.reshape(-1, 3, 2); box.append(q.max(0))
    box = np.array(box); order = np.argsort(-box[:, 1])
    def lay(sc):                                                           # a skyline: each box as low as it can go
        W = 512; top = np.zeros(W); at = np.zeros((k, 2)); g = gap
        for i in order:
            w, h = box[i]*sc+g; n = int(np.ceil(w*W))
            if n > W: return None
            t = np.array([top[x:x+n].max() for x in range(0, W-n+1, 2)]); x = int(t.argmin())*2; y = t.min()
            if y+h > 1: return None
            at[i] = x/W, y; top[x:x+n] = y+h
        return at
    lo, hi = .01, 4/np.sqrt((box[:, 0]*box[:, 1]).sum())
    for _ in range(18): m = (lo+hi)/2; lo, hi = (m, hi) if lay(m) is not None else (lo, m)
    at = lay(lo); uv = uv*lo+at[isl][:, None]+gap/2; flat = np.c_[F.ravel(), np.round(uv.reshape(-1, 2)*65536).astype(int)]; _, first, inv = np.unique(flat, axis=0, return_index=True, return_inverse=True); return uv.reshape(-1, 2)[first], inv.reshape(-1, 3), F.ravel()[first], 100*(box[:, 0]*box[:, 1]).sum()*lo*lo
def glb(file, V, U, F, img):
    b = io.BytesIO(); img.save(b, 'PNG'); parts = [V.astype('<f4').tobytes(), U.astype('<f4').tobytes(), F.astype('<u4').tobytes(), b.getvalue()]; views, B = [], b''
    for x in parts: views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(x)}); B += x+b'\0'*(-len(x) % 4)
    g = {'asset': {'version': '2.0', 'generator': '_raw.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2, 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}}}], 'textures': [{'source': 0}], 'images': [{'bufferView': 3, 'mimeType': 'image/png'}], 'buffers': [{'byteLength': len(B)}], 'bufferViews': views,
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(V), 'type': 'VEC3', 'min': V.min(0).tolist(), 'max': V.max(0).tolist()}, {'bufferView': 1, 'componentType': 5126, 'count': len(U), 'type': 'VEC2'}, {'bufferView': 2, 'componentType': 5125, 'count': F.size, 'type': 'SCALAR'}]}
    j = json.dumps(g).encode(); j += b' '*(-len(j) % 4); open(file, 'wb').write(b'glTF'+struct.pack('<III', 2, 28+len(j)+len(B), 0)[:8]+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(B), 0x004E4942)+B)

# ------------------------------------------------------------------ and into kit.py: our places stay as written, our eyes are known
MADE = {}
def raw(name, build, **how):
    """Builds <name>.glb when its lines or this file changed."""
    MADE[name] = 1; key = hashlib.sha1((inspect.getsource(sys.modules[build.__module__])+open(__file__).read()+repr(how)).encode()).hexdigest(); mark = f'{RAW}/{name}.key'
    if os.path.exists(mark) and open(mark).read() == key and os.path.exists(f'{RAW}/{name}.npz'): return
    b = Beast(name, how.pop('cell', .0075)); build(b); b.save(**how); open(mark, 'w').write(key)
def known(name): return np.load(f'{RAW}/{name}.npz')
def part(name, *which, k=1.0): return lambda p, c: (cKDTree(np.concatenate([known(name)[x] for x in which])).query(p)[0] < 2e-4)*k
class Shape(kit.Shape):
    def __init__(s, name, turn=0, tip=0):
        super().__init__(name, turn, tip)
        if name in MADE: d = known(name); o = np.array([(d['lo'][0]+d['hi'][0])/2, d['lo'][1], (d['lo'][2]+d['hi'][2])/2]); s.V = s.V+o; s.P = s.P+o; s.h = s.V[:, 1].max()
kit.Shape = Shape; _eyes, _levels = kit.find_eyes, kit.levels
def find_eyes(sh, *a, bone='head', **k):
    if sh.name not in MADE: return _eyes(sh, *a, bone=bone, **k)
    out = [{x: np.array(v) if isinstance(v, list) else v for x, v in e.items()} | {'skin': np.ones(3), 'bone': bone} for e in json.loads(str(known(sh.name)['eyes']))]
    for e in out: near = np.linalg.norm(sh.P-e['at'], axis=1); C = np.zeros((len(sh.P), 3)); C[sh.W] = sh.C; m = (near > 1.5*max(e['w'], e['h'])) & (near < 2.2*max(e['w'], e['h'])); e['skin'] = np.median(C[m], 0) if m.any() else np.ones(3)
    return out
def levels(sh, targets):
    """Small things (fine=True) are left out far away."""
    if sh.name not in MADE: return _levels(sh, targets)
    import copy; L = _levels(sh, targets[:2]); fine = known(sh.name)['_fine']; far = np.zeros(len(sh.V), bool)
    if len(fine): far = cKDTree(fine).query(sh.V)[0] < 2e-4
    s = copy.copy(sh); f = L[-1].reshape(-1, 3); s.F = f[~far[f[:, 0]]]; return L+_levels(s, targets[2:])
kit.find_eyes, kit.levels = find_eyes, levels; _weights = kit.weights; HANG = {}
def hang(name, piece, *way):
    """A thing that hangs between bones: way = (bone, height), .. from the top down; in between it goes over softly. For water, ribbons, tassels."""
    HANG.setdefault(name, []).append((piece, way))
def weights(sh, B, *a, **k):
    if sh.name not in MADE: return _weights(sh, B, *a, **k)
    dots, inside = sh.dots, known(sh.name)['_in']; sh.dots = lambda step: (np.r_[dots(step)[0], inside],)
    try: J, w, W = _weights(sh, B, *a, **k)
    finally: del sh.dots
    by = {b[0]: i for i, b in enumerate(B)}
    for piece, way in HANG.get(sh.name, []):
        m = part(sh.name, piece)(sh.P, None) > 0; y = sh.P[m, 1]; h = np.array([x[1] for x in way])[::-1]; X = np.zeros((m.sum(), len(B)))
        for i, (bone, _) in enumerate(way): X[:, by[bone]] += np.interp(y, h, np.eye(len(way))[i][::-1])
        W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
kit.weights = weights
def make(id, **forms):
    """P <id>.py look = only the pictures with the grid; else the pack."""
    if 'look' in sys.argv:
        only = [a for a in sys.argv[1:] if a in 'ab']; ims = []
        for f in only or [k for k in 'ab' if f'{id}_{k}' in MADE]: sh = kit.Shape(f'{id}_{f}'); P, N, C, *_ = sh.dots(.0019); lo, hi = P.min(0), P.max(0); w = max(np.ptp(P, axis=0).max()*1.06, .5); box = lambda a, b: ((lo[a]+hi[a])/2-w/2, (lo[a]+hi[a])/2+w/2, (lo[b]+hi[b])/2-w/2, (lo[b]+hi[b])/2+w/2); ims.append(kit.row([kit.picture(P, N, C, v, 560, box(a, b)) for v, a, b in (('front', 0, 1), ('side', 2, 1), ('top', 0, 2))]))
        kit.column(ims).save(f'{OUT}/{id}_look.jpg', quality=86); print(f'{OUT}/{id}_look.jpg'); return
    kit.make(id, **forms)
