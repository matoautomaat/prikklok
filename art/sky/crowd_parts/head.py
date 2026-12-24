"""WOLKENTUIN - the heads of everybody in the restaurant, for crowd.py (BODY). Nothing here is a picture of somebody: all shapes are sums, all faces are
painted by face_paint.py.   head(id, lo) -> dict(V, N, F, U, C, W)   paint(id, w, h) -> the cell of the sheet   info(id) -> eye, mouth, top
V: metres of rig.py; U: 0..1 in the cell of that person, v down; C: shade r g b and what it is made of (.6 skin, .8 hair, 1 cloth); W: {bone: weights}."""
import os, sys, functools, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
from head_shape import head_mesh, neck_mesh, ear, lay, unit, step, gauss, quads, normals
import face_paint as FP
from face_paint import uv
from hair_volume import Vol
from head_who import WHO
import head_hair as HH
IDS = list(WHO)
def info(who): p = WHO[who]; z = .150; return dict(eye=[0, p['eye'][1], z - .012], mouth=[0, p['my'] - p['long'] * .55, z + .002], top=float(_top(who)))
@functools.lru_cache(None)
def _top(who): return max(q['V'][:, 1].max() for q in _hair(who, True).q)
@functools.lru_cache(None)
def _hair(who, lo): p = WHO[who]; H = Vol(p, lo); HH.STYLE[p['style']](H, p); H.finish(); return H
paint = lambda who, w=592, h=512: FP.paint(WHO[who], w, h)
COVER = dict(hijab=(1.42, 62, 1.24), bucket=(1.47, 84, 1.30), afro=(1.50, 66, 1.27))
def cover(p):
    y0, a0, y1 = COVER.get(p['style'], (1.478, 84, 1.295)); return lambda V: (V[:, 1] > y0) | ((np.degrees(np.abs(np.arctan2(V[:, 0], V[:, 2]))) > a0) & (V[:, 1] > y1 + .07 * (np.degrees(np.abs(np.arctan2(V[:, 0], V[:, 2]))) < 125)))
RAYS = r"""
#include <math.h>
/* rays from n points: k directions round every normal; out: mean free part of reach, and how many rays get away. stop > 0: enough when that many get away */
void rays(int nt, const float *A, const float *E1, const float *E2, const float *M, const float *R, int n, const float *O, const float *N, int k, const float *D, float reach, const int *skip, int stop, float *free_, int *away) {
  static int near_[65536];
  for (int p = 0; p < n; p++) { const float *o = O + 3 * p, *z = N + 3 * p; int m = 0, w = 0; float s = 0;
    for (int i = 0; i < nt; i++) { float a = M[3*i]-o[0], b = M[3*i+1]-o[1], c = M[3*i+2]-o[2], r = reach + R[i]; if (i != skip[p] && a*a+b*b+c*c < r*r) near_[m++] = i; }
    float ux = fabsf(z[1]) < .9f ? 0 : 1, uy = 1 - ux, x[3] = { z[1]*0 - z[2]*uy, z[2]*ux - z[0]*0, z[0]*uy - z[1]*ux }, l = 1 / sqrtf(x[0]*x[0]+x[1]*x[1]+x[2]*x[2]); for (int j = 0; j < 3; j++) x[j] *= l; float y[3] = { z[1]*x[2]-z[2]*x[1], z[2]*x[0]-z[0]*x[2], z[0]*x[1]-z[1]*x[0] };
    for (int q = 0; q < k; q++) { float d[3], t = reach; for (int j = 0; j < 3; j++) d[j] = D[3*q]*x[j] + D[3*q+1]*y[j] + D[3*q+2]*z[j];
      for (int c = 0; c < m; c++) { int i = near_[c]; const float *a = A+3*i, *e = E1+3*i, *f = E2+3*i; float h[3] = { d[1]*f[2]-d[2]*f[1], d[2]*f[0]-d[0]*f[2], d[0]*f[1]-d[1]*f[0] }, g = h[0]*e[0]+h[1]*e[1]+h[2]*e[2]; if (fabsf(g) < 1e-12f) continue; g = 1/g; float v[3] = { o[0]-a[0], o[1]-a[1], o[2]-a[2] }, u = g*(h[0]*v[0]+h[1]*v[1]+h[2]*v[2]); if (u < -.01f || u > 1.01f) continue; float r[3] = { v[1]*e[2]-v[2]*e[1], v[2]*e[0]-v[0]*e[2], v[0]*e[1]-v[1]*e[0] }, b = g*(d[0]*r[0]+d[1]*r[1]+d[2]*r[2]); if (b < -.01f || u+b > 1.01f) continue; float tt = g*(f[0]*r[0]+f[1]*r[1]+f[2]*r[2]); if (tt > 1e-4f && tt < t) t = tt; }
      s += t / reach; w += t >= reach; if (stop && w >= stop) break; }
    free_[p] = s / k; away[p] = w; } }"""
@functools.lru_cache(None)
def _c():
    from hair_volume import built; return built(RAYS, '-ffast-math')
def rays(V, F, O, N, k, reach, skip=None, stop=0):
    """how much of the sky the points O see (0..1), against all triangles; and how many of k rays get away"""
    import ctypes; i = np.arange(k) + .5; r = np.sqrt(i / k); a = i * 2.399963; D = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)]; A, E1, E2 = V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; M = A + (E1 + E2) / 3; R = np.linalg.norm(V[F] - M[:, None], axis=2).max(1); f = [np.ascontiguousarray(x, 'f4') for x in (A, E1, E2, M, R, O, N, D)]; p = lambda x: x.ctypes.data_as(ctypes.c_void_p); n = len(O); skip = np.full(n, -1, 'i4') if skip is None else np.ascontiguousarray(skip, 'i4'); s, w = np.empty(n, 'f4'), np.empty(n, 'i4')
    _c().rays(len(F), *map(p, f[:5]), n, p(f[5]), p(f[6]), k, p(f[7]), ctypes.c_float(reach), p(skip), stop, p(s), p(w)); return s, w
def hidden(V, F, reach=.16, k=48):
    """triangles that see nothing but the inside of the hair: True"""
    A, E1, E2 = V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; n = unit(np.cross(E1, E2)); out = np.ones(len(F), bool)
    for u, v in ((1/3, 1/3), (.06, .06), (.88, .06), (.06, .88), (.47, .47), (.06, .47), (.47, .06), (.2, .6), (.6, .2), (.2, .2)):
        i = np.nonzero(out)[0]
        if len(i): _, w = rays(V, F, A[i] + E1[i] * u + E2[i] * v + n[i] * .0012, n[i], k, reach, i, 2); out[i[w >= 2]] = False
    return out
shine = lambda V, F, N, reach=.09, k=40: rays(V, F, V + N * .0035, N, k, reach)[0].astype(float)
COUNT = []
@functools.lru_cache(None)
def _head(who, lo):
    """a head that was made before with the same numbers and the same code is taken from the temporary folder"""
    import hashlib, inspect, tempfile, hair_volume, hair_kit, head_shape; me = os.path.join(tempfile.gettempdir(), 'crowd_heads'); os.makedirs(me, exist_ok=True); p = WHO[who]; f = HH.STYLE[p['style']]; other = set(HH.STYLE.values()) - {f, HH.messy, HH.short, HH.bob}
    text = inspect.getsource(f) + repr(sorted(p.items(), key=str)) + repr(FP.BOX) + ''.join(inspect.getsource(m) for m in (hair_volume, hair_kit, head_shape)) + inspect.getsource(sys.modules[__name__]) + ''.join(inspect.getsource(g) for n, g in sorted(vars(HH).items()) if inspect.isfunction(g) and g.__module__ == HH.__name__ and g not in other and g.__name__ != '<lambda>'); f = f"{me}/{who}{'~' if lo else ''}_{hashlib.sha1(text.encode()).hexdigest()[:16]}.npy"
    if not os.path.exists(f): q = _make(who, lo); np.save(f'{f}.{os.getpid()}.npy', q, allow_pickle=True); os.replace(f'{f}.{os.getpid()}.npy', f)
    return np.load(f, allow_pickle=True).item()
def _make(who, lo):
    COUNT.clear()
    p = WHO[who]; H = _hair(who, lo); V, N, F = head_mesh(p, lo); Fc = F; parts = []
    def part(V, N, F, U, S=1., M=.6, bone=None, name=''): COUNT.append((name, len(F))); V = np.asarray(V, float); parts.append((V, np.asarray(N, float), np.asarray(F, int), np.asarray(U, float), np.broadcast_to(np.asarray(S, float), (len(V),)).astype(float), np.broadcast_to(np.asarray(M, float), (len(V),)).astype(float), bone))
    x, y, z = V.T; name = 'light' if lo else 'base'; mm = FP.BOX[name][1] / 1000; hh = mm * FP.BOX[name][0][3] / FP.BOX[name][0][2]; f = step(.030, .070, z); u = (.5 + x / mm * f + (1 - f) * np.sign(x) * .47) if lo else .5 + np.sign(x) * (np.abs(x) + np.maximum(.060 - z, 0) * .25) / mm; U = uv(name, np.clip(u, .02, .98), np.clip(.5 - (y - 1.312) / hh, .02, .98)); part(V, N, Fc, U)
    a, b, c = neck_mesh(p, lo); part(a, b, c, np.broadcast_to(uv('skin', 0., 0.), (len(a), 2)))
    if p['style'] not in ('hijab',) and not (lo and p['style'] in ('waves', 'afro', 'bob', 'girl', 'longcurls', 'puffs', 'shortbob') and (p['style'] == 'waves' or not p.get('gold'))):
        a, b, c, s = ear(p, lo); q = np.broadcast_to(uv('skin', 0., 0.), (len(a), 2)); part(a, b, c, q, s); part(a * [-1, 1, 1], b * [-1, 1, 1], c[:, ::-1], q, s)
    if p.get('glasses'): HH.glasses(H, p)
    if p.get('gold'): HH.hoops(H, p, 'gold')
    if p.get('silver'): HH.hoops(H, p, 'silver')
    if p.get('stache') or p.get('old') == 1: HH.moustache(H, p)
    for q in H.q: part(q['V'], q['N'], q['F'], q['U'], q['S'], q['M'], q['B'])
    if not lo: # the moving pieces of the face
        ex, ey = p['eye'][:2]; my = info(who)['mouth'][1]
        def patch(tile, cx, cy, nx, ny, mirror, bone, at, up=.0013, face=(V, F, N)):
            (_, _, w, h), mm = FP.BOX[tile]; w, h = mm / 1000, mm / 1000 * h / w; m = .985; gx, gy = np.meshgrid(np.linspace(-.5, .5, nx + 1) * w * m, np.linspace(.5, -.5, ny + 1) * h * m); xy = np.c_[(cx + gx.ravel()) * mirror, cy + gy.ravel() + at]; P, W = lay(face[0], face[1], xy); n = unit(np.array([sum(face[2][i] * k for i, k in zip(t, w_)) for t, w_ in W])); P = P + n * up; G = quads(ny + 1, nx + 1)[:, ::-1]; G = G if mirror > 0 else G[:, ::-1]; e = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); G = G if e[:, 2].sum() > 0 else G[:, ::-1]; part(P, n, G, uv(tile, .5 + gx.ravel() / w, .5 - gy.ravel() / h, .4), 1., .6, bone)
        for q in (1, -1): patch('eye', ex, ey, 5, 4, q, 'eyes', 0., .0024); patch('joy', ex, ey, 5, 2, q, 'joy', 0., .0026); patch('brow', ex, ey, 6, 2, q, 'brow', p['brown'] / 1000, .0034)
        patch('nose', 0., 1.3035 + p['nosey'], 4, 2, 1, 'head', 0., .0010); patch('smile', 0., my, 6, 2, 1, 'smile', 0., .0026); patch('talk', 0., my, 4, 3, 1, 'talk', -.004, .0028)
    k = np.cumsum([0] + [len(q[0]) for q in parts]); V = np.concatenate([q[0] for q in parts]); N = unit(np.concatenate([q[1] for q in parts])); F = np.concatenate([q[2] + i for q, i in zip(parts, k)]); U = np.concatenate([q[3] for q in parts]); S = np.concatenate([q[4] for q in parts]); M = np.concatenate([q[5] for q in parts])
    b = np.array([q[6] in ('eyes', 'joy', 'smile', 'talk', 'brow') for q in parts for _ in range(len(q[0]))]); m = b[F].any(1); g = F[~m]; F = np.r_[g[~hidden(V, g)], F[m]]
    COUNT.append(np.bincount(np.searchsorted(k, F[:, 0], 'right') - 1, minlength=len(parts)))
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
