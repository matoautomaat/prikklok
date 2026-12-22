def sub(p, L):
    s=open(p).read()
    for a,b in L:
        assert a in s, (p, a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
R='/home/user/prikklok/'
sub(R+'art/sky/resto_garden.py', [
 ("p.boards((back, z1), (back, z0), .0, top - .1", "p.boards((back, z0), (back, z1), .0, top - .1"), ("p.boards((back + .06, z0 + .02), (x0 + .3, z0 + .02)", "p.boards((x0 + .3, z0 + .02), (back + .06, z0 + .02)"), ("p.boards((x0 + .3, z1 - .06), (back + .06, z1 - .06)", "p.boards((back + .06, z1 - .06), (x0 + .3, z1 - .06)"),
 ("p.boards((x1, z0), (x1, z1), 0, top - .15", "p.boards((x1, z1), (x1, z0), 0, top - .15"), ("p.boards((x0 + .02, z0 - .02), (x1, z0 - .02)", "p.boards((x1, z0 - .02), (x0 + .02, z0 - .02)"),
 ("its face to the left when you walk from a to b seen from above", "you see it with a at your left hand: from north to south it looks west"),
 ("c.quad((x0 - .1, top - .05, z1), (back, top - .13, z1), (back, top - .13, z0 - .1), (x0 - .1, top - .05, z0 - .1)", "c.quad((x0 - .44, top - .03, z1), (back + .1, top - .12, z1), (back + .1, top - .12, z0 - .1), (x0 - .44, top - .03, z0 - .1)"),
 ("c.quad((x0, top - .03, z1), (x1, top - .03, z1), (x1, top - .03, z0), (x0, top - .03, z0)", "c.quad((x0 - .34, top - .02, z1), (x1, top - .08, z1), (x1, top - .08, z0), (x0 - .34, top - .02, z0)"),
 ("base=.4, glow=.5) for t", "base=.4, glow=.3) for t"),
])
