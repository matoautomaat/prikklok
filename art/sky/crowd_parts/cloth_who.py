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
        P = build('m', 1.10, .98, .98); J = loose(P, [(.79, .012, .020, .014), (.825, .030, .036, .030), (.90, .030, .034, .030), (1.0, .030, .034, .030), (1.11, .018, .028, .024), (1.178, .012, .018, .016), (1.202, .010, .014, .012)]); G = curve([(.79, .30, 0), (.95, .36, 0), (1.10, .40, 0), (1.202, .62, 0)]); TE, HO, CU, PE, HM, BG, ST, ME = (0, 136, 60, 84), (60, 136, 84, 62), (144, 136, 60, 20), (144, 156, 60, 44), (0, 220, 60, 14), (60, 200, 60, 54), (120, 200, 14, 54), (136, 202, 14, 14)
        torso(s, T, J, .79, 1.196, gap=lambda y: float(G(y)[0]), under=P, ys=None if s.lo else [.79, .808, .845, .93, 1.02, 1.095, 1.145, 1.176, 1.196]); front(s, TE, P, .80, 1.186, .95, .006, dip=.012); s.lo or rib(s, (60, 198, 60, 2), .060, .057, 1.176, 1.196, tilt=.016)
        sleeves(s, S, sleeve(.064, .965, .060, .040, puff=.05)); hood(s, HO, 1.0, .55); pelvis(s, PE, P); legs(s, L, leg(.072, .061, .059, .105, stack=.5, deep=1.02)); cuffs_leg(s, HM, .092, .128, .068, 1.05); shoes(s, 'sneaker', Q, 1.08); skin(s, k=1.10, frm=.40)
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
        P = build('f', .98, .93, 1.02); I = '#4A4467'; K = (128, 136, 112, 120); TT = (0, 0, 204, 120); BI, TI, BO, CO, PE = (0, 120, 70, 60), (0, 182, 128, 14), (72, 122, 54, 40), (72, 164, 54, 16), (0, 198, 60, 20); SS = (204, 0, 84, 120); TR = (240, 120, 48, 90); HH = (0, 220, 60, 36); QQ = (62, 200, 64, 54); K = (288, 0, 96, 256)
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

# ------------------------------------------------------------------ the usual places in the cell for who wears trousers, and what comes back often
TE, HO, CU, PE, HM, X1, X2, X3 = (0, 136, 60, 84), (60, 136, 84, 62), (144, 136, 60, 20), (144, 156, 60, 44), (0, 220, 60, 16), (60, 200, 70, 56), (132, 202, 70, 54), (204, 178, 84, 78)
def cell(r, x, y, w, h): return (r[0] + x, r[1] + y, w, h)
def white(s, r, col=WHITE, lines=True):
    s.fill(r, col, .0, .08, .015); [s.stroke(r, q, 7, .17) for q in ([(.15, .20), (.36, .36), (.5, .60)], [(.88, .24), (.70, .5), (.66, .85)], [(.3, .62), (.42, .8), (.38, .98)])] if lines else None
def cloth(s, r, col, f=None, **k): s.fill(r, col, .05, .13, .035); f and f(s, r, **k)
def jeans(s, L, PE, col, seams='#C79A62', stack=.4, wash=.12, k=.26): denim(s, L, col, wash=wash); f_leg(s, L, k, stack); s.ink(L, [(.75, 0), (.75, 1)], 1., .4); s.stitch(L, [(.77, 0), (.77, 1)], seams, 2.4, .7, .5); pockets(s, PE, col, seams)
def slacks(s, L, PE, col, crease=False, k=.26, stack=0., belt=None): cloth(s, L, col); f_leg(s, L, k, stack, crease=crease); pockets(s, PE, col, None, belt)
def openup(*q): c = curve([(y, g, 0) for y, g in q]); return lambda y: float(c(y)[0])
JY = [.79, .808, .845, .93, 1.02, 1.095, 1.145, 1.176, 1.196]
def tartan(s, r, base, lines, n=5, k=.55):
    s.fill(r, base, .04, .10, .02); a = s.area(r); h, w = a.shape[:2]
    for c, at, wd, q in lines:
        for i in range(-1, n * 3): u = (i + at) / n; s.ink(r, [(u, 0), (u, 1)], wd, k * q, c); v = u * w / h; v < 1.02 and s.ink(r, [(0, v), (1, v)], wd, k * q, c)

def g02():
    s = lambda lo: Body('g02', lo, sh=.126, arm=.99, hip=.080)
    def make(s):
        P = build('f', .97, .86, 1.05, 0, 1.05); R = '#97182A'; TT, K, SH = (0, 0, 204, 110), (288, 0, 96, 256), (204, 0, 84, 130); HH, QQ, ST, CH = (0, 112, 60, 40), (62, 112, 64, 50), (128, 112, 20, 60), (150, 112, 50, 60)
        torso(s, CH, P, 1.02, 1.202, lip=(0, 0)); s.M[-1][:] = MADE['skin']; B_ = loose(P, [(.86, .004, .004, .004), (1.10, .005, .006, .005), (1.2, .005, .006, .005)]); torso(s, TT, B_, .90, 1.116, lip=(0, .006), ys=[.90, .955, 1.01, 1.06, 1.095, 1.116] if not s.lo else [.90, .98, 1.116])
        for m in (1, -1): p = [(m * .56, 1.096), (m * .60, 1.140), (m * .74, 1.180), (m * 1.55, 1.196), (m * 2.45, 1.178), (m * 2.62, 1.14), (m * 2.66, 1.096)]; s.band(unwrap(p if not s.lo else p[::3]), .046, ST, w_body(s), .007)
        skirt(s, K, [(.335, .154, .126, .140, 0), (.44, .150, .119, .134, 0), (.56, .146, .114, .130, 0), (.68, .141, .108, .127, 0), (.80, .136, .102, .118, 0), (.87, .126, .096, .108, 0), (.925, .107, .087, .092, .002)], wave=lambda a, y: .030 * np.cos(a * 6 + .5) * step(.72, .36, y)); belt(s, (128, 174, 60, 12), B_, .915, .945, .004)
        shins(s, SH, .46, .05); shoes(s, 'pump', QQ, 1.0); skin(s, -1, .97, HH)
        if s.lo: return
        s.fill(CH, s.info['skin'], .0, .04, .01); s.stroke(CH, [(.42, .22), (.46, .32), (.495, .36)], 5, .16); s.stroke(CH, [(.58, .22), (.54, .32), (.505, .36)], 5, .16); s.ink(CH, [(.36, .10), (.43, .30), (.5, .36), (.57, .30), (.64, .10)], 1.1, .95, '#C9962F'); s.dot(CH, .5, .375, 1.7, '#E2B54A')
        cloth(s, TT, R, f_torso, k=.28, loose=.3); s.ink(TT, [(0, .02), (1, .02)], 1.4, .4); [s.stroke(TT, [(.5 + m * .12, .10), (.5 + m * .10, .5), (.5 + m * .06, 1)], 6, .22) for m in (1, -1)]; [s.stroke(TT, [(.5 + m * .22, .55), (.5 + m * .10, .74), (.5 + m * .01, .82)], 8, .28) for m in (1, -1)]
        s.fill(ST, R, .05, .05); [s.ink(ST, [(u, 0), (u, 1)], 1., .4) for u in (.05, .95)]; s.fill((128, 174, 60, 12), '#7C1220', .05, .1); cloth(s, K, R, f_skirt, k=.22, n=4, wide=12); s.stroke(K, [(.03, .06), (.18, .15), (.40, .22)], 9, .28); hemline(s, K, .985); s.fill(SH, s.info['skin'], .02, .05, .012); s.stroke(SH, [(.40, .02), (.50, .05), (.62, .02)], 6, .16); leather(s, QQ, '#211C24', '#120F14'); s.rectf(HH, .02, .90, .5, .955, '#D9A93E')
    return s, make

def g03():
    s = lambda lo: Body('g03', lo, sh=.130, arm=.98, hip=.080)
    def make(s):
        P = build('f', .97, .90, 1.0); B = '#CFA877'; C_ = loose(P, [(.90, .008, .010, .010), (.945, .008, .010, .010), (1.0, .016, .018, .016), (1.10, .016, .018, .018), (1.178, .010, .012, .012), (1.202, .008, .008, .008)]); G = openup((.90, .012), (1.03, .012), (1.10, .16), (1.196, .44)); K, TT, SS, TR, QQ, HH = (288, 0, 96, 200), (0, 0, 204, 100), (204, 0, 84, 120), (240, 120, 48, 110), (0, 200, 64, 54), (66, 200, 50, 54); WS, CC, LP, BE, KN, BG, BS, SC = (0, 102, 50, 60), (52, 102, 60, 34), (114, 102, 40, 60), (0, 164, 100, 12), (156, 102, 44, 60), (118, 164, 80, 90), (102, 164, 14, 34), (0, 178, 100, 20)
        torso(s, TT, C_, .925, 1.196, gap=G, under=P); front(s, WS, P, 1.0, 1.196, .62, .006, dip=.030); s.torso = C_; collar(s, SC, .046, .024, .020, .30, .026); collar(s, CC, .058, .012, .040, .44, .060, y=1.190); lapels(s, LP, C_, 1.035, 1.165, .02, .34, .44)
        F_ = [(.505, .196, .160, .166, 0), (.60, .184, .150, .156, 0), (.70, .174, .140, .148, 0), (.80, .160, .126, .138, 0), (.87, .140, .110, .120, 0), (.945, .106, .094, .092, .002)]; W_ = lambda a, y: .016 * np.cos(a * 6 + 1) * step(.85, .52, y); skirt(s, K, F_, wave=W_); FP = curve(F_); s.band(unwrap([(.34, .93), (.36, .80), (.34, .66), (.30, .515)][:: (1 if not s.lo else 3)]), .020, (196, 104, 6, 56), w_skirt(s, .075, .505), .007, FP)
        belt(s, BE, C_, .925, .962, .006); c = s.on(.18, .944, .018); s.lo or (s.rod([c + A(-.018, .012, 0), c + A(.018, -.010, .006)], .015, (KN[0] + 20, KN[1] + 8), w_body(s), 5, flat=.8), s.band([c + A(-.004, -.006, .004), c + A(-.022, -.08, .016), c + A(-.026, -.16, .034)], .032, KN, w_skirt(s, .075, .505)), s.band([c + A(.010, -.006, .004), c + A(.030, -.06, .012), c + A(.036, -.12, .024)], .032, KN, w_skirt(s, .075, .505)))
        sleeves(s, SS, sleeve(.058, .98, .052, .043)); cuffs(s, (204, 122, 34, 8), .80, .86, .050); skin(s, .40, .95, HH); s.lo or [button(s, m * a, y, .0085, (LP[0] + 2, 163), C_, .008) for m, a in ((1, .62), (-1, .30)) for y in (1.005,)]; s.lo or [button(s, a, y, .0085, (LP[0] + 2, 163), FP, .008, w_skirt(s, .075, .505)) for a in (.62, -.10) for y in (.86, .74)]
        legs(s, TR, [q for q in leg(.056, .046, .041, .100) if q[0] < .70]); shoes(s, 'loafer', QQ, .98); ankles(s, (HH[0] + 6, HH[1] + 12))
        s.at['bag'][:] = A(-.180, .93, -.045); S_ = lambda V: dict(bag=np.ones(len(V))); O = A(-.200, .800, -.050); a = math.radians(-100); out = A(math.sin(a), 0, math.cos(a)); X = A(math.cos(a), 0, -math.sin(a)); s.box(O, X * .098, A(0, .112, 0), out * .022, BG, S_, .05); w = lambda V: (lambda k: {**{n: q * (1 - k) for n, q in w_body(s)(V).items()}, 'bag': k})(step(1.08, .98, V[:, 1]))
        for z in (.045, -.045): s.band([O + X * z + A(.0, .108, 0), O + X * z * .9 + A(.016, .24, .016), A(-.108, 1.186, .012 + z * .35), A(-.084, 1.196, -.012 + z * .3)], .018, BS, w)
        if s.lo: return
        cloth(s, TT, B, f_torso, k=.26, loose=.4); [s.ink(TT, [(.5 + m * .19, .10), (.5 + m * .24, .30), (.5 + m * .22, .52)], 1.1, .32) for m in (1, -1)]; s.stroke(TT, [(.0, .36), (.0, 1)], 8, .2); s.ink(TT, [(.0, .34), (.12, .38), (.20, .30)], 1., .35); s.ink(TT, [(1, .34), (.88, .38), (.80, .30)], 1., .35); white(s, WS); s.ink(WS, [(.5, .2), (.5, 1)], 1., .35); [s.dot(WS, .5, v, 1.5, '#EDE6DA', ring='#A79C90') for v in (.45, .68, .9)]
        s.fill(SC, WHITE, 0, .06, .01); s.ink(SC, [(0, .03), (1, .03)], 1.4, .4); s.fill(CC, B, .05, .10); s.ink(CC, [(0, .94), (1, .94)], 1.1, .4); s.stitch(CC, [(0, .86), (1, .86)], '#A98557', 2.4); s.fill(LP, B, .10, .08); s.stroke(LP, [(.06, .1), (.10, .5), (.3, .95)], 5, .25); s.ink(LP, [(.96, 0), (.96, 1)], 1.6, .4); s.ink(LP, [(.03, 0), (.03, 1)], 1.4, .4); s.rectf(LP, 0, .97, .2, 1, '#5D3D28')
        cloth(s, K, B, f_skirt, k=.28, n=6, wide=9); hemline(s, K, .97, '#A98557'); s.stroke(K, [(.03, .05), (.16, .16), (.36, .20)], 8, .3); s.ink(K, [(.30, .27), (.44, .36)], 5, .5, '#B78F5E'); s.ink(K, [(.28, .28), (.43, .385)], 1., .5); s.fill((196, 104, 6, 56), B, .04, .04); s.ink((196, 104, 6, 56), [(.95, 0), (.95, 1)], 1.2, .5); s.ink((196, 104, 6, 56), [(.05, 0), (.05, 1)], 1., .3)
        s.fill(BE, '#B98F5C', .06, .1); [s.ink(BE, [(0, v), (1, v)], 1., .5) for v in (.05, .95)]; s.fill(KN, '#BE955F', .1, .1); [s.ink(KN, [(u, .2), (u, 1)], 1.2, .4) for u in (.05, .95)]; cloth(s, SS, B); f_sleeve(s, SS, .27); s.ink(SS, [(0, .93), (1, .93)], 1., .4); s.fill((204, 122, 34, 8), '#B98F5C', .1, .1); [s.ink((204, 122, 34, 8), [(0, v), (1, v)], 1., .5) for v in (.06, .94)]
        s.fill(TR, '#4A3630', .04, .1); f_leg(s, TR, .26); leather(s, QQ, '#7A4A2E', '#3A2418'); s.fill(BG, '#F1E4CB', .04, .08); [s.stroke(BG, q, 9, .2) for q in ([(.1, .1), (.3, .5), (.25, .9)], [(.9, .2), (.7, .55), (.75, .95)], [(.5, .3), (.55, .6), (.45, .9)])]; s.ink(BG, [(.03, .03), (.97, .03), (.97, .97), (.03, .97), (.03, .03)], 1.4, .4); s.ink(BG, [(0, .10), (1, .10)], .9, .3); s.fill(BS, '#E5D3B2', .05, .05); [s.ink(BS, [(u, 0), (u, 1)], 1., .4) for u in (.06, .94)]
    return s, make

def g07():
    s = lambda lo: Body('g07', lo, sh=.146, arm=.98, hip=.082)
    def make(s):
        P = build('m', .98, 1.0, .98, .012); J = loose(P, [(.79, .010, .014, .012), (.95, .012, .014, .012), (1.10, .010, .012, .012), (1.18, .006, .008, .008), (1.202, .003, .004, .004)]); SR = loose(P, [(.80, .004, .004, .004), (1.0, .006, .006, .006), (1.2, .003, .003, .003)]); TW = '#6E5038'; VV = (0, 136, 100, 84); G = openup((.79, .06), (.815, .014), (.99, .012), (1.08, .22), (1.176, .62), (1.19, .72))
        torso(s, T, SR, .86, 1.196); torso(s, VV, J, .80, 1.188, gap=G, under=SR, n=dense(s.lo, 14, 8)); s.lo or [button(s, .035, y, .0075, (2, 254), J, .004) for y in (.985, .935, .885, .840)]; collar(s, (142, 136, 60, 40), .055, .028, .032, .22, .040); sleeves(s, (204, 0, 84, 120), sleeve(.056, .60, .054, .046, puff=.08)); cuffs(s, (204, 122, 84, 10), .53, .62, .051); skin(s, .23, 1.03, (204, 136, 52, 40)); pelvis(s, (144, 180, 60, 40), P); legs(s, L, leg(.066, .054, .049, .080)); shoes(s, 'brogue', Q, 1.04); s.lo or cuffs(s, (142, 224, 30, 6), .885, .93, .0245, 7)
        if s.lo: return
        cloth(s, T, WHITE, f_torso, k=.16, loose=.7); s.ink(T, [(.5, 0), (.5, 1)], 1., .35); [s.dot(T, .5, v, 1.6, '#EDE7DC', ring='#A79C90') for v in (.16, .28)]; s.fill(VV, TW, .06, .10, .05); a = s.area(VV); h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; a *= (1 + .035 * np.sign(np.sin((X + np.abs((Y % 24) - 12) * 1.) * TAU / 10)))[..., None]; [s.ink(VV, [(u, 0), (u, 1)], 1., .28, '#A87E50') for u in np.linspace(.04, .96, 13)]; [s.ink(VV, [(0, v), (1, v)], 1., .3, '#54381F') for v in (.2, .45, .7, .92)]; [s.stroke(VV, [(.5 + m * .23, .42), (.5 + m * .16, .60), (.5 + m * .06, .68)], 8, .25) for m in (1, -1)]; [s.ink(VV, [(.5 + m * .10, .72), (.5 + m * .20, .70)], 3, .55) for m in (1, -1)]; s.rectf((0, 252, 6, 4), 0, 0, 1, 1, '#3B2616')
        s.fill((142, 136, 60, 40), '#FFFDF8', 0, .05, .01); s.ink((142, 136, 60, 40), [(0, .03), (1, .03)], 1.5, .4); s.ink((142, 136, 60, 40), [(.02, 0), (.02, .5)], 1.1, .4); r = (204, 0, 84, 120); cloth(s, r, WHITE); f_sleeve(s, r, .17, elbow=.80, loose=.7); r = (204, 122, 84, 10); s.fill(r, '#FFFDF8', 0, .08); [s.ink(r, [(0, v), (1, v)], 1.2, .4) for v in (.08, .5, .94)]; slacks(s, L, (144, 180, 60, 40), '#4B3A33', True, belt='#5B3823'); leather(s, Q, '#6B4026', '#2E1D14', True); s.fill((142, 224, 30, 6), '#4A3020', .05, .05); s.rectf((142, 224, 30, 6), .66, 0, .86, 1, '#D9C48A')
    return s, make

def g08():
    s = lambda lo: Body('g08', lo, sh=.112, arm=.96, hip=.074)
    def make(s):
        P = build('k'); Y = '#F2C230'; TT, K, SH, HH, QQ, RU, CH, SO = (0, 0, 204, 90), (204, 92, 180, 164), (204, 0, 84, 90), (0, 102, 60, 40), (62, 102, 84, 56), (148, 102, 54, 30), (148, 134, 54, 60), (0, 144, 60, 14)
        torso(s, CH, P, 1.02, 1.202, lip=(0, 0)); s.M[-1][:] = MADE['skin']; B_ = loose(P, [(.86, .008, .008, .008), (1.12, .008, .010, .008), (1.2, .008, .008, .008)]); torso(s, TT, B_, .935, 1.130, lip=(0, .006), ys=[.935, .985, 1.04, 1.09, 1.130] if not s.lo else [.935, 1.02, 1.13])
        for m in (1, -1):
            p = [(m * .72, 1.110), (m * .78, 1.150), (m * 1.0, 1.182), (m * 1.6, 1.192), (m * 2.3, 1.178), (m * 2.45, 1.14), (m * 2.5, 1.106)]; s.band(unwrap(p if not s.lo else p[::3]), .032, (148, 102, 54, 12), w_body(s), .008)
            q = [A(m * .092, 1.150, .052), A(m * .118, 1.188, .032), A(m * .126, 1.200, -.010), A(m * .118, 1.186, -.052), A(m * .096, 1.150, -.066)]; wv = [q_ + A(m * .034, .012 + .006 * (-1) ** i, 0) for i, q_ in enumerate(q)]; s.lo or s.grid(np.stack([np.array(q), np.array(wv)], 1), np.stack([np.tile(A(RU[0] + 1, RU[0] + 52), (5, 1)), np.linspace(RU[1] + 14, RU[1] + 28, 5)[:, None] * np.ones((1, 2))], -1), w_body(s), out=A(0, .8, 0))
        skirt(s, K, [(.560, .255, .235, .250, 0), (.62, .240, .222, .236, 0), (.70, .212, .194, .206, 0), (.78, .176, .158, .168, 0), (.86, .138, .124, .128, 0), (.945, .112, .106, .098, .002)], wave=lambda a, y: .050 * np.cos(a * 8) * step(.92, .60, y)); belt(s, (0, 160, 60, 10), B_, .930, .955, .006); bow(s, s.on(math.pi, .945, .012), (62, 162, 24, 30), (74, 176), .9, w_body(s), True)
        shins(s, SH, .66, .05, 1.06, sock=(SO, .175, .0335)); shoes(s, 'kid', QQ, 1.04); skin(s, -1, 1.02, HH)
        if s.lo: return
        s.fill(CH, s.info['skin'], .0, .03, .01); s.fill(SH, s.info['skin'], .02, .05, .012); s.stroke(SH, [(.38, .30), (.50, .34), (.62, .30)], 6, .16); s.fill(SO, WHITE, 0, .1); ribs(s, SO, 16, None, .14); s.rectf(SO, 0, .16, 1, .30, '#D7443E')
        cloth(s, TT, Y, f_torso, k=.20, loose=.2); s.fill((148, 102, 54, 12), Y, .04, .04); [s.ink((148, 102, 54, 12), [(u, 0), (u, 1)], 1., .4) for u in (.04, .96)]; s.fill((RU[0], RU[1] + 13, 54, 17), Y, .1, .05); [s.stroke((RU[0], RU[1] + 13, 54, 17), [(.0, v), (.9, v + .04)], 4, .3) for v in (.1, .3, .5, .7, .9)]; s.ink(TT, [(0, .02), (1, .02)], 1.4, .4); s.ink(TT, [(0, .08), (1, .08)], .9, .3); cloth(s, K, Y, f_skirt, k=.30, n=9, wide=8); [s.stroke(K, [(u, .0), (u + .01, .10), (u + .015, .20)], 4, .34) for u in np.linspace(.03, .97, 13)]; hemline(s, K, .975); s.fill((0, 160, 60, 10), '#DDA91C', .1, .1); s.fill((62, 162, 24, 30), '#E9B626', .1, .1)
        for r, n, m, q, p in ((K, 13, 9, 2.7, 5.0), (TT, 16, 5, 3.0, 4.4)): [s.dot(r, (i + .5 + .5 * (j % 2)) / n, (j + .6) / m, q, '#FFFDF4', .96, ry=p) for i in range(-1, n) for j in range(m)]
        sneaker(s, QQ, '#D23A35', '#FBF7EE', toe='#FBF7EE', heel='#FBF7EE', lace='#FFFFFF')
    return s, make

def g09():
    s = lambda lo: Body('g09', lo, sh=.152, arm=1.0, hip=.083)
    def make(s):
        P = build('m', 1.02, .90, .94); N_ = '#252B4A'; J = loose(P, [(.745, .022, .024, .024), (.86, .018, .018, .020), (.96, .010, .014, .012), (1.10, .016, .018, .018), (1.178, .012, .012, .012), (1.202, .008, .008, .008)]); G = openup((.745, .30), (.86, .12), (.955, .014), (1.0, .05), (1.12, .30), (1.196, .52)); SR = loose(P, [(.8, .003, .003, .003), (1.2, .003, .003, .003)]); TI = (132, 202, 24, 54); LP = (60, 136, 40, 62)
        torso(s, T, J, .745, 1.196, gap=G, under=SR, ys=None if s.lo else [.745, .765, .84, .92, .965, 1.03, 1.10, 1.146, 1.178, 1.196]); front(s, TE, SR, .82, 1.196, .80, .004, dip=.020); s.torso = J; collar(s, (102, 136, 42, 30), .054, .030, .024, .24, .034); s.torso = SR; g = [[(a * w, y) for a in ((-1, 0, 1) if not s.lo else (-1, 1))] for y, w in ((1.168, .13), (1.146, .085), (1.02, .16), (.94, .20))]; s.patch(g, TI, w_body(s), .014, SR); s.torso = J; lapels(s, LP, J, .965, 1.176, .03, .42, .36); stand(s, (102, 168, 42, 14), .078, .062, 1.168, 1.203, .62)
        s.lo or [button(s, .05, y, .0085, (100, 198), J, .006) for y in (.95, .885)]; sleeves(s, S, sleeve(.060, .97, .053, .042)); cuffs(s, (204, 178, 84, 6), .955, .990, .034); skin(s, .40, 1.05); pelvis(s, PE, P); legs(s, L, leg(.067, .055, .049, .080)); shoes(s, 'loafer', Q, 1.05)
        if s.lo: return
        cloth(s, T, N_, f_torso, k=.36, loose=.4); [s.ink(T, [(.5 + m * .16, .78), (.5 + m * .27, .77), (.5 + m * .27, .82), (.5 + m * .16, .83), (.5 + m * .16, .78)], 1., .6, '#141730') for m in (1, -1)]; [s.ink(T, [(.5 + m * .13, .42), (.5 + m * .12, 1)], 1., .45, '#141730') for m in (1, -1)]; s.ink(T, [(0, .1), (0, 1)], 1.2, .5); u, v = .655, .40; s.dot(T, u, v, 5.2, '#D8B25A', ry=6.4); s.dot(T, u, v, 4., '#A8323A', ry=5.2); s.ink(T, [(u - .018, v), (u + .018, v)], 1.6, .9, '#F3E6C8'); s.ink(T, [(u, v - .035), (u, v + .035)], 1.6, .9, '#F3E6C8')
        white(s, TE); s.fill((102, 136, 42, 30), '#FFFDF8', 0, .05, .01); s.ink((102, 136, 42, 30), [(0, .04), (1, .04)], 1.4, .4); s.fill((102, 168, 42, 14), N_, .1, .1); s.fill(TI, '#8E2A35', .04, .06); [s.ink(TI, [(-.1, v + .16), (1.1, v - .10)], 3.0, .95, '#E9D9B0') for v in np.linspace(.12, 1.1, 7)]; [s.ink(TI, [(-.1, v + .21), (1.1, v - .05)], 1.2, .9, '#22284A') for v in np.linspace(.12, 1.1, 7)]; s.ink(TI, [(0, .10), (1, .10)], 1.2, .55); s.fill(LP, N_, .16, .06); s.ink(LP, [(.96, 0), (.96, 1)], 1.6, .5, '#4A5280'); s.ink(LP, [(.55, .30), (1, .38)], 1.4, .8, '#12152B'); s.ink(LP, [(.03, 0), (.03, 1)], 1.2, .6, '#12152B'); s.rectf(LP, .96, .98, 1, 1, '#C9A24E')
        s.rectf((98, 196, 4, 4), 0, 0, 1, 1, '#C9A24E'); cloth(s, S, N_); f_sleeve(s, S, .36); [s.dot(S, .92, v, 1.3, '#C9A24E') for v in (.90, .94, .98)]; s.fill((204, 178, 84, 6), WHITE, 0, .05); slacks(s, L, PE, '#2C3150', True, .32, belt='#7A4A2A'); leather(s, Q, '#7A4A2A', '#35210F')
    return s, make

def jacket(s, P, c, sl, tee, gaps, neck=1.196, hem=.79, dip=.012, wide=.95, room=.024):
    """a short jacket that is open over a tee: for four of them"""
    J = loose(P, [(hem, .012, .018, .014), (hem + .03, room, room + .004, room), (.93, room, room, room), (1.10, room * .8, room, room * .9), (1.178, .012, .014, .014), (1.202, .009, .010, .010)]); G = openup(*gaps); torso(s, T, J, hem, neck, gap=G, under=P, ys=None if s.lo else [hem, hem + .018, .86, .94, 1.02, 1.095, 1.145, 1.176, neck]); front(s, TE, loose(P, [(.80, .012, .014, .0), (.90, .010, .012, 0), (1.0, .004, .006, 0), (1.2, 0, 0, 0)]), .795, 1.186, wide, .006, dip=dip); s.lo or rib(s, (60, 198, 60, 2), .059, .056, 1.176, 1.194, tilt=.016); s.area((60, 198, 60, 2))[:] = hexc(tee) * .94; return J
def g10():
    s = lambda lo: Body('g10', lo, sh=.153, arm=1.0, hip=.083)
    def make(s):
        P = build('m', 1.08, .94, .96); N_ = '#232A4C'; Wh = '#F7F3EA'; J = jacket(s, P, N_, N_, Wh, ((.79, .16), (.95, .20), (1.10, .30), (1.196, .56))); stand(s, (60, 136, 84, 24), .080, .070, 1.160, 1.218, .52, .020); sleeves(s, S, sleeve(.058, .965, .053, .036, puff=.04)); pelvis(s, PE, P); legs(s, L, leg(.068, .058, .050, .085, stack=.35)); shoes(s, 'sneaker', Q, 1.08); skin(s, .40, 1.08)
        if s.lo: return
        cloth(s, T, N_, f_torso, k=.36, loose=.5, hem=.10); s.rectf(T, 0, .955, 1, 1, '#1B2040', .8); [s.ink(T, [(.5 + m * q, .0), (.5 + m * p, .5), (.5 + m * p * .85, 1)], 1.6, .9, '#C9CDDA') for m in (1, -1) for q, p in ((.092, .048),)]; [s.ink(T, [(.5 + m * .13, .66), (.5 + m * .17, .84)], 2., .7, '#C9CDDA') for m in (1, -1)]; [s.ink(T, [(.5 + m * .25, .0), (.5 + m * .30, .20)], 2.6, .95, Wh) for m in (1, -1)]
        for i, c in enumerate(('#1D1B1E', '#F0C22E', '#D0333A')): s.rectf(T, .628 + i * .016, .335, .644 + i * .016, .395, c)
        white(s, TE, Wh); s.fill((60, 136, 84, 24), N_, .1, .1); s.ink((60, 136, 84, 24), [(0, .08), (1, .08)], 1.8, .9, Wh); cloth(s, S, N_); f_sleeve(s, S, .36, cuff=.10); [s.ink(S, [(u, .02), (u, .94)], 3.0, .97, Wh) for u in (.70, .79)]; s.rectf(S, 0, .95, 1, 1, '#1B2040', .8); cloth(s, L, N_); f_leg(s, L, .36, .35); [s.ink(L, [(u, 0), (u, 1)], 3.0, .97, Wh) for u in (.70, .79)]; pockets(s, PE, N_, None); s.ink(PE, [(.49, 0), (.49, 1)], 2., .9, Wh); sneaker(s, Q, '#F6F2E9', '#FFFFFF', line='#2A3158', heel='#2A3158')
    return s, make
def college(who, sh, build_, k, legs_, shoe, sz):
    s = lambda lo: Body(who, lo, sh=sh, arm=1.0 if k == 'm' else .97, hip=.083 if k == 'm' else .080)
    def make(s):
        P = build(*build_); N_ = '#262D52'; Wh = '#F5F0E4'; J = jacket(s, P, N_, Wh, Wh, ((.80, .30), (.95, .36), (1.10, .42), (1.19, .66)), 1.190, .80, room=.024 if k == 'm' else .020); stand(s, (60, 136, 84, 16), .078, .068, 1.158, 1.200, .60, .018); belt(s, (60, 154, 84, 14), J, .795, .832, .004); s.U[-1]; sleeves(s, S, sleeve(.062 if k == 'm' else .056, .93, .057 if k == 'm' else .051, .042, puff=.06)); cuffs(s, (60, 170, 84, 12), .905, .965, .034 if k == 'm' else .031); pelvis(s, PE, P); legs(s, L, leg(*legs_, .085, stack=.45)); shoes(s, 'sneaker', Q, sz); skin(s, .40, sz)
        s.lo or [button(s, .46 - .02 * i, y, .0075, (62, 186), J, .004) for i, y in enumerate((1.05, .98, .91, .85))]
        if s.lo: return
        cloth(s, T, N_, f_torso, k=.36, loose=.5); [s.ink(T, [(.5 + m * .115, .0), (.5 + m * .08, .4), (.5 + m * .065, 1)], 1.6, .6, '#141833') for m in (1, -1)]; [s.ink(T, [(.5 + m * .15, .62), (.5 + m * .20, .78)], 3.4, .95, Wh) for m in (1, -1)]; white(s, TE, '#FBF8F1'); u, v = .665, .36; s.ink(T, [(u - .02, v + .04), (u, v - .05), (u + .02, v + .04)], 2.4, .95, Wh); s.ink(T, [(u - .013, v + .01), (u + .013, v + .01)], 2., .95, Wh)
        for r, n in (((60, 136, 84, 16), 28), ((60, 154, 84, 14), 40), ((60, 170, 84, 12), 24)): s.fill(r, N_, .05, .05); [s.rectf(r, 0, a, 1, b, Wh) for a, b in ((.24, .40), (.60, .76))]; ribs(s, r, n, None, .16)
        s.rectf((60, 184, 4, 4), 0, 0, 1, 1, '#E8E2D2'); cloth(s, S, Wh); f_sleeve(s, S, .22, loose=.6); jeans(s, L, PE, '#2A3148', '#8A7A5E', .45, .07, .34); sneaker(s, Q, '#F6F2E9', '#FFFFFF', line='#2A3158', heel='#2A3158')
    return s, make
def g11(): return college('g11', .156, ('m', 1.12, .94, .97), 'm', (.069, .056, .050), 'sneaker', 1.08)
def g12(): return college('g12', .132, ('f', 1.0, .93, 1.04), 'f', (.063, .047, .046), 'sneaker', 1.0)

def g13():
    s = lambda lo: Body('g13', lo, sh=.136, arm=.99, hip=.079)
    def make(s):
        P = build('f', 1.0, .92, .96); V_ = '#32603F'; J = loose(P, [(.755, .012, .018, .014), (.79, .030, .032, .026), (.90, .046, .046, .044), (1.0, .046, .044, .044), (1.10, .024, .030, .028), (1.178, .012, .016, .016), (1.202, .010, .010, .010)]); torso(s, T, J, .755, 1.196, ys=None if s.lo else [.755, .775, .81, .88, .955, 1.03, 1.095, 1.145, 1.176, 1.196]); rib(s, (60, 136, 84, 40), .056, .050, 1.178, 1.256, True); sleeves(s, S, sleeve(.060, .97, .060, .036, puff=.16)); s.lo or cuffs(s, (60, 178, 84, 16), .93, .995, .031); skin(s, .40, .96); pelvis(s, PE, P); legs(s, L, leg(.061, .044, .036, .120)); shoes(s, 'boot', Q, 1.0)
        n = 7; a = np.linspace(-.52, .52, n); s.lo or s.band(np.stack([a, 1.168 - .075 * (1 - np.abs(a) / .52)], -1), .005, (0, 252, 6, 3), 'chest', .010, J)
        if s.lo: return
        cloth(s, T, V_); ribs(s, (0, 0, 204, 120), 46, None, .17); f_torso(s, T, .32, .9, hem=.10); s.rectf(T, 0, .915, 1, 1, '#294E35', .75); s.ink(T, [(0, .915), (1, .915)], 1.2, .5); ribs(s, (0, 125, 204, 11), 60, None, .28); r = (60, 136, 84, 40); s.fill(r, V_, .06, .12); ribs(s, r, 30, None, .26); r = (60, 178, 84, 16); s.fill(r, '#294E35', .05, .05); ribs(s, r, 24, None, .30); cloth(s, S, V_); ribs(s, S, 20, None, .16); f_sleeve(s, S, .32, cuff=.10, loose=1.); s.rectf((0, 252, 6, 3), 0, 0, 1, 1, '#D9A93E'); slacks(s, L, PE, '#2B2830', k=.34, stack=.2); leather(s, Q, '#26222A', '#141216')
    return s, make

def g14():
    s = lambda lo: Body('g14', lo, sh=.130, arm=.98, hip=.080)
    def make(s):
        P = build('f', 1.0, .92, 1.0); C = '#F1E2C6'; Bn = '#5C3B2C'; TT, SS, K, HH, QQ, CO, TR, BE = (0, 0, 204, 110), (204, 0, 84, 130), (288, 0, 96, 256), (0, 112, 60, 40), (62, 112, 64, 50), (128, 112, 60, 40), (204, 134, 40, 60), (0, 154, 60, 12); B_ = loose(P, [(.88, .012, .014, .014), (.96, .020, .022, .022), (1.10, .018, .018, .020), (1.178, .008, .010, .010), (1.202, .006, .006, .006)])
        torso(s, TT, B_, .925, 1.196, lip=(0, .01)); collar(s, CO, .052, .020, .034, .22, .040); sleeves(s, SS, sleeve(.056, .955, .056, .030, puff=.16)); cuffs(s, (204, 196, 84, 10), .925, .985, .030); skin(s, .40, .95, HH); belt(s, BE, B_, .922, .955, -.004)
        skirt(s, K, [(.125, .250, .218, .232, 0), (.24, .238, .205, .220, 0), (.38, .222, .190, .204, 0), (.52, .200, .170, .184, 0), (.66, .176, .148, .162, 0), (.78, .156, .126, .142, 0), (.87, .138, .110, .124, 0), (.94, .114, .096, .098, .002)], n=dense(s.lo, 24, 10), wave=lambda a, y: .030 * np.cos(a * 12) * step(.86, .30, y)); ankles(s, (TR[0] + 10, TR[1] + 10), .20, .030, 'cloth'); shoes(s, 'flat', QQ, .98); s.lo or [button(s, 0, y, .006, (190, 150), B_, .003) for y in (1.12, 1.07, 1.02, .975)]; TL_ = (128, 158, 54, 90); s.band(unwrap([(.86, 1.165), (.72, 1.12), (.62, 1.05), (.57, .97), (.55, .885)][:: (1 if not s.lo else 2)]), .098, TL_, w_body(s), .030, B_) # the end of the scarf hangs in front
        if s.lo: return
        cloth(s, TT, C, f_torso, k=.20, loose=.9); s.ink(TT, [(.5, 0), (.5, 1)], 1., .4); [s.ink(TT, [(.5 + m * .02, .02), (.5 + m * .02, 1)], .8, .25) for m in (1, -1)]; s.fill((188, 148, 4, 4), '#D9C39A', 0, 0); s.fill(CO, '#F8ECD6', 0, .06, .01); s.ink(CO, [(0, .04), (1, .04)], 1.4, .4); s.ink(CO, [(.02, 0), (.02, .5)], 1.1, .35); cloth(s, SS, C); f_sleeve(s, SS, .20, cuff=.14, loose=.9); s.fill((204, 196, 84, 10), '#F8ECD6', .0, .08); [s.ink((204, 196, 84, 10), [(0, v), (1, v)], 1., .4) for v in (.08, .92)]
        s.fill((128, 158, 54, 90), '#8C3543', .06, .14); [s.stroke((128, 158, 54, 90), [(u, -.05), (u + .05, .5), (u, 1.05)], 6, .34) for u in (.22, .5, .8)]; s.ink((128, 158, 54, 90), [(0, .97), (1, .97)], 1.2, .4)
        s.fill(BE, '#4A2E22', .1, .1); s.fill(K, Bn, .06, .14); [s.stroke(K, [(u + .5 / 12, .02), (u + .5 / 12 + .004, .5), (u + .5 / 12, 1.02)], 8, .40, (.10, .02)) for u in np.arange(-1, 12) / 12]; [s.ink(K, [(u + .97 / 12, .03), (u + .97 / 12, 1)], 1.1, .22, '#77513F') for u in np.arange(0, 12) / 12]; hemline(s, K, .985, None); cloth(s, TR, '#3A2A28'); leather(s, QQ, '#6A4230', '#33201A')
    return s, make

def g15():
    s = lambda lo: Body('g15', lo, sh=.128, arm=.99, hip=.080)
    def make(s):
        P = build('f', .97, .88, 1.0, 0, 1.03); N_ = '#232A52'; Go = '#D8A84A'; TT, SS, K, HH, QQ, NB_, BE, CF = (0, 0, 204, 100), (206, 0, 110, 100), (154, 102, 230, 154), (32, 102, 60, 40), (32, 144, 60, 44), (0, 102, 30, 100), (32, 190, 120, 16), (32, 208, 120, 16); B_ = loose(P, [(.88, .010, .010, .012), (.96, .008, .008, .008), (1.10, .012, .014, .014), (1.178, .008, .010, .010), (1.202, .006, .006, .006)])
        torso(s, TT, B_, .925, 1.196, lip=(0, .01)); stand(s, (94, 102, 46, 12), .053, .047, 1.176, 1.214, .10, .014); sleeves(s, SS, [(-.20, .046, .034, .036), (-.07, .054, .045, .032), (.13, .058, .055, .016), (.45, .060, .058), (.62, .066, .066), (.80, .078, .078), (.945, .090, .090)]); s.lo or both(s, lambda V: np.abs(V[:, 0]) + (V[:, 1] < 1.0) * .1 > .45, 2); cuffs(s, CF, .885, .955, .0905, dense(s.lo, 8, 5)); skin(s, .32, .95, HH)
        skirt(s, K, [(.070, .230, .180, .195, 0), (.20, .216, .172, .188, 0), (.36, .196, .160, .174, 0), (.52, .176, .146, .160, 0), (.66, .160, .132, .148, 0), (.78, .147, .118, .132, 0), (.87, .134, .108, .118, 0), (.94, .112, .094, .096, .002)], wave=lambda a, y: .022 * np.cos(a * 6 + 2) * step(.80, .15, y)); belt(s, BE, B_, .914, .966, .013); s.lo or button(s, 0, .940, .020, (BE[0] + 2, BE[1] + 8), B_, .015); shoes(s, 'flat', QQ, .98)
        # the gold border in front, from the neck to the hem
        PP = curve([(.070, .230, .180, .195, 0), (.36, .196, .160, .174, 0), (.66, .160, .132, .148, 0), (.87, .134, .108, .118, 0), (.94, .112, .094, .096, .002)]); s.patch([[(a, y) for a in (-.16, 0, .16)] for y in ((1.180, 1.12, 1.05, .965) if not s.lo else (1.18, .965))], (*NB_[:3], 40), w_body(s), .006, B_); s.patch([[(a * .13 / max(.13, PP(y)[1]) * 1.0, y) for a in (-.20, 0, .20)] for y in ((.915, .80, .66, .52, .36, .20, .075) if not s.lo else (.915, .458, .075))], (*NB_[:3], 80), w_skirt(s), .010, PP, p=2.1)
        if s.lo: return
        def gold(r, n, upright=False): # a band with small leaves and stars, sewn in gold
            s.fill(r, '#1E254A', .0, .0, .01); P_ = (lambda a, b: (b, a)) if upright else (lambda a, b: (a, b)); [s.ink(r, [P_(0, v), P_(1, v)], 1.8, .95, Go) for v in (.10, .90)]
            for i in range(n): u = (i + .5) / n; d = .40 / n; s.ink(r, [P_(u, .26), P_(u + d, .5), P_(u, .74), P_(u - d, .5), P_(u, .26)], 1.3, .95, Go); s.dot(r, *P_(u, .5), 1.4, '#F0CF7E'); s.dot(r, *P_(u + .5 / n, .5), 1.2, Go)
        cloth(s, TT, N_, f_torso, k=.34, loose=.6); [[s.dot(TT, .5 + m * (.06 + .028 * i), .16 + .10 * i, 1.6, Go) for i in range(4)] for m in (1, -1)]; [s.ink(TT, [(.5 + m * .05, .06), (.5 + m * .10, .22), (.5 + m * .13, .44), (.5 + m * .10, .58)], 1.3, .8, Go) for m in (1, -1)]; gold((94, 102, 46, 12), 9); cloth(s, SS, N_); f_sleeve(s, SS, .30, loose=1.); [(s.ink(SS, [(u + m * .022, .16), (u + m * .022, .97)], 1.1, .85, Go), [s.ink(SS, [(u, v), (u + m * .07, v - .05), (u + m * .09, v - .10)], 1.1, .85, Go) for v in np.linspace(.94, .34, 9)]) for u in (.25, .75) for m in (1, -1)]; gold(CF, 14); gold(BE, 14); s.fill(BE, Go, .10, .16, .05); [s.ink(BE, [(0, v), (1, v)], 1.4, .55) for v in (.06, .94)]; [s.dot(BE, u, .5, 2.4, '#8E2F3C', ring='#8A6420') for u in np.linspace(.05, .95, 13)]
        cloth(s, K, N_, f_skirt, k=.30, n=6, wide=16)
        for i in range(13): # tall sewn plants that grow up from the hem, and between them a double line
            u = i / 12
            if i % 2 == 0: [s.ink(K, [(u + m * .006, .02), (u + m * .006, .90)], 1.1, .85, Go) for m in (1, -1)]; [s.dot(K, u, v, 1.0, '#F0CF7E') for v in np.linspace(.08, .86, 12)]; continue
            top = .30; s.ink(K, [(u, .90), (u, top)], 1.5, .95, Go); s.dot(K, u, top - .015, 2.2, '#F0CF7E')
            for j, v in enumerate(np.linspace(.84, top + .06, 8)):
                g = (1 - j / 9) * .030
                for m in (1, -1): s.ink(K, [(u, v), (u + m * g * .6, v - .012), (u + m * g, v - .045), (u + m * g * .75, v - .066), (u + m * g * .45, v - .050)], 1.25, .92, Go); s.dot(K, u + m * g * .98, v - .012, 1.0, '#F0CF7E')
        r = cell(K, 0, 138, 230, 15); gold(r, 20); gold(NB_, 12, True); s.fill(HH, s.info['skin'], .02, .05, .012); leather(s, QQ, '#3A2A44', '#1D1624')
    return s, make

def g16():
    s = lambda lo: Body('g16', lo, sh=.142, arm=.99, hip=.084)
    def make(s):
        P = build('f', 1.02, .92, .98); De = '#435C80'; J = jacket(s, P, De, De, WHITE, ((.77, .52), (.95, .56), (1.10, .56), (1.19, .74)), 1.190, .77, room=.034, wide=1.05); collar(s, (60, 136, 84, 26), .066, .014, .040, .62, .050, y=1.186); belt(s, (60, 164, 84, 10), J, .768, .796, .003); sleeves(s, S, sleeve(.062, .965, .060, .042, puff=.06)); cuffs(s, (60, 176, 84, 12), .905, .97, .043); skin(s, .40, .96); O_ = '#5D5738'; TL = leg(.082, .093, .104, .062, stack=.75, deep=.98); pelvis(s, PE, loose(P, [(.78, .014, .010, .010), (.86, .010, .008, .010), (.985, .0, .0, .0)])); legs(s, L, TL); [pocket(s, q, 1.45, .50, .100, .130, .020, X1, TL) for q in 'lr']; shoes(s, 'chunky', Q, 1.0)
        s.lo or [s.patch([[(m * a, y) for a in (.62, .84, 1.06)] for y in (1.09, 1.062)], (132, 202, 34, 14), w_body(s), .007, J) for m in (1, -1)]; s.lo or [button(s, .60, y, .006, (62, 192), J, .004) for y in (1.05, .98, .91, .84)]
        if s.lo: return
        denim(s, T, De, wash=.0); f_torso(s, T, .28, .7); r = '#D9A866'; [s.stitch(T, [(.5 + m * .165, .40), (.5 + m * .15, .97)], r, 2.4) for m in (1, -1)]; [s.stitch(T, [(.5 + m * .205, .40), (.5 + m * .175, .97)], r, 2.4) for m in (1, -1)]; [s.ink(T, [(.5 + m * .185, .27), (.5 + m * .185, .42), (.5 + m * .215, .46), (.5 + m * .25, .42), (.5 + m * .25, .27)], 1.1, .5) for m in (1, -1)]; [s.ink(T, [(.5 + m * .13, .0), (.5 + m * .115, .5), (.5 + m * .11, 1)], 1.6, .5) for m in (1, -1)]; s.stitch(T, [(0, .20), (.28, .22)], r, 2.4); s.stitch(T, [(1, .20), (.72, .22)], r, 2.4); s.ink(T, [(0, .19), (.28, .21)], 1., .5); s.ink(T, [(1, .19), (.72, .21)], 1., .5)
        white(s, TE); s.ink(TE, [(.5, .08), (.5, 1)], 1., .35); [s.dot(TE, .5, v, 1.5, '#EDE6DA', ring='#A79C90') for v in (.22, .42, .62, .82)]
        for q in ((60, 136, 84, 26), (60, 164, 84, 10), (60, 176, 84, 12), (132, 202, 34, 14)): s.fill(q, '#3B5274', .08, .06); s.ink(q, [(0, .06), (1, .06)], 1.2, .5); s.ink(q, [(0, .94), (1, .94)], 1.2, .5); s.stitch(q, [(0, .20), (1, .20)], r, 2.4)
        s.rectf((60, 190, 4, 4), 0, 0, 1, 1, '#C98A4E'); denim(s, S, De, wash=.0); f_sleeve(s, S, .28, loose=.8); s.stitch(S, [(.27, .05), (.27, .95)], r, 2.4, .8, .6); cloth(s, L, O_); f_leg(s, L, .27, .6, loose=1.); s.ink(L, [(.75, 0), (.75, 1)], 1., .4); s.ink(L, [(.28, .44), (.70, .47)], 1., .3); pockets(s, PE, O_, '#4B4630'); s.fill(X1, O_, .10, .10); s.rectf(X1, 0, 0, 1, .28, '#77704C'); s.ink(X1, [(.02, .02), (.98, .02), (.98, .98), (.02, .98), (.02, .02)], 1.6, .5); s.ink(X1, [(0, .28), (1, .28)], 1.4, .6); s.stitch(X1, [(.05, .23), (.95, .23)], '#4B4630', 2.4); s.dot(X1, .5, .16, 2.4, '#3B3826'); s.ink(X1, [(.5, .30), (.5, .97)], 1.2, .4); sneaker(s, Q, '#EFE6D3', '#F8F3E8', heel='#DCCBAA', gum='#E3D6BC')
    return s, make

def g17():
    s = lambda lo: Body('g17', lo, sh=.136, arm=.97, hip=.079)
    def make(s):
        P = build('f', .98, 1.02, 1.0); J = loose(P, [(.72, .006, .010, .006), (.75, .026, .030, .024), (.86, .042, .042, .040), (1.0, .042, .042, .040), (1.10, .024, .030, .028), (1.178, .012, .016, .016), (1.202, .010, .012, .010)]); K, TR, QQ, HH, PK = (0, 200, 120, 56), (288, 0, 96, 180), (288, 184, 96, 60), (204, 138, 52, 40), (146, 138, 58, 40)
        torso(s, T, J, .72, 1.196, ys=None if s.lo else [.72, .738, .77, .86, .95, 1.03, 1.095, 1.145, 1.176, 1.196]); hood(s, (0, 138, 144, 60), 1.0, .30); sleeves(s, S, sleeve(.062, .97, .062, .034, puff=.16)); s.lo or cuffs(s, (122, 200, 80, 12), .93, .995, .031); skin(s, .40, .95, HH); s.torso = J; s.patch([[(a * w, y) for a in (-1, 0, 1)] for y, w in ((.905, .42), (.86, .62), (.79, .74))], PK, w_body(s), .007); skirt(s, K, [(.585, .206, .178, .188, 0), (.66, .190, .160, .170, 0), (.74, .164, .134, .144, 0), (.80, .146, .116, .126, 0)], wave=lambda a, y: .035 * np.cos(a * 10) * step(.80, .60, y)); shins(s, TR, .72, .05, 1.02, 'cloth', sock=((122, 214, 60, 16), .175, .033)); shoes(s, 'sneaker', QQ, .98)
        s.lo or [s.rod([A(m * .022, 1.158, .070), A(m * .026, 1.12, .112), A(m * .024, 1.06, .128)], .0042, (184, 216), 'chest', 4) for m in (1, -1)]
        if s.lo: return
        def dye(r, cx, cy, turn, asp): # rainbow that turns round one point, as tied and dyed cloth
            a = s.area(r); h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; dx, dy = (X / w - cx) * asp, Y / h - cy; d = np.hypot(dx, dy); q = (np.arctan2(dy, dx) / TAU * 3 + d * turn + .10 * s.noise(h, w, 14)) % 1; C = np.array([hexc(c) for c in ('#D93F6E', '#E8743A', '#F2BC3C', '#3FA37C', '#2F7FB8', '#5B3FA0', '#B03FA0', '#D93F6E')]); i = q * 7; j = np.floor(i).astype(int) % 7; f = step(.15, .85, i - np.floor(i))[..., None]; c = C[j] * (1 - f) + C[j + 1] * f; m = np.clip(.5 + .8 * np.sin(q * TAU * 7) * .3 + .5 * s.noise(h, w, 6), 0, 1)[..., None]; a[:] = c * (1 - .12 * m) + .12 * m * A(1, .98, .94)
        dye(T, .5, .50, 1.5, 1.6); f_torso(s, T, .26, .9, hem=.10); s.rectf(T, 0, .94, 1, 1, '#6B57A8', .55); s.ink(T, [(0, .94), (1, .94)], 1.2, .5); dye(S, .6, .45, 1.6, .7); f_sleeve(s, S, .26, cuff=.1, loose=1.); r = (122, 200, 80, 12); s.fill(r, '#6B57A8', .05, .05); ribs(s, r, 24, None, .25); r = (0, 138, 144, 60); dye(r, .4, .5, 1.4, 1.2); [s.stroke(r, [(u, .15), (u + .10, .42), (u + .30, .70)], 9, .28) for u in (.05, .32, .62)]; s.rectf(r, 0, 0, 1, .16, '#4A3C80', .7, 4); dye(PK, .5, -.4, 1.2, 1.4); s.ink(PK, [(.02, .02), (.98, .02), (.98, .98), (.02, .98), (.02, .02)], 1.6, .5)
        tartan(s, K, '#33262C', (('#1D1620', .30, 9, 1.2), ('#8E3A40', .5, 2.4, 1.6), ('#C9A98A', .68, 1.1, 1.1), ('#4A3540', .10, 5, .9)), 6); [s.stroke(K, [(u, .0), (u + .005, .5), (u, 1)], 6, .34, (.05, .02)) for u in np.linspace(.05, .95, 10)]; hemline(s, K, .97); s.fill(TR, '#25222B', .10, .08); s.stroke(TR, [(.38, .44), (.50, .48), (.62, .44)], 6, .3); r = (122, 214, 60, 16); s.fill(r, WHITE, 0, .1); ribs(s, r, 16, None, .16); s.area((183, 214, 4, 4))[:] = hexc('#F4EFE6'); s.c[:, :] = s.c; sneaker(s, QQ, '#26232A', '#F7F3EA', toe='#F7F3EA', lace='#FFFFFF')
    return s, make

def g18():
    s = lambda lo: Body('g18', lo, sh=.150, arm=1.02, hip=.084)
    def make(s):
        P = build('m', 1.04, .92, .94); Bk = '#2B2930'; J = loose(P, [(.785, .012, .016, .014), (.82, .030, .034, .030), (.95, .032, .034, .032), (1.10, .020, .024, .024), (1.178, .012, .014, .014), (1.202, .010, .010, .010)]); torso(s, T, J, .785, 1.196, ys=None if s.lo else [.785, .803, .84, .92, 1.01, 1.095, 1.145, 1.176, 1.196]); hood(s, HO, .95, .34); sleeves(s, S, sleeve(.060, .965, .056, .036, puff=.10)); s.lo or cuffs(s, (144, 136, 60, 12), .92, .985, .033); s.lo or s.wrap([.742, .80], loose(P, [(.74, .018, .020, .018), (.80, .014, .016, .014)]), (0, 220, 60, 16), 14, w_body(s), half=True, lip=(.004, 0)); skin(s, .40, 1.03); pelvis(s, PE, P); TL = leg(.074, .075, .080, .060, stack=.7, deep=1.0); legs(s, L, TL); shoes(s, 'sneaker', Q, 1.08); s.patch([[(a * w, y) for a in (-1, 0, 1)] for y, w in ((.935, .40), (.89, .56), (.835, .66))], (0, 138, 58, 40), w_body(s), .007, J)
        s.lo or [s.rod([A(m * .022, 1.160, .078), A(m * .028, 1.12, .118), A(m * .026, 1.05, .134)], .0042, (130, 204), 'chest', 4) for m in (1, -1)]
        if s.lo: return
        cloth(s, T, Bk, f_torso, k=.42, loose=.9, hem=.1); s.rectf(T, 0, .95, 1, 1, '#1F1D24', .8); s.ink(T, [(0, .95), (1, .95)], 1.2, .5, '#0E0D11'); s.fill(HO, Bk, .10, .20); [s.stroke(HO, [(u, .15), (u + .10, .42), (u + .30, .70)], 9, .4) for u in (.05, .32, .62)]; s.stroke(HO, [(.02, .30), (.5, .36), (.98, .22)], 8, .42); s.rectf(HO, 0, 0, 1, .16, '#17161B', .8, 4); cloth(s, S, Bk); f_sleeve(s, S, .42, cuff=.1, loose=.9); r = (144, 136, 60, 12); s.fill(r, '#1F1D24', .05, .05); ribs(s, r, 20, '#0E0D11', .4); white(s, (0, 220, 60, 16), lines=False); s.ink((0, 220, 60, 16), [(0, .93), (1, .93)], 1.2, .4); r = (0, 138, 58, 40); s.fill(r, '#302E36', .10, .06); s.ink(r, [(.02, .02), (.98, .02), (.98, .98), (.02, .98), (.02, .02)], 1.6, .6, '#0E0D11'); s.stitch(r, [(.06, .08), (.94, .08)], '#55525E', 2.4); s.area((128, 202, 4, 4))[:] = hexc('#EDE8DE'); jeans(s, L, PE, '#474F60', '#8E7A5C', .6, .16); sneaker(s, Q, '#232127', '#F7F3EA', toe='#F7F3EA', lace='#FFFFFF')
    return s, make

def g19():
    s = lambda lo: Body('g19', lo, sh=.148, arm=.99, hip=.083)
    def make(s):
        P = build('m', 1.0, 1.0, 1.0); J = loose(P, [(.755, .030, .034, .030), (.86, .030, .032, .030), (1.0, .028, .030, .028), (1.10, .020, .024, .022), (1.178, .012, .012, .012), (1.196, .009, .009, .009)]); G = openup((.755, .60), (.95, .52), (1.10, .46), (1.19, .60)); torso(s, T, J, .755, 1.190, gap=G, under=P, ys=None if s.lo else [.755, .80, .88, .96, 1.03, 1.095, 1.145, 1.174, 1.190]); front(s, TE, loose(P, [(.78, .016, .018, .0), (.90, .012, .014, 0), (1.0, .004, .006, 0), (1.2, 0, 0, 0)]), .785, 1.186, 1.05, .006, dip=.012); s.lo or rib(s, (60, 198, 60, 2), .058, .055, 1.176, 1.194, tilt=.016); collar(s, (60, 136, 84, 30), .062, .010, .042, .58, .050, y=1.184); sleeves(s, (204, 0, 84, 90), sleeve(.066, .52, .070, .074)); skin(s, .15, 1.02, (204, 92, 60, 60)); pelvis(s, PE, loose(P, [(.78, .008, .006, .006), (.985, 0, 0, 0)])); TL = leg(.079, .078, .080, .062, stack=.7); legs(s, L, TL); [pocket(s, q, 1.45, .52, .096, .120, .018, X1, TL) for q in 'lr']; shoes(s, 'sneaker', Q, 1.06)
        a = np.linspace(-1.0, 1.0, 9); s.lo or s.band(np.stack([a, 1.166 - .070 * np.cos(a / 1.0 * math.pi / 2)], -1), .007, (0, 252, 6, 3), 'chest', .012, P, 'shine')
        if s.lo: return
        def wild(r, size, seed): # leaves and pieces in warm colours against each other, all over the cloth, whole at the seam
            R = np.random.default_rng(seed); px = s.area(r); h, w = px.shape[:2]; k = w / r[2]; nx, ny = max(3, round(r[2] / size)), max(2, round(r[3] / size)); C = np.array([hexc(c) for c in ('#D9672E', '#E9A02E', '#2B4F8C', '#C93F3C', '#E07A33', '#6A3F8C', '#E4C04A', '#2F6F95', '#B5356A')])
            at = np.array([((i + R.uniform(-.1, 1.1)) / nx * w, (j + R.uniform(-.1, 1.1)) / ny * h) for j in range(ny) for i in range(nx)]); ang = R.uniform(0, math.pi, len(at)); col = np.array([(R.integers(9) + 3 * i) % 9 for i in range(len(at))]); Y, X = np.mgrid[:h, :w]; D_ = np.full((h, w, 2), 1e9); I = np.zeros((h, w), int)
            for i, (cx, cy) in enumerate(at): # long pieces: far one way, short the other
                dx = (X - cx + w / 2) % w - w / 2; dy = Y - cy; p, q = dx * math.cos(ang[i]) + dy * math.sin(ang[i]), -dx * math.sin(ang[i]) + dy * math.cos(ang[i]); d = np.abs(p) * .62 + np.abs(q) * 1.25; near = d < D_[..., 0]; D_[..., 1] = np.where(near, D_[..., 0], np.minimum(D_[..., 1], d)); D_[..., 0] = np.where(near, d, D_[..., 0]); I = np.where(near, i, I)
            px[:] = C[col[I]] * (1 + .07 * s.noise(h, w, 14))[..., None]; edge = np.clip((D_[..., 1] - D_[..., 0]) / (1.5 * k), 0, 1)[..., None]; px[:] = px * (.52 + .48 * edge)
            for i, (cx, cy) in enumerate(at): dx, dy = math.cos(ang[i]) * size * .40, math.sin(ang[i]) * size * .40; s.ink(r, [((cx / k - dx) / r[2], (cy / k - dy) / r[3]), ((cx / k + dx) / r[2], (cy / k + dy) / r[3])], 1., .5, '#F6E2B0' if i % 2 else '#2A1D33')
        wild(T, 17, 3); f_torso(s, T, .26, .8); [s.ink(T, [(.5 + m * .115, .0), (.5 + m * .085, .5), (.5 + m * .10, 1)], 1.8, .5) for m in (1, -1)]; r = (204, 0, 84, 90); wild(r, 17, 5); f_sleeve(s, r, .26, end=.4); s.ink(r, [(0, .94), (1, .94)], 1.4, .5); r = (60, 136, 84, 30); wild(r, 15, 6); s.ink(r, [(0, .95), (1, .95)], 1.4, .5); white(s, TE); s.area((60, 198, 60, 2))[:] = hexc('#EFE9DE'); s.area((0, 251, 8, 5))[:] = hexc('#D3D7DC')
        Ck = '#2D2B33'; Bl = '#4E8FD0'; cloth(s, L, Ck); f_leg(s, L, .40, .6, loose=.9); s.ink(L, [(.75, 0), (.75, 1)], 2.2, .95, Bl); s.ink(L, [(.75, .30), (.60, .40), (.56, .56), (.40, .60), (.24, .56)], 1.8, .9, Bl); pockets(s, PE, Ck, None); s.ink(PE, [(.20, .21), (.30, .52), (.46, .58)], 1.6, .9, Bl); s.fill(X1, '#35333C', .10, .08); s.ink(X1, [(.03, .03), (.97, .03), (.97, .97), (.03, .97), (.03, .03)], 2.4, .9, Bl); s.ink(X1, [(0, .30), (1, .30)], 1.8, .8, '#141318'); s.dot(X1, .5, .18, 2.4, '#C9CDD4'); sneaker(s, Q, '#232127', '#F7F3EA', toe='#F7F3EA', lace='#FFFFFF')
    return s, make

# ------------------------------------------------------------------ who works there
def staff(who, sh, b, top, apr, trou, sleeve_, arm=1., shoe='loafer', shoe_col='#241F24', extra=None, bib=False, cook=False, roll=False):
    s = lambda lo: Body(who, lo, sh=sh, arm=arm, hip=.083 if b[0] == 'm' else .080)
    def make(s):
        fat = b[4] if len(b) > 4 else 0; P = build(*b); J = loose(P, [(.80, .008, .010, .010), (.95, .012, .014, .012), (1.10, .012, .014, .014), (1.178, .008, .010, .010), (1.202, .006, .006, .006)]); AP, BI, TI = (0, 136, 100, 84), (102, 170, 42, 30), (0, 222, 100, 10); torso(s, T, J, .80, 1.196); stand(s, (102, 136, 42, 14), .056, .050, 1.172, 1.214, .10 if not cook else .16, .016); end = .60 if roll else .965; sleeves(s, S, sleeve(*sleeve_[:1], end, *sleeve_[1:], puff=.05)); roll and cuffs(s, (102, 152, 42, 10), .53, .62, sleeve_[1] * .94); skin(s, .23 if roll else .40, 1.03 if b[0] == 'm' else .96); pelvis(s, PE, P); legs(s, L, leg(*trou[1], .080)); shoes(s, shoe, Q, 1.04 if b[0] == 'm' else .98)
        if apr:
            f = fat; q = 1.0 if b[0] == 'm' else .97; TA = [(.350, .178 * q, .150 + f * .3, .150, .004), (.45, .172 * q, .146 + f * .4, .15, .004), (.56, .166 * q, .140 + f * .6, .15, .004), (.68, .160 * q, .134 + f * .8, .14, .004), (.78, .154 * q, .126 + f, .13, .004), (.87, .150 * q + f * .5, .121 + f * 1.05, .128, .003), (.945, .137 * q + f * .5, .113 + f, .112, .002)]; apron(s, AP, TA, 1.55); belt(s, TI, J, .925, .958, .009); bow(s, s.on(math.pi, .942, .014), (146, 202, 20, 40), (150, 206), 1., None, True); bib and s.patch([[(a * w, y) for a in (-1, -.5, 0, .5, 1)[:: (1 if not s.lo else 2)]] for y, w in ((1.115, .62), (1.05, .74), (.955, .95))], BI, w_body(s), .010, J)
            for m in ((1, -1) if bib else ()): s.band(unwrap([(m * .54, 1.105), (m * .60, 1.15), (m * .90, 1.192), (m * 2.0, 1.198), (m * 2.9, 1.186)][:: (1 if not s.lo else 4)]), .020, (168, 202, 8, 40), w_body(s), .010, J)
        if cook and not s.lo: [button(s, m * a, y, .0075, (178, 206), J, .004) for m in (1, -1) for a, y in ((.36, 1.12), (.34, 1.06), (.32, 1.00))]
        if extra: extra(s, P, J)
        if s.lo: return
        c, k = top; cloth(s, T, c, f_torso, k=k, loose=.6); cloth(s, S, c); f_sleeve(s, S, k, elbow=.8 if roll else .52); s.fill((102, 136, 42, 14), c, .08, .02); s.ink((102, 136, 42, 14), [(0, .08), (1, .08)], 1.2, .4); r = (102, 152, 42, 10); s.fill(r, c, .1, .02); [s.ink(r, [(0, v), (1, v)], 1.1, .45) for v in (.08, .92)]
        if cook: [s.ink(T, [(.5 + m * .085, .0), (.5 + m * .075, .5), (.5 + m * .07, 1)], 1., .4) for m in (1,)]; s.ink(T, [(.44, .0), (.452, .06)], 1., .3)
        else: s.ink(T, [(.5, 0), (.5, .7)], 1.1, .5, '#0D0C10' if k > .3 else None); [s.dot(T, .5, v, 1.7, '#4A4650' if k > .3 else '#EDE6DA', ring='#0D0C10' if k > .3 else '#A79C90') for v in (.10, .22, .34)]
        trou[2](s, L, PE) if len(trou) > 2 else slacks(s, L, PE, trou[0], True, .34); leather(s, Q, shoe_col, '#120F12')
        if apr: s.fill(AP, apr, .06, .12); [s.stroke(AP, q, 9, .30) for q in ([(.12, .02), (.20, .30), (.16, .98)], [(.30, .05), (.33, .5), (.30, 1.)], [(.70, .05), (.67, .5), (.70, 1.)], [(.90, .02), (.82, .35), (.85, .98)], [(.05, .10), (.25, .20), (.45, .22)], [(.95, .10), (.75, .20), (.55, .22)])]; s.ink(AP, [(0, .975), (1, .975)], 1., .5); s.ink(AP, [(.34, .30), (.66, .30), (.66, .52), (.34, .52), (.34, .30)], 1., .42); s.ink(AP, [(.5, .30), (.5, .52)], .8, .35); s.fill(BI, apr, .08, .04); s.ink(BI, [(0, .05), (1, .05)], 1.4, .5); s.fill(TI, hexc(apr) * .84, .05, .1); [s.ink(TI, [(0, v), (1, v)], 1., .5) for v in (.06, .94)]; s.fill((146, 202, 20, 40), hexc(apr) * .88, .05, .1); s.fill((168, 202, 8, 40), hexc(apr) * .92, .05, .05)
        s.area((176, 204, 6, 6))[:] = hexc('#3A3640' if cook else '#C9A24E')
    return s, make
def waiter(who, sh, b, trou, sleeve_, arm=1., shoe='loafer', shoe_col='#1F1B20', fold=.17):
    """who serves in the room: a white shirt with a collar, sleeves rolled up twice, a dark waistcoat with four buttons, and a long wine-red apron in two
    halves OVER the trousers (each half goes with its own leg), a clean napkin in the band"""
    man = b[0] == 'm'; WINE, DARK, SHIRT = '#7A2430', '#2A2731', '#F6F2EA'
    SH, AP, TI, NA, CO, RO = (204, 178, 84, 36), (0, 136, 100, 84), (0, 222, 100, 10), (102, 164, 40, 36), (102, 136, 42, 14), (102, 152, 42, 10)
    s = lambda lo: Body(who, lo, sh=sh, arm=arm, hip=.083 if man else .080)
    def make(s):
        P = build(*b); J = loose(P, [(.80, .006, .008, .008), (.95, .008, .010, .009), (1.10, .010, .012, .012), (1.178, .008, .010, .010), (1.202, .006, .006, .006)]); V_ = loose(P, [(.90, .016, .018, .018), (.95, .017, .020, .019), (1.10, .020, .023, .026), (1.145, .020, .021, .026), (1.18, .019, .019, .023), (1.202, .014, .014, .016)])
        torso(s, SH, J, .932, 1.196); collar(s, CO, r=.053 if man else .046, h=.024, wide=.028, gap=.22, point=.036); sleeves(s, S, sleeve(sleeve_[0], .60, *sleeve_[1:], puff=.05)); cuffs(s, RO, .520, .600, sleeve_[1] * .93); s.lo or cuffs(s, RO, .555, .628, sleeve_[1] * .985); skin(s, .23, 1.03 if man else .96); pelvis(s, PE, P); legs(s, L, leg(*trou[1], .058)); shoes(s, shoe, Q, 1.04 if man else .98)
        torso(s, T, V_, .912, 1.186, gap=openup((.90, .012), (1.02, .012), (1.09, .20), (1.176, .60), (1.186, .70)), under=J); s.lo or [button(s, .034, y, .0085, (178, 206), V_, .004) for y in (1.068, 1.034, 1.000, .966)]
        q = 1.0 if man else .965; e = V_(np.array([.945]))[0]; TA = [(.345, .176 * q, .148, .150), (.45, .171 * q, .145, .15), (.56, .166 * q, .140, .15), (.68, .160 * q, .134, .14), (.78, .154 * q, .127, .133), (.87, .148 * q, .121, .128), (.952, e[0] + .007, e[1] + .007, e[2] + .007)]; PA = curve([(*r, 0) for r in TA]); ys = np.array([r[0] for r in TA] if not s.lo else [.345, .56, .78, .952])
        def goes(side):
            def f(V): y = V[:, 1]; h = step(.74, .90, y); k = step(.50, .36, y) * .5; own = .80; o = 'r' if side == 'l' else 'l'; return {'hips': h, 'th' + side: (1 - h) * (1 - k) * own, 'th' + o: (1 - h) * (1 - k) * (1 - own), 'sh' + side: (1 - h) * k * own, 'sh' + o: (1 - h) * k * (1 - own)}
            return f
        for m, side in ((1, 'l'), (-1, 'r')): # the half on top is the left one; the slit is in the middle
            a = m * np.linspace(-.10, 1.58, 7 if not s.lo else 4); G, U = [], []
            for y in ys: w, f, bk, c = PA(y); x, z = oval(a, w, f, bk, 2.2); G.append(np.stack([x, np.full(len(a), y), z + c - (.005 if m < 0 else 0)], -1)); U.append(np.stack([AP[0] + .5 + (a / 1.58 * .5 + .5) * (AP[2] - 1), np.full(len(a), AP[1] + .5 + (ys[-1] - y) / (ys[-1] - ys[0]) * (AP[3] - 1))], -1))
            s.grid(np.stack(G), np.stack(U), goes(side), out=A(0, .7, -.3)); s.lo or both(s, lambda V: V[:, 1] < .66)
        belt(s, TI, V_, .926, .962, .011); bow(s, s.on(math.pi, .944, .016, V_), (146, 202, 20, 40), (150, 206), .9, None, True)
        if not s.lo: # the napkin
            a = np.linspace(.66, 1.12, 4); G, U = [], []
            for i, y in enumerate((.972, .938, .86, .775)): w, f, bk, c = PA(min(y, .952)); d = (.013, .017, .009, .008)[i]; x, z = oval(a + (.0, .0, .03, .05)[i] * (a - .89) * 4, w + d, f + d, bk + d, 2.2); G.append(np.stack([x, y - (a - .66) * (.03 if i == 3 else 0), z], -1)); U.append(np.stack([NA[0] + .5 + np.linspace(0, 1, 4) * (NA[2] - 1), np.full(4, NA[1] + .5 + (.972 - y) / .197 * (NA[3] - 1))], -1))
            s.grid(np.stack(G), np.stack(U), goes('l'), out=A(0, .8, 0))
        if s.lo: return
        cloth(s, SH, SHIRT, None); f_torso(s, SH, fold * .8); s.ink(SH, [(.485, 0), (.485, 1)], .9, .35); s.ink(SH, [(.515, 0), (.515, 1)], .9, .25); [s.dot(SH, .5, v, 1.3, '#E4DCCF', ring='#A79C90') for v in (.12, .32, .52)]
        cloth(s, S, SHIRT); f_sleeve(s, S, fold, elbow=.8); s.fill(CO, SHIRT, .10, .03); [s.ink(CO, [(0, v), (1, v)], 1., .3) for v in (.35, .93)]; s.fill(RO, SHIRT, .08, .06); [s.ink(RO, [(0, v), (1, v)], 1.1, .42) for v in (.08, .92)]; s.ink(RO, [(0, .5), (1, .44)], .8, .25)
        cloth(s, T, DARK, None); f_torso(s, T, .20, loose=.2); [s.ink(T, [(.5 + m * u, y) for u, y in ((.012, .60), (.034, .40), (.115, .04))], 1.6, .6, '#5C5668') for m in (1, -1)]; [s.ink(T, [(.5 + m * .115, 1.), (.5 + m * .105, .66), (.5 + m * .125, .34)], 1.1, .6, '#141218') for m in (1, -1)]; [s.ink(T, [(.5 + m * .070, .80), (.5 + m * .145, .775)], 2.6, .85, '#121015') for m in (1, -1)]; [s.ink(T, [(.5 + m * .070, .785), (.5 + m * .145, .760)], .9, .6, '#5C5668') for m in (1, -1)]; s.ink(T, [(.503, .60), (.503, 1.)], 1.2, .7, '#121015'); [s.ink(T, [(u, .02), (u, 1.)], 1., .5, '#141218') for u in (.012, .988)]
        slacks(s, L, PE, trou[0], True, .34); leather(s, Q, shoe_col, '#120F12')
        s.fill(AP, WINE, .07, .13); [s.stroke(AP, q_, 8, .30) for q_ in ([(.10, .02), (.17, .35), (.13, .98)], [(.26, .04), (.30, .5), (.27, 1.)], [(.40, .10), (.42, .55), (.40, 1.)], [(.60, .10), (.58, .55), (.61, 1.)], [(.74, .04), (.70, .5), (.73, 1.)], [(.90, .02), (.83, .4), (.87, .98)])]; s.ink(AP, [(0, .972), (1, .972)], 1., .5); [s.ink(AP, [(u, 0), (u, 1)], 1.1, .45) for u in (.482, .55)]; [s.ink(AP, p_, .9, .4) for p_ in ([(.62, .14), (.80, .14), (.80, .34), (.62, .34), (.62, .14)],)]
        s.fill(TI, hexc(WINE) * .84, .05, .1); [s.ink(TI, [(0, v), (1, v)], 1., .5) for v in (.06, .94)]; s.fill((146, 202, 20, 40), hexc(WINE) * .88, .05, .1); s.area((176, 204, 6, 6))[:] = hexc('#A79FB0')
        s.fill(NA, '#FBF8F2', .05, .05); [s.stroke(NA, [(u, .14), (u + .03, .55), (u + d_, 1.)], 5, .22) for u, d_ in ((.24, -.05), (.52, .02), (.78, .06))]; s.ink(NA, [(.02, .94), (.98, .94)], .8, .3); s.ink(NA, [(0, .17), (1, .17)], 1., .35)
    return s, make
def s1(): return waiter('s1', .129, ('f', .97, .88, .98), ('#26242B', (.060, .049, .044)), (.052, .050, .040), .98)
def s2(): return waiter('s2', .150, ('m', 1.03, .90, .95), ('#26242B', (.066, .054, .049)), (.060, .055, .044), 1.0)
def s6(): return waiter('s6', .131, ('f', 1.0, .95, 1.03), ('#2B2930', (.063, .051, .046)), (.054, .051, .041), .98)
def s7(): return waiter('s7', .147, ('m', .99, .86, .92), ('#26242B', (.063, .051, .046)), (.057, .052, .042), 1.0)
def s3(): return staff('s3', .156, ('m', 1.06, 1.10, 1.06, .050), ('#F4F0E8', .09), '#E9E2D4', ('#35333D', (.072, .062, .055)), (.064, .060, .052), 1.0, 'clog', bib=False, cook=True, roll=True)
def checked(s, L, PE):
    for r, n in ((L, 9), (PE, 11)):
        s.fill(r, '#E6E2DA', 0, .06, .01); a = s.area(r); h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; q = w / n; m = ((X % q) < q / 2).astype(float) + ((Y % q) < q / 2); a *= np.array([1., .52, .20])[m.astype(int)][..., None] * A(1, 1, 1.04) + A(0, 0, .02)
    f_leg(s, L, .26); s.rectf(PE, 0, 0, 1, .18, '#2B2830'); s.ink(PE, [(.0, .2), (.045, .5), (.03, .9)], .9, .4)
def s4(): return staff('s4', .152, ('m', 1.02, .90, .93), ('#F4F0E8', .17), '#2F2D38', ('#E6E2DA', (.066, .055, .049), checked), (.060, .056, .048), 1.0, 'clog', bib=True, cook=True, roll=True)
def s5():
    VV = (0, 136, 100, 84)
    def vest(s, P, J):
        Q_ = loose(P, [(.79, .018, .020, .022), (.95, .022, .025, .026), (1.10, .023, .026, .030), (1.145, .022, .022, .028), (1.18, .020, .020, .024), (1.202, .014, .014, .016)]); torso(s, VV, Q_, .795, 1.188, gap=openup((.79, .10), (.82, .016), (1.0, .014), (1.09, .24), (1.176, .66), (1.19, .76)), under=J); s.lo or [button(s, .035, y, .0070, (178, 206), Q_, .004) for y in (.985, .930, .875)]
        s.lo or s.rod([A(-.030, 1.184, .066), A(0, 1.180, .072), A(.030, 1.184, .066)], A(.012, .006, .012), (178, 214), 'chest', 5)
        if s.lo: return
        s.fill(VV, '#2A2731', .08, .10); [s.stroke(VV, [(.5 + m * .23, .42), (.5 + m * .16, .60), (.5 + m * .06, .68)], 8, .38) for m in (1, -1)]; [s.ink(VV, [(.5 + m * .10, .74), (.5 + m * .20, .72)], 3, .8, '#121015') for m in (1, -1)]; [s.ink(VV, [(.5 + m * .012, .5), (.5 + m * .16, .02)], 1.4, .5, '#5A5566') for m in (1, -1)]; s.area((176, 212, 6, 6))[:] = hexc('#9A2F3A')
    return staff('s5', .130, ('f', .98, .88, .98), ('#F6F2EA', .17), None, ('#26242B', (.060, .049, .044)), (.054, .051, .036), .98, extra=vest)
ALL = {k: v for k, v in globals().items() if k[0] in 'gs' and k[1:].isdigit()}
