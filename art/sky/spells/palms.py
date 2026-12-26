"""WOLKENTUIN - the golden figure of spell 61, Summon Enlightenment: seated on a lotus, eyes half closed, two hands joined, and ONE open arm, which the page lays out a hundred times.
Own work, modelled here from soft masses after the thousand-armed figure of temple sculpture in general; no scan, no picture, no other game.
    python3 art/sky/spells/palms.py            (numpy, scipy, meshoptimizer)   ->   web/sky/assets/spell/palms.pack   (combat/palm_figure.js reads it)
THE PACK, also for a finer figure that takes this place: meshes `body`, `body_light` (1 high from the floor under the lotus, looks to +z), `arm`, `arm_light`, `arm_least` (shoulder in the origin, along +y,
palm to +z, 1 long, wrist at WRIST). Colour of a point: r = how much sky it sees, g = 1 on hair, b = 1 on what shines by itself. Extras: chest (where the wheel of arms turns, in heights), wrist."""
import os, sys, numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE+'/..', HERE+'/../beasts']
from pack3d import pack
DST = f'{HERE}/../../../web/sky/assets/spell/palms.pack'; TALL = 17.6; WRIST = .745
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
sm = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def melt(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b+(a-b)*h-k*h*(1-h)
def egg(p, at, r, tilt=0):                                                             # tilt: round x
    q = p-np.array(at, 'f4'); r = np.array(r, 'f4')
    if tilt: c, s = np.cos(tilt), np.sin(tilt); q = np.stack([q[..., 0], q[..., 1]*c+q[..., 2]*s, q[..., 2]*c-q[..., 1]*s], -1)
    a = np.linalg.norm(q/r, axis=-1); return a*(a-1)/np.maximum(np.linalg.norm(q/r**2, axis=-1), 1e-6)
def rod(p, a, b, ra, rb):
    a, b = np.array(a, 'f4'), np.array(b, 'f4'); d = b-a; t = np.clip((p-a) @ d/(d @ d), 0, 1); return np.linalg.norm(p-a-t[..., None]*d, axis=-1)-(ra+(rb-ra)*t)
def line(p, l, r): d = 1e9; l = [tuple(q) for q in l]; r = np.broadcast_to(r, len(l)); return np.min([rod(p, l[i], l[i+1], r[i], r[i+1]) for i in range(len(l)-1)], axis=0)
flip = lambda p: p*np.array([-1, 1, 1], 'f4')
def both(p, f): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return f(q)

def skin(f, lo, hi, cell):
    """The surface of f = 0 as triangles: a point in every cell the surface runs through, a square over every edge it cuts."""
    lo = np.array(lo, float); n = np.ceil((np.array(hi)-lo)/cell).astype(int)+1; g = np.stack(np.meshgrid(*[lo[i]+cell*np.arange(n[i]) for i in range(3)], indexing='ij'), -1).astype('f4')
    D = np.concatenate([f(g[i:i+24]) for i in range(0, n[0], 24)]); s = D < 0; c = np.zeros(n-1, int); P = np.zeros((*(n-1), 3)); O = np.array([[i, j, k] for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    for a in range(3):
        for u in (0, 1):
            for v in (0, 1):
                o = np.zeros(3, int); o[(a+1) % 3], o[(a+2) % 3] = u, v; e = o.copy(); e[a] = 1; A = tuple(slice(o[i], n[i]-1+o[i]) for i in range(3)); B = tuple(slice(e[i], n[i]-1+e[i]) for i in range(3))
                x = s[A] != s[B]; t = np.where(x, D[A]/np.where(x, D[A]-D[B], 1), 0); c += x
                for i in range(3): P[..., i] += x*(o[i]+(t if i == a else 0))
    on = c > 0; id = np.full(n-1, -1); id[on] = np.arange(on.sum()); V = (np.argwhere(on)+P[on]/c[on][:, None])*cell+lo; F = []
    for a in range(3):
        b, d = (a+1) % 3, (a+2) % 3; A = [slice(None)]*3; A[a] = slice(0, n[a]-1); B = list(A); B[a] = slice(1, n[a]); x = s[tuple(A)] != s[tuple(B)]; q = np.argwhere(x); q = q[(q[:, b] > 0) & (q[:, d] > 0) & (q[:, b] < n[b]-1) & (q[:, d] < n[d]-1)]
        def at(i, j): r = q.copy(); r[:, b] -= i; r[:, d] -= j; return id[r[:, 0], r[:, 1], r[:, 2]]
        k = np.c_[at(1, 1), at(0, 1), at(0, 0), at(1, 0)]; inn = s[q[:, 0], q[:, 1], q[:, 2]]; k[~inn] = k[~inn][:, ::-1]; F += [k[:, [0, 1, 2]], k[:, [0, 2, 3]]]
    return V, np.concatenate(F)
def fewer(V, F, n): import _raw; return _raw.fewer(V, F, n)
def normals(V, F, f=None):
    if f is None: import _raw; return _raw.normals(V, F)
    h = .01*(V.max()-V.min())/4; p = V.astype('f4'); return unit(np.stack([f((p+h*e).astype('f4'))-f((p-h*e).astype('f4')) for e in np.eye(3, dtype='f4')], -1))      # the real slope, not that of the triangles

# ------------------------------------------------------------ the body, in metres: 0 the floor, the eyes at 14
def robe(p): # how far a point lies in the cloth: over his left shoulder, under the right arm; and all of the legs
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; return np.maximum(sm(x*.80+(9.0-y)*.62+.05*z, -.10, .12), sm(y, 6.1, 5.7))
def body(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    t = egg(p, (0, 5.0, -.2), (2.9, 1.7, 2.2)); t = melt(t, egg(p, (0, 6.7, .0), (1.95, 2.0, 1.45)), .8); t = melt(t, egg(p, (0, 8.9, -.05), (2.5, 1.95, 1.5)), .7); t = melt(t, both(p, lambda q: egg(q, (1.05, 9.2, .72), (1.15, .85, .75))), .5)
    t = melt(t, both(p, lambda q: rod(q, (0, 10.35, -.2), (2.75, 10.0, -.15), .82, .86)), .7); t = melt(t, rod(p, (0, 10.4, -.05), (0, 12.6, .15), .92, .78), .55)
    for h in (11.35, 11.72, 12.08): t = t+.035*np.exp(-((y-h-.12*z)/.05)**2)*sm(np.hypot(x, z), 1.5, 1.0)                                 # three soft lines in the neck
    leg = both(p, lambda q: rod(q, (1.4, 4.75, .3), (4.7, 4.35, 2.1), 1.30, 1.0)); leg = melt(leg, rod(p, (4.7, 4.25, 2.1), (-1.2, 4.35, 3.75), .98, .62), .5); leg = melt(leg, rod(p, (-4.7, 4.25, 2.1), (1.2, 4.75, 3.6), .98, .62), .4); leg = melt(leg, egg(p, (0, 4.0, 2.4), (4.2, .75, 1.7)), .6)
    leg = melt(leg, egg(p, (2.35, 5.45, 2.95), (1.05, .30, .50)), .22); t = melt(t, leg, .55)                                                                                                     # one foot, sole up
    w = robe(p); fold = np.sin((x*.55+(10.5-y)*1.0+.25*z)*5.2+1.1*np.sin(y*.9+x*.6)); low = np.sin(np.hypot(x*.72, z-.4)*6.4+.5*np.sin(x*1.3)); k = sm(y, 6.4, 5.4)
    t = t-w*(.10+.065*(fold*(1-k)+low*k))                                                                                                                           # the cloth lies on it and falls in folds
    sleeve = lambda q: melt(rod(q, (2.95, 9.95, -.15), (3.75, 7.35, .95), .86, .72), rod(q, (3.75, 7.35, .95), (.62, 8.55, 3.12), .70, .40), .3)
    a = both(p, sleeve); s = np.where(x > 0, 1, 0)*sm(y+z*.2, 7.0, 7.6); a = a-s*.05*(1+np.sin(y*5.4+z*2.2))                                                       # his left arm is in the cloth
    return melt(t, a, .28)
def hands(p): # joined before the breast, the fingers up
    def one(q):
        c, s = np.cos(.16), np.sin(.16); q = q-np.array([0, 8.75, 3.25], 'f4'); q = np.stack([q[..., 0], q[..., 1]*c+q[..., 2]*s, q[..., 2]*c-q[..., 1]*s], -1)
        h = rod(q, (.42, -.55, -.05), (.24, .12, 0), .36, .32); h = melt(h, egg(q, (.20, .62, .0), (.20, .78, .50)), .16)
        for z, l in ((-.36, 1.98), (-.12, 2.22), (.12, 2.30), (.35, 2.10)): h = melt(h, line(q, [(.17, 1.05, z), (.155, 1.6, z*.92), (.12, l, z*.72)], (.155, .14, .10)), .045)
        return melt(h, line(q, [(.26, .45, .40-.86), (.22, 1.0, -.62), (.16, 1.42, -.52)], (.16, .135, .10)), .1)
    return both(p, one)
_n = 420; _i = np.arange(_n)+.5; _h = 1-2*_i/_n; _a = np.pi*(1+5**.5)*_i; CURL = np.c_[np.sqrt(1-_h*_h)*np.cos(_a), _h, np.sqrt(1-_h*_h)*np.sin(_a)]
def hair(p): # rows of small round curls; and the crown of the head
    q = p-np.array([0, 14.72, -.02], 'f4'); r = np.array([1.52, 1.66, 1.62], 'f4'); a = egg(p, (0, 14.72, -.02), r); u = unit(q/r); d = cKDTree(CURL).query(u.reshape(-1, 3))[0].reshape(a.shape); a = a-.10*np.sqrt(np.clip(1-(d/.115)**2, 0, 1))
    q2 = p-np.array([0, 16.35, -.12], 'f4'); b = egg(p, (0, 16.35, -.12), (.82, .72, .82)); d = cKDTree(CURL[::3]).query(unit(q2).reshape(-1, 3))[0].reshape(a.shape); b = b-.09*np.sqrt(np.clip(1-(d/.2)**2, 0, 1)); a = melt(a, b, .08)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; cut = 15.12-.30*(np.abs(x)/1.3)**2-1.7*sm(z, .75, -.35)-y                                                         # the edge over the forehead, round the ears, down to the neck
    return -melt(-a, -cut, .05)
def face(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    f = egg(p, (0, 14.45, .12), (1.44, 1.72, 1.56)); f = melt(f, egg(p, (0, 13.25, .42), (1.12, 1.02, 1.12)), .55); f = melt(f, both(p, lambda q: egg(q, (.66, 13.55, .98), (.60, .62, .56))), .35); f = melt(f, egg(p, (0, 12.60, 1.12), (.40, .30, .36)), .3)
    f = melt(f, rod(p, (0, 12.2, .1), (0, 13.4, .1), .80, .80), .4)
    f = -melt(-f, both(p, lambda q: egg(q, (.56, 14.28, 1.72), (.42, .20, .22))), .16)                                                                           # the sockets
    f = melt(f, both(p, lambda q: line(q, [(.12, 14.40, 1.66), (.26, 14.63, 1.62), (.56, 14.78, 1.47), (.90, 14.70, 1.20), (1.12, 14.48, .94)], (.05, .05, .05, .045, .03))), .13)       # long brows, one line with the nose
    f = melt(f, line(p, [(0, 14.52, 1.62), (0, 14.0, 1.83), (0, 13.76, 1.93)], (.085, .12, .175)), .10); f = melt(f, both(p, lambda q: egg(q, (.17, 13.72, 1.74), (.13, .11, .15))), .07)
    f = melt(f, both(p, lambda q: egg(q, (.56, 14.20, 1.30), (.42, .25, .33))), .05)                                                                             # lids that hang low over the eyes
    slit = [(.17, 14.10, 1.66), (.34, 14.06, 1.68), (.56, 14.055, 1.65), (.78, 14.10, 1.52), (.97, 14.18, 1.36)]; f = -melt(-f, both(p, lambda q: line(q, slit, (.02, .036, .04, .034, .015))), .03)
    f = melt(f, both(p, lambda q: line(q, [(0, 13.335, 1.66), (.13, 13.375, 1.65), (.30, 13.33, 1.54), (.42, 13.31, 1.42)], (.055, .075, .055, .02))), .05); f = melt(f, both(p, lambda q: line(q, [(0, 13.17, 1.63), (.20, 13.185, 1.58), (.34, 13.24, 1.47)], (.095, .085, .035))), .05)
    f = -melt(-f, both(p, lambda q: line(q, [(0, 13.262, 1.80), (.18, 13.268, 1.73), (.36, 13.29, 1.57), (.50, 13.36, 1.42)], (.028, .028, .024, .018))), .02)                        # a mouth that almost smiles
    ear = lambda q: melt(egg(q, (1.42, 13.95, .02), (.15, .66, .36)), egg(q, (1.40, 12.98, .10), (.14, .62, .22)), .14); f = melt(f, both(p, ear), .08); f = -melt(-f, both(p, lambda q: egg(q, (1.60, 14.0, .10), (.10, .40, .18))), .06)
    f = melt(f, egg(p, (0, 14.80, 1.60), (.085, .085, .085)), .02)                                                                                              # the mark between the brows
    return f
def head(p): return melt(face(p), hair(p), .035)
def lotus(n=7, m=4):
    V, F = [], []
    def petal(a, r0, r1, y0, y1, w, up, cup, n=n, m=m):
        u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, 2*m+1), indexing='ij'); wide = w*np.sin(np.pi*np.clip(u*.80+.20, 0, 1))**.62*(1-u**6*.75); s = v*wide; r = r0+(r1-r0)*(1-(1-u)**1.7 if up else u); y = y0+(y1-y0)*(u**1.9 if up else u**.8)
        out = cup*(1-v*v)*np.sin(np.pi*u*.9+.2); b = a+s/np.maximum(r, 1); r = r+out; P = np.stack([np.sin(b)*r, y+.12*u**4*(1 if up else -1), np.cos(b)*r], -1).reshape(-1, 3); k = sum(map(len, V)); i, j = np.meshgrid(np.arange(n-1), np.arange(2*m), indexing='ij'); q = (i*(2*m+1)+j).ravel()+k; V.append(P); F.extend([np.c_[q, q+1, q+2*m+2], np.c_[q, q+2*m+2, q+2*m+1]])
    for i in range(16): petal(i/16*2*np.pi, 4.4, 6.35, 1.9, 3.35, 1.18, True, .35)
    for i in range(16): petal((i+.5)/16*2*np.pi, 4.5, 6.9, 1.75, 2.75, 1.25, True, .4)
    for i in range(16): petal(i/16*2*np.pi, 4.7, 6.6, 1.75, .55, 1.25, False, .35)
    for i in range(12): petal((i+.5)/12*2*np.pi, 3.9, 5.6, 1.0, .02, 1.45, False, .3)
    prof = [(0, 3.15), (3.6, 3.12), (5.2, 2.95), (5.0, 2.3), (4.5, 1.8), (4.5, 1.1), (4.9, .3), (5.0, 0)]; n = 32; k = sum(map(len, V)); a = np.arange(n)/n*2*np.pi; V.append(np.concatenate([np.c_[np.sin(a)*r, np.full(n, y), np.cos(a)*r] for r, y in prof]))
    for i in range(len(prof)-1): q = i*n+np.arange(n); w = i*n+(np.arange(n)+1) % n; F.extend([np.c_[q, q+n, w+n]+k, np.c_[q, w+n, w]+k])
    return np.concatenate(V), np.concatenate(F)

# ------------------------------------------------------------ one arm: 1 long, the palm to +z, open and at rest
def arm(p):
    a = line(p, [(0, .0, 0), (0, .12, 0), (0, .36, .0), (0, .42, .002), (0, .52, .004), (0, .70, 0), (0, .77, 0)], (.042, .047, .036, .034, .038, .026, .027))
    for y, r, h in ((.20, .052, .010), (.665, .036, .007), (.69, .038, .006)): a = melt(a, np.hypot(np.hypot(p[..., 0], p[..., 2])-r+.006, (p[..., 1]-y))-h, .006)          # rings
    h = egg(p, (0, .822, .002), (.052, .062, .022)); h = melt(h, egg(p, (.030, .800, .013), (.021, .036, .016)), .012); h = melt(h, egg(p, (-.028, .803, .010), (.018, .036, .014)), .012); h = melt(h, egg(p, (0, .864, .008), (.046, .016, .014)), .012); a = melt(a, h, .022)
    for x, l, t in ((-.0385, .954, -.010), (-.0135, .990, -.003), (.0125, .998, .004), (.0375, .974, .012)): a = melt(a, line(p, [(x, .868, .001), (x+t*.5, (.868+l)/2, .000), (x+t, l-.011, .010)], (.0138, .0130, .0098)), .006)
    return melt(a, line(p, [(.040, .800, .010), (.066, .842, .018), (.074, .884, .022)], (.0165, .0140, .0100)), .012)

def shade(V, F, N, size): import _raw; q = V/size; return np.clip(_raw.sky(q, F, N, cell=.012)[0]*1.25, 0, 1)
def mesh(f, lo, hi, cell, n): V, F = skin(f, lo, hi, cell); V, F = fewer(V, F, n); return V, F, normals(V, F, f)
if __name__ == '__main__':
    def figure(name, a, b, c, d, petals):
        parts = [mesh(body, (-6.4, 2.6, -2.9), (6.4, 12.5, 5.2), .075, a), mesh(hands, (-1.1, 7.6, 1.8), (1.1, 11.6, 4.6), .035, b), mesh(lambda p: np.maximum(head(p), p[..., 1]-15.0), (-1.9, 12.0, -2.0), (1.9, 15.1, 2.4), .026, c), mesh(lambda p: np.maximum(head(p), 14.96-p[..., 1]), (-1.9, 14.8, -2.0), (1.9, 17.4, 2.4), .035, d)]; V, F = lotus(*petals); parts.append((V, F, normals(V, F)))
        V, F, N, k = [], [], [], 0
        for v, f, n in parts: V.append(v); F.append(f+k); N.append(n); k += len(v)
        V, F, N = map(np.concatenate, (V, F, N)); lot = V[:, 1] < 3.4; o = shade(V, F, N, TALL); C = np.c_[o, 1.*((V[:, 1] > 12.4) & (hair(V.astype('f4')) < face(V.astype('f4')))), 1.*(np.linalg.norm(V-[0, 14.8, 1.62], axis=1) < .13), np.ones(len(V))]
        return dict(name=name, V=V/TALL, N=N, U=np.c_[1.*lot, robe(V.astype('f4'))*~lot], F=F, C=C)
    out = [figure('body', 5200, 1700, 6200, 2600, (7, 4)), figure('body_light', 2000, 700, 2200, 700, (4, 2))]               # the light one: a phone, while the palms fall and the figure is no longer what you look at
    for name, n in (('arm', 620), ('arm_light', 260), ('arm_least', 110)):
        v, f, n = mesh(arm, (-.09, -.07, -.09), (.11, 1.03, .09), .0042, n); out.append(dict(name=name, V=v, N=n, U=np.c_[v[:, 1].clip(0, 1), v[:, 0]*0], F=f, C=np.c_[shade(v, f, n, 1).clip(.35, 1), v[:, :1]*0, v[:, :1]*0, v[:, :1]*0+1]))
    print({p['name']: (len(p['V']), len(p['F']), p['V'].min(0).round(3).tolist(), p['V'].max(0).round(3).tolist()) for p in out}); pack(out, {'chest': [0, round(9.6/TALL, 4), round(-1.5/TALL, 4)], 'wrist': WRIST}, DST)
