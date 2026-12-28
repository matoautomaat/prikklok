# Film 2, painted, shot 11 (40.9 - 44.3): a deer in the high grass lifts its head against the sun and looks at us, its breath stands in the cold air.
#   python3 art/sky/film2_paint/deer.py . <out.png> [scale] [second, 43 = the still]
import sys, numpy as np, kit
kit.start(eye=lambda t: [.0, .62, 3.6], look=lambda t: [.0, .88, 0], fov=25, sun=(-.21, .150, -1), sunx=-1.6, lake=-.6, rest=43.)
from kit import *
from land import *
from creature import *
im = sky(clouds=((.70, .13, .20, 34), (.40, .30, .12, 20))); far(im, gap=-.20); im[:] = gaussian_filter(im, (1.2 * K, 1.2 * K, 0)); im[..., 3] = 1
def edge(im):  # the wood at both sides, a clearing of light between them
    C, r = [], []
    for x, z, h, w in ((3.4, -9, 6.5, 1.7), (4.8, -8, 7, 2.), (2.5, -12, 4.6, 1.4), (-4.6, -9, 6.5, 1.7), (-5.8, -8, 7, 2.), (-3.9, -12.5, 4.2, 1.3), (1.6, -15, 2.8, 1.3), (2.6, -7.5, 1.7, .9), (-3.6, -8, 1.5, .8)):
        k = 44; t = G.random(k); a = G.random(k) * 6.283; d = w * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** .7 * G.random(k) ** .5; C.append(np.stack([x + np.cos(a) * d, h * (.10 + .88 * t), z + np.sin(a) * d], 1)); r.append(np.repeat(G.uniform(.20, .60, (k, 1)), 3, 1) * [1.0, .86, 1.])
    C, r = np.concatenate(C), np.concatenate(r); br.lay(im, crown(C, r, 26000, .13, dense=1.4, name='mass', sky=.05, pal=WOOD, side=.30)[0]); return im
l = canvas(); edge(l); over(im, blur(l, 2.6))
yard = lambda x: -9. + .3 * np.sin(x * 1.3)
b = canvas(); m = 5200; x = G.uniform(-4.5, 4.5, m); z = -9 + 8.2 * G.random(m) ** .7; h = G.uniform(.25, .5, m); P = np.stack([x, -.25 + h * .3, z], 1); d = nearsun(P, 1.1); a = marks(P, h * .6, tones(.10 + .75 * d + .22 * G.random(m), GRASS, [.24, .40, .62, .88]), 'blade', -1.35 + .3 * G.normal(size=m) + .1 * wind(x, 0, z)); a[:, 3] *= .4; br.lay(b, a); over(im, blur(b, 2.2))
petals(im, 60, -6, -1.4, .020, .6, -2.4, 2.4, .2, 2.4)
# the deer: it stands across, its head turned to us
u = step(41.6, 42.8, SEC); HY = mix(1.02, 1.30, u) + .006 * np.sin(1.4 * T); X = .28
wag = .02 * np.sin(5 * T) * np.exp(-(T * 1.2) ** 2)
def deer(u, HY, wag):
    head = np.array([X - .44, HY, .16]); c = Creature(.035)
    V3 = lambda dx, dy, dz, r: (head[0] + dx, head[1] + dy, head[2] + dz, r)
    c.limb([(X + .60, .815, -.06, .118), (X + .52, .815, -.05, .150), (X + .34, .795, .0, .150), (X + .04, .80, .02, .152), (X - .13, .85, .04, .128)], 0)                      # body
    c.limb([(X - .13, .92, .05, .100), (X - .25, mix(.99, 1.06, u), .09, .064), V3(.055, -.050, -.050, .050)], 1)                              # neck
    c.limb([V3(.0, .018, -.035, .062), V3(-.003, .004, .012, .058)], 2); c.limb([V3(-.003, -.012, .030, .046), V3(-.008, -.060, .110, .029), V3(-.010, -.074, .138, .024)], 2)   # head, looking at us
    c.limb([V3(-.046, .050, -.045, .014), V3(-.100, .092 + wag, -.050, .030), V3(-.158, .128 + wag, -.050, .005)], 3); c.limb([V3(.044, .050, -.045, .014), V3(.098, .096, -.050, .030), V3(.150, .136, -.050, .005)], 3)  # ears
    c.limb([(X + .69, .88, -.08, .030), (X + .745, .80, -.09, .030), (X + .75, .74, -.09, .012)], 4)
    for lx, lz in ((X - .12, .10), (X - .05, -.06), (X + .56, .02), (X + .66, -.14)): c.limb([(lx, .68, lz, .075), (lx + .01, .40, lz, .034), (lx - .005, .05, lz, .022)], 5)
    return c, head
c, head = deer(u, HY, wag); like = deer(1., 1.30, 0.)[0].weigh()
FUR = hexa('553438', '8f5638', 'cf914c', 'ffe09c')
def fur(P, N, t):
    a = twotone(P, N, *FUR, turn=(-.12, .34), thin=.44); hd = t == 2; b = twotone(P, N, *hexa('7a4a36', 'a86a40', 'cf9656', 'ffe09c'), turn=(-.25, .50), thin=.13, wob=.03); a = np.where(hd[:, None], b, a); q = P - head
    a = np.where(((N[:, 1] < -.45) & (t < 2))[:, None], hexa('6b4a4c')[0], a); a = np.where((hd & (q[:, 1] < -.066 - .2 * (q[:, 2] - .10)) | hd & (q[:, 2] > .118) & (q[:, 1] < -.05))[:, None], hexa('d9b99c')[0], a); a = np.where(((t == 3) & (N[:, 2] > .35))[:, None], hexa('dd9a78')[0], a)
    spot = (t == 0) & (N[:, 1] > -.15) & (np.sin(P[:, 0] * 46 + 2 * np.sin(P[:, 1] * 30)) * np.sin(P[:, 1] * 52 + 1.5) > .78); a = np.where(spot[:, None], hexa('f3d9b0')[0], a); return np.clip(a * G.uniform(.93, 1.07, (len(P), 1)), 0, 1)
flow = lambda P, t: np.where((t == 1)[:, None], [.35, -1, 0], np.where((t == 2)[:, None], [.0, 1, -.9], np.where((t == 3)[:, None], [1, .5, 0], np.where((t == 5)[:, None], [0, -1, 0], [1, -.15, 0]))))
D = canvas(); c.paint(30000, lambda P, t: np.where(t == 2, .0058, np.where(t == 3, .0070, .0120)), fur, flow, im=D, like=like)
def dot(q, s, col, name='disc', long=1., an=0., cover=1.): br.lay(D, marks(np.array([head + q]), np.array([s]), hexa(col)[0], name, an, long, cover))
for sx in (-1, 1):
    e = np.array([sx * .0435 - .003, .000, .060]); dot(e + [0, .001, 0], .0165, '3a2224', long=1.25, an=.30 * sx); dot(e + [0, 0, .004], .0130, '150e18', long=1.15, an=.30 * sx); dot(e + [.001 * sx, -.005, .006], .0070, '8a5430', 'soft', 1.2, 0, .9); dot(e + [-.004, .005, .010], .0042, 'fff6dc'); dot(e + [sx * .003, .0155, .002], .0040, 'e3b27c', 'dab', 3.2, .35 * sx, .8)
dot(np.array([-.010, -.068, .166]), .0150, '1a1218', long=1.30); dot(np.array([-.013, -.062, .172]), .0040, 'c9b4b8', 'dab', 1.8); dot(np.array([-.010, -.090, .150]), .0035, '4a2c2c', 'dab', 4)
L = canvas(); glow = np.zeros((H, W, 3), np.float32); over(im, blur(D, .45)); 
n = 60; u_ = G.random(n); age = (u_ + T * .45) % 1; Pb = head + np.stack([-.02 - .16 * age + G.normal(0, .02, n) * age, -.07 + .05 * age + G.normal(0, .02, n) * age, .19 + .06 * age], 1); br.lay(L, marks(Pb, .018 + .06 * age, hexa('ffe9c4')[0], 'puff', G.uniform(-3, 3, n), 1.2, .13 * (1 - age) * np.minimum(1, age * 6))); over(im, blur(L, 2.))  # its breath
n = 80; Pm = np.stack([G.uniform(-1.8, 1.8, n), G.uniform(.2, 1.7, n), G.uniform(-3, .8, n)], 1) + np.stack([.06 * T + 0 * u_[0] * np.ones(n), .04 * np.sin(T + np.arange(n)), 0 * np.ones(n)], 1); light = canvas(); br.lay(light, marks(Pm, .006 * G.uniform(.5, 1.5, n), hexa('ffe2a4')[0], 'disc', 0, 1, .7 * pulse(n, .7)))
def meadow(z0, z1, n, h, base): return bank(z0, z1, n, h, line=lambda x: 0 * x - 9.)
kit.LAKE = -.42; over(im, meadow(.25, .75, 5200, .62, 0)); over(im, blur(meadow(.8, 1.4, 2600, .60, 0), 1.6)); petals(im, 14, .8, 1.8, .012, 1.2, -1.2, 1.2, .4, 1.5)
def front():
    l = canvas(); n = 190; x = np.concatenate([G.uniform(-.75, -.28, 110), G.uniform(.30, .75, 80)]); P = np.stack([x, np.full(n, .22), G.uniform(1.9, 2.4, n)], 1); h = G.uniform(.25, .52, n); an = -1.45 + .4 * G.random(n) + .12 * wind(x * 2); Q = P + np.stack([np.cos(an) * h * .5, -np.sin(an) * h * .5, 0 * h], 1); a = marks(Q, h * .55, tones(G.random(n) * .9, GRASS, [.35, .6, .8, .93]), 'blade', an); a[:, 3] *= .30; br.lay(l, a); return blur(l, 7)
finish(im, light, glow, front(), cover=gaussian_filter(D[..., 3], 1.5 * K))
