"""FORGE, the paint. Coat = the painter of ../paint_forge (strokes, veins, rivets, scans, all by place on the body, so no seam shows) that also knows
the pieces by name and the fine skin that was measured on them.
  B.on('gong', 'horn')         the dots of these pieces or stuffs (a piece `x` counts for its other side `x'` too)
  B.base(mask)                 each stuff in its usual paint: bronze leather iron skin horn tooth (paint_forge/stuffs.py), cloth gold hair wood (here)
  B.wear, B.hollow             0..1: rubbed edges and little hollows of the FINE skin;  B.slope -1..1: how much its bumps turn to the light
  B.lit(colour)                puts those bumps into the colour, softly: this is the normal map baked into the paint
The light is the game's work: painted shadow stays small (the generator's pictures have 0 to 16 % in their hollows)."""
import os, sys, json, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [p for p in (HERE, f'{HERE}/../paint_forge') if p not in sys.path]
import paint, stuffs, solid; from paint import Body, hexa, ss, mix, ramp, unit, Tree, spread, nd, Image, write
if not hasattr(stuffs, 'dark'): stuffs.dark = stuffs.shut; stuffs.shut = lambda B, m, much=.30: stuffs.dark(B, m, much*.55)  # measured: the old one was too dark
from stuffs import skin, lava, bronze, leather, iron, horn, tooth, shut, SCAN
LIGHT = unit(np.array([-.42, .80, .55]))
def cloth(B, m, cols=('#3a0f16', '#7a1f27', '#a8393a', '#d0705c'), seed=0, weave=True):
    v = .42+.55*(B.fbm(9, seed, m=m)-.5)+.34*np.clip(B.slope[m], -1, 1)+.16*(B.wide[m]-.6)+(.05*np.sin(B.P[m, 1]*1400)*np.sin(B.P[m, 0]*1400) if weave else 0); c = np.zeros((len(B.P), 3)); c[m] = ramp(v, *cols); c = B.strokes(c, .008, 4.5, .55, seed=seed, mask=m)[m]
    c = mix(c, hexa(cols[0]), ss(.55, .75, B.fbm(14, seed+4, m=m))*.45); return mix(c, hexa(cols[3]), B.wear[m]*.4)*shut(B, m, .3)
def gold(B, m, cols=('#4a2c14', '#8f6426', '#c9983f', '#f3d88a'), seed=0):
    r = B.scan(f'{SCAN}/rust.jpg', .22, seed, m=m); v = .46+.5*(B.fbm(12, seed, m=m)-.5)+.10*r+.30*np.clip(B.slope[m], -1, 1); c = np.zeros((len(B.P), 3)); c[m] = ramp(v, *cols); c = B.strokes(c, .007, 2., .5, seed=seed, mask=m)[m]
    c = mix(c, hexa(cols[0]), B.hollow[m]*.6); return mix(c, hexa(cols[3]), B.wear[m]*.7)*shut(B, m, .3)
def hair(B, m, cols=('#0f0c10', '#251d24', '#4a3a3e', '#86706a'), seed=0, fine=420, way=(0, 1, 0)):
    """Strands that follow `way` (one direction, or one for every dot)."""
    w = np.broadcast_to(np.array(way, float), B.P.shape)[m]; w = unit(w-(w*B.n[m]).sum(1, keepdims=True)*B.n[m]+1e-9); side = np.cross(B.n[m], w); s = (B.P[m]*side).sum(1); q = np.c_[s*fine, (B.P[m]*w).sum(1)*22, np.zeros(m.sum())]; v = .34+.30*paint.noise(q, 1, seed)+.22*paint.noise(q*[.33, 1, 1], 1, seed+3)+.25*np.clip(B.slope[m], -1, 1)+.10*(B.near[m]-.6)
    return ramp(v, *cols)*shut(B, m, .35)
def wood(B, m, cols=('#22140e', '#4a2e1e', '#74503a', '#a67e58'), seed=0, along=(0, 1, 0), fine=170):
    a = unit(np.array(along, float)); t = B.P[m] @ a; q = (B.P[m]-t[:, None]*a)*fine; g = paint.noise(np.c_[q[:, 0]+q[:, 2], q[:, 1], t*9], 1, seed); v = .28+.5*g+.3*(B.fbm(8, seed+2, m=m)-.5)+.2*np.clip(B.slope[m], -1, 1); return mix(ramp(v, *cols), hexa(cols[3]), B.wear[m]*.6)*shut(B, m, .3)
class Coat(Body):
    def __init__(s, work, size=1024):
        z = dict(np.load(f'{work}/bare.npz')); s.where = z['U'].copy(); s.twin = z.get('twin', np.zeros(len(z['V']), bool)); z['U'] = z['U']+s.twin[:, None]*np.array([2., 0]); np.savez(f'{work}/first.npz', **z)       # what borrows the place of its twin is not painted: it lies beside the picture
        super().__init__(f'{work}/first.npz', f'{work}/bake.npz', size); s.work = work; s.pieces = json.load(open(f'{work}/pieces.json')); s.tri_piece = np.load(f'{work}/bare.npz')['of']; s.piece = s.tri_piece[s.of]
        h = np.stack([s.hx, s.hy, s.hz], 1); bad = np.linalg.norm(h, axis=1) < .5; s.fine = np.where(bad[:, None], s.n, unit(h)); s.slope = np.clip(((s.fine-s.n) @ LIGHT)*1.6, -1, 1); s.near = np.minimum(s.near, .45+.55*np.clip(s.pit, 0, 1)); s.point = s.crest.copy()
        s.wear = ss(.53, .66, s.crest)*ss(.30, .62, s.fbm(30, 5, 3)+.25*ss(.6, .8, s.crest)); s.hollow = np.clip(ss(.48, .38, s.crest)+ss(.75, .35, s.pit), 0, 1); s.edge = .0062*(1-s.wear); s.fold = .006*(1-s.hollow)
        s.glow = np.zeros(len(s.P)); s.shine = np.zeros(len(s.P))
    def tris(s, *names):
        k = [i for i, p in enumerate(s.pieces) if p['name'].rstrip("'") in names or p['name'] in names or p['stuff'] in names]; return np.isin(s.tri_piece, k)
    def on(s, *names): return s.tris(*names)[s.of]
    def base(s, C=None, seed=0, **how):
        """Every piece in the paint of its stuff. how: stuff = dict(cols=..., ...) or a function (B, mask) -> colours."""
        C = np.zeros((len(s.P), 3)) if C is None else C
        for i, n in enumerate(dict.fromkeys(p['stuff'] for p in s.pieces)):
            m = s.on(n); h = how.get(n, {})
            if not m.any(): continue
            if callable(h): C[m] = h(s, m); continue
            f = globals().get(n) or globals()[h.pop('like')]; need = {'bronze': lambda: (s.seam(s.tris(n))[0],), 'horn': lambda: (np.full(len(s.P), .4),), 'tooth': lambda: (np.full(len(s.P), .6),)}.get(f.__name__, lambda: ())(); C[m] = f(s, m, *need, **{'seed': seed+i, **h})
        return C
    def lit(s, C, up=.30, down=.26, pit=.22, m=None):
        k = 1+up*np.clip(s.slope, 0, 1)-down*np.clip(-s.slope, 0, 1)-pit*np.clip(1-s.pit, 0, 1); k = k if m is None else np.where(m, k, 1); return C*k[:, None]
    def pointwise(s, X):
        """A value per dot -> per point of the body."""
        z = np.load(f'{s.work}/bare.npz'); tri, bar = paint.texels(s.U, s.F, s.S); o, w = np.zeros(len(s.V)), np.full(len(s.V), 1e-9); f = s.F[tri[s.m]]; b = np.clip(bar[s.m], 0, 1)**2; [(np.add.at(o, f[:, i], b[:, i]*X), np.add.at(w, f[:, i], b[:, i])) for i in range(3)]; o = np.clip(o/w, 0, 1)
        if s.twin.any(): o[s.twin] = o[~s.twin][Tree(s.where[~s.twin]).query(s.where[s.twin])[1]]
        return o
    def done(s, C):
        """Writes the picture, the painted body and what shines or glows."""
        im = s.save(np.clip(C, 0, 1), f'{s.work}/paint.png'); write(f'{s.work}/body.glb', s.V, s.N, s.where, s.F, im, 95); np.savez_compressed(f'{s.work}/points.npz', glow=s.pointwise(s.glow), shine=s.pointwise(s.shine)); return im
