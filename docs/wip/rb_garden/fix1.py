import re
def sub(p, L):
    s=open(p).read()
    for a,b in L:
        assert a in s, (p, a[:70]); s=s.replace(a,b)
    open(p,'w').write(s)
sub('art/sky/resto_garden_tex.py', [
 ("(u - s * .40) * .86 + s * (v + .02) * .5; b = (v + .02) * .86 - s * (u - s * .40) * .5", "(u - s * .40) * .86 - s * (v + .02) * .5; b = (v + .02) * .86 + s * (u - s * .40) * .5"),
 ("('#e4e1d9', '#f0ede6', '#fbf9f4'), 70, 1.0", "('#efece5', '#f4f1eb', '#fbf9f4'), 70, 1.0"), ("-k[0] * 5 - k[1] * 3, -.12, .08", "-k[0] * 1.6 - k[1] * 1, -.05, .04"),
 ("tone(r, .22 + .62 * t))", "tone(r, .42 + .5 * t, ('#2c5a2a', '#4a8234', '#74a840', '#a2c958', '#cfe486')))"),
 ("('#3d2c22', '#573f2e', '#70533b', '#8b6a4a'), 26, 1.0", "('#3f3026', '#4e3b2d', '#5f4935', '#765c43'), 14, 1.0"),
 ("quality=80, method=6, exact=True, alpha_quality=80", "quality=68, method=6, exact=False, alpha_quality=50")])
sub('art/sky/resto_garden.py', [
 ("wall = '#c98f58'", "wall = '#fff0d8'"), ("OAK, DARK, GOLD, PALE, INK, GREY, STEEL = '#cfc6b8', '#74432f'", "OAK, DARK, GOLD, PALE, INK, GREY, STEEL = '#d6cfc4', '#80604f'"), ("'#8a5a42'", "'#97715b'"), ("'#b98350', n=(3, 5)", "'#e0b98c', n=(3, 5)"), ("'#8a5334', n=(5, 4)", "'#a8795a', n=(5, 4)"),
 ("p.boards((back - .02, z0 + .02), (x0 + .3, z0 + .02)", "p.boards((back + .06, z0 + .02), (x0 + .3, z0 + .02)"), ("p.boards((x0 + .3, z1 - .06), (back, z1 - .06)", "p.boards((x0 + .3, z1 - .06), (back + .06, z1 - .06)"),
 ("beam(p, (x, top - .13, z0 + .05), (x, top - .13, z1), .11, .18", "beam(p, (x, top - .19, z0 + .05), (x, top - .19, z1), .11, .18"),
 ("p.ball(c - [0, .02, 0], (r, r * 1.2, r), 6, 4, col=warm, glow=1.)", "p.ball(c - [0, .02, 0], (r, r * 1.2, r), 6, 3, col=warm, glow=1.)"), ("p.lathe([[.014, .045], [.016, .015]], 5, col='#222225', at=c)", "p.lathe([[.014, .045], [.016, .015]], 4, col='#222225', at=c)"),
 ("h, step=.75, sprigs=1.4)", "h, step=1.05, sprigs=1.6)"),
 ("st = REG[tile][5]; z = z0\n", "st = REG[tile][5]; z = z0; o = 0\n"), ("e = min(z1, z + st); n = max(1", "e = min(z1, z + st); o = R.uniform(0, 6) if tile == 'soil' else 0; n = max(1"), ("tile, (a, b), (0, e - z), col)", "tile, (a + o, b + o), (0, e - z), col)"),
 ("""    with p.at(x, 0, z, ry=yaw):
        for s in (-1, 1):
            p.tube([(s * .27, 0, -1.55)""", """    with p.at(x, 0, z, ry=yaw), p.at(0, 0, .62):                               # 0 = the edge where you sit down
        for s in (-1, 1):
            p.tube([(s * .27, 0, -1.55)"""),
 (".26 * t ** .7 * (1 - .25 * t)", ".44 * t ** .7 * (1 - .25 * t)"), ("(s * .2, .22, 1.75)", "(s * .2, .36, 1.75)"),
 ("""    x, z, yaw = g['basket']['at']
    with p.at(x, 0, z, ry=yaw):""", """    x, z, yaw = g['basket']['at']
    with p.at(x, g['basket']['ring'] - 2.66, z, ry=yaw), p.at(0, 0, g['basket']['out'] - .24):"""), ("p.box((0, .06, -.35), (.8, .12, .6)", "p.box((0, .12, -.35), (.8, .12, .6)"),
 ("b0[3] - .3, 74, ['hosta', 'tuft', 'bloom', 'palm', 'twig', 'bloom'])", "b0[3] - .3, 150, ['hosta', 'tuft', 'bloom', 'palm', 'twig', 'bloom', 'hosta'], size=1.15)"), ("20.6, 60, ['hosta'", "20.6, 90, ['hosta'"),
 ("        if i == 0: m = -19.; ", "        if c - a > 40: m = -19.; "),
])
sub('web/sky/places/resto_yard.js', [
 ("[1.5, 10.2, 14, 11.2, 1.5, 'green']]", "[1.5, 10.2, 3.8, 11.2, 1.5, 'green'], [7, 10.2, 14, 11.2, 1.5, 'green']]"),
 ("slide: { at: [-37.6, 7.2, 0.6], h: 1.5 }", "slide: { at: [-37.6, 7.2, 0.6], h: 1.5, run: 2.7, back: 0.95 }"), ("basket: { at: [-43.2, 11.5, 1.571] }", "basket: { at: [-43.4, 11.5, 1.571], ring: 2.6, out: 0.6 }"),
 ("slide: you come down to where its yaw looks", "slide: at = the edge where you sit down, its yaw looks to where you come down, run = how far. basket: at = the foot of the pole"),
 ("letters: [0.1, 3.5, 4.4], tower: [8.8, 11.9, -1.571]", "letters: [-0.3, 3.62, 1.3], tower: [8.8, 11.9, 3.1416]")])
sub('web/sky/echo/resto_garden.js', [
 ("up = place(x, z, yaw, 0, -0.85), mid = place(x, z, yaw, 0, 0.6), out_ = place(x, z, yaw, 0, 1.75)", "up = place(x, z, yaw, 0, -0.23), mid = place(x, z, yaw, 0, 1.2), out_ = place(x, z, yaw, 0, 2.37)"),
 ("p = place(x, z, yaw, 0, -0.3); out.push(cyl(p[0], p[1], 0.3, 2.7))", "p = place(x, z, yaw, 0, 0.03); out.push(cyl(p[0], p[1], 0.3, 2.7))"),
 ("  const api = {\n", "  const fish = { fish: [], feed: (...a) => koi?.feed(...a), shy: (...a) => koi?.shy(...a) };\n  const api = {\n"), ("    koi: { fish: [], feed: (...a) => koi?.feed(...a), shy: (...a) => koi?.shy(...a) },", "    koi: fish, fish,"),
 ("vec3(0.030, 0.105, 0.085), vec3(0.075, 0.20, 0.15)", "vec3(0.016, 0.070, 0.050), vec3(0.045, 0.135, 0.085)"), ("clamp(fr * 0.62 + 0.05, 0.0, 0.7)", "clamp(fr * 0.6 + 0.02, 0.0, 0.62)"), ("vec3(0.05, 0.10, 0.07) * skSunCol", "vec3(0.03, 0.07, 0.045) * skSunCol"), ("mix(0.72, 0.95,", "mix(0.46, 0.92,"),
])
