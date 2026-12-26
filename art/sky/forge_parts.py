"""THE FORGE - pieces for new figures, cut out of the raw shapes we already have. No outside service is asked for anything.
    FORGE_RAW=<folder with d1.glb ...> FORGE_PARTS=<folder> python3 forge_parts.py        (numpy, scipy, pillow)
The raw shapes and the pieces stay outside the repository. No piece comes from a princess: their designs are not touched.

A piece is <name>.npz: V places, F triangles, N directions, U places on the picture of its source, C a colour for every point,
    rim   the points of the edge that was cut, in order round it (to sew it to something), empty when it has none
    at    where it was on the source (the middle of the cut); V is already counted from there, so (0, 0, 0) is the joint
    axis  which way the piece leaves the joint; size its longest side; src its source. A whole source figure is 1 high.
Pieces are of the figure's own left side (+x), looking at +z. put() places, turns, scales and mirrors one; sew() joins two rims."""
import io, json, os, struct, sys, numpy as np
from PIL import Image
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
RAW, OUT = os.environ.get('FORGE_RAW', ''), os.environ.get('FORGE_PARTS', '')
unit = lambda v: np.asarray(v, float)/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def read(f):
    b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; g = json.loads(b[20:20+n]); B = b[28+n:]; T = {5123: '<u2', 5125: '<u4', 5126: '<f4'}; K = dict(SCALAR=1, VEC2=2, VEC3=3)
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; k = K[a['type']]; return np.frombuffer(B, T[a['componentType']], a['count']*k, v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, k)
    p = g['meshes'][0]['primitives'][0]; v = g['bufferViews'][g['images'][0]['bufferView']]; o = v.get('byteOffset', 0); im = Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB')
    V = acc(p['attributes']['POSITION']).astype(float); V = V-[0, V[:, 1].min(), 0]; V /= V[:, 1].max(); V[:, [0, 2]] -= (V.max(0)+V.min(0))[[0, 2]]/2; U = acc(p['attributes']['TEXCOORD_0']).astype(float)
    a = np.asarray(im.resize((512, 512), Image.BOX), float)/255; i = np.clip((U*512).astype(int), 0, 511); return dict(V=V, F=acc(p['indices']).reshape(-1, 3).astype(int), N=unit(acc(p['attributes']['NORMAL'])), U=U, C=a[i[:, 1], i[:, 0]])
def weld(V): _, i = np.unique(np.round(V*20000).astype(int), axis=0, return_inverse=True); return i.ravel()
def pieces(m): # which loose piece every triangle belongs to
    w = weld(m['V'])[m['F']]; n = w.max()+1; l = cc(sp.coo_matrix((np.ones(2*len(w)), (np.r_[w[:, 0], w[:, 1]], np.r_[w[:, 1], w[:, 2]])), (n, n)), False)[1]; return np.unique(l[w[:, 0]], return_inverse=True)[1].ravel()
def take(m, on):
    F = m['F'][on]; u, i = np.unique(F, return_inverse=True); return {k: (v[u] if k != 'F' else i.reshape(-1, 3)) for k, v in m.items()}
def clip(m, p, n):
    """Keeps what lies on the side of n of the plane through p; a triangle across it is cut exactly there, so the edge is flat."""
    A = np.concatenate([m['V'], m['N'], m['U'], m['C']], 1); d = (m['V']-np.array(p, float)) @ unit(np.array(n, float)); F = m['F']; s = d[F] > 0; c = s.sum(1); out = [F[c == 3]]; new, seen = [], {}
    def mid(a, b):
        k = (a, b) if tuple(m['V'][a]) < tuple(m['V'][b]) else (b, a)                    # by place, not by number: the two sides of a seam get the very same point
        if k not in seen: t = d[k[0]]/(d[k[0]]-d[k[1]]); seen[k] = len(A)+len(new); new.append(A[k[0]]*(1-t)+A[k[1]]*t)
        return seen[k]
    for f, q in zip(F[(c == 1) | (c == 2)], s[(c == 1) | (c == 2)]):
        i = int(np.argmax(q)) if q.sum() == 1 else int(np.argmin(q)); a, b, e = f[i], f[(i+1) % 3], f[(i+2) % 3]
        out.append([[a, mid(a, b), mid(a, e)]] if q.sum() == 1 else [[mid(a, b), b, e], [mid(a, b), e, mid(a, e)]])
    A = np.concatenate([A, new]) if new else A; F = np.concatenate([np.array(o, int).reshape(-1, 3) for o in out]); m = dict(V=A[:, :3], N=unit(A[:, 3:6]), U=A[:, 6:8], C=A[:, 8:11], F=F); return take(m, np.ones(len(F), bool)) if len(F) else m
def without(m, planes):
    """Takes away what lies inside all these planes at once (one hand, a head), with flat edges; the rest stays whole."""
    out, rest = [], m
    for p, n in planes: out.append(clip(rest, p, -np.array(n, float))); rest = clip(rest, p, n)
    return join(*[o for o in out if len(o['F'])])
def join(*ms):
    n = np.cumsum([0]+[len(m['V']) for m in ms]); return dict({k: np.concatenate([m[k] for m in ms]) for k in 'VNUC'}, F=np.concatenate([m['F']+i for m, i in zip(ms, n)]))
def rims(m):
    """The open edges, each as points in order, the longest first."""
    w = weld(m['V']); F = w[m['F']]; E = np.r_[F[:, :2], F[:, 1:], F[:, [2, 0]]]; P = np.r_[m['F'][:, :2], m['F'][:, 1:], m['F'][:, [2, 0]]]; ok = E[:, 0] != E[:, 1]; E, P = E[ok], P[ok]
    go, got, net, of = {}, [], {}, {}
    for (a, b), p in zip(E.tolist(), P[:, 0].tolist()): k = (min(a, b), max(a, b)); net[k] = net.get(k, 0)+(1 if a < b else -1); of[a] = p
    for (a, b), n in net.items(): # what is left when every edge is taken once each way: as many lines come into a point as leave it, so all of them close
        if n < 0: a, b = b, a
        for _ in range(abs(n)): go.setdefault(a, []).append((b, of[a]))
    while go: # where two edges touch in one point the walk closes the small loop first; a walk that never closes is no rim
        a = next(iter(go)); way, pts = [a], []
        while a in go:
            b, p = go[a].pop(); go[a] or go.pop(a); pts.append(p)
            if b in way: k = way.index(b); got.append(np.array(pts[k:])); way, pts = way[:k+1], pts[:k]
            else: way.append(b)
            a = b
    got = [l for l in got if len(l) > 5]
    long = lambda l: np.linalg.norm(np.diff(m['V'][np.r_[l, l[:1]]], axis=0), axis=1).sum(); return sorted(got, key=long, reverse=True)
def grow(m, by): # the biggest loose piece that is left, or every piece whose box passes
    l = pieces(m); n = l.max()+1
    if by == 'all': return m
    if by == 'main': return take(m, l == np.bincount(l).argmax())
    P = m['V'][m['F']].reshape(len(l), -1, 3); return take(m, np.isin(l, [i for i in range(n) if by(P[l == i].min((0, 1)), P[l == i].max((0, 1)), int((l == i).sum()))]))
arm = lambda x, y, a=.92, b=.3: ((x, y, 0), (a, b, 0)); below = lambda y: ((0, y, 0), (0, -1, 0)); above = lambda y: ((0, y, 0), (0, 1, 0)); left = lambda x: ((x, 0, 0), (1, 0, 0)); right = lambda x: ((x, 0, 0), (-1, 0, 0)); front = lambda z: ((0, 0, z), (0, 0, 1)); back = lambda z: ((0, 0, z), (0, 0, -1))
flip = lambda pl: (pl[0], tuple(-np.array(pl[1], float))); thigh = lambda y: ((0, y, 0), (.6, -.8, 0)); near = lambda c, r=.03, n=0: (lambda lo, hi, k: k >= n and np.abs((lo+hi)/2-np.array(c)).max() < r)
box = lambda lo, hi, n=12: (lambda a, b, k: k >= n and (a >= np.array(lo)-.012).all() and (b <= np.array(hi)+.012).all())
# name: (group, source, first the loose piece(s), planes, then the loose piece(s), what it is and what it is good for)
PARTS = dict(
    body_athlete=('body', 'm2', 'main', [below(.838)], 'main', 'broad human in shorts, no head: every human or armoured man'),
    body_gaunt=('body', 'd2', 'main', [below(.735)], 'main', 'thin long body, bare feet, no head: spirits, undead, mages (dress it)'),
    body_brute=('body', 'd3', 'main', [flip(((0, .86, -.02), (0, .35, 1)))], 'main', 'giant with belly and belt plate, no head'),
    body_fiend=('body', 'd1', 'main', [flip(((0, .80, .10), (0, 0, 1)))], 'main', 'bent beast man on toes, no head (dress it)'),
    body_ox=('body', 'n5', 'main', [flip(((0, .84, .0), (0, .55, 1)))], 'main', 'heavy fighter with rib cage, loincloth and hooves, no head'),
    body_hound=('body', 'n7', 'main', [flip(((0, .70, .33), (0, .9, 1)))], 'main', 'jumping four-legged beast with a coat of flakes, no head'),
    torso_armour=('body', 'd4', 'main', [right(.115), left(-.115), below(.83)], 'main', 'chest and belly plates in one skin'),
    arm_athlete=('limb', 'm2', 'main', [left(.10)], 'main', 'relaxed human arm with an open hand'),
    arm_gaunt=('limb', 'd2', 'main', [arm(.10, .69), below(.76)], 'main', 'thin arm with long claws'),
    arm_brute=('limb', 'd3', 'main', [arm(.175, .74)], 'main', 'thick arm with a wrapped wrist'),
    arm_fiend=('limb', 'd1', 'main', [arm(.155, .72)], 'main', 'long arm, elbow spur, claw hand'),
    arm_ox=('limb', 'n5', 'main', [arm(.175, .70)], 'main', 'thick arm with a bracer and a fist'),
    leg_athlete=('limb', 'm2', 'main', [left(0), below(.34)], 'main', 'bare leg from above the knee'),
    leg_gaunt=('limb', 'd2', 'main', [thigh(.47), left(.0), flip(arm(.10, .69))], 'main', 'thin leg, bare foot'),
    leg_brute=('limb', 'd3', 'main', [left(0), below(.29)], 'main', 'short thick leg, bare foot'),
    leg_fiend=('limb', 'd1', 'main', [thigh(.42), left(0), flip(arm(.155, .72))], 'main', 'leg that stands on its toes'),
    leg_hoof=('limb', 'n5', 'main', [left(0), below(.24)], 'main', 'shin and hoof with a fringe'),
    leg_armour=('limb', 'd4', box((.04, 0, -.08), (.20, .42, .12), 60), [], 'all', 'knee, greave and pointed sabaton'),
    leg_hound=('limb', 'n7', 'main', [left(.03), below(.36), ((0, .30, -.22), (0, -1.6, 1))], 'main', 'hind leg of a hound'),
    foreleg_hound=('limb', 'n7', 'main', [arm(.15, .66)], 'main', 'front leg of a hound with a flaked elbow'),
    hand_open=('hand', 'm2', 'main', [left(.105), below(.50)], 'main', 'human hand, relaxed'),
    hand_claw=('hand', 'd1', 'main', [left(.23), below(.42), above(.13)], 'main', 'big claw hand, fingers spread'),
    hand_thin=('hand', 'd2', 'main', [left(.262), below(.62)], 'main', 'thin hand with long nails'),
    hand_brute=('hand', 'd3', 'main', [left(.25), below(.437)], 'main', 'heavy hand, half open: holds a club'),
    hand_fist=('hand', 'n5', 'main', [left(.205), below(.43), above(.27)], 'main', 'closed fist: holds a weapon'),
    hand_reach=('hand', 'd4', 'main', [left(.305)], 'main', 'open hand, palm up: casts a spell'),
    foot_bare=('foot', 'm2', 'main', [left(0), below(.085)], 'main', 'human foot with toes'),
    foot_claw=('foot', 'd1', 'main', [left(0), below(.13)], 'main', 'clawed foot'),
    foot_brute=('foot', 'd3', 'main', [left(0), below(.095)], 'main', 'broad foot'),
    foot_hoof=('foot', 'n5', 'main', [left(0), below(.115)], 'main', 'split hoof'),
    foot_paw=('foot', 'n7', 'main', [left(0), below(.12)], 'main', 'paw with claws'),
    horn_up=('horn', 'd1', 'main', [left(.068), above(.875), front(.12)], 'main', 'short horn, up and in'),
    horn_bull=('horn', 'n5', 'main', [left(.088), above(.845)], 'main', 'wide bull horn'),
    horn_ram=('horn', 'd5', 'main', [above(.735), left(.045), front(.10)], 'main', 'curled horn'),
    horn_swept=('horn', 'n7', 'main', [left(.072), above(.825), front(.225)], 'main', 'horn swept backwards'),
    antler_wyrm=('horn', 'n8', 'main', [left(.11), above(.745), lambda m: m['C'][m['F']].mean((1, 2)) > .36], 'main', 'thick antler, five points'),
    antler_root=('horn', 'd2', 'main', [left(.055), above(.785)], 'main', 'antler like roots, many ends'),
    crown_candles=('horn', 'd4', 'main', [above(.872)], 'all', 'crown of candles with two horns'),
    crown_mask=('horn', 'n6', near((-.025, .88, .195), .04, 300), [], 'all', 'pale mask with long bone spikes'),
    pauldron_round=('plate', 'd3', box((.09, .66, -.26), (.32, .91, .04), 100), [], 'all', 'smooth two-layer shoulder plate with a thick edge'),
    pauldron_spike=('plate', 'd4', box((.04, .71, -.11), (.23, .90, .09), 300), [], 'all', 'pointed shoulder plate in layers'),
    bracer_plate=('plate', 'd3', box((.28, .42, -.17), (.43, .68, .08), 200), [], 'all', 'big forearm plate'),
    gauntlet=('plate', 'd4', box((.05, .45, -.09), (.37, .713, .04), 300), [], 'all', 'lower armoured arm: sleeve, spiked bracer, hand'),
    greave_plate=('plate', 'd3', box((.11, .08, -.13), (.24, .23, -.02), 60), [], 'all', 'shin plate'),
    hip_plates=('plate', 'd4', box((.04, .38, -.07), (.19, .60, .11), 300), [], 'all', 'pointed plates that hang from the belt'),
    apron_plate=('plate', 'd3', box((-.11, .27, .02), (.11, .50, .06), 80), [], 'all', 'front plate from the belt'),
    bell=('thing', 'd3', box((-.10, .57, .07), (.10, .80, .28), 60), [], 'all', 'cracked bronze bell with its clapper'),
    chain=('thing', 'd3', box((.14, .36, -.03), (.21, .56, .06), 12), [], 'all', 'loose links of chain'),
    lantern=('thing', 'd2', box((-.035, .51, .05), (.035, .63, .13), 12), [], 'all', 'lantern with a cage'),
    ropes_ox=('thing', 'n5', box((-.20, .24, -.20), (.20, .47, .12), 100), [], 'all', 'belt of rope, rings and chain'),
    skirt_torn=('cloth', 'd4', box((-.27, .06, -.15), (.27, .60, .10), 1000), [], 'all', 'skirt open at the front, torn hem, one sheet (draw both sides)'),
    tabard_torn=('cloth', 'd4', near((0, .335, .095), .04, 250), [], 'all', 'narrow torn front cloth'),
    robe_torn=('cloth', 'd2', near((0, .31, -.045), .04, 500), [], 'all', 'closed robe from the waist, torn hem, one sheet'),
    sleeve_torn=('cloth', 'd2', near((.175, .495, .005), .04, 300), [], 'all', 'wide torn sleeve, one sheet'),
    kilt_strips=('cloth', 'd1', lambda lo, hi, k: k < 5000 and hi[1] < .6, [], 'all', 'belt of three ropes with torn strips in layers'),
    ribbon_long=('cloth', 'n6', near((-.255, .37, .135), .03, 200), [], 'all', 'long ribbon that turns over'),
    wing=('wing', 'd5', lambda lo, hi, k: k > 1500 and lo[0] > .05, [], 'all', 'torn wing with five fingers'),
    tail_club=('wing', 'd5', 'main', [back(-.115), below(.42)], 'main', 'tail with plates and a spiked end'),
    blade_arm=('wing', 'n6', near((.25, .67, .305), .03, 300), [], 'all', 'long hooked blade'),
    insect_leg=('wing', 'n6', near((.23, .07, .195), .03, 150), [], 'all', 'jointed pointed leg'),
    coat_flakes=('fur', 'n7', 'main', [above(.77), back(.14)], 'main', 'back with flakes that lie over each other'),
    mane_curls=('fur', 'n8', 'main', [back(-.13), above(.24)], 'main', 'mane of thick curls'),
    beard_maw=('fur', 'n8', 'main', [front(.10), below(.60), above(.26)], 'main', 'open mouth with teeth, tongue and beard'),
    ribs=('fur', 'n5', 'main', [above(.51), below(.685), right(.125), left(-.125), front(-.01)], 'main', 'open rib cage'),
)
def cut(name, src):
    g, s, first, planes, last, note = PARTS[name]; m = grow(src, first)
    for q in planes: m = take(m, q(m)) if callable(q) else clip(m, *q)
    m = grow(m, last); r = rims(m) if planes else []; V = m['V']; flat = [(np.array(q[0], float), unit(np.array(q[1], float))) for q in planes if not callable(q)]
    r.sort(key=lambda l: -sum(np.linalg.norm(np.diff(V[np.r_[l, l[:1]]], axis=0), axis=1)*(np.min([np.abs((V[l]-p) @ n) for p, n in flat], 0) < 1e-4))) # the edge that lies on the cut, not the hem of a cloth
    lo, hi = V.min(0), V.max(0); rim = r[0] if r else np.zeros(0, int); at = V[rim].mean(0) if r else np.array([(lo+hi)[0]/2, hi[1], (lo+hi)[2]/2]); a = V.mean(0)-at
    return dict(m, V=V-at, rim=rim, at=at, axis=unit(a), size=float((hi-lo).max()), box=hi-lo, src=s, group=g, note=note, open=len(r))
def load(name, folder=OUT): z = np.load(f'{folder}/{name}.npz'); return {k: z[k] for k in z.files}
def turn(a, b, spin=0):
    """The rotation that brings direction a to b, then spins (degrees) round b."""
    a, b = unit(a), unit(b); v, c = np.cross(a, b), a @ b; X = lambda v: np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); R = np.eye(3)+X(v)+X(v) @ X(v)/(1+c) if c > -.9999 else 2*np.outer(q := unit(np.cross(a, [1, 0, .01])), q)-np.eye(3); t = np.radians(spin); K = X(b); return (np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K @ K) @ R
def put(p, at=(0, 0, 0), to=None, k=1, spin=0, right=False):
    """A copy with its joint at `at`, k times as large (one number or three), pointing to `to`; right=True: the one of the other side."""
    q = dict(p); V, N = p['V']*k, unit(p['N']/k); ax = p['axis']
    if to is not None or spin: R = turn(ax, ax if to is None else to, spin); V, N = V @ R.T, N @ R.T
    if right: V, N = V*[-1, 1, 1], N*[-1, 1, 1]; q['F'] = p['F'][:, ::-1]; q['rim'] = p['rim'][::-1]
    q.update(V=V+np.array(at, float)*([-1, 1, 1] if right else 1), N=N); return q
def sew(a, b, soft=.03):
    """Two pieces with a rim each, laid near each other: b's rim is drawn to a's, softly over `soft`, and a band of triangles closes the gap."""
    A, B = a['V'][a['rim']], b['V'].copy(); r = b['rim'][::-1]; i = int(np.linalg.norm(B[r]-A[0], axis=1).argmin()); r = np.roll(r, -i); ln = lambda P: np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]
    la, lb = ln(A), ln(B[r]); la /= la[-1]; lb /= lb[-1]; Ac = np.r_[A, A[:1]]; goal = np.stack([np.interp(lb[:-1], la, Ac[:, j]) for j in range(3)], 1); step = goal-B[r]; d = np.linalg.norm(B[:, None]-B[r][None], axis=2); j = d.argmin(1); w = np.clip(1-d.min(1)/soft, 0, 1)**2; B = B+step[j]*w[:, None]
    n = len(a['V']); F = []; x = y = 0; na, nb = len(A), len(r)
    while x < na or y < nb:
        if y >= nb or x < na and la[x+1] <= lb[y+1]: F.append([a['rim'][x % na], n+r[y % nb], a['rim'][(x+1) % na]][::-1]); x += 1
        else: F.append([a['rim'][x % na], n+r[y % nb], n+r[(y+1) % nb]][::-1]); y += 1
    V, N = np.r_[a['V'], B], np.r_[a['N'], b['N']]; f = np.r_[a['F'], b['F']+n, np.array(F)]; c = np.cross(V[f[:, 1]]-V[f[:, 0]], V[f[:, 2]]-V[f[:, 0]]); g = weld(V); S = np.zeros((g.max()+1, 3)); [np.add.at(S, g[f[:, j]], c) for j in range(3)]; S = unit(S[g])
    d = np.linalg.norm(V[:, None]-A[None], axis=2).min(1); q = np.where(d < soft)[0]; k = np.linalg.norm(V[q][:, None]-V[q][None], axis=2) < soft/3; k = k & (N[q] @ N[q].T > .3); mix = unit(k @ S[q]); t = np.clip(1.5-d[q]/soft*1.5, 0, 1)[:, None]; N[q] = unit(N[q]*(1-t)+mix*t) # one light over the seam
    return dict(V=V, N=N, U=np.r_[a['U'], b['U']], C=np.r_[a['C'], b['C']], F=np.r_[a['F'], b['F']+n, np.array(F)], rim=np.zeros(0, int))
def glb(parts, dst): # all pieces beside each other, with their colours, to look at in any viewer
    B, g = bytearray(), dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=list(range(len(parts))))], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[dict(doubleSided=True, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.9))])
    def acc(a, ct, ty, tg, **o): g['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes, target=tg)); B.extend(a.tobytes()); g['accessors'].append(dict(bufferView=len(g['bufferViews'])-1, componentType=ct, count=len(a), type=ty, **o)); return len(g['accessors'])-1
    for i, (n, p) in enumerate(parts.items()):
        V = p['V'].astype('<f4'); at = dict(POSITION=acc(V, 5126, 'VEC3', 34962, min=V.min(0).tolist(), max=V.max(0).tolist()), NORMAL=acc(p['N'].astype('<f4'), 5126, 'VEC3', 34962), COLOR_0=acc((p['C']**2.2).astype('<f4'), 5126, 'VEC3', 34962))
        g['meshes'].append(dict(name=n, primitives=[dict(attributes=at, indices=acc(p['F'].astype('<u4').reshape(-1, 1), 5125, 'SCALAR', 34963), material=0)])); g['nodes'].append(dict(name=n, mesh=i, translation=[i % 10*.9, -(i//10)*1.2, 0]))
    g['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(g).encode(); j += b' '*(-len(j) % 4); open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(B))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(B), 0x4E4942)+bytes(B))
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); src, done = {}, {}
    for n in sys.argv[1:] or PARTS:
        s = PARTS[n][1]; src.setdefault(s, None); src[s] = src[s] or read(f'{RAW}/{s}.glb'); p = done[n] = cut(n, src[s]); np.savez_compressed(f'{OUT}/{n}.npz', **{k: v for k, v in p.items() if k != 'open'}); print(f"{n:16}{p['group']:7}{s:4}{len(p['F']):6} tris  {np.round(p['box'], 3)}  rim {len(p['rim'])} of {p['open']}")
    if len(done) == len(PARTS): glb(done, f'{OUT}/parts.glb')
