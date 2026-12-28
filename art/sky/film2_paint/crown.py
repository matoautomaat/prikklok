# Film 2 painted, shot 3 (9.3 to 12.9): the drop falls into the black water, a crown stands up, one ring of light runs out. python3 crown.py x <out.png> [scale] [second]
import kit
kit.start(eye=[0, -.17, 1.55], look=[0, -.21, 0], fov=24, rest=9.62, sunx=-1.1, sun=(-.20, -.012, -1))
from kit import *
from wide import *
q = SEC - 9.3; up = np.sin(np.pi * np.clip(q / .75, 0, 1)) ** .8; R = .10 + .26 * min(q, .7) + max(0, q - .5) * .55
im = back(low='d99a86', high='2f4a7c'); im[..., :3] = gaussian_filter(im[..., :3], (3 * K, 3 * K, 0)) * (YY < hor)[..., None] + im[..., :3] * (YY >= hor)[..., None]
gx, gz = (np.nan_to_num(v, nan=99.) for v in ground(LAKE)); d = np.hypot(gx, gz); k = step(R + .10, R - .02, d) * (YY > hor); im[..., :3] = mix(im[..., :3], im[..., :3] * [.7, .95, 1.15] + [.02, .08, .14], k[..., None]); asleep(im, .9 * k); rose(im, .8); light = canvas(); ripple(im, light, 0, 0, R, 2)
g = np.random.default_rng(3); N = 8; A = np.linspace(0, 6.283, N + 1)[:-1] + g.normal(0, .10, N); HT = g.uniform(.10, .19, N) * [1, .8, 1.1, .75, 1, .9, 1.15, .8]; WD = g.uniform(.17, .27, N)
turn = lambda a, b: np.angle(np.exp(1j * (a - b))); lip = lambda a: up * (.045 + (HT[None] * np.exp(-(turn(np.asarray(a)[:, None], A[None]) / WD[None]) ** 2)).sum(1))  # how high the water stands at each side: low skin, eight thick lips
def sheet(a, v): h = lip(a); r = R * .60 + .10 * up * v ** 2.6 * (h / .16) + .012 * np.sin(a * 5) * v; y = h * np.where(v < .86, v * 1.10, .946 - (v - .86) * .35); return np.stack([r * np.cos(a), LAKE + y, r * np.sin(a)], 1)
def skin(a0, inner, n=11000):
    a = a0 + G.uniform(-.08, 3.2216, n); v = G.random(n) ** .85; P = sheet(a, v); v_ = np.minimum(v, .84); x0_, y0_, _ = see(sheet(a, v_)); Q = sheet(a, v_ + .01); x, y, _ = see(P); x2, y2, _ = see(Q); flow = .5 + .5 * np.sin(a * 23 + v * 3 + 2 * np.sin(a * 7)); thick = np.exp(-(turn(a[:, None], A[None]) / WD[None] * 1.4) ** 2).max(1); val = (.06 + .16 * flow + .12 * v) if inner else (.12 + .34 * flow * thick + .20 * v ** 3 + .16 * np.exp(-(turn(a, 2.6) / .7) ** 2))
    o = np.argsort(v); m = marks(P, .0030 + .0022 * thick, tones(val, hexa('071a3c', '123f74', '2b78ac', '86c8dc', 'f2fbff'), [.16, .30, .46, .66], .05), 'dash', np.arctan2(y2 - y0_, x2 - x0_), 2.8, .85 if inner else .74, .7); l = canvas(); br.lay(l, m); return l
l = skin(0, False); l2 = canvas(); a = np.linspace(-.1, 3.24, 500) + 3.1416
def edge(l, a0, n=560):  # the curled rim: white where the light catches it, gold below
    a = np.linspace(a0 - .06, a0 + 3.20, n); P = sheet(a, 0 * a + .985); x, y, _ = see(P); an = np.arctan2(np.gradient(y), np.gradient(x)); t = np.clip(lip(a) / .16, .3, 1.2); br.lay(l, marks(P, .0065 * t, hexa('4fa6cc')[0], 'dash', an, 2.4)); on = np.clip(.35 + .9 * np.sin(a * 6.5 + 1) + .5 * np.sin(a * 17), .08, 1); br.lay(l, marks(P + [0, .002, .004], .0030 * t * on, hexa('ffffff')[0], 'dash', an, 3., .95)); br.lay(l, marks(P - [0, .008, -.004], .0018 * t * (np.sin(a * 9) > .3), hexa('ffc878')[0], 'dash', an, 3., .8)); return l
far_ = skin(3.1416, True); edge(far_, 3.1416); over(im, far_); br.lay(light, marks(np.array([[0, LAKE + .05, 0]]), .22, hexa('ffcf86')[0], 'soft', 0, 1.3, .55 * up)); near_ = skin(0, False); edge(near_, 0); over(im, near_, .93)
for i in range(N):  # drops that leave the lips: long at first, then round
    P0 = sheet(A[i:i + 1], np.array([.86]))[0]; d = np.array([np.cos(A[i]), 0, np.sin(A[i])])
    for k, (q_, s) in enumerate(((.025, .0115), (.058, .0085), (.088, .0055))):
        s = s * g.uniform(.7, 1.25) * (HT[i] / .14); C = P0 + d * q_ * .55 * up + [0, q_ * up * g.uniform(.8, 1.2), 0]; lg = 1.5 if k == 0 else 1.; an = -1.2 if d[0] > 0 else -1.9; br.lay(im, marks(C[None], s, hexa('0f3a70')[0], 'disc', an, lg)); br.lay(im, marks(C[None] + [s * .15, -s * .2, s], s * .72, hexa('3f94c4')[0], 'disc', an, lg)); br.lay(im, marks(C[None] + [-s * .35, s * .35, 2 * s], s * .30, hexa('ffffff')[0], 'disc')); br.lay(im, marks(C[None] + [s * .3, -s * .5, 2 * s], s * .30, hexa('ffcf86')[0], 'petal', .6, 1.7)); k == 0 and br.lay(light, marks(C[None], s * 2.6, hexa('fff2cc')[0], 'star', 0, 1, .55 * up))
finish(im, light, NONE(), asleep(reeds(16, -.62, -.36, .9, .55, 9, seed=4)), sun=0.)
