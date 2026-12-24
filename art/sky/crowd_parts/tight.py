"""WOLKENTUIN - writes the crowd as small as it can be: every row of numbers as steps from the one before, low and high bytes apart, then
gzip. web/sky/echo/crowd_pack.js reads it. Less than half of what the same shapes take as a plain GLB."""
import gzip, json, struct, numpy as np
def split(a):
    """steps (whole numbers) -> low bytes, high bytes; small steps up and down are both small numbers"""
    a = np.asarray(a).astype(np.int64); z = np.where(a >= 0, a * 2, -a * 2 - 1); assert z.max(initial=0) < 65536; return (z & 255).astype('u1').tobytes(), (z >> 8).astype('u1').tobytes()
step = lambda a: np.diff(a, axis=0, prepend=np.zeros((1,) + a.shape[1:], a.dtype))
def octa(n):
    """a direction in two numbers"""
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); x, y, z = n.T; s = lambda v: np.where(v >= 0, 1., -1.); a, b = np.where(z < 0, (1 - np.abs(y)) * s(x), x), np.where(z < 0, (1 - np.abs(x)) * s(y), y); return np.round(np.stack([a, b], 1) * 63).astype(int)
def whole(w): w = np.round(w / w.sum(1, keepdims=True) * 63).astype(int); w[np.arange(len(w)), w.argmax(1)] += 63 - w.sum(1); return w
def write(parts, extras, dst):
    """parts: dicts name V N U F J W C. V in metres (kept in 1/4096), U 0..1 (1/4096), C 0..1 (1/50), W in 1/63"""
    L = []
    for p in parts:
        w = whole(p['W']); j = np.where(w > 0, p['J'], 0); L.append((p['name'], np.asarray(p['F']).astype(int), np.concatenate([np.round(p['V'] * 4096).astype(int), octa(p['N']), np.round(p['U'] * 4096).astype(int), np.round(p['C'] * 50).astype(int) * 2], 1), j.astype(int), w))
    return put(L, extras, dst)
def put(L, extras, dst):
    """L: (name, triangles, 11 rows, bones, weights), all whole numbers. The triangles start at their lowest point and stand in that order; of the shade
    the first is written, then what the second differs from it and the third from the second (nearly nothing)"""
    head = json.dumps(dict(extras=extras, parts=[[n, len(R), len(F)] for n, F, R, _, _ in L]), separators=(',', ':')).encode(); rows = [[] for _ in range(16)]
    for n, F, R, j, w in L:
        F = np.take_along_axis(F, (F.argmin(1)[:, None] + np.arange(3)) % 3, 1); F = F[np.lexsort((F[:, 2], F[:, 1], F[:, 0]))]; R = R.copy(); R[:, 9] -= R[:, 8]; R[:, 8] -= R[:, 7]
        for k, a in enumerate((step(F[:, 0]), F[:, 1] - F[:, 0], F[:, 2] - F[:, 0], *step(R).T, step(j).T.ravel(), step(w).T.ravel())): rows[k].append(a)
    body = b''
    for r in rows: lo, hi = split(np.concatenate(r)); body += lo + hi
    raw = b'CRW2' + struct.pack('<I', len(head)) + head + body; g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(raw) // 1000, 'kB, packed', len(g) // 1000, 'kB'); return len(g)
def again(src, dst):
    """an older pack (CRW1) in the new way, the same shapes: python tight.py old.pack new.pack"""
    b = gzip.open(src).read(); assert b[:4] == b'CRW1'; k = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + k]); d = np.frombuffer(b, 'u1', offset=8 + k).astype(np.int64); nv, nf = (sum(p[i] for p in H['parts']) for i in (1, 2)); o = 0; r = []
    for n in [nf * 3] + [nv] * 11 + [nv * 4] * 2: z = d[o:o + n] + 256 * d[o + n:o + 2 * n]; o += 2 * n; r.append(np.where(z & 1, -(z + 1) // 2, z // 2))
    L = []; a = i = 0
    for n, v, f in H['parts']:
        R = np.stack([np.cumsum(q[a:a + v]) for q in r[1:12]], 1); R[:, 7:] = np.round(R[:, 7:] / 2.).astype(int) * 2; L.append((n, np.cumsum(r[0][i:i + f * 3]).reshape(-1, 3), R, *(np.cumsum(q[a * 4:(a + v) * 4].reshape(4, v), 1).T for q in r[12:14]))); a += v; i += f * 3
    return put(L, H['extras'], dst)
if __name__ == '__main__': import sys; again(*sys.argv[1:3])
