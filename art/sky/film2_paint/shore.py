# Film 2, painted: Elowen at the edge of the pond at sunrise. The picture the look was chosen with (docs/style/film2-route-b.jpg), and the example for every other shot.
#   python3 art/sky/film2_paint/shore.py <dir with her pictures> <out.png> [scale 1 = 1280 x 592] [second, 101 = the still]      her pictures: node art/sky/rose_her/shoot.cjs <dir> --layers --at 101 --h 1184 --w 2560
import kit
kit.start(eye=lambda t: [.06 + .06 * t, .95, 4.3], look=lambda t: [.06 + .06 * t, 1.13, 0], fov=24, rest=101)  # the same lens as `shore` in art/sky/rose_her/her.js
from kit import *
HX = .50  # where she stands
# 3. the dark wood at the right, behind her: one great mass with an edge full of light and holes
def wood(im):
    C, r = [], []
    TREES = ((3.1, -16, 5.4, 1.5), (4.6, -14, 8.2, 1.9), (6.6, -12.5, 9.4, 2.3), (8.8, -12, 9.0, 2.4), (1.7, -20, 4.0, 1.5), (5.6, -11, 4.2, 1.5), (.5, -25, 3.0, 1.7), (7.6, -10.5, 3.2, 1.4), (3.3, -12.5, 2.2, 1.1))
    for x, z, h, w in TREES:
        k = 40; t = G.random(k); a = G.random(k) * 6.283; d = w * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** .7 * G.random(k) ** .5; C.append(np.stack([x + np.cos(a) * d, h * (.14 + .84 * t), z + np.sin(a) * d], 1)); r.append(np.repeat(G.uniform(.26, .74, (k, 1)), 3, 1) * [1.0, .86, 1.])
    b = np.stack([np.linspace(-2.5, 12, 40), G.uniform(.0, .4, 40), np.linspace(-26, -9, 40)], 1); C, r = np.concatenate(C + [b]), np.concatenate(r + [np.tile([[.7, .62, .8]], (40, 1))]); m = [bough([x, LAKE + .5, z], [x + .3, h * .9, z], .06 * w, .03, 0, 40) for x, z, h, w in TREES]
    p, P, v = crown(C, r, 34000, .17, dense=1.15, name='mass', sky=.05, pal=WOOD, side=.30); kit.MIRROR or br.lay(im, np.concatenate(m)); br.lay(im, p); return im
TX = .34
# 4. the old tree at the left leans over the water; under its leaves the sun looks through
def tree(im):
    bough = lambda a, b, *k: kit.bough(np.add(a, [TX, 0, 0]), np.add(b, [TX, 0, 0]), *k); t = [bough([-3.05, -.4, -1.6], [-2.55, 1.5, -1.9], .27, .19, .05), bough([-2.55, 1.45, -1.9], [-1.7, 2.65, -2.3], .18, .10, -.05), bough([-1.75, 2.6, -2.3], [.4, 3.02, -2.9], .10, .035, -.05), bough([-2.55, 1.4, -1.9], [-3.6, 2.7, -2.], .15, .07), bough([-2.2, 2.0, -2.1], [-1.0, 2.36, -2.5], .07, .02, -.05), bough([-1.0, 2.86, -2.5], [-.25, 2.50, -2.7], .035, .012, -.05)]
    E = np.array([[-3.6, 2.7, -2.], [-3.0, 2.95, -2.2], [-2.4, 2.85, -2.2], [-1.8, 2.95, -2.4], [-1.2, 2.98, -2.5], [-.6, 3.1, -2.7], [.1, 3.12, -2.8], [.7, 3.2, -3.], [1.5, 3.3, -3.1], [-3.4, 2.2, -1.9], [-2.0, 3.0, -2.3]]); k = 9; C = np.repeat(E, k, 0) + G.normal(size=(len(E) * k, 3)) * [.34, .15, .34]; r = np.repeat(G.uniform(.11, .30, (len(C), 1)), 3, 1) * [1.25, .80, 1.1]
    tw = np.concatenate([mix(np.array(a), np.array(b), np.linspace(lo, 1.04, q)[:, None]) for a, b, lo, q in (([-2.2, 2.0, -2.1], [-1.0, 2.36, -2.5], .30, 24), ([-1.0, 2.86, -2.5], [-.25, 2.50, -2.7], .0, 16), ([-2.55, 1.4, -1.9], [-3.6, 2.7, -2.], .45, 14))]); tw = np.concatenate([tw, tw + [.05, -.10, 0]]) + G.normal(size=(len(tw) * 2, 3)) * [.10, .07, .10]; C = np.concatenate([C, tw]); r = np.concatenate([r, np.repeat(G.uniform(.035, .10, (len(tw), 1)), 3, 1) * [1.5, .8, 1.2]])
    C = np.concatenate([C, G.normal(size=(16, 3)) * [.30, .10, .15] + [-3.0, .0, -1.3]]) + [TX, 0, 0]; r = np.concatenate([r, np.full((16, 3), .085)]); p, P, v = crown(C, r, 19000, .058, dense=3.4, sky=.05); br.lay(im, np.concatenate(t)); br.lay(im, p)
    n = 1500; w = (np.sin(C[:, 0] * 5.1 + 1) + np.sin(C[:, 1] * 7 + C[:, 2] * 4) > .1) * r[:, 0] ** 2 * (C[:, 1] > 1.9) + 1e-6; i = G.choice(len(C), n, p=w / w.sum()); N = G.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1)[:, None]; Q = C[i] + N * r[i] * 1.03; v = through(Q, C, r, 3.); c = tones(v, hexa('3e4270', '7d6a96', 'f0a59a', 'ffe6cc'), [.12, .36, .66]); return br.lay(im, marks(Q, .030 * G.uniform(.6, 1.2, n), c, 'petal', G.uniform(-3, 3, n), 1, 1, .6))
def brink(im):  # reeds and stones at the foot of the wood
    n = 2600; x = G.uniform(-2.5, 9, n); z = -26 + 17 * (x + 2.5) / 14.5 + .75 + G.normal(0, .22, n) + .35 * np.sin(x * 2.1); h = G.uniform(.12, .46, n) * (.45 + .9 * np.abs(np.sin(x * 1.9) * np.sin(x * .7 + 1))); an = -1.5 + G.normal(.12, .22, n) + .10 * wind(x, 0, z); P = np.stack([x, LAKE + h * .42, z], 1); d = nearsun(P, .9); a = marks(P, h * .55, tones(.06 + .5 * d + .62 * G.random(n) ** 4, WOOD[:5], [.14, .28, .50, .75]), 'blade', an); a[:, 3] *= .5; br.lay(im, a)
    k = 420; j = G.integers(0, n, k); Q = P[j]; Q[:, 1] = LAKE - .01; Q[:, 2] += .35; return br.lay(im, marks(Q, .018, hexa('7fa6ac', 'ffe9ae', '4f7f92')[G.integers(0, 3, k)], 'dash', 0, 12, .7))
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
