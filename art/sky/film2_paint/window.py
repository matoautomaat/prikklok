# Film 2 painted, shot 7 (28.2 to 30): the sun touches our house, one window burns, then the next. python3 window.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [.2, .42, 6.], look=lambda t: [.2, 1.62, 0], fov=36, rest=29.0, sun=(-.42, .16, -1), sunx=-3)
from kit import *
from wide import *
q = np.clip(SEC - 28.2, 0, 1.8); awake = lambda x: float(step(.0, .5, q * 1.3 - (x + 5) / 10 * 1.3 - .30))
im = sky(low='ffc58a', high='4a78b4', clouds=((.30, .22, .20, 34), (.70, .16, .14, 24))); far(im); light = canvas()
for i, (x, z, h, w, l) in enumerate(((-9.5, -20, 10, 4., .1), (10.5, -19, 11, 4.2, -.1), (4.5, -22, 11, 4., .0), (-3.4, -23, 10.5, 4., 0.), (-14, -17, 8, 3.4, .1), (15, -16, 8, 3.4, -.1))): m, p = oak(x, 0, z, h, w, 40 + i, l, low=1.6); br.lay(im, m); br.lay(im, p)
lawn(im, -20, -9); l = canvas(); house(l, light, 1.4, .0, -11.5, .86, [awake(v) for v in (-4, -2.4, -.8, .8, 2.4, 4)]); over(im, l)
near = canvas(); lawn(near, -9.5, 3.6, 12000)
for i, (x, z, h, w, l_, n) in enumerate(((-3.6, -6., 7.4, 2.9, .22, 14000), (6.6, -6.2, 7.6, 3.2, -.22, 14000), (-6.6, -4.2, 6.2, 2.4, .1, 9000))): m, p = oak(x, 0, z, h, w, 60 + i, l_, size=.10, n=n, pal=LEAF, dense=2.4); br.lay(near, m); foot(near, x, .0, z, .34); br.lay(near, p)
b = np.array([[x, .25 + .25 * np.sin(x * 3) ** 2, -8.6 + .1 * x] for x in np.linspace(-5, 9, 46)]) + G.normal(0, .12, (46, 3)); br.lay(near, crown(b, np.repeat(G.uniform(.2, .5, (46, 1)), 3, 1), 5000, .09, dense=2.4)[0]); over(im, near)
sunlit = step(.8, -.5, (XX / W * 2 - 1) - (q - 1.0) * 1.3 + YY / H * .5); warm = np.clip((l[..., 0] - .62) * 5, 0, 1) * np.clip((l[..., 0] - l[..., 2] - .22) * 5, 0, 1) * (l[..., 3] > .5) * (near[..., 3] < .4); asleep(im, np.maximum(.16 + .84 * sunlit, warm)); im[..., :3] = np.clip(im[..., :3] * (1 + .12 * warm[..., None]), 0, 1); P = np.array([[1.4 + .86 * 9.5 * ((i + .5) / 6 - .5), 1.05, -9.4] for i in range(6)]); o = np.array([awake(v) for v in (-4, -2.4, -.8, .8, 2.4, 4)]); [(br.lay(light, marks(p[None], 1.5, hexa('ff9c3a')[0], 'soft', 0, 1.1, .6 * v)), br.lay(light, marks(p[None] + [0, .3, 0], 1.0, hexa('ffe2a0')[0], 'star', 0, 1.2, .8 * v))) for p, v in zip(P, o)]
finish(im, light, NONE(), asleep(join(reeds(24, -1.5, -.75, 4.4, 1.0, 7, y=.0), reeds(16, .9, 1.7, 4.4, .8, 7, seed=9, y=.0)), .35), sun=.0)
