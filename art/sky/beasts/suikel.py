"""ECHO ISLES - Suikel, a small porcupine whose quills are skewers of candied fruit, stuck in a bun of straw on his back, and Stekelzoet,
who carries the whole straw pole of the night-market seller. Made here from nothing (_raw.py), like kwaki.py."""
import _raw
from _raw import make, noise, np, part, raw, smooth, turned, unit
TAU = 2*np.pi; _few = _raw.fewer
def fewer(V, F, n):
    """Where two triangles fall onto each other when there are fewer, both go."""
    V, F = _few(V, F, n); _, i, c = np.unique(np.sort(F, 1), axis=0, return_inverse=True, return_counts=True); return V, F[c[i.ravel()] == 1]
_raw.fewer = fewer
def block(b, at, half, r, skin, melt=.03, turn=(0, 0, 0), both=False):
    """A soft box in the flesh."""
    at, h = np.array(at, float), np.array(half, float); M = turned(turn); big = np.abs(M) @ h
    def f(p): q = np.abs((p-at) @ M)-(h-r); return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r, np.zeros(len(p))
    b.mass(f, at-big, at+big, skin, melt, False, both)
def box(b, name, at, half, skin, turn=(0, 0, 0), bev=.006, taper=0, fine=False):
    M = turned(turn); h = np.array(half, float); V = []
    for y, i in ((-1, 1), (-1, 0), (1, 0), (1, 1)):
        for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            for c in ((0, 1), (1, 0)) if x*z > 0 else ((1, 0), (0, 1)): k = 1-taper*(y*.5+.5); V.append((x*(h[0]-bev*(i+c[0]))*k, y*(h[1]-bev*(1-i)), z*(h[2]-bev*(i+c[1]))))
    F = [f for j in range(3) for i in range(8) for a, c in [(j*8+i, j*8+(i+1) % 8)] for f in ([a, a+8, c], [c, a+8, c+8])]+[[0, i, i+1] for i in range(1, 7)]+[[24, 24+i+1, 24+i] for i in range(1, 7)]
    V = np.array(V); F = np.array(F); C = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); f = (V[F].mean(1)*C).sum(1) < 0; F[f] = F[f][:, ::-1]; b.piece(name, np.array(at)+V @ M.T, F, V[:, :2]/h[:2]*.5+.5, skin, fine=fine, turn=False)
# ---------------------------------------------------------------- fruit on a stick
FRUIT = {'haw': (1, 1), 'man': (.86, 1.06), 'grape': (1.16, .95)}                       # how long, how thick
def fruit(b, name, at, d, r, kind, n=10):
    """One candied fruit, a little pressed where its neighbours sit."""
    l, w = FRUIT[kind]; t = np.radians((0, 32, 64, 92, 120, 150, 180)); b.lathe(name, [(max(0, np.sin(a))*r*w, -np.cos(a)*r*l) for a in t], kind, at, d, n=n, more=1, soft=False)
def skewer(b, name, foot, d, stick, rs, kinds, r=.0125, drip=True, n=10):
    """A wooden stick with candied fruit; the last one wears a drop of hard sugar."""
    foot, d = np.array(foot, float), unit(np.array(d, float)); s = stick; b.lathe(name, [(r*.9, -.05), (r, 0), (r, stick+rs[0]*.4)], 'stick', foot, d, n=6, more=1, soft=False)
    for i, (q, k) in enumerate(zip(rs, kinds)): l = FRUIT[k][0]; s += q*l*.92; c = foot+d*s; fruit(b, name, c, d, q, k, n); s += q*l*.92
    e = foot+d*(s-rs[-1]*.30); g = unit(d+[0, -.25, 0]); b.lathe(name, [(0, -.006), (rs[-1]*.62, .0), (rs[-1]*.40, rs[-1]*.34), (rs[-1]*.12, rs[-1]*.72), (0, rs[-1]*.98)] if drip else [(r, 0), (r, .05), (0, .056)], 'sugar' if drip else 'stick', e, g, n=8, more=1, soft=drip)
def polar(az, el): a, e = np.radians(az), np.radians(el); return np.array([np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)])
def quill(b, name, at, d, l, r, curl=.1, fine=False, skin='quill'):
    """A banded quill, thick in the middle, a sharp pale point."""
    at, d = np.array(at, float), unit(np.array(d, float)); b.tube(name, [at-d*.02, at+d*l*.45+[0, curl*l*.10, 0], at+d*l+[0, curl*l*.45, 0]], [r*.8, r, r*.10], skin, n=5, more=2, fine=fine)
def colours(b, black, white):
    b.skin('black', black, deep='#171220', light='#8C8088', brush=.16, grain=26, shade=.62, edge=.6); b.skin('white', white, deep='#A9958E', light='#FFFFFF', brush=.08, grain=28, shade=.55); b.skin('muzzle', '#94806F', deep='#54434A', light='#D8C6B0', brush=.08, shade=.55); b.skin('dark', '#1E171B', deep='#0E0A12', light='#8A7C84', brush=.04, edge=.9)
    b.skin('inner', '#C98A80', deep='#7A4A52', light='#F0BCA8', brush=.05); b.skin('tooth', '#FFFDF2', deep='#DCC49C', light='#FFFFFF', brush=.02, shade=.4); b.skin('quill', '#F4EEE4', deep='#9A8A86', light='#FFFFFF', brush=.05, shade=.4)
    b.skin('straw', '#DDB768', deep='#8A5A28', light='#FFEAA8', brush=.10, grain=22, shade=.75, edge=.8); b.skin('rope', '#8A3B2C', deep='#4A1A1E', light='#D9785A', brush=.06, shade=.6, edge=.8); b.skin('stick', '#EAD3A0', deep='#A67C4C', light='#FFF4D0', brush=.05, shade=.5)
    b.skin('haw', '#D9332E', deep='#8A1426', light='#FF9A78', brush=.04, shade=.6, edge=.5); b.skin('man', '#F0912E', deep='#B04A1A', light='#FFD07A', brush=.04, shade=.55, edge=.5); b.skin('grape', '#9CC04B', deep='#4E7A2E', light='#E2F2A0', brush=.04, shade=.55, edge=.5); b.skin('sugar', '#F6C05A', deep='#C07A2A', light='#FFF0B8', brush=.03, shade=.4, edge=1)
def glaze(b, on):
    """The hard sugar: a pale spot where the light falls, a warm edge below, and a few freckles of the hawthorn."""
    sun = unit(np.array([.35, .75, .45])); fruit_ = lambda b, p: 1
    b.patch(lambda p, n, q: smooth(n @ sun, .955, .985), '#FFF6E8', on=on, much=.85); b.patch(lambda p, n, q: smooth(-n[:, 1], .45, .95)*.6, '#F9C46A', on=on, much=.45)
    for k, c in (('haw', '#F2B49A'),): b.spots(k, 90, .0042, c, 7, much=.75)
def straw(b, at, up, R, H, bands, name='straw', n=36, m=18):
    """A bundle of straw tied together: a little narrower under every rope, a round top."""
    at, up = np.array(at, float), unit(np.array(up, float)); ys = [0, .06, .14, .24, .34, .44, .54, .64, .74, .83, .90, .96, 1]; k = lambda y: (1-.10*sum(np.exp(-((y-t)/.045)**2) for t in bands))*(1 if y < .72 else np.sqrt(max(0, 1-((y-.72)/.285)**2)))*(1.05-.05*np.cos(y*7)); prof = [(R*k(y), H*y) for y in ys]+[(0, H*1.002)]
    b.lathe(name, prof, 'straw', at, up, n=n, more=1, wave=lambda w, t: 1+.020*np.cos(w*TAU*m)+.012*np.cos(w*TAU*7+1))
    for i, t in enumerate(bands):
        o = at+up*H*t; u = unit(np.cross(up, [.1, 0, 1])); v = np.cross(u, up)
        for j, d in enumerate((-.0085, .0085)): b.tube('rope', [o+up*d+(u*np.cos(a)+v*np.sin(a))*R*(k(t)+.045) for a in np.linspace(0, TAU, 17)], .0125, 'rope', n=6, more=1)
        a = 2.2+i*1.7; q = o+(u*np.cos(a)+v*np.sin(a))*R*(k(t)+.06); out = u*np.cos(a)+v*np.sin(a)                                     # the ends of the knot
        for s in (1, -1): side = np.cross(up, out)*s; b.tube('rope', [q, q+out*.018+side*.016-up*.020, q+out*.022+side*.026-up*.052], [.012, .010, .008], 'rope', n=5, more=1, fine=True)
    def lines(p, n_, q): a = q[:, 0]*m*2+1.4*(noise(p*[1, .35, 1], 9)-.5)*2; f = a % 1; return (1-smooth(np.minimum(f, 1-f), .06, .22))*smooth(q[:, 1], .02, .1)
    b.patch(lines, '#A67C38', on=name, much=.72); b.patch(lambda p, n_, q: smooth(noise(p*[1, .22, 1], 46), .62, .78), '#F7DE96', on=name, much=.55); b.patch(lambda p, n_, q: (np.abs((q[:, 0]*44+q[:, 1]*4) % 1-.5) < .13)*1., '#C97A56', on='rope', much=.55)
    b.patch(lambda p, n_, q: sum(np.exp(-(((p-at) @ up/H-t)/.05)**2) for t in bands)*.8, '#8E6128', on=name, much=.55)
def bands(b, edges, first, wob=.030, f=15, keep=lambda p, n: 1.):
    """Broad bands of black and white fur; the edges are fringed, the hairs lie backwards."""
    e = np.array(edges)
    def f_(p, n, q): z = p[:, 2]+wob*(noise(p*[1, 1, .35], f)-.5)*2+wob*.5*(noise(p*[1, 1, .3], f*2.6)-.5)*2-.05*(p[:, 1]-.28); i = np.searchsorted(e, z); d = np.min(np.abs(z[:, None]-e), 1); w = (i % 2 == first)*1.; return (w*smooth(d, 0, .006)+(1-w)*0)*keep(p, n)
    b.patch(f_, '#F4EEE4', on='flesh', much=1)
# ---------------------------------------------------------------- young
def young(b):
    colours(b, '#3A3236', '#F4EEE4')
    b.ball((0, .255, -.135), (.188, .170, .195), 'black', .05); b.ball((0, .262, .045), (.165, .160, .160), 'black', .08); b.ball((0, .385, -.045), (.125, .060, .130), 'black', .05)
    b.ball((0, .410, .215), (.178, .162, .165), 'black', .05); b.ball((.092, .345, .265), (.088, .080, .092), 'black', .04, both=True); block(b, (0, .350, .368), (.090, .064, .078), .044, 'muzzle', .03); b.ball((0, .290, .345), (.068, .040, .056), 'muzzle', .025); block(b, (0, .398, .432), (.044, .024, .026), .018, 'dark', .012)
    b.eye((.094, .440, .318), .066, (.46, .06, .89), iris='#B0682C', ring='#3E1E12', pupil='#1A0E10', size=.90, dot=.62, lash='#171014', open=(52, 51)); b.limb([(.040, .512, .348), (.094, .522, .336), (.150, .486, .280)], [.010, .018, .010], 'white', .012, both=True)
    b.ball((.142, .535, .165), (.050, .050, .028), 'black', .014, (0, 20, -24), both=True); b.ball((.147, .536, .187), (.031, .032, .014), 'inner', .005, (0, 20, -24), both=True)
    for s in (1, -1): box(b, 'teeth', (s*.0165, .270, .412), (.0152, .036, .011), 'tooth', (-5, 0, 0), .005, .06)
    for x, y, z, l in ((0, .565, .235, .085), (.030, .560, .205, .075), (-.032, .560, .210, .078), (.012, .565, .175, .070)): b.limb([(x, y-.03, z), (x*1.3, y+.012, z-.030), (x*2, y+.030, z-.030-l*.75)], [.024, .018, .005], 'white', .015)
    b.line([(-.080, .338, .43), (-.050, .308, .44), (-.020, .306, .45), (0, .324, .45), (.020, .306, .45), (.050, .308, .44), (.080, .338, .43)], .0075, '#3E2A30'); b.line([(0, .378, .46), (0, .326, .46)], .006, '#3E2A30', fade=False); b.spots('muzzle', 12, .0048, '#54423E', 4, lambda p, n: (p[:, 2] > .40) & (np.abs(p[:, 0]) > .04) & (p[:, 1] > .32), much=.7)
    b.limb([(.105, .24, .070), (.112, .14, .072), (.114, .055, .082)], [.074, .060, .050], 'black', .035, both=True); b.ball((.116, .038, .104), (.054, .038, .062), 'black', .02, both=True); b.toes((.116, .030, .120), (.120, .019, .176), .017, 'muzzle', 4, 26)
    b.ball((.124, .195, -.165), (.082, .110, .108), 'black', .04, both=True); b.limb([(.132, .13, -.180), (.136, .055, -.175)], [.062, .050], 'black', .03, both=True); b.ball((.138, .038, -.150), (.056, .038, .072), 'black', .02, both=True); b.toes((.138, .030, -.128), (.144, .018, -.062), .017, 'muzzle', 4, 28)
    b.limb([(.128*np.sin(w), .432-.012*np.cos(w), -.055+.128*np.cos(w)) for w in np.linspace(0, TAU, 15)], [.024+.006*np.sin(i*2.6) for i in range(15)], 'white', .025, n=2)
    bands(b, (-.250, -.105, .035, .135), 1, .020, 15, lambda p, n: smooth(p[:, 1], .10, .16)*(1-smooth(p[:, 2]-.55*(p[:, 1]-.40), .125, .150)))
    b.patch(lambda p, n, q: (np.abs(p[:, 2]-.115)+.10*np.abs(p[:, 1]-.30) < .036+.022*(noise(p, 24)-.5))*(p[:, 1] < .42)*1., '#F4EEE4', on='flesh', much=1)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.128, .352, .318])/[.040, .028, .045], axis=1), .3, 1.15), '#B8605C', on='flesh', much=.5)
    # the quills that stayed quills: a fan over his rump
    for j, (y, z, m, l, w) in enumerate(((.355, -.235, 5, .150, 44), (.290, -.290, 6, .145, 58), (.225, -.300, 5, .110, 62))):
        for i in range(m): a = np.radians((i-(m-1)/2)/((m-1)/2)*w); quill(b, 'quills', (.150*np.sin(a), y-.03*(1-np.cos(a)), z+.06*(1-np.cos(a))), (np.sin(a)*.95, .62-.28*j, -np.cos(a)), l*(1+.12*np.sin(i*2.3+j)), .0135, .2, fine=(i+j) % 2 == 1)
    b.patch(lambda p, n, q: ((q[:, 1] > .22)*(q[:, 1] < .40)+(q[:, 1] > .60)*(q[:, 1] < .80))*1., '#3A3236', on='quills', much=.95)
    # the bun of straw with seven skewers
    A, UP, R, H = np.array([0, .405, -.055]), np.array([0, 1, -.05]), .122, .325; straw(b, A, UP, R, H, (.22, .60)); at = lambda y, az: A+unit(UP)*H*y+polar(az, 0)*R*.72
    for name, s in (('skl', 1), ('skr', -1)):
        for az, y, el, ks in ((52, .40, 12, ('haw', 'man')), (128, .36, 10, ('grape', 'haw')), (92, .74, 30, ('man', 'grape'))): ks = ks if s > 0 else ks[::-1]; skewer(b, name, at(y, az*s), polar(az*s, el), .066, (.056, .049), ks)
    skewer(b, 'skt', A+unit(UP)*H*.96, (0, 1, -.06), .034, (.058, .050), ('haw', 'man')); glaze(b, ['skl', 'skr', 'skt'])
# ---------------------------------------------------------------- grown
def grown(b):
    colours(b, '#2F292D', '#EFE8DC'); b.skin('straw', '#CFA552', deep='#7A4E24', light='#FBE09A', brush=.10, grain=22, shade=.75, edge=.8); b.skin('muzzle', '#8A7768', deep='#4A3B42', light='#D0BEAA', brush=.08, shade=.55)
    b.ball((0, .262, -.270), (.200, .178, .215), 'black', .05); b.ball((0, .268, -.060), (.188, .172, .230), 'black', .08); b.ball((0, .270, .120), (.190, .180, .165), 'black', .08); b.ball((0, .395, .015), (.125, .055, .130), 'black', .05); b.ball((0, .175, -.08), (.13, .075, .27), 'black', .06)
    b.limb([(0, .29, .16), (0, .285, .27)], [.145, .135], 'black', .06); b.ball((0, .285, .325), (.160, .132, .150), 'black', .05); b.ball((.092, .228, .365), (.086, .076, .098), 'black', .04, both=True); block(b, (0, .228, .472), (.094, .066, .080), .042, 'muzzle', .03); b.ball((.062, .202, .468), (.060, .050, .066), 'muzzle', .025, both=True); b.ball((0, .168, .446), (.068, .036, .056), 'muzzle', .025); block(b, (0, .276, .538), (.048, .025, .026), .019, 'dark', .012)
    b.eye((.094, .322, .428), .054, (.46, .08, .89), iris='#A25E28', ring='#371A10', pupil='#170C0E', size=.92, dot=.62, lash='#141014', open=(52, 48)); b.limb([(.038, .384, .450), (.094, .392, .436), (.152, .352, .378)], [.011, .020, .010], 'white', .012, both=True)
    b.ball((.132, .392, .280), (.044, .044, .026), 'black', .012, (0, 20, -34), both=True); b.ball((.137, .393, .300), (.027, .028, .013), 'inner', .005, (0, 20, -34), both=True)
    for s in (1, -1): box(b, 'teeth', (s*.0185, .150, .512), (.0172, .042, .013), 'tooth', (-5, 0, 0), .006, .06)
    b.line([(-.100, .226, .52), (-.064, .186, .53), (-.026, .180, .55), (0, .200, .55), (.026, .180, .55), (.064, .186, .53), (.100, .226, .52)], .0080, '#33222A'); b.line([(0, .252, .56), (0, .202, .56)], .006, '#33222A', fade=False); b.spots('muzzle', 14, .0050, '#483832', 4, lambda p, n: (p[:, 2] > .50) & (np.abs(p[:, 0]) > .042) & (p[:, 1] > .19), much=.7)
    for i, (x, z, l) in enumerate(((0, .340, .15), (.034, .315, .14), (-.036, .320, .14), (.066, .280, .12), (-.066, .282, .12), (0, .280, .15))): b.limb([(x, .385, z), (x*1.25, .438, z-.035), (x*1.9, .458, z-.03-l)], [.028, .022, .005], 'white', .016)
    for z, x in ((.130, .148), ): b.limb([(x, .25, z), (x+.016, .14, z+.004), (x+.008, .06, z+.012)], [.098, .078, .064], 'black', .04, both=True); b.ball((x+.004, .042, z+.036), (.068, .042, .074), 'black', .02, both=True); b.toes((x+.004, .034, z+.058), (x-.006, .021, z+.128), .021, 'muzzle', 4, 28)
    b.ball((.146, .200, -.290), (.098, .130, .135), 'black', .045, both=True); b.limb([(.156, .13, -.310), (.160, .06, -.300)], [.076, .062], 'black', .035, both=True); b.ball((.162, .040, -.272), (.066, .040, .084), 'black', .02, both=True); b.toes((.162, .032, -.246), (.168, .020, -.170), .021, 'muzzle', 4, 28)
    b.limb([(.122*np.sin(w), .425-.020*np.cos(w), .005+.124*np.cos(w)) for w in np.linspace(0, TAU, 15)], [.027+.007*np.sin(i*2.6) for i in range(15)], 'white', .025, n=2)
    bands(b, (-.375, -.255, -.130, .010, .150), 0, .024, 14, lambda p, n: smooth(p[:, 1], .10, .17)*(1-smooth(p[:, 2]-.55*(p[:, 1]-.30), .160, .185)))
    b.patch(lambda p, n, q: (np.abs(p[:, 2]-.205-.35*(p[:, 1]-.28)) < .034+.022*(noise(p, 24)-.5))*(p[:, 1] < .40)*1., '#EFE8DC', on='flesh', much=1)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.130, .244, .430])/[.036, .026, .045], axis=1), .3, 1.15), '#A85552', on='flesh', much=.45)
    for j, (y, z, m, l, w) in enumerate(((.415, -.175, 5, .230, 40), (.385, -.255, 6, .235, 52), (.330, -.335, 7, .215, 62), (.255, -.395, 6, .170, 66))):
        for i in range(m): a = np.radians((i-(m-1)/2)/((m-1)/2)*w); quill(b, 'quills', (.165*np.sin(a), y-.035*(1-np.cos(a)), z+.08*(1-np.cos(a))), (np.sin(a)*.80, .56-.20*j, -np.cos(a)), l*(1+.12*np.sin(i*2.3+j)), .0150, .2, fine=(i+j) % 2 == 1)
    b.patch(lambda p, n, q: ((q[:, 1] > .16)*(q[:, 1] < .34)+(q[:, 1] > .54)*(q[:, 1] < .76))*1., '#2F292D', on='quills', much=.95)
    # the tail: five bare sticks, already eaten
    b.limb([(0, .245, -.44), (0, .240, -.50)], [.050, .034], 'white', .03)
    for i, (x, y) in enumerate(((0, .10), (.36, .02), (-.36, .04), (.20, -.22), (-.20, -.20))): d = unit(np.array([x, y+.12, -1.])); q = np.array([x*.05, .240+y*.05, -.49]); b.lathe('sticks', [(.012, -.02), (.0135, .0), (.0135, .135+.02*(i % 3)), (.0, .150+.02*(i % 3))], 'stick', q, d, n=6, more=1, soft=False); b.patch(lambda p, n, k, q=q, d=d, l=.135+.02*(i % 3): (np.linalg.norm(np.cross(p-q, d), axis=1) < .017)*smooth((p-q) @ d, l-.045, l-.030), '#C9573E', on='sticks', much=.45)
    # the pole of the seller: eleven skewers in three rings
    A, UP, R, H = np.array([0, .395, .010]), np.array([0, 1, -.16]), .112, .475; straw(b, A, UP, R, H, (.14, .46, .76), n=36, m=18); U = unit(UP); at = lambda y, az: A+U*H*y+polar(az, 0)*R*.72; K = ('haw', 'man', 'grape')
    for y, el, azs, rs, st in ((.885, 40, (0, 118, -118), (.060, .052), .050), (.62, 16, (48, -48, 132, -132), (.060, .053, .046), .058), (.30, 8, (88, -88, 150, -150), (.058, .052, .045), .062)):
        for j, az in enumerate(azs): i = int(y*10)+j; name = 'skl' if 0 < az < 140 else 'skr' if -140 < az < 0 else 'skt'; skewer(b, name, at(y, az), polar(az, el)+U*0, st, rs, [K[(i+k*(1 if az > 0 else 2)) % 3] for k in range(len(rs))], r=.013, n=9)
    glaze(b, ['skl', 'skr', 'skt'])
if __name__ == '__main__':
    raw('suikel_a', young); raw('suikel_b', grown, flesh=12500); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1); S = lambda f, *w, **k: part('suikel_'+f, *w, **k)
    sk = lambda f: (lambda p, c: S(f, 'skl', 'skr', 'skt')(p, c)*(.35+.6*(c.max(1)-c.min(1) > .35)))
    make('suikel', a=dict(tall=.56, mid=-.03, near=6800, far=1200, shine=sk('a'), stiff={'x_bun': S('a', 'straw', 'rope'), 'ear_l': S('a', 'skl'), 'ear_r': S('a', 'skr'), 'x_row': S('a', 'skt'), 'tail1': S('a', 'quills'), 'head': S('a', 'teeth')}, **K, bones="""
        hips  -      0 .26 -.16
        spine hips   0 .27 -.05
        chest spine  0 .28 .06
        neck  chest  0 .34 .12
        head  neck   0 .37 .18     > 0 .37 .42
        x_bun spine  0 .42 -.055   > 0 .73 -.07
        ear_l x_bun  .02 .56 -.062 > .30 .62 -.062
        ear_r x_bun  -.02 .56 -.062 > -.30 .62 -.062
        x_row x_bun  0 .70 -.069   > 0 .97 -.08
        tail1 hips   0 .27 -.22    > 0 .36 -.42
        fl1 chest .105 .24 .070
        fl2 fl1   .112 .14 .072
        fl3 fl2   .115 .048 .085   > .120 .022 .165
        hl1 hips  .124 .22 -.170
        hl2 hl1   .134 .125 -.180
        hl3 hl2   .138 .048 -.168  > .144 .022 -.072"""),
      b=dict(tall=1.20, mid=-.05, near=6950, far=1220, shine=sk('b'), stiff={'x_bun': S('b', 'straw', 'rope'), 'ear_l': S('b', 'skl'), 'ear_r': S('b', 'skr'), 'x_row': S('b', 'skt'), 'tail1': S('b', 'quills'), 'tail2': S('b', 'sticks'), 'head': S('b', 'teeth')}, **K, bones="""
        hips  -      0 .27 -.29
        spine hips   0 .28 -.10
        chest spine  0 .28 .08
        neck  chest  0 .29 .18
        head  neck   0 .28 .27     > 0 .25 .54
        x_bun chest  0 .41 .008    > 0 .86 -.06
        ear_l x_bun  .02 .62 -.027 > .32 .66 -.027
        ear_r x_bun  -.02 .62 -.027 > -.32 .66 -.027
        x_row x_bun  0 .62 -.027   > 0 .66 -.25
        tail1 hips   0 .32 -.24    > 0 .42 -.52
        tail2 hips   0 .245 -.45   > 0 .25 -.64
        fl1 chest .148 .24 .130
        fl2 fl1   .163 .14 .134
        fl3 fl2   .156 .055 .145   > .144 .025 .255
        hl1 hips  .146 .23 -.295
        hl2 hl1   .158 .13 -.312
        hl3 hl2   .162 .052 -.295  > .168 .025 -.175"""))
