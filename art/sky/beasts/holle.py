"""ECHO ISLES - De Holle Keizer, the empty dragon: a harness of black jade plates that rises 9 m out of its own coils, with moonlight where somebody
should be. The helmet hangs loose above an empty collar, strings of jade beads before a face that is not there. How it works: _raw.py, kit.py; one form.
Everything is a plate and every plate has one bone, so it moves like armour and not like flesh. Breast doors: wl1 / wr1, shoulder shields: wl2 / wr2 (holle.js, `wf`)."""
import functools, numpy as np
from _raw import make, part, path, raw, smooth, unit
from _high import V, blade, left, plate, right, spike
def ring(b, name, at, rx, rz, y0, y1, flare, skin='jade', a0=-180, a1=180, nu=14, nv=2, tip=0, inside='pale', point=0, **k):
    """A hoop of armour round the upright axis through `at`: rx, rz at its top, `flare` wider below; point: how far its middle hangs down in front."""
    c, s = np.cos(np.radians(tip)), np.sin(np.radians(tip)); at = V(*at)
    def f(u, v): a = np.radians(a0+(a1-a0)*u); g = 1+flare*v**1.6; y = y0+(y1-y0)*v-point*v*max(0, np.cos(a))**6; x, z = np.sin(a)*rx*g, np.cos(a)*rz*g; return at+[x, y*c-z*s, z*c+y*s]
    plate(b, name, f, nu, nv, skin, lambda p: (p-at)*[1, .2, 1], inside=inside, **k)
# the coil: it lies one and a half times round, goes up into the trunk at the back, and ends in a sword at its left
R1, R2 = .40, .30
def coil(t):
    """0..1: from where the tail leaves the ground to under the trunk."""
    a = np.radians(118-t*560); r = .43-.17*t; return V(np.sin(a)*r, .092+.155*smooth(t, .45, .85), np.cos(a)*r*.92)
def body(b):
    b.skin('jade', '#1D2B2C', deep='#060B10', light='#86B8AC', brush=.15, grain=15, edge=1); b.skin('jade2', '#27393A', deep='#0A1218', light='#9CCFC0', brush=.15, grain=15, edge=1); b.skin('rim', '#7E8E78', deep='#28342E', light='#F0E6BE', brush=.10, edge=1); b.skin('gold', '#A98C4E', deep='#3E2E22', light='#FFE9AE', brush=.12, edge=1)
    b.skin('pale', '#7F97D6', deep='#2A3568', light='#DDE8FF', brush=.10, shade=.7); b.skin('moon', '#DCE8FF', deep='#9FB6F0', light='#FFFFFF', brush=.03, shade=.15); b.skin('light', '#E6EEFF', deep='#A9BDF0', light='#FFFFFF', brush=.02, shade=.1); b.skin('void', '#070A16', deep='#010207', light='#141B34', brush=.03, edge=.1); b.skin('bead', '#8FD0B4', deep='#356A5C', light='#EFFFF2', edge=1); b.skin('silk', '#3A1420', deep='#12060E', light='#9A4A52', brush=.16, grain=20)
    # ---- the coil: hoops over a core of light
    N = 30; T = np.linspace(0, 1, N); C = np.array([coil(t) for t in T]); D = unit(np.gradient(C, axis=0)); core = [C[i] for i in range(0, N, 2)]; b.tube('core', core, [.055]*len(core), 'moon', 8, 1)
    for i in range(N-1):
        c, d, k = C[i], D[i], i/(N-1); side = unit(np.cross([0, 1, 0], d)); up = np.cross(d, side); r = .078+.030*np.sin(np.pi*min(1, k*1.1+.1)); l = np.linalg.norm(C[min(i+1, N-1)]-c)*1.32
        def f(u, v): a = np.radians(-128+256*u); g = r*(1.0+.16*(1-v)); return c+d*(v-.35)*l+(side*np.sin(a)+up*np.cos(a))*g+up*(.012*(1-v))
        plate(b, f'c{min(3, int(k*4))}', f, 6, 1, 'jade' if i % 2 else 'jade2', lambda p: p-c, inside='pale', thick=.012)
        if i % 2 == 0: q = c+up*r*1.12; spike(b, f'c{min(3, int(k*4))}', [q-d*.02, q+up*.045-d*.035, q+up*.075-d*.085], [.022, .013, .001], 'gold', 4, 1)
    # ---- the tail: up again beside it, and at the end a sword
    A = [V(*p) for p in ((.40, .10, -.20), (.58, .13, -.24), (.70, .27, -.25), (.745, .44, -.23), (.72, .60, -.19), (.655, .73, -.13))]; X, _, _ = path(A, 1, 2); Dx = unit(np.gradient(X, axis=0)); b.tube('tcore', [X[i] for i in range(0, len(X), 2)], [.036]*len(X[::2]), 'moon', 7, 1)
    for i in range(len(X)-1):
        c, d = X[i], Dx[i]; side = unit(np.cross(d, [0, 0, 1])); up = np.cross(side, d); r = .070-.026*i/len(X); l = np.linalg.norm(X[i+1]-c)*1.3
        def f(u, v): a = u*2*np.pi; return c+d*(v-.3)*l+(side*np.sin(a)+up*np.cos(a))*r*(1+.24*(1-v))
        plate(b, f't{min(3, 1+i*3//(len(X)-1))}', f, 8, 1, 'jade' if i % 2 else 'jade2', lambda p: p-c, inside='pale', thick=.010)
    e, w = X[-1], unit(V(-.62, .74, .24)); blade(b, 'sword', e-w*.03, e+w*.44, .15, 'jade2', (.55, .30, .8), cup=.30, n=7, both=False, light=.010, grow=.34, thick=.030); blade(b, 'guard', e+w*.02, e+w*.10+[.13, .05, 0], .055, 'gold', (.55, .3, .8), n=3, both=False); blade(b, 'guard', e+w*.02, e+w*.07+[-.10, -.06, .04], .055, 'gold', (.55, .3, .8), n=3, both=False)
    # ---- the trunk: five hoops, each a little wider, light between them; nothing inside
    b.lathe('soul', [(.05, .30), (.085, .36), (.115, .46), (.150, .58), (.155, .66), (.12, .71), (.07, .73)], 'moon', n=14, more=1)
    for i, (y, r) in enumerate(((.385, .150), (.455, .165), (.525, .185))): ring(b, 'waist', (0, y, 0), r, r*.80, .045, -.040, .14, 'jade' if i % 2 else 'jade2', nu=16, point=.02)
    ring(b, 'waist', (0, .345, 0), .165, .14, .02, -.10, .42, 'silk', nu=18, nv=2, inside='silk')
    # breast: back shell, and two doors in front with a face of clouds beaten into them
    ring(b, 'back', (0, .645, 0), .205, .165, .085, -.085, -.10, 'jade', 92, 268, nu=12, nv=3)
    for s in (1, -1):
        def f(u, v): a = np.radians(2+u*90)*s; g = 1-.10*v**1.5+.10*np.sin(np.pi*u)*np.sin(np.pi*v); y = .735-.175*v-.030*v*(1-u); return V(np.sin(a)*.212*g, y, np.cos(a)*.176*g+.012)
        plate(b, 'door', f, 7, 5, 'jade2', lambda p: p-V(0, .64, 0), inside='moon', thick=.016)
        q = f(.45, .42); n = unit(q-V(0, .62, -.05)); b.lathe('door', [(.052, -.006), (.056, .006), (.046, .016), (.034, .010), (.030, .016), (.014, .026), (0, .030)], 'gold', q, n, n=14, more=1); spike(b, 'door', [f(.08, .12), f(.08, .12)+[0, .004, .040]], [.014, .002], 'gold', 5, 1)
        # shoulder shields: three leaves, the top one with a horn that curls up like the corner of a roof
        for j in range(3):
            def f(u, v): a = np.radians(-72+144*u); r = .118-.010*j; x = .205+(.135+.018*j)*np.sin(v*1.35)+.02*j; y = .765-.045*j-(.030+.135*(1-np.cos(v*1.35)))+.018*np.cos(a); return V(s*(x*(1-.10*np.sin(a)**2)), y+.05*np.cos(a)*(1-v)-.02, np.sin(a)*r*(1+.25*v))
            plate(b, 'shield', f, 7, 4, 'jade' if j % 2 else 'jade2', V(s*.6, .8, 0), inside='pale', thick=.012)
        b.tube('shield', [(s*.29, .795, 0), (s*.375, .830, .0), (s*.440, .895, -.005), (s*.452, .985, -.02)], [.034, .030, .020, .002], 'gold', 8, 3)
        # arms: a sleeve, a sleeve, a hand of knives, and air between them
        for nm, a, c, r0, r1 in (('arm', V(.285, .665, .03), V(.345, .535, .055), .050, .062), ('fore', V(.362, .490, .075), V(.385, .330, .150), .046, .066)):
            d = unit(c-a); x = unit(np.cross(d, [0, 0, 1])); y = np.cross(x, d)
            def f(u, v): w = u*2*np.pi; return (a+(c-a)*v+(x*np.sin(w)+y*np.cos(w))*(r0+(r1-r0)*v+.010*np.sin(v*np.pi*3)))*[s, 1, 1]
            plate(b, nm, f, 9, 3, 'jade', lambda p: p-(a+c)/2*[s, 1, 1], inside='pale', thick=.012); b.tube(nm+'_core', [(a+d*.02)*[s, 1, 1], (c+d*.018)*[s, 1, 1]], [r0*.55, r1*.52], 'moon', 7, 1)
            q = (a+c)/2*[s, 1, 1]+V(s*.055, .01, .01); spike(b, nm, [q, q+V(s*.05, .045, -.01), q+V(s*.075, .11, -.02)], [.022, .014, .001], 'gold', 5, 2)
        h = V(.392, .285, .175); b.ball(h*[s, 1, 1], (.042, .040, .046), 'jade2', .01)
        for a in range(4): t = (a-1.5)/1.5; p = h+V(t*.036, -.018, .020); spike(b, 'hand', [p*[s, 1, 1], (p+V(t*.03, -.045, .040))*[s, 1, 1], (p+V(t*.036, -.105, .040))*[s, 1, 1], (p+V(t*.026, -.165, .012))*[s, 1, 1]], [.021, .021, .015, .001], 'jade' if a % 2 else 'jade2', 6, 2)
        spike(b, 'hand', [(h+V(-.034, 0, .01))*[s, 1, 1], (h+V(-.075, -.03, .035))*[s, 1, 1], (h+V(-.085, -.085, .04))*[s, 1, 1]], [.019, .016, .001], 'jade2', 6, 2)
    # an empty collar: you look into it
    b.lathe('collar', [(.158, .708), (.176, .735), (.158, .772), (.142, .802), (.128, .796), (.128, .765), (.10, .735)], 'gold', n=22, more=1); b.lathe('well', [(.126, .772), (.09, .750), (0, .742)], 'moon', n=16, more=1)
    # ---- the helmet: a hood with nobody in it
    H = V(0, .915, .02)
    def hood(u, v): a = np.radians(-142+284*u); k = np.sin(np.pi*(.10+.62*v)); r = .108*k**.7; y = .098*np.cos(np.pi*(.06+.86*v)); back = max(0, -np.cos(a)); return H+V(np.sin(a+np.pi)*r*1.0*(1+.14*v), y-.035*back*v, np.cos(a+np.pi)*r*1.18-.012)
    plate(b, 'helm', hood, 16, 7, 'jade', lambda p: p-H, inside='void', thick=.014)
    b.lathe('dark', [(0, -.070), (.052, -.060), (.076, -.01), (.070, .045), (0, .078)], 'void', H-[0, .004, .012], n=14, more=1)
    for s in (1, -1):
        def cheek(u, v): return H+V(s*(.104-.052*v**1.4-.010*u), .022-.135*v+.018*u, .030+.062*u+.030*v)
        plate(b, 'helm', cheek, 2, 4, 'jade2', V(s, 0, .5), inside='void', thick=.012)
        spike(b, 'eyes', [H+V(s*.017, -.012, .072), H+V(s*.040, .004, .070), H+V(s*.066, .022, .050)], [.0085, .0125, .001], 'moon', 5, 2); b.tube('helm', [H+V(s*.008, .010, .103), H+V(s*.045, .036, .098), H+V(s*.090, .062, .055), H+V(s*.112, .085, -.02)], [.010, .016, .017, .004], 'gold', 6, 2)
        b.tube('horn', [H+V(s*.078, .070, -.02), H+V(s*.150, .098, -.055), H+V(s*.205, .180, -.075), H+V(s*.196, .290, -.050), H+V(s*.150, .365, -.02)], [.030, .027, .021, .013, .001], 'gold', 8, 3); spike(b, 'horn', [H+V(s*.200, .165, -.073), H+V(s*.250, .195, -.06), H+V(s*.285, .260, -.04)], [.017, .011, .001], 'gold', 5, 2)
        for i in range(3): blade(b, 'neckguard', H+V(s*(.035+.04*i), -.035, -.095+.02*i), H+V(s*(.07+.085*i), -.165+.03*i, -.150+.05*i), .085, 'jade' if i % 2 else 'jade2', (s*.4*i, .2, -1), n=3, both=False)
    spike(b, 'horn', [H+V(0, .085, .075), H+V(0, .135, .085), H+V(0, .205, .050)], [.020, .014, .001], 'gold', 6, 2)
    # the board of an emperor, and its strings of beads
    def board(u, v): return H+V((u-.5)*.250, .128+.012*np.cos((u-.5)*3)+.012*(v-.5), .155-.29*v)
    plate(b, 'crown', board, 4, 4, 'jade2', (0, 1, 0), inside='silk', thick=.016)
    for i in range(9):
        t = (i-4)/4; x, z = t*.112, .150-.004*abs(t)
        for j in range(7+(i % 2)): y = .112-.0205*j-.0016*j*j*0; b.lathe('beads', [(.0045, -.0072), (.0078, 0), (.0045, .0072)], 'moon' if j == 6+(i % 2) else 'bead', H+V(x, y, z), n=5, more=1, fine=True)
        b.piece('beads', [H+V(x-.0016, .118, z), H+V(x+.0016, .118, z), H+V(x+.0016, -.02, z), H+V(x-.0016, -.02, z)], [[0, 2, 1], [0, 3, 2]], np.zeros((4, 2)), 'bead', turn=False)
    # torn banners on its back
    for s in (1, -1): blade(b, 'banner', (s*.10, .72, -.17), (s*.30, .33, -.33), .15, 'silk', (0, .3, -1), n=6, both=False, cup=.4, sag=-.05, grow=.7); blade(b, 'banner', (s*.03, .72, -.18), (s*.10, .26, -.36), .14, 'silk', (0, .3, -1), n=6, both=False, cup=.4, sag=-.05, grow=.7)
    # paint: worn edges, clouds beaten into the plates, cracks
    J = ['c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'waist', 'back', 'door', 'shield', 'arm', 'fore', 'helm', 'crown', 'sword', 'neckguard']; wave = lambda p: np.sin(p[:, 0]*52+3*np.sin(p[:, 1]*31))+np.sin(p[:, 1]*60+3*np.sin(p[:, 2]*27))
    b.patch(lambda p, n, q: 1-smooth(np.abs(wave(p)), .06, .20), '#5C8C7C', on=J, much=.40); b.patch(lambda p, n, q: smooth(np.maximum(np.abs(q[:, 0]-.5), np.abs(q[:, 1]-.5))*2, .90, .98), '#A9A67C', on=J, much=.55)
    b.patch(lambda p, n, q: smooth(np.abs(q[:, 1]-.5)*2+.25*np.sin(q[:, 0]*40), .7, 1.0), '#7A4048', on=['banner'], much=.7)
raw('holle_b', body, size=1024, flesh=600, cell=.009); P = functools.partial(part, 'holle_b'); m = lambda *n: (lambda p, c: P(*n)(p, c) > 0); LIGHT = ('core', 'tcore', 'soul', 'well', 'eyes', 'quill')
arms = {f'p{s}{i}': f(P(*n)) for s, f in (('l', left), ('r', right)) for i, n in ((1, ('arm', 'arm_in', 'arm_core')), (2, ('fore', 'fore_in', 'fore_core')), (3, ('hand', 'flesh')))}
make('holle', b=dict(tall=11.2, near=13800, middle=6500, far=2600, quality=74, soft=12, glow=lambda p, c: 1.0*m('eyes', 'well', 'soul', 'quill')(p, c)+.85*m('core', 'tcore', 'arm_core', 'fore_core')(p, c)+.6*m('door_in')(p, c), shine=lambda p, c: .62*m('c0', 'c1', 'c2', 'c3', 't1', 't2', 't3', 'waist', 'back', 'door', 'shield', 'arm', 'fore', 'helm', 'crown', 'neckguard', 'hand', 'flesh')(p, c)+.9*m('sword', 'horn', 'collar', 'guard', 'beads')(p, c),
  stiff={**{f'b{i+1}': P(f'c{i}', f'c{i}_in') for i in range(4)}, **{f'tail{i}': P(f't{i}', f't{i}_in') for i in (1, 2, 3)}, 'tail4': P('sword', 'guard', 'quill'), 'spine': P('waist', 'waist_in'), 'chest': P('back', 'back_in', 'collar', 'well', 'soul'), 'head': P('helm', 'helm_in', 'dark', 'eyes', 'horn', 'crown', 'crown_in', 'neckguard'), 'x_beads': P('beads'), 'x_ban': P('banner'),
    'wl1': left(P('door', 'door_in')), 'wr1': right(P('door', 'door_in')), 'wl2': left(P('shield', 'shield_in')), 'wr2': right(P('shield', 'shield_in')), **arms},
  lift=0, light=1, vivid=1, bones='''
    hips  -      0 .30 0
    spine hips   0 .42 0
    chest spine  0 .60 0
    neck  chest  0 .76 0
    head  neck   0 .85 .01     > 0 1.0 .03
    x_beads head 0 1.03 .17    > 0 .88 .17
    x_ban chest  0 .72 -.17    > 0 .30 -.34
    b1    -      .40 .10 -.18  > .1 .1 .4
    b2    -      -.1 .10 .38   > -.4 .1 -.1
    b3    -      -.3 .12 -.2   > .1 .2 -.3
    b4    -      .3 .2 .0      > 0 .25 .2
    tail1 -      .44 .10 -.21
    tail2 tail1  .66 .20 -.25
    tail3 tail2  .745 .42 -.23
    tail4 tail3  .665 .72 -.135 > .39 1.05 -.03
    wl1 chest    .205 .65 .03
    wl2 chest    .20 .77 0
    pl1 chest    .275 .70 .025
    pl2 pl1      .355 .51 .065
    pl3 pl2      .388 .315 .16  > .39 .13 .20'''))
