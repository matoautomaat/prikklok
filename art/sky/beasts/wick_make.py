"""THE HUNDRED WICKS - bodies made by hand: no new raw shape was asked for. A shape we have is cut, bent and coloured anew, and what makes
it another creature (wings, a shield, a crown, a veil) is built here from lines. The result goes as a raw shape to EI_RAW (never into the
repository), kit.py makes the pack of it. Everything original, by script.

  M = Body('wickimp')            its points V, places on the picture U, triangles F; measures as on the grid of kit.py (y up, z to the nose)
  M.cut(mask)                    takes away what lies in the mask and closes the hole
  M.add(tube(path, radii, 'horn'))   lathe(...)  sheet(...)   what is new; the last word is its skin: one of TILES, painted here
  M.save('wickkite')             -> EI_RAW/wickkite_b.glb"""
import io, json, struct, numpy as np
from PIL import Image
from scipy import ndimage as nd
from kit import RAW, Shape, unit
WIDE = .8                                                     # so much of the picture is the old one, the tiles stand beside it
TILES = ['bronze', 'horn', 'skin', 'cloth', 'bone', 'fire', 'cloak', 'hollow', 'ghost']
rot = lambda ax, deg: (lambda c, s: {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[ax])(np.cos(np.radians(deg)), np.sin(np.radians(deg)))
def turned(V, ax, deg, at=(0, 0, 0)): at = np.asarray(at, float); return (V-at) @ rot(ax, deg).T+at
soft = lambda x, a, b: (lambda k: k*k*(3-2*k))(np.clip((x-a)/(b-a), 0, 1))

# ------------------------------------------------------------------ the skins
def noise(r, s, h=340, w=512): n = nd.gaussian_filter(r.standard_normal((h, w)), s, mode='wrap'); return n/np.abs(n).max()
def tile(name):
    r = np.random.default_rng(TILES.index(name)+3); h, w = 340, 512; y, x = np.mgrid[0:h, 0:w]; u, v = x/w, y/h; big, mid, fine = noise(r, 34), noise(r, 9), noise(r, 2); mix = lambda a, b, k: np.asarray(a)*(1-k[..., None])+np.asarray(b)*k[..., None]
    if name == 'bronze': # green old bronze: rims rubbed bright, a row of knobs, cracks with fire in them
        c = mix((.14, .20, .17), (.28, .37, .30), .5+.5*mid); c = mix(c, (.34, .30, .21), soft(big+.5*fine, .25, .7)*.8); line = np.minimum(np.abs(v-.12), np.abs(v-.88)); c = mix(c, (.47, .47, .35), soft(line, .035, .012)); c = c*(1-.55*soft(line, .06, .045)*soft(line, .03, .05))[..., None]
        k = np.abs(noise(r, 26)); return mix(c, (1, .55, .14), soft(k, .018, .004)*soft(noise(r, 40), .1, .3))
    if name == 'horn': c = mix((.10, .085, .085), (.36, .29, .24), soft(v, .1, 1)*.8+.2*mid); return c*(.8+.25*np.sin(v*95+3*mid))[..., None]
    if name == 'skin': # a torn wing: dark blood red, thin where the light comes through, veins that glow
        c = mix((.15, .06, .07), (.44, .15, .11), soft(v, .1, .95)*.75+.25*mid); a = np.abs(np.sin(u*np.pi*4+1.2*mid+v*2.2)); return mix(c, (1, .5, .14), soft(a, .085, .015)*soft(v, 1, .15)*.8)
    if name == 'cloth': return mix((.40, .38, .46), (.76, .73, .76), .5+.5*np.sin(u*62+7*big)*.8+.15*fine)*(1-.62*soft(v, .5, 1))[..., None]
    if name == 'bone': return mix((.52, .47, .40), (.90, .86, .76), .5+.35*mid+.25*fine)
    if name == 'cloak': c = mix((.07, .04, .12), (.21, .12, .31), .5+.5*np.sin(u*40+6*big)); return mix(c, (.22, .42, .26), soft(v, .86, 1)*.6)*(.85+.3*fine)[..., None] # violet, its hem gone green
    if name == 'hollow': return np.zeros((h, w, 3))+(.03, .02, .04)
    if name == 'ghost': return mix((.36, .95, .30), (.80, 1, .62), .5+.5*mid)
    return mix((1, .42, .08), (1, .8, .4), .5+.5*mid) # fire

# ------------------------------------------------------------------ building: every maker gives (V, U 0..1, F, skin)
def grid(n, m, ring=False): i, j = np.meshgrid(np.arange(n-1), np.arange(m-1), indexing='ij'); a = (i*m+j).ravel(); return np.r_[np.c_[a, a+m, a+1], np.c_[a+1, a+m, a+m+1]]
def tube(path, radii, skin, sides=7, flat=1.0, up=(0, 0, 1)):
    """Along the points, as thick as the radii say (0 at the end = a point). flat: narrower in one direction (a blade, a rib)."""
    P = np.asarray(path, float); n = len(P); R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii); T = unit(np.gradient(P, axis=0)); a = np.linspace(0, 2*np.pi, sides+1); V = []
    side = unit(np.cross(T[0], up)+1e-6)
    for p, r, t in zip(P, R, T): side = unit(side-t*(side @ t)); o = np.cross(t, side); V.append(p+r*(np.cos(a)[:, None]*side+np.sin(a)[:, None]*o*flat))
    U = np.stack(np.meshgrid(np.linspace(.04, .96, n), np.linspace(.03, .97, sides+1), indexing='ij')[::-1], -1).reshape(-1, 2); return outward(np.concatenate(V), U, grid(n, sides+1), skin, P)
def curve(points, n=9): # a smooth line through a few points
    P = np.asarray(points, float); t = np.linspace(0, len(P)-1, n); i = np.clip(t.astype(int), 0, len(P)-2); f = (t-i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P)-1)]
    a, b, c, d = g(i-1), g(i), g(i+1), g(i+2); return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def lathe(profile, skin, sides=14, arc=(0, 360), squash=1.0):
    """profile: (radius, height) from below to above, turned round the upright axis; 0 degrees = to the nose. squash: flatter front to back"""
    Q = np.asarray(profile, float); a = np.radians(np.linspace(*arc, sides+1)); V = np.stack([Q[:, :1]*np.sin(a), np.repeat(Q[:, 1:], sides+1, 1), Q[:, :1]*np.cos(a)*squash], -1).reshape(-1, 3)
    U = np.stack(np.meshgrid(np.linspace(.97, .03, len(Q)), np.linspace(.03, .97, sides+1), indexing='ij')[::-1], -1).reshape(-1, 2); return outward(V, U, grid(len(Q), sides+1), skin, np.c_[0*Q[:, 1], Q[:, 1], 0*Q[:, 1]])
def sheet(f, n, m, skin, turn=False):
    """A leaf: f(u, v) -> place, u and v from 0 to 1. Seen from both sides by `both` in the creature's own js."""
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); V = np.stack(f(u.ravel(), v.ravel()), -1); F = grid(n, m); return V, np.c_[.03+.94*u.ravel(), .03+.94*v.ravel()], F[:, ::-1] if turn else F, skin
def outward(V, U, F, skin, axis): # the triangles look away from the line they are built round
    A, B, C = (V[F[:, i]] for i in range(3)); m = (A+B+C)/3; near = axis[np.argmin(((m[:, None]-axis[None])**2).sum(-1), 1)]; return (V, U, F, skin) if (np.cross(B-A, C-A)*(m-near)).sum() > 0 else (V, U, F[:, ::-1], skin)
def moved(part, f): V, U, F, s = part; return f(V), U, F, s
def mirrored(part): V, U, F, s = part; return V*[-1, 1, 1], U, F[:, ::-1], s

class Body:
    def __init__(self, name, turn=0):
        s = Shape(name+'_b', turn); self.V, self.U, self.F, self.img = s.V.copy(), s.U*[WIDE, 1], s.F.copy(), s.img; self.new = np.zeros(len(self.V), bool)
    def cut(self, m):
        m = np.asarray(m, bool); a = m[self.F]; self.F = self.F[~a.all(1)]; a = a[~a.all(1)]; e = np.unique(self.F[a]) if a.any() else np.zeros(0, int); e = e[m[e]]
        if len(e): self._close(e)
        return self
    def _close(self, e): # every hole goes to its own middle: points of the edge that lie near each other belong together
        from scipy.cluster.hierarchy import fcluster, linkage; g = fcluster(linkage(self.V[e], 'single'), .04, 'distance') if len(e) > 1 else np.ones(1, int)
        one = np.arange(len(self.V))
        for k in np.unique(g): i = e[g == k]; self.V[i] = self.V[i].mean(0); one[i] = i[0]                     # really one point, or the body never gets light
        F = one[self.F]; self.F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    def bend(self, f): self.V = f(self.V); return self
    def join(self, o): self.F = np.r_[self.F, o.F+len(self.V)]; self.V = np.r_[self.V, o.V]; self.U = np.r_[self.U, o.U]; self.new = np.r_[self.new, o.new]; return self
    def flip(self): self.V = self.V*[-1, 1, 1]; self.F = self.F[:, ::-1]; return self
    def add(self, *parts):
        for V, U, F, skin in parts:
            i = TILES.index(skin); u = np.c_[WIDE+(1-WIDE)*(.02+.96*U[:, 0]), (i+.02+.96*U[:, 1])/len(TILES)]; self.F = np.r_[self.F, F+len(self.V)]; self.V = np.r_[self.V, V]; self.U = np.r_[self.U, u]; self.new = np.r_[self.new, np.ones(len(V), bool)]
        return self
    def save(self, id):
        W, H = 2560, 2048; im = Image.new('RGB', (W, H)); im.paste(self.img.resize((2048, H)), (0, 0)); h = H/len(TILES)
        for i, t in enumerate(TILES): im.paste(Image.fromarray((np.clip(tile(t), 0, 1)*255).astype('u1')).resize((512, int(h)+1), Image.LANCZOS), (2048, int(i*h)))
        b = io.BytesIO(); im.save(b, 'PNG'); png = b.getvalue(); V, U, F = self.V.astype('<f4').tobytes(), self.U.astype('<f4').tobytes(), self.F.astype('<u4').tobytes(); png += b' '*(-len(png) % 4); at, views = 0, []
        for q in (V, U, F, png): views.append({'buffer': 0, 'byteOffset': at, 'byteLength': len(q)}); at += len(q)
        g = {'asset': {'version': '2.0'}, 'buffers': [{'byteLength': at}], 'bufferViews': views, 'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(self.V), 'type': 'VEC3'}, {'bufferView': 1, 'componentType': 5126, 'count': len(self.V), 'type': 'VEC2'}, {'bufferView': 2, 'componentType': 5125, 'count': self.F.size, 'type': 'SCALAR'}],
             'images': [{'bufferView': 3, 'mimeType': 'image/png'}], 'textures': [{'source': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'TEXCOORD_0': 1}, 'indices': 2}]}]}
        j = json.dumps(g).encode(); j += b' '*(-len(j) % 4); q = V+U+F+png; open(f'{RAW}/{id}_b.glb', 'wb').write(b'glTF'+struct.pack('<II', 2, 28+len(j)+len(q))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(q), 0x004E4942)+q)
