"""ECHO ISLES - from a raw 3D shape to a creature that lives. Nothing is modelled or painted here: the shape and its picture are ready
(<raw>/<id>_a.glb young, <id>_b.glb grown). The kit turns it, brings it down to three levels of detail, places bones, works out how
the skin follows them, finds the eyes, cleans the colours and writes web/sky/assets/beasts/<id>.pack.

A NEW CREATURE IN TEN STEPS (P = the python with numpy, scipy, pillow, meshoptimizer; everything from the folder art/sky/beasts)
 1. P kit.py look <id>          -> <id>_look.jpg: front, side and top of both forms on a grid. All numbers you write are read from that grid:
                                   x = its left, y = up from the ground, z = to the nose; the whole shape is about 1. Nose the wrong way: `turn=180`.
 2. Copy bambas.py (legs) or porsela.py (crab, stiff parts) to <id>.py; `tall` = height in metres with ears and horns; `mid` = the z on the
    grid round which it turns (between the feet), when that is not 0.
 3. Bones, one a line: name parent x y z, for an end also  > x y z  (its tip). Names and order: top of web/sky/echo/beasts/_move.js.
    Write only the left one (fl1, ear_l, wl1, pl1): the right one is made by itself, unless you write it too. At most 26. Put each
    joint in the middle of the flesh; a foot (fl3) goes where the ankle is, its tip at the toes.
 4. `eye=(x, y, z)` roughly, `eyew=(half width, half height)` generously: the kit finds the exact place, size, direction and lid colour.
 5. `stiff={'x_vase': lambda p, c: p[:, 1] > 0.5}` for parts that never bend (p places, c colours 0..1): vase, horns, gems, teapot lid.
    `shine` and `glow` = lambda p, c: 0..1  for what gleams (glaze, copper, crystal) or gives light (flame, mushrooms).
 6. P <id>.py                   -> writes the pack and <id>_bones.jpg (bones and who owns which piece of skin, by colour). Look for
                                   a colour where it does not belong; move that bone, or make the piece stiff. A few seconds each time.
 7. Copy web/sky/echo/beasts/bambas.js to <id>.js: gait, springs of what hangs loose, idles, attack and special as key poses.
 8. node sheet.cjs <id>         -> <id>_sheet.jpg: stand, walk, call, happy, sleep, attack, from the side, both forms, in the real game light.
 9. Colours next to the drawing: `light` (1.1 = lighter), `vivid` (1.1 = more colour), `lift` (0..1: takes painted shadows out).
10. The kit prints triangles, bones and size: near at most 7000, far 1200, 26 bones, 200 kB for both forms. Lower `near` when too big. Done.
Pictures go to $EI_OUT (or the temp folder), raw shapes come from $EI_RAW."""
import os, sys, io, json, struct, gzip, tempfile, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{HERE}/../../..')
RAW = os.environ.get('EI_RAW', '/tmp/claude-0/s/315604982439/scratchpad/isles/raw'); OUT = os.environ.get('EI_OUT', f'{tempfile.gettempdir()}/ei_beasts'); os.makedirs(OUT, exist_ok=True)
unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

# ------------------------------------------------------------------ the raw shape
class Shape:
    """V places (y from the ground, middle in x and z), U where on the picture, F triangles, W: which point is the same place, img the picture"""
    def __init__(self, name, turn=0, tip=0, warp=None):
        b = open(f'{RAW}/{name}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20+n]); B = b[28+n:]
        view = lambda i: (lambda v: B[v.get('byteOffset', 0):v.get('byteOffset', 0)+v['byteLength']])(g['bufferViews'][i])
        def acc(i):
            a = g['accessors'][i]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
            v = np.frombuffer(view(a['bufferView'])[a.get('byteOffset', 0):], t, a['count']*w); return v.reshape(-1, w) if w > 1 else v
        p = g['meshes'][0]['primitives'][0]; V = acc(p['attributes']['POSITION']).astype(float); self.U = acc(p['attributes']['TEXCOORD_0']).astype(float); self.F = acc(p['indices']).astype(np.int64).reshape(-1, 3)
        for a, i, j in ((turn, 0, 2), (tip, 2, 1)):                     # turned round the upright axis; tipped with the nose up
            c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); V[:, [i, j]] = np.c_[V[:, i]*c+V[:, j]*s, V[:, j]*c-V[:, i]*s]
        lo, hi = V.min(0), V.max(0); self.V = V-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2]; self.h = hi[1]-lo[1]; self.V = self.V if warp is None else warp(self.V) # warp: moves the points, before anything is measured
        self.img = Image.open(io.BytesIO(view(g['images'][g['textures'][0]['source'] if 'textures' in g else 0]['bufferView']))).convert('RGB'); self.pix = np.asarray(self.img, float)/255
        _, at, self.W = np.unique(np.round(self.V*8192).astype(int), axis=0, return_index=True, return_inverse=True); self.W = self.W.ravel(); self.P = self.V[at]; self.FW = self.W[self.F]; self.F = self.F[(self.FW[:, 0] != self.FW[:, 1]) & (self.FW[:, 1] != self.FW[:, 2]) & (self.FW[:, 0] != self.FW[:, 2])]; self.FW = self.W[self.F]
        a, b2, c = (self.P[self.FW[:, i]] for i in range(3)); N = np.zeros_like(self.P); cr = np.cross(b2-a, c-a)
        for i in range(3): np.add.at(N, self.FW[:, i], cr)
        self.N = unit(N); self.C = self.colour(self.U); E = np.r_[self.FW[:, [0, 1]], self.FW[:, [1, 2]], self.FW[:, [2, 0]]]; n = len(self.P)
        A = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; self.near = sp.diags(1/np.maximum(A.sum(1).A1 if hasattr(A.sum(1), 'A1') else np.asarray(A.sum(1)).ravel(), 1)) @ A
    def colour(self, U):
        h, w = self.pix.shape[:2]; return self.pix[np.clip((U[:, 1]*h).astype(int), 0, h-1), np.clip((U[:, 0]*w).astype(int), 0, w-1)]
    def dots(self, step):
        """Dots all over the skin, at most `step` apart: place, direction, colour, and how each sits in its triangle."""
        A, B, C = (self.V[self.F[:, i]] for i in range(3)); n = np.ceil(np.maximum(np.maximum(np.linalg.norm(A-B, axis=1), np.linalg.norm(B-C, axis=1)), np.linalg.norm(C-A, axis=1))/step).astype(int); o = []
        for k in np.unique(n):
            i, j = np.meshgrid(np.arange(k+1), np.arange(k+1)); m = i+j <= k; b = np.c_[i[m], j[m], k-i[m]-j[m]]/k; f = np.nonzero(n == k)[0]; o.append((np.repeat(f, len(b)), np.tile(b, (len(f), 1))))
        f = np.concatenate([x[0] for x in o]); b = np.concatenate([x[1] for x in o]); mix = lambda X, T: (X[T[f]]*b[..., None]).sum(1)
        return mix(self.V, self.F), unit(mix(self.N, self.FW)), self.colour(mix(self.U, self.F)), f, b

# ------------------------------------------------------------------ simple pictures with a grid
def picture(P, N, C, view, size=430, box=None, bones=None, grid=0.1):
    """view: 'front' 'side' 'top'. Dots, the nearest wins; a grid with numbers; bones as lines."""
    ax, ay, az, s = {'front': (0, 1, 2, 1), 'side': (2, 1, 0, 1), 'top': (0, 2, 1, 1)}[view]; box = box or (-0.55, 0.55, *((-0.05, 1.05) if view != 'top' else (-0.55, 0.55)))
    k = size/(box[1]-box[0]); H = int((box[3]-box[2])*k); X = ((P[:, ax]-box[0])*k).astype(int); Y = ((box[3]-P[:, ay])*k).astype(int); ok = (X >= 0) & (X < size) & (Y >= 0) & (Y < H); o = np.nonzero(ok)[0]; o = o[np.argsort(P[o, az])]
    im = np.full((H, size, 3), 0.86); li = 0.55+0.45*np.clip(N @ unit(np.array([0.3, 0.8, 0.0])+np.eye(3)[az]*0.7), 0, 1); im[Y[o], X[o]] = np.clip(C[o]*li[o, None]*1.15, 0, 1); im = Image.fromarray((im*255).astype('u1')); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(int(np.ceil(box[0]/grid)), int(box[1]/grid)+1): x = (i*grid-box[0])*k; d.line([(x, 0), (x, H)], fill=(0, 0, 0, 90 if i == 0 else 34)); d.text((x+2, H-11), f'{i*grid:.2g}', fill=(120, 0, 0))
    for i in range(int(np.ceil(box[2]/grid)), int(box[3]/grid)+1): y = (box[3]-i*grid)*k; d.line([(0, y), (size, y)], fill=(0, 0, 0, 90 if i == 0 else 34)); d.text((2, y-11), f'{i*grid:.2g}', fill=(120, 0, 0))
    for a, b in bones or []: p, q = [((v[ax]-box[0])*k, (box[3]-v[ay])*k) for v in (a, b)]; d.line([p, q], fill=(255, 255, 255, 230), width=2); d.ellipse([p[0]-3, p[1]-3, p[0]+3, p[1]+3], fill=(20, 20, 20), outline=(255, 255, 255))
    d.text((4, 2), view, fill=(0, 0, 0)); return im
def row(ims, gap=4):
    o = Image.new('RGB', (sum(i.width+gap for i in ims), max(i.height for i in ims)), 'white'); x = 0
    for i in ims: o.paste(i, (x, 0)); x += i.width+gap
    return o
def column(ims):
    o = Image.new('RGB', (max(i.width for i in ims), sum(i.height+4 for i in ims)), 'white'); y = 0
    for i in ims: o.paste(i, (0, y)); y += i.height+4
    return o

# ------------------------------------------------------------------ bones and how the skin follows them
def read_bones(text):
    """-> [name, parent number, place, tip or None]; what has only a left side gets a right one."""
    B = []
    for l in text.strip().splitlines():
        l = l.split('#')[0].split()
        if l: B.append([l[0], None if l[1] == '-' else l[1], np.array(l[2:5], float), np.array(l[6:9], float) if '>' in l else None])
    names = {b[0] for b in B}; flip = np.array([-1, 1, 1]); other = lambda n: (n[0]+'r'+n[2:]) if len(n) == 3 and n[1] == 'l' and n[2].isdigit() else n.replace('_l', '_r') if '_l' in n else None
    for n, p, a, t in list(B):
        o = other(n)
        if o and o not in names: B.append([o, other(p) or p if p else p, a*flip, None if t is None else t*flip])
    done, order = set(), []
    while B:
        i = next(i for i, b in enumerate(B) if b[1] is None or b[1] in done); b = B.pop(i); done.add(b[0]); order.append(b)
    at = {b[0]: i for i, b in enumerate(order)}
    for b in order: b[1] = -1 if b[1] is None else at[b[1]]
    return order
def segments(B):
    """Every bone as the lines it lies along: to each child that carries on from it, or to its tip."""
    S = []
    for i, (n, p, a, t) in enumerate(B):
        kids = [b[2] for b in B if b[1] == i and (b[0][:-1] == n[:-1] or n in ('hips', 'spine', 'chest', 'neck') and b[0] in ('spine', 'chest', 'neck', 'head') or n[:3] == 'ear' and b[0].startswith(n))]
        S.append([(a, t)] if t is not None else [(a, k) for k in kids] if kids else [(a, a+(a-B[p][2])*0.6 if p >= 0 else a)])
    return S
def weights(sh, B, stiff, eyes, soft, fat, cells=84):
    """How near every point is to every bone, measured THROUGH the body (a leg next to the belly does not pull it), counted in
    widths of what that bone carries (`fat={'spine': 1.3}` gives one more); the three nearest take the skin along."""
    step = 1/cells; D = sh.dots(step*0.6)[0]; lo = sh.P.min(0)-2*step; cell = lambda p: np.floor((p-lo)/step).astype(int); G = np.zeros(cell(sh.P.max(0))+3, bool); G[tuple(cell(D).T)] = True; G = nd.binary_fill_holes(G)
    ids = np.full(G.shape, -1); I = np.argwhere(G); ids[G] = np.arange(len(I)); R, Cc, L = [], [], []
    for d in [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) > (0, 0, 0)]:
        J = I+d; ok = ((J >= 0) & (J < G.shape)).all(1); q = np.full(len(I), -1); q[ok] = ids[tuple(J[ok].T)]; m = q >= 0; R.append(np.nonzero(m)[0]); Cc.append(q[m]); L.append(np.full(m.sum(), np.linalg.norm(d)*step))
    n = len(I); net = sp.coo_matrix((np.concatenate(L), (np.concatenate(R), np.concatenate(Cc))), (n, n)).tocsr(); mid = lo+(I+0.5)*step; tree = cKDTree(mid); mine = tree.query(sh.P)[1]; T = np.zeros((len(sh.P), len(B))); big = []
    for i, seg in enumerate(segments(B)):
        pts = np.concatenate([a+(b-a)*np.linspace(0, 1, max(2, int(np.linalg.norm(b-a)/step)+1))[:, None] for a, b in seg]); off, src = tree.query(pts)
        if off[0] > 2.5*step: print(f'   ! {B[i][0]} stands {off[0]:.2f} outside the flesh')
        src = np.unique(src[off < 3*step] if (off < 3*step).any() else src[:1]); d = dijkstra(net, False, src, min_only=True); wide = fat.get(B[i][0], fat.get(B[i][0][:-1], 1))
        e = np.min([np.linalg.norm(sh.P-(a+(b-a)*np.clip(((sh.P-a) @ (b-a))/max((b-a) @ (b-a), 1e-9), 0, 1)[:, None]), axis=1) for a, b in seg], 0); T[:, i] = np.where(np.isfinite(d[mine]), np.maximum(d[mine], e), 3*e); big.append(wide)
    own = T.argmin(1); T /= [max(0.03, np.percentile(T[own == i, i], 80) if (own == i).sum() > 8 else 0.05)*k for i, k in enumerate(big)]
    W = np.maximum(T, 0.3)**-soft; W /= W.sum(1, keepdims=True); hold = np.full(len(sh.P), -1); by = {b[0]: i for i, b in enumerate(B)}; Cw = np.zeros((len(sh.P), 3)); Cw[sh.W] = sh.C
    if eyes: 
        for e in eyes: hold[np.linalg.norm((sh.P-e['at'])/1, axis=1) < 1.5*max(e['w'], e['h'])] = by.get(e.get('bone', 'head'), by.get('head'))
    for k, f in (stiff or {}).items(): hold[np.asarray(f(sh.P, Cw), bool)] = by[k]
    h = hold >= 0; W[h] = np.eye(len(B))[hold[h]]
    for _ in range(7): W = 0.35*W+0.65*(sh.near @ W); W[h] = np.eye(len(B))[hold[h]]
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < 0.03] = 0; w[w.sum(1) <= 0, 0] = 1; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W

# ------------------------------------------------------------------ the eyes: where exactly, how big, which way, what colour a lid has
def find_eyes(sh, eye, eyew, lid=None, bone='head', right=None):
    P, N, C, *_ = sh.dots(0.004); r0 = np.array(eyew, float); out = []
    for s in (1, -1):
        at = np.array(eye, float)*[s, 1, 1] if s > 0 or right is None else np.array(right, float); w, h = r0
        for _ in range(3):
            i = np.argmin(((P-at)**2).sum(1)); near = np.linalg.norm(P-P[i], axis=1) < 1.1*max(w, h); n = unit(N[near].mean(0)); side = unit(np.cross([0, 1, 0], n))*s; up = np.cross(n, side*s); q = P-P[i]; x, y, z = q @ side, q @ up, q @ n
            e = np.hypot(x/r0[0], y/r0[1]); face = (np.abs(z) < 1.2*max(r0)) & (N @ n > 0.2); ring = face & (e > 1.15) & (e < 1.5); skin = np.median(C[ring], 0) if ring.any() else np.ones(3); odd = face & (e < 1.12) & (np.abs(C-skin).max(1) > 0.23)
            if odd.sum() < 30: break
            x0, x1 = np.percentile(x[odd], [3, 97]); y0, y1 = np.percentile(y[odd], [3, 97]); at = P[i]+side*(x0+x1)/2+up*(y0+y1)/2; w, h = min((x1-x0)/2*1.06, r0[0]*1.1), min((y1-y0)/2*1.06, r0[1]*1.1)
        out.append({'at': at, 'n': n, 'side': side, 'up': up, 'w': w, 'h': h, 'skin': skin, 'bone': bone})
    k = np.mean([e['w'] for e in out]), np.mean([e['h'] for e in out])
    for e in out: e['w'], e['h'] = k
    return out

# ------------------------------------------------------------------ the picture: painted shadows out, a little lighter and cleaner
def clean(sh, light, vivid, lift, size=512, quality=80, paint=None):
    im = sh.img.filter(ImageFilter.MedianFilter(3)); a = np.asarray(im, float)/255; l = (a @ [0.299, 0.587, 0.114])[..., None]; wide = np.stack([nd.gaussian_filter(l[..., 0], 26)], -1)
    g = l**(1-0.28*lift); g = g*(1+0.35*lift*np.clip(0.5-wide, 0, 0.5)); g = np.where(l < 0.12, l+(g-l)*np.clip(l/0.12, 0, 1)**2, g)*light     # black stays black: pupils, claws
    a = np.clip(g+(a-l)*(g/np.maximum(l, 1e-3))*vivid, 0, 1); a = a if paint is None else np.clip(paint(a), 0, 1); im = Image.fromarray((a*255).astype('u1')).resize((size, size), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 55, 2)); b = io.BytesIO(); im.save(b, 'WEBP', quality=quality, method=6); return b.getvalue(), im

# ------------------------------------------------------------------ three levels of detail that share their points
def levels(sh, targets, loose=0, hold=None):
    import ctypes as ct, meshoptimizer as mo
    from meshoptimizer.simplifier import lib                            # called straight: the wrapper passes numbers in the wrong size
    run = lib.meshopt_simplifyWithAttributes; z, vp = ct.c_size_t, ct.c_void_p; run.restype = z; run.argtypes = [vp, vp, z, vp, z, z, vp, z, vp, z, vp, z, ct.c_float, ct.c_uint, vp]
    V, A = np.ascontiguousarray(sh.V, 'f4'), np.ascontiguousarray(np.c_[sh.U, sh.N[sh.W]], 'f4'); aw = np.array([0.6, 0.6, 0.12, 0.12, 0.12], 'f4'); F = np.ascontiguousarray(sh.F.ravel(), 'u4'); out = []
    def less(F, t, options, far=1.0): d = np.zeros(len(F), 'u4'); n = run(d.ctypes.data, F.ctypes.data, len(F), V.ctypes.data, len(V), 12, A.ctypes.data, 20, aw.ctypes.data, 5, None, t*3, far, options, None); return d[:n].copy()
    hand = np.zeros(0, 'u4')
    if hold is not None: T = F.reshape(-1, 3); m = hold(sh.U)[T].all(1); hand = T[m].ravel(); F = np.ascontiguousarray(T[~m].ravel()); targets = [t-len(hand)//3 for t in targets] # hold(places on the picture): made by hand, stays as it is; the rest gives way
    for t in targets:
        d = less(F, t, 0)
        if len(d) > t*3*1.12: d = min(d, less(F, t, 32), key=len)      # the borders in the picture stop it early: they give way
        if loose and len(d) > t*3*1.12: d = min(d, less(F, t, 40, loose), key=len) # many loose pieces (wick_make.py): the smallest, up to this size, may go
        F = np.zeros_like(d); mo.optimize_vertex_cache(F, d, vertex_count=len(V)); out.append(np.r_[F, hand].astype(np.int64))
    return out

# ------------------------------------------------------------------ all of it, written down
def small(a): a = np.asarray(a).astype(int); return ((a-np.r_[0, a[:-1]]) & 255).astype('u1').tobytes()
def large(a): a = np.asarray(a).astype(int); d = (a-np.r_[0, a[:-1]]) & 65535; return (d & 255).astype('u1').tobytes()+(d >> 8).astype('u1').tobytes()
def form(name, tall, bones, turn=0, tip=0, eye=None, eyew=(0.04, 0.05), eyeright=None, eyebone='head', lid=None, stiff=None, shine=None, glow=None, light=1.06, vivid=1.1, lift=0.6, soft=5, fat={}, near=5200, middle=2400, far=1100, quality=80, mid=0, more=None, size=512, paint=None, warp=None, loose=0, hold=None):
    sh = Shape(name, turn, tip, warp); B = read_bones(bones); k = tall/sh.h; here = lambda a: (np.asarray(a, float)-[0, 0, mid])*k; eyes = find_eyes(sh, eye, eyew, bone=eyebone, right=eyeright) if eye is not None else []; assert len(B) <= 26, f'{len(B)} bones'
    J, w, full = weights(sh, B, stiff, eyes, soft, fat); lod = levels(sh, (near, middle, far), loose, hold); I = np.concatenate(lod); used, first = np.unique(I, return_index=True); order = used[np.argsort(first)]; new = np.zeros(len(sh.V), int); new[order] = np.arange(len(order)); I = new[I]; W = sh.W[order]
    web, im = clean(sh, light, vivid, lift, size, quality, paint); C = sh.C[order]; P = sh.V[order]; step = tall/4000; Q = np.round((here(P)-(low := here(P).min(0)))/step).astype(int); N = sh.N[W]; a = np.maximum(np.abs(N).sum(1, keepdims=True), 1e-9); o = N[:, :2]/a
    o = np.where(N[:, 2:] < 0, (1-np.abs(o[:, ::-1]))*np.where(o < 0, -1, 1), o); o = np.round((o+1)*127.5).astype(int); uv = np.clip(np.round(sh.U[order]*4096), 0, 4095).astype(int); w8 = np.round(w[W][:, 1:]*32).astype(int)*8; w8 = np.minimum(w8, 255)
    m = lambda f: np.zeros(len(P), int) if f is None else np.clip(np.round(np.asarray(f(P, C), float)*255), 0, 255).astype(int); r, y = lambda a: [round(float(x), 4) for x in a], []
    at = 0
    for l in lod: y.append([at, len(l)]); at += len(l)
    hexa = lambda c: '#'+''.join(f'{int(np.clip(x, 0, 1)*255):02x}' for x in c); face = {}
    if eyes: # the skin round the eye in the cleaned picture = the lid
        px = np.asarray(im, float)/255; Dp, Dn, _, f, b = sh.dots(0.006); Du = (sh.U[sh.F[f]]*b[..., None]).sum(1); face['eyes'] = []
        for e in eyes: q = Dp-e['at']; d = np.hypot(q @ e['side']/e['w'], q @ e['up']/e['h']); g = (d > 1.2) & (d < 1.6) & (Dn @ e['n'] > 0.2) & (q @ e['up'] > -0.2*e['h']); u = np.clip((Du[g]*512).astype(int), 0, 511); e['lid'] = np.median(px[u[:, 1], u[:, 0]], 0) if g.any() else e['skin']; face['eyes'].append({'at': r(here(e['at'])), 'n': r(e['n']), 'up': r(e['up']), 'w': round(float(e['w']*k), 4), 'h': round(float(e['h']*k), 4)})
        face['lid'] = lid or hexa(np.mean([e['lid'] for e in eyes], 0)); print('   eyes', [(r(e['at']), round(float(e['w']), 3), round(float(e['h']), 3)) for e in eyes], 'lid', face['lid'])
    words = {'points': len(P), 'index': len(I), 'step': step, 'low': r(low), 'ranges': y, 'h': round(float(tall), 3), 'bones': [[b[0], b[1], *r(here(b[2]))] for b in B], 'tips': {b[0]: r((b[3]-b[2])*k) for b in B if b[3] is not None}, 'pad': {b[0][0]: round(float((b[3]-b[2])[2]*k*0.6), 4) for b in B if b[3] is not None and len(b[0]) == 3 and b[0][0] in 'fhabcd' and b[0][1:] == 'l3'}, 'face': face, 'unit': round(float(k), 5), 'picture': len(web), **(more or {})}
    data = b''.join([*(large(Q[:, i]) for i in range(3)), small(o[:, 0]), small(o[:, 1]), large(uv[:, 0]), large(uv[:, 1]), small(m(glow)), small(m(shine)), *(small(J[W][:, i]) for i in range(3)), small(w8[:, 0]), small(w8[:, 1]), large(I)])
    print(f'{name}: {len(sh.F)} -> {[len(l)//3 for l in lod]} triangles, {len(P)} points, {len(B)} bones, picture {len(web)//1024} kB, shape {len(gzip.compress(data, 9))//1024} kB')
    pal = np.array([np.array(__import__("colorsys").hsv_to_rgb((i*0.381) % 1, 0.62+0.3*(i % 2), 0.95-0.25*(i % 3 == 0))) for i in range(len(B))]); Dp, Dn, Dc, f, b = sh.dots(0.004); Dw = ((full[sh.FW[f]]*b[..., None]).sum(1)) @ pal; seg = [s for S in segments(B) for s in S]
    sheet = row([picture(Dp, Dn, Dw, v, 360, bones=seg) for v in ('front', 'side')]); return words, data, web, sheet
def make(id, a=None, b=None):
    got = [None if f is None else form(f"{f.pop('raw', id)}_{s}", **f) for s, f in (('a', a), ('b', b))]; js = json.dumps({'forms': [g and g[0] for g in got]}, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = b'EIB2'+struct.pack('<I', len(js))+js+b''.join(g[1]+g[2] for g in got if g); z = gzip.compress(raw, 9, mtime=0); dst = f'{ROOT}/web/sky/assets/beasts/{id}.pack'; os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(z)
    row([g[3] for g in got if g]).save(f'{OUT}/{id}_bones.jpg', quality=85); print(f'{dst} {len(z)//1024} kB', '! too big' if len(z) > 205000 else '', f'-> {OUT}/{id}_bones.jpg')
def look(id, turn=0):
    ims = []
    for s in 'ab': sh = Shape(f'{id}_{s}', turn); P, N, C, *_ = sh.dots(0.004); ims.append(row([picture(P, N, C, v, 430) for v in ('front', 'side', 'top')]))
    column(ims).save(f'{OUT}/{id}_look.jpg', quality=82); print(f'{OUT}/{id}_look.jpg')
if __name__ == '__main__': look(sys.argv[2], *(float(x) for x in sys.argv[3:4]))
