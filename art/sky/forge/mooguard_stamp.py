"""THE MARK ON THE CLEAVER, put on the finished packs without building the creature again (the numbers are those of mooguard.py, where the same sign is
in the recipe): the old square stamp goes under blade from a little higher up, and a pair of horns on a small head comes there. Needs numpy and pillow.
  python3 art/sky/forge/mooguard_stamp.py            both packs in web/sky/assets/beasts; run it once
"""
import gzip, io, json, os, struct, sys, numpy as np
from PIL import Image
ROOT = os.path.abspath(f'{os.path.dirname(os.path.abspath(__file__))}/../../..'); unit = lambda v: v/np.linalg.norm(v); arr = np.array
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
UP = unit(arr([-.075, 1, -.035])); OUT = arr([-.86, 0, .50]); OUT = unit(OUT-UP*(OUT @ UP)); FLAT = np.cross(OUT, UP); BASE, OLD, WIDE, AT, BIG = .485, (.045, .075), .036, (.058, .150), 2.15 # where the old stamp was; where the horns come, and how large: the blade has only some dozens of points of the picture, a small sign is a smear
def horns(a, b):
    """1 on the sign, 0 beside it: a pair of horns that open upward, thin at the tips, and the head between them."""
    x, y = (a-AT[0])/BIG, (b-AT[1])/BIG; big, hole = np.hypot(x, y-.006)-.0290, .0235-np.hypot(x, y-.0165); arc = np.maximum(np.maximum(big, hole), y-.024); head = np.maximum(np.abs(x)*1.0+np.maximum(-y-.012, 0)*.42-.0085, np.maximum(y+.004, -y-.033)); return ss(.0012, -.0008, np.minimum(arc, head))
def main():
    for name in ('mooguard', 'mooguard_light'):
        file = f'{ROOT}/web/sky/assets/beasts/{name}.pack'; b = gzip.decompress(open(file, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; words = json.loads(b[8:8+n]); f = [g for g in words['forms'] if g]; assert len(f) == 1; f = f[0]; N = f['points']; at = 8+n
        def small(n): nonlocal at; v = np.cumsum(np.frombuffer(b, np.uint8, n, at), dtype=np.int64) & 255; at += n; return v
        def large(n): nonlocal at; lo, hi = np.frombuffer(b, np.uint8, n, at), np.frombuffer(b, np.uint8, n, at+n); at += 2*n; return np.cumsum(lo.astype(np.int64)+(hi.astype(np.int64) << 8)) & 65535
        P = np.stack([f['low'][a]+large(N)*f['step'] for a in range(3)], 1); small(N); small(N); uv = np.stack([large(N)*16+8 for _ in range(2)], 1)/65535
        for _ in range(2+3+2): small(N)
        F = large(f['index']).reshape(-1, 3); r = f['ranges'][0]; F = F[r[0]//3:(r[0]+r[1])//3]; web = b[at:at+f['picture']]; im = Image.open(io.BytesIO(web)); pic = np.asarray(im).astype(float); H, W = pic.shape[:2]
        club = arr([q[2:5] for q in f['bones'] if q[0] == 'x_club'][0]); k = club[1]/.508; q = (P-club)/k-UP*BASE; A, B, C = q @ OUT, q @ UP, q @ FLAT
        on = (np.abs(C) < .02) & (A > -.05) & (A < .24) & (B > -.03) & (B < .345); T = F[on[F].all(1)]; print(name, im.mode, im.size, len(T), 'triangles of the blade'); place = np.full((H, W, 3), np.nan)
        for t in T:
            p = uv[t]*[W, H]-.5; lo, hi = np.floor(p.min(0)-1).astype(int), np.ceil(p.max(0)+1).astype(int); x, y = np.meshgrid(np.arange(max(lo[0], 0), min(hi[0], W-1)+1), np.arange(max(lo[1], 0), min(hi[1], H-1)+1)); M = np.c_[p, np.ones(3)]
            if abs(np.linalg.det(M)) < 1e-6: continue
            w = np.c_[x.ravel(), y.ravel(), np.ones(x.size)] @ np.linalg.inv(M); s = np.sqrt(abs(np.linalg.det(M))); ok = (w > -1.2/s).all(1); v = w[ok] @ np.c_[A[t], B[t], np.full(3, np.sign(np.cross(P[t[1]]-P[t[0]], P[t[2]]-P[t[0]]) @ FLAT))]; place[y.ravel()[ok], x.ravel()[ok]] = v
        yy, xx = np.where(np.isfinite(place[..., 0])); v = place[yy, xx]; near = np.maximum(np.abs(v[:, 0]-OLD[0]), np.abs(v[:, 1]-OLD[1])) < WIDE; new = pic.copy()
        for side in (-1, 1):
            i = np.where(near & (v[:, 2] == side))[0]; j = np.where(~near & (v[:, 2] == side) & (v[:, 0] < .10))[0]
            if not len(i): continue
            for g in i: d = np.hypot(v[j, 0]-v[g, 0], v[j, 1]-(v[g, 1]+.085)); new[yy[g], xx[g], :3] = pic[yy[j[d.argmin()]], xx[j[d.argmin()]], :3]
        h = horns(v[:, 0], v[:, 1])[:, None]*.88; new[yy, xx, :3] = new[yy, xx, :3]*(1-h)+arr([0xcf, 0x9a, 0x3a])*h; out = io.BytesIO(); Image.fromarray(np.clip(new+.5, 0, 255).astype(np.uint8), im.mode).save(out, 'WEBP', quality=84 if W > 700 else 88, method=6); web2 = out.getvalue(); f['picture'] = len(web2)
        js = json.dumps(words, separators=(',', ':')).encode(); raw = b[:4]+struct.pack('<I', len(js))+js+b[8+n:at]+web2+b[at+len(web):]; z = gzip.compress(raw, 9, mtime=0); print('picture', len(web), '->', len(web2), 'pack', os.path.getsize(file), '->', len(z)); open(file, 'wb').write(z)
        if len(sys.argv) > 1: Image.fromarray(np.clip(new, 0, 255).astype(np.uint8), im.mode).convert('RGB').save(f'{sys.argv[1]}/{name}.png'); Image.fromarray(pic.astype(np.uint8), im.mode).convert('RGB').save(f'{sys.argv[1]}/{name}_was.png'); np.save(f'{sys.argv[1]}/{name}.npy', place)
if __name__ == '__main__': main()
