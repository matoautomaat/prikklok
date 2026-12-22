import sys; sys.path.insert(0,'/tmp/claude-0/s/315604982439/scratchpad/rb_garden')
def sub(p, L):
    s=open(p).read()
    for a,b in L:
        assert a in s, (p, a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
R='/home/user/prikklok/'
sub(R+'art/sky/resto_garden.py', [
 # new pallets are pale gold: planks, not old oak
 ("def stack(p, w, d, h, c=GOLD, n=2):", "def stack(p, w, d, h, c=NEW, n=2):"), ("DARK, GOLD, PALE,", "DARK, GOLD, PALE,"), ("(w, .026, .13), 'oak', c)", "(w, .026, .13), 'plank', c)"), ("(w, .026, .12), 'oak', c, skip='y')", "(w, .026, .12), 'plank', c, skip='y')"), ("(.15, e - .05, .13), 'oak', '#c9995c'", "(.15, e - .05, .13), 'plank', '#e8c79c'"),
 ("(2.4, .10, .03), 'oak', GOLD)", "(2.4, .10, .03), 'plank', NEW)"), ("(.09, .5, .04), 'oak', GOLD)", "(.09, .5, .04), 'plank', NEW)"), ("(w / 7 - .012, .024, d), 'oak', PALE)", "(w / 7 - .012, .024, d), 'plank', NEW)"), ("(w, .10, .024), 'oak', GOLD)", "(w, .10, .024), 'plank', NEW)"), ("(.024, .10, d), 'oak', GOLD)", "(.024, .10, d), 'plank', NEW)"), ("(.08, h - .05, .08), 'oak', '#d9a868'", "(.08, h - .05, .08), 'plank', '#e8c79c'"),
 ("OAK, DARK, GOLD,", "NEW = '#fff4e0'; OAK, DARK, GOLD,"),
 # the panda: rounder and bigger
 ("p.ball((0, .30, 0), (.23, .31, .19)", "p.ball((0, .30, 0), (.28, .32, .22)"), ("p.ball((0, .24, .06), (.17, .20, .16)", "p.ball((0, .24, .07), (.21, .21, .18)"), ("p.ball((0, .70, .03), (.215, .19, .19)", "p.ball((0, .70, .03), (.235, .19, .19)"), ("np.sin(A) * np.cos(B) * .222", "np.sin(A) * np.cos(B) * .242"), ("s * .20, .40, .08, rz=s * .5", "s * .25, .42, .10, rz=s * .5"), ("(.075, .19, .08), 7, 5", "(.09, .20, .095), 7, 5"), ("(.095, .09, .21), 7, 5", "(.11, .105, .22), 7, 5"), ("s * .16, .09, .20, ry=s * .35", "s * .19, .10, .20, ry=s * .42"),
 ("panda(p, .78, .43, -.06, -.12, .72); panda(p, .70, .43, .20, .02, .46)", "panda(p, .76, .44, -.06, -.12, .80); panda(p, .70, .47, .19, .02, .50)"),
 # walls that catch the light of the lamps
 ("def boards(s, a, b, y0, y1, tile='plank', col='#ffffff', step=1.6, both=False, k=1.):", "def boards(s, a, b, y0, y1, tile='plank', col='#ffffff', step=1.6, both=False, k=1., glow=0.):"), ("(0, (y - q) / k), col, n=(m, 1), both=both)", "(0, (y - q) / k), col, glow, n=(m, 1), both=both)"), ("col=wall, step=.9)", "col=wall, step=.9, glow=.34)"), ("col=brown, step=.9)", "col=brown, step=.9, glow=.12)"), ("'#e0b98c', n=(3, 5)", "'#e0b98c', glow=.34, n=(3, 5)"), ("'#a8795a', n=(5, 4)", "'#a8795a', glow=.16, n=(5, 4)"), ("top - .22, z), .10, .16, '#d8a56c', skip='Y')", "top - .22, z), .10, .16, '#e6bf90', skip='Y')"),
 # bamboo: fewer, larger, lighter sprays; leaves give a little light back
 ("def card(s, x, y, z, w, h, tile, yaw=0, lean=0, col='#ffffff', cross=1, base=0., u=(0, 1)):", "def card(s, x, y, z, w, h, tile, yaw=0, lean=0, col='#ffffff', cross=1, base=0., u=(0, 1), glow=.12):"), ("[1, 1, 0, 0]), [[0, 1, 2], [0, 2, 3]], c)", "[1, 1, 0, 0]), [[0, 1, 2], [0, 2, 3]], c, glow)") if False else ("[0, 0, 1, 1]), [[0, 1, 2], [0, 2, 3]], c)", "[0, 0, 1, 1]), [[0, 1, 2], [0, 2, 3]], c, glow)"),
 ("R.uniform(.42, .6), R.uniform(.42, .6), 'bamboo', R.uniform(-.7, .7) + pi, R.uniform(-.1, .5), np.array([1, 1, 1]) * R.uniform(.75, 1), base=.4) for t in np.linspace(.1, 1.0, 5)]", "R.uniform(.5, .72), R.uniform(.5, .72), 'bamboo', R.uniform(-.7, .7) + pi, R.uniform(-.1, .5), np.array([1, 1, .9]) * R.uniform(.8, 1), base=.4, glow=.5) for t in np.linspace(.08, 1.0, 4)]"), ("for i in range(16): x, z, h = a0 + .12 + (a1 - a0 - .24) * (i + .5) / 16", "for i in range(13): x, z, h = a0 + .12 + (a1 - a0 - .24) * (i + .5) / 13"),
 # the pond: small split stones; taller lamps; hedge a little browner
 ("wl - .05, 'wall', '#dfe2d6', step=.8)", "wl - .05, 'wall', '#eef0ea', step=.8, k=.66)"), ("p.box((0, .5, 0), (.11, 1.0, .11)", "p.box((0, .62, 0), (.11, 1.24, .11)"), ("((.96, -1), (.62, 1))", "((1.16, -1), (.84, 1))"),
 ("np.array([1, 1, 1]) * t ** .8 * (1.0", "np.array([1, .95, .84]) * t ** .8 * (1.0"),
])
sub(R+'web/sky/echo/resto_garden.js', [
 ("""// Roofs and parasols: a hole round the line from the lens to you, wider when you stand under the timber roof. Checked like all holes here.
const COVER = `{""", """// What comes between the lens and you opens in a hole round that line: roofs and parasols wide (wider when you stand under the timber
// roof), all else just enough to see you. And what hangs right before the lens goes thin. Never the ground: that lies too low for it.
const hole = (r, under, near) => `{"""),
 ("mix(1.5, 3.4, gOpen);", "mix(${r}, ${under}, gOpen), hn = 1.0 / gl_FragCoord.w;"), ("if (t > 0.0 && t < 1.0) { float d", "{ float d"), ("if (smoothstep(0.72, 1.0, d) < 0.02 + 0.98 * o) discard; } }`;", "if (t > 0.0 && t < 0.94 && smoothstep(0.72, 1.0, d) < 0.02 + 0.98 * o || smoothstep(${near}, hn) < o) discard; } }`;"),
 ("main = patch(soft, 'main', U), cover = patch(soft, 'cover', U, { frag: COVER }), leaves = patch(leaf, 'leaves', U)", "main = patch(soft, 'main', U, { frag: hole('0.62', '0.62', '0.7, 1.9') }), cover = patch(soft, 'cover', U, { frag: hole('1.5', '3.4', '0.7, 1.9') }), leaves = patch(leaf, 'leaves', U, { frag: hole('0.8', '0.8', '1.2, 2.8') })"),
 ("cover.userData.whole = leaves.userData.whole", "main.userData.whole = cover.userData.whole = leaves.userData.whole"),
 ("site.z = x * sin + z * cos; U.gMe", "site.z = x * sin + z * cos; U.gMe"),
])
