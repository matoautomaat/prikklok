"""ECHO ISLES - the Sleet Crane: legs like reeds, a long neck in an S, wings of long ice blades that shut along its back and stand out like
two broken windows when it opens them; and Rimelet, its fluffy chick on legs that are much too long.
Made from nothing: how that works is on top of _raw.py, the bones on top of kit.py. As with oeli.py the wings are made OPEN: every blade
goes with three bones on one pin (wl2 wl3 wl4) by its angle. How far they are shut at rest: `fold` in web/sky/echo/beasts/sleet.js; those
numbers come from   P sleet.py fold"""
import sys
import kit
from _raw import make, noise, np, part, raw, smooth, unit
D = np.pi/180; WARD = {}                                                      # WARD: (pin, lowest blade, highest blade)
def colours(b, down, deep, light, neck):
    b.skin('down', down, deep=deep, light=light, brush=.12, grain=30, shade=.62, edge=.45); b.skin('neck', neck, deep='#141C2E', light='#6F86A6', brush=.14, grain=30, shade=.5, edge=.4)
    b.skin('ice', '#79C6E6', deep='#235A94', light='#E4FAFF', brush=.05, grain=20, shade=.35, edge=.9); b.skin('leg', '#3E5670', deep='#1C2A3E', light='#8FA9C2', brush=.14, shade=.5, edge=.6)
    b.skin('bill', '#E0B476', deep='#7E4E2C', light='#FFF0C8', brush=.06, shade=.4, edge=.8); b.skin('crown', '#E8703A', deep='#9A3420', light='#FFC08A', brush=.14, grain=40, shade=.4, edge=.6)
def blade(b, name, a, d, side, long, wide, thick, bend=0):
    """One long blade of ice: a ridge in the middle, a slanting point."""
    a, d, side = np.array(a, float), unit(np.array(d, float)), np.array(side, float); side = unit(side-d*(side @ d)); up = np.cross(d, side); P = []; U = np.linspace(0, 1, 6)
    for t in U:
        w = wide*(.42+.58*np.sin(min(1, t*1.5+.12)*np.pi/2))*(1 if t < .80 else max(.03, 1-(t-.80)/.20)); c = a+d*long*t+up*bend*long*t*t-side*wide*.30*max(0, t-.70)/.3; P += [c-side*w*.5, c+up*thick*.5*(1-.7*t), c+side*w*.5, c-up*thick*.5*(1-.7*t)]
    F, Q = [], [(k/4, t) for t in U for k in range(4)]
    for j in range(5):
        for k in range(4): x, y = j*4+k, j*4+(k+1) % 4; F += [[x, y, x+4], [y, y+4, x+4]]
    F += [[0, 2, 1], [0, 3, 2], [20, 21, 22], [20, 22, 23]]; b.piece(name, P, F, Q, 'ice', fine=True)
def wing(b, pin, a0, a1, n, low, high, wide, thick):
    """n blades from the pin, the highest is the longest; short ones cover where they begin."""
    for m, s in ((1, 'l'), (-1, 'r')):
        for row, (k, far, w) in enumerate(((n, 1, 1), (n-1, .46, 1.05))):
            for i in range(k):
                t = (i+.5*row)/(n-1); a = (a0+(a1-a0)*t)*D; l = (low+(high-low)*t**1.25)*far; z = .010*(i % 2)+.016*row
                blade(b, f'blade_{s}', [(pin[0]+np.cos(a)*.012)*m, pin[1]+np.sin(a)*.012, pin[2]+z], [np.cos(a)*m, np.sin(a), -.10], [-np.sin(a)*m, np.cos(a), 0], l, wide*w*(1-.25*t), thick, -.05)
def ice(b, on, tips='#22509A'):
    b.patch(lambda p, n, q: smooth(q[:, 1]+(noise(p, 20)-.5)*.16, .58, .92), tips, on=on, much=.85); b.patch(lambda p, n, q: smooth(noise(p, np.array([60., 60, 60])), .60, .74), '#EAFBFF', on=on, much=.5); b.patch(lambda p, n, q: 1-smooth(q[:, 1], .0, .12), '#EEF9FF', on=on, much=.6)
def leg(b, hip, knee, foot, r, toe):
    b.limb([hip, np.array(hip)*.35+np.array(knee)*.65, knee], [r*2.6, r*1.25, r*.95], 'down>leg', .03, both=True, n=6); b.ball(knee, r*1.35, 'leg', .01, both=True); b.limb([knee, foot], [r*.9, r*.85], 'leg', .008, both=True, n=8)
    b.toes(foot, (foot[0]+.012, .012, foot[2]+toe), r*.78, 'leg', n=3, fan=34, tip=1.0); b.limb([foot, (foot[0], .012, foot[2]-toe*.42)], [r*.8, r*.6], 'leg', .006, both=True)
PIN, PINB = np.array([.215, .575, .0]), np.array([.215, .690, .0])
# ---------------------------------------------------------------- young: a ball of down on stilts
def young(b):
    colours(b, '#D4E3F2', '#7C95BC', '#FFFFFF', '#54688A')
    b.ball((0, .475, -.02), (.170, .165, .205), 'down', .06); b.limb([(0, .55, .10), (0, .65, .135), (0, .74, .125)], [.090, .068, .070], 'down', .05); b.ball((0, .795, .135), (.112, .108, .116), 'down', .05)
    b.eye((.066, .810, .192), .040, (.75, .05, 1), iris='#F2A03A', white='#3A2A2A', pupil='#160F14', ring='#26344C', size=.93, dot=.62)
    b.lathe('bill', [(0, -.03), (.030, -.02), (.026, .035), (.012, .100), (0, .128)], 'bill', (0, .780, .232), (0, -.20, 1), n=10, more=2); b.lathe('under', [(0, -.02), (.020, -.01), (.016, .035), (0, .090)], 'bill', (0, .762, .226), (0, -.26, 1), n=8, more=2)
    leg(b, (.068, .40, -.02), (.070, .205, -.045), (.072, .030, -.005), .0165, .100); b.limb([(.13, .52, .02), (.19, .555, .005), (.215, .575, .0)], [.055, .036, .020], 'down', .04, both=True)
    wing(b, PIN, -78, 20, 5, .15, .26, .064, .014); WARD['sleet_a'] = (PIN, -78, 20); ice(b, ['blade_l', 'blade_r'])
    b.patch(lambda p, n, q: smooth(p[:, 1]+(noise(p, 22)-.5)*.05, .865, .885)*(1-smooth(np.abs(p[:, 0]), .045, .065)), '#E8703A', on='flesh'); b.patch(lambda p, n, q: smooth(noise(p, np.array([26., 60, 26])), .56, .72)*(p[:, 1] > .34), '#A9BBD2', on='flesh', much=.55)
    for i, (x, l, t) in enumerate(((0, .085, -.45), (.022, .065, -.60), (-.022, .065, -.60))): blade(b, 'crest', (x, .885, .115), (x*6, 1, t), (1, 0, 0), l, .022, .012)
    for i, x in enumerate((-.5, 0, .5)): blade(b, 'tail', (x*.05, .47, -.19), (x*.7, -.25, -1), (1, 0, 0), .10, .05, .014)
    ice(b, ['crest', 'tail'])
# ---------------------------------------------------------------- grown
def grown(b):
    colours(b, '#DDE9F6', '#7690B8', '#FFFFFF', '#2C3B57')
    b.limb([(0, .555, -.170), (0, .580, -.060), (0, .625, .060)], [.082, .118, .096], 'down', .06); b.ball((0, .610, .02), (.105, .112, .130), 'down', .06)
    b.limb([(0, .650, .095), (0, .720, .165), (0, .800, .165), (0, .880, .118), (0, .955, .112), (0, 1.005, .145)], [.070, .046, .036, .031, .031, .036], 'neck', .035, n=7)
    b.ball((0, 1.015, .162), (.044, .042, .062), 'neck', .03); b.ball((.026, 1.005, .172), (.026, .026, .034), 'down', .02, both=True); b.eye((.036, 1.018, .186), .0170, (1, .04, .75), iris='#FFB43A', white='#2A1E22', pupil='#120C10', ring='#101828', size=.93, dot=.50)
    b.lathe('bill', [(0, -.03), (.022, -.02), (.0185, .06), (.010, .180), (0, .265)], 'bill', (0, 1.008, .212), (0, -.17, 1), n=10, more=2, wave=lambda w, t: 1-.12*np.abs(np.sin(w*2*np.pi))); b.lathe('under', [(0, -.02), (.0155, -.01), (.012, .06), (.006, .150), (0, .215)], 'bill', (0, .995, .208), (0, -.20, 1), n=8, more=2)
    b.patch(lambda p, n, q: smooth(p[:, 1]+(noise(p, 40)-.5)*.02, 1.030, 1.038)*(p[:, 2] < .215)*(p[:, 2] > .095), '#E8703A', on='flesh'); b.patch(lambda p, n, q: smooth(p[:, 1], .70, .78)*(1-smooth(np.abs(p[:, 0]), .008, .020))*(p[:, 2] < .14)*(p[:, 1] < .99), '#C9DCEB', on='flesh', much=.75)
    b.limb([(0, .690, .155), (0, .625, .165), (0, .555, .150)], [.040, .030, .008], 'down', .03); b.spots('down', 70, .012, '#A9BBD4', 3, lambda p, n: p[:, 1] > .48, much=.5)
    leg(b, (.058, .535, -.030), (.062, .290, -.075), (.066, .030, -.010), .0140, .130); b.limb([(.075, .640, .030), (.150, .672, .012), (.215, .690, .0)], [.056, .034, .019], 'down', .035, both=True)
    wing(b, PINB, -84, 34, 9, .30, .66, .088, .016); WARD['sleet_b'] = (PINB, -84, 34); ice(b, ['blade_l', 'blade_r'])
    for i, (x, l, t) in enumerate(((0, .200, -.75), (.4, .165, -1.05), (-.4, .165, -1.05), (.75, .120, -1.45), (-.75, .120, -1.45))): blade(b, 'crest', (x*.030, 1.040, .125), (x*.55, 1, t), (1, 0, 0), l, .026, .013, -.06)
    for x in (-1, -.5, 0, .5, 1): blade(b, 'tail', (x*.040, .560, -.215), (x*.42, -.62, -1), (1, 0, 0), .30-.05*abs(x), .062, .016, -.10)
    ice(b, ['crest', 'tail'])
# ---------------------------------------------------------------- the blades go with the three bones on the pin
_weights = kit.weights
def weights(sh, B, *a, **k):
    J, w, W = _weights(sh, B, *a, **k)
    if sh.name not in WARD: return J, w, W
    by = {b[0]: i for i, b in enumerate(B)}; pin, a0, a1 = WARD[sh.name]
    for s in 'lr':
        m = part(sh.name, f'blade_{s}')(sh.P, None) > 0; p = sh.P[m]; x = np.abs(p[:, 0])-pin[0]; y = p[:, 1]-pin[1]; t = np.clip((np.arctan2(y, x)/D-a0)/(a1-a0), 0, 1); t = np.round(t*8)/8; X = np.zeros((m.sum(), len(B))); X[:, by[f'w{s}2']] = np.clip(1-2*t, 0, 1); X[:, by[f'w{s}3']] = 1-np.abs(2*t-1); X[:, by[f'w{s}4']] = np.clip(2*t-1, 0, 1); W[m] = X
    J = np.argsort(-W, 1)[:, :3]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= w.sum(1, keepdims=True); J[w == 0] = 0; return J, w, W
kit.weights = weights
SH = {'a': (np.array([.130, .520, .020]), PIN), 'b': (np.array([.075, .640, .030]), PINB)}
if 'fold' in sys.argv:
    from scipy.spatial.transform import Rotation as Ro
    def fold(f, way, back, out, low, close):
        """As in oeli.py. way: where the pin goes from the shoulder; back: degrees the wing turns to the back; out: how far it stands out; low: the lowest blade comes up so much; close: each next bone."""
        s, p = SH[f]; a, c = unit(p-s), unit(np.array(way, float)); A = Ro.align_vectors([c], [a])[0]; Q = Ro.from_euler('z', out, degrees=True)*Ro.from_euler('y', back, degrees=True)*Ro.from_euler('z', low, degrees=True); e = lambda r: [round(float(x), 1) for x in (lambda y, x, z: (x, y, z))(*r.as_euler('YXZ', degrees=True))]; print(f, 'pin at', np.round(s+c*np.linalg.norm(p-s), 3), 'fold:', [e(A), e(A.inv()*Q), [0, 0, -close], [0, 0, -close]])
    fold('a', (.55, .10, .60), 94, 6, 42, 38); fold('b', (.34, .12, .60), 94, 5, 50, 47); sys.exit()
raw('sleet_a', young); raw('sleet_b', grown); S = lambda f, *n: part(f, *n); wings = ('blade_l', 'blade_r', 'crest', 'tail')
shine = lambda f: (lambda p, c: .75*S(f, *wings)(p, c)+.4*S(f, 'bill', 'under')(p, c)); gleam = lambda f: (lambda p, c: S(f, *wings)(p, c)*np.clip((c.min(1)-.62)*1.6, 0, 1)*.5)
stiff = lambda f: {'ear_l': S(f, 'crest'), 'tail1': S(f, 'tail'), 'head': S(f, 'bill'), 'jaw': S(f, 'under')}
make('sleet',
  a=dict(tall=.86, mid=-.01, lid='#B9C7DA', near=4300, quality=74, eye=(0, 0, 0), lift=0, light=1, vivid=1.05, shine=shine('sleet_a'), glow=gleam('sleet_a'), fat={'head': 1.2}, stiff=stiff('sleet_a'), bones='''
    hips  -      0 .455 -.050
    chest hips   0 .520 .050
    neck  chest  0 .600 .115
    head  neck   0 .725 .130   > 0 .860 .140
    jaw   head   0 .765 .215   > 0 .745 .300
    ear_l head   0 .885 .115   > 0 .965 .080
    tail1 hips   0 .47 -.185   > 0 .44 -.29
    wl1 chest .130 .520 .020
    wl2 wl1   .215 .575 .0     > .25 .42 .0
    wl3 wl2   .215 .575 .0     > .39 .48 .0
    wl4 wl3   .215 .575 .0     > .45 .66 .0
    hl1 hips  .068 .400 -.020
    hl2 hl1   .070 .205 -.045
    hl3 hl2   .072 .032 -.005  > .084 .012 .095'''),
  b=dict(tall=2.45, mid=-.02, lid='#3A4A66', near=6300, quality=72, eye=(0, 0, 0), lift=0, light=1, vivid=1.05, shine=shine('sleet_b'), glow=gleam('sleet_b'), stiff=stiff('sleet_b'), bones='''
    hips  -      0 .565 -.100
    chest hips   0 .615 .040
    neck  chest  0 .665 .115
    x_neck neck  0 .790 .166
    x_nape x_neck 0 .890 .115
    head  x_nape 0 .985 .130   > 0 1.02 .22
    jaw   head   0 .998 .200   > 0 .960 .420
    ear_l head   0 1.040 .125  > 0 1.170 .000
    tail1 hips   0 .560 -.215  > 0 .400 -.45
    wl1 chest .075 .640 .030
    wl2 wl1   .215 .690 .0     > .27 .39 .0
    wl3 wl2   .215 .690 .0     > .62 .50 .0
    wl4 wl3   .215 .690 .0     > .76 1.03 .0
    hl1 hips  .058 .535 -.030
    hl2 hl1   .062 .290 -.075
    hl3 hl2   .066 .032 -.010  > .078 .012 .120'''))
