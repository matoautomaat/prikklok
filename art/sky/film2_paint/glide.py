# Film 2, painted, shot 15 (54.4 - 61.6): she glides over the pond at sunrise, her fingertips draw a line in the water.
#   python3 art/sky/film2_paint/glide.py <dir with her pictures> <out.png> [scale] [second]      her pictures: shoot.cjs <dir> --layers --at 60 --h 1184 --w 2560 (with the picture the water shows)
import json, sys, numpy as np, kit
from land_lens import Lens
kit.start(eye=lambda t: Lens.glide(60 + t)[0], look=lambda t: Lens.glide(60 + t)[1], fov=30, sun=(-.36, .075, -1), sunx=-4, lake=0., rest=60.)
from kit import *
import land
from land import *
SKYFAR = ((-150, 0, 13, 'b9b48f', 'f6d998', 1500, 1.7), (-95, 0, 12, '7f9c8c', 'd9cf84', 2300, 1.3), (-58, 0, 9.5, '2f6468', '8fa656', 4200, .75))
im = sky(); far(im, SKYFAR, gap=-.30); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); mir = im.copy(); mir[:] = im[np.clip(np.round(2 * hor - np.arange(H)), 0, H - 1).astype(int)]; mir[..., 3] = 1
mirror(True); keep = G.bit_generator.state; wood(mir); mirror(False); G.bit_generator.state = keep
q = np.asarray(Image.open(f'{HER}/mirror{T0}.png').resize((W, H), Image.LANCZOS), np.float32) / 255; over(mir, blur(q, 1.5), .95); light = canvas(); wide_pond(im, mir, (-5.6, -4.2, -2.8, -1.2, .3, 1.6), light); Q2 = np.stack([map_coordinates(q[..., i], (YY + 3 * K * np.sin(YY / K * .16 + 3 * T), XX + (2 + 7 * np.clip(YY / H - .7, 0, 1) * 4) * K * np.sin(YY / K * .33 - 4 * T + np.sin(XX / K * .02) * 2)), order=1) for i in range(4)], -1); over(im, blur(Q2, 1.2), .46 * step(.62, .75, YY / H) * (1 - .6 * step(.8, 1., YY / H))); w = canvas(); wood(w); over(im, blur(w, 1.2)); brink(im)
# where her fingers touch: rings that run out, and the line she draws behind her
fx, fz = Lens.path(SEC); D = lambda s: np.array(Lens.path(s)); cam = json.load(open(f'{HER}/cam.json'))[T0]; tip = np.array(min(cam['tips'], key=lambda q: q[1])) * [1, 0, 1]; OFF = 59.6; up_ = max(0., SEC - OFF); at_ = min(SEC, OFF); u_ = D(at_) - D(at_ - .1); u_ /= np.linalg.norm(u_)  # at 59.6 her hand leaves the water: the rings and the line stay where it was
if up_ > 0: tip = np.array([.232, 0, -2.495])
def ring(c, r, n, size, cover): a = G.uniform(0, 6.283, n); P = np.stack([c[0] + np.cos(a) * r, 0 * a, c[2] + np.sin(a) * r], 1); k = see0(P)[2]; return afloat(P, k, size * FOC / k * G.uniform(1.5, 4, n), size * FOC / k * .5, hexa('ffffff', 'ffe6a8', 'd8c8ff')[G.integers(0, 3, n)], 'dash', cover * (.35 + .65 * np.clip(-np.cos(a - 2.4), 0, 1)), .5)
for r_, c_ in ((.05, 1.), (.12, .95), (.21, .8), (.33, .55), (.48, .35)): br.lay(im, ring(tip, r_ + .16 * up_, 260, .011, c_ * np.exp(-.55 * up_)))
for t_, x_, z_ in ((60.2, .472, -2.113), (60.7, .655, -1.785), (61.2, .837, -1.458)):  # three drops from her fingers
    a_ = SEC - t_; br.lay(im, ring([x_, 0, z_], .014 + .20 * max(0., a_), 200, .011, 1. * np.exp(-1.0 * max(0., a_)) * (a_ >= 0))); y_ = .125 - 4.9 * (a_ + .16) ** 2; br.lay(im, marks(np.array([[x_, max(y_, .0), z_]]), .0065, hexa('fff4dc')[0], 'dab', np.pi / 2, 1.8, .95 * (-.16 <= a_ < 0)))
n = 900; s_ = G.random(n) ** .8 * 2.6; w_ = G.normal(size=n) * .012 + np.sign(G.random(n) - .5) * .10 * s_; P = tip - np.stack([u_[0] * s_ - u_[1] * w_, 0 * s_, u_[1] * s_ + u_[0] * w_], 1); k = see0(P)[2]; br.lay(im, afloat(P, k, .020 * FOC / k, .0045 * FOC / k, hexa('ffffff', 'ffe6a8', 'cdbcff')[G.integers(0, 3, n)], 'dash', .9 * (1 - s_ / 2.7) * np.exp(-.5 * up_), .5))
def lilies(im, places):  # flat round leaves on the water, some with a flower
    for x, z, r, f in places:
        n = 60; a = G.uniform(.35, 6.0, n); d = np.sqrt(G.random(n)) * .82; P = np.stack([x + np.cos(a) * r * d, 0 * a + .004, z + np.sin(a) * r * d], 1); z_ = see(P)[2]; m = marks(P, r * .30, tones(.30 + .30 * np.sin(a + 2) + .25 * nearsun(P, .8), LEAF[1:5], [.22, .46, .72]), 'dab', G.normal(0, .15, n), 1.3); m[:, 3] *= .45; br.lay(im, m)
        n = 34; a = np.linspace(2.2, 5.6, n); P = np.stack([x + np.cos(a) * r, 0 * a + .006, z + np.sin(a) * r], 1); m = marks(P, r * .10, hexa('dfe58a')[0], 'dash', 0, 1.6, .75); m[:, 3] *= .3; br.lay(im, m)
        if f:
            for ring_, (n, up, l) in enumerate(((9, .25, .085), (7, .75, .075), (5, 1.15, .055))): a = np.linspace(0, 6.283, n, endpoint=False) + ring_ * .4; P = np.stack([x + np.cos(a) * l * np.cos(up) * .6, 0 * a + .03 + l * np.sin(up) * .8, z + np.sin(a) * l * np.cos(up) * .6 - ring_ * .001], 1); m = marks(P, l * .62, tones(.55 - .35 * np.cos(a - .3) + .1 * ring_, hexa('9a78b8', 'e79ab4', 'ffd9cf', 'fff3dc'), [.25, .5, .8]), 'petal', np.arctan2(-np.sin(up) - .15, np.cos(a) * np.cos(up)), 1); m[:, 3] *= .62; br.lay(im, m)
lilies(im, ((2.35, -5.2, .22, 1), (2.75, -4.7, .19, 0), (2.0, -4.6, .17, 0), (1.95, -2.3, .17, 1), (2.15, -1.9, .15, 0), (1.62, -1.95, .13, 0), (-1.5, -4.2, .2, 0), (-1.75, -3.8, .18, 1)))
petals(im, 60, -9, -3.4, .022, 0., -4, 4.5, .1, 2.6)
body = alpha(); shade = canvas(); g = her(im, [fx + .1, .95, fz + .35], reach=(.13, .13), light=(.92, .86, .90)); g[H // 3:] += gaussian_filter(np.asarray(Image.open(f'{HER}/mirror{T0}.png').convert('RGBA').resize((W, H)), np.float32)[..., 3] / 255, 14 * K)[H // 3:, :, None] * np.array([.16, .07, .30], np.float32); petals(im, 16, -1.8, -.6, .015, .8, -1., 2., .3, 1.5)
def front():  # reeds and a blossoming twig before the lens
    l = canvas(); n = 220; L_ = [(np.array(Lens.glide(60 + t)[0]), side) for t, side in ((-5.6, -.86), (-5.6, -1.02), (1.6, .47), (1.9, .52))]; i = G.integers(0, len(L_), n); P = np.array([L_[q][0] + [L_[q][1], -.44, -1.05] for q in i]) + G.normal(size=(n, 3)) * [.05, .012, .06]; x = P[:, 0]; h = G.uniform(.16, .40, n); an = -1.45 + .5 * G.random(n) + .12 * wind(x * 2); Q = P + np.stack([np.cos(an) * h * .5, -np.sin(an) * h * .5, 0 * h], 1); a = marks(Q, h * .55, tones(G.random(n) * .9, GRASS, [.35, .6, .8, .93]), 'blade', an); a[:, 3] *= .32; br.lay(l, a); return blur(l, 6.5)
finish(im, light * (1 - body[..., None]), g, front(), cover=gaussian_filter(body, 1.5 * K))
