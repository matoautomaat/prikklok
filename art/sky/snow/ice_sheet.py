"""WOLKENTUIN, the palace of ice: the one painted sheet, web/sky/assets/snow_ice.webp (512 x 512, grey). Own work, from nothing but numbers.
Four squares of 256 that each repeat without a seam; ice.js puts them into the four channels of one texture:
  top left: cracks and bubbles | top right: frost ferns | bottom left: overlapping feathers | bottom right: lattice of cracked ice and plum blossom
    python3 art/sky/snow/ice_sheet.py [preview.png]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

N, S = 256, 4
R = np.random.default_rng(20)
y, x = np.mgrid[0:N * 2, 0:N * 2] / (N * 2)          # drawn twice as large, made small at the end
soft = lambda a, s: gaussian_filter(a, s, mode='wrap')
step = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
small = lambda a: a.reshape(N, 2, N, 2).mean((1, 3))
def noise(s):
    a = soft(R.standard_normal((N * 2, N * 2)), s); return (a - a.min()) / (a.max() - a.min())
def cells(p, wx=0, wy=0):                             # distance to the border between the two nearest points, on a torus
    q = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); at = np.stack([(x + wx).ravel(), (y + wy).ravel()], 1); d, i = cKDTree(q).query(at, k=2)
    a, b = q[i[:, 0]], q[i[:, 1]]; m = (a + b) / 2; n = b - a; n /= np.linalg.norm(n, axis=1)[:, None]; return np.abs(((at - m) * n).sum(1)).reshape(x.shape)
def spread(n, k=40):                                  # points that keep away from each other
    p = [R.random(2)]
    while len(p) < n:
        c = R.random((k, 2)); d = np.min([np.hypot(*np.minimum(abs(c - q), 1 - abs(c - q)).T) for q in p], 0); p.append(c[d.argmax()])
    return np.array(p)

def cracks():
    w = (noise(18) - .5) * .10, (noise(18) - .5) * .10
    big, fine = cells(spread(7), *w), cells(spread(34), *w); fade = step(.35, .7, noise(30))
    a = np.exp(-(big / .0045) ** 1.2) + .35 * np.exp(-big / .03) + .5 * fade * np.exp(-(fine / .0028) ** 1.3)
    for _ in range(70):                               # bubbles rise in rows
        c, r = R.random(2), .002 + .007 * R.random() ** 3
        for k in range(R.integers(1, 5)):
            dx, dy = abs(x - (c[0] + .006 * k) % 1), abs(y - (c[1] + .028 * k) % 1); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); a += .75 * np.exp(-((d - r) / .0022) ** 2) + .15 * (d < r)
    return a
def ferns():
    im = Image.new('L', (N * 6, N * 6)); d = ImageDraw.Draw(im); L = N * 2
    def line(p, q, w, c):
        for i in (-1, 0, 1):
            for j in (-1, 0, 1): d.line([(p[0] + L + i * L, p[1] + L + j * L), (q[0] + L + i * L, q[1] + L + j * L)], fill=c, width=w)
    def grow(p, a, l, lv, bend):
        n = max(3, int(l / 7))
        for i in range(n):
            q = p + np.array([np.cos(a), np.sin(a)]) * l / n; line(p, q, max(1, 4 - lv * 1 - i * 2 // n), 255 - lv * 55); p = q; a += bend
            if lv < 2 and i > 0:
                for s in (-1, 1): grow(p, a + s * (.72 + .1 * R.random()), l * (.40 if lv == 0 else .30) * (1 - i / n * .8), lv + 1, -s * .03)
    for q in spread(17): grow(q * L, R.random() * 6.28, L * (.22 + .14 * R.random()), 0, (R.random() - .5) * .12)
    a = np.asarray(im, float)[L:2 * L, L:2 * L] / 255; return .62 * soft(a, .7) + .55 * soft(a, 5) + .42 * noise(26) ** 1.5
def feathers():
    rows, cols, out = 4, 4, np.zeros_like(x); v = 1 - y  # v grows upward; the tip of a feather points down, each row lies over the one below it
    for r in range(-1, rows + 2):
        for c in range(-1, cols + 1):
            for t in (0,):
                cx, tip = (c + .5 + .5 * (r % 2)) / cols, (r - .32) / rows; X = (x - cx) * cols; Y = (v - tip) * rows
                w = .54 * np.sqrt(np.clip(Y / .62, 0, 1)) ** .9; inside = (np.abs(X) < w) & (Y < 1.62) & (Y >= 0); e = np.clip((w - np.abs(X)) / .10, 0, 1)
                barb = .5 + .5 * np.sin((Y * 1.0 - np.abs(X) * .9) * 46); s = .30 + .62 * (1 - step(0, 1.15, Y)) + .30 * (1 - e) + .20 * np.exp(-(X / .025) ** 2) + .07 * barb * e; s *= 1 - .45 * step(.8, 1.45, Y)
                out = np.where(inside, s, out) if r >= 0 else out
    return soft(out, .8)
def lattice():
    p = spread(14); a = 1 - step(.0115, .016, cells(p)); rim = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); a = np.maximum(a, 1 - step(.016, .022, rim))
    for cx, cy in spread(4) * .7 + .15:              # plum blossoms, five round petals
        X, Y = x - cx, y - cy; A = np.arctan2(Y, X); r = np.hypot(X, Y); e = .068 * (.74 + .26 * np.abs(np.cos(2.5 * A))); f = 1 - step(e - .004, e + .004, r); vein = np.exp(-((r - e * .30) / .006) ** 2); a = np.maximum(a * step(e, e + .016, r), f * (1 - .6 * vein))
    return a
def out(a, lo=1, hi=99.5):
    a = small(a); p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)
A = np.block([[out(cracks(), 5), out(ferns())], [out(feathers(), 0, 99.8), np.clip(small(lattice()), 0, 1)]])
im = Image.fromarray((A * 255).round().astype('uint8')); to = Path(__file__).resolve().parents[3] / 'web/sky/assets/snow_ice.webp'; im.save(to, quality=72, method=6); print(to.stat().st_size, 'bytes')
if len(sys.argv) > 1: Image.open(to).convert('L').save(sys.argv[1])
