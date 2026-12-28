# Film 2 painted, shot 5 (20.9 to 24.2): colour jumps from flower to flower over the sleeping land to the foot of an old tree. python3 runs.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [.1 + .10 * t, .24, 3.2 - .5 * t], look=lambda t: [.1 + .10 * t, .62, -3], fov=36, rest=22.6, sun=(-.35, -.012, -1), sunx=-3)
from kit import *
from wide import *
q = SEC - 20.9; zf = 2.8 - 9.5 * (q / 3.0) ** 1.1  # how far the colour has come
im = sky(low='d99a86', high='2f4a7c', clouds=((.35, .28, .2, 30), (.8, .15, .14, 24))); far(im)
for i, (x, z, h, w, l) in enumerate(((-9, -20, 9.5, 3.6, .1), (-14, -17, 8, 3.4, .1), (9, -19, 9, 3.6, -.1), (13, -15, 8, 3.2, -.1), (4, -24, 7, 3., 0))): m, p = oak(x, 0, z, h, w, 80 + i, l, low=1.5); br.lay(im, m); br.lay(im, p)
asleep(im); rose(im, .9); hill = lambda x, z: .10 * np.sin(x * .7 + z * .4) + .010 * np.maximum(0, -z) ** 1.3
l = canvas(); lawn(l, -22, 2.3, 20000, hill=hill, h=.15); l[..., :3] *= np.array([.66, .72, .84]); gx, gz = (np.nan_to_num(v, nan=-99.) for v in ground(.10)); wob = .55 * np.sin(gx * 1.7) + .3 * np.sin(gx * 4.1 + 1); k = step(zf - .5, zf + .5, gz + wob) * step(3.4, .6, np.abs(gx - .25 - .16 * (2.5 - gz)) / (.5 + .16 * (3.6 - gz))); asleep(l, k); over(im, l)
t = canvas(); m, p = oak(2.7, .0, -5.6, 7.6, 3.4, 7, -.10, size=.10, n=15000, pal=LEAF, dense=2.4); br.lay(t, m)
for a in (-1.2, -.5, .3, 1.1): br.lay(t, bough([2.7 + .1 * a, .55, -5.5], [2.7 + 1.0 * a, .02, -5.2 + .2 * abs(a)], .17, .04, -.05, 20))
foot(t, 2.7, .0, -5.2, .5, 260, .3); br.lay(t, p); asleep(t, .55 * step(1.6, .0, q * 0 + (H * .62 - YY) / H * 4) * step(-4., -6.5, zf)); over(im, t)
light = canvas(); n = 74; g = np.random.default_rng(6); z = g.uniform(-6.5, 1.5, n); x = .35 + .16 * (2.2 - z) + g.normal(0, 1, n) * (.42 + .11 * (3 - z)); order = z - zf + g.uniform(-.4, .4, n)
for i in np.argsort(z):  # the flowers that carry the colour
    a = float(step(-.1, .9, order[i])); s = .062 * g.uniform(.7, 1.3); y = hill(x[i], z[i]) + g.uniform(.16, .36); C = np.array([x[i] + .02 * np.sin(2 * T + i), y, z[i]]); f = canvas(); tt = np.linspace(0, 1, 14)[:, None]; br.lay(f, marks(mix(np.array([x[i] - .03, hill(x[i], z[i]), z[i]]), C, tt), .0042, hexa('1f5a3c', '9dbb3e')[(np.arange(14) % 4 == 0).astype(int)], 'dash', 1.571, 6)); bloom(f, C, s, [('7a3f96', 'c86ab8', 'f6b6d6'), ('4048a0', '7f86e0', 'd2d4ff'), ('9a3a5a', 'e8708e', 'ffc4bc')][(i * 7) % 3], int(i), mix(.35, 1., a)); asleep(f, a); over(im, f)
    fresh = np.exp(-((order[i] - .5) / .7) ** 2); br.lay(light, marks(C[None], s * 3.0, hexa('ffd890')[0], 'soft', 0, 1, .06 * a + .5 * fresh)); br.lay(light, marks(C[None] + [0, .02, .02], s * 1.8, hexa('fff4d0')[0], 'star', .1, 1, fresh * .9))
n = 240; z = zf + G.normal(.2, .8, n); x = .25 + .16 * (2.5 - z) + G.normal(0, .8, n) * (.6 + .14 * (3 - z)); br.lay(light, marks(np.stack([x, .10 + G.random(n) ** 2 * .9, z], 1), .012 * G.uniform(.4, 1.6, n), hexa('ffe2a4', 'fff6dc', 'bfe6ff')[G.integers(0, 3, n)], 'disc', 0, 1, pulse(n) * .8))
f = reeds(20, -.62, -.22, 2.35, .42, 8, y=.0, seed=3, lit=1.2); f2 = reeds(14, .42, .75, 2.35, .36, 8, y=.0, seed=4, lit=1.2); finish(im, light, NONE(), asleep(join(f, f2), .6), sun=0.)
