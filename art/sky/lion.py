"""WOLKENTUIN, the living lion turtle: its body as one skin that bends (head with mane, jaw, lids and ears, neck, four limbs, tail, trunk), in three levels of
detail, with a painted atlas of its own (colour + the small shapes as a normal map) and the loose hair of the mane as ribbons. All shapes and all paint
are made here with numbers: soft bodies as distance fields; the paint is worked out per point of the atlas from where that point lies on the body.
This file builds; what it builds is in turtle_head.py (head, neck, mane), turtle_mane.py (loose hair), turtle_limbs.py (limbs, tail, trunk) and softbody.py (the kit).

    python lion.py <assets folder> [--size 2048] [--fast] [--keep file.npz [--again]] [--nopaint]     (python with bpy: thins out the nets and lays them flat)
      lionturtle.pack     lb_head, lb_limb, lb_tail, lb_trunk, lb_lid_u, lb_lid_d: names end in _h (near, PC), _m (near, phone), _f (far); lb_hair_h, _m
      lion.webp lion_n.webp (+ _s)   colour, normal map          mane.webp (+ _s)   hair, leaves and hanging plants, with alpha
echo/turtle_body.js hangs it on bones. 1/8 of its size like turtle.pack; x to the head, y up, z to the side. The head and the trunk are one half (z >= 0): the
other is its mirror. The colours of the points are no colours here but how loose it hangs: r jaw, g where along the neck it is fixed, b wind.
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import softbody
from softbody import *
import turtle_head as H, turtle_mane as M, turtle_limbs as B, turtle_sheet as S
B.use(softbody); C, EYE = H.C, H.EYE
FAST = '--fast' in sys.argv
def opt(n, d): return type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
SIZE = opt('--size', 2048)
def _paint(a): return paint_(*a)
def paint(name, P, N, D, O):
    """in pieces, on more than one core"""
    n = 20000
    if len(P) < 2 * n: return paint_(name, P, N, D, O)
    with get_context('fork').Pool(4) as p: R = p.map(_paint, [(name, P[i:i + n], N[i:i + n], {k: v[i:i + n] for k, v in D.items()}, O[i:i + n]) for i in range(0, len(P), n)], 1)
    return np.concatenate([a for a, _ in R]), np.concatenate([b for _, b in R])
def paint_(name, P, N, D, O): return H.paint(P, N, D, O) if name == 'head' else H.lid_paint(P, N) if name.startswith('lid') else B.paint(name, P, N, D, O)

# ------------------------------------------------------------------ nets, laid flat, in three levels
def flat(parts, margin):
    """parts: [(P, T, weight per triangle)]. All of them on one sheet (Blender's smart projection): the picture places of every corner"""
    import bpy
    V, F, o = [], [], 0
    for P, t, w in parts:
        for k in np.unique(w): q = t[w == k]; u, i = np.unique(q, return_inverse=True); V.append(P[u] * k + A(0, 0, 0)); F.append((i.reshape(-1, 3) + o, np.nonzero(w == k)[0])); o += len(u)
    me = bpy.data.meshes.new('a'); me.from_pydata(np.concatenate(V).tolist(), [], np.concatenate([f for f, _ in F]).tolist()); ob = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=margin, area_weight=.4, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=margin, shape_method='CONCAVE', rotate=True, scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 3, 2); bpy.data.objects.remove(ob); out, a, i = [], 0, 0
    for P, t, w in parts:
        q = np.zeros((len(t), 3, 2), F4)
        for k in np.unique(w): f, where = F[i]; q[where] = U[a:a + len(f)]; a += len(f); i += 1
        out.append(q)
    return out
def tidy(P, t):
    """without the smallest triangle at every edge that more than two share: Blender will not thin out a net round such an edge"""
    area = np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1); on = np.ones(len(t), bool)
    while True:
        f = np.nonzero(on)[0]; e = np.sort(np.r_[t[f][:, :2], t[f][:, 1:], t[f][:, [2, 0]]], 1); w = np.tile(f, 3); _, i, c = np.unique(e, axis=0, return_inverse=True, return_counts=True); i = i.ravel(); bad = np.nonzero(c[i] > 2)[0]
        if not len(bad): return on
        o = bad[np.argsort(area[w[bad]])]; _, k = np.unique(i[o], return_index=True); on[w[o[k]]] = False
def fewer(P, t, U, many):
    """thinner, and its picture places go along"""
    if len(U) != len(t): U = np.zeros((len(t), 3, 2))
    if len(t) <= many: return P, t, U
    if many < 1000: k = tidy(P, t); t, U = t[k], U[k]
    import bpy
    me = bpy.data.meshes.new('q'); me.from_pydata(P.tolist(), [], t.tolist()); l = me.uv_layers.new(); l.data.foreach_set('uv', U.astype(F4).ravel()); ob = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = many / len(t); m.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([x.vertices[:] for x in e.loop_triangles]); L = np.array([x.loops[:] for x in e.loop_triangles]); q = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', q); bpy.data.objects.remove(ob); return V, F, q.reshape(-1, 2)[L]

def far_off(name, P, t, U, many):
    """for far away a net of its own, round and closed, laid over the fine one: every corner looks up its place in the picture there"""
    from scipy.spatial import cKDTree
    lo, hi, h = dict(limb=((-19, -16, -17), (54, 14, 17), 1.5), tail=((-64, -16, -16), (18, 16, 16), 1.1))[name]; V, F, _ = fewer(*clean(*net(BODIES[name], lo, hi, h)), np.zeros((9, 3, 2)), many); a, b, c = P[t[:, 0]], P[t[:, 1]], P[t[:, 2]]; tree = cKDTree((a + b + c) / 3); m = V[F].mean(1); u = np.zeros((len(F), 3, 2)); todo = np.ones(len(F), bool)
    dens = np.median(np.linalg.norm(U[:, 1] - U[:, 0], axis=1) / np.maximum(np.linalg.norm(b - a, axis=1), 1e-6)); size = np.linalg.norm(V[F] - m[:, None], axis=2).max(1)
    for s in (1, .8, .6, .4, .2, .05):                                          # over a seam the corners come closer to the middle, until all three lie on one piece
        k = np.nonzero(todo)[0]; q = (m[k, None] + (V[F[k]] - m[k, None]) * s).reshape(-1, 3); j = tree.query(q)[1]; e1, e2, d = b[j] - a[j], c[j] - a[j], q - a[j]; aa, bb, ab, da, db = [(x * y).sum(1) for x, y in ((e1, e1), (e2, e2), (e1, e2), (d, e1), (d, e2))]; det = np.maximum(aa * bb - ab * ab, 1e-9); v, w = np.clip((da * bb - db * ab) / det, 0, 1), np.clip((db * aa - da * ab) / det, 0, 1); o = np.maximum(v + w, 1); v, w = v / o, w / o
        x = (U[j, 0] * (1 - v - w)[:, None] + U[j, 1] * v[:, None] + U[j, 2] * w[:, None]).reshape(-1, 3, 2); ok = np.linalg.norm(x - x.mean(1, keepdims=True), axis=2).max(1) < size[k] * s * dens * 1.7 + 1e-4; u[k] = np.where(ok[:, None, None] | (s == .05), x if s > .05 else x[:, :1].repeat(3, 1), u[k]); todo[k[ok]] = False
    return V, F, u

def way_out(name, P, e=.16):
    f = BODIES[name]; q = f.half; K = A((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)).reshape(4, 3); return unit(sum(np.concatenate([f.ask(P[i:i + 3000] + k * e) for i in range(0, len(P), 3000)])[:, None] * k for k in K))
def hang(name, P): return H.loose(P) if name == 'head' else np.zeros((len(P), 3))
def sheet_of(parts, U, N, high, size):
    """the atlas: colour and small shapes. For every dot: on which triangle it lies, where that is on the body, and what is painted there"""
    col = np.zeros((size, size, 3), F4); nor = np.zeros((size, size, 3), F4) + [0, 0, 1]; H = np.zeros((size, size), F4); on = np.zeros((size, size), bool); G = np.zeros((size, size, 3), F4); fr = np.zeros((size, size, 9), F4); px = np.ones((size, size), F4)
    for (name, P, t), u, n, up in zip(parts, U, N, high):
        X, Y, I, B = [], [], [], []; q = u * size - .5
        lo, hi = np.floor(q.min(1)).astype(int), np.ceil(q.max(1)).astype(int); a, b, c = q[:, 0], q[:, 1], q[:, 2]; det = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
        for i in np.nonzero(np.abs(det) > 1e-7)[0]:
            x, y = np.meshgrid(np.arange(max(0, lo[i, 0]), min(size, hi[i, 0] + 1)), np.arange(max(0, lo[i, 1]), min(size, hi[i, 1] + 1))); x, y = x.ravel(), y.ravel(); w1 = ((x - a[i, 0]) * (c[i, 1] - a[i, 1]) - (c[i, 0] - a[i, 0]) * (y - a[i, 1])) / det[i]; w2 = ((b[i, 0] - a[i, 0]) * (y - a[i, 1]) - (x - a[i, 0]) * (b[i, 1] - a[i, 1])) / det[i]; k = (w1 > -.02) & (w2 > -.02) & (w1 + w2 < 1.02)
            if k.any(): X.append(x[k]); Y.append(y[k]); I.append(np.full(k.sum(), i)); B.append(np.stack([1 - w1[k] - w2[k], w1[k], w2[k]], 1))
        X, Y, I, B = np.concatenate(X), np.concatenate(Y), np.concatenate(I), np.concatenate(B)[..., None]
        o = np.argsort((up[I] * B[..., 0]).sum(1), kind='stable'); X, Y, I, B = X[o], Y[o], I[o], B[o]                                             # where a lock lies over another in the sheet, the topmost wins
        p = (P[t[I]] * B).sum(1); m = unit((n[t[I]] * B).sum(1)); e1, e2 = P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; dt = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; dt = np.where(np.abs(dt) < 1e-12, 1e-12, dt)[:, None]; Tu, Tv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / dt, (e2 * d1[:, :1] - e1 * d2[:, :1]) / dt
        if name in BODIES: g, d, D, O = look_at(name, p, m); p = p - g * np.clip(d, -.5, .5)[:, None]
        else: g, D, O = m.astype(F4), {}, np.ones(len(p), F4)
        c, h = paint(name, p, g, D, O); tu, tv = Tu[I], Tv[I]; px[Y, X] = np.sqrt(np.linalg.norm(tu, axis=1) * np.linalg.norm(tv, axis=1)) / size; tu, tv = unit(tu - m * (tu * m).sum(1, keepdims=True)), unit(tv - m * (tv * m).sum(1, keepdims=True)); col[Y, X] = c; H[Y, X] = h; on[Y, X] = True; fr[Y, X] = np.stack([(g * tu).sum(1), (g * tv).sum(1), (g * m).sum(1)] + [0 * h] * 6, 1); print(name, len(p), 'dots', round(time.time() - T0), flush=True)
    from scipy.ndimage import distance_transform_edt as edt
    i = edt(~on, return_distances=False, return_indices=True); H = H[tuple(i)]; px = px[tuple(i)]; dx = np.gradient(H, axis=1) / px; dy = np.gradient(H, axis=0) / px; q = fr[..., :3]; nor = unit(np.stack([q[..., 0] - np.clip(dx, -1.4, 1.4) * .8, q[..., 1] - np.clip(dy, -1.4, 1.4) * .8, np.maximum(q[..., 2], .25)], -1)); col = col[tuple(i)]; nor = nor[tuple(i)]
    from scipy.ndimage import gaussian_filter as blur
    cav = H - blur(H, 5); col = np.clip(col * (1 + np.clip(cav * 1.5, -.30, .22))[..., None], 0, 1); return col, nor
def picture(a, dst, size, q):
    from PIL import Image; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')); im = im if im.size[0] == size else im.resize((size, size), Image.LANCZOS); im.save(dst, quality=q, method=6); print(dst, os.path.getsize(dst) // 1000, 'kB')

# ------------------------------------------------------------------ all of it
#            fine net, high, phone, far          (head and trunk: one half)
MANY = dict(head=(.33, 13000, 3600, 900), limb=(.42, 4600, 1200, 220), tail=(.42, 2200, 700, 110), trunk=(0, 1000, 700, 120), lid_u=(0, 999, 999, 0), lid_d=(0, 999, 999, 0))
HAIR = dict(h=(960, 4, 1.08), m=(300, 3, 1.45))                                  # how many ribbons on one side, in how many pieces, how wide
def main(dst):
    global T0; T0 = time.time(); keep = opt('--keep', '') or None; import garden as G, gzip
    BODIES.update(head=H.head(), limb=B.limb(), tail=B.tail()); fine = 1.5 if FAST else 1
    if keep and os.path.exists(keep) and '--again' not in sys.argv: z = np.load(keep, allow_pickle=True); parts, U, high = [z[k].item() for k in ('parts', 'U', 'high')]
    else:
        parts = {}
        P, t = half_net(BODIES['head'], (-20, -38, 0), (64, 40, 38), MANY['head'][0] * fine); print('net', len(t), round(time.time() - T0), flush=True); np.savez(dst + '/net.npz', P=P, t=t); parts['head'] = S.thinner(P, t, MANY['head'][1])
        P, t = clean(*net(BODIES['limb'], (-19, -16, -17), (54, 14, 17), MANY['limb'][0] * fine)); parts['limb'] = thin(P, t, MANY['limb'][1]); P, t = clean(*net(BODIES['tail'], (-64, -16, -16), (18, 16, 16), MANY['tail'][0] * fine)); parts['tail'] = thin(P, t, MANY['tail'][1]); parts = {k: clean(*v) for k, v in parts.items()}
        P, N, t = B.trunk(); parts['trunk'] = (P, t); parts['lid_u'] = H.lid(True)[::2]; parts['lid_d'] = H.lid(False)[::2]; print('thin', {k: len(v[1]) for k, v in parts.items()}, round(time.time() - T0), flush=True)
        way = dict(head=(S.head, 1.0), limb=(S.limb, .62), tail=(S.tail, .5)); L = [(k, P, t, [(f, u, h, w * way[k][1]) for f, u, h, w in way[k][0](P, t)] if k in way else [(np.arange(len(t)), S.smart(P, t), np.zeros((len(t), 3)), .32 if k == 'trunk' else 1.3)]) for k, (P, t) in parts.items()]
        U, high = S.lay(L, .002); print('flat', round(time.time() - T0), flush=True)
        if keep: np.savez(keep, parts=np.array(parts, dtype=object), U=np.array(U, dtype=object), high=np.array(high, dtype=object))
    nor = {}
    for k, (P, t) in parts.items(): nor[k] = way_out(k, P) if k in BODIES else B.trunk()[1] if k == 'trunk' else H.lid(k == 'lid_u')[1]
    used = [np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1])).sum() / 2 for u in U.values()]; print('sheet used', round(sum(used), 2), dict(zip(U, np.round(used, 3))))
    if '--nopaint' not in sys.argv:
        col, nm = sheet_of([(k, *parts[k]) for k in parts], [U[k] for k in parts], [nor[k] for k in parts], [high[k] for k in parts], SIZE); picture(col, dst + '/lion.webp', SIZE, 74); picture(col, dst + '/lion_s.webp', 1024, 54); picture(nm * .5 + .5, dst + '/lion_n.webp', min(SIZE, 2048), 70)
        h = M.picture_of_hair(); picture(h, dst + '/mane.webp', 1024, 82); picture(h, dst + '/mane_s.webp', 512, 80)
    items = []
    for k, (P, t) in parts.items():
        for lv, many in zip('hmf', MANY[k][1:]):
            if not many: continue
            p, f, u = (P, t, U[k]) if lv == 'h' else far_off(k, P, t, U[k], many) if lv == 'f' and k in ('limb', 'tail') else fewer(P, t, U[k], many)
            if k == 'head':
                from collections import Counter; e = np.sort(np.r_[f[:, :2], f[:, 1:], f[:, [2, 0]]], 1); q, cn = np.unique(e, axis=0, return_counts=True); p[np.unique(q[cn == 1]), 2] = np.where(np.abs(p[np.unique(q[cn == 1]), 2]) < 1.5, 0, p[np.unique(q[cn == 1]), 2])
            n = way_out(k, p, .16 if lv == 'h' else .5 if lv == 'm' else 1.2) if k in BODIES else nor[k] if len(p) == len(P) else B.trunk_way(p); w = hang(k, p)
            if k == 'head' and lv == 'm': m = p[f].mean(1) - C; g = ~((np.ptp(w[f][:, :, 0], axis=1) > .40) & (m[:, 0] > 9.5) & (m[:, 1] > -11.5)); print('corner of the mouth, phone: without', int((~g).sum()), 'triangles'); f, u = f[g], u[g]    # large triangles from lip to lip would hang there like strings
            w = w ** (1 / 2.2); i = f.reshape(-1); items.append((f'lb_{k}_{lv}', {'skin': (p[i] / 8, n[i], u.reshape(-1, 2), w[i], np.arange(len(i)).reshape(-1, 3))}))
            if k == 'head' and lv in HAIR: V, NN, UU, K, F = M.tresses(BODIES['head'], *HAIR[lv][:2], wide=HAIR[lv][2], whiskers=lv == 'h'); items.append((f'lb_hair_{lv}', {'skin': (V / 8, NN, UU, np.clip(K, 0, 1) ** (1 / 2.2), F)}))
    b = G.glb(items, {}); g = gzip.compress(b, 9, mtime=0); open(dst + '/lionturtle.pack', 'wb').write(g); print('pack', len(g) // 1000, 'kB', {n: len(v['skin'][4]) for n, v in items}, round(time.time() - T0))
if __name__ == '__main__': main([a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] not in ('--size', '--keep')][0])
