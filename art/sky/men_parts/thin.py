# A lighter form of a finished person for weak phones: corners stay where they are, only flat places are joined.
#   thin(part, want, keep) -> part with about `want` triangles. keep: how dear every corner is (1 = as the shape says, more = stays longer)
# Every step joins one corner to its neighbour where the shape, the picture and the bones change least. Corners that lie on top of each other (a seam in
# the picture) move together, and an open edge is only shortened along itself, so nothing tears open.
import heapq, numpy as np
def thin(p, want, keep=None):
    V, U, N, F = p['V'], p['U'], p['N'], p['F'].astype(int); n = len(V); keep = np.ones(n) if keep is None else keep
    B = np.zeros((n, 64)); [np.add.at(B, (np.arange(n), p['J'][:, k].astype(int)), p['W'][:, k]) for k in range(p['J'].shape[1])]
    _, g = np.unique(np.round(V * 4096).astype(int), axis=0, return_inverse=True); g = g.ravel(); m = g.max() + 1; X = np.zeros((m, 3)); X[g] = V; K = np.zeros(m); np.maximum.at(K, g, keep)
    F = F[(g[F[:, 0]] != g[F[:, 1]]) & (g[F[:, 1]] != g[F[:, 2]]) & (g[F[:, 0]] != g[F[:, 2]])]; F = [list(f) for f in F]; live = [True] * len(F); at = [set() for _ in range(m)]; of = [set() for _ in range(m)]; g = g.tolist()
    for i, f in enumerate(F):
        for v in f: at[g[v]].add(i); of[g[v]].add(v)
    def plane(a, b, c): q = np.cross(X[b] - X[a], X[c] - X[a]); l = np.linalg.norm(q); return (q / l, l / 2) if l > 1e-12 else (q * 0, 0)
    Q = np.zeros((m, 4, 4)); edges = {}
    for i, f in enumerate(F):
        a, b, c = (g[v] for v in f); q, s = plane(a, b, c); h = np.append(q, -q @ X[a]); M = np.outer(h, h) * s
        for v in (a, b, c): Q[v] += M
        for e in ((a, b), (b, c), (c, a)): edges.setdefault((min(e), max(e)), []).append((i, q))
    rim = [set() for _ in range(m)] # open edges and folds where more than two faces meet
    for (a, b), l in edges.items():
        if len(l) == 2: continue
        rim[a].add(b); rim[b].add(a); d = X[b] - X[a]; s = np.linalg.norm(d); w = np.cross(d, l[0][1]); w /= np.linalg.norm(w) + 1e-12; h = np.append(w, -w @ X[a]); M = np.outer(h, h) * s * s * 1.5; Q[a] += M; Q[b] += M
    near = lambda a: {g[v] for i in at[a] for v in F[i]} - {a}
    def goes(a, b): # which corner of b takes over every corner of a
        r = {}
        for i in at[a]:
            f = F[i]; x = [v for v in f if g[v] == a]; y = [v for v in f if g[v] == b]
            if x and y: r.setdefault(x[0], y[0])
        return r if len(r) == len(of[a]) else None
    def cost(a, b):
        if rim[a] and b not in rim[a]: return None
        r = goes(a, b)
        if r is None: return None
        h = np.append(X[b], 1); s = sum(plane(*(g[v] for v in F[i]))[1] for i in at[a]); e = h @ (Q[a] + Q[b]) @ h
        for x, y in r.items(): e += s * (np.sum((U[x] - U[y]) ** 2) * .010 + np.sum((B[x] - B[y]) ** 2) * 2e-4 + (1 - N[x] @ N[y]) * 6e-5)
        return (e + 1e-12) * K[a] ** 2
    ver = [0] * m; heap = []
    def push(a):
        for b in near(a):
            c = cost(a, b)
            if c is not None: heapq.heappush(heap, (c, a, b, ver[a], ver[b]))
    for a in range(m): push(a)
    left = len(F)
    while left > want and heap:
        c, a, b, x, y = heapq.heappop(heap)
        if ver[a] != x or ver[b] != y: continue
        r = goes(a, b); both = near(a) & near(b); gone = [i for i in at[a] if any(g[v] == b for v in F[i])]
        if r is None or len(both) > max(2, len(gone)): continue
        bad = False
        for i in at[a]:
            if i in gone: continue
            t = [g[v] for v in F[i]]; q, s = plane(*t); w, z = plane(*(b if v == a else v for v in t))
            if z < 1e-9 or q @ w < .35: bad = True; break
        if bad: continue
        ring = near(a) | near(b)
        for i in gone:
            live[i] = False; left -= 1
            for v in F[i]: at[g[v]].discard(i)
        for i in list(at[a]): F[i] = [r[v] if g[v] == a else v for v in F[i]]; at[b].add(i)
        for k in rim[a]:
            rim[k].discard(a)
            if k != b: rim[k].add(b); rim[b].add(k)
        rim[a] = set(); rim[b].discard(a); Q[b] += Q[a]; at[a] = set(); of[a] = set(); ver[a] += 1
        for k in ring - {a}: of[k] = {v for i in at[k] for v in F[i] if g[v] == k}; ver[k] += 1
        for k in ring - {a}: push(k)
    F = np.array([f for f, l in zip(F, live) if l]); o, i = np.unique(F.ravel(), return_index=True); o = o[np.argsort(i)]; new = np.full(n, -1); new[o] = np.arange(len(o)); return dict(p, F=new[F]) | {k: p[k][o] for k in 'VNUCJW'}
