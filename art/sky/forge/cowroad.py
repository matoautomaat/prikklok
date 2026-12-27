"""The long road to Warlord Ashyoke, 熔角堡: the forge fortress of a mad lava bull, seen from far away, and the iron gate with the lava wheel on the way to it.
The fortress IS the bull: his brow, eyes and muzzle are masonry, his mouth is the furnace, his horns are the two towers. Own design; made with the same tools, stone, iron and sign as the
Horned Gate (horngate.py), so that both look built by the same herd. Nothing from the library or from outside (the scan in the rust is that of ../paint_forge, CC0).
    python art/sky/forge/cowroad.py --game        -> web/sky/assets/peak/cowroad.pack      (--from paint, --from pack, --fast)

WHAT IS IN THE PACK. Metres, y up, the front looks to +z. Each also as <name>_light, for tier low and for far away.
  fortress        its own zero point: the lava under the middle of the crag. Only to look at from far: nobody walks on it
  caldera         the rim of black pipes round the lava sea (91 m, to be made wider), low in front, where it runs over; its zero point: the middle of the sea
  gate2           the threshold = 0. Free between the piers: 5.4 wide (x -2.7..2.7), 6.0 high
  gate2_door      put it at (0, 0, -.35) of the gate; it goes straight UP by 5.6 to open
  gate2_wheel     its axle: put it at (6.6, 4.3, .2) of the gate and turn it round z (the lava falls on its outer side: it turns clockwise as you come up to it)
"""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solid import *
from solid import arr, unit, spin, step
import horngate as H
X, Y, Z = np.eye(3); SIZE, CELL, QUALITY = 1024, .0045, 80
NAMES = ['pier', 'wall', 'tower', 'stack', 'face', 'link', 'girder', 'plate', 'strap', 'mask', 'spike', 'slag', 'slag2', 'scoop', 'trough', 'fire', 'pour']
HARD = {'pier', 'wall', 'stack', 'face', 'girder', 'plate', 'strap', 'mask', 'slag', 'slag2', 'scoop', 'trough'}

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
def shape(s):
    from scenery import Kit; from smithy import normals; K = Kit(s, NAMES)
    K.tube('pier', 'basalt', hexa_, np.arange(6)/6, [0, .5, 1.], detail=lambda P, N: -.007*dents(P*[1, .5, 1], 11, 1)-.006*step(.70, .92, ridge(P*[2, 9, 2], 1, 3, 2))+.0012*fbm(P, 40, 1), dense=1.1)
    K.bar('wall', 'stone', H.section(.50, .17, .07), [0, .5, 1.], lambda y: (1-.10*y, 0, 0), detail=lambda P, N: masonry(P, N, seed=1), fine=.007, dense=.9)
    s.sweep('tower', 'horn', TOWER, TR, 10, 13, up=(0, 0, 1), detail=lambda t, a: -.055*step(.16, .03, np.abs(((t*21) % 1)-.5)*-1+.5)-.03*(np.sin(np.floor(t*21)*7.3+np.round(a*1.6)*3.1) > .3)+.07*(np.abs(((t*5.25+.12) % 1)-.5) > .455), dense=1.25); K.end('tower')
    R = lambda y: np.interp(y, [0, .60, .62, .70, .72, .93, .94, 1.], [.205, .150, .172, .172, .146, .128, .158, .162])
    K.tube('stack', 'stone', lambda u, y: (np.cos(u*2*np.pi)*R(y), np.sin(u*2*np.pi)*R(y)), 8, [0, .60, .62, .70, .72, .93, .94, 1.], detail=lambda P, N: masonry(np.c_[np.arctan2(P[:, 2], P[:, 0])*.16, P[:, 1], P[:, 2]*0], N*[0, 1, 0]+[0, 0, .5], .008, 4, wide=.14, tall=.10), fine=.006, dense=.8)
    s.solid('face', 'stone', head(), 760, lambda P, N: masonry(P, N, .008, 6, tall=.082, wide=.17)-.006*step(.80, .95, ridge(P, 5, 3, 2)), cell=.0055, dense=1.35); K.end('face')
    q = np.linspace(0, 2*np.pi, 13); s.solid('link', 'iron', limb(np.c_[np.cos(q)*.095, np.sin(q)*.165, q*0], np.full(13, .036), n=24), 96, lambda P, N: -.004*dents(P, 22, 3), cell=.005, dense=.7); K.end('link')
    K.bar('girder', 'iron', [(-.10, .075), (.10, .075), (.10, .045), (.045, .03), (.045, -.03), (.10, -.045), (.10, -.075), (-.10, -.075), (-.10, -.045), (-.045, -.03), (-.045, .03), (-.10, .045)], [0, .8, 1.6], detail=lambda P, N: -.003*dents(P, 20, 2)+H.rivets(P*[1, 1, 0], [(x, y, 0) for y in np.linspace(.06, 1.54, 13) for x in (-.075, .075)], .012)*(np.abs(N[:, 2]) > .7), fine=.0045)
    K.bar('plate', 'iron', H.section(.170, .022, .25), [0, .75, 1.5], detail=lambda P, N: -.0045*dents(P, 13, 4)-.002*dents(P, 34, 6)+H.rivets(P*[1, 1, 0], [(x, y, 0) for y in np.linspace(.05, 1.45, 11) for x in (-.145, .145)], .011)*(np.abs(N[:, 2]) > .7)-.006*step(.010, .003, np.abs(((P[:, 1]+.25) % .5)-.25))*(np.abs(N[:, 2]) > .7), fine=.0045, dense=1.3)
    K.bar('strap', 'iron', H.section(.042, .012, .3), [0, .7], detail=lambda P, N: -.003*dents(P, 24, 2)+H.rivets(P*[1, 1, 0], [(0, y, 0) for y in np.linspace(.05, .65, 7)], .012)*(N[:, 2] > .7), fine=.004)
    BK = .29; V, F = H.plate(s, H.SIGN*BK, .016); W, T = H.finer(V, F, 5); s.put('mask', 'iron', (W+normals(W, T)*(-.0032*dents(W, 24, 3)-.006*step(.012, -.004, flat_far(H.EYE*BK, W[:, :2]))*(W[:, 2] > .012))[:, None], T), (V, F), dense=1.2); K.end('mask')
    s.sweep('spike', 'horny', [(0, 0, 0), (.060, .040, .01), (.130, .120, .012), (.150, .225, .006), (.118, .325, 0)], [.040, .038, .030, .019, .003], 7, 7, detail=lambda t, a: .05*np.sin(t*60+np.sin(a))*step(.7, .1, t)); K.end('spike')
    for n, sd in (('slag', 4), ('slag2', 13)): s.solid(n, 'slag', H.rock(sd, .150), 62, lambda P, N: .0045*fbm(P, 16, 3)-.0045*step(.62, .88, ridge(P, 7, 2, 2)), cell=.005, dense=.7); K.end(n)
    s.solid('scoop', 'iron', cut(box((0, 0, 0), (.085, .075, .16), .012), box((-.035, .03, 0), (.085, .075, .135), .01), .003), 90, lambda P, N: -.003*dents(P, 22, 7), cell=.0045, dense=.9); K.end('scoop')
    s.solid('trough', 'basalt', cut(box((0, 0, 0), (.11, .075, .5), .012), box((0, .05, 0), (.070, .085, .7), .02), .004), 90, lambda P, N: -.005*dents(P, 14, 3)-.004*step(.7, .9, ridge(P, 6, 4, 2)), cell=.006, dense=.8); K.end('trough')
    K.bar('fire', 'fire', H.section(.25, .012, .3), [0, .25, .5], fine=.007, dense=.8)
    K.bar('pour', 'pour', H.section(.060, .016, .4), [0, .25, .5, .75, 1.], lambda y: (1.+.22*np.sin(y*7+1)-.25*y, .010*np.sin(y*9), .0), fine=.006, dense=.8)

# ------------------------------------------------------------------ paint
def paint(B):
    import coat, paint as pt; from coat import hexa, mix, ramp, ss, shut, SCAN, Tree
    HARD_ = B.on(*HARD); n = np.where(HARD_[:, None], B.n0, B.n); B.n = n; B.slope = np.clip(((B.fine-n) @ coat.LIGHT)*1.7, -1, 1); P = B.P*B.h; P = P-np.c_[P[:, 0]*0, P[:, 0]*0, 1.3*B.piece]; B.P = P; sl = B.slope; N = len(P); B.hot = np.zeros(N); ids = lambda m: np.nonzero(m)[0]
    ember = lambda v: ramp(v, '#8a1a05', '#ec430a', '#ff7618', '#ffa634')
    def iron(B, m):
        r = B.scan(f'{SCAN}/rust.jpg', .30, 3, m=m); v = .42+.55*(B.fbm(14, 6, m=m)-.5)+.15*r+.50*sl[m]-.25*B.hollow[m]; c = ramp(v, '#1d1b1f', '#444044', '#777170', '#bdb5aa'); c = mix(c, ramp(.5+.4*r, '#2f1610', '#6b3320', '#a85c34'), .66*ss(.52, .68, B.fbm(11, 9, m=m)+.12*r)); return mix(c, hexa('#d0c8bd'), .65*B.wear[m])*shut(B, m, .32)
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
    # what lies in the scoops and in the trough is lava
    for name, y0 in (('scoop', -.025), ('trough', -.005)): m = B.on(name); q = P[m]; f = ss(y0+.006, y0-.006, q[:, 1])*(n[m, 1] > .3)*(np.abs(q[:, 0]) < .073); C[m] = mix(C[m], ember(.3+1.1*(B.fbm(9, 3, m=m)-.2)), f); B.hot[m] = f
    keep_ = B.hot[:, None]; return C*keep_+B.lit(C)*(1-keep_)

# ------------------------------------------------------------------ put together (metres)
rx, ry, rz = (lambda d: spin(X, d)), (lambda d: spin(Y, d)), (lambda d: spin(Z, d)); FLIP = np.diag([-1., 1, 1])
def chain(M, a, b, sag, k, n, tint=1., far=True):
    """A hanging chain of n links from a to b (metres), each turned a quarter against the one before."""
    a, b = arr(a), arr(b); t = np.linspace(0, 1, n+1); L = a+(b-a)*t[:, None]-Y*(4*sag*t*(1-t))[:, None]
    for i in range(n): d = L[i+1]-L[i]; l = np.linalg.norm(d); u = d/l; w = unit(np.cross(u, Z if abs(u[2]) < .9 else X)); M.put('link', (L[i]+L[i+1])/2, np.stack([w, u, np.cross(w, u)], 1) @ ry(90*(i % 2)), (k, l/1.32*1.22, k), tint, far)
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
    F.put('pour', (0, C0+1.6, 26.6), rz(180) @ rx(0), (21, 5.0, 10), 1.); F.put('trough', (0, C0+1.6, 21), None, (13, 6, 3.4), 1.)                 # what runs out of his mouth, into the sea
    # ---- the bowl of the sea: basalt round it, high at the back, and a lip in front
    B = new('caldera', light=.62, ground=False)
    for i in range(54):
        a = (i+r.uniform(-.2, .2))/54*2*np.pi; front = np.exp(-((a-np.pi/2)/.95)**2); q = 91+r.uniform(-2, 4); k = r.uniform(12, 17); h = (3+r.uniform(0, 11)*(.5+.5*np.cos(a+np.pi/2)**2))*(1-front)-1.6*front
        B.put('pier', (np.cos(a)*q, -34, np.sin(a)*q), ry(r.uniform(0, 60)) @ rx(r.uniform(-3, 3)), (k, (34+h)/4, k), dull())
    for i in range(16): a = r.uniform(0, 2*np.pi); q = r.uniform(52, 82); k = r.uniform(5, 13); B.put('slag' if i % 2 else 'slag2', (np.cos(a)*q, 0, np.sin(a)*q), ry(r.uniform(0, 360)), (k, k*.8, k), dull())
    # ---- the second gate: iron, and a wheel that lava turns
    G = new('gate2', light=.72)
    for s in (-1, 1):
        G.put('wall', (s*4.25, -.1, 0), None, (.77, 1.95, 1.30), dull()).put('wall', (s*4.25, 7.6, 0), None, (.86, .30, 1.45), 1.1*dull())
        G.put('girder', (s*2.72, 0, .42), ry(90), (1.0, 1.14, .9), dull()).put('girder', (s*2.72, 0, -.95), ry(90), (1.0, 1.14, .9), dull(), False)  # the rails the door runs in
        G.put('fire', (s*4.3, 1.9, .92), None, (.42, 1.75, 1.), 1.)                                                                                 # the fire in the pier, behind two bars
        for y in (1.9, 3.0, 4.1, 5.3): G.put('strap', (s*4.3-.62, y, 1.0), rz(-90), (.9, .44, 1.4), dull())
        G.put('tower', (s*4.3, 8.6, 0), np.diag([s, 1., 1.]), (1.05, .92, 1.05), 1.)                                                                 # two horns, like those of the fortress
        for n, x, z, k, a in (('slag', 5.9, 1.0, 1.5, 20), ('slag2', 3.4, 1.35, .9, 100), ('slag2', 5.4, -1.5, 1.4, 200)): G.put(n, (s*x, .28*k, z), ry(a*s), (k, k*.8, k), dull())
    G.put('girder', (-4.6, 7.45, .55), rz(-90), (1.5, 1.44, 1.3), dull()).put('girder', (-4.6, 7.2, -.75), rz(-90), (1.5, 1.44, 1.3), dull(), False)
    for x in (-1.5, 1.5): chain(G, (x, 7.4, -.35), (x, 5.9, -.35), 0, .9, 3, far=True)
    G.put('pier', (6.6, 0, -1.5), ry(15), (1.5, 1.75, 1.5), dull()).put('pier', (7.9, 0, -2.3), ry(40), (1.6, 2.35, 1.6), dull()).put('pier', (9.0, 0, -1.2), ry(5), (1.5, 1.5, 1.5), dull())
    G.put('girder', (6.6, 4.3, -1.6), rx(90), (.75, .52, .75), dull())                                                                              # the axle
    G.put('trough', (8.3, 8.5, -2.5), rx(4), (1.5, 1.4, 1.35), 1.).put('pour', (8.35, 8.55, .28), rz(180), (1.3, .42, 1.6), 1.)               # it falls on the scoops ...
    G.put('pour', (9.62, 4.9, .15), rz(180), (1.25, 1.2, 1.6), 1.).put('trough', (9.62, .12, 1.1), None, (1.7, 1.2, 1.1), 1.)                     # ... and out of them, into a channel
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
    for M in L: M.done()
    for M in (F, B): V = M.V; M.V = V/7; M.shade(); M.V = V                                                                                        # so big a thing has big shadows: looked at as if it were 12 m
    for M in (G, D, W): M.shade()
    return L, {'about': 'art/sky/forge/cowroad.py', 'at': {'gate2_door': [0, 0, -.35], 'gate2_wheel': [6.6, 4.3, .2]}}
if __name__ == '__main__': import scenery; scenery.build(globals(), __file__)
