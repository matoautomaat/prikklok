"""ECHO ISLES - feet that belong to the foot: every point low and in front of an ankle moves with the foot (fl3, fr3, hl3, hr3) and no longer
with the leg above it. A wide webbed foot reaches further from its own bone than from the leg, so the kit gave its outer toe to the leg, and in
every step that toe went through the ground. It changes only who carries those points in web/sky/assets/beasts/<id>.pack; shape and picture stay.
  python3 feet.py kwaki [height .10] [from .03 in front of the ankle]     (metres; only the grown form; again gives the same file)"""
import sys, os, gzip, json, struct, numpy as np
id, high, front = sys.argv[1], *(float(a) for a in (sys.argv[2:4]+['.10', '.03'][len(sys.argv)-2:])); f = f'{os.path.dirname(os.path.abspath(__file__))}/../../../web/sky/assets/beasts/{id}.pack'
raw = bytearray(gzip.decompress(open(f, 'rb').read())); n = struct.unpack('<I', raw[4:8])[0]; forms = json.loads(raw[8:8+n])['forms']; at = 8+n
size = lambda w: w['points']*19+w['index']*2+w['picture']
w = forms[1]; at += size(forms[0]) if forms[0] else 0; N = w['points']
def large(i): b = np.frombuffer(bytes(raw[i:i+2*N]), 'u1').astype(int); return np.cumsum(b[:N]+256*b[N:]) & 65535
def small(i): return np.cumsum(np.frombuffer(bytes(raw[i:i+N]), 'u1').astype(int)) & 255
def put(i, a): raw[i:i+N] = ((a-np.r_[0, a[:-1]]) & 255).astype('u1').tobytes()
P = np.array([large(at+2*N*i) for i in range(3)]).T*w['step']+w['low']; J0 = at+14*N; J = [small(J0+N*i) for i in range(3)]; W = [small(J0+N*(3+i)) for i in range(2)]; names = [b[0] for b in w['bones']]; done = 0
for s, k in ((1, 'fl'), (-1, 'fr'), (1, 'hl'), (-1, 'hr')):
    own = [names.index(f'{k}{i}') for i in (1, 2, 3)]; m = (P[:, 1] < high) & (P[:, 2] > w['bones'][own[2]][4]+front) & (P[:, 0]*s > 0) & np.isin(J[0], own); done += int((m & ((J[0] != own[2]) | (W[0]+W[1] > 0))).sum())
    J[0][m] = own[2]; J[1][m] = J[2][m] = 0; W[0][m] = W[1][m] = 0
for i in range(3): put(J0+N*i, J[i])
for i in range(2): put(J0+N*(3+i), W[i])
open(f, 'wb').write(gzip.compress(bytes(raw), 9, mtime=0)); print(f'{id}: {done} of {N} points now go with the foot, {os.path.getsize(f)} bytes')
