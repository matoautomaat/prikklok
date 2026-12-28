# Film 2 painted, shot 7 (28.2 to 30): the sun touches our house, one window burns, then the next. python3 window.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [.2, .42, 6.], look=lambda t: [.2, 1.62, 0], fov=36, rest=29.0, sun=(-.42, .16, -1), sunx=-3)
from kit import *
from wide import *
q = np.clip(SEC - 28.2, 0, 1.8); awake = lambda x: float(step(.0, .5, q * 1.3 - (x + 5) / 10 * 1.3 - .22))
im = sky(low='ffc58a', high='4a78b4', clouds=((.30, .22, .20, 34), (.70, .16, .14, 24))); far(im); light = canvas()
for i, (x, z, h, w, l) in enumerate(((-9.5, -20, 10, 4., .1), (10.5, -19, 11, 4.2, -.1), (4.5, -22, 11, 4., .0), (-3.4, -23, 10.5, 4., 0.), (-14, -17, 8, 3.4, .1), (15, -16, 8, 3.4, -.1))): m, p = oak(x, 0, z, h, w, 40 + i, l, low=1.6); br.lay(im, m); br.lay(im, p)
lawn(im, -20, -9); l = canvas(); house(l, light, 2.3, .0, -11.0, 1.02, [awake(v) for v in (-4, -2.4, -.8, .8, 2.4, 4)]); over(im, l)
near = canvas(); lawn(near, -9.5, 3.6, 12000)
for i, (x, z, h, w, l_, n) in enumerate(((-5.0, -6., 7.8, 2.5, .10, 14000), (6.9, -5.6, 7.8, 3.0, -.16, 15000), (-7.6, -4.2, 6.6, 2.4, .1, 9000))): m, p = oak(x, 0, z, h, w, 60 + i, l_, size=.10, n=n, pal=LEAF, dense=2.4); br.lay(near, m); foot(near, x, .0, z, .34); br.lay(near, p)
b = np.array([[x, .25 + .25 * np.sin(x * 3) ** 2, -8.6 + .1 * x] for x in np.linspace(-5, 9, 46)]) + G.normal(0, .12, (46, 3)); br.lay(near, crown(b, np.repeat(G.uniform(.2, .5, (46, 1)), 3, 1), 5000, .09, dense=2.4)[0]); over(im, near)
pane = np.zeros((H, W), np.float32)
for a, b, c, wd, v in WIN:  # only the panes stay warm
    px, py, pz = see([[a, b, c]]); r = abs(see([[a + wd * 1.1, b, c]])[0][0] - px[0]); pane = np.maximum(pane, (np.abs(XX - px[0]) < r) * (np.abs(YY - py[0]) < r * 1.5) * float(v > 0))
sunlit = step(.8, -.5, (XX / W * 2 - 1) - (q - 1.0) * 1.3 + YY / H * .5); warm = np.clip((l[..., 0] - .62) * 5, 0, 1) * np.clip((l[..., 0] - l[..., 2] - .22) * 5, 0, 1) * (l[..., 3] > .5) * (near[..., 3] < .4) * pane; asleep(im, np.maximum(.16 + .84 * sunlit, warm)); im[..., :3] = np.clip(im[..., :3] * (1 + .12 * warm[..., None]), 0, 1); [(br.lay(light, marks(np.array([[a, b, c + .3]]), 1.5, hexa('ff9c3a')[0], 'soft', 0, 1.1, .42 * v)), br.lay(light, marks(np.array([[a, b, c + .3]]), .8, hexa('ffe2a0')[0], 'star', 0, 1.2, .5 * v))) for a, b, c, _, v in WIN if v > 0]
finish(im, light, NONE(), asleep(join(reeds(24, -1.5, -.75, 4.4, 1.0, 7, y=.0), reeds(16, .9, 1.7, 4.4, .8, 7, seed=9, y=.0)), .35), sun=.0)
