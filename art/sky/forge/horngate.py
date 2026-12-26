"""The Horned Gate, 牛角关: the way into the kingdom of Warlord Ashyoke. Black timber, iron out of his own slag, and over it the skull of the first bull with
the two largest horns there ever were. Under its jaw hangs a bronze bell of a man's height, dented by everybody who ever wanted to come in.
Everything is made here; nothing from the library or from outside (the two scans in the paint are those of ../paint_forge, CC0). The signs on the stone are drawn by hand.
    /home/user/tools/paintenv/bin/python art/sky/forge/horngate.py --game        -> web/sky/assets/peak/horngate.pack      (--from paint, --from pack, --fast)

WHAT IS IN THE PACK. Metres, y up, the ground = 0, the front (where you come from) looks to +z. Each also as <name>_light, for tier low and for far away.
  name            wide  high  deep    its own zero point
  gate            11.1  10.6   3.9    the middle of the threshold. Free between the posts: 5.4 wide (x -2.7..2.7), 5.6 high; the timber is 9 wide, the horns reach further. No leaves, no bell in it
  gate_leaf_l      2.7   5.6   0.4    its hinge, on the ground: put it at x -2.68, z -.20 of the gate; it runs from there to the middle. Turn y by +angle: opens to the back (away from you)
  gate_leaf_r      2.7   5.6   0.4    the same for the other side: at x +2.68, z -.20; opens to the back with -angle
  gate_bell        1.6   2.3   1.2    the hook it hangs on: put it at (0, 5.92, .62) of the gate and swing it round x
  palisade         3.2   4.1   1.6    the middle, on the ground; the next piece stands 3.0 further
  outpost          2.4   5.2   2.3    the outer gate: one post, bull skull on it; put two of them, 5 to 7 m apart
  platform         4.0   5.8   4.1    the watch platform, the middle of its foot; the floor is 3.3 high (x -1.7..1.7, z -1.7..1.4); the ladder is at the back
  banner           2.1   5.7   1.4    the foot of its pole
  banner_cloth     1.4   3.2   0.2    the bar it hangs on: put it at (0, 5.05, .16) of the banner, or anywhere on a wall; let it swing round x. Seen from both sides
  brazier          1.3   1.5   1.3    the middle of its foot; the fire burns from y 1.4 up
  rack             3.0   3.5   1.2    the middle, on the ground: three cleaver polearms (the blade of mooguard.py)
  heap             3.2   1.5   3.0    hay and bones, the middle, on the ground
  stone            2.7   3.6   2.0    the boundary stone with its two boulders, the middle, on the ground; 牛角关 stands on its front
Ember in the picture shines by itself: echo/peak_gate_models.js does that, and opens the pack."""
import sys, numpy as np
from solid import *
SEED, CELL, SIZE, QUALITY = 11, .0055, 1024, 84
X, Y, Z = np.eye(3)
NAMES = ['beam', 'log', 'plank', 'plank2', 'shaft', 'strap', 'clasp', 'cuff', 'horn', 'spike', 'skull', 'bell', 'bellin', 'mask', 'slag', 'slag2', 'cloth', 'hide', 'bowl', 'coals', 'blade', 'hay', 'straw', 'bone', 'rib', 'lash', 'stele']
HARD = {'beam', 'plank', 'plank2', 'strap', 'clasp', 'slag', 'slag2', 'mask', 'blade', 'stele'}

# ------------------------------------------------------------------ his sign: a bull that is a yoke. Half of it, x from the middle; it fills x -1..1, y -.86..1.04
SIGN = arr([[0, .34], [.13, .40], [.20, .29], [.48, .27], [.70, .40], [.78, .64], [.66, 1.04], [.93, .80], [1.0, .48], [.88, .17], [.60, .01], [.66, -.10], [.50, -.16], [.33, -.07], [.27, -.17], [.19, -.50], [.24, -.66], [.14, -.83], [0, -.86]])
EYE = arr([[.055, -.045], [.235, .105], [.225, .015], [.10, -.085]]); NOSE = arr([[.055, -.66], [.15, -.60], [.13, -.70], [.07, -.73]])
half = lambda q: np.c_[np.abs(q[:, 0]), q[:, 1]]
def sign(q):
    """How far a place is from the sign, below 0 = in it; and how far from its eyes and nostrils."""
    h = half(q); O = np.r_[SIGN, SIGN[::-1][:]*[-1, 1]]; return flat_far(O, q), np.minimum(flat_far(EYE, h), flat_far(NOSE, h))
# the three signs, stroke by stroke, each in a square 0..1 (y up): points and how wide the brush is there
NIU = [([(.31, .95), (.25, .78), (.13, .62)], (.11, .08, .02)), ([(.22, .73), (.80, .75)], (.07, .11)), ([(.05, .43), (.95, .45)], (.08, .12)), ([(.52, .97), (.53, .5), (.52, .01)], (.11, .10, .05))]
JIAO = [([(.42, .99), (.33, .83), (.15, .67)], (.11, .08, .02)), ([(.36, .85), (.68, .86), (.55, .70)], (.06, .10, .04)), ([(.26, .68), (.26, .32), (.08, .02)], (.09, .09, .02)), ([(.26, .68), (.82, .69), (.81, .07), (.68, .11)], (.07, .11, .10, .03)), ([(.27, .49), (.80, .49)], (.06, .07)), ([(.26, .29), (.80, .29)], (.06, .07)), ([(.54, .68), (.54, .08)], (.08, .05))]
GUAN = [([(.27, .97), (.38, .79)], (.04, .12)), ([(.75, .99), (.60, .78)], (.12, .03)), ([(.20, .71), (.80, .73)], (.07, .11)), ([(.06, .45), (.95, .47)], (.08, .12)), ([(.50, .72), (.47, .40), (.07, .03)], (.10, .10, .02)), ([(.52, .43), (.70, .18), (.97, .04)], (.05, .12, .05))]
def signs(q):
    """牛角关 from top to bottom on the stone, q = places in it (units of the recipe): how deep in a stroke, 0..1"""
    L, W = [], []
    for g, y0 in ((NIU, .338), (JIAO, .211), (GUAN, .084)):
        for p, w in g: L.append(smooth_line(arr(p), 14)*[.120, .110]+[-.060, y0]); W.append(np.interp(np.linspace(0, 1, 14), np.linspace(0, 1, len(w)), w)*.120*.66)
    d, w, _ = lines_near(L, W, .0015)(q); return step(1.12, .72, d/w), d/w

# ------------------------------------------------------------------ the pieces (one unit = 4 metres)
crooked = lambda a, f, s: (lambda y: (1+a*np.sin(y*f+s), a*.10*np.sin(y*f*.7+s*2), a*.10*np.cos(y*f*.6+s)))
def axe(P, N, much=.0045, f=(20, 9, 20), seed=0): return -much*dents(P*arr(f), 1, seed)-much*.8*step(.58, .86, ridge(P*[34, 2.2, 34], 1, seed+3, 2))+much*.25*fbm(P*[60, 6, 60], 1, seed)   # the marks of the axe, and what split while it dried
def rivets(P, at, r=.0085): d = np.min([np.linalg.norm(P-arr(q), axis=1) for q in at], 0); return .0075*np.sqrt(np.clip(1-(d/r)**2, 0, 1))
def section(w, d, c=.16): c = min(w, d)*c*2; return [(w-c, d), (-w+c, d), (-w, d-c), (-w, -d+c), (-w+c, -d), (w-c, -d), (w, -d+c), (w, d-c)]
def oval(u, a, b, p=2.6): t = u*2*np.pi; c, s = np.cos(t), np.sin(t); k = (np.abs(c)**p+np.abs(s)**p)**(-1/p); return c*k*a, s*k*b
def hull(planes, k=.006, room=.3):
    N = unit(arr([p[0] for p in planes])); D = arr([p[1] for p in planes])
    def f(P): x = P @ N.T-D; m = x.max(1); return m+k*np.log(np.exp((x-m[:, None])/k).sum(1))
    return Solid(f, -arr([room]*3), arr([room]*3))
def rock(seed, r, n=15): g = np.random.default_rng(seed); d = unit(g.normal(size=(n, 3))); return hull([(q, r*g.uniform(.72, 1.06)) for q in d]+[((0, -1, 0), r*.62)], .004, r*1.7)
HORN = arr([[0, 0, 0], [.18, .022, .035], [.42, -.045, .075], [.66, -.005, .075], [.83, .165, .055], [.868, .38, .03], [.79, .60, .02], [.655, .745, .03]]); HR = [.128, .122, .112, .098, .081, .060, .036, .006]
def skull():
    """The first bull: a broad brow, sockets that look at you from under it, a long nose with two holes, a row of teeth."""
    b = melt(.05, ball((0, .10, -.02), (.175, .13, .13)), limb([(-.17, .135, .035), (0, .155, .075), (.17, .135, .035)], [.058, .064, .058], n=9), limb([(0, .06, .04), (0, -.10, .085), (0, -.245, .10)], [.120, .092, .080], .80, n=9), both(limb([(.17, .06, .02), (.150, -.03, .065), (.085, -.12, .075)], [.044, .040, .030], n=8), .01), both(limb([(.055, -.13, .12), (.060, -.25, .128), (.040, -.30, .115)], [.040, .040, .026], n=7), .02), both(ball((.205, .135, 0), (.075, .062, .065)), .01))
    eye = both(ball((.112, .038, .150), (.056, .034, .085), [unit(arr([1, .42, 0])), unit(arr([-.42, 1, 0])), Z]), .001); nose = both(ball((.032, -.205, .185), (.019, .055, .050), [unit(arr([1, -.25, 0])), unit(arr([.25, 1, 0])), Z]), .001); return cut(cut(cut(b, eye, .012), nose, .010), box((0, .0, -.18), (.5, .5, .085)), .004)
BR = lambda y: np.interp(y, [-.455, -.445, -.40, -.30, -.16, -.075, -.035, -.012], [.200, .204, .187, .176, .160, .140, .105, .045])
def bell(u, y): x, z = oval(u, 1., .72, 2.5); r = BR(y); return x*r-.030*np.exp(-(((u % 1)-.09)/.055)**2-((y+.33)/.075)**2)-.012*np.sin(y*9), z*r-.026*np.exp(-(((u % 1)-.33)/.05)**2-((y+.17)/.05)**2)+.022*np.exp(-(((u % 1)-.70)/.06)**2-((y+.30)/.08)**2)
def bell_fine(P, N):
    q = np.c_[P[:, 0], P[:, 1]+.262]/.098; d, e = sign(q); front = step(.2, .6, N[:, 2]); s = front*(.0055*step(.05, -.03, d)*step(-.02, .05, e)); y = P[:, 1]
    return s+.005*np.exp(-((y+.405)/.007)**2)+.004*np.exp(-((y+.385)/.004)**2)+.005*np.exp(-((y+.125)/.006)**2)-.0035*dents(P, 17, 4)-.0012*dents(P, 44, 6)+.0006*fbm(P, 60, 2)+rivets(np.c_[np.abs(P[:, 0])*0+P[:, 2], P[:, 1]], [(0, -.16), (0, -.21), (0, -.26), (0, -.31), (0, -.36)], .0085)*(np.abs(N[:, 0]) > .7)
def plate(s, O, t=.012, bev=.013):
    """The right half of the sign as an iron plate: drawn by hand, for a reducer would eat it."""
    from mathutils.geometry import tessellate_polygon; from mathutils import Vector; n = len(O); c = O.mean(0); I = O.copy(); j = np.arange(n); k = np.roll(j, -1); a = unit(np.roll(O, -1, 0)-O); b = unit(O-np.roll(O, 1, 0)); w = unit(np.c_[a[:, 1]+b[:, 1], -a[:, 0]-b[:, 0]]); w = w*np.sign(np.cross(np.r_[O, O[:1]][:-1], np.r_[O, O[:1]][1:]).sum()) ; I = O-w*bev*np.clip(1/np.clip((w*np.c_[a[:, 1], -a[:, 0]]).sum(1), .5, 1), 1, 2)[:, None]*1.; I[np.abs(O[:, 0]) < 1e-6, 0] = 0
    V = np.r_[np.c_[O, np.full(n, -.008)], np.c_[O, np.full(n, t*.45)], np.c_[I, np.full(n, t)]]; cap = arr(tessellate_polygon([[Vector((*q, 0)) for q in I]])).astype(int); m = np.cross(I[cap[:, 1]]-I[cap[:, 0]], I[cap[:, 2]]-I[cap[:, 0]]) > 0; cap[~m] = cap[~m][:, ::-1]; side = lambda a, b: np.r_[np.c_[j+a, k+a, k+b], np.c_[j+a, k+b, j+b]]; F = np.r_[side(0, n), side(n, 2*n)]; q = V[F[0]]
    if (np.cross(q[1]-q[0], q[2]-q[0])[:2] @ w[0]) < 0: F = F[:, ::-1]
    return V, np.r_[F, cap+2*n]
def finer(V, F, times):
    for _ in range(times): e = np.sort(np.r_[F[:, :2], F[:, 1:], F[:, [2, 0]]], 1); u, k = np.unique(e, axis=0, return_inverse=True); k = k.ravel().reshape(3, -1)+len(V); V = np.r_[V, V[u].mean(1)]; F = np.r_[np.c_[F[:, 0], k[0], k[2]], np.c_[k[0], F[:, 1], k[1]], np.c_[k[2], k[1], F[:, 2]], k.T]
    return V, F
BK = .29                                                                                       # the sign on the leaves: half its width
def shape(s):
    from scenery import Kit; from smithy import normals; K = Kit(s, NAMES); r = np.random.default_rng(3)
    K.bar('beam', 'timber', section(.110, .110), [0, .27, .55, .8, 1], crooked(.035, 5, 1), detail=lambda P, N: axe(P, N, .0060, seed=1))
    point = lambda y: np.interp(y, [0, .80, .87, 1.], [1.04, .97, .86, .04])
    K.tube('log', 'timber', lambda u, y: tuple(q*.082*point(y)*(1+.05*np.sin(u*2*np.pi*3+1)) for q in (np.cos(u*2*np.pi), np.sin(u*2*np.pi))), 8, [0, .42, .80, .87, 1.], detail=lambda P, N: axe(P, N, .0045, (16, 7, 16), 5))
    for n, sd in (('plank', 2), ('plank2', 9)): K.bar(n, 'board', section(.066, .020, .2), [0, .45, .9, 1.35], crooked(.04, 4, sd), detail=lambda P, N, sd=sd: axe(P, N, .0035, (12, 12, 12), sd))
    K.tube('shaft', 'pole', lambda u, y: (.0140*np.cos(u*2*np.pi)*(1+.08*np.sin(y*17)), .0140*np.sin(u*2*np.pi)*(1+.08*np.sin(y*17))), 6, [0, .33, .66, 1.], detail=lambda P, N: .0012*fbm(P*[70, 9, 70], 1, 2))
    K.bar('strap', 'iron', section(.030, .007, .3), [0, .3, .6], detail=lambda P, N: -.0030*dents(P, 26, 2)+rivets(P, [(0, y, .007) for y in np.linspace(.04, .56, 7)]), fine=.0035)
    K.bar('clasp', 'iron', section(.045, .009, .3), [0, .13, .26], detail=lambda P, N: -.0035*dents(P, 22, 5)+rivets(P, [(x, y, .009) for y in (.035, .13, .225) for x in (-.022, .022)], .0105), fine=.0035)
    K.tube('cuff', 'iron', lambda u, y: (np.cos(u*2*np.pi)*(.150-.12*y+.012*step(.10, .125, y)), np.sin(u*2*np.pi)*(.150-.12*y+.012*step(.10, .125, y))), 12, [0, .10, .125, .150], detail=lambda P, N: -.0030*dents(P, 20, 3)+rivets(np.c_[np.arctan2(P[:, 2], P[:, 0])*.145, P[:, 1]], [(a*.145, .05) for a in np.arange(-3, 4)*np.pi/3.5], .010), caps=(0, 1))
    ring_ = lambda t, a: .030*np.sin(t*150+1.5*np.sin(a*2))*step(.62, .05, t)+.05*fbm(np.c_[np.cos(a)*3, np.sin(a)*3, t*9], 1, 4)-.05*step(.55, .85, ridge(np.c_[np.cos(a)*2.4, np.sin(a)*2.4, t*2.2], 1, 8, 2))
    s.sweep('horn', 'horn', HORN, HR, 11, 15, up=(0, 0, 1), detail=ring_, dense=.92); K.end('horn')
    s.sweep('spike', 'horn', [(0, 0, 0), (.060, .040, .01), (.130, .120, .012), (.150, .225, .006), (.118, .325, 0)], [.040, .038, .030, .019, .003], 7, 7, detail=lambda t, a: .05*np.sin(t*60+np.sin(a))*step(.7, .1, t)+.03*np.sin(a*5)); K.end('spike')
    s.solid('skull', 'bone', skull(), 560, lambda P, N: -.0035*step(.60, .88, ridge(P, 9, 3, 2))-.0025*dents(P, 20, 2)+.0012*fbm(P, 40, 5)-.012*np.exp(-((P[:, 0]-.018*np.sin(P[:, 1]*40)-.03)/.0045)**2)*step(.06, .10, P[:, 1])*step(.05, .1, P[:, 2]), cell=.0045, hold=lambda P: step(.02, .10, P[:, 2]), dense=1.25); K.end('skull')
    K.tube('bell', 'bronze', bell, 16, [-.455, -.445, -.40, -.33, -.25, -.16, -.075, -.035, -.012], detail=bell_fine, fine=.0036, caps=(0, 1), dense=1.35)
    V, F = K.s.P[-1]['lo']; inn = lambda u, y: tuple(q*.94 for q in bell(u, y)); K.tube('bellin', 'inside', inn, 10, [-.452, -.30, -.10], caps=(0, 1), dense=.35); [K.s.P[-1].__setitem__(k, (K.s.P[-1][k][0], K.s.P[-1][k][1][:, ::-1])) for k in ('hi', 'lo')]
    V, F = plate(s, SIGN*BK, .014); W, T = finer(V, F, 5); s.put('mask', 'iron', (W+normals(W, T)*(-.0032*dents(W, 24, 3)-.006*step(.012, -.004, flat_far(EYE*BK, W[:, :2]))*(W[:, 2] > .012))[:, None], T), (V, F), dense=1.1); K.end('mask')
    for n, sd, q in (('slag', 4, .150), ('slag2', 13, .150)): s.solid(n, 'slag', rock(sd, q), 62, lambda P, N: .0045*fbm(P, 16, 3)-.0045*step(.62, .88, ridge(P, 7, 2, 2)), cell=.005, dense=.62); K.end(n)
    teeth = r.uniform(.70, 1., 13); hem = lambda u: np.interp(u*12, np.arange(13), teeth)
    s.cloth('cloth', 'cloth', lambda u, v: np.c_[(u-.5)*(.33+.02*v), -.88*v, .010*np.sin(u*9)*v], (40, 80), 190, hem, folds=lambda u, v: .012*np.sin(u*2*np.pi*2.4+1.2*np.sin(v*3))*step(.02, .5, v), detail=lambda P, N: .0014*fbm(P, 30, 2)); K.end('cloth')
    t2 = r.uniform(.86, 1., 9); s.cloth('hide', 'hide', lambda u, v: np.c_[(u-.5)*.92, .10*np.sin(np.pi*u)*0+.030*np.cos((v-.5)*np.pi)-.040*np.sin(np.pi*u*2)**2, (v-.5)*.90], (36, 36), 130, lambda u: np.interp(u*8, np.arange(9), t2), folds=lambda u, v: .010*np.sin(u*15+3*v), detail=lambda P, N: .002*fbm(P, 26, 2), dense=.55); K.end('hide')
    if (normals(*K.s.P[-1]['lo'])[:, 1].mean()) < 0: [K.s.P[-1].__setitem__(k, (K.s.P[-1][k][0], K.s.P[-1][k][1][:, ::-1])) for k in ('hi', 'lo')]
    K.tube('bowl', 'iron', lambda u, y: (lambda q: (np.cos(u*2*np.pi)*q, np.sin(u*2*np.pi)*q))(np.interp(y, [0, .02, .06, .105, .118, .135], [.030, .075, .118, .140, .158, .156])), 11, [0, .02, .06, .105, .118, .135], detail=lambda P, N: -.0035*dents(P, 20, 8)+.0008*fbm(P, 50, 1), caps=(1, 0))
    s.solid('coals', 'coal', melt(.010, ball((0, -.03, 0), (.145, .058, .145)), *[ball((q[0], .010+.02*(1-np.hypot(*q)/.12), q[1]), r.uniform(.022, .040)) for q in r.uniform(-.085, .085, (16, 2))]), 130, lambda P, N: .003*fbm(P, 60, 3), cell=.004); K.end('coals')
    import mooguard as M; from mooguard import cleaver; O = np.stack([M.OUT, M.UP, M.FLAT], 1); V, F = cleaver(s, True); V = (V-M.HEAD) @ O*.88; W, T = cleaver(s); W, T = finer((W-M.HEAD) @ O*.88, T, 4); s.put('blade', 'steel', (W+normals(W, T)*(-.0014*dents(W, 34, 4)*step(.11, .05, W[:, 0]))[:, None], T), (V, F), dense=1.2); K.end('blade')
    s.solid('hay', 'hay', keep(melt(.022, ball((0, -.02, 0), (.25, .15, .22)), ball((.16, -.02, .08), (.15, .11, .14)), ball((-.15, -.02, -.07), (.15, .13, .15)), ball((-.03, .10, .02), (.12, .085, .10)), ball((.07, .06, -.10), (.11, .08, .10)), ball((-.10, .03, .13), (.11, .07, .10)), ball((.21, .0, -.09), (.10, .08, .10))), box((0, .2, 0), (.6, .2, .6)), .01), 230, lambda P, N: .016*ridge(P*[1, .5, 1]+.06*fbm(P, 5, 2)[:, None], 26, 3, 3), dense=.75); K.end('hay')
    a = r.uniform(0, 2*np.pi, 11); s.mane('straw', 'hay', np.c_[np.cos(a)*r.uniform(0, .05, 11), np.full(11, .01), np.sin(a)*r.uniform(0, .05, 11)], np.c_[np.cos(a), r.uniform(.15, .9, 11), np.sin(a)], size=.0105, long=.15, fall=.35, wave=.18, sides=3, rows=3, flat=.4, seed=2); K.end('straw')
    s.solid('bone', 'bone', melt(.012, limb([(0, 0, 0), (0, .12, .006), (0, .25, 0)], [.0165, .0125, .0170], n=7), *[ball((x*.016, y, 0), .0185) for x in (-1, 1) for y in (-.004, .256)]), 120, lambda P, N: .0010*fbm(P*[50, 9, 50], 1, 2), cell=.004); K.end('bone')
    s.sweep('rib', 'bone', [(0, 0, 0), (.075, .10, 0), (.085, .22, 0), (.02, .33, 0)], [.016, .0145, .012, .004], 5, 6, flat=.65, detail=lambda t, a: .06*np.sin(t*19+a)); K.end('rib')
    turns = lambda y: .0862+.0065*np.abs(np.sin(y*np.pi/.0245)); K.tube('lash', 'rope', lambda u, y: (np.cos(u*2*np.pi)*(.0890-1.1*np.maximum(np.abs(y)-.034, 0)), np.sin(u*2*np.pi)*(.0890-1.1*np.maximum(np.abs(y)-.034, 0))), 9, [-.045, -.034, .034, .045], detail=lambda P, N: .0060*np.abs(np.sin((P[:, 1]+.0245*np.arctan2(P[:, 2], P[:, 0])/(2*np.pi))*np.pi/.0245))**.7+.0016*np.sin(np.arctan2(P[:, 2], P[:, 0])*46+P[:, 1]*420), fine=.003, caps=(0, 0))
    st = hull([(q, d) for q, d in [((0, 0, 1), .062), ((0, .06, -1), .066), ((1, .05, .1), .128), ((-1, .10, .05), .130), ((.55, 1, 0), .560), ((-.35, 1, .1), .600), ((-1, 1.1, 0), .470), ((.8, 0, .8), .128), ((-.8, .05, .8), .130), ((.8, 0, -.8), .125), ((-.7, 0, -.8), .128), ((0, .5, 1), .275), ((0, -1, 0), .06)]], .005, .72)
    s.solid('stele', 'slag', st, 90, lambda P, N: .0030*fbm(P, 14, 3)-.0025*dents(P, 15, 7)-.010*signs(P[:, :2])[0]*(N[:, 2] > .6), cell=.0042, dense=1.35); K.end('stele')

# ------------------------------------------------------------------ paint
def paint(B):
    import coat, paint as pt; from coat import hexa, mix, ramp, ss, shut, SCAN, Tree
    HARD_ = B.on(*HARD); n = np.where(HARD_[:, None], B.n0, B.n); B.n = n; B.slope = np.clip(((B.fine-n) @ coat.LIGHT)*1.7, -1, 1); P = B.P*B.h; P = P-np.c_[P[:, 0]*0, P[:, 0]*0, 1.3*B.piece]; B.P = P; sl = B.slope; N = len(P)   # each piece in its own place, in units of the recipe
    def timber(B, m, cols=('#1b1516', '#3d2f2d', '#66524a', '#a1836b'), seed=0, fine=(95, 5.5, 95)):
        """Black timber: burnt, oiled, then left in the ash: grey on what looks up, warm where it was rubbed."""
        g = pt.noise(P[m]*fine, 1, seed)-.5; g2 = pt.noise(P[m]*arr(fine)*[.4, 1.5, .4], 1, seed+3)-.5; v = .40+.34*g+.22*g2+.55*(B.fbm(4.5, seed+2, m=m)-.5)+.42*np.clip(sl[m], -1, 1)-.30*B.hollow[m]; c = np.zeros((N, 3)); c[m] = ramp(v, *cols); c = B.strokes(c, .012, 5, .40, along=np.tile([0, 1., 0], (N, 1)), seed=seed, mask=m)[m]
        c = mix(c, hexa('#9a7a5c'), B.wear[m]*.55); c = mix(c, hexa('#6d6768'), .38*ss(.56, .74, B.fbm(7, seed+9, m=m))); return c*shut(B, m, .3)
    def iron(B, m):
        r = B.scan(f'{SCAN}/rust.jpg', .30, 3, m=m); v = .40+.55*(B.fbm(14, 6, m=m)-.5)+.15*r+.48*sl[m]-.25*B.hollow[m]; c = ramp(v, '#1d1b1d', '#45413f', '#75706c', '#b9b3aa'); c = mix(c, ramp(.5+.4*r, '#2f1610', '#6b3320', '#a85c34'), .72*ss(.52, .68, B.fbm(11, 9, m=m)+.12*r)); return mix(c, hexa('#c9c4bd'), .6*B.wear[m])*shut(B, m, .32)
    def slag(B, m):
        v = .40+.55*(B.fbm(9, 4, m=m)-.5)+.40*sl[m]+.22*n[m, 1]+.10*pt.noise(P[m], 60, 2); c = ramp(v, '#1d181d', '#3a3239', '#574a50', '#8a7a78'); c = mix(c, hexa('#a59a94'), .40*ss(.35, .9, n[m, 1])*ss(.42, .62, B.fbm(12, 8, m=m))); return c*shut(B, m, .3)
    def bone(B, m):
        v = .60+.55*(B.fbm(7, 5, m=m)-.5)+.34*sl[m]-.55*B.hollow[m]+.14*pt.noise(P[m]*[70, 12, 70], 1, 3); c = np.zeros((N, 3)); c[m] = ramp(v, '#3b2a24', '#9a8168', '#d2bd98', '#f6ebce'); c = B.strokes(c, .010, 3, .5, seed=4, mask=m)[m]; return mix(c, hexa('#6f5a50'), .35*ss(.55, .75, B.fbm(11, 3, m=m)))*shut(B, m, .4)
    def horn(B, m):
        t = np.zeros(N); k = B.on('horn'); C_, T_ = smooth_line(HORN, 200), np.linspace(0, 1, 200); t[k] = T_[Tree(C_).query(P[k])[1]]; k = B.on('spike'); t[k] = np.clip(P[k, 1]/.32, 0, 1); q = t[m]; g = pt.noise(np.c_[P[m, 0]*30, P[m, 1]*30, P[m, 2]*60], 1, 4)-.5
        v = .06+.98*q**1.25+.42*(B.fbm(6, 2, m=m)-.5)+.16*g-.34*sl[m]; c = ramp(v, '#e9d8ae', '#c4a47a', '#83644c', '#43322d', '#1d1618'); c = mix(c, hexa('#4a372c'), .60*B.hollow[m]); return mix(c, hexa('#f3e6c4'), .30*ss(.2, .8, sl[m]))*shut(B, m, .34)
    def bronze(B, m):
        r = B.scan(f'{SCAN}/rust.jpg', .26, 5, m=m); v = .46+.50*(B.fbm(8, 3, m=m)-.5)+.14*r+.52*sl[m]-.25*B.hollow[m]; c = ramp(v, '#33200f', '#7c5020', '#bd8636', '#f1cf82'); c = mix(c, ramp(.45+.4*r+.4*sl[m], '#1d352f', '#3b6a5b', '#7fae97'), .72*ss(.52, .70, B.fbm(8, 14, m=m)+.18*B.hollow[m]-.10*sl[m])); return mix(c, hexa('#ffe5a0'), .75*B.wear[m])*shut(B, m, .3)
    def cloth(B, m):
        v = .46+.45*(B.fbm(7, 3, m=m)-.5)+.40*sl[m]+.05*np.sin(P[m, 1]*900); c = np.zeros((N, 3)); c[m] = ramp(v, '#241a1e', '#4b3a3e', '#75605f', '#ab9890'); c = B.strokes(c, .012, 4, .5, seed=2, mask=m)[m]; x, y = P[m, 0], P[m, 1]; q = np.c_[x, y+.41]/.146; d, e = sign(q); wob = .05*(B.fbm(26, 4, m=m)-.5)
        red = ramp(.64+.6*(B.fbm(10, 7, m=m)-.5)+.3*sl[m]-.35*np.clip(-q[:, 1]*.5, 0, 1), '#5a1408', '#ab300f', '#d9581a', '#f08a34'); c = mix(c, hexa('#1b1113'), .75*ss(.085, .055, d+wob)*(d > 0)); c = mix(c, red, .96*ss(.02, -.02, d+wob)*ss(-.005, .03, e)); edge = .5*(.33-.02*y)-np.abs(x); c = mix(c, ramp(.5+.6*(B.fbm(20, 5, m=m)-.5), '#7a2410', '#c4501c', '#ee8a34'), .85*ss(.003, .0045, np.abs(edge-.017)-.0045+.0045)*0+.85*(np.abs(edge-.018) < .0045))
        low = B.border(B.on('cloth'))[m] if False else np.zeros(m.sum()); hem = np.zeros(m.sum()); e_ = Tree(np.c_[x, y]); burnt = ss(-.62, -.86, y+.10*(B.fbm(9, 2, m=m)-.5)); c = mix(c, hexa('#0d0809'), .80*burnt); f = ss(.60, .74, B.fbm(26, 11, m=m))*burnt; B.hot[np.nonzero(m)[0]] = .9*f; return mix(c, hexa('#ff7a20'), .9*f)*shut(B, m, .3)
    def hide(B, m): v = .45+.6*(B.fbm(6, 3, m=m)-.5)+.4*sl[m]+.12*pt.noise(P[m]*[40, 40, 160], 1, 2); c = ramp(v, '#231613', '#523527', '#86603f', '#bd9468'); k = ss(.52, .56, B.fbm(4, 21, m=m)); return mix(c, ramp(v, '#b19a80', '#d3c1a4', '#ede0c6', '#fff8e4'), .85*k)*shut(B, m, .3)
    def coal(B, m): v = B.fbm(18, 3, m=m)+.35*B.hollow[m]-.25*sl[m]*0-.30*B.wear[m]+.12*(1-B.near[m]); h = ss(.42, .66, v); B.hot[np.nonzero(m)[0]] = h; return mix(ramp(.4+.5*sl[m], '#120c0d', '#33272a', '#6d5f60'), ramp(h, '#7a1606', '#ee460c', '#ff7c18', '#ffa836'), h)
    def steel(B, m):
        x, y = P[m, 0]/.88, P[m, 1]/.88; r = B.scan(f'{SCAN}/rust.jpg', .22, 8, m=m); v = .40+.6*(B.fbm(14, 6, m=m)-.5)+.16*r+.40*sl[m]; c = mix(ramp(v, '#22232a', '#454852', '#747a84', '#b9bec2'), ramp(.5+.4*r, '#3c1d12', '#7a4020', '#b0713a'), .6*ss(.54, .70, B.fbm(17, 9, m=m)+.10*r)); w = x+.016*(B.fbm(15, 3, m=m)-.5); c = mix(c, ramp(.55+.6*(B.fbm(22, 5, m=m)-.5), '#737a82', '#b4babf', '#e6eaea', '#ffffff'), .92*ss(.138, .152, w)); d = np.hypot(x-.03, y-.285); return mix(c, hexa('#08070a'), ss(.018, .015, d))*shut(B, m, .25)
    def hay(B, m): a = pt.noise(np.c_[(P[m, 0]+.5*P[m, 2])*150, P[m, 1]*40, (P[m, 2]-.4*P[m, 0])*30], 1, 3)-.5; b = pt.noise(np.c_[(P[m, 0]-.7*P[m, 2])*26, P[m, 1]*40, (P[m, 2]+.6*P[m, 0])*150], 1, 5)-.5; v = .46+.50*np.where(B.fbm(9, 6, m=m) > .5, a, b)+.40*sl[m]+.35*(B.fbm(5, 2, m=m)-.5)-.35*B.hollow[m]; k = B.on('straw')[m]; v = np.where(k, .74+.5*(B.fbm(30, 4, m=m)-.5), v); return ramp(v, '#33210f', '#7e5a26', '#bb9142', '#ecd085')*np.where(k[:, None], 1, shut(B, m, .4))
    def rope(B, m): return ramp(.50+.65*sl[m]+.5*(B.fbm(30, 3, m=m)-.5)-.40*B.hollow[m], '#281a12', '#6b4c30', '#a5814f', '#dcc08a')*shut(B, m, .35)
    B.hot = np.zeros(N)
    C = B.base(timber=lambda B, m: timber(B, m, seed=1), board=lambda B, m: timber(B, m, ('#1f1717', '#46332f', '#725748', '#a98768'), 6, (120, 5, 60)), pole=lambda B, m: timber(B, m, ('#1b1110', '#46291e', '#75482f', '#b57e50'), 3, (120, 9, 120)), iron=iron, slag=slag, bone=bone, horn=horn, bronze=bronze, inside=lambda B, m: ramp(B.fbm(10, 3, m=m), '#0b0708', '#1e1410', '#3a2716'), cloth=cloth, hide=hide, coal=coal, steel=steel, hay=hay, rope=rope)
    ember = lambda v: ramp(v, '#9a1e06', '#f04a0c', '#ff7a18', '#ffa634')
    # the skull: black sockets with a coal far inside, cracks, soot over the brow
    m = B.on('skull'); q = P[m]; h = np.abs(q)*[1, 0, 0]+q*[0, 1, 1]; e = np.linalg.norm(((h-[.112, .038, .125]) @ arr([unit(arr([1, .42, 0])), unit(arr([-.42, 1, 0])), Z]).T)/[.056, .034, .06], axis=1); deep = ss(1.12, .92, e); C[m] = mix(C[m], hexa('#0e0708'), .97*deep); k = np.linalg.norm(((h-[.110, .034, 0])[:, :2] @ arr([unit(arr([1, .42])), unit(arr([-.42, 1]))]).T)/[.036, .013], axis=1); f = ss(1.1, .35, k)*deep; C[m] = mix(C[m], ember(.25+.8*f), ss(.05, .4, f)); B.hot[m] = f
    e = np.linalg.norm(((h-[.032, -.205, .16]) @ arr([unit(arr([1, -.25, 0])), unit(arr([.25, 1, 0])), Z]).T)/[.020, .056, .05], axis=1); C[m] = mix(C[m], hexa('#120a0a'), .95*ss(1.12, .92, e)); C[m] = mix(C[m], hexa('#2a1c1a'), .60*ss(.14, .24, q[:, 1]+.08*(B.fbm(9, 4, m=m)-.5))); tooth = (np.abs(((q[:, 0]/.019) % 1)-.5) < .13)*ss(-.255, -.275, q[:, 1]); C[m] = mix(C[m], hexa('#241614'), .8*tooth)
    # the mask on the leaves: a slit of ember for an eye, a bright rim
    m = B.on('mask'); q = P[m, :2]/BK; e = flat_far(EYE, q); f = ss(.012, -.02, e)*(n[m, 2] > .5); C[m] = mix(C[m], hexa('#0c0708'), .9*ss(.05, .015, e)*(n[m, 2] > .5)); C[m] = mix(C[m], ember(.45+.6*ss(0, -.03, e)), f); B.hot[m] = f; e = flat_far(NOSE, q); C[m] = mix(C[m], hexa('#0a0708'), .9*ss(.015, -.01, e)); C[m] = mix(C[m], C[m]*1.7+.05, .75*(1-f)*ss(-.01, .03, e)*ss(.0, .05, flat_far(EYE, q))); C[m] = mix(C[m], hexa('#cfc4b6'), .55*(n[m, 2] < .85)*(n[m, 1] > -.3))
    # the bell: his sign stands out bright, green in the ground of it
    m = B.on('bell'); q = np.c_[P[m, 0], P[m, 1]+.262]/.098; d, e = sign(q); fr = ss(.2, .6, n[m, 2]); C[m] = mix(C[m], hexa('#2c1a0e'), .65*fr*ss(.11, .05, d)*ss(0, .03, d)); C[m] = mix(C[m], ramp(.62+.5*(B.fbm(14, 3, m=m)-.5)+.25*sl[m], '#8a5a22', '#d99f45', '#ffe49a'), .85*fr*ss(.03, -.02, d)*ss(-.02, .03, e)); C[m] = mix(C[m], hexa('#2c1a0e'), .8*fr*ss(.02, -.02, e))
    # slag: here and there the fire is still in it
    m = B.on('slag', 'slag2'); r = np.abs(pt.noise(P[m]+.03*(B.fbm(12, 3, m=m)-.5)[:, None], 9, 5)-.5); w = ss(.50, .62, B.fbm(4, 12, m=m)); f = ss(.020, .006, r)*w; C[m] = mix(C[m], hexa('#140d0f'), .6*ss(.05, .02, r)*w); C[m] = mix(C[m], ember(.2+.9*f), f); B.hot[m] = f
    # the stone: the signs are cut in, and burn
    m = B.on('stele'); g, w = signs(P[m, :2]); fr = n[m, 2] > .6; f = g*fr; C[m] = mix(C[m], hexa('#120b0d'), .75*fr*ss(1.75, 1.15, w)); C[m] = mix(C[m], ember(.30+.75*ss(.95, .15, w)+.3*(B.fbm(20, 5, m=m)-.5)), f); B.hot[m] = f
    keep_ = B.hot[:, None]; return C*keep_+B.lit(C)*(1-keep_)

# ------------------------------------------------------------------ put together (metres)
def rx(d): return spin(X, d)
def ry(d): return spin(Y, d)
def rz(d): return spin(Z, d)
FLIP = np.diag([-1., 1, 1])
def models(P):
    from scenery import Model; r = np.random.default_rng(5); L = []; new = lambda n, **k: L.append(Model(n, P, **k)) or L[-1]; dull = lambda: r.uniform(.86, 1.08)*arr([1, r.uniform(.96, 1), r.uniform(.93, 1)])
    def hoop(M, at, half_, turn=np.eye(3), far=True, back=True, size=1.):
        """Four iron plates round a beam."""
        for a in (0, 90, 180, 270) if back else (0, 90, 270): R = turn @ ry(a); k = half_*2/1.04; M.put('clasp', arr(at)+R @ arr([half_*1.06, 0, half_+.02]), R @ rz(90), (size, k*1.06, 1), dull(), far)
    # ---- the gate
    G = new('gate', light=.30)
    for s in (-1, 1):
        S = np.diag([s, 1., 1.]); at = lambda x, y, z: (s*x, y, z); lean = rz(-1.2*s)
        G.put('beam', at(3.24, -.1, 0), rz(1.4*s), (1.06, .98, 1.06), dull()).put('beam', at(3.15, 3.75, 0), rz(1.4*s) @ ry(90), (.98, .90, .98), dull())
        G.put('beam', at(4.20, -.1, -.25), rz(3*s) @ ry(180), (.78, .98, .78), dull()).put('beam', at(4.0, 3.75, -.25), rz(3*s) @ ry(90), (.72, .42, .72), dull())
        G.put('beam', at(3.55, .1, -1.75), rx(17) @ rz(1*s), (.55, 1.08, .55), dull(), False)                                                  # a brace at the back
        for y, h in ((1.15, .475), (3.72, .455), (5.35, .44)): hoop(G, at(3.24-.024*y, y, 0), h, rz(1.4*s), far=y > 3)
        hoop(G, at(4.06, 3.62, -.25), .345, rz(3*s), far=False)
        for n, x, z, k, a in (('slag', 3.35, .72, 1.25, 20), ('slag2', 4.35, .45, 1.35, 100), ('slag', 4.45, -.75, 1.2, 200), ('slag2', 3.3, -.85, 1.1, 300)): G.put(n, at(x, .30*k, z), ry(a*s), (k, k*(.95 if x > 4 else .72), k), dull())
        R = S @ rz(5) @ ry(-4); G.put('horn', at(.60, 7.62, .30), R, (.96, .92, 1.0)); q = smooth_line(HORN, 60)*4*[.96, .92, 1]; G.put('cuff', arr(at(.60, 7.62, .30))+R @ q[np.argmin(np.abs(q[:, 0]-.90))], R @ rz(-97), (1.0, .62, 1.0)); G.put('cuff', arr(at(.60, 7.62, .30))+R @ q[24], R @ rz(-84), (.80, .8, .80))
        for i, x in enumerate((1.75, 2.32, 2.9, 3.5, 4.1)): G.put('log', at(x, 5.55-.12*(i % 2), -.12), ry(70*i) @ rz(2*(i-2)), (.86, .50+.05*((i*2) % 3), .86), dull(), i % 2 == 0)
    G.put('beam', (-4.55, 6.10, .06), rz(-90) @ ry(4), (.98, 1.14, .98), dull()).put('beam', (4.55, 6.10, .06), rz(90) @ ry(90), (.98, 1.14, .98), dull())
    for x in (-1.75, 1.75, 0): hoop(G, (x, 6.10, .06), .45, rz(90), far=False)
    G.put('beam', (-3.0, 7.35, -.18), rz(-90), (.55, .75, .55), dull(), False).put('beam', (3.0, 7.35, -.18), rz(90), (.55, .75, .55), dull(), False)
    for s in (-1, 1): G.put('plank2', (s*3.1, 6.78, -.10), rz(90*s), (1.05, .62, 1), .8*dull(), False)
    G.put('plank', (-2.75, 5.80, -.43), rz(-90), (1.05, 1.02, 1.2), .8*dull())                                                               # no light over the leaves
    G.put('skull', (0, 7.35, .48), rx(6), 1.18)
    for x in (-.55, .55): G.put('lash', (x, 6.10, .06), rz(90), (1.62, .9, 1.62), 1, False)
    G.put('plank', (-2.75, .06, 0), rz(-90) @ ry(90), (3.2, 1.02, 1.2), .8, False)                                                               # the threshold
    # ---- a leaf: five boards, three iron bands, half of his face
    for name, s in (('gate_leaf_l', 1), ('gate_leaf_r', -1)):
        D = new(name, light=.45, ground=False); S = np.diag([s, 1., 1.])
        for i in range(5): D.put('plank' if i % 2 else 'plank2', (s*(.27+.533*i), .06, 0), ry(180*(i % 2)), (1.005, 1.022-.003*((i*3) % 4), 1.05), dull())
        for y in (.85, 4.55): D.put('strap', (s*.02, y, .085), rz(-90*s), (1.25, 1.09, 1.2), dull())
        for y in (.85, 2.7, 4.55): D.put('strap', (s*.02, y, -.085), rz(-90*s) @ ry(180), (1.25, 1.09, 1.2), dull(), y == 2.7)
        D.put('mask', (s*2.672, 2.62, .11), S @ np.diag([-1., 1, 1]), (1.0, 1.05, 1.3)); D.put('beam', (s*.10, .0, -.02), None, (.24, 1.36, .36), dull(), False)
        if s > 0: D.put('plank', (2.66, .06, -.12), None, (.34, 1.0, .9), dull(), False)                                                         # the strip behind the gap
    B = new('gate_bell', light=.5, ground=False); B.put('bell', (0, -.16, 0), None, 1.0).put('bellin', (0, -.16, 0), None, 1.0).put('lash', (0, -.10, 0), rx(90), (.62, .9, .62)).put('bone', (0, -1.02, 0), ry(20), (1.5, -1.05, 1.5), arr([.62, .5, .42]), False)
    # ---- palisade
    W = new('palisade', light=.28)
    for i in range(7): x = -1.29+.43*i; k = (1.02, .93, 1.08, .97, 1.05, .91, 1.0)[i]; W.put('log', (x, -.25, .05*np.sin(i*2.3)), rz((1.4, -1.2, .4, 1.8, -1.6, .8, -.5)[i]) @ ry(77*i), (.70, k, .70), dull())
    for y, s in ((1.15, 1), (2.95, -1)): W.put('beam', (-1.52*s, y, -.31), rz(-90*s), (.30, .76, .28), dull())
    for i in (0, 2, 4, 6): W.put('lash', (-1.29+.43*i, 2.95, .05*np.sin(i*2.3)-.02), None, (.76, .9, .76), 1, False)
    for x, y, s, a in ((-.86, 3.05, 1, 0), (.86, 3.0, -1, 0), (0, 3.1, 1, 0)): W.put('spike', (x, y, .20), ry(-90+14*s) @ rz(-28), .92, dull())
    W.put('slag', (-1.1, .12, .42), ry(40), (.75, .55, .6), dull()).put('slag2', (.75, .10, .45), ry(130), (.85, .5, .6), dull())
    # ---- the outer gate post
    O = new('outpost', light=.30); O.put('beam', (0, -.1, 0), ry(8), (.92, 1.04, .92), dull()); hoop(O, (0, 1.05, 0), .41, ry(8), far=False); hoop(O, (0, 3.05, 0), .41, ry(8))
    for s in (-1, 1): O.put('spike', (s*.30, 3.75, .05), np.diag([s, 1., 1.]), (1.12, 1.12, 1.12))
    O.put('slag', (.35, .22, .38), ry(10), 1.0, dull()).put('slag2', (-.38, .2, .22), ry(80), 1.05, dull()).put('slag', (.0, .2, -.42), ry(190), .95, dull()).put('skull', (0, 3.62, .46), rx(4), .52, arr([.9, .86, .84]))
    # ---- the watch platform
    T = new('platform', light=.24); H = 3.3
    for x in (-1, 1):
        for z in (-1, 1): T.put('log', (x*1.42, -.2, z*1.42), rz(x*2.2) @ rx(-z*2.2) @ ry(50*x+90*z), (.52, 1.40 if z > 0 else 1.28, .52), dull())
    for z in (-1.4, 1.4): T.put('beam', (-1.72, H-.30, z), rz(-90), (.30, .86, .30), dull())
    for i in range(7): T.put('plank' if i % 2 else 'plank2', (-1.56+.52*i, H-.10, -1.72), rx(90), (.97, .635, .9), dull())
    for z, y in ((1.46, H+.42), (1.46, H+.92)): T.put('shaft', (-1.62, y, z), rz(-90), (1.6, .81, 1.6), dull())
    for x in (-1.46, 1.46): T.put('shaft', (x, H+.80, -1.62), rx(90), (1.6, .81, 1.6), dull())
    for i, x in enumerate((-1.0, -.5, 0, .5, 1.0)): T.put('plank' if i % 2 else 'plank2', (x, H-.16, 1.54), rz((2, -1.5, 1, -2, 1.5)[i]), (.92, .235+.02*((i*2) % 3), .7), dull())
    for a in (-30, 32): T.put('shaft', (0, .35, 1.46) if a < 0 else (0, .35, 1.46), rz(a), (1.7, .84, 1.7), dull(), False)
    T.put('hide', (0, 5.02, 0), rx(5), (.92, 1.3, .98)); T.put('hide', (0, 4.99, 0), rx(5), (.92, 1.3, .98), .55, flip=True)
    for s in (-1, 1): T.put('spike', (s*1.44, 4.72, 1.46), np.diag([s, 1., 1.]), .80)
    for x in (-.36, .36): T.put('shaft', (x, -.05, -2.28), rx(9.5), (1.7, 1.02, 1.7), dull())
    for i in range(6): T.put('shaft', (-.42, .45+.52*i, -2.21+.088*i), rz(-90), (1.2, .21, 1.2), dull(), i % 2 == 0)
    # ---- the banner
    N = new('banner', light=.6); N.put('shaft', (0, -.1, 0), None, (2.0, 1.36, 2.0), dull()).put('shaft', (-.80, 5.05, .12), rz(-90), (1.5, .40, 1.5), dull()).put('lash', (0, 5.05, .05), rx(90), (.26, .5, .26))
    for s in (-1, 1): N.put('spike', (s*.72, 5.03, .12), np.diag([s, 1., 1.]), (.50, .50, .50))
    N.put('slag', (.12, .16, .1), ry(60), .75, dull()).put('slag2', (-.2, .12, -.08), ry(10), .66, dull())
    C = new('banner_cloth', light=.6, ground=False, sides=2); C.put('cloth', (0, .02, 0), fat=.012).put('cloth', (0, .02, 0), tint=.8, fat=-.012, flip=True)
    # ---- the brazier
    A = new('brazier', light=.5); A.put('bowl', (0, .70, 0), None, 1.0).put('coals', (0, 1.27, 0), None, (.84, 1.0, .84))
    for a in (30, 150, 270): A.put('spike', ry(a) @ arr([.62, .98, 0]), ry(a) @ rz(180) @ np.diag([-1., 1, 1]) @ rz(-14) @ ry(180), (.80, .84, .80), arr([.62, .54, .52]))
    # ---- the rack
    K = new('rack', light=.45)
    for s in (-1, 1): K.put('shaft', (s*1.22, -.05, .46), rx(-16), (2.2, .44, 2.2), dull()).put('shaft', (s*1.22, -.05, -.46), rx(16), (2.2, .44, 2.2), dull()).put('lash', (s*1.22, 1.46, 0), rz(90), (.32, .6, .40), 1, False)
    K.put('shaft', (-1.45, 1.55, .03), rz(-90), (2.0, .725, 2.0), dull()).put('shaft', (-1.35, .42, .33), rz(-90), (1.6, .675, 1.6), dull())
    for i, (x, a, w) in enumerate(((-1.02, 2.5, 6), (-.10, -1.5, -5), (.74, -3.5, 10))):
        R = rx(-10.5) @ rz(a) @ ry(w); K.put('shaft', (x, .0, .56), R, (1.05, .66, 1.05), arr([1.35, 1.2, .95])); q = arr([x, .0, .56])+R @ arr([0, 2.55, 0]); K.put('blade', q, R, .84).put('cuff', q+R @ arr([0, .06, 0]), R @ rz(180), (.16, .30, .16), arr([1.2, .95, .55]), False)
    # ---- hay and bones
    E = new('heap', light=.24); E.put('hay', (0, -.12, 0), None, (1.0, 1.45, 1.0)).put('hay', (.78, -.10, .30), ry(130), (.55, .80, .6), dull())
    for x, y, z, a, t, k in ((.70, .42, .50, 30, 25, .9), (-.72, .52, .10, 140, -20, .9), (-.10, .98, .08, 250, 0, 1.05), (.05, .42, .82, 10, 55, .95), (-.45, .42, .62, 80, 40, .9), (.35, .74, .05, 200, 10, .8), (.95, .20, -.10, 320, 0, .9), (-.95, .12, .55, 60, 10, .8), (-.4, .5, -.7, 15, -35, .9)): E.put('straw', (x, y, z), rx(t) @ ry(a), k, dull(), k > .9)
    E.put('bone', (.25, .60, .62), ry(35) @ rz(70) @ rx(20), .95).put('bone', (-.75, .10, .75), ry(-20) @ rz(86), .9, .95).put('bone', (.85, .06, .85), ry(70) @ rz(88), .8, .9, False)
    for i in range(4): E.put('rib', (-.62+.24*i, .48+.06*i, .28-.05*i), ry(75) @ rx(-14+9*i), (.80-.06*i,)*3)
    # ---- the boundary stone
    Q = new('stone', light=.74); Q.put('stele', (0, .18, 0), rx(-3) @ rz(1.5), 1.22)
    Q.put('slag', (.74, .05, .22), ry(15), (.80, .62, .80), dull()).put('slag2', (-.74, .04, .20), ry(120), (.78, .60, .74), dull()).put('slag2', (.1, .1, -.42), ry(200), .8, dull())
    for s in (-1, 1): Q.put('spike', (s*.30, 2.52, -.10), np.diag([s, 1., 1.]), (.92, .82, .92))
    Q.put('lash', (0, 2.60, -.02), None, (1.52, .85, .98), 1)
    [m.done().shade() for m in L]
    return L, {'about': 'art/sky/forge/horngate.py', 'at': {'gate_leaf_l': [-2.68, 0, -.20], 'gate_leaf_r': [2.68, 0, -.20], 'gate_bell': [0, 5.92, .62], 'banner_cloth': [0, 5.05, .16]}}
if __name__ == '__main__': import scenery; scenery.build(globals(), __file__)
