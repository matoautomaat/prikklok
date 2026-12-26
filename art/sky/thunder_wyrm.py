"""WOLKENTUIN: the storm dragon of spell 58 (Thunder Wyrm): an own design, a long eastern dragon of black cloud drawn with lightning.

    python3 thunder_wyrm.py     -> web/sky/assets/spell/wyrm.pack      (numpy; then: node art/sky/files.mjs)
Two shapes. head: looks along +z, x to its left, about three long without the antlers. body: a tube of length 1 that the game bends along its way;
x and y are offsets from the middle line, U = how far along it (0 the neck, 1 the tip of the tail).
Colour: red = how near a tip (there the light gathers), green = goes with the lower jaw, blue = 0 body, .5 horn and tooth, 1 eye, alpha = leg, blade or antler (1: no ribs on it)."""
import os, sys, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pack3d import pack
TAU = np.pi*2; ss = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); V3 = lambda *a: np.array(a, float)
class Shape:
    def __init__(s): s.V, s.U, s.C, s.F, s.n = [], [], [], [], 0
    def add(s, V, U, C, F): V = np.asarray(V, float); s.V.append(V); s.U.append(np.asarray(U, float)); s.C.append(np.asarray(C, float)); s.F.append(np.asarray(F, int)+s.n); s.n += len(V)
    def loft(s, P, n, put=lambda p: p, tip=(0, 0), jaw=0, kind=0, own=0, flat=None):
        """rings [z, x, y, half width, half height]; flat(z): how much of the lower half is left"""
        V, U, C = [], [], []; m = len(P)
        for i, (z, x, y, w, h) in enumerate(P):
            for j in range(n+1):
                t = j/n*TAU; c = np.cos(t); hh = h*(flat(z) if flat and c < 0 else 1); V.append(put(V3(x+np.sin(t)*w, y+c*hh, z))); U.append((j/n, i/(m-1))); C.append((tip[0]+(tip[1]-tip[0])*i/(m-1), jaw, kind, own))
        F = [q for i in range(m-1) for j in range(n) for a in [i*(n+1)+j] for q in ((a, a+n+1, a+1), (a+1, a+n+1, a+n+2))]; s.add(V, U, C, F)
    def rod(s, P, r, n, **k):
        """a bent rod through points, r: how thick at each"""
        P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; A = np.cross(T, V3(.31, .2, .93)); A /= np.linalg.norm(A, axis=1)[:, None]; B = np.cross(T, A); i = [0]
        def put(p): q = P[i[0]//(n+1)]+A[i[0]//(n+1)]*p[0]+B[i[0]//(n+1)]*p[1]; i[0] += 1; return q
        s.loft([(0, 0, 0, a, a) for a in r], n, put, **k)
    def blade(s, a, b, wide, thick, **k):
        """a leaf from a to b: wide along `wide`, a little thick"""
        a, b, w = V3(*a), V3(*b), V3(*wide); d = b-a; t = np.cross(d, w); t *= thick/max(1e-9, np.linalg.norm(t)); V = [a-w, a+t, a+w, a-t, a+d*.45-w*.75, a+d*.45+t*.8, a+d*.45+w*.55, a+d*.45-t*.8, b]
        F = [(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]
        s.add(V, [(j/4 % 1, i) for i in (0, .45) for j in range(4)]+[(.5, 1)], [(q, k.get('jaw', 0), k.get('kind', 0), 1) for q in (0, 0, 0, 0, .45, .45, .45, .45, 1)], F)
    def done(s, name):
        V, F = np.concatenate(s.V), np.concatenate(s.F); N = np.zeros_like(V); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
        for i in range(3): np.add.at(N, F[:, i], g)
        k = np.round(V, 4); _, at = np.unique(k, axis=0, return_inverse=True); at = at.ravel(); S = np.zeros((at.max()+1, 3)); np.add.at(S, at, N); N = S[at]; N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
        return {'name': name, 'V': V, 'N': N, 'U': np.clip(np.concatenate(s.U), 0, 1), 'C': np.concatenate(s.C), 'F': F}

# ------------------------------------------------------------------ the head
H = Shape(); low = lambda z: 1-.62*ss(z, -.1, .5)
H.loft([(-1.3, 0, -.05, .5, .54), (-.95, 0, .02, .66, .66), (-.5, 0, .1, .8, .72), (-.1, 0, .13, .83, .68), (.22, 0, .12, .7, .56), (.55, 0, .06, .52, .42), (.95, 0, .0, .41, .32), (1.4, 0, .0, .4, .29), (1.75, 0, .05, .42, .3), (1.98, 0, .06, .34, .23), (2.12, 0, .03, .14, .1)], 16, flat=low)
HINGE = V3(0, -.2, .0); jaw = lambda p: p
H.loft([(-.35, 0, -.3, .5, .2), (.1, 0, -.36, .54, .22), (.55, 0, -.35, .41, .17), (1.0, 0, -.32, .32, .13), (1.45, 0, -.29, .3, .12), (1.72, 0, -.24, .22, .1), (1.86, 0, -.2, .07, .04)], 10, jaw=1)
for m in (-1, 1):
    H.loft([(-.55, m*.7, .74, .015, .02), (-.2, m*.67, .7, .11, .1), (.25, m*.58, .55, .17, .12), (.62, m*.44, .38, .13, .1), (.95, m*.28, .27, .02, .02)], 6)                    # the brow, heavy over the eye
    E = [(.56+.2*np.cos(a), .19*np.sin(a), .1*np.sin(a)) for a in np.linspace(np.pi, 0, 7)]; H.loft([(z, m*(.605-.42*(z-.36)), .31-.12*(z-.36)+.0*w, w*.62+.004, h+.004) for z, w, h in E], 8, kind=1, tip=(1, 1))   # the eye, long and slanting
    H.loft([(1.5, m*.2, .28, .03, .02), (1.68, m*.25, .32, .12, .1), (1.86, m*.25, .3, .1, .08), (1.97, m*.22, .24, .02, .02)], 6)                                                 # the nostril
    # antlers: long, going back, four branches each
    B = np.array([(m*.32, .68, -.25), (m*.5, 1.05, -.62), (m*.78, 1.42, -1.12), (m*.98, 1.68, -1.75), (m*1.02, 1.98, -2.45), (m*.92, 2.42, -3.1)]); H.rod(B, [.15, .125, .105, .085, .06, .008], 6, tip=(.1, 1), kind=.5, own=1)
    for q, d, r in ((1, (m*.12, .62, .34), .07), (2, (m*.62, .5, -.05), .065), (3, (m*.02, .78, .02), .055), (4, (m*.52, .22, -.42), .04)): a = B[q]; d = V3(*d); H.rod([a, a+d*.5+V3(0, .05, -.05), a+d*1.05+V3(0, .16, -.02)], [r, r*.7, .006], 5, tip=(.4, 1), kind=.5, own=1)
    for i in range(6): z = .62+i*.2; H.rod([(m*(.40-.02*i), -.1, z), (m*(.41-.02*i), -.22, z+.02), (m*(.39-.02*i), (-.34, -.27, -.27, -.29, -.33, -.5)[i], z+.03)], [.055 if i < 5 else .08, .036, .004], 4, tip=(0, .7), kind=.5)   # teeth, the front one a fang
    for i in range(5): z = .7+i*.2; H.rod([(m*(.33-.025*i), -.27, z), (m*(.34-.025*i), -.15, z), (m*(.34-.025*i), (-.06, -.05, -.05, -.04, .1)[i], z-.02)], [.05, .032, .004], 4, tip=(0, .7), kind=.5, jaw=1)
    # what streams back from cheek, brow and jaw: blades of cloud with light in the points
    for a, b, w in (((.72, .1, -.1), (1.75, .28, -1.25), (0, .22, .06)), ((.74, -.12, -.25), (1.62, -.22, -1.5), (0, .2, .05)), ((.6, -.34, -.3), (1.2, -.75, -1.45), (0, .17, .05)), ((.72, .42, -.4), (1.55, .85, -1.7), (0, .2, .1)), ((.5, .62, -.6), (.95, 1.12, -2.0), (.12, .16, 0)), ((.18, .74, -.65), (.35, 1.4, -2.05), (.16, .05, .05))): H.blade((m*a[0], a[1], a[2]), (m*b[0], b[1], b[2]), (m*w[0], w[1], w[2]), .06)
    for i, t in enumerate(np.linspace(.35, 2.75, 8)): r = .6+.1*(i % 2); H.blade((m*np.sin(t)*r, .02+np.cos(t)*r, -.85-.12*(i % 3)), (m*np.sin(t)*(1.12+.2*(i % 2)), .06+np.cos(t)*(1.05+.2*(i % 2)), -2.0-.35*(i % 3)), (m*np.cos(t)*.2, -np.sin(t)*.2, .02), .05)
    H.blade((m*.12, -.42, 1.35), (m*.16, -1.0, .75), (m*.07, 0, .1), .03, jaw=1); H.blade((m*.26, -.45, .8), (m*.42, -1.0, .1), (m*.05, 0, .12), .03, jaw=1)                              # the beard

# ------------------------------------------------------------------ the body
SEG, SIDES, LONG = 132, 10, 30.                                                 # LONG: only for how far a leg reaches along it, in thicknesses
thick = lambda u: .62+.38*ss(u, 0, .16) if u < .42 else 1-.97*ss(u, .42, 1.02)**.9
S = Shape(); V, U, C, F = [], [], [], []
for i in range(SEG+1):
    u = i/SEG; r = thick(u)
    for j in range(SIDES+1): t = j/SIDES*TAU; V.append((np.sin(t)*r*.94, np.cos(t)*r*(1 if np.cos(t) > 0 else .9), 0)); U.append((u, j/SIDES)); C.append((0, 0, 0, 0))
    if i < SEG: F += [q for j in range(SIDES) for a in [i*(SIDES+1)+j] for q in ((a, a+1, a+SIDES+1), (a+1, a+SIDES+2, a+SIDES+1))]
S.add(V, U, C, F)
def leaf(u0, u1, a, b, w):                                                      # a blade on the body: root at u0, point at u1
    a, b, w = V3(*a, 0), V3(*b, 0), V3(*w, 0); d = .5*(u1-u0); S.add([a-w, a+w, a, b], [(u0, .1), (u0, .4), (u0+d, .25), (u1, .5)], [(0, 0, 0, 1), (0, 0, 0, 1), (.2, 0, 0, 1), (1, 0, 0, 1)], [(0, 1, 3), (0, 3, 2), (2, 3, 1)])
for i in range(62): u = .012+i*.0156; r = thick(u); leaf(u, u+.03+.012*(i % 3), (0, r*.8), (0, r*(1.95+.45*(i % 3 == 0)) if u < .97 else r*.9), (.16*r, 0))                            # along the back
for m in (-1, 1):
    for i in range(9): u = .915+i*.0085; leaf(u, min(1, u+.06), (0, 0), (m*(.55+.12*(i % 3))*(1-.06*i), .25*np.sin(i*2.1)), (0, .12))                                                  # the plume of the tail
    for u0, back in ((.17, 1), (.52, -.6)):                                     # four short legs, thrown forward, open claws
        r = thick(u0); P = [(m*r*.6, -r*.45, 0), (m*r*1.55, -r*.95, .55), (m*r*2.05, -r*1.75, -.35*back), (m*r*2.2, -r*2.25, -1.1*back)]; n0 = S.n
        S.rod(P, [.5*r, .36*r, .22*r, .2*r], 7, own=1); S.U[-1] = np.c_[u0+S.V[-1][:, 2]/LONG, S.U[-1][:, 0]*.5+.25]; S.V[-1][:, 2] = 0
        for q in range(4): w = (q-1.5)*.42; a = V3(*P[-1]); S.rod([a, a+V3(m*w*.9*r, -.42*r, -.55*back), a+V3(m*w*1.5*r, -1.05*r, -.7*back)], [.13*r, .1*r, .006], 4, tip=(.4, 1), kind=.5, own=1); S.U[-1] = np.c_[u0+S.V[-1][:, 2]/LONG, S.U[-1][:, 0]*.5+.25]; S.V[-1][:, 2] = 0
parts = [H.done('head'), S.done('body')]
b = parts[1]; k = b['C'][:, 3] == 0; b['N'][k] = b['V'][k]/np.maximum(1e-6, np.linalg.norm(b['V'][k], axis=1))[:, None]; b['N'][~k] = (lambda v: v/np.maximum(1e-6, np.linalg.norm(v, axis=1))[:, None])(b['V'][~k]*[1, .35, 0]+[1e-3, 0, 0])
pack(parts, {'jaw': [0, -.2, 0], 'long': LONG}, f'{HERE}/../../web/sky/assets/spell/wyrm.pack')
