"""The six umbrellas you find (silk_6 .. silk_11): the paper, brushes and corners of people_parts/silk.py, new drawings.
python art/sky/wear_silk.py [n ...] [--see sheet.jpg]      Out: web/sky/assets/people/silk_<n>.webp
What gives light in the dark (stars, lanterns) has .4 in the fourth channel (people.js, SWAP.lit)."""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/people_parts', HERE]
import silk; from silk import *
OUT = HERE + '/../../web/sky/assets/people/'; PI = np.pi; TAU = 2 * PI
NEW = {6: ('#BFE3E4', '#E4572E'), 7: ('#54406E', '#FFB45A'), 8: ('#1F2C5E', '#F6EBB8'), 9: ('#F6F1E6', '#C8322B'), 10: ('#F3B4C6', '#7FB08A'), 11: ('#2F8F6B', '#E9BE4E')}
while len(SILK) < 12: SILK.append(NEW[len(SILK)])
circle = lambda r=1., n=26: np.c_[np.cos(np.linspace(0, TAU, n)), np.sin(np.linspace(0, TAU, n))] * r
def shine(p, m): p.glow = m if p.glow is None else Image.fromarray(np.maximum(np.asarray(p.glow), np.asarray(m)))
def mask(p, polys=(), lines=(), w=1.): m = Image.new('L', (H, H)); d = ImageDraw.Draw(m); [d.polygon([tuple(q) for q in P], fill=255) for P in polys]; [d.line([tuple(q) for q in P], fill=255, width=int(w * K)) for P in lines]; return m
def shade(p, f): # f(angle, r) -> colour: the whole ground at once
    y, x = np.mgrid[0:H, 0:H]; d = np.hypot(x - O[0], y - O[1]) / R; a = np.arctan2(x - O[0], y - O[1]); p.im = Image.fromarray(np.clip(f(a, d), 0, 255).astype('u1'))
mixc = lambda a, b, t: np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * np.clip(t, 0, 1)[..., None]

def koi(p, a, r, s, turn, flip, spots, body=(253, 248, 240), ink=(196, 74, 40)):
    q = lambda P: shape(P, a, r, s, turn, flip); t = np.linspace(0, 1, 60); spine = np.c_[-1.0 + 2.0 * t, .20 * np.sin(t * 4.4 - .5)]; h = 1 - t; w = .29 * np.sin(np.clip(h * .97 + .03, 0, 1) ** .62 * PI) ** .72 + .035; nx = np.gradient(spine, axis=0); nx = np.c_[-nx[:, 1], nx[:, 0]] / np.hypot(nx[:, 0], nx[:, 1])[:, None]
    on = lambda u, v: spine[int(u * 59)] + nx[int(u * 59)] * v * w[int(u * 59)]; fin = lambda P: p.poly(q(sm(P, 40)), (255, 226, 206), k=.92)
    fin([(-.92, -.04), (-1.25, .28), (-1.62, .34), (-1.38, .08), (-1.10, -.06), (-1.42, -.30), (-1.60, -.52), (-1.18, -.36), (-.92, -.04)])
    for sg in (1, -1): fin([on(.66, sg * .8), on(.62, sg * .9) + (-.10, sg * .30), on(.60, sg) + (-.36, sg * .52), on(.56, sg) + (-.44, sg * .28), on(.50, sg * .8)]); fin([on(.30, sg * .8), on(.28, sg) + (-.16, sg * .20), on(.24, sg) + (-.30, sg * .22), on(.20, sg * .7)])
    B = np.r_[spine + nx * w[:, None], (spine - nx * w[:, None])[::-1]]; p.poly(q(B) + 6 * K * .5, (120, 176, 186), k=.35, blur=5 * K * .5); p.poly(q(B), body)
    for u0, u1, v0, v1, c in spots:
        k = np.linspace(0, TAU, 30); uu = np.clip((u0 + u1) / 2 + (u1 - u0) / 2 * np.cos(k) * (1 + .12 * np.sin(k * 3 + u0 * 9)), .02, .98); vv = np.clip((v0 + v1) / 2 + (v1 - v0) / 2 * np.sin(k) * (1 + .15 * np.cos(k * 2 + u0 * 7)), -1, 1); p.poly(q(np.array([on(x, y) for x, y in zip(uu, vv)])), c)
    p.lines([q(np.array([on(x, .05) for x in np.linspace(.20, .74, 14)]))], 2.0, ink, k=.35); p.lines([q(B)], 1.6, (150, 92, 72), k=.55)
    for sg in (1, -1): p.poly(q(circle(.035) + on(.90, sg * .62)), (44, 36, 44)); p.lines([q(np.array([on(.97, sg * .3), on(.98, sg * .3) + (.08, sg * .08)]))], 1.6, (214, 120, 80))
    for i in range(3): p.lines([q(np.array([on(.42 - .1 * i, v) - (.03 * (1 - v * v), 0) for v in np.linspace(-.7, .7, 9)]))], 1.2, (214, 150, 120), k=.35)

def design(p, i):
    if i < 6: return old(p, i)
    A, B = map(hexa, SILK[i]); gold = np.array((236, 190, 96)); r = np.random.RandomState(4 + i); p.glow = None
    if i == 6: # still water, big fish swimming round
        shade(p, lambda a, d: mixc((226, 244, 240), (142, 200, 212), d ** 1.5 + .05 * np.sin(a * 5 + d * 9)))
        for k in range(11): a, z = r.rand() * TAU, np.sqrt(r.uniform(.06, .85)); [p.lines([shape(circle(q) * (1, .8), a, z, .09)], 1.5, (255, 255, 255), k=.6 - .15 * j) for j, q in enumerate((.35, .75, 1.2))]
        for k, a in enumerate((1.1, 2.75, 4.3, 5.75)): # pads with a slit
            z, s = (.86, .34, .87, .40)[k], (.105, .075, .09, .07)[k]; P = np.r_[[(0, 0)], np.c_[np.cos(np.linspace(.35, 5.95, 40)), np.sin(np.linspace(.35, 5.95, 40))]]; p.poly(shape(P, a, z, s, k), (112, 170, 120)); p.lines([shape([(0, 0), (.85 * np.cos(q), .85 * np.sin(q))], a, z, s, k) for q in np.linspace(.8, 5.5, 7)], 1.3, (74, 128, 92), k=.7); flower(p, a + .10, z, s * .55, (255, 236, 236), gold, 7, k)
        O_, R_, D = (240, 104, 48), (222, 62, 42), (46, 44, 58); S = ([(.78, .96, -.9, .7, O_), (.44, .68, -1, .5, O_), (.10, .28, -.8, .9, O_)], [(.62, .84, -.7, .9, R_), (.24, .46, -.5, 1, D), (.05, .14, -1, 1, R_)], [(.04, .96, -1.1, 1.1, (246, 178, 72)), (.5, .7, -.3, .8, (255, 214, 130))], [(.80, .92, -.5, .5, R_), (.38, .60, -.9, .8, D), (.12, .26, -.6, 1, D)])
        for k in range(4): koi(p, k / 4 * TAU + .35, .62, .275, (.16, .30, .10, .24)[k], False, S[k])
        for k in range(16): a, z = r.rand() * TAU, np.sqrt(r.uniform(.05, .85)); p.poly(shape(sm([(0, -.5), (.4, 0), (0, .5), (-.4, 0), (0, -.5)], 16), a, z, .020, r.rand() * 6), (255, 206, 206), k=.9)
    if i == 7: # the last light, strings of lanterns that burn
        shade(p, lambda a, d: mixc(mixc((236, 128, 78), (150, 78, 104), (d - .1) / .4), (52, 42, 84), (d - .42) / .5))
        for k in range(46): a, z = r.rand() * TAU, np.sqrt(r.uniform(.45, .95)); p.poly(shape([(0, 1), (.2, .2), (1, 0), (.2, -.2), (0, -1), (-.2, -.2), (-1, 0), (-.2, .2)], a, z, r.uniform(.006, .013)), (255, 226, 170), k=.8)
        for k in range(5): cloud(p, k / 5 * TAU + .2, .33, .085, (255, 190, 140), k % 2 == 0, .55)
        for ring, (z, n, s, off) in enumerate(((.90, 7, .098, 0.), (.55, 5, .094, .3))):
            for k in range(n):
                a0, a1 = (k + off) / n * TAU, (k + 1 + off) / n * TAU; t = np.linspace(0, 1, 26); rope = [at(a0 + (a1 - a0) * x, z - .085 * np.sin(x * PI)) for x in t]; p.lines([rope], 2.4, (74, 40, 52))
                for x, c in ((.0, (255, 170, 70)), (.5, (255, 122, 64))):
                    a, zz = a0 + (a1 - a0) * x, z - .085 * np.sin(x * PI) - .075; g = mask(p, [shape(circle(2.0), a, zz, s)]); p.put(g, (255, 160, 92), k=.30, blur=34); L = shape(circle() * (.62, .52), a, zz, s); p.poly(L, c); shine(p, mask(p, [L])); p.poly(shape(circle() * (.28, .34), a, zz, s), (255, 236, 176)); p.lines([shape([(q * np.cos(u), .52 * np.sin(u)) for u in np.linspace(-1.5, 1.5, 9)], a, zz, s) for q in (-.4, 0, .4)], 1.0, (196, 84, 40), k=.6)
                    for y, h in ((.50, .12), (-.50, .12)): p.poly(shape([(-.26, y - h), (.26, y - h), (.26, y + h), (-.26, y + h)], a, zz, s), (92, 42, 40))
                    p.lines([shape([(0, -.6), (0, -1.05)], a, zz, s)], 2.0, (236, 92, 62))
    if i == 8: # the night with real constellations of our own: they give light in the dark
        shade(p, lambda a, d: mixc(mixc((40, 58, 122), (22, 32, 78), d), (74, 78, 150), np.exp(-((np.sin(a - .7) * d * 1.0 + .06 * np.sin(np.cos(a - .7) * d * 9)) / .16) ** 2) * .75))
        star = [(0, 1), (.16, .16), (1, 0), (.16, -.16), (0, -1), (-.16, -.16), (-1, 0), (-.16, .16)]
        for k in range(260): a, z = r.rand() * TAU, np.sqrt(r.uniform(.03, .93)); q = r.rand() < .45; x = a if not q else .7 + r.choice((0, PI)) + r.normal() * .13; P = shape(circle(1, 9), x, z, r.uniform(.0025, .0055)); p.poly(P, (226, 232, 255), k=1); shine(p, mask(p, [P]))
        C = [[(-.9, .2), (-.45, .5), (.0, .35), (.35, .62), (.8, .3), (.55, -.2), (.1, -.35), (0, .35)], [(-.8, -.3), (-.3, 0), (.1, -.2), (.5, .15), (.9, .55), (.5, .15), (.7, -.45)], [(-.7, .5), (-.2, .7), (.4, .5), (.7, 0), (.3, -.5), (-.35, -.4), (-.7, .5)], [(-.9, 0), (-.5, .3), (-.1, .05), (.3, .3), (.75, .1), (.95, .5)], [(0, .9), (-.1, .3), (-.6, .1), (-.1, .3), (.5, .15), (-.1, .3), (-.05, -.4), (-.4, -.8), (-.05, -.4), (.4, -.75)]]
        for k, c in enumerate(C):
            a, z, s = k / 5 * TAU + .55, .66, .27; P = shape(c, a, z, s, (.2, -.3, .5, 0, -.2)[k]); p.lines([P], 2.0, (176, 190, 240), k=.75); shine(p, mask(p, lines=[P], w=1.6))
            for q in P: g = mask(p, [circle(24, 20) + q]); p.put(g, (170, 190, 255), k=.35, blur=14); T = np.array(star) * 21 + q; p.poly(T, (255, 250, 222)); shine(p, mask(p, [T])); 
        a, z = PI + .1, .36; m = mask(p, [shape(circle(1, 60), a, z, .105)]); g = mask(p, [shape(circle(1.7, 40), a, z, .105)]); p.put(g, (150, 170, 240), k=.35, blur=26); d = np.asarray(m).astype(int) - np.asarray(mask(p, [shape(circle(.92, 60) + (.42, .16), a, z, .105)])).astype(int); m = Image.fromarray(np.clip(d, 0, 255).astype('u1')); p.put(m, (255, 240, 190)); shine(p, m)
    if i == 9: # white paper, the red sun, three big cranes over hills of ink
        shade(p, lambda a, d: mixc((252, 248, 238), (240, 232, 214), d ** 2)); p.poly(shape(circle(1, 60), 1.0, .30, .23), (206, 58, 44))
        for j, (z, c) in enumerate(((.80, (206, 208, 204)), (.87, (160, 168, 170)), (.94, (104, 114, 122)))): P = [at(t, z + .055 * np.sin(t * 5 + j * 2.1) * np.sin(t * 2 + j) + .02 * np.sin(t * 13 + j)) for t in np.linspace(0, TAU, 220)] + [at(t, 1.02) for t in np.linspace(TAU, 0, 120)]; p.poly(P, c, k=.85)
        for k in range(4): cloud(p, k / 4 * TAU + .2, .70 if k % 2 else .46, .10, (188, 196, 196), k % 2 == 0, .8)
        for k, (a, z, s, t, f) in enumerate(((.35, .60, .30, .25, False), (2.45, .58, .31, -.1, True), (4.55, .56, .30, .2, False))): crane(p, a + .012, z - .012, s * 1.03, (196, 192, 184), (150, 150, 150), (180, 150, 140), t, f); crane(p, a, z, s, (255, 254, 250), (34, 32, 42), (212, 50, 40), t, f)
    if i == 10: # the whole paper is one flower
        shade(p, lambda a, d: mixc((120, 168, 124), (84, 138, 104), d)); 
        for n, r0, r1, wide, c0, c1, off in ((11, .15, 1.0, .34, (255, 226, 224), (236, 128, 160), .5), (11, .12, .80, .30, (255, 238, 230), (242, 150, 176), 0.), (9, .10, .58, .30, (255, 246, 232), (248, 176, 192), .5), (7, .08, .38, .30, (255, 250, 236), (252, 204, 208), 0.)):
            for k in range(n):
                a = (k + off) / n * TAU; t = np.linspace(0, 1, 26); w = wide * np.sin(np.clip(t * 1.0, 0, 1) ** 1.25 * PI) ** .72 * (1.12 - .1 * t); P = [at(a - x, r0 + (r1 - r0) * y) for x, y in zip(w, t)] + [at(a + x, r0 + (r1 - r0) * y) for x, y in zip(w[::-1], t[::-1])]; m = mask(p, [P]); p.put(m.filter(ImageFilter.GaussianBlur(9)), (150, 60, 92), k=.35); d = np.clip((np.hypot(*(np.mgrid[0:H:8, 0:H:8] - H / 2)) / R - r0) / (r1 - r0), 0, 1); g = np.asarray(Image.fromarray(np.clip(mixc(c0, c1, d ** 1.6), 0, 255).astype('u1')).resize((H, H), Image.BICUBIC)); p.im.paste(Image.fromarray(g), (0, 0), m); p.lines([P + P[:1]], 1.8, (190, 78, 112), k=.55); p.lines([[at(a + q * wide * np.sin(x * PI) ** .8 * .8, r0 + (r1 - r0) * x) for x in np.linspace(.12, .9, 14)] for q in (-.55, -.28, 0, .28, .55)], 1.2, (212, 104, 136), k=.32)
        for k in range(26): a = k / 26 * TAU; p.lines([[at(a, .16), at(a + .03, .245 + .02 * (k % 2))]], 2.2, (240, 186, 76)); p.poly(shape(circle(1, 10), a + .03, .25 + .02 * (k % 2), .011), (255, 214, 110))
    if i == 11: # a long dragon all the way round, chasing its pearl
        shade(p, lambda a, d: mixc((70, 164, 126), (28, 104, 84), d ** 1.2 + .04 * np.sin(a * 6)))
        for k in range(7): cloud(p, k / 7 * TAU + .25, .87 if k % 2 else .36, .115 if k % 2 else .085, (150, 212, 178), k % 2 == 0, .85)
        waves(p, .93, 1, (150, 212, 178), .7, 30); t = np.linspace(0, 1, 400); a = .30 + t * TAU * .90; z = .64 + .105 * np.sin(t * 6.5 * PI); w = .068 * np.sin(np.clip(t * .97 + .03, 0, 1) ** .55 * PI) ** .55 * (1 - .15 * t) + .004; w[:40] = np.maximum(w[:40], np.linspace(.050, w[40], 40)); C = np.array([at(x, y) for x, y in zip(a, z)]); T = np.gradient(C, axis=0); T /= np.hypot(T[:, 0], T[:, 1])[:, None]; N = np.c_[-T[:, 1], T[:, 0]]; W = (w * R)[:, None]; G, D, F = (240, 196, 84), (176, 112, 40), (222, 84, 52)
        for j in range(14, 390, 11): s = W[j] * 1.0; p.poly([C[j - 5] + N[j] * s, C[j] + N[j] * s * 1.75 + T[j] * 14, C[j + 5] + N[j] * s], F) # the mane along its back
        def leg(j, sg): q = C[j] - N[j] * W[j] * .7 * sg; b = q - N[j] * 62 * sg + T[j] * 30; c = b - T[j] * 44 - N[j] * 26 * sg; p.lines([[q, b, c]], 17, D); p.lines([[q, b, c]], 13, G); [p.lines([[c, c - T[j] * 26 * np.cos(u) - N[j] * 26 * sg * np.sin(u)]], 5, (255, 236, 190)) for u in (-.5, .15, .8)]
        for j, sg in ((92, 1), (118, 1), (268, 1), (292, 1)): leg(j, sg)
        body = np.r_[C + N * W, (C - N * W)[::-1]]; p.poly(body + 9, (12, 60, 50), k=.4, blur=9); p.poly(body, G); p.poly(np.r_[C - N * W * .30, (C - N * W)[::-1]], (255, 232, 176)); p.lines([[C[j] - N[j] * W[j] * .30, C[j] - N[j] * W[j]] for j in range(10, 396, 7)], 1.8, (206, 150, 76))
        for j in range(8, 394, 8): p.lines([[C[j] + N[j] * W[j] * v - T[j] * 9 * np.cos((v - .32) * 4.4) for v in np.linspace(-.28, .95, 9)]], 1.9, D, k=.75)
        p.lines([np.r_[body, body[:1]]], 2.4, (120, 70, 32)); e, u, n = C[0], -T[0], N[0]; q = lambda P, s=1.: e + (np.array(P, float)[:, :1] * u + np.array(P, float)[:, 1:] * n) * 100 * s
        for y in (1, -1): p.poly(q(sm([(-.05, .42 * y), (-.55, .80 * y), (-1.05, .78 * y), (-.70, .52 * y), (-.95, .40 * y), (-.40, .22 * y), (-.05, .42 * y)], 30)), F); p.lines([q(sm([(.02, .22 * y), (-.45, .50 * y), (-.95, .52 * y)], 14))], 8, (255, 240, 200)); p.lines([q(sm([(-.45, .50 * y), (-.62, .74 * y)], 6))], 6, (255, 240, 200))
        p.poly(q(sm([(-.30, .0), (-.22, .42), (.10, .50), (.42, .32), (.78, .36), (1.02, .22), (1.06, 0), (1.02, -.22), (.78, -.36), (.42, -.32), (.10, -.50), (-.22, -.42), (-.30, 0)], 70)), G); p.lines([q(sm([(-.30, .0), (-.22, .42), (.10, .50), (.42, .32), (.78, .36), (1.02, .22), (1.06, 0), (1.02, -.22), (.78, -.36), (.42, -.32), (.10, -.50), (-.22, -.42), (-.30, 0)], 70))], 2.6, (120, 70, 32))
        for y in (1, -1): p.poly(q(circle(.13) * (1.2, 1) + (.20, .27 * y)), (255, 252, 240)); p.poly(q(circle(.065) + (.24, .27 * y)), (50, 34, 36)); p.lines([q(sm([(.02, .20 * y), (.16, .44 * y), (.36, .36 * y)], 10))], 6, F); p.poly(q(circle(.05) + (.90, .13 * y)), (150, 84, 40)); p.lines([q(sm([(.92, .28 * y), (1.10, .56 * y), (.86, .80 * y), (.98, 1.02 * y)], 20))], 3.4, (255, 236, 190))
        x = e + u * 215 + n * 10; p.put(mask(p, [circle(74) + x]), (255, 230, 170), k=.5, blur=22); p.poly(circle(40, 40) + x, (255, 246, 226)); p.lines([circle(40, 40) + x], 2.6, (196, 120, 60)); p.lines([circle(20, 20)[2:12] + x], 2.4, (236, 190, 120)); [p.lines([sm([x + (0, 0), x + np.array([np.cos(v), np.sin(v)]) * 62, x + np.array([np.cos(v + .5), np.sin(v + .5)]) * 88], 12)], 4, F, k=.9) for v in (.4, 2.5, 4.6)]
old = silk.design; silk.design = design; keep = {}
class Paper2(Paper): # remembers what gives light
    glow = None
    def __init__(s, c): super().__init__(c); keep.setdefault('p', s)
silk.Paper = Paper2
def make(i, size=512):
    keep.clear(); im = silk.sheet(i, size); g = keep['p'].glow
    if g is not None:
        a = np.asarray(im).copy(); m = np.asarray(g.resize((size, size), Image.LANCZOS)) > 110
        y, x = np.mgrid[0:size, 0:size]; m &= np.hypot(x - size / 2, y - size / 2) < .48 * size; al = a[..., 3]; al[:, :size][m] = 102; al[:, size:][m] = 102
        if i in (7, 8): low = a[:, size:, :3].astype(float); low[m] = low[m] * .6 + np.array((255, 224, 160)) * .4; a[:, size:, :3] = low
        im = Image.fromarray(a, 'RGBA')
    return im
if __name__ == '__main__':
    ns = [int(x) for x in sys.argv[1:] if x.isdigit()] or list(range(6, 12)); ims = {i: make(i) for i in ns}
    for i, im in ims.items(): im.save(OUT + f'silk_{i}.webp', quality=84, method=6, exact=True, alpha_quality=100); print(i, os.path.getsize(OUT + f'silk_{i}.webp'))
    if '--see' in sys.argv: o = Image.new('RGB', (2048, 512 * -(-len(ims) // 2))); [o.paste(im.convert('RGB'), (k % 2 * 1024, k // 2 * 512)) for k, im in enumerate(ims.values())]; o.save(sys.argv[sys.argv.index('--see') + 1], quality=88)
