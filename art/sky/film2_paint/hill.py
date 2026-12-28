# Film 2 painted, shot 8 (30 to 31.75): the edge of light runs over the long hill to the lone blossom tree; behind it still blue. python3 hill.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [0, .62, 7.], look=lambda t: [.2 + .12 * t, 2.0, 0], fov=36, rest=31.0, sun=(-.60, .13, -1), sunx=-4)
from kit import *
from wide import *
q = (SEC - 30) / 1.75; im = sky(low='ffc58a', high='4a78b4', clouds=((.62, .30, .24, 44), (.80, .16, .18, 34), (.30, .20, .14, 20))); far(im, gap=-.4)
# a long shoulder: up from the left, a low top, and on to the right out of the picture
hill = lambda x, z: (1.75 / (1 + np.exp(-(np.asarray(x) + .6) / 1.15)) + .75 * np.exp(-((x - 3.6) / 2.6) ** 2) + .10 * np.maximum(0, np.asarray(x) - 5.) ** .9) * np.exp(-((z + 11.5) / 7.5) ** 2) + .12 * np.sin(x * .8 + z * .5) - .1; l = canvas(); lawn(l, -12., 5.2, 34000, half=17, hill=hill, h=.24); TX, TZ = 3.1, -11.
wd = canvas()
for i, (x, z, h, w, l_, kd) in enumerate(((-9.6, -10, 7.6, 2.9, .1, 1), (-7.6, -8, 6.6, 2.7, .12, 0), (-10.4, -6, 7.2, 2.8, .1, 2), (-6.2, -11, 5.0, 2.2, .1, 1))): m, p = oak(x, hill(x, z), z, h, w, 90 + i, l_, low=1.2, size=.13, n=8000, dense=2., kind=kd); br.lay(wd, m); foot(wd, x, hill(x, z), z + .2, .3); br.lay(wd, p)
f = lambda y: mix(1.02, -.10, q) + .34 * (y - .75) + .035 * np.sin(y * 31 + 1) + .02 * np.sin(y * 83)  # the edge of the light in the picture: it runs to the left and up
e = XX / W - f(YY / H); k = step(-.012, .022, e); sh = canvas(); t_ = np.linspace(0, 1, 60); P = np.stack([TX + .2 + 6.0 * t_, hill(TX + .2 + 6.0 * t_, TZ + 5.2 * t_) + .02, TZ + .2 + 5.2 * t_], 1); wdt = np.where(t_ < .42, .10 + .05 * t_, .25 + 1.15 * np.sin(np.pi * np.clip((t_ - .36) / .70, 0, 1)) ** .8); br.lay(sh, marks(P, wdt * .30, hexa('000000')[0], 'dash', .28, 3.4, 1.)); shade_ = blur(sh, 1.6)[..., 3] * .92
lit = np.clip(k * (1 - shade_), 0, 1); im_ = np.clip(l[..., :3] * [1.75, 1.45, .95] + [.20, .17, .02], 0, .97); l[..., :3] = mix(l[..., :3], im_, (lit * np.clip(.72 + .3 * np.sin(XX / W * 23 + YY / H * 31), 0, 1))[..., None]); ln = np.exp(-((e - .012) / .016) ** 2) * (1 - shade_); l[..., :3] = np.clip(l[..., :3] + ln[..., None] * [.40, .30, .10], 0, 1); asleep(l, .06 + .94 * lit); over(im, l)
asleep(wd, .10 + .55 * step(.42, .18, YY / H)); over(im, wd); t = canvas(); cherry(t, TX, hill(TX, TZ) + .18, TZ, 5.0, 2.9, 12, .05, 17000, .078); foot(t, TX, hill(TX, TZ) + .08, TZ + .3, .30, 260, .34); asleep(t, .15 + .85 * float(step(.25, .55, q))); over(im, t)
b = np.array([[x, hill(x, 1.2 - .2 * x) + .16, 1.2 - .2 * x] for x in np.linspace(2.6, 6, 26)]) + G.normal(0, .12, (26, 3)); bs = canvas(); br.lay(bs, crown(b, np.repeat(G.uniform(.14, .34, (26, 1)), 3, 1), 4200, .07, dense=2.6)[0]); asleep(bs, .3 + .7 * float(step(.2, .5, q))); over(im, bs)
light = canvas(); petals(im, 50, -9, 2, .05, x0=0, x1=9, y0=1, y1=5); birds(im, [(-.6, 4.6, -9, .26, 0), (.2, 5.0, -10, .22, 1.4), (-1.5, 5.2, -11, .20, 2.6)])
finish(im, light, NONE(), join(asleep(reeds(26, -2., -.9, 5., .95, 7, y=-.05), .1), reeds(18, 1.0, 2.0, 5., .7, 7, y=-.05, seed=9)), sun=.45 * q)
