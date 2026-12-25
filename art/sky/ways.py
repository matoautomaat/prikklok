"""WOLKENTUIN - everybody their own way: how each of the five jumps, slides, rolls, lands and glides. Only the picture; how high and how far is in sim.js, the same for all.

python ways.py [lan bo asami masker] (xin: made, but not used, the owner wants his old moves) [--check] [--list]       writes web/sky/assets/people/<who>_own.pack (then: node art/sky/files.mjs)

The poses stand in people_parts/way_<who>.py, one file per person, in the words of moves.py. A clip has the name of the general one it takes the place of; what is not
there goes the general way (moves.pack). Only jump_l is written: off the other foot moves.js shows it in the mirror. A clip that does not go round lasts as long as the general one.
The file: small whole numbers, from pose to pose only what is added to the change before it; read by readOwn() in web/sky/moves.js."""
import sys, os, json, struct, gzip, importlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, 'people_parts')]
import moves as M
WHO = ['lan', 'bo', 'xin', 'asami', 'masker']; GENERAL = dict(M.CLIPS); AT, HAT = 1500, 2000
CAN = ['jump_l', 'rise', 'apex', 'fall', 'fall_fast', 'flip', 'long', 'spring', 'dive', 'belly', 'slide', 'roll', 'land_soft', 'land_hard', 'glide_open', 'glide', 'skid']

def line(v, out):
    """whole numbers: the first, the first step, then how much every step differs from the one before; in signed pieces of seven bits"""
    d = np.diff(v); e = [int(v[0])] + ([int(d[0])] if len(d) else []) + [int(x) for x in np.diff(d)]
    for x in e:
        x = 2*x if x >= 0 else -2*x-1
        while True:
            b = x & 127; x >>= 7; out.append(b | (128 if x else 0))
            if not x: break
def write(baked, clips, dst):
    B = bytearray(); L = []
    for name, F in baked.items():
        c = clips[name]; L.append([name, c['T'], int(c['loop']), len(F)])
        for b in M.NAMES:
            q = np.round(M.quats(np.array([f[0][b] for f in F]))*AT).astype(int)
            for j in range(4): line(q[:, j], B)
        h = np.round(np.array([f[1] for f in F])*HAT).astype(int)
        for j in range(3): line(h[:, j], B)
    js = json.dumps({'at': AT, 'hat': HAT, 'clips': L}, separators=(',', ':')).encode(); raw = struct.pack('<I', len(js)) + js + bytes(B); g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); return len(raw), len(g)
def make(who, check=False):
    M.CLIPS.clear(); importlib.import_module('way_' + who); C = dict(M.CLIPS)
    for n, c in C.items():
        assert n in CAN, f'{who}: {n} is no movement moves.js asks for'; g = GENERAL[n]; assert c['loop'] == g['loop'], n; assert c['loop'] or abs(c['T']-g['T']) < 1e-6, f'{who}: {n} lasts {c["T"]}, the general one {g["T"]}'
    B = {n: M.bake(c) for n, c in C.items()}
    if check: print('--', who); M.check(B)
    out = os.path.join(HERE, '../../web/sky/assets/people', who + '_own.pack'); print(who, len(B), 'clips', sum(len(f) for f in B.values()), 'poses, bytes %d, packed %d' % write(B, C, out), '' if '--list' not in sys.argv else 'still general: ' + ' '.join(n for n in CAN if n not in B))
if __name__ == '__main__':
    for w in [a for a in sys.argv[1:] if a in WHO] or WHO: make(w, '--check' in sys.argv)
