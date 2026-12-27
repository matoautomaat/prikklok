"""WOLKENTUIN: third pack of the demon castle: the parts of the course that move. python3 art/sky/demon3.py <out.pack> [--only a,b] [--fast] [--into old.pack]
Same tools, sheet (demon.webp) and runner as art/sky/demon.py. All own work, no downloaded models.
The rule of every piece: what turns, swings or slides is a piece of its own with its turning point in the origin; what you stand on has its top exactly at y 0.
What you may stand on has a light rim; what hurts has an edge that burns."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import demon; globals().update({k: v for k, v in vars(demon).items() if not k.startswith('__')}); PIECES.clear()
HOT = lambda n: uv('coals', [.885 + .01 * (i % 2) for i in range(n)], [.323 + .01 * (i // 2 % 2) for i in range(n)])      # the evenly burning spot of the coals
def ring(p, r, y, a, b, tile='bronze', n=24, tint=1.1): t = np.arange(n // 2 if p.lo else n) * TAU / (n // 2 if p.lo else n); p.sweep([(r * cos(q), y, r * sin(q)) for q in t], [(-a, -b), (a, -b), (a, b), (-a, b)], tile, closed=True, soft=30, tint=tint)
def face(p, tile, P, n, U, tint=1.):
    """one flat many-sided face, seen from the side n"""
    P = np.array(P, float); n = V3(*n); c = np.cross(P[1] - P[0], P[2] - P[0]) @ n; T = [[0, i, i + 1] if c > 0 else [0, i + 1, i] for i in range(1, len(P) - 1)]; p.put(tile, P, [n] * len(P), U, BASE * np.asarray(tint, float) * np.ones((len(P), 3)), T)
def blade(p, inn, outr, t, hot=.10, z=0.):
    """a blade between two lines of points (x, y): thick at the inner one, sharp at the outer one; its last bit burns"""
    for s in (-1, 1):
        for i in range(len(inn) - 1):
            a, b, c, d = [V3(*q, 0) for q in (inn[i], inn[i + 1], outr[i + 1], outr[i])]; m, k = c + (b - c) * hot, d + (a - d) * hot; up = V3(0, 0, s); a, b, m, k, c, d = a + up * t, b + up * t, m + up * t * .28, k + up * t * .28, c, d; n = unit(np.cross(b - a, k - a)); n = n if n[2] * s > 0 else -n; V = V3(0, 0, z)
            face(p, 'iron', [a + V, b + V, m + V, k + V], n, uv('iron', [i * .25, i * .25 + .25, i * .25 + .25, i * .25], [.1, .1, .9, .9]), 1.35); face(p, 'coals', [k + V, m + V, c + V, d + V], n, HOT(4))
# ---- the turning bridge: dk_turn turns round y, dk_turn_base stands still in the lava under it
@piece(ground=None, reach=1.4, dark=.85)
def dk_turn(p): # 9.0 across (x -4.5 .. 4.5), arms 2.2 wide, middle r 1.7; deck at y 0. Longer or shorter: see ARM
    n = 12 if p.lo else 24; p.lathe([(0, 0), (.62, 0, 'bronze', {'flat': 1.6}), (.70, 0, 'plain'), (1.45, 0, 'flag', {'v': 0.}), (1.70, 0, 'trim', {'n': 14}), (1.74, -.10, 'plain'), (1.70, -.34, 'frieze', {'n': 6}), (1.40, -.62, 'plain'), (1.05, -.70, 'bronze'), (0, -.70, 'bronze')], n, 'flag', b=0, soft=25, tint=1.08)
    for s in (-1, 1):
        L = ARM; m = (L + 1.52) / 2; w = L - 1.52
        with p.at(ry=0 if s > 0 else PI):
            p.box((m, -.105, 0), (w, .18, 1.72), 'flag', b=0, faces='Y', tint=1.12); [p.box((m, -.17, z * .97), (w, .34, .28), 'plain', b=.05, faces='xXyYzZ', tint=1.22) for z in (-1, 1)]; p.box((L - .14, -.17, 0), (.28, .34, 2.2), 'plain', b=.05, faces='xXyYzZ', tint=1.22)
            for z in (-1, 1): p.sweep([(1.0, -.95, z * .55), (2.2, -.78, z * .6), (3.4, -.50, z * .66), (L - .1, -.30, z * .7)], [(-.13, -.20), (.13, -.20), (.13, .20), (-.13, .20)], 'iron', up=(0, 0, 1), soft=20, tint=1.15)
            for x in ((2.9,) if p.lo else (2.0, 2.9, 3.8)): p.box((x, -.36, 0), (.2, .22, 1.7), 'oak', b=.03, faces='xXyzZ')
            horn(p, [(L - .1, -.3, 0), (L + .28, -.42, 0), (L + .42, -.18, 0)], .2, .02, 'bone', 7, 5, tint=.95)
            for z in (-1, 1): # posts at the outer corners, so that you see it turn from far
                p.box((L - .16, .24, z * 1.24), (.26, .9, .26), 'plain', b=.05, faces='xXYyzZ', tint=1.1); horn(p, [(L - .16, .66, z * 1.24), (L - .1, .92, z * 1.32), (L - .16, 1.22, z * 1.24)], .13, .012, 'bone', 6, 4)
    ring(p, .66, .015, .05, .03)
ARM = 4.5
@piece(ground=None, reach=2, dark=.75)
def dk_turn_base(p): # foot 6 under the deck (y -6 .. -.7): pillar out of the lava with its bearing; r 2.1 at the foot
    n = 8; drum(p, 2.0, 1.35, -6, -3.2, 0, TAU, n, 'basalt', 1.7); drum(p, 1.35, 1.25, -3.2, -1.9, 0, TAU, n, 'basalt', 1.7); p.lathe([(1.2, -1.75), (1.62, -1.85, 'plain'), (1.62, -2.1, 'plain'), (1.25, -2.4, 'plain')], n, 'plain', b=0, soft=25, tint=1.12); p.lathe([(1.30, -3.05), (1.6, -3.15, 'plain'), (1.62, -3.35, 'plain'), (1.35, -3.6, 'plain')], n, 'plain', b=0, soft=25, tint=1.12)
    p.lathe([(0, -.74), (1.0, -.74, 'coals', {'flat': 2.6}), (1.28, -.78, 'bronze'), (1.36, -.95, 'bronze'), (1.36, -1.15, 'iron'), (1.1, -1.2, 'iron'), (1.1, -1.55, 'bronze'), (1.45, -1.62, 'bronze'), (1.45, -1.8, 'bronze')], 12 if p.lo else 20, 'coals', b=0, soft=25)
    for i in range(6 if p.lo else 12): # rollers of the bearing
        with out(p, i * TAU / (6 if p.lo else 12), 1.24, -1.37): p.box((0, 0, 0), (.24, .34, .24), 'bronze', b=.05, faces='xXZ', tint=1.25)
    for i in range(4):
        with out(p, i * PI / 2 + PI / 4): p.sweep([(0, -3.3, 1.4), (0, -2.5, 1.75), (0, -1.9, 1.5)], [(-.16, -.16), (.16, -.16), (.16, .16), (-.16, .16)], 'plain', up=(1, 0, 0), soft=20, tint=1.05); p.box((0, -5.1, 1.75), (.8, 1.8, .7), 'plain', b=.1, faces='xXYZ', taper=(1.2, 1.2))
# ---- the pendulum: dk_axe swings round z (the pin in the origin), dk_axe_frame stands still over the way
@piece(ground=None, reach=.9, dark=.88)
def dk_axe(p): # pin at y 0, lowest edge at y -5.6, blade 2.5 wide in x, .3 thick in z; it swings in the x-y plane
    with p.at(rx=PI / 2): p.lathe([(0, .32), (.26, .30, 'bronze'), (.34, .2, 'bronze'), (.34, -.2, 'iron'), (.26, -.30, 'bronze'), (0, -.32, 'bronze')], 8 if p.lo else 12, 'bronze', b=0, soft=30, tint=1.15)
    p.sweep([(0, -.1, 0), (0, -4.0, 0)], [(-.12, -.10), (.12, -.10), (.12, .10), (-.12, .10)], 'iron', up=(0, 0, 1), soft=20, tint=1.25); [p.box((0, y, 0), (.36, .22, .32), 'bronze', b=.05, tint=1.15) for y in ((-1.4,) if p.lo else (-.9, -1.9, -2.9))]
    p.box((0, -4.1, 0), (.62, .95, .36), 'iron', b=.08, tint=1.1); pic(p, (0, -4.1, .185), (1, 0, 0), (0, 1, 0), .56, .62, 'panel', tint=C(1.25, 1, .8)); pic(p, (0, -4.1, -.185), (-1, 0, 0), (0, 1, 0), .56, .62, 'panel', tint=C(1.25, 1, .8))
    n = 5 if p.lo else 11; a = np.linspace(-1.12, 1.12, n); blade(p, [(.55 * sin(q) * 1.1, -4.38 - .12 * cos(q)) for q in a], [(1.36 * sin(q), -4.22 - 1.38 * cos(q) + .14 * abs(sin(q)) ** 3) for q in a], .12, .16)
    for s in (-1, 1): horn(p, [(s * .3, -4.0, 0), (s * .75, -3.85, 0), (s * .85, -3.45, 0)], .14, .012, 'iron', 6, 5, tint=1.25)
@piece(ground=None, reach=1.8, dark=.8)
def dk_axe_frame(p): # pin (origin of dk_axe) at y 0; four legs at x -3.1 / 3.1, z -1.0 / 1.0, down to y -7.4. The blade swings free between the pairs, as wide as you like; the way goes along z, free x -2.7 .. 2.7
    for s in (-1, 1):
        for z in (-1, 1):
            p.sweep([(s * 3.25, -7.4, z * 1.15), (s * 3.05, -3, z * 1.05), (s * 2.7, -.2, z)], [(-.26, -.28), (.26, -.28), (.26, .28), (-.26, .28)], 'basalt', up=(0, 0, 1), soft=20, us=.7, tint=1.1); p.box((s * 3.25, -7.0, z * 1.15), (.86, .9, .9), 'plain', b=.1, faces='xXYzZ', tint=1.1); p.box((s * 2.98, -2.9, z * 1.05), (.7, .3, .7), 'plain', b=.07, tint=1.18); horn(p, [(s * 2.8, .1, z), (s * 3.6, .35, z), (s * 3.95, 1.4, z * 1.1)], .28, .03, 'bone', 8, 8, 4, tint=.95)
            p.sweep([(s * 2.75, -1.7, z), (s * 1.7, -.42, z)], [(-.12, -.12), (.12, -.12), (.12, .12), (-.12, .12)], 'plain', up=(0, 0, 1), soft=20, tint=1.05)
        p.box((s * 2.72, .12, 0), (.34, .4, 2.3), 'oak', b=.05)
    for z in (-1, 1):
        p.box((0, .05, z), (6.0, .60, .36), 'oak', b=.05, scale=1.2); [p.box((x, .05, z), (.26, .72, .48), 'iron', b=.04, tint=1.15) for x in (-1.5, 1.5)]; p.box((0, 0, z * 1.16), (.8, .8, .14), 'bronze', b=.05, tint=1.15); pic(p, (0, .02, z * 1.24), (z, 0, 0), (0, 1, 0), .66, .66, 'panel', tint=C(1.25, 1, .8))
        with p.at(0, 0, z * .62, rx=PI / 2): p.lathe([(0, .3), (.15, .3, 'iron'), (.15, -.3, 'iron'), (0, -.3)], 8, 'iron', b=0, soft=60, tint=1.2)
# ---- the spiked roller: turns round x
def thorn(p, A, d, r, l, hot=.34):
    """a point with straight sides from A along d; its last bit burns"""
    n = 4 if p.lo else 6; d = V3(*d); u = unit(np.cross(d, V3(1, .2, .1))); w = np.cross(d, u); c = [u * cos(t) + w * sin(t) for t in np.arange(n + 1) * TAU / n]; q = r * hot
    for i in range(n):
        a, b = c[i], c[i + 1]; m = unit(a + b + d * .4); face(p, 'iron', [A + a * r, A + b * r, A + d * l * (1 - hot) + b * q, A + d * l * (1 - hot) + a * q], m, uv('iron', [i * .15, i * .15 + .15, i * .15 + .1, i * .15 + .05], [.1, .1, .9, .9]), 1.35); face(p, 'coals', [A + d * l * (1 - hot) + a * q * 1.25, A + d * l * (1 - hot) + b * q * 1.25, A + d * l], m, HOT(3))
@piece(ground=None, reach=.8, dark=.85)
def dk_roller(p): # 4.0 long in x, drum r .6, points to r 1.0
    m = 8 if p.lo else 10
    for i in range(m): # staves
        with p.at(rx=i * TAU / m): p.box((0, 0, .5), (3.8, .39 if p.lo else .325, .16), 'oak', b=0 if p.lo else .03, faces='Z' if p.lo else 'yYZ', grain=0, tint=1.05 + .12 * (i % 3), scale=1.1)
    with p.at(rz=PI / 2):
        for y, h in ((-1.82, .2), (0, .16), (1.82, .2)): p.lathe([(.3, y + h), (.60, y + h, 'iron'), (.66, y + h * .7, 'iron'), (.66, y - h * .7, 'iron'), (.60, y - h, 'iron'), (.3, y - h, 'iron')], 10 if p.lo else 16, 'iron', b=0, soft=30, tint=1.15)
        for s in (-1, 1): p.lathe([(0, s * 1.98), (.45, s * 1.98, 'iron', {'flat': 1.2})][::s], 10, 'iron', b=0, tint=1.1)
    for i, x in enumerate((-1.45, -.75, .75, 1.45) if p.lo else (-1.82, -1.25, -.62, 0, .62, 1.25, 1.82)):
        for j in range(5 if p.lo else 6): t = (j + .5 * (i % 2)) * TAU / (5 if p.lo else 6); d = V3(0, cos(t), sin(t)); thorn(p, V3(x, 0, 0) + d * .52, d, .13, .48)
@piece(ground=None, reach=.9, dark=.85)
def dk_roller_end(p): # bearing block for one end; the axle in the origin, the roller lies to +x; foot at y -1.1. The other end: turned half round
    p.box((-.22, -.55, 0), (.4, 1.1, 1.3), 'plain', b=.08, taper=(1, .62), tint=1.12); 
    with p.at(-.22, 0, 0, rz=PI / 2): p.lathe([(0, .3), (.3, .28, 'bronze'), (.44, .22, 'bronze'), (.46, -.24, 'bronze'), (.2, -.28, 'iron'), (.2, -.5, 'iron')], 10, 'bronze', b=0, soft=30, tint=1.15)
    horn(p, [(-.22, .38, 0), (-.3, .7, 0), (-.18, 1.05, 0)], .16, .012, 'bone', 7, 5)
# ---- the slab on chains; swing or let it sink as one: slab and chains have the same origin
@piece(ground=None, reach=1, dark=.88)
def dk_slab(p): # 3.0 x 3.0, .5 thick, top at y 0
    p.box((0, -.09, 0), (2.5, .18, 2.5), 'flag', b=0, faces='Y'); [p.box(c, d, 'plain', b=.05, faces='xXyYzZ', tint=1.22) for c, d in (((0, -.18, 1.37), (3.0, .36, .26)), ((0, -.18, -1.37), (3.0, .36, .26)), ((1.37, -.18, 0), (.26, .36, 2.48)), ((-1.37, -.18, 0), (.26, .36, 2.48)))]
    p.box((0, -.40, 0), (2.5, .24, 2.5), 'plain', b=.08, faces='xXyzZ', taper=(1, 1), tint=.9); [p.box((x, -.44, 0), (.24, .2, 2.9), 'iron', b=.04, tint=1.15) for x in (-.85, .85)]
    for a in (-1, 1):
        for b in (-1, 1): p.box((a * 1.36, -.16, b * 1.36), (.42, .46, .42), 'iron', b=.06, tint=1.2); p.box((a * 1.36, .10, b * 1.36), (.14, .16, .14), 'bronze', b=.03, tint=1.2)
@piece(ground=None, reach=.5, dark=.9)
def dk_slab_chains(p): # four chains from the corners of dk_slab to one hook at y 7.0, and 2.2 of chain above it
    for a in (-1, 1):
        for b in (-1, 1): links(p, (a * 1.36, .14, b * 1.36), (a * .12, 6.8, b * .12), .74, .14)
    p.lathe([(0, 7.15), (.22, 7.1, 'bronze'), (.3, 6.9, 'bronze'), (.22, 6.65, 'bronze'), (0, 6.6, 'bronze')], 8, 'bronze', b=0, soft=40, tint=1.15); links(p, (0, 7.1, 0), (0, 9.2, 0), .74, .19)
def links(p, a, b, l, r):
    """a chain of real links; the light one is a flat band with the same width"""
    a, b = V3(*a), V3(*b); d = unit(b - a); L = np.linalg.norm(b - a); n = max(2, round(L / (l * .74))); u = unit(np.cross(d, V3(.3, .1, 1))); w = np.cross(d, u); t = r * .30
    if p.lo: p.sweep([a, b], [(-r * .5, 0), (0, -r * .5), (r * .5, 0), (0, r * .5)], 'iron', up=u, cap=False, tint=1.05); return
    for i in range(n): c = a + (b - a) * (i + .5) / n; x = u if i % 2 else w; m = L / n * .66; p.sweep([c + d * m * cy + x * r * cx for cx, cy in ((1, -.55), (1, .55), (.5, .95), (-.5, .95), (-1, .55), (-1, -.55), (-.5, -.95), (.5, -.95))], [(-t, -t), (t, -t), (t, t), (-t, t)] if t > .04 else [(-t, -t), (t, -t), (0, t)], 'iron', up=np.cross(d, x), closed=True, soft=50, tint=1.2)
# ---- the lift: dk_lift goes up and down along dk_lift_rail
@piece(ground=None, reach=1.1, dark=.88)
def dk_lift(p): # round, r 1.6, top at y 0; the arm at -z holds the rail
    n = 12 if p.lo else 20; p.lathe([(0, 0), (.5, 0, 'panel', {'flat': 1.05}), (.56, 0, 'bronze'), (1.34, 0, 'flag', {'v': 0.}), (1.60, 0, 'trim', {'n': 12}), (1.64, -.1, 'plain'), (1.60, -.30, 'bronze'), (1.3, -.42, 'iron'), (.7, -.8, 'iron'), (.3, -1.15, 'bronze'), (0, -1.3, 'bronze')], n, 'flag', b=0, soft=25, tint=1.12)
    for i in range(6): 
        with out(p, i * TAU / 6 + .26, 0): horn(p, [(0, -.3, 1.52), (0, -.75, 1.45), (0, -1.05, 1.1)], .15, .015, 'bone', 6, 5, tint=.95)
    p.box((0, -.32, -1.75), (.9, .5, .7), 'iron', b=.07, tint=1.15); [p.box((s * .42, -.2, -2.1), (.2, .9, .62), 'bronze', b=.05, tint=1.15) for s in (-1, 1)]
@piece(ground=None, reach=1, dark=.8)
def dk_lift_rail(p): # 4 m of rail, y 0 .. 4, put them on top of each other; its middle at z -2.15 from the lift's middle, so same x and z as the lift
    p.box((0, 2, -2.62), (1.5, 4, .5), 'basalt', b=0, faces='xXzZ', scale=1.5); p.box((0, 2, -2.2), (.5, 4, .42), 'iron', b=0, faces='xXZ', tint=1.1)
    for i in range(4 if p.lo else 8): p.box((0, .25 + i * (1 if p.lo else .5), -1.99), (.42, .2, .16), 'bronze', b=.03, faces='xXyYZ', tint=1.25)      # teeth
    for s in (-1, 1): p.box((s * .82, 2, -2.6), (.26, 4, .66), 'plain', b=0, faces='xXzZ', tint=1.12)
    p.box((0, .18, -2.6), (2.0, .36, .86), 'plain', b=.06, tint=1.15)
demon.GLOWS.update(dk_turn_base=(-6, 1.8), dk_axe_frame=(-7.4, 1.6))
if __name__ == '__main__': make(sys.argv[1:])
