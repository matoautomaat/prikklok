# Film 2 painted, shot 3 (9.3 to 12.9): the drop falls into the black water, a crown stands up, one ring of light runs out. python3 crown.py x <out.png> [scale] [second]
import kit
kit.start(eye=[0, -.17, 1.55], look=[0, -.21, 0], fov=24, rest=9.62, sunx=-1.1, sun=(-.20, -.012, -1))
from kit import *
from wide import *
q = SEC - 9.3; up = np.sin(np.pi * np.clip(q / .75, 0, 1)) ** .8; R = .10 + .26 * min(q, .7) + max(0, q - .5) * .55
im = back(low='d99a86', high='2f4a7c'); im[..., :3] = gaussian_filter(im[..., :3], (3 * K, 3 * K, 0)) * (YY < hor)[..., None] + im[..., :3] * (YY >= hor)[..., None]
gx, gz = (np.nan_to_num(v, nan=99.) for v in ground(LAKE)); d = np.hypot(gx, gz); k = step(R + .10, R - .02, d) * (YY > hor); im[..., :3] = mix(im[..., :3], im[..., :3] * [.7, .95, 1.15] + [.02, .08, .14], k[..., None]); asleep(im, .9 * k); rose(im, .8); light = canvas(); ripple(im, light, 0, 0, R, 2)
def spout(a, h, lean, w):  # one tongue of the crown, thin glass: dark edges, light inside
    t = np.linspace(0, 1, 26); r = R * .62 + lean * t ** 1.4; P = np.stack([r * np.cos(a), LAKE + h * t * (1.5 - .5 * t), r * np.sin(a)], 1); x, y, _ = see(P); an = np.arctan2(np.gradient(y), np.gradient(x)); wd = w * (1 - .72 * t); m = [marks(P, wd, tones(np.full(26, .5 + .3 * np.cos(a - 2.4)), hexa('12305c', '2a6a9c', '6fb4d4', 'd4eef6'), [.3, .55, .8], .10), 'dab', an, 1.5, .85), marks(P + [w * .45, 0, .004], wd * .16, hexa('f4fbff')[0], 'dash', an, 5, .95), marks(P - [w * .55, 0, -.004], wd * .16, hexa('ffd08a')[0], 'dash', an, 5, .9)]; return -P[:, 2].mean(), np.concatenate(m), P[-1]
g = np.random.default_rng(3); T_ = [spout(a + g.normal(0, .05), up * g.uniform(.10, .165), .055 * up, .021) for a in np.linspace(0, 6.283, 15)[:-1]]; back_ = [m for m in T_ if m[0] > 0]; frnt = [m for m in T_ if m[0] <= 0]
def wall(sel, k):  # the thin skin between the tongues
    a = G.uniform(0, 3.1416, 900) + (3.1416 if sel else 0); h = G.random(900) ** 1.2; r = R * .62 + .035 * up * h; P = np.stack([r * np.cos(a), LAKE + h * .085 * up, r * np.sin(a)], 1); br.lay(im, marks(P, .010, tones(.25 + .5 * h + .2 * np.cos(a - 2.4), hexa('0e2a56', '24609a', '5aa6cc', 'cfeef8', 'ffe2b0'), [.25, .5, .72, .9], .12), 'dash', G.normal(0, .15, 900) + 1.571 * (G.random(900) < .6), 3., .55 * k))
wall(True, 1.); [br.lay(im, m[1]) for m in sorted(back_, key=lambda q: -q[0])]; wall(False, .8); [br.lay(im, m[1]) for m in sorted(frnt, key=lambda q: -q[0])]
P = np.array([m[2] for m in T_]) + g.normal(0, .012, (len(T_), 3)) + [0, .028 * up, 0]; P = np.concatenate([P, P * [1.25, 1, 1.25] + g.normal(0, .02, P.shape) + [0, .03 * up, 0], [[0, LAKE + .20 * up + .02, 0]]]); s = np.concatenate([g.uniform(.006, .013, len(P) - 1), [.021]])
for o, c in ((0, '1c4f86'), (.18, '5aa6cc')): br.lay(im, marks(P + [s.mean() * o, s.mean() * o, .002], s * (1 - o), hexa(c)[0], 'disc'))
br.lay(im, marks(P + np.stack([-s * .3, s * .35, s], 1), s * .34, hexa('ffffff')[0], 'disc')); br.lay(im, marks(P + np.stack([s * .3, -s * .45, s], 1), s * .4, hexa('ffcf86')[0], 'petal', .6, 1.6))
n = len(P); br.lay(light, marks(P, s * 2.2, hexa('fff2cc')[0], 'star', 0, 1, .7 * up)); br.lay(light, marks(np.array([[0, LAKE + .04, .02]]), .30, hexa('ffc878')[0], 'soft', 0, 1.6, .75 * up))
finish(im, light, NONE(), asleep(reeds(16, -.62, -.36, .9, .55, 9, seed=4)), sun=0.)
