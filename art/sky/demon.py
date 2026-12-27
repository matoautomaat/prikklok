"""THE DEMON CASTLE - every piece of it, made by this script with Blender as a module (bpy): web/sky/assets/demon.pack
    python demon.py <out.pack> [--only a,b] [--fast] [--into old.pack]
Boxes with worn edges, swept horns, turned bells and, for the beasts, stone cut from a field of distances (sculpt). Every piece twice: full and light (_lo).
Metres, y up. What you stand on has its TOP at y = 0, all else its FOOT. Sheet: demon_tex.py. Names and sizes: echo/demon/way.js places them.
"""
import sys, os, math, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import garden_kit as K, garden as G, castle as S, demon_tex as D
from garden_kit import REG, KIND, uv, unit, V3, BASE, H
import bpy
D.lend(REG, KIND, K.UNITS)
for a, b in dict(stone='basalt', slab='flag', wood='oak', gold='bronze', blue='slate', pane='slit').items(): REG[a] = REG[b]; KIND[a] = KIND[b]   # so the tools of the sky castle build in black stone
from castle import rect, pic, slit, grid, chain, piece, C, build, far, unpack, PIECES
PIECES.clear(); PI, TAU = math.pi, 2 * math.pi; sin, cos = math.sin, math.cos
SOOT, WARM = C(.72, .70, .78), C(1.12, .96, .88)

# ------------------------------------------------------------------ tools
def horn(p, pts, r0, r1, tile='bone', seg=8, n=9, ribs=0, flat=1., tint=1., up=(0, 0, 1), power=1.):
    """a horn, a tooth or a claw through these points; ribs = rings that stand out at the thick end"""
    X = np.array(pts, float); m = (3 if r0 > .5 else 2) if p.lo else n; t = np.linspace(0, 1, m + 1); q = X.copy(); k = len(X); u = t * (k - 1); i = np.clip(u.astype(int), 0, k - 2); f = (u - i)[:, None]; g = lambda j: X[np.clip(j, 0, k - 1)] if True else q
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); Y = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3); s = r0 + (r1 - r0) * t ** power
    if ribs and not p.lo: s = s * (1 + .10 * np.sin(t * ribs * TAU) * (1 - t))
    sg = (6 if r0 > .5 else 4) if p.lo else seg; p.sweep(Y, [(cos(a), sin(a) * flat) for a in np.arange(sg) * TAU / sg], tile, up=up, scale=s, soft=70, tint=tint)
def pole(p, a, b, r, tile='iron', seg=6, tint=1.1): # a straight rod in any direction, upright too
    a, b = V3(*a), V3(*b); d = unit(b - a); p.sweep([a, b], [(r * cos(t), r * sin(t)) for t in np.arange(4 if p.lo else seg) * TAU / (4 if p.lo else seg)], tile, up=(0, 0, 1) if abs(d[1]) > .8 else (0, 1, 0), cap=False, soft=80, tint=tint)
def bend(a, b, c, d, n=5): return [tuple((1 - t) ** 3 * V3(*a) + 3 * t * (1 - t) ** 2 * V3(*b) + 3 * t * t * (1 - t) * V3(*c) + t ** 3 * V3(*d)) for t in np.linspace(0, 1, n)]
def drum(p, r0, r1, y0, y1, a0=0., a1=TAU, seg=24, tile='basalt', k=1., tint=1., inn=False):
    """a round wall from a0 to a1 (angle 0 = +x, going to +z), r0 at its foot, r1 at its top, in strips as high as the picture"""
    if p.lo: seg = max(3, round(seg * (.6 if a1 - a0 > 6 else .7)))
    Lu, Lv = REG[tile][4] * k, REG[tile][5] * k * .985; m = max(1, math.ceil((y1 - y0) / Lv - .02)); A = np.linspace(a0, a1, seg + 1); c, s = np.cos(A), np.sin(A); sl = (r0 - r1) / (y1 - y0)
    for i in range(m):
        q0, q1 = i / m, (i + 1) / m; h = min(1, (y1 - y0) / m / Lv); P = np.concatenate([np.stack([c * (r0 + (r1 - r0) * q), np.full(seg + 1, y0 + (y1 - y0) * q), s * (r0 + (r1 - r0) * q)], 1) for q in (q0, q1)]); N = np.tile(np.stack([c, np.full(seg + 1, sl), s], 1), (2, 1)); a = (A - a0) * max(r0, r1) / Lu; w = max(1, round((A[-1] - A[0]) * max(r0, r1) / Lu * 2)) / 2 / ((A[-1] - A[0]) * max(r0, r1) / Lu) if a1 - a0 > 6.2 else 1
        U = np.concatenate([uv(tile, a * w + .5 * (i % 2), np.full(seg + 1, v)) for v in (1, 1 - h)]); j = np.arange(seg); n = seg + 1; p.put(tile, P, -N if inn else N, U, BASE * np.asarray(tint, float) * np.ones((2 * n, 3)), np.concatenate([np.stack([j, j + 1, j + n], 1), np.stack([j + 1, j + n + 1, j + n], 1)]))
def out(p, t, r=0., y=0.): return p.at(cos(t) * r, y, sin(t) * r, ry=PI / 2 - t)       # stand at angle t of a round thing and look outward (+z)
def arch(w, h, n=9, foot=0.):
    """the line of a pointed arch as the picture 'lancet' has it; y = 0 at the sill"""
    u = np.linspace(-1, 1, n); return [(-w / 2, foot)] * (foot is not None) + [(a * w / 2, h - h * .336 * abs(a) ** 2.0) for a in u] + [(w / 2, foot)] * (foot is not None)
def niche(p, w, h, d=.5, tile='lancet', t=.22, tint=1.05, sill=True):
    """a deep window: the light lies back, a carved arch stands round it. origin = middle of the sill on the wall, looks to +z"""
    pic(p, (0, h / 2, .03), (1, 0, 0), (0, 1, 0), w, h, tile)
    if p.lo:
        for s in (-1, 1): p.box((s * (w / 2 + t / 2), h * .34, d / 2), (t, h * .68, d), 'plain', b=0, faces='xXZ', tint=tint)
        X = [(-w / 2, h * .66, d / 2), (0, h + .05, d / 2), (w / 2, h * .66, d / 2)]
    else:
        for s in (-1, 1): p.box((s * (w / 2 + t / 2), h * .33, d / 2), (t, h * .66 + .1, d), 'plain', b=.045, faces='xXZ', tint=tint, scale=1.4); p.box((s * (w / 2 + t / 2), h * .66 + .06, d / 2 + .04), (t + .14, .2, d + .1), 'plain', b=.05, faces='xXyYZ', tint=tint * 1.08)
        X = [(a, b, d / 2) for a, b in arch(w + t, h + t * .6, 9, None)]
    p.sweep(X, [(-t / 2, -d / 2), (t / 2, -d / 2), (t / 2, d / 2 * .8), (0, d / 2 * 1.15), (-t / 2, d / 2 * .8)] if not p.lo else [(-t / 2, -d / 2), (t / 2, -d / 2), (t / 2, d / 2), (-t / 2, d / 2)], 'plain', up=(0, 0, 1), cap=False, soft=30, tint=tint * 1.06)
    if sill: p.box((0, -.14, d / 2 + .06), (w + t * 2 + .3, .28, d + .2), 'plain', b=.06, faces='xXyYZ', tint=tint * 1.1)
def banner(p, w, h, tile='banner', torn=True):
    """hangs from y = 0 down, looks to +z, with a rod and iron ends"""
    n, m = (2, 3) if p.lo else (6, 8); p.skin(lambda a, b: (-(w / 2) + a * w, -b * h * (1 - (.06 * np.abs(np.sin(a * 9.4)) * (b > .97))), .10 + .05 * np.sin(a * 7 + b * 2) * b), n, m, tile, lambda a, b: (a, b), tint=1.1, both=True)
    p.tube([(-w / 2 - .22, .03, .1), (w / 2 + .22, .03, .1)], .05, 'iron', 6)
    if not p.lo: [horn(p, [(s * (w / 2 + .2), .03, .1), (s * (w / 2 + .42), .1, .1), (s * (w / 2 + .46), .34, .1)], .06, .01, 'bronze', 6, 4) for s in (-1, 1)]
def shaft(p, x, z, r, y0, y1, rings=(), tip=1.4, tint=1.0):
    """an eight-sided corner shaft with rings and a horn on its head"""
    with p.at(x, 0, z):
        drum(p, r, r * .94, y0, y1, 0, TAU, 8, 'basalt', 1.3, tint)
        for y in rings: p.lathe([(r * .95, y + .26), (r + .12, y + .18), (r + .12, y + .06), (r * .95, y - .08)], 8, 'basalt', b=0, soft=20, tint=tint * 1.15)
        if tip: p.lathe([(r * .7, y1 + .22), (r + .1, y1 + .1), (r + .1, y1 - .08), (r * .94, y1 - .24)], 8, 'basalt', b=0, soft=20, tint=tint * 1.15); a = math.atan2(z, x); horn(p, [(0, y1 + .1, 0), (cos(a) * .12, y1 + tip * .5, sin(a) * .12), (-cos(a) * .1, y1 + tip, -sin(a) * .1)], r * .72, .03, 'bone', 7, 5, tint=.82)
# ------- stone cut from a field of distances
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ball(X, c, r): c, r = V3(*c), V3(*(r if np.ndim(r) else (r,) * 3)); q = (X - c) / r; l = np.linalg.norm(q, axis=-1); return l * (l - 1) / np.maximum(np.linalg.norm(q / r, axis=-1), 1e-6)
def cap(X, a, b, r0, r1=None): a, b = V3(*a), V3(*b); d = b - a; t = np.clip(((X - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(X - a - t[..., None] * d, axis=-1) - (r0 + ((r1 if r1 is not None else r0) - r0) * t)
def both(X): Y = X.copy(); Y[..., 0] = np.abs(Y[..., 0]); return Y                      # work on one half, the other follows
def sculpt(p, f, lo, hi, cell, want, tile='rock', k=1.8, tint=1., wear=.16):
    """f(X) = distance to the surface (inside is negative) -> skin of quads, thinned to `want` triangles"""
    if p.lo: cell, want = cell * 1.7, int(want * .24)
    lo, hi = V3(*lo), V3(*hi); n = np.ceil((hi - lo) / cell).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]; X = np.stack(np.meshgrid(*ax, indexing='ij'), -1); F = f(X); s = F < 0; c = [slice(0, -1), slice(1, None)]; cnt = np.zeros(n - 1); acc = np.zeros((*(n - 1), 3))
    for a in range(3):                                                             # where an edge of the grid goes through the surface
        A = np.moveaxis(F, a, 0); d = A[1:] - A[:-1]; cr = (A[1:] < 0) != (A[:-1] < 0); t = np.where(cr, -A[:-1] / np.where(cr, d, 1), 0); Q = np.moveaxis(X, a, 0)[:-1].copy(); Q[..., a] += t * cell; cr, Q = np.moveaxis(cr, 0, a), np.moveaxis(Q, 0, a); o = [i for i in range(3) if i != a]
        for i in (0, 1):
            for j in (0, 1): sl = [slice(None)] * 3; sl[o[0]], sl[o[1]] = c[i], c[j]; sl = tuple(sl); cnt += cr[sl]; acc += Q[sl] * cr[sl][..., None]
    on = cnt > 0; idx = -np.ones(cnt.shape, int); idx[on] = np.arange(on.sum()); V = acc[on] / cnt[on][:, None]; T = []
    for a in range(3):
        o = [i for i in range(3) if i != a]; A = np.moveaxis(s, (a, *o), (0, 1, 2)); I = np.moveaxis(idx, (a, *o), (0, 1, 2)); g = (A[1:] != A[:-1])[:, 1:-1, 1:-1]; w = np.argwhere(g); i, j, l = w[:, 0], w[:, 1], w[:, 2]; T.append(np.stack([I[i, j, l], I[i, j + 1, l], I[i, j + 1, l + 1], I[i, j, l + 1]], 1))
    T = np.concatenate(T); T = T[(T >= 0).all(1)]; me = bpy.data.meshes.new('s'); me.from_pydata(V.tolist(), [], T.tolist()); me.validate(); ob = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / (2 * len(T))); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    V = np.array([v.co[:] for v in e.vertices]); T = np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(ob)
    h = cell * .6; N = unit(np.stack([f(V + np.eye(3)[i] * h) - f(V - np.eye(3)[i] * h) for i in range(3)], -1)); q = V[T]; fn = unit(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])); flip = (fn * N[T].sum(1)).sum(1) < 0; T[flip] = T[flip][:, ::-1]; fn[flip] *= -1
    cav = np.clip((f(V + N * cell * 2.2) / (cell * 2.2) - 1) * 6, -1, 1); col = np.clip(1 + wear * 1.6 * -cav, .75, 1.3); Lu, Lv = REG[tile][4] * k, REG[tile][5] * k; tri = lambda v: .03 + .94 * np.abs((v / Lv) % 2 - 1); d = np.argmax(np.abs(fn) * [1, .9, 1.05], 1)
    for a in range(3):                                                             # the picture is laid on from the side a face looks to
        t = T[d == a]
        if not len(t): continue
        ids, inv = np.unique(t.reshape(-1), return_inverse=True); P = V[ids]; x, y = [(2, 1), (0, 2), (0, 1)][a]; p.put(tile, P, .75 * N[ids] + .25 * N[ids], uv(tile, P[:, x] / Lu + .37 * a, tri(P[:, y] + .3 * a)), BASE * np.asarray(tint, float) * col[ids][:, None] * np.ones((len(ids), 3)), inv.reshape(-1, 3))
def wob(X, f, a): return a * np.sin(X[..., 0] * f + 1.3 * np.sin(X[..., 1] * f * .7)) * np.sin(X[..., 1] * f * 1.1 + 2) * np.sin(X[..., 2] * f * .9 + 1)

# ------------------------------------------------------------------ the gate
def beast(X0):
    """the head over the way in: a bull of the deep without a lower jaw; you walk in under its palate"""
    X = both(X0); y = X[..., 1]; z = X[..., 2]; d = ball(X, (0, 9.0, .1), (3.0, 2.35, 1.9)); sn = smax(ball(X, (0, 7.75, 1.7), (1.95, 1.5, 2.6)), 6.2 - y, .25); d = smin(d, sn, .6)
    d = smin(d, cap(X, (3.05, 8.0, .2), (1.55, 6.95, 2.9), .75, .5), .45); d = smin(d, cap(X, (.32, 8.92, 3.05), (2.85, 10.05, 1.5), .36, .56), .14); d = smin(d, cap(X, (0, 10.9, .9), (0, 8.4, 3.75), .5, .36), .4)
    d = smax(d, -cap(X, (1.15, 8.42, 3.2), (2.5, 9.0, 2.2), .36, .33), .1); d = smin(d, cap(X, (.75, 7.96, 3.2), (2.5, 8.34, 2.2), .22, .26), .12); d = smax(d, -ball(X, (.62, 7.62, 4.15), (.34, .3, .55)), .14); d = smin(d, cap(X, (.25, 8.05, 4.05), (1.05, 7.75, 3.85), .2, .16), .16)
    for i in range(4): a = 8.55 + i * .33; d = smin(d, cap(X, (0, a + .1, 3.55 - i * .38), (.66 + .13 * i, a - .24, 3.2 - i * .33), .16, .10), .05)      # wrinkles over the nose
    d = smin(d, cap(X, (.0, 6.55, 4.05), (1.5, 6.32, 2.95), .3, .34), .2); d = smax(d, -ball(X, (0, 5.4, .9), (2.05, 1.75, 3.0)), .2); d = smin(d, cap(X, (2.2, 10.3, .5), (3.1, 10.9, .9), .85, .7), .3); return smax(d, -(z + .9), .05) + wob(X, 5, .03)
def crownwork(p, w, d, y, n=(3, 3), broken=(), h=.95, tint=1.):
    """what sits on a square tower: fangs of stone, a carved rim and teeth"""
    p.box((0, y + .22, 0), (w - .1, .5, d - .1), 'plain', side='trim', b=0, faces='xXzZ', fit=(5, 5), tint=tint * 1.1); p.box((0, y + .62, 0), (w + .16, .3, d + .16), 'plain', b=.07, faces='xXyYzZ', tint=tint * 1.15, scale=1.4); p.box((0, y + .98, 0), (w, .44, d), 'basalt', b=.05, faces='xXYzZ', tint=tint)
    q = 0; r = p.r
    for a in (-1, 1):
        for i in range(n[0]):
            q += 1; e = h * (.45 if q in broken else 1); x = (i + .5) / n[0] * w - w / 2; p.box((x, y + 1.2 + e / 2, a * (d / 2 - .22)), (w / n[0] * .62, e, .44), 'plain', b=.07, faces='xXYzZ', tint=tint * 1.05, scale=1.3, taper=None)
        for i in range(1, n[1] - 1): q += 1; e = h * (.4 if q in broken else 1); p.box((a * (w / 2 - .22), y + 1.2 + e / 2, (i + .5) / n[1] * d - d / 2), (.44, e, d / n[1] * .62), 'plain', b=.07, faces='xXYzZ', tint=tint * 1.05, scale=1.3)
def gtower(p, s, H, foot=3.):
    """one tower of the gate: s its side, H the height of its rim"""
    with p.at(s * 4.05):
        p.box((s * .11, .55, 0), (3.24, 1.1, 3.46), 'basalt', b=.12, faces='xXYzZ', scale=1.7); p.box((s * .06, 1.22, 0), (3.08, .26, 3.2), 'plain', b=.1, faces='xXYzZ', scale=1.5, tint=1.12)
        p.box((s * 1.32, -foot / 2 - .02, 0), (.72, foot, 3.0), 'basalt', b=.06, faces='xXyzZ', scale=1.7, taper=(.6, .8), tint=SOOT)
        for q in range(4):
            with p.at(ry=q * PI / 2): rect(p, (-1.4, 1.3, 1.4), (1, 0, 0), (0, 1, 0), 2.8, H - 1.3, 'basalt', (0, 0, 1), step=2.8, off=.13 * q + .3 * (s > 0), k=1.7)
        for a in (-1, 1):
            for b in (-1, 1): shaft(p, a * 1.21, b * 1.30, .29, .9, H - .2, (6.0, 9.4) if H > 11 else (6.0,), 0)
        p.box((0, 6.3, 0), (3.06, .62, 3.06), 'plain', side='frieze', b=0, faces='xXzZ', fit=(3, 3), tint=1.12); [p.box((0, y, 0), (3.2, .16, 3.2), 'plain', b=.05, faces='xXyYzZ', tint=1.15) for y in (5.93, 6.68)]
        for a in (0, PI):
            with p.at(ry=a):
                with p.at(0, 7.6 if H > 11 else 7.3, 1.42): niche(p, .85, 2.5 if H > 11 else 1.7, .3, 'slit', .16)
        with p.at(ry=s * PI / 2):
            with p.at(0, 2.4, 1.42): niche(p, .95, 2.7, .3, 'slit', .18)
            with p.at(0, 7.5, 1.42): niche(p, .85, 2.0, .3, 'slit', .16)
@piece(ground=0, reach=1.8, dark=.72)
def kp_gate(p): # foot = the pier; +z looks to where you come from. Free: x -2.5 .. 2.5, y 0 .. 6
    gtower(p, -1, 12.0); gtower(p, 1, 9.8)
    with p.at(-4.05): # the high one still has its roof: a bent spire of slates, eight sides
        crownwork(p, 3.7, 3.7, 11.9, (4, 4), (2, 7))
        spire(p, 1.62, 12.9, 4.6, (.35, 0, -.25), 8, dormer=False)
    with p.at(4.05): crownwork(p, 3.7, 3.7, 9.7, (4, 4), (1, 5, 6), 1.05); p.lathe([(0, 10.9), (1.0, 10.95, 'coals', {'flat': 2.2}), (1.12, 11.3, 'iron'), (1.24, 11.3, 'iron'), (.9, 10.5, 'iron')], 12, 'iron', b=0, soft=30); [horn(p, bend((1.0 * cos(a), 10.6, 1.0 * sin(a)), (1.7 * cos(a), 10.9, 1.7 * sin(a)), (1.6 * cos(a), 11.7, 1.6 * sin(a)), (1.0 * cos(a), 12.1, 1.0 * sin(a))), .15, .02, 'iron', 6, 6, tint=1.2) for a in np.arange(5) * TAU / 5 + .3] # a fire basket held by claws
    for z, n in ((1.05, 1), (-1.05, -1)): rect(p, (-2.7 * n, 5.9, z), (n, 0, 0), (0, 1, 0), 5.4, 5.3, 'basalt', (0, 0, n), step=2.7, k=1.7)
    rect(p, (-2.6, 6.0, 1.05), (1, 0, 0), (0, 0, -1), 5.2, 2.1, 'basalt', (0, -1, 0), tint=.6); p.box((0, 11.35, 0), (5.2, .34, 2.4), 'plain', b=.07, faces='yYzZ', tint=1.12, scale=1.5); [p.box((-2 + i, 11.9, b * .95), (.6, .8 if (i + b) % 4 else .45, .4), 'plain', b=.07, faces='xXYzZ', tint=1.05) for i in range(5) for b in (-1, 1)]
    sculpt(p, beast, (-4.4, 5.6, -1.5), (4.4, 12.2, 4.9), .125, 5200, 'rock', 1.7, C(1.1, 1.06, 1.08), .2)
    for s in (-1, 1):
        horn(p, [(s * 2.6, 10.5, .7), (s * 3.9, 10.75, 1.7), (s * 5.35, 11.6, 2.35), (s * 6.0, 13.1, 2.0), (s * 5.5, 14.6, 1.2)], .74, .04, 'bone', 10, 16, 7, tint=C(.80, .74, .74))
        q, w = V3(1.05, 8.42, 2.98), V3(2.42, 9.0, 2.02); p.skin(lambda a, b: (s * (q[0] + (w[0] - q[0]) * a), q[1] + (w[1] - q[1]) * a + (b - .5) * .44 * np.sin(PI * np.clip(a, 0, 1)) ** .6, q[2] + (w[2] - q[2]) * a + .13 * np.sin(PI * a) * (1 - (2 * b - 1) ** 2)), 5 if p.lo else 9, 3, 'coals', lambda a, b: (0.891 + .02 * a, 0.328 + .02 * b), tint=lambda a, b: .8 + .4 * np.sin(PI * a), flip=s < 0)
        for x, z, l, r in ((1.62, 3.0, 1.55, .27), (.98, 3.72, .75, .17), (.5, 3.95, .55, .14), (2.05, 2.2, .85, .2), (2.3, 1.45, .7, .18)): horn(p, [(s * x, 6.5, z), (s * (x + .04), 6.35 - l * .5, z + .12), (s * (x - .06), 6.35 - l, z - .02)], r, .02, 'bone', 7, 5)
        with p.at(s * 4.05, 5.55, 1.75): banner(p, 1.25, 3.6)
    # behind: the same house sign, flat, over the way out
    with p.at(0, 8.6, -1.08, ry=PI): p.box((0, 0, .1), (3.0, 3.0, .3), 'plain', b=.08, faces='xXyYZ', tint=1.1, scale=1.5); pic(p, (0, 0, .27), (1, 0, 0), (0, 1, 0), 2.6, 2.6, 'panel')
    with p.at(0, 0, 0):
        X = [(x, y, 0) for x, y in ((-2.62, 4.6), (-2.3, 5.5), (-1.3, 6.2), (0, 6.5), (1.3, 6.2), (2.3, 5.5), (2.62, 4.6))]
        for z in (-1.0,): p.sweep([(x, y, z) for x, y, _ in X], [(-.2, -.25), (.2, -.25), (.2, .25), (-.2, .25)], 'plain', up=(0, 0, 1), cap=False, tint=1.12)
def spire(p, r, y, h, lean=(0, 0, 0), seg=8, kick=.24, dormer=True, tint=1.):
    """a steep roof of slates with ribs of iron: it curves in, leans and ends in a horned iron flower. No plain cone"""
    n = 4 if p.lo else 9; t = np.linspace(0, 1, n + 1); A = (np.arange(seg + 1) + .5) * TAU / seg; Lu, Lv = REG['slate'][4] * 1.5, REG['slate'][5] * 1.5 * .985; prof = lambda t: r * ((1 - t) ** 1.25 * (1 - kick) + kick * (1 - t) ** 7) + .05; mid = lambda t: V3(lean[0] * t ** 1.8, y + h * t, lean[2] * t ** 1.8 if len(lean) > 2 else 0); R = [mid(a) + np.stack([prof(a) * np.cos(A), 0 * A, prof(a) * np.sin(A)], 1) for a in t]
    for i in range(n):
        ln = np.linalg.norm(R[i + 1][0] - R[i][0])
        for j in range(seg):
            q = [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]]; nn = np.cross(q[1] - q[0], q[3] - q[0]); o = V3(cos((A[j] + A[j + 1]) / 2), .4, sin((A[j] + A[j + 1]) / 2)); nn = nn * np.sign(nn @ o); w0, w1 = np.linalg.norm(q[1] - q[0]) / Lu / 2, np.linalg.norm(q[2] - q[3]) / Lu / 2; c = .13 * j + .31 * i; v = min(1, ln / Lv); p.put('slate', q, [nn] * 4, uv('slate', [c - w0, c + w0, c + w1, c - w1], [1, 1, 1 - v, 1 - v]), BASE * tint * np.array([.9, .9, 1.08, 1.08])[:, None] * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]])
    if not p.lo:
        for j in range(seg): X = np.array([q[j] for q in R]); p.sweep(X, [(-.07, -.05), (.07, -.05), (0, .10)], 'iron', up=(cos(A[j]), .3, sin(A[j])), cap=False, scale=np.linspace(1.3, .5, n + 1) * (r / 2) ** .5, tint=1.15)
    e = mid(1); p.lathe([(0, .55), (.16, .40), (.2, .2), (.1, 0)], 7, 'bronze', b=0, soft=60) if False else None
    with p.at(*e):
        s = (r / 1.6) ** .5; p.tube([(0, -.3, 0), (0, 1.5 * s, 0)], .05 * s, 'iron', 6); [horn(p, [(0, .35 * s, 0), (cos(a) * .42 * s, .42 * s, sin(a) * .42 * s), (cos(a) * .55 * s, .95 * s, sin(a) * .55 * s)], .06 * s, .01, 'iron', 5, 5, tint=1.2) for a in np.arange(3) * TAU / 3]
@piece(lo=True)
def kp_leaf(p): # the portcullis; foot y 0
    for i in range(9): x = -2.32 + i * .58; p.box((x, 3.25, 0), (.17, 5.6, .15), 'iron', b=.035, faces='xXYzZ', tint=1.1, off=(.1 * i, .2)); horn(p, [(x, .55, 0), (x, .3, .0), (x, .02, 0)], .11, .01, 'iron', 5, 3, tint=1.3)
    for y in (1.0, 2.35, 3.7, 5.05, 6.0): p.box((0, y, 0), (4.98, .2, .23), 'iron', b=.045, faces='xXyYzZ', tint=1.15, off=(y * .3, .3))
    if not p.lo: [p.box((-2.32 + i * .58, y, .12 * z), (.12, .12, .07), 'bronze', b=.03, tint=1.2) for i in range(0, 9, 2) for y in (1.0, 2.35, 3.7, 5.05) for z in (-1, 1)]
    pic(p, (0, 3.7, .17), (1, 0, 0), (0, 1, 0), 1.35, 1.35, 'panel'); pic(p, (0, 3.7, -.17), (-1, 0, 0), (0, 1, 0), 1.35, 1.35, 'panel'); p.box((0, 3.7, 0), (1.5, 1.5, .3), 'iron', b=.05, faces='xXyYzZ')

# ------------------------------------------------------------------ rock of columns
def columns(p, r, h, seed, tilt=.16, nar=.42):
    """basalt as it cools: six-sided pillars, close together, a crag that leans and grows narrower, two or three peaks, every pillar broken off slanting at its own height"""
    q = np.random.default_rng(seed); a = r / (3.0 if r > 4 else 2.4) * (1.35 if p.lo else 1.0) * .62; dx, dz = a * 1.732, a * 1.5; L = {}; t0 = q.uniform(0, TAU); PK = [(.18 * cos(t0), .18 * sin(t0), 1.0, .78), (.62 * cos(t0 + 2.2), .62 * sin(t0 + 2.2), .66, .52), (.66 * cos(t0 + 4.3), .66 * sin(t0 + 4.3), .46, .50)]
    for i in range(-6, 7):
        for j in range(-6, 7):
            x, z = (i + .5 * (j % 2)) * dx, j * dz; d = math.hypot(x, z) / r
            if d < 1.02: e = max([.10] + [g * max(0, 1 - (math.hypot(x / r - u, z / r - v) / w) ** 1.25) for u, v, g, w in PK]) * (.70 + .42 * q.random()); L[(i, j)] = (x, z, min(1, e * 1.05) * h * (.34 if d > .8 and q.random() < .6 else 1))
    top = max(v[2] for v in L.values()); ta = q.uniform(0, TAU); sx, sz = tilt * cos(ta), tilt * sin(ta)
    for (i, j), (x, z, y) in L.items():
        y = y * h / top; A = [PI / 6 + n * PI / 3 for n in range(7)]; tint = q.uniform(.86, 1.14); K_ = lambda Y: 1 - nar * min(1, max(0, Y) / h); sl = q.uniform(-.75, .75, 2) * a; b = 0 if p.lo else .10 * a + .02; T = lambda c, v, rr, flat=0: V3((x + rr * cos(c)) * K_(v) + sx * v, v + (0 if flat else (sl[0] * cos(c) + sl[1] * sin(c)) * min(1, v / a)), (z + rr * sin(c)) * K_(v) + sz * v)
        for n in range(6):
            nb = [(1, 0), (0, 1), (-1, 0), (-1, 0), (0, -1), (1, 0)]; m = (A[n] + A[n + 1]) / 2; ox, oz = x + dx * cos(m), z + dx * sin(m); near = [v[2] * h / top for v in L.values() if math.hypot(v[0] - ox, v[1] - oz) < a * .4]; y0 = min(near[0], y) if near else 0
            if y0 >= y - .02: continue
            y0 = max(0, y0 - .5 - 1.1 * a); P = [T(A[n], y0, a * .985, 1) if y0 else V3(x + a * cos(A[n]), 0, z + a * sin(A[n])), T(A[n + 1], y0, a * .985, 1) if y0 else V3(x + a * cos(A[n + 1]), 0, z + a * sin(A[n + 1])), T(A[n + 1], y - b, a * .985), T(A[n], y - b, a * .985)]; Lu, Lv = REG['rock'][4] * 1.3, REG['rock'][5] * 1.3; v0 = q.uniform(0, max(.01, 1 - a / Lv)); c = q.random(); N = (cos(m), 0, sin(m))
            p.put('rock', P, [N] * 4, uv('rock', [c + y0 / Lu, c + y0 / Lu, c + y / Lu, c + y / Lu], [v0, min(1, v0 + a / Lv), min(1, v0 + a / Lv), v0]), BASE * tint * np.array([.62, .62, 1.05, 1.05])[:, None] * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]])
            if b: p.put('rock', [T(A[n], y - b, a * .985), T(A[n + 1], y - b, a * .985), T(A[n + 1], y, a * .985 - b), T(A[n], y, a * .985 - b)], [(N[0], 1, N[2])] * 4, uv('rock', [c, c + .05, c + .05, c], [.4, .4, .5, .5]), min(1.25, 1.3 * tint), [[0, 1, 2], [0, 2, 3]])
        P = [T(A[n], y, a * .985 - b) for n in range(6)]; p.put('rock', P, [(-sl[0] / a, 1, -sl[1] / a)] * 6, uv('rock', [.3 + .04 * cos(c) + x * .1 for c in A[:6]], [.5 + .3 * sin(c) for c in A[:6]]), 1.08 * tint, [[0, i, i + 1] for i in range(1, 5)])
@piece(ground=None, reach=2.5)
def kp_spike_a(p): columns(p, 3.0, 8, 4)
@piece(ground=None, reach=3)
def kp_spike_b(p): columns(p, 4.5, 13, 9)
@piece(ground=None, reach=4)
def kp_spike_c(p): columns(p, 7, 22, 23, .04)

# ------------------------------------------------------------------ the edge of what you stand on: 2 m, outer face z = 0, looks to +z, top y = 0
def corbel(p, x, w=.34, d=.5, h=.75, y=-.62, z=0, tint=1.):
    q = [(z - .1, y), (z + d, y), (z + d, y - h * .26), (z + d * .72, y - h * .36), (z + d * .62, y - h * .62), (z + d * .30, y - h * .72), (z + d * .2, y - h), (z - .1, y - h)] if not p.lo else [(z - .1, y), (z + d, y), (z + d, y - h * .3), (z - .1, y - h)]; n = len(q)
    for s in (-1, 1): P = [(x + s * w / 2, b, a) for a, b in q]; p.put('plain', P, [(s, 0, 0)] * n, uv('plain', [(a - z) / 9 + x for a, _ in q], [.03 + .94 * (y - b) / h for _, b in q]), BASE * tint, [[0, i, i + 1] for i in range(1, n - 1)] if p.lo else [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7]])
    for j, ((a, b), (c, e)) in enumerate(zip(q[1:-1], q[2:])):
        ln = math.hypot(a - c, b - e); u = .37 * j + x; p.put('plain', [(x - w / 2, b, a), (x + w / 2, b, a), (x + w / 2, e, c), (x - w / 2, e, c)], [(0, -abs(a - c), abs(b - e) + 1e-6)] * 4, uv('plain', [u, u + w / 9, u + w / 9, u], [.04, .04, .04 + min(.9, ln / .48), .04 + min(.9, ln / .48)]), 1.05 * tint, [[0, 1, 2], [0, 2, 3]])
def edge(p, broken=False, seed=1):
    r = np.random.default_rng(seed); x = -1.; W = [.72, .58, .70] if not broken else [.60, .82, .58]
    for i, w in enumerate(W): # the kerb: loose heavy stones, each a little different
        d = -r.uniform(0, .03); e = .30 if not (broken and i == 1) else .16; t = r.uniform(.98, 1.14); p.box((x + w / 2, -.15 - (.10 if e < .2 else 0), -.12 + d), (w - .015, e, .62), 'plain', b=.06, faces='yYZ' if p.lo else 'xXyYZ', scale=1.5, tint=t, off=(r.random(), .1)); x += w
    p.box((0, -.48, -.12), (2, .36, .36), 'plain', side='frieze', b=0, faces='Z', fit=2, tint=1.0); [corbel(p, x, tint=1.05) for x in (-.5, .5)]
    rect(p, (-1, -1.55, .0), (1, 0, 0), (0, 1, 0), 2, .9, 'basalt', (0, 0, 1), step=2, k=1.6, tint=np.array(SOOT) * .9)
@piece(reach=.9)
def dk_edge(p): edge(p)
@piece(reach=.9)
def dk_edge_b(p):
    edge(p, True, 5); 
    if not p.lo: p.box((.12, -.52, .16), (.2, .2, .12), 'iron', b=.03, tint=1.2)
    chain(p, (.12, -.55, .3), (.16, -3.1, .34), .055, .5); p.box((-.75, -1.5, .12), (.4, .5, .3), 'plain', b=.07, tint=.9)
@piece(reach=.9)
def dk_edge_c(p): # outer corner; origin on the corner itself, looks to +x and +z
    p.box((-.32, -.13, -.32), (.86, .42, .86), 'plain', b=.08, tint=1.12, scale=1.5); p.box((-.3, -.95, -.3), (.74, 1.3, .74), 'plain', b=.06, faces='xXyzZ', tint=.95, taper=(.8, .8), scale=1.5); horn(p, [(.02, -.55, .02), (.42, -.75, .42), (.52, -1.25, .52)], .2, .03, 'bone', 7, 5, tint=.75)
# ------------------------------------------------------------------ small things
@piece(ground=0, reach=.7)
def kp_brazier(p): # a claw that holds coals; coals at y 1.45, r .7
    p.lathe([(.16, .34), (.34, .26), (.42, .12), (.62, .08), (.62, 0)], 8, 'plain', b=.03, tint=1.1); p.lathe([(.13, 1.02), (.10, .8), (.17, .62), (.11, .46), (.17, .3)], 8, 'bronze', b=0, soft=50, tint=1.05)
    p.lathe([(0, 1.47), (.46, 1.43, 'coals', {'flat': 1.0}), (.56, 1.5, 'iron'), (.60, 1.48, 'iron'), (.56, 1.24, 'iron'), (.34, 1.04, 'iron'), (.12, .96, 'iron')], 12, 'iron', b=0, soft=35, tint=1.15)
    for i in range(5):
        a = i * TAU / 5 + .3; c, s = cos(a), sin(a); horn(p, [(c * .1, .82, s * .1), (c * .44, .93, s * .44), (c * .69, 1.2, s * .69), (c * .70, 1.6, s * .70), (c * .5, 1.88, s * .5)], .105, .015, 'bronze', 7, 9, 5, tint=1.1)
        if not p.lo: horn(p, [(c * .18, .12, s * .18), (c * .5, .2, s * .5), (c * .66, .02, s * .66)], .09, .02, 'iron', 6, 4, tint=1.2)
@piece(ground=0, reach=2.2)
def dk_bell(p): # the great bell that burst; it hangs in its own frame. x 5, z 3, y 6.5
    y0 = 1.05; prof = [(.30, 3.74), (.72, 3.66), (.95, 3.42), (1.04, 3.05), (1.07, 2.7), (1.11, 2.3), (1.17, 1.9), (1.25, 1.5), (1.37, 1.1), (1.52, .75), (1.70, .42), (1.90, .14), (1.95, 0)]; n = 14 if p.lo else 34; a0, a1 = -.17, TAU - .37; mid = PI / 2 - .27; R = np.random.default_rng(3); J = R.uniform(-.06, .06, 14) + np.linspace(.0, .12, 14)
    def shell(inn):
        Q = [(r - (.13 if inn else 0), y) for r, y in prof]; k = len(Q); T = np.linspace(0, 1, n + 1); G_ = np.zeros((k, n + 1, 3)); U = np.zeros((k, n + 1, 2)); ln = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(Q, Q[1:])])]
        for i, (r, y) in enumerate(Q):
            o = max(0, .115 * (1 - y / 2.9)) if y < 2.9 else 0; w = J[i] * 2.2 if 0 < y < 2.9 else 0; A = mid + w + o + T * (TAU - 2 * o); dy = 0; G_[i] = np.stack([r * np.cos(A), np.full(n + 1, y0 + y), r * np.sin(A)], 1)
        N = np.stack([np.gradient(G_, axis=0), np.gradient(G_, axis=1)]); N = unit(np.cross(N[0], N[1])); c = G_ * [1, 0, 1]; N = N * np.sign((N * c).sum(-1).mean()) * (-1 if inn else 1); I = np.arange(n)
        for i in range(k - 1): e = min(.96, (ln[i + 1] - ln[i]) / .5); u = T * TAU * 1.4 / 10.24 + .23 * i; p.put('bronze', np.r_[G_[i], G_[i + 1]], np.r_[N[i], N[i + 1]], np.r_[uv('bronze', u, np.full(n + 1, .02)), uv('bronze', u, np.full(n + 1, .02 + e))], BASE * (.5 if inn else 1.05 + .08 * (i % 2)), np.concatenate([np.stack([I, I + 1, I + n + 1], 1), np.stack([I + 1, I + n + 2, I + n + 1], 1)]))
        return G_
    a, b = shell(False), shell(True)
    for j in (0, n): L = [0] ; P = np.concatenate([a[:, j], b[:, j]]); m = len(prof); I = np.arange(2, m - 1); d = V3(-sin(mid), 0, cos(mid)) * (1 if j else -1); p.put('bronze', P, np.tile(-d, (2 * m, 1)), uv('bronze', np.r_[np.arange(m), np.arange(m)] * .04, np.r_[np.full(m, .3), np.full(m, .36)]), 1.35, np.concatenate([np.stack([I, I + 1, I + m], 1), np.stack([I + 1, I + m + 1, I + m], 1)]))
    P = np.concatenate([a[-1], b[-1]]); I = np.arange(n); p.put('bronze', P, np.tile([0, -1, 0], (2 * n + 2, 1)), uv('bronze', np.r_[I, n, I, n] * .05, np.r_[np.full(n + 1, .3), np.full(n + 1, .4)]), 1.1, np.concatenate([np.stack([I, I + 1, I + n + 1], 1), np.stack([I + 1, I + n + 2, I + n + 1], 1)]))
    with p.at(0, y0): # carved rings; they stop at the crack
        for y, r, w in ((3.02, 1.03, .09), (1.35, 1.30, .08), (.42, 1.66, .1)):
            o = max(.03, .115 * (1 - y / 2.9)) if y < 2.9 else 0; c = np.interp(y, [q[1] for q in prof][::-1], J[:len(prof)][::-1]) * 2.2 if y < 2.9 else 0; t = np.linspace(mid + c + o + .01, mid + c + TAU - o - .01, 10 if p.lo else 28); p.sweep([(r * cos(q), y, r * sin(q)) for q in t], [(-.07, -w), (.06, -w * .6), (.06, w * .6), (-.07, w)], 'bronze', tint=1.25, soft=30, cap=False)
        for q in np.arange(5) * TAU / 6 + mid + PI / 3:
            with p.at(cos(q) * 1.14, 2.22, sin(q) * 1.14, ry=PI / 2 - q, rx=-.15): pic(p, (0, 0, .07), (1, 0, 0), (0, 1, 0), .78, .78, 'panel', tint=C(1.25, .92, .60))
    p.tube([(0, y0 + 3.3, 0), (.25, y0 + .7, .3)], .07, 'iron', 6); p.lathe([(0, y0 + .75), (.24, y0 + .6), (.3, y0 + .35), (.18, y0 + .1), (0, y0 + .02)], 9, 'iron', b=0, soft=70, tint=1.1, squash=(1, 1))
    with p.at(0, 5.55): p.box((0, 0, 0), (4.9, .52, .56), 'oak', b=.06, tint=1.05, scale=1.3); [p.box((x, 0, 0), (.24, .62, .66), 'iron', b=.05, tint=1.15) for x in (-1.9, -.55, .55, 1.9)]; [p.sweep([(x, .05, -.42), (x, -.75, -.3), (x * .55, -.98, 0), (x, -.75, .3), (x, .05, .42)], [(-.06, -.06), (.06, -.06), (.06, .06), (-.06, .06)], 'iron', up=(1, 0, 0), tint=1.2) for x in (-.38, .38)]
    for s in (-1, 1):
        for z in (-1, 1): p.sweep([(s * 2.2, .3, z * 1.28), (s * 2.0, 5.6, z * .16)], [(-.21, -.19), (.21, -.19), (.21, .19), (-.21, .19)], 'oak', up=(0, 0, 1), soft=20, tint=1.0); p.box((s * 2.2, .28, z * 1.25), (.86, .56, .78), 'plain', b=.08, faces='xXYzZ', tint=1.08, scale=1.5)
        p.box((s * 2.13, 2.3, 0), (.24, .3, 1.7), 'oak', b=.04, grain=2); p.sweep([(s * 2.05, 4.0, 0), (s * .95, 5.4, 0)], [(-.13, -.13), (.13, -.13), (.13, .13), (-.13, .13)], 'oak', up=(0, 0, 1), soft=20)
        horn(p, [(s * 2.3, 5.6, 0), (s * 2.75, 5.75, 0), (s * 2.85, 6.45, 0)], .27, .03, 'bone', 8, 7, 4, tint=.85); 
        if not p.lo: chain(p, (s * 2.1, 4.9, .45), (s * 2.35, 2.6, .8), .05, .42)
# ------------------------------------------------------------------ a tower out of the lava: r 2.6, 44 to its rim
@piece(ground=None, reach=2.4, dark=.72)
def kp_tower(p):
    r, h = 2.6, 44; k = 2.3; n = 12
    drum(p, 3.5, 2.95, 0, 5.2, 0, TAU, n, 'basalt', k, SOOT); drum(p, 2.95, r, 5.2, 7.4, 0, TAU, n, 'basalt', k); drum(p, r, r * .95, 7.4, 21, 0, TAU, n, 'basalt', k); drum(p, r * .95, r * .92, 21, 38.6, 0, TAU, n, 'basalt', k); ring = lambda y, a, hh=.4, t=1.15: p.lathe([(a - .1, y + hh), (a + .24, y + hh * .7), (a + .24, y + hh * .2), (a - .1, y - .25)], n, 'plain', b=0, soft=25, tint=t)
    ring(7.3, 2.62, .5); ring(20.4, 2.5); ring(33.6, 2.44)
    drum(p, 2.62, 2.62, 21.0, 22.2, 0, TAU, n, 'frieze', 1.9, 1.15); ring(22.2, 2.5)
    for i in range(4): # four ribs climb up to the head
        with out(p, i * PI / 2 + PI / 4): p.sweep([(0, 5, 3.05), (0, 9, 2.7), (0, 30, 2.55), (0, 36.5, 2.75), (0, 39.4, 3.35)], [(-.32, -.35), (.32, -.35), (.32, .22), (-.32, .22)], 'plain', up=(0, 0, 1), cap=False, soft=20, us=.55, tint=1.08)
    for t, y, w, hh in ((0, 24.5, 1.5, 5.2), (PI, 24.5, 1.5, 5.2), (PI / 2, 24.5, 1.5, 5.2), (-PI / 2, 24.5, 1.5, 5.2), (0, 11.5, .9, 2.8), (PI / 2, 14.2, .9, 2.8), (PI, 11.8, .9, 2.8), (-PI / 2, 14.6, .9, 2.8)):
        with out(p, t, 2.34 if y > 20 else 2.5, y): niche(p, w, hh, .5, 'lancet' if w > 1 else 'slit', .24)
    drum(p, 2.4, 3.35, 38.6, 40.2, 0, TAU, n, 'trim', 3.2, 1.1); drum(p, 3.35, 3.35, 40.2, 42.6, 0, TAU, n, 'basalt', k * .7); ring(40.1, 3.35, .5); ring(42.4, 3.32, .5, 1.2); p.lathe([(0, 42.7), (3.35, 42.7, 'flag', {'v': 0.})], n, 'flag', b=0)
    for i in range(12):
        with out(p, i * TAU / 12, 3.2, 42.8): e = 1.35 if i not in (2, 7, 8) else .6; p.box((0, e / 2, 0), (.95, e, .55), 'plain', b=.08, faces='xXYzZ', scale=1.4, tint=1.06)
    for i in range(6):
        with out(p, i * TAU / 6 + .26, 3.36, 40.9): pic(p, (0, .55, .02), (1, 0, 0), (0, 1, 0), .5, 1.35, 'slit')
    drum(p, 2.35, 2.2, 42.7, 45.6, 0, TAU, 8, 'basalt', 1.6); spire(p, 2.95, 45.3, 11.5, (1.0, 0, .7), 8)
    for i in range(4):
        with out(p, i * PI / 2 + PI / 8 * 0 + .4, 2.18, 43.3): pic(p, (0, .95, .12), (1, 0, 0), (0, 1, 0), .8, 1.9, 'slit')
    with p.at(2.5, 0, 1.9): # a little lookout that hangs on its side
        p.lathe([(1.12, 31.6), (1.12, 29.0, 'basalt', {'v': .2}), (.95, 28.4, 'trim', {'n': 12}), (.35, 26.6, 'basalt'), (.05, 25.4, 'basalt')], 8, 'basalt', b=0, soft=30, tint=1.04); spire(p, 1.35, 31.5, 4.4, (.3, 0, .2), 8)
        for t in (0, PI / 2):
            with out(p, t + .4, 1.04, 29.5): pic(p, (0, .7, .03), (1, 0, 0), (0, 1, 0), .5, 1.4, 'slit')

# ------------------------------------------------------------------ the keep, its outside. origin: the middle of its floor. Angle 0 = +x = the side of the gate
KR = 15.2; HOLE = math.asin(2.15 / KR)
def spoutform(X0):
    X = both(X0); d = ball(X, (0, .3, .1), (1.02, 1.05, 1.1)); d = smin(d, smax(cap(X, (0, .2, .6), (0, .05, 2.0), .72, .52), -X[..., 1] - .28, .1), .25); d = smin(d, cap(X, (.1, .72, 1.35), (1.05, 1.15, .6), .17, .24), .1); d = smax(d, -cap(X, (.3, .5, 1.62), (.85, .7, 1.05), .15), .05)
    d = smin(d, smax(cap(X, (0, -.85, .3), (0, -.72, 1.9), .62, .48), X[..., 1] + .72, .08), .12); d = smin(d, cap(X, (.9, .1, .3), (.72, -.75, .7), .3, .26), .2); return smax(d, -cap(X, (0, -.38, -.2), (0, -.42, 2.6), .44, .42), .08)
def spout(p, y, z): # a beast that lets the lava out: the stream leaves its mouth at y - .5, z + 2.1
    with p.at(0, y, z):
        sculpt(p, spoutform, (-1.6, -1.6, -.6), (1.6, 1.7, 2.8), .085, 900 if p.lo else 1500, 'rock', 1.1, C(1.1, 1.06, 1.08), .2); p.skin(lambda a, b: (.40 * (2 * a - 1), -.62 + .12 * (2 * a - 1) ** 2, .1 + 2.0 * b), 3, 4, 'coals', lambda a, b: (.2 + .5 * a, .2 + .6 * b), tint=1.2, flip=True)
        for s in (-1, 1): horn(p, [(s * .75, 1.0, .3), (s * 1.35, 1.25, .5), (s * 1.55, 1.9, .6)], .24, .02, 'bone', 7, 6, 4, tint=.8); horn(p, [(s * .36, -.08, 1.95), (s * .38, -.3, 2.05), (s * .34, -.55, 2.0)], .1, .01, 'bone', 6, 3)
@piece(ground=None, reach=3.2, dark=.72)
def kp_keep(p):
    k = 2.9; n = 40; R = KR; NO, SO = -PI / 2, PI / 2
    drum(p, 17.6, 16.2, -6.6, -1.2, 0, TAU, 30, 'rock', 4, SOOT); drum(p, 16.2, R, -1.2, 0, 0, TAU, 30, 'basalt', k)
    drum(p, R, R, 0, 4.2, NO + HOLE, NO + TAU - HOLE, n, 'basalt', k); drum(p, R, R - .1, 4.2, 22.4, 0, TAU, n, 'basalt', k); drum(p, R - .1, R - .1, 22.4, 27.1, SO + HOLE, SO + TAU - HOLE, n, 'basalt', k); drum(p, R - .1, R - .1, 27.1, 27.6, SO - HOLE, SO + HOLE, 3, 'basalt', k)
    lat = lambda a: PI / 2 - a
    def band(y, a, h, a0=0, a1=TAU, t=1.14, seg=n): p.lathe([(a - .3, y + h), (a + .3, y + h * .72), (a + .3, y + h * .2), (a - .2, y - h * .4)], seg, 'plain', b=0, soft=25, tint=t, a0=a0 - (PI if a1 - a0 > 6.28 else 0), a1=a1 - (PI if a1 - a0 > 6.28 else 0))
    band(4.5, R, .7); None if p.lo else band(13.0, R, .6); drum(p, R + .12, R + .12, 21.0, 22.7, SO + HOLE, SO + TAU - HOLE, n, 'frieze', 3.0, 1.12); band(20.7, R, .5)
    # the buttresses: they grow out of the rock, step back twice and end in a horned head
    for i, t in enumerate(math.radians(a) for a in (-27, 27, 60, -60, 118, -118, 152, -152, 180)):
        big = i < 2; w = 2.1 if big else 1.6
        with out(p, t):
            H1, H2, H3 = (8, 16.5, 22.5) if big else (7, 14, 19.5)
            for (lo_, hi_, ww, d0, dd) in ((-6.6, H1, w + .5, R - .4, 3.7), (H1, H2, w, R - .35, 2.6), (H2, H3, w - .35, R - .3, 1.5)): # walls in courses like the keep itself, with heavy corner stones
                rect(p, (-ww / 2, lo_, d0 + dd), (1, 0, 0), (0, 1, 0), ww, hi_ - lo_, 'basalt', (0, 0, 1), step=9, k=1.9, off=.17 * i)
                for q in (-1, 1): rect(p, (q * ww / 2, lo_, d0 + (dd if q > 0 else 0)), (0, 0, -q), (0, 1, 0), dd, hi_ - lo_, 'basalt', (q, 0, 0), step=9, k=1.9, off=.4 + .17 * i)
                if not p.lo:
                    for q in (-1, 1):
                        y, j = max(lo_, -3) + .5, 0
                        while y < hi_ - .4: j += 1; e = .85 if j % 2 else .55; p.box((q * (ww / 2 - e / 2 + .07), y, d0 + dd - .24), (e, .84, .64), 'plain', b=0, faces='xyYZ' if q < 0 else 'XyYZ', tint=1.12, off=(.13 * j, .1)); y += 1.75
            p.box((0, H1 + .2, R + 1.4), (w + .85, .5, 4.05), 'plain', b=.14, faces='xXyYZ', tint=1.15); p.box((0, H2 + .15, R + .9), (w + .4, .44, 2.9), 'plain', b=.12, faces='xXyYZ', tint=1.15); p.box((0, H3 + .1, R + .4), (w, .4, 1.8), 'plain', b=.1, faces='xXyYZ', tint=1.15)
            p.sweep([(0, H2 + .2, R + 2.0), (0, H2 + 1.9, R + 1.45), (0, H2 + 3.6, R + 1.15)], [(-w * .34, -.45), (w * .34, -.45), (w * .24, .35), (-w * .24, .35)], 'plain', up=(0, 0, 1), scale=[1, .85, .5], soft=20, tint=1.1)
            None if p.lo else horn(p, [(0, H1 + .4, R + 2.75), (0, H1 + 1.3, R + 3.3), (0, H1 + 2.9, R + 3.05)], .42, .04, 'bone', 8, 7, 4, tint=.82)
            if big: spout(p, 5.2, R + 3.2)
            else: pic(p, (0, H1 - 2.2, R + 3.34), (1, 0, 0), (0, 1, 0), w * .9, w * .9, 'panel', tint=1.15)
    for a in (-.315, .315):
        with out(p, a, R + .18, 20.2): banner(p, 1.7, 6.4)
    # the front: the great rose and three tall windows between the two big buttresses
    with out(p, 0, R - .15): 
        pic(p, (0, 16.9, .32), (1, 0, 0), (0, 1, 0), 6.0, 6.0, 'rose', tint=1.1); q = 12 if p.lo else 28; A = np.linspace(0, TAU, q + 1)[:-1]
        p.sweep([(3.2 * cos(a), 16.9 + 3.2 * sin(a), .55) for a in A], [(-.32, -.6), (.32, -.6), (.32, .35), (0, .6), (-.32, .35)], 'plain', up=(0, 0, 1), closed=True, soft=30, tint=1.18, us=.6)
        for a in np.arange(4 if p.lo else 8) * TAU / (4 if p.lo else 8) + PI / 8: horn(p, [(3.3 * cos(a), 16.9 + 3.3 * sin(a), .8), (3.75 * cos(a), 16.9 + 3.75 * sin(a), 1.25), (4.15 * cos(a), 16.9 + 4.15 * sin(a), 1.0)], .24, .03, 'bone', 6, 4, tint=.85)
    for a, w, h in ((-.155, 2.0, 5.6), (0, 2.5, 7.0), (.155, 2.0, 5.6)):
        with out(p, a, R - .06, 5.5): niche(p, w, h, .95, 'lancet', .38)
    with out(p, 0, R): # a balcony under them on three heads of stone
        p.box((0, 4.95, 1.2), (8.6, .55, 2.6), 'plain', b=.12, faces='xXyYZ', scale=2, tint=1.14, n=(3, 1, 1)); p.box((0, 4.4, .95), (8.2, .6, 2.1), 'plain', side='trim', b=0, faces='xXZ', fit=(9, 2), tint=1.1); [corbel(p, x, .8, 1.9, 2.6, 4.2) for x in (-3.4, -1.15, 1.15, 3.4)]
        for i in range(9): p.box((-3.9 + i * .975, 5.72, 2.25), (.3, 1.0, .3), 'plain', b=.05, faces='xXzZ', tint=1.0, taper=(.7, .7))
        p.box((0, 6.32, 2.25), (8.5, .26, .5), 'plain', b=.07, faces='xXyYzZ', tint=1.18, scale=1.6)
    for t in (45, -43, 89.99, 135, -135, 165, -166, -77, -103):
        a = math.radians(t)
        if abs(t) in (77, 103):
            with out(p, a, R - .05, 7.2): niche(p, 1.5, 4.6, .7, 'lancet', .3)
            continue
        if t != 89.99:
            with out(p, a, R - .05, 6.0): niche(p, 2.1, 5.4, .85, 'lancet', .36)
        with out(p, a, R - .05, 14.3): niche(p, 1.7, 4.9, .75, 'lancet', .32)
    for a, y, w, h in ((NO, 0, 4.0, 4.2), (SO, 23, 4.0, 4.1)): # the two ways in: free 4 wide
        with out(p, a, R - .3, y):
            for s in (-1, 1): p.box((s * 2.45, h / 2, .5), (.8, h, 1.5), 'plain', b=.1, faces='xXYZ', scale=1.7, tint=1.08); p.box((s * 2.45, h + .1, .55), (1.0, .4, 1.7), 'plain', b=.09, faces='xXyYZ', tint=1.18)
            p.sweep([(-2.5, h + .35, .5), (-1.6, h + 1.25, .5), (0, h + 1.75, .5), (1.6, h + 1.25, .5), (2.5, h + .35, .5)], [(-.42, -.7), (.42, -.7), (.42, .7), (-.42, .7)], 'plain', up=(0, 0, 1), soft=20, tint=1.14); pic(p, (0, h + .65, .1), (1, 0, 0), (0, 1, 0), 3.9, 1.5, 'panel', fit=(.02, .98, .1, .75)); rect(p, (-2.1, h, .75), (1, 0, 0), (0, 0, -1), 4.2, 1.3, 'dark', (0, -1, 0))
    # the crown. It broke off on the side of the gate, there the last stones of the stair float
    G0, G1 = math.radians(-24), math.radians(13)
    for i in range(36):
        t = (i + .5) * TAU / 36
        if abs(math.remainder(t - SO, TAU)) < HOLE + .07: continue
        with out(p, t, R - .12): corbel(p, 0, .85, 1.9, 3.0, 26.4, tint=1.02)
    p.lathe([(R - .3, 27.9), (R + 1.85, 27.9, 'flag', {'v': .1}), (R + 1.95, 27.6), (R + 1.95, 26.8), (R + 1.7, 26.35), (R - .2, 26.35)], n, 'basalt', b=0, soft=25, tint=1.1, a0=PI / 2 - (SO - HOLE - .02), a1=PI / 2 - (SO - TAU + HOLE + .02)) if False else None
    for a0, a1 in ((SO + HOLE + .03, SO + TAU - HOLE - .03),): L = [(R - .3, 27.9), (R + 1.95, 27.9, 'flag', {'v': .1}), (R + 1.95, 26.75, 'basalt', {'v': .1}), (R + 1.7, 26.4, 'basalt'), (R - .2, 26.4, 'basalt')]; p.lathe(L, n, 'basalt', b=0, soft=25, tint=1.12, a0=PI / 2 - a1, a1=PI / 2 - a0)
    p.lathe([(R - .3, 28.6), (R + 1.4, 28.6, 'flag', {'v': .1}), (R + 1.4, 27.6, 'basalt', {'v': .1})], 5, 'basalt', b=0, a0=-HOLE * 1.6, a1=HOLE * 1.6, tint=1.1)
    a0, a1 = G1, G0 + TAU; drum(p, R + 1.75, R + 1.75, 27.9, 30.6, a0, a1, 36, 'basalt', k * .62, 1.02); drum(p, R + .85, R + .85, 27.9, 30.9, a0, a1, 36, 'basalt', k * .62, .95, inn=True); L = [(R + .8, 30.9), (R + 1.95, 30.9, 'flag', {'v': .1}), (R + 1.95, 30.55, 'basalt', {'v': .1}), (R + 1.7, 30.35, 'basalt')]; p.lathe(L, 36, 'basalt', b=0, soft=25, tint=1.18, a0=PI / 2 - a1, a1=PI / 2 - a0)
    for a in (a0, a1): # the broken ends, in steps
        s = 1 if a == a0 else -1
        for j, (hh, dd) in enumerate(((2.0, .03), (1.1, .075), (.5, .115))):
            with out(p, a - s * dd, R + 1.42, 27.9): p.box((0, hh / 2, 0), (.85, hh, .72), 'plain', b=.12, faces='xXYzZ', scale=1.7, tint=1.05)
    for i in range(40):
        t = (i + .5) * TAU / 40; u = (t - a0) % TAU
        if u > a1 - a0 - .05 or u < .05 or abs(math.remainder(t - PI / 4, PI / 2)) < .24: continue   # the corners of the throne court lie over the wall there: nothing may stand in them
        w = abs(math.remainder(t - PI, TAU)); e = .95 + (1.0 if w < 1.0 else 0); e *= .5 if i in (5, 6, 15, 31) else 1
        with out(p, t, R + 1.42, 30.85): p.box((0, e / 2, 0), (1.45, e, .75), 'plain', b=.1, faces='xXYzZ', scale=1.7, tint=1.08)
    p.lathe([(6, 28.55), (11, 28.55, 'flag', {'v': 0.}), (R + .9, 28.5, 'flag', {'v': 0.})], n, 'flag', b=0, u0=0, tint=.8) # the roof under the throne court
    # the high tower that broke: the shape you know the castle by from afar
    with out(p, math.radians(-114), R + 4.0):
        q = 12; drum(p, 4.3, 3.7, -6.6, 6, 0, TAU, q, 'basalt', k); drum(p, 3.7, 3.4, 6, 30, 0, TAU, q, 'basalt', k); drum(p, 3.4, 3.3, 30, 44, 0, TAU, q, 'basalt', k); [p.lathe([(a - .1, y + .5), (a + .35, y + .35), (a + .35, y + .1), (a - .1, y - .3)], q, 'plain', b=0, soft=25, tint=1.14) for y, a in ((6, 3.7), (22, 3.5), (31, 3.4), (43.6, 3.32))]; drum(p, 3.52, 3.5, 31.5, 32.8, 0, TAU, q, 'frieze', 2.2, 1.1)
        for i in range(12): # the broken rim: staves of wall, each torn off at its own height
            h = (3.2, 6.8, 8.6, 9.6, 8.2, 5.2, 2.4, 1.2, 1.6, .8, 2.0, 2.6)[i]; a0, a1 = i * TAU / 12, (i + 1) * TAU / 12; drum(p, 3.3, 3.25, 44, 44 + h, a0, a1, 1, 'basalt', k * .8); drum(p, 2.75, 2.7, 43, 44 + h, a0, a1, 1, 'basalt', k * .8, .7, inn=True)
            with out(p, (a0 + a1) / 2, 3.0, 44 + h): p.box((0, 0, 0), (1.72, .5, .75), 'plain', b=.12, faces='xXYzZ', tint=1.1)
            for a, u in ((a0, -1), (a1, 1)):
                with out(p, a, 3.0): rect(p, (0, 44, -.28), (0, 0, 1), (0, 1, 0), .56, h, 'plain', (u, 0, 0), step=9, k=6 if p.lo else 1.)
        p.lathe([(0, 43.4), (2.8, 43.4, 'coals', {'flat': 5.6})], q, 'coals', b=0)
        for t in (0, PI / 2, -PI / 2, PI):
            with out(p, t, 3.24, 34.6): niche(p, 1.7, 5.6, .6, 'lancet', .28)
        for t, y in ((PI / 2, 24.0), (.6, 13), (PI / 2 - .5, 8.5)):
            with out(p, t, 3.36, y): niche(p, 1.0, 3.0, .55, 'slit', .24)
    # behind the throne: the two horns you know it by from afar, and three chimneys that glow
    for s in (-1, 1):
        t = PI + s * .52; P = lambda a, r, y: (cos(t + s * a) * r, y, sin(t + s * a) * r); horn(p, [P(.02, R + 1.35, 27.6), P(.05, R + 2.0, 31), P(.22, R + 5.2, 36), P(.32, R + 6.4, 43), P(.20, R + 3.0, 51.0)], 1.62, .08, 'bone', 12, 22, 11, tint=C(.66, .60, .64), up=(0, 1, .2))
        with out(p, t + s * .03, R + 1.6, 27.7): p.lathe([(1.45, 3.0), (1.75, 2.6), (1.8, 1.8), (1.65, 1.4), (1.9, .6), (1.9, 0)], 10, 'bronze', b=0, soft=30, tint=.95)
    for t, hh, r in ((PI, 9.5, 1.25), (PI + .27, 6.6, 1.0), (PI - .27, 7.8, 1.0)):
        with out(p, t, R + .3, 27.8): drum(p, r, r * .8, 0, hh, 0, TAU, 8, 'basalt', 1.9); p.lathe([(r * .55, hh + .45, 'dark'), (r * .95, hh + .5), (r * 1.12, hh + .3), (r * 1.12, hh - .1), (r * .8, hh - .5)], 8, 'basalt', b=0, soft=25, tint=1.12); p.lathe([(0, hh + .3), (r * .8, hh + .3, 'coals', {'flat': r * 1.6})], 8, 'coals', b=0); pic(p, (0, hh * .62, r * .88), (1, 0, 0), (0, 1, 0), .7, 1.9, 'slit')
    # columns of basalt at its foot: the castle grew out of the rock
    q = np.random.default_rng(12)
    for i in range(24 if p.lo else 96):
        t = q.uniform(0, TAU)
        if abs(math.remainder(t - NO, TAU)) < .32: continue
        r = R + q.uniform(1.7, 4.3); y = -6.6 + q.uniform(3.0, 9.4) * (1.35 - (r - R) / 4.6); a = q.uniform(.7, 1.15)
        with out(p, t, r): col(p, a, -6.6, y, q)
def col(p, a, y0, y1, q):
    A = [n * PI / 3 for n in range(7)]; sl = q.uniform(-.2, .2, 2) * a; b = 0 if p.lo else .09; tint = q.uniform(.85, 1.12); T = lambda c, y, r: (r * cos(c), y + sl[0] * cos(c) + sl[1] * sin(c), r * sin(c)); Lu, Lv = REG['rock'][4] * 1.4, REG['rock'][5] * 1.4
    for n in range(6):
        if sin((A[n] + A[n + 1]) / 2) < (-.1 if p.lo else -.6): continue
        m = (A[n] + A[n + 1]) / 2; N = (cos(m), 0, sin(m)); c = q.random(); v = q.uniform(0, max(.01, 1 - a / Lv)); p.put('rock', [(a * cos(A[n]), y0, a * sin(A[n])), (a * cos(A[n + 1]), y0, a * sin(A[n + 1])), T(A[n + 1], y1 - b, a), T(A[n], y1 - b, a)], [N] * 4, uv('rock', [c, c, c + (y1 - y0) / Lu, c + (y1 - y0) / Lu], [v, min(1, v + a / Lv), min(1, v + a / Lv), v]), BASE * tint * np.array([.7, .7, 1.05, 1.05])[:, None] * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]])
        if b: p.put('rock', [T(A[n], y1 - b, a), T(A[n + 1], y1 - b, a), T(A[n + 1], y1, a - b), T(A[n], y1, a - b)], [(N[0], 1, N[2])] * 4, uv('rock', [c, c + .05, c + .05, c], [.4, .4, .5, .5]), 1.2, [[0, 1, 2], [0, 2, 3]])
    p.put('rock', [T(c, y1, a - b) for c in A[:6]], [(-sl[0] / a, 1, -sl[1] / a)] * 6, uv('rock', [.3 + .05 * cos(c) for c in A[:6]], [.5 + .35 * sin(c) for c in A[:6]]), 1.05 * tint, [[0, i, i + 1] for i in range(1, 5)])

# ================================================================== two more towers
@piece(ground=None, reach=2.4, dark=.72)
def kp_tower_b(p): # the square watch tower: r 2.2 (half its side), 36 to its rim; two great horns instead of a roof
    k = 2.1; a = 2.0
    p.box((0, 2.6, 0), (5.3, 5.2, 5.3), 'basalt', b=.12, faces='xXYzZ', scale=k * .8, taper=(1.18, 1.18), grain=0)
    for q in range(4):
        with p.at(ry=q * PI / 2):
            rect(p, (-a, 5.2, a), (1, 0, 0), (0, 1, 0), 2 * a, 27.8, 'basalt', (0, 0, 1), step=9, k=k, off=.2 * q); p.sweep([(a, 5, a), (a, 33.1, a)], [(-.42, -.42), (.42, -.42), (.42, .42), (-.42, .42)], 'basalt', up=(0, 0, 1), cap=False, soft=20, tint=1.1, us=.6)
            for y in (12, 21.5): p.box((0, y, a + .1), (4.7, .45, .5), 'plain', b=.1, faces='yYZ', tint=1.15)
            for x in (-1.25, 0, 1.25): corbel(p, x, .55, 1.0, 1.9, 33, z=a)
            if q:
                with p.at(0, 23.2, a - .02): niche(p, 1.5, 5.4, .5, 'lancet', .24)
            with p.at(0, 14 if q % 2 else 7.6, a - .02): niche(p, .8, 2.6, .4, 'slit', .2)
    p.box((0, 33.6, 0), (6.1, 1.2, 6.1), 'basalt', b=.12, faces='xXyYzZ', scale=k * .7, tint=1.05); crownwork(p, 6.0, 6.0, 34.0, (4, 4), (2, 5, 6), 1.3); p.box((0, 35.1, 0), (5.7, .1, 5.7), 'flag', b=0, faces='Y')
    for s in (-1, 1): horn(p, [(s * 2.4, 35, 0), (s * 3.6, 37, 0), (s * 4.4, 40, .4), (s * 3.4, 44, .8)], .8, .05, 'bone', 9, 12, 7, tint=C(.7, .64, .66), up=(0, 0, 1)); p.box((s * 2.3, 35.7, 0), (1.5, 1.6, 1.9), 'bronze', b=.14, faces='xXYzZ')
    drum(p, 1.0, 1.25, 35, 36.7, 0, TAU, 8, 'iron', 2); p.lathe([(0, 36.6), (1.2, 36.7, 'coals', {'flat': 2.4})], 8, 'coals', b=0)
    with p.at(0, 31.6, a + .5): banner(p, 1.9, 7.0)
@piece(ground=None, reach=2.4, dark=.72)
def kp_tower_c(p): # the bell tower of the priests: r 2.8, 50 to its rim, an open arcade with pale light and three spires
    k = 2.3; n = 8; ring = lambda y, a, hh=.5, t=1.15: p.lathe([(a - .1, y + hh), (a + .28, y + hh * .7), (a + .28, y + hh * .2), (a - .1, y - .3)], n, 'plain', b=0, soft=25, tint=t)
    drum(p, 4.0, 3.1, 0, 7, 0, TAU, n, 'basalt', k); drum(p, 3.1, 2.8, 7, 24, 0, TAU, n, 'basalt', k); drum(p, 2.8, 2.7, 24, 40, 0, TAU, n, 'basalt', k); ring(7, 3.1); ring(23.6, 2.82); drum(p, 2.95, 2.95, 24.2, 25.5, 0, TAU, n, 'frieze', 1.9, 1.15); ring(25.5, 2.75)
    for i in range(8):
        with out(p, i * TAU / 8): p.sweep([(0, 22, 2.9), (0, 36, 2.75), (0, 39.6, 3.6)], [(-.24, -.3), (.24, -.3), (.24, .2), (-.24, .2)], 'plain', up=(0, 0, 1), cap=False, soft=20, tint=1.0)
        with out(p, (i + .5) * TAU / 8): p.sweep([(0, 40.4, 3.2), (0, 45.6, 3.2)], [(-.34, -.34), (.34, -.34), (.34, .34), (-.34, .34)], 'plain', up=(0, 0, 1), cap=False, soft=20, tint=1.1)
        with out(p, i * TAU / 8): p.sweep([(-1.25, 44.4, 3.0), (-.7, 45.7, 3.0), (0, 46.3, 3.0), (.7, 45.7, 3.0), (1.25, 44.4, 3.0)], [(-.25, -.3), (.25, -.3), (.25, .3), (-.25, .3)], 'plain', up=(0, 0, 1), cap=False, tint=1.12)
    p.lathe([(0, 40.4), (3.7, 40.4, 'flag', {'v': 0.}), (3.75, 39.7, 'trim', {'n': 24}), (2.7, 38.4, 'basalt', {'v': .2})], n, 'flag', b=0, soft=25); p.lathe([(3.4, 48.6), (3.75, 48.2, 'plain'), (3.75, 46.9, 'basalt', {'v': .1}), (3.2, 46.3, 'plain')], n, 'plain', b=0, soft=25, tint=1.12)
    p.lathe([(0, 44.9), (.55, 44.6, 'pale', {'uvv': (.2, .4)}), (1.05, 43.8, 'pale', {'uvv': (.3, .5)}), (1.15, 43.0, 'pale', {'uvv': (.4, .6)}), (.8, 42.2, 'pale', {'uvv': (.5, .7)}), (0, 41.8, 'pale', {'uvv': (.6, .8)})], 10, 'pale', b=0, soft=60); pole(p, (0, 45, 0), (0, 48, 0), .09)
    for t in np.arange(6) * TAU / 6: p.sweep([(cos(t) * .2, 45.2, sin(t) * .2), (cos(t) * 1.25, 44.2, sin(t) * 1.25), (cos(t) * 1.32, 42.8, sin(t) * 1.32), (cos(t) * .25, 41.5, sin(t) * .25)], [(-.09, -.09), (.09, -.09), (.09, .09), (-.09, .09)], 'iron', up=(sin(t), 0, -cos(t)), tint=1.15)
    spire(p, 3.3, 48.4, 10.4, (-.9, 0, .8), 8)
    for t in (PI / 2 + .39, PI + .39, -.39):
        with p.at(cos(t) * 3.5, 0, sin(t) * 3.5): drum(p, .3, .62, 44.6, 46.6, 0, TAU, 6, 'plain', 1); drum(p, .62, .62, 46.6, 49, 0, TAU, 6, 'basalt', 1); spire(p, .85, 48.9, 4.6, (0, 0, 0), 6)
    for t, y, w, h in ((0, 28, 1.3, 6), (PI / 2, 28, 1.3, 6), (PI, 28, 1.3, 6), (-PI / 2, 28, 1.3, 6), (PI / 4, 13, .8, 2.8), (PI, 15, .8, 2.8), (-PI / 4, 11, .8, 2.8)):
        with out(p, t, 2.55 if y > 20 else 2.78, y): niche(p, w, h, .5, 'lancet' if w > 1 else 'slit', .22)
# ================================================================== around the lake
@piece(ground=None, reach=2.2, dark=.8)
def dk_wall(p): # 8 m of outer wall out of the lava, 9 high, along x, 1.6 thick; both sides good; put them end to end
    for s in (0, PI):
        with p.at(ry=s):
            rect(p, (-4, 0, 1.15), (1, 0, 0), (0, 1, 0), 8, 2.2, 'basalt', (0, .1, 1), step=4, k=2.2); p.box((0, 2.3, .95), (8, .4, .6), 'plain', b=.1, faces='YZ', tint=1.12); rect(p, (-4, 2.4, .8), (1, 0, 0), (0, 1, 0), 8, 5.2, 'basalt', (0, 0, 1), step=4, k=2.0, off=.3); p.box((0, 5.0, .86), (8, .62, .14), 'plain', side='frieze', b=0, faces='Z', fit=9, tint=1.1)
            for x in (-3, -1, 1, 3): corbel(p, x, .5, .5, 1.0, 7.5, z=.8)
            for x in (-2.7, 2.7): p.box((x, 3.2, 1.0), (1.0, 6.4, .9), 'basalt', b=.1, faces='xXYZ', scale=1.6, grain=0); horn(p, [(x, 6.2, 1.3), (x, 6.7, 1.7), (x, 7.6, 1.6)], .24, .03, 'bone', 6, 5, tint=.8)
            with p.at(0, 2.9, .78): niche(p, .9, 1.9, .3, 'slit', .18, sill=False)
    p.box((0, 7.75, 0), (8, .6, 2.7), 'plain', b=.12, faces='yYzZ', tint=1.1); 
    for i in range(6):
        for z in (-1, 1): e = 1.15 if (i * 2 + z) % 5 else .5; p.box((-3.33 + i * 1.333, 8.0 + e / 2, z * 1.1), (.85, e, .46), 'plain', b=.08, faces='xXYzZ', tint=1.08)
@piece(ground=None, reach=1.8, dark=.8)
def dk_bridge(p): # one bay of a bridge along x: 5.1 long, 2.6 wide, deck exactly at y 0, 4.4 deep at its feet. Put bays end to end; the posts and chains stand OUTSIDE the 2.6
    L, W = 2.55, 1.3; n = 5 if p.lo else 10; X = np.linspace(-L, L, n + 1); under = lambda x: -.75 - 3.4 * (1 - math.sqrt(max(0, 1 - (abs(x) / L * .93) ** 2))) / .63
    p.box((0, -.09, 0), (2 * L, .18, 2 * W), 'flag', b=0, faces='Y'); 
    for s in (-1, 1):
        k = 1.5; z = s * (W - .1); Lu, Lv = REG['basalt'][4] * k, REG['basalt'][5] * k * .985
        for a, b in zip(X, X[1:]): # the side: rows of stone at their own size, cut off by the arch
            for i in range(9):
                t, f = -.3 - i * Lv, -.3 - (i + 1) * Lv; ya, yb = max(f, under(a)), max(f, under(b))
                if ya >= t and yb >= t: break
                ya, yb = min(ya, t), min(yb, t); p.put('basalt', [(a, ya, z), (b, yb, z), (b, t, z), (a, t, z)], [(0, 0, s)] * 4, uv('basalt', [(a + L) / Lu, (b + L) / Lu] + [(b + L) / Lu, (a + L) / Lu], [(t - ya) / Lv, (t - yb) / Lv, 0, 0]), BASE * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]] if s > 0 else [[0, 2, 1], [0, 3, 2]])
        p.sweep([(x, under(x) + .06, s * W) for x in X], [(-.17, -.16), (.17, -.16), (.17, .16), (-.17, .16)], 'plain', up=(0, 0, 1), cap=False, soft=20, tint=1.14); p.box((0, -.17, s * (W - .02)), (2 * L, .32, .32), 'trim' if False else 'plain', b=.06, faces='yYzZ', tint=1.12)
        for x in (-L, 0): # posts, their foot in the side
            p.box((x, .1, s * (W + .22)), (.36, 1.3, .3), 'plain', b=.06, faces='xXYzZ', tint=1.05); p.box((x, -.72, s * (W + .14)), (.44, .4, .44), 'plain', b=.08, taper=(.5, .4), tint=1.05); horn(p, [(x, .72, s * (W + .22)), (x, .95, s * (W + .30)), (x, 1.25, s * (W + .22))], .12, .012, 'bone', 6, 4, tint=.9)
        for a in (-L, 0): # the chain hangs through between the posts
            t = np.linspace(0, 1, 5 if p.lo else 11); p.sweep([(a + L * q, .60 - .34 * 4 * q * (1 - q), s * (W + .22)) for q in t], [(.05, 0), (0, .05), (-.05, 0), (0, -.05)], 'iron', up=(0, 0, 1), scale=None if p.lo else [[1.6, .6] if i % 2 else [.6, 1.6] for i in range(11)], soft=20, tint=1.2)
    for a, b in zip(X, X[1:]): p.quad((a, under(a), -W), (b, under(b), -W), (b, under(b), W), (a, under(a), W), 'plain') if hasattr(p, 'quad') else p.put('plain', [(a, under(a), -W), (b, under(b), -W), (b, under(b), W), (a, under(a), W)], [(0, -1, 0)] * 4, uv('plain', [0, .5, .5, 0], [0, 0, 1, 1]), BASE * .8, [[0, 1, 2], [0, 2, 3]])
    horn(p, [(0, -.75, W + .04), (0, -1.0, W + .5), (0, -.72, W + .8)], .2, .02, 'bone', 7, 5, tint=.85); horn(p, [(0, -.75, -W - .04), (0, -1.0, -W - .5), (0, -.72, -W - .8)], .2, .02, 'bone', 7, 5, tint=.85)
@piece(ground=0, reach=.8)
def dk_banner(p): # a banner on its own pole, 5.4 high, looks to +z
    p.lathe([(.18, .5), (.34, .42), (.46, .16), (.62, .1), (.62, 0)], 7, 'plain', b=0, tint=1.1); pole(p, (0, .4, 0), (0, 5.2, 0), .08); horn(p, [(0, 5.1, 0), (.02, 5.5, .02), (0, 5.95, 0)], .12, .01, 'bronze', 6, 4); 
    for s in (-1, 1): horn(p, [(0, 5.1, 0), (s * .35, 5.16, 0), (s * .55, 5.5, 0)], .08, .01, 'bronze', 6, 5)
    with p.at(0, 4.75, 0): banner(p, 1.25, 3.3)
@piece(ground=0, reach=.7)
def dk_fence(p): # 2 m of fence along x, 1.5 high: ribs and iron
    for y in (.45, 1.05): p.box((0, y, 0), (2.0, .09, .09), 'iron', b=.02, faces='xXyYzZ', tint=1.15)
    for i in range(5): x = -.8 + i * .4; e = 1.45 - .22 * (i % 2); horn(p, [(x, 0, 0), (x + .05, e * .5, .06), (x - .02, e, .0)], .075, .012, 'bone', 6, 5, tint=.92)
    for s in (-1,): p.box((s * 1.0, .75, 0), (.16, 1.5, .16), 'iron', b=.03, tint=1.1); p.box((s * 1.0, .1, 0), (.36, .2, .36), 'plain', b=.05, faces='xXYzZ')
@piece(ground=None, reach=.6)
def dk_link(p): # 2.2 m of heavy chain, hangs from y 0 down: four links
    for i in range(4):
        with p.at(0, -.29 - i * .55, 0, ry=i * PI / 2 + .1):
            q = 8 if p.lo else 14; A = np.arange(q) * TAU / q; p.sweep([(.17 * cos(a), .27 * sin(a) + .10 * np.sign(sin(a)) * abs(sin(a)) ** .5, 0) for a in A], [(-.05, -.05), (.05, -.05), (.05, .05), (-.05, .05)] if p.lo else [(.06 * cos(b), .06 * sin(b)) for b in np.arange(6) * TAU / 6], 'iron', up=(0, 0, 1), closed=True, tint=1.15)
def lordform(X0):
    X = both(X0); y = X[..., 1]; d = smax(cap(X, (0, .6, 0), (0, 2.5, 0), .95, .52), .5 - y, .05); d = d + .05 * np.sin(np.arctan2(X0[..., 0], X0[..., 2]) * 11) * np.clip((2.6 - y) / 1.6, 0, 1)      # a long robe in folds
    d = smin(d, ball(X, (0, 3.05, 0), (.68, .72, .48)), .2); d = smin(d, cap(X, (.50, 3.40, 0), (.92, 3.18, .05), .32, .25), .08); d = smin(d, cap(X, (.95, 3.15, .1), (.92, 2.45, .35), .19, .16), .1); d = smin(d, cap(X, (.92, 2.45, .38), (.16, 2.35, .82), .15, .13), .08)
    d = smin(d, ball(X, (0, 4.02, -.05), (.50, .66, .50)), .10); d = smin(d, cap(X, (0, 4.5, -.1), (0, 4.82, -.34), .26, .08), .12); d = smax(d, -ball(X, (0, 3.98, .42), (.33, .47, .42)), .04); d = smin(d, cap(X, (.18, 3.42, .42), (.62, 3.62, .05), .13, .17), .06)      # a hood with a hollow, a collar
    t = .80 * X[..., 0] - .60 * X[..., 1] + 1.72; k = t / .27; saw = (k - np.floor(k)); pl = cap(X, (.42, 3.62, 0), (1.10, 3.16, .02), .24, .36) - .10 * np.where((k > 0) & (k < 4), saw, 0) + .045; d = smin(d, smax(pl, 3.02 - X[..., 1] - .25 * (X[..., 0] - .6), .03), .015)      # three plates on the shoulder, one over the other
    d = d + .035 * np.sin((X[..., 0] * 1.0 + (3.4 - X[..., 1]) * .55) * 17) * np.clip((3.35 - X[..., 1]) * 3, 0, 1) * np.clip((X[..., 1] - 2.25) * 4, 0, 1) * (X[..., 0] < .62) * (X0[..., 2] > .1)      # the cloth is drawn together to the belt
    for q in (((.55, 3.75, .5), (.78, 3.35, .5), (.70, 2.95, .55)), ((-.25, 1.75, 1.0), (-.42, 1.35, 1.0), (-.33, .85, 1.05)), ((-1.2, 3.55, .35), (-.95, 3.3, .45), (-1.0, 3.05, .5))):      # cracks, not the same left and right
        for u, v in zip(q, q[1:]): d = smax(d, -cap(X0, u, v, .085, .06), .015)
    return smin(d, smax(np.abs(X[..., 1] - 2.12) - .09, cap(X, (0, 1.6, 0), (0, 2.5, 0), .80, .64), .03), .03)      # a belt
@piece(ground=0, reach=1.2, dark=.8)
def dk_lord(p): # a lord of old in stone, 5.4 high with his foot, both hands on his sword. Looks to +z
    p.box((0, .28, 0), (2.5, .56, 2.3), 'plain', b=.09, faces='xXYzZ', tint=1.05); p.box((0, .74, 0), (2.1, .4, 1.9), 'plain', side='frieze', b=0, faces='xXYzZ', fit=2, tint=1.05)
    with p.at(0, .42, 0):
        sculpt(p, lordform, (-1.6, .45, -1.2), (1.6, 5.1, 1.3), .055, 2700, 'plain', 2.2, C(1.0, .98, 1.0), .22); [horn(p, [(s * .3, 4.3, 0), (s * .72, 4.42, .02), (s * .92, 4.75, .08), (s * .84, 5.2, .1)], .16, .02, 'bone', 7, 7, 5, tint=.8) for s in (-1, 1)]
        p.skin(lambda a, b: ((a - .5) * .50 * (1 - .45 * b), 4.22 - .66 * b, .16 + .20 * np.cos((a - .5) * 2.6) * (1 - .3 * b)), 3 if p.lo else 6, 2 if p.lo else 4, 'iron', lambda a, b: (a * .3, .2 + b * .4), tint=1.0)
        for s in (-1, 1): p.put('coals', [(s * .05, 4.02, .375), (s * .19, 4.10, .315), (s * .19, 4.02, .32), (s * .08, 3.97, .372)], [(0, 0, 1)] * 4, uv('coals', [.88, .90, .90, .88], [.33, .32, .34, .34]), BASE * np.ones((4, 3)), [[0, 2, 1], [0, 3, 2]] if s > 0 else [[0, 1, 2], [0, 2, 3]])
        p.box((0, 1.35, .92), (.26, 1.8, .07), 'iron', b=.03, faces='xXyZz', tint=1.25, taper=(.3, 1)); p.box((0, 2.3, .92), (.8, .13, .15), 'bronze', b=.03, tint=1.2); p.box((0, 2.62, .92), (.1, .55, .1), 'iron', b=.02); [horn(p, [(s * 1.0, 3.5, 0), (s * 1.3, 3.75, 0), (s * 1.35, 4.1, 0)], .13, .015, 'bone', 6, 4, tint=.8) for s in (-1, 1)]
WAX = C(1.12, .98, .74)
def wax(p, P, seg=8, tint=1.): p.lathe([(P[0][0], P[0][1])] + [(r, y, 'mask', {'uvv': (.90 + .015 * i, .915 + .015 * i)}) for i, (r, y) in enumerate(P[1:])], seg, 'mask', b=0, soft=60, u0=.02, tint=WAX * tint)
def wick(p, x, z, h, r, y=0): # one candle; its flame (yours) stands on y + h
    with p.at(x, y, z):
        wax(p, [(0, h - .02), (r * .75, h + .02), (r, h - .05), (r * .92, h * .5), (r * 1.4, .02)], 7)
        if not p.lo:
            for i in range(3): t = i * 2.1 + x * 9; l = h * (.35 + .2 * (i % 2)); wax_run(p, (cos(t) * r * .9, h, sin(t) * r * .9), (cos(t) * r * 1.08, h - l, sin(t) * r * 1.08), r * .26)
def wax_run(p, a, b, r): # a run of wax that ends in a drop
    a, b = V3(*a), V3(*b); p.sweep([a, a + (b - a) * .6, b, b + V3(0, -r * .8, 0)], [(cos(t), sin(t)) for t in np.arange(5) * TAU / 5], 'mask', up=(0, 0, 1), scale=[r * .8, r * .7, r, r * .3], cap=False, soft=80, tint=WAX * .97, v=(.91, .97), us=9)
@piece(ground=0, reach=.6, dark=.85)
def kp_candles(p): # a heap of candles in their own wax, r .7; flames (yours) on the tops, see TOPS
    wax(p, [(0, .17), (.38, .15), (.58, .10), (.70, .04), (.73, 0)], 11, .9)
    for x, z, h, r in TOPS: wick(p, x, z, h, r)
TOPS = ((0, 0, .98, .13), (.28, .1, .64, .11), (-.26, .16, .72, .12), (.08, -.32, .52, .11), (-.2, -.24, .38, .1), (.36, -.25, .3, .09), (.05, .38, .36, .1), (-.46, -.02, .26, .09))
# ================================================================== the signs in the floors of the courts: flat strips of old bronze, so they stay sharp however large. r 7.4, top at y .02
def strip(p, P, w, closed=False, tint=1., tile='bronze'):
    """a flat band along points (x, z), with a dark line beside it"""
    P = np.array(P, float); n = len(P); w = np.broadcast_to(np.asarray(w, float), (n,)); d = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; q = np.stack([-d[:, 1], d[:, 0]], 1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; l0 = L[i]; l1 = l0 + np.linalg.norm(P[j] - P[i])
        for y, e, t, c in ((.012, .07, 'dark', 1.), (.02, 0, tile, tint)): V = [P[i] + q[i] * (w[i] / 2 + e), P[j] + q[j] * (w[j] / 2 + e), P[j] - q[j] * (w[j] / 2 + e), P[i] - q[i] * (w[i] / 2 + e)]; a, b = np.array(V[1]) - V[0], np.array(V[2]) - V[0]; p.put(t, [(v[0], y, v[1]) for v in V], [(0, 1, 0)] * 4, uv(t, [l0 / 2, l1 / 2, l1 / 2, l0 / 2] if t != 'dark' else [.4, .6, .6, .4], [.2, .2, .8, .8] if t != 'dark' else [.4, .4, .6, .6]), BASE * c * SIGN * np.ones((4, 3)), [[0, 1, 2], [0, 2, 3]] if a[1] * b[0] - a[0] * b[1] > 0 else [[0, 2, 1], [0, 3, 2]])
SIGN = C(.80, .76, .82)
arcp = lambda r, a0, a1, n=12, cx=0., cz=0.: [(cx + r * sin(t), cz - r * cos(t)) for t in np.linspace(a0, a1, n + 1)]
def signring(p): m = 26 if p.lo else 60; strip(p, arcp(7.2, 0, TAU, m)[:-1], .30, True); strip(p, arcp(6.55, 0, TAU, m)[:-1], .12, True)
def turned(P, t): c, s = cos(t), sin(t); return [(x * c - z * s, x * s + z * c) for x, z in P]
@piece(ground=None, reach=.1)
def dk_sign_a(p): # Old Knell: a bell with a crack, waves of its sound
    signring(p); strip(p, [(-2.6, 2.6), (-2.1, 1.7), (-1.75, .2), (-1.5, -1.4), (-.9, -2.5), (0, -2.85), (.9, -2.5), (1.5, -1.4), (1.75, .2), (2.1, 1.7), (2.6, 2.6)], .30); strip(p, [(-2.9, 2.6), (2.9, 2.6)], .34); strip(p, arcp(.55, PI / 2, PI * 1.5, 5, 0, 2.95), .26); strip(p, arcp(.5, 0, TAU, 9, 0, -3.5)[:-1], .2, True); strip(p, [(.3, 2.5), (-.15, 1.4), (.45, .5), (.05, -.6)], [.22, .2, .16, .04], tint=1.2)
    for s in (-1, 1):
        for i, r in enumerate((4.1, 5.1)): strip(p, arcp(r, s * (PI / 2 - .55), s * (PI / 2 + .55), 6 if p.lo else 12), [.05] + [.22] * (5 if p.lo else 11) + [.05])
@piece(ground=None, reach=.1)
def dk_sign_b(p): # Ozmarel: the scales, one side heavy
    signring(p); strip(p, [(0, -4.4), (0, 3.4)], [.22, .34]); strip(p, [(-1.7, 3.6), (1.7, 3.6)], .36); strip(p, [(-3.7, -1.9), (0, -3.2), (3.7, -4.1)], .26); strip(p, arcp(.45, 0, TAU, 9, 0, -4.9)[:-1], .18, True)
    for x, z in ((-3.7, -1.9), (3.7, -4.1)): [strip(p, [(x, z), (x + s * 1.25, z + 3.1)], .10) for s in (-1, 1)]; strip(p, [(x - 1.5, z + 3.1), (x + 1.5, z + 3.1)], .2); strip(p, arcp(1.4, PI * .5, PI * 1.5, 8, x, z + 3.1), .24)
    strip(p, [(-3.7, .55), (-3.95, .1), (-3.7, -.45), (-3.45, .1)], .14, True, 1.25)
@piece(ground=None, reach=.1)
def dk_sign_c(p): # Vhorrak: a flame in a ring of teeth
    signring(p); F = [(0, -4.4), (.55, -2.7), (1.9, -1.3), (2.35, .5), (1.75, 2.2), (.6, 3.1), (0, 3.25), (-.6, 3.1), (-1.75, 2.2), (-2.35, .5), (-1.55, -.9), (-.75, -2.2)]; strip(p, F, .30, True); strip(p, [(x * .46 + .05, z * .46 + 1.3) for x, z in F], .2, True, 1.25)
    for i in range(12): a = i * TAU / 12 + TAU / 24; strip(p, [(6.5 * sin(a - .13), -6.5 * cos(a - .13)), (5.35 * sin(a), -5.35 * cos(a)), (6.5 * sin(a + .13), -6.5 * cos(a + .13))], .2)
@piece(ground=None, reach=.1)
def dk_sign_d(p): # Vesper: a mask in a ring of thorns
    signring(p); strip(p, [(0, -3.0), (1.3, -2.7), (1.95, -1.5), (1.85, .3), (1.1, 2.1), (0, 3.0), (-1.1, 2.1), (-1.85, .3), (-1.95, -1.5), (-1.3, -2.7)], .28, True); [strip(p, [(s * .35, -.45), (s * .9, -.85), (s * 1.45, -.95)], [.10, .30, .06], tint=1.2) for s in (-1, 1)]; strip(p, [(.5, -2.9), (.2, -2.0), (.6, -1.4), (.35, -.7)], [.2, .14, .12, .04])
    for i in range(9): a = i * TAU / 9; strip(p, turned([(0, -3.6), (.35, -4.6), (0, -5.4), (.5, -6.3)], a), [.10, .26, .22, .05]); strip(p, turned([(.22, -4.6), (.85, -4.95)], a), [.18, .03]); strip(p, turned([(.05, -5.4), (-.55, -5.7)], a), [.16, .03])
# ================================================================== inside the keep: one bay of wall, a twelfth of the round (30 degrees), 7.6 high; put 12 round and 4 on top of each other
def inbay(p, kind):
    R = 14.0; a = TAU / 24; H = 7.6; drum(p, R, R, 0, H, -a, a, 5, 'basalt', 2.6, .95, inn=True)
    with p.at(ry=PI / 2): pass
    for s in (-1, 1): # half a pillar on each side, so that two bays make one
        with out(p, s * a, R): p.sweep([(0, 0, -.35), (0, H, -.35)], [(-.55, .4), (-.40, -.25), (.40, -.25), (.55, .4)], 'plain', up=(0, 0, 1), cap=False, soft=20, tint=1.1, us=.6) if s < 0 else None; None if p.lo or s > 0 else [p.box((0, y, -.45), (1.35, .4, .75), 'plain', b=.08, faces='xXyYz', tint=1.15) for y in (.2, H - .55)]
    A = np.linspace(-a, a, 4 if p.lo else 7); [p.sweep([(cos(t) * (R - .08), y, sin(t) * (R - .08)) for t in A], [(-.2, -w), (.12, -w), (.12, w), (-.2, w)], 'plain', cap=False, soft=20, tint=1.14) for y, w in ((H - .2, .2), (.18, .18))]
    with p.at(cos(0) * R, 0, 0, ry=-PI / 2): # look inward
        if kind == 'a':
            with p.at(0, 1.5, .02): niche(p, 2.0, 4.8, .55, 'lancet', .3)
        else:
            for x in (-1.35, 1.35):
                with p.at(x, 1.0, .05): shaft(p, 0, .25, .24, 0, 4.4, (2.2,), 1.35, 1.1)
            with p.at(0, 5.4, .06): p.sweep([(x, y, .3) for x, y in arch(2.7, .1, 5 if p.lo else 9)], [(-.18, -.3), (.18, -.3), (.18, .3), (-.18, .3)], 'plain', up=(0, 0, 1), cap=False, tint=1.12)
            with p.at(0, 5.2, .28): banner(p, 1.5, 3.7)
@piece(ground=None, reach=1.6, dark=.82)
def dk_inner(p): inbay(p, 'a') # origin on the axis of the keep, foot y 0; the wall at r 14 on +x, good side inward; deepest point r 13.0
@piece(ground=None, reach=1.6, dark=.82)
def dk_inner_b(p): inbay(p, 'b') # the same bay with a banner between two shafts
def ember(name, d):
    """the glow of the lava, painted: what stands in it gets warm and light at its foot, soot above that"""
    if name not in GLOWS: return d
    y0, far_, = GLOWS[name]; pl = {}
    for m, v in d.items():
        if m == 'glow': continue
        h = np.maximum(0, v[0][:, 1] - y0); k = np.exp(-h / far_) * np.clip(.75 - .5 * v[1][:, 1], 0, 1); s = np.exp(-((h - far_ * 1.7) / far_) ** 2) * .16; v[3] = np.clip(v[3] * (1 - s)[:, None] * (1 + k[:, None] * np.array([.62, -.02, -.34])), 0, 1)
    return d
GLOWS = dict(kp_tower=(0, 5), kp_tower_b=(0, 5), kp_tower_c=(0, 5), kp_keep=(-6.6, 4.5), kp_spike_a=(0, 2.6), kp_spike_b=(0, 3.2), kp_spike_c=(0, 4), dk_wall=(0, 3), dk_bridge=(-4.4, 2), dk_edge=(-1.6, .6), dk_edge_b=(-1.6, .6), dk_edge_c=(-1.6, .6))
HALF = ('kp_tower', 'kp_tower_b', 'kp_tower_c', 'kp_keep')   # a pack holds 31 m from the origin: these lie in it at half size, the game draws them at scale 2
def half(name, d):
    if name in HALF:
        for v in d.values(): v[0] = v[0] / 2
    return d
def ordered(d):
    """tall and wide pieces: hand the triangles over in slices round the middle, up one and down the next, so no step gets too long for the pack"""
    if far(d) < 31.9: return d
    for v in d.values(): c = v[0][v[4]].mean(1); s = np.floor((np.arctan2(c[:, 2], c[:, 0]) + PI) / TAU * 11.99).astype(int) if np.ptp(v[0][:, 0]) > 12 else np.zeros(len(c), int); v[4] = v[4][np.lexsort((np.where(s % 2, -c[:, 1], c[:, 1]), s))]
    return d
def make(A):
    """build every piece in PIECES into one pack: <out.pack> [--only a,b] [--fast] [--into old.pack]"""
    opt = lambda n: A[A.index(n) + 1] if n in A else None; only = opt('--only').split(',') if opt('--only') else None; rays = 14 if '--fast' in A else 32; items, tot = [], [0, 0]
    for name, (f, o, lo) in PIECES.items():
        if only and name not in only: continue
        n = []
        for l in ((False, True) if lo else (False,)):
            d = ordered(half(name, ember(name, {k: v for k, v in build(name, l, rays).items() if len(v[4])}))); t = sum(len(v[4]) for v in d.values()); assert far(d) < 31.9, name + ': a step of 32 m or more, the pack cannot hold that'; n.append(t); items.append((name + ('_lo' if l else ''), d)); tot[l] += t
        q = items[-len(n)][1]; a, b = np.min([v[0].min(0) for v in q.values()], 0), np.max([v[0].max(0) for v in q.values()], 0); print(f'{name:12s} tris {n} {" ".join(sorted(q))}  x {a[0]:.1f} {b[0]:.1f} y {a[1]:.1f} {b[1]:.1f} z {a[2]:.1f} {b[2]:.1f}', flush=True)
    if opt('--into'): new = {n for n, _ in items}; items = [q for q in unpack(opt('--into')) if q[0] not in new] + items
    G.unit = lambda a: a; d = gzip.compress(G.glb(items, {}), 9, mtime=0); open(A[0], 'wb').write(d); print('total', tot, 'packed', len(d))
if __name__ == '__main__': make(sys.argv[1:])
