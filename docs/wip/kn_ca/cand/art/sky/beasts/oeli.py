"""ECHO ISLES - Oeli, the round owl with folding fans for wings, and Waaieroel, whose fans carry the moon in all its shapes.
Made from nothing: how that works is on top of _raw.py, the bones on top of kit.py. The fans are made OPEN; every fan has three bones on its
pin (wl2 wl3 wl4), one behind the other, and each point goes with them by its angle: so it closes and opens like a real fan. How far it is
closed at rest: `fold` in web/sky/echo/beasts/oeli.js, the numbers come from   P oeli.py fold"""
import sys
import kit
from _raw import make, noise, np, part, raw, smooth, unit
D = np.pi/180; WARD = {}                                                      # WARD: (pin, lowest rib, highest rib) of the fans of a form
def colours(b, skin, deep, light):
    b.skin('skin', skin, deep=deep, light=light, brush=.20, grain=34, shade=.62, edge=.5); b.skin('fan', '#2A2454', deep='#17132E', light='#8E7CC8', brush=.10, grain=22, shade=.30, edge=.35); b.skin('rib', '#33262A', deep='#1A1216', light='#6E5442', brush=.10, shade=.4, edge=.25)
    b.skin('gold', '#D6A03A', deep='#8A5420', light='#FFF0A6', brush=.08, shade=.55, edge=.9); b.skin('beak', '#E3A53C', deep='#9A5E22', light='#FFE6A0', brush=.06, shade=.4, edge=.8); b.skin('foot', '#BE8A38', deep='#6E4420', light='#F4D080', brush=.12, shade=.55)
def leaf(b, name, f, nu, nv, thick):
    """A thin thing of two skins that meet at the edge, no rim: a rim that thin would take a third of the picture."""
    U, W = np.meshgrid(np.linspace(0, 1, nu+1), np.linspace(0, 1, nv+1), indexing='ij'); P = np.array([[f(u, v) for v in W[0]] for u in U[:, 0]], float); n = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); e = np.minimum(1, 6*np.minimum(np.minimum(U, 1-U), np.minimum(W, 1-W)))[..., None]*thick*.5
    I = np.arange(U.size).reshape(nu+1, nv+1); a, b_, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); F = np.r_[np.c_[a, b_, c], np.c_[a, c, d]]; Q = np.c_[U.ravel(), W.ravel()]
    b.piece(name, (P+n*e).reshape(-1, 3), F, Q, 'fan', turn=False); b.piece(name, (P-n*e).reshape(-1, 3), F[:, ::-1], Q, 'fan', turn=False)
def fan(b, name, pin, R, a0, a1, n, back, r0=.10, rib=.0050, cup=.10, pleat=.010, turn=0, knob=.02, both=True, nv=4):
    """A folding fan in the plane of x and y, bulging a little to the front; ribs, pleats, a pin."""
    c, s = np.cos(turn*D), np.sin(turn*D)
    for m, side in ((1, 'l'), (-1, 'r')) if both else ((1, 'l'),):
        def at(a, r, z=0): t = (a-a0)/(a1-a0)*2-1; x, y = np.cos(a*D)*r, np.sin(a*D)*r; z = z-cup*(t*t*.5+.5)*(r/R)**2*R+cup*.2*R*(r/R); return np.array([(pin[0]+x*c+z*s)*m, pin[1]+y, pin[2]-x*s+z*c])
        def f(u, v): r = R*(r0+(1-r0)*v); k = abs((u*n) % 1*2-1) if u < 1 else 1; return at(a0+(a1-a0)*u, r*(1-.012*(1-k)*v), (k-.5)*pleat*(.2+.8*v))
        leaf(b, f'{name}_{side}', f, 2*n, nv, .005)
        for i in range(n+1):
            a = a0+(a1-a0)*i/n; g = i in (0, n); r = rib*(1.75 if g else 1); b.tube(f'{name}_rib_{side}', [at(a, R*.02, pleat*.3), at(a, R*.52, pleat*.5), at(a, R*(1.045 if g else 1.025), pleat*.5)], [r*(.9 if g else .45), r, r*.9], 'rib', 5, 1, uv=.45, fine=not g)
        if knob: b.lathe(f'{name}_pin_{side}', [(0, -knob*.7), (knob*.8, -knob*.6), (knob, 0), (knob*.7, knob*.55), (0, knob*.75)], 'gold', at(a0, 0, .004), (0, 0, 1), n=12, more=1)
def dawn(b, name, n, steps, gold=.955):
    """From the night at the pin to the morning at the edge."""
    on = [f'{name}_l', f'{name}_r']; w = lambda p, q: q[:, 1]+(noise(p, 13)-.5)*.13+(noise(p, 34)-.5)*.05
    for a, b_, col in steps: b.patch(lambda p, n_, q, a=a, b_=b_: smooth(w(p, q), a, b_), col, on=on)
    b.patch(lambda p, n_, q: smooth(np.abs(np.sin(q[:, 0]*n*np.pi)), .86, .99)*.5, '#1C1636', on=on, much=.35)
    b.patch(lambda p, n_, q: 1-smooth(np.abs((q[:, 0]*n+.5) % 1-.5)/n, .10/n, .17/n), '#33262C', on=on, much=.85)
    b.patch(lambda p, n_, q: smooth(q[:, 1], gold, gold+.012), '#D9A640', on=on)
def moon(x, y, r, f, k):
    """How much of a moon is at each point; f = 0 new .. 1 full, k = the side that is lit."""
    X = x/r*k; Y = y/r; lit = X-(1-2*f)*np.sqrt(np.clip(1-Y*Y, 0, 1)); return (1-smooth(np.hypot(X, Y), .92, 1.08))*smooth(lit, -.08, .08)
def heart(p, x, y, w, h, low): X = np.abs(p[:, 0]); a = np.hypot((X-x)/w, (p[:, 1]-y)/h); c = np.hypot(X/(x+w*.86), (p[:, 1]-y+low*.35)/(low)); return np.minimum(a, c)
def beak(b, at, r, long):
    x, y, z = at; b.lathe('beak', [(0, -r*.8), (r*.8, -r*.55), (r, 0), (r*.72, long*.5), (r*.26, long*.88), (0, long)], 'beak', at, (0, -.86, .50), n=12, more=2, wave=lambda w, t: 1-.22*np.abs(np.sin(w*2*np.pi))); b.lathe('under', [(0, -r*.5), (r*.62, -r*.2), (r*.55, long*.25), (0, long*.58)], 'beak', (x, y-r*.55, z-r*.35), (0, -.93, .36), n=10, more=1)
def feathers(b, rows, z, width, colour, much=.55):
    """Small bows: the edges of feathers on the breast. rows: (y, half width, how many)."""
    for y, w, n in rows:
        for x in np.linspace(-w, w, n): b.line([(x-w/n*.55, y+.012, z), (x-w/n*.28, y-.004, z), (x, y-.012, z), (x+w/n*.28, y-.004, z), (x+w/n*.55, y+.012, z)], width, colour, much)
# ---------------------------------------------------------------- young
def young(b):
    colours(b, '#50446F', '#272040', '#8A7CB2'); b.skin('cream', '#F5E6CB', deep='#C09A8C', light='#FFFBEA', brush=.09, grain=30, shade=.45, edge=.3)
    b.ball((0, .295, -.005), (.252, .262, .240), 'skin', .06); b.ball((0, .565, .010), (.254, .232, .232), 'skin', .09); b.ball((0, .255, .035), (.205, .19, .222), 'skin', .06)
    b.ball((.098, .585, .150), (.128, .132, .100), 'skin', .05, both=True); b.limb([(.02, .785, .03), (.012, .815, .0), (-.01, .826, -.035)], [.030, .020, .008], 'skin', .03)
    b.eye((.112, .580, .197), .079, (.30, .02, 1), iris='#FFC63A', white='#54300F', pupil='#1E120E', ring='#7A4A12', size=.93, dot=.60); beak(b, (0, .548, .262), .026, .066)
    face = lambda p, n, q: (1-smooth(heart(p, .104, .592, .128, .138, .132)+(noise(p, 40)-.5)*.05, .97, 1.03))*(p[:, 2] > .05); b.patch(face, '#F5E6CB', on='flesh'); b.patch(lambda p, n, q: smooth(heart(p, .104, .592, .128, .138, .132), .74, 1.0)*face(p, n, q), '#E9CDB0', on='flesh', much=.55)
    b.patch(lambda p, n, q: (1-smooth(np.hypot((np.abs(p[:, 0])-.175)/.040, (p[:, 1]-.500)/.030), .3, 1.2))*(p[:, 2] > .05), '#F0A088', on='flesh', much=.65)
    bib = lambda p, n, q: (1-smooth(np.hypot(p[:, 0]/.182, (p[:, 1]-.235)/.158)+.022*np.sin(np.arctan2(p[:, 1]-.235, p[:, 0])*23)+(noise(p, 30)-.5)*.10, .95, 1.03))*(p[:, 2] > .04); b.patch(bib, '#F5E6CB', on='flesh'); feathers(b, [(.335, .085, 4), (.300, .115, 5), (.262, .130, 5), (.222, .125, 5), (.182, .105, 4)], .25, .0055, '#CDB094')
    b.spots('skin', 60, .014, '#3C3162', 3, lambda p, n: (p[:, 2] < .10) & (p[:, 1] > .10), much=.55); b.spots('skin', 34, .010, '#8272B2', 8, lambda p, n: (p[:, 2] < .14) & (p[:, 1] > .15), much=.5)
    b.limb([(.085, .115, .015), (.090, .070, .025), (.092, .040, .035)], [.050, .032, .026], 'skin>foot', .03, both=True); b.toes((.092, .030, .035), (.100, .022, .150), .0195, 'foot', n=3, fan=27, tip=1.2)
    b.limb([(.13, .435, .005), (.20, .465, .010), (.285, .510, .018)], [.075, .058, .036], 'skin', .04, both=True)
    fan(b, 'fan', PIN, .43, -80, 14, 11, 0); WARD['oeli_a'] = (PIN, -80, 14); dawn(b, 'fan', 11, ((.34, .52, '#3E3A86'), (.48, .62, '#6A4A9E'), (.60, .74, '#C86E9E'), (.72, .84, '#F0B79A'), (.82, .91, '#F6E6C2')))
    fan(b, 'crest', (.108, .765, .0), .165, 42, 104, 6, 0, rib=.0036, cup=.12, pleat=.008, turn=18, knob=.012, nv=3); dawn(b, 'crest', 6, ((.30, .60, '#43357E'), (.62, .95, '#6E50A6')), .90)
    tail(b, (0, .165, -.175), .225, 26, 5, (0, -.42, -.91))
def tail(b, at, R, half, n, way, moons=False):
    d = unit(np.array(way, float)); leaf(b, 'tail', lambda u, v: np.array(at)+R*(.06+.94*v)*(1-.10*(2*u-1)**2-.03*abs(np.sin(u*n*np.pi)))*(d*np.cos((2*u-1)*half*D)+np.array([1, 0, 0])*np.sin((2*u-1)*half*D))+np.array([0, .030*(1-(2*u-1)**2)*(R/.2), 0])*(.3+.7*v), 2*n, 4, .012)
    b.patch(lambda p, n_, q: smooth(q[:, 1], .55, 1.0), '#5B3F92', on='tail', much=.75); b.patch(lambda p, n_, q: 1-smooth(np.abs((q[:, 0]*n+.5) % 1-.5), .05, .10), '#15102A', on='tail', much=.8)
    if moons: b.patch(lambda p, n_, q: (1-smooth(np.abs(q[:, 1]-.62+.05*np.cos((q[:, 0]*n % 1-.5)*np.pi)), .012, .022)), '#A878C8', on='tail', much=.7); b.patch(lambda p, n_, q: smooth(q[:, 1], .965, .98), '#C8983E', on='tail')
PIN = np.array([.312, .522, .022]); PINB = np.array([.262, .628, .012])
# ---------------------------------------------------------------- grown
def grown(b):
    colours(b, '#2F2A4A', '#141126', '#746AA6'); b.skin('cream', '#EFE2CC', brush=.09)
    b.limb([(0, .215, -.055), (0, .33, -.025), (0, .46, .005), (0, .555, .020)], [.118, .158, .166, .135], 'skin', .06); b.ball((0, .672, .030), (.152, .136, .142), 'skin', .07); b.limb([(0, .22, -.09), (0, .17, -.20)], [.10, .05], 'skin', .06, flat=.7)
    b.ball((.058, .672, .108), (.074, .078, .064), 'skin', .035, both=True); b.limb([(.010, .702, .182), (.060, .745, .160), (.112, .785, .092)], [.013, .019, .017], 'skin', .018, both=True)
    b.eye((.067, .675, .146), .0465, (.30, .0, 1), iris='#FFC63A', white='#54300F', pupil='#1E120E', ring='#7A4A12', size=.93, dot=.54); beak(b, (0, .660, .178), .019, .056)
    face = lambda p, n, q: (1-smooth(heart(p, .058, .676, .080, .080, .108)+(noise(p, 60)-.5)*.05, .96, 1.03))*(p[:, 2] > .07)*(p[:, 1] < .712+.55*np.abs(p[:, 0])); b.patch(face, '#C9CBDA', on='flesh'); b.patch(lambda p, n, q: smooth(heart(p, .058, .676, .080, .080, .108), .62, 1.0)*face(p, n, q), '#9A9CB8', on='flesh', much=.7)
    b.patch(lambda p, n, q: (1-smooth(np.abs(noise(p*[1, 1, 1], np.array([70., 26, 40]))-.5), .02, .07))*face(p, n, q), '#EEF0F6', on='flesh', much=.4)
    cx, cy = p0 = (0, .772); b.patch(lambda p, n, q: (1-smooth(np.hypot(p[:, 0]-cx, p[:, 1]-cy), .0235, .0265))*smooth(np.hypot(p[:, 0]-cx-.010, p[:, 1]-cy-.011), .0185, .0215)*(p[:, 2] > .05), '#F2C24E', on='flesh')
    vee = lambda p: np.abs(p[:, 0])-(.018+.150*np.clip((p[:, 1]-.255)/.30, 0, 1)**.8)*(1-.55*smooth(p[:, 1], .545, .625))
    chest = lambda p, n, q: (1-smooth(vee(p)+.006*np.sin(p[:, 1]*120)+(noise(p, 40)-.5)*.02, -.006, .006))*(p[:, 2] > .04)*smooth(p[:, 1], .245, .26)*(1-smooth(p[:, 1]+.35*np.abs(p[:, 0]), .600, .615)); b.patch(chest, '#F0E3CC', on='flesh')
    feathers(b, [(.560, .095, 5), (.525, .120, 6), (.488, .120, 6), (.450, .108, 5), (.412, .090, 5), (.374, .070, 4), (.336, .046, 3)], .20, .0048, '#C6AA94'); PH = [(.553, .22), (.519, .45), (.483, 1), (.449, .45), (.418, .22)]
    for i, (y, f) in enumerate(PH): b.patch(lambda p, n, q, y=y, f=f, i=i: moon(p[:, 0], p[:, 1]-y, .0165, 1, 1)*(p[:, 2] > .05), '#CDB8A0', on='flesh', much=.8); b.patch(lambda p, n, q, y=y, f=f, i=i: moon(p[:, 0], p[:, 1]-y, .0152, f, 1 if i < 2 else -1)*(p[:, 2] > .05), '#A87A2E', on='flesh')
    b.spots('skin', 90, .013, '#221D40', 3, lambda p, n: (p[:, 2] < .10) & (p[:, 1] > .12), much=.55); b.spots('skin', 60, .009, '#5F5592', 8, lambda p, n: (p[:, 2] < .14) & (p[:, 1] > .12), much=.55)
    b.limb([(.072, .235, .0), (.078, .15, .015), (.080, .105, .018)], [.082, .058, .034], 'skin', .035, both=True); b.limb([(.080, .125, .018), (.082, .070, .022), (.084, .034, .030)], [.022, .0165, .018], 'foot', .012, both=True); b.toes((.084, .026, .030), (.092, .018, .125), .0145, 'foot', n=3, fan=27, tip=1.05); b.limb([(.084, .026, .025), (.080, .016, -.028)], [.014, .013], 'foot', .01, both=True, flat=.85)
    b.skin('claw', '#2A2026', shade=.3)
    for m in (1, -1):
        for a in (-27, 0, 27): w = np.array([np.sin((a+5)*D), 0, np.cos((a+5)*D)])*(.105 if a else .118)+[.084, 0, .030]; b.tube('claw', [(w*[m, 1, 1])+[0, .021, 0], ((w+[np.sin(a*D)*.022, 0, np.cos(a*D)*.024])*[m, 1, 1])+[0, .004, 0]], [.0095, .002], 'claw', 5, 1, fine=True)
    b.limb([(.085, .530, .0), (.165, .565, .005), (.245, .616, .010)], [.070, .052, .030], 'skin', .04, both=True)
    fan(b, 'fan', PINB, .52, -80, 24, 13, 0, rib=.0048, cup=.10, pleat=.010, knob=.018, nv=5); WARD['oeli_b'] = (PINB, -80, 24); dawn(b, 'fan', 13, ((.44, .60, '#3B2F78'), (.60, .72, '#6A4498'), (.71, .82, '#C2699C'), (.80, .89, '#EDAF96'), (.87, .94, '#F4E2BE')), .962)
    on = ['fan_l', 'fan_r']; k = 11
    def moons(p, n, q): i = np.clip(np.floor(q[:, 0]*13)-1, 0, k-1); c = (i+1.5)/13; f = 1-np.abs(i-(k-1)/2)/((k-1)/2)*.86; r = .52*(.10+.90*q[:, 1]); return moon((q[:, 0]-c)*104*D*r, r-.52*(.545+.05*np.cos((i-5)*.5)), .0155, f, np.where(i < 5.5, 1, -1))
    b.patch(moons, '#F4D27A', on=on)
    R = np.random.default_rng(4); st = np.c_[R.random(70), .16+.56*R.random(70), .0014+.0022*R.random(70)]
    def stars(p, n, q): r = .52*(.1+.9*q[:, 1]); o = np.zeros(len(p)); [np.maximum(o, 1-smooth(np.hypot((q[:, 0]-u)*104*D*r, r-.52*(.1+.9*v))/s, .6, 1.4), out=o) for u, v, s in st]; return o
    b.patch(stars, '#FFF3CE', on=on, much=.9)
    for m, s in ((1, 'l'), (-1, 'r')):
        a, e = np.array([.070, .765, .050]), np.array([.190, .975, -.045]); d = e-a; w = unit(np.cross(d, [.25, .1, 1])); nn = unit(np.cross(w, d)); f = lambda u, v: (a+d*v+w*(u*2-1)*.036*np.sin(np.pi*min(1, .10+.90*v)**1.25)**.8+nn*(.020*np.sin(v*np.pi)-.010*abs(u*2-1)))*[m, 1, 1]; leaf(b, f'tuft_{s}', f, 6, 6, .010)
    tu = ['tuft_l', 'tuft_r']; b.patch(lambda p, n, q: smooth(q[:, 1], .3, .9), '#6A4A9E', on=tu, much=.8); b.patch(lambda p, n, q: 1-smooth(np.abs(q[:, 0]-.5), .03, .07), '#D9A640', on=tu, much=.9); b.patch(lambda p, n, q: smooth(np.abs(q[:, 0]-.5), .40, .46), '#D9A640', on=tu); b.patch(lambda p, n, q: (1-smooth(np.abs((q[:, 1]*7-np.abs(q[:, 0]-.5)*2) % 1-.5), .04, .10)), '#17122E', on=tu, much=.6)
    tail(b, (0, .215, -.120), .43, 21, 7, (0, -.44, -.90), True)

# ---------------------------------------------------------------- the points of a fan go with its three bones
_weights = kit.weights
def weights(sh, B, *a, **k):
    J, w, W = _weights(sh, B, *a, **k)
    if sh.name not in WARD: return J, w, W
    by = {b[0]: i for i, b in enumerate(B)}; pin, a0, a1 = WARD[sh.name]
    for s in 'lr':
        m = part(sh.name, f'fan_{s}', f'fan_rib_{s}', f'fan_pin_{s}')(sh.P, None) > 0; p = sh.P[m]; x = np.abs(p[:, 0])-pin[0]; y = p[:, 1]-pin[1]; r = np.hypot(x, y); t = np.clip((np.arctan2(y, x)/D-a0)/(a1-a0), 0, 1)*np.clip((r-.01)/.03, 0, 1); X = np.zeros((m.sum(), len(B))); X[:, by[f'w{s}2']] = np.clip(1-2*t, 0, 1); X[:, by[f'w{s}3']] = 1-np.abs(2*t-1); X[:, by[f'w{s}4']] = np.clip(2*t-1, 0, 1); W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
kit.weights = weights
SH = {'a': (np.array([.180, .455, .008]), PIN), 'b': (np.array([.115, .545, .003]), PINB)}
if 'fold' in sys.argv:
    from scipy.spatial.transform import Rotation as Ro
    def fold(f, way, back, out, low, close):
        """way: where the pin goes from the shoulder; back: degrees the fan turns to the back; out: how far its lower side stands out; low: the lowest rib comes up so much; close: each next bone."""
        s, p = SH[f]; a, c = unit(p-s), unit(np.array(way, float)); A = Ro.align_vectors([c], [a])[0]; Q = Ro.from_euler('z', out, degrees=True)*Ro.from_euler('y', back, degrees=True)*Ro.from_euler('z', low, degrees=True); e = lambda r: [round(float(x), 1) for x in (lambda y, x, z: (x, y, z))(*r.as_euler('YXZ', degrees=True))]; print(f, 'pin at', np.round(s+c*np.linalg.norm(p-s), 3), 'fold:', [e(A), e(A.inv()*Q), [0, 0, -close], [0, 0, -close]])
    fold('a', (.50, -.22, .84), 98, 5, 21, 22); fold('b', (.36, -.10, .93), 97, 2, 15, 31); sys.exit()
raw('oeli_a', young); raw('oeli_b', grown); shine = lambda f: (lambda p, c: .8*part(f, 'fan_pin_l', 'fan_pin_r', 'beak', 'under')(p, c)+.18*part(f, 'fan_l', 'fan_r')(p, c)); gleam = lambda f: (lambda p, c: part(f, 'fan_l', 'fan_r')(p, c)*np.clip((c[:, 0]-.62)*2.4, 0, 1)*np.clip((c[:, 0]-c[:, 2])*4, 0, 1)*.8)
make('oeli',
  a=dict(tall=.56, mid=0, lid='#7A6C9C', near=6000, quality=78, eye=(0, 0, 0), lift=0, light=1, vivid=1, shine=shine('oeli_a'), glow=gleam('oeli_a'), fat={'head': 1.25}, stiff={'ear_l': part('oeli_a', 'crest_l', 'crest_rib_l', 'crest_pin_l'), 'ear_r': part('oeli_a', 'crest_r', 'crest_rib_r', 'crest_pin_r'), 'tail1': part('oeli_a', 'tail'), 'head': part('oeli_a', 'beak'), 'jaw': part('oeli_a', 'under')}, bones='''
    hips  -      0 .22 -.02
    chest hips   0 .33 .0
    neck  chest  0 .43 .0
    head  neck   0 .50 .0      > 0 .60 .16
    jaw   head   0 .535 .225   > 0 .50 .27
    ear_l head   .108 .765 .0  > .135 .91 -.01
    tail1 hips   0 .165 -.17   > 0 .08 -.37
    wl1 chest .180 .455 .008
    wl2 wl1   .312 .522 .022   > .39 .10 .0
    wl3 wl2   .312 .522 .022   > .66 .30 .0
    wl4 wl3   .312 .522 .022   > .73 .62 .0
    hl1 hips  .085 .125 .010
    hl2 hl1   .089 .078 .022
    hl3 hl2   .092 .038 .034   > .100 .015 .14'''),
  b=dict(tall=1.42, mid=-.02, lid='#625C86', near=6900, quality=72, eye=(0, 0, 0), lift=0, light=1, vivid=1, shine=shine('oeli_b'), glow=gleam('oeli_b'), fat={'head': 1.2}, stiff={'ear_l': part('oeli_b', 'tuft_l'), 'ear_r': part('oeli_b', 'tuft_r'), 'head': part('oeli_b', 'beak'), 'jaw': part('oeli_b', 'under'), 'hl3': lambda p, c: (p[:, 1] < .034) & (p[:, 0] > 0) & (p[:, 2] > -.06), 'hr3': lambda p, c: (p[:, 1] < .034) & (p[:, 0] < 0) & (p[:, 2] > -.06)}, bones='''
    hips  -      0 .25 -.04
    chest hips   0 .40 .0
    neck  chest  0 .54 .015
    head  neck   0 .61 .025    > 0 .69 .13
    jaw   head   0 .65 .15     > 0 .61 .20
    ear_l head   .070 .765 .05 > .19 .97 -.045
    tail1 hips   0 .21 -.13
    tail2 tail1  0 .14 -.28    > 0 .03 -.50
    wl1 chest .115 .545 .003
    wl2 wl1   .262 .628 .012   > .35 .12 .0
    wl3 wl2   .262 .628 .012   > .69 .37 .0
    wl4 wl3   .262 .628 .012   > .73 .83 .0
    hl1 hips  .074 .21 .005
    hl2 hl1   .080 .115 .018
    hl3 hl2   .084 .036 .030   > .092 .012 .12'''))
