# Film 2, painted, shot 12 (44.3 - 46.6): a kingfisher on a bent reed over the pond, blue against the gold; at 45.2 it dives.
#   python3 art/sky/film2_paint/fisher.py . <out.png> [scale] [second, 44.9 = the still]
import sys, numpy as np, kit
kit.start(eye=lambda t: [0, .30, 1.5], look=lambda t: [0, .315, 0], fov=20, sun=(-.24, .070, -1), sunx=-1.6, lake=0., rest=44.9)
from kit import *
from land import *
from creature import *
im = sky(clouds=((.70, .13, .20, 34), (.40, .30, .12, 20))); far(im, gap=-.24); mir = im.copy(); mir[:] = im[np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int)]; mir[..., 3] = 1
mirror(True); keep = G.bit_generator.state; wood(mir); mirror(False); G.bit_generator.state = keep; pond(im, mir); w = canvas(); wood(w); over(im, w); brink(im); im = blur(im, 5.5); im[..., 3] = 1
light = canvas(); n = 130; y = hor0 + (H * 1.0 - hor0) * G.random(n) ** .8; x = SX0 + G.normal(size=n) * .5 * H; P, k = lake(x, y); q = pulse(n, .6); s = (7 + 20 * G.random(n)) * K; br.lay(light, afloat(P, k, s, s, hexa('ffe2a4', 'ffffff', 'cfe4ff', 'ffd08a')[G.integers(0, 4, n)], 'disc', G.uniform(.2, .6, n) * (.35 + .65 * q)))
petals(im, 26, -2, -.5, .011, 1.4, -1., 1., .1, .7)
# the reed it sits on, and others beside it
B = np.array([.065, .300, 0.]); bob = .0025 * np.sin(2.6 * T); B[1] += bob
def stalk(im, x0, x1, top, z, w, lean, n=150):  # one long stalk in short strokes, with the sun on its left edge
    t = np.linspace(0, 1, n); P = np.stack([x0 + (x1 - x0) * t ** lean, -.05 + (top + .05) * (1 - (1 - t) ** 1.35), np.full(n, z)], 1); X_, Y_, _ = see(P); an = np.arctan2(np.gradient(Y_), np.gradient(X_)); ww = w * (1 - .75 * t); br.lay(im, marks(P, ww, tones(.38 + .2 * np.sin(t * 40), hexa('12323a', '1f5040', '3f7a42', '6f9a3c'), [.25, .42, .58]), 'dab', an, 4, 1, .8)); Q = P - [[1, 0, 0]] * (ww * .7)[:, None]; br.lay(im, marks(Q, ww * .28, hexa('fff0a8')[0], 'dab', an, 9, .9, .6))
def leaf_(im, x, y, z, l, w, an, v):  # a long reed leaf
    t = np.linspace(0, 1, 60); P = np.stack([x + l * t * np.cos(an), y + l * t * np.sin(an) - .5 * l * t ** 2.4 * abs(np.cos(an)), np.full(60, z)], 1); X_, Y_, _ = see(P); a = np.arctan2(np.gradient(Y_), np.gradient(X_)); ww = w * np.sin(np.pi * np.clip(t * .9 + .1, 0, 1)) ** .7 + .0004; br.lay(im, marks(P, ww, tones(v + .30 * t, GRASS, [.24, .40, .62, .88], .06), 'dab', a, np.maximum(2, l / 25 / ww), 1, .8)); br.lay(im, marks(P + [[0, 1, 0]] * (ww * .75)[:, None], ww * .22, hexa('f7e87c')[0], 'dab', a, np.maximum(4, l / 20 / ww), .85, .5))
for a in ((-.30, -.27, .52, -.35, .006, 1.6), (.36, .33, .60, -.30, .006, 1.5), (.30, .24, .47, -.2, .005, 1.8)): l = canvas(); stalk(l, *a); over(im, blur(l, 1.8))
l = canvas(); leaf_(l, -.29, .20, -.34, .26, .010, 1.0, .3); leaf_(l, .34, .22, -.3, .30, .011, 2.0, .35); leaf_(l, .33, .30, -.3, .22, .009, .9, .3); over(im, blur(l, 1.8))
stalk(im, .20, .046, .306 + bob, .012, .0048, 2.4); leaf_(im, .175, .10, 0, .20, .0085, 2.35, .32); leaf_(im, .185, .075, .01, .19, .009, .85, .38)
# the bird: it sits three quarters to us and looks along its bill to the left, down to the water
c = Creature(.012); b = lambda x, y, z, r: (B[0] + x, B[1] + y, B[2] + z, r); dive = step(45.05, 45.2, SEC)
c.limb([b(.018, .034, 0, .026), b(.004, .058, .002, .033), b(-.006, .080, .004, .027)], 0)                    # body
c.limb([b(-.012, .106, .008, .0265), b(-.022, .108, .010, .0245)], 1)                                          # head
c.limb([b(-.040, .104, .013, .0085), b(-.066, .097, .018, .0048), b(-.099, .088, .023, .0009)], 2)             # bill
c.limb([b(.010, .073, .024, .010), b(.032, .042, .019, .0125), b(.054, .012, .010, .0050)], 3)                 # wing
c.limb([b(.034, .020, .002, .013), b(.064, -.018, -.004, .0065)], 4)                                          # tail
c.limb([b(.000, .030, .010, .006), b(-.002, .006, .008, .0035)], 5)                                          # feet
R0 = np.array([B[0], B[1], B[2]])
def coat(P, N, t):
    p = P - R0; blue = twotone(P, N, *hexa('12407c', '1c74b4', '37b4d8', 'e8fff0'), turn=(-.15, .45), thin=.34); rust = twotone(P, N, *hexa('8e3e2a', 'cf6a2c', 'f29a3e', 'ffe6a0'), turn=(-.35, .30), thin=.34); belly = ((t == 0) & (p[:, 0] < .022 + .25 * (p[:, 1] - .05))) ; a = np.where(belly[:, None], rust, blue)
    hx, hy, hz = p[:, 0] + .017, p[:, 1] - .107, p[:, 2]; head = t == 1; cheek = head & (hy < .004) & (hx > -.012) & (hx < .017) & (hy > -.012); a = np.where(cheek[:, None], rust, a); white = head & ((hy < -.011) | (hx > .015) & (hy < .006)) ; a = np.where(white[:, None], twotone(P, N, *hexa('a9a6c4', 'ece2dc', 'fff6e4', 'fff6e4')), a)
    dots = head & (hy > .006) & (np.sin(P[:, 0] * 900) * np.sin(P[:, 1] * 800 + P[:, 2] * 500) > .45); a = np.where(dots[:, None], hexa('8fe6f0')[0], a); a = np.where((t == 2)[:, None], twotone(P, N, *hexa('141a26', '232c3c', '4a4a58', 'ffd48a'), thin=.4), a); wd = (t == 3) & (np.sin(P[:, 0] * 620 + 1) * np.sin(P[:, 1] * 560) > .62); a = np.where(wd[:, None], hexa('a6f0f0')[0], a); a = np.where((t == 5)[:, None], hexa('c8492c')[0], a); return np.clip(a * G.uniform(.92, 1.08, (len(P), 1)), 0, 1)
flow = lambda P, t: np.where((t == 1)[:, None], [1, .25, 0], np.where((t == 2)[:, None], [-1, -.25, .1], np.where((t == 3)[:, None], [.6, -1, 0], np.where((t == 4)[:, None], [.7, -1, 0], [.35, -1, 0]))))
D = canvas(); c.paint(17000, lambda P, t: np.where((t == 1) | (t == 2), .0021, .0032), coat, flow, im=D)
def dot(x, y, z, s, col, name='disc', long=1., an=0., cover=1.): br.lay(D, marks(np.array([R0 + [x, y, z]]), np.array([s]), hexa(col)[0], name, an, long, cover))
dot(-.0245, .1115, .0345, .0052, '0c0a12', long=1.06); dot(-.0262, .1134, .038, .0015, 'fffdf0'); dot(-.0235, .1095, .037, .0020, '6a4630', 'soft', 1, 0, .8); dot(-.0375, .1085, .031, .0030, 'f0a050', 'dab', 1.3)
over(im, blur(D, .45)); glow = np.zeros((H, W, 3), np.float32); petals(im, 5, .25, .5, .0055, .8, -.45, .45, .1, .6)
def front():  # reed leaves and a flower close before the lens
    l = canvas(); leaf_(l, -.36, .02, .62, .30, .016, 1.15, .25); leaf_(l, -.30, .0, .66, .24, .015, .80, .35); leaf_(l, .27, .03, .66, .26, .016, 1.75, .2); leaf_(l, .20, .02, .7, .16, .012, .95, .4); return blur(l, 8)
finish(im, light * (1 - D[..., 3:]), glow, front(), cover=gaussian_filter(D[..., 3], 1.5 * K))
