"""CHEN'S GARDEN, the kitchen: the painted sheet (2048 x 1536). Everything is painted here with numbers, in broad strokes like a gouache.
R[name] = (x0, y0, x1, y1) in dots of the sheet, flat(name) = a plain colour. paint(lights) gives the picture (RGBA; alpha = leaves and glass);
lights = the baked light of the floor by day, in the evening and of the fire (resto_kitchen.py), they lie in the same sheet."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H = 2048, 1536
R = dict(tile=(0, 0, 512, 512), floor=(512, 0, 1024, 512), top=(1024, 0, 1664, 256), hood=(1024, 256, 1664, 512), beam=(1664, 0, 1792, 512), plaster=(1792, 0, 2048, 256), plank=(1792, 256, 2048, 512),
         hearth=(0, 512, 384, 768), duck=(384, 512, 640, 768), wok=(640, 512, 896, 768), maple=(896, 512, 1152, 768), lacquer=(1152, 512, 1408, 768), door=(1408, 512, 1664, 768), stir=(1664, 512, 1920, 768), ember=(1920, 512, 2048, 640), soil=(1920, 640, 2048, 768),
         basket=(0, 768, 512, 864), jars=(0, 864, 512, 1024), leaf=(512, 768, 1024, 1024), lid=(1024, 768, 1184, 928), fu=(1184, 768, 1312, 896), lamp=(1312, 768, 1440, 896), slab=(1440, 768, 1568, 896), rope=(1568, 768, 1600, 1024), chilli=(1600, 768, 1664, 896), garlic=(1664, 768, 1728, 896), scale=(1728, 768, 1856, 896), noren=(1024, 928, 1536, 1024), tins=(1728, 896, 2048, 1024), wall=(1856, 768, 2048, 896), dough=(1600, 896, 1728, 1024),
         flat=(0, 1024, 2048, 1072), day=(0, 1088, 336, 1328), night=(336, 1088, 672, 1328), fire=(672, 1088, 1008, 1328), counter=(1024, 1088, 1536, 1216), grass=(1536, 1088, 1792, 1344), sign=(1792, 1088, 2048, 1216), veg=(1024, 1216, 1536, 1344))
rng = np.random.default_rng(5)
srgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)/255
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
FLAT = dict(white='#F6F1E6', cream='#EADCC0', ink='#2A1C1E', wood='#5A3022', woodd='#38201B', woodl='#A8703F', copper='#C8703A', copperd='#7E3E22', iron='#34343C', ironl='#70737E', steel='#BFC6CC', brass='#E0AC48', brassd='#94662A', red='#C6382C', redd='#7E1F1E', gold='#F0C054', green='#6FA045', dgreen='#3C6B38', jade='#7FBF9E', blue='#3358A6', blued='#223A76', porc='#EFF3F6', dough='#F6E8CC', flour='#FFFAF0', glow='#FFE2A0', orange='#EE8B30', carrot='#E8752A', scal='#A8CE5C', shrimp='#F2A070', egg='#F6CF5A', mush='#8A5C40', soy='#5A2A14', rope='#C9A468', terra='#B9603C', noodle='#EDBE68', water='#A9D4DC')
FX = {k: i for i, k in enumerate(FLAT)}
def flat(name): i = FX[name]; x0, y0 = R['flat'][:2]; return (x0+i*48+14, y0+14, x0+i*48+34, y0+34)

def noise(w, h, cx, cy=None, octaves=4, seed=0):
    """soft clouds 0..1 that go round; cx, cy = how many of them across"""
    g = np.random.default_rng(seed); cy = cy or cx; out = np.zeros((h, w)); s = 0
    for o in range(octaves):
        a = g.random((max(1, int(cy*2**o)), max(1, int(cx*2**o)))); a = np.pad(a, ((0, 1), (0, 1)), mode='wrap'); y, x = np.mgrid[0:h, 0:w]; y = y/h*(a.shape[0]-1); x = x/w*(a.shape[1]-1)
        i, j = y.astype(int), x.astype(int); f, q = y-i, x-j; f, q = f*f*(3-2*f), q*q*(3-2*q); v = (a[i, j]*(1-q)+a[i, j+1]*q)*(1-f)+(a[i+1, j]*(1-q)+a[i+1, j+1]*q)*f; out += v/2**o; s += 1/2**o
    return out/s
def ramp(t, *cols): c = np.array([srgb(q) for q in cols]); t = np.clip(t, 0, 1)*(len(c)-1); i = np.minimum(t.astype(int), len(c)-2); f = (t-i)[..., None]; return c[i]*(1-f)+c[i+1]*f
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def im(a): return Image.fromarray((np.clip(a, 0, 1)*255).astype('u1'))
def ar(i): return np.asarray(i.convert('RGB'), float)/255
def strokes(a, cols, n, seed, l=(30, 80), wd=(5, 14), ang=0., spread=.3, al=(40, 110), wrap=True):
    """n broad strokes over a picture; the direction ang (0 = to the right)"""
    h, w = a.shape[:2]; g = np.random.default_rng(seed); base = im(a).convert('RGBA'); lay = Image.new('RGBA', (w*2, h*2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(n):
        x, y, t = g.uniform(0, w), g.uniform(0, h), ang+g.normal(0, spread); L, q = g.uniform(*l)/2, int(g.uniform(*wd)*2); c = rgb(cols[g.integers(len(cols))])+(int(g.uniform(*al)),); dx, dy = L*np.cos(t), L*np.sin(t); b = g.uniform(-.12, .12)*L
        for ox in ((0, w, -w) if wrap else (0,)):
            for oy in ((0, h, -h) if wrap else (0,)):
                if -L < x+ox < w+L and -L < y+oy < h+L: d.line([((x+ox-dx)*2, (y+oy-dy)*2), ((x+ox-dy*b/L)*2, (y+oy+dx*b/L)*2), ((x+ox+dx)*2, (y+oy+dy)*2)], fill=c, width=q, joint='curve')
        if k % 60 == 59: base.alpha_composite(lay.resize((w, h), Image.LANCZOS)); lay = Image.new('RGBA', (w*2, h*2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    base.alpha_composite(lay.resize((w, h), Image.LANCZOS)); return ar(base)
class Pen:                                                       # drawing three times as fine
    def __init__(s, a, k=3): s.k = k; s.w, s.h = a.shape[1], a.shape[0]; s.i = im(a).resize((s.w*k, s.h*k), Image.BICUBIC); s.d = ImageDraw.Draw(s.i)
    def P(s, p): return [(x*s.k, y*s.k) for x, y in p]
    def line(s, p, c, wd=1.): s.d.line(s.P(p), fill=rgb(c), width=max(1, int(wd*s.k)), joint='curve'); return s
    def poly(s, p, c, o=None, wd=1.): s.d.polygon(s.P(p), fill=rgb(c)); return s.line(list(p)+[p[0]], o, wd) if o else s
    def oval(s, x, y, rx, ry, c=None, o=None, wd=1.): s.d.ellipse(((x-rx)*s.k, (y-ry)*s.k, (x+rx)*s.k, (y+ry)*s.k), fill=rgb(c) if c else None, outline=rgb(o) if o else None, width=max(1, int(wd*s.k))); return s
    def leaf(s, x, y, l, t, wd, c, o=None, vein=None): # a leaf from its foot towards t
        u = np.linspace(0, 1, 9); q = wd*np.sin(np.pi*u**.75); dx, dy = np.cos(t), np.sin(t); a = [(x+l*k*dx-m*dy, y+l*k*dy+m*dx) for k, m in zip(u, q)]; b = [(x+l*k*dx+m*dy, y+l*k*dy-m*dx) for k, m in zip(u, q)]; s.poly(a+b[::-1], c, o, .8)
        return s.line([(x, y), (x+l*.85*dx, y+l*.85*dy)], vein, .7) if vein else s
    def out(s): return ar(s.i.resize((s.w, s.h), Image.LANCZOS))
def edges(a, lo=.55, hi=1.25, wd=5):                             # light above, dark below: a piece that stands out a little
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; a = a*(1+(hi-1)*ss(y, wd, 0)+(hi-1)*.5*ss(x, wd, 0))[..., None]*(1-(1-lo)*ss(y, h-1-wd, h-1)-(1-lo)*.6*ss(x, w-1-wd, w-1))[..., None]; return a

# ------------------------------------------------------------ walls and floor
B1, B2, B3 = '#2C4C9A', '#4F78C4', '#A9C3E6'
def motif(p, k, cx, cy, r):
    if k == 0: # lotus
        for t in (-1.25, 1.25, -.8, .8, -.4, .4, 0): p.leaf(cx, cy+r*.42, r*(1.05-.18*abs(t)), t-np.pi/2, r*.22, B3 if abs(t) > .5 else '#D7E4F4', B1)
        p.line([(cx-r*.8, cy+r*.62), (cx-r*.3, cy+r*.52), (cx+r*.3, cy+r*.62), (cx+r*.8, cy+r*.52)], B2, 2)
    elif k == 1: # cloud
        for x, y, q in ((-.42, .1, .34), (.02, -.14, .44), (.46, .12, .32)):
            t = np.linspace(-.4, 5.2, 26); p.line([(cx+r*x+r*q*(1-a/7)*np.cos(a), cy+r*y+r*q*(1-a/7)*np.sin(a)) for a in t], B1, 2.2)
        p.line([(cx-r*.8, cy+r*.5), (cx+r*.8, cy+r*.5)], B2, 2.4); p.line([(cx-r*.4, cy+r*.68), (cx+r*.5, cy+r*.68)], B3, 2)
    elif k == 2: # carp
        t = np.linspace(0, 1, 14); q = r*.30*np.sin(np.pi*t**.7); x = cx-r*.7+r*1.15*t; y = cy+r*.22*np.sin(t*3.4+.4); p.poly(list(zip(x, y-q))+list(zip(x[::-1], (y+q)[::-1])), B3, B1, 1.6); p.poly([(x[-1]-2, y[-1]), (cx+r*.9, cy-r*.42), (cx+r*.76, cy+r*.02), (cx+r*.86, cy+r*.42)], B2, B1, 1.4); p.oval(x[2]+2, y[2]-3, 2, 2, B1)
        for i in range(4, 11): p.d.arc([(x[i]-6)*p.k, (y[i]-6)*p.k, (x[i]+4)*p.k, (y[i]+6)*p.k], 100, 260, fill=rgb(B1), width=3)
        p.line([(cx-r*.7, cy+r*.68), (cx-r*.2, cy+r*.58), (cx+r*.3, cy+r*.7), (cx+r*.7, cy+r*.6)], B2, 2)
    elif k == 3: # bamboo
        for x in (-.25, .2): p.line([(cx+r*x, cy+r*.8), (cx+r*(x+.08), cy-r*.8)], B2, 4); [p.line([(cx+r*(x+.02)-4, cy+r*q), (cx+r*(x+.02)+5, cy+r*q)], '#F2F5F8', 1.6) for q in (.4, 0, -.4)]
        for x, y, t in ((-.2, -.3, 2.6), (-.2, -.25, 2.0), (.24, -.5, .5), (.24, -.45, 1.0), (.22, .1, .4), (-.24, .2, 2.7), (.26, .15, .9)): p.leaf(cx+r*x, cy+r*y, r*.52, t, r*.08, B1)
    elif k == 4: # plum blossom
        p.line([(cx-r*.75, cy+r*.7), (cx-r*.2, cy+r*.2), (cx+r*.1, cy-r*.2), (cx+r*.6, cy-r*.7)], B1, 3)
        for x, y, q in ((-.15, -.05, .3), (.42, -.28, .24), (-.45, .55, .2), (.35, .25, .22)): [p.oval(cx+r*x+r*q*.6*np.cos(a), cy+r*y+r*q*.6*np.sin(a), r*q*.42, r*q*.42, '#C9DAF0', B1, 1.2) for a in np.arange(5)*1.2566+.3]; p.oval(cx+r*x, cy+r*y, 2.2, 2.2, B1)
    else: # waves
        for j in range(3):
            for i in range(-1, 2):
                for q in (.42, .28, .14): x, y = cx+r*(i*.62+(j % 2)*.31), cy+r*(-.3+j*.42); p.d.arc([(x-r*q)*p.k, (y-r*q)*p.k, (x+r*q)*p.k, (y+r*q)*p.k], 180, 360, fill=rgb(B1 if q > .4 else B2), width=6)
def tile():                                                      # sixteen hand painted tiles of 0.3 m
    a = np.zeros((512, 512, 3)); g = np.random.default_rng(3); order = [0, 5, 1, 2, 3, 0, 4, 5, 1, 2, 0, 3, 5, 4, 1, 0]; n = 128; y, x = np.mgrid[0:n, 0:n]; e = np.minimum(np.minimum(x, n-1-x), np.minimum(y, n-1-y))
    for k in range(16):
        t = np.ones((n, n, 3))*srgb(['#EEF2F3', '#E6ECEF', '#F3F3EE', '#E9EEF4'][g.integers(4)]); t *= (.95+.08*noise(n, n, 3, seed=k+20))[..., None]; p = Pen(t); motif(p, order[k], 64, 62, 38)
        for sx in (0, 1):
            for sy in (0, 1): cx, cy = 10+sx*108, 10+sy*108; p.poly([(cx, cy), (cx+(24 if not sx else -24), cy), (cx, cy+(24 if not sy else -24))], B2); p.oval(cx+(5 if not sx else -5), cy+(5 if not sy else -5), 3, 3, '#EEF2F3')
        p.line([(7, 7), (121, 7), (121, 121), (7, 121), (7, 7)], B2, 1.6); t = p.out(); sh = ss(np.hypot((x-34)/60., (y-26)/26.), 1, .2); t = t*(1-.35*sh[..., None])+.35*sh[..., None]; t = edges(t, .72, 1.10, 7); t[e < 2] = srgb('#B9B0A2')*(.9+.2*g.random()); t[e == 2] *= .82; i, j = k//4, k % 4; a[i*n:(i+1)*n, j*n:(j+1)*n] = t
    return a
def floor_():                                                    # 1.6 m: warm cut-corner slabs of 0.4 m with a small blue-white stone where the corners meet
    n = 512; a = np.ones((n, n, 3)); g = np.random.default_rng(8); y, x = np.mgrid[0:n, 0:n]; cols = ['#C79A6A', '#BF8E60', '#D2A878', '#B98458', '#CDA070', '#C4936A']
    for i in range(4):
        for j in range(4): c = srgb(cols[g.integers(6)])*g.uniform(.95, 1.05); a[i*128:(i+1)*128, j*128:(j+1)*128] = c
    a *= (.86+.28*noise(n, n, 6, seed=2))[..., None]; a = strokes(a, ['#E2BE90', '#A87650', '#D8B084', '#9C6A48'], 520, 4, (30, 70), (4, 12), .3, .5, (22, 60)); u, v = np.minimum(x % 128, 127-x % 128), np.minimum(y % 128, 127-y % 128); e = np.minimum(u, v); a *= (1+.12*ss(x % 128, 12, 3)+.12*ss(y % 128, 12, 3)-.18*ss(x % 128, 115, 126)-.18*ss(y % 128, 115, 126))[..., None]; a[e < 2] = srgb('#7A5642')
    c = u+v; m = c < 25; blue = np.ones((n, n, 3))*srgb('#3A5CA4')*(.9+.3*noise(n, n, 9, seed=6))[..., None]; a[m] = blue[m]; a[(c >= 25) & (c < 29)] = srgb('#6A4A3A'); a[c < 9] = srgb('#E9EEF2'); return a
def plaster(): a = np.ones((256, 256, 3))*srgb('#EBD9B4'); a *= (.90+.18*noise(256, 256, 3, seed=11))[..., None]; return strokes(a, ['#F6E8CA', '#DDC496', '#F1E0BC', '#E4CDA2', '#D9BE94'], 420, 12, (30, 80), (8, 20), .5, .7, (28, 80))
def grain(w, h, cols, seed, bands=12, light=None):               # the lines run from below to above
    a = noise(w, h, bands, 1.4, octaves=3, seed=seed); b = noise(w, h, bands*4, 2, octaves=2, seed=seed+1); a = ramp(ss(a*.65+b*.35, .25, .75), *cols); return strokes(a, list(cols)+[light or cols[-1]], 260, seed+2, (50, 150), (2, 6), np.pi/2, .04, (30, 90))
DARK = ('#3A1F1A', '#4F2A20', '#663827', '#7C4830')
def beam(): a = grain(128, 512, DARK, 31, 7, '#9A6240'); x = np.arange(128)[None]; return a*(1+.35*ss(x, 9, 2)-.35*ss(x, 118, 126))[..., None]
def plank():                                                     # four boards
    a = grain(256, 256, DARK, 41, 14, '#8E5838'); g = np.random.default_rng(2); x = np.arange(256)[None]
    for k in range(4): a[:, k*64:(k+1)*64] *= g.uniform(.84, 1.12)
    a *= (1+.28*ss(x % 64, 6, 2)-.55*ss(x % 64, 60, 63))[..., None]; return a
def lacquer():                                                   # deep red panel with a gold line, for the cabinets
    a = grain(256, 256, ('#6E1A1A', '#8C2620', '#A63427', '#B84430'), 51, 8, '#D0603E'); y, x = np.mgrid[0:256, 0:256]; a *= (1.08-.22*y/256)[..., None]; p = Pen(a, 2); p.line([(22, 22), (234, 22), (234, 234), (22, 234), (22, 22)], '#3E0E12', 6); p.line([(22, 22), (234, 22), (234, 234), (22, 234), (22, 22)], '#E0AC48', 2.6)
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)): cx, cy = 128-sx*106, 128-sy*106; p.line([(cx+sx*16, cy), (cx+sx*16, cy+sy*16), (cx, cy+sy*16)], '#E0AC48', 2.6); p.line([(cx+sx*28, cy+sy*8), (cx+sx*28, cy+sy*28), (cx+sx*8, cy+sy*28)], '#C98C3A', 1.8)
    return edges(p.out(), .6, 1.25, 6)
def maple(): a = grain(256, 256, ('#B9834E', '#CF9C62', '#E0B47A', '#ECC890'), 61, 9, '#F6DCAC'); x = np.arange(256)[None]; return a*(1-.30*ss(x % 85, 81, 84)+.10*ss(x % 85, 5, 1))[..., None]
def top(w=640, h=256):                                           # the dumpling table: maple with flour, rolled sheets, marks of hands (2.6 x 1.1 m)
    a = grain(h, w, ('#B9834E', '#CF9C62', '#E0B47A', '#ECC890'), 71, 5, '#F6DCAC').transpose(1, 0, 2); y, x = np.mgrid[0:h, 0:w]; a *= (1-.28*ss(y % 64, 61, 63)+.08*ss(y % 64, 4, 1))[..., None]; q = noise(w, h, 7, 4, 5, seed=72); f = ss(q+.42*np.exp(-((x-190)/150.)**2-((y-128)/75.)**2)+.30*np.exp(-((x-470)/90.)**2-((y-150)/60.)**2), .62, .86)
    g = np.random.default_rng(5); lay = Image.new('L', (w*2, h*2), 0); d = ImageDraw.Draw(lay)
    for k in range(26): cx, cy, r, t = g.normal(210, 90), g.normal(128, 50), g.uniform(30, 80), g.uniform(0, 6.28); d.arc([(cx-r)*2, (cy-r*.8)*2, (cx+r)*2, (cy+r*.8)*2], np.degrees(t), np.degrees(t)+g.uniform(40, 110), fill=int(g.uniform(120, 230)), width=int(g.uniform(6, 18)))
    for k in range(900): cx, cy = g.uniform(20, w-20), g.uniform(10, h-10); r = g.uniform(.5, 2.2); d.ellipse([(cx-r)*2, (cy-r)*2, (cx+r)*2, (cy+r)*2], fill=200) if g.random() < f[int(cy), int(cx)]*1.2+.05 else None
    s = np.asarray(lay.filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.LANCZOS), float)/255; f = np.clip(f*.80+s*.30-.05, 0, .92)[..., None]; a = a*(1-f)+srgb('#FFF9EC')*f; p = Pen(a, 2)
    for cx, cy in ((330, 60), (372, 74), (350, 104)): p.oval(cx+2, cy+3, 21, 21, '#A87E50'); p.oval(cx, cy, 21, 21, '#F4E4C4', '#D9BE92', 1.4); p.oval(cx-3, cy-4, 13, 11, '#FCF1DA')
    return p.out()

# ------------------------------------------------------------ copper, iron, the hearth
def hood(w=640, h=256):                                          # beaten copper: u round it, v from the rim up; a rolled rim, a band of clouds, seams with rivets, streaks from the steam
    y, x = np.mgrid[0:h, 0:w]; v = 1-y/h; a = ramp(.44+.30*noise(w, h, 5, 3, 3, seed=81)+.08*np.sin(v*7), '#7A3A24', '#A9552F', '#CC7440', '#E8955A', '#F6B982'); a = strokes(a, ['#F0A865', '#9A4C2C', '#FFCB90'], 160, 82, (30, 70), (10, 26), np.pi/2, .09, (26, 80)); g = np.random.default_rng(83)
    from scipy.spatial import cKDTree; q = np.stack(np.meshgrid(np.arange(-1, w/13+2), np.arange(-1, h/13+2)), -1).reshape(-1, 2)*13+g.uniform(-4, 4, (int((np.ceil(w/13+3))*np.ceil(h/13+3)), 2)); _, i = cKDTree(q).query(np.stack([x, y], -1).reshape(-1, 2)); o = (np.stack([x, y], -1).reshape(-1, 2)-q[i])/8; a *= (1+.17*np.clip(o[:, 1]*.8+o[:, 0]*.45, -1, 1)*g.uniform(.4, 1.3, len(q))[i]).reshape(h, w)[..., None]   # the marks of the hammer: every one a small bowl, light below and dark above
    dent = noise(w, h, 40, 16, 1, seed=84); a *= (.93+.16*dent)[..., None]; a *= (1-.34*ss(v, .80, 1.)+.10*ss(v, .5, .1))[..., None]; p = Pen(a, 3); y0 = h-58
    for yy, c, wd in ((h-13, '#5E2A1A', 3), (h-17, '#FFD9A0', 2.4), (y0-20, '#5E2A1A', 2.6), (y0-23, '#F9BE80', 1.8), (y0+24, '#5E2A1A', 2.6), (y0+21, '#F9BE80', 1.8)): p.line([(0, yy), (w, yy)], c, wd)
    for i in range(10): # raised clouds: dark under, light above
        for o, c, wd in ((2.2, '#5A281A', 5), (0, '#F6B878', 3.4), (-1.2, '#FFE2B4', 1.2)):
            for ox, r in ((16, 15), (40, 10)): cx = i*64+ox; t = np.linspace(-.3, 5.1, 22); p.line([(cx+r*(1-q/7.5)*np.cos(q), y0+1+o+r*(1-q/7.5)*np.sin(q)) for q in t], c, wd)
            p.line([(i*64+27, y0+15+o), (i*64+58, y0+15+o)], c, wd)
    for i in range(5):
        cx = i*128+64; p.line([(cx, 0), (cx, y0-24)], '#6A3020', 2.4); p.line([(cx+2, 0), (cx+2, y0-24)], '#FFC890', 1.2)
        for yy in range(12, y0-26, 22): p.oval(cx-8, yy+1.4, 3.2, 3.2, '#5A281A'); p.oval(cx-8, yy, 2.8, 2.8, '#F2B070'); p.oval(cx-9, yy-1, 1.2, 1.2, '#FFE8C4')
    return p.out()
def wok(n=256):                                                  # iron from above: dark, blue and brown from the fire, a worn light middle
    y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x-n/2, y-n/2)/(n/2); a = ramp(np.clip(r+.16*(noise(n, n, 7, seed=91)-.5), 0, 1), '#6A6C78', '#43444E', '#2E2E36', '#3C3A48', '#5C4A48', '#8C6246'); a *= (.86+.3*noise(n, n, 20, 20, 2, seed=92))[..., None]
    return strokes(a, ['#7C8090', '#24242C', '#54505E'], 160, 93, (20, 50), (2, 5), .8, 1.2, (30, 70))
def hearth(w=384, h=256):                                        # one place to cook (1.25 x 0.86 m): lime-washed brick with a blue-white band, soot over the arch
    y, x = np.mgrid[0:h, 0:w]; a = np.ones((h, w, 3)); g = np.random.default_rng(6)
    for j in range(8):
        for i in range(-1, 5): x0 = i*96+(j % 2)*48; m = (y//32 == j) & (x >= x0) & (x < x0+96); a[m] = srgb(['#C9683F', '#B65A38', '#D47A4C', '#A94F34', '#C26A46'][g.integers(5)])*g.uniform(.92, 1.06)
    a *= (.82+.34*noise(w, h, 8, 6, seed=101))[..., None]; a = strokes(a, ['#E59468', '#8E4230', '#D88058', '#F0B088'], 420, 102, (18, 60), (4, 10), 0, .2, (26, 76))
    for j in range(8):
        for i in range(-1, 5): x0 = i*96+(j % 2)*48; u, v = x-x0, y-j*32; m = (u >= 0) & (u < 96) & (v >= 0) & (v < 32); a[m & ((u < 3) | (v < 3))] = srgb('#E8D6B8')*.86; a[m & (u >= 3) & (v >= 3) & (v < 6)] *= 1.18; a[m & (v > 29)] *= .74
    t = tile(); b = np.concatenate([np.asarray(im(t[k//4*128:k//4*128+128, (k % 4)*128:(k % 4)*128+128]).resize((48, 48), Image.LANCZOS), float)/255 for k in (0, 5, 2, 7, 4, 1, 3, 12)], 1); a[6:54] = b[:, :w]; a[54:58] = srgb('#6A3426'); a[0:6] = srgb('#7E4430')
    r = np.hypot((x-w/2)/92., np.maximum(0, (170-y))/104.); s = ss(r, 1.55, .85)*(y > 58); a = a*(1-.72*s[..., None])+srgb('#1E1414')*.72*s[..., None]; return a
def ember(n=128):                                                # what glows in the arch
    y, x = np.mgrid[0:n, 0:n]; q = noise(n, n, 7, seed=111); t = np.clip(.25+.95*(y/n)**1.4*(.5+q)-.55*((x/n-.5)*2)**2*.7, 0, 1); return ramp(t, '#2A0E0A', '#7A1E0C', '#D8480F', '#FF9A24', '#FFE07A')
def counter(w=512, h=128):                                       # pale stone with a soft grain
    a = np.ones((h, w, 3))*srgb('#D9D6CC'); a *= (.88+.2*noise(w, h, 9, 4, seed=121))[..., None]; return strokes(a, ['#EFECE2', '#B9BBB6', '#E3E1D8', '#C5C9C8'], 260, 122, (30, 110), (3, 9), .3, .5, (30, 80))

# ------------------------------------------------------------ things
def basket(w=512, h=96):                                         # bamboo basket unrolled: two hoops, woven strips
    y, x = np.mgrid[0:h, 0:w]; s = (x//10+(y//8)) % 2; a = np.where(s[..., None] == 0, srgb('#E6BE78'), srgb('#CF9C56')); a = a*(.86+.22*np.sin((x % 10)/10*np.pi)*np.sin((y % 8)/8*np.pi))[..., None]
    for y0, y1 in ((0, 24), (70, 96)): t = (y-y0)/(y1-y0); m = (y >= y0) & (y < y1); q = ramp(np.sin(np.clip(t, 0, 1)*np.pi), '#8A5A2C', '#D9A65E', '#F4D494'); a[m] = q[m]
    a[24:28] *= .55; a[68:70] *= .7; p = Pen(a, 2)
    for i in range(8):
        for y0 in (4, 74): p.line([(i*64+20, y0), (i*64+30, y0+17)], '#7A4A24', 3); p.line([(i*64+30, y0), (i*64+20, y0+17)], '#7A4A24', 3)
    return p.out()
def lid(n=160):                                                  # the lid from above: strips over and under
    y, x = np.mgrid[0:n, 0:n]; u, v = (x+y)/1.414, (x-y)/1.414+200; s = ((u//9)+(v//9)) % 2; a = np.where(s[..., None] == 0, srgb('#EDC987'), srgb('#D3A25C'))*(.80+.28*np.sin((u % 9)/9*np.pi)*np.sin((v % 9)/9*np.pi))[..., None]; r = np.hypot(x-n/2, y-n/2)/(n/2); a = a*(1-ss(r, .84, .88)[..., None])+srgb('#B98242')*ss(r, .84, .88)[..., None]; a *= (1-.4*ss(np.abs(r-.86), .03, 0))[..., None]; return a
def duck(n=256):                                                 # u round it (breast in the middle), v from the tail (below) to the neck: lacquered skin
    y, x = np.mgrid[0:n, 0:n]; u, v = x/n, 1-y/n; q = noise(n, n, 5, 6, seed=131); c = np.exp(-((u-.5)/.22)**2); a = ramp(np.clip(.28+.42*c+.40*(q-.5)+.18*np.sin(v*3), 0, 1), '#6A1C0C', '#9C3410', '#C9581A', '#E88A30', '#F9BE62'); a = strokes(a, ['#F6A648', '#8E2C10', '#E27626', '#FFD488', '#B0441A'], 360, 132, (20, 70), (4, 11), np.pi/2, .35, (26, 90))
    h = np.exp(-((u-.40)/.05)**2)*ss(v, .2, .4)*ss(v, .85, .6)*(.6+.6*q); return a*(1-h[..., None]*.7)+srgb('#FFF0C8')*h[..., None]*.7
def jars(w=512, h=160):                                          # four jars unrolled (128 each): blue-white porcelain
    a = np.ones((h, w, 3))*srgb('#EDF2F5'); a *= (.93+.1*noise(w, h, 6, 3, seed=141))[..., None]; p = Pen(a, 3)
    for k in range(4):
        x0 = k*128
        for yy, c, wd in ((6, B1, 5), (14, B2, 2), (148, B1, 6), (138, B2, 2)): p.line([(x0, yy), (x0+128, yy)], c, wd)
        if k == 0:
            for i in range(4): motif(p, 0, x0+16+i*32+0, 78, 22 if i % 2 else 15)
            [p.leaf(x0+i*16+8, 134, 22, -np.pi/2, 5, B2, B1) for i in range(8)]
        elif k == 1: t = np.linspace(0, 1, 60); p.line([(x0+128*q, 78+26*np.sin(q*12.566)) for q in t], B1, 13); p.line([(x0+128*q, 76+26*np.sin(q*12.566)) for q in t], B2, 7); [p.oval(x0+128*q, 78+26*np.sin(q*12.566)-8, 3, 3, B1) for q in t[::4]]; [motif(p, 1, x0+cx, cy, 12) for cx, cy in ((16, 110), (48, 48), (80, 110), (112, 48))]
        elif k == 2: p.d.rectangle([(x0)*3, 22*3, (x0+128)*3, 132*3], fill=rgb('#3558A8')); [motif(p, 4, x0+32+i*64, 78, 38) for i in range(2)]; [p.oval(x0+g_, y_, 2.4, 2.4, '#DCE8F6') for g_, y_ in ((6, 40), (60, 36), (66, 120), (122, 112), (90, 126), (24, 124))]
        else: [motif(p, 5, x0+16+i*32, 108, 24) for i in range(4)]; [motif(p, 2, x0+34+i*62, 60, 24) for i in range(2)]
    a = p.out(); y = np.arange(h)[:, None]; return a*(1.06-.20*(y/h))[..., None]
HAN = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
def tins(w=320, h=128):                                          # five tea tins, 64 each
    a = np.zeros((h, w, 3)); p = Pen(a, 3)
    for k, (c, d_, t) in enumerate((('#B8322B', '#F2C45C', '茶'), ('#2F6B4A', '#F2D88A', '香'), ('#E2A73A', '#7E1F1E', '米'), ('#27407E', '#F0C868', '龙'), ('#6E2A3A', '#F4D9A0', '花'))):
        x0 = k*64; p.d.rectangle([x0*3, 0, (x0+64)*3, h*3], fill=rgb(c)); p.d.rectangle([x0*3, 0, (x0+64)*3, 20*3], fill=tuple(int(v*.78) for v in rgb(c))); [p.line([(x0, yy), (x0+64, yy)], d_, 1.8) for yy in (21, 30, 114)]
        p.oval(x0+32, 70, 25, 27, d_, None); p.oval(x0+32, 70, 21, 23, c, None); p.d.text(((x0+32)*3, 70*3), t, font=ImageFont.truetype(HAN, 30*3), fill=rgb(d_), anchor='mm')
    a = p.out(); x = np.arange(w)[None] % 64; return a*(.80+.42*np.exp(-((x-20)/9.)**2)+.10*np.sin(x/64*np.pi))[..., None]
def fu(n=128):                                                   # the red paper 福 that brings luck
    a = np.ones((n, n, 3))*srgb('#C6382C'); a *= (.9+.18*noise(n, n, 5, seed=151))[..., None]; p = Pen(a, 3); p.line([(7, 7), (121, 7), (121, 121), (7, 121), (7, 7)], '#F0C054', 3); p.d.text((64*3, 63*3), '福', font=ImageFont.truetype(HAN, 84*3), fill=rgb('#F6CE68'), anchor='mm'); return p.out()
def sign(w=256, h=128):                                          # 厨房, a wooden board with golden letters
    a = grain(h, w, DARK, 161, 5, '#8E5838').transpose(1, 0, 2); p = Pen(a, 3); p.line([(6, 6), (w-6, 6), (w-6, h-6), (6, h-6), (6, 6)], '#E0AC48', 4); [p.d.text(((w/2+o)*3, (h/2+o)*3), '厨房', font=ImageFont.truetype(HAN, 86*3), fill=rgb(c), anchor='mm', stroke_width=5, stroke_fill=rgb(c)) for o, c in ((3, '#1E1010'), (0, '#F2C45C'))]; return p.out()
def lamp(n=128):                                                 # rice paper on ribs, lit from within
    y, x = np.mgrid[0:n, 0:n]; a = ramp(np.exp(-((y/n-.55)/.36)**2), '#F2A84C', '#FFD88C', '#FFF0C0'); a *= (1-.24*ss(np.abs((x % 16)-8), 6, 8))[..., None]; a[:6] = srgb('#7A3A24'); a[-6:] = srgb('#7A3A24'); return a
def slab(n=128): a = np.ones((n, n, 3))*srgb('#A9A79C'); a *= (.8+.4*noise(n, n, 5, seed=171))[..., None]; return strokes(a, ['#C6C4B4', '#8B8D86', '#B7B8A4', '#94A07C'], 120, 172, (14, 40), (4, 10), .4, .8, (40, 90))
def soil(n=128): a = np.ones((n, n, 3))*srgb('#5A3A2A'); a *= (.7+.6*noise(n, n, 12, seed=181))[..., None]; return strokes(a, ['#7A5238', '#3E261C', '#8E6444'], 160, 182, (4, 12), (3, 7), 0, 2, (60, 130))
def grass(n=256): a = np.ones((n, n, 3))*srgb('#7DB04A'); a *= (.85+.3*noise(n, n, 5, seed=191))[..., None]; return strokes(a, ['#A6CE5C', '#5E9A40', '#8EBE50', '#BFDC78', '#6FA84A'], 700, 192, (8, 22), (2, 5), -1.4, .35, (50, 130))
def rope(): y, x = np.mgrid[0:256, 0:32]; s = np.sin((y*.5+x*.5)); return ramp(.5+.4*s, '#8A6234', '#C9A468', '#EED4A0')
def chilli(w=64, h=128): y, x = np.mgrid[0:h, 0:w]; a = ramp(y/h, '#6E1010', '#B81E18', '#DC3424', '#F0603C'); k = np.exp(-((x-22)/7.)**2)*ss(y, 8, 40); a[h-10:] = srgb('#6E9A3E'); return a*(1-.55*k[..., None])+srgb('#FFD0B0')*.55*k[..., None]
def garlic(w=64, h=128): y, x = np.mgrid[0:h, 0:w]; a = ramp(.5+.5*np.cos(x/w*6.283*5), '#D9C4B4', '#F2E6D6', '#FFFAF2'); k = ss(np.abs((x % 13)-6.5), 5.2, 6.5); a = a*(1-.35*k[..., None])+srgb('#B98CA0')*.35*k[..., None]; return a*(1.05-.25*(y/h))[..., None]
def scale(n=128):                                                # old brass, a round face
    y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x-64, y-64); a = np.ones((n, n, 3))*srgb('#E0AC48'); a[r < 54] = srgb('#F8F0DC'); p = Pen(a, 3); [p.line([(64+44*np.cos(t), 64+44*np.sin(t)), (64+51*np.cos(t), 64+51*np.sin(t))], '#3A2420', 2.4) for t in np.arange(12)*.5236]; p.line([(64, 64), (84, 32)], '#C6382C', 4); p.line([(64, 64), (40, 52)], '#3A2420', 5); p.oval(64, 64, 5, 5, '#3A2420'); p.oval(64, 64, 55, 55, None, '#7A5020', 3); return p.out()
def noren(w=512, h=96):                                          # the short curtain over the door: indigo cloth with white waves
    a = np.ones((h, w, 3))*srgb('#2B4688'); a *= (.80+.34*noise(w, h, 16, 3, seed=201))[..., None]; x = np.arange(w)[None]; a *= (.88+.20*np.sin(x/w*6.283*8))[..., None]; p = Pen(a, 3)
    for j in range(2):
        for i in range(-1, 14):
            for q in (17, 11, 5): cx, cy = i*40+(j % 2)*20, h-6-j*16; p.d.arc([(cx-q)*3, (cy-q)*3, (cx+q)*3, (cy+q)*3], 180, 360, fill=rgb('#E9EEF4'), width=5)
    for i in range(4): p.oval(64+i*128, 34, 17, 17, None, '#E9EEF4', 3); motif(p, 4, 64+i*128, 34, 12)
    a = p.out(); a[:7] = srgb('#1C2F60'); return a
def wall_(w=192, h=128):                                         # the room beyond the window: green, sky (seen in glass only)
    y, x = np.mgrid[0:h, 0:w]; return ramp(y/h, '#BFE4F6', '#E8F4F0', '#A8CE74', '#6FA84A')
def door(n=256):                                                 # one leaf of the swing door, red lacquer, brass foot plate
    a = lacquer(); y, x = np.mgrid[0:n, 0:n]; m = y > 206; b = ramp(.5+.4*np.sin(x*.05)+.3*(noise(n, n, 9, seed=211)-.5), '#94662A', '#D9A344', '#F6D688'); a[m] = b[m]; a[204:207] = srgb('#3E0E12'); return a
def stir(n=256):                                                 # noodles with green and red, from above
    a = ramp(noise(n, n, 6, seed=221), '#8A4E1C', '#B9742A', '#DDA046'); a = np.repeat(np.repeat(a, 2, 0), 2, 1); p = Pen(a, 1); g = np.random.default_rng(222)
    for k in range(230):
        x, y, t, b = g.uniform(0, 512), g.uniform(0, 512), g.uniform(0, 6.28), g.uniform(-.2, .2); q = []
        for i in range(11): q.append((x, y)); x += 14*np.cos(t); y += 14*np.sin(t); t += b
        c = ['#E0A048', '#F2C06A', '#D08C38', '#FAD48C'][k % 4]; p.line([(u+2, v+5) for u, v in q], '#6A3612', 11); p.line(q, c, 9); p.line([(u-1, v-2) for u, v in q], '#FFE6AE', 2)
    for k in range(54): x, y, t = g.uniform(20, 492), g.uniform(20, 492), g.uniform(0, 6.28); c = ['#6FA83E', '#D8402A', '#F07C2C', '#9CCB52', '#F6DDB0'][k % 5]; l = g.uniform(14, 26); q = [(x-l*np.cos(t), y-l*np.sin(t)), (x+l*np.cos(t), y+l*np.sin(t))]; p.line([(u+2, v+6) for u, v in q], '#4A2A10', 13); p.line(q, c, 12); p.line([(u-1, v-3) for u, v in q], '#FFF2D0', 2)
    return ar(p.i.resize((n, n), Image.LANCZOS))
def dough(n=128): a = np.ones((n, n, 3))*srgb('#F3E2C0'); a *= (.90+.16*noise(n, n, 4, seed=231))[..., None]; return strokes(a, ['#FFF6E2', '#E2C898', '#FBEBCB'], 120, 232, (12, 40), (5, 12), .6, .6, (30, 90))
def veg(w=512, h=128):                                           # sides of crates: slats
    a = grain(h, w, ('#8E5E34', '#AE7A48', '#C8965E', '#DCB07A'), 241, 6, '#EFCB98').transpose(1, 0, 2); y = np.arange(h)[:, None]; return a*(1+.2*ss(y % 43, 6, 2)-.7*ss(y % 43, 36, 41))[..., None]
def leaves(w=512, h=256):                                        # with a see-through ground, 4 x 2 of 128: spring onion, coriander, basil, chilli plant | mint, tall leek, small herb, bean leaves
    S = 3; i_ = Image.new('RGBA', (w*S, h*S), (90, 140, 60, 0)); d = ImageDraw.Draw(i_); g = np.random.default_rng(9); C = lambda c: rgb(c)+(255,)
    def L(p, c, wd): d.line([(x*S, y*S) for x, y in p], fill=C(c), width=int(wd*S), joint='curve')
    def leaf(x, y, l, t, wd, c, v=None):
        u = np.linspace(0, 1, 9); q = wd*np.sin(np.pi*u**.75); dx, dy = np.cos(t), np.sin(t); p = [(x+l*k*dx-m*dy, y+l*k*dy+m*dx) for k, m in zip(u, q)]+[(x+l*k*dx+m*dy, y+l*k*dy-m*dx) for k, m in list(zip(u, q))[::-1]]; d.polygon([(a*S, b*S) for a, b in p], fill=C(c)); 
        if v: d.polygon([(a*S, b*S) for a, b in p[:9]], fill=C(v)); L([(x, y), (x+l*.8*dx, y+l*.8*dy)], '#D5EFA0', .8)
    G = [('#3F7A34', '#5C9A40'), ('#5E9C40', '#7FBC4E'), ('#86BE4E', '#A9D866')]
    for k in range(8):
        X, Y = k % 4*128, k//4*128; cx, b = X+64, Y+126
        if k in (0, 5):
            for i in range(17 if k == 0 else 9): x = cx+g.uniform(-26, 26); t = g.uniform(-.5, .5)+(x-cx)/70; l = g.uniform(80, 116); q = np.linspace(0, 1, 7); w_ = 4 if k == 0 else 9; L([(x+l*u*np.sin(t)*(.5+u*.7), b-l*u*np.cos(t*.8)) for u in q], ['#4F8E3A', '#74B34A', '#9BD05E', '#BFE584'][i % 4], w_*g.uniform(.7, 1.1)); L([(x-1+l*u*np.sin(t)*(.5+u*.7), b-l*u*np.cos(t*.8)) for u in q[:5]], '#CBEB98', 1.1)
        else:
            for i in range(13): # stems
                x, t = cx+g.uniform(-14, 14), g.uniform(-.75, .75); l = g.uniform(50, 88); L([(x, b), (x+l*.5*np.sin(t), b-l*.55), (x+l*np.sin(t), b-l*np.cos(t*.7))], '#5C8E3C', 2)
            n = 54 if k in (1, 6) else 34
            for i in range(n):
                lv = min(2, i*3//n); r = g.uniform(8, 50)*(1.1-lv*.18); t = g.uniform(-np.pi, 0); x, y = cx+r*np.cos(t)*1.02, b-46-lv*8+r*np.sin(t)*.98; y = min(y, b-14); a = np.arctan2(y-(b-30), x-cx)+g.normal(0, .5)
                if k in (1, 6): [leaf(x, y, g.uniform(8, 13), a+o, 4.2, *G[lv]) for o in (-.9, 0, .9)]
                else: leaf(x, y, g.uniform(20, 30) if k != 7 else g.uniform(24, 34), a, 7.5 if k != 7 else 11, *G[lv])
            if k == 3:
                for i in range(11): x, y = cx+g.uniform(-40, 40), b-g.uniform(28, 88); L([(x, y-8), (x+1, y-3)], '#4F8E3A', 2.4); leaf(x, y-3, g.uniform(17, 24), np.pi/2+g.normal(0, .25), 4.4, '#D8301F', '#F4623C')
            if k == 2:
                for i in range(4): x = cx+g.uniform(-26, 26); y = b-g.uniform(80, 98); [d.ellipse([(x-3-q%2)*S, (y+q*5-3)*S, (x+3+q%2)*S, (y+q*5+3)*S], fill=C('#C79AD8')) for q in range(4)]
    a = np.asarray(i_.resize((w, h), Image.LANCZOS), float)/255; m = a[..., 3:] > .02; A = np.asarray(i_.filter(ImageFilter.GaussianBlur(9)).resize((w, h), Image.LANCZOS), float)/255; a[..., :3] = np.where(a[..., 3:] > .5, a[..., :3], np.array([.36, .56, .24])*.9); return a

def paint(lights=None):
    A = np.ones((H, W, 4)); A[..., :3] = srgb('#6A4A3A')
    def put(k, a): x0, y0, x1, y1 = R[k]; assert a.shape[:2] == (y1-y0, x1-x0), (k, a.shape); A[y0:y1, x0:x1, :a.shape[2]] = a
    for k, f in dict(tile=tile, floor=floor_, top=top, hood=hood, beam=beam, plaster=plaster, plank=plank, hearth=hearth, duck=duck, wok=wok, maple=maple, lacquer=lacquer, door=door, stir=stir, ember=ember, soil=soil, basket=basket, jars=jars, leaf=leaves, lid=lid, fu=fu, lamp=lamp, slab=slab, rope=rope, chilli=chilli, garlic=garlic, scale=scale, noren=noren, tins=tins, wall=wall_, dough=dough, counter=counter, grass=grass, sign=sign, veg=veg).items(): put(k, f())
    for k, i in FX.items(): x0, y0 = R['flat'][:2]; A[y0:y0+48, x0+i*48:x0+i*48+48, :3] = srgb(FLAT[k])
    for k in ('day', 'night', 'fire'):
        if lights: x0, y0, x1, y1 = R[k]; A[y0:y1, x0:x1, :3] = lights[k]
    return np.clip(A, 0, 1)
def mean(r):                                                     # what colour a piece has on the whole, for the light that bounces
    return None
if __name__ == '__main__':
    import sys; Image.fromarray((paint()*255).astype('u1'), 'RGBA').save(sys.argv[1])
