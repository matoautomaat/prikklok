"""ECHO ISLES - the wonders: the giant that swims round the world, the hill that sleeps, and the small things that sing and shine.

    <python with numpy scipy pillow meshoptimizer> wonders.py       -> web/sky/assets/wonders.pack and wonders.webp
Two shapes made from our own drawings come from <EI_RAW>/props (giant.glb, sleeper.glb). Here they get their size, two levels of
detail, lighter colours, and for every point how much it moves with the fins, the wings, the head and the tail. What stands on the
back of the giant (hill, pines) and the singing stones, bells and star are made here. All shapes are 1 unit long: wonders.js knows the metres.
"""
import os, sys, numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/beasts']
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from kit import Shape, levels, picture, row, column, unit
from pack3d import pack
DST = f'{HERE}/../../web/sky/assets'; R = np.random.default_rng(7); TAU = np.pi*2
smooth = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
srgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255

# ------------------------------------------------------------------ the pictures
def atlas(sh, size=1024):
    """where every dot of the picture lies on the body; what is not used gets the colour of its neighbour, so far away nothing goes dark"""
    P, N, _, f, b = sh.dots(0.0021); u = (sh.U[sh.F[f]]*b[..., None]).sum(1); i = np.clip((u[:, 1]*size).astype(int), 0, size-1), np.clip((u[:, 0]*size).astype(int), 0, size-1)
    M = np.zeros((size, size, 6), 'f4'); have = np.zeros((size, size), bool); M[i] = np.c_[P, N]; have[i] = True
    im = np.asarray(sh.img.filter(ImageFilter.MedianFilter(3)).resize((size, size), Image.LANCZOS), float)/255; inner = nd.binary_erosion(nd.binary_closing(have, iterations=2), iterations=1); q = nd.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    return im[tuple(q)], M[tuple(nd.distance_transform_edt(~have, return_distances=False, return_indices=True))]
def lighter(a, light, lift, vivid):
    """takes the painted shadows out: dark places come up, light ones stay"""
    l = a @ [.299, .587, .114]; wide = nd.gaussian_filter(l, 30); g = l*light*(1+lift*np.clip(.5-wide, 0, .5)*2); g = np.where(g > .8, .8+(g-.8)*.45, g); return np.clip(g[..., None]+(a-l[..., None])*(g/np.maximum(l, .02))[..., None]*vivid, 0, 1)
def sharp(a): return Image.fromarray((np.clip(a, 0, 1)*255).astype('u1')).filter(ImageFilter.UnsharpMask(1.4, 70, 2))
def tint(a, m, c, keep=.35):
    """gives a place another colour and leaves its light and dark"""
    l = (a @ [.299, .587, .114])[..., None]; c = srgb(c); k = c*(l/max(c @ [.299, .587, .114], .05))**.8; return a+(np.clip(k*(1-keep)+a*keep, 0, 1)-a)*m[..., None]
def giant_picture(sh):
    a, M = atlas(sh); P = M[..., :3]; x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; a = lighter(a, 1.45, .9, .95); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    eye = np.exp(-(((x-.088)/.03)**2+((y-.292)/.024)**2+((z-.44)/.05)**2)*.8); rust = np.clip((r-g)*4, 0, 1)*(1-np.clip(eye*2, 0, 1)); a = tint(a, rust, '#8E9A5C', .1)
    moss = np.clip((a[..., 1]-a[..., 2])*7, 0, 1); a = tint(a, moss*.75, '#8FA84E', .45); a = tint(a, (1-moss)*.7, '#8FAABB', .45)
    wing = smooth(y-.30-np.clip(.27-x, 0, 1)*.9, 0, .05)*smooth(x, .16, .24)*smooth(z, -.02, .03); a = tint(a, wing*.85, '#CFE6EE', .3); a = a+(1-a)*(wing*.26)[..., None]                                    # ice and light
    belly = smooth(-M[..., 4], .1, .7)*smooth(.2-y, 0, .06); a = a+(srgb('#DCE6E6')-a)*(belly*.35)[..., None]; hot = np.clip((np.exp(-(((x-.088)/.017)**2+((y-.292)/.012)**2))-.45)*3, 0, 1)*(z > .38)
    return sharp(a+(srgb('#FFB45A')-a)*hot[..., None])
def sleeper_picture(sh):
    a, M = atlas(sh); a = lighter(a, 1.12, .8, .9); green = np.clip((a[..., 1]-a[..., 2])*4, 0, 1); a = tint(a, green*.6, '#93A24C', .4); a = tint(a, (1-green)*.4, '#B4B3A6', .6); return sharp(a)

# ------------------------------------------------------------------ shapes by hand: lists of points, triangles, colours
class Made:
    def __init__(self): self.V, self.F, self.C, self.n = [], [], [], 0
    def add(self, V, F, C): V = np.asarray(V, float); self.V.append(V); self.F.append(np.asarray(F)+self.n); self.C.append(np.broadcast_to(np.asarray(C, float), V.shape) if np.ndim(C) < 2 else C); self.n += len(V)
    def lathe(self, prof, seg, at=(0, 0, 0), colour=None, wob=0, squash=(1, 1), lean=(0, 0)):
        """prof: [radius, height] from below to above; closed when a radius is 0"""
        p = np.array(prof, float); a = np.arange(seg)/seg*TAU; w = 1+wob*R.uniform(-1, 1, (len(p), seg)); V = np.stack([np.outer(p[:, 0], np.cos(a))*w*squash[0], np.repeat(p[:, 1:2], seg, 1), np.outer(p[:, 0], np.sin(a))*w*squash[1]], -1)
        V[..., 0] += p[:, 1:2]*lean[0]; V[..., 2] += p[:, 1:2]*lean[1]; F = []
        for i in range(len(p)-1):
            for j in range(seg):
                q, r, s, t = i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+j, (i+1)*seg+(j+1) % seg
                if p[i, 0] > 0: F.append([q, s, r])
                if p[i+1, 0] > 0: F.append([r, s, t])
        C = np.repeat(np.array([colour(k) for k in np.linspace(0, 1, len(p))]), seg, 0) if callable(colour) else colour; self.add(V.reshape(-1, 3)+at, F, C)
    def done(self, name, **more):
        V, F, C = np.concatenate(self.V), np.concatenate(self.F), np.concatenate(self.C); N = np.zeros_like(V); c = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); [np.add.at(N, F[:, i], c) for i in range(3)]; return dict(name=name, V=V, N=unit(N), U=np.zeros((len(V), 2)), F=F, C=np.c_[C, np.ones(len(V))], **more)
blend = lambda a, b: (lambda k: srgb(a)+(srgb(b)-srgb(a))*k)

# ------------------------------------------------------------------ the giant: 1 long, the nose to +z, y = 0 on its back, where you walk
BACK = .40; HILLS = [(-.005, -.05, .15, .125), (.07, -.215, .09, .055), (-.012, .118, .075, .028)]   # x z radius height
def shell(sh, n=61):
    """how high the shell is, on a grid from -.3 to .3 and -.42 to .36: the lowest skin that looks up, so the wings above it do not count"""
    P, N, *_ = sh.dots(0.0035); m = (N[:, 1] > .3) & (P[:, 1] > .25) & (np.abs(P[:, 0]) < .3); P = P[m]; X, Z = np.linspace(-.3, .3, 49), np.linspace(-.42, .36, n); i, j = np.round((P[:, 2]+.42)/.78*(n-1)).astype(int), np.round((P[:, 0]+.3)/.6*48).astype(int); ok = (i >= 0) & (i < n); H = np.full((n, 49), np.nan)
    for a, b in {(a, b) for a, b in zip(i[ok], j[ok])}: v = P[ok][(i[ok] == a) & (j[ok] == b), 1]; H[a, b] = np.quantile(v, .25)
    H = np.fmin(H, H[:, ::-1]); q = nd.distance_transform_edt(np.isnan(H), return_distances=False, return_indices=True); return X, Z, nd.gaussian_filter(nd.median_filter(H[tuple(q)], 3), 1.1)
def on(X, Z, H, x, z): return nd.map_coordinates(H, [(np.asarray(z)-Z[0])/(Z[-1]-Z[0])*(len(Z)-1), (np.asarray(x)-X[0])/(X[-1]-X[0])*(len(X)-1)], order=1, mode='nearest')
def hill(x, z): return np.max([h*(1-smooth(np.hypot(np.subtract(x, a), np.subtract(z, b)), .18*r, r)) for a, b, r, h in HILLS], 0)
def garden(X, Z, H, rings, seg):
    G = Made()
    for a, b, r, h in HILLS[:3 if rings > 4 else 2]:
        s = max(6, int(seg*(r/.135)**.5)); rr = np.r_[0, np.linspace(0, 1, rings+1)[1:]**.85]*r*1.02; an = np.arange(s)/s*TAU; w = 1+.1*np.sin(an*3+r*40)[None]*(rr[:, None]/r); x, z = a+rr[:, None]*w*np.cos(an), b+rr[:, None]*w*np.sin(an); y = on(X, Z, H, x, z)-BACK+hill(x, z)+.004; y[-1] -= .016
        rock = np.zeros_like(y); k = R.random(y.shape); d = np.gradient(y, axis=0)/np.maximum(np.gradient(rr), 1e-3)[:, None]; rock = smooth(-d+.5*(k-.5), 1.25, 1.6)*.7; c = srgb('#7FA348')+(srgb('#B7C766')-srgb('#7FA348'))*(k*.6+.4*(y > y.max()-.03))[..., None]; c = c+(srgb('#5E8A3F')-c)*smooth(-d, .5, 1.2)[..., None]*.75; c = c+(srgb('#8A9488')*(.75+.4*k)[..., None]-c)*rock[..., None]; F = []
        for i in range(rings):
            for j in range(s):
                p, q, u, v = i*s+j, i*s+(j+1) % s, (i+1)*s+j, (i+1)*s+(j+1) % s; F += ([[p, v, u]] if i == 0 else [[p, q, u], [q, v, u]])
        G.add(np.stack([x, y, z], -1).reshape(-1, 3), F, c.reshape(-1, 3))
    return G
TREES = [(.045, -.08, .12), (-.045, -.025, .105), (.03, .035, .075), (-.055, -.125, .085), (.1, -.2, .09), (.045, -.25, .07), (-.1, -.25, .08), (-.05, .125, .065), (.15, -.05, .06), (-.16, -.1, .065)]   # x z height
def pines(G, X, Z, H, full):
    for n, (x, z, h) in enumerate(TREES if full else TREES[:7]):
        y = float(on(X, Z, H, [x], [z])[0])-BACK+float(hill(x, z)); lean = R.uniform(-.25, .25, 2); bark = blend('#5D4A3E', '#8A6D57')
        if full: G.lathe([[h*.085, -.008], [h*.05, h*.3], [h*.035, h*.8]], 5, (x, y, z), bark, .15, lean=lean)
        for k, (t, r) in enumerate([(.40, .44), (.62, .38), (.84, .27)] if full else [(.55, .44), (.82, .3)]): # flat clouds of needles
            a = R.random()*TAU; o = h*.16*(1 if k < 2 else .2); r *= h; e = r*.5; G.lathe([[r*.62, -e*.35], [r, 0], [r*.74, e*.55], [0, e]] if full else [[0, -e*.4], [r, 0], [0, e]], 7 if full else 5, (x+lean[0]*t*h+np.cos(a)*o, y+h*t, z+lean[1]*t*h+np.sin(a)*o), blend('#3E6B50', '#9DBB63'), .1)
def moves(V):
    """how much of the swimming every point does: fins, wings, head, tail"""
    x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]; fin = np.maximum(smooth(x, .19, .5)*(z > -.1)*(y < .32), smooth(x+(-.3-z)*.6, .16, .36)*(z < -.27)*(y < .24)*(x > .1)); wing = smooth(np.hypot(x-.2, y-.3), .05, .42)*(y > .27)*(x > .2)*(z > -.06); return np.c_[fin*(1-wing), wing, smooth(z, .27, .45)*(x < .16), smooth(-z, .3, .5)*(x < .22)*(y > .2)]
def plain(sh, n, px, off, moved=None):
    """the shape from far away: about n triangles, joined where the picture has seams, with the colours of the cleaned picture in its points"""
    import types; w = types.SimpleNamespace(V=sh.P, U=np.zeros((len(sh.P), 2)), N=sh.N, W=np.arange(len(sh.P)), F=sh.FW); F = levels(w, (n,))[0].reshape(-1, 3); P, N, C, f, b = sh.dots(.006); u = (sh.U[sh.F[f]]*b[..., None]).sum(1); h = px.shape[0]; C = px[np.clip((u[:, 1]*h).astype(int), 0, h-1), np.clip((u[:, 0]*h).astype(int), 0, h-1)]
    from scipy.spatial import cKDTree; u, F = np.unique(F, return_inverse=True); V = sh.P[u]; q = cKDTree(P).query(V, 60)[1]; return dict(V=V-[0, off, 0], N=sh.N[u], U=(moved or (lambda v: np.zeros((len(v), 2))))(V)[:, :2], F=F.reshape(-1, 3), C=np.c_[C[q].mean(1), np.ones(len(V))])
def join(name, a, b): return dict(name=name, F=np.r_[a['F'], b['F']+len(a['V'])], **{k: np.r_[a[k], b[k]] for k in 'VNUC'})
def giant():
    sh = Shape('props/giant'); X, Z, H = shell(sh); pic = giant_picture(sh); F = levels(sh, (4000,))[0].reshape(-1, 3); u, F = np.unique(F, return_inverse=True); V = sh.V[u]
    out = [dict(name='giant', V=V-[0, BACK, 0], N=sh.N[sh.W[u]], U=sh.U[u]*[.5, 1], F=F.reshape(-1, 3), C=moves(V))]; G = garden(X, Z, H, 6, 16); pines(G, X, Z, H, True); out.append(G.done('garden'))
    G = garden(X, Z, H, 3, 8); pines(G, X, Z, H, False); out.append(join('giant_far', plain(sh, 640, np.asarray(pic, float)/255, BACK, moves), G.done('far')))
    zz, xx = np.meshgrid(Z, X, indexing='ij'); top = H-BACK+hill(xx, zz); eyes = [[.088, .292-BACK, .447]]; return out, pic, dict(size=[len(X), len(Z)], from_=[-.3, -.42], to=[.3, .36], top=np.round(top*2000).astype(int).ravel().tolist())

# ------------------------------------------------------------------ the sleeper: 1 = 1 metre here, for it has to lie on the dome of solids that isles.js made
DOME = lambda r: 3.1*np.sqrt(np.clip(1-(r/6)**2, 0, 1))
def sleeper():
    sh = Shape('props/sleeper'); K = 13.6; mid = -.085; V = sh.V.copy(); x, y, z = V[:, 0], V[:, 1], V[:, 2]-mid; r = np.hypot(x*K, z*K*.98); up = (sh.N[sh.W][:, 1] > .1) & (y > .2) & (V[:, 2] < .36); bins = np.linspace(0, 6.2, 22); m = [np.median(y[up & (r >= a) & (r < b)]) if (up & (r >= a) & (r < b)).any() else np.nan for a, b in zip(bins[:-1], bins[1:])]; m = np.array(m); c = (bins[1:]+bins[:-1])/2; ok = ~np.isnan(m)
    was = np.interp(r, c[ok], m[ok]); shell_ = DOME(np.minimum(r, 5.97))-.12+(y-was)*K*.62; head = y*K*.82-.25; k = smooth(V[:, 2], .3, .37)*(np.abs(x) < .17)*smooth(.27-y, 0, .05); Y = shell_*(1-k)+head*k
    sh.V = np.c_[x*K, Y, z*K*.98]*.1; W = np.zeros((len(sh.P), 3)); np.add.at(W, sh.FW.ravel(), np.repeat(np.cross(sh.V[sh.F[:, 1]]-sh.V[sh.F[:, 0]], sh.V[sh.F[:, 2]]-sh.V[sh.F[:, 0]]), 3, 0)); sh.N = unit(W); out = []
    pic = sleeper_picture(Shape('props/sleeper')); F = levels(sh, (2300,))[0].reshape(-1, 3); u, F = np.unique(F, return_inverse=True); sh.P = np.zeros_like(sh.P); sh.P[sh.W] = sh.V
    return [dict(name='sleeper', V=sh.V[u], N=sh.N[sh.W[u]], U=sh.U[u]*[.5, 1]+[.5, 0], F=F.reshape(-1, 3)), dict(name='sleeper_far', **plain(sh, 420, np.asarray(pic, float)/255, 0))], pic

# ------------------------------------------------------------------ small things: a singing stone (1.7 m), a bell flower (0.9 m), the star (0.6 m)
def small():
    s = Made(); grey = blend('#8E948F', '#C9CBBE'); s.lathe([[.42, -.15], [.46, .2], [.41, .7], [.33, 1.2], [.22, 1.55], [0, 1.7]], 10, colour=grey, wob=.05, squash=(1, .74)); s.lathe([[.40, .98], [.40, 1.2], [.26, 1.60], [0, 1.77]], 10, (0, 0, -.03), blend('#7C9A46', '#B5C665'), .04, squash=(1, .74))
    for k in range(18): # a spiral cut in its front: it lights up when it sings
        a = k*.62; r = .035+k*.0115; at = np.array([np.cos(a)*r, .68+np.sin(a)*r, 0]); at[2] = .335-(at[1]-.55)*.12-at[0]**2*.9; w = .024; s.add([at+[-w, 0, .012], at+[0, -w, .012], at+[w, 0, .012], at+[0, w, .012]], [[0, 1, 2], [0, 2, 3]], srgb('#BDF3E6'))
    b = Made(); b.lathe([[.03, -.05], [.024, .4], [.016, .8]], 5, colour=blend('#4F7F45', '#86AE55'), lean=(.12, 0)); b.lathe([[.0, .54], [.05, .56], [.13, .6], [.15, .70], [.12, .82], [0, .88]][::1], 8, (.12, 0, 0), blend('#E6F2FF', '#7E96E8')); b.lathe([[.21, .57], [.13, .64]], 8, (.12, 0, 0), srgb('#F3F8FF'), .12)
    for a in range(4): c, d = np.cos(a*TAU/4+.4), np.sin(a*TAU/4+.4); b.add([[0, 0, 0], [c*.18-d*.06, .16, d*.18+c*.06], [c*.18+d*.06, .16, d*.18-c*.06], [c*.40, .1, d*.40]], [[0, 1, 2], [1, 3, 2], [0, 2, 1], [1, 2, 3]], srgb('#6E9C4C'))
    t = Made(); a = np.arange(10)/10*TAU+TAU/4; q = np.where(np.arange(10) % 2 == 0, .34, .165); o = np.c_[np.cos(a)*q, np.sin(a)*q, np.zeros(10)]
    for side in (1, -1): V = np.r_[o, [[0, 0, .12*side]]]; t.add(V, [[10, i, (i+1) % 10][::side] for i in range(10)], np.r_[np.repeat([srgb('#FFD98A')], 10, 0), [srgb('#FFFBE6')]])
    return [s.done('singstone'), b.done('bell'), t.done('star')]

if __name__ == '__main__':
    g, gp, back = giant(); s, sp = sleeper(); parts = g+s+small(); im = Image.new('RGB', (2048, 1024)); im.paste(gp, (0, 0)); im.paste(sp, (1024, 0)); im.save(f'{DST}/wonders.webp', quality=80, method=6); print('picture', os.path.getsize(f'{DST}/wonders.webp')//1024, 'kB')
    pack(parts, {'wonders': 1, 'back': back}, f'{DST}/wonders.pack')
    if len(sys.argv) > 1: # a look at it: dots with the colours of the picture
        px = np.asarray(im, float)/255; ims = []
        for a, b in ((parts[0], parts[1]), (parts[3], None)):
            class D(Shape):
                def __init__(self, p): self.V, self.F, self.U = p['V'].copy(), p['F'], p['U']; self.W = np.arange(len(self.V)); self.FW = self.F; self.N = p['N']; self.pix = px
            Q = [D(a).dots(.004)]; P, N, C = Q[0][:3]
            if b: d = D(b); P2, N2, _, f, w = d.dots(.004); C2 = (b['C'][d.F[f], :3]*w[..., None]).sum(1); P, N, C = np.r_[P, P2], np.r_[N, N2], np.r_[C, C2]
            P = P-[0, P[:, 1].min(), 0]; k = 1/np.ptp(P[:, 2]); ims.append(row([picture(P*k, N, C, v, 420) for v in ('front', 'side', 'top')]))
        column(ims).save(sys.argv[1], quality=84)
