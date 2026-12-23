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
    """parts: dicts name V N U F J W C. V in metres (kept in 1/4096), U 0..1 (1/4096), C 0..1 (1/100), W in 1/63"""
    head = json.dumps(dict(extras=extras, parts=[[p['name'], len(p['V']), len(p['F'])] for p in parts]), separators=(',', ':')).encode(); rows = [[] for _ in range(16)]
    for p in parts:
        w = whole(p['W']); j = np.where(w > 0, p['J'], 0); C = np.round(p['C'] * A100).astype(int)
        for k, a in enumerate((step(p['F'].ravel().astype(int)), *step(np.round(p['V'] * 4096).astype(int)).T, *step(octa(p['N'])).T, *step(np.round(p['U'] * 4096).astype(int)).T, *step(C).T)): rows[k].append(a)
        rows[12].append(step(j).T.ravel()); rows[13].append(step(w).T.ravel())
    body = b''
    for r in rows[:14]: lo, hi = split(np.concatenate(r)); body += lo + hi
    raw = b'CRW1' + struct.pack('<I', len(head)) + head + body; g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(raw) // 1000, 'kB, packed', len(g) // 1000, 'kB'); return len(g)
A100 = np.array([100, 100, 100, 100])
