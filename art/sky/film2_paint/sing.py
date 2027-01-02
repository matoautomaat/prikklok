# Film 2, painted, shot 13 (46.6 - 51.9): Elowen sings, close by; the sun stands beside her head, wood and pond lie soft behind her.
#   python3 art/sky/film2_paint/sing.py <dir with her pictures> <out.png> [scale] [second]      her pictures: shoot.cjs <dir> --layers --at 48.9 --h 1184 --w 2560
import sys, numpy as np, kit
from land_lens import Lens
kit.start(eye=lambda t: Lens.near(48.9 + t)[0], look=lambda t: Lens.near(48.9 + t)[1], fov=23, sun=(-.185, .130, -1), sunx=-1.4, rest=48.9)
from kit import *
from land import *
def back():
    im = sky(clouds=((.70, .13, .20, 34), (.56, .30, .10, 20), (.13, .28, .08, 14))); far(im, gap=-.13); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); mir[:] = im[np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int)]; mir[..., 3] = 1
    mirror(True); keep = G.bit_generator.state; wood(mir); mirror(False); G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, w); brink(im); return im
im = blur(back(), 4.2); im[..., 3] = 1
# a blossoming bough hangs in from the left, between the wood and her
E = np.array([[-1.55, 2.02, -1.5], [-1.25, 1.98, -1.5], [-.95, 2.03, -1.5], [-.62, 2.08, -1.55], [-.30, 2.12, -1.6], [.05, 2.16, -1.6], [-1.6, 1.80, -1.45]]); C = np.repeat(E, 14, 0) + G.normal(size=(98, 3)) * [.15, .06, .14]; r = np.repeat(G.uniform(.03, .10, (98, 1)), 3, 1) * [1.3, .8, 1.1]; l = canvas(); br.lay(l, bough([-1.9, 1.95, -1.5], [.2, 2.20, -1.6], .035, .010, .03)); br.lay(l, crown(C, r, 6500, .034, dense=8., sky=.05)[0]); i = G.integers(0, 98, 700); N = G.normal(size=(700, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; Q = C[i] + N * r[i] * 1.05; br.lay(l, marks(Q, .021 * G.uniform(.6, 1.2, 700), tones(through(Q, C, r, 7.), hexa('3e4270', '7d6a96', 'f0a59a', 'ffe6cc'), [.12, .36, .66]), 'petal', G.uniform(-3, 3, 700), 1, 1, .6)); over(im, blur(l, 2.6))
light = canvas(); n = 90; y = hor0 + (H * 1.0 - hor0) * G.random(n) ** .8; x = SX0 + G.normal(size=n) * .55 * H; P, k = lake(x, y); u = pulse(n, .6); s = (6 + 15 * G.random(n)) * K; br.lay(light, afloat(P, k, s, s, hexa('ffe2a4', 'ffffff', 'cfe4ff', 'ffd08a')[G.integers(0, 4, n)], 'disc', G.uniform(.25, .75, n) * (.35 + .65 * u)))
petals(im, 60, -3, -.6, .017, 1.6, -1.6, 1.8, .7, 2.2); g = her(im, [0, 1.49, .05], reach=(.24, .28), light=(.93, .88, .90)); body = alpha()
petals(im, 12, .35, .8, .011, 1.0, -.7, .8, 1.0, 1.75)
def front():  # flowers low in both corners, far out of focus
    l = canvas(); C = np.concatenate([G.normal(size=(26, 3)) * [.06, .030, .04] + p for p in ([-.20, 1.245, 1.15], [-.10, 1.215, 1.15], [.44, 1.225, 1.15], [.52, 1.27, 1.2])]); r = np.full((len(C), 3), .020); br.lay(l, crown(C, r, 900, .013, dense=22, sky=.12)[0]); n = 240; Q = C[G.integers(0, len(C), n)] + G.normal(0, .014, (n, 3)); br.lay(l, marks(Q, .0085, hexa('ffe0d6', 'f0a8b0', 'b98fb8')[G.integers(0, 3, n)], 'petal', G.uniform(-3, 3, n), 1.1)); return blur(l, 7)
finish(im, light * (1 - body[..., None]), g, front(), cover=gaussian_filter(body, 1.5 * K))
