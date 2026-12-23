#!/usr/bin/env python3
"""WOLKENTUIN: the dragons far away in the sky (echo/dragons.js). Everything is modelled and painted here, in plain numpy.

    python3 art/sky/dragons.py            writes web/sky/assets/dragons.pack, dragons.webp and dragons_s.webp

One dragon, long and without wings, jade with a coral mane, antlers and long whiskers; the other kinds are the same body in other
colours (dragons.js). Measures are in R, the half thickness of its body; it is S long and lies stretched along z, nose to +z.
Every point knows where on the spine it hangs (s), and how far it is from that place: across (x), up (y) and along (z). The bend
of the body is worked out in the shader, so nothing here has bones.
  aM = how much it waves (0..1), how far along its own hair it is (0..1), how much it belongs to the head (0..1), what it is (KINDS)
The pack is a gzipped row of numbers: 4 bytes 'DRG1', 4 bytes length, a JSON head, then for every mesh the rows named in it.
"""
import gzip, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'sky', 'assets')
S = 36.0                                   # how long, in R
SCALE, BELLY, MANE, HORN, EYE, HAIR, LEG, WHISKER = range(8)
Q = 700                                    # steps per R
TILE = 9.0                                 # so long is one round of the painted scales
W = H = 1024
# where everything is on the sheet: x, y, w, h
BODY, HEAD, LOCK, CREAM, BONE, IRIS, EAR, PLAIN = (0, 0, 1024, 360), (4, 372, 520, 400), (536, 372, 220, 400), (768, 372, 110, 400), (890, 372, 130, 400), (4, 784, 220, 220), (236, 784, 170, 220), (420, 784, 60, 60)


# ================================================================== the shape
class Shape:
    def __init__(self): self.P, self.A, self.U, self.M, self.F, self.N, self.n = [], [], [], [], [], [], 0
    def add(self, p, s, uv, m, f, n=None):
        """p: x, y, z from its place on the spine; s: that place; m: the four numbers of aM."""
        p = np.asarray(p, float); f = np.asarray(f, int); k = len(p)
        self.P.append(p); self.A.append(np.broadcast_to(np.asarray(s, float), k).copy()); self.U.append(np.asarray(uv, float)); self.M.append(np.broadcast_to(np.asarray(m, float), (k, 4)).copy())
        self.F.append(f + self.n); self.n += k
        if n is None:
            q = p.copy(); q[:, 2] -= self.A[-1]; n = np.zeros_like(q); t = q[f]; c = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0])
            for i in range(3): np.add.at(n, f[:, i], c)
        self.N.append(n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9))
    def done(self): return {k: np.concatenate(getattr(self, k)) for k in 'PAUMFN'}


def grid(n, m, wrap=False):
    """n rows of m points -> triangles; wrap: the last point of a row meets the first."""
    f = []
    for i in range(n-1):
        for j in range(m if wrap else m-1):
            a, b = i*m+j, i*m+(j+1) % m; f += [[a, b, a+m], [b, b+m, a+m]]
    return np.array(f)
def rect(r, u, v): return np.c_[(r[0]+np.asarray(u)*r[2])/W, (r[1]+np.asarray(v)*r[3])/H]
def smooth(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def curve(P, n):
    """A soft line through the points P, in n steps."""
    P = np.asarray(P, float); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); u = np.linspace(0, len(P)-3-1e-6, n); i = u.astype(int); t = (u-i)[:, None]
    a, b, c, d = P[i], P[i+1], P[i+2], P[i+3]; return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)


THICK = np.array([(-1, .72), (0, .74), (3, .73), (8, .92), (13, 1.0), (20, .97), (26, .74), (31, .43), (34.6, .18), (36, .07)])
def thick(s): return np.interp(s, *FINE)
_x = np.linspace(-1, 36, 400); FINE = (_x, gaussian_filter(np.interp(_x, THICK[:, 0], THICK[:, 1]), 14, mode='nearest'))


def body(G, rings, seg):
    s = np.r_[np.linspace(-.5, 30, rings-6), np.linspace(30, S, 7)[1:]]; half = seg//2; a = np.arange(seg+1)/seg*2*np.pi; r = thick(s)[:, None]     # the seam is under the belly
    a = a+np.pi; x = np.sin(a)*r*.95; y = np.cos(a)*r*np.where(np.cos(a) > 0, 1, .93); v = np.abs(((a/np.pi+1) % 2)-1)                               # 0 on the back, 1 under the belly
    p = np.stack([x, y, np.zeros_like(x)], -1).reshape(-1, 3); n = np.stack([np.sin(a)*np.ones_like(r), np.cos(a)*np.ones_like(r), np.zeros_like(x)], -1).reshape(-1, 3)
    ss = np.repeat(s, seg+1); uv = np.c_[ss/TILE, (np.tile(v, rings)*(BODY[3]-4)+2)/H]; m = np.zeros((len(p), 4)); m[:, 2] = smooth(-ss, -3.2, 0); m[:, 3] = SCALE
    f = grid(rings, seg+1); G.add(p, ss, uv, m, f[:, ::-1], n)


SKULL = np.array([  # z, half width, top, bottom, how square
    (-.35, .74, .78, .72, 1.0), (.10, .84, .98, .80, 1.0), (.55, .93, 1.08, .78, .95), (.95, .92, 1.06, .74, .9), (1.30, .84, .98, .68, .86), (1.62, .70, .80, .62, .84), (1.95, .58, .62, .57, .82), (2.30, .50, .52, .52, .80), (2.65, .48, .48, .49, .78),
    (2.95, .52, .51, .47, .78), (3.20, .50, .48, .43, .80), (3.38, .40, .36, .35, .9), (3.50, .20, .17, .18, 1.0)])
def head(G, rings, half):
    z = np.r_[np.linspace(SKULL[0, 0], 3.2, rings-3), 3.36, 3.46, 3.50]; K = [np.interp(z, SKULL[:, 0], SKULL[:, i]) for i in range(1, 5)]; a = np.linspace(-np.pi, np.pi, half*2+1); t = np.abs(a); w, top, bot, e = [k[:, None] for k in K]
    c, si = np.cos(a), np.sin(a); x = w*np.sign(si)*np.abs(si)**e; y = np.where(c > 0, top, bot)*np.sign(c)*np.abs(c)**e; Z = np.repeat(z[:, None], len(a), 1)
    def bump(z0, t0, dz, dt, k): g = k*np.exp(-((Z-z0)/dz)**2-((t-t0)/dt)**2); return g
    d = bump(1.42, .92, .30, .26, .15)+bump(1.60, 1.36, .24, .24, -.09)+bump(3.02, .95, .17, .34, .12)+bump(.75, 1.75, .40, .5, .10)+bump(2.55, 2.0, .7, .3, .04)
    n = np.stack([np.sin(a)*np.ones_like(Z), np.cos(a)*np.ones_like(Z)], -1); x = x+n[..., 0]*d; y = y+n[..., 1]*d; x[-1] *= .3; y[-1] *= .3
    p = np.stack([x, y-.02*Z*Z, Z], -1).reshape(-1, 3); uv = rect(HEAD, (np.clip((Z-SKULL[0, 0])/3.85, 0, 1)).ravel(), (np.repeat(t[None], len(z), 0)/np.pi*.98+.01).ravel()); f = grid(len(z), len(a))
    m = np.zeros((len(p), 4)); m[:, 2] = 1; m[:, 3] = SCALE; G.add(p, 0, uv, m, f[:, ::-1])


def tube(G, line, r, seg, s, reg, kind, m0=0, headw=1, u=(0, 1), flat=1.0, cap=True):
    """A tapered stalk along a line of points."""
    line = np.asarray(line, float); n = len(line); r = np.broadcast_to(np.asarray(r, float), n); T = np.gradient(line, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); ref = np.array([.31, .9, .3]); X = np.cross(ref, T); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(T, X)
    a = np.arange(seg+1)/seg*2*np.pi; d = X[:, None]*np.cos(a)[None, :, None]+Y[:, None]*np.sin(a)[None, :, None]*flat; p = (line[:, None]+d*r[:, None, None]).reshape(-1, 3); k = np.linspace(u[0], u[1], n)
    m = np.zeros((len(p), 4)); m[:, 0] = np.repeat(np.linspace(0, 1, n), seg+1)*m0; m[:, 1] = np.repeat(np.linspace(0, 1, n), seg+1); m[:, 2] = headw; m[:, 3] = kind
    G.add(p, s, rect(reg, np.tile(np.linspace(.05, .95, seg+1), n), np.repeat(k, seg+1)), m, grid(n, seg+1), d.reshape(-1, 3))


def lock(G, line, width, side, s, reg, kind, wave, headw=0, col=(0, 1), spine=False):
    """One lock of hair or one flame of the crest: a flat leaf along a line, wide in the middle and pointed. side: which way it is wide."""
    line = np.asarray(line, float); n = len(line); k = np.linspace(0, 1, n); w = width*(np.sin(np.pi*(k*.82+.10))**.8)*(1-k**3*.55); w[-1] = 0; side = np.broadcast_to(np.asarray(side, float), line.shape); T = np.gradient(line, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); X = side-T*(side*T).sum(1, keepdims=True); X /= np.linalg.norm(X, axis=1, keepdims=True)
    p = np.stack([line-X*w[:, None]*.5, line+X*w[:, None]*.5], 1).reshape(-1, 3)[:-1]; kk = np.repeat(k, 2)[:-1]; uv = rect(reg, col[0]+(col[1]-col[0])*np.r_[np.tile([.06, .94], n-1), .5], .02+.96*kk); f = []
    for i in range(n-1): a = i*2; f += [[a, a+1, a+2]] if i == n-2 else [[a, a+1, a+2], [a+1, a+3, a+2]]
    m = np.zeros((len(p), 4)); m[:, 0] = kk**1.4*wave; m[:, 1] = kk; m[:, 2] = headw; m[:, 3] = kind; ss = np.full(len(p), float(s))
    if spine: ss = np.clip(s-p[:, 2], 0, S+6); over = np.maximum(ss-S, 0); ss -= over; p[:, 2] = -over                                          # the crest bends along with the back
    G.add(p, ss, uv, m, f)


def crest(G, count, steps, big=1):
    R = np.random.RandomState(5); s = 1.0+np.linspace(0, 1, count)**1.0*33.0
    for i, a in enumerate(s):
        r = thick(a); h = (np.interp(a, [0, 4, 10, 18, 27, 34], [1.5, 1.25, .98, 1.02, .78, .46]))*(.80+.42*R.rand())*big; l = h*(1.35+.4*R.rand()); k = np.linspace(0, 1, steps); lean = (-1 if i % 2 else 1)*(.10+.16*R.rand())
        line = np.c_[lean*h*k**1.4, r*.86+h*np.sin(k*1.75)*(.92-.18*k), -l*(k**1.25)*1.08+l*.10]; lock(G, line, l*.50, [0, .55, .85], a, LOCK, MANE, .55, spine=True, col=(R.randint(0, 2)*.5, R.randint(0, 2)*.5+.5) if False else ((.0, .5) if R.rand() < .5 else (.5, 1.)))


def antler(G, seg, steps, near):
    for q in (-1, 1):
        A = curve([(.36*q, .96, .72), (.50*q, 1.52, .42), (.70*q, 2.20, .02), (.98*q, 2.86, -.22), (1.04*q, 3.52, -.10)], steps); tube(G, A, np.linspace(.155, .035, steps)*(1+.12*(np.arange(steps) == 0)), seg, 0, BONE, HORN)
        twigs = [(.34, (.18*q, .62, .52)), (.60, (.34*q, .62, -.42)), (.78, (-.10*q, .42, .42))] if near else [(.36, (.18*q, .70, .52)), (.66, (.34*q, .70, -.30))]
        for k, d in twigs:
            o = A[int(k*(steps-1))]; d = np.array(d); n = 5 if near else 2; t = np.linspace(0, 1, n)[:, None]; tube(G, o+d*t+np.array([0, .16, 0])*t*t, np.linspace(.10, .03, n), seg if near else 3, 0, BONE, HORN, u=(.35, 1))


def leg(G, at, q, seg, steps, near, big=1.0, back=0.0):
    J = np.array([(.55*q, -.30, .15), (.98*q, -.78, -.30), (1.22*q, -1.30, -1.02), (1.16*q, -1.72, -.62), (1.08*q, -2.08, -.02), (1.06*q, -2.26, .34)])*big; J[:, 2] -= back*np.array([0, .1, .3, .5, .6, .7]); r = np.array([.62, .50, .30, .21, .17, .20])*big; line = curve(J, steps); rr = np.interp(np.linspace(0, 5, steps), range(6), r)
    n = steps; T = np.gradient(line, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); X = np.cross([1, 0, 0], T); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(T, X); a = np.arange(seg+1)/seg*2*np.pi; d = X[:, None]*np.cos(a)[None, :, None]+Y[:, None]*np.sin(a)[None, :, None]; p = (line[:, None]+d*rr[:, None, None]).reshape(-1, 3); k = np.repeat(np.linspace(0, 1, n), seg+1)
    m = np.zeros((len(p), 4)); m[:, 0] = k*.35; m[:, 1] = k; m[:, 3] = LEG; G.add(p, at, np.c_[k*.32+(.2 if q > 0 else .5), (np.tile(np.abs(np.linspace(-1, 1, seg+1)), n)*.55+.08)*BODY[3]/H], m, grid(n, seg+1), d.reshape(-1, 3))
    foot = line[-1]
    if near:
        for j, x in enumerate((-.30, -.10, .10, .30)):
            c = foot+np.array([x*.55, 0, .02])*big; e = [c, c+np.array([x*.75, .06, .30])*big, c+np.array([x*1.15, -.06, .56])*big]; toe = curve(e, 4); tube(G, toe, np.array([.13, .12, .10, .085])*big, 4, at, PLAIN, LEG, headw=0, m0=.35)
            t = curve([e[2], e[2]+np.array([x*.18, -.03, .16])*big, e[2]+np.array([x*.22, -.20, .26])*big], 3); tube(G, t, np.array([.08, .055, .006])*big, 3, at, BONE, HORN, headw=0, u=(.2, .5))
            G.M[-1][:, 0] = G.M[-2][:, 0] = .35; G.M[-1][:, 1] = G.M[-2][:, 1] = 1
        for j in range(3): c = line[int(.42*(steps-1))]; k_ = np.linspace(0, 1, 4)[:, None]; lock(G, c+np.array([.05*q, .10*j-.10, 0])*big+(np.array([.10*q, .28-.26*j, -1.05+.1*j])*big)*k_, .34*big, [0, 1, .2], at, LOCK, MANE, .3, col=(.0, .5))
    else: k_ = np.linspace(0, 1, 3)[:, None]; lock(G, foot+(np.array([0, -.18, .75])*big)*k_, .5*big, [1, 0, 0], at, PLAIN, LEG, .3); lock(G, line[int(.42*(steps-1))]+(np.array([.10*q, .10, -1.1])*big)*k_, .5*big, [0, 1, .2], at, LOCK, MANE, .3)


def hair(G, near):
    R = np.random.RandomState(11); st = 6 if near else 4
    rows = [(.62, 11, 2.7, 1.0), (.10, 13, 3.2, 1.12), (-.45, 9, 3.0, .9)] if near else [(.45, 7, 2.9, 1.5), (-.25, 5, 3.0, 1.4)]
    for z0, n, ln, wd in rows:                                                                                                                           # the mane, round the back of the head: coral above, cream at the cheeks
        for i in range(n):
            a = (i/(n-1)*2-1)*(2.15 if z0 < .3 else 2.35) if n > 1 else 0; low = abs(a) > 1.35; l = ln*(.82+.36*R.rand())*(.72 if low else 1); r = .80+.10*R.rand(); o = np.array([np.sin(a)*r, np.cos(a)*r*(1.12 if abs(a) < 1.2 else .92), z0]); out = np.array([np.sin(a), np.cos(a), 0]); k = np.linspace(0, 1, st)[:, None]
            line = o+out*(np.sin(k*2.0)*l*.36+.02)+np.array([0, 0, -1])*(k**1.12*l)+np.array([0, .10, 0])*k*k*l; t = np.array([np.cos(a), -np.sin(a), 0]); lock(G, line, .62*wd*(.85+.3*R.rand()), t+out*.35*(1 if i % 2 else -1), 0, CREAM if low else LOCK, HAIR if low else MANE, .8, headw=1, col=((0, .5) if i % 2 else (.5, 1)))
    if near:
        for q in (-1, 1):
            for i, (y, z, l) in enumerate([(-.10, .95, 1.25), (-.34, 1.15, 1.10), (-.52, .80, 1.35), (.14, .72, 1.1)]): k = np.linspace(0, 1, 4)[:, None]; lock(G, np.array([.82*q, y, z])+np.array([.40*q, -.12, -1])*k*l+np.array([.10*q, -.06, 0])*np.sin(k*3), .42, [0, 1, .15], 0, CREAM, HAIR, .55, headw=1)      # whiskers of the cheek
            for i, (z, y) in enumerate([(1.62, .78), (1.42, .86), (1.20, .92)]): k = np.linspace(0, 1, 4)[:, None]; lock(G, np.array([.50*q, y-.08, z])+np.array([.34*q, .20+.05*i, -.75])*k*.95, .24, [.5*q, .9, 0], 0, CREAM, HAIR, .3, headw=1)                                                            # the eyebrow
    for i in range(5 if near else 2):                                                                                                                    # the beard
        x = (i-2)*.13 if near else (i-.5)*.3; k = np.linspace(0, 1, 5 if near else 3)[:, None]; l = 1.25-.12*abs(i-2); lock(G, np.array([x, -.52, 2.75-.12*abs(i-2)])+np.array([x*.5, -1, -.35])*k*l+np.array([0, 0, -.35])*k*k, .30 if near else .55, [1, 0, .3], 0, CREAM, HAIR, .7, headw=1)
    n = 11 if near else 5
    for i in range(n):                                                                                                                                  # the tuft of the tail
        a = i/n*2*np.pi+.4; l = 4.2*(.7+.5*R.rand()); k = np.linspace(0, 1, 7 if near else 4)[:, None]; out = np.array([np.sin(a)*.8, np.cos(a), 0]); line = np.array([0, 0, .9])+out*.10+out*np.sin(k*2.3)*l*.20+np.array([0, 0, -1])*k*l; lock(G, line, (.85 if near else 1.3)*(.8+.4*R.rand()), np.array([np.cos(a), -np.sin(a)*.8, 0]), S, CREAM if i % 3 else LOCK, HAIR if i % 3 else MANE, 1, col=((0, .5) if i % 2 else (.5, 1)))


def whiskers(G, steps, seg):
    for q in (-1, 1):
        L = curve([(.44*q, .06, 2.92), (1.15*q, -.12, 3.35), (2.05*q, .10, 2.7), (2.35*q, .55, 1.0), (1.9*q, .75, -1.2), (2.1*q, .55, -3.6), (2.9*q, .85, -5.6), (3.2*q, 1.3, -7.6)], steps); tube(G, L, np.linspace(.085, .018, steps), seg, 0, PLAIN, WHISKER, m0=1)


def eyes(G, n):
    for q in (-1, 1):
        c, nrm = np.array([.665*q, .40, 1.60]), np.array([.86*q, .26, .42]); nrm /= np.linalg.norm(nrm); f = np.cross([0, 1, 0], nrm)*q; f /= np.linalg.norm(f); up = np.cross(nrm*q, f)*1.0; up *= np.sign(up[1]); P, U, F = [c+nrm*.115], [(.5, .5)], []                       # f: to the nose
        for i in range(n): a = i/n*2*np.pi; x, y = np.cos(a), np.sin(a); fwd = f if f[2] > 0 else -f; P.append(c+fwd*x*.27+up*y*.19); U.append((.5+x*.48, .5-y*.48)); F.append([0, i+1, (i+1) % n+1] if q > 0 else [0, (i+1) % n+1, i+1])
        m = np.zeros((len(P), 4)); m[:, 2] = 1; m[:, 3] = EYE; U = np.array(U); G.add(P, 0, rect(IRIS, U[:, 0], U[:, 1]), m, F, np.repeat(nrm[None], len(P), 0))
def ears(G, n):
    for q in (-1, 1):
        k = np.linspace(0, 1, n)[:, None]; line = np.array([.74*q, .66, .50])+np.array([1.0*q, .42, -.62])*k*1.25; lock(G, line, .52, [.1*q, .85, .5], 0, EAR, SCALE, .12, headw=1)
        if n > 3: lock(G, line-np.array([0, .02, .10]), .60, [.1*q, .8, .6], 0, BODY_BIT, SCALE, .12, headw=1)
BODY_BIT = (100, 60, 120, 90)


def build(near):
    G = Shape()
    if near:
        body(G, 88, 14); head(G, 21, 10); antler(G, 6, 9, True); ears(G, 5); eyes(G, 12); hair(G, True); crest(G, 46, 6); whiskers(G, 26, 3)
        for at, z, b in ((8.6, 1.0, .1), (20.5, 1.08, .5)):
            for q in (-1, 1): leg(G, at+.25*q, q, 8, 11, True, z, b)
    else:
        body(G, 46, 7); head(G, 9, 4); antler(G, 3, 4, False); eyes(G, 5); hair(G, False); crest(G, 24, 4, 1.22); whiskers(G, 10, 3)
        for at, z, b in ((8.6, 1.1, .1), (20.5, 1.18, .5)):
            for q in (-1, 1): leg(G, at+.25*q, q, 4, 5, False, z, b)
    return G.done()


def pack(meshes, dst):
    head, blob = {'S': S, 'Q': Q, 'meshes': []}, b''
    for name, g in meshes:
        n, f = len(g['P']), len(g['F']); X = np.c_[np.round(g['P']*Q), np.round(g['A']*Q)].astype('<i2'); U = np.round(np.clip(g['U'], 0, 7.99)*8192).astype('<u2'); N = np.round(g['N']*127).astype('i1'); M = np.c_[np.round(np.clip(g['M'][:, :3], 0, 1)*255), g['M'][:, 3]*32].astype('u1'); I = g['F'].astype('<u2')
        rows = []
        for a in (X, U): d = np.diff(a.astype(np.int64), axis=0, prepend=0).astype(np.int64) & 65535; d = d.T.ravel(); rows += [(d & 255).astype('u1').tobytes(), (d >> 8).astype('u1').tobytes()]                 # small steps, low and high bytes apart: half the size
        rows += [(np.diff(a.astype(int), axis=0, prepend=0) & 255).astype('u1').T.ravel().tobytes() for a in (N, M)]; d = (np.diff(I.ravel().astype(int), prepend=0) & 65535); rows += [(d & 255).astype('u1').tobytes(), (d >> 8).astype('u1').tobytes()]
        blob += b''.join(rows); head['meshes'].append([name, n, f]); print(name, n, 'points', f, 'triangles')
    j = json.dumps(head, separators=(',', ':')).encode(); raw = b'DRG1'+struct.pack('<I', len(j))+j+blob; z = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(z); print(dst, len(raw), '->', len(z))


# ================================================================== the sheet
def col(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)/255
def noise(h, w, s, seed, wrap=True):
    a = gaussian_filter(np.random.RandomState(seed).rand(h, w), s, mode=['nearest', 'wrap'] if wrap else 'nearest'); a -= a.mean(); return a/(a.std()*2.2)
def mix(a, b, k): return a+(b-a)*np.clip(k, 0, 1)[..., None]
JADE, DARK, LIGHT, PEARL, CREAMC, OCHRE, CORAL, RED, ROSE, GOLD, BARK, INK = map(col, ['#86BFA2', '#4F937B', '#B7DCC2', '#E4F3E6', '#F5EBDA', '#CDB28A', '#E8705F', '#C8443F', '#F9C2A8', '#C79B58', '#7C5B34', '#3E4A4E'])


def paint_body():
    w, h = BODY[2], BODY[3]; y, x = np.mgrid[0:h, 0:w].astype(float); v = y/h; out = np.zeros((h, w, 3)); glow = np.zeros((h, w)); nx, ph = 28, 27.0; px = w/nx; top = np.full((h, w), -1.0); tone = np.zeros((h, w)); d_ = np.zeros((h, w)); got = np.zeros((h, w), bool); R = np.random.RandomState(3); T = R.rand(64, nx)
    row = np.floor(y/ph).astype(int)
    cand = [(dc, dr) for dc in np.arange(-3, 2) for dr in (-1, 0, 1)]; order = []
    for dc, dr in cand:
        r = row+dr; off = (r % 2)*.5; c = np.floor(x/px-off)+dc; cx = (c+off)*px; order.append((dc, dr, r, c, cx))
    best = np.full((h, w), 1e9)
    for dc, dr, r, c, cx in order:                                                                                                                      # the scale nearest to the head lies on top
        cy = (r+.5)*ph; a, b = px*1.32, ph*.98; e = np.sqrt(((x-cx)/a)**2+((y-cy)/b)**2); ok = (e < 1) & (x > cx-px*.2) & (cx < best); best = np.where(ok, cx, best); d_ = np.where(ok, 1-e, d_); tone = np.where(ok, T[r % 64, c.astype(int) % nx], tone); top = np.where(ok, (x-cx)/a, top)
    base = mix(mix(np.broadcast_to(DARK, (h, w, 3)), JADE, smooth(v, .0, .26)), LIGHT, smooth(v, .30, .66)*.8); n1, n2 = noise(h, w, 26, 1), noise(h, w, 7, 2)
    c = base*(1+.10*(tone-.5)[..., None])*(1+.09*n1[..., None]); c = mix(c, c*np.array([.66, .80, .84]), smooth(top, .55, -.05)*.75)                                 # its root lies in the shade of the one before
    c = mix(c, PEARL, smooth(d_, .30, .10)*(.30+.35*tone)*smooth(top, .2, .8)); c = mix(c, PEARL, (smooth(tone, .72, .95)*smooth(d_, .1, .5)*.35))                                       # its rim catches the light, some shine like pearl
    c = mix(c, INK*.55+DARK*.45, smooth(d_, .085, .015)*.70); glow += smooth(d_, .22, .06)*smooth(top, .2, .8)*.45
    # the belly: broad plates
    bx = 14; pw = w/bx; bend = (v-.70)/.30; q = (x/pw+.55*bend**2) % 1; plate = mix(np.broadcast_to(CREAMC, (h, w, 3))*(1+.03*n2[..., None]), OCHRE, smooth(q, .30, 0)*.42); plate = mix(plate, np.ones(3), smooth(q, .60, .95)*.35); plate = mix(plate, OCHRE*.72, np.maximum(smooth(q, .035, 0), smooth(q, .975, 1))*.75); plate = mix(plate, JADE, smooth(v, .80, .70)*.30)
    edge = .705+.018*np.cos(x/pw*2*np.pi)+.008*n2; k = smooth(v, edge-.010, edge+.012); c = mix(c, plate, k); c = mix(c, OCHRE*.75, np.exp(-((v-edge)/.010)**2)*.55); glow = glow*(1-k)+k*np.maximum(smooth(q, .10, 0), smooth(q, .93, 1))*.30
    for i in range(9):                                                                                                                                  # pale spots in a row along the back
        cx, cy = (i+.5+.12*R.rand())*w/9, h*(.17+.035*(i % 2)); r = 11+4*R.rand(); e = np.hypot(np.minimum(np.abs(x-cx), w-np.abs(x-cx))/1.35, y-cy)/r; m = smooth(e, 1.05, .82); c = mix(c, INK*.4+DARK*.6, smooth(e, 1.35, 1.0)*.4); c = mix(c, CREAMC*1.02, m); glow = np.maximum(glow, m)
    return np.clip(c*(1+.05*(n2*(1-k*.85))[..., None]), 0, 1), np.clip(glow, 0, 1)


def paint_head():
    w, h = HEAD[2], HEAD[3]; y, x = np.mgrid[0:h, 0:w].astype(float); u, v = x/w, y/h; z = u*3.85-.35; n1, n2 = noise(h, w, 22, 4, 0), noise(h, w, 6, 5, 0); g = np.zeros((h, w))
    c = mix(np.broadcast_to(DARK*.5+JADE*.5, (h, w, 3)), JADE, smooth(v, .0, .2)); c = mix(c, LIGHT, smooth(z, 1.4, 2.6)*smooth(v, .42, .1)*.75); c = mix(c, LIGHT, smooth(v, .30, .55)*.55)
    px, ph = 21.0, 17.0; row = np.floor(y/ph); off = (row % 2)*.5; cx = (np.floor(x/px-off)+.5+off)*px; e = np.hypot((x-cx)/px, (y-(row+.5)*ph)/ph); s = smooth(z, 1.7, .5); c = mix(c, PEARL, smooth(e, .30, .44)*.35*s); c = mix(c, DARK*.7+INK*.2, smooth(e, .45, .56)*.55*s)              # small scales at the back of the head
    jaw = .605-.05*smooth(z, 1.2, 3.0)+.05*smooth(z, 3.1, 3.5); k = smooth(v, jaw-.02, jaw+.05); c = mix(c, mix(np.broadcast_to(CREAMC, (h, w, 3)), OCHRE, smooth(v, .8, 1)*.25), k); mouth = .600-.045*smooth(z, 1.3, 2.7)+.012*np.sin(z*3.2)
    c = mix(c, col('#7A4038'), np.exp(-((v-mouth)/.0085)**2)*smooth(z, 1.28, 1.5)*.92); c = mix(c, ROSE, np.exp(-((v-mouth-.03)/.02)**2)*smooth(z, 1.5, 2.4)*.45); c = mix(c, col('#7A4038'), np.exp(-(((z-1.32)/.05)**2+((v-mouth+.012)/.016)**2))*.8)              # the mouth, with a small smile
    nose = np.exp(-(((z-3.10)/.20)**2+((v-.30)/.09)**2)); c = mix(c, col('#E3B7A0'), smooth(z, 2.8, 3.25)*.75*smooth(v, .55, .4)); hole = ((z-3.13)/.085)**2+((v-.335)/.036)**2; c = mix(c, col('#5B332E'), smooth(hole, 1.25, .7)); c = mix(c, PEARL, np.exp(-(((z-3.02)/.09)**2+((v-.23)/.03)**2))*.6)
    eye = ((z-1.60)/.40)**2+((v-.375)/.082)**2; c = mix(c, INK*.7+DARK*.3, smooth(eye, 1.35, .7)*.80); c = mix(c, col('#E8A58C'), np.exp(-(((z-1.72)/.35)**2+((v-.50)/.05)**2))*.45)                                                                     # dark round the eye, a blush under it
    c = mix(c, PEARL, np.exp(-((v)/.05)**2)*smooth(z, 1.5, 2.4)*.5); R = np.random.RandomState(8)
    for i in range(16): a, b, r = .2+1.1*R.rand(), .06+.22*R.rand(), .028+.02*R.rand(); q = np.hypot(z-a, (v-b)*3.0)/r; m = smooth(q, 1.1, .8); c = mix(c, CREAMC, m*.9); g = np.maximum(g, m)
    calm = 1-smooth(v, jaw-.02, jaw+.05)*.85; return np.clip(c*(1+.09*(n1*calm)[..., None])*(1+.05*(n2*calm)[..., None]), 0, 1), g


def paint_lock(r, root, mid, tip, seed, line):
    w, h = r[2], r[3]; y, x = np.mgrid[0:h, 0:w].astype(float); v = y/h; half = (x/(w/2)) % 1; two = (x > w/2)*7.3; R = np.random.RandomState(seed); s = np.zeros((h, w))
    for i in range(7): f, a, p = R.uniform(5, 26), R.uniform(.4, 1), R.uniform(0, 6.3); s += a*np.sin(half*f+two+p+v*R.uniform(-2, 2))/7
    s = s/s.std()*.5; c = mix(np.broadcast_to(root, (h, w, 3)), mid, smooth(v, .02, .45)+s*.14); c = mix(c, tip, smooth(v, .50, 1.0)+s*.18); c = mix(c, np.minimum(c*1.28+.08, 1), smooth(s, .2, .9)*.55); c = mix(c, c*np.array([.78, .66, .70]), smooth(-s, .3, 1.0)*.55); e = np.minimum(half, 1-half)*2
    c = mix(c, line, smooth(e, .17, .07)*.62); return np.clip(c, 0, 1), np.clip(smooth(v, .55, 1)*.55+smooth(s, .4, 1)*.2, 0, 1)


def paint_rest(A, L):
    def put(r, c, g): A[r[1]:r[1]+r[3], r[0]:r[0]+r[2]] = c; L[r[1]:r[1]+r[3], r[0]:r[0]+r[2]] = g
    put(LOCK, *paint_lock(LOCK, ROSE*.6+CREAMC*.4, CORAL, RED*.6+CORAL*.4, 21, RED*.72)); put(CREAM, *paint_lock(CREAM, CREAMC*.96, col('#FBF3E6'), col('#F0A08C'), 22, OCHRE*.72))
    w, h = BONE[2], BONE[3]; y, x = np.mgrid[0:h, 0:w].astype(float); v, u = y/h, x/w; n = noise(h, w, 5, 9, 0); c = mix(mix(np.broadcast_to(BARK, (h, w, 3)), GOLD, smooth(v, .0, .3)), col('#F3DDAA'), smooth(v, .5, 1.)*.8); c = mix(c, c*.72, smooth(np.sin(v*62+n*1.6), .55, .95)*.5*smooth(v, .75, .2)); c = mix(c, col('#FFF1CC'), np.exp(-((u-.35)/.10)**2)*.45); put(BONE, np.clip(c*(1+.08*n[..., None]), 0, 1), np.clip(smooth(v, .6, 1), 0, 1)*.8)
    w, h = IRIS[2], IRIS[3]; y, x = np.mgrid[0:h, 0:w].astype(float); a, b = (x/w-.5)*2, (y/h-.5)*2; lid = 1-(b/.80)**2-(a/1.0)**2; c = np.broadcast_to(INK*.45, (h, w, 3)).copy(); white = smooth(lid, .0, .10); c = mix(c, col('#FFF8E8'), white); r = np.hypot((a-.12)/.80, b)/.70; iris = smooth(r, 1.02, .92)*white; rad = .5+.5*np.sin(np.arctan2(b, a-.12)*23); amber = mix(np.broadcast_to(col('#C9831F'), (h, w, 3)), col('#FFD964'), smooth(b, -.4, .6)*.8+.15*rad); c = mix(c, amber, iris)
    c = mix(c, col('#6B3E12'), smooth(np.abs(r-.95), .10, .02)*white*.8); c = mix(c, col('#1E1712'), smooth(np.hypot((a-.12)/.44, b/.54), 1.06, .92)*white); c = mix(c, np.ones(3), smooth(np.hypot(a+.14, b+.24), .22, .16)*white); c = mix(c, INK*.4, smooth(b, -.42, -.74)*.9); put(IRIS, c, np.clip(iris, 0, 1))
    w, h = EAR[2], EAR[3]; y, x = np.mgrid[0:h, 0:w].astype(float); v, u = y/h, np.abs(x/w-.5)*2; c = mix(np.broadcast_to(col('#EDB6A4'), (h, w, 3)), col('#C87F74'), smooth(u, .5, 0)*.5+.2*v); c = mix(c, JADE, smooth(u, .52, .80)); c = mix(c, DARK*.8, smooth(u, .86, .97)*.7); put(EAR, c, 0*v)
    y, x = np.mgrid[0:PLAIN[3], 0:PLAIN[2]].astype(float); put(PLAIN, mix(np.broadcast_to(LIGHT, (PLAIN[3], PLAIN[2], 3)), CREAMC, 0*x+.55), 0*x+.25)


def sheet():
    A, L = np.zeros((H, W, 3))+JADE, np.zeros((H, W)); c, g = paint_body(); A[:BODY[3]], L[:BODY[3]] = c, g; A[BODY[3]:BODY[3]+10], L[BODY[3]:BODY[3]+10] = c[-1:], g[-1:]
    c, g = paint_head(); A[HEAD[1]:HEAD[1]+HEAD[3], HEAD[0]:HEAD[0]+HEAD[2]] = c; L[HEAD[1]:HEAD[1]+HEAD[3], HEAD[0]:HEAD[0]+HEAD[2]] = g; paint_rest(A, L)
    a = np.dstack([A, .5+.5*L]); im = Image.fromarray(np.round(a*255).astype('u1'), 'RGBA'); big = os.path.join(OUT, 'dragons.webp'); im.save(big, 'WEBP', quality=86, method=6, exact=True, alpha_quality=80)
    small = Image.merge('RGBA', [k.resize((768, 768), Image.LANCZOS) for k in im.split()]); small.save(big.replace('.webp', '_s.webp'), 'WEBP', quality=80, method=6, exact=True, alpha_quality=70); print('sheet', os.path.getsize(big), 'small', os.path.getsize(big.replace('.webp', '_s.webp'))); return im


if __name__ == '__main__':
    pack([('near', build(True)), ('far', build(False))], os.path.join(OUT, 'dragons.pack')); im = sheet()
    if len(sys.argv) > 1: im.convert('RGB').save(sys.argv[1])
