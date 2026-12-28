# Film 2 painted, shot 4 (12.9 to 20.9): the black lake comes back. python3 pond.py x <out.png> [scale] [second of the song]
import kit
kit.start(eye=lambda t: [0, .10, 4.57 - .06 * t], look=lambda t: [0, .17, 0], fov=30, rest=12.9, sunx=-1.1, sun=(-.20, -.012, -1))
from kit import *
from wide import *
R = 2.6 * (max(0, SEC - 12.9) / 4.) ** 1.25 if SEC < 16.9 else 2.6 + 3.2 * (SEC - 16.9) ** 1.2; CX, CZ = -.15, .1  # the colour runs out from where the drop fell
LILIES = [(-.78, 2.05, .17, 1.), (.92, 1.9, .15, None), (-1.5, -2.2, .26, .9), (-2.3, -3.4, .3, None), (1.3, -1.2, .24, 1.), (1.9, -2., .28, None), (.75, .6, .20, .9), (1.15, 1.0, .19, None), (-.95, .9, .20, 1.), (-1.35, .35, .24, None), (-.55, 1.75, .13, None), (2.6, -4., .3, .7), (-3.4, -5.6, .32, .8), (3.8, -6.4, .34, None), (-.3, -4.6, .26, .6)]
im = sky(low='d99a86', high='2f4a7c', clouds=((.70, .20, .16, 30), (.45, .30, .10, 20), (.85, .33, .07, 14))); far(im); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); up = np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int); mir[:] = im[up]; mir[..., 3] = 1
mirror(True); keep = G.bit_generator.state; wood(mir); mirror(False); G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, blur(w, .7))
gx, gz = (np.nan_to_num(v, nan=99.) for v in ground(LAKE)); d = np.hypot(gx - CX, gz - CZ); wob = .10 * np.sin(np.arctan2(gz - CZ, gx - CX) * 5 + d); k = step(R + .25, R - .25, d + wob); water = (YY > hor)
im[..., :3] = mix(im[..., :3], np.clip(im[..., :3] * [.80, .98, 1.12] + np.array([.0, .035, .075]), 0, .93), (k * water * .8)[..., None])  # the blue comes back
asleep(im, np.clip(k * water, 0, 1)); rose(im); kk = canvas(); koi(kk, [(.10, 1.25, .17, 2.7, 1), (-.42, .95, .14, 2.2, 0), (.48, .35, .15, 3.3, 1), (-1.75, 1.0, .15, .4, 1), (1.7, .2, .16, 2.6, 0)]); kk[..., 3] *= k; over(im, kk)
for x, z, s, f in sorted(LILIES, key=lambda q: q[1]):
    a = float(step(R + .3, R - .5, np.hypot(x - CX, z - CZ))); l = canvas(); br.lay(l, pad(x, z, s, 1, int(x * 100 + 999))); f and br.lay(l, lily(x + .1 * s, z, s * .62, f * a, int(z * 100 + 999))); over(im, asleep(l, a))
light = np.zeros((H, W, 4), np.float32); n = 420; an = G.uniform(0, 6.283, n); r = R * (1 + G.normal(0, .07, n)); P = np.stack([CX + r * np.cos(an), np.full(n, LAKE + .004), CZ + r * np.sin(an)], 1); br.lay(light, marks(P, .011 * G.uniform(.4, 1.6, n) * (1 + R * .25), hexa('ffe2a4', 'fff6dc', 'bfe6ff')[G.integers(0, 3, n)], 'dash', 0, 4, pulse(n) * .8))  # the edge of the colour glitters
for q in (.35, .62, .82): m = 170; an = G.uniform(0, 6.283, m); q = q + G.normal(0, .012, m); P = np.stack([CX + R * q * np.cos(an), np.full(m, LAKE + .004), CZ + R * q * np.sin(an)], 1); br.lay(im, marks(P, .010, hexa('9fd8ee', 'e8f6ff')[G.integers(0, 2, m)], 'dash', 0, 6, .55))
n = 60; P = np.stack([G.uniform(-2.5, 2.5, n), LAKE + G.uniform(.02, .7, n) + .05 * np.sin(T + G.uniform(0, 6, n)), G.uniform(-4, 2, n)], 1); near = np.hypot(P[:, 0] - CX, P[:, 2] - CZ) < R; br.lay(light, marks(P, .026, hexa('ffe9b0')[0], 'soft', 0, 1, pulse(n) * near * .8))
fr = asleep(join(reeds(26, -1.35, -.62, 2.6, .85, 7), reeds(18, .75, 1.3, 2.7, .7, 7, seed=8)), .3 * float(step(1., 3., R)))
finish(im, light, np.zeros((H, W, 3), np.float32), fr, sun=.0)
