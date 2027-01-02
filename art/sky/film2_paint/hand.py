# Film 2, painted, shot 16 (61.6 - 66.5): she holds out her hand, and a petal comes to rest in it. The lens looks a little down: behind her lies the pond, full of light.
#   python3 art/sky/film2_paint/hand.py <dir with her pictures> <out.png> [scale] [second]      her pictures: shoot.cjs <dir> --layers --at 64.8 --h 1184 --w 2560
import sys, numpy as np, kit
from land_lens import Lens
kit.start(eye=lambda t: Lens.hand(64.8 + t)[0], look=lambda t: Lens.hand(64.8 + t)[1], fov=25, sun=(-.24, .115, -1), sunx=-2.2, rest=64.8)
from kit import *
from land import *
def back():
    im = sky(clouds=((.70, .13, .20, 34), (.56, .30, .10, 20), (.13, .28, .08, 14))); far(im, gap=-.13); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); mir[:] = im[np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int)]; mir[..., 3] = 1
    mirror(True); keep = G.bit_generator.state; wood(mir); mirror(False); G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, w); brink(im); return im
im = blur(back(), 3.6); im[..., 3] = 1
light = canvas(); n = 150; y = hor0 + (H * 1.0 - hor0) * G.random(n) ** .8; x = SX0 + G.normal(size=n) * .55 * H; P, k = lake(x, y); u = pulse(n, .6); s = (6 + 15 * G.random(n)) * K; br.lay(light, afloat(P, k, s, s, hexa('ffe2a4', 'ffffff', 'cfe4ff', 'ffd08a')[G.integers(0, 4, n)], 'disc', G.uniform(.25, .75, n) * (.35 + .65 * u)))
petals(im, 60, -3, -.6, .017, 1.6, -1.6, 1.8, .7, 2.2); g = her(im, [0, 1.49, .10], reach=(.24, .28), light=(1.0, .95, .90)); body = alpha()
petals(im, 9, .45, .7, .010, 1.0, -.9, .6, 1.0, 1.75)
def front():  # flowers low in both corners, far out of focus
    l = canvas(); C = np.concatenate([G.normal(size=(26, 3)) * [.06, .030, .04] + p for p in ([-.62, 1.40, 1.0], [-.55, 1.36, 1.0], [.02, 1.39, 1.0], [.09, 1.45, 1.0])]); r = np.full((len(C), 3), .020); br.lay(l, crown(C, r, 900, .013, dense=22, sky=.12)[0]); n = 240; Q = C[G.integers(0, len(C), n)] + G.normal(0, .014, (n, 3)); br.lay(l, marks(Q, .0085, hexa('ffe0d6', 'f0a8b0', 'b98fb8')[G.integers(0, 3, n)], 'petal', G.uniform(-3, 3, n), 1.1)); return blur(l, 7)
finish(im, light * (1 - body[..., None]), g, front(), cover=gaussian_filter(body, 1.5 * K))
