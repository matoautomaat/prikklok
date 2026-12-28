# Film 2 painted, shot 8 (30 to 31.75): the edge of light runs up the hill to the lone blossom tree. python3 hill.py x <out.png> [scale] [second]
import kit
kit.start(eye=lambda t: [0, .55, 7.], look=lambda t: [.2 + .12 * t, 2.35, 0], fov=36, rest=31.1, sun=(-.52, .20, -1), sunx=-4)
from kit import *
from wide import *
q = (SEC - 30) / 1.75; im = sky(low='ffc58a', high='4a78b4', clouds=((.62, .30, .24, 44), (.80, .16, .18, 34), (.30, .20, .14, 20))); far(im, gap=-.4)
hill = lambda x, z: 4.0 * np.exp(-((x - 2.6) / 5.6) ** 2 - ((z + 11) / 6.5) ** 2) - .1; l = canvas(); lawn(l, -11.3, 5.2, 30000, half=15, hill=hill, h=.26); over(im, l)
wood_ = canvas()
for i, (x, z, h, w, l_) in enumerate(((-8.6, -9, 6.6, 2.8, .1), (-10.6, -6, 6.2, 2.6, .1), (10.8, -7, 6., 2.6, -.1))): m, p = oak(x, hill(x, z), z, h, w, 90 + i, l_, low=1.2, size=.13, n=8000, dense=2.); br.lay(wood_, m); foot(wood_, x, hill(x, z), z, .3); br.lay(wood_, p)
over(im, wood_); t = canvas(); cherry(t, 2.8, hill(2.8, -10.5) + .16, -10.5, 5.4, 3.0, 12, -.05, 17000, .08); foot(t, 2.8, hill(2.8, -10.5) + .10, -10.2, .30, 260, .34); over(im, t)
e = (XX / W * 1.1 - .55) * .75 + (H * .86 - YY) / H * 1.15 + .02 * np.sin(XX / W * 40); k = step(q * 1.5 - .42 + .10, q * 1.5 - .42 - .06, e - .0); top = step(.52, .30, YY / H) * .55; asleep(im, np.clip(np.maximum(k, top), .06, 1)); ln = np.exp(-((e - (q * 1.5 - .42)) / .035) ** 2) * (l[..., 3] > .5); land = l[..., 3] * (wood_[..., 3] < .4) * k; im[..., :3] = mix(im[..., :3], np.clip(im[..., :3] * [1.55, 1.30, 1.0] + [.13, .10, .03], 0, .96), (land * np.clip(.55 + .5 * np.sin(XX / W * 9 + YY / H * 14), .2, 1))[..., None]); im[..., :3] = np.clip(im[..., :3] + ln[..., None] * [.42, .30, .10], 0, 1)
light = canvas(); petals(im, 50, -9, 2, .05, x0=-2, x1=8, y0=1, y1=6); birds(im, [(-1.8, 5.0, -9, .26, 0), (-1.0, 5.4, -10, .22, 1.4), (-2.7, 5.6, -11, .20, 2.6)])
finish(im, light, NONE(), join(reeds(26, -2., -.9, 5., .95, 7, y=-.05), reeds(18, .9, 2.0, 5., .7, 7, y=-.05, seed=9)), sun=.55 * q)
