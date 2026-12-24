"""WOLKENTUIN - the cloth, the steel, the paper and the scales of the figures of the lands: one picture each (see paint.py, CELLS)."""
import math, os, tempfile, numpy as np
from paint import *
INK, RED = '#33222E', '#B8372C'
def cell(n, **o): _, _, w, h = CELLS[n]; return Cell(w, h, **o)
def band(c, y, h, col=GOLD, edge=GOLD2): c.rect(0, y, 1, y + h, col); c.rect(0, y + h * .12, 1, y + h * .22, edge); c.rect(0, y + h * .80, 1, y + h * .90, DEEP, k=.5)
def waves(c, y, r, n, col, w=2., rows=2, **o): # the scallops of a calm sea
    for j in range(rows):
        for i in range(-1, n + 1): x = (i + (j % 2) * .5 + .5) / n; [c.strokes([[(x + math.cos(a) * r * q * c.k / c.w, y - math.sin(a) * r * q * c.k / c.h + j * r * .55 * c.k / c.h) for a in np.linspace(.1, math.pi - .1, 9)]], col, w, **o) for q in (1, .62, .28)]
def robe(): # u once round her (the back is at the edges), v from the waist down to the floor
    c = cell('robe'); c.folds(30, w=8, k=.42, y0=0, y1=1, lean=.012); c.grade('#FFFFFF', '#F4C9BE', .35, 1.); c.folds(16, '#FFF4EC', w=6, k=.5, y0=.05, y1=.8, lean=.01)
    c.rect(0, .80, 1, 1, '#FFF3E0', k=.93); m, d = c.mask(); n = 14 # the hem: cream with clouds that rise from it
    for i in range(n): x = (i + .5) / n * c.w; y = (.80 - .012 * (i % 2)) * c.h; r = c.w / n * .56; d.ellipse((x - r, y - r * .62, x + r, y + r * .9), fill=255)
    c.put(m, '#FFF3E0'); 
    for i in range(n): x = (i + .5) / n; r = 1 / n * .56; c.strokes([[(x + math.cos(a) * r, (.80 - .012 * (i % 2)) - math.sin(a) * r * .62 * c.w / c.h) for a in np.linspace(.25, math.pi - .25, 12)]], GOLD, 4, soft=False)
    for i in range(7): c.cloud((i + .25) / 7, .872, 25, GOLD, 3.6, flip=1 if i % 2 else -1, tail=.5)
    for i in range(7): c.cloud((i + .80) / 7, .60 + .05 * (i % 2), 17, '#FFF0DC', 3., flip=-1 if i % 2 else 1, k=.9, tail=.7)
    for i in range(9): c.cloud((i + .40) / 9, .36 + .09 * (i % 3), 11, '#FFE9D8', 2.4, flip=1 if i % 2 else -1, k=.7)
    waves(c, .985, 19, 22, '#5FA8A0', 2.6, 2, k=.9); band(c, .955, .018); c.rect(0, .985, 1, 1, '#3F8C86'); return c.done()
def jacket(): # u once round, v from the hip (1) to the neck (0): crossed collar in front
    c = cell('jacket'); c.folds(12, w=9, k=.38, y0=.35, y1=1); c.folds(6, '#FFFFFF', w=8, k=.6, y0=.3, y1=.9)
    for x, y, r, f in ((.22, .60, 20, 1), (.78, .60, 20, -1), (.36, .82, 15, -1), (.64, .82, 15, 1), (.06, .72, 17, 1), (.93, .40, 14, -1)): c.cloud(x, y, r, GOLD, 3., flip=f, tail=.6)
    for s, y in ((-1, .74), (1, .80)): # two bands that cross
        L = [(.5 + s * .115, -.02), (.5 + s * .06, .30), (.5 - s * .10, y)]; c.strokes([L], '#FFF3E0', 46, soft=False); c.strokes([[(x + s * .030, q) for x, q in L]], GOLD, 5, soft=False); c.strokes([[(x - s * .033, q) for x, q in L]], '#5FA8A0', 8, soft=False)
    return c.done()
def sleeve(): # u round the arm, v from the shoulder (0) to the edge (1)
    c = cell('sleeve'); c.folds(11, w=9, k=.40, lean=.05); c.folds(6, '#FFFFFF', w=7, k=.55); 
    for i in range(4): c.cloud((i + .3) / 4, .60 + .1 * (i % 2), 15, GOLD, 2.8, flip=1 if i % 2 else -1, tail=.6)
    c.rect(0, .84, 1, 1, '#FFF3E0'); band(c, .835, .028); 
    for i in range(5): c.cloud((i + .45) / 5, .925, 17, '#5FA8A0', 3., flip=-1 if i % 2 else 1, tail=.4)
    band(c, .975, .025); return c.done()
def scales(): # the back of the dragon at u = 0 and 1, the belly in the middle; v along him, over and over
    c = cell('scales'); n = 12; h = .5 / 3.2
    for j in range(-1, 9):
        for i in range(-1, n + 1):
            x = (i + .5 + (j % 2) * .5) / n; y = j / 8 + .06; m, d = c.mask(); r = c.w / n * .56; X, Y = x * c.w, y * c.h; d.ellipse((X - r, Y - r * 1.05, X + r, Y + r * 1.05), fill=255); g = 1 - .07 * ((i * 7 + j * 3) % 3); c.put(m, tuple(int(v * g) for v in (255, 255, 255)), tint=True); L = [(x + math.cos(a) * r / c.w, y + math.sin(a) * r * 1.05 / c.h) for a in np.linspace(.12, math.pi - .12, 9)]; c.strokes([L], '#7F93A8', 3.4, tint=True, k=.85); c.strokes([[(x + math.cos(a) * r * .66 / c.w, y - .012 + math.sin(a) * r * .62 / c.h) for a in np.linspace(.5, math.pi - .9, 7)]], '#FFFFFF', 3, tint=True, k=.8)
    c.rect(.355, 0, .645, 1, '#F3DDA4'); 
    for j in range(8): y = (j + .5) / 8; c.strokes([[(.355, y - .035), (.5, y + .022), (.645, y - .035)]], '#C08A3E', 5, soft=False); c.strokes([[(.375, y - .012), (.5, y + .040), (.625, y - .012)]], '#FFF4D2', 5, k=.7)
    for x in (.355, .645): c.strokes([[(x, 0), (x, 1)]], GOLD, 7, soft=False)
    return c.done()
def metal(c, rows, hi, mid, low, line, dark=.62): # bent steel: every plate has a bright lip, a clear dark horizon, light from below and long streaks where the sky stands in it
    a = np.asarray(c.im, float); h, w = c.h, c.w; hi, mid, low = (np.array(hexc(q), float) for q in (hi, mid, low)); X = np.arange(w) / w
    for y0, y1 in zip(rows[:-1], rows[1:]):
        r0, r1 = int(y0 * h), int(y1 * h); t = (np.arange(r1 - r0) + .5) / (r1 - r0); f = lambda *q: np.interp(t, *zip(*q))[:, None]
        k = f((0, 1.), (.10, 1.), (.40, .30), (.54, .12), (.57, 0.), (1, 0.)); b = f((0, 0), (.54, 0), (.575, 1.), (.74, .55), (.93, .05), (1, 0)); q = mid * (1 - k) + hi * k; q = q * (1 - b) + low * b; a[r0:r1] = q[:, None] if q.ndim == 2 else q
    s = np.zeros(w)
    for x, z, k in ((.40, .030, 1.), (.455, .010, .7), (.62, .014, .6), (.12, .022, .6), (.86, .026, .7), (.985, .02, .5)): s += k * np.clip(1 - np.abs(X - x) / z, 0, 1) ** .6
    d = np.clip(np.abs(((X * 2 + .5) % 1) - .5) * 2, 0, 1) ** 1.5; a = a * (1 - (1 - dark) * d)[None, :, None]; s = np.clip(s, 0, 1)[None, :, None] * .62; a = a * (1 - s) + 255 * s; c.im = Image.fromarray(a.clip(0, 255).astype('u1'))
    for i in range(70): x, y = c.rng.uniform(0, 1, 2); c.strokes([[(x, y), (x + c.rng.uniform(.03, .12), y + .001)]], '#FFFFFF' if i % 2 else line, 1.1, tint=True, k=.28) # brushed
    for y in rows[1:-1]: c.rect(0, y - .010, 1, y + .008, line, tint=True); c.rect(0, y + .008, 1, y + .022, '#FFFFFF', tint=True, k=.95)
def rivets(c, n, y, r, col, line):
    for i in range(n): x = (i + .5) / n; c.oval(x + .002, y + .006, r * 1.35, r * 1.35, line, tint=True, blur=.8, k=.8); c.oval(x, y, r, r, col); c.oval(x - r * .3 * c.k / c.w, y - r * .35 * c.k / c.h, r * .42, r * .42, '#FFF6D0')
def etched(c, x, y, r, col, line, w, **o): c.cloud(x + .003, y + .007, r, line, w * 1.25, tint=True, k=.6, **o); c.cloud(x, y, r, col, w, **o); c.cloud(x - .001, y - .003, r, GOLD2, w * .34, k=.9, **o) # cut into the metal and filled with gold
def plate(): # the friendly knight: u round, v from the neck to the hip: bright steel with clouds, rivets and red cords
    c = cell('plate', base='#F2F4F6'); metal(c, (0, .30, .56, .80, 1.), '#FFFFFF', '#D8E0EC', '#8E9DBA', '#6C7A98', .70)
    for y in (.30, .56, .80): rivets(c, 16, y - .034, 3.6, '#D9A548', '#6C7A98')
    for x, y, r, f in ((.33, .15, 24, 1), (.67, .15, 24, -1), (.13, .42, 19, 1), (.87, .42, 19, -1), (.30, .67, 20, -1), (.70, .67, 20, 1), (.02, .67, 18, 1)): etched(c, x, y, r, GOLD, '#6C7A98', 4., flip=f, tail=.6)
    for i in range(24): c.strokes([[((i + .2) / 24, .565), ((i + .8) / 24, .585)]], '#C8402E', 5.) # the red cord that ties the plates
    c.strokes([[(.5, .0), (.5, .27)]], '#7E8CA8', 4, soft=False, tint=True); c.strokes([[(.506, .0), (.506, .27)]], '#FFFFFF', 3, soft=False, tint=True); band(c, .93, .07); return c.done()
def steel(): # the bewitched armour: dark, worn, with old bronze
    c = cell('steel', base='#FFFFFF'); metal(c, (0, .24, .47, .70, 1.), '#FFFFFF', '#C2CADF', '#66739A', '#465074', .58)
    for y in (.24, .47, .70): rivets(c, 14, y - .038, 3.4, '#B98C48', '#3E4768')
    for x, y, r, f in ((.34, .11, 21, 1), (.66, .11, 21, -1), (.16, .35, 17, -1), (.84, .35, 17, 1), (.36, .58, 17, 1), (.64, .58, 17, -1), (.10, .82, 16, 1), (.90, .82, 16, -1)): etched(c, x, y, r, '#C49A58', '#3E4768', 3.4, flip=f, tail=.7)
    for _ in range(26): x, y = c.rng.uniform(0, 1, 2); q = (x + c.rng.uniform(-.03, .03), y + c.rng.uniform(.01, .04)); c.strokes([[(x, y), q]], '#4A567C', 2, tint=True, k=.8); c.strokes([[(x + .003, y), (q[0] + .003, q[1])]], '#FFFFFF', 1.2, tint=True, k=.7) # scratches
    band(c, .95, .05, '#A97B40', '#E6C486'); return c.done()
def hair():
    c = cell('hair'); c.im.paste((222, 218, 226), (0, 0, c.w, c.h)); c.folds(26, '#A79CB2', w=6, k=.65, blur=1.5, lean=.02); c.folds(20, '#FFFFFF', w=5, k=.8, blur=1.2, lean=.02); m, d = c.mask()
    for i in range(34): x = (i + c.rng.uniform(0, 1)) / 34 * c.w; y = (.30 + c.rng.uniform(-.03, .03)) * c.h; h = c.rng.uniform(.03, .10) * c.h; d.polygon([(x - 6, y), (x, y - h), (x + 6, y), (x, y + h * .7)], fill=255)
    c.put(m, '#FFFFFF', tint=True, blur=1.5, k=.9); c.grade('#FFFFFF', '#C2B2C4', .55, 1.); return c.done()
def braid(): # v along the braid, one piece; u round
    c = cell('braid'); c.im.paste((214, 208, 220), (0, 0, c.w, c.h)); 
    for i in range(26): x = i / 26; c.strokes([[(x - .1, 0), (x, .5), (x + .1, 1)]], '#9A8FA8' if i % 2 else '#FFFFFF', 7, tint=True, k=.7, blur=1.5)
    return c.done()
def fur():
    c = cell('fur'); c.im.paste((226, 222, 226), (0, 0, c.w, c.h))
    for i in range(70): x, y = c.rng.uniform(0, 1), c.rng.uniform(-.1, .9); q = c.rng.uniform(-.04, .04); c.strokes([[(x, y), (x + q, y + .12), (x + q * 2.4, y + .26)]], '#A9A0B4' if i % 2 else '#FFFFFF', 7, tint=True, k=.75, blur=1)
    return c.done()
def tee(): c = cell('tee'); c.folds(9, w=10, k=.75); [c.strokes([[(x, y), (x + .10, y + .035), (x + .22, y + .01)]], '#ABA2C4', 7, tint=True, blur=1.2, k=.7) for x, y in ((.05, .52), (.30, .60), (.55, .50), (.76, .62), (.12, .84), (.45, .87), (.70, .82))]; c.rect(0, .93, 1, .95, '#B9B2CC', tint=True); return c.done()
def shirt():
    c = cell('shirt'); c.folds(9, w=10, k=.45); c.rect(.475, 0, .525, 1, '#FFFFFF', tint=True); c.strokes([[(.475, 0), (.475, 1)], [(.525, 0), (.525, 1)]], '#8F88A6', 2.5, soft=False, tint=True); [c.oval(.5, (i + .5) / 7, 3.6, 3.6, GOLD) for i in range(7)]; c.rect(.60, .30, .72, .46, '#E9E6F0', tint=True); c.strokes([[(.60, .30), (.60, .46), (.72, .46), (.72, .30), (.60, .30)]], '#8F88A6', 2, soft=False, tint=True); return c.done()
def stripe():
    c = cell('stripe'); [c.rect(0, i / 8 + .02, 1, i / 8 + .07, '#FFF6E8') for i in range(8)]; c.folds(8, w=10, k=.45); return c.done()
def flower():
    c = cell('flower')
    for j in range(5):
        for i in range(6): x, y = (i + .5 + (j % 2) * .5) / 6 % 1, (j + .5) / 5; [c.oval(x + math.cos(a) * 9 / 256, y + math.sin(a) * 9 / 256, 6.5, 6.5, '#FFF3E4') for a in np.linspace(0, 2 * math.pi, 6)[:5]]; c.oval(x, y, 4, 4, GOLD)
    c.folds(8, w=10, k=.4); return c.done()
def check():
    c = cell('check'); [c.rect(i / 6 + .02, 0, i / 6 + .09, 1, '#C8C0DC', tint=True, k=.6) for i in range(6)]; [c.rect(0, i / 6 + .02, 1, i / 6 + .09, '#C8C0DC', tint=True, k=.6) for i in range(6)]; [c.rect(0, i / 6 + .12, 1, i / 6 + .13, '#FFF6E8', k=.8) for i in range(6)]; c.folds(7, w=10, k=.35); return c.done()
def coat(): # a jacket that hangs open: what he wears below shows in the middle
    c = cell('coat'); c.folds(10, w=11, k=.5); c.rect(.44, 0, .56, 1, '#FFF7EA'); c.folds(3, '#CFC6D8', w=6, k=.5, tint=False); 
    for s in (-1, 1): c.poly([(.5 + s * .035, 0), (.5 + s * .15, .0), (.5 + s * .13, .26), (.5 + s * .065, .42)], '#E2DEEA', tint=True); c.strokes([[(.5 + s * .035, 0), (.5 + s * .065, .42), (.5 + s * .06, 1)]], '#6E6684', 4, soft=False, tint=True); c.strokes([[(.5 + s * .15, 0), (.5 + s * .13, .26), (.5 + s * .065, .42)]], '#6E6684', 3, soft=False, tint=True); c.strokes([[(.5 + s * .17, .68), (.5 + s * .29, .66)]], '#6E6684', 4, tint=True)
    return c.done()
def wood(): c = cell('wood', base='#A9713F', tint=False); c.folds(14, '#7A4A28', w=5, k=.7, tint=False, blur=1); c.folds(8, '#D9A468', w=4, k=.7, tint=False, blur=1); return c.done()
def mist(): # the cloth of ghosts: soft long folds, thin below
    c = cell('mist'); c.folds(12, '#A4AFDC', w=13, k=.8, blur=5, lean=.05, crisp=.7); c.folds(9, '#FFFFFF', w=9, k=.9, blur=3, lean=.05); [c.cloud((i + .5) / 4, .30 + .3 * (i % 2), 16, '#FFFFFF', 3., flip=1 if i % 2 else -1, k=.7) for i in range(4)]; return c.done()
def flats():
    x, y, w, h = CELLS['flat']; o = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(o)
    for i, q in enumerate(FLATC): d.rectangle((i % 2 * 64, i // 2 * 64, i % 2 * 64 + 63, i // 2 * 64 + 63), fill=(*hexc(q), 255 if i in (0, 9) else 0))
    return o
def spooks(name): # the faces of the paper lantern and of the small one: brush strokes and big eyes
    x, y, w, h = CELLS[name]; lamp = name == 'f_lantern'; o = Image.new('RGBA', (w, h)); a, b = w // 2, h // 2
    for i, k in enumerate(FOUR):
        c = Cell(a, b, k=4); L, R = .30, .70; ey = .44 if lamp else .46; ink = '#5A2A22' if lamp else '#1F4A56'
        if lamp:
            c.im.paste((255, 250, 240), (0, 0, c.w, c.h)); [c.strokes([[(0, (j + .5) / 7), (1, (j + .5) / 7)]], '#DDB98E', 2.5, soft=False, tint=True, k=.8) for j in range(7)]; c.oval(.17, .60, 17, 11, '#F2A27A', blur=6, k=.7); c.oval(.83, .60, 17, 11, '#F2A27A', blur=6, k=.7)
        else: c.oval(.17, .64, 14, 10, '#F7A8B4', blur=5, k=.7); c.oval(.83, .64, 14, 10, '#F7A8B4', blur=5, k=.7)
        for s, x0 in ((-1, L), (1, R)):
            r = 21 if lamp else 19
            if k in ('open', 'talk'):
                big = 1.12 if k == 'talk' else 1.; c.oval(x0, ey, r * big, r * 1.12 * big, '#FFFFFF'); c.oval(x0 - s * .02, ey + .02, r * .70, r * .82, '#8E3E22' if lamp else '#2F8C92'); c.oval(x0 - s * .02, ey + .05, r * .52, r * .55, '#F0A040' if lamp else '#9BEBD8', blur=2); c.oval(x0 - s * .02, ey + .02, r * .36, r * .46, '#2A1418' if lamp else '#0F2A38'); c.oval(x0 - .045, ey - .05, r * .26, r * .28, '#FFFFFF'); c.oval(x0 + .035, ey + .07, r * .12, r * .13, '#FFFFFF'); t = np.linspace(math.pi * 1.04, math.pi * 1.96, 9); c.strokes([[(x0 + math.cos(q) * r * 1.06 * big / a, ey + math.sin(q) * r * 1.18 * big / b) for q in t]], ink, 8)
            else: up = -1 if k == 'happy' else 1; c.strokes([[(x0 - r / a, ey + .02 - up * .02), (x0, ey + .02 + up * .085), (x0 + r / a, ey + .02 - up * .02)]], ink, 8)
            y1 = ey - (.27 if k == 'talk' else .22); c.strokes([[(x0 - s * .10, y1 + (.05 if k != 'talk' else -.02)), (x0, y1), (x0 + s * .10, y1 + .03)]], ink, 7)
        if k == 'open': c.strokes([[(.36, .75), (.5, .80), (.64, .73)]], ink, 7); c.poly([(.545, .785), (.60, .765), (.578, .835)], '#FFFFFF')
        elif k == 'shut': c.strokes([[(.42, .78), (.5, .80), (.58, .78)]], ink, 6)
        else: q = .20 if k == 'talk' else .14; P = [(.5 + math.cos(t) * (.17 if k == 'happy' else .13), .74 + (math.sin(t) * q if math.sin(t) > 0 else math.sin(t) * (.02 if k == 'happy' else .06))) for t in np.linspace(0, 2 * math.pi, 40)]; c.poly(P, '#7A2A34' if lamp else '#24506A'); c.oval(.5, .74 + q * .74, 14, 8, '#F07C78' if lamp else '#F59AAE'); c.strokes([P + P[:1]], ink, 4, soft=False); c.poly([(.40, .725), (.46, .728), (.432, .79)], '#FFFFFF'); c.poly([(.54, .728), (.60, .725), (.568, .79)], '#FFFFFF')
        o.paste(c.done(), (i % 2 * a, i // 2 * b))
    return o
def person(n): # painted by folk_people.py, with its own scales
    return Image.merge('RGBA', [c.resize(CELLS[n][2:], Image.LANCZOS) for c in Image.open(os.path.join(tempfile.gettempdir(), 'folk_kit', n[2:] + '.png')).split()]) # one by one: together PIL makes black of what is clear
def sheet(only=None, old=None):
    o = old or Image.new('RGBA', (SHEET, SHEET), (255, 255, 255, 255))
    for n, (x, y, w, h) in CELLS.items():
        if only and n not in only: continue
        o.paste(flats() if n == 'flat' else person(n) if n[:2] == 'p_' else spooks(n) if n in ('f_lantern', 'f_imp') else faces(n) if n[:2] == 'f_' else globals()[n](), (x, y))
    return o
