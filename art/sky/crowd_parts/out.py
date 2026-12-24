"""WOLKENTUIN - puts a guest together: clothes (cloth_who.py) and head (head.py), the shade between them, and the numbers for the pack."""
import os, sys
from body_kit import *
import cloth_who
HERE = os.path.dirname(os.path.abspath(__file__)); heads = None
if os.path.exists(f'{HERE}/head.py'): import head as heads
def person(who, lo=False):
    """-> dict V F U W M C N + rest, eye, mouth. U: 0..1 in the slot of this person (680 x 256)"""
    new, make = cloth_who.ALL[who](); s = new(lo); make(s); q = s.done(); q['paint'] = s
    if heads:
        h = heads.head(who, lo); v = HEADB * A(1, q['ky'], 1) + (h['V'] - HEADB) * q['h']; w = np.zeros((len(v), NB))
        for b, k in h['W'].items(): w[:, IX[b]] += k
        if 'jaw' in IX: j = HD.jaw(h['V'], heads.info(who)['mouth'][1]) * w[:, IX['head']]; w[:, IX['jaw']] = j; w[:, IX['head']] -= j
        q['hair'] = np.r_[np.zeros(len(q['V']), bool), np.ones(len(v), bool)]; n = len(q['V']); q['F'] = np.r_[q['F'], h['F'] + n]; q['V'] = np.r_[q['V'], v]; q['U'] = np.r_[q['U'] * A(384, 256) / A(680, 256) + A(296 / 680, 0), h['U'] * A(296 / 680, 1)]; q['W'] = np.r_[q['W'], w / np.maximum(w.sum(1, keepdims=True), 1e-9)]; q['M'] = np.r_[q['M'], h['C'][:, 3]]; q['tint'] = np.r_[np.ones((n, 3)), h['C'][:, :3]]; q['nb'] = n; q['hN'] = h.get('N')
    else: q['U'] = q['U'] * A(384, 256) / A(680, 256) + A(296 / 680, 0); q['tint'] = np.ones_like(q['V']); q['nb'] = len(q['V']); q['hN'] = None
    return q
def normals(V, F):
    """smooth, also over the seam where a picture begins and ends"""
    key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.zeros((key.max() + 1, 3)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, key[F[:, i]], c)
    return unit(n)[key]
def rot(ax, d): c, s = math.cos(math.radians(d)), math.sin(math.radians(d)); return A(*{'x': ((1, 0, 0), (0, c, -s), (0, s, c)), 'y': ((c, 0, s), (0, 1, 0), (-s, 0, c)), 'z': ((c, -s, 0), (s, c, 0), (0, 0, 1))}[ax]).reshape(3, 3)
SIT = dict(thl=[('x', -88)], thr=[('x', -88)], shl=[('x', 86)], shr=[('x', 86)], ual=[('z', -30), ('x', -20)], uar=[('z', 30), ('x', -35)], fal=[('y', -60), ('z', -20)], far=[('y', 70), ('z', 20)], chest=[('x', 6)])
UP = dict(ual=[('z', 60)], uar=[('z', -10), ('y', 60)], fal=[('z', 40)], far=[('y', 40)], thl=[('x', -26)], thr=[('x', 24)], shr=[('x', 30)], head=[('y', 30)])
REACH = dict(thl=[('x', -88)], thr=[('x', -88)], shl=[('x', 86)], shr=[('x', 86)], ual=[('y', -75), ('z', -15)], uar=[('y', 80), ('z', 10)], fal=[('y', -50)], far=[('y', 75), ('z', -30)], chest=[('y', 14), ('x', 8)], head=[('y', -40), ('x', 10)])
def bend(q, turns):
    """the points in another pose, to see what stays hidden"""
    r = q['rest']; M, T = [], []; o = np.zeros_like(q['V'])
    for i, (n, p, _) in enumerate(bones()):
        L = np.eye(3)
        for a, d in turns.get(n, ()): L = L @ rot(a, d)
        M.append(L if p < 0 else M[p] @ L); T.append(r[i] if p < 0 else T[p] + M[p] @ (r[i] - r[p])); w = q['W'][:, i:i + 1]; o += w * ((q['V'] - r[i]) @ M[i].T + T[i]) if w.max() > 0 else 0
    return o
def trim(q):
    """triangles that nobody can ever see (inside a jacket, under a hood), standing, sitting or with the arms up, are left out"""
    from kit import Tree, f4, i4
    F = q['F']; loose = q['W'][F][:, :, 16:21].sum(2).max(1) > .5; see = loose.copy() # the skin behind eyes and mouth stays: those pieces move and get smaller
    for P in ({}, SIT, UP, REACH): V = bend(q, P); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); n = unit(n); t = Tree(f4(V), i4(F[~loose])); see |= np.max([np.nan_to_num(t.open(f4((V[F] * A(*w)[None, :, None]).sum(1)), f4(n), 64, 1000., .002)) for w in ((1/3, 1/3, 1/3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8))], 0) > .05 # so far away that only rays into the open count
    F = F[see]; keep = np.unique(F); m = np.full(len(q['V']), -1); m[keep] = np.arange(len(keep)); q['F'] = m[F]; q['nb'] = int((keep < q['nb']).sum())
    for k in ('V', 'U', 'W', 'M', 'tint', 'N', 'C'):
        if k in q: q[k] = q[k][keep]
    return q
def finish(q):
    """normals and shade: how much of the sky every point sees"""
    from kit import Tree, f4, i4
    q['N'] = normals(q['V'], q['F'][np.sort(np.unique(np.sort(q['F'], 1), axis=0, return_index=True)[1])]) # what is seen from both sides counts once
    if q['hN'] is not None: q['N'][q['nb']:] = q['hN']
    t = Tree(f4(q['V']), i4(q['F'])); o = np.nan_to_num(t.open(f4(q['V']), f4(q['N']), 40, .20, .004), nan=1.); o = np.clip(.46 + .62 * o, 0, 1); face = q['W'][:, 16:21].sum(1) > .5; o[face] = 1; head = (q['W'][:, IX['head']] > .5) & (q['M'] < .7); o[head] = np.maximum(o[head], .84); q['C'] = np.c_[q['tint'] * o[:, None] * np.stack([.6 + .4 * o, o * 0 + .5 + .5 * o, .5 + .5 * o], -1), q['M']]; return trim(q)
def cell(q, size=None):
    """the picture of this person, 680 x 256 or in another size, as numbers 0..1"""
    from PIL import Image
    s = q['paint']; w, h = size or (680, 256); m = round(296 / 680 * w); o = np.ones((h, w, 3)) * .6; s.relief(); b = Image.fromarray((np.clip(s.c, 0, 1) * 255 + .5).astype('u1')).resize((w - m, h), Image.LANCZOS); o[:, m:] = np.asarray(b) / 255
    if heads: o[:, :m] = np.asarray(heads.paint(s.id, 592, 512).convert('RGB').resize((m, h), Image.LANCZOS)) / 255
    return o
