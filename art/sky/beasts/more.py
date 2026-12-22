"""ECHO ISLES - what a raw shape misses or has wrong, put right before the kit takes it: bells, a roof, lanterns, ribbons with bows,
a head turned straight, loose crumbs taken away. In <id>.py:

  from more import make, mend, on, ...
  @mend('tingel_a')                         # runs on the raw shape; places as on the grid of `kit.py look`
  def _(s): s.add('bell_l', '#8A6A3C', lathe([(0, 0), (.03, .01)], 8, at=(.1, .9, 0)))
  make('tingel', a=dict(..., stiff={'x_bell_l': on('bell_l')}), b=...)

  s.move(f)             f(places) -> places, for the whole shape         s.drop(f)  takes away what lies in f(places)
  s.bend(at, axis, degrees, f)   turned round a point; f(places) = 0..1, how much
  s.add(tag, colour, (V, F), far=(V, F) or None)   a new piece, never simplified; without `far` it is not seen from far away
  through(f, bones)     bones read off the raw grid, moved along with s.move(f)
  s.whole = True        for wings: `tall` is then the metres of one whole side of the grid
  s.eye(at, w, h, dark, light)   both eyes painted anew; then `stiff={'head': on('eye')}`
  on(tag, ...)          the pieces with this tag (or that begin with it), for stiff, glow and shine
  lathe tube ribbon ball bow   simple pieces, all closed; join(...) puts some together; flip(...) the same on its other side"""
import kit
from kit import np, sp, Image, ImageDraw, ImageFilter, cKDTree, unit
MEND, TAGS = {}, {}
mend = lambda name: lambda f: MEND.__setitem__(name, f)
RawShape, raw_levels = kit.Shape, kit.levels
STRIP, WIDE = 0.90, 16                                              # under the picture a strip with plain colours for what is added

def turned(p, at, axis, deg, f=lambda p: np.ones(len(p))):
    a = np.radians(deg)*np.clip(f(p), 0, 1); k = unit(np.asarray(axis, float)); v = p-at; c, s = np.cos(a)[:, None], np.sin(a)[:, None]; return np.asarray(at)+v*c+np.cross(k, v)*s+k*(v @ k)[:, None]*(1-c)
def through(f, bones):
    """Bones read off the raw grid, taken along with a shape that was moved by f."""
    o = []
    for l in bones.strip().splitlines():
        w = l.split(); at = lambda i: ' '.join(f'{x:.4f}' for x in f(np.array([w[i:i+3]], float))[0]); o.append(f'{w[0]} {w[1]} {at(2)}'+(f' > {at(6)}' if '>' in w else ''))
    return '\n'.join(o)

class Shape(RawShape):
    def __init__(self, name, turn=0, tip=0):
        super().__init__(name, turn, tip); TAGS.clear(); Shape.last = self; self.paints, self.new, self.body, self.whole = [], [], len(self.F), False
        if name in MEND: MEND[name](self); self.finish()
    def move(self, f): self.V = np.asarray(f(self.V), float)
    def bend(self, at, axis, deg, f): self.V = turned(self.V, at, axis, deg, f)
    def drop(self, f): m = np.asarray(f(self.V), bool); self.F = self.F[~m[self.F].all(1)]
    def pieces(self):
        """Which loose piece every point belongs to, and how many triangles that has."""
        F = self.W[self.F]; n = F.max()+1; _, l = sp.csgraph.connected_components(sp.coo_matrix((np.ones(2*len(F)), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n))); return l[np.minimum(self.W, n-1)], np.bincount(l[F[:, 0]], minlength=l.max()+1)
    def crumbs(self, least): l, n = self.pieces(); self.F = self.F[n[l[self.F[:, 0]]] >= least]
    def add(self, tag, colour, piece, far=None):
        if colour not in self.paints: self.paints.append(colour)
        self.new.append((tag, self.paints.index(colour), piece, far))
    def eye(self, at, w, h, dark, light, right=None):
        """Both eyes painted anew (the raw ones are smudges): a skin over the head, w and h half its size, as near as can be to `at`."""
        A, B, C = (self.V[self.F[:, i]] for i in range(3)); g = [(i, j, 6-i-j) for i in range(7) for j in range(7-i)]; D = np.concatenate([(A*i+B*j+C*k)/6 for i, j, k in g]); N = np.tile(unit(np.cross(B-A, C-A)), (len(g), 1))
        for q in (np.array(at, float), np.array(right if right is not None else np.array(at)*[-1, 1, 1], float)):
            p = D[np.argmin(((D-q)**2).sum(1))]; m = np.linalg.norm(D-p, axis=1) < 1.1*max(w, h); o = unit(np.array([p[0], 0, max(0.02, abs(p[0]))])); n = unit(N[m & (N @ o > 0)].mean(0)); x = unit(np.cross([0, 1, 0], n)); y = np.cross(n, x); e = D-p; X, Y, Z = e @ x, e @ y, e @ n; f = (np.abs(Z) < 1.6*max(w, h)) & (N @ n > 0.05); f &= np.hypot(X/w, Y/h) < 1.25; dome = lambda u, v: np.c_[np.ones(len(u)), u, v, u*u, u*v, v*v]; fit = np.linalg.lstsq(dome(X[f]/w, Y[f]/h), Z[f], rcond=None)[0]; over = np.percentile(Z[f]-dome(X[f]/w, Y[f]/h) @ fit, 96); V, UV = [], []
            t = np.arange(12)/12*2*np.pi; ring = [(0, 0)]+[(r*np.cos(a), r*np.sin(a)) for r in (0.4, 0.75, 1.0, 1.06) for a in t]
            for k, (a, b) in enumerate(ring): r = np.hypot(a, b); V.append(p+x*a*w+y*b*h+n*((dome(np.array([a]), np.array([b])) @ fit)[0]+(-0.004 if r > 1.02 else over+0.0008+0.14*w*(1-r*r)))); UV.append((0.5-0.47*min(1, 1/max(r, 1e-6))*a, 0.5-0.47*min(1, 1/max(r, 1e-6))*b))
            i = np.arange(12); j = (i+1) % 12; F = [np.c_[0*i, 1+i, 1+j]]
            for k in range(3): a, b = 1+12*k, 13+12*k; F += [np.c_[a+i, b+i, b+j], np.c_[a+i, b+j, a+j]]
            c = (np.array(V), np.concatenate(F), np.array(UV)); self.new.append(('eye', eyeball(dark, light), c, None))
    def finish(self):
        self.body = len(self.F); S = self.img.width; self.lows = []; U = self.U*[1, STRIP]; im = Image.new('RGB', (S, S)); h = round(S*STRIP); im.paste(self.img.resize((S, h), Image.LANCZOS), (0, 0)); w = S//WIDE; assert len(self.paints) <= WIDE-3
        for i, c in enumerate(self.paints): im.paste(Image.new('RGB', (w if i < len(self.paints)-1 else S-i*w, S-h), c), (i*w, h))
        for t, i, *_ in self.new:
            if t == 'eye': im.paste(i.resize((2*w, S-h), Image.LANCZOS), (S-2*w, h))
        if self.new:
            self.img, self.pix = im, np.asarray(im, float)/255; V, UU, F = [self.V], [U], [self.F]; n = len(self.V)
            for tag, i, p, far in self.new:
                for q, hi in ((p, True), (far, False)):
                    if q is None: continue
                    v, f = q[:2]; a, b, c = (v[f[:, j]] for j in range(3)); f = f[np.linalg.norm(np.cross(b-a, c-a), axis=1) > 1e-10]; V.append(v); UU.append(q[2]*[2/WIDE, 1-STRIP]+[1-2/WIDE, STRIP] if tag == 'eye' else np.tile([(i+0.5)/WIDE, (1+STRIP)/2+0.004], (len(v), 1))); (F if hi else self.lows).append(f+n); n += len(v); TAGS.setdefault(tag, []).append(v)
            self.V, self.U, self.F = np.concatenate(V), np.concatenate(UU), np.concatenate(F)
        self.h = 1 if self.whole else self.V[self.F][..., 1].max()
        for t in TAGS: TAGS[t] = cKDTree(np.concatenate(TAGS[t]))
        _, at, self.W = np.unique(np.round(self.V*8192).astype(int), axis=0, return_index=True, return_inverse=True); self.W = self.W.ravel(); self.P = self.V[at]; ok = lambda F: (self.W[F][:, 0] != self.W[F][:, 1]) & (self.W[F][:, 1] != self.W[F][:, 2]) & (self.W[F][:, 0] != self.W[F][:, 2])
        k = ok(self.F); self.body = int(k[:self.body].sum()); self.F = self.F[k]; self.lows = [f[ok(f)] for f in self.lows]; self.FW = self.W[self.F]; N = np.zeros_like(self.P)
        for G in (self.FW, *(self.W[f] for f in self.lows)):
            a, b, c = (self.P[G[:, i]] for i in range(3)); cr = np.cross(b-a, c-a)
            for i in range(3): np.add.at(N, G[:, i], cr)
        self.N = unit(N); self.C = self.colour(self.U); E = np.concatenate([np.r_[G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]] for G in (self.FW, *(self.W[f] for f in self.lows))]); n = len(self.P)
        A = sp.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; self.near = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def levels(sh, targets):
    """The body gets simpler, what was added stays as it was made."""
    if not getattr(sh, 'new', None): return raw_levels(sh, targets)
    F, extra = sh.F, sh.F[sh.body:].ravel(); low = np.concatenate([f.ravel() for f in sh.lows]) if sh.lows else extra[:0]; sh.F = F[:sh.body]
    out = raw_levels(sh, [t-len(e)//3 for t, e in zip(targets, (extra, extra, low))]); sh.F = F; return [np.r_[a, e] for a, e in zip(out, (extra, extra, low))]
raw_form = kit.form
def form(name, tall, **o):
    """Who flies is made as wide as it should be, then stood on the ground; how high it hangs is `stance: { up }` in <id>.js."""
    words, *rest = raw_form(name, tall, **o); sh = Shape.last
    if sh.whole:
        dy = words['low'][1]; words['h'] = round(float(sh.V[sh.F][..., 1].max()*tall-dy), 3); words['low'][1] = 0.0
        for b in words['bones']: b[3] = round(b[3]-dy, 4)
        for e in words['face'].get('eyes', []): e['at'][1] = round(e['at'][1]-dy, 4)
    return words, *rest
kit.Shape, kit.levels, kit.form = Shape, levels, form; make = kit.make
def on(*tags):
    def f(p, c):
        m = np.zeros(len(p), bool)
        for t in TAGS:
            if t.startswith(tags): m |= TAGS[t].query(p)[0] < 2e-4
        return m
    return f

def eyeball(dark, light, s=256):
    """An eye from the front: dark above, its colour below, a wide pupil, two sparks."""
    rgb = lambda c: np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], float); y, x = np.mgrid[0:s, 0:s]/s*2-1; r = np.hypot(x, y); k = np.clip((y+0.25)/1.0, 0, 1)*np.clip((0.9-r)/0.12, 0, 1); a = rgb(dark)*(1-k[..., None])+rgb(light)*k[..., None]; p = np.clip((0.44-np.hypot(x, y-0.02))/0.06, 0, 1)[..., None]; a = a*(1-p)+rgb(dark)*0.55*p; im = Image.fromarray(a.astype('u1')); d = ImageDraw.Draw(im)
    for u, v, q in ((-0.3, -0.38, 0.24), (0.34, 0.3, 0.11)): d.ellipse([(u-q+1)*s/2, (v-q+1)*s/2, (u+q+1)*s/2, (v+q+1)*s/2], fill=(255, 255, 255))
    return im.filter(ImageFilter.GaussianBlur(1.5))

# ------------------------------------------------------------------ simple pieces: (places, triangles)
def out(V, F):
    a, b, c = (V[F[:, i]]-V.mean(0) for i in range(3)); return (V, F if (a*np.cross(b, c)).sum() > 0 else F[:, ::-1])
def rings(R):
    """R: rings of the same number of points, the first and the last closed."""
    n = len(R[0]); V = np.concatenate([*R, [np.mean(R[0], 0), np.mean(R[-1], 0)]]); i = np.arange(n); j = (i+1) % n; F = []
    for k in range(len(R)-1): a, b = k*n, (k+1)*n; F += [np.c_[a+i, a+j, b+j], np.c_[a+i, b+j, b+i]]
    e = len(V); F += [np.c_[np.full(n, e-2), j, i], np.c_[np.full(n, e-1), (len(R)-1)*n+i, (len(R)-1)*n+j]]; return out(V, np.concatenate(F))
def lathe(profile, n=8, at=(0, 0, 0), turn=0):
    t = np.arange(n)/n*2*np.pi+turn; return rings([np.c_[r*np.cos(t), np.full(n, y), r*np.sin(t)]+at for r, y in profile])
def smooth(path, n):
    """A soft line through the given places, n places long."""
    P = np.asarray(path, float); P = np.r_[[2*P[0]-P[1]], P, [2*P[-1]-P[-2]]]; o = []
    for t in np.linspace(0, len(P)-3-1e-6, n): i = int(t); u = t-i; a, b, c, d = P[i:i+4]; o.append(0.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return np.array(o)
def tube(path, r, n=5, steps=None):
    P = smooth(path, steps) if steps else np.asarray(path, float); r = np.broadcast_to(np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, np.size(r)), np.atleast_1d(r)), len(P)); T = unit(np.gradient(P, axis=0)); up = np.array([0.13, 0.1, 1.0]) if abs(T[:, 1]).mean() > 0.5 else np.array([0, 1.0, 0.1]); a = unit(np.cross(T, up)); b = np.cross(a, T); t = np.arange(n)/n*2*np.pi
    return rings([p+q*(np.cos(t)[:, None]*x+np.sin(t)[:, None]*y) for p, q, x, y in zip(P, r, a, b)])
def ribbon(path, width, side=(1, 0, 0), thick=0.004, steps=None):
    """A flat band: `width` one number or some along the way; `side` = the direction of its width."""
    P = smooth(path, steps) if steps else np.asarray(path, float); w = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, np.size(width)), np.atleast_1d(width))/2; T = unit(np.gradient(P, axis=0)); s = np.asarray(side, float); s = unit(s-T*(T @ s)[:, None]); u = np.cross(T, s)*thick
    return rings([np.array([p-a*q, p+v, p+a*q, p-v]) for p, a, q, v in zip(P, s, w, u)])
def ball(at, r, n=8, m=5): r = np.broadcast_to(r, 3); t = np.linspace(0.12, np.pi-0.12, m); f = np.arange(n)/n*2*np.pi; return rings([np.c_[np.sin(a)*np.cos(f), np.full(n, np.cos(a)), np.sin(a)*np.sin(f)]*r+at for a in t])
def join(*q):
    V, F, n = [], [], 0
    for v, f in q: V.append(v); F.append(f+n); n += len(v)
    return np.concatenate(V), np.concatenate(F)
flip = lambda q: (q[0]*[-1, 1, 1], q[1][:, ::-1])
def bow(at, s, tails=1.0, n=6):
    """A bow of ribbon, seen from above and from behind: two loops, a knot, two short ends."""
    at = np.asarray(at, float); P = [ball(at, (s*0.2, s*0.17, s*0.2), 5, 3)]
    for d in (1, -1): P += [ribbon(at+np.array([[0.08*d, 0, 0], [0.55*d, 0.1, 0.12], [1.0*d, 0.02, 0.2], [1.02*d, -0.04, -0.1], [0.6*d, -0.1, -0.12], [0.1*d, 0, 0]])*s, np.array([0.25, 0.6, 0.62, 0.62, 0.55, 0.25])*s, (0, 1, 0.35), 0.05*s), ribbon(at+np.array([[0.05*d, 0, -0.05], [0.4*d, 0.04, -0.55*tails], [0.62*d, -0.04, -1.05*tails]])*s, np.array([0.2, 0.32, 0.42])*s, (1, 0.3, 0), 0.05*s)]
    return join(*P)
