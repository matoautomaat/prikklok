"""WOLKENTUIN - the figures of the new lands (castle, haunted house, fair), for web/sky/echo/folk.js. All of it is made by sums here.

    <python with numpy, scipy, pillow and bpy> folk.py [who,who]     writes web/sky/assets/folk.pack (shapes) and folk.webp, folk_s.webp (the sheet; the small one for phones)
    with names: only these are made again, the others come from the last time (a folder in the temporary place). 'sheet' = the pictures again, 'pack' = only put together
folk_parts/: kit (sums, bones, weights), paint (brush, faces), cells (cloth, steel, paper), body (heads, hair, hands), folks (people), spooks (ghosts, follower, dragon).
The pack: small rows of steps, gzipped (as the crowd's: art/sky/crowd_parts/tight.py on the branch of the restaurant). Every figure twice: full and light (~).
Extras: bones = { human: [[name, parent]], dragon: ... }, folk = { knight: { rig, rest: [[x y z]], ghost } }
Colour of a point: how light it is there; its tone (0..7, / 10); a flag (1 face, .5 light from inside); made of (cloth 1, shine .8, skin .6), for ghosts: how thick."""
import gzip, json, os, struct, subprocess, sys, tempfile
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/folk_parts', HERE]; DST = os.environ.get('FOLK_OUT', os.path.join(HERE, '..', '..', 'web', 'sky', 'assets')); KEEP = os.path.join(tempfile.gettempdir(), 'folk_kit'); os.makedirs(KEEP, exist_ok=True)
import numpy as np
from concurrent.futures import ProcessPoolExecutor
WHO = ['princess', 'knight', 'knight1', 'knight2', 'armour', 'keeper', 'keeper1', 'keeper2', 'visitor0', 'visitor1', 'visitor2', 'visitor3', 'butler', 'lantern', 'lady', 'imp', 'follower', 'dragon', 'plait']
KIT = ('princess', 'knight', 'knight1', 'knight2', 'keeper1', 'keeper2', 'visitor0', 'visitor1', 'visitor2', 'visitor3', 'keeper', 'butler', 'lady') # their heads, or all of them, come out of the kit of the village: folk_people.py, a program of its own
def one(who):
    import folks, spooks; f = (lambda lo: folks.visitor(lo, int(who[-1]))) if who.startswith('visitor') else getattr(folks, who, None) or getattr(spooks, who); r = {}
    for lo in (False, True): P, rest = f(lo)[:2]; r['~' if lo else ''] = P; r['rest'] = [np.asarray(q).tolist() for q in rest] if rest is not None else None
    np.save(f'{KEEP}/{who}.npy', r, allow_pickle=True); return who, len(r['']['F']), len(r['~']['F'])

def split(a): a = np.asarray(a).astype(np.int64); z = np.where(a >= 0, a * 2, -a * 2 - 1); assert z.max(initial=0) < 65536; return (z & 255).astype('u1').tobytes(), (z >> 8).astype('u1').tobytes()
delta = lambda a: np.diff(a, axis=0, prepend=np.zeros((1,) + a.shape[1:], a.dtype))
def octa(n): n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); x, y, z = n.T; s = lambda v: np.where(v >= 0, 1., -1.); a, b = np.where(z < 0, (1 - np.abs(y)) * s(x), x), np.where(z < 0, (1 - np.abs(x)) * s(y), y); return np.round(np.stack([a, b], 1) * 63).astype(int)
def whole(w): w = np.round(w / w.sum(1, keepdims=True) * 63).astype(int); w[np.arange(len(w)), w.argmax(1)] += 63 - w.sum(1); return w
def tidy(q): # the four strongest bones; points in the order in which the triangles use them
    W = q['W']; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w[w < .02] = 0; F = q['F']; i, w = (np.pad(a, ((0, 0), (0, 4 - a.shape[1]))) for a in (i, w)); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    u, first = np.unique(F.ravel(), return_index=True); order = u[np.argsort(first)]; new = np.full(len(W), -1); new[order] = np.arange(len(order)); return dict(V=q['V'][order], N=q['N'][order], U=q['U'][order], C=np.clip(q['C'][order], 0, 1), J=(i * (w > 0))[order], W=w[order], F=new[F])
scale = lambda p: 1024 if np.abs(p['V']).max() > 6 else 4096
def write(parts, extras, dst):
    head = json.dumps(dict(extras=extras, parts=[[p['name'], len(p['V']), len(p['F']), scale(p)] for p in parts]), separators=(',', ':')).encode(); rows = [[] for _ in range(14)]
    for p in parts:
        w = whole(p['W']); j = np.where(w > 0, p['J'], 0); C = np.round(p['C'] * 100).astype(int)
        for k, a in enumerate((delta(p['F'].ravel().astype(int)), *delta(np.round(p['V'] * scale(p)).astype(int)).T, *delta(octa(p['N'])).T, *delta(np.round(p['U'] * 4096).astype(int)).T, *delta(C).T)): rows[k].append(a)
        rows[12].append(delta(j).T.ravel()); rows[13].append(delta(w).T.ravel())
    body = b''
    for r in rows: lo, hi = split(np.concatenate(r)); body += lo + hi
    raw = b'FLK1' + struct.pack('<I', len(head)) + head + body; g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(raw) // 1000, 'kB, packed', len(g) // 1000, 'kB')
def lit(V, N, C): # the face of the princess is lit as one round shape: no hard edge of shadow over her cheek (what is painted on it does the rest)
    f = (np.abs(C[:, 3] - .6) < .02) & (V[:, 1] > 1.20 * 172 / 162) & (V[:, 2] > -.01) & (np.abs(V[:, 0]) < .1); c = V[f]; mid = (c.min(0) + c.max(0)) / 2; q = (V - mid) / [.075, .16, .075] + [0, .05, .55]; q /= np.linalg.norm(q, axis=1, keepdims=True); k = (f * np.clip((V[:, 2] + .01) / .03, 0, 1) * .9)[:, None]; n = N * (1 - k) + q * k; return n / np.linalg.norm(n, axis=1, keepdims=True)
def relight(who='princess'): # the same for a pack that is already there: only her directions change. python art/sky/folk.py relight
    raw = gzip.decompress(open(f'{DST}/folk.pack', 'rb').read()); n = struct.unpack_from('<I', raw, 4)[0]; L = json.loads(raw[8:8 + n])['parts']; b = bytearray(raw); nv, nf = sum(p[1] for p in L), sum(p[2] for p in L); at = 8 + n + nf * 6; R = []
    for i in range(11): o = at + i * nv * 2; z = np.frombuffer(raw, 'u1', nv * 2, o).reshape(2, nv).astype(int); z = z[0] | z[1] << 8; R.append((o, np.where(z & 1, -(z + 1) // 2, z // 2)))
    v0 = 0
    for name, v, f, sc in L:
        s = np.s_[v0:v0 + v]; v0 += v
        if name != who: continue
        V = np.stack([np.cumsum(R[i][1][s]) for i in range(3)], 1) / sc; x, y = (np.cumsum(R[i][1][s]) / 63 for i in (3, 4)); C = np.stack([np.cumsum(R[i][1][s]) for i in range(7, 11)], 1) / 100; z = 1 - np.abs(x) - np.abs(y); g = lambda a: np.where(a >= 0, 1., -1.); N = np.stack([np.where(z < 0, (1 - np.abs(y)) * g(x), x), np.where(z < 0, (1 - np.abs(x)) * g(y), y), z], 1); N /= np.linalg.norm(N, axis=1, keepdims=True); M = lit(V, N, C)
        for i, d in zip((3, 4), delta(octa(M)).T):
            o, w = R[i]; w = w.copy(); w[s] = d; lo, hi = split(w); b[o:o + 2 * nv] = lo + hi
        print(who, (np.abs(M - N).max(1) > .1).sum(), 'of', v, 'points face the light differently')
    open(f'{DST}/folk.pack', 'wb').write(gzip.compress(bytes(b), 9, mtime=0))
def pictures(only):
    from cells import sheet, SHEET; from PIL import Image
    old = f'{KEEP}/sheet.png'; o = sheet(only, Image.open(old) if only and os.path.exists(old) else None); o.save(old); r, g, b, a = o.split(); a = a.point(lambda v: 128 + v // 2); im = Image.merge('RGBA', (r, g, b, a)) # never quite clear: some phones lose the colour of what is clear
    for n, size, most in (('folk', SHEET, 300), ('folk_s', 1280, 170)):
        q = im if size == SHEET else im.resize((size, size), Image.LANCZOS)
        for quality in (86, 82, 78, 74, 70, 66, 62, 58, 52, 46, 40):
            q.save(f'{DST}/{n}.webp', 'WEBP', quality=quality, alpha_quality=60, method=6, exact=True)
            if os.path.getsize(f'{DST}/{n}.webp') <= most * 1000: break
        print(n, size, 'quality', quality, os.path.getsize(f'{DST}/{n}.webp') // 1000, 'kB')
def main(a):
    from kit import HUMAN
    only = a[0].split(',') if a else None; who = [w for w in WHO if not only or w in only or any(w.startswith(o) for o in only)]
    if who and only != ['sheet'] and not (only and only[0] == 'pack'):
        if (k := [w for w in who if w in KIT]) and not os.environ.get('FOLK_HEADS'): subprocess.run([sys.executable, f'{HERE}/folk_people.py', *k], check=True) # FOLK_HEADS=1: the ones of last time are good
        with ProcessPoolExecutor(3) as pool:
            for w, n, m in pool.map(one, who): print(w, n, 'light', m, flush=True)
    import spooks; parts, folk = [], {}
    for w in WHO:
        if not os.path.exists(f'{KEEP}/{w}.npy'): continue
        r = np.load(f'{KEEP}/{w}.npy', allow_pickle=True).item(); folk[w] = dict(rig='dragon' if w == 'dragon' else 'plait' if w == 'plait' else 'human', rest=[[round(v, 4) for v in q] for q in r['rest']], **({'ghost': True} if w in spooks.GHOSTS else {}), **({'face': True} if w in KIT else {}))
        for e in ('', '~'): parts.append(tidy(r[e]) | dict(name=w + e))
        if w == 'princess': parts[-2]['N'] = lit(*(parts[-2][k] for k in 'VNC'))
    write(parts, dict(bones=dict(human=[[b[0], b[1]] for b in HUMAN], dragon=[[b[0], b[1]] for b in spooks.DRAGON], plait=[['plait', -1]]), folk=folk), f'{DST}/folk.pack')
    if not only or any(o == 'sheet' or o.startswith('c:') for o in only): pictures([o[2:] for o in only if o.startswith('c:')] if only and any(o.startswith('c:') for o in only) else None)
if __name__ == '__main__': relight() if sys.argv[1:] == ['relight'] else main(sys.argv[1:])
