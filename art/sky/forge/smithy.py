"""FORGE, from shapes to one light body with everything measured on it. Runs inside Blender; forge.py starts it.
A recipe gets a Smith and hands it pieces. Every piece has a name, a stuff (what it is made of), maybe a bone it never leaves, and is kept twice:
fine (for the measuring) and light (for the game).
  s.solid(name, stuff, Solid)        clay -> skin, with `detail` = a height for every place, `tris` = how many triangles are left
  s.sweep(name, stuff, path, radii)  horn, rope, claw, strap, lock of hair: clean rows of points, no reducing needed
  s.cloth(name, stuff, f)            one sheet f(u, v), torn hem, folds, and a real cloth simulation when `sim` is given
  s.library(name, stuff, 'horn_bull') a piece of the private library ($FORGE_PARTS), placed, changed, refined
  s.mane(name, stuff, roots, ways)   many flat locks as one piece
both=True makes the right side too (the bone's name changes with it)."""
import bpy, numpy as np, time, json, os
from solid import *
SPACE = 2.5                                                                                  # while measuring, the pieces stand this far apart, so no ray hits a neighbour
say = lambda *a: print('  ', *a, flush=True)
other = lambda n: n if n is None else (n[0]+'r'+n[2:]) if len(n) == 3 and n[1] == 'l' and n[2].isdigit() else n.replace('_l', '_r')
def tri(F): F = np.asarray(F, int); return F if F.shape[1] == 3 else np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]
def normals(V, F):
    F = tri(F); c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], c) for i in range(3)]; return unit(N)
def mesh(name, V, F, link=True):
    F = np.asarray(F); m = bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co', np.ascontiguousarray(V, 'f4').ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel().astype('i4')); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, F.shape[1], dtype='i4')); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); o = bpy.data.objects.new(name, m)
    if link: bpy.context.scene.collection.objects.link(o)
    return o
def points(o, how=None):
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if how != 'raw' else o.data; V = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', V); m.calc_loop_triangles(); F = np.empty(len(m.loop_triangles)*3, 'i4'); m.loop_triangles.foreach_get('vertices', F); return V.reshape(-1, 3).astype(float), F.reshape(-1, 3).astype(int)
def drop(o): d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
def loose_bits(V, F, least):
    """Crumbs with fewer than `least` points go."""
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; e = np.r_[F[:, :2], F[:, 1:3]]; n, of = cc(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(V),)*2), False); big = np.bincount(of)[of] >= least; F = F[big[F[:, 0]]]; u = np.unique(F); new = np.zeros(len(V), int); new[u] = np.arange(len(u)); return V[u], new[F]
def polygonize(S, cell):
    """The skin of a Solid. Only the blocks near it are looked at closely."""
    import openvdb as vdb; lo = S.lo-3*cell; n = np.ceil((S.hi+3*cell-lo)/cell).astype(int); B = 8; b = (n+B-1)//B; n = b*B; I = np.stack(np.meshgrid(*[np.arange(k) for k in b], indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([S(p) for p in np.array_split(lo+(I*B+B/2-.5)*cell, max(1, len(I)//200000))]); near = np.abs(d) < B*cell*.87*1.7+.004
    G = np.repeat(np.repeat(np.repeat(np.where(d < 0, -3*cell, 3*cell).reshape(b).astype('f4'), B, 0), B, 1), B, 2); J = np.stack(np.meshgrid(*[np.arange(B)]*3, indexing='ij'), -1).reshape(-1, 3); I = I[near]
    for part in np.array_split(np.arange(len(I)), max(1, len(I)//500)): q = (I[part][:, None]*B+J[None]).reshape(-1, 3); G[tuple(q.T)] = np.clip(S(lo+q*cell), -3*cell, 3*cell)
    g = vdb.FloatGrid(3*cell); g.copyFromArray(G); V, T, Q = g.convertToPolygons(0., 0.); V = lo+V.astype(float)*cell; F = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]].astype(int); F = np.r_[F, T.astype(int)] if len(T) else F
    if (np.cross(V[F[:, 0]], V[F[:, 1]])*V[F[:, 2]]).sum() < 0: F = F[:, ::-1]
    e = cell*.35; D = np.eye(3)*e; N = lambda V: unit(np.stack([S(V+d)-S(V-d) for d in D], 1))
    for _ in range(2): V = V-N(V)*np.clip(S(V), -cell, cell)[:, None]*.9                      # onto the real skin
    return V, F
class Smith:
    def __init__(s, seed=1, cell=.0045, fast=False):
        s.P, s.t, s.cell, s.fast, s.r = [], time.time(), cell*(1.5 if fast else 1), fast, np.random.default_rng(seed); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.gravity = (0, -9.81, 0)
    def put(s, name, stuff, hi, lo, bone=None, both=False, dense=1., uv=None, same=None, twin=False, middle=None, far=None):
        """dense: more or less room on the picture (what nobody sees gets less by itself). uv: its own places on the picture, for every corner of the light copy.
        same='word': all pieces with this word (made alike) share one place on the picture; twin=True: so do left and right. Then each is twice as sharp.
        middle, far: triangles (numbers of the light copy's points) for those levels of detail, () = gone there, True = all of them; None = made by itself."""
        (V, F), (v, f) = hi, lo; f = tri(f); middle, far = (f if x is True else x for x in (middle, far)); k = dict(name=name, stuff=stuff, dense=dense, uv=uv, same=same or (name if twin else None), flip=False, middle=middle, far=far); s.P.append(dict(k, bone=bone, hi=(V, tri(F)), lo=(v, f))); say(f'{name:14}{stuff:9}{len(tri(F)):8} -> {len(f):5}   {time.time()-s.t:5.1f} s')
        if both: m = arr([-1, 1, 1]); turn = lambda g: g if g is None or not len(g) else np.asarray(g)[:, ::-1]; s.P.append(dict(k, name=name+"'", bone=other(bone), hi=(V*m, tri(F)[:, ::-1]), lo=(v*m, f[:, ::-1]), uv=None if uv is None else uv[:, ::-1], flip=True, middle=turn(middle), far=turn(far)))
        return s.P[-1]
    def light(s, V, F, tris, hold=None):
        """Fewer triangles. hold(P) -> 0..1: where they should stay (head, hands, rims)."""
        o = mesh('light', V, F); T = len(tri(F))
        if hold is not None: g = o.vertex_groups.new(name='h'); w = np.round(np.clip(hold(V), 0, 1)*8).astype(int); [g.add(np.nonzero(w == k)[0].tolist(), .25+.60*k/8, 'REPLACE') for k in np.unique(w)]     # never 0 or 1: that throws the count away
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris/T); m.use_collapse_triangulate = True
        if hold is not None: m.vertex_group = 'h'; m.invert_vertex_group = True; m.vertex_group_factor = 1.
        out = points(o); drop(o); return out
    def solid(s, name, stuff, S, tris=1200, detail=None, cell=None, hold=None, crumbs=60, deep=False, **k):
        """detail(P, N) -> how much the skin is raised there (part of the height); only the fine copy gets it, the paint shows it. deep=True: the light
        copy too (horned scales, deep folds that you see in the outline). cell: how fine it is looked at; smaller = slower."""
        V, F = polygonize(S, (cell or s.cell)*(1.5 if s.fast and cell else 1)); V, F = loose_bits(V, F, crumbs); W = V
        if detail is not None: N = normals(V, F); W = V+N*detail(V, N)[:, None]
        return s.put(name, stuff, (W, F), s.light(W if deep else V, F, tris, hold), **k)
    def sweep(s, name, stuff, path, radii, sides=7, rows=9, flat=1., up=(0, 0, 1), detail=None, twist=0., tip=True, middle=None, far=None, **k):
        """Rows of points along a line. middle, far=[0, 2, 5]: only these rows are left in that level of detail (() = gone there). detail(t 0..1 along, a angle) -> raised, as part of the thickness there."""
        def make(n, m, fine):
            C = smooth_line(path, n); r = np.maximum(np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii) if np.ndim(radii) else np.full(n, float(radii)), 1e-4); T = unit(np.gradient(C, axis=0)); w = unit(np.cross(T[0], up)+1e-9); V = []; a = np.linspace(0, 2*np.pi, m, endpoint=False)
            for i in range(n): w = unit(w-T[i]*(w @ T[i])); o = np.cross(T[i], w); b = a+twist*i/(n-1); q = r[i]*(1+(detail(np.full(m, i/(n-1)), a) if fine and detail else 0)); V.append(C[i]+(np.cos(b)*q)[:, None]*w+(np.sin(b)*q*flat)[:, None]*o)
            V = np.r_[np.concatenate(V), C[:1], C[-1:]]; i, j = np.meshgrid(np.arange(n-1), np.arange(m), indexing='ij'); A = (i*m+j).ravel(); B = (i*m+(j+1) % m).ravel(); F = np.r_[np.c_[A, A+m, B], np.c_[B, A+m, B+m]]; j = np.arange(m); F = np.r_[F, np.c_[np.full(m, n*m), j, (j+1) % m], np.c_[np.full(m, n*m+1), (n-1)*m+(j+1) % m, (n-1)*m+j]]
            return V, F if (np.cross(V[F[:, 0]], V[F[:, 1]])*V[F[:, 2]]).sum()-0 > 0 else F
        hi, (v, f) = make(rows*7, sides*5, True), make(rows, sides, False); C = v[:rows*sides].reshape(rows, sides, 3); m = C.mean(1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(m, axis=0), axis=1))]; R = np.linalg.norm(C-np.roll(C, 1, 1), axis=2).mean(1); at = np.zeros((len(v)+rows, 2)); i, j = np.meshgrid(np.arange(rows), np.arange(sides+1), indexing='ij'); g = np.where(j < sides, i*sides+j, len(v)+i); at[g] = np.stack([(j-sides/2)*R[:, None], np.broadcast_to(L[:, None], j.shape)], -1)
        at[rows*sides], at[rows*sides+1] = (0, L[0]-R[0]*.7), (0, L[-1]+R[-1]*.7); c = f.copy(); last = lambda t: np.isin(t % sides, sides-1) & (t < rows*sides)         # laid flat as one strip, cut open along one side
        for t in c:
            q = t[t < rows*sides]
            if (q % sides == sides-1).any() and (q % sides == 0).any(): t[(t < rows*sides) & (t % sides == 0)] = len(v)+t[(t < rows*sides) & (t % sides == 0)]//sides
        V, F = s.out(v, f); u = at[c]; u = u if (F == f).all() else u[:, ::-1]
        def left(q):
            if q is None or q is True or not len(q): return q
            q = [r*sides+np.arange(sides) for r in q]; T = np.concatenate([np.r_[np.c_[a, b, np.roll(a, -1)], np.c_[np.roll(a, -1), b, np.roll(b, -1)]] for a, b in zip(q[:-1], q[1:])]); return T if (F == f).all() else T[:, ::-1]
        return s.put(name, stuff, s.out(*hi), (V, F), **{'uv': u, 'middle': left(middle), 'far': left(far), **k})
    def wheel(s, name, stuff, outline, at, axis=(0, 1, 0), R=1., sides=16, rows=None, detail=None, far=None, fine=150, **k):
        """Turned on a wheel: gong, shield, bell, pot. outline: (distance from the axis, height), from the top middle to the bottom middle. rows: which of its corners the
        light copy keeps. detail(r, a, P) -> raised, in R. Its front, its rim and its back each lie flat and round on the picture, so nothing is jagged.
        far=(sides, [corners]): what is left of it in the far level."""
        O = arr(outline); ax = unit(arr(axis)); a0 = unit(np.cross((0, 1, 0) if abs(ax[1]) < .9 else (0, 0, 1), ax)); a1 = np.cross(ax, a0); rows = list(range(len(O))) if rows is None else list(rows); place = lambda q: arr(at)+R*(q[:, :1]*a0+q[:, 1:2]*a1+q[:, 2:]*ax)
        def make(O, n, raised):
            a = np.arange(n)*2*np.pi/n; m = len(O)-2; A, I = (x.ravel() for x in np.meshgrid(a, np.arange(m), indexing='ij')); r, h = O[1:-1].T; q = np.r_[np.c_[np.cos(A)*r[I], np.sin(A)*r[I], h[I]], [[0, 0, O[0, 1]], [0, 0, O[-1, 1]]]]
            if raised: q[:-2, 2] += raised(r[I], A, q[:-2])
            i, j = np.meshgrid(np.arange(n), np.arange(m-1), indexing='ij'); u = (i*m+j).ravel(); w = (((i+1) % n)*m+j).ravel(); g = np.arange(n)*m; return q, np.r_[np.c_[u, u+1, w], np.c_[w, u+1, w+1], np.c_[g, np.roll(g, -1), np.full(n, n*m)], np.c_[np.roll(g, -1)+m-1, g+m-1, np.full(n, n*m+1)]]
        t = np.linspace(0, len(O)-1, fine); q, F = make(np.c_[np.interp(t, np.arange(len(O)), O[:, 0]), np.interp(t, np.arange(len(O)), O[:, 1])], sides*8, detail); hi = s.out(place(q), F); L = O[rows]; m = len(L)-2; q, f = make(L, sides, None); v, g = s.out(place(q), f); same = (g == f).all()
        d = np.diff(L, axis=0); up = d[:, 0] > np.abs(d[:, 1])*.55; down = d[:, 0] < -np.abs(d[:, 1])*.55; e0 = next((i for i, x in enumerate(up) if not x), len(d)); e1 = next((len(d)-i for i, x in enumerate(down[::-1]) if not x), 0); e1 = max(e1, e0); far_ = np.r_[0, np.cumsum(np.hypot(*d.T))]            # which part of the outline is front, rim, back
        row = np.r_[np.tile(np.arange(m), sides)+1, 0, m+1]; ang = np.r_[np.repeat(np.arange(sides), m), 0, 0]; r = row[f]; part = np.where(r.max(1) <= e0, 0, np.where(r.min(1) >= e1, 2, 1)); b = ang[f].astype(float); mid = np.isin(r, (0, m+1)); b = np.where(mid, 0, b); wrap = (np.where(mid, -1, b).max(1) == sides-1) & (np.where(mid, 99, b).min(1) == 0); b1 = np.where(wrap[:, None] & (b == 0) & ~mid, sides, b); th = b*2*np.pi/sides; p = part[:, None]
        lenf = np.where(p == 0, far_[r], far_[-1]-far_[r]); disc = np.stack([np.cos(th), np.sin(th)*np.where(p == 2, -1, 1)], -1)*lenf[..., None]; mean = L[e0:e1+1, 0].mean() if e1 > e0 else 1.; strip = np.stack([-b1*2*np.pi/sides*mean, far_[r]], -1); u = np.where((p == 1)[..., None], strip, disc)*R+np.array([p*9*R, p*0]).transpose(1, 2, 0)
        if far is not None and len(far):
            n, keep = far; j = [rows.index(x)-1 for x in keep]; c = np.arange(n)*sides//n; at_ = lambda x: c*m+x; T = [np.c_[at_(j[0]), np.roll(at_(j[0]), -1), np.full(n, sides*m)], np.c_[np.roll(at_(j[-1]), -1), at_(j[-1]), np.full(n, sides*m+1)]]
            for x, y in zip(j[:-1], j[1:]): T += [np.c_[at_(x), at_(y), np.roll(at_(x), -1)], np.c_[np.roll(at_(x), -1), at_(y), np.roll(at_(y), -1)]]
            far = np.concatenate(T); far = far if same else far[:, ::-1]
        return s.put(name, stuff, hi, (v, g), **{'uv': u if same else u[:, ::-1], 'far': far, **k})
    @staticmethod
    def out(V, F): c = V[F].mean(1)-V.mean(0); n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); q = V-V.mean(0); return (V, F) if (np.cross(q[F[:, 0]], q[F[:, 1]])*q[F[:, 2]]).sum() > 0 else (V, F[:, ::-1])
    def cloth(s, name, stuff, f, n=(40, 60), tris=350, hem=None, folds=None, detail=None, sim=None, turn=False, holes=None, **k):
        """f(u, v) -> places (n x 3), u across, v from top to bottom, both 0..1. hem(u) -> 0..1: how far down the sheet goes there (torn teeth).
        One side is drawn in the game: a sheet that goes round looks outward by itself, for a flat one that comes out dark take turn=True.
        holes(u, v) -> True where a moth has been. folds(u, v) -> pushed along its direction. sim = dict(pin=f(u, v) -> 0..1 held, hit=[Solid or piece name], frames=45, wind=(x, y, z), stiff=1.)"""
        u, v = np.meshgrid(np.linspace(0, 1, n[0]), np.linspace(0, 1, n[1]), indexing='ij'); u, v0 = u.ravel(), v.ravel(); v = v0*(hem(u) if hem else 1); V = arr(f(u, v)); i, j = np.meshgrid(np.arange(n[0]-1), np.arange(n[1]-1), indexing='ij'); a = (i*n[1]+j).ravel(); F = np.c_[a, a+1, a+n[1]+1, a+n[1]]; F = F[:, ::-1] if turn else F
        if folds is not None: V = V+normals(V, F)*folds(u, v)[:, None]
        q = (normals(V, F)*(V-V.mean(0))*[1, 0, 1]).sum(1).mean()/np.ptp(V, axis=0).max()
        if abs(q) > .08 and q < 0: F = F[:, ::-1]                                             # a sheet round a body looks outward, whatever way f runs
        if sim is not None: V = s.drape(V, F, sim['pin'](u, v0), **{q: w for q, w in sim.items() if q != 'pin'})
        if holes is not None: F = F[~np.asarray(holes(u[F].mean(1), v0[F].mean(1)), bool)]; i, j = np.unique(F, return_inverse=True); V, F = V[i], j.reshape(F.shape)
        o = mesh('sheet', V, F); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; W, T = points(o); drop(o)
        if detail is not None: W = W+normals(W, T)*detail(W, normals(W, T))[:, None]
        return s.put(name, stuff, (W, T), s.light(W, T, tris), **k)
    def drape(s, V, F, pin, hit=(), frames=45, wind=None, stiff=1., heavy=.25, puff=.004):
        """Blender's own cloth: it falls, folds over what it hits and hangs still. The same numbers give the same folds."""
        sc = bpy.context.scene; bodies = []
        for i, h in enumerate(hit):
            if isinstance(h, str): H = next(p for p in s.P if p['name'] == h)['lo']
            else: q = polygonize(h, .012); H = s.light(*q, 4000)
            o = mesh(f'hit{i}', *H); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = puff; o.collision.cloth_friction = 12; bodies.append(o)
        o = mesh('cloth', V, F); g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(w), 'REPLACE') for i, w in enumerate(pin) if w > 0]; c = o.modifiers.new('cloth', 'CLOTH'); q = c.settings; q.quality = 6; q.mass = heavy; q.vertex_group_mass = 'pin'; q.tension_stiffness = q.compression_stiffness = 12*stiff; q.shear_stiffness = 6*stiff; q.bending_stiffness = .25*stiff; q.air_damping = 1.5; c.collision_settings.distance_min = puff; c.collision_settings.collision_quality = 3; c.collision_settings.use_self_collision = False; c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
        g = arr([0, -9.81, 0])+(0 if wind is None else arr(wind)*9.81); sc.gravity = g.tolist()                             # a steady wind is a pull aside
        sc.frame_start, sc.frame_end = 1, frames
        for f in range(1, frames+1): sc.frame_set(f)
        d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); W = np.empty(len(V)*3, 'f4'); d.vertices.foreach_get('co', W); W = W.reshape(-1, 3).astype(float)
        drop(o); [drop(b) for b in bodies]; sc.frame_set(1); assert np.isfinite(W).all(), 'the cloth burst'; say('   cloth moved at most', round(float(np.linalg.norm(W-V, axis=1).max()), 3)); return W
    def mane(s, name, stuff, roots, ways, size=.012, long=.12, fall=.5, wave=.25, sides=5, rows=6, flat=.45, seed=0, **k):
        """Locks of hair or fur: thick at the root, one belly, thin at the end, each a little different; they sweep the way they are told and then fall."""
        r = np.random.default_rng(seed); H, L = [], []; keep, s.P = s.P, []; mute = globals()['say']; globals()['say'] = lambda *a: None
        for p, w in zip(arr(roots), unit(arr(ways))):
            n = long*r.uniform(.7, 1.25); b = r.normal(size=3)*wave; q = [p]; d = w
            for i in range(4): d = unit(d+b*(.5 if i < 2 else -.8)*.6+[0, -fall*(.15+.28*i), 0]); q.append(q[-1]+d*n/4)
            z = size*r.uniform(.75, 1.2); s.sweep('x', stuff, q, [z*.7, z, z*.85, z*.5, z*.06], sides, rows, flat, w+[0, 1e-3, 0] if abs(w[1]) < .9 else (0, 0, 1), detail=lambda t, a: .10*np.sin(a*5)+.05*np.sin(a*9+t*6)); H.append(s.P[-1]['hi']); L.append(s.P[-1]['lo'])
        s.P = keep; globals()['say'] = mute; join = lambda X: (np.concatenate([v for v, _ in X]), np.concatenate([f+n for (_, f), n in zip(X, np.cumsum([0]+[len(v) for v, _ in X]))])); return s.put(name, stuff, join(H), join(L), **k)
    def library(s, name, stuff, part, at=None, to=None, k=1., spin=0, right=False, change=None, detail=None, tris=None, fine=2, **o):
        """A piece of the private library. Always change it: k can be three numbers, change(V) bends it. detail: a crust on the finer copy."""
        V, F, _ = piece(part, at, to, k, spin, right); V = V if change is None else arr(change(V)); m = mesh('part', V, F); q = m.modifiers.new('w', 'WELD'); q.merge_threshold = 1e-5; V, F = points(m); q = m.modifiers.new('s', 'SUBSURF'); q.levels = fine; W, T = points(m); drop(m)
        if detail is not None: N = normals(W, T); W = W+N*detail(W, N)[:, None]
        return s.put(name, stuff, (W, T), (V, F) if tris is None or tris >= len(F) else s.light(V, F, tris), **o)

    # -------------------------------------------------------------- one body, its picture places, and everything measured
    def finish(s, out, size=1024, samples=16):
        P = s.P; n0 = np.cumsum([0]+[len(p['lo'][0]) for p in P]); V = np.concatenate([p['lo'][0] for p in P]); F = np.concatenate([p['lo'][1]+n for p, n in zip(P, n0)]); of = np.repeat(np.arange(len(P)), [len(p['lo'][1]) for p in P]); far = np.repeat(np.arange(len(P)), [len(p['lo'][0]) for p in P])
        o = mesh('body', V, F); bpy.context.view_layer.objects.active = o; o.select_set(True); o.data.uv_layers.new(name='uv'); u, twin, chart = s.places(o, V, F, of, size); o.data.uv_layers[0].data.foreach_set('uv', (u*[1, -1]+[0, 1]+twin[:, None, None]*[2, 0]).astype('f4').ravel()); u = u.reshape(-1, 2)     # a twin lies beside the picture while the first is measured and painted
        m = s.measure(o, V, F, far, size, samples); key = np.c_[F.ravel(), np.round(u*65536).astype(int), np.repeat(chart, 3)]; _, at, new = np.unique(key, axis=0, return_index=True, return_inverse=True); f = new.reshape(-1, 3); W = F.ravel()[at]; N = normals(V, F)[W]
        np.savez_compressed(f'{out}/bare.npz', V=V[W], N=N, U=u[at], F=f, of=of, twin=np.repeat(twin, 3)[at], **s.levels(W, np.repeat(chart, 3)[at], N)); np.savez_compressed(f'{out}/bake.npz', **m)
        H = [p['hi'] for p in P]; k = np.cumsum([0]+[len(h[0]) for h in H]); np.savez(f'{out}/fine.npz', V=np.concatenate([h[0] for h in H]).astype('f4'), F=np.concatenate([h[1]+n for h, n in zip(H, k)]).astype('i4'))
        json.dump([{'name': p['name'], 'stuff': p['stuff'], 'bone': p['bone'], 'tris': len(p['lo'][1])} for p in P], open(f'{out}/pieces.json', 'w')); say(f'{len(F)} triangles, {len(P)} pieces, {time.time()-s.t:.1f} s')
    def places(s, o, V, F, of, size):
        """-> a place on the picture for every corner, which triangles only borrow the place of their twin, and the chart of each"""
        try: import xatlas; import atlas
        except ImportError: say('! no xatlas: Blender lays out the picture, which fills it less'); return s.places_plain(o, F, of, size)
        from mathutils.bvhtree import BVHTree; tree = BVHTree.FromPolygons(V.tolist(), F.tolist()); hit = lambda p, d: tree.ray_cast(p, d)[0] is not None; U = np.zeros((len(F), 3, 2)); chart = np.zeros(len(F), int); twin = np.zeros(len(F), bool); first, n = {}, 0
        for i, p in enumerate(s.P):
            k = of == i; v, f = p['lo']
            if p['same'] in first and p['same'] is not None: twin[k] = True; assert k.sum() == (of == first[p['same']]).sum(), f"{p['name']} is not made like its twin"; continue
            first[p['same']] = i; u, c = atlas.charts(v, f) if p['uv'] is None else (arr(p['uv']), None)
            if c is None: a = np.unique(np.c_[f.ravel(), np.round(u.reshape(-1, 2)*1e6).astype(np.int64)], axis=0, return_inverse=True)[1].reshape(-1, 3); c = atlas.loose(a, a.max()+1)
            e = atlas.seen(v, f, hit); w = np.linalg.norm(np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]), axis=1)+1e-12; e = np.bincount(c, e*w)/np.bincount(c, w); U[k] = u*(p['dense']*(.24+.76*step(0, .45, e)))[c][:, None, None]; chart[k] = c+n; n += c.max()+1
        U[~twin], full = atlas.lay(U[~twin], chart[~twin], size)
        for i, p in enumerate(s.P):
            k = of == i
            if twin[k].any(): j = first[p['same']]; g = of == j; U[k] = U[g][:, ::-1] if p['flip'] != s.P[j]['flip'] else U[g]; chart[k] = chart[g]+n*(i+1)
        say(f'places on the picture: {n} charts, {full:.2f} of it used, {time.time()-s.t:.1f} s'); return U, twin, chart
    def places_plain(s, o, F, of, size):
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(62), island_margin=.002, area_weight=.4); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        u = np.empty(len(F)*6, 'f4'); o.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2)*np.array([p['dense'] for p in s.P])[of][:, None, None]; o.data.uv_layers[0].data.foreach_set('uv', u.astype('f4').ravel())
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=3/size); bpy.ops.object.mode_set(mode='OBJECT'); u = np.empty(len(F)*6, 'f4'); o.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2)*[1, -1]+[0, 1]; say('places on the picture', round(time.time()-s.t, 1), 's'); return u, np.zeros(len(F), bool), np.zeros(len(F), int)
    def levels(s, W, chart, N):
        """What the pieces said about their middle and far level, in the points of the finished body. own1, own2: the pieces that did."""
        out, n = {}, 0; at = {}; [at.setdefault(w, []).append(i) for i, w in enumerate(W)]; T, own = {1: [], 2: []}, {1: [], 2: []}
        for i, p in enumerate(s.P):
            for l, q in ((1, p['middle']), (2, p['far'])):
                if q is None: continue
                own[l].append(i)
                for t in np.asarray(q, int).reshape(-1, 3)+n:
                    c = [set(chart[at[w]]) for w in t if w in at]; both_ = set.intersection(*c) if len(c) == 3 else set(); assert len(c) == 3, p['name']; T[l].append([next((j for j in at[w] if chart[j] in both_ and chart[j] == min(both_)), at[w][0]) for w in t])
            n += len(p['lo'][0])
        for l in T: out[f'level{l}'] = np.array(T[l], int).reshape(-1, 3); out[f'own{l}'] = np.array(own[l], int)
        return out
    def measure(s, o, V, F, far, S, spp):
        """-> maps, first row = v 0: hx hy hz the direction of the fine skin; pit its little hollows; crest its edges (.5 flat); near wide thin sky as in paint_forge/bake.py"""
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.use_denoising = False; cy.diffuse_bounces = 1; cy.max_bounces = 2; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; bk = sc.render.bake; bk.margin = 0; bk.use_clear = True; me = o.data
        def run(build, spp, fine=None, kind='EMIT'):
            cy.samples = spp; mats = []
            for q in (o, fine) if fine else (o,):
                m = bpy.data.materials.new('m'); t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(build(t), e.inputs[0]); q.data.materials.clear(); q.data.materials.append(m); mats.append(t)
            t = mats[0]; im = bpy.data.images.new('i', S, S, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; x = t.nodes.new('ShaderNodeTexImage'); x.image = im; t.nodes.active = x; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            if fine: fine.select_set(True); bk.use_selected_to_active = True; bk.cage_extrusion = .012; bk.max_ray_distance = .03
            else: bk.use_selected_to_active = False
            bpy.ops.object.bake(type='EMIT') if kind == 'EMIT' else bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); a = np.empty(S*S*4, 'f4'); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(S, S, 4)[::-1].copy()
        def emit(t, *x): c = t.nodes.new('ShaderNodeCombineColor'); e = t.nodes.new('ShaderNodeEmission'); [t.links.new(q, c.inputs[i]) for i, q in enumerate(x)]; t.links.new(c.outputs[0], e.inputs[0]); return e.outputs[0]
        def ao(t, d, inside=False): n = t.nodes.new('ShaderNodeAmbientOcclusion'); n.inputs['Distance'].default_value = d; n.inside = inside; n.samples = 8; return n.outputs['AO']
        def direction(t): g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); e = t.nodes.new('ShaderNodeEmission'); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0]); return e.outputs[0]
        def small(t): g = t.nodes.new('ShaderNodeNewGeometry'); return emit(t, ao(t, .014), g.outputs['Pointiness'])
        k = np.cumsum([0]+[len(p['hi'][0]) for p in s.P]); move = lambda W, i: W+arr([SPACE, 0, 0])*i[:, None]; HV = np.concatenate([p['hi'][0] for p in s.P]); HF = np.concatenate([p['hi'][1]+n for p, n in zip(s.P, k)]); hi = mesh('fine', move(HV, np.repeat(np.arange(len(s.P)), np.diff(k))), HF)
        me.vertices.foreach_set('co', move(V, far).astype('f4').ravel()); me.update(); a = run(direction, 4, hi); b = run(small, max(4, spp//2), hi); drop(hi); me.vertices.foreach_set('co', V.astype('f4').ravel()); me.update(); say('fine skin measured', round(time.time()-s.t, 1), 's')
        c = run(lambda t: emit(t, ao(t, .5), ao(t, .04), ao(t, .12, True)), spp); w = bpy.data.worlds.new('w'); sc.world = w; t = w.node_tree or (setattr(w, 'use_nodes', True) or w.node_tree); bg = next((n for n in t.nodes if n.type == 'BACKGROUND'), None) or t.nodes.new('ShaderNodeBackground')
        x = t.nodes.new('ShaderNodeTexCoord'); y = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = -1; r.inputs[2].default_value = 1; r.inputs[3].default_value = .12; r.inputs[4].default_value = 1.6; t.links.new(x.outputs['Generated'], y.inputs[0]); t.links.new(y.outputs['Y'], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs['Color'])
        def grey(t): d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.6, .6, .6, 1); return d.outputs[0]
        d = run(grey, spp, None, 'DIFFUSE'); say('light and shadow measured', round(time.time()-s.t, 1), 's'); H = a[..., :3]*2-1; miss = (np.abs(a[..., :3]).sum(-1) < 1e-3); H[miss] = 0; pit = np.where(miss, 1, b[..., 0]); crest = np.where(miss, .5, b[..., 1]); say(f'rays that found no fine skin: {(miss & (c[..., 0] > 0)).sum()/max(1, (c[..., 0] > 0).sum()):.3f}')
        g = lambda x: x.astype('f2'); return dict(hx=g(H[..., 0]), hy=g(H[..., 1]), hz=g(H[..., 2]), pit=g(pit), crest=g(crest), wide=g(c[..., 0]), near=g(c[..., 1]), thin=1-g(c[..., 2]), sky=g(d[..., :3].mean(-1)))
def piece(part, at=None, to=None, k=1., spin=0, right=False):
    """-> V, F, rim of a library piece, placed. Without `at` it stands where it stood on its source. Use it with skin_of() to melt it into clay."""
    import forge_parts as L; d = os.environ.get('FORGE_PARTS'); assert d, 'set FORGE_PARTS to the folder of the parts library'; p = L.load(part, d); q = L.put(p, p['at'] if at is None else at, to, k if np.ndim(k) == 0 else arr(k), spin, right); return q['V'], q['F'], q['rim']
