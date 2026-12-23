"""CHEN'S GARDEN, the rooms: the painted sheet (2048 x 2048). Everything is painted here with numbers; the photos were only looked at.
R[name] = (x0, y0, x1, y1) in dots of the sheet. paint(light) gives the picture; light = the baked light of the floor (resto_in.py), it lies in the
corner of the same sheet: red = open or in a corner, green = light of the windows, blue = light of the lamps."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
N = 2048
R = dict(dado=(0, 0, 544, 256), woodwall=(0, 256, 544, 768), marble=(544, 0, 1056, 512), stone=(1056, 0, 2048, 512), plaster=(544, 512, 800, 768), wood=(800, 512, 1056, 768), table=(1056, 512, 1312, 768), mat=(1312, 512, 1632, 752), front=(1632, 512, 2048, 768),
         warrior=(0, 768, 512, 1280), hero=(512, 768, 1024, 1280), etch=(1024, 768, 1536, 1024), paint=(1536, 768, 1888, 928), shade=(1536, 928, 1664, 1056), hat=(1664, 928, 1792, 1056), carve=(1792, 928, 2048, 1184), panel=(1888, 768, 1952, 928), blind=(1952, 768, 2048, 928),
         noodle=(1024, 1024, 1280, 1280), rice=(1280, 1024, 1536, 1280), curry=(0, 1280, 256, 1536), babi=(256, 1280, 512, 1536), wok=(512, 1280, 768, 1536), broth=(768, 1280, 1024, 1536), duck=(1024, 1280, 1280, 1536), crisp=(1280, 1280, 1536, 1536), plate=(1536, 1056, 1792, 1312), bottle=(1536, 1312, 2048, 1440), petal=(1536, 1440, 1664, 1536), leaf=(1664, 1440, 1792, 1536), napkin=(1792, 1184, 1920, 1312), yellow=(1920, 1184, 2048, 1312), door=(1792, 1440, 2048, 1536),
         flat=(0, 1536, 2048, 1600), etch2=(0, 1600, 512, 1856), panelwood=(512, 1600, 768, 1856),
         back=(768, 1600, 944, 1856), rear=(944, 1600, 1120, 1856), seat=(1120, 1600, 1312, 1792), side=(1120, 1792, 1312, 1856), arm=(768, 1856, 1024, 2048), piece=(1024, 1856, 1152, 2048), linen=(1312, 1600, 1568, 1856), drawers=(1568, 1600, 1824, 1728), exit=(1824, 1600, 1952, 1664), gift=(1312, 1856, 1568, 2048), sky=(1952, 1600, 2048, 1728), frame=(1568, 1728, 1824, 1792), rail=(1152, 1856, 1312, 1920), cloth=(1568, 1792, 1824, 2048), beam=(0, 1856, 512, 1984))
rng = np.random.default_rng(5)
srgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)/255
# plain colours: steps of 64 dots in the row 'flat'
FLAT = dict(white='#F4F1EA', wall='#EFEAE0', cream='#E9DFC9', jade='#A8CBB2', leg='#4A2A1C', dark='#2B1B16', black='#1B1A1C', brass='#D9A63C', brassd='#8C6420', steel='#C9CED2', steeld='#6C747A', cherry='#8E3520', cherryd='#5C2014', marble='#EFECE6', stem='#5E8A3A', green='#35D08A', glow='#FFE3A0', red='#C2352B', frame='#F7F7F4', glass='#DDEBEE', clay='#4B4A4C', claym='#6B6966', gold='#E3B54A', grey='#9A958A', pink='#E9B8DC', porcelain='#F3F4F6', blue='#3F62B0', orange='#F0922E', ice='#CFE0E8', tomato='#D8432A', dkgreen='#3E6B34', mud='#6A4A33')
FX = {k: i for i, k in enumerate(FLAT)}
def flat(name): i = FX[name]; x0, y0 = R['flat'][:2]; return (x0+i*64+20, y0+20, x0+i*64+44, y0+44)

def noise(w, h, cx, cy=None, octaves=4, wrap=True, seed=0):
    """soft clouds 0..1; cx, cy = how many of them across"""
    g = np.random.default_rng(seed); cy = cy or cx; out = np.zeros((h, w)); s = 0
    for o in range(octaves):
        a = g.random((max(1, int(cy*2**o)), max(1, int(cx*2**o)))); a = np.pad(a, ((0, 1), (0, 1)), mode='wrap'); y, x = np.mgrid[0:h, 0:w]; y = y/h*(a.shape[0]-1); x = x/w*(a.shape[1]-1)
        i, j = y.astype(int), x.astype(int); f, q = y-i, x-j; f, q = f*f*(3-2*f), q*q*(3-2*q); v = (a[i, j]*(1-q)+a[i, j+1]*q)*(1-f)+(a[i+1, j]*(1-q)+a[i+1, j+1]*q)*f; out += v/2**o; s += 1/2**o
    return out/s
def ramp(t, *cols):
    c = np.array([srgb(q) for q in cols]); t = np.clip(t, 0, 1)*(len(c)-1); i = np.minimum(t.astype(int), len(c)-2); f = (t-i)[..., None]; return c[i]*(1-f)+c[i+1]*f
def brushed(w, h, cols, n, long, wide, ang=90, seed=0, alpha=46, wob=.12, bend=.15, base=None): # the hand of a painter: many half open strokes over each other; the piece fits to itself on all sides
    g = np.random.default_rng(seed); S = 2; q = Image.new('RGB', (w*S, h*S), tuple(int(v*255) for v in np.mean([srgb(c) for c in cols], 0))) if base is None else im(base).resize((w*S, h*S)); d = ImageDraw.Draw(q, 'RGBA')
    for k in range(n):
        x, y, a, l, b = g.uniform(0, w*S), g.uniform(0, h*S), np.radians(ang)+g.normal(0, wob), g.uniform(*long)*S, g.normal(0, bend); c = tuple(int(v*255) for v in srgb(cols[g.integers(len(cols))])); P = [(x+l*(u-.5)*np.cos(a)-b*l*(u-.5)**2*np.sin(a), y+l*(u-.5)*np.sin(a)+b*l*(u-.5)**2*np.cos(a)) for u in np.linspace(0, 1, 6)]; wd = int(g.uniform(*wide)*S)
        for ox in (-w*S, 0, w*S):
            for oy in (-h*S, 0, h*S):
                if -l < x+ox < w*S+l and -l < y+oy < h*S+l: d.line([(X+ox, Y+oy) for X, Y in P], fill=c+(alpha,), width=wd, joint='curve')
    return ar(q.filter(ImageFilter.GaussianBlur(1.1)).resize((w, h), Image.LANCZOS))
def edge(a, x0, y0, x1, y1, w=5, light=.30, dark=.38, lit=None): # a painted moulding: light along the top and left, dark below and right, with a thin line of old gold on its back
    h_, w_ = a.shape[:2]; y, x = np.mgrid[0:h_, 0:w_]; d = np.minimum(np.minimum(x-x0, x1-x), np.minimum(y-y0, y1-y)); band = (d >= 0) & (d < w); s = np.where(np.minimum(y-y0, x-x0) == d, 1, -1); k = np.sin(np.clip(d/w, 0, 1)*np.pi)
    a *= np.where(band, 1+np.where(s > 0, light, -dark*.55)*k, 1)[..., None]; a *= (1-.42*np.exp(-((d+1.5)/1.6)**2))[..., None]; a *= (1-.30*np.exp(-((d-w-1.2)/1.8)**2)*(s > 0))[..., None]
    if lit is not None: q = np.exp(-((d-w*.5)/1.15)**2)[..., None]*np.where(s > 0, .85, .55)[..., None]; a[:] = a*(1-q)+srgb(lit)*q
    return a
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def im(a): return Image.fromarray((np.clip(a, 0, 1)*255).astype('u1'))
def ar(i): return np.asarray(i.convert('RGB'), float)/255

# ------------------------------------------------------------ surfaces
def marble():                                                    # warm brown polished stone full of small golden flecks, wide clouds under it, thin joints every 0.6 m (the piece is 2.4 m)
    n = 512; a = ramp(.5+.42*(noise(n, n, 5, seed=41)-.5)*2*.6+.10*(noise(n, n, 64, octaves=2, seed=42)-.5), '#623B22', '#73482B', '#845636', '#946540'); soft = lambda q: nd.gaussian_filter(q, .8, mode='wrap'); g = soft(noise(n, n, 128, octaves=1, seed=43)); h = soft(noise(n, n, 128, octaves=1, seed=44)); c = noise(n, n, 34, octaves=3, seed=45)
    a = a*(1-ss(g, .60, .74)[..., None]*.16)+srgb('#E2B478')*ss(h, .56, .74)[..., None]*.30+srgb('#B98650')*ss(c, .56, .80)[..., None]*.16; y, x = np.mgrid[0:n, 0:n]; t = n//4
    for i in range(4):
        for k in range(4): a[i*t:(i+1)*t, k*t:(k+1)*t] *= 1+.045*np.sin(i*5.1+k*3.7)
    d = np.minimum(np.minimum(x % t, t-1-x % t), np.minimum(y % t, t-1-y % t)); a *= (1-.24*np.exp(-(d/1.0)**2)-.04*np.exp(-(d/9)**2))[..., None]; return a
def stone(w=992, h=512):                                         # split stone in thin rows: sand, grey, rust, cream; every stone with a light top edge and a dark line under it
    out = np.zeros((h, w, 3)); y = 0; cols = ['#D6CFBF', '#CBC6B9', '#DED8CB', '#C8BEA8', '#BFBBB0', '#D2C6AF', '#E1DDD2', '#C5C2B9', '#CDBEA2', '#BAB8B0', '#DAD4C6', '#C9CBBE']; rough = noise(w, h, 40, 60, octaves=3, seed=7); long = noise(w, h, 9, 80, octaves=3, seed=8); lift = np.zeros((h, w))
    while y < h:
        q = min(int(rng.choice([13, 15, 16, 18, 20])), h-y); q = h-y if h-y-q < 6 else q; x = -int(rng.integers(0, 60)); 
        while x < w:
            l = int(rng.choice([44, 62, 84, 108, 140])); c = srgb(cols[rng.integers(len(cols))])*rng.uniform(.93, 1.04); a, b = max(0, x), min(w, x+l)
            if b > a:
                out[y:y+q, a:b] = c; u = np.linspace(0, 1, q)[:, None]; out[y:y+q, a:b] *= (1.05-.11*u)[..., None]; out[y+q-1:y+q, a:b] *= .60; out[y:y+1, a:b] *= 1.07; out[y:y+q, max(a, b-1):b] *= .72; lift[y:y+q, a:b] = rng.uniform(-1, 1)
            x += l
        y += q
    out *= (.84+.22*rough+.14*long)[..., None]; warm = ss(noise(w, h, 7, 5, seed=9), .55, .75)[..., None]; out = out*(1-warm*.12)+out*srgb('#F0C88E')*warm*.15; return out*(1+.07*lift[..., None])
def grain(w, h, cols, seed, bands=22, fine=.35):                 # wood: the lines run from below to above
    a = noise(w, h, bands, 1.6, octaves=3, seed=seed); b = noise(w, h, bands*4, 3, octaves=2, seed=seed+1); t = a*(1-fine)+b*fine; pores = ss(noise(w, h, w//2, 14, octaves=1, seed=seed+2), .78, .95); return ramp(ss(t, .25, .75), *cols)*(1-.28*pores[..., None])
CH = ('#7C3A28', '#96492F', '#A6573A', '#B4674A', '#8A4029')     # cherry wood, satin: warm red-brown, not black in the grain
def cherry(w, h, seed, n=420, long=(60, 190), wide=(2, 9)):      # wide soft bands, thin lines of the grain, a glow that runs over the boards
    a = brushed(w, h, CH, n, long, wide, 90, seed, 40, .018, .03, base=grain(w, h, CH[:4], seed, bands=max(4, w//34), fine=.25)); b = brushed(w, h, ('#6A2E1E', '#C27A56', '#7A3826'), n//2, (long[0]*.6, long[1]), (.6, 1.6), 90, seed+1, 34, .012, .03, base=a); return b*(.94+.12*noise(w, h, 3, 2, octaves=2, seed=seed+2))[..., None]
def dado(w=544, h=256):                                          # two pieces of the wooden dado, each 1.08 m: stiles, a routed frame with a thin light line, a panel; soft light from above
    a = cherry(w, h, 11); y = np.arange(h)[:, None]
    for k in range(2):
        x0 = k*272; p = a[:, x0:x0+272]; edge(p, 34, 44, 237, 214, 7, .34, .40, '#D79A62'); g_ = np.zeros((h, 272)); yy, xx = np.mgrid[0:h, 0:272]; inn = (xx > 42) & (xx < 230) & (yy > 52) & (yy < 206); p *= np.where(inn, 1.07-.14*(yy-52)/154., 1)[..., None]; p[:, :2] *= .55; p[:, 2:4] *= 1.14
    a *= (1.05-.20*(y/h)**1.6)[..., None]; a *= (1-.45*np.exp(-(y/5.)**2)-.35*ss(y, h-14, h))[..., None]; return a
def woodwall(w=544, h=512):                                      # the wooden walls of the entrance: boards of 0.9 m with a fine joint, 2.7 m wide and 2.6 m high
    a = cherry(w, h, 23, 760, (90, 300), (3, 12)); 
    for k in range(3): x = k*181; a[:, x:x+2] *= .50; a[:, x+2:x+4] *= 1.16
    return a
def plaster(n=256):                                              # white wall: broad strokes, warm and cool
    return brushed(n, n, ('#F0EBE1', '#EDE7DC', '#F3EEE6', '#EBE6DF', '#F1EADE'), 520, (30, 90), (9, 26), 20, 31, 44, .8, .3)
def cloth(n=256): a = plaster(n); return a*.25+srgb('#F6F3EC')*.75                            # the white cloth under the ceiling: hardly any paint to see
LEATHER = ('#D9CCB4', '#E3D8C3', '#CFC0A6', '#EAE1CF', '#D3C6AE')
def leather(w, h, seed, ang=90): a = brushed(w, h, LEATHER, w*h//90, (20, 70), (8, 22), ang, seed, 30, .5, .4); return a*.55+srgb('#E0D5C0')*.45*(.98+.04*noise(w, h, 40, octaves=2, seed=seed))[..., None]
def seam(a, pts, S=1):                                           # a stitched seam: dark groove, light lip
    h, w = a.shape[:2]; q = Image.new('L', (w*2, h*2), 0); d = ImageDraw.Draw(q); d.line([(x*2, y*2) for x, y in pts], fill=255, width=3, joint='curve'); m = np.asarray(q.filter(ImageFilter.GaussianBlur(1.2)).resize((w, h), Image.LANCZOS), float)/255; a *= (1-.42*m)[..., None]; l = np.roll(m, 2, 0)*.5+np.roll(m, 2, 1)*.5; a += (.10*l)[..., None]; return a
def folds(a, n, seed, box_, l=(14, 40), k=.14):                  # soft creases: a dark and a light line that run together and fade out
    g = np.random.default_rng(seed); h, w = a.shape[:2]; D, L_ = Image.new('L', (w*2, h*2), 0), Image.new('L', (w*2, h*2), 0); d, e = ImageDraw.Draw(D), ImageDraw.Draw(L_)
    for i in range(n): x, y, t, r, b = g.uniform(box_[0], box_[2]), g.uniform(box_[1], box_[3]), g.normal(0, .5)+(0 if i % 3 else 1.3), g.uniform(*l), g.uniform(-.5, .5); P = [(2*(x+r*(u-.5)*np.cos(t)-b*r*(u-.5)**2*np.sin(t)), 2*(y+r*(u-.5)*np.sin(t)+b*r*(u-.5)**2*np.cos(t))) for u in np.linspace(0, 1, 7)]; d.line(P[1:-1], fill=200, width=4); d.line(P, fill=90, width=2); e.line([(X, Y+5) for X, Y in P[1:-1]], fill=190, width=4)
    f = lambda q: np.asarray(q.filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.LANCZOS), float)[..., None]/255; return a*(1-k*f(D))*(1+k*.75*f(L_))
def back(w=176, h=256):                                          # inside of the back: a seam round it, creases where you lean
    a = folds(leather(w, h, 201), 12, 202, (30, 120, w-30, 230)); y = np.arange(h)[:, None]; a = seam(a, [(9, h), (9, 9), (w-9, 9), (w-9, h)]); a *= (1.07-.20*(y/h)**2.2)[..., None]; return a
def rear(w=176, h=256): a = folds(leather(w, h, 211), 5, 212, (20, 150, w-20, 240), k=.09); y = np.arange(h)[:, None]; a = seam(a, [(7, h), (7, 0)]); a = seam(a, [(w-7, h), (w-7, 0)]); a = seam(a, [(0, 13), (w, 13)]); return a*(1.05-.15*(y/h)**1.7)[..., None]
def seat(n=192): a = folds(leather(n, n, 221, 20), 16, 222, (34, 30, n-34, n-40)); a = seam(a, [(9, 9), (n-9, 9), (n-9, n-9), (9, n-9), (9, 9)]); y, x = np.mgrid[0:n, 0:n]; r = np.hypot((x-n/2)/(n*.42), (y-n*.52)/(n*.38)); return a*(1.03-.09*ss(1-r, 0, .8)+.05*np.exp(-((r-1)/.18)**2))[..., None]
def side(w=192, h=64): a = folds(leather(w, h, 231, 0), 5, 232, (10, 10, w-10, h-10), (20, 60), .10); a = seam(a, [(0, 7), (w, 7)]); y = np.arange(h)[:, None]; return a*(1.02-.24*(y/h)**1.4)[..., None]
def arm(w=256, h=192): a = folds(leather(w, h, 241), 8, 242, (20, 70, w-20, h-10), k=.10); a = seam(a, [(8, h), (8, 9), (w-8, 9), (w-8, h)]); y = np.arange(h)[:, None]; return a*(1.06-.22*(y/h)**1.6)[..., None]
def linen(n=256):                                                # grey table linen that hangs in folds, a hem below
    x = np.arange(n)/n*TAU_; y, X = np.mgrid[0:n, 0:n]; a = brushed(n, n, ('#8F8B82', '#9C978D', '#A8A398', '#858178'), 700, (20, 70), (3, 9), 90, 251, 40, .12); f = np.sin(X/n*TAU_*5+.6*np.sin(X/n*TAU_*2)); f = f*(.45+.55*y/n); a *= (1+.17*f-.10*(f < -.6))[..., None]; a *= (1+.03*((X+y) % 3 == 0))[..., None]; a[-12:-10] *= .80; return a
TAU_ = 6.283185
def drawers(w=256, h=128):                                       # the old dark sideboard under the hero: three drawers with brass
    a = brushed(w, h, ('#3A2016', '#4A2A1C', '#5A3422', '#2E1912'), 260, (30, 120), (2, 7), 0, 261, 60, .03)
    for k in range(3): x0 = 8+k*82; edge(a, x0, 12, x0+75, 60, 5, .5, .5, '#8A5A34'); edge(a, x0, 68, x0+75, 118, 5, .5, .5, '#8A5A34')
    q = im(a); d = ImageDraw.Draw(q)
    for k in range(3):
        for y in (36, 92): x = 45+k*82; d.ellipse((x-5, y-4, x+5, y+4), fill=(196, 150, 70)); d.arc((x-9, y-3, x+9, y+11), 0, 180, fill=(214, 170, 90), width=2)
    return ar(q)
def exit_(w=128, h=64):                                          # the green light: an arrow and a door, no words
    q = Image.new('RGB', (w*4, h*4), (232, 236, 230)); d = ImageDraw.Draw(q); d.rectangle((150, 36, 362, 220), fill=(22, 146, 92)); d.line([(190, 128), (300, 128)], fill='white', width=22); d.polygon([(284, 78), (340, 128), (284, 178)], fill='white'); d.rectangle((8, 8, w*4-9, h*4-9), outline=(190, 196, 190), width=8); return ar(q.resize((w, h), Image.LANCZOS))
def gift(w=256, h=192):                                          # four boxes with fine bottles for the cupboard above the bar: black, paper, gold, lamp-yellow (made up)
    a = np.zeros((h, w, 3)); y, x = np.mgrid[0:h, 0:64]
    for k, (b, c, l) in enumerate((('#17171C', '#3A3A44', '#C8A24A'), ('#CDBB98', '#B8A47E', '#6E5A3A'), ('#E8C24A', '#F6DE86', '#8A5A1A'), ('#C8382C', '#E8705A', '#F2D27A'))):
        p = np.ones((h, 64, 3))*srgb(b); r = np.hypot((x-32)/17., (y-112)/34.); p = np.where((r < 1)[..., None], srgb(c)*(1.15-.4*r[..., None]), p); p[(np.abs(x-32) < 5) & (y > 48) & (y < 84)] = srgb(c); p[(np.abs(x-32) < 6) & (y > 40) & (y < 52)] = srgb(l); p[(np.abs(x-32) < 12) & (y > 108) & (y < 126)] = srgb(l); p[y > 158] = srgb(l)*.8; p *= (1.08-.22*np.abs(x/32.-1))[..., None]; p[:, :2] *= 1.5; p[:, -2:] *= .5; a[:, k*64:k*64+64] = p
    return a
def sky(w=96, h=128): y = np.linspace(0, 1, h)[:, None]*np.ones((1, w)); a = ramp(y, '#DDEFFA', '#EAF6FB', '#CFE6C0', '#9CC77E'); return a
def rail(w=160, h=64): a = brushed(w, h, ('#9A5038', '#A65E42', '#8F4732', '#B06E4E'), 120, (40, 140), (2, 6), 0, 271, 60, .02); y = np.arange(h)[:, None]; return a*(1.16-.5*ss(y, 24, 60)-.3*np.exp(-((y-30)/3.)**2))[..., None]
def beam(w=512, h=128):                                          # the dark carved beams of the big lamps
    a = brushed(w, h, ('#3A2214', '#4E2F1B', '#5F3B22', '#2C190E'), 420, (60, 200), (2, 7), 0, 281, 60, .02); y = np.arange(h)[:, None]; a *= (1.12-.3*(y/h))[..., None]; edge(a, 6, 14, w-7, h-15, 6, .6, .5, '#A8763C'); q = im(a); d = ImageDraw.Draw(q)
    for x in range(30, w-30, 46):
        for o, c in ((3, (20, 10, 5)), (0, (158, 108, 56))): d.line([(x+o, 44+o), (x+30+o, 44+o), (x+30+o, 82+o), (x+8+o, 82+o), (x+8+o, 60+o), (x+20+o, 60+o)], fill=c, width=5, joint='curve')
    return ar(q)
def framew(w=256, h=64): a = np.ones((h, w, 3))*srgb('#F4F2EC'); a *= (.97+.05*noise(w, h, 6, 2, seed=291))[..., None]; y = np.arange(h)[:, None]; return a*(1.03-.12*ss(y, 40, 64))[..., None]
def table():                                                     # deep polished cherry
    a = brushed(256, 256, ('#6E2C1B', '#87402A', '#9A4C31', '#7A3420', '#A85C3C'), 420, (80, 260), (2, 9), 90, 15, 46, .02, .03, base=grain(256, 256, ('#6A2A1A', '#83392A', '#96482E'), 15, bands=7)); return a
def mat(w=320, h=240):                                           # beige woven place mat 0.42 x 0.30 with fork and spoon left, two knives right; the middle stays free for napkin or plate
    y, x = np.mgrid[0:h, 0:w]; a = np.ones((h, w, 3))*srgb('#CFC4AA'); sq = ((x//40+y//40) % 2); a *= (.965+.05*sq)[..., None]; a *= (1+.07*np.sin(x*np.pi/2)*np.sin(y*np.pi/2)+.05*np.sin(x*1.1+sq*1.6))[..., None]; e = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y)); a *= (1-.30*ss(e, 5, 0))[..., None]
    big = im(a).resize((w*3, h*3), Image.BICUBIC); sh = Image.new('L', big.size, 0); d2 = ImageDraw.Draw(sh); d = ImageDraw.Draw(big); S = (226, 228, 230); D = (120, 122, 126)
    def fork(cx, dd, c, o=0):
        dd.line([(cx+o, 610+o), (cx+o, 330+o)], fill=c, width=13); dd.ellipse((cx-13+o, 560+o, cx+13+o, 625+o), fill=c)
        for k in (-15, -5, 5, 15): dd.line([(cx+k+o, 130+o), (cx+k+o, 250+o)], fill=c, width=6)
        dd.ellipse((cx-19+o, 225+o, cx+19+o, 340+o), fill=c)
    def spoon(cx, dd, c, o=0): dd.line([(cx+o, 610+o), (cx+o, 260+o)], fill=c, width=12); dd.ellipse((cx-24+o, 130+o, cx+24+o, 280+o), fill=c); dd.ellipse((cx-13+o, 560+o, cx+13+o, 625+o), fill=c)
    def knife(cx, dd, c, o=0): dd.rounded_rectangle((cx-11+o, 390+o, cx+11+o, 625+o), 10, fill=c); dd.polygon([(cx-11+o, 400+o), (cx-9+o, 150+o), (cx+4+o, 118+o), (cx+11+o, 400+o)], fill=c)
    for f, cx in ((fork, 80), (spoon, 150), (knife, 830), (knife, 890)): f(cx, d2, 150, 8)
    sh = sh.filter(ImageFilter.GaussianBlur(7)); big = Image.composite(Image.new('RGB', big.size, (70, 52, 36)), big, sh); d = ImageDraw.Draw(big)
    for f, cx in ((fork, 80), (spoon, 150), (knife, 830), (knife, 890)): f(cx, d, D, 2); f(cx, d, S)
    d.ellipse((135, 150, 158, 240), fill=(255, 255, 255)); d.line([(826, 160), (826, 380)], fill=(255, 255, 255), width=4); d.line([(886, 160), (886, 380)], fill=(255, 255, 255), width=4); return ar(big.resize((w, h), Image.LANCZOS))
def front(w=416, h=256):                                         # the bar: white marble with thin red-brown veins; below a frame
    a = np.ones((h, w, 3))*srgb('#F1EEE8'); a *= (.93+.10*noise(w, h, 5, 3, seed=21))[..., None]; q = im(a); d = ImageDraw.Draw(q)
    for k in range(16):
        x, y = rng.uniform(0, w), 0; p = [(x, y)]
        while y < h: x += rng.uniform(-9, 12); y += rng.uniform(5, 16); p.append((x, y))
        c = [(196, 150, 128), (205, 186, 170), (180, 120, 98), (214, 200, 186)][k % 4]; d.line(p, fill=c, width=1 if k % 3 else 2)
    q = q.filter(ImageFilter.GaussianBlur(.6)); return ar(q)

# ------------------------------------------------------------ pictures and glass
def etch(w=512, h=256):                                          # golden glass: a pagoda, a bridge with a railing, lotus. alpha: how thick
    S = 2; q = Image.new('L', (w*S, h*S), 0); d = ImageDraw.Draw(q); L = lambda p, wd=5, f=235: d.line([(x*S, y*S) for x, y in p], fill=f, width=wd, joint='curve')
    for k, (cy, hw) in enumerate(((70, 34), (112, 46), (158, 58))): # roofs
        d.polygon([(S*(120-hw), S*cy), (S*(120-hw*.55), S*(cy-22)), (S*(120+hw*.55), S*(cy-22)), (S*(120+hw), S*cy), (S*(120+hw*.8), S*(cy+3)), (S*(120-hw*.8), S*(cy+3))], fill=210); d.rectangle((S*(120-hw*.5), S*(cy+3), S*(120+hw*.5), S*(cy+22)), fill=110)
        for t in (-.4, -.13, .13, .4): L([(120+hw*t, cy+3), (120+hw*t, cy+22)], 6)
    d.polygon([(S*114, S*48), (S*120, S*18), (S*126, S*48)], fill=230)
    d.rectangle((S*20, S*212, S*250, S*256), fill=120)
    for y in range(212, 256, 11):
        L([(20, y), (250, y)], 3)
        for x in range(20+(y//11 % 2)*11, 250, 22): L([(x, y), (x, y+11)], 3)
    for x in range(30, 250, 24): L([(x, 212), (x, 186)], 7)
    L([(24, 188), (250, 188)], 7); L([(24, 200), (250, 200)], 4)
    def lotus(cx, cy, r):                                        # every petal a leaf shape with a line round it, the outer ones first
        for a in (-1.5, 1.5, -1.05, 1.05, -.62, .62, -.25, .25, 0): k = r*(1-.10*abs(a)); u = np.linspace(0, 1, 9); wd = .26*k*np.sin(np.pi*u**.8); P = [(S*(cx+k*t*np.sin(a)+w_*sg*np.cos(a)), S*(cy-k*t*np.cos(a)+w_*sg*np.sin(a))) for sg in (1, -1) for t, w_ in (zip(u, wd) if sg > 0 else zip(u[::-1], wd[::-1]))]; d.polygon(P, fill=int(150+30*abs(np.cos(a*3)))); d.line(P, fill=252, width=4)
    for c in ((350, 96, 58), (440, 176, 50), (318, 196, 40), (466, 70, 38)): lotus(*c)
    for x0, x1 in ((350, 340), (440, 430), (318, 312), (466, 455)): L([(x0, 96 if x0 == 350 else 176 if x0 == 440 else 196 if x0 == 318 else 70), (x1, 256)], 5, 200)
    for cx, cy, r in ((395, 226, 34), (290, 160, 26), (480, 226, 26)): d.pieslice((S*(cx-r), S*(cy-r*.5), S*(cx+r), S*(cy+r*.5)), 20, 340, fill=140, outline=240)
    m = np.asarray(q.resize((w, h), Image.LANCZOS), float)/255; a = ramp(m, '#D79A2E', '#F3CE74', '#FFF1C4'); return np.dstack([a, .50+.45*m])
def etch2(w=512, h=256):                                         # clear glass with frosted flowers (the inner door, the window to the south room)
    q = Image.new('L', (w*2, h*2), 0); d = ImageDraw.Draw(q); d.rectangle((0, 400, w*2, 470), fill=120)
    for x in range(40, w*2, 90): d.ellipse((x-16, 420, x+16, 450), fill=230)
    for cx, cy, r in ((300, 190, 90), (700, 270, 74), (880, 130, 66)):
        d.line([(cx, cy), (cx+30, 512)], fill=190, width=7)
        for k in range(6): # five round petals with a line, a heart
            a = k*1.0472+.3; x, y = cx+r*.52*np.cos(a), cy+r*.52*np.sin(a); d.ellipse((x-r*.42, y-r*.42, x+r*.42, y+r*.42), fill=120, outline=250, width=4)
        d.ellipse((cx-r*.2, cy-r*.2, cx+r*.2, cy+r*.2), fill=230)
    m = np.asarray(q.resize((w, h), Image.LANCZOS), float)/255; return np.dstack([ramp(m, '#D5E6EA', '#FFFFFF'), .10+.7*m])
def painting(w=352, h=160):                                      # the abstract one: rays of cream, ochre, rust, plum and charcoal that run to a light middle, a white bow, two small figures
    y, x = np.mgrid[0:h, 0:w]; dx, dy = (x-w*.63)/h, (y-h*.40)/h; r = np.hypot(dx, dy); ang = (np.degrees(np.arctan2(dy, dx))+9*(noise(w, h, 26, 12, seed=33)-.5)) % 360
    S_ = [(0, '#EADCC6'), (8, '#8A7074'), (22, '#4C4148'), (42, '#5E483C'), (52, '#CFC2AE'), (62, '#F1E9DA'), (104, '#F1E9DA'), (110, '#9A7470'), (121, '#4B3C3B'), (131, '#B99526'), (152, '#CBA935'), (160, '#CDC6A8'), (170, '#E9E2D2'), (181, '#B58E92'), (190, '#8C6470'), (199, '#E3CDB0'), (212, '#EEDFC0'), (224, '#D9C7AE'), (232, '#6B4A45'), (247, '#8A5A48'), (252, '#BC7136'), (264, '#C98444'), (270, '#EDE5D4'), (298, '#EDE5D4'), (302, '#C6922B'), (322, '#B98426'), (328, '#6A4642'), (346, '#7C5850'), (352, '#E6D4BC'), (360, '#EADCC6')]
    at = np.array([s[0] for s in S_], float); C_ = np.array([srgb(s[1]) for s in S_]); a = np.stack([np.interp(ang, at, C_[:, k]) for k in range(3)], -1); far = ss(r, .75, 1.5)[..., None]*ss(np.abs(ang-172), 26, 8)[..., None]; a = a*(1-.75*far)+srgb('#4F4C4C')*.75*far; hot = ss(r, .40, .10)[..., None]; a = a*(1-hot)+srgb('#F7F1E4')*hot
    a *= (.88+.24*noise(w, h, 9, 22, seed=31))[..., None]; bow = ss(np.abs(np.hypot((x-w*.60)/(h*1.02), (y-h*.98)/(h*.62))-1), .10, .02)[..., None]*(x < w*.62)[..., None]*(y < h*.9)[..., None]*.85; a = a*(1-bow)+srgb('#F6EFE1')*bow; q = im(a).filter(ImageFilter.GaussianBlur(.8)); d = ImageDraw.Draw(q)
    for u, v in ((.622, .40), (.655, .36)): X, Y = w*u, h*v; d.ellipse((X-2.5, Y-3, X+2.5, Y+3), fill=(120, 62, 48)); d.line([(X, Y+3), (X+.5, Y+20)], fill=(128, 66, 50), width=4); d.line([(X, Y+20), (X-2.5, Y+36)], fill=(128, 66, 50), width=2); d.line([(X+.5, Y+20), (X+3, Y+35)], fill=(128, 66, 50), width=2)
    return ar(q)
def shade(n=128):                                                # the drum of a lamp: warm parchment with a border of flowers and fine fretwork
    y, x = np.mgrid[0:n, 0:n]; a = np.ones((n, n, 3))*srgb('#F6E3AE'); k = ((np.sin(x*np.pi/8)*np.sin(y*np.pi/8)) > .25)*1.; k = k*((y > 24) & (y < 104)); a = a*(1-.20*k[..., None])+srgb('#C99A4A')*.20*k[..., None]
    for y0 in (8, 110): b = (np.abs(y-y0-4) < 7); f = ((x//8) % 2 == 0); a[b & f] = srgb('#B8472F'); a[b & ~f] = srgb('#D9A648')
    for y0 in (0, 20, 104, 124): a[(y >= y0) & (y < y0+3)] = srgb('#7A4A22')
    return a
def hat(n=128):                                                  # bamboo slats from the top down
    y, x = np.mgrid[0:n, 0:n]; s = (x % 16)/16; a = ramp(np.sin(s*np.pi), '#2C1810', '#5A3420', '#7E4C2C'); return a*(.82+.3*noise(n, n, 16, 6, seed=41))[..., None]*(1-.25*(y % 32 < 2))[..., None]
def carve(n=256):                                                # carved dark wood: a square with a knot, golden rim (big lamps, feet, stand)
    y, x = np.mgrid[0:n, 0:n]; u, v = (x-n/2)/(n/2), (y-n/2)/(n/2); a = grain(n, n, ('#22120B', '#38200F', '#4A2C16'), 44, bands=10); m = np.maximum(abs(u), abs(v)); q = im(a); d = ImageDraw.Draw(q)
    d.rectangle((12, 12, n-13, n-13), outline=(168, 120, 52), width=5); d.rectangle((30, 30, n-31, n-31), outline=(18, 9, 5), width=6)
    for o, c in ((3, (14, 7, 4)), (0, (122, 78, 38))):
        for p in ([(60, 60), (196, 60), (196, 196), (60, 196), (60, 60)], [(128, 44), (212, 128), (128, 212), (44, 128), (128, 44)], [(92, 128), (128, 92), (164, 128), (128, 164), (92, 128)]): d.line([(X+o, Y+o) for X, Y in p], fill=c, width=9, joint='curve')
    return ar(q)
def panel(w=64, h=160):                                          # the light panels: rosy white above, deep red below
    y = np.linspace(0, 1, h)[:, None]*np.ones((1, w)); a = ramp(y, '#F3DAD2', '#F2C6BC', '#EFA598', '#EC8274', '#E86A5C'); x = np.arange(w)[None]; a *= (1-.12*np.abs(x/w-.5)*2)[..., None]; return a
def blind(w=96, h=160): y, x = np.mgrid[0:h, 0:w]; a = np.ones((h, w, 3))*srgb('#D9CDB4'); a *= (.95+.06*noise(w, h, 6, 9, seed=51)+.03*np.sin(y*1.6))[..., None]; a[-7:] *= .72; return a

# ------------------------------------------------------------ the statues: front view left, back view right (each 256 x 512, from head to foot)
def warrior(w=512, h=512):
    a = np.ones((h, w, 3))*srgb('#46464A'); a *= (.72+.55*noise(w, h, 14, 14, octaves=5, seed=61))[..., None]; dust = ss(noise(w, h, 7, 9, octaves=4, seed=62), .50, .74)[..., None]; a = a*(1-dust*.42)+srgb('#8C8070')*dust*.42; S = 2; q = im(a).resize((w*S, h*S)); d = ImageDraw.Draw(q); LI, DK = (152, 142, 124), (22, 21, 23)
    def L(p, wd=2, c=LI):
        P = [(x*S, y*S) for x, y in p]; d.line([(x+2, y+3) for x, y in P], fill=DK, width=wd*S, joint='curve'); d.line(P, fill=c, width=max(2, wd*S-2), joint='curve')
    def curl(x, y, r, o=0., f=1, wd=1): t = np.linspace(0, 5.4, 15); L([(x+f*r*(1-u/6.4)*np.cos(u+o), y+r*(1-u/6.4)*np.sin(u+o)) for u in t], wd)
    for ox, back in ((0, 0), (256, 1)):
        c = ox+128
        if not back: # face, broad collar with scrolls that crosses above the belt
            for s in (-1, 1): d.ellipse(((c+s*10-5)*S, 62.5*S, (c+s*10+5)*S, 67*S), fill=(20, 19, 21)); d.ellipse(((c+s*10-2)*S, 63*S, (c+s*10+2)*S, 66*S), fill=(120, 114, 104)); L([(c+s*17, 58), (c+s*9, 56), (c+s*3, 59)], 1, (26, 25, 27)); L([(c+s*2, 81), (c+s*9, 84), (c+s*14, 90)], 1, (150, 142, 128))
            L([(c-6, 85), (c+6, 85)], 1, (20, 18, 20))
            for x in (-4, 0, 4): L([(c+x, 96), (c+x*.4, 112)], 1, (120, 114, 102))
            for s in (1, -1):
                d.polygon([(X*S, Y*S) for X, Y in ((c+s*34, 112), (c+s*50, 128), (c+s*30, 172), (c-s*4, 212), (c-s*22, 212), (c+s*10, 160))], fill=(58, 56, 56)); L([(c+s*34, 112), (c+s*10, 160), (c-s*22, 212)], 2); L([(c+s*50, 128), (c+s*30, 172), (c-s*4, 212)], 2)
                for k, (x, y) in enumerate(((38, 128), (30, 146), (20, 164), (8, 182), (-6, 198))): curl(c+s*x, y, 6, k, s)
        else: L([(c-26, 104), (c, 118), (c+26, 104)], 3); L([(c-62, 150), (c-20, 190), (c-26, 214)], 2); L([(c+62, 150), (c+20, 190), (c+26, 214)], 2)
        for y in (214, 223, 231, 239, 250): L([(c-62, y), (c+62, y)], 3 if y in (214, 250) else 1)
        for x in range(-56, 60, 14): L([(c+x, 257), (c+x+8, 257), (c+x+8, 265), (c+x, 265), (c+x, 257)], 1)
        L([(c-64, 272), (c+64, 272)], 3); n = 60; t = np.linspace(0, 1, n); bx, by = c-54+104*t, 362+36*np.sin(t*8.2)+22*t # a dragon between clouds in the skirt
        for i in range(0, n, 2): r = 8*np.sin(np.pi*min(1, t[i]*.86+.10)); L([(bx[i], by[i]-r), (bx[i]+4, by[i]-r-5)], 1)
        for wd, col in ((13, DK), (11, (104, 98, 88))): d.line([(x*S, y*S) for x, y in zip(bx, by)], fill=col, width=wd*S, joint='curve')
        for i in range(2, n-2, 2): d.arc(((bx[i]-5)*S, (by[i]-5)*S, (bx[i]+5)*S, (by[i]+5)*S), 100, 260, fill=LI, width=2)
        d.ellipse(((bx[-1]-9)*S, (by[-1]-8)*S, (bx[-1]+10)*S, (by[-1]+7)*S), fill=(122, 114, 100), outline=DK, width=3); L([(bx[-1]-2, by[-1]-7), (bx[-1]-14, by[-1]-18)], 2); L([(bx[-1]+4, by[-1]-7), (bx[-1]-4, by[-1]-21)], 2); d.ellipse(((bx[-1]+1)*S, (by[-1]-4)*S, (bx[-1]+4)*S, (by[-1]-1)*S), fill=DK)
        for i in (12, 26, 40): L([(bx[i], by[i]+5), (bx[i]-4, by[i]+16), (bx[i]+3, by[i]+20)], 2)
        for k in range(22): curl(c+rng.uniform(-64, 64), rng.uniform(284, 325) if k % 2 else rng.uniform(420, 474), rng.uniform(5, 10), rng.uniform(0, 6), 1 if k % 4 else -1)
        L([(c-76, 484), (c+76, 484)], 3); L([(c-76, 494), (c+76, 494)], 2)
        for s in (-1, 1):
            for k in range(4): L([(c+s*(64+k*7), 142+k*9), (c+s*(78+k*7), 186+k*9), (c+s*(70+k*7), 236+k*4)], 1)
    return ar(q.resize((w, h), Image.LANCZOS))
def hero(w=512, h=512):
    a = grain(w, h, ('#6A3E1C', '#93602F', '#B57C44', '#CC9358'), 71, bands=26, fine=.5); a *= (.80+.36*noise(w, h, 18, 18, octaves=4, seed=72))[..., None]; S = 2; q = im(a).resize((w*S, h*S)); d = ImageDraw.Draw(q); LI, DK = (226, 174, 110), (58, 30, 12)
    def L(p, wd=2, c=LI): P = [(x*S, y*S) for x, y in p]; d.line([(x+3, y+3) for x, y in P], fill=DK, width=wd*S, joint='curve'); d.line(P, fill=c, width=max(2, wd*S-2), joint='curve')
    for ox, back in ((0, 0), (256, 1)):
        c = ox+128
        for r in range(6): # scales of the armour, belt, folds
            for x in range(-5, 6): X, Y = c+x*11+(r % 2)*5, 184+r*10; L([(X-5, Y), (X, Y+7), (X+5, Y)], 1)
        L([(c-46, 246), (c+46, 246)], 4); L([(c-46, 256), (c+46, 256)], 2); L([(c-46, 292), (c+46, 292)], 3)
        for x in range(-60, 64, 10): L([(c+x*.7, 298), (c+x+4*np.sin(x), 360), (c+x*1.12, 430)], 2 if x % 20 else 1)
        for s in (-1, 1):
            for k in range(6): L([(c+s*(46+k*8), 186+k*6), (c+s*(54+k*9), 240+k*7), (c+s*(48+k*9), 290+k*8)], 2)
        for k in range(18): x, y = c+rng.uniform(-80, 80), rng.uniform(446, 505); L([(x-9, y+4), (x, y-6), (x+10, y+5)], 3)
        if not back: # face and beard
            for s in (-1, 1): d.ellipse(((c+s*7-4)*S, 138*S, (c+s*7+4)*S, 142*S), fill=(40, 20, 8)); L([(c+s*15, 128), (c+s*8, 131), (c+s*2, 134)], 2, (52, 26, 10)); L([(c+s*2, 153), (c+s*9, 160), (c+s*14, 176)], 1)
            L([(c-5, 158), (c+5, 158)], 1, (60, 28, 14))
            for x in range(-13, 15, 3): L([(c+x, 166), (c+x*.9+2, 210), (c+x*.5+5, 262)], 1, LI if x % 2 else (112, 66, 30))
        for y in (112, 120): L([(c-20, y), (c, y+3), (c+20, y)], 1)
    return ar(q.resize((w, h), Image.LANCZOS))

# ------------------------------------------------------------ food, seen from above: a round picture of the plate's content
def disc(cols, seed, cells=9):
    n = 256; a = ramp(ss(noise(n, n, cells, octaves=4, seed=seed), .28, .72), *cols); return a
def bits(q, seed, n, make, r1=112, r0=0):
    g = np.random.default_rng(seed); d = ImageDraw.Draw(q)
    for _ in range(n): r = np.sqrt(g.uniform(r0*r0, r1*r1)); t = g.uniform(0, 6.283); make(d, g, 256+2*r*np.cos(t), 256+2*r*np.sin(t), g.uniform(0, 6.283))
def ring(d, g, x, y, t): r = g.uniform(9, 14); d.ellipse((x-r-3, y-r*.7+2, x+r+3, y+r*.7+5), fill=(52, 70, 20)); d.ellipse((x-r, y-r*.7, x+r, y+r*.7), fill=(92, 164, 52)); d.ellipse((x-r*.62, y-r*.42, x+r*.62, y+r*.42), fill=(214, 236, 164)); d.ellipse((x-r*.3, y-r*.2, x+r*.3, y+r*.2), fill=(120, 168, 70))
def strip(c, l=30, w=9):
    def f(d, g, x, y, t): dx, dy = np.cos(t)*l*g.uniform(.6, 1.2), np.sin(t)*l*g.uniform(.6, 1.2); d.line([(x-dx+2, y-dy+5), (x+dx+2, y+dy+5)], fill=tuple(int(v*.38) for v in c), width=w); d.line([(x-dx, y-dy), (x+dx, y+dy)], fill=c, width=w); d.line([(x-dx*.8, y-dy*.8-2), (x+dx*.8, y+dy*.8-2)], fill=tuple(min(255, int(v*1.25+20)) for v in c), width=3)
    return f
def chunk(c, r=26):
    def f(d, g, x, y, t):
        p = [(x+r*g.uniform(.7, 1.15)*np.cos(t+k*.785)*1.25, y+r*g.uniform(.7, 1.1)*np.sin(t+k*.785)) for k in range(8)]; d.polygon([(X+3, Y+8) for X, Y in p], fill=tuple(int(v*.40) for v in c)); d.polygon(p, fill=c); d.polygon([(x+(X-x)*.62-4, y+(Y-y)*.62-5) for X, Y in p], fill=tuple(min(255, int(v*1.13+12)) for v in c)); d.line([(x-r*.4, y-r*.35), (x+r*.3, y-r*.5)], fill=(255, 246, 224), width=4)
    return f
def noodle():
    q = im(disc(('#7A4312', '#A8641E', '#C58430'), 81)).resize((512, 512)); d = ImageDraw.Draw(q); g = np.random.default_rng(82)
    for k in range(230):
        x, y, t = g.uniform(20, 492), g.uniform(20, 492), g.uniform(0, 6.28); p = []; b = g.uniform(-.16, .16)
        for i in range(12): p.append((x, y)); x += 15*np.cos(t); y += 15*np.sin(t); t += b
        c = np.array([(224, 158, 62), (238, 182, 88), (206, 136, 46), (246, 200, 112)][k % 4]); d.line([(X+2, Y+5) for X, Y in p], fill=(92, 48, 12), width=11, joint='curve'); d.line(p, fill=tuple(c), width=9, joint='curve'); d.line([(X-1, Y-2) for X, Y in p], fill=tuple(np.minimum(255, c+34)), width=3, joint='curve')
    bits(q, 83, 13, chunk((232, 196, 140), 25)); bits(q, 84, 12, strip((226, 110, 34), 30)); bits(q, 85, 10, strip((110, 160, 56), 30)); bits(q, 86, 14, ring); return ar(q.resize((256, 256), Image.LANCZOS))
def rice():
    q = im(disc(('#B07A36', '#D9A95C', '#E8C27A'), 91)).resize((512, 512)); g = np.random.default_rng(92); d = ImageDraw.Draw(q)
    for k in range(2600): x, y, t = g.uniform(0, 512), g.uniform(0, 512), g.uniform(0, 3.14); c = [(244, 214, 150), (232, 190, 112), (250, 230, 180), (222, 172, 92)][k % 4]; dx, dy = 6*np.cos(t), 6*np.sin(t); d.line([(x-dx+1, y-dy+3), (x+dx+1, y+dy+3)], fill=(140, 86, 32), width=6); d.line([(x-dx, y-dy), (x+dx, y+dy)], fill=c, width=5)
    bits(q, 93, 12, chunk((238, 206, 150), 20)); bits(q, 94, 16, strip((232, 116, 40), 11, 11)); bits(q, 95, 20, lambda d, g, x, y, t: (d.ellipse((x-9, y-6, x+9, y+12), fill=(60, 90, 24)), d.ellipse((x-9, y-9, x+9, y+9), fill=(122, 184, 66)), d.ellipse((x-5, y-6, x+1, y), fill=(200, 232, 140)))); bits(q, 96, 12, ring); bits(q, 97, 10, chunk((250, 214, 92), 15)); return ar(q.resize((256, 256), Image.LANCZOS))
def curry():
    q = im(disc(('#B98A22', '#D9AC3A', '#E9C65C'), 101, 5)).resize((512, 512)); bits(q, 102, 16, chunk((240, 208, 130), 34)); bits(q, 103, 11, strip((214, 48, 30), 36, 13)); bits(q, 104, 9, strip((236, 124, 40), 26, 15)); bits(q, 105, 8, strip((244, 230, 180), 40, 9)); bits(q, 106, 15, ring); return ar(q.resize((256, 256), Image.LANCZOS))
def babi():
    q = im(disc(('#A62A0C', '#CC3F14', '#E4602A'), 111, 5)).resize((512, 512)); d = ImageDraw.Draw(q)
    for k in range(7): x = 108+k*44; d.rounded_rectangle((x+4, 150+(k % 2)*8, x+44, 372), 16, fill=(84, 20, 6)); d.rounded_rectangle((x, 142+(k % 2)*8, x+40, 360), 16, fill=(190, 84, 34)); d.rounded_rectangle((x+3, 144+(k % 2)*8, x+37, 180), 12, fill=(226, 138, 60)); d.rounded_rectangle((x+6, 200, x+15, 340), 5, fill=(222, 128, 66)); d.rounded_rectangle((x+22, 190, x+31, 330), 5, fill=(152, 54, 22))
    bits(q, 113, 160, lambda d, g, x, y, t: d.line([(x, y), (x+5*np.cos(t), y+5*np.sin(t))], fill=(70, 88, 28), width=4), 80); return ar(q.resize((256, 256), Image.LANCZOS))
def wok():
    q = im(disc(('#5A2A0C', '#7E4212', '#A0601E'), 121, 6)).resize((512, 512)); bits(q, 122, 13, strip((92, 140, 44), 34, 24)); bits(q, 123, 10, strip((232, 112, 36), 26, 20)); bits(q, 124, 9, strip((196, 44, 30), 30, 14)); bits(q, 125, 9, chunk((86, 54, 34), 26)); bits(q, 126, 10, strip((238, 218, 160), 26, 12))
    def shrimp(d, g, x, y, t):
        for o, c, w in ((6, (96, 44, 16), 30), (0, (246, 168, 112), 28), (-3, (255, 214, 172), 11)): d.arc((x-32, y-28+o, x+32, y+30+o), np.degrees(t), np.degrees(t)+230, fill=c, width=w)
    bits(q, 127, 8, shrimp, 92); return ar(q.resize((256, 256), Image.LANCZOS))
def broth():
    q = im(disc(('#C78A2C', '#E0AE4E', '#EFC873'), 131, 4)).resize((512, 512)); bits(q, 132, 10, strip((110, 168, 60), 32, 16)); bits(q, 133, 6, strip((236, 124, 40), 18, 18)); bits(q, 134, 18, ring); bits(q, 135, 26, lambda d, g, x, y, t: d.ellipse((x-7, y-7, x+7, y+7), outline=(255, 226, 140), width=2)); return ar(q.resize((256, 256), Image.LANCZOS))
def duck():
    q = im(disc(('#9E3A08', '#C65410', '#E07A22'), 141, 4)).resize((512, 512)); bits(q, 142, 9, chunk((150, 74, 30), 36), 92); d = ImageDraw.Draw(q)
    for k in range(4):
        x = 176+k*52; p = [(x+58*np.cos(t)*(1+.06*np.cos(t*9)), 250+86*np.sin(t)*(1+.06*np.cos(t*9))) for t in np.linspace(0, 6.283, 40)]; d.polygon([(X+5, Y+6) for X, Y in p], fill=(150, 88, 16)); d.polygon(p, fill=(250, 214, 92)); d.line(p, fill=(236, 178, 48), width=4)
        for t in np.linspace(0, 6.283, 13)[:-1]: d.line([(x+14*np.cos(t), 250+20*np.sin(t)), (x+48*np.cos(t), 250+72*np.sin(t))], fill=(255, 234, 146), width=3)
    return ar(q.resize((256, 256), Image.LANCZOS))
def crisp():                                                     # golden and fried: rolls, balls; the lower half pale and steamed: dumplings
    a = ramp(ss(noise(256, 256, 12, octaves=4, seed=151), .25, .75), '#A8611C', '#D08B30', '#EDB458'); b = ramp(ss(noise(256, 256, 7, octaves=3, seed=152), .2, .8), '#E6D8BC', '#F4EAD6', '#FFFAEF'); a[128:] = b[128:]; return a
def plate():                                                     # white porcelain seen from above, with a red fish swish on the rim
    y, x = np.mgrid[0:256, 0:256]; r = np.hypot(x-128, y-128)/128; a = np.ones((256, 256, 3))*srgb('#F6F4EF'); a *= (1-.10*ss(r, .60, .68)*ss(r, .78, .70)-.16*ss(r, .95, 1)+.04*ss(r, .78, .86))[..., None]; q = im(a); d = ImageDraw.Draw(q)
    for t in (.7, 3.84): cx, cy = 128+108*np.cos(t), 128+108*np.sin(t); d.ellipse((cx-13, cy-5, cx+13, cy+5), fill=(196, 40, 32)); d.polygon([(cx+10, cy), (cx+22, cy-8), (cx+20, cy+8)], fill=(196, 40, 32))
    return ar(q)
def bottle(w=512, h=128):                                        # eight bottles unrolled, 64 dots each: glass, label, cap (made up, no words)
    a = np.zeros((h, w, 3)); y, x = np.mgrid[0:h, 0:64]; sh = .75+.45*np.exp(-((x-20)/9.)**2)
    for k, (g, l, c, m) in enumerate((('#1D3A22', '#F1E8D2', '#7A1B1B', '#B88A2C'), ('#2A1712', '#E9D9B0', '#1E1E22', '#9C2A22'), ('#CDE4E6', '#F6F6F2', '#2C5AA0', '#2C5AA0'), ('#D8A03A', '#F4E4B4', '#C9A03A', '#7A2A1A'), ('#8E2A20', '#F3E7CC', '#E0B040', '#1D3A22'), ('#3B7A4A', '#FFF6DE', '#E8E8E4', '#C2352B'), ('#5B3214', '#E8C98A', '#20140E', '#5B3214'), ('#B8D8C0', '#FFFFFF', '#38A05A', '#38A05A'))):
        b = np.ones((h, 64, 3))*srgb(g); b[(y > 62) & (y < 112)] = srgb(l); b[(y > 72) & (y < 84) & (x > 8) & (x < 56)] = srgb(m); b[(y > 90) & (y < 93) & (x > 12) & (x < 52)] = srgb(m); b[(y > 98) & (y < 101) & (x > 16) & (x < 48)] = srgb(m); b[y < 22] = srgb(c); a[:, k*64:k*64+64] = b*sh[..., None]
    return a
def petal(w=128, h=96): y, x = np.mgrid[0:h, 0:w]; r = np.hypot((x-64)/64, (y-48)/48); a = ramp(r, '#D65BB0', '#F0B4E0', '#FBE4F6', '#FFFFFF'); return a*(1-.10*(np.abs(np.sin(np.arctan2(y-48, x-64)*9)) < .15))[..., None]
def leaf(w=128, h=96): y, x = np.mgrid[0:h, 0:w]; a = ramp(np.abs(y/h-.5)*2, '#8FBF5A', '#4E8A3C', '#2F6430'); return a*(.9+.2*noise(w, h, 10, 4, seed=161))[..., None]
def napkin(n=128): y, x = np.mgrid[0:n, 0:n]; a = np.ones((n, n, 3))*srgb('#F3EBD9'); a *= (1-.03*((x+y) % 4 < 2))[..., None]; a *= (1-.20*np.exp(-((x-96)/2.5)**2)+.05*np.exp(-((x-90)/5.)**2)-.12*ss(np.minimum(np.minimum(x, n-1-x), np.minimum(y, n-1-y)), 6, 0))[..., None]; return a                # white cloth with one soft fold
def yellow(n=128): return grain(n, n, ('#C98F34', '#E0AC4C', '#EEC268'), 171, bands=8)
def door(w=256, h=96): y, x = np.mgrid[0:h, 0:w]; a = np.ones((h, w, 3))*srgb('#EFEDE8'); a[(x < 3) | (x > w-4)] *= .7; return a

def paint():
    A = np.ones((N, N, 4)); A[..., :3] = srgb('#8A6A50')
    def put(k, a): x0, y0, x1, y1 = R[k]; h, w = min(a.shape[0], y1-y0), min(a.shape[1], x1-x0); A[y0:y0+h, x0:x0+w, :a.shape[2]] = a[:h, :w]
    for k, f in dict(dado=dado, woodwall=woodwall, plaster=plaster, marble=marble, stone=stone, wood=lambda: cherry(256, 256, 13), table=table, mat=mat, front=front, etch=etch, paint=painting, shade=shade, hat=hat, carve=carve, panel=panel, blind=blind, warrior=warrior, hero=hero, noodle=noodle, rice=rice, curry=curry, babi=babi, wok=wok, broth=broth, duck=duck, crisp=crisp, plate=plate, bottle=bottle, petal=petal, leaf=leaf, napkin=napkin, yellow=yellow, door=door, etch2=etch2, panelwood=lambda: brushed(256, 256, ('#2A1913', '#3A241B', '#4A3024', '#221410'), 420, (60, 200), (2, 9), 90, 181, 50, .02),
                     back=back, rear=rear, seat=seat, side=side, arm=arm, piece=lambda: leather(128, 192, 245), linen=linen, drawers=drawers, exit=exit_, gift=gift, sky=sky, frame=framew, rail=rail, cloth=cloth, beam=beam).items(): put(k, f())
    x0, y0 = R['flat'][:2]
    for k, i in FX.items(): A[y0:y0+64, x0+i*64:x0+i*64+64, :3] = srgb(FLAT[k])
    return A
if __name__ == '__main__': import sys; a = paint(); Image.fromarray((np.clip(a[..., :3], 0, 1)*255).astype('u1')).save(sys.argv[1])
