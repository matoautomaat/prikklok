"""WOLKENTUIN - the clothes of everybody in the restaurant, one function each: first the shapes, then the paint. Made up, no marks, no logos.
A rectangle is (x, y, w, h) in the person's cell of 384 x 256 dots; the usual places: T upper body all round (front in the middle), S sleeve,
L trouser leg, Q shoe, and below on the left what is left over."""
from cloth import *
T, S, L, Q = (0, 0, 204, 136), (204, 0, 84, 136), (288, 0, 96, 196), (288, 196, 96, 60); SK, HA = (256, 216, 30, 38), (204, 136, 52, 40)
WHITE, CREAM, NAVY, JEAN = '#F6F1E8', '#F3E6D0', '#262A45', '#4F5F7E'

def skin(s, frm=None, k=1., r=HA):
    """hands, and the arms from `frm` metres down when they are bare"""
    a = s.fill(r, s.info['skin'], .02, .05, .015); h, w = a.shape[:2]; v = np.linspace(0, 1, h)[:, None]; a[:] = a * (1 - .10 * np.exp(-((np.linspace(0, 1, w)[None] - .02) / .10) ** 2)[..., None] * A(.5, 1, 1)); s.rectf(r, .5, .62, 1, 1, hexc(s.info['skin']) * A(1.0, .90, .86), .55, 10)
    [s.ink(r, [(.52 + q * .46, .66), (.52 + q * .46, .98)], .8, .30) for q in (.25, .5, .75)]; hands(s, r, k, frm)
def flat(s, r, col): s.area(r)[:] = hexc(col); return (r[0] + r[2] / 2, r[1] + r[3] / 2)
def sneaker(s, r, upper, sole='#F3EEE4', line=None, toe=None, lace='#F7F3EA', heel=None, gum=None):
    s.fill(r, upper, .06, .10, .03); toe and s.rectf(r, 0, .36, .26, .8, toe); heel and s.rectf(r, .74, .0, 1, .8, heel); s.rectf(r, 0, .79, 1, 1, sole); gum and s.rectf(r, 0, .91, 1, 1, gum); s.ink(r, [(0, .79), (1, .79)], 1.4, .6)
    if line: s.ink(r, [(.36, .74), (.52, .52), (.80, .30)], 4.5, 1, line)
    s.ink(r, [(.26, .78), (.27, .55), (.20, .40), (.0, .37)], 1.1, .5); s.ink(r, [(.34, .02), (.30, .30), (.24, .42)], 1.1, .5); [s.ink(r, [(.0, .08 + i * .085), (.26, .05 + i * .085)], 2.2, .95, lace) for i in range(4)]; [s.ink(r, [(.0, .115 + i * .085), (.25, .085 + i * .085)], .7, .35) for i in range(4)]; s.ink(r, [(.75, .78), (.72, .40), (.78, .02)], 1., .45); s.rectf(r, .28, 0, 1, .05, hexc(upper) * .7, .8)
def leather(s, r, col, sole='#3A2A22', laces=False, bar=None):
    s.fill(r, col, .10, .16, .05); s.rectf(r, 0, .84, 1, 1, sole); s.ink(r, [(0, .83), (1, .83)], 1.2, .6); s.stroke(r, [(.02, .44), (.20, .50), (.36, .68)], 7, .25); a = s.area(r); h, w = a.shape[:2]; X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); a += (np.exp(-((X - .10) / .09) ** 2 - ((Y - .56) / .05) ** 2) * .28)[..., None]; np.clip(a, 0, 1, a); s.ink(r, [(.0, .40), (.20, .42), (.30, .62), (.32, .83)], 1., .45); s.ink(r, [(.34, .0), (.40, .30), (.60, .42), (1, .46)], 1., .4); s.rectf(r, 0, 0, 1, .05, hexc(col) * .6, .8)
    if laces: [s.ink(r, [(0, .10 + i * .08), (.16, .08 + i * .08)], 1.6, .8) for i in range(4)]
    if bar: s.rectf(r, 0, .26, .42, .40, bar); s.ink(r, [(0, .26), (.42, .26)], .8, .5); s.ink(r, [(0, .40), (.42, .40)], .8, .5)
def denim(s, r, col, seams='#C79A62', wash=.10):
    a = s.fill(r, col, .06, .10, .05); h, w = a.shape[:2]; X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); k = np.exp(-((X - .52) / .16) ** 2) * (np.exp(-((Y - .28) / .17) ** 2) + .7 * np.exp(-((Y - .58) / .14) ** 2)); a[:] = a + (1 - a) * (k * wash)[..., None]; a *= (1 + s.rng.normal(size=(h, w)) * .025)[..., None]; np.clip(a, 0, 1, a)
def pockets(s, r, col, seams='#C79A62', belt=None, fly=True):
    """the upper part of trousers: r is half (front in the middle at the left)"""
    s.fill(r, col, .0, .06, .03); s.ink(r, [(0, .20), (1, .20)], 1., .5)
    if belt: s.rectf(r, 0, 0, 1, .19, belt); s.rectf(r, 0, .01, .07, .18, '#C9A24E')
    fly and s.ink(r, [(.0, .2), (.045, .5), (.03, .9)], .9, .4); s.ink(r, [(.20, .21), (.30, .52), (.46, .58)], 1.1, .55); seams and s.stitch(r, [(.20, .25), (.30, .56), (.46, .62)], seams, 2, .7); s.ink(r, [(.66, .40), (.90, .40), (.90, .92), (.78, .99), (.66, .92), (.66, .40)], .9, .42)

def g04():
    s = lambda lo: Body('g04', lo, sh=.153, arm=1.0, hip=.083)
    def make(s):
        P = build('m', 1.10, 1.06, 1.05); J = loose(P, [(.79, .012, .020, .014), (.825, .030, .036, .030), (.90, .030, .034, .030), (1.0, .030, .034, .030), (1.11, .018, .028, .024), (1.178, .012, .018, .016), (1.202, .010, .014, .012)]); G = curve([(.79, .30, 0), (.95, .36, 0), (1.10, .40, 0), (1.202, .62, 0)]); TE, HO, CU, PE, HM, BG, ST, ME = (0, 136, 60, 84), (60, 136, 84, 62), (144, 136, 60, 20), (144, 156, 60, 44), (0, 220, 60, 14), (60, 200, 60, 54), (120, 200, 14, 54), (136, 202, 14, 14)
        torso(s, T, J, .79, 1.196, gap=lambda y: float(G(y)[0]), under=P, ys=None if s.lo else [.79, .808, .845, .93, 1.02, 1.095, 1.145, 1.176, 1.196]); front(s, TE, P, .80, 1.186, .95, .006, dip=.012); s.lo or rib(s, (60, 198, 60, 2), .060, .057, 1.176, 1.196, tilt=.016)
        sleeves(s, S, sleeve(.064, .965, .060, .040, puff=.05)); hood(s, HO, 1.0, .55); pelvis(s, PE, P); legs(s, L, leg(.074, .064, .060, .105, stack=.5, deep=1.02)); cuffs_leg(s, HM, .092, .128, .068, 1.05); shoes(s, 'sneaker', Q, 1.08); skin(s, k=1.10, frm=.40)
        # the satchel hangs from his right shoulder on his left hip
        A_ = lambda V: dict(bag=np.ones(len(V))); O = s.at['bag'][:] = A(.205, .800, .030); a = math.radians(66); out = A(math.sin(a), 0, math.cos(a)); X = A(math.cos(a), 0, -math.sin(a)); c = O + out * .018 + A(0, -.022, 0); s.box(c, X * .066, A(0, .070, 0), out * .026, (BG[0], BG[1], BG[2], 34), A_, .16); s.lo or s.box(c + A(0, .030, 0) + out * .012, X * .069, A(0, .044, 0), out * .019, (BG[0], BG[1] + 34, BG[2], 20), A_, .10)
        f = [(-.62, 1.196), (-.42, 1.165), (-.16, 1.11), (.14, 1.03), (.50, .95), (.86, .885), (1.05, .855)]; b = [(-.72, 1.198), (-1.4, 1.200), (-2.1, 1.178), (-2.65, 1.11), (3.10, 1.02), (2.60, .945), (2.05, .895), (1.55, .860)]
        w = lambda V: (lambda k, d: {**{n: q * (1 - k) for n, q in d.items()}, 'bag': k})(step(.93, .86, V[:, 1]), w_body(s)(V)); f, b = (f, b) if not s.lo else (f[::2], b[::3] + b[-1:]); s.band(unwrap(f), .034, ST, w, .016); s.band(unwrap(b), .034, ST, w, .014)
        if s.lo: return
        # paint
        Y = '#E3A02C'; s.fill(T, Y, .05, .14); f_torso(s, T, .30, .7, hem=.12); s.rectf(T, 0, .955, 1, 1, '#C98A24', .8); s.ink(T, [(0, .955), (1, .955)], 1.2, .55); [s.ink(T, [(.5 + m * .095, .0), (.5 + m * .062, .3), (.5 + m * .05, 1)], 2., .55) for m in (1, -1)]; [s.ink(T, [(.5 + m * .115, .62), (.5 + m * .155, .80)], 2.2, .5) for m in (1, -1)]; s.ink(T, [(.0, .17), (.28, .20)], 1., .35); s.ink(T, [(1., .17), (.72, .20)], 1., .35)
        s.fill(S, Y, .06, .12); f_sleeve(s, S, .30, cuff=.12, loose=.8); s.rectf(S, 0, .945, 1, 1, '#C98A24', .8); s.ink(S, [(0, .945), (1, .945)], 1.2, .55); s.fill(HO, Y, .10, .20); [s.stroke(HO, [(u, .15), (u + .10, .42), (u + .30, .70)], 9, .30) for u in (.05, .32, .62)]; s.stroke(HO, [(.02, .30), (.5, .36), (.98, .22)], 8, .36); s.rectf(HO, 0, 0, 1, .16, '#9B6A1E', .75, 4)
        s.fill(TE, '#2F3448', .10, .12); [s.stroke(TE, q, 8, .30) for q in ([(.2, .15), (.42, .34), (.6, .62)], [(.85, .2), (.66, .5), (.7, .9)], [(.3, .55), (.45, .75), (.4, .98)])]; s.area((60, 198, 60, 2))[:] = hexc('#252A3C')
        denim(s, L, '#5B6A88'); f_leg(s, L, .26, .6, loose=.6); s.ink(L, [(.75, 0), (.75, 1)], 1., .4); pockets(s, PE, '#5B6A88'); s.fill(HM, '#A9B4C4', .1, .1); s.ink(HM, [(0, .9), (1, .9)], 1., .5); s.stitch(HM, [(0, .3), (1, .3)], '#7D89A0', 2.4)
        sneaker(s, Q, '#EFE8DA', '#F7F3EA', gum='#B98A56', heel='#E2D5BE'); O_ = '#74703A'; s.fill(BG, O_, .10, .10); s.ink(BG, [(.02, .0), (.02, .62), (.98, .62), (.98, .0)], 1.6, .5); s.ink(BG, [(.08, .10), (.08, .55), (.92, .55), (.92, .10)], .8, .4); s.ink(BG, [(.02, .66), (.02, .98), (.98, .98), (.98, .66)], 1.6, .55); s.rectf(BG, .44, .80, .56, .99, '#54502A'); s.dot(BG, .5, .93, 2., '#C9A24E', ring='#5A4420'); s.fill(ST, '#6A6635', .05, .05); [s.ink(ST, [(u, 0), (u, 1)], 1., .5) for u in (.08, .92)]
    return s, make
def cuffs_leg(s, r, y0, y1, w, k=1., x=0.):
    """trousers that are turned up"""
    for side in 'lr': cx = F0[0] + x; cz = -.012; s.tube(side, [(y1, cx, w * .97, w * 1.05 * k, w * 1.05 * k, cz), (y1 - .003, cx, w * 1.05, w * 1.13 * k, w * 1.13 * k, cz), (y0, cx, w * 1.06, w * 1.14 * k, w * 1.14 * k, cz)], r, dense(s.lo, 10, 6), w_leg(side), lip=.01 if not s.lo else 0, frm='leg')
def unwrap(p):
    """angles without a jump behind the back"""
    p = np.array(p, float); p[:, 0] = np.unwrap(p[:, 0]); return dense_path(p)
def dense_path(p, n=None): t = np.linspace(0, 1, len(p)); q = np.linspace(0, 1, n or len(p) * 2 - 1); return np.stack([PchipInterpolator(t, p[:, i])(q) for i in range(p.shape[1])], -1)

def g05():
    s = lambda lo: Body('g05', lo, sh=.128, arm=.97, hip=.080)
    def make(s):
        P = build('f', 1.0, 1.02, 1.04); I = '#4A4467'; K = (128, 136, 112, 120); TT = (0, 0, 204, 120); BI, TI, BO, CO, PE = (0, 120, 70, 60), (0, 182, 128, 14), (72, 122, 54, 40), (72, 164, 54, 16), (0, 198, 60, 20); SS = (204, 0, 84, 120); TR = (240, 120, 48, 90); HH = (0, 220, 60, 36); QQ = (62, 200, 64, 54); K = (288, 0, 96, 256)
        B_ = loose(P, [(.80, .006, .006, .006), (.95, .012, .012, .014), (1.10, .010, .012, .014), (1.202, .006, .006, .006)]); torso(s, TT, B_, .945, 1.196, lip=(0, .01)); collar(s, CO, .052); sleeves(s, SS, sleeve(.052, .60, .050, .044, puff=.10)); cuffs(s, (204, 112, 84, 8), .53, .615, .049); skin(s, .23, .95, HH)
        # the apron dress: a skirt all round, a bib before the chest, two straps that cross behind, a sash with a bow
        T_ = [(.385, .176, .150, .152, 0), (.46, .168, .142, .148, 0), (.56, .158, .133, .142, 0), (.68, .150, .122, .134, 0), (.78, .144, .110, .124, 0), (.86, .135, .103, .115, 0), (.93, .116, .097, .098, .002), (.965, .108, .092, .090, .003)]; skirt(s, K, T_, wave=lambda a, y: .018 * np.cos(a * 7 + 1) * step(.80, .42, y)); s.torso = B_
        g = [[(a * w, y) for a in ((-1, -.5, 0, .5, 1) if not s.lo else (-1, 0, 1))] for y, w in (((1.128, .70), (1.10, .80), (1.04, .92), (.985, 1.02), (.955, 1.05)) if not s.lo else ((1.128, .70), (.955, 1.02)))]; s.patch(g, BI, w_body(s), .010)
        for m in (1, -1): p = [(m * .62, 1.120), (m * .74, 1.160), (m * 1.05, 1.196), (m * 1.9, 1.196), (m * 2.45, 1.150), (m * 2.75, 1.07), (m * 2.95, .97)]; s.band(unwrap(p if not s.lo else p[::2]), .026, (126, 122, 10, 58), w_body(s), .010)
        belt(s, TI, curve([(.93, .122, .103, .104, .002), (.975, .114, .098, .096, .003)]), .935, .975, .002)
        if not s.lo:
            c = s.on(0, .955, .014); W = w_skirt(s)
            for m in (1, -1): s.rod([c, c + A(m * .030, .022, .012), c + A(m * .064, .012, .010), c + A(m * .062, -.012, .008), c + A(m * .028, -.012, .008), c], A(.008, .013, .016, .013, .011, .007), (BO[0] + 14, BO[1] + 12), W, 5, up=A(0, 0, 1), flat=.6); s.band([c + A(m * .004, -.004, .006), c + A(m * .018, -.07, .012), c + A(m * .026, -.15, .024)], .030, (BO[0], BO[1] + 22, 40, 18), W)
            s.rod([c + A(0, .014, .004), c + A(0, -.014, .006)], .012, (BO[0] + 14, BO[1] + 12), W, 6)
        legs(s, TR, [q for q in leg(.056, .048, .043, .115) if q[0] < .62]); shoes(s, 'clog', QQ, .98); ankles(s, (HH[0] + 6, HH[1] + 12))
        if s.lo: return
        s.fill(TT, '#FBF0DC', .02, .10); f_torso(s, TT, .20, .7); s.ink(TT, [(.5, .0), (.5, .4)], 1., .35); s.fill(SS, '#FBF0DC', .02, .10); f_sleeve(s, SS, .20, end=1., elbow=.80, loose=.7); s.fill((204, 112, 84, 8), '#FFF6E6', .0, .1); s.ink((204, 112, 84, 8), [(0, .1), (1, .1)], 1.4, .45); s.ink((204, 112, 84, 8), [(0, .93), (1, .93)], 1.2, .5); s.fill(CO, '#FFF8EC', 0, .06, .02); s.ink(CO, [(0, .03), (1, .03)], 1.6, .45); s.ink(CO, [(.02, 0), (.02, .5)], 1.2, .4)
        s.fill(K, I, .10, .14); f_skirt(s, K, .34, 7, .02, 10); hemline(s, K, .975, '#6E6892'); s.stroke(K, [(.02, .06), (.18, .16), (.40, .20)], 9, .30); s.fill(BI, I, .10, .08); s.stroke(BI, [(.1, .5), (.3, .75), (.42, 1)], 8, .28); s.stroke(BI, [(.95, .4), (.75, .7), (.68, 1)], 8, .28); s.ink(BI, [(.0, .05), (1, .05)], 1.2, .4); s.stitch(BI, [(.03, .10), (.97, .10)], '#7A74A0', 2.4); s.fill(TI, '#3D3857', .1, .1); [s.ink(TI, [(0, v), (1, v)], 1., .5) for v in (.05, .95)]; s.fill(BO, '#3F3A5B', .12, .1); s.fill((126, 122, 10, 58), '#443F61', .05, .05); [s.ink((126, 122, 10, 58), [(u, 0), (u, 1)], 1., .5) for u in (.08, .92)]
        s.fill(TR, '#373446', .05, .10); f_leg(s, TR, .28); leather(s, QQ, '#6A4030', '#4B2C20')
    return s, make
ALL = {k: v for k, v in globals().items() if k[0] in 'gs' and k[1:].isdigit()}
