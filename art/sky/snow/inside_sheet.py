#!/usr/bin/env python3
"""The palace of ice, inside: the one painted sheet of the great hall and the sky terrace. Every pattern is made here with numbers, nothing is taken from outside.
    python3 art/sky/snow/inside_sheet.py            ->  web/sky/assets/snow_inside.webp  (1024 x 1024; colour = the paint, alpha = how much of the light comes from inside)
The places of the pictures on the sheet are CELLS in web/sky/echo/snow/inside.js: the same list as here."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 2  # painted twice as large, then made smaller
CELLS = dict(lotus=(0, 0, 512, 512), tile=(512, 0, 256, 256), screen=(768, 0, 256, 512), moonwin=(512, 256, 256, 256), mural=(0, 512, 384, 512), coffer=(384, 512, 256, 256),
             shaft=(384, 768, 256, 256), petal=(640, 512, 192, 256), ice=(832, 512, 192, 192), gold=(832, 704, 192, 64), frieze=(640, 768, 384, 128), rail=(640, 896, 192, 128), moon=(832, 896, 192, 128))
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
NIGHT, DEEP, SEA, JADE, PALE, MILK, SNOW = map(rgb, ('#123058', '#1d4d80', '#3a80ae', '#7cbcd4', '#b4dfea', '#dcf1f4', '#fbffff')); ROSE, HONEY, GOLD, AMBER = map(rgb, ('#f3cfd8', '#ffd58a', '#f4c36a', '#e88e3c'))
mix = lambda a, b, k: a + (b - a) * (k[..., None] if isinstance(k, np.ndarray) else k)
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
blur = lambda m, r: np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255
def grid(w, h): x, y = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); return x, 1 - y  # y goes up
def noise(w, h, n, seed, wrap=True):
    r = np.random.default_rng(seed); a = np.zeros((h, w))
    for k in range(4):
        m = n * 2 ** k; g = r.random((m, m)); g = np.concatenate([g, g[:, :1]], 1); g = np.concatenate([g, g[:1]], 0); a += np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255 / 2 ** k
    return (a - a.min()) / (a.max() - a.min())
def relief(h, depth=3.):  # light from above, a little from the left
    gy, gx = np.gradient(h * depth); return np.clip(.5 + (gy * 1.0 + gx * .45) * 6, 0, 1)
def carve(base, h, depth=3., hi=SNOW, lo=DEEP, a=.62):
    r = relief(h, depth); out = mix(base, hi, np.clip(r - .5, 0, .5) * 2 * a); return mix(out, lo, np.clip(.5 - r, 0, .5) * 2 * a)
def voronoi(w, h, seeds, per=(1, 1), asp=1.):  # straight cracks: how far to the nearest border, and which stone
    x, y = grid(w, h); P = [(sx + i, sy + j, k) for k, (sx, sy) in enumerate(seeds) for i in ((-1, 0, 1) if per[0] else (0,)) for j in ((-1, 0, 1) if per[1] else (0,))]; d1 = np.full(x.shape, 9.); d2 = d1.copy(); q1 = np.zeros(x.shape + (2,)); q2 = q1.copy(); who = np.zeros(x.shape, int)
    for sx, sy, k in P:
        d = (x - sx) ** 2 + ((y - sy) * asp) ** 2; a = d < d1; b = ~a & (d < d2); d2 = np.where(a, d1, np.where(b, d, d2)); q2 = np.where(a[..., None], q1, np.where(b[..., None], (sx, sy * asp), q2)); d1 = np.where(a, d, d1); q1 = np.where(a[..., None], (sx, sy * asp), q1); who = np.where(a, k, who)
    return (d2 - d1) / (2 * np.maximum(1e-6, np.hypot(*(q2 - q1).transpose(2, 0, 1)))), who
def plum(w, h, cx, cy, r, asp=1., turn=0.):  # a blossom with five round petals: (petals, heart)
    x, y = grid(w, h); m = np.zeros(x.shape); e = m.copy()
    for ox in (-1, 0, 1):
        for oy in (-1, 0, 1):
            dx, dy = x - cx - ox, (y - cy - oy) * asp
            for i in range(5):
                a = turn + i * math.tau / 5; m = np.maximum(m, 1 - np.hypot(dx - math.sin(a) * r * .56, dy - math.cos(a) * r * .56) / (r * .46))
            e = np.maximum(e, 1 - np.hypot(dx, dy) / (r * .3))
    return np.clip(m, 0, 1), np.clip(e, 0, 1)
def seeds(n, s, far): # scattered, not too near each other, going on over the border
    r = np.random.default_rng(s); L = []
    for _ in range(9000):
        p = r.random(2)
        if all(np.hypot(*((abs(p - q) + .5) % 1 - .5 if False else np.minimum(abs(p - q), 1 - abs(p - q)))) > far for q in L): L.append(p)
        if len(L) == n: break
    return [tuple(p) for p in L]
sheet = np.zeros((1024, 1024, 4))
def put(name, col, glow=0.):
    x, y, w, h = CELLS[name]; a = np.dstack([np.clip(col, 0, 1), np.broadcast_to(np.clip(glow, 0, 1), col.shape[:2])]); im = [Image.fromarray((a[..., k] * 255).astype('uint8')).resize((w, h), Image.LANCZOS) for k in range(4)]; sheet[y:y + h, x:x + w] = np.dstack([np.asarray(i, float) / 255 for i in im])
size = lambda n: (CELLS[n][2] * S, CELLS[n][3] * S)
def ice(w, h, seed, a, b): # clear ice: clouds in the depth, a few long white cracks, bubbles
    n = noise(w, h, 3, seed); c = mix(a, b, n ** 1.4); d, k = voronoi(w, h, seeds(9, seed + 5, .2)); c = mix(c, SNOW, .30 * step(.010, .0, d) * step(.45, .8, noise(w, h, 4, seed + 1))); c = mix(c, a * .86, .25 * (np.random.default_rng(seed).random(40)[k])); x, y = grid(w, h); r = np.random.default_rng(seed + 9)
    for _ in range(26): X, Y, R = r.random(), r.random(), .004 + r.random() * .009; q = np.hypot(x - X, (y - Y) * h / w) / R; c = mix(c, SNOW, .5 * step(1.1, .7, q) * step(.2, .8, q))
    return c

# ---- the great lotus of the floor: one tenth of a circle, from r 2.82 to r 7.1. Three wreaths of petals, frozen in dark clear ice, with a thin line of gold
w, h = size('lotus'); u, v = grid(w, h); R0, R1 = 2.82, 7.1; r = R0 + (R1 - R0) * v; col = ice(w, h, 3, NIGHT, DEEP) ; col = mix(col, SEA, .22 * step(4, 7, r)); glow = np.zeros(u.shape)
def wreath(a, b, wide, off, c0, c1, gold, tip=.62, n=1):
    global col, glow
    for k in (-2, -1, 0, 1, 2, 3):
        t = (u - off - k) / n; s = np.clip((r - a) / (b - a), 0, 1); half = wide * np.sin(np.pi * np.clip(s, 0, 1) ** tip) ** .8 * (1 - .28 * s); d = half - abs(t); arc = d * r * math.tau / 10; ins = step(0, .015, arc) * (r > a) * (r < b); q = abs(t) / np.maximum(half, 1e-3)
        c = mix(c0, c1, s ** 1.2); c = mix(c, SNOW, .55 * step(.5, 1, q) * s); c = mix(c, SNOW, .30 * (np.cos(t / wide * 38) * .5 + .5) ** 6 * step(0, .4, s) * step(1, .5, s)); c = mix(c, SNOW, .5 * step(.035, .0, abs(t) * r * .63) * step(.02, .3, s) * step(.95, .6, s))
        col = mix(col, mix(col, c, .86), ins); line = step(.055, .03, arc) * ins; col = mix(col, gold, line * .9); glow = np.maximum(glow * (1 - ins * .9), line * .42)
wreath(3.0, 6.72, .56, .5, DEEP, PALE, GOLD, .74); wreath(2.6, 5.85, .47, 0, SEA, MILK, GOLD, .72); wreath(2.3, 4.7, .36, .5, JADE, SNOW, HONEY, .7)
for R, t in ((6.86, .03), (7.02, .05), (2.92, .05)): k = step(t, t * .5, abs(r - R)); col = mix(col, GOLD, k * .9); glow = np.maximum(glow, k * .45)
b = step(6.72, 6.76, r) * step(7.0, 6.97, r); m = step(.5, .3, abs(((u * 10) % 1) - .5) + abs(r - 6.88) * 3.4); 
put('lotus', col, glow)

# ---- the floor round it: cracked ice with plum blossom
w, h = size('tile'); L = seeds(15, 8, .19); d, k = voronoi(w, h, L); rr = np.random.default_rng(4).random((20, 2)); col = ice(w, h, 12, NIGHT, DEEP); col = mix(col, SEA, .42 * rr[k, 0]); col = mix(col, PALE, .5 * step(.018, .009, d)); col = mix(col, SNOW, .9 * step(.007, .003, d)); glow = np.zeros(d.shape)
for cx, cy, R, t in ((.22, .3, .10, .2), (.71, .62, .115, .9), (.42, .86, .07, 1.7), (.9, .13, .075, .5)): p, e = plum(w, h, cx, cy, R, 1, t); col = mix(col, mix(PALE, SNOW, p), step(0, .06, p)); col = mix(col, GOLD, step(0, .3, e)); glow = np.maximum(glow, .4 * step(0, .3, e))
put('tile', col, glow)

# ---- a window: honey light behind a carved screen of ice; under it a panel with waves
w, h = size('screen'); x, y = grid(w, h); asp = 2.; Y = y * asp; col = ice(w, h, 31, JADE, MILK); glow = np.zeros(x.shape)
pane = (x > .1) & (x < .9) & (Y > .52) & (Y < 1.9); soft = lambda a, b, c, d, t: step(a, a + t, x) * step(b, b - t, x) * step(c, c + t, Y) * step(d, d - t, Y); P = soft(.09, .91, .5, 1.91, .012)
g = np.exp(-(((x - .5) / .5) ** 2 + ((Y - 1.15) / .8) ** 2)); lamp = mix(mix(AMBER, GOLD, step(.15, .55, g)), rgb('#fff3cf'), step(.5, 1., g)); d, k = voronoi(w, h, [(a, b) for a, b in seeds(38, 77, .118)], (0, 0), asp); hue = np.random.default_rng(6).random(50)[k]; lamp = lamp * (.86 + .2 * hue)[..., None]
bar = step(.021, .013, d); ring = np.zeros(x.shape); r0 = np.hypot(x - .5, Y - 1.22); ring = np.maximum(ring, step(.03, .02, abs(r0 - .27))); inner = step(.25, .24, r0); d2, k2 = voronoi(w, h, [(.5, .61)] + [(.5 + .2 * math.sin(i * math.tau / 5), .61 + .1 * math.cos(i * math.tau / 5)) for i in range(5)], (0, 0), asp); bar = np.where(inner > .5, 0, bar)
H = np.maximum(bar, ring); p, e = plum(w, h, .5, .61, .2, asp, 0); H = np.maximum(H, inner * step(0, .07, p) * step(.26, .16, p)); heart = inner * step(0, .3, e); H = np.maximum(H, heart)
for cx, cy, R in ((.2, .87, .085), (.8, .87, .085), (.2, .35, .085), (.8, .35, .085)): q, e = plum(w, h, cx, cy, R, asp, .3); H = np.maximum(H, step(0, .1, q))
wood = mix(PALE, SNOW, blur(H, 3)); inside = mix(lamp, carve(wood, blur(H, 2.5), 5, SNOW, SEA), H); col = mix(col, inside, P); glow = P * (1 - H * .86)
F = np.zeros(x.shape); F = np.maximum(F, step(.02, .012, abs(np.maximum(abs(x - .5) / .5 * .5, abs(Y - 1.205) / .72 * .5) - .43) )); wave = np.zeros(x.shape)
for j in range(7, -1, -1):
    for i in range(-1, 9):
        cx, cy = (i + .5 * (j % 2)) / 6, .055 + j * .052; q = np.hypot(x - cx, Y - cy) / .1; m = (q < 1) & (Y > cy - .05); wave = np.where(m, .35 + .65 * (np.cos(q * math.tau * 2.5) * .5 + .5), wave)
low = soft(.09, .91, .07, .43, .012); wave *= low; edge = np.maximum(soft(.03, .97, .02, 1.98, .012) - soft(.055, .945, .035, 1.955, .012), 0); E2 = np.maximum(soft(.07, .93, .05, .45, .01) - low, 0) + np.maximum(soft(.07, .93, .48, 1.93, .01) - P, 0)
col = np.where((P > .5)[..., None], col, carve(col, blur(np.clip(wave * .8 + edge + E2, 0, 1), 2), 5)); col = mix(col, GOLD, np.clip(E2, 0, 1) * .85); glow = np.maximum(glow, E2 * .35); put('screen', col, glow)

# ---- a round window: a moon with a plum branch before it
w, h = size('moonwin'); x, y = grid(w, h); r = np.hypot(x - .5, y - .5) * 2; col = ice(w, h, 44, JADE, MILK); lamp = mix(rgb('#fff6d8'), GOLD, step(.1, .95, r)); inside = step(.87, .855, r); im = Image.new('L', (w, h)); D = ImageDraw.Draw(im); rng = np.random.default_rng(21); tips = []
def branch(X, Y, a, l, t):
    for _ in range(int(l * 26)): N = X + math.cos(a) * w / 40, Y - math.sin(a) * w / 40; D.line([(X, Y), N], 255, max(2, int(t))); D.ellipse([N[0] - t / 2, N[1] - t / 2, N[0] + t / 2, N[1] + t / 2], 255); X, Y = N; a += (rng.random() - .5) * .5; t *= .955; (rng.random() < .22 and t > 3) and branch(X, Y, a + (1 if rng.random() < .5 else -1) * .8, l * .5, t * .6); rng.random() < .3 and tips.append((X / w, 1 - Y / h))
branch(w * .06, h * .74, .55, 1.0, w * .052); branch(w * .3, h * .6, 1.25, .8, w * .034); branch(w * .5, h * .5, -.1, .7, w * .028); B = np.asarray(im, float) / 255 * inside; F = np.zeros(x.shape); E = F.copy()
far = []; [far.append(t) for t in tips if all(math.hypot(t[0] - q[0], t[1] - q[1]) > .1 for q in far)]
for i, (X, Y) in enumerate(far[:16]): p, e = plum(w, h, X, Y, .062 + .03 * rng.random(), 1, rng.random() * 6); F = np.maximum(F, step(0, .1, p)); E = np.maximum(E, step(0, .3, e))
F *= inside; ring = step(.85, .87, r) * step(.99, .97, r); pic = mix(lamp, SEA, B * .9); pic = mix(pic, mix(ROSE, SNOW, .55), F); pic = mix(pic, AMBER, E * F * .8); col = mix(carve(col, blur(ring, 3), 6), pic, inside); line = step(.02, .01, abs(r - .87)); col = mix(col, GOLD, line); put('moonwin', col, np.maximum(inside * (1 - B * .9) * (1 - F * .7), line * .4))

# ---- the great carved picture beside the way to the stairs: a moon, far mountains, a crane that comes home, waves
w, h = size('mural'); x, y = grid(w, h); asp = h / w; Y = y * asp; col = mix(JADE, MILK, step(.1, 1.2, Y)) * (.94 + .1 * noise(w, h, 3, 5))[..., None]; H = np.zeros(x.shape); glow = np.zeros(x.shape)
moon = step(.262, .25, np.hypot(x - .62, Y - .97)); col = mix(col, mix(HONEY, SNOW, .55), moon * .92); glow = moon * .62; H = np.maximum(H, moon * .3)
def ridge(px): return sum(a * np.maximum(0, 1 - abs(x - c) / b) ** .85 for a, c, b in px)
for base, px, c, z in ((.42, ((.34, .18, .3), (.2, .75, .34), (.12, .5, .2)), mix(PALE, SNOW, .3), .4), (.3, ((.26, .84, .26), (.2, .36, .24), (.1, .05, .2)), PALE, .55), (.2, ((.2, .08, .26), (.14, .62, .2)), JADE, .7)):
    e = base + ridge(px) + .02 * np.sin(x * 40 + base * 30); m = step(0, .008, e - Y); s = np.clip((e - Y) / .3, 0, 1); col = mix(col, mix(mix(SNOW, c, step(0, .25, s)), c * .92, s), m); glow *= 1 - m; H = np.where(m > .5, z - s * .3, H)
for j in range(5, -1, -1):
    for i in range(-1, 11):
        cx, cy = (i + .5 * (j % 2)) / 8, .015 + j * .036; q = np.hypot(x - cx, Y - cy) / .076; m = (q < 1) & (Y > cy - .06); H = np.where(m, .5 + .4 * (np.cos(q * math.tau * 2.5) * .5 + .5), H); col = np.where(m[..., None], mix(SEA, PALE, np.clip(1.1 - q, 0, 1)), col); glow = np.where(m, 0, glow)
im = Image.new('L', (w, h)); D = ImageDraw.Draw(im); T = lambda L: [(a * w, h - b * w) for a, b in L] # the crane: wings, body, neck, legs
def curve(P, n=14): # through all points
    P = [P[0]] + P + [P[-1]]; return [tuple(.5 * (2 * np.array(b) + (np.array(c) - a) * t + (2 * np.array(a) - 5 * np.array(b) + 4 * np.array(c) - d) * t * t + (3 * np.array(b) - np.array(a) - 3 * np.array(c) + d) * t ** 3)) for a, b, c, d in zip(P, P[1:], P[2:], P[3:]) for t in np.linspace(0, 1, n)]
D.polygon(T(curve([(.47, .84), (.36, 1.0), (.2, 1.1), (.05, 1.12), (.11, 1.03), (.09, .99), (.17, .95), (.16, .90), (.26, .87), (.27, .82), (.38, .79), (.47, .77)])), 255); D.polygon(T(curve([(.45, .85), (.5, 1.02), (.62, 1.17), (.78, 1.25), (.75, 1.16), (.8, 1.13), (.73, 1.06), (.76, 1.01), (.67, .96), (.67, .9), (.55, .82)])), 235)
D.polygon(T(curve([(.33, .75), (.42, .82), (.55, .84), (.63, .86), (.55, .78), (.45, .745), (.33, .73)])), 255); D.line(T(curve([(.6, .85), (.69, .855), (.75, .83), (.82, .845)])), 255, int(w * .022), 'curve'); D.polygon(T([(.81, .858), (.92, .84), (.81, .832)]), 255); D.line(T([(.4, .75), (.28, .7), (.14, .69)]), 230, int(w * .009)); D.line(T([(.41, .745), (.3, .685), (.17, .665)]), 230, int(w * .009))
B = np.asarray(im, float) / 255; b1 = step(.4, .6, B); fe = np.clip(np.sin((x * 1.1 + Y * .5) * 95) * .5 + .5, 0, 1) * step(.86, .98, abs(x - .47) + Y); col = mix(col, mix(SNOW, PALE, fe * .5), b1); H = np.where(b1 > .5, .95 - fe * .12, H); glow *= 1 - b1 * .8
crown = step(.02, .014, np.hypot(x - .815, Y - .862)); col = mix(col, rgb('#e86a5a'), crown)
for cx, cy, l in ((.2, .73, .2), (.86, 1.12, .16), (.3, 1.22, .22), (.8, .7, .13)): # clouds like the head of a sceptre
    for i, (ox, oy, R) in enumerate(((0, 0, .3), (.3, .08, .24), (-.3, .08, .24), (.6, 0, .16), (-.6, 0, .16))):
        q = np.hypot(x - cx - ox * l, (Y - cy - oy * l) * 1.15) / (R * l); m = step(1.05, .95, q) * (1 - b1); col = mix(col, mix(SNOW, PALE, .5 + .5 * np.cos(q * 9)), m * .9); H = np.where(m > .5, np.maximum(H, .62 + .2 * np.cos(q * 9)), H); glow *= 1 - m * .7
col = carve(col, blur(H, 2), 4.5, SNOW, DEEP, .6); f = np.minimum(np.minimum(x, 1 - x), np.minimum(Y, asp - Y)); k = step(.012, .02, f) * step(.036, .028, f); col = mix(col, MILK, step(.045, .04, f)); col = mix(col, GOLD, k * .9); put('mural', col, np.maximum(glow * step(.03, .05, f), k * .35))

# ---- one box of the ceiling: a frame in steps, a flower of frost in it
w, h = size('coffer'); x, y = grid(w, h); q = np.maximum(abs(x - .5), abs(y - .5)) * 2; r = np.hypot(x - .5, y - .5) * 2; a = np.arctan2(x - .5, y - .5); H = step(.7, .74, q) * .5 + step(.88, .91, q) * .4; col = mix(ice(w, h, 61, DEEP, SEA), JADE, .35 * step(.7, .74, q)); fl = np.zeros(x.shape)
for n, R, t in ((8, .62, 0), (8, .46, .5), (8, .27, 0)): z = abs(((a / math.tau * n + t) % 1) - .5) * 2; rim = R * (1 - .55 * z ** 1.6); m = step(.0, .015, rim - r); col = mix(col, mix(PALE, SNOW, step(.18, 0, rim - r)), m * .92); fl = np.where(m > .5, .35 + .4 * np.clip((rim - r) * 5, 0, 1), fl)
H = np.maximum(H, fl); col = carve(col, blur(H, 3), 7, SNOW, NIGHT, .55); k = step(.018, .008, abs(q - .72)) + step(.018, .008, abs(q - .9)) + step(.09, .07, r); col = mix(col, GOLD, np.clip(k, 0, 1)); put('coffer', col, np.clip(k, 0, 1) * .5)

# ---- round a column: clouds that climb in clear ice (it goes on at all sides)
w, h = size('shaft'); x, y = grid(w, h); col = ice(w, h, 72, SEA, PALE); H = np.zeros(x.shape); gold = H.copy()
for i in range(3):
    c = (i / 3 + y + .05 * np.sin(y * math.tau * 2 + i)) % 1; d = (x - c + .5) % 1 - .5; m = step(.062, .045, abs(d)); H = np.maximum(H, m * (.6 + .4 * np.cos(d * 60))); gold = np.maximum(gold, step(.007, .003, abs(abs(d) - .062)))
    for j in range(4):
        cy = (j + .5 * (i % 2)) / 4; cx = (i / 3 + cy + .12) % 1; dx = (x - cx + .5) % 1 - .5; dy = (y - cy + .5) % 1 - .5; q = np.hypot(dx, dy) / .085; s = np.arctan2(dy, dx); sp = np.cos((q * 1.7 - s / math.tau) * math.tau); m = step(1, .92, q); H = np.where(m > .5, .5 + .4 * sp, H)
col = mix(col, MILK, H * .5); col = carve(col, blur(H, 2.5), 6, SNOW, DEEP, .6); col = mix(col, GOLD, gold * .8); put('shaft', col, gold * .4)

# ---- a petal of ice, foot below: clear and warm at the foot, white at the edge
w, h = size('petal'); x, y = grid(w, h); s = abs(x - .5) * 2; col = mix(mix(mix(AMBER, HONEY, step(0, .25, y)), rgb('#f6e6dc'), step(.2, .5, y)), mix(rgb('#9cc6e6'), PALE, step(.6, 1, y)), step(.42, .8, y)); col = col * (.72 + .28 * step(1., .1, s))[..., None]; vein = (np.cos((x - .5) * 34 / (1.05 - .5 * y)) * .5 + .5) ** 5; col = mix(col, SNOW, vein * .5 * step(.02, .3, y)); e = np.maximum(step(.8, .97, s), step(.9, .99, y)); col = mix(col, SNOW, e * .85); k = step(.05, .025, abs(s - .9)) * step(.05, .2, y); put('petal', mix(col, GOLD, k * .4), np.clip(.95 * (1 - y) ** 1.5 + .12 * k + .05, 0, 1))
w, h = size('gold'); x, y = grid(w, h); col = mix(mix(rgb('#b8742c'), GOLD, step(0, .55, y)), rgb('#fff0c4'), step(.6, .82, y) * step(1., .86, y)) * (.9 + .14 * noise(w, h, 4, 8))[..., None]; put('gold', col, .2)
w, h = size('ice'); x, y = grid(w, h); put('ice', mix(ice(w, h, 90, JADE, MILK), SNOW, .15))

# ---- a band: a row of cloud heads between two lines of gold
w, h = size('frieze'); x, y = grid(w, h); X = x * 3; col = ice(w, h, 95, SEA, PALE); H = np.zeros(x.shape)
for i in range(-1, 10):
    c = i / 3 + 1 / 6
    for ox, oy, R in ((0, .62, .15), (-.09, .46, .085), (.09, .46, .085), (0, .3, .06)): q = np.hypot(X - c - ox, (y - oy)) / R; H = np.where(q < 1, .55 + .4 * np.cos(q * 8), H)
    q = np.hypot(X - c - 1 / 6, (y - .24)) / .075; H = np.where(q < 1, .5 + .4 * np.cos(q * 6), H)
col = mix(col, SNOW, H * .55); col = carve(col, blur(H, 2), 6, SNOW, DEEP, .65); k = np.maximum(step(.035, .02, abs(y - .09)), step(.035, .02, abs(y - .91))); put('frieze', mix(col, GOLD, k), k * .5)

# ---- a rail: cracked ice between two bars; a face of the moon for the sky terrace
w, h = size('rail'); x, y = grid(w, h); d, k = voronoi(w, h, [(a, b) for a, b in seeds(12, 5, .2)], (1, 0), .667); m = np.maximum(step(.026, .017, d), np.maximum(step(.88, .9, y), step(.12, .1, y))); deep = mix(DEEP, SEA, np.random.default_rng(2).random(14)[k]); col = mix(deep, carve(mix(PALE, SNOW, .5), blur(m, 2), 5), m); k = step(.03, .015, abs(y - .885)); put('rail', mix(col, GOLD, k), .3 * k + .16 * (1 - m))
w, h = size('moon'); u, v = grid(w, h); r = v * 2.82; col = mix(rgb('#fff4dc'), PALE, step(1.2, 2.7, r)); n = noise(w, h, 3, 40); col = mix(col, JADE, .35 * step(.55, .8, n) * step(2.6, 1.6, r)); glow = .75 * step(2.7, .4, r)
for a, b, off, ink in ((1.0, 2.5, 0, JADE), (.55, 1.75, .5, GOLD)):  # a lotus of lines
    for k in (-1, 0, 1): q = np.clip((r - a) / (b - a), 0, 1); d = (.5 * np.sin(np.pi * q ** .72) ** .8 - abs(u - off - k)) * r * .628; on = (r > a) * (r < b); col = mix(col, SNOW, .35 * step(0, .1, d) * on); col = mix(col, ink, step(.035, .018, abs(d)) * on * .9)
for R in (.42, 2.7): k = step(.05, .025, abs(r - R)); col = mix(col, GOLD, k)
put('moon', col, glow)

out = np.clip(sheet, 0, 1); out[..., 3] = .06 + .94 * out[..., 3]  # never quite empty: then every colour stays as it was painted
to = os.path.join(os.path.dirname(__file__), '../../../web/sky/assets/snow_inside.webp'); im = Image.fromarray((out * 255 + .5).astype('uint8'), 'RGBA'); im.save(to, quality=82, method=6, alpha_quality=70, exact=True); print(os.path.getsize(to) // 1024, 'kB'); os.environ.get('SEE') and im.convert('RGB').save(os.environ['SEE'])
