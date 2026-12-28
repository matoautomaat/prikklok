# Calm a piece of film: python calm.py <folder in> <folder out> [width height]. Every picture is mixed with its neighbours, each laid on it along the movement (there and back must agree); where they differ much, the picture stays as it is. Then enlarged and a little sharpened.
import sys, glob, os, numpy as np, cv2
A, B = sys.argv[1:3]; WH = tuple(map(int, sys.argv[3:5])) if len(sys.argv) > 4 else None; F = sorted(glob.glob(A + '/*.png')); os.makedirs(B, exist_ok=True); D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); I = [cv2.imread(f) for f in F]; G = [cv2.cvtColor(i, cv2.COLOR_BGR2GRAY) for i in I]; h, w = G[0].shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
go = lambda im, f: cv2.remap(im, X + f[..., 0], Y + f[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
for i, f in enumerate(F):
    c = I[i].astype(np.float32); s, k = c.copy(), np.ones((h, w, 1), np.float32)
    for j, q in ((i - 1, .8), (i + 1, .8), (i - 2, .45), (i + 2, .45)):
        if not 0 <= j < len(F): continue
        a = D.calc(G[i], G[j], None); b = D.calc(G[j], G[i], None); p = go(I[j].astype(np.float32), a); back = np.linalg.norm(a + go(b, a), axis=-1); d = cv2.GaussianBlur(np.abs(p - c).mean(-1), (0, 0), 1.6); m = (q * np.exp(-(d / 17) ** 2) * np.clip(1.6 - back, 0, 1) * ((X + a[..., 0] >= 0) & (X + a[..., 0] < w) & (Y + a[..., 1] >= 0) & (Y + a[..., 1] < h)))[..., None].astype(np.float32); s += p * m; k += m
    o = s / k
    if WH: o = cv2.resize(o, WH, interpolation=cv2.INTER_LANCZOS4)
    o = o + .45 * (o - cv2.GaussianBlur(o, (0, 0), 1.3)); cv2.imwrite(os.path.join(B, os.path.basename(f)), np.clip(o, 0, 255).astype(np.uint8))
