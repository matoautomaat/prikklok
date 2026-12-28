# Film 2 painted, shot 9 (31.75 to 37.6): the whole forest awake, seen low through hanging blossom. python3 whole.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [.0 + .05 * t, .62, 5.4 - .22 * t], look=lambda t: [.25 + .05 * t, 1.30, 0], fov=36, rest=34.4, sun=(-.20, .125, -1), sunx=-2.5)
from kit import *
from wide import *
T9 = [q for q in TREES if q[0] < 6.5 and q[0] not in (4.4, 2.8)]; im = back(trees=T9, clouds=((.60, .20, .20, 44), (.44, .34, .12, 24), (.80, .12, .16, 24))); light = canvas(); h = canvas()
for x, z, hh, w, l in ((4.6, -17, 7.4, 3., 0.), (10.6, -17.5, 9., 3.6, 0.)): m, p = oak(x, 0, z, hh, w, 30 + int(x), l, low=1.4); br.lay(h, m); br.lay(h, p)
house(h, light, 6.4, .02, -13.6, .56, [1, 1, .6, 1, 1, .4]); b = np.array([[x, .02 + .25 * np.sin(x * 3) ** 2, -11.4] for x in np.linspace(2.6, 11, 40)]) + G.normal(0, .14, (40, 3)); br.lay(h, crown(b, np.repeat(G.uniform(.2, .46, (40, 1)), 3, 1), 5000, .10, dense=2.2, pal=WOOD, name='mass')[0]); over(im, h)
c = canvas(); cherry(c, 3.4, -.1, -10.6, 4.6, 2.2, 5, -.25, 14000, .075); over(im, c)
for x, z, s, f in sorted([(-1.5, -2.2, .26, .9), (-2.6, -3.6, .3, None), (1.3, -1.4, .24, 1.), (2.1, -2.4, .28, None), (-.95, .5, .20, 1.), (-1.35, .2, .24, None), (2.8, -4., .3, .9), (-3.4, -5.6, .32, .8), (3.8, -6.4, .34, None), (.6, -4.6, .26, .9), (.9, .2, .2, None)], key=lambda q: q[1]): br.lay(im, pad(x, z, s, 1, int(x * 100 + 999))); f and br.lay(im, lily(x + .1 * s, z, s * .62, f, int(z * 100 + 999)))
sparkle(light); r = canvas(); m, p = oak(3.7, .02, .3, 4.9, 2.2, 21, -.16, size=.10, n=13000, pal=LEAF, dense=2.2); line = lambda x: 2.0 - 2.6 * step(.9, 2.7, x) - 1.1 * step(-1.2, -2.6, x) + .1 * np.sin(x * 5); over(im, bank(-1.6, 1.0, 17000, .30, line=line, near=6.2, wide=.66)); br.lay(r, m); foot(r, 3.7, .05, .3, .3, 260, .34); br.lay(r, p); over(im, r); over(im, bank(1.0, 3.2, 15000, .30, line=line, near=6.2, wide=.62)); petals(im, 90, -7, 2, .024, x0=-4, x1=4, y1=3.4); birds(im, [(-1.0, 3.6, -9, .24, 0), (-.3, 3.9, -10, .20, 1.4), (-1.7, 4.1, -11, .18, 2.6), (.5, 3.7, -12, .18, .8)])
u = step(31.75, 34.2, SEC) * .55; finish(im, light, NONE(), join(twig([-1.6 - u, 1.75, 3.5], [.15 - u, 1.18 + .2 * u, 3.4], 60, .075, 3, .034, 6), twig([1.7 + u, 1.72, 3.5], [.95 + u, 1.40, 3.45], 34, .07, 5, .032, 7), reeds(14, .7, 1.2, 3.8, .5, 7, y=.10)))
