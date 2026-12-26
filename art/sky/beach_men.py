"""WOLKENTUIN - the three strong men of Coral Beach: the lifeguard, the volleyball player, the grill master who also surfs. For web/sky/echo/beach/men.js.
Their shapes were made with a 3D generator for this game (three GLB files, one shape and one picture each, no bones); this script does the rest.

    <python with numpy, scipy, pillow and meshoptimizer> beach_men.py <folder with m1.glb m2.glb m3.glb>    writes web/sky/assets/beachmen.pack and beachmen.webp, beachmen_s.webp

fewer triangles (near and far ~), the bones of the figures of the lands (folk_bones.py: the same names, so every move and every dance fits), which bone moves what,
one sheet with three pictures beside each other. The pack is written by folk.py's own writer."""
import ctypes, io, json, os, struct, sys
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]; DST = os.environ.get('MEN_OUT', os.path.join(HERE, '..', '..', 'web', 'sky', 'assets'))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import dijkstra
from folk_bones import NAMES, REST
import folk
A = lambda *a: np.array(a, float); I = {n: i for i, n in enumerate(NAMES)}; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
SIZE, HEAD, CELL, NEAR, FAR = 1.92, 1.13, 768, 5000, 1100 # metres of one whole; the head a little bigger, as everybody's here; the picture; triangles
# where the joints are in the generator's own measure (left side), and how far the hand has to turn until its palm looks at the leg
MEN = [dict(name='hunk', sh=(.122, .238, -.030), el=(.146, .108, -.042), wr=(.156, .000, .014), hip=(.050, .000, -.006), kn=(.062, -.208, -.016), an=(.068, -.418, -.036), head=(0, .335, -.014), waist=.050, pit=.205, teeth=(.030, .350, .380), calm=.376),
       dict(name='hunk1', sh=(.110, .245, -.026), el=(.128, .118, -.040), wr=(.143, .006, .006), hip=(.047, .004, -.006), kn=(.066, -.200, -.016), an=(.074, -.415, -.036), head=(0, .332, -.012), waist=.070, pit=.215, calm=.372),
       dict(name='hunk2', sh=(.143, .222, -.030), el=(.170, .080, -.038), wr=(.185, -.024, .016), hip=(.055, -.030, -.004), kn=(.080, -.232, -.018), an=(.090, -.420, -.044), head=(0, .312, -.006), waist=.030, pit=.190)]
TWIST = 38

def load(p):
    b = open(p, 'rb').read(); assert b[:4] == b'glTF'; n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    def acc(i, t, m): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; return np.frombuffer(b, t, a['count'] * m, o + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, m)
    q = j['meshes'][0]['primitives'][0]; at = q['attributes']; v = j['bufferViews'][j['images'][0]['bufferView']]; k = o + v.get('byteOffset', 0)
    return acc(at['POSITION'], '<f4', 3).astype(float), unit(acc(at['NORMAL'], '<f4', 3).astype(float)), acc(at['TEXCOORD_0'], '<f4', 2).astype(float), acc(q['indices'], '<u4', 1).reshape(-1, 3).astype(int), Image.open(io.BytesIO(b[k:k + v['byteLength']])).convert('RGB')

def spin(P, o, ax, a): # points about an axis, each with a turn of its own
    ax = unit(A(*ax)); q = P - o; c, s = np.cos(a)[:, None], np.sin(a)[:, None]; return o + q * c + np.cross(ax, q) * s + np.outer(q @ ax, ax) * (1 - c)

def weights(V, F, m):
    """which bone moves what: a rule for every joint, then softened along the skin"""
    W = np.zeros((len(V), len(NAMES))); L = lambda k, s: A(*m[k]) * A(s, 1, 1); ax = np.abs(V[:, 0]); y = V[:, 1]
    # under the armpit: what lies nearer along the skin to the outside of the upper arm than to the middle of the body is arm (so a hand beside the shorts stays a hand)
    key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); G = key[F]; low = y < m['pit']; nk = key.max() + 1; lk = np.zeros(nk, bool); lk[key] = low
    e = np.r_[G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]; e = np.unique(np.sort(e, 1), axis=0); e = e[(e[:, 0] != e[:, 1]) & lk[e].all(1)]; pt = np.zeros((nk, 3)); pt[key] = V; long = np.linalg.norm(pt[e[:, 0]] - pt[e[:, 1]], axis=1) + 1e-7
    px, py = np.abs(pt[:, 0]), pt[:, 1]; ys = [m[k][1] for k in ('wr', 'el', 'sh')]; line = np.interp(py, ys, [m[k][0] for k in ('wr', 'el', 'sh')]); net = coo_matrix((long, (e[:, 0], e[:, 1])), shape=(nk, nk)).tocsr()
    walk = lambda seed: dijkstra(net, directed=False, indices=np.flatnonzero(seed & lk), min_only=True)
    da, db = walk((py > m['wr'][1] - .08) & (px > line - .008)), walk(px < line - np.interp(py, ys, [.050, .060, .060])); near = np.where(np.isfinite(da) | np.isfinite(db), da < db, px > m['wr'][0] - .045) & lk; near &= (py > m['wr'][1] - .16); free = near[key]
    print('  arm', int(free.sum()), 'of', int(low.sum()), 'points')
    arm = np.zeros(len(V))
    for s in (1, -1):
        S = L('sh', s); on = V[:, 0] * s > 0; u = unit(A(.92 * s, -.38, 0)); t = (V - S) @ u; a = step(-.045, .030, t); arm = np.where(on, np.where(low, free.astype(float), a), arm)
    trunk = 1 - arm; hy, sy, cy, ny = m['hip'][1], m['waist'] + .012, (m['waist'] + m['pit']) / 2 + .012, m['head'][1]
    # trunk: hips, back, chest, head
    k1, k2, k3 = step(sy - .035, sy + .035, y), step(cy - .035, cy + .035, y), step(ny - .030, ny + .016, y + .35 * (V[:, 2] - m['head'][2]))
    hips = 1 - k1; legs = step(hy + .045, hy - .045, y); left = step(-.012, .012, V[:, 0])
    for n, w in (('hips', hips * (1 - legs)), ('spine', k1 * (1 - k2)), ('chest', k2 * (1 - k3)), ('head', k3)): W[:, I[n]] += trunk * w
    for s, q, w in ((1, 'l', left), (-1, 'r', 1 - left)):
        K, N = L('kn', s), L('an', s); b = step(.026, -.026, y - K[1]); c = step(.022, -.018, y - N[1] - .10 * np.maximum(0, V[:, 2] - N[2])); t = trunk * hips * legs * w
        W[:, I['th' + q]] += t * (1 - b); W[:, I['sh' + q]] += t * b * (1 - c); W[:, I['ft' + q]] += t * b * c
        S, E, H = L('sh', s), L('el', s), L('wr', s); on = arm * (V[:, 0] * s > 0); d1, d2 = unit(E - S), unit(H - E); b = step(-.030, .030, (V - E) @ unit(d1 + d2)); c = step(-.016, .016, (V - H) @ d2); f = step(.034, .062, (V - H) @ d2)
        for n, w2 in (('ua', 1 - b), ('fa', b * (1 - c)), ('ha', b * c * (1 - f)), ('fi', b * c * f)): W[:, I[n + q]] += on * w2
    # along the skin: neighbours share a little (points on a seam of the picture are one point)
    n = nk; e = np.r_[G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]; M = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); M.data[:] = 1; M = diags(1 / np.maximum(1, np.asarray(M.sum(1)).ravel())) @ M
    w = np.zeros((n, W.shape[1])); w[key] = W
    for _ in range(7): w = .5 * w + .5 * (M @ w)
    has = np.asarray(M.sum(1)).ravel() > 0; w[~has] = 0; o = w[key]; o[~has[key]] = W[~has[key]]; return o / o.sum(1, keepdims=True)

def cut(name, *a): # the package does not tell how wide its numbers are, so that is said here
    from meshoptimizer._loader import lib
    p, z, f, u = ctypes.c_void_p, ctypes.c_size_t, ctypes.c_float, ctypes.c_uint; g = getattr(lib, name); g.restype = z; g.argtypes = dict(meshopt_simplifyWithAttributes=[p, p, z, p, z, z, p, z, p, z, p, z, f, u, p])[name]; return g(*[q.ctypes.data if isinstance(q, np.ndarray) else q for q in a])
def fewer(V, N, U, F, tris):
    P = np.ascontiguousarray(V.astype('f4')); at = np.ascontiguousarray(np.c_[N, U].astype('f4')); say = np.array([.18, .18, .18, .6, .6], 'f4'); idx = np.ascontiguousarray(F.ravel().astype('u4')); out = np.zeros_like(idx)
    k = cut('meshopt_simplifyWithAttributes', out, idx, len(idx), P, len(P), 12, at, 20, say, 5, None, tris * 3, 1., 8, None) # 8: loose crumbs may go
    return out[:k].reshape(-1, 3).astype(int)

def teeth(V, N, U, F, pic, m): # the generator left the smile of one of them open: you looked at the back of his head from inside. A row of teeth closes it
    x, y0, y1 = m['teeth']; key, back = np.unique(np.round(V, 5), axis=0, return_inverse=True); f = back.ravel()[F]; n = {}
    for t in f:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if a != b: n[(a, b)] = n.get((a, b), 0) + 1
    rim = [(b, a) for a, b in n if (b, a) not in n and all(abs(key[k][0]) < x and y0 < key[k][1] < y1 and key[k][2] > 0 for k in (a, b))]; assert len(rim) > 8, 'no open mouth'
    P = np.asarray(pic.convert('L')).astype(float); k = P.shape[0]; low = np.asarray(pic.convert('L').filter(ImageFilter.MinFilter(15))); j, i = np.unravel_index(low.argmax(), low.shape) # the whitest spot of his picture
    mid = key[[a for a, b in rim]].mean(0) + (0, 0, .003); add = np.array([q for a, b in rim for q in (key[a], key[b], mid)]); c = len(V); print('  teeth', len(rim), 'triangles, white', low.max())
    return np.r_[V, add], np.r_[N, np.tile([0., 0., 1.], (len(add), 1))], np.r_[U, np.tile([(i + .5) / k, (j + .5) / k], (len(add), 1))], np.r_[F, np.arange(c, c + len(add)).reshape(-1, 3)]

def tidyface(V, U, F, pic, m): # the generator gave noses and cheeks a burn
    P = np.asarray(pic).astype(float) / 255; k = P.shape[0]; mid = V[F].mean(1); uv = U[F] * k; at = lambda q: P[np.clip(q[:, 1].astype(int), 0, k - 1), np.clip(q[:, 0].astype(int), 0, k - 1)]
    def mask(on): im = Image.new('L', (k, k)); d = ImageDraw.Draw(im); [d.polygon([tuple(p) for p in t], fill=255) for t in uv[on]]; return np.asarray(im) > 0
    if 'calm' in m:
        y0 = m['calm']; on = (mid[:, 1] > y0) & (mid[:, 1] < m['head'][1] + .085) & (mid[:, 2] > .015) & (np.abs(mid[:, 0]) < .05); own = np.median(at(uv[(mid[:, 1] > .24) & (np.abs(mid[:, 0]) < .08) & (mid[:, 1] < .30)].mean(1)), 0); q = mask(on); r = P[..., 0] / np.maximum(P[..., 1], .05); w = (step(own[0] / own[1] * 1.03, own[0] / own[1] * 1.35, r) * q * (P[..., 0] > .4) * .72)[..., None]; w = np.asarray(Image.fromarray((w[..., 0] * 255).astype('u1')).filter(ImageFilter.GaussianBlur(4)))[..., None] / 255; light = P.sum(2, keepdims=True) / own.sum(); P = P * (1 - w) + own * np.clip(light, .8, 1.25) * w
    return Image.fromarray((np.clip(P, 0, 1) * 255 + .5).astype('u1'))

def rest(m): # the places of all 41 bones in metres; the ones nobody of these three uses stand where everybody has them
    k = (m['hip'][1] + .475) * SIZE / .82; R = [A(*r) * k for r in REST]; P = lambda q, s=1: (A(*q) * A(s, 1, 1) + A(0, .4755, 0)) * SIZE
    for s, q in ((1, 'l'), (-1, 'r')):
        S, E, H = P(m['sh'], s), P(m['el'], s), P(m['wr'], s); d = unit(H - E)
        for n, p in (('ua', S), ('fa', E), ('ha', H), ('fi', H + d * .085), ('pr', H + d * .07), ('sl', H - d * .06), ('th', P(m['hip'], s)), ('sh', P(m['kn'], s)), ('ft', P(m['an'], s))): R[I[n + q]] = p
    R[0] = P((0, m['hip'][1] + .016, -.004)); R[1] = P((0, m['waist'] + .012, -.008)); R[2] = P((0, (m['waist'] + m['pit']) / 2 + .012, -.012)); R[3] = P(m['head']); return R

def man(m, i, folder):
    V, N, U, F, pic = load(f'{folder}/m{i + 1}.glb'); V, N, U, F = teeth(V, N, U, F, pic, m) if 'teeth' in m else (V, N, U, F); W = weights(V, F, m); pic = tidyface(V, U, F, pic, m)
    # the palms: from looking back to looking at the leg, spread over the forearm
    for s in (1, -1):
        E, H = A(*m['el']) * A(s, 1, 1), A(*m['wr']) * A(s, 1, 1); d = unit(H - E); on = (V[:, 0] * s > 0) * (W[:, [I[n + ('l' if s > 0 else 'r')] for n in ('fa', 'ha', 'fi')]].sum(1)); t = (V - E) @ d / np.linalg.norm(H - E); a = np.radians(TWIST) * s * step(.25, 1.05, t) * np.clip(on * 1.4, 0, 1); V = spin(V, H, d, a); N = spin(N, A(0, 0, 0), d, a)
    h = A(*m['head']); big = 1 + (HEAD - 1) * W[:, I['head']][:, None]; V = h + (V - h) * big # the head
    skin = np.ones(len(V)); rgb = np.asarray(pic.resize((1024, 1024))) / 255.; c = rgb[np.clip((U[:, 1] * 1023).astype(int), 0, 1023), np.clip((U[:, 0] * 1023).astype(int), 0, 1023)]; arm = W[:, [I[a + q] for a in ('ua', 'fa', 'ha', 'fi') for q in 'lr']].sum(1) > .5; foot = V[:, 1] < m['kn'][1] + .01; own = np.median(c[arm], 0); own = own / own.sum(); far = np.abs(c / np.maximum(c.sum(1, keepdims=True), .02) - own).sum(1) + .5 * np.abs(c.sum(1) - np.median(c[arm].sum(1))); skin[(far > .34) & ~arm & ~foot] = 0; skin[(V[:, 1] < m['waist'] - .004) & (V[:, 1] > m['kn'][1] + .055) & ~arm] = 0
    out = []
    for e, tris in (('', NEAR), ('~', FAR)):
        G = fewer(V, N, U, F, tris); C = np.c_[np.full(len(V), .96), np.full(len(V), .6), np.zeros(len(V)), np.where(skin > .5, .6, 1)]
        out.append(folk.tidy(dict(V=(V + A(0, .4755, 0)) * SIZE, N=N, U=(U + A(i, 0)) / A(3, 1), C=C, W=W, F=G)) | dict(name=m['name'] + e)); print(m['name'] + e, len(G), 'triangles', len(out[-1]['V']), 'points')
    return out, rest(m), pic.resize((CELL, CELL), Image.LANCZOS)

def main(folder):
    parts, who, sheet = [], {}, Image.new('RGB', (CELL * 3, CELL))
    for i, m in enumerate(MEN): p, r, pic = man(m, i, folder); parts += p; who[m['name']] = dict(rig='human', rest=[[round(float(v), 4) for v in q] for q in r]); sheet.paste(pic, (CELL * i, 0))
    up = json.loads(json.dumps([b for b in bones()])); folk.write(parts, dict(bones=dict(human=up), folk=who), f'{DST}/beachmen.pack')
    for n, k, most in (('beachmen', 1, 175), ('beachmen_s', 512 / CELL, 110)):
        for quality in (90, 86, 82, 78, 74, 70, 64):
            (sheet if k == 1 else sheet.resize((int(sheet.width * k), int(sheet.height * k)), Image.LANCZOS)).save(f'{DST}/{n}.webp', 'WEBP', quality=quality, method=6)
            if os.path.getsize(f'{DST}/{n}.webp') <= most * 1000: break
        print(n, 'quality', quality, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
from folk_bones import UP
def bones(): return [[n, int(u)] for n, u in zip(NAMES, UP)]
if __name__ == '__main__': main(sys.argv[1])
