# Film 2 painted, shot 5 (20.9 to 24.2): a wave of colour runs over the sleeping meadow, from the lower left into the depth, to the foot of an old tree. python3 runs.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [-.1 + .10 * t, .62, 4.0 - .5 * t], look=lambda t: [-.1 + .10 * t, .60, -3], fov=38, rest=22.6, sun=(-.35, -.012, -1), sunx=-3)
from kit import *
from wide import *
q = SEC - 20.9; zf = 3.6 - 11. * (q / 3.0) ** 1.1  # how far the colour has come
mid = lambda z: -1.15 + .30 * (3.2 - z) + .35 * np.sin(z * .8); half = lambda z: .85 + .13 * (3.2 - z)  # the road of the wave
im = sky(low='d99a86', high='2f4a7c', clouds=((.35, .28, .2, 30), (.8, .15, .14, 24))); far(im)
for i, (x, z, h, w, l) in enumerate(((-9, -20, 9.5, 3.4, .1), (-15, -17, 9, 3.4, .1), (11, -19, 10, 3.4, -.1), (15, -15, 8, 3.2, -.1), (-3.5, -25, 7, 3., 0), (6, -25, 8, 3., 0))): m, p = oak(x, 0, z, h, w, 81 + i, l, low=1.5); br.lay(im, m); br.lay(im, p)
asleep(im); rose(im, .9); hill = lambda x, z: .16 * np.sin(x * .55 + z * .35) + .012 * np.maximum(0, -z) ** 1.3
def there(x, z): e = np.abs(x - mid(z) + .30 * np.sin(z * 2.3 + x) + .12 * np.sin(z * 7)) / half(z); return step(1.05, .72, e) * step(zf - .9, zf + .5, z + .5 * np.sin(x * 2.1) + 1.1 * e ** 2 * -1)
l = canvas(); lawn(l, -22, 3.2, 30000, hill=hill, h=.15); l[..., :3] *= np.array([.80, .84, .90]); gx, gz = (np.nan_to_num(v, nan=-99.) for v in ground(.10)); k = there(gx, gz) * (gz > -30); burn = np.exp(-((gz - zf - .9) / 1.1) ** 2) * k; l[..., :3] = np.clip(l[..., :3] * (1 + .7 * burn[..., None]) + burn[..., None] * [.12, .09, .0], 0, 1); asleep(l, k); over(im, l)
t = canvas(); tx, tz = 2.55, -5.4; m, p = oak(tx, .05, tz, 7.4, 3.3, 7, -.10, size=.10, n=15000, pal=LEAF, dense=2.4, kind=2); br.lay(t, m)
for a in (-1.2, -.5, .3, 1.1): br.lay(t, bough([tx + .1 * a, .55, tz + .1], [tx + 1.0 * a, .05, tz + .4 - .2 * abs(a)], .15, .04, -.05, 20))
foot(t, tx, .08, tz + .4, .5, 260, .3); br.lay(t, p); asleep(t, .7 * step(1., -.2, (H * .62 - YY) / H * 5) * step(-3., -6., zf)); over(im, t)
light = canvas(); n = 210; g = np.random.default_rng(6); z = 2.7 - 10. * g.random(n) ** 1.35; c = g.integers(0, 4, n); x = mid(z) + half(z) * (g.normal(0, .55, n) + .35 * np.sin(z * 1.9 + c * 2)); wild = g.random(n) < .22; x = np.where(wild, g.uniform(-3, 4, n) * (1 + .1 * (3 - z)), x); s = np.exp(g.normal(-3.05, .38, n)); s = np.where(z > 1.6, np.minimum(s, .05), s); hh = g.uniform(.06, .34, n) + s; PAL = [('7a3f96', 'c86ab8', 'f6b6d6'), ('4048a0', '7f86e0', 'd2d4ff'), ('9a3a5a', 'e8708e', 'ffc4bc'), ('9a8a96', 'f0dcd2', 'fffaf0')]
for i in np.argsort(z):  # the flowers: in drifts, tall and low, large and small
    a = float(there(x[i:i + 1], z[i:i + 1])[0]); y = hill(x[i], z[i]); C = np.array([x[i] + .02 * np.sin(2 * T + i), y + hh[i], z[i]]); f = canvas(); tt = np.linspace(0, 1, 12)[:, None]; st = mix(np.array([x[i] - .03, y, z[i]]), C, tt); px, py, _ = see(st); an = np.arctan2(py[-1] - py[0], px[-1] - px[0]); br.lay(f, marks(st, .0036, hexa('1f5a3c')[0], 'disc', an, 6)); br.lay(f, marks(st + [-.0014, 0, .002], .0013, hexa('9dbb3e')[0], 'disc', an, 14, .8)); bloom(f, C, s[i], PAL[c[i]], int(i), mix(.35, 1., a)); asleep(f, a); over(im, f)
    fresh = a * np.exp(-((z[i] - zf - .8) / .9) ** 2); fresh > .05 and br.lay(light, np.concatenate([marks(C[None], s[i] * 3., hexa('ffd890')[0], 'soft', 0, 1, .5 * fresh), marks(C[None] + [0, .02, .02], s[i] * 1.7, hexa('fff4d0')[0], 'star', .1, 1, fresh * .9)]))
n = 380; z = zf + .8 + G.normal(0, .8, n); x = mid(z) + half(z) * G.uniform(-1.05, 1.05, n); br.lay(light, marks(np.stack([x, .08 + G.random(n) ** 2 * .9, z], 1), .020 * G.uniform(.4, 1.6, n), hexa('ffe2a4', 'fff6dc', 'bfe6ff')[G.integers(0, 3, n)], 'soft', 0, 1, pulse(n) * .8))
f = canvas()  # right before the lens, large and soft
for x_, y_, s_, c_, i in ((-.52, .47, .085, 2, 1), (-.36, .36, .06, 0, 2), (-.70, .60, .07, 1, 3)): C = np.array([x_, y_, 2.75]); br.lay(f, marks(mix(C - [.05, .4, 0], C, np.linspace(0, 1, 20)[:, None]), .007, hexa('2f6b3c')[0], 'dash', 1.5, 4)); bloom(f, C, s_, PAL[c_], i)
f2 = canvas()
for x_, y_, s_, c_, i in ((.58, .42, .075, 1, 4), (.76, .56, .06, 3, 5)): C = np.array([x_, y_, 2.75]); br.lay(f2, marks(mix(C - [.05, .4, 0], C, np.linspace(0, 1, 20)[:, None]), .007, hexa('2f6b3c')[0], 'dash', 1.5, 4)); bloom(f2, C, s_, PAL[c_], i, .5)
finish(im, light, NONE(), join(reeds(18, -1.0, -.45, 2.9, .5, 7, y=.02, seed=3), blur(f, 7), asleep(join(reeds(14, .5, 1.0, 2.9, .45, 7, y=.02, seed=4), blur(f2, 7)))), sun=0.)
