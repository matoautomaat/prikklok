"""WOLKENTUIN, the lands: the two painted pictures of the lion turtle, pale so the colours of the points (turtle.py) give the hue. They go round in
both directions: turtle.webp (old shell: brush strokes, grain, small cracks, lichen) and turtle_skin.webp (short soft strokes like a coat), each
with a half one (_s) for phones.
    python turtle_tex.py <out folder>
"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from garden_tex import fftn, fbm, ramp, brush, cracks, carve, hexc, sm, mix
def round_(f, h, w, over=96):
    """paint a bit too high and let the end flow into the beginning"""
    a = f(h + over, w); k = np.linspace(0, 1, over)[:, None, None]; k = k * k * (3 - 2 * k); top = a[:over] * k + a[h:h + over] * (1 - k); return np.concatenate([top, a[over:h]])
def shell(h, w):
    H = h - 96; v = fbm(H, w, 120, 5, 4); v = np.r_[v, v[:96]]; u = fbm(H, w, 40, 15, 3); u = np.r_[u, u[:96]]
    g = ramp(.5 + .34 * v + .12 * u, ('#a89a92', '#cdbfae', '#e8dcc6', '#fbf2de')); g = brush(g, [(70, 22, 26), (40, 14, 50), (20, 8, 90)], 5, True, lambda y, x: 1.1 * v[np.minimum(y, h - 1), x] + .4, .05, .5)
    k = cracks(H, w, 15, 190, 7, 2.6); k = np.r_[k, k[:96]]; p = fftn(H, w, 7, 9, 31); p = np.r_[p, p[:96]]; hg = np.clip(1 - k * .9 - sm(.75, 1.3, p) * .55, 0, 1); g = carve(g, hg, dark='#5f544e', lite='#fffaf0', deep=.8)
    l = fbm(H, w, 26, 41, 3); l = np.r_[l, l[:96]]; q = sm(.62, .74, l + .5 * v); return mix(g, g * hexc('#dfe8b4') * 1.06, q * .75)
def skin(h, w):
    H = h - 96; v = fbm(H, w, 90, 65, 4); v = np.r_[v, v[:96]]; g = ramp(.55 + .3 * v, ('#cfbfae', '#e6d9c6', '#f7ecd9', '#fff8ea')); g = brush(g, [(54, 13, 40), (34, 8, 90), (20, 5, 130)], 65, True, lambda y, x: .5 * v[np.minimum(y, h - 1), x] + 1.35, .045, .22); return g
def main(out):
    for name, f, n in (('turtle', shell, 768), ('turtle_skin', skin, 512)):
        a = np.clip(round_(f, n, n), 0, 1); im = Image.fromarray((a * 255 + .5).astype('uint8'))
        for e, m, q in (('', n, 82), ('_s', n // 2, 82)): p = os.path.join(out, name + e + '.webp'); (im if m == n else im.resize((m, m), Image.LANCZOS)).save(p, 'WEBP', quality=q, method=6); print(p, os.path.getsize(p) // 1000, 'kB', a.mean((0, 1)).round(2))
if __name__ == '__main__': main(sys.argv[1])
