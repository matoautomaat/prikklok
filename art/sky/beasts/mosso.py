"""ECHO ISLES - Mosso, the moss bear with mushrooms on his back, and Mosberg, who carries a hill with an old pine.
How this works: the top of kit.py; what is put on: _shape.py."""
from _shape import fix, of, high, kit, np, unit
def young(s):
    s.tone([.84, .86, .86])
    for x, z, h, r in ((.035, .02, .135, .078), (-.07, -.03, .095, .056), (.11, -.075, .07, .042)): p, n = s.top(x, z); s.mushroom(p-n*.012, h, r, n*.5+np.array([x, .8, 0]))
    for x, z, r in ((-.05, .10, .034), (.10, .09, .03), (-.15, -.10, .032), (.02, -.17, .034), (.17, -.19, .028), (-.09, -.26, .03)): p, n = s.top(x, z); s.daisy(p+n*.004, r, n)
def grown(s):
    s.tone([.86, .84, .90])
    R = np.random.default_rng(4)
    for x, z, y, a, b, h in ((0, -.07, .015, .21, .25, .05), (.02, -.03, .075, .165, .19, .042), (-.01, .0, .125, .115, .13, .034)):        # a hill of flat stones, moss on top
        p, n = s.top(0, z, .05); p = np.array([x, .565+y, z]); m = 9 if a > .2 else 8 if a > .15 else 6
        for i in range(m): f = (i+R.random()*.35)/m*2*np.pi; q = p+np.array([np.cos(f)*a*.86, -.012+R.random()*.012, np.sin(f)*b*.86]); s.blob(q, [a*(.36+.1*R.random()), h*(.75+.3*R.random()), a*(.34+.1*R.random())], 'stone', 7, 4, .25, i+m)
        s.blob(p+[0, h*.42, 0], [a*1.02, h*.72, b*1.02], 'moss', 11, 4, .16, m)
    s.tube([(.0, .69, -.01), (.03, .76, .0), (.0, .82, .035), (-.055, .87, .03), (-.05, .94, -.02), (.01, .99, -.03)], [.034, .027, .024, .02, .016, .01], 'bark'); s.tube([(.0, .81, .03), (.05, .845, .06), (.10, .865, .07)], [.016, .012, .008], 'bark', 5); s.tube([(-.05, .87, .03), (-.11, .885, .0), (-.15, .90, -.02)], [.014, .011, .007], 'bark', 5)
    for x, y, z, a, h, i in ((.0, 1.02, -.03, .125, .055, 1), (.115, .895, .07, .10, .045, 2), (-.165, .925, -.02, .095, .043, 3), (-.05, .955, .06, .08, .036, 4), (.07, .965, -.09, .075, .034, 5)): s.blob([x, y, z], [a, h, a*.86], 'pine', 9, 4, .38, i)
    for x, y, z, h, r in ((.12, .665, -.16, .12, .062), (.055, .67, -.215, .085, .045), (-.14, .655, -.10, .08, .044)): s.mushroom([x, y-.02, z], h, r, [x*1.2, 1, z*.6])
    for x, z, y in ((.11, .07, .665), (-.12, .09, .655), (-.06, -.24, .635), (.16, -.02, .66), (-.17, -.17, .625)): s.daisy([x, y, z], .03, [x*1.5, 1, z])
fix['mosso_a'] = young; fix['mosso_b'] = grown
add = ('cap', 'stem', 'dot'); tree = ('pine', 'bark'); hill = ('stone', 'moss', 'petal', 'heart')
kit.make('mosso',
  a=dict(tall=.86*high('mosso_a'), mid=-.05, eye=(.105, .42, .39), eyew=(.034, .030), stiff={'x_cap': of('mosso_a', *add)}, fat={'ear_l': .5, 'ear_r': .5, 'head': 1.4}, bones='''
    hips  -      0 .35 -.28
    spine hips   0 .38 -.10
    chest spine  0 .36 .09
    x_cap spine  0 .62 -.02    > 0 .76 -.02
    neck  chest  0 .38 .21
    head  neck   0 .40 .30     > 0 .38 .46
    ear_l  head  .15 .54 .24   > .17 .62 .24
    tail1 hips   0 .40 -.42    > 0 .20 -.48
    fl1 chest .18 .30 .13
    fl2 fl1   .19 .16 .12
    fl3 fl2   .185 .05 .14     > .185 .02 .23
    hl1 hips  .18 .31 -.25
    hl2 hl1   .20 .17 -.26
    hl3 hl2   .19 .05 -.30     > .19 .02 -.17'''),
  b=dict(tall=1.36*high('mosso_b'), mid=-.05, eye=(.10, .41, .385), eyew=(.034, .026), stiff={'x_tree': of('mosso_b', *tree), 'x_cap': of('mosso_b', *add), 'spine': of('mosso_b', *hill)}, fat={'spine': 1.2, 'ear_l': .5, 'ear_r': .5, 'head': 1.4}, bones='''
    hips  -      0 .34 -.28
    spine hips   0 .38 -.08
    chest spine  0 .36 .12
    x_tree spine 0 .69 -.01    > 0 1.0 0
    x_cap spine  .03 .64 -.16  > .03 .78 -.18
    neck  chest  0 .37 .22
    head  neck   0 .38 .31     > 0 .36 .46
    ear_l  head  .16 .53 .29   > .19 .59 .30
    tail1 hips   0 .36 -.42    > 0 .24 -.47
    fl1 chest .20 .29 .16
    fl2 fl1   .215 .16 .18
    fl3 fl2   .215 .05 .19     > .21 .02 .30
    hl1 hips  .19 .29 -.25
    hl2 hl1   .215 .16 -.27
    hl3 hl2   .21 .05 -.30     > .21 .02 -.16'''))
