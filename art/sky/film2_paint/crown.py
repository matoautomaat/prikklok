# Film 2 painted, shot 3 (9.3 to 12.9): the drop falls into the black water, a crown stands up, one ring of light runs out. python3 crown.py x <out.png> [scale] [second]
import kit
kit.start(eye=[0, -.17, 1.55], look=[0, -.21, 0], fov=24, rest=9.62, sunx=-1.1, sun=(-.20, -.012, -1))
from kit import *
from wide import *
q = SEC - 9.3; up = np.sin(np.pi * np.clip(q / .75, 0, 1)) ** .8; fall = np.clip((q - .375) / .60, 0, 1); up = up if q < .375 else (1 - fall) ** 2 * (1 + 2 * fall); R = .10 + .26 * min(q, .7) + max(0, q - .5) * .55
im = back(low='d99a86', high='2f4a7c'); im[..., :3] = gaussian_filter(im[..., :3], (3 * K, 3 * K, 0)) * (YY < hor)[..., None] + im[..., :3] * (YY >= hor)[..., None]
gx, gz = (np.nan_to_num(v, nan=99.) for v in ground(LAKE)); d = np.hypot(gx, gz); k = step(R + .10, R - .02, d) * (YY > hor); im[..., :3] = mix(im[..., :3], im[..., :3] * [.7, .95, 1.15] + [.02, .08, .14], k[..., None]); asleep(im, .9 * k * (1 - .93 * step(9.9, 12.3, SEC)));  # the blue flares up in the ring and dies down again: the true colour comes in shot 4
rose(im, .8); light = canvas(); 
def ring(r, w, n, c, al, l): a = G.uniform(0, 6.283, n); rr = r + G.normal(0, w, n); br.lay(l, marks(np.stack([rr * np.cos(a), np.full(n, LAKE + .003), rr * np.sin(a)], 1), .0026 * G.uniform(.5, 1.5, n), hexa(c)[0], 'dash', 0, 6, al * G.uniform(.3, 1, n)))
ring(R * .66, .022, 900, '06122c', .55, im); ring(R, .010, 420, 'a8d4ee', .50, im); ring(R, .016, 260, 'ffdc9c', .42, light); ring(R * 1.32, .012, 260, '7fa8d8', .32, im); ring(R * 1.65, .014, 200, '7fa8d8', .20, im)  # rings that run out: a trough, a soft crest, two faint ones
g = np.random.default_rng(12); N = 15; A = np.arange(N) / N * 6.283 + g.normal(0, .13, N); HT = g.uniform(.05, .185, N); WD = g.uniform(.07, .15, N); LEAN = g.normal(0, .16, N)
turn = lambda a, b: np.angle(np.exp(1j * (a - b))); fing = lambda a: np.abs(turn(np.asarray(a)[:, None], A[None])) / WD[None]
wall = lambda a: .070 + .018 * np.sin(a * 3 + 1) + .010 * np.sin(a * 7 + 2) + .006 * np.sin(a * 19)
lip = lambda a: up * (wall(np.asarray(a)) + (HT[None] * np.exp(-fing(a) ** 1.35)).max(1))  # a low uneven wall, fingers of many heights that run to a point
R0 = R * .50
def sheet(a, v): a = np.asarray(a, float); h = lip(a); q = np.exp(-fing(a) ** 1.35); a2 = a + (q * LEAN[None]).sum(1) * v ** 2 * .6; y = h * (1.06 * v - .06 * v ** 4); r = R0 + .30 * y + 1.5 * y ** 2 + .006 * np.sin(a * 13) * v; return np.stack([r * np.cos(a2), LAKE + y, r * np.sin(a2)], 1)
def skin(a0, inner, n=30000):  # a thin sheet: the light stands under it and shines up through it; it is darker where it is thick, bright where it turns away from us
    a = a0 + G.uniform(0, 3.1416, n); v = G.random(n) ** .8; P = sheet(a, v); Q = sheet(a, v + .03); x, y, _ = see(P); x2, y2, _ = see(Q); side = np.abs(np.cos(a)) ** 3; vein = .5 + .5 * np.sin(a * 41 + 3 * np.sin(a * 9) + 2.2 * v); hh = P[:, 1] - LAKE
    val = (.05 + .55 * np.exp(-hh / .050) + .20 * vein * v + .16 * side + .30 * step(.90, 1., v)) * (.62 if inner else 1.); tear = np.sin(a * 23 + 1.3) * np.sin(v * 9 + a * 5) > .62 + .5 * (1 - v); c = tones(val, hexa('06142f', '0e3566', '1f6c9e', '5fb8d0', 'bfeef0', 'ffeec2'), [.13, .25, .40, .58, .80], .05); al = np.where(tear, 0, np.clip(.34 + .30 * vein * v + .35 * side + .5 * step(.86, 1., v), 0, .92)) * (.75 if inner else .85)
    l = canvas(); br.lay(l, marks(P, .0022 * G.uniform(.6, 1.5, n), c, 'dash', np.arctan2(y2 - y, x2 - x), 3.4, al, .5)); return l
def rim(l, a0, n=900):  # the torn edge: beads and broken threads, no line all round
    a = np.sort(a0 + G.random(n) * 3.1416); P = sheet(a, 0 * a + 1.); th = .0014 + .0038 * np.clip(np.sin(a * 31) * np.sin(a * 17 + 1), 0, 1) + .0022 * np.exp(-fing(a).min(1) ** 2); on = np.clip(.45 + .55 * np.sin(a * 11 + 2), .10, 1); br.lay(l, marks(P, th * 1.5, hexa('17507f')[0], 'disc', 0, 1, .55)); br.lay(l, marks(P + [-.001, .0012, .003], th * .75, hexa('f4fdff')[0], 'disc', 0, 1, on * .9)); return l
def bead(im, C, s, an=0., lg=1.): br.lay(im, marks(C[None], s, hexa('0d3262')[0], 'disc', an, lg)); br.lay(im, marks(C[None] + [s * .12, -s * .25, s], s * .70, hexa('4aa6c8')[0], 'disc', an, lg)); br.lay(im, marks(C[None] + [s * .15, -s * .52, 2 * s], s * .36, hexa('ffe0a0')[0], 'petal', 0, 1.7)); br.lay(im, marks(C[None] + [-s * .34, s * .38, 2 * s], s * .26, hexa('ffffff')[0], 'disc'))
if up > .012:  # it sinks away softly, no last picture jumps
    far_ = skin(3.1416, True); rim(far_, 3.1416); over(im, blur(far_, .5)); br.lay(light, marks(np.array([[0, LAKE + .03, 0]]), .16, hexa('ffd890')[0], 'soft', 0, 1.5, .50 * up)); br.lay(light, marks(np.array([[0, LAKE + .10, .02]]), .17, hexa('6fd0e8')[0], 'soft', 0, 1.1, .28 * up)); near_ = skin(0, False); rim(near_, 0); over(im, near_)
    for i in range(N):  # each finger pinches off its beads: a long neck, then round ones, small and large
        tip = sheet(A[i:i + 1], np.array([1.]))[0]; d = np.array([np.cos(A[i]), 0, np.sin(A[i])]); y = 0.; s = .0045 + .030 * HT[i]; bead(im, tip, s, -1.571 + .3 * d[0], 1.25)
        for k in range(g.integers(1, 4)): y += g.uniform(.016, .042); bead(im, tip + d * y * g.uniform(.3, .8) + [0, y * up, 0], s * g.uniform(.35, .85))
    n = 90; a = g.uniform(0, 6.283, n); r = R0 + g.gamma(2., .055, n); y = g.gamma(2., .055, n) * up; br.lay(im, marks(np.stack([r * np.cos(a), LAKE + y, r * np.sin(a)], 1), g.uniform(.0010, .0028, n), hexa('9fdcf0', 'ffffff', 'ffe2b0')[g.integers(0, 3, n)], 'disc', 0, 1, .85))
finish(im, light, NONE(), asleep(reeds(16, -.62, -.36, .9, .55, 9, seed=4)), sun=0.)
