"""ECHO ISLES - De Holle Keizer, the empty dragon: a harness of black jade plates that rises 9 m out of its own coils, with moonlight where somebody
should be. The helmet hangs loose above an empty collar, strings of jade beads before a face that is not there. How it works: _raw.py, kit.py; one form.
Everything is a plate and every plate has one bone, so it moves like armour and not like flesh. Breast doors: wl1 / wr1, shoulder shields: wl2 / wr2 (holle.js, `wf`)."""
import functools, numpy as np
from _raw_giants import make, part, path, raw, smooth, unit
from _high import V, blade, left, plate, right, spike
def ring(b, name, at, rx, rz, y0, y1, flare, skin='jade', a0=-180, a1=180, nu=14, nv=2, tip=0, inside='pale', point=0, **k):
    """A hoop of armour round the upright axis through `at`: rx, rz at its top, `flare` wider below; point: how far its middle hangs down in front."""
    c, s = np.cos(np.radians(tip)), np.sin(np.radians(tip)); at = V(*at)
    def f(u, v): a = np.radians(a0+(a1-a0)*u); g = 1+flare*v**1.6; y = y0+(y1-y0)*v-point*v*max(0, np.cos(a))**6; x, z = np.sin(a)*rx*g, np.cos(a)*rz*g; return at+[x, y*c-z*s, z*c+y*s]
    plate(b, name, f, nu, nv, skin, lambda p: (p-at)*[1, .2, 1], inside=inside, **k)
# the coil: it lies one and a half times round, goes up into the trunk at the back, and ends in a sword at its left
U = .22; H = V(0, .935+U, .03); HAND = V(.408, .218+U, .250)
def coil(t):
    """0..1: from where the tail leaves the ground to under the trunk."""
    a = np.radians(118-t*560); r = .43-.17*t; return V(np.sin(a)*r, .092+.155*smooth(t, .45, .85), np.cos(a)*r*.92)
def body(b):
    b.skin('jade', '#1D2B2C', deep='#060B10', light='#86B8AC', brush=.15, grain=15, edge=1); b.skin('jade2', '#27393A', deep='#0A1218', light='#9CCFC0', brush=.15, grain=15, edge=1); b.skin('rim', '#7E8E78', deep='#28342E', light='#F0E6BE', brush=.10, edge=1); b.skin('gold', '#8A7446', deep='#30261E', light='#F2DFA0', brush=.14, edge=1); b.skin('horn', '#4E5A56', deep='#141C20', light='#D8E8D8', brush=.16, grain=20, edge=1); b.skin('tooth', '#C9D4C8', deep='#5A6A68', light='#FFFFFF', brush=.06, edge=1)
    b.skin('pale', '#7F97D6', deep='#2A3568', light='#DDE8FF', brush=.10, shade=.7); b.skin('moon', '#8FA8EE', deep='#4C66C4', light='#DCE6FF', brush=.10, grain=9, shade=.5); b.skin('glim', '#EAF6FF', deep='#BFD8FF', light='#FFFFFF', brush=.01, shade=.05); b.skin('light', '#E6EEFF', deep='#A9BDF0', light='#FFFFFF', brush=.02, shade=.1); b.skin('void', '#070A16', deep='#010207', light='#141B34', brush=.03, edge=.1); b.skin('bead', '#8FD0B4', deep='#356A5C', light='#EFFFF2', edge=1); b.skin('silk', '#3A1420', deep='#12060E', light='#9A4A52', brush=.16, grain=20)
    # ---- the coil: hoops over a core of light
    N = 30; T = np.linspace(0, 1, N); C = np.array([coil(t) for t in T]); D = unit(np.gradient(C, axis=0)); core = [C[i] for i in range(0, N, 2)]; b.tube('core', core, [.080]*len(core), 'moon', 9, 1)
    for i in range(N-1):
        c, d, k = C[i], D[i], i/(N-1); side = unit(np.cross([0, 1, 0], d)); up = np.cross(d, side); r = .078+.030*np.sin(np.pi*min(1, k*1.1+.1)); l = np.linalg.norm(C[min(i+1, N-1)]-C[max(0, min(i, N-2))])*1.22
        def f(u, v): a = np.radians(-128+256*u); g = r*(.97+.20*(1-v)); return c+d*(v-.35)*l+(side*np.sin(a)+up*np.cos(a))*g+up*(.012*(1-v))
        plate(b, f'c{min(3, int(k*4))}', f, 6, 1, 'jade' if i % 2 else 'jade2', lambda p: p-c, inside='pale', thick=.012)
        if i % 2 == 0: q = c+up*r*1.12; spike(b, f'c{min(3, int(k*4))}', [q-d*.02, q+up*.045-d*.035, q+up*.075-d*.085], [.022, .013, .001], 'horn', 4, 1)
    # ---- the tail: up again beside it, and at the end a sword
    A = [V(*p) for p in ((.40, .10, -.20), (.53, .14, -.29), (.61, .36, -.34), (.615, .62, -.33), (.57, .88, -.29), (.49, 1.08, -.23))]; X, _, _ = path(A, 1, 2); Dx = unit(np.gradient(X, axis=0)); b.tube('tcore', [X[i] for i in range(0, len(X), 2)], [.046]*len(X[::2]), 'moon', 7, 1)
    for i in range(len(X)-1):
        c, d = X[i], Dx[i]; side = unit(np.cross(d, [0, 0, 1])); up = np.cross(side, d); r = .070-.026*i/len(X); l = np.linalg.norm(X[i+1]-c)*1.12
        def f(u, v): a = u*2*np.pi; return c+d*(v-.3)*l+(side*np.sin(a)+up*np.cos(a))*r*(1+.24*(1-v))
        plate(b, f't{min(3, 1+i*3//(len(X)-1))}', f, 8, 1, 'jade' if i % 2 else 'jade2', lambda p: p-c, inside='pale', thick=.010)
    e, w = X[-1], unit(V(-.30, .94, .10)); blade(b, 'sword', e-w*.03, e+w*.50, .16, 'jade2', (.30, .05, .95), cup=.30, n=7, both=False, light=.010, grow=.34, thick=.030); blade(b, 'guard', e+w*.02, e+w*.10+[.13, .03, 0], .055, 'gold', (.55, .3, .8), n=3, both=False); blade(b, 'guard', e+w*.02, e+w*.09+[-.12, -.02, .03], .055, 'gold', (.55, .3, .8), n=3, both=False)
    # ---- the trunk: hoops, a slit of light between every two; nothing inside
    b.lathe('soul', [(.05, .30), (.078, .36), (.082, .46), (.098, .58), (.130, .70), (.165, .80), (.165, .88), (.12, .93), (.07, .95)], 'moon', n=14, more=1)
    for i in range(7): k = i/6; y = .395+.066*i; r = .108+.088*k**1.35; ring(b, 'waist', (0, y, .010*np.sin(k*3)), r, r*.82, .026, -.026, .11, 'jade' if i % 2 else 'jade2', nu=14, point=.016, thick=.014)
    ring(b, 'waist', (0, .335, 0), .122, .108, .03, -.12, .80, 'silk', nu=18, nv=2, inside='silk')
    # breast: a back shell, and two doors in front with ribs beaten into them
    ring(b, 'back', (0, .645+U, 0), .215, .170, .085, -.090, -.12, 'jade', 92, 268, nu=12, nv=3)
    for s in (1, -1):
        def f(u, v): a = np.radians(2+u*90)*s; g = 1-.12*v**1.5+.08*np.sin(np.pi*u)*np.sin(np.pi*v); y = .735-.175*v-.034*v*(1-u); return V(np.sin(a)*.222*g, y+U, np.cos(a)*.180*g+.012)
        plate(b, 'door', f, 7, 5, 'jade2', lambda p: p-V(0, .64+U, 0), inside='moon', thick=.016)
        for j in range(4): v = .16+.215*j; q = [f(u, v+.10*u-.05*u*u) for u in (.03, .22, .45, .68, .90)]; q = [x+unit(x-V(0, x[1], 0))*.006 for x in q]; b.tube('door', q, [.010, .014, .013, .010, .003], 'rim', 5, 1)
        # shoulder shields: three leaves; the top one ends like the corner of a roof
        for j in range(3):
            def f(u, v): a = np.radians(-72+144*u); r = .122-.010*j; x = .205+(.150+.020*j)*np.sin(v*1.35)+.02*j; y = .775-.045*j-(.020+.120*(1-np.cos(v*1.35)))+.018*np.cos(a); return V(s*(x*(1-.10*np.sin(a)**2)), y+.05*np.cos(a)*(1-v)-.02+U, np.sin(a)*r*(1+.25*v))
            plate(b, 'shield', f, 7, 4, 'jade' if j % 2 else 'jade2', V(s*.6, .8, 0), inside='pale', thick=.012)
        b.tube('shield', [(s*.225, .772+U, 0), (s*.320, .790+U, .0), (s*.405, .850+U, -.01), (s*.440, .960+U, -.04)], [.030, .030, .020, .002], 'horn', 7, 3)
        # arms: a sleeve, a sleeve, a hand of knives, and air between them
        for nm, a, c, r0, r1 in (('arm', V(.290, .665+U, .03), V(.365, .505+U, .070), .048, .060), ('fore', V(.385, .455+U, .095), V(.400, .270+U, .215), .042, .066)):
            d = unit(c-a); x = unit(np.cross(d, [0, 0, 1])); y = np.cross(x, d)
            def f(u, v): w = u*2*np.pi; return (a+(c-a)*v+(x*np.sin(w)+y*np.cos(w))*(r0+(r1-r0)*v+.010*np.sin(v*np.pi*3)))*[s, 1, 1]
            plate(b, nm, f, 9, 3, 'jade', lambda p: p-(a+c)/2*[s, 1, 1], inside='pale', thick=.012); b.tube(nm+'_core', [(a-d*.022)*[s, 1, 1], (c+d*.024)*[s, 1, 1]], [r0*.62, r1*.55], 'moon', 7, 1)
            q = (a*.4+c*.6)*[s, 1, 1]+V(s*.045, 0, -.01); spike(b, nm, [q, q+V(s*.035, .035, -.02), q+V(s*.050, .085, -.045)], [.020, .013, .001], 'horn', 5, 2)
        h = HAND; b.ball(h*[s, 1, 1], (.044, .040, .048), 'jade2', .01)
        for a in range(4): t = (a-1.5)/1.5; p = h+V(t*.036, -.014, .026); spike(b, 'hand', [p*[s, 1, 1], (p+V(t*.034, -.035, .055))*[s, 1, 1], (p+V(t*.046, -.105, .075))*[s, 1, 1], (p+V(t*.036, -.190, .045))*[s, 1, 1]], [.021, .021, .015, .001], 'jade' if a % 2 else 'jade2', 6, 2)
        spike(b, 'hand', [(h+V(-.034, 0, .01))*[s, 1, 1], (h+V(-.075, -.03, .040))*[s, 1, 1], (h+V(-.085, -.105, .060))*[s, 1, 1]], [.019, .016, .001], 'jade2', 6, 2)
    # an empty collar: you look into it
    b.lathe('collar', [(.150, .708), (.176, .735), (.160, .768), (.146, .806), (.130, .800), (.128, .765), (.10, .735)], 'gold', (0, U, 0), n=22, more=1); b.lathe('well', [(.126, .772), (.09, .750), (0, .742)], 'moon', (0, U, 0), n=16, more=1)
    # ---- the helmet: the head of a dragon with nobody in it
    def hood(u, v): a = np.radians(-128+256*u); k = np.sin(np.pi*(.10+.62*v)); r = .108*k**.7; y = .098*np.cos(np.pi*(.06+.86*v)); back = max(0, -np.cos(a)); return H+V(np.sin(a+np.pi)*r*(1+.14*v), y-.035*back*v, np.cos(a+np.pi)*r*1.18-.012)
    plate(b, 'helm', hood, 14, 7, 'jade', lambda p: p-H, inside='void', thick=.014); b.lathe('dark', [(0, -.070), (.052, -.060), (.076, -.01), (.070, .045), (0, .078)], 'void', H-[0, .004, .012], n=14, more=1)
    def snout(u, v): a = np.radians(-104+208*u); w = .084-.034*v+.010*np.sin(np.pi*min(1, v*1.1))*0; t = .052-.012*v+.016*np.exp(-((v-.88)/.10)**2)*np.abs(np.sin(a)); return H+V(np.sin(a)*w, .012-.040*v+np.cos(a)*t, .055+.215*v-.020*(1-np.cos(a))*(v > .95))
    plate(b, 'helm', snout, 10, 7, 'jade2', lambda p: p-(H*[0, 1, 0]+[0, 0, p[2]]), inside='pale', thick=.012); f = lambda t: snout(.5, 1)*(1-t)+(H+V(0, -.045, .245))*t; blade(b, 'helm', snout(.5, .97)+[0, .004, -.004], H+V(0, -.055, .262), .085, 'jade', (0, .2, 1), n=3, both=False, cup=.1)
    def jaw(u, v): a = np.radians(-82+164*u); w = .070-.034*v; return H+V(np.sin(a)*w, -.078-.018*v-np.cos(a)*(.034-.010*v), .020+.215*v)
    plate(b, 'jaw', jaw, 8, 5, 'jade', lambda p: p-(H+V(0, 0, p[2])), inside='pale', thick=.012); b.lathe('maw', [(.052, 0), (.030, .020), (0, .026)], 'moon', H+[0, -.046, .046], (0, -.1, 1), n=12, more=1)
    for s in (1, -1):
        for j in range(6): v = .96-.155*j; p = snout(.5+s*.47, v); l = (.085, .038, .046, .034, .040, .028)[j]; spike(b, 'fang', [p, p+[-s*.002, -l*.55, .006], p+[-s*.007, -l, -.003]], [.0125 if j == 0 else .009, .008, .001], 'tooth', 5, 1)
        for j in range(5): v = .97-.17*j; p = jaw(.5+s*.46, v); l = (.050, .026, .032, .024, .024)[j]; spike(b, 'jfang', [p, p+[0, l*.55, .004], p+[-s*.004, l, 0]], [.009, .006, .001], 'tooth', 4, 1)
        spike(b, 'slit', [H+V(s*.016, .022, .128), H+V(s*.050, .044, .112), H+V(s*.100, .074, .058)], [.010, .0225, .001], 'glim', 6, 2); b.tube('helm', [H+V(s*.006, .052, .150), H+V(s*.040, .062, .118), H+V(s*.086, .088, .068), H+V(s*.125, .125, -.01)], [.009, .015, .016, .003], 'gold', 6, 2)
        X = [H+V(s*.066, .078, -.03), H+V(s*.115, .150, -.085), H+V(s*.165, .245, -.115), H+V(s*.165, .350, -.095), H+V(s*.205, .450, -.055)]; b.tube('horn', X, [.028, .024, .019, .013, .001], 'horn', 7, 3)
        for i, q in ((1, V(s*.07, .035, .055)), (2, V(s*.075, .035, .06)), (3, V(-s*.045, .055, .03))): spike(b, 'horn', [X[i], X[i]+q*.6, X[i]+q+[0, .05, 0]], [.016, .011, .001], 'horn', 5, 2)
        spike(b, 'whisk', [H+V(s*.046, -.030, .250), H+V(s*.120, -.010, .300), H+V(s*.190, -.075, .290), H+V(s*.215, -.175, .250), H+V(s*.260, -.230, .245)], [.0085, .0075, .006, .004, .0006], 'gold', 4, 3)
        for i in range(5): t = i/4; blade(b, 'mane', H+V(s*(.02+.085*np.sin(t*2.2)), .055-.13*t, -.100+.10*t), H+V(s*(.05+.21*np.sin(t*1.9)), .110-.30*t, -.290+.17*t), .080, 'jade' if i % 2 else 'jade2', (s*.5*t, .8-.8*t, -.4), n=4, both=False, cup=.3)
    # the board of an emperor, and its strings of beads, parted by the snout
    def board(u, v): return H+V((u-.5)*.270, .148+.012*np.cos((u-.5)*3)+.020*(v-.5), .190-.33*v)
    plate(b, 'crown', board, 4, 4, 'jade2', (0, 1, 0), inside='silk', thick=.018)
    for i in range(10):
        t = (i-4.5)/4.5; x, z = t*.122, .182-.004*abs(t); n = 1+int(round(abs(t)**1.3*8))
        for j in range(n): y = .130-.0215*(j+.5); b.lathe('beads', [(.0045, -.0080), (.0088, 0), (.0045, .0080)], 'moon' if j == n-1 else 'bead', H+V(x, y, z), n=5, more=1, fine=True)
        b.piece('beads', [H+V(x-.002, .136, z), H+V(x+.002, .136, z), H+V(x+.002, .132-.0215*n, z), H+V(x-.002, .132-.0215*n, z)], [[0, 2, 1], [0, 3, 2]], np.zeros((4, 2)), 'bead', turn=False)
    for p in b.parts:                                                     # the whole helmet a quarter larger, from the collar up
        if p['name'].split('_in')[0] in ('helm', 'dark', 'jaw', 'maw', 'fang', 'jfang', 'slit', 'horn', 'whisk', 'mane', 'crown', 'beads'): o = H-[0, .11, .02]; p['V'] = o+(p['V']-o)*(1.12 if p['name'] == 'horn' else 1.25)
    # torn banners on its back
    for s in (1, -1): blade(b, 'banner', (s*.10, .72+U, -.17), (s*.34, .30, -.40), .15, 'silk', (0, .3, -1), n=6, both=False, cup=.4, sag=-.05, grow=.7); blade(b, 'banner', (s*.03, .72+U, -.18), (s*.12, .20, -.46), .14, 'silk', (0, .3, -1), n=6, both=False, cup=.4, sag=-.05, grow=.7)
    # paint: worn edges, clouds beaten into the plates, cracks
    J = ['c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'waist', 'back', 'door', 'shield', 'arm', 'fore', 'helm', 'jaw', 'crown', 'sword', 'mane']; wave = lambda p: np.sin(p[:, 0]*52+3*np.sin(p[:, 1]*31))+np.sin(p[:, 1]*60+3*np.sin(p[:, 2]*27))
    b.patch(lambda p, n, q: 1-smooth(np.abs(wave(p)), .06, .20), '#5C8C7C', on=J, much=.40); b.patch(lambda p, n, q: smooth(np.maximum(np.abs(q[:, 0]-.5), np.abs(q[:, 1]-.5))*2, .90, .98), '#A9A67C', on=J, much=.55)
    b.patch(lambda p, n, q: smooth(q[:, 1], .55, 1), '#C4D6CC', on=['horn'], much=.7); b.patch(lambda p, n, q: smooth(np.abs(q[:, 1]-.5)*2+.25*np.sin(q[:, 0]*40), .7, 1.0), '#7A4048', on=['banner'], much=.7)
raw('holle_b', body, size=1024, flesh=600, cell=.009); P = functools.partial(part, 'holle_b'); m = lambda *n: (lambda p, c: P(*n)(p, c) > 0)
arms = {f'p{s}{i}': f(P(*n)) for s, f in (('l', left), ('r', right)) for i, n in ((1, ('arm', 'arm_in', 'arm_core')), (2, ('fore', 'fore_in', 'fore_core')), (3, ('hand', 'flesh')))}
make('holle', b=dict(tall=12.1, near=13800, middle=6500, far=2600, quality=74, soft=12, glow=lambda p, c: 1.0*m('slit')(p, c)+.8*m('well', 'soul', 'quill', 'maw')(p, c)+.62*m('core', 'tcore', 'arm_core', 'fore_core')(p, c)+.42*m('door_in')(p, c), shine=lambda p, c: .22*m('waist')(p, c)+.55*m('c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'back', 'door', 'shield', 'arm', 'fore', 'helm', 'jaw', 'crown', 'mane', 'hand', 'flesh')(p, c)+.9*m('sword', 'horn', 'collar', 'guard', 'beads', 'whisk', 'fang', 'jfang')(p, c),
  stiff={**{f'b{i+1}': P(f'c{i}', f'c{i}_in') for i in range(4)}, **{f'tail{i}': P(f't{i}', f't{i}_in') for i in (1, 2, 3)}, 'tail4': P('sword', 'guard', 'quill'), 'spine': P('waist', 'waist_in'), 'chest': P('back', 'back_in', 'collar', 'well', 'soul'), 'head': P('helm', 'helm_in', 'dark', 'slit', 'horn', 'crown', 'crown_in', 'mane', 'maw', 'fang', 'whisk'), 'jaw': P('jaw', 'jaw_in', 'jfang'), 'x_beads': P('beads'), 'x_ban': P('banner'),
    'wl1': left(P('door', 'door_in')), 'wr1': right(P('door', 'door_in')), 'wl2': left(P('shield', 'shield_in')), 'wr2': right(P('shield', 'shield_in')), **arms},
  lift=0, light=1, vivid=1, bones='''
    hips  -      0 .30 0
    spine hips   0 .45 0
    chest spine  0 .78 0
    neck  chest  0 .98 0
    head  neck   0 1.07 .01    > 0 1.14 .33
    jaw   head   0 1.10 .04    > 0 1.04 .33
    x_beads head 0 1.36 .25    > 0 1.18 .25
    x_ban chest  0 .92 -.17    > 0 .25 -.42
    b1    -      .40 .10 -.18  > .1 .1 .4
    b2    -      -.1 .10 .38   > -.4 .1 -.1
    b3    -      -.3 .12 -.2   > .1 .2 -.3
    b4    -      .3 .2 .0      > 0 .25 .2
    tail1 -      .44 .10 -.21
    tail2 tail1  .57 .25 -.32
    tail3 tail2  .615 .62 -.33
    tail4 tail3  .50 1.06 -.235  > .34 1.54 -.18
    wl1 chest    .222 .86 .03
    wl2 chest    .20 .98 0
    pl1 chest    .280 .91 .025
    pl2 pl1      .375 .700 .082
    pl3 pl2      .404 .465 .232  > .41 .24 .30'''))
