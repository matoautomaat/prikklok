"""WOK WARS - the chef. Builds web/wok/assets/chef.glb with Blender as a Python module.

    python art/wok/chef.py [out.glb]

Everything is authored in glTF axes: X = the chef's left, Y = up, Z = the way they face.
Blender models, skins and exports the meshes and the rig; the clips are solved here (two-bone
IK on the rest pose of the exported rig) and appended to the GLB, so their lengths are exact.
"""
import bpy, json, math, os, struct, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'web', 'wok', 'assets', 'chef.glb')
TAU = 2 * math.pi
rng = np.random.default_rng(7)
A = lambda *p: np.array(p, float)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
def unit(v):
    v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1,0,0],[0,c,-s],[0,s,c]], 'y': [[c,0,s],[0,1,0],[-s,0,c]], 'z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def srgb(h):
    c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
MIR = A(-1, 1, 1)

# ------------------------------------------------------------------ rig (rest pose, A-pose arms)
SH = A(.132, .652, -.005); AD = unit(A(.76, -.65, .03)); UA, FA, HA = .150, .145, .105
EL = SH + AD * UA; WR = EL + AD * FA; HP = A(.085, .315, 0); KN = A(.088, .195, .012); AN = A(.09, .078, -.012)
BONES = [('hips', None, A(0,.33,0), A(0,.43,0)), ('spine', 'hips', A(0,.43,0), A(0,.55,0)), ('chest', 'spine', A(0,.55,0), A(0,.70,0)),
         ('neck', 'chest', A(0,.70,0), A(0,.775,0)), ('head', 'neck', A(0,.775,0), A(0,1.28,0)), ('hat', 'head', A(0,1.28,0), A(0,1.5,0))]
for s, m in (('l', A(1,1,1)), ('r', MIR)):
    BONES += [(f'shoulder_{s}', 'chest', A(.04,.665,0)*m, SH*m), (f'upperarm_{s}', f'shoulder_{s}', SH*m, EL*m), (f'forearm_{s}', f'upperarm_{s}', EL*m, WR*m),
              (f'hand_{s}', f'forearm_{s}', WR*m, (WR+AD*.06)*m), (f'fingers_{s}', f'hand_{s}', (WR+AD*.06)*m, (WR+AD*HA)*m),
              (f'thigh_{s}', 'hips', HP*m, KN*m), (f'shin_{s}', f'thigh_{s}', KN*m, AN*m), (f'foot_{s}', f'shin_{s}', AN*m, (AN+A(.004,-.03,.09))*m)]

# ------------------------------------------------------------------ mesh kit
class Part:
    """One exported object: vertices with colour and weights, faces with a material slot."""
    def __init__(s, name, mats, sharp=50):
        s.name, s.mats, s.sharp = name, mats if isinstance(mats, list) else [mats], sharp
        s.V, s.C, s.W, s.F, s.FM, s.M = [], [], [], [], [], {}
        s.n = 0
    def add(s, V, F, col=1., w='head', mat=0, ref=None, morphs=None):
        V = np.asarray(V, float); nv = len(V)
        F = [f for f in ([i for k, i in enumerate(f) if i != f[k-1]] for f in F) if len(f) > 2]
        # faces look outwards: by volume, or away from ref for open shells
        c = V.mean(0) if ref is None else np.asarray(ref, float); vol = 0
        for f in F:
            a = V[f[0]] - c
            for k in range(1, len(f)-1): vol += a @ np.cross(V[f[k]] - c, V[f[k+1]] - c)
        if vol < 0: F = [f[::-1] for f in F]
        col = col(V) if callable(col) else col
        col = np.asarray(col, float)
        if col.ndim == 0: col = np.full(3, float(col))
        C = np.broadcast_to(col, (nv, 3)) if col.ndim == 1 else col
        W = [w] * nv if isinstance(w, (str, dict)) else w(V)
        W = [{x: 1.} if isinstance(x, str) else x for x in W]
        for k in set(s.M) | set(morphs or {}):
            old = s.M.get(k, np.zeros((s.n, 3)))
            s.M[k] = np.vstack([old, (np.asarray(morphs[k], float) - V) if morphs and k in morphs else np.zeros((nv, 3))])
        s.V.append(V); s.C.append(np.array(C)); s.W += W
        s.F += [[i + s.n for i in f] for f in F]; s.FM += [mat] * len(F); s.n += nv
        return s

def loft(rings, cap0=True, cap1=True, closed=True):
    rings = [np.asarray(r, float) for r in rings]; n = len(rings[0]); V = np.vstack(rings); F = []
    for j in range(len(rings)-1):
        for i in range(n if closed else n-1):
            k = (i+1) % n; F.append([j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i])
    for on, j in ((cap0, 0), (cap1, len(rings)-1)):
        if on:
            V = np.vstack([V, rings[j].mean(0)]); c = len(V)-1
            F += [[c, j*n+(i+1) % n, j*n+i] if j == 0 else [c, j*n+i, j*n+(i+1) % n] for i in range(n)]
    return V, F
def ring(c, u, v, ru, rv, n, p=2., ph=0.):
    t = np.arange(n) * TAU / n + ph; q = lambda x: np.sign(x) * np.abs(x) ** (2 / p)
    return np.asarray(c, float) + np.outer(q(np.cos(t)) * ru, u) + np.outer(q(np.sin(t)) * rv, v)
def smooth_path(P, m):
    P = np.asarray(P, float); n = len(P); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); o = []
    for x in np.linspace(0, n-1, m):
        i = min(int(x), n-2); t = x - i; a, b, c, d = Q[i:i+4]
        o.append(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array(o)
def tube(P, r, n=8, up=(0, 0, 1), flat=1., cap0=True, cap1=True, p=2., round_=False):
    """Tube along P. r: number or per point; flat: thickness along 'up' relative to the width."""
    P = np.asarray(P, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)).copy()
    flat = np.broadcast_to(np.asarray(flat, float), (m,)); T = unit(np.gradient(P, axis=0)); R = []
    up = np.broadcast_to(np.asarray(up, float), (m, 3))
    if round_:  # half-round ends
        e0, e1 = P[0] - T[0]*r[0]*.45, P[-1] + T[-1]*r[-1]*.45
        P = np.vstack([e0, P, e1]); r = np.r_[r[0]*.55, r, r[-1]*.55]; T = np.vstack([T[0], T, T[-1]]); flat = np.r_[flat[0], flat, flat[-1]]; up = np.vstack([up[0], up, up[-1]])
    for i in range(len(P)):
        v = up[i] - T[i] * (up[i] @ T[i]); v = unit(v if np.linalg.norm(v) > 1e-4 else np.cross(T[i], [1, 0, .1])); u = np.cross(v, T[i])
        R.append(ring(P[i], u, v, r[i], r[i]*flat[i], n, p))
    return loft(R, cap0, cap1)
def ball(c, r, nu=10, nv=7, R=None):
    r = np.broadcast_to(np.asarray(r, float), (3,)); V = [[0, 1, 0]]
    for j in range(1, nv):
        a = math.pi * j / nv
        V += [[math.sin(a)*math.sin(TAU*i/nu), math.cos(a), math.sin(a)*math.cos(TAU*i/nu)] for i in range(nu)]
    V.append([0, -1, 0]); L = len(V)-1; F = [[0, 1+i, 1+(i+1) % nu] for i in range(nu)]
    for j in range(nv-2): F += [[1+j*nu+i, 1+(j+1)*nu+i, 1+(j+1)*nu+(i+1) % nu, 1+j*nu+(i+1) % nu] for i in range(nu)]
    F += [[L, 1+(nv-2)*nu+(i+1) % nu, 1+(nv-2)*nu+i] for i in range(nu)]
    V = np.array(V) * r
    return (V @ R.T if R is not None else V) + np.asarray(c, float), F
def lathe(prof, n=20, cap0=False, cap1=False, sx=1., sz=1., wob=None):
    """prof: (radius, y) from bottom/inside to top/outside."""
    t = np.arange(n) * TAU / n; R = []
    for k, (r, y) in enumerate(prof):
        rr = r * (wob(t, k) if wob else 1.); R.append(np.c_[np.sin(t)*rr*sx, np.full(n, y), np.cos(t)*rr*sz])
    return loft(R, cap0, cap1)
def place(VF, R=np.eye(3), t=(0, 0, 0)): return VF[0] @ R.T + np.asarray(t, float), VF[1]
def mirror(VF): return VF[0] * MIR, [f[::-1] for f in VF[1]]

# ------------------------------------------------------------------ the head, as a function of the direction
HC = A(0, 1.052, 0)
def head_pt(az, el, off=0., morph=None, bun=0.):
    """Point on the head (az 0 = front, + = left; el up), pushed out by off. Every face part and every hat uses it."""
    az, el, off = np.broadcast_arrays(*[np.asarray(x, float) for x in (az, el, off)])
    d = np.stack([np.sin(az)*np.cos(el), np.sin(el), np.cos(az)*np.cos(el)], -1)
    p = 2.3; q = d / (np.abs(d) ** p).sum(-1, keepdims=True) ** (1/p)
    x, y, z = q[..., 0]*.335, q[..., 1]*.292, q[..., 2]*.292
    x = x * (1 + .075*np.exp(-((y+.10)/.11)**2) - .07*sm(.05, .28, y))          # wide, low cheeks; a narrower crown
    front = sm(-.05, .2, z)
    z = z + .018*np.exp(-((np.abs(x)-.15)/.09)**2 - ((y+.105)/.08)**2)*front    # cheeks
    z = z + .02*sm(.0, -.2, z)*np.exp(-((y-.03)/.2)**2)*-1                       # back of the skull
    y = y + .02*sm(-.18, -.29, y)                                                # flat under the chin
    if morph == 'happy':
        k = np.exp(-((np.abs(x)-.165)/.075)**2 - ((y+.075)/.07)**2)*front; z = z + .022*k; y = y + .018*k; x = x*(1+.03*k)
    if morph == 'wow':
        k = sm(-.03, -.25, y)*front; y = y - .035*k; x = x*(1-.05*sm(.02, -.2, y)*front)
    if morph == 'angry':
        k = np.exp(-((np.abs(x)-.19)/.08)**2 - ((y+.13)/.07)**2)*front; z = z + .016*k; x = x*(1+.05*k)
    if bun is not None and np.any(bun):
        pass
    P = np.stack([x, y, z], -1); N = unit(P / A(.112, .085, .085))
    return P + N * off[..., None] + HC
def face(a, b, off=0., morph=None):   # a, b: metres over the face from its middle
    return head_pt(np.asarray(a)/.305, np.asarray(b)/.292, off, morph)
rad = math.radians

def build_head():
    P = Part('head', 'skin'); NU, NV = 26, 16
    az = np.arange(NU)*TAU/NU
    def grid(m=None):
        V = [head_pt(0, math.pi/2, 0, m)]
        for j in range(1, NV): V += list(head_pt(az, math.pi/2 - math.pi*j/NV, 0, m))
        return np.array(V + [head_pt(0, -math.pi/2, 0, m)])
    V = grid(); L = len(V)-1; F = [[0, 1+i, 1+(i+1) % NU] for i in range(NU)]
    for j in range(NV-2): F += [[1+j*NU+i, 1+(j+1)*NU+i, 1+(j+1)*NU+(i+1) % NU, 1+j*NU+(i+1) % NU] for i in range(NU)]
    F += [[L, 1+(NV-2)*NU+(i+1) % NU, 1+(NV-2)*NU+i] for i in range(NU)]
    def blush(V):
        q = V - HC; k = np.exp(-(((np.abs(q[:, 0])-.205)/.062)**2 + ((q[:, 1]+.098)/.045)**2))*sm(.05, .15, q[:, 2])
        return 1 - k[:, None]*A(.0, .30, .30)
    P.add(V, F, blush, morphs={m: grid(m) for m in ('happy', 'wow', 'angry')})
    c = face(0, -.052, .006)                                                      # button nose
    nm = {m: ball(face(0, -.052, .006, m) + (A(0, .006, 0) if m == 'happy' else 0), (.036, .028, .030), 10, 7)[0] for m in ('happy', 'wow', 'angry')}
    P.add(*ball(c, (.036, .028, .030), 10, 7), A(1, .90, .88), morphs=nm)
    for s in (1, -1):                                                             # ears: a rim around a hollow
        e = ear(); e = e if s == 1 else mirror(e); q = np.abs(e[0] - A(s*.352, 1.03, -.012))
        P.add(*e, lambda V: np.where((np.arange(len(V)) >= 24)[:, None], A(.80, .62, .58), A(1, .95, .94)))
    return P
def ear():
    R = rot('y', 22); c = A(.342, 1.03, -.018); n = 8; O = []
    for x, r in ((-.03, .046), (.008, .056), (.026, .052), (.028, .038), (.014, .026)):
        t = np.arange(n)*TAU/n; O.append(np.c_[np.full(n, x), np.sin(t)*r*1.12, np.cos(t)*r*.86] @ R.T + c)
    return loft(O, True, True)

def build_bao():
    """The mascot: the same face on a steamed bun, pleats turning up into a pinched knot, a leaf sprout on top."""
    P = Part('head_bao', 'bao'); NU, NV = 36, 18; az = np.arange(NU)*TAU/NU
    def grid(m=None):
        V = []
        for j in range(NV+1):
            el = math.pi/2 - math.pi*j/NV; p = head_pt(az, np.full(NU, el), 0, m) - HC; t = sm(.10, .285, p[:, 1])
            r = np.hypot(p[:, 0], p[:, 2]); up = sm(rad(20), rad(88), el)
            fold = np.cos(12*(az + 1.25*up))                                       # 12 pleats, twisting
            k = up*(1-sm(rad(80), rad(90), el)); s = 1 + .10*k*fold + .015*up
            p[:, 0] *= s; p[:, 2] *= s; p[:, 1] += .055*sm(rad(48), rad(82), el) + .012*k*fold - .02*sm(rad(80), rad(90), el)
            V.append(p + HC)
        return np.vstack(V)
    V = grid(); F = []
    for j in range(NV):
        for i in range(NU):
            k = (i+1) % NU; F.append([j*NU+i, (j+1)*NU+i, (j+1)*NU+k, j*NU+k])
    def col(V):
        q = V - HC; k = np.exp(-(((np.abs(q[:, 0])-.205)/.066)**2 + ((q[:, 1]+.098)/.05)**2))*sm(.05, .15, q[:, 2])
        el = np.repeat(math.pi/2 - math.pi*np.arange(NV+1)/NV, NU); a = np.tile(az, NV+1); up = sm(rad(20), rad(88), el)
        g = 1 - .22*up*(1-sm(rad(84), rad(90), el))*(.5-.5*np.cos(12*(a+1.25*up)))
        return g[:, None]*(1 - k[:, None]*A(.0, .42, .40))
    P.add(V, F, col, morphs={m: grid(m) for m in ('happy', 'wow', 'angry')})
    top = HC + A(0, .335, 0)
    P.add(*ball(top + A(0, .0, 0), (.052, .034, .052), 12, 6), .96)                # the pinched knot
    g, g2 = srgb('#5fae3a'), srgb('#86cf52')
    P.add(*tube(smooth_path([top, top+A(.004, .045, 0), top+A(-.004, .085, .004)], 4), [.011, .009, .008, .007], 6), g, 'hat')
    for s, L in ((1, .105), (-1, .085)):
        p = smooth_path([top+A(0, .078, 0), top+A(s*L*.45, .125, .012), top+A(s*L, .118, .02)], 6)
        P.add(*tube(p, [.006, .026, .036, .034, .022, .004], 6, (0, 1, 0), .28), g2 if s > 0 else g, 'hat')
    return P

# ------------------------------------------------------------------ face parts: positions as functions of the expression
EYE = (.112, -.014); EW, EH = .060, .077
FM = ('blink', 'happy', 'wow', 'angry', 'dizzy', 'sad')                                # sad is an extra, for the sad clip
def eye_map(u, v, kind, m, s):
    """(u, v) in eye units (u + = outwards) to the expression m. Returns u, v, depth."""
    u, v = np.asarray(u, float), np.asarray(v, float); hide = np.full(u.shape, -.02); r = np.hypot(u, v)
    if m == 'blink':
        if kind == 'lash': return u*1.05, -.34 + .26*u*u + (r > 1.001)*v*.085, np.full(u.shape, .006)
        return u*.9, -.34 + .26*u*u + v*.02, hide
    if m == 'happy':
        if kind == 'lash': return u*1.12, .22 - .62*u*u + (r > 1.001)*v*.12, np.full(u.shape, .007)
        return u*.9, .1 - .5*u*u + v*.02, hide
    if m == 'wow':
        k = 1.17 if kind in ('lash', 'white') else .80
        return u*k, v*k + (.0 if k > 1 else .02), None
    if m == 'angry':
        lid = .20 + .34*u; over = kind == 'lash'
        return u*1.04, np.where(v > lid, lid + (over & (r > 1.001))*.10*np.clip(v, 0, 1), v*.94), None
    if m == 'sad':
        lid = .42 - .30*u; over = kind == 'lash'
        return u, np.where(v > lid, lid + (over & (r > 1.001))*.09*np.clip(v, 0, 1), v*.92 - .03), None
    if m == 'dizzy':
        if kind == 'lash':
            a = np.arctan2(v, u); k = np.where(r > 1.001, .17 + .78*np.abs(np.sin(2*a))**5, .02)
            return np.cos(a)*k*1.1, np.sin(a)*k*.95, np.full(u.shape, .008)
        return u*.1, v*.1, hide
    return u, v, None
def build_eyes():
    P = Part('eyes', 'eyes', 180); N = 20; t = np.arange(N)*TAU/N
    dark, iris, white = srgb('#17100e'), srgb('#6b3a1c'), srgb('#fffdf8')
    def put(U, Vv, D, F, kind, col, s):
        def at(m=None):
            u, v, d = eye_map(U, Vv, kind, m, s); d = D if d is None else d
            return face(s*(EYE[0] + u*EW), EYE[1] + v*EH, d, m if m in ('happy', 'wow', 'angry') else None)
        P.add(at(), F, col, 'head', ref=HC, morphs={m: at(m) for m in FM})
    def disc(rs, cu=0., cv=0., ku=1., kv=1., n=N):
        a = np.arange(n)*TAU/n; U, W, F = [cu], [cv], [[0, 1+i, 1+(i+1) % n] for i in range(n)]
        for j, r in enumerate(rs):
            U += list(cu + r*ku*np.cos(a)); W += list(cv + r*kv*np.sin(a))
            if j: F += [[1+(j-1)*n+i, 1+j*n+i, 1+j*n+(i+1) % n, 1+(j-1)*n+(i+1) % n] for i in range(n)]
        return np.array(U), np.array(W), F
    dome = lambda u, v: .004 + .017*np.sqrt(np.clip(1 - .96*(u*u + v*v), 0, 1))
    for s in (1, -1):
        U, W, F = disc((.6, 1.)); put(U, W, dome(U, W), F, 'white', white, s)
        cu, cv = -.045, .035
        U, W, F = disc((.45, .78, 1.), cu, cv, .855, .955)
        r = np.hypot((U-cu)/.855, (W-cv)/.955); low = sm(.15, -.75, W)
        C = dark + (iris-dark)*(low*np.where((r > .6) & (r < .9), 1, .0))[:, None]
        put(U, W, dome(U, W)+.0022, F, 'iris', C, s)
        for hu, hv, hr in ((.16*s-.02, .42, .25), (-.24*s-.06, -.38, .115)):                # window light, the same side on both eyes
            U, W, F = disc((1.,), hu, hv, hr*1.12, hr, 10); put(U, W, dome(U, W)+.0046, F, 'shine', white, s)
        a = t; top = sm(-.35, .6, np.sin(a)); o = 1.03 + .13*top*(1 + .5*sm(.1, .9, np.cos(a)))   # lid line, heavier outside
        U = np.r_[np.cos(a), o*np.cos(a)]; W = np.r_[np.sin(a), o*np.sin(a)]
        k = 1 - .13*top; U[:N] *= k; W[:N] *= k; put(U, W, np.r_[.0062 + .010*top, .0050 + .003*top], [[i, N+i, N+(i+1) % N, (i+1) % N] for i in range(N)], 'lash', dark, s)
    return P
def build_brows():
    P = Part('brows', 'brows', 180); x = np.linspace(0, 1, 6)
    def shape(m, s):
        a, b = .058 + .108*x, .113 + .017*np.sin(x*math.pi) - .016*x; k = np.ones(6)
        if m == 'happy': b = b + .020 + .010*np.sin(x*math.pi)
        if m == 'wow': b = b + .040 + .014*np.sin(x*math.pi)
        if m == 'angry': a = a - .016; b = .056 + .062*x - .010*np.sin(x*math.pi); k = k*1.18
        if m == 'dizzy': b = b + (.034 - .05*x if s > 0 else -.018 + .045*x)
        if m == 'blink': b = b - .006
        if m == 'sad': b = .134 - .046*x**1.3 + .006*np.sin(x*math.pi)
        w = .0150*k*np.array([.72, 1.08, 1.12, 1.0, .75, .38])
        p = face(s*a, b, .008, m if m in ('happy', 'wow', 'angry') else None); up = unit(p - HC)
        return tube(p, w, 6, up, .62, round_=True)
    for s in (1, -1):
        V, F = shape(None, s); P.add(V, F, 1., morphs={m: shape(m, s)[0] for m in FM})
    return P
def build_mouth():
    """A grid between an upper and a lower lip curve: teeth, the dark, the tongue, and a lip line around it."""
    P = Part('mouth', 'mouth', 180); NX = 15; x = np.linspace(-1, 1, NX); B = -.127
    def curves(m):
        w, up, lo = .064, .019*x**2, None
        dep = .036*np.clip(1-np.abs(x)**2.3, 0, 1)**.62; teeth, tongue = .0, .38
        if m == 'happy': w, up, dep, teeth, tongue = .092, .022*x**2 + .008, .073*np.clip(1-np.abs(x)**2.6, 0, 1)**.6, .24, .36
        if m == 'wow': w, up, dep, teeth, tongue = .040, .034*np.sqrt(np.clip(1-x**2, 0, 1)) - .016, .088*np.sqrt(np.clip(1-x**2, 0, 1)), 0., .28
        if m == 'angry': w, up, dep, teeth, tongue = .058, -.022*x**2 + .010, .024*np.clip(1-x**4, 0, 1), .92, .0
        if m == 'sad': w, up, dep, teeth, tongue = .046, -.024*x**2 + .002, .008*np.clip(1-x**2, 0, 1) + .001, 0., 0.
        if m == 'dizzy': w, up, dep, teeth, tongue = .066, .010*np.sin(x*6.6), .012*np.clip(1-x**4, 0, 1)+.002, 0., 0.
        return x*w, up + B - (.018 if m == 'wow' else 0), dep, teeth, tongue
    dk, tg, wh, ln = srgb('#4a0f12'), srgb('#e8687a'), srgb('#fffaf0'), srgb('#3a0d0d')
    def rows(m):
        a, u, d, te, to = curves(m); hump = to*(1-.35*x**2)
        lo = u - d; return a, [u, u - d*te, u - d*te, lo + d*hump, lo + d*hump, lo]
    fm = lambda m: m if m in ('happy', 'wow', 'angry') else None
    for i0, col, off in ((0, wh, .0042), (2, dk, .0034), (4, tg, .0042)):
        def at(m=None): a, r = rows(m); return np.vstack([face(a, r[i0], off, fm(m)), face(a, r[i0+1], off, fm(m))])
        F = [[i, i+1, NX+i+1, NX+i] for i in range(NX-1)]
        P.add(at(), F, col, ref=HC, morphs={m: at(m) for m in FM})
    def lip(m=None):                                                                # soft dark line around the opening
        a, r = rows(m); L = np.r_[a, a[::-1][1:-1]]; H = np.r_[r[0], r[5][::-1][1:-1]]
        c = A(0, 0) + [L.mean(), H.mean()]; q = np.c_[L, H]; n = len(q)
        tn = np.roll(q, -1, 0) - np.roll(q, 1, 0); nn = unit(np.c_[-tn[:, 1], tn[:, 0]]); nn *= np.sign((nn*(q-c)).sum(1).sum() or 1)
        o = q + nn*(.0052 if m != 'angry' else .006); return np.vstack([face(q[:, 0], q[:, 1], .0056, fm(m)), face(o[:, 0], o[:, 1], .0022, fm(m))])
    n = 2*NX-2; P.add(lip(), [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)], ln, ref=HC, morphs={m: lip(m) for m in FM})
    return P

# ------------------------------------------------------------------ body and clothes
TY = np.array([.262, .30, .35, .41, .47, .53, .59, .64, .68, .712, .735])
TX = np.array([.205, .217, .226, .226, .213, .195, .178, .163, .143, .115, .094])
TF = np.array([.180, .196, .212, .216, .203, .183, .164, .146, .125, .104, .090])
TB = np.array([.176, .184, .184, .174, .162, .152, .145, .136, .121, .100, .088])
def torso(az, y, off=0.):
    az, y, off = np.broadcast_arrays(*[np.asarray(q, float) for q in (az, y, off)])
    rx, f, b = (np.interp(y, TY, t) for t in (TX, TF, TB)); c, s = np.cos(az), np.sin(az); rz = np.where(c > 0, f, b); p = 2.25
    k = 1/(np.abs(s)**p + np.abs(c)**p)**(1/p); return np.stack([s*k*(rx+off), y, c*k*(rz+off)], -1)
def w_torso(V):
    o = []
    for x, y, z in V:
        sp, ch = float(sm(.36, .50, y)), float(sm(.50, .62, y)); w = {'hips': 1-sp, 'spine': sp*(1-ch), 'chest': sp*ch}
        k = float(sm(.60, .68, y)*sm(.05, .13, abs(x)))*.45*w['chest']
        if k > .02: w['chest'] -= k; w['shoulder_'+('l' if x > 0 else 'r')] = k
        o.append(w)
    return o
def w_arm(s, extra=0.):
    m = A(s, 1, 1); n = 'l' if s > 0 else 'r'
    def f(V):
        o = []
        for p in V*m:
            t = (p-SH) @ AD; sh = 1-float(sm(-.05, .035, t)); el = float(sm(UA-.045, UA+.045, t)); ha = float(sm(UA+FA-.012, UA+FA+.018, t)); fi = float(sm(.04, .085, t-UA-FA))
            u = (1-sh)*(1-el); fo = (1-sh)*el
            o.append({f'shoulder_{n}': sh, f'upperarm_{n}': u, f'forearm_{n}': fo*(1-ha), f'hand_{n}': fo*ha*(1-fi), f'fingers_{n}': fo*ha*fi})
        return o
    return f
def w_leg(s):
    m = A(s, 1, 1); n = 'l' if s > 0 else 'r'
    def f(V):
        o = []
        for x, y, z in V*m:
            t = 1-float(sm(.25, .335, y)); k = 1-float(sm(.155, .235, y)); o.append({'hips': 1-t, f'thigh_{n}': t*(1-k), f'shin_{n}': t*k})
        return o
    return f

def build_body():
    P = Part('body', 'skin')
    P.add(*loft([ring((0, y, 0), (1, 0, 0), (0, 0, 1), r, r, 10) for y, r in ((.69, .066), (.74, .066), (.80, .075))], False, False), .8, lambda V: [{'neck': 1.} if y > .72 else {'chest': .5, 'neck': .5} for _, y, _ in V], ref=A(0, .74, 0))
    side = unit(np.cross(AD, [0, 0, 1])); fw = np.cross(side, AD)
    for s in (1, -1):
        rings = []                                                                 # a mitten: the cross-section is a rounded box
        for t, wd, th, bend in ((-.035, .037, .035, 0), (.0, .040, .036, 0), (.025, .054, .040, 0), (.050, .062, .043, .001), (.070, .063, .042, .006), (.092, .057, .038, .014), (.110, .043, .030, .022), (.121, .022, .016, .027)):
            rings.append(ring(WR + AD*t + side*bend, fw, side, wd, th, 11, 2.5))
        V, F = loft(rings); V = WR + (V-WR)*1.1; tp = [WR+(q-WR)*1.1 for q in (WR+AD*.018+fw*.035, WR+AD*.040+fw*.068, WR+AD*.066+fw*.084, WR+AD*.088+fw*.086)]
        T = tube(smooth_path(tp, 5), [.029, .029, .028, .025, .018], 8, side, round_=True)
        g = lambda V: np.where((np.abs((V*A(s, 1, 1)-WR) @ side) < 9)[:, None], 1., 1.)*np.ones(3)
        P.add(*((V, F) if s > 0 else mirror((V, F))), g, w_arm(s))
        P.add(*(T if s > 0 else mirror(T)), 1., {'hand_'+('l' if s > 0 else 'r'): 1.})
    return P

def build_jacket():
    P = Part('jacket', 'jacket'); n = 22; az = np.arange(n)*TAU/n
    ys = [.262, .31, .40, .48, .56, .63, .685, .718, .735]
    R = [torso(az, .30, -.03)] + [torso(az, .262, -.008)] + [torso(az, y) for y in ys]
    P.add(*loft(R, False, False), 1., w_torso, ref=A(0, .5, 0))
    # stand-up collar, open at the front
    m = 13; g = np.linspace(rad(17), TAU-rad(17), m); O = []
    for r, y in ((.088, .715), (.106, .722), (.112, .752), (.110, .775), (.099, .776), (.096, .74)):
        O.append(np.c_[np.sin(g)*r, y - .016*np.cos(g)*(y-.71)/.06, np.cos(g)*r*.94])
    V, F = loft([np.array(q) for q in np.array(O).transpose(1, 0, 2)], True, True); P.add(V, F, .97, 'chest')
    # the double-breasted front: a panel with its own edge, lapping over to the chef's right
    ys = np.array([.27, .34, .41, .48, .55, .62, .672, .705]); a0 = -np.interp(ys, [.27, .6, .705], [.42, .46, .30]); a1 = np.interp(ys, [.27, .6, .705], [.42, .46, .30])
    G = [np.vstack([torso(np.linspace(l, r, 7), y, .010), torso(r+.012, y, .001)[None], torso(l-.012, y, .001)[None]]) for y, l, r in zip(ys, a0, a1)]
    P.add(*loft(G), 1., w_torso)
    for s in (1, -1):                                                              # set-in sleeves with a turned-back cuff
        side = unit(np.cross(AD, [0, 0, 1])); fw = np.cross(side, AD); L = UA+FA
        prof = [(-.055, .052), (-.02, .070), (.02, .073), (.07, .068), (UA-.025, .062), (UA+.025, .061), (L-.075, .060), (L-.068, .071), (L-.012, .075), (L-.006, .070), (L-.016, .050)]
        V, F = loft([ring(SH + AD*t, fw, side, r, r*.97, 11) for t, r in prof], True, False)
        P.add(*((V, F) if s > 0 else mirror((V, F))), 1., w_arm(s))
    return P
def build_buttons():
    """Knotted buttons: a silk ball with a flat loop on each side."""
    P = Part('buttons', 'buttons')
    for y in (.660, .594, .528):
        for s in (1, -1):
            a = s*np.interp(y, [.48, .6, .67], [.33, .33, .30]); c = torso(a, y, .017); out = unit(torso(a, y, .03)-torso(a, y, 0)); w = w_torso([torso(a, y)])[0]; tx = unit(np.cross([0, 1, 0], out))
            P.add(*ball(c + out*.004, (.0165, .0165, .013), 6, 4), 1., w)
            P.add(*tube([torso(a-.20, y, .012), torso(a-.12, y, .0145), torso(a, y, .0145), torso(a+.12, y, .0145), torso(a+.20, y, .012)], [.004, .0100, .0062, .0100, .004], 5, out, .6), .85, w)
    return P
def build_scarf():
    P = Part('scarf', 'scarf'); n = 18; t = np.arange(n)*TAU/n
    C = np.c_[np.sin(t)*.126, .742 - .020*np.cos(t) + .004*np.sin(3*t), np.cos(t)*.122 + .006]; r = .0285 + .004*np.sin(5*t+.6) + .003*np.sin(8*t); O = []
    for i in range(n):
        o = unit(A(math.sin(t[i]), 0, math.cos(t[i]))); O.append(ring(C[i], o, A(0, 1, 0), r[i]*.95, r[i], 7, 2.2, .3))
    V, F = loft(O + [O[0]], False, False); P.add(V, F, 1., 'chest')
    P.add(*ball((0, .712, .152), (.030, .025, .024), 8, 6), .95, 'chest')
    for s, L, y in ((1, .115, .60), (-1, .10, .615)):                                # the two tails
        a = torso(s*.12, .69, .022); b = torso(s*.26, .655, .026); c = torso(s*.36, y, .022)
        P.add(*tube(smooth_path([A(0, .708, .158), a, b, c], 5), [.012, .024, .032, .032, .010], 6, unit(b*A(1, 0, 1)), .34), .97, 'chest')
    back = [torso(math.pi + q, .70, .016) for q in (-.55, -.28, 0, .28, .55)]        # the triangle at the back
    top = [torso(math.pi + q, .722, .026) for q in (-.75, -.4, 0, .4, .75)]; tip = [torso(math.pi + q*.12, .615, .013) for q in (-.55, -.28, 0, .28, .55)]
    fr = [np.vstack([a, (np.array(a)*A(.93, 1, .93))[::-1]]) for a in (top, back, tip)]; P.add(*loft(fr), .97, 'chest')
    return P
def w_apron(V):
    o = []
    for (x, y, z), w in zip(V, w_torso(V)):
        k = .62*(1-float(sm(.20, .36, y))); l = float(sm(-.09, .09, x))
        w = {b: v*(1-k) for b, v in w.items()}; w['thigh_l'] = k*l; w['thigh_r'] = k*(1-l); o.append(w)
    return o
def build_apron():
    P = Part('apron', 'apron'); m = 11; G = []
    ys = [.468, .41, .35, .28, .225, .180]
    for k, y in enumerate(ys):
        hang = max(0, .30-y); wd = np.interp(y, [.18, .30, .468], [1.02, 1.16, 1.12]); a = np.linspace(-wd, wd, m)
        p = torso(a, np.maximum(y, .30), .017 + hang*.02); p[:, 1] = y + (.018*np.cos(a*1.3)-.018 if y < .2 else 0)
        ripple = .009*np.sin(a*7.5+.6)*sm(.36, .19, y); o = unit(p*A(1, 0, 1)); p = p + o*ripple[:, None]
        G.append(np.vstack([p, (p - o*.009)[::-1]]))
    P.add(*loft(G), lambda V: 1 - .16*sm(.30, .19, V[:, 1])[:, None]*np.ones(3)*(np.sin(np.arctan2(V[:, 0], V[:, 2])*7.5+.6) < -.2)[:, None], w_apron)
    n = 20; az = np.arange(n)*TAU/n                                                  # the band, and a bow at the back
    P.add(*loft([torso(az, y, o) for y, o in ((.446, .004), (.448, .022), (.468, .026), (.488, .021), (.490, .003))], False, False), .92, w_torso, ref=A(0, .47, 0))
    pk = [np.vstack([torso(np.linspace(-.34, .34, 5), y, .031), torso(np.linspace(.34, -.34, 3), y, .016)]) for y in (.425, .412, .315)]
    P.add(*loft(pk), lambda V: np.where(V[:, 1:2] > .40, .72, .94)*np.ones(3), w_apron)     # pocket
    b = torso(math.pi, .468, .03); w = w_torso([b])[0]
    P.add(*ball(b, (.021, .019, .017), 8, 6), .9, w)
    for s in (1, -1):
        P.add(*tube(smooth_path([b, b+A(s*.045, .030, -.018), b+A(s*.088, .012, -.018), b+A(s*.066, -.022, -.014), b+A(s*.01, -.004, -.004)], 7), .0135, 5, (0, 0, 1), .8), .95, w)
        P.add(*tube(smooth_path([b, b+A(s*.028, -.06, -.016), b+A(s*.05, -.125, -.012)], 4), [.010, .016, .018, .017], 5, (0, 0, 1), .35), .95, w)
    return P
def build_pants():
    P = Part('pants', 'pants')
    for s in (1, -1):
        c = lambda y: A(np.interp(y, [.08, .2, .36], [.090, .090, .078]), y, np.interp(y, [.08, .2, .36], [-.008, .010, .0]))
        prof = [(.375, .110), (.33, .112), (.28, .105), (.225, .099), (.165, .094), (.118, .090), (.114, .099), (.076, .101), (.071, .094), (.085, .070)]
        V, F = loft([ring(c(y), (1, 0, 0), (0, 0, 1), r*.94, r, 12) for y, r in prof], True, False)
        P.add(V*A(s, 1, 1), F if s > 0 else [f[::-1] for f in F], 1., w_leg(s))
    return P
def build_shoes():
    P = Part('shoes', 'shoes', 40); n = 15; t = np.arange(n)*TAU/n
    def foot(k, dy=0.):                                                              # footprint: narrow heel, big round toe
        z = np.cos(t); x = np.sin(t); wd = np.interp(z, [-1, -.4, .35, 1], [.050, .053, .070, .064])
        k = k*1.13; return np.c_[np.sign(x)*np.abs(x)**.86*wd*k, np.full(n, dy), np.sign(z)*np.abs(z)**.9*(np.where(z > 0, .128, .086))*k]
    for s in (1, -1):
        w = {'foot_'+('l' if s > 0 else 'r'): 1.}; R = rot('y', 7); o = A(.099, 0, .014)
        pl = lambda V: (V @ R.T + o)*A(s, 1, 1)
        S = [foot(.93), foot(1.03, .014), foot(1.0, .036)]
        S[0][:, 1] += .010*sm(.05, .13, S[0][:, 2]); S[1][:, 1] += .006*sm(.05, .13, S[1][:, 2])
        V, F = loft(S, True, True); P.add(pl(V), F, .42, w)                              # chunky sole
        U = []
        for q in np.linspace(0, 1, 5):
            a = q*math.pi/2*.93; f = foot(.965*math.cos(a)**.8); hgt = 1.12*np.interp(f[:, 2]/max(math.cos(a)**.8, .2), [-.086, -.02, .05, .10, .13], [.066, .072, .072, .066, .055])
            f[:, 1] = .034 + hgt*math.sin(a); U.append(f)
        V, F = loft(U, False, True); P.add(pl(V), F, 1., w)
        V, F = tube([A(math.sin(q)*.071, .052+.036*math.cos(q*1.0)**2, .032+.012*math.cos(q)) for q in np.linspace(-1.45, 1.45, 7)], .0085, 5, (0, 0, 1), 1.4)
        P.add(pl(V), F, .72, w)                                                          # strap
    return P

# ------------------------------------------------------------------ hair: shells and locks that hug the skull
def cap(edge, off, nu=26, nv=5, col=1., drop=-.012):
    az = np.arange(nu)*TAU/nu; e = np.array([edge(((a+math.pi) % TAU)-math.pi) for a in az]); R = []
    for j in range(nv+1):
        t = j/nv; q = .04 + .96*t; el = math.pi/2 - q*(math.pi/2 - e); R.append(head_pt(az, el, off(az, t)))
    R.append(head_pt(az, e, drop)); return loft(R, True, False)
def lock(pts, w, th, n=6, m=6, off=.02, flat=.5):
    n, m = min(n, 6), min(m, 5)
    """A lock of hair along (az, el[, lift]) in degrees."""
    q = smooth_path([(p[0], p[1], p[2] if len(p) > 2 else 0.) for p in pts], m); P = head_pt(np.radians(q[:, 0]), np.radians(q[:, 1]), off + q[:, 2])
    pr = np.interp(np.linspace(0, 1, m), [0, .3, .65, 1], [.75, 1, .85, .10]); return tube(P, pr*w, n, unit(P-HC), flat)
HE = lambda f, s, b: (lambda a: rad(np.interp(abs(math.degrees(a)), [0, 38, 62, 80, 100, 128, 180], [f, f-2, (f+s)/2+6, s, s-2, (s+b)/2-4, b])))
def ridges(n, a, base, tw=.0, thin=.35): return lambda az, t: base*(1-(1-thin)*sm(.75, 1, t)) + 1.45*a*np.abs(np.cos(az*6.5))*sm(.05, .4, t)*(1-.4*sm(.85, 1, t))
hgrey = lambda V: 1 - .0*V

def build_hair():
    out = []
    P = Part('hair_short', 'hair', 75); P.add(*cap(HE(40, 4, -40), ridges(18, .008, .022, .5)), 1., 'head')
    for a, b, c, w in ((14, 60, 30, .040), (-4, 56, 27, .042), (-22, 52, 25, .042), (-40, 47, 21, .038), (-58, 40, 14, .034)):   # swept fringe
        P.add(*lock([(a+26, b+8), (a+14, b-6, .006), (a-2, b-20, .008), (a-14, c, .004)], w, 0, off=.018), 1., 'head')
    P.add(*lock([(34, 62), (46, 48, .006), (56, 34, .006), (60, 21)], .036, 0), 1., 'head')
    for s in (1, -1): P.add(*lock([(s*76, 30), (s*77, 12), (s*76, -8), (s*74, -20)], .024, 0, 6, 5, .010), 1., 'head')
    for a in (180, 154, -154, 128, -128): P.add(*lock([(a-3, 12), (a, -10, .004), (a+3, -30, .006), (a+6, -49, .004)], .058, 0, 6, 5, .012, .34), 1., 'head')
    out.append(P)

    P = Part('hair_long', 'hair', 75); P.add(*cap(HE(41, 6, 4), ridges(16, .010, .024, .2, .95), drop=.004), 1., 'head')
    for s in (1, -1):                                                              # a curtain fringe and a bob that swings out
        P.add(*lock([(s*2, 74), (s*16, 56, .008), (s*38, 40, .010), (s*60, 20, .006), (s*70, 4)], .046, 0, 7, 8), 1., 'head')
        P.add(*lock([(s*1, 70), (s*7, 52, .006), (s*20, 36, .006), (s*34, 27)], .034, 0, 7, 6), 1., 'head')
    m = 19; q = np.linspace(rad(100), rad(260), m); st = .5 + .5*np.cos(np.arange(m)*math.pi); edge = np.abs(np.linspace(-1, 1, m)); G = []   # the bob: one sheet, curling in at the tips
    for y, r, k in ((1.16, .008, 1.), (1.05, .024, 1.02), (.94, None, .975), (.85, None, 1.03), (.785, None, 1.07), (.755, None, 1.0)):
        if r: p = head_pt(q, np.arcsin(np.clip((y-HC[1])/.292, -1, 1)), r + .014*st)
        else: p = np.c_[np.sin(q)*.372*k, y - .012*(1-st)*(y < .8) + .035*edge**2*sm(.95, .75, y), np.cos(q)*.338*k]*np.c_[1+.05*st, np.ones(m), 1+.05*st]
        c = A(0, 1, 0)*p; G.append(np.vstack([p, (c + (p-c)*(.90 if y < .8 else .87))[::-1]]))
    P.add(*loft(G), 1., 'head')
    out.append(P)

    P = Part('hair_bun', 'hair', 75); P.add(*cap(HE(38, 6, -32), ridges(22, .006, .020, 0)), 1., 'head')
    c = head_pt(math.pi, rad(6), .070); V, F = ball((0, 0, 0), 1, 14, 8); a = np.arctan2(V[:, 0], V[:, 2]); k = 1 + .07*np.cos(6*(a+1.1*V[:, 1]))*(1-V[:, 1]**2)
    P.add(V*k[:, None]*A(.098, .088, .098) @ rot('x', -82).T + c, F, 1., 'head')
    P.add(*place(lathe([(.05, -.01), (.068, -.008), (.074, .004), (.066, .016), (.05, .016)], 14), rot('x', -84), head_pt(math.pi, rad(6), .012)), .6, 'head')
    for s in (1, -1):
        P.add(*lock([(s*30, 52), (s*52, 34, .006), (s*68, 12, .006), (s*70, -12, .004), (s*66, -30)], .020, 0, 6, 7, .014), 1., 'head')
    P.add(*lock([(8, 58), (0, 44, .004), (-14, 32, .006), (-32, 27)], .030, 0, 6, 6), 1., 'head')
    out.append(P)

    P = Part('hair_spiky', 'hair', 75); P.add(*cap(HE(42, 6, -30), ridges(14, .006, .020, 0), 20), 1., 'head')
    def spike(az, el, L, w, lean=(0, 0, 0), m=3):
        p = head_pt(rad(az), rad(el), .006); d = unit(unit(p-HC)*A(1, .55, 1) + A(*lean)); q = smooth_path([p-d*.01, p+d*L*.5+A(0, .010, 0), p+d*L+A(0, .034, 0)], m)
        return tube(q, np.interp(np.linspace(0, 1, m), [0, .4, 1], [1, .8, .06])*w, 5, unit(p-HC), .62)
    for a, l in ((-44, -.5), (-24, -.3), (-4, .12), (16, .3), (36, .5)): P.add(*lock([(a*.8, 66), (a, 50, .010), (a+l*14, 38, .026), (a+l*26, 29, .040)], .036, 0, 6, 5, .014), 1., 'head')
    for s in (1, -1):
        for a, e, L, h in ((70, 44, 20, .034), (126, 46, 22, .034), (92, 20, 22, .036), (128, 20, 22, .040), (162, 20, 22, .040), (108, -6, 22, .085), (144, -8, 24, .090)):
            P.add(*lock([(s*a, e+16), (s*(a+2), e, .008), (s*(a+5), e-L*.6, .018), (s*(a+8), e-L, h)], .066, 0, 5, 4, .012, .42), 1., 'head')
    for e, L, h in ((46, 22, .034), (-6, 24, .090)): P.add(*lock([(180, e+16), (181, e, .008), (183, e-L*.6, .018), (185, e-L, h)], .066, 0, 5, 4, .012, .42), 1., 'head')
    out.append(P)

    P = Part('hair_curly', 'hair', 180); E = HE(35, -2, -40); P.add(*cap(E, lambda az, t: .024, 18, 5), .62, 'head'); D = []
    for i in range(50):                                                            # curls: domes on a spiral, each with a dent
        y = 1-2*(i+.5)/50; r = math.sqrt(1-y*y); a = i*2.39996+.35; D.append(A(r*math.sin(a), y, r*math.cos(a)))
    for a in (-46, -23, 0, 23, 46): D.append(A(math.sin(rad(a))*math.cos(rad(39)), math.sin(rad(39)), math.cos(rad(a))*math.cos(rad(39))))
    for d in D[:50]:
        az, el = math.atan2(d[0], d[2]), math.asin(d[1]); e = E(az)
        if el < e + rad(5) or (abs(az) < rad(58) and el < rad(52)): D = [q for q in D if q is not d]
    for i, d in enumerate(D):
        az, el = math.atan2(d[0], d[2]), math.asin(d[1]); low = float(sm(rad(38), rad(8), el)); hgt = .042 + .030*low; R = .108 + .008*math.sin(i*2.1); o = head_pt(az, el, .0); n = unit(o-HC)
        u = unit(np.cross(n, [0, 1, .3])); v = np.cross(n, u); rg = [ring(o + n*h*hgt, u, v, R*k, R*k, 7, 2, i) for k, h in ((.92, -.3), (.90, .50), (.50, .95))]
        P.add(*loft(rg, False, True), lambda V: np.where((np.arange(len(V)) < 7)[:, None], .55, 1.)*np.ones(3), 'head', ref=o-n*.05)
    out.append(P)

    P = Part('hair_tails', 'hair', 75); P.add(*cap(HE(39, 8, -32), lambda az, t: ridges(20, .006, .020, 0)(az, t)), 1., 'head')
    for a in (-30, -12, 6, 24): P.add(*lock([(a*.7, 60), (a, 46, .006), (a*1.08, 34, .008), (a*1.12, 25, .002)], .036, 0, 7, 5, .014), 1., 'head')
    for s in (1, -1):
        c = head_pt(rad(s*108), rad(12), .02); o = unit(A(s, .12, -.42)); 
        P.add(*ball(c + o*.012, (.030, .030, .030), 9, 6), .45, 'head')                 # the tie
        q = smooth_path([c+o*.015, c+o*.075+A(0, .012, 0), c+o*.120+A(0, -.07, 0), c+o*.110+A(0, -.16, 0), c+o*.145+A(0, -.235, 0)], 7)
        V, F = tube(q, [.022, .052, .064, .062, .050, .032, .005], 8, o, .85); P.add(V, F, 1., lambda V: [{'head': 1-.4*k, 'hat': .4*k} for k in sm(1.05, .85, V[:, 1])])
        P.add(*lock([(s*40, 44), (s*60, 28, .004), (s*74, 6, .004), (s*73, -14)], .022, 0, 6, 6, .012), 1., 'head')
    out.append(P)
    return out

# ------------------------------------------------------------------ hats (colours live in the vertices; `hat` and `hat2` are white)
SEAT, TILT = .148, -9
def on_hat(VF, tilt=TILT, roll=0., y=SEAT): return place(VF, rot('z', roll) @ rot('x', tilt), HC + A(0, y, -.012))
def w_hat(a, b, k=1.): return lambda V: [{'head': 1-q*k, 'hat': q*k} for q in sm(1.052+a, 1.052+b, V[:, 1])]
def oval(prof, n=24, wob=None, **k): return lathe(prof, n, sx=1.07, sz=.98, wob=wob, **k)
def noise(V, amp, f=37.): return 1 - amp*(.5+.5*np.sin(V[:, 0]*f*1.7+V[:, 1]*f*2.3)*np.sin(V[:, 2]*f*1.9-V[:, 1]*f))[:, None]

def build_hats():
    H = {}
    P = H['toque'] = Part('hat_toque', ['hat', 'hat2'])
    wh = srgb('#fbf8f1')
    P.add(*on_hat(oval([(.285, .0), (.312, -.012), (.326, -.006), (.330, .045), (.322, .092), (.300, .096)], 26)), wh, w_hat(.2, .8))
    pl = lambda t, k: 1 + (.055*np.cos(13*t) if 1 < k < 6 else .02*np.cos(13*t))*(1 if k < 7 else .6)
    V, F = oval([(.292, .080), (.312, .100), (.372, .150), (.408, .215), (.400, .270), (.330, .315), (.19, .325), (.06, .300)], 39, pl, cap1=True)
    V = V + np.outer(sm(.08, .33, V[:, 1]), A(.035, 0, -.03)); V[:, 1] -= .035*sm(.1, .4, V[:, 0])*sm(.1, .3, V[:, 1])
    P.add(*on_hat((V, F)), lambda q: wh*(1 - .13*sm(.35, .6, .5-.5*np.cos(13*np.arctan2(q[:, 0], q[:, 2])))[:, None]), w_hat(.22, .42, .85))
    P.add(*on_hat(oval([(.318, .012), (.333, .010), (.336, .026), (.331, .040), (.318, .040)], 24)), srgb('#d8352a'), w_hat(.2, .8), 1)

    P = H['bamboo'] = Part('hat_bamboo', ['hat', 'hat2'])
    st, s2, s3 = srgb('#e3bd6c'), srgb('#c08f3e'), srgb('#8a5a24')
    prof = [(.27, .005), (.44, -.055), (.475, -.062), (.478, -.050), (.40, .008), (.32, .063), (.235, .122), (.15, .180), (.07, .235), (.012, .262)]
    cnt = 28; V, F = lathe(prof, cnt, cap1=True); j = np.r_[np.repeat(np.arange(10), cnt), 9]; i = np.r_[np.tile(np.arange(cnt), 10), 0]
    C = np.where(((i//2+j) % 2 == 0)[:, None], st, s2); C[j < 2] = s3*1.1; C[(j == 3) | (j == 2)] = s3
    P.add(*on_hat((V, F), -7), C, 'head')
    for k in range(7):                                                                # ribs
        a = TAU*k/7; d = A(math.sin(a), 0, math.cos(a)); P.add(*on_hat(tube([d*r + A(0, y+.004, 0) for r, y in ((.474, -.045), (.32, .066), (.15, .184), (.01, .265))], .0065, 5, (0, 1, 0)), -7), s3, 'head')
    P.add(*on_hat(ball((0, .268, 0), (.024, .020, .024), 8, 5), -7), srgb('#c8372c'), 'head', 1)
    P.add(*on_hat(lathe([(.296, .076), (.310, .072), (.306, .086), (.290, .092)], 28), -7), srgb('#c8372c'), 'head', 1)

    P = H['steamer'] = Part('hat_steamer', ['hat', 'hat2'])
    b1, b2, b3 = srgb('#deb468'), srgb('#c4924a'), srgb('#8f6230')
    V, F = lathe([(.25, .0), (.335, .0), (.345, .008), (.345, .035), (.331, .040), (.331, .104), (.345, .109), (.345, .140), (.332, .146), (.312, .140), (.310, .100)], 24, cap1=True)
    P.add(*on_hat((V, F)), lambda q: np.where(((np.arange(len(q)) // 24 >= 4) & (np.arange(len(q)) // 24 <= 5) & (np.arange(len(q)) % 2 == 0))[:, None], b3, np.where((np.arange(len(q)) // 24 >= 9)[:, None], b3, b1)), 'head')
    for k in range(3):                                                                # bound with cane
        a = TAU*k/3+.5; c = A(math.sin(a)*.346, .07, math.cos(a)*.346); P.add(*on_hat(place(ball((0, 0, 0), (.022, .076, .010), 6, 4), rot('y', math.degrees(a)), c)), b3, 'head')
    for k, (x, z, r, y) in enumerate(((-.135, .10, .135, .148), (.145, .075, .125, .145), (.0, -.14, .145, .150))):       # three buns peeping out
        V, F = ball((0, 0, 0), 1, 14, 6); a = np.arctan2(V[:, 0], V[:, 2]); u = sm(.1, .95, V[:, 1]); f = 1+.10*u*np.cos(8*(a+u)); V = V*np.c_[f, 1+.14*sm(.8, 1, V[:, 1]), f]*A(1, .74, 1)*r
        P.add(*on_hat(place((V, F), rot('z', -x*60) @ rot('x', z*60), (x, y, z))), lambda q, f=f: srgb('#fff6e6')*np.clip(f, .86, 1)[:, None], w_hat(.2, .5, .5), 1)

    P = H['wok'] = Part('hat_wok', ['steel', 'hat2'])
    d1, d2 = srgb('#3d4248'), srgb('#8b9096'); prof = [(.375, .0), (.425, -.022), (.445, -.030), (.447, -.018), (.40, .040), (.335, .105), (.25, .158), (.15, .190), (.05, .200)]
    V, F = lathe(prof, 24, cap1=True); j = np.r_[np.repeat(np.arange(9), 24), 8]
    P.add(*on_hat((V, F), -12, 5), lambda q: (np.where((j < 4)[:, None], d2, d1)*np.array([1, 1, 1, 1, .9, 1.0, 1.25, 1.5, 1.6])[j][:, None]), 'head')
    for s in (1, -1):
        P.add(*on_hat(tube(smooth_path([A(s*.40, .02, .075), A(s*.475, .045, .06), A(s*.49, .052, 0), A(s*.475, .045, -.06), A(s*.40, .02, -.075)], 8), .0125, 7, (0, 1, 0)), -12, 5), d2, 'head')
    P.add(*on_hat(tube([A(0, .205, 0), A(0, .225, 0), A(0, .245, 0), A(0, .256, 0)], [.022, .026, .040, .028], 10, (0, 0, 1)), -12, 5), srgb('#8a4a22'), 'head', 1)

    P = H['crown'] = Part('hat_crown', ['gold', 'hat2'])
    P.add(*on_hat(oval([(.292, .0), (.318, -.012), (.334, -.004), (.326, .012), (.326, .058), (.334, .070), (.318, .076), (.292, .068)], 24)), 1., 'head')
    ro, rb, cr = srgb('#d98a2b'), srgb('#a85a16'), srgb('#f3d089')
    for k in range(8):                                                                # spring rolls, fried unevenly, filling at the open end
        a = TAU*k/8; h = .150 if k % 2 else .195; d = A(math.sin(a)*1.07, 0, math.cos(a)*.98); b = d*.306 + A(0, .035, 0); u = unit(A(d[0]*.16, 1, d[2]*.16))
        V, F = tube([b, b+u*h*.33, b+u*h*.66, b+u*h*.95, b+u*h, b+u*(h-.012)], [.046, .049, .048, .047, .038, .026], 8, unit(d), 1.)
        jj = np.r_[np.repeat(np.arange(6), 8), 0, 5]; ii = np.r_[np.tile(np.arange(8), 6), 0, 0]
        C = np.where((((ii+jj*2) % 5) < 2)[:, None], rb, ro); C[jj == 4] = cr; C[jj == 5] = srgb('#6f9a35') if k % 2 else srgb('#d5653a')
        P.add(*on_hat((V, F)), C, 'head', 1)
        if k % 2 == 0: P.add(*on_hat(ball(A(math.sin(a+.39)*1.07, 0, math.cos(a+.39)*.98)*.328+A(0, .035, 0), (.022, .022, .022), 6, 4)), srgb('#d8352a') if k % 4 else srgb('#2f9f7a'), 'head', 1)

    P = H['party'] = Part('hat_party', ['hat', 'hat2'])
    pc = [srgb('#f04e3e'), srgb('#ffd23f')]; n = 20; prof = [(.150, .0), (.168, -.006), (.170, .004)] + [(.168*(1-q)+.006, .006+.335*q) for q in np.linspace(0, 1, 9)]
    V, F = lathe(prof, n, cap1=True); j = np.r_[np.repeat(np.arange(12), n), 11]; i = np.r_[np.tile(np.arange(n), 12), 0]
    T = lambda VF: place(VF, rot('z', -13) @ rot('x', -4), HC + A(.055, .245, 0))
    P.add(*T((V, F)), np.where((((i+j) // 2) % 5 < 2)[:, None], pc[1], pc[0]), w_hat(.24, .62, .8))
    V, F = ball((0, .352, 0), .050, 12, 8); V = (V-A(0, .352, 0))*(1+.16*np.sin(V[:, 0]*190)*np.sin(V[:, 1]*170+V[:, 2]*160))[:, None]+A(0, .352, 0); P.add(*T((V, F)), srgb('#3fc1c9'), {'hat': .85, 'head': .15}, 1)
    V, F = lathe([(.150, -.012), (.182, -.012), (.190, .004), (.176, .018), (.150, .014)], 24, wob=lambda t, k: 1+.05*np.cos(12*t)*(k in (1, 2, 3))); P.add(*T((V, F)), srgb('#3fc1c9'), 'head', 1)

    def hood(col, lo=-2, front=33, off=.056, nu=24, nv=5, trim=None, P=None):
        e = lambda a: rad(np.interp(abs(math.degrees(a)), [0, 40, 62, 82, 110, 180], [front, front-1, front*.6, lo-6, lo-8, lo-14]))
        P.add(*cap(e, lambda az, t: off + .006*sm(.8, 1, t), nu, nv, drop=.018), col, 'head')
        q = np.arange(20)*TAU/20; E = [e(((a+math.pi) % TAU)-math.pi) for a in q]; C = head_pt(q, np.array(E), off-.012)
        R = [ring(C[i], unit(C[i]-HC), unit(np.cross(unit(C[i]-HC), C[(i+1) % 20]-C[i-1])), .019, .019, 4) for i in range(20)]
        P.add(*loft(R + [R[0]], False, False), trim, 'head', 1)
    P = H['panda'] = Part('hat_panda', ['hat', 'hat2']); bk = srgb('#26262b'); wp = srgb('#f7f3ea')
    hood(wp, P=P, trim=bk)
    for s in (1, -1):
        c = head_pt(rad(s*52), rad(58), .075); R = rot('z', -s*30)
        P.add(*ball(c, (.088, .088, .050), 12, 6, R), bk, {'head': .7, 'hat': .3}, 1); P.add(*ball(c+R @ A(0, -.004, .030), (.052, .052, .028), 9, 5, R), srgb('#f0a7a7'), {'head': .7, 'hat': .3}, 1)
        q = [head_pt(rad(s*24), rad(47), .058)]; o = unit(q[0]-HC); M = np.c_[unit(np.cross([0, 1, 0], o)), unit(np.cross(o, np.cross([0, 1, 0], o))), o]
        P.add(*ball(q[0], (.044, .056, .016), 9, 5, M @ rot('z', s*28)), bk, 'head', 1); P.add(*ball(q[0]+o*.012+M @ A(-s*.006, .010, 0), (.017, .019, .010), 8, 5, M), wp, 'head', 1)
    o = head_pt(0, rad(38), .064); P.add(*ball(o, (.026, .018, .016), 10, 6), bk, 'head', 1)

    P = H['dragon'] = Part('hat_dragon', ['hat', 'hat2']); red, rd2, gd, tl = srgb('#d3271f'), srgb('#a8161a'), srgb('#ffc233'), srgb('#1f9e86')
    hood(lambda V: np.where((np.sin((V[:, 0]+V[:, 2])*42)*np.sin(V[:, 1]*48) > .1)[:, None], rd2, red), P=P, trim=gd)
    sn = head_pt(0, rad(41), .058); P.add(*ball(sn, (.105, .044, .064), 9, 5, rot('x', 14)), red*1.1, 'head', 0)      # snout
    for s in (1, -1):
        P.add(*ball(sn+A(s*.050, .032, .034), (.026, .020, .022), 6, 4), gd, 'head', 1)
        ey = head_pt(rad(s*29), rad(58), .070); P.add(*ball(ey, (.050, .052, .044), 8, 5), srgb('#fffaf0'), 'head', 1); P.add(*ball(ey+A(0, .012, .024), (.027, .030, .026), 6, 4), srgb('#15151a'), 'head', 1)
        P.add(*ball(ey+A(s*.004, .036, .004), (.060, .024, .054), 5, 4, rot('z', s*20)), tl, 'head', 1)                       # brow
        b = head_pt(rad(s*66), rad(60), .045); P.add(*tube(smooth_path([b, b+A(s*.055, .070, -.03), b+A(s*.065, .150, -.045), b+A(s*.110, .205, -.03)], 5), [.030, .026, .021, .015, .004], 5), gd, w_hat(.25, .55, .5), 1)
        m = b+A(s*.062, .110, -.04); P.add(*tube(smooth_path([m, m+A(s*.045, .02, -.02), m+A(s*.085, .055, -.03)], 3), [.015, .012, .003], 4), gd, w_hat(.25, .55, .5), 1)
        e = head_pt(rad(s*94), rad(28), .05); P.add(*tube(smooth_path([e, e+A(s*.05, .015, -.03), e+A(s*.10, .0, -.075)], 3), [.026, .044, .004], 5, (0, .5, 1), .4), tl, 'head', 1)
        for k in (18, 32): t = head_pt(rad(s*k), rad(29.5), .050); P.add(*tube([t, t+A(0, -.016, .004), t+A(0, -.030, .004)], [.012, .009, .002], 4), srgb('#fffaf0'), 'head', 1)
    for k, el in enumerate((78, 106, 134, 162)):                              # mane
        az = 0 if el < 90 else math.pi; e = el if el < 90 else 180-el; c = head_pt(az, rad(e), .050); u = unit(c-HC)
        P.add(*tube(smooth_path([c, c+u*.040+A(0, .006, -.012), c+u*.070+A(0, .012, -.045)], 3), [.044, .036, .003], 5, (1, 0, 0), 1.0), gd if k % 2 else srgb('#ff8a2b'), {'head': .7, 'hat': .3}, 1)

    P = H['beanie'] = Part('hat_beanie', ['hat', 'hat2'], 75); c1, c2 = srgb('#e8543f'), srgb('#fff2d8')
    rb = lambda a: lambda t, k: 1 + a*np.cos(18*t)*(k > 0)
    V, F = oval([(.318, .02), (.322, .07), (.312, .125), (.278, .185), (.215, .230), (.130, .256), (.045, .264)], 36, lambda t, k: 1+(.014 if k < 6 else 0)*np.cos(18*t), cap1=True)
    jj = np.r_[np.repeat(np.arange(7), 36), 6]; P.add(*on_hat((V, F)), np.where((jj == 2)[:, None] | (jj == 3)[:, None], c2, c1), w_hat(.2, .55, .5))
    P.add(*on_hat(oval([(.300, -.015), (.330, -.022), (.346, -.006), (.348, .040), (.338, .062), (.315, .060)], 36, rb(.016))), c1*.86, 'head')
    V, F = ball((0, 0, 0), 1, 12, 8); V = V*(1+.10*np.sin(9*V[:, 0]+3*V[:, 1])*np.sin(11*V[:, 2]+7*V[:, 1]))[:, None]*.078; P.add(*on_hat((V+A(0, .315, 0), F)), c2, 'hat', 1)

    P = H['flower'] = Part('hat_flower', ['hat', 'hat2'], 75); T = lambda VF: place(VF, rot('z', -6) @ rot('x', -3), HC + A(.025, .322, -.005))
    V, F = lathe([(.02, -.030), (.205, -.036), (.218, -.026), (.15, -.016), (.02, -.008)], 24, cap0=True, cap1=True); V[:, 1] -= 1.0*np.maximum(0, np.hypot(V[:, 0], V[:, 2])-.10)**2*1.2; P.add(*T((V, F)), lambda q: np.where((np.arange(len(q)) % 4 == 0)[:, None], srgb('#4c9a3f'), srgb('#6cb84c')), 'head', 0)
    def petal(L, w, el, col, tip):                                                     # a cupped petal with thickness
        s = np.linspace(0, 1, 5); G = []
        for q in s:
            wd = w*math.sin(math.pi*min(q*.86+.08, .985))**.75; cu = rad(el)*(.35+.65*q) ; y = L*q*math.sin(cu); z = .025 + L*q*math.cos(cu); x = np.array([-1, 0, 1]); top = np.c_[x*wd, y + .32*wd*x**2, np.full(3, z)]
            G.append(np.vstack([top, top[1:2]-A(0, .012*(1-q*.6), 0)]))
        V, F = loft(G); r = np.clip(np.linalg.norm(V, axis=1)/L, 0, 1)[:, None]; return V, F, mix(col, tip, r**1.6)
    for m, (L, w, el, k) in enumerate(((.275, .094, 24, 8), (.235, .082, 52, 7), (.170, .064, 76, 5))):
        V, F, C = petal(L, w, el, srgb('#fff0f0'), srgb('#f2709c'))
        for i in range(k): P.add(*T(place((V, F), rot('y', 360/k*i + m*24), (0, -.012+.006*m, 0))), C, {'head': .5, 'hat': .5}, 1)
    P.add(*T(ball((0, .050, 0), (.050, .044, .050), 10, 6)), srgb('#ffcf3f'), {'head': .5, 'hat': .5}, 1)
    return list(H.values())

# ------------------------------------------------------------------ backs
def build_backs():
    B = []; bam, bd, bl = srgb('#d9ab5c'), srgb('#96642e'), srgb('#eecb84'); G1, G2 = srgb('#3f8f3a'), srgb('#7cc24f')
    def straps(P, col):                                                               # two bands over the shoulders
        for s in (1, -1):
            p = [torso(s*2.35, .50, .018), torso(s*2.45, .64, .020), A(s*.098, .725, -.05), A(s*.105, .722, .055), torso(s*.62, .64, .024), torso(s*.85, .54, .020), torso(s*1.35, .47, .02)]
            q = smooth_path(p, 11); P.add(*tube(q, .0125, 6, unit((q-A(0, .52, 0))), .45), col, 'chest', 0)
    P = Part('back_basket', ['back', 'back2']); straps(P, srgb('#8a4a2a')); T = lambda VF: place(VF, rot('x', -9), (0, .37, -.285)); n = 20
    prof = [(.10, .0), (.118, .0), (.123, .045), (.130, .09), (.137, .135), (.145, .18), (.153, .225), (.165, .232), (.166, .252), (.150, .254), (.140, .215)]
    V, F = lathe(prof, n, cap0=True, cap1=True, sz=.86); j = np.r_[np.repeat(np.arange(11), n), 0, 10]; i = np.r_[np.tile(np.arange(n), 11), 0, 0]
    C = np.where(((i+j) % 2 == 0)[:, None], bam, bd); C[(j >= 7) & (j <= 9)] = bl; C[j == 10] = srgb('#4a2f18'); P.add(*T((V, F)), C, 'chest')
    ca = srgb('#ef7d25')
    for x, z, tx, h in ((-.055, .02, -.10, .30), (.0, -.05, -.02, .335)):                    # carrots, a leek, bok choy, a chilli
        a, b = A(x, .16, z), A(x+tx*.5, h, z-.035); P.add(*T(tube([a, mix(a, b, .5), b, b+unit(b-a)*.012], [.026, .036, .038, .020], 9)), ca, 'chest', 1)
        for k in (-1, 0, 1): P.add(*T(tube(smooth_path([b, b+A(k*.018, .045, -.008), b+A(k*.045, .085, -.02)], 4), [.008, .013, .012, .003], 5, (0, 0, 1), .5)), G2, 'chest', 1)
    a = A(.078, .15, -.03); P.add(*T(tube([a, a+A(.012, .11, -.02), a+A(.022, .19, -.04)], [.021, .021, .024], 9)), srgb('#f3f6df'), 'chest', 1)
    for k in (-1, 0, 1): P.add(*T(tube(smooth_path([a+A(.020, .18, -.038), a+A(.03+k*.03, .27, -.06), a+A(.05+k*.075, .32+.02*(k == 0), -.10)], 5), [.020, .026, .024, .018, .003], 6, (0, 0, 1), .3)), G1, 'chest', 1)
    for k in range(5): q = TAU*k/5; P.add(*T(tube(smooth_path([A(.03, .20, .055), A(.03+.03*math.sin(q), .27, .055+.03*math.cos(q)), A(.03+.062*math.sin(q), .325, .055+.055*math.cos(q))], 5), [.014, .018, .032, .034, .006], 6, A(math.sin(q), .2, math.cos(q)), .35)), lambda V: mix(srgb('#f4f7e4'), G2, sm(.62, .66, V[:, 1])[:, None]), 'chest', 1)
    B.append(P)

    P = Part('back_wok', ['steel', 'back2']); d1, d2 = srgb('#3d4248'), srgb('#8b9096'); T = lambda VF: place(VF, rot('z', 24) @ rot('x', -84), (0, .545, -.162))
    V, F = lathe([(.05, .028), (.17, .010), (.245, -.020), (.262, -.022), (.264, -.010), (.235, .035), (.185, .076), (.115, .105), (.04, .113)], 28, cap0=True, cap1=True); j = np.r_[np.repeat(np.arange(9), 28), 0, 8]
    P.add(*T((V, F)), np.where(((j > 1) & (j < 5))[:, None], d2, d1)*np.array([1, 1, 1, 1, 1, .9, 1.05, 1.3, 1.5])[j][:, None], 'chest')
    P.add(*T(tube(smooth_path([A(0, .0, -.24), A(0, .012, -.30), A(0, .035, -.36)], 4), [.013, .013, .015, .015], 8, (0, 1, 0))), d2, 'chest')
    P.add(*T(tube([A(0, .030, -.345), A(0, .045, -.39), A(0, .062, -.44), A(0, .070, -.465)], [.019, .023, .024, .018], 9, (0, 1, 0), round_=True)), srgb('#9a5528'), 'chest', 1)
    P.add(*T(tube(smooth_path([A(-.06, .0, .235), A(-.05, .02, .30), A(.05, .02, .30), A(.06, .0, .235)], 8), .011, 6, (0, 1, 0))), d2, 'chest')
    for s in (1, -1): P.add(*tube(smooth_path([torso(s*2.35, .50, .018), torso(s*2.45, .64, .020), A(s*.098, .725, -.05), A(s*.105, .722, .055), torso(s*.62, .64, .024), torso(s*.85, .54, .020), torso(s*1.35, .47, .02)], 11), .0125, 6, (0, 1, .3), .6), srgb('#8a4a2a'), 'chest', 1)
    B.append(P)

    P = Part('back_cookie', ['back', 'back2']); k1, k2, k3 = srgb('#e9ab53'), srgb('#c97f2c'), srgb('#f7cf86'); straps(P, srgb('#c8372c'))
    for s in (1, -1):                                                                  # a wing: a big folded cookie above a small one
        for L, up, x0, y, z in ((.40, 14, .030, .575, -.225), (.26, -34, .040, .500, -.205)):
            m, q = 11, 9; Gd = []
            for a in np.linspace(-1, 1, m):                                             # a fat crescent, its middle folded in and pinched
                r = (1-abs(a)**3)**.55; f = math.exp(-(a/.17)**2); Gd.append(ring(A(a*.50, .34*(1-a*a) - .10*f, .0), (0, 1, 0), (0, 0, 1), (.205*r+.02)*(1-.42*f), (.20*r+.02)*(1-.36*f), q, 2.2))
            V, F = loft(Gd); y0 = V[:, 1].copy(); V = V*L; V[:, 0] += L*.52; V = V @ (rot('y', 20) @ rot('z', up)).T
            V = V*A(s, 1, 1) + A(s*x0, y, z); P.add(V, F if s > 0 else [f[::-1] for f in F], mix(k1, k2, np.maximum(sm(.16, -.06, y0), .8*np.exp(-(np.r_[np.repeat(np.linspace(-1, 1, 11), 9), 1, 1]/.12)**2))[:, None]), 'chest')
        b = A(s*.36, .655, -.235); P.add(*tube(smooth_path([b, b+A(s*.05, .015, -.02), b+A(s*.11, -.02, -.04), b+A(s*.16, .01, -.045)], 6), .024, 4, (0, 0, 1), .2), srgb('#fffaf0'), 'chest', 1)
    P.add(*ball((0, .60, -.175), (.05, .06, .035), 10, 6), srgb('#c8372c'), 'chest', 1)
    B.append(P)

    P = Part('back_koi', ['back', 'back2'], 75); kw, ko, kr = srgb('#fff6ea'), srgb('#f26a21'), srgb('#d93a1c'); straps(P, srgb('#2b5c8a'))
    P.add(*tube([A(.0, .40, -.175), A(.02, .70, -.31), A(.045, 1.0, -.45)], .0085, 6), srgb('#7a4a22'), 'chest', 0)            # its pole
    sp = smooth_path([A(-.11, .64, -.30), A(-.02, .74, -.375), A(.07, .84, -.44), A(.15, .92, -.475), A(.235, .965, -.47), A(.31, 1.03, -.43)], 11)
    w = np.array([.052, .074, .088, .092, .088, .078, .064, .050, .037, .026, .020]); V, F = tube(sp, w, 12, (0, .3, -1), .72, round_=True)
    f = lambda q: np.where((np.sin(q[:, 0]*30+1.0)*np.sin(q[:, 1]*26+q[:, 2]*20) > .12)[:, None], ko, kw); P.add(V, F, f, 'chest')
    hd = sp[0]; ax = unit(sp[1]-sp[0]); u = unit(np.cross([0, 0, -1], ax))
    P.add(*ball(hd-ax*.008, (.050, .050, .040), 10, 6), kr, 'chest')
    for z in (1, -1): e = hd+ax*.018+A(0, 0, z*.040)+u*.022; P.add(*ball(e, .019, 8, 6), kw, 'chest', 1); P.add(*ball(e+A(0, 0, z*.010)-ax*.004, .0115, 7, 5), srgb('#15151a'), 'chest', 1)
    t = sp[-1]; dt = unit(sp[-1]-sp[-2])
    for a in (38, -38): d = rot('z', a) @ dt; P.add(*tube(smooth_path([t-dt*.015, t+d*.07, t+d*.14+A(0, .0, .02)], 5), [.014, .030, .040, .036, .005], 6, (0, 0, 1), .22), kr, {'chest': .6, 'hat': .0, 'spine': .4}, 1)
    m = sp[4]; P.add(*tube(smooth_path([m+u*.05, m+u*.13+ax*.02, m+u*.15+ax*.07], 5), [.050, .046, .036, .022, .004], 6, (0, 0, 1), .2), kr, 'chest', 1)
    for z in (1, -1): P.add(*tube(smooth_path([sp[3]+A(0, 0, z*.05), sp[3]+A(.02, -.05, z*.11), sp[3]+A(.06, -.08, z*.15)], 5), [.018, .032, .036, .024, .004], 6, unit(A(0, 1, .4*z)), .25), ko, 'chest', 1)
    B.append(P)

    P = Part('back_noodle', ['back', 'back2'], 40); rd, cw, nd = srgb('#d8352a'), srgb('#fffaf0'), srgb('#f0c862'); straps(P, rd); T = lambda VF: place(VF, rot('x', -10), (0, .37, -.275))
    sq = lambda y, a, b: np.array([[x*a, y, z*b] for x, z in ((-1, 1), (-.33, 1), (.33, 1), (1, 1), (1, .33), (1, -.33), (1, -1), (.33, -1), (-.33, -1), (-1, -1), (-1, -.33), (-1, .33))])
    V, F = loft([sq(0, .098, .072), sq(.07, .110, .082), sq(.15, .124, .094), sq(.215, .135, .104), sq(.216, .127, .096), sq(.18, .122, .091)], True, True); P.add(*T((V, F)), lambda q: np.where((np.arange(len(q)) // 12 == 1)[:, None], cw, cw), 'chest')
    for z in (1, -1):                                                                  # a red band and a red dot like a seal
        P.add(*T(tube([A(-.112, .055, z*.0815), A(0, .055, z*.0845), A(.112, .055, z*.0815)], .017, 6, (0, 0, 1), .22)), rd, 'chest', 1)
    P.add(*T(place(ball((0, 0, 0), (.046, .046, .010), 14, 5), rot('x', 8), (0, .135, -.094))), rd, 'chest', 1)
    for z in (1, -1): P.add(*T(place((np.array([[-.10, 0, 0], [.10, 0, 0], [.075, .07, z*.045], [-.075, .07, z*.045], [-.10, 0, z*.008], [.10, 0, z*.008], [.075, .07, z*.053], [-.075, .07, z*.053]]), [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]), np.eye(3), (0, .213, z*.098))), cw, 'chest')
    for k in range(9):                                                                 # noodles in loops
        a = TAU*k/9+.3; r = .062+.018*(k % 2); c = A(math.sin(a)*.045, .205, math.cos(a)*.03); d = A(math.sin(a+.9), 0, math.cos(a+.9))
        P.add(*T(tube(smooth_path([c-d*r, c-d*r*.7+A(0, .055, 0), c+d*r*.2+A(0, .085+.012*(k % 3), 0), c+d*r*.95+A(0, .045, 0), c+d*r*1.05+A(0, -.02, 0)], 7), .0125, 5)), nd*(.92+.08*(k % 2)), 'chest', 1)
    P.add(*T(tube(smooth_path([A(.09, .22, .03), A(.150, .235, .045), A(.158, .15, .05), A(.150, .08, .048)], 6), .0115, 5)), nd, {'chest': .8, 'spine': .2}, 1)
    for s in (0, 1): P.add(*T(tube([A(-.02+.05*s, .16, -.02), A(-.12+.045*s, .42+.01*s, -.055)], [.0065, .0095], 6)), srgb('#7c2a1e'), 'chest', 1)
    B.append(P)
    return B

# ------------------------------------------------------------------ into Blender
MATS = {  # colour, roughness, metal
    'skin': ('#f2bd94', .52, 0), 'bao': ('#fff3e2', .55, 0), 'jacket': ('#f6f1e6', .78, 0), 'buttons': ('#c8342a', .35, 0), 'scarf': ('#d8372b', .70, 0),
    'apron': ('#24506b', .82, 0), 'pants': ('#3a3f4c', .85, 0), 'shoes': ('#e0913a', .42, 0), 'hair': ('#3a241b', .50, 0), 'eyes': ('#ffffff', .12, 0),
    'brows': ('#3a241b', .60, 0), 'mouth': ('#ffffff', .40, 0), 'hat': ('#ffffff', .72, 0), 'hat2': ('#ffffff', .55, 0), 'back': ('#ffffff', .72, 0), 'back2': ('#ffffff', .55, 0),
    'steel': ('#ffffff', .38, .85), 'gold': ('#ffc648', .28, 1.)}
def B3(V): V = np.asarray(V, float); return np.stack([V[..., 0], -V[..., 2], V[..., 1]], -1)

def shade(parts):
    """Ambient occlusion into the vertex colours: grey, never under .55."""
    P = {p.name: p for p in parts}; cos = lambda n: (lambda u, v: np.c_[np.sqrt(u)*np.cos(TAU*v), np.sqrt(u)*np.sin(TAU*v), np.sqrt(1-u)])((np.arange(n)+.5)/n, (np.arange(n)*.61803) % 1)
    D = cos(40); base = ['body', 'head', 'jacket', 'scarf', 'apron', 'pants', 'shoes', 'buttons']
    def bvh(names):
        V, F, o = [], [], 0
        for n in names: q = P[n]; v = np.vstack(q.V); V.append(v); F += [[i+o for i in f] for f in q.F]; o += len(v)
        return BVHTree.FromPolygons([Vector(v) for v in np.vstack(V)], F)
    TB_ = bvh(base)
    for p in parts:
        if p.name in ('eyes', 'brows', 'mouth'): continue
        V = np.vstack(p.V); N = np.zeros_like(V)
        for f in p.F:
            for k in range(1, len(f)-1):
                n = np.cross(V[f[k]]-V[f[0]], V[f[k+1]]-V[f[0]])
                for i in (f[0], f[k], f[k+1]): N[i] += n
        N = unit(N); T = TB_ if p.name in base else bvh([p.name] + [b for b in base if not (p.name == 'head_bao' and b == 'head')])
        k, R = (.55, .22) if p.name != 'head_bao' else (.5, .16); ao = np.ones(len(V))
        for i, (v, n) in enumerate(zip(V, N)):
            u = unit(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0])); w = np.cross(n, u); o = Vector(v + n*.004); h = 0
            for d in D @ np.array([u, w, n]):
                q = T.ray_cast(o, Vector(d), R)
                if q[0] is not None: h += 1 - .7*q[3]/R
            ao[i] = 1 - k*h/len(D)*1.15
        ao = np.maximum(ao, .55); C = np.vstack(p.C); C = np.clip(C, 0, 1)*ao[:, None]; p.C = [np.maximum(C, .5) if p.name in ('body', 'head', 'jacket', 'scarf', 'apron', 'pants') else C]

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M = {}
    for n, (c, r, m) in MATS.items():
        x = M[n] = bpy.data.materials.new(n); x.use_nodes = True; x.use_backface_culling = True; b = x.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*srgb(c), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); bpy.context.scene.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for n, p, h, t in BONES:
        e = ad.edit_bones.new(n); e.head = B3(h); e.tail = B3(t); e.roll = 0
        if p: e.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    parts = [build_body(), build_head(), build_bao(), build_eyes(), build_brows(), build_mouth(), build_jacket(), build_buttons(), build_scarf(), build_apron(), build_pants(), build_shoes()] + build_hair() + build_hats() + build_backs()
    shade(parts)
    for p in parts:
        V = np.vstack(p.V); C = np.vstack(p.C); me = bpy.data.meshes.new(p.name); me.from_pydata(B3(V).tolist(), [], p.F); ob = bpy.data.objects.new(p.name, me); bpy.context.scene.collection.objects.link(ob)
        for m in p.mats: me.materials.append(M[m])
        me.polygons.foreach_set('material_index', p.FM); me.polygons.foreach_set('use_smooth', [True]*len(p.F)); me.set_sharp_from_angle(angle=rad(p.sharp))
        at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel()); me.color_attributes.active_color = at
        gr = {}
        for i, w in enumerate(p.W):
            w = sorted(((k, v) for k, v in w.items() if v > .004), key=lambda q: -q[1])[:4]; s = sum(v for _, v in w)
            for k, v in w: gr.setdefault(k, ob.vertex_groups.get(k) or ob.vertex_groups.new(name=k)).add([i], v/s, 'REPLACE')
        if p.M:
            ob.shape_key_add(name='Basis')
            for m in FM:
                if m in p.M: k = ob.shape_key_add(name=m, from_mix=False); k.value = 0; k.data.foreach_set('co', B3(V + p.M[m]).ravel())
        ob.parent = rig; ob.modifiers.new('rig', 'ARMATURE').object = rig
        me.update()
    return parts


# ------------------------------------------------------------------ animation: a pose is a few numbers, the solver makes bones of it
def spline(t, keys, loop=None):
    """Smooth curve through (time, value) keys; loop = the period."""
    T = [k[0] for k in keys]; V = [np.asarray(k[1], float) for k in keys]
    if loop:
        t = t % loop; T = [x-loop for x in T] + T + [x+loop for x in T]; V = V*3
    t = min(max(t, T[0]), T[-1]); i = min(max(np.searchsorted(T, t, 'right')-1, 0), len(T)-2)
    def tan(j):
        if j == 0 or j == len(T)-1: return V[0]*0
        a, b = (V[j]-V[j-1])/(T[j]-T[j-1]), (V[j+1]-V[j])/(T[j+1]-T[j]); m = (a*(T[j+1]-T[j]) + b*(T[j]-T[j-1]))/(T[j+1]-T[j-1])
        return np.where(a*b <= 0, m*.35, m)                                      # hardly any overshoot at the extremes
    h = T[i+1]-T[i]; x = (t-T[i])/h; return (2*x**3-3*x*x+1)*V[i] + (x**3-2*x*x+x)*h*tan(i) + (3*x*x-2*x**3)*V[i+1] + (x**3-x*x)*h*tan(i+1)
def euler(p=0, y=0, r=0): return rot('y', y) @ rot('x', p) @ rot('z', r)          # degrees; +p leans forward, +y turns left, +r tips to the right
def arc(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return euler(180)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K/(1+c)
def axis(ax, deg):
    a = unit(ax); t = rad(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t)*K + (1-math.cos(t))*K @ K
class Pose:
    def __init__(s, **k):
        s.hip = A(0, 0, 0); s.body = (0, 0, 0); s.piv = .33; s.hrot = (0, 0, 0); s.spine = (0, 0, 0); s.neck = (0, 0, 0); s.head = (0, 0, 0); s.hat = (0, 0, 0); s.sq = 1.; s.hsq = 1.
        s.arm = [A(.165, -.225, .045)]*2; s.elbow = [A(.5, -.5, -.7)]*2; s.hand = [(12, 0, 0)]*2; s.curl = [18, 18]; s.shrug = [0, 0]
        s.foot = [A(0, 0, 0)]*2; s.frot = [(0, 0)]*2; s.knee = [A(.15, .2, 1)]*2; s.feet = 'world'
        s.__dict__.update(k)
RP = {n: h for n, _, h, _ in BONES}; PA = {n: p for n, p, _, _ in BONES}
def ik(j, target, a, b, pole):
    d = target - j; L = np.linalg.norm(d); u = d/max(L, 1e-6); L = min(max(L, abs(a-b)+.02), (a+b)*.998); x = (a*a-b*b+L*L)/(2*L); h = math.sqrt(max(a*a-x*x, 0))
    q = pole - u*(pole @ u); k = j + u*x + unit(q)*h; return unit(k-j), unit(j+u*L-k)
def solve(p):
    """Pose -> per bone (rotation in rest axes, hips position, scale)."""
    R, S = {}, {}; sc = lambda q: np.diag([1/math.sqrt(q), q, 1/math.sqrt(q)])
    pv = A(0, p.piv, 0); Rb = euler(*p.body); hp = pv + Rb @ (RP['hips']-pv) + p.hip; R['hips'] = Rb @ euler(*p.hrot); S['hips'] = np.diag(sc(p.sq)); S['head'] = np.diag(sc(p.hsq))
    f = np.array(p.spine, float); R['spine'] = euler(*(f*.45)); R['chest'] = euler(*(f*.55)); R['neck'] = euler(*p.neck); R['head'] = euler(*p.head); R['hat'] = euler(*p.hat)
    M = R['hips'] @ sc(p.sq)
    for i, (n, m) in enumerate((('l', A(1, 1, 1)), ('r', MIR))):
        flip = lambda Q: Q if i == 0 else np.diag(MIR) @ Q @ np.diag(MIR)          # solve on the left, mirror to the right
        Rs = axis([0, 0, 1], p.shrug[i]); R['shoulder_'+n] = flip(Rs); b = RP['shoulder_l']; j = SH; t = Rs.T @ (SH + p.arm[i] - (b + Rs @ (SH-b))) + SH
        d1, d2 = ik(j, t, UA, FA, Rs.T @ np.asarray(p.elbow[i], float)); R1 = arc(AD, d1); R2 = arc(AD, R1.T @ d2); R['upperarm_'+n], R['forearm_'+n] = flip(R1), flip(R2)
        side = unit(np.cross(AD, [0, 0, 1])); fw = np.cross(side, AD); be, dv, tw = p.hand[i]
        R['hand_'+n] = flip(axis(AD, tw) @ axis(-fw, be) @ axis(side, dv)); R['fingers_'+n] = flip(axis(-fw, p.curl[i]))
        T = (AN + p.foot[i])*m; a = rad(p.frot[i][0]); T = T + A(0, -.078 - min(-.078*math.cos(a) + .092*math.sin(a), -.056*math.cos(a) - .150*math.sin(a)), 0)*(p.feet == 'world'); T = np.linalg.solve(M, T-hp) if p.feet == 'world' else T-RP['hips']; T = T*m + RP['hips']
        l1, l2 = KN-HP, AN-KN; d1, d2 = ik(HP, T, np.linalg.norm(l1), np.linalg.norm(l2), np.asarray(p.knee[i], float)); R1 = arc(l1, d1); R2 = arc(l2, R1.T @ d2)
        R['thigh_'+n], R['shin_'+n] = flip(R1), flip(R2); q = euler(p.frot[i][0], p.frot[i][1]); base = flip(R['hips']) if p.feet == 'world' else np.eye(3); R['foot_'+n] = flip((base @ R1 @ R2).T @ q)
    return R, S, hp

s1 = lambda x: math.sin(TAU*x); c1 = lambda x: math.cos(TAU*x)
def leg_cycle(ph, reach, lift, low=0., back=0.):
    """One foot of a run: planted and pulled back, then whipped forward high. ph 0 = foot in front, landing."""
    ph %= 1; st = .42
    if ph < st: q = ph/st; return A(0, low, mix(reach, -reach-back, q)), mix(-14, 42, q**2)
    q = (ph-st)/(1-st); return A(0, low + lift*math.sin(math.pi*q)**.8 + .03*math.sin(TAU*q), mix(-reach-back, reach, sm(0, 1, q))), mix(62, -22, sm(.05, .85, q))

def c_idle(t):
    b = s1(t/1.5); lk = spline(t, [(0, 0), (.45, 0), (.72, 30), (1.35, 26), (1.62, -30), (2.35, -26), (2.65, 0)], 3); sw = spline(t, [(0, 0), (.95, 1), (1.95, -1), (2.7, 0)], 3)
    tilt = spline(t, [(0, 0), (.8, 7), (1.3, 5), (1.8, -7), (2.3, -5), (2.7, 0)], 3); lag = .5+.5*s1(t/1.5-.12)
    return Pose(hip=A(.012*sw, -.010+.006*b, 0), sq=1+.014*b, hsq=1-.008*b, hrot=(0, 2*sw, -1.5*sw), spine=(-2-1.5*b, lk*.22, 1.5*sw), head=(1.5*b-2+abs(lk)*.10, lk*.75, tilt), hat=(0, 0, -tilt*.4),
                arm=[A(.168+.010*lag, -.225+.014*lag, .050+.02*sw)]*1 + [A(.168+.010*lag, -.225+.014*lag, .050-.02*sw)], hand=[(14+5*lag, 0, 0)]*2, shrug=[3*lag, 3*lag], foot=[A(.012, 0, .008), A(.012, 0, -.008)], frot=[(0, 10), (0, 10)])
def c_run(t, T=.5, sprint=False):
    f = t/T; L, La = leg_cycle(f, .155 if not sprint else .185, .112 if not sprint else .10); Rr, Ra = leg_cycle(f+.5, .155 if not sprint else .185, .112 if not sprint else .10)
    up = -c1(2*(f-.12)); sw = c1(f); la = c1(f-.06)                               # up: in the air between steps
    if sprint:
        fl = s1(2*f-.1); g = s1(2*f+.18)
        return Pose(hip=A(0, .030+.032*up, .0), sq=1+.05*up, hsq=1-.045*s1(2*f+.1), hrot=(24, -9*sw, 3*sw), spine=(20, 12*sw, -3*sw), head=(-34+4*up, -5*sw, 5*la), hat=(-16+6*g, 0, 0),
                    arm=[A(.155+.02*fl, .075+.050*g, -.225), A(.155-.02*fl, .075-.050*g, -.225)], elbow=[A(.4, .8, 0)]*2, hand=[(-18+34*g, 0, 0), (-18-34*g, 0, 0)], curl=[4-12*fl, 4+12*fl], shrug=[8, 8],
                    foot=[L+A(-.018, .02, -.04), Rr+A(-.018, .02, -.04)], frot=[(La+6, 0), (Ra+6, 0)])
    ar = lambda s: A(.165+.05*max(0, -s), -.115+.13*s*s*(1 if s > 0 else .55), .02+.225*s)
    return Pose(hip=A(.012*sw, .022+.044*up, 0), sq=1+.075*up, hsq=1-.05*s1(2*(f-.02)), hrot=(9, -13*sw, 5*sw), spine=(6, 26*sw, -7*sw), head=(-9+5*up, -10*sw, 7*la), hat=(-5-7*s1(2*f), 0, -6*la),
                arm=[ar(-la), ar(la)], elbow=[A(.55, -.45, -.7)]*2, hand=[(25, 0, 0)]*2, curl=[48, 48], shrug=[4+4*la, 4-4*la], foot=[L+A(-.012, 0, 0), Rr+A(-.012, 0, 0)], frot=[(La, 3), (Ra, 3)])
def c_sprint(t): return c_run(t, .4, True)
AIR = dict(feet='hips', elbow=[A(.8, .1, -.5)]*2, curl=[-6, -6])
def c_jump(t):
    k = lambda *q: spline(t, q)
    return Pose(feet='hips', elbow=[k((0, A(.3, -.5, -.9)), (.05, A(.3, -.5, -.9)), (.15, A(.4, -.9, -.3)), (.35, A(.4, -.9, -.2)))]*2, hip=A(0, k((0, -.085), (.05, -.105), (.13, .02), (.22, .045), (.35, .03)), 0), sq=float(k((0, .82), (.05, .74), (.14, 1.20), (.24, 1.16), (.35, 1.09))), hsq=float(k((0, .95), (.05, .88), (.17, 1.12), (.27, 1.04), (.35, 1.02))),
                spine=(k((0, 18), (.05, 24), (.15, -10), (.35, -8)), 0, 0), head=(k((0, 4), (.06, 8), (.16, -20), (.35, -12)), 0, 0), hat=(k((0, 0), (.08, -10), (.2, 14), (.35, 4)), 0, 0),
                arm=[k((0, A(.17, -.20, -.12)), (.05, A(.16, -.17, -.20)), (.15, A(.215, .16, .10)), (.24, A(.20, .215, .03)), (.35, A(.225, .185, .02)))]*2, hand=[(k((0, 10), (.15, 40), (.25, -18), (.35, -10)), 0, 0)]*2, curl=[k((0, 30), (.2, -8), (.35, -4))]*2, shrug=[k((0, -4), (.18, 24), (.35, 20))]*2,
                foot=[k((0, A(.02, .085, .0)), (.05, A(.02, .105, .0)), (.15, A(0, -.02, -.02)), (.35, A(0, .10, .10))), k((0, A(.02, .085, .0)), (.05, A(.02, .105, .0)), (.15, A(0, -.02, -.03)), (.35, A(0, .015, -.10)))],
                frot=[(k((0, 0), (.13, 48), (.35, 12)), 0), (k((0, 0), (.13, 52), (.35, 58)), 0)])
def c_flip(t):
    k = lambda *q: spline(t, q); u = t/.45; a = 360*(u + .06*math.sin(TAU*u)*-1); tk = float(k((0, 0), (.10, 1), (.33, 1), (.45, 0)))
    return Pose(feet='hips', body=(a, 0, 0), piv=.60, hip=A(0, .02, 0), sq=1.06-.14*tk, hsq=1.02-.05*tk, spine=(-6+34*tk, 0, 0), neck=(8*tk, 0, 0), head=(-10+22*tk, 0, 0), hat=(-12*tk, 0, 0), elbow=[A(.5, -.9, -.3)]*2,
                arm=[mix(A(.22, .18, .02), A(.10, -.15, .205), tk)]*2, hand=[(mix(-8, 40, tk), 0, 0)]*2, curl=[mix(-4, 50, tk)]*2, shrug=[mix(20, 2, tk)]*2, foot=[mix(A(0, .10, .10), A(-.01, .150, .150), tk), mix(A(0, .015, -.10), A(-.01, .145, .145), tk)], frot=[(mix(12, 10, tk), 0), (mix(58, 14, tk), 0)])
def c_fall(t):
    f = t/.5; w = lambda o: A(.225+.035*c1(f+o), .125+.085*s1(f+o), .02+.115*c1(f+o)); p = lambda o: A(.02, .055+.045*s1(f+o), .02+.105*c1(f+o))
    return Pose(feet='hips', hip=A(0, .02+.008*s1(2*f), 0), sq=1.05+.02*s1(2*f), hrot=(8, 0, 5*s1(f)), spine=(4, 8*c1(f), -7*s1(f)), head=(12+4*s1(2*f), -5*c1(f), 7*s1(f-.15)), hat=(14+5*s1(2*f-.2), 0, 0), hsq=1.02, elbow=[A(.25, -1., -.15)]*2, arm=[w(0), w(.45)], hand=[(-15+30*s1(f+.2), 0, 0), (-15+30*s1(f+.65), 0, 0)], curl=[-14, -14], shrug=[20, 20],
                foot=[p(.25), p(.75)], frot=[(22+22*s1(f+.4), 0), (22+22*s1(f+.9), 0)])
def c_land(t):
    k = lambda *q: spline(t, q)
    return Pose(hip=A(0, k((0, -.01), (.06, -.135), (.13, -.06), (.19, .012), (.25, -.010)), k((0, 0), (.06, -.03), (.25, 0))), sq=float(k((0, 1.06), (.06, .66), (.13, .92), (.19, 1.07), (.25, 1.))), hsq=float(k((0, 1.04), (.075, .80), (.15, 1.08), (.25, 1.))),
                spine=(k((0, -4), (.06, 26), (.15, 4), (.25, -2)), 0, 0), head=(k((0, -6), (.08, 14), (.16, -8), (.25, -2)), 0, 0), hat=(k((0, 10), (.08, -14), (.17, 8), (.25, 0)), 0, 0),
                arm=[k((0, A(.225, .12, .03)), (.07, A(.255, -.08, .07)), (.15, A(.21, -.20, .04)), (.25, A(.168, -.225, .05)))]*2, hand=[(k((0, -20), (.07, -45), (.16, 20), (.25, 14)), 0, 0)]*2, curl=[k((0, -8), (.25, 18))]*2, shrug=[k((0, 16), (.25, 2))]*2,
                foot=[k((0, A(.03, 0, .02)), (.06, A(.045, 0, .02)), (.25, A(.012, 0, .008))), k((0, A(.03, 0, .0)), (.06, A(.045, 0, -.01)), (.25, A(.012, 0, -.008)))], frot=[(0, 14)]*2, knee=[A(.55, .2, 1)]*2)
def c_slide(t):
    f = t/.3; w = s1(f); v = s1(f+.3)
    return Pose(feet='hips', body=(-88, 0, 0), hip=A(0, -.128+.005*abs(w), .30), sq=1.0, hrot=(0, 9, 3*w), spine=(4, 4, 4*v), neck=(2, 0, 0), head=(15+1.5*w, 10, 4*v), hat=(-10+4*w, 0, 0),
                arm=[A(.215, -.02+.03*v, .165), A(.235, .13-.035*v, .05)], elbow=[A(.6, -.3, -.5)]*2, hand=[(-20+16*v, 0, 0), (-20-16*v, 0, 0)], curl=[-10, -10], shrug=[16, 16],
                foot=[A(.03, .03+.012*w, .205), A(.015, .035-.010*w, .06)], frot=[(-22+10*w, 8), (-6-8*w, 6)])
def c_climb(t):
    f = t/.6; a = c1(f); b = c1(f-.08); h = lambda s: A(.150, .085+.120*s, .235-.075*max(0, 1-abs(s)*1.4)); g = lambda s: A(.045, .075+.075*s, .105-.055*max(0, 1-abs(s)*1.4))
    return Pose(feet='hips', hip=A(.020*a, .02+.016*c1(2*f), .10), sq=1+.035*c1(2*f), hsq=1-.025*c1(2*f-.15), hrot=(-7, 0, -8*a), spine=(-6, -8*a, 13*a), head=(-15, 6*b, -9*b), hat=(-6, 0, 5*b), elbow=[A(.9, -.5, -.1)]*2, arm=[h(a), h(-a)], hand=[(-22, 0, 0)]*2, curl=[62, 62], shrug=[14+12*a, 14-12*a],
                foot=[g(-a), g(a)], frot=[(-14, 24)]*2, knee=[A(.9, .2, .8)]*2)
def c_tumble(t):
    f = t/.8; a = 360*(f + .025*s1(2*f)); w = lambda o, k=1.: s1(f+o)*k                    # everything trails behind the turn
    fl = lambda o: A(.195+.045*s1(f+o), -.02+.17*c1(f+o), .06+.13*s1(2*f+o)); lg = lambda o: A(.045+.05*c1(f+o), .06+.045*s1(f+o), .085*s1(2*f+o+.2))
    return Pose(feet='hips', body=(24*s1(f), 26*c1(f), a), piv=.62, hip=A(0, .06, 0), sq=1+.05*s1(2*f), hsq=1+.05*s1(2*f+.3), hrot=(12*w(.1), 0, 9*w(.3)), spine=(20*w(.2), 10*w(.5), 16*w(.05)), neck=(8*w(.3), 0, 8*w(.0)), head=(18*w(.35), 8*w(.1), 22*w(-.08)), hat=(16*w(.5), 0, 14*w(-.2)),
                arm=[fl(.1), fl(.62)], elbow=[A(.3, -.25, -1.)]*2, hand=[(40*w(.35), 0, 0), (40*w(.85), 0, 0)], curl=[10+16*w(.2), 10+16*w(.7)], shrug=[12+12*w(.1), 12+12*w(.6)], foot=[lg(.15), lg(.6)], frot=[(28+34*w(.4), 0), (28+34*w(.9), 0)])
def c_getup(t):
    k = lambda *q: spline(t, q)
    return Pose(feet='hips' if t < .165 else 'world', body=(k((0, -80), (.07, -90), (.17, -26), (.25, 6), (.33, -3), (.40, 0)), 0, 0), piv=.33, hip=A(0, k((0, -.125), (.07, -.135), (.17, -.10), (.23, -.085), (.32, .028), (.40, -.010)), k((0, .0), (.17, -.02), (.40, 0))), sq=float(k((0, 1), (.08, .86), (.18, .90), (.23, .82), (.31, 1.10), (.40, 1))), hsq=float(k((0, 1), (.1, .92), (.24, .90), (.32, 1.07), (.40, 1))),
                spine=(k((0, 7), (.07, 27), (.17, 30), (.27, 12), (.40, -2)), 0, 0), head=(k((0, 2), (.07, 24), (.17, 14), (.30, -8), (.40, -2)), 0, k((0, 12), (.15, 0), (.25, -7), (.33, 5), (.4, 0))), hat=(k((0, 0), (.15, -14), (.3, 12), (.4, 0)), 0, 0),
                arm=[k((0, A(.27, .02, .0)), (.08, A(.235, .12, .11)), (.17, A(.16, -.03, .23)), (.28, A(.235, -.08, .08)), (.40, A(.168, -.225, .05)))]*2, hand=[(k((0, -10), (.16, 30), (.28, -30), (.40, 14)), 0, 0)]*2, curl=[k((0, 0), (.17, 40), (.40, 18))]*2, shrug=[k((0, 10), (.4, 2))]*2,
                foot=[(k((0, A(.05, .02, .02)), (.07, A(.03, .16, .13)), (.165, A(.03, .06, .06))) if t < .165 else k((.165, A(.02, .0, .05)), (.23, A(.02, 0, .03)), (.40, A(.012, 0, .008)))), (k((0, A(.05, .04, .06)), (.07, A(.03, .15, .11)), (.165, A(.03, .06, .06))) if t < .165 else k((.165, A(.02, .0, .02)), (.23, A(.02, 0, .0)), (.40, A(.012, 0, -.008))))], frot=[(k((0, 20), (.07, 0), (.17, 0), (.4, 0)), 10)]*2 if t < .165 else [(0, 10)]*2)
def c_cheer(t):
    f = (t % .6)/.6; n = 0 if t < .6 - 1e-9 else 1; k = lambda *q: spline(t % .6, q, .6); air = float(k((0, 0), (.13, 0), (.33, 1), (.53, 0))); y = .22*air
    sd = c1(t/1.2 - .27); hi = lambda s: k((0, A(.185, -.03, .14)), (.12, A(.175, -.09, .15)), (.27, A(.205, .185+.03*s, .05)), (.40, A(.215, .175+.03*s, .04)), (.52, A(.20, .05, .12)))
    return Pose(hip=A(0, k((0, -.05), (.11, -.10), (.20, .01), (.34, .23), (.50, .0), (.56, -.06)), 0), sq=float(k((0, .86), (.10, .78), (.20, 1.14), (.34, 1.04), (.48, 1.08), (.56, .88))), hsq=float(k((.02, .88), (.13, .90), (.24, 1.09), (.38, 1.0), (.5, 1.04))),
                hrot=(0, 0, 7*sd*air), spine=(k((0, 8), (.12, 14), (.28, -13), (.42, -8)), 10*sd, -8*sd*air), head=(k((0, 6), (.13, 8), (.30, -17), (.44, -10)), 0, 9*sd), hat=(k((0, -12), (.2, -8), (.36, 14), (.5, 6)), 0, 0), arm=[hi(sd), hi(-sd)], elbow=[A(.9, -.35, -.2)]*2, hand=[(20, 0, 0)]*2, curl=[70, 70], shrug=[8+18*air]*2,
                foot=[A(.025, y+.05*air, -.02-.07*air*(sd > 0)), A(.025, y+.05*air, -.02-.07*air*(sd <= 0))], frot=[(38*air+8*(sd > 0)*air, 14)]*2, knee=[A(.5, .2, 1)]*2)
def c_dance1(t):
    """Side to side: hips one way, both arms swinging the other, a bounce on every beat."""
    b = t/.5; s = spline(t, [(0, 1), (.18, 1.0), (.5, -1), (.68, -1.0), (1.0, 1), (1.18, 1.0), (1.5, -1), (1.68, -1.0)], 2); l = spline(t-.07, [(0, 1), (.18, 1.0), (.5, -1), (.68, -1.0), (1.0, 1), (1.18, 1.0), (1.5, -1), (1.68, -1.0)], 2); bo = -c1(b); up = 1 if t < 1-1e-9 else 0
    v = spline(t, [(0, 0), (.4, 0), (1.0, 1), (1.7, 1)], 2)                          # the second bar goes overhead
    lo = lambda q: A(.135+.10*max(0, q)-.13*max(0, -q), -.17+.05*abs(q), .10+.06*(1-abs(q)) + .05*max(0, -q)); hh = lambda q: A(.205+.06*q, .15+.075*q, .10)
    return Pose(hip=A(.055*s, -.028+.022*bo, 0), sq=1+.045*bo, hsq=1-.035*s1(b-.32), hrot=(0, 14*s, 11*s), spine=(3, -20*s, -17*s), head=(4*bo, 12*l, 13*l), hat=(4*bo, 0, -10*l), arm=[mix(lo(-l), hh(-l), v), mix(lo(l), hh(l), v)], elbow=[A(.8, -.5, -.3)]*2, hand=[(20+18*l, 0, 0), (20-18*l, 0, 0)], curl=[mix(55, 0, v)]*2, shrug=[6+14*v-6*l, 6+14*v+6*l],
                foot=[A(.03, .045*max(0, -s)*max(0, bo), 0), A(.03, .045*max(0, s)*max(0, bo), 0)], frot=[(max(0, -s)*22, 16), (max(0, s)*22, 16)], knee=[A(.5, .2, 1)]*2)
def c_dance2(t):
    """Pulling noodles: stretch the dough wide twice, whirl it, and spin all the way round."""
    k = lambda *q: spline(t, q, 2); yaw = 360*float(sm(1.18, 1.80, t)); pull = float(k((0, 0), (.10, 0), (.26, 1), (.42, .85), (.52, 0), (.62, 0), (.78, 1), (.96, .85), (1.08, .1), (1.9, 0))); sp = float(sm(1.08, 1.24, t)*(1-sm(1.74, 1.95, t)))
    b = -c1(t/.5); sd = float(k((0, 0), (.28, 1), (.5, 0), (.80, -1), (1.05, 0), (1.5, 0))); q = t*2.6
    ar = lambda s: mix(mix(A(.02, -.06, .235), A(.262, .02+.09*sd*s, .10), pull), A(.225, .16+.03*c1(t*2.5+(.25*s)), .03), sp)
    return Pose(body=(0, yaw, 0), hip=A(.035*sd, -.03+.02*b*(1-sp)+.075*math.sin(math.pi*float(sm(1.28, 1.70, t))), 0), sq=1+.05*b*(1-sp)+.05*sp, hsq=1-.04*s1(t/.5-.3)*(1-sp), hrot=(0, 0, 8*sd), spine=(6-12*pull-4*sp, 0, -20*sd), head=(6-16*pull-6*sp, 10*sd, 12*sd+6*sp), hat=(-8*pull, 0, -8*sd-10*sp), arm=[ar(1), ar(-1)], elbow=[A(.9, -.2+.2*sp, -.2)]*2, hand=[(24-34*pull*(1-sp)-20*sp, 0, 0)]*2, curl=[60*(1-sp)]*2, shrug=[8+12*sp]*2,
                foot=[A(.035, 0, .01), A(.035, 0, -.01)] if sp < 1e-3 else [rot('y', yaw) @ (AN+A(.035, 0, .01)) - AN + A(0, .10*math.sin(math.pi*float(sm(1.30, 1.68, t))), 0), MIR*(rot('y', yaw) @ ((AN+A(.035, 0, -.01))*MIR)) - AN + A(0, .10*math.sin(math.pi*float(sm(1.30, 1.68, t)))+.08*sp*math.sin(math.pi*float(sm(1.2, 1.8, t))), 0)],
                frot=[(20*sp, 14+yaw), (30*sp, 14-yaw)], knee=[A(.5, .2, 1)]*2)
def c_wave(t):
    f = t/.5; w = s1(f); l = s1(f-.12); b = c1(t/.75)
    return Pose(hip=A(-.020, -.012+.010*b, 0), sq=1+.02*b, hsq=1-.018*c1(t/.75-.12), hrot=(0, 0, 7), spine=(-3, 0, 11+3*w), head=(-3, 8, 3-5*l), hat=(0, 0, 5*l), arm=[A(.262+.026*w, .118-.012*w, .06), A(.150, -.20, .04+.01*b)], elbow=[A(.5, -.9, -.1), A(1., -.2, -.4)], hand=[(-6, 0, 0) if 0 else (4-34*l, 0, -70), (30, 0, 0)], curl=[-6-10*s1(f-.22), 30], shrug=[26+3*w, 2],
                foot=[A(.02, 0, .01), A(.02, 0, -.01)], frot=[(0, 14)]*2)
def c_sad(t):
    b = s1(t/2); h = spline(t, [(0, 0), (.25, 1), (.42, .3), (.60, 1), (.85, 0), (1.4, 0)], 2); sw = s1(t/2-.1)                        # two sobs, then a sigh
    return Pose(hip=A(.010*sw, -.045-.006*b, -.015), sq=.95+.018*h, hsq=.985+.012*h, hrot=(4, 0, 2*sw), spine=(19-6*h, 0, -2*sw), neck=(4, 0, 0), head=(3-5*h+2*b, 9*sw, 7+5*sw), hat=(9+3*h, 0, 6), arm=[A(.075, -.275+.012*h, .060+.010*sw), A(.075, -.275+.012*h, .060-.010*sw)], elbow=[A(.5, -.4, -.8)]*2, hand=[(8+6*h, 0, 0)]*2, curl=[8, 8], shrug=[-10+13*h]*2,
                foot=[A(-.004, 0, .01), A(-.004, 0, -.008)], frot=[(0, -10), (spline(t, [(0, 0), (.9, 0), (1.15, -16), (1.35, 0), (1.55, -16), (1.8, 0)], 2)*1., -10)], knee=[A(.0, .2, 1)]*2)
def c_laugh(t):
    h = s1(t/.2); l = s1(t/.2-.2); g = spline(t, [(0, 0), (.32, 1), (.62, 1), (.95, 0)], 1.2); sl = spline(t, [(0, 1), (.12, 0), (.3, 1), (.7, 1), (.86, 0), (1.0, 1)], 1.2)
    return Pose(hip=A(0, -.035+.010*h-.02*(1-g), -.02), sq=1+.030*h, hsq=1-.028*l, hrot=(mix(9, -8, g), 0, 2*l), spine=(mix(20, -18, g)+3*h, 0, 4*s1(t/1.2)), head=(mix(-4, -20, g)+4*l, 0, 8*s1(t/1.2+.1)), hat=(6*l-6*g, 0, 0), arm=[A(-.005, -.150+.012*h, .235), A(mix(.05, -.01, g), mix(-.225, -.165, g)+.09*sl*(1-g)+.012*l, .215)], elbow=[A(1., -.3, -.2)]*2, hand=[(38, 0, 0)]*2, curl=[28, 28], shrug=[8+7*h]*2,
                foot=[A(.025, 0, .015), A(.025, 0, -.005)], frot=[(0, 16)]*2, knee=[A(.6, .2, 1)]*2)
CLIPS = [('idle', 3., c_idle), ('run', .5, c_run), ('sprint', .4, c_sprint), ('jump', .35, c_jump), ('flip', .45, c_flip), ('fall', .5, c_fall), ('land', .25, c_land), ('slide', .3, c_slide), ('climb', .6, c_climb), ('tumble', .8, c_tumble),
         ('getup', .4, c_getup), ('cheer', 1.2, c_cheer), ('dance1', 2., c_dance1), ('dance2', 2., c_dance2), ('wave', 1.5, c_wave), ('sad', 2., c_sad), ('laugh', 1.2, c_laugh)]
ONCE = ('jump', 'flip', 'land', 'getup')

# ------------------------------------------------------------------ the GLB
def quat(m):
    t = np.trace(m)
    if t > 0: s = math.sqrt(t+1)*2; q = [(m[2,1]-m[1,2])/s, (m[0,2]-m[2,0])/s, (m[1,0]-m[0,1])/s, s/4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i+1) % 3, (i+2) % 3; s = math.sqrt(max(1+m[i,i]-m[j,j]-m[k,k], 1e-12))*2; q = [0]*4; q[i] = s/4; q[j] = (m[j,i]+m[i,j])/s; q[k] = (m[k,i]+m[i,k])/s; q[3] = (m[k,j]-m[j,k])/s
    q = np.array(q); return q/np.linalg.norm(q)
def qmat(q):
    x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def read_glb(p):
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20+n]), d[20+n+8:]
def accessor(g, b, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype('<'+CT[a['componentType']]); c = NC[a['type']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); st = v.get('byteStride', 0) or t.itemsize*c
    return np.ndarray((a['count'], c), t, b, o, (st, t.itemsize)).copy()
def finish(src, dst):
    """Repack compactly (no texture coordinates; colours and weights in bytes) and add the clips."""
    g, b = read_glb(src); keep, buf, views, acc = {}, bytearray(), [], []
    def put(a, ct, typ, target=None, norm=False, mm=False):
        a = np.ascontiguousarray(a, '<'+CT[ct]); raw = a.tobytes(); w = a.shape[1]*a.itemsize if a.ndim > 1 else a.itemsize; v = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(raw)}
        if target: v['target'] = target
        assert not target or target == 34963 or w % 4 == 0
        buf.extend(raw + b'\0'*(-len(raw) % 4)); views.append(v); q = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(a), 'type': typ}
        if norm: q['normalized'] = True
        if mm: q['min'], q['max'] = np.atleast_1d(a.min(0)).astype(float).tolist(), np.atleast_1d(a.max(0)).astype(float).tolist()
        acc.append(q); return len(acc)-1
    for m in g['meshes']:
        for p in m['primitives']:
            at = p['attributes']; n = {}
            n['POSITION'] = put(accessor(g, b, at['POSITION']), 5126, 'VEC3', 34962, mm=True); n['NORMAL'] = put(accessor(g, b, at['NORMAL']), 5126, 'VEC3', 34962)
            c = accessor(g, b, at['COLOR_0']); c = c/np.iinfo(c.dtype).max if c.dtype.kind == 'u' else c; c = c if c.shape[1] == 4 else np.c_[c, np.ones(len(c))]
            n['COLOR_0'] = put(np.round(np.clip(c, 0, 1)*255), 5121, 'VEC4', 34962, True)
            w = accessor(g, b, at['WEIGHTS_0']); w = w/np.iinfo(w.dtype).max if w.dtype.kind == 'u' else w; q = np.round(w*255); q[np.arange(len(q)), w.argmax(1)] += 255-q.sum(1)
            n['JOINTS_0'] = put(accessor(g, b, at['JOINTS_0']), 5121, 'VEC4', 34962); n['WEIGHTS_0'] = put(q, 5121, 'VEC4', 34962, True); p['attributes'] = n
            for T in p.get('targets', []): T['POSITION'] = put(accessor(g, b, T['POSITION']), 5126, 'VEC3', 34962, mm=True); T.pop('NORMAL', None)
            i = accessor(g, b, p['indices'])[:, 0]; p['indices'] = put(i, 5123 if i.max() < 65535 else 5125, 'SCALAR', 34963)
    for s in g['skins']: s['inverseBindMatrices'] = put(accessor(g, b, s['inverseBindMatrices']), 5126, 'MAT4')
    N = g['nodes']; ix = {n['name']: i for i, n in enumerate(N) if n.get('name') in RP and 'mesh' not in n}; up = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
    LR = {n: qmat(N[i].get('rotation', [0, 0, 0, 1])) for n, i in ix.items()}; LT = {n: A(*N[i].get('translation', [0, 0, 0])) for n, i in ix.items()}; BR, pos = {}, {}
    for n, p, h, _ in BONES:                                                       # rest pose as exported; it must be the one we solve on
        BR[n] = (BR[p] if p else np.eye(3)) @ LR[n]; pos[n] = (pos[p] + BR[p] @ LT[n]) if p else LT[n]; assert np.abs(pos[n]-h).max() < 1e-4, (n, pos[n], h)
    assert np.abs(BR['hips']-np.eye(3)).max() < 1e-4 and np.abs(BR['head']-np.eye(3)).max() < 1e-4
    g['animations'] = []
    for name, dur, fn in CLIPS:
        T = np.append(np.arange(0, dur-.008, 1/30), dur); Q = {n: [] for n in RP}; H, S1, S2 = [], [], []
        for t in T:
            R, S, hp = solve(fn(0. if name not in ONCE and t == dur else float(t)))
            for n in RP: Q[n].append(quat(LR[n] @ (BR[n].T @ R[n] @ BR[n])))
            H.append(hp); S1.append(S['hips']); S2.append(S['head'])
        ti = put(T[:, None], 5126, 'SCALAR', mm=True); C, SA = [], []
        def chan(n, path, data, typ, tim=ti):
            SA.append({'input': tim, 'output': put(data, 5122 if path == 'rotation' else 5126, typ, norm=path == 'rotation'), 'interpolation': 'LINEAR'}); C.append({'sampler': len(SA)-1, 'target': {'node': ix[n], 'path': path}})
        t2 = None
        for n in RP:
            q = np.array(Q[n])
            for i in range(1, len(q)): q[i] *= 1 if q[i] @ q[i-1] >= 0 else -1
            if np.abs(q-q[0]).max() < 1e-4:                                        # it stands still: two keys will do
                t2 = t2 if t2 is not None else put(A(0, dur)[:, None], 5126, 'SCALAR', mm=True); chan(n, 'rotation', np.round(q[[0, 0]]*32767), 'VEC4', t2)
            else: chan(n, 'rotation', np.round(q*32767), 'VEC4')
        chan('hips', 'translation', np.array(H), 'VEC3'); chan('hips', 'scale', np.array(S1), 'VEC3'); chan('head', 'scale', np.array(S2), 'VEC3'); g['animations'].append({'name': name, 'channels': C, 'samplers': SA})
    N[ix['head']]['name'] = 'head_bone'                                            # three.js hands out names once: `head` belongs to the mesh
    for m in g['materials']: m.pop('extensions', None)
    g.pop('extensionsUsed', None); g['accessors'], g['bufferViews'], g['buffers'] = acc, views, [{'byteLength': len(buf)}]
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + bytes(buf))

if __name__ == '__main__':
    parts = build(); tmp = OUT + '.tmp.glb'
    bpy.ops.export_scene.gltf(filepath=tmp, export_format='GLB', export_yup=True, export_texcoords=False, export_normals=True, export_animations=False, export_skins=True, export_influence_nb=4, export_morph=True, export_morph_normal=False, export_try_sparse_sk=False, export_try_omit_sparse_sk=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_def_bones=False, export_cameras=False, export_lights=False)
    finish(tmp, OUT); os.remove(tmp)
    print('chef.glb', os.path.getsize(OUT)//1024, 'KB'); tri = {p.name: sum(len(f)-2 for f in p.F) for p in parts}; print(tri)
    core = sum(tri[n] for n in ('body', 'head', 'eyes', 'brows', 'mouth', 'jacket', 'buttons', 'scarf', 'apron', 'pants', 'shoes'))
    print('dressed: core', core, '+ hair', max(v for k, v in tri.items() if k.startswith('hair_')), '+ hat', max(v for k, v in tri.items() if k.startswith('hat_')))
