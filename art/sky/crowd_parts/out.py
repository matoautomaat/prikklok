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
        q['hair'] = np.r_[np.zeros(len(q['V']), bool), np.ones(len(v), bool)]; n = len(q['V']); q['F'] = np.r_[q['F'], h['F'] + n]; q['V'] = np.r_[q['V'], v]; q['U'] = np.r_[q['U'] * A(384, 256) / A(680, 256) + A(296 / 680, 0), h['U'] * A(296 / 680, 1)]; q['W'] = np.r_[q['W'], w / np.maximum(w.sum(1, keepdims=True), 1e-9)]; q['M'] = np.r_[q['M'], h['C'][:, 3]]; q['tint'] = np.r_[np.ones((n, 3)), h['C'][:, :3]]; q['nb'] = n; q['hN'] = h.get('N')
    else: q['U'] = q['U'] * A(384, 256) / A(680, 256) + A(296 / 680, 0); q['tint'] = np.ones_like(q['V']); q['nb'] = len(q['V']); q['hN'] = None
    return q
def normals(V, F):
    """smooth, also over the seam where a picture begins and ends"""
    key = np.unique(np.round(V * 20000).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.zeros((key.max() + 1, 3)); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, key[F[:, i]], c)
    return unit(n)[key]
def finish(q):
    """normals and shade: how much of the sky every point sees"""
    from kit import Tree, f4, i4
    q['N'] = normals(q['V'], q['F'])
    if q['hN'] is not None: q['N'][q['nb']:] = q['hN']
    t = Tree(f4(q['V']), i4(q['F'])); o = np.nan_to_num(t.open(f4(q['V']), f4(q['N']), 40, .20, .004), nan=1.); o = np.clip(.46 + .62 * o, 0, 1); face = q['W'][:, 16:21].sum(1) > .5; o[face] = 1; head = (q['W'][:, IX['head']] > .5) & (q['M'] < .7); o[head] = np.maximum(o[head], .84); q['C'] = np.c_[q['tint'] * o[:, None] * np.stack([.6 + .4 * o, o * 0 + .5 + .5 * o, .5 + .5 * o], -1), q['M']]; return q
def cell(q, w=680, h=256):
    """the picture of this person, 680 x 256, as numbers 0..1"""
    from PIL import Image
    s = q['paint']; o = np.ones((h, w, 3)) * .6; b = Image.fromarray((np.clip(s.c, 0, 1) * 255 + .5).astype('u1')).resize((384, 256), Image.LANCZOS); o[:, 296:] = np.asarray(b) / 255
    if heads: o[:, :296] = np.asarray(heads.paint(s.id, 592, 512).convert('RGB').resize((296, 256), Image.LANCZOS)) / 255
    return o
