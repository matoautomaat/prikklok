"""WOLKENTUIN: the storm dragon of spell 58 (Thunder Wyrm): an own design, a long eastern dragon of black cloud drawn with lightning.

    MESHOPT=<folder of the npm package meshoptimizer> python3 thunder_wyrm.py <head.glb>
        -> web/sky/assets/spell/wyrm.pack and wyrm.webp      (numpy, Pillow; then: node art/sky/files.mjs)
Two shapes. head: looks along +z, x to its left, with mane, antlers and the neck down to where the body begins. body: a tube of length 1 that the game bends along its way;
x and y are offsets from the middle line, U = how far along it (0 the neck, 1 the tip of the tail).
Colour: red = how near a tip (there the light gathers), green = goes with the lower jaw, blue = 0 body, .5 horn and tooth, 1 eye, alpha = leg, blade or antler (1: no ribs on it)."""
import os, sys, json, struct, io, subprocess, numpy as np
from PIL import Image, ImageFilter
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pack3d import pack
OUT = f'{HERE}/../../web/sky/assets/spell'
TAU = np.pi*2; ss = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); V3 = lambda *a: np.array(a, float)
class Shape:
    def __init__(s): s.V, s.U, s.C, s.F, s.n = [], [], [], [], 0
    def add(s, V, U, C, F): V = np.asarray(V, float); s.V.append(V); s.U.append(np.asarray(U, float)); s.C.append(np.asarray(C, float)); s.F.append(np.asarray(F, int)+s.n); s.n += len(V)
    def loft(s, P, n, put=lambda p: p, tip=(0, 0), jaw=0, kind=0, own=0):
        """rings [z, x, y, half width, half height]"""
        V, U, C = [], [], []; m = len(P)
        for i, (z, x, y, w, h) in enumerate(P):
            for j in range(n+1):
                t = j/n*TAU; c = np.cos(t); V.append(put(V3(x+np.sin(t)*w, y+c*h, z))); U.append((j/n, i/(m-1))); C.append((tip[0]+(tip[1]-tip[0])*i/(m-1), jaw, kind, own))
        F = [q for i in range(m-1) for j in range(n) for a in [i*(n+1)+j] for q in ((a, a+n+1, a+1), (a+1, a+n+1, a+n+2))]; s.add(V, U, C, F)
    def rod(s, P, r, n, **k):
        """a bent rod through points, r: how thick at each"""
        P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; A = np.cross(T, V3(.31, .2, .93)); A /= np.linalg.norm(A, axis=1)[:, None]; B = np.cross(T, A); i = [0]
        def put(p): q = P[i[0]//(n+1)]+A[i[0]//(n+1)]*p[0]+B[i[0]//(n+1)]*p[1]; i[0] += 1; return q
        s.loft([(0, 0, 0, a, a) for a in r], n, put, **k)
    def done(s, name):
        V, F = np.concatenate(s.V), np.concatenate(s.F); N = np.zeros_like(V); g = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])
        for i in range(3): np.add.at(N, F[:, i], g)
        k = np.round(V, 4); _, at = np.unique(k, axis=0, return_inverse=True); at = at.ravel(); S = np.zeros((at.max()+1, 3)); np.add.at(S, at, N); N = S[at]; N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
        return {'name': name, 'V': V, 'N': N, 'U': np.clip(np.concatenate(s.U), 0, 1), 'C': np.concatenate(s.C), 'F': F}

# ------------------------------------------------------------------ the head: a model made for this game with a 3D generator, kept outside the repository
UNIT, MID = 4., V3(0, .05, .05)                                                 # so many of ours to one of the model, and what lies in our middle
def read(f):
    b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20+n]); B = b[28+n:]; T = {5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = dict(SCALAR=1, VEC2=2, VEC3=3)
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = K[a['type']]; return np.frombuffer(B, T[a['componentType']], a['count']*c, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, c)
    P = J['meshes'][0]['primitives'][0]; v = J['bufferViews'][J['images'][0]['bufferView']]; o = v.get('byteOffset', 0); A = P['attributes']
    return acc(A['POSITION']).astype(float), acc(A['NORMAL']).astype(float), acc(A['TEXCOORD_0']).astype(float), acc(P['indices']).reshape(-1, 3).astype(int), Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB')
def head(f):
    V, N, U, F, pic = read(f); x, y, z = V.T; ax = abs(x)
    out = (y < -.225) & (z < .12) | (ax > .2) & (y < .2) & (z > .02)            # the end of the neck (our own body goes on from there) and the two whiskers (they are lightning in the game)
    F = F[~out[F].any(1)]; col = np.asarray(pic.resize((1024, 1024), Image.LANCZOS)).astype(float)/255; at = col[np.clip((U[:, 1]*1023), 0, 1023).astype(int), np.clip(U[:, 0]*1023, 0, 1023).astype(int)]
    eye = (np.hypot(np.hypot(ax-.066, y-.106), (z-.2)*.5) < .05) & (at[:, 0] > .5) & (at[:, 1] < .45); horn = ss(at.min(1), .38, .55)*(y > .16)*ss(ax, .05, .08)
    under = .05-(z-.13)*.34-y; jaw = ss(under, -.004, .012)*ss(z, .07, .16)*(y > -.24)*(ax < .15)
    C = np.c_[np.clip(horn*(y-.16)/.3, 0, 1), jaw, np.where(eye, 1, horn*.5), np.ones(len(V))]
    got = json.loads(subprocess.run(['node', f'{HERE}/thunder_simplify.mjs'], input=json.dumps(dict(V=V.round(5).tolist(), A=np.c_[N, U].round(4).tolist(), F=F.tolist(), lock=eye.astype(int).tolist(), count=3900, error=.08)), capture_output=True, text=True, check=True).stdout)
    F = np.array(got).reshape(-1, 3); use, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3)
    # the picture: 512, in alpha (128 dark .. 255) where lightning runs over it: the thin pale lines on dark skin, not the horn and the teeth
    big = np.asarray(pic.resize((1024, 1024), Image.LANCZOS)).astype(float); soft = np.asarray(pic.resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7))).astype(float); m = ss(big.min(2)-soft.min(2), 22, 70)*(1-ss(soft.min(2), 70, 110))*ss(big[..., 2]-big[..., 0], -12, 8)
    a = Image.fromarray((128+127*m).astype('u1')).resize((512, 512), Image.LANCZOS); im = pic.resize((512, 512), Image.LANCZOS); im.putalpha(a); im.save(f'{OUT}/wyrm.webp', quality=80, alpha_quality=70, method=6, exact=True); print('eye', eye.sum(), 'jaw', (jaw > .5).sum(), 'picture', os.path.getsize(f'{OUT}/wyrm.webp'))
    return {'name': 'head', 'V': (V[use]-MID)*UNIT, 'N': N[use], 'U': np.clip(U[use], 0, 1), 'C': C[use], 'F': F}

# ------------------------------------------------------------------ the body
SEG, SIDES, LONG = 96, 9, 30.                                                  # LONG: only for how far a leg reaches along it, in thicknesses
thick = lambda u: .8+.2*ss(u, 0, .12) if u < .42 else 1-.97*ss(u, .42, 1.02)**.9
S = Shape(); V, U, C, F = [], [], [], []
for i in range(SEG+1):
    u = i/SEG; r = thick(u)
    for j in range(SIDES+1): t = j/SIDES*TAU; V.append((np.sin(t)*r*.94, np.cos(t)*r*(1 if np.cos(t) > 0 else .9), 0)); U.append((u, j/SIDES)); C.append((0, 0, 0, 0))
    if i < SEG: F += [q for j in range(SIDES) for a in [i*(SIDES+1)+j] for q in ((a, a+1, a+SIDES+1), (a+1, a+SIDES+2, a+SIDES+1))]
S.add(V, U, C, F)
def leaf(u0, u1, a, b, w):                                                      # a blade on the body: root at u0, point at u1
    a, b, w = V3(*a, 0), V3(*b, 0), V3(*w, 0); d = .5*(u1-u0); S.add([a-w, a+w, a, b], [(u0, .1), (u0, .4), (u0+d, .25), (u1, .5)], [(0, 0, 0, 1), (0, 0, 0, 1), (.2, 0, 0, 1), (1, 0, 0, 1)], [(0, 1, 3), (0, 3, 2), (2, 3, 1)])
for i in range(46): u = .012+i*.021; r = thick(u); leaf(u, u+.036+.014*(i % 3), (0, r*.8), (0, r*(1.95+.45*(i % 3 == 0)) if u < .97 else r*.9), (.16*r, 0))                            # along the back
for i in range(26): u = .002+.012*(i % 4); t = i*2.4; r = thick(u); leaf(u, u+.05+.012*(i % 3), (np.sin(t)*r*.85, np.cos(t)*r*.85), (np.sin(t)*r*1.75, np.cos(t)*r*1.75), (np.cos(t)*.3, -np.sin(t)*.3))   # the mane goes on over the seam
for m in (-1, 1):
    for i in range(9): u = .915+i*.0085; leaf(u, min(1, u+.06), (0, 0), (m*(.55+.12*(i % 3))*(1-.06*i), .25*np.sin(i*2.1)), (0, .12))                                                  # the plume of the tail
    for u0, back in ((.25, 1), (.56, -.6)):                                     # four short legs, thrown forward, open claws
        r = thick(u0); P = [(m*r*.6, -r*.45, 0), (m*r*1.55, -r*.95, .55), (m*r*2.05, -r*1.75, -.35*back), (m*r*2.2, -r*2.25, -1.1*back)]; n0 = S.n
        S.rod(P, [.5*r, .36*r, .22*r, .2*r], 7, own=1); S.U[-1] = np.c_[u0+S.V[-1][:, 2]/LONG, S.U[-1][:, 0]*.5+.25]; S.V[-1][:, 2] = 0
        for q in range(4): w = (q-1.5)*.42; a = V3(*P[-1]); S.rod([a, a+V3(m*w*.9*r, -.42*r, -.55*back), a+V3(m*w*1.5*r, -1.05*r, -.7*back)], [.13*r, .1*r, .006], 4, tip=(.4, 1), kind=.5, own=1); S.U[-1] = np.c_[u0+S.V[-1][:, 2]/LONG, S.U[-1][:, 0]*.5+.25]; S.V[-1][:, 2] = 0
parts = [head(sys.argv[1]), S.done('body')]
b = parts[1]; k = b['C'][:, 3] == 0; b['N'][k] = b['V'][k]/np.maximum(1e-6, np.linalg.norm(b['V'][k], axis=1))[:, None]; b['N'][~k] = (lambda v: v/np.maximum(1e-6, np.linalg.norm(v, axis=1))[:, None])(b['V'][~k]*[1, .35, 0]+[1e-3, 0, 0])
pack(parts, {'long': LONG}, f'{OUT}/wyrm.pack')
