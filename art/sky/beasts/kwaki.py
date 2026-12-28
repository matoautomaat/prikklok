"""ECHO ISLES - Kwaki, the frog in the tea bowl, and Kwakketel, the toad in a teapot with a lotus on his hat and a small stream of water.
The first creature that is made here from nothing: how that works is on top of _raw.py, the bones on top of kit.py."""
from _raw import hang, make, np, part, raw, smooth
ang = lambda p, z=0: np.arctan2(p[:, 0], p[:, 2]-z)
def drops(p, z, low, wave, list_):
    """Where glaze ran down: 1 above its lower edge. list_ = (which way round, how deep, how wide)."""
    a = ang(p, z); e = low+wave*np.sin(a*4+1)+wave*.6*np.sin(a*7)
    for w, d, b in list_: e = e-d*np.exp(-np.abs((a-w+np.pi) % (2*np.pi)-np.pi)**3/b**3)
    return p[:, 1]-e
def colours(b):
    b.skin('green', '#3E9478', deep='#1E5C56', light='#A6DDB0', brush=.12, grain=20, shade=.68); b.skin('lime', '#8DBB5C', deep='#4A7F50', light='#DDEB9C', brush=.08); b.skin('cream', '#F1E3BC', deep='#C79A72', light='#FFFBE6', brush=.05, shade=.6)
    b.skin('clay', '#B8502F', deep='#6B2422', light='#F0A070', brush=.10, grain=16, edge=.8); b.skin('in', '#7E3626', deep='#421A1C', light='#C9764E'); b.skin('leaf', '#74B244', deep='#2F7440', light='#CDE880', brush=.10, grain=14, shade=.55); b.skin('under', '#4F8F45', deep='#24583A', light='#A5CF6A', brush=.08); b.skin('stalk', '#5E9A3C', light='#C5E07E')
def leaf(b, at, R, tip, side, droop, ruff, seed=0):
    """The hat: a lotus leaf, a dome with a wavy edge. tip = nose side up, in degrees; q = (round, from the middle to the edge)."""
    c, s, c2, s2 = np.cos(np.radians(tip)), np.sin(np.radians(tip)), np.cos(np.radians(side)), np.sin(np.radians(side)); at = np.array(at)
    def f(u, v):
        a = u*2*np.pi; r = R*v*(1+.05*np.sin(3*a+1+seed)*v); x, z = r*np.sin(a), r*np.cos(a); y = -droop*v**2.2+ruff*v**4*(np.sin(5*a+seed)+.5*np.sin(3*a+2+seed))-.02*np.exp(-(v/.12)**2); y, z = y*c+z*s, z*c-y*s; return at+[x*c2-y*s2, y*c2+x*s2, z]
    b.sheet('leaf', f, 44, 12, .022, 'leaf', round_=True, under='under'); vein = lambda p, n, q: (1-smooth(np.abs((q[:, 0]*11+.5) % 1-.5)*q[:, 1]*.57*R/.44, .006, .016))*smooth(q[:, 1], .03, .1)*(1-smooth(q[:, 1], .84, .95))
    b.patch(vein, '#B9DC7A', on='leaf', much=.75); b.patch(lambda p, n, q: smooth(q[:, 1], .90, .985), '#B5D968', on='leaf', much=.7); return f
def young(b):
    colours(b)
    b.ball((0, .46, -.03), (.33, .32, .31), 'green'); b.ball((0, .68, .09), (.285, .185, .245), 'green', .10); b.ball((0, .675, .235), (.245, .10, .14), 'green', .06)
    b.ball((0, .50, .155), (.255, .20, .22), 'cream', .05); b.ball((0, .605, .225), (.25, .075, .155), 'cream', .035)
    b.ball((.185, .785, .175), (.105, .105, .10), 'green', .05, both=True); b.eye((.19, .795, .205), .092, (.42, .10, 1), size=.86, dot=.60)
    b.limb([(.25, .57, .06), (.36, .49, .17), (.345, .515, .34), (.295, .505, .43)], [.085, .068, .048, .040], 'green', .05, both=True); b.toes((.295, .505, .425), (.275, .425, .535), .019, 'green>lime', 4, 40)
    b.ball((.345, .125, .10), (.105, .10, .16), 'green', .04, both=True); b.limb([(.37, .10, -.02), (.42, .055, .10), (.375, .045, .27)], [.06, .05, .038], 'green', .04, both=True); b.toes((.375, .042, .25), (.365, .024, .47), .021, 'green>lime', 4, 34)
    b.line([(.265, .665, .16), (.24, .640, .27), (.14, .628, .365), (0, .634, .392), (-.14, .628, .365), (-.24, .640, .27), (-.265, .665, .16)], .0105, '#1F4543'); b.line([(.034, .725, .33), (.042, .715, .345)], .008, '#1F4A48', both=True, fade=False)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.235, .69, .235])/[.05, .032, .06], axis=1), .3, 1.2), '#E59A7C', on='flesh', much=.5)
    b.spots('green', 26, .026, '#2A7466', 3, lambda p, n: (p[:, 1] > .45) & (p[:, 2] < .10)); b.spots('green', 12, .015, '#63B08E', 9, lambda p, n: (p[:, 1] > .5) & (p[:, 2] < .2))
    b.lathe('bowl', [(0, .012), (.17, .012), (.205, .02), (.215, .055), (.32, .115), (.42, .235), (.475, .375), (.487, .462), (.472, .482), (.448, .468), (.432, .40), (.38, .28), (.26, .2), (0, .17)], 'clay', n=56, more=3)
    b.patch(lambda p, n, q: smooth(drops(p, 0, .405, .010, [(.0, .035, .16), (.42, .10, .14), (-.38, .06, .13), (1.0, .05, .2), (-1.05, .11, .15), (1.75, .08, .16), (-1.9, .04, .2), (2.5, .10, .15), (-2.7, .07, .16)]), -.003, .003), '#F3E2BC', on='bowl')
    b.patch(lambda p, n, q: (lambda d: smooth(d, -.012, -.005)*(1-smooth(d, -.002, .003)))(drops(p, 0, .405, .010, [(.0, .035, .16), (.42, .10, .14), (-.38, .06, .13), (1.0, .05, .2), (-1.05, .11, .15), (1.75, .08, .16), (-1.9, .04, .2), (2.5, .10, .15), (-2.7, .07, .16)])), '#74291E', on='bowl', much=.8)
    b.patch(lambda p, n, q: (np.hypot(p[:, 0], p[:, 2]) < .44)*smooth(.45-p[:, 1], 0, .03)*(n[:, 1] > -.2)*(q[:, 1] > .7), '#8A4030', on='bowl', much=.8)
    leaf(b, (0, .885, -.10), .43, 21, 0, .10, .030); b.tube('stalk', [(0, .875, -.10), (.004, .925, -.115), (.02, .955, -.14)], [.020, .017, .021], 'stalk', 8, 2, fine=True)
def grown(b):
    colours(b); b.skin('water', '#9ADCF0', deep='#5FB4DA', light='#F2FCFF', brush=.05, shade=.4, edge=.8); b.skin('petal', '#F2A3B8', deep='#C9587F', light='#FFF0EC', brush=.05, shade=.5); b.skin('heart', '#F0C24A', light='#FFF0A8')
    b.ball((0, .36, -.24), (.39, .34, .40), 'green'); b.ball((0, .60, -.05), (.31, .24, .28), 'green', .12); b.ball((0, .755, .08), (.325, .155, .27), 'green', .09); b.ball((0, .745, .26), (.27, .10, .13), 'green', .07); b.ball((0, .16, -.22), (.33, .14, .30), 'cream', .05)
    b.ball((0, .665, .20), (.285, .095, .20), 'cream', .04)
    b.ball((.20, .815, .155), (.115, .10, .10), 'green', .05, both=True); b.eye((.212, .815, .205), .098, (.40, .02, 1), size=.72, dot=.52, slit=1.25, high=.10, white='#F8EBC4')
    b.limb([(.112, .872, .225), (.150, .888, .262), (.226, .882, .285), (.296, .845, .245), (.325, .800, .195)], [.018, .023, .025, .023, .018], 'green', .018, both=True)
    b.limb([(.30, .42, -.10), (.44, .33, .06), (.445, .16, .19), (.415, .055, .30)], [.13, .115, .082, .058], 'green', .06, both=True); b.toes((.415, .045, .285), (.43, .026, .52), .026, 'green>lime', 4, 34)
    b.ball((.375, .20, -.36), (.145, .175, .215), 'green', .05, both=True); b.limb([(.40, .10, -.46), (.47, .06, -.34), (.455, .045, -.17)], [.075, .065, .048], 'green', .04, both=True); b.toes((.455, .045, -.185), (.475, .026, .02), .025, 'green>lime', 4, 32)
    b.line([(.29, .70, .17), (.265, .735, .29), (.15, .712, .392), (0, .705, .425), (-.15, .712, .392), (-.265, .735, .29), (-.29, .70, .17)], .0105, '#1F4543'); b.line([(.040, .80, .35), (.050, .79, .365)], .009, '#1F4A48', both=True, fade=False)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.262, .755, .235])/[.05, .032, .06], axis=1), .3, 1.2), '#E59A7C', on='flesh', much=.45)
    b.spots('green', 34, .032, '#2A7466', 3, lambda p, n: p[:, 2] < .02); b.spots('green', 20, .017, '#63B08E', 9, lambda p, n: p[:, 2] < .05); b.spots('green', 14, .02, '#2A7466', 5, lambda p, n: (np.abs(p[:, 0]) > .36) & (p[:, 1] > .1))
    Z = .115                                                              # the pot: a fat one of red clay, his head comes out of it
    b.lathe('pot', [(0, .012), (.21, .012), (.24, .03), (.33, .085), (.405, .20), (.425, .33), (.395, .46), (.345, .545), (.335, .575), (.362, .60), (.362, .625), (.33, .632), (.31, .60), (.33, .52), (.38, .36), (.30, .15), (0, .10)], 'clay', (0, 0, Z), n=60, more=3)
    b.patch(lambda p, n, q: smooth(p[:, 1]+.004*np.sin(ang(p, Z)*5), .372, .378)*(1-smooth(p[:, 1]+.004*np.sin(ang(p, Z)*3), .452, .458))*(q[:, 1] < .62), '#F0DDB4', on='pot'); b.patch(lambda p, n, q: (np.abs(p[:, 1]-.368) < .005)*(q[:, 1] < .62)+(np.abs(p[:, 1]-.462) < .005)*(q[:, 1] < .62), '#74291E', on='pot', much=.6)
    b.tube('spout', [(.33, .27, Z+.12), (.45, .30, Z+.19), (.525, .42, Z+.235), (.60, .515, Z+.28)], [.105, .072, .048, .043], 'clay', 14, 4, hollow=.07); b.lathe('spout', [(.030, -.008), (.052, -.008), (.057, .006), (.050, .018), (.030, .012)], 'clay', (.60, .515, Z+.28), (.62, .62, .30), n=14, more=2)
    b.tube('spout', [(-.37, .47, Z), (-.47, .50, Z), (-.525, .41, Z), (-.50, .30, Z), (-.40, .25, Z)], [.036, .034, .036, .034, .038], 'clay', 10, 4)
    f = leaf(b, (0, .935, -.09), .47, 16, -1, .075, .030, 1); b.tube('stalk', [(.02, .915, -.09), (.024, .965, -.10), (.045, .995, -.125)], [.021, .018, .023], 'stalk', 8, 2, fine=True)
    u, v = .72, .56; at = f(u, v); b.petals('flower', at+[0, .012, 0], (-.16, 1, .06), .15, 'petal', ((8, 20, 1), (6, 48, .88), (4, 74, .62)), heart='heart'); b.patch(lambda p, n, q: smooth(q[:, 1], .55, 1), '#E8748F', on='flower', much=.65)
    e = f(.70, .97); b.tube('water', [e+[.13, .062, .012], e+[.035, .028, 0], e+[-.04, -.045, -.01], e+[-.055, -.22, -.02], e+[-.058, -.44, -.025], e+[-.06, -.60, -.03], e+[-.06, -.665, -.03]], [.030, .044, .038, .034, .036, .040, .012], 'water', 10, 4, flat=.62)
    for x, y, z, r in ((-.052, -.715, -.02, .017), (-.085, -.62, -.06, .013), (-.10, -.69, -.01, .011)): b.lathe('water', [(0, -r), (r*.8, -r*.6), (r, 0), (r*.55, r*.9), (0, r*1.9)], 'water', e+[x, y, z], n=8, more=1, fine=True)
    b.patch(lambda p, n, q: smooth(np.sin(q[:, 0]*2*np.pi*4+np.sin(q[:, 1]*9)*.8), .72, .9), '#FFFFFF', on='water', much=.85)
# the wide toes go with the foot, not with the leg above it (the pack that is there got this from feet.py, without a new build)
toes = {k+q+'3': (lambda p, c, s=s, z=z: (p[:, 0]*s > .2) & (p[:, 1] < .08) & (p[:, 2] > z[0]) & (p[:, 2] < z[1])) for k, z in (('f', (.305, 1)), ('h', (-.155, .2))) for q, s in (('l', 1), ('r', -1))}
raw('kwaki_a', young); raw('kwaki_b', grown); hang('kwaki_b', 'water', ('x_hat', .84), ('x_water', .55), ('x_water', 0)); hat = ('leaf', 'stalk'); glaze = lambda p, c: .55*(c.mean(-1) > .1)
make('kwaki',
  a=dict(tall=.62, mid=.06, near=5200, shine=lambda p, c: .8*part('kwaki_a', 'bowl')(p, c)+.22*part('kwaki_a', 'flesh')(p, c), stiff={'hips': part('kwaki_a', 'bowl'), 'x_hat': part('kwaki_a', *hat)}, eye=(0, 0, 0), fat={'chest': 1.3, 'head': 1.3}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .20 0
    chest hips   0 .44 -.02
    neck  chest  0 .57 .04
    head  neck   0 .69 .09     > 0 .69 .36
    x_hat head   0 .86 -.10    > 0 1.02 -.10
    pl1 chest .25 .57 .06
    pl2 pl1   .36 .49 .17
    pl3 pl2   .325 .51 .38     > .28 .43 .53
    hl1 hips  .33 .16 .02
    hl2 hl1   .42 .09 .10
    hl3 hl2   .378 .045 .25    > .365 .024 .47'''),
  b=dict(tall=1.24, mid=-.03, near=6000, quality=78, glow=part('kwaki_b', 'water', k=.4), shine=lambda p, c: .8*part('kwaki_b', 'pot', 'spout')(p, c)+.22*part('kwaki_b', 'flesh')(p, c), stiff={'chest': part('kwaki_b', 'pot', 'spout'), 'x_hat': part('kwaki_b', 'flower', 'flower_heart', *hat), **toes}, eye=(0, 0, 0), fat={'head': 1.2, 'spine': 1.3}, lift=0, light=1, vivid=1, bones='''
    hips  -      0 .30 -.36
    spine hips   0 .38 -.16
    chest spine  0 .40 .04
    neck  chest  0 .61 .03
    head  neck   0 .75 .10     > 0 .75 .40
    x_hat head   0 .90 -.09    > 0 1.06 -.09
    x_water x_hat -.49 .79 -.17 > -.55 .25 -.20
    fl1 chest .32 .40 -.06
    fl2 fl1   .445 .30 .08
    fl3 fl2   .418 .055 .28    > .43 .026 .52
    hl1 hips  .34 .24 -.34
    hl2 hl1   .43 .10 -.42
    hl3 hl2   .456 .045 -.18   > .475 .026 .02'''))
