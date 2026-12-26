"""Tuantuan, the living snowman: from the workshop into the game. First the shape and the paint, then this:
    FORGE_OUT=<work> python art/sky/forge/forge.py snow_pal      (about 200 seconds, `made/snow_pal.py`)
    FORGE_OUT=<work> python art/sky/snow/pal.py                  puts the pack at web/sky/assets/snow_pal.pack and checks it
The workshop lets every bone near it pull the skin; packed snow must not go up with his hat or his arms. So here snow gets its bones by where it is.
He is no creature of the book: nothing of him goes into assets/beasts/, no list knows him."""
import gzip, json, os, struct, sys
import numpy as np
from scipy.spatial import cKDTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); WORK = os.environ.get('FORGE_OUT') or sys.exit('say where the workshop put it: FORGE_OUT=<work>')
DIR = os.path.join(WORK, 'snow_pal'); raw = open(os.path.join(DIR, 'web', 'sky', 'assets', 'beasts', 'snow_pal.pack'), 'rb').read(); b = bytearray(gzip.decompress(raw)); assert b[:4] == b'EIB2'
n = struct.unpack('<I', b[4:8])[0]; form = [f for f in json.loads(bytes(b[8:8+n]))['forms'] if f][0]; at, N = 8+n, form['points']; tris = [r[1]//3 for r in form['ranges']]; by = {q[0]: i for i, q in enumerate(form['bones'])}
large = lambda o: np.cumsum(np.frombuffer(b, 'u1', N, o).astype(int)+(np.frombuffer(b, 'u1', N, o+N).astype(int) << 8)) & 65535
P = np.stack([form['low'][i]+large(at+i*2*N)*form['step'] for i in range(3)], 1); small = lambda o: np.cumsum(np.frombuffer(b, 'u1', N, o).astype(int)) & 255
J = np.stack([small(at+(14+i)*N) for i in range(3)], 1); W = np.stack([small(at+(17+i)*N) for i in range(2)], 1); W = np.c_[255-W.sum(1), W]
bare = np.load(os.path.join(DIR, 'bare.npz')); names = [p['name'] for p in json.load(open(os.path.join(DIR, 'pieces.json')))]; owner = np.zeros(len(bare['V']), int); owner[bare['F'].ravel()] = np.repeat(bare['of'], 3); off, i = cKDTree(bare['V']).query(P); own = owner[i]; assert off.max() < .06, off.max()
ss = lambda a, c, x: (lambda k: k*k*(3-2*k))(np.clip((x-a)/(c-a), 0, 1))
def put(m, parts):                                                                             # parts: three (bone, share)
    w = np.round(np.stack([np.broadcast_to(k, m.sum()) for _, k in parts], 1)*255).astype(int); w[:, 0] = 255-w[:, 1:].sum(1); J[m] = [by[k] for k, _ in parts]; W[m] = w
m = own == names.index('snow'); y = P[m, 1]; low, up = 1-ss(.47, .58, y), ss(.60, .70, y); put(m, [('chest', 1-low-up), ('hips', low), ('head', up)])
for name, s in (('arm', 'l'), ("arm'", 'r')):
    m = own == names.index(name); x = np.abs(P[m, 0]); root, tip = .7*(1-ss(.16, .215, x)), ss(.27, .325, x); put(m, [(f'p{s}1', 1-root-tip), ('chest', root), (f'p{s}2', tip)])
for name in ('cord', 'cord2', 'knot'): m = own == names.index(name); put(m, [('chest', 254/255), ('hips', 1/255), ('head', 0)])   # a mark nobody sees: pal.js knows by it what is his scarf
step = lambda v: np.diff(np.r_[0, v]).astype(int) & 255
for i in range(3): b[at+(14+i)*N:at+(15+i)*N] = step(J[:, i]).astype('u1').tobytes()
for i in range(2): b[at+(17+i)*N:at+(18+i)*N] = step(W[:, i+1]).astype('u1').tobytes()
raw = gzip.compress(bytes(b), 9, mtime=0)
assert len(form['bones']) <= 14 and tris[0] <= 4500 and tris[1] <= 1650 and tris[2] <= 560 and len(raw) <= 150_000, (len(form['bones']), tris, len(raw))
open(os.path.join(ROOT, 'web', 'sky', 'assets', 'snow_pal.pack'), 'wb').write(raw); print('snow_pal.pack', len(raw), 'bytes,', tris, 'triangles,', len(form['bones']), 'bones')
