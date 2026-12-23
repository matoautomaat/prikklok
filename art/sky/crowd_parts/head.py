"""WOLKENTUIN - the heads of everybody in the restaurant, for crowd.py (BODY). Nothing here is a picture of somebody: all shapes are sums, all faces are
painted by face_paint.py.   head(id, lo) -> dict(V, N, F, U, C, W)   paint(id, w, h) -> the cell of the sheet   info(id) -> eye, mouth, top
V: metres of rig.py; U: 0..1 in the cell of that person, v down; C: shade r g b and what it is made of (.6 skin, .8 hair, 1 cloth); W: {bone: weights}."""
import os, sys, functools, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
from head_shape import head_mesh, neck_mesh, ear, lay, unit, step, gauss, quads, normals
import face_paint as FP
from face_paint import uv
from hair_kit import Hair
from head_who import WHO
import head_hair as HH
IDS = list(WHO)
def info(who): p = WHO[who]; z = .150; return dict(eye=[0, p['eye'][1], z - .012], mouth=[0, p['my'] - p['long'] * .55, z + .002], top=float(_top(who)))
@functools.lru_cache(None)
def _top(who): return max(q['V'][:, 1].max() for q in _hair(who, True).q)
@functools.lru_cache(None)
def _hair(who, lo): p = WHO[who]; H = Hair(p, lo); HH.STYLE[p['style']](H, p); return H
paint = lambda who, w=592, h=512: FP.paint(WHO[who], w, h)
COVER = dict(hijab=(1.42, 62, 1.24), bucket=(1.47, 84, 1.30), afro=(1.50, 66, 1.27))
def cover(p):
    y0, a0, y1 = COVER.get(p['style'], (1.478, 84, 1.295)); return lambda V: (V[:, 1] > y0) | ((np.degrees(np.abs(np.arctan2(V[:, 0], V[:, 2]))) > a0) & (V[:, 1] > y1 + .07 * (np.degrees(np.abs(np.arctan2(V[:, 0], V[:, 2]))) < 125)))
def hidden(V, F, N, reach=.16, k=36):
    """triangles that see nothing but the inside of the hair: True"""
    i = np.arange(k) + .5; r = np.sqrt(i / k); a = i * 2.399963; d = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)]; A, E1, E2 = V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; n = unit(np.cross(E1, E2)); T = unit(np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))); B = np.cross(n, T); mid = A + (E1 + E2) / 3; size = np.linalg.norm(E1, axis=1) + np.linalg.norm(E2, axis=1); out = np.ones(len(F), bool)
    for q in ((1/3, 1/3), (.06, .06), (.88, .06), (.06, .88), (.47, .47), (.06, .47), (.47, .06)):
        for v in np.nonzero(out)[0]:
            o = A[v] + E1[v] * q[0] + E2[v] * q[1] + n[v] * .0012; near = np.linalg.norm(mid - o, axis=1) < reach + size * .6; near[v] = False; e1, e2 = E1[near], E2[near]; D = d[:, :1] * T[v] + d[:, 1:2] * B[v] + d[:, 2:] * n[v]; h = np.cross(D[:, None], e2[None]); g = (h * e1).sum(-1); g = np.where(np.abs(g) < 1e-12, 1e-12, g); s = o - A[near]; u = (h * s).sum(-1) / g; c = np.cross(s, e1); w = (D[:, None] * c).sum(-1) / g; t = (e2 * c).sum(-1) / g; hit = ((u >= -.01) & (w >= -.01) & (u + w <= 1.01) & (t > 1e-5) & (t < reach)).any(1); out[v] = hit.sum() >= k - 1
    return out
def shine(V, F, N, reach=.09, k=22):
    """how much of the sky every point sees (0..1), by rays against all triangles"""
    i = np.arange(k) + .5; r = np.sqrt(i / k); a = i * 2.399963; d = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)]; A, E1, E2 = V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; o = np.empty(len(V)); T = unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))); B = np.cross(N, T); mid = A + (E1 + E2) / 3; size = np.linalg.norm(E1, axis=1) + np.linalg.norm(E2, axis=1)
    for v in range(len(V)):
        near = np.linalg.norm(mid - V[v], axis=1) < reach + size * .6; a_, e1, e2 = A[near], E1[near], E2[near]; D = d[:, :1] * T[v] + d[:, 1:2] * B[v] + d[:, 2:] * N[v]; O = V[v] + N[v] * .0035; h = np.cross(D[:, None], e2[None]); g = (h * e1).sum(-1); g = np.where(np.abs(g) < 1e-12, 1e-12, g); s = O - a_; u = (h * s).sum(-1) / g; q = np.cross(s, e1); w = (D[:, None] * q).sum(-1) / g; t = (e2 * q).sum(-1) / g; hit = (u >= 0) & (w >= 0) & (u + w <= 1) & (t > 1e-4) & (t < reach); t = np.where(hit, t, reach).min(1); o[v] = (t / reach).mean()
    return o
@functools.lru_cache(None)
def _head(who, lo):
    p = WHO[who]; H = _hair(who, lo); V, N, F = head_mesh(p, lo); Fc = head_mesh(p, lo, cover(p))[2]; parts = []
    def part(V, N, F, U, S=1., M=.6, bone=None): V = np.asarray(V, float); parts.append((V, np.asarray(N, float), np.asarray(F, int), np.asarray(U, float), np.broadcast_to(np.asarray(S, float), (len(V),)).astype(float), np.broadcast_to(np.asarray(M, float), (len(V),)).astype(float), bone))
    x, y, z = V.T; name = 'light' if lo else 'base'; mm = FP.BOX[name][1] / 1000; f = step(.030, .070, z); u = (.5 + x / mm * f + (1 - f) * np.sign(x) * .47) if lo else .5 + np.sign(x) * (np.abs(x) + np.maximum(.060 - z, 0) * .35) / mm; U = uv(name, np.clip(u, .02, .98), np.clip(.5 - (y - 1.312) / .2042, .02, .98)); back = (V[Fc, 2] < -.004).all(1) if p.get('beardc') else np.zeros(len(Fc), bool); part(V, N, Fc[~back], U); back.any() and part(V, N, Fc[back], np.broadcast_to(uv('skin', 0., 0.), (len(V), 2)))
    a, b, c = neck_mesh(p, lo); part(a, b, c, np.broadcast_to(uv('skin', 0., 0.), (len(a), 2)))
    if p['style'] not in ('hijab',) and not (lo and p['style'] in ('waves', 'afro', 'bob', 'girl', 'straight', 'longcurls', 'puffs', 'shortbob')):
        a, b, c, s = ear(p, lo); q = np.broadcast_to(uv('skin', 0., 0.), (len(a), 2)); part(a, b, c, q, s); part(a * [-1, 1, 1], b * [-1, 1, 1], c[:, ::-1], q, s)
    if p.get('glasses'): HH.glasses(H, p)
    if p.get('gold'): HH.hoops(H, p, 'gold')
    if p.get('silver'): HH.hoops(H, p, 'silver')
    if p.get('stache') or p.get('old'): HH.moustache(H, p)
    for q in H.q: part(q['V'], q['N'], q['F'], q['U'], q['S'], q['M'], q['B'])
    if not lo: # the moving pieces of the face
        ex, ey = p['eye'][:2]; my = info(who)['mouth'][1]
        def patch(tile, cx, cy, nx, ny, mirror, bone, at, up=.0013, face=(V, F, N)):
            (_, _, w, h), mm = FP.BOX[tile]; w, h = mm / 1000, mm / 1000 * h / w; m = .985; gx, gy = np.meshgrid(np.linspace(-.5, .5, nx + 1) * w * m, np.linspace(.5, -.5, ny + 1) * h * m); xy = np.c_[(cx + gx.ravel()) * mirror, cy + gy.ravel() + at]; P, W = lay(face[0], face[1], xy); n = unit(np.array([sum(face[2][i] * k for i, k in zip(t, w_)) for t, w_ in W])); P = P + n * up; G = quads(ny + 1, nx + 1)[:, ::-1]; G = G if mirror > 0 else G[:, ::-1]; e = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); G = G if e[:, 2].sum() > 0 else G[:, ::-1]; part(P, n, G, uv(tile, .5 + gx.ravel() / w, .5 - gy.ravel() / h, .4), 1., .6, bone)
        for q in (1, -1): patch('eye', ex, ey, 4, 3, q, 'eyes', 0.); patch('joy', ex, ey, 4, 1, q, 'joy', 0., .0016); patch('brow', ex, ey, 4, 1, q, 'brow', p['brown'] / 1000, .0030)
        patch('nose', 0., 1.3035 + p['nosey'], 4, 2, 1, 'head', 0., .0010); patch('smile', 0., my, 4, 1, 1, 'smile', 0., .0016); patch('talk', 0., my, 4, 2, 1, 'talk', -.004, .0018)
    k = np.cumsum([0] + [len(q[0]) for q in parts]); V = np.concatenate([q[0] for q in parts]); N = unit(np.concatenate([q[1] for q in parts])); F = np.concatenate([q[2] + i for q, i in zip(parts, k)]); U = np.concatenate([q[3] for q in parts]); S = np.concatenate([q[4] for q in parts]); M = np.concatenate([q[5] for q in parts])
    b = np.array([q[6] in ('eyes', 'joy', 'smile', 'talk', 'brow') for q in parts for _ in range(len(q[0]))]); m = b[F].any(1); g = F[~m]; F = np.r_[g[~hidden(V, g, N)], F[m]]
    use = np.zeros(len(V), bool); use[F] = True; new = np.cumsum(use) - 1; bones = [q[6] for q in parts for _ in range(len(q[0]))]; V, N, U, S, M, F = V[use], N[use], U[use], S[use], M[use], new[F]; bones = [b for b, t in zip(bones, use) if t]
    loose = np.array([b in ('eyes', 'joy', 'smile', 'talk', 'brow') for b in bones]); solid = F[~loose[F].any(1)]; ao = shine(V, solid, N); ao = .42 + .58 * np.clip(ao * 1.18, 0, 1); ao[loose] = 1.
    skin = M < .7; C = np.c_[S * np.where(skin, ao ** .55, ao), S * np.where(skin, ao ** .95, ao), S * np.where(skin, ao ** 1.0, ao), M]
    if loose.any(): # the pieces take the shade of the skin just below them
        from scipy.spatial import cKDTree; t = cKDTree(V[skin & ~loose]); d, i = t.query(V[loose], k=4); w = 1 / np.maximum(d, 1e-4) ** 2; w /= w.sum(1, keepdims=True); C[loose, :3] = (C[skin & ~loose][i, :3] * w[..., None]).sum(1)
    y = V[:, 1]; head = np.where(M < .7, step(1.17, 1.25, y), step(1.08, 1.27, y)); tail = np.where((M > .7) & (M < .95), .35 * step(1.20, 1.02, y), 0.); W = dict(head=np.where(loose, 0, head), tail=np.where(loose, 0, tail), chest=np.where(loose, 0, np.maximum(1 - head - tail, 0)))
    for b in ('eyes', 'joy', 'smile', 'talk', 'brow'): W[b] = np.array([float(x == b) for x in bones])
    return dict(V=V, N=N, F=F, U=U, C=np.clip(C, 0, 1), W={b: w for b, w in W.items() if w.any()})
def head(who, lo=False): q = _head(who, bool(lo)); return {k: (v.copy() if isinstance(v, np.ndarray) else {b: w.copy() for b, w in v.items()}) for k, v in q.items()}
if __name__ == '__main__':
    for w in (sys.argv[1:] or IDS): print(w, len(head(w)['F']), len(head(w, True)['F']), {k: round(v, 3) if isinstance(v, float) else v for k, v in info(w).items()})
