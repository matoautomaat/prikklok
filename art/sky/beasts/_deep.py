"""ECHO ISLES - what the giants need beside _raw.py: a sharper picture (they fill the screen), more bones, and a few shapes that come back:
claws and teeth, curls of smoke, and crust that broke, with something under it that gives light."""
import inspect, numpy as np
from scipy.spatial import cKDTree
import kit
from _raw import known, make, noise, part, path, raw, smooth, unit  # noqa: F401 (for the giants)
s = inspect.getsource(kit.form)
for a, b in (('<= 26', '<= 60'), ('lift, quality=quality)', 'lift, size=1024, quality=quality)'), ('[g]*512).astype(int), 0, 511)', '[g]*im.size[0]).astype(int), 0, im.size[0]-1)')): assert a in s, a; s = s.replace(a, b)
exec(s, kit.__dict__)                                                     # the same form(), with room for somebody so big

class Crust:
    """Plates like cooled lava: cells round loose points; edge(p) = how far from the crack between two (0 in it), deep(p) 0..1 = only here."""
    def __init__(s, seed, n, lo, hi, where, wave=.05): R = np.random.default_rng(seed); s.t = cKDTree(np.array(lo)+R.random((n, 3))*(np.array(hi)-lo)); s.where = where; s.wave = wave
    def edge(s, p): q = p+s.wave*np.stack([noise(p+i*3.1, 7)-.5 for i in range(3)], 1); d, _ = s.t.query(q, k=2); return d[:, 1]-d[:, 0]
    def paint(s, b, w, hot, mid, rim, on='flesh'):
        """rim: scorched beside it, mid: red hot, hot: the middle"""
        for k, c in ((3.2, rim), (1.15, mid), (.45, hot)): b.patch(lambda p, n, q, k=k: (1-smooth(s.edge(p), w*k*.5, w*k))*smooth(s.some(p), .40, .62), c, on=on, much=.95)
    def some(s, p): return s.where(p)*(noise(p+7, 4.2)*1.25+.05)            # not everywhere: some cracks are cold
    def glow(s, p, w): return np.exp(-(s.edge(p)/w)**2)*smooth(s.some(p), .34, .6)
def spiral(at, r, a0, turns, side, up, n=9, tight=.12):
    """Points of a curl round `at`: begins at angle a0 (degrees) at radius r and winds inwards."""
    t = np.linspace(0, 1, n); a = np.radians(a0)+t*turns*2*np.pi; k = r*(1-(1-tight)*t); return [np.array(at)+np.array(side)*np.cos(x)*y+np.array(up)*np.sin(x)*y for x, y in zip(a, k)]
def mirror(f):
    for m in (1, -1): f(lambda *p, m=m: (p[0]*m, *p[1:]), m)
class At:
    """Writes to a Beast with everything k times as large round `o`, and moved: a head that has to grow."""
    def __init__(s, b, o, k, by=(0, 0, 0)): s.b, s.o, s.k, s.by = b, np.array(o, float), k, np.array(by, float)
    def p(s, a): return (np.array(a, float)-s.o)*s.k+s.o+s.by
    def ball(s, at, r, skin='', melt=.05, **o): s.b.ball(s.p(at), np.array(r)*s.k, skin, melt*s.k, **o)
    def limb(s, pts, rad, skin='', melt=.04, **o): s.b.limb([s.p(q) for q in pts], [r*s.k for r in rad], skin, melt*s.k, **o)
    def eye(s, at, r, look, **o): s.b.eye(s.p(at), r*s.k, look, **o)
    def tube(s, name, pts, rad, skin, *a, hollow=0, **o): s.b.tube(name, [s.p(q) for q in pts], [r*s.k for r in rad], skin, *a, hollow=hollow*s.k, **o)
    def lathe(s, name, prof, skin, at, up, **o): s.b.lathe(name, [(r*s.k, h*s.k) for r, h in prof], skin, s.p(at), up, **o)
