"""ECHO ISLES - small repairs of a raw shape before kit.py makes a creature of it: a tail that hangs through the ground gets another
curve, legs reach the ground, a piece melts into the skin round it, and little things are put on (candle flames, mushrooms, a pine).
Use: `fix['vonkel_a'] = function(shape)` changes shape.V / F / U and the picture; everything else is worked out again.
`P _shape.py <id>` = the grid picture of kit.py, but of the repaired shapes (imports <id>.py without making it)."""
import os, sys, numpy as np, kit
from PIL import Image, ImageDraw
from scipy import sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
fix = {}; unit = kit.unit; Raw = kit.RawShape = getattr(kit, 'RawShape', kit.Shape)
smooth = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
STRIP = 0.06                                                              # the lowest piece of the picture: plain colours for what is put on
SWATCH = {'flame': ['#FFF6C8', '#FFD45A', '#FF9A2E', '#F2601E'], 'wax': ['#E9D3A0', '#FFF3D6'], 'wick': ['#4A2A1E', '#4A2A1E'], 'cap': ['#B8321F', '#E8503A'], 'dot': ['#FFF6E8', '#FFF6E8'], 'stem': ['#D9CDB0', '#F7EEDB'],
          'bark': ['#4A3020', '#7A5236'], 'pine': ['#2A5A30', '#6FA548'], 'stone': ['#857F6C', '#B9B39C'], 'moss': ['#4F8A2E', '#9CCB4C'], 'petal': ['#F2EBDD', '#FFFFFF'], 'heart': ['#E8A92E', '#FFD04A'], 'gold': ['#A8691E', '#F2C25A']}
CELL = {k: i for i, k in enumerate(SWATCH)}; rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)

PUT = {}                                                                  # where the pieces of each colour ended up: PUT[name][colour]
def of(name, *kinds, k=1.0):
    """For `glow`, `shine`, `stiff`: 1 on what was put on in these colours."""
    return lambda p, c: (cKDTree(np.concatenate([PUT[name][x] for x in kinds])).query(p)[0] < 1e-4)*k
class Shape(Raw):
    def __init__(self, name, turn=0, tip=0):
        super().__init__(name, turn, tip); self.name = name; self.put = {}
        if name in fix: self.strip(); fix[name](self); self.again()
    def again(self):
        """After places or triangles changed: feet on the ground, same places joined, directions, colours, neighbours."""
        V = self.V; V[:, 1] -= V[:, 1].min(); self.h = V[:, 1].max(); self.pix = np.asarray(self.img, float)/255
        _, at, self.W = np.unique(np.round(V*8192).astype(int), axis=0, return_index=True, return_inverse=True); self.W = self.W.ravel(); self.P = V[at]; self.FW = self.W[self.F]
        ok = (self.FW[:, 0] != self.FW[:, 1]) & (self.FW[:, 1] != self.FW[:, 2]) & (self.FW[:, 0] != self.FW[:, 2]); self.F = self.F[ok]; self.FW = self.FW[ok]; a, b, c = (self.P[self.FW[:, i]] for i in range(3)); N = np.zeros_like(self.P); cr = np.cross(b-a, c-a)
        for i in range(3): np.add.at(N, self.FW[:, i], cr)
        self.N = unit(N); self.C = self.colour(self.U); self.near = self.net(); PUT[self.name] = {k: V[np.concatenate(i)] for k, i in self.put.items()}
    def net(self):
        n = len(self.P); E = np.r_[self.FW[:, [0, 1]], self.FW[:, [1, 2]], self.FW[:, [2, 0]]]; A = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    def strip(self):
        s = self.img.width; o = Image.new('RGB', (s, s)); t = int(round(s*(1-STRIP))); o.paste(self.img.resize((s, t), Image.LANCZOS), (0, 0)); a = np.asarray(o).copy(); w = s/16; self.U = self.U*[1, t/s]
        for k, i in CELL.items(): c = np.array([rgb(x) for x in SWATCH[k]]); y = np.linspace(0, len(c)-1, s-t); a[t:, int(i*w):int((i+1)*w)] = np.stack([np.interp(y, range(len(c)), c[:, j]) for j in range(3)], -1)[:, None]
        self.img = Image.fromarray(a.astype('u1')); self.pix = np.asarray(self.img, float)/255
    def crumbs(self, least):
        """Loose crumbs with fewer than `least` points go."""
        n, lab = sp.csgraph.connected_components(self.net() != 0, False); big = np.bincount(lab)[lab] >= least; F = self.F[big[self.FW[:, 0]]]; keep = np.unique(F); new = np.zeros(len(self.V), int); new[keep] = np.arange(len(keep)); self.V, self.U, self.F = self.V[keep], self.U[keep], new[F]
    def add(self, V, F, k, t):
        """A piece with one colour of the strip; t 0..1 = where in its shades."""
        n = len(self.V); self.put.setdefault(k, []).append(np.arange(n, n+len(V))); u = np.c_[np.full(len(V), (CELL[k]+0.5)/16), 1-STRIP+STRIP*(0.06+0.88*np.clip(t, 0, 1))]; self.V = np.r_[self.V, V]; self.U = np.r_[self.U, u]; self.F = np.r_[self.F, np.asarray(F)+n]
    def lathe(self, at, up, profile, k, n=10, bend=(0, 0, 0), shade=None):
        """Turned round an axis: profile = [(radius, height), ...]; `bend` moves it aside, more to the top."""
        up = unit(np.array(up, float)); s = unit(np.cross(up, [0.31, 0.12, 0.94])); q = np.cross(up, s); V, F, T = [], [], []; top = max(h for _, h in profile) or 1
        for r, h in profile:
            for i in range(n): a = i/n*2*np.pi; V.append(np.array(at)+up*h+(s*np.cos(a)+q*np.sin(a))*r+np.array(bend)*(h/top)**2); T.append(h/top if shade is None else shade)
        for j in range(len(profile)-1):
            for i in range(n): a, b = j*n+i, j*n+(i+1) % n; F += [[a, b, a+n], [b, b+n, a+n]]
        V = np.array(V); F = np.array(F); self.add(V, self.out(V, F, np.array(at)+up*top/2), k, np.array(T))
    def out(self, V, F, mid): c = V[F].mean(1); m = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); return F[:, ::-1] if ((c-mid)*m).sum() < 0 else F
    def blob(self, at, size, k, n=10, m=6, rough=0, seed=1, up=(0, 1, 0)):
        """A ball or pad, a little rough; light on top."""
        R = np.random.default_rng(seed); up = unit(np.array(up, float)); s = unit(np.cross(up, [0.02, 0.1, 1])); q = np.cross(s, up); V, F = [], []
        for j in range(m+1):
            f = j/m*np.pi; k2 = 1+rough*(R.random(n)-0.5)*(0 < j < m)
            for i in range(n): a = (i+j*0.5)/n*2*np.pi; V.append([np.sin(f)*np.cos(a)*k2[i], -np.cos(f)*(1+0.3*(k2[i]-1)), np.sin(f)*np.sin(a)*k2[i]])
        for j in range(m):
            for i in range(n): a, b = j*n+i, j*n+(i+1) % n; F += [[a, b, a+n], [b, b+n, a+n]]
        L = np.array(V); V = np.array(at)+(L*size) @ np.array([s, up, q]); F = np.array(F); self.add(V, self.out(V, F, np.array(at)), k, 0.5+0.5*L[:, 1])
    def flame(self, at, up, h, bend=(0, 0, 0)):
        self.lathe(at, up, [(h*x, h*y) for x, y in ((0, 0), (.14, .05), (.22, .18), (.235, .32), (.19, .5), (.115, .68), (.05, .85), (0, 1))], 'flame', 8, np.array(bend)*h)
    def candle(self, at, up, r, h, fl, bend=(0, 0, 0)):
        """A stub of wax with a flame on it."""
        up = unit(np.array(up, float)); self.lathe(at, up, [(r*1.5, -h*.5), (r*1.25, 0), (r, h*.55), (r*1.08, h*.9), (r*.7, h), (0, h*.97)], 'wax', 8); self.flame(np.array(at)+up*h*1.02, up*0.5+np.array([0, .5, 0]), fl, bend)
    def mushroom(self, at, h, r, up=(0, 1, 0), n=11):
        up = unit(np.array(up, float)); self.lathe(at, up, [(r*.42, -h*.3), (r*.34, h*.2), (r*.26, h*.72)], 'stem', 7); a = np.array(at)+up*h*.6
        self.lathe(a, up, [(0, r*.12), (r*.75, r*.06), (r, r*.02), (r*.98, r*.2), (r*.78, r*.48), (r*.42, r*.68), (0, r*.76)], 'cap', n); s = unit(np.cross(up, [.3, .1, .9])); q = np.cross(up, s)
        for f, g in ((0.4, .62), (2.3, .68), (4.3, .58), (5.6, .2), (3.3, .1)): d = s*np.cos(f)*g+q*np.sin(f)*g; self.blob(a+d*r+up*r*(.78-.62*g*g*1.1), [r*.15, r*.06, r*.15], 'dot', 6, 3, up=up+d*.9)
    def daisy(self, at, r, up=(0, 1, 0)):
        self.blob(at, [r, r*.22, r], 'petal', 10, 3, rough=.5, up=up); self.blob(np.array(at)+unit(np.array(up, float))*r*.2, [r*.36, r*.2, r*.36], 'heart', 6, 3, up=up)
    def tube(self, pts, rad, k, n=7):
        pts = np.array(pts, float); T = unit(np.gradient(pts, axis=0)); V, F, t = [], [], []; s = unit(np.cross(T[0], [.3, .2, .9]))
        for p, d, r in zip(pts, T, rad): s = unit(s-d*(s @ d)); q = np.cross(d, s); V += [p+(s*np.cos(a)+q*np.sin(a))*r for a in np.arange(n)/n*2*np.pi]; t += [.5+.5*(s*np.cos(a)+q*np.sin(a))[1] for a in np.arange(n)/n*2*np.pi]
        for j in range(len(pts)-1):
            for i in range(n): a, b = j*n+i, j*n+(i+1) % n; F += [[a, a+n, b], [b, a+n, b+n]]
        self.add(np.array(V), np.array(F), k, np.array(t))
    def curve(self, mask, old, new, blend=0.1, width=None, part=None):
        """What lies along the line `old` (points z, y; from the root) lies along `new` afterwards; the root goes over softly."""
        def line(p):
            p = np.array(p, float); from_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; s = np.linspace(0, from_[-1], 200); from scipy.interpolate import CubicSpline
            c = CubicSpline(from_, p)(s); return c, unit(np.gradient(c, axis=0))
        (a, ta), (b, tb) = line(old), line(new); V = self.V; i = np.nonzero(mask)[0]; q = V[i][:, [2, 1]]; j = cKDTree(a).query(q)[1]; d = q-a[j]; side = lambda t: np.c_[t[:, 1], -t[:, 0]]; off = (d*side(ta)[j]).sum(1); rest = (d*ta[j]).sum(1); g = 1 if width is None else np.interp(j/199, *zip(*width))
        to = b[j]+side(tb)[j]*(off*g)[:, None]+tb[j]*rest[:, None]; w = smooth(j/199+np.where(j == 0, rest*4, 0), 0, blend)*(1 if part is None else part[i]); V[i, 2] = q[:, 0]+(to[:, 0]-q[:, 0])*w; V[i, 1] = q[:, 1]+(to[:, 1]-q[:, 1])*w
        if width is not None: V[i, 0] *= 1+(g-1)*w
    def top(self, x, z, r=0.03):
        """The highest skin near x, z: its place and which way it looks."""
        d = np.hypot(self.P[:, 0]-x, self.P[:, 2]-z); i = np.nonzero(d < max(r, d.min()+.01))[0]; i = i[self.P[i, 1] > self.P[i, 1].max()-.04]; return np.array([x, self.P[i, 1].mean(), z]), unit(self.N[i].mean(0))
    def face(self, x, z, low, high, deg):
        """The head looks straight on: everything above `low` turns round an upright axis at x, z; whole from `high`."""
        V = self.V; a = np.radians(deg)*smooth(V[:, 1], low, high); p, q = V[:, 0]-x, V[:, 2]-z; V[:, 0], V[:, 2] = x+p*np.cos(a)-q*np.sin(a), z+p*np.sin(a)+q*np.cos(a)
    def tone(self, by, where=None):
        """All colours times `by` (r, g, b); where(colours) -> 0..1 says how much of it."""
        a = self.pix; k = 1 if where is None else np.asarray(where(a), float)[..., None]; a = a*(1+(np.array(by)-1)*k); s = int(a.shape[0]*(1-STRIP)); a[s:] = self.pix[s:]; self.img = Image.fromarray((np.clip(a, 0, 1)*255).astype('u1')); self.pix = np.asarray(self.img, float)/255
    def melt(self, mask, round_=0.5):
        """The marked points (of P) sink into a smooth skin between what lies round them."""
        n = len(self.P); L = (sp.identity(n)-self.net()).tocsr(); B = (L @ L).tocsr(); i = np.nonzero(mask)[0]; o = np.nonzero(~mask)[0]; S = lambda M: spsolve(M[i][:, i].tocsc(), -(M[i][:, o] @ self.P[o])); self.P[i] = S(B)*round_+S(L)*(1-round_); self.V = self.P[self.W].copy()
    def paint(self, tri, colour):
        """New colour for the marked triangles: colour(places, old colours) -> 0..1."""
        s = self.img.width; m = Image.new('L', (s, s)); d = ImageDraw.Draw(m)
        for t in self.U[self.F[tri]]*s: d.polygon([tuple(x) for x in t], fill=255, outline=255)
        P, N, C, f, b = self.dots(0.0035); k = np.asarray(tri)[f]; u = (self.U[self.F[f[k]]]*b[k][..., None]).sum(1)*s; ys, xs = np.nonzero(np.asarray(m)); near = cKDTree(u).query(np.c_[xs+.5, ys+.5])[1]; a = np.asarray(self.img).copy(); a[ys, xs] = np.clip(colour(P[k][near], a[ys, xs]/255.), 0, 1)*255; self.img = Image.fromarray(a); self.pix = a/255.
kit.Shape = Shape
high = lambda name: Shape(name).h                                      # how high a repaired shape is; `tall` = this times the metres of 1
EYE = {}                                                                  # EYE['x_a'] = (half width, half height, higher, aside): when the kit finds only a piece of the eye
_eyes, _levels = kit.find_eyes, kit.levels
def find_eyes(sh, *a, **k):
    E = _eyes(sh, *a, **k)
    if sh.name in EYE:
        for e in E: e['w'], e['h'] = EYE[sh.name][:2]; e['at'] = e['at']+e['up']*EYE[sh.name][2]+e['side']*EYE[sh.name][3]
    return E
def levels(sh, targets):
    """Small things that are put on do not melt further than a few triangles each: the far level leaves the smallest out."""
    L = _levels(sh, targets); far = targets[-1]; W = PUT.get(sh.name)
    if len(L[-1]) > far*3*1.05 and W:
        import copy; small = np.zeros(len(sh.V), bool); n = len(sh.V)
        for k in ('dot', 'petal', 'heart', 'stem', 'stone'):
            for i in sh.put.get(k, []): small[i] = True
        s = copy.copy(sh); f = L[-2].reshape(-1, 3); s.F = f[~small[f[:, 0]]]; L[-1] = _levels(s, (far,))[0]
    return L
kit.find_eyes, kit.levels = find_eyes, levels
if __name__ == '__main__':
    import _shape, importlib; kit.make = lambda *a, **k: None; importlib.import_module(sys.argv[1]); draw = kit.picture; kit.picture = lambda P, N, C, v, size: draw(P, N, C, v, size, (-.7, .7, *((-.05, 1.05) if v != 'top' else (-.7, .55)))); kit.look(sys.argv[1])
