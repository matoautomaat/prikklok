"""a quick drawing of wear.py's things on everybody: no browser, no graphics card (needs a C compiler)"""
import ctypes, os, subprocess, tempfile, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); f4 = lambda a: np.ascontiguousarray(a, '<f4'); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
def lib(): p = os.path.join(tempfile.gettempdir(), 'wear_see.so'); s = HERE + '/wear_see.c'; (os.path.exists(p) and os.path.getmtime(p) > os.path.getmtime(s)) or subprocess.run([os.environ.get('CC', 'cc'), '-O3', '-shared', '-fPIC', '-o', p, s, '-lm'], check=True); return ctypes.CDLL(p)
pic = lambda p: f4((np.asarray(p.convert('RGB')).astype('f4') / 255) ** 2.2)
def draw(out, got, fits, W, rows=None, px=230, zoom=None, yaws=(0, 90, 180, 325), cols=None):
    L_ = lib(); sheet = pic(W.tex.sheet()); people = {}
    for who, f in W.PACKS.items():
        if os.path.exists(W.A_ + f) and (not rows or any(r[0] == who for r in rows)): g, _ = W.read(W.A_ + f); d = W.A_ + 'people/'; face = Image.open(d + f'face_{who}.webp'); w, h = face.size; people[who] = (g, pic(Image.open(d + f'{who}_0s.webp')), pic(face.crop((0, 0, w // 4, h // 2))))
    rows = rows or [(w, [k]) for k in W.HEAD + W.FACE + W.BACK for w in people]; cols = cols or len(people); T = Image.new('RGB', (px * len(yaws) * cols, px * -(-len(rows) // cols)), (120, 150, 170)); D = ImageDraw.Draw(T); n2 = px * 2
    for n, (who, items) in enumerate(rows):
        g, pic_, face = people[who]; f = fits[who]; L = []; hat = None
        for k in items:
            if k == '-': continue
            o = got.get(k) or got[f'{k}_{who}']; V, N = o['V'], o['N']
            if k in W.HEAD: V, N = W.place_hat(k, V, N, f); hat = k
            elif k == 'shades': V = V + f['face']
            elif k == 'fox': V = V + [0, f['face'][1], 0]
            elif k in W.BACK: V, N = W.place_back(k, V, N, f); s = got['straps_' + who]; L.append((dict(s, C=s['C'] * W.lin('#8a5a3a')), sheet, s['V'], s['N']))
            L.append((o, sheet, V, N))
        for k in ('body', 'hair', 'head'):
            o = g[f'{who}_{k}']; V = W.press(hat, o['V'], f) if k == 'hair' and hat else o['V']; L.append((dict(o, C=np.ones((len(V), 3))), face if k == 'head' else pic_, V, o['N']))
        for a, yaw in enumerate(yaws):
            c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); mid, size = zoom or ((1.45, .62) if not set(items) & set(W.BACK) else (1.18, 1.05)); buf = np.empty((n2, n2, 3), '<f4'); buf[:] = np.array((.62, .74, .80)) ** 2.2; Z = np.full((n2, n2), -99., '<f4')
            for o, p, V, N in L: q = V @ R.T; P = f4(np.c_[(q[:, 0] / size + .5) * n2, (.5 - (q[:, 1] - mid) / size) * n2, q[:, 2]]); F = np.ascontiguousarray(o['F'], '<i4'); NN, U, C = f4(N @ R.T), f4(o['U']), f4(o['C']); L_.tris(len(F), ptr(F), ptr(P), ptr(NN), ptr(U), ptr(C), ptr(p), p.shape[1], p.shape[0], int(p is sheet), n2, n2, ptr(Z), ptr(buf))
            T.paste(Image.fromarray((np.clip(buf, 0, 1) ** (1 / 2.2) * 255).astype('u1')).resize((px, px), Image.LANCZOS), ((n % cols * len(yaws) + a) * px, n // cols * px))
        D.text((n % cols * len(yaws) * px + 4, n // cols * px + 3), who + ' ' + ' '.join(items), fill=(20, 20, 30))
    T.save(out)
