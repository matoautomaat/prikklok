def sub(p, L):
    s=open(p).read()
    for a,b in L:
        assert a in s, (p, a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
R='/home/user/prikklok/'
sub(R+'web/sky/echo/resto_garden.js', [
 ("import { KINDS, SEAT_H } from", "import { KINDS } from"), ("table: 'sofa' + (n + 1), room: 'garden', sofa: true", "table: null, room: 'garden', soft: true"), ("if (!s.sofa)", "if (!s.soft)"),
 ("//   g.koi.feed(x, z)        they come to that place for a while; g.koi.fish = [{ x, z, yaw }]; g.koi.shy(x, z): they dart away from it", "//   g.koi (also g.fish)     .feed(x, z): they come to that place for a while; .shy(x, z): they dart away from it; .fish = [{ x, z, yaw }]"),
 ("SEATS of resto_plan.js: the terrace chairs and the sofas", "SEATS of resto_plan.js: the terrace chairs and (soft: true, no table) the sofas"),
])
sub(R+'art/sky/resto_garden.py', [
 ("def bed(p, lf, x0, z0, x1, z1, n, kinds, floor=True, size=1.):", "def bed(p, lf, x0, z0, x1, z1, n, kinds, floor=True, size=1., free=()):"),
 ("s = R.uniform(.8, 1.25) * size; lf.card(", "s = R.uniform(.8, 1.25) * size; any(a - .4 < x < c + .4 and b - .4 < z < d + .4 for a, b, c, d in free) or lf.card("),
 ("['hosta', 'tuft', 'twig', 'twig', 'bloom', 'palm'])", "['hosta', 'tuft', 'twig', 'twig', 'bloom', 'palm'], free=[(3.8, 10.2, 7, 12), (7.5, 11.4, 10.1, 12.2)])"),
 ('"""earth with plants in it, the tall ones in the middle"""', '"""earth with plants in it; free: places where something else stands"""'),
])
