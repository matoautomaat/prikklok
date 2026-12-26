"""FORGE, into the game: the painted body goes through ../beasts/kit.py (bones, weights, three levels of detail, the .pack of web/sky/echo/beasts.js).
kit.py is not changed: only its colour cleaning is left out, for that was made to repair pictures of the generator."""
import os, sys, io, shutil, json, numpy as np
from scipy.spatial import cKDTree as Tree
def pack(work, out, id, P, light=False):
    """P = the PACK of the recipe: tall (metres), bones (text), near middle far (triangles), size quality (picture), and whatever kit.form() takes.
    light: also <id>_light.pack: the crowd size, a small picture; P['small'] = what is different there (more triangles, say). out: a folder that gets web/sky/assets/beasts/<id>.pack in it"""
    raw = f'{work}/raw'; os.makedirs(raw, exist_ok=True); shutil.copy(f'{work}/body.glb', f'{raw}/{id}_b.glb'); os.environ['EI_RAW'], os.environ['EI_OUT'] = raw, work; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'beasts')); import kit
    from PIL import Image; kit.RAW, kit.OUT, kit.ROOT = raw, work, out; pic = Image.open(f'{work}/paint.png').convert('RGB')
    def plain(sh, light, vivid, lift, size=512, quality=80, paint=None): im = pic.resize((size, size), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=quality, method=6); return b.getvalue(), im
    kit.clean = plain; z = np.load(f'{work}/bare.npz'); V, F, of = z['V'], z['F'], z['of']; pieces = json.load(open(f'{work}/pieces.json')); own = np.zeros(len(V), int); own[F.ravel()] = np.repeat(of, 3); lo, hi = V.min(0), V.max(0); back = np.array([(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2]); T = Tree(V); at = lambda p: T.query(p)[1]; q = np.load(f'{work}/points.npz')
    P = {'mid': 0, 'soft': 5, 'near': len(F), 'middle': len(F)*45//100, 'far': len(F)*2//10, 'size': 512, 'quality': 82, **P}; stiff = dict(P.pop('stiff', {}) or {}); small = P.pop('small', {}); names = [p['bone'] for p in pieces]
    for b in {n for n in names if n}: stiff[b] = (lambda k: lambda p, c: np.isin(own[at(p)], k))([i for i, n in enumerate(names) if n == b])
    P.update(warp=lambda v: v+back, stiff=stiff, glow=(lambda p, c: q['glow'][at(p)]), shine=(lambda p, c: q['shine'][at(p)])); kit.make(id, None, dict(P))
    if light: kit.make(id+'_light', None, {**P, 'raw': id, 'near': min(1800, P['near']), 'middle': min(1000, P['middle']), 'far': min(800, P['far']), 'size': 256, 'quality': 78, 'loose': .02, **small})
    return f'{out}/web/sky/assets/beasts/{id}.pack'
