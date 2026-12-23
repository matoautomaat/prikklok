"""ECHO ISLES - Kwaki, the frog in the tea bowl, and Kwakketel, the toad in a teapot with a lotus on his hat and a small stream of water.
The first creature that is made here from nothing: how that works is on top of _raw.py, the bones on top of kit.py."""
from _raw import raw, part, make, np, smooth
ang = lambda p, z=0: np.arctan2(p[:, 0], p[:, 2]-z)
def drops(p, z, low, wave, list_):
    """Where glaze ran down: 1 above its lower edge. list_ = (which way round, how deep, how wide)."""
    a = ang(p, z); e = low+wave*np.sin(a*4+1)+wave*.6*np.sin(a*7)
    for w, d, b in list_: e = e-d*np.exp(-np.abs((a-w+np.pi) % (2*np.pi)-np.pi)**3/b**3)
    return p[:, 1]-e
def colours(b):
    b.skin('green', '#3E9478', deep='#1C5560', light='#A6DDB0', brush=.12, grain=20); b.skin('lime', '#8DBB5C', deep='#4A7F50', light='#DDEB9C', brush=.08); b.skin('cream', '#F1E3BC', deep='#C79A72', light='#FFFBE6', brush=.05, shade=.6)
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
    b.limb([(.25, .57, .06), (.36, .49, .17), (.345, .515, .34), (.295, .505, .43)], [.085, .068, .048, .040], 'green', .05, both=True); b.toes((.295, .505, .425), (.275, .425, .535), .021, 'green>lime', 4, 34)
    b.ball((.345, .125, .10), (.105, .10, .16), 'green', .04, both=True); b.limb([(.37, .10, -.02), (.42, .055, .10), (.375, .045, .27)], [.06, .05, .038], 'green', .04, both=True); b.toes((.375, .042, .26), (.36, .026, .45), .024, 'green>lime', 4, 26)
    b.line([(.265, .665, .16), (.24, .640, .27), (.14, .628, .365), (0, .634, .392), (-.14, .628, .365), (-.24, .640, .27), (-.265, .665, .16)], .0085, '#274A45'); b.line([(.034, .725, .33), (.042, .715, .345)], .008, '#1F4A48', both=True, fade=False)
    b.patch(lambda p, n, q: 1-smooth(np.linalg.norm((np.abs(p)-[.235, .69, .235])/[.05, .032, .06], axis=1), .3, 1.2), '#E59A7C', on='flesh', much=.5)
    b.spots('green', 26, .026, '#2A7466', 3, lambda p, n: (p[:, 1] > .45) & (p[:, 2] < .10)); b.spots('green', 12, .015, '#63B08E', 9, lambda p, n: (p[:, 1] > .5) & (p[:, 2] < .2))
    b.lathe('bowl', [(0, .012), (.17, .012), (.205, .02), (.215, .055), (.32, .115), (.42, .235), (.475, .375), (.487, .462), (.472, .482), (.448, .468), (.432, .40), (.38, .28), (.26, .2), (0, .17)], 'clay', n=56, more=3)
    b.patch(lambda p, n, q: smooth(drops(p, 0, .405, .010, [(.0, .035, .16), (.42, .10, .14), (-.38, .06, .13), (1.0, .05, .2), (-1.05, .11, .15), (1.75, .08, .16), (-1.9, .04, .2), (2.5, .10, .15), (-2.7, .07, .16)]), -.003, .003), '#F3E2BC', on='bowl')
    b.patch(lambda p, n, q: (lambda d: smooth(d, -.012, -.005)*(1-smooth(d, -.002, .003)))(drops(p, 0, .405, .010, [(.0, .035, .16), (.42, .10, .14), (-.38, .06, .13), (1.0, .05, .2), (-1.05, .11, .15), (1.75, .08, .16), (-1.9, .04, .2), (2.5, .10, .15), (-2.7, .07, .16)])), '#74291E', on='bowl', much=.8)
    b.patch(lambda p, n, q: (np.hypot(p[:, 0], p[:, 2]) < .44)*smooth(.45-p[:, 1], 0, .03)*(n[:, 1] > -.2)*(q[:, 1] > .7), '#8A4030', on='bowl', much=.8)
    leaf(b, (0, .885, -.10), .43, 21, 0, .10, .030); b.tube('stalk', [(0, .875, -.10), (.004, .925, -.115), (.02, .955, -.14)], [.020, .017, .021], 'stalk', 8, 2, fine=True)
raw('kwaki_a', young)
make('kwaki')
