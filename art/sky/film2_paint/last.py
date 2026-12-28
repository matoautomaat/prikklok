# Film 2 painted, shot 17 (66.5 to 68.6): the whole land from low by the water, Elowen small on the bank. python3 last.py <her small picture.png> <out.png> [scale] [second]
import sys
import kit
import math
still = lambda t: t if t < 2.1 else 2.1 + 1.1 * (1 - math.exp(-(t - 2.1) / 1.1))  # after 68.6 the lens comes softly to rest
kit.start(eye=lambda t: [.15, .10 + .22 * max(0, still(t) + .3) ** 1.5, 5.67 - .10 * still(t)], look=lambda t: [.15, .98, -4], fov=34, rest=66.5, sun=(-.20, .115, -1), sunx=-2.)
from kit import *
from wide import *
TR = ((-9.6, -15, 9.5, 3.6, .1), (-6.4, -18, 8., 3., .22), (-11.5, -13, 7., 3., .2), (12.5, -15, 10., 3.8, -.1), (4.0, -21, 8., 3.2, 0.), (9.8, -20, 10., 3.8, 0.)); im = back(trees=TR, clouds=((.62, .20, .20, 44), (.44, .32, .12, 24), (.80, .12, .16, 24))); light = canvas()
h = canvas(); house(h, light, 7.0, .10, -14.2, .68, [1, 1, .7, 1, .6, 1]); b = np.array([[x, .05 + .28 * np.sin(x * 3) ** 2, -11.6] for x in np.linspace(2.0, 12, 46)]) + G.normal(0, .14, (46, 3)); br.lay(h, crown(b, np.repeat(G.uniform(.2, .5, (46, 1)), 3, 1), 5200, .10, dense=2.2, pal=WOOD, name='mass')[0]); over(im, h)
line = lambda x: -5.9 - 1.0 * np.exp(-((x - .9) / 1.6) ** 2) - .55 * np.maximum(0, -x - .4) ** 1.1 + .10 * np.sin(x * 4); mirror_y = canvas()
lnd = canvas(); over(lnd, bank(-9, -4.9, 20000, .30, line=line, near=6., wide=.52)); lnd2 = bank(-9, -4.9, 20000, .30, line=line, near=6., wide=.52)
dn = np.clip(np.round(2 * float(see([[0, LAKE, -5.2]])[1][0]) - np.arange(H)), 0, H - 1).astype(int); rf = lnd2[dn].copy(); rf[..., :3] *= [.55, .66, .82]; rf[..., 3] *= (YY > see([[0, LAKE, -5.2]])[1][0]) * .62; over(im, blur(rf, 1.6)); over(im, lnd2)
t = canvas(); cherry(t, 3.1, .1, -6.6, 4.3, 2.2, 5, -.24, 16000, .058); foot(t, 3.1, .10, -6.4, .28, 240); over(im, t)
glow = small(im, light, sys.argv[1], .95, .04, -5.5, 2.1, .88); tuft = canvas(); foot(tuft, .90, .10, -5.52, .42, 190, .24); over(im, tuft)
s = glow.sum(-1); up = np.clip(np.round(2 * float(see([[.95, LAKE + .12, -5.4]])[1][0]) - np.arange(H)), 0, H - 1).astype(int); below = gaussian_filter(glow[up], (9 * K, 2 * K, 0)) * (YY > see([[0, LAKE, -4.7]])[1][0])[..., None] * 1.3
for x, z, s, f in sorted([(-1.5, -1.6, .26, .9), (-2.3, -2.9, .3, None), (1.5, -1.0, .24, 1.), (2.1, -2.2, .28, None), (.95, 1.0, .20, 1.), (1.35, .6, .2, None), (-.95, 1.5, .20, 1.), (-1.35, 1.1, .24, None), (-.5, -3., .26, .9), (3.1, -3.2, .3, .9)], key=lambda q: q[1]): br.lay(im, pad(x, z, s, 1, int(x * 100 + 999))); f and br.lay(im, lily(x + .1 * s, z, s * .62, f, int(z * 100 + 999)))
sparkle(light); petals(im, 90, -7, 2, .022, x0=-4, x1=4, y1=3.2); birds(im, [(-1.4, 3.0, -9, .20, 0), (-.8, 3.25, -10, .17, 1.4), (-2.0, 3.4, -11, .16, 2.6)])
w = .5 * float(step(67.5, 69.2, SEC)); e = float(step(71.2, 72.0, SEC))  # the sun grows to a warm haze in which house, tree and Elowen stay clear, and holds; only the last .8 s go to warm gold, never white
wipe = (np.exp(-np.hypot(U, Vv) / (.05 + 1.1 * w)) * w)[..., None] * np.array([1.05, .81, .50], np.float32) + w ** 2 * np.array([.34, .26, .16], np.float32)
wipe *= 1 + .10 * np.sin(1.9 * max(0., SEC - 69.2)); wipe += e * np.array([.62, .42, .17], np.float32)  # the light breathes
finish(im, light, glow + below + wipe, join(twig([-1.7, 1.42, 3.6], [-.35, 1.02, 3.5], 46, .07, 3, .030, 7), reeds(20, -1.2, -.72, 3.8, .95, 8), reeds(12, .95, 1.35, 3.8, .7, 8, seed=9)))
