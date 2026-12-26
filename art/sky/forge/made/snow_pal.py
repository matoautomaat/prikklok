"""TUANTUAN, the living snowman: ONE gourd of packed snow (a small belly over a big one, one soft line), a rice bowl upside down for a hat with a plum
twig in its foot ring, a red cord with a brass bell round the waist, short snow arms with bamboo leaves for hands, felt boots, a haw berry for a nose.
All of it is our own shape. In metres; the bowl's foot ring is at 1.05. x = his left, z = where he looks.
His eyes, brows, mouth and blush are NOT in this paint: web/sky/echo/snow/pal.js draws them, so they stay sharp and can feel something.
    FORGE_OUT=<work> python art/sky/forge/forge.py snow_pal      then art/sky/snow/pal.py puts the pack where the game reads it"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 7, .0050, 1024
BONES = """hips - 0 .30 0
chest hips 0 .50 0
head chest 0 .60 0 > 0 .88 0
x_bowl head 0 .860 0 > 0 1.0 0
x_twig x_bowl .02 1.01 0 > .09 1.14 .02
pl1 chest .200 .500 .030
pl2 pl1 .318 .430 .080 > .43 .42 .12
hl1 hips .118 .110 .020 > .118 .03 .15
x_bell chest 0 .560 .200 > 0 .47 .25
x_end chest -.095 .580 -.170 > -.13 .33 -.27
x_nose head 0 .738 .222 > 0 .738 .29"""
PACK = dict(tall=1.235, near=4500, middle=1650, far=560, size=512, quality=80, bones=BONES, soft=3.2, stiff={})
# ---- the snow: one soft line
BIG, SMALL = arr([0, .330, -.004]), arr([0, .745, .004])
EYE = arr([.090, .766, .200])                                                                  # pal.js has the same place
# where a big hand pressed him: middle, how wide, how deep (pal.js bends the light at the same places)
PRESS = [(arr([.205, .335, .215]), .125, .013), (arr([-.150, .215, .255]), .110, .012), (arr([-.285, .400, -.090]), .125, .013), (arr([.120, .300, -.275]), .130, .014)]
def press(P): return [np.exp(-2*np.sum((P-c)**2, 1)/r**2) for c, r, _ in PRESS]
def gourd(): # widest low down, and a waist that is filled: one line from under the bowl to the boots
    g = melt(.115, ball(BIG, (.302, .278, .288)), ball((0, .284, -.003), (.314, .218, .298)), ball((0, .575, 0), (.174, .130, .166)), ball(SMALL, (.234, .208, .224)))
    return Solid(lambda P: g.f(P)+sum(d*w for (_, _, d), w in zip(PRESS, press(P))), g.lo, g.hi)
def body():
    cheeks = both(ball((.120, .694, .152), (.068, .052, .058)), .02); lids = both(ball(EYE-[0, 0, .012], (.036, .048, .022)), .001)
    tip = limb([[0, .915, -.01], [.004, .955, -.008], [.018, .976, .002], [.034, .970, .010]], [.050, .026, .015, .005], n=10)   # a gourd has a stem: his is a lick of snow, under the bowl
    return melt(.030, melt(.055, gourd(), cheeks), lids, tip)
def lumps(P, N):
    """Packed by hands: broad pats, a few flat thumb marks, and a crumbly skin that only shows close by."""
    face = step(.27, .16, np.linalg.norm((P-[0, .74, .22])*[1, 1.2, .8], axis=1)); a = .0075*fbm(P, 6.5, 3, 2)-.0050*dents(P, 7.5, 5); return a*(1-.85*face)+(.0016*fbm(P, 42, 9, 3)-.0014*step(.45, .8, noise(P, 30, 12)))*(1-.55*face)
# ---- the bowl (outline: from the middle of the top, over the foot ring, down to the rim, up again inside)
BOWL = [(0, .150), (.060, .150), (.068, .183), (.086, .183), (.092, .154), (.140, .141), (.184, .104), (.212, .054), (.232, .002), (.2335, -.008), (.222, -.008), (.201, .050), (.174, .095), (.130, .126), (0, .134)]
BAT, BAX, BR = arr([0, .860, -.004]), unit(arr([.085, 1, -.105])), 1.13
PLUMS = [(arr([.072, 1.208, -.006]), .037), (arr([-.070, 1.140, .004]), .034), (arr([.024, 1.122, .008]), .029), (arr([.036, 1.168, -.038]), .031)]   # its open flowers: where, how big
def rope(a, t): return .13*np.sin(3*a-t)
def shape(s):
    S = lambda *a, **k: s.solid(*a, **k)
    S('snow', 'snow', body(), 1570, lumps, deep=True, cell=.0055, dense=1.25, hold=lambda P: np.clip(.9*step(.25, .10, np.linalg.norm((P-[0, .73, .22]), axis=1))+.25*step(.5, .6, P[:, 1]), 0, 1))
    s.wheel('bowl', 'glaze', BOWL, BAT, BAX, BR, sides=20, rows=[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14], bone='x_bowl', dense=1.5, far=(8, [1, 3, 6, 9]))
    # the plum twig stands in the foot ring: one crooked stem, one side shoot, three open flowers, two buds
    B = lambda x, y, z: arr([x-.004, 1.018+y, z-.022]); tw = dict(bone='x_twig')
    s.sweep('twig', 'bark', [B(-.012, .000, 0), B(.012, .050, .004), B(.004, .088, .010), B(.044, .130, .012), B(.064, .180, .004)], [.0125, .0105, .0095, .0075, .004], 5, 6, middle=[0, 2, 4, 5], far=[0, 5], **tw); s.sweep('shoot', 'bark', [B(.006, .078, .008), B(-.030, .104, .020), B(-.058, .108, .016)], [.0075, .006, .003], 4, 3, middle=[0, 2], far=(), **tw)
    for i, ((p, r), w) in enumerate(zip(PLUMS, ((.35, .35, .85), (-.55, .45, .70), (.35, .10, .95), (.3, .3, -.9)))):
        w = unit(arr(w)); u = unit(np.cross([0, 1, .01], w)); v = np.cross(w, u); q = [ball(p+(u*np.cos(a)+v*np.sin(a))*r*.62+w*.004, (r*.46, r*.46, r*.24), (u, v, w)) for a in np.arange(5)*2*np.pi/5+.3]
        S(f'plum{i}', 'plum', melt(.004, *q, ball(p-w*.002, (r*.5, r*.5, r*.2), (u, v, w))), 50, cell=.0024, crumbs=10, dense=1.2, middle=True, far=None if i < 2 else (), **tw)
    for i, p in enumerate((B(.070, .150, .010), B(-.034, .090, .012))): S(f'bud{i}', 'plum', ball(p, .0115), 20, cell=.003, crumbs=8, far=(), **tw)
    # the red cord: twice round, crossing in front; one end over his shoulder down the back, one short end in front, a brass bell between
    def loop(y, R, tilt, lean, at, n=40): a = np.linspace(0, 2*np.pi, n)+at; return np.c_[np.sin(a)*R, y+tilt*np.cos(a)+lean*np.sin(a), np.cos(a)*R*.98]
    twist = lambda t, a: rope(a, t*2*np.pi*11); s.sweep('cord', 'cord', loop(.602, .205, -.010, .014, -2.68), .0290, 6, 22, detail=twist, bone='chest', far=[0, 3, 6, 9, 12, 15, 18, 21]); s.sweep('cord2', 'cord', loop(.566, .217, -.016, -.012, -.24), .0290, 6, 22, detail=twist, bone='chest', far=())
    S('knot', 'cord', melt(.012, ball((-.050, .560, .218), (.036, .031, .027)), ball((-.092, .588, -.200), (.036, .032, .027))), 120, lambda P, N: .003*np.sin((P[:, 0]+P[:, 1])*260), bone='chest', cell=.003)
    s.sweep('tail', 'cord', [[-.094, .582, -.200], [-.112, .520, -.234], [-.124, .455, -.262], [-.130, .395, -.292]], [.021, .020, .019, .018], 5, 5, detail=lambda t, a: rope(a, t*9), bone='x_end', far=[0, 4]); s.sweep('tail2', 'cord', [[-.054, .556, .226], [-.080, .500, .256], [-.094, .440, .286]], [.020, .019, .017], 5, 4, detail=lambda t, a: rope(a, t*7), bone='x_bell', far=())
    fringe = lambda t, a: .10*np.sin(a*7)
    s.sweep('tuft', 'cord', [[-.130, .402, -.290], [-.131, .376, -.300], [-.134, .336, -.308], [-.137, .292, -.312]], [.018, .029, .032, .037], 8, 4, detail=fringe, bone='x_end', far=[0, 3]); s.sweep('tuft2', 'cord', [[-.094, .446, .284], [-.097, .424, .293], [-.102, .394, .300], [-.106, .360, .305]], [.016, .026, .029, .033], 8, 4, detail=fringe, bone='x_bell', far=[0, 3])
    s.wheel('bell', 'brass', [(0, .034), (.010, .034), (.014, .026), (.028, .014), (.036, -.008), (.047, -.030), (.047, -.038), (.034, -.034), (0, -.018)], (.022, .512, .258), (0, 1, .22), sides=10, bone='x_bell', dense=1.3, far=(5, [1, 6])); S('clap', 'brass', ball((.022, .473, .252), .0135), 30, cell=.003, crumbs=10, bone='x_bell', far=())
    # arms: two short sausages of snow; hands: bamboo leaves
    arm = limb([[.150, .505, .020], [.255, .500, .046], [.330, .440, .084]], [.060, .054, .048], n=9); S('arm', 'snow', melt(.02, arm, ball((.334, .436, .086), .054)), 150, lambda P, N: .6*lumps(P+[0, .3, 0], N), both=True, deep=True, bone=None)
    H = arr([.342, .428, .094])
    for i, (d, l, w) in enumerate((((.80, .62, .30), .150, .029), ((1., .02, .38), .175, .032), ((.72, -.66, .42), .150, .029))):
        d = unit(arr(d)); n = unit(arr([.25, .1, -1.])-d*(d @ arr([.25, .1, -1.])))
        s.sweep(f'leaf{i}', 'leaf', [H+d*.030, H+d*(.05+l*.28)+n*.006, H+d*(.05+l*.62)+n*.002, H+d*(.05+l)-n*.016], [.010, w, w*.86, .002], 4, 5, .20, n, both=True, bone='pl2', twin=True, middle=[0, 2, 4], far=[0, 2, 4])
    # felt boots, low, with a thick felt cuff
    b = melt(.022, ball((.120, .052, .118), (.074, .056, .092)), limb([[.116, .045, -.010], [.116, .100, .000]], [.070, .064], n=3), ball((.117, .040, .03), (.070, .046, .090))); sole = Solid(lambda P: .004-P[:, 1], (-.3, 0, -.3), (.3, .3, .3)); S('boot', 'felt', keep(b, sole, .008), 200, lambda P, N: .0012*fbm(P, 60, 4), both=True, bone='hl1', twin=True, cell=.004)
    S('wool', 'wool', ring((.116, .112, .004), .062, .026), 130, lambda P, N: .0045*dents(P, 48, 3), both=True, bone='hl1', twin=True, cell=.004, deep=True)
    # a haw berry: a little ball with its small crown in front
    n = arr([0, .738, .247]); S('berry', 'haw', cut(ball(n, (.0370, .0350, .0350)), ball(n+[0, .004, .0400], .0095), .004), 130, bone='x_nose', cell=.0026, dense=1.5)
def ice(Q, seed, f):
    """Cracked ice: how far a flat place is from the nearest crack (in cells), and a number for the piece it lies in."""
    q = Q*f; i = np.floor(q).astype(int); d1 = np.full(len(q), 9.); d2 = d1.copy(); who = np.zeros(len(q))
    for a in range(9):
        c = i+[a % 3-1, a//3-1]; k = np.c_[c, np.zeros(len(c), int)]; d = np.linalg.norm(q-c-np.c_[hashes(k, seed), hashes(k, seed+1)], axis=1); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); who = np.where(n, hashes(k, seed+2), who); d1 = np.where(n, d, d1)
    return d2-d1, who
def plum(x, y, r):
    """An open plum flower drawn flat: -> how much petal, how much of its heart."""
    a, d = np.arctan2(y, x), np.hypot(x, y)/r; edge = .70+.30*np.abs(np.cos(a*2.5)); return np.clip((edge-d)*9, 0, 1), np.clip((.24-d)*12, 0, 1)
def whole(B):
    """The last dots along every cut in the skin were measured half beside it: they would draw fine cracks over the snow. They take what lies next to them on the body."""
    from scipy.ndimage import binary_erosion; from scipy.spatial import cKDTree; m = B.m.reshape(B.S, B.S) if B.m.dtype == bool else np.isin(np.arange(B.S*B.S), B.m).reshape(B.S, B.S); good = binary_erosion(m, iterations=4).ravel()[np.flatnonzero(m)]; bad = ~good
    who = B.piece; keys = ['near', 'wide', 'pit', 'slope', 'wear', 'hollow', 'crest', 'thin', 'sky']
    for p in np.unique(who):
        g, b = np.flatnonzero(good & (who == p)), np.flatnonzero(bad & (who == p))
        if len(g) > 40 and len(b): i = cKDTree(B.P[g]).query(B.P[b], k=9)[1]; [getattr(B, k).__setitem__(b, np.median(getattr(B, k)[g][i], axis=1)) for k in keys if hasattr(B, k) and np.ndim(getattr(B, k)) == 1]
    # his arms move: under them lies no shade that would stay behind as a mark
    m = np.flatnonzero(B.tris('snow')[B.of] & (B.piece == [q['name'] for q in B.pieces].index('snow'))); q = B.P[m]*B.h; q[:, 0] = np.abs(q[:, 0]); d = np.full(len(q), 9.)
    for a, b in (((.150, .505, .020), (.255, .500, .046)), ((.255, .500, .046), (.330, .440, .084))): a, b = arr(a), arr(b); t = np.clip((q-a) @ (b-a)/((b-a) @ (b-a)), 0, 1); d = np.minimum(d, np.linalg.norm(q-a-t[:, None]*(b-a), axis=1))
    w = np.clip((.150-d)/.045, 0, 1); far = (d > .150) & (d < .22)
    for k in keys:
        if hasattr(B, k) and np.ndim(getattr(B, k)) == 1: X = getattr(B, k); X[m] = X[m]*(1-w)+(np.median(X[m][far]) if k != 'hollow' else 0)*w
def paint(B):
    from coat import hexa, mix, ramp, ss, shut; P, n = B.P*B.h, B.n; whole(B)
    def snow(B, m):                                                                            # white where light falls, blue where it does not; no dots
        v = .62+.30*B.slope[m]+.22*n[m, 1]+.16*(B.fbm(5, 3, m=m)-.5)+.12*(B.wide[m]-.7); c = ramp(v, '#a9c4e4', '#d5e4f4', '#f2f7fc', '#ffffff'); c = mix(c, hexa('#8fb2dc'), .40*B.hollow[m]); low = ss(.30, .06, P[m][:, 1]); c = mix(c, hexa('#b7cfea'), .40*low); c = mix(c, hexa('#a3c0e4'), .34*np.clip(sum(press(P[m])), 0, 1)); return c*shut(B, m, .16)
    def glaze(B, m):                                                                           # blue-and-white: white plum flowers on cracked blue ice; inside white with one blue flower
        q = (P[m]-BAT)/BR; h = q @ BAX; f = q-h[:, None]*BAX; r = np.linalg.norm(f, axis=1); a = np.arctan2(f[:, 0], f[:, 2]); out = ((B.n[m]*f).sum(1)/np.maximum(r, .02)+.9*(B.n[m] @ BAX)) > 0
        s = np.interp(h, [0, .05, .104, .141, .154], [0, .058, .125, .18, .20]); u = a*.155; d, who = ice(np.c_[u, s], 4, 30); blue = ramp(.35+.5*who+.35*(B.fbm(18, 2, m=m)-.5), '#17317c', '#2650ad', '#4d7fd2'); c = mix(blue, hexa('#c9dcf4'), .85*ss(.10, .03, d))
        for k, (a0, s0, r0) in enumerate(((-.12, .088, .036), (.86, .120, .031), (1.62, .076, .036), (2.55, .116, .033), (-2.70, .078, .036), (-1.90, .124, .030), (-1.06, .080, .034))):
            x = (a-a0+np.pi) % (2*np.pi)-np.pi; e, g = plum(x*np.maximum(r, .05), s-s0, r0); c = mix(c, hexa('#f7fbff'), e); c = mix(c, hexa('#2650ad'), .9*g)
        white = hexa('#f4f8fd'); c = mix(c, white, ss(.026, .022, h)); c = mix(c, hexa('#1d3b90'), ss(.0045, .0025, np.abs(h-.0165))); c = mix(c, hexa('#1d3b90'), ss(.004, .001, h)); c = mix(c, white, ss(.146, .150, h)*ss(.120, .100, r)); c = mix(c, hexa('#1d3b90'), ss(.004, .002, np.abs(h-.160))*ss(.075, .080, r)); c = mix(c, hexa('#dccdb6'), ss(.177, .181, h))
        w = np.tile(white, (len(h), 1)); e1 = np.cross([0, 0, 1], BAX); e1 = unit(e1); e2 = np.cross(BAX, e1); e, g = plum(f @ e2, f @ e1, .062); w = mix(w, hexa('#2e5cba'), .92*e); w = mix(w, white, g); w = mix(w, hexa('#2650ad'), ss(.0055, .003, np.abs(h-.026))); w = mix(w, hexa('#cfdced'), .5*ss(.05, .12, h)); c = np.where(out[:, None], c, w); return c*(1+.10*B.slope[m])[:, None]*shut(B, m, .12)
    def cord(B, m): v = .50+.40*B.slope[m]+.30*(B.fbm(26, 4, m=m)-.5)+.08*n[m, 1]; return mix(ramp(v, '#6d0f1c', '#b01d28', '#d93a35', '#f27a5c'), hexa('#4c0a18'), .55*B.hollow[m])*shut(B, m, .26)
    def bark(B, m): return ramp(.4+.5*(B.fbm(40, 5, m=m)-.5)+.3*B.slope[m], '#2a1716', '#54302a', '#8a5a48')
    def petal(B, m): return ramp(.55+.35*B.slope[m]+.3*n[m, 1], '#c22a4e', '#ec5277', '#ff93a6', '#ffc6cc')*shut(B, m, .2)
    def brass(B, m): return ramp(.5+.4*B.slope[m]+.3*n[m, 1]+.3*(B.fbm(20, 5, m=m)-.5), '#6b3f12', '#c08a26', '#f0c04c', '#ffe9a0')*shut(B, m, .25)
    def leaf(B, m): v = .48+.35*(B.fbm(16, 6, m=m)-.5)+.25*n[m, 1]; return ramp(v, '#23512f', '#3f8544', '#77b554', '#b9d978')*shut(B, m, .15)
    def felt(B, m): v = .45+.45*(B.fbm(30, 7, m=m)-.5)+.25*n[m, 1]+.2*B.slope[m]; return ramp(v, '#4a2a26', '#7c4a3c', '#a66b52', '#c89272')*shut(B, m, .25)
    def wool(B, m): return mix(ramp(.5+.4*B.slope[m]+.2*n[m, 1], '#5a322b', '#8d5745', '#b57c60'), hexa('#43241f'), .45*B.hollow[m])*shut(B, m, .2)
    def haw(B, m):
        q = P[m]; v = .50+.25*n[m, 1]+.35*(B.fbm(20, 7, m=m)-.5)-.10*n[m, 0]; c = ramp(v, '#8e1210', '#d42a1c', '#f4552f', '#ff9a63'); d = dents(q, 95, 5); c = mix(c, hexa('#ffd9a8'), .55*ss(.62, .80, d)*(np.hypot(q[:, 0], q[:, 1]-.742) > .016)); return mix(c, hexa('#5a1a10'), .8*ss(.0135, .0085, np.hypot(q[:, 0], q[:, 1]-.742))*(n[m, 2] > 0))
    C = B.base(snow=snow, glaze=glaze, cord=cord, bark=bark, plum=petal, brass=brass, leaf=leaf, felt=felt, wool=wool, haw=haw, seed=3)
    for k, (p, r) in enumerate(PLUMS): m = B.on(f'plum{k}'); d = np.linalg.norm(P[m]-p, axis=1); C[m] = mix(C[m], hexa('#ffe27a'), ss(r*.42, r*.26, d)); C[m] = mix(C[m], hexa('#a51c40'), .5*ss(r*.60, r*.46, d)*ss(r*.34, r*.44, d))
    m = B.on('boot') ; y = P[m][:, 1]; C[m] = mix(C[m], hexa('#3b2430'), .85*ss(.017, .012, y))
    B.shine[B.on('glaze')] = .55; B.shine[B.on('brass')] = .7; B.shine[B.on('haw')] = .55
    return B.lit(C, .16, .16, .12)
