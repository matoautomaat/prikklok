"""Black outline, fine clay and light clay beside each other: look at this BEFORE any paint. If it is dull here, paint will not save it."""
import numpy as np; from PIL import Image, ImageDraw
def draw(V, F, turn, box, S=520, black=False, own=None):
    """A plain z-buffer: small, no graphics card, the same everywhere."""
    c, s = np.cos(turn), np.sin(turn); P = np.c_[V[:, 0]*c-V[:, 2]*s, V[:, 1], V[:, 0]*s+V[:, 2]*c]; x0, y0, w = box; q = np.c_[(P[:, 0]-x0)/w*S, S-(P[:, 1]-y0)/w*S]; T = q[F]; N = np.zeros_like(P); n = np.cross(P[F[:, 1]]-P[F[:, 0]], P[F[:, 2]]-P[F[:, 0]]); [np.add.at(N, F[:, i], n) for i in range(3)]; N = N if own is None else np.c_[own[:, 0]*c-own[:, 2]*s, own[:, 1], own[:, 0]*s+own[:, 2]*c]; N = N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    e = np.maximum(np.linalg.norm(T[:, 0]-T[:, 1], axis=1), np.maximum(np.linalg.norm(T[:, 1]-T[:, 2], axis=1), np.linalg.norm(T[:, 2]-T[:, 0], axis=1))); k = np.maximum(1, np.ceil(e*1.5)).astype(int); X, Z, M = [], [], []
    for m in np.unique(k):
        f = np.nonzero(k == m)[0]; i, j = np.meshgrid(np.arange(m+1), np.arange(m+1)); g = i+j <= m; b = np.c_[i[g], j[g], m-i[g]-j[g]]/m
        for h in np.array_split(f, max(1, len(f)*len(b)//3000000)): X.append(np.einsum('kj,fjd->fkd', b, T[h]).reshape(-1, 2)); Z.append((b @ P[F[h], 2].T).T.ravel()); M.append(np.einsum('kj,fjd->fkd', b, N[F[h]]).reshape(-1, 3))
    X, Z, M = np.concatenate(X).astype(int), np.concatenate(Z), np.concatenate(M); ok = ((X >= 0) & (X < S)).all(1); X, Z, M = X[ok], Z[ok], M[ok]; o = np.argsort(Z, kind='stable'); im = np.full((S, S, 3), .80); M = np.where(M[:, 2:] < 0, -M, M)
    l = .16+.62*np.clip(M @ np.array([-.45, .68, .58]), 0, 1)+.16*np.clip(M @ np.array([.8, .1, .3]), 0, 1); im[X[o, 1], X[o, 0]] = 0 if black else (l[:, None]*np.array([1.05, 1., .94]))[o]; return Image.fromarray((np.clip(im, 0, 1)*255).astype('u1'))
def clay(work, turns=(.0, .7, 2.6)):
    a, b = np.load(f'{work}/fine.npz'), np.load(f'{work}/bare.npz'); V = b['V']; lo, hi = V.min(0), V.max(0); r = max(hi[1]-lo[1], 2*np.abs(V[:, [0, 2]]).max())*1.04; box = (-r/2, (lo[1]+hi[1])/2-r/2, r); S = 520; o = Image.new('RGB', (S*(len(turns)+1), S*2), 'white'); d = ImageDraw.Draw(o)
    for j, z in enumerate((a, b)):
        for i, t in enumerate(turns): o.paste(draw(z['V'], z['F'], -t, box, S, own=z['N'] if 'N' in z else None), (i*S, j*S))
        d.text((6, j*S+4), f"{'fine' if j == 0 else 'light'} {len(z['F'])}", fill=(0, 0, 0))
    o.paste(draw(V, b['F'], 0, box, S, True), (len(turns)*S, 0)); o.paste(draw(V, b['F'], -.7, box, S, True), (len(turns)*S, S)); o.save(f'{work}/clay.jpg', quality=88)
if __name__ == '__main__': import sys; clay(sys.argv[1])
