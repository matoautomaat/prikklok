"""The Gongback: a great crab that carried a gate house off on its back. From the owner's book (The Living World, page 13): the large claw taps the
shell, its slam sends a ring, the open joint of that claw is the weak place. Our own version of it: the shell is a gong itself (bronze rings with
studs), a gong hangs in the open gate above its face, a second one is grown into the big claw, and it wears the knocker of the gate as a ring in its jaw.
Everything is made here; nothing from the library or from outside. Every part is hard, so every part has one bone.
    /home/user/tools/paintenv/bin/python art/sky/forge/forge.py art/sky/forge/gongback.py --game"""
import numpy as np
from solid import *
SEED, CELL, SIZE = 11, .0036, 1024
A1, A2, A3, A4 = map(arr, ((.215, .262, .100), (.385, .415, .230), (.470, .125, .355), (.455, 0, .385)))     # its legs: hip, knee, ankle, tip
B1, B2, B3, B4 = map(arr, ((.245, .262, -.015), (.480, .470, -.030), (.615, .130, -.050), (.600, 0, -.056)))
C1, C2, C3, C4 = map(arr, ((.205, .262, -.130), (.375, .430, -.290), (.500, .115, -.420), (.490, 0, -.440)))
L1, L2, L3 = map(arr, ((.205, .285, .175), (.415, .335, .255), (.450, .485, .235))); LF = arr([.375, .700, .235])   # the big claw, on its left
R1, R2, R3 = map(arr, ((-.200, .270, .175), (-.385, .310, .290), (-.365, .195, .395))); RF = arr([-.310, .150, .425]) # the small one
t = lambda v: ' '.join(f'{x:.4f}' for x in v)
PACK = dict(tall=5.5, near=8800, middle=4200, far=1900, size=1024, quality=80, bones=f"""
    hips - 0 .30 -.02
    head hips 0 .31 .15 > 0 .29 .27
    jaw head 0 .235 .16 > 0 .19 .27
    x_house hips 0 .42 -.05 > 0 .85 -.05
    al1 hips {t(A1)}\nal2 al1 {t(A2)}\nal3 al2 {t(A3)} > {t(A4)}\nbl1 hips {t(B1)}\nbl2 bl1 {t(B2)}\nbl3 bl2 {t(B3)} > {t(B4)}\ncl1 hips {t(C1)}\ncl3 cl1 {t(C3)} > {t(C4)}
    pl1 hips {t(L1)}\npl2 pl1 {t(L2)} > {t(L3+[0, .25, 0])}\near_l pl2 {t(LF)} > .23 .82 .25
    pr1 hips {t(R1)}\npr2 pr1 {t(R2)} > {t(R3)}\near_r pr2 {t(RF)} > -.13 .12 .50""")
# ------------------------------------------------------------------ the shell, seen from above: a brow with a notch, four teeth on each side
EDGE = arr([[0, .238], [.040, .262], [.085, .250], [.125, .285], [.165, .245], [.225, .262], [.250, .205], [.315, .195], [.312, .130], [.365, .085], [.335, .030], [.350, -.040], [.300, -.085], [.285, -.160], [.215, -.225], [.110, -.265], [0, -.272]])
EDGE = np.r_[EDGE, (EDGE*[-1, 1])[-2:0:-1]]; rim_of = prism(EDGE, 'xz', (-9, 9)); HUB = arr([0, .42, -.05])
LEAN = spin((0, 0, 1), 5) @ spin((1, 0, 0), -2); H = lambda P: (arr(P)-HUB) @ LEAN.T+HUB                        # the house sank to its right
back_ = lambda P: (P-HUB) @ LEAN+HUB; house = lambda S: moved(S, HUB-LEAN @ HUB, LEAN)
oval = lambda P: np.hypot(P[:, 0]/.345, (P[:, 2]+.010)/.255)                                                    # rings round the middle of the shell: 1 = near the edge
def shell():
    top = keep(ball((0, .205, -.02), (.42, .205, .345)), rim_of, .030); under = ball((0, .150, -.02), (.42, .170, .345)); horns = [limb([a, (arr(a)+arr(b))/2+[0, -.006, 0], b], [r, r*.66, r*.05], n=7) for a, b, r in (([.225, .335, .215], [.315, .375, .300], .034), ([.300, .345, .110], [.415, .405, .150], .036), ([.310, .345, .000], [.425, .420, .005], .034), ([.265, .345, -.140], [.365, .425, -.200], .032))]
    return melt(.016, cut(top, under, .024), *[both(q, 0) for q in horns])
def knob_ring(P, r0, n, w): a = np.arctan2(P[:, 2]+.01, P[:, 0])/(2*np.pi)*n; e = (a-np.round(a))*2*np.pi*r0*.30/n; return np.sqrt(np.clip(1-(np.hypot(e, (oval(P)-r0)*.30)/w)**2, 0, 1))
def on_shell(P, N):
    up = step(.2, .6, N[:, 1]); o = oval(P); band = np.exp(-((o-.86)/.018)**2)+np.exp(-((o-.70)/.018)**2); return up*(.0050*band+.0070*knob_ring(P, .78, 40, .0125))-.0016*dents(P, 20, 2)+.0016*fbm(P, 26, 4)
def warts(P, N): return .0040*step(.55, .85, dents(P, 34, 21))*step(-.3, .3, fbm(P, 7, 22))
def pits(P, N): return .0014*fbm(P, 30, 6)-.0013*dents(P, 26, 5)+.0008*fbm(P, 90, 2)
def rings(P): # gold cuffs on the legs: 1 on a cuff, and how far along it
    o = np.zeros(len(P)); Q = np.abs(P)*[1, 1, 0]+P*[0, 0, 1]
    for a, b, at in ((A1, A2, .80), (B1, B2, .80), (C1, C2, .80), (A2, A3, .24), (B2, B3, .24), (C2, C3, .24)): d = b-a; t = (Q-a) @ d/(d @ d); near = np.linalg.norm(Q-a-t[:, None]*d, axis=1) < .085; o = np.maximum(o, step(.062, .050, np.abs(t-at))*near)
    return o
def bumps(P, N): return .0034*rings(P)+warts(P, N)+pits(P, N)+.0045*np.clip(noise(P, 42, 8)-.35, 0, 1)*step(-.2, .3, N[:, 1])
# ------------------------------------------------------------------ the big claw: flat, seen from the front; spikes along its back
PALM = [ball((.428, .600, .232), (.110, .140, .074)), limb([[.445, .490, .235], [.430, .560, .233]], [.058, .098]), limb([[.455, .640, .232], [.522, .760, .230], [.505, .888, .232], [.392, .972, .242], [.215, .930, .262]], [.092, .090, .078, .054, .003], .66, n=21)]
SPIKES = [([.515, .590, .225], [.590, .625, .215], .030), ([.585, .715, .225], [.668, .775, .215], .032), ([.572, .850, .228], [.645, .940, .220], .030), ([.485, .965, .235], [.520, 1.055, .230], .024), ([.380, 1.005, .240], [.368, 1.062, .240], .015)]
NIP = [limb([[.385, .670, .245], [.300, .678, .258], [.222, .735, .268], [.196, .850, .276]], [.062, .056, .042, .003], .72, n=17)]
G2 = arr([.372, .806, .268]); G1 = arr([0, .537, .118])                                                          # the two gongs
def gong(s, name, at, R, axis, tris=18, **k):
    """Turned on a wheel, light copy too: a clean round edge and a round boss."""
    O = arr([[0, .52], [.13, .50], [.24, .40], [.31, .20], [.36, .14], [.58, .16], [.78, .12], [.84, .17], [.90, .30], [.97, .28], [1, .14], [1, -.62], [.9, -.66], [0, -.60]]); O[:, 1] *= .55; ax = unit(arr(axis)); a0 = unit(np.cross((0, 1, 0), ax)); a1 = np.cross(ax, a0)
    def make(O, n, fine):
        a = np.arange(n)*2*np.pi/n; m = len(O)-2; rr = O[1:-1, 0]; h = O[1:-1, 1]; A, I = np.meshgrid(a, np.arange(m), indexing='ij'); A, I = A.ravel(), I.ravel(); q = np.c_[np.cos(A)*rr[I], np.sin(A)*rr[I], h[I]]; q = np.r_[q, [[0, 0, O[0, 1]], [0, 0, O[-1, 1]]]]
        if fine: b = (A/(2*np.pi)*28) % 1-.5; q[:-2, 2] += np.where(np.abs(rr[I]-.68) < .1, .05*np.sqrt(np.clip(1-((b*2*np.pi*.68/28)/.045)**2-((rr[I]-.68)/.045)**2, 0, 1)), 0)-.012*dents(q[:-2]+at, 5, 3)
        V = arr(at)+R*(q[:, :1]*a0+q[:, 1:2]*a1+q[:, 2:]*ax); i, j = np.meshgrid(np.arange(n), np.arange(m-1), indexing='ij'); u = (i*m+j).ravel(); w = (((i+1) % n)*m+j).ravel(); g = np.arange(n)*m; F = np.r_[np.c_[u, u+1, w], np.c_[w, u+1, w+1], np.c_[g, np.roll(g, -1), np.full(n, n*m)], np.c_[np.roll(g, -1)+m-1, g+m-1, np.full(n, n*m+1)]]; return s.out(V, F)
    t = np.linspace(0, len(O)-1, 150); fine = np.c_[np.interp(t, np.arange(len(O)), O[:, 0]), np.interp(t, np.arange(len(O)), O[:, 1])]; s.put(name, 'bronze', make(fine, 160, True), make(O[[0, 2, 3, 6, 8, 10, 11, 13]], tris, False), dense=1.3, **k)
def scales(P): # the big claw is built of plates that lie over each other, like the fingers of a glove
    L = smooth_line([[.455, .640], [.522, .760], [.505, .888], [.392, .972], [.215, .930]], 200); d, i = Tree(L).query(P[:, :2]); t = i/199*8.5+.35*np.abs(d/.08)**2; return (t % 1)*step(.0, .4, t), i/199
CURLS = [curl((.470, .600), 2.0, .17, -1, 1.0), curl((.385, .545), 2.3, .13, 1, .9), curl((.520, .760), 1.9, .15, 1, 1.0), curl((.455, .905), 2.75, .13, -1, .8), curl((.440, .500), 1.2, .11, -1, .9)]
near_curl = lines_near(CURLS, [[.003, .0075, .007, .005, .003]]*len(CURLS))
def on_claw(P, N): d, w, _ = near_curl(P[:, :2]); up = step(.60, .66, P[:, 1]); return pits(P, N)+.0065*(scales(P)[0]-.5)*up+warts(P, N)+.0050*np.sqrt(np.clip(1-(d/w)**2, 0, 1))*step(.1, .5, N[:, 2])
# ------------------------------------------------------------------ a roof: four hollow slopes with corners that turn up, rows of round tiles
def roof(s, name, mid, top, eave, y1, y0, up, tile=.021, hole=False, **k):
    def at(u, v): # u 0..4 round it, v 0 at the top, 1 at the eave
        side = np.floor(u).astype(int) % 4; q = (u-np.floor(u))*2-1; px = np.select([side == 0, side == 1, side == 2], [q, np.ones_like(q), -q], -np.ones_like(q)); pz = np.select([side == 0, side == 1, side == 2], [np.ones_like(q), -q, -np.ones_like(q)], q); c = np.abs(q)**4; h = (np.outer(1-v, top)+np.outer(v, eave))*(1+.10*c*v**3)[:, None]
        return np.c_[mid[0]+px*h[:, 0], y1+(y0-y1)*(1-(1-v)**1.75)+up*c*v**2.2, mid[1]+pz*h[:, 1]], q*np.where(side % 2, h[:, 1], h[:, 0])
    def make(n, vs, fine):
        u = np.arange(4*n)/n; U, W = np.meshgrid(u, np.arange(len(vs)), indexing='ij'); U = U.ravel(); v, low, r = arr(vs)[W.ravel()].T; P, along = at(U, v)
        if fine: g = np.abs(np.cos(np.pi*along/tile))**.7; course = (v*11) % 1; P[:, 1] += np.where(low == 0, .0062*g+.0030*course*step(0, .05, v), .004*g*(v > .99))
        P[:, 1] -= low; m = len(vs); i, j = np.meshgrid(np.arange(4*n), np.arange(m-1), indexing='ij'); a = (i*m+j).ravel(); b = (((i+1) % (4*n))*m+j).ravel(); F = np.r_[np.c_[a, a+1, b], np.c_[b, a+1, b+1]]; V = P
        if not hole: V = np.r_[P, [[mid[0], y1, mid[1]]]]; a = np.arange(4*n)*m; F = np.r_[F, np.c_[a, np.roll(a, -1), np.full(4*n, len(P))]]
        c = np.cross(V[F[0, 1]]-V[F[0, 0]], V[F[0, 2]]-V[F[0, 0]]); return H(V), F if c[1] > 0 else F[:, ::-1]
    d = np.linspace(0, 1, 100); hi = make(140, [(v, 0, 0) for v in d]+[(1, .013, 0), (.97, .016, 0), (.35, .014, 0)], True); lo = make(6, [(0, 0, 0), (.33, 0, 0), (.68, 0, 0), (1, 0, 0), (1, .013, 0), (.35, .014, 0)], False); s.put(name, 'tile', hi, lo, bone='x_house', **k)
    for i in range(4): # the ridges down to the corners, with a horn at the end
        v = arr([.02, .3, .6, .85, 1]); P, _ = at(np.full(5, i+1e-6), v); P[:, 1] += .010; e = unit(P[-1]-P[-2]); P = np.r_[P, [P[-1]+e*.026+[0, .016, 0], P[-1]+e*.034+[0, .046, 0]]]; s.sweep(f'{name}_hip{i}', 'gilt', H(P), [.0085, .0095, .010, .0115, .0125, .009, .002], 4, 5, detail=lambda t, a: .12*np.sin(t*60), bone='x_house')
    return at
F0, FK = arr([0, .300, .190]), 1.28                                                                            # the face was drawn small: it grows from here
def crate(s, name, stuff, at, half, b=.004, detail=None, **k):
    """A box with a narrow bevel, 44 triangles: its big sides stay flat in the light."""
    from scipy.spatial import ConvexHull; h = arr(half); c = arr([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); V = np.concatenate([c*(h-b*(1-np.eye(3)[i])) for i in range(3)])+at; F = ConvexHull(V).simplices.copy(); n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); w = (n*(V[F].mean(1)-at)).sum(1) < 0; F[w] = F[w][:, ::-1]
    from smithy import polygonize, normals; W, T = polygonize(box(at, half, b), .0035); N = normals(W, T); W = W if detail is None else W+N*detail(W, N)[:, None]; s.put(name, stuff, (H(W), T), (H(V), F), **k)
def shape(s):
    S = lambda *a, **k: s.solid(*a, **k); Hs = 'hips'
    S('shell', 'chitin', shell(), 980, on_shell, bone=Hs, hold=lambda P: step(-.05, -.012, rim_of(P)))
    S('belly', 'under', melt(.03, ball((0, .262, -.02), (.285, .075, .225)), ball((0, .250, .13), (.175, .075, .095))), 260, dense=.55, detail=lambda P, N: -.004*np.abs(np.sin(P[:, 2]*70))**6+pits(P, N), bone=Hs)
    # ---- the face, under the brow of the shell
    big = lambda S: moved(S, F0*(1-FK), size=FK)
    brow = melt(.018, *[limb([[x*.012, .306, .268], [x*.075, .328, .292], [x*.130, .356, .280], [x*.185, .412, .262]], [.020, .025, .019, .003], n=13) for x in (1, -1)], limb([[0, .345, .262], [0, .308, .284], [0, .284, .288]], [.018, .022, .014], n=7))
    S('brow', 'chitin', big(brow), 260, pits, bone='head'); mouth = melt(.01, limb([[-.098, .196, .222], [-.055, .226, .262], [0, .236, .275], [.055, .226, .262], [.098, .196, .222]], [.020, .029, .031, .029, .020]), ball((0, .222, .235), (.075, .030, .05)))
    S('face', 'chitin', big(cut(melt(.022, ball((0, .262, .185), (.135, .070, .082)), both(ball((.098, .245, .205), (.045, .050, .050))), limb([[-.080, .272, .250], [0, .280, .268], [.080, .272, .250]], .022)), mouth, .012)), 400, lambda P, N: pits(P, N)-.005*step(.10, .02, np.abs(P[:, 0]))*step(.3, .26, P[:, 1])*np.abs(np.sin(P[:, 1]*230+np.abs(P[:, 0])*40))**5, dense=1.35, bone='head', hold=lambda P: step(.2, .25, P[:, 2]))
    S('throat', 'maw', big(ball((0, .228, .205), (.090, .040, .050))), 60, bone='head', cell=.005)
    S('eyes', 'gem', big(both(ball((.074, .294, .270), (.0270, .0130, .0170), spin((0, 0, 1), 20).T), 0)), 100, cell=.003, bone='head', crumbs=20, dense=1.6)
    fang = lambda x, y, z, l, r, d=-1: limb([[x, y, z], [x*1.04, y+d*l*.55, z+.010], [x*.95, y+d*l, z+.004]], [r, r*.75, r*.08], n=7)
    S('fangs', 'tooth', big(melt(.0005, *[fang(x, .262-.02*abs(x), .272-.9*x*x*3, l, r) for x, l, r in ((-.056, .040, .0100), (.056, .046, .0100), (-.030, .028, .0080), (.027, .022, .0075), (-.002, .026, .0070))])), 130, cell=.0026, bone='head', crumbs=20)
    S('jaw', 'chitin', big(melt(.012, limb([[-.110, .206, .165], [-.088, .172, .238], [0, .180, .278], [.088, .172, .238], [.110, .206, .165]], [.022, .025, .028, .025, .022], .8, (0, 1, 0)), ball((0, .188, .205), (.075, .020, .060)))), 190, pits, bone='jaw', dense=1.3)
    S('teeth', 'tooth', big(melt(.0005, *[fang(x, .186-.6*abs(x)*(abs(x) > .05)*.25, .272-3*x*x, l, r, 1) for x, l, r in ((-.074, .078, .0135), (.074, .070, .0135), (-.034, .026, .0075), (.036, .024, .0075), (.002, .024, .0070))])), 100, cell=.0026, bone='jaw', crumbs=20)
    for x, n in ((1, 'l'), (-1, 'r')): S('nipper_'+n, 'gilt', big(limb([[x*.128, .262, .235], [x*.142, .222, .285], [x*.112, .182, .315], [x*.066, .172, .318]], [.021, .022, .015, .002], n=17)), 76, pits, bone='jaw', cell=.003)
    S('knocker', 'bronze', big(melt(.004, ring((0, .134, .294), .032, .0062, (0, .12, 1)), ball((0, .168, .294), (.012, .012, .011)))), 120, cell=.003, bone='jaw', crumbs=20)
    # ---- its legs: flat, hard, with a ridge and a spur at the knee
    def leg(n, a, b, c, d, three, r):
        up = unit(np.cross(b-a, c-b)); k1, k2 = (n+'l1', n+'l2') if three else (n+'l1',)*2; w = unit(arr([b[0], 0, b[2]])); v = unit(b-a)
        one = melt(.012, limb([a, a+(b-a)*.4+[0, r*.25, 0], a+(b-a)*.8, b], [r*.80, r*1.30, r*1.06, r*.66], .60, up), limb([b-v*r*.8, b+v*r*.4+[0, r*.4, 0], b+v*r*.7+[0, r*1.6, 0]], [r*.60, r*.42, r*.03], n=7)); m = b+(c-b)*.36+w*r*.45
        two = melt(.012, limb([b, m, b+(c-b)*.78+w*r*.25, c], [r*.62, r*1.05, r*.66, r*.42], .60, up), limb([m+w*r*.5, m+w*r*1.7+[0, -r*.5, 0]], [r*.42, r*.03], n=4))
        S(n+'_thigh', 'chitin', one, 116, bumps, dense=1.0, bone=k1, both=True); S(n+'_shin', 'chitin', two, 116, bumps, dense=1.0, bone=k2, both=True); S(n+'_joint', 'under', ball(b, r*.60), 26, bone=k2, both=True, cell=.004)
        S(n+'_foot', 'gilt', limb([c-unit(c-b)*r*.25, c+(d-c)*.25+w*r*.12, c+(d-c)*.65+w*r*.12, d], [r*.40, r*.56, r*.36, r*.03], .8, up, 9), 46, pits, bone=n+'l3', both=True, cell=.003)
    leg('a', A1, A2, A3, A4, True, .050); leg('b', B1, B2, B3, B4, True, .054); leg('c', C1, C2, C3, C4, False, .049)
    # ---- the big claw
    S('arm', 'chitin', melt(.014, limb([L1, (L1+L2)/2+[0, .012, 0], L2-(L2-L1)*.10], [.056, .082, .058], .85), limb([(L1+L2)/2+[.03, .045, 0], (L1+L2)/2+[.050, .130, .005]], [.030, .003], n=4)), 200, bumps, bone='pl1')
    S('elbow', 'flesh', melt(.02, ball(L2+[.004, .008, 0], (.066, .064, .066)), ball(L2+[.012, .055, -.002], .058)), 150, lambda P, N: -.004*np.abs(np.sin((P[:, 1]+.3*P[:, 0])*190))**2, bone='pl1')
    S('wrist', 'chitin', melt(.010, limb([L2+[.012, .062, 0], L3-[0, .045, 0], L3], [.044, .074, .066], .9), limb([L3+[.04, -.04, 0], L3+[.125, -.030, 0]], [.026, .003], n=4)), 200, bumps, bone='pl2')
    S('cuff', 'gilt', limb([L3+[-.001, -.008, 0], L3+[-.004, .018, 0]], [.080, .084], .84, n=3), 110, lambda P, N: .003*np.abs(np.sin(np.arctan2(P[:, 2]-L3[2], P[:, 0]-L3[0])*7)), bone='pl2')
    S('claw', 'chitin', melt(.030, *PALM), 700, on_claw, bone='pl2', hold=lambda P: .4+.6*step(.75, .9, P[:, 1])); S('spikes', 'gilt', melt(.0005, *[limb([a, (arr(a)*.45+arr(b)*.55)+[0, .004, 0], b], [r, r*.6, r*.06], n=7) for a, b, r in SPIKES]), 130, pits, bone='pl2', cell=.003)
    S('nip', 'chitin', melt(.02, *NIP), 260, pits, bone='ear_l'); gong(s, 'gongclaw', G2, .112, (-.12, .02, 1), bone='pl2')
    # ---- the small one
    S('arm2', 'chitin', melt(.012, limb([R1, (R1+R2)/2+[0, .012, 0], R2], [.036, .050, .040], .85), limb([(R1+R2)/2+[-.02, .035, 0], (R1+R2)/2+[-.035, .082, 0]], [.018, .002], n=4)), 150, bumps, bone='pr1')
    S('elbow2', 'under', ball(R2, .037), 60, bone='pr1', cell=.004); S('claw2', 'chitin', melt(.018, limb([R2+[.004, -.03, .02], R3, [-.310, .125, .425]], [.040, .070, .072], .80), limb([[-.325, .108, .425], [-.250, .052, .470], [-.155, .040, .515], [-.082, .076, .540]], [.056, .044, .029, .003], .8, n=17)), 380, bumps, bone='pr2')
    S('nip2', 'gilt', limb([[-.297, .164, .435], [-.230, .165, .480], [-.150, .138, .520], [-.088, .088, .545]], [.040, .038, .026, .003], .8, n=17), 170, pits, bone='ear_r', cell=.003)
    # ---- the gate house
    h = 'x_house'; w, d = .160, .122; z = HUB[2]; B = lambda at, half, r=.004: box(at, half, r)
    slab = lambda P, N: .002*fbm(P, 40, 3)-.003*step(.05, .0, np.abs(np.sin(P[:, 0]*45))); crate(s, 'floor', 'stone', (0, .412, z), (.200, .024, .165), .006, slab, bone=h); crate(s, 'floor2', 'stone', (0, .438, z), (.178, .012, .146), .005, slab, bone=h)
    S('posts', 'lacquer', house(melt(.0005, *[limb([[x, .445, z+q], [x, .632, z+q]], .0155, n=3) for x in (-w, w) for q in (-d, d)], *[limb([[x, .445, z+d+.004], [x, .632, z+d+.004]], .011, n=3) for x in (-.104, .104)])), 130, bone=h, cell=.0034)
    crate(s, 'beams', 'lacquer', (0, .628, z), (.190, .011, .150), bone=h); crate(s, 'beam', 'lacquer', (0, .604, z+d), (.156, .010, .009), .003, bone=h)
    crate(s, 'wall', 'lattice', (0, .530, z-.030), (w-.012, .095, d-.035), bone=h)
    gong(s, 'gong', H(G1[None])[0], .086, LEAN @ arr([0, -.05, 1]), 16, bone=h)
    for x in (-.034, .034): s.sweep(f'cord{x}', 'lacquer', H([[x, .600, G1[2]], [x*1.1, G1[1]+.066, G1[2]]]), .0045, 4, 2, bone=h)
    roof(s, 'roof', (0, z), (.108, .080), (.262, .218), .712, .630, .058, hole=True, dense=1.25)
    crate(s, 'room', 'lattice', (0, .724, z), (.096, .036, .068), bone=h)
    roof(s, 'roof2', (0, z), (.066, .012), (.180, .148), .860, .754, .050, dense=1.25)
    ridge = [[-.088, .900, z], [-.070, .876, z], [-.035, .863, z], [0, .860, z], [.035, .863, z], [.070, .876, z], [.088, .900, z]]; s.sweep('ridge', 'gilt', H(ridge), [.004, .012, .0125, .012, .0125, .012, .004], 4, 7, 1.3, detail=lambda t, a: .10*np.sin(t*70), bone=h)
    S('jewel', 'gilt', house(turned([[0, 0], [.014, .004], [.010, .014], [.019, .026], [.012, .040], [.004, .050], [.002, .066], [0, .066]], (0, .867, z), round=.0015)), 60, bone=h, cell=.0026, crumbs=20)
    # ---- what hangs from the eaves: small bells at the corners, flowers in between
    bell = lambda x, y, q: turned([[0, .0], [.007, -.002], [.011, -.012], [.012, -.026], [.018, -.036], [.013, -.036], [0, -.03]], H([[x, y, q]])[0], round=.001)
    S('bells', 'bronze', melt(.0005, *[bell(x*.276, .672, z+q*.232) for x in (1, -1) for q in (1, -1)]), 112, cell=.0024, bone=h, crumbs=20)
    r = np.random.default_rng(5); P = [(-.225, .165, .135), (-.180, .165, .100), (-.255, .06, .115), (-.255, -.05, .145), (-.250, -.14, .09), (.215, .165, .080), (.255, .02, .095), (.10, -.262, .10), (-.10, -.262, .13)]
    for i, (x, q, l) in enumerate(P): a = arr([x, .640, z+q+(0.045 if q > .1 else 0)]); e = r.uniform(-.012, .012, 3); s.sweep(f'flower{i}', 'flower', H([a, a+e*.5-[0, l*.35, 0], a+e-[0, l*.72, 0], a+e*1.3-[0, l, 0]]), [.012, .023, .016, .002], 4, 4, detail=lambda t, b: .28*np.sin(t*34+3*np.sin(b*2))*np.sin(b*4+t*9), bone=h)
    C = [((.265, .345, .02), .022), ((.245, .360, .055), .015), ((-.250, .358, -.06), .020), ((-.285, .340, -.03), .014), ((.500, .665, .270), .016), ((.480, .700, .276), .011), ((-.225, .357, .10), .013)]
    cone = lambda p, q: turned([[q, 0], [q*.55, q*1.0], [q*.32, q*1.0], [q*.25, q*.45], [0, q*.4], [0, -.4*q], [q, -.4*q]], p, (p[0]*1.2, .7, p[2]) if p[1] < .5 else (.1, .1, 1)); S('barnacles', 'bone', melt(.0005, *[cone(*c) for c in C[:4]+C[6:]]), 110, lambda P, N: .001*fbm(P, 90, 1), cell=.0026, bone=Hs, crumbs=20); S('barnacles2', 'bone', melt(.0005, *[cone(*c) for c in C[4:6]]), 44, cell=.0026, bone='pl2', crumbs=20)

GOLD = ('#3a2110', '#8a5a22', '#cf9a3e', '#ffe9a6')
def paint(B):
    from coat import SCAN, bronze, gold, wood, hexa, mix, ramp, ss, np, shut; P = B.P*B.h; N = B.fine                          # B.P counts in heights of the body; the recipe's own numbers are B.h times that
    def chitin(B, m):
        low = ss(.26, .06, P[m, 1]); r = B.scan(f'{SCAN}/rust.jpg', .30, 2, m=m); v = .40+.95*(B.fbm(7, 3, m=m)-.5)+.40*(B.fbm(28, 5, m=m)-.5)+.13*r+.26*N[m, 1]+.22*B.slope[m]-.10*low; c = np.zeros((len(P), 3)); c[m] = ramp(v, '#0b0d16', '#1c2439', '#37506b', '#8fa9b4'); c = B.strokes(c, .011, 2.6, .6, seed=3, mask=m)[m]
        c = mix(c, hexa('#1f5a5c'), .45*low*ss(.35, .65, B.fbm(17, 21, m=m))); scar = ss(.80, .90, 1-np.abs(B.fbm(15, 31, 2, m=m)-.5)*7); c = mix(c, hexa('#86a9c4'), .34*scar*ss(.45, .62, B.fbm(6, 33, m=m))); w = warts(P[m], N[m])/.004; c = mix(c, hexa('#8fb4cf'), .55*w*ss(-.3, .5, N[m, 1]+.4)); c = mix(c, hexa('#4a2a5c'), .62*ss(.50, .72, B.fbm(9, 8, m=m))*ss(.4, -.4, N[m, 1])); c = mix(c, hexa('#5f8f9c'), .5*ss(.60, .72, B.fbm(46, 9, m=m))*ss(-.1, .5, N[m, 1])); c = mix(c, hexa('#0a0b12'), .55*B.hollow[m]); return mix(c, hexa('#c3d6d8'), B.wear[m]*.85)*shut(B, m, .4)
    def maw(B, m): return ramp(.35+.5*(B.fbm(16, 4, m=m)-.5)-6*(.262-P[m, 2])*0, '#14060a', '#4a1016', '#8e2a24', '#c0573c')
    def under(B, m): v = .45+.6*(B.fbm(12, 4, m=m)-.5)+.2*B.slope[m]; return ramp(v, '#2a2338', '#5b4a5e', '#97806f', '#cdb893')*shut(B, m, .35)
    def flesh(B, m): v = .50+.55*(B.fbm(16, 4, m=m)-.5)+.35*B.slope[m]; return ramp(v, '#4a1220', '#9a2f33', '#dc6a45', '#ffb27a')*shut(B, m, .3)
    def tile(B, m):
        v = .42+.55*(B.fbm(13, 5, m=m)-.5)+.42*B.slope[m]+.10*(B.fbm(60, 6, m=m)-.5); c = np.zeros((len(P), 3)); c[m] = ramp(v, '#122420', '#24473f', '#477a66', '#93b795'); c = B.strokes(c, .006, 2., .4, seed=5, mask=m)[m]; c = mix(c, ramp(.3+.7*B.fbm(50, 7, m=m), '#33421a', '#6f8430', '#b3bd58'), .85*ss(.52, .66, B.fbm(8, 12, m=m)+.10*N[m, 1])); return mix(c, hexa('#0e1717'), .6*B.hollow[m])*shut(B, m, .35)
    def lacquer(B, m): v = .45+.5*(B.fbm(14, 5, m=m)-.5)+.25*B.slope[m]; return mix(ramp(v, '#2c0c10', '#6d1a1c', '#a8352a', '#d9724c'), hexa('#3b2a22'), .6*ss(.56, .70, B.fbm(26, 2, m=m)))*shut(B, m, .3)
    def stone(B, m): return ramp(.45+.7*(B.fbm(15, 5, m=m)-.5)+.3*B.slope[m], '#23262e', '#4d5358', '#868b85', '#bcbda9')*shut(B, m, .3)
    def flower(B, m): return ramp(.40+.8*(B.fbm(40, 5, m=m)-.5)+.4*B.slope[m]+.9*(ss(.45, .64, back_(P[m])[:, 1])-.5), '#4a2a7a', '#7d50b8', '#b48ae0', '#ecd6f6')*shut(B, m, .2)
    def bone(B, m): return ramp(.55+.6*(B.fbm(30, 5, m=m)-.5)+.3*B.slope[m], '#4a4540', '#8f8676', '#cfc4a8', '#f0e8d0')*shut(B, m, .35)
    def gem(B, m):
        q = (P[m]-F0)/FK+F0; x = np.abs(q[:, 0])-.072; d = np.hypot(x/.0055, (q[:, 1]-.293)/.015); return mix(ramp(1-np.hypot(x/.030, (q[:, 1]-.293)/.016), '#a82a10', '#f0701c', '#ffc23c', '#fff0a0'), hexa('#160606'), ss(1., .72, d))
    def lattice(B, m):
        q = back_(P[m]); wide = np.abs(N[m, 0]) > .6; a = np.where(wide, q[:, 2]-HUB[2], q[:, 0]); y = q[:, 1]; room = y > .66; front = (N[m, 2] > .5) & ~room; k = np.where(room, 58, 44); bar = lambda x: ss(.86, .95, np.abs(np.cos(x*np.pi))); lo, hi = np.where(room, .70, .505), np.where(room, .75, .605); win = (y > lo) & (y < hi) & (np.abs(np.abs(a)-.062*~room*~wide) < np.where(room, .2, .05)); f = np.maximum(bar(a*k), bar((y-lo)*k*.8)); f = np.where(win, f, 1)
        paper = ramp(.62-np.abs(y-(lo+hi)/2)*6+.3*(B.fbm(22, 3, m=m)-.5), '#8a3a18', '#e0893a', '#ffdf98'); wood_ = ramp(.35+.5*(B.fbm(30, 3, m=m)-.5)+.12*np.sin(a*320)+.10*(np.abs(y-lo+.008) < .005)+.10*(np.abs(y-hi-.008) < .005), '#1c0c0e', '#4c1c18', '#8a3c28'); c = mix(paper, wood_, f); dark = ramp(.4+.3*B.fbm(20, 3, m=m), '#0e0c12', '#241c22', '#3a2a28'); c = np.where(front[:, None], dark, c)
        B.glow[np.nonzero(m)[0]] = np.where((np.abs(N[m, 1]) < .5) & win & ~front, .65*(1-f), 0); return c
    C = B.base(maw=maw, chitin=chitin, under=under, flesh=flesh, tile=tile, lacquer=lacquer, stone=stone, flower=flower, bone=bone, gem=gem, lattice=lattice, gilt=dict(like='gold', cols=GOLD), bronze=lambda B, m: gold(B, m, ('#46290f', '#96652a', '#d8a248', '#fff0b4'), 6), seed=3)
    # green rust in the hollows of what is gilt and bronze
    m = B.on('gilt', 'bronze'); C[m] = mix(C[m], ramp(.3+.6*B.fbm(20, 3, m=m), '#1d3a34', '#3f7566', '#7fb39c'), .75*ss(.52, .68, B.fbm(10, 14, m=m)+.18*B.hollow[m]-.10*B.slope[m]))
    # the rings of the shell, and the lip of its edge
    m = B.on('shell') & (N[:, 1] > .15); o = oval(P); up = np.maximum(np.exp(-((o-.86)/.020)**2), np.exp(-((o-.70)/.020)**2)); band = (np.abs(o-.78) < .10) & m; C[band] = mix(C[band], ramp(.32+.5*B.fbm(18, 3, m=band)+.3*B.slope[band], '#2a1d18', '#6f4c28', '#b1833f', '#e6c377'), .92); k = m & (np.maximum(up, knob_ring(P, .78, 40, .0125)) > .4); C[k] = mix(C[k], hexa('#f0cf86'), .55); e = m & (np.abs(np.abs(o-.78)-.10) < .012); C[e] = mix(C[e], hexa('#0c0f1c'), .7)
    side = B.on('shell') & (np.abs(N[:, 1]) < .62) & (P[:, 2] < .16); a = np.arctan2(P[:, 2]+.01, P[:, 0])/(2*np.pi)*44; e = (a % 1-.5)*2*np.pi*.32/44; y0 = .292; g = np.maximum(ss(.0150, .0135, np.hypot(e, P[:, 1]-y0))*ss(.0075, .009, np.hypot(e, P[:, 1]-y0)), ss(.0050, .004, np.hypot(e, P[:, 1]-y0))); g = np.maximum(g, ss(.0045, .003, np.abs(np.abs(P[:, 1]-y0)-.024))); C[side] = mix(C[side], ramp(.4+.5*B.fbm(24, 6, m=side), '#6a4520', '#b0813c', '#f0d08a'), .9*g[side])
    lip = B.on('shell') & (rim_of(P) > -.016); C[lip] = mix(C[lip], ramp(.35+.6*B.fbm(24, 6, m=lip), *GOLD), .85)
    m = B.on('chitin') & ~B.on('shell', 'claw', 'nip', 'face', 'jaw', 'brow', 'arm', 'arm2', 'wrist', 'claw2'); Q = np.abs(P)*[1, 1, 0]+P*[0, 0, 1]
    for n, a, b, at in (('a_thigh', A1, A2, .80), ('b_thigh', B1, B2, .80), ('c_thigh', C1, C2, .80), ('a_shin', A2, A3, .24), ('b_shin', B2, B3, .24), ('c_shin', C2, C3, .24)): # a cuff of gold with two raised lines, on its own leg only
        k = B.on(n) & m; d = b-a; t = np.abs((Q[k]-a) @ d/(d @ d)-at)*np.linalg.norm(d); w = .0135; c = mix(C[k], hexa('#0a0c16'), .75*ss(w+.007, w+.002, t)); band = ramp(.30+.45*B.fbm(24, 6, m=k)+.35*B.slope[k]+.32*ss(.0035, .001, np.abs(t-.0095))-.30*ss(.0030, .001, np.abs(t-.0055)), *GOLD); C[k] = mix(c, band, ss(w+.0015, w-.0005, t))
        c = C[k]; far = ((Q[k]-a) @ d/(d @ d)); C[k] = mix(c, hexa('#0b0d18'), .30*ss(.35, .0, far)*(n[2] == 't'))   # dark where the leg goes under the shell
    m = B.on('claw') & (P[:, 1] > .62); u, _ = scales(P[m]); C[m] = mix(C[m]*(1-.45*ss(.16, .0, u))[:, None], hexa('#9db7c6'), .45*ss(.86, .98, u))
    # the points of the claws and of the brow: worn to horn
    for n, tip in (('nip', (.196, .850, .276)), ('claw', (.215, .930, .262)), ('claw2', (-.082, .076, .540))): m = B.on(n); C[m] = mix(C[m], ramp(.35+.6*B.fbm(26, 3, m=m), '#8d7a5c', '#d8c49a', '#f5e8c8'), .85*ss(.105, .03, np.linalg.norm(P[m]-arr(tip), axis=1)))
    m = B.on('brow'); C[m] = mix(C[m], ramp(.35+.6*B.fbm(26, 3, m=m), '#6a4520', '#b98a40', '#ffe3a0'), .85*ss(.150, .215, np.abs(P[m, 0])))
    # a gold hem along the back of the big claw
    m = B.on('claw') & (P[:, 1] > .60); L = smooth_line([[.455, .640], [.522, .760], [.505, .888], [.392, .972], [.215, .930]], 120); R = np.interp(np.linspace(0, 1, 120), np.linspace(0, 1, 5), [.092, .090, .078, .054, .010]); q = P[m][:, :2]; i = np.argmin(((q[:, None]-L[None])**2).sum(-1), 1); T = unit(np.gradient(L, axis=0))[i]; e = (q-L[i]); out = (e[:, 0]*T[:, 1]-e[:, 1]*T[:, 0])/R[i]; hem = ss(.66, .70, out); c = mix(C[m], ramp(.38+.5*B.fbm(24, 6, m=m)+.3*B.slope[m], *GOLD), .9*hem); C[m] = mix(c, hexa('#0c0f1c'), .75*ss(.05, .02, np.abs(out-.65)))
    # gold clouds on the big claw, a gold line along its edge
    m = B.on('claw') & (N[:, 2] > .05); d, w, _ = near_curl(P[:, :2]); C[m] = mix(mix(C[m], hexa('#080a12'), .7*ss(w+.006, w+.002, d)[m]), ramp(.42+.4*B.fbm(24, 6, m=m)+.35*B.slope[m], *GOLD), ss(w+.001, w-.001, d)[m])
    # the gongs: bright where they are struck, dark circles
    for at, ax, R, name in ((G2, unit(arr([-.12, .02, 1])), .112, 'gongclaw'), (H(G1[None])[0], LEAN @ unit(arr([0, -.05, 1])), .086, 'gong')):
        m = B.on(name); q = P[m]-at; r = np.linalg.norm(q-(q @ ax)[:, None]*ax, axis=1)/R; f = q @ ax > -.01; c = C[m]; c = mix(c, ramp(.45+.4*B.fbm(16, 4, m=m)+.3*B.slope[m], '#8a5a24', '#dba648', '#fff0b4'), .8*ss(.30, .20, r)*f); c = mix(c, hexa('#2a1a10'), .7*f*np.maximum(ss(.035, .01, np.abs(r-.34)), ss(.03, .01, np.abs(r-.80)))); C[m] = c
    m = B.on('gem'); B.glow[m] = .8; m = B.on('elbow'); B.glow[m] = .30; B.shine[B.on('bronze')] = .75; B.shine[B.on('gilt')] = .5; B.shine[B.on('chitin')] = .16; return B.lit(C)
