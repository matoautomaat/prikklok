"""WOLKENTUIN, the restaurant from outside: its painted sheet (2048 x 2048). Everything is painted here, no photo is used.
The upper part holds rows that go round for ever (walls, roof, tar, hedges); below them stand the pictures: signs, machines, knot, orchids."""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
S = 2048
ROWS = dict(slate=(0, 256), tar=(256, 256), sheet=(512, 128), plaster=(640, 128), plinth=(768, 64), wood=(832, 64), stack=(896, 128), beech=(1024, 256), green=(1280, 128))  # y, height
PICS = dict(tower=(0, 1408, 440, 480), auto=(440, 1408, 500, 300), noodle=(940, 1408, 248, 300), mach1=(1188, 1408, 250, 400), mach2=(1438, 1408, 250, 400), board=(1688, 1408, 360, 240), old=(1688, 1648, 260, 330),
            knot=(1188, 1808, 150, 240), orchid=(1338, 1808, 120, 180), orchid2=(1458, 1808, 120, 180), sprig2=(1578, 1848, 110, 120), oldtop=(440, 1868, 440, 40), wheel=(440, 1708, 160, 160), shutter=(600, 1708, 160, 160), blind=(760, 1708, 120, 160), door=(880, 1708, 150, 200),
            pagoda=(0, 1888, 440, 160), room=(440, 1908, 748, 140), ring=(1030, 1708, 158, 158), granite=(1948, 1648, 100, 330), tuft=(1338, 1988, 120, 60), chair=(1458, 1988, 60, 60), white=(1948, 1978, 100, 70), sprig=(1688, 1978, 130, 70))
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5)); arr = lambda h: np.array(rgb(h), float)
FONT = '/usr/share/fonts/opentype/inter/'; HAN = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
GREEN, RED, CREAM = '#14774E', '#B4233C', '#F2ECDC'

def noise(h, w, cells, seed, up=1.0):
    """soft spots, going round from left to right; cells: how many next to each other over the whole width"""
    R = np.random.default_rng(seed); n, m = cells, max(2, round(cells*h/w*up)); g = R.random((m+1, n)); y = np.linspace(0, m-1e-6, h); x = np.arange(w)/w*n; j, i = y.astype(int), x.astype(int); f, e = y-j, x-i; f, e = (q*q*(3-2*q) for q in (f, e)); f, e = f[:, None], e[None]
    a, b, c, d = g[j][:, i], g[j][:, (i+1) % n], g[j+1][:, i], g[j+1][:, (i+1) % n]; return (a*(1-e)+b*e)*(1-f)+(c*(1-e)+d*e)*f-.5
def mixed(h, w, seed, sizes): return sum(noise(h, w, c, seed+i)*k for i, (c, k) in enumerate(sizes))
def row(base, k, more=0): return np.clip(arr(base)*(1+k[..., None])+more, 0, 255)

# ------------------------------------------------------------------ rows
def slate(): # small slates in rows that shift half a stone, blue-grey, each with a thin shadow under it
    R = np.random.default_rng(3); n, r = 64, 10; k = 2; im = Image.new('RGB', (S*k, 256*k)); d = ImageDraw.Draw(im); sx, sy = S*k/n, 256*k/r
    for j in range(r):
        C = [arr('#626974')*(1+R.normal(0, .045))+R.normal(0, 1.6, 3) for _ in range(n)]
        for i in range(-1, n+1):
            c = np.clip(C[i % n], 0, 255); x, y = (i+(j % 2)*.5)*sx, j*sy; q = [(x, y), (x+sx, y), (x+sx, y+sy*.80), (x+sx*.86, y+sy-3), (x+sx*.14, y+sy-3), (x, y+sy*.80)]
            d.polygon([(a, b+5) for a, b in q], fill=rgb('#3E434C')); d.polygon(q, fill=tuple(int(v) for v in c)); d.line([q[0], q[5], q[4], q[3], q[2]], fill=tuple(int(v) for v in c*.80), width=2)
    a = np.asarray(im.resize((S, 256), Image.LANCZOS), float); return a*(1+mixed(256, S, 5, [(7, .05), (40, .05)])[..., None])
def tar():
    a = row('#7F848C', mixed(256, S, 11, [(5, .07), (14, .06), (90, .05)])); R = np.random.default_rng(12); g = R.normal(0, 1, (256, S)); g = np.asarray(Image.fromarray((np.clip(g*40+128, 0, 255)).astype('u1')).filter(ImageFilter.GaussianBlur(1.1)), float)-128; a += g[..., None]*.42
    im = Image.fromarray(np.clip(a, 0, 255).astype('u1')); d = ImageDraw.Draw(im)
    for _ in range(3): # old cracks
        x, y = R.integers(80, S-400), R.integers(30, 220); p = [(x, y)]
        for _ in range(9): x += R.integers(18, 40); y = np.clip(y+R.integers(-12, 13), 6, 250); p.append((int(x), int(y)))
        d.line(p, fill=rgb('#70747B'), width=2)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), float)
def sheet(): # corrugated sheets, seen from above: light, a wave every 128/6 dots
    w = np.sin(np.arange(S)/S*2*math.pi*48); return row('#CFC9BC', w[None]*.10+mixed(128, S, 21, [(12, .10), (60, .05)]))
def plaster(): return row('#BCC5CF', mixed(128, S, 31, [(8, .035), (60, .03), (240, .05)]))
def plinth():
    a = row('#7C8088', mixed(64, S, 41, [(16, .10), (120, .08)])); a[:, ::256] *= .72; a[:, 1::256] *= .8; a[:3] *= 1.16; return a
def wood(): # weathered: the trunk table, the pole
    x = np.arange(S); a = row('#A2937F', mixed(64, S, 51, [(30, .10), (200, .22), (420, .20)])*np.ones((64, 1))); return a
def stack(): # flat stones, piled up without mortar
    R = np.random.default_rng(61); im = Image.new('RGB', (S, 128), rgb('#565C58')); d = ImageDraw.Draw(im); y = 0
    for h in (20, 24, 18, 26, 20, 20):
        x = -int(R.integers(0, 30)); x0 = x; l = []
        while x < S+x0-20: w = int(R.integers(44, 120)); l.append((x, min(w, S+x0-x))); x += w
        for x, w in l:
            c = arr(['#A7ADA6', '#8F978F', '#B9BFB6', '#C6CAC2', '#7F8A86'][R.integers(5)])*(1+R.normal(0, .05))
            for o in (0, S): d.rounded_rectangle([x+o+1, y+1, x+o+w-2, y+h-2], 4, fill=tuple(int(v) for v in np.clip(c, 0, 255))); d.line([(x+o+4, y+2), (x+o+w-5, y+2)], fill=tuple(int(v) for v in np.clip(c*1.12, 0, 255)), width=2)
        y += h
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), float)*(1+mixed(128, S, 62, [(100, .12)])[..., None])
def leaves(h, base, tones, n, seed, size=(9, 17)):
    R = np.random.default_rng(seed); im = Image.new('RGB', (S, h), rgb(base)); d = ImageDraw.Draw(im); soft = noise(h, S, 14, seed+1)
    for k in range(n):
        x, y = R.random()*S, R.random()*(h+20)-10; a = R.random()*math.pi; s = R.uniform(*size); f = k/n; q = soft[int(np.clip(y, 0, h-1)), int(x) % S]; t = int(np.clip((R.random()*.7+q*.9+.15)*len(tones), 0, len(tones)-1)); c = arr(tones[t])*(.62+.5*f)
        u, v = np.array([math.cos(a), math.sin(a)])*s, np.array([-math.sin(a), math.cos(a)])*s*.42; o = np.array([x, y]); c = tuple(int(z) for z in np.clip(c, 0, 255))
        for e in ((0, 0), (S, 0), (-S, 0)):
            if -30 < x+e[0] < S+30: d.polygon([tuple(o+e-u), tuple(o+e+v), tuple(o+e+u), tuple(o+e-v)], fill=c)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.5)), float)

# ------------------------------------------------------------------ the letters of the house: bars with cut ends, for the sign in the sky and for the painted ones. Units: 1 = height of a capital
def bars(ch):
    """list of polygons of one letter and its width"""
    w, t = .74, .17; q = lambda x0, y0, x1, y1, s=.05: [(x0, y0-s*0), (x1, y0+s*(x1-x0)), (x1, y1+s*(x1-x0)), (x0, y1)]; L = q(0, 0, t, 1); R_ = lambda y0=0, y1=1: q(w-t, y0, w, y1)
    f = {'C': [q(0, 0, t, .86), q(0, 0, .82, t), q(-.06, .84, .86, 1.0), q(.68, .72, .86, .9)], 'H': [L, R_(), q(0, .42, w, .58)], 'E': [L, q(0, 0, w, t), q(0, .42, w*.86, .57), q(0, 1-t, w, 1)], 'N': [L, R_(), [(t*.6, 1), (t*1.5, 1), (w-t*.6, 0), (w-t*1.5, 0)]],
         'S': [q(0, 0, w, t), R_(0, .55), q(0, .42, w, .57), q(0, .45, t, 1), q(0, 1-t, w, 1)], 'G': [q(0, 0, t, .86), q(0, 0, .82, t), q(-.06, .84, .86, 1.0), q(.65, 0, .82, .54), q(.40, .40, .82, .54)], 'A': [q(0, 0, t, .55), q(0, 0, w, t), q(0, .42, w, .57), R_(), q(0, 1-t, w, 1)],
         'R': [L, q(0, 1-t, w*.9, 1), q(w*.9-t, .68, w*.9, 1)], 'D': [L, q(0, 0, w*.86, t), q(0, 1-t, w*.86, 1), q(w-t, .12, w, .90)], 'U': [L, R_(), q(0, 0, w, t)], 'T': [q(-.02, 1-t, w+.02, 1), q(w/2-t/2, 0, w/2+t/2, 1)], 'O': [L, R_(), q(0, 0, w, t), q(0, 1-t, w, 1)],
         'M': [q(0, 0, t, 1), q(.92, 0, .92+t, 1), q(.46, 0, .46+t, .9), q(0, 1-t, .92+t, 1)], 'I': [L], '2': [q(0, 1-t, w, 1), R_(.45, 1), q(0, .42, w, .57), q(0, 0, t, .55), q(0, 0, w, t)], "'": [[(.02, .72), (.12, .72), (.2, 1.06), (.0, 1.06)]], ' ': []}[ch]
    return f, {'C': .92, 'G': .92, 'M': 1.09+.12, 'I': .27, "'": .26, ' ': .42}.get(ch, w)+.10
def word(text, big=(), small=.76):
    """polygons of a word, and how wide it is; big: which letters are capitals"""
    x, out = 0, []
    for i, ch in enumerate(text):
        p, w = bars(ch); s = 1 if i in big or ch == "'" and not big else small; lift = (1-small)*.9 if ch == "'" and big else 0
        for g in p: out.append([(x+a*s*(1 if ch != "'" else 1), b*s+lift) for a, b in g])
        x += w*s
    return out, x-.1
def write(d, text, box, fill, big=(), small=.76, edge=None, wide=0):
    """paints a word so that it fills the width of the box: x, y of the lower left corner, width, height of a capital"""
    P, w = word(text, big, small); x, y, bw, h = box; k = bw/w
    for on in ([edge] if edge else [])+[fill]:
        for g in P:
            q = [(x+a*k, y-b*h) for a, b in g]
            if on == edge and edge: d.line(q+q[:2], fill=on, width=wide, joint='curve')
            d.polygon(q, fill=on)

def big(w, h, c=None, k=3): im = Image.new('RGBA', (w*k, h*k), (*rgb(c), 255) if c else (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def text(d, s, xy, size, fill, font='Inter-ExtraBold.otf', anchor='mm'): d.text(xy, s, font=ImageFont.truetype(HAN if font == 'han' else FONT+font, size), fill=rgb(fill), anchor=anchor)
def fit(d, s, cx, cy, wide, fill, font='Inter-ExtraBold.otf'):
    f = HAN if font == 'han' else FONT+font; z = 100; l = ImageFont.truetype(f, z).getlength(s); d.text((cx, cy), s, font=ImageFont.truetype(f, int(z*wide/l)), fill=rgb(fill), anchor='mm')

def knot(w, h, k=4, ground=False):
    """the endless knot in red cord with a white edge, and its tassel"""
    im, d = big(w, h, None, k); W = w*k; c = np.array([W/2, W*.56]); r = W*.30; e = lambda a, b: tuple(c+np.array([(a-b), (a+b)])*r*.5)          # a, b: along the two slants
    n = [-.9, -.3, .3, .9]; L = []
    for i, q in enumerate(n): L += [[e(q, -1.15), e(q, 1.15)], [e(-1.15, q), e(1.15, q)]]
    loop = lambda x, y, s: [(c[0]+x*r+math.cos(t)*s*r, c[1]+y*r+math.sin(t)*s*r) for t in np.linspace(0, 2*math.pi, 26)]
    A = [loop(-1.22, 0, .30), loop(1.22, 0, .30), loop(0, -1.22, .28), loop(-.86, -.86, .22), loop(.86, -.86, .22), loop(-.86, .86, .22), loop(.86, .86, .22), loop(0, 1.2, .2)]
    red, white = (*rgb('#B92B43'), 255), (255, 250, 246, 255); wide = int(W*.095)
    for p in L+A: d.line(p, fill=white, width=int(wide*1.62), joint='curve')
    for i, p in enumerate(L+A): d.line(p, fill=white, width=int(wide*1.30), joint='curve'); d.line(p, fill=red, width=int(wide*.86), joint='curve')
    for i, q in enumerate(n): # over and under
        for j, o in enumerate(n):
            if (i+j) % 2: a, b = ((q, o-.2), (q, o+.2)); d.line([e(*a), e(*b)], fill=white, width=int(wide*1.36)); d.line([e(a[0], a[1]-.06), e(b[0], b[1]+.06)], fill=red, width=int(wide*.86))
    x0, x1, y0, y1 = W*.36, W*.64, W*1.06, h*k-6; d.rounded_rectangle([x0, y0, x1, y1], W*.03, fill=white)
    for t in np.linspace(.18, .82, 4): x = x0+(x1-x0)*t; d.line([(x, y0+W*.10), (x, y1-W*.05)], fill=red, width=int(W*.035))
    d.rectangle([x0+W*.03, y0+W*.02, x1-W*.03, y0+W*.09], fill=red); return im.resize((w, h), Image.LANCZOS)

def terrace(w, h):
    """our own little painting of the terrace, for the board GROOT TERRAS EN SPEELTUIN"""
    im, d = big(w, h, '#A9D6EE'); W, H = im.size; P = lambda *p: [(x*W, y*H) for x, y in p]; f = lambda c, *p: d.polygon(P(*p), fill=(*rgb(c), 255))
    for x, y, r in ((.62, .20, .10), (.72, .16, .12), (.84, .22, .11)): d.ellipse([(x-r)*W, (y-r*.5)*H, (x+r)*W, (y+r*.5)*H], fill=(*rgb('#EAF6FB'), 255))
    for x, r, c in ((.60, .16, '#5F9150'), (.80, .2, '#4F8347'), (.95, .15, '#6B9C52')): d.ellipse([(x-r)*W, .26*H, (x+r)*W, .75*H], fill=(*rgb(c), 255))
    f('#C9C4B8', (0, .58), (1, .52), (1, .86), (0, .86)); f('#EDF0F0', (0, .22), (.20, .28), (.20, .66), (0, .74)); f('#5FA3B8', (.03, .36), (.09, .37), (.09, .58), (.03, .61)); f('#5FA3B8', (.115, .37), (.17, .38), (.17, .56), (.115, .58))
    f('#D7A35C', (.27, .30), (.74, .27), (.74, .62), (.27, .64)); f('#5B4030', (.32, .37), (.70, .35), (.70, .47), (.32, .485)); f('#E9BE78', (.25, .27), (.77, .23), (.77, .30), (.25, .33)); f('#B87F40', (.30, .50), (.71, .48), (.71, .62), (.30, .64))
    for i in range(7): d.ellipse([(.35+i*.05)*W, .505*H, (.372+i*.05)*W, .545*H], fill=(*rgb('#FFF2C4'), 255))
    f('#2D3038', (.02, .17), (.26, .06), (.50, .16), (.44, .19), (.26, .15), (.09, .21)); d.line(P((.26, .12), (.26, .76)), fill=(*rgb('#3A3C42'), 255), width=int(W*.012)); f('#2F5E3C', (.83, .16), (.875, .60), (.79, .60))
    for x in (.12, .36, .56, .80): f('#8E9AA0', (x, .66), (x+.15, .65), (x+.17, .69), (x+.02, .70)); [d.line(P((x+q, .69), (x+q, .79)), fill=(*rgb('#5C666C'), 255), width=int(W*.007)) for q in (.03, .14)]; f('#46525A', (x-.03, .62), (x+.0, .62), (x+.0, .76), (x-.03, .76))
    d.rectangle([0, .80*H, W, H], fill=(*rgb('#4FA63C'), 255)); d.rectangle([0, 0, W, .045*H], fill=(*rgb('#4FA63C'), 255)); fit(d, 'GROOT TERRAS EN SPEELTUIN', W/2, .90*H, W*.94, '#FFFFFF'); return im.resize((w, h), Image.LANCZOS)

def tower(w, h):
    im, d = big(w, h, '#F1EFE9'); W, H = im.size; fit(d, 'CHINEES', W*.5, H*.10, W*.52, RED); fit(d, 'RESTAURANT', W*.5, H*.235, W*.74, RED); g = (*rgb(GREEN), 255); t = int(W*.022)
    d.line([(W*.21, H*.075), (W*.07, H*.075), (W*.07, H*.20)], fill=g, width=t); d.line([(W*.79, H*.10), (W*.93, H*.10), (W*.93, H*.235)], fill=g, width=t)
    write(d, "CHEN'S", (W*.255, H*.58, W*.49, H*.185), g, big=(0,)); write(d, 'GARDEN', (W*.215, H*.80, W*.57, H*.16), g, big=(0,)); im = im.resize((w, h), Image.LANCZOS)
    k = knot(int(w*.17), int(w*.17*1.6)); [im.alpha_composite(k, (int(w*x), int(h*.42))) for x in (.035, .795)]; d = ImageDraw.Draw(im); d.rectangle([0, h*.86, w, h], fill=(*rgb('#C22C35'), 255)); return im
def pagoda(w, h): im, d = big(w, h, '#13714B'); W, H = im.size; d.rectangle([0, 0, W, H*.10], fill=(*rgb('#1F8A5E'), 255)); fit(d, '华丽宫酒楼', W*.5, H*.55, W*.50, '#F0E3B4', 'han'); return im.resize((w, h), Image.LANCZOS)
def auto(w, h): # fat cream letters with a dark side, as if they were cut out of thick board
    im, d = big(w, h, '#0F7A56'); W, H = im.size; c, e = (*rgb('#FBF3D4'), 255), (*rgb('#07452F'), 255); t = int(W*.0125)
    for f, g, o in ((e, e, .012), (c, c, 0)):
        for s, x, y, a, b in (('CHINEES', .055, .43, .48, .25), ('2', .60, .47, .095, .35), ('GO', .765, .43, .18, .28), ('AUTOMAAT', .055, .915, .885, .34)): write(d, s, (W*(x+o*.7), H*(y+o*2.2), W*a, H*b), f, big=range(len(s)), edge=g, wide=t)
    return im.resize((w, h), Image.LANCZOS)
def noodle(w, h):
    """the open noodle box, yellow noodles in a wine-red shape: the shape itself is cut out in resto_house.py"""
    im, d = big(w, h, '#8E1F3A'); W, H = im.size; y, c = (*rgb('#F3C64B'), 255), (*rgb('#F6EEDC'), 255); t = int(W*.032)
    for r in (.27, .20, .13, .06): d.arc([W*(.5-r), H*.33-W*r, W*(.5+r), H*.33+W*r], 180, 360, fill=y, width=t)
    for s in (-1, 1): d.arc([W*(.5+s*.24-.13), H*.30-W*.13, W*(.5+s*.24+.13), H*.30+W*.13], 180, 360, fill=y, width=t)
    d.line([(W*.20, H*.36), (W*.80, H*.36), (W*.70, H*.80), (W*.30, H*.80), (W*.20, H*.36)], fill=c, width=t, joint='curve'); d.line([(W*.20, H*.36), (W*.5, H*.52), (W*.80, H*.36)], fill=c, width=t, joint='curve'); d.line([(W*.5, H*.52), (W*.5, H*.80)], fill=c, width=t)
    d.line([(W*.20, H*.36), (W*.08, H*.24), (W*.33, H*.16)], fill=c, width=t, joint='curve'); d.line([(W*.80, H*.36), (W*.92, H*.24), (W*.67, H*.16)], fill=c, width=t, joint='curve'); return im.resize((w, h), Image.LANCZOS)
def machine(w, h, drinks):
    R = np.random.default_rng(5+drinks); im, d = big(w, h, '#23272F'); W, H = im.size; B = lambda x0, y0, x1, y1, c, r=0: d.rounded_rectangle([x0*W, y0*H, x1*W, y1*H], r*W, fill=(*rgb(c), 255)); n = 5 if drinks else 6
    B(.03, .02, .97, .985, '#2B303A', .02); B(.06, .04, .74, .66, '#DDE7EA'); B(.08, .05, .72, .65, '#A9BCC4'); hs = .59/n
    for j in range(n):
        y = .055+j*hs; B(.08, y, .72, y+hs*.80, '#C6D5DA' if j % 2 else '#D2DFE3'); m = 7 if drinks else 4
        for i in range(m):
            x = .095+i*.62/m; k = .62/m
            if drinks: c = ['#D8433C', '#F0F0EC', '#3E9B57', '#F2A33A', '#3E7FC0', '#D8433C', '#8CC152'][(i*3+j*2) % 7]; B(x+k*.12, y+hs*.18, x+k*.86, y+hs*.80, c, .012); B(x+k*.3, y+hs*.08, x+k*.68, y+hs*.22, '#EDEDE6', .008); B(x+k*.2, y+hs*.42, x+k*.78, y+hs*.56, '#FFFFFF')
            else: B(x+k*.08, y+hs*.26, x+k*.9, y+hs*.80, '#F7F3E8', .008); d.polygon([((x+k*.16)*W, (y+hs*.26)*H), ((x+k*.82)*W, (y+hs*.26)*H), ((x+k*.7)*W, (y+hs*.12)*H), ((x+k*.28)*W, (y+hs*.12)*H)], fill=(*rgb('#E6DFCC'), 255)); B(x+k*.36, y+hs*.42, x+k*.62, y+hs*.66, ['#C2403A', '#2F8A5B', '#D99B34'][(i+j) % 3], .01)
        B(.08, y+hs*.80, .72, y+hs*.90, '#F4F7F5'); [B(.1+i*.62/m, y+hs*.81, .13+i*.62/m, y+hs*.89, '#C2403A') for i in range(m)]
    q = Image.new('RGBA', im.size, (0, 0, 0, 0)); e = ImageDraw.Draw(q); e.polygon([(.08*W, .40*H), (.44*W, .05*H), (.60*W, .05*H), (.08*W, .56*H)], fill=(255, 255, 255, 46)); e.polygon([(.40*W, .65*H), (.72*W, .34*H), (.72*W, .42*H), (.50*W, .65*H)], fill=(255, 255, 255, 34)); im.alpha_composite(q)
    B(.06, .67, .74, .745, '#1B1E25')
    if drinks: fit(d, 'FRISDRANKEN', W*.34, H*.708, W*.46, '#E2503E'); [B(.62+i*.035, .682, .645+i*.035, .732, c, .006) for i, c in enumerate(('#F0F0EC', '#3E9B57', '#D8433C'))]
    else:
        for x, c in ((.16, '#D9A441'), (.32, '#E9E4D2'), (.48, '#E3B04B'), (.63, '#C2563C')): d.ellipse([(x-.055)*W, .692*H, (x+.055)*W, .728*H], fill=(*rgb('#F4F1E8'), 255)); d.ellipse([(x-.04)*W, .688*H, (x+.04)*W, .718*H], fill=(*rgb(c), 255))
    B(.10, .79, .70, .93, '#1A1D24', .01); B(.13, .805, .67, .915, '#30353F', .01); fit(d, 'DUW' if drinks else 'TREK', W*.40, H*.86, W*.15 if drinks else W*.22, '#F4F4F0')
    B(.79, .05, .94, .16, '#14161C', .01); B(.81, .06, .92, .13, '#9FD3E8', .006); B(.80, .19, .93, .30, '#3B414D', .01); [d.ellipse([(.825+i*.035)*W, (.205+j*.024)*H, (.845+i*.035)*W, (.218+j*.024)*H], fill=(*rgb('#E9EBEC'), 255)) for i in range(3) for j in range(4)]
    B(.81, .33, .92, .41, '#5A6270', .01); B(.835, .345, .895, .375, '#7BD08A'); B(.81, .45, .92, .52, '#F2F2EE'); B(.83, .57, .90, .60, '#0F1116'); B(.80, .66, .93, .72, '#B4233C', .01); return im.resize((w, h), Image.LANCZOS)
def old(w, h):
    im, d = big(w, h, '#E8E4D6'); W, H = im.size; d.rectangle([0, 0, W, H], fill=(*rgb('#1C7A55'), 255)); d.rectangle([W*.05, H*.06, W*.95, H*.27], fill=(*rgb('#F6F1E4'), 255)); fit(d, "CHEN'S GARDEN", W*.5, H*.165, W*.84, '#C0392F'); fit(d, '华丽宫酒楼', W*.5, H*.42, W*.80, '#F3F0E2', 'han'); d.rectangle([W*.05, H*.58, W*.95, H*.94], fill=(*rgb('#F6F1E4'), 255)); fit(d, 'OOK AF', W*.5, H*.675, W*.52, '#1C6E50'); fit(d, 'TE HALEN', W*.5, H*.835, W*.66, '#1C6E50'); return im.resize((w, h), Image.LANCZOS)
def oldtop(w, h): im, d = big(w, h, '#B9483B'); W, H = im.size; fit(d, 'CHINEES', W*.25, H*.5, W*.36, '#F6EBCB'); fit(d, 'RESTAURANT', W*.75, H*.5, W*.46, '#F6EBCB'); return im.resize((w, h), Image.LANCZOS)
def orchid(w, h, c, core, seed):
    R = np.random.default_rng(seed); im, d = big(w, h); W, H = im.size; pot = (*rgb('#E9E6DE'), 255); d.polygon([(W*.34, H*.80), (W*.66, H*.80), (W*.60, H*.99), (W*.40, H*.99)], fill=pot); d.rectangle([W*.32, H*.78, W*.68, H*.83], fill=(*rgb('#F7F5F0'), 255)); d.polygon([(W*.55, H*.83), (W*.65, H*.83), (W*.60, H*.99), (W*.54, H*.99)], fill=(*rgb('#C9C5BB'), 255))
    for s, l, y in ((-1, .36, .70), (1, .40, .73), (-1, .24, .62), (1, .22, .64)): d.polygon([(W*.5, H*.80), (W*(.5+s*l*.5), H*(y-.03)), (W*(.5+s*l), H*(y+.05)), (W*(.5+s*l*.5), H*(y+.05))], fill=(*rgb('#4C8A4A' if s < 0 else '#3D7541'), 255))
    for s in (-1, 1):
        p = [(.5+s*.02, .78), (.5+s*.05, .5), (.5+s*.12, .26), (.5+s*.26, .14), (.5+s*.38, .2)]; d.line([(x*W, y*H) for x, y in p], fill=(*rgb('#5B7F45'), 255), width=int(W*.02), joint='curve')
        for t in np.linspace(.35, 1, 5): # flowers along the stem
            k = t*(len(p)-1); i = min(int(k), len(p)-2); f = k-i; x, y = (p[i][0]*(1-f)+p[i+1][0]*f)*W, (p[i][1]*(1-f)+p[i+1][1]*f)*H; r = W*.082
            for a in range(5): u = a*2*math.pi/5+.3*s; d.ellipse([x+math.cos(u)*r*.8-r*.62, y+math.sin(u)*r*.8-r*.62, x+math.cos(u)*r*.8+r*.62, y+math.sin(u)*r*.8+r*.62], fill=(*[int(np.clip(v*R.uniform(.92, 1.06), 0, 255)) for v in rgb(c)], 255))
            d.ellipse([x-r*.3, y-r*.3, x+r*.3, y+r*.3], fill=(*rgb(core), 255))
    return im.resize((w, h), Image.LANCZOS)
def spray(w, h, tones, n, seed, kind):
    """tufts with holes: grass, a sprig of leaves"""
    R = np.random.default_rng(seed); im, d = big(w, h); W, H = im.size
    for k in range(n):
        c = arr(tones[R.integers(len(tones))])*(.7+.4*k/n); c = (*[int(v) for v in np.clip(c, 0, 255)], 255)
        if kind == 'grass': x = R.random()*W; l = R.uniform(.5, .98)*H; q = R.normal(0, .12)*W; d.polygon([(x-W*.012, H), (x+W*.012, H), (x+q, H-l)], fill=c)
        else: x, y = R.normal(.5, .2)*W, R.normal(.55, .2)*H; a = R.random()*6.3; s = R.uniform(.07, .12)*W; u, v = np.array([math.cos(a), math.sin(a)])*s, np.array([-math.sin(a), math.cos(a)])*s*.5; o = np.array([x, y]); d.polygon([tuple(o-u), tuple(o+v), tuple(o+u), tuple(o-v)], fill=c)
    return im.resize((w, h), Image.LANCZOS)
def wheel(w, h):
    im, d = big(w, h, '#26272B'); W = im.size[0]; c = W/2; E = lambda r, q: d.ellipse([c-r*W, c-r*W, c+r*W, c+r*W], fill=(*rgb(q), 255)); E(.49, '#2B2C31'); E(.36, '#17181B'); E(.345, '#B9BEC4'); E(.30, '#2C2E33')
    for i in range(5):
        a = i*2*math.pi/5-math.pi/2
        for s in (-.13, .13): d.line([(c+math.cos(a+s*2.4)*W*.05, c+math.sin(a+s*2.4)*W*.05), (c+math.cos(a+s)*W*.33, c+math.sin(a+s)*W*.33)], fill=(*rgb('#CBD0D6'), 255), width=int(W*.045))
    E(.075, '#C4C9CF'); E(.035, '#6D737B'); return im.resize((w, h), Image.LANCZOS)
def slats(w, h):
    im, d = big(w, h, '#EDEDEA'); W, H = im.size
    for i in range(14): y = i*H/14; d.rectangle([0, y, W, y+H/14*.72], fill=(*rgb('#F3F3F0'), 255)); d.rectangle([0, y+H/14*.80, W, y+H/14], fill=(*rgb('#C9CCCE'), 255))
    return im.resize((w, h), Image.LANCZOS)
def blind(w, h):
    a = arr('#DCDFDC')*(1+mixed(h, w, 71, [(6, .04), (40, .04)])[..., None]); im = Image.fromarray(np.clip(a, 0, 255).astype('u1')).convert('RGBA'); d = ImageDraw.Draw(im); [d.line([(x, 0), (x, h)], fill=(*rgb('#CDD1CF'), 255), width=1) for x in range(6, w, 15)]; d.rectangle([0, h-10, w, h], fill=(*rgb('#C6C9C5'), 255)); d.rectangle([0, h-3, w, h], fill=(*rgb('#9EA3A2'), 255)); return im
def door(w, h):
    im, d = big(w, h, '#3A2620'); W, H = im.size; d.rectangle([W*.07, H*.05, W*.93, H*.95], fill=(*rgb('#53382D'), 255)); d.rectangle([W*.13, H*.08, W*.87, H*.92], fill=(*rgb('#2C2523'), 255)); d.polygon([(W*.13, H*.55), (W*.6, H*.08), (W*.8, H*.08), (W*.13, H*.75)], fill=(*rgb('#4A4340'), 255)); g = (*rgb('#D9AE52'), 255); d.line([(W*.80, H*.36), (W*.80, H*.66)], fill=g, width=int(W*.045)); [d.ellipse([W*.755, y*H, W*.845, (y+.06)*H], fill=g) for y in (.33, .47, .62)]; return im.resize((w, h), Image.LANCZOS)
def room(w, h):
    """what you see through the glass from far, as long as the real rooms are not there: dusk behind glass, tables, chairs, small lamps, and a breath of sky on the pane"""
    im, d = big(w, h, '#2B2324', 2); W, H = im.size; C = lambda c, a=255: (*rgb(c), a); R = np.random.default_rng(9); d.rectangle([0, 0, W, H*.14], fill=C('#4A4442')); d.rectangle([0, H*.14, W, H*.60], fill=C('#33292A')); d.rectangle([0, H*.60, W, H], fill=C('#1F1A1C'))
    for i in range(12): x = (i+.5)/12*W; a = W*.028; d.rectangle([x-a, H*.18, x+a, H*.55], fill=C(['#4B322B', '#3A2B2B', '#573A2F', '#2E2628'][i % 4])); i % 3 == 0 and d.rectangle([x-a*.7, H*.24, x+a*.7, H*.44], fill=C('#6E4A38'))
    for i in range(18):
        x = (i+.3+R.random()*.3)/18*W; y = H*(.66+.05*(i % 3)); s = W*.013; d.rounded_rectangle([x-s, y-H*.16, x+s, y+H*.2], 5, fill=C('#6B6462' if i % 2 else '#4E3B36')); d.rectangle([x+s*.6, y-H*.02, x+s*3.4, y+H*.03], fill=C('#8C7B70')); d.rectangle([x+s*1.8, y+H*.03, x+s*2.2, y+H*.3], fill=C('#2A2223'))
    im = im.filter(ImageFilter.GaussianBlur(2.2)); q = Image.new('RGBA', im.size, (0, 0, 0, 0)); e = ImageDraw.Draw(q)
    for i in range(9): x, y = (i+.35+R.random()*.3)/9*W, H*(.26+.05*(i % 2)); [e.ellipse([x-r, y-r, x+r, y+r], fill=(255, 208, 138, a)) for r, a in ((H*.13, 26), (H*.07, 60), (H*.028, 255))]
    im.alpha_composite(q.filter(ImageFilter.GaussianBlur(1.6))); q = Image.new('RGBA', im.size, (0, 0, 0, 0)); e = ImageDraw.Draw(q)
    for i in range(7): x = i/7*W+R.random()*W*.05; b = W*R.uniform(.03, .08); e.polygon([(x, 0), (x+b, 0), (x+b-H*.45, H), (x-H*.45, H)], fill=(176, 200, 226, 34))
    im.alpha_composite(q.filter(ImageFilter.GaussianBlur(3))); return im.resize((w, h), Image.LANCZOS)
def ring(w, h):
    im, d = big(w, h, '#8F7D66'); W = im.size[0]
    for i, r in enumerate(np.linspace(.5, .03, 15)): c = arr('#CDBB9B' if i % 2 else '#B7A281'); d.ellipse([W*(.5-r), W*(.5-r*.96), W*(.5+r), W*(.5+r*.96)], fill=(*[int(v) for v in c], 255))
    for a in (.4, 1.9, 4.2): d.line([(W/2, W/2), (W*(.5+.48*math.cos(a)), W*(.5+.48*math.sin(a)))], fill=(*rgb('#7D6A50'), 255), width=int(W*.012))
    return im.resize((w, h), Image.LANCZOS)
def chair(w, h): # the sign for wheelchairs on the ground
    im, d = big(w, h); W = im.size[0]; c = (248, 248, 244, 255); t = int(W*.09); d.ellipse([W*.40, W*.04, W*.54, W*.18], fill=c); d.line([(W*.47, W*.22), (W*.49, W*.52), (W*.72, W*.52), (W*.82, W*.82), (W*.92, W*.78)], fill=c, width=t, joint='curve'); d.line([(W*.48, W*.35), (W*.70, W*.35)], fill=c, width=t); d.arc([W*.18, W*.40, W*.70, W*.94], 20, 250, fill=c, width=t); return im.resize((w, h), Image.LANCZOS)

def paint():
    im = np.zeros((S, S, 4)); im[..., 3] = 255
    for k, a in dict(slate=slate, tar=tar, sheet=sheet, plaster=plaster, plinth=plinth, wood=wood, stack=stack, beech=lambda: leaves(256, '#38281F', ['#55332A', '#6B3D2E', '#7F4B32', '#8C5C3A', '#6E6A38', '#5A6E38', '#7D8045'], 5200, 81), green=lambda: leaves(128, '#243B20', ['#35592B', '#447034', '#588440', '#6F9A4A', '#89AE58'], 2900, 91)).items(): y, h = ROWS[k]; im[y:y+h, :, :3] = a()
    sheet_ = Image.fromarray(np.clip(im, 0, 255).astype('u1'), 'RGBA'); gr = noise(330, 100, 20, 7)*.18+noise(330, 100, 50, 8)*.22
    F = dict(tower=tower, pagoda=pagoda, auto=auto, noodle=noodle, mach1=lambda w, h: machine(w, h, True), mach2=lambda w, h: machine(w, h, False), board=terrace, old=old, knot=knot, orchid=lambda w, h: orchid(w, h, '#C77BD0', '#7A2A78', 1), orchid2=lambda w, h: orchid(w, h, '#FBF6F4', '#E3B64A', 2),
             tuft=lambda w, h: spray(w, h, ['#5C8A3C', '#79A34A', '#94B95C'], 120, 4, 'grass'), sprig=lambda w, h: spray(w, h, ['#5D8A40', '#7BA64E', '#9CBF60'], 90, 6, 'leaf'),
             sprig2=lambda w, h: spray(w, h, ['#7A3B2E', '#97502F', '#A9683A', '#7C7434', '#8B8A40'], 80, 7, 'leaf'), oldtop=oldtop, wheel=wheel, shutter=slats, blind=blind, door=door, room=room, ring=ring, chair=chair, white=lambda w, h: Image.new('RGBA', (w, h), (255, 255, 255, 255)), granite=lambda w, h: Image.fromarray(np.clip(row('#CDC8BE', gr), 0, 255).astype('u1')).convert('RGBA'))
    for k, f in F.items():
        x, y, w, h = PICS[k]; p = f(w, h).convert('RGBA'); a = np.asarray(p).astype(float)
        if k in ('knot', 'orchid', 'orchid2', 'tuft', 'sprig', 'sprig2', 'chair'): # behind the holes the colour of the neighbour goes on: no dark or light seams
            from scipy import ndimage as nd; q = nd.distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(q)]
        sheet_.paste(Image.fromarray(a.astype('u1'), 'RGBA'), (x, y))
    return sheet_
def check(): # no picture lies over another one
    m = np.zeros((S, S), int)
    for k, (x, y, w, h) in PICS.items(): assert x+w <= S and y+h <= S, k; assert not m[y:y+h, x:x+w].any(), k; m[y:y+h, x:x+w] = 1
check()
if __name__ == '__main__': import sys; paint().save(sys.argv[1])
