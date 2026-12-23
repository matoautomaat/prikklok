"""a quick drawing of wear.py's things on everybody, by scattering points: no browser, no graphics card"""
import os, numpy as np
from PIL import Image, ImageDraw
def draw(out, got, fits, W, rows=None, px=230, zoom=None, yaws=(0, 90, 180, 325), cols=None):
    sheet = np.asarray(W.tex.sheet().convert('RGB')).astype(float) / 255; people = {}
    for who, f in W.PACKS.items():
        if os.path.exists(W.A_ + f):
            g, _ = W.read(W.A_ + f); d = W.A_ + 'people/'; big = next((d + f'{who}_0{s}.webp' for s in ('', 's') if os.path.exists(d + f'{who}_0{s}.webp')), None); face = np.asarray(Image.open(d + f'face_{who}.webp').convert('RGB')).astype(float) / 255; h, w = face.shape[:2]; people[who] = (g, np.asarray(Image.open(big).convert('RGB')).astype(float) / 255, face[:h // 2, :w // 4])
    rows = rows or [(w, [k]) for k in W.HEAD + W.FACE + W.BACK for w in people]; cols = cols or len(people); T = Image.new('RGB', (px * len(yaws) * cols, px * -(-len(rows) // cols)), (120, 150, 170)); D = ImageDraw.Draw(T)
    for n, (who, items) in enumerate(rows):
        g, pic, face = people[who]; f = fits[who]; L = []; press = None
        for k in items:
            o = got.get(k) or got[f'{k}_{who}']; V, N = o['V'], o['N']; M = lambda v: v
            if k in W.HEAD: V, N = W.place_hat(k, V, N, f); press = k
            elif k == 'shades': V = V + f['face']
            elif k == 'fox': V = V + [0, W.EYE.get(who, 1.36), 0]
            elif k in W.BACK: V, N = W.place_back(k, V, N, f); s = got['straps_' + who]; L.append((dict(s, C=s['C'] * W.lin('#8a5a3a')), sheet, s['V'], s['N']))
            L.append((o, sheet, V, N))
        for k in ('body', 'hair', 'head'):
            o = g[f'{who}_{k}']; V = o['V']; 
            if k == 'hair' and press: V = W.press(press, V, f)
            L.append((dict(o, C=np.ones((len(V), 3))), face if k == 'head' else pic, V, o['N']))
        for a, yaw in enumerate(yaws):
            c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw)); R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); mid, size = zoom or ((1.45, .62) if not set(items) & set(W.BACK) else (1.18, 1.05)); buf = np.full((px * 2, px * 2, 3), (.62, .74, .80)); Z, X, Y, C = [], [], [], []
            for o, p, V, N in L:
                q = dict(o, V=V); area = np.linalg.norm(np.cross(V[o['F'][:, 1]] - V[o['F'][:, 0]], V[o['F'][:, 2]] - V[o['F'][:, 0]]), axis=1).sum() / 2; i, b = W.samples(q, min(420000, int(area / size ** 2 * (px * 2) ** 2 * 7) + 500)); t = o['F'][i]; m = lambda x: (x[t] * b[..., None]).sum(1); P = m(V) @ R.T; nn = W.unit(m(N)) @ R.T; ok = nn[:, 2] > -.1 if p is not sheet else np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]) @ R.T @ np.array([0, 0, 1.]) > 0; P, nn = P[ok], nn[ok]; uv = m(o['U'])[ok]; col = p[np.clip((uv[:, 1] * p.shape[0]).astype(int), 0, p.shape[0] - 1), np.clip((uv[:, 0] * p.shape[1]).astype(int), 0, p.shape[1] - 1)] ** 2.2 * m(o['C'])[ok]; l = .62 + .42 * np.clip((nn @ W.unit(np.array([-.5, .7, .6]))) * 4 + .3, 0, 1); C.append(np.clip(col * l[:, None], 0, 1) ** (1 / 2.2)); Z.append(P[:, 2]); X.append(P[:, 0]); Y.append(P[:, 1])
            Z, X, Y, C = map(np.concatenate, (Z, X, Y, C)); x, y = ((X / size + .5) * px * 2).astype(int), ((.5 - (Y - mid) / size) * px * 2).astype(int); ok = (x >= 0) & (x < px * 2) & (y >= 0) & (y < px * 2); x, y, Z, C = x[ok], y[ok], Z[ok], C[ok]; k = np.argsort(Z); buf[y[k], x[k]] = C[k]; T.paste(Image.fromarray((buf * 255).astype('u1')).resize((px, px), Image.LANCZOS), ((n % cols * len(yaws) + a) * px, n // cols * px))
        D.text((n % cols * len(yaws) * px + 4, n // cols * px + 3), who + ' ' + ' '.join(items), fill=(20, 20, 30))
    T.save(out)
