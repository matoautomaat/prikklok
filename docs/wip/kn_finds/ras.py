import json, numpy as np, sys
from PIL import Image
def draw(name, views, W=360, pad=1.15):
    d = json.load(open(name + '.json')); P = np.array(d['p']).reshape(-1, 3); N = np.array(d['n']).reshape(-1, 3); C = np.array(d['c']).reshape(-1, 3); I = np.array(d['i']).reshape(-1, 3); out = []
    mid = (P.min(0) + P.max(0)) / 2; r = np.abs(P - mid).max() * pad
    for ya, pi in views:
        cy, sy, cp, sp = np.cos(ya), np.sin(ya), np.cos(pi), np.sin(pi); R = np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]]) @ np.array([[cy,0,-sy],[0,1,0],[sy,0,cy]]); Q = (P - mid) @ R.T; M = N @ R.T
        X = (Q[:, 0] / r + 1) * W / 2; Y = (1 - Q[:, 1] / r) * W / 2; Z = Q[:, 2]; img = np.ones((W, W, 3)) * [.62, .72, .66]; zb = np.full((W, W), -1e9); L = np.array([-.5, .7, .6]); L /= np.linalg.norm(L)
        sh = np.clip(np.where(M @ L > .18, 1.0, .72), 0, 1); col = np.clip(C, 0, 1) ** (1 / 2.2)
        for a, b, c in I:
            x0, x1 = int(max(0, min(X[a], X[b], X[c]))), int(min(W - 1, max(X[a], X[b], X[c]) + 1)); y0, y1 = int(max(0, min(Y[a], Y[b], Y[c]))), int(min(W - 1, max(Y[a], Y[b], Y[c]) + 1)); den = (Y[b] - Y[c]) * (X[a] - X[c]) + (X[c] - X[b]) * (Y[a] - Y[c])
            if den > -1e-9 and name != 'awning' or abs(den) < 1e-9 or x1 < x0 or y1 < y0: continue
            yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; u = ((Y[b] - Y[c]) * (xx - X[c]) + (X[c] - X[b]) * (yy - Y[c])) / den; v = ((Y[c] - Y[a]) * (xx - X[c]) + (X[a] - X[c]) * (yy - Y[c])) / den; w = 1 - u - v; ok = (u >= -.001) & (v >= -.001) & (w >= -.001)
            z = u * Z[a] + v * Z[b] + w * Z[c]; ok &= z > zb[y0:y1 + 1, x0:x1 + 1]
            if not ok.any(): continue
            k = (u[..., None] * col[a] + v[..., None] * col[b] + w[..., None] * col[c]) * (u * sh[a] + v * sh[b] + w * sh[c])[..., None]; img[y0:y1 + 1, x0:x1 + 1][ok] = k[ok]; zb[y0:y1 + 1, x0:x1 + 1][ok] = z[ok]
        out.append(img)
    return np.concatenate(out, 1)
rows = [draw('cat', [(0, .15), (-.6, .15), (.9, .2), (3.1, .2)]), draw('awning', [(0, .3), (.4, .8), (.4, -.4), (0, 0)]), draw('trim', [(0, .15), (.6, .3), (1.5, .2), (3.1, .2)])]
Image.fromarray((np.clip(np.concatenate(rows, 0), 0, 1) * 255).astype('uint8')).save('shots/ras.png')
