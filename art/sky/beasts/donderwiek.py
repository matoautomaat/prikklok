"""ECHO ISLES - Donderwiek, the black bird of thunder on top of the mountain: wings of 24 m, a storm in its chest, a beak like a saw.
Made as kwaki.py (how it works: _raw.py, kit.py). One form only. The wings are drawn wide open, seen from the front; donderwiek.js hangs them round it."""
import functools, numpy as np
from _raw_giants import make, part, raw, smooth, unit
from _high import V, blade, left, on, right, spike
S, E, W, H = V(.13, .73, -.03), V(.45, .88, -.07), V(.80, 1.01, -.03), V(1.0, .97, .0)
def body(b):
    b.skin('black', '#262D44', deep='#0A0C18', light='#7F97CC', brush=.16, grain=17, edge=.8); b.skin('down', '#39435F', deep='#10142A', light='#93A8D6', brush=.18, grain=20, edge=.7); b.skin('blade', '#1E2438', deep='#080A14', light='#8FA6DA', brush=.13, grain=22, edge=1); b.skin('blade2', '#2B3450', deep='#0C0F1E', light='#A2B8E6', brush=.13, grain=22, edge=1)
    b.skin('horn', '#59627A', deep='#1A1D2E', light='#D9E2F2', brush=.14, grain=24, edge=1); b.skin('scale', '#3D455C', deep='#121524', light='#AEBBD6', brush=.12, grain=30); b.skin('light', '#FFE58A', deep='#F0B040', light='#FFFBE0', brush=.02, shade=.1); b.skin('throat', '#FFC95C', deep='#C0521E', light='#FFF4C0', brush=.05, shade=.4)
    # the trunk: a hump, a deep chest, the head low before it
    b.ball((0, .55, -.02), (.19, .25, .18), 'black'); b.ball((0, .73, -.02), (.215, .15, .17), 'black', .10); b.ball((0, .60, .085), (.155, .20, .12), 'down', .06); b.ball((0, .78, .11), (.135, .115, .15), 'black', .09); b.ball((0, .812, .235), (.088, .080, .135), 'black', .06); b.ball((0, .765, .235), (.060, .045, .085), 'black', .04); b.limb([(.022, .868, .365), (.062, .876, .338), (.098, .880, .275), (.118, .880, .21)], [.012, .020, .022, .012], 'black', .02, both=True)
    b.ball((.125, .37, -.005), (.09, .135, .105), 'black', .06, both=True); b.limb([(.135, .27, -.02), (.155, .175, -.058), (.165, .05, .0)], [.044, .026, .031], 'black>scale', .03, both=True)
    for a, l in ((-34, .13), (2, .155), (36, .135)): x, z = np.sin(np.radians(a)), np.cos(np.radians(a)); b.limb([(.165, .04, .01), (.165+x*l*.55, .042, .01+z*l*.55), (.165+x*l, .024, .01+z*l)], [.027, .021, .019], 'scale', .012, both=True)
    b.limb([(.165, .045, -.01), (.16, .038, -.07), (.158, .022, -.105)], [.025, .02, .017], 'scale', .012, both=True)
    b.limb([S*[.7, 1, 1], S, E, W, H], [.085, .078, .052, .036, .014], 'black', .05, both=True)
    b.eye((.053, .834, .316), .032, (.78, .02, .9), iris='#FFE27A', white='#FFF3B8', pupil='#1A0E10', ring='#C8761E', size=.95, dot=.62, slit=.30)
    # beak: hooked, with a saw along its edge; behind it burns something
    b.tube('beak', [(0, .822, .315), (0, .828, .40), (0, .806, .49), (0, .752, .548), (0, .690, .545)], [.058, .050, .037, .021, .003], 'horn', 12, 4); b.tube('jaw', [(0, .752, .29), (0, .750, .39), (0, .735, .46), (0, .722, .505)], [.044, .034, .022, .003], 'horn', 10, 3); b.lathe('gullet', [(0, -.055), (.030, -.03), (.036, .02), (.018, .065), (0, .095)], 'throat', (0, .775, .335), (0, -.12, 1), n=10, more=2)
    spike(b, 'tongue', [(0, .772, .33), (0, .778, .41), (0, .768, .462)], [.016, .013, .003], 'light')
    for s in (1, -1):
        for i in range(6): z = .372+i*.027; x = s*(.044-i*.0052); y = .796-.0011*i*i; spike(b, 'beak', [(x, y, z), (x*.98, y-.017, z+.004), (x*.92, y-.034+i*.002, z+.012)], [.012, .008, .001], 'horn', 4, 1, fine=True)
        b.tube('brow', [(s*.014, .850, .398), (s*.058, .864, .372), (s*.106, .886, .300), (s*.170, .955, .165)], [.010, .020, .019, .002], 'horn', 6, 3)
        for (x, y, z), r in (((.099, .832, .262), .0125), ((.112, .838, .222), .009)): p = on(b, [(s*(x+.1), y, z)], way=(-s, 0, 0))[0]; b.lathe('spark', [(r, -r*.6), (r, 0), (0, r*.8)], 'light', p, unit(V(s, .15, .4)), n=8, more=2)
        for l, a in ((.13, -34), (.155, 2), (.135, 36), (.105, 180)):       # claws
            x, z = np.sin(np.radians(a)), np.cos(np.radians(a)); c = V(.165+x*l, .026, .01+z*l) if a < 180 else V(.158, .024, -.105); o = V(x, 0, z); f = V(s, 1, 1); b.tube('claw', [(c-o*.012)*f, (c+o*.034+[0, .020, 0])*f, (c+o*.072+[0, .010, 0])*f, (c+o*.092+[0, -.022, 0])*f], [.020, .019, .012, .001], 'horn', 7, 3)
    # crown of quills, ruff, flanks, tail
    for i, (x, y, z, w) in enumerate(((0, 1.065, -.17, .040), (.055, 1.03, -.10, .032), (.12, 1.045, -.20, .038), (.165, .97, -.12, .032), (.225, .96, -.21, .038), (.23, .87, -.12, .032))): blade(b, 'crest', (x*.26, .884-.10*x, .235-.02*(i % 2)), (x, y, z), w, 'blade2', (x*.6, 1, .5), n=5, both=x > 0, light=.0042 if i in (0, 4) else 0, sag=-.05, grow=.35)
    for i in range(7): a = np.radians(-20+i*24); x, y = np.cos(a), np.sin(a); blade(b, 'ruff', (.085*x+.01, .77+.07*y, .19-.012*i), (.20*x+.03, .765+.16*y-.07, .10-.03*i), .07, 'blade' if i % 2 else 'blade2', (.3*x, .4*y, 1), sag=.1, n=4)
    for i in range(6): a = np.radians(12+i*25); x, y = np.cos(a), np.sin(a); blade(b, 'ruff', (.10*x+.02, .74+.08*y-.03, .13-.03*i*.3), (.27*x+.05, .73+.20*y-.17, .11-.045*i), .085, 'blade2' if i % 2 else 'blade', (.3*x, .4*y, 1), sag=.1, n=4)
    for i, (x, y, z, l, w) in enumerate(((.13, .60, .10, .20, .085), (.175, .55, .04, .24, .10), (.11, .47, .10, .19, .085), (.17, .44, .01, .24, .10), (.17, .46, -.09, .24, .10), (.09, .38, .09, .15, .07), (.075, .50, .165, .15, .07), (.155, .66, .10, .18, .08), (.045, .41, .13, .13, .065))): blade(b, 'flank', (x, y, z), (x+.022, y-l, z-.005), w, 'blade2' if i % 2 else 'blade', (x*4, .1, z*6+.3), n=4)
    for i, (x, z) in enumerate(((.20, -.02), (.17, -.09), (.11, -.11))): blade(b, 'thigh', (x-.01, .38, z), (x+.02, .17, z-.05), .08, 'blade', (x*4, 0, z*8), n=4)
    for i in range(7): t = (i-3)/3; blade(b, 'tail', (t*.05, .42, -.17), (t*.36, .10+.05*t*t, -.50+.05*t*t), .105, 'blade' if i % 2 else 'blade2', (0, 1, -.7), n=6, both=False)
    # wings
    N = 10
    for i in range(N): k = i/(N-1); a = np.radians(50-k*128); r = W+(H-W)*(1-k)**1.1+[0, -.01, -.004*i]; l = .56+.06*np.sin(k*2.6)-.10*k; blade(b, 'f4' if i < 4 else 'f3', r, r+V(np.cos(a), np.sin(a), .035*(1 if i % 2 else -.2))*l, .105+.012*k, 'blade' if i % 2 else 'blade2', sag=.05, n=8, light=.0062)
    for i in range(8): k = i/7; r = W+(E-W)*k*.98+[-.01, -.015, -.012*(i % 2)]; a = np.radians(-82-10*k); l = .47+.05*((i*5) % 3)/2; blade(b, 'f2', r, r+V(np.cos(a), np.sin(a), .02*(i % 2))*l, .100, 'blade' if i % 2 else 'blade2', n=7, light=.0050 if i % 2 else 0)
    for i in range(5): k = (i+.6)/5; r = E+(S-E)*k*.9+[0, -.02, -.012*(i % 2)-.02*k]; a = np.radians(-93-4*k); l = .47-.05*k+.04*(i % 2); blade(b, 'f1', r, r+V(np.cos(a), np.sin(a), -.05)*l, .108, 'blade' if i % 2 else 'blade2', n=6, light=.0045 if i % 2 else 0)
    for row, (l, w, z, y) in enumerate(((.22, .10, .026, -.004), (.13, .085, .044, .012))):
        for i in range(12):
            k = (i+.5*(row % 2))/12*3; j = min(2, int(k)); P = (S, E, W, H); q = P[j]+(P[j+1]-P[j])*(k-j); a = np.radians(-94+k*13+(k > 2)*(k-2)*30); nm = ('f1', 'f2', 'f3')[j]; g = 1-.25*(k > 2)*(k-2); blade(b, nm, q+[0, y, z], q+V(np.cos(a)*l*g, np.sin(a)*l*g+y, z+.012), w*g, 'blade2' if (i+row) % 2 else 'black', n=3, fine=row == 1)
    for s in (1, -1): spike(b, 'claw3', [W*[s, 1, 1]+[0, .01, .02], W*[s, 1, 1]+[s*.01, .065, .045], W*[s, 1, 1]+[s*-.012, .115, .085]], [.021, .014, .001], 'horn', 6)
    # the storm inside: a crack that forks
    Z = lambda pts: on(b, [(x, y, .3) for x, y in pts], .003); main = [(.012, .742), (-.012, .700), (.026, .682), (-.020, .636), (.014, .622), (-.024, .566), (.012, .553), (-.008, .500), (.012, .489), (.0, .42)]
    b.tube('bolt', Z(main), [.004, .009, .014, .018, .019, .017, .014, .010, .007, .001], 'light', 6, 1)
    for i, pts in ((2, [(.060, .694), (.072, .722), (.108, .730), (.128, .764)]), (1, [(-.050, .716), (-.066, .700), (-.100, .728), (-.122, .720)]), (3, [(-.058, .644), (-.070, .618), (-.112, .628), (-.142, .596)]), (4, [(.052, .612), (.064, .588), (.104, .592), (.130, .560)]), (5, [(-.056, .548), (-.064, .520), (-.100, .512)]), (6, [(.050, .536), (.056, .508), (.092, .492)]), (8, [(.040, .470), (.046, .444), (.070, .426)]), (7, [(-.036, .478), (-.052, .446)])): spike(b, 'bolt', Z([main[i]]+pts), np.linspace(.0095, .001, len(pts)+1), 'light', 5, 1)
    # paint
    F = ['f1', 'f2', 'f3', 'f4', 'crest', 'ruff', 'flank', 'thigh', 'tail']; u = lambda q: np.abs(q[:, 0]-.5)*2
    b.patch(lambda p, n, q: smooth(np.sin((q[:, 1]*1.0+u(q)*.16)*2*np.pi*15), .35, .95)*(1-smooth(u(q), .82, 1)), '#0C0F1C', on=F, much=.42); b.patch(lambda p, n, q: 1-smooth(u(q), .05, .13), '#8E9FC6', on=F, much=.75)
    b.patch(lambda p, n, q: smooth(q[:, 1]+.10*np.sin(u(q)*9), .80, .97), '#8C9ABA', on=['f3', 'f4', 'f2', 'crest', 'tail'], much=.5); b.patch(lambda p, n, q: smooth(u(q), .86, .97), '#A9BBE4', on=F, much=.45)
    b.patch(lambda p, n, q: smooth(np.sin(p[:, 1]*95+np.abs(np.sin(np.arctan2(p[:, 0], p[:, 2])*7))*2.6), .2, .9)*(p[:, 1] > .24), '#10142A', on='flesh', much=.55); b.patch(lambda p, n, q: smooth(np.sin(p[:, 1]*330), .3, .9)*(p[:, 1] < .24), '#11141F', on='flesh', much=.5)
    b.patch(lambda p, n, q: smooth(q[:, 1], .5, 1), '#14161F', on=['claw', 'claw3', 'beak', 'jaw'], much=.75)
raw('donderwiek_b', body, size=1024, flesh=5200, cell=.0085); P = functools.partial(part, 'donderwiek_b'); lit = P('bolt', 'quill', 'spark', 'eye', 'tongue', 'gullet')
make('donderwiek', b=dict(tall=10.4, near=13800, middle=6500, far=2600, quality=74, glow=lambda p, c: 1.0*(P('bolt', 'spark', 'tongue', 'gullet')(p, c) > 0)+.92*(P('eye')(p, c) > 0)+.62*(P('quill')(p, c) > 0), shine=lambda p, c: .42*(P('f1', 'f2', 'f3', 'f4', 'crest', 'tail', 'ruff', 'flank')(p, c) > 0)+.8*(P('beak', 'jaw', 'claw', 'claw3', 'brow')(p, c) > 0),
  stiff={'x_crest': P('crest'), 'head': P('beak', 'brow', 'spark', 'gullet'), 'jaw': P('jaw', 'tongue'), 'chest': P('ruff', 'bolt'), 'tail1': P('tail'), **{f'w{s}{i}': f(P(f'f{i}')) for i in (1, 2, 3, 4) for s, f in (('l', left), ('r', right))}, **{f'h{s}1': f(P('thigh')) for s, f in (('l', left), ('r', right))}},
  eye=(0, 0, 0), lift=0, light=1, vivid=1, bones=f'''
    hips  -      0 .44 -.04
    spine hips   0 .54 -.02
    chest spine  0 .64 0
    neck  chest  0 .765 .09
    head  neck   0 .815 .20    > 0 .80 .50
    jaw   head   0 .765 .30    > 0 .72 .50
    x_crest head 0 .88 .21     > 0 1.10 .05
    tail1 hips   0 .40 -.17    > 0 .10 -.50
    wl1 chest {S[0]} {S[1]} {S[2]}
    wl2 wl1   {E[0]} {E[1]} {E[2]}
    wl3 wl2   {W[0]} {W[1]} {W[2]}
    wl4 wl3   {H[0]} {H[1]} {H[2]}  > 1.35 1.2 0
    hl1 hips  .125 .42 0
    hl2 hl1   .152 .20 -.052
    hl3 hl2   .165 .055 0      > .165 .02 .15'''))
