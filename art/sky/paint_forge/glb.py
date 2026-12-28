"""Read and write one-mesh GLB files (numpy only), and spread a mesh over its own picture ("texel maps")."""
import io, json, struct, numpy as np
from PIL import Image
KINDS = {5126: '<f4', 5125: '<u4', 5123: '<u2'}
unit = lambda a: a/np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

def read(path):
    """-> V, N, U, F, picture (PIL, sRGB) of the first mesh"""
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20+n]); B = b[28+n:]
    view = lambda i: B[g['bufferViews'][i].get('byteOffset', 0):][:g['bufferViews'][i]['byteLength']]
    def acc(i):
        a = g['accessors'][i]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        v = np.frombuffer(view(a['bufferView'])[a.get('byteOffset', 0):], KINDS[a['componentType']], a['count']*w); return v.reshape(-1, w) if w > 1 else v
    p = g['meshes'][0]['primitives'][0]; at = p['attributes']
    im = Image.open(io.BytesIO(view(g['images'][0]['bufferView']))) if g.get('images') else None
    F = acc(p['indices']).astype(np.int64).reshape(-1, 3); V = acc(at['POSITION']).astype(float)
    N = acc(at['NORMAL']).astype(float) if 'NORMAL' in at else np.zeros_like(V)
    return V, N, acc(at['TEXCOORD_0']).astype(float), F, im

def write(path, V, N, U, F, im=None, quality=90):
    """A plain GLB with one picture (jpg)."""
    parts, views, off = [], [], 0
    def add(b, **k):
        nonlocal off
        b += b'\0'*(-len(b) % 4); views.append(dict(buffer=0, byteOffset=off, byteLength=len(b), **k)); parts.append(b); off += len(b); return len(views)-1
    A = [dict(bufferView=add(V.astype('<f4').tobytes()), componentType=5126, count=len(V), type='VEC3', min=V.min(0).tolist(), max=V.max(0).tolist()),
         dict(bufferView=add(N.astype('<f4').tobytes()), componentType=5126, count=len(N), type='VEC3'),
         dict(bufferView=add(U.astype('<f4').tobytes()), componentType=5126, count=len(U), type='VEC2'),
         dict(bufferView=add(F.astype('<u4').tobytes()), componentType=5125, count=F.size, type='SCALAR')]
    g = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], accessors=A,
             meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2), indices=3, material=0)])], materials=[dict(pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1))])
    if im is not None:
        o = io.BytesIO(); im.convert('RGB').save(o, 'JPEG', quality=quality, subsampling=0); g['images'] = [dict(bufferView=add(o.getvalue()), mimeType='image/jpeg')]
        g['textures'] = [dict(source=0)]; g['materials'][0]['pbrMetallicRoughness']['baseColorTexture'] = dict(index=0)
    g['bufferViews'] = views; g['buffers'] = [dict(byteLength=off)]; j = json.dumps(g).encode(); j += b' '*(-len(j) % 4); B = b''.join(parts)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(B))+struct.pack('<I4s', len(j), b'JSON')+j+struct.pack('<I4s', len(B), b'BIN\0')+B)

def weld(V):
    """Which points are the same place: -> places, number of the place per point"""
    _, at, w = np.unique(np.round(V*16384).astype(int), axis=0, return_index=True, return_inverse=True); return V[at], w.ravel()

def texels(U, F, size):
    """For every texel of a size x size picture: the triangle on it (-1: none) and the three weights. v runs down, as in glTF."""
    tri = np.full(size*size, -1, np.int32); bar = np.zeros((size*size, 3), np.float32); T = U[F]*size-0.5
    lo = np.clip(np.ceil(T.min(1)-0.01), 0, size-1).astype(int); hi = np.clip(np.floor(T.max(1)+0.01), 0, size-1).astype(int); w, h = (hi-lo+1).T; ok = (w > 0) & (h > 0)
    for k in np.unique((w[ok]*10000+h[ok])):                              # all triangles with the same box at once
        W, H = k//10000, k % 10000; f = np.nonzero(ok & (w == W) & (h == H))[0]; X, Y = np.meshgrid(np.arange(W), np.arange(H))
        for part in np.array_split(f, max(1, len(f)*W*H//4_000_000)):
            x = lo[part, 0, None]+X.ravel(); y = lo[part, 1, None]+Y.ravel(); a, b, c = (T[part, i][:, None] for i in range(3))
            d = (b[..., 1]-c[..., 1])*(a[..., 0]-c[..., 0])+(c[..., 0]-b[..., 0])*(a[..., 1]-c[..., 1]); d = np.where(np.abs(d) < 1e-12, 1e-12, d)
            u = ((b[..., 1]-c[..., 1])*(x-c[..., 0])+(c[..., 0]-b[..., 0])*(y-c[..., 1]))/d; v = ((c[..., 1]-a[..., 1])*(x-c[..., 0])+(a[..., 0]-c[..., 0])*(y-c[..., 1]))/d; q = 1-u-v
            m = (u > -0.02) & (v > -0.02) & (q > -0.02); t = (y*size+x)[m]; tri[t] = np.broadcast_to(part[:, None], m.shape)[m]; bar[t] = np.stack([u[m], v[m], q[m]], 1)
    return tri.reshape(size, size), bar.reshape(size, size, 3)

def spread(X, F, tri, bar):
    """A value per point -> a value per texel (0 where nothing lies)"""
    o = np.zeros(tri.shape+X.shape[1:], np.float32); m = tri >= 0; o[m] = (X[F[tri[m]]]*bar[m].reshape(-1, 3, *[1]*(X.ndim-1))).sum(1); return o
