# Film 2, painted: Elowen at the edge of the pond at sunrise. The picture the look was chosen with (docs/style/film2-route-b.jpg), and the example for every other shot.
#   python3 art/sky/film2_paint/shore.py <dir with her pictures> <out.png> [scale 1 = 1280 x 592] [second, 101 = the still]      her pictures: node art/sky/rose_her/shoot.cjs <dir> --layers --at 101 --h 1184 --w 2560
import kit
kit.start(eye=lambda t: [.06 + .06 * t, .95, 4.3], look=lambda t: [.06 + .06 * t, 1.13, 0], fov=24, rest=101)  # the same lens as `shore` in art/sky/rose_her/her.js
from kit import *
from land import *
HX = .50  # where she stands
# 7. close before the lens, out of focus: a blossoming twig and grass, dark, with burning edges
def front():
    im = canvas(); C = np.array([[1.05, 1.62, 2.4], [.93, 1.70, 2.4], [1.16, 1.50, 2.5], [.80, 1.77, 2.35], [1.1, 1.74, 2.4]]); C = np.repeat(C, 6, 0) + G.normal(0, .045, (30, 3)); r = np.full((30, 3), .045); p, P, v = crown(C, r, 700, .030, dense=9, sky=.1); br.lay(im, bough([1.3, 1.45, 2.4], [.70, 1.79, 2.35], .014, .006, -.02)); br.lay(im, p); n = 120; Q = C[G.integers(0, 30, n)] + G.normal(0, .035, (n, 3)); br.lay(im, marks(Q, .016, hexa('ffe0d6', 'f0a8b0', 'b98fb8')[G.integers(0, 3, n)], 'petal', G.uniform(-3, 3, n), 1.1))
    n = 260; x = np.concatenate([G.uniform(-1.1, -.35, 170), G.uniform(.55, 1.1, 90)]); P = np.stack([x, np.full(n, .56), G.uniform(1.9, 2.5, n)], 1); h = G.uniform(.12, .30, n) * (.6 + .8 * np.abs(x)); an = -1.45 + .5 * G.random(n) + .12 * wind(x * 2); Q = P + np.stack([np.cos(an) * h * .5, -np.sin(an) * h * .5, 0 * h], 1); a = marks(Q, h * .55, tones(G.random(n) * .9, GRASS, [.35, .6, .8, .93]), 'blade', an); a[:, 3] *= .32; br.lay(im, a); return blur(im, 6.5)
def strands(im, back):  # her loose hair on the wind: behind her head the broad locks, over it a few single hairs
    if back: return br.lay(im, np.concatenate([lock(np.array([HX + x, y, -.05]), l, w, u, d, 1) for x, y, l, w, u, d in LOCKS]))
    return br.lay(im, np.concatenate([lock(np.array([HX + .10, y, .05]), l, .0016, u, d, 0) for y, l, u, d in ((1.53, .55, .12, .1), (1.48, .47, -.03, 1.0), (1.56, .38, .21, -.4))]))
im = sky(); far(im); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); up = np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int); mir[:] = im[up]; mir[..., 3] = 1
mirror(True); keep = G.bit_generator.state; wood(mir); tree(mir); mirror(False); G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, blur(w, .7))
brink(im); tree(im); light = np.zeros((H, W, 4), np.float32); sparkle(light); petals(im, 70, -6, -.8, .022)
over(im, bank(-1.4, -.05, 9000, .24)); g = her(im, [HX, 1.50, 0], hair=lambda: strands(canvas(), True)); strands(im, False); over(im, bank(.05, 1.0, 9000, .37)); petals(im, 34, .3, 1.5, .017, .8)
finish(im, light, g, front())
