"""The long road to Warlord Ashyoke, 熔角堡: the forge fortress of a mad lava bull, seen from far away, and the iron gate with the lava wheel on the way to it.
The fortress IS the bull: his brow, eyes and muzzle are masonry, his mouth is the furnace, his horns are the two towers. Own design; made with the same tools, stone, iron and sign as the
Horned Gate (horngate.py), so that both look built by the same herd. Nothing from the library or from outside (the scan in the rust is that of ../paint_forge, CC0).
    python art/sky/forge/cowroad.py --game        -> web/sky/assets/peak/cowroad.pack      (--from paint, --from pack, --fast)

WHAT IS IN THE PACK. Metres, y up, the front looks to +z. Each also as <name>_light, for tier low and for far away.
  fortress        its own zero point: the lava under the middle of the crag. Only to look at from far: nobody walks on it
  caldera         the rim of black pipes round the lava sea (91 m, to be made wider), low in front, where it runs over; its zero point: the middle of the sea
  gate2           the threshold = 0. Free between the piers: 5.4 wide (x -2.7..2.7), 6.0 high
  gate2_door      put it at (0, 0, -.35) of the gate; it goes straight UP by 5.6 to open
  gate2_wheel     its axle: put it at (-6.6, 4.3, .2) of the gate and turn it round z (the lava falls on its outer side: rotation.z grows)
  gate3           stone, for two rocks: free 5.4 wide, 6 high, the channels at x -5.4 and 5.4 (2.6 wide). gate3_door: a half, 2.7 wide; at x -1.35, and turned over (rotation.z = pi, y 6) at 1.35
  rock groove goal pillar rest sink boat beam tile press hammer hammer_frame court_wall middle ridge chain lift bridge heap cart: said at each in parts(). What you stand on has its top at 0
"""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solid import *
from solid import arr, unit, spin, step
import horngate as H
X, Y, Z = np.eye(3); SIZE, CELL, QUALITY = 1024, .0045, 80
NAMES = ['pier', 'wall', 'tower', 'stack', 'face', 'link', 'ring', 'girder', 'plate', 'strap', 'mask', 'spike', 'slag', 'slag2', 'scoop', 'trough', 'fire', 'pour', 'block', 'raft', 'slab', 'head', 'lane', 'pad']
HARD = {'pier', 'wall', 'stack', 'face', 'girder', 'plate', 'strap', 'mask', 'slag', 'slag2', 'scoop', 'trough', 'block', 'raft', 'slab', 'head', 'lane', 'pad'}

# ------------------------------------------------------------------ the pieces (one unit = 4 metres)
def blocks(a, y, tall=.125, wide=.25, seed=0):
    """Masonry: how far a place is from the nearest joint, and a chance for its block."""
    i = np.floor(y/tall); u = a/wide+.5*(i % 2)+.13*np.sin(i*4.1+seed); j = np.floor(u); d = np.minimum(np.minimum(y/tall-i, 1-y/tall+i)*tall, np.minimum(u-j, 1-u+j)*wide); return d, hashes(np.stack([i, j, i*0], -1).astype(int), seed)[..., 0]
def along(P, N): return np.where(np.abs(N[:, 2]) > np.abs(N[:, 0]), P[:, 0], P[:, 2]+.11)
def masonry(P, N, much=.010, seed=0, **k): d, h = blocks(along(P, N), P[:, 1], seed=seed, **k); return np.where(np.abs(N[:, 1]) < .6, -much*step(.011, .002, d)+much*.7*(h-.5), 0)-much*.35*dents(P, 15, seed)+much*.12*fbm(P, 30, seed)
def hexa_(u, y, r=.15): a = (u*2*np.pi) % (np.pi/3)-np.pi/6; q = r*np.cos(np.pi/6)/np.cos(a); t = u*2*np.pi; return np.cos(t)*q, np.sin(t)*q
TOWER = arr([[0, 0, 0], [.14, .24, .01], [.30, .50, .02], [.41, .80, .02], [.40, 1.08, .02], [.27, 1.33, .02]]); TR = [.190, .172, .146, .112, .068, .008]
def head():
    """The front of the keep: a brow like a ram, two eyes under it, a muzzle that is a furnace."""
    b = melt(.012, box((0, .12, -.05), (.40, .36, .15), .02), both(box((.26, .33, .08), (.30, .075, .17), .015, spin(Z, 11)), .02), box((0, .14, .12), (.115, .22, .11), .02), box((0, -.17, .14), (.275, .20, .20), .035), both(box((.37, -.02, .06), (.075, .20, .12), .02, spin(Z, -9)), .01), box((0, -.40, .06), (.44, .05, .20), .012))
    eye = both(prism([(.13, .155), (.33, .235), (.325, .15), (.20, .095)], 'xy', (.0, .5)), .001); mouth = prism([(-.185, -.37), (.185, -.37), (.185, -.23), (.12, -.145), (-.12, -.145), (-.185, -.23)], 'xy', (.10, .9)); nose = both(box((.115, -.045, .34), (.042, .026, .09), .01, spin(Z, 24)), .001)
    return cut(cut(cut(b, eye, .004), mouth, .004), nose, .004)
def across(P):
    """A place on the skin of a cube as seen from straight before its own side: across and up, his face in the middle."""
    a = np.abs(P[:, 2]) >= np.abs(P[:, 0]); return np.c_[np.where(a, P[:, 0]*np.sign(P[:, 2]), -P[:, 2]*np.sign(P[:, 0])), P[:, 1]-.255]
def hoofs(P): t = (P[:, 1]+.75*np.abs(P[:, 0]))/.25; return np.where(np.abs(P[:, 0]) < .15, np.abs(t-np.floor(t)-.5)*.25*.8, 1.)
def padded(P): return np.c_[P[:, 0], P[:, 1]-.29]/.23
def cracks(P): t = np.arctan2(P[:, 2], P[:, 0]); q = np.hypot(P[:, 0], P[:, 2]); return np.minimum(np.abs(np.sin(t*2.5+9*q+.6*np.sin(q*40)))*np.maximum(q, .02)*.9, np.abs(q-.15-.012*np.sin(t*5)))
def shape(s):
    from scenery import Kit; from smithy import normals; K = Kit(s, NAMES)
    K.tube('pier', 'basalt', hexa_, np.arange(6)/6, [0, .5, 1.], detail=lambda P, N: -.007*dents(P*[1, .5, 1], 11, 1)-.006*step(.70, .92, ridge(P*[2, 9, 2], 1, 3, 2))+.0012*fbm(P, 40, 1), dense=1.1)
    K.bar('wall', 'stone', H.section(.50, .17, .07), [0, .5, 1.], lambda y: (1-.10*y, 0, 0), detail=lambda P, N: masonry(P, N, seed=1), fine=.007, dense=.9)
    s.sweep('tower', 'horn', TOWER, TR, 10, 13, up=(0, 0, 1), detail=lambda t, a: -.055*step(.16, .03, np.abs(((t*21) % 1)-.5)*-1+.5)-.03*(np.sin(np.floor(t*21)*7.3+np.round(a*1.6)*3.1) > .3)+.07*(np.abs(((t*5.25+.12) % 1)-.5) > .455), dense=1.25); K.end('tower')
    R = lambda y: np.interp(y, [0, .60, .62, .70, .72, .93, .94, 1.], [.205, .150, .172, .172, .146, .128, .158, .162])
    K.tube('stack', 'stone', lambda u, y: (np.cos(u*2*np.pi)*R(y), np.sin(u*2*np.pi)*R(y)), 8, [0, .60, .62, .70, .72, .93, .94, 1.], detail=lambda P, N: masonry(np.c_[np.arctan2(P[:, 2], P[:, 0])*.16, P[:, 1], P[:, 2]*0], N*[0, 1, 0]+[0, 0, .5], .008, 4, wide=.14, tall=.10), fine=.006, dense=.8)
    s.solid('face', 'stone', head(), 760, lambda P, N: masonry(P, N, .008, 6, tall=.082, wide=.17)-.006*step(.80, .95, ridge(P, 5, 3, 2)), cell=.0055, dense=1.35); K.end('face')
    q = np.linspace(0, 2*np.pi, 13); s.solid('link', 'iron', limb(np.c_[np.cos(q)*.095, np.sin(q)*.165, q*0], np.full(13, .036), n=24), 96, lambda P, N: -.004*dents(P, 22, 3), cell=.005, dense=.7); K.end('link'); s.solid('ring', 'iron', limb(np.c_[np.cos(q)*.095, np.sin(q)*.165, q*0], np.full(13, .036), n=24), 36, lambda P, N: -.004*dents(P, 22, 3), cell=.006, dense=.4); K.end('ring')
    K.bar('girder', 'iron', [(-.10, .075), (.10, .075), (.10, .045), (.045, .03), (.045, -.03), (.10, -.045), (.10, -.075), (-.10, -.075), (-.10, -.045), (-.045, -.03), (-.045, .03), (-.10, .045)], [0, .8, 1.6], detail=lambda P, N: -.003*dents(P, 20, 2)+H.rivets(P*[1, 1, 0], [(x, y, 0) for y in np.linspace(.06, 1.54, 13) for x in (-.075, .075)], .012)*(np.abs(N[:, 2]) > .7), fine=.0045)
    K.bar('plate', 'iron', H.section(.170, .022, .25), [0, .75, 1.5], detail=lambda P, N: -.0045*dents(P, 13, 4)-.002*dents(P, 34, 6)+H.rivets(P*[1, 1, 0], [(x, y, 0) for y in np.linspace(.05, 1.45, 11) for x in (-.145, .145)], .011)*(np.abs(N[:, 2]) > .7)-.006*step(.010, .003, np.abs(((P[:, 1]+.25) % .5)-.25))*(np.abs(N[:, 2]) > .7), fine=.0045, dense=1.3)
    K.bar('strap', 'iron', H.section(.042, .012, .3), [0, .7], detail=lambda P, N: -.003*dents(P, 24, 2)+H.rivets(P*[1, 1, 0], [(0, y, 0) for y in np.linspace(.05, .65, 7)], .012)*(N[:, 2] > .7), fine=.004)
    BK = .29; V, F = H.plate(s, H.SIGN*BK, .016); W, T = H.finer(V, F, 5); s.put('mask', 'iron', (W+normals(W, T)*(-.0032*dents(W, 24, 3)-.006*step(.012, -.004, flat_far(H.EYE*BK, W[:, :2]))*(W[:, 2] > .012))[:, None], T), (V, F), dense=1.2); K.end('mask')
    s.sweep('spike', 'horny', [(0, 0, 0), (.060, .040, .01), (.130, .120, .012), (.150, .225, .006), (.118, .325, 0)], [.040, .038, .030, .019, .003], 7, 7, detail=lambda t, a: .05*np.sin(t*60+np.sin(a))*step(.7, .1, t)); K.end('spike')
    for n, sd in (('slag', 4), ('slag2', 13)): s.solid(n, 'slag', H.rock(sd, .150), 62, lambda P, N: .0045*fbm(P, 16, 3)-.0045*step(.62, .88, ridge(P, 7, 2, 2)), cell=.005, dense=.7); K.end(n)
    s.solid('scoop', 'iron', cut(box((0, 0, 0), (.085, .075, .16), .012), box((-.035, .03, 0), (.085, .075, .135), .01), .003), 90, lambda P, N: -.003*dents(P, 22, 7), cell=.0045, dense=.9); K.end('scoop')
    s.solid('trough', 'basalt', cut(box((0, 0, 0), (.11, .075, .5), .012), box((0, .05, 0), (.070, .085, .7), .02), .004), 90, lambda P, N: -.005*dents(P, 14, 3)-.004*step(.7, .9, ridge(P, 6, 4, 2)), cell=.006, dense=.8); K.end('trough')
    K.bar('fire', 'fire', H.section(.25, .012, .3), [0, .25, .5], fine=.007, dense=.8)
    K.bar('pour', 'pour', H.section(.060, .016, .4), [0, .25, .5, .75, 1.], lambda y: (1.+.07*np.sin(y*7+1)-.12*y, .003*np.sin(y*9), .0), fine=.006, dense=.8)

    # the rock you push: a cube, his face cut in on every side, its corners worn round
    def cube(P, N): q = across(P); d, e = H.sign(q/.215); on = np.abs(N[:, 1]) < .5; return on*(.010*step(.10, .16, np.abs(d))*0-.013*step(.004, -.004, d)*step(-.01, .02, e)-.022*step(.01, -.01, e))-.004*dents(P, 9, 3)-.002*dents(P, 24, 5)-.006*step(.72, .92, ridge(P, 4, 6, 2))
    s.solid('block', 'stone', box((0, .2625, 0), (.2875, .2625, .2875), .040), 96, cube, cell=.0055, dense=1.8); K.end('block')
    K.tube('raft', 'basalt', lambda u, y: tuple(q*(1+.035*np.sin(u*2*np.pi*3+1)+.02*np.sin(u*2*np.pi*7))*np.interp(y, [-.11, -.02, 0], [.80, 1., .95])*.25 for q in (np.cos(u*2*np.pi), np.sin(u*2*np.pi))), 14, [-.11, -.02, 0], detail=lambda P, N: -.006*step(.05, .0, cracks(P))*(N[:, 1] > .4)-.002*dents(P, 20, 2), fine=.005, dense=1.4)
    K.bar('slab', 'stone', H.section(.25, .04, .2), [0, .25, .5], detail=lambda P, N: masonry(P, N, .006, 9, tall=.125, wide=.17)*(np.abs(N[:, 2]) > .6)-.002*dents(P, 20, 3), fine=.006, dense=1.1)
    K.bar('head', 'iron', H.section(.25, .20, .22), [0, .06, .10, .30, .34, .40], lambda y: (np.interp(y, [.06, .10, .30, .34], [1.08, .94, .94, 1.08]), 0, 0), detail=lambda P, N: -.005*dents(P, 11, 4)-.0025*dents(P, 30, 6)+H.rivets(np.c_[across(P), P[:, 0]*0], [(x, .115 if t else -.225, 0) for t in (0, 1) for x in np.linspace(-.19, .19, 5)], .015)*(np.abs(N[:, 1]) < .5), fine=.0055, dense=1.2)
    # the way a rock goes, seen from its back side: hoof marks that point to the goal (+y), and the plate where it must stand, with his sign
    K.bar('lane', 'stone', H.section(.29, .03, .2), [0, .5, 1.], detail=lambda P, N: (N[:, 2] < -.6)*(-.010*step(.022, .014, hoofs(P))-.006*step(.006, .0, np.abs(np.abs(P[:, 0])-.235)-.006))-.002*dents(P, 18, 4), fine=.0055, dense=1.5)
    K.bar('pad', 'iron', H.section(.31, .035, .2), [0, .31, .62], detail=lambda P, N: (N[:, 2] < -.6)*(-.010*step(.004, -.004, H.sign(padded(P))[0]*.23)-.007*step(.006, .0, np.abs(np.maximum(np.abs(P[:, 0]), np.abs(P[:, 1]-.31))-.265)-.007))-.0025*dents(P, 18, 4), fine=.005, dense=1.6)

# ------------------------------------------------------------------ paint
def paint(B):
    import coat, paint as pt; from coat import hexa, mix, ramp, ss, shut, SCAN, Tree
    HARD_ = B.on(*HARD); n = np.where(HARD_[:, None], B.n0, B.n); B.n = n; B.slope = np.clip(((B.fine-n) @ coat.LIGHT)*1.7, -1, 1); P = B.P*B.h; P = P-np.c_[P[:, 0]*0, P[:, 0]*0, 1.3*B.piece]; B.P = P; sl = B.slope; N = len(P); B.hot = np.zeros(N); ids = lambda m: np.nonzero(m)[0]
    ember = lambda v: ramp(v, '#8a1a05', '#ec430a', '#ff7618', '#ffa634')
    def iron(B, m):
        r = B.scan(f'{SCAN}/rust.jpg', .30, 3, m=m); v = .42+.55*(B.fbm(14, 6, m=m)-.5)+.15*r+.50*sl[m]-.25*B.hollow[m]; c = ramp(v, '#16171b', '#34363c', '#5f636a', '#a9acb0'); c = mix(c, ramp(.5+.4*r, '#24140f', '#4e2a1c', '#7c4a2e'), .45*ss(.58, .72, B.fbm(11, 9, m=m)+.12*r)); c = mix(c, hexa('#cfd0d2'), .80*B.wear[m])*shut(B, m, .32); f = ss(.30, .75, B.wear[m])*ss(.54, .66, B.fbm(5, 21, m=m)); B.hot[ids(m)] = f; return mix(c, ember(.25+.6*f), f)   # an edge here and there is still hot from the fire
    def basalt(B, m):
        v = .42+.50*(B.fbm(8, 4, m=m)-.5)+.44*sl[m]+.16*n[m, 1]; c = ramp(v, '#1b171d', '#36303a', '#564b55', '#8c7d7e'); c = mix(c, hexa('#a99c97'), .45*B.wear[m]+.30*ss(.4, .9, n[m, 1])); return c*shut(B, m, .3)
    def stone(B, m):
        """Black ashlar, soot from above, and the red of the lava in what looks down."""
        v = .42+.45*(B.fbm(6, 4, m=m)-.5)+.50*sl[m]-.30*B.hollow[m]; c = ramp(v, '#17131a', '#332c37', '#574a52', '#8f7e7a'); c = mix(c, hexa('#5a2a1c'), .30*ss(.50, .70, B.fbm(5, 11, m=m))); return mix(c, hexa('#a5968c'), .55*B.wear[m])*shut(B, m, .3)
    def horn(B, m):
        """The towers: plates of black stone below, bleached to old horn at the tip, and slits where the watch burns its fire."""
        L = smooth_line(TOWER, 200); q = np.linspace(0, 1, 200)[Tree(L).query(P[m])[1]]; v = .40+.42*(B.fbm(6, 2, m=m)-.5)+.50*sl[m]-.2*B.hollow[m]; c = ramp(v, '#19151b', '#38303a', '#5c4e54', '#94827c'); c = mix(c, ramp(v+.1, '#4a3a30', '#8a7058', '#c0a582', '#ecdcb4'), ss(.60, .92, q)); return mix(c, hexa('#b5a596'), .5*B.wear[m])*shut(B, m, .3)
    def horny(B, m): t = np.clip(P[m, 1]/.32, 0, 1); v = .06+.98*t**1.25+.42*(B.fbm(6, 2, m=m)-.5)-.34*sl[m]; return ramp(v, '#e9d8ae', '#c4a47a', '#83644c', '#43322d', '#1d1618')*shut(B, m, .34)
    def slag(B, m):
        v = .40+.55*(B.fbm(9, 4, m=m)-.5)+.40*sl[m]+.22*n[m, 1]; c = ramp(v, '#1d181d', '#3a3239', '#574a50', '#8a7a78'); r = np.abs(pt.noise(P[m]+.03*(B.fbm(12, 3, m=m)-.5)[:, None], 9, 5)-.5); w = ss(.48, .60, B.fbm(4, 12, m=m)); f = ss(.024, .006, r)*w; B.hot[ids(m)] = f; return mix(c*shut(B, m, .3), ember(.2+.9*f), f)
    def fire(B, m):
        v = B.fbm(9, 3, m=m)+.25*(pt.noise(P[m]*[14, 5, 14], 1, 4)-.5); B.hot[ids(m)] = 1; return ember(.15+1.5*(v-.22))
    def pour(B, m):
        x, y = P[m, 0], P[m, 1]; v = .60+.55*(pt.noise(np.c_[x*34, y*3.2, x*0], 1, 4)-.5)+.5*(B.fbm(9, 2, m=m)-.5)-.30*ss(.035, .062, np.abs(x)); B.hot[ids(m)] = 1; return ember(v)
    C = B.base(basalt=basalt, stone=stone, horn=horn, horny=horny, iron=iron, slag=slag, fire=fire, pour=pour)
    # slits in the towers, on the side that looks at you: rows of three, narrow and high
    m = B.on('tower'); q = P[m]; L = smooth_line(TOWER, 300); i = Tree(L).query(q)[1]; T = unit(np.gradient(L, axis=0)); side = np.cross(T[i], Z); a = ((q-L[i])*side).sum(1); y = (q*T[i]).sum(1); f = np.zeros(len(q))
    for k, (t, w) in enumerate(((.20, .060), (.38, .052), (.55, .040))):
        j = int(t*299); h = ((q-L[j])*T[j]).sum(1)
        for x in (-1, 0, 1): f = np.maximum(f, ss(1.15, .85, np.maximum(np.abs(a-x*w)/.0105, np.abs(h-(.012 if x == 0 else 0))/.042)))
    f = f*(n[m, 2] > .25); C[m] = mix(C[m], ember(.45+.5*f), f); B.hot[m] = f
    # his face: soot and fire round the mouth, the eyes and the nostrils; what lies inside is ember
    m = B.on('face'); q = P[m]; h = np.c_[np.abs(q[:, 0]), q[:, 1]]; e = flat_far(arr([[.13, .155], [.33, .235], [.325, .15], [.20, .095]]), h); k = flat_far(arr([[0, -.37], [.185, -.37], [.185, -.23], [.12, -.145], [0, -.145]]), h); w = np.linalg.norm((h-[.115, -.045])/[.05, .036], axis=1)-1
    near_ = np.maximum(ss(.075, .0, e), np.maximum(ss(.11, .0, k), ss(1.2, 0., w)))*(q[:, 2] > -.05); C[m] = mix(C[m], C[m]*[1.75, .85, .55]+arr([.10, .02, 0]), .75*near_); in_ = np.maximum(np.maximum(ss(.004, -.004, e), ss(.004, -.004, k)), ss(.1, -.1, w))*(q[:, 2] > -.02); C[m] = mix(C[m], ember(.35+.9*(B.fbm(10, 3, m=m)-.3)), in_); B.hot[m] = in_
    # his sign on the door: a slit of ember for an eye, a bright rim
    BK = .29; m = B.on('mask'); q = P[m, :2]/BK; e = flat_far(H.EYE, q); f = ss(.012, -.02, e)*(n[m, 2] > .5); C[m] = mix(C[m], hexa('#0c0708'), .9*ss(.05, .015, e)*(n[m, 2] > .5)); C[m] = mix(C[m]*1.25, ember(.45+.6*ss(0, -.03, e)), f); B.hot[m] = f; C[m] = mix(C[m], hexa('#cfc4b6'), .55*(n[m, 2] < .85)*(n[m, 1] > -.3))
    # the rock you push: his face pale where hands and years have worn it, two coals for eyes; the raft: fire in its cracks
    m = B.on('block'); q = across(P[m])/.215; d, e = H.sign(q); k = np.abs(n[m, 1]) < .5; C[m] = mix(C[m]*1.35, hexa('#b9a68c'), .62*k*ss(.03, -.03, d)*ss(-.01, .03, e)); C[m] = mix(C[m], hexa('#1a1012'), .75*k*ss(.0, .03, d)*ss(.09, .05, d)); f = k*ss(.012, -.012, flat_far(H.EYE, np.c_[np.abs(q[:, 0]), q[:, 1]])); C[m] = mix(C[m], ember(.45+.3*f), f); C[m] = mix(C[m], hexa('#c6b49b'), .55*B.wear[m]*(1-f)); B.hot[m] = f
    m = B.on('raft'); d = cracks(P[m]); up = n[m, 1] > .4; C[m] = mix(C[m]*1.15, hexa('#140d0f'), .7*up*ss(.022, .010, d)); f = up*ss(.010, .003, d); C[m] = mix(C[m], ember(.35+.5*f), f); B.hot[m] = f
    # hot edges on his sign: along the horns, the brow and round the nose, so that it can be read in the dark
    m = B.on('mask'); q = P[m, :2]/BK; h = np.c_[np.abs(q[:, 0]), q[:, 1]]; d = np.abs(H.sign(q)[0]); f = ss(.075, .015, d)*np.maximum(ss(.10, .30, q[:, 1]), ss(-.42, -.58, q[:, 1])); f = np.maximum(f, ss(.03, .0, np.abs(flat_far(H.NOSE, h)))*.9)*(n[m, 2] > -.5); C[m] = mix(C[m], ember(.35+.55*f), f); B.hot[m] = np.maximum(B.hot[m], f)
    # the track: its marks burn; the plate: his sign and its border
    m = B.on('lane'); up = n[m, 2] < -.5; d = hoofs(P[m]); f = up*ss(.026, .012, d); g = up*ss(.010, .003, np.abs(np.abs(P[m, 0])-.235)); C[m] = mix(C[m], hexa('#120c0e'), .7*up*ss(.045, .026, d)); f = np.maximum(f, .75*g); C[m] = mix(C[m], ember(.30+.6*f), f); B.hot[m] = f
    m = B.on('pad'); up = n[m, 2] < -.5; d, e = H.sign(padded(P[m])); f = up*ss(.02, -.03, d)*ss(-.01, .03, e); g = up*ss(.012, .004, np.abs(np.maximum(np.abs(P[m, 0]), np.abs(P[m, 1]-.31))-.265)); C[m] = mix(C[m], hexa('#120c0e'), .7*up*ss(.12, .03, d)); f = np.maximum(f, .8*g); C[m] = mix(C[m], ember(.25+.55*f), f); B.hot[m] = f
    # what lies in the scoops and in the trough is lava
    for name, y0 in (('scoop', -.025), ('trough', -.005)): m = B.on(name); q = P[m]; f = ss(y0+.006, y0-.006, q[:, 1])*(n[m, 1] > .3)*(np.abs(q[:, 0]) < .073); C[m] = mix(C[m], ember(.3+1.1*(B.fbm(9, 3, m=m)-.2)), f); B.hot[m] = f
    keep_ = B.hot[:, None]; return C*keep_+B.lit(C)*(1-keep_)

# where the road runs over the sea, in the measure of the land (x, z): the loose stones of the sea stay away from it
ROAD = [(-83, -14), (-112, -14), (-107, -36), (-112, -14), (-138, 8), (-185, 14), (-188, 40), (-207, 40), (-207, -30), (-248, -30), (-330, -30)]
# ------------------------------------------------------------------ put together (metres)
rx, ry, rz = (lambda d: spin(X, d)), (lambda d: spin(Y, d)), (lambda d: spin(Z, d)); FLIP = np.diag([-1., 1, 1])
def chain(M, a, b, sag, k, n, tint=1., far=True, link='link'):
    """A hanging chain of n links from a to b (metres), each turned a quarter against the one before."""
    a, b = arr(a), arr(b); t = np.linspace(0, 1, n+1); L = a+(b-a)*t[:, None]-Y*(4*sag*t*(1-t))[:, None]
    for i in range(n): d = L[i+1]-L[i]; l = np.linalg.norm(d); u = d/l; w = unit(np.cross(u, Z if abs(u[2]) < .9 else X)); M.put(link, (L[i]+L[i+1])/2, np.stack([w, u, np.cross(w, u)], 1) @ ry(90*(i % 2)), (k, l/1.32*1.22, k), tint, far)
def parts(new, dull, r):
    """Everything else on the road. The top of whatever you stand on is y 0, its middle x 0, z 0."""
    M = new('rock', light=1.); M.put('block', (0, 0, 0), None, 1., 1.)
    M = new('groove', light=1., ground=False); M.put('lane', (0, -.075, -2), rx(90), (1., 1., 1.), 1.1); [M.put('girder', (t*1.32, -.03, -2), rx(90), (.28, .625, .22), dull()) for t in (-1, 1)]            # 4 m of the track, its marks point to +z: that way the rock goes
    M = new('goal', light=1., ground=False); M.put('pad', (0, -.10, -1.24), rx(90), 1., 1.1)                                                                                                                 # the plate where it must stand, 2.5 square
    M = new('pillar', light=.8, ground=False); M.put('pier', (0, -7, 0), None, (1.62, 1.75, 1.62), 1.12)                                                                                              # half a width of 1: made wider in the game
    for i in range(5): a = i*72+r.uniform(-15, 15); M.put('pier', (np.cos(np.radians(a))*.92, -7, np.sin(np.radians(a))*.92), ry(a), (.70, (7-r.uniform(.5, 2.6))/4, .70), dull())
    M = new('rest', light=.8, ground=False); M.put('raft', (0, 0, 0), None, (1., 1., 1.), .001+1.); [M.put('pier', (np.cos(a)*.78, -7, np.sin(a)*.78), ry(a*50), (.42, (7-.25-.3*(i % 3))/4, .42), dull()) for i, a in enumerate(np.arange(9)/9*2*np.pi)]
    M = new('sink', light=1., ground=False); M.put('raft', (0, 0, 0), None, (1.7, 1.6, 1.7), 1.)
    # a slag boat, 3.8 along x and 3.4 wide: a crust with an iron rim and his horns before and behind
    M = new('boat', light=.8, ground=False)
    for i in range(2): M.put('slab', (-1.85, -.17, -.82+1.64*i), rz(-90) @ ry(90), (.80, 1.85, 1.05), dull())
    for s in (-1, 1): M.put('girder', (-1.9, .0, s*1.62), rz(-90), (.36, .59, .36), dull()); M.put('girder', (s*1.82, .0, -1.6), rx(90), (.36, .5, .36), dull()); [M.put('spike', (s*1.86, .0, t*1.45), np.diag([s, 1., t]) @ ry(-20), (.95, .95, .95), 1.) for t in (-1, 1)]; M.put('slag' if s > 0 else 'slag2', (s*.9, -.62, 0), ry(40*s), (2.2, .8, 2.6), dull())
    # the way over the lava, 3.6 wide and 8.8 long (z)
    M = new('beam', light=.9, ground=False)
    for i in range(3): M.put('plate', (-1.2+1.2*i, -.10, -4.4), rx(90), (.88, 1.467, 1.1), dull())
    for x in (-1.72, 1.72): M.put('girder', (x, -.12, -4.4), rx(90) @ ry(90), (.5, 1.375, .5), dull())
    for z in (-3.2, 0, 3.2): M.put('strap', (-1.75, .02, z), rz(-90) @ ry(-90), (1., 1.25, .5), dull(), False)
    # a hammer: 0 = what it swings on, its face 7 m lower
    M = new('hammer', light=.85, ground=False); [M.put('girder', (0, -5.6, z), None, (.9, .875, .7), dull()) for z in (-.24, .24)]; M.put('head', (0, -7., 0), None, (1.55, 1.5, 1.9), 1.); M.put('mask', (0, -5.72, 1.62), None, (.62, .62, 1.), 1.7); M.put('mask', (0, -5.72, 1.62), FLIP, (.62, .62, 1.), 1.7); M.put('mask', (0, -5.72, -1.62), ry(180), (.62, .62, 1.), 1.7); M.put('mask', (0, -5.72, -1.62), ry(180) @ FLIP, (.62, .62, 1.), 1.7); M.put('pier', (0, 0, -1.1), rx(90), (.8, .55, .8), dull())
    M = new('hammer_frame', light=.8)                                                                                                                                                                     # what it hangs in: 0 = the way (z), the axle 8 m up along z; two trestles, so that it swings free between them, across the way
    for t in (-1, 1):
        for s in (-1, 1): M.put('girder', (s*5., -4, t*2.35), rz(22.6*s), (.95, 2.06, .95), dull())
        M.put('spike', (0, 8.4, t*2.5), ry(90*t), (1.4, 1.4, 1.4), 1.)
    M.put('girder', (0, 8., -2.75), rx(90), (1.3, .86, 1.3), dull())
    M = new('press_frame', light=.8)                                                                                                                                                                      # what a press goes up and down in: 0 = its plate
    for t in (-1, 1): [M.put('girder', (s*3.1, -4, t*1.25), None, (1., 2.2, 1.), dull()) for s in (-1, 1)]; M.put('girder', (-3.5, 9.6, t*1.25), rz(-90), (1.1, 1.09, 1.), dull())
    M = new('tile', light=1., ground=False); [M.put('slab', (-2+0*i, -.17, -.88+1.76*i), rz(-90) @ ry(90), (.86, 2., 1.05), 1.1*dull()) for i in range(2)]; [M.put('girder', (-2, -.02, s*1.72), rz(-90), (.3, .625, .25), dull()) for s in (-1, 1)]    # 4 x 3.5
    M = new('press', light=.9, ground=False); M.put('raft', (0, 0, 0), rx(180), (1.55, 1.9, 1.55), 1.); M.put('stack', (0, .7, 0), None, (1.75, .42, 1.75), dull()); [M.put('girder', (x, 2., 0), None, (.7, .85, .8), dull()) for x in (-.7, .7)]; [M.put('spike', (np.cos(a)*1.25, .75, np.sin(a)*1.25), ry(-np.degrees(a)), (.9, .8, .9), 1.) for a in np.arange(6)/6*2*np.pi]; M.put('head', (0, 6.9, 0), None, (1.7, .5, 1.6), dull())    # round, 1.55; 0 = its face, hot
    M = new('ridge', light=.8, ground=False); [M.put('pier', (x, -5, z), ry(a), (k, (16-d)/4, k), dull()) for x, z, a, k, d in ((-2.2, 0, 0, 1.9, .4), (0, .3, 25, 2.0, 0), (2.2, -.1, 50, 1.9, .7), (-1.2, .9, 10, 1.2, 3.), (1.3, 1., 40, 1.1, 5.))]                                                     # 6 wide, top 11: put them side by side
    # ---- masonry
    M = new('court_wall', light=.8); M.put('wall', (0, -4, 0), None, (1.5, 3.15, 1.1), dull()).put('wall', (0, 8.3, 0), None, (1.42, .2, 1.45), 1.15*dull()); M.put('pier', (-2.9, -4, .75), None, (1.1, 2.9, 1.1), dull()); M.put('fire', (.3, 3.1, .60), None, (.16, 1.1, 1.), 1.); [M.put('spike', (x, 9., .3), ry(-90) @ rz(-14), (.9, 1.1, .9), 1.) for x in (-1.6, 1.4)]           # 5.8 wide: put them side by side
    M = new('mouth', light=.85); M.put('fire', (0, .0, .1), None, (1.6, 1.3, 1.), 1.); [M.put('girder', (s*1.55, -.2, .55), None, (.8, .56, .9), dull()) for s in (-1, 1)]; M.put('girder', (-1.9, 3.1, .6), rz(-90), (.9, .59, 1.), dull()); [M.put('mask', (0, 4.7, .62), t, (.95, .95, 1.5), 1.7) for t in (None, FLIP)]   # a furnace mouth in a wall, 2.6 wide: there a rock goes in
    # between the two rocks: a low foot of stone and an iron fence, so that you see the other one push. 14 wide, 2.6 high
    M = new('middle', light=.85, ground=False); [M.put('wall', (-4.55+4.55*i, -.1, 0), None, (1.17, .17, .75), dull()) for i in range(3)]
    for x in (-6.75, -2.25, 2.25, 6.75): M.put('girder', (x, .3, 0), None, (.62, .34, .8), dull()); M.put('head', (x, 2.38, 0), None, (.40, .26, .52), dull())
    for y, k in ((2.32, .42), (1.02, .34)): M.put('girder', (-6.8, y, 0), rz(-90), (k, 2.125, k), dull())
    for x in (-5.65, -4.5, -3.35, -1.15, 0, 1.15, 3.35, 4.5, 5.65): M.put('strap', (x, .5, 0), None, (.36, .66, .9), dull())
    [M.put('mask', (x, 1.45, .22), t, (.40, .40, 1.), 1.6) for x in (-6.75, 6.75) for t in (None, FLIP)]
    # ---- the third gate: stone, two channels where the rocks go in; free 5.4, 6 high. gate3_door: two halves that slide apart
    G = new('gate3', light=.75)
    for s in (-1, 1):
        G.put('pier', (s*3.35, -1, 0), None, (1.35, 2.35, 1.6), dull()).put('pier', (s*8.05, -1, -.1), ry(20), (1.7, 2.6, 1.7), dull()).put('wall', (s*5.4, 3.0, -.1), None, (1.05, 1.45, 1.5), dull())              # between them, below, the mouth of the channel
        G.put('fire', (s*5.4, .0, -1.1), None, (1.6, 1.3, 1.), 1.); G.put('girder', (s*4.0, .0, -2.2), rx(90), (.5, 1.1, .5), dull()).put('girder', (s*6.8, .0, -2.2), rx(90), (.5, 1.1, .5), dull()); G.put('girder', (s*5.4-1.9, 2.75, .72), rz(-90), (.6, .6, .9), dull())
        [G.put('mask', (s*5.4, 5.6, .88), t, (1.15, 1.15, 1.4), 1.6) for t in (None, FLIP)]; G.put('tower', (s*4.6, 8.5, 0), np.diag([s, 1., 1.]), (1.25, 1.05, 1.25), 1.); G.put('slag', (s*9.05, .3, 1.2), ry(50*s), (1.7, 1.3, 1.5), dull())
    G.put('wall', (0, 6.0, .0), None, (2.7, .72, 1.5), dull()).put('face', (0, 9.9, .15), None, (1.75, 1.45, 1.6), 1.1)
    D = new('gate3_door', light=.85, ground=False); D.put('slab', (0, 0, 0), None, (.0001+1.34, 3., 1.2), 1.1*dull()); [D.put('strap', (-1.3, y, .14), rz(-90), (1.4, .93, 1.4), dull()) for y in (.8, 5.1)]; D.put('head', (.85, 2.4, .2), None, (.42, .8, .45), dull())                 # 2.7 wide, 0 in its middle: once at x -1.35, once turned over at 1.35
    # ---- what hangs and rides
    M = new('chain', light=1., ground=False); chain(M, (0, 0, 0), (0, -10.6, 0), 0, .52, 16, 1.25); M.put('head', (0, -11.1, 0), None, (.34, .26, .40), 1.)                                                    # 0 = where it hangs; you hang on it down to 9.4: the weight below your feet
    M = new('lift', light=1., ground=False); M.put('raft', (0, 0, 0), None, (1.7, 1.2, 1.7), 1.); [chain(M, (x*1.25, -.05, z*1.25), (0, 5.2, 0), 0, .5, 5, 1.2, True, 'ring') for x, z in ((1, 1), (-1, 1), (1, -1), (-1, -1))]; [M.put('spike', (np.cos(a)*1.45, -.05, np.sin(a)*1.45), ry(-np.degrees(a)), .75, 1.) for a in (.0, 1.57, 3.14, 4.71)]
    M = new('bridge', light=.85, ground=False)                                                                                                                                                         # 15 long (x), 4.2 wide
    for i in range(5): M.put('slab', (-6.+3*i, -.18, -2.1), rx(90), (1.48, 2.1, 1.1), dull()); M.put('girder', (-6.+3*i, -.5, -2.3), rx(90), (.5, .72, .5), dull(), i % 2 == 0)
    for s in (-1, 1):
        for i in range(4): M.put('pier', (-7.2+4.8*i, -.8, s*2.25), None, (.42, .55, .42), dull()); (i < 3) and chain(M, (-7.2+4.8*i, 1.25, s*2.25), (-2.4+4.8*i, 1.25, s*2.25), .45, .46, 4, 1.1, True, 'ring')
    # ---- along the way
    M = new('heap', light=.45); [M.put('slag' if i % 2 else 'slag2', (x, .05, z), ry(a), (k, k*h, k), .55*dull()) for i, (x, z, a, k, h) in enumerate(((0, 0, 10, 4.6, .72), (1.7, .7, 80, 3., .6), (-1.8, -.3, 200, 3.2, .62), (.6, -1.4, 140, 2.6, .5), (-2.9, .8, 30, 1.3, .7), (2.9, -.6, 300, 1.2, .7)))]
    M = new('cart', light=.85); M.put('head', (0, .55, 0), None, (.95, .68, 1.6), 1.); M.put('slag', (0, 1.72, .3), ry(30), (1.45, .8, 1.7), 1.); M.put('slag2', (.2, 1.7, -.7), ry(100), (1.2, .7, 1.2), 1.)
    for x in (-1.08, 1.08):
        for z in (-.85, .85): M.put('raft', (x, .52, z), rz(-90*np.sign(x)), (.52, .8, .52), .9)
    for x in (-.6, .6): M.put('strap', (x, .75, 1.5), rx(82), (.7, .75, 1.6), dull())
def models(P):
    from scenery import Model; r = np.random.default_rng(7); L = []; new = lambda n, **k: L.append(Model(n, P, **k)) or L[-1]; dull = lambda: r.uniform(.84, 1.08)*arr([1, r.uniform(.96, 1), r.uniform(.94, 1.02)])
    # ---- the fortress: about 86 m wide and 78 m high over the lava
    F = new('fortress', light=.86, ground=False); C0 = 17.                                                                                       # the crag is so high
    for ring_, (rad, m, hi, wide) in enumerate(((30, 21, 9, 11), (23, 17, 15, 11), (14, 10, 18.5, 12))):                                          # organ pipes of basalt, lower to the outside
        for i in range(m): a = i/m*2*np.pi+ring_*.3; q = r.uniform(.92, 1.10); x, z = np.cos(a)*rad*q*1.18, np.sin(a)*rad*q*.80-4; k = wide*r.uniform(.8, 1.15)/1.2; h = hi*r.uniform(.72, 1.12); F.put('pier', (x, -2, z), ry(r.uniform(0, 60)) @ rz(r.uniform(-2, 2)), (k, (h+2)/4, k), dull())
    F.put('face', (0, C0+15.6, 8), rx(-3), (9.6, 9.4, 9.0))                                                                                      # 34 m wide, 31 m high
    F.put('fire', (0, C0+.6, 13.5), None, (4.2, 5.6, 2), 1.).put('fire', (0, C0+17.2, 9.5), None, (7.6, 3.6, 2), 1.)                             # behind the mouth and behind the eyes
    F.put('wall', (0, C0-3, -5), None, (11.5, 6.6, 9.5), .92).put('wall', (0, C0+20, -7), None, (7.6, 3.7, 7.0), .88)                             # the keep behind him
    for s in (-1, 1):
        S = np.diag([s, 1., 1.])
        F.put('wall', (s*21.5, C0-4, 1), ry(-16*s), (4.6, 4.5, 7.5), dull()).put('wall', (s*29, C0-6, -3), ry(-34*s), (3.8, 3.3, 6.5), dull())      # shoulders
        F.put('tower', (s*17.5, C0+12, -1), S, (11.8, 10.8, 11.8), 1.)                                                                            # the horns: tips 74 m over the lava
        for i in range(4): F.put('spike', (s*(17.8+3.9*i), C0+13.4-3.4*(i > 1), 5.2-1.3*i), S @ ry(30) @ rz(24), 3.0, dull(), True)                    # teeth on the shoulder
        chain(F, (s*27.5, C0+42, 0), (s*60, 5, 26), 9, 10.5, 9, 1.35)                                                                                    # chains as thick as trees, down to their stakes in the lava
        for dx, dz, h in ((0, 0, 8), (3.4, -2, 5), (-2.6, 2.4, 4)): F.put('pier', (s*60+dx, -2, 26+dz), ry(20*dx), (5.2, (h+2)/4, 5.2), dull())
        for x, z, h, k in ((6.5, -9, 9.5, 5.2), (11.5, -13, 7.2, 4.4)): F.put('stack', (s*x-1.5*(s > 0), C0+30-.4*x, z), rz(-2*s), (k, h/4*1.6, k), dull())
    F.put('stack', (0, C0+33, -8), None, (6.6, 4.4, 6.6), .95)
    F.put('trough', (0, C0+1.6, 21), None, (13, 6, 3.4), 1.)                 # what runs out of his mouth, into the sea
    # ---- the bowl of the sea: basalt round it, high at the back, and a lip in front
    B = new('caldera', light=.62, ground=False)
    for i in range(54):
        a = (i+r.uniform(-.2, .2))/54*2*np.pi; front = np.exp(-((a-np.pi/2)/.95)**2); q = 91+r.uniform(-2, 4); k = r.uniform(12, 17); h = (3+r.uniform(0, 11)*(.5+.5*np.cos(a+np.pi/2)**2))*(1-front)-1.6*front
        B.put('pier', (np.cos(a)*q, -34, np.sin(a)*q), ry(r.uniform(0, 60)) @ rx(r.uniform(-3, 3)), (k, (34+h)/4, k), dull())
    road = lambda x, z: min(np.linalg.norm(arr([-236+1.55*z, -12-1.55*x])-(arr(p)+(arr(q)-arr(p))*t)) for p, q in zip(ROAD, ROAD[1:]) for t in np.linspace(0, 1, 9))
    for i in range(40):
        a = r.uniform(0, 2*np.pi); q = r.uniform(30, 84); k = r.uniform(4, 11)
        if road(np.cos(a)*q, np.sin(a)*q) > 17+k: B.put('slag' if i % 2 else 'slag2', (np.cos(a)*q, 0, np.sin(a)*q), ry(r.uniform(0, 360)), (k, k*.8, k), dull())
    # ---- the second gate: iron, and a wheel that lava turns
    G = new('gate2', light=.72)
    for s in (-1, 1):
        G.put('wall', (s*4.25, -.1, 0), None, (.77, 1.95, 1.30), dull()).put('wall', (s*4.25, 7.6, 0), None, (.86, .30, 1.45), 1.1*dull())
        G.put('girder', (s*2.72, 0, .42), ry(90), (1.0, 1.14, .9), dull()).put('girder', (s*2.72, 0, -.95), ry(90), (1.0, 1.14, .9), dull(), False)  # the rails the door runs in
        G.put('fire', (s*4.3, 1.9, .92), None, (.42, 1.75, 1.), 1.)                                                                                 # the fire in the pier, behind two bars
        for y in (1.9, 3.0, 4.1, 5.3): G.put('strap', (s*4.3-.62, y, 1.0), rz(-90), (.9, .44, 1.4), dull())
        G.put('tower', (s*4.3, 8.6, 0), np.diag([s, 1., 1.]), (1.05, .92, 1.05), 1.)                                                                 # two horns, like those of the fortress
        for n, x, z, k, a in (('slag', 5.6, 1.0, 1.4, 20), ('slag2', 3.4, 1.35, .9, 100)): G.put(n, (s*x, .28*k, z), ry(a*s), (k, k*.8, k), dull())
    G.put('girder', (-4.6, 7.45, .55), rz(-90), (1.5, 1.44, 1.3), dull()).put('girder', (-4.6, 7.2, -.75), rz(-90), (1.5, 1.44, 1.3), dull(), False)
    for x in (-1.5, 1.5): chain(G, (x, 7.4, -.35), (x, 5.9, -.35), 0, .9, 3, far=True)
    G.put('pier', (-6.6, 0, -1.5), ry(15), (1.5, 1.75, 1.5), dull()).put('pier', (-7.9, 0, -2.3), ry(40), (1.6, 2.35, 1.6), dull()).put('pier', (-9.0, 0, -1.2), ry(5), (1.5, 1.5, 1.5), dull())
    G.put('girder', (-6.6, 4.3, -1.6), rx(90), (.75, .52, .75), dull())                                                                              # the axle
    G.put('trough', (-8.3, 8.5, -2.5), rx(4), (1.5, 1.4, 1.35), 1.).put('pour', (-8.35, 8.55, .28), rz(180), (1.3, .42, 1.6), 1.)               # it falls on the scoops ...
    G.put('pour', (-9.62, 4.9, .15), rz(180), (1.25, 1.2, 1.6), 1.).put('trough', (-9.62, .12, 1.1), None, (1.7, 1.2, 1.1), 1.)                     # ... and out of them, into a channel
    for i in range(2): G.put('plate', (-2.75+2.75*i, 6.52, .02), rz(-90), (1.02, .46, 1.3), dull())                                                    # over the door
    G.put('plate', (-2.75, .04, -.35), rz(-90) @ rx(0), (.9, .92, 3.0), .7*dull(), False)
    D = new('gate2_door', light=.8, ground=False)
    for i in range(4): D.put('plate', (-2.04+1.36*i, .05, 0), ry(180*(i % 2)), (1.0, .98, 1.3), dull())
    for y in (.75, 5.25): D.put('strap', (-2.7, y, .16), rz(-90), (1.5, 1.93, 1.4), dull())
    for s in (-1, 1): D.put('mask', (0, 3.05, .14), np.diag([s, 1., 1.]), (1.95, 1.9, 1.7), 1.7)
    for i in range(6): D.put('spike', (-2.3+.92*i, .28, 0), rz(180+20), (.75, .55, .75), dull(), False)
    W = new('gate2_wheel', light=.92, ground=False); n = 10; R0 = 2.95
    for i in range(n):
        T = rz(-i*360/n); mid = T @ Y*R0
        for z in (-.60, .60): W.put('strap', mid+T @ arr([-.96, 0, z]), T @ rz(-90), (2.1, .69, 2.0), dull())
        W.put('scoop', T @ rz(-18) @ Y*(R0+.05), T @ rz(-18) @ rz(-90), (1.25, 1.5, .92), 1.)
        if i % 2 == 0:
            for z in (-.5, .5): W.put('strap', T @ arr([0, .3, z]), T, (2.6, .92, 2.4), dull())
    W.put('pier', (0, 0, -1.05), rx(90), (1.25, .53, 1.25), dull()); W.put('spike', (0, 0, 1.0), rx(90), (1.6, .8, 1.6), 1.)
    parts(new, dull, r)
    for M in L: M.done()
    for M in (F, B): V = M.V; M.V = V/7; M.shade(); M.V = V                                                                                        # so big a thing has big shadows: looked at as if it were 12 m
    for M in L:
        if M not in (F, B): M.shade()
    return L, {'about': 'art/sky/forge/cowroad.py', 'at': {'gate2_door': [0, 0, -.35], 'gate2_wheel': [-6.6, 4.3, .2]}}
if __name__ == '__main__': import scenery; scenery.build(globals(), __file__)
