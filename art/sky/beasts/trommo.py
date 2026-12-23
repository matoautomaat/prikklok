"""ECHO ISLES - Trommo, the little badger who wears a drum round his belly, and Trommelgrom, big and white-bearded, with two drums on his shoulders.
Made here from nothing (_raw.py). `tuft` = a pointed lock of fur, `stud` = a gold nail, `drum` = red lacquer with a skin on it."""
from _raw import hang, make, np, part, raw, smooth, unit
def colours(b):
    b.skin('fur', '#5C76A0', deep='#2C3B62', light='#A5BEDC', brush=.12, grain=30, shade=.72, edge=.6); b.skin('white', '#F1EFE9', deep='#A9A9C2', light='#FFFFFF', brush=.05, grain=30, shade=.55); b.skin('navy', '#2F3A60', deep='#171B36', light='#66749A', brush=.10, grain=30, edge=.6)
    b.skin('lacquer', '#B4241F', deep='#5E1020', light='#E8583E', brush=.05, shade=.75, edge=.45); b.skin('hide', '#F2E2BC', deep='#C39A68', light='#FFF9E0', brush=.06, grain=14, shade=.5); b.skin('gold', '#D9A640', deep='#7A4A1E', light='#FFF0A2', brush=.05, edge=1, shade=.7); b.skin('cloth', '#BC2A26', deep='#651222', light='#EC6248', brush=.09, shade=.7, edge=.5); b.skin('rope', '#DDB25A', deep='#94652A', light='#FFEFAE', brush=.12, grain=60); b.skin('claw', '#E9DCC4', deep='#8E7A74', light='#FFFFFF')
def tuft(b, a, z, r, skin, bow=(0, 0, 0), melt=.02, both=True):
    a, z = np.array(a, float), np.array(z, float); b.limb([a, (a+z)/2+np.array(bow), z], [r, r*.68, .004], skin, melt, both=both, n=3)
def stud(b, name, p, n, r, fine=True): b.lathe(name, [(0, -r*.5), (r, -r*.3), (r*.86, r*.35), (0, r*.75)], 'gold', p, n, n=7, more=1, fine=fine)
def on_hide(b, name, c, ax, R):
    """The skin of a drum: worn in the middle, darker to its edge."""
    c, ax = np.array(c, float), unit(np.array(ax, float)); far = lambda p: np.linalg.norm((p-c)-((p-c) @ ax)[:, None]*ax, axis=1)/R
    b.patch(lambda p, n, q: smooth(far(p), .72, 1.0), '#C99A62', on=name, much=.55); b.patch(lambda p, n, q: (1-smooth(np.abs(far(p)-.62), .015, .035)), '#C99A62', on=name, much=.35)
def skin_at(b, o, d, far=.5):
    """Where the line from o along d comes out of the flesh."""
    t = np.linspace(0, far, 200); p = o+t[:, None]*d; i = np.nonzero(b.field(p) < 0)[0]; return p[i[-1]] if len(i) else p[0]
def young(b):
    colours(b)
    b.ball((0, .40, -.03), (.225, .25, .20), 'fur'); b.ball((0, .56, -.01), (.185, .14, .155), 'fur', .08); b.ball((0, .235, -.02), (.215, .125, .185), 'fur', .06); b.ball((0, .555, .055), (.125, .125, .125), 'white', .05); b.ball((0, .235, .06), (.150, .105, .150), 'white', .05)
    b.limb([(.115, .20, -.01), (.125, .10, .005), (.125, .05, .015)], [.105, .088, .066], 'fur', .05, both=True); b.ball((.128, .040, .045), (.078, .044, .088), 'navy', .02, both=True); b.toes((.128, .034, .04), (.135, .026, .142), .024, 'navy', 3, 26)
    b.ball((0, .80, .015), (.245, .185, .195), 'fur', .06); b.ball((0, .855, .03), (.075, .150, .185), 'white', .02); b.ball((0, .735, .115), (.150, .085, .125), 'white', .04); b.ball((.145, .725, .065), (.115, .090, .110), 'white', .05, both=True); b.ball((0, .735, .195), (.070, .050, .062), 'white', .04)
    b.ball((.125, .895, .075), (.075, .070, .115), 'navy', .025, (-12, 0, -26), both=True); b.ball((.135, .800, .125), (.088, .082, .075), 'fur', .03, both=True)
    b.eye((.112, .803, .148), .072, (.28, .03, 1), iris='#F2B632', ring='#6A3A12', pupil='#2A1712', size=.90, dot=.56, open=(47, 54))
    for x, y, z, X, Y, Z, r in ((.21, .745, .05, .350, .790, .00, .050), (.215, .705, .05, .342, .692, .02, .052), (.185, .665, .05, .280, .605, .04, .048)): tuft(b, (x, y, z), (X, Y, Z), r, 'white')
    for x, X, y in ((0, .015, 1.035), (.035, .06, 1.015), (-.03, -.045, 1.02)): tuft(b, (x, .965, .02), (X, y, .00), .028, 'white', both=False)
    b.ball((.182, .960, -.02), (.078, .078, .036), 'navy', .015, (0, 12, 0), both=True); b.ball((.185, .960, .008), (.050, .050, .022), 'white', .004, (0, 12, 0), both=True)
    b.ball((0, .765, .253), (.036, .026, .024), 'navy', .006); b.line([(0, .742, .25), (0, .722, .25)], .0065, '#2A2440', fade=False); b.line([(-.075, .722, .22), (-.035, .706, .24), (0, .720, .25), (.035, .706, .24), (.075, .722, .22)], .0085, '#2A2440')
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.175, .728, .165])/[.045, .028, .06], axis=1), .3, 1.2), '#F0A99A', on='flesh', much=.55)
    b.limb([(.165, .585, .00), (.265, .525, .03), (.325, .455, .065)], [.066, .064, .052], 'fur>navy', .04, both=True); b.ball((.340, .430, .078), (.050, .056, .050), 'navy', .02, both=True); b.toes((.338, .43, .08), (.368, .372, .112), .021, 'navy', 3, 34, flat=1)
    # the drum: a barrel of red lacquer round his belly, its skin to the front
    T = .09; c = np.array([0, .385, 0]); ax = unit(np.array([0, T, 1.])); tall = lambda z: .93-.22*smooth(z, .24, -.24); b.lathe('drum', [(0, -.262), (.13, -.259), (.196, -.242), (.238, -.12), (.260, .00), (.262, .10), (.238, .225), (.214, .285), (.204, .302), (.192, .297)], 'lacquer', c, ax, n=44, more=2); V = b.parts[-1]['V']; V[:, 1] = c[1]+T*V[:, 2]+(V[:, 1]-c[1]-T*V[:, 2])*tall(V[:, 2])
    b.lathe('hide', [(0, .316), (.10, .316), (.172, .311), (.196, .298), (.200, .278)], 'hide', c, ax, n=36, more=2); V = b.parts[-1]['V']; V[:, 1] = c[1]+T*V[:, 2]+(V[:, 1]-c[1]-T*V[:, 2])*.93; on_hide(b, 'hide', c, ax, .197)
    up = unit(np.cross(ax, [1., 0, 0]))*-1
    ring = lambda t, r, z, sq: c+ax*z+np.array([1., 0, 0])*np.sin(t)*r+up*np.cos(t)*r*sq
    for i in range(18): t = i/18*2*np.pi; stud(b, 'stud', ring(t, .226, .262, .93), ax*.45+np.array([np.sin(t), np.cos(t), 0]), .0165)
    for z, r, sq in ((-.170, .226, tall(-.170)), (.190, .247, tall(.19))): b.tube('band', [ring(t, r+.002, z, sq) for t in np.linspace(0, 2*np.pi, 33)], .0095, 'gold', n=6, more=1)
    for t in (1.05, 1.57, 2.1, -1.05, -1.57, -2.1): stud(b, 'stud', ring(t, .264, .02, tall(.02)), [np.sin(t), np.cos(t)*.8, 0], .022, False)
    # the tail: a dark brush with a white, curly end
    b.limb([(0, .20, -.17), (0, .155, -.26), (0, .185, -.345)], [.055, .085, .080], 'navy', .04); b.ball((0, .235, -.385), (.085, .062, .055), 'white', .03)
    for x, y, z in ((0, .285, -.405), (.055, .262, -.40), (-.055, .262, -.40), (.085, .215, -.385), (-.085, .215, -.385), (0, .20, -.435)): b.ball((x, y, z), .036, 'white', .015)
def shoulder_drum(b, s, k=.88):
    c = np.array([s*.332, .832, -.095]); ax = unit(np.array([s*1., .06, .34])); b.lathe('drum', [(r*k, z*k) for r, z in ((.098, -.115), (.112, -.110), (.128, -.05), (.134, .01), (.128, .07), (.114, .125), (.104, .130))], 'lacquer', c, ax, n=30, more=2)
    for e in (1, -1):
        b.lathe('hide', [(r*k, z*k) for r, z in ((0, .134), (.06, .134), (.095, .131), (.106, .122), (.108, .108))], 'hide', c, ax*e, n=26, more=2); a = unit(np.cross(ax, [0, 1, 0])); u = np.cross(a, ax)
        for i in range(12): t = i/12*2*np.pi; d = a*np.sin(t)+u*np.cos(t); stud(b, 'stud', c+(ax*e*.108+d*.119)*k, d+ax*e*.4, .0115)
    on = lambda p, n, q: smooth(np.linalg.norm((p-c)-((p-c) @ ax)[:, None]*ax, axis=1)/.106/k, .72, 1.0)*(np.sign(p[:, 0]) == s); b.patch(on, '#C99A62', on='hide', much=.55)
    b.tube('band', [c-ax*.02+(np.cross(ax, [0, 1, 0])*np.sin(t)+np.array([0, 1, 0])*np.cos(t))*.136*k for t in np.linspace(0, 2*np.pi, 25)], .007, 'gold', n=6, more=1)
    o = np.array([s*.17, .58, -.03]); L = []
    for t in np.linspace(-1.95, 1.95, 21): d = unit(np.array([s*(.55+.35*np.cos(t)), np.cos(t)*.95, np.sin(t)])); L.append(skin_at(b, o, d)+d*.004)
    L = np.array(L); L[1:-1] = (L[:-2]+2*L[1:-1]+L[2:])/4; b.tube('strap', L, .024, 'cloth', 8, 1, flat=.42)
def grown(b):
    colours(b)
    b.ball((0, .575, -.02), (.255, .185, .185), 'fur'); b.ball((0, .43, -.01), (.225, .165, .185), 'fur', .08); b.ball((0, .30, -.02), (.215, .115, .175), 'fur', .06); b.ball((0, .575, .085), (.200, .130, .115), 'white', .05); b.ball((0, .425, .085), (.180, .150, .120), 'white', .05); b.ball((0, .270, .065), (.115, .085, .115), 'white', .04)
    b.ball((.235, .640, -.04), (.135, .110, .125), 'fur', .06, both=True); b.ball((0, .70, -.06), (.17, .12, .12), 'fur', .08)
    b.ball((0, .835, .045), (.145, .130, .130), 'fur', .06); b.ball((0, .885, .055), (.050, .098, .125), 'white', .015); b.ball((0, .800, .130), (.095, .062, .085), 'white', .03); b.ball((.090, .795, .080), (.070, .070, .072), 'white', .04, both=True); b.ball((0, .812, .185), (.046, .038, .042), 'white', .03)
    b.ball((.078, .908, .098), (.052, .036, .070), 'navy', .015, (-10, 0, -8), both=True); b.limb([(.030, .890, .172), (.066, .904, .165), (.118, .934, .105)], [.013, .019, .010], 'navy', .008, both=True); b.ball((.084, .860, .110), (.056, .050, .052), 'navy', .02, both=True)
    b.eye((.074, .858, .128), .051, (.26, .02, 1), iris='#F4BE3A', ring='#6A3A12', pupil='#2A1712', size=.86, dot=.50, open=(46, 38), high=.04, white='#F6EFD8')
    for x, y, z, X, Y, Z, r in ((.120, .830, .05, .195, .845, .02, .032), (.125, .795, .05, .200, .775, .03, .036), (.110, .755, .06, .165, .700, .055, .036)): tuft(b, (x, y, z), (X, Y, Z), r, 'white')
    for x, X, y, l in ((0, 0, .575, .056), (.045, .052, .625, .042), (-.045, -.052, .625, .042)): tuft(b, (x, .755, .135), (X, y, .165), l, 'white', (0, 0, .012), both=False)
    for x, X, y in ((0, .012, 1.0), (.028, .05, .985), (-.026, -.04, .988)): tuft(b, (x, .945, .05), (X, y, .02), .022, 'white', both=False)
    b.ball((.112, .955, .005), (.044, .044, .024), 'navy', .012, (0, 14, 0), both=True); b.ball((.114, .955, .024), (.027, .027, .014), 'fur', .004, (0, 14, 0), both=True)
    b.ball((0, .838, .222), (.028, .020, .018), 'navy', .005); b.line([(0, .820, .225), (0, .800, .225)], .0055, '#2A2440', fade=False); b.line([(-.056, .806, .19), (-.026, .789, .215), (0, .797, .222), (.026, .789, .215), (.056, .806, .19)], .0072, '#2A2440')
    b.limb([(.285, .635, -.03), (.365, .52, .00), (.392, .40, .035), (.380, .30, .065)], [.112, .098, .104, .082], 'fur>navy', .05, both=True); b.ball((.376, .262, .076), (.078, .070, .074), 'navy', .03, both=True)
    for x, z, l in ((.418, .060, .0), (.400, .108, .012), (.362, .125, .012), (.322, .105, .0)): b.limb([(x, .245, z), (x-.004, .195-l*.3, z+.012), (x-.014, .160-l, z+.020)], [.030, .028, .024], 'navy', .010, both=True); [b.tube('claw', [(s*(x-.014), .158-l, z+.028), (s*(x-.018), .136-l, z+.038), (s*(x-.026), .118-l, z+.036)], [.012, .010, .002], 'claw', 5, 1, fine=True) for s in (1, -1)]
    for a, z, r, k in (((.36, .64, -.04), (.475, .555, -.07), .062, 'fur'), ((.40, .54, .00), (.520, .435, -.02), .062, 'navy'), ((.42, .43, .03), (.525, .325, .02), .058, 'navy'), ((.395, .47, -.06), (.44, .375, -.125), .050, 'navy'), ((.35, .55, -.10), (.38, .46, -.165), .05, 'fur'), ((.41, .36, -.01), (.445, .275, -.055), .042, 'navy')): tuft(b, a, z, r, k)
    for a, z in (((.09, .62, .165), (.115, .540, .200)), ((.03, .64, .165), (.03, .545, .212)), ((.15, .59, .13), (.19, .505, .160))): tuft(b, a, z, .036, 'white')
    b.limb([(.135, .30, -.02), (.160, .17, .00), (.165, .06, .00)], [.135, .115, .085], 'fur', .05, both=True); b.ball((.170, .048, .045), (.095, .052, .100), 'navy', .025, both=True); b.toes((.170, .040, .04), (.180, .028, .165), .026, 'navy', 4, 26)
    for a, z, r in (((.235, .22, .00), (.285, .135, -.01), .05), ((.21, .17, -.09), (.235, .085, -.13), .05), ((.20, .30, -.07), (.265, .225, -.12), .05), ((.12, .20, -.12), (.13, .115, -.175), .05)): tuft(b, a, z, r, 'fur')
    for s in (1, -1):
        for i, x in enumerate((-.052, -.018, .018, .052)): b.tube('claw', [(s*(.175+x), .040, .150-abs(x)*.5), (s*(.178+x*1.1), .036, .180-abs(x)*.5), (s*(.178+x*1.15), .014, .200-abs(x)*.5)], [.011, .009, .002], 'claw', 5, 1, fine=True)
    b.limb([(0, .28, -.17), (0, .20, -.27), (0, .20, -.36), (0, .27, -.42)], [.06, .085, .085, .045], 'navy', .04)
    for a, z, r in (((0, .24, -.39), (0, .37, -.46), .055), ((.04, .21, -.38), (.065, .30, -.47), .045), ((-.04, .21, -.38), (-.065, .30, -.47), .045), ((0, .16, -.36), (0, .19, -.49), .045)): tuft(b, a, z, r, 'white', (0, -.01, -.02), .015, False)
    for s in (1, -1): shoulder_drum(b, s)
    # the red sash with a golden rope
    def round_(y, out, h): return [(np.sin(t)*(.232+out)*1.0, y+.012*np.cos(t), np.cos(t)*(.195+out)+.005) for t in np.linspace(0, 2*np.pi, 41)]
    b.lathe('sash', [(.93, -.052), (1.0, -.048), (1.045, -.02), (1.045, .02), (1.0, .046), (.93, .052)], 'cloth', (0, .375, .003), n=44, more=1); V = b.parts[-1]['V']; V[:, 0] *= .245; V[:, 2] = .003+(V[:, 2]-.003)*.218; b.tube('rope', [(np.sin(t)*.262, .378+.008*np.sin(t*3), .003+np.cos(t)*.234) for t in np.linspace(0, 2*np.pi, 41)], .0125, 'rope', n=7, more=1)
    b.patch(lambda p, n, q: 1-smooth(np.abs(((q[:, 0]+q[:, 1]*34) % 1)-.5), .08, .2), '#9C6A2C', on='rope', much=.6); b.patch(lambda p, n, q: (1-smooth(np.abs(((p[:, 1]*26+np.sin(p[:, 0]*9)*.4) % 1)-.5), .05, .14)), '#8E1C28', on='sash', much=.35)
    b.lathe('knot', [(0, -.030), (.034, -.022), (.040, 0), (.034, .022), (0, .030)], 'cloth', (0, .378, .238), (0, .2, 1), n=12, more=1)
    for s in (1, -1):
        b.tube('knot', [(s*.02, .385, .245), (s*.065, .415, .250), (s*.090, .375, .240), (s*.05, .352, .245), (s*.015, .372, .25)], [.012, .020, .021, .018, .010], 'cloth', 7, 2); b.tube('rope', [(s*.012, .380, .270), (s*.045, .400, .272), (s*.060, .370, .268), (s*.025, .355, .270)], .0085, 'rope', 6, 2)
        b.tube('ends', [(s*.018, .365, .245), (s*.040, .30, .255), (s*.052, .215, .245)], [.022, .030, .036], 'cloth', 8, 3, flat=.35)
        b.tube('ends', [(s*.012, .365, .270), (s*.022, .315, .278), (s*.030, .262, .276)], .0075, 'rope', 6, 2); b.lathe('ends', [(0, .012), (.012, .008), (.014, -.004), (.022, -.050), (0, -.052)][::-1], 'rope', (s*.030, .256, .276), n=8, more=1)
DR = lambda f: part(f, 'drum', 'hide', 'stud', 'band'); K = dict(eye=(0, 0, 0), lift=0, light=1, vivid=1)
raw('trommo_a', young); raw('trommo_b', grown, flesh=13000); hang('trommo_b', 'ends', ('hips', .37), ('x_ends', .30), ('x_ends', 0))
make('trommo',
  a=dict(tall=.66, mid=0, near=5600, shine=lambda p, c: .85*part('trommo_a', 'drum', 'stud', 'band')(p, c)+.15*part('trommo_a', 'hide')(p, c), stiff={'spine': DR('trommo_a')}, fat={'chest': 1.2, 'head': 1.3}, **K, bones='''
    hips  -      0 .22 -.02
    spine hips   0 .36 -.02
    chest spine  0 .53 -.01
    neck  chest  0 .64 0
    head  neck   0 .76 .02     > 0 .76 .25
    ear_l head   .165 .92 -.02 > .19 1.02 -.02
    tail1 hips   0 .20 -.17
    tail2 tail1  0 .16 -.27    > 0 .24 -.41
    pl1 chest .165 .585 0
    pl2 pl1   .265 .525 .03
    pl3 pl2   .33 .445 .07     > .365 .375 .11
    hl1 hips  .115 .20 -.01
    hl2 hl1   .125 .11 .005
    hl3 hl2   .127 .05 .015    > .135 .026 .14'''),
  b=dict(tall=1.55, mid=0, near=7000, quality=76, shine=lambda p, c: .85*part('trommo_b', 'drum', 'stud', 'band')(p, c)+.15*part('trommo_b', 'hide')(p, c), stiff={'spine': lambda p, c: (np.abs(p[:, 0]) < .215) & (p[:, 1] > .42) & (p[:, 1] < .47), 'chest': lambda p, c: (DR('trommo_b')(p, c)+part('trommo_b', 'strap')(p, c) > .5) | (np.abs(p[:, 0]) < .20) & (p[:, 1] > .54) & (p[:, 1] < .70), 'hips': part('trommo_b', 'sash', 'rope', 'knot')}, fat={'chest': 1.3, 'spine': 1.3, 'pl1': .75, 'pr1': .75}, **K, bones='''
    hips  -      0 .34 -.02
    spine hips   0 .46 -.02
    chest spine  0 .60 -.03
    neck  chest  0 .74 -.01
    head  neck   0 .81 .05     > 0 .83 .22
    ear_l head   .10 .93 .005  > .118 .995 .005
    x_ends hips  0 .355 .25    > 0 .21 .26
    tail1 hips   0 .28 -.18
    tail2 tail1  0 .20 -.28    > 0 .32 -.44
    pl1 chest .285 .635 -.03
    pl2 pl1   .378 .435 .015
    pl3 pl2   .374 .265 .068   > .350 .165 .12
    hl1 hips  .135 .30 -.02
    hl2 hl1   .160 .17 .00
    hl3 hl2   .167 .06 .00     > .18 .028 .16'''))
