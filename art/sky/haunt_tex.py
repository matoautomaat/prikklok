"""WOLKENTUIN, the haunted house: the painted sheet (2048 x 1728), everything painted here with numbers. R[name] = (x0, y0, x1, y1) in dots.
Half Flemish, half Chinese: wallpapers with clouds, cranes and moons, delft tiles, dark panels, painted people without a name."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
N, NH = 2048, 1728
R = dict(papG=(0, 0, 384, 384), papR=(384, 0, 768, 384), papB=(768, 0, 1152, 384), papP=(1152, 0, 1536, 384), books=(1536, 0, 2048, 256), panel=(1536, 256, 1792, 512), wood=(1792, 256, 2048, 512),
         runner=(0, 384, 512, 512), frieze=(512, 384, 1024, 512), keys=(1024, 384, 1280, 512), lattice=(1280, 384, 1536, 512),
         boards=(0, 512, 512, 768), checker=(512, 512, 768, 768), delft=(768, 512, 1024, 768), stone=(1024, 512, 1536, 768), flag=(1536, 512, 1792, 768), plaster=(1792, 512, 2048, 768),
         brick=(0, 768, 512, 1024), roof=(512, 768, 768, 1024), jade=(768, 768, 1024, 1024), rug=(1024, 768, 1280, 1024), bark=(1280, 768, 1408, 1024), twigs=(1408, 768, 1792, 1024), web=(1792, 768, 1920, 896), halo=(1920, 768, 2048, 896), puff=(1792, 896, 1920, 1024), shaft=(1920, 896, 2048, 1024),
         lady=(0, 1024, 256, 1408), empty=(256, 1024, 512, 1408), face=(512, 1024, 896, 1408), pane=(896, 1024, 1088, 1408), patch=(1088, 1024, 1280, 1408), pic1=(1280, 1024, 1472, 1216), pic2=(1280, 1216, 1472, 1408), pic3=(1472, 1024, 1664, 1216), clock=(1472, 1216, 1664, 1408), eye=(1664, 1024, 1792, 1152), doll=(1664, 1152, 1856, 1408), door=(1856, 1024, 2048, 1408), sign=(1792, 1024, 1856, 1152),
         jar=(0, 1408, 256, 1664), ivy=(256, 1408, 512, 1664), cloth=(512, 1408, 768, 1664), lacquer=(768, 1408, 896, 1664), gold=(896, 1408, 1152, 1536), chest=(896, 1536, 1152, 1664), quilt=(1152, 1408, 1408, 1664), table=(1408, 1408, 1920, 1536), round=(1408, 1536, 1536, 1664), paper=(1536, 1536, 1664, 1664), toys=(1664, 1536, 1920, 1664), crack=(1920, 1408, 2048, 1664),
         flat=(0, 1664, 2048, 1728))
srgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)/255
FLAT = dict(white='#E9E4D8', ivory='#D9CDB0', cream='#C9B790', brass='#C69A48', brassd='#7E5B26', iron='#30343C', irond='#1D2027', ink='#15151C', wood='#5A3A28', woodd='#38241A', woodl='#80573A', red='#A8382C', redd='#6C221E', green='#4E7A62', greend='#2C4A40', blue='#4C6E9C', blued='#2A3E62', plum='#6A4668', pink='#C98C8C', wax='#F1E3C0', skin='#B9CDD0', skind='#7C979E', stone='#8E9094', stoned='#5F6268', soot='#26262C', bread='#B98048', leaf='#5C6B44', flame='#FFD28A', lamp='#FFB65C', moon='#CFE3F4', silver='#AEB8C0', rose='#8E3B4A')
FX = {k: i for i, k in enumerate(FLAT)}
def flat(name): i = FX[name]; x0, y0 = R['flat'][:2]; return (x0+i*64+20, y0+20, x0+i*64+44, y0+44)
def noise(w, h, cx, cy=None, octaves=4, seed=0):
    """soft clouds 0..1 that go round; cx, cy = how many of them across"""
    g = np.random.default_rng(seed); cy = cy or cx; out = np.zeros((h, w)); s = 0
    for o in range(octaves):
        a = g.random((max(1, int(cy*2**o)), max(1, int(cx*2**o)))); a = np.pad(a, ((0, 1), (0, 1)), mode='wrap'); y, x = np.mgrid[0:h, 0:w]; y = y/h*(a.shape[0]-1); x = x/w*(a.shape[1]-1)
        i, j = y.astype(int), x.astype(int); f, q = y-i, x-j; f, q = f*f*(3-2*f), q*q*(3-2*q); out += ((a[i, j]*(1-q)+a[i, j+1]*q)*(1-f)+(a[i+1, j]*(1-q)+a[i+1, j+1]*q)*f)/2**o; s += 1/2**o
    return out/s
def ramp(t, *cols): c = np.array([srgb(q) for q in cols]); t = np.clip(t, 0, 1)*(len(c)-1); i = np.minimum(t.astype(int), len(c)-2); f = (t-i)[..., None]; return c[i]*(1-f)+c[i+1]*f
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
im = lambda a: Image.fromarray((np.clip(a, 0, 1)*255).astype('u1'))
ar = lambda i: np.asarray(i.convert('RGB'), float)/255
rgb = lambda h, a=255: tuple(int(v*255) for v in srgb(h))+((a,) if a is not None else ())
def layer(w, h, k=3): i = Image.new('RGBA', (w*k, h*k), (0, 0, 0, 0)); return i, ImageDraw.Draw(i)
def over(a, i, k=1., blur=0):                                                  # a drawing (RGBA) on top of a painted ground
    h, w = a.shape[:2]; i = i.resize((w, h), Image.LANCZOS); i = i.filter(ImageFilter.GaussianBlur(blur)) if blur else i; q = np.asarray(i, float)/255; m = q[..., 3:4]*k; return a*(1-m)+q[..., :3]*m
def tiled(w, h, k, f):                                                         # a drawing that goes on over the edge: drawn nine times
    out = Image.new('RGBA', (w*k, h*k), (0, 0, 0, 0)); i, d = layer(w, h, k); f(d, k)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1): out.alpha_composite(ImageChops.offset(i, 0, 0) if not (dx or dy) else i, (max(0, dx*w*k), max(0, dy*h*k)), (max(0, -dx*w*k), max(0, -dy*h*k))) if abs(dx*w) < w*2 and not (dx or dy) else None
    return out

# ------------------------------------------------------------ patterns
def cloudmark(d, x, y, s, c, w):                                               # a curled cloud, the sign of this garden
    for dx, dy, r in ((-1.1, .15, .55), (0, -.25, .8), (1.1, .15, .55)): d.arc((x+(dx-r)*s, y+(dy-r)*s, x+(dx+r)*s, y+(dy+r)*s), 150, 390, fill=c, width=w)
    d.line((x-1.65*s, y+.5*s, x+1.65*s, y+.5*s), fill=c, width=w); d.arc((x-.45*s, y-.35*s, x+.35*s, y+.4*s), 20, 300, fill=c, width=w)
def crane(d, x, y, s, c, flip=1):
    f = flip; d.polygon([(x-1.5*s*f, y-.8*s), (x-.2*s*f, y-.1*s), (x+.5*s*f, y+.15*s), (x-.4*s*f, y+.25*s)], fill=c); d.polygon([(x+.1*s*f, y-1.2*s), (x+.45*s*f, y), (x-.1*s*f, y+.1*s)], fill=c); d.line([(x+.4*s*f, y+.1*s), (x+1.0*s*f, y-.15*s), (x+1.5*s*f, y-.05*s)], fill=c, width=max(1, int(s*.16))); d.line([(x-.4*s*f, y+.2*s), (x-1.4*s*f, y+.55*s)], fill=c, width=max(1, int(s*.08)))
def flower(d, x, y, s, c, c2, n=6):
    for i in range(n): a = i/n*6.283; d.ellipse((x+np.cos(a)*s*.55-s*.42, y+np.sin(a)*s*.55-s*.42, x+np.cos(a)*s*.55+s*.42, y+np.sin(a)*s*.55+s*.42), fill=c)
    d.ellipse((x-s*.3, y-s*.3, x+s*.3, y+s*.3), fill=c2)
def moonmark(d, x, y, s, c, bg): d.ellipse((x-s, y-s, x+s, y+s), fill=c); d.ellipse((x-s*.45, y-s*1.05, x+s*1.25, y+s*.75), fill=bg)
def paper(cols, draw, seed, n=384):                                            # old wallpaper: the cloth, a pattern in two tones, stripes that faded, damp and small tears
    a = ramp(noise(n, n, 3, seed=seed), *cols); x = np.arange(n)[None, :, None]; a = a*(1+.035*np.sign(np.sin(x/n*2*np.pi*8))); i, d = layer(n, n, 3); draw(d, 3*n); a = over(a, i, .92); f = noise(n, n, 5, seed=seed+3); a = a*(.80+.34*f[..., None]); damp = ss(noise(n, n, 4, 3, seed=seed+5), .60, .78)[..., None]; return a*(1-.30*damp)*(1+.05*(noise(n, n, 90, octaves=1, seed=seed+6)[..., None]-.5))
def papG():
    def f(d, n):
        c, c2 = rgb('#7FA184', 205), rgb('#C2A964', 190)
        for i in range(4):
            for j in range(4): x, y = (i+.5*(j % 2)+.25)*n/4, (j+.5)*n/4; cloudmark(d, x, y, n*.045, c2 if (i+j) % 3 == 0 else c, 6); flower(d, x+n/8, y+n*.02, n*.018, c, c2, 5); d.line([(x+n/8, y+n*.03), (x+n*.10, y+n*.10)], fill=c, width=4)
    return paper(('#274A44', '#2F574E', '#37645A'), f, 11)
def papR():
    def f(d, n):
        c, c2, c3 = rgb('#B4614C', 210), rgb('#D3A75A', 210), rgb('#7C8A5C', 190)
        for i in range(3):
            for j in range(4):
                x, y = (i+.5*(j % 2)+.25)*n/3, (j+.5)*n/4; flower(d, x, y, n*.042, c, c2, 8); flower(d, x, y, n*.024, c2, c, 6)
                for s in (-1, 1): d.arc((x-n*.09+s*n*.05, y-n*.02, x+n*.09+s*n*.05, y+n*.12), 200 if s > 0 else 180, 340 if s < 0 else 360, fill=c3, width=6); d.ellipse((x+s*n*.10-n*.016, y+n*.035-n*.03, x+s*n*.10+n*.016, y+n*.035+n*.03), fill=c3)
    return paper(('#5B1F22', '#6C2626', '#7C2F2B'), f, 21)
def papB():
    def f(d, n):
        c, bg, w = rgb('#D8C98C', 220), rgb('#41587E'), rgb('#A9BCD2', 200)
        for i in range(4):
            for j in range(4):
                x, y = (i+.5*(j % 2)+.25)*n/4, (j+.5)*n/4
                if (i+j) % 2: moonmark(d, x, y, n*.028, c, bg)
                else: # a small sleeping hare
                    d.ellipse((x-n*.035, y-n*.012, x+n*.03, y+n*.025), fill=w); d.ellipse((x+n*.012, y-n*.02, x+n*.045, y+n*.012), fill=w); d.ellipse((x-n*.012, y-n*.032, x+n*.03, y-n*.012), fill=w)
                for q in range(3): d.ellipse((x+n*.09+q*9, y+n*.06-q*17, x+n*.09+q*9+7, y+n*.06-q*17+7), fill=c)
    return paper(('#3A5078', '#445C84', '#50698F'), f, 31)
def papP():
    def f(d, n):
        c, c2 = rgb('#B79AB4', 200), rgb('#C9A25E', 200)
        for i in range(3):
            for j in range(3): x, y = (i+.5*(j % 2)+.25)*n/3, (j+.5)*n/3; crane(d, x, y, n*.055, c, 1 if (i+j) % 2 else -1); cloudmark(d, x+n/6, y+n*.05, n*.03, c2, 5); 
        for k in range(12): d.line([(k*n/12, 0), (k*n/12, n)], fill=(20, 8, 24, 40), width=5)
    return paper(('#48304C', '#553A59', '#624566'), f, 41)
def grain(w, h, cols, seed, bands=14, fine=.35, dark=.28):
    a = noise(w, h, bands, 1.6, octaves=3, seed=seed); b = noise(w, h, bands*4, 3, octaves=2, seed=seed+1); t = a*(1-fine)+b*fine; pores = ss(noise(w, h, w//2, 14, octaves=1, seed=seed+2), .78, .95); return ramp(ss(t, .25, .75), *cols)*(1-dark*pores[..., None])
DW = ('#2E1D17', '#432B20', '#573A2A', '#6B4A35')
def edge(w, h, x0, y0, x1, y1): x, y = np.arange(w)[None, :], np.arange(h)[:, None]; return np.minimum(np.minimum(x-x0, x1-x), np.minimum(y-y0, y1-y))
def frame(a, x0, y0, x1, y1, k=1.):                                            # a panel sunk into wood: dark above and left, light below and right
    h, w = a.shape[:2]; e = edge(w, h, x0, y0, x1, y1); a = a*(1-.55*k*np.exp(-((e-1.5)/2.2)**2))[..., None]; a = a*(1+.40*k*np.exp(-((e+4)/2.0)**2))[..., None]; return a*(1-.18*k*ss(e, 10, 0)*(e > 0))[..., None]
def panel(): a = grain(256, 256, DW, 51); a = frame(a, 30, 34, 225, 226); a = frame(a, 52, 56, 203, 204, .5); y = np.arange(256)[:, None, None]; return a*(1-.45*ss(y, 238, 254))*(1+.30*np.exp(-((y-6)/4.)**2))
def wood(): return grain(256, 256, DW, 55, 10)
def books(w=512, h=256):
    a = np.zeros((h, w, 3)); g = np.random.default_rng(61); cols = ['#6E2B28', '#2F4A44', '#7A5A34', '#34405E', '#54364F', '#8A6C44', '#3C3430', '#5C6A4C', '#8C4A32', '#A48C62']
    for row in range(2):
        y0, y1 = row*128, row*128+112; a[y1:y1+16] = srgb('#4A3022'); a[y1:y1+3] = srgb('#7A5438'); a[y1+13:y1+16] = srgb('#1C120E'); a[y0:y1] = srgb('#17100E'); x = 2
        while x < w-4:
            b = int(g.integers(9, 26)); t = int(g.integers(4, 34)); c = srgb(cols[g.integers(len(cols))])*g.uniform(.75, 1.1); x2 = min(w-2, x+b); u = np.linspace(-1, 1, x2-x)[None, :, None]
            if g.random() < .07: x = x2+6; continue
            a[y0+t:y1, x:x2] = c*(1.12-.55*np.abs(u)**2.2); a[y0+t:y0+t+2, x:x2] = c*1.5; 
            for q in (.2, .32, .78): k = int(y0+t+(y1-y0-t)*q); a[k:k+2, x+1:x2-1] = srgb('#C8A05A')*g.uniform(.6, 1.0) if g.random() < .7 else c*.7
            x = x2+1
    return a*(.86+.28*noise(w, h, 12, 6, seed=62)[..., None])
def runner(w=512, h=128):
    a = ramp(noise(w, h, 8, 2, seed=71), '#6A2024', '#7E2A2A', '#92352F'); i, d = layer(w, h, 3); W, H = w*3, h*3; g = rgb('#C49A54'); d.rectangle((0, 24, W, 34), fill=g); d.rectangle((0, H-34, W, H-24), fill=g); d.rectangle((0, 44, W, 48), fill=rgb('#2B3D46')); d.rectangle((0, H-48, W, H-44), fill=rgb('#2B3D46'))
    for k in range(4): x = (k+.5)*W/4; d.polygon([(x-90, H/2), (x, H/2-70), (x+90, H/2), (x, H/2+70)], outline=g, width=7); flower(d, x, H/2, 34, g, rgb('#6A2024')); cloudmark(d, x+W/8, H/2, 20, rgb('#D8B878'), 6)
    a = over(a, i, .85); return a*(.72+.45*noise(w, h, 9, 3, seed=72)[..., None])
def frieze(w=512, h=128):
    a = ramp(noise(w, h, 6, 2, seed=75), '#8E8068', '#A2937A', '#B4A68A'); i, d = layer(w, h, 3); W, H = w*3, h*3
    for k in range(8): x = (k+.5)*W/8; c = rgb('#6B5C48'); cloudmark(d, x, H*.52, 38, c, 8); cloudmark(d, x-3, H*.52-4, 38, rgb('#D6C8A6'), 4)
    a = over(a, i, .8); y = np.arange(h)[:, None, None]; return a*(1-.5*np.exp(-((y-14)/4.)**2)-.5*np.exp(-((y-h+14)/4.)**2)+.3*np.exp(-((y-7)/4.)**2))*(1-.4*ss(y, h-10, h))
def keys(w=256, h=128): 
    a = np.ones((h, w, 3))*srgb('#D8CFB6'); 
    for k in range(28): x = int(k*w/28); a[:, x:x+1] *= .35; a[:, x+1:x+2] *= 1.05
    for k in range(28):
        if k % 7 in (0, 1, 3, 4, 5): x = int((k+1)*w/28); a[:int(h*.62), x-3:x+3] = srgb('#1A181C'); a[int(h*.56):int(h*.6), x-2:x+2] = srgb('#4A4850')
    a[-10:] *= .6; return a
def lattice(w=256, h=128):                                                     # a Chinese lattice, open between the bars
    i, d = layer(w, h, 4); W, H = w*4, h*4; c = rgb('#5C2A22')
    for r in ((0, 0, W, 22), (0, H-22, W, H), (0, 0, 22, H), (W-22, 0, W, H)): d.rectangle(r, fill=c)
    for k in range(1, 4): d.rectangle((k*W/4-9, 0, k*W/4+9, H), fill=c)
    for k in range(4): x = (k+.5)*W/4; d.rectangle((x-70, H/2-90, x+70, H/2+90), outline=c, width=16); d.line((x, 0, x, H/2-90), fill=c, width=16); d.line((x, H/2+90, x, H), fill=c, width=16); d.line((x-128, H/2, x-70, H/2), fill=c, width=16); d.line((x+70, H/2, x+128, H/2), fill=c, width=16)
    return np.asarray(i.resize((w, h), Image.LANCZOS), float)/255
def boards(w=512, h=256):                                                      # planks along the length, 2 m x 1 m
    a = np.zeros((h, w, 3)); g = np.random.default_rng(81)
    for k in range(5): y0, y1 = int(k*h/5), int((k+1)*h/5); q = grain(y1-y0, w, ('#4A3226', '#5E4130', '#735240', '#876350'), 82+k*7, 4); q = np.swapaxes(q, 0, 1)*g.uniform(.82, 1.12); a[y0:y1] = q; a[y0:y0+2] *= .28; a[y0+2:y0+4] *= 1.2; s = int(g.integers(40, w-40)); a[y0:y1, s:s+2] *= .3; [a.__setitem__((slice(y0+14+j*20, y0+17+j*20), slice(s+e, s+e+3)), srgb('#1A1414')) for j in (0, 1) for e in (-8, 7)]
    return a*(.80+.36*noise(w, h, 6, 4, seed=89)[..., None])
def checker(n=256):                                                            # hall: worn black and ivory stone, one metre is two tiles
    y, x = np.mgrid[0:n, 0:n]; s = ((x//64+y//64) % 2); a = np.where(s[..., None] > 0, ramp(noise(n, n, 6, seed=91), '#948A78', '#ACA18C', '#BDB29A'), ramp(noise(n, n, 6, seed=92), '#23262C', '#2D3138', '#393E46')); v = ss(noise(n, n, 14, octaves=3, seed=93), .62, .70)[..., None]; a = a*(1-.16*v); e = np.minimum(np.minimum(x % 64, 63-x % 64), np.minimum(y % 64, 63-y % 64)); a *= (1-.45*(e < 1))[..., None]; a *= (1+.12*(e == 2))[..., None]; return a
def delft(n=256):                                                              # sixteen Flemish tiles, half of them with Chinese pictures
    a = ramp(noise(n, n, 9, seed=95), '#B4BCBC', '#C6CCC8', '#D4D6CE'); i, d = layer(n, n, 4); g = np.random.default_rng(96); c, c2 = rgb('#35568C'), rgb('#6E8CB4'); s = 256
    for j in range(4):
        for k in range(4):
            x, y = k*s+s/2, j*s+s/2; m = (j*4+k*3) % 6
            for u, v in ((-1, -1), (1, -1), (-1, 1), (1, 1)): d.pieslice((x+u*s/2-36, y+v*s/2-36, x+u*s/2+36, y+v*s/2+36), 0, 360, fill=c2)
            if m == 0: d.polygon([(x-10, y+50), (x+10, y+50), (x+5, y-20), (x-5, y-20)], fill=c); [d.line((x, y-16, x+np.cos(t)*56, y-16+np.sin(t)*56), fill=c, width=9) for t in (.6, 2.17, 3.74, 5.31)]
            elif m == 1: crane(d, x, y+6, 34, c)
            elif m == 2: d.polygon([(x-55, y+22), (x+55, y+22), (x+38, y+44), (x-38, y+44)], fill=c); d.polygon([(x-4, y+16), (x-4, y-54), (x+46, y+12)], fill=c2); d.line((x-6, y+20, x-6, y-58), fill=c, width=6)
            elif m == 3: cloudmark(d, x, y, 30, c, 8)
            elif m == 4: flower(d, x, y-14, 28, c, c2); d.line((x, y, x, y+56), fill=c, width=7)
            else: d.ellipse((x-46, y-22, x+20, y+20), fill=c); d.polygon([(x+14, y), (x+50, y-24), (x+50, y+22)], fill=c); d.ellipse((x-34, y-10, x-26, y-2), fill=rgb('#D4D6CE'))
    a = over(a, i, .85); y, x = np.mgrid[0:n, 0:n]; e = np.minimum(np.minimum(x % 64, 63-x % 64), np.minimum(y % 64, 63-y % 64)); a *= (1-.42*(e < 1))[..., None]; a *= (1-.10*(e < 3))[..., None]; k = ss(noise(n, n, 22, octaves=2, seed=97), .70, .76)[..., None]; return a*(1-.25*k)
def bricks(w, h, bw, bh, cols, seed, mortar, round_=2.2, tilt=.13, rough=26):
    y, x = np.mgrid[0:h, 0:w]; r = y//bh; xx = (x+(r % 2)*bw//2) % w; c = xx//bw; g = np.random.default_rng(seed); t = g.random((h//bh+1, w//bw+1))[r, c]; a = ramp(t*.75+.25*noise(w, h, 10, seed=seed+1), *cols); ex = np.minimum(xx % bw, bw-1-xx % bw)+0., np.minimum(y % bh, bh-1-y % bh)+0.; e = np.minimum(*ex)+1.6*(noise(w, h, rough, octaves=2, seed=seed+2)-.5); m = ss(e, .3, round_)[..., None]
    a = a*(1+tilt*(1-2*(y % bh)/bh))[..., None]; a = a*(.84+.32*noise(w, h, 24, octaves=3, seed=seed+3)[..., None]); return a*m+mortar_(mortar, w, h, seed)*(1-m)
def mortar_(c, w, h, seed): return srgb(c)*(.8+.3*noise(w, h, 12, seed=seed+9)[..., None])
def stone(): a = bricks(512, 256, 85, 51, ('#4E545C', '#5E646A', '#70757A', '#868A8C'), 101, '#2A2D33', 5, .2, 18); m = ss(noise(512, 256, 5, 3, seed=108), .58, .75)[..., None]; return a*(1-m*.4)+a*srgb('#7FA27C')*1.3*m*.4
def flag(): return bricks(256, 256, 85, 64, ('#4C5058', '#5A5E66', '#6A6E74'), 111, '#24272C', 4, .08, 14)
def plaster(n=256):
    a = ramp(noise(n, n, 4, seed=121), '#7D776C', '#918A7C', '#A39B8B'); i, d = layer(n, n, 3); g = np.random.default_rng(122)
    for k in range(5):
        x, y = g.random(2)*n*3; a_ = g.random()*6.28; p = [(x, y)]
        for q in range(12): a_ += g.normal()*.5; x += np.cos(a_)*22; y += np.sin(a_)*22; p.append((x, y))
        d.line(p, fill=(30, 28, 30, 190), width=3)
    return over(a, i, .7)*(.85+.25*noise(n, n, 40, octaves=2, seed=123)[..., None])
def brick(): return bricks(512, 256, 64, 21, ('#5A332C', '#6E4036', '#824E40', '#95604C'), 131, '#6E675E', 1.8, .16, 30)
def roof(n=256, cols=('#23303A', '#2D3D48', '#384B56', '#466070'), seed=141):  # half round tiles, 8 across
    y, x = np.mgrid[0:n, 0:n]; u = (x % 32)/32; v = ((y+(x//32 % 2)*0) % 32)/32; g = np.random.default_rng(seed)
    a = ramp(np.clip(g.random((8, 8))[y//32, x//32]*.6+.4*noise(n, n, 8, seed=seed+1), 0, 1), *cols); b = np.sin(u*np.pi); a = a*(.45+.85*b**.8)[..., None]; a = a*(1.12-.35*v)[..., None]; a = a*(1-.65*np.exp(-((v-.97)/.05)**2))[..., None]; a *= (1+.25*np.exp(-((v-.88)/.05)**2))[..., None]; return a
def rug(n=256):
    i, d = layer(n, n, 3); W = n*3; c = W/2
    for r, q in ((.49, '#2A3A44'), (.46, '#B8924E'), (.44, '#70262A'), (.33, '#B8924E'), (.315, '#2F4A4A'), (.18, '#B8924E'), (.165, '#7C2E2E')): d.ellipse((c-r*W, c-r*W, c+r*W, c+r*W), fill=rgb(q))
    for k in range(10): t = k*.6283; cloudmark(d, c+np.cos(t)*W*.385, c+np.sin(t)*W*.385, 22, rgb('#D2AE68'), 7)
    for k in range(6): t = k*1.047; flower(d, c+np.cos(t)*W*.245, c+np.sin(t)*W*.245, 32, rgb('#C48C6A'), rgb('#B8924E'))
    crane(d, c, c, 56, rgb('#E0CFA4')); q = np.asarray(i.resize((n, n), Image.LANCZOS), float)/255; q[..., :3] *= (.72+.45*noise(n, n, 9, seed=151)[..., None]); return q
def bark(w=128, h=256): a = noise(w, h, 9, 3, octaves=4, seed=161); b = noise(w, h, 22, 4, octaves=2, seed=162); t = ss(.6*a+.4*b, .3, .7); return ramp(t, '#1E1F27', '#33343C', '#4C4B50', '#6A675F')
def twigs(w=384, h=256):                                                       # bare branches, from the middle below upwards
    i, d = layer(w, h, 4); g = np.random.default_rng(171)
    def go(x, y, a, l, r, n):
        for k in range(6): x2, y2 = x+np.cos(a)*l/6, y+np.sin(a)*l/6; d.line((x, y, x2, y2), fill=rgb('#2A2A33'), width=max(2, int(r))); x, y = x2, y2; a += g.normal()*.13; r *= .95
        if n: [go(x, y, a+s*g.uniform(.25, .75), l*g.uniform(.62, .85), r*.68, n-1) for s in (-1, 1)]; (go(x, y, a+g.normal()*.2, l*.7, r*.6, n-1) if g.random() < .5 else None)
    for k in (-.55, -.1, .4): go(w*2, h*4-4, -1.571+k, 270, 15, 5)
    return np.asarray(i.resize((w, h), Image.LANCZOS), float)/255
def web(n=128):
    i, d = layer(n, n, 6); W = n*6; c = (215, 225, 235, 150)
    for k in range(7): a = k/6*1.571; d.line((0, 0, np.cos(a)*W*.98, np.sin(a)*W*.98), fill=c, width=5)
    for r in np.linspace(.16, .92, 9):
        for k in range(6): a, b = k/6*1.571, (k+1)/6*1.571; m = (a+b)/2; p = [(np.cos(a)*r*W, np.sin(a)*r*W), (np.cos(m)*r*.93*W, np.sin(m)*r*.93*W), (np.cos(b)*r*W, np.sin(b)*r*W)]; d.line(p, fill=c, width=4)
    return np.asarray(i.resize((n, n), Image.LANCZOS), float)/255
def radial(n=128): y, x = np.mgrid[0:n, 0:n]; return np.hypot(x-n/2+.5, y-n/2+.5)/(n/2)
def halo(): r = radial(); v = np.exp(-(r*2.6)**2)*.8+np.exp(-(r*7)**2)*.6; v *= ss(r, 1, .75); return np.repeat(np.clip(v, 0, 1)[..., None], 4, 2)
def puff(): r = radial(); n = noise(128, 128, 4, seed=181); v = np.clip(ss(r+.55*(n-.5), .95, .1), 0, 1)*ss(r, 1, .8); return np.dstack([np.ones((128, 128, 3)), v*.9])
def shaft(): y, x = np.mgrid[0:128, 0:128]/127.; v = ss(np.abs(x-.5)*2, 1, .35)*(1-y)**1.1*(.75+.35*noise(128, 128, 9, 1, seed=191)); return np.repeat(np.clip(v, 0, 1)[..., None], 4, 2)
def person(w=256, h=384, there=True):                                          # a portrait of nobody: a lady in blue with a fan, one window, one moon
    a = ramp(np.mgrid[0:h, 0:w][0]/h*.7+.3*noise(w, h, 4, seed=201), '#1F2B33', '#2E3B3C', '#4A4A3C', '#5A4C38'); i, d = layer(w, h, 4); W, H = w*4, h*4; X = lambda x: x*W; Y = lambda y: y*H
    d.ellipse((X(.66), Y(.10), X(.90), Y(.26)), fill=rgb('#C9CDA8')); [d.line((X(.6), Y(y), X(.96), Y(y+.01)), fill=(30, 40, 46, 255), width=16) for y in (.14, .2)]; d.line((X(.74), Y(.04), X(.80), Y(.34)), fill=rgb('#1D272C'), width=18)
    if there:
        dress, dark, skin, hair = rgb('#4F6E8C'), rgb('#2C4058'), rgb('#C8C2B0'), rgb('#1C1B22'); d.polygon([(X(.10), H), (X(.18), Y(.66)), (X(.36), Y(.53)), (X(.62), Y(.53)), (X(.80), Y(.66)), (X(.90), H)], fill=dress); d.polygon([(X(.40), Y(.53)), (X(.49), Y(.74)), (X(.58), Y(.53))], fill=rgb('#D8CFB8')); [d.line((X(.24+k*.09), H, X(.33+k*.05), Y(.60)), fill=dark, width=12) for k in range(7)]
        d.rectangle((X(.43), Y(.42), X(.55), Y(.56)), fill=rgb('#AFA998')); d.ellipse((X(.27), Y(.13), X(.71), Y(.45)), fill=hair); d.ellipse((X(.34), Y(.18), X(.64), Y(.47)), fill=skin); d.pieslice((X(.31), Y(.14), X(.67), Y(.42)), 180, 360, fill=hair); d.ellipse((X(.36), Y(.05), X(.62), Y(.19)), fill=hair); d.line((X(.30), Y(.16), X(.70), Y(.08)), fill=rgb('#C69A48'), width=14); d.ellipse((X(.68), Y(.065), X(.73), Y(.10)), fill=rgb('#A8382C'))
        for s in (-1, 1): x = X(.49+s*.075); d.ellipse((x-38, Y(.318), x+38, Y(.352)), fill=rgb('#E4DFCC')); d.arc((x-44, Y(.30), x+44, Y(.36)), 190, 350, fill=hair, width=11); d.arc((x-46, Y(.272), x+46, Y(.33)), 205, 335, fill=hair, width=8)
        d.line([(X(.492), Y(.345)), (X(.478), Y(.385)), (X(.50), Y(.388))], fill=rgb('#8F8772'), width=9); d.arc((X(.45), Y(.395), X(.535), Y(.425)), 15, 165, fill=rgb('#8E3B4A'), width=12)
        d.pieslice((X(.44), Y(.64), X(.86), Y(.92)), 195, 330, fill=rgb('#B9893F')); [d.line((X(.65), Y(.78), X(.65)+np.cos(t)*W*.2, Y(.78)+np.sin(t)*H*.133), fill=rgb('#6E4A22'), width=7) for t in np.linspace(3.5, 5.7, 8)]; d.ellipse((X(.56), Y(.76), X(.72), Y(.83)), fill=skin)
    else: d.polygon([(X(.16), H), (X(.22), Y(.80)), (X(.78), Y(.80)), (X(.84), H)], fill=rgb('#4A2A24')); d.arc((X(.24), Y(.46), X(.76), Y(1.1)), 180, 360, fill=rgb('#6E4A2A'), width=30); d.pieslice((X(.38), Y(.74), X(.66), Y(.94)), 200, 340, fill=rgb('#B9893F'))
    a = over(a, i, .96, .5); a *= (.82+.32*noise(w, h, 20, 30, octaves=3, seed=203))[..., None]; c = ss(noise(w, h, 14, 20, octaves=2, seed=204), .74, .78)[..., None]; a = a*(1-.25*c); e = edge(w, h, 0, 0, w-1, h-1); return a*(1-.4*ss(e, 26, 0))[..., None]
def face(n=384):                                                               # the big face: a pale paper mask as large as the window, kind of round, very still
    i, d = layer(n, n, 3); W = n*3; X = lambda v: v*W; r = radial(n); d.ellipse((X(.08), X(.03), X(.92), X(.97)), fill=rgb('#C9D8D8'))
    for s in (-1, 1): x = X(.5+s*.185); d.ellipse((x-X(.115), X(.335), x+X(.115), X(.545)), fill=rgb('#1B2230')); d.ellipse((x-X(.10), X(.60), x+X(.10), X(.70)), fill=rgb('#C99A9A', 120)); d.arc((x-X(.13), X(.24), x+X(.13), X(.40)), 200 if s > 0 else 215, 325 if s > 0 else 340, fill=rgb('#55656E'), width=12)
    d.line([(X(.5), X(.50)), (X(.485), X(.60)), (X(.515), X(.605))], fill=rgb('#7F9498'), width=10); d.chord((X(.32), X(.60), X(.68), X(.84)), 12, 168, fill=rgb('#1B2230')); d.chord((X(.36), X(.665), X(.64), X(.80)), 20, 160, fill=rgb('#4A2A38')); [d.line((X(.38+k*.06), X(.755), X(.38+k*.06), X(.79)), fill=rgb('#C9D8D8'), width=5) for k in range(5)]
    q = np.asarray(i.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)), float)/255; y = np.arange(n)[:, None]/n; k = (1.10-.40*y)*(1-.42*ss(r, .5, 1.0))*(.86+.24*noise(n, n, 7, seed=211)); q[..., :3] *= k[..., None]; q[..., 3] *= ss(r, .97, .80); return q
def pane(w=192, h=384):                                                        # old glass with the moon behind it, and a tree that you never see move
    y, x = np.mgrid[0:h, 0:w]; a = ramp(1-y/h*.8+.16*(noise(w, h, 4, 7, seed=221)-.5), '#25385A', '#3E5C86', '#6688AE', '#98B8D2'); r = np.hypot(x-w*.62, y-h*.20)/(w*.55); a = a+srgb('#E8F2FA')*(np.exp(-(r*1.7)**2)*.55)[..., None]; i, d = layer(w, h, 3); g = np.random.default_rng(223)
    def go(x, y, a_, l, q, n):
        x2, y2 = x+np.cos(a_)*l, y+np.sin(a_)*l; d.line((x, y, x2, y2), fill=rgb('#16203A', 235), width=max(2, int(q))); [go(x2, y2, a_+s*g.uniform(.2, .8), l*g.uniform(.6, .88), q*.66, n-1) for s in (-1, 1)] if n else None
    go(w*.5, h*3, -1.45, 230, 26, 7); a = over(a, i, .9, .8); lead = np.zeros((h, w)); 
    for k in range(5): lead = np.maximum(lead, np.exp(-((x-k*w/4)/2.2)**2))
    for k in range(9): lead = np.maximum(lead, np.exp(-((y-k*h/8)/2.2)**2))
    bar = np.maximum(np.maximum(ss(np.abs(x-w/2), 9, 7), ss(np.abs(y-h*.36), 9, 7)), ss(edge(w, h, 0, 0, w-1, h-1), 9, 7)); a = a*(1-.75*lead[..., None]); return a*(1-bar[..., None])+srgb('#4A4A4C')*(.6+.5*noise(w, h, 9, seed=225)[..., None])*bar[..., None]
def patch(w=192, h=384):                                                       # moonlight on the floor: the window with its cross, soft at the edge
    y, x = np.mgrid[0:h, 0:w]; e = edge(w, h, 12, 12, w-13, h-13); v = ss(e, 0, 12); v *= ss(np.abs(x-w/2), 5, 11)*ss(np.abs(y-h*.64), 5, 11); 
    for k in (1, 3): v *= .72+.28*ss(np.abs(x-k*w/4), 1, 4)
    for k in (1, 2, 3, 4, 6, 7): v *= .75+.25*ss(np.abs(y-k*h/8), 1, 4)
    n = noise(w, h, 4, 7, octaves=4, seed=231); v *= .55+.6*ss(n, .36, .56); return np.repeat(np.clip(v, 0, 1)[..., None], 4, 2)
def picture(k, n=192):
    a = ramp(np.mgrid[0:n, 0:n][0]/n, *[('#3E4E5E', '#6E7A78', '#8E8A6C', '#4E4A34'), ('#2A2436', '#56405A', '#8C5A58', '#3A2A2C'), ('#1E2E34', '#345048', '#5A6A4A', '#2C3626')][k]); i, d = layer(n, n, 4); W = n*4
    if k == 0: # a mill on a hill, and a pagoda beside it
        d.ellipse((-W*.2, W*.62, W*.9, W*1.5), fill=rgb('#3C4030')); d.polygon([(W*.27, W*.68), (W*.43, W*.68), (W*.39, W*.42), (W*.31, W*.42)], fill=rgb('#2A2422')); [d.line((W*.35, W*.44, W*.35+np.cos(t)*W*.22, W*.44+np.sin(t)*W*.22), fill=rgb('#2A2422'), width=16) for t in (.5, 2.07, 3.64, 5.21)]; [d.polygon([(W*.74-q, W*y), (W*.74+q, W*y), (W*.74+q*.5, W*(y-.06)), (W*.74-q*.5, W*(y-.06))], fill=rgb('#4A2622')) for q, y in ((90, .74), (76, .64), (60, .54), (44, .45))]; d.rectangle((W*.71, W*.44, W*.77, W*.8), fill=rgb('#3A221E'))
    if k == 1: d.ellipse((W*.55, W*.1, W*.85, W*.4), fill=rgb('#D8C49A')); [d.polygon([(W*(.1+q*.2), W*.8), (W*(.22+q*.2), W*.8), (W*(.16+q*.2), W*(.5+.05*(q % 2)))], fill=rgb('#1E1822')) for q in range(5)]; d.rectangle((0, W*.78, W, W), fill=rgb('#241C26'))
    if k == 2: d.ellipse((W*.2, W*.3, W*.8, W*.86), fill=rgb('#7C5A34')); flower(d, W*.38, W*.34, 70, rgb('#A84A40'), rgb('#D8B060')); flower(d, W*.6, W*.28, 64, rgb('#C8B090'), rgb('#8E5A34')); flower(d, W*.52, W*.46, 56, rgb('#6A4A70'), rgb('#D8B060')); d.rectangle((0, W*.84, W, W), fill=rgb('#2A221C'))
    a = over(a, i, .93, .6)*(.8+.35*noise(n, n, 16, octaves=3, seed=241+k)[..., None]); e = edge(n, n, 0, 0, n-1, n-1); g = ss(e, 12, 15); gold = srgb('#A67C3A')*(.55+.75*np.abs(np.sin(e*.42)))[..., None]; return a*g[..., None]+gold*(1-g[..., None])
def clock(n=192):
    i, d = layer(n, n, 4); W = n*4; c = W/2; d.ellipse((8, 8, W-8, W-8), fill=rgb('#7E5B26')); d.ellipse((38, 38, W-38, W-38), fill=rgb('#CFC4A4')); d.ellipse((150, 150, W-150, W-150), outline=rgb('#8A7A54'), width=6)
    for k in range(12): t = k*.5236; d.line((c+np.cos(t)*W*.36, c+np.sin(t)*W*.36, c+np.cos(t)*W*.43, c+np.sin(t)*W*.43), fill=rgb('#2A2420'), width=20 if k % 3 == 0 else 10)
    moonmark(d, c, c+W*.17, 46, rgb('#4C6E9C'), rgb('#CFC4A4')); q = np.asarray(i.resize((n, n), Image.LANCZOS), float)/255; q[..., :3] *= (.75+.35*noise(n, n, 6, seed=251))[..., None]; return q
def eye(n=128): i, d = layer(n, n, 4); W = n*4; d.ellipse((W*.1, W*.1, W*.9, W*.9), fill=rgb('#F2EED8')); d.ellipse((W*.28, W*.28, W*.72, W*.72), fill=rgb('#D79A3C')); d.ellipse((W*.38, W*.38, W*.62, W*.62), fill=rgb('#14121A')); d.ellipse((W*.52, W*.34, W*.62, W*.44), fill=rgb('#FFFFFF')); q = np.asarray(i.resize((n, n), Image.LANCZOS), float)/255; q[..., :3] *= (1-.4*ss(radial(n), .5, .85))[..., None]; return q
def doll(w=192, h=256):                                                        # the front of the dolls' house: this very house
    i, d = layer(w, h, 4); W, H = w*4, h*4; d.rectangle((0, 0, W, H), fill=rgb('#7C5248')); d.polygon([(0, H*.34), (W/2, H*.02), (W, H*.34)], fill=rgb('#3A4E58')); d.rectangle((0, 0, 0, 0)); d.ellipse((W*.42, H*.17, W*.58, H*.29), fill=rgb('#E8D8A0'))
    for y in (.42, .68):
        for x in (.10, .38, .66): (d.rectangle((W*x, H*y, W*(x+.24), H*(y+.17)), fill=rgb('#E0B868' if (x, y) != (.66, .42) else '#1A1A26')), d.line((W*(x+.12), H*y, W*(x+.12), H*(y+.17)), fill=rgb('#4A2E28'), width=10), d.line((W*x, H*(y+.07), W*(x+.24), H*(y+.07)), fill=rgb('#4A2E28'), width=10), d.rectangle((W*x, H*y, W*(x+.24), H*(y+.17)), outline=rgb('#4A2E28'), width=12))
    d.rectangle((W*.38, H*.66, W*.62, H), fill=rgb('#5A2620')); d.ellipse((W*.55, H*.82, W*.585, H*.845), fill=rgb('#D8B060')); return np.asarray(i.resize((w, h), Image.LANCZOS), float)/255
def doorleaf(w=192, h=384): # a leaf of a door: two panels below, lattice above
    a = grain(w, h, ('#34201A', '#4A2D22', '#60402E', '#75543C'), 261, 7); a = frame(a, 24, 214, w-25, h-28); a = frame(a, 44, 234, w-45, h-48, .5); a = frame(a, 24, 26, w-25, 190); i, d = layer(w, h, 4); W = w*4; d.rectangle((110, 118, W-110, 748), fill=rgb('#1C1A20')); c = rgb('#6E3A2A')
    for k in range(1, 4): d.line((110+(W-220)*k/4, 118, 110+(W-220)*k/4, 748), fill=c, width=13)
    for k in range(1, 5): d.line((110, 118+630*k/5, W-110, 118+630*k/5), fill=c, width=13)
    d.ellipse((W*.5-110, 320, W*.5+110, 540), fill=rgb('#1C1A20'), outline=c, width=15); cloudmark(d, W*.5, 430, 46, rgb('#C69A48'), 11); d.ellipse((W-92, 800, W-48, 844), fill=rgb('#D0A24E')); return over(a, i, 1.)
def sign(w=64, h=128): i, d = layer(w, h, 6); W, H = w*6, h*6; d.rectangle((0, 0, W, H), fill=rgb('#4A3326')); d.rectangle((16, 16, W-16, H-16), outline=rgb('#8A6A44'), width=8); d.ellipse((W*.2, H*.2, W*.8, H*.5), fill=rgb('#D8D2BC')); d.rectangle((W*.2, H*.35, W*.8, H*.62), fill=rgb('#D8D2BC')); [d.ellipse((W*(.2+k*.2), H*.57, W*(.4+k*.2), H*.68), fill=rgb('#D8D2BC')) for k in range(3)]; [d.ellipse((W*x, H*.33, W*(x+.13), H*.42), fill=rgb('#1A1A22')) for x in (.31, .56)]; d.ellipse((W*.43, H*.45, W*.57, H*.53), fill=rgb('#1A1A22')); return np.asarray(i.resize((w, h), Image.LANCZOS), float)/255
def jar(n=256):
    a = ramp(noise(n, n, 5, seed=271), '#A9B6BC', '#C0CAC9', '#D2D6CE'); i, d = layer(n, n, 4); W = n*4; c, c2 = rgb('#33558C'), rgb('#7D9ABE')
    for y in (60, 100, W-130, W-90): d.rectangle((0, y, W, y+14), fill=c)
    for k in range(4): cloudmark(d, (k+.5)*W/4, W*.36, 48, c, 12); flower(d, (k+1)*W/4 % W, W*.62, 60, c2, c); d.line(((k+1)*W/4 % W, W*.66, (k+.6)*W/4, W*.82), fill=c, width=11)
    for k in range(8): d.polygon([(k*W/8, W-130), ((k+.5)*W/8, W-240), ((k+1)*W/8, W-130)], outline=c, width=9)
    return over(a, i, .88)
def leaves(n=256):
    i, d = layer(n, n, 4); g = np.random.default_rng(281); W = n*4
    for k in range(150):
        x, y = g.random()*W, W*(g.random()**.8); s = g.uniform(26, 58); t = g.uniform(0, 6.28); c = ['#24382E', '#2F4A38', '#3E5C40', '#4A3A34', '#5A6A44'][g.integers(5)]; p = [(x+np.cos(t+q)*s*r, y+np.sin(t+q)*s*r) for q, r in ((0, 1.1), (.6, .55), (1.25, .95), (2.0, .5), (3.14, .75), (4.28, .5), (5.03, .95), (5.68, .55))]; d.polygon(p, fill=rgb(c)); d.line((x, y, p[0][0], p[0][1]), fill=rgb('#6E7E58', 150), width=5)
    q = np.asarray(i.resize((n, n), Image.LANCZOS), float)/255; return q
def cloth(n=256): x = np.mgrid[0:n, 0:n][1]/n; v = .5+.5*np.sin(x*2*np.pi*4+1.5*noise(n, n, 3, 1, seed=291)); return ramp(.25+.6*v*(.8+.3*noise(n, n, 5, 2, seed=292)), '#5A5A66', '#8E8C92', '#B9B4AE', '#D4CDBF')
def lacquer(w=128, h=256): a = ramp(noise(w, h, 5, 6, seed=301), '#5E1C1A', '#782522', '#8E302A'); k = ss(noise(w, h, 22, 30, octaves=3, seed=302), .60, .68)[..., None]; return a*(1-k*.6)+srgb('#3A2A24')*k*.6
def gold(w=256, h=128): a = ramp(noise(w, h, 9, 5, seed=311), '#7A5524', '#9E7434', '#C4974A'); i, d = layer(w, h, 4); [cloudmark(d, (k+.5)*w, h*2.1, 46, rgb('#4A3214'), 13) for k in range(4)]; [cloudmark(d, (k+.5)*w-4, h*2.1-5, 46, rgb('#E8C478'), 6) for k in range(4)]; a = over(a, i, .9); return frame(a, 8, 8, w-9, h-9, .8)
def chest(w=256, h=128):
    a = grain(w, h, ('#3E2A20', '#543A2A', '#6A4C36'), 321, 5); a = np.swapaxes(grain(h, w, ('#3E2A20', '#543A2A', '#6A4C36'), 321, 5), 0, 1); i, d = layer(w, h, 4); W, H = w*4, h*4; b = rgb('#8C6A34')
    for x in (60, W-120): d.rectangle((x, 0, x+60, H), fill=b); [d.ellipse((x+18, y, x+42, y+24), fill=rgb('#D0A860')) for y in range(30, H, 90)]
    for y in (0, H-34): d.rectangle((0, y, W, y+34), fill=b)
    return over(a, i, .95)*(.8+.35*noise(w, h, 8, 4, seed=323)[..., None])
def quilt(n=256):
    i, d = layer(n, n, 3); W = n*3; g = np.random.default_rng(331); c = ['#4C6282', '#7C4A52', '#8A7A54', '#5A6E60', '#665078', '#9A8C76']
    for j in range(6):
        for k in range(6): x, y = k*W/6, j*W/6; d.rectangle((x, y, x+W/6, y+W/6), fill=rgb(c[(j*2+k+(j*k) % 3) % 6])); (moonmark(d, x+W/12, y+W/12, 32, rgb('#D8C98C'), rgb(c[(j*2+k+(j*k) % 3) % 6])) if (j+k) % 3 == 0 else None); d.rectangle((x+6, y+6, x+W/6-6, y+W/6-6), outline=(230, 220, 190, 90), width=3)
    return ar(i.resize((n, n), Image.LANCZOS))*(.78+.36*noise(n, n, 7, seed=333)[..., None])
def tabletop(w=512, h=128):                                                    # white damask along the table, with a red runner
    a = ramp(noise(w, h, 12, 4, seed=341), '#9E988C', '#B8B2A4', '#CCC6B6'); a[44:84] = ramp(noise(w, 40, 14, 2, seed=342), '#6E2226', '#84302E', '#94403A'); a[44:46] = a[82:84] = srgb('#C49A54'); i, d = layer(w, h, 4); [cloudmark(d, (k+.5)*w*4/12, h*2, 26, rgb('#D0A862'), 8) for k in range(12)]; return over(a, i, .85)
def round_(n=128): i, d = layer(n, n, 4); W = n*4; d.ellipse((6, 6, W-6, W-6), fill=rgb('#C6CCC8')); d.ellipse((40, 40, W-40, W-40), outline=rgb('#3A5A90'), width=16); d.ellipse((90, 90, W-90, W-90), fill=rgb('#D8DAD0')); cloudmark(d, W/2, W/2, 50, rgb('#4C6E9C'), 12); return np.asarray(i.resize((n, n), Image.LANCZOS), float)/255
def paperlamp(n=128): y, x = np.mgrid[0:n, 0:n]; a = ramp(np.sin(np.pi*y/n)*.8+.2*noise(n, n, 6, seed=351), '#B4562E', '#E08A44', '#FFC878'); a *= (1-.25*np.exp(-((y % 16-8)/1.6)**2))[..., None]; i, d = layer(n, n, 4); cloudmark(d, n*2, n*2, 60, rgb('#8A3420', 200), 14); return over(a, i, .9)
def toys(w=256, h=128):
    i, d = layer(w, h, 4); W, H = w*4, h*4; d.rectangle((0, 0, W, H), fill=rgb('#6E5A44'))
    for k in range(4): x = k*W/4; d.rectangle((x+14, 20, x+W/4-14, H-20), fill=rgb(['#8E4038', '#4C6E8C', '#A88A48', '#5C7A5C'][k])); d.rectangle((x+14, 20, x+W/4-14, H-20), outline=rgb('#2E2420'), width=10)
    crane(d, W*.125, H*.5, 60, rgb('#D8CFB8')); moonmark(d, W*.375, H*.5, 80, rgb('#E0CE8C'), rgb('#4C6E8C')); flower(d, W*.625, H*.5, 80, rgb('#D8CFB8'), rgb('#8E4038')); cloudmark(d, W*.875, H*.52, 60, rgb('#D8CFB8'), 14); return ar(i.resize((w, h), Image.LANCZOS))*(.8+.3*noise(w, h, 12, 6, seed=361)[..., None])
def crack(w=128, h=256): return np.dstack([np.ones((h, w, 3))*srgb('#101018'), ss(noise(w, h, 5, 8, seed=371), .5, .75)])

def paint():
    A = np.zeros((NH, N, 4)); A[..., :3] = .3; A[..., 3] = 1
    def put(name, a): x0, y0, x1, y1 = R[name]; assert a.shape[:2] == (y1-y0, x1-x0), (name, a.shape); A[y0:y1, x0:x1, :a.shape[2]] = np.clip(a, 0, 1); A[y0:y1, x0:x1, 3] = np.clip(a[..., 3], 0, 1) if a.shape[2] == 4 else 1
    for k, f in dict(papG=papG, papR=papR, papB=papB, papP=papP, books=books, panel=panel, wood=wood, runner=runner, frieze=frieze, keys=keys, lattice=lattice, boards=boards, checker=checker, delft=delft, stone=stone, flag=flag, plaster=plaster, brick=brick, roof=roof, rug=rug, bark=bark, twigs=twigs, web=web, halo=halo, puff=puff, shaft=shaft, lady=person, face=face, pane=pane, patch=patch, clock=clock, eye=eye, doll=doll, door=doorleaf, sign=sign, jar=jar, ivy=leaves, cloth=cloth, lacquer=lacquer, gold=gold, chest=chest, quilt=quilt, table=tabletop, round=round_, paper=paperlamp, toys=toys, crack=crack).items(): put(k, f())
    put('jade', roof(cols=('#1F4A44', '#28605A', '#347468', '#4A8E7C'), seed=145)); put('empty', person(there=False)); [put(f'pic{k+1}', picture(k)) for k in range(3)]
    x0, y0, _, y1 = R['flat']
    for k, c in FLAT.items(): i = FX[k]; A[y0:y1, x0+i*64:x0+i*64+64, :3] = srgb(c)
    m = A[..., 3:4]; dark = np.array(srgb('#2A2A33')); see = m < .02; A[..., :3] = np.where(see, dark, A[..., :3]); return A                             # what is empty is dark, so no light edge comes along
if __name__ == '__main__':
    import sys, os; A = paint(); os.makedirs(os.path.dirname(sys.argv[1]) or '.', exist_ok=True); q = A[..., :3]*A[..., 3:4]+np.array([.35, .2, .4])*(1-A[..., 3:4]); im(q).resize((1024, NH//2), Image.LANCZOS).save(sys.argv[1])
